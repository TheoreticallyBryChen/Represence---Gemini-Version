'use client';

import React, { useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import type { ExtensionFileItem } from '@/lib/extension-bundle';

export default function CodeExplorer({ files }: { files: ExtensionFileItem[] }) {
  const [selectedPath, setSelectedPath] = useState<string>(files[0]?.path || 'manifest.json');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const activeFile = files.find((f) => f.path === selectedPath) || files[0];

  const handleCopy = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopiedPath(activeFile.path);
    setTimeout(() => setCopiedPath(null), 1800);
  };

  const handleDownloadSingle = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (!activeFile) return null;
  const lineCount = activeFile.content.split('\n').length;

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
      <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50 p-3">
          <div className="px-2.5 py-1.5 text-xs font-semibold text-slate-500">
            represence-extension/
          </div>
          <nav className="mt-1 space-y-0.5" aria-label="Extension Source Files">
            {files.map((file) => {
              const active = file.path === activeFile.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-xs font-mono transition-colors ${
                    active
                      ? 'bg-white text-slate-900 font-semibold border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 border border-transparent'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">{file.path}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-white">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-slate-900">
                <span>{activeFile.path}</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="font-sans font-normal text-slate-500 tabular-nums">
                  {lineCount} lines
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 truncate">{activeFile.description}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                {copiedPath === activeFile.path ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    <span>Copy File</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadSingle}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>Download</span>
              </button>
            </div>
          </div>

          <div className="bg-slate-50/60 overflow-auto max-h-[540px]">
            <pre className="p-4 text-[12.5px] leading-relaxed font-mono text-slate-800 whitespace-pre">
              <code>{activeFile.content}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
