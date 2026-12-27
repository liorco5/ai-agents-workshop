import { Link } from 'react-router-dom';
import { ArrowRight, FileText, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';

const TERMS_SECTIONS = [
  {
    num: '01',
    title: 'מהות השירות — הבעת עניין בלתי מחייבת בלבד',
    highlight:
      'הצטרפות לקמפיין רכישה קבוצתית או פתיחת בקשת ביקוש ב-Student Power מהווה הבעת עניין בלבד לצורך איגוד כוח קנייה סטודנטיאלי, ואינה מהווה הזמנה מחייבת, חוזה רכישה או התחייבות לתשלום כלשהו.',
    body: 'בכל שלב לפני מימוש הצעה סופית מול בית העסק, רשאי/ת הסטודנט/ית להסיר את הבעת העניין בקליק ללא כל עלות או קנס.',
  },
  {
    num: '02',
    title: 'מעמד הפלטפורמה כמתווך טכנולוגי',
    body: 'Student Power פועלת כפלטפורמה טכנולוגית המקשרת בין סטודנטים, אגודות סטודנטים ובתי עסק חיצוניים. אספקת המוצרים, איכות השירות, האחריות, המחיר הסופי בקופה והחשבונית ניתנים ישירות על ידי בתי העסק הרלוונטיים, ובאחריותם הבלעדית.',
  },
  {
    num: '03',
    title: 'שוברי הטבה דיגיטליים (QR)',
    body: 'הטבות הניתנות למימוש באמצעות שובר QR דיגיטלי הן אישיות, כפופות למגבלת הכמות לסטודנט ולמלאי שנקבע על ידי בית העסק או אגודת הסטודנטים, ולתוקף המוצג על גבי השובר. בית העסק או אגודת הסטודנטים רשאים לאמת זהות סטודנטיאלית בעת המימוש.',
  },
  {
    num: '04',
    title: 'חשבון משתמש ושימוש הוגן',
    body: 'המשתמש/ת מתחייב/ת למסור פרטים נכונים ומדויקים בעת ההרשמה, לשמור על סודיות הסיסמה האישית ולא לעשות שימוש לרעה במנגנון השוברים או הרכישות הקבוצתיות (לרבות פתיחת חשבונות פיקטיביים או העברת שוברים מסחרית). הנהלת המערכת רשאית להשעות חשבון או לבטל שובר במקרה של הפרת תנאים אלה.',
  },
  {
    num: '05',
    title: 'דין חל ויצירת קשר',
    body: 'על תקנון זה ועל השימוש בפלטפורמה יחולו דיני מדינת ישראל בלבד. לכל שאלה, בירור או בקשה ניתן לפנות לצוות Student Power דרך אגודת הסטודנטים במוסד הלימודים שלך.',
  },
];

export function TermsPage() {
  return (
    <div className="min-h-screen bg-[#F8F6F3] text-[#0F0F17]">
      <header className="sticky top-0 z-30 border-b border-[#EAE6DF] bg-[#F8F6F3]/92 backdrop-blur-md">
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

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="space-y-4 pb-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#13111C] px-3.5 py-1 text-xs font-extrabold text-[#C8FF00]">
            <FileText className="h-3.5 w-3.5" />
            <span>עודכן לאחרונה: דצמבר 2026</span>
          </span>
          <h1 className="sp-display-section text-[#0F0F17]">
            תקנון ותנאי שימוש — Student Power
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[#525266]">
            השימוש באתר, בפורטל הסטודנטים של המכללה האקדמית תל אביב-יפו, בשוברי
            ההטבות ובמנגנון הבעת העניין לרכישות קבוצתיות כפוף לתנאים המפורטים
            להלן.
          </p>
        </div>

        <div className="divide-y divide-[#EAE6DF] border-y border-[#EAE6DF]">
          {TERMS_SECTIONS.map((sec) => (
            <section
              key={sec.num}
              className="grid gap-4 py-8 sm:grid-cols-12 sm:gap-8"
            >
              <div className="flex items-baseline gap-3 sm:col-span-4">
                <span className="font-mono text-lg font-black text-[#6C3DFF] tabular-nums">
                  {sec.num}
                </span>
                <h2 className="text-lg font-black leading-snug text-[#0F0F17]">
                  {sec.title}
                </h2>
              </div>
              <div className="space-y-3 sm:col-span-8">
                {sec.highlight && (
                  <div className="rounded-l-2xl border-r-4 border-[#6C3DFF] bg-[#EDE7FF]/65 p-4 text-sm font-semibold leading-relaxed text-[#0F0F17]">
                    <span className="inline-flex items-center gap-1.5 font-extrabold text-[#5B2EE6]">
                      <ShieldCheck className="h-4 w-4" />
                      הבהרה מחייבת:
                    </span>{' '}
                    {sec.highlight}
                  </div>
                )}
                <p className="text-sm leading-relaxed text-[#525266] sm:text-base">
                  {sec.body}
                </p>
              </div>
            </section>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/privacy"
            className="inline-flex min-h-[44px] items-center text-sm font-extrabold text-[#5B2EE6] hover:underline"
          >
            מעבר למדיניות הפרטיות
          </Link>
          <Link
            to="/register"
            className="sp-btn-dark inline-flex items-center px-6 py-3 text-sm"
          >
            להרשמה ל-Student Power
          </Link>
        </div>
      </main>
    </div>
  );
}
