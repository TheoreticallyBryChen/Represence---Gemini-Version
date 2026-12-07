const ACTIVITY_TYPE_VERBS = {
  0: 'Playing',
  1: 'Streaming',
  2: 'Listening to',
  3: 'Watching',
  5: 'Competing in',
};

const els = {
  statusLabel: document.getElementById('statusLabel'),
  popupThemeBtn: document.getElementById('popupThemeBtn'),
  openOptionsBtn: document.getElementById('openOptionsBtn'),
  updateBanner: document.getElementById('updateBanner'),
  updateBannerText: document.getElementById('updateBannerText'),
  updateNowBtn: document.getElementById('updateNowBtn'),
  modeAutoBtn: document.getElementById('modeAutoBtn'),
  modeCustomBtn: document.getElementById('modeCustomBtn'),
  previewTypeLabel: document.getElementById('previewTypeLabel'),
  previewTimer: document.getElementById('previewTimer'),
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
  tokenInput: document.getElementById('tokenInput'),
  popupTokenBadge: document.getElementById('popupTokenBadge'),
  saveTokenBtn: document.getElementById('saveTokenBtn'),
  clearTokenBtn: document.getElementById('clearTokenBtn'),
  tokenHint: document.getElementById('tokenHint'),
  toggleEnabled: document.getElementById('toggleEnabled'),
  toggleProgress: document.getElementById('toggleProgress'),
  toggleClearPause: document.getElementById('toggleClearPause'),
  toggleBrowsingStatus: document.getElementById('toggleBrowsingStatus'),
  connectBtn: document.getElementById('connectBtn'),
  disconnectClearBtn: document.getElementById('disconnectClearBtn'),
};

let currentState = {
  status: null,
  settings: null,
};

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

function safeImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

function applyPopupTheme(theme) {
  const mode = theme === 'light' || theme === 'dark' ? theme : 'system';
  if (mode === 'system') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', mode);
  }
  if (els.popupThemeBtn) {
    els.popupThemeBtn.textContent = mode === 'light' ? 'Light' : mode === 'dark' ? 'Dark' : 'System';
  }
}

function renderPopupButtons(labels) {
  els.previewButtons.replaceChildren();
  if (!labels || labels.length === 0) {
    els.previewButtons.hidden = true;
    return;
  }
  labels.forEach((label) => {
    const div = document.createElement('div');
    div.className = 'preview-btn-item';
    div.textContent = label;
    els.previewButtons.appendChild(div);
  });
  els.previewButtons.hidden = false;
}

function renderStatus(status, settings) {
  if (!status) return;
  els.statusLabel.dataset.state = status.state || 'disconnected';

  if (status.state === 'connected' && settings?.mode === 'auto') {
    if (status.activeAnime?.isBrowsing && !status.activeAnime?.hasVideo) {
      els.statusLabel.textContent = settings.showBrowsingStatus ? 'Browsing catalog' : 'Connected';
    } else if (status.activeAnime?.title) {
      els.statusLabel.textContent = `Watching: ${status.activeAnime.title}`;
    } else {
      els.statusLabel.textContent = status.message || 'Connected';
    }
  } else {
    els.statusLabel.textContent = status.message || 'Disconnected';
  }
}

function renderPreview(status, settings) {
  if (!settings) return;
  const isCustom = settings.mode === 'custom';

  if (isCustom) {
    const c = settings.customPresence || {};
    const verb = ACTIVITY_TYPE_VERBS[Number(c.type ?? 3)] || 'Watching';
    els.previewTypeLabel.textContent = `${verb} ${c.name || 'Represence'}`;
    els.previewTitle.textContent = c.name || 'Represence';
    els.previewDetails.textContent = c.details || 'Custom Presence';
    els.previewState.textContent = c.state || '';

    const safeLarge = safeImageUrl(c.largeImageUrl);
    if (safeLarge) {
      els.previewArtImg.src = safeLarge;
      els.previewArtImg.hidden = false;
      els.previewArtFallback.hidden = true;
    } else {
      els.previewArtImg.removeAttribute('src');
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
      els.previewTimer.textContent = '';
    }

    const btns = [c.button1Label, c.button2Label].filter((b) => b && b.trim());
    renderPopupButtons(btns);
    return;
  }

  // Auto Presence mode preview
  const anime = status?.activeAnime;
  const headerTarget = (settings.autoActivityName || anime?.siteName || '').trim();

  if (anime?.isBrowsing && !anime?.hasVideo) {
    els.previewTypeLabel.textContent = headerTarget ? `Playing ${headerTarget}` : 'Playing Represence';
    els.previewTitle.textContent = settings.showBrowsingStatus ? 'Browsing catalog' : 'Browsing status hidden';
    els.previewDetails.textContent = settings.showBrowsingStatus
      ? 'Looking for something to watch'
      : 'Enable browsing status below to share';
    els.previewState.textContent = '';
    els.previewTimer.textContent = settings.showBrowsingStatus
      ? `${formatDuration((Date.now() - (anime.startedAt || Date.now())) / 1000)}`
      : '';
    els.previewArtImg.removeAttribute('src');
    els.previewArtImg.hidden = true;
    els.previewArtFallback.hidden = false;
    els.previewProgressWrap.hidden = true;
    renderPopupButtons([]);
    return;
  }

  if (!anime || !anime.title) {
    els.previewTypeLabel.textContent = headerTarget ? `Watching ${headerTarget}` : 'Watching Represence';
    els.previewTitle.textContent = 'No active media';
    els.previewDetails.textContent = 'Open a supported site or choose Custom';
    els.previewState.textContent = 'Idle';
    els.previewTimer.textContent = '';
    els.previewArtImg.removeAttribute('src');
    els.previewArtImg.hidden = true;
    els.previewArtFallback.hidden = false;
    els.previewProgressWrap.hidden = true;
    renderPopupButtons([]);
    return;
  }

  els.previewTypeLabel.textContent = headerTarget ? `Watching ${headerTarget}` : 'Watching Represence';
  els.previewTitle.textContent = anime.title;
  const hasDuration = settings.showProgressBar && Number.isFinite(anime.duration) && anime.duration > 0;
  let descPart = '';
  if (anime.episode) {
    const epTitlePart = anime.episodeTitle ? ` - ${anime.episodeTitle}` : '';
    descPart = `Episode ${anime.episode}${epTitlePart}`;
  } else if (anime.episodeTitle) {
    descPart = anime.episodeTitle;
  }

  if (anime.isPaused) {
    let timePart = '';
    if (hasDuration) {
      timePart = `${formatDuration(anime.currentTime)} / ${formatDuration(anime.duration)}`;
    } else if (Number.isFinite(anime.currentTime) && anime.currentTime > 0) {
      timePart = formatDuration(anime.currentTime);
    }
    const combined = [descPart, timePart].filter(Boolean).join(' · ');
    els.previewDetails.textContent = combined ? `${combined} (Paused)` : 'Paused';
    els.previewState.textContent = 'Paused';
  } else {
    els.previewDetails.textContent = descPart;
    els.previewState.textContent = 'Playing';
  }

  const safeCover = safeImageUrl(anime.coverUrl);
  if (safeCover) {
    els.previewArtImg.src = safeCover;
    els.previewArtImg.hidden = false;
    els.previewArtFallback.hidden = true;
  } else {
    els.previewArtImg.removeAttribute('src');
    els.previewArtImg.hidden = true;
    els.previewArtFallback.hidden = false;
  }

  if (anime.isPaused) {
    els.previewProgressWrap.hidden = true;
    els.previewTimer.textContent = '';
  } else if (hasDuration) {
    const pct = Math.min(100, Math.max(0, (anime.currentTime / anime.duration) * 100));
    els.previewProgressFill.style.width = `${pct.toFixed(1)}%`;
    els.previewProgressWrap.hidden = false;
    els.previewTimer.textContent = `${formatDuration(anime.currentTime)} / ${formatDuration(anime.duration)}`;
  } else {
    els.previewProgressWrap.hidden = true;
    els.previewTimer.textContent = formatDuration(anime.currentTime);
  }

  renderPopupButtons(['Watch Now']);
}

function renderPresets(presets, activeCustom) {
  els.quickPresetSelect.replaceChildren();
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = 'Select a saved preset...';
  els.quickPresetSelect.appendChild(placeholder);

  (presets || []).forEach((preset) => {
    const opt = document.createElement('option');
    opt.value = preset.id;
    opt.textContent = preset.label;
    if (activeCustom && activeCustom.name === preset.data?.name && activeCustom.details === preset.data?.details) {
      opt.selected = true;
    }
    els.quickPresetSelect.appendChild(opt);
  });
}

function renderAll(status, settings) {
  currentState = { status, settings };
  if (!settings) return;

  applyPopupTheme(settings.theme || 'system');

  const isCustom = settings.mode === 'custom';
  els.modeAutoBtn.classList.toggle('active', !isCustom);
  els.modeCustomBtn.classList.toggle('active', isCustom);
  els.customQuickSection.hidden = !isCustom;

  const hasToken = Boolean(settings.hasToken);
  if (els.popupTokenBadge) {
    els.popupTokenBadge.textContent = hasToken ? 'Token saved (encrypted)' : 'No token saved';
    els.popupTokenBadge.classList.toggle('saved', hasToken);
  }
  // Write-only token input: never populate saved credentials in the DOM
  els.tokenInput.value = '';

  els.toggleEnabled.checked = settings.enabled !== false;
  els.toggleProgress.checked = settings.showProgressBar !== false;
  els.toggleClearPause.checked = Boolean(settings.clearOnPause);
  if (els.toggleBrowsingStatus) {
    els.toggleBrowsingStatus.checked = Boolean(settings.showBrowsingStatus);
  }

  renderPresets(settings.presets, settings.customPresence);
  renderStatus(status, settings);
  renderPreview(status, settings);

  if (status?.state === 'connected' && status?.user) {
    els.autoLinkBtn.textContent = `Linked as @${status.user.username} (Re-sync)`;
    els.tokenHint.textContent = 'Account linked and token stored encrypted.';
  } else if (hasToken) {
    els.autoLinkBtn.textContent = 'Re-link Discord Account';
    els.tokenHint.textContent = 'Encrypted token saved locally.';
  } else {
    els.autoLinkBtn.textContent = 'Link Discord Account';
    els.tokenHint.textContent = 'Opens Discord Web to link your session securely.';
  }
}

async function refreshState() {
  const res = await chrome.runtime.sendMessage({ type: 'GET_STATUS' });
  if (res) {
    renderAll(res.status, res.settings);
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

els.popupThemeBtn?.addEventListener('click', () => {
  const current = currentState.settings?.theme || 'system';
  const next = current === 'system' ? 'light' : current === 'light' ? 'dark' : 'system';
  applyPopupTheme(next);
  updateSettings({ theme: next });
});

els.modeAutoBtn.addEventListener('click', () => updateSettings({ mode: 'auto' }));
els.modeCustomBtn.addEventListener('click', () => updateSettings({ mode: 'custom' }));

els.toggleManualTokenBtn.addEventListener('click', () => {
  const isHidden = els.manualTokenBox.hidden;
  els.manualTokenBox.hidden = !isHidden;
  els.toggleManualTokenBtn.textContent = isHidden ? 'Hide' : 'Manual';
});

els.autoLinkBtn.addEventListener('click', async () => {
  els.autoLinkBtn.disabled = true;
  els.autoLinkBtn.textContent = 'Opening Discord...';
  const res = await chrome.runtime.sendMessage({ type: 'AUTO_LINK_DISCORD' });
  els.autoLinkBtn.disabled = false;
  if (res?.linked) {
    els.tokenHint.textContent = 'Account linked and token stored encrypted.';
  } else if (res?.pendingLogin) {
    els.tokenHint.textContent = 'Sign in on discord.com/app to complete linking.';
  } else {
    els.tokenHint.textContent = 'Sign in to discord.com/app and try again.';
  }
  await refreshState();
});

els.saveTokenBtn.addEventListener('click', async () => {
  const token = els.tokenInput.value.trim();
  els.tokenInput.value = '';
  if (!token) {
    els.tokenHint.textContent = 'Enter a token to save or overwrite.';
    return;
  }
  const res = await chrome.runtime.sendMessage({ type: 'SAVE_TOKEN', token });
  els.tokenHint.textContent = res?.ok ? 'Token encrypted & saved locally.' : res?.error || 'Could not save token.';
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
els.toggleBrowsingStatus?.addEventListener('change', (e) =>
  updateSettings({ showBrowsingStatus: e.target.checked })
);

els.quickPresetSelect.addEventListener('change', async (e) => {
  const id = e.target.value;
  if (!id || !currentState.settings) return;
  const preset = (currentState.settings.presets || []).find((p) => p.id === id);
  if (!preset) return;
  await updateSettings({
    mode: 'custom',
    customPresence: {
      ...preset.data,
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

els.updateNowBtn?.addEventListener('click', async () => {
  els.updateNowBtn.disabled = true;
  els.updateNowBtn.textContent = 'Updating...';
  try {
    const res = await chrome.runtime.sendMessage({ type: 'TRY_SILENT_UPDATE' });
    if (res?.updated) {
      if (els.updateBannerText) {
        els.updateBannerText.textContent = `Updated to v${res.version} — reloading...`;
      }
      return;
    }
  } catch {
    // Fall back to Options folder sync flow
  } finally {
    els.updateNowBtn.disabled = false;
    els.updateNowBtn.textContent = 'Update Now';
  }

  chrome.tabs.create({
    url: chrome.runtime.getURL('options.html?tab=connection&update=1&autoUpdate=1'),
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
    'encryptedToken',
    'enabled',
    'showProgressBar',
    'clearOnPause',
    'autoFetchCover',
    'showBrowsingStatus',
    'theme',
    'mode',
    'autoActivityName',
    'customPresence',
    'presets',
  ];
  if (relevantKeys.some((k) => k in changes)) {
    refreshState().catch(() => {});
  }
});

refreshState();
chrome.runtime.sendMessage({ type: 'SCAN_ACTIVE_TAB' }).then(() => refreshState()).catch(() => {});
chrome.runtime
  .sendMessage({ type: 'CHECK_FOR_UPDATES' })
  .then((res) => {
    if (res?.ok && res.updateAvailable && els.updateBanner && els.updateBannerText) {
      els.updateBannerText.textContent = `Update v${res.latestVersion} available`;
      els.updateBanner.hidden = false;
    }
  })
  .catch(() => {});
