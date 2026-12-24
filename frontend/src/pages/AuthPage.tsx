import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Check,
  Eye,
  EyeOff,
  Loader2,
  QrCode,
  ShieldCheck,
  Sparkles,
  UserCheck,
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
    banner_subtitle: 'הטבות בלעדיות ביפו, רכישות קבוצתיות וכל עדכוני האגודה במקום אחד.',
    banner_image_url: null,
    created_at: '',
  },
  {
    id: 2,
    name: 'אוניברסיטת תל אביב',
    primary_color: '#1D4ED8',
    secondary_color: '#3B82F6',
    banner_title: 'כוח הקנייה של קמפוס רמת אביב',
    banner_subtitle: 'הנחות סטודנטים, קבוצות רכישה ועדכוני האגודה בזמן אמת.',
    banner_image_url: null,
    created_at: '',
  },
  {
    id: 3,
    name: 'אוניברסיטת בן-גוריון',
    primary_color: '#D97706',
    secondary_color: '#F59E0B',
    banner_title: 'סטודנטים בנגב קונים חכם יחד',
    banner_subtitle: 'ההטבות הכי שוות בבאר שבע, אירועי אגודה ורכישות קבוצתיות.',
    banner_image_url: null,
    created_at: '',
  },
];

interface AuthPageProps {
  initialMode: 'login' | 'register';
}

export function AuthPage({ initialMode }: AuthPageProps) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const routeState = location.state as { from?: string; message?: string } | null;

  const mode = initialMode;
  const [campuses, setCampuses] = useState<Campus[]>(FALLBACK_CAMPUSES);

  const initialCampusParam = Number(searchParams.get('campus') || '0');
  const [selectedCampusId, setSelectedCampusId] = useState<number>(
    initialCampusParam || FALLBACK_CAMPUSES[0].id,
  );

  // Form fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listCampuses()
      .then((rows) => {
        if (!active || rows.length === 0) return;
        setCampuses(rows);
        if (initialCampusParam && rows.some((c) => c.id === initialCampusParam)) {
          setSelectedCampusId(initialCampusParam);
        } else {
          setSelectedCampusId(rows[0].id);
        }
      })
      .catch(() => {
        // Use fallback campus list if server is waking up
      });
    return () => {
      active = false;
    };
  }, [initialCampusParam]);

  const activeCampus = useMemo(() => {
    return campuses.find((c) => c.id === selectedCampusId) || campuses[0];
  }, [campuses, selectedCampusId]);

  const accentPrimary =
    mode === 'register' && activeCampus ? activeCampus.primary_color : '#6C3DFF';
  const accentSecondary =
    mode === 'register' && activeCampus ? activeCampus.secondary_color : '#A855F7';

  const switchMode = (nextMode: 'login' | 'register') => {
    setError(null);
    navigate(nextMode === 'login' ? '/login' : '/register', { replace: true });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        const user = await login({ email: email.trim(), password });
        const target = routeState?.from || getHomeRouteForRole(user.role);
        navigate(target, { replace: true });
      } else {
        if (password.length < 6) {
          setError('הסיסמה חייבת להכיל לפחות 6 תווים');
          setIsSubmitting(false);
          return;
        }
        const user = await register({
          full_name: fullName.trim(),
          email: email.trim(),
          password,
          campus_id: activeCampus?.id,
          campus: activeCampus?.name,
        });
        const target = routeState?.from || getHomeRouteForRole(user.role);
        navigate(target, { replace: true });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : mode === 'login'
            ? 'שגיאה בהתחברות לחשבון'
            : 'שגיאה ביצירת החשבון',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string) => {
    setError(null);
    setIsSubmitting(true);
    try {
      const user = await login({ email: demoEmail, password: 'Student123!' });
      navigate(getHomeRouteForRole(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בכניסה לחשבון הדגמה');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-[#F8F6F3] lg:grid-cols-12">
      {/* Right Side (RTL start): Form Panel */}
      <div className="flex flex-col justify-between px-5 py-8 sm:px-10 lg:col-span-6 lg:px-14 xl:px-20">
        <div className="flex items-center justify-between">
          <Link to="/">
            <BrandLogo />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition-colors hover:text-[#0F0F17]"
          >
            <ArrowRight className="h-4 w-4" />
            <span>חזרה לדף הבית</span>
          </Link>
        </div>

        <div className="mx-auto my-8 w-full max-w-md">
          {/* Pill Tab Switcher */}
          <div
            role="tablist"
            aria-label="בחירת מצב התחברות או הרשמה"
            className="grid grid-cols-2 rounded-2xl border border-[#EAE6DF] bg-white p-1.5 shadow-xs"
          >
            <button
              id="auth-tab-login"
              role="tab"
              aria-selected={mode === 'login'}
              type="button"
              onClick={() => switchMode('login')}
              className={`rounded-xl py-2.5 text-sm font-extrabold transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#EDE7FF] text-[#6C3DFF]'
                  : 'text-slate-500 hover:text-[#0F0F17]'
              }`}
            >
              התחברות
            </button>
            <button
              id="auth-tab-register"
              role="tab"
              aria-selected={mode === 'register'}
              type="button"
              onClick={() => switchMode('register')}
              className={`rounded-xl py-2.5 text-sm font-extrabold transition-all cursor-pointer ${
                mode === 'register'
                  ? 'text-white shadow-sm'
                  : 'text-slate-500 hover:text-[#0F0F17]'
              }`}
              style={
                mode === 'register'
                  ? {
                      background: `linear-gradient(135deg, ${accentPrimary} 0%, ${accentSecondary} 100%)`,
                    }
                  : undefined
              }
            >
              הרשמה חדשה
            </button>
          </div>

          <div className="mt-6">
            <h1 className="text-2xl font-black text-[#0F0F17] sm:text-3xl">
              {mode === 'login'
                ? 'ברוכים השבים ל-Student Power'
                : 'פותחים חשבון סטודנט בחינם'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              {mode === 'login'
                ? 'התחברו לפורטל ההטבות, שוברי ה-QR והרכישות הקבוצתיות של הקמפוס.'
                : 'בחרו את מוסד הלימודים שלכם ותקבלו גישה מיידית להטבות ולשוברי QR.'}
            </p>
          </div>

          {routeState?.message && (
            <div className="mt-4 rounded-2xl border border-[#DDD6FE] bg-[#EDE7FF] px-4 py-3 text-sm font-semibold text-[#6C3DFF]">
              {routeState.message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label
                    htmlFor="auth-fullname"
                    className="mb-1.5 block text-sm font-bold text-[#0F0F17]"
                  >
                    שם מלא
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="לדוגמה: נועה כהן"
                    className="sp-input"
                  />
                </div>

                {/* Visual Campus Selector */}
                <div>
                  <span className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[#0F0F17]">
                    <Building2 className="h-4 w-4 text-slate-500" />
                    <span>בחירת מוסד לימודים / קמפוס</span>
                  </span>
                  <div className="grid grid-cols-1 gap-2">
                    {campuses.map((campus) => {
                      const isSelected = campus.id === selectedCampusId;
                      return (
                        <button
                          key={campus.id}
                          id={`campus-option-${campus.id}`}
                          type="button"
                          onClick={() => setSelectedCampusId(campus.id)}
                          className={`flex items-center justify-between rounded-2xl border-2 px-4 py-3 text-right transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-white shadow-sm'
                              : 'border-[#EAE6DF] bg-white/70 hover:bg-white'
                          }`}
                          style={
                            isSelected
                              ? { borderColor: campus.primary_color }
                              : undefined
                          }
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className="h-4 w-4 shrink-0 rounded-full shadow-xs"
                              style={{
                                background: `linear-gradient(135deg, ${campus.primary_color}, ${campus.secondary_color})`,
                              }}
                            />
                            <span className="text-sm font-bold text-[#0F0F17]">
                              {campus.name}
                            </span>
                          </div>
                          {isSelected && (
                            <span
                              className="flex h-5 w-5 items-center justify-center rounded-full text-white"
                              style={{ backgroundColor: campus.primary_color }}
                            >
                              <Check className="h-3.5 w-3.5" strokeWidth={3} />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-sm font-bold text-[#0F0F17]"
              >
                כתובת אימייל
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@mta.ac.il"
                className="sp-input text-left"
              />
              {mode === 'register' && (
                <p className="mt-1 text-xs text-slate-500">
                  מייל אקדמי (<span dir="ltr">.ac.il</span>) מזכה אוטומטית בתג
                  סטודנט מאומת.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-sm font-bold text-[#0F0F17]"
              >
                סיסמה
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'register' ? 6 : 1}
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'לפחות 6 תווים' : '••••••••'}
                  className="sp-input pl-11"
                />
                <button
                  id="toggle-password-visibility"
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'הסתר סיסמה' : 'הצג סיסמה'}
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition-colors hover:text-[#0F0F17] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
              >
                {error}
              </div>
            )}

            <button
              id="auth-submit-btn"
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-extrabold text-white shadow-lg transition-all hover:brightness-105 disabled:opacity-60 cursor-pointer"
              style={{
                background: `linear-gradient(135deg, ${accentPrimary} 0%, ${accentSecondary} 100%)`,
              }}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{mode === 'login' ? 'מתחבר...' : 'יוצר חשבון...'}</span>
                </>
              ) : (
                <span>
                  {mode === 'login' ? 'התחברות לפורטל' : 'יצירת חשבון וכניסה לקמפוס'}
                </span>
              )}
            </button>
          </form>

          {/* 1-Click Role Demo Logins (for effortless 3-role testing) */}
          {mode === 'login' && (
            <div className="mt-6 rounded-2xl border border-[#EAE6DF] bg-white p-4">
              <p className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold text-slate-500">
                <Sparkles className="h-3.5 w-3.5 text-[#6C3DFF]" />
                <span>כניסה מהירה להדגמת 3 התפקידים במערכת:</span>
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  id="demo-login-student"
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleDemoLogin('demo@mta.ac.il')}
                  className="rounded-xl border border-[#EAE6DF] bg-[#F8F6F3] px-3 py-2 text-xs font-bold text-[#0F0F17] transition-colors hover:border-[#6C3DFF] hover:bg-[#EDE7FF] hover:text-[#6C3DFF] cursor-pointer"
                >
                  סטודנט (/portal)
                </button>
                <button
                  id="demo-login-union"
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleDemoLogin('union@mta.ac.il')}
                  className="rounded-xl border border-[#EAE6DF] bg-[#F8F6F3] px-3 py-2 text-xs font-bold text-[#0F0F17] transition-colors hover:border-[#6C3DFF] hover:bg-[#EDE7FF] hover:text-[#6C3DFF] cursor-pointer"
                >
                  מנהל אגודה (/union)
                </button>
                <button
                  id="demo-login-admin"
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleDemoLogin('admin@studentpower.co.il')}
                  className="rounded-xl border border-[#EAE6DF] bg-[#F8F6F3] px-3 py-2 text-xs font-bold text-[#0F0F17] transition-colors hover:border-[#6C3DFF] hover:bg-[#EDE7FF] hover:text-[#6C3DFF] cursor-pointer"
                >
                  מנהל מערכת (/admin)
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-slate-400">
          Student Power • ללא כרטיס אשראי וללא התחייבות לרכישה
        </p>
      </div>

      {/* Left Side (RTL end): Dynamic Multi-Campus Brand Showcase Panel */}
      <div
        id="auth-showcase-panel"
        className="relative hidden flex-col justify-between overflow-hidden p-12 text-white transition-all duration-500 lg:col-span-6 lg:flex"
        style={{
          background: `linear-gradient(135deg, ${accentPrimary} 0%, ${accentSecondary} 100%)`,
        }}
      >
        <div className="relative z-10 flex items-center justify-between">
          <BrandLogo inverted />
          <span className="rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold backdrop-blur-sm">
            {activeCampus?.name || 'רשת קמפוסים'}
          </span>
        </div>

        <div className="relative z-10 my-auto max-w-lg space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-white/80">
              {mode === 'register' ? 'הקמפוס שבחרת' : 'כוח הקנייה של הסטודנטים'}
            </p>
            <h2 className="text-4xl font-black leading-tight">
              {mode === 'register' && activeCampus
                ? activeCampus.banner_title
                : 'כל ההטבות, הרכישות הקבוצתיות ועדכוני האגודה במקום אחד.'}
            </h2>
            <p className="text-base leading-relaxed text-white/90">
              {mode === 'register' && activeCampus
                ? activeCampus.banner_subtitle
                : 'מזמינים שוברי QR דיגיטליים למימוש מיידי בקמפוס, מאגדים ביקוש לקבוצות רכישה ונשארים מעודכנים בכל מה שקורה באגודת הסטודנטים.'}
            </p>
          </div>

          {/* Preview Mini Feature Cards */}
          <div className="grid grid-cols-2 gap-3.5 pt-2">
            <div className="rounded-2xl border border-white/20 bg-white/12 p-4 backdrop-blur-md">
              <QrCode className="h-6 w-6 text-white" />
              <p className="mt-3 text-sm font-extrabold">שוברי QR דיגיטליים</p>
              <p className="mt-1 text-xs leading-relaxed text-white/80">
                מימוש מהיר בבתי עסק בקמפוס עם קוד הזמנה אישי.
              </p>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/12 p-4 backdrop-blur-md">
              <UserCheck className="h-6 w-6 text-white" />
              <p className="mt-3 text-sm font-extrabold">אגודה + קהילה</p>
              <p className="mt-1 text-xs leading-relaxed text-white/80">
                לוח הודעות רשמי, אירועים ורכישות קבוצתיות לסטודנטים.
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs font-semibold text-white/85">
          <ShieldCheck className="h-4 w-4" />
          <span>הבעת עניין בקמפיינים היא ללא התחייבות וללא הזנת אשראי</span>
        </div>
      </div>
    </div>
  );
}
