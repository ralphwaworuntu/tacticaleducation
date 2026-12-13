import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

import { portalHome, type AuthUser } from '@/store/auth';

type ProtectedRouteProps = {
  roles?: Array<AuthUser['role']>;
};

export function ProtectedRoute({ roles }: ProtectedRouteProps) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/auth/login" state={{ from: location }} replace />;
  }

  if (user?.role === 'MEMBER' && user.isEmailVerified === false) {
    return <Navigate to="/auth/verify" state={{ email: user.email }} replace />;
  }

  if (roles && user && !roles.includes(user.role)) {
    const fallback = portalHome(user.role);
    return <Navigate to={fallback} replace />;
  }

  return <Outlet />;
}
