import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { canAccessPath, homePathForRole, type AppRole } from '@/lib/roles';

type ProtectedRouteProps = {
  roles?: AppRole[];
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

  // Dua lapis: daftar peran per ruang kerja + kebijakan rute per peran (mis. Tutor hanya fungsi tertentu di /admin).
  if (user && ((roles && !roles.includes(user.role)) || !canAccessPath(user.role, location.pathname))) {
    return <Navigate to={homePathForRole(user.role)} replace />;
  }

  return <Outlet />;
}
