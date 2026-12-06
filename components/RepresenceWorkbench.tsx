'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Download,
  Play,
  Pause,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Check,
  Shield,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import DiscordPreviewCard, { type PresencePreviewData } from '@/components/DiscordPreviewCard';
import ExportDrawer from '@/components/ExportDrawer';
import { downloadExtensionZip, type ExtensionFileItem } from '@/lib/extension-bundle';

interface PresetItem {
  id: string;
  label: string;
  data: {
    activityType: 0 | 1 | 2 | 3 | 5;
    streamUrl: string;
    activityName: string;
    details: string;
    state: string;
    largeImageUrl: string;
    largeImageText: string;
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

const INITIAL_PRESETS: PresetItem[] = [
  {
    id: 'chilling-anime',
    label: 'Chilling / Watching',
    data: {
      activityType: 3,
      streamUrl: '',
      activityName: 'Watching',
      details: 'Late Night Marathon',
      state: 'Chilling in browser',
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
  'reanime.*',
  'hianime.*',
  'hianimez.*',
  'aniwatch.*',
  'zoro.*',
  'kaido.*',
  'crunchyroll.com',
  'netflix.com',
  'animekai.*',
  'anikai.*',
  'miruro.*',
  '9anime.*',
  'aniwave.*',
  'gogoanime.*',
  'animepahe.*',
  'kickassanime.*',
  'allanime.*',
  'bilibili.*',
  'youtube.com',
];

type PluginTab = 'studio' | 'popup' | 'sites' | 'settings';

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
  return '';
}

export default function RepresenceWorkbench({ files }: { files: ExtensionFileItem[] }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [activeTab, setActiveTab] = useState<PluginTab>('studio');
  const [mode, setMode] = useState<'auto' | 'custom'>('auto');

  // Auto Presence state
  const [animeTitle, setAnimeTitle] = useState('Re:ZERO -Starting Life in Another World-');
  const [episodeNum, setEpisodeNum] = useState('15');
  const [episodeTitle, setEpisodeTitle] = useState('The Outside of Madness');
  const [animeCoverUrl, setAnimeCoverUrl] = useState('');
  const [autoFetchedCoverUrl, setAutoFetchedCoverUrl] = useState('');
  const [fetchingCover, setFetchingCover] = useState(false);
  const [autoFetchCover, setAutoFetchCover] = useState(true);
  const [animePageUrl, setAnimePageUrl] = useState('https://hianime.to/watch/rezero-episode-15');
  const [isPaused, setIsPaused] = useState(false);
  const [currentTime, setCurrentTime] = useState(494);
  const [duration, setDuration] = useState(1440);
  const [showProgressBar, setShowProgressBar] = useState(true);
  const [clearOnPause, setClearOnPause] = useState(false);
  const [rpcEnabled, setRpcEnabled] = useState(true);

  // Custom Presence state
  const [activityType, setActivityType] = useState<0 | 1 | 2 | 3 | 5>(3);
  const [streamUrl, setStreamUrl] = useState('https://www.twitch.tv/directory');
  const [customName, setCustomName] = useState('Represence');
  const [customDetails, setCustomDetails] = useState('Re:ZERO -Starting Life in Another World-');
  const [customState, setCustomState] = useState('Episode 15 - The Outside of Madness');
  const [largeImageUrl, setLargeImageUrl] = useState('');
  const [largeImageText, setLargeImageText] = useState('Re:ZERO');
  const [smallImageUrl, setSmallImageUrl] = useState('');
  const [smallImageText, setSmallImageText] = useState('');
  const [timestampMode, setTimestampMode] = useState<'elapsed' | 'countdown' | 'none'>('elapsed');
  const [countdownMinutes, setCountdownMinutes] = useState(24);
  const [button1Label, setButton1Label] = useState('Watch Now');
  const [button1Url, setButton1Url] = useState('https://hianime.to');
  const [button2Label, setButton2Label] = useState('');
  const [button2Url, setButton2Url] = useState('');
  const [customElapsedSec, setCustomElapsedSec] = useState(125);

  // Presets & Settings state
  const [presets, setPresets] = useState<PresetItem[]>(INITIAL_PRESETS);
  const [newPresetName, setNewPresetName] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [tokenSaved, setTokenSaved] = useState(false);
  const [tokenMasked, setTokenMasked] = useState(true);
  const [showManualToken, setShowManualToken] = useState(false);
  const [appIdInput, setAppIdInput] = useState('');
  const [autoConnect, setAutoConnect] = useState(true);
  const [showGatewayPacket, setShowGatewayPacket] = useState(false);

  // Scraper overrides & Whitelist/Blocklist
  const [domainMode, setDomainMode] = useState<'allowlist' | 'blocklist' | 'all'>('allowlist');
  const [allowlistDomains, setAllowlistDomains] = useState<string[]>(DEFAULT_ALLOWLIST_DOMAINS);
  const [blocklistDomains, setBlocklistDomains] = useState<string[]>([]);
  const [domainAddType, setDomainAddType] = useState<'allowlist' | 'blocklist'>('allowlist');
  const [newFilterDomain, setNewFilterDomain] = useState('');
  const [customTitleSelector, setCustomTitleSelector] = useState('');
  const [customEpSelector, setCustomEpSelector] = useState('');
  const [customCoverSelector, setCustomCoverSelector] = useState('');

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
      if (mode === 'auto' && !isPaused && rpcEnabled) {
        setCurrentTime((prev) => (prev + 1 >= duration ? 0 : prev + 1));
      } else if (mode === 'custom' && timestampMode === 'elapsed' && rpcEnabled) {
        setCustomElapsedSec((prev) => prev + 1);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [mode, isPaused, duration, timestampMode, rpcEnabled]);

  // Auto-fetch anime cover poster from AniList when animeTitle changes
  useEffect(() => {
    if (mode !== 'auto' || !autoFetchCover || animeCoverUrl.trim()) {
      return;
    }
    const q = animeTitle.trim();
    if (!q) {
      return;
    }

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
        if (!cancelled) {
          setAutoFetchedCoverUrl(url);
        }
      } catch {
        // Ignore network errors cleanly
      } finally {
        if (!cancelled) setFetchingCover(false);
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [animeTitle, animeCoverUrl, autoFetchCover, mode]);

  const effectiveAutoCover = animeCoverUrl.trim() || (autoFetchCover ? autoFetchedCoverUrl : '');
  const detectedSiteName = useMemo(() => inferSiteNameFromUrl(animePageUrl), [animePageUrl]);

  const previewData: PresencePreviewData = useMemo(() => {
    if (mode === 'auto') {
      const epStr = episodeNum ? `Episode ${episodeNum}` : '';
      const titleSuffix = epStr && episodeTitle ? ` - ${episodeTitle}` : episodeTitle;
      const baseText = `${epStr}${titleSuffix}`;
      let stateText = baseText;
      if (isPaused) {
        const timePart =
          showProgressBar && duration > 0
            ? `${formatClock(currentTime)} / ${formatClock(duration)}`
            : currentTime > 0
            ? formatClock(currentTime)
            : '';
        const combined = [baseText, timePart].filter(Boolean).join(' · ');
        stateText = combined ? `${combined} (Paused)` : '(Paused)';
      }
      return {
        mode: 'auto',
        activityType: 3,
        streamUrl: '',
        activityName: detectedSiteName,
        details: animeTitle || 'Media Title',
        state: stateText,
        largeImageUrl: effectiveAutoCover,
        largeImageText: animeTitle,
        smallImageUrl: '',
        smallImageText: '',
        timestampMode: 'elapsed',
        elapsedSeconds: currentTime,
        durationSeconds: duration,
        isPaused,
        showProgressBar,
        button1Label: 'Watch Now',
        button1Url: animePageUrl,
        button2Label: '',
        button2Url: '',
      };
    }

    return {
      mode: 'custom',
      activityType,
      streamUrl,
      activityName: customName || 'Represence',
      details: customDetails,
      state: customState,
      largeImageUrl,
      largeImageText,
      smallImageUrl,
      smallImageText,
      timestampMode,
      elapsedSeconds: customElapsedSec,
      durationSeconds: countdownMinutes * 60,
      isPaused: false,
      showProgressBar: false,
      button1Label,
      button1Url,
      button2Label,
      button2Url,
    };
  }, [
    mode,
    detectedSiteName,
    episodeNum,
    episodeTitle,
    isPaused,
    animeTitle,
    effectiveAutoCover,
    currentTime,
    duration,
    showProgressBar,
    animePageUrl,
    activityType,
    streamUrl,
    customName,
    customDetails,
    customState,
    largeImageUrl,
    largeImageText,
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
    if (!rpcEnabled || (mode === 'auto' && clearOnPause && isPaused)) {
      return JSON.stringify(
        { op: 3, d: { since: 1733442000000, activities: [], status: 'online', afk: false } },
        null,
        2
      );
    }

    const now = 1733442000000;
    const trimmedAppId = appIdInput.trim();
    const act: Record<string, unknown> = {
      name: previewData.activityName || 'Represence',
      type: previewData.activityType,
      ...(trimmedAppId ? { application_id: trimmedAppId } : {}),
      details: previewData.details || undefined,
      state: previewData.state || undefined,
    };

    if (previewData.activityType === 1 && previewData.streamUrl) {
      act.url = previewData.streamUrl;
    }

    if (mode === 'auto' && showProgressBar && duration > 0) {
      act.timestamps = {
        start: now - currentTime * 1000,
        end: now + (duration - currentTime) * 1000,
      };
    } else if (mode === 'custom' && timestampMode !== 'none') {
      act.timestamps =
        timestampMode === 'countdown'
          ? { start: now, end: now + countdownMinutes * 60 * 1000 }
          : { start: now - customElapsedSec * 1000 };
    }

    const hasResolvedLarge = Boolean(previewData.largeImageUrl);
    if (hasResolvedLarge || (trimmedAppId && previewData.smallImageUrl)) {
      act.assets = {
        ...(previewData.largeImageUrl
          ? {
              large_image: 'mp:external/resolved-proxy-hash/https/...',
              large_text: previewData.largeImageText || undefined,
            }
          : {}),
        ...(previewData.smallImageUrl && (trimmedAppId || hasResolvedLarge)
          ? {
              small_image: 'mp:external/resolved-badge-hash/https/...',
              small_text: previewData.smallImageText || undefined,
            }
          : {}),
      };
    }

    const btns = [
      { label: previewData.button1Label.trim(), url: previewData.button1Url.trim() },
      { label: previewData.button2Label.trim(), url: previewData.button2Url.trim() },
    ].filter((b) => b.label && b.url);

    if ((trimmedAppId || hasResolvedLarge) && btns.length > 0) {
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
    mode,
    clearOnPause,
    isPaused,
    previewData,
    appIdInput,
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
    setCustomName(preset.data.activityName);
    setCustomDetails(preset.data.details);
    setCustomState(preset.data.state);
    setLargeImageUrl(preset.data.largeImageUrl);
    setLargeImageText(preset.data.largeImageText);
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
        details: customDetails,
        state: customState,
        largeImageUrl,
        largeImageText,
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

  const addFilterDomain = () => {
    const incoming = newFilterDomain
      .split(',')
      .map((item) =>
        item
          .trim()
          .toLowerCase()
          .replace(/^https?:\/\//i, '')
          .replace(/\/.*$/, '')
          .replace(/^www\./, '')
      )
      .filter(Boolean);
    if (incoming.length === 0) return;
    if (domainAddType === 'blocklist') {
      setBlocklistDomains((prev) => Array.from(new Set([...incoming, ...prev])));
      setAllowlistDomains((prev) => prev.filter((d) => !incoming.includes(d)));
    } else {
      setAllowlistDomains((prev) => Array.from(new Set([...incoming, ...prev])));
      setBlocklistDomains((prev) => prev.filter((d) => !incoming.includes(d)));
    }
    setNewFilterDomain('');
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Plugin Top Bar — Bare H Icon Only (No Box, No Brand Mark) */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-[1160px] mx-auto px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: App Logo */}
          <button
            type="button"
            onClick={() => setActiveTab('studio')}
            aria-label="Home"
            className="flex items-center justify-center shrink-0 p-1 rounded-md hover:bg-slate-50 transition-colors"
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
                  <stop stopColor="#2A2A2A" />
                  <stop offset="1" stopColor="#000000" />
                </linearGradient>
              </defs>
            </svg>
          </button>

          {/* Zone 2: Clean single-line plugin tabs */}
          <nav className="flex items-center gap-6 text-sm font-medium text-slate-600 overflow-x-auto">
            {[
              { id: 'studio', label: 'Studio' },
              { id: 'popup', label: 'Popup View' },
              { id: 'sites', label: 'Auto-Detect Sites' },
              { id: 'settings', label: 'Token & Settings' },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as PluginTab)}
                  className={`py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-zinc-900 text-slate-900 font-semibold'
                      : 'border-transparent hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Extension</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Plugin Workspace */}
      <main className="flex-1 max-w-[1160px] w-full mx-auto px-6 py-6 space-y-5">
        {/* Dummy-Friendly Quick Setup Bar */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="inline-flex items-center gap-1.5 hover:text-slate-900 font-medium cursor-pointer"
            >
              <Check className={`w-3.5 h-3.5 ${tokenSaved ? 'text-emerald-600' : 'text-slate-400'}`} />
              <span className="underline underline-offset-4 decoration-slate-400 hover:decoration-slate-900">
                1. {tokenSaved ? 'Discord token linked' : 'Open Discord & Auto-Get Token'}
              </span>
            </button>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setActiveTab('studio')}
              className="inline-flex items-center gap-1.5 hover:text-slate-900 font-medium cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span className="underline underline-offset-4 decoration-slate-400 hover:decoration-slate-900">
                2. Mode: {mode === 'auto' ? 'Auto Presence' : 'Custom'}
              </span>
            </button>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 hover:text-slate-900 font-medium cursor-pointer"
            >
              <span className="underline underline-offset-4 decoration-slate-400 hover:decoration-slate-900">
                3. Export &amp; Load in Chrome
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1 p-0.5 bg-white border border-slate-200 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setMode('auto');
                setActiveTab('studio');
              }}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'auto' ? 'bg-zinc-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Auto Presence
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('custom');
                setActiveTab('studio');
              }}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'custom' ? 'bg-zinc-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Custom Presence
            </button>
          </div>
        </div>

        {/* Two-Column Plugin Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_360px] gap-8 items-start">
          {/* Left Column: Active Plugin View */}
          <div className="min-w-0">
            <AnimatePresence mode="wait">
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
                    <div className="border border-slate-200 rounded-xl p-6 bg-white space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <h1 className="text-base font-semibold text-slate-900">
                            Auto Presence
                          </h1>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Detects what you watch automatically across streaming and media sites. Test any title or pause state below.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsPaused((p) => !p)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap"
                        >
                          {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                          <span>{isPaused ? 'Resume' : 'Pause'}</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Media Title</span>
                          <input
                            type="text"
                            value={animeTitle}
                            onChange={(e) => setAnimeTitle(e.target.value)}
                            className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Episode Number</span>
                          <input
                            type="text"
                            value={episodeNum}
                            onChange={(e) => setEpisodeNum(e.target.value)}
                            className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Episode Name (Optional)</span>
                          <input
                            type="text"
                            value={episodeTitle}
                            onChange={(e) => setEpisodeTitle(e.target.value)}
                            className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">
                            Cover Image Override (Auto-fetches if blank)
                          </span>
                          <input
                            type="url"
                            value={animeCoverUrl}
                            onChange={(e) => setAnimeCoverUrl(e.target.value)}
                            placeholder={
                              fetchingCover
                                ? 'Fetching cover art...'
                                : autoFetchedCoverUrl
                                ? 'Auto-fetched cover art'
                                : 'https://...'
                            }
                            className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                          />
                        </label>
                      </div>

                      <label className="block space-y-1.5">
                        <span className="text-xs font-semibold text-slate-700">Watch Button Link</span>
                        <input
                          type="url"
                          value={animePageUrl}
                          onChange={(e) => setAnimePageUrl(e.target.value)}
                          className="w-full h-9 px-3 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                        />
                      </label>

                      <div className="pt-3 border-t border-slate-200 space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700">Video Time</span>
                          <span className="font-mono tabular-nums text-slate-500">
                            {formatClock(currentTime)} / {formatClock(duration)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={duration}
                          value={currentTime}
                          onChange={(e) => setCurrentTime(Number(e.target.value))}
                          className="w-full accent-zinc-900"
                        />
                        <div className="flex flex-wrap gap-6 pt-1">
                          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={autoFetchCover}
                              onChange={(e) => setAutoFetchCover(e.target.checked)}
                              className="accent-zinc-900"
                            />
                            <span>Auto-fetch cover art</span>
                          </label>
                          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={showProgressBar}
                              onChange={(e) => setShowProgressBar(e.target.checked)}
                              className="accent-zinc-900"
                            />
                            <span>Show progress bar</span>
                          </label>
                          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={clearOnPause}
                              onChange={(e) => setClearOnPause(e.target.checked)}
                              className="accent-zinc-900"
                            />
                            <span>Hide presence when paused</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="border border-slate-200 rounded-xl p-6 bg-white space-y-5">
                      <div>
                        <h1 className="text-base font-semibold text-slate-900">Custom Presence</h1>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Write any custom status or pick a saved preset below.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Activity Type</span>
                          <select
                            value={activityType}
                            onChange={(e) => setActivityType(Number(e.target.value) as 0 | 1 | 2 | 3 | 5)}
                            className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                          >
                            <option value={3}>Watching</option>
                            <option value={1}>Streaming (Purple badge)</option>
                            <option value={0}>Playing</option>
                            <option value={2}>Listening to</option>
                            <option value={5}>Competing in</option>
                          </select>
                        </label>

                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Activity Name</span>
                          <input
                            type="text"
                            value={customName}
                            onChange={(e) => setCustomName(e.target.value)}
                            className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                          />
                        </label>
                      </div>

                      {activityType === 1 && (
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">
                            Stream Link (Twitch or YouTube)
                          </span>
                          <input
                            type="url"
                            value={streamUrl}
                            onChange={(e) => setStreamUrl(e.target.value)}
                            placeholder="https://www.twitch.tv/..."
                            className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                          />
                        </label>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Line 1 (Title / Details)</span>
                          <input
                            type="text"
                            value={customDetails}
                            onChange={(e) => setCustomDetails(e.target.value)}
                            className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Line 2 (Episode / State)</span>
                          <input
                            type="text"
                            value={customState}
                            onChange={(e) => setCustomState(e.target.value)}
                            className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Main Cover Image URL</span>
                          <input
                            type="url"
                            value={largeImageUrl}
                            onChange={(e) => setLargeImageUrl(e.target.value)}
                            placeholder="https://..."
                            className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Main Image Hover Text</span>
                          <input
                            type="text"
                            value={largeImageText}
                            onChange={(e) => setLargeImageText(e.target.value)}
                            className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Small Corner Icon URL</span>
                          <input
                            type="url"
                            value={smallImageUrl}
                            onChange={(e) => setSmallImageUrl(e.target.value)}
                            placeholder="https://..."
                            className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Small Icon Hover Text</span>
                          <input
                            type="text"
                            value={smallImageText}
                            onChange={(e) => setSmallImageText(e.target.value)}
                            className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Timer Style</span>
                          <select
                            value={timestampMode}
                            onChange={(e) =>
                              setTimestampMode(e.target.value as 'elapsed' | 'countdown' | 'none')
                            }
                            className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                          >
                            <option value="elapsed">Elapsed Time</option>
                            <option value="countdown">Countdown</option>
                            <option value="none">No Timer</option>
                          </select>
                        </label>
                        {timestampMode === 'countdown' && (
                          <label className="block space-y-1.5">
                            <span className="text-xs font-semibold text-slate-700">Minutes</span>
                            <input
                              type="number"
                              min={1}
                              max={1440}
                              value={countdownMinutes}
                              onChange={(e) => setCountdownMinutes(Number(e.target.value || 24))}
                              className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                            />
                          </label>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Button 1 Text</span>
                          <input
                            type="text"
                            maxLength={32}
                            value={button1Label}
                            onChange={(e) => setButton1Label(e.target.value)}
                            className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Button 1 Link</span>
                          <input
                            type="url"
                            value={button1Url}
                            onChange={(e) => setButton1Url(e.target.value)}
                            className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Button 2 Text</span>
                          <input
                            type="text"
                            maxLength={32}
                            value={button2Label}
                            onChange={(e) => setButton2Label(e.target.value)}
                            placeholder="Optional"
                            className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Button 2 Link</span>
                          <input
                            type="url"
                            value={button2Url}
                            onChange={(e) => setButton2Url(e.target.value)}
                            placeholder="https://..."
                            className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                          />
                        </label>
                      </div>

                      <div className="pt-4 border-t border-slate-200 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="text-xs font-semibold text-slate-900">Saved Presets</span>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={newPresetName}
                              onChange={(e) => setNewPresetName(e.target.value)}
                              placeholder="New preset name..."
                              className="h-8 px-2.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-indigo-500"
                            />
                            <button
                              type="button"
                              onClick={saveCurrentAsPreset}
                              className="inline-flex items-center gap-1 h-8 px-3 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 whitespace-nowrap"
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
                              className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg"
                            >
                              <button
                                type="button"
                                onClick={() => applyPreset(preset)}
                                className="text-left min-w-0 flex-1"
                              >
                                <div className="text-xs font-semibold text-slate-900 truncate">
                                  {preset.label}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate">
                                  {preset.data.activityName}
                                </div>
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete ${preset.label}`}
                                onClick={() =>
                                  setPresets((prev) => prev.filter((p) => p.id !== preset.id))
                                }
                                className="p-1 text-slate-400 hover:text-red-600 transition-colors"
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
                  className="border border-slate-200 rounded-xl p-6 bg-slate-50 flex justify-center"
                >
                  {/* 380px Replica of Chrome Extension Popup */}
                  <div className="w-[380px] bg-white border border-slate-200 rounded-xl p-4 space-y-3.5 shadow-sm">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200">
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
                            <stop stopColor="#2A2A2A" />
                            <stop offset="1" stopColor="#000000" />
                          </linearGradient>
                        </defs>
                      </svg>
                      <span
                        className={`text-xs font-medium truncate max-w-[180px] ${
                          rpcEnabled ? 'text-emerald-600' : 'text-slate-500'
                        }`}
                      >
                        {rpcEnabled
                          ? mode === 'auto'
                            ? `Watching: ${animeTitle}`
                            : 'Connected'
                          : 'Disconnected'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-50 border border-slate-200 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setMode('auto')}
                        className={`py-1.5 text-xs rounded-md ${
                          mode === 'auto'
                            ? 'bg-white text-slate-900 font-semibold shadow-sm'
                            : 'text-slate-600'
                        }`}
                      >
                        Auto Presence
                      </button>
                      <button
                        type="button"
                        onClick={() => setMode('custom')}
                        className={`py-1.5 text-xs rounded-md ${
                          mode === 'custom'
                            ? 'bg-white text-slate-900 font-semibold shadow-sm'
                            : 'text-slate-600'
                        }`}
                      >
                        Custom Presence
                      </button>
                    </div>

                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-semibold text-slate-700">
                          {mode === 'auto'
                            ? detectedSiteName
                              ? `Watching ${detectedSiteName}`
                              : 'Watching'
                            : previewData.activityName}
                        </span>
                        <span className="font-mono tabular-nums">
                          {formatClock(previewData.elapsedSeconds)}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {previewData.details}
                      </div>
                      <div className="text-xs text-slate-600 truncate">{previewData.state}</div>
                    </div>

                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          setTokenSaved(true);
                          setRpcEnabled(true);
                        }}
                        className="w-full py-2 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors"
                      >
                        {tokenSaved ? 'Token Linked via Discord Web' : 'Open Discord & Auto-Get Token'}
                      </button>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>Opens Discord and retrieves your token automatically.</span>
                        <button
                          type="button"
                          onClick={() => setShowManualToken((s) => !s)}
                          className="font-medium text-indigo-600 shrink-0 ml-2"
                        >
                          {showManualToken ? 'Hide' : 'Manual'}
                        </button>
                      </div>

                      {showManualToken && (
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-700">Manual Discord Token</span>
                            <button
                              type="button"
                              onClick={() => setTokenMasked((m) => !m)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600"
                            >
                              {tokenMasked ? (
                                <>
                                  <Eye className="w-3 h-3" />
                                  <span>Show</span>
                                </>
                              ) : (
                                <>
                                  <EyeOff className="w-3 h-3" />
                                  <span>Hide</span>
                                </>
                              )}
                            </button>
                          </div>
                          <input
                            type={tokenMasked ? 'password' : 'text'}
                            value={tokenInput}
                            onChange={(e) => {
                              setTokenInput(e.target.value);
                              setTokenSaved(Boolean(e.target.value.trim()));
                            }}
                            placeholder="Paste token manually"
                            className="w-full h-8 px-2.5 text-xs font-mono bg-white border border-slate-200 rounded-md"
                          />
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-200 space-y-2 text-xs">
                      <label className="flex items-center justify-between cursor-pointer">
                        <span className="text-slate-700">Enable Rich Presence</span>
                        <input
                          type="checkbox"
                          checked={rpcEnabled}
                          onChange={(e) => setRpcEnabled(e.target.checked)}
                          className="accent-zinc-900"
                        />
                      </label>
                      <label className="flex items-center justify-between cursor-pointer">
                        <span className="text-slate-700">Show Progress Bar</span>
                        <input
                          type="checkbox"
                          checked={showProgressBar}
                          onChange={(e) => setShowProgressBar(e.target.checked)}
                          className="accent-zinc-900"
                        />
                      </label>
                      <label className="flex items-center justify-between cursor-pointer">
                        <span className="text-slate-700">Hide presence when paused</span>
                        <input
                          type="checkbox"
                          checked={clearOnPause}
                          onChange={(e) => setClearOnPause(e.target.checked)}
                          className="accent-zinc-900"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={() => setRpcEnabled(true)}
                        className="py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-md text-slate-900 hover:bg-slate-100"
                      >
                        Connect
                      </button>
                      <button
                        type="button"
                        onClick={() => setRpcEnabled(false)}
                        className="py-1.5 text-xs font-medium bg-white border border-red-200 rounded-md text-red-600 hover:bg-red-50"
                      >
                        Disconnect / Clear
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
                  className="border border-slate-200 rounded-xl p-6 bg-white space-y-5"
                >
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h1 className="text-base font-semibold text-slate-900">
                          Whitelist &amp; Blocklist Sites
                        </h1>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {domainMode === 'allowlist'
                            ? 'Whitelist active — Auto-detect ONLY runs on the whitelisted websites below.'
                            : domainMode === 'blocklist'
                            ? 'Blocklist active — Auto-detect runs everywhere EXCEPT the blocked websites below.'
                            : 'All Sites active — Auto-detect runs everywhere automatically (still blocks Blocked sites below).'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {(['allowlist', 'blocklist', 'all'] as const).map((dm) => (
                          <button
                            key={dm}
                            type="button"
                            onClick={() => {
                              setDomainMode(dm);
                              if (dm === 'allowlist' || dm === 'blocklist') {
                                setDomainAddType(dm);
                              }
                            }}
                            className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                              domainMode === dm
                                ? 'bg-zinc-900 text-white border-zinc-900'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {dm === 'allowlist' ? 'Whitelist' : dm === 'blocklist' ? 'Blocklist' : 'All Sites'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newFilterDomain}
                        onChange={(e) => setNewFilterDomain(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addFilterDomain();
                          }
                        }}
                        placeholder="Enter domain (e.g. youtube.com, netflix.com, hianime.*)"
                        className="flex-1 h-9 px-3 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                      />
                      <select
                        aria-label="Rule list type"
                        value={domainAddType}
                        onChange={(e) => setDomainAddType(e.target.value as 'allowlist' | 'blocklist')}
                        className="h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                      >
                        <option value="allowlist">Whitelist</option>
                        <option value="blocklist">Blocklist</option>
                      </select>
                      <button
                        type="button"
                        onClick={addFilterDomain}
                        className="px-3.5 h-9 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 whitespace-nowrap"
                      >
                        Add Site
                      </button>
                    </div>

                    {allowlistDomains.length === 0 && blocklistDomains.length === 0 ? (
                      <div className="p-3 text-center text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-300 rounded-lg">
                        No sites added yet. Add a domain above to create a whitelist or blocklist.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {blocklistDomains.map((dom) => (
                          <div
                            key={`block-${dom}`}
                            className="group flex items-center justify-between gap-3 px-3 py-2 bg-slate-50 hover:bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="text-xs font-mono font-semibold text-slate-900 truncate">{dom}</span>
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap bg-red-50 text-red-700 border-red-200">
                                Blocked
                              </span>
                            </div>
                            <button
                              type="button"
                              aria-label={`Remove ${dom}`}
                              title={`Remove ${dom}`}
                              onClick={() => setBlocklistDomains((prev) => prev.filter((d) => d !== dom))}
                              className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        {allowlistDomains.map((dom) => (
                          <div
                            key={`allow-${dom}`}
                            className="group flex items-center justify-between gap-3 px-3 py-2 bg-slate-50 hover:bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="text-xs font-mono font-semibold text-slate-900 truncate">{dom}</span>
                              <span
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap ${
                                  domainMode === 'allowlist'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                              >
                                {domainMode === 'allowlist' ? 'Whitelisted' : 'Whitelisted (All Sites active)'}
                              </span>
                            </div>
                            <button
                              type="button"
                              aria-label={`Remove ${dom}`}
                              title={`Remove ${dom}`}
                              onClick={() => setAllowlistDomains((prev) => prev.filter((d) => d !== dom))}
                              className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-200 space-y-3">
                    <span className="text-xs font-semibold text-slate-900">
                      Optional Custom Selectors (if a site changes layout)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={customTitleSelector}
                        onChange={(e) => setCustomTitleSelector(e.target.value)}
                        placeholder="Title CSS selector"
                        className="h-9 px-3 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                      />
                      <input
                        type="text"
                        value={customEpSelector}
                        onChange={(e) => setCustomEpSelector(e.target.value)}
                        placeholder="Episode CSS selector"
                        className="h-9 px-3 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                      />
                      <input
                        type="text"
                        value={customCoverSelector}
                        onChange={(e) => setCustomCoverSelector(e.target.value)}
                        placeholder="Cover CSS selector"
                        className="h-9 px-3 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                      />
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
                  className="border border-slate-200 rounded-xl p-6 bg-white space-y-5"
                >
                  <div>
                    <h1 className="text-base font-semibold text-slate-900">Discord Connection &amp; Settings</h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                      One-click linking from Discord Web—no desktop app, local server, or manual API keys needed.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setTokenSaved(true);
                          setRpcEnabled(true);
                        }}
                        className="px-4 py-2 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors"
                      >
                        {tokenSaved ? 'Token Linked via Discord Web' : 'Open Discord & Auto-Get Token'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowManualToken((s) => !s)}
                        className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                      >
                        {showManualToken ? 'Hide manual entry' : 'Or paste token manually'}
                      </button>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      In the installed Chrome extension, pressing <strong className="font-semibold text-slate-900">Open Discord &amp; Auto-Get Token</strong> takes you straight to <code className="font-mono bg-white border border-slate-200 px-1 py-0.5 rounded">discord.com/app</code> and automatically captures your token as soon as you are signed in.
                    </p>
                  </div>

                  {showManualToken && (
                    <div className="space-y-4 p-4 border border-slate-200 rounded-xl bg-white">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label htmlFor="settingsToken" className="text-xs font-semibold text-slate-700">
                            Manual Discord User Token
                          </label>
                          <button
                            type="button"
                            onClick={() => setTokenMasked((m) => !m)}
                            className="text-xs font-medium text-indigo-600"
                          >
                            {tokenMasked ? 'Show' : 'Hide'}
                          </button>
                        </div>
                        <div className="flex gap-2">
                          <input
                            id="settingsToken"
                            type={tokenMasked ? 'password' : 'text'}
                            value={tokenInput}
                            onChange={(e) => setTokenInput(e.target.value)}
                            placeholder="Paste your Discord token"
                            className="flex-1 h-9 px-3 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                          />
                          <button
                            type="button"
                            onClick={() => setTokenSaved(Boolean(tokenInput.trim()))}
                            className="px-4 h-9 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 whitespace-nowrap"
                          >
                            Save
                          </button>
                        </div>
                      </div>

                      <div className="text-xs text-slate-600 space-y-1">
                        <div className="font-semibold text-slate-800">Manual DevTools method (if needed)</div>
                        <p>
                          Open <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">discord.com/app</code> → press <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">F12</code> → Network → filter <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">/api</code> → copy the <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">authorization</code> header.
                        </p>
                      </div>
                    </div>
                  )}

                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-700">
                      Discord Application ID (Optional)
                    </span>
                    <input
                      type="text"
                      value={appIdInput}
                      onChange={(e) => setAppIdInput(e.target.value)}
                      placeholder="Paste your Represence Discord App ID (optional)"
                      className="w-full h-9 px-3 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                    />
                  </label>

                  <div className="pt-3 border-t border-slate-200 space-y-3 text-sm">
                    <label className="flex items-center justify-between gap-4 cursor-pointer">
                      <div>
                        <div className="text-xs font-medium text-slate-900">Enable Rich Presence</div>
                        <div className="text-xs text-slate-500">Show your live activity on Discord.</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={rpcEnabled}
                        onChange={(e) => setRpcEnabled(e.target.checked)}
                        className="accent-zinc-900"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-4 cursor-pointer">
                      <div>
                        <div className="text-xs font-medium text-slate-900">Auto-connect when Chrome launches</div>
                        <div className="text-xs text-slate-500">Connects automatically in the background.</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={autoConnect}
                        onChange={(e) => setAutoConnect(e.target.checked)}
                        className="accent-zinc-900"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-4 cursor-pointer">
                      <div>
                        <div className="text-xs font-medium text-slate-900">Auto-fetch cover art</div>
                        <div className="text-xs text-slate-500">Look up missing or low-res cover art automatically.</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={autoFetchCover}
                        onChange={(e) => setAutoFetchCover(e.target.checked)}
                        className="accent-zinc-900"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-4 cursor-pointer">
                      <div>
                        <div className="text-xs font-medium text-slate-900">Show progress bar</div>
                        <div className="text-xs text-slate-500">Display exact playback progress while watching.</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={showProgressBar}
                        onChange={(e) => setShowProgressBar(e.target.checked)}
                        className="accent-zinc-900"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-4 cursor-pointer">
                      <div>
                        <div className="text-xs font-medium text-slate-900">Hide presence when paused</div>
                        <div className="text-xs text-slate-500">Hide your activity immediately if you pause playback.</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={clearOnPause}
                        onChange={(e) => setClearOnPause(e.target.checked)}
                        className="accent-zinc-900"
                      />
                    </label>
                  </div>

                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg flex items-start gap-2 text-xs text-slate-600">
                    <Shield className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <span>
                      Your session stays inside <code className="font-mono text-slate-800">chrome.storage.local</code> and connects straight to Discord Gateway v10. Never share your token with anyone.
                    </span>
                  </div>

                  {/* Optional Power-User Gateway Packet Inspector */}
                  <div className="pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setShowGatewayPacket((s) => !s)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                    >
                      {showGatewayPacket ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                      <span>Inspect Gateway Op 3 Payload</span>
                    </button>
                    {showGatewayPacket && (
                      <pre className="mt-3 p-3.5 text-[11.5px] font-mono text-slate-800 bg-slate-50 border border-slate-200 rounded-lg overflow-x-auto leading-relaxed">
                        <code>{op3PacketJson}</code>
                      </pre>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right Sticky Column: Authentic Discord Dark Profile Popout */}
          <aside className="lg:sticky lg:top-20">
            <DiscordPreviewCard data={previewData} />
          </aside>
        </div>
      </main>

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
