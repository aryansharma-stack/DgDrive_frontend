import { createBrowserRouter, Navigate, RouteObject } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import LoginPage from '../pages/LoginPage';
import ForgotPasswordPage from '../pages/ForgotPasswordPage';
import ResetPasswordPage from '../pages/ResetPasswordPage';
import DashboardPage from '../pages/DashboardPage';
import UsersPage from '../pages/UsersPage';
import RolesPage from '../pages/RolesPage';
import PermissionsPage from '../pages/PermissionsPage';
import FoldersPage from '../pages/FoldersPage';
import ImagesPage from '../pages/ImagesPage';
import UploadPage from '../pages/UploadPage';
import SettingsPage from '../pages/SettingsPage';

const routes: RouteObject[] = [
  {
    path: '/',
    element: <Navigate to="/login" replace />,
  },
  // Public Routes
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/forgot-password',
    element: <ForgotPasswordPage />,
  },
  {
    path: '/reset-password',
    element: <ResetPasswordPage />,
  },

  // Protected Routes - All Authenticated Users
  {
    path: '/dashboard',
    element: (
      <ProtectedRoute>
        <DashboardPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/folders',
    element: (
      <ProtectedRoute>
        <FoldersPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/images',
    element: (
      <ProtectedRoute>
        <ImagesPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/upload',
    element: (
      <ProtectedRoute>
        <UploadPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/settings',
    element: (
      <ProtectedRoute>
        <SettingsPage />
      </ProtectedRoute>
    ),
  },

  // Protected Routes - Super Admin Only
  {
    path: '/users',
    element: (
      <ProtectedRoute requiredRole="super_admin">
        <UsersPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/roles',
    element: (
      <ProtectedRoute requiredRole="super_admin">
        <RolesPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/permissions',
    element: (
      <ProtectedRoute requiredRole="super_admin">
        <PermissionsPage />
      </ProtectedRoute>
    ),
  },

  // 404 - Not Found
  {
    path: '*',
    element: (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <h1 className="text-6xl font-bold text-gray-900">404</h1>
          <p className="mt-4 text-xl text-gray-700">Page Not Found</p>
        </div>
      </div>
    ),
  },
];

export const router = createBrowserRouter(routes);

export default router;
