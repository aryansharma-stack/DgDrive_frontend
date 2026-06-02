import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '../../utils/apiClient';
import type { Image } from '../../types/index';

interface UploadState {
  images: Image[];
  currentUpload: {
    progress: number;
    fileName: string | null;
    status: 'pending' | 'uploading' | 'success' | 'error';
  } | null;
  loading: boolean;
  error: string | null;
  totalImages: number;
}

const initialState: UploadState = {
  images: [],
  currentUpload: null,
  loading: false,
  error: null,
  totalImages: 0,
};

// Async Thunks
export const uploadImages = createAsyncThunk(
  'upload/uploadImages',
  async (
    {
      files,
      folderId,
      villageId,
    }: {
      files: File[];
      folderId?: number;
      villageId?: number;
    },
    { rejectWithValue, dispatch }
  ) => {
    try {
      dispatch(setUploadProgress({ progress: 50, fileName: `Uploading ${files.length} image(s)...`, status: 'uploading' }));

      const response = await apiClient.uploadImages(files, folderId, villageId);

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Upload failed');
      }

      dispatch(setUploadProgress({ progress: 100, fileName: null, status: 'success' }));

      return response.data as Image[];
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Upload failed';
      dispatch(setUploadProgress({ progress: 0, fileName: null, status: 'error' }));
      return rejectWithValue(errorMessage);
    }
  }
);

export const uploadImage = createAsyncThunk(
  'upload/uploadImage',
  async (
    {
      file,
      folderId,
    }: {
      file: File;
      folderId?: number;
    },
    { rejectWithValue, dispatch }
  ) => {
    try {
      const response = await apiClient.uploadImage(file, folderId);

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Upload failed');
      }

      dispatch(setUploadProgress({ progress: 100, fileName: file.name, status: 'success' }));

      const images = Array.isArray(response.data) ? response.data : [response.data];
      return images as Image[];
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Upload failed';
      dispatch(setUploadProgress({ progress: 0, fileName: null, status: 'error' }));
      return rejectWithValue(errorMessage);
    }
  }
);

export const fetchImages = createAsyncThunk(
  'upload/fetchImages',
  async (
    {
      folderId,
      search = '',
      page = 1,
      perPage = 20,
    }: { folderId?: number; search?: string; page?: number; perPage?: number },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.getImages(page, perPage, folderId, search);

      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to fetch images');
      }

      const images = response.data.data || [];
      const pagination = response.data.pagination || {};

      return {
        images: images as Image[],
        total: pagination.total || images.length,
      };
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to fetch images'
      );
    }
  }
);

export const deleteImage = createAsyncThunk(
  'upload/deleteImage',
  async (imageId: number, { rejectWithValue }) => {
    try {
      const response = await apiClient.deleteImage(imageId);

      if (!response.success) {
        throw new Error(response.message || 'Failed to delete image');
      }

      return imageId;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to delete image'
      );
    }
  }
);

// Slice
const uploadSlice = createSlice({
  name: 'upload',
  initialState,
  reducers: {
    setUploadProgress: (state, action) => {
      state.currentUpload = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Upload Images
    builder
      .addCase(uploadImages.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(uploadImages.fulfilled, (state, action) => {
        state.loading = false;
        state.images.push(...action.payload);
        state.totalImages += action.payload.length;
        state.error = null;
      })
      .addCase(uploadImages.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Upload Image (single)
    builder
      .addCase(uploadImage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(uploadImage.fulfilled, (state, action) => {
        state.loading = false;
        state.images.push(...action.payload);
        state.totalImages += action.payload.length;
        state.error = null;
      })
      .addCase(uploadImage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Fetch Images
    builder
      .addCase(fetchImages.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchImages.fulfilled, (state, action) => {
        state.loading = false;
        state.images = action.payload.images;
        state.totalImages = action.payload.total;
        state.error = null;
      })
      .addCase(fetchImages.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Delete Image
    builder
      .addCase(deleteImage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteImage.fulfilled, (state, action) => {
        state.loading = false;
        state.images = state.images.filter((img) => img.id !== action.payload);
        state.totalImages = Math.max(0, state.totalImages - 1);
        state.error = null;
      })
      .addCase(deleteImage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { setUploadProgress, clearError } = uploadSlice.actions;
export default uploadSlice.reducer;
