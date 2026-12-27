import { Link } from 'react-router-dom';
import { ArrowRight, FileText, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';

export function TermsPage() {
  return (
    <div className="min-h-screen bg-[#F8F6F3] text-[#0F0F17]">
      <header className="sticky top-0 z-30 border-b border-[#EAE6DF] bg-[#F8F6F3]/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-[72px] max-w-4xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <Link to="/">
            <BrandLogo size="sm" subtitle="תקנון ותנאי שימוש" />
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[#525266] transition-colors hover:text-[#6C3DFF]"
          >
            <ArrowRight className="h-4 w-4" />
            <span>חזרה לדף הבית</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="sp-card p-6 sm:p-10 space-y-8">
          <div className="border-b border-[#EAE6DF] pb-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDE7FF] px-3.5 py-1 text-xs font-extrabold text-[#5B2EE6]">
              <FileText className="h-3.5 w-3.5" />
              <span>עודכן לאחרונה: דצמבר 2026</span>
            </span>
            <h1 className="mt-3 text-3xl font-black text-[#0F0F17]">
              תקנון ותנאי שימוש — Student Power
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#525266]">
              ברוכים הבאים ל-Student Power. השימוש באתר, בפורטל הסטודנטים, בשוברי ההטבות ובמנגנון
              הבעת העניין לרכישות קבוצתיות כפוף לתנאים המפורטים להלן.
            </p>
          </div>

          <section className="space-y-2.5">
            <h2 className="text-lg font-extrabold text-[#0F0F17]">
              1. מהות השירות — הבעת עניין בלתי מחייבת בלבד
            </h2>
            <div className="rounded-2xl border border-[#DDD6FE] bg-[#EDE7FF]/55 p-4 text-sm font-semibold leading-relaxed text-[#0F0F17]">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-[#5B2EE6]">
                <ShieldCheck className="h-4 w-4" />
                הבהרה חשובה:
              </span>{' '}
              הצטרפות לקמפיין רכישה קבוצתית או פתיחת בקשת ביקוש ב-Student Power מהווה{' '}
              <strong>הבעת עניין בלבד</strong> לצורך איגוד כוח קנייה סטודנטיאלי, ואינה מהווה
              הזמנה מחייבת, חוזה רכישה או התחייבות לתשלום כלשהו.
            </div>
            <p className="text-sm leading-relaxed text-[#525266]">
              בכל שלב לפני מימוש הצעה סופית מול בית העסק, רשאי/ת הסטודנט/ית להסיר את הבעת העניין
              בקליק ללא כל עלות או קנס.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-extrabold text-[#0F0F17]">
              2. מעמד הפלטפורמה כמתווך טכנולוגי
            </h2>
            <p className="text-sm leading-relaxed text-[#525266]">
              Student Power פועלת כפלטפורמה טכנולוגית המקשרת בין סטודנטים, אגודות סטודנטים ובתי
              עסק חיצוניים. אספקת המוצרים, איכות השירות, האחריות, המחיר הסופי בקופה והחשבונית
              ניתנים ישירות על ידי בתי העסק הרלוונטיים, ובאחריותם הבלעדית.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-extrabold text-[#0F0F17]">
              3. שוברי הטבה דיגיטליים (QR)
            </h2>
            <p className="text-sm leading-relaxed text-[#525266]">
              הטבות הניתנות למימוש באמצעות שובר QR דיגיטלי הן אישיות, כפופות למגבלת הכמות לסטודנט
              ולמלאי שנקבע על ידי בית העסק או אגודת הסטודנטים, ולתוקף המוצג על גבי השובר. בית העסק
              או אגודת הסטודנטים רשאים לאמת זהות סטודנטיאלית בעת המימוש.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-extrabold text-[#0F0F17]">
              4. חשבון משתמש ושימוש הוגן
            </h2>
            <p className="text-sm leading-relaxed text-[#525266]">
              המשתמש/ת מתחייב/ת למסור פרטים נכונים ומדויקים בעת ההרשמה, לשמור על סודיות הסיסמה
              האישית ולא לעשות שימוש לרעה במנגנון השוברים או הרכישות הקבוצתיות (לרבות פתיחת חשבונות
              פיקטיביים או העברת שוברים מסחרית). הנהלת המערכת רשאית להשעות חשבון או לבטל שובר במקרה
              של הפרת תנאים אלה.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-extrabold text-[#0F0F17]">
              5. דין חל ויצירת קשר
            </h2>
            <p className="text-sm leading-relaxed text-[#525266]">
              על תקנון זה ועל השימוש בפלטפורמה יחולו דיני מדינת ישראל בלבד. לכל שאלה, בירור או בקשה
              ניתן לפנות לצוות Student Power דרך אגודת הסטודנטים במוסד הלימודים שלך.
            </p>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE6DF] pt-6 text-sm font-bold">
            <Link to="/privacy" className="text-[#5B2EE6] hover:underline">
              מעבר למדיניות הפרטיות
            </Link>
            <Link to="/register" className="sp-btn-primary px-5 py-2.5 text-sm">
              להרשמה ל-Student Power
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
