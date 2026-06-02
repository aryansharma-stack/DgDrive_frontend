import React, { useState, useEffect, useMemo } from 'react';
import { MainLayout } from '../layouts/index';
import { Breadcrumb } from '../components/index';
import { usePermissions } from '../hooks/useAuth';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import {
  fetchAllRoles,
  createRole,
  updateRole,
  deleteRole,
  Role,
  assignPermissionToRole,
  removePermissionFromRole,
  fetchRoleById,
} from '../redux/slices/roleSlice';
import { fetchAllPermissions } from '../redux/slices/permissionSlice';
import { sidebarNavigation } from '../config/sidebarConfig';

interface RoleFormData {
  name: string;
  description: string;
}

interface Permission {
  id: string;
  name: string;
  category?: string;
}

interface SidebarItem {
  id: string;
  label: string;
  description?: string;
  permissions?: string[];
  icon?: string;
}

const RolesPage: React.FC = () => {
  const { isSuperAdmin } = usePermissions();
  const dispatch = useAppDispatch();
  const { roles, loading: isLoading, error } = useAppSelector((state) => state.role);
  const { permissions } = useAppSelector((state) => state.permission);
  
  const [showDrawer, setShowDrawer] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [selectedPermissions, setSelectedPermissions] = useState<Set<string>>(new Set());
  const [selectedSidebarItems, setSelectedSidebarItems] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedPermissions, setExpandedPermissions] = useState<Set<string>>(new Set());
  const [formData, setFormData] = useState<RoleFormData>({
    name: '',
    description: '',
  });

  const canAccess = isSuperAdmin();

  useEffect(() => {
    if (!canAccess) return;
    dispatch(fetchAllRoles({ page: 1, perPage: 100 }));
    dispatch(fetchAllPermissions());
  }, [dispatch, canAccess]);

  // Filter roles based on search
  const filteredRoles = useMemo(() => {
    return roles.filter((role) =>
      role.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      role.description?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [roles, searchTerm]);

  // Group permissions by category
  const groupedPermissions = useMemo(() => {
    const groups: { [key: string]: Permission[] } = {};
    permissions.forEach((perm) => {
      const category = perm.category || 'Other';
      if (!groups[category]) groups[category] = [];
      groups[category].push(perm);
    });
    return groups;
  }, [permissions]);

  // Calculate statistics
  const stats = {
    totalRoles: roles.length,
    totalPermissions: permissions.length,
    activeRoles: roles.length,
    lastUpdated: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
  };

  // Check permissions
  if (!canAccess) {
    return (
      <MainLayout>
        <div className="min-h-screen bg-gray-50">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="rounded-lg border border-red-200 bg-red-50 p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100">
                  <svg className="h-6 w-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4v2m0 0v2m0-6v0" />
                  </svg>
                </div>
                <p className="text-sm font-medium text-red-800">You don't have permission to access this page</p>
              </div>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handlePermissionChange = (permissionId: string) => {
    const newSelected = new Set(selectedPermissions);
    if (newSelected.has(permissionId)) {
      newSelected.delete(permissionId);
    } else {
      newSelected.add(permissionId);
    }
    setSelectedPermissions(newSelected);
  };

  const handleSidebarAccessChange = (itemId: string) => {
    const newSelectedSidebarItems = new Set(selectedSidebarItems);
    const item = sidebarNavigation.find((nav) => nav.id === itemId);
    if (!item || !item.permissions) return;

    const updatedPermissions = new Set(selectedPermissions);
    if (newSelectedSidebarItems.has(itemId)) {
      newSelectedSidebarItems.delete(itemId);
      item.permissions.forEach((permission) => updatedPermissions.delete(permission));
    } else {
      newSelectedSidebarItems.add(itemId);
      item.permissions.forEach((permission) => updatedPermissions.add(permission));
    }

    setSelectedPermissions(updatedPermissions);
    setSelectedSidebarItems(newSelectedSidebarItems);
  };

  const handleAddRole = () => {
    setEditingRole(null);
    setFormData({
      name: '',
      description: '',
    });
    setSelectedPermissions(new Set());
    setSelectedSidebarItems(new Set());
    setExpandedPermissions(new Set());
    setShowDrawer(true);
  };

  const handleEditRole = async (role: Role) => {
    try {
      const fullRoleData = await dispatch(fetchRoleById(role.id)).unwrap();
      
      setEditingRole(fullRoleData);
      setFormData({
        name: fullRoleData.name,
        description: fullRoleData.description || '',
      });

      const permissionsSet = new Set(fullRoleData.permissions || []);
      setSelectedPermissions(new Set(permissionsSet));

      const sidebarSelected = new Set(
        sidebarNavigation
          .filter((item) => item.permissions?.some((permission) => permissionsSet.has(permission)))
          .map((item) => item.id)
      );
      setSelectedSidebarItems(sidebarSelected);
      setShowDrawer(true);
    } catch (err) {
      console.error('Error fetching role details:', err);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      let roleId: string;
      const currentRolePermissions = new Set(editingRole?.permissions || []);
      const targetPermissions = new Set(selectedPermissions);

      if (editingRole) {
        await dispatch(
          updateRole({
            roleId: editingRole.id,
            updates: {
              name: formData.name,
              description: formData.description,
            },
          })
        ).unwrap();
        roleId = editingRole.id;
      } else {
        const result = await dispatch(
          createRole({
            name: formData.name,
            description: formData.description,
          })
        ).unwrap();
        roleId = result.id;
      }

      const permissionsToAdd = Array.from(targetPermissions).filter((permission) => !currentRolePermissions.has(permission));
      const permissionsToRemove = Array.from(currentRolePermissions).filter((permission) => !targetPermissions.has(permission));

      if (permissionsToAdd.length > 0) {
        await dispatch(
          assignPermissionToRole({
            roleId,
            permission: permissionsToAdd,
          })
        ).unwrap();
      }

      for (const permission of permissionsToRemove) {
        try {
          await dispatch(
            removePermissionFromRole({
              roleId,
              permission,
            })
          ).unwrap();
        } catch (err) {
          console.warn('Could not remove permission:', permission, err);
        }
      }

      setShowDrawer(false);
      dispatch(fetchAllRoles({ page: 1, perPage: 100 }));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to save role';
      console.error('Error saving role:', errorMessage);
    }
  };

  const handleDeleteRole = async (roleId: string) => {
    if (!window.confirm('Are you sure you want to delete this role? This action cannot be undone.')) {
      return;
    }

    try {
      await dispatch(deleteRole(roleId)).unwrap();
      dispatch(fetchAllRoles({ page: 1, perPage: 100 }));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete role';
      console.error('Error deleting role:', errorMessage);
    }
  };

  return (
    <MainLayout>
      <div className="min-h-screen bg-gray-50">
        {/* Page Header */}
        <div className="border-b border-gray-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            {/* Breadcrumb */}
            <div className="mb-6">
              <Breadcrumb
                items={[
                  { label: 'Dashboard', to: '/dashboard' },
                  { label: 'Roles Management' },
                ]}
              />
            </div>

            {/* Header Content */}
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex-1">
                <h1 className="text-3xl font-bold tracking-tight text-gray-900">Roles Management</h1>
                <p className="mt-1 text-sm text-gray-600">
                  Manage system roles, permissions, and access control for your organization
                </p>
              </div>
              <button
                onClick={handleAddRole}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Create Role
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {/* Statistics Section */}
          <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Total Roles"
              value={stats.totalRoles}
              icon="👥"
            />
            <StatCard
              title="Total Permissions"
              value={stats.totalPermissions}
              icon="🔐"
            />
            <StatCard
              title="Active Roles"
              value={stats.activeRoles}
              icon="✓"
            />
            <StatCard
              title="Last Updated"
              value={stats.lastUpdated}
              icon="📅"
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-red-100">
                <svg className="h-5 w-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4v.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-sm font-medium text-red-800">{error}</p>
            </div>
          )}

          {/* Search Bar */}
          <div className="mb-6 rounded-lg border border-gray-200 bg-white p-4">
            <div className="relative">
              <svg className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search roles by name or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white pl-10 pr-4 py-2.5 text-sm text-gray-900 placeholder-gray-500 transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Roles Table Container */}
          <div className="rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
            {/* Table Header */}
            <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
              <h3 className="text-sm font-semibold text-gray-900">
                {filteredRoles.length} {filteredRoles.length === 1 ? 'Role' : 'Roles'}
              </h3>
            </div>

            {/* Table Content */}
            {isLoading ? (
              <SkeletonTableLoader />
            ) : filteredRoles.length === 0 ? (
              <EmptyStateRoles onAdd={handleAddRole} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="sticky top-0 border-b border-gray-200 bg-white">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-700">Role Name</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-700">Description</th>
                      <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider text-gray-700">Permissions</th>
                      <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider text-gray-700">Access</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-700">Created</th>
                      <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredRoles.map((role, idx) => (
                      <tr
                        key={role.id}
                        className={`transition-colors hover:bg-blue-50 ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
                      >
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700">
                            {role.name}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-600">{role.description || '—'}</span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center justify-center rounded-full bg-purple-50 px-3 py-1 text-sm font-semibold text-purple-700">
                            {role.permissions?.length || 0}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center justify-center rounded-full bg-green-50 px-3 py-1 text-sm font-semibold text-green-700">
                            {sidebarNavigation.filter((item) =>
                              item.permissions?.some((perm) => role.permissions?.includes(perm))
                            ).length}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {role.createdAt
                            ? new Date(role.createdAt).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })
                            : '—'}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <ActionMenu role={role} onEdit={handleEditRole} onDelete={handleDeleteRole} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Drawer */}
        {showDrawer && (
          <RoleDrawer
            isOpen={showDrawer}
            onClose={() => setShowDrawer(false)}
            isEditing={!!editingRole}
            formData={formData}
            onFormChange={handleFormChange}
            onSubmit={handleSubmitForm}
            selectedPermissions={selectedPermissions}
            onPermissionChange={handlePermissionChange}
            selectedSidebarItems={selectedSidebarItems}
            onSidebarAccessChange={handleSidebarAccessChange}
            sidebarNavigation={sidebarNavigation}
            groupedPermissions={groupedPermissions}
            expandedPermissions={expandedPermissions}
            setExpandedPermissions={setExpandedPermissions}
          />
        )}
      </div>
    </MainLayout>
  );
};

// Component: Statistics Card
interface StatCardProps {
  title: string;
  value: string | number;
  icon: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon }) => (
  <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-600">{title}</p>
        <p className="mt-2 text-2xl font-bold text-gray-900">{value}</p>
      </div>
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50 text-xl">
        {icon}
      </div>
    </div>
  </div>
);

// Component: Skeleton Loader
const SkeletonTableLoader: React.FC = () => (
  <div className="divide-y divide-gray-200">
    {[...Array(5)].map((_, idx) => (
      <div key={idx} className="flex items-center gap-4 px-6 py-4">
        <div className="h-4 w-32 flex-shrink-0 animate-pulse rounded bg-gray-200"></div>
        <div className="flex flex-1 gap-4">
          <div className="h-4 w-48 animate-pulse rounded bg-gray-200"></div>
          <div className="h-4 w-20 animate-pulse rounded bg-gray-200"></div>
        </div>
      </div>
    ))}
  </div>
);

// Component: Empty State
interface EmptyStateRolesProps {
  onAdd: () => void;
}

const EmptyStateRoles: React.FC<EmptyStateRolesProps> = ({ onAdd }) => (
  <div className="flex flex-col items-center justify-center px-6 py-16 sm:py-24">
    <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-gray-100">
      <svg className="h-8 w-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
      </svg>
    </div>
    <h3 className="mt-4 text-lg font-semibold text-gray-900">No roles found</h3>
    <p className="mt-1 text-sm text-gray-600">Get started by creating your first role</p>
    <button
      onClick={onAdd}
      className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700"
    >
      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
      </svg>
      Create Role
    </button>
  </div>
);

// Component: Action Menu
interface ActionMenuProps {
  role: Role;
  onEdit: (role: Role) => void;
  onDelete: (roleId: string) => void;
}

const ActionMenu: React.FC<ActionMenuProps> = ({ role, onEdit, onDelete }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
        title="More actions"
      >
        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 8a2 2 0 110-4 2 2 0 010 4zM12 14a2 2 0 110-4 2 2 0 010 4zM12 20a2 2 0 110-4 2 2 0 010 4z" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 z-10 mt-1 w-40 rounded-lg border border-gray-200 bg-white shadow-lg">
          <button
            onClick={() => {
              onEdit(role);
              setIsOpen(false);
            }}
            className="block w-full px-4 py-2 text-left text-sm text-gray-700 transition-colors hover:bg-gray-50 first:rounded-t-lg"
            title="Edit role"
          >
            ✎ Edit Role
          </button>
          <button
            onClick={() => {
              onDelete(role.id);
              setIsOpen(false);
            }}
            className="block w-full px-4 py-2 text-left text-sm text-red-700 transition-colors hover:bg-red-50 last:rounded-b-lg"
            title="Delete role"
          >
            🗑 Delete
          </button>
        </div>
      )}
    </div>
  );
};

// Component: Right Drawer for Role Editing
interface RoleDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  isEditing: boolean;
  formData: RoleFormData;
  onFormChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
  selectedPermissions: Set<string>;
  onPermissionChange: (permissionId: string) => void;
  selectedSidebarItems: Set<string>;
  onSidebarAccessChange: (itemId: string) => void;
  sidebarNavigation: SidebarItem[];
  groupedPermissions: { [key: string]: Permission[] };
  expandedPermissions: Set<string>;
  setExpandedPermissions: (expanded: Set<string>) => void;
}

const RoleDrawer: React.FC<RoleDrawerProps> = ({
  isOpen,
  onClose,
  isEditing,
  formData,
  onFormChange,
  onSubmit,
  selectedPermissions,
  onPermissionChange,
  selectedSidebarItems,
  onSidebarAccessChange,
  sidebarNavigation,
  groupedPermissions,
  expandedPermissions,
  setExpandedPermissions,
}) => {
  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 z-40 bg-black/50" onClick={onClose}></div>

      {/* Drawer */}
      <div className="fixed inset-y-0 right-0 z-50 w-full max-w-2xl overflow-y-auto bg-white shadow-xl flex flex-col">
        {/* Drawer Header */}
        <div className="sticky top-0 border-b border-gray-200 bg-white px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                {isEditing ? 'Edit Role' : 'Create New Role'}
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                {isEditing ? 'Update role information and permissions' : 'Set up a new role with specific permissions'}
              </p>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100"
            >
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Drawer Content */}
        <div className="flex flex-1 overflow-hidden">
          {/* Main Form */}
          <div className="flex-1 overflow-y-auto">
            <form onSubmit={onSubmit} className="space-y-6 px-6 py-6">
              {/* Basic Information */}
              <div>
                <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-900">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  Basic Information
                </h3>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Role Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={onFormChange}
                    required
                    placeholder="e.g., Content Manager"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-900 placeholder-gray-500 transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={onFormChange}
                    placeholder="Describe this role's purpose..."
                    rows={3}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-900 placeholder-gray-500 transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Divider */}
              <div className="border-t border-gray-200"></div>

              {/* Sidebar Access */}
              <div>
                <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-900">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-100 text-green-600">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4" />
                    </svg>
                  </div>
                  Sidebar Access
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {sidebarNavigation
                    .filter((item) => item.permissions && item.permissions.length > 0)
                    .map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSidebarAccessChange(item.id)}
                        className={`rounded-lg border-2 p-4 text-left transition-all ${
                          selectedSidebarItems.has(item.id)
                            ? 'border-blue-600 bg-blue-50'
                            : 'border-gray-200 bg-white hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-medium text-gray-900">{item.label}</p>
                            <p className="mt-0.5 text-xs text-gray-600">{item.description}</p>
                          </div>
                          {selectedSidebarItems.has(item.id) && (
                            <div className="ml-2 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600">
                              <svg className="h-3 w-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                </div>
              </div>

              {/* Divider */}
              <div className="border-t border-gray-200"></div>

              {/* Permissions */}
              <div>
                <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-900">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 text-purple-600">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  Permissions
                </h3>
                <div className="space-y-2">
                  {Object.entries(groupedPermissions).map(([category, perms]) => (
                    <PermissionAccordion
                      key={category}
                      category={category}
                      permissions={perms}
                      selectedPermissions={selectedPermissions}
                      onPermissionChange={onPermissionChange}
                      isExpanded={expandedPermissions.has(category)}
                      onToggle={() => {
                        const newExpanded = new Set(expandedPermissions);
                        if (newExpanded.has(category)) {
                          newExpanded.delete(category);
                        } else {
                          newExpanded.add(category);
                        }
                        setExpandedPermissions(newExpanded);
                      }}
                    />
                  ))}
                </div>
              </div>
            </form>
          </div>

          {/* Right Overview Panel */}
          <div className="hidden w-80 border-l border-gray-200 bg-gray-50 lg:block overflow-y-auto">
            <div className="space-y-6 p-6">
              {/* Summary Stats */}
              <div>
                <h4 className="mb-4 text-sm font-semibold text-gray-900">Role Summary</h4>
                <div className="space-y-3">
                  <div className="rounded-lg bg-white p-4">
                    <p className="text-xs font-medium text-gray-600">Permissions Selected</p>
                    <p className="mt-1 text-2xl font-bold text-blue-600">{selectedPermissions.size}</p>
                  </div>
                  <div className="rounded-lg bg-white p-4">
                    <p className="text-xs font-medium text-gray-600">Modules Accessible</p>
                    <p className="mt-1 text-2xl font-bold text-green-600">{selectedSidebarItems.size}</p>
                  </div>
                </div>
              </div>

              {/* Access Level */}
              <div>
                <h4 className="mb-4 text-sm font-semibold text-gray-900">Access Level</h4>
                <div className="rounded-lg bg-white p-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-gray-600">Permissions</span>
                      <span className="inline-flex items-center gap-1">
                        <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                        <span className="text-xs font-semibold text-gray-900">{selectedPermissions.size > 20 ? 'Full' : selectedPermissions.size > 10 ? 'Advanced' : 'Basic'}</span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-gray-600">Modules</span>
                      <span className="inline-flex items-center gap-1">
                        <div className="h-2 w-2 rounded-full bg-green-500"></div>
                        <span className="text-xs font-semibold text-gray-900">{selectedSidebarItems.size > 5 ? 'Admin' : selectedSidebarItems.size > 2 ? 'Manager' : 'Viewer'}</span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Module List */}
              {selectedSidebarItems.size > 0 && (
                <div>
                  <h4 className="mb-3 text-sm font-semibold text-gray-900">Selected Modules</h4>
                  <div className="space-y-2">
                    {Array.from(selectedSidebarItems).map((itemId) => {
                      const item = sidebarNavigation.find((nav) => nav.id === itemId);
                      return item ? (
                        <div key={itemId} className="flex items-center gap-2 rounded-lg bg-white p-2.5">
                          <div className="h-2 w-2 rounded-full bg-green-500"></div>
                          <span className="text-xs font-medium text-gray-700">{item.label}</span>
                        </div>
                      ) : null;
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="sticky bottom-0 border-t border-gray-200 bg-gray-50 px-6 py-4">
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Cancel
            </button>
            <button
              onClick={onSubmit}
              className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {isEditing ? 'Update Role' : 'Create Role'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

// Component: Permission Accordion
interface PermissionAccordionProps {
  category: string;
  permissions: Permission[];
  selectedPermissions: Set<string>;
  onPermissionChange: (permissionId: string) => void;
  isExpanded: boolean;
  onToggle: () => void;
}

const PermissionAccordion: React.FC<PermissionAccordionProps> = ({
  category,
  permissions,
  selectedPermissions,
  onPermissionChange,
  isExpanded,
  onToggle,
}) => {
  const selectedCount = permissions.filter((p) => selectedPermissions.has(p.name)).length;

  return (
    <div className="rounded-lg border border-gray-200 bg-white">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between px-4 py-3 transition-colors hover:bg-gray-50"
      >
        <div className="flex items-center gap-3">
          <svg
            className={`h-5 w-5 transition-transform ${isExpanded ? 'rotate-180' : ''} text-gray-600`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
          <span className="font-medium text-gray-900">{category}</span>
          <span className="inline-flex items-center justify-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700">
            {selectedCount}/{permissions.length}
          </span>
        </div>
      </button>

      {isExpanded && (
        <div className="border-t border-gray-200 bg-gray-50 px-4 py-3 space-y-2">
          {permissions.map((permission) => (
            <label key={permission.id} className="flex cursor-pointer items-center gap-2 p-2 hover:bg-gray-100 rounded">
              <input
                type="checkbox"
                checked={selectedPermissions.has(permission.name)}
                onChange={() => onPermissionChange(permission.name)}
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">{permission.name}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
};

export default RolesPage;
