import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MainLayout } from '../layouts/index';
import { Button, Card } from '../components/index';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { fetchFolders } from '../redux/slices/folderSlice';
import { fetchImages, deleteImage } from '../redux/slices/uploadSlice';
import { Image } from '../types/index';
import {
  ChevronDown,
  Copy,
  Download,
  Eye,
  FileText,
  Folder,
  Grid,
  List,
  Pencil,
  RefreshCcw,
  Search,
  Trash2,
  UploadCloud,
} from 'lucide-react';

const sortOptions = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'sizeDesc', label: 'Size: Large → Small' },
  { value: 'sizeAsc', label: 'Size: Small → Large' },
  { value: 'nameAsc', label: 'Name: A → Z' },
  { value: 'nameDesc', label: 'Name: Z → A' },
];

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

const formatBytes = (bytes?: number) => {
  if (!bytes) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let index = 0;
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index += 1;
  }
  return `${size.toFixed(1)} ${units[index]}`;
};

const ImagesPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const { images, loading: isLoading, error } = useAppSelector((state) => state.upload);
  const { folders } = useAppSelector((state) => state.folder);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFolder, setSelectedFolder] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedItems, setSelectedItems] = useState<number[]>([]);
  const [activeImage, setActiveImage] = useState<Image | null>(null);

  useEffect(() => {
    dispatch(fetchFolders({}));
    dispatch(fetchImages({ folderId: selectedFolder || undefined }));
  }, [dispatch, selectedFolder]);

  const visibleImages = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();
    const filtered = images.filter((image) => {
      const matchesSearch = image.original_name.toLowerCase().includes(search);
      const matchesFolder = selectedFolder ? image.folder_id === selectedFolder : true;
      return matchesSearch && matchesFolder;
    });

    return filtered.slice().sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        case 'sizeAsc':
          return (a.size || 0) - (b.size || 0);
        case 'sizeDesc':
          return (b.size || 0) - (a.size || 0);
        case 'nameAsc':
          return a.original_name.localeCompare(b.original_name);
        case 'nameDesc':
          return b.original_name.localeCompare(a.original_name);
        default:
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
    });
  }, [images, searchTerm, selectedFolder, sortBy]);

  const getFolderName = (folderId?: number | null): string => {
    if (!folderId) return 'Root';
    return folders.find((f) => f.id === folderId)?.name || 'Unknown';
  };

  const toggleSelect = (imageId: number) => {
    setSelectedItems((current) =>
      current.includes(imageId)
        ? current.filter((id) => id !== imageId)
        : [...current, imageId]
    );
  };

  const selectAll = () => {
    if (selectedItems.length === visibleImages.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(visibleImages.map((image) => image.id));
    }
  };

  const handleRefresh = () => {
    dispatch(fetchImages({ folderId: selectedFolder || undefined }));
  };

  const handleDeleteImage = async (imageId: number) => {
    if (!window.confirm('Delete this image permanently?')) return;
    try {
      await dispatch(deleteImage(imageId)).unwrap();
      setSelectedItems((current) => current.filter((id) => id !== imageId));
    } catch (err) {
      console.error('Error deleting image:', err);
    }
  };

  const handleBulkAction = async (action: string) => {
    if (!selectedItems.length) return;
    if (action === 'delete' && !window.confirm(`Delete ${selectedItems.length} selected images?`)) {
      return;
    }
    if (action === 'delete') {
      await Promise.all(
        selectedItems.map(async (imageId) => {
          try {
            await dispatch(deleteImage(imageId)).unwrap();
          } catch (err) {
            console.error(`Failed to delete ${imageId}`, err);
          }
        })
      );
      setSelectedItems([]);
    } else {
      window.alert(`${action.charAt(0).toUpperCase() + action.slice(1)} ${selectedItems.length} items`);
    }
  };

  const copyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      window.alert('Link copied');
    } catch (err) {
      console.error(err);
    }
  };

  const handlePreview = (image: Image) => {
    setActiveImage(image);
  };

  const closeDrawer = () => {
    setActiveImage(null);
  };

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-10">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold text-slate-900">Media Gallery</h1>
              <p className="mt-1 text-sm text-slate-500">Manage and organize uploaded images.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                size="md"
                icon={RefreshCcw}
                onClick={handleRefresh}
              >
                Refresh
              </Button>
              <Link to="/upload">
                <Button variant="primary" size="md" icon={UploadCloud}>
                  Upload Image
                </Button>
              </Link>
            </div>
          </div>

          <div className="sticky top-24 z-20 rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-sm backdrop-blur-lg">
            <div className="grid gap-4 xl:grid-cols-[1fr_auto] xl:items-center">
              <div className="grid gap-3 md:grid-cols-[minmax(220px,1fr)_minmax(180px,220px)_minmax(180px,220px)]">
                <label className="relative flex items-center rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 shadow-sm">
                  <Search className="mr-3 h-4 w-4 text-slate-400" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search images"
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                  />
                </label>
                <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
                  <div className="flex items-center justify-between text-sm font-medium text-slate-700">
                    <span>Folder</span>
                    <Folder className="h-4 w-4 text-slate-400" />
                  </div>
                  <select
                    value={selectedFolder || ''}
                    onChange={(e) => setSelectedFolder(e.target.value ? parseInt(e.target.value, 10) : null)}
                    className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-400"
                  >
                    <option value="">All folders</option>
                    {folders.map((folder) => (
                      <option key={folder.id} value={folder.id}>
                        {folder.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
                  <div className="flex items-center justify-between text-sm font-medium text-slate-700">
                    <span>Sort</span>
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  </div>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-400"
                  >
                    {sortOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
                <div className="rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 shadow-sm">
                  <div className="text-sm text-slate-500">Selected items</div>
                  <div className="mt-1 text-lg font-semibold text-slate-900">{selectedItems.length}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2 justify-end">
                  <Button
                    variant={viewMode === 'grid' ? 'primary' : 'secondary'}
                    size="sm"
                    icon={Grid}
                    onClick={() => setViewMode('grid')}
                  />
                  <Button
                    variant={viewMode === 'list' ? 'primary' : 'secondary'}
                    size="sm"
                    icon={List}
                    onClick={() => setViewMode('list')}
                  />
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={selectAll}
                >
                  {selectedItems.length === visibleImages.length ? 'Clear selection' : 'Select all'}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!selectedItems.length}
                  onClick={() => handleBulkAction('delete')}
                >
                  Delete
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!selectedItems.length}
                  onClick={() => handleBulkAction('move folder')}
                >
                  Move Folder
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!selectedItems.length}
                  onClick={() => handleBulkAction('download')}
                >
                  Download
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!selectedItems.length}
                  onClick={() => handleBulkAction('share')}
                >
                  Share
                </Button>
              </div>
            </div>
          </div>

          {error && (
            <Card className="rounded-3xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </Card>
          )}

          {isLoading ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm animate-pulse"
                >
                  <div className="h-44 rounded-3xl bg-slate-100" />
                  <div className="mt-4 space-y-3">
                    <div className="h-4 w-3/4 rounded-full bg-slate-100" />
                    <div className="h-3 w-1/2 rounded-full bg-slate-100" />
                    <div className="h-3 w-1/3 rounded-full bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : visibleImages.length === 0 ? (
            <Card className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
              <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl bg-slate-100 text-slate-400">
                <FileText className="h-10 w-10" />
              </div>
              <h2 className="mt-6 text-xl font-semibold text-slate-900">No media found</h2>
              <p className="mt-2 text-sm text-slate-500">
                Start by uploading images or refresh the gallery to re-sync your files.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link to="/upload">
                  <Button size="md" icon={UploadCloud}>
                    Upload Image
                  </Button>
                </Link>
                <Button variant="secondary" size="md" icon={RefreshCcw} onClick={handleRefresh}>
                  Refresh
                </Button>
              </div>
            </Card>
          ) : viewMode === 'grid' ? (
            <div className="grid gap-5 xl:grid-cols-3 lg:grid-cols-2">
              {visibleImages.map((image) => (
                <div
                  key={image.id}
                  className="group overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div className="relative overflow-hidden">
                    <img
                      src={image.url}
                      alt={image.original_name}
                      className="h-56 w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex translate-y-full justify-between gap-2 bg-gradient-to-t from-slate-950/80 to-transparent p-3 opacity-0 transition duration-200 group-hover:translate-y-0 group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => handlePreview(image)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white/90 text-slate-700 shadow-sm transition hover:bg-white"
                        aria-label="Preview"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => window.open(image.url, '_blank')}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white/90 text-slate-700 shadow-sm transition hover:bg-white"
                        aria-label="Download"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => copyLink(image.url)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white/90 text-slate-700 shadow-sm transition hover:bg-white"
                        aria-label="Copy link"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => window.alert('Edit functionality coming soon')}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white/90 text-slate-700 shadow-sm transition hover:bg-white"
                        aria-label="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteImage(image.id)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white/90 text-slate-700 shadow-sm transition hover:bg-white"
                        aria-label="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="space-y-3 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-slate-500">
                          <Folder className="h-3.5 w-3.5" />
                          <span>{getFolderName(image.folder_id)}</span>
                        </div>
                        <h2 className="mt-3 text-lg font-semibold text-slate-900 truncate">
                          {image.original_name}
                        </h2>
                      </div>
                      <input
                        type="checkbox"
                        checked={selectedItems.includes(image.id)}
                        onChange={() => toggleSelect(image.id)}
                        className="h-5 w-5 rounded border-slate-300 text-slate-700 focus:ring-slate-400"
                        aria-label="Select image"
                      />
                    </div>
                    <div className="grid gap-2 text-sm text-slate-500">
                      <div className="flex items-center justify-between">
                        <span>Uploaded</span>
                        <span>{formatDate(image.created_at)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Size</span>
                        <span>{image.size_human || formatBytes(image.size)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Resolution</span>
                        <span>
                          {image.width && image.height ? `${image.width}×${image.height}` : '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
                <div className="flex items-center justify-between gap-3 text-sm font-medium text-slate-600">
                  <span>Files</span>
                  <span>{visibleImages.length} items</span>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-white">
                    <tr>
                      <th className="px-6 py-4 text-slate-500">Thumbnail</th>
                      <th className="px-6 py-4 text-slate-500">File Name</th>
                      <th className="px-6 py-4 text-slate-500">Folder</th>
                      <th className="px-6 py-4 text-slate-500">Size</th>
                      <th className="px-6 py-4 text-slate-500">Resolution</th>
                      <th className="px-6 py-4 text-slate-500">Uploaded</th>
                      <th className="px-6 py-4 text-slate-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {visibleImages.map((image) => (
                      <tr key={image.id} className="group hover:bg-slate-50">
                        <td className="px-6 py-4 align-top">
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={selectedItems.includes(image.id)}
                              onChange={() => toggleSelect(image.id)}
                              className="h-4 w-4 rounded border-slate-300 text-slate-700 focus:ring-slate-400"
                            />
                            <img
                              src={image.url}
                              alt={image.original_name}
                              className="h-14 w-20 rounded-2xl object-cover"
                            />
                          </div>
                        </td>
                        <td className="px-6 py-4 align-top">
                          <div className="font-medium text-slate-900">{image.original_name}</div>
                          <div className="mt-1 text-xs text-slate-500">{image.mime_type}</div>
                        </td>
                        <td className="px-6 py-4 align-top text-slate-600">{getFolderName(image.folder_id)}</td>
                        <td className="px-6 py-4 align-top text-slate-600">{image.size_human || formatBytes(image.size)}</td>
                        <td className="px-6 py-4 align-top text-slate-600">
                          {image.width && image.height ? `${image.width}×${image.height}` : '—'}
                        </td>
                        <td className="px-6 py-4 align-top text-slate-600">{formatDate(image.created_at)}</td>
                        <td className="px-6 py-4 align-top text-slate-600">
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handlePreview(image)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
                              aria-label="Preview"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => window.open(image.url, '_blank')}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
                              aria-label="Download"
                            >
                              <Download className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => copyLink(image.url)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
                              aria-label="Copy link"
                            >
                              <Copy className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteImage(image.id)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-red-600 transition hover:border-slate-300 hover:bg-red-50"
                              aria-label="Delete"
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
            </div>
          )}
        </div>

        {activeImage && (
          <div className="fixed inset-0 z-40 flex items-stretch justify-end bg-slate-950/40 p-4 backdrop-blur-sm">
            <div className="relative h-full w-full max-w-xl overflow-y-auto rounded-[32px] bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">{activeImage.original_name}</h2>
                  <p className="text-sm text-slate-500">{getFolderName(activeImage.folder_id)}</p>
                </div>
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="rounded-full border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50"
                  aria-label="Close preview"
                >
                  ×
                </button>
              </div>
              <div className="p-6">
                <div className="rounded-[28px] border border-slate-200 bg-slate-100 p-4">
                  <img
                    src={activeImage.url}
                    alt={activeImage.original_name}
                    className="h-[320px] w-full rounded-[24px] object-cover"
                  />
                </div>
                <div className="mt-6 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                      <p className="text-sm text-slate-500">Folder</p>
                      <p className="mt-2 text-base font-medium text-slate-900">{getFolderName(activeImage.folder_id)}</p>
                    </div>
                    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                      <p className="text-sm text-slate-500">Uploaded</p>
                      <p className="mt-2 text-base font-medium text-slate-900">{formatDate(activeImage.created_at)}</p>
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                      <p className="text-sm text-slate-500">File size</p>
                      <p className="mt-2 text-base font-medium text-slate-900">{activeImage.size_human || formatBytes(activeImage.size)}</p>
                    </div>
                    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                      <p className="text-sm text-slate-500">Dimensions</p>
                      <p className="mt-2 text-base font-medium text-slate-900">
                        {activeImage.width && activeImage.height ? `${activeImage.width}×${activeImage.height}` : '—'}
                      </p>
                    </div>
                    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                      <p className="text-sm text-slate-500">Type</p>
                      <p className="mt-2 text-base font-medium text-slate-900">{activeImage.mime_type}</p>
                    </div>
                  </div>
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => window.open(activeImage.url, '_blank')}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-800"
                  >
                    <Download className="h-4 w-4" />
                    Download
                  </button>
                  <button
                    type="button"
                    onClick={() => copyLink(activeImage.url)}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-900 transition hover:bg-slate-50"
                  >
                    <Copy className="h-4 w-4" />
                    Copy URL
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default ImagesPage;
