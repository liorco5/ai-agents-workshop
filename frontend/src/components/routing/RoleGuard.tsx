import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/authContextStore';
import { ForbiddenPage } from '../../pages/ForbiddenPage';
import type { UserRole } from '../../types';

interface RoleGuardProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const { student, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F6F3] text-[#525266]">
        <Loader2 className="ml-2 h-5 w-5 animate-spin text-[#6C3DFF]" />
        <span>מאמת הרשאות גישה...</span>
      </div>
    );
  }

  if (!isAuthenticated || !student) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!allowedRoles.includes(student.role)) {
    return <ForbiddenPage />;
  }

  return <>{children}</>;
}
