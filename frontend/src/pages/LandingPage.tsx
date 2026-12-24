import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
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

const FALLBACK_CAMPUSES: Campus[] = [
  {
    id: 1,
    name: 'המכללה האקדמית תל אביב-יפו',
    primary_color: '#6C3DFF',
    secondary_color: '#A855F7',
    banner_title: 'קהילת הסטודנטים של האקדמית ת״א-יפו',
    banner_subtitle: 'הטבות בלעדיות ביפו, רכישות קבוצתיות חכמות וכל עדכוני אגודת הסטודנטים במקום אחד.',
    banner_image_url: null,
    created_at: '',
  },
  {
    id: 2,
    name: 'אוניברסיטת תל אביב',
    primary_color: '#1D4ED8',
    secondary_color: '#3B82F6',
    banner_title: 'כוח הקנייה של קמפוס רמת אביב',
    banner_subtitle: 'הנחות סטודנטים בקמפוס ומחוצה לו, קבוצות רכישה ועדכוני האגודה בזמן אמת.',
    banner_image_url: null,
    created_at: '',
  },
  {
    id: 3,
    name: 'אוניברסיטת בן-גוריון',
    primary_color: '#D97706',
    secondary_color: '#F59E0B',
    banner_title: 'סטודנטים בנגב קונים חכם יחד',
    banner_subtitle: 'ההטבות הכי שוות בבאר שבע, אירועי אגודה ורכישות קבוצתיות ללא התחייבות.',
    banner_image_url: null,
    created_at: '',
  },
];

export function LandingPage() {
  const { isAuthenticated, student } = useAuth();
  const [campuses, setCampuses] = useState<Campus[]>(FALLBACK_CAMPUSES);

  useEffect(() => {
    let active = true;
    listCampuses()
      .then((rows) => {
        if (active && rows.length > 0) setCampuses(rows);
      })
      .catch(() => {
        // Keep seeded fallback campuses while server wakes up
      });
    return () => {
      active = false;
    };
  }, []);

  const portalHref = getHomeRouteForRole(student?.role);

  return (
    <div className="min-h-screen bg-[#F8F6F3] text-[#0F0F17]">
      {/* Clean Sticky Purple/Cream Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#EAE6DF] bg-[#F8F6F3]/95 backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link id="landing-brand-link" to="/">
            <BrandLogo subtitle="פורטל כוח הקנייה של הסטודנטים" />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex">
            <a href="#trust" className="transition-colors hover:text-[#6C3DFF]">
              למה Student Power
            </a>
            <a href="#campuses" className="transition-colors hover:text-[#6C3DFF]">
              קמפוסים פעילים
            </a>
            <Link to="/campaigns" className="transition-colors hover:text-[#6C3DFF]">
              רכישות קבוצתיות
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated && student ? (
              <Link
                id="landing-portal-cta"
                to={portalHref}
                className="sp-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm"
              >
                <span>
                  {student.role === 'super_admin'
                    ? 'לניהול המערכת'
                    : student.role === 'union_manager'
                      ? 'לניהול האגודה'
                      : 'לפורטל הסטודנט'}
                </span>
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
        <section className="relative overflow-hidden border-b border-[#EAE6DF] py-14 sm:py-22">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#DDD6FE] bg-[#EDE7FF] px-4 py-1.5 text-xs font-extrabold text-[#6C3DFF]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>רשת כוח הקנייה וההטבות של הסטודנטים בישראל</span>
                </div>

                <h1 className="text-4xl font-black leading-[1.1] tracking-tight text-[#0F0F17] sm:text-5xl lg:text-[3.5rem]">
                  הכוח הקבוצתי של{' '}
                  <span className="text-[#6C3DFF]">הסטודנטים</span>
                </h1>

                <p className="max-w-xl text-lg leading-relaxed text-slate-600 sm:text-xl">
                  פלטפורמה אחת לקמפוס שלך: שוברי הטבות דיגיטליים עם QR למימוש
                  מיידי, קמפיינים של רכישות קבוצתיות ללא התחייבות, וכל עדכוני
                  ואיריעי אגודת הסטודנטים בזמן אמת.
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  <Link
                    id="hero-primary-cta"
                    to={isAuthenticated ? portalHref : '/register'}
                    className="sp-btn-primary inline-flex items-center gap-2 px-7 py-3.5 text-base"
                  >
                    <span>
                      {isAuthenticated ? 'כניסה לפורטל שלי' : 'הצטרפו חינם לקמפוס'}
                    </span>
                    <ArrowLeft className="h-5 w-5" />
                  </Link>
                  <Link
                    id="hero-secondary-cta"
                    to="/login"
                    className="sp-btn-secondary inline-flex items-center gap-2 px-6 py-3.5 text-base"
                  >
                    <span>כבר רשומים? התחברות</span>
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-sm font-semibold text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#6C3DFF]" />
                    חינם לחלוטין לסטודנטים
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#6C3DFF]" />
                    ללא כרטיס אשראי וללא התחייבות
                  </span>
                </div>
              </div>

              {/* Branded Digital Student Pass Showcase Card */}
              <div className="lg:col-span-5">
                <div className="relative rounded-3xl border border-[#EAE6DF] bg-white p-6 shadow-xl">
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
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        בתוקף למימוש מיידי
                      </span>
                      <p className="pt-1 text-xs text-slate-500">
                        קוד הזמנה אישי לדוגמה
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

        {/* 3-Column Trust Strip */}
        <section id="trust" className="border-b border-[#EAE6DF] bg-white py-14">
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
                  מצטרפים לקמפיינים קבוצתיים בקליק בלי לשלם שקל ובלי למסור
                  אשראי. מחליטים אם לקנות רק אחרי שהצעה סופית מוצגת בשקיפות.
                </p>
              </div>

              <div className="rounded-3xl border border-[#EAE6DF] bg-[#F8F6F3] p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDE7FF] text-[#6C3DFF]">
                  <QrCode className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-lg font-extrabold text-[#0F0F17]">
                  שוברי QR חכמים למימוש מיידי
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  מזמינים הטבות בלעדיות בקמפוס ומקבלים כרטיס דיגיטלי עם קוד
                  הזמנה אישי ו-QR סריק בקופה, שמור תמיד ב״ההזמנות שלי״.
                </p>
              </div>

              <div className="rounded-3xl border border-[#EAE6DF] bg-[#F8F6F3] p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDE7FF] text-[#6C3DFF]">
                  <Users className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-lg font-extrabold text-[#0F0F17]">
                  פורטל מותאם אישית לקמפוס
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  לוח הודעות חי של אגודת הסטודנטים, אירועים בקמפוס והטבות
                  מקומיות בעיצוב המותאם למוסד הלימודים שלך.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Multi-Campus Showcase Cards */}
        <section id="campuses" className="py-16 sm:py-22">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDE7FF] px-3.5 py-1 text-xs font-extrabold text-[#6C3DFF]">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Multi-Campus White-Label</span>
                </span>
                <h2 className="mt-3 text-3xl font-black text-[#0F0F17] sm:text-4xl">
                  הקמפוסים שכבר ב-Student Power
                </h2>
                <p className="mt-2 text-base text-slate-600">
                  בחרו את מוסד הלימודים שלכם בהרשמה וקבלו פורטל מותאם אישית עם
                  ההטבות והעדכונים של הקמפוס.
                </p>
              </div>
              <Link
                to="/register"
                className="sp-btn-secondary inline-flex items-center gap-2 self-start px-5 py-2.5 text-sm sm:self-auto"
              >
                <span>בחרו קמפוס והצטרפו</span>
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {campuses.map((campus) => (
                <article
                  key={campus.id}
                  id={`landing-campus-card-${campus.id}`}
                  className="sp-card flex flex-col justify-between overflow-hidden"
                >
                  <div>
                    <div
                      className="relative h-32 p-5 text-white"
                      style={{
                        background: `linear-gradient(135deg, ${campus.primary_color} 0%, ${campus.secondary_color} 100%)`,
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
                      to={`/register?campus=${campus.id}`}
                      className="inline-flex items-center gap-1.5 text-sm font-extrabold transition-colors hover:opacity-80"
                      style={{ color: campus.primary_color }}
                    >
                      <span>כניסה לקהילת הקמפוס</span>
                      <ArrowLeft className="h-4 w-4" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Unified Footer */}
      <footer className="border-t border-[#EAE6DF] bg-white py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <BrandLogo
            size="sm"
            subtitle="כוח הקנייה של הסטודנטים • הבעת עניין אינה התחייבות לרכישה"
          />
          <div className="flex flex-wrap items-center gap-5 text-sm font-semibold text-slate-600">
            <Link to="/login" className="hover:text-[#6C3DFF]">
              התחברות
            </Link>
            <Link to="/register" className="hover:text-[#6C3DFF]">
              הרשמה חדשה
            </Link>
            <Link to="/campaigns" className="hover:text-[#6C3DFF]">
              רכישות קבוצתיות
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
