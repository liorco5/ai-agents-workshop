import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Plus,
  QrCode,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
} from 'lucide-react';
import { getHomeRouteForRole } from '../api/auth';
import { listCampuses } from '../api/portal';
import { BrandLogo } from '../components/common/BrandLogo';
import { useAuth } from '../context/authContextStore';
import type { Campus } from '../types';

const FAQ_ITEMS = [
  {
    q: 'האם הצטרפות לקמפיין רכישה קבוצתית מחייבת אותי לקנות?',
    a: 'לא. הצטרפות לקמפיין היא הבעת עניין בלבד לצורך יצירת כוח קנייה קבוצתי. רק לאחר קבלת הצעה סופית ושקופה תחליטו אם ברצונכם לממש אותה.',
  },
  {
    q: 'איך עובד מימוש הטבה עם שובר QR דיגיטלי?',
    a: 'לוחצים על ״ממש הטבה / הזמן עכשיו״ בפורטל הסטודנט ומקבלים מיד כרטיס דיגיטלי עם קוד הזמנה אישי (כגון SP-8492-XK) וקוד QR לסריקה בקופת בית העסק.',
  },
  {
    q: 'האם ההרשמה עולה כסף או דורשת כרטיס אשראי?',
    a: 'ההרשמה לפלטפורמה, קבלת שוברי ההטבות והבעת עניין בקמפיינים הן חינם לחלוטין לסטודנטים, ללא הזנת כרטיס אשראי.',
  },
  {
    q: 'איך מוסד הלימודים שלי מקבל פורטל מותאם אישית?',
    a: 'Student Power פועלת במודל Multi-Campus: כל אגודת סטודנטים מנהלת את לוח ההודעות, הבאנר, האירועים וההטבות המקומיות של הקמפוס שלה בצורה עצמאית ומאובטחת.',
  },
];

export function LandingPage() {
  const { isAuthenticated, student } = useAuth();
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    let active = true;
    listCampuses()
      .then((rows) => {
        if (active) setCampuses(rows);
      })
      .catch(() => {
        if (active) setCampuses([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const dashboardHref = getHomeRouteForRole(student?.role);
  const dashboardLabel =
    student?.role === 'super_admin'
      ? 'כניסה לניהול המערכת'
      : student?.role === 'union_manager'
        ? 'כניסה לניהול האגודה'
        : 'כניסה לפורטל הסטודנט';

  return (
    <div className="min-h-screen bg-[#F8F6F3] text-[#0F0F17]">
      {/* Public Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#EAE6DF] bg-[#F8F6F3]/95 backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link id="landing-brand-link" to="/">
            <BrandLogo subtitle="כוח הקנייה הקבוצתי של הסטודנטים" />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-bold text-slate-600 md:flex">
            <a href="#value" className="transition-colors hover:text-[#6C3DFF]">
              איך זה עובד
            </a>
            <a href="#campuses" className="transition-colors hover:text-[#6C3DFF]">
              מוסדות אקדמיים
            </a>
            <a href="#faq" className="transition-colors hover:text-[#6C3DFF]">
              שאלות נפוצות
            </a>
          </nav>

          {/* When logged in, single direct button to user's own dashboard */}
          <div className="flex items-center gap-2.5">
            {isAuthenticated && student ? (
              <Link
                id="landing-user-dashboard-btn"
                to={dashboardHref}
                className="sp-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm"
              >
                <span>{dashboardLabel}</span>
                <ArrowLeft className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  id="landing-login-btn"
                  to="/login"
                  className="sp-btn-secondary px-4 py-2 text-sm"
                >
                  התחברות
                </Link>
                <Link
                  id="landing-register-btn"
                  to="/register"
                  className="sp-btn-primary px-5 py-2 text-sm"
                >
                  הצטרפות חינם
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="border-b border-[#EAE6DF] py-14 sm:py-22">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#DDD6FE] bg-[#EDE7FF] px-4 py-1.5 text-xs font-extrabold text-[#6C3DFF]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>פלטפורמת ההטבות והרכישות הקבוצתיות של הקמפוס</span>
                </div>

                <h1 className="text-4xl font-black leading-[1.1] tracking-tight text-[#0F0F17] sm:text-5xl lg:text-[3.5rem]">
                  הכוח הקבוצתי של{' '}
                  <span className="text-[#6C3DFF]">הסטודנטים</span>
                </h1>

                <p className="max-w-xl text-lg leading-relaxed text-slate-600 sm:text-xl">
                  מממשים הטבות קמפוס בלעדיות עם שוברי QR דיגיטליים, מאגדים ביקוש
                  לרכישות קבוצתיות ללא התחייבות ונשארים מחוברים לכל מה שקורה
                  באגודת הסטודנטים שלך.
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  <Link
                    id="hero-primary-cta"
                    to={isAuthenticated ? dashboardHref : '/register'}
                    className="sp-btn-primary inline-flex items-center gap-2 px-7 py-3.5 text-base"
                  >
                    <span>
                      {isAuthenticated ? dashboardLabel : 'הצטרפו חינם לקמפוס'}
                    </span>
                    <ArrowLeft className="h-5 w-5" />
                  </Link>
                  {!isAuthenticated && (
                    <Link
                      id="hero-secondary-cta"
                      to="/login"
                      className="sp-btn-secondary inline-flex items-center gap-2 px-6 py-3.5 text-base"
                    >
                      <span>התחברות לחשבון קיים</span>
                    </Link>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-sm font-semibold text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                    הבעת עניין ללא התחייבות
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                    ללא הזנת כרטיס אשראי
                  </span>
                </div>
              </div>

              {/* Branded Digital Student Pass Preview */}
              <div className="lg:col-span-5">
                <div className="rounded-3xl border border-[#EAE6DF] bg-white p-6 shadow-xl">
                  <div
                    className="rounded-2xl p-5 text-white"
                    style={{
                      background:
                        'linear-gradient(135deg, #6C3DFF 0%, #A855F7 100%)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-sm">
                        כרטיס הטבה דיגיטלי • QR
                      </span>
                      <Ticket className="h-5 w-5 text-white/90" />
                    </div>
                    <h2 className="mt-4 text-xl font-black">
                      קפה הפוך גדול + מאפה בוקר
                    </h2>
                    <p className="mt-1 text-sm text-white/85">
                      קפה שדרות יפו • קמפוס ת״א-יפו
                    </p>
                    <div className="mt-4 flex items-baseline justify-between">
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-black">₪14</span>
                        <span className="text-sm text-white/70 line-through">
                          ₪31
                        </span>
                      </div>
                      <span className="rounded-xl bg-white px-3 py-1 text-xs font-extrabold text-[#6C3DFF]">
                        55% הנחה
                      </span>
                    </div>
                  </div>

                  <div className="ticket-divider ticket-divider-light my-5" />

                  <div className="flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-[#10B981]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        בתוקף למימוש מיידי
                      </span>
                      <p className="pt-1 text-xs text-slate-500">
                        מספר הזמנה אישי
                      </p>
                      <p
                        dir="ltr"
                        className="font-mono text-base font-black text-[#0F0F17]"
                      >
                        SP-8492-XK
                      </p>
                    </div>
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3] text-[#6C3DFF]">
                      <QrCode className="h-12 w-12" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Value Strip */}
        <section id="value" className="border-b border-[#EAE6DF] bg-white py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 md:grid-cols-3">
              <div className="rounded-3xl border border-[#EAE6DF] bg-[#F8F6F3] p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDE7FF] text-[#6C3DFF]">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-lg font-extrabold text-[#0F0F17]">
                  הבעת עניין ללא התחייבות
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  מצטרפים לקמפיינים קבוצתיים בקליק בלי לשלם שקל ובלי אשראי.
                  מחליטים אם לקנות רק כשההצעה הסופית והתנאים מוצגים בשקיפות.
                </p>
              </div>

              <div className="rounded-3xl border border-[#EAE6DF] bg-[#F8F6F3] p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDE7FF] text-[#6C3DFF]">
                  <QrCode className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-lg font-extrabold text-[#0F0F17]">
                  שוברי QR חכמים בקופה
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  הפקת כרטיס דיגיטלי אישי עם קוד QR סריק ומספר הזמנה חד-ערכי
                  השמור תמיד תחת ״ההזמנות שלי״.
                </p>
              </div>

              <div className="rounded-3xl border border-[#EAE6DF] bg-[#F8F6F3] p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDE7FF] text-[#6C3DFF]">
                  <Users className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-lg font-extrabold text-[#0F0F17]">
                  אגודת הסטודנטים שלך בפנים
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  פורטל קמפוס ממותג עם לוח הודעות חי, אירועים, והטבות בלעדיות
                  בניהול ישיר של אגודת הסטודנטים.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Multi-Campus Showcase */}
        <section id="campuses" className="border-b border-[#EAE6DF] py-16 sm:py-22">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDE7FF] px-3.5 py-1 text-xs font-extrabold text-[#6C3DFF]">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>רשת המוסדות האקדמיים</span>
                </span>
                <h2 className="mt-3 text-3xl font-black text-[#0F0F17] sm:text-4xl">
                  הקמפוסים הפעילים ב-Student Power
                </h2>
                <p className="mt-2 text-base text-slate-600">
                  בחרו את המוסד האקדמי שלכם בהרשמה וקבלו פורטל אישי מותאם לקמפוס.
                </p>
              </div>
              {!isAuthenticated && (
                <Link
                  to="/register"
                  className="sp-btn-secondary inline-flex items-center gap-2 self-start px-5 py-2.5 text-sm sm:self-auto"
                >
                  <span>להרשמה מהירה</span>
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              )}
            </div>

            {campuses.length > 0 && (
              <div className="mt-10 grid gap-6 md:grid-cols-3">
                {campuses.map((campus) => (
                  <article
                    key={campus.id}
                    className="sp-card flex flex-col justify-between overflow-hidden"
                  >
                    <div>
                      <div
                        className="relative h-32 p-5 text-white"
                        style={{
                          backgroundImage: campus.banner_image_url
                            ? `linear-gradient(125deg, ${campus.primary_color}EE, ${campus.secondary_color}CC), url(${campus.banner_image_url})`
                            : `linear-gradient(135deg, ${campus.primary_color} 0%, ${campus.secondary_color} 100%)`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }}
                      >
                        <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-sm">
                          קמפוס פעיל
                        </span>
                        <h3 className="mt-3 text-lg font-black leading-snug">
                          {campus.name}
                        </h3>
                      </div>

                      <div className="p-5">
                        <p className="text-sm font-bold text-[#0F0F17]">
                          {campus.banner_title}
                        </p>
                        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                          {campus.banner_subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="border-t border-[#EAE6DF] px-5 py-4">
                      <Link
                        to={isAuthenticated ? dashboardHref : `/register?campus=${campus.id}`}
                        className="inline-flex items-center gap-1.5 text-sm font-extrabold transition-opacity hover:opacity-80"
                        style={{ color: campus.primary_color }}
                      >
                        <span>
                          {isAuthenticated ? dashboardLabel : 'הצטרפות לקהילת הקמפוס'}
                        </span>
                        <ArrowLeft className="h-4 w-4" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* FAQ Accordion */}
        <section id="faq" className="bg-white py-16 sm:py-22">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <span className="inline-block rounded-full bg-[#EDE7FF] px-3.5 py-1 text-xs font-extrabold text-[#6C3DFF]">
                שאלות נפוצות
              </span>
              <h2 className="mt-3 text-3xl font-black text-[#0F0F17]">
                כל מה שחשוב לדעת
              </h2>
            </div>

            <div className="mt-9 space-y-3">
              {FAQ_ITEMS.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="overflow-hidden rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3]"
                  >
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-right text-base font-extrabold text-[#0F0F17] hover:bg-white/70 cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EDE7FF] text-[#6C3DFF] transition-transform ${
                          open ? 'rotate-45' : ''
                        }`}
                      >
                        <Plus className="h-4 w-4" />
                      </span>
                    </button>
                    {open && (
                      <div className="border-t border-[#EAE6DF] bg-white px-5 py-4 text-sm leading-relaxed text-slate-600">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-[#EAE6DF] bg-[#F8F6F3] py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <BrandLogo
            size="sm"
            subtitle="כוח הקנייה של הסטודנטים • הבעת עניין אינה התחייבות לרכישה"
          />
          <div className="flex flex-wrap items-center gap-5 text-sm font-bold text-slate-600">
            {isAuthenticated ? (
              <Link to={dashboardHref} className="hover:text-[#6C3DFF]">
                {dashboardLabel}
              </Link>
            ) : (
              <>
                <Link to="/login" className="hover:text-[#6C3DFF]">
                  התחברות
                </Link>
                <Link to="/register" className="hover:text-[#6C3DFF]">
                  הרשמה חדשה
                </Link>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
