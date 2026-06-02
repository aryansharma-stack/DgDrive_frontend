import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '../../utils/apiClient';

type ApiUnknownObject = Record<string, unknown>;

export interface Role {
  id: string;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
  permissions?: string[];
}

export interface RolePermission {
  id: string;
  role_id: string;
  permission_id: string;
}

interface RoleState {
  roles: Role[];
  rolePermissions: RolePermission[];
  loading: boolean;
  error: string | null;
  totalRoles: number;
}

const initialState: RoleState = {
  roles: [],
  rolePermissions: [],
  loading: false,
  error: null,
  totalRoles: 0,
};

// Async Thunks
export const fetchAllRoles = createAsyncThunk(
  'role/fetchAllRoles',
  async (
    { page = 1, perPage = 10 }: { page?: number; perPage?: number } = {},
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.getRoles(page, perPage);

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to fetch roles');
      }

      const responseData = response.data as ApiUnknownObject;
      return {
        roles: (responseData.data || responseData) as Role[],
        total: (responseData.total as number) || (responseData.length as number) || 0,
      } as { roles: Role[]; total: number };
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to fetch roles'
      );
    }
  }
);

export const fetchRoleById = createAsyncThunk(
  'role/fetchRoleById',
  async (roleId: string, { rejectWithValue }) => {
    try {
      const response = await apiClient.getRoleById(roleId);

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to fetch role');
      }

      const roleData = response.data as ApiUnknownObject;
      
      // Extract permission names from the nested permission objects
      const permissionNames = (roleData.permissions as unknown[] | undefined || []).map((perm: unknown) => 
        typeof perm === 'string' ? perm : (perm as ApiUnknownObject).name as string
      );

      return {
        ...roleData,
        permissions: permissionNames,
      } as Role;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to fetch role'
      );
    }
  }
);

export const createRole = createAsyncThunk(
  'role/createRole',
  async (
    roleData: { name: string; description?: string },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.createRole(roleData.name, roleData.description);

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to create role');
      }

      return response.data as Role;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to create role'
      );
    }
  }
);

export const updateRole = createAsyncThunk(
  'role/updateRole',
  async (
    { roleId, updates }: { roleId: string; updates: { name?: string; description?: string } },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.updateRole(roleId, updates);

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to update role');
      }

      return response.data as Role;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to update role'
      );
    }
  }
);

export const deleteRole = createAsyncThunk(
  'role/deleteRole',
  async (roleId: string, { rejectWithValue }) => {
    try {
      const response = await apiClient.deleteRole(roleId);

      if (!response.success) {
        throw new Error(response.message || 'Failed to delete role');
      }

      return roleId;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to delete role'
      );
    }
  }
);

export const fetchRolePermissions = createAsyncThunk(
  'role/fetchRolePermissions',
  async (roleId: string, { rejectWithValue }) => {
    try {
      // Fetch the role which may include permissions
      const response = await apiClient.getRoleById(roleId);

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to fetch role permissions');
      }

      // Map permissions if they exist in the response
      const responseData = response.data as ApiUnknownObject;
      const permissions = responseData.permissions as unknown[] | undefined || [];
      const normalizePermissionId = (perm: unknown): string => {
        if (typeof perm === 'string') return perm;

        const permObj = perm as ApiUnknownObject;
        if (typeof permObj.id === 'string') return permObj.id;
        if (typeof permObj.name === 'string') return permObj.name;

        return '';
      };

      return permissions.map((perm: unknown, idx: number) => ({
        id: `${roleId}_${idx}`,
        role_id: roleId,
        permission_id: normalizePermissionId(perm),
      })) as RolePermission[];
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to fetch role permissions'
      );
    }
  }
);

export const assignPermissionToRole = createAsyncThunk(
  'role/assignPermissionToRole',
  async (
    {
      roleId,
      permission,
    }: { roleId: string; permission: string | string[] },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.assignPermissionToRole(roleId, permission);

      if (!response.success) {
        throw new Error(response.message || 'Failed to assign permission');
      }

      // Handle both single permission and array of permissions
      const permissions = Array.isArray(permission) ? permission : [permission];
      return permissions.map((perm, idx) => ({
        id: `${roleId}_${perm}_${idx}`,
        role_id: roleId,
        permission_id: perm,
      })) as RolePermission[];
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to assign permission'
      );
    }
  }
);

export const removePermissionFromRole = createAsyncThunk(
  'role/removePermissionFromRole',
  async (
    {
      roleId,
      permission,
    }: { roleId: string; permission: string },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.removePermissionFromRole(roleId, permission);
      if (!response.success) {
        throw new Error(response.message || 'Failed to remove permission');
      }
      return { roleId, permissionId: permission };
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to remove permission'
      );
    }
  }
);

// Slice
const roleSlice = createSlice({
  name: 'role',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Fetch All Roles
    builder
      .addCase(fetchAllRoles.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllRoles.fulfilled, (state, action) => {
        state.loading = false;
        state.roles = action.payload.roles;
        state.totalRoles = action.payload.total;
        state.error = null;
      })
      .addCase(fetchAllRoles.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Fetch Role By Id
    builder
      .addCase(fetchRoleById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRoleById.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.roles.findIndex((r) => r.id === action.payload.id);
        if (index === -1) {
          state.roles.push(action.payload);
        } else {
          state.roles[index] = action.payload;
        }
        state.error = null;
      })
      .addCase(fetchRoleById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Create Role
    builder
      .addCase(createRole.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createRole.fulfilled, (state, action) => {
        state.loading = false;
        state.roles.push(action.payload);
        state.totalRoles += 1;
        state.error = null;
      })
      .addCase(createRole.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Update Role
    builder
      .addCase(updateRole.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateRole.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.roles.findIndex((r) => r.id === action.payload.id);
        if (index !== -1) {
          state.roles[index] = action.payload;
        }
        state.error = null;
      })
      .addCase(updateRole.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Delete Role
    builder
      .addCase(deleteRole.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteRole.fulfilled, (state, action) => {
        state.loading = false;
        state.roles = state.roles.filter((r) => r.id !== action.payload);
        state.totalRoles = Math.max(0, state.totalRoles - 1);
        state.error = null;
      })
      .addCase(deleteRole.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Fetch Role Permissions
    builder
      .addCase(fetchRolePermissions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRolePermissions.fulfilled, (state, action) => {
        state.loading = false;
        state.rolePermissions = action.payload;
        state.error = null;
      })
      .addCase(fetchRolePermissions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Assign Permission to Role
    builder
      .addCase(assignPermissionToRole.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(assignPermissionToRole.fulfilled, (state, action) => {
        state.loading = false;
        state.rolePermissions = state.rolePermissions.concat(action.payload);
        state.error = null;
      })
      .addCase(assignPermissionToRole.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Remove Permission from Role
    builder
      .addCase(removePermissionFromRole.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(removePermissionFromRole.fulfilled, (state, action) => {
        state.loading = false;
        state.rolePermissions = state.rolePermissions.filter(
          (rp) =>
            !(
              rp.role_id === action.payload.roleId &&
              rp.permission_id === action.payload.permissionId
            )
        );
        state.error = null;
      })
      .addCase(removePermissionFromRole.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError } = roleSlice.actions;
export default roleSlice.reducer;
