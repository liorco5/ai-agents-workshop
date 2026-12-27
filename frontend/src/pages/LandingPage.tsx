import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Flame,
  Gift,
  Megaphone,
  Plus,
  ShoppingBag,
  Sparkles,
  Store,
  Users,
} from 'lucide-react';
import { getHomeRouteForRole } from '../api/auth';
import { listCampaigns } from '../api/campaigns';
import { resolveMediaUrl } from '../api/client';
import { fetchPublicStats, listBenefits } from '../api/portal';
import { BrandLogo } from '../components/common/BrandLogo';
import { ProgressBar } from '../components/common/ProgressBar';
import { StatusBadge } from '../components/common/StatusBadge';
import { useAuth } from '../context/authContextStore';
import type { Benefit, Campaign, PublicStats } from '../types';

const HOW_IT_WORKS_STEPS = [
  {
    num: '01',
    kicker: 'הצטרפות מהירה',
    title: 'נרשמים חינם כסטודנטים במכללה',
    body: 'פותחים חשבון אישי תוך פחות מדקה — בלי כרטיס אשראי ובלי אותיות קטנות. כתובת מייל אקדמית מעניקה אוטומטית תג סטודנט מאומת בקמפוס.',
  },
  {
    num: '02',
    kicker: 'כוח קנייה אמיתי',
    title: 'מצטרפים לרכישות קבוצתיות או בוחרים הטבות בלעדיות',
    body: 'מביעים עניין בקליק בקמפיינים שחשובים לך — מחדר כושר ועד ארוחות צהריים וציוד לימודי — ונהנים מהטבות שוטפות של בתי עסק סביב הקמפוס ביפו.',
  },
  {
    num: '03',
    kicker: 'שקיפות מלאה',
    title: 'מממשים וחוסכים — הכול במקום אחד, בלי התחייבות כספית מראש',
    body: 'הבעת עניין בקמפיין אינה מחייבת רכישה. מחליטים אם לקנות רק אחרי שההצעה הקבוצתית הסופית מוצגת בשקיפות, ואת ההטבות מממשים ישירות דרך הפורטל האישי.',
  },
];

const CAMPUS_HUB_ROWS = [
  {
    num: '01',
    title: 'לוח הודעות האגודה',
    tag: 'עדכונים שוטפים',
    description:
      'הודעות רשמיות, מרתונים לתקופת מבחנים, שעות ספרייה ומלגות מאגודת הסטודנטים של המכללה האקדמית תל אביב-יפו — מסודר ונעוץ בראש הפורטל.',
    icon: <Megaphone className="h-5 w-5" />,
  },
  {
    num: '02',
    title: 'אירועים בקמפוס',
    tag: 'חיי קהילה',
    description:
      'ירידי תעסוקה והייטק, ערבי סטנדאפ, סדנאות מקצועיות ומפגשי סטודנטים בקמפוס יפו — עם מועדים, מיקומים וכל הפרטים במקום אחד.',
    icon: <Calendar className="h-5 w-5" />,
  },
  {
    num: '03',
    title: 'הטבות שוטפות',
    tag: 'מימוש מיידי',
    description:
      'הנחות ייעודיות לסטודנטים בבתי קפה, מסעדות, כושר וציוד טכנולוגי — זמינות להפקה ישירות מהחשבון האישי שלך בפורטל.',
    icon: <Gift className="h-5 w-5" />,
  },
  {
    num: '04',
    title: 'יוזמות רכש קבוצתי',
    tag: 'ללא התחייבות',
    description:
      'מגישים ביקוש למוצר או שירות, מאגדים עשרות סטודנטים מהמכללה והופכים קהילה מאוחדת להצעות מחיר שקשה להשיג לבד.',
    icon: <ShoppingBag className="h-5 w-5" />,
  },
];

const FAQ_ITEMS = [
  {
    q: 'האם הצטרפות לקמפיין רכישה קבוצתית מחייבת אותי לקנות?',
    a: 'לא. הצטרפות לקמפיין היא הבעת עניין בלבד לצורך יצירת כוח קנייה קבוצתי. רק לאחר קבלת הצעה סופית ושקופה תחליטו אם ברצונכם לממש אותה, ובכל רגע אפשר להסיר את ההשתתפות בקליק.',
  },
  {
    q: 'האם ההרשמה עולה כסף או דורשת כרטיס אשראי?',
    a: 'ההרשמה ל-Student Power, הגישה ללוח הודעות האגודה, הפקת הטבות והבעת עניין בקמפיינים הן חינם לחלוטין לסטודנטים במכללה האקדמית תל אביב-יפו — ללא הזנת פרטי אשראי.',
  },
  {
    q: 'איך מממשים הטבה בפורטל הסטודנט?',
    a: 'לאחר הכניסה לפורטל בוחרים הטבה פעילה ולוחצים למימוש. השובר האישי נשמר אוטומטית באזור ״ההזמנות שלי״ ומציג את סטטוס התוקף והמימוש בזמן אמת.',
  },
  {
    q: 'אפשר להציע מוצר או שירות חדש לרכישה קבוצתית?',
    a: 'בהחלט. כל סטודנט/ית במכללה יכולים לפתוח בקשת ביקוש חדשה מתוך הפורטל, לשתף אותה בוואטסאפ בקבוצות המסלול, ולצבור מתעניינים במהירות.',
  },
];

export function LandingPage() {
  const { isAuthenticated, student } = useAuth();
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [liveBenefits, setLiveBenefits] = useState<Benefit[]>([]);
  const [liveCampaigns, setLiveCampaigns] = useState<Campaign[]>([]);
  const [loadingLive, setLoadingLive] = useState(true);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const parallaxSlow = useTransform(heroScroll, [0, 1], [0, -48]);
  const parallaxDiagonal = useTransform(heroScroll, [0, 1], [0, 36]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchPublicStats().catch(() => null),
      listBenefits().catch(() => [] as Benefit[]),
      listCampaigns()
        .then((res) => res.items)
        .catch(() => [] as Campaign[]),
    ])
      .then(([publicStats, benefitRows, campaignRows]) => {
        if (!active) return;
        setStats(publicStats);
        setLiveBenefits(benefitRows.slice(0, 3));
        setLiveCampaigns(campaignRows.slice(0, 2));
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
        : 'לפורטל הסטודנט';

  const hasEnoughStudents = (stats?.registered_students ?? 0) >= 10;
  const hasLivePulseItems = liveCampaigns.length > 0 || liveBenefits.length > 0;

  return (
    <div className="min-h-screen bg-[#F8F6F3] text-[#0F0F17]">
      {/* Sticky Editorial Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#EAE6DF] bg-[#F8F6F3]/90 backdrop-blur-md">
        <div className="mx-auto flex min-h-[72px] max-w-6xl items-center justify-between gap-2 px-3.5 py-2 sm:px-6 lg:px-8">
          <Link id="landing-brand-link" to="/" className="min-w-0 shrink-0">
            <span className="sm:hidden">
              <BrandLogo size="sm" />
            </span>
            <span className="hidden sm:inline-flex">
              <BrandLogo subtitle="המכללה האקדמית תל אביב-יפו" />
            </span>
          </Link>

          <nav
            aria-label="ניווט ראשי"
            className="hidden items-center gap-8 text-sm font-bold text-[#525266] md:flex"
          >
            <a href="#how-it-works" className="transition-colors hover:text-[#6C3DFF]">
              איך זה עובד
            </a>
            <a href="#campus-pulse" className="transition-colors hover:text-[#6C3DFF]">
              מה קורה בקמפוס
            </a>
            <a href="#faq" className="transition-colors hover:text-[#6C3DFF]">
              שאלות נפוצות
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {isAuthenticated && student ? (
              <Link
                id="landing-user-dashboard-btn"
                to={dashboardHref}
                className="sp-btn-dark inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2 text-xs sm:px-5 sm:py-2.5 sm:text-sm"
              >
                <span>{dashboardLabel}</span>
                <ArrowLeft className="h-4 w-4 text-[#C8FF00]" />
              </Link>
            ) : (
              <>
                <Link
                  id="landing-login-btn"
                  to="/login"
                  className="sp-btn-secondary inline-flex items-center whitespace-nowrap px-3 py-2 text-xs sm:px-4 sm:text-sm"
                >
                  כניסה
                </Link>
                <Link
                  id="landing-register-btn"
                  to="/register"
                  className="sp-btn-dark inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2 text-xs sm:px-5 sm:text-sm"
                >
                  <span>הצטרפות</span>
                  <ArrowLeft className="hidden h-4 w-4 text-[#C8FF00] sm:inline" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* CHAPTER 1 — Asymmetrical Editorial Hero (Warm Alabaster #F8F6F3) */}
        <section
          ref={heroRef}
          className="relative overflow-hidden border-b border-[#EAE6DF] pb-14 pt-10 sm:pb-20 sm:pt-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Editorial Typography Column */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-6 lg:col-span-7"
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-[#EAE6DF] bg-white px-4 py-1.5 text-xs font-extrabold text-[#0F0F17]">
                  <span
                    className="h-2 w-2 rounded-full bg-[#FF6B4A]"
                    aria-hidden="true"
                  />
                  <span>המכללה האקדמית תל אביב-יפו • פתוח לסטודנטים</span>
                </div>

                <h1 className="sp-display-hero text-[#0F0F17]">
                  הכוח הקבוצתי של הסטודנטים{' '}
                  <span className="relative inline-block text-[#6C3DFF]">
                    באקדמית ת״א-יפו.
                  </span>
                </h1>

                <p className="max-w-xl text-base leading-relaxed text-[#525266] sm:text-xl">
                  פלטפורמת הקמפוס שמאגדת ביקוש לרכישות קבוצתיות ללא התחייבות,
                  מרכזת הטבות בלעדיות ביפו ומחברת אותך ללוח ההודעות ולאירועי
                  אגודת הסטודנטים.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    id="hero-primary-cta"
                    to={isAuthenticated ? dashboardHref : '/register'}
                    className="sp-btn-primary inline-flex items-center gap-2 px-7 py-3.5 text-base"
                  >
                    <span>
                      {isAuthenticated ? dashboardLabel : 'הצטרפות חינם לקמפוס'}
                    </span>
                    <ArrowLeft className="h-5 w-5" />
                  </Link>
                  {!isAuthenticated && (
                    <Link
                      id="hero-secondary-cta"
                      to="/login"
                      className="sp-btn-secondary inline-flex items-center gap-2 px-6 py-3.5 text-base"
                    >
                      <span>כניסה לחשבון קיים</span>
                    </Link>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-sm font-semibold text-[#525266]">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#059669]" />
                    הבעת עניין ללא התחייבות כספית
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#059669]" />
                    בלי הזנת כרטיס אשראי
                  </span>
                </div>
              </motion.div>

              {/* Scroll-Linked Parallax Editorial Graphic Composition (NO QR demo, NO slider, NO boxed mockup) */}
              <div className="relative lg:col-span-5">
                <div className="relative mx-auto aspect-[4/4.2] max-w-md overflow-hidden rounded-[2rem] bg-[#13111C] p-7 text-white shadow-2xl sm:p-8">
                  {/* Diagonal Brand Ribbon Sculpture */}
                  <motion.div
                    style={{ y: parallaxDiagonal }}
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-16 -top-12 h-72 w-72 -rotate-12 rounded-[3rem] bg-gradient-to-br from-[#6C3DFF] via-[#8B4DFF] to-[#A855F7] opacity-90"
                  />
                  <motion.div
                    style={{ y: parallaxSlow }}
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-16 -right-12 h-52 w-52 rotate-12 rounded-[2.5rem] border border-white/15 bg-[#C8FF00]/15 backdrop-blur-sm"
                  />

                  <div className="relative z-10 flex h-full flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C8FF00] px-3.5 py-1 text-xs font-black text-[#0F0F17]">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>MTA CAMPUS</span>
                      </span>
                      <span className="font-mono text-xs font-bold tracking-widest text-white/70">
                        2026
                      </span>
                    </div>

                    <div className="space-y-4">
                      <p className="text-xs font-extrabold tracking-wide text-[#C8FF00]">
                        ביחד אנחנו קובעים את התנאים
                      </p>
                      <p className="text-3xl font-black leading-[1.12] tracking-tight sm:text-[2.15rem]">
                        הטבות קמפוס,
                        <br />
                        רכש קבוצתי
                        <br />
                        ואגודת הסטודנטים.
                      </p>
                      <div className="h-px w-full bg-white/15" />
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-white/85">
                        <span>המכללה האקדמית תל אביב-יפו</span>
                        <span className="text-[#C8FF00]">100% חינם לסטודנטים</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Open-Canvas Live Status Strip (Hairline-Divided — ZERO boxed grid, ZERO fake stats) */}
            <div
              id="landing-live-stats"
              className="mt-14 grid grid-cols-1 divide-y divide-[#EAE6DF] border-y border-[#EAE6DF] sm:grid-cols-3 sm:divide-x sm:divide-x-reverse sm:divide-y-0"
            >
              <div className="py-5 sm:pl-6">
                <p className="text-xs font-bold text-[#525266]">
                  הטבות פעילות בקמפוס
                </p>
                <p className="mt-1.5 text-3xl font-black text-[#0F0F17] tabular-nums">
                  {loadingLive ? '—' : (stats?.active_benefits ?? 0)}
                </p>
              </div>

              <div className="py-5 sm:px-6">
                <p className="text-xs font-bold text-[#525266]">
                  קמפיינים קבוצתיים פתוחים
                </p>
                <p className="mt-1.5 text-3xl font-black text-[#0F0F17] tabular-nums">
                  {loadingLive ? '—' : (stats?.active_campaigns ?? 0)}
                </p>
              </div>

              <div className="py-5 sm:pr-6">
                <p className="text-xs font-bold text-[#525266]">
                  סטטוס קהילת הקמפוס
                </p>
                {loadingLive ? (
                  <p className="mt-1.5 text-3xl font-black text-[#0F0F17]">—</p>
                ) : hasEnoughStudents && stats ? (
                  <p className="mt-1.5 text-3xl font-black text-[#6C3DFF] tabular-nums">
                    {stats.registered_students.toLocaleString('he-IL')}{' '}
                    <span className="text-sm font-bold text-[#525266]">
                      סטודנטים רשומים
                    </span>
                  </p>
                ) : (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#EDE7FF] px-3.5 py-1 text-xs font-extrabold text-[#5B2EE6]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>פתוח להצטרפות ראשונית בקמפוס</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* CHAPTER 2 — "איך זה עובד" (Sticky Editorial Scroll Reveal, Full-Bleed White) */}
        <section
          id="how-it-works"
          className="border-b border-[#EAE6DF] bg-white py-16 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
              {/* Pinned Right-Hand Sticky Column (RTL start) */}
              <div className="lg:col-span-5">
                <div className="space-y-4 lg:sticky lg:top-28">
                  <p className="text-xs font-extrabold tracking-wider text-[#6C3DFF]">
                    איך זה עובד
                  </p>
                  <h2 className="sp-display-section text-[#0F0F17]">
                    שלושה צעדים פשוטים מהקמפוס ועד החיסכון.
                  </h2>
                  <p className="text-base leading-relaxed text-[#525266]">
                    בלי בירוקרטיה, בלי תשלום מראש ובלי התחייבות. הכול בנוי סביב
                    חיי היומיום של הסטודנטים במכללה.
                  </p>

                  {/* Dynamic Active Step Indicator */}
                  <div className="hidden items-baseline gap-3 pt-6 lg:flex">
                    <span className="font-mono text-6xl font-black leading-none text-[#6C3DFF] tabular-nums">
                      {HOW_IT_WORKS_STEPS[activeStepIdx].num}
                    </span>
                    <span className="text-sm font-bold text-[#525266] tabular-nums">
                      מתוך 0{HOW_IT_WORKS_STEPS.length}
                    </span>
                  </div>
                </div>
              </div>

              {/* Progressive Scroll-Revealed Open Hairline Steps (NO repetitive white boxes) */}
              <div className="divide-y divide-[#EAE6DF] border-y border-[#EAE6DF] lg:col-span-7">
                {HOW_IT_WORKS_STEPS.map((step, idx) => (
                  <motion.div
                    key={step.num}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.35 }}
                    onViewportEnter={() => setActiveStepIdx(idx)}
                    transition={{
                      type: 'spring',
                      stiffness: 220,
                      damping: 26,
                      delay: idx * 0.05,
                    }}
                    className="py-9 first:pt-6 last:pb-6 sm:py-12"
                  >
                    <div className="flex items-start gap-5">
                      <span
                        className={`font-mono text-2xl font-black tabular-nums transition-colors sm:text-3xl ${
                          activeStepIdx === idx
                            ? 'text-[#6C3DFF]'
                            : 'text-[#0F0F17]/25'
                        }`}
                      >
                        {step.num}
                      </span>
                      <div className="space-y-2.5">
                        <span className="inline-block rounded-full bg-[#EDE7FF] px-3 py-0.5 text-xs font-extrabold text-[#5B2EE6]">
                          {step.kicker}
                        </span>
                        <h3 className="text-xl font-black leading-snug text-[#0F0F17] sm:text-2xl">
                          {step.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-[#525266] sm:text-base">
                          {step.body}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* CHAPTER 3 — Live Campus Pulse (Full-Bleed Deep Indigo #13111C) */}
        <section
          id="campus-pulse"
          className="relative overflow-hidden bg-[#13111C] py-18 text-white sm:py-24"
        >
          {/* Subtle diagonal brand energy accent */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 top-0 h-64 w-64 rounded-full bg-[#6C3DFF]/25 blur-3xl"
          />

          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-5 border-b border-white/12 pb-8 sm:flex-row sm:items-end">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF6B4A]/20 px-3.5 py-1 text-xs font-extrabold text-[#FF8A70]">
                  <Flame className="h-3.5 w-3.5" />
                  <span>מה קורה עכשיו בקמפוס</span>
                </span>
                <h2 className="sp-display-section text-white">
                  קמפיינים והטבות חיות מהמכללה.
                </h2>
                <p className="max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
                  נתונים אמיתיים בזמן אמת ישירות ממסד הנתונים של הקמפוס — נכנסים
                  לפורטל כדי להצטרף לקמפיין או לממש הטבה.
                </p>
              </div>
              <Link
                to={isAuthenticated ? dashboardHref : '/register'}
                className="sp-btn-lime inline-flex items-center gap-2 self-start px-6 py-3 text-sm sm:self-auto"
              >
                <span>
                  {isAuthenticated ? dashboardLabel : 'הצטרפו כדי לקחת חלק'}
                </span>
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>

            {loadingLive ? (
              <div className="mt-10 grid gap-6 md:grid-cols-2">
                {[1, 2].map((n) => (
                  <div
                    key={n}
                    className="h-52 animate-pulse rounded-3xl border border-white/10 bg-white/5"
                  />
                ))}
              </div>
            ) : !hasLivePulseItems ? (
              <div className="mt-10 rounded-3xl border border-white/15 bg-white/5 p-8 text-center sm:p-12">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C8FF00] px-3.5 py-1 text-xs font-black text-[#0F0F17]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>ההשקה החלה</span>
                </span>
                <h3 className="mt-4 text-2xl font-black text-white">
                  הקמפיין הראשון בקמפוס מחכה לרעיון שלך
                </h3>
                <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-white/75">
                  הירשמו חינם ופתחו את בקשת הביקוש הראשונה לסטודנטים במכללה
                  האקדמית תל אביב-יפו.
                </p>
                <Link
                  to={isAuthenticated ? '/portal/campaigns' : '/register'}
                  className="sp-btn-lime mt-6 inline-flex items-center gap-2 px-6 py-3 text-sm"
                >
                  <span>פתיחת בקשת ביקוש ראשונה</span>
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              <div className="mt-10 space-y-12">
                {/* Active Group Campaigns */}
                {liveCampaigns.length > 0 && (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <p className="inline-flex items-center gap-2 text-xs font-extrabold tracking-wide text-[#C8FF00]">
                        <Users className="h-4 w-4" />
                        <span>רכישות קבוצתיות פעילות (ללא התחייבות)</span>
                      </p>
                    </div>
                    <div className="grid gap-5 md:grid-cols-2">
                      {liveCampaigns.map((camp, idx) => (
                        <motion.article
                          key={camp.id}
                          initial={{ opacity: 0, y: 20 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.25 }}
                          transition={{ delay: idx * 0.08, duration: 0.45 }}
                          className="flex flex-col justify-between rounded-3xl border border-white/12 bg-white/[0.04] p-6 backdrop-blur-xs transition-colors hover:border-[#C8FF00]/40"
                        >
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="rounded-full bg-[#6C3DFF]/30 px-3 py-1 text-xs font-extrabold text-[#EDE7FF]">
                                {camp.category}
                              </span>
                              <StatusBadge status={camp.status} />
                            </div>
                            <h3 className="mt-4 text-lg font-black leading-snug text-white">
                              {camp.title}
                            </h3>
                            <p className="mt-2 text-xs font-bold text-white/70 tabular-nums">
                              תקציב יעד: עד ₪{camp.target_budget.toLocaleString('he-IL')} •{' '}
                              {camp.location}
                            </p>
                            <div className="mt-5 border-t border-white/10 pt-4">
                              <ProgressBar
                                current={camp.interested_count}
                                target={camp.target_threshold}
                                percentage={camp.progress_percentage}
                                status={camp.status}
                                tone="dark"
                              />
                            </div>
                          </div>

                          <Link
                            to={isAuthenticated ? '/portal/campaigns' : '/register'}
                            className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/8 px-4 py-2.5 text-xs font-extrabold text-white transition-colors hover:bg-[#C8FF00] hover:text-[#0F0F17]"
                          >
                            <span>+1 הבע עניין בפורטל</span>
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </Link>
                        </motion.article>
                      ))}
                    </div>
                  </div>
                )}

                {/* Active Campus Benefits */}
                {liveBenefits.length > 0 && (
                  <div className="space-y-5">
                    <p className="inline-flex items-center gap-2 text-xs font-extrabold tracking-wide text-[#EDE7FF]">
                      <Gift className="h-4 w-4 text-[#C8FF00]" />
                      <span>הטבות זמינות בפורטל הסטודנט</span>
                    </p>
                    <div className="grid gap-5 md:grid-cols-3">
                      {liveBenefits.map((ben, idx) => (
                        <motion.article
                          key={ben.id}
                          initial={{ opacity: 0, y: 20 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.25 }}
                          transition={{ delay: idx * 0.08, duration: 0.45 }}
                          className="flex flex-col justify-between overflow-hidden rounded-3xl border border-white/12 bg-white/[0.04] transition-colors hover:border-[#6C3DFF]"
                        >
                          <div>
                            <div className="relative h-36 overflow-hidden bg-[#1F1B2E]">
                              {ben.image_url ? (
                                <img
                                  src={resolveMediaUrl(ben.image_url)}
                                  alt={ben.title}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#6C3DFF] to-[#A855F7]">
                                  <Gift className="h-8 w-8 text-white/85" />
                                </div>
                              )}
                              <span className="absolute right-3 top-3 rounded-full bg-[#C8FF00] px-3 py-1 text-xs font-black text-[#0F0F17]">
                                {ben.discount_label}
                              </span>
                            </div>
                            <div className="p-5">
                              <p className="inline-flex items-center gap-1 text-xs font-bold text-[#EDE7FF]">
                                <Store className="h-3.5 w-3.5 text-[#A855F7]" />
                                <span>{ben.merchant_name}</span>
                              </p>
                              <h3 className="mt-1.5 text-base font-extrabold leading-snug text-white">
                                {ben.title}
                              </h3>
                            </div>
                          </div>
                          <div className="flex items-center justify-between border-t border-white/10 px-5 py-3.5">
                            <div className="flex items-baseline gap-2 tabular-nums">
                              <span className="text-lg font-black text-white">
                                {ben.price === 0
                                  ? 'חינם'
                                  : `₪${ben.price.toLocaleString('he-IL')}`}
                              </span>
                              {ben.original_price > ben.price && (
                                <span className="text-xs text-white/75 line-through">
                                  ₪{ben.original_price.toLocaleString('he-IL')}
                                </span>
                              )}
                            </div>
                            <Link
                              to={isAuthenticated ? '/portal/benefits' : '/register'}
                              className="inline-flex min-h-[36px] items-center gap-1 text-xs font-extrabold text-[#C8FF00] hover:underline"
                            >
                              <span>לפרטים בפורטל</span>
                              <ArrowLeft className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </motion.article>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* CHAPTER 4 — Union & Campus Hub (Soft Lavender #EDE7FF -> Cream #F8F6F3, Open Numbered Rows) */}
        <section
          id="campus-hub"
          className="border-b border-[#EAE6DF] bg-gradient-to-b from-[#EDE7FF] via-[#F4F0FF] to-[#F8F6F3] py-18 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-extrabold tracking-wider text-[#5B2EE6]">
                הכול במרכז אחד לסטודנטים של המכללה
              </p>
              <h2 className="sp-display-section text-[#0F0F17]">
                לא רק הנחות — הבית הדיגיטלי של הקמפוס.
              </h2>
            </div>

            <div className="mt-10 divide-y divide-[#13111C]/12 border-y border-[#13111C]/12">
              {CAMPUS_HUB_ROWS.map((row, idx) => (
                <motion.div
                  key={row.num}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ delay: idx * 0.05, duration: 0.4 }}
                  className="group grid items-start gap-4 py-7 transition-colors hover:bg-white/55 sm:grid-cols-12 sm:items-center sm:px-4 sm:py-8"
                >
                  <div className="flex items-center gap-4 sm:col-span-5">
                    <span className="font-mono text-xl font-black text-[#6C3DFF] tabular-nums">
                      {row.num}
                    </span>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#13111C] text-[#C8FF00] transition-transform group-hover:scale-105">
                      {row.icon}
                    </span>
                    <div>
                      <span className="text-[11px] font-extrabold text-[#5B2EE6]">
                        {row.tag}
                      </span>
                      <h3 className="text-lg font-black text-[#0F0F17] sm:text-xl">
                        {row.title}
                      </h3>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-[#525266] sm:col-span-7 sm:text-base">
                    {row.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* CHAPTER 5 — Interactive FAQ Accordion (AnimatePresence) + Closing Editorial CTA */}
        <section id="faq" className="bg-[#F8F6F3] py-18 sm:py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="space-y-2 text-center">
              <p className="text-xs font-extrabold tracking-wider text-[#6C3DFF]">
                שאלות נפוצות
              </p>
              <h2 className="sp-display-section text-[#0F0F17]">
                כל מה שחשוב לדעת לפני שנכנסים
              </h2>
            </div>

            <div className="mt-10 divide-y divide-[#EAE6DF] border-y border-[#EAE6DF]">
              {FAQ_ITEMS.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="flex min-h-[60px] w-full items-center justify-between gap-4 py-5 text-right text-base font-extrabold text-[#0F0F17] transition-colors hover:text-[#6C3DFF] cursor-pointer sm:text-lg"
                    >
                      <span>{item.q}</span>
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ${
                          open
                            ? 'rotate-45 border-[#6C3DFF] bg-[#6C3DFF] text-white'
                            : 'border-[#EAE6DF] bg-white text-[#0F0F17]'
                        }`}
                      >
                        <Plus className="h-4 w-4" />
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22, ease: 'easeInOut' }}
                          className="overflow-hidden"
                        >
                          <p className="pb-5 text-sm leading-relaxed text-[#525266] sm:text-base">
                            {item.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Closing Editorial CTA Banner */}
          <div className="mx-auto mt-16 max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-[2rem] bg-[#13111C] px-6 py-12 text-white sm:px-12 sm:py-16">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-16 -bottom-20 h-64 w-64 rotate-12 rounded-[3rem] bg-[#6C3DFF]/50 blur-2xl"
              />
              <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
                <div className="max-w-xl space-y-3">
                  <span className="inline-block rounded-full bg-[#C8FF00] px-3.5 py-1 text-xs font-black text-[#0F0F17]">
                    המכללה האקדמית תל אביב-יפו
                  </span>
                  <h2 className="text-3xl font-black leading-tight sm:text-4xl">
                    מוכנים להרגיש מה קורה כשקמפוס שלם קונה ביחד?
                  </h2>
                  <p className="text-sm leading-relaxed text-white/80 sm:text-base">
                    הצטרפו חינם לפורטל הסטודנטים, התעדכנו באירועי האגודה והשפיעו
                    על העסקאות הקבוצתיות הבאות ביפו.
                  </p>
                </div>
                <Link
                  to={isAuthenticated ? dashboardHref : '/register'}
                  className="sp-btn-lime inline-flex shrink-0 items-center gap-2 px-7 py-4 text-base"
                >
                  <span>
                    {isAuthenticated ? dashboardLabel : 'פתיחת חשבון חינם עכשיו'}
                  </span>
                  <ArrowLeft className="h-5 w-5" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Editorial Footer */}
      <footer className="border-t border-[#EAE6DF] bg-[#F8F6F3] py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <BrandLogo
            size="sm"
            subtitle="המכללה האקדמית תל אביב-יפו • הבעת עניין אינה התחייבות לרכישה"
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
                  כניסה
                </Link>
                <Link
                  to="/register"
                  className="inline-flex min-h-[44px] items-center px-1 hover:text-[#6C3DFF]"
                >
                  הצטרפות
                </Link>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
