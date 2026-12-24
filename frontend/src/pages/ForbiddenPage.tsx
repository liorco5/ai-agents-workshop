import { Link } from 'react-router-dom';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import { getHomeRouteForRole } from '../api/auth';
import { BrandLogo } from '../components/common/BrandLogo';
import { useAuth } from '../context/authContextStore';

export function ForbiddenPage() {
  const { student, isAuthenticated } = useAuth();
  const homeHref = isAuthenticated ? getHomeRouteForRole(student?.role) : '/';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F6F3] px-4 py-12 text-center">
      <BrandLogo />
      <div className="mt-8 w-full max-w-md rounded-3xl border border-[#EAE6DF] bg-white p-8 shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-[#EF4444]">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <p className="mt-4 text-xs font-extrabold tracking-wider text-[#EF4444]">
          שגיאה 403
        </p>
        <h1 className="mt-1 text-2xl font-black text-[#0F0F17]">
          אין לך הרשאה לצפות בעמוד זה
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          אזור זה מוגבל לתפקיד אחר במערכת. מטעמי אבטחה והפרדת הרשאות, ניתן לגשת
          רק לסביבת העבודה המשויכת לחשבון שלך.
        </p>
        <Link
          to={homeHref}
          className="sp-btn-primary mt-6 inline-flex items-center gap-2 px-6 py-3 text-sm"
        >
          <ArrowRight className="h-4 w-4" />
          <span>חזרה לאזור האישי שלי</span>
        </Link>
      </div>
    </div>
  );
}
