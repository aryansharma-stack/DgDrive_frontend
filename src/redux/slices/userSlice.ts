import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '../../utils/apiClient';
import type { User, Country, State, City, Village } from '../../types/index';

type ApiUnknownObject = Record<string, unknown>;

interface UserState {
  users: User[];
  currentUser: User | null;
  loading: boolean;
  error: string | null;
  totalUsers: number;
}

const initialState: UserState = {
  users: [],
  currentUser: null,
  loading: false,
  error: null,
  totalUsers: 0,
};

// Transform backend user to frontend User type
function transformBackendUser(backendUser: unknown): User {
  const backendUserRecord = backendUser as ApiUnknownObject;
  const rawRoles = backendUserRecord.roles;
  const role = Array.isArray(rawRoles)
    ? ((rawRoles[0] as ApiUnknownObject)?.name as string || 'user')
    : 'user';

  return {
    id: ((backendUserRecord.id as string) ?? '').toString(),
    email: backendUserRecord.email as string,
    displayName: (backendUserRecord.name as string) || (backendUserRecord.email as string),
    avatar: backendUserRecord.avatar as string | undefined,
    role,
    permissions: (backendUserRecord.permissions as string[] | undefined) || [],
    country_id: backendUserRecord.country_id as number | undefined,
    state_id: backendUserRecord.state_id as number | undefined,
    city_id: backendUserRecord.city_id as number | undefined,
    village_id: backendUserRecord.village_id as number | undefined,
    country: backendUserRecord.country as Country | undefined,
    state: backendUserRecord.state as State | undefined,
    city: backendUserRecord.city as City | undefined,
    village: backendUserRecord.village as Village | undefined,
    createdAt: (backendUserRecord.created_at as string) || new Date().toISOString(),
    updatedAt: (backendUserRecord.updated_at as string) || new Date().toISOString(),
    isActive: (backendUserRecord.is_active as boolean) ?? true,
  };
}

// Async Thunks
export const fetchAllUsers = createAsyncThunk(
  'user/fetchAllUsers',
  async (
    { page = 1, perPage = 10, search = '' }: { page?: number; perPage?: number; search?: string } = {},
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.getUsers(page, perPage, search || undefined);

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to fetch users');
      }

      const rawData = response.data as ApiUnknownObject;
      const usersArray = Array.isArray(rawData.data)
        ? rawData.data
        : Array.isArray(response.data)
        ? response.data
        : [];
      const transformedUsers = (usersArray as unknown[]).map(transformBackendUser);

      return {
        users: transformedUsers,
        total: response.data.total || usersArray.length || 0,
      };
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to fetch users'
      );
    }
  }
);

export const fetchUserById = createAsyncThunk(
  'user/fetchUserById',
  async (userId: string, { rejectWithValue }) => {
    try {
      const response = await apiClient.getUserById(userId);

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to fetch user');
      }

      return transformBackendUser(response.data);
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to fetch user'
      );
    }
  }
);

export const createUser = createAsyncThunk(
  'user/createUser',
  async (
    {
      displayName,
      email,
      password,
      passwordConfirmation,
      role,
      countryId,
      stateId,
      cityId,
      villageId,
    }: {
      displayName: string;
      email: string;
      password: string;
      passwordConfirmation: string;
      role?: number | string;
      countryId?: number;
      stateId?: number;
      cityId?: number;
      villageId?: number;
    },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.createUser(
        displayName,
        email,
        password,
        passwordConfirmation,
        role,
        countryId,
        stateId,
        cityId,
        villageId
      );

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to create user');
      }

      return transformBackendUser(response.data);
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to create user'
      );
    }
  }
);

export const updateUser = createAsyncThunk(
  'user/updateUser',
  async (
    {
      userId,
      updates,
    }: {
      userId: string;
      updates: { name?: string; email?: string; password?: string };
    },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.updateUser(userId, updates);

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to update user');
      }

      return transformBackendUser(response.data);
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to update user'
      );
    }
  }
);

export const deleteUser = createAsyncThunk(
  'user/deleteUser',
  async (userId: string, { rejectWithValue }) => {
    try {
      const response = await apiClient.deleteUser(userId);

      if (!response.success) {
        throw new Error(response.message || 'Failed to delete user');
      }

      return userId;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to delete user'
      );
    }
  }
);

export const searchUsers = createAsyncThunk(
  'user/searchUsers',
  async (query: string, { rejectWithValue }) => {
    try {
      const response = await apiClient.getUsers(1, 100, query);

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to search users');
      }

      const rawData = response.data as ApiUnknownObject;
      const usersArray = Array.isArray(rawData.data)
        ? rawData.data
        : Array.isArray(response.data)
        ? response.data
        : [];
      return (usersArray as unknown[]).map(transformBackendUser);
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to search users'
      );
    }
  }
);

// Slice
const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setCurrentUser: (state, action) => {
      state.currentUser = action.payload;
    },
  },
  extraReducers: (builder) => {
    // Fetch All Users
    builder
      .addCase(fetchAllUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.users = action.payload.users;
        state.totalUsers = action.payload.total;
        state.error = null;
      })
      .addCase(fetchAllUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Fetch User By Id
    builder
      .addCase(fetchUserById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUserById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentUser = action.payload;
        state.error = null;
      })
      .addCase(fetchUserById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Create User
    builder
      .addCase(createUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createUser.fulfilled, (state, action) => {
        state.loading = false;
        state.users.push(action.payload);
        state.totalUsers += 1;
        state.error = null;
      })
      .addCase(createUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Update User
    builder
      .addCase(updateUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateUser.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.users.findIndex((u) => u.id === action.payload.id);
        if (index !== -1) {
          state.users[index] = action.payload;
        }
        if (state.currentUser?.id === action.payload.id) {
          state.currentUser = action.payload;
        }
        state.error = null;
      })
      .addCase(updateUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Delete User
    builder
      .addCase(deleteUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteUser.fulfilled, (state, action) => {
        state.loading = false;
        state.users = state.users.filter((u) => u.id !== action.payload);
        state.totalUsers = Math.max(0, state.totalUsers - 1);
        if (state.currentUser?.id === action.payload) {
          state.currentUser = null;
        }
        state.error = null;
      })
      .addCase(deleteUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Search Users
    builder
      .addCase(searchUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(searchUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.users = action.payload;
        state.error = null;
      })
      .addCase(searchUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError, setCurrentUser } = userSlice.actions;
export default userSlice.reducer;
