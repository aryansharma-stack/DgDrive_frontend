import { useAppSelector } from '../redux/hooks';
import { User, Permission, Role } from '../types/index';

type RawRoleValue = string | { name?: string };

type ExtendedUser = User & {
  role?: RawRoleValue;
  roles?: RawRoleValue[];
  permissions?: string[];
};

/**
 * Authentication state interface
 */
interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

/**
 * Permission checking helper interface
 */
interface PermissionHelper {
  permissions: string[];
  hasPermission(name: string): boolean;
  hasAnyPermission(names: string[]): boolean;
  hasAllPermissions(names: string[]): boolean;
  isSuperAdmin(): boolean;
  isSubAdmin(): boolean;
  isAdmin(): boolean;
}

/**
 * useAuth Hook
 * Returns the current authentication state from Redux store
 *
 * @returns {AuthState} Authentication state object containing:
 *  - user: Current authenticated user or null
 *  - isAuthenticated: Boolean indicating if user is authenticated
 *  - isLoading: Boolean indicating if authentication is in progress
 *  - error: Error message if authentication failed, or null
 */
export const useAuth = (): AuthState => {
  // Select auth state from Redux store
  // TODO: Update this selector to match your actual Redux auth slice path
  const user = useAppSelector((state) => state.auth?.user || null);
  const isAuthenticated = useAppSelector((state) => state.auth?.isAuthenticated || false);
  const isLoading = useAppSelector((state) => state.auth?.loading || false);
  const error = useAppSelector((state) => state.auth?.error || null);

  return {
    user,
    isAuthenticated,
    isLoading,
    error,
  };
};

/**
 * usePermissions Hook
 * Returns permission checking utilities for the current authenticated user
 *
 * @returns {PermissionHelper} Permission helper object containing:
 *  - permissions: Array of user's permissions
 *  - hasPermission: Checks if user has a specific permission
 *  - hasAnyPermission: Checks if user has any of the given permissions
 *  - hasAllPermissions: Checks if user has all of the given permissions
 *  - isSuperAdmin: Checks if user is a super admin (has all permissions)
 *  - isSubAdmin: Checks if user is a sub admin (has MANAGE_USERS or MANAGE_ROLES)
 *  - isAdmin: Checks if user has admin role
 */
export const usePermissions = (): PermissionHelper => {
  const { user } = useAuth();

  // Get user permissions or empty array if no user
  const permissions = user?.permissions || [];

  // Available roles fetched from the server (each may contain permissions [])
  const availableRoles = useAppSelector((state) => state.auth.availableRoles || []);

  // Resolve roles assigned to the user from various possible shapes
  const userRoleNames: string[] = [];
  const currentUser = user as ExtendedUser | null;

  if (currentUser) {
    if (typeof currentUser.role === 'string' && currentUser.role) {
      userRoleNames.push(currentUser.role);
    }

    const userRolesField = currentUser.roles;
    if (Array.isArray(userRolesField)) {
      userRolesField.forEach((r) => {
        if (!r) return;
        if (typeof r === 'string') userRoleNames.push(r);
        if (typeof r === 'object' && r.name) userRoleNames.push(r.name);
      });
    }
  }

  // Build effective permissions combining direct user permissions and role permissions
  const roleDerivedPermissions = new Set<string>();
  availableRoles.forEach((role) => {
    const roleName = role?.name;
    const rolePerms = role?.permissions || [];
    if (roleName && userRoleNames.includes(roleName)) {
      rolePerms.forEach((p) => roleDerivedPermissions.add(p));
    }
  });

  const effectivePermissions = Array.from(new Set([...permissions, ...Array.from(roleDerivedPermissions)]));

  /**
   * Check if user has a specific permission
   */
  const hasPermission = (name: string): boolean => {
    if (!user) return false;
    if (effectivePermissions.includes(name)) return true;

    // Map internal high-level permissions to backend permission strings
    if (name === Permission.MANAGE_USERS) {
      return effectivePermissions.some((permission) => permission.startsWith('users.'));
    }

    if (name === Permission.MANAGE_ROLES) {
      return effectivePermissions.some((permission) =>
        permission.startsWith('roles.') || permission.startsWith('permissions.')
      );
    }

    if (name === Permission.UPLOAD_FILES) {
      return effectivePermissions.includes('images.upload');
    }

    return false;
  };

  /**
   * Check if user has any of the given permissions
   */
  const hasAnyPermission = (names: string[]): boolean => {
    if (!user || names.length === 0) return false;
    return names.some((permission) => hasPermission(permission));
  };

  /**
   * Check if user has all of the given permissions
   */
  const hasAllPermissions = (names: string[]): boolean => {
    if (!user || names.length === 0) return false;
    return names.every((permission) => hasPermission(permission));
  };

  /**
   * Check if user is a super admin
   * Super admin is a user with SUPER_ADMIN or ADMIN role
   */
  const isSuperAdmin = (): boolean => {
    if (!user) return false;
    return user.role === Role.SUPER_ADMIN || user.role === Role.ADMIN;
  };

  /**
   * Check if user is a sub admin
   * Sub admin is a user with SUPER_ADMIN, ADMIN or MODERATOR role
   */
  const isSubAdmin = (): boolean => {
    if (!user) return false;
    return user.role === Role.SUPER_ADMIN || user.role === Role.ADMIN || user.role === Role.MODERATOR;
  };

  /**
   * Check if user has admin role
   */
  const isAdmin = (): boolean => {
    if (!user) return false;
    return user.role === Role.ADMIN;
  };

  return {
    permissions: effectivePermissions,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    isSuperAdmin,
    isSubAdmin,
    isAdmin,
  };
};
