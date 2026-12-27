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

export interface ManagementSwitchLink {
  label: string;
  description?: string;
  to: string;
  icon: ReactNode;
}

interface PortalLayoutProps {
  workspaceLabel: string;
  roleLabel: string;
  navItems: SidebarNavItem[];
  activeNavId: string;
  onSelectNav: (id: string) => void;
  managementSwitch?: ManagementSwitchLink;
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
  managementSwitch,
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
      className={`flex h-full flex-col justify-between overflow-y-auto px-4 py-5 ${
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
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl p-2 lg:hidden cursor-pointer ${
              isExecutive
                ? 'text-white/80 hover:bg-white/10'
                : 'text-[#525266] hover:bg-[#F8F6F3]'
            }`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Workspace Navigation */}
        <nav className="mt-5 space-y-1.5" aria-label={workspaceLabel}>
          {navItems.map((item) => {
            const active = item.id === activeNavId;
            return (
              <button
                key={item.id}
                id={`sidebar-item-${item.id}`}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  onSelectNav(item.id);
                  setMobileOpen(false);
                }}
                className={`flex min-h-[44px] w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-bold transition-all cursor-pointer ${
                  isExecutive
                    ? active
                      ? 'bg-[#6C3DFF] text-white shadow-sm'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                    : active
                      ? 'bg-[#EDE7FF] text-[#5B2EE6] shadow-xs'
                      : 'text-[#525266] hover:bg-[#F8F6F3] hover:text-[#0F0F17]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge !== 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                      isExecutive
                        ? active
                          ? 'bg-white/20 text-white'
                          : 'bg-white/12 text-white/85'
                        : active
                          ? 'bg-[#6C3DFF] text-white'
                          : 'bg-[#F8F6F3] text-[#0F0F17]'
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

      {/* Bottom Authenticated Account Block */}
      <div className="mt-6 space-y-3">
        {/* Account-bound management link (rendered ONLY when role permits; NEVER for regular students) */}
        {managementSwitch && (
          <Link
            id="sidebar-management-switch"
            to={managementSwitch.to}
            onClick={() => setMobileOpen(false)}
            className={`flex min-h-[44px] items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs font-extrabold transition-all ${
              isExecutive
                ? 'border-white/15 bg-white/8 text-white hover:bg-white/15'
                : 'border-[#DDD6FE] bg-[#EDE7FF]/70 text-[#5B2EE6] hover:bg-[#EDE7FF]'
            }`}
          >
            <span className="shrink-0">{managementSwitch.icon}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate">{managementSwitch.label}</span>
              {managementSwitch.description && (
                <span
                  className={`block truncate text-[11px] font-medium ${
                    isExecutive ? 'text-white/70' : 'text-[#525266]'
                  }`}
                >
                  {managementSwitch.description}
                </span>
              )}
            </span>
          </Link>
        )}

        {student && (
          <div
            className={`rounded-2xl border p-3.5 ${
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
                    aria-label="חשבון מאומת"
                    className={`h-4 w-4 shrink-0 ${
                      isExecutive ? 'text-[#A855F7]' : 'text-[#6C3DFF]'
                    }`}
                  />
                )}
              </div>
              <p
                className={`truncate text-xs ${
                  isExecutive ? 'text-white/70' : 'text-[#525266]'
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
                    ? 'bg-[#6C3DFF]/30 text-[#EDE7FF]'
                    : 'bg-[#EDE7FF] text-[#5B2EE6]'
                }`}
              >
                {roleLabel}
              </span>
              <button
                id="sidebar-logout-btn"
                type="button"
                onClick={handleLogout}
                className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  isExecutive
                    ? 'text-white/80 hover:bg-red-500/20 hover:text-red-300'
                    : 'text-[#525266] hover:bg-red-50 hover:text-[#DC2626]'
                }`}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>התנתקות</span>
              </button>
            </div>
          </div>
        )}
      </div>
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
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#EAE6DF] bg-white text-[#0F0F17] lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex-1">{topBarContent}</div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
