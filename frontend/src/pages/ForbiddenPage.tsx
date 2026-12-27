import { Link } from 'react-router-dom';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import { getHomeRouteForRole } from '../api/auth';
import { BrandLogo } from '../components/common/BrandLogo';
import { useAuth } from '../context/authContextStore';

export function ForbiddenPage() {
  const { student, isAuthenticated } = useAuth();
  const homeHref = isAuthenticated ? getHomeRouteForRole(student?.role) : '/';

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#F8F6F3] px-5 py-8 text-[#0F0F17] sm:px-10">
      <header className="mx-auto w-full max-w-3xl">
        <Link to="/" aria-label="Student Power — חזרה לדף הבית">
          <BrandLogo size="sm" />
        </Link>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto my-auto w-full max-w-3xl border-y border-[#EAE6DF] py-12 focus:outline-none"
      >
        <div className="flex flex-col items-start gap-5">
          <span className="inline-flex items-center gap-2 rounded-full bg-red-50 px-3.5 py-1 text-xs font-extrabold text-[#B91C1C]">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <span>שגיאה 403 • גישה מוגבלת</span>
          </span>
          <h1 className="sp-display-section text-[#0F0F17]">
            אין לך הרשאה לצפות בעמוד זה.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-[#525266]">
            אזור זה שמור לתפקיד אחר במערכת. מטעמי אבטחה והפרדת הרשאות, ניתן
            לגשת רק לסביבת העבודה המשויכת לחשבון שלך.
          </p>
          <Link
            to={homeHref}
            className="sp-btn-dark mt-2 inline-flex items-center gap-2 px-6 py-3 text-sm"
          >
            <ArrowRight className="h-4 w-4 text-[#C8FF00]" aria-hidden="true" />
            <span>חזרה לאזור האישי שלי</span>
          </Link>
        </div>
      </main>

      <footer className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-3 text-xs font-medium text-[#525266]">
        <span>Student Power • המכללה האקדמית תל אביב-יפו</span>
        <Link to="/accessibility" className="hover:text-[#5B2EE6] hover:underline">
          הצהרת נגישות
        </Link>
      </footer>
    </div>
  );
}
