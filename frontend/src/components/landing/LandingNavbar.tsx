import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, LayoutDashboard, Menu, Sparkles, X } from 'lucide-react';
import { useAuth } from '../../context/authContextStore';

const ANCHOR_LINKS = [
  { href: '#how-it-works', label: 'איך זה עובד' },
  { href: '#ai-arena', label: 'זירת הסוכנים' },
  { href: '#live-campaigns', label: 'קמפיינים' },
  { href: '#faq', label: 'שאלות נפוצות' },
];

export function LandingNavbar() {
  const { isAuthenticated, student } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const updateProgress = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      setScrollProgress(ratio * 100);
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, []);

  return (
    <>
      {/* Top Scroll Progress Bar */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-50 h-1 bg-[#111111]/10"
      >
        <div
          className="h-full bg-[#2563EB] transition-[width] duration-75 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      <header className="sticky top-0 z-40 border-b-2 border-[#111111] bg-[#FBF9F5]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[74px] max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Editorial Brand Mark */}
          <Link
            id="landing-brand-link"
            to="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 text-[#111111]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111111] bg-[#111111] text-[#C8FF00] shadow-[2px_2px_0_#C8FF00]">
              <Sparkles className="h-5 w-5" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-display text-lg font-black tracking-tight">
                Student Power
              </span>
              <span className="mt-1 text-[11px] font-semibold text-[#111111]/65">
                כוח קנייה קבוצתי לסטודנטים
              </span>
            </span>
          </Link>

          {/* Desktop Anchor Links */}
          <nav
            className="hidden items-center gap-1 lg:flex"
            aria-label="ניווט דף הבית"
          >
            {ANCHOR_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-full px-4 py-2 text-sm font-semibold text-[#111111]/80 transition-colors hover:bg-[#111111]/6 hover:text-[#111111]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Desktop Auth CTAs */}
          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated && student ? (
              <>
                <Link
                  id="landing-dashboard-btn"
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#111111] bg-white px-4 py-2 text-sm font-bold text-[#111111] transition-colors hover:bg-[#F3EFE6]"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>{student.full_name}</span>
                </Link>
                <Link
                  id="landing-feed-cta"
                  to="/campaigns"
                  className="ed-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-extrabold"
                >
                  <span>לפיד הקמפיינים</span>
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </>
            ) : (
              <>
                <Link
                  id="landing-login-btn"
                  to="/login"
                  className="ed-btn-outline rounded-full px-5 py-2 text-sm font-bold"
                >
                  כניסה
                </Link>
                <Link
                  id="landing-register-btn"
                  to="/register"
                  className="ed-btn-primary rounded-full px-5 py-2 text-sm font-extrabold"
                >
                  הצטרפו חינם
                </Link>
              </>
            )}
          </div>

          {/* Mobile Drawer Trigger */}
          <button
            id="landing-mobile-toggle"
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'סגור תפריט' : 'פתח תפריט'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111111] bg-white text-[#111111] md:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="border-t-2 border-[#111111] bg-[#FBF9F5] px-4 pb-5 pt-3 md:hidden">
            <div className="flex flex-col gap-1">
              {ANCHOR_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3.5 py-2.5 text-sm font-bold text-[#111111] hover:bg-[#F3EFE6]"
                >
                  {item.label}
                </a>
              ))}
            </div>

            <div className="mt-4 border-t border-[#111111]/15 pt-4">
              {isAuthenticated && student ? (
                <div className="grid grid-cols-1 gap-2.5">
                  <Link
                    to="/campaigns"
                    onClick={() => setMobileOpen(false)}
                    className="ed-btn-primary rounded-full px-5 py-2.5 text-center text-sm font-extrabold"
                  >
                    לפיד הקמפיינים
                  </Link>
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="ed-btn-outline rounded-full px-5 py-2.5 text-center text-sm font-bold"
                  >
                    האזור האישי ({student.full_name})
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="ed-btn-outline rounded-full px-4 py-2.5 text-center text-sm font-bold"
                  >
                    כניסה
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="ed-btn-primary rounded-full px-4 py-2.5 text-center text-sm font-extrabold"
                  >
                    הצטרפו חינם
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
