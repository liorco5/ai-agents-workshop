import os
from pathlib import Path

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.db.seed import seed_initial_data
from app.main import app


@pytest.fixture()
def client(tmp_path: Path):
    db_file = tmp_path / "test_student_power.db"
    test_engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(
        bind=test_engine,
        autocommit=False,
        autoflush=False,
        expire_on_commit=False,
    )
    Base.metadata.create_all(bind=test_engine)

    seed_db = TestingSessionLocal()
    try:
        seed_initial_data(seed_db)
    finally:
        seed_db.close()

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    test_engine.dispose()
    if db_file.exists():
        os.remove(db_file)


def _auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_health_and_seeded_campaigns(client: TestClient):
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    resp = client.get("/api/v1/campaigns")
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] == 4
    titles = [item["title"] for item in body["items"]]
    assert any("מנוי לחדר כושר ליד המכללה האקדמית תל אביב-יפו" in t for t in titles)


def test_auth_register_login_me_and_logout(client: TestClient):
    reg_payload = {
        "full_name": "דניאל לוי",
        "email": "daniel.levi@mta.ac.il",
        "password": "StrongPassword123",
    }
    reg = client.post("/api/v1/auth/register", json=reg_payload)
    assert reg.status_code == 201
    reg_data = reg.json()
    assert reg_data["access_token"]
    assert reg_data["student"]["campus"] == "המכללה האקדמית תל אביב-יפו"
    assert reg_data["student"]["is_verified"] is True

    # Duplicate registration rejected
    dup = client.post("/api/v1/auth/register", json=reg_payload)
    assert dup.status_code == 409

    # Login succeeds
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "daniel.levi@mta.ac.il", "password": "StrongPassword123"},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]

    # Profile endpoint returns student info
    me = client.get("/api/v1/auth/me", headers=_auth_header(token))
    assert me.status_code == 200
    assert me.json()["full_name"] == "דניאל לוי"

    # Logout endpoint works
    logout = client.post("/api/v1/auth/logout", headers=_auth_header(token))
    assert logout.status_code == 200


def test_join_prevent_duplicate_leave_and_dashboard(client: TestClient):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "יעל מזרחי",
            "email": "yael@gmail.com",
            "password": "Password123",
            "campus": "המכללה האקדמית תל אביב-יפו",
        },
    )
    assert reg.status_code == 201
    assert reg.json()["student"]["is_verified"] is False
    token = reg.json()["access_token"]

    campaigns = client.get("/api/v1/campaigns", headers=_auth_header(token)).json()["items"]
    gym_campaign = next(c for c in campaigns if c["category"] == "חדר כושר")
    initial_count = gym_campaign["interested_count"]
    assert gym_campaign["is_joined"] is False

    # 1-click join
    join_resp = client.post(
        f"/api/v1/campaigns/{gym_campaign['id']}/join",
        headers=_auth_header(token),
    )
    assert join_resp.status_code == 201
    joined = join_resp.json()
    assert joined["interested_count"] == initial_count + 1
    assert joined["is_joined"] is True

    # Duplicate join prevented
    dup_join = client.post(
        f"/api/v1/campaigns/{gym_campaign['id']}/join",
        headers=_auth_header(token),
    )
    assert dup_join.status_code == 409

    # Create a new demand campaign
    new_demand = client.post(
        "/api/v1/demands",
        headers=_auth_header(token),
        json={
            "title": "אוזניות מבטלות רעשים ללימודים בספרייה",
            "category": "ציוד טכנולוגי",
            "location": "המכללה האקדמית תל אביב-יפו",
            "target_budget": 650,
            "target_threshold": 25,
            "notes": "עדיפות לדגם אלחוטי עם סוללה חזקה",
        },
    )
    assert new_demand.status_code == 201
    created = new_demand.json()
    assert created["interested_count"] == 1
    assert created["is_joined"] is True
    assert created["status"] == "Collecting Demand"

    # Dashboard shows both joined campaigns
    dash = client.get("/api/v1/demands/me", headers=_auth_header(token))
    assert dash.status_code == 200
    dash_data = dash.json()
    assert dash_data["total_joined"] == 2
    assert len(dash_data["items"]) == 2

    # Leave the gym campaign
    leave_resp = client.delete(
        f"/api/v1/campaigns/{gym_campaign['id']}/join",
        headers=_auth_header(token),
    )
    assert leave_resp.status_code == 200
    assert leave_resp.json()["interested_count"] == initial_count
    assert leave_resp.json()["is_joined"] is False


def test_campaign_auto_qualifies_when_threshold_reached(client: TestClient):
    # Create a small threshold campaign (min threshold = 5) and join with 4 more students
    tokens = []
    for idx in range(5):
        r = client.post(
            "/api/v1/auth/register",
            json={
                "full_name": f"סטודנט בדיקה {idx}",
                "email": f"tester{idx}@mta.ac.il",
                "password": "Password123",
            },
        )
        assert r.status_code == 201
        tokens.append(r.json()["access_token"])

    created = client.post(
        "/api/v1/campaigns",
        headers=_auth_header(tokens[0]),
        json={
            "title": "חבילת הדפסות סמסטריאלית",
            "category": "אחר",
            "location": "קמפוס יפו",
            "target_budget": 60,
            "target_threshold": 5,
        },
    ).json()
    assert created["status"] == "Collecting Demand"

    for token in tokens[1:4]:
        res = client.post(
            f"/api/v1/campaigns/{created['id']}/join",
            headers=_auth_header(token),
        )
        assert res.status_code == 201
        assert res.json()["status"] == "Collecting Demand"

    # 5th student reaches target threshold -> transitions to Qualified
    final_join = client.post(
        f"/api/v1/campaigns/{created['id']}/join",
        headers=_auth_header(tokens[4]),
    )
    assert final_join.status_code == 201
    assert final_join.json()["interested_count"] == 5
    assert final_join.json()["status"] == "Qualified"


def test_production_settings_normalization_and_cors(monkeypatch):
    from app.core.config import Settings, normalize_database_url

    assert (
        normalize_database_url("postgres://user:pass@host:5432/student_power")
        == "postgresql://user:pass@host:5432/student_power"
    )

    monkeypatch.setenv("DATABASE_URL", "postgres://u:p@db.render.com:5432/sp")
    monkeypatch.setenv("SECRET_KEY", "prod-super-secret")
    monkeypatch.setenv(
        "ALLOWED_ORIGINS",
        "https://student-power.vercel.app, http://localhost:5173/",
    )

    cfg = Settings(_env_file=None)
    assert cfg.database_url == "postgresql://u:p@db.render.com:5432/sp"
    assert cfg.secret_key == "prod-super-secret"
    assert cfg.allowed_origin_list == [
        "https://student-power.vercel.app",
        "http://localhost:5173",
    ]


def test_campuses_rbac_union_cms_and_super_admin(client: TestClient):
    # Public campuses endpoint returns the 3 seeded campuses
    campuses_resp = client.get("/api/v1/campuses")
    assert campuses_resp.status_code == 200
    campuses = campuses_resp.json()
    assert len(campuses) == 3
    mta = next(c for c in campuses if c["name"] == "המכללה האקדמית תל אביב-יפו")
    tau = next(c for c in campuses if c["name"] == "אוניברסיטת תל אביב")

    # Log in as seeded student, union_manager, and super_admin
    student_login = client.post(
        "/api/v1/auth/login",
        json={"email": "demo@mta.ac.il", "password": "Student123!"},
    ).json()
    union_login = client.post(
        "/api/v1/auth/login",
        json={"email": "union@mta.ac.il", "password": "Student123!"},
    ).json()
    admin_login = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@studentpower.co.il", "password": "Student123!"},
    ).json()

    assert student_login["student"]["role"] == "student"
    assert union_login["student"]["role"] == "union_manager"
    assert admin_login["student"]["role"] == "super_admin"

    # Student cannot publish announcements or edit campus banner
    forbidden_ann = client.post(
        "/api/v1/announcements",
        headers=_auth_header(student_login["access_token"]),
        json={"title": "Test", "body": "Body"},
    )
    assert forbidden_ann.status_code == 403

    # Union manager can update OWN campus banner, but NOT another campus or brand colors
    ok_banner = client.patch(
        f"/api/v1/campuses/{mta['id']}",
        headers=_auth_header(union_login["access_token"]),
        json={"banner_title": "כותרת חדשה מאגודת הסטודנטים"},
    )
    assert ok_banner.status_code == 200
    assert ok_banner.json()["banner_title"] == "כותרת חדשה מאגודת הסטודנטים"

    forbidden_other_campus = client.patch(
        f"/api/v1/campuses/{tau['id']}",
        headers=_auth_header(union_login["access_token"]),
        json={"banner_title": "ניסיון עריכה"},
    )
    assert forbidden_other_campus.status_code == 403

    forbidden_color = client.patch(
        f"/api/v1/campuses/{mta['id']}",
        headers=_auth_header(union_login["access_token"]),
        json={"primary_color": "#000000"},
    )
    assert forbidden_color.status_code == 403

    # Union manager can create, pin, and delete an announcement + create/delete an event
    created_ann = client.post(
        "/api/v1/announcements",
        headers=_auth_header(union_login["access_token"]),
        json={
            "title": "חלוקת מחברות חינם",
            "body": "היום ברחבת האגודה בין 11:00 ל-14:00",
            "tag": "מתנה",
            "pinned": False,
        },
    )
    assert created_ann.status_code == 201
    ann_id = created_ann.json()["id"]

    pinned_ann = client.patch(
        f"/api/v1/announcements/{ann_id}",
        headers=_auth_header(union_login["access_token"]),
        json={"pinned": True},
    )
    assert pinned_ann.status_code == 200
    assert pinned_ann.json()["pinned"] is True

    del_ann = client.delete(
        f"/api/v1/announcements/{ann_id}",
        headers=_auth_header(union_login["access_token"]),
    )
    assert del_ann.status_code == 204

    created_ev = client.post(
        "/api/v1/events",
        headers=_auth_header(union_login["access_token"]),
        json={
            "title": "מרתון פייתון לפני מבחן",
            "date_text": "יום רביעי • 18:00",
            "location": "כיתה 204",
        },
    )
    assert created_ev.status_code == 201
    assert (
        client.delete(
            f"/api/v1/events/{created_ev.json()['id']}",
            headers=_auth_header(union_login["access_token"]),
        ).status_code
        == 204
    )

    # Super admin can create a campus, view overview, and assign user roles
    new_campus = client.post(
        "/api/v1/campuses",
        headers=_auth_header(admin_login["access_token"]),
        json={
            "name": "הטכניון",
            "primary_color": "#0EA5E9",
            "secondary_color": "#38BDF8",
            "banner_title": "קהילת הטכניון",
            "banner_subtitle": "הטבות בחיפה",
        },
    )
    assert new_campus.status_code == 201
    tech_id = new_campus.json()["id"]

    overview = client.get(
        "/api/v1/admin/overview",
        headers=_auth_header(admin_login["access_token"]),
    )
    assert overview.status_code == 200
    assert overview.json()["total_campuses"] == 4

    role_update = client.patch(
        f"/api/v1/users/{student_login['student']['id']}/role",
        headers=_auth_header(admin_login["access_token"]),
        json={"role": "union_manager", "campus_id": tech_id},
    )
    assert role_update.status_code == 200
    assert role_update.json()["role"] == "union_manager"
    assert role_update.json()["campus"] == "הטכניון"


def test_benefit_claim_and_qr_voucher_verification_flow(client: TestClient):
    student_login = client.post(
        "/api/v1/auth/login",
        json={"email": "demo@mta.ac.il", "password": "Student123!"},
    ).json()
    union_login = client.post(
        "/api/v1/auth/login",
        json={"email": "union@mta.ac.il", "password": "Student123!"},
    ).json()

    benefits = client.get("/api/v1/benefits").json()
    assert len(benefits) >= 4
    target_benefit = benefits[0]

    # Student claims benefit -> gets unique order_code & signed qr_token
    claim = client.post(
        f"/api/v1/benefits/{target_benefit['id']}/claim",
        headers=_auth_header(student_login["access_token"]),
    )
    assert claim.status_code == 201
    voucher = claim.json()
    assert voucher["order_code"].startswith("SP-")
    assert voucher["qr_token"].startswith("SPV1.")
    assert voucher["status"] == "active"
    assert voucher["redeemed_at"] is None

    # Appears in GET /redemptions/my
    my_vouchers = client.get(
        "/api/v1/redemptions/my",
        headers=_auth_header(student_login["access_token"]),
    )
    assert my_vouchers.status_code == 200
    assert any(v["order_code"] == voucher["order_code"] for v in my_vouchers.json())

    # Student cannot self-redeem via /redemptions/verify
    student_verify = client.post(
        "/api/v1/redemptions/verify",
        headers=_auth_header(student_login["access_token"]),
        json={"order_code": voucher["order_code"], "mark_redeemed": True},
    )
    assert student_verify.status_code == 403

    # Check validity without redeeming first (by qr_token)
    check_only = client.post(
        "/api/v1/redemptions/verify",
        headers=_auth_header(union_login["access_token"]),
        json={"qr_token": voucher["qr_token"], "mark_redeemed": False},
    )
    assert check_only.status_code == 200
    assert check_only.json()["valid"] is True
    assert check_only.json()["redemption"]["status"] == "active"

    # Redeem by order_code -> transitions to redeemed with timestamp
    redeem = client.post(
        "/api/v1/redemptions/verify",
        headers=_auth_header(union_login["access_token"]),
        json={"order_code": voucher["order_code"], "mark_redeemed": True},
    )
    assert redeem.status_code == 200
    redeem_data = redeem.json()
    assert redeem_data["valid"] is True
    assert redeem_data["redemption"]["status"] == "redeemed"
    assert redeem_data["redemption"]["redeemed_at"] is not None

    # Double redemption is cleanly rejected
    second_attempt = client.post(
        "/api/v1/redemptions/verify",
        headers=_auth_header(union_login["access_token"]),
        json={"order_code": voucher["order_code"], "mark_redeemed": True},
    )
    assert second_attempt.status_code == 200
    assert second_attempt.json()["valid"] is False


