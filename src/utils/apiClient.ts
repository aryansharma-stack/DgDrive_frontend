/**
 * API Client for DGDrive Backend
 * Handles all HTTP requests with authentication, error handling, and response formatting
 */

import { getCookie, setCookie } from './cookieManager';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://mobiyoung.com/dgdrive-backend/dgdrive-backend/public/api';

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: Record<string, string[]>;
}

class ApiClient {
  private baseURL: string = API_BASE_URL;

  /**
   * Get Authorization header with JWT token from cookies
   */
  private getAuthHeader(): Record<string, string> {
    const token = getCookie('access_token');
    return token
      ? {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      : {
          'Content-Type': 'application/json',
        };
  }

  /**
   * Handle API errors
   */
  private async handleError(response: Response): Promise<never> {
    let errorData: ApiResponse;

    try {
      errorData = await response.json();
    } catch {
      errorData = {
        success: false,
        message: `HTTP ${response.status}: ${response.statusText}`,
      };
    }

    const error = new Error(errorData.message || 'An error occurred') as Error & { status?: number; data?: ApiResponse<unknown> };
    error.status = response.status;
    error.data = errorData;
    throw error;
  }

  /**
   * Generic request method
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    retry: boolean = false
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseURL}${endpoint}`;
    const headers = { ...this.getAuthHeader(), ...options.headers };

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      if (response.status === 401 && !retry && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/refresh')) {
        try {
          const refreshResponse = await this.refreshToken();
          if (refreshResponse.success && refreshResponse.data) {
            const refreshData = refreshResponse.data as Record<string, unknown>;
            const newToken = (refreshData.access_token as string) || (refreshData.token as string);
            if (newToken) {
              setCookie('access_token', newToken);
              return this.request(endpoint, options, true);
            }
          }
        } catch {
          // ignore refresh failure and fall through to error handling
        }
      }

      await this.handleError(response);
    }

    const data: ApiResponse<T> = await response.json();
    return data;
  }

  // ==================== AUTH ENDPOINTS ====================

  async login(email: string, password: string) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async logout() {
    return this.request('/auth/logout', { method: 'POST' });
  }

  async refreshToken() {
    return this.request('/auth/refresh', { method: 'POST' });
  }

  async getCurrentUser() {
    return this.request('/auth/me', { method: 'GET' });
  }

  async forgotPassword(email: string) {
    return this.request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async resetPassword(email: string, token: string, password: string, passwordConfirmation: string) {
    return this.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, token, password, password_confirmation: passwordConfirmation }),
    });
  }

  // ==================== USER ENDPOINTS ====================

  async getUsers(page: number = 1, perPage: number = 10, search?: string) {
    const params = new URLSearchParams({ page: page.toString(), per_page: perPage.toString() });
    if (search) params.append('search', search);
    return this.request(`/users?${params}`);
  }

  async getUserById(id: number | string) {
    return this.request(`/users/${id}`);
  }

  async createUser(
    name: string,
    email: string,
    password: string,
    passwordConfirmation: string,
    role?: number | string,
    countryId?: number | string,
    stateId?: number | string,
    cityId?: number | string,
    villageId?: number | string
  ) {
    const body: Record<string, unknown> = {
      name,
      email,
      password,
      password_confirmation: passwordConfirmation,
    };
    if (role !== undefined) {
      // backend expects an integer role id
      body.role = role;
    }
    if (countryId !== undefined) {
      body.country_id = countryId;
    }
    if (stateId !== undefined) {
      body.state_id = stateId;
    }
    if (cityId !== undefined) {
      body.city_id = cityId;
    }
    if (villageId !== undefined) {
      body.village_id = villageId;
    }

    return this.request('/users', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async updateUser(id: number | string, data: { name?: string; email?: string; password?: string }) {
    return this.request(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteUser(id: number | string) {
    return this.request(`/users/${id}`, { method: 'DELETE' });
  }

  async assignRoleToUser(userId: number | string, role: string) {
    const numericId = typeof userId === 'string' ? parseInt(userId, 10) : userId;
    return this.request(`/users/${numericId}/assign-role`, {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
  }

  // ==================== ROLE ENDPOINTS ====================

  async getRoles(page: number = 1, perPage: number = 10) {
    const params = new URLSearchParams({ page: page.toString(), per_page: perPage.toString() });
    return this.request(`/roles?${params}`);
  }

  async getRoleById(id: number | string) {
    return this.request(`/roles/${id}`);
  }

  async createRole(name: string, description?: string) {
    const body: Record<string, unknown> = { name };
    if (description) body.description = description;
    return this.request('/roles', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async updateRole(id: number | string, data: { name?: string; description?: string }) {
    return this.request(`/roles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteRole(id: number | string) {
    return this.request(`/roles/${id}`, { method: 'DELETE' });
  }

  async assignPermissionToRole(roleId: number | string, permissions: string | string[]) {
    const permissionsArray = Array.isArray(permissions) ? permissions : [permissions];
    return this.request(`/roles/${roleId}/assign-permission`, {
      method: 'POST',
      body: JSON.stringify({ permissions: permissionsArray }),
    });
  }

  async removePermissionFromRole(roleId: number | string, permission: string) {
    return this.request(`/roles/${roleId}/remove-permission`, {
      method: 'POST',
      body: JSON.stringify({ permission }),
    });
  }

  // ==================== PERMISSION ENDPOINTS ====================

  async getPermissions() {
    return this.request('/permissions');
  }

  // Fetch roles and permissions available to the authenticated user
  async getAuthRolesPermissions() {
    return this.request('/auth/roles-permissions');
  }

  async createPermission(name: string, description?: string) {
    const body: Record<string, unknown> = { name };
    if (description) body.description = description;
    return this.request('/permissions', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async deletePermission(id: number | string) {
    return this.request(`/permissions/${id}`, { method: 'DELETE' });
  }

  // ==================== LOCATION ENDPOINTS ====================

  // Countries
  async getCountries() {
    return this.request('/locations/countries');
  }

  async createCountry(name: string, code: string) {
    return this.request('/locations/countries', {
      method: 'POST',
      body: JSON.stringify({ name, code }),
    });
  }

  async updateCountry(id: number | string, data: { name?: string; code?: string }) {
    return this.request(`/locations/countries/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteCountry(id: number | string) {
    return this.request(`/locations/countries/${id}`, { method: 'DELETE' });
  }

  // States
  async getStates(countryId?: number | string) {
    const url = countryId 
      ? `/locations/states?country_id=${countryId}`
      : '/locations/states';
    return this.request(url);
  }

  async createState(name: string, countryId: number | string) {
    return this.request('/locations/states', {
      method: 'POST',
      body: JSON.stringify({ name, country_id: countryId }),
    });
  }

  async updateState(id: number | string, data: { name?: string }) {
    return this.request(`/locations/states/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteState(id: number | string) {
    return this.request(`/locations/states/${id}`, { method: 'DELETE' });
  }

  // Cities
  async getCities(stateId?: number | string) {
    const url = stateId 
      ? `/locations/cities?state_id=${stateId}`
      : '/locations/cities';
    return this.request(url);
  }

  async createCity(name: string, stateId: number | string) {
    return this.request('/locations/cities', {
      method: 'POST',
      body: JSON.stringify({ name, state_id: stateId }),
    });
  }

  async updateCity(id: number | string, data: { name?: string }) {
    return this.request(`/locations/cities/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteCity(id: number | string) {
    return this.request(`/locations/cities/${id}`, { method: 'DELETE' });
  }

  // Villages
  async getVillages(cityId?: number | string) {
    const url = cityId 
      ? `/locations/villages?city_id=${cityId}`
      : '/locations/villages';
    return this.request(url);
  }

  async createVillage(name: string, cityId: number | string) {
    return this.request('/locations/villages', {
      method: 'POST',
      body: JSON.stringify({ name, city_id: cityId }),
    });
  }

  async updateVillage(id: number | string, data: { name?: string }) {
    return this.request(`/locations/villages/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteVillage(id: number | string) {
    return this.request(`/locations/villages/${id}`, { method: 'DELETE' });
  }

  // ==================== FOLDER ENDPOINTS ====================

  async getFolders(page: number = 1, perPage: number = 10, villageId?: number | string, search?: string) {
    const params = new URLSearchParams({ page: page.toString(), per_page: perPage.toString() });
    if (villageId) params.append('village_id', villageId.toString());
    if (search) params.append('search', search);
    return this.request(`/folders?${params}`);
  }

  async getFolderById(id: number | string) {
    return this.request(`/folders/${id}`);
  }

  async createFolder(name: string, villageId: number | string, parentId?: number | string) {
    const body: Record<string, unknown> = { name, village_id: villageId };
    if (parentId) body.parent_id = parentId;
    return this.request('/folders', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async updateFolder(id: number | string, name: string) {
    return this.request(`/folders/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name }),
    });
  }

  async deleteFolder(id: number | string) {
    return this.request(`/folders/${id}`, { method: 'DELETE' });
  }

  // ==================== IMAGE ENDPOINTS ====================

  /**
   * Upload images with automatic batching to prevent exceeding server limits
   * Server limits: 8MB per POST request
   * Batch size: ~6MB per request to account for form data overhead
   */
  async uploadImages(files: File[], folderId?: number | string, villageId?: number | string) {
    const MAX_BATCH_SIZE = 6 * 1024 * 1024; // 6MB per batch
    const token = getCookie('access_token') || '';

    // Split files into batches based on size
    const batches: File[][] = [];
    let currentBatch: File[] = [];
    let currentBatchSize = 0;

    for (const file of files) {
      if (currentBatchSize + file.size > MAX_BATCH_SIZE && currentBatch.length > 0) {
        batches.push(currentBatch);
        currentBatch = [];
        currentBatchSize = 0;
      }
      currentBatch.push(file);
      currentBatchSize += file.size;
    }

    if (currentBatch.length > 0) {
      batches.push(currentBatch);
    }

    // Upload batches sequentially and collect results
    const allResults: unknown[] = [];

    for (const batch of batches) {
      const formData = new FormData();

      batch.forEach((file) => {
        formData.append(`images[]`, file);
      });

      if (folderId) formData.append('folder_id', folderId.toString());
      if (villageId) formData.append('village_id', villageId.toString());

      const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
      };

      const response = await fetch(`${this.baseURL}/images/upload`, {
        method: 'POST',
        headers,
        body: formData,
      });

      if (!response.ok) {
        await this.handleError(response);
      }

      const result = await response.json() as unknown;
      if (result && typeof result === 'object' && result !== null) {
        const resultData = (result as { data?: unknown }).data;
        if (resultData) {
          allResults.push(...(Array.isArray(resultData) ? resultData : [resultData]));
        }
      }
    }

    // Return combined results
    return {
      success: true,
      data: allResults,
      message: `Successfully uploaded ${allResults.length} image(s)`,
    };
  }

  async uploadImage(file: File, folderId?: number | string) {
    return this.uploadImages([file], folderId);
  }

  async getImages(page: number = 1, perPage: number = 10, folderId?: number | string, search?: string) {
    const params = new URLSearchParams({ page: page.toString(), per_page: perPage.toString() });
    if (folderId) params.append('folder_id', folderId.toString());
    if (search) params.append('search', search);
    return this.request(`/images?${params}`);
  }

  async getImageById(id: number | string) {
    return this.request(`/images/${id}`);
  }

  async deleteImage(id: number | string) {
    return this.request(`/images/${id}`, { method: 'DELETE' });
  }

  // ==================== USER-VILLAGE MAPPING ====================
  async createUserVillage(userId: number | string, villageId: number | string) {
    const body: Record<string, unknown> = {
      user_id: typeof userId === 'string' ? Number(userId) : userId,
      village_id: typeof villageId === 'string' ? Number(villageId) : villageId,
    };

    return this.request('/user-villages', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }
}

// Export singleton instance
export const apiClient = new ApiClient();
export default apiClient;
