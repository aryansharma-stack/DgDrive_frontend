import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MainLayout } from '../layouts/index';
import { Breadcrumb, Card, CardBody, CardHeader } from '../components/index';
import { useAuth, usePermissions } from '../hooks/useAuth';
import { apiClient } from '../utils/apiClient';
import { Permission, Role, User, Village, Image as AppImage, ApiResponse } from '../types/index';

interface DashboardMetric {
  totalUsers: number;
  activeUsers: number;
  totalVillages: number;
  totalFiles: number;
  storageUsedBytes: number;
  assignedVillageCount: number;
  assignedVillages: string[];
  recentUploads: RecentUploadItem[];
}

interface RecentUploadItem {
  id: string;
  originalName: string;
  uploadedAt: string;
  villageName: string;
  sizeBytes: number;
}

interface ActivityItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  category: 'upload' | 'profile' | 'system';
}

const DEFAULT_METRICS: DashboardMetric = {
  totalUsers: 0,
  activeUsers: 0,
  totalVillages: 0,
  totalFiles: 0,
  storageUsedBytes: 0,
  assignedVillageCount: 0,
  assignedVillages: [],
  recentUploads: [],
};

const roleDisplayName: Record<Role, string> = {
  [Role.SUPER_ADMIN]: 'Super Admin',
  [Role.ADMIN]: 'Admin',
  [Role.MODERATOR]: 'Moderator',
  [Role.USER]: 'User',
};

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
};

const formatDate = (date: string): string =>
  new Date(date).toLocaleString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

const formatTime = (date: string): string =>
  new Date(date).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

const safeArray = <T,>(response?: ApiResponse): T[] => {
  if (!response || !response.success) return [];
  const data = response.data;

  if (Array.isArray(data)) return data as T[];

  if (data && typeof data === 'object' && 'data' in data) {
    const nested = (data as { data?: unknown }).data;
    if (Array.isArray(nested)) return nested as T[];
  }

  return [];
};

const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { permissions, hasPermission, hasAnyPermission, isSuperAdmin, isAdmin } = usePermissions();
  const [metrics, setMetrics] = useState<DashboardMetric>(DEFAULT_METRICS);
  const [activityItems, setActivityItems] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const assignedVillageIds = useMemo<number[]>(() => {
    const ids = new Set<number>();
    if (user?.village_id) ids.add(user.village_id);
    if (user?.village?.id) ids.add(user.village.id);
    return Array.from(ids);
  }, [user]);

  const assignedVillageNames = useMemo<string[]>(() => {
    const names = new Set<string>();
    if (user?.village?.name) names.add(user.village.name);
    if (user?.village_id && !user?.village?.name) names.add(`Village ${user.village_id}`);
    return Array.from(names);
  }, [user]);

  const isSuperAdminUser = useMemo(() => isSuperAdmin(), [isSuperAdmin]);

  useEffect(() => {
    const loadDashboard = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const [usersResponse, villagesResponse, imagesResponse] = await Promise.all([
          apiClient.getUsers(1, 1000),
          apiClient.getVillages(),
          apiClient.getImages(1, 100),
        ]);

        const users = safeArray<User>(usersResponse);
        const villages = safeArray<Village>(villagesResponse);
        const images = safeArray<AppImage>(imagesResponse) as (AppImage & { village_id?: number })[];

        const filteredUsers = isSuperAdminUser
          ? users
          : users.filter((item) => assignedVillageIds.includes(item.village_id ?? item.village?.id ?? -1));

        const filteredVillages = isSuperAdminUser ? villages : villages.filter((item) => assignedVillageIds.includes(item.id));

        const filteredImages = isSuperAdminUser
          ? images
          : images.filter((item) => {
              const villageId = item.village_id ?? (item.folder?.village?.id as number | undefined);
              return villageId !== undefined && assignedVillageIds.includes(villageId);
            });

        const recentUploads = filteredImages
          .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
          .slice(0, 5)
          .map((upload) => ({
            id: upload.id.toString(),
            originalName: upload.original_name,
            uploadedAt: upload.created_at,
            villageName: upload.folder?.village?.name || `Village ${upload.village_id ?? 'N/A'}`,
            sizeBytes: upload.size ?? 0,
          }));

        const newMetrics: DashboardMetric = {
          totalUsers: filteredUsers.length,
          activeUsers: filteredUsers.filter((item) => item.isActive).length,
          totalVillages: filteredVillages.length,
          totalFiles: filteredImages.length,
          storageUsedBytes: filteredImages.reduce((sum, image) => sum + (image.size ?? 0), 0),
          assignedVillageCount: assignedVillageIds.length,
          assignedVillages: assignedVillageNames,
          recentUploads,
        };

        const timeline: ActivityItem[] = [];

        if (recentUploads.length > 0) {
          recentUploads.forEach((upload) => {
            timeline.push({
              id: `upload-${upload.id}`,
              title: 'File uploaded',
              description: `${upload.originalName} in ${upload.villageName}`,
              timestamp: upload.uploadedAt,
              category: 'upload',
            });
          });
        }

        if (user?.createdAt) {
          timeline.push({
            id: 'profile-created',
            title: 'Account created',
            description: `Welcome ${user.displayName || user.email}`,
            timestamp: user.createdAt,
            category: 'profile',
          });
        }

        if (!isSuperAdminUser && assignedVillageNames.length > 0) {
          timeline.push({
            id: 'assigned-village',
            title: 'Village access set',
            description: `Assigned to ${assignedVillageNames.join(', ')}`,
            timestamp: new Date().toISOString(),
            category: 'system',
          });
        }

        setMetrics(newMetrics);
        setActivityItems(timeline.slice(0, 6));
      } catch (err) {
        console.error('Dashboard load error:', err);
        setError('Unable to load dashboard data. Please refresh the page.');
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [user, assignedVillageIds, assignedVillageNames, isSuperAdminUser]);

  const dashboardSummary = useMemo(() => {
    if (!user) return 'Monitor your operational metrics, access control, and recent activity from one place.';

    if (isSuperAdminUser) {
      return 'Enterprise overview with village-wide usage, user activity, and system operations.';
    }

    if (isAdmin()) {
      return 'Manage your assigned villages, users, and last uploads with clear operational visibility.';
    }

    return 'Quickly access your profile, assigned villages, files, and latest uploads in one place.';
  }, [user, isSuperAdminUser, isAdmin]);

  const actionCards = useMemo(
    () => [
      {
        title: 'Manage Users',
        description: 'Create, assign, and manage access for user accounts.',
        to: '/users',
        available: hasPermission(Permission.MANAGE_USERS) || isSuperAdminUser,
        variant: 'from-sky-500 to-indigo-500',
      },
      {
        title: 'Manage Roles',
        description: 'Review roles, permissions, and access policies.',
        to: '/roles',
        available: hasPermission(Permission.MANAGE_ROLES) || isSuperAdminUser,
        variant: 'from-emerald-500 to-teal-500',
      },
      {
        title: 'Manage Permissions',
        description: 'Configure permission sets and access rules.',
        to: '/permissions',
        available: hasPermission(Permission.MANAGE_ROLES) || isSuperAdminUser,
        variant: 'from-violet-500 to-fuchsia-500',
      },
      {
        title: 'Upload Files',
        description: 'Add new documents and images to your assigned villages.',
        to: '/upload',
        available: hasPermission(Permission.UPLOAD_FILES) || hasAnyPermission([Permission.MANAGE_USERS, Permission.MANAGE_ROLES]),
        variant: 'from-orange-500 to-amber-500',
      },
    ], [hasPermission, hasAnyPermission, isSuperAdminUser]
  );

  const headerUserName = user?.displayName || user?.email || 'User';
  const headerRole = user?.role ? roleDisplayName[user.role] : 'User';
  const currentDate = formatDate(new Date().toISOString());

  return (
    <MainLayout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Hero Banner with Summary Cards */}
          <div className="mb-10">
            <div className="relative rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-950 px-8 py-12 shadow-2xl shadow-slate-900/20 text-white overflow-hidden">
              {/* Decorative Elements */}
              <div className="absolute top-0 right-0 -mt-16 -mr-16 w-64 h-64 bg-gradient-to-br from-indigo-500/10 to-transparent rounded-full blur-3xl" />
              <div className="absolute bottom-0 left-1/3 -mb-16 w-72 h-72 bg-gradient-to-tr from-cyan-500/10 to-transparent rounded-full blur-3xl" />

              <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
                {/* Left Section: Welcome Content */}
                <div className="flex-1 max-w-2xl">
                  <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-300 mb-3">Welcome Back</p>
                  <h1 className="text-5xl sm:text-6xl font-bold tracking-tight mb-4">{headerUserName}</h1>
                  <p className="text-lg text-slate-300 leading-relaxed mb-6">{dashboardSummary}</p>
                  <div className="flex flex-wrap gap-3">
                    <span className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-sm px-4 py-2 text-sm font-semibold text-slate-100 border border-white/20">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      {headerRole}
                    </span>
                    <span className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-sm px-4 py-2 text-sm font-semibold text-slate-100 border border-white/20">
                      <span className="w-2 h-2 rounded-full bg-blue-400" />
                      {currentDate}
                    </span>
                  </div>
                </div>

                {/* Right Section: Quick Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1 mt-6 lg:mt-0">
                  <div className="rounded-2xl bg-white/10 backdrop-blur-xl px-6 py-5 border border-white/20 shadow-lg shadow-black/10">
                    <p className="text-sm font-semibold uppercase tracking-[0.15em] text-slate-300 mb-3">Assigned Villages</p>
                    <p className="text-4xl font-bold text-white">{metrics.assignedVillageCount}</p>
                    <p className="text-xs text-slate-400 mt-2">Your access regions</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 backdrop-blur-xl px-6 py-5 border border-white/20 shadow-lg shadow-black/10">
                    <p className="text-sm font-semibold uppercase tracking-[0.15em] text-slate-300 mb-3">Total Files</p>
                    <p className="text-4xl font-bold text-white">{loading ? '—' : metrics.totalFiles}</p>
                    <p className="text-xs text-slate-400 mt-2">Documents & media</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 backdrop-blur-xl px-6 py-5 border border-white/20 shadow-lg shadow-black/10">
                    <p className="text-sm font-semibold uppercase tracking-[0.15em] text-slate-300 mb-3">Storage Used</p>
                    <p className="text-4xl font-bold text-white">{loading ? '—' : formatBytes(metrics.storageUsedBytes)}</p>
                    <p className="text-xs text-slate-400 mt-2">Content footprint</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4">
              <Breadcrumb items={[{ label: 'Dashboard' }]} />
            </div>
          </div>

          {/* Error Alert */}
          {error && (
            <Card className="mb-8 border-red-200 bg-red-50/50">
              <CardBody>
                <p className="text-sm font-semibold text-red-700">{error}</p>
              </CardBody>
            </Card>
          )}

          {/* KPI Metrics Section */}
          <section className="mb-10">
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              <StatCard
                title="Total Users"
                value={loading ? 'Loading...' : metrics.totalUsers.toLocaleString()}
                label="People with access"
                icon="👥"
                gradient="from-sky-500 to-indigo-500"
              />
              <StatCard
                title="Active Users"
                value={loading ? 'Loading...' : metrics.activeUsers.toLocaleString()}
                label="Currently active"
                icon="✅"
                gradient="from-emerald-500 to-teal-500"
              />
              <StatCard
                title="Total Villages"
                value={loading ? 'Loading...' : metrics.totalVillages.toLocaleString()}
                label="Village coverage"
                icon="🏘️"
                gradient="from-violet-500 to-fuchsia-500"
              />
              <StatCard
                title="Total Files"
                value={loading ? 'Loading...' : metrics.totalFiles.toLocaleString()}
                label="Documents and media"
                icon="📁"
                gradient="from-orange-400 to-amber-500"
              />
              <StatCard
                title="Storage Used"
                value={loading ? 'Loading...' : formatBytes(metrics.storageUsedBytes)}
                label="Content footprint"
                icon="💾"
                gradient="from-cyan-500 to-sky-500"
              />
            </div>
          </section>

          {/* Quick Actions & Profile Summary */}
          <section className="mb-10">
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <QuickActionsCard
                  title={isSuperAdminUser ? 'Executive Actions' : 'Quick Actions'}
                  description="Shortcuts to your most important tools"
                  actions={actionCards}
                  loading={loading}
                />
              </div>
              <div>
                <UserInfoCard
                  user={user}
                  assignedVillages={metrics.assignedVillages}
                  loading={loading}
                />
              </div>
            </div>
          </section>

          {/* Recent Activity - Full Width */}
          <section className="mb-10">
            <RecentActivityCard activityItems={activityItems} loading={loading} />
          </section>

          {/* Village Access & Permissions */}
          <section className="mb-10">
            <div className="grid gap-6 lg:grid-cols-2">
              <VillageCard assignedVillages={metrics.assignedVillages} loading={loading} />
              <PermissionsCard permissions={permissions} loading={loading} />
            </div>
          </section>

          {/* System Overview */}
          <section>
            <SystemOverviewCards loading={loading} />
          </section>
        </div>
      </div>
    </MainLayout>
  );
};


interface StatCardProps {
  title: string;
  value: string;
  label: string;
  icon: string;
  gradient: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, label, icon, gradient }) => (
  <Card className={`h-full overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-br ${gradient} text-white group`}>
    <CardBody className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/70 group-hover:text-white/90 transition-colors">{title}</p>
          <p className="mt-4 text-4xl font-bold leading-tight">{value}</p>
          <p className="mt-3 text-sm text-white/60 group-hover:text-white/75 transition-colors font-medium">{label}</p>
        </div>
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm text-3xl shadow-lg group-hover:bg-white/25 transition-all">
          {icon}
        </div>
      </div>
    </CardBody>
  </Card>
);

interface QuickActionCardProps {
  title: string;
  description: string;
  actions: Array<{
    title: string;
    description: string;
    to: string;
    available: boolean;
    variant: string;
  }>;
  loading: boolean;
}

const QuickActionsCard: React.FC<QuickActionCardProps> = ({ title, description, actions, loading }) => (
  <Card className="h-full overflow-hidden border border-slate-200/50 shadow-md hover:shadow-lg transition-shadow">
    <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-slate-100/50">
      <div>
        <h2 className="text-xl font-bold text-slate-900">{title}</h2>
        <p className="text-sm text-slate-600 mt-1">{description}</p>
      </div>
    </CardHeader>
    <CardBody className="space-y-3 p-6">
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-24 rounded-2xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {actions.filter((action) => action.available).map((action) => (
            <Link
              key={action.title}
              to={action.to}
              className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br ${action.variant} px-4 py-4 text-white shadow-lg transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5 hover:scale-105 border border-white/20`}
            >
              <div className="relative flex flex-col gap-2">
                <p className="font-bold text-sm leading-tight">{action.title}</p>
                <p className="text-xs opacity-80 line-clamp-2">{action.description}</p>
                <span className="absolute top-2 right-2 text-lg opacity-40 group-hover:opacity-60 transition-opacity">→</span>
              </div>
            </Link>
          ))}
          {actions.filter((action) => action.available).length === 0 && (
            <p className="col-span-2 text-sm text-slate-500 text-center py-4">No actions available for your permission set.</p>
          )}
        </div>
      )}
    </CardBody>
  </Card>
);

interface UserInfoCardProps {
  user: User | null;
  assignedVillages: string[];
  loading: boolean;
}

const UserInfoCard: React.FC<UserInfoCardProps> = ({ user, assignedVillages, loading }) => (
  <Card className="h-full overflow-hidden border border-slate-200/50 shadow-md hover:shadow-lg transition-shadow">
    <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-slate-100/50">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Profile Summary</h2>
        <p className="text-sm text-slate-600 mt-1">Your account details</p>
      </div>
    </CardHeader>
    <CardBody className="space-y-3 p-6">
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-12 rounded-xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 p-4 border border-blue-200/50">
            <p className="text-xs font-bold uppercase tracking-[0.1em] text-slate-600">Name</p>
            <p className="mt-2 text-lg font-semibold text-slate-900">{user?.displayName || user?.email}</p>
          </div>
          <div className="rounded-xl bg-gradient-to-br from-violet-50 to-purple-50 p-4 border border-violet-200/50">
            <p className="text-xs font-bold uppercase tracking-[0.1em] text-slate-600">Email</p>
            <p className="mt-2 text-sm font-semibold text-slate-900 truncate">{user?.email}</p>
          </div>
          <div className="rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 p-4 border border-emerald-200/50">
            <p className="text-xs font-bold uppercase tracking-[0.1em] text-slate-600">Villages</p>
            <p className="mt-2 text-sm font-semibold text-slate-900">{assignedVillages.length > 0 ? assignedVillages.length : '0'}</p>
            {assignedVillages.length > 0 && (
              <p className="text-xs text-slate-500 mt-2">{assignedVillages.join(', ')}</p>
            )}
          </div>
        </div>
      )}
    </CardBody>
  </Card>
);

interface VillageCardProps {
  assignedVillages: string[];
  loading: boolean;
}

const VillageCard: React.FC<VillageCardProps> = ({ assignedVillages, loading }) => (
  <Card className="overflow-hidden border border-slate-200/50 shadow-md hover:shadow-lg transition-shadow">
    <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-slate-100/50">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Village Access</h2>
        <p className="text-sm text-slate-600 mt-1">Your assigned villages</p>
      </div>
    </CardHeader>
    <CardBody className="p-6">
      {loading ? (
        <div className="space-y-2">
          {[1, 2].map((item) => (
            <div key={item} className="h-14 rounded-xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : assignedVillages.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 px-6 py-12 text-center">
          <p className="text-3xl mb-3">🏘️</p>
          <p className="font-semibold text-slate-700">No Village Assignments</p>
          <p className="text-sm text-slate-500 mt-1">You currently have no village assignments. Contact your administrator.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {assignedVillages.map((village) => (
            <div key={village} className="group relative overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-r from-slate-50 to-white p-4 shadow-sm hover:shadow-md transition-all hover:border-slate-300">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-xl">📍</span>
                  <div>
                    <p className="font-semibold text-slate-900">{village}</p>
                    <p className="text-xs text-slate-500 mt-0.5">Accessible village</p>
                  </div>
                </div>
                <span className="text-slate-400 group-hover:text-slate-600 transition-colors">→</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </CardBody>
  </Card>
);

interface PermissionsCardProps {
  permissions: string[];
  loading: boolean;
}

const PermissionsCard: React.FC<PermissionsCardProps> = ({ permissions, loading }) => (
  <Card className="overflow-hidden border border-slate-200/50 shadow-md hover:shadow-lg transition-shadow">
    <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-slate-100/50">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Permissions</h2>
        <p className="text-sm text-slate-600 mt-1">{permissions.length} permission{permissions.length !== 1 ? 's' : ''} assigned</p>
      </div>
    </CardHeader>
    <CardBody className="p-6">
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-10 rounded-lg bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : permissions.length === 0 ? (
        <p className="text-sm text-slate-500 text-center py-4">No permissions assigned yet.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {permissions.map((permission) => (
            <span
              key={permission}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-slate-100 to-slate-50 border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:shadow-md transition-shadow"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
              {permission}
            </span>
          ))}
        </div>
      )}
    </CardBody>
  </Card>
);

interface RecentActivityCardProps {
  activityItems: ActivityItem[];
  loading: boolean;
}

const RecentActivityCard: React.FC<RecentActivityCardProps> = ({ activityItems, loading }) => (
  <Card className="overflow-hidden border border-slate-200/50 shadow-md hover:shadow-lg transition-shadow">
    <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-slate-100/50">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Recent Activity</h2>
        <p className="text-sm text-slate-600 mt-1">Latest events and updates</p>
      </div>
    </CardHeader>
    <CardBody className="p-6">
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((item) => (
            <div key={item} className="space-y-2 rounded-xl bg-slate-100 p-4 animate-pulse" />
          ))}
        </div>
      ) : activityItems.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 px-6 py-12 text-center">
          <p className="text-3xl mb-3">📝</p>
          <p className="font-semibold text-slate-700">No Recent Activity</p>
          <p className="text-sm text-slate-500 mt-1">Start uploading files or updating your profile to see activity here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {activityItems.map((item, idx) => (
            <div
              key={item.id}
              className="group relative overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-r from-slate-50 to-white p-4 shadow-sm hover:shadow-md transition-all hover:border-slate-300"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4 flex-1">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 text-lg flex-shrink-0 mt-0.5">
                    {item.category === 'upload' && '📤'}
                    {item.category === 'profile' && '👤'}
                    {item.category === 'system' && '⚙️'}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-slate-900">{item.title}</p>
                    <p className="text-sm text-slate-600 mt-1">{item.description}</p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-slate-400 whitespace-nowrap mt-1">{formatTime(item.timestamp)}</span>
              </div>
              {idx < activityItems.length - 1 && (
                <div className="absolute left-8 top-full h-4 w-0.5 bg-gradient-to-b from-slate-200 to-transparent" />
              )}
            </div>
          ))}
        </div>
      )}
    </CardBody>
  </Card>
);

const SystemOverviewCards: React.FC = () => (
  <div>
    <h2 className="text-2xl font-bold text-slate-900 mb-6">System Overview</h2>
    <div className="grid gap-6 md:grid-cols-3">
      <Card className="overflow-hidden border border-slate-200/50 shadow-md hover:shadow-lg transition-shadow">
        <CardBody className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.1em] text-slate-600">Data Visibility</p>
              <p className="mt-3 text-base text-slate-700 leading-relaxed">Your data is filtered to your assigned villages. Contact an administrator to update your access.</p>
            </div>
            <span className="text-3xl">👁️</span>
          </div>
        </CardBody>
      </Card>
      <Card className="overflow-hidden border border-slate-200/50 shadow-md hover:shadow-lg transition-shadow">
        <CardBody className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.1em] text-slate-600">Access Control</p>
              <p className="mt-3 text-base text-slate-700 leading-relaxed">Actions are rendered based on your permissions and role. Only allowed modules appear.</p>
            </div>
            <span className="text-3xl">🔐</span>
          </div>
        </CardBody>
      </Card>
      <Card className="overflow-hidden border border-slate-200/50 shadow-md hover:shadow-lg transition-shadow">
        <CardBody className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.1em] text-slate-600">File Management</p>
              <p className="mt-3 text-base text-slate-700 leading-relaxed">Upload, organize, and manage your files securely across all your assigned villages.</p>
            </div>
            <span className="text-3xl">📁</span>
          </div>
        </CardBody>
      </Card>
    </div>
  </div>
);


export default DashboardPage;
