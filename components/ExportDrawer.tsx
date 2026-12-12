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
            className="fixed inset-0 bg-slate-900/40 dark:bg-black/65 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
            className="relative z-10 w-full max-w-3xl bg-white dark:bg-[#202124] border-l border-[rgba(15,23,42,0.11)] dark:border-white/12 h-full flex flex-col shadow-[0_14px_40px_rgba(0,0,0,0.45)]"
            aria-label="Export Chrome Extension"
          >
            <div className="px-6 py-4 bg-[#F8FAFD]/92 dark:bg-[#242528]/92 backdrop-blur-[18px] border-b border-[rgba(15,23,42,0.11)] dark:border-white/12 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-[#1F1F1F] dark:text-[#E8EAED]">
                  Install &amp; Update Extension
                </h2>
                <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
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
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white dark:text-[#062E6F] bg-[#0B57D0] dark:bg-[#A8C7FA] rounded-full hover:bg-[#0842A0] dark:hover:bg-[#D3E3FD] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{downloadingZip ? 'Packaging...' : 'Download .zip'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close drawer"
                  className="p-2 text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-[#E8EAED] rounded-full hover:bg-[#E8EAED] dark:hover:bg-white/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-6 pt-3 pb-2.5 border-b border-[rgba(15,23,42,0.11)] dark:border-white/12 bg-[#F8FAFD] dark:bg-[#242528] flex items-center">
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#E9EEF6] dark:bg-[#28292C] border border-[rgba(15,23,42,0.11)] dark:border-white/12">
                {[
                  { id: 'install', label: 'Install & Update' },
                  { id: 'files', label: 'Extension Files' },
                  { id: 'icons', label: 'Icon Exporter' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSection(tab.id as 'install' | 'files' | 'icons')}
                    className={`px-3.5 py-1.5 text-xs rounded-full transition-colors whitespace-nowrap ${
                      section === tab.id
                        ? 'bg-white dark:bg-[#3C4043] text-[#1A73E8] dark:text-[#8AB4F8] font-semibold shadow-xs'
                        : 'text-[#5F6368] dark:text-[#9AA0A6] font-medium hover:text-[#1F1F1F] dark:hover:text-[#E8EAED]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="px-6 py-3 border-b border-[rgba(15,23,42,0.11)] dark:border-white/12 bg-[#E9EEF6]/65 dark:bg-[#28292C] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2.5 text-xs font-medium text-[#1F1F1F] dark:text-[#E8EAED] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={legalAgreed}
                    onChange={(e) => {
                      setLegalAgreed(e.target.checked);
                      if (e.target.checked && syncError.includes('Terms of Service')) {
                        setSyncError('');
                      }
                    }}
                    className="w-4 h-4 rounded border-[rgba(15,23,42,0.22)] dark:border-white/25 accent-[#0B57D0] dark:accent-[#A8C7FA] cursor-pointer"
                  />
                  <span>
                    I have read and agree to the Represence{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setLegalDocTab('tos');
                        setLegalDocOpen(true);
                      }}
                      className="underline font-semibold text-[#1A73E8] dark:text-[#8AB4F8]"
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
                      className="underline font-semibold text-[#1A73E8] dark:text-[#8AB4F8]"
                    >
                      Privacy Policy
                    </button>
                    .
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => setLegalDocOpen((prev) => !prev)}
                  className="text-xs font-medium text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-[#E8EAED] underline"
                >
                  {legalDocOpen ? 'Hide Terms & Privacy' : 'Read Terms & Privacy'}
                </button>
              </div>

              {legalDocOpen && (
                <div className="border border-[rgba(15,23,42,0.11)] dark:border-white/12 rounded-2xl bg-white dark:bg-[#303134] p-4 space-y-2.5 text-xs text-[#444746] dark:text-[#C4C7C5]">
                  <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#E9EEF6] dark:bg-[#28292C] border border-[rgba(15,23,42,0.11)] dark:border-white/12">
                    <button
                      type="button"
                      onClick={() => setLegalDocTab('tos')}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                        legalDocTab === 'tos'
                          ? 'bg-white dark:bg-[#3C4043] text-[#1A73E8] dark:text-[#8AB4F8] font-semibold'
                          : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-[#E8EAED]'
                      }`}
                    >
                      Terms of Service
                    </button>
                    <button
                      type="button"
                      onClick={() => setLegalDocTab('privacy')}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                        legalDocTab === 'privacy'
                          ? 'bg-white dark:bg-[#3C4043] text-[#1A73E8] dark:text-[#8AB4F8] font-semibold'
                          : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-[#E8EAED]'
                      }`}
                    >
                      Privacy Policy
                    </button>
                  </div>

                  {legalDocTab === 'tos' ? (
                    <div className="space-y-1.5 leading-relaxed max-h-40 overflow-y-auto pr-1">
                      <p className="font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                        GNU AGPLv3 Open-Source Software · Provided &ldquo;AS IS&rdquo;
                      </p>
                      <p>
                        Represence runs strictly inside your browser under the GNU Affero General Public License v3 (GNU AGPLv3) with no warranty or SLA. Connecting your Discord session over Gateway v10 or visiting third-party streaming sites is at your direction and subject to those services&apos; terms.
                      </p>
                      <p>
                        Do not distribute modified copies without honoring GNU AGPLv3 source-disclosure terms. Questions:{' '}
                        <a href="mailto:contact.brcsh@gmail.com" className="underline text-[#1A73E8] dark:text-[#8AB4F8]">
                          contact.brcsh@gmail.com
                        </a>
                        .
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5 leading-relaxed max-h-40 overflow-y-auto pr-1">
                      <p className="font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                        Zero Telemetry · Local 256-bit AES-GCM Encryption
                      </p>
                      <p>
                        Represence operates no developer servers, analytics, or telemetry. Your optional Discord session token is encrypted locally with Web Crypto AES-GCM and stored in IndexedDB/Chrome storage alongside your Site Access Rules and Watch Together settings.
                      </p>
                      <p>
                        Direct browser requests go only to Discord Gateway/API (strip-cleaned Watch URLs), AniList GraphQL (anime artwork lookup), and GitHub Releases (updates). Contact:{' '}
                        <a href="mailto:contact.brcsh@gmail.com" className="underline text-[#1A73E8] dark:text-[#8AB4F8]">
                          contact.brcsh@gmail.com
                        </a>
                        .
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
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
                    className={`border rounded-[22px] p-5 bg-[#E9EEF6] dark:bg-[#28292C] space-y-3 transition-colors ${
                      dropActive
                        ? 'border-[#1A73E8] dark:border-[#8AB4F8] ring-2 ring-[#1A73E8]/25'
                        : 'border-[rgba(15,23,42,0.11)] dark:border-white/12'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                          Direct Folder Sync
                        </h3>
                        <p className="text-xs text-[#444746] dark:text-[#C4C7C5] mt-0.5 leading-relaxed">
                          Select your unpacked{' '}
                          <code className="font-mono bg-white dark:bg-[#303134] border border-[rgba(15,23,42,0.11)] dark:border-white/12 px-1.5 py-0.5 rounded-md">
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
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white dark:text-[#062E6F] bg-[#0B57D0] dark:bg-[#A8C7FA] rounded-full hover:bg-[#0842A0] dark:hover:bg-[#D3E3FD] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
                                className="px-3.5 py-2 text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] bg-white dark:bg-[#3C4043] border border-[rgba(15,23,42,0.11)] dark:border-white/12 rounded-full hover:bg-[#E8EAED] dark:hover:bg-white/15 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                              >
                                Change Folder
                              </button>
                              <button
                                type="button"
                                onClick={handleUnlinkFolder}
                                disabled={syncing}
                                className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-[#D93025] dark:text-[#F28B82] bg-white dark:bg-[#303134] border border-[rgba(217,48,37,0.28)] dark:border-[rgba(242,139,130,0.35)] rounded-full hover:bg-[rgba(217,48,37,0.08)] dark:hover:bg-[rgba(242,139,130,0.14)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] bg-white dark:bg-[#3C4043] border border-[rgba(15,23,42,0.11)] dark:border-white/12 rounded-full hover:bg-[#E8EAED] dark:hover:bg-white/15 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span>Upload Update (.zip / Folder)</span>
                            </button>

                            {uploadMenuOpen && (
                              <div
                                role="menu"
                                className="absolute left-0 top-[calc(100%+6px)] z-30 w-64 p-1.5 rounded-2xl bg-[#F8FAFD]/98 dark:bg-[#28292C]/98 backdrop-blur-[18px] border border-[rgba(15,23,42,0.11)] dark:border-white/12 shadow-[0_14px_40px_rgba(0,0,0,0.35)] space-y-0.5"
                              >
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setUploadMenuOpen(false);
                                    uploadZipInputRef.current?.click();
                                  }}
                                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#E8EAED] dark:hover:bg-white/10 transition-colors"
                                >
                                  <div className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                                    Choose .zip File
                                  </div>
                                  <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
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
                                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#E8EAED] dark:hover:bg-white/10 transition-colors"
                                >
                                  <div className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                                    Choose Folder
                                  </div>
                                  <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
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
                        <span className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                          Direct folder sync requires Chrome or Edge on desktop. Use Download .zip above instead.
                        </span>
                      )}
                    </div>

                    {syncMsg && (
                      <div className="text-xs font-medium text-[#137333] dark:text-[#81C995] bg-[rgba(19,115,51,0.1)] dark:bg-[rgba(129,201,149,0.14)] border border-[rgba(19,115,51,0.26)] dark:border-[rgba(129,201,149,0.32)] rounded-2xl px-3.5 py-2.5">
                        {syncMsg}
                      </div>
                    )}
                    {syncError && (
                      <div className="text-xs font-medium text-[#D93025] dark:text-[#F28B82] bg-[rgba(217,48,37,0.1)] dark:bg-[rgba(242,139,130,0.14)] border border-[rgba(217,48,37,0.28)] dark:border-[rgba(242,139,130,0.35)] rounded-2xl px-3.5 py-2.5 space-y-1.5">
                        <div>{syncError}</div>
                        <a
                          href="?export=1"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block underline font-semibold"
                        >
                          Open updater in a standalone tab
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="border border-[rgba(15,23,42,0.11)] dark:border-white/12 rounded-[22px] p-5 bg-white dark:bg-[#303134] space-y-3 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                          Automatic Releases &amp; Chrome Web Store
                        </h3>
                        <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5 leading-relaxed">
                          Download packaged releases directly from GitHub or use the Chrome Web Store archive for automatic browser updates.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href="https://github.com/TheoreticallyBryChen/Represence---Gemini-Version/releases/latest"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] bg-[#F1F3F4] dark:bg-[#3C4043] border border-[rgba(15,23,42,0.11)] dark:border-white/12 rounded-full hover:bg-[#E8EAED] dark:hover:bg-white/15 transition-colors whitespace-nowrap"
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
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] bg-[#F1F3F4] dark:bg-[#3C4043] border border-[rgba(15,23,42,0.11)] dark:border-white/12 rounded-full hover:bg-[#E8EAED] dark:hover:bg-white/15 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                        >
                          <Package className="w-3.5 h-3.5" />
                          <span>{packagingCws ? 'Packaging...' : 'Download Web Store .zip'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="border border-[rgba(15,23,42,0.11)] dark:border-white/12 rounded-[22px] p-5 bg-white dark:bg-[#303134] space-y-3 shadow-xs">
                    <h3 className="text-sm font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                      First-Time Installation in Chrome
                    </h3>
                    <ol className="space-y-2 text-sm text-[#444746] dark:text-[#C4C7C5] list-decimal list-inside">
                      <li>
                        Download the <strong className="font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">.zip</strong> bundle and extract the{' '}
                        <code className="font-mono text-xs bg-[#F1F3F4] dark:bg-[#3C4043] px-1.5 py-0.5 rounded-md">represence-extension</code> folder.
                      </li>
                      <li>
                        Open{' '}
                        <code className="font-mono text-xs bg-[#F1F3F4] dark:bg-[#3C4043] px-1.5 py-0.5 rounded-md">chrome://extensions</code> and enable <strong className="font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">Developer mode</strong>.
                      </li>
                      <li>
                        Click <strong className="font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">Load unpacked</strong> and select the extracted folder.
                      </li>
                    </ol>
                  </div>

                  <div className="border border-[rgba(15,23,42,0.11)] dark:border-white/12 rounded-[22px] p-5 bg-[#E9EEF6] dark:bg-[#28292C] space-y-2.5">
                    <div className="flex items-center gap-2 text-[#1F1F1F] dark:text-[#E8EAED]">
                      <Shield className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8]" />
                      <h3 className="text-sm font-semibold">Privacy &amp; Security</h3>
                    </div>
                    <p className="text-xs text-[#444746] dark:text-[#C4C7C5] leading-relaxed">
                      Credentials are encrypted locally with AES-GCM via the Web Crypto API before storage and transmitted only over direct Discord Gateway v10 WebSockets.
                    </p>
                    <ul className="space-y-1 text-xs text-[#444746] dark:text-[#C4C7C5] pt-1">
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-[#137333] dark:text-[#81C995] shrink-0" />
                        <span>Write-only token input with encrypted browser storage</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-[#137333] dark:text-[#81C995] shrink-0" />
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
