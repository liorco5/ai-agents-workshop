import { Link } from 'react-router-dom';
import { ArrowRight, Compass } from 'lucide-react';
import { getHomeRouteForRole } from '../api/auth';
import { BrandLogo } from '../components/common/BrandLogo';
import { useAuth } from '../context/authContextStore';

export function NotFoundPage() {
  const { student, isAuthenticated } = useAuth();
  const homeHref = isAuthenticated ? getHomeRouteForRole(student?.role) : '/';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F6F3] px-4 py-12 text-center">
      <BrandLogo />
      <div className="mt-8 w-full max-w-md rounded-3xl border border-[#EAE6DF] bg-white p-8 shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EDE7FF] text-[#6C3DFF]">
          <Compass className="h-7 w-7" />
        </div>
        <p className="mt-4 text-xs font-extrabold tracking-wider text-[#6C3DFF]">
          שגיאה 404
        </p>
        <h1 className="mt-1 text-2xl font-black text-[#0F0F17]">
          העמוד שחיפשת לא נמצא
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          ייתכן שהקישור השתנה או הוסר. ניתן לחזור למסך הראשי ולהמשיך משם.
        </p>
        <Link
          to={homeHref}
          className="sp-btn-primary mt-6 inline-flex items-center gap-2 px-6 py-3 text-sm"
        >
          <ArrowRight className="h-4 w-4" />
          <span>חזרה לדף הראשי</span>
        </Link>
      </div>
    </div>
  );
}
