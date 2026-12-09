'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { drawRepresenceIconToCanvas, renderIconPngBlob } from '@/lib/extension-bundle';

const ICON_SVG_CODE = `<svg xmlns="http://www.w3.org/2000/svg" width="267" height="308" viewBox="0 0 267 308" fill="none">
<path d="M225.811 0H246.339V20.5282H225.811V0ZM82.113 41.0565H41.0565V20.5282H20.5282V0H61.5847V20.5282H82.113V41.0565ZM164.226 123.169H184.754V143.698H164.226V184.754H123.169V41.0565H143.698V20.5282H164.226V0H205.282V20.5282H225.811V41.0565H164.226V123.169ZM82.113 0H102.641V20.5282H82.113V0ZM102.641 20.5282H123.169V41.0565H102.641V20.5282ZM0 20.5282H20.5282V41.0565H0V20.5282ZM41.0565 123.169H82.113V102.641H41.0565V82.113H82.113V41.0565H102.641V184.754H82.113V143.698H41.0565V123.169ZM184.754 82.113H246.339V102.641H266.867V205.282H246.339V246.339H225.811V102.641H205.282V123.169H184.754V82.113ZM184.754 184.754H205.282V205.282H184.754V184.754ZM61.5847 205.282H184.754V225.811H164.226V246.339H123.169V225.811H61.5847V205.282ZM41.0565 225.811H61.5847V246.339H41.0565V225.811ZM205.282 246.339H225.811V266.867H205.282V246.339ZM184.754 266.867H205.282V287.395H184.754V266.867ZM143.698 266.867H164.226V287.395H143.698V266.867ZM164.226 287.395H184.754V307.924H164.226V287.395Z" fill="url(#paint0_linear_2_7)"/>
<defs>
<linearGradient id="paint0_linear_2_7" x1="-20.5282" y1="133.839" x2="267.472" y2="133.839" gradientUnits="userSpaceOnUse">
<stop stop-color="#2A2A2A"/>
<stop offset="1"/>
</linearGradient>
</defs>
</svg>`;

export default function IconExporter() {
  const ref16 = useRef<HTMLCanvasElement | null>(null);
  const ref48 = useRef<HTMLCanvasElement | null>(null);
  const ref128 = useRef<HTMLCanvasElement | null>(null);
  const [copiedSvg, setCopiedSvg] = useState(false);

  useEffect(() => {
    if (ref16.current) drawRepresenceIconToCanvas(ref16.current, 16);
    if (ref48.current) drawRepresenceIconToCanvas(ref48.current, 48);
    if (ref128.current) drawRepresenceIconToCanvas(ref128.current, 128);
  }, []);

  const downloadSize = async (size: number) => {
    const blob = await renderIconPngBlob(size);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `icon${size}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const downloadAll = async () => {
    for (const size of [16, 48, 128]) {
      await downloadSize(size);
      await new Promise((r) => setTimeout(r, 150));
    }
  };

  const handleCopySvg = async () => {
    await navigator.clipboard.writeText(ICON_SVG_CODE);
    setCopiedSvg(true);
    setTimeout(() => setCopiedSvg(false), 1800);
  };

  return (
    <div className="space-y-4">
      <div className="border border-slate-200 dark:border-zinc-800 rounded-xl p-5 bg-white dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">Extension Icons</h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Included in the extension bundle, or export individual PNG sizes.
            </p>
          </div>
          <button
            type="button"
            onClick={downloadAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white dark:text-zinc-950 bg-zinc-900 dark:bg-zinc-100 rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download All PNGs</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[
            { size: 16, ref: ref16, display: 36 },
            { size: 48, ref: ref48, display: 48 },
            { size: 128, ref: ref128, display: 56 },
          ].map((item) => (
            <div
              key={item.size}
              className="bg-slate-50 dark:bg-zinc-950/60 border border-slate-200 dark:border-zinc-800 rounded-lg p-3.5 flex flex-col items-center gap-2.5"
            >
              <div className="h-14 flex items-center justify-center">
                <canvas
                  ref={item.ref}
                  width={item.size}
                  height={item.size}
                  style={{ width: item.display, height: item.display }}
                />
              </div>
              <span className="text-xs font-mono text-slate-600 dark:text-zinc-400 tabular-nums">
                icon{item.size}.png
              </span>
              <button
                type="button"
                onClick={() => downloadSize(item.size)}
                className="w-full py-1 px-2.5 text-xs font-medium text-slate-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-md hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
              >
                Export {item.size}px
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-900">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-zinc-800">
          <span className="text-xs font-mono font-semibold text-slate-900 dark:text-zinc-100">represence-logo.svg</span>
          <button
            type="button"
            onClick={handleCopySvg}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-zinc-200 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-md hover:bg-slate-100 dark:hover:bg-zinc-700 transition-colors"
          >
            {copiedSvg ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400" />
                <span>Copy SVG</span>
              </>
            )}
          </button>
        </div>
        <pre className="p-3.5 text-xs leading-relaxed font-mono text-slate-700 dark:text-zinc-300 bg-slate-50 dark:bg-zinc-950/70 overflow-x-auto">
          <code>{ICON_SVG_CODE}</code>
        </pre>
      </div>
    </div>
  );
}
