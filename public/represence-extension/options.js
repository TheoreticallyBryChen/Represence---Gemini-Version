const ACTIVITY_VERBS = {
  0: 'Playing',
  1: 'Streaming',
  2: 'Listening to',
  3: 'Watching',
  5: 'Competing in',
};

let state = {
  status: null,
  settings: null,
};

let activeTabId = 'studio';
let domainSearchQuery = '';

const $ = (id) => document.getElementById(id);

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

function safeImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

function createTrashIconSvg() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '15');
  svg.setAttribute('height', '15');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  ['M3 6h18', 'M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6', 'M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2'].forEach((d) => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  });
  return svg;
}

function renderButtonsPreview(labels) {
  const wrap = $('dcButtons');
  wrap.replaceChildren();
  if (!labels || labels.length === 0) {
    wrap.hidden = true;
    return;
  }
  labels.forEach((label) => {
    const div = document.createElement('div');
    div.className = 'dc-btn-preview';
    div.textContent = label;
    wrap.appendChild(div);
  });
  wrap.hidden = false;
}

function showFeedback(elId, msg) {
  const el = $(elId);
  if (!el) return;
  el.textContent = msg;
  setTimeout(() => {
    if (el.textContent === msg) el.textContent = '';
  }, 3000);
}

// ---------------------------------------------------------------------------
// Theme Management (System Default / Light / Dark)
// ---------------------------------------------------------------------------

function applyTheme(theme) {
  const mode = theme === 'light' || theme === 'dark' ? theme : 'system';
  if (mode === 'system') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', mode);
  }
  const label = mode === 'light' ? 'Theme: Light' : mode === 'dark' ? 'Theme: Dark' : 'Theme: System';
  if ($('themeCycleLabel')) {
    $('themeCycleLabel').textContent = label;
  }
  if ($('connThemeSelect')) {
    $('connThemeSelect').value = mode;
  }
}

$('themeCycleBtn')?.addEventListener('click', () => {
  const current = state.settings?.theme || 'system';
  const next = current === 'system' ? 'light' : current === 'light' ? 'dark' : 'system';
  applyTheme(next);
  saveSettingsPatch({ theme: next });
});

$('connThemeSelect')?.addEventListener('change', (e) => {
  const next = e.target.value;
  applyTheme(next);
  saveSettingsPatch({ theme: next });
});

// ---------------------------------------------------------------------------
// Tab Navigation & Topbar Mode Switcher Visibility
// ---------------------------------------------------------------------------

function updateModeSwitcherVisibility() {
  const switcher = $('topbarModeSwitcher');
  if (!switcher) return;
  switcher.hidden = !(activeTabId === 'studio' || activeTabId === 'connection');
}

function switchTab(tabId) {
  activeTabId = tabId;
  document.querySelectorAll('.tab-btn').forEach((b) => {
    const active = b.dataset.tab === tabId;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    const active = panel.id === `tab-${tabId}`;
    panel.hidden = !active;
    panel.classList.toggle('active', active);
  });
  updateModeSwitcherVisibility();
}

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

$('brandHomeBtn').addEventListener('click', () => switchTab('studio'));
$('stepTokenShortcut').addEventListener('click', () => switchTab('connection'));
$('stepModeShortcut').addEventListener('click', () => switchTab('studio'));

// ---------------------------------------------------------------------------
// Live Discord Card Preview
// ---------------------------------------------------------------------------

function getStudioCustomDraft() {
  const existingStart = state.settings?.customPresence?.customStartTimestamp || Date.now();
  return {
    type: Number($('studioActivityType').value),
    streamUrl: $('customStreamUrl').value.trim(),
    name: $('customName').value.trim() || 'Represence',
    details: $('customDetails').value.trim(),
    state: $('customState').value.trim(),
    largeImageUrl: $('customLargeImg').value.trim(),
    largeImageText: $('customLargeText').value.trim(),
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

function renderDiscordPreview() {
  const settings = state.settings;
  const status = state.status;
  if (!settings) return;

  const safeAvatar = safeImageUrl(status?.user?.avatar);
  if (status?.user) {
    $('dcDisplayName').textContent = status.user.globalName || status.user.username;
    $('dcUsername').textContent = status.user.username;
    if (safeAvatar) {
      $('dcAvatarImg').src = safeAvatar;
      $('dcAvatarImg').hidden = false;
      $('dcAvatarFallback').hidden = true;
    } else {
      $('dcAvatarImg').removeAttribute('src');
      $('dcAvatarImg').hidden = true;
      $('dcAvatarFallback').hidden = false;
      $('dcAvatarFallback').textContent = (status.user.username || 'R')[0].toUpperCase();
    }
  } else {
    $('dcDisplayName').textContent = 'Discord User';
    $('dcUsername').textContent = 'represence';
    $('dcAvatarImg').removeAttribute('src');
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
    $('dcActivityKicker').textContent = `${verb} ${draft.name}`;
    $('dcTitle').textContent = draft.details || draft.name;
    $('dcDetails').textContent = draft.state || '';
    $('dcState').textContent = '';

    const safeLarge = safeImageUrl(draft.largeImageUrl);
    if (safeLarge) {
      $('dcLargeImg').src = safeLarge;
      $('dcLargeImg').title = draft.largeImageText || '';
      $('dcLargeImg').hidden = false;
      $('dcLargeFallback').hidden = true;
    } else {
      $('dcLargeImg').removeAttribute('src');
      $('dcLargeImg').hidden = true;
      $('dcLargeFallback').hidden = false;
    }

    const safeSmall = safeImageUrl(draft.smallImageUrl);
    if (safeSmall) {
      $('dcSmallImg').src = safeSmall;
      $('dcSmallImg').title = draft.smallImageText || '';
      $('dcSmallImg').hidden = false;
    } else {
      $('dcSmallImg').removeAttribute('src');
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

    const labels = [draft.button1Label, draft.button2Label].filter(Boolean);
    renderButtonsPreview(labels);
    return;
  }

  $('dcStatusBadge').dataset.type = 'online';
  if (bannerEl) bannerEl.classList.remove('streaming');
  const anime = status?.activeAnime;
  const customHeader = $('autoActivityName').value.trim();
  const detectedSite = (anime?.siteName || '').trim();
  const headerName = customHeader || detectedSite;

  // Browsing state preview
  if (anime?.isBrowsing && !anime?.hasVideo) {
    $('dcActivityKicker').textContent = headerName ? `Playing ${headerName}` : 'Playing Represence';
    if (settings.showBrowsingStatus) {
      $('dcTitle').textContent = 'Browsing catalog';
      $('dcDetails').textContent = 'Looking for something to watch';
      $('dcState').textContent = '';
      $('dcLargeImg').removeAttribute('src');
      $('dcLargeImg').hidden = true;
      $('dcLargeFallback').hidden = false;
      $('dcSmallImg').hidden = true;
      $('dcProgressWrap').hidden = true;
      const elapsedSec = Math.max(0, Math.floor((Date.now() - (anime.startedAt || Date.now())) / 1000));
      $('dcTimer').textContent = `${formatSec(elapsedSec)} elapsed`;
      $('dcTimer').hidden = false;
      renderButtonsPreview([]);
    } else {
      $('dcTitle').textContent = 'Browsing status hidden';
      $('dcDetails').textContent = 'Enable "Show browsing status" to display while browsing';
      $('dcState').textContent = '';
      $('dcLargeImg').removeAttribute('src');
      $('dcLargeImg').hidden = true;
      $('dcLargeFallback').hidden = false;
      $('dcSmallImg').hidden = true;
      $('dcProgressWrap').hidden = true;
      $('dcTimer').hidden = true;
      renderButtonsPreview([]);
    }
    return;
  }

  $('dcActivityKicker').textContent = headerName ? `Watching ${headerName}` : 'Watching Represence';

  if (anime?.title) {
    $('dcTitle').textContent = anime.title;
    const hasDuration = settings.showProgressBar && Number.isFinite(anime.duration) && anime.duration > 0;
    let descPart = '';
    if (anime.episode) {
      const epTitle = anime.episodeTitle ? ` - ${anime.episodeTitle}` : '';
      descPart = `Episode ${anime.episode}${epTitle}`;
    } else if (anime.episodeTitle) {
      descPart = anime.episodeTitle;
    }
    let stateText = descPart;
    if (anime.isPaused) {
      let timePart = '';
      if (hasDuration) {
        timePart = `${formatSec(anime.currentTime)} / ${formatSec(anime.duration)}`;
      } else if (Number.isFinite(anime.currentTime) && anime.currentTime > 0) {
        timePart = formatSec(anime.currentTime);
      }
      const combined = [descPart, timePart].filter(Boolean).join(' · ');
      stateText = combined ? `${combined} (Paused)` : 'Paused';
    }
    $('dcDetails').textContent = stateText;
    $('dcState').textContent = '';

    const safeCover = safeImageUrl(anime.coverUrl);
    if (safeCover) {
      $('dcLargeImg').src = safeCover;
      $('dcLargeImg').hidden = false;
      $('dcLargeFallback').hidden = true;
    } else {
      $('dcLargeImg').removeAttribute('src');
      $('dcLargeImg').hidden = true;
      $('dcLargeFallback').hidden = false;
    }
    $('dcSmallImg').hidden = true;

    // Omit active timers/progress when paused to match Discord payload behavior
    if (anime.isPaused) {
      $('dcProgressWrap').hidden = true;
      $('dcTimer').hidden = true;
    } else if (hasDuration) {
      const pct = Math.min(100, Math.max(0, (anime.currentTime / anime.duration) * 100));
      $('dcElapsedLabel').textContent = formatSec(anime.currentTime);
      $('dcTotalLabel').textContent = formatSec(anime.duration);
      $('dcProgressFill').style.width = `${pct.toFixed(1)}%`;
      $('dcProgressWrap').hidden = false;
      $('dcTimer').hidden = true;
    } else {
      $('dcProgressWrap').hidden = true;
      const elapsedSec = Math.max(0, Math.floor((Date.now() - (anime.startedAt || Date.now())) / 1000));
      $('dcTimer').textContent = `${formatSec(elapsedSec)} elapsed`;
      $('dcTimer').hidden = false;
    }

    renderButtonsPreview(['Watch Now']);
  } else {
    $('dcTitle').textContent = 'Ready for Media';
    $('dcDetails').textContent = 'Open a supported site to start auto-detection';
    $('dcState').textContent = '';
    $('dcLargeImg').removeAttribute('src');
    $('dcLargeImg').hidden = true;
    $('dcLargeFallback').hidden = false;
    $('dcSmallImg').hidden = true;
    $('dcProgressWrap').hidden = true;
    $('dcTimer').hidden = true;
    renderButtonsPreview([]);
  }
}

function renderDetectedAnimeBox(status) {
  const anime = status?.activeAnime;
  if (anime?.isBrowsing && !anime?.hasVideo) {
    $('detectedTitleVal').textContent = anime.siteName ? `Browsing ${anime.siteName}` : 'Browsing catalog';
    $('detectedEpVal').textContent = state.settings?.showBrowsingStatus
      ? 'Browsing catalog (Active)'
      : 'Browsing catalog (Hidden by preference)';
    $('detectedEpVal').classList.remove('muted');
    $('detectedUrlVal').textContent = anime.pageUrl || '—';
  } else if (anime?.title) {
    $('detectedTitleVal').textContent = anime.title;
    const hasDur = Number.isFinite(anime.duration) && anime.duration > 0;
    const epDesc = anime.episode
      ? `Episode ${anime.episode}${anime.episodeTitle ? ` - ${anime.episodeTitle}` : ''}`
      : anime.episodeTitle || '';
    if (anime.isPaused) {
      const tPart = hasDur
        ? `${formatSec(anime.currentTime)} / ${formatSec(anime.duration)}`
        : Number.isFinite(anime.currentTime) && anime.currentTime > 0
        ? formatSec(anime.currentTime)
        : '';
      const combined = [epDesc, tPart].filter(Boolean).join(' · ');
      $('detectedEpVal').textContent = combined ? `${combined} (Paused)` : 'Paused';
    } else {
      $('detectedEpVal').textContent = epDesc || 'Playing';
    }
    $('detectedEpVal').classList.remove('muted');
    $('detectedUrlVal').textContent = anime.pageUrl || '—';
  } else {
    $('detectedTitleVal').textContent = 'No active media detected';
    $('detectedEpVal').textContent = 'Open a supported site or start video playback';
    $('detectedEpVal').classList.add('muted');
    $('detectedUrlVal').textContent = '—';
  }
}

// ---------------------------------------------------------------------------
// Site Filtering & Add-Site Modal
// ---------------------------------------------------------------------------

const DOMAIN_MODE_DESCRIPTIONS = {
  all: 'All Sites active — Detection runs on all sites except those on your Blocklist.',
  allowlist: 'Whitelist active — Detection runs only on sites listed in your Whitelist.',
  blocklist: 'Blocklist active — Detection runs everywhere except sites on your Blocklist.',
};

function renderDomainFilter(scraper) {
  const mode = scraper?.domainMode || 'allowlist';
  const allowlist = Array.isArray(scraper?.allowlistDomains) ? scraper.allowlistDomains : [];
  const blocklist = Array.isArray(scraper?.blocklistDomains) ? scraper.blocklistDomains : [];

  document.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.domainMode === mode);
  });

  $('domainModeDesc').textContent = DOMAIN_MODE_DESCRIPTIONS[mode] || DOMAIN_MODE_DESCRIPTIONS.allowlist;

  const container = $('domainListContainer');
  container.replaceChildren();

  let visibleEntries = [];
  if (mode === 'allowlist') {
    visibleEntries = allowlist.map((domain, index) => ({ domain, index, listType: 'allowlist' }));
  } else if (mode === 'blocklist') {
    visibleEntries = blocklist.map((domain, index) => ({ domain, index, listType: 'blocklist' }));
  } else {
    visibleEntries = [
      ...blocklist.map((domain, index) => ({ domain, index, listType: 'blocklist' })),
      ...allowlist.map((domain, index) => ({ domain, index, listType: 'allowlist' })),
    ];
  }

  const query = domainSearchQuery.trim().toLowerCase();
  const filteredEntries = query
    ? visibleEntries.filter((entry) => entry.domain.toLowerCase().includes(query))
    : visibleEntries;

  if (filteredEntries.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'domain-empty';
    if (query) {
      empty.textContent = `No sites matching "${domainSearchQuery.trim()}".`;
    } else if (mode === 'blocklist') {
      empty.textContent = 'No blocked sites configured. Use Add Site to block a domain.';
    } else if (mode === 'allowlist') {
      empty.textContent = 'No whitelisted sites configured. Use Add Site to add a URL pattern.';
    } else {
      empty.textContent = 'No site rules configured yet. Use Add Site to add a URL pattern.';
    }
    container.appendChild(empty);
    return;
  }

  filteredEntries.forEach(({ domain, index, listType }) => {
    const row = document.createElement('div');
    row.className = 'domain-item';

    const left = document.createElement('div');
    left.className = 'domain-item-left';

    const host = document.createElement('span');
    host.className = 'domain-host mono';
    host.textContent = domain;

    const badge = document.createElement('span');
    if (listType === 'blocklist') {
      badge.className = 'domain-badge block';
      badge.textContent = 'Blocklist';
    } else {
      badge.className = 'domain-badge allow';
      badge.textContent = 'Whitelist';
    }

    left.append(host, badge);

    const removeBtn = document.createElement('button');
    removeBtn.className = 'domain-trash-btn';
    removeBtn.type = 'button';
    removeBtn.title = `Remove ${domain}`;
    removeBtn.setAttribute('aria-label', `Remove ${domain}`);
    removeBtn.appendChild(createTrashIconSvg());
    removeBtn.addEventListener('click', async () => {
      const nextScraper = { ...state.settings.scraper };
      if (listType === 'blocklist') {
        nextScraper.blocklistDomains = blocklist.filter((_, idx) => idx !== index);
      } else {
        nextScraper.allowlistDomains = allowlist.filter((_, idx) => idx !== index);
      }
      await saveSettingsPatch({ scraper: nextScraper });
      showFeedback('scraperSaveMsg', `Removed ${domain}`);
    });

    row.append(left, removeBtn);
    container.appendChild(row);
  });
}

function openAddSiteModal() {
  const modal = $('addSiteModal');
  if (!modal) return;
  const activeMode = state.settings?.scraper?.domainMode;
  $('modalSiteListSelect').value = activeMode === 'blocklist' ? 'blocklist' : 'allowlist';
  $('modalSiteUrlInput').value = '';
  modal.hidden = false;
  setTimeout(() => $('modalSiteUrlInput').focus(), 20);
}

function closeAddSiteModal() {
  const modal = $('addSiteModal');
  if (modal) modal.hidden = true;
}

function normalizeSitePattern(raw) {
  let clean = String(raw || '').trim().toLowerCase();
  if (!clean) return '';
  if (clean === 'reanime.*') return 'https://reanime.cz*';
  if (/^https?:\/\//i.test(clean)) {
    return clean.replace(/^(https?:\/\/)www\./i, '$1');
  }
  clean = clean.replace(/^www\./i, '');
  if (clean.includes('/')) return `https://${clean}`;
  if (clean.endsWith('*')) return `https://${clean}`;
  return `https://${clean}/*`;
}

async function addSitesFromModal() {
  const raw = $('modalSiteUrlInput').value;
  const incoming = raw
    .split(',')
    .map(normalizeSitePattern)
    .filter(Boolean);
  if (incoming.length === 0) return;

  const targetType = $('modalSiteListSelect').value === 'blocklist' ? 'blocklist' : 'allowlist';
  const scraper = state.settings?.scraper || {};
  const allowlist = Array.isArray(scraper.allowlistDomains) ? scraper.allowlistDomains : [];
  const blocklist = Array.isArray(scraper.blocklistDomains) ? scraper.blocklistDomains : [];

  const nextScraper = {
    ...scraper,
    seeded: true,
    patternFormatVersion: 2,
    domainMode: scraper.domainMode || 'allowlist',
    allowlistDomains:
      targetType === 'allowlist'
        ? Array.from(new Set([...incoming, ...allowlist]))
        : allowlist.filter((d) => !incoming.includes(d)),
    blocklistDomains:
      targetType === 'blocklist'
        ? Array.from(new Set([...incoming, ...blocklist]))
        : blocklist.filter((d) => !incoming.includes(d)),
  };

  closeAddSiteModal();
  await saveSettingsPatch({ scraper: nextScraper });
  showFeedback(
    'scraperSaveMsg',
    `Added ${incoming.join(', ')} to ${targetType === 'blocklist' ? 'Blocklist' : 'Whitelist'}`
  );
}

// ---------------------------------------------------------------------------
// Populate Forms & Lists
// ---------------------------------------------------------------------------

function populateForms(status, settings) {
  state = { status, settings };
  if (!settings) return;

  applyTheme(settings.theme || 'system');

  $('connStatusText').dataset.state = status?.state || 'disconnected';
  if (status?.state === 'connected' && settings.mode === 'auto') {
    if (status?.activeAnime?.isBrowsing && !status?.activeAnime?.hasVideo) {
      $('connStatusText').textContent = settings.showBrowsingStatus ? 'Browsing catalog' : 'Connected';
    } else if (status?.activeAnime?.title) {
      $('connStatusText').textContent = `Watching: ${status.activeAnime.title}`;
    } else {
      $('connStatusText').textContent = status?.message || 'Connected';
    }
  } else {
    $('connStatusText').textContent = status?.message || 'Disconnected';
  }
  $('headerConnectBtn').textContent = status?.state === 'connected' ? 'Disconnect' : 'Connect';

  const hasToken = Boolean(settings.hasToken);
  $('stepTokenDot').classList.toggle('ok', hasToken);
  $('stepTokenText').textContent = hasToken
    ? '1. Discord Account Linked'
    : '1. Link Discord Account';

  const tokenBadge = $('connTokenStatusBadge');
  if (tokenBadge) {
    tokenBadge.className = hasToken ? 'domain-badge allow' : 'domain-badge idle';
    tokenBadge.textContent = hasToken ? 'Token saved (encrypted)' : 'No token saved';
  }
  // Write-only token input: never populate saved credentials in the DOM
  if ($('connToken')) {
    $('connToken').value = '';
  }

  const isCustom = settings.mode === 'custom';
  $('stepModeText').textContent = `2. Mode: ${isCustom ? 'Custom' : 'Auto Presence'}`;
  $('stepConnText').textContent =
    status?.state === 'connected'
      ? `3. Connected${status?.user?.username ? ` as @${status.user.username}` : ''}`
      : `3. ${status?.message || 'Disconnected'}`;

  $('studioModeAuto').classList.toggle('active', !isCustom);
  $('studioModeCustom').classList.toggle('active', isCustom);

  $('studioAutoCard').hidden = isCustom;
  $('studioCustomCard').hidden = !isCustom;

  const c = settings.customPresence || {};
  $('autoActivityName').value = settings.autoActivityName || '';
  $('studioAutoFetchCover').checked = settings.autoFetchCover !== false;
  $('studioShowProgress').checked = settings.showProgressBar !== false;
  $('studioClearPause').checked = Boolean(settings.clearOnPause);
  $('studioBrowsingStatus').checked = Boolean(settings.showBrowsingStatus);

  $('studioActivityType').value = String(c.type ?? 3);
  $('streamUrlField').hidden = Number(c.type ?? 3) !== 1;
  $('customStreamUrl').value = c.streamUrl || '';
  $('customName').value = c.name || '';
  $('customDetails').value = c.details || '';
  $('customState').value = c.state || '';
  $('customLargeImg').value = c.largeImageUrl || '';
  $('customLargeText').value = c.largeImageText || '';
  $('customSmallImg').value = c.smallImageUrl || '';
  $('customSmallText').value = c.smallImageText || '';
  $('customTimestampMode').value = c.timestampMode || 'elapsed';
  $('countdownField').hidden = (c.timestampMode || 'elapsed') !== 'countdown';
  $('customCountdownMins').value = String(c.countdownMinutes || 24);
  $('customBtn1Label').value = c.button1Label || '';
  $('customBtn1Url').value = c.button1Url || '';
  $('customBtn2Label').value = c.button2Label || '';
  $('customBtn2Url').value = c.button2Url || '';

  renderDetectedAnimeBox(status);
  renderPresetsList(settings.presets || []);

  const sc = settings.scraper || {};
  $('globalTitleSel').value = sc.globalSelectors?.title || '';
  $('globalEpSel').value = sc.globalSelectors?.episode || '';
  $('globalEpTitleSel').value = sc.globalSelectors?.episodeTitle || '';
  $('globalCoverSel').value = sc.globalSelectors?.cover || '';
  renderDomainFilter(sc);
  renderSiteRulesList(sc.siteRules || []);

  $('connAppId').value = settings.applicationId || '';
  $('extVersionBadge').textContent = `v${chrome.runtime.getManifest().version}`;
  $('connEnabled').checked = settings.enabled !== false;
  $('connAutoConnect').checked = settings.autoConnect !== false;
  $('connAutoFetchCover').checked = settings.autoFetchCover !== false;
  $('connShowProgress').checked = settings.showProgressBar !== false;
  $('connClearPause').checked = Boolean(settings.clearOnPause);
  $('connBrowsingStatus').checked = Boolean(settings.showBrowsingStatus);

  if (status?.state === 'connected' && status?.user) {
    $('connAutoLinkBtn').textContent = `Linked as @${status.user.username} (Re-sync)`;
  } else if (hasToken) {
    $('connAutoLinkBtn').textContent = 'Re-link Discord Account';
  } else {
    $('connAutoLinkBtn').textContent = 'Link Discord Account';
  }

  renderDiscordPreview();
}

function renderPresetsList(presets) {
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
    const card = document.createElement('div');
    card.className = 'preset-card';

    const loadBtn = document.createElement('button');
    loadBtn.className = 'preset-load-btn';
    loadBtn.type = 'button';

    const title = document.createElement('div');
    title.className = 'preset-card-title';
    title.textContent = preset.label;

    const sub = document.createElement('div');
    sub.className = 'preset-card-sub';
    sub.textContent = preset.data?.name || 'Custom';

    loadBtn.append(title, sub);
    loadBtn.addEventListener('click', async () => {
      await saveSettingsPatch({
        mode: 'custom',
        customPresence: {
          ...preset.data,
          customStartTimestamp: Date.now(),
        },
      });
      showFeedback('studioSaveMsg', `Loaded "${preset.label}"`);
    });

    const delBtn = document.createElement('button');
    delBtn.className = 'icon-trash-btn';
    delBtn.type = 'button';
    delBtn.title = `Delete ${preset.label}`;
    delBtn.textContent = '×';
    delBtn.addEventListener('click', async () => {
      const updated = (state.settings.presets || []).filter((p) => p.id !== preset.id);
      await saveSettingsPatch({ presets: updated });
    });

    card.append(loadBtn, delBtn);
    container.appendChild(card);
  });
}

function renderSiteRulesList(rules) {
  const container = $('siteRulesList');
  container.replaceChildren();
  if (rules.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'list-item-sub';
    empty.textContent = 'No site-specific selector rules configured.';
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
    sub.textContent = `Title: ${rule.title || '—'} · Ep: ${rule.episode || '—'} · Artwork: ${rule.cover || '—'}`;
    main.append(title, sub);

    const delBtn = document.createElement('button');
    delBtn.className = 'btn-danger-outline';
    delBtn.type = 'button';
    delBtn.textContent = 'Remove';
    delBtn.addEventListener('click', async () => {
      const nextRules = rules.filter((_, idx) => idx !== index);
      await saveSettingsPatch({
        scraper: {
          ...state.settings.scraper,
          siteRules: nextRules,
        },
      });
    });

    row.append(main, delBtn);
    container.appendChild(row);
  });
}

async function loadState() {
  const res = await chrome.runtime.sendMessage({ type: 'GET_STATUS' });
  if (res) populateForms(res.status, res.settings);
}

let savingLocalPatch = false;

async function saveSettingsPatch(patch) {
  savingLocalPatch = true;
  try {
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
  saveSettingsPatch({ mode: 'auto' });
});
$('studioModeCustom').addEventListener('click', () => {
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
      state.status?.activeAnime?.title || state.status?.activeAnime?.isBrowsing
        ? 'Detected active tab'
        : 'No supported media found on active tab'
    );
  }, 350);
});

$('saveAutoSettingsBtn').addEventListener('click', async () => {
  await saveSettingsPatch({
    autoActivityName: $('autoActivityName').value.trim(),
    autoFetchCover: $('studioAutoFetchCover').checked,
    showProgressBar: $('studioShowProgress').checked,
    clearOnPause: $('studioClearPause').checked,
    showBrowsingStatus: $('studioBrowsingStatus').checked,
  });
  showFeedback('autoSaveMsg', 'Preferences saved');
});

$('studioAutoFetchCover').addEventListener('change', (e) => {
  saveSettingsPatch({ autoFetchCover: e.target.checked });
});
$('studioShowProgress').addEventListener('change', (e) => {
  saveSettingsPatch({ showProgressBar: e.target.checked });
});
$('studioClearPause').addEventListener('change', (e) => {
  saveSettingsPatch({ clearOnPause: e.target.checked });
});
$('studioBrowsingStatus').addEventListener('change', (e) => {
  saveSettingsPatch({ showBrowsingStatus: e.target.checked });
});

$('studioActivityType').addEventListener('change', (e) => {
  $('streamUrlField').hidden = Number(e.target.value) !== 1;
  renderDiscordPreview();
});

$('customTimestampMode').addEventListener('change', (e) => {
  $('countdownField').hidden = e.target.value !== 'countdown';
  renderDiscordPreview();
});

[
  'autoActivityName',
  'customStreamUrl',
  'customName',
  'customCountdownMins',
  'customDetails',
  'customState',
  'customLargeImg',
  'customLargeText',
  'customSmallImg',
  'customSmallText',
  'customBtn1Label',
  'customBtn1Url',
  'customBtn2Label',
  'customBtn2Url',
].forEach((id) => {
  $(id).addEventListener('input', renderDiscordPreview);
});

$('resetTimerBtn').addEventListener('click', async () => {
  const draft = getStudioCustomDraft();
  draft.customStartTimestamp = Date.now();
  await saveSettingsPatch({ customPresence: draft });
  showFeedback('studioSaveMsg', 'Timer reset');
});

$('saveCustomPresenceBtn').addEventListener('click', async () => {
  const draft = getStudioCustomDraft();
  await saveSettingsPatch({
    mode: 'custom',
    autoActivityName: $('autoActivityName').value.trim(),
    customPresence: draft,
  });
  showFeedback('studioSaveMsg', 'Applied to Discord');
});

$('savePresetBtn').addEventListener('click', async () => {
  const label = $('newPresetName').value.trim();
  if (!label) {
    showFeedback('studioSaveMsg', 'Enter a preset name');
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

// Site Filtering controls
document.querySelectorAll('.filter-pill').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const nextMode = btn.dataset.domainMode;
    await saveSettingsPatch({
      scraper: {
        ...state.settings.scraper,
        domainMode: nextMode,
      },
    });
    showFeedback(
      'scraperSaveMsg',
      nextMode === 'all'
        ? 'Showing All Sites'
        : nextMode === 'allowlist'
        ? 'Whitelist mode active'
        : 'Blocklist mode active'
    );
  });
});

$('domainSearchInput').addEventListener('input', (e) => {
  domainSearchQuery = e.target.value || '';
  if (state.settings?.scraper) {
    renderDomainFilter(state.settings.scraper);
  }
});

$('openAddSiteModalBtn').addEventListener('click', openAddSiteModal);
$('closeAddSiteModalBtn').addEventListener('click', closeAddSiteModal);
$('cancelAddSiteBtn').addEventListener('click', closeAddSiteModal);
$('confirmAddSiteBtn').addEventListener('click', addSitesFromModal);
$('modalSiteUrlInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    addSitesFromModal();
  } else if (e.key === 'Escape') {
    closeAddSiteModal();
  }
});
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

$('saveSelectorsBtn').addEventListener('click', async () => {
  await saveSettingsPatch({
    scraper: {
      ...state.settings.scraper,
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
  const rawHost = $('ruleDomain').value.trim().toLowerCase();
  const domain = rawHost.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').replace(/^www\./, '');
  if (!domain) return;
  const newRule = {
    domain,
    title: $('ruleTitle').value.trim(),
    episode: $('ruleEpisode').value.trim(),
    episodeTitle: '',
    cover: $('ruleCover').value.trim(),
  };
  const nextRules = [...(state.settings?.scraper?.siteRules || []), newRule];
  $('ruleDomain').value = '';
  $('ruleTitle').value = '';
  $('ruleEpisode').value = '';
  $('ruleCover').value = '';
  await saveSettingsPatch({
    scraper: {
      ...state.settings.scraper,
      siteRules: nextRules,
    },
  });
  showFeedback('scraperSaveMsg', `Added rule for ${domain}`);
});

// Token & Settings
$('connToggleManualBtn').addEventListener('click', () => {
  const isHidden = $('connManualBox').hidden;
  $('connManualBox').hidden = !isHidden;
  $('connToggleManualBtn').textContent = isHidden ? 'Hide manual input' : 'Enter token manually';
});

$('connAutoLinkBtn').addEventListener('click', async () => {
  $('connAutoLinkBtn').disabled = true;
  $('connAutoLinkBtn').textContent = 'Opening Discord...';
  const res = await chrome.runtime.sendMessage({ type: 'AUTO_LINK_DISCORD' });
  $('connAutoLinkBtn').disabled = false;
  if (res?.linked) {
    $('connAutoLinkHint').textContent = 'Account linked and token stored encrypted.';
  } else if (res?.pendingLogin) {
    $('connAutoLinkHint').textContent = 'Sign in on discord.com/app to complete linking.';
  } else {
    $('connAutoLinkHint').textContent = 'Sign in to discord.com/app and try again.';
  }
  await loadState();
});

$('saveTokenOnlyBtn').addEventListener('click', async () => {
  const token = $('connToken').value.trim();
  if (!token) {
    showFeedback('connSaveMsg', 'Enter a token to save or overwrite');
    return;
  }
  const res = await chrome.runtime.sendMessage({ type: 'SAVE_TOKEN', token });
  $('connToken').value = '';
  if (res?.ok) {
    showFeedback('connSaveMsg', 'Token encrypted & saved');
    await loadState();
  } else {
    showFeedback('connSaveMsg', res?.error || 'Could not save token');
  }
});

$('clearTokenOnlyBtn').addEventListener('click', async () => {
  $('connToken').value = '';
  await chrome.runtime.sendMessage({ type: 'CLEAR_TOKEN' });
  await loadState();
  showFeedback('connSaveMsg', 'Saved token cleared');
});

$('testConnBtn').addEventListener('click', async () => {
  const candidateToken = $('connToken').value.trim();
  const res = await chrome.runtime.sendMessage({
    type: 'TEST_CONNECTION',
    ...(candidateToken ? { token: candidateToken } : {}),
  });
  if (res?.ok) {
    showFeedback('connSaveMsg', `Verified as ${res.user.globalName} (@${res.user.username})`);
  } else {
    showFeedback('connSaveMsg', res?.error || 'Verification failed');
  }
});

function setUpdateStatus(msg, isError = false) {
  const el = $('updateStatusMsg');
  el.textContent = msg;
  el.style.color = isError ? 'var(--danger)' : 'var(--success)';
}

$('connEnabled').addEventListener('change', (e) => {
  saveSettingsPatch({ enabled: e.target.checked });
});
$('connAutoConnect').addEventListener('change', (e) => {
  saveSettingsPatch({ autoConnect: e.target.checked });
});
$('connAutoFetchCover').addEventListener('change', (e) => {
  saveSettingsPatch({ autoFetchCover: e.target.checked });
});
$('connShowProgress').addEventListener('change', (e) => {
  saveSettingsPatch({ showProgressBar: e.target.checked });
});
$('connClearPause').addEventListener('change', (e) => {
  saveSettingsPatch({ clearOnPause: e.target.checked });
});
$('connBrowsingStatus').addEventListener('change', (e) => {
  saveSettingsPatch({ showBrowsingStatus: e.target.checked });
});

$('saveConnBtn').addEventListener('click', async () => {
  const candidateToken = $('connToken').value.trim();
  if (candidateToken) {
    await chrome.runtime.sendMessage({ type: 'SAVE_TOKEN', token: candidateToken });
    $('connToken').value = '';
  }
  await saveSettingsPatch({
    applicationId: $('connAppId').value.trim(),
    theme: $('connThemeSelect').value,
    enabled: $('connEnabled').checked,
    autoConnect: $('connAutoConnect').checked,
    autoFetchCover: $('connAutoFetchCover').checked,
    showProgressBar: $('connShowProgress').checked,
    clearOnPause: $('connClearPause').checked,
    showBrowsingStatus: $('connBrowsingStatus').checked,
  });
  showFeedback('connSaveMsg', 'Settings saved');
});

async function runUpdateCheck() {
  setUpdateStatus('Checking for updates...');
  const res = await chrome.runtime.sendMessage({ type: 'CHECK_FOR_UPDATES' });
  if (!res?.ok) {
    setUpdateStatus(res?.error || 'Could not check for updates', true);
    return null;
  }
  if (res.updateAvailable) {
    setUpdateStatus(`Update available: v${res.latestVersion} (installed v${res.currentVersion})`);
  } else {
    setUpdateStatus(`Up to date (v${res.currentVersion})`);
  }
  return res;
}

$('checkUpdatesBtn').addEventListener('click', runUpdateCheck);

// IndexedDB persistence for local extension folder handle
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

async function getSavedFolderHandle() {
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

async function saveFolderHandle(handle) {
  try {
    const db = await openExtFsDb();
    await new Promise((resolve) => {
      const tx = db.transaction(EXT_FS_STORE, 'readwrite');
      tx.objectStore(EXT_FS_STORE).put(handle, EXT_FS_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore IDB save failure
  }
}

function base64ToBytes(b64) {
  const bin = atob(String(b64 || '').replace(/\s+/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function writeBytesToFolder(rootDir, relPath, bytes) {
  const parts = String(relPath || '').split('/').filter(Boolean);
  if (parts.length === 0 || parts.some((p) => p === '.' || p === '..' || p.includes('\0'))) {
    throw new Error('Invalid file path in update bundle.');
  }
  let dir = rootDir;
  for (let i = 0; i < parts.length - 1; i++) {
    dir = await dir.getDirectoryHandle(parts[i], { create: true });
  }
  const fileHandle = await dir.getFileHandle(parts[parts.length - 1], { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(bytes);
  await writable.close();
}

async function performFolderUpdate() {
  if (typeof window.showDirectoryPicker !== 'function') {
    setUpdateStatus('Directory sync is unavailable in this browser.', true);
    return;
  }

  $('syncGithubUpdateBtn').disabled = true;
  try {
    let dirHandle = await getSavedFolderHandle();
    if (!dirHandle) {
      setUpdateStatus('Select your unpacked extension folder to begin...');
      dirHandle = await window.showDirectoryPicker({
        mode: 'readwrite',
        id: 'represence-extension-folder',
      });
      await saveFolderHandle(dirHandle);
    }

    if (typeof dirHandle.queryPermission === 'function') {
      let perm = await dirHandle.queryPermission({ mode: 'readwrite' });
      if (perm !== 'granted' && typeof dirHandle.requestPermission === 'function') {
        perm = await dirHandle.requestPermission({ mode: 'readwrite' });
      }
      if (perm !== 'granted') {
        throw new Error('Folder write permission was denied.');
      }
    }

    setUpdateStatus('Downloading latest release files...');
    const res = await chrome.runtime.sendMessage({ type: 'FETCH_UPDATE_FILES' });
    if (!res?.ok || !Array.isArray(res.files) || res.files.length === 0) {
      throw new Error(res?.error || 'Could not download update files.');
    }

    let syncedCount = 0;
    for (const file of res.files) {
      if (!file?.path || !file?.base64) continue;
      const bytes = base64ToBytes(file.base64);
      await writeBytesToFolder(dirHandle, file.path, bytes);
      syncedCount += 1;
    }

    setUpdateStatus(`Updated ${syncedCount} files (v${res.version}). Reloading...`);
    setTimeout(() => {
      chrome.runtime.sendMessage({ type: 'RELOAD_EXTENSION' }).catch(() => {});
    }, 700);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      setUpdateStatus('Folder selection cancelled.');
    } else {
      setUpdateStatus(err instanceof Error ? err.message : 'Update sync failed.', true);
    }
  } finally {
    $('syncGithubUpdateBtn').disabled = false;
  }
}

$('syncGithubUpdateBtn').addEventListener('click', performFolderUpdate);

$('reloadExtBtn').addEventListener('click', async () => {
  setUpdateStatus('Reloading extension...');
  await chrome.runtime.sendMessage({ type: 'RELOAD_EXTENSION' });
});

$('forceClearBtn').addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ type: 'CLEAR_PRESENCE' });
  showFeedback('connSaveMsg', 'Activity cleared');
});

$('headerConnectBtn').addEventListener('click', async () => {
  if (state.status?.state === 'connected') {
    await chrome.runtime.sendMessage({ type: 'DISCONNECT_GATEWAY' });
  } else {
    await chrome.runtime.sendMessage({ type: 'CONNECT_GATEWAY' });
  }
  await loadState();
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === 'STATUS_BROADCAST') {
    state.status = msg.status;
    $('connStatusText').dataset.state = msg.status.state || 'disconnected';
    if (msg.status?.state === 'connected' && state.settings?.mode === 'auto') {
      if (msg.status?.activeAnime?.isBrowsing && !msg.status?.activeAnime?.hasVideo) {
        $('connStatusText').textContent = state.settings?.showBrowsingStatus ? 'Browsing catalog' : 'Connected';
      } else if (msg.status?.activeAnime?.title) {
        $('connStatusText').textContent = `Watching: ${msg.status.activeAnime.title}`;
      } else {
        $('connStatusText').textContent = msg.status.message || 'Connected';
      }
    } else {
      $('connStatusText').textContent = msg.status.message || 'Disconnected';
    }
    $('headerConnectBtn').textContent = msg.status.state === 'connected' ? 'Disconnect' : 'Connect';
    $('stepConnText').textContent =
      msg.status?.state === 'connected'
        ? `3. Connected${msg.status?.user?.username ? ` as @${msg.status.user.username}` : ''}`
        : `3. ${msg.status?.message || 'Disconnected'}`;
    if (msg.status?.state === 'connected' && msg.status?.user) {
      $('connAutoLinkBtn').textContent = `Linked as @${msg.status.user.username} (Re-sync)`;
      $('connAutoLinkHint').textContent = 'Account linked and token stored encrypted.';
    }
    renderDetectedAnimeBox(msg.status);
    renderDiscordPreview();
  }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local' || savingLocalPatch) return;
  const relevantKeys = [
    'hasToken',
    'encryptedToken',
    'applicationId',
    'enabled',
    'autoConnect',
    'showProgressBar',
    'clearOnPause',
    'autoFetchCover',
    'showBrowsingStatus',
    'theme',
    'mode',
    'autoActivityName',
    'customPresence',
    'presets',
    'scraper',
  ];
  if (relevantKeys.some((k) => k in changes)) {
    loadState().catch(() => {});
  }
});

const initialParams = new URLSearchParams(window.location.search);
const initialTab = initialParams.get('tab');
if (initialTab && ['studio', 'scraper', 'connection'].includes(initialTab)) {
  switchTab(initialTab);
} else {
  updateModeSwitcherVisibility();
}

loadState().then(() => {
  if (initialParams.get('update') === '1') {
    $('githubUpdaterCard')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (initialParams.get('autoUpdate') === '1') {
      performFolderUpdate();
    } else {
      runUpdateCheck();
    }
  }
});
chrome.runtime.sendMessage({ type: 'SCAN_ACTIVE_TAB' }).then(() => loadState()).catch(() => {});
