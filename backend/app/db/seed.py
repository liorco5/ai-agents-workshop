from datetime import datetime, timedelta, timezone
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models import (
    Announcement,
    Benefit,
    Campaign,
    CampaignStatus,
    Campus,
    DemandRequest,
    Event,
    Student,
    UserRole,
    VoucherRedemption,
    VoucherStatus,
)
from app.services.voucher_service import generate_order_code, generate_qr_token

DEFAULT_CAMPUS = "המכללה האקדמית תל אביב-יפו"


def _seed_campuses(db: Session) -> dict[str, Campus]:
    campus_specs = [
        {
            "name": "המכללה האקדמית תל אביב-יפו",
            "primary_color": "#6C3DFF",
            "secondary_color": "#A855F7",
            "banner_title": "קהילת הסטודנטים של האקדמית ת״א-יפו",
            "banner_subtitle": "הטבות בלעדיות ביפו, רכישות קבוצתיות חכמות וכל עדכוני אגודת הסטודנטים במקום אחד.",
            "banner_image_url": "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1400&q=80",
        },
        {
            "name": "אוניברסיטת תל אביב",
            "primary_color": "#1D4ED8",
            "secondary_color": "#3B82F6",
            "banner_title": "כוח הקנייה של קמפוס רמת אביב",
            "banner_subtitle": "הנחות סטודנטים בקמפוס ומחוצה לו, קבוצות רכישה ועדכוני האגודה בזמן אמת.",
            "banner_image_url": "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1400&q=80",
        },
        {
            "name": "אוניברסיטת בן-גוריון",
            "primary_color": "#D97706",
            "secondary_color": "#F59E0B",
            "banner_title": "סטודנטים בנגב קונים חכם יחד",
            "banner_subtitle": "ההטבות הכי שוות בבאר שבע, אירועי אגודה ורכישות קבוצתיות ללא התחייבות.",
            "banner_image_url": "https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1400&q=80",
        },
    ]

    by_name: dict[str, Campus] = {}
    for spec in campus_specs:
        existing = db.scalar(select(Campus).where(Campus.name == spec["name"]))
        if existing is None:
            existing = Campus(**spec)
            db.add(existing)
            db.flush()
        by_name[existing.name] = existing
    return by_name


def seed_initial_data(db: Session) -> None:
    """Idempotently seed campuses, RBAC demo users, campaigns, announcements, events, and benefits."""
    now = datetime.now(timezone.utc)
    campuses = _seed_campuses(db)
    mta = campuses[DEFAULT_CAMPUS]
    tau = campuses["אוניברסיטת תל אביב"]
    bgu = campuses["אוניברסיטת בן-גוריון"]

    # Backfill campus_id on any legacy student rows from v1
    legacy_students = db.scalars(
        select(Student).where(Student.campus_id.is_(None))
    ).all()
    for st in legacy_students:
        matched = campuses.get(st.campus) or mta
        st.campus_id = matched.id
        db.add(st)

    shared_seed_hash = hash_password("Student123!")

    # Ensure primary demo accounts exist for all 3 roles
    def _ensure_user(
        email: str,
        full_name: str,
        role: UserRole,
        campus_obj: Campus,
    ) -> Student:
        user = db.scalar(select(Student).where(Student.email == email))
        if user is None:
            user = Student(
                full_name=full_name,
                email=email,
                password_hash=shared_seed_hash,
                campus=campus_obj.name,
                campus_id=campus_obj.id,
                role=role.value,
                is_verified=True,
                created_at=now - timedelta(days=12),
            )
            db.add(user)
            db.flush()
        else:
            if user.campus_id is None:
                user.campus_id = campus_obj.id
            if user.role != role.value:
                user.role = role.value
            db.add(user)
        return user

    demo_student = _ensure_user(
        "demo@mta.ac.il", "נועה כהן", UserRole.STUDENT, mta
    )
    _ensure_user(
        "union@mta.ac.il", "עומר לוי — אגודת הסטודנטים", UserRole.UNION_MANAGER, mta
    )
    _ensure_user(
        "admin@studentpower.co.il", "ליאור כהן — מנהל מערכת", UserRole.SUPER_ADMIN, mta
    )

    # Seed campaigns if empty
    existing_campaigns = db.scalar(select(func.count(Campaign.id))) or 0
    if existing_campaigns == 0:
        seed_students: list[Student] = []
        for idx in range(1, 90):
            email = f"student{idx}@mta.ac.il"
            existing_st = db.scalar(select(Student).where(Student.email == email))
            if existing_st is None:
                existing_st = Student(
                    full_name=f"סטודנט/ית #{idx}",
                    email=email,
                    password_hash=shared_seed_hash,
                    campus=mta.name,
                    campus_id=mta.id,
                    role=UserRole.STUDENT.value,
                    is_verified=True,
                    created_at=now - timedelta(days=10, minutes=idx),
                )
                db.add(existing_st)
            seed_students.append(existing_st)
        db.flush()

        campaigns_spec = [
            {
                "title": "מנוי לחדר כושר ליד המכללה האקדמית תל אביב-יפו - יעד עד 100 ₪ לחודש",
                "category": "חדר כושר",
                "location": "סביבת המכללה האקדמית תל אביב-יפו",
                "target_budget": 100,
                "target_threshold": 100,
                "status": CampaignStatus.COLLECTING_DEMAND.value,
                "description": "מנוי חודשי גמיש ללא התחייבות שנתית, במרחק הליכה או נסיעה קצרה מהקמפוס ביפו, כולל גישה בשעות הבוקר והערב.",
                "interested_target": 68,
                "include_demo": True,
                "days_ago": 1,
            },
            {
                "title": "רכישה קבוצתית של מחשבים ניידים לסטודנטים למדעי המחשב",
                "category": "ציוד טכנולוגי",
                "location": "המכללה האקדמית תל אביב-יפו",
                "target_budget": 3200,
                "target_threshold": 40,
                "status": CampaignStatus.QUALIFIED.value,
                "description": "לפטופ 14 אינץ׳ קל משקל עם 16GB RAM ומעבד עדכני לפיתוח ותרגולים, כולל אחריות יבואן רשמי ל-3 שנים.",
                "interested_target": 43,
                "include_demo": False,
                "days_ago": 3,
            },
            {
                "title": "כרטיסיית ארוחות צהריים מוזלות סביב הקמפוס ביפו",
                "category": "מזון",
                "location": "אזור יפו והקמפוס, תל אביב-יפו",
                "target_budget": 35,
                "target_threshold": 80,
                "status": CampaignStatus.RESEARCHING.value,
                "description": "כרטיסייה של 10 ארוחות חמות ומאוזנות (כולל אופציות צמחוניות וטבעוניות) בבתי עסק סמוכים לקמפוס.",
                "interested_target": 85,
                "include_demo": True,
                "days_ago": 5,
            },
            {
                "title": "קורס הכנה מרוכז לראיונות עבודה בהייטק (אלגוריתמים ו-System Design)",
                "category": "קורסים",
                "location": "המכללה האקדמית תל אביב-יפו / אונליין",
                "target_budget": 450,
                "target_threshold": 30,
                "status": CampaignStatus.COLLECTING_DEMAND.value,
                "description": "סדנה מעשית של 6 מפגשים עם מהנדסים בכירים, סימולציות ראיונות טכניים ומשוב אישי לקראת משרות סטודנט.",
                "interested_target": 19,
                "include_demo": False,
                "days_ago": 2,
            },
        ]

        for spec in campaigns_spec:
            campaign = Campaign(
                title=spec["title"],
                category=spec["category"],
                location=spec["location"],
                target_budget=spec["target_budget"],
                target_threshold=spec["target_threshold"],
                status=spec["status"],
                description=spec["description"],
                created_at=now - timedelta(days=spec["days_ago"]),
            )
            db.add(campaign)
            db.flush()

            demands: list[DemandRequest] = []
            pool_count = spec["interested_target"]

            if spec["include_demo"]:
                demands.append(
                    DemandRequest(
                        student_id=demo_student.id,
                        campaign_id=campaign.id,
                        max_budget=spec["target_budget"],
                        notes="הבעת עניין ראשונית דרך הפלטפורמה",
                        created_at=now - timedelta(hours=12),
                    )
                )
                pool_count -= 1

            for student in seed_students[:pool_count]:
                demands.append(
                    DemandRequest(
                        student_id=student.id,
                        campaign_id=campaign.id,
                        max_budget=spec["target_budget"],
                        notes=None,
                        created_at=now - timedelta(days=spec["days_ago"], minutes=student.id),
                    )
                )
            db.add_all(demands)

    # Seed Announcements if empty
    if (db.scalar(select(func.count(Announcement.id))) or 0) == 0:
        db.add_all(
            [
                Announcement(
                    title="נפתחה ההרשמה למרתונים מסובסדים לקראת תקופת המבחנים",
                    body="אגודת הסטודנטים פותחת קבוצות תגבור מסובסדות במבני נתונים, אלגוריתמים, סטטיסטיקה ומבוא לכלכלה. מקומות מוגבלים — שריינו מקום דרך פורטל האגודה.",
                    tag="חשוב • מבחנים",
                    pinned=True,
                    campus_id=mta.id,
                    created_at=now - timedelta(hours=5),
                ),
                Announcement(
                    title="שעות פתיחה מורחבות של הספרייה והקפיטריה בחודש הקרוב",
                    body="החל מיום ראשון הקרוב הספרייה המרכזית תישאר פתוחה עד 23:00, וסטודנטים עם שובר Student Power זכאים לקפה ב-10 ₪ החל מהשעה 18:00.",
                    tag="שירותי קמפוס",
                    pinned=False,
                    campus_id=mta.id,
                    created_at=now - timedelta(days=1),
                ),
                Announcement(
                    title="פתיחת הרשמה למלגת מעורבות חברתית סמסטר ב׳",
                    body="סטודנטים בקמפוס רמת אביב מוזמנים להגיש מועמדות למלגת האגודה על סך 5,000 ₪ עד סוף החודש.",
                    tag="מלגות",
                    pinned=True,
                    campus_id=tau.id,
                    created_at=now - timedelta(hours=8),
                ),
                Announcement(
                    title="הסעות לילה חינם מהקמפוס לשכונות הסטודנטים",
                    body="קו השאטל של האגודה בבאר שבע פועל מדי ערב בין 20:00 ל-00:30 בהצגת כרטיס סטודנט דיגיטלי.",
                    tag="תחבורה",
                    pinned=True,
                    campus_id=bgu.id,
                    created_at=now - timedelta(hours=10),
                ),
            ]
        )

    # Seed Campus Events if empty
    if (db.scalar(select(func.count(Event.id))) or 0) == 0:
        db.add_all(
            [
                Event(
                    title="יריד תעסוקה והייטק — משרות סטודנטים 2026",
                    date_text="יום שלישי, 12.01 • 10:00–16:00",
                    location="רחבת הדשא המרכזית, קמפוס יפו",
                    image_url="https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80",
                    campus_id=mta.id,
                    created_at=now - timedelta(days=1),
                ),
                Event(
                    title="ערב סטנדאפ ובירה ב-12 ₪ במועדון הסטודנטים",
                    date_text="יום חמישי, 21.01 • 20:30",
                    location="אולם האודיטוריום, בניין ווסטון",
                    image_url="https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80",
                    campus_id=mta.id,
                    created_at=now - timedelta(days=2),
                ),
                Event(
                    title="האקתון AI ומוצרים סטודנטיאליים — 24 שעות",
                    date_text="חמישי–שישי, 28.01 • 14:00",
                    location="בניין צ׳ק פוינט, אוניברסיטת תל אביב",
                    image_url="https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=80",
                    campus_id=tau.id,
                    created_at=now - timedelta(days=1),
                ),
                Event(
                    title="מסיבת פתיחת סמסטר ברחבת בית הסטודנט",
                    date_text="יום רביעי, 18.01 • 19:00",
                    location="בית הסטודנט, באר שבע",
                    image_url="https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80",
                    campus_id=bgu.id,
                    created_at=now - timedelta(days=1),
                ),
            ]
        )

    # Seed Claimable Benefits if empty
    seeded_benefits: list[Benefit] = []
    if (db.scalar(select(func.count(Benefit.id))) or 0) == 0:
        seeded_benefits = [
            Benefit(
                title="קפה הפוך גדול + מאפה בוקר טרי",
                merchant_name="קפה שדרות יפו",
                discount_label="55% הנחה",
                price=14,
                original_price=31,
                description="שובר דיגיטלי לקפה גדול (כולל תחליפי חלב) ומאפה בוקר לבחירה בהצגת QR בקופה. במרחק 3 דקות הליכה מהקמפוס.",
                image_url="https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80",
                campus_id=mta.id,
                is_active=True,
                created_at=now - timedelta(days=1),
            ),
            Benefit(
                title="שבוע אימונים חופשי + ייעוץ מאמן אישי",
                merchant_name="Pulse Fitness יפו",
                discount_label="חינם לסטודנטים",
                price=0,
                original_price=120,
                description="כרטיסיית התנסות ל-7 ימים מלאים כולל חדר משקולות, שיעורי סטודיו וגישה לאפליקציית האימונים — ללא התחייבות.",
                image_url="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=80",
                campus_id=mta.id,
                is_active=True,
                created_at=now - timedelta(days=2),
            ),
            Benefit(
                title="ארוחת צהריים עסקית מלאה + שתייה",
                merchant_name="ביסטרו הקמפוס • שוק הפשפשים",
                discount_label="42% הנחה",
                price=34,
                original_price=59,
                description="מנה עיקרית חמה + 2 תוספות + לימונדה ביתית (קיימות אופציות צמחוניות, טבעוניות וללא גלוטן).",
                image_url="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80",
                campus_id=None,  # Global benefit available across all campuses
                is_active=True,
                created_at=now - timedelta(days=3),
            ),
            Benefit(
                title="הנחת סטודנט על אוזניות ANC ואביזרי לפטופ",
                merchant_name="TechCampus Store",
                discount_label="₪120 הנחה",
                price=279,
                original_price=399,
                description="הטבה גלובלית לסטודנטים מאומתים על מגוון אוזניות מבטלות רעשים, מעמדים ומטענים מהירים.",
                image_url="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
                campus_id=None,  # Global benefit
                is_active=True,
                created_at=now - timedelta(days=4),
            ),
        ]
        db.add_all(seeded_benefits)
        db.flush()

    # Seed 1 initial active digital voucher for the demo student so "ההזמנות שלי (QR)" is immediately rich
    if (db.scalar(select(func.count(VoucherRedemption.id))) or 0) == 0:
        first_benefit = (
            seeded_benefits[0]
            if seeded_benefits
            else db.scalar(select(Benefit).order_by(Benefit.id.asc()))
        )
        if first_benefit is not None:
            code = generate_order_code(db)
            token = generate_qr_token(code, demo_student.id, first_benefit.id)
            db.add(
                VoucherRedemption(
                    user_id=demo_student.id,
                    benefit_id=first_benefit.id,
                    order_code=code,
                    qr_token=token,
                    status=VoucherStatus.ACTIVE.value,
                    created_at=now - timedelta(hours=2),
                )
            )

    db.commit()
