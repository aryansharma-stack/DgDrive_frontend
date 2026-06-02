import React, { useState, useEffect } from 'react';
import { MainLayout } from '../layouts/index';
import { Breadcrumb, Card, CardHeader, CardBody, Button, Modal, FormField, Input } from '../components/index';
import { usePermissions } from '../hooks/useAuth';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { fetchAllPermissions, createPermission, deletePermission } from '../redux/slices/permissionSlice';

interface PermissionFormData {
  name: string;
}

const PermissionsPage: React.FC = () => {
  const { isSuperAdmin } = usePermissions();
  const hasAccess = isSuperAdmin();
  const dispatch = useAppDispatch();
  const { permissions, loading: isLoading, error } = useAppSelector((state) => state.permission);
  
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState<PermissionFormData>({
    name: '',
  });

  useEffect(() => {
    if (!hasAccess) return;
    dispatch(fetchAllPermissions());
  }, [dispatch, hasAccess]);

  // Check permissions
  if (!hasAccess) {
    return (
      <MainLayout>
        <div className="max-w-7xl mx-auto">
          <Card className="p-6 bg-red-50 border border-red-200">
            <p className="text-red-800">You don't have permission to access this page</p>
          </Card>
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

  const handleAddPermission = () => {
    setFormData({
      name: '',
    });
    setShowModal(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await dispatch(
        createPermission({
          name: formData.name,
        })
      ).unwrap();

      setShowModal(false);
      // Refetch permissions after create
      dispatch(fetchAllPermissions());
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to save permission';
      console.error('Error saving permission:', errorMessage);
    }
  };

  const handleDeletePermission = async (permissionId: string) => {
    if (!window.confirm('Are you sure you want to delete this permission?')) {
      return;
    }

    try {
      await dispatch(deletePermission(permissionId)).unwrap();
      // Refetch permissions after delete
      dispatch(fetchAllPermissions());
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete permission';
      console.error('Error deleting permission:', errorMessage);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Permissions Management</h1>
            <p className="text-slate-600 mt-1">Manage system permissions</p>
          </div>
          <Button onClick={handleAddPermission} variant="primary">
            Add Permission
          </Button>
        </div>

        <Breadcrumb
          items={[
            { label: 'Dashboard', to: '/dashboard' },
            { label: 'Permissions' },
          ]}
        />

        {/* Error Message */}
        {error && (
          <Card className="mb-6 p-4 bg-red-50 border border-red-200">
            <p className="text-sm text-red-800">{error}</p>
          </Card>
        )}

        {/* Permissions List */}
        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-slate-600">Loading permissions...</p>
          </div>
        ) : permissions.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-slate-600">No permissions found</p>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold text-slate-900">
                Permissions ({permissions.length})
              </h2>
            </CardHeader>
            <CardBody>
              <div className="space-y-3">
                {permissions.map((permission) => (
                  <div
                    key={permission.id}
                    className="flex items-center justify-between p-4 border border-slate-200 rounded-lg hover:bg-slate-50"
                  >
                    <div className="flex-1">
                      <h3 className="font-semibold text-slate-900">{permission.name}</h3>
                      <p className="text-sm text-slate-500">{permission.guard_name} • {new Date(permission.created_at).toLocaleDateString()}</p>
                    </div>
                    <div className="flex gap-2 ml-4">
                      <button
                        onClick={() => handleDeletePermission(permission.id.toString())}
                        className="px-3 py-1 text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        )}

        {/* Modal */}
        {showModal && (
          <Modal
            isOpen={showModal}
            onClose={() => setShowModal(false)}
            title="Add New Permission"
          >
            <form onSubmit={handleSubmitForm} className="space-y-4">
              <FormField label="Permission Name">
                <Input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleFormChange}
                  required
                />
              </FormField>

              <div className="flex justify-end gap-3 pt-4">
                <Button variant="secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" type="submit">
                  Add Permission
                </Button>
              </div>
            </form>
          </Modal>
        )}
      </div>
    </MainLayout>
  );
};

export default PermissionsPage;
