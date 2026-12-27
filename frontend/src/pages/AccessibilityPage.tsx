import { Link } from 'react-router-dom';
import {
  Accessibility,
  ArrowRight,
  CheckCircle2,
  Mail,
  Phone,
  UserCheck,
} from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { useAccessibility } from '../context/accessibilityStore';
import { useSiteConfig } from '../context/siteConfigStore';

const IMPLEMENTED_FEATURES = [
  'מבנה סמנטי תקני בעברית (lang="he" dir="rtl") עם אזורי ציון דרך (<header>, <nav>, <main>, <footer>) והיררכיית כותרות רציפה (H1 → H2 → H3).',
  'קישור "דלג לתוכן הראשי" כרכיב הראשון בסדר הפוקוס של המקלדת בכל עמודי האתר.',
  'ניווט מקלדת מלא (Tab / Shift+Tab / Enter / Escape) עם טבעת מיקוד בולטת (:focus-visible) ולכידת פוקוס (Focus Trap) בכל החלונות הקופצים ותפריטי המובייל.',
  'בקרת תנועה מלאה: כפתור עצירה/הפעלה ישיר על סרט הכותרות הנע, כיבוד העדפת המערכת (prefers-reduced-motion), ומתג "הפחתת אנימציות" בסרגל הנגישות.',
  'סרגל התאמות נגישות מובנה הכולל הגדלת טקסט עד 130% (ותמיכה מלאה בזום דפדפן עד 200% ללא גלילה אופקית), מצב ניגודיות גבוהה והדגשת קישורים.',
  'ניגודיות צבעים העומדת ברמת WCAG 2.1 AA (לפחות 4.5:1 לטקסט רגיל ולפחות 3:1 לכותרות גדולות ורכיבי ממשק).',
  'תוויות נגישות (aria-label / aria-describedby / aria-invalid), הודעות סטטוס חיות (aria-live) ותיאורי טקסט חלופי (alt) לתמונות.',
];

export function AccessibilityPage() {
  const { config } = useSiteConfig();
  const { setToolbarOpen } = useAccessibility();
  const a11y = config.pages.accessibility;

  return (
    <div className="min-h-screen bg-[var(--sp-canvas)] text-[#0F0F17]">
      <header className="sticky top-0 z-30 border-b border-[#DCD6CC] bg-[var(--sp-canvas)]/92 backdrop-blur-md">
        <div className="mx-auto flex min-h-[72px] max-w-4xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <Link to="/">
            <BrandLogo size="sm" subtitle="הצהרת נגישות" />
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[#525266] transition-colors hover:text-[var(--sp-primary)]"
          >
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
            <span>חזרה לדף הבית</span>
          </Link>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-4xl px-4 py-12 outline-none sm:px-6 sm:py-16"
      >
        <div className="space-y-4 pb-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--sp-dark)] px-3.5 py-1 text-xs font-extrabold text-[var(--sp-accent)]">
            <Accessibility aria-hidden="true" className="h-3.5 w-3.5" />
            <span>תקן ישראלי ת״י 5568 • WCAG 2.1 רמה AA</span>
          </span>
          <h1 className="sp-display-section text-[#0F0F17]">
            הצהרת נגישות — Student Power
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[#525266]">
            פלטפורמת Student Power רואה חשיבות עליונה במתן שירות שוויוני, נגיש
            ועצמאי לכלל הסטודנטים והסטודנטיות, לרבות אנשים עם מוגבלות, ופועלת
            בהתאם לתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות),
            התשע״ג-2013 ותקן ישראלי ת״י 5568 (המבוסס על הנחיות WCAG 2.1 ברמה AA).
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setToolbarOpen(true)}
              className="sp-btn-primary inline-flex cursor-pointer items-center gap-2 px-5 py-2.5 text-sm"
            >
              <Accessibility aria-hidden="true" className="h-4 w-4" />
              <span>פתיחת סרגל התאמות הנגישות</span>
            </button>
          </div>
        </div>

        <div className="divide-y divide-[#DCD6CC] border-y border-[#DCD6CC]">
          {/* Section 01: Implemented Features */}
          <section className="grid gap-4 py-8 sm:grid-cols-12 sm:gap-8">
            <div className="flex items-baseline gap-3 sm:col-span-4">
              <span className="font-mono text-lg font-black text-[var(--sp-primary)] tabular-nums">
                01
              </span>
              <h2 className="text-lg font-black leading-snug text-[#0F0F17]">
                התאמות הנגישות שבוצעו באתר
              </h2>
            </div>
            <ul className="space-y-3 sm:col-span-8">
              {IMPLEMENTED_FEATURES.map((feat) => (
                <li
                  key={feat}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-[#525266] sm:text-base"
                >
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-1 h-4 w-4 shrink-0 text-[#059669]"
                  />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Section 02: Browser & Assistive Tech Compatibility */}
          <section className="grid gap-4 py-8 sm:grid-cols-12 sm:gap-8">
            <div className="flex items-baseline gap-3 sm:col-span-4">
              <span className="font-mono text-lg font-black text-[var(--sp-primary)] tabular-nums">
                02
              </span>
              <h2 className="text-lg font-black leading-snug text-[#0F0F17]">
                תאימות דפדפנים וטכנולוגיות מסייעות
              </h2>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-[#525266] sm:col-span-8 sm:text-base">
              <p>
                האתר נבדק ומותאם לדפדפנים עדכניים (Google Chrome, Mozilla
                Firefox, Apple Safari ו-Microsoft Edge) במחשבים שולחניים
                ובמכשירים ניידים (iOS ו-Android), ותומך בעבודה עם קוראי מסך
                (כגון NVDA, VoiceOver ו-TalkBack) ובניווט מקלדת מלא.
              </p>
              {a11y.statement_notes && (
                <p className="whitespace-pre-line">{a11y.statement_notes}</p>
              )}
            </div>
          </section>

          {/* Section 03: Accessibility Coordinator Contact */}
          <section className="grid gap-4 py-8 sm:grid-cols-12 sm:gap-8">
            <div className="flex items-baseline gap-3 sm:col-span-4">
              <span className="font-mono text-lg font-black text-[var(--sp-primary)] tabular-nums">
                03
              </span>
              <h2 className="text-lg font-black leading-snug text-[#0F0F17]">
                פרטי רכז/ת נגישות ופניות ציבור
              </h2>
            </div>
            <div className="space-y-4 sm:col-span-8">
              <p className="text-sm leading-relaxed text-[#525266] sm:text-base">
                נתקלתם בבעיית נגישות באתר או שיש לכם הצעה לשיפור? נשמח לקבל את
                פנייתכם ולטפל בה בהקדם האפשרי:
              </p>
              <dl className="space-y-2.5 rounded-2xl border border-[#EAE6DF] bg-white p-5 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <UserCheck
                    aria-hidden="true"
                    className="h-4 w-4 text-[#5B2EE6]"
                  />
                  <dt className="font-extrabold text-[#0F0F17]">שם הרכז/ת:</dt>
                  <dd className="font-semibold text-[#525266]">
                    {a11y.coordinator_name}
                  </dd>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Mail aria-hidden="true" className="h-4 w-4 text-[#5B2EE6]" />
                  <dt className="font-extrabold text-[#0F0F17]">דוא״ל:</dt>
                  <dd>
                    <a
                      href={`mailto:${a11y.coordinator_email}`}
                      dir="ltr"
                      className="font-bold text-[#5B2EE6] underline hover:text-[#6C3DFF]"
                    >
                      {a11y.coordinator_email}
                    </a>
                  </dd>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Phone
                    aria-hidden="true"
                    className="h-4 w-4 text-[#5B2EE6]"
                  />
                  <dt className="font-extrabold text-[#0F0F17]">טלפון:</dt>
                  <dd>
                    <a
                      href={`tel:${a11y.coordinator_phone.replace(/[^0-9+]/g, '')}`}
                      dir="ltr"
                      className="font-bold text-[#5B2EE6] underline hover:text-[#6C3DFF]"
                    >
                      {a11y.coordinator_phone}
                    </a>
                  </dd>
                </div>
              </dl>
              <p className="text-xs font-bold text-[#525266]">
                תאריך עדכון אחרון של ההצהרה: {a11y.last_updated}
              </p>
            </div>
          </section>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-5">
            <Link
              to="/terms"
              className="inline-flex min-h-[44px] items-center text-sm font-extrabold text-[#5B2EE6] hover:underline"
            >
              תקנון ותנאי שימוש
            </Link>
            <Link
              to="/privacy"
              className="inline-flex min-h-[44px] items-center text-sm font-extrabold text-[#5B2EE6] hover:underline"
            >
              מדיניות פרטיות
            </Link>
          </div>
          <Link
            to="/"
            className="sp-btn-dark inline-flex items-center px-6 py-3 text-sm"
          >
            חזרה לדף הבית
          </Link>
        </div>
      </main>
    </div>
  );
}
