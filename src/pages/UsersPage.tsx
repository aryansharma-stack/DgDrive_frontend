import React, { useState, useEffect, useMemo } from 'react';
import { MainLayout } from '../layouts/index';
import { Breadcrumb } from '../components/index';
import { usePermissions } from '../hooks/useAuth';
import { User } from '../types/index';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { fetchAllUsers, createUser, updateUser, deleteUser } from '../redux/slices/userSlice';
import { fetchAllRoles } from '../redux/slices/roleSlice';
import { fetchCountries, fetchStatesByCountry, fetchCitiesByState, fetchVillagesByCity } from '../redux/slices/locationSlice';
import { apiClient } from '../utils/apiClient';

interface UserFormData {
  email: string;
  displayName: string;
  role: string;
  isActive: boolean;
  password: string;
  password_confirmation: string;
  countryId: string;
  stateId: string;
  cityId: string;
  villageId: string;
}

const UsersPage: React.FC = () => {
  const { isSuperAdmin, isSubAdmin } = usePermissions();
  const hasAccess = isSuperAdmin() || isSubAdmin();
  const dispatch = useAppDispatch();
  
  const { users, loading: isLoading, error } = useAppSelector((state) => state.user);
  const roles = useAppSelector((state) => state.role.roles);
  const { countries, states, cities, villages } = useAppSelector((state) => state.location);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [formData, setFormData] = useState<UserFormData>({
    email: '',
    displayName: '',
    role: '',
    isActive: true,
    password: '',
    password_confirmation: '',
    countryId: '',
    stateId: '',
    cityId: '',
    villageId: '',
  });

  useEffect(() => {
    if (!hasAccess) return;
    dispatch(fetchAllUsers({ page: 1, perPage: 100 }));
    // Load roles for the Role dropdown
    dispatch(fetchAllRoles({ page: 1, perPage: 100 }));
    dispatch(fetchCountries());
  }, [dispatch, hasAccess]);

  useEffect(() => {
    if (formData.countryId) {
      dispatch(fetchStatesByCountry(Number(formData.countryId)));
    }
  }, [dispatch, formData.countryId]);

  useEffect(() => {
    if (formData.stateId) {
      dispatch(fetchCitiesByState(Number(formData.stateId)));
    }
  }, [dispatch, formData.stateId]);

  useEffect(() => {
    if (formData.cityId) {
      dispatch(fetchVillagesByCity(Number(formData.cityId)));
    }
  }, [dispatch, formData.cityId]);

  useEffect(() => {
    if (showModal && !formData.role && roles.length > 0) {
      setFormData((prev) => ({
        ...prev,
        role: roles[0].id?.toString() || '',
      }));
    }
  }, [showModal, formData.role, roles]);

  // Memoized filtered users
  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch = 
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.displayName.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesRole = !roleFilter || user.role === roleFilter;
      
      const matchesStatus = !statusFilter || 
        (statusFilter === 'active' ? user.isActive : !user.isActive);
      
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchTerm, roleFilter, statusFilter]);

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const inputElement = e.target as HTMLInputElement;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? inputElement.checked : value,
      ...(name === 'countryId' ? { stateId: '', cityId: '', villageId: '' } : {}),
      ...(name === 'stateId' ? { cityId: '', villageId: '' } : {}),
      ...(name === 'cityId' ? { villageId: '' } : {}),
    }));
  };

  const handleAddUser = () => {
    setEditingUser(null);
    setFormData({
      email: '',
      displayName: '',
      role: roles[0]?.id?.toString() || '',
      isActive: true,
      password: '',
      password_confirmation: '',
      countryId: '',
      stateId: '',
      cityId: '',
      villageId: '',
    });
    setShowModal(true);
  };

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    setFormData({
      email: user.email,
      displayName: user.displayName,
      role: (roles.find((r) => r.name === user.role)?.id as number | undefined)?.toString() || roles[0]?.id?.toString() || '',
      isActive: user.isActive,
      password: '',
      password_confirmation: '',
      countryId: user.country_id?.toString() || '',
      stateId: user.state_id?.toString() || '',
      cityId: user.city_id?.toString() || '',
      villageId: user.village_id?.toString() || '',
    });
    setShowModal(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingUser) {
        await dispatch(
          updateUser({
            userId: editingUser.id,
            updates: {
              name: formData.displayName,
              email: formData.email,
            },
          })
        ).unwrap();
      } else {
        // For new users, use the provided password
        const createdUser = await dispatch(
          createUser({
            displayName: formData.displayName,
            email: formData.email,
            password: formData.password,
            passwordConfirmation: formData.password_confirmation,
            role: formData.role ? Number(formData.role) : undefined,
            countryId: formData.countryId ? Number(formData.countryId) : undefined,
            stateId: formData.stateId ? Number(formData.stateId) : undefined,
            cityId: formData.cityId ? Number(formData.cityId) : undefined,
            villageId: formData.villageId ? Number(formData.villageId) : undefined,
          })
        ).unwrap();

        // If village was provided, create user-village mapping
        try {
          if (createdUser && createdUser.id && formData.villageId) {
            // call API client directly to create mapping using numeric user id
            await apiClient.createUserVillage(Number(createdUser.id), Number(formData.villageId));
          }
        } catch (mappingErr) {
          // Log mapping error but don't block user creation
          console.error('Failed to create user-village mapping:', mappingErr);
        }
      }

      setShowModal(false);
      // Refetch users after update
      dispatch(fetchAllUsers({ page: 1, perPage: 100 }));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to save user';
      console.error('Error saving user:', errorMessage);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm('Are you sure you want to delete this user?')) {
      return;
    }

    try {
      await dispatch(deleteUser(userId)).unwrap();
      // Refetch users after delete
      dispatch(fetchAllUsers({ page: 1, perPage: 100 }));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete user';
      console.error('Error deleting user:', errorMessage);
    }
  };
  // Check permissions
  if (!hasAccess) {
    return (
      <MainLayout>
        <div className="max-w-7xl mx-auto px-4 py-8">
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
      </MainLayout>
    );
  }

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
                  { label: 'Users Management' },
                ]}
              />
            </div>

            {/* Header Content */}
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex-1">
                <h1 className="text-3xl font-bold tracking-tight text-gray-900">Users Management</h1>
                <p className="mt-1 text-sm text-gray-600">
                  Create, update, and manage user accounts and permissions
                </p>
              </div>
              <button
                onClick={handleAddUser}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add User
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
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

          {/* Toolbar */}
          <div className="mb-6 rounded-lg border border-gray-200 bg-white p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              {/* Search Input */}
              <div className="relative flex-1 sm:max-w-xs">
                <svg className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white pl-10 pr-4 py-2 text-sm text-gray-900 placeholder-gray-500 transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Filters and Actions */}
              <div className="flex flex-wrap gap-2">
                {/* Role Filter */}
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">All Roles</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.name}>
                      {r.name.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                    </option>
                  ))}
                </select>

                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>

                {/* Refresh Button */}
                <button
                  onClick={() => dispatch(fetchAllUsers({ page: 1, perPage: 100 }))}
                  className="rounded-lg border border-gray-300 bg-white p-2 text-gray-700 transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  title="Refresh"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* Table Container */}
          <div className="rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
            {/* Table Header */}
            <div className="border-b border-gray-200 bg-gray-50 px-6 py-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900">
                  {filteredUsers.length} {filteredUsers.length === 1 ? 'User' : 'Users'}
                </h3>
              </div>
            </div>

            {/* Table Content */}
            {isLoading ? (
              <SkeletonTableLoader />
            ) : filteredUsers.length === 0 ? (
              <EmptyStateUsers onAdd={handleAddUser} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="sticky top-0 border-b border-gray-200 bg-white">
                    <tr>
                      <th className="w-12 px-6 py-4 text-left">
                        <input
                          type="checkbox"
                          checked={selectedRows.size === filteredUsers.length && filteredUsers.length > 0}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedRows(new Set(filteredUsers.map(u => u.id)));
                            } else {
                              setSelectedRows(new Set());
                            }
                          }}
                          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-700">Name</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-700">Email</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-700">Role</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-700">Location</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-700">Status</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-700">Created</th>
                      <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredUsers.map((user, idx) => (
                      <tr
                        key={user.id}
                        className={`transition-colors hover:bg-blue-50 ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} ${selectedRows.has(user.id) ? 'bg-blue-100' : ''}`}
                      >
                        <td className="w-12 px-6 py-4">
                          <input
                            type="checkbox"
                            checked={selectedRows.has(user.id)}
                            onChange={(e) => {
                              const newSelected = new Set(selectedRows);
                              if (e.target.checked) {
                                newSelected.add(user.id);
                              } else {
                                newSelected.delete(user.id);
                              }
                              setSelectedRows(newSelected);
                            }}
                            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700">
                              {user.displayName.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-sm font-medium text-gray-900">{user.displayName}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">{user.email}</td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                            {user.role?.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-600">
                            {[user.village?.name, user.city?.name, user.state?.name, user.country?.name]
                              .filter(Boolean)
                              .slice(0, 2)
                              .join(', ') || '—'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          {user.isActive ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                              <span className="h-2 w-2 rounded-full bg-green-500"></span>
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
                              <span className="h-2 w-2 rounded-full bg-gray-400"></span>
                              Inactive
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {new Date(user.createdAt).toLocaleDateString('en-US', { 
                            month: 'short', 
                            day: 'numeric', 
                            year: 'numeric' 
                          })}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <ActionMenu user={user} onEdit={handleEditUser} onDelete={handleDeleteUser} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* User Modal */}
        {showModal && (
          <UserModal
            isOpen={showModal}
            onClose={() => setShowModal(false)}
            isEditing={!!editingUser}
            formData={formData}
            onFormChange={handleFormChange}
            onSubmit={handleSubmitForm}
            roles={roles}
            countries={countries}
            states={states}
            cities={cities}
            villages={villages}
          />
        )}
      </div>
    </MainLayout>
  );
};

// Component: Skeleton Loader
const SkeletonTableLoader: React.FC = () => (
  <div className="divide-y divide-gray-200">
    {[...Array(5)].map((_, idx) => (
      <div key={idx} className="flex items-center gap-4 px-6 py-4">
        <div className="h-4 w-4 flex-shrink-0 animate-pulse rounded bg-gray-200"></div>
        <div className="flex flex-1 gap-4">
          <div className="h-10 w-10 flex-shrink-0 animate-pulse rounded-full bg-gray-200"></div>
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-4 w-32 animate-pulse rounded bg-gray-200"></div>
            <div className="h-3 w-48 animate-pulse rounded bg-gray-100"></div>
          </div>
        </div>
        <div className="h-6 w-20 animate-pulse rounded-full bg-gray-200"></div>
      </div>
    ))}
  </div>
);

// Component: Empty State
interface EmptyStateUsersProps {
  onAdd: () => void;
}

const EmptyStateUsers: React.FC<EmptyStateUsersProps> = ({ onAdd }) => (
  <div className="flex flex-col items-center justify-center px-6 py-16 sm:py-24">
    <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-gray-100">
      <svg className="h-8 w-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.856-1.487M15 10a3 3 0 11-6 0 3 3 0 016 0zM6 20a9 9 0 0118 0v2h2v-2a11 11 0 10-20 0v2h2v-2z" />
      </svg>
    </div>
    <h3 className="mt-4 text-lg font-semibold text-gray-900">No users found</h3>
    <p className="mt-1 text-sm text-gray-600">Get started by creating your first user</p>
    <button
      onClick={onAdd}
      className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700"
    >
      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
      </svg>
      Add User
    </button>
  </div>
);

// Component: Action Menu
interface ActionMenuProps {
  user: User;
  onEdit: (user: User) => void;
  onDelete: (userId: string) => void;
}

const ActionMenu: React.FC<ActionMenuProps> = ({ user, onEdit, onDelete }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
      >
        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 8a2 2 0 110-4 2 2 0 010 4zM12 14a2 2 0 110-4 2 2 0 010 4zM12 20a2 2 0 110-4 2 2 0 010 4z" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 z-10 mt-1 w-40 rounded-lg border border-gray-200 bg-white shadow-lg">
          <button
            onClick={() => {
              onEdit(user);
              setIsOpen(false);
            }}
            className="block w-full px-4 py-2 text-left text-sm text-gray-700 transition-colors hover:bg-gray-50 first:rounded-t-lg"
          >
            Edit User
          </button>
          <button
            onClick={() => {
              onDelete(user.id);
              setIsOpen(false);
            }}
            className="block w-full px-4 py-2 text-left text-sm text-red-700 transition-colors hover:bg-red-50 last:rounded-b-lg"
          >
            Delete User
          </button>
        </div>
      )}
    </div>
  );
};

// Component: User Modal
interface Role {
  id?: number | string;
  name: string;
}

interface LocationItem {
  id: number | string;
  name: string;
  [key: string]: number | string | undefined;
}

interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  isEditing: boolean;
  formData: UserFormData;
  onFormChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
  roles: Role[];
  countries: LocationItem[];
  states: LocationItem[];
  cities: LocationItem[];
  villages: LocationItem[];
}

const UserModal: React.FC<UserModalProps> = ({
  isOpen,
  onClose,
  isEditing,
  formData,
  onFormChange,
  onSubmit,
  roles,
  countries,
  states,
  cities,
  villages,
}) => {
  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 z-40 bg-black/50" onClick={onClose}></div>

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 sm:p-6">
        <div className="relative w-full max-w-2xl rounded-xl border border-gray-200 bg-white shadow-xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                {isEditing ? 'Edit User' : 'Create New User'}
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                {isEditing ? 'Update user information and permissions' : 'Add a new user to your workspace'}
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

          {/* Form Content */}
          <form onSubmit={onSubmit} className="space-y-6 px-6 py-6">
            {/* Section 1: User Information */}
            <div>
              <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-900">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                User Information
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Display Name</label>
                  <input
                    type="text"
                    name="displayName"
                    value={formData.displayName}
                    onChange={onFormChange}
                    required
                    placeholder="John Doe"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-900 placeholder-gray-500 transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Email Address</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={onFormChange}
                    required
                    placeholder="john@example.com"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-900 placeholder-gray-500 transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Role</label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={onFormChange}
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-900 transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  {roles && roles.length > 0 ? (
                    roles.map((r) => (
                      <option key={r.id} value={String(r.id)}>
                        {r.name.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                      </option>
                    ))
                  ) : (
                    <option value="" disabled>
                      Loading roles...
                    </option>
                  )}
                </select>
              </div>
            </div>

            {/* Divider */}
            <div className="border-t border-gray-200"></div>

            {/* Section 2: Location Assignment */}
            <div>
              <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-900">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-100 text-green-600">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                Location Assignment
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Country</label>
                  <select
                    name="countryId"
                    value={formData.countryId}
                    onChange={onFormChange}
                    required
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-900 transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="" disabled>
                      Select country
                    </option>
                    {countries.map((country) => (
                      <option key={country.id} value={country.id}>
                        {country.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">State / Province</label>
                  <select
                    name="stateId"
                    value={formData.stateId}
                    onChange={onFormChange}
                    required
                    disabled={!formData.countryId}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-900 transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
                  >
                    <option value="" disabled>
                      Select state
                    </option>
                    {states.map((state) => (
                      <option key={state.id} value={state.id}>
                        {state.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">City</label>
                  <select
                    name="cityId"
                    value={formData.cityId}
                    onChange={onFormChange}
                    required
                    disabled={!formData.stateId}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-900 transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
                  >
                    <option value="" disabled>
                      Select city
                    </option>
                    {cities.map((city) => (
                      <option key={city.id} value={city.id}>
                        {city.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Village / Area</label>
                  <select
                    name="villageId"
                    value={formData.villageId}
                    onChange={onFormChange}
                    required
                    disabled={!formData.cityId}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-900 transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
                  >
                    <option value="" disabled>
                      Select village
                    </option>
                    {villages.map((village) => (
                      <option key={village.id} value={village.id}>
                        {village.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Divider */}
            <div className="border-t border-gray-200"></div>

            {/* Section 3: Security (Password only for new users) */}
            {!isEditing && (
              <>
                <div>
                  <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-900">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 text-purple-600">
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm6-10V7a3 3 0 00-3 3v1h6V7a3 3 0 00-3-3z" />
                      </svg>
                    </div>
                    Security
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
                      <input
                        type="password"
                        name="password"
                        value={formData.password}
                        onChange={onFormChange}
                        required
                        placeholder="••••••••"
                        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-900 placeholder-gray-500 transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirm Password</label>
                      <input
                        type="password"
                        name="password_confirmation"
                        value={formData.password_confirmation}
                        onChange={onFormChange}
                        required
                        placeholder="••••••••"
                        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-900 placeholder-gray-500 transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Divider */}
                <div className="border-t border-gray-200"></div>
              </>
            )}

            {/* Section 4: Account Settings */}
            <div>
              <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-900">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                Account Settings
              </h3>
              <div className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 p-4">
                <div>
                  <p className="text-sm font-medium text-gray-900">Account Status</p>
                  <p className="mt-0.5 text-xs text-gray-600">
                    {formData.isActive ? 'User can sign in and access resources' : 'User account is disabled'}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    name="isActive"
                    checked={formData.isActive}
                    onChange={onFormChange}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
            </div>
          </form>

          {/* Footer */}
          <div className="flex gap-3 border-t border-gray-200 bg-gray-50 px-6 py-4">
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
              {isEditing ? 'Update User' : 'Create User'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

export default UsersPage;
