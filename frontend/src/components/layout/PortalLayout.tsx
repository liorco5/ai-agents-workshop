import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BadgeCheck, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/authContextStore';
import { BrandLogo } from '../common/BrandLogo';

export interface SidebarNavItem {
  id: string;
  label: string;
  badge?: number | string;
  icon: ReactNode;
}

interface PortalLayoutProps {
  workspaceLabel: string;
  roleLabel: string;
  navItems: SidebarNavItem[];
  activeNavId: string;
  onSelectNav: (id: string) => void;
  topBarContent?: ReactNode;
  sidebarTheme?: 'light' | 'executive';
  children: ReactNode;
}

export function PortalLayout({
  workspaceLabel,
  roleLabel,
  navItems,
  activeNavId,
  onSelectNav,
  topBarContent,
  sidebarTheme = 'light',
  children,
}: PortalLayoutProps) {
  const { student, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isExecutive = sidebarTheme === 'executive';

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const sidebarContent = (
    <div
      className={`flex h-full flex-col justify-between px-4 py-5 ${
        isExecutive
          ? 'bg-[#0F0F17] text-white'
          : 'bg-white text-[#0F0F17]'
      }`}
    >
      <div>
        <div
          className={`flex items-center justify-between border-b px-2 pb-5 ${
            isExecutive ? 'border-white/10' : 'border-[#EAE6DF]'
          }`}
        >
          <Link to="/" onClick={() => setMobileOpen(false)}>
            <BrandLogo
              subtitle={workspaceLabel}
              size="sm"
              inverted={isExecutive}
            />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="סגור תפריט"
            className={`rounded-xl p-1.5 lg:hidden cursor-pointer ${
              isExecutive
                ? 'text-white/70 hover:bg-white/10'
                : 'text-slate-500 hover:bg-[#F8F6F3]'
            }`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Strictly Isolated Role Navigation (NO cross-role switcher) */}
        <nav className="mt-5 space-y-1.5" aria-label={workspaceLabel}>
          {navItems.map((item) => {
            const active = item.id === activeNavId;
            return (
              <button
                key={item.id}
                id={`sidebar-item-${item.id}`}
                type="button"
                onClick={() => {
                  onSelectNav(item.id);
                  setMobileOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-bold transition-all cursor-pointer ${
                  isExecutive
                    ? active
                      ? 'bg-[#6C3DFF] text-white shadow-sm'
                      : 'text-white/75 hover:bg-white/8 hover:text-white'
                    : active
                      ? 'bg-[#EDE7FF] text-[#6C3DFF] shadow-xs'
                      : 'text-slate-600 hover:bg-[#F8F6F3] hover:text-[#0F0F17]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge !== 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                      isExecutive
                        ? active
                          ? 'bg-white/20 text-white'
                          : 'bg-white/10 text-white/80'
                        : active
                          ? 'bg-[#6C3DFF] text-white'
                          : 'bg-[#F8F6F3] text-slate-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Authenticated User Card */}
      {student && (
        <div
          className={`mt-6 rounded-2xl border p-3.5 ${
            isExecutive
              ? 'border-white/10 bg-white/5'
              : 'border-[#EAE6DF] bg-[#F8F6F3]'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p
                className={`truncate text-sm font-extrabold ${
                  isExecutive ? 'text-white' : 'text-[#0F0F17]'
                }`}
              >
                {student.full_name}
              </p>
              {student.is_verified && (
                <BadgeCheck
                  className={`h-4 w-4 shrink-0 ${
                    isExecutive ? 'text-[#A855F7]' : 'text-[#6C3DFF]'
                  }`}
                />
              )}
            </div>
            <p
              className={`truncate text-xs ${
                isExecutive ? 'text-white/60' : 'text-slate-500'
              }`}
            >
              {student.campus}
            </p>
          </div>

          <div
            className={`mt-3 flex items-center justify-between gap-2 border-t pt-2.5 ${
              isExecutive ? 'border-white/10' : 'border-[#EAE6DF]'
            }`}
          >
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                isExecutive
                  ? 'bg-[#6C3DFF]/25 text-[#EDE7FF]'
                  : 'bg-[#EDE7FF] text-[#6C3DFF]'
              }`}
            >
              {roleLabel}
            </span>
            <button
              id="sidebar-logout-btn"
              type="button"
              onClick={handleLogout}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold transition-colors cursor-pointer ${
                isExecutive
                  ? 'text-white/70 hover:bg-red-500/20 hover:text-red-300'
                  : 'text-slate-500 hover:bg-red-50 hover:text-[#EF4444]'
              }`}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>התנתקות</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F6F3] text-[#0F0F17]">
      {/* Desktop Sticky RTL Sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen w-72 shrink-0 border-l lg:block ${
          isExecutive
            ? 'border-white/10 bg-[#0F0F17]'
            : 'border-[#EAE6DF] bg-white'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Collapsible RTL Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-[#0F0F17]/55 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="h-full w-72 max-w-[85vw] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[#EAE6DF] bg-[#F8F6F3]/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            <button
              id="portal-mobile-menu-btn"
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="פתח תפריט צד"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#EAE6DF] bg-white text-[#0F0F17] lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex-1">{topBarContent}</div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
