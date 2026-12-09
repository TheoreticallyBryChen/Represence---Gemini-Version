'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { X, Download, Check, Shield, FolderSync, RefreshCw, Package, Upload, Unlink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import CodeExplorer from '@/components/CodeExplorer';
import IconExporter from '@/components/IconExporter';
import {
  clearSavedDirectoryHandle,
  downloadChromeWebStoreZip,
  getSavedDirectoryHandle,
  pickExtensionDirectory,
  supportsDirectorySync,
  syncExtensionToDirectory,
  syncUploadedAutoToDirectory,
  type DirectoryHandleLike,
  type ExtensionFileItem,
  type UploadedFileInputItem,
} from '@/lib/extension-bundle';

const subscribeNoop = () => () => {};

interface ExportDrawerProps {
  open: boolean;
  onClose: () => void;
  files: ExtensionFileItem[];
  onDownloadZip: () => Promise<void>;
  downloadingZip: boolean;
}

export default function ExportDrawer({
  open,
  onClose,
  files,
  onDownloadZip,
  downloadingZip,
}: ExportDrawerProps) {
  const [section, setSection] = useState<'install' | 'files' | 'icons'>('install');
  const dirSupported = useSyncExternalStore(subscribeNoop, supportsDirectorySync, () => false);
  const [savedHandle, setSavedHandle] = useState<DirectoryHandleLike | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');
  const [syncError, setSyncError] = useState('');
  const [packagingCws, setPackagingCws] = useState(false);
  const [legalAgreed, setLegalAgreed] = useState(false);
  const [legalDocOpen, setLegalDocOpen] = useState(false);
  const [legalDocTab, setLegalDocTab] = useState<'tos' | 'privacy'>('tos');
  const [uploadMenuOpen, setUploadMenuOpen] = useState(false);
  const [dropActive, setDropActive] = useState(false);
  const uploadFolderInputRef = useRef<HTMLInputElement | null>(null);
  const uploadZipInputRef = useRef<HTMLInputElement | null>(null);
  const uploadMenuWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    getSavedDirectoryHandle().then((h) => {
      if (h) setSavedHandle(h);
    });
  }, []);

  useEffect(() => {
    if (!uploadMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (uploadMenuWrapRef.current && !uploadMenuWrapRef.current.contains(e.target as Node)) {
        setUploadMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setUploadMenuOpen(false);
    };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [uploadMenuOpen]);

  const handleSyncToFolder = async (chooseNewFolder = false) => {
    if (!legalAgreed) {
      setSyncError('Please agree to the Terms of Service and Privacy Policy before syncing.');
      return;
    }
    setSyncError('');
    setSyncMsg('');
    setSyncing(true);
    try {
      const handle = chooseNewFolder || !savedHandle ? await pickExtensionDirectory() : savedHandle;
      setSavedHandle(handle);
      const { fileCount } = await syncExtensionToDirectory(files, handle);
      setSyncMsg(
        `Synced ${fileCount} files directly into "${handle.name}". Open Represence Settings → Reload Extension (or click Reload on chrome://extensions) — no need to unload!`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Folder sync failed.';
      if (err instanceof DOMException && err.name === 'AbortError') {
        setSyncError('');
      } else if (err instanceof DOMException && err.name === 'SecurityError') {
        setSyncError(
          'Browser security blocks folder picking inside an embedded frame. Open this page in its own Chrome tab, then click Sync.'
        );
      } else {
        setSyncError(msg);
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleUnlinkFolder = async () => {
    setSyncError('');
    await clearSavedDirectoryHandle();
    setSavedHandle(null);
    setSyncMsg('Unlinked Automatic Update Folder.');
  };

  const ensureUploadFolderReady = async (): Promise<DirectoryHandleLike | null> => {
    if (!legalAgreed) {
      setSyncError('Please agree to the Terms of Service and Privacy Policy before uploading an update.');
      return null;
    }
    setSyncError('');
    setSyncMsg('');
    if (savedHandle) return savedHandle;
    try {
      const handle = await pickExtensionDirectory();
      setSavedHandle(handle);
      if (typeof navigator !== 'undefined' && navigator.userActivation && !navigator.userActivation.isActive) {
        setSyncMsg(`Linked "${handle.name}". Click Upload Update again to choose your .zip or folder.`);
        return null;
      }
      return handle;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return null;
      if (err instanceof DOMException && err.name === 'SecurityError') {
        setSyncError(
          'Browser security blocks folder picking inside an embedded frame. Open this page in its own Chrome tab, then try again.'
        );
        return null;
      }
      setSyncError(err instanceof Error ? err.message : 'Could not link folder.');
      return null;
    }
  };

  const handleToggleUploadMenu = async () => {
    if (uploadMenuOpen) {
      setUploadMenuOpen(false);
      return;
    }
    const handle = await ensureUploadFolderReady();
    if (!handle) return;
    setUploadMenuOpen(true);
  };

  const runUnifiedUpload = async (items: UploadedFileInputItem[]) => {
    if (items.length === 0) return;
    setSyncError('');
    setSyncMsg('');
    setSyncing(true);
    try {
      const handle = savedHandle || (await pickExtensionDirectory());
      setSavedHandle(handle);
      const { fileCount, version, kind } = await syncUploadedAutoToDirectory(items, handle);
      setSyncMsg(
        `${kind === 'zip' ? 'Imported .zip' : 'Uploaded folder'} v${version} (${fileCount} files) into "${handle.name}". Click Reload Extension in Represence Settings to apply (Settings will reopen automatically).`
      );
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Manual update upload failed.');
    } finally {
      setSyncing(false);
    }
  };

  const handleUnifiedFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const items: UploadedFileInputItem[] = Array.from(fileList).map((file) => ({ file }));
    e.target.value = '';
    await runUnifiedUpload(items);
  };

  const readDroppedEntryFiles = async (
    entry: FileSystemEntry,
    prefix = ''
  ): Promise<UploadedFileInputItem[]> => {
    if (entry.isFile) {
      const file = await new Promise<File>((resolve, reject) =>
        (entry as FileSystemFileEntry).file(resolve, reject)
      );
      const relPath = prefix ? `${prefix}/${entry.name}` : entry.name;
      return [{ file, relPath }];
    }
    if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader();
      const results: UploadedFileInputItem[] = [];
      const nextPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
      const readBatch = () =>
        new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
      let batch = await readBatch();
      while (batch.length > 0) {
        for (const child of batch) {
          results.push(...(await readDroppedEntryFiles(child, nextPrefix)));
        }
        batch = await readBatch();
      }
      return results;
    }
    return [];
  };

  const handleUnifiedDrop = async (e: React.DragEvent) => {
    if (!e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault();
    e.stopPropagation();
    setDropActive(false);
    setUploadMenuOpen(false);
    const ready = await ensureUploadFolderReady();
    if (!ready) return;

    const dtItems = Array.from(e.dataTransfer.items || []);
    const collected: UploadedFileInputItem[] = [];
    for (const dtItem of dtItems) {
      if (dtItem.kind !== 'file') continue;
      const entry =
        typeof dtItem.webkitGetAsEntry === 'function' ? dtItem.webkitGetAsEntry() : null;
      if (entry) {
        collected.push(...(await readDroppedEntryFiles(entry)));
      } else {
        const f = dtItem.getAsFile();
        if (f) collected.push({ file: f, relPath: f.name });
      }
    }
    if (collected.length === 0 && e.dataTransfer.files?.length) {
      for (const f of Array.from(e.dataTransfer.files)) {
        collected.push({ file: f });
      }
    }
    await runUnifiedUpload(collected);
  };

  const handleDownloadCws = async () => {
    if (!legalAgreed) return;
    setPackagingCws(true);
    try {
      await downloadChromeWebStoreZip(files);
    } finally {
      setPackagingCws(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/35 dark:bg-black/60 backdrop-blur-[1px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-3xl bg-white dark:bg-zinc-900 border-l border-slate-200 dark:border-zinc-800 h-full flex flex-col shadow-xl"
            aria-label="Export Chrome Extension"
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
                  Install &amp; Update Extension
                </h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  Sync updates directly into your local extension folder or download the release package.
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (legalAgreed) void onDownloadZip();
                  }}
                  disabled={downloadingZip || !legalAgreed}
                  title={
                    legalAgreed
                      ? 'Download unpacked Represence extension bundle'
                      : 'Agree to the Terms of Service & Privacy Policy below first'
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white dark:text-zinc-950 bg-zinc-900 dark:bg-zinc-100 rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{downloadingZip ? 'Packaging...' : 'Download .zip'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close drawer"
                  className="p-2 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-6 pt-3 pb-2 border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/60 flex items-center gap-2">
              {[
                { id: 'install', label: 'Install & Update' },
                { id: 'files', label: 'Extension Files' },
                { id: 'icons', label: 'Icon Exporter' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSection(tab.id as 'install' | 'files' | 'icons')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    section === tab.id
                      ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-700'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="px-6 py-3 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-950/80 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2.5 text-xs font-medium text-slate-800 dark:text-zinc-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={legalAgreed}
                    onChange={(e) => {
                      setLegalAgreed(e.target.checked);
                      if (e.target.checked && syncError.includes('Terms of Service')) {
                        setSyncError('');
                      }
                    }}
                    className="w-4 h-4 rounded border-slate-300 dark:border-zinc-600 accent-zinc-900 dark:accent-zinc-100 cursor-pointer"
                  />
                  <span>
                    I have read and agree to the Represence{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setLegalDocTab('tos');
                        setLegalDocOpen(true);
                      }}
                      className="underline font-semibold text-indigo-600 dark:text-indigo-400"
                    >
                      Terms of Service
                    </button>{' '}
                    and{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setLegalDocTab('privacy');
                        setLegalDocOpen(true);
                      }}
                      className="underline font-semibold text-indigo-600 dark:text-indigo-400"
                    >
                      Privacy Policy
                    </button>
                    .
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => setLegalDocOpen((prev) => !prev)}
                  className="text-xs font-medium text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 underline"
                >
                  {legalDocOpen ? 'Hide Terms & Privacy' : 'Read Terms & Privacy'}
                </button>
              </div>

              {legalDocOpen && (
                <div className="border border-slate-200 dark:border-zinc-800 rounded-lg bg-white dark:bg-zinc-900 p-3.5 space-y-2.5 text-xs text-slate-600 dark:text-zinc-300">
                  <div className="flex items-center gap-1.5 border-b border-slate-200 dark:border-zinc-800 pb-2">
                    <button
                      type="button"
                      onClick={() => setLegalDocTab('tos')}
                      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                        legalDocTab === 'tos'
                          ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950'
                          : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      Terms of Service
                    </button>
                    <button
                      type="button"
                      onClick={() => setLegalDocTab('privacy')}
                      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                        legalDocTab === 'privacy'
                          ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950'
                          : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      Privacy Policy
                    </button>
                  </div>

                  {legalDocTab === 'tos' ? (
                    <div className="space-y-1.5 leading-relaxed max-h-40 overflow-y-auto pr-1">
                      <p className="font-semibold text-slate-900 dark:text-zinc-100">
                        GNU AGPLv3 Open-Source Software · Provided &ldquo;AS IS&rdquo;
                      </p>
                      <p>
                        Represence runs strictly inside your browser under the GNU Affero General Public License v3 (GNU AGPLv3) with no warranty or SLA. Connecting your Discord session over Gateway v10 or visiting third-party streaming sites is at your direction and subject to those services&apos; terms.
                      </p>
                      <p>
                        Do not distribute modified copies without honoring GNU AGPLv3 source-disclosure terms. Questions:{' '}
                        <a href="mailto:contact.brcsh@gmail.com" className="underline text-indigo-600 dark:text-indigo-400">
                          contact.brcsh@gmail.com
                        </a>
                        .
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5 leading-relaxed max-h-40 overflow-y-auto pr-1">
                      <p className="font-semibold text-slate-900 dark:text-zinc-100">
                        Zero Telemetry · Local 256-bit AES-GCM Encryption
                      </p>
                      <p>
                        Represence operates no developer servers, analytics, or telemetry. Your optional Discord session token is encrypted locally with Web Crypto AES-GCM and stored in IndexedDB/Chrome storage alongside your Site Access Rules and Watch Together settings.
                      </p>
                      <p>
                        Direct browser requests go only to Discord Gateway/API (strip-cleaned Watch URLs), AniList GraphQL (anime artwork lookup), and GitHub Releases (updates). Contact:{' '}
                        <a href="mailto:contact.brcsh@gmail.com" className="underline text-indigo-600 dark:text-indigo-400">
                          contact.brcsh@gmail.com
                        </a>
                        .
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {section === 'install' && (
                <div className="space-y-5">
                  <div
                    onDragOver={(e) => {
                      if (e.dataTransfer?.types?.includes('Files')) {
                        e.preventDefault();
                        setDropActive(true);
                      }
                    }}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                        setDropActive(false);
                      }
                    }}
                    onDrop={handleUnifiedDrop}
                    className={`border rounded-xl p-5 bg-slate-50 dark:bg-zinc-950/60 space-y-3 transition-colors ${
                      dropActive
                        ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 dark:border-zinc-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                          Direct Folder Sync
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-zinc-400 mt-0.5 leading-relaxed">
                          Select your unpacked{' '}
                          <code className="font-mono bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 px-1 py-0.5 rounded">
                            represence-extension
                          </code>{' '}
                          folder once. Updates overwrite extension files in-place while preserving your encrypted token and settings.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {dirSupported ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSyncToFolder(false)}
                            disabled={syncing || !legalAgreed}
                            title={
                              legalAgreed
                                ? 'Sync bundle to your local folder'
                                : 'Agree to the Terms of Service & Privacy Policy above first'
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white dark:text-zinc-950 bg-zinc-900 dark:bg-zinc-100 rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            {syncing ? (
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <FolderSync className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {syncing
                                ? 'Syncing files...'
                                : savedHandle
                                ? `Sync Latest to "${savedHandle.name}"`
                                : 'Select Folder & Sync Files'}
                            </span>
                          </button>

                          {savedHandle && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleSyncToFolder(true)}
                                disabled={syncing || !legalAgreed}
                                className="px-3 py-2 text-xs font-medium text-slate-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                              >
                                Change Folder
                              </button>
                              <button
                                type="button"
                                onClick={handleUnlinkFolder}
                                disabled={syncing}
                                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300 bg-white dark:bg-zinc-900 border border-red-200 dark:border-red-900/70 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                              >
                                <Unlink className="w-3.5 h-3.5" />
                                <span>Unlink</span>
                              </button>
                            </>
                          )}

                          <div ref={uploadMenuWrapRef} className="relative inline-flex">
                            <button
                              type="button"
                              onClick={handleToggleUploadMenu}
                              disabled={syncing || !legalAgreed}
                              aria-haspopup="menu"
                              aria-expanded={uploadMenuOpen}
                              title={
                                legalAgreed
                                  ? 'Upload a .zip archive or unpacked folder (click to choose, or drop either here)'
                                  : 'Agree to the Terms of Service & Privacy Policy above first'
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span>Upload Update (.zip / Folder)</span>
                            </button>

                            {uploadMenuOpen && (
                              <div
                                role="menu"
                                className="absolute left-0 top-[calc(100%+6px)] z-30 w-60 p-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 shadow-xl space-y-0.5"
                              >
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setUploadMenuOpen(false);
                                    uploadZipInputRef.current?.click();
                                  }}
                                  className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                                >
                                  <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                                    Choose .zip File
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                                    Auto-extracts a packaged .zip release
                                  </div>
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setUploadMenuOpen(false);
                                    uploadFolderInputRef.current?.click();
                                  }}
                                  className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                                >
                                  <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                                    Choose Folder
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                                    Select an unpacked extension directory
                                  </div>
                                </button>
                              </div>
                            )}
                          </div>

                          <input
                            ref={uploadFolderInputRef}
                            type="file"
                            multiple
                            hidden
                            onChange={handleUnifiedFileInputChange}
                            {...({ webkitdirectory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
                          />
                          <input
                            ref={uploadZipInputRef}
                            type="file"
                            accept=".zip,application/zip,application/x-zip-compressed"
                            hidden
                            onChange={handleUnifiedFileInputChange}
                          />
                        </>
                      ) : (
                        <span className="text-xs text-slate-600 dark:text-zinc-400">
                          Direct folder sync requires Chrome or Edge on desktop. Use Download .zip above instead.
                        </span>
                      )}
                    </div>

                    {syncMsg && (
                      <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg px-3 py-2">
                        {syncMsg}
                      </div>
                    )}
                    {syncError && (
                      <div className="text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2 space-y-1.5">
                        <div>{syncError}</div>
                        <a
                          href="?export=1"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block underline font-semibold text-red-800 dark:text-red-200"
                        >
                          Open updater in a standalone tab
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="border border-slate-200 dark:border-zinc-800 rounded-xl p-5 bg-white dark:bg-zinc-900 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                          Automatic Releases &amp; Chrome Web Store
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-zinc-400 mt-0.5 leading-relaxed">
                          Download packaged releases directly from GitHub or use the Chrome Web Store archive for automatic browser updates.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href="https://github.com/TheoreticallyBryChen/Represence---Gemini-Version/releases/latest"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
                        >
                          <span>GitHub Releases</span>
                        </a>
                        <button
                          type="button"
                          onClick={handleDownloadCws}
                          disabled={packagingCws || !legalAgreed}
                          title={
                            legalAgreed
                              ? 'Download Chrome Web Store archive'
                              : 'Agree to the Terms of Service & Privacy Policy above first'
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 dark:text-zinc-100 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                        >
                          <Package className="w-3.5 h-3.5" />
                          <span>{packagingCws ? 'Packaging...' : 'Download Web Store .zip'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="border border-slate-200 dark:border-zinc-800 rounded-xl p-5 bg-white dark:bg-zinc-900 space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                      First-Time Installation in Chrome
                    </h3>
                    <ol className="space-y-2 text-sm text-slate-700 dark:text-zinc-300 list-decimal list-inside">
                      <li>
                        Download the <strong className="font-semibold text-slate-900 dark:text-zinc-100">.zip</strong> bundle and extract the{' '}
                        <code className="font-mono text-xs bg-slate-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">represence-extension</code> folder.
                      </li>
                      <li>
                        Open{' '}
                        <code className="font-mono text-xs bg-slate-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">chrome://extensions</code> and enable <strong className="font-semibold text-slate-900 dark:text-zinc-100">Developer mode</strong>.
                      </li>
                      <li>
                        Click <strong className="font-semibold text-slate-900 dark:text-zinc-100">Load unpacked</strong> and select the extracted folder.
                      </li>
                    </ol>
                  </div>

                  <div className="border border-slate-200 dark:border-zinc-800 rounded-xl p-5 bg-slate-50 dark:bg-zinc-950/60 space-y-2.5">
                    <div className="flex items-center gap-2 text-slate-900 dark:text-zinc-100">
                      <Shield className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      <h3 className="text-sm font-semibold">Privacy &amp; Security</h3>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                      Credentials are encrypted locally with AES-GCM via the Web Crypto API before storage and transmitted only over direct Discord Gateway v10 WebSockets.
                    </p>
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-zinc-400 pt-1">
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>Write-only token input with encrypted browser storage</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>Sensitive query parameters stripped from shared watch links</span>
                      </li>
                    </ul>
                  </div>
                </div>
              )}

              {section === 'files' && <CodeExplorer files={files} />}
              {section === 'icons' && <IconExporter />}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
