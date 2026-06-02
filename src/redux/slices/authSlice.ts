import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '../../utils/apiClient';
import { setCookie, getCookie, removeCookie } from '../../utils/cookieManager';
import type { User } from '../../types/index';

type ApiResponseData = Record<string, unknown>;

type RawRole = string | Record<string, unknown>;

type RawPermission = string | Record<string, unknown>;

const resolveRoleName = (roleValue: RawRole | RawRole[] | undefined): string => {
  if (!roleValue) return 'user';
  const role = Array.isArray(roleValue) ? roleValue[0] : roleValue;
  if (typeof role === 'string') return role;
  if (role && typeof role === 'object') {
    return (role as Record<string, unknown>).name as string || 'user';
  }
  return 'user';
};

const resolvePermissions = (permissions: RawPermission | RawPermission[] | undefined): string[] => {
  if (!permissions) return [];

  const permissionsArray = Array.isArray(permissions) ? permissions : [permissions];

  return permissionsArray.map((perm) => {
    if (typeof perm === 'string') return perm;
    if (perm && typeof perm === 'object') {
      const p = perm as Record<string, unknown>;
      return (p.name as string) || (p.permission as string) || JSON.stringify(p);
    }
    return String(perm);
  });
};

const getUserPayload = (rawData: ApiResponseData): ApiResponseData => {
  if (!rawData || typeof rawData !== 'object') {
    return rawData;
  }

  const userData = rawData.user as ApiResponseData | undefined;
  if (userData && typeof userData === 'object') {
    return userData;
  }

  return rawData;
};

const getRoleSource = (userData: ApiResponseData): RawRole | RawRole[] | undefined => {
  return (userData.roles as RawRole[] | RawRole | undefined) || (userData.role as RawRole | undefined);
};

const getPermissionsSource = (userData: ApiResponseData): RawPermission | RawPermission[] | undefined => {
  return (userData.permissions as RawPermission | RawPermission[] | undefined) || (userData.permission as RawPermission | undefined);
};

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  // Available roles and permissions in the system (fetched after login)
  availableRoles?: Array<{ id: string | number; name: string; permissions?: string[] }>;
  availablePermissions?: string[];
}

const initialState: AuthState = {
  user: null,
  loading: false,
  error: null,
  isAuthenticated: false,
  availableRoles: [],
  availablePermissions: [],
};

// Async Thunks
export const login = createAsyncThunk(
  'auth/login',
  async (
    { email, password }: { email: string; password: string },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.login(email, password);

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Login failed');
      }

      const responseData = response.data as ApiResponseData;
      const access_token = responseData.access_token as string;
      const userData = getUserPayload(responseData);
      const roleSource = getRoleSource(userData);
      const permissionsSource = getPermissionsSource(userData);

      // Store token in cookies for subsequent requests
      setCookie('access_token', access_token);

      // Map API response to User type
      return {
        id: (userData.id as string)?.toString() || '',
        email: (userData.email as string) || '',
        displayName: (userData.name as string) || (userData.email as string) || '',
        role: resolveRoleName(roleSource),
        permissions: resolvePermissions(permissionsSource),
        createdAt: (userData.created_at as string) || new Date().toISOString(),
        updatedAt: (userData.updated_at as string) || new Date().toISOString(),
        isActive: true,
      } as User;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Login failed'
      );
    }
  }
);

export const signup = createAsyncThunk(
  'auth/signup',
  async (
    {
      email,
      password,
      displayName,
    }: { email: string; password: string; displayName: string },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.createUser(
        displayName,
        email,
        password,
        password // passwordConfirmation
      );

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Signup failed');
      }

      const responseData = response.data as ApiResponseData;
      const userData = getUserPayload(responseData);
      const roleSource = getRoleSource(userData);
      const permissionsSource = getPermissionsSource(userData);

      return {
        id: (userData.id as string)?.toString() || '',
        email: userData.email as string,
        displayName: (userData.name as string) || displayName,
        role: resolveRoleName(roleSource),
        permissions: resolvePermissions(permissionsSource),
        createdAt: (userData.created_at as string) || new Date().toISOString(),
        updatedAt: (userData.updated_at as string) || new Date().toISOString(),
        isActive: true,
      } as User;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Signup failed'
      );
    }
  }
);

export const checkAuth = createAsyncThunk(
  'auth/checkAuth',
  async (_, { rejectWithValue }) => {
    try {
      // Check if token exists in cookies
      const token = getCookie('access_token');
      
      if (!token) {
        return null;
      }

      // Validate token by fetching current user from API
      const response = await apiClient.getCurrentUser();

      if (!response.success || !response.data) {
        // Token is invalid, clear it
        removeCookie('access_token');
        return null;
      }

      const responseData = response.data as ApiResponseData;
      const userData = getUserPayload(responseData);
      const roleSource = getRoleSource(userData);
      const permissionsSource = getPermissionsSource(userData);

      return {
        id: (userData.id as string)?.toString() || '',
        email: userData.email as string,
        displayName: (userData.name as string) || (userData.email as string),
        role: resolveRoleName(roleSource),
        permissions: resolvePermissions(permissionsSource),
        createdAt: (userData.created_at as string) || new Date().toISOString(),
        updatedAt: (userData.updated_at as string) || new Date().toISOString(),
        isActive: true,
      } as User;
    } catch (error) {
      // Only clear token if it's a 401/403 (unauthorized/forbidden)
      // Keep token for other errors (network issues, 500 errors, etc)
      const apiError = error as unknown as { status?: number };
      if (apiError?.status === 401 || apiError?.status === 403) {
        removeCookie('access_token');
        return null;
      }
      
      // For other errors, keep user authenticated and just return the error
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to verify authentication'
      );
    }
  }
);

// Thunk to fetch available roles and permissions for the authenticated user
export const fetchRolesPermissions = createAsyncThunk<
  { roles: Array<{ id: string | number; name: string; permissions?: string[] }>; permissions: string[] },
  void,
  { rejectValue: string }
>(
  'auth/fetchRolesPermissions',
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.getAuthRolesPermissions();
      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to fetch roles and permissions');
      }

      const data = response.data as ApiResponseData;
      const roles = (data.roles || []) as Array<{ id: string | number; name: string; permissions?: string[] }>;
      const permissions = (data.permissions || []) as string[];

      return { roles, permissions };
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to fetch roles and permissions'
      );
    }
  }
);

export const logout = createAsyncThunk(
  'auth/logout',
  async () => {
    try {
      // Call logout endpoint to invalidate token on backend
      await apiClient.logout();

      // Clear all auth data from cookies
      removeCookie('access_token');
      return null;
    } catch {
      // Even if API call fails, clear cookies
      removeCookie('access_token');
      return null;
    }
  }
);

export const updateUserProfile = createAsyncThunk(
  'auth/updateUserProfile',
  async (
    updates: Partial<User>,
    { rejectWithValue }
  ) => {
    try {
      if (!updates.id) {
        throw new Error('User ID is required');
      }

      const response = await apiClient.updateUser(updates.id, {
        name: updates.displayName,
        email: updates.email,
      });

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Update failed');
      }

      const responseData = response.data as ApiResponseData;
      const userData = getUserPayload(responseData);
      const roleSource = getRoleSource(userData);
      const permissionsSource = getPermissionsSource(userData);

      return {
        id: (userData.id as string)?.toString() || updates.id,
        email: userData.email as string,
        displayName: (userData.name as string) || updates.displayName || '',
        role: resolveRoleName(roleSource),
        permissions: resolvePermissions(permissionsSource),
        createdAt: (userData.created_at as string) || updates.createdAt || new Date().toISOString(),
        updatedAt: (userData.updated_at as string) || new Date().toISOString(),
        isActive: true,
      } as User;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Update failed'
      );
    }
  }
);

// Slice
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    resetAuth: () => initialState,
    setUser: (state, action) => {
      state.user = action.payload;
      state.isAuthenticated = true;
      state.loading = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Login
    builder
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        state.isAuthenticated = false;
      });

    // Signup
    builder
      .addCase(signup.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(signup.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(signup.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        state.isAuthenticated = false;
      });

    // Check Auth
    builder
      .addCase(checkAuth.pending, (state) => {
        // Only show loading if we don't already have an authenticated user
        if (!state.isAuthenticated) {
          state.loading = true;
        }
      })
      .addCase(checkAuth.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload) {
          state.user = action.payload;
          state.isAuthenticated = true;
        } else {
          state.isAuthenticated = false;
          state.user = null;
        }
        state.error = null;
      })
      .addCase(checkAuth.rejected, (state, action) => {
        state.loading = false;
        // Don't clear authentication for non-auth errors
        // Only clear if it was a 401/403 (which would have returned null)
        state.error = action.payload as string;
      });

    // Fetch roles & permissions
    builder
      .addCase(fetchRolesPermissions.pending, () => {
        // do not set global loading, keep separate fields if needed
      })
      .addCase(fetchRolesPermissions.fulfilled, (state, action) => {
        state.availableRoles = action.payload.roles;
        state.availablePermissions = action.payload.permissions;
      })
      .addCase(fetchRolesPermissions.rejected, (_state, action) => {
        // Keep silent on failure to fetch roles/permissions
        console.warn('Failed to fetch roles & permissions:', action.payload);
      });

    // Logout
    builder
      .addCase(logout.pending, (state) => {
        state.loading = true;
      })
      .addCase(logout.fulfilled, (state) => {
        state.loading = false;
        state.user = null;
        state.isAuthenticated = false;
        state.error = null;
      })
      .addCase(logout.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Update User Profile
    builder
      .addCase(updateUserProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.error = null;
      })
      .addCase(updateUserProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError, resetAuth, setUser } = authSlice.actions;
export default authSlice.reducer;
