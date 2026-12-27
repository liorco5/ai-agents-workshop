import os
from pathlib import Path

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.core.rate_limit import reset_rate_limits
from app.db.migrations import ensure_schema_upgrades
from app.db.seed import seed_initial_data
from app.main import app


@pytest.fixture()
def client(tmp_path: Path):
    reset_rate_limits()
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
    ensure_schema_upgrades(test_engine)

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
    reset_rate_limits()
    test_engine.dispose()
    if db_file.exists():
        os.remove(db_file)


def _auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _login_admin(client: TestClient) -> dict:
    resp = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@studentpower.co.il", "password": "Admin123456!"},
    )
    assert resp.status_code == 200
    return resp.json()


def _register_student(
    client: TestClient,
    *,
    full_name: str,
    email: str,
    campus_id: int | None = None,
    password: str = "StrongPass123",
    accepted_terms: bool = True,
) -> dict:
    payload: dict = {
        "full_name": full_name,
        "email": email,
        "password": password,
        "accepted_terms": accepted_terms,
    }
    if campus_id is not None:
        payload["campus_id"] = campus_id
    resp = client.post("/api/v1/auth/register", json=payload)
    assert resp.status_code == 201
    return resp.json()


def _get_or_activate_campus(client: TestClient, admin_token: str, code: str) -> dict:
    all_campuses = client.get(
        "/api/v1/campuses",
        params={"include_inactive": "true"},
        headers=_auth(admin_token),
    ).json()
    target = next(c for c in all_campuses if c["code"] == code)
    if not target["is_active"]:
        resp = client.patch(
            f"/api/v1/campuses/{target['id']}",
            headers=_auth(admin_token),
            json={"is_active": True},
        )
        assert resp.status_code == 200
        return resp.json()
    return target


def test_health_campuses_and_seeded_campaigns(client: TestClient):
    assert client.get("/health").status_code == 200

    # Launch default: only MTA is publicly active
    public_campuses = client.get("/api/v1/campuses").json()
    assert len(public_campuses) == 1
    assert public_campuses[0]["code"] == "mta"

    # Multi-campus schema remains intact for Super Admin activation
    admin = _login_admin(client)
    all_campuses = client.get(
        "/api/v1/campuses",
        params={"include_inactive": "true"},
        headers=_auth(admin["access_token"]),
    ).json()
    assert {c["code"] for c in all_campuses} == {"mta", "tau", "bgu"}

    campaigns = client.get("/api/v1/campaigns").json()
    assert campaigns["total"] >= 3


def test_auth_lifecycle_profile_update_and_demand_qualification(client: TestClient):
    tokens = []
    for idx in range(5):
        data = _register_student(
            client,
            full_name=f"סטודנט {idx}",
            email=f"user{idx}@mta.ac.il",
        )
        assert data["student"]["role"] == "student"
        assert data["student"]["is_verified"] is True
        tokens.append(data["access_token"])

    # Update own profile name
    patched = client.patch(
        "/api/v1/auth/me",
        headers=_auth(tokens[0]),
        json={"full_name": "דניאל לוי מעודכן"},
    )
    assert patched.status_code == 200
    assert patched.json()["full_name"] == "דניאל לוי מעודכן"

    # Create campaign with threshold 5 -> reaches Qualified on 5th join
    created = client.post(
        "/api/v1/demands",
        headers=_auth(tokens[0]),
        json={
            "title": "קבוצת רכישה לחבילת הדפסות",
            "category": "אחר",
            "location": "קמפוס יפו",
            "target_budget": 50,
            "target_threshold": 5,
        },
    ).json()
    assert created["status"] == "Collecting Demand"

    # Duplicate join blocked
    dup = client.post(
        f"/api/v1/campaigns/{created['id']}/join",
        headers=_auth(tokens[0]),
    )
    assert dup.status_code == 409

    for t in tokens[1:4]:
        assert (
            client.post(
                f"/api/v1/campaigns/{created['id']}/join", headers=_auth(t)
            ).status_code
            == 201
        )

    final_join = client.post(
        f"/api/v1/campaigns/{created['id']}/join",
        headers=_auth(tokens[4]),
    )
    assert final_join.status_code == 201
    assert final_join.json()["status"] == "Qualified"


def test_strict_rbac_isolation_and_cross_campus_protection(client: TestClient):
    admin = _login_admin(client)
    mta = _get_or_activate_campus(client, admin["access_token"], "mta")
    tau = _get_or_activate_campus(client, admin["access_token"], "tau")
    student = _register_student(
        client, full_name="נועה כהן", email="noa@mta.ac.il", campus_id=mta["id"]
    )
    union_user = _register_student(
        client, full_name="עומר לוי", email="omer@mta.ac.il", campus_id=mta["id"]
    )

    # Promote omer -> union_manager on MTA
    promoted = client.patch(
        f"/api/v1/users/{union_user['student']['id']}/role",
        headers=_auth(admin["access_token"]),
        json={"role": "union_manager", "campus_id": mta["id"]},
    )
    assert promoted.status_code == 200
    assert promoted.json()["role"] == "union_manager"

    # Re-login as union_manager
    union_login = client.post(
        "/api/v1/auth/login",
        json={"email": "omer@mta.ac.il", "password": "StrongPass123"},
    ).json()

    # Student blocked from union and admin endpoints
    assert (
        client.post(
            "/api/v1/announcements",
            headers=_auth(student["access_token"]),
            json={"title": "Blocked", "body": "Blocked"},
        ).status_code
        == 403
    )
    assert (
        client.get("/api/v1/admin/overview", headers=_auth(student["access_token"])).status_code
        == 403
    )
    assert (
        client.get("/api/v1/users", headers=_auth(student["access_token"])).status_code
        == 403
    )

    # Union manager blocked from admin endpoints and other campuses (TAU)
    assert (
        client.get("/api/v1/admin/overview", headers=_auth(union_login["access_token"])).status_code
        == 403
    )
    assert (
        client.patch(
            f"/api/v1/campuses/{tau['id']}",
            headers=_auth(union_login["access_token"]),
            json={"banner_title": "Cross-tenant attempt"},
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/announcements",
            headers=_auth(union_login["access_token"]),
            json={"title": "Wrong campus", "body": "Nope", "campus_id": tau["id"]},
        ).status_code
        == 403
    )

    # Union manager CAN edit own campus banner & CRUD announcements/events
    ok_banner = client.patch(
        f"/api/v1/campuses/{mta['id']}",
        headers=_auth(union_login["access_token"]),
        json={"banner_title": "באנר מעודכן MTA"},
    )
    assert ok_banner.status_code == 200
    assert ok_banner.json()["banner_title"] == "באנר מעודכן MTA"


def test_campus_suspension_safe_delete_and_user_suspension_guards(client: TestClient):
    admin = _login_admin(client)

    # Create a new campus
    new_campus = client.post(
        "/api/v1/campuses",
        headers=_auth(admin["access_token"]),
        json={
            "name": "הטכניון חיפה",
            "code": "technion",
            "primary_color": "#0EA5E9",
            "secondary_color": "#38BDF8",
            "banner_title": "קהילת הטכניון",
            "banner_subtitle": "הטבות בחיפה",
        },
    )
    assert new_campus.status_code == 201
    tech = new_campus.json()

    # Register student on Technion
    tech_student = _register_student(
        client,
        full_name="יואב דוד",
        email="yoav@technion.ac.il",
        campus_id=tech["id"],
    )

    # Suspend campus -> student's active JWT and new login are both blocked (403)
    susp_campus = client.patch(
        f"/api/v1/campuses/{tech['id']}",
        headers=_auth(admin["access_token"]),
        json={"is_active": False},
    )
    assert susp_campus.status_code == 200
    assert susp_campus.json()["is_active"] is False

    assert (
        client.get("/api/v1/auth/me", headers=_auth(tech_student["access_token"])).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/auth/login",
            json={"email": "yoav@technion.ac.il", "password": "StrongPass123"},
        ).status_code
        == 403
    )

    # Reactivate campus -> student can access again
    assert (
        client.patch(
            f"/api/v1/campuses/{tech['id']}",
            headers=_auth(admin["access_token"]),
            json={"is_active": True},
        ).status_code
        == 200
    )
    assert (
        client.get("/api/v1/auth/me", headers=_auth(tech_student["access_token"])).status_code
        == 200
    )

    # Suspend user -> blocked immediately; admin cannot suspend/demote/delete self
    assert (
        client.patch(
            f"/api/v1/users/{tech_student['student']['id']}/status",
            headers=_auth(admin["access_token"]),
            json={"is_active": False},
        ).status_code
        == 200
    )
    assert (
        client.get("/api/v1/auth/me", headers=_auth(tech_student["access_token"])).status_code
        == 401
    )
    assert (
        client.patch(
            f"/api/v1/users/{admin['student']['id']}/status",
            headers=_auth(admin["access_token"]),
            json={"is_active": False},
        ).status_code
        == 400
    )
    assert (
        client.patch(
            f"/api/v1/users/{admin['student']['id']}/role",
            headers=_auth(admin["access_token"]),
            json={"role": "student"},
        ).status_code
        == 400
    )
    assert (
        client.delete(
            f"/api/v1/users/{admin['student']['id']}",
            headers=_auth(admin["access_token"]),
        ).status_code
        == 400
    )

    # Safe delete campus: wrong confirmation name rejected (400), exact name succeeds (204)
    wrong_del = client.delete(
        f"/api/v1/campuses/{tech['id']}",
        params={"confirm_name": "שם שגוי"},
        headers=_auth(admin["access_token"]),
    )
    assert wrong_del.status_code == 400

    ok_del = client.delete(
        f"/api/v1/campuses/{tech['id']}",
        params={"confirm_name": tech["name"]},
        headers=_auth(admin["access_token"]),
    )
    assert ok_del.status_code == 204

    # Audit log captured campus & user mutations
    logs = client.get(
        "/api/v1/admin/audit-logs",
        headers=_auth(admin["access_token"]),
    )
    assert logs.status_code == 200
    actions = {item["action"] for item in logs.json()["items"]}
    assert "campus.create" in actions
    assert "campus.suspend" in actions
    assert "campus.delete" in actions
    assert "user.suspend" in actions


def test_benefit_max_per_user_qr_verification_revocation_and_media_upload(
    client: TestClient,
):
    admin = _login_admin(client)
    mta = _get_or_activate_campus(client, admin["access_token"], "mta")
    tau = _get_or_activate_campus(client, admin["access_token"], "tau")
    student = _register_student(
        client, full_name="שירה כהן", email="shira@mta.ac.il", campus_id=mta["id"]
    )
    tau_union = _register_student(
        client, full_name="אורי טאו", email="ori@tau.ac.il", campus_id=tau["id"]
    )
    client.patch(
        f"/api/v1/users/{tau_union['student']['id']}/role",
        headers=_auth(admin["access_token"]),
        json={"role": "union_manager", "campus_id": tau["id"]},
    )
    tau_union_login = client.post(
        "/api/v1/auth/login",
        json={"email": "ori@tau.ac.il", "password": "StrongPass123"},
    ).json()

    # Create benefit with max_per_user=1 on MTA
    benefit = client.post(
        "/api/v1/benefits",
        headers=_auth(admin["access_token"]),
        json={
            "title": "שובר חד-פעמי קפה",
            "merchant_name": "קפה יפו",
            "category": "אוכל וקפה",
            "discount_label": "50%",
            "price": 10,
            "original_price": 20,
            "campus_id": mta["id"],
            "max_per_user": 1,
            "max_claims": 10,
        },
    ).json()

    # 1st claim succeeds
    claim1 = client.post(
        f"/api/v1/benefits/{benefit['id']}/claim",
        headers=_auth(student["access_token"]),
    )
    assert claim1.status_code == 201
    voucher = claim1.json()

    # 2nd claim hits max_per_user=1 -> 409 Conflict
    claim2 = client.post(
        f"/api/v1/benefits/{benefit['id']}/claim",
        headers=_auth(student["access_token"]),
    )
    assert claim2.status_code == 409

    # TAU union_manager cannot verify MTA student's voucher -> 403
    cross_verify = client.post(
        "/api/v1/redemptions/verify",
        headers=_auth(tau_union_login["access_token"]),
        json={"order_code": voucher["order_code"], "mark_redeemed": False},
    )
    assert cross_verify.status_code == 403

    # Admin revokes voucher with reason -> status becomes revoked
    revoked = client.post(
        f"/api/v1/redemptions/{voucher['id']}/revoke",
        headers=_auth(admin["access_token"]),
        json={"reason": "ביטול עקב בקשת סטודנט"},
    )
    assert revoked.status_code == 200
    assert revoked.json()["status"] == "revoked"
    assert revoked.json()["revoke_reason"] == "ביטול עקב בקשת סטודנט"

    # Verifying a revoked voucher returns valid=False
    verify_revoked = client.post(
        "/api/v1/redemptions/verify",
        headers=_auth(admin["access_token"]),
        json={"order_code": voucher["order_code"], "mark_redeemed": True},
    )
    assert verify_revoked.status_code == 200
    assert verify_revoked.json()["valid"] is False

    # Media upload: student blocked (403), invalid mime rejected (400), valid PNG accepted (201)
    from io import BytesIO
    from PIL import Image

    buf = BytesIO()
    Image.new("RGB", (4, 4), color=(108, 61, 255)).save(buf, format="PNG")
    png_bytes = buf.getvalue()
    assert (
        client.post(
            "/api/v1/media/upload",
            headers=_auth(student["access_token"]),
            files={"file": ("test.png", png_bytes, "image/png")},
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/media/upload",
            headers=_auth(admin["access_token"]),
            files={"file": ("bad.txt", b"hello", "text/plain")},
        ).status_code
        == 400
    )
    ok_upload = client.post(
        "/api/v1/media/upload",
        headers=_auth(admin["access_token"]),
        files={"file": ("banner.png", png_bytes, "image/png")},
    )
    assert ok_upload.status_code == 201
    uploaded_url = ok_upload.json()["url"]
    assert uploaded_url.startswith("/api/v1/media/")

    fetched_media = client.get(uploaded_url)
    assert fetched_media.status_code == 200
    assert fetched_media.content.startswith(b"\x89PNG\r\n\x1a\n")
    assert fetched_media.headers["content-type"] == "image/png"
    assert "immutable" in fetched_media.headers.get("cache-control", "")


def test_legacy_schema_upgrade_is_idempotent(tmp_path: Path):
    db_file = tmp_path / "legacy.db"
    eng = create_engine(f"sqlite:///{db_file}")
    with eng.begin() as conn:
        conn.execute(
            text(
                "CREATE TABLE campuses (id INTEGER PRIMARY KEY, name VARCHAR(150), primary_color VARCHAR(20), secondary_color VARCHAR(20), banner_title VARCHAR(200), banner_subtitle TEXT, banner_image_url TEXT, created_at DATETIME)"
            )
        )
        conn.execute(
            text(
                "INSERT INTO campuses (id, name, primary_color, secondary_color, banner_title, banner_subtitle) VALUES (1, 'המכללה האקדמית תל אביב-יפו', '#6C3DFF', '#A855F7', 'T', 'S')"
            )
        )
        conn.execute(
            text(
                "CREATE TABLE students (id INTEGER PRIMARY KEY, full_name VARCHAR(120), email VARCHAR(255), password_hash VARCHAR(255), campus VARCHAR(150), is_verified BOOLEAN, created_at DATETIME)"
            )
        )
    ensure_schema_upgrades(eng)
    # Second run stays idempotent
    ensure_schema_upgrades(eng)
    with eng.connect() as conn:
        code = conn.execute(text("SELECT code FROM campuses WHERE id = 1")).scalar()
        assert code == "mta"
    eng.dispose()


def test_live_stats_endpoints_and_inactive_benefit_visibility(client: TestClient):
    # Initial public stats reflect exact live DB counts (1 active MTA launch campus, 0 fake students, 0 fake vouchers)
    initial_public = client.get("/api/v1/public/stats")
    assert initial_public.status_code == 200
    pub0 = initial_public.json()
    assert pub0["active_campuses"] == 1
    assert pub0["registered_students"] == 0
    assert pub0["total_vouchers_claimed"] == 0
    assert pub0["active_benefits"] >= 4
    assert pub0["active_campaigns"] >= 3

    admin = _login_admin(client)
    mta = _get_or_activate_campus(client, admin["access_token"], "mta")
    tau = _get_or_activate_campus(client, admin["access_token"], "tau")
    student = _register_student(
        client, full_name="מאיה בר", email="maya@mta.ac.il", campus_id=mta["id"]
    )
    union_user = _register_student(
        client, full_name="גיל אגודה", email="gil@mta.ac.il", campus_id=mta["id"]
    )
    assert (
        client.patch(
            f"/api/v1/users/{union_user['student']['id']}/role",
            headers=_auth(admin["access_token"]),
            json={"role": "union_manager", "campus_id": mta["id"]},
        ).status_code
        == 200
    )
    union_login = client.post(
        "/api/v1/auth/login",
        json={"email": "gil@mta.ac.il", "password": "StrongPass123"},
    ).json()

    # Claim one benefit and verify redemption
    benefits = client.get("/api/v1/benefits", params={"campus_id": mta["id"]}).json()
    voucher = client.post(
        f"/api/v1/benefits/{benefits[0]['id']}/claim",
        headers=_auth(student["access_token"]),
    ).json()

    # Public stats now reflect exactly 1 student (not counting admin/union) & 1 claimed voucher
    pub1 = client.get("/api/v1/public/stats").json()
    assert pub1["registered_students"] == 1
    assert pub1["total_vouchers_claimed"] == 1

    # Union stats: student blocked (403), cross-campus blocked (403), own campus allowed (200)
    assert (
        client.get("/api/v1/union/stats", headers=_auth(student["access_token"])).status_code
        == 403
    )
    assert (
        client.get(
            "/api/v1/union/stats",
            params={"campus_id": tau["id"]},
            headers=_auth(union_login["access_token"]),
        ).status_code
        == 403
    )
    own_union_stats = client.get(
        "/api/v1/union/stats",
        params={"campus_id": mta["id"]},
        headers=_auth(union_login["access_token"]),
    )
    assert own_union_stats.status_code == 200
    ustats = own_union_stats.json()
    assert ustats["campus_id"] == mta["id"]
    assert ustats["student_count"] == 1
    assert ustats["active_vouchers_count"] == 1
    assert ustats["redeemed_vouchers_count"] == 0

    # Redeem voucher -> union stats & admin stats reflect redemption live
    redeem_resp = client.post(
        "/api/v1/redemptions/verify",
        headers=_auth(union_login["access_token"]),
        json={"order_code": voucher["order_code"], "mark_redeemed": True},
    )
    assert redeem_resp.status_code == 200
    assert redeem_resp.json()["valid"] is True

    ustats_after = client.get(
        "/api/v1/union/stats", headers=_auth(union_login["access_token"])
    ).json()
    assert ustats_after["active_vouchers_count"] == 0
    assert ustats_after["redeemed_vouchers_count"] == 1

    # Admin stats: student (403), union_manager (403), super_admin (200)
    assert (
        client.get("/api/v1/admin/stats", headers=_auth(student["access_token"])).status_code
        == 403
    )
    assert (
        client.get(
            "/api/v1/admin/stats", headers=_auth(union_login["access_token"])
        ).status_code
        == 403
    )
    admin_stats = client.get(
        "/api/v1/admin/stats", headers=_auth(admin["access_token"])
    )
    assert admin_stats.status_code == 200
    astats = admin_stats.json()
    assert astats["total_redemptions"] == 1
    assert astats["redeemed_vouchers"] == 1
    assert astats["active_campuses"] == 2

    # Inactive benefit cannot be seen by unauthenticated or regular student even with include_inactive=true
    paused_benefit = client.post(
        "/api/v1/benefits",
        headers=_auth(admin["access_token"]),
        json={
            "title": "הטבה מושהית לבדיקה",
            "merchant_name": "עסק בדיקה",
            "category": "כללי",
            "discount_label": "10%",
            "price": 10,
            "original_price": 12,
            "campus_id": mta["id"],
            "is_active": False,
        },
    ).json()
    public_ids = {
        b["id"]
        for b in client.get("/api/v1/benefits", params={"include_inactive": "true"}).json()
    }
    student_ids = {
        b["id"]
        for b in client.get(
            "/api/v1/benefits",
            params={"include_inactive": "true"},
            headers=_auth(student["access_token"]),
        ).json()
    }
    admin_ids = {
        b["id"]
        for b in client.get(
            "/api/v1/benefits",
            params={"include_inactive": "true"},
            headers=_auth(admin["access_token"]),
        ).json()
    }
    assert paused_benefit["id"] not in public_ids
    assert paused_benefit["id"] not in student_ids
    assert paused_benefit["id"] in admin_ids


def test_production_hardening_health_security_rate_limit_passwords_terms_and_csv(
    client: TestClient,
):
    # 1. DB-backed /api/v1/health and security response headers
    health = client.get("/api/v1/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"
    assert health.headers.get("x-content-type-options") == "nosniff"
    assert health.headers.get("x-frame-options") == "DENY"
    assert health.headers.get("referrer-policy") == "strict-origin-when-cross-origin"

    # 2. Terms & Privacy checkbox enforced on backend
    no_terms = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "ללא אישור",
            "email": "noterms@mta.ac.il",
            "password": "StrongPass123",
            "accepted_terms": False,
        },
    )
    assert no_terms.status_code == 400
    assert "תקנון" in no_terms.json()["detail"]

    admin = _login_admin(client)
    campuses = client.get("/api/v1/campuses").json()
    mta = next(c for c in campuses if c["code"] == "mta")

    # 3. Persistent MediaAsset: spoofed bytes rejected (400), >2MB rejected (413), valid PNG persisted
    assert (
        client.post(
            "/api/v1/media/upload",
            headers=_auth(admin["access_token"]),
            files={"file": ("fake.png", b"not-a-png-header", "image/png")},
        ).status_code
        == 400
    )
    oversize_png = b"\x89PNG\r\n\x1a\n" + (b"\x00" * (2 * 1024 * 1024 + 10))
    assert (
        client.post(
            "/api/v1/media/upload",
            headers=_auth(admin["access_token"]),
            files={"file": ("huge.png", oversize_png, "image/png")},
        ).status_code
        == 413
    )

    # 4. Self-service password change & Super Admin one-time password reset
    student = _register_student(
        client,
        full_name="אור לוי",
        email="or.levi@mta.ac.il",
        campus_id=mta["id"],
        password="OldPassword123",
    )

    # Wrong current password rejected
    assert (
        client.post(
            "/api/v1/auth/change-password",
            headers=_auth(student["access_token"]),
            json={"current_password": "WrongPassword", "new_password": "NewPassword456"},
        ).status_code
        == 400
    )

    # Valid password change succeeds -> old password fails, new password works
    changed = client.post(
        "/api/v1/auth/change-password",
        headers=_auth(student["access_token"]),
        json={"current_password": "OldPassword123", "new_password": "NewPassword456"},
    )
    assert changed.status_code == 200
    assert (
        client.post(
            "/api/v1/auth/login",
            json={"email": "or.levi@mta.ac.il", "password": "OldPassword123"},
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/v1/auth/login",
            json={"email": "or.levi@mta.ac.il", "password": "NewPassword456"},
        ).status_code
        == 200
    )

    # Super Admin generates one-time temp password (logged to AuditLog)
    reset_resp = client.post(
        f"/api/v1/users/{student['student']['id']}/reset-password",
        headers=_auth(admin["access_token"]),
    )
    assert reset_resp.status_code == 200
    temp_pw = reset_resp.json()["temporary_password"]
    assert len(temp_pw) == 12

    fresh_login = client.post(
        "/api/v1/auth/login",
        json={"email": "or.levi@mta.ac.il", "password": temp_pw},
    )
    assert fresh_login.status_code == 200
    fresh_student_token = fresh_login.json()["access_token"]

    audit_actions = {
        row["action"]
        for row in client.get(
            "/api/v1/admin/audit-logs", headers=_auth(admin["access_token"])
        ).json()["items"]
    }
    assert "user.password_change" in audit_actions
    assert "user.password_reset" in audit_actions

    # 5. Hebrew UTF-8 BOM CSV exports (student blocked 403; admin succeeds with BOM + Hebrew headers)
    benefits = client.get("/api/v1/benefits", params={"campus_id": mta["id"]}).json()
    voucher = client.post(
        f"/api/v1/benefits/{benefits[0]['id']}/claim",
        headers=_auth(fresh_student_token),
    ).json()

    assert (
        client.get(
            "/api/v1/exports/campaigns.csv", headers=_auth(fresh_student_token)
        ).status_code
        == 403
    )
    assert (
        client.get(
            "/api/v1/exports/redemptions.csv", headers=_auth(fresh_student_token)
        ).status_code
        == 403
    )

    camp_csv = client.get(
        "/api/v1/exports/campaigns.csv", headers=_auth(admin["access_token"])
    )
    assert camp_csv.status_code == 200
    assert camp_csv.content.startswith(b"\xef\xbb\xbf")
    assert "כותרת קמפיין" in camp_csv.content.decode("utf-8-sig")

    red_csv = client.get(
        "/api/v1/exports/redemptions.csv", headers=_auth(admin["access_token"])
    )
    assert red_csv.status_code == 200
    assert red_csv.content.startswith(b"\xef\xbb\xbf")
    red_text = red_csv.content.decode("utf-8-sig")
    assert "קוד הזמנה" in red_text
    assert voucher["order_code"] in red_text

    # 6. Rate limiting on /auth/login returns 429 + Retry-After + Hebrew message
    reset_rate_limits()
    for _ in range(10):
        resp = client.post(
            "/api/v1/auth/login",
            json={"email": "or.levi@mta.ac.il", "password": "BadPassword"},
        )
        assert resp.status_code == 401
    limited = client.post(
        "/api/v1/auth/login",
        json={"email": "or.levi@mta.ac.il", "password": "BadPassword"},
    )
    assert limited.status_code == 429
    assert "retry-after" in limited.headers
    assert "ניסיונות" in limited.json()["detail"]


def test_site_config_cms_public_admin_rbac_and_reset(client: TestClient):
    # 1. Public GET returns rich Hebrew defaults immediately on fresh DB
    pub0 = client.get("/api/v1/site-config")
    assert pub0.status_code == 200
    data0 = pub0.json()
    assert data0["theme"]["primary_color"] == "#6C3DFF"
    assert data0["theme"]["dark_band_color"] == "#13111C"
    assert data0["theme"]["accent_color"] == "#C8FF00"
    assert data0["theme"]["canvas_color"] == "#F8F6F3"
    assert data0["theme"]["hero_style"] == "diagonal"
    assert data0["theme"]["show_marquee"] is True
    assert "פלטפורמת הסטודנטים" in data0["pages"]["landing"]["hero_badge"]
    assert "active_campuses" in data0["theme"]["section_order"]
    assert len(data0["pages"]["landing"]["how_it_works_steps"]) >= 3
    assert len(data0["pages"]["legal"]["terms_sections"]) >= 4

    # 2. Regular student and union_manager are blocked (403) from PUT & reset
    admin = _login_admin(client)
    mta = _get_or_activate_campus(client, admin["access_token"], "mta")
    student = _register_student(
        client, full_name="דנה כהן", email="dana.cms@mta.ac.il", campus_id=mta["id"]
    )
    union_user = _register_student(
        client, full_name="רון אגודה", email="ron.cms@mta.ac.il", campus_id=mta["id"]
    )
    assert (
        client.patch(
            f"/api/v1/users/{union_user['student']['id']}/role",
            headers=_auth(admin["access_token"]),
            json={"role": "union_manager", "campus_id": mta["id"]},
        ).status_code
        == 200
    )
    union_login = client.post(
        "/api/v1/auth/login",
        json={"email": "ron.cms@mta.ac.il", "password": "StrongPass123"},
    ).json()

    payload = {"theme": data0["theme"], "pages": data0["pages"]}
    for token in (student["access_token"], union_login["access_token"]):
        assert (
            client.put(
                "/api/v1/admin/site-config",
                headers=_auth(token),
                json=payload,
            ).status_code
            == 403
        )
        assert (
            client.post(
                "/api/v1/admin/site-config/reset",
                headers=_auth(token),
            ).status_code
            == 403
        )

    # 3. Super admin updates theme tokens, landing copy, and legal terms
    payload["theme"]["primary_color"] = "#2563EB"
    payload["theme"]["accent_color"] = "#FF6B4A"
    payload["theme"]["hero_style"] = "bold_dark"
    payload["theme"]["show_marquee"] = False
    payload["pages"]["landing"]["hero_title"] = "כותרת מותאמת מה-CMS בקמפוס"
    payload["pages"]["legal"]["terms_title"] = "תקנון מותאם אישית — 2026"

    upd = client.put(
        "/api/v1/admin/site-config",
        headers=_auth(admin["access_token"]),
        json=payload,
    )
    assert upd.status_code == 200
    updated_data = upd.json()
    assert updated_data["theme"]["primary_color"] == "#2563EB"
    assert updated_data["theme"]["hero_style"] == "bold_dark"
    assert updated_data["theme"]["show_marquee"] is False
    assert updated_data["pages"]["landing"]["hero_title"] == "כותרת מותאמת מה-CMS בקמפוס"
    assert updated_data["pages"]["legal"]["terms_title"] == "תקנון מותאם אישית — 2026"
    assert updated_data["updated_at"] is not None

    # Public GET reflects published changes immediately
    pub1 = client.get("/api/v1/site-config").json()
    assert pub1["theme"]["primary_color"] == "#2563EB"
    assert pub1["pages"]["landing"]["hero_title"] == "כותרת מותאמת מה-CMS בקמפוס"
    assert pub1["pages"]["legal"]["terms_title"] == "תקנון מותאם אישית — 2026"

    # 4. Reset restores factory defaults and logs to AuditLog
    reset_resp = client.post(
        "/api/v1/admin/site-config/reset",
        headers=_auth(admin["access_token"]),
    )
    assert reset_resp.status_code == 200
    reset_data = reset_resp.json()
    assert reset_data["theme"]["primary_color"] == "#6C3DFF"
    assert reset_data["theme"]["hero_style"] == "diagonal"
    assert reset_data["theme"]["show_marquee"] is True
    assert "הכוח הקבוצתי של הסטודנטים" in reset_data["pages"]["landing"]["hero_title"]

    logs = client.get(
        "/api/v1/admin/audit-logs",
        headers=_auth(admin["access_token"]),
    ).json()
    actions = [entry["action"] for entry in logs["items"]]
    assert "site_config.update" in actions
    assert "site_config.reset" in actions


def test_multi_agent_orchestrator_rbac_trace_and_hitl_approval(client: TestClient):
    from app.agents.llm import set_llm_provider_override

    admin = _login_admin(client)
    mta = _get_or_activate_campus(client, admin["access_token"], "mta")

    # Create student & union_manager to verify strict super_admin-only RBAC
    student = _register_student(
        client, full_name="יעל בר", email="yael.ai@mta.ac.il", campus_id=mta["id"]
    )
    union_user = _register_student(
        client, full_name="עידו אגודה", email="ido.ai@mta.ac.il", campus_id=mta["id"]
    )
    assert (
        client.patch(
            f"/api/v1/users/{union_user['student']['id']}/role",
            headers=_auth(admin["access_token"]),
            json={"role": "union_manager", "campus_id": mta["id"]},
        ).status_code
        == 200
    )
    union_login = client.post(
        "/api/v1/auth/login",
        json={"email": "ido.ai@mta.ac.il", "password": "StrongPass123"},
    ).json()

    # 1. Non-admins are strictly blocked (403)
    for token in (student["access_token"], union_login["access_token"]):
        assert (
            client.get("/api/v1/admin/agents/roster", headers=_auth(token)).status_code
            == 403
        )
        assert (
            client.post(
                "/api/v1/admin/agents/runs",
                headers=_auth(token),
                json={"mission_prompt": "סרוק את המערכת"},
            ).status_code
            == 403
        )
        assert (
            client.get("/api/v1/admin/agents/runs", headers=_auth(token)).status_code
            == 403
        )

    # 2. Graceful degradation when GEMINI_API_KEY is not configured
    class _UnconfiguredLLM:
        model_name = "gemini-2.5-flash"

        def is_configured(self) -> bool:
            return False

        async def generate_json(self, **kwargs):
            raise AssertionError("Should not invoke LLM when unconfigured")

    set_llm_provider_override(_UnconfiguredLLM())
    try:
        roster_missing = client.get(
            "/api/v1/admin/agents/roster", headers=_auth(admin["access_token"])
        )
        assert roster_missing.status_code == 200
        rm = roster_missing.json()
        assert rm["llm_ready"] is False
        assert "GEMINI_API_KEY" in rm["llm_message"]
        assert len(rm["agents"]) == 5
        roles = {a["role"] for a in rm["agents"]}
        assert roles == {
            "chief_orchestrator",
            "market_research_agent",
            "negotiation_agent",
            "content_marketing_agent",
            "ops_analytics_agent",
        }

        missing_run = client.post(
            "/api/v1/admin/agents/runs",
            headers=_auth(admin["access_token"]),
            json={"mission_prompt": "סרוק את המערכת"},
        )
        assert missing_run.status_code == 503
        assert "GEMINI_API_KEY" in missing_run.json()["detail"]
    finally:
        set_llm_provider_override(None)

    # 3. Deterministic Mocked-LLM Supervisor-Worker Execution
    class _MockGeminiProvider:
        model_name = "gemini-2.5-flash-mock"

        def __init__(self) -> None:
            self.calls: list[str] = []

        def is_configured(self) -> bool:
            return True

        async def generate_json(self, *, agent_role: str, system_prompt: str, user_prompt: str):
            self.calls.append(agent_role)
            if agent_role == "chief_orchestrator" and "delegations" in user_prompt:
                return {
                    "objective": "סקירה תפעולית ופרסום הודעת אגודה ושדרוג עמוד הבית",
                    "reasoning": "נפעיל את סוכן התפעול ולאחריו את סוכן התוכן והשיווק.",
                    "delegations": [
                        {
                            "agent_role": "ops_analytics_agent",
                            "task_brief": "בצע סקירת קמפיינים ושיעור מימוש",
                            "priority": 1,
                        },
                        {
                            "agent_role": "content_marketing_agent",
                            "task_brief": "נסח הודעת אגודה ועדכון קופי ל-Hero",
                            "priority": 2,
                        },
                    ],
                }
            if agent_role == "ops_analytics_agent":
                return {
                    "summary": "נמצאו קמפיינים פעילים עם התקדמות חיובית בקמפוס.",
                    "findings": ["קמפיין הכושר מוביל בביקוש", "כל ההטבות במלאי תקין"],
                    "proposals": [
                        {
                            "proposal_type": "ops_action",
                            "title": "מעקב מלאי הטבות שבועי",
                            "payload": {
                                "priority": "medium",
                                "metric_highlight": "מלאי תקין בכל ההטבות",
                                "recommended_steps": ["בדיקת מלאי ביום ראשון"],
                            },
                        }
                    ],
                }
            if agent_role == "content_marketing_agent":
                return {
                    "summary": "נוסחה הודעת אגודה חדשה והצעה לשדרוג כותרת עמוד הבית.",
                    "findings": ["הודגשה הבעת עניין ללא התחייבות"],
                    "proposals": [
                        {
                            "proposal_type": "announcement_draft",
                            "title": "קמפיין כושר חדש לסטודנטים במכללה!",
                            "payload": {
                                "title": "קמפיין כושר חדש לסטודנטים במכללה!",
                                "body": "הצטרפו להבעת עניין ללא התחייבות כדי שנשיג מחיר קבוצתי מיוחד ביפו.",
                                "tag": "רכישה קבוצתית",
                                "pinned": True,
                            },
                        },
                        {
                            "proposal_type": "cms_update",
                            "title": "שדרוג כותרת ה-Hero בעמוד הבית",
                            "payload": {
                                "landing": {
                                    "hero_title": "קונים חכם יחד במכללה האקדמית תל אביב-יפו.",
                                }
                            },
                        },
                    ],
                }
            # Chief Orchestrator synthesis phase
            return {
                "executive_summary": "תקציר מנהלים: צוות הסוכנים סקר את נתוני האמת והכין 3 הצעות לאישור אנושי.",
                "quality_note": "התוצרים נבדקו ואומתו מול נתוני PostgreSQL.",
            }

    mock_llm = _MockGeminiProvider()
    set_llm_provider_override(mock_llm)
    try:
        run_resp = client.post(
            "/api/v1/admin/agents/runs",
            headers=_auth(admin["access_token"]),
            json={"mission_prompt": "הפק דוח תפעולי, הודעת אגודה ושדרוג עמוד הבית"},
        )
        assert run_resp.status_code == 201
        run_data = run_resp.json()
        assert run_data["status"] == "awaiting_approval"
        assert "תקציר מנהלים" in run_data["executive_summary"]
        assert len(run_data["steps_trace"]) == 4  # plan + 2 delegates + synthesize
        assert [s["agent_role"] for s in run_data["steps_trace"]] == [
            "chief_orchestrator",
            "ops_analytics_agent",
            "content_marketing_agent",
            "chief_orchestrator",
        ]
        assert len(run_data["proposals"]) == 3

        # Verify GET runs list & single run detail persistence
        runs_list = client.get(
            "/api/v1/admin/agents/runs", headers=_auth(admin["access_token"])
        )
        assert runs_list.status_code == 200
        assert any(r["id"] == run_data["id"] for r in runs_list.json())

        run_detail = client.get(
            f"/api/v1/admin/agents/runs/{run_data['id']}",
            headers=_auth(admin["access_token"]),
        )
        assert run_detail.status_code == 200
        assert run_detail.json()["id"] == run_data["id"]

        # 4. HITL Approval Side Effects: Announcement + CMS Update + Reject Ops Action
        prop_by_type = {p["proposal_type"]: p for p in run_data["proposals"]}

        # Approve announcement_draft -> real Announcement created on MTA Notice Board
        ann_approve = client.post(
            f"/api/v1/admin/agents/proposals/{prop_by_type['announcement_draft']['id']}/approve",
            headers=_auth(admin["access_token"]),
            json={},
        )
        assert ann_approve.status_code == 200
        assert ann_approve.json()["proposal"]["status"] == "approved"
        assert ann_approve.json()["created_entity_id"] is not None

        announcements = client.get(
            "/api/v1/announcements", params={"campus_id": mta["id"]}
        ).json()
        assert any(
            a["title"] == "קמפיין כושר חדש לסטודנטים במכללה!" for a in announcements
        )

        # Approve cms_update with inline override -> real SiteConfig updated immediately
        cms_approve = client.post(
            f"/api/v1/admin/agents/proposals/{prop_by_type['cms_update']['id']}/approve",
            headers=_auth(admin["access_token"]),
            json={
                "payload_override": {
                    "landing": {
                        "hero_title": "כוח סטודנטים מאושר HITL — האקדמית ת״א-יפו",
                    }
                }
            },
        )
        assert cms_approve.status_code == 200
        assert cms_approve.json()["proposal"]["status"] == "approved"

        site_cfg = client.get("/api/v1/site-config").json()
        assert (
            site_cfg["pages"]["landing"]["hero_title"]
            == "כוח סטודנטים מאושר HITL — האקדמית ת״א-יפו"
        )

        # Reject ops_action -> run advances automatically to 'completed'
        ops_reject = client.post(
            f"/api/v1/admin/agents/proposals/{prop_by_type['ops_action']['id']}/reject",
            headers=_auth(admin["access_token"]),
        )
        assert ops_reject.status_code == 200
        assert ops_reject.json()["proposal"]["status"] == "rejected"
        assert ops_reject.json()["run_status"] == "completed"

        # Roster counts reflect real handled tasks
        roster_after = client.get(
            "/api/v1/admin/agents/roster", headers=_auth(admin["access_token"])
        ).json()
        assert roster_after["total_runs"] == 1
        assert roster_after["pending_proposals_count"] == 0
        counts_by_role = {a["role"]: a["tasks_handled"] for a in roster_after["agents"]}
        assert counts_by_role["chief_orchestrator"] == 1
        assert counts_by_role["ops_analytics_agent"] == 1
        assert counts_by_role["content_marketing_agent"] == 1

        # Audit log recorded run creation, approvals, and rejection
        audit_items = client.get(
            "/api/v1/admin/audit-logs", headers=_auth(admin["access_token"])
        ).json()["items"]
        audit_actions = [item["action"] for item in audit_items]
        assert "agent.run.create" in audit_actions
        assert "agent.proposal.approve" in audit_actions
        assert "agent.proposal.reject" in audit_actions
    finally:
        set_llm_provider_override(None)




