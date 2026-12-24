import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2, UserPlus } from 'lucide-react';
import { CAMPUS_SUGGESTIONS, DEFAULT_CAMPUS } from '../constants/categories';
import { useAuth } from '../context/authContextStore';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { from?: string } | null;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [campus, setCampus] = useState(DEFAULT_CAMPUS);
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectTo = state?.from || '/dashboard';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError('הסיסמה חייבת להכיל לפחות 6 תווים');
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim(),
        campus: campus.trim() || DEFAULT_CAMPUS,
        password,
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה ביצירת החשבון');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#1D4ED8] text-white">
            <UserPlus className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[#0F213D]">
            הרשמה ל-Student Power
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            הצטרפו בחינם והשפיעו על הקמפיינים הקבוצתיים בקמפוס שלכם
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="register-fullname"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              שם מלא
            </label>
            <input
              id="register-fullname"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="לדוגמה: דניאל לוי"
              className="sp-input"
            />
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              כתובת אימייל
            </label>
            <input
              id="register-email"
              type="email"
              required
              autoComplete="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@mta.ac.il"
              className="sp-input text-left"
            />
            <p className="mt-1 text-xs text-slate-500">
              הרשמה עם מייל אקדמי (<span dir="ltr">.ac.il</span>) מזכה בסימון
              סטודנט מאומת אוטומטית.
            </p>
          </div>

          <div>
            <label
              htmlFor="register-campus"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              מוסד לימודים / קמפוס
            </label>
            <input
              id="register-campus"
              type="text"
              list="campus-options"
              required
              minLength={2}
              maxLength={150}
              value={campus}
              onChange={(e) => setCampus(e.target.value)}
              className="sp-input"
            />
            <datalist id="campus-options">
              {CAMPUS_SUGGESTIONS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              סיסמה
            </label>
            <input
              id="register-password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="לפחות 6 תווים"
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
            id="register-submit-btn"
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#1E40AF] disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>יוצר חשבון...</span>
              </>
            ) : (
              <span>יצירת חשבון סטודנט</span>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          כבר יש לך חשבון?{' '}
          <Link
            to="/login"
            state={{ from: redirectTo }}
            className="font-semibold text-blue-700 hover:underline"
          >
            התחברות
          </Link>
        </p>
      </div>
    </div>
  );
}
