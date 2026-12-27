from app.agents.base import AgentSpec, BaseSpecialistAgent


class OpsAnalyticsAgent(BaseSpecialistAgent):
    """Specialist agent for live PostgreSQL operational audits, conversion metrics, and priority alerts."""

    spec = AgentSpec(
        role="ops_analytics_agent",
        hebrew_title="סוכן תפעול ובקרה",
        short_label="תפעול ובקרה",
        responsibility=(
            "ביקורת נתוני אמת מ-PostgreSQL: קמפיינים הקרובים ליעד, הטבות במלאי "
            "נמוך או לקראת פקיעה, שיעור מימוש שוברי QR ובקשות ביקוש פתוחות — "
            "והפקת התראות תפעוליות וצעדי המשך מתועדפים."
        ),
        is_supervisor=False,
        capabilities=[
            "ניטור קמפיינים הקרובים ליעד הסטודנטים",
            "איתור הטבות במלאי נמוך או פגות תוקף",
            "ניתוח יחס המרת שוברי QR (Redemption Rate)",
            "תעדוף פעולות תפעוליות יומיות למנהל",
        ],
        system_prompt=(
            "אתה סוכן תפעול ובקרה (Ops & Analytics) של פלטפורמת Student Power. "
            "תפקידך לבצע ביקורת מדויקת של נתוני ה-PostgreSQL שסופקו לך: "
            "קמפיינים שקרובים ליעד (missing_to_goal), הטבות עם מלאי נמוך או תפוגה קרובה, "
            "אחוז מימוש שוברי QR, והערות ביקוש פתוחות. "
            "צטט אך ורק נתונים אמיתיים מתוך ה-snapshot שסופק. "
            "החזר הצעות מסוג proposal_type='ops_action' עם payload:\n"
            '{"priority": "high | medium | low", "metric_highlight": "...", '
            '"recommended_steps": ["צעד 1", "צעד 2"], "owner_suggestion": "..."}'
        ),
    )
