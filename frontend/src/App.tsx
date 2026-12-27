import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { RoleGuard } from './components/routing/RoleGuard';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuthPage } from './pages/AuthPage';
import { ForbiddenPage } from './pages/ForbiddenPage';
import { LandingPage } from './pages/LandingPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { StudentPortalPage } from './pages/StudentPortalPage';
import { UnionCmsPage } from './pages/UnionCmsPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            {/* 1. Public Area */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<AuthPage initialMode="login" />} />
            <Route path="/register" element={<AuthPage initialMode="register" />} />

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
