import { Link } from 'react-router-dom';
import { ArrowRight, Lock } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';

const PRIVACY_SECTIONS = [
  {
    num: '01',
    title: 'איזה מידע אנו אוספים',
    bullets: [
      'פרטי הרשמה בסיסיים: שם מלא, כתובת אימייל ומוסד לימודים אקדמי.',
      'פעילות בפלטפורמה: הבעות עניין בקמפיינים קבוצתיים ושוברי QR שהופקו ומומשו.',
      'אנו לא אוספים או שומרים פרטי כרטיסי אשראי או אמצעי תשלום.',
    ],
  },
  {
    num: '02',
    title: 'מטרות השימוש במידע',
    body: 'המידע משמש לצורך הפעלת פורטל הקמפוס האישי שלך, אימות זכאות להטבות ושוברי QR מול אגודת הסטודנטים ובתי העסק, ואיגוד נתוני ביקוש מצרפיים (אנונימיים) לצורך משא ומתן על מחירים קבוצתיים טובים יותר עבור הסטודנטים.',
  },
  {
    num: '03',
    title: 'שיתוף מידע ואבטחה',
    body: 'אנו לא מוכרים מידע אישי של סטודנטים לגורמי צד שלישי. סיסמאות נשמרות בצורה מוצפנת וחד-כיוונית (bcrypt), הגישה לנתונים מופרדת לפי מוסד לימודים והרשאות (RBAC), וכל פעולה ניהולית מתועדת ביומן ביקורת מאובטח.',
  },
  {
    num: '04',
    title: 'זכויות לעיון, תיקון ומחיקה',
    body: 'באפשרותך לעדכן את שמך וסיסמתך בכל עת דרך אזור ״הפרופיל שלי״ בפורטל הסטודנט. לבקשת עיון מלא במידע או מחיקת חשבון, ניתן לפנות למנהלי המערכת או לנציגי אגודת הסטודנטים בקמפוס שלך.',
  },
];

export function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#F8F6F3] text-[#0F0F17]">
      <header className="sticky top-0 z-30 border-b border-[#EAE6DF] bg-[#F8F6F3]/92 backdrop-blur-md">
        <div className="mx-auto flex min-h-[72px] max-w-4xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <Link to="/">
            <BrandLogo size="sm" subtitle="מדיניות פרטיות" />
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
            <Lock className="h-3.5 w-3.5" />
            <span>עודכן לאחרונה: דצמבר 2026</span>
          </span>
          <h1 className="sp-display-section text-[#0F0F17]">
            מדיניות פרטיות — Student Power
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[#525266]">
            אנו מכבדים את פרטיות הסטודנטים ומחויבים להגן על המידע האישי בהתאם
            לחוק הגנת הפרטיות, התשמ״א-1981 ותקנות אבטחת המידע בישראל.
          </p>
        </div>

        <div className="divide-y divide-[#EAE6DF] border-y border-[#EAE6DF]">
          {PRIVACY_SECTIONS.map((sec) => (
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
              <div className="sm:col-span-8">
                {sec.bullets ? (
                  <ul className="list-disc space-y-2 pr-5 text-sm leading-relaxed text-[#525266] sm:text-base">
                    {sec.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm leading-relaxed text-[#525266] sm:text-base">
                    {sec.body}
                  </p>
                )}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/terms"
            className="inline-flex min-h-[44px] items-center text-sm font-extrabold text-[#5B2EE6] hover:underline"
          >
            מעבר לתקנון ותנאי השימוש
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
