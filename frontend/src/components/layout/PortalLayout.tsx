import { useId, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BadgeCheck, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/authContextStore';
import { useFocusTrap } from '../../hooks/useFocusTrap';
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
  topBanner?: ReactNode;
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
  topBanner,
  sidebarTheme = 'light',
  children,
}: PortalLayoutProps) {
  const { student, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileDrawerRef = useFocusTrap<HTMLDivElement>(mobileOpen, () =>
    setMobileOpen(false),
  );
  const navLayoutScope = useId();

  const isExecutive = sidebarTheme === 'executive';

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const renderSidebar = (scopeSuffix: string) => (
    <div
      className={`flex h-full flex-col justify-between overflow-y-auto px-4 py-5 sp-safe-bottom ${
        isExecutive
          ? 'bg-[#13111C] text-white'
          : 'bg-[#F8F6F3] text-[#0F0F17]'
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
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full p-2 lg:hidden cursor-pointer ${
              isExecutive
                ? 'text-white/80 hover:bg-white/10'
                : 'text-[#525266] hover:bg-white'
            }`}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Workspace Navigation with Framer Motion layoutId active indicator */}
        <nav className="mt-5 space-y-1" aria-label={workspaceLabel}>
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
                className={`relative flex min-h-[44px] w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-bold transition-colors cursor-pointer ${
                  isExecutive
                    ? active
                      ? 'text-white'
                      : 'text-white/75 hover:bg-white/6 hover:text-white'
                    : active
                      ? 'text-[#0F0F17]'
                      : 'text-[#525266] hover:bg-white/70 hover:text-[#0F0F17]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={`nav-pill-${navLayoutScope}-${scopeSuffix}`}
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className={`absolute inset-0 rounded-2xl ${
                      isExecutive
                        ? 'bg-[#6C3DFF] shadow-sm'
                        : 'border border-[#EAE6DF] bg-white shadow-xs'
                    }`}
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2.5">
                  <span
                    className={
                      active
                        ? isExecutive
                          ? 'text-[#C8FF00]'
                          : 'text-[#6C3DFF]'
                        : ''
                    }
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge !== 0 && (
                  <span
                    className={`relative z-10 rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                      isExecutive
                        ? active
                          ? 'bg-[#C8FF00] text-[#0F0F17]'
                          : 'bg-white/12 text-white/85'
                        : active
                          ? 'bg-[#EDE7FF] text-[#5B2EE6]'
                          : 'bg-[#EAE6DF]/70 text-[#525266]'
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
      <div className="mt-6 space-y-3 border-t border-[#EAE6DF]/80 pt-4">
        {/* Account-bound management link (rendered ONLY when role permits; NEVER for regular students) */}
        {managementSwitch && (
          <Link
            id="sidebar-management-switch"
            to={managementSwitch.to}
            onClick={() => setMobileOpen(false)}
            className={`flex min-h-[44px] items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs font-extrabold transition-all ${
              isExecutive
                ? 'border-white/15 bg-white/8 text-white hover:bg-white/15'
                : 'border-[#13111C]/15 bg-[#13111C] text-white hover:bg-[#221D33]'
            }`}
          >
            <span className="shrink-0 text-[#C8FF00]">{managementSwitch.icon}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate">{managementSwitch.label}</span>
              {managementSwitch.description && (
                <span className="block truncate text-[11px] font-medium text-white/75">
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
                : 'border-[#EAE6DF] bg-white'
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
                      isExecutive ? 'text-[#C8FF00]' : 'text-[#6C3DFF]'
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
                    ? 'bg-[#C8FF00]/20 text-[#C8FF00]'
                    : 'bg-[#EDE7FF] text-[#5B2EE6]'
                }`}
              >
                {roleLabel}
              </span>
              <button
                id="sidebar-logout-btn"
                type="button"
                onClick={handleLogout}
                className={`inline-flex min-h-[40px] items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  isExecutive
                    ? 'text-white/80 hover:bg-red-500/20 hover:text-red-300'
                    : 'text-[#525266] hover:bg-red-50 hover:text-[#DC2626]'
                }`}
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>התנתקות</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[100dvh] flex-col overflow-x-clip bg-[#F8F6F3] text-[#0F0F17]">
      {topBanner}

      <div className="flex min-w-0 flex-1">
        {/* Desktop Sticky RTL Sidebar */}
        <aside
          className={`sticky top-0 hidden h-[100dvh] w-72 shrink-0 border-l lg:block ${
            isExecutive
              ? 'border-white/10 bg-[#13111C]'
              : 'border-[#EAE6DF] bg-[#F8F6F3]'
          }`}
        >
          {renderSidebar('desktop')}
        </aside>

        {/* Mobile Collapsible RTL Drawer with AnimatePresence */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-50 flex bg-[#13111C]/60 backdrop-blur-xs lg:hidden"
              onClick={() => setMobileOpen(false)}
            >
              <motion.div
                ref={mobileDrawerRef}
                role="dialog"
                aria-modal="true"
                aria-label="תפריט ניווט ראשי"
                tabIndex={-1}
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', stiffness: 360, damping: 36 }}
                className="h-[100dvh] w-72 max-w-[85vw] shadow-2xl outline-none"
                onClick={(e) => e.stopPropagation()}
              >
                {renderSidebar('mobile')}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-[#EAE6DF] bg-[#F8F6F3]/95 backdrop-blur-md">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-2.5 px-3 py-3 sm:gap-3 sm:px-6 lg:px-8">
              <button
                id="portal-mobile-menu-btn"
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="פתח תפריט צד"
                aria-expanded={mobileOpen}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#EAE6DF] bg-white text-[#0F0F17] lg:hidden cursor-pointer"
              >
                <Menu aria-hidden="true" className="h-5 w-5" />
              </button>
              <div className="min-w-0 flex-1">{topBarContent}</div>
            </div>
          </header>

          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-6xl flex-1 px-3.5 py-5 outline-none sm:px-6 sm:py-8 lg:px-8"
          >
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
