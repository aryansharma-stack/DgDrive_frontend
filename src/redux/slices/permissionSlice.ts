import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '../../utils/apiClient';

export interface Permission {
  id: string | number;
  name: string;
  guard_name: string;
  created_at: string;
  updated_at: string;
}

interface PermissionState {
  permissions: Permission[];
  loading: boolean;
  error: string | null;
  totalPermissions: number;
}

const initialState: PermissionState = {
  permissions: [],
  loading: false,
  error: null,
  totalPermissions: 0,
};

// Async Thunks
export const fetchAllPermissions = createAsyncThunk(
  'permission/fetchAllPermissions',
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.getPermissions();

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to fetch permissions');
      }

      // Handle grouped permissions response structure
      let permissions: Permission[] = [];
      
      if (Array.isArray(response.data)) {
        permissions = response.data;
      } else if (typeof response.data === 'object') {
        // Flatten permissions from grouped response (users, roles, permissions, locations, folders, images)
        const data = response.data as Record<string, Permission[]>;
        Object.values(data).forEach((group) => {
          if (Array.isArray(group)) {
            permissions.push(...group);
          }
        });
      }

      return {
        permissions: permissions as Permission[],
        total: permissions.length || 0,
      };
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to fetch permissions'
      );
    }
  }
);

export const createPermission = createAsyncThunk(
  'permission/createPermission',
  async (
    { name }: { name: string },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.createPermission(name);

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to create permission');
      }

      return response.data as Permission;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to create permission'
      );
    }
  }
);

export const deletePermission = createAsyncThunk(
  'permission/deletePermission',
  async (permissionId: string, { rejectWithValue }) => {
    try {
      const response = await apiClient.deletePermission(permissionId);

      if (!response.success) {
        throw new Error(response.message || 'Failed to delete permission');
      }

      return permissionId;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to delete permission'
      );
    }
  }
);
// Slice
const permissionSlice = createSlice({
  name: 'permission',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Fetch All Permissions
    builder
      .addCase(fetchAllPermissions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllPermissions.fulfilled, (state, action) => {
        state.loading = false;
        state.permissions = action.payload.permissions;
        state.totalPermissions = action.payload.total;
        state.error = null;
      })
      .addCase(fetchAllPermissions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Create Permission
    builder
      .addCase(createPermission.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createPermission.fulfilled, (state, action) => {
        state.loading = false;
        state.permissions.push(action.payload);
        state.totalPermissions += 1;
        state.error = null;
      })
      .addCase(createPermission.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Delete Permission
    builder
      .addCase(deletePermission.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deletePermission.fulfilled, (state, action) => {
        state.loading = false;
        state.permissions = state.permissions.filter(
          (p) => p.id !== action.payload
        );
        state.totalPermissions = Math.max(0, state.totalPermissions - 1);
        state.error = null;
      })
      .addCase(deletePermission.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError } = permissionSlice.actions;
export default permissionSlice.reducer;
