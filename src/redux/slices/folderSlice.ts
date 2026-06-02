import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '../../utils/apiClient';
import type { Folder } from '../../types/index';

interface FolderState {
  folders: Folder[];
  currentFolder: Folder | null;
  folderHierarchy: Record<string, Folder[]>;
  loading: boolean;
  error: string | null;
  totalFolders: number;
}

const initialState: FolderState = {
  folders: [],
  currentFolder: null,
  folderHierarchy: {},
  loading: false,
  error: null,
  totalFolders: 0,
};

// Async Thunks
export const fetchFolders = createAsyncThunk(
  'folder/fetchFolders',
  async (
    {
      villageId,
      search = '',
      page = 1,
      perPage = 20,
    }: {
      villageId?: number;
      search?: string;
      page?: number;
      perPage?: number;
    } = {},
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.getFolders(page, perPage, villageId, search);

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to fetch folders');
      }

      const folders = response.data.data || [];
      const pagination = response.data.pagination || {};

      return {
        folders: folders as Folder[],
        total: pagination.total || folders.length,
      };
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to fetch folders'
      );
    }
  }
);

export const fetchFolderById = createAsyncThunk(
  'folder/fetchFolderById',
  async (folderId: number, { rejectWithValue }) => {
    try {
      const response = await apiClient.getFolderById(folderId);

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to fetch folder');
      }

      return response.data as Folder;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to fetch folder'
      );
    }
  }
);

export const createFolder = createAsyncThunk(
  'folder/createFolder',
  async (
    { name, villageId, parentId }: { name: string; villageId: number; parentId?: number },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.createFolder(name, villageId, parentId);

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to create folder');
      }

      return response.data as Folder;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to create folder'
      );
    }
  }
);

export const updateFolder = createAsyncThunk(
  'folder/updateFolder',
  async (
    { folderId, name }: { folderId: number; name: string },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.updateFolder(folderId, name);

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to update folder');
      }

      return response.data as Folder;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to update folder'
      );
    }
  }
);

export const deleteFolder = createAsyncThunk(
  'folder/deleteFolder',
  async (folderId: number, { rejectWithValue }) => {
    try {
      const response = await apiClient.deleteFolder(folderId);

      if (!response.success) {
        throw new Error(response.message || 'Failed to delete folder');
      }

      return folderId;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to delete folder'
      );
    }
  }
);

// Slice
const folderSlice = createSlice({
  name: 'folder',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setCurrentFolder: (state, action) => {
      state.currentFolder = action.payload;
    },
  },
  extraReducers: (builder) => {
    // Fetch Folders
    builder
      .addCase(fetchFolders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFolders.fulfilled, (state, action) => {
        state.loading = false;
        state.folders = action.payload.folders;
        state.totalFolders = action.payload.total;
        state.error = null;
      })
      .addCase(fetchFolders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Fetch Folder By Id
    builder
      .addCase(fetchFolderById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFolderById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentFolder = action.payload;
        const index = state.folders.findIndex(
          (f) => f.id === action.payload.id
        );
        if (index === -1) {
          state.folders.push(action.payload);
        } else {
          state.folders[index] = action.payload;
        }
        state.error = null;
      })
      .addCase(fetchFolderById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Create Folder
    builder
      .addCase(createFolder.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createFolder.fulfilled, (state, action) => {
        state.loading = false;
        state.folders.push(action.payload);
        state.totalFolders += 1;
        state.error = null;
      })
      .addCase(createFolder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Update Folder
    builder
      .addCase(updateFolder.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateFolder.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.folders.findIndex(
          (f) => f.id === action.payload.id
        );
        if (index !== -1) {
          state.folders[index] = action.payload;
        }
        if (state.currentFolder?.id === action.payload.id) {
          state.currentFolder = action.payload;
        }
        state.error = null;
      })
      .addCase(updateFolder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Delete Folder
    builder
      .addCase(deleteFolder.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteFolder.fulfilled, (state, action) => {
        state.loading = false;
        state.folders = state.folders.filter(
          (f) => f.id !== action.payload
        );
        if (state.currentFolder?.id === action.payload) {
          state.currentFolder = null;
        }
        state.totalFolders = Math.max(0, state.totalFolders - 1);
        state.error = null;
      })
      .addCase(deleteFolder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError, setCurrentFolder } = folderSlice.actions;
export default folderSlice.reducer;
