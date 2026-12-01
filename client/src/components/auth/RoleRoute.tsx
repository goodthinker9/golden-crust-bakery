import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

type Role = 'super_admin' | 'branch_manager' | 'staff' | 'customer';

interface RoleRouteProps {
  allowedRoles: Role[];
  redirectTo?: string;
}

export function RoleRoute({ allowedRoles, redirectTo = '/' }: RoleRouteProps) {
  const { role, loading } = useAuth();

  if (loading) return null;

  if (!role || !allowedRoles.includes(role)) {
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
}
