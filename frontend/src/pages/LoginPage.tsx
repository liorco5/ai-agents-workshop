import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2, LogIn, Sparkles } from 'lucide-react';
import { useAuth } from '../context/authContextStore';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { from?: string; message?: string } | null;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectTo = state?.from || '/dashboard';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בהתחברות לחשבון');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await login({ email: 'demo@mta.ac.il', password: 'Student123!' });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בכניסה לחשבון ההדגמה');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F213D] text-white">
            <LogIn className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[#0F213D]">
            התחברות לחשבון סטודנט
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            התחברו כדי להצטרף לקמפיינים ולעקוב אחר הבקשות שלכם
          </p>
        </div>

        {state?.message && (
          <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-sm text-blue-900">
            {state.message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              כתובת אימייל
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@mta.ac.il"
              className="sp-input text-left"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              סיסמה
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="sp-input"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <button
            id="login-submit-btn"
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#1E40AF] disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>מתחבר...</span>
              </>
            ) : (
              <span>התחברות</span>
            )}
          </button>
        </form>

        {/* Demo quick login */}
        <div className="mt-5 border-t border-slate-100 pt-5">
          <button
            id="demo-login-btn"
            type="button"
            disabled={isSubmitting}
            onClick={handleDemoLogin}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
          >
            <Sparkles className="h-4 w-4 text-blue-600" />
            <span>כניסה מהירה לחשבון הדגמה (demo@mta.ac.il)</span>
          </button>
        </div>

        <p className="mt-6 text-center text-sm text-slate-600">
          עדיין אין לך חשבון?{' '}
          <Link
            to="/register"
            state={{ from: redirectTo }}
            className="font-semibold text-blue-700 hover:underline"
          >
            הרשמה לסטודנטים
          </Link>
        </p>
      </div>
    </div>
  );
}
