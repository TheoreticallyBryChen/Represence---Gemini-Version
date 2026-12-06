'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { X, Download, Check, Shield, FolderSync, RefreshCw, Package } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import CodeExplorer from '@/components/CodeExplorer';
import IconExporter from '@/components/IconExporter';
import {
  downloadChromeWebStoreZip,
  getSavedDirectoryHandle,
  pickExtensionDirectory,
  supportsDirectorySync,
  syncExtensionToDirectory,
  type DirectoryHandleLike,
  type ExtensionFileItem,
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

  useEffect(() => {
    getSavedDirectoryHandle().then((h) => {
      if (h) setSavedHandle(h);
    });
  }, []);

  const handleSyncToFolder = async (chooseNewFolder = false) => {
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

  const handleDownloadCws = async () => {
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
            className="fixed inset-0 bg-slate-900/25 backdrop-blur-[1px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-3xl bg-white border-l border-slate-200 h-full flex flex-col shadow-xl"
            aria-label="Export Chrome Extension"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Install &amp; Update Extension</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sync updates directly into your local folder without unloading, or package for the Chrome Web Store.
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={onDownloadZip}
                  disabled={downloadingZip}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{downloadingZip ? 'Packaging...' : 'Download .zip'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close drawer"
                  className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-6 pt-3 pb-2 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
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
                      ? 'bg-white text-slate-900 border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {section === 'install' && (
                <div className="space-y-5">
                  {/* 1-Click In-Place Local Folder Updater */}
                  <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          1-Click Update Local Folder (No Zip, No Unload)
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                          Select your unpacked <code className="font-mono bg-white border border-slate-200 px-1 py-0.5 rounded">represence-extension</code> folder once. Future updates overwrite files in-place while keeping your Discord token and settings intact.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {dirSupported ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSyncToFolder(false)}
                            disabled={syncing}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 disabled:opacity-60 transition-colors"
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
                            <button
                              type="button"
                              onClick={() => handleSyncToFolder(true)}
                              disabled={syncing}
                              className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors"
                            >
                              Change Folder
                            </button>
                          )}
                        </>
                      ) : (
                        <span className="text-xs text-slate-600">
                          Direct folder sync requires Chrome/Edge on desktop. Use Download .zip above instead.
                        </span>
                      )}
                    </div>

                    {syncMsg && (
                      <div className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                        {syncMsg}
                      </div>
                    )}
                    {syncError && (
                      <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 space-y-1.5">
                        <div>{syncError}</div>
                        <a
                          href="?export=1"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block underline font-semibold text-red-800"
                        >
                          Open updater in a standalone tab
                        </a>
                      </div>
                    )}
                  </div>

                  {/* True Auto-Updating via Chrome Web Store */}
                  <div className="border border-slate-200 rounded-xl p-5 bg-white space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          True Silent Auto-Updates (Chrome Web Store)
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                          Chrome disables self-hosted <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">.crx</code> extensions outside the store. Publish the clean package once to the Chrome Web Store (can be Private or Unlisted) so Chrome auto-updates it silently in the background.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href="https://github.com/TheoreticallyBryChen/Represence---Gemini-Version/releases/latest"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                        >
                          <span>GitHub Releases</span>
                        </a>
                        <button
                          type="button"
                          onClick={handleDownloadCws}
                          disabled={packagingCws}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-60 transition-colors whitespace-nowrap"
                        >
                          <Package className="w-3.5 h-3.5" />
                          <span>{packagingCws ? 'Packaging...' : 'Download Web Store .zip'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-xl p-5 bg-white space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900">First-Time Local Load in Chrome</h3>
                    <ol className="space-y-2 text-sm text-slate-700 list-decimal list-inside">
                      <li>
                        Click <strong className="font-semibold text-slate-900">Download .zip</strong> above and extract the{' '}
                        <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">represence-extension</code> folder (or sync into an empty folder).
                      </li>
                      <li>
                        Open{' '}
                        <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">chrome://extensions</code> in Chrome and turn on <strong className="font-semibold text-slate-900">Developer mode</strong>.
                      </li>
                      <li>
                        Click <strong className="font-semibold text-slate-900">Load unpacked</strong> once and select that folder. On future updates, never remove/unload it—just sync files and click <strong className="font-semibold text-slate-900">Reload Extension</strong> in Settings.
                      </li>
                    </ol>
                  </div>

                  <div className="border border-slate-200 rounded-xl p-5 bg-white space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900">Auto-Get Your Discord Token (1-Click)</h3>
                    <ol className="space-y-2 text-sm text-slate-700 list-decimal list-inside">
                      <li>
                        Click the <strong className="font-semibold text-slate-900">Represence</strong> icon in your Chrome toolbar and press{' '}
                        <strong className="font-semibold text-slate-900">Open Discord &amp; Auto-Get Token</strong>.
                      </li>
                      <li>
                        It opens <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">discord.com/app</code>. Sign in if needed—Represence grabs your token automatically and connects.
                      </li>
                    </ol>
                  </div>

                  <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 space-y-2.5">
                    <div className="flex items-center gap-2 text-slate-900">
                      <Shield className="w-4 h-4 text-indigo-600" />
                      <h3 className="text-sm font-semibold">Privacy &amp; Token Safety</h3>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Your token stays inside Chrome&apos;s local storage on your computer and connects straight to Discord Gateway v10. Never share your token with anyone.
                    </p>
                    <ul className="space-y-1 text-xs text-slate-600 pt-1">
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>No desktop app or local server needed</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Sensitive query tokens stripped from Watch Anime links</span>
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
