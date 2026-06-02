import { ReactNode, useEffect, useRef } from 'react';
import { Navigate } from 'react-router-dom';
import { useAppSelector, useAppDispatch } from '../redux/hooks';
import { checkAuth } from '../redux/slices/authSlice';
import { getCookie } from '../utils/cookieManager';
import { Role } from '../types/index';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: Role | 'super_admin';
}

export const ProtectedRoute = ({
  children,
  requiredRole,
}: ProtectedRouteProps) => {
  const dispatch = useAppDispatch();
  const { isAuthenticated, user, loading } = useAppSelector(
    (state) => state.auth
  );
  const hasCheckedAuth = useRef(false);

  useEffect(() => {
    // Only check auth if we're not already authenticated
    // This prevents unnecessary API calls on every page navigation
    if (isAuthenticated && user) {
      // Already authenticated, no need to check
      return;
    }

    // Only check once if we don't have auth data
    if (!hasCheckedAuth.current) {
      const accessToken = getCookie('access_token');
      if (accessToken) {
        hasCheckedAuth.current = true;
        dispatch(checkAuth());
      }
    }
  }, [dispatch, isAuthenticated, user]);

  // Show loading state during auth check
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
          <p className="mt-4 text-gray-700">Loading...</p>
        </div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  // Check permissions based on required role
  if (requiredRole) {
    // Special handling for super_admin (both admin and super_admin roles)
    if (requiredRole === 'super_admin') {
      const isAdminRole = String(user.role).toLowerCase().includes('admin');
      if (!isAdminRole) {
        return (
          <div className="min-h-screen flex items-center justify-center bg-gray-100">
            <div className="text-center">
              <h1 className="text-6xl font-bold text-gray-900">403</h1>
              <p className="mt-4 text-xl text-gray-700">
                Access Denied - Super Admin Only
              </p>
              <p className="mt-2 text-gray-600">
                You do not have permission to access this resource.
              </p>
            </div>
          </div>
        );
      }
    } else if (user.role !== requiredRole) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100">
          <div className="text-center">
            <h1 className="text-6xl font-bold text-gray-900">403</h1>
            <p className="mt-4 text-xl text-gray-700">
              Access Denied - {requiredRole} Only
            </p>
            <p className="mt-2 text-gray-600">
              You do not have permission to access this resource.
            </p>
          </div>
        </div>
      );
    }
  }

  return children;
};

export default ProtectedRoute;
