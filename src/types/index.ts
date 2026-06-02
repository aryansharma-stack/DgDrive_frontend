// User and Authentication Types
export enum Role {
  SUPER_ADMIN = 'super-admin',
  ADMIN = 'admin',
  MODERATOR = 'moderator',
  USER = 'user',
}

export enum Permission {
  READ = 'read',
  WRITE = 'write',
  DELETE = 'delete',
  MANAGE_USERS = 'manage_users',
  MANAGE_ROLES = 'manage_roles',
  UPLOAD_FILES = 'upload_files',
}

export interface User {
  id: string;
  email: string;
  displayName: string;
  avatar?: string;
  role: Role;
  permissions: string[];
  country_id?: number;
  state_id?: number;
  city_id?: number;
  village_id?: number;
  country?: Country;
  state?: State;
  city?: City;
  village?: Village;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

// Location Types
export interface Country {
  id: number;
  name: string;
  code: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface State {
  id: number;
  name: string;
  country_id: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface City {
  id: number;
  name: string;
  state_id: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Village {
  id: number;
  name: string;
  city_id: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

// File and Folder Types
export interface Folder {
  id: number;
  name: string;
  village_id: number;
  parent_id?: number | null;
  location_path?: string;
  path?: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  village?: Village;
  parent?: Folder | null;
  children?: Folder[];
  images?: Image[];
}

export interface Image {
  id: number;
  filename: string;
  original_name: string;
  path: string;
  url: string;
  mime_type: string;
  size: number;
  width?: number;
  height?: number;
  size_human?: string;
  folder_id?: number | null;
  uploaded_by: number;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  folder?: Folder;
  uploader?: {
    id: number;
    name: string;
    email: string;
    role?: string;
  };
}

// Upload Progress Type
export interface UploadProgress {
  fileId: string;
  filename: string;
  progress: number;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
  uploadedBytes: number;
  totalBytes: number;
}

// Dashboard Statistics Type
export interface DashboardStats {
  totalUsers: number;
  totalFiles: number;
  totalStorage: number;
  storageUsed: number;
  recentUploads: number;
  activeUsers: number;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
  timestamp: string;
}

export interface ErrorResponse {
  success: false;
  error: string;
  code?: string;
  details?: Record<string, unknown>;
  timestamp: string;
}

// Authentication API Response
export interface AuthResponse {
  user: User;
  token: string;
  expiresIn: number;
}

// File Operation Response
export interface FileUploadResponse {
  image: Image;
  url: string;
}

// Folder Operation Response
export interface FolderResponse {
  folder: Folder;
  itemCount: number;
}
