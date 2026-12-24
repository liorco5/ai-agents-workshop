import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Users,
  X,
} from 'lucide-react';
import { getHomeRouteForRole } from '../../api/auth';
import { useAuth } from '../../context/authContextStore';
import { BrandLogo } from '../common/BrandLogo';

export function Navbar() {
  const { student, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-bold transition-colors ${
      isActive
        ? 'bg-[#EDE7FF] text-[#6C3DFF]'
        : 'text-slate-600 hover:bg-[#F8F6F3] hover:text-[#0F0F17]'
    }`;

  const portalHref = getHomeRouteForRole(student?.role);

  return (
    <header className="sticky top-0 z-40 border-b border-[#EAE6DF] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          id="nav-brand-link"
          to="/"
          onClick={() => setMobileOpen(false)}
        >
          <BrandLogo subtitle="כוח הקנייה של הסטודנטים" size="sm" />
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="ניווט ראשי">
          {isAuthenticated && (
            <NavLink id="nav-portal-link" to={portalHref} className={navLinkClass}>
              <LayoutDashboard className="h-4 w-4" />
              <span>הפורטל שלי</span>
            </NavLink>
          )}
          <NavLink id="nav-campaigns-link" to="/campaigns" className={navLinkClass}>
            <Users className="h-4 w-4" />
            <span>רכישות קבוצתיות</span>
          </NavLink>
          <NavLink id="nav-submit-link" to="/submit" className={navLinkClass}>
            <PlusCircle className="h-4 w-4" />
            <span>הגשת בקשת ביקוש</span>
          </NavLink>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated && student ? (
            <>
              <Link
                id="nav-profile-pill"
                to={portalHref}
                className="flex items-center gap-2 rounded-xl border border-[#EAE6DF] bg-[#F8F6F3] px-3 py-1.5 text-sm transition-colors hover:border-[#DDD6FE] hover:bg-[#EDE7FF]"
              >
                <span className="font-bold text-[#0F0F17]">{student.full_name}</span>
                {student.is_verified && (
                  <BadgeCheck className="h-4 w-4 text-[#6C3DFF]" />
                )}
              </Link>
              <button
                id="nav-logout-btn"
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>התנתקות</span>
              </button>
            </>
          ) : (
            <>
              <Link
                id="nav-login-link"
                to="/login"
                className="sp-btn-secondary px-4 py-2 text-sm"
              >
                התחברות
              </Link>
              <Link
                id="nav-register-link"
                to="/register"
                className="sp-btn-primary px-4 py-2 text-sm"
              >
                הצטרפות חינם
              </Link>
            </>
          )}
        </div>

        <button
          id="nav-mobile-toggle"
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'סגור תפריט' : 'פתח תפריט'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#EAE6DF] text-[#0F0F17] hover:bg-[#F8F6F3] md:hidden cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#EAE6DF] bg-white px-4 pb-5 pt-3 md:hidden">
          <div className="flex flex-col gap-1.5">
            {isAuthenticated && (
              <NavLink
                to={portalHref}
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>הפורטל שלי</span>
              </NavLink>
            )}
            <NavLink
              to="/campaigns"
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              <Users className="h-4 w-4" />
              <span>רכישות קבוצתיות</span>
            </NavLink>
            <NavLink
              to="/submit"
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              <PlusCircle className="h-4 w-4" />
              <span>הגשת בקשת ביקוש</span>
            </NavLink>
          </div>
          <div className="mt-4 border-t border-[#EAE6DF] pt-4">
            {isAuthenticated && student ? (
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-700 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>התנתקות ({student.full_name})</span>
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="sp-btn-secondary py-2.5 text-center text-sm"
                >
                  התחברות
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="sp-btn-primary py-2.5 text-center text-sm"
                >
                  הרשמה
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
