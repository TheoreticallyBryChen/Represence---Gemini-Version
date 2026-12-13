const ACTIVITY_VERBS = {
  0: 'Playing',
  1: 'Streaming',
  2: 'Listening to',
  3: 'Watching',
  5: 'Competing in',
};

const PLAYSTATION_LOGO_PATH =
  'M8.984 2.596v17.547l3.915 1.261V6.688c0-.69.304-1.151.794-.991.636.18.76.814.76 1.505v5.875c2.441 1.193 4.362-.002 4.362-3.152 0-3.237-1.126-4.675-4.438-5.827-1.307-.448-3.728-1.186-5.39-1.502zm4.656 16.241l6.296-2.275c.715-.258.826-.625.246-.818-.586-.192-1.637-.139-2.357.123l-4.205 1.5V14.98l.24-.085s1.201-.42 2.913-.615c1.696-.18 3.785.03 5.437.661 1.848.601 2.04 1.472 1.576 2.072-.465.6-1.622 1.036-1.622 1.036l-8.544 3.107V18.86zM1.807 18.6c-1.9-.545-2.214-1.668-1.352-2.32.801-.586 2.16-1.052 2.16-1.052l5.615-2.013v2.313L4.205 17c-.705.271-.825.632-.239.826.586.195 1.637.15 2.343-.12L8.247 17v2.074c-.12.03-.256.044-.39.073-1.939.331-3.996.196-6.038-.479z';

const XBOX_LOGO_PATH =
  'M4.797 15.485c1.124-2.52 3.2-5.44 4.487-6.962-1.248-1.246-2.162-1.931-2.818-2.3A7.977 7.977 0 0 0 4 12c0 1.25.286 2.432.797 3.485zm4.051-10.84C10.448 5.05 12 5.959 12 5.959v-.005s1.552-.904 3.151-1.31A7.974 7.974 0 0 0 12 4c-1.12 0-2.185.23-3.152.645zm8.686 1.578c-.655.37-1.568 1.055-2.816 2.3 1.287 1.523 3.362 4.441 4.486 6.961A7.968 7.968 0 0 0 20 12c0-2.27-.946-4.32-2.466-5.777zm.408 11.133c-1.403-2.236-4.09-4.944-5.942-6.343-1.85 1.4-4.539 4.108-5.941 6.345A7.98 7.98 0 0 0 12 20a7.98 7.98 0 0 0 5.942-2.644zM12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z';

const PLATFORM_META = {
  ps5: { label: 'PlayStation 5', paths: [PLAYSTATION_LOGO_PATH] },
  ps4: { label: 'PlayStation 4', paths: [PLAYSTATION_LOGO_PATH] },
  xbox: { label: 'Xbox', paths: [XBOX_LOGO_PATH] },
};

let state = {
  status: null,
  settings: null,
  activeTab: 'studio',
  siteFilter: 'all',
  domainSearch: '',
  openTabs: [],
  selectedModalTabIds: new Set(),
  editingSiteRuleIndex: null,
  editingDomainKey: null,
  editingDomainDraft: '',
};

function getCurrentScraper() {
  return (
    state.settings?.scraper || {
      seeded: true,
      patternFormatVersion: 4,
      detectAllSites: false,
      filterBlocklist: true,
      domainMode: 'allowlist',
      allowlistDomains: [],
      blocklistDomains: [],
      excludeHomeTabs: false,
      excludeHomeDomains: [],
      domains: [],
      globalSelectors: { title: '', episode: '', episodeTitle: '', cover: '' },
      siteRules: [],
    }
  );
}

const $ = (id) => document.getElementById(id);

const FAVORITE_LOGO_PATH =
  'M225.811 0H246.339V20.5282H225.811V0ZM82.113 41.0565H41.0565V20.5282H20.5282V0H61.5847V20.5282H82.113V41.0565ZM164.226 123.169H184.754V143.698H164.226V184.754H123.169V41.0565H143.698V20.5282H164.226V0H205.282V20.5282H225.811V41.0565H164.226V123.169ZM82.113 0H102.641V20.5282H82.113V0ZM102.641 20.5282H123.169V41.0565H102.641V20.5282ZM0 20.5282H20.5282V41.0565H0V20.5282ZM41.0565 123.169H82.113V102.641H41.0565V82.113H82.113V41.0565H102.641V184.754H82.113V143.698H41.0565V123.169ZM184.754 82.113H246.339V102.641H266.867V205.282H246.339V246.339H225.811V102.641H205.282V123.169H184.754V82.113ZM184.754 184.754H205.282V205.282H184.754V184.754ZM61.5847 205.282H184.754V225.811H164.226V246.339H123.169V225.811H61.5847V205.282ZM41.0565 225.811H61.5847V246.339H41.0565V225.811ZM205.282 246.339H225.811V266.867H205.282V246.339ZM184.754 266.867H205.282V287.395H184.754V266.867ZM143.698 266.867H164.226V287.395H143.698V266.867ZM164.226 287.395H184.754V307.924H164.226V287.395Z';
const ALLOWED_ICON_THEMES_CLIENT = new Set(['auto', 'dark', 'light', 'badge']);
let lastFaviconSignature = '';

function getFreshChromePrefersDark() {
  return Boolean(window.matchMedia?.('(prefers-color-scheme: dark)')?.matches);
}

function syncActiveTabFavicon(iconThemeOverride = null) {
  try {
    const iconTheme = ALLOWED_ICON_THEMES_CLIENT.has(iconThemeOverride)
      ? iconThemeOverride
      : ALLOWED_ICON_THEMES_CLIENT.has(state.settings?.iconTheme)
      ? state.settings.iconTheme
      : 'auto';
    const isDark = getFreshChromePrefersDark();
    const sig = `${iconTheme}:${isDark}`;
    if (lastFaviconSignature === sig) return;

    const canvas = document.createElement('canvas');
    const size = 32;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx || typeof Path2D !== 'function') return;

    const path = new Path2D(FAVORITE_LOGO_PATH);
    ctx.clearRect(0, 0, size, size);

    if (iconTheme === 'badge') {
      const r = 7;
      ctx.beginPath();
      ctx.roundRect(1, 1, size - 2, size - 2, r);
      ctx.fillStyle = isDark ? '#F4F4F5' : '#18181B';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = isDark ? 'rgba(9, 9, 11, 0.42)' : 'rgba(255, 255, 255, 0.35)';
      ctx.stroke();

      const pad = size * 0.19;
      const drawScale = (size - pad * 2) / 308;
      ctx.save();
      ctx.translate((size - 267 * drawScale) / 2, (size - 308 * drawScale) / 2);
      ctx.scale(drawScale, drawScale);
      ctx.fillStyle = isDark ? '#09090B' : '#FFFFFF';
      ctx.fill(path);
      ctx.restore();
    } else {
      const useLightLogo = iconTheme === 'light' || (iconTheme === 'auto' && isDark);
      const pad = size * 0.08;
      const drawScale = (size - pad * 2) / 308;
      ctx.save();
      ctx.translate((size - 267 * drawScale) / 2, (size - 308 * drawScale) / 2);
      ctx.scale(drawScale, drawScale);
      ctx.lineWidth = 18;
      ctx.lineJoin = 'miter';
      ctx.strokeStyle = useLightLogo ? 'rgba(9, 9, 11, 0.88)' : 'rgba(255, 255, 255, 0.94)';
      ctx.stroke(path);

      const grad = ctx.createLinearGradient(-20.5282, 133.839, 267.472, 133.839);
      grad.addColorStop(0, useLightLogo ? '#FFFFFF' : '#27272A');
      grad.addColorStop(1, useLightLogo ? '#E4E4E7' : '#000000');
      ctx.fillStyle = grad;
      ctx.fill(path);
      ctx.restore();
    }

    const dataUrl = canvas.toDataURL('image/png');
    let link = document.getElementById('appFavicon') || document.querySelector('link[rel*="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.id = 'appFavicon';
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.type = 'image/png';
    link.href = dataUrl;
    lastFaviconSignature = sig;
  } catch {
    // Fallback to static favicon.svg
  }
}

const chromeThemeMedia = window.matchMedia('(prefers-color-scheme: dark)');
function reportChromeThemeToBackground() {
  const isDark = getFreshChromePrefersDark();
  syncActiveTabFavicon();
  try {
    chrome.runtime
      .sendMessage({ type: 'CHROME_THEME_CHANGED', isDark })
      .catch(() => {});
  } catch {
    // Ignore transient wakeup errors
  }
}
chromeThemeMedia.addEventListener('change', reportChromeThemeToBackground);
window.addEventListener('focus', reportChromeThemeToBackground);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) reportChromeThemeToBackground();
});
reportChromeThemeToBackground();

function isSafeHttpUrl(url) {
  if (!url || typeof url !== 'string') return false;
  return /^https?:\/\//i.test(url.trim());
}

const ALLOWED_ANILIST_TITLE_LANGS = new Set(['romaji', 'english', 'native']);

function cleanSeriesTitleClient(rawTitle, siteName = '') {
  if (!rawTitle || typeof rawTitle !== 'string') return '';
  let cleaned = rawTitle
    .replace(/^\s*\(\d+\+?\)\s*/g, '')
    .replace(/^\s*Watch\s+(?:Online\s+)?/i, '')
    .replace(
      /\s*[-–|]\s*(HiAnime\w*|AniWatch\w*|Crunchyroll|Reanime|Netflix|AnimeKai|Miruro|9anime\w*|Aniwave|Gogoanime|AnimePahe|KickAssAnime|Bilibili|YouTube|AllAnime).*$/i,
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

function normalizeComparableTitleClient(val) {
  return String(val || '')
    .toLowerCase()
    .replace(/^\s*watch\s+/i, '')
    .replace(/[\s\-–—:|·•'"`~!@#$%^&*()_+=\[\]{};,.<>?/\\]+/g, ' ')
    .trim();
}

function cleanEpisodeTitleClient(rawEpTitle, episodeNum = '', candidateSeriesTitles = []) {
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

  const seriesNorms = [];
  for (const rawCandidate of candidateSeriesTitles || []) {
    const strCand = String(rawCandidate || '').trim();
    if (!strCand) continue;
    const norm = normalizeComparableTitleClient(strCand);
    if (!norm) continue;
    seriesNorms.push(norm);
    const colonIdx = strCand.search(/\s*(?:\.:|:|\s[-–|]\s)/);
    if (colonIdx > 4) {
      const subNorm = normalizeComparableTitleClient(strCand.slice(0, colonIdx));
      if (subNorm) seriesNorms.push(subNorm);
    }
  }

  const epNorm = normalizeComparableTitleClient(cleaned);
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

  for (const rawCandidate of candidateSeriesTitles || []) {
    const cand = cleanSeriesTitleClient(String(rawCandidate || ''));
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

function pickAniListTitleClient(titles, preferredLang = 'romaji', fallbackTitle = '') {
  const cleanFallback = cleanSeriesTitleClient(fallbackTitle || '');
  if (!titles || typeof titles !== 'object') return cleanFallback;
  const romaji = typeof titles.romaji === 'string' ? titles.romaji.trim() : '';
  const english = typeof titles.english === 'string' ? titles.english.trim() : '';
  const nativeTitle = typeof titles.native === 'string' ? titles.native.trim() : '';
  const lang = ALLOWED_ANILIST_TITLE_LANGS.has(preferredLang) ? preferredLang : 'romaji';
  if (lang === 'native') return nativeTitle || romaji || english || cleanFallback;
  if (lang === 'english') return english || romaji || nativeTitle || cleanFallback;
  return romaji || english || nativeTitle || cleanFallback;
}

function resolveDisplayMediaClient(media, settings) {
  if (!media) return null;
  const cleanedRaw = cleanSeriesTitleClient(media.rawTitle || media.title || '', media.siteName || '');
  const lang = ALLOWED_ANILIST_TITLE_LANGS.has($('studioAniListLang')?.value)
    ? $('studioAniListLang').value
    : ALLOWED_ANILIST_TITLE_LANGS.has(settings?.anilistTitleLanguage)
    ? settings.anilistTitleLanguage
    : 'romaji';
  const allowAutoTitle = $('studioAutoFetchTitle')
    ? $('studioAutoFetchTitle').checked
    : settings?.autoFetchTitle !== false;
  const displayTitle =
    allowAutoTitle && media.anilistTitles
      ? pickAniListTitleClient(media.anilistTitles, lang, cleanedRaw) || cleanedRaw
      : cleanedRaw;
  const candidateSeries = [
    media.rawTitle,
    cleanedRaw,
    displayTitle,
    media.anilistTitles?.romaji,
    media.anilistTitles?.english,
    media.anilistTitles?.native,
    ...(Array.isArray(media.anilistSynonyms) ? media.anilistSynonyms : []),
  ].filter(Boolean);
  const rawEp = media.rawEpisodeTitle !== undefined ? media.rawEpisodeTitle : media.episodeTitle || '';
  const displayEpTitle = cleanEpisodeTitleClient(rawEp, media.episode || '', candidateSeries);
  return {
    ...media,
    title: displayTitle,
    episodeTitle: displayEpTitle,
  };
}

let lastFailedLargeImgSrc = '';
let lastFailedSmallImgSrc = '';
let lastFailedAvatarSrc = '';

$('dcLargeImg')?.addEventListener('error', () => {
  lastFailedLargeImgSrc = $('dcLargeImg')?.getAttribute('src') || '';
  if ($('dcLargeImg')) $('dcLargeImg').hidden = true;
  if ($('dcLargeFallback')) $('dcLargeFallback').hidden = false;
});
$('dcSmallImg')?.addEventListener('error', () => {
  lastFailedSmallImgSrc = $('dcSmallImg')?.getAttribute('src') || '';
  if ($('dcSmallImg')) $('dcSmallImg').hidden = true;
});
$('dcAvatarImg')?.addEventListener('error', () => {
  lastFailedAvatarSrc = $('dcAvatarImg')?.getAttribute('src') || '';
  if ($('dcAvatarImg')) $('dcAvatarImg').hidden = true;
  if ($('dcAvatarFallback')) $('dcAvatarFallback').hidden = false;
});

function formatSec(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function showFeedback(elId, msg, isError = false) {
  const el = $(elId);
  if (!el) return;
  el.textContent = msg;
  el.style.color = isError ? 'var(--danger)' : '#16a34a';
  setTimeout(() => {
    if (el.textContent === msg) el.textContent = '';
  }, 3200);
}

function createSvgElement(width, height, viewBox, paths, fillMode = false) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('fill', fillMode ? 'currentColor' : 'none');
  if (fillMode) {
    svg.setAttribute('fill-rule', 'evenodd');
    svg.setAttribute('clip-rule', 'evenodd');
  } else {
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
  }
  svg.setAttribute('aria-hidden', 'true');
  paths.forEach((d) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
  });
  return svg;
}

function createTrashIconSvg() {
  return createSvgElement(15, 15, '0 0 24 24', [
    'M3 6h18',
    'M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6',
    'M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2',
  ]);
}

function createAllowIconSvg() {
  return createSvgElement(11, 12, '0 0 267 308', [FAVORITE_LOGO_PATH], true);
}

function createBlockIconSvg() {
  const svg = createSvgElement(12, 12, '0 0 24 24', ['m4.9 4.9 14.2 14.2']);
  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  circle.setAttribute('cx', '12');
  circle.setAttribute('cy', '12');
  circle.setAttribute('r', '10');
  svg.prepend(circle);
  return svg;
}

function createPencilIconSvg() {
  return createSvgElement(14, 14, '0 0 24 24', [
    'M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z',
    'm15 5 4 4',
  ]);
}

function createCheckIconSvg() {
  return createSvgElement(14, 14, '0 0 24 24', ['M20 6 9 17l-5-5']);
}

function createCloseIconSvg() {
  return createSvgElement(14, 14, '0 0 24 24', ['M18 6 6 18', 'm6 6 12 12']);
}

function renderPlatformBadge(platformKey) {
  const el = $('dcPlatformBadge');
  if (!el) return;
  const info = PLATFORM_META[platformKey];
  if (!info) {
    el.hidden = true;
    el.removeAttribute('title');
    el.removeAttribute('aria-label');
    el.replaceChildren();
    return;
  }
  const icon = createSvgElement(14, 14, '0 0 24 24', info.paths, true);
  el.title = info.label;
  el.setAttribute('aria-label', info.label);
  el.replaceChildren(icon);
  el.hidden = false;
}

function setButtonsPreview(items) {
  const container = $('dcButtons');
  container.replaceChildren();
  const normalized = (items || [])
    .map((item) =>
      typeof item === 'string'
        ? { label: item.trim(), url: '' }
        : { label: String(item?.label || '').trim(), url: String(item?.url || '').trim() }
    )
    .filter((item) => item.label.length > 0);

  if (normalized.length === 0) {
    container.hidden = true;
    return;
  }
  normalized.forEach(({ label, url }) => {
    const safeUrl = isSafeHttpUrl(url) ? url : '';
    const el = document.createElement(safeUrl ? 'a' : 'div');
    el.className = 'dc-btn-preview';
    el.textContent = label;
    if (safeUrl) {
      el.href = safeUrl;
      el.target = '_blank';
      el.rel = 'noopener noreferrer';
      el.title = safeUrl;
    }
    container.appendChild(el);
  });
  container.hidden = false;
}

// ---------------------------------------------------------------------------
// Custom Non-Native Dropdown Engine
// ---------------------------------------------------------------------------

const customSelectMap = new WeakMap();
const customSelectRegistry = new Set();

function closeAllCustomSelectMenus(exceptSelect = null) {
  customSelectRegistry.forEach((selectEl) => {
    if (!selectEl.isConnected) {
      const stale = customSelectMap.get(selectEl);
      if (stale?.menu?.parentElement === document.body) {
        stale.menu.remove();
      }
      customSelectRegistry.delete(selectEl);
      return;
    }
    if (selectEl === exceptSelect) return;
    const entry = customSelectMap.get(selectEl);
    if (!entry) return;
    entry.menu.hidden = true;
    if (entry.menu.parentElement === document.body) {
      entry.wrap.appendChild(entry.menu);
    }
    entry.trigger.classList.remove('open');
    entry.trigger.setAttribute('aria-expanded', 'false');
  });
}

function positionCustomSelectMenu(entry) {
  const rect = entry.trigger.getBoundingClientRect();
  const minW = Math.max(rect.width, entry.compact ? 156 : 160);
  const maxAllowedW = Math.max(140, window.innerWidth - 16);
  const menuW = Math.min(minW, maxAllowedW);
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - menuW - 8));

  entry.menu.style.minWidth = `${menuW}px`;
  entry.menu.style.maxWidth = `${maxAllowedW}px`;
  entry.menu.style.left = `${left}px`;

  const estHeight = Math.min(240, Math.max(40, entry.selectEl.options.length * 34 + 10));
  const spaceBelow = window.innerHeight - rect.bottom - 8;
  const spaceAbove = rect.top - 8;
  if (spaceBelow < estHeight && spaceAbove > spaceBelow) {
    entry.menu.style.top = 'auto';
    entry.menu.style.bottom = `${Math.max(8, window.innerHeight - rect.top + 4)}px`;
  } else {
    entry.menu.style.bottom = 'auto';
    entry.menu.style.top = `${Math.min(window.innerHeight - 48, rect.bottom + 4)}px`;
  }
}

function syncCustomSelect(selectEl) {
  const entry = customSelectMap.get(selectEl);
  if (!entry) return;
  const options = Array.from(selectEl.options || []);
  const selectedOpt = options.find((o) => o.value === selectEl.value) || options[0] || null;
  entry.valueSpan.textContent = selectedOpt ? selectedOpt.textContent : '';

  const ariaLabel =
    selectEl.getAttribute('aria-label') ||
    document.querySelector(`label[for="${selectEl.id}"]`)?.textContent?.trim() ||
    'Select option';
  entry.trigger.setAttribute('aria-label', ariaLabel);

  const buttons = options.map((opt) => {
    const isSelected = opt.value === selectEl.value;
    const item = document.createElement('button');
    item.type = 'button';
    item.className = `rp-select-option${isSelected ? ' selected' : ''}`;
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', isSelected ? 'true' : 'false');

    const text = document.createElement('span');
    text.textContent = opt.textContent;
    item.appendChild(text);

    if (isSelected) {
      const check = createSvgElement(13, 13, '0 0 24 24', ['M20 6L9 17l-5-5']);
      check.classList.add('rp-select-check');
      item.appendChild(check);
    }

    item.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const changed = selectEl.value !== opt.value;
      selectEl.value = opt.value;
      syncCustomSelect(selectEl);
      closeAllCustomSelectMenus();
      entry.trigger.focus();
      if (changed) {
        selectEl.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    return item;
  });

  entry.menu.replaceChildren(...buttons);
}

function syncAllCustomSelects() {
  customSelectRegistry.forEach((selectEl) => {
    if (selectEl.isConnected) syncCustomSelect(selectEl);
  });
}

function upgradeCustomSelect(selectEl, { compact = false } = {}) {
  if (!selectEl) return null;
  if (customSelectMap.has(selectEl)) {
    syncCustomSelect(selectEl);
    return customSelectMap.get(selectEl).wrap;
  }

  const wrap = document.createElement('div');
  wrap.className = `rp-select-wrap${compact ? ' compact' : ''}`;

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'rp-select-trigger';
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');

  const valueSpan = document.createElement('span');
  valueSpan.className = 'rp-select-value';

  const chevron = createSvgElement(14, 14, '0 0 24 24', ['M6 9l6 6 6-6']);
  chevron.classList.add('rp-select-chevron');

  trigger.append(valueSpan, chevron);

  const menu = document.createElement('div');
  menu.className = 'rp-select-menu';
  menu.setAttribute('role', 'listbox');
  menu.hidden = true;

  const parent = selectEl.parentNode;
  if (parent) {
    parent.insertBefore(wrap, selectEl);
  }
  selectEl.classList.add('rp-native-select');
  selectEl.tabIndex = -1;
  selectEl.setAttribute('aria-hidden', 'true');
  wrap.append(selectEl, trigger, menu);

  const entry = { selectEl, wrap, trigger, valueSpan, menu, compact };
  customSelectMap.set(selectEl, entry);
  customSelectRegistry.add(selectEl);
  syncCustomSelect(selectEl);

  const openMenu = () => {
    closeAllCustomSelectMenus(selectEl);
    syncCustomSelect(selectEl);
    document.body.appendChild(menu);
    menu.hidden = false;
    positionCustomSelectMenu(entry);
    trigger.classList.add('open');
    trigger.setAttribute('aria-expanded', 'true');
  };

  trigger.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (menu.hidden) {
      openMenu();
    } else {
      closeAllCustomSelectMenus();
    }
  });

  trigger.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (menu.hidden) {
        openMenu();
      } else if (e.key === 'Enter' || e.key === ' ') {
        closeAllCustomSelectMenus();
      }
    } else if (e.key === 'Escape') {
      closeAllCustomSelectMenus();
    }
  });

  selectEl.addEventListener('focus', () => trigger.focus());
  selectEl.addEventListener('change', () => syncCustomSelect(selectEl));

  return wrap;
}

document.addEventListener('click', (e) => {
  const target = e.target;
  if (
    target instanceof Element &&
    (target.closest('.rp-select-wrap') || target.closest('.rp-select-menu'))
  ) {
    return;
  }
  closeAllCustomSelectMenus();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeAllCustomSelectMenus();
  }
});

window.addEventListener('resize', () => closeAllCustomSelectMenus());
document.addEventListener(
  'scroll',
  (e) => {
    if (e.target instanceof Element && e.target.closest('.rp-select-menu')) return;
    closeAllCustomSelectMenus();
  },
  true
);

// ---------------------------------------------------------------------------
// Theme Management (System / Light / Dark)
// ---------------------------------------------------------------------------

function applyTheme(theme) {
  const resolved = ['light', 'dark'].includes(theme) ? theme : 'system';
  if (resolved === 'system') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', resolved);
  }
  const labelMap = { system: 'System', light: 'Light', dark: 'Dark' };
  const btnLabel = $('themeToggleLabel');
  if (btnLabel) btnLabel.textContent = labelMap[resolved];
  const sel = $('connThemeSelect');
  if (sel && sel.value !== resolved) {
    sel.value = resolved;
    syncCustomSelect(sel);
  }
}

$('themeToggleBtn').addEventListener('click', () => {
  const order = ['system', 'light', 'dark'];
  const current = state.settings?.theme || 'system';
  const next = order[(order.indexOf(current) + 1) % order.length];
  applyTheme(next);
  saveSettingsPatch({ theme: next });
});

$('connThemeSelect').addEventListener('change', (e) => {
  const next = e.target.value;
  applyTheme(next);
  saveSettingsPatch({ theme: next });
});

// ---------------------------------------------------------------------------
// Tab & Topbar Mode Switcher Visibility
// ---------------------------------------------------------------------------

function syncSlidingIndicator(container, slider, activeSelector, animate = true) {
  if (!container || !slider || container.hidden) return;
  const activeEl = container.querySelector(activeSelector);
  if (!activeEl) return;
  const width = activeEl.offsetWidth;
  const left = activeEl.offsetLeft;
  if (width <= 0) return;
  const wasPositioned = container.classList.contains('has-slider');
  if (!animate || !wasPositioned) {
    container.classList.remove('slider-animated');
  } else {
    container.classList.add('slider-animated');
  }
  slider.style.width = `${width}px`;
  slider.style.transform = `translate3d(${left}px, 0, 0)`;
  container.classList.add('has-slider');
  if (!wasPositioned) {
    requestAnimationFrame(() => {
      container.classList.add('slider-animated');
    });
  }
}

function syncTabsSlider(animate = true) {
  const nav = document.querySelector('.tabs');
  syncSlidingIndicator(nav, $('tabsSlider'), '.tab-btn.active', animate);
}

function syncModeSwitcherSlider(animate = true) {
  const switcher = $('topbarModeSwitcher');
  syncSlidingIndicator(switcher, $('modeSwitcherSlider'), '.mode-pill.active', animate);
}

function syncFilterPillsSlider(animate = true) {
  const container = document.querySelector('.filter-pills');
  syncSlidingIndicator(container, $('filterPillsSlider'), '.filter-pill.active', animate);
}

function syncLegalTabsSlider(animate = true) {
  const container = document.querySelector('.legal-doc-tabs');
  syncSlidingIndicator(container, $('legalTabsSlider'), '.legal-tab-btn.active', animate);
}

function updateModeSwitcherVisibility(tabId) {
  const switcher = $('topbarModeSwitcher');
  if (!switcher) return;
  // Only display Auto Presence / Custom Presence mode switcher on Studio and Settings
  const wasHidden = switcher.hidden;
  const visible = tabId === 'studio' || tabId === 'connection';
  switcher.hidden = !visible;
  if (visible) {
    syncModeSwitcherSlider(!wasHidden);
  }
}

function switchTab(tabId) {
  closeAllCustomSelectMenus();
  state.activeTab = tabId;
  document.querySelectorAll('.tab-btn').forEach((b) => {
    const active = b.dataset.tab === tabId;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  syncTabsSlider(true);
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    const active = panel.id === `tab-${tabId}`;
    panel.hidden = !active;
    panel.classList.toggle('active', active);
  });
  updateModeSwitcherVisibility(tabId);
  if (tabId === 'scraper') {
    syncFilterPillsSlider(false);
    refreshOpenTabs();
  } else if (tabId === 'connection') {
    loadAvailableVersions();
  }
}

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

$('stepTokenShortcut').addEventListener('click', () => switchTab('connection'));
$('stepModeShortcut').addEventListener('click', () => switchTab('studio'));

// ---------------------------------------------------------------------------
// Live Discord Card Preview
// ---------------------------------------------------------------------------

const EMPTY_CUSTOM_PRESENCE = {
  type: 3,
  streamUrl: '',
  name: '',
  platform: '',
  details: '',
  detailsUrl: '',
  state: '',
  stateUrl: '',
  largeImageUrl: '',
  largeImageText: '',
  largeImageLinkUrl: '',
  smallImageUrl: '',
  smallImageText: '',
  timestampMode: 'elapsed',
  countdownMinutes: 24,
  button1Label: '',
  button1Url: '',
  button2Label: '',
  button2Url: '',
};

function normalizeCustomPresetData(data) {
  const raw = data && typeof data === 'object' ? data : {};
  const type = Number(raw.type ?? 3);
  const platform = PLATFORM_META[raw.platform] ? raw.platform : '';
  return {
    ...EMPTY_CUSTOM_PRESENCE,
    type,
    streamUrl: String(raw.streamUrl || '').trim(),
    name: type === 0 && platform ? '' : String(raw.name || '').trim(),
    platform,
    details: String(raw.details || '').trim(),
    detailsUrl: String(raw.detailsUrl || '').trim(),
    state: String(raw.state || '').trim(),
    stateUrl: String(raw.stateUrl || '').trim(),
    largeImageUrl: String(raw.largeImageUrl || '').trim(),
    largeImageText: String(raw.largeImageText || '').trim(),
    largeImageLinkUrl: String(raw.largeImageLinkUrl || '').trim(),
    smallImageUrl: String(raw.smallImageUrl || '').trim(),
    smallImageText: String(raw.smallImageText || '').trim(),
    timestampMode: raw.timestampMode || 'elapsed',
    countdownMinutes: Number(raw.countdownMinutes || 24),
    button1Label: String(raw.button1Label || '').trim(),
    button1Url: String(raw.button1Url || '').trim(),
    button2Label: String(raw.button2Label || '').trim(),
    button2Url: String(raw.button2Url || '').trim(),
  };
}

function doesPresetMatchCustom(presetData, activeCustom) {
  if (!presetData || !activeCustom) return false;
  const a = normalizeCustomPresetData(presetData);
  const b = normalizeCustomPresetData(activeCustom);
  return (
    a.type === b.type &&
    a.streamUrl === b.streamUrl &&
    a.name === b.name &&
    a.platform === b.platform &&
    a.details === b.details &&
    a.detailsUrl === b.detailsUrl &&
    a.state === b.state &&
    a.stateUrl === b.stateUrl &&
    a.largeImageUrl === b.largeImageUrl &&
    a.smallImageUrl === b.smallImageUrl &&
    a.timestampMode === b.timestampMode &&
    a.button1Label === b.button1Label &&
    a.button1Url === b.button1Url &&
    a.button2Label === b.button2Label &&
    a.button2Url === b.button2Url
  );
}

function syncPlatformActivityNameInputs() {
  ['autoActivityName', 'connAutoActivityName'].forEach((id) => {
    const el = $(id);
    if (el) {
      el.disabled = false;
      el.placeholder = 'Auto-detect site name (or leave blank)';
    }
  });

  const customNameEl = $('customName');
  if (customNameEl) {
    const customType = Number($('studioActivityType')?.value ?? 3);
    const customPlat = $('customActivityPlatform')?.value || '';
    const isPlayingWithPlatform = customType === 0 && Boolean(PLATFORM_META[customPlat]);
    customNameEl.disabled = isPlayingWithPlatform;
    if (isPlayingWithPlatform) {
      customNameEl.value = '';
      customNameEl.placeholder = `Locked (${PLATFORM_META[customPlat].label})`;
    } else {
      customNameEl.placeholder = 'Optional (leave blank for none)';
    }
  }
}

function getStudioCustomDraft() {
  const existingStart = state.settings?.customPresence?.customStartTimestamp || Date.now();
  const type = Number($('studioActivityType').value);
  const rawPlatform = $('customActivityPlatform').value || '';
  const platform = PLATFORM_META[rawPlatform] ? rawPlatform : '';
  const isNameLocked = type === 0 && Boolean(platform);
  return {
    type,
    streamUrl: $('customStreamUrl').value.trim(),
    name: isNameLocked ? '' : $('customName').value.trim(),
    platform,
    details: $('customDetails').value.trim(),
    detailsUrl: $('customDetailsUrl').value.trim(),
    state: $('customState').value.trim(),
    stateUrl: $('customStateUrl') ? $('customStateUrl').value.trim() : '',
    largeImageUrl: $('customLargeImg').value.trim(),
    largeImageText: $('customLargeText').value.trim(),
    largeImageLinkUrl: $('customLargeLinkUrl').value.trim(),
    smallImageUrl: $('customSmallImg').value.trim(),
    smallImageText: $('customSmallText').value.trim(),
    timestampMode: $('customTimestampMode').value,
    customStartTimestamp: existingStart,
    countdownMinutes: Number($('customCountdownMins').value || 24),
    button1Label: $('customBtn1Label').value.trim(),
    button1Url: $('customBtn1Url').value.trim(),
    button2Label: $('customBtn2Label').value.trim(),
    button2Url: $('customBtn2Url').value.trim(),
  };
}

function setLineLinkPreview(elId, text, linkUrl) {
  const el = $(elId);
  if (!el) return;
  const safeHref = isSafeHttpUrl(linkUrl) ? linkUrl.trim() : '';
  if (safeHref && text) {
    const a = document.createElement('a');
    a.className = 'dc-title-link';
    a.href = safeHref;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.title = safeHref;
    a.textContent = text;
    el.replaceChildren(a);
  } else {
    el.textContent = text;
  }
}

function setTitlePreview(text, linkUrl) {
  setLineLinkPreview('dcTitle', text, linkUrl);
}

function setLargeImageLink(linkUrl, tooltip) {
  const linkEl = $('dcLargeLink');
  if (!linkEl) return;
  const safeHref = isSafeHttpUrl(linkUrl) ? linkUrl.trim() : '';
  if (safeHref) {
    linkEl.href = safeHref;
    linkEl.title = tooltip || safeHref;
  } else {
    linkEl.removeAttribute('href');
    linkEl.removeAttribute('title');
  }
}

function resolveAutoPreviewVerb(settings, media) {
  const domPref = $('autoActivityType')?.value;
  const pref = ['auto', 'watching', 'listening'].includes(domPref)
    ? domPref
    : ['auto', 'watching', 'listening'].includes(settings?.autoActivityType)
    ? settings.autoActivityType
    : 'auto';
  if (pref === 'listening') return 'Listening to';
  if (pref === 'watching') return 'Watching';
  return media?.mediaType === 'audio' ? 'Listening to' : 'Watching';
}

function getStatusVerbLabel(settings, media) {
  return resolveAutoPreviewVerb(settings, media) === 'Listening to' ? 'Listening' : 'Watching';
}

function renderDiscordPreview() {
  const settings = state.settings;
  const status = state.status;
  if (!settings) return;

  if (status?.user) {
    $('dcDisplayName').textContent = status.user.globalName || status.user.username;
    $('dcUsername').textContent = status.user.username;
    const avatarUrl = isSafeHttpUrl(status.user.avatar) ? status.user.avatar.trim() : '';
    if (avatarUrl && avatarUrl !== lastFailedAvatarSrc) {
      if ($('dcAvatarImg').getAttribute('src') !== avatarUrl) {
        $('dcAvatarImg').src = avatarUrl;
      }
      $('dcAvatarImg').hidden = false;
      $('dcAvatarFallback').hidden = true;
    } else {
      $('dcAvatarImg').hidden = true;
      $('dcAvatarFallback').hidden = false;
      $('dcAvatarFallback').textContent = (status.user.username || 'R')[0].toUpperCase();
    }
  } else {
    $('dcDisplayName').textContent = 'Discord User';
    $('dcUsername').textContent = 'represence';
    $('dcAvatarImg').hidden = true;
    $('dcAvatarFallback').hidden = false;
    $('dcAvatarFallback').textContent = 'R';
  }

  const isCustom = settings.mode === 'custom';
  $('previewModeTag').textContent = isCustom ? 'Custom Presence' : 'Auto Presence';

  const bannerEl = document.querySelector('.discord-banner');

  if (isCustom) {
    const draft = getStudioCustomDraft();
    const verb = ACTIVITY_VERBS[draft.type] || 'Watching';
    const isStream = draft.type === 1;
    $('dcStatusBadge').dataset.type = isStream ? 'streaming' : 'online';
    if (bannerEl) bannerEl.classList.toggle('streaming', isStream);
    const kickerName = draft.name;
    $('dcActivityKicker').textContent = kickerName ? `${verb} ${kickerName}` : verb;
    renderPlatformBadge(draft.platform);

    setTitlePreview(draft.details || (draft.state ? '\u00A0' : ''), draft.details ? draft.detailsUrl : '');
    $('dcTitle').hidden = !draft.details && !draft.state;
    setLineLinkPreview('dcDetails', draft.state || '', draft.state ? draft.stateUrl : '');
    $('dcDetails').hidden = !draft.state;
    $('dcState').textContent = '';
    $('dcState').hidden = true;

    setLargeImageLink(draft.largeImageLinkUrl, draft.largeImageText);
    const customLargeUrl = isSafeHttpUrl(draft.largeImageUrl) ? draft.largeImageUrl.trim() : '';
    if (customLargeUrl && customLargeUrl !== lastFailedLargeImgSrc) {
      if ($('dcLargeImg').getAttribute('src') !== customLargeUrl) {
        $('dcLargeImg').src = customLargeUrl;
      }
      if (draft.largeImageText) {
        $('dcLargeImg').title = draft.largeImageText;
      } else {
        $('dcLargeImg').removeAttribute('title');
      }
      $('dcLargeImg').hidden = false;
      $('dcLargeFallback').hidden = true;
    } else {
      $('dcLargeImg').removeAttribute('title');
      $('dcLargeImg').hidden = true;
      $('dcLargeFallback').hidden = false;
    }

    const customSmallUrl = isSafeHttpUrl(draft.smallImageUrl) ? draft.smallImageUrl.trim() : '';
    if (customSmallUrl && customSmallUrl !== lastFailedSmallImgSrc) {
      if ($('dcSmallImg').getAttribute('src') !== customSmallUrl) {
        $('dcSmallImg').src = customSmallUrl;
      }
      $('dcSmallImg').title = draft.smallImageText || '';
      $('dcSmallImg').hidden = false;
    } else {
      $('dcSmallImg').hidden = true;
    }

    $('dcProgressWrap').hidden = true;
    if (draft.timestampMode === 'elapsed') {
      const elapsed = Math.max(0, Math.floor((Date.now() - draft.customStartTimestamp) / 1000));
      $('dcTimer').textContent = `${formatSec(elapsed)} elapsed`;
      $('dcTimer').hidden = false;
    } else if (draft.timestampMode === 'countdown') {
      $('dcTimer').textContent = `${formatSec(draft.countdownMinutes * 60)} left`;
      $('dcTimer').hidden = false;
    } else {
      $('dcTimer').hidden = true;
    }

    const buttons = [
      draft.button1Label ? { label: draft.button1Label, url: draft.button1Url } : null,
      draft.button2Label ? { label: draft.button2Label, url: draft.button2Url } : null,
    ].filter(Boolean);
    setButtonsPreview(buttons);
    return;
  }

  $('dcStatusBadge').dataset.type = 'online';
  if (bannerEl) bannerEl.classList.remove('streaming');
  const media = resolveDisplayMediaClient(status?.activeMedia, settings);
  const platformKey = $('autoActivityPlatform').value || '';
  const customHeader = $('autoActivityName').value.trim();
  const detectedSite = (media?.siteName || '').trim();
  const headerName = customHeader || detectedSite;
  renderPlatformBadge(platformKey);

  const watchLinkEnabled = $('connWatchLinkEnabled')
    ? $('connWatchLinkEnabled').checked
    : settings.watchLinkEnabled !== false;
  const watchCustomUrl = ($('connWatchLinkUrl')?.value ?? settings.watchLinkUrl ?? '').trim();
  const watchBtnLabel =
    ($('connWatchButtonLabel')?.value ?? settings.watchButtonLabel ?? '').trim() || 'Watch Together';
  const showWatchBtnSetting = $('connShowWatchButton')
    ? $('connShowWatchButton').checked
    : settings.showWatchButton !== false;
  const linkTitleSetting = $('connLinkMediaTitle')
    ? $('connLinkMediaTitle').checked
    : settings.linkMediaTitle !== false;
  const linkCoverSetting = $('connLinkCoverImage')
    ? $('connLinkCoverImage').checked
    : settings.linkCoverImage !== false;

  const safeCustomWatchUrl = isSafeHttpUrl(watchCustomUrl) ? watchCustomUrl : '';
  const safeActiveMediaUrl = isSafeHttpUrl(media?.pageUrl) ? media.pageUrl.trim() : '';
  const resolvedWatchUrl = watchLinkEnabled ? safeCustomWatchUrl || safeActiveMediaUrl : '';

  const autoVerb = resolveAutoPreviewVerb(settings, media);
  const browseVerbText = autoVerb === 'Listening to' ? 'listen to' : 'watch';

  // Browsing / non-playback preview
  if (media?.isBrowsing && !media?.hasVideo) {
    $('dcActivityKicker').textContent = headerName ? `Playing ${headerName}` : 'Playing';
    setTitlePreview('Browsing catalog', linkTitleSetting ? safeActiveMediaUrl : '');
    $('dcTitle').hidden = false;
    $('dcDetails').textContent = detectedSite
      ? `Looking for something to ${browseVerbText} on ${detectedSite}`
      : `Looking for something to ${browseVerbText}`;
    $('dcDetails').hidden = false;
    $('dcState').textContent = '';
    $('dcState').hidden = true;
    setLargeImageLink(
      linkCoverSetting && safeActiveMediaUrl ? safeActiveMediaUrl : '',
      linkCoverSetting && safeActiveMediaUrl ? detectedSite || safeActiveMediaUrl : ''
    );
    const browseCoverUrl = isSafeHttpUrl(
      media.coverUrl || media.tabLogoUrl || media.tabFaviconUrl
    )
      ? (media.coverUrl || media.tabLogoUrl || media.tabFaviconUrl).trim()
      : '';
    if (browseCoverUrl && browseCoverUrl !== lastFailedLargeImgSrc) {
      if ($('dcLargeImg').getAttribute('src') !== browseCoverUrl) {
        $('dcLargeImg').src = browseCoverUrl;
      }
      if (detectedSite || media.title) {
        $('dcLargeImg').title = detectedSite || media.title;
      } else {
        $('dcLargeImg').removeAttribute('title');
      }
      $('dcLargeImg').hidden = false;
      $('dcLargeFallback').hidden = true;
    } else {
      $('dcLargeImg').removeAttribute('title');
      $('dcLargeImg').hidden = true;
      $('dcLargeFallback').hidden = false;
    }
    $('dcSmallImg').hidden = true;
    $('dcProgressWrap').hidden = true;
    $('dcTimer').hidden = true;
    setButtonsPreview(
      settings.applicationId && showWatchBtnSetting && safeActiveMediaUrl
        ? [{ label: 'Open Page', url: safeActiveMediaUrl }]
        : []
    );
    return;
  }

  $('dcActivityKicker').textContent = headerName ? `${autoVerb} ${headerName}` : autoVerb;

  if (media?.title) {
    setTitlePreview(media.title, linkTitleSetting ? resolvedWatchUrl : '');
    $('dcTitle').hidden = false;
    setLargeImageLink(
      linkCoverSetting ? resolvedWatchUrl : '',
      linkCoverSetting && resolvedWatchUrl ? media.title || resolvedWatchUrl : ''
    );
    const pausedMode = $('studioPausedTsMode').value || settings.pausedTimestampMode || 'hide';
    const hasRawDuration = Number.isFinite(media.duration) && media.duration > 0;
    const hasDuration = (settings.showProgressBar || (media.isPaused && pausedMode === 'discord')) && hasRawDuration;
    let descPart = '';
    if (media.episode) {
      const epTitle = media.episodeTitle ? ` - ${media.episodeTitle}` : '';
      descPart = `Episode ${media.episode}${epTitle}`;
    } else if (media.episodeTitle) {
      descPart = media.episodeTitle;
    }

    let stateText = descPart;
    if (media.isPaused) {
      if (pausedMode === 'line2') {
        let timePart = '';
        if (hasRawDuration) {
          timePart = `${formatSec(media.currentTime)} - ${formatSec(media.duration)}`;
        } else if (Number.isFinite(media.currentTime) && media.currentTime > 0) {
          timePart = formatSec(media.currentTime);
        }
        const combined = [descPart, timePart].filter(Boolean).join(' · ');
        stateText = combined ? `${combined} (Paused)` : '(Paused)';
      } else {
        stateText = descPart ? `${descPart} (Paused)` : 'Paused';
      }
    }
    $('dcDetails').textContent = stateText;
    $('dcDetails').hidden = !stateText;
    $('dcState').textContent = '';
    $('dcState').hidden = true;

    const mediaCoverUrl = isSafeHttpUrl(
      media.coverUrl || media.tabLogoUrl || media.tabFaviconUrl
    )
      ? (media.coverUrl || media.tabLogoUrl || media.tabFaviconUrl).trim()
      : '';
    if (mediaCoverUrl && mediaCoverUrl !== lastFailedLargeImgSrc) {
      if ($('dcLargeImg').getAttribute('src') !== mediaCoverUrl) {
        $('dcLargeImg').src = mediaCoverUrl;
      }
      $('dcLargeImg').hidden = false;
      $('dcLargeFallback').hidden = true;
    } else {
      $('dcLargeImg').hidden = true;
      $('dcLargeFallback').hidden = false;
    }
    $('dcSmallImg').hidden = true;

    const pausedElapsedSec = media.isPaused
      ? Math.max(0, Math.floor((Date.now() - (media.pausedAt || media.updatedAt || Date.now())) / 1000))
      : 0;

    if (media.isPaused && pausedMode === 'line2') {
      $('dcProgressWrap').hidden = true;
      $('dcTimer').hidden = true;
    } else if (media.isPaused && pausedMode === 'hide') {
      $('dcProgressWrap').hidden = true;
      $('dcTimer').textContent = `${formatSec(pausedElapsedSec)} elapsed`;
      $('dcTimer').hidden = false;
    } else if (hasDuration) {
      const displayTime = media.isPaused
        ? Math.min(media.duration, Math.max(0, (media.currentTime || 0) + pausedElapsedSec))
        : media.currentTime || 0;
      const pct = Math.min(100, Math.max(0, (displayTime / media.duration) * 100));
      $('dcElapsedLabel').textContent = formatSec(displayTime);
      $('dcTotalLabel').textContent = formatSec(media.duration);
      $('dcProgressFill').style.width = `${pct.toFixed(1)}%`;
      $('dcProgressWrap').hidden = false;
      $('dcTimer').hidden = true;
    } else {
      $('dcProgressWrap').hidden = true;
      const elapsedSec = media.isPaused
        ? Math.max(0, Math.floor((media.currentTime || 0) + pausedElapsedSec))
        : Math.max(0, Math.floor((Date.now() - (media.startedAt || Date.now())) / 1000));
      $('dcTimer').textContent = `${formatSec(elapsedSec)} elapsed`;
      $('dcTimer').hidden = false;
    }

    setButtonsPreview(
      showWatchBtnSetting && resolvedWatchUrl ? [{ label: watchBtnLabel, url: resolvedWatchUrl }] : []
    );
  } else {
    const idleLinkUrl = watchLinkEnabled ? safeCustomWatchUrl : '';
    setTitlePreview('Re:ZERO -Starting Life in Another World-', linkTitleSetting ? idleLinkUrl : '');
    $('dcTitle').hidden = false;
    setLargeImageLink(linkCoverSetting ? idleLinkUrl : '', idleLinkUrl);
    $('dcDetails').textContent = 'Episode 15 - The Outside of Madness';
    $('dcDetails').hidden = false;
    $('dcState').textContent = 'Open a supported media tab to start';
    $('dcState').hidden = false;
    $('dcLargeImg').hidden = true;
    $('dcLargeFallback').hidden = false;
    $('dcSmallImg').hidden = true;
    $('dcProgressWrap').hidden = false;
    $('dcElapsedLabel').textContent = '08:14';
    $('dcTotalLabel').textContent = '24:00';
    $('dcProgressFill').style.width = '34%';
    $('dcTimer').hidden = true;
    setButtonsPreview(
      watchLinkEnabled && showWatchBtnSetting
        ? [{ label: watchBtnLabel, url: idleLinkUrl }]
        : []
    );
  }
}

function renderDetectedMediaBox(status) {
  const media = resolveDisplayMediaClient(status?.activeMedia, state.settings);
  if (media?.isBrowsing && !media?.hasVideo) {
    $('detectedTitleVal').textContent = media.siteName || 'Catalog Page';
    $('detectedEpVal').textContent = 'Browsing catalog';
    $('detectedEpVal').classList.remove('muted');
    $('detectedUrlVal').textContent = media.pageUrl || '—';
  } else if (media?.title) {
    $('detectedTitleVal').textContent = media.title;
    const hasDur = Number.isFinite(media.duration) && media.duration > 0;
    const epDesc = media.episode
      ? `Episode ${media.episode}${media.episodeTitle ? ` - ${media.episodeTitle}` : ''}`
      : media.episodeTitle || '';
    if (media.isPaused) {
      const tPart = hasDur
        ? `${formatSec(media.currentTime)} - ${formatSec(media.duration)}`
        : Number.isFinite(media.currentTime) && media.currentTime > 0
        ? formatSec(media.currentTime)
        : '';
      const combined = [epDesc, tPart].filter(Boolean).join(' · ');
      $('detectedEpVal').textContent = combined ? `${combined} (Paused)` : '(Paused)';
    } else {
      $('detectedEpVal').textContent = epDesc || 'Playing';
    }
    $('detectedEpVal').classList.remove('muted');
    $('detectedUrlVal').textContent = media.pageUrl || '—';
  } else {
    $('detectedTitleVal').textContent = 'Waiting for active media tab...';
    $('detectedEpVal').textContent = 'Open a supported site or play a browser video';
    $('detectedEpVal').classList.add('muted');
    $('detectedUrlVal').textContent = '—';
  }
}

// ---------------------------------------------------------------------------
// Site Filtering (All Sites / Whitelist / Blocklist + Search + Add Modal)
// ---------------------------------------------------------------------------

function isDetectAllSitesEnabled(scraper) {
  if (typeof scraper?.detectAllSites === 'boolean') {
    return scraper.detectAllSites;
  }
  return scraper?.domainMode === 'all' || scraper?.domainMode === 'blocklist';
}

function formatReadablePattern(raw) {
  let clean = String(raw || '').trim().toLowerCase().replace(/\s+/g, '');
  if (!clean) return '';
  if (/^(?:chrome|chrome-extension|edge|brave):\/\//i.test(clean)) {
    return clean;
  }
  if (!/^https?:\/\//i.test(clean)) {
    clean = clean.replace(/^www\./, '');
    if (!clean.includes('/') && !clean.endsWith('*')) {
      clean = `${clean}/*`;
    }
    return `https://${clean}`;
  }
  return clean.replace(/^https?:\/\/www\./i, 'https://');
}

function matchesSitePatternClient(rawUrlOrHost, rawPattern) {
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

function getTabRuleStatus(tabUrl, scraper) {
  const allowList = Array.isArray(scraper?.allowlistDomains) ? scraper.allowlistDomains : [];
  const blockList = Array.isArray(scraper?.blocklistDomains) ? scraper.blocklistDomains : [];
  const excludeHomes = Array.isArray(scraper?.excludeHomeDomains) ? scraper.excludeHomeDomains : [];

  const isBlocked = blockList.some((p) => matchesSitePatternClient(tabUrl, p));
  const isAllowed = allowList.some((p) => matchesSitePatternClient(tabUrl, p));
  const isHomeExcluded = excludeHomes.some((p) => matchesSitePatternClient(tabUrl, p));
  return { isBlocked, isAllowed, isHomeExcluded };
}

function toSiteWildcardPattern(rawTabUrl) {
  const lower = String(rawTabUrl || '').toLowerCase();
  if (lower.startsWith('chrome://extensions')) return 'chrome://extensions*';
  if (lower.startsWith('chrome-extension://')) return 'chrome-extension://*';
  try {
    const u = new URL(rawTabUrl);
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    return host ? `https://${host}/*` : formatReadablePattern(rawTabUrl);
  } catch {
    return formatReadablePattern(rawTabUrl);
  }
}

function updateModalConfirmButton() {
  const btn = $('confirmAddSiteModalBtn');
  if (!btn) return;
  const tabCount = state.selectedModalTabIds.size;
  const typedCount = ($('modalSiteUrlInput')?.value || '')
    .split(',')
    .map(formatReadablePattern)
    .filter(Boolean).length;
  const total = tabCount + typedCount;
  btn.textContent = total > 1 ? `Add ${total} Sites` : 'Add Site';
}

function renderOpenTabsList() {
  const container = $('openTabsContainer');
  if (!container) return;
  container.replaceChildren();

  const tabs = Array.isArray(state.openTabs) ? state.openTabs : [];
  const scraper = getCurrentScraper();

  if (tabs.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'domain-empty';
    empty.textContent = 'No open browser website tabs found. Open a tab and click Refresh Tabs.';
    container.appendChild(empty);
    updateModalConfirmButton();
    return;
  }

  tabs.forEach((tab) => {
    const isSelected = state.selectedModalTabIds.has(tab.id);
    const row = document.createElement('label');
    row.className = `open-tab-item${isSelected ? ' selected' : ''}`;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'open-tab-check';
    checkbox.checked = isSelected;
    checkbox.setAttribute('aria-label', `Select ${tab.title || tab.url}`);
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) {
        state.selectedModalTabIds.add(tab.id);
      } else {
        state.selectedModalTabIds.delete(tab.id);
      }
      row.classList.toggle('selected', checkbox.checked);
      const errEl = $('modalSiteError');
      if (errEl) errEl.hidden = true;
      updateModalConfirmButton();
    });

    const left = document.createElement('div');
    left.className = 'open-tab-left';

    const iconBox = document.createElement('div');
    iconBox.className = 'open-tab-favicon';
    if (isSafeHttpUrl(tab.favIconUrl)) {
      const img = document.createElement('img');
      img.src = tab.favIconUrl;
      img.alt = '';
      img.addEventListener('error', () => {
        iconBox.textContent = (tab.title || 'W')[0].toUpperCase();
      });
      iconBox.appendChild(img);
    } else {
      iconBox.textContent = (tab.title || 'W')[0].toUpperCase();
    }

    const meta = document.createElement('div');
    meta.className = 'open-tab-meta';

    const titleRow = document.createElement('div');
    titleRow.className = 'open-tab-title-row';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'open-tab-title';
    titleSpan.textContent = tab.title || 'Untitled Tab';
    titleRow.appendChild(titleSpan);

    if (tab.isHome) {
      const homeBadge = document.createElement('span');
      homeBadge.className = 'domain-badge idle';
      homeBadge.textContent = 'Home tab';
      titleRow.appendChild(homeBadge);
    }

    const ruleStatus = getTabRuleStatus(tab.url, scraper);
    if (ruleStatus.isBlocked) {
      const b = document.createElement('span');
      b.className = 'domain-badge block';
      b.textContent = 'Blocked';
      titleRow.appendChild(b);
    } else if (ruleStatus.isAllowed) {
      const a = document.createElement('span');
      a.className = 'domain-badge allow';
      a.textContent = ruleStatus.isHomeExcluded ? 'Whitelisted (No Home)' : 'Whitelisted';
      titleRow.appendChild(a);
    }

    const urlDiv = document.createElement('div');
    urlDiv.className = 'open-tab-url mono';
    urlDiv.textContent = tab.url;

    meta.append(titleRow, urlDiv);
    left.append(checkbox, iconBox, meta);

    const patternChip = document.createElement('span');
    patternChip.className = 'open-tab-pattern-chip mono';
    patternChip.textContent = toSiteWildcardPattern(tab.url);

    row.append(left, patternChip);
    container.appendChild(row);
  });

  updateModalConfirmButton();
}

async function refreshOpenTabs() {
  try {
    const res = await chrome.runtime.sendMessage({ type: 'GET_OPEN_TABS' });
    if (res?.ok && Array.isArray(res.tabs)) {
      state.openTabs = res.tabs;
      const validIds = new Set(res.tabs.map((t) => t.id));
      state.selectedModalTabIds.forEach((id) => {
        if (!validIds.has(id)) state.selectedModalTabIds.delete(id);
      });
    } else {
      state.openTabs = [];
    }
  } catch {
    state.openTabs = [];
  }
  renderOpenTabsList();
}

function renderDomainFilter(scraper) {
  const safeScraper = scraper || getCurrentScraper();
  const detectAllSites = isDetectAllSitesEnabled(safeScraper);
  const filterBlocklist = safeScraper.filterBlocklist !== false;
  const activeFilter = state.siteFilter || 'all';
  const allowlist = Array.isArray(safeScraper.allowlistDomains) ? safeScraper.allowlistDomains : [];
  const blocklist = Array.isArray(safeScraper.blocklistDomains) ? safeScraper.blocklistDomains : [];
  const excludeHomeDomains = Array.isArray(safeScraper.excludeHomeDomains) ? safeScraper.excludeHomeDomains : [];
  const query = (state.domainSearch || '').trim().toLowerCase();

  const detectAllBtn = $('toggleDetectAllSitesBtn');
  if (detectAllBtn) {
    detectAllBtn.classList.toggle('active', detectAllSites);
    detectAllBtn.setAttribute('aria-pressed', detectAllSites ? 'true' : 'false');
  }
  const detectAllLabel = $('toggleDetectAllSitesLabel');
  if (detectAllLabel) {
    detectAllLabel.textContent = detectAllSites ? 'All Sites: ON' : 'All Sites: OFF';
  }
  if ($('scraperFilterBlocklist')) {
    $('scraperFilterBlocklist').checked = filterBlocklist;
  }

  document.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.classList.toggle('active', (btn.dataset.siteFilter || 'all') === activeFilter);
  });
  syncFilterPillsSlider(true);

  if (detectAllSites) {
    $('domainModeDesc').textContent = filterBlocklist
      ? 'Detect All Sites is ON — detection runs on every site except entries in Blocklist.'
      : 'Detect All Sites is ON — detection runs on every site (Blocklist filtering is off).';
  } else {
    $('domainModeDesc').textContent = filterBlocklist
      ? 'Whitelist active (All Sites OFF) — detection runs only on Whitelist entries (excluding Blocklist).'
      : 'Whitelist active (All Sites OFF) — detection runs only on Whitelist entries (Blocklist filtering is off).';
  }

  const container = $('domainListContainer');
  container.replaceChildren();

  let visibleEntries = [];
  if (activeFilter === 'allowlist') {
    visibleEntries = allowlist.map((domain, index) => ({ domain, index, listType: 'allowlist' }));
  } else if (activeFilter === 'blocklist') {
    visibleEntries = blocklist.map((domain, index) => ({ domain, index, listType: 'blocklist' }));
  } else {
    visibleEntries = [
      ...blocklist.map((domain, index) => ({ domain, index, listType: 'blocklist' })),
      ...allowlist.map((domain, index) => ({ domain, index, listType: 'allowlist' })),
    ];
  }

  if (query) {
    visibleEntries = visibleEntries.filter((entry) =>
      entry.domain.toLowerCase().includes(query)
    );
  }

  if (visibleEntries.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'domain-empty';
    if (query) {
      empty.textContent = `No sites matching "${state.domainSearch}".`;
    } else if (activeFilter === 'blocklist') {
      empty.textContent = 'No blocked sites yet. Click "Add Site" to enter a URL or pick from open tabs.';
    } else if (activeFilter === 'allowlist') {
      empty.textContent = 'No whitelisted sites yet. Click "Add Site" to enter a URL or pick from open tabs.';
    } else {
      empty.textContent = 'No site rules configured yet. Click "Add Site" to enter a URL or pick from open tabs.';
    }
    container.appendChild(empty);
    return;
  }

  let inlineInputToFocus = null;

  async function switchDomainList(domain, index, fromListType) {
    const current = getCurrentScraper();
    const curAllow = Array.isArray(current.allowlistDomains) ? [...current.allowlistDomains] : [];
    const curBlock = Array.isArray(current.blocklistDomains) ? [...current.blocklistDomains] : [];
    const curExcludeHome = Array.isArray(current.excludeHomeDomains) ? [...current.excludeHomeDomains] : [];
    const nextScraper = { ...current };

    if (fromListType === 'blocklist') {
      nextScraper.blocklistDomains = curBlock.filter((_, idx) => idx !== index);
      nextScraper.allowlistDomains = Array.from(new Set([domain, ...curAllow]));
    } else {
      nextScraper.allowlistDomains = curAllow.filter((_, idx) => idx !== index);
      nextScraper.blocklistDomains = Array.from(new Set([domain, ...curBlock]));
      nextScraper.excludeHomeDomains = curExcludeHome.filter((d) => d !== domain);
    }

    if (state.editingDomainKey === `${fromListType}:${domain}`) {
      state.editingDomainKey = null;
      state.editingDomainDraft = '';
    }

    await saveSettingsPatch({ scraper: nextScraper });
    showFeedback(
      'scraperSaveMsg',
      fromListType === 'blocklist' ? `Moved ${domain} to Whitelist` : `Moved ${domain} to Blocklist`
    );
  }

  async function commitInlineDomainEdit(oldDomain, index, listType, rawNextVal, inputEl) {
    const nextDomain = formatReadablePattern(rawNextVal);
    if (!nextDomain) {
      showFeedback('scraperSaveMsg', 'Enter a valid site address', true);
      if (inputEl) inputEl.focus();
      return;
    }

    state.editingDomainKey = null;
    state.editingDomainDraft = '';

    if (nextDomain === oldDomain) {
      renderDomainFilter(getCurrentScraper());
      return;
    }

    const current = getCurrentScraper();
    const curAllow = Array.isArray(current.allowlistDomains) ? [...current.allowlistDomains] : [];
    const curBlock = Array.isArray(current.blocklistDomains) ? [...current.blocklistDomains] : [];
    const curExcludeHome = Array.isArray(current.excludeHomeDomains) ? [...current.excludeHomeDomains] : [];
    const nextScraper = { ...current };

    if (listType === 'blocklist') {
      const updated = curBlock.map((d, idx) => (idx === index ? nextDomain : d));
      nextScraper.blocklistDomains = Array.from(new Set(updated));
      nextScraper.allowlistDomains = curAllow.filter((d) => d !== nextDomain);
      nextScraper.excludeHomeDomains = curExcludeHome.filter((d) => d !== nextDomain);
    } else {
      const updated = curAllow.map((d, idx) => (idx === index ? nextDomain : d));
      nextScraper.allowlistDomains = Array.from(new Set(updated));
      nextScraper.blocklistDomains = curBlock.filter((d) => d !== nextDomain);
      if (curExcludeHome.includes(oldDomain)) {
        nextScraper.excludeHomeDomains = Array.from(
          new Set(curExcludeHome.map((d) => (d === oldDomain ? nextDomain : d)))
        );
      }
    }

    await saveSettingsPatch({ scraper: nextScraper });
    showFeedback('scraperSaveMsg', `Updated address to ${nextDomain}`);
  }

  visibleEntries.forEach(({ domain, index, listType }) => {
    const rowKey = `${listType}:${domain}`;
    const isEditing = state.editingDomainKey === rowKey;

    const row = document.createElement('div');
    row.className = 'domain-item';

    const left = document.createElement('div');
    left.className = 'domain-item-left';

    let inlineInput = null;
    if (isEditing) {
      inlineInput = document.createElement('input');
      inlineInput.type = 'text';
      inlineInput.className = 'domain-inline-input mono';
      inlineInput.value = state.editingDomainDraft ?? domain;
      inlineInput.setAttribute('aria-label', `Edit address ${domain}`);
      inlineInput.addEventListener('input', (e) => {
        state.editingDomainDraft = e.target.value;
      });
      inlineInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          commitInlineDomainEdit(domain, index, listType, inlineInput.value, inlineInput);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          state.editingDomainKey = null;
          state.editingDomainDraft = '';
          renderDomainFilter(getCurrentScraper());
        }
      });
      inlineInputToFocus = inlineInput;
      left.appendChild(inlineInput);
    } else {
      const host = document.createElement('span');
      host.className = 'domain-host mono';
      host.textContent = domain;
      left.appendChild(host);
    }

    const badgeBtn = document.createElement('button');
    badgeBtn.type = 'button';
    if (listType === 'blocklist') {
      badgeBtn.className = filterBlocklist
        ? 'domain-badge domain-badge-btn block'
        : 'domain-badge domain-badge-btn idle';
      badgeBtn.appendChild(createBlockIconSvg());
      const lbl = document.createElement('span');
      lbl.textContent = filterBlocklist ? 'Blocklist' : 'Blocklist (Inactive)';
      badgeBtn.appendChild(lbl);
      badgeBtn.title = `Switch ${domain} to Whitelist`;
      badgeBtn.setAttribute('aria-label', `Blocklist — click to switch ${domain} to Whitelist`);
    } else {
      badgeBtn.className = !detectAllSites
        ? 'domain-badge domain-badge-btn allow'
        : 'domain-badge domain-badge-btn idle';
      badgeBtn.appendChild(createAllowIconSvg());
      const lbl = document.createElement('span');
      lbl.textContent = 'Whitelist';
      badgeBtn.appendChild(lbl);
      badgeBtn.title = `Switch ${domain} to Blocklist`;
      badgeBtn.setAttribute('aria-label', `Whitelist — click to switch ${domain} to Blocklist`);
    }
    badgeBtn.addEventListener('click', () => switchDomainList(domain, index, listType));
    left.appendChild(badgeBtn);

    const rowActions = document.createElement('div');
    rowActions.className = 'domain-row-actions';

    if (isEditing) {
      const saveEditBtn = document.createElement('button');
      saveEditBtn.type = 'button';
      saveEditBtn.className = 'domain-inline-btn confirm';
      saveEditBtn.title = 'Save address';
      saveEditBtn.setAttribute('aria-label', `Save ${domain}`);
      saveEditBtn.appendChild(createCheckIconSvg());
      saveEditBtn.addEventListener('click', () => {
        commitInlineDomainEdit(domain, index, listType, inlineInput?.value ?? '', inlineInput);
      });

      const cancelEditBtn = document.createElement('button');
      cancelEditBtn.type = 'button';
      cancelEditBtn.className = 'domain-inline-btn cancel';
      cancelEditBtn.title = 'Cancel edit';
      cancelEditBtn.setAttribute('aria-label', `Cancel editing ${domain}`);
      cancelEditBtn.appendChild(createCloseIconSvg());
      cancelEditBtn.addEventListener('click', () => {
        state.editingDomainKey = null;
        state.editingDomainDraft = '';
        renderDomainFilter(getCurrentScraper());
      });

      rowActions.append(saveEditBtn, cancelEditBtn);
    } else {
      if (listType === 'allowlist') {
        const isHomeExcluded = excludeHomeDomains.includes(domain);
        const homeBtn = document.createElement('button');
        homeBtn.type = 'button';
        homeBtn.className = `home-rule-btn${isHomeExcluded ? ' excluded' : ''}`;
        homeBtn.textContent = isHomeExcluded ? 'Home Excluded' : 'Home Included';
        homeBtn.title = isHomeExcluded
          ? 'Click to include this site home tab'
          : 'Click to exclude this site home tab';
        homeBtn.addEventListener('click', async () => {
          const nextScraper = { ...getCurrentScraper() };
          const currentExcludes = Array.isArray(nextScraper.excludeHomeDomains)
            ? nextScraper.excludeHomeDomains
            : [];
          nextScraper.excludeHomeDomains = isHomeExcluded
            ? currentExcludes.filter((d) => d !== domain)
            : Array.from(new Set([...currentExcludes, domain]));
          await saveSettingsPatch({ scraper: nextScraper });
          showFeedback(
            'scraperSaveMsg',
            isHomeExcluded ? `Home tab included for ${domain}` : `Home tab excluded for ${domain}`
          );
        });
        rowActions.appendChild(homeBtn);
      }

      const editBtn = document.createElement('button');
      editBtn.className = 'domain-edit-btn';
      editBtn.type = 'button';
      editBtn.title = `Edit ${domain}`;
      editBtn.setAttribute('aria-label', `Edit ${domain}`);
      editBtn.appendChild(createPencilIconSvg());
      editBtn.addEventListener('click', () => {
        state.editingDomainKey = rowKey;
        state.editingDomainDraft = domain;
        renderDomainFilter(getCurrentScraper());
      });

      const removeBtn = document.createElement('button');
      removeBtn.className = 'domain-trash-btn';
      removeBtn.type = 'button';
      removeBtn.title = `Remove ${domain}`;
      removeBtn.setAttribute('aria-label', `Remove ${domain}`);
      removeBtn.appendChild(createTrashIconSvg());
      removeBtn.addEventListener('click', async () => {
        const nextScraper = { ...getCurrentScraper() };
        if (listType === 'blocklist') {
          nextScraper.blocklistDomains = blocklist.filter((_, idx) => idx !== index);
        } else {
          nextScraper.allowlistDomains = allowlist.filter((_, idx) => idx !== index);
          nextScraper.excludeHomeDomains = excludeHomeDomains.filter((d) => d !== domain);
        }
        await saveSettingsPatch({ scraper: nextScraper });
        showFeedback('scraperSaveMsg', `Removed ${domain}`);
      });

      rowActions.append(editBtn, removeBtn);
    }

    row.append(left, rowActions);
    container.appendChild(row);
  });

  if (inlineInputToFocus) {
    requestAnimationFrame(() => {
      inlineInputToFocus.focus();
      inlineInputToFocus.select();
    });
  }
}

// Add Site Modal Controls
function syncModalHomeWrapVisibility() {
  const isBlocklist = $('modalSiteListSelect').value === 'blocklist';
  const wrap = $('modalHomeRuleWrap');
  if (wrap) wrap.hidden = isBlocklist;
}

function openAddSiteModal() {
  const activeFilter = state.siteFilter || 'all';
  state.selectedModalTabIds.clear();
  $('modalSiteListSelect').value = activeFilter === 'blocklist' ? 'blocklist' : 'allowlist';
  $('modalHomeRuleSelect').value = 'include';
  $('modalSiteUrlInput').value = '';
  const errEl = $('modalSiteError');
  if (errEl) {
    errEl.textContent = '';
    errEl.hidden = true;
  }
  syncModalHomeWrapVisibility();
  syncAllCustomSelects();
  renderOpenTabsList();
  $('addSiteModal').hidden = false;
  refreshOpenTabs().catch(() => {});
  setTimeout(() => $('modalSiteUrlInput').focus(), 20);
}

function closeAddSiteModal() {
  closeAllCustomSelectMenus();
  state.selectedModalTabIds.clear();
  $('addSiteModal').hidden = true;
}

$('modalSiteListSelect').addEventListener('change', syncModalHomeWrapVisibility);
$('refreshOpenTabsBtn').addEventListener('click', refreshOpenTabs);
$('scraperExcludeHomeTabs').addEventListener('change', async (e) => {
  await saveSettingsPatch({
    scraper: {
      ...getCurrentScraper(),
      excludeHomeTabs: e.target.checked,
    },
  });
  showFeedback(
    'scraperSaveMsg',
    e.target.checked ? 'Home tabs excluded across all sites' : 'Home tabs included unless set per site'
  );
});

$('openAddSiteModalBtn').addEventListener('click', openAddSiteModal);
$('closeAddSiteModalBtn').addEventListener('click', closeAddSiteModal);
$('cancelAddSiteModalBtn').addEventListener('click', closeAddSiteModal);
$('addSiteModal').addEventListener('click', (e) => {
  if (e.target === $('addSiteModal')) {
    closeAddSiteModal();
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('addSiteModal').hidden) {
    closeAddSiteModal();
  }
});

async function submitAddSiteModal() {
  const raw = $('modalSiteUrlInput').value;
  const typedPatterns = raw
    .split(',')
    .map(formatReadablePattern)
    .filter(Boolean);
  const selectedTabPatterns = (state.openTabs || [])
    .filter((tab) => state.selectedModalTabIds.has(tab.id))
    .map((tab) => toSiteWildcardPattern(tab.url))
    .filter(Boolean);

  const incoming = Array.from(new Set([...typedPatterns, ...selectedTabPatterns]));
  if (incoming.length === 0) {
    const errEl = $('modalSiteError');
    if (errEl) {
      errEl.textContent = 'Enter a site URL pattern or select at least one open tab.';
      errEl.hidden = false;
    }
    return;
  }

  const targetType = $('modalSiteListSelect').value === 'blocklist' ? 'blocklist' : 'allowlist';
  const homeRule = $('modalHomeRuleSelect').value === 'exclude' ? 'exclude' : 'include';
  const scraper = getCurrentScraper();
  const allowlist = Array.isArray(scraper.allowlistDomains) ? scraper.allowlistDomains : [];
  const blocklist = Array.isArray(scraper.blocklistDomains) ? scraper.blocklistDomains : [];
  const excludeHomes = Array.isArray(scraper.excludeHomeDomains) ? scraper.excludeHomeDomains : [];

  const nextExcludeHomes =
    targetType === 'allowlist' && homeRule === 'exclude'
      ? Array.from(new Set([...incoming, ...excludeHomes]))
      : excludeHomes.filter((d) => !incoming.includes(d));

  const nextScraper = {
    ...scraper,
    seeded: true,
    patternFormatVersion: 4,
    domainMode: scraper.domainMode || 'allowlist',
    allowlistDomains:
      targetType === 'allowlist'
        ? Array.from(new Set([...incoming, ...allowlist]))
        : allowlist.filter((d) => !incoming.includes(d)),
    blocklistDomains:
      targetType === 'blocklist'
        ? Array.from(new Set([...incoming, ...blocklist]))
        : blocklist.filter((d) => !incoming.includes(d)),
    excludeHomeDomains: nextExcludeHomes,
  };

  closeAddSiteModal();
  await saveSettingsPatch({ scraper: nextScraper });
  showFeedback(
    'scraperSaveMsg',
    `Added ${incoming.join(', ')} to ${targetType === 'blocklist' ? 'Blocklist' : 'Whitelist'}`
  );
}

$('confirmAddSiteModalBtn').addEventListener('click', submitAddSiteModal);
$('modalSiteUrlInput').addEventListener('input', () => {
  const errEl = $('modalSiteError');
  if (errEl) errEl.hidden = true;
  updateModalConfirmButton();
});
$('modalSiteUrlInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    submitAddSiteModal();
  }
});

$('domainSearchInput').addEventListener('input', (e) => {
  state.domainSearch = e.target.value;
  renderDomainFilter(state.settings?.scraper);
});

// ---------------------------------------------------------------------------
// Populate Forms & Lists
// ---------------------------------------------------------------------------

function syncLegalConsentUI(settings) {
  const accepted = Boolean(settings?.legalConsentAccepted);
  if ($('legalGateBanner')) {
    $('legalGateBanner').hidden = accepted;
  }
  const badge = $('legalStatusBadge');
  if (badge) {
    badge.textContent = accepted ? 'Accepted' : 'Consent Pending';
    badge.className = `domain-badge ${accepted ? 'allow' : 'block'}`;
  }
  if ($('legalConsentCheckWrap')) {
    $('legalConsentCheckWrap').hidden = accepted;
  }
  if ($('legalUnacceptedActions')) {
    $('legalUnacceptedActions').hidden = accepted;
  }
  if ($('legalAcceptedActions')) {
    $('legalAcceptedActions').hidden = !accepted;
  }
  if ($('closeLegalModalBtn')) {
    $('closeLegalModalBtn').hidden = !accepted;
  }
  if ($('legalModalSubtitle')) {
    $('legalModalSubtitle').textContent = accepted
      ? 'You have accepted Represence Terms of Service and Privacy Policy.'
      : 'Please review and agree before enabling site detection or Discord Rich Presence.';
  }
  if ($('legalAcceptedNote')) {
    const dt = settings?.legalConsentAt ? new Date(settings.legalConsentAt) : null;
    $('legalAcceptedNote').textContent =
      dt && !Number.isNaN(dt.getTime())
        ? `Accepted on ${dt.toLocaleDateString()}`
        : 'Consent accepted';
  }

  ['headerConnectBtn', 'scanActiveTabBtn', 'connAutoLinkBtn', 'saveTokenOnlyBtn', 'testConnBtn'].forEach(
    (id) => {
      const btn = $(id);
      if (btn) btn.disabled = !accepted;
    }
  );
}

function populateForms(status, settings) {
  state = { ...state, status, settings };
  if (!settings) return;

  applyTheme(settings.theme || 'system');
  syncLegalConsentUI(settings);

  const resolvedMedia = resolveDisplayMediaClient(status?.activeMedia, settings);
  $('connStatusText').dataset.state = status?.state || 'disconnected';
  const activeVerb = getStatusVerbLabel(settings, resolvedMedia);
  $('connStatusText').textContent =
    status?.state === 'connected' && resolvedMedia?.title && settings.mode === 'auto'
      ? `${activeVerb}: ${resolvedMedia.title}`
      : status?.state === 'connected' && resolvedMedia?.isBrowsing && settings.mode === 'auto'
      ? 'Browsing catalog'
      : status?.message || 'Disconnected';
  $('headerConnectBtn').textContent = status?.state === 'connected' ? 'Disconnect' : 'Connect';

  const hasToken = Boolean(settings.hasToken);
  $('stepTokenDot').classList.toggle('ok', hasToken);
  $('stepTokenText').textContent = hasToken
    ? '1. Discord account linked'
    : '1. Link Discord Account';

  const tokenBadge = $('connTokenBadge');
  if (tokenBadge) {
    tokenBadge.textContent = hasToken ? 'Token saved (encrypted)' : 'No token saved';
    tokenBadge.className = `domain-badge ${hasToken ? 'allow' : 'idle'}`;
  }

  const isCustom = settings.mode === 'custom';
  $('stepModeText').textContent = `2. Mode: ${isCustom ? 'Custom' : 'Auto Presence'}`;
  $('stepConnText').textContent =
    status?.state === 'connected'
      ? `3. Connected${status?.user?.username ? ` as @${status.user.username}` : ''}`
      : `3. ${status?.message || 'Disconnected'}`;

  $('studioModeAuto').classList.toggle('active', !isCustom);
  $('studioModeCustom').classList.toggle('active', isCustom);
  syncModeSwitcherSlider(true);

  $('studioAutoCard').hidden = isCustom;
  $('studioCustomCard').hidden = !isCustom;

  // Sync Studio Auto Presence controls
  const c = settings.customPresence || {};
  const autoPlatform = PLATFORM_META[settings.autoActivityPlatform]
    ? settings.autoActivityPlatform
    : '';
  $('autoActivityPlatform').value = autoPlatform;
  if (document.activeElement !== $('autoActivityName')) {
    $('autoActivityName').value = settings.autoActivityName || '';
  }
  if ($('autoActivityType')) {
    $('autoActivityType').value = ['auto', 'watching', 'listening'].includes(settings.autoActivityType)
      ? settings.autoActivityType
      : 'auto';
  }
  $('studioPausedTsMode').value = settings.pausedTimestampMode || 'hide';
  if ($('studioAniListLang')) {
    $('studioAniListLang').value = ALLOWED_ANILIST_TITLE_LANGS.has(settings.anilistTitleLanguage)
      ? settings.anilistTitleLanguage
      : 'romaji';
  }
  if ($('studioAutoFetchTitle')) {
    $('studioAutoFetchTitle').checked = settings.autoFetchTitle !== false;
  }
  $('studioAutoFetchCover').checked = settings.autoFetchCover !== false;
  $('studioShowProgress').checked = settings.showProgressBar !== false;
  $('studioClearPause').checked = Boolean(settings.clearOnPause);
  $('studioBrowsingStatus').checked = Boolean(settings.showBrowsingStatus);
  if ($('studioWatchLinkEnabled')) {
    $('studioWatchLinkEnabled').checked = settings.watchLinkEnabled !== false;
  }
  if ($('studioWatchButtonLabel') && document.activeElement !== $('studioWatchButtonLabel')) {
    $('studioWatchButtonLabel').value = settings.watchButtonLabel || 'Watch Together';
  }
  if ($('studioWatchLinkUrl') && document.activeElement !== $('studioWatchLinkUrl')) {
    $('studioWatchLinkUrl').value = settings.watchLinkUrl || '';
  }
  if ($('studioShowWatchButton')) {
    $('studioShowWatchButton').checked = settings.showWatchButton !== false;
  }
  if ($('studioLinkMediaTitle')) {
    $('studioLinkMediaTitle').checked = settings.linkMediaTitle !== false;
  }
  if ($('studioLinkCoverImage')) {
    $('studioLinkCoverImage').checked = settings.linkCoverImage !== false;
  }

  // Sync Custom Presence controls
  const customPlatform = PLATFORM_META[c.platform] ? c.platform : '';
  $('studioActivityType').value = String(c.type ?? 3);
  $('streamUrlField').hidden = Number(c.type ?? 3) !== 1;
  $('customActivityPlatform').value = customPlatform;
  $('customStreamUrl').value = c.streamUrl || '';
  $('customName').value = c.name || '';
  syncPlatformActivityNameInputs();
  $('customDetails').value = c.details || '';
  $('customDetailsUrl').value = c.detailsUrl || '';
  $('customState').value = c.state || '';
  if ($('customStateUrl')) {
    $('customStateUrl').value = c.stateUrl || '';
  }
  $('customLargeImg').value = c.largeImageUrl || '';
  $('customLargeText').value = c.largeImageText || '';
  $('customLargeLinkUrl').value = c.largeImageLinkUrl || '';
  $('customSmallImg').value = c.smallImageUrl || '';
  $('customSmallText').value = c.smallImageText || '';
  $('customTimestampMode').value = c.timestampMode || 'elapsed';
  $('countdownField').hidden = (c.timestampMode || 'elapsed') !== 'countdown';
  $('customCountdownMins').value = String(c.countdownMinutes || 24);
  $('customBtn1Label').value = c.button1Label || '';
  $('customBtn1Url').value = c.button1Url || '';
  $('customBtn2Label').value = c.button2Label || '';
  $('customBtn2Url').value = c.button2Url || '';

  renderDetectedMediaBox(status);
  renderPresetsList(settings.presets || [], c);

  // Sync Site Filtering
  const sc = settings.scraper || {};
  $('scraperExcludeHomeTabs').checked = Boolean(sc.excludeHomeTabs);
  if ($('scraperFilterBlocklist')) {
    $('scraperFilterBlocklist').checked = sc.filterBlocklist !== false;
  }
  $('globalTitleSel').value = sc.globalSelectors?.title || '';
  $('globalEpSel').value = sc.globalSelectors?.episode || '';
  $('globalEpTitleSel').value = sc.globalSelectors?.episodeTitle || '';
  $('globalCoverSel').value = sc.globalSelectors?.cover || '';
  renderOpenTabsList();
  renderDomainFilter(sc);
  renderSiteRulesList(sc.siteRules || []);

  // Write-only token field: NEVER populate existing token into the DOM
  if (document.activeElement !== $('connToken')) {
    $('connToken').value = '';
  }

  // Sync Settings controls
  $('connAppId').value = settings.applicationId || '';
  $('connThemeSelect').value = settings.theme || 'system';
  if ($('connIconThemeSelect')) {
    $('connIconThemeSelect').value = ALLOWED_ICON_THEMES_CLIENT.has(settings.iconTheme)
      ? settings.iconTheme
      : 'auto';
  }
  syncActiveTabFavicon(settings.iconTheme || 'auto');
  if ($('connAutoActivityPlatform')) {
    $('connAutoActivityPlatform').value = autoPlatform;
  }
  if ($('connAutoActivityName') && document.activeElement !== $('connAutoActivityName')) {
    $('connAutoActivityName').value = settings.autoActivityName || '';
  }
  if ($('connAutoActivityType')) {
    $('connAutoActivityType').value = ['auto', 'watching', 'listening'].includes(settings.autoActivityType)
      ? settings.autoActivityType
      : 'auto';
  }
  $('connPausedTsMode').value = settings.pausedTimestampMode || 'hide';
  if ($('connAniListLang')) {
    $('connAniListLang').value = ALLOWED_ANILIST_TITLE_LANGS.has(settings.anilistTitleLanguage)
      ? settings.anilistTitleLanguage
      : 'romaji';
  }
  $('extVersionBadge').textContent = `v${chrome.runtime.getManifest().version}`;
  $('connEnabled').checked = settings.enabled !== false;
  $('connAutoConnect').checked = settings.autoConnect !== false;
  if ($('connAutoFetchTitle')) {
    $('connAutoFetchTitle').checked = settings.autoFetchTitle !== false;
  }
  $('connAutoFetchCover').checked = settings.autoFetchCover !== false;
  $('connShowProgress').checked = settings.showProgressBar !== false;
  $('connClearPause').checked = Boolean(settings.clearOnPause);
  $('connBrowsingStatus').checked = Boolean(settings.showBrowsingStatus);
  $('connWatchLinkEnabled').checked = settings.watchLinkEnabled !== false;
  if (document.activeElement !== $('connWatchButtonLabel')) {
    $('connWatchButtonLabel').value = settings.watchButtonLabel || 'Watch Together';
  }
  if (document.activeElement !== $('connWatchLinkUrl')) {
    $('connWatchLinkUrl').value = settings.watchLinkUrl || '';
  }
  $('connShowWatchButton').checked = settings.showWatchButton !== false;
  $('connLinkMediaTitle').checked = settings.linkMediaTitle !== false;
  $('connLinkCoverImage').checked = settings.linkCoverImage !== false;

  const autoConnectDesc = $('connAutoConnectDesc');
  if (autoConnectDesc) {
    autoConnectDesc.textContent = settings.manuallyDisconnected
      ? 'Auto-connect is paused because you manually disconnected. Click Connect to resume.'
      : 'Automatically connect when Chrome launches unless manually disconnected.';
  }

  if (status?.state === 'connected' && status?.user) {
    $('connAutoLinkBtn').textContent = `Linked as @${status.user.username} (Re-sync)`;
  } else if (hasToken) {
    $('connAutoLinkBtn').textContent = 'Re-sync Discord Account';
  } else {
    $('connAutoLinkBtn').textContent = 'Link Discord Account';
  }

  syncAllCustomSelects();
  renderDiscordPreview();
}

function renderPresetsList(presets, activeCustom = state.settings?.customPresence) {
  const container = $('presetsList');
  container.replaceChildren();
  if (presets.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'list-item-sub';
    empty.textContent = 'No saved presets yet.';
    container.appendChild(empty);
    return;
  }

  presets.forEach((preset) => {
    const isActive = state.settings?.mode === 'custom' && doesPresetMatchCustom(preset.data, activeCustom);
    const card = document.createElement('div');
    card.className = isActive ? 'preset-card active' : 'preset-card';

    const loadBtn = document.createElement('button');
    loadBtn.className = 'preset-load-btn';
    loadBtn.type = 'button';

    const title = document.createElement('div');
    title.className = 'preset-card-title';
    title.textContent = preset.label;

    const sub = document.createElement('div');
    sub.className = 'preset-card-sub';
    const presetNameLocked =
      Number(preset.data?.type ?? 3) === 0 && Boolean(PLATFORM_META[preset.data?.platform]);
    sub.textContent =
      (!presetNameLocked ? preset.data?.name : '') ||
      (preset.data?.platform ? PLATFORM_META[preset.data.platform]?.label : '') ||
      ACTIVITY_VERBS[Number(preset.data?.type ?? 3)] ||
      'Custom';

    loadBtn.append(title, sub);
    loadBtn.addEventListener('click', async () => {
      loadBtn.disabled = true;
      try {
        await saveSettingsPatch({
          mode: 'custom',
          customPresence: {
            ...normalizeCustomPresetData(preset.data),
            customStartTimestamp: Date.now(),
          },
        });
        showFeedback('studioSaveMsg', `Loaded "${preset.label}"`);
      } finally {
        loadBtn.disabled = false;
      }
    });

    const delBtn = document.createElement('button');
    delBtn.className = 'icon-trash-btn';
    delBtn.type = 'button';
    delBtn.title = `Delete ${preset.label}`;
    delBtn.textContent = '×';
    delBtn.addEventListener('click', async () => {
      const updated = (state.settings?.presets || []).filter((p) => p.id !== preset.id);
      await saveSettingsPatch({ presets: updated });
    });

    card.append(loadBtn, delBtn);
    container.appendChild(card);
  });
}

function resetSiteRuleForm() {
  state.editingSiteRuleIndex = null;
  if ($('ruleDomain')) $('ruleDomain').value = '';
  if ($('ruleTitle')) $('ruleTitle').value = '';
  if ($('ruleEpisode')) $('ruleEpisode').value = '';
  if ($('ruleEpTitle')) $('ruleEpTitle').value = '';
  if ($('ruleCover')) $('ruleCover').value = '';
  if ($('addSiteRuleBtn')) $('addSiteRuleBtn').textContent = 'Add Site Override';
  if ($('cancelSiteRuleEditBtn')) $('cancelSiteRuleEditBtn').hidden = true;
}

function startEditingSiteRule(rule, index) {
  state.editingSiteRuleIndex = index;
  if ($('ruleDomain')) $('ruleDomain').value = rule.domain || '';
  if ($('ruleTitle')) $('ruleTitle').value = rule.title || '';
  if ($('ruleEpisode')) $('ruleEpisode').value = rule.episode || '';
  if ($('ruleEpTitle')) $('ruleEpTitle').value = rule.episodeTitle || '';
  if ($('ruleCover')) $('ruleCover').value = rule.cover || '';
  if ($('addSiteRuleBtn')) $('addSiteRuleBtn').textContent = 'Update Site Override';
  if ($('cancelSiteRuleEditBtn')) $('cancelSiteRuleEditBtn').hidden = false;
  $('ruleDomain')?.focus();
}

function renderSiteRulesList(rules) {
  const container = $('siteRulesList');
  container.replaceChildren();
  if (rules.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'list-item-sub';
    empty.textContent = 'No per-site overrides configured.';
    container.appendChild(empty);
    return;
  }

  rules.forEach((rule, index) => {
    const row = document.createElement('div');
    row.className = 'list-item';

    const main = document.createElement('div');
    main.className = 'list-item-main';
    const title = document.createElement('div');
    title.className = 'list-item-title mono';
    title.textContent = rule.domain;
    const sub = document.createElement('div');
    sub.className = 'list-item-sub mono';
    sub.textContent = `Title: ${rule.title || '—'} · Ep: ${rule.episode || '—'} · Ep Name: ${rule.episodeTitle || '—'} · Artwork: ${rule.cover || '—'}`;
    main.append(title, sub);

    const actions = document.createElement('div');
    actions.className = 'rule-row-actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'btn-secondary compact';
    editBtn.type = 'button';
    editBtn.textContent = state.editingSiteRuleIndex === index ? 'Editing' : 'Edit';
    editBtn.addEventListener('click', () => startEditingSiteRule(rule, index));

    const delBtn = document.createElement('button');
    delBtn.className = 'btn-danger-outline';
    delBtn.type = 'button';
    delBtn.textContent = 'Remove';
    delBtn.addEventListener('click', async () => {
      const nextRules = rules.filter((_, idx) => idx !== index);
      if (state.editingSiteRuleIndex === index) {
        resetSiteRuleForm();
      } else if (
        typeof state.editingSiteRuleIndex === 'number' &&
        state.editingSiteRuleIndex > index
      ) {
        state.editingSiteRuleIndex -= 1;
      }
      await saveSettingsPatch({
        scraper: {
          ...getCurrentScraper(),
          siteRules: nextRules,
        },
      });
    });

    actions.append(editBtn, delBtn);
    row.append(main, actions);
    container.appendChild(row);
  });
}

async function loadState() {
  try {
    const res = await chrome.runtime.sendMessage({ type: 'GET_STATUS' });
    if (res?.settings) {
      populateForms(res.status, res.settings);
    }
  } catch {
    // Ignore transient service worker wake errors
  }
}

let savingLocalPatch = false;

async function saveSettingsPatch(patch) {
  savingLocalPatch = true;
  try {
    if (state.settings) {
      state.settings = { ...state.settings, ...patch };
    }
    await chrome.storage.local.set(patch);
    await chrome.runtime.sendMessage({ type: 'SETTINGS_UPDATED' });
    await loadState();
  } finally {
    savingLocalPatch = false;
  }
}

// ---------------------------------------------------------------------------
// Event Bindings
// ---------------------------------------------------------------------------

$('studioModeAuto').addEventListener('click', () => {
  $('studioModeAuto').classList.add('active');
  $('studioModeCustom').classList.remove('active');
  switchTab('studio');
  syncModeSwitcherSlider(true);
  saveSettingsPatch({ mode: 'auto' });
});
$('studioModeCustom').addEventListener('click', () => {
  $('studioModeAuto').classList.remove('active');
  $('studioModeCustom').classList.add('active');
  switchTab('studio');
  syncModeSwitcherSlider(true);
  saveSettingsPatch({ mode: 'custom' });
});

$('scanActiveTabBtn').addEventListener('click', async () => {
  $('scanActiveTabBtn').textContent = 'Scanning...';
  await chrome.runtime.sendMessage({ type: 'SCAN_ACTIVE_TAB' });
  setTimeout(async () => {
    await loadState();
    $('scanActiveTabBtn').textContent = 'Scan Active Tab';
    showFeedback(
      'autoSaveMsg',
      state.status?.activeMedia?.title ? 'Active media detected' : 'No media detected on active tab'
    );
  }, 350);
});

$('saveAutoSettingsBtn').addEventListener('click', async () => {
  const autoPlatform = $('autoActivityPlatform').value || '';
  await saveSettingsPatch({
    autoActivityName: $('autoActivityName').value.trim(),
    autoActivityPlatform: autoPlatform,
    autoActivityType: $('autoActivityType')?.value || 'auto',
    pausedTimestampMode: $('studioPausedTsMode').value || 'hide',
    anilistTitleLanguage: $('studioAniListLang')?.value || 'romaji',
    autoFetchTitle: $('studioAutoFetchTitle') ? $('studioAutoFetchTitle').checked : true,
    autoFetchCover: $('studioAutoFetchCover').checked,
    showProgressBar: $('studioShowProgress').checked,
    clearOnPause: $('studioClearPause').checked,
    showBrowsingStatus: $('studioBrowsingStatus').checked,
    watchLinkEnabled: $('studioWatchLinkEnabled') ? $('studioWatchLinkEnabled').checked : true,
    watchButtonLabel:
      $('studioWatchButtonLabel')?.value.trim().slice(0, 32) || 'Watch Together',
    watchLinkUrl: $('studioWatchLinkUrl')?.value.trim() || '',
    showWatchButton: $('studioShowWatchButton') ? $('studioShowWatchButton').checked : true,
    linkMediaTitle: $('studioLinkMediaTitle') ? $('studioLinkMediaTitle').checked : true,
    linkCoverImage: $('studioLinkCoverImage') ? $('studioLinkCoverImage').checked : true,
  });
  showFeedback('autoSaveMsg', 'Settings saved');
});

function mirrorSelectTwin(twinId, value) {
  const el = $(twinId);
  if (!el) return;
  el.value = value;
  syncCustomSelect(el);
}

function mirrorCheckboxTwin(twinId, checked) {
  const el = $(twinId);
  if (el) el.checked = checked;
}

function mirrorTextTwin(twinId, value) {
  const el = $(twinId);
  if (el && document.activeElement !== el) {
    el.value = value;
  }
}

$('autoActivityName')?.addEventListener('input', (e) => {
  mirrorTextTwin('connAutoActivityName', e.target.value);
  renderDiscordPreview();
});
$('autoActivityName')?.addEventListener('change', (e) => {
  const next = e.target.value.trim();
  mirrorTextTwin('connAutoActivityName', next);
  renderDiscordPreview();
  saveSettingsPatch({ autoActivityName: next });
});
$('autoActivityPlatform').addEventListener('change', (e) => {
  const nextPlatform = e.target.value || '';
  mirrorSelectTwin('connAutoActivityPlatform', nextPlatform);
  syncPlatformActivityNameInputs();
  renderDiscordPreview();
  saveSettingsPatch({
    autoActivityPlatform: nextPlatform,
  });
});
$('autoActivityType')?.addEventListener('change', (e) => {
  const nextType = e.target.value || 'auto';
  mirrorSelectTwin('connAutoActivityType', nextType);
  renderDiscordPreview();
  saveSettingsPatch({ autoActivityType: nextType });
});
$('studioPausedTsMode').addEventListener('change', (e) => {
  const nextMode = e.target.value || 'hide';
  mirrorSelectTwin('connPausedTsMode', nextMode);
  renderDiscordPreview();
  saveSettingsPatch({ pausedTimestampMode: nextMode });
});
$('studioAniListLang')?.addEventListener('change', (e) => {
  const nextLang = ALLOWED_ANILIST_TITLE_LANGS.has(e.target.value) ? e.target.value : 'romaji';
  mirrorSelectTwin('connAniListLang', nextLang);
  renderDiscordPreview();
  saveSettingsPatch({ anilistTitleLanguage: nextLang });
});
$('studioAutoFetchTitle')?.addEventListener('change', (e) => {
  mirrorCheckboxTwin('connAutoFetchTitle', e.target.checked);
  renderDiscordPreview();
  saveSettingsPatch({ autoFetchTitle: e.target.checked });
});
$('studioAutoFetchCover').addEventListener('change', (e) => {
  mirrorCheckboxTwin('connAutoFetchCover', e.target.checked);
  renderDiscordPreview();
  saveSettingsPatch({ autoFetchCover: e.target.checked });
});
$('studioShowProgress').addEventListener('change', (e) => {
  mirrorCheckboxTwin('connShowProgress', e.target.checked);
  renderDiscordPreview();
  saveSettingsPatch({ showProgressBar: e.target.checked });
});
$('studioClearPause').addEventListener('change', (e) => {
  mirrorCheckboxTwin('connClearPause', e.target.checked);
  renderDiscordPreview();
  saveSettingsPatch({ clearOnPause: e.target.checked });
});
$('studioBrowsingStatus').addEventListener('change', (e) => {
  mirrorCheckboxTwin('connBrowsingStatus', e.target.checked);
  renderDiscordPreview();
  saveSettingsPatch({ showBrowsingStatus: e.target.checked });
});
$('studioWatchLinkEnabled')?.addEventListener('change', (e) => {
  mirrorCheckboxTwin('connWatchLinkEnabled', e.target.checked);
  renderDiscordPreview();
  saveSettingsPatch({ watchLinkEnabled: e.target.checked });
});
$('studioShowWatchButton')?.addEventListener('change', (e) => {
  mirrorCheckboxTwin('connShowWatchButton', e.target.checked);
  renderDiscordPreview();
  saveSettingsPatch({ showWatchButton: e.target.checked });
});
$('studioLinkMediaTitle')?.addEventListener('change', (e) => {
  mirrorCheckboxTwin('connLinkMediaTitle', e.target.checked);
  renderDiscordPreview();
  saveSettingsPatch({ linkMediaTitle: e.target.checked });
});
$('studioLinkCoverImage')?.addEventListener('change', (e) => {
  mirrorCheckboxTwin('connLinkCoverImage', e.target.checked);
  renderDiscordPreview();
  saveSettingsPatch({ linkCoverImage: e.target.checked });
});
$('studioWatchButtonLabel')?.addEventListener('input', (e) => {
  mirrorTextTwin('connWatchButtonLabel', e.target.value);
  renderDiscordPreview();
});
$('studioWatchButtonLabel')?.addEventListener('change', (e) => {
  const next = e.target.value.trim().slice(0, 32) || 'Watch Together';
  mirrorTextTwin('connWatchButtonLabel', next);
  renderDiscordPreview();
  saveSettingsPatch({ watchButtonLabel: next });
});
$('studioWatchLinkUrl')?.addEventListener('input', (e) => {
  mirrorTextTwin('connWatchLinkUrl', e.target.value);
  renderDiscordPreview();
});
$('studioWatchLinkUrl')?.addEventListener('change', (e) => {
  const next = e.target.value.trim();
  mirrorTextTwin('connWatchLinkUrl', next);
  renderDiscordPreview();
  saveSettingsPatch({ watchLinkUrl: next });
});

$('studioActivityType').addEventListener('change', (e) => {
  $('streamUrlField').hidden = Number(e.target.value) !== 1;
  syncPlatformActivityNameInputs();
  renderDiscordPreview();
});
$('customActivityPlatform').addEventListener('change', () => {
  syncPlatformActivityNameInputs();
  renderDiscordPreview();
});

$('customTimestampMode').addEventListener('change', (e) => {
  $('countdownField').hidden = e.target.value !== 'countdown';
  renderDiscordPreview();
});

[
  'customStreamUrl',
  'customName',
  'customCountdownMins',
  'customDetails',
  'customDetailsUrl',
  'customState',
  'customStateUrl',
  'customLargeImg',
  'customLargeText',
  'customLargeLinkUrl',
  'customSmallImg',
  'customSmallText',
  'customBtn1Label',
  'customBtn1Url',
  'customBtn2Label',
  'customBtn2Url',
].forEach((id) => {
  $(id)?.addEventListener('input', renderDiscordPreview);
});

$('resetTimerBtn').addEventListener('click', async () => {
  const draft = getStudioCustomDraft();
  draft.customStartTimestamp = Date.now();
  await saveSettingsPatch({ customPresence: draft });
  showFeedback('studioSaveMsg', 'Timer reset');
});

$('clearCustomPresenceBtn')?.addEventListener('click', async () => {
  const cleared = {
    ...EMPTY_CUSTOM_PRESENCE,
    customStartTimestamp: Date.now(),
  };
  await saveSettingsPatch({ customPresence: cleared });
  showFeedback('studioSaveMsg', 'Custom presence cleared');
});

$('saveCustomPresenceBtn').addEventListener('click', async () => {
  const draft = getStudioCustomDraft();
  await saveSettingsPatch({
    mode: 'custom',
    customPresence: draft,
  });
  showFeedback('studioSaveMsg', 'Applied to Discord');
});

$('savePresetBtn').addEventListener('click', async () => {
  const label = $('newPresetName').value.trim();
  if (!label) {
    showFeedback('studioSaveMsg', 'Enter a preset name first', true);
    return;
  }
  const newPreset = {
    id: `preset-${Date.now()}`,
    label,
    data: getStudioCustomDraft(),
  };
  const updatedPresets = [...(state.settings?.presets || []), newPreset];
  $('newPresetName').value = '';
  await saveSettingsPatch({ presets: updatedPresets });
  showFeedback('studioSaveMsg', `Saved "${label}"`);
});

// Site filtering controls: list filter pills stay UI-only; All-Sites & Blocklist toggle detection rules
document.querySelectorAll('.filter-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.siteFilter = btn.dataset.siteFilter || 'all';
    document.querySelectorAll('.filter-pill').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    syncFilterPillsSlider(true);
    renderDomainFilter(state.settings?.scraper);
  });
});

$('toggleDetectAllSitesBtn')?.addEventListener('click', async () => {
  const btn = $('toggleDetectAllSitesBtn');
  if (btn) btn.disabled = true;
  try {
    if (!state.settings) {
      await loadState();
    }
    const current = getCurrentScraper();
    const nextDetectAll = !isDetectAllSitesEnabled(current);
    await saveSettingsPatch({
      scraper: {
        ...current,
        detectAllSites: nextDetectAll,
        domainMode: nextDetectAll ? 'all' : 'allowlist',
      },
    });
    showFeedback(
      'scraperSaveMsg',
      nextDetectAll
        ? 'Detect All Sites turned ON'
        : 'Detect All Sites turned OFF (Whitelist only)'
    );
  } finally {
    if (btn) btn.disabled = false;
  }
});

$('scraperFilterBlocklist')?.addEventListener('change', async (e) => {
  await saveSettingsPatch({
    scraper: {
      ...getCurrentScraper(),
      filterBlocklist: e.target.checked,
    },
  });
  showFeedback(
    'scraperSaveMsg',
    e.target.checked ? 'Blocklist filtering enabled' : 'Blocklist filtering disabled'
  );
});

$('saveSelectorsBtn').addEventListener('click', async () => {
  await saveSettingsPatch({
    scraper: {
      ...getCurrentScraper(),
      globalSelectors: {
        title: $('globalTitleSel').value.trim(),
        episode: $('globalEpSel').value.trim(),
        episodeTitle: $('globalEpTitleSel').value.trim(),
        cover: $('globalCoverSel').value.trim(),
      },
    },
  });
  showFeedback('scraperSaveMsg', 'Selectors saved');
});

$('addSiteRuleBtn').addEventListener('click', async () => {
  const domain = formatReadablePattern($('ruleDomain').value);
  if (!domain) {
    showFeedback('scraperSaveMsg', 'Enter a valid site URL for the override', true);
    return;
  }
  const scraper = getCurrentScraper();
  const existingRules = Array.isArray(scraper.siteRules) ? [...scraper.siteRules] : [];
  const nextRule = {
    domain,
    title: $('ruleTitle').value.trim(),
    episode: $('ruleEpisode').value.trim(),
    episodeTitle: $('ruleEpTitle') ? $('ruleEpTitle').value.trim() : '',
    cover: $('ruleCover').value.trim(),
  };

  const editIdx = state.editingSiteRuleIndex;
  const isEditing =
    typeof editIdx === 'number' && editIdx >= 0 && editIdx < existingRules.length;
  if (isEditing) {
    existingRules[editIdx] = nextRule;
  } else {
    existingRules.push(nextRule);
  }

  resetSiteRuleForm();
  await saveSettingsPatch({
    scraper: {
      ...scraper,
      siteRules: existingRules,
    },
  });
  showFeedback(
    'scraperSaveMsg',
    isEditing ? `Updated override for ${domain}` : `Added override for ${domain}`
  );
});

$('cancelSiteRuleEditBtn')?.addEventListener('click', () => {
  resetSiteRuleForm();
  renderSiteRulesList(getCurrentScraper().siteRules || []);
});

// Settings & Write-Only Token Controls
$('connToggleManualBtn').addEventListener('click', () => {
  const isHidden = $('connManualBox').hidden;
  $('connManualBox').hidden = !isHidden;
  $('connToggleManualBtn').textContent = isHidden ? 'Hide manual input' : 'Use manual token';
  $('connToken').value = '';
});

$('connAutoLinkBtn').addEventListener('click', async () => {
  $('connAutoLinkBtn').disabled = true;
  $('connAutoLinkBtn').textContent = 'Opening Discord...';
  const res = await chrome.runtime.sendMessage({ type: 'AUTO_LINK_DISCORD' });
  $('connAutoLinkBtn').disabled = false;
  if (res?.linked) {
    $('connAutoLinkHint').textContent = 'Discord account linked and ready.';
  } else if (res?.pendingLogin) {
    $('connAutoLinkHint').textContent = res.message;
  } else {
    $('connAutoLinkHint').textContent = 'Sign in on discord.com/app and try again.';
  }
  await loadState();
});

$('saveTokenOnlyBtn').addEventListener('click', async () => {
  const raw = $('connToken').value.trim();
  $('connToken').value = '';
  if (!raw) {
    showFeedback('connSaveMsg', 'Enter a token to save', true);
    return;
  }
  const res = await chrome.runtime.sendMessage({ type: 'SAVE_TOKEN', token: raw });
  if (res?.ok) {
    await loadState();
    showFeedback('connSaveMsg', 'Token encrypted and saved');
  } else {
    showFeedback('connSaveMsg', 'Could not save token', true);
  }
});

$('connClearTokenBtn').addEventListener('click', async () => {
  $('connToken').value = '';
  await chrome.runtime.sendMessage({ type: 'CLEAR_TOKEN' });
  await loadState();
  showFeedback('connSaveMsg', 'Saved token cleared');
});

$('testConnBtn').addEventListener('click', async () => {
  const entered = $('connToken').value.trim();
  $('connToken').value = '';
  const res = await chrome.runtime.sendMessage({
    type: 'TEST_CONNECTION',
    ...(entered ? { token: entered } : {}),
  });
  await loadState();
  if (res?.ok) {
    showFeedback('connSaveMsg', `Verified as ${res.user.globalName} (@${res.user.username})`);
  } else {
    showFeedback('connSaveMsg', res?.error || 'Verification failed', true);
  }
});

$('autoSetupAppIdBtn')?.addEventListener('click', async () => {
  const btn = $('autoSetupAppIdBtn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Setting up...';
  }
  try {
    const res = await chrome.runtime.sendMessage({ type: 'AUTO_SETUP_APP_ID' });
    await loadState();
    if (res?.ok && res.applicationId) {
      if ($('connAppId')) $('connAppId').value = res.applicationId;
      showFeedback(
        'connSaveMsg',
        res.created
          ? `Created personal Represence Discord App (${res.applicationId})`
          : `Using your Represence Discord App (${res.applicationId})`
      );
    } else {
      showFeedback('connSaveMsg', res?.error || 'Could not auto-create Discord App ID', true);
    }
  } catch {
    showFeedback('connSaveMsg', 'Could not communicate with extension worker', true);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Auto-Create';
    }
  }
});

function setUpdateStatus(msg, isError = false) {
  const el = $('updateStatusMsg');
  el.textContent = msg;
  el.style.color = isError ? 'var(--danger)' : '#16a34a';
}

$('connAutoActivityName')?.addEventListener('input', (e) => {
  mirrorTextTwin('autoActivityName', e.target.value);
  renderDiscordPreview();
});
$('connAutoActivityName')?.addEventListener('change', (e) => {
  const next = e.target.value.trim();
  mirrorTextTwin('autoActivityName', next);
  renderDiscordPreview();
  saveSettingsPatch({ autoActivityName: next });
});
$('connAutoActivityPlatform')?.addEventListener('change', (e) => {
  const nextPlatform = e.target.value || '';
  mirrorSelectTwin('autoActivityPlatform', nextPlatform);
  syncPlatformActivityNameInputs();
  renderDiscordPreview();
  saveSettingsPatch({ autoActivityPlatform: nextPlatform });
});
$('connAutoActivityType')?.addEventListener('change', (e) => {
  const nextType = e.target.value || 'auto';
  mirrorSelectTwin('autoActivityType', nextType);
  renderDiscordPreview();
  saveSettingsPatch({ autoActivityType: nextType });
});
$('connPausedTsMode').addEventListener('change', (e) => {
  const nextMode = e.target.value || 'hide';
  mirrorSelectTwin('studioPausedTsMode', nextMode);
  renderDiscordPreview();
  saveSettingsPatch({ pausedTimestampMode: nextMode });
});
$('connAniListLang')?.addEventListener('change', (e) => {
  const nextLang = ALLOWED_ANILIST_TITLE_LANGS.has(e.target.value) ? e.target.value : 'romaji';
  mirrorSelectTwin('studioAniListLang', nextLang);
  renderDiscordPreview();
  saveSettingsPatch({ anilistTitleLanguage: nextLang });
});
$('connEnabled').addEventListener('change', (e) => {
  saveSettingsPatch({ enabled: e.target.checked });
});
$('connAutoConnect').addEventListener('change', (e) => {
  saveSettingsPatch({ autoConnect: e.target.checked });
});
$('connAutoFetchTitle')?.addEventListener('change', (e) => {
  mirrorCheckboxTwin('studioAutoFetchTitle', e.target.checked);
  renderDiscordPreview();
  saveSettingsPatch({ autoFetchTitle: e.target.checked });
});
$('connAutoFetchCover').addEventListener('change', (e) => {
  mirrorCheckboxTwin('studioAutoFetchCover', e.target.checked);
  renderDiscordPreview();
  saveSettingsPatch({ autoFetchCover: e.target.checked });
});
$('connShowProgress').addEventListener('change', (e) => {
  mirrorCheckboxTwin('studioShowProgress', e.target.checked);
  renderDiscordPreview();
  saveSettingsPatch({ showProgressBar: e.target.checked });
});
$('connClearPause').addEventListener('change', (e) => {
  mirrorCheckboxTwin('studioClearPause', e.target.checked);
  renderDiscordPreview();
  saveSettingsPatch({ clearOnPause: e.target.checked });
});
$('connBrowsingStatus').addEventListener('change', (e) => {
  mirrorCheckboxTwin('studioBrowsingStatus', e.target.checked);
  renderDiscordPreview();
  saveSettingsPatch({ showBrowsingStatus: e.target.checked });
});
$('connWatchLinkEnabled').addEventListener('change', (e) => {
  mirrorCheckboxTwin('studioWatchLinkEnabled', e.target.checked);
  renderDiscordPreview();
  saveSettingsPatch({ watchLinkEnabled: e.target.checked });
});
$('connShowWatchButton').addEventListener('change', (e) => {
  mirrorCheckboxTwin('studioShowWatchButton', e.target.checked);
  renderDiscordPreview();
  saveSettingsPatch({ showWatchButton: e.target.checked });
});
$('connLinkMediaTitle').addEventListener('change', (e) => {
  mirrorCheckboxTwin('studioLinkMediaTitle', e.target.checked);
  renderDiscordPreview();
  saveSettingsPatch({ linkMediaTitle: e.target.checked });
});
$('connLinkCoverImage').addEventListener('change', (e) => {
  mirrorCheckboxTwin('studioLinkCoverImage', e.target.checked);
  renderDiscordPreview();
  saveSettingsPatch({ linkCoverImage: e.target.checked });
});
$('connWatchButtonLabel').addEventListener('input', (e) => {
  mirrorTextTwin('studioWatchButtonLabel', e.target.value);
  renderDiscordPreview();
});
$('connWatchLinkUrl').addEventListener('input', (e) => {
  mirrorTextTwin('studioWatchLinkUrl', e.target.value);
  renderDiscordPreview();
});
$('connWatchButtonLabel').addEventListener('change', (e) => {
  const next = e.target.value.trim().slice(0, 32) || 'Watch Together';
  mirrorTextTwin('studioWatchButtonLabel', next);
  renderDiscordPreview();
  saveSettingsPatch({ watchButtonLabel: next });
});
$('connWatchLinkUrl').addEventListener('change', (e) => {
  const next = e.target.value.trim();
  mirrorTextTwin('studioWatchLinkUrl', next);
  renderDiscordPreview();
  saveSettingsPatch({ watchLinkUrl: next });
});

$('connIconThemeSelect')?.addEventListener('change', (e) => {
  const next = ALLOWED_ICON_THEMES_CLIENT.has(e.target.value) ? e.target.value : 'auto';
  syncActiveTabFavicon(next);
  saveSettingsPatch({ iconTheme: next });
});

$('saveConnBtn').addEventListener('click', async () => {
  const newToken = $('connToken').value.trim();
  $('connToken').value = '';
  if (newToken) {
    await chrome.runtime.sendMessage({ type: 'SAVE_TOKEN', token: newToken });
  }
  const iconThemeVal = ALLOWED_ICON_THEMES_CLIENT.has($('connIconThemeSelect')?.value)
    ? $('connIconThemeSelect').value
    : 'auto';
  syncActiveTabFavicon(iconThemeVal);
  await saveSettingsPatch({
    applicationId: $('connAppId').value.trim(),
    theme: $('connThemeSelect').value || 'system',
    iconTheme: iconThemeVal,
    autoActivityName: $('connAutoActivityName')?.value.trim() || '',
    autoActivityPlatform: $('connAutoActivityPlatform')?.value || '',
    autoActivityType: $('connAutoActivityType')?.value || 'auto',
    pausedTimestampMode: $('connPausedTsMode').value || 'hide',
    anilistTitleLanguage: $('connAniListLang')?.value || 'romaji',
    enabled: $('connEnabled').checked,
    autoConnect: $('connAutoConnect').checked,
    autoFetchTitle: $('connAutoFetchTitle') ? $('connAutoFetchTitle').checked : true,
    autoFetchCover: $('connAutoFetchCover').checked,
    showProgressBar: $('connShowProgress').checked,
    clearOnPause: $('connClearPause').checked,
    showBrowsingStatus: $('connBrowsingStatus').checked,
    watchLinkEnabled: $('connWatchLinkEnabled').checked,
    watchButtonLabel: $('connWatchButtonLabel').value.trim().slice(0, 32) || 'Watch Together',
    watchLinkUrl: $('connWatchLinkUrl').value.trim(),
    showWatchButton: $('connShowWatchButton').checked,
    linkMediaTitle: $('connLinkMediaTitle').checked,
    linkCoverImage: $('connLinkCoverImage').checked,
  });
  showFeedback('connSaveMsg', newToken ? 'Settings saved and token encrypted' : 'Settings saved');
});

let availableUpdateVersions = [];
let cachedUpdateDirHandle = null;
let cachedUpdateDirPerm = 'unknown';

const EXT_FS_DB = 'represence-ext-fs';
const EXT_FS_STORE = 'handles';
const EXT_FS_KEY = 'local-extension-folder';

function openExtFsDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(EXT_FS_DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(EXT_FS_STORE)) {
        req.result.createObjectStore(EXT_FS_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readSavedExtensionFolderHandle() {
  try {
    const db = await openExtFsDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(EXT_FS_STORE, 'readonly');
      const req = tx.objectStore(EXT_FS_STORE).get(EXT_FS_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function saveExtensionFolderHandle(handle) {
  const db = await openExtFsDb();
  return await new Promise((resolve, reject) => {
    const tx = db.transaction(EXT_FS_STORE, 'readwrite');
    tx.objectStore(EXT_FS_STORE).put(handle, EXT_FS_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteExtensionFolderHandle() {
  try {
    const db = await openExtFsDb();
    await new Promise((resolve) => {
      const tx = db.transaction(EXT_FS_STORE, 'readwrite');
      tx.objectStore(EXT_FS_STORE).delete(EXT_FS_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore IDB delete error
  }
  cachedUpdateDirHandle = null;
  cachedUpdateDirPerm = 'unknown';
  updateFolderSyncUI();
}

async function verifyAndSaveExtensionFolder(handle) {
  try {
    await handle.getFileHandle('manifest.json');
  } catch {
    throw new Error('Selected folder does not contain manifest.json. Choose the extracted represence-extension folder.');
  }
  await saveExtensionFolderHandle(handle);
  cachedUpdateDirHandle = handle;
  cachedUpdateDirPerm =
    typeof handle.queryPermission === 'function'
      ? await handle.queryPermission({ mode: 'readwrite' })
      : 'granted';
  updateFolderSyncUI();
  return handle;
}

function updateFolderSyncUI() {
  const desc = $('updateFolderDesc');
  const linkBtn = $('linkUpdateFolderBtn');
  const unlinkBtn = $('unlinkUpdateFolderBtn');
  const uploadBtn = $('uploadUpdateBtn');
  if (!desc || !linkBtn) return;

  if (typeof window.showDirectoryPicker !== 'function') {
    desc.textContent = 'Automatic folder syncing requires Chrome or Edge on desktop.';
    linkBtn.hidden = true;
    if (unlinkBtn) unlinkBtn.hidden = true;
    if (uploadBtn) uploadBtn.hidden = true;
    return;
  }

  linkBtn.hidden = false;
  if (uploadBtn) uploadBtn.hidden = false;
  if (cachedUpdateDirHandle) {
    if (cachedUpdateDirPerm === 'granted') {
      desc.textContent = `Linked to "${cachedUpdateDirHandle.name}" — silent in-place updates active.`;
    } else {
      desc.textContent = `Linked to "${cachedUpdateDirHandle.name}" — click Update & Reload to approve folder access.`;
    }
    linkBtn.textContent = 'Change Folder';
    if (unlinkBtn) unlinkBtn.hidden = false;
  } else {
    desc.textContent = 'Not linked — select your unpacked represence-extension folder once for automatic updates.';
    linkBtn.textContent = 'Link Extension Folder';
    if (unlinkBtn) unlinkBtn.hidden = true;
  }
}

async function refreshUpdateFolderState() {
  const handle = await readSavedExtensionFolderHandle();
  cachedUpdateDirHandle = handle;
  if (handle && typeof handle.queryPermission === 'function') {
    try {
      cachedUpdateDirPerm = await handle.queryPermission({ mode: 'readwrite' });
    } catch {
      cachedUpdateDirPerm = 'prompt';
    }
  } else {
    cachedUpdateDirPerm = handle ? 'granted' : 'unknown';
  }
  updateFolderSyncUI();
}

async function writeBundleToDirectoryHandle(dirHandle, files) {
  let count = 0;
  for (const file of files) {
    if (!file?.path || !file?.base64 || typeof file.path !== 'string') continue;
    const parts = file.path.split('/').filter(Boolean);
    if (parts.length === 0 || parts.some((p) => p === '.' || p === '..' || p.includes('\0'))) {
      continue;
    }
    const bin = atob(String(file.base64).replace(/\s+/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

    let dir = dirHandle;
    for (let i = 0; i < parts.length - 1; i++) {
      dir = await dir.getDirectoryHandle(parts[i], { create: true });
    }
    const fh = await dir.getFileHandle(parts[parts.length - 1], { create: true });
    const writable = await fh.createWritable();
    await writable.write(bytes);
    await writable.close();
    count += 1;
  }
  return count;
}

const IGNORED_UPLOAD_SEGMENTS = new Set(['.git', 'node_modules', '__MACOSX', '.DS_Store', 'Thumbs.db']);

function extractExtensionFilesFromEntries(rawEntries) {
  const entries = Array.from(rawEntries || []).map((item) => {
    const file = item?.file || item;
    const rawRel = (item?.relPath || file.webkitRelativePath || file.name || '').replace(/\\/g, '/');
    const parts = rawRel.split('/').filter(Boolean);
    return { file, parts };
  });

  const manifestEntries = entries
    .filter((entry) => entry.parts[entry.parts.length - 1] === 'manifest.json')
    .sort((a, b) => a.parts.length - b.parts.length);

  if (manifestEntries.length === 0) {
    throw new Error('Selected folder does not contain a manifest.json file.');
  }

  const basePrefix = manifestEntries[0].parts.slice(0, -1);
  const resolved = [];
  let manifestFile = null;

  for (const entry of entries) {
    if (entry.parts.length <= basePrefix.length) continue;
    let prefixMatch = true;
    for (let i = 0; i < basePrefix.length; i++) {
      if (entry.parts[i] !== basePrefix[i]) {
        prefixMatch = false;
        break;
      }
    }
    if (!prefixMatch) continue;

    const relParts = entry.parts.slice(basePrefix.length);
    if (
      relParts.length === 0 ||
      relParts.some(
        (p) => p === '.' || p === '..' || p.includes('\0') || IGNORED_UPLOAD_SEGMENTS.has(p) || p.startsWith('.')
      )
    ) {
      continue;
    }

    const relPath = relParts.join('/');
    if (relPath === 'manifest.json') {
      manifestFile = entry.file;
    }
    resolved.push({ relPath, parts: relParts, file: entry.file });
  }

  if (!manifestFile || resolved.length === 0) {
    throw new Error('Could not find valid extension files inside the uploaded folder.');
  }

  return { manifestFile, files: resolved };
}

function extractExtensionFilesFromFileList(fileList) {
  return extractExtensionFilesFromEntries(Array.from(fileList || []).map((file) => ({ file })));
}

async function decodeZipEntryBytes(compressedSlice, compressionMethod, name) {
  if (compressionMethod === 0) {
    return compressedSlice;
  }
  if (compressionMethod === 8) {
    if (typeof DecompressionStream !== 'function') {
      throw new Error('This browser does not support native ZIP decompression.');
    }
    try {
      const stream = new Blob([compressedSlice])
        .stream()
        .pipeThrough(new DecompressionStream('deflate-raw'));
      const buf = await new Response(stream).arrayBuffer();
      return new Uint8Array(buf);
    } catch {
      throw new Error(`Failed decompressing "${name}" inside the .zip archive.`);
    }
  }
  throw new Error(`Unsupported ZIP compression method (${compressionMethod}) for "${name}".`);
}

async function extractExtensionFilesFromZipFile(zipFile) {
  const MAX_ARCHIVE_BYTES = 80 * 1024 * 1024;
  if (!zipFile || zipFile.size <= 22) {
    throw new Error('Selected .zip file is empty or invalid.');
  }
  if (zipFile.size > MAX_ARCHIVE_BYTES) {
    throw new Error('Selected .zip file exceeds the 80 MB safety limit.');
  }

  const buffer = await zipFile.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  // Locate End of Central Directory (0x06054b50) scanning backwards from EOF
  const minOffset = Math.max(0, bytes.length - 65557);
  let eocdOffset = -1;
  for (let pos = bytes.length - 22; pos >= minOffset; pos -= 1) {
    if (
      bytes[pos] === 0x50 &&
      bytes[pos + 1] === 0x4b &&
      bytes[pos + 2] === 0x05 &&
      bytes[pos + 3] === 0x06
    ) {
      eocdOffset = pos;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error('Invalid .zip archive (missing ZIP central directory).');
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const centralDirSize = view.getUint32(eocdOffset + 12, true);
  const centralDirOffset = view.getUint32(eocdOffset + 16, true);
  if (
    totalEntries === 0xffff ||
    centralDirSize === 0xffffffff ||
    centralDirOffset === 0xffffffff ||
    centralDirOffset + centralDirSize > eocdOffset + 1
  ) {
    throw new Error('Unsupported or corrupted ZIP archive header.');
  }

  const utf8Decoder = new TextDecoder('utf-8');
  const rawEntries = [];
  let cursor = centralDirOffset;
  let totalUncompressed = 0;

  for (let i = 0; i < totalEntries; i += 1) {
    if (cursor + 46 > bytes.length || view.getUint32(cursor, true) !== 0x02014b50) {
      throw new Error('Corrupted ZIP central directory entry.');
    }
    const compressionMethod = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const uncompressedSize = view.getUint32(cursor + 24, true);
    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const localHeaderOffset = view.getUint32(cursor + 42, true);

    const nameStart = cursor + 46;
    const rawName = utf8Decoder.decode(bytes.subarray(nameStart, nameStart + nameLen));
    cursor = nameStart + nameLen + extraLen + commentLen;

    if (!rawName || rawName.endsWith('/')) continue;

    if (
      localHeaderOffset + 30 > bytes.length ||
      view.getUint32(localHeaderOffset, true) !== 0x04034b50
    ) {
      throw new Error(`Corrupted ZIP local header for "${rawName}".`);
    }
    const localNameLen = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > bytes.length) {
      throw new Error(`Truncated ZIP payload for "${rawName}".`);
    }

    totalUncompressed += uncompressedSize;
    if (totalUncompressed > MAX_ARCHIVE_BYTES) {
      throw new Error('Extracted ZIP contents exceed 80 MB safety limit.');
    }

    const parts = rawName.replace(/\\/g, '/').split('/').filter(Boolean);
    rawEntries.push({
      rawName,
      parts,
      compressionMethod,
      compressedSlice: bytes.subarray(dataStart, dataEnd),
    });
  }

  const manifestEntries = rawEntries
    .filter((entry) => entry.parts[entry.parts.length - 1] === 'manifest.json')
    .sort((a, b) => a.parts.length - b.parts.length);

  if (manifestEntries.length === 0) {
    throw new Error('Uploaded .zip archive does not contain a manifest.json file.');
  }

  const basePrefix = manifestEntries[0].parts.slice(0, -1);
  const resolved = [];
  let manifestBytes = null;

  for (const entry of rawEntries) {
    if (entry.parts.length <= basePrefix.length) continue;
    let prefixMatch = true;
    for (let i = 0; i < basePrefix.length; i += 1) {
      if (entry.parts[i] !== basePrefix[i]) {
        prefixMatch = false;
        break;
      }
    }
    if (!prefixMatch) continue;

    const relParts = entry.parts.slice(basePrefix.length);
    if (
      relParts.length === 0 ||
      relParts.some(
        (p) => p === '.' || p === '..' || p.includes('\0') || IGNORED_UPLOAD_SEGMENTS.has(p) || p.startsWith('.')
      )
    ) {
      continue;
    }

    const decodedBytes = await decodeZipEntryBytes(
      entry.compressedSlice,
      entry.compressionMethod,
      entry.rawName
    );
    const relPath = relParts.join('/');
    if (relPath === 'manifest.json') {
      manifestBytes = decodedBytes;
    }
    resolved.push({ relPath, parts: relParts, bytes: decodedBytes });
  }

  if (!manifestBytes || resolved.length === 0) {
    throw new Error('Could not find valid extension files inside the uploaded .zip archive.');
  }

  let manifestText = '';
  try {
    manifestText = new TextDecoder('utf-8').decode(manifestBytes);
  } catch {
    throw new Error('Uploaded manifest.json could not be decoded as UTF-8.');
  }

  return { manifestText, files: resolved };
}

async function writeUploadedFilesToDirectoryHandle(dirHandle, entries) {
  let count = 0;
  for (const entry of entries) {
    let dir = dirHandle;
    for (let i = 0; i < entry.parts.length - 1; i++) {
      dir = await dir.getDirectoryHandle(entry.parts[i], { create: true });
    }
    const fh = await dir.getFileHandle(entry.parts[entry.parts.length - 1], { create: true });
    const dataBytes =
      entry.bytes instanceof Uint8Array
        ? entry.bytes
        : new Uint8Array(await entry.file.arrayBuffer());
    const writable = await fh.createWritable();
    await writable.write(dataBytes);
    await writable.close();
    count += 1;
  }
  return count;
}

$('linkUpdateFolderBtn')?.addEventListener('click', async () => {
  if (typeof window.showDirectoryPicker !== 'function') {
    setUpdateStatus('Automatic folder updates require Chrome or Edge on desktop.', true);
    return;
  }
  try {
    // Must execute synchronously inside click before any await
    const handle = await window.showDirectoryPicker({
      id: 'represence-ext-dir',
      mode: 'readwrite',
    });
    await verifyAndSaveExtensionFolder(handle);
    setUpdateStatus(`Linked "${handle.name}" — ready for automatic in-place updates.`);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return;
    setUpdateStatus(err instanceof Error ? err.message : 'Could not link folder.', true);
  }
});

$('unlinkUpdateFolderBtn')?.addEventListener('click', async () => {
  await deleteExtensionFolderHandle();
  setUpdateStatus('Unlinked Automatic Update Folder.');
});

async function ensureLinkedFolderAccessForManualUpload(actionLabel) {
  if (typeof window.showDirectoryPicker !== 'function') {
    setUpdateStatus('Manual updates require Chrome or Edge on desktop.', true);
    return false;
  }
  if (!cachedUpdateDirHandle) {
    try {
      const picked = await window.showDirectoryPicker({
        id: 'represence-ext-dir',
        mode: 'readwrite',
      });
      await verifyAndSaveExtensionFolder(picked);
      if (navigator.userActivation && !navigator.userActivation.isActive) {
        setUpdateStatus(`Linked "${picked.name}" — click ${actionLabel} again to select your update.`);
        return false;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return false;
      setUpdateStatus(err instanceof Error ? err.message : 'Link your extension folder first.', true);
      return false;
    }
  } else if (cachedUpdateDirPerm !== 'granted' && typeof cachedUpdateDirHandle.requestPermission === 'function') {
    try {
      cachedUpdateDirPerm = await cachedUpdateDirHandle.requestPermission({ mode: 'readwrite' });
      updateFolderSyncUI();
      if (cachedUpdateDirPerm !== 'granted') {
        setUpdateStatus('Folder write permission is required before uploading an update.', true);
        return false;
      }
      if (navigator.userActivation && !navigator.userActivation.isActive) {
        setUpdateStatus(`Folder access granted — click ${actionLabel} again to select your update.`);
        return false;
      }
    } catch {
      setUpdateStatus('Could not obtain folder write permission.', true);
      return false;
    }
  }
  return true;
}

async function installManualUpdateEntries({ manifestText, files, sourceLabel = 'uploaded update' }) {
  let parsedManifest;
  try {
    parsedManifest = JSON.parse(manifestText);
  } catch {
    throw new Error('Uploaded manifest.json is not valid JSON.');
  }
  const targetVersion =
    typeof parsedManifest?.version === 'string' ? parsedManifest.version.trim() : '';
  if (!targetVersion || typeof parsedManifest?.manifest_version !== 'number') {
    throw new Error('Uploaded manifest.json is missing required version or manifest_version.');
  }

  const activeHandle = cachedUpdateDirHandle;
  if (!activeHandle) {
    throw new Error('Click "Link Extension Folder" first so Represence knows where to install.');
  }
  if (cachedUpdateDirPerm !== 'granted' && typeof activeHandle.requestPermission === 'function') {
    cachedUpdateDirPerm = await activeHandle.requestPermission({ mode: 'readwrite' });
    updateFolderSyncUI();
    if (cachedUpdateDirPerm !== 'granted') {
      throw new Error('Folder write permission was denied.');
    }
  }

  setUpdateStatus(`Installing ${sourceLabel} v${targetVersion} (${files.length} files)...`);
  await chrome.runtime
    .sendMessage({
      type: 'PREPARE_TOKEN_FOR_VERSION',
      targetVersion,
    })
    .catch(() => {});
  await chrome.runtime
    .sendMessage({
      type: 'PREPARE_EXTENSION_RELOAD',
      returnUrl: window.location.href,
    })
    .catch(() => {});

  const written = await writeUploadedFilesToDirectoryHandle(activeHandle, files);
  setUpdateStatus(`Installed v${targetVersion} (${written} files) — reloading...`);
  setTimeout(() => {
    chrome.runtime
      .sendMessage({ type: 'RELOAD_EXTENSION', returnUrl: window.location.href })
      .catch(() => {});
  }, 250);
}

function isZipFileCandidate(file) {
  if (!file) return false;
  const name = String(file.name || '').toLowerCase();
  const type = String(file.type || '').toLowerCase();
  return (
    name.endsWith('.zip') ||
    type === 'application/zip' ||
    type === 'application/x-zip-compressed' ||
    type === 'multipart/x-zip'
  );
}

async function readAllDirectoryEntryFiles(dirEntry, prefix = '') {
  const reader = dirEntry.createReader();
  const collected = [];
  const readBatch = () =>
    new Promise((resolve, reject) => {
      reader.readEntries(resolve, reject);
    });

  let batch = await readBatch();
  while (Array.isArray(batch) && batch.length > 0) {
    for (const child of batch) {
      const nextPath = prefix ? `${prefix}/${child.name}` : child.name;
      if (child.isFile) {
        const file = await new Promise((resolve, reject) => child.file(resolve, reject));
        collected.push({ file, relPath: nextPath });
      } else if (child.isDirectory && !IGNORED_UPLOAD_SEGMENTS.has(child.name)) {
        collected.push(...(await readAllDirectoryEntryFiles(child, nextPath)));
      }
    }
    batch = await readBatch();
  }
  return collected;
}

async function processUnifiedManualUpdateEntries(items) {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) return;

  if (list.length === 1 && isZipFileCandidate(list[0].file)) {
    const zipFile = list[0].file;
    setUpdateStatus(`Extracting ${zipFile.name}...`);
    const { manifestText, files } = await extractExtensionFilesFromZipFile(zipFile);
    await installManualUpdateEntries({
      manifestText,
      files,
      sourceLabel: '.zip package',
    });
    return;
  }

  const { manifestFile, files } = extractExtensionFilesFromEntries(list);
  const manifestText = await manifestFile.text();
  await installManualUpdateEntries({
    manifestText,
    files,
    sourceLabel: 'uploaded folder',
  });
}

function setUploadUpdateMenuOpen(open) {
  const btn = $('uploadUpdateBtn');
  const menu = $('uploadUpdateMenu');
  if (!btn || !menu) return;
  menu.hidden = !open;
  btn.setAttribute('aria-expanded', String(Boolean(open)));
}

$('uploadUpdateBtn')?.addEventListener('click', async (e) => {
  e.stopPropagation();
  const menu = $('uploadUpdateMenu');
  if (menu && !menu.hidden) {
    setUploadUpdateMenuOpen(false);
    return;
  }
  const ready = await ensureLinkedFolderAccessForManualUpload('Upload Update (.zip / Folder)');
  if (!ready) return;
  setUploadUpdateMenuOpen(true);
});

$('uploadChooseZipOpt')?.addEventListener('click', (e) => {
  e.stopPropagation();
  setUploadUpdateMenuOpen(false);
  const input = $('manualUploadZipInput');
  if (input) {
    input.value = '';
    input.click();
  }
});

$('uploadChooseFolderOpt')?.addEventListener('click', (e) => {
  e.stopPropagation();
  setUploadUpdateMenuOpen(false);
  const input = $('manualUploadFolderInput');
  if (input) {
    input.value = '';
    input.click();
  }
});

document.addEventListener('click', (e) => {
  const wrap = $('uploadUpdateWrap');
  const menu = $('uploadUpdateMenu');
  if (wrap && menu && !menu.hidden && !wrap.contains(e.target)) {
    setUploadUpdateMenuOpen(false);
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    setUploadUpdateMenuOpen(false);
  }
});

async function handleUnifiedUploadFileList(fileList, inputEl = null) {
  if (!fileList || fileList.length === 0) return;
  const uploadBtn = $('uploadUpdateBtn');
  if (uploadBtn) uploadBtn.disabled = true;

  try {
    const items = Array.from(fileList).map((file) => ({ file }));
    await processUnifiedManualUpdateEntries(items);
  } catch (err) {
    setUpdateStatus(err instanceof Error ? err.message : 'Manual update failed.', true);
  } finally {
    if (inputEl) inputEl.value = '';
    if (uploadBtn) uploadBtn.disabled = false;
  }
}

$('manualUploadFolderInput')?.addEventListener('change', (e) => {
  handleUnifiedUploadFileList(e.target?.files, e.target);
});

$('manualUploadZipInput')?.addEventListener('change', (e) => {
  handleUnifiedUploadFileList(e.target?.files, e.target);
});

const uploadDropTargets = [$('uploadUpdateBtn'), $('githubUpdaterCard')].filter(Boolean);
for (const target of uploadDropTargets) {
  target.addEventListener('dragover', (e) => {
    if (!e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault();
    e.stopPropagation();
    target.classList.add('upload-drop-active');
  });
  target.addEventListener('dragleave', (e) => {
    if (e.currentTarget === target && !target.contains(e.relatedTarget)) {
      target.classList.remove('upload-drop-active');
    }
  });
  target.addEventListener('drop', async (e) => {
    if (!e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault();
    e.stopPropagation();
    uploadDropTargets.forEach((el) => el.classList.remove('upload-drop-active'));
    setUploadUpdateMenuOpen(false);

    const ready = await ensureLinkedFolderAccessForManualUpload('Upload Update (.zip / Folder)');
    if (!ready) return;

    const uploadBtn = $('uploadUpdateBtn');
    if (uploadBtn) uploadBtn.disabled = true;

    try {
      const dtItems = Array.from(e.dataTransfer.items || []);
      const collected = [];
      for (const dtItem of dtItems) {
        if (dtItem.kind !== 'file') continue;
        const entry = typeof dtItem.webkitGetAsEntry === 'function' ? dtItem.webkitGetAsEntry() : null;
        if (entry?.isDirectory) {
          collected.push(...(await readAllDirectoryEntryFiles(entry, entry.name)));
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
      await processUnifiedManualUpdateEntries(collected);
    } catch (err) {
      setUpdateStatus(err instanceof Error ? err.message : 'Manual update failed.', true);
    } finally {
      if (uploadBtn) uploadBtn.disabled = false;
    }
  });
}

function formatVersionOptionLabel(v) {
  if (v.isInstalledOnly) {
    return `v${v.version} (Installed · Local)`;
  }
  const tags = [];
  if (v.isLatest) tags.push('Latest');
  if (v.isCurrent) tags.push('Installed');
  else if (v.isNewer) tags.push('Update');
  else tags.push('Downgrade');
  return tags.length > 0 ? `v${v.version} (${tags.join(' · ')})` : `v${v.version}`;
}

function updateSyncActionButtonLabel() {
  const btn = $('syncGithubUpdateBtn');
  const sel = $('updateVersionSelect');
  if (!btn || !sel) return;
  const selectedVersion = sel.value || '';
  const selectedEntry = availableUpdateVersions.find((v) => v.version === selectedVersion);
  if (selectedEntry) {
    if (selectedEntry.isNewer) {
      btn.textContent = `Upgrade to v${selectedEntry.version}`;
      return;
    }
    if (!selectedEntry.isCurrent) {
      btn.textContent = `Downgrade to v${selectedEntry.version}`;
      return;
    }
  }
  btn.textContent = 'Update & Reload';
}

function seedInstalledVersionOptionIfEmpty() {
  const sel = $('updateVersionSelect');
  if (!sel || availableUpdateVersions.length > 0) return;
  const installed = chrome.runtime.getManifest().version;
  if (sel.options.length <= 1 && !sel.value) {
    const opt = document.createElement('option');
    opt.value = installed;
    opt.textContent = `v${installed} (Installed · Loading others...)`;
    sel.replaceChildren(opt);
    sel.value = installed;
    syncCustomSelect(sel);
  }
}

function renderAvailableVersions(res) {
  const sel = $('updateVersionSelect');
  if (!sel) return;
  const list = Array.isArray(res?.versions) ? res.versions : [];
  availableUpdateVersions = list;

  if (list.length === 0) {
    const installed = chrome.runtime.getManifest().version;
    const opt = document.createElement('option');
    opt.value = installed;
    opt.textContent = `v${installed} (Installed)`;
    sel.replaceChildren(opt);
    sel.value = installed;
    syncCustomSelect(sel);
    updateSyncActionButtonLabel();
    return;
  }

  const prevSelected = sel.value;
  const options = list.map((v) => {
    const opt = document.createElement('option');
    opt.value = v.version;
    opt.textContent = formatVersionOptionLabel(v);
    return opt;
  });
  sel.replaceChildren(...options);

  if (prevSelected && list.some((v) => v.version === prevSelected)) {
    sel.value = prevSelected;
  } else {
    const preferred =
      list.find((v) => v.isCurrent) ||
      list.find((v) => v.isNewer) ||
      list[0];
    if (preferred) sel.value = preferred.version;
  }
  syncCustomSelect(sel);
  updateSyncActionButtonLabel();
}

$('updateVersionSelect')?.addEventListener('change', updateSyncActionButtonLabel);

async function loadAvailableVersions() {
  seedInstalledVersionOptionIfEmpty();
  try {
    const res = await chrome.runtime.sendMessage({ type: 'GET_AVAILABLE_VERSIONS' });
    if (res?.ok) {
      renderAvailableVersions(res);
      return res;
    }
  } catch {
    // Ignore transient load error
  }
  if (availableUpdateVersions.length === 0) {
    renderAvailableVersions({ versions: [] });
  }
  return null;
}

async function runUpdateCheck() {
  setUpdateStatus('Checking for updates...');
  const res = await chrome.runtime.sendMessage({ type: 'GET_AVAILABLE_VERSIONS' });
  if (!res?.ok) {
    setUpdateStatus(res?.error || 'Could not check for updates', true);
    return null;
  }
  renderAvailableVersions(res);
  if (res.updateAvailable) {
    setUpdateStatus(`Update available: v${res.latestVersion} (installed v${res.currentVersion})`);
  } else {
    setUpdateStatus(`Up to date (v${res.currentVersion})`);
  }
  return res;
}

$('checkUpdatesBtn').addEventListener('click', runUpdateCheck);

async function performSettingsUpdateAndReload() {
  const btn = $('syncGithubUpdateBtn');
  const currentVersion = chrome.runtime.getManifest().version;
  const selectedVersion = $('updateVersionSelect')?.value || '';
  let selectedEntry = availableUpdateVersions.find((v) => v.version === selectedVersion);

  // If Current Version is left on Installed and a newer release exists, Update & Reload upgrades to latest
  const latestNewer = availableUpdateVersions.find((v) => v.isNewer);
  if ((!selectedVersion || selectedVersion === currentVersion) && latestNewer) {
    selectedEntry = latestNewer;
  }

  const resolvedTargetVersion = selectedEntry?.version || selectedVersion;
  const resolvedTargetRef = selectedEntry?.ref || '';

  if (selectedEntry?.isInstalledOnly && !latestNewer) {
    setUpdateStatus(`Up to date (v${currentVersion}) — reloading...`);
    setTimeout(() => {
      chrome.runtime.sendMessage({ type: 'RELOAD_EXTENSION' }).catch(() => {});
    }, 350);
    return;
  }

  // Acquire or re-authorize the unpacked folder handle synchronously inside the click gesture
  let activeHandle = cachedUpdateDirHandle;
  let activePerm = cachedUpdateDirPerm;

  if (!activeHandle && typeof window.showDirectoryPicker === 'function') {
    try {
      const picked = await window.showDirectoryPicker({
        id: 'represence-ext-dir',
        mode: 'readwrite',
      });
      activeHandle = await verifyAndSaveExtensionFolder(picked);
      activePerm = cachedUpdateDirPerm;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setUpdateStatus('Folder selection canceled. Link your unpacked folder once to update without manual downloads.');
        return;
      }
      setUpdateStatus(err instanceof Error ? err.message : 'Could not access selected folder.', true);
      return;
    }
  } else if (activeHandle && activePerm !== 'granted' && typeof activeHandle.requestPermission === 'function') {
    try {
      activePerm = await activeHandle.requestPermission({ mode: 'readwrite' });
      cachedUpdateDirPerm = activePerm;
      updateFolderSyncUI();
    } catch {
      activePerm = 'denied';
    }
  }

  if (btn) btn.disabled = true;

  try {
    if (activeHandle && activePerm === 'granted') {
      const targetVer = resolvedTargetVersion;
      const targetRef = resolvedTargetRef;
      const isDowngrade = Boolean(selectedEntry && !selectedEntry.isCurrent && !selectedEntry.isNewer);
      setUpdateStatus(`Downloading v${targetVer || 'latest'} files...`);
      const bundle = await chrome.runtime.sendMessage({
        type: 'FETCH_UPDATE_FILES',
        targetVersion: targetVer,
        targetRef,
      });

      if (bundle?.ok && Array.isArray(bundle.files) && bundle.files.length > 0) {
        const installedVersion = bundle.version || targetVer;
        setUpdateStatus(
          isDowngrade
            ? `Downgrading to v${installedVersion} in-place...`
            : `Installing v${installedVersion} in-place...`
        );
        await chrome.runtime
          .sendMessage({
            type: 'PREPARE_TOKEN_FOR_VERSION',
            targetVersion: installedVersion,
          })
          .catch(() => {});
        await chrome.runtime
          .sendMessage({
            type: 'PREPARE_EXTENSION_RELOAD',
            returnUrl: window.location.href,
          })
          .catch(() => {});
        await writeBundleToDirectoryHandle(activeHandle, bundle.files);
        setUpdateStatus(
          isDowngrade
            ? `Downgraded to v${installedVersion} — reloading...`
            : `Updated to v${installedVersion} — reloading...`
        );
        setTimeout(() => {
          chrome.runtime
            .sendMessage({ type: 'RELOAD_EXTENSION', returnUrl: window.location.href })
            .catch(() => {});
        }, 250);
        return;
      }

      if (bundle?.error) {
        setUpdateStatus(bundle.error, true);
        return;
      }
    }

    setUpdateStatus('Checking for updates...');
    await chrome.runtime
      .sendMessage({
        type: 'PREPARE_EXTENSION_RELOAD',
        returnUrl: window.location.href,
      })
      .catch(() => {});
    const res = await chrome.runtime.sendMessage({
      type: 'TRY_SILENT_UPDATE',
      targetVersion: resolvedTargetRef ? resolvedTargetVersion : '',
      targetRef: resolvedTargetRef,
      force: Boolean(resolvedTargetVersion && resolvedTargetVersion !== currentVersion && resolvedTargetRef),
    });
    if (res?.updated) {
      setUpdateStatus(`Updated to v${res.version} — reloading...`);
      return;
    }

    if (res?.upToDate) {
      setUpdateStatus(`Up to date (v${res.version}) — reloading...`);
      setTimeout(() => {
        chrome.runtime
          .sendMessage({ type: 'RELOAD_EXTENSION', returnUrl: window.location.href })
          .catch(() => {});
      }, 450);
      return;
    }

    const openUrl = res?.releaseUrl || selectedEntry?.releaseUrl;
    if (openUrl) {
      const displayVer = res?.version || resolvedTargetVersion || currentVersion;
      const isZip = /\.zip($|\?)/i.test(openUrl);
      setUpdateStatus(
        isZip
          ? `Downloading v${displayVer} .zip — import it via Upload Update .zip or extract over your folder.`
          : `Opening v${displayVer} release page...`
      );
      await chrome.tabs.create({ url: openUrl, active: true });
      return;
    }

    setUpdateStatus(res?.error || 'Could not update extension.', true);
  } catch (err) {
    setUpdateStatus(err instanceof Error ? err.message : 'Update failed.', true);
  } finally {
    if (btn) btn.disabled = false;
  }
}

$('syncGithubUpdateBtn').addEventListener('click', performSettingsUpdateAndReload);

$('reloadExtBtn').addEventListener('click', async () => {
  setUpdateStatus('Reloading extension...');
  await chrome.runtime.sendMessage({
    type: 'RELOAD_EXTENSION',
    returnUrl: window.location.href,
  });
});

$('forceClearBtn').addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ type: 'CLEAR_PRESENCE' });
  showFeedback('connSaveMsg', 'Presence cleared');
});

$('headerConnectBtn').addEventListener('click', async () => {
  if (state.status?.state === 'connected') {
    await chrome.runtime.sendMessage({ type: 'DISCONNECT_GATEWAY' });
  } else {
    await chrome.runtime.sendMessage({ type: 'CONNECT_GATEWAY' });
  }
  await loadState();
});

const EXPORTABLE_SETTINGS_KEYS = [
  'enabled',
  'autoConnect',
  'showProgressBar',
  'clearOnPause',
  'pausedTimestampMode',
  'autoFetchCover',
  'autoFetchTitle',
  'anilistTitleLanguage',
  'showBrowsingStatus',
  'theme',
  'iconTheme',
  'mode',
  'autoActivityName',
  'autoActivityPlatform',
  'autoActivityType',
  'applicationId',
  'watchLinkEnabled',
  'watchButtonLabel',
  'watchLinkUrl',
  'showWatchButton',
  'linkMediaTitle',
  'linkCoverImage',
  'customPresence',
  'presets',
  'scraper',
];

function sanitizeImportedAppId(rawAppId) {
  const clean = typeof rawAppId === 'string' ? rawAppId.trim() : '';
  if (clean === '1196088332978008164' || clean === '503557087041683458') {
    return '';
  }
  return /^\d{15,24}$/.test(clean) ? clean : '';
}

function sanitizeImportedString(raw, maxLen = 128) {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, maxLen);
}

function sanitizeImportedHttpUrl(raw, maxLen = 512) {
  const clean = sanitizeImportedString(raw, maxLen);
  if (!clean) return '';
  try {
    const parsed = new URL(clean);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
  } catch {
    return '';
  }
  return '';
}

function sanitizeImportedCustomPresence(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const rawType = Number(raw.type);
  const type = [0, 1, 2, 3, 5].includes(rawType) ? rawType : 3;
  const platform =
    typeof raw.platform === 'string' && PLATFORM_META[raw.platform] ? raw.platform : '';
  const tsMode = ['elapsed', 'countdown', 'none'].includes(raw.timestampMode)
    ? raw.timestampMode
    : 'elapsed';
  const rawMinutes = Number(raw.countdownMinutes);
  const countdownMinutes =
    Number.isFinite(rawMinutes) && rawMinutes >= 1 ? Math.min(1440, Math.round(rawMinutes)) : 24;
  const rawStart = Number(raw.customStartTimestamp);
  const customStartTimestamp =
    Number.isFinite(rawStart) && rawStart > 0 ? rawStart : Date.now();

  return {
    type,
    streamUrl: sanitizeImportedHttpUrl(raw.streamUrl),
    name: type === 0 && platform ? '' : sanitizeImportedString(raw.name, 128),
    platform,
    details: sanitizeImportedString(raw.details, 128),
    detailsUrl: sanitizeImportedHttpUrl(raw.detailsUrl),
    state: sanitizeImportedString(raw.state, 128),
    stateUrl: sanitizeImportedHttpUrl(raw.stateUrl),
    largeImageUrl: sanitizeImportedHttpUrl(raw.largeImageUrl),
    largeImageText: sanitizeImportedString(raw.largeImageText, 128),
    largeImageLinkUrl: sanitizeImportedHttpUrl(raw.largeImageLinkUrl),
    smallImageUrl: sanitizeImportedHttpUrl(raw.smallImageUrl),
    smallImageText: sanitizeImportedString(raw.smallImageText, 128),
    timestampMode: tsMode,
    customStartTimestamp,
    countdownMinutes,
    button1Label: sanitizeImportedString(raw.button1Label, 32),
    button1Url: sanitizeImportedHttpUrl(raw.button1Url),
    button2Label: sanitizeImportedString(raw.button2Label, 32),
    button2Url: sanitizeImportedHttpUrl(raw.button2Url),
  };
}

function sanitizeImportedPresets(rawList) {
  if (!Array.isArray(rawList)) return null;
  const out = [];
  for (let i = 0; i < Math.min(rawList.length, 40); i += 1) {
    const item = rawList[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const label = sanitizeImportedString(item.label, 64);
    const data = sanitizeImportedCustomPresence(item.data);
    if (!label || !data) continue;
    const id = sanitizeImportedString(item.id, 64) || `preset-import-${Date.now()}-${i}`;
    out.push({ id, label, data });
  }
  return out;
}

function sanitizeImportedDomainArray(rawArr) {
  if (!Array.isArray(rawArr)) return [];
  const seen = new Set();
  for (let i = 0; i < Math.min(rawArr.length, 250); i += 1) {
    if (typeof rawArr[i] !== 'string') continue;
    const pat = formatReadablePattern(rawArr[i]);
    if (pat) seen.add(pat);
  }
  return Array.from(seen);
}

function sanitizeImportedScraper(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const base = getCurrentScraper();
  const detectAllSites =
    typeof raw.detectAllSites === 'boolean'
      ? raw.detectAllSites
      : raw.domainMode === 'all' || raw.domainMode === 'blocklist'
      ? true
      : Boolean(base.detectAllSites);
  const filterBlocklist =
    typeof raw.filterBlocklist === 'boolean'
      ? raw.filterBlocklist
      : base.filterBlocklist !== false;
  const domainMode = ['all', 'allowlist', 'blocklist'].includes(raw.domainMode)
    ? raw.domainMode
    : detectAllSites
    ? 'all'
    : 'allowlist';
  const excludeHomeTabs =
    typeof raw.excludeHomeTabs === 'boolean'
      ? raw.excludeHomeTabs
      : Boolean(base.excludeHomeTabs);

  const allowlistDomains = Array.isArray(raw.allowlistDomains)
    ? sanitizeImportedDomainArray(raw.allowlistDomains)
    : base.allowlistDomains || [];
  const blocklistDomains = Array.isArray(raw.blocklistDomains)
    ? sanitizeImportedDomainArray(raw.blocklistDomains)
    : base.blocklistDomains || [];
  const excludeHomeDomains = Array.isArray(raw.excludeHomeDomains)
    ? sanitizeImportedDomainArray(raw.excludeHomeDomains)
    : base.excludeHomeDomains || [];

  const gs =
    raw.globalSelectors && typeof raw.globalSelectors === 'object' && !Array.isArray(raw.globalSelectors)
      ? raw.globalSelectors
      : base.globalSelectors || {};
  const globalSelectors = {
    title: sanitizeImportedString(gs.title, 256),
    episode: sanitizeImportedString(gs.episode, 256),
    episodeTitle: sanitizeImportedString(gs.episodeTitle, 256),
    cover: sanitizeImportedString(gs.cover, 256),
  };

  const siteRules = [];
  if (Array.isArray(raw.siteRules)) {
    for (let i = 0; i < Math.min(raw.siteRules.length, 150); i += 1) {
      const r = raw.siteRules[i];
      if (!r || typeof r !== 'object' || Array.isArray(r)) continue;
      const domain = formatReadablePattern(r.domain);
      if (!domain) continue;
      siteRules.push({
        domain,
        title: sanitizeImportedString(r.title, 256),
        episode: sanitizeImportedString(r.episode, 256),
        episodeTitle: sanitizeImportedString(r.episodeTitle, 256),
        cover: sanitizeImportedString(r.cover, 256),
      });
    }
  } else if (Array.isArray(base.siteRules)) {
    siteRules.push(...base.siteRules);
  }

  return {
    seeded: true,
    patternFormatVersion: 4,
    detectAllSites,
    filterBlocklist,
    domainMode,
    allowlistDomains,
    blocklistDomains,
    excludeHomeTabs,
    excludeHomeDomains,
    domains: allowlistDomains,
    globalSelectors,
    siteRules,
  };
}

$('exportSettingsBtn')?.addEventListener('click', async () => {
  try {
    const stored = await chrome.storage.local.get(EXPORTABLE_SETTINGS_KEYS);
    const exportPayload = {
      app: 'Represence',
      version: chrome.runtime.getManifest().version,
      exportedAt: new Date().toISOString(),
      settings: {},
    };
    for (const key of EXPORTABLE_SETTINGS_KEYS) {
      if (stored[key] !== undefined) {
        exportPayload.settings[key] =
          key === 'applicationId' ? sanitizeImportedAppId(stored[key]) : stored[key];
      }
    }
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `represence-settings-v${chrome.runtime.getManifest().version}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showFeedback('backupStatusMsg', 'Exported settings JSON');
  } catch {
    showFeedback('backupStatusMsg', 'Could not export settings', true);
  }
});

$('importSettingsBtn')?.addEventListener('click', () => {
  if ($('importSettingsFile')) {
    $('importSettingsFile').value = '';
    $('importSettingsFile').click();
  }
});

$('importSettingsFile')?.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const source =
      parsed && typeof parsed === 'object' && parsed.settings && typeof parsed.settings === 'object'
        ? parsed.settings
        : parsed;
    if (!source || typeof source !== 'object' || Array.isArray(source)) {
      showFeedback('backupStatusMsg', 'Invalid JSON settings file', true);
      return;
    }

    const patch = {};
    const booleanKeys = new Set([
      'enabled',
      'autoConnect',
      'showProgressBar',
      'clearOnPause',
      'autoFetchCover',
      'autoFetchTitle',
      'showBrowsingStatus',
      'watchLinkEnabled',
      'showWatchButton',
      'linkMediaTitle',
      'linkCoverImage',
    ]);

    for (const key of EXPORTABLE_SETTINGS_KEYS) {
      if (!(key in source)) continue;
      const val = source[key];
      if (booleanKeys.has(key)) {
        if (typeof val === 'boolean') patch[key] = val;
      } else if (key === 'applicationId') {
        patch[key] = sanitizeImportedAppId(val);
      } else if (key === 'theme') {
        if (['system', 'light', 'dark'].includes(val)) patch[key] = val;
      } else if (key === 'iconTheme') {
        if (['auto', 'dark', 'light', 'badge'].includes(val)) patch[key] = val;
      } else if (key === 'mode') {
        if (['auto', 'custom'].includes(val)) patch[key] = val;
      } else if (key === 'pausedTimestampMode') {
        if (['hide', 'line2', 'discord'].includes(val)) patch[key] = val;
      } else if (key === 'anilistTitleLanguage') {
        if (['romaji', 'english', 'native'].includes(val)) patch[key] = val;
      } else if (key === 'autoActivityType') {
        if (['auto', 'watching', 'listening'].includes(val)) patch[key] = val;
      } else if (key === 'autoActivityPlatform') {
        const cleanPlat = typeof val === 'string' && PLATFORM_META[val] ? val : '';
        patch[key] = cleanPlat;
        if (cleanPlat) patch.autoActivityName = '';
      } else if (key === 'autoActivityName') {
        if (!patch.autoActivityPlatform) {
          patch[key] = sanitizeImportedString(val, 128);
        }
      } else if (key === 'watchButtonLabel') {
        patch[key] = sanitizeImportedString(val, 32) || 'Watch Together';
      } else if (key === 'watchLinkUrl') {
        patch[key] = sanitizeImportedHttpUrl(val);
      } else if (key === 'customPresence') {
        const sanitized = sanitizeImportedCustomPresence(val);
        if (sanitized) patch[key] = sanitized;
      } else if (key === 'presets') {
        const sanitized = sanitizeImportedPresets(val);
        if (sanitized) patch[key] = sanitized;
      } else if (key === 'scraper') {
        const sanitized = sanitizeImportedScraper(val);
        if (sanitized) patch[key] = sanitized;
      }
    }

    const importedKeys = Object.keys(patch);
    if (importedKeys.length === 0) {
      showFeedback('backupStatusMsg', 'No valid Represence settings found', true);
      return;
    }

    await saveSettingsPatch(patch);
    showFeedback('backupStatusMsg', `Imported ${importedKeys.length} validated settings`);
  } catch {
    showFeedback('backupStatusMsg', 'Failed to parse JSON settings file', true);
  }
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === 'STATUS_BROADCAST') {
    state.status = msg.status;
    const resolvedMedia = resolveDisplayMediaClient(msg.status?.activeMedia, state.settings);
    $('connStatusText').dataset.state = msg.status.state || 'disconnected';
    const activeVerb = getStatusVerbLabel(state.settings, resolvedMedia);
    $('connStatusText').textContent =
      msg.status?.state === 'connected' && resolvedMedia?.title && state.settings?.mode === 'auto'
        ? `${activeVerb}: ${resolvedMedia.title}`
        : msg.status?.state === 'connected' && resolvedMedia?.isBrowsing && state.settings?.mode === 'auto'
        ? 'Browsing catalog'
        : msg.status.message || 'Disconnected';
    $('headerConnectBtn').textContent = msg.status.state === 'connected' ? 'Disconnect' : 'Connect';
    $('stepConnText').textContent =
      msg.status?.state === 'connected'
        ? `3. Connected${statusUserHandle(msg.status)}`
        : `3. ${msg.status?.message || 'Disconnected'}`;
    if (msg.status?.state === 'connected' && msg.status?.user) {
      $('connAutoLinkBtn').textContent = `Linked as @${msg.status.user.username} (Re-sync)`;
      $('connAutoLinkHint').textContent = 'Discord account linked and encrypted locally.';
    }
    renderDetectedMediaBox(msg.status);
    renderDiscordPreview();
  }
});

function statusUserHandle(st) {
  return st?.user?.username ? ` as @${st.user.username}` : '';
}

// ---------------------------------------------------------------------------
// Terms of Service & Privacy Policy Consent Modal
// ---------------------------------------------------------------------------

function switchLegalDocTab(tab, animate = true) {
  const isPrivacy = tab === 'privacy';
  $('legalTabTosBtn')?.classList.toggle('active', !isPrivacy);
  $('legalTabPrivacyBtn')?.classList.toggle('active', isPrivacy);
  $('legalTabTosBtn')?.setAttribute('aria-selected', !isPrivacy ? 'true' : 'false');
  $('legalTabPrivacyBtn')?.setAttribute('aria-selected', isPrivacy ? 'true' : 'false');
  if ($('legalDocTos')) $('legalDocTos').hidden = isPrivacy;
  if ($('legalDocPrivacy')) $('legalDocPrivacy').hidden = !isPrivacy;
  syncLegalTabsSlider(animate);
}

function openLegalConsentModal(initialDoc = 'tos') {
  const modal = $('legalConsentModal');
  if (!modal) return;
  syncLegalConsentUI(state.settings);
  const checkbox = $('legalConsentCheckbox');
  const acceptBtn = $('acceptLegalConsentBtn');
  if (checkbox) checkbox.checked = false;
  if (acceptBtn) acceptBtn.disabled = true;
  modal.hidden = false;
  switchLegalDocTab(initialDoc, false);
}

function closeLegalConsentModal() {
  const modal = $('legalConsentModal');
  if (modal) modal.hidden = true;
}

$('legalTabTosBtn')?.addEventListener('click', () => switchLegalDocTab('tos'));
$('legalTabPrivacyBtn')?.addEventListener('click', () => switchLegalDocTab('privacy'));
$('openLegalConsentBtn')?.addEventListener('click', () => openLegalConsentModal('tos'));
$('viewLegalDocsBtn')?.addEventListener('click', () => openLegalConsentModal('tos'));
$('closeLegalModalBtn')?.addEventListener('click', closeLegalConsentModal);
$('closeAcceptedLegalBtn')?.addEventListener('click', closeLegalConsentModal);
$('declineLegalConsentBtn')?.addEventListener('click', closeLegalConsentModal);

$('legalConsentModal')?.addEventListener('click', (e) => {
  if (e.target === $('legalConsentModal')) {
    closeLegalConsentModal();
  }
});

$('legalConsentCheckbox')?.addEventListener('change', (e) => {
  if ($('acceptLegalConsentBtn')) {
    $('acceptLegalConsentBtn').disabled = !e.target.checked;
  }
});

// ---------------------------------------------------------------------------
// Release Changelog Modal & Auto Post-Update Popup
// ---------------------------------------------------------------------------

let pendingChangelogAfterConsent = false;

function renderChangelogReleases(res, { highlightVersion = '' } = {}) {
  const container = $('changelogModalBody');
  if (!container) return;
  const releases = Array.isArray(res?.releases) ? res.releases : [];
  const currentVersion = res?.currentVersion || chrome.runtime.getManifest().version;
  const targetVer = highlightVersion || currentVersion;

  if (releases.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'list-item-sub';
    empty.textContent = 'No changelog entries available yet.';
    container.replaceChildren(empty);
    return;
  }

  const cards = releases.map((rel) => {
    const ver = String(rel.version || '').trim();
    const isHighlight = ver === targetVer;
    const isCurrent = ver === currentVersion;

    const card = document.createElement('div');
    card.className = isHighlight ? 'changelog-release highlight' : 'changelog-release';

    const head = document.createElement('div');
    head.className = 'changelog-release-head';

    const left = document.createElement('div');
    left.className = 'changelog-release-left';

    const pill = document.createElement('span');
    pill.className = 'changelog-version-pill';
    pill.textContent = `v${ver}`;

    const title = document.createElement('span');
    title.className = 'changelog-release-title';
    title.textContent = rel.title || `Represence v${ver}`;

    left.append(pill, title);

    if (isCurrent) {
      const badge = document.createElement('span');
      badge.className = 'domain-badge allow';
      badge.textContent = 'Installed';
      left.appendChild(badge);
    }

    head.appendChild(left);

    if (rel.date) {
      const dateEl = document.createElement('span');
      dateEl.className = 'changelog-release-date';
      dateEl.textContent = rel.date;
      head.appendChild(dateEl);
    }

    card.appendChild(head);

    const sections = Array.isArray(rel.sections) ? rel.sections : [];
    for (const sec of sections) {
      const items = Array.isArray(sec?.items) ? sec.items : [];
      if (items.length === 0) continue;
      const secWrap = document.createElement('div');
      if (sec.heading) {
        const h = document.createElement('div');
        h.className = 'changelog-section-title';
        h.textContent = sec.heading;
        secWrap.appendChild(h);
      }
      const ul = document.createElement('ul');
      ul.className = 'changelog-items';
      for (const item of items) {
        const li = document.createElement('li');
        li.textContent = String(item);
        ul.appendChild(li);
      }
      secWrap.appendChild(ul);
      card.appendChild(secWrap);
    }

    return card;
  });

  container.replaceChildren(...cards);
}

async function openChangelogModal({ isPostUpdate = false, meta = null } = {}) {
  const modal = $('changelogModal');
  if (!modal) return;
  const currentVersion = chrome.runtime.getManifest().version;
  const titleEl = $('changelogModalTitle');
  const subtitleEl = $('changelogModalSubtitle');
  const badgeEl = $('changelogModalVersionBadge');

  if (badgeEl) {
    badgeEl.textContent = `v${currentVersion}`;
  }
  if (titleEl) {
    titleEl.textContent = isPostUpdate
      ? `What's New in Represence v${currentVersion}`
      : 'Release Changelog';
  }
  if (subtitleEl) {
    if (isPostUpdate && meta?.previousVersion && meta.previousVersion !== currentVersion) {
      subtitleEl.textContent = `Successfully updated from v${meta.previousVersion} to v${currentVersion}. You can review this anytime in Settings → Changelog.`;
    } else if (isPostUpdate) {
      subtitleEl.textContent = `Represence updated to v${currentVersion}. Review anytime in Settings → Changelog.`;
    } else {
      subtitleEl.textContent = 'Full update history and release notes for Represence.';
    }
  }

  const body = $('changelogModalBody');
  if (body) {
    body.textContent = 'Loading changelog...';
  }
  modal.hidden = false;

  try {
    const res = await chrome.runtime.sendMessage({ type: 'GET_CHANGELOG' });
    if (res?.ok) {
      renderChangelogReleases(res, { highlightVersion: currentVersion });
      const desc = $('changelogSummaryDesc');
      const currentRel = res.releases?.find((r) => r.version === currentVersion);
      if (desc && currentRel?.title) {
        desc.textContent = `v${currentVersion} — ${currentRel.title}`;
      }
    }
  } catch {
    if (body) body.textContent = 'Could not load release changelog.';
  }
}

async function closeChangelogModal() {
  const modal = $('changelogModal');
  if (modal) modal.hidden = true;
  await chrome.runtime.sendMessage({ type: 'DISMISS_CHANGELOG' }).catch(() => {});
}

$('viewChangelogBtn')?.addEventListener('click', () => openChangelogModal({ isPostUpdate: false }));
$('closeChangelogModalBtn')?.addEventListener('click', () => {
  closeChangelogModal();
});
$('dismissChangelogBtn')?.addEventListener('click', () => {
  closeChangelogModal();
});
$('changelogModal')?.addEventListener('click', (e) => {
  if (e.target === $('changelogModal')) {
    closeChangelogModal();
  }
});

$('acceptLegalConsentBtn')?.addEventListener('click', async () => {
  const btn = $('acceptLegalConsentBtn');
  if (btn) btn.disabled = true;
  try {
    await chrome.runtime.sendMessage({ type: 'ACCEPT_LEGAL_CONSENT' });
    closeLegalConsentModal();
    await loadState();
    chrome.runtime.sendMessage({ type: 'SCAN_ACTIVE_TAB' }).then(() => loadState()).catch(() => {});
    if (pendingChangelogAfterConsent) {
      pendingChangelogAfterConsent = false;
      const clRes = await chrome.runtime.sendMessage({ type: 'GET_CHANGELOG' }).catch(() => null);
      if (clRes?.unseenChangelogVersion) {
        await openChangelogModal({ isPostUpdate: true, meta: clRes.lastChangelogMeta });
      }
    }
  } finally {
    if (btn && $('legalConsentCheckbox')) {
      btn.disabled = !$('legalConsentCheckbox').checked;
    }
  }
});

$('revokeLegalConsentBtn')?.addEventListener('click', async () => {
  const btn = $('revokeLegalConsentBtn');
  if (btn) btn.disabled = true;
  try {
    await chrome.runtime.sendMessage({ type: 'REVOKE_LEGAL_CONSENT' });
    closeLegalConsentModal();
    await loadState();
  } finally {
    if (btn) btn.disabled = false;
  }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local' || savingLocalPatch) return;
  const relevantKeys = [
    'hasToken',
    'applicationId',
    'enabled',
    'autoConnect',
    'manuallyDisconnected',
    'showProgressBar',
    'clearOnPause',
    'pausedTimestampMode',
    'autoFetchCover',
    'autoFetchTitle',
    'anilistTitleLanguage',
    'showBrowsingStatus',
    'theme',
    'iconTheme',
    'mode',
    'autoActivityName',
    'autoActivityPlatform',
    'autoActivityType',
    'legalConsentAccepted',
    'watchLinkEnabled',
    'watchButtonLabel',
    'watchLinkUrl',
    'showWatchButton',
    'linkMediaTitle',
    'linkCoverImage',
    'customPresence',
    'presets',
    'scraper',
  ];
  if (relevantKeys.some((k) => k in changes)) {
    loadState().catch(() => {});
  }
});

document.querySelectorAll('select.input').forEach((el) => upgradeCustomSelect(el));

const initialParams = new URLSearchParams(window.location.search);
const initialTab = initialParams.get('tab');
if (initialTab && ['studio', 'scraper', 'connection'].includes(initialTab)) {
  switchTab(initialTab);
} else {
  switchTab('studio');
}
syncTabsSlider(false);
syncModeSwitcherSlider(false);
syncFilterPillsSlider(false);
window.addEventListener('resize', () => {
  syncTabsSlider(false);
  syncModeSwitcherSlider(false);
  syncFilterPillsSlider(false);
  syncLegalTabsSlider(false);
});
if (document.fonts?.ready) {
  document.fonts.ready.then(() => {
    syncTabsSlider(false);
    syncModeSwitcherSlider(false);
    syncFilterPillsSlider(false);
    syncLegalTabsSlider(false);
  });
}

function sendOptionsPageHeartbeat() {
  chrome.runtime
    .sendMessage({ type: 'OPTIONS_HEARTBEAT', url: window.location.href })
    .catch(() => {});
}

sendOptionsPageHeartbeat();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) sendOptionsPageHeartbeat();
});
setInterval(sendOptionsPageHeartbeat, 15000);

refreshOpenTabs().catch(() => {});
refreshUpdateFolderState().catch(() => {});

loadState().then(async () => {
  const legalParam = initialParams.get('legal');
  const currentVersion = chrome.runtime.getManifest().version;
  const changelogRes = await chrome.runtime.sendMessage({ type: 'GET_CHANGELOG' }).catch(() => null);
  const currentRel = changelogRes?.releases?.find((r) => r.version === currentVersion);
  if ($('changelogSummaryDesc') && currentRel?.title) {
    $('changelogSummaryDesc').textContent = `v${currentVersion} — ${currentRel.title}`;
  }

  const hasUnseenUpdateChangelog = Boolean(
    changelogRes?.unseenChangelogVersion && changelogRes.unseenChangelogVersion === currentVersion
  );
  const needsLegalModal =
    !state.settings?.legalConsentAccepted ||
    initialParams.get('onboarding') === '1' ||
    legalParam === 'tos' ||
    legalParam === 'privacy';

  if (needsLegalModal) {
    openLegalConsentModal(legalParam === 'privacy' ? 'privacy' : 'tos');
    if (hasUnseenUpdateChangelog) {
      pendingChangelogAfterConsent = true;
    }
  } else if (hasUnseenUpdateChangelog) {
    await openChangelogModal({
      isPostUpdate: true,
      meta: changelogRes?.lastChangelogMeta,
    });
  } else if (initialParams.get('changelog') === '1') {
    await openChangelogModal({ isPostUpdate: false });
  }

  if (initialParams.get('update') === '1') {
    $('githubUpdaterCard')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    runUpdateCheck();
  } else {
    loadAvailableVersions();
  }
});
chrome.runtime.sendMessage({ type: 'SCAN_ACTIVE_TAB' }).then(() => loadState()).catch(() => {});

setInterval(() => {
  if (state.settings && state.status) {
    renderDiscordPreview();
  }
}, 1000);
