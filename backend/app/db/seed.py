from datetime import datetime, timedelta, timezone
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models import Campaign, CampaignStatus, DemandRequest, Student

DEFAULT_CAMPUS = "המכללה האקדמית תל אביב-יפו"


def seed_initial_data(db: Session) -> None:
    """Populate realistic initial Hebrew campaigns and student demand records if DB is empty."""
    existing_campaigns = db.scalar(select(func.count(Campaign.id))) or 0
    if existing_campaigns > 0:
        return

    now = datetime.now(timezone.utc)
    shared_seed_hash = hash_password("Student123!")

    # Primary demo student account for quick evaluation
    demo_student = Student(
        full_name="נועה כהן",
        email="demo@mta.ac.il",
        password_hash=shared_seed_hash,
        campus=DEFAULT_CAMPUS,
        is_verified=True,
        created_at=now - timedelta(days=12),
    )
    db.add(demo_student)

    # Synthetic student pool so aggregated counts reflect real DemandRequest rows
    seed_students: list[Student] = []
    for idx in range(1, 90):
        seed_students.append(
            Student(
                full_name=f"סטודנט/ית #{idx}",
                email=f"student{idx}@mta.ac.il",
                password_hash=shared_seed_hash,
                campus=DEFAULT_CAMPUS,
                is_verified=True,
                created_at=now - timedelta(days=10, minutes=idx),
            )
        )
    db.add_all(seed_students)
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

    db.commit()
