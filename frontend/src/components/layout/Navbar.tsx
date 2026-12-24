import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/authContextStore';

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
    `inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-blue-50 text-blue-800 font-semibold'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          id="nav-brand-link"
          to="/"
          className="flex items-center gap-2.5 text-[#0F213D]"
          onClick={() => setMobileOpen(false)}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F213D] text-white shadow-sm">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-base font-extrabold tracking-tight">
              Student Power
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              כוח הקנייה של הסטודנטים
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="ניווט ראשי">
          <NavLink id="nav-campaigns-link" to="/" end className={navLinkClass}>
            <Users className="h-4 w-4" />
            <span>קמפיינים פעילים</span>
          </NavLink>
          <NavLink id="nav-submit-link" to="/submit" className={navLinkClass}>
            <PlusCircle className="h-4 w-4" />
            <span>הגשת בקשת ביקוש</span>
          </NavLink>
          {isAuthenticated && (
            <NavLink id="nav-dashboard-link" to="/dashboard" className={navLinkClass}>
              <LayoutDashboard className="h-4 w-4" />
              <span>האזור האישי שלי</span>
            </NavLink>
          )}
        </nav>

        {/* Desktop auth area */}
        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated && student ? (
            <>
              <Link
                id="nav-profile-pill"
                to="/dashboard"
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm transition-colors hover:bg-slate-100"
              >
                <span className="font-semibold text-slate-800">
                  {student.full_name}
                </span>
                {student.is_verified && (
                  <span title="מייל אקדמי מאומת" className="text-emerald-600">
                    <BadgeCheck className="h-4 w-4" />
                  </span>
                )}
              </Link>
              <button
                id="nav-logout-btn"
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700 cursor-pointer"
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
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
              >
                התחברות
              </Link>
              <Link
                id="nav-register-link"
                to="/register"
                className="rounded-xl bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1E40AF]"
              >
                הרשמה לסטודנטים
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          id="nav-mobile-toggle"
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'סגור תפריט' : 'פתח תפריט'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 md:hidden cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 md:hidden">
          <div className="flex flex-col gap-1.5">
            <NavLink
              to="/"
              end
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              <Users className="h-4 w-4" />
              <span>קמפיינים פעילים</span>
            </NavLink>
            <NavLink
              to="/submit"
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              <PlusCircle className="h-4 w-4" />
              <span>הגשת בקשת ביקוש</span>
            </NavLink>
            {isAuthenticated && (
              <NavLink
                to="/dashboard"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>האזור האישי שלי</span>
              </NavLink>
            )}
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4">
            {isAuthenticated && student ? (
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-semibold text-slate-900">
                    {student.full_name}
                  </span>
                  {student.is_verified && (
                    <BadgeCheck className="h-4 w-4 text-emerald-600" />
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5 text-sm font-medium text-red-700 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>התנתקות</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-center text-sm font-semibold text-slate-700"
                >
                  התחברות
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-center text-sm font-semibold text-white"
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
