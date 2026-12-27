import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Link,
  Navigate,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  Check,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { getHomeRouteForRole } from '../api/auth';
import { resolveMediaUrl } from '../api/client';
import { listCampuses } from '../api/portal';
import { BrandLogo } from '../components/common/BrandLogo';
import { useAuth } from '../context/authContextStore';
import { useSiteConfig } from '../context/siteConfigStore';
import { useToast } from '../context/toastStore';
import type { Campus } from '../types';

interface AuthPageProps {
  initialMode: 'login' | 'register';
}

const DEFAULT_LAUNCH_CAMPUS_NAME = 'המכללה האקדמית תל אביב-יפו';

export function AuthPage({ initialMode }: AuthPageProps) {
  const { login, register, isAuthenticated, student } = useAuth();
  const { config } = useSiteConfig();
  const authCopy = config.pages.auth;
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const mode = initialMode;
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [loadingCampuses, setLoadingCampuses] = useState(true);

  const initialCampusParam = Number(searchParams.get('campus') || '0');
  const [selectedCampusId, setSelectedCampusId] = useState<number>(
    initialCampusParam || 0,
  );

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
    terms?: string;
  }>({});

  useEffect(() => {
    let active = true;
    listCampuses()
      .then((rows) => {
        if (!active) return;
        setCampuses(rows);
        if (rows.length > 0) {
          if (initialCampusParam && rows.some((c) => c.id === initialCampusParam)) {
            setSelectedCampusId(initialCampusParam);
          } else {
            setSelectedCampusId((prev) =>
              prev && rows.some((c) => c.id === prev) ? prev : rows[0].id,
            );
          }
        }
      })
      .catch(() => {
        if (active) setCampuses([]);
      })
      .finally(() => {
        if (active) setLoadingCampuses(false);
      });
    return () => {
      active = false;
    };
  }, [initialCampusParam]);

  const activeCampus = useMemo(() => {
    return campuses.find((c) => c.id === selectedCampusId) || campuses[0] || null;
  }, [campuses, selectedCampusId]);

  if (isAuthenticated && student) {
    return <Navigate to={getHomeRouteForRole(student.role)} replace />;
  }

  const showMultiCampusPicker = campuses.length > 1;
  const accentPrimary =
    mode === 'register' && activeCampus ? activeCampus.primary_color : '#6C3DFF';
  const accentSecondary =
    mode === 'register' && activeCampus ? activeCampus.secondary_color : '#A855F7';

  const switchMode = (nextMode: 'login' | 'register') => {
    setError(null);
    setFieldErrors({});
    navigate(nextMode === 'login' ? '/login' : '/register', { replace: true });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const nextFieldErrors: {
      fullName?: string;
      email?: string;
      password?: string;
      terms?: string;
    } = {};

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextFieldErrors.email = 'יש להזין כתובת אימייל תקינה';
    }

    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        nextFieldErrors.fullName = 'יש להזין שם מלא תקין (לפחות 2 תווים)';
      }
      if (
        password.length < 8 ||
        !/[A-Za-z\u0590-\u05FF]/.test(password) ||
        !/\d/.test(password)
      ) {
        nextFieldErrors.password =
          'הסיסמה חייבת להכיל לפחות 8 תווים, כולל אות אחת לפחות וספרה אחת לפחות';
      }
      if (!acceptedTerms) {
        nextFieldErrors.terms = 'יש לאשר את תקנון השימוש ומדיניות הפרטיות';
      }
      if (campuses.length > 0 && !activeCampus) {
        setError('יש לבחור מוסד לימודים');
        return;
      }
    } else if (!password) {
      nextFieldErrors.password = 'יש להזין סיסמה';
    }

    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        const user = await login({ email: trimmedEmail, password });
        toast.success(`ברוכים השבים, ${user.full_name}`);
        navigate(getHomeRouteForRole(user.role), { replace: true });
      } else {
        const user = await register({
          full_name: fullName.trim(),
          email: trimmedEmail,
          password,
          campus_id: activeCampus?.id,
          campus: activeCampus?.name || DEFAULT_LAUNCH_CAMPUS_NAME,
          accepted_terms: acceptedTerms,
        });
        toast.success(`החשבון נוצר בהצלחה! ברוכים הבאים, ${user.full_name}`);
        navigate(getHomeRouteForRole(user.role), { replace: true });
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : mode === 'login'
            ? 'שגיאה בהתחברות לחשבון'
            : 'שגיאה ביצירת החשבון';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-[100dvh] bg-[#F8F6F3] lg:grid-cols-12">
      {/* Right Side (RTL start): Editorial Unified Form Panel */}
      <div className="flex flex-col justify-between lg:col-span-6 lg:px-14 lg:py-7 xl:px-20">
        {/* Compact Diagonal Branded Mobile Header (< lg) matching Desktop Showcase */}
        <div
          className="relative overflow-hidden bg-[var(--sp-dark)] px-5 pb-6 pt-5 text-white lg:hidden"
          style={{
            background: `linear-gradient(135deg, ${config.theme.dark_band_color} 0%, ${accentPrimary} 72%, ${accentSecondary} 100%)`,
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 -left-12 h-28 w-44 -rotate-12 rounded-3xl opacity-20"
            style={{ backgroundColor: config.theme.accent_color }}
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <Link to="/" aria-label="Student Power — חזרה לדף הבית">
              <BrandLogo size="sm" inverted />
            </Link>
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 text-xs font-extrabold text-white backdrop-blur-xs transition-colors hover:bg-white/20"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
              <span>דף הבית</span>
            </Link>
          </div>
          <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-black leading-snug text-white">
              {authCopy.showcase_title}
            </p>
            {mode === 'register' && activeCampus && (
              <span
                className="rounded-full px-3 py-0.5 text-[11px] font-black text-[#0F0F17]"
                style={{ backgroundColor: config.theme.accent_color }}
              >
                {activeCampus.name}
              </span>
            )}
          </div>
        </div>

        {/* Desktop Top Header (lg+) */}
        <header className="hidden items-center justify-between gap-2 lg:flex">
          <Link to="/" aria-label="Student Power — חזרה לדף הבית">
            <BrandLogo size="sm" />
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[#525266] transition-colors hover:text-[#0F0F17]"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            <span>חזרה לדף הבית</span>
          </Link>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto my-6 w-full max-w-md px-5 focus:outline-none sm:px-10 lg:my-8 lg:px-0"
        >
        <motion.div
          key={mode}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          {/* Unified Animated layoutId Pill Switcher */}
          <div
            role="tablist"
            aria-label="בחירת מצב התחברות או הרשמה"
            className="relative grid grid-cols-2 rounded-full border border-[#EAE6DF] bg-white p-1"
          >
            <button
              id="auth-tab-login"
              role="tab"
              aria-selected={mode === 'login'}
              type="button"
              onClick={() => switchMode('login')}
              className={`relative z-10 min-h-[44px] rounded-full py-2.5 text-sm font-extrabold transition-colors cursor-pointer ${
                mode === 'login' ? 'text-white' : 'text-[#525266] hover:text-[#0F0F17]'
              }`}
            >
              {mode === 'login' && (
                <motion.span
                  layoutId="auth-mode-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 -z-10 rounded-full bg-[#13111C]"
                />
              )}
              התחברות
            </button>
            <button
              id="auth-tab-register"
              role="tab"
              aria-selected={mode === 'register'}
              type="button"
              onClick={() => switchMode('register')}
              className={`relative z-10 min-h-[44px] rounded-full py-2.5 text-sm font-extrabold transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'text-white'
                  : 'text-[#525266] hover:text-[#0F0F17]'
              }`}
            >
              {mode === 'register' && (
                <motion.span
                  layoutId="auth-mode-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 -z-10 rounded-full"
                  style={{
                    background: `linear-gradient(135deg, ${accentPrimary} 0%, ${accentSecondary} 100%)`,
                  }}
                />
              )}
              הרשמה חדשה
            </button>
          </div>

          <div className="mt-7">
            <h1 className="text-2xl font-black tracking-tight text-[#0F0F17] sm:text-3xl">
              {mode === 'login'
                ? authCopy.login_headline
                : authCopy.register_headline}
            </h1>
            <p className="mt-1.5 text-sm text-[#525266]">
              {mode === 'login'
                ? authCopy.login_subtitle
                : authCopy.register_subtitle}
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {mode === 'register' && (
              <>
                {/* Single-Campus Branded Badge (or Picker if >1 active campus exists) */}
                {loadingCampuses ? (
                  <div className="h-12 animate-pulse rounded-2xl bg-white" />
                ) : showMultiCampusPicker ? (
                  <div>
                    <span className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[#0F0F17]">
                      <Building2 className="h-4 w-4 text-[#525266]" aria-hidden="true" />
                      <span>בחירת מוסד לימודים</span>
                    </span>
                    <div className="grid grid-cols-1 gap-2">
                      {campuses.map((campus) => {
                        const isSelected = campus.id === activeCampus?.id;
                        return (
                          <button
                            key={campus.id}
                            id={`campus-option-${campus.id}`}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setSelectedCampusId(campus.id)}
                            className={`flex min-h-[48px] items-center justify-between rounded-2xl border-2 px-4 py-3 text-right transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-white shadow-sm'
                                : 'border-[#EAE6DF] bg-white/80 hover:bg-white'
                            }`}
                            style={
                              isSelected
                                ? { borderColor: campus.primary_color }
                                : undefined
                            }
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className="h-3.5 w-3.5 shrink-0 rounded-full"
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
                                <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div
                    id="register-single-campus-badge"
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#DDD6FE] bg-[#EDE7FF]/70 px-4 py-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#13111C] text-[#C8FF00]">
                        <Building2 className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-[11px] font-bold text-[#5B2EE6]">
                          מוסד לימודים משויך
                        </p>
                        <p className="text-sm font-black text-[#0F0F17]">
                          {activeCampus?.name || DEFAULT_LAUNCH_CAMPUS_NAME}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#5B2EE6]">
                      פעיל
                    </span>
                  </div>
                )}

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
                    aria-invalid={Boolean(fieldErrors.fullName)}
                    aria-describedby={fieldErrors.fullName ? 'auth-fullname-err' : undefined}
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (fieldErrors.fullName) {
                        setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                      }
                    }}
                    placeholder="הזינו שם פרטי ומשפחה"
                    className={`sp-input ${fieldErrors.fullName ? 'border-[#EF4444]' : ''}`}
                  />
                  {fieldErrors.fullName && (
                    <p id="auth-fullname-err" role="alert" className="mt-1 text-xs font-semibold text-[#B91C1C]">
                      {fieldErrors.fullName}
                    </p>
                  )}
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
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'auth-email-err' : undefined}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                placeholder="name@mta.ac.il"
                className={`sp-input text-left ${fieldErrors.email ? 'border-[#EF4444]' : ''}`}
              />
              {fieldErrors.email ? (
                <p id="auth-email-err" role="alert" className="mt-1 text-xs font-semibold text-[#B91C1C]">
                  {fieldErrors.email}
                </p>
              ) : (
                mode === 'register' && (
                  <p className="mt-1 text-xs text-[#525266]">
                    מייל אקדמי (<span dir="ltr">.ac.il</span>) מזכה אוטומטית בתג
                    סטודנט מאומת.
                  </p>
                )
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
                  minLength={mode === 'register' ? 8 : 1}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={
                    fieldErrors.password
                      ? 'auth-password-err'
                      : mode === 'register'
                        ? 'auth-password-hint'
                        : undefined
                  }
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }
                  }}
                  placeholder={mode === 'register' ? 'לפחות 8 תווים (אות וספרה)' : '••••••••'}
                  className={`sp-input pl-12 ${fieldErrors.password ? 'border-[#EF4444]' : ''}`}
                />
                <button
                  id="toggle-password-visibility"
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'הסתר סיסמה' : 'הצג סיסמה'}
                  aria-pressed={showPassword}
                  className="absolute left-1.5 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-[#525266] transition-colors hover:bg-[#F8F6F3] hover:text-[#0F0F17] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {fieldErrors.password ? (
                <p id="auth-password-err" role="alert" className="mt-1 text-xs font-semibold text-[#B91C1C]">
                  {fieldErrors.password}
                </p>
              ) : (
                mode === 'register' && (
                  <p id="auth-password-hint" className="mt-1 text-xs text-[#525266]">
                    לפחות 8 תווים הכוללים אות אחת וספרה אחת לפחות.
                  </p>
                )
              )}
            </div>

            {mode === 'register' && (
              <div>
                <label className="flex items-start gap-2.5 rounded-2xl border border-[#EAE6DF] bg-white px-3.5 py-3 text-xs font-semibold leading-relaxed text-[#525266] cursor-pointer">
                  <input
                    id="auth-accept-terms"
                    type="checkbox"
                    required
                    checked={acceptedTerms}
                    aria-invalid={Boolean(fieldErrors.terms)}
                    aria-describedby={fieldErrors.terms ? 'auth-terms-err' : undefined}
                    onChange={(e) => {
                      setAcceptedTerms(e.target.checked);
                      if (fieldErrors.terms) {
                        setFieldErrors((prev) => ({ ...prev, terms: undefined }));
                      }
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#6C3DFF]"
                  />
                  <span>
                    אני מאשר/ת את{' '}
                    <Link
                      to="/terms"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-extrabold text-[#5B2EE6] underline hover:text-[#6C3DFF]"
                    >
                      תקנון השימוש
                    </Link>{' '}
                    ואת{' '}
                    <Link
                      to="/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-extrabold text-[#5B2EE6] underline hover:text-[#6C3DFF]"
                    >
                      מדיניות הפרטיות
                    </Link>{' '}
                    של Student Power.
                  </span>
                </label>
                {fieldErrors.terms && (
                  <p id="auth-terms-err" role="alert" className="mt-1 text-xs font-semibold text-[#B91C1C]">
                    {fieldErrors.terms}
                  </p>
                )}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-[#B91C1C]"
              >
                {error}
              </div>
            )}

            <button
              id="auth-submit-btn"
              type="submit"
              disabled={isSubmitting}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-5 py-3.5 text-sm font-extrabold text-white shadow-lg transition-all hover:brightness-105 disabled:opacity-60 cursor-pointer"
              style={{
                background:
                  mode === 'login'
                    ? '#13111C'
                    : `linear-gradient(135deg, ${accentPrimary} 0%, ${accentSecondary} 100%)`,
              }}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>{mode === 'login' ? 'מתחבר...' : 'יוצר חשבון...'}</span>
                </>
              ) : (
                <span>
                  {mode === 'login' ? 'כניסה לחשבון' : 'פתיחת חשבון וכניסה לקמפוס'}
                </span>
              )}
            </button>
          </form>
        </motion.div>
        </main>

        <footer className="flex flex-wrap items-center justify-center gap-4 px-5 py-6 text-xs font-medium text-[#525266] sp-safe-bottom lg:px-0 lg:py-0">
          <span>Student Power • פלטפורמת הסטודנטים בישראל</span>
          <Link to="/terms" className="hover:text-[#5B2EE6] hover:underline">
            תקנון
          </Link>
          <Link to="/privacy" className="hover:text-[#5B2EE6] hover:underline">
            פרטיות
          </Link>
          <Link to="/accessibility" className="hover:text-[#5B2EE6] hover:underline">
            הצהרת נגישות
          </Link>
        </footer>
      </div>

      {/* Left Side (RTL end): Editorial Deep Indigo-Ink + Diagonal Violet Ribbon Panel */}
      <div
        id="auth-showcase-panel"
        className="relative hidden flex-col justify-between overflow-hidden bg-[var(--sp-dark)] p-12 text-white lg:col-span-6 lg:flex"
        style={
          authCopy.showcase_image_url
            ? {
                backgroundImage: `linear-gradient(145deg, ${config.theme.dark_band_color}EB 0%, ${accentPrimary}CC 65%, ${config.theme.dark_band_color}F2 100%), url(${resolveMediaUrl(authCopy.showcase_image_url)})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : undefined
        }
      >
        {/* Diagonal Graphic Ribbon */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 -rotate-12 rounded-[4rem] opacity-85 transition-all duration-500"
          style={{
            background: `linear-gradient(135deg, ${accentPrimary} 0%, ${accentSecondary} 100%)`,
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-20 h-72 w-72 rotate-12 rounded-[3rem] border border-white/10"
          style={{ backgroundColor: `${config.theme.accent_color}1A` }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <BrandLogo inverted />
          <span
            className="rounded-full px-3.5 py-1 text-xs font-black text-[#0F0F17]"
            style={{ backgroundColor: config.theme.accent_color }}
          >
            {mode === 'register' && activeCampus
              ? activeCampus.name
              : 'קהילת הסטודנטים בישראל'}
          </span>
        </div>

        <div className="relative z-10 my-auto max-w-lg space-y-6">
          <div className="space-y-3">
            <p
              className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wider"
              style={{ color: config.theme.accent_color }}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>כוח הקנייה הקבוצתי של הסטודנטים</span>
            </p>
            <h2 className="text-4xl font-black leading-[1.1] tracking-tight">
              {authCopy.showcase_title}
            </h2>
            <p className="text-base leading-relaxed text-white/85">
              {authCopy.showcase_subtitle}
            </p>
          </div>

          <div className="divide-y divide-white/15 border-y border-white/15">
            <div className="flex items-start gap-3.5 py-4">
              <UserCheck
                className="mt-0.5 h-5 w-5 shrink-0"
                style={{ color: config.theme.accent_color }}
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-extrabold text-white">
                  קהילת סטודנטים מאומתת
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-white/75">
                  לוח הודעות רשמי של אגודת הסטודנטים, אירועי קמפוס והטבות שוטפות.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5 py-4">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 shrink-0"
                style={{ color: config.theme.accent_color }}
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-extrabold text-white">
                  הבעת עניין ללא התחייבות כספית
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-white/75">
                  מצטרפים לקמפיינים קבוצתיים בקליק בלי להזין אשראי ומחליטים רק מול
                  הצעה סופית.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs font-semibold text-white/70">
          Student Power • פלטפורמת הסטודנטים ואגודות הסטודנטים בישראל
        </p>
      </div>
    </div>
  );
}
