import fs from 'node:fs/promises';
import path from 'node:path';
import RepresenceWorkbench from '@/components/RepresenceWorkbench';
import type { ExtensionFileItem } from '@/lib/extension-bundle';

const EXTENSION_FILE_SPECS: Array<{
  path: string;
  name: string;
  language: string;
  description: string;
}> = [
  {
    path: 'manifest.json',
    name: 'manifest.json',
    language: 'json',
    description: 'Manifest V3 configuration with storage, tabs, alarms, scripting, declarativeNetRequest, and host permissions.',
  },
  {
    path: 'rules.json',
    name: 'rules.json',
    language: 'json',
    description: 'Declarative Net Request rules setting Origin: https://discord.com on Discord Gateway WebSocket handshakes.',
  },
  {
    path: 'background.js',
    name: 'background.js',
    language: 'javascript',
    description: 'Service Worker managing Discord Gateway v10 lifecycle, alarms keepalive, mp:external asset resolver, AniList covers, and 1-click token linking.',
  },
  {
    path: 'offscreen.html',
    name: 'offscreen.html',
    language: 'html',
    description: 'Offscreen document host keeping the Discord Gateway WebSocket inside a document context so Origin header rules apply.',
  },
  {
    path: 'offscreen.js',
    name: 'offscreen.js',
    language: 'javascript',
    description: 'Persistent WebSocket relay communicating between Discord Gateway v10 and background.js.',
  },
  {
    path: 'content.js',
    name: 'content.js',
    language: 'javascript',
    description: 'Modular media site scraper, custom CSS selector evaluator, HTML5 <video> listener, and SPA MutationObserver.',
  },
  {
    path: 'popup.html',
    name: 'popup.html',
    language: 'html',
    description: 'Crisp white minimalist extension popup markup with live mini-preview and quick token controls.',
  },
  {
    path: 'popup.css',
    name: 'popup.css',
    language: 'css',
    description: 'White minimalist stylesheet (#FFFFFF / #F8FAFC / #E2E8F0) for popup.html.',
  },
  {
    path: 'popup.js',
    name: 'popup.js',
    language: 'javascript',
    description: 'Popup UI controller syncing with background.js status broadcasts and chrome.storage.local.',
  },
  {
    path: 'options.html',
    name: 'options.html',
    language: 'html',
    description: 'Full Represence Studio & Settings page with Presence Customizer, Scraper Rules, and Connection tabs.',
  },
  {
    path: 'options.css',
    name: 'options.css',
    language: 'css',
    description: 'Clean white two-column dashboard layout with sticky Discord Profile Card preview.',
  },
  {
    path: 'options.js',
    name: 'options.js',
    language: 'javascript',
    description: 'Full options controller managing presets, custom presence fields, per-site CSS rules, and Gateway diagnostics.',
  },
  {
    path: 'icons/favicon.svg',
    name: 'favicon.svg',
    language: 'xml',
    description: 'Theme-adaptive vector favicon for popup and settings pages.',
  },
  {
    path: 'icons/generate-icons.html',
    name: 'generate-icons.html',
    language: 'html',
    description: 'Standalone HTML5 Canvas PNG exporter for icon16.png, icon48.png, and icon128.png.',
  },
  {
    path: 'changelog.json',
    name: 'changelog.json',
    language: 'json',
    description: 'Versioned release changelog rendered in the post-update popup and Settings Changelog viewer.',
  },
  {
    path: 'README.md',
    name: 'README.md',
    language: 'markdown',
    description: 'Unpacked Chrome installation steps and token privacy notes.',
  },
];

async function loadExtensionFiles(): Promise<ExtensionFileItem[]> {
  const baseDir = path.join(process.cwd(), 'public', 'represence-extension');
  const results = await Promise.all(
    EXTENSION_FILE_SPECS.map(async (spec) => {
      const fullPath = path.join(baseDir, spec.path);
      const content = await fs.readFile(fullPath, 'utf8');
      return {
        ...spec,
        content,
      };
    })
  );
  return results;
}

export default async function HomePage() {
  const files = await loadExtensionFiles();
  return <RepresenceWorkbench files={files} />;
}
