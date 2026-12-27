import { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { subscribeServerWaking, subscribeUnauthorized } from './api/client';
import { RoleGuard } from './components/routing/RoleGuard';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { useToast } from './context/toastStore';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuthPage } from './pages/AuthPage';
import { ForbiddenPage } from './pages/ForbiddenPage';
import { LandingPage } from './pages/LandingPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { StudentPortalPage } from './pages/StudentPortalPage';
import { TermsPage } from './pages/TermsPage';
import { UnionCmsPage } from './pages/UnionCmsPage';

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
      className="fixed inset-x-3 bottom-4 z-[110] mx-auto flex max-w-md items-center justify-center gap-2.5 rounded-2xl border border-[#DDD6FE] bg-white/95 px-4 py-3 text-sm font-extrabold text-[#5B2EE6] shadow-2xl backdrop-blur-md"
    >
      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#6C3DFF]" />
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

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
          <SessionExpiryListener />
          <ServerWakeBanner />
          <Routes>
            {/* 1. Public Area & Legal Compliance Pages */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<AuthPage initialMode="login" />} />
            <Route path="/register" element={<AuthPage initialMode="register" />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />

            {/* 2. Authenticated Campus Portal (students never see management links; managers see discreet account-bound link) */}
            <Route
              path="/portal"
              element={
                <RoleGuard allowedRoles={['student', 'union_manager', 'super_admin']}>
                  <StudentPortalPage />
                </RoleGuard>
              }
            />
            <Route
              path="/portal/:section"
              element={
                <RoleGuard allowedRoles={['student', 'union_manager', 'super_admin']}>
                  <StudentPortalPage />
                </RoleGuard>
              }
            />

            {/* 3. Union Manager Workspace — strictly union_manager */}
            <Route
              path="/union"
              element={
                <RoleGuard allowedRoles={['union_manager']}>
                  <UnionCmsPage />
                </RoleGuard>
              }
            />
            <Route
              path="/union/:section"
              element={
                <RoleGuard allowedRoles={['union_manager']}>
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
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
