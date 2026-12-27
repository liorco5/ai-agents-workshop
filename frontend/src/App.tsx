import { Suspense, lazy, useEffect, useState } from 'react';
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { subscribeServerWaking, subscribeUnauthorized } from './api/client';
import { AccessibilityToolbar } from './components/a11y/AccessibilityToolbar';
import { SkipLink } from './components/a11y/SkipLink';
import { RoleGuard } from './components/routing/RoleGuard';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { useAccessibility } from './context/accessibilityStore';
import { AuthProvider } from './context/AuthContext';
import { SiteConfigProvider } from './context/SiteConfigContext';
import { ToastProvider } from './context/ToastContext';
import { useToast } from './context/toastStore';
import { ForbiddenPage } from './pages/ForbiddenPage';
import { LandingPage } from './pages/LandingPage';
import { NotFoundPage } from './pages/NotFoundPage';

const AuthPage = lazy(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })),
);
const TermsPage = lazy(() =>
  import('./pages/TermsPage').then((m) => ({ default: m.TermsPage })),
);
const PrivacyPage = lazy(() =>
  import('./pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })),
);
const AccessibilityPage = lazy(() =>
  import('./pages/AccessibilityPage').then((m) => ({
    default: m.AccessibilityPage,
  })),
);
const StudentPortalPage = lazy(() =>
  import('./pages/StudentPortalPage').then((m) => ({
    default: m.StudentPortalPage,
  })),
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  })),
);
const UnionCmsPage = lazy(() =>
  import('./pages/UnionCmsPage').then((m) => ({ default: m.UnionCmsPage })),
);

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen items-center justify-center bg-[var(--sp-canvas)] text-[#0F0F17]"
    >
      <div className="inline-flex items-center gap-2.5 rounded-full border border-[#EAE6DF] bg-white px-5 py-3 text-sm font-extrabold text-[var(--sp-primary)] shadow-sm">
        <Loader2
          aria-hidden="true"
          className="h-4 w-4 animate-spin text-[var(--sp-primary)]"
        />
        <span>טוען סביבת עבודה...</span>
      </div>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function ServerWakeBanner() {
  const [isWaking, setIsWaking] = useState(false);

  useEffect(() => {
    return subscribeServerWaking(setIsWaking);
  }, []);

  if (!isWaking) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 bottom-4 z-[110] mx-auto flex max-w-md items-center justify-center gap-2.5 rounded-full border border-white/15 bg-[var(--sp-dark)]/95 px-5 py-3 text-sm font-extrabold text-white shadow-2xl backdrop-blur-md"
    >
      <Loader2
        aria-hidden="true"
        className="h-4 w-4 shrink-0 animate-spin text-[var(--sp-accent)]"
      />
      <span>השרת מתעורר, עוד רגע אנחנו בפנים...</span>
    </div>
  );
}

function SessionExpiryListener() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  useEffect(() => {
    return subscribeUnauthorized(() => {
      toast.info('פג תוקף החיבור, אנא התחבר/י מחדש');
      if (location.pathname !== '/login' && location.pathname !== '/register') {
        navigate('/login', { replace: true });
      }
    });
  }, [navigate, location.pathname, toast]);

  return null;
}

function AppShell() {
  const { prefs } = useAccessibility();

  return (
    <MotionConfig reducedMotion={prefs.reducedMotion ? 'always' : 'user'}>
      <SiteConfigProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <SkipLink />
              <ScrollToTop />
              <SessionExpiryListener />
              <ServerWakeBanner />
              <Suspense fallback={<RouteLoadingFallback />}>
                <Routes>
                  {/* 1. Public Area, Legal & Accessibility Compliance Pages */}
                  <Route path="/" element={<LandingPage />} />
                  <Route
                    path="/login"
                    element={<AuthPage initialMode="login" />}
                  />
                  <Route
                    path="/register"
                    element={<AuthPage initialMode="register" />}
                  />
                  <Route path="/terms" element={<TermsPage />} />
                  <Route path="/privacy" element={<PrivacyPage />} />
                  <Route path="/accessibility" element={<AccessibilityPage />} />

                  {/* 2. Authenticated Campus Portal */}
                  <Route
                    path="/portal"
                    element={
                      <RoleGuard
                        allowedRoles={[
                          'student',
                          'union_manager',
                          'super_admin',
                        ]}
                      >
                        <StudentPortalPage />
                      </RoleGuard>
                    }
                  />
                  <Route
                    path="/portal/:section"
                    element={
                      <RoleGuard
                        allowedRoles={[
                          'student',
                          'union_manager',
                          'super_admin',
                        ]}
                      >
                        <StudentPortalPage />
                      </RoleGuard>
                    }
                  />

                  {/* 3. Union Manager Workspace — union_manager (own campus) & super_admin (any campus) */}
                  <Route
                    path="/union"
                    element={
                      <RoleGuard allowedRoles={['union_manager', 'super_admin']}>
                        <UnionCmsPage />
                      </RoleGuard>
                    }
                  />
                  <Route
                    path="/union/:section"
                    element={
                      <RoleGuard allowedRoles={['union_manager', 'super_admin']}>
                        <UnionCmsPage />
                      </RoleGuard>
                    }
                  />

                  {/* 4. Super Admin Console — strictly super_admin */}
                  <Route
                    path="/admin"
                    element={
                      <RoleGuard allowedRoles={['super_admin']}>
                        <AdminDashboardPage />
                      </RoleGuard>
                    }
                  />
                  <Route
                    path="/admin/:section"
                    element={
                      <RoleGuard allowedRoles={['super_admin']}>
                        <AdminDashboardPage />
                      </RoleGuard>
                    }
                  />

                  {/* Dedicated Error Pages */}
                  <Route path="/403" element={<ForbiddenPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
              <AccessibilityToolbar />
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </SiteConfigProvider>
    </MotionConfig>
  );
}

export function App() {
  return (
    <AccessibilityProvider>
      <AppShell />
    </AccessibilityProvider>
  );
}

export default App;
