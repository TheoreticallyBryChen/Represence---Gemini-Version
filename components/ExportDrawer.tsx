'use client';

import React, { useState } from 'react';
import { X, Download, Check, Shield } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import CodeExplorer from '@/components/CodeExplorer';
import IconExporter from '@/components/IconExporter';
import type { ExtensionFileItem } from '@/lib/extension-bundle';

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
                <h2 className="text-base font-semibold text-slate-900">Install Chrome Extension</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Load the Manifest V3 folder directly in Chrome with zero desktop bridge.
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
                { id: 'install', label: 'How to Install' },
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
                  <div className="border border-slate-200 rounded-xl p-5 bg-white space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900">1. Install the Extension in Chrome</h3>
                    <ol className="space-y-2 text-sm text-slate-700 list-decimal list-inside">
                      <li>
                        Click <strong className="font-semibold text-slate-900">Download .zip</strong> above and extract the{' '}
                        <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">represence-extension</code> folder.
                      </li>
                      <li>
                        Open{' '}
                        <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">chrome://extensions</code> in Chrome.
                      </li>
                      <li>
                        Turn on <strong className="font-semibold text-slate-900">Developer mode</strong> in the top-right corner.
                      </li>
                      <li>
                        Click <strong className="font-semibold text-slate-900">Load unpacked</strong> and select the extracted folder.
                      </li>
                    </ol>
                  </div>

                  <div className="border border-slate-200 rounded-xl p-5 bg-white space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900">2. Auto-Get Your Discord Token (1-Click)</h3>
                    <ol className="space-y-2 text-sm text-slate-700 list-decimal list-inside">
                      <li>
                        Click the <strong className="font-semibold text-slate-900">Represence</strong> icon in your Chrome toolbar and press{' '}
                        <strong className="font-semibold text-slate-900">Open Discord &amp; Auto-Get Token</strong>.
                      </li>
                      <li>
                        It immediately brings you to <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">discord.com/app</code>. Sign in if needed—Represence grabs your token automatically and connects.
                      </li>
                      <li>
                        Open any anime site (Reanime, HiAnime, Crunchyroll, Netflix, etc.) and press play—your Discord status and cover art update automatically.
                      </li>
                    </ol>

                    <details className="pt-2 border-t border-slate-100 text-xs text-slate-600">
                      <summary className="cursor-pointer font-medium text-slate-700 hover:text-slate-900 select-none">
                        Optional: Paste token manually via DevTools
                      </summary>
                      <ol className="mt-2 space-y-1.5 list-decimal list-inside text-slate-600">
                        <li>
                          Open <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">discord.com/app</code> and press{' '}
                          <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">F12</code> →{' '}
                          <strong className="font-semibold text-slate-800">Network</strong> tab → filter{' '}
                          <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">/api</code>.
                        </li>
                        <li>
                          Copy the <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">authorization</code> request header, click{' '}
                          <strong className="font-semibold text-slate-800">Manual</strong> in the popup, and click Save.
                        </li>
                      </ol>
                    </details>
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
