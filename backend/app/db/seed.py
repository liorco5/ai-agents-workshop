from datetime import datetime, timedelta, timezone
import logging
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.models import (
    Announcement,
    Benefit,
    Campaign,
    CampaignStatus,
    Campus,
    Event,
    Student,
    UserRole,
)

logger = logging.getLogger(__name__)
DEFAULT_CAMPUS = "המכללה האקדמית תל אביב-יפו"


def _seed_campuses_if_empty(db: Session) -> list[Campus]:
    """Seed initial 3 Israeli campuses ONLY if the campuses table is empty."""
    existing_count = db.scalar(select(func.count(Campus.id))) or 0
    if existing_count > 0:
        return list(db.scalars(select(Campus).order_by(Campus.id.asc())).all())

    campus_specs = [
        {
            "name": "המכללה האקדמית תל אביב-יפו",
            "code": "mta",
            "primary_color": "#6C3DFF",
            "secondary_color": "#A855F7",
            "banner_title": "קהילת הסטודנטים של האקדמית ת״א-יפו",
            "banner_subtitle": "הטבות בלעדיות ביפו, רכישות קבוצתיות חכמות וכל עדכוני אגודת הסטודנטים במקום אחד.",
            "banner_image_url": "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1400&q=80",
            "is_active": True,
        },
        {
            "name": "אוניברסיטת תל אביב",
            "code": "tau",
            "primary_color": "#1D4ED8",
            "secondary_color": "#3B82F6",
            "banner_title": "כוח הקנייה של קמפוס רמת אביב",
            "banner_subtitle": "הנחות סטודנטים בקמפוס ומחוצה לו, קבוצות רכישה ועדכוני האגודה בזמן אמת.",
            "banner_image_url": "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1400&q=80",
            "is_active": False,
        },
        {
            "name": "אוניברסיטת בן-גוריון",
            "code": "bgu",
            "primary_color": "#D97706",
            "secondary_color": "#F59E0B",
            "banner_title": "סטודנטים בנגב קונים חכם יחד",
            "banner_subtitle": "ההטבות הכי שוות בבאר שבע, אירועי אגודה ורכישות קבוצתיות ללא התחייבות.",
            "banner_image_url": "https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1400&q=80",
            "is_active": False,
        },
    ]

    created: list[Campus] = []
    for spec in campus_specs:
        c = Campus(**spec)
        db.add(c)
        created.append(c)
    db.flush()
    return created


def _bootstrap_super_admin(db: Session, default_campus: Campus | None) -> Student | None:
    """Ensure a super_admin exists using ADMIN_EMAIL/ADMIN_PASSWORD (local dev fallback only)."""
    settings = get_settings()
    admin_email = settings.admin_email
    admin_password = settings.admin_password

    if not admin_email or not admin_password:
        if settings.environment.lower() == "development":
            admin_email = admin_email or "admin@studentpower.co.il"
            admin_password = admin_password or "Admin123456!"
        else:
            logger.info(
                "ADMIN_EMAIL / ADMIN_PASSWORD not configured; skipping super_admin bootstrap."
            )
            return None

    normalized_email = admin_email.strip().lower()
    existing = db.scalar(select(Student).where(Student.email == normalized_email))
    if existing is not None:
        if existing.role != UserRole.SUPER_ADMIN.value:
            existing.role = UserRole.SUPER_ADMIN.value
            existing.is_active = True
            db.add(existing)
        return existing

    admin = Student(
        full_name="מנהל מערכת ראשי",
        email=normalized_email,
        password_hash=hash_password(admin_password),
        campus=default_campus.name if default_campus else DEFAULT_CAMPUS,
        campus_id=default_campus.id if default_campus else None,
        role=UserRole.SUPER_ADMIN.value,
        is_verified=True,
        is_active=True,
    )
    db.add(admin)
    db.flush()
    logger.info("Bootstrapped super_admin account: %s", normalized_email)
    return admin


def seed_initial_data(db: Session) -> None:
    """Idempotently seed initial campuses (if empty), bootstrap super_admin, and baseline content."""
    now = datetime.now(timezone.utc)
    campuses = _seed_campuses_if_empty(db)
    by_code = {c.code: c for c in campuses}
    by_name = {c.name: c for c in campuses}

    primary_campus = by_code.get("mta") or (campuses[0] if campuses else None)
    tau = by_code.get("tau")
    bgu = by_code.get("bgu")

    # Backfill campus_id on any legacy student rows from v1
    if primary_campus is not None:
        legacy_students = db.scalars(
            select(Student).where(Student.campus_id.is_(None))
        ).all()
        for st in legacy_students:
            matched = by_name.get(st.campus)
            if matched is not None:
                st.campus_id = matched.id
                db.add(st)

    admin = _bootstrap_super_admin(db, primary_campus)

    # Seed baseline campaigns only if table is empty
    if (db.scalar(select(func.count(Campaign.id))) or 0) == 0:
        db.add_all(
            [
                Campaign(
                    title="מנוי לחדר כושר ליד המכללה האקדמית תל אביב-יפו - יעד עד 100 ₪ לחודש",
                    category="חדר כושר",
                    location="סביבת המכללה האקדמית תל אביב-יפו",
                    target_budget=100,
                    target_threshold=100,
                    status=CampaignStatus.COLLECTING_DEMAND.value,
                    description="מנוי חודשי גמיש ללא התחייבות שנתית, במרחק הליכה או נסיעה קצרה מהקמפוס ביפו.",
                    created_at=now - timedelta(days=1),
                ),
                Campaign(
                    title="רכישה קבוצתית של מחשבים ניידים לסטודנטים למדעי המחשב",
                    category="ציוד טכנולוגי",
                    location="המכללה האקדמית תל אביב-יפו",
                    target_budget=3200,
                    target_threshold=40,
                    status=CampaignStatus.COLLECTING_DEMAND.value,
                    description="לפטופ 14 אינץ׳ קל משקל עם 16GB RAM ואחריות יבואן רשמי ל-3 שנים.",
                    created_at=now - timedelta(days=2),
                ),
                Campaign(
                    title="כרטיסיית ארוחות צהריים מוזלות סביב הקמפוס ביפו",
                    category="מזון",
                    location="אזור יפו והקמפוס, תל אביב-יפו",
                    target_budget=35,
                    target_threshold=80,
                    status=CampaignStatus.RESEARCHING.value,
                    description="כרטיסייה של 10 ארוחות חמות ומאוזנות (כולל אופציות צמחוניות וטבעוניות) סמוך לקמפוס.",
                    created_at=now - timedelta(days=4),
                ),
            ]
        )

    # Seed baseline announcements only if table is empty
    if primary_campus and (db.scalar(select(func.count(Announcement.id))) or 0) == 0:
        seed_anns = [
            Announcement(
                campus_id=primary_campus.id,
                author_id=admin.id if admin else None,
                title="נפתחה ההרשמה למרתונים מסובסדים לקראת תקופת המבחנים",
                body="אגודת הסטודנטים פותחת קבוצות תגבור מסובסדות במבני נתונים, אלגוריתמים וסטטיסטיקה. מקומות מוגבלים — שריינו מקום דרך פורטל האגודה.",
                tag="חשוב • מבחנים",
                pinned=True,
                created_at=now - timedelta(hours=5),
                updated_at=now - timedelta(hours=5),
            ),
            Announcement(
                campus_id=primary_campus.id,
                author_id=admin.id if admin else None,
                title="שעות פתיחה מורחבות של הספרייה המרכזית",
                body="החל מיום ראשון הקרוב הספרייה תישאר פתוחה עד 23:00 לטובת הסטודנטים.",
                tag="שירותי קמפוס",
                pinned=False,
                created_at=now - timedelta(days=1),
                updated_at=now - timedelta(days=1),
            ),
        ]
        if tau:
            seed_anns.append(
                Announcement(
                    campus_id=tau.id,
                    author_id=admin.id if admin else None,
                    title="פתיחת הרשמה למלגת מעורבות חברתית סמסטר ב׳",
                    body="סטודנטים בקמפוס רמת אביב מוזמנים להגיש מועמדות למלגת האגודה עד סוף החודש.",
                    tag="מלגות",
                    pinned=True,
                    created_at=now - timedelta(hours=8),
                    updated_at=now - timedelta(hours=8),
                )
            )
        if bgu:
            seed_anns.append(
                Announcement(
                    campus_id=bgu.id,
                    author_id=admin.id if admin else None,
                    title="הסעות לילה חינם מהקמפוס לשכונות הסטודנטים",
                    body="קו השאטל של האגודה בבאר שבע פועל מדי ערב בין 20:00 ל-00:30.",
                    tag="תחבורה",
                    pinned=True,
                    created_at=now - timedelta(hours=10),
                    updated_at=now - timedelta(hours=10),
                )
            )
        db.add_all(seed_anns)

    # Seed baseline events only if table is empty
    if primary_campus and (db.scalar(select(func.count(Event.id))) or 0) == 0:
        seed_events = [
            Event(
                campus_id=primary_campus.id,
                title="יריד תעסוקה והייטק — משרות סטודנטים 2026",
                description="מפגש ישיר עם מגייסים וראשי צוותים מחברות טכנולוגיה מובילות, כולל עמדות בדיקת קורות חיים.",
                date_text="יום שלישי, 12.01 • 10:00–16:00",
                location="רחבת הדשא המרכזית, קמפוס יפו",
                image_url="https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80",
                created_at=now - timedelta(days=1),
            ),
            Event(
                campus_id=primary_campus.id,
                title="ערב סטנדאפ ומוזיקה במועדון הסטודנטים",
                description="כניסה חופשית לסטודנטים מאומתים בהצגת הפרופיל הדיגיטלי.",
                date_text="יום חמישי, 21.01 • 20:30",
                location="אולם האודיטוריום, בניין ווסטון",
                image_url="https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80",
                created_at=now - timedelta(days=2),
            ),
        ]
        if tau:
            seed_events.append(
                Event(
                    campus_id=tau.id,
                    title="האקתון AI ומוצרים סטודנטיאליים — 24 שעות",
                    description="בניית אבי-טיפוס חכמים עם מנטורים מהתעשייה ופרסים כספיים.",
                    date_text="חמישי–שישי, 28.01 • 14:00",
                    location="בניין צ׳ק פוינט, אוניברסיטת תל אביב",
                    image_url="https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=80",
                    created_at=now - timedelta(days=1),
                )
            )
        db.add_all(seed_events)

    # Seed baseline benefits only if table is empty
    if primary_campus and (db.scalar(select(func.count(Benefit.id))) or 0) == 0:
        db.add_all(
            [
                Benefit(
                    campus_id=primary_campus.id,
                    title="קפה הפוך גדול + מאפה בוקר טרי",
                    merchant_name="קפה שדרות יפו",
                    category="אוכל וקפה",
                    discount_label="55% הנחה",
                    price=14,
                    original_price=31,
                    description="שובר דיגיטלי לקפה גדול (כולל תחליפי חלב) ומאפה בוקר לבחירה בהצגת QR בקופה.",
                    image_url="https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80",
                    max_claims=300,
                    max_per_user=2,
                    expires_at=now + timedelta(days=90),
                    is_active=True,
                ),
                Benefit(
                    campus_id=primary_campus.id,
                    title="שבוע אימונים חופשי + ייעוץ מאמן אישי",
                    merchant_name="Pulse Fitness יפו",
                    category="ספורט וכושר",
                    discount_label="חינם לסטודנטים",
                    price=0,
                    original_price=120,
                    description="כרטיסיית התנסות ל-7 ימים מלאים כולל חדר משקולות ושיעורי סטודיו ללא התחייבות.",
                    image_url="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=80",
                    max_claims=150,
                    max_per_user=1,
                    expires_at=now + timedelta(days=60),
                    is_active=True,
                ),
                Benefit(
                    campus_id=None,
                    title="ארוחת צהריים עסקית מלאה + שתייה",
                    merchant_name="ביסטרו הקמפוס",
                    category="אוכל וקפה",
                    discount_label="42% הנחה",
                    price=34,
                    original_price=59,
                    description="מנה עיקרית חמה + 2 תוספות + לימונדה ביתית (קיימות אופציות צמחוניות וטבעוניות).",
                    image_url="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80",
                    max_claims=500,
                    max_per_user=3,
                    expires_at=now + timedelta(days=120),
                    is_active=True,
                ),
                Benefit(
                    campus_id=None,
                    title="הנחת סטודנט על אוזניות ANC ואביזרי לפטופ",
                    merchant_name="TechCampus Store",
                    category="ציוד טכנולוגי",
                    discount_label="₪120 הנחה",
                    price=279,
                    original_price=399,
                    description="הטבה ארצית לסטודנטים מאומתים על מגוון אוזניות מבטלות רעשים ואביזרי לימוד.",
                    image_url="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
                    max_claims=200,
                    max_per_user=1,
                    expires_at=now + timedelta(days=90),
                    is_active=True,
                ),
            ]
        )

    db.commit()
