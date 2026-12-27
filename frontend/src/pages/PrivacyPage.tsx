import { Link } from 'react-router-dom';
import { ArrowRight, Lock } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';

export function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#F8F6F3] text-[#0F0F17]">
      <header className="sticky top-0 z-30 border-b border-[#EAE6DF] bg-[#F8F6F3]/95 backdrop-blur-md">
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

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="sp-card p-6 sm:p-10 space-y-8">
          <div className="border-b border-[#EAE6DF] pb-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDE7FF] px-3.5 py-1 text-xs font-extrabold text-[#5B2EE6]">
              <Lock className="h-3.5 w-3.5" />
              <span>עודכן לאחרונה: דצמבר 2026</span>
            </span>
            <h1 className="mt-3 text-3xl font-black text-[#0F0F17]">
              מדיניות פרטיות — Student Power
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#525266]">
              אנו מכבדים את פרטיות הסטודנטים ומחויבים להגן על המידע האישי בהתאם לחוק הגנת הפרטיות,
              התשמ״א-1981 ותקנות אבטחת המידע בישראל.
            </p>
          </div>

          <section className="space-y-2.5">
            <h2 className="text-lg font-extrabold text-[#0F0F17]">
              1. איזה מידע אנו אוספים
            </h2>
            <ul className="list-disc space-y-1.5 pr-5 text-sm leading-relaxed text-[#525266]">
              <li>פרטי הרשמה בסיסיים: שם מלא, כתובת אימייל ומוסד לימודים אקדמי.</li>
              <li>פעילות בפלטפורמה: הבעות עניין בקמפיינים קבוצתיים ושוברי QR שהופקו ומומשו.</li>
              <li>אנו <strong>לא</strong> אוספים או שומרים פרטי כרטיסי אשראי או אמצעי תשלום.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-extrabold text-[#0F0F17]">
              2. מטרות השימוש במידע
            </h2>
            <p className="text-sm leading-relaxed text-[#525266]">
              המידע משמש לצורך הפעלת פורטל הקמפוס האישי שלך, אימות זכאות להטבות ושוברי QR מול
              אגודת הסטודנטים ובתי העסק, ואיגוד נתוני ביקוש מצרפיים (אנונימיים) לצורך משא ומתן על
              מחירים קבוצתיים טובים יותר עבור הסטודנטים.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-extrabold text-[#0F0F17]">
              3. שיתוף מידע ואבטחה
            </h2>
            <p className="text-sm leading-relaxed text-[#525266]">
              אנו לא מוכרים מידע אישי של סטודנטים לגורמי צד שלישי. סיסמאות נשמרות בצורה מוצפנת
              וחד-כיוונית (bcrypt), הגישה לנתונים מופרדת לפי מוסד לימודים והרשאות (RBAC), וכל פעולה
              ניהולית מתועדת ביומן ביקורת מאובטח.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-extrabold text-[#0F0F17]">
              4. זכויות המשתמש/ת לעיון, תיקון ומחיקה
            </h2>
            <p className="text-sm leading-relaxed text-[#525266]">
              באפשרותך לעדכן את שמך וסיסמתך בכל עת דרך אזור ״הפרופיל שלי״ בפורטל הסטודנט. לבקשת
              עיון מלא במידע או מחיקת חשבון, ניתן לפנות למנהלי המערכת או לנציגי אגודת הסטודנטים
              בקמפוס שלך.
            </p>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE6DF] pt-6 text-sm font-bold">
            <Link to="/terms" className="text-[#5B2EE6] hover:underline">
              מעבר לתקנון ותנאי השימוש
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
