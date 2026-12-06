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

function showFeedback(elId, msg) {
  const el = $(elId);
  if (!el) return;
  el.textContent = msg;
  setTimeout(() => {
    if (el.textContent === msg) el.textContent = '';
  }, 3000);
}

// ---------------------------------------------------------------------------
// Tab Navigation
// ---------------------------------------------------------------------------

function switchTab(tabId) {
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

  if (status?.user) {
    $('dcDisplayName').textContent = status.user.globalName || status.user.username;
    $('dcUsername').textContent = status.user.username;
    if (status.user.avatar) {
      $('dcAvatarImg').src = status.user.avatar;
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
    $('dcActivityKicker').textContent = `${verb} ${draft.name}`;
    $('dcTitle').textContent = draft.details || draft.name;
    $('dcDetails').textContent = draft.state || '';
    $('dcState').textContent = '';

    if (draft.largeImageUrl) {
      $('dcLargeImg').src = draft.largeImageUrl;
      $('dcLargeImg').title = draft.largeImageText || '';
      $('dcLargeImg').hidden = false;
      $('dcLargeFallback').hidden = true;
    } else {
      $('dcLargeImg').hidden = true;
      $('dcLargeFallback').hidden = false;
    }

    if (draft.smallImageUrl) {
      $('dcSmallImg').src = draft.smallImageUrl;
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
      { label: draft.button1Label, url: draft.button1Url },
      { label: draft.button2Label, url: draft.button2Url },
    ].filter((b) => b.label);

    $('dcButtons').innerHTML = '';
    if (buttons.length > 0) {
      buttons.forEach((b) => {
        const div = document.createElement('div');
        div.className = 'dc-btn-preview';
        div.textContent = b.label;
        $('dcButtons').appendChild(div);
      });
      $('dcButtons').hidden = false;
    } else {
      $('dcButtons').hidden = true;
    }
    return;
  }

  $('dcStatusBadge').dataset.type = 'online';
  if (bannerEl) bannerEl.classList.remove('streaming');
  const anime = status?.activeAnime;
  const customHeader = $('autoActivityName').value.trim();
  const detectedSite = (anime?.siteName || '').trim();
  const headerName = customHeader || detectedSite;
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
      stateText = combined ? `${combined} (Paused)` : '(Paused)';
    }
    $('dcDetails').textContent = stateText;
    $('dcState').textContent = '';

    if (anime.coverUrl) {
      $('dcLargeImg').src = anime.coverUrl;
      $('dcLargeImg').hidden = false;
      $('dcLargeFallback').hidden = true;
    } else {
      $('dcLargeImg').hidden = true;
      $('dcLargeFallback').hidden = false;
    }
    $('dcSmallImg').hidden = true;

    if (hasDuration) {
      const pct = Math.min(100, Math.max(0, (anime.currentTime / anime.duration) * 100));
      $('dcElapsedLabel').textContent = formatSec(anime.currentTime);
      $('dcTotalLabel').textContent = formatSec(anime.duration);
      $('dcProgressFill').style.width = `${pct.toFixed(1)}%`;
      $('dcProgressWrap').hidden = false;
      $('dcTimer').hidden = true;
    } else if (anime.isPaused) {
      $('dcProgressWrap').hidden = true;
      if (Number.isFinite(anime.currentTime) && anime.currentTime > 0) {
        $('dcTimer').textContent = `${formatSec(anime.currentTime)} elapsed`;
        $('dcTimer').hidden = false;
      } else {
        $('dcTimer').hidden = true;
      }
    } else {
      $('dcProgressWrap').hidden = true;
      const elapsedSec = Math.max(0, Math.floor((Date.now() - (anime.startedAt || Date.now())) / 1000));
      $('dcTimer').textContent = `${formatSec(elapsedSec)} elapsed`;
      $('dcTimer').hidden = false;
    }

    $('dcButtons').innerHTML = '<div class="dc-btn-preview">Watch Now</div>';
    $('dcButtons').hidden = false;
  } else {
    $('dcTitle').textContent = 'Re:ZERO -Starting Life in Another World-';
    $('dcDetails').textContent = 'Episode 15 - The Outside of Madness';
    $('dcState').textContent = 'Open a media tab to auto-detect';
    $('dcLargeImg').hidden = true;
    $('dcLargeFallback').hidden = false;
    $('dcSmallImg').hidden = true;
    $('dcProgressWrap').hidden = false;
    $('dcElapsedLabel').textContent = '08:14';
    $('dcTotalLabel').textContent = '24:00';
    $('dcProgressFill').style.width = '34%';
    $('dcTimer').hidden = true;
    $('dcButtons').innerHTML = '<div class="dc-btn-preview">Watch Now</div>';
    $('dcButtons').hidden = false;
  }
}

function renderDetectedAnimeBox(status) {
  const anime = status?.activeAnime;
  if (anime?.title) {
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
      $('detectedEpVal').textContent = combined ? `${combined} (Paused)` : '(Paused)';
    } else {
      $('detectedEpVal').textContent = epDesc || 'Playing';
    }
    $('detectedEpVal').classList.remove('muted');
    $('detectedUrlVal').textContent = anime.pageUrl || '—';
  } else {
    $('detectedTitleVal').textContent = 'Waiting for a media tab...';
    $('detectedEpVal').textContent = 'Open a supported site or play an HTML5 video';
    $('detectedEpVal').classList.add('muted');
    $('detectedUrlVal').textContent = '—';
  }
}

// ---------------------------------------------------------------------------
// Whitelist / Blocklist Site List Rendering
// ---------------------------------------------------------------------------

const DOMAIN_MODE_DESCRIPTIONS = {
  allowlist: 'Whitelist active — Auto-detect ONLY runs on the whitelisted websites below.',
  blocklist: 'Blocklist active — Auto-detect runs everywhere EXCEPT the blocked websites below.',
  all: 'All Sites active — Auto-detect runs everywhere automatically (still blocks Blocked sites below).',
};

const TRASH_SVG = `
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M3 6h18"/>
    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
  </svg>
`;

function renderDomainFilter(scraper) {
  const mode = scraper?.domainMode || 'allowlist';
  const allowlist = Array.isArray(scraper?.allowlistDomains) ? scraper.allowlistDomains : [];
  const blocklist = Array.isArray(scraper?.blocklistDomains) ? scraper.blocklistDomains : [];

  document.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.domainMode === mode);
  });

  if (mode === 'allowlist' || mode === 'blocklist') {
    $('domainAddType').value = mode;
  }

  $('domainModeDesc').textContent = DOMAIN_MODE_DESCRIPTIONS[mode] || DOMAIN_MODE_DESCRIPTIONS.allowlist;

  const container = $('domainListContainer');
  container.innerHTML = '';

  const combinedEntries = [
    ...blocklist.map((domain, index) => ({ domain, index, listType: 'blocklist' })),
    ...allowlist.map((domain, index) => ({ domain, index, listType: 'allowlist' })),
  ];

  if (combinedEntries.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'domain-empty';
    empty.textContent =
      mode === 'allowlist'
        ? 'No whitelisted sites yet. Add a domain above (e.g. youtube.com, hianime.*).'
        : 'No sites in your whitelist or blocklist yet. Add a domain above.';
    container.appendChild(empty);
    return;
  }

  combinedEntries.forEach(({ domain, index, listType }) => {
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
      badge.textContent = 'Blocked';
    } else if (mode === 'allowlist') {
      badge.className = 'domain-badge allow';
      badge.textContent = 'Whitelisted';
    } else {
      badge.className = 'domain-badge idle';
      badge.textContent = 'Whitelisted (All Sites active)';
    }

    left.append(host, badge);

    const removeBtn = document.createElement('button');
    removeBtn.className = 'domain-trash-btn';
    removeBtn.type = 'button';
    removeBtn.title = `Remove ${domain}`;
    removeBtn.setAttribute('aria-label', `Remove ${domain}`);
    removeBtn.innerHTML = TRASH_SVG;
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

// ---------------------------------------------------------------------------
// Populate Forms & Lists
// ---------------------------------------------------------------------------

function populateForms(status, settings) {
  state = { status, settings };
  if (!settings) return;

  $('connStatusText').dataset.state = status?.state || 'disconnected';
  $('connStatusText').textContent =
    status?.state === 'connected' && status?.activeAnime?.title && settings.mode === 'auto'
      ? `Watching: ${status.activeAnime.title}`
      : status?.message || 'Disconnected';
  $('headerConnectBtn').textContent = status?.state === 'connected' ? 'Disconnect' : 'Connect';

  const hasToken = Boolean(settings.token);
  $('stepTokenDot').classList.toggle('ok', hasToken);
  $('stepTokenText').textContent = hasToken
    ? '1. Discord token linked'
    : '1. Open Discord & Auto-Get Token';

  const isCustom = settings.mode === 'custom';
  $('stepModeText').textContent = `2. Mode: ${isCustom ? 'Custom' : 'Auto Presence'}`;
  $('stepConnText').textContent =
    status?.state === 'connected'
      ? `3. Connected${status?.user?.username ? ` as @${status.user.username}` : ''}`
      : `3. ${status?.message || 'Disconnected'}`;

  $('studioModeAuto').classList.toggle('active', !isCustom);
  $('studioModeCustom').classList.toggle('active', isCustom);

  // Mode-focused Studio cards (no messy overlap)
  $('studioAutoCard').hidden = isCustom;
  $('studioCustomCard').hidden = !isCustom;

  const c = settings.customPresence || {};
  $('autoActivityName').value = settings.autoActivityName || '';
  $('studioAutoFetchCover').checked = settings.autoFetchCover !== false;
  $('studioShowProgress').checked = settings.showProgressBar !== false;
  $('studioClearPause').checked = Boolean(settings.clearOnPause);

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

  $('connToken').value = settings.token || '';
  $('connAppId').value = settings.applicationId || '';
  $('extVersionBadge').textContent = `v${chrome.runtime.getManifest().version}`;
  $('connEnabled').checked = settings.enabled !== false;
  $('connAutoConnect').checked = settings.autoConnect !== false;
  $('connAutoFetchCover').checked = settings.autoFetchCover !== false;
  $('connShowProgress').checked = settings.showProgressBar !== false;
  $('connClearPause').checked = Boolean(settings.clearOnPause);

  if (status?.state === 'connected' && status?.user) {
    $('connAutoLinkBtn').textContent = `Linked as @${status.user.username} (Re-sync)`;
  } else if (settings.token) {
    $('connAutoLinkBtn').textContent = 'Open Discord & Re-sync Token';
  } else {
    $('connAutoLinkBtn').textContent = 'Open Discord & Auto-Get Token';
  }

  renderDiscordPreview();
}

function renderPresetsList(presets) {
  const container = $('presetsList');
  container.innerHTML = '';
  if (presets.length === 0) {
    container.innerHTML = '<div class="list-item-sub">No saved presets yet.</div>';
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
  container.innerHTML = '';
  if (rules.length === 0) {
    container.innerHTML = '<div class="list-item-sub">No per-site custom selector rules added.</div>';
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
    sub.textContent = `Title: ${rule.title || '—'} · Ep: ${rule.episode || '—'} · Cover: ${rule.cover || '—'}`;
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
  switchTab('studio');
  saveSettingsPatch({ mode: 'auto' });
});
$('studioModeCustom').addEventListener('click', () => {
  switchTab('studio');
  saveSettingsPatch({ mode: 'custom' });
});

$('scanActiveTabBtn').addEventListener('click', async () => {
  $('scanActiveTabBtn').textContent = 'Scanning...';
  await chrome.runtime.sendMessage({ type: 'SCAN_ACTIVE_TAB' });
  setTimeout(async () => {
    await loadState();
    $('scanActiveTabBtn').textContent = 'Scan Active Tab';
    showFeedback('autoSaveMsg', state.status?.activeAnime?.title ? 'Detected active stream' : 'No stream found on active tab');
  }, 350);
});

$('saveAutoSettingsBtn').addEventListener('click', async () => {
  await saveSettingsPatch({
    autoActivityName: $('autoActivityName').value.trim(),
    autoFetchCover: $('studioAutoFetchCover').checked,
    showProgressBar: $('studioShowProgress').checked,
    clearOnPause: $('studioClearPause').checked,
  });
  showFeedback('autoSaveMsg', 'Saved');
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
    showFeedback('studioSaveMsg', 'Enter a preset name first');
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

// Whitelist / Blocklist controls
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
        ? 'Filter set to All Sites'
        : nextMode === 'allowlist'
        ? 'Whitelist mode active'
        : 'Blocklist mode active'
    );
  });
});

function normalizeDomain(raw) {
  let clean = (raw || '').trim().toLowerCase();
  clean = clean.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').replace(/^www\./, '');
  return clean;
}

async function addDomainsFromInput() {
  const raw = $('newDomainInput').value;
  const incoming = raw
    .split(',')
    .map(normalizeDomain)
    .filter(Boolean);
  if (incoming.length === 0) return;

  const targetType = $('domainAddType').value === 'blocklist' ? 'blocklist' : 'allowlist';
  const scraper = state.settings?.scraper || {};
  const allowlist = Array.isArray(scraper.allowlistDomains) ? scraper.allowlistDomains : [];
  const blocklist = Array.isArray(scraper.blocklistDomains) ? scraper.blocklistDomains : [];

  const nextScraper = {
    ...scraper,
    seeded: true,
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

  $('newDomainInput').value = '';
  await saveSettingsPatch({ scraper: nextScraper });
  showFeedback(
    'scraperSaveMsg',
    `Added ${incoming.join(', ')} to ${targetType === 'blocklist' ? 'Blocklist' : 'Whitelist'}`
  );
}

$('addDomainBtn').addEventListener('click', addDomainsFromInput);
$('newDomainInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    addDomainsFromInput();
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
  const domain = normalizeDomain($('ruleDomain').value);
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
  $('connToggleManualBtn').textContent = isHidden ? 'Hide manual input' : 'Or paste token manually';
});

$('connAutoLinkBtn').addEventListener('click', async () => {
  $('connAutoLinkBtn').disabled = true;
  $('connAutoLinkBtn').textContent = 'Opening Discord...';
  const res = await chrome.runtime.sendMessage({ type: 'AUTO_LINK_DISCORD' });
  $('connAutoLinkBtn').disabled = false;
  if (res?.linked) {
    $('connAutoLinkHint').textContent = 'Token retrieved & connected automatically!';
  } else if (res?.pendingLogin) {
    $('connAutoLinkHint').textContent = res.message;
  } else {
    $('connAutoLinkHint').textContent = 'Open discord.com/app, sign in, and click again.';
  }
  await loadState();
});

$('connToggleToken').addEventListener('click', () => {
  const isPass = $('connToken').type === 'password';
  $('connToken').type = isPass ? 'text' : 'password';
  $('connToggleToken').textContent = isPass ? 'Hide' : 'Show';
});

function setUpdateStatus(msg, isError = false) {
  const el = $('updateStatusMsg');
  el.textContent = msg;
  el.style.color = isError ? '#dc2626' : '#16a34a';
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

$('saveConnBtn').addEventListener('click', async () => {
  await saveSettingsPatch({
    token: $('connToken').value.trim(),
    applicationId: $('connAppId').value.trim(),
    enabled: $('connEnabled').checked,
    autoConnect: $('connAutoConnect').checked,
    autoFetchCover: $('connAutoFetchCover').checked,
    showProgressBar: $('connShowProgress').checked,
    clearOnPause: $('connClearPause').checked,
  });
  showFeedback('connSaveMsg', 'Saved');
});

async function runUpdateCheck() {
  setUpdateStatus('Checking GitHub for updates...');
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

// IndexedDB persistence for the user's local unpacked extension folder handle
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
  const parts = relPath.split('/').filter(Boolean);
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
      setUpdateStatus('Select your unpacked represence-extension folder once...');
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

    setUpdateStatus('Downloading latest extension files from GitHub...');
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

    setUpdateStatus(
      `Updated ${syncedCount} files (v${res.version}) in "${dirHandle.name}". Reloading...`
    );
    setTimeout(() => {
      chrome.runtime.sendMessage({ type: 'RELOAD_EXTENSION' }).catch(() => {});
    }, 700);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      setUpdateStatus('Folder selection cancelled.');
    } else {
      setUpdateStatus(err instanceof Error ? err.message : 'Folder sync failed.', true);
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

$('testConnBtn').addEventListener('click', async () => {
  await chrome.storage.local.set({ token: $('connToken').value.trim() });
  const res = await chrome.runtime.sendMessage({ type: 'TEST_CONNECTION' });
  if (res?.ok) {
    showFeedback('connSaveMsg', `Verified as ${res.user.globalName} (@${res.user.username})`);
  } else {
    showFeedback('connSaveMsg', res?.error || 'Verification failed');
  }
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

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === 'STATUS_BROADCAST') {
    state.status = msg.status;
    $('connStatusText').dataset.state = msg.status.state || 'disconnected';
    $('connStatusText').textContent =
      msg.status?.state === 'connected' && msg.status?.activeAnime?.title && state.settings?.mode === 'auto'
        ? `Watching: ${msg.status.activeAnime.title}`
        : msg.status.message || 'Disconnected';
    $('headerConnectBtn').textContent = msg.status.state === 'connected' ? 'Disconnect' : 'Connect';
    $('stepConnText').textContent =
      msg.status?.state === 'connected'
        ? `3. Connected${msg.status?.user?.username ? ` as @${msg.status.user.username}` : ''}`
        : `3. ${msg.status?.message || 'Disconnected'}`;
    if (msg.status?.state === 'connected' && msg.status?.user) {
      $('connAutoLinkBtn').textContent = `Linked as @${msg.status.user.username} (Re-sync)`;
      $('connAutoLinkHint').textContent = 'Token retrieved & connected automatically.';
    }
    renderDetectedAnimeBox(msg.status);
    renderDiscordPreview();
  }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local' || savingLocalPatch) return;
  const relevantKeys = [
    'token',
    'applicationId',
    'enabled',
    'autoConnect',
    'showProgressBar',
    'clearOnPause',
    'autoFetchCover',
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
