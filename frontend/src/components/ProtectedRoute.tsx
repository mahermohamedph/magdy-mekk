import { Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/auth';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredModule?: string;
  requiredAction?: string;
}

export const ProtectedRoute = ({
  children,
  requiredModule,
  requiredAction,
}: ProtectedRouteProps) => {
  const { isAuthenticated, hasPermission } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiredModule && requiredAction) {
    if (!hasPermission(requiredModule, requiredAction)) {
      return <Navigate to="/unauthorized" replace />;
    }
  }

  return <>{children}</>;
};



