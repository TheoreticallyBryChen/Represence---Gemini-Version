'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Download,
  Play,
  Pause,
  Plus,
  Trash2,
  Check,
  ChevronDown,
  ChevronRight,
  Search,
  Sun,
  Moon,
  Monitor,
  X,
  Compass,
  RefreshCw,
} from 'lucide-react';
import DiscordPreviewCard, {
  type ActivityPlatform,
  type PausedTimestampMode,
  type PresencePreviewData,
} from '@/components/DiscordPreviewCard';
import ExportDrawer from '@/components/ExportDrawer';
import { downloadExtensionZip, type ExtensionFileItem } from '@/lib/extension-bundle';

interface PresetItem {
  id: string;
  label: string;
  data: {
    activityType: 0 | 1 | 2 | 3 | 5;
    streamUrl: string;
    activityName: string;
    platform: ActivityPlatform;
    details: string;
    detailsUrl?: string;
    state: string;
    largeImageUrl: string;
    largeImageText: string;
    largeImageLinkUrl?: string;
    smallImageUrl: string;
    smallImageText: string;
    timestampMode: 'elapsed' | 'countdown' | 'none';
    countdownMinutes: number;
    button1Label: string;
    button1Url: string;
    button2Label: string;
    button2Url: string;
  };
}

const PLATFORM_OPTIONS: { value: ActivityPlatform; label: string }[] = [
  { value: '', label: 'None (Default)' },
  { value: 'ps5', label: 'PlayStation 5' },
  { value: 'ps4', label: 'PlayStation 4' },
  { value: 'xbox', label: 'Xbox' },
];

const WORKBENCH_TYPE_VERBS: Record<number, string> = {
  0: 'Playing',
  1: 'Streaming',
  2: 'Listening to',
  3: 'Watching',
  5: 'Competing in',
};

const INITIAL_PRESETS: PresetItem[] = [
  {
    id: 'chilling-watching',
    label: 'Chilling / Watching',
    data: {
      activityType: 3,
      streamUrl: '',
      activityName: 'Watching',
      platform: '',
      details: 'Late Night Marathon',
      state: 'Browsing in browser',
      largeImageUrl: '',
      largeImageText: 'Watching',
      smallImageUrl: '',
      smallImageText: '',
      timestampMode: 'elapsed',
      countdownMinutes: 24,
      button1Label: '',
      button1Url: '',
      button2Label: '',
      button2Url: '',
    },
  },
  {
    id: 'streaming-live',
    label: 'Streaming Live',
    data: {
      activityType: 1,
      streamUrl: 'https://www.twitch.tv/directory',
      activityName: 'Twitch',
      platform: '',
      details: 'Streaming Live',
      state: 'Hanging out with chat',
      largeImageUrl: '',
      largeImageText: 'Live Broadcast',
      smallImageUrl: '',
      smallImageText: '',
      timestampMode: 'elapsed',
      countdownMinutes: 60,
      button1Label: 'Watch Stream',
      button1Url: 'https://www.twitch.tv/directory',
      button2Label: '',
      button2Url: '',
    },
  },
  {
    id: 'afk',
    label: 'AFK',
    data: {
      activityType: 0,
      streamUrl: '',
      activityName: 'Away From Keyboard',
      platform: '',
      details: 'Stepped away briefly',
      state: 'Back soon',
      largeImageUrl: '',
      largeImageText: 'AFK',
      smallImageUrl: '',
      smallImageText: '',
      timestampMode: 'elapsed',
      countdownMinutes: 15,
      button1Label: '',
      button1Url: '',
      button2Label: '',
      button2Url: '',
    },
  },
];

const DEFAULT_ALLOWLIST_DOMAINS = [
  'https://reanime.cz*',
  'https://hianime.*',
  'https://aniwatch.*',
  'https://crunchyroll.com/*',
  'https://netflix.com/*',
  'https://animepahe.*',
  'https://bilibili.*',
  'https://youtube.com/*',
];

const DEFAULT_BLOCKLIST_DOMAINS = [
  'chrome://extensions*',
  'chrome-extension://*',
  'https://chromewebstore.google.com/*',
  'https://chrome.google.com/webstore/*',
];

type PluginTab = 'studio' | 'popup' | 'sites' | 'settings';
type ThemeSetting = 'system' | 'light' | 'dark';
type AutoActivityType = 'auto' | 'watching' | 'listening';

const PLATFORM_WIRE_NAMES: Record<string, string> = {
  ps5: 'PlayStation 5',
  ps4: 'PlayStation 4',
  xbox: 'Xbox',
};

const AUDIO_DEDICATED_WORKBENCH_HOST_REGEX =
  /(?:^|\.)(?:music\.youtube\.com|open\.spotify\.com|spotify\.com|soundcloud\.com|music\.apple\.com|bandcamp\.com|tidal\.com|deezer\.com|audiomack\.com|mixcloud\.com|pandora\.com|music\.amazon\.[a-z.]+|tunein\.com|iheart\.com)$/i;

function resolveWorkbenchAutoActivityType(
  pref: AutoActivityType,
  pageUrl: string
): 2 | 3 {
  if (pref === 'listening') return 2;
  if (pref === 'watching') return 3;
  try {
    const parsed = new URL(pageUrl.trim());
    if (AUDIO_DEDICATED_WORKBENCH_HOST_REGEX.test(parsed.hostname)) {
      return 2;
    }
  } catch {
    // Ignore malformed URLs during typing
  }
  return 3;
}

function resolveWorkbenchWireActivityName({
  customName = '',
  platform = '',
  fallbackSite = '',
  fallbackTitle = '',
  defaultFallback = 'Browser Media',
}: {
  customName?: string;
  platform?: ActivityPlatform;
  fallbackSite?: string;
  fallbackTitle?: string;
  defaultFallback?: string;
}): string {
  const explicit = !platform ? customName.trim() : '';
  if (explicit) return explicit.slice(0, 128);
  if (platform && PLATFORM_WIRE_NAMES[platform]) {
    return PLATFORM_WIRE_NAMES[platform];
  }
  const site = fallbackSite.trim();
  if (site) return site.slice(0, 128);
  const title = fallbackTitle.trim();
  if (title) return title.slice(0, 128);
  return defaultFallback;
}

function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  compact = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  compact?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div
          className={`font-medium text-slate-900 dark:text-zinc-100 ${
            compact ? 'text-xs' : 'text-xs'
          }`}
        >
          {label}
        </div>
        {description && (
          <div className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">{description}</div>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
          checked ? 'bg-zinc-900 dark:bg-zinc-100' : 'bg-slate-300 dark:bg-zinc-700'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-4 w-4 rounded-full shadow-sm transition-transform duration-200 ${
            checked
              ? 'translate-x-4 bg-white dark:bg-zinc-900'
              : 'translate-x-0 bg-white dark:bg-zinc-200'
          }`}
        />
      </button>
    </div>
  );
}

interface CustomSelectOption {
  value: string;
  label: string;
}

function CustomSelect({
  value,
  options,
  onChange,
  compact = false,
  ariaLabel,
}: {
  value: string;
  options: CustomSelectOption[];
  onChange: (nextValue: string) => void;
  compact?: boolean;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{
    left: number;
    minWidth: number;
    top?: number;
    bottom?: number;
  } | null>(null);
  const listboxId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = options.find((opt) => opt.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const el = triggerRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const minWidth = Math.max(rect.width, compact ? 156 : 168);
      const maxW = Math.max(140, window.innerWidth - 16);
      const menuW = Math.min(minWidth, maxW);
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - menuW - 8));

      const estHeight = Math.min(240, Math.max(40, options.length * 34 + 10));
      const spaceBelow = window.innerHeight - rect.bottom - 8;
      const spaceAbove = rect.top - 8;
      if (spaceBelow < estHeight && spaceAbove > spaceBelow) {
        setCoords({
          left,
          minWidth: menuW,
          bottom: Math.max(8, window.innerHeight - rect.top + 4),
        });
      } else {
        setCoords({
          left,
          minWidth: menuW,
          top: Math.min(window.innerHeight - 48, rect.bottom + 4),
        });
      }
    }

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (
        (triggerRef.current && triggerRef.current.contains(target)) ||
        (menuRef.current && menuRef.current.contains(target))
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleScroll = (e: Event) => {
      const target = e.target as Node | null;
      if (menuRef.current && target && menuRef.current.contains(target)) return;
      setOpen(false);
    };

    const handleResize = () => setOpen(false);

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [open, options.length, compact]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-controls={open ? listboxId : undefined}
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={
          compact
            ? `h-7 px-2.5 text-[11px] font-medium bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 border rounded-md inline-flex items-center justify-between gap-1.5 transition-colors hover:bg-slate-50 dark:hover:bg-zinc-800 whitespace-nowrap ${
                open
                  ? 'border-indigo-500 ring-2 ring-indigo-500/15'
                  : 'border-slate-200 dark:border-zinc-800'
              }`
            : `w-full h-9 px-3 text-sm bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border rounded-lg inline-flex items-center justify-between gap-2 text-left transition-colors hover:bg-slate-50 dark:hover:bg-zinc-900 ${
                open
                  ? 'border-indigo-500 ring-2 ring-indigo-500/15'
                  : 'border-slate-200 dark:border-zinc-800'
              }`
        }
      >
        <span className="truncate">{selectedOption?.label ?? ''}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 text-slate-400 dark:text-zinc-500 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            style={{
              position: 'fixed',
              left: `${coords.left}px`,
              minWidth: `${coords.minWidth}px`,
              maxWidth: 'calc(100vw - 16px)',
              ...(coords.top !== undefined ? { top: `${coords.top}px` } : {}),
              ...(coords.bottom !== undefined ? { bottom: `${coords.bottom}px` } : {}),
            }}
            className="z-[120] max-h-60 overflow-y-auto rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-1 shadow-xl space-y-0.5"
          >
            {options.map((opt) => {
              const selected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`w-full px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center justify-between gap-2 text-left transition-colors ${
                    selected
                      ? 'bg-slate-100 dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 font-semibold'
                      : 'text-slate-800 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function formatReadableSitePattern(raw: string): string {
  let clean = raw.trim().toLowerCase();
  if (!clean) return '';
  if (/^(?:chrome|chrome-extension|edge|brave):\/\//i.test(clean)) {
    return clean;
  }
  clean = clean.replace(/^www\./, '').replace(/^https?:\/\//i, '').replace(/^www\./, '');
  clean = clean.replace(/\/+$/, '');
  if (!clean) return '';
  if (!clean.includes('/') && !clean.endsWith('*')) {
    return `https://${clean}/*`;
  }
  return `https://${clean}`;
}

interface OpenTabSample {
  id: number;
  title: string;
  url: string;
  isHome: boolean;
}

const INITIAL_OPEN_TABS: OpenTabSample[] = [
  {
    id: 1,
    title: 'Re:ZERO Episode 15 - HiAnime',
    url: 'https://hianime.to/watch/rezero-episode-15',
    isHome: false,
  },
  {
    id: 2,
    title: 'YouTube',
    url: 'https://www.youtube.com/',
    isHome: true,
  },
  {
    id: 3,
    title: 'Crunchyroll - Popular & Simulcasts',
    url: 'https://www.crunchyroll.com/',
    isHome: true,
  },
  {
    id: 4,
    title: 'Extensions - Google Chrome',
    url: 'chrome://extensions',
    isHome: false,
  },
];

function toTabSiteWildcardPattern(rawUrl: string): string {
  const lower = String(rawUrl || '').toLowerCase();
  if (lower.startsWith('chrome://extensions')) return 'chrome://extensions*';
  if (lower.startsWith('chrome-extension://')) return 'chrome-extension://*';
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    return host ? `https://${host}/*` : formatReadableSitePattern(rawUrl);
  } catch {
    return formatReadableSitePattern(rawUrl);
  }
}

function matchesWorkbenchPattern(rawUrlOrHost: string, rawPattern: string): boolean {
  const rawInput = String(rawUrlOrHost || '').trim().toLowerCase();
  const rawPat = String(rawPattern || '').trim().toLowerCase();
  if (!rawInput || !rawPat) return false;

  if (/^(?:chrome|chrome-extension|edge|brave):\/\//i.test(rawPat)) {
    const schemeRegexStr = rawPat
      .split('*')
      .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
      .join('.*');
    return new RegExp(`^${schemeRegexStr}`, 'i').test(rawInput);
  }

  let host = '';
  let pathname = '';
  try {
    if (/^https?:\/\//i.test(rawInput)) {
      const u = new URL(rawInput);
      host = u.hostname.toLowerCase().replace(/^www\./, '');
      pathname = u.pathname.toLowerCase();
    } else {
      host = rawInput.replace(/^www\./, '');
    }
  } catch {
    host = rawInput.replace(/^www\./, '');
  }
  const pat = rawPat.replace(/^https?:\/\//i, '').replace(/^www\./, '');
  if (!host || !pat) return false;
  const slashIdx = pat.indexOf('/');
  const patHost = slashIdx >= 0 ? pat.slice(0, slashIdx) : pat;
  const patPath = slashIdx >= 0 ? pat.slice(slashIdx) : '';
  const hostStarRegex = patHost
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('[a-z0-9.-]*');
  const hostMatches = patHost.includes('*')
    ? new RegExp(`^(?:[a-z0-9-]+\\.)*${hostStarRegex}$`, 'i').test(host)
    : host === patHost || host.endsWith(`.${patHost}`);
  if (!hostMatches) return false;
  if (patPath && patPath !== '/' && patPath !== '/*' && pathname) {
    const pathPrefix = patPath.replace(/\*.*$/, '');
    if (pathPrefix && !pathname.startsWith(pathPrefix)) return false;
  }
  return true;
}

function formatHostnameAsSiteName(rawHost: string): string {
  const clean = String(rawHost || '')
    .toLowerCase()
    .replace(/^(?:www|m|tv|watch|play|stream|app|open|music|live|v\d+|ww\d+)\./i, '');
  const parts = clean.split('.').filter(Boolean);
  if (parts.length === 0) return '';
  let main = parts[0];
  if (
    parts.length >= 3 &&
    /^(?:co|com|org|net|ac|gov|edu)$/i.test(parts[parts.length - 2]) &&
    parts[parts.length - 1].length === 2
  ) {
    main = parts[parts.length - 3];
  } else if (parts.length >= 2) {
    main = parts[parts.length - 2];
  }
  return main
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function inferSiteNameFromUrl(rawUrl: string): string {
  if (!rawUrl) return '';
  let h = '';
  try {
    h = new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(h)) return 'YouTube';
  if (/(^|\.)netflix\.com$/.test(h)) return 'Netflix';
  if (/(^|\.)crunchyroll\.com$/.test(h)) return 'Crunchyroll';
  if (/(^|\.)twitch\.tv$/.test(h)) return 'Twitch';
  if (/bilibili/i.test(h)) return 'Bilibili';
  if (/reanime/i.test(h)) return 'Reanime';
  if (/hianime/i.test(h)) return 'HiAnime';
  if (/aniwatch/i.test(h)) return 'AniWatch';
  if (/zoro/i.test(h)) return 'Zoro';
  if (/kaido/i.test(h)) return 'Kaido';
  if (/(animekai|anikai)/i.test(h)) return 'AnimeKai';
  if (/miruro/i.test(h)) return 'Miruro';
  if (/9anime/i.test(h)) return '9anime';
  if (/aniwave/i.test(h)) return 'Aniwave';
  if (/(gogoanime|anitaku)/i.test(h)) return 'Gogoanime';
  if (/animepahe/i.test(h)) return 'AnimePahe';
  if (/(kickassanime|kaa\.)/i.test(h)) return 'KickAssAnime';
  if (/allanime/i.test(h)) return 'AllAnime';
  return formatHostnameAsSiteName(h);
}

export default function RepresenceWorkbench({ files }: { files: ExtensionFileItem[] }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [activeTab, setActiveTab] = useState<PluginTab>('studio');
  const [mode, setMode] = useState<'auto' | 'custom'>('auto');

  // Theme state (defaults to system prefers-color-scheme)
  const [theme, setTheme] = useState<ThemeSetting>('system');
  const [systemPrefersDark, setSystemPrefersDark] = useState(false);

  // Auto Presence state
  const [mediaTitle, setMediaTitle] = useState('Re:ZERO -Starting Life in Another World-');
  const [episodeNum, setEpisodeNum] = useState('15');
  const [episodeTitle, setEpisodeTitle] = useState('The Outside of Madness');
  const [autoActivityName, setAutoActivityName] = useState('');
  const [autoActivityPlatform, setAutoActivityPlatform] = useState<ActivityPlatform>('');
  const [autoActivityType, setAutoActivityType] = useState<AutoActivityType>('auto');
  const [mediaCoverUrl, setMediaCoverUrl] = useState('');
  const [autoFetchedCoverUrl, setAutoFetchedCoverUrl] = useState('');
  const [fetchingCover, setFetchingCover] = useState(false);
  const [autoFetchCover, setAutoFetchCover] = useState(true);
  const [mediaPageUrl, setMediaPageUrl] = useState('https://hianime.to/watch/rezero-episode-15');
  const [isPaused, setIsPaused] = useState(false);
  const [pausedElapsedSec, setPausedElapsedSec] = useState(0);
  const [isBrowsingSim, setIsBrowsingSim] = useState(false);
  const [currentTime, setCurrentTime] = useState(494);
  const [duration, setDuration] = useState(1440);
  const [showProgressBar, setShowProgressBar] = useState(true);
  const [clearOnPause, setClearOnPause] = useState(false);
  const [pausedTimestampMode, setPausedTimestampMode] = useState<PausedTimestampMode>('hide');
  const [showBrowsingStatus, setShowBrowsingStatus] = useState(true);
  const [rpcEnabled, setRpcEnabled] = useState(true);
  const [watchLinkEnabled, setWatchLinkEnabled] = useState(true);
  const [watchButtonLabel, setWatchButtonLabel] = useState('Watch Together');
  const [watchLinkUrl, setWatchLinkUrl] = useState('');
  const [showWatchButton, setShowWatchButton] = useState(true);
  const [linkMediaTitle, setLinkMediaTitle] = useState(true);
  const [linkCoverImage, setLinkCoverImage] = useState(true);

  // Custom Presence state
  const [activityType, setActivityType] = useState<0 | 1 | 2 | 3 | 5>(3);
  const [streamUrl, setStreamUrl] = useState('https://www.twitch.tv/directory');
  const [customName, setCustomName] = useState('');
  const [customPlatform, setCustomPlatform] = useState<ActivityPlatform>('');
  const [customDetails, setCustomDetails] = useState('Re:ZERO -Starting Life in Another World-');
  const [customDetailsUrl, setCustomDetailsUrl] = useState('');
  const [customState, setCustomState] = useState('Episode 15 - The Outside of Madness');
  const [largeImageUrl, setLargeImageUrl] = useState('');
  const [largeImageText, setLargeImageText] = useState('Re:ZERO');
  const [largeImageLinkUrl, setLargeImageLinkUrl] = useState('');
  const [smallImageUrl, setSmallImageUrl] = useState('');
  const [smallImageText, setSmallImageText] = useState('');
  const [timestampMode, setTimestampMode] = useState<'elapsed' | 'countdown' | 'none'>('elapsed');
  const [countdownMinutes, setCountdownMinutes] = useState(24);
  const [button1Label, setButton1Label] = useState('Watch Now');
  const [button1Url, setButton1Url] = useState('https://hianime.to');
  const [button2Label, setButton2Label] = useState('');
  const [button2Url, setButton2Url] = useState('');
  const [customElapsedSec, setCustomElapsedSec] = useState(125);

  // Presets & Settings state (strictly write-only token)
  const [presets, setPresets] = useState<PresetItem[]>(INITIAL_PRESETS);
  const [newPresetName, setNewPresetName] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [tokenSaved, setTokenSaved] = useState(false);
  const [showManualToken, setShowManualToken] = useState(false);
  const [appIdInput, setAppIdInput] = useState('');
  const [autoConnect, setAutoConnect] = useState(true);
  const [manuallyDisconnected, setManuallyDisconnected] = useState(false);
  const [showGatewayPacket, setShowGatewayPacket] = useState(false);

  // Site filtering (UI Search Filter: All Sites | Whitelist | Blocklist + Detection Toggles)
  const [siteFilter, setSiteFilter] = useState<'all' | 'allowlist' | 'blocklist'>('all');
  const [detectAllSites, setDetectAllSites] = useState(false);
  const [filterBlocklist, setFilterBlocklist] = useState(true);
  const [allowlistDomains, setAllowlistDomains] = useState<string[]>(DEFAULT_ALLOWLIST_DOMAINS);
  const [blocklistDomains, setBlocklistDomains] = useState<string[]>(DEFAULT_BLOCKLIST_DOMAINS);
  const [excludeHomeTabs, setExcludeHomeTabs] = useState(false);
  const [excludeHomeDomains, setExcludeHomeDomains] = useState<string[]>(['https://youtube.com/*']);
  const [openTabs, setOpenTabs] = useState<OpenTabSample[]>(INITIAL_OPEN_TABS);
  const [selectedModalTabIds, setSelectedModalTabIds] = useState<number[]>([]);
  const [domainSearch, setDomainSearch] = useState('');
  const [addSiteModalOpen, setAddSiteModalOpen] = useState(false);
  const [modalSiteUrl, setModalSiteUrl] = useState('');
  const [modalSiteTarget, setModalSiteTarget] = useState<'allowlist' | 'blocklist'>('allowlist');
  const [modalHomeRule, setModalHomeRule] = useState<'include' | 'exclude'>('include');
  const [customTitleSelector, setCustomTitleSelector] = useState('');
  const [customEpSelector, setCustomEpSelector] = useState('');
  const [customEpTitleSelector, setCustomEpTitleSelector] = useState('');
  const [customCoverSelector, setCustomCoverSelector] = useState('');

  // Sync theme with prefers-color-scheme and <html>.dark class
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const syncSystem = () => setSystemPrefersDark(mq.matches);
    syncSystem();
    mq.addEventListener('change', syncSystem);
    return () => mq.removeEventListener('change', syncSystem);
  }, []);

  const isDark = theme === 'dark' || (theme === 'system' && systemPrefersDark);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && addSiteModalOpen) {
        setAddSiteModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [addSiteModalOpen]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('export') === '1') {
        const frameId = requestAnimationFrame(() => setDrawerOpen(true));
        return () => cancelAnimationFrame(frameId);
      }
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      if (mode === 'auto' && !isBrowsingSim && rpcEnabled) {
        if (!isPaused) {
          setCurrentTime((prev) => (prev + 1 >= duration ? 0 : prev + 1));
        } else if (pausedTimestampMode === 'hide' || pausedTimestampMode === 'discord') {
          setPausedElapsedSec((prev) => prev + 1);
        }
      } else if (mode === 'custom' && timestampMode === 'elapsed' && rpcEnabled) {
        setCustomElapsedSec((prev) => prev + 1);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [mode, isPaused, isBrowsingSim, duration, timestampMode, rpcEnabled, pausedTimestampMode]);

  useEffect(() => {
    if (mode !== 'auto' || !autoFetchCover || mediaCoverUrl.trim()) {
      return;
    }
    const q = mediaTitle.trim();
    if (!q) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setFetchingCover(true);
      try {
        const res = await fetch('https://graphql.anilist.co', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            query: `query ($search: String) { Media(search: $search, type: ANIME, sort: SEARCH_MATCH) { coverImage { extraLarge large } } }`,
            variables: { search: q },
          }),
        });
        if (!res.ok) return;
        const json = await res.json();
        const url =
          json?.data?.Media?.coverImage?.extraLarge ||
          json?.data?.Media?.coverImage?.large ||
          '';
        if (!cancelled) setAutoFetchedCoverUrl(url);
      } catch {
        // Ignore network errors
      } finally {
        if (!cancelled) setFetchingCover(false);
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [mediaTitle, mediaCoverUrl, autoFetchCover, mode]);

  const effectiveAutoCover = mediaCoverUrl.trim() || (autoFetchCover ? autoFetchedCoverUrl : '');
  const detectedSiteName = useMemo(() => inferSiteNameFromUrl(mediaPageUrl), [mediaPageUrl]);

  const previewData: PresencePreviewData = useMemo(() => {
    if (mode === 'auto') {
      const resolvedHeaderName = autoActivityPlatform
        ? ''
        : autoActivityName.trim() || detectedSiteName || '';
      const safeCustomWatchUrl = /^https?:\/\//i.test(watchLinkUrl.trim())
        ? watchLinkUrl.trim()
        : '';
      const safeMediaPageUrl = /^https?:\/\//i.test(mediaPageUrl.trim())
        ? mediaPageUrl.trim()
        : '';
      const resolvedAutoWatchUrl = watchLinkEnabled
        ? safeCustomWatchUrl || safeMediaPageUrl
        : '';
      const effectiveWatchBtnLabel = watchButtonLabel.trim() || 'Watch Together';

      const resolvedAutoType = resolveWorkbenchAutoActivityType(autoActivityType, mediaPageUrl);
      const browseVerbText = resolvedAutoType === 2 ? 'listen to' : 'watch';

      if (isBrowsingSim && showBrowsingStatus) {
        return {
          mode: 'auto',
          activityType: 0,
          streamUrl: '',
          activityName: resolvedHeaderName,
          activityPlatform: autoActivityPlatform,
          details: 'Browsing catalog',
          detailsUrl: linkMediaTitle ? safeMediaPageUrl : '',
          state: detectedSiteName
            ? `Looking for something to ${browseVerbText} on ${detectedSiteName}`
            : `Looking for something to ${browseVerbText}`,
          largeImageUrl: '',
          largeImageText: resolvedHeaderName,
          largeImageLinkUrl: '',
          smallImageUrl: '',
          smallImageText: '',
          timestampMode: 'none',
          pausedTimestampMode,
          elapsedSeconds: 0,
          durationSeconds: 0,
          isPaused: false,
          isBrowsing: true,
          showProgressBar: false,
          button1Label: showWatchButton && safeMediaPageUrl ? 'Open Page' : '',
          button1Url: showWatchButton && safeMediaPageUrl ? safeMediaPageUrl : '',
          button2Label: '',
          button2Url: '',
        };
      }

      const epStr = episodeNum ? `Episode ${episodeNum}` : '';
      const titleSuffix = epStr && episodeTitle ? ` - ${episodeTitle}` : episodeTitle;
      const baseText = `${epStr}${titleSuffix}`;
      let stateText = baseText;
      if (isPaused) {
        if (pausedTimestampMode === 'line2') {
          const timePart =
            duration > 0
              ? `${formatClock(currentTime)} - ${formatClock(duration)}`
              : currentTime > 0
              ? formatClock(currentTime)
              : '';
          const combined = [baseText, timePart].filter(Boolean).join(' · ');
          stateText = combined ? `${combined} (Paused)` : '(Paused)';
        } else {
          stateText = baseText ? `${baseText} (Paused)` : 'Paused';
        }
      }
      const effectiveAutoElapsed =
        isPaused && pausedTimestampMode === 'discord'
          ? duration > 0
            ? Math.min(duration, currentTime + pausedElapsedSec)
            : currentTime + pausedElapsedSec
          : currentTime;
      return {
        mode: 'auto',
        activityType: resolvedAutoType,
        streamUrl: '',
        activityName: resolvedHeaderName,
        activityPlatform: autoActivityPlatform,
        details: mediaTitle || 'Media Title',
        detailsUrl: linkMediaTitle ? resolvedAutoWatchUrl : '',
        state: stateText,
        largeImageUrl: effectiveAutoCover,
        largeImageText: mediaTitle,
        largeImageLinkUrl: linkCoverImage ? resolvedAutoWatchUrl : '',
        smallImageUrl: '',
        smallImageText: '',
        timestampMode: 'elapsed',
        pausedTimestampMode,
        pausedElapsedSeconds: pausedElapsedSec,
        elapsedSeconds: effectiveAutoElapsed,
        durationSeconds: duration,
        isPaused,
        isBrowsing: false,
        showProgressBar: showProgressBar || (isPaused && pausedTimestampMode === 'discord'),
        button1Label: showWatchButton && resolvedAutoWatchUrl ? effectiveWatchBtnLabel : '',
        button1Url: showWatchButton && resolvedAutoWatchUrl ? resolvedAutoWatchUrl : '',
        button2Label: '',
        button2Url: '',
      };
    }

    return {
      mode: 'custom',
      activityType,
      streamUrl,
      activityName: customPlatform ? '' : customName.trim(),
      activityPlatform: customPlatform,
      details: customDetails,
      detailsUrl: customDetailsUrl,
      state: customState,
      largeImageUrl,
      largeImageText,
      largeImageLinkUrl,
      smallImageUrl,
      smallImageText,
      timestampMode,
      pausedTimestampMode,
      elapsedSeconds: customElapsedSec,
      durationSeconds: countdownMinutes * 60,
      isPaused: false,
      isBrowsing: false,
      showProgressBar: false,
      button1Label,
      button1Url,
      button2Label,
      button2Url,
    };
  }, [
    mode,
    autoActivityName,
    autoActivityPlatform,
    autoActivityType,
    detectedSiteName,
    isBrowsingSim,
    showBrowsingStatus,
    episodeNum,
    episodeTitle,
    isPaused,
    pausedTimestampMode,
    pausedElapsedSec,
    mediaTitle,
    effectiveAutoCover,
    currentTime,
    duration,
    showProgressBar,
    mediaPageUrl,
    watchLinkEnabled,
    watchButtonLabel,
    watchLinkUrl,
    showWatchButton,
    linkMediaTitle,
    linkCoverImage,
    activityType,
    streamUrl,
    customName,
    customPlatform,
    customDetails,
    customDetailsUrl,
    customState,
    largeImageUrl,
    largeImageText,
    largeImageLinkUrl,
    smallImageUrl,
    smallImageText,
    timestampMode,
    customElapsedSec,
    countdownMinutes,
    button1Label,
    button1Url,
    button2Label,
    button2Url,
  ]);

  const op3PacketJson = useMemo(() => {
    if (
      !rpcEnabled ||
      manuallyDisconnected ||
      (mode === 'auto' && clearOnPause && isPaused && !isBrowsingSim) ||
      (mode === 'auto' && isBrowsingSim && !showBrowsingStatus)
    ) {
      return JSON.stringify(
        { op: 3, d: { since: 1733442000000, activities: [], status: 'online', afk: false } },
        null,
        2
      );
    }

    const now = 1733442000000;
    const trimmedAppId = appIdInput.trim();
    const safeDetailsUrl =
      previewData.detailsUrl && /^https?:\/\//i.test(previewData.detailsUrl.trim())
        ? previewData.detailsUrl.trim()
        : '';
    const safeLargeLinkUrl =
      previewData.largeImageLinkUrl && /^https?:\/\//i.test(previewData.largeImageLinkUrl.trim())
        ? previewData.largeImageLinkUrl.trim()
        : '';
    const btns = [
      { label: previewData.button1Label.trim(), url: previewData.button1Url.trim() },
      { label: previewData.button2Label.trim(), url: previewData.button2Url.trim() },
    ].filter((b) => b.label && b.url);
    const hasResolvedLarge = Boolean(previewData.largeImageUrl);
    const effectiveAppId = trimmedAppId;
    const wireActivityName = resolveWorkbenchWireActivityName({
      customName: previewData.activityName,
      platform: previewData.activityPlatform,
      fallbackSite: mode === 'auto' ? detectedSiteName : customState,
      fallbackTitle: previewData.details,
      defaultFallback: mode === 'auto' ? 'Browser Media' : 'Custom Status',
    });

    const act: Record<string, unknown> = {
      name: wireActivityName,
      type: previewData.activityType,
      ...(previewData.activityPlatform ? { platform: previewData.activityPlatform } : {}),
      ...(effectiveAppId ? { application_id: effectiveAppId } : {}),
      details: previewData.details || undefined,
      ...(previewData.details && safeDetailsUrl ? { details_url: safeDetailsUrl } : {}),
      state: previewData.state || undefined,
    };

    if (previewData.activityType === 1 && previewData.streamUrl) {
      act.url = previewData.streamUrl;
    }

    if (mode === 'auto' && !isBrowsingSim) {
      if (!isPaused) {
        if (showProgressBar && duration > 0) {
          act.timestamps = {
            start: now - currentTime * 1000,
            end: now + (duration - currentTime) * 1000,
          };
        } else {
          act.timestamps = { start: now - currentTime * 1000 };
        }
      } else if (pausedTimestampMode === 'hide') {
        act.timestamps = { start: now - pausedElapsedSec * 1000 };
      } else if (pausedTimestampMode === 'discord') {
        if (duration > 0) {
          const effTime = Math.min(duration, currentTime + pausedElapsedSec);
          act.timestamps = {
            start: now - effTime * 1000,
            end: now + (duration - effTime) * 1000,
          };
        } else {
          act.timestamps = { start: now - (currentTime + pausedElapsedSec) * 1000 };
        }
      }
    } else if (mode === 'custom' && timestampMode !== 'none') {
      act.timestamps =
        timestampMode === 'countdown'
          ? { start: now, end: now + countdownMinutes * 60 * 1000 }
          : { start: now - customElapsedSec * 1000 };
    }

    const hasLargeAsset = Boolean(effectiveAppId && hasResolvedLarge);
    const hasSmallAsset = Boolean(effectiveAppId && previewData.smallImageUrl);
    if (hasLargeAsset || hasSmallAsset) {
      act.assets = {
        ...(hasLargeAsset
          ? {
              large_image: 'mp:external/resolved-proxy-hash/https/...',
              large_text: previewData.largeImageText || undefined,
              ...(safeLargeLinkUrl ? { large_url: safeLargeLinkUrl } : {}),
            }
          : {}),
        ...(hasSmallAsset
          ? {
              small_image: 'mp:external/resolved-badge-hash/https/...',
              small_text: previewData.smallImageText || undefined,
            }
          : {}),
      };
    }

    if (effectiveAppId && btns.length > 0) {
      act.buttons = btns.map((b) => b.label);
      act.metadata = { button_urls: btns.map((b) => b.url) };
    }

    return JSON.stringify(
      { op: 3, d: { since: now, activities: [act], status: 'online', afk: false } },
      null,
      2
    );
  }, [
    rpcEnabled,
    manuallyDisconnected,
    mode,
    clearOnPause,
    isPaused,
    isBrowsingSim,
    showBrowsingStatus,
    previewData,
    detectedSiteName,
    customState,
    appIdInput,
    pausedTimestampMode,
    pausedElapsedSec,
    showProgressBar,
    duration,
    currentTime,
    timestampMode,
    countdownMinutes,
    customElapsedSec,
  ]);

  const handleDownloadBundle = async () => {
    setDownloadingZip(true);
    try {
      await downloadExtensionZip(files);
    } finally {
      setDownloadingZip(false);
    }
  };

  const applyPreset = (preset: PresetItem) => {
    setMode('custom');
    setActivityType(preset.data.activityType);
    setStreamUrl(preset.data.streamUrl);
    setCustomName(preset.data.platform ? '' : preset.data.activityName);
    setCustomPlatform(preset.data.platform);
    setCustomDetails(preset.data.details);
    setCustomDetailsUrl(preset.data.detailsUrl || '');
    setCustomState(preset.data.state);
    setLargeImageUrl(preset.data.largeImageUrl);
    setLargeImageText(preset.data.largeImageText);
    setLargeImageLinkUrl(preset.data.largeImageLinkUrl || '');
    setSmallImageUrl(preset.data.smallImageUrl);
    setSmallImageText(preset.data.smallImageText);
    setTimestampMode(preset.data.timestampMode);
    setCountdownMinutes(preset.data.countdownMinutes);
    setButton1Label(preset.data.button1Label);
    setButton1Url(preset.data.button1Url);
    setButton2Label(preset.data.button2Label);
    setButton2Url(preset.data.button2Url);
    setCustomElapsedSec(0);
  };

  const saveCurrentAsPreset = () => {
    const label = newPresetName.trim();
    if (!label) return;
    const item: PresetItem = {
      id: `preset-${Date.now()}`,
      label,
      data: {
        activityType,
        streamUrl,
        activityName: customName,
        platform: customPlatform,
        details: customDetails,
        detailsUrl: customDetailsUrl,
        state: customState,
        largeImageUrl,
        largeImageText,
        largeImageLinkUrl,
        smallImageUrl,
        smallImageText,
        timestampMode,
        countdownMinutes,
        button1Label,
        button1Url,
        button2Label,
        button2Url,
      },
    };
    setPresets((prev) => [...prev, item]);
    setNewPresetName('');
  };

  const saveWriteOnlyToken = () => {
    if (!tokenInput.trim()) return;
    setTokenSaved(true);
    setManuallyDisconnected(false);
    setRpcEnabled(true);
    setTokenInput('');
  };

  const clearSavedToken = () => {
    setTokenSaved(false);
    setTokenInput('');
    setManuallyDisconnected(true);
    setRpcEnabled(false);
  };

  const toggleModalTabSelection = (tabId: number) => {
    setSelectedModalTabIds((prev) =>
      prev.includes(tabId) ? prev.filter((id) => id !== tabId) : [...prev, tabId]
    );
  };

  const handleModalAddSite = () => {
    const typedEntries = modalSiteUrl
      .split(',')
      .map(formatReadableSitePattern)
      .filter(Boolean);
    const selectedTabs = openTabs.filter((tab) => selectedModalTabIds.includes(tab.id));
    const tabEntries = selectedTabs
      .map((tab) => toTabSiteWildcardPattern(tab.url))
      .filter(Boolean);
    const entries = Array.from(new Set([...typedEntries, ...tabEntries]));
    if (entries.length === 0) return;

    const matchesEntryOrTab = (domain: string) =>
      entries.includes(domain) ||
      selectedTabs.some((tab) => matchesWorkbenchPattern(tab.url, domain));

    if (modalSiteTarget === 'blocklist') {
      setBlocklistDomains((prev) => Array.from(new Set([...entries, ...prev])));
      setAllowlistDomains((prev) => prev.filter((d) => !matchesEntryOrTab(d)));
      setExcludeHomeDomains((prev) => prev.filter((d) => !matchesEntryOrTab(d)));
    } else {
      setAllowlistDomains((prev) => Array.from(new Set([...entries, ...prev])));
      setBlocklistDomains((prev) => prev.filter((d) => !matchesEntryOrTab(d)));
      if (modalHomeRule === 'exclude') {
        setExcludeHomeDomains((prev) => Array.from(new Set([...entries, ...prev])));
      } else {
        setExcludeHomeDomains((prev) => prev.filter((d) => !matchesEntryOrTab(d)));
      }
    }
    setModalSiteUrl('');
    setSelectedModalTabIds([]);
    setModalHomeRule('include');
    setAddSiteModalOpen(false);
  };

  const handleToggleRowHomeRule = (domain: string) => {
    setExcludeHomeDomains((prev) =>
      prev.includes(domain) ? prev.filter((d) => d !== domain) : [...prev, domain]
    );
  };

  const filteredSiteItems = useMemo(() => {
    const q = domainSearch.trim().toLowerCase();
    const blockItems = blocklistDomains
      .filter((d) => !q || d.toLowerCase().includes(q))
      .map((domain) => ({ domain, list: 'blocklist' as const }));
    const allowItems = allowlistDomains
      .filter((d) => !q || d.toLowerCase().includes(q))
      .map((domain) => ({ domain, list: 'allowlist' as const }));

    if (siteFilter === 'allowlist') return allowItems;
    if (siteFilter === 'blocklist') return blockItems;
    return [...blockItems, ...allowItems];
  }, [siteFilter, domainSearch, allowlistDomains, blocklistDomains]);

  const cycleTheme = () => {
    const order: ThemeSetting[] = ['system', 'light', 'dark'];
    setTheme(order[(order.indexOf(theme) + 1) % order.length]);
  };

  const showTopbarModeSwitcher = activeTab === 'studio' || activeTab === 'settings';
  const playbackProgressPct =
    duration > 0 ? Number(Math.min(100, Math.max(0, (currentTime / duration) * 100)).toFixed(2)) : 0;

  const inputClass =
    'w-full h-9 px-3 text-sm bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:border-indigo-500';

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 flex flex-col transition-colors">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white dark:bg-zinc-950 border-b border-slate-200 dark:border-zinc-800">
        <div className="max-w-[1160px] mx-auto px-6 h-14 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('studio')}
            aria-label="Home"
            className="flex items-center justify-center shrink-0 p-1 rounded-md hover:bg-slate-50 dark:hover:bg-zinc-900 transition-colors"
          >
            <svg width="24" height="28" viewBox="0 0 267 308" fill="none" aria-hidden="true">
              <path
                d="M225.811 0H246.339V20.5282H225.811V0ZM82.113 41.0565H41.0565V20.5282H20.5282V0H61.5847V20.5282H82.113V41.0565ZM164.226 123.169H184.754V143.698H164.226V184.754H123.169V41.0565H143.698V20.5282H164.226V0H205.282V20.5282H225.811V41.0565H164.226V123.169ZM82.113 0H102.641V20.5282H82.113V0ZM102.641 20.5282H123.169V41.0565H102.641V20.5282ZM0 20.5282H20.5282V41.0565H0V20.5282ZM41.0565 123.169H82.113V102.641H41.0565V82.113H82.113V41.0565H102.641V184.754H82.113V143.698H41.0565V123.169ZM184.754 82.113H246.339V102.641H266.867V205.282H246.339V246.339H225.811V102.641H205.282V123.169H184.754V82.113ZM184.754 184.754H205.282V205.282H184.754V184.754ZM61.5847 205.282H184.754V225.811H164.226V246.339H123.169V225.811H61.5847V205.282ZM41.0565 225.811H61.5847V246.339H41.0565V225.811ZM205.282 246.339H225.811V266.867H205.282V246.339ZM184.754 266.867H205.282V287.395H184.754V266.867ZM143.698 266.867H164.226V287.395H143.698V266.867ZM164.226 287.395H184.754V307.924H164.226V287.395Z"
                fill="url(#paint0_linear_header_logo)"
              />
              <defs>
                <linearGradient
                  id="paint0_linear_header_logo"
                  x1="-20.5282"
                  y1="133.839"
                  x2="267.472"
                  y2="133.839"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor={isDark ? '#F2F3F5' : '#2A2A2A'} />
                  <stop offset="1" stopColor={isDark ? '#D4D4D8' : '#000000'} />
                </linearGradient>
              </defs>
            </svg>
          </button>

          <nav className="flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-zinc-400 overflow-x-auto">
            {[
              { id: 'studio', label: 'Studio' },
              { id: 'popup', label: 'Popup View' },
              { id: 'sites', label: 'Auto-Detect Sites' },
              { id: 'settings', label: 'Settings' },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as PluginTab)}
                  className={`py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-zinc-900 dark:border-zinc-100 text-slate-900 dark:text-zinc-100 font-semibold'
                      : 'border-transparent hover:text-slate-900 dark:hover:text-zinc-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={cycleTheme}
              title={`Theme: ${theme}`}
              aria-label={`Cycle color theme (current: ${theme})`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-zinc-200 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
            >
              {theme === 'light' ? (
                <Sun className="w-3.5 h-3.5" />
              ) : theme === 'dark' ? (
                <Moon className="w-3.5 h-3.5" />
              ) : (
                <Monitor className="w-3.5 h-3.5" />
              )}
              <span className="capitalize hidden sm:inline">{theme}</span>
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white dark:text-zinc-950 bg-zinc-900 dark:bg-zinc-100 rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Extension</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1160px] w-full mx-auto px-6 py-6 space-y-5">
        {/* Quick Status Bar — Mode switcher visible ONLY on Studio & Settings */}
        <div className="bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-zinc-300">
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-zinc-100 font-medium cursor-pointer"
            >
              <Check
                className={`w-3.5 h-3.5 ${
                  tokenSaved
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-400 dark:text-zinc-500'
                }`}
              />
              <span className="underline underline-offset-4 decoration-slate-400 dark:decoration-zinc-600 hover:decoration-slate-900 dark:hover:decoration-zinc-200">
                1. {tokenSaved ? 'Discord account linked' : 'Link Discord account'}
              </span>
            </button>
            <span className="text-slate-300 dark:text-zinc-700" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setActiveTab('studio')}
              className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-zinc-100 font-medium cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="underline underline-offset-4 decoration-slate-400 dark:decoration-zinc-600 hover:decoration-slate-900 dark:hover:decoration-zinc-200">
                2. Mode: {mode === 'auto' ? 'Auto Presence' : 'Custom Presence'}
              </span>
            </button>
            <span className="text-slate-300 dark:text-zinc-700" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-zinc-100 font-medium cursor-pointer"
            >
              <span className="underline underline-offset-4 decoration-slate-400 dark:decoration-zinc-600 hover:decoration-slate-900 dark:hover:decoration-zinc-200">
                3. Install Chrome Extension
              </span>
            </button>
          </div>

          {showTopbarModeSwitcher && (
            <div className="flex items-center gap-1 p-0.5 bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-lg">
              <button
                type="button"
                onClick={() => setMode('auto')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'auto'
                    ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                }`}
              >
                Auto Presence
              </button>
              <button
                type="button"
                onClick={() => setMode('custom')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'custom'
                    ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                }`}
              >
                Custom Presence
              </button>
            </div>
          )}
        </div>

        {/* Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_360px] gap-8 items-start">
          <div className="min-w-0">
            <AnimatePresence mode="wait" initial={false}>
              {activeTab === 'studio' && (
                <motion.div
                  key="tab-studio"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14 }}
                  className="space-y-5"
                >
                  {mode === 'auto' ? (
                    <div className="border border-slate-200 dark:border-zinc-800 rounded-xl p-6 bg-white dark:bg-zinc-900 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <h1 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
                            Auto Presence
                          </h1>
                          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                            Automatically reflects supported media playback and browsing activity on Discord.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setIsBrowsingSim((b) => !b)}
                            disabled={!showBrowsingStatus}
                            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                              isBrowsingSim && showBrowsingStatus
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-white dark:bg-zinc-950 text-slate-700 dark:text-zinc-200 border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800'
                            } disabled:opacity-50`}
                          >
                            <Compass className="w-3.5 h-3.5" />
                            <span>{isBrowsingSim && showBrowsingStatus ? 'Watching Mode' : 'Browsing Mode'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsBrowsingSim(false);
                              setPausedElapsedSec(0);
                              setIsPaused((p) => !p);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white dark:text-zinc-950 bg-zinc-900 dark:bg-zinc-100 rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors whitespace-nowrap"
                          >
                            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                            <span>{isPaused ? 'Resume' : 'Pause'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Activity Name Override
                          </span>
                          <input
                            type="text"
                            value={autoActivityPlatform ? '' : autoActivityName}
                            disabled={Boolean(autoActivityPlatform)}
                            onChange={(e) => setAutoActivityName(e.target.value)}
                            placeholder={
                              autoActivityPlatform
                                ? 'Disabled when platform badge is set'
                                : 'Auto-detect site name (or leave blank)'
                            }
                            className={`${inputClass} disabled:opacity-55 disabled:cursor-not-allowed disabled:bg-slate-100 dark:disabled:bg-zinc-900`}
                          />
                        </label>
                        <div className="space-y-1.5">
                          <span className="block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Activity Platform Badge
                          </span>
                          <CustomSelect
                            ariaLabel="Activity Platform Badge"
                            value={autoActivityPlatform}
                            options={PLATFORM_OPTIONS.map((opt) => ({
                              value: opt.value,
                              label: opt.label,
                            }))}
                            onChange={(nextVal) => {
                              const nextPlatform = nextVal as ActivityPlatform;
                              setAutoActivityPlatform(nextPlatform);
                              if (nextPlatform) {
                                setAutoActivityName('');
                              }
                            }}
                          />
                        </div>

                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Media Title
                          </span>
                          <input
                            type="text"
                            value={mediaTitle}
                            onChange={(e) => setMediaTitle(e.target.value)}
                            className={inputClass}
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Episode Number
                          </span>
                          <input
                            type="text"
                            value={episodeNum}
                            onChange={(e) => setEpisodeNum(e.target.value)}
                            className={inputClass}
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Episode Name (Optional)
                          </span>
                          <input
                            type="text"
                            value={episodeTitle}
                            onChange={(e) => setEpisodeTitle(e.target.value)}
                            className={inputClass}
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Cover Image Override
                          </span>
                          <input
                            type="url"
                            value={mediaCoverUrl}
                            onChange={(e) => setMediaCoverUrl(e.target.value)}
                            placeholder={
                              fetchingCover
                                ? 'Fetching cover art...'
                                : autoFetchedCoverUrl
                                ? 'Auto-fetched cover art'
                                : 'https://...'
                            }
                            className={inputClass}
                          />
                        </label>
                      </div>

                      <div className="space-y-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Watch Link
                          </span>
                          <input
                            type="url"
                            value={mediaPageUrl}
                            onChange={(e) => setMediaPageUrl(e.target.value)}
                            className="w-full h-9 px-3 text-xs font-mono bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:border-indigo-500"
                          />
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <span className="block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                              Auto Activity Type
                            </span>
                            <CustomSelect
                              ariaLabel="Auto Activity Type"
                              value={autoActivityType}
                              options={[
                                { value: 'auto', label: 'Auto (Detect Video / Audio)' },
                                { value: 'watching', label: 'Always Watching' },
                                { value: 'listening', label: 'Always Listening to' },
                              ]}
                              onChange={(nextVal) => setAutoActivityType(nextVal as AutoActivityType)}
                            />
                          </div>
                          <div className="space-y-1.5">
                            <span className="block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                              When Video Is Paused
                            </span>
                            <CustomSelect
                              ariaLabel="When Video Is Paused"
                              value={pausedTimestampMode}
                              options={[
                                { value: 'hide', label: 'Hide timestamps completely' },
                                { value: 'line2', label: 'Show timestamp on Line 2' },
                                { value: 'discord', label: 'Show Discord timestamp' },
                              ]}
                              onChange={(nextVal) => {
                                setPausedElapsedSec(0);
                                setPausedTimestampMode(nextVal as PausedTimestampMode);
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 space-y-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-700 dark:text-zinc-300">
                              Playback Position
                            </span>
                            <span className="font-mono tabular-nums text-slate-500 dark:text-zinc-400">
                              {formatClock(currentTime)} / {formatClock(duration)}
                            </span>
                          </div>
                          <div className="relative h-5 flex items-center group">
                            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden pointer-events-none">
                              <div
                                className="h-full bg-zinc-900 dark:bg-zinc-100 rounded-full"
                                style={{ width: `${playbackProgressPct}%` }}
                              />
                            </div>
                            <div
                              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-zinc-900 dark:bg-zinc-100 border-2 border-white dark:border-zinc-900 shadow-sm pointer-events-none transition-transform group-hover:scale-110"
                              style={{ left: `clamp(7px, ${playbackProgressPct}%, calc(100% - 7px))` }}
                            />
                            <input
                              type="range"
                              aria-label="Playback Position"
                              min={0}
                              max={duration}
                              value={currentTime}
                              onChange={(e) => setCurrentTime(Number(e.target.value))}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer m-0"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 pt-1">
                          <ToggleSwitch
                            label="Auto-fetch cover art"
                            checked={autoFetchCover}
                            onChange={setAutoFetchCover}
                            compact
                          />
                          <ToggleSwitch
                            label="Show progress bar"
                            checked={showProgressBar}
                            onChange={setShowProgressBar}
                            compact
                          />
                          <ToggleSwitch
                            label="Hide presence when paused"
                            checked={clearOnPause}
                            onChange={setClearOnPause}
                            compact
                          />
                          <ToggleSwitch
                            label="Show browsing status"
                            checked={showBrowsingStatus}
                            onChange={setShowBrowsingStatus}
                            compact
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="border border-slate-200 dark:border-zinc-800 rounded-xl p-6 bg-white dark:bg-zinc-900 space-y-5">
                      <div>
                        <h1 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
                          Custom Presence
                        </h1>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                          Configure a custom Discord Rich Presence status or load a saved preset.
                        </p>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                          <span className="block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Activity Type
                          </span>
                          <CustomSelect
                            ariaLabel="Activity Type"
                            value={String(activityType)}
                            options={[
                              { value: '3', label: 'Watching' },
                              { value: '1', label: 'Streaming' },
                              { value: '0', label: 'Playing' },
                              { value: '2', label: 'Listening to' },
                              { value: '5', label: 'Competing in' },
                            ]}
                            onChange={(nextVal) =>
                              setActivityType(Number(nextVal) as 0 | 1 | 2 | 3 | 5)
                            }
                          />
                        </div>

                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Activity Name
                          </span>
                          <input
                            type="text"
                            value={customPlatform ? '' : customName}
                            disabled={Boolean(customPlatform)}
                            onChange={(e) => setCustomName(e.target.value)}
                            placeholder={
                              customPlatform
                                ? 'Disabled when platform badge is set'
                                : 'Optional (leave blank for none)'
                            }
                            className={`${inputClass} disabled:opacity-55 disabled:cursor-not-allowed disabled:bg-slate-100 dark:disabled:bg-zinc-900`}
                          />
                        </label>

                        <div className="space-y-1.5 col-span-2 sm:col-span-1">
                          <span className="block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Platform Badge
                          </span>
                          <CustomSelect
                            ariaLabel="Platform Badge"
                            value={customPlatform}
                            options={PLATFORM_OPTIONS.map((opt) => ({
                              value: opt.value,
                              label: opt.label,
                            }))}
                            onChange={(nextVal) => {
                              const nextPlatform = nextVal as ActivityPlatform;
                              setCustomPlatform(nextPlatform);
                              if (nextPlatform) {
                                setCustomName('');
                              }
                            }}
                          />
                        </div>
                      </div>

                      {activityType === 1 && (
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Stream URL
                          </span>
                          <input
                            type="url"
                            value={streamUrl}
                            onChange={(e) => setStreamUrl(e.target.value)}
                            placeholder="https://www.twitch.tv/..."
                            className={inputClass}
                          />
                        </label>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Line 1 (Title / Details)
                          </span>
                          <input
                            type="text"
                            value={customDetails}
                            onChange={(e) => setCustomDetails(e.target.value)}
                            className={inputClass}
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Line 1 Click URL (Optional)
                          </span>
                          <input
                            type="url"
                            value={customDetailsUrl}
                            onChange={(e) => setCustomDetailsUrl(e.target.value)}
                            placeholder="https://..."
                            className={inputClass}
                          />
                        </label>
                      </div>

                      <label className="block space-y-1.5">
                        <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                          Line 2 (Episode / State)
                        </span>
                        <input
                          type="text"
                          value={customState}
                          onChange={(e) => setCustomState(e.target.value)}
                          className={inputClass}
                        />
                      </label>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Large Image URL
                          </span>
                          <input
                            type="url"
                            value={largeImageUrl}
                            onChange={(e) => setLargeImageUrl(e.target.value)}
                            placeholder="https://..."
                            className={inputClass}
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Large Image Tooltip
                          </span>
                          <input
                            type="text"
                            value={largeImageText}
                            onChange={(e) => setLargeImageText(e.target.value)}
                            className={inputClass}
                          />
                        </label>
                      </div>

                      <label className="block space-y-1.5">
                        <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                          Cover Image Click URL (Optional)
                        </span>
                        <input
                          type="url"
                          value={largeImageLinkUrl}
                          onChange={(e) => setLargeImageLinkUrl(e.target.value)}
                          placeholder="https://..."
                          className={inputClass}
                        />
                      </label>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Small Icon URL
                          </span>
                          <input
                            type="url"
                            value={smallImageUrl}
                            onChange={(e) => setSmallImageUrl(e.target.value)}
                            placeholder="https://..."
                            className={inputClass}
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Small Icon Tooltip
                          </span>
                          <input
                            type="text"
                            value={smallImageText}
                            onChange={(e) => setSmallImageText(e.target.value)}
                            className={inputClass}
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <span className="block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Timer Mode
                          </span>
                          <CustomSelect
                            ariaLabel="Timer Mode"
                            value={timestampMode}
                            options={[
                              { value: 'elapsed', label: 'Elapsed Time' },
                              { value: 'countdown', label: 'Countdown' },
                              { value: 'none', label: 'Hidden' },
                            ]}
                            onChange={(nextVal) =>
                              setTimestampMode(nextVal as 'elapsed' | 'countdown' | 'none')
                            }
                          />
                        </div>
                        {timestampMode === 'countdown' && (
                          <label className="block space-y-1.5">
                            <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                              Duration (Minutes)
                            </span>
                            <input
                              type="number"
                              min={1}
                              max={1440}
                              value={countdownMinutes}
                              onChange={(e) => setCountdownMinutes(Number(e.target.value || 24))}
                              className={inputClass}
                            />
                          </label>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Button 1 Label
                          </span>
                          <input
                            type="text"
                            maxLength={32}
                            value={button1Label}
                            onChange={(e) => setButton1Label(e.target.value)}
                            className={inputClass}
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Button 1 URL
                          </span>
                          <input
                            type="url"
                            value={button1Url}
                            onChange={(e) => setButton1Url(e.target.value)}
                            className={inputClass}
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Button 2 Label
                          </span>
                          <input
                            type="text"
                            maxLength={32}
                            value={button2Label}
                            onChange={(e) => setButton2Label(e.target.value)}
                            placeholder="Optional"
                            className={inputClass}
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                            Button 2 URL
                          </span>
                          <input
                            type="url"
                            value={button2Url}
                            onChange={(e) => setButton2Url(e.target.value)}
                            placeholder="https://..."
                            className={inputClass}
                          />
                        </label>
                      </div>

                      <div className="pt-4 border-t border-slate-200 dark:border-zinc-800 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                            Saved Presets
                          </span>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={newPresetName}
                              onChange={(e) => setNewPresetName(e.target.value)}
                              placeholder="New preset name..."
                              className="h-8 px-2.5 text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-md focus:outline-none focus:border-indigo-500"
                            />
                            <button
                              type="button"
                              onClick={saveCurrentAsPreset}
                              className="inline-flex items-center gap-1 h-8 px-3 text-xs font-medium text-slate-700 dark:text-zinc-200 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-md hover:bg-slate-100 dark:hover:bg-zinc-700 whitespace-nowrap"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Save</span>
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          {presets.map((preset) => (
                            <div
                              key={preset.id}
                              className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-lg"
                            >
                              <button
                                type="button"
                                onClick={() => applyPreset(preset)}
                                className="text-left min-w-0 flex-1"
                              >
                                <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
                                  {preset.label}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                                  {preset.data.activityName}
                                </div>
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete ${preset.label}`}
                                onClick={() =>
                                  setPresets((prev) => prev.filter((p) => p.id !== preset.id))
                                }
                                className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'popup' && (
                <motion.div
                  key="tab-popup"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14 }}
                  className="border border-slate-200 dark:border-zinc-800 rounded-xl p-6 bg-slate-50 dark:bg-zinc-900/50 flex justify-center"
                >
                  {/* 380px Replica of Chrome Extension Popup */}
                  <div className="w-[380px] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 space-y-3.5 shadow-sm">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-zinc-800">
                      <svg width="20" height="23" viewBox="0 0 267 308" fill="none" aria-hidden="true">
                        <path
                          d="M225.811 0H246.339V20.5282H225.811V0ZM82.113 41.0565H41.0565V20.5282H20.5282V0H61.5847V20.5282H82.113V41.0565ZM164.226 123.169H184.754V143.698H164.226V184.754H123.169V41.0565H143.698V20.5282H164.226V0H205.282V20.5282H225.811V41.0565H164.226V123.169ZM82.113 0H102.641V20.5282H82.113V0ZM102.641 20.5282H123.169V41.0565H102.641V20.5282ZM0 20.5282H20.5282V41.0565H0V20.5282ZM41.0565 123.169H82.113V102.641H41.0565V82.113H82.113V41.0565H102.641V184.754H82.113V143.698H41.0565V123.169ZM184.754 82.113H246.339V102.641H266.867V205.282H246.339V246.339H225.811V102.641H205.282V123.169H184.754V82.113ZM184.754 184.754H205.282V205.282H184.754V184.754ZM61.5847 205.282H184.754V225.811H164.226V246.339H123.169V225.811H61.5847V205.282ZM41.0565 225.811H61.5847V246.339H41.0565V225.811ZM205.282 246.339H225.811V266.867H205.282V246.339ZM184.754 266.867H205.282V287.395H184.754V266.867ZM143.698 266.867H164.226V287.395H143.698V266.867ZM164.226 287.395H184.754V307.924H164.226V287.395Z"
                          fill="url(#paint0_linear_popup_logo)"
                        />
                        <defs>
                          <linearGradient
                            id="paint0_linear_popup_logo"
                            x1="-20.5282"
                            y1="133.839"
                            x2="267.472"
                            y2="133.839"
                            gradientUnits="userSpaceOnUse"
                          >
                            <stop stopColor={isDark ? '#F2F3F5' : '#2A2A2A'} />
                            <stop offset="1" stopColor={isDark ? '#D4D4D8' : '#000000'} />
                          </linearGradient>
                        </defs>
                      </svg>
                      <span
                        className={`text-xs font-medium truncate max-w-[180px] ${
                          rpcEnabled && !manuallyDisconnected
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-zinc-400'
                        }`}
                      >
                        {rpcEnabled && !manuallyDisconnected
                          ? mode === 'auto'
                            ? isBrowsingSim && showBrowsingStatus
                              ? 'Browsing catalog'
                              : `${previewData.activityType === 2 ? 'Listening' : 'Watching'}: ${mediaTitle}`
                            : 'Connected'
                          : 'Disconnected'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setMode('auto')}
                        className={`py-1.5 text-xs rounded-md ${
                          mode === 'auto'
                            ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 font-semibold shadow-sm'
                            : 'text-slate-600 dark:text-zinc-400'
                        }`}
                      >
                        Auto Presence
                      </button>
                      <button
                        type="button"
                        onClick={() => setMode('custom')}
                        className={`py-1.5 text-xs rounded-md ${
                          mode === 'custom'
                            ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 font-semibold shadow-sm'
                            : 'text-slate-600 dark:text-zinc-400'
                        }`}
                      >
                        Custom Presence
                      </button>
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-lg space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-zinc-400">
                        <span className="font-semibold text-slate-700 dark:text-zinc-200 truncate">
                          {(() => {
                            const verb = previewData.isBrowsing
                              ? 'Playing'
                              : WORKBENCH_TYPE_VERBS[previewData.activityType] || 'Watching';
                            return previewData.activityName
                              ? `${verb} ${previewData.activityName}`
                              : verb;
                          })()}
                        </span>
                        <span className="font-mono tabular-nums shrink-0">
                          {isBrowsingSim && showBrowsingStatus
                            ? 'Browsing'
                            : isPaused
                            ? pausedTimestampMode === 'line2'
                              ? 'Paused'
                              : pausedTimestampMode === 'hide'
                              ? `${formatClock(pausedElapsedSec)} elapsed`
                              : duration > 0
                              ? `${formatClock(previewData.elapsedSeconds)} / ${formatClock(duration)}`
                              : formatClock(previewData.elapsedSeconds)
                            : formatClock(previewData.elapsedSeconds)}
                        </span>
                      </div>
                      {previewData.details && (
                        <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
                          {previewData.details}
                        </div>
                      )}
                      {previewData.state && (
                        <div className="text-xs text-slate-600 dark:text-zinc-400 truncate">
                          {previewData.state}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          setTokenSaved(true);
                          setManuallyDisconnected(false);
                          setRpcEnabled(true);
                        }}
                        className="w-full py-2 text-xs font-medium text-white dark:text-zinc-950 bg-zinc-900 dark:bg-zinc-100 rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
                      >
                        {tokenSaved ? 'Discord Account Linked' : 'Link Discord Account'}
                      </button>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400">
                        <span
                          className={`font-medium ${
                            tokenSaved
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-500 dark:text-zinc-400'
                          }`}
                        >
                          {tokenSaved ? 'Token saved (encrypted)' : 'No token saved'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowManualToken((s) => !s)}
                          className="font-medium text-indigo-600 dark:text-indigo-400 shrink-0 ml-2"
                        >
                          {showManualToken ? 'Close' : 'Manual Token'}
                        </button>
                      </div>

                      {showManualToken && (
                        <div className="space-y-2 pt-1.5 border-t border-slate-200 dark:border-zinc-800">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                              Set Token (Write-Only)
                            </span>
                            {tokenSaved && (
                              <button
                                type="button"
                                onClick={clearSavedToken}
                                className="text-[11px] font-medium text-red-600 dark:text-red-400 hover:underline"
                              >
                                Clear Token
                              </button>
                            )}
                          </div>
                          <div className="flex gap-1.5">
                            <input
                              type="password"
                              autoComplete="new-password"
                              value={tokenInput}
                              onChange={(e) => setTokenInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  saveWriteOnlyToken();
                                }
                              }}
                              placeholder={
                                tokenSaved ? 'Enter new token to replace' : 'Paste token manually'
                              }
                              className="flex-1 h-8 px-2.5 text-xs font-mono bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-md"
                            />
                            <button
                              type="button"
                              onClick={saveWriteOnlyToken}
                              className="px-3 h-8 text-xs font-medium text-white dark:text-zinc-950 bg-zinc-900 dark:bg-zinc-100 rounded-md"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-slate-200 dark:border-zinc-800 space-y-2.5">
                      <ToggleSwitch
                        label="Enable Rich Presence"
                        checked={rpcEnabled && !manuallyDisconnected}
                        onChange={(v) => {
                          setRpcEnabled(v);
                          setManuallyDisconnected(!v);
                        }}
                        compact
                      />
                      <ToggleSwitch
                        label="Show browsing status"
                        checked={showBrowsingStatus}
                        onChange={setShowBrowsingStatus}
                        compact
                      />
                      <ToggleSwitch
                        label="Show progress bar"
                        checked={showProgressBar}
                        onChange={setShowProgressBar}
                        compact
                      />
                      <ToggleSwitch
                        label="Hide presence when paused"
                        checked={clearOnPause}
                        onChange={setClearOnPause}
                        compact
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-zinc-800">
                      <button
                        type="button"
                        onClick={() => {
                          setManuallyDisconnected(false);
                          setRpcEnabled(true);
                        }}
                        className="py-1.5 text-xs font-medium bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-md text-slate-900 dark:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-700"
                      >
                        Connect
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setManuallyDisconnected(true);
                          setRpcEnabled(false);
                        }}
                        className="py-1.5 text-xs font-medium bg-white dark:bg-zinc-950 border border-red-200 dark:border-red-900/60 rounded-md text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        Disconnect
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'sites' && (
                <motion.div
                  key="tab-sites"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14 }}
                  className="space-y-5"
                >
                  {/* Site Filtering Card */}
                  <div className="border border-slate-200 dark:border-zinc-800 rounded-xl p-6 bg-white dark:bg-zinc-900 space-y-5">
                    <div className="space-y-4">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h1 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
                              Site Access &amp; Filtering
                            </h1>
                            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                              {detectAllSites
                                ? filterBlocklist
                                  ? 'Detect All Sites is ON — detection runs on every site except entries in Blocklist.'
                                  : 'Detect All Sites is ON — detection runs on every site (Blocklist filtering is off).'
                                : filterBlocklist
                                ? 'Whitelist active (All Sites OFF) — detection runs only on Whitelist entries (excluding Blocklist).'
                                : 'Whitelist active (All Sites OFF) — detection runs only on Whitelist entries (Blocklist filtering is off).'}
                            </p>
                          </div>

                          <button
                            type="button"
                            aria-pressed={detectAllSites}
                            onClick={() => setDetectAllSites((v) => !v)}
                            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors shrink-0 ${
                              detectAllSites
                                ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-zinc-900 dark:border-zinc-100'
                                : 'bg-white dark:bg-zinc-950 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800'
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                detectAllSites
                                  ? 'bg-emerald-500'
                                  : 'bg-slate-400 dark:bg-zinc-500'
                              }`}
                            />
                            <span>{detectAllSites ? 'All Sites: ON' : 'All Sites: OFF'}</span>
                          </button>
                        </div>

                        {/* List Filter Pills Only: All Sites | Whitelist | Blocklist */}
                        <div className="flex items-center gap-1.5">
                          {(['all', 'allowlist', 'blocklist'] as const).map((sf) => (
                            <button
                              key={sf}
                              type="button"
                              onClick={() => {
                                setSiteFilter(sf);
                                if (sf === 'allowlist' || sf === 'blocklist') {
                                  setModalSiteTarget(sf);
                                }
                              }}
                              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                                siteFilter === sf
                                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-zinc-900 dark:border-zinc-100'
                                  : 'bg-white dark:bg-zinc-950 text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800'
                              }`}
                            >
                              {sf === 'all'
                                ? 'All Sites'
                                : sf === 'allowlist'
                                ? 'Whitelist'
                                : 'Blocklist'}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Search Bar + Add Site Modal Button */}
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Search className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="search"
                            value={domainSearch}
                            onChange={(e) => setDomainSearch(e.target.value)}
                            placeholder="Search configured sites..."
                            className="w-full h-9 pl-8 pr-3 text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:border-indigo-500"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setModalSiteTarget(siteFilter === 'blocklist' ? 'blocklist' : 'allowlist');
                            setModalHomeRule('include');
                            setSelectedModalTabIds([]);
                            setAddSiteModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 h-9 text-xs font-medium text-white dark:text-zinc-950 bg-zinc-900 dark:bg-zinc-100 rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Site</span>
                        </button>
                      </div>

                      <div className="pt-1 flex flex-wrap items-center gap-x-6 gap-y-2.5">
                        <ToggleSwitch
                          label="Exclude home tabs across all sites"
                          checked={excludeHomeTabs}
                          onChange={setExcludeHomeTabs}
                          compact
                        />
                        <ToggleSwitch
                          label="Filter Blocklist out"
                          checked={filterBlocklist}
                          onChange={setFilterBlocklist}
                          compact
                        />
                      </div>

                      {filteredSiteItems.length === 0 ? (
                        <div className="p-4 text-center text-xs text-slate-500 dark:text-zinc-400 bg-slate-50 dark:bg-zinc-950/60 border border-dashed border-slate-300 dark:border-zinc-800 rounded-lg">
                          {domainSearch.trim()
                            ? 'No site rules match your search.'
                            : siteFilter === 'blocklist'
                            ? 'No websites in your Blocklist.'
                            : siteFilter === 'allowlist'
                            ? 'No websites in your Whitelist.'
                            : 'No site rules configured yet.'}
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                          {filteredSiteItems.map(({ domain, list }) => {
                            const isHomeExcluded =
                              list === 'allowlist' && excludeHomeDomains.includes(domain);
                            return (
                              <div
                                key={`${list}-${domain}`}
                                className="group flex items-center justify-between gap-3 px-3 py-2 bg-slate-50 dark:bg-zinc-950 hover:bg-white dark:hover:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg transition-colors"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="text-xs font-mono font-semibold text-slate-900 dark:text-zinc-100 truncate">
                                    {domain}
                                  </span>
                                  <span
                                    className={`text-[11px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap ${
                                      list === 'blocklist'
                                        ? filterBlocklist
                                          ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900'
                                          : 'bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 border-slate-200 dark:border-zinc-700'
                                        : !detectAllSites
                                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
                                        : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-zinc-700'
                                    }`}
                                  >
                                    {list === 'blocklist'
                                      ? filterBlocklist
                                        ? 'Blocklist'
                                        : 'Blocklist (Inactive)'
                                      : 'Whitelist'}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {list === 'allowlist' && (
                                    <button
                                      type="button"
                                      onClick={() => handleToggleRowHomeRule(domain)}
                                      className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap ${
                                        isHomeExcluded
                                          ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/70'
                                          : 'bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800'
                                      }`}
                                      title={
                                        isHomeExcluded
                                          ? 'Click to include this site home tab'
                                          : 'Click to exclude this site home tab'
                                      }
                                    >
                                      {isHomeExcluded ? 'Home Excluded' : 'Home Included'}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    aria-label={`Remove ${domain}`}
                                    title={`Remove ${domain}`}
                                    onClick={() => {
                                      if (list === 'blocklist') {
                                        setBlocklistDomains((prev) => prev.filter((d) => d !== domain));
                                      } else {
                                        setAllowlistDomains((prev) => prev.filter((d) => d !== domain));
                                        setExcludeHomeDomains((prev) => prev.filter((d) => d !== domain));
                                      }
                                    }}
                                    className="p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 space-y-3">
                      <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                        Custom Element Selectors (Optional)
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={customTitleSelector}
                          onChange={(e) => setCustomTitleSelector(e.target.value)}
                          placeholder="Title CSS selector"
                          className="h-9 px-3 text-xs font-mono bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-lg"
                        />
                        <input
                          type="text"
                          value={customEpSelector}
                          onChange={(e) => setCustomEpSelector(e.target.value)}
                          placeholder="Episode CSS selector"
                          className="h-9 px-3 text-xs font-mono bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-lg"
                        />
                        <input
                          type="text"
                          value={customEpTitleSelector}
                          onChange={(e) => setCustomEpTitleSelector(e.target.value)}
                          placeholder="Episode name CSS selector"
                          className="h-9 px-3 text-xs font-mono bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-lg"
                        />
                        <input
                          type="text"
                          value={customCoverSelector}
                          onChange={(e) => setCustomCoverSelector(e.target.value)}
                          placeholder="Cover CSS selector"
                          className="h-9 px-3 text-xs font-mono bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-lg"
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'settings' && (
                <motion.div
                  key="tab-settings"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14 }}
                  className="border border-slate-200 dark:border-zinc-800 rounded-xl p-6 bg-white dark:bg-zinc-900 space-y-5"
                >
                  <div>
                    <h1 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
                      Discord Connection &amp; Settings
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                      Connect your Discord account securely and configure playback, startup, and appearance preferences.
                    </p>
                  </div>

                  {/* Account Linking Card */}
                  <div className="p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setTokenSaved(true);
                            setManuallyDisconnected(false);
                            setRpcEnabled(true);
                          }}
                          className="px-4 py-2 text-xs font-medium text-white dark:text-zinc-950 bg-zinc-900 dark:bg-zinc-100 rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
                        >
                          {tokenSaved ? 'Discord Account Linked' : 'Link via Discord Web'}
                        </button>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-1 rounded-md border ${
                            tokenSaved
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
                              : 'bg-white dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 border-slate-200 dark:border-zinc-800'
                          }`}
                        >
                          {tokenSaved ? 'Token saved (encrypted)' : 'No token saved'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowManualToken((s) => !s)}
                        className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        {showManualToken ? 'Hide manual input' : 'Enter token manually'}
                      </button>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                      Stored tokens are encrypted locally with AES-GCM via the Web Crypto API and are never displayed back in the interface.
                    </p>
                  </div>

                  {showManualToken && (
                    <div className="space-y-3 p-4 border border-slate-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-950">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="settingsToken"
                          className="text-xs font-semibold text-slate-700 dark:text-zinc-300"
                        >
                          Manual Discord Token (Write-Only)
                        </label>
                        {tokenSaved && (
                          <button
                            type="button"
                            onClick={clearSavedToken}
                            className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline"
                          >
                            Clear Saved Token
                          </button>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <input
                          id="settingsToken"
                          type="password"
                          autoComplete="new-password"
                          value={tokenInput}
                          onChange={(e) => setTokenInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              saveWriteOnlyToken();
                            }
                          }}
                          placeholder={
                            tokenSaved
                              ? 'Enter a new token to overwrite'
                              : 'Paste your Discord token'
                          }
                          className="flex-1 h-9 px-3 text-xs font-mono bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:border-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={saveWriteOnlyToken}
                          className="px-4 h-9 text-xs font-medium text-white dark:text-zinc-950 bg-zinc-900 dark:bg-zinc-100 rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 whitespace-nowrap"
                        >
                          Save
                        </button>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed space-y-1">
                        <p className="font-medium text-slate-700 dark:text-zinc-300">
                          How to get your Discord token manually:
                        </p>
                        <p>
                          Open Discord in your browser, press{' '}
                          <kbd className="px-1 py-0.5 font-mono text-[10px] bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded">
                            Ctrl+Shift+I
                          </kbd>{' '}
                          (or{' '}
                          <kbd className="px-1 py-0.5 font-mono text-[10px] bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded">
                            Cmd+Option+I
                          </kbd>{' '}
                          on Mac), open the <span className="font-medium text-slate-700 dark:text-zinc-300">Network</span> tab, reload the page, click a request to{' '}
                          <code className="font-mono text-[10.5px]">discord.com/api</code>, and copy the{' '}
                          <code className="font-mono text-[10.5px]">Authorization</code> request header.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                        Discord Application ID (Optional)
                      </span>
                      <input
                        type="text"
                        value={appIdInput}
                        onChange={(e) => setAppIdInput(e.target.value)}
                        placeholder="Discord App ID (for artwork & buttons)"
                        className="w-full h-9 px-3 text-xs font-mono bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:border-indigo-500"
                      />
                      <span className="block text-[11px] text-slate-500 dark:text-zinc-400">
                        Required by Discord to render external cover artwork and clickable Watch buttons.
                      </span>
                    </label>

                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                        When Video Is Paused
                      </span>
                      <CustomSelect
                        ariaLabel="When Video Is Paused"
                        value={pausedTimestampMode}
                        options={[
                          { value: 'hide', label: 'Hide timestamps completely' },
                          { value: 'line2', label: 'Show timestamp on Line 2' },
                          { value: 'discord', label: 'Show Discord timestamp' },
                        ]}
                        onChange={(nextVal) => {
                          setPausedElapsedSec(0);
                          setPausedTimestampMode(nextVal as PausedTimestampMode);
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      Theme Appearance
                    </span>
                    <CustomSelect
                      ariaLabel="Theme Appearance"
                      value={theme}
                      options={[
                        { value: 'system', label: 'System Default (Follows Browser)' },
                        { value: 'light', label: 'Light Theme' },
                        { value: 'dark', label: 'Dark Theme' },
                      ]}
                      onChange={(nextVal) => setTheme(nextVal as ThemeSetting)}
                    />
                  </div>

                  <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 space-y-3.5">
                    <ToggleSwitch
                      label="Enable Rich Presence"
                      description="Broadcast your active playback and custom presence on Discord."
                      checked={rpcEnabled && !manuallyDisconnected}
                      onChange={(v) => {
                        setRpcEnabled(v);
                        setManuallyDisconnected(!v);
                      }}
                    />
                    <ToggleSwitch
                      label="Auto-connect on Chrome startup"
                      description={
                        manuallyDisconnected
                          ? 'Paused because you manually disconnected — stays off until you reconnect.'
                          : 'Automatically restores your Discord connection when Chrome launches.'
                      }
                      checked={autoConnect}
                      onChange={setAutoConnect}
                    />
                    <ToggleSwitch
                      label="Show browsing status"
                      description="Display a browsing activity on supported catalog and home pages."
                      checked={showBrowsingStatus}
                      onChange={setShowBrowsingStatus}
                    />
                    <ToggleSwitch
                      label="Auto-fetch cover art"
                      description="Automatically retrieve high-resolution artwork when a page lacks cover art."
                      checked={autoFetchCover}
                      onChange={setAutoFetchCover}
                    />
                    <ToggleSwitch
                      label="Show progress bar"
                      description="Include playback start and end timestamps while watching media."
                      checked={showProgressBar}
                      onChange={setShowProgressBar}
                    />
                    <ToggleSwitch
                      label="Hide presence when paused"
                      description="Clear your Discord activity whenever media playback is paused."
                      checked={clearOnPause}
                      onChange={setClearOnPause}
                    />
                  </div>

                  {/* Watch Together Link Settings */}
                  <div className="pt-4 border-t border-slate-200 dark:border-zinc-800 space-y-4">
                    <div>
                      <h2 className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                        Watch Together Link
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                        Bring Discord visitors directly to what you are watching when they click the action button, media title, or cover artwork.
                      </p>
                    </div>

                    <ToggleSwitch
                      label="Enable Watch Together link"
                      description="Automatically links to your active tab (e.g. YouTube video) unless a custom room URL is set below."
                      checked={watchLinkEnabled}
                      onChange={setWatchLinkEnabled}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <label className="block space-y-1.5">
                        <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                          Button Label
                        </span>
                        <input
                          type="text"
                          maxLength={32}
                          value={watchButtonLabel}
                          onChange={(e) => setWatchButtonLabel(e.target.value)}
                          placeholder="Watch Together"
                          className={inputClass}
                        />
                      </label>
                      <label className="block space-y-1.5">
                        <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                          Watch Together Room URL (Optional)
                        </span>
                        <input
                          type="url"
                          value={watchLinkUrl}
                          onChange={(e) => setWatchLinkUrl(e.target.value)}
                          placeholder="Blank = active tab URL (e.g. youtube.com/watch?v=...)"
                          className="w-full h-9 px-3 text-xs font-mono bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:border-indigo-500"
                        />
                      </label>
                    </div>

                    <div className="space-y-3.5">
                      <ToggleSwitch
                        label="Show Watch button on presence"
                        description="Display a clickable Watch button underneath your Discord activity."
                        checked={showWatchButton}
                        onChange={setShowWatchButton}
                      />
                      <ToggleSwitch
                        label="Make media title clickable"
                        description="Clicking Line 1 (media title) opens what you are watching."
                        checked={linkMediaTitle}
                        onChange={setLinkMediaTitle}
                      />
                      <ToggleSwitch
                        label="Make cover artwork clickable"
                        description="Clicking the cover artwork opens what you are watching."
                        checked={linkCoverImage}
                        onChange={setLinkCoverImage}
                      />
                    </div>
                  </div>

                  {/* Gateway Op 3 Payload Inspector */}
                  <div className="pt-2 border-t border-slate-200 dark:border-zinc-800">
                    <button
                      type="button"
                      onClick={() => setShowGatewayPacket((s) => !s)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100"
                    >
                      {showGatewayPacket ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                      <span>Inspect Gateway Op 3 Payload</span>
                    </button>
                    {showGatewayPacket && (
                      <pre className="mt-3 p-3.5 text-[11.5px] font-mono text-slate-800 dark:text-zinc-200 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-lg overflow-x-auto leading-relaxed">
                        <code>{op3PacketJson}</code>
                      </pre>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <aside className="lg:sticky lg:top-20">
            <DiscordPreviewCard data={previewData} />
          </aside>
        </div>
      </main>

      {/* Add Site Modal */}
      <AnimatePresence>
        {addSiteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              onClick={() => setAddSiteModalOpen(false)}
              className="fixed inset-0 bg-slate-900/40 dark:bg-black/65 backdrop-blur-[1px]"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="addSiteModalTitle"
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.14 }}
              className="relative z-10 w-full max-w-lg max-h-[calc(100vh-2rem)] flex flex-col bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between shrink-0">
                <div>
                  <h2
                    id="addSiteModalTitle"
                    className="text-sm font-semibold text-slate-900 dark:text-zinc-100"
                  >
                    Add Site Rule
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                    Enter a website URL pattern or choose from currently open browser tabs.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddSiteModalOpen(false)}
                  aria-label="Close modal"
                  className="p-1.5 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 rounded-md hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3.5 overflow-y-auto min-h-0 pr-0.5">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Website URL or Pattern (Optional if choosing tabs)
                  </span>
                  <input
                    type="text"
                    autoFocus
                    value={modalSiteUrl}
                    onChange={(e) => setModalSiteUrl(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleModalAddSite();
                      }
                    }}
                    placeholder="https://example.com/*"
                    className={inputClass}
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      Add to List
                    </span>
                    <CustomSelect
                      ariaLabel="Add to List"
                      value={modalSiteTarget}
                      options={[
                        { value: 'allowlist', label: 'Whitelist (Allow detection)' },
                        { value: 'blocklist', label: 'Blocklist (Block detection)' },
                      ]}
                      onChange={(nextVal) =>
                        setModalSiteTarget(nextVal as 'allowlist' | 'blocklist')
                      }
                    />
                  </div>

                  {modalSiteTarget === 'allowlist' && (
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                        Home Tab Option
                      </span>
                      <CustomSelect
                        ariaLabel="Home Tab Option"
                        value={modalHomeRule}
                        options={[
                          { value: 'include', label: 'Include home tab (Entire site)' },
                          { value: 'exclude', label: 'Exclude home tab (Media pages)' },
                        ]}
                        onChange={(nextVal) =>
                          setModalHomeRule(nextVal as 'include' | 'exclude')
                        }
                      />
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-zinc-800 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      Choose from Open Browser Tabs
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpenTabs([...INITIAL_OPEN_TABS])}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-zinc-200 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-md hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Refresh Tabs</span>
                    </button>
                  </div>

                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {openTabs.map((tab) => {
                      const isSelected = selectedModalTabIds.includes(tab.id);
                      const isBlocked = blocklistDomains.some((p) =>
                        matchesWorkbenchPattern(tab.url, p)
                      );
                      const isAllowed = allowlistDomains.some((p) =>
                        matchesWorkbenchPattern(tab.url, p)
                      );
                      const isHomeExcluded = excludeHomeDomains.some((p) =>
                        matchesWorkbenchPattern(tab.url, p)
                      );
                      const derivedPattern = toTabSiteWildcardPattern(tab.url);

                      return (
                        <label
                          key={tab.id}
                          className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-400 dark:border-indigo-500/70'
                              : 'bg-slate-50 dark:bg-zinc-950 border-slate-200 dark:border-zinc-800 hover:bg-slate-100/70 dark:hover:bg-zinc-900'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleModalTabSelection(tab.id)}
                              className="sr-only"
                            />
                            <span
                              aria-hidden="true"
                              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                isSelected
                                  ? 'bg-zinc-900 dark:bg-zinc-100 border-zinc-900 dark:border-zinc-100 text-white dark:text-zinc-950'
                                  : 'bg-white dark:bg-zinc-900 border-slate-300 dark:border-zinc-700'
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
                            </span>
                            <div className="w-6 h-6 rounded-md bg-slate-200/80 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 text-[11px] font-bold flex items-center justify-center shrink-0">
                              {(tab.title || 'W')[0].toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate max-w-[210px]">
                                  {tab.title}
                                </span>
                                {tab.isHome && (
                                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 border border-slate-200 dark:border-zinc-700 whitespace-nowrap">
                                    Home tab
                                  </span>
                                )}
                                {isBlocked ? (
                                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900 whitespace-nowrap">
                                    Blocked
                                  </span>
                                ) : isAllowed ? (
                                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900 whitespace-nowrap">
                                    {isHomeExcluded ? 'Whitelisted (No Home)' : 'Whitelisted'}
                                  </span>
                                ) : null}
                              </div>
                              <div className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 truncate">
                                {tab.url}
                              </div>
                            </div>
                          </div>

                          <span className="text-[10.5px] font-mono text-slate-600 dark:text-zinc-300 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 px-2 py-0.5 rounded shrink-0 max-w-[140px] truncate">
                            {derivedPattern}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setAddSiteModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-zinc-200 bg-slate-100 dark:bg-zinc-800 rounded-lg hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!modalSiteUrl.trim() && selectedModalTabIds.length === 0}
                  onClick={handleModalAddSite}
                  className="px-4 py-2 text-xs font-medium text-white dark:text-zinc-950 bg-zinc-900 dark:bg-zinc-100 rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {selectedModalTabIds.length > 0 && !modalSiteUrl.trim()
                    ? `Add ${selectedModalTabIds.length} Selected`
                    : selectedModalTabIds.length > 0
                    ? `Add Sites (${selectedModalTabIds.length} tabs + URL)`
                    : 'Add Site'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ExportDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        files={files}
        onDownloadZip={handleDownloadBundle}
        downloadingZip={downloadingZip}
      />
    </div>
  );
}
