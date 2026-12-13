const ACTIVITY_TYPE_VERBS = {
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

const els = {
  statusLabel: document.getElementById('statusLabel'),
  popupThemeBtn: document.getElementById('popupThemeBtn'),
  openOptionsBtn: document.getElementById('openOptionsBtn'),
  popupVersionLabel: document.getElementById('popupVersionLabel'),
  popupLegalBtn: document.getElementById('popupLegalBtn'),
  popupVersionsToggleBtn: document.getElementById('popupVersionsToggleBtn'),
  closeUpdateBannerBtn: document.getElementById('closeUpdateBannerBtn'),
  updateBanner: document.getElementById('updateBanner'),
  updateBannerText: document.getElementById('updateBannerText'),
  popupUpdateVersionSelect: document.getElementById('popupUpdateVersionSelect'),
  updateNowBtn: document.getElementById('updateNowBtn'),
  popupConsentGate: document.getElementById('popupConsentGate'),
  popupConsentCheck: document.getElementById('popupConsentCheck'),
  popupReadLegalBtn: document.getElementById('popupReadLegalBtn'),
  popupAcceptLegalBtn: document.getElementById('popupAcceptLegalBtn'),
  popupChangelogBanner: document.getElementById('popupChangelogBanner'),
  popupChangelogTitle: document.getElementById('popupChangelogTitle'),
  popupChangelogSubtitle: document.getElementById('popupChangelogSubtitle'),
  popupChangelogList: document.getElementById('popupChangelogList'),
  popupChangelogCloseBtn: document.getElementById('popupChangelogCloseBtn'),
  popupChangelogFullBtn: document.getElementById('popupChangelogFullBtn'),
  popupChangelogOkBtn: document.getElementById('popupChangelogOkBtn'),
  popupOpenChangelogBtn: document.getElementById('popupOpenChangelogBtn'),
  popupModeSlider: document.getElementById('popupModeSlider'),
  modeAutoBtn: document.getElementById('modeAutoBtn'),
  modeCustomBtn: document.getElementById('modeCustomBtn'),
  previewTypeLabel: document.getElementById('previewTypeLabel'),
  previewPlatformBadge: document.getElementById('previewPlatformBadge'),
  previewTimer: document.getElementById('previewTimer'),
  previewArtLink: document.getElementById('previewArtLink'),
  previewArtImg: document.getElementById('previewArtImg'),
  previewArtFallback: document.getElementById('previewArtFallback'),
  previewTitle: document.getElementById('previewTitle'),
  previewDetails: document.getElementById('previewDetails'),
  previewState: document.getElementById('previewState'),
  previewProgressWrap: document.getElementById('previewProgressWrap'),
  previewProgressFill: document.getElementById('previewProgressFill'),
  previewButtons: document.getElementById('previewButtons'),
  customQuickSection: document.getElementById('customQuickSection'),
  quickPresetSelect: document.getElementById('quickPresetSelect'),
  editInStudioBtn: document.getElementById('editInStudioBtn'),
  autoLinkBtn: document.getElementById('autoLinkBtn'),
  toggleManualTokenBtn: document.getElementById('toggleManualTokenBtn'),
  manualTokenBox: document.getElementById('manualTokenBox'),
  popupTokenStatus: document.getElementById('popupTokenStatus'),
  tokenInput: document.getElementById('tokenInput'),
  saveTokenBtn: document.getElementById('saveTokenBtn'),
  clearTokenBtn: document.getElementById('clearTokenBtn'),
  tokenHint: document.getElementById('tokenHint'),
  toggleEnabled: document.getElementById('toggleEnabled'),
  toggleProgress: document.getElementById('toggleProgress'),
  toggleClearPause: document.getElementById('toggleClearPause'),
  toggleBrowsing: document.getElementById('toggleBrowsing'),
  connectBtn: document.getElementById('connectBtn'),
  disconnectClearBtn: document.getElementById('disconnectClearBtn'),
};

let currentState = {
  status: null,
  settings: null,
};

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
  const lang = ALLOWED_ANILIST_TITLE_LANGS.has(settings?.anilistTitleLanguage)
    ? settings.anilistTitleLanguage
    : 'romaji';
  const displayTitle =
    settings?.autoFetchTitle !== false && media.anilistTitles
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
  return {
    ...media,
    title: displayTitle,
    episodeTitle: cleanEpisodeTitleClient(rawEp, media.episode || '', candidateSeries),
  };
}

let lastFailedPopupArtSrc = '';
els.previewArtImg?.addEventListener('error', () => {
  lastFailedPopupArtSrc = els.previewArtImg?.getAttribute('src') || '';
  if (els.previewArtImg) els.previewArtImg.hidden = true;
  if (els.previewArtFallback) els.previewArtFallback.hidden = false;
});

function formatDuration(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function applyTheme(theme) {
  const resolved = ['light', 'dark'].includes(theme) ? theme : 'system';
  if (resolved === 'system') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', resolved);
  }
  if (els.popupThemeBtn) {
    const labelMap = { system: 'System', light: 'Light', dark: 'Dark' };
    els.popupThemeBtn.textContent = labelMap[resolved];
  }
}

const POPUP_LOGO_PATH =
  'M225.811 0H246.339V20.5282H225.811V0ZM82.113 41.0565H41.0565V20.5282H20.5282V0H61.5847V20.5282H82.113V41.0565ZM164.226 123.169H184.754V143.698H164.226V184.754H123.169V41.0565H143.698V20.5282H164.226V0H205.282V20.5282H225.811V41.0565H164.226V123.169ZM82.113 0H102.641V20.5282H82.113V0ZM102.641 20.5282H123.169V41.0565H102.641V20.5282ZM0 20.5282H20.5282V41.0565H0V20.5282ZM41.0565 123.169H82.113V102.641H41.0565V82.113H82.113V41.0565H102.641V184.754H82.113V143.698H41.0565V123.169ZM184.754 82.113H246.339V102.641H266.867V205.282H246.339V246.339H225.811V102.641H205.282V123.169H184.754V82.113ZM184.754 184.754H205.282V205.282H184.754V184.754ZM61.5847 205.282H184.754V225.811H164.226V246.339H123.169V225.811H61.5847V205.282ZM41.0565 225.811H61.5847V246.339H41.0565V225.811ZM205.282 246.339H225.811V266.867H205.282V246.339ZM184.754 266.867H205.282V287.395H184.754V266.867ZM143.698 266.867H164.226V287.395H143.698V266.867ZM164.226 287.395H184.754V307.924H164.226V287.395Z';
const ALLOWED_ICON_THEMES_POPUP = new Set(['auto', 'dark', 'light', 'badge']);
let lastPopupFaviconSig = '';

function getFreshPopupChromePrefersDark() {
  return Boolean(window.matchMedia?.('(prefers-color-scheme: dark)')?.matches);
}

function syncPopupTabFavicon(iconThemeOverride = null) {
  try {
    const iconTheme = ALLOWED_ICON_THEMES_POPUP.has(iconThemeOverride)
      ? iconThemeOverride
      : ALLOWED_ICON_THEMES_POPUP.has(currentState.settings?.iconTheme)
      ? currentState.settings.iconTheme
      : 'auto';
    const isDark = getFreshPopupChromePrefersDark();
    const sig = `${iconTheme}:${isDark}`;
    if (lastPopupFaviconSig === sig) return;

    const canvas = document.createElement('canvas');
    const size = 32;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx || typeof Path2D !== 'function') return;

    const path = new Path2D(POPUP_LOGO_PATH);
    ctx.clearRect(0, 0, size, size);

    if (iconTheme === 'badge') {
      ctx.beginPath();
      ctx.roundRect(1, 1, size - 2, size - 2, 7);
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

    const link = document.getElementById('appFavicon') || document.querySelector('link[rel*="icon"]');
    if (link) {
      link.type = 'image/png';
      link.href = canvas.toDataURL('image/png');
    }
    lastPopupFaviconSig = sig;
  } catch {
    // Ignore canvas errors
  }
}

const chromeThemeMedia =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

function reportChromeThemeToBackground() {
  const isDark = getFreshPopupChromePrefersDark();
  syncPopupTabFavicon();
  chrome.runtime
    .sendMessage({ type: 'CHROME_THEME_CHANGED', isDark })
    .catch(() => {});
}

if (chromeThemeMedia) {
  reportChromeThemeToBackground();
  if (typeof chromeThemeMedia.addEventListener === 'function') {
    chromeThemeMedia.addEventListener('change', reportChromeThemeToBackground);
  } else if (typeof chromeThemeMedia.addListener === 'function') {
    chromeThemeMedia.addListener(reportChromeThemeToBackground);
  }
}
window.addEventListener('focus', reportChromeThemeToBackground);

function createPopupStrokeSvg(size, paths) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  paths.forEach((d) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
  });
  return svg;
}

const popupCustomSelectMap = new WeakMap();
let activePopupSelect = null;

function closePopupCustomSelect() {
  if (!activePopupSelect) return;
  const entry = popupCustomSelectMap.get(activePopupSelect);
  if (entry) {
    entry.menu.hidden = true;
    if (entry.menu.parentElement === document.body) {
      entry.wrap.appendChild(entry.menu);
    }
    entry.trigger.classList.remove('open');
    entry.trigger.setAttribute('aria-expanded', 'false');
  }
  activePopupSelect = null;
}

function positionPopupCustomSelect(entry) {
  const rect = entry.trigger.getBoundingClientRect();
  const minW = Math.max(rect.width, 160);
  const maxW = Math.max(140, window.innerWidth - 16);
  const menuW = Math.min(minW, maxW);
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - menuW - 8));

  entry.menu.style.minWidth = `${menuW}px`;
  entry.menu.style.maxWidth = `${maxW}px`;
  entry.menu.style.left = `${left}px`;

  const estHeight = Math.min(200, Math.max(40, entry.selectEl.options.length * 32 + 10));
  const spaceBelow = window.innerHeight - rect.bottom - 8;
  const spaceAbove = rect.top - 8;
  if (spaceBelow < estHeight && spaceAbove > spaceBelow) {
    entry.menu.style.top = 'auto';
    entry.menu.style.bottom = `${Math.max(8, window.innerHeight - rect.top + 4)}px`;
  } else {
    entry.menu.style.bottom = 'auto';
    entry.menu.style.top = `${Math.min(window.innerHeight - 44, rect.bottom + 4)}px`;
  }
}

function syncPopupCustomSelect(selectEl) {
  const entry = popupCustomSelectMap.get(selectEl);
  if (!entry) return;
  const options = Array.from(selectEl.options || []);
  const selectedOpt = options.find((o) => o.value === selectEl.value) || options[0] || null;
  entry.valueSpan.textContent = selectedOpt ? selectedOpt.textContent : '';

  const buttons = options.map((opt) => {
    const isSelected = opt.value === selectEl.value;
    const item = document.createElement('button');
    item.type = 'button';
    item.className = `rp-select-option${isSelected ? ' selected' : ''}`;
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', isSelected ? 'true' : 'false');

    const label = document.createElement('span');
    label.textContent = opt.textContent;
    item.appendChild(label);

    if (isSelected) {
      const check = createPopupStrokeSvg(12, ['M20 6L9 17l-5-5']);
      check.classList.add('rp-select-check');
      item.appendChild(check);
    }

    item.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const changed = selectEl.value !== opt.value;
      selectEl.value = opt.value;
      syncPopupCustomSelect(selectEl);
      closePopupCustomSelect();
      entry.trigger.focus();
      if (changed) {
        selectEl.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    return item;
  });

  entry.menu.replaceChildren(...buttons);
}

function upgradePopupCustomSelect(selectEl) {
  if (!selectEl) return null;
  if (popupCustomSelectMap.has(selectEl)) {
    syncPopupCustomSelect(selectEl);
    return popupCustomSelectMap.get(selectEl).wrap;
  }

  const wrap = document.createElement('div');
  wrap.className = 'rp-select-wrap';

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'rp-select-trigger';
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute(
    'aria-label',
    selectEl.getAttribute('aria-label') || 'Select option'
  );

  const valueSpan = document.createElement('span');
  valueSpan.className = 'rp-select-value';

  const chevron = createPopupStrokeSvg(13, ['M6 9l6 6 6-6']);
  chevron.classList.add('rp-select-chevron');

  trigger.append(valueSpan, chevron);

  const menu = document.createElement('div');
  menu.className = 'rp-select-menu';
  menu.setAttribute('role', 'listbox');
  menu.hidden = true;

  if (selectEl.parentNode) {
    selectEl.parentNode.insertBefore(wrap, selectEl);
  }
  selectEl.classList.add('rp-native-select');
  selectEl.tabIndex = -1;
  selectEl.setAttribute('aria-hidden', 'true');
  wrap.append(selectEl, trigger, menu);

  const entry = { selectEl, wrap, trigger, valueSpan, menu };
  popupCustomSelectMap.set(selectEl, entry);
  syncPopupCustomSelect(selectEl);

  const openMenu = () => {
    closePopupCustomSelect();
    syncPopupCustomSelect(selectEl);
    document.body.appendChild(menu);
    menu.hidden = false;
    positionPopupCustomSelect(entry);
    trigger.classList.add('open');
    trigger.setAttribute('aria-expanded', 'true');
    activePopupSelect = selectEl;
  };

  trigger.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (menu.hidden) {
      openMenu();
    } else {
      closePopupCustomSelect();
    }
  });

  trigger.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (menu.hidden) {
        openMenu();
      } else if (e.key === 'Enter' || e.key === ' ') {
        closePopupCustomSelect();
      }
    } else if (e.key === 'Escape') {
      closePopupCustomSelect();
    }
  });

  selectEl.addEventListener('focus', () => trigger.focus());
  selectEl.addEventListener('change', () => syncPopupCustomSelect(selectEl));
  return wrap;
}

document.addEventListener('click', (e) => {
  const t = e.target;
  if (t instanceof Element && (t.closest('.rp-select-wrap') || t.closest('.rp-select-menu'))) {
    return;
  }
  closePopupCustomSelect();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closePopupCustomSelect();
});

window.addEventListener('resize', closePopupCustomSelect);

function renderPlatformBadge(platformKey) {
  const target = els.previewPlatformBadge;
  if (!target) return;
  const info = PLATFORM_META[platformKey];
  if (!info) {
    target.hidden = true;
    target.removeAttribute('title');
    target.removeAttribute('aria-label');
    target.replaceChildren();
    return;
  }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('fill-rule', 'evenodd');
  svg.setAttribute('clip-rule', 'evenodd');
  svg.setAttribute('aria-hidden', 'true');
  info.paths.forEach((d) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
  });
  target.title = info.label;
  target.setAttribute('aria-label', info.label);
  target.replaceChildren(svg);
  target.hidden = false;
}

function setPopupLine(el, text, linkUrl) {
  if (!el) return;
  const safeHref = isSafeHttpUrl(linkUrl) ? linkUrl.trim() : '';
  if (safeHref && text) {
    const a = document.createElement('a');
    a.className = 'preview-title-link';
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

function setPopupTitle(text, linkUrl) {
  setPopupLine(els.previewTitle, text, linkUrl);
}

function setPopupArtLink(linkUrl, tooltip) {
  const linkEl = els.previewArtLink;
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

function setButtons(items) {
  els.previewButtons.replaceChildren();
  const normalized = (items || [])
    .map((item) =>
      typeof item === 'string'
        ? { label: item.trim(), url: '' }
        : { label: String(item?.label || '').trim(), url: String(item?.url || '').trim() }
    )
    .filter((item) => item.label.length > 0);

  if (normalized.length === 0) {
    els.previewButtons.hidden = true;
    return;
  }
  normalized.forEach(({ label, url }) => {
    const safeUrl = isSafeHttpUrl(url) ? url : '';
    const el = document.createElement(safeUrl ? 'a' : 'div');
    el.className = 'preview-btn-item';
    el.textContent = label;
    if (safeUrl) {
      el.href = safeUrl;
      el.target = '_blank';
      el.rel = 'noopener noreferrer';
      el.title = safeUrl;
    }
    els.previewButtons.appendChild(el);
  });
  els.previewButtons.hidden = false;
}

function resolvePopupAutoVerb(settings, media) {
  const pref = ['auto', 'watching', 'listening'].includes(settings?.autoActivityType)
    ? settings.autoActivityType
    : 'auto';
  if (pref === 'listening') return 'Listening to';
  if (pref === 'watching') return 'Watching';
  return media?.mediaType === 'audio' ? 'Listening to' : 'Watching';
}

let popupDismissedUpdateBanner = false;

function syncPopupUpdateIndicator(updateAvailable, latestVersion) {
  const currentVersion = chrome.runtime.getManifest().version;
  const hasUpdate = Boolean(updateAvailable && latestVersion && latestVersion !== currentVersion);
  if (els.popupVersionsToggleBtn) {
    els.popupVersionsToggleBtn.classList.toggle('update-ready', hasUpdate);
    els.popupVersionsToggleBtn.textContent = hasUpdate
      ? `Update v${latestVersion}`
      : 'Versions & Updates';
    els.popupVersionsToggleBtn.title = hasUpdate
      ? `Represence v${latestVersion} is available`
      : 'Browse extension versions and updates';
  }
  if (hasUpdate && !popupDismissedUpdateBanner && els.updateBanner) {
    els.updateBanner.hidden = false;
    if (els.updateBannerText) {
      els.updateBannerText.textContent = `Update v${latestVersion} available`;
    }
  }
}

function renderStatus(status, settings) {
  if (!status) return;
  els.statusLabel.dataset.state = status.state || 'disconnected';
  const media = resolveDisplayMediaClient(status.activeMedia, settings);

  const verb =
    resolvePopupAutoVerb(settings, media) === 'Listening to'
      ? 'Listening'
      : 'Watching';
  if (status.state === 'connected' && media?.title && settings?.mode === 'auto') {
    els.statusLabel.textContent = `${verb}: ${media.title}`;
  } else if (status.state === 'connected' && media?.isBrowsing && settings?.mode === 'auto') {
    els.statusLabel.textContent = 'Browsing catalog';
  } else {
    els.statusLabel.textContent = status.message || 'Disconnected';
  }

  syncPopupUpdateIndicator(status.updateAvailable, status.latestVersion);
}

function renderPreview(status, settings) {
  if (!settings) return;
  const isCustom = settings.mode === 'custom';

  if (isCustom) {
    const c = settings.customPresence || {};
    const customType = Number(c.type ?? 3);
    const verb = ACTIVITY_TYPE_VERBS[customType] || 'Watching';
    const customPlatform = PLATFORM_META[c.platform] ? c.platform : '';
    const customName = customType === 0 && customPlatform ? '' : (c.name || '').trim();
    els.previewTypeLabel.textContent = customName ? `${verb} ${customName}` : verb;
    renderPlatformBadge(customPlatform);
    const line1 = (c.details || '').trim();
    const line2 = (c.state || '').trim();
    setPopupTitle(line1 || (line2 ? '\u00A0' : ''), line1 ? c.detailsUrl : '');
    els.previewTitle.hidden = !line1 && !line2;
    setPopupLine(els.previewDetails, line2, line2 ? c.stateUrl : '');
    els.previewDetails.hidden = !line2;
    els.previewState.textContent = '';
    els.previewState.hidden = true;

    setPopupArtLink(c.largeImageLinkUrl, c.largeImageText || c.largeImageLinkUrl);
    const customArtUrl = isSafeHttpUrl(c.largeImageUrl) ? c.largeImageUrl.trim() : '';
    if (customArtUrl && customArtUrl !== lastFailedPopupArtSrc) {
      if (els.previewArtImg.getAttribute('src') !== customArtUrl) {
        els.previewArtImg.src = customArtUrl;
      }
      els.previewArtImg.hidden = false;
      els.previewArtFallback.hidden = true;
    } else {
      els.previewArtImg.hidden = true;
      els.previewArtFallback.hidden = false;
    }

    els.previewProgressWrap.hidden = true;
    if (c.timestampMode === 'elapsed') {
      const elapsedSec = Math.max(0, Math.floor((Date.now() - (c.customStartTimestamp || Date.now())) / 1000));
      els.previewTimer.textContent = `${formatDuration(elapsedSec)} elapsed`;
    } else if (c.timestampMode === 'countdown') {
      els.previewTimer.textContent = `${c.countdownMinutes || 24}m left`;
    } else {
      els.previewTimer.textContent = 'No timer';
    }

    const btns = [
      c.button1Label?.trim() ? { label: c.button1Label.trim(), url: c.button1Url } : null,
      c.button2Label?.trim() ? { label: c.button2Label.trim(), url: c.button2Url } : null,
    ].filter(Boolean);
    setButtons(btns);
    return;
  }

  // Auto Presence preview
  const media = resolveDisplayMediaClient(status?.activeMedia, settings);
  const autoPlatform = settings.autoActivityPlatform || '';
  const headerTarget = (settings.autoActivityName || media?.siteName || '').trim();
  renderPlatformBadge(autoPlatform);

  const watchLinkEnabled = settings.watchLinkEnabled !== false;
  const safeCustomWatchUrl = isSafeHttpUrl(settings.watchLinkUrl) ? settings.watchLinkUrl.trim() : '';
  const safeActiveMediaUrl = isSafeHttpUrl(media?.pageUrl) ? media.pageUrl.trim() : '';
  const resolvedWatchUrl = watchLinkEnabled ? safeCustomWatchUrl || safeActiveMediaUrl : '';
  const watchBtnLabel = (settings.watchButtonLabel || 'Watch Together').trim() || 'Watch Together';
  const showWatchBtnSetting = settings.showWatchButton !== false;
  const linkTitleSetting = settings.linkMediaTitle !== false;
  const linkCoverSetting = settings.linkCoverImage !== false;

  const autoVerb = resolvePopupAutoVerb(settings, media);
  const browseVerbText = autoVerb === 'Listening to' ? 'listen to' : 'watch';

  if (media?.isBrowsing && !media?.hasVideo) {
    els.previewTypeLabel.textContent = headerTarget ? `Playing ${headerTarget}` : 'Playing';
    setPopupTitle('Browsing catalog', linkTitleSetting ? safeActiveMediaUrl : '');
    els.previewTitle.hidden = false;
    els.previewDetails.textContent = media.siteName
      ? `Looking for something to ${browseVerbText} on ${media.siteName}`
      : `Looking for something to ${browseVerbText}`;
    els.previewDetails.hidden = false;
    els.previewState.textContent = 'Catalog';
    els.previewState.hidden = false;
    els.previewTimer.textContent = '';
    setPopupArtLink(
      linkCoverSetting && safeActiveMediaUrl ? safeActiveMediaUrl : '',
      linkCoverSetting && safeActiveMediaUrl ? media.siteName || safeActiveMediaUrl : ''
    );
    const browseArtUrl = isSafeHttpUrl(
      media.coverUrl || media.tabLogoUrl || media.tabFaviconUrl
    )
      ? (media.coverUrl || media.tabLogoUrl || media.tabFaviconUrl).trim()
      : '';
    if (browseArtUrl && browseArtUrl !== lastFailedPopupArtSrc) {
      if (els.previewArtImg.getAttribute('src') !== browseArtUrl) {
        els.previewArtImg.src = browseArtUrl;
      }
      els.previewArtImg.hidden = false;
      els.previewArtFallback.hidden = true;
    } else {
      els.previewArtImg.hidden = true;
      els.previewArtFallback.hidden = false;
    }
    els.previewProgressWrap.hidden = true;
    setButtons(
      settings.applicationId && showWatchBtnSetting && safeActiveMediaUrl
        ? [{ label: 'Open Page', url: safeActiveMediaUrl }]
        : []
    );
    return;
  }

  if (!media || !media.title) {
    els.previewTypeLabel.textContent = headerTarget ? `${autoVerb} ${headerTarget}` : autoVerb;
    setPopupTitle('No active playback detected', '');
    els.previewTitle.hidden = false;
    els.previewDetails.textContent = 'Open a supported site or switch to Custom';
    els.previewDetails.hidden = false;
    els.previewState.textContent = 'Idle';
    els.previewState.hidden = false;
    els.previewTimer.textContent = '00:00';
    setPopupArtLink('', '');
    els.previewArtImg.hidden = true;
    els.previewArtFallback.hidden = false;
    els.previewProgressWrap.hidden = true;
    setButtons([]);
    return;
  }

  els.previewTypeLabel.textContent = headerTarget ? `${autoVerb} ${headerTarget}` : autoVerb;
  setPopupTitle(media.title, linkTitleSetting ? resolvedWatchUrl : '');
  els.previewTitle.hidden = false;
  setPopupArtLink(
    linkCoverSetting ? resolvedWatchUrl : '',
    linkCoverSetting && resolvedWatchUrl ? media.title || resolvedWatchUrl : ''
  );
  const pausedMode = settings.pausedTimestampMode || 'hide';
  const hasRawDuration = Number.isFinite(media.duration) && media.duration > 0;
  const hasDuration = (settings.showProgressBar || (media.isPaused && pausedMode === 'discord')) && hasRawDuration;
  let descPart = '';
  if (media.episode) {
    const epTitlePart = media.episodeTitle ? ` - ${media.episodeTitle}` : '';
    descPart = `Episode ${media.episode}${epTitlePart}`;
  } else if (media.episodeTitle) {
    descPart = media.episodeTitle;
  }

  if (media.isPaused) {
    if (pausedMode === 'line2') {
      let timePart = '';
      if (hasRawDuration) {
        timePart = `${formatDuration(media.currentTime)} - ${formatDuration(media.duration)}`;
      } else if (Number.isFinite(media.currentTime) && media.currentTime > 0) {
        timePart = formatDuration(media.currentTime);
      }
      const combined = [descPart, timePart].filter(Boolean).join(' · ');
      els.previewDetails.textContent = combined ? `${combined} (Paused)` : '(Paused)';
    } else {
      els.previewDetails.textContent = descPart ? `${descPart} (Paused)` : 'Paused';
    }
  } else {
    els.previewDetails.textContent = descPart;
  }
  els.previewDetails.hidden = !els.previewDetails.textContent;
  els.previewState.textContent = media.isPaused ? 'Paused' : 'Playing';
  els.previewState.hidden = false;

  const autoCoverUrl = isSafeHttpUrl(
    media.coverUrl || media.tabLogoUrl || media.tabFaviconUrl
  )
    ? (media.coverUrl || media.tabLogoUrl || media.tabFaviconUrl).trim()
    : '';
  if (autoCoverUrl && autoCoverUrl !== lastFailedPopupArtSrc) {
    if (els.previewArtImg.getAttribute('src') !== autoCoverUrl) {
      els.previewArtImg.src = autoCoverUrl;
    }
    els.previewArtImg.hidden = false;
    els.previewArtFallback.hidden = true;
  } else {
    els.previewArtImg.hidden = true;
    els.previewArtFallback.hidden = false;
  }

  const pausedElapsedSec = media.isPaused
    ? Math.max(0, Math.floor((Date.now() - (media.pausedAt || media.updatedAt || Date.now())) / 1000))
    : 0;

  if (media.isPaused && pausedMode === 'line2') {
    els.previewProgressWrap.hidden = true;
    els.previewTimer.textContent = 'Paused';
  } else if (media.isPaused && pausedMode === 'hide') {
    els.previewProgressWrap.hidden = true;
    els.previewTimer.textContent = `${formatDuration(pausedElapsedSec)} elapsed`;
  } else if (hasDuration) {
    const displayTime = media.isPaused
      ? Math.min(media.duration, Math.max(0, (media.currentTime || 0) + pausedElapsedSec))
      : media.currentTime || 0;
    const pct = Math.min(100, Math.max(0, (displayTime / media.duration) * 100));
    els.previewProgressFill.style.width = `${pct.toFixed(1)}%`;
    els.previewProgressWrap.hidden = false;
    els.previewTimer.textContent = `${formatDuration(displayTime)} / ${formatDuration(media.duration)}`;
  } else {
    els.previewProgressWrap.hidden = true;
    const displayElapsed = media.isPaused
      ? Math.max(0, Math.floor((media.currentTime || 0) + pausedElapsedSec))
      : media.currentTime || 0;
    els.previewTimer.textContent = formatDuration(displayElapsed);
  }

  setButtons(
    showWatchBtnSetting && resolvedWatchUrl ? [{ label: watchBtnLabel, url: resolvedWatchUrl }] : []
  );
}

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

function normalizePopupPresetData(data) {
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

function doesPopupPresetMatchCustom(presetData, activeCustom) {
  if (!presetData || !activeCustom) return false;
  const a = normalizePopupPresetData(presetData);
  const b = normalizePopupPresetData(activeCustom);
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

function renderPresets(presets, activeCustom) {
  const list = Array.isArray(presets) ? presets : [];
  els.quickPresetSelect.replaceChildren();
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = list.length === 0 ? 'No saved presets yet...' : 'Select a saved preset...';
  els.quickPresetSelect.appendChild(placeholder);

  list.forEach((preset) => {
    const opt = document.createElement('option');
    opt.value = preset.id;
    opt.textContent = preset.label;
    if (activeCustom && doesPopupPresetMatchCustom(preset.data, activeCustom)) {
      opt.selected = true;
    }
    els.quickPresetSelect.appendChild(opt);
  });
  syncPopupCustomSelect(els.quickPresetSelect);
}

function renderAll(status, settings) {
  currentState = { status, settings };
  if (!settings) return;

  applyTheme(settings.theme || 'system');
  syncPopupTabFavicon(settings.iconTheme || 'auto');

  const consentAccepted = Boolean(settings.legalConsentAccepted);
  if (els.popupConsentGate) {
    els.popupConsentGate.hidden = consentAccepted;
  }
  [
    els.autoLinkBtn,
    els.saveTokenBtn,
    els.connectBtn,
    els.toggleEnabled,
    els.toggleProgress,
    els.toggleClearPause,
    els.toggleBrowsing,
  ].forEach((control) => {
    if (control) control.disabled = !consentAccepted;
  });

  const isCustom = settings.mode === 'custom';
  els.modeAutoBtn.classList.toggle('active', !isCustom);
  els.modeCustomBtn.classList.toggle('active', isCustom);
  syncPopupModeSlider(true);
  els.customQuickSection.hidden = !isCustom;

  const hasToken = Boolean(settings.hasToken);
  if (els.popupTokenStatus) {
    els.popupTokenStatus.textContent = hasToken ? 'Token saved (encrypted)' : 'No token saved';
    els.popupTokenStatus.className = hasToken ? 'status-pill saved' : 'status-pill';
  }

  // Write-only token field: never populate existing token
  if (document.activeElement !== els.tokenInput) {
    els.tokenInput.value = '';
  }

  els.toggleEnabled.checked = settings.enabled !== false;
  els.toggleProgress.checked = settings.showProgressBar !== false;
  els.toggleClearPause.checked = Boolean(settings.clearOnPause);
  if (els.toggleBrowsing) {
    els.toggleBrowsing.checked = Boolean(settings.showBrowsingStatus);
  }

  renderPresets(settings.presets, settings.customPresence);
  renderStatus(status, settings);
  renderPreview(status, settings);

  if (status?.state === 'connected' && status?.user) {
    els.autoLinkBtn.textContent = `Linked as @${status.user.username} (Re-sync)`;
    els.tokenHint.textContent = 'Discord account linked and encrypted locally.';
  } else if (hasToken) {
    els.autoLinkBtn.textContent = 'Re-sync Discord Account';
    els.tokenHint.textContent = 'Encrypted token saved locally.';
  } else {
    els.autoLinkBtn.textContent = 'Link Discord Account';
    els.tokenHint.textContent = 'Opens Discord Web to link your account securely.';
  }
}

async function syncPopupChangelogBanner(settings) {
  if (!els.popupChangelogBanner) return;
  if (!settings?.legalConsentAccepted) {
    els.popupChangelogBanner.hidden = true;
    return;
  }
  try {
    const res = await chrome.runtime.sendMessage({ type: 'GET_CHANGELOG' });
    const currentVersion = res?.currentVersion || chrome.runtime.getManifest().version;
    if (!res?.ok || !res.unseenChangelogVersion || res.unseenChangelogVersion !== currentVersion) {
      els.popupChangelogBanner.hidden = true;
      return;
    }

    const rel =
      res.releases?.find((r) => r.version === currentVersion) || res.releases?.[0] || null;
    if (els.popupChangelogTitle) {
      els.popupChangelogTitle.textContent = `Updated to v${currentVersion}`;
    }
    if (els.popupChangelogSubtitle) {
      const prev = res.lastChangelogMeta?.previousVersion;
      els.popupChangelogSubtitle.textContent =
        prev && prev !== currentVersion
          ? `v${prev} → v${currentVersion}${rel?.title ? ` · ${rel.title}` : ''}`
          : rel?.title || "What's new in this update";
    }
    if (els.popupChangelogList) {
      const items = [];
      for (const sec of rel?.sections || []) {
        for (const it of sec?.items || []) {
          items.push(it);
        }
      }
      const listNodes = (items.length > 0 ? items.slice(0, 6) : [`Updated to Represence v${currentVersion}.`]).map(
        (txt) => {
          const li = document.createElement('li');
          li.textContent = String(txt);
          return li;
        }
      );
      els.popupChangelogList.replaceChildren(...listNodes);
    }
    els.popupChangelogBanner.hidden = false;
  } catch {
    els.popupChangelogBanner.hidden = true;
  }
}

async function dismissPopupChangelogBanner() {
  if (els.popupChangelogBanner) {
    els.popupChangelogBanner.hidden = true;
  }
  await chrome.runtime.sendMessage({ type: 'DISMISS_CHANGELOG' }).catch(() => {});
}

async function refreshState() {
  const res = await chrome.runtime.sendMessage({ type: 'GET_STATUS' });
  if (res) {
    renderAll(res.status, res.settings);
    syncPopupChangelogBanner(res.settings).catch(() => {});
  }
}

async function updateSettings(patch) {
  await chrome.storage.local.set(patch);
  await chrome.runtime.sendMessage({ type: 'SETTINGS_UPDATED' });
  await refreshState();
}

// Event bindings
els.openOptionsBtn.addEventListener('click', () => chrome.runtime.openOptionsPage());
els.editInStudioBtn.addEventListener('click', () => chrome.runtime.openOptionsPage());

els.popupConsentCheck?.addEventListener('change', (e) => {
  if (els.popupAcceptLegalBtn) {
    els.popupAcceptLegalBtn.disabled = !e.target.checked;
  }
});

els.popupReadLegalBtn?.addEventListener('click', () => {
  chrome.tabs.create({
    url: chrome.runtime.getURL('options.html?legal=tos'),
    active: true,
  });
});

els.popupLegalBtn?.addEventListener('click', () => {
  chrome.tabs.create({
    url: chrome.runtime.getURL('options.html?legal=tos'),
    active: true,
  });
});

els.popupAcceptLegalBtn?.addEventListener('click', async () => {
  if (!els.popupAcceptLegalBtn) return;
  els.popupAcceptLegalBtn.disabled = true;
  try {
    await chrome.runtime.sendMessage({ type: 'ACCEPT_LEGAL_CONSENT' });
    await refreshState();
    await chrome.runtime.sendMessage({ type: 'SCAN_ACTIVE_TAB' }).catch(() => {});
    await refreshState();
  } finally {
    if (els.popupConsentCheck) {
      els.popupAcceptLegalBtn.disabled = !els.popupConsentCheck.checked;
    }
  }
});

els.popupThemeBtn?.addEventListener('click', () => {
  const order = ['system', 'light', 'dark'];
  const current = currentState.settings?.theme || 'system';
  const next = order[(order.indexOf(current) + 1) % order.length];
  applyTheme(next);
  updateSettings({ theme: next });
});

function syncPopupModeSlider(animate = true) {
  const container = document.querySelector('.segmented');
  const slider = els.popupModeSlider;
  if (!container || !slider) return;
  const activeEl = container.querySelector('.seg-btn.active');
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

els.modeAutoBtn.addEventListener('click', () => {
  els.modeAutoBtn.classList.add('active');
  els.modeCustomBtn.classList.remove('active');
  syncPopupModeSlider(true);
  updateSettings({ mode: 'auto' });
});
els.modeCustomBtn.addEventListener('click', () => {
  els.modeAutoBtn.classList.remove('active');
  els.modeCustomBtn.classList.add('active');
  syncPopupModeSlider(true);
  updateSettings({ mode: 'custom' });
});

els.toggleManualTokenBtn.addEventListener('click', () => {
  const isHidden = els.manualTokenBox.hidden;
  els.manualTokenBox.hidden = !isHidden;
  els.toggleManualTokenBtn.textContent = isHidden ? 'Hide' : 'Manual';
  els.tokenInput.value = '';
});

els.autoLinkBtn.addEventListener('click', async () => {
  els.autoLinkBtn.disabled = true;
  els.autoLinkBtn.textContent = 'Opening Discord...';
  const res = await chrome.runtime.sendMessage({ type: 'AUTO_LINK_DISCORD' });
  els.autoLinkBtn.disabled = false;
  if (res?.consentRequired) {
    els.tokenHint.textContent = res.error || 'Accept Terms & Privacy first.';
  } else if (res?.linked) {
    els.tokenHint.textContent = 'Discord account linked and ready.';
  } else if (res?.pendingLogin) {
    els.tokenHint.textContent = res.message;
  } else {
    els.tokenHint.textContent = 'Sign in on discord.com/app and try again.';
  }
  await refreshState();
});

els.saveTokenBtn.addEventListener('click', async () => {
  const raw = els.tokenInput.value.trim();
  els.tokenInput.value = '';
  if (!raw) {
    els.tokenHint.textContent = 'Enter a token before saving.';
    return;
  }
  const res = await chrome.runtime.sendMessage({ type: 'SAVE_TOKEN', token: raw });
  els.tokenHint.textContent = res?.ok
    ? 'Token encrypted and saved locally.'
    : res?.error || 'Could not save token.';
  await refreshState();
});

els.clearTokenBtn.addEventListener('click', async () => {
  els.tokenInput.value = '';
  await chrome.runtime.sendMessage({ type: 'CLEAR_TOKEN' });
  els.tokenHint.textContent = 'Saved token cleared.';
  await refreshState();
});

els.toggleEnabled.addEventListener('change', (e) => updateSettings({ enabled: e.target.checked }));
els.toggleProgress.addEventListener('change', (e) => updateSettings({ showProgressBar: e.target.checked }));
els.toggleClearPause.addEventListener('change', (e) => updateSettings({ clearOnPause: e.target.checked }));
els.toggleBrowsing?.addEventListener('change', (e) => updateSettings({ showBrowsingStatus: e.target.checked }));

els.quickPresetSelect.addEventListener('change', async (e) => {
  const id = e.target.value;
  if (!id || !currentState.settings) return;
  const preset = (currentState.settings.presets || []).find((p) => p.id === id);
  if (!preset) return;
  await updateSettings({
    mode: 'custom',
    customPresence: {
      ...normalizePopupPresetData(preset.data),
      customStartTimestamp: Date.now(),
    },
  });
});

els.connectBtn.addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ type: 'CONNECT_GATEWAY' });
  await refreshState();
});

els.disconnectClearBtn.addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ type: 'DISCONNECT_GATEWAY' });
  await refreshState();
});

let popupAvailableVersions = [];

function renderPopupVersionOptions(res) {
  const sel = els.popupUpdateVersionSelect;
  if (!sel) return;
  const list = Array.isArray(res?.versions) ? res.versions : [];
  popupAvailableVersions = list;

  const opts = list.map((v) => {
    const opt = document.createElement('option');
    opt.value = v.version;
    const tags = [];
    if (v.isLatest) tags.push('Latest');
    if (v.isCurrent) tags.push('Installed');
    else if (v.isNewer) tags.push('Update');
    else tags.push('Downgrade');
    opt.textContent = tags.length > 0 ? `v${v.version} (${tags.join(' · ')})` : `v${v.version}`;
    return opt;
  });

  if (opts.length === 0 && res?.latestVersion) {
    const opt = document.createElement('option');
    opt.value = res.latestVersion;
    opt.textContent = `v${res.latestVersion} (Latest)`;
    opts.push(opt);
  }

  sel.replaceChildren(...opts);
  const preferred = list.find((v) => v.isNewer) || list.find((v) => v.isCurrent) || list[0];
  if (preferred) {
    sel.value = preferred.version;
  }
  syncPopupCustomSelect(sel);
}

els.updateNowBtn?.addEventListener('click', async () => {
  els.updateNowBtn.disabled = true;
  els.updateNowBtn.textContent = 'Updating...';
  const selectedVersion = els.popupUpdateVersionSelect?.value || '';
  const selectedEntry = popupAvailableVersions.find((v) => v.version === selectedVersion);
  const currentVersion = chrome.runtime.getManifest().version;

  try {
    const res = await chrome.runtime.sendMessage({
      type: 'TRY_SILENT_UPDATE',
      targetVersion: selectedEntry?.version || selectedVersion,
      targetRef: selectedEntry?.ref || '',
      force: Boolean(selectedVersion && selectedVersion !== currentVersion),
    });
    if (res?.updated) {
      if (els.updateBannerText) {
        els.updateBannerText.textContent = `Updated to v${res.version} — reloading...`;
      }
      return;
    }
    if (res?.upToDate) {
      if (els.updateBannerText) {
        els.updateBannerText.textContent = `Up to date (v${res.version})`;
      }
      setTimeout(() => {
        if (els.updateBanner) els.updateBanner.hidden = true;
      }, 1500);
      return;
    }
    if (res?.reason === 'no_handle' || res?.reason === 'needs_permission') {
      chrome.tabs.create({
        url: chrome.runtime.getURL('options.html?tab=connection&update=1'),
        active: true,
      });
      return;
    }
    const openUrl = res?.releaseUrl || selectedEntry?.releaseUrl;
    if (openUrl) {
      const displayVer = res?.version || selectedVersion || currentVersion;
      const isZip = /\.zip($|\?)/i.test(openUrl);
      if (els.updateBannerText) {
        els.updateBannerText.textContent = isZip
          ? `Downloading v${displayVer} .zip...`
          : `Opening v${displayVer} release...`;
      }
      await chrome.tabs.create({ url: openUrl, active: true });
      return;
    }
  } catch {
    // Fallback to settings update check
  } finally {
    els.updateNowBtn.disabled = false;
    els.updateNowBtn.textContent = 'Update Now';
  }

  chrome.tabs.create({
    url: chrome.runtime.getURL('options.html?tab=connection&update=1'),
    active: true,
  });
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === 'STATUS_BROADCAST') {
    currentState.status = msg.status;
    renderStatus(msg.status, currentState.settings);
    renderPreview(msg.status, currentState.settings);
  }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local') return;
  const relevantKeys = [
    'hasToken',
    'enabled',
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
    'availableUpdateVersion',
  ];
  if (relevantKeys.some((k) => k in changes)) {
    refreshState().catch(() => {});
  }
});

els.popupVersionsToggleBtn?.addEventListener('click', async () => {
  if (!els.updateBanner) return;
  const nextHidden = !els.updateBanner.hidden;
  els.updateBanner.hidden = nextHidden;
  if (nextHidden) {
    popupDismissedUpdateBanner = true;
    closePopupCustomSelect();
    return;
  }
  popupDismissedUpdateBanner = false;
  if (popupAvailableVersions.length === 0) {
    if (els.updateBannerText) els.updateBannerText.textContent = 'Loading versions...';
    try {
      const res = await chrome.runtime.sendMessage({ type: 'GET_AVAILABLE_VERSIONS' });
      if (res?.ok) {
        renderPopupVersionOptions(res);
        syncPopupUpdateIndicator(res.updateAvailable, res.latestVersion);
        if (els.updateBannerText) {
          els.updateBannerText.textContent = res.updateAvailable
            ? `Update v${res.latestVersion} available`
            : `Extension Versions (v${chrome.runtime.getManifest().version})`;
        }
      }
    } catch {
      if (els.updateBannerText) els.updateBannerText.textContent = 'Could not load versions';
    }
  }
});

els.popupChangelogCloseBtn?.addEventListener('click', dismissPopupChangelogBanner);
els.popupChangelogOkBtn?.addEventListener('click', dismissPopupChangelogBanner);
els.popupChangelogFullBtn?.addEventListener('click', async () => {
  await dismissPopupChangelogBanner();
  chrome.tabs.create({
    url: chrome.runtime.getURL('options.html?tab=connection&changelog=1'),
    active: true,
  });
});
els.popupOpenChangelogBtn?.addEventListener('click', () => {
  chrome.tabs.create({
    url: chrome.runtime.getURL('options.html?tab=connection&changelog=1'),
    active: true,
  });
});

els.closeUpdateBannerBtn?.addEventListener('click', () => {
  popupDismissedUpdateBanner = true;
  closePopupCustomSelect();
  if (els.updateBanner) els.updateBanner.hidden = true;
});

upgradePopupCustomSelect(els.quickPresetSelect);
if (els.popupUpdateVersionSelect) {
  upgradePopupCustomSelect(els.popupUpdateVersionSelect);
}

if (els.popupVersionLabel) {
  els.popupVersionLabel.textContent = `v${chrome.runtime.getManifest().version}`;
}

syncPopupModeSlider(false);
window.addEventListener('resize', () => syncPopupModeSlider(false));
if (document.fonts?.ready) {
  document.fonts.ready.then(() => syncPopupModeSlider(false));
}
refreshState();
chrome.runtime.sendMessage({ type: 'SCAN_ACTIVE_TAB' }).then(() => refreshState()).catch(() => {});
chrome.runtime
  .sendMessage({ type: 'GET_AVAILABLE_VERSIONS' })
  .then((res) => {
    if (res?.ok) {
      renderPopupVersionOptions(res);
      syncPopupUpdateIndicator(res.updateAvailable, res.latestVersion);
      if (els.updateBannerText) {
        els.updateBannerText.textContent = res.updateAvailable
          ? `Update v${res.latestVersion} available`
          : `Extension Versions (v${chrome.runtime.getManifest().version})`;
      }
      if (res.updateAvailable && !popupDismissedUpdateBanner && els.updateBanner) {
        els.updateBanner.hidden = false;
      }
    }
  })
  .catch(() => {});

setInterval(() => {
  if (currentState.status && currentState.settings) {
    renderPreview(currentState.status, currentState.settings);
  }
}, 1000);
