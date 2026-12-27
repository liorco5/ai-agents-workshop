import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Gift,
  Plus,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Ticket,
  Users,
} from 'lucide-react';
import { getHomeRouteForRole } from '../api/auth';
import { resolveMediaUrl } from '../api/client';
import { fetchPublicStats, listBenefits, listCampuses } from '../api/portal';
import { BrandLogo } from '../components/common/BrandLogo';
import { useAuth } from '../context/authContextStore';
import type { Benefit, Campus, PublicStats } from '../types';

const FAQ_ITEMS = [
  {
    q: 'האם הצטרפות לקמפיין רכישה קבוצתית מחייבת אותי לקנות?',
    a: 'לא. הצטרפות לקמפיין היא הבעת עניין בלבד לצורך יצירת כוח קנייה קבוצתי. רק לאחר קבלת הצעה סופית ושקופה תחליטו אם ברצונכם לממש אותה.',
  },
  {
    q: 'איך עובד מימוש הטבה עם שובר QR דיגיטלי?',
    a: 'לוחצים על ״ממש הטבה / הזמן עכשיו״ בפורטל הסטודנט ומקבלים מיד כרטיס דיגיטלי אישי עם קוד הזמנה חד-ערכי וקוד QR לסריקה בקופת בית העסק.',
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
  const [featuredBenefit, setFeaturedBenefit] = useState<Benefit | null>(null);
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [loadingLive, setLoadingLive] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchPublicStats().catch(() => null),
      listCampuses().catch(() => [] as Campus[]),
      listBenefits().catch(() => [] as Benefit[]),
    ])
      .then(([publicStats, campusRows, benefitRows]) => {
        if (!active) return;
        setStats(publicStats);
        setCampuses(campusRows);
        setFeaturedBenefit(benefitRows[0] ?? null);
      })
      .finally(() => {
        if (active) setLoadingLive(false);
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

  const hasEnoughStudents = (stats?.registered_students ?? 0) >= 10;

  return (
    <div className="min-h-screen bg-[#F8F6F3] text-[#0F0F17]">
      {/* Public Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#EAE6DF] bg-[#F8F6F3]/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-[72px] max-w-6xl items-center justify-between gap-2 px-3 py-2 sm:px-6 lg:px-8">
          <Link id="landing-brand-link" to="/" className="min-w-0 shrink-0">
            <span className="sm:hidden">
              <BrandLogo size="sm" />
            </span>
            <span className="hidden sm:inline-flex">
              <BrandLogo subtitle="כוח הקנייה הקבוצתי של הסטודנטים" />
            </span>
          </Link>

          <nav
            aria-label="ניווט ראשי"
            className="hidden items-center gap-7 text-sm font-bold text-[#525266] md:flex"
          >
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
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {isAuthenticated && student ? (
              <Link
                id="landing-user-dashboard-btn"
                to={dashboardHref}
                className="sp-btn-primary inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2 text-xs sm:px-5 sm:py-2.5 sm:text-sm"
              >
                <span>{dashboardLabel}</span>
                <ArrowLeft className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  id="landing-login-btn"
                  to="/login"
                  className="sp-btn-secondary inline-flex items-center whitespace-nowrap px-2.5 py-2 text-xs sm:px-4 sm:text-sm"
                >
                  התחברות
                </Link>
                <Link
                  id="landing-register-btn"
                  to="/register"
                  className="sp-btn-primary inline-flex items-center whitespace-nowrap px-3 py-2 text-xs sm:px-5 sm:text-sm"
                >
                  <span className="sm:hidden">הרשמה</span>
                  <span className="hidden sm:inline">הצטרפות חינם</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="border-b border-[#EAE6DF] py-12 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="space-y-6 lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#DDD6FE] bg-[#EDE7FF] px-4 py-1.5 text-xs font-extrabold text-[#5B2EE6]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>פלטפורמת ההטבות והרכישות הקבוצתיות של הקמפוס</span>
                </div>

                <h1 className="text-4xl font-black leading-[1.12] tracking-tight text-[#0F0F17] sm:text-5xl lg:text-[3.5rem]">
                  הכוח הקבוצתי של{' '}
                  <span className="text-[#6C3DFF]">הסטודנטים</span>
                </h1>

                <p className="max-w-xl text-base leading-relaxed text-[#525266] sm:text-xl">
                  מממשים הטבות קמפוס בלעדיות עם שוברי QR דיגיטליים, מאגדים ביקוש
                  לרכישות קבוצתיות ללא התחייבות ונשארים מחוברים לכל מה שקורה
                  באגודת הסטודנטים שלך.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    id="hero-primary-cta"
                    to={isAuthenticated ? dashboardHref : '/register'}
                    className="sp-btn-primary inline-flex items-center gap-2 px-6 py-3.5 text-base sm:px-7"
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
                      className="sp-btn-secondary inline-flex items-center gap-2 px-5 py-3.5 text-base sm:px-6"
                    >
                      <span>התחברות לחשבון קיים</span>
                    </Link>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-sm font-semibold text-[#525266]">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#059669]" />
                    הבעת עניין ללא התחייבות
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#059669]" />
                    ללא הזנת כרטיס אשראי
                  </span>
                </div>
              </div>

              {/* Live Right-Side Card (100% Real DB Benefit or Honest Launch Card — ZERO fake codes/numbers) */}
              <div className="lg:col-span-5">
                {loadingLive ? (
                  <div className="rounded-3xl border border-[#EAE6DF] bg-white p-6 shadow-xl">
                    <div className="h-44 animate-pulse rounded-2xl bg-[#EDE7FF]" />
                    <div className="mt-5 h-16 animate-pulse rounded-2xl bg-[#F8F6F3]" />
                  </div>
                ) : featuredBenefit ? (
                  <div className="rounded-3xl border border-[#EAE6DF] bg-white p-6 shadow-xl">
                    <div
                      className="rounded-2xl p-5 text-white"
                      style={{
                        background:
                          'linear-gradient(135deg, #6C3DFF 0%, #A855F7 100%)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-sm">
                          הטבה פעילה בקמפוס • QR
                        </span>
                        <Ticket className="h-5 w-5 text-white/90" />
                      </div>
                      <h2 className="mt-4 text-xl font-black leading-snug">
                        {featuredBenefit.title}
                      </h2>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-white/90">
                        <Store className="h-4 w-4" />
                        <span>{featuredBenefit.merchant_name}</span>
                      </p>
                      <div className="mt-4 flex items-baseline justify-between gap-2">
                        <div className="flex items-baseline gap-2 tabular-nums">
                          <span className="text-3xl font-black">
                            {featuredBenefit.price === 0
                              ? 'חינם'
                              : `₪${featuredBenefit.price.toLocaleString('he-IL')}`}
                          </span>
                          {featuredBenefit.original_price > featuredBenefit.price && (
                            <span className="text-sm text-white/75 line-through">
                              ₪{featuredBenefit.original_price.toLocaleString('he-IL')}
                            </span>
                          )}
                        </div>
                        <span className="rounded-xl bg-white px-3 py-1 text-xs font-extrabold text-[#5B2EE6]">
                          {featuredBenefit.discount_label}
                        </span>
                      </div>
                    </div>

                    <div className="ticket-divider ticket-divider-light my-5" />

                    <div className="flex items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-[#059669]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          זמין להפקה מיידית לאחר התחברות
                        </span>
                        <p className="text-xs font-semibold text-[#525266]">
                          מספר הזמנה אישי וקוד QR יונפקו עבורך מיד בפורטל הסטודנט.
                        </p>
                      </div>
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3] text-[#6C3DFF]">
                        <QrCode className="h-9 w-9" />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-3xl border border-[#EAE6DF] bg-white p-6 shadow-xl">
                    <div
                      className="rounded-2xl p-6 text-white"
                      style={{
                        background:
                          'linear-gradient(135deg, #6C3DFF 0%, #A855F7 100%)',
                      }}
                    >
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-sm">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>פתוח להצטרפות ראשונית בקמפוס</span>
                      </span>
                      <h2 className="mt-4 text-2xl font-black leading-snug">
                        כרטיס הסטודנט הדיגיטלי שלך
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-white/90">
                        הטבות קמפוס מאומתות, שוברי QR אישיים וקמפיינים קבוצתיים
                        ללא התחייבות — הכל במקום אחד.
                      </p>
                    </div>
                    <div className="mt-5 grid grid-cols-2 gap-3 text-right">
                      <div className="rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3] p-3.5">
                        <p className="text-xs font-bold text-[#525266]">
                          מוסדות מחוברים
                        </p>
                        <p className="mt-1 text-2xl font-black text-[#6C3DFF] tabular-nums">
                          {stats?.active_campuses ?? campuses.length}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3] p-3.5">
                        <p className="text-xs font-bold text-[#525266]">
                          קמפיינים פעילים
                        </p>
                        <p className="mt-1 text-2xl font-black text-[#6C3DFF] tabular-nums">
                          {stats?.active_campaigns ?? 0}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Live Database Stats Strip (100% Real PostgreSQL Data + Smart Early-Launch UX) */}
            <div
              id="landing-live-stats"
              className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4"
            >
              <div className="rounded-2xl border border-[#EAE6DF] bg-white p-5">
                <div className="flex items-center justify-between text-[#525266]">
                  <span className="text-xs font-bold">מוסדות אקדמיים פעילים</span>
                  <Building2 className="h-4 w-4 text-[#6C3DFF]" />
                </div>
                <p className="mt-2 text-2xl font-black text-[#0F0F17] tabular-nums">
                  {loadingLive ? '—' : (stats?.active_campuses ?? campuses.length)}
                </p>
              </div>

              <div className="rounded-2xl border border-[#EAE6DF] bg-white p-5">
                <div className="flex items-center justify-between text-[#525266]">
                  <span className="text-xs font-bold">הטבות פעילות למימוש</span>
                  <Gift className="h-4 w-4 text-[#6C3DFF]" />
                </div>
                <p className="mt-2 text-2xl font-black text-[#0F0F17] tabular-nums">
                  {loadingLive ? '—' : (stats?.active_benefits ?? 0)}
                </p>
              </div>

              <div className="rounded-2xl border border-[#EAE6DF] bg-white p-5">
                <div className="flex items-center justify-between text-[#525266]">
                  <span className="text-xs font-bold">קמפיינים קבוצתיים</span>
                  <ShoppingBag className="h-4 w-4 text-[#6C3DFF]" />
                </div>
                <p className="mt-2 text-2xl font-black text-[#0F0F17] tabular-nums">
                  {loadingLive ? '—' : (stats?.active_campaigns ?? 0)}
                </p>
              </div>

              <div className="rounded-2xl border border-[#EAE6DF] bg-white p-5">
                <div className="flex items-center justify-between text-[#525266]">
                  <span className="text-xs font-bold">קהילת הקמפוסים</span>
                  <Users className="h-4 w-4 text-[#6C3DFF]" />
                </div>
                {loadingLive ? (
                  <p className="mt-2 text-2xl font-black text-[#0F0F17]">—</p>
                ) : hasEnoughStudents && stats ? (
                  <p className="mt-2 text-2xl font-black text-[#0F0F17] tabular-nums">
                    {stats.registered_students.toLocaleString('he-IL')}
                  </p>
                ) : (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#EDE7FF] px-3 py-1 text-xs font-extrabold text-[#5B2EE6]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>פתוח להצטרפות ראשונית בקמפוס</span>
                  </p>
                )}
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
                <p className="mt-2 text-sm leading-relaxed text-[#525266]">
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
                <p className="mt-2 text-sm leading-relaxed text-[#525266]">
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
                <p className="mt-2 text-sm leading-relaxed text-[#525266]">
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
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDE7FF] px-3.5 py-1 text-xs font-extrabold text-[#5B2EE6]">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>רשת המוסדות האקדמיים</span>
                </span>
                <h2 className="mt-3 text-3xl font-black text-[#0F0F17] sm:text-4xl">
                  הקמפוסים הפעילים ב-Student Power
                </h2>
                <p className="mt-2 text-base text-[#525266]">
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
                            ? `linear-gradient(125deg, ${campus.primary_color}EE, ${campus.secondary_color}CC), url(${resolveMediaUrl(campus.banner_image_url)})`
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
                        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#525266]">
                          {campus.banner_subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="border-t border-[#EAE6DF] px-5 py-4">
                      <Link
                        to={isAuthenticated ? dashboardHref : `/register?campus=${campus.id}`}
                        className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-extrabold transition-opacity hover:opacity-80"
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
              <span className="inline-block rounded-full bg-[#EDE7FF] px-3.5 py-1 text-xs font-extrabold text-[#5B2EE6]">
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
                      className="flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-4 text-right text-base font-extrabold text-[#0F0F17] hover:bg-white/70 cursor-pointer"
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
                      <div className="border-t border-[#EAE6DF] bg-white px-5 py-4 text-sm leading-relaxed text-[#525266]">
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
          <div className="flex flex-wrap items-center gap-4 text-sm font-bold text-[#525266]">
            <Link
              to="/terms"
              className="inline-flex min-h-[44px] items-center px-1 hover:text-[#6C3DFF]"
            >
              תקנון ותנאי שימוש
            </Link>
            <Link
              to="/privacy"
              className="inline-flex min-h-[44px] items-center px-1 hover:text-[#6C3DFF]"
            >
              מדיניות פרטיות
            </Link>
            {isAuthenticated ? (
              <Link
                to={dashboardHref}
                className="inline-flex min-h-[44px] items-center px-1 hover:text-[#6C3DFF]"
              >
                {dashboardLabel}
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex min-h-[44px] items-center px-1 hover:text-[#6C3DFF]"
                >
                  התחברות
                </Link>
                <Link
                  to="/register"
                  className="inline-flex min-h-[44px] items-center px-1 hover:text-[#6C3DFF]"
                >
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
