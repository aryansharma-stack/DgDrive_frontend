import React, { useMemo, useState, useEffect } from 'react';
import { MainLayout } from '../layouts/index';
import { Button, Modal, FormField, Input } from '../components/index';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { fetchFolders, createFolder, updateFolder, deleteFolder, clearError } from '../redux/slices/folderSlice';
import {
  fetchCountries,
  fetchStatesByCountry,
  fetchCitiesByState,
  fetchVillagesByCity,
  createVillage,
} from '../redux/slices/locationSlice';
import type { Folder } from '../types/index';
import {
  ChevronRight,
  Edit2,
  Folder as FolderIcon,
  FolderOpen,
  Plus,
  Search,
  Trash2,
  ChevronDown,
} from 'lucide-react';

interface FolderFormData {
  name: string;
}

const formatDate = (dateString: string) => {
  try {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return 'N/A';
  }
};

const SkeletonLoader: React.FC<{ count?: number }> = ({ count = 5 }) => (
  <div className="space-y-3">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 animate-pulse">
        <div className="h-6 w-6 rounded-lg bg-slate-200" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-32 rounded bg-slate-200" />
          <div className="h-3 w-48 rounded bg-slate-100" />
        </div>
        <div className="flex gap-2">
          <div className="h-8 w-8 rounded-lg bg-slate-200" />
          <div className="h-8 w-8 rounded-lg bg-slate-200" />
        </div>
      </div>
    ))}
  </div>
);

const FoldersPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const { folders, loading: isLoading, error } = useAppSelector((state) => state.folder);
  const { countries, states, cities, villages, loading: isLocationLoading, error: locationError } = useAppSelector(
    (state) => state.location
  );

  const [showModal, setShowModal] = useState(false);
  const [showCreateVillageModal, setShowCreateVillageModal] = useState(false);
  const [newVillageName, setNewVillageName] = useState('');
  const [villageFormError, setVillageFormError] = useState<string | null>(null);
  const [editingFolder, setEditingFolder] = useState<Folder | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Location Selection State
  const [selectedCountryId, setSelectedCountryId] = useState<number | null>(null);
  const [selectedStateId, setSelectedStateId] = useState<number | null>(null);
  const [selectedCityId, setSelectedCityId] = useState<number | null>(null);
  const [selectedVillageId, setSelectedVillageId] = useState<number | null>(null);

  // Folder Navigation State
  const [breadcrumb, setBreadcrumb] = useState<Folder[]>([]);
  const [selectedParentFolderId, setSelectedParentFolderId] = useState<number | null>(null);

  const [formData, setFormData] = useState<FolderFormData>({
    name: '',
  });

  const selectedVillage = villages.find((v) => v.id === selectedVillageId);
  const selectedCity = cities.find((c) => c.id === selectedCityId);
  const selectedState = states.find((s) => s.id === selectedStateId);
  const selectedCountry = countries.find((c) => c.id === selectedCountryId);

  // Filter folders by search term
  const filteredFolders = useMemo(
    () =>
      folders.filter((folder) =>
        folder.name.toLowerCase().includes(searchTerm.toLowerCase())
      ),
    [folders, searchTerm]
  );

  // Load countries on component mount
  useEffect(() => {
    dispatch(fetchCountries());
  }, [dispatch]);

  // Load states when country is selected
  useEffect(() => {
    if (selectedCountryId) {
      dispatch(fetchStatesByCountry(selectedCountryId));
      setSelectedStateId(null);
      setSelectedCityId(null);
      setSelectedVillageId(null);
    }
  }, [dispatch, selectedCountryId]);

  // Load cities when state is selected
  useEffect(() => {
    if (selectedStateId) {
      dispatch(fetchCitiesByState(selectedStateId));
      setSelectedCityId(null);
      setSelectedVillageId(null);
    }
  }, [dispatch, selectedStateId]);

  // Load villages when city is selected
  useEffect(() => {
    if (selectedCityId) {
      dispatch(fetchVillagesByCity(selectedCityId));
      setSelectedVillageId(null);
    }
  }, [dispatch, selectedCityId]);

  // Load folders when village is selected
  useEffect(() => {
    if (selectedVillageId !== null) {
      dispatch(fetchFolders({ villageId: selectedVillageId }));
      setSelectedParentFolderId(null);
      setBreadcrumb([]);
      setSearchTerm('');
    }
  }, [dispatch, selectedVillageId]);

  useEffect(() => {
    return () => {
      dispatch(clearError());
    };
  }, [dispatch]);

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAddFolder = () => {
    setEditingFolder(null);
    setFormData({ name: '' });
    setShowModal(true);
  };

  const handleEditFolder = (folder: Folder) => {
    setEditingFolder(folder);
    setFormData({ name: folder.name });
    setShowModal(true);
  };

  const handleFolderClick = (folder: Folder) => {
    setSelectedParentFolderId(folder.id);
    setBreadcrumb([...breadcrumb, folder]);
  };

  const handleBreadcrumbClick = (index: number) => {
    if (index === -1) {
      setSelectedParentFolderId(null);
      setBreadcrumb([]);
    } else {
      setSelectedParentFolderId(breadcrumb[index].id);
      setBreadcrumb(breadcrumb.slice(0, index + 1));
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedVillageId) {
      alert('Please select a village first');
      return;
    }

    if (!formData.name.trim()) {
      alert('Folder name is required');
      return;
    }

    try {
      if (editingFolder) {
        await dispatch(updateFolder({ folderId: editingFolder.id, name: formData.name })).unwrap();
      } else {
        await dispatch(
          createFolder({
            name: formData.name,
            villageId: selectedVillageId,
            parentId: selectedParentFolderId || undefined,
          })
        ).unwrap();
      }

      setShowModal(false);
      setFormData({ name: '' });
    } catch (err) {
      console.error('Error saving folder:', err);
    }
  };

  const handleDeleteFolder = async (folderId: number) => {
    try {
      await dispatch(deleteFolder(folderId)).unwrap();
      setDeleteConfirmId(null);
    } catch (err) {
      console.error('Error deleting folder:', err);
    }
  };

  const handleCreateVillage = () => {
    if (!selectedCityId) {
      alert('Please select a city first to create a village.');
      return;
    }
    setNewVillageName('');
    setVillageFormError(null);
    setShowCreateVillageModal(true);
  };

  const handleSubmitCreateVillage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCityId) {
      setVillageFormError('Please select a city first.');
      return;
    }

    if (!newVillageName.trim()) {
      setVillageFormError('Village name is required.');
      return;
    }

    try {
      const createdVillage = await dispatch(
        createVillage({ name: newVillageName.trim(), cityId: selectedCityId })
      ).unwrap();

      setShowCreateVillageModal(false);
      setNewVillageName('');
      setVillageFormError(null);
      setSelectedVillageId(createdVillage.id);
    } catch (err) {
      setVillageFormError(
        err instanceof Error ? err.message : 'Failed to create village'
      );
    }
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-7xl px-4 pt-6 pb-10 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Folders
            </h1>
            <p className="mt-2 text-sm text-slate-600">Manage folders by village location</p>
          </div>
          <Button
            onClick={handleAddFolder}
            variant="primary"
            disabled={!selectedVillageId || isLoading}
            icon={Plus}
            className="px-5 py-3"
          >
            New Folder
          </Button>
        </div>

        {/* Error Message */}
        {(error || locationError) && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
            <div className="mt-0.5 text-red-600">
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-red-900">Error</p>
              <p className="mt-1 text-sm text-red-700">{error || locationError}</p>
            </div>
          </div>
        )}

        {/* Location Filter Toolbar */}
        <div className="mb-6 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
            {/* Country Dropdown */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Country</label>
              <div className="relative">
                <select
                  value={selectedCountryId || ''}
                  onChange={(e) =>
                    setSelectedCountryId(e.target.value ? parseInt(e.target.value) : null)
                  }
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 py-2.5 pr-10 text-sm text-slate-900 transition focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  disabled={isLocationLoading}
                >
                  <option value="">Select country</option>
                  {countries.map((country) => (
                    <option key={country.id} value={country.id}>
                      {country.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {/* State Dropdown */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">State</label>
              <div className="relative">
                <select
                  value={selectedStateId || ''}
                  onChange={(e) =>
                    setSelectedStateId(e.target.value ? parseInt(e.target.value) : null)
                  }
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 py-2.5 pr-10 text-sm text-slate-900 transition focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  disabled={!selectedCountryId || isLocationLoading}
                >
                  <option value="">Select state</option>
                  {states.map((state) => (
                    <option key={state.id} value={state.id}>
                      {state.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {/* City Dropdown */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">City</label>
              <div className="relative">
                <select
                  value={selectedCityId || ''}
                  onChange={(e) =>
                    setSelectedCityId(e.target.value ? parseInt(e.target.value) : null)
                  }
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 py-2.5 pr-10 text-sm text-slate-900 transition focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  disabled={!selectedStateId || isLocationLoading}
                >
                  <option value="">Select city</option>
                  {cities.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {/* Village Dropdown */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Village</label>
              <div className="relative">
                <select
                  value={selectedVillageId || ''}
                  onChange={(e) => {
                    const newVillageId = e.target.value ? parseInt(e.target.value) : null;
                    setSelectedVillageId(newVillageId);
                  }}
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 py-2.5 pr-10 text-sm text-slate-900 transition focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  disabled={!selectedCityId || isLocationLoading}
                >
                  <option value="">Select village</option>
                  {villages.map((village) => (
                    <option key={village.id} value={village.id}>
                      {village.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {/* Create Village Action */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Create Village</label>
              <div className="flex items-end">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleCreateVillage}
                  disabled={!selectedCityId || isLocationLoading}
                  className="whitespace-nowrap"
                >
                  Create Village
                </Button>
              </div>
            </div>
          </div>

          {/* Selected Location Summary */}
          {selectedVillageId && (
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Selected:
              </span>
              {selectedCountry && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  {selectedCountry.name}
                  <ChevronRight className="h-3 w-3" />
                </span>
              )}
              {selectedState && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  {selectedState.name}
                  <ChevronRight className="h-3 w-3" />
                </span>
              )}
              {selectedCity && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  {selectedCity.name}
                  <ChevronRight className="h-3 w-3" />
                </span>
              )}
              {selectedVillage && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700">
                  {selectedVillage.name}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Breadcrumb Navigation */}
        {breadcrumb.length > 0 && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 shadow-sm">
            <button
              onClick={() => handleBreadcrumbClick(-1)}
              className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900"
            >
              <FolderIcon className="h-4 w-4" />
              Root
            </button>
            {breadcrumb.map((folder, index) => (
              <React.Fragment key={folder.id}>
                <ChevronRight className="h-4 w-4 text-slate-300" />
                <button
                  onClick={() => handleBreadcrumbClick(index)}
                  className="text-sm font-medium text-slate-900 hover:text-blue-600"
                >
                  {folder.name}
                </button>
              </React.Fragment>
            ))}
          </div>
        )}

        {/* Folders List Header and Search */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <FolderOpen className="h-5 w-5 text-slate-500" />
              {selectedParentFolderId ? 'Subfolders' : 'All Folders'}
              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600">
                {filteredFolders.length}
              </span>
            </h2>
          </div>
          {selectedVillageId && folders.length > 0 && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search folders..."
                className="rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 transition placeholder:text-slate-500 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          )}
        </div>

        {/* Folders Content */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          {isLoading || isLocationLoading ? (
            <div className="p-6">
              <SkeletonLoader count={5} />
            </div>
          ) : !selectedVillageId ? (
            <div className="flex flex-col items-center justify-center gap-4 py-16 px-6">
              <div className="rounded-full bg-slate-100 p-4">
                <FolderIcon className="h-8 w-8 text-slate-500" />
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold text-slate-900">No village selected</p>
                <p className="mt-1 text-sm text-slate-600">Select a village from the filters above to view and manage folders.</p>
              </div>
            </div>
          ) : filteredFolders.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 py-16 px-6">
              <div className="rounded-full bg-slate-100 p-4">
                <FolderIcon className="h-8 w-8 text-slate-500" />
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold text-slate-900">
                  {searchTerm ? 'No folders match your search' : 'No folders found'}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {searchTerm
                    ? 'Try a different search term.'
                    : 'Create a new folder to get started.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-slate-600">
                      Folder Name
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-slate-600 hidden md:table-cell">
                      Location Path
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-slate-600 hidden lg:table-cell">
                      Created
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-slate-600 hidden lg:table-cell">
                      Updated
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-[0.16em] text-slate-600">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredFolders.map((folder) => (
                    <tr key={folder.id} className="transition hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <button
                          onClick={() => handleFolderClick(folder)}
                          className="group flex items-center gap-3 text-left transition hover:opacity-75"
                        >
                          <div className="flex-shrink-0">
                            <FolderIcon className="h-5 w-5 text-slate-400 group-hover:text-blue-600" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-900">{folder.name}</p>
                            <p className="text-xs text-slate-500 md:hidden">{folder.location_path}</p>
                          </div>
                        </button>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600 hidden md:table-cell">
                        <span className="truncate inline-block max-w-xs">{folder.location_path || '—'}</span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600 hidden lg:table-cell">
                        {formatDate(folder.created_at)}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600 hidden lg:table-cell">
                        {formatDate(folder.updated_at)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleEditFolder(folder)}
                            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600"
                            title="Edit folder"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirmId(folder.id)}
                            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                            title="Delete folder"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Create/Edit Modal */}
        {showModal && (
          <Modal
            isOpen={showModal}
            onClose={() => setShowModal(false)}
            title={editingFolder ? 'Edit Folder' : 'Create New Folder'}
            size="md"
          >
            <form onSubmit={handleSubmitForm} className="space-y-6">
              <FormField label="Folder Name" required>
                <Input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleFormChange}
                  placeholder="e.g., Vacation Photos"
                  autoFocus
                  required
                />
              </FormField>

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-6">
                <Button variant="secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" type="submit" disabled={!formData.name.trim()}>
                  {editingFolder ? 'Update' : 'Create'} Folder
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* Create Village Modal */}
        {showCreateVillageModal && (
          <Modal
            isOpen={showCreateVillageModal}
            onClose={() => {
              setShowCreateVillageModal(false);
              setVillageFormError(null);
            }}
            title="Create Village"
            size="md"
          >
            <form onSubmit={handleSubmitCreateVillage} className="space-y-6">
              <FormField label="Village Name" required>
                <Input
                  type="text"
                  value={newVillageName}
                  onChange={(e) => setNewVillageName(e.target.value)}
                  placeholder="Enter village name"
                  autoFocus
                  required
                />
              </FormField>
              {villageFormError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {villageFormError}
                </div>
              )}
              <div className="flex justify-end gap-3 border-t border-slate-200 pt-6">
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => {
                    setShowCreateVillageModal(false);
                    setVillageFormError(null);
                  }}
                >
                  Cancel
                </Button>
                <Button variant="primary" type="submit" disabled={!newVillageName.trim() || isLocationLoading}>
                  Create Village
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* Delete Confirmation Modal */}
        {deleteConfirmId !== null && (
          <Modal
            isOpen={deleteConfirmId !== null}
            onClose={() => setDeleteConfirmId(null)}
            title="Delete Folder"
            size="sm"
          >
            <div className="space-y-6">
              <div>
                <p className="text-sm text-slate-700">
                  Are you sure you want to delete this folder? All contents will be permanently removed and cannot be recovered.
                </p>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-6">
                <Button variant="secondary" onClick={() => setDeleteConfirmId(null)}>
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  onClick={() => handleDeleteFolder(deleteConfirmId)}
                  icon={Trash2}
                >
                  Delete Folder
                </Button>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </MainLayout>
  );
};

export default FoldersPage;

