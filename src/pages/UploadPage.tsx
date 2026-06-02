import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MainLayout } from '../layouts/index';
import { Card, CardBody, CardHeader, Button } from '../components/index';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { fetchFolders } from '../redux/slices/folderSlice';
import { uploadImage } from '../redux/slices/uploadSlice';
import type { Folder } from '../types/index';
import {
  AlertTriangle,
  CheckCircle2,
  Folder as FolderIcon,
  Plus,
  RefreshCcw,
  Search,
  Trash2,
  UploadCloud,
} from 'lucide-react';

const MAX_UPLOAD_SIZE = 15 * 1024 * 1024; // 15 MB
const SUPPORTED_FORMATS = ['JPG', 'PNG', 'WEBP', 'SVG', 'HEIC'];
const ROOT_FOLDER: Folder = {
  id: 0,
  name: 'Root folder',
  village_id: 0,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

type UploadStatus = 'pending' | 'uploading' | 'completed' | 'failed';

interface UploadFileItem {
  id: string;
  file: File;
  fileName: string;
  previewUrl: string;
  size: number;
  formattedSize: string;
  width?: number;
  height?: number;
  status: UploadStatus;
  progress: number;
  speed?: string;
  error?: string;
  validationError?: string;
  startedAt?: number;
  uploadedBytes: number;
  totalBytes: number;
}

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
};

const resolveStatusLabel = (status: UploadStatus) => {
  switch (status) {
    case 'pending':
      return 'Pending';
    case 'uploading':
      return 'Uploading';
    case 'completed':
      return 'Completed';
    case 'failed':
      return 'Failed';
    default:
      return 'Pending';
  }
};

const UploadPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const { folders, loading: foldersLoading, error: foldersError } = useAppSelector((state) => state.folder);
  const { loading: uploadLoading, error: uploadError } = useAppSelector((state) => state.upload);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFolder, setSelectedFolder] = useState<Folder>(ROOT_FOLDER);
  const [folderSearch, setFolderSearch] = useState('');
  const [extraFolders, setExtraFolders] = useState<Folder[]>([]);
  const [newFolderName, setNewFolderName] = useState('');
  const [folderCreateError, setFolderCreateError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [fileItems, setFileItems] = useState<UploadFileItem[]>([]);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [cancelRequested, setCancelRequested] = useState(false);
  const [openSections, setOpenSections] = useState({ ready: true, uploading: true, completed: true, failed: true });
  const [lastSuccessSummary, setLastSuccessSummary] = useState<{ count: number; size: number } | null>(null);

  const folderList = useMemo(() => [ROOT_FOLDER, ...extraFolders, ...folders], [extraFolders, folders]);

  const filteredFolders = useMemo(() => {
    const query = folderSearch.trim().toLowerCase();
    return folderList.filter((folder) => folder.name.toLowerCase().includes(query));
  }, [folderList, folderSearch]);

  const readyFiles = fileItems.filter((item) => item.status === 'pending');
  const uploadingFiles = fileItems.filter((item) => item.status === 'uploading');
  const completedFiles = fileItems.filter((item) => item.status === 'completed');
  const failedFiles = fileItems.filter((item) => item.status === 'failed');

  const totalSelectedSize = useMemo(
    () => fileItems.reduce((sum, item) => sum + item.size, 0),
    [fileItems]
  );

  const hasActiveUploads = uploadingFiles.length > 0;
  const isBusy = uploadLoading || hasActiveUploads;

  useEffect(() => {
    dispatch(fetchFolders());
  }, [dispatch]);

  useEffect(() => {
    if (foldersError) {
      setGlobalError(foldersError);
    }
  }, [foldersError]);

  useEffect(() => {
    if (uploadError) {
      setGlobalError(uploadError);
    }
  }, [uploadError]);

  useEffect(() => {
    return () => {
      fileItems.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadImageDimensions = (previewUrl: string) =>
    new Promise<{ width: number; height: number }>((resolve) => {
      const image = new Image();
      image.src = previewUrl;
      image.onload = () => resolve({ width: image.width, height: image.height });
      image.onerror = () => resolve({ width: 0, height: 0 });
    });

  const createUploadItem = async (file: File): Promise<UploadFileItem> => {
    const previewUrl = URL.createObjectURL(file);
    const { width, height } = await loadImageDimensions(previewUrl);
    return {
      id: `${file.name}-${file.size}-${file.lastModified}-${Date.now()}`,
      file,
      fileName: file.name,
      previewUrl,
      size: file.size,
      formattedSize: formatBytes(file.size),
      width: width || undefined,
      height: height || undefined,
      status: 'pending',
      progress: 0,
      speed: undefined,
      uploadedBytes: 0,
      totalBytes: file.size,
    };
  };

  const validateFile = (file: File) => {
    const allowedExtensions = /\.(jpe?g|png|webp|svg|heic)$/i;
    if (!file.type.startsWith('image/') && !allowedExtensions.test(file.name)) {
      return 'Unsupported format';
    }
    if (file.size > MAX_UPLOAD_SIZE) {
      return 'File too large';
    }
    return null;
  };

  const addFiles = async (files: File[]) => {
    setGlobalError(null);
    const incoming = Array.from(files);
    if (incoming.length === 0) {
      setGlobalError('No files were selected.');
      return;
    }

    const newItems: UploadFileItem[] = [];
    for (const file of incoming) {
      const validationError = validateFile(file);
      const item = await createUploadItem(file);
      if (validationError) {
        item.status = 'failed';
        item.error = validationError;
        item.validationError = validationError;
        item.progress = 0;
      }
      newItems.push(item);
    }

    setFileItems((prev) => [...prev, ...newItems]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = () => {
    setDragActive(false);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    addFiles(Array.from(event.dataTransfer.files));
  };

  const handleBrowseFiles = () => {
    fileInputRef.current?.click();
  };

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      addFiles(Array.from(event.target.files));
    }
  };

  const handleRemoveFile = (fileId: string) => {
    setFileItems((prev) => {
      const removed = prev.find((item) => item.id === fileId);
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      return prev.filter((item) => item.id !== fileId);
    });
  };

  const handleRemoveAll = () => {
    fileItems.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    setFileItems([]);
    setLastSuccessSummary(null);
    setGlobalError(null);
  };

  const handleCreateFolder = () => {
    setFolderCreateError(null);
    const name = newFolderName.trim();
    if (!name) {
      setFolderCreateError('Folder name is required.');
      return;
    }
    if (folderList.some((folder) => folder.name.toLowerCase() === name.toLowerCase())) {
      setFolderCreateError('A folder with this name already exists.');
      return;
    }

    const newFolder: Folder = {
      id: Date.now(),
      name,
      village_id: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setExtraFolders((prev) => [newFolder, ...prev]);
    setSelectedFolder(newFolder);
    setNewFolderName('');
    setFolderSearch('');
  };

  const updateFileItem = (fileId: string, updates: Partial<UploadFileItem>) => {
    setFileItems((prev) => prev.map((item) => (item.id === fileId ? { ...item, ...updates } : item)));
  };

  const uploadItem = async (item: UploadFileItem) => {
    const start = Date.now();
    updateFileItem(item.id, { status: 'uploading', progress: 6, startedAt: start, uploadedBytes: 0, error: undefined });

    const interval = window.setInterval(() => {
      setFileItems((prev) =>
        prev.map((current) => {
          if (current.id !== item.id || current.status !== 'uploading') return current;
          const nextProgress = Math.min(current.progress + Math.random() * 10 + 6, 90);
          return { ...current, progress: nextProgress };
        })
      );
    }, 300);

    let succeeded = false;

    try {
      await dispatch(uploadImage({ file: item.file, folderId: selectedFolder?.id || undefined })).unwrap();
      const elapsedSeconds = Math.max((Date.now() - start) / 1000, 0.5);
      const speed = `${(item.size / elapsedSeconds / 1024 / 1024).toFixed(2)} MB/s`;
      updateFileItem(item.id, { progress: 100, status: 'completed', speed, uploadedBytes: item.totalBytes });
      succeeded = true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Network error';
      updateFileItem(item.id, { status: 'failed', progress: 0, error: message });
      setGlobalError(message);
    } finally {
      window.clearInterval(interval);
    }

    return succeeded;
  };

  const handleUploadAll = async () => {
    if (readyFiles.length === 0) {
      setGlobalError('No files are ready to upload.');
      return;
    }

    setGlobalError(null);
    setCancelRequested(false);
    const queued = readyFiles;
    let successCount = 0;
    let successSize = 0;

    for (const item of queued) {
      if (cancelRequested) {
        updateFileItem(item.id, { status: 'failed', error: 'Upload canceled', progress: 0 });
        continue;
      }
      const succeeded = await uploadItem(item);
      if (succeeded) {
        successCount += 1;
        successSize += item.size;
      }
    }

    if (successCount > 0) {
      setLastSuccessSummary({ count: successCount, size: successSize });
    }
  };

  const handleRetry = async (fileId: string) => {
    const item = fileItems.find((current) => current.id === fileId);
    if (!item) return;
    const succeeded = await uploadItem(item);
    if (succeeded) {
      setLastSuccessSummary((previous) => ({
        count: (previous?.count || 0) + 1,
        size: (previous?.size || 0) + item.size,
      }));
    }
  };

  const handleCancelUpload = () => {
    setCancelRequested(true);
    setGlobalError('Canceling current uploads...');
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-7xl px-4 pt-6 pb-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">Upload Media</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Upload and organize images into folders.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={handleBrowseFiles} variant="primary" className="px-5 py-3" icon={UploadCloud}>
              Upload Files
            </Button>
            <a
              href="/images"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-100 px-5 py-3 text-sm font-medium text-slate-900 transition hover:bg-slate-200"
            >
              View Gallery
            </a>
          </div>
        </div>

        {(globalError || uploadError) && (
          <Card className="mb-6 rounded-2xl border border-red-200 bg-red-50 shadow-sm">
            <CardBody>
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-1 h-5 w-5 text-red-600" />
                <div>
                  <p className="text-sm font-semibold text-red-900">Upload issue</p>
                  <p className="mt-1 text-sm text-red-700">{globalError || uploadError}</p>
                </div>
              </div>
            </CardBody>
          </Card>
        )}

        {lastSuccessSummary && (
          <Card className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 shadow-sm">
            <CardBody>
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-emerald-700">
                    <CheckCircle2 className="h-5 w-5" />
                    <p className="text-sm font-semibold">Upload completed successfully</p>
                  </div>
                  <p className="mt-2 text-sm text-slate-700">
                    {lastSuccessSummary.count} files uploaded — {formatBytes(lastSuccessSummary.size)} total.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href="/images"
                    className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-900 transition hover:bg-slate-50"
                  >
                    View Gallery
                  </a>
                  <Button onClick={handleBrowseFiles} variant="primary" className="px-4 py-2">
                    Upload More Files
                  </Button>
                </div>
              </div>
            </CardBody>
          </Card>
        )}

        <div className="grid gap-6 xl:grid-cols-[1.5fr_0.85fr]">
          <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <CardBody className="p-6 sm:p-8">
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`relative flex min-h-[260px] flex-col items-center justify-center gap-4 rounded-3xl border border-dashed p-8 text-center transition-all duration-200 ${
                  dragActive
                    ? 'border-blue-400 bg-blue-50 shadow-[0_0_0_4px_rgba(59,130,246,0.08)]'
                    : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div className="rounded-full bg-slate-100 p-5 text-slate-700 shadow-sm">
                  <UploadCloud className="h-10 w-10" />
                </div>
                <div>
                  <p className="text-lg font-semibold text-slate-900">Drop files to upload</p>
                  <p className="mt-2 text-sm text-slate-600">
                    Drag & drop images here or browse files from your device.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Button variant="primary" onClick={handleBrowseFiles} className="px-5 py-3">
                    Click to Browse Files
                  </Button>
                  <span className="text-sm text-slate-500">Supports multiple files</span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-white px-4 py-3 text-left shadow-sm">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Formats</p>
                    <p className="mt-2 text-sm font-medium text-slate-900">{SUPPORTED_FORMATS.join(', ')}</p>
                  </div>
                  <div className="rounded-2xl bg-white px-4 py-3 text-left shadow-sm">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Max file size</p>
                    <p className="mt-2 text-sm font-medium text-slate-900">{formatBytes(MAX_UPLOAD_SIZE)}</p>
                  </div>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileInputChange}
                  className="hidden"
                />
              </div>
            </CardBody>
          </Card>

          <div className="space-y-6">
            <Card className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <CardHeader className="flex items-center justify-between gap-3 px-6 py-5">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Upload Summary</p>
                  <p className="mt-1 text-sm text-slate-500">A compact overview of selected files and folder choice.</p>
                </div>
                <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-600">
                  {fileItems.length} selected
                </div>
              </CardHeader>
              <CardBody className="px-6 py-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Total size</p>
                    <p className="mt-2 text-base font-semibold text-slate-900">{formatBytes(totalSelectedSize)}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Selected folder</p>
                    <p className="mt-2 text-base font-semibold text-slate-900">{selectedFolder?.name || 'Root folder'}</p>
                  </div>
                </div>
                <div className="mt-4 rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Supported formats</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {SUPPORTED_FORMATS.map((format) => (
                      <span key={format} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
                        {format}
                      </span>
                    ))}
                  </div>
                </div>
              </CardBody>
            </Card>

            <Card className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <CardHeader className="border-b border-slate-200 px-6 py-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-slate-900">
                    <FolderIcon className="h-5 w-5 text-slate-500" />
                    <p className="text-sm font-semibold">Folder selector</p>
                  </div>
                </div>
              </CardHeader>
              <CardBody className="px-6 py-5">
                <div className="space-y-4">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      value={folderSearch}
                      onChange={(event) => setFolderSearch(event.target.value)}
                      placeholder="Search folders"
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div className="space-y-3 max-h-52 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2">
                    {foldersLoading ? (
                      Array.from({ length: 3 }).map((_, index) => (
                        <div key={index} className="h-14 animate-pulse rounded-2xl bg-slate-100" />
                      ))
                    ) : filteredFolders.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 p-4 text-sm text-slate-500">
                        No folder matches your search.
                      </div>
                    ) : (
                      filteredFolders.map((folder) => (
                        <button
                          key={folder.id}
                          type="button"
                          onClick={() => setSelectedFolder(folder)}
                          className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition ${
                            selectedFolder?.id === folder.id
                              ? 'bg-slate-100 text-slate-900 shadow-sm'
                              : 'hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <FolderIcon className="h-4 w-4 text-slate-500" />
                          <span className="truncate text-sm font-medium">{folder.name}</span>
                        </button>
                      ))
                    )}
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">Create folder</p>
                        <p className="mt-1 text-sm text-slate-500">Add a new folder without leaving the upload workflow.</p>
                      </div>
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <input
                          value={newFolderName}
                          onChange={(event) => setNewFolderName(event.target.value)}
                          placeholder="New folder name"
                          className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
                        />
                        <Button onClick={handleCreateFolder} variant="primary" size="sm" icon={Plus} className="whitespace-nowrap">
                          Add folder
                        </Button>
                      </div>
                    </div>
                    {folderCreateError && <p className="mt-3 text-sm text-red-600">{folderCreateError}</p>}
                  </div>
                </div>
              </CardBody>
            </Card>
          </div>
        </div>

        <div className="mt-6 space-y-6">
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900">Upload queue</p>
              <p className="mt-1 text-sm text-slate-500">Manage the files ready to upload, in progress, and completed.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                onClick={handleUploadAll}
                variant="primary"
                disabled={readyFiles.length === 0 || isBusy}
              >
                Upload All
              </Button>
              <Button onClick={handleRemoveAll} variant="danger" disabled={fileItems.length === 0 || isBusy}>
                Remove All
              </Button>
              <Button onClick={handleBrowseFiles} variant="secondary" disabled={isBusy}>
                Add More Files
              </Button>
              <Button onClick={handleCancelUpload} variant="ghost" disabled={!hasActiveUploads}>
                Cancel Upload
              </Button>
            </div>
          </div>

          {['ready', 'uploading', 'completed', 'failed'].map((sectionKey) => {
            const section = sectionKey as keyof typeof openSections;
            const items =
              section === 'ready'
                ? readyFiles
                : section === 'uploading'
                ? uploadingFiles
                : section === 'completed'
                ? completedFiles
                : failedFiles;
            const sectionTitles: Record<string, string> = {
              ready: 'Ready to Upload',
              uploading: 'Uploading',
              completed: 'Completed',
              failed: 'Failed',
            };
            const sectionDescriptions: Record<string, string> = {
              ready: 'Files waiting for the next upload pass.',
              uploading: 'Active uploads in progress.',
              completed: 'Completed uploads and ready for review.',
              failed: 'Files with issues or upload failures.',
            };

            return (
              <Card key={section} className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <CardHeader className="flex cursor-pointer items-center justify-between gap-3 px-6 py-5" onClick={() => setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }))}>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{sectionTitles[section]}</p>
                    <p className="mt-1 text-sm text-slate-500">{sectionDescriptions[section]}</p>
                  </div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
                    <span>{items.length}</span>
                    <span className="rounded-full bg-slate-100 px-3 py-1">{openSections[section] ? 'Collapse' : 'Expand'}</span>
                  </div>
                </CardHeader>
                {openSections[section] && (
                  <CardBody className="space-y-4 px-6 py-5">
                    {items.length === 0 ? (
                      <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
                        {section === 'ready'
                          ? 'Add files to begin your upload queue.'
                          : section === 'uploading'
                          ? 'No active uploads yet.'
                          : section === 'completed'
                          ? 'No files have finished uploading.'
                          : 'No failed uploads at the moment.'}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {items.map((item) => (
                          <div
                            key={item.id}
                            className="group flex flex-col gap-4 rounded-3xl border border-slate-200 bg-slate-50 p-4 transition hover:-translate-y-0.5 hover:shadow-sm sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="flex items-center gap-4">
                              <div className="relative h-20 w-20 overflow-hidden rounded-3xl border border-slate-200 bg-white">
                                <img
                                  src={item.previewUrl}
                                  alt={item.fileName}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-900">{item.fileName}</p>
                                <p className="mt-1 text-xs text-slate-500">
                                  {item.width && item.height ? `${item.width}×${item.height}` : 'Resolution pending'} · {item.formattedSize}
                                </p>
                                {item.error && <p className="mt-2 text-xs text-red-600">{item.error}</p>}
                              </div>
                            </div>

                            <div className="flex flex-col gap-3 text-right sm:w-52">
                              <div className="flex flex-col gap-2">
                                <div className="flex items-center justify-between gap-2 text-xs uppercase tracking-[0.18em] text-slate-500">
                                  <span>{resolveStatusLabel(item.status)}</span>
                                  <span>{Math.round(item.progress)}%</span>
                                </div>
                                <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                                  <div
                                    className={`h-full transition-all ${
                                      item.status === 'completed'
                                        ? 'bg-emerald-500'
                                        : item.status === 'failed'
                                        ? 'bg-red-500'
                                        : 'bg-blue-500'
                                    }`}
                                    style={{ width: `${item.progress}%` }}
                                  />
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center justify-end gap-2">
                                {item.speed && <span className="text-xs text-slate-500">{item.speed}</span>}
                                {item.status === 'failed' && !(item.validationError && item.validationError !== '') ? (
                                  <Button size="sm" variant="secondary" icon={RefreshCcw} onClick={() => handleRetry(item.id)}>
                                    Retry
                                  </Button>
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() => handleRemoveFile(item.id)}
                                  className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
                                >
                                  <Trash2 className="h-3.5 w-3.5" /> Remove
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardBody>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </MainLayout>
  );
};

export default UploadPage;
