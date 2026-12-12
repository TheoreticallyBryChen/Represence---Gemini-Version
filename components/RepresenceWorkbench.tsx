'use client';
/* eslint-disable @next/next/no-img-element */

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
  ShieldCheck,
  History,
  Pencil,
  Ban,
} from 'lucide-react';
import DiscordPreviewCard, {
  type ActivityPlatform,
  type PausedTimestampMode,
  type PresencePreviewData,
} from '@/components/DiscordPreviewCard';
import ExportDrawer from '@/components/ExportDrawer';
import { downloadExtensionZip, type ExtensionFileItem } from '@/lib/extension-bundle';

interface ChangelogSection {
  heading: string;
  items: string[];
}

interface ChangelogRelease {
  version: string;
  date?: string;
  title?: string;
  sections: ChangelogSection[];
}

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
    stateUrl?: string;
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

const INITIAL_PRESETS: PresetItem[] = [];

const DEFAULT_ALLOWLIST_DOMAINS = [
  'https://reanime.cz*',
  'https://hianime.*',
  'https://hianimez.*',
  'https://aniwatch.*',
  'https://zoro.*',
  'https://kaido.*',
  'https://crunchyroll.com/*',
  'https://netflix.com/*',
  'https://animekai.*',
  'https://anikai.*',
  'https://miruro.*',
  'https://9anime.*',
  'https://aniwave.*',
  'https://gogoanime.*',
  'https://animepahe.*',
  'https://kickassanime.*',
  'https://allanime.*',
  'https://bilibili.*',
  'https://youtube.com/*',
  'https://music.youtube.com/*',
];

const DEFAULT_BLOCKLIST_DOMAINS = [
  'chrome://extensions*',
  'chrome-extension://*',
  'https://chromewebstore.google.com/*',
  'https://chrome.google.com/webstore/*',
];

type PluginTab = 'studio' | 'popup' | 'sites' | 'settings';
type ThemeSetting = 'system' | 'light' | 'dark';
type IconThemeSetting = 'auto' | 'dark' | 'light' | 'badge';
type AutoActivityType = 'auto' | 'watching' | 'listening';
type AniListTitleLanguage = 'romaji' | 'english' | 'native';

const WORKBENCH_LOGO_PATH =
  'M225.811 0H246.339V20.5282H225.811V0ZM82.113 41.0565H41.0565V20.5282H20.5282V0H61.5847V20.5282H82.113V41.0565ZM164.226 123.169H184.754V143.698H164.226V184.754H123.169V41.0565H143.698V20.5282H164.226V0H205.282V20.5282H225.811V41.0565H164.226V123.169ZM82.113 0H102.641V20.5282H82.113V0ZM102.641 20.5282H123.169V41.0565H102.641V20.5282ZM0 20.5282H20.5282V41.0565H0V20.5282ZM41.0565 123.169H82.113V102.641H41.0565V82.113H82.113V41.0565H102.641V184.754H82.113V143.698H41.0565V123.169ZM184.754 82.113H246.339V102.641H266.867V205.282H246.339V246.339H225.811V102.641H205.282V123.169H184.754V82.113ZM184.754 184.754H205.282V205.282H184.754V184.754ZM61.5847 205.282H184.754V225.811H164.226V246.339H123.169V225.811H61.5847V205.282ZM41.0565 225.811H61.5847V246.339H41.0565V225.811ZM205.282 246.339H225.811V266.867H205.282V246.339ZM184.754 266.867H205.282V287.395H184.754V266.867ZM143.698 266.867H164.226V287.395H143.698V266.867ZM164.226 287.395H184.754V307.924H164.226V287.395Z';

const WORKBENCH_PS_LOGO_PATH =
  'M8.984 2.596v17.547l3.915 1.261V6.688c0-.69.304-1.151.794-.991.636.18.76.814.76 1.505v5.875c2.441 1.193 4.362-.002 4.362-3.152 0-3.237-1.126-4.675-4.438-5.827-1.307-.448-3.728-1.186-5.39-1.502zm4.656 16.241l6.296-2.275c.715-.258.826-.625.246-.818-.586-.192-1.637-.139-2.357.123l-4.205 1.5V14.98l.24-.085s1.201-.42 2.913-.615c1.696-.18 3.785.03 5.437.661 1.848.601 2.04 1.472 1.576 2.072-.465.6-1.622 1.036-1.622 1.036l-8.544 3.107V18.86zM1.807 18.6c-1.9-.545-2.214-1.668-1.352-2.32.801-.586 2.16-1.052 2.16-1.052l5.615-2.013v2.313L4.205 17c-.705.271-.825.632-.239.826.586.195 1.637.15 2.343-.12L8.247 17v2.074c-.12.03-.256.044-.39.073-1.939.331-3.996.196-6.038-.479z';

const WORKBENCH_XBOX_LOGO_PATH =
  'M4.797 15.485c1.124-2.52 3.2-5.44 4.487-6.962-1.248-1.246-2.162-1.931-2.818-2.3A7.977 7.977 0 0 0 4 12c0 1.25.286 2.432.797 3.485zm4.051-10.84C10.448 5.05 12 5.959 12 5.959v-.005s1.552-.904 3.151-1.31A7.974 7.974 0 0 0 12 4c-1.12 0-2.185.23-3.152.645zm8.686 1.578c-.655.37-1.568 1.055-2.816 2.3 1.287 1.523 3.362 4.441 4.486 6.961A7.968 7.968 0 0 0 20 12c0-2.27-.946-4.32-2.466-5.777zm.408 11.133c-1.403-2.236-4.09-4.944-5.942-6.343-1.85 1.4-4.539 4.108-5.941 6.345A7.98 7.98 0 0 0 12 20a7.98 7.98 0 0 0 5.942-2.644zM12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z';

interface SiteRuleItem {
  domain: string;
  title: string;
  episode: string;
  episodeTitle: string;
  cover: string;
}

interface AniListTitleBundle {
  romaji: string;
  english: string;
  native: string;
}

const ANIME_LIKELY_WORKBENCH_HOST_REGEX =
  /(?:reanime|hianime|aniwatch|zoro\.to|kaido\.to|crunchyroll|animekai|anikai|miruro|9anime|aniwave|gogoanime|anitaku|animepahe|kickassanime|kaa\.|allanime|yugenanime|aniworld|anix|anilist|myanimelist|kitsu\.app|kitsu\.io|anidb|livechart|hidive|wakanim|anime-planet|animetosho|nyaa)/i;
const ANIME_STRICT_WORKBENCH_KEYWORD_REGEX =
  /\b(?:anime|ova|ona|crunchyroll|simulcast|anilist|myanimelist|eng\s*sub|sub\s*ita|ger\s*sub)\b|\/anime\//i;
const NON_ANIME_WORKBENCH_GENERAL_HOST_REGEX =
  /(?:youtube\.com|youtu\.be|twitch\.tv|netflix\.com|hulu\.com|primevideo\.com|amazon\.[a-z.]+|max\.com|hbomax\.com|disneyplus\.com|peacocktv\.com|paramountplus\.com|tv\.apple\.com|plex\.tv|udemy\.com|coursera\.org|edx\.org|khanacademy\.org|ted\.com|vimeo\.com|dailymotion\.com|kick\.com|rumble\.com|odysee\.com|nebula\.tv|floatplane\.com|dropout\.tv|patreon\.com|bbc\.co\.uk|bbc\.com|itv\.com|channel4\.com|viki\.com|iq\.com|wetv\.vip|viu\.com|tiktok\.com|instagram\.com|facebook\.com|reddit\.com|twitter\.com|x\.com|spotify\.com|soundcloud\.com|music\.youtube\.com|bandcamp\.com|deezer\.com|tidal\.com|audiomack\.com|mixcloud\.com|pandora\.com|bilibili\.tv)/i;

function isAnimeLikelyWorkbenchMedia(
  mediaTitle: string,
  episodeTitle: string,
  pageUrl: string
): boolean {
  let host = '';
  let pathname = '';
  try {
    if (pageUrl) {
      const parsed = new URL(pageUrl);
      host = parsed.hostname.toLowerCase();
      pathname = parsed.pathname.toLowerCase();
    }
  } catch {
    host = '';
    pathname = '';
  }
  if (host && ANIME_LIKELY_WORKBENCH_HOST_REGEX.test(host)) {
    return true;
  }
  const combined = `${mediaTitle || ''} ${episodeTitle || ''} ${pathname} ${pageUrl || ''}`;
  if (host && NON_ANIME_WORKBENCH_GENERAL_HOST_REGEX.test(host)) {
    return ANIME_STRICT_WORKBENCH_KEYWORD_REGEX.test(combined);
  }
  return ANIME_STRICT_WORKBENCH_KEYWORD_REGEX.test(combined);
}

function cleanSeriesTitleWorkbench(rawTitle: string, siteName = ''): string {
  if (!rawTitle || typeof rawTitle !== 'string') return '';
  let cleaned = rawTitle
    .replace(/^\s*\(\d+\+?\)\s*/g, '')
    .replace(/^\s*Watch\s+(?:Online\s+)?/i, '')
    .replace(
      /\s*[-–|]\s*(HiAnime\w*|AniWatch\w*|Crunchyroll|Reanime|Netflix|AnimeKai|Miruro|9anime\w*|Aniwave|Gogoanime|AnimePahe|KickAssAnime|Bilibili|YouTube Music|YouTube|AllAnime).*$/i,
      ''
    )
    .replace(/\s*(?:Episode|Ep\.?)\s*\d+.*$/i, '')
    .replace(/\s+online\s+free.*$/i, '')
    .replace(/\s+English\s+(?:Sub|Dub).*$/i, '');

  if (siteName && siteName.length >= 2) {
    const escapedSite = siteName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    cleaned = cleaned.replace(
      new RegExp(`\\s*[-–|•:]\\s*${escapedSite}(?:\\s*[-–|•:].*)?$`, 'i'),
      ''
    );
  }

  return cleaned
    .replace(/\s*[-–|•]\s*Watch\s+(?:Free|Online).*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeComparableTitleWorkbench(val: string): string {
  return String(val || '')
    .toLowerCase()
    .replace(/^\s*watch\s+/i, '')
    .replace(/[\s\-–—:|·•'"`~!@#$%^&*()_+=\[\]{};,.<>?/\\]+/g, ' ')
    .trim();
}

function cleanEpisodeTitleWorkbench(
  rawEpTitle: string,
  episodeNum = '',
  candidateSeriesTitles: Array<string | undefined> = []
): string {
  if (!rawEpTitle || typeof rawEpTitle !== 'string') return '';
  let cleaned = rawEpTitle.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';

  const epStr = String(episodeNum || '').trim();
  const escapedEp = epStr ? epStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';
  if (escapedEp) {
    cleaned = cleaned
      .replace(
        new RegExp(
          `^(?:S\\d+\\s*[-–:.]?\\s*)?(?:Episode|Ep\\.?|E)\\s*0*${escapedEp}(?:\\s*[-–|:·—]+\\s*|\\s+|$)`,
          'i'
        ),
        ''
      )
      .replace(
        new RegExp(
          `(?:\\s*[-–|:·—]+\\s*|\\s+)(?:S\\d+\\s*[-–:.]?\\s*)?(?:Episode|Ep\\.?|E)\\s*0*${escapedEp}\\s*$`,
          'i'
        ),
        ''
      )
      .trim();
    if (new RegExp(`^0*${escapedEp}$`, 'i').test(cleaned)) return '';
  }
  if (/^(?:Episode|Ep\.?)\s*\d+\s*$/i.test(cleaned)) return '';

  cleaned = cleaned.replace(/^[-–|:·—\s]+|[-–|:·—\s]+$/g, '').trim();
  if (!cleaned) return '';

  const seriesNorms: string[] = [];
  for (const rawCandidate of candidateSeriesTitles) {
    const strCand = String(rawCandidate || '').trim();
    if (!strCand) continue;
    const norm = normalizeComparableTitleWorkbench(strCand);
    if (!norm) continue;
    seriesNorms.push(norm);
    const colonIdx = strCand.search(/\s*(?:\.:|:|\s[-–|]\s)/);
    if (colonIdx > 4) {
      const subNorm = normalizeComparableTitleWorkbench(strCand.slice(0, colonIdx));
      if (subNorm) seriesNorms.push(subNorm);
    }
  }

  const epNorm = normalizeComparableTitleWorkbench(cleaned);
  if (!epNorm) return '';
  const epWords = epNorm.split(/\s+/).filter(Boolean);

  for (const sNorm of seriesNorms) {
    if (epNorm === sNorm) return '';
    if (epNorm.length >= 10 && sNorm.startsWith(epNorm)) return '';
    if (sNorm.length >= 10 && epNorm.startsWith(sNorm) && !epNorm.slice(sNorm.length).trim()) {
      return '';
    }
    if (epWords.length >= 4) {
      const sWordSet = new Set(sNorm.split(/\s+/).filter((w) => w.length >= 2));
      const sigEpWords = epWords.filter((w) => w.length >= 2);
      if (sigEpWords.length >= 3) {
        const matches = sigEpWords.filter((w) => sWordSet.has(w)).length;
        if (matches / sigEpWords.length >= 0.7) return '';
      }
    }
  }

  for (const rawCandidate of candidateSeriesTitles) {
    const cand = cleanSeriesTitleWorkbench(String(rawCandidate || ''));
    const candidatesToStrip = [cand];
    const colonIdx = cand.search(/\s*(?:\.:|:|\s[-–|]\s)/);
    if (colonIdx >= 8) candidatesToStrip.push(cand.slice(0, colonIdx).trim());
    for (const prefixCand of candidatesToStrip) {
      if (prefixCand.length < 4) continue;
      const esc = prefixCand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const stripped = cleaned.replace(new RegExp(`^${esc}\\s*[-–|:·—]+\\s*`, 'i'), '').trim();
      if (stripped !== cleaned) {
        cleaned = stripped;
        break;
      }
    }
  }

  return cleaned;
}

function pickAniListTitleWorkbench(
  titles: AniListTitleBundle | null | undefined,
  preferredLang: AniListTitleLanguage = 'romaji',
  fallbackTitle = ''
): string {
  const cleanFallback = cleanSeriesTitleWorkbench(fallbackTitle || '');
  if (!titles) return cleanFallback;
  const romaji = (titles.romaji || '').trim();
  const english = (titles.english || '').trim();
  const nativeTitle = (titles.native || '').trim();
  if (preferredLang === 'native') return nativeTitle || romaji || english || cleanFallback;
  if (preferredLang === 'english') return english || romaji || nativeTitle || cleanFallback;
  return romaji || english || nativeTitle || cleanFallback;
}

function buildAniListSearchCandidatesWorkbench(rawTitle: string): string[] {
  const base = cleanSeriesTitleWorkbench(rawTitle)
    .replace(/\((?:sub|dub|uncensored)\)/gi, '')
    .replace(/\.\.\.+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!base) return [];
  const candidates = [base];
  const sepIdx = base.search(/\s*(?:\.:|:|\s+[-–—]\s+)/);
  if (sepIdx >= 4) {
    const prefix = base.slice(0, sepIdx).replace(/[.:]+$/, '').trim();
    if (prefix.length >= 4 && prefix.toLowerCase() !== base.toLowerCase()) {
      candidates.push(prefix);
    }
  }
  return Array.from(new Set(candidates));
}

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
  fallbackSite = '',
  fallbackTitle = '',
  defaultFallback = '\u2800',
}: {
  customName?: string;
  fallbackSite?: string;
  fallbackTitle?: string;
  defaultFallback?: string;
}): string {
  const explicit = customName.trim();
  if (explicit) return explicit.slice(0, 128);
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
          className={`font-medium text-[#1F1F1F] dark:text-[#E8EAED] ${
            compact ? 'text-xs' : 'text-xs'
          }`}
        >
          {label}
        </div>
        {description && (
          <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">{description}</div>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-[22px] w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A73E8] dark:focus-visible:ring-[#8AB4F8] ${
          checked ? 'bg-[#1A73E8] dark:bg-[#A8C7FA]' : 'bg-[#DDE3EA] dark:bg-[#3C4043]'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-[18px] w-[18px] rounded-full shadow-sm transition-transform duration-200 ${
            checked
              ? 'translate-x-[18px] bg-white dark:bg-[#062E6F]'
              : 'translate-x-0 bg-white dark:bg-[#E8EAED]'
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
            ? `h-8 px-3 text-[11.5px] font-medium bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border rounded-full inline-flex items-center justify-between gap-1.5 transition-colors hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043] whitespace-nowrap ${
                open
                  ? 'border-[#1A73E8] dark:border-[#8AB4F8] ring-2 ring-[#1A73E8]/15 dark:ring-[#8AB4F8]/20'
                  : 'border-slate-900/15 dark:border-white/15'
              }`
            : `w-full h-[38px] px-3.5 text-sm bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border rounded-xl inline-flex items-center justify-between gap-2 text-left transition-colors hover:bg-[#F8FAFD] dark:hover:bg-[#28292C] ${
                open
                  ? 'border-[#1A73E8] dark:border-[#8AB4F8] ring-2 ring-[#1A73E8]/15 dark:ring-[#8AB4F8]/20'
                  : 'border-slate-900/15 dark:border-white/15'
              }`
        }
      >
        <span className="truncate">{selectedOption?.label ?? ''}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 text-[#5F6368] dark:text-[#9AA0A6] transition-transform duration-150 ${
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
            className="z-[120] max-h-60 overflow-y-auto rounded-2xl border border-slate-900/12 dark:border-white/12 bg-[#F8FAFD]/98 dark:bg-[#28292C]/98 backdrop-blur-[18px] p-1.5 shadow-[0_12px_36px_rgba(15,23,42,0.18)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.52)] space-y-0.5"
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
                  className={`w-full px-3 py-2 rounded-[10px] text-xs font-medium flex items-center justify-between gap-2 text-left transition-colors ${
                    selected
                      ? 'bg-[#1A73E8]/12 dark:bg-[#8AB4F8]/16 text-[#1A73E8] dark:text-[#8AB4F8] font-semibold'
                      : 'text-[#1F1F1F] dark:text-[#E8EAED] hover:bg-slate-900/[0.05] dark:hover:bg-white/[0.08]'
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
  if (h === 'music.youtube.com') return 'YouTube Music';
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

  // Theme & icon state (defaults to system prefers-color-scheme)
  const [theme, setTheme] = useState<ThemeSetting>('system');
  const [iconTheme, setIconTheme] = useState<IconThemeSetting>('auto');
  const [systemPrefersDark, setSystemPrefersDark] = useState(false);

  // Legal consent & update drawer preview state
  const [legalConsentAccepted, setLegalConsentAccepted] = useState(true);
  const [popupConsentChecked, setPopupConsentChecked] = useState(false);
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<'tos' | 'privacy'>('tos');
  const [legalModalCheckbox, setLegalModalCheckbox] = useState(false);
  const [popupShowVersions, setPopupShowVersions] = useState(false);
  const [previewUpdateBadge, setPreviewUpdateBadge] = useState(false);
  const [popupTargetVersion, setPopupTargetVersion] = useState('1.0.7');
  const [popupUpdateFeedback, setPopupUpdateFeedback] = useState('');
  const [changelogModalOpen, setChangelogModalOpen] = useState(false);

  const extensionVersion = useMemo(() => {
    try {
      const mf = files.find((f) => f.path === 'manifest.json');
      if (mf) {
        const parsed = JSON.parse(mf.content);
        if (parsed?.version) return String(parsed.version);
      }
    } catch {
      // Ignore parse error
    }
    return '1.0.7';
  }, [files]);

  const changelogReleases = useMemo<ChangelogRelease[]>(() => {
    try {
      const cf = files.find((f) => f.path === 'changelog.json');
      if (cf) {
        const parsed = JSON.parse(cf.content) as { releases?: ChangelogRelease[] };
        if (Array.isArray(parsed?.releases) && parsed.releases.length > 0) {
          return parsed.releases;
        }
      }
    } catch {
      // Ignore parse error
    }
    return [];
  }, [files]);

  // Auto Presence state
  const [mediaTitle, setMediaTitle] = useState('Re:ZERO -Starting Life in Another World-');
  const [episodeNum, setEpisodeNum] = useState('15');
  const [episodeTitle, setEpisodeTitle] = useState('The Outside of Madness');
  const [autoActivityName, setAutoActivityName] = useState('');
  const [autoActivityPlatform, setAutoActivityPlatform] = useState<ActivityPlatform>('');
  const [autoActivityType, setAutoActivityType] = useState<AutoActivityType>('auto');
  const [mediaCoverUrl, setMediaCoverUrl] = useState('');
  const [fetchingCover, setFetchingCover] = useState(false);
  const [autoFetchCover, setAutoFetchCover] = useState(true);
  const [autoFetchTitle, setAutoFetchTitle] = useState(true);
  const [anilistTitleLanguage, setAnilistTitleLanguage] = useState<AniListTitleLanguage>('romaji');
  const [anilistMeta, setAnilistMeta] = useState<{
    queryKey: string;
    titles: AniListTitleBundle;
    synonyms: string[];
    coverUrl: string;
  } | null>(null);
  const [popupFailedArtUrl, setPopupFailedArtUrl] = useState('');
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
  const [customStateUrl, setCustomStateUrl] = useState('');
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
  const [editingSiteKey, setEditingSiteKey] = useState<string | null>(null);
  const [editingSiteValue, setEditingSiteValue] = useState('');
  const inlineSiteInputRef = useRef<HTMLInputElement | null>(null);
  const [addSiteModalOpen, setAddSiteModalOpen] = useState(false);
  const [modalSiteUrl, setModalSiteUrl] = useState('');
  const [modalSiteTarget, setModalSiteTarget] = useState<'allowlist' | 'blocklist'>('allowlist');
  const [modalHomeRule, setModalHomeRule] = useState<'include' | 'exclude'>('include');
  const [customTitleSelector, setCustomTitleSelector] = useState('');
  const [customEpSelector, setCustomEpSelector] = useState('');
  const [customEpTitleSelector, setCustomEpTitleSelector] = useState('');
  const [customCoverSelector, setCustomCoverSelector] = useState('');
  const [siteRules, setSiteRules] = useState<SiteRuleItem[]>([]);
  const [ruleDomain, setRuleDomain] = useState('');
  const [ruleTitle, setRuleTitle] = useState('');
  const [ruleEpisode, setRuleEpisode] = useState('');
  const [ruleEpTitle, setRuleEpTitle] = useState('');
  const [ruleCover, setRuleCover] = useState('');
  const [editingRuleIndex, setEditingRuleIndex] = useState<number | null>(null);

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
      if (e.key === 'Escape') {
        if (legalModalOpen) setLegalModalOpen(false);
        if (addSiteModalOpen) setAddSiteModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [addSiteModalOpen, legalModalOpen]);

  const openLegalModal = (tab: 'tos' | 'privacy' = 'tos') => {
    setLegalModalTab(tab);
    setLegalModalCheckbox(legalConsentAccepted);
    setLegalModalOpen(true);
  };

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

  const detectedSiteName = useMemo(() => inferSiteNameFromUrl(mediaPageUrl), [mediaPageUrl]);
  const cleanedMediaBaseTitle = useMemo(
    () => cleanSeriesTitleWorkbench(mediaTitle, detectedSiteName),
    [mediaTitle, detectedSiteName]
  );

  const aniListSearchCandidates = useMemo(
    () => buildAniListSearchCandidatesWorkbench(mediaTitle),
    [mediaTitle]
  );
  const aniListQueryKey = aniListSearchCandidates[0]?.toLowerCase() || '';
  const isAnimeMedia = useMemo(
    () => isAnimeLikelyWorkbenchMedia(mediaTitle, episodeTitle, mediaPageUrl),
    [mediaTitle, episodeTitle, mediaPageUrl]
  );

  useEffect(() => {
    const needCover = autoFetchCover && !mediaCoverUrl.trim();
    if (mode !== 'auto' || (!autoFetchTitle && !needCover)) {
      return;
    }
    if (aniListSearchCandidates.length === 0 || !isAnimeMedia) {
      return;
    }

    const queryKey = aniListQueryKey;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setFetchingCover(true);
      try {
        const query = `query ($search: String) { Media(search: $search, type: ANIME, sort: SEARCH_MATCH) { title { romaji english native } synonyms coverImage { extraLarge large } } }`;
        for (const searchTerm of aniListSearchCandidates) {
          const res = await fetch('https://graphql.anilist.co', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              query,
              variables: { search: searchTerm },
            }),
          });
          if (!res.ok) continue;
          const json = await res.json();
          const mediaObj = json?.data?.Media;
          if (!mediaObj) continue;

          const url = mediaObj.coverImage?.extraLarge || mediaObj.coverImage?.large || '';
          const metaPayload = {
            queryKey,
            titles: {
              romaji: mediaObj.title?.romaji || '',
              english: mediaObj.title?.english || '',
              native: mediaObj.title?.native || '',
            },
            synonyms: Array.isArray(mediaObj.synonyms) ? mediaObj.synonyms.slice(0, 8) : [],
            coverUrl: url,
          };
          if (!cancelled) {
            setAnilistMeta(metaPayload);
          }
          return;
        }
        if (!cancelled) {
          setAnilistMeta(null);
        }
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
  }, [aniListSearchCandidates, aniListQueryKey, isAnimeMedia, mediaCoverUrl, autoFetchCover, autoFetchTitle, mode]);

  const activeAniListMeta = useMemo(
    () =>
      isAnimeMedia && aniListQueryKey && anilistMeta && anilistMeta.queryKey === aniListQueryKey
        ? anilistMeta
        : null,
    [isAnimeMedia, aniListQueryKey, anilistMeta]
  );

  const simulatedTabLogoUrl = useMemo(() => {
    try {
      const trimmed = mediaPageUrl.trim();
      if (!/^https?:\/\//i.test(trimmed)) return '';
      const u = new URL(trimmed);
      return `${u.origin}/favicon.ico`;
    } catch {
      return '';
    }
  }, [mediaPageUrl]);

  const effectiveAutoCover =
    mediaCoverUrl.trim() ||
    (autoFetchCover ? activeAniListMeta?.coverUrl || '' : '') ||
    simulatedTabLogoUrl;

  const resolvedAutoDetails = useMemo(() => {
    if (autoFetchTitle && activeAniListMeta) {
      return (
        pickAniListTitleWorkbench(
          activeAniListMeta.titles,
          anilistTitleLanguage,
          cleanedMediaBaseTitle
        ) ||
        cleanedMediaBaseTitle ||
        mediaTitle
      );
    }
    return cleanedMediaBaseTitle || mediaTitle;
  }, [activeAniListMeta, cleanedMediaBaseTitle, autoFetchTitle, anilistTitleLanguage, mediaTitle]);

  const cleanedAutoEpisodeTitle = useMemo(() => {
    const candidates = [
      mediaTitle,
      cleanedMediaBaseTitle,
      resolvedAutoDetails,
      activeAniListMeta?.titles.romaji,
      activeAniListMeta?.titles.english,
      activeAniListMeta?.titles.native,
      ...(activeAniListMeta?.synonyms || []),
    ];
    return cleanEpisodeTitleWorkbench(episodeTitle, episodeNum, candidates);
  }, [activeAniListMeta, cleanedMediaBaseTitle, mediaTitle, resolvedAutoDetails, episodeTitle, episodeNum]);

  const previewData: PresencePreviewData = useMemo(() => {
    if (mode === 'auto') {
      const resolvedHeaderName =
        autoActivityName.trim() || detectedSiteName || '';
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
          largeImageUrl: mediaCoverUrl.trim() || simulatedTabLogoUrl,
          largeImageText: resolvedHeaderName,
          largeImageLinkUrl: linkCoverImage ? safeMediaPageUrl : '',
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
      const titleSuffix = epStr && cleanedAutoEpisodeTitle ? ` - ${cleanedAutoEpisodeTitle}` : cleanedAutoEpisodeTitle;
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
        details: resolvedAutoDetails || 'Media Title',
        detailsUrl: linkMediaTitle ? resolvedAutoWatchUrl : '',
        state: stateText,
        largeImageUrl: effectiveAutoCover,
        largeImageText: resolvedAutoDetails || mediaTitle,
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

    const isCustomNameLocked = activityType === 0 && Boolean(customPlatform);
    return {
      mode: 'custom',
      activityType,
      streamUrl,
      activityName: isCustomNameLocked ? '' : customName.trim(),
      activityPlatform: customPlatform,
      details: customDetails,
      detailsUrl: customDetailsUrl,
      state: customState,
      stateUrl: customStateUrl,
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
    cleanedAutoEpisodeTitle,
    isPaused,
    pausedTimestampMode,
    pausedElapsedSec,
    mediaTitle,
    resolvedAutoDetails,
    effectiveAutoCover,
    mediaCoverUrl,
    simulatedTabLogoUrl,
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
    customStateUrl,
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
    const safeStateUrl =
      previewData.stateUrl && /^https?:\/\//i.test(previewData.stateUrl.trim())
        ? previewData.stateUrl.trim()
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
      fallbackSite: mode === 'auto' ? detectedSiteName : '',
      fallbackTitle: mode === 'auto' ? previewData.details : '',
      defaultFallback: mode === 'auto' ? 'Browser Media' : '\u2800',
    });

    const customDetailsTrimmed = previewData.details.trim();
    const customStateTrimmed = previewData.state.trim();
    const wireDetailsValue = customDetailsTrimmed || (mode === 'custom' ? '\u2800' : '');

    const act: Record<string, unknown> = {
      name: wireActivityName,
      type: previewData.activityType,
      ...(previewData.activityPlatform ? { platform: previewData.activityPlatform } : {}),
      ...(effectiveAppId ? { application_id: effectiveAppId } : {}),
      details: wireDetailsValue || undefined,
      ...(customDetailsTrimmed && safeDetailsUrl ? { details_url: safeDetailsUrl } : {}),
      state: customStateTrimmed || undefined,
      ...(customStateTrimmed && safeStateUrl ? { state_url: safeStateUrl } : {}),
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

    const hasLargeAsset = Boolean(effectiveAppId);
    const hasSmallAsset = Boolean(effectiveAppId && previewData.smallImageUrl);
    if (hasLargeAsset || hasSmallAsset) {
      act.assets = {
        ...(hasLargeAsset
          ? {
              large_image: hasResolvedLarge
                ? 'mp:external/resolved-proxy-hash/https/...'
                : 'mp:external/represence-fallback-logo/https/.../icon128.png',
              ...(previewData.largeImageText.trim()
                ? { large_text: previewData.largeImageText.trim() }
                : {}),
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
    setStreamUrl(preset.data.streamUrl || '');
    setCustomName(
      preset.data.activityType === 0 && preset.data.platform
        ? ''
        : preset.data.activityName || ''
    );
    setCustomPlatform(preset.data.platform || '');
    setCustomDetails(preset.data.details);
    setCustomDetailsUrl(preset.data.detailsUrl || '');
    setCustomState(preset.data.state);
    setCustomStateUrl(preset.data.stateUrl || '');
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

  const isCustomNameLocked = activityType === 0 && Boolean(customPlatform);

  const saveCurrentAsPreset = () => {
    const label = newPresetName.trim();
    if (!label) return;
    const item: PresetItem = {
      id: `preset-${Date.now()}`,
      label,
      data: {
        activityType,
        streamUrl,
        activityName: isCustomNameLocked ? '' : customName,
        platform: customPlatform,
        details: customDetails,
        detailsUrl: customDetailsUrl,
        state: customState,
        stateUrl: customStateUrl,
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

  const handleSwitchSiteRuleList = (
    domain: string,
    fromList: 'allowlist' | 'blocklist'
  ) => {
    if (fromList === 'blocklist') {
      setBlocklistDomains((prev) => prev.filter((d) => d !== domain));
      setAllowlistDomains((prev) => Array.from(new Set([domain, ...prev])));
    } else {
      setAllowlistDomains((prev) => prev.filter((d) => d !== domain));
      setBlocklistDomains((prev) => Array.from(new Set([domain, ...prev])));
      setExcludeHomeDomains((prev) => prev.filter((d) => d !== domain));
    }
    if (editingSiteKey === `${fromList}-${domain}`) {
      setEditingSiteKey(null);
      setEditingSiteValue('');
    }
  };

  const handleStartInlineSiteEdit = (
    domain: string,
    list: 'allowlist' | 'blocklist'
  ) => {
    setEditingSiteKey(`${list}-${domain}`);
    setEditingSiteValue(domain);
    requestAnimationFrame(() => {
      inlineSiteInputRef.current?.focus();
      inlineSiteInputRef.current?.select();
    });
  };

  const handleCommitInlineSiteEdit = (
    oldDomain: string,
    list: 'allowlist' | 'blocklist'
  ) => {
    const nextDomain = formatReadableSitePattern(editingSiteValue);
    if (!nextDomain) {
      inlineSiteInputRef.current?.focus();
      return;
    }
    setEditingSiteKey(null);
    setEditingSiteValue('');
    if (nextDomain === oldDomain) return;

    if (list === 'blocklist') {
      setBlocklistDomains((prev) =>
        Array.from(new Set(prev.map((d) => (d === oldDomain ? nextDomain : d))))
      );
      setAllowlistDomains((prev) => prev.filter((d) => d !== nextDomain));
      setExcludeHomeDomains((prev) => prev.filter((d) => d !== nextDomain));
    } else {
      setAllowlistDomains((prev) =>
        Array.from(new Set(prev.map((d) => (d === oldDomain ? nextDomain : d))))
      );
      setBlocklistDomains((prev) => prev.filter((d) => d !== nextDomain));
      setExcludeHomeDomains((prev) =>
        prev.includes(oldDomain)
          ? Array.from(new Set(prev.map((d) => (d === oldDomain ? nextDomain : d))))
          : prev
      );
    }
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
    'w-full h-[38px] px-3.5 text-sm bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border border-slate-900/15 dark:border-white/15 rounded-xl focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8] focus:ring-2 focus:ring-[#1A73E8]/15 dark:focus:ring-[#8AB4F8]/20 transition-all';

  return (
    <div className="min-h-screen bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] flex flex-col transition-colors">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#F8FAFD]/92 dark:bg-[#242528]/92 backdrop-blur-[18px] border-b border-slate-900/10 dark:border-white/10">
        <div className="max-w-[1160px] mx-auto px-6 h-14 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('studio')}
            aria-label="Home"
            className="flex items-center justify-center shrink-0 p-1.5 rounded-full hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08] transition-colors"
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
                  <stop stopColor={isDark ? '#E8EAED' : '#1F1F1F'} />
                  <stop offset="1" stopColor={isDark ? '#8AB4F8' : '#0B57D0'} />
                </linearGradient>
              </defs>
            </svg>
          </button>

          <nav className="inline-flex items-center gap-1 p-1 rounded-full bg-[#E9EEF6] dark:bg-[#28292C] border border-slate-900/10 dark:border-white/10 overflow-x-auto">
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
                  className={`px-3.5 py-1.5 text-[12.5px] rounded-full transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white dark:bg-[#303134] text-[#1A73E8] dark:text-[#8AB4F8] font-semibold shadow-xs'
                      : 'text-[#5F6368] dark:text-[#9AA0A6] font-medium hover:text-[#1F1F1F] dark:hover:text-[#E8EAED]'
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1F1F1F] dark:text-[#E8EAED] bg-[#F1F3F4] dark:bg-[#3C4043] border border-slate-900/10 dark:border-white/12 rounded-full hover:bg-slate-200/75 dark:hover:bg-[#494D51] transition-colors whitespace-nowrap"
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
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white dark:text-[#062E6F] bg-[#0B57D0] dark:bg-[#A8C7FA] rounded-full hover:bg-[#0947AD] dark:hover:bg-[#BED7FB] transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Extension</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1160px] w-full mx-auto px-6 py-6 space-y-5">
        {!legalConsentAccepted && (
          <div className="bg-rose-500/8 dark:bg-rose-400/12 border border-[#D93025]/25 dark:border-[#F28B82]/30 rounded-[20px] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0 flex-1">
              <div className="text-xs font-semibold text-[#D93025] dark:text-[#F28B82]">
                Agreement Required Before Enabling Represence
              </div>
              <p className="text-[11.5px] text-[#5F6368] dark:text-[#E8EAED]/85">
                Review and accept the Represence Terms of Service and Privacy Policy to enable tab detection, Discord account linking, and Rich Presence updates.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openLegalModal('tos')}
              className="px-4 py-1.5 text-xs font-semibold text-white dark:text-[#062E6F] bg-[#0B57D0] dark:bg-[#A8C7FA] rounded-full hover:bg-[#0947AD] dark:hover:bg-[#BED7FB] transition-colors whitespace-nowrap"
            >
              Review &amp; Accept Terms
            </button>
          </div>
        )}

        {/* Quick Status Bar — Mode switcher visible ONLY on Studio & Settings */}
        <div className="bg-[#E9EEF6] dark:bg-[#28292C] border border-slate-900/10 dark:border-white/10 rounded-[20px] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#1F1F1F] dark:text-[#E8EAED]">
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="inline-flex items-center gap-1.5 hover:text-[#1A73E8] dark:hover:text-[#8AB4F8] font-medium cursor-pointer transition-colors"
            >
              <Check
                className={`w-3.5 h-3.5 ${
                  tokenSaved
                    ? 'text-[#137333] dark:text-[#81C995]'
                    : 'text-[#5F6368] dark:text-[#9AA0A6]'
                }`}
              />
              <span className="underline underline-offset-4 decoration-slate-900/20 dark:decoration-white/20 hover:decoration-[#1A73E8] dark:hover:decoration-[#8AB4F8]">
                1. {tokenSaved ? 'Discord account linked' : 'Link Discord account'}
              </span>
            </button>
            <span className="text-[#5F6368]/50 dark:text-[#9AA0A6]/50" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setActiveTab('studio')}
              className="inline-flex items-center gap-1.5 hover:text-[#1A73E8] dark:hover:text-[#8AB4F8] font-medium cursor-pointer transition-colors"
            >
              <Check className="w-3.5 h-3.5 text-[#137333] dark:text-[#81C995]" />
              <span className="underline underline-offset-4 decoration-slate-900/20 dark:decoration-white/20 hover:decoration-[#1A73E8] dark:hover:decoration-[#8AB4F8]">
                2. Mode: {mode === 'auto' ? 'Auto Presence' : 'Custom Presence'}
              </span>
            </button>
            <span className="text-[#5F6368]/50 dark:text-[#9AA0A6]/50" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 hover:text-[#1A73E8] dark:hover:text-[#8AB4F8] font-medium cursor-pointer transition-colors"
            >
              <span className="underline underline-offset-4 decoration-slate-900/20 dark:decoration-white/20 hover:decoration-[#1A73E8] dark:hover:decoration-[#8AB4F8]">
                3. Install Chrome Extension
              </span>
            </button>
          </div>

          {showTopbarModeSwitcher && (
            <div className="flex items-center gap-1 p-1 bg-white/80 dark:bg-[#202124] border border-slate-900/10 dark:border-white/10 rounded-full">
              <button
                type="button"
                onClick={() => setMode('auto')}
                className={`px-3.5 py-1 text-xs font-semibold rounded-full transition-colors whitespace-nowrap ${
                  mode === 'auto'
                    ? 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F] shadow-xs'
                    : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-[#E8EAED]'
                }`}
              >
                Auto Presence
              </button>
              <button
                type="button"
                onClick={() => setMode('custom')}
                className={`px-3.5 py-1 text-xs font-semibold rounded-full transition-colors whitespace-nowrap ${
                  mode === 'custom'
                    ? 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F] shadow-xs'
                    : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-[#E8EAED]'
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
                    <div className="border border-slate-900/12 dark:border-white/12 rounded-[22px] p-6 bg-white dark:bg-[#303134] shadow-[0_8px_28px_rgba(15,23,42,0.06)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.36)] space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <h1 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1F1F1F] dark:text-[#E8EAED]">
                            Auto Presence
                          </h1>
                          <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
                            Automatically reflects supported media playback and browsing activity on Discord.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setIsBrowsingSim((b) => !b)}
                            disabled={!showBrowsingStatus}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-full border transition-colors whitespace-nowrap ${
                              isBrowsingSim && showBrowsingStatus
                                ? 'bg-[#1A73E8] dark:bg-[#8AB4F8] text-white dark:text-[#062E6F] border-transparent'
                                : 'bg-[#F1F3F4] dark:bg-[#3C4043] text-[#1F1F1F] dark:text-[#E8EAED] border-slate-900/10 dark:border-white/12 hover:bg-slate-200/75 dark:hover:bg-[#494D51]'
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
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white dark:text-[#062E6F] bg-[#0B57D0] dark:bg-[#A8C7FA] rounded-full hover:bg-[#0947AD] dark:hover:bg-[#BED7FB] transition-colors whitespace-nowrap shadow-xs"
                          >
                            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                            <span>{isPaused ? 'Resume' : 'Pause'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                            Activity Name Override
                          </span>
                          <input
                            type="text"
                            value={autoActivityName}
                            onChange={(e) => setAutoActivityName(e.target.value)}
                            placeholder="Auto-detect site name (or leave blank)"
                            className={inputClass}
                          />
                        </label>
                        <div className="space-y-1.5">
                          <span className="block text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                              setAutoActivityPlatform(nextVal as ActivityPlatform);
                            }}
                          />
                        </div>

                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                            Cover Image Override
                          </span>
                          <input
                            type="url"
                            value={mediaCoverUrl}
                            onChange={(e) => setMediaCoverUrl(e.target.value)}
                            placeholder={
                              fetchingCover
                                ? 'Fetching cover art...'
                                : activeAniListMeta?.coverUrl
                                ? 'Auto-fetched cover art'
                                : 'https://...'
                            }
                            className={inputClass}
                          />
                        </label>
                      </div>

                      <div className="space-y-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                            Watch Link
                          </span>
                          <input
                            type="url"
                            value={mediaPageUrl}
                            onChange={(e) => setMediaPageUrl(e.target.value)}
                            className="w-full h-[38px] px-3.5 text-xs font-mono bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border border-slate-900/15 dark:border-white/15 rounded-xl focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8] focus:ring-2 focus:ring-[#1A73E8]/15 dark:focus:ring-[#8AB4F8]/20 transition-all"
                          />
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <span className="block text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                            <span className="block text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                          <span className="block text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                            AniList Title Language (Anime)
                          </span>
                          <CustomSelect
                            ariaLabel="AniList Title Language"
                            value={anilistTitleLanguage}
                            options={[
                              { value: 'romaji', label: 'Romaji' },
                              { value: 'english', label: 'English' },
                              { value: 'native', label: 'Native (Japanese)' },
                            ]}
                            onChange={(nextVal) =>
                              setAnilistTitleLanguage(nextVal as AniListTitleLanguage)
                            }
                          />
                          <span className="block text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                            Automatically switches to an available language if your preferred title is missing.
                          </span>
                        </div>
                      </div>

                      <div className="pt-3.5 border-t border-slate-900/10 dark:border-white/10 space-y-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                              Playback Position
                            </span>
                            <span className="font-mono tabular-nums text-[#5F6368] dark:text-[#9AA0A6]">
                              {formatClock(currentTime)} / {formatClock(duration)}
                            </span>
                          </div>
                          <div className="relative h-5 flex items-center group">
                            <div className="w-full h-1.5 rounded-full bg-[#DDE3EA] dark:bg-[#3C4043] overflow-hidden pointer-events-none">
                              <div
                                className="h-full bg-[#0B57D0] dark:bg-[#A8C7FA] rounded-full"
                                style={{ width: `${playbackProgressPct}%` }}
                              />
                            </div>
                            <div
                              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-[#0B57D0] dark:bg-[#A8C7FA] border-2 border-white dark:border-[#303134] shadow-sm pointer-events-none transition-transform group-hover:scale-110"
                              style={{ left: `clamp(8px, ${playbackProgressPct}%, calc(100% - 8px))` }}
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
                            label="Auto-fetch AniList title"
                            checked={autoFetchTitle}
                            onChange={setAutoFetchTitle}
                            compact
                          />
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

                      <div className="pt-4 border-t border-slate-900/10 dark:border-white/10 space-y-4">
                        <div>
                          <h2 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                            Watch Together Link
                          </h2>
                          <p className="text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
                            Mirrors Settings — controls clickable Watch Together links on your Auto Presence preview and Discord card.
                          </p>
                        </div>

                        <ToggleSwitch
                          label="Enable Watch Together link"
                          checked={watchLinkEnabled}
                          onChange={setWatchLinkEnabled}
                          compact
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <label className="block space-y-1.5">
                            <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                            <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                              Room URL (Optional)
                            </span>
                            <input
                              type="url"
                              value={watchLinkUrl}
                              onChange={(e) => setWatchLinkUrl(e.target.value)}
                              placeholder="Blank = active tab URL"
                              className="w-full h-[38px] px-3.5 text-xs font-mono bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border border-slate-900/15 dark:border-white/15 rounded-xl focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8] focus:ring-2 focus:ring-[#1A73E8]/15 dark:focus:ring-[#8AB4F8]/20 transition-all"
                            />
                          </label>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
                          <ToggleSwitch
                            label="Show Watch button on presence"
                            checked={showWatchButton}
                            onChange={setShowWatchButton}
                            compact
                          />
                          <ToggleSwitch
                            label="Make media title clickable"
                            checked={linkMediaTitle}
                            onChange={setLinkMediaTitle}
                            compact
                          />
                          <ToggleSwitch
                            label="Make cover artwork clickable"
                            checked={linkCoverImage}
                            onChange={setLinkCoverImage}
                            compact
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="border border-slate-900/12 dark:border-white/12 rounded-[22px] p-6 bg-white dark:bg-[#303134] shadow-[0_8px_28px_rgba(15,23,42,0.06)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.36)] space-y-5">
                      <div>
                        <h1 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1F1F1F] dark:text-[#E8EAED]">
                          Custom Presence
                        </h1>
                        <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
                          Configure a custom Discord Rich Presence status or load a saved preset.
                        </p>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                          <span className="block text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                            onChange={(nextVal) => {
                              const nextType = Number(nextVal) as 0 | 1 | 2 | 3 | 5;
                              setActivityType(nextType);
                              if (nextType === 0 && customPlatform) {
                                setCustomName('');
                              }
                            }}
                          />
                        </div>

                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                            Activity Name
                          </span>
                          <input
                            type="text"
                            disabled={isCustomNameLocked}
                            value={isCustomNameLocked ? '' : customName}
                            onChange={(e) => setCustomName(e.target.value)}
                            placeholder={
                              isCustomNameLocked
                                ? `Locked (${
                                    PLATFORM_OPTIONS.find((opt) => opt.value === customPlatform)
                                      ?.label || 'Platform'
                                  })`
                                : 'Optional (leave blank for none)'
                            }
                            className={`${inputClass} disabled:opacity-55 disabled:cursor-not-allowed disabled:bg-[#F1F3F4] dark:disabled:bg-[#28292C]`}
                          />
                        </label>

                        <div className="space-y-1.5 col-span-2 sm:col-span-1">
                          <span className="block text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                              const nextPlat = nextVal as ActivityPlatform;
                              setCustomPlatform(nextPlat);
                              if (activityType === 0 && nextPlat) {
                                setCustomName('');
                              }
                            }}
                          />
                        </div>
                      </div>

                      {activityType === 1 && (
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                            Line 2 (Episode / State)
                          </span>
                          <input
                            type="text"
                            value={customState}
                            onChange={(e) => setCustomState(e.target.value)}
                            className={inputClass}
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                            Line 2 Click URL (Optional)
                          </span>
                          <input
                            type="url"
                            value={customStateUrl}
                            onChange={(e) => setCustomStateUrl(e.target.value)}
                            placeholder="https://..."
                            className={inputClass}
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                            Large Image Tooltip
                          </span>
                          <input
                            type="text"
                            value={largeImageText}
                            onChange={(e) => setLargeImageText(e.target.value)}
                            placeholder="Optional (leave blank for none)"
                            className={inputClass}
                          />
                        </label>
                      </div>

                      <label className="block space-y-1.5">
                        <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                          <span className="block text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                            <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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

                      <div className="pt-4 border-t border-slate-900/10 dark:border-white/10 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                            Saved Presets
                          </span>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={newPresetName}
                              onChange={(e) => setNewPresetName(e.target.value)}
                              placeholder="New preset name..."
                              className="h-8 px-3 text-xs bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border border-slate-900/15 dark:border-white/15 rounded-full focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                            />
                            <button
                              type="button"
                              onClick={saveCurrentAsPreset}
                              className="inline-flex items-center gap-1 h-8 px-3.5 text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] bg-[#F1F3F4] dark:bg-[#3C4043] border border-slate-900/10 dark:border-white/12 rounded-full hover:bg-slate-200/75 dark:hover:bg-[#494D51] whitespace-nowrap"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Save</span>
                            </button>
                          </div>
                        </div>

                        {presets.length === 0 ? (
                          <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                            No saved presets yet.
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            {presets.map((preset) => {
                              const presetLocked =
                                preset.data.activityType === 0 && Boolean(preset.data.platform);
                              const presetNameNorm = presetLocked
                                ? ''
                                : preset.data.activityName.trim();
                              const activeNameNorm = isCustomNameLocked ? '' : customName.trim();
                              const isActive =
                                mode === 'custom' &&
                                preset.data.activityType === activityType &&
                                presetNameNorm === activeNameNorm &&
                                preset.data.platform === customPlatform &&
                                preset.data.details.trim() === customDetails.trim() &&
                                (preset.data.detailsUrl || '').trim() === customDetailsUrl.trim() &&
                                preset.data.state.trim() === customState.trim() &&
                                (preset.data.stateUrl || '').trim() === customStateUrl.trim() &&
                                (preset.data.streamUrl || '').trim() === streamUrl.trim();
                              return (
                                <div
                                  key={preset.id}
                                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl border transition-colors ${
                                    isActive
                                      ? 'bg-[#1A73E8]/8 dark:bg-[#8AB4F8]/14 border-[#1A73E8] dark:border-[#8AB4F8] ring-1 ring-[#1A73E8]/25 dark:ring-[#8AB4F8]/25'
                                      : 'bg-[#E9EEF6]/60 dark:bg-[#28292C] border-slate-900/10 dark:border-white/10'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => applyPreset(preset)}
                                    className="text-left min-w-0 flex-1"
                                  >
                                    <div className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] truncate">
                                      {preset.label}
                                    </div>
                                    <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] truncate">
                                      {presetNameNorm ||
                                        PLATFORM_OPTIONS.find(
                                          (opt) => opt.value === preset.data.platform
                                        )?.label ||
                                        WORKBENCH_TYPE_VERBS[preset.data.activityType] ||
                                        'Custom'}
                                    </div>
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Delete ${preset.label}`}
                                    onClick={() =>
                                      setPresets((prev) => prev.filter((p) => p.id !== preset.id))
                                    }
                                    className="p-1 text-[#5F6368] hover:text-[#D93025] dark:hover:text-[#F28B82] transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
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
                  className="border border-slate-900/12 dark:border-white/12 rounded-[22px] p-5 sm:p-6 bg-[#E9EEF6] dark:bg-[#28292C] flex flex-col items-center gap-4"
                >
                  {/* Preview State Controls (Consent Gate & Version Drawer) */}
                  <div className="w-full flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-900/10 dark:border-white/10">
                    <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                      Interactive replica of <code className="font-mono text-[11px]">popup.html</code> ({extensionVersion})
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewUpdateBadge((prev) => {
                            const next = !prev;
                            setPopupShowVersions(next);
                            if (next) {
                              setPopupTargetVersion('1.0.7');
                              setPopupUpdateFeedback('Update v1.0.7 available');
                            } else {
                              setPopupTargetVersion(extensionVersion);
                              setPopupUpdateFeedback('');
                            }
                            return next;
                          });
                        }}
                        className={`px-3 py-1 text-[11px] font-medium rounded-full border transition-colors ${
                          previewUpdateBadge
                            ? 'bg-[#1A73E8]/12 dark:bg-[#8AB4F8]/16 border-[#1A73E8]/35 dark:border-[#8AB4F8]/35 text-[#1A73E8] dark:text-[#8AB4F8]'
                            : 'bg-white dark:bg-[#303134] border-slate-900/10 dark:border-white/12 text-[#1F1F1F] dark:text-[#E8EAED] hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043]'
                        }`}
                      >
                        {previewUpdateBadge ? 'Hide Update Badge' : 'Preview Update Badge'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLegalConsentAccepted((prev) => !prev);
                          setPopupConsentChecked(false);
                        }}
                        className={`px-3 py-1 text-[11px] font-medium rounded-full border transition-colors ${
                          !legalConsentAccepted
                            ? 'bg-rose-500/10 border-[#D93025]/35 dark:border-[#F28B82]/35 text-[#D93025] dark:text-[#F28B82]'
                            : 'bg-white dark:bg-[#303134] border-slate-900/10 dark:border-white/12 text-[#1F1F1F] dark:text-[#E8EAED] hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043]'
                        }`}
                      >
                        {legalConsentAccepted ? 'Preview Consent Gate' : 'Restore Accepted State'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openLegalModal('tos')}
                        className="px-3 py-1 text-[11px] font-medium rounded-full border border-slate-900/10 dark:border-white/12 bg-white dark:bg-[#303134] text-[#1A73E8] dark:text-[#8AB4F8] hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043] transition-colors"
                      >
                        TOS &amp; Privacy
                      </button>
                    </div>
                  </div>

                  {/* Chrome Extension Toolbar Icon + Badge Preview */}
                  <div className="w-full max-w-[380px] flex items-center justify-between gap-3 px-4 py-2.5 bg-white dark:bg-[#303134] border border-slate-900/12 dark:border-white/12 rounded-[18px] shadow-xs">
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                        Chrome Extension Bar
                      </div>
                      <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] truncate">
                        {previewUpdateBadge
                          ? 'Update v1.0.7 available — UPD notification badge active'
                          : rpcEnabled && !manuallyDisconnected
                          ? 'Connected — ON status badge active'
                          : 'Disconnected — no badge'}
                      </div>
                    </div>
                    <div
                      title={
                        previewUpdateBadge
                          ? 'Represence — Update v1.0.7 available'
                          : rpcEnabled && !manuallyDisconnected
                          ? 'Represence — Connected'
                          : 'Represence'
                      }
                      className={`relative w-8 h-8 rounded-xl flex items-center justify-center border shrink-0 transition-colors ${
                        iconTheme === 'badge'
                          ? isDark
                            ? 'bg-[#E8EAED] border-[#E8EAED]'
                            : 'bg-[#1F1F1F] border-[#1F1F1F]'
                          : iconTheme === 'light'
                          ? 'bg-[#202124] border-white/15'
                          : iconTheme === 'dark'
                          ? 'bg-white border-slate-900/15'
                          : isDark
                          ? 'bg-[#202124] border-white/15'
                          : 'bg-white border-slate-900/15'
                      }`}
                    >
                      <svg width="16" height="18" viewBox="0 0 267 308" fill="none" aria-hidden="true">
                        <path
                          d="M225.811 0H246.339V20.5282H225.811V0ZM82.113 41.0565H41.0565V20.5282H20.5282V0H61.5847V20.5282H82.113V41.0565ZM164.226 123.169H184.754V143.698H164.226V184.754H123.169V41.0565H143.698V20.5282H164.226V0H205.282V20.5282H225.811V41.0565H164.226V123.169ZM82.113 0H102.641V20.5282H82.113V0ZM102.641 20.5282H123.169V41.0565H102.641V20.5282ZM0 20.5282H20.5282V41.0565H0V20.5282ZM41.0565 123.169H82.113V102.641H41.0565V82.113H82.113V41.0565H102.641V184.754H82.113V143.698H41.0565V123.169ZM184.754 82.113H246.339V102.641H266.867V205.282H246.339V246.339H225.811V102.641H205.282V123.169H184.754V82.113ZM184.754 184.754H205.282V205.282H184.754V184.754ZM61.5847 205.282H184.754V225.811H164.226V246.339H123.169V225.811H61.5847V205.282ZM41.0565 225.811H61.5847V246.339H41.0565V225.811ZM205.282 246.339H225.811V266.867H205.282V246.339ZM184.754 266.867H205.282V287.395H184.754V266.867ZM143.698 266.867H164.226V287.395H143.698V266.867ZM164.226 287.395H184.754V307.924H164.226V287.395Z"
                          fill={
                            iconTheme === 'badge'
                              ? isDark
                                ? '#202124'
                                : '#FFFFFF'
                              : iconTheme === 'light'
                              ? '#E8EAED'
                              : iconTheme === 'dark'
                              ? '#1F1F1F'
                              : isDark
                              ? '#E8EAED'
                              : '#1F1F1F'
                          }
                        />
                      </svg>
                      {(previewUpdateBadge || (rpcEnabled && !manuallyDisconnected)) && (
                        <span
                          className={`absolute -bottom-1 -right-1 px-1 min-w-[20px] h-[14px] rounded-full text-[8.5px] font-bold leading-[14px] text-center text-white shadow-xs ${
                            previewUpdateBadge ? 'bg-[#1A73E8]' : 'bg-[#137333]'
                          }`}
                        >
                          {previewUpdateBadge ? 'UPD' : 'ON'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 380px Replica of Chrome Extension Popup */}
                  <div className="w-full max-w-[380px] bg-white dark:bg-[#202124] border border-slate-900/12 dark:border-white/12 rounded-[24px] p-4 space-y-3.5 shadow-[0_10px_36px_rgba(15,23,42,0.14)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.52)]">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-900/10 dark:border-white/10 gap-2">
                      <svg width="20" height="23" viewBox="0 0 267 308" fill="none" aria-hidden="true" className="shrink-0">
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
                            <stop stopColor={isDark ? '#E8EAED' : '#1F1F1F'} />
                            <stop offset="1" stopColor={isDark ? '#8AB4F8' : '#0B57D0'} />
                          </linearGradient>
                        </defs>
                      </svg>
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`text-[11.5px] font-medium truncate max-w-[125px] ${
                            !legalConsentAccepted
                              ? 'text-[#5F6368] dark:text-[#9AA0A6]'
                              : rpcEnabled && !manuallyDisconnected
                              ? 'text-[#137333] dark:text-[#81C995]'
                              : 'text-[#5F6368] dark:text-[#9AA0A6]'
                          }`}
                        >
                          {!legalConsentAccepted
                            ? 'Consent pending'
                            : rpcEnabled && !manuallyDisconnected
                            ? mode === 'auto'
                              ? isBrowsingSim && showBrowsingStatus
                                ? 'Browsing catalog'
                                : `${previewData.activityType === 2 ? 'Listening' : 'Watching'}: ${resolvedAutoDetails || mediaTitle}`
                              : 'Connected'
                            : 'Disconnected'}
                        </span>
                        <button
                          type="button"
                          onClick={cycleTheme}
                          className="h-[30px] px-2.5 rounded-full border border-slate-900/10 dark:border-white/12 bg-[#F1F3F4] dark:bg-[#3C4043] text-[#1F1F1F] dark:text-[#E8EAED] text-[11.5px] font-medium hover:bg-slate-200/75 dark:hover:bg-[#494D51] capitalize shrink-0"
                        >
                          {theme}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('settings')}
                          className="h-[30px] px-3 rounded-full border border-slate-900/10 dark:border-white/12 bg-white dark:bg-[#303134] text-[#1F1F1F] dark:text-[#E8EAED] text-[12px] font-medium hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043] shrink-0"
                        >
                          Settings
                        </button>
                      </div>
                    </div>

                    {!legalConsentAccepted && (
                      <div className="p-3 rounded-2xl border border-[#D93025]/25 dark:border-[#F28B82]/30 bg-rose-500/8 dark:bg-rose-400/12 space-y-2">
                        <div className="text-[12.5px] font-semibold text-[#D93025] dark:text-[#F28B82]">
                          Accept Terms &amp; Privacy to Enable
                        </div>
                        <p className="text-[11.5px] leading-snug text-[#5F6368] dark:text-[#E8EAED]/85">
                          Represence runs locally with zero telemetry. Review and agree to the Terms of Service and Privacy Policy before scanning tabs or connecting Discord.
                        </p>
                        <label className="flex items-center gap-2 text-[11.5px] font-medium text-[#1F1F1F] dark:text-[#E8EAED] cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={popupConsentChecked}
                            onChange={(e) => setPopupConsentChecked(e.target.checked)}
                            className="sr-only"
                          />
                          <span
                            aria-hidden="true"
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              popupConsentChecked
                                ? 'bg-[#0B57D0] dark:bg-[#A8C7FA] border-[#0B57D0] dark:border-[#A8C7FA] text-white dark:text-[#062E6F]'
                                : 'bg-white dark:bg-[#202124] border-slate-900/20 dark:border-white/25'
                            }`}
                          >
                            {popupConsentChecked && <Check className="w-3 h-3 stroke-[2.5]" />}
                          </span>
                          <span>I agree to the Terms of Service and Privacy Policy.</span>
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => openLegalModal('tos')}
                            className="h-8 px-2.5 rounded-full border border-slate-900/12 dark:border-white/12 bg-white dark:bg-[#303134] text-[12px] font-medium text-[#1F1F1F] dark:text-[#E8EAED] hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043]"
                          >
                            Read TOS &amp; Privacy
                          </button>
                          <button
                            type="button"
                            disabled={!popupConsentChecked}
                            onClick={() => {
                              setLegalConsentAccepted(true);
                              setPopupConsentChecked(false);
                            }}
                            className="h-8 px-2.5 rounded-full bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F] text-[12px] font-semibold hover:bg-[#0947AD] dark:hover:bg-[#BED7FB] disabled:opacity-45 disabled:cursor-not-allowed"
                          >
                            Agree &amp; Enable
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-1 p-1 bg-[#E9EEF6] dark:bg-[#28292C] border border-slate-900/10 dark:border-white/10 rounded-full">
                      <button
                        type="button"
                        onClick={() => setMode('auto')}
                        className={`py-1.5 text-[12.5px] rounded-full transition-colors ${
                          mode === 'auto'
                            ? 'bg-white dark:bg-[#303134] text-[#1A73E8] dark:text-[#8AB4F8] font-semibold shadow-xs'
                            : 'text-[#5F6368] dark:text-[#9AA0A6] font-medium hover:text-[#1F1F1F] dark:hover:text-[#E8EAED]'
                        }`}
                      >
                        Auto Presence
                      </button>
                      <button
                        type="button"
                        onClick={() => setMode('custom')}
                        className={`py-1.5 text-[12.5px] rounded-full transition-colors ${
                          mode === 'custom'
                            ? 'bg-white dark:bg-[#303134] text-[#1A73E8] dark:text-[#8AB4F8] font-semibold shadow-xs'
                            : 'text-[#5F6368] dark:text-[#9AA0A6] font-medium hover:text-[#1F1F1F] dark:hover:text-[#E8EAED]'
                        }`}
                      >
                        Custom Presence
                      </button>
                    </div>

                    <div className="p-3 bg-[#E9EEF6]/75 dark:bg-[#28292C] border border-slate-900/10 dark:border-white/10 rounded-2xl space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                        <div className="flex items-center gap-1.5 min-w-0 flex-1">
                          <span className="font-semibold text-[#1F1F1F] dark:text-[#E8EAED] truncate">
                            {(() => {
                              const verb = previewData.isBrowsing
                                ? 'Playing'
                                : WORKBENCH_TYPE_VERBS[previewData.activityType] || 'Watching';
                              return previewData.activityName
                                ? `${verb} ${previewData.activityName}`
                                : verb;
                            })()}
                          </span>
                          {previewData.activityPlatform && (
                            <svg
                              width="12"
                              height="12"
                              viewBox="0 0 24 24"
                              fill="currentColor"
                              aria-label={previewData.activityPlatform.toUpperCase()}
                              className="shrink-0 text-[#5F6368] dark:text-[#9AA0A6]"
                            >
                              <path
                                d={
                                  previewData.activityPlatform === 'xbox'
                                    ? WORKBENCH_XBOX_LOGO_PATH
                                    : WORKBENCH_PS_LOGO_PATH
                                }
                              />
                            </svg>
                          )}
                        </div>
                        <span className="font-mono tabular-nums shrink-0">
                          {mode === 'custom'
                            ? timestampMode === 'elapsed'
                              ? `${formatClock(customElapsedSec)} elapsed`
                              : timestampMode === 'countdown'
                              ? `${countdownMinutes}m left`
                              : 'No timer'
                            : isBrowsingSim && showBrowsingStatus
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

                      <div className="flex items-center gap-3">
                        <div className="w-14 h-14 rounded-xl shrink-0 bg-white dark:bg-[#202124] border border-slate-900/10 dark:border-white/10 flex items-center justify-center overflow-hidden">
                          {previewData.largeImageUrl &&
                          /^https?:\/\//i.test(previewData.largeImageUrl.trim()) &&
                          popupFailedArtUrl !== previewData.largeImageUrl.trim() ? (
                            <img
                              src={previewData.largeImageUrl.trim()}
                              alt={previewData.largeImageText || 'Cover artwork'}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setPopupFailedArtUrl(previewData.largeImageUrl.trim())
                              }
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <svg width="24" height="28" viewBox="0 0 267 308" fill="none" aria-hidden="true">
                              <path
                                d="M225.811 0H246.339V20.5282H225.811V0ZM82.113 41.0565H41.0565V20.5282H20.5282V0H61.5847V20.5282H82.113V41.0565ZM164.226 123.169H184.754V143.698H164.226V184.754H123.169V41.0565H143.698V20.5282H164.226V0H205.282V20.5282H225.811V41.0565H164.226V123.169ZM82.113 0H102.641V20.5282H82.113V0ZM102.641 20.5282H123.169V41.0565H102.641V20.5282ZM0 20.5282H20.5282V41.0565H0V20.5282ZM41.0565 123.169H82.113V102.641H41.0565V82.113H82.113V41.0565H102.641V184.754H82.113V143.698H41.0565V123.169ZM184.754 82.113H246.339V102.641H266.867V205.282H246.339V246.339H225.811V102.641H205.282V123.169H184.754V82.113ZM184.754 184.754H205.282V205.282H184.754V184.754ZM61.5847 205.282H184.754V225.811H164.226V246.339H123.169V225.811H61.5847V205.282ZM41.0565 225.811H61.5847V246.339H41.0565V225.811ZM205.282 246.339H225.811V266.867H205.282V246.339ZM184.754 266.867H205.282V287.395H184.754V266.867ZM143.698 266.867H164.226V287.395H143.698V266.867ZM164.226 287.395H184.754V307.924H164.226V287.395Z"
                                fill={isDark ? '#E8EAED' : '#1F1F1F'}
                              />
                            </svg>
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          {previewData.details.trim() ? (
                            <div className="text-[13.5px] font-semibold text-[#1F1F1F] dark:text-[#E8EAED] truncate">
                              {previewData.detailsUrl &&
                              /^https?:\/\//i.test(previewData.detailsUrl.trim()) ? (
                                <a
                                  href={previewData.detailsUrl.trim()}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={previewData.detailsUrl.trim()}
                                  className="hover:underline"
                                >
                                  {previewData.details}
                                </a>
                              ) : (
                                previewData.details
                              )}
                            </div>
                          ) : mode === 'custom' && previewData.state.trim() ? (
                            <div className="text-[13.5px] font-semibold select-none" aria-hidden="true">
                              {'\u00A0'}
                            </div>
                          ) : null}
                          {previewData.state && (
                            <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6] truncate">
                              {previewData.stateUrl &&
                              /^https?:\/\//i.test(previewData.stateUrl.trim()) ? (
                                <a
                                  href={previewData.stateUrl.trim()}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={previewData.stateUrl.trim()}
                                  className="hover:underline"
                                >
                                  {previewData.state}
                                </a>
                              ) : (
                                previewData.state
                              )}
                            </div>
                          )}
                          {mode === 'auto' &&
                            !previewData.isBrowsing &&
                            previewData.showProgressBar &&
                            previewData.durationSeconds > 0 && (
                              <div className="pt-1">
                                <div className="w-full h-1 bg-[#DDE3EA] dark:bg-[#3C4043] rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-[#1A73E8] dark:bg-[#8AB4F8] transition-all duration-300"
                                    style={{
                                      width: `${Math.min(
                                        100,
                                        Math.max(
                                          0,
                                          (previewData.elapsedSeconds / previewData.durationSeconds) *
                                            100
                                        )
                                      )}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            )}
                        </div>
                      </div>

                      {(previewData.button1Label || previewData.button2Label) && (
                        <div className="flex gap-1.5">
                          {previewData.button1Label && (
                            <div className="flex-1 text-center text-[11.5px] font-medium py-1.5 px-2 bg-white dark:bg-[#303134] border border-slate-900/10 dark:border-white/10 rounded-full text-[#1F1F1F] dark:text-[#E8EAED] truncate">
                              {previewData.button1Label}
                            </div>
                          )}
                          {previewData.button2Label && (
                            <div className="flex-1 text-center text-[11.5px] font-medium py-1.5 px-2 bg-white dark:bg-[#303134] border border-slate-900/10 dark:border-white/10 rounded-full text-[#1F1F1F] dark:text-[#E8EAED] truncate">
                              {previewData.button2Label}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {mode === 'custom' && (
                      <div className="space-y-2">
                        <div className="space-y-1">
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                            Quick Preset
                          </span>
                          <CustomSelect
                            ariaLabel="Quick Preset"
                            value={
                              presets.find(
                                (p) =>
                                  p.data.activityType === activityType &&
                                  p.data.activityName.trim() === customName.trim() &&
                                  p.data.platform === customPlatform &&
                                  p.data.details.trim() === customDetails.trim() &&
                                  p.data.state.trim() === customState.trim() &&
                                  (p.data.streamUrl || '').trim() === streamUrl.trim()
                              )?.id || ''
                            }
                            options={[
                              {
                                value: '',
                                label:
                                  presets.length === 0
                                    ? 'No saved presets yet...'
                                    : 'Select a saved preset...',
                              },
                              ...presets.map((p) => ({ value: p.id, label: p.label })),
                            ]}
                            onChange={(id) => {
                              const found = presets.find((p) => p.id === id);
                              if (found) applyPreset(found);
                            }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('studio')}
                          className="w-full h-[36px] text-[12.5px] font-medium bg-[#F1F3F4] dark:bg-[#3C4043] border border-slate-900/10 dark:border-white/12 rounded-full text-[#1F1F1F] dark:text-[#E8EAED] hover:bg-slate-200/75 dark:hover:bg-[#494D51]"
                        >
                          Edit Custom Presence
                        </button>
                      </div>
                    )}

                    <div className="space-y-2">
                      <button
                        type="button"
                        disabled={!legalConsentAccepted}
                        onClick={() => {
                          setTokenSaved(true);
                          setManuallyDisconnected(false);
                          setRpcEnabled(true);
                        }}
                        className="w-full h-[36px] text-[12.5px] font-semibold text-white dark:text-[#062E6F] bg-[#0B57D0] dark:bg-[#A8C7FA] rounded-full hover:bg-[#0947AD] dark:hover:bg-[#BED7FB] transition-colors disabled:opacity-45 disabled:cursor-not-allowed shadow-xs"
                      >
                        {tokenSaved ? 'Re-sync Discord Account' : 'Link Discord Account'}
                      </button>
                      <div className="flex items-center justify-between text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                        <span className="truncate">
                          {tokenSaved
                            ? 'Encrypted token saved locally.'
                            : 'Opens Discord Web to link your account securely.'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowManualToken((s) => !s)}
                          className="font-medium text-[#1A73E8] dark:text-[#8AB4F8] shrink-0 ml-2 hover:underline"
                        >
                          {showManualToken ? 'Hide' : 'Manual'}
                        </button>
                      </div>

                      {showManualToken && (
                        <div className="space-y-2 pt-2 border-t border-slate-900/10 dark:border-white/10">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                              Manual Token (Write-Only)
                            </span>
                            <span
                              className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-full border ${
                                tokenSaved
                                  ? 'bg-emerald-500/12 text-[#137333] dark:text-[#81C995] border-[#137333]/25 dark:border-[#81C995]/30'
                                  : 'bg-[#F1F3F4] dark:bg-[#3C4043] text-[#5F6368] dark:text-[#9AA0A6] border-slate-900/10 dark:border-white/10'
                              }`}
                            >
                              {tokenSaved ? 'Token saved (encrypted)' : 'No token saved'}
                            </span>
                          </div>
                          <div className="flex gap-1.5">
                            <input
                              type="password"
                              autoComplete="new-password"
                              value={tokenInput}
                              onChange={(e) => setTokenInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && legalConsentAccepted) {
                                  e.preventDefault();
                                  saveWriteOnlyToken();
                                }
                              }}
                              placeholder="Enter token to save"
                              className="flex-1 h-[36px] px-3 text-xs font-mono bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border border-slate-900/15 dark:border-white/15 rounded-xl"
                            />
                            <button
                              type="button"
                              disabled={!legalConsentAccepted}
                              onClick={saveWriteOnlyToken}
                              className="px-3.5 h-[36px] text-xs font-semibold text-white dark:text-[#062E6F] bg-[#0B57D0] dark:bg-[#A8C7FA] rounded-full disabled:opacity-45 disabled:cursor-not-allowed"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={clearSavedToken}
                              className="px-3 h-[36px] text-xs font-medium bg-[#F1F3F4] dark:bg-[#3C4043] text-[#1F1F1F] dark:text-[#E8EAED] border border-slate-900/10 dark:border-white/12 rounded-full"
                            >
                              Clear
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div
                      className={`pt-2.5 border-t border-slate-900/10 dark:border-white/10 space-y-2.5 ${
                        !legalConsentAccepted ? 'opacity-50 pointer-events-none' : ''
                      }`}
                    >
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
                        label="Show playback progress"
                        checked={showProgressBar}
                        onChange={setShowProgressBar}
                        compact
                      />
                      <ToggleSwitch
                        label="Hide activity when paused"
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

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-900/10 dark:border-white/10">
                      <button
                        type="button"
                        disabled={!legalConsentAccepted}
                        onClick={() => {
                          setManuallyDisconnected(false);
                          setRpcEnabled(true);
                        }}
                        className="h-[36px] text-[12.5px] font-medium bg-[#F1F3F4] dark:bg-[#3C4043] border border-slate-900/10 dark:border-white/12 rounded-full text-[#1F1F1F] dark:text-[#E8EAED] hover:bg-slate-200/75 dark:hover:bg-[#494D51] disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        Connect
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setManuallyDisconnected(true);
                          setRpcEnabled(false);
                        }}
                        className="h-[36px] text-[12.5px] font-medium bg-white dark:bg-[#303134] border border-[#D93025]/30 dark:border-[#F28B82]/35 rounded-full text-[#D93025] dark:text-[#F28B82] hover:bg-rose-500/10"
                      >
                        Disconnect / Clear
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5 text-[11.5px]">
                      <span className="font-mono text-[#5F6368] dark:text-[#9AA0A6]">
                        v{extensionVersion}
                      </span>
                      <div className="inline-flex items-center gap-1.5 text-[#1A73E8] dark:text-[#8AB4F8] font-medium">
                        <a
                          href="https://buymeacoffee.com/theoreticallybrychen"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:underline"
                        >
                          Support
                        </a>
                        <span className="text-[#5F6368]/50 dark:text-[#9AA0A6]/50" aria-hidden="true">
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={() => openLegalModal('tos')}
                          className="hover:underline"
                        >
                          TOS &amp; Privacy
                        </button>
                        <span className="text-[#5F6368]/50 dark:text-[#9AA0A6]/50" aria-hidden="true">
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={() => setPopupShowVersions((s) => !s)}
                          className={
                            previewUpdateBadge
                              ? 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1A73E8]/12 dark:bg-[#8AB4F8]/16 text-[#1A73E8] dark:text-[#8AB4F8] font-semibold'
                              : 'hover:underline'
                          }
                        >
                          {previewUpdateBadge && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#1A73E8] dark:bg-[#8AB4F8]" />
                          )}
                          <span>{previewUpdateBadge ? 'Update v1.0.7' : 'Versions & Updates'}</span>
                        </button>
                      </div>
                    </div>

                    {popupShowVersions && (
                      <div className="p-3 bg-[#E9EEF6] dark:bg-[#28292C] border border-slate-900/12 dark:border-white/12 rounded-2xl space-y-2 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                              {popupUpdateFeedback || `Extension Versions (v${extensionVersion})`}
                            </div>
                            <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                              Choose a version to install while keeping saved settings.
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPopupShowVersions(false)}
                            className="text-[11.5px] font-medium text-[#1A73E8] dark:text-[#8AB4F8] hover:underline shrink-0"
                          >
                            Hide
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 min-w-0">
                            <CustomSelect
                              ariaLabel="Target version"
                              value={popupTargetVersion}
                              options={[
                                ...(previewUpdateBadge
                                  ? [
                                      { value: '1.0.7', label: 'v1.0.7 (Latest · Update)' },
                                      { value: '1.0.6', label: 'v1.0.6 (Installed)' },
                                    ]
                                  : [
                                      {
                                        value: extensionVersion,
                                        label: `v${extensionVersion} (Latest · Installed)`,
                                      },
                                    ]),
                                { value: '1.0.0', label: 'v1.0.0 (Downgrade)' },
                              ]}
                              onChange={setPopupTargetVersion}
                              compact
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPopupUpdateFeedback(
                                popupTargetVersion === extensionVersion
                                  ? `Up to date (v${extensionVersion})`
                                  : `Prepared v${popupTargetVersion} bundle`
                              )
                            }
                            className="h-8 px-3 text-[11.5px] font-semibold text-white dark:text-[#062E6F] bg-[#0B57D0] dark:bg-[#A8C7FA] rounded-full hover:bg-[#0947AD] dark:hover:bg-[#BED7FB] whitespace-nowrap shrink-0"
                          >
                            Update Now
                          </button>
                        </div>
                      </div>
                    )}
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
                  <div className="border border-slate-900/12 dark:border-white/12 rounded-[22px] p-6 bg-white dark:bg-[#303134] shadow-[0_8px_28px_rgba(15,23,42,0.06)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.36)] space-y-5">
                    <div className="space-y-4">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h1 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1F1F1F] dark:text-[#E8EAED]">
                              Site Access &amp; Filtering
                            </h1>
                            <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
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
                            className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-full border transition-colors shrink-0 ${
                              detectAllSites
                                ? 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F] border-transparent shadow-xs'
                                : 'bg-[#F1F3F4] dark:bg-[#3C4043] text-[#1F1F1F] dark:text-[#E8EAED] border-slate-900/10 dark:border-white/12 hover:bg-slate-200/75 dark:hover:bg-[#494D51]'
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                detectAllSites
                                  ? 'bg-[#81C995] dark:bg-[#137333]'
                                  : 'bg-[#5F6368] dark:bg-[#9AA0A6]'
                              }`}
                            />
                            <span>{detectAllSites ? 'All Sites: ON' : 'All Sites: OFF'}</span>
                          </button>
                        </div>

                        {/* List Filter Pills Only: All Sites | Whitelist | Blocklist */}
                        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#E9EEF6] dark:bg-[#28292C] border border-slate-900/10 dark:border-white/10">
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
                              className={`px-3.5 py-1 text-xs font-semibold rounded-full transition-colors ${
                                siteFilter === sf
                                  ? 'bg-white dark:bg-[#303134] text-[#1A73E8] dark:text-[#8AB4F8] shadow-xs'
                                  : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-[#E8EAED]'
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
                          <Search className="w-3.5 h-3.5 text-[#5F6368] dark:text-[#9AA0A6] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="search"
                            value={domainSearch}
                            onChange={(e) => setDomainSearch(e.target.value)}
                            placeholder="Search configured sites..."
                            className="w-full h-[38px] pl-9 pr-3.5 text-xs bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border border-slate-900/15 dark:border-white/15 rounded-full focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8] focus:ring-2 focus:ring-[#1A73E8]/15 dark:focus:ring-[#8AB4F8]/20"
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
                          className="inline-flex items-center gap-1.5 px-4 h-[38px] text-xs font-semibold text-white dark:text-[#062E6F] bg-[#0B57D0] dark:bg-[#A8C7FA] rounded-full hover:bg-[#0947AD] dark:hover:bg-[#BED7FB] whitespace-nowrap shadow-xs"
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
                        <div className="p-4 text-center text-xs text-[#5F6368] dark:text-[#9AA0A6] bg-[#E9EEF6]/60 dark:bg-[#28292C] border border-dashed border-slate-900/15 dark:border-white/15 rounded-2xl">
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
                            const rowKey = `${list}-${domain}`;
                            const isEditing = editingSiteKey === rowKey;
                            return (
                              <div
                                key={rowKey}
                                className="group flex items-center justify-between gap-3 px-3.5 py-2.5 bg-[#E9EEF6]/65 dark:bg-[#28292C] hover:bg-[#E9EEF6] dark:hover:bg-[#35373B] border border-slate-900/10 dark:border-white/10 rounded-2xl transition-colors"
                              >
                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                  {isEditing ? (
                                    <input
                                      ref={inlineSiteInputRef}
                                      type="text"
                                      value={editingSiteValue}
                                      onChange={(e) => setEditingSiteValue(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          handleCommitInlineSiteEdit(domain, list);
                                        } else if (e.key === 'Escape') {
                                          e.preventDefault();
                                          setEditingSiteKey(null);
                                          setEditingSiteValue('');
                                        }
                                      }}
                                      aria-label={`Edit address ${domain}`}
                                      className="flex-1 min-w-[120px] h-[30px] px-2.5 text-xs font-mono font-semibold bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border border-[#1A73E8] dark:border-[#8AB4F8] rounded-[10px] focus:outline-none ring-2 ring-[#1A73E8]/20 dark:ring-[#8AB4F8]/25"
                                    />
                                  ) : (
                                    <span className="text-xs font-mono font-semibold text-[#1F1F1F] dark:text-[#E8EAED] truncate">
                                      {domain}
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleSwitchSiteRuleList(domain, list)}
                                    title={
                                      list === 'blocklist'
                                        ? `Switch ${domain} to Whitelist`
                                        : `Switch ${domain} to Blocklist`
                                    }
                                    aria-label={
                                      list === 'blocklist'
                                        ? `Blocklist — click to switch ${domain} to Whitelist`
                                        : `Whitelist — click to switch ${domain} to Blocklist`
                                    }
                                    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border whitespace-nowrap shrink-0 cursor-pointer transition-all hover:brightness-95 active:scale-[0.97] ${
                                      list === 'blocklist'
                                        ? filterBlocklist
                                          ? 'bg-rose-500/10 text-[#D93025] dark:text-[#F28B82] border-[#D93025]/25 dark:border-[#F28B82]/30'
                                          : 'bg-[#F1F3F4] dark:bg-[#3C4043] text-[#5F6368] dark:text-[#9AA0A6] border-slate-900/10 dark:border-white/10'
                                        : !detectAllSites
                                        ? 'bg-emerald-500/12 text-[#137333] dark:text-[#81C995] border-[#137333]/25 dark:border-[#81C995]/30'
                                        : 'bg-[#F1F3F4] dark:bg-[#3C4043] text-[#5F6368] dark:text-[#E8EAED] border-slate-900/10 dark:border-white/10'
                                    }`}
                                  >
                                    {list === 'blocklist' ? (
                                      <Ban className="w-3 h-3 shrink-0" />
                                    ) : (
                                      <svg
                                        width="11"
                                        height="12"
                                        viewBox="0 0 267 308"
                                        fill="currentColor"
                                        aria-hidden="true"
                                        className="w-[11px] h-3 shrink-0"
                                      >
                                        <path d={WORKBENCH_LOGO_PATH} />
                                      </svg>
                                    )}
                                    <span>
                                      {list === 'blocklist'
                                        ? filterBlocklist
                                          ? 'Blocklist'
                                          : 'Blocklist (Inactive)'
                                        : 'Whitelist'}
                                    </span>
                                  </button>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {isEditing ? (
                                    <>
                                      <button
                                        type="button"
                                        aria-label={`Save ${domain}`}
                                        title="Save address"
                                        onClick={() => handleCommitInlineSiteEdit(domain, list)}
                                        className="p-1.5 rounded-full text-[#137333] dark:text-[#81C995] bg-emerald-500/12 hover:bg-emerald-500/20 transition-colors"
                                      >
                                        <Check className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        aria-label={`Cancel editing ${domain}`}
                                        title="Cancel edit"
                                        onClick={() => {
                                          setEditingSiteKey(null);
                                          setEditingSiteValue('');
                                        }}
                                        className="p-1.5 rounded-full text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-[#E8EAED] hover:bg-slate-900/8 dark:hover:bg-white/10 transition-colors"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      {list === 'allowlist' && (
                                        <button
                                          type="button"
                                          onClick={() => handleToggleRowHomeRule(domain)}
                                          className={`px-2.5 py-1 text-[11px] font-medium rounded-full border transition-colors whitespace-nowrap ${
                                            isHomeExcluded
                                              ? 'bg-amber-500/12 text-[#B06000] dark:text-[#FDD663] border-[#B06000]/25 dark:border-[#FDD663]/30'
                                              : 'bg-white dark:bg-[#303134] text-[#1F1F1F] dark:text-[#E8EAED] border-slate-900/12 dark:border-white/12 hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043]'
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
                                        aria-label={`Edit ${domain}`}
                                        title={`Edit ${domain}`}
                                        onClick={() => handleStartInlineSiteEdit(domain, list)}
                                        className="p-1.5 rounded-full text-[#5F6368] hover:text-[#1A73E8] dark:hover:text-[#8AB4F8] hover:bg-[#1A73E8]/12 dark:hover:bg-[#8AB4F8]/16 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100 transition-all"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        aria-label={`Remove ${domain}`}
                                        title={`Remove ${domain}`}
                                        onClick={() => {
                                          if (list === 'blocklist') {
                                            setBlocklistDomains((prev) =>
                                              prev.filter((d) => d !== domain)
                                            );
                                          } else {
                                            setAllowlistDomains((prev) =>
                                              prev.filter((d) => d !== domain)
                                            );
                                            setExcludeHomeDomains((prev) =>
                                              prev.filter((d) => d !== domain)
                                            );
                                          }
                                        }}
                                        className="p-1.5 rounded-full text-[#5F6368] hover:text-[#D93025] dark:hover:text-[#F28B82] hover:bg-rose-500/12 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100 transition-all"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="pt-3.5 border-t border-slate-900/10 dark:border-white/10 space-y-3">
                      <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                        Custom Element Selectors (Optional)
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={customTitleSelector}
                          onChange={(e) => setCustomTitleSelector(e.target.value)}
                          placeholder="Title CSS selector"
                          className="h-[38px] px-3.5 text-xs font-mono bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border border-slate-900/15 dark:border-white/15 rounded-xl focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                        />
                        <input
                          type="text"
                          value={customEpSelector}
                          onChange={(e) => setCustomEpSelector(e.target.value)}
                          placeholder="Episode CSS selector"
                          className="h-[38px] px-3.5 text-xs font-mono bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border border-slate-900/15 dark:border-white/15 rounded-xl focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                        />
                        <input
                          type="text"
                          value={customEpTitleSelector}
                          onChange={(e) => setCustomEpTitleSelector(e.target.value)}
                          placeholder="Episode name CSS selector"
                          className="h-[38px] px-3.5 text-xs font-mono bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border border-slate-900/15 dark:border-white/15 rounded-xl focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                        />
                        <input
                          type="text"
                          value={customCoverSelector}
                          onChange={(e) => setCustomCoverSelector(e.target.value)}
                          placeholder="Cover CSS selector"
                          className="h-[38px] px-3.5 text-xs font-mono bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border border-slate-900/15 dark:border-white/15 rounded-xl focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                        />
                      </div>

                      <div className="pt-3.5 border-t border-slate-900/10 dark:border-white/10 space-y-3">
                        <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                          Per-Site Selector Overrides
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            value={ruleDomain}
                            onChange={(e) => setRuleDomain(e.target.value)}
                            placeholder="Site URL (e.g. https://example.com/*)"
                            className="sm:col-span-2 h-[38px] px-3.5 text-xs font-mono bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border border-slate-900/15 dark:border-white/15 rounded-xl focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                          />
                          <input
                            type="text"
                            value={ruleTitle}
                            onChange={(e) => setRuleTitle(e.target.value)}
                            placeholder="Title selector (.media-title)"
                            className="h-[38px] px-3.5 text-xs font-mono bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border border-slate-900/15 dark:border-white/15 rounded-xl focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                          />
                          <input
                            type="text"
                            value={ruleEpisode}
                            onChange={(e) => setRuleEpisode(e.target.value)}
                            placeholder="Episode selector (.ep-active)"
                            className="h-[38px] px-3.5 text-xs font-mono bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border border-slate-900/15 dark:border-white/15 rounded-xl focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                          />
                          <input
                            type="text"
                            value={ruleEpTitle}
                            onChange={(e) => setRuleEpTitle(e.target.value)}
                            placeholder="Episode name selector (.ep-name)"
                            className="h-[38px] px-3.5 text-xs font-mono bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border border-slate-900/15 dark:border-white/15 rounded-xl focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                          />
                          <input
                            type="text"
                            value={ruleCover}
                            onChange={(e) => setRuleCover(e.target.value)}
                            placeholder="Artwork selector (.poster img)"
                            className="h-[38px] px-3.5 text-xs font-mono bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border border-slate-900/15 dark:border-white/15 rounded-xl focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const domain = formatReadableSitePattern(ruleDomain);
                              if (!domain) return;
                              const nextRule: SiteRuleItem = {
                                domain,
                                title: ruleTitle.trim(),
                                episode: ruleEpisode.trim(),
                                episodeTitle: ruleEpTitle.trim(),
                                cover: ruleCover.trim(),
                              };
                              setSiteRules((prev) =>
                                editingRuleIndex !== null && editingRuleIndex >= 0 && editingRuleIndex < prev.length
                                  ? prev.map((r, i) => (i === editingRuleIndex ? nextRule : r))
                                  : [...prev, nextRule]
                              );
                              setEditingRuleIndex(null);
                              setRuleDomain('');
                              setRuleTitle('');
                              setRuleEpisode('');
                              setRuleEpTitle('');
                              setRuleCover('');
                            }}
                            className="px-4 py-1.5 text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] bg-[#F1F3F4] dark:bg-[#3C4043] border border-slate-900/10 dark:border-white/12 rounded-full hover:bg-slate-200/75 dark:hover:bg-[#494D51]"
                          >
                            {editingRuleIndex !== null ? 'Update Site Override' : 'Add Site Override'}
                          </button>
                          {editingRuleIndex !== null && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRuleIndex(null);
                                setRuleDomain('');
                                setRuleTitle('');
                                setRuleEpisode('');
                                setRuleEpTitle('');
                                setRuleCover('');
                              }}
                              className="px-3.5 py-1.5 text-xs font-medium text-[#5F6368] dark:text-[#9AA0A6] bg-white dark:bg-[#202124] border border-slate-900/12 dark:border-white/12 rounded-full hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043]"
                            >
                              Cancel Edit
                            </button>
                          )}
                        </div>
                        {siteRules.length === 0 ? (
                          <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                            No per-site overrides configured.
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {siteRules.map((rule, idx) => (
                              <div
                                key={`${rule.domain}-${idx}`}
                                className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-[#E9EEF6]/65 dark:bg-[#28292C] border border-slate-900/10 dark:border-white/10 rounded-2xl"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="text-xs font-mono font-semibold text-[#1F1F1F] dark:text-[#E8EAED] truncate">
                                    {rule.domain}
                                  </div>
                                  <div className="text-[11px] font-mono text-[#5F6368] dark:text-[#9AA0A6] truncate">
                                    Title: {rule.title || '—'} · Ep: {rule.episode || '—'} · Ep Name: {rule.episodeTitle || '—'} · Artwork: {rule.cover || '—'}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingRuleIndex(idx);
                                      setRuleDomain(rule.domain);
                                      setRuleTitle(rule.title);
                                      setRuleEpisode(rule.episode);
                                      setRuleEpTitle(rule.episodeTitle);
                                      setRuleCover(rule.cover);
                                    }}
                                    className="px-3 py-1 text-[11px] font-medium bg-white dark:bg-[#303134] border border-slate-900/12 dark:border-white/12 rounded-full text-[#1F1F1F] dark:text-[#E8EAED] hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043]"
                                  >
                                    {editingRuleIndex === idx ? 'Editing' : 'Edit'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSiteRules((prev) => prev.filter((_, i) => i !== idx));
                                      if (editingRuleIndex === idx) {
                                        setEditingRuleIndex(null);
                                        setRuleDomain('');
                                        setRuleTitle('');
                                        setRuleEpisode('');
                                        setRuleEpTitle('');
                                        setRuleCover('');
                                      }
                                    }}
                                    className="px-3 py-1 text-[11px] font-medium bg-white dark:bg-[#303134] border border-[#D93025]/30 dark:border-[#F28B82]/35 rounded-full text-[#D93025] dark:text-[#F28B82] hover:bg-rose-500/10"
                                  >
                                    Remove
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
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
                  className="border border-slate-900/12 dark:border-white/12 rounded-[22px] p-6 bg-white dark:bg-[#303134] shadow-[0_8px_28px_rgba(15,23,42,0.06)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.36)] space-y-5"
                >
                  <div>
                    <h1 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1F1F1F] dark:text-[#E8EAED]">
                      Discord Connection &amp; Settings
                    </h1>
                    <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
                      Connect your Discord account securely and configure playback, startup, and appearance preferences.
                    </p>
                  </div>

                  {/* Account Linking Card */}
                  <div className="p-4 bg-[#E9EEF6] dark:bg-[#28292C] border border-slate-900/10 dark:border-white/10 rounded-[20px] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setTokenSaved(true);
                            setManuallyDisconnected(false);
                            setRpcEnabled(true);
                          }}
                          className="px-4 py-2 text-xs font-semibold text-white dark:text-[#062E6F] bg-[#0B57D0] dark:bg-[#A8C7FA] rounded-full hover:bg-[#0947AD] dark:hover:bg-[#BED7FB] transition-colors shadow-xs"
                        >
                          {tokenSaved ? 'Discord Account Linked' : 'Link via Discord Web'}
                        </button>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
                            tokenSaved
                              ? 'bg-emerald-500/12 text-[#137333] dark:text-[#81C995] border-[#137333]/25 dark:border-[#81C995]/30'
                              : 'bg-white dark:bg-[#303134] text-[#5F6368] dark:text-[#9AA0A6] border-slate-900/10 dark:border-white/10'
                          }`}
                        >
                          {tokenSaved ? 'Token saved (encrypted)' : 'No token saved'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowManualToken((s) => !s)}
                        className="text-xs font-medium text-[#1A73E8] dark:text-[#8AB4F8] hover:underline"
                      >
                        {showManualToken ? 'Hide manual input' : 'Enter token manually'}
                      </button>
                    </div>
                    <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] leading-relaxed">
                      Stored tokens are encrypted locally with AES-GCM via the Web Crypto API and are never displayed back in the interface.
                    </p>
                  </div>

                  {showManualToken && (
                    <div className="space-y-3 p-4 border border-slate-900/12 dark:border-white/12 rounded-[20px] bg-[#E9EEF6]/60 dark:bg-[#28292C]">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="settingsToken"
                          className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]"
                        >
                          Manual Discord Token (Write-Only)
                        </label>
                        {tokenSaved && (
                          <button
                            type="button"
                            onClick={clearSavedToken}
                            className="text-xs font-medium text-[#D93025] dark:text-[#F28B82] hover:underline"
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
                          className="flex-1 h-[38px] px-3.5 text-xs font-mono bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border border-slate-900/15 dark:border-white/15 rounded-xl focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                        />
                        <button
                          type="button"
                          onClick={saveWriteOnlyToken}
                          className="px-4 h-[38px] text-xs font-semibold text-white dark:text-[#062E6F] bg-[#0B57D0] dark:bg-[#A8C7FA] rounded-full hover:bg-[#0947AD] dark:hover:bg-[#BED7FB] whitespace-nowrap"
                        >
                          Save
                        </button>
                      </div>
                      <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] leading-relaxed space-y-1">
                        <p className="font-medium text-[#1F1F1F] dark:text-[#E8EAED]">
                          How to get your Discord token manually:
                        </p>
                        <p>
                          Open Discord in your browser, press{' '}
                          <kbd className="px-1.5 py-0.5 font-mono text-[10px] bg-white dark:bg-[#202124] border border-slate-900/12 dark:border-white/12 rounded">
                            Ctrl+Shift+I
                          </kbd>{' '}
                          (or{' '}
                          <kbd className="px-1.5 py-0.5 font-mono text-[10px] bg-white dark:bg-[#202124] border border-slate-900/12 dark:border-white/12 rounded">
                            Cmd+Option+I
                          </kbd>{' '}
                          on Mac), open the <span className="font-medium text-[#1F1F1F] dark:text-[#E8EAED]">Network</span> tab, reload the page, click a request to{' '}
                          <code className="font-mono text-[10.5px]">discord.com/api</code>, and copy the{' '}
                          <code className="font-mono text-[10.5px]">Authorization</code> request header.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="previewAppIdInput"
                        className="block text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]"
                      >
                        Discord Application ID (Optional)
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="previewAppIdInput"
                          type="text"
                          value={appIdInput}
                          onChange={(e) => setAppIdInput(e.target.value)}
                          placeholder="Discord App ID (for artwork & buttons)"
                          className="flex-1 h-[38px] px-3.5 text-xs font-mono bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border border-slate-900/15 dark:border-white/15 rounded-xl focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
                        />
                        <button
                          type="button"
                          onClick={() => setAppIdInput('1345120987654321000')}
                          className="px-3.5 h-[38px] text-xs font-medium bg-[#F1F3F4] dark:bg-[#3C4043] border border-slate-900/10 dark:border-white/12 rounded-full text-[#1F1F1F] dark:text-[#E8EAED] hover:bg-slate-200/75 dark:hover:bg-[#494D51] whitespace-nowrap transition-colors"
                        >
                          Auto-Create
                        </button>
                      </div>
                      <span className="block text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                        Auto-provisioned once on your Discord account when linked, enabling cover artwork (or fallback logo) and clickable Watch buttons.
                      </span>
                    </div>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                        Activity Name Override
                      </span>
                      <input
                        type="text"
                        value={autoActivityName}
                        onChange={(e) => setAutoActivityName(e.target.value)}
                        placeholder="Auto-detect site name (or leave blank)"
                        className={inputClass}
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                        Activity Platform Badge
                      </span>
                      <CustomSelect
                        ariaLabel="Activity Platform Badge"
                        value={autoActivityPlatform}
                        options={PLATFORM_OPTIONS.map((opt) => ({
                          value: opt.value,
                          label: opt.label,
                        }))}
                        onChange={(nextVal) => setAutoActivityPlatform(nextVal as ActivityPlatform)}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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

                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                        AniList Title Language (Anime)
                      </span>
                      <CustomSelect
                        ariaLabel="AniList Title Language"
                        value={anilistTitleLanguage}
                        options={[
                          { value: 'romaji', label: 'Romaji' },
                          { value: 'english', label: 'English' },
                          { value: 'native', label: 'Native (Japanese)' },
                        ]}
                        onChange={(nextVal) =>
                          setAnilistTitleLanguage(nextVal as AniListTitleLanguage)
                        }
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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

                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                        Extension Icon Color (Toolbar &amp; Active Tab)
                      </span>
                      <CustomSelect
                        ariaLabel="Extension Icon Color"
                        value={iconTheme}
                        options={[
                          {
                            value: 'auto',
                            label: 'Auto-contrast (Adapts to Light / Dark & Custom Chrome Colors)',
                          },
                          {
                            value: 'dark',
                            label: 'Dark Logo + Light Halo (Best for White / Light Chrome)',
                          },
                          {
                            value: 'light',
                            label: 'Light Logo + Dark Halo (Best for Dark / Colored Chrome)',
                          },
                          {
                            value: 'badge',
                            label: 'High-Contrast Badge (Solid Tile for Any Wallpaper)',
                          },
                        ]}
                        onChange={(nextVal) => setIconTheme(nextVal as IconThemeSetting)}
                      />
                    </div>
                  </div>

                  <div className="pt-3.5 border-t border-slate-900/10 dark:border-white/10 space-y-3.5">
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
                      label="Auto-fetch AniList title"
                      description="Normalize anime titles using AniList in your preferred language (auto-switches if unavailable)."
                      checked={autoFetchTitle}
                      onChange={setAutoFetchTitle}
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
                  <div className="pt-4 border-t border-slate-900/10 dark:border-white/10 space-y-4">
                    <div>
                      <h2 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                        Watch Together Link
                      </h2>
                      <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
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
                        <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                        <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                          Watch Together Room URL (Optional)
                        </span>
                        <input
                          type="url"
                          value={watchLinkUrl}
                          onChange={(e) => setWatchLinkUrl(e.target.value)}
                          placeholder="Blank = active tab URL (e.g. youtube.com/watch?v=...)"
                          className="w-full h-[38px] px-3.5 text-xs font-mono bg-white dark:bg-[#202124] text-[#1F1F1F] dark:text-[#E8EAED] border border-slate-900/15 dark:border-white/15 rounded-xl focus:outline-none focus:border-[#1A73E8] dark:focus:border-[#8AB4F8]"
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

                  {/* Terms of Service & Privacy Policy Card */}
                  <div className="pt-4 border-t border-slate-900/10 dark:border-white/10 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                            Terms of Service &amp; Privacy Policy
                          </span>
                          <span
                            className={`text-[10.5px] font-semibold px-2.5 py-0.5 rounded-full border ${
                              legalConsentAccepted
                                ? 'bg-emerald-500/12 text-[#137333] dark:text-[#81C995] border-[#137333]/25 dark:border-[#81C995]/30'
                                : 'bg-amber-500/12 text-[#B06000] dark:text-[#FDD663] border-[#B06000]/25 dark:border-[#FDD663]/30'
                            }`}
                          >
                            {legalConsentAccepted ? 'Consent Accepted' : 'Consent Pending'}
                          </span>
                        </div>
                        <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                          Review Represence&apos;s local-first privacy guarantees, GNU AGPLv3 license, or manage consent.
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openLegalModal('tos')}
                          className="px-3.5 py-1.5 text-xs font-medium bg-[#F1F3F4] dark:bg-[#3C4043] border border-slate-900/10 dark:border-white/12 rounded-full text-[#1F1F1F] dark:text-[#E8EAED] hover:bg-slate-200/75 dark:hover:bg-[#494D51] transition-colors"
                        >
                          Review Terms &amp; Privacy
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-900/10 dark:border-white/10">
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                            Release Changelog
                          </span>
                          <span className="text-[10.5px] font-mono font-semibold px-2.5 py-0.5 rounded-full border bg-[#E9EEF6] dark:bg-[#28292C] text-[#1A73E8] dark:text-[#8AB4F8] border-slate-900/10 dark:border-white/10">
                            v{extensionVersion}
                          </span>
                        </div>
                        <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                          View what changed in each Represence extension update (also shown automatically after updates).
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setChangelogModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#F1F3F4] dark:bg-[#3C4043] border border-slate-900/10 dark:border-white/12 rounded-full text-[#1F1F1F] dark:text-[#E8EAED] hover:bg-slate-200/75 dark:hover:bg-[#494D51] transition-colors shrink-0"
                      >
                        <History className="w-3.5 h-3.5" />
                        <span>View Changelog</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-900/10 dark:border-white/10">
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <div className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                          Support Development
                        </div>
                        <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                          Represence is free &amp; open-source (GNU AGPLv3). Support ongoing updates via Buy Me a Coffee.
                        </p>
                      </div>
                      <a
                        href="https://buymeacoffee.com/theoreticallybrychen"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-1.5 text-xs font-medium bg-[#F1F3F4] dark:bg-[#3C4043] border border-slate-900/10 dark:border-white/12 rounded-full text-[#1F1F1F] dark:text-[#E8EAED] hover:bg-slate-200/75 dark:hover:bg-[#494D51] transition-colors shrink-0"
                      >
                        Buy Me a Coffee
                      </a>
                    </div>
                  </div>

                  {/* Gateway Op 3 Payload Inspector */}
                  <div className="pt-2 border-t border-slate-900/10 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => setShowGatewayPacket((s) => !s)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-[#E8EAED]"
                    >
                      {showGatewayPacket ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                      <span>Inspect Gateway Op 3 Payload</span>
                    </button>
                    {showGatewayPacket && (
                      <pre className="mt-3 p-3.5 text-[11.5px] font-mono text-[#1F1F1F] dark:text-[#E8EAED] bg-[#E9EEF6]/60 dark:bg-[#202124] border border-slate-900/10 dark:border-white/10 rounded-2xl overflow-x-auto leading-relaxed">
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

      <footer className="border-t border-slate-900/10 dark:border-white/10 bg-[#F8FAFD] dark:bg-[#242528]">
        <div className="max-w-[1160px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#5F6368] dark:text-[#9AA0A6]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-[#137333] dark:text-[#81C995] shrink-0" />
            <span>
              Represence v{extensionVersion} · GNU AGPLv3 · Client-side with zero telemetry
            </span>
          </div>
          <div className="flex items-center gap-4 font-medium">
            <button
              type="button"
              onClick={() => openLegalModal('tos')}
              className="hover:text-[#1A73E8] dark:hover:text-[#8AB4F8] underline underline-offset-4 decoration-slate-900/20 dark:decoration-white/20"
            >
              Terms of Service
            </button>
            <button
              type="button"
              onClick={() => openLegalModal('privacy')}
              className="hover:text-[#1A73E8] dark:hover:text-[#8AB4F8] underline underline-offset-4 decoration-slate-900/20 dark:decoration-white/20"
            >
              Privacy Policy
            </button>
            <a
              href="https://buymeacoffee.com/theoreticallybrychen"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#1A73E8] dark:hover:text-[#8AB4F8] underline underline-offset-4 decoration-slate-900/20 dark:decoration-white/20"
            >
              Support
            </a>
          </div>
        </div>
      </footer>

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
              className="fixed inset-0 bg-slate-900/45 dark:bg-black/65 backdrop-blur-[4px]"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="addSiteModalTitle"
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.14 }}
              className="relative z-10 w-full max-w-lg max-h-[calc(100vh-2rem)] flex flex-col bg-[#F8FAFD]/98 dark:bg-[#28292C]/98 backdrop-blur-[18px] border border-slate-900/12 dark:border-white/12 rounded-[24px] p-6 shadow-[0_14px_40px_rgba(15,23,42,0.2)] dark:shadow-[0_18px_48px_rgba(0,0,0,0.56)] space-y-4"
            >
              <div className="flex items-center justify-between shrink-0">
                <div>
                  <h2
                    id="addSiteModalTitle"
                    className="text-[15px] font-semibold tracking-[-0.01em] text-[#1F1F1F] dark:text-[#E8EAED]"
                  >
                    Add Site Rule
                  </h2>
                  <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
                    Enter a website URL pattern or choose from currently open browser tabs.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddSiteModalOpen(false)}
                  aria-label="Close modal"
                  className="p-2 text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-[#E8EAED] rounded-full hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3.5 overflow-y-auto min-h-0 pr-0.5">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                    <span className="block text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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
                      <span className="block text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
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

                <div className="pt-2 border-t border-slate-900/10 dark:border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                      Choose from Open Browser Tabs
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpenTabs([...INITIAL_OPEN_TABS])}
                      className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-[#1F1F1F] dark:text-[#E8EAED] bg-[#F1F3F4] dark:bg-[#3C4043] border border-slate-900/10 dark:border-white/12 rounded-full hover:bg-slate-200/75 dark:hover:bg-[#494D51] transition-colors whitespace-nowrap"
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
                          className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl border cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-[#1A73E8]/10 dark:bg-[#8AB4F8]/14 border-[#1A73E8] dark:border-[#8AB4F8]'
                              : 'bg-white dark:bg-[#303134] border-slate-900/10 dark:border-white/10 hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043]'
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
                                  ? 'bg-[#0B57D0] dark:bg-[#A8C7FA] border-[#0B57D0] dark:border-[#A8C7FA] text-white dark:text-[#062E6F]'
                                  : 'bg-white dark:bg-[#202124] border-slate-900/20 dark:border-white/25'
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
                            </span>
                            <div className="w-6 h-6 rounded-full bg-[#E9EEF6] dark:bg-[#3C4043] text-[#1F1F1F] dark:text-[#E8EAED] text-[11px] font-bold flex items-center justify-center shrink-0">
                              {(tab.title || 'W')[0].toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] truncate max-w-[210px]">
                                  {tab.title}
                                </span>
                                {tab.isHome && (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F1F3F4] dark:bg-[#3C4043] text-[#5F6368] dark:text-[#E8EAED] border border-slate-900/10 dark:border-white/10 whitespace-nowrap">
                                    Home tab
                                  </span>
                                )}
                                {isBlocked ? (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/10 text-[#D93025] dark:text-[#F28B82] border border-[#D93025]/25 dark:border-[#F28B82]/30 whitespace-nowrap">
                                    Blocked
                                  </span>
                                ) : isAllowed ? (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/12 text-[#137333] dark:text-[#81C995] border border-[#137333]/25 dark:border-[#81C995]/30 whitespace-nowrap">
                                    {isHomeExcluded ? 'Whitelisted (No Home)' : 'Whitelisted'}
                                  </span>
                                ) : null}
                              </div>
                              <div className="text-[11px] font-mono text-[#5F6368] dark:text-[#9AA0A6] truncate">
                                {tab.url}
                              </div>
                            </div>
                          </div>

                          <span className="text-[10.5px] font-mono text-[#5F6368] dark:text-[#E8EAED] bg-[#F1F3F4] dark:bg-[#202124] border border-slate-900/10 dark:border-white/10 px-2.5 py-0.5 rounded-full shrink-0 max-w-[140px] truncate">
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
                  className="px-4 py-2 text-xs font-medium text-[#1F1F1F] dark:text-[#E8EAED] bg-[#F1F3F4] dark:bg-[#3C4043] rounded-full hover:bg-slate-200/75 dark:hover:bg-[#494D51] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!modalSiteUrl.trim() && selectedModalTabIds.length === 0}
                  onClick={handleModalAddSite}
                  className="px-4 py-2 text-xs font-semibold text-white dark:text-[#062E6F] bg-[#0B57D0] dark:bg-[#A8C7FA] rounded-full hover:bg-[#0947AD] dark:hover:bg-[#BED7FB] transition-colors disabled:opacity-45 disabled:cursor-not-allowed shadow-xs"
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

      {/* Terms of Service & Privacy Policy Modal */}
      <AnimatePresence>
        {legalModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              onClick={() => setLegalModalOpen(false)}
              className="fixed inset-0 bg-slate-900/45 dark:bg-black/65 backdrop-blur-[4px]"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="legalModalTitle"
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.14 }}
              className="relative z-10 w-full max-w-2xl max-h-[calc(100vh-2rem)] flex flex-col bg-[#F8FAFD]/98 dark:bg-[#28292C]/98 backdrop-blur-[18px] border border-slate-900/12 dark:border-white/12 rounded-[24px] p-6 shadow-[0_14px_40px_rgba(15,23,42,0.2)] dark:shadow-[0_18px_48px_rgba(0,0,0,0.56)] space-y-4"
            >
              <div className="flex items-start justify-between gap-4 shrink-0">
                <div>
                  <h2
                    id="legalModalTitle"
                    className="text-[15px] font-semibold tracking-[-0.01em] text-[#1F1F1F] dark:text-[#E8EAED]"
                  >
                    Represence Terms of Service &amp; Privacy Policy
                  </h2>
                  <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
                    {legalConsentAccepted
                      ? 'Represence runs strictly locally inside your browser under GNU AGPLv3.'
                      : 'Please review and agree before enabling site detection or Discord Rich Presence.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setLegalModalOpen(false)}
                  aria-label="Close legal dialog"
                  className="p-2 text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-[#E8EAED] rounded-full hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div
                className="inline-flex items-center gap-1 p-1 bg-[#E9EEF6] dark:bg-[#202124] border border-slate-900/10 dark:border-white/10 rounded-full self-start shrink-0"
                role="tablist"
                aria-label="Legal Documents"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={legalModalTab === 'tos'}
                  onClick={() => setLegalModalTab('tos')}
                  className={`px-3.5 py-1.5 text-xs rounded-full transition-colors ${
                    legalModalTab === 'tos'
                      ? 'bg-white dark:bg-[#303134] text-[#1A73E8] dark:text-[#8AB4F8] font-semibold shadow-xs'
                      : 'text-[#5F6368] dark:text-[#9AA0A6] font-medium hover:text-[#1F1F1F] dark:hover:text-[#E8EAED]'
                  }`}
                >
                  Terms of Service
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={legalModalTab === 'privacy'}
                  onClick={() => setLegalModalTab('privacy')}
                  className={`px-3.5 py-1.5 text-xs rounded-full transition-colors ${
                    legalModalTab === 'privacy'
                      ? 'bg-white dark:bg-[#303134] text-[#1A73E8] dark:text-[#8AB4F8] font-semibold shadow-xs'
                      : 'text-[#5F6368] dark:text-[#9AA0A6] font-medium hover:text-[#1F1F1F] dark:hover:text-[#E8EAED]'
                  }`}
                >
                  Privacy Policy
                </button>
              </div>

              <div className="overflow-y-auto min-h-0 flex-1 pr-1 space-y-3 text-xs leading-relaxed text-[#5F6368] dark:text-[#E8EAED]/85 border border-slate-900/10 dark:border-white/10 rounded-2xl p-4 bg-white dark:bg-[#202124]">
                {legalModalTab === 'tos' ? (
                  <>
                    <div className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                      Effective Date: December 9, 2026 · License: GNU AGPLv3
                    </div>
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-zinc-100 pt-1">
                      1. Open-Source License &amp; No Warranty
                    </h3>
                    <p>
                      Represence is free software licensed under the{' '}
                      <strong className="text-slate-900 dark:text-zinc-100">
                        GNU Affero General Public License, Version 3 (GNU AGPLv3)
                      </strong>
                      . It runs strictly client-side inside your browser with no hosted account service or SLA and is provided{' '}
                      <strong className="text-slate-900 dark:text-zinc-100">&ldquo;AS IS&rdquo;</strong>{' '}
                      without warranty of any kind.
                    </p>
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-zinc-100 pt-1">
                      2. Third-Party Services &amp; User Responsibility
                    </h3>
                    <ul className="list-disc pl-4 space-y-1.5">
                      <li>
                        <strong className="text-slate-900 dark:text-zinc-100">Discord</strong>: Linking your Discord session token or optional Discord Application ID over{' '}
                        <code className="font-mono text-[11px]">wss://gateway.discord.gg</code> and{' '}
                        <code className="font-mono text-[11px]">discord.com/api</code> is your choice. You are solely responsible for compliance with Discord&apos;s Terms of Service.
                      </li>
                      <li>
                        <strong className="text-slate-900 dark:text-zinc-100">Websites Visited</strong>: Media detection runs locally only on tabs permitted by your Site Access Rules (Whitelist / Blocklist).
                      </li>
                      <li>
                        <strong className="text-slate-900 dark:text-zinc-100">AniList &amp; GitHub APIs</strong>: Optional anime cover/title normalization queries AniList GraphQL, and version checks query public GitHub APIs.
                      </li>
                    </ul>
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-zinc-100 pt-1">
                      3. Acceptable Use &amp; Contact
                    </h3>
                    <p>
                      Do not use Represence for impersonation, abusive content, spam, circumventing rate limits, or distributing modified builds without GNU AGPLv3 source disclosure. Contact:{' '}
                      <a
                        href="mailto:contact.brcsh@gmail.com"
                        className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                      >
                        contact.brcsh@gmail.com
                      </a>
                      .
                    </p>
                  </>
                ) : (
                  <>
                    <div className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                      Effective Date: December 9, 2026 · Zero Telemetry
                    </div>
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-zinc-100 pt-1">
                      1. No Developer Servers or Telemetry
                    </h3>
                    <p>
                      Represence operates{' '}
                      <strong className="text-slate-900 dark:text-zinc-100">zero</strong>{' '}
                      developer backends, analytics, crash reporting, or tracking. We never collect, sell, store, or receive your browsing history, Discord token, or profile.
                    </p>
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-zinc-100 pt-1">
                      2. Local Browser Storage &amp; AES-GCM Encryption
                    </h3>
                    <ul className="list-disc pl-4 space-y-1.5">
                      <li>
                        <strong className="text-slate-900 dark:text-zinc-100">Encrypted Discord Token</strong>: Protected locally with a{' '}
                        <strong className="text-slate-900 dark:text-zinc-100">256-bit AES-GCM</strong>{' '}
                        Web Crypto key stored in IndexedDB (<code className="font-mono text-[11px]">represence-keystore</code>) and encrypted ciphertext in <code className="font-mono text-[11px]">chrome.storage.local</code>. Token inputs remain write-only and are excluded from JSON exports.
                      </li>
                      <li>
                        <strong className="text-slate-900 dark:text-zinc-100">Local Rules &amp; Update Folder</strong>: Preferences, custom presets, site rules, and your optional linked update directory handle stay strictly on your device.
                      </li>
                    </ul>
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-zinc-100 pt-1">
                      3. Direct Connections From Your Browser
                    </h3>
                    <ul className="list-disc pl-4 space-y-1.5">
                      <li>
                        <strong className="text-slate-900 dark:text-zinc-100">Discord</strong> (<code className="font-mono text-[11px]">wss://gateway.discord.gg</code>, <code className="font-mono text-[11px]">discord.com/api/v9/*</code>): Presence payloads and optional artwork proxying (sensitive query parameters are stripped from shared Watch Together URLs).
                      </li>
                      <li>
                        <strong className="text-slate-900 dark:text-zinc-100">AniList &amp; GitHub</strong> (<code className="font-mono text-[11px]">graphql.anilist.co</code>, <code className="font-mono text-[11px]">api.github.com</code>): Media title lookup for anime covers/titles and extension update bundles.
                      </li>
                    </ul>
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-zinc-100 pt-1">
                      4. Contact &amp; Data Deletion
                    </h3>
                    <p>
                      Clear saved tokens anytime in Settings, disable detection per site, or uninstall the extension to erase all local data. Privacy questions:{' '}
                      <a
                        href="mailto:contact.brcsh@gmail.com"
                        className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                      >
                        contact.brcsh@gmail.com
                      </a>
                      .
                    </p>
                  </>
                )}
              </div>

              {!legalConsentAccepted ? (
                <div className="space-y-3 shrink-0">
                  <label className="flex items-center gap-2.5 text-xs font-medium text-[#1F1F1F] dark:text-[#E8EAED] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={legalModalCheckbox}
                      onChange={(e) => setLegalModalCheckbox(e.target.checked)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        legalModalCheckbox
                          ? 'bg-[#0B57D0] dark:bg-[#A8C7FA] border-[#0B57D0] dark:border-[#A8C7FA] text-white dark:text-[#062E6F]'
                          : 'bg-white dark:bg-[#202124] border-slate-900/20 dark:border-white/25'
                      }`}
                    >
                      {legalModalCheckbox && <Check className="w-3 h-3 stroke-[2.5]" />}
                    </span>
                    <span>
                      I have read and agree to the Represence Terms of Service and Privacy Policy.
                    </span>
                  </label>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setLegalModalOpen(false)}
                      className="px-4 py-2 text-xs font-medium text-[#1F1F1F] dark:text-[#E8EAED] bg-[#F1F3F4] dark:bg-[#3C4043] rounded-full hover:bg-slate-200/75 dark:hover:bg-[#494D51] transition-colors"
                    >
                      Decline (Keep Disabled)
                    </button>
                    <button
                      type="button"
                      disabled={!legalModalCheckbox}
                      onClick={() => {
                        setLegalConsentAccepted(true);
                        setPopupConsentChecked(false);
                        setLegalModalOpen(false);
                      }}
                      className="px-4 py-2 text-xs font-semibold text-white dark:text-[#062E6F] bg-[#0B57D0] dark:bg-[#A8C7FA] rounded-full hover:bg-[#0947AD] dark:hover:bg-[#BED7FB] transition-colors disabled:opacity-45 disabled:cursor-not-allowed shadow-xs"
                    >
                      Accept &amp; Continue
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3 shrink-0">
                  <span className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                    Consent accepted
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setLegalConsentAccepted(false);
                        setLegalModalCheckbox(false);
                        setPopupConsentChecked(false);
                      }}
                      className="px-4 py-2 text-xs font-medium text-[#D93025] dark:text-[#F28B82] bg-white dark:bg-[#303134] border border-[#D93025]/30 dark:border-[#F28B82]/35 rounded-full hover:bg-rose-500/10 transition-colors"
                    >
                      Revoke Consent
                    </button>
                    <button
                      type="button"
                      onClick={() => setLegalModalOpen(false)}
                      className="px-4 py-2 text-xs font-semibold text-white dark:text-[#062E6F] bg-[#0B57D0] dark:bg-[#A8C7FA] rounded-full hover:bg-[#0947AD] dark:hover:bg-[#BED7FB] transition-colors shadow-xs"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {changelogModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              onClick={() => setChangelogModalOpen(false)}
              className="fixed inset-0 bg-slate-900/45 dark:bg-black/65 backdrop-blur-[4px]"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="workbenchChangelogTitle"
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.14 }}
              className="relative z-10 w-full max-w-2xl max-h-[calc(100vh-2rem)] flex flex-col bg-[#F8FAFD]/98 dark:bg-[#28292C]/98 backdrop-blur-[18px] border border-slate-900/12 dark:border-white/12 rounded-[24px] p-6 shadow-[0_14px_40px_rgba(15,23,42,0.2)] dark:shadow-[0_18px_48px_rgba(0,0,0,0.56)] space-y-4"
            >
              <div className="flex items-start justify-between gap-4 shrink-0">
                <div>
                  <h2
                    id="workbenchChangelogTitle"
                    className="text-[15px] font-semibold tracking-[-0.01em] text-[#1F1F1F] dark:text-[#E8EAED]"
                  >
                    Represence Release Changelog
                  </h2>
                  <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
                    Full history of extension updates and improvements.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setChangelogModalOpen(false)}
                  aria-label="Close changelog dialog"
                  className="p-2 text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-[#E8EAED] rounded-full hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="overflow-y-auto min-h-0 flex-1 pr-1 space-y-3">
                {changelogReleases.map((release, idx) => (
                  <div
                    key={release.version}
                    className={`rounded-2xl border p-4 space-y-2.5 ${
                      idx === 0
                        ? 'border-[#1A73E8]/30 dark:border-[#8AB4F8]/35 bg-[#1A73E8]/6 dark:bg-[#8AB4F8]/10'
                        : 'border-slate-900/10 dark:border-white/10 bg-white dark:bg-[#303134]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                          v{release.version}
                        </span>
                        {idx === 0 && (
                          <span className="text-[10.5px] font-semibold px-2.5 py-0.5 rounded-full bg-[#1A73E8]/14 dark:bg-[#8AB4F8]/18 text-[#1A73E8] dark:text-[#8AB4F8] border border-[#1A73E8]/25 dark:border-[#8AB4F8]/30">
                            Latest
                          </span>
                        )}
                        {release.title && (
                          <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                            {release.title}
                          </span>
                        )}
                      </div>
                      {release.date && (
                        <span className="text-[11px] font-mono text-[#5F6368] dark:text-[#9AA0A6]">
                          {release.date}
                        </span>
                      )}
                    </div>

                    {release.sections.map((sec) => (
                      <div key={`${release.version}-${sec.heading}`} className="space-y-1">
                        <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                          {sec.heading}
                        </div>
                        <ul className="list-disc pl-4 space-y-1 text-xs leading-relaxed text-[#5F6368] dark:text-[#E8EAED]/85">
                          {sec.items.map((item, itemIdx) => (
                            <li key={itemIdx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setChangelogModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-white dark:text-[#062E6F] bg-[#0B57D0] dark:bg-[#A8C7FA] rounded-full hover:bg-[#0947AD] dark:hover:bg-[#BED7FB] transition-colors shadow-xs"
                >
                  Close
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
