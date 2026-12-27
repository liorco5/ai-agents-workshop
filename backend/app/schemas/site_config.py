from datetime import datetime
from typing import Literal
from urllib.parse import urlparse
from pydantic import BaseModel, Field, field_validator

HEX_COLOR_PATTERN = r"^#[0-9A-Fa-f]{6}$"
VALID_SECTION_KEYS = (
    "hero",
    "marquee",
    "how_it_works",
    "live_pulse",
    "campus_hub",
    "active_campuses",
    "faq",
)


def validate_safe_url(value: str) -> str:
    """Allow only empty strings, relative /api/v1/media/... paths, or http(s) URLs. Block javascript:, data:, vbscript:."""
    cleaned = (value or "").strip()
    if not cleaned:
        return ""
    lower = cleaned.lower()
    if lower.startswith(("javascript:", "data:", "vbscript:", "file:")):
        raise ValueError("כתובת קישור או תמונה אינה בטוחה (פרוטוקול אסור)")
    if cleaned.startswith("/api/v1/media/"):
        return cleaned
    parsed = urlparse(cleaned)
    if parsed.scheme in ("http", "https") and parsed.netloc:
        return cleaned
    raise ValueError(
        "יש להזין כתובת תקינה המתחילה ב-https://, http:// או נתיב מדיה פנימי (/api/v1/media/...)"
    )


class HowItWorksStepConfig(BaseModel):
    title: str = Field(..., min_length=1, max_length=160)
    kicker: str = Field(default="", max_length=80)
    body: str = Field(..., min_length=1, max_length=600)


class CampusHubRowConfig(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    tag: str = Field(default="", max_length=80)
    description: str = Field(..., min_length=1, max_length=500)


class FaqItemConfig(BaseModel):
    question: str = Field(..., min_length=1, max_length=240)
    answer: str = Field(..., min_length=1, max_length=1200)


class LegalSectionConfig(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    body: str = Field(..., min_length=1, max_length=3000)
    highlight: str = Field(default="", max_length=1000)


class SiteThemeConfig(BaseModel):
    primary_color: str = Field(default="#6C3DFF", pattern=HEX_COLOR_PATTERN)
    dark_band_color: str = Field(default="#13111C", pattern=HEX_COLOR_PATTERN)
    accent_color: str = Field(default="#C8FF00", pattern=HEX_COLOR_PATTERN)
    canvas_color: str = Field(default="#F8F6F3", pattern=HEX_COLOR_PATTERN)
    hero_style: Literal["diagonal", "minimal", "bold_dark"] = "diagonal"
    show_marquee: bool = True
    section_order: list[str] = Field(
        default_factory=lambda: list(VALID_SECTION_KEYS)
    )
    section_visibility: dict[str, bool] = Field(
        default_factory=lambda: {k: True for k in VALID_SECTION_KEYS}
    )

    @field_validator("section_order")
    @classmethod
    def _validate_section_order(cls, value: list[str]) -> list[str]:
        cleaned: list[str] = []
        for item in value:
            if item in VALID_SECTION_KEYS and item not in cleaned:
                cleaned.append(item)
        for key in VALID_SECTION_KEYS:
            if key not in cleaned:
                cleaned.append(key)
        return cleaned

    @field_validator("section_visibility")
    @classmethod
    def _validate_section_visibility(cls, value: dict[str, bool]) -> dict[str, bool]:
        merged = {k: True for k in VALID_SECTION_KEYS}
        for key, visible in value.items():
            if key in VALID_SECTION_KEYS:
                merged[key] = bool(visible)
        return merged


class LandingPageConfig(BaseModel):
    hero_badge: str = Field(
        default="פלטפורמת הסטודנטים ואגודות הסטודנטים בישראל",
        max_length=140,
    )
    hero_title: str = Field(
        default="הכוח הקבוצתי של הסטודנטים.",
        max_length=220,
    )
    hero_subtitle: str = Field(
        default=(
            "הטבות בלעדיות בקמפוס ובארץ, רכישות קבוצתיות חכמות בלי התחייבות מראש, "
            "וכל הודעות ואירועי אגודת הסטודנטים במקום אחד — מותאם אישית למוסד הלימודים שלך."
        ),
        max_length=600,
    )
    primary_cta_label: str = Field(default="הצטרפו חינם עכשיו", max_length=80)
    secondary_cta_label: str = Field(default="מה קורה בקמפוסים", max_length=80)
    hero_image_url: str = Field(default="", max_length=1200)
    hero_image_alt: str = Field(
        default="סטודנטים בקהילת הקמפוסים של Student Power בישראל",
        max_length=200,
    )

    @field_validator("hero_image_url")
    @classmethod
    def _check_hero_url(cls, value: str) -> str:
        return validate_safe_url(value)

    marquee_items: list[str] = Field(
        default_factory=lambda: [
            "הכוח הקבוצתי של הסטודנטים בישראל",
            "כוח קנייה קבוצתי ללא התחייבות",
            "הטבות בלעדיות בקמפוס ובארץ",
            "לוח הודעות ואירועי האגודה",
            "0 ₪ עלות הצטרפות",
        ],
        max_length=12,
    )
    how_it_works_kicker: str = Field(default="איך זה עובד", max_length=80)
    how_it_works_title: str = Field(
        default="שלושה צעדים פשוטים מהקמפוס ועד לחיסכון.",
        max_length=200,
    )
    how_it_works_steps: list[HowItWorksStepConfig] = Field(
        default_factory=lambda: [
            HowItWorksStepConfig(
                kicker="פתיחת חשבון מהירה",
                title="בוחרים מוסד לימודים ונרשמים חינם",
                body=(
                    "פותחים חשבון תוך חצי דקה, בוחרים את המוסד האקדמי שלכם "
                    "ומקבלים פורטל מותאם אישית לקמפוס — בלי כרטיס אשראי ובלי התחייבות."
                ),
            ),
            HowItWorksStepConfig(
                kicker="איגוד כוח קנייה",
                title="מצטרפים לרכישות קבוצתיות או בוחרים הטבות בלעדיות",
                body=(
                    "מביעים עניין בקליק בקמפיינים שמעניינים אתכם, או מזמינים "
                    "שוברי הטבה ישירים לבתי עסק בקמפוס וברשתות ארציות."
                ),
            ),
            HowItWorksStepConfig(
                kicker="חיסכון אמיתי",
                title="מממשים וחוסכים — הכול במקום אחד",
                body=(
                    "ברגע שקמפיין מגיע ליעד הסטודנטים, פונים לבתי העסק עם כוח "
                    "קנייה מוכח. ההחלטה הסופית אם לרכוש תמיד נשארת אצלכם."
                ),
            ),
        ],
        max_length=8,
    )
    live_pulse_badge: str = Field(default="מה קורה עכשיו בפלטפורמה", max_length=100)
    live_pulse_title: str = Field(
        default="קמפיינים והטבות חיות מהקמפוסים.",
        max_length=200,
    )
    live_pulse_subtitle: str = Field(
        default=(
            "נתונים אמיתיים בזמן אמת ישירות ממסד הנתונים של הפלטפורמה — "
            "נכנסים לפורטל האישי כדי להצטרף לקמפיין או לממש הטבה."
        ),
        max_length=400,
    )
    campus_hub_kicker: str = Field(
        default="פלטפורמה אחת לכל מוסד אקדמי",
        max_length=120,
    )
    campus_hub_title: str = Field(
        default="לא רק הנחות — הבית הדיגיטלי של הקמפוס.",
        max_length=200,
    )
    campus_hub_rows: list[CampusHubRowConfig] = Field(
        default_factory=lambda: [
            CampusHubRowConfig(
                tag="עדכונים שוטפים",
                title="לוח הודעות האגודה",
                description=(
                    "הודעות נעוצות, מלגות, שינויים בקמפוס ועדכונים חשובים "
                    "מאגודת הסטודנטים שלכם ישירות בפיד נקי אחד."
                ),
            ),
            CampusHubRowConfig(
                tag="כוח קנייה קבוצתי",
                title="יוזמות רכש קבוצתי",
                description=(
                    "מתארגנים יחד על מנויים לחדרי כושר, ציוד טכנולוגי ושירותים "
                    "יומיומיים — בהבעת עניין בלבד וללא התחייבות."
                ),
            ),
            CampusHubRowConfig(
                tag="מימוש בקמפוס ובארץ",
                title="הטבות שוטפות לסטודנטים",
                description=(
                    "הנחות קבועות ומתחלפות בבתי קפה, אוכל, כושר, ציוד ופנאי — "
                    "מקומיות לקמפוס שלך וארציות לכל הסטודנטים."
                ),
            ),
            CampusHubRowConfig(
                tag="חיי קמפוס",
                title="אירועים בקמפוס",
                description=(
                    "ימי סטודנט, סדנאות קריירה, הקרנות ומפגשים חברתיים "
                    "במוסד הלימודים שלך — עם כל התאריכים והמיקומים."
                ),
            ),
        ],
        max_length=8,
    )
    active_campuses_kicker: str = Field(
        default="מוסדות אקדמיים מחוברים",
        max_length=120,
    )
    active_campuses_title: str = Field(
        default="הקמפוסים הפעילים בפלטפורמה",
        max_length=200,
    )
    active_campuses_subtitle: str = Field(
        default=(
            "לכל קמפוס מיתוג ייחודי, לוח הודעות רשמי של אגודת הסטודנטים, "
            "אירועים מקומיים והטבות מותאמות."
        ),
        max_length=400,
    )
    faq_kicker: str = Field(default="שאלות נפוצות", max_length=80)
    faq_title: str = Field(
        default="כל מה שחשוב לדעת לפני שנכנסים",
        max_length=200,
    )
    faq_items: list[FaqItemConfig] = Field(
        default_factory=lambda: [
            FaqItemConfig(
                question="האם הצטרפות לרכישה קבוצתית מחייבת אותי לשלם?",
                answer=(
                    "ממש לא. הבעת עניין בקמפיין היא בלתי מחייבת לחלוטין ואינה "
                    "כוללת הזנת אמצעי תשלום. רק לאחר שהקמפיין מגיע ליעד "
                    "ומתגבשת הצעה משתלמת, כל סטודנט בוחר בעצמו אם לממש."
                ),
            ),
            FaqItemConfig(
                question="למי מיועדת הפלטפורמה?",
                answer=(
                    "Student Power מיועדת לסטודנטים, סטודנטיות ואגודות סטודנטים "
                    "במוסדות אקדמיים בישראל, ומרכזת עבור כל קמפוס את ההטבות, "
                    "הרכישות הקבוצתיות, לוח ההודעות והאירועים במקום אחד."
                ),
            ),
            FaqItemConfig(
                question="איך מציעים רכישה קבוצתית חדשה?",
                answer=(
                    "לאחר ההרשמה לוחצים בפורטל על ״בקשת ביקוש חדשה״, בוחרים "
                    "קטגוריה ותקציב יעד, ומשתפים עם חברים בקבוצות הוואטסאפ של "
                    "המחלקה כדי לצבור תאוצה."
                ),
            ),
            FaqItemConfig(
                question="האם ההצטרפות עולה כסף?",
                answer=(
                    "לא — פתיחת חשבון והשימוש בפורטל הם חינמיים לחלוטין "
                    "לסטודנטים."
                ),
            ),
        ],
        max_length=15,
    )
    closing_badge: str = Field(
        default="Student Power • קהילת הסטודנטים בישראל",
        max_length=120,
    )
    closing_title: str = Field(
        default="מוכנים להרגיש מה קורה כשסטודנטים מתאגדים ביחד?",
        max_length=220,
    )
    closing_subtitle: str = Field(
        default=(
            "הצטרפו חינם לפורטל הקמפוס שלכם, התעדכנו באירועי האגודה והשפיעו "
            "על העסקאות הקבוצתיות הבאות."
        ),
        max_length=400,
    )
    closing_cta_label: str = Field(default="פתיחת חשבון חינם עכשיו", max_length=80)
    footer_tagline: str = Field(
        default="פלטפורמת כוח הקנייה והטבות הסטודנטים בישראל • הבעת עניין אינה התחייבות לרכישה",
        max_length=200,
    )


class AuthPageConfig(BaseModel):
    login_headline: str = Field(default="כניסה לחשבון שלך", max_length=140)
    login_subtitle: str = Field(
        default="הזינו אימייל וסיסמה ותועברו אוטומטית לפורטל הקמפוס האישי.",
        max_length=300,
    )
    register_headline: str = Field(default="הצטרפות ל-Student Power", max_length=140)
    register_subtitle: str = Field(
        default="הרשמה קצרה וחינמית לסטודנטים במוסדות האקדמיים הפעילים בפלטפורמה.",
        max_length=300,
    )
    showcase_title: str = Field(
        default="הכוח הקבוצתי של הסטודנטים במקום אחד.",
        max_length=200,
    )
    showcase_subtitle: str = Field(
        default=(
            "הטבות בלעדיות בקמפוס ובארץ, רכישות קבוצתיות ללא התחייבות, אירועי אגודה "
            "ועדכונים חיים — מותאם למוסד הלימודים שלך."
        ),
        max_length=400,
    )
    showcase_image_url: str = Field(default="", max_length=1200)
    showcase_image_alt: str = Field(
        default="קהילת הסטודנטים של Student Power",
        max_length=200,
    )

    @field_validator("showcase_image_url")
    @classmethod
    def _check_showcase_url(cls, value: str) -> str:
        return validate_safe_url(value)


class PortalPageConfig(BaseModel):
    welcome_kicker: str = Field(default="פורטל הסטודנט", max_length=100)
    empty_benefits_title: str = Field(default="אין הטבות זמינות כרגע", max_length=140)
    empty_benefits_description: str = Field(
        default="בקרוב יעלו הטבות חדשות מאגודת הסטודנטים שלך.",
        max_length=300,
    )
    empty_campaigns_title: str = Field(default="אין קמפיינים פעילים כרגע", max_length=140)
    empty_campaigns_description: str = Field(
        default="פתחו את בקשת הביקוש הראשונה ואספו את הסטודנטים בקמפוס.",
        max_length=300,
    )
    non_binding_title: str = Field(
        default="הבעת עניין ללא התחייבות",
        max_length=140,
    )
    non_binding_text: str = Field(
        default=(
            "הצטרפות לקמפיין היא הבעת עניין בלבד לצורך איגוד כוח קנייה "
            "סטודנטיאלי — ללא הזנת אשראי וללא התחייבות לרכישה."
        ),
        max_length=500,
    )


class LegalPagesConfig(BaseModel):
    terms_title: str = Field(
        default="תקנון ותנאי שימוש — Student Power",
        max_length=200,
    )
    terms_updated_label: str = Field(
        default="עודכן לאחרונה: דצמבר 2026",
        max_length=100,
    )
    terms_intro: str = Field(
        default=(
            "השימוש באתר, בפורטל הסטודנטים של המוסדות האקדמיים המחוברים לפלטפורמה, "
            "בשוברי ההטבות ובמנגנון הבעת העניין לרכישות קבוצתיות כפוף "
            "לתנאים המפורטים להלן."
        ),
        max_length=800,
    )
    terms_sections: list[LegalSectionConfig] = Field(
        default_factory=lambda: [
            LegalSectionConfig(
                title="מהות השירות — הבעת עניין בלתי מחייבת בלבד",
                highlight=(
                    "הצטרפות לקמפיין רכישה קבוצתית או פתיחת בקשת ביקוש "
                    "ב-Student Power מהווה הבעת עניין בלבד לצורך איגוד כוח "
                    "קנייה סטודנטיאלי, ואינה מהווה הזמנה מחייבת, חוזה רכישה "
                    "או התחייבות לתשלום כלשהו."
                ),
                body=(
                    "בכל שלב לפני מימוש הצעה סופית מול בית העסק, רשאי/ת "
                    "הסטודנט/ית להסיר את הבעת העניין בקליק ללא כל עלות או קנס."
                ),
            ),
            LegalSectionConfig(
                title="מעמד הפלטפורמה כמתווך טכנולוגי",
                body=(
                    "Student Power פועלת כפלטפורמה טכנולוגית המקשרת בין "
                    "סטודנטים, אגודות סטודנטים ובתי עסק חיצוניים. אספקת "
                    "המוצרים, איכות השירות, האחריות, המחיר הסופי בקופה "
                    "והחשבונית ניתנים ישירות על ידי בתי העסק הרלוונטיים, "
                    "ובאחריותם הבלעדית."
                ),
            ),
            LegalSectionConfig(
                title="שוברי הטבה דיגיטליים (QR)",
                body=(
                    "הטבות הניתנות למימוש באמצעות שובר QR דיגיטלי הן אישיות, "
                    "כפופות למגבלת הכמות לסטודנט ולמלאי שנקבע על ידי בית העסק "
                    "או אגודת הסטודנטים, ולתוקף המוצג על גבי השובר. בית העסק "
                    "או אגודת הסטודנטים רשאים לאמת זהות סטודנטיאלית בעת המימוש."
                ),
            ),
            LegalSectionConfig(
                title="חשבון משתמש ושימוש הוגן",
                body=(
                    "המשתמש/ת מתחייב/ת למסור פרטים נכונים ומדויקים בעת "
                    "ההרשמה, לשמור על סודיות הסיסמה האישית ולא לעשות שימוש "
                    "לרעה במנגנון השוברים או הרכישות הקבוצתיות (לרבות פתיחת "
                    "חשבונות פיקטיביים או העברת שוברים מסחרית). הנהלת המערכת "
                    "רשאית להשעות חשבון או לבטל שובר במקרה של הפרת תנאים אלה."
                ),
            ),
            LegalSectionConfig(
                title="דין חל ויצירת קשר",
                body=(
                    "על תקנון זה ועל השימוש בפלטפורמה יחולו דיני מדינת ישראל "
                    "בלבד. לכל שאלה, בירור או בקשה ניתן לפנות לצוות Student "
                    "Power דרך אגודת הסטודנטים במוסד הלימודים שלך."
                ),
            ),
        ],
        max_length=20,
    )
    privacy_title: str = Field(
        default="מדיניות פרטיות — Student Power",
        max_length=200,
    )
    privacy_updated_label: str = Field(
        default="עודכן לאחרונה: דצמבר 2026",
        max_length=100,
    )
    privacy_intro: str = Field(
        default=(
            "אנו מכבדים את פרטיות הסטודנטים ומחויבים להגן על המידע האישי "
            "בהתאם לחוק הגנת הפרטיות, התשמ״א-1981 ותקנות אבטחת המידע בישראל."
        ),
        max_length=800,
    )
    privacy_sections: list[LegalSectionConfig] = Field(
        default_factory=lambda: [
            LegalSectionConfig(
                title="איזה מידע אנו אוספים",
                body=(
                    "פרטי הרשמה בסיסיים (שם מלא, כתובת אימייל ומוסד לימודים "
                    "אקדמי) ופעילות בפלטפורמה (הבעות עניין בקמפיינים קבוצתיים "
                    "ושוברי QR שהופקו ומומשו). אנו לא אוספים או שומרים פרטי "
                    "כרטיסי אשראי או אמצעי תשלום."
                ),
            ),
            LegalSectionConfig(
                title="מטרות השימוש במידע",
                body=(
                    "המידע משמש לצורך הפעלת פורטל הקמפוס האישי שלך, אימות "
                    "זכאות להטבות ושוברי QR מול אגודת הסטודנטים ובתי העסק, "
                    "ואיגוד נתוני ביקוש מצרפיים (אנונימיים) לצורך משא ומתן על "
                    "מחירים קבוצתיים טובים יותר עבור הסטודנטים."
                ),
            ),
            LegalSectionConfig(
                title="שיתוף מידע ואבטחה",
                body=(
                    "אנו לא מוכרים מידע אישי של סטודנטים לגורמי צד שלישי. "
                    "סיסמאות נשמרות בצורה מוצפנת וחד-כיוונית (bcrypt), הגישה "
                    "לנתונים מופרדת לפי מוסד לימודים והרשאות (RBAC), וכל פעולה "
                    "ניהולית מתועדת ביומן ביקורת מאובטח."
                ),
            ),
            LegalSectionConfig(
                title="זכויות לעיון, תיקון ומחיקה",
                body=(
                    "באפשרותך לעדכן את שמך וסיסמתך בכל עת דרך אזור ״הפרופיל "
                    "שלי״ בפורטל הסטודנט. לבקשת עיון מלא במידע או מחיקת "
                    "חשבון, ניתן לפנות למנהלי המערכת או לנציגי אגודת "
                    "הסטודנטים בקמפוס שלך."
                ),
            ),
        ],
        max_length=20,
    )


class AccessibilityPageConfig(BaseModel):
    coordinator_name: str = Field(
        default="רכז/ת הנגישות — Student Power",
        max_length=140,
    )
    coordinator_email: str = Field(
        default="accessibility@studentpower.co.il",
        max_length=180,
    )
    coordinator_phone: str = Field(
        default="03-680-3300",
        max_length=40,
    )
    last_updated: str = Field(
        default="דצמבר 2026",
        max_length=80,
    )
    statement_notes: str = Field(
        default=(
            "אנו ממשיכים לפעול לשיפור מתמיד של נגישות האתר והשירותים הדיגיטליים "
            "עבור כלל הסטודנטים והסטודנטיות במוסדות האקדמיים בישראל."
        ),
        max_length=1200,
    )


class SitePagesConfig(BaseModel):
    landing: LandingPageConfig = Field(default_factory=LandingPageConfig)
    auth: AuthPageConfig = Field(default_factory=AuthPageConfig)
    portal: PortalPageConfig = Field(default_factory=PortalPageConfig)
    legal: LegalPagesConfig = Field(default_factory=LegalPagesConfig)
    accessibility: AccessibilityPageConfig = Field(
        default_factory=AccessibilityPageConfig
    )


class SiteConfigPayload(BaseModel):
    theme: SiteThemeConfig = Field(default_factory=SiteThemeConfig)
    pages: SitePagesConfig = Field(default_factory=SitePagesConfig)


class SiteConfigResponse(SiteConfigPayload):
    updated_at: datetime | None = None
    updated_by_id: int | None = None


def get_default_site_config() -> SiteConfigPayload:
    """Return factory-default theme and Hebrew all-pages CMS configuration."""
    return SiteConfigPayload()
