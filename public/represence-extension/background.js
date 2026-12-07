// Represence — Manifest V3 Background Service Worker
// Direct Discord Gateway v10 WebSocket client (No external desktop bridge required)

const GATEWAY_URL = 'wss://gateway.discord.gg/?v=10&encoding=json';
const DISCORD_API_BASE = 'https://discord.com/api/v9';
const ANILIST_API_URL = 'https://graphql.anilist.co';
const KEEPALIVE_ALARM = 'represence-gateway-keepalive';
const AUTO_LINK_ALARM = 'represence-autolink-poll';
const UPDATE_CHECK_ALARM = 'represence-auto-update';
const DEFAULT_APP_ID = '';
const ASSET_RELAY_APP_ID = '503557087041683458';
const GITHUB_OWNER = 'TheoreticallyBryChen';
const GITHUB_REPO = 'Represence---Gemini-Version';
const GITHUB_BRANCH = 'main';
const GITHUB_SUBPATH = 'public/represence-extension';

const DEFAULT_CUSTOM_PRESENCE = {
  type: 3, // 0=Playing, 1=Streaming, 2=Listening, 3=Watching, 5=Competing
  streamUrl: '',
  name: 'Represence',
  details: 'Watching Media in Browser',
  state: 'Episode 1',
  largeImageUrl: '',
  largeImageText: 'Represence',
  smallImageUrl: '',
  smallImageText: '',
  timestampMode: 'elapsed', // 'elapsed' | 'countdown' | 'none'
  customStartTimestamp: Date.now(),
  countdownMinutes: 24,
  button1Label: 'Watch Together',
  button1Url: '',
  button2Label: '',
  button2Url: '',
};

const DEFAULT_SETTINGS = {
  applicationId: DEFAULT_APP_ID,
  enabled: true,
  autoConnect: true,
  showProgressBar: true,
  clearOnPause: false,
  autoFetchCover: true,
  showBrowsingStatus: false,
  theme: 'system', // 'system' | 'light' | 'dark'
  mode: 'auto', // 'auto' | 'custom'
  autoActivityName: '',
  autoNameMigrated: true,
  customPresence: DEFAULT_CUSTOM_PRESENCE,
  presets: [
    {
      id: 'preset-chilling-anime',
      label: 'Chilling / Watching',
      data: {
        ...DEFAULT_CUSTOM_PRESENCE,
        type: 3,
        name: 'Watching',
        details: 'Late Night Marathon',
        state: 'Chilling in browser',
        timestampMode: 'elapsed',
        button1Label: '',
        button1Url: '',
      },
    },
    {
      id: 'preset-streaming-live',
      label: 'Streaming Live',
      data: {
        ...DEFAULT_CUSTOM_PRESENCE,
        type: 1,
        streamUrl: 'https://www.twitch.tv/directory',
        name: 'Twitch',
        details: 'Streaming Live',
        state: 'Hanging out with chat',
        timestampMode: 'elapsed',
        button1Label: 'Watch Stream',
        button1Url: 'https://www.twitch.tv/directory',
      },
    },
    {
      id: 'preset-afk',
      label: 'AFK',
      data: {
        ...DEFAULT_CUSTOM_PRESENCE,
        type: 0,
        name: 'Away From Keyboard',
        details: 'Stepped away briefly',
        state: 'Back soon',
        timestampMode: 'elapsed',
        button1Label: '',
        button1Url: '',
      },
    },
  ],
  scraper: {
    seeded: true,
    patternFormatVersion: 2,
    domainMode: 'allowlist', // 'all' | 'allowlist' | 'blocklist'
    allowlistDomains: [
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
    ],
    blocklistDomains: [],
    domains: [],
    globalSelectors: {
      title: '',
      episode: '',
      episodeTitle: '',
      cover: '',
    },
    siteRules: [], // [{ domain, title, episode, episodeTitle, cover }]
  },
};

// Runtime Gateway State (WebSocket hosted in offscreen.html so Origin header rules apply)
let wsReadyState = WebSocket.CLOSED;
let creatingOffscreenPromise = null;
let offscreenReadyPromise = null;
let offscreenReadyResolver = null;
let heartbeatTimer = null;
let heartbeatJitterTimer = null;
let heartbeatIntervalMs = 41250;
let heartbeatAcked = true;
let lastSequence = null;
let sessionId = null;
let resumeGatewayUrl = null;
let reconnectAttempts = 0;
let reconnectTimer = null;
let intentionalDisconnect = false;
let receivedHello = false;
let sentIdentify = false;

let gatewayStatus = {
  state: 'disconnected', // 'disconnected' | 'connecting' | 'connected' | 'error'
  message: 'Disconnected',
  user: null,
  lastHeartbeatAt: null,
  lastPresenceSummary: null,
  activeAnime: null,
};

// Per-tab merged media state (top frame metadata + iframe/top video playback)
const tabMediaMap = new Map();
let activeTrackedTabId = null;
let lastPresenceSignature = '';
let presenceThrottleTimer = null;

// In-memory external asset & AniList cover caches (also persisted in chrome.storage.local)
const memoryAssetCache = new Map();
const memoryCoverCache = new Map();

// ---------------------------------------------------------------------------
// Encrypted Credential Keystore (Web Crypto AES-GCM 256-bit + IndexedDB Key)
// ---------------------------------------------------------------------------

const KEYSTORE_DB = 'represence-keystore';
const KEYSTORE_STORE = 'keys';
const MASTER_KEY_ID = 'master-aes-gcm-key';
let cachedCryptoKey = null;

function openKeystoreDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(KEYSTORE_DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(KEYSTORE_STORE)) {
        req.result.createObjectStore(KEYSTORE_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getOrCreateEncryptionKey() {
  if (cachedCryptoKey) return cachedCryptoKey;
  const db = await openKeystoreDb();
  const existing = await new Promise((resolve) => {
    const tx = db.transaction(KEYSTORE_STORE, 'readonly');
    const req = tx.objectStore(KEYSTORE_STORE).get(MASTER_KEY_ID);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => resolve(null);
  });
  if (existing) {
    cachedCryptoKey = existing;
    return existing;
  }

  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false, // Non-extractable CryptoKey bound to extension origin IndexedDB
    ['encrypt', 'decrypt']
  );

  await new Promise((resolve, reject) => {
    const tx = db.transaction(KEYSTORE_STORE, 'readwrite');
    tx.objectStore(KEYSTORE_STORE).put(key, MASTER_KEY_ID);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  cachedCryptoKey = key;
  return key;
}

function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64) {
  const bin = atob(String(b64 || ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

async function encryptSecret(plaintext) {
  const clean = String(plaintext || '').replace(/^"|"$/g, '').trim();
  if (!clean) return null;
  const key = await getOrCreateEncryptionKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(clean);
  const cipherBuffer = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
  return {
    v: 1,
    iv: bytesToBase64(iv),
    data: bytesToBase64(new Uint8Array(cipherBuffer)),
  };
}

async function decryptSecret(envelope) {
  if (!envelope || typeof envelope !== 'object' || !envelope.iv || !envelope.data) {
    return '';
  }
  try {
    const key = await getOrCreateEncryptionKey();
    const iv = base64ToBytes(envelope.iv);
    const cipherBytes = base64ToBytes(envelope.data);
    const plainBuffer = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      cipherBytes
    );
    return new TextDecoder().decode(plainBuffer).replace(/^"|"$/g, '').trim();
  } catch {
    return '';
  }
}

async function saveEncryptedToken(rawToken) {
  const clean = String(rawToken || '').replace(/^"|"$/g, '').trim();
  if (!clean) {
    await chrome.storage.local.set({ encryptedToken: null, hasToken: false });
    await chrome.storage.local.remove(['token']).catch(() => {});
    return false;
  }
  const envelope = await encryptSecret(clean);
  await chrome.storage.local.set({ encryptedToken: envelope, hasToken: true });
  await chrome.storage.local.remove(['token']).catch(() => {});
  return true;
}

async function getDecryptedToken() {
  const stored = await chrome.storage.local.get(['encryptedToken', 'token']);
  if (typeof stored.token === 'string' && stored.token.trim()) {
    const migrated = stored.token.replace(/^"|"$/g, '').trim();
    await saveEncryptedToken(migrated);
    return migrated;
  }
  if ('token' in stored) {
    chrome.storage.local.remove(['token']).catch(() => {});
  }
  return decryptSecret(stored.encryptedToken);
}

// ---------------------------------------------------------------------------
// Storage Helpers
// ---------------------------------------------------------------------------

function normalizeReadablePattern(rawPattern) {
  const raw = String(rawPattern || '').trim().toLowerCase();
  if (!raw) return '';
  if (raw === 'reanime.*') return 'https://reanime.cz*';
  if (/^https?:\/\//i.test(raw)) {
    return raw.replace(/^(https?:\/\/)www\./i, '$1');
  }
  const noWww = raw.replace(/^www\./i, '');
  if (noWww.includes('/')) {
    return `https://${noWww}`;
  }
  if (noWww.endsWith('*')) {
    return `https://${noWww}`;
  }
  return `https://${noWww}/*`;
}

async function getSettings() {
  const stored = await chrome.storage.local.get([
    ...Object.keys(DEFAULT_SETTINGS),
    'token',
    'encryptedToken',
    'hasToken',
  ]);
  chrome.storage.local.remove(['githubToken', 'updaterUrl']).catch(() => {});

  // One-time transparent migration from plain-text token to AES-GCM encryptedToken
  let decryptedToken = '';
  if (typeof stored.token === 'string' && stored.token.trim()) {
    decryptedToken = stored.token.replace(/^"|"$/g, '').trim();
    await saveEncryptedToken(decryptedToken);
  } else {
    if ('token' in stored) {
      chrome.storage.local.remove(['token']).catch(() => {});
    }
    decryptedToken = await decryptSecret(stored.encryptedToken);
  }

  const rawAppId = typeof stored.applicationId === 'string' ? stored.applicationId.trim() : '';
  const isLegacyThirdPartyAppId =
    rawAppId === '1196088332978008164' || rawAppId === '503557087041683458';
  const migratedAppId = isLegacyThirdPartyAppId ? DEFAULT_APP_ID : rawAppId;
  if (isLegacyThirdPartyAppId) {
    chrome.storage.local.set({ applicationId: DEFAULT_APP_ID }).catch(() => {});
  }

  const storedScraper = stored.scraper || {};
  const needsSeed = !storedScraper.seeded;
  let allowlistDomains = Array.isArray(storedScraper.allowlistDomains)
    ? storedScraper.allowlistDomains
    : null;
  let blocklistDomains = Array.isArray(storedScraper.blocklistDomains)
    ? storedScraper.blocklistDomains
    : null;
  let domainMode = storedScraper.domainMode || DEFAULT_SETTINGS.scraper.domainMode;

  if (needsSeed) {
    const legacyDomains = Array.isArray(storedScraper.domains) ? storedScraper.domains.filter(Boolean) : [];
    if (storedScraper.domainMode === 'blocklist') {
      allowlistDomains = [...DEFAULT_SETTINGS.scraper.allowlistDomains];
      blocklistDomains = legacyDomains.map(normalizeReadablePattern).filter(Boolean);
    } else {
      allowlistDomains =
        legacyDomains.length > 0
          ? Array.from(
              new Set([
                ...DEFAULT_SETTINGS.scraper.allowlistDomains,
                ...legacyDomains.map(normalizeReadablePattern).filter(Boolean),
              ])
            )
          : [...DEFAULT_SETTINGS.scraper.allowlistDomains];
      blocklistDomains = [];
      if (!storedScraper.domainMode || storedScraper.domainMode === 'all') {
        domainMode = 'allowlist';
      }
    }
  }

  const needsPatternUpgrade = Number(storedScraper.patternFormatVersion || 1) < 2;
  if (needsPatternUpgrade) {
    allowlistDomains = (allowlistDomains || DEFAULT_SETTINGS.scraper.allowlistDomains)
      .map(normalizeReadablePattern)
      .filter(Boolean);
    blocklistDomains = (blocklistDomains || []).map(normalizeReadablePattern).filter(Boolean);
  }

  const normalizedScraper = {
    ...DEFAULT_SETTINGS.scraper,
    ...storedScraper,
    seeded: true,
    patternFormatVersion: 2,
    domainMode,
    allowlistDomains: allowlistDomains || [...DEFAULT_SETTINGS.scraper.allowlistDomains],
    blocklistDomains: blocklistDomains || [],
    globalSelectors: {
      ...DEFAULT_SETTINGS.scraper.globalSelectors,
      ...(storedScraper.globalSelectors || {}),
    },
    siteRules: Array.isArray(storedScraper.siteRules) ? storedScraper.siteRules : [],
    domains: Array.isArray(storedScraper.domains) ? storedScraper.domains : [],
  };

  if (needsSeed || needsPatternUpgrade) {
    chrome.storage.local.set({ scraper: normalizedScraper }).catch(() => {});
  }

  const autoNameMigrated = Boolean(stored.autoNameMigrated);
  let resolvedAutoActivityName =
    typeof stored.autoActivityName === 'string' ? stored.autoActivityName : '';
  if (!autoNameMigrated) {
    if (resolvedAutoActivityName === 'Anime') {
      resolvedAutoActivityName = '';
    }
    chrome.storage.local
      .set({ autoNameMigrated: true, autoActivityName: resolvedAutoActivityName })
      .catch(() => {});
  }

  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    token: decryptedToken,
    hasToken: Boolean(decryptedToken),
    autoNameMigrated: true,
    autoActivityName: resolvedAutoActivityName,
    applicationId: migratedAppId,
    customPresence: {
      ...DEFAULT_CUSTOM_PRESENCE,
      ...(stored.customPresence || {}),
    },
    presets: Array.isArray(stored.presets) ? stored.presets : DEFAULT_SETTINGS.presets,
    scraper: normalizedScraper,
  };
}

function toPublicSettings(settings) {
  if (!settings) return null;
  const { token, encryptedToken, ...safeSettings } = settings;
  return {
    ...safeSettings,
    hasToken: Boolean(token || settings.hasToken),
  };
}

async function saveInitialDefaults() {
  const existing = await chrome.storage.local.get(['initialized']);
  if (!existing.initialized) {
    await chrome.storage.local.set({
      ...DEFAULT_SETTINGS,
      encryptedToken: null,
      hasToken: false,
      initialized: true,
    });
  }
}

function broadcastStatus() {
  chrome.runtime
    .sendMessage({
      type: 'STATUS_BROADCAST',
      status: gatewayStatus,
    })
    .catch(() => {
      // No popup or options page currently open
    });
}

function updateActionBadge(state) {
  try {
    if (!chrome.action) return;
    if (state === 'connected') {
      chrome.action.setBadgeText({ text: 'ON' });
      chrome.action.setBadgeBackgroundColor({ color: '#16A34A' });
    } else if (state === 'connecting') {
      chrome.action.setBadgeText({ text: '...' });
      chrome.action.setBadgeBackgroundColor({ color: '#D97706' });
    } else if (state === 'error') {
      chrome.action.setBadgeText({ text: 'ERR' });
      chrome.action.setBadgeBackgroundColor({ color: '#DC2626' });
    } else {
      chrome.action.setBadgeText({ text: '' });
    }
  } catch {
    // Ignore badge errors
  }
}

function setStatus(patch) {
  gatewayStatus = { ...gatewayStatus, ...patch };
  if (patch.state) {
    updateActionBadge(patch.state);
  }
  broadcastStatus();
}

// ---------------------------------------------------------------------------
// URL Sanitization & External Asset Proxy
// ---------------------------------------------------------------------------

const SENSITIVE_QUERY_KEYS = new Set([
  'token',
  'auth',
  'key',
  'apikey',
  'api_key',
  'session',
  'sid',
  'sig',
  'signature',
  'expires',
  'expire',
  'hash',
  'jwt',
  'secret',
  'password',
  'pass',
  'code',
]);

function sanitizePublicUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    for (const key of [...parsed.searchParams.keys()]) {
      if (SENSITIVE_QUERY_KEYS.has(key.toLowerCase())) {
        parsed.searchParams.delete(key);
      }
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

async function resolveExternalAsset(rawUrl, appId, token) {
  if (!rawUrl || typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;

  // Already a Discord mp: asset or raw asset ID
  if (trimmed.startsWith('mp:') || !/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  const cacheKey = `${appId}:${trimmed}`;
  if (memoryAssetCache.has(cacheKey)) {
    return memoryAssetCache.get(cacheKey);
  }

  // Check persistent asset cache
  try {
    const { assetCache = {} } = await chrome.storage.local.get('assetCache');
    if (assetCache[cacheKey]) {
      memoryAssetCache.set(cacheKey, assetCache[cacheKey]);
      return assetCache[cacheKey];
    }
  } catch {
    // Ignore storage read failure
  }

  if (!token || !appId) return undefined;

  try {
    const response = await fetch(
      `${DISCORD_API_BASE}/applications/${encodeURIComponent(appId)}/external-assets`,
      {
        method: 'POST',
        headers: {
          Authorization: token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ urls: [trimmed] }),
      }
    );

    if (!response.ok) {
      return undefined;
    }

    const data = await response.json();
    if (Array.isArray(data) && data[0]?.external_asset_path) {
      const mpAsset = data[0].external_asset_path.startsWith('mp:')
        ? data[0].external_asset_path
        : `mp:${data[0].external_asset_path}`;

      memoryAssetCache.set(cacheKey, mpAsset);
      try {
        const { assetCache = {} } = await chrome.storage.local.get('assetCache');
        const keys = Object.keys(assetCache);
        if (keys.length > 60) {
          delete assetCache[keys[0]];
        }
        assetCache[cacheKey] = mpAsset;
        await chrome.storage.local.set({ assetCache });
      } catch {
        // Ignore storage write failure
      }
      return mpAsset;
    }
  } catch {
    // Network or CORS issue; omit broken image key gracefully
  }

  return undefined;
}

function isLowQualityOrGenericCover(url) {
  if (!url || typeof url !== 'string') return true;
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) return true;
  const lower = trimmed.toLowerCase();
  return (
    lower.includes('favicon') ||
    lower.includes('logo') ||
    lower.endsWith('.svg') ||
    lower.startsWith('data:image/svg')
  );
}

async function fetchAnimeCoverFromAniList(rawTitle) {
  if (!rawTitle || typeof rawTitle !== 'string') return '';
  const cleaned = rawTitle
    .replace(/\((?:sub|dub|uncensored)\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';

  const cacheKey = cleaned.toLowerCase();
  if (memoryCoverCache.has(cacheKey)) {
    return memoryCoverCache.get(cacheKey) || '';
  }

  try {
    const { coverCache = {} } = await chrome.storage.local.get('coverCache');
    if (coverCache[cacheKey]) {
      memoryCoverCache.set(cacheKey, coverCache[cacheKey]);
      return coverCache[cacheKey];
    }
  } catch {
    // Ignore storage read failure
  }

  const query = `
    query ($search: String) {
      Media(search: $search, type: ANIME, sort: SEARCH_MATCH) {
        coverImage {
          extraLarge
          large
        }
      }
    }
  `;

  try {
    const res = await fetch(ANILIST_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        query,
        variables: { search: cleaned },
      }),
    });

    if (!res.ok) return '';
    const json = await res.json();
    const cover =
      json?.data?.Media?.coverImage?.extraLarge ||
      json?.data?.Media?.coverImage?.large ||
      '';

    memoryCoverCache.set(cacheKey, cover || null);
    if (cover) {
      try {
        const { coverCache = {} } = await chrome.storage.local.get('coverCache');
        const keys = Object.keys(coverCache);
        if (keys.length > 80) delete coverCache[keys[0]];
        coverCache[cacheKey] = cover;
        await chrome.storage.local.set({ coverCache });
      } catch {
        // Ignore storage write failure
      }
    }
    return cover;
  } catch {
    return '';
  }
}

// ---------------------------------------------------------------------------
// Discord Gateway v10 WebSocket Engine
// ---------------------------------------------------------------------------

function clearTimers() {
  if (heartbeatJitterTimer) {
    clearTimeout(heartbeatJitterTimer);
    heartbeatJitterTimer = null;
  }
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
}

async function ensureDnrRulesetEnabled() {
  try {
    if (chrome.declarativeNetRequest?.updateEnabledRulesets) {
      await chrome.declarativeNetRequest.updateEnabledRulesets({
        enableRulesetIds: ['discord_gateway_headers'],
      });
    }
  } catch {
    // Ignore if already enabled or unsupported
  }
}

async function hasOffscreenContext() {
  try {
    if (chrome.runtime?.getContexts) {
      const contexts = await chrome.runtime.getContexts({
        contextTypes: ['OFFSCREEN_DOCUMENT'],
      });
      return contexts.length > 0;
    }
    if (chrome.offscreen?.hasDocument) {
      return await chrome.offscreen.hasDocument();
    }
  } catch {
    // Fallback
  }
  return false;
}

async function ensureOffscreenDocument() {
  if (await hasOffscreenContext()) {
    return;
  }

  if (creatingOffscreenPromise) {
    await creatingOffscreenPromise;
    return;
  }

  offscreenReadyPromise = new Promise((resolve) => {
    offscreenReadyResolver = resolve;
  });

  creatingOffscreenPromise = chrome.offscreen
    .createDocument({
      url: 'offscreen.html',
      reasons: ['BLOBS'],
      justification: 'Maintain persistent Discord Gateway WebSocket connection with valid Origin headers.',
    })
    .catch((err) => {
      if (!String(err?.message || '').includes('Only a single offscreen')) {
        throw err;
      }
    })
    .finally(() => {
      creatingOffscreenPromise = null;
    });

  await creatingOffscreenPromise;

  // Wait briefly for OFFSCREEN_READY signal from offscreen.js
  await Promise.race([
    offscreenReadyPromise,
    new Promise((resolve) => setTimeout(resolve, 600)),
  ]);
}

async function sendToOffscreen(payload, retries = 5) {
  await ensureOffscreenDocument();
  const message = { target: 'offscreen', ...payload };
  for (let i = 0; i < retries; i++) {
    try {
      return await chrome.runtime.sendMessage(message);
    } catch (err) {
      if (i === retries - 1) throw err;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
}

async function syncSocketStateFromOffscreen() {
  try {
    if (!(await hasOffscreenContext())) {
      wsReadyState = WebSocket.CLOSED;
      return wsReadyState;
    }
    const res = await sendToOffscreen({ type: 'OFFSCREEN_WS_STATE' }, 2);
    wsReadyState = typeof res?.readyState === 'number' ? res.readyState : WebSocket.CLOSED;
    return wsReadyState;
  } catch {
    wsReadyState = WebSocket.CLOSED;
    return wsReadyState;
  }
}

function sendGatewayPayload(op, d) {
  if (wsReadyState !== WebSocket.OPEN) return false;
  chrome.runtime
    .sendMessage({
      target: 'offscreen',
      type: 'OFFSCREEN_WS_SEND',
      data: JSON.stringify({ op, d }),
    })
    .then((res) => {
      if (res && typeof res.readyState === 'number') {
        wsReadyState = res.readyState;
      }
    })
    .catch(() => {
      wsReadyState = WebSocket.CLOSED;
    });
  return true;
}

function closeOffscreenSocket(code = 1000, reason = 'Closed') {
  wsReadyState = WebSocket.CLOSED;
  chrome.runtime
    .sendMessage({
      target: 'offscreen',
      type: 'OFFSCREEN_WS_CLOSE',
      code,
      reason,
    })
    .catch(() => {
      // Offscreen document may not exist yet
    });
}

function sendHeartbeat() {
  if (wsReadyState !== WebSocket.OPEN) return;
  if (!heartbeatAcked) {
    // Zombie connection detected: force reconnect
    closeOffscreenSocket(4000, 'Heartbeat ACK timeout');
    handleGatewayClose(4000);
    return;
  }
  heartbeatAcked = false;
  sendGatewayPayload(1, lastSequence);
}

function startHeartbeatLoop(intervalMs) {
  if (heartbeatJitterTimer) clearTimeout(heartbeatJitterTimer);
  if (heartbeatTimer) clearInterval(heartbeatTimer);
  heartbeatIntervalMs = intervalMs;
  heartbeatAcked = true;

  // Initial jittered heartbeat per Discord Gateway v10 spec
  const jitterDelay = Math.max(500, Math.floor(intervalMs * Math.random()));
  heartbeatJitterTimer = setTimeout(() => {
    heartbeatJitterTimer = null;
    sendHeartbeat();
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    heartbeatTimer = setInterval(sendHeartbeat, intervalMs);
  }, jitterDelay);
}

async function sendIdentify(token) {
  const payload = {
    token,
    capabilities: 16381,
    properties: {
      os: 'Windows',
      browser: 'Chrome',
      device: '',
      system_locale: 'en-US',
      browser_user_agent: navigator.userAgent,
      browser_version: '131.0.0.0',
      os_version: '10',
      referrer: '',
      referring_domain: '',
      referrer_current: '',
      referring_domain_current: '',
      release_channel: 'stable',
      client_build_number: 345120,
    },
    presence: {
      status: 'online',
      since: 0,
      activities: [],
      afk: false,
    },
    compress: false,
  };
  sendGatewayPayload(2, payload);
}

function sendResume(token) {
  sendGatewayPayload(6, {
    token,
    session_id: sessionId,
    seq: lastSequence,
  });
}

function scheduleReconnect(reason = 'Reconnecting') {
  clearTimers();
  if (intentionalDisconnect) return;

  const baseDelay = Math.min(60000, 1000 * Math.pow(2, reconnectAttempts));
  const jitter = Math.floor(Math.random() * 1000);
  const delay = baseDelay + jitter;
  reconnectAttempts = Math.min(reconnectAttempts + 1, 6);

  setStatus({
    state: 'connecting',
    message: `${reason} (retry in ${Math.round(delay / 1000)}s)`,
  });

  reconnectTimer = setTimeout(() => {
    connectGateway({ resume: Boolean(sessionId && resumeGatewayUrl) });
  }, delay);
}

let activeResumeFlag = false;

async function handleGatewayMessage(rawData) {
  let packet;
  try {
    packet = JSON.parse(rawData);
  } catch {
    return;
  }

  const { op, d, s, t } = packet;
  if (s !== null && s !== undefined) {
    lastSequence = s;
  }

  switch (op) {
    case 10: {
      // Hello
      receivedHello = true;
      wsReadyState = WebSocket.OPEN;
      const interval = d?.heartbeat_interval || 41250;
      startHeartbeatLoop(interval);
      const currentSettings = await getSettings();
      const activeToken = (currentSettings.token || '').replace(/^"|"$/g, '').trim();
      if (!activeToken) {
        disconnectGateway('Token missing');
        return;
      }
      if (activeResumeFlag && sessionId) {
        sentIdentify = true;
        sendResume(activeToken);
      } else {
        sentIdentify = true;
        sendIdentify(activeToken);
      }
      break;
    }

    case 11: {
      // Heartbeat ACK
      heartbeatAcked = true;
      setStatus({ lastHeartbeatAt: Date.now() });
      break;
    }

    case 1: {
      // Immediate Heartbeat request
      sendHeartbeat();
      break;
    }

    case 7: {
      // Reconnect requested by Discord
      closeOffscreenSocket(4000, 'Server requested reconnect');
      handleGatewayClose(4000);
      break;
    }

    case 9: {
      // Invalid Session
      const resumable = Boolean(d);
      if (!resumable) {
        sessionId = null;
        resumeGatewayUrl = null;
        lastSequence = null;
      }
      const waitMs = 1000 + Math.floor(Math.random() * 4000);
      clearTimers();
      setTimeout(async () => {
        const latest = await getSettings();
        if (latest.token && !intentionalDisconnect) {
          if (resumable && sessionId) {
            sendResume(latest.token.trim());
          } else {
            sendIdentify(latest.token.trim());
          }
        }
      }, waitMs);
      break;
    }

    case 0: {
      // Dispatch
      if (t === 'READY') {
        reconnectAttempts = 0;
        sessionId = d?.session_id || null;
        resumeGatewayUrl = d?.resume_gateway_url || null;
        const user = d?.user
          ? {
              id: d.user.id,
              username: d.user.username,
              globalName: d.user.global_name || d.user.username,
              avatar: d.user.avatar
                ? `https://cdn.discordapp.com/avatars/${d.user.id}/${d.user.avatar}.png`
                : null,
            }
          : null;
        setStatus({
          state: 'connected',
          message: 'Connected',
          user,
        });
        if (tabMediaMap.size === 0) {
          await scanOpenTabs();
        }
        await syncPresence({ force: true });
      } else if (t === 'RESUMED') {
        reconnectAttempts = 0;
        setStatus({
          state: 'connected',
          message: 'Connected (Resumed)',
        });
        if (tabMediaMap.size === 0) {
          await scanOpenTabs();
        }
        await syncPresence({ force: true });
      }
      break;
    }

    default:
      break;
  }
}

function handleGatewayClose(code, details = {}) {
  clearTimers();
  wsReadyState = WebSocket.CLOSED;

  if (intentionalDisconnect) {
    setStatus({
      state: 'disconnected',
      message: 'Disconnected',
    });
    return;
  }

  // Fatal close codes from Discord Gateway v10
  if (code === 4004) {
    sessionId = null;
    resumeGatewayUrl = null;
    setStatus({
      state: 'error',
      message: 'Invalid Discord token (4004)',
      user: null,
    });
    return;
  }

  if (code === 4010 || code === 4011 || code === 4013 || code === 4014) {
    setStatus({
      state: 'error',
      message: `Gateway rejected connection (${code})`,
    });
    return;
  }

  // Non-resumable session codes or handshake failures before Hello
  if (!receivedHello || code === 4007 || code === 4009 || reconnectAttempts >= 1) {
    sessionId = null;
    resumeGatewayUrl = null;
    lastSequence = null;
  }

  const codeLabel = code || 'network';
  let stageLabel = `Connection closed (${codeLabel})`;
  if (details.opened === false) {
    stageLabel = `Gateway handshake failed (${codeLabel})`;
  } else if (!receivedHello) {
    stageLabel = `Closed before Hello (${codeLabel})`;
  } else if (sentIdentify && gatewayStatus.state !== 'connected') {
    stageLabel = `Closed after Identify (${codeLabel})`;
  }

  scheduleReconnect(stageLabel);
}

async function connectGateway({ resume = false, force = false } = {}) {
  const settings = await getSettings();
  const token = (settings.token || '').replace(/^"|"$/g, '').trim();

  if (!token) {
    setStatus({
      state: 'disconnected',
      message: 'Token not configured',
      user: null,
    });
    return;
  }

  if (!settings.enabled) {
    setStatus({
      state: 'disconnected',
      message: 'RPC disabled',
    });
    return;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    setStatus({
      state: 'disconnected',
      message: 'Offline — waiting for network',
    });
    return;
  }

  if (force) {
    closeOffscreenSocket(1000, 'Manual reconnect');
  } else {
    await syncSocketStateFromOffscreen();
    if (wsReadyState === WebSocket.OPEN || wsReadyState === WebSocket.CONNECTING) {
      return;
    }
  }

  intentionalDisconnect = false;
  receivedHello = false;
  sentIdentify = false;
  activeResumeFlag = Boolean(resume && sessionId);
  clearTimers();

  const targetUrl =
    activeResumeFlag && resumeGatewayUrl
      ? `${resumeGatewayUrl.replace(/\/$/, '')}/?v=10&encoding=json`
      : GATEWAY_URL;

  setStatus({
    state: 'connecting',
    message: activeResumeFlag ? 'Resuming session...' : 'Connecting to Discord Gateway...',
  });

  try {
    await ensureDnrRulesetEnabled();
    wsReadyState = WebSocket.CONNECTING;
    const res = await sendToOffscreen({
      type: 'OFFSCREEN_WS_CONNECT',
      url: targetUrl,
    });
    if (!res?.ok) {
      wsReadyState = WebSocket.CLOSED;
      sessionId = null;
      resumeGatewayUrl = null;
      lastSequence = null;
      scheduleReconnect('Socket initialization failed');
    }
  } catch {
    wsReadyState = WebSocket.CLOSED;
    sessionId = null;
    resumeGatewayUrl = null;
    lastSequence = null;
    scheduleReconnect('Socket initialization failed');
  }
}

function disconnectGateway(reason = 'Disconnected', clearFirst = false) {
  intentionalDisconnect = true;
  if (clearFirst && wsReadyState === WebSocket.OPEN) {
    sendPresencePayload([]);
  }
  clearTimers();
  chrome.alarms.clear(KEEPALIVE_ALARM);
  sessionId = null;
  resumeGatewayUrl = null;
  lastSequence = null;
  lastPresenceSignature = '';
  closeOffscreenSocket(1000, reason);
  setStatus({
    state: 'disconnected',
    message: reason,
    lastPresenceSummary: null,
  });
}

// ---------------------------------------------------------------------------
// Presence Payload Construction (Op 3)
// ---------------------------------------------------------------------------

function sendPresencePayload(activities) {
  return sendGatewayPayload(3, {
    since: Date.now(),
    activities,
    status: 'online',
    afk: false,
  });
}

function truncateText(value, maxLen = 128) {
  if (!value || typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (trimmed.length <= maxLen) return trimmed;
  return trimmed.slice(0, maxLen - 1) + '…';
}

function formatPlaybackClock(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function inferSiteNameFromUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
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

async function buildAutoAnimeActivity(settings) {
  if (!activeTrackedTabId || !tabMediaMap.has(activeTrackedTabId)) {
    return null;
  }

  const media = tabMediaMap.get(activeTrackedTabId);
  if (!media) {
    return null;
  }

  const userAppId = (settings.applicationId || DEFAULT_APP_ID).trim();
  const assetAppId = userAppId || ASSET_RELAY_APP_ID;
  const token = (settings.token || '').trim();
  const customHeader = (settings.autoActivityName || '').trim();
  const detectedSite = (media.siteName || inferSiteNameFromUrl(media.pageUrl) || '').trim();
  const activityName = customHeader || detectedSite || 'Represence';

  // Browsing / non-playback status on allowed media home/catalog pages
  if (media.isBrowsing && !media.hasVideo) {
    if (!settings.showBrowsingStatus) {
      return null;
    }
    const browseActivity = {
      name: truncateText(activityName, 128),
      type: 0, // Non-Watching browsing status
      details: 'Browsing catalog',
      state: 'Looking for something to watch',
      timestamps: {
        start: Math.floor(media.startedAt || Date.now()),
      },
    };
    const safeUrl = sanitizePublicUrl(media.pageUrl);
    if (userAppId && safeUrl) {
      browseActivity.application_id = userAppId;
      browseActivity.buttons = ['Open Site'];
      browseActivity.metadata = { button_urls: [safeUrl] };
    }
    return browseActivity;
  }

  if (!media.title) {
    return null;
  }

  if (settings.clearOnPause && media.isPaused) {
    return null;
  }

  const hasDuration = settings.showProgressBar && Number.isFinite(media.duration) && media.duration > 0;

  let descPart = '';
  if (media.episode) {
    const epTitlePart = media.episodeTitle ? ` - ${media.episodeTitle}` : '';
    descPart = `Episode ${media.episode}${epTitlePart}`;
  } else if (media.episodeTitle) {
    descPart = media.episodeTitle;
  }

  let stateLine = '';
  if (media.isPaused) {
    let timePart = '';
    if (hasDuration) {
      timePart = `${formatPlaybackClock(media.currentTime)} / ${formatPlaybackClock(media.duration)}`;
    } else if (Number.isFinite(media.currentTime) && media.currentTime > 0) {
      timePart = formatPlaybackClock(media.currentTime);
    }
    const combined = [descPart, timePart].filter(Boolean).join(' · ');
    stateLine = truncateText(combined ? `${combined} (Paused)` : 'Paused');
  } else if (descPart) {
    stateLine = truncateText(descPart);
  }

  const activity = {
    name: truncateText(activityName, 128),
    type: 3, // Watching
    details: truncateText(media.title, 128),
    ...(stateLine ? { state: stateLine } : {}),
  };

  // Omit Discord timestamps completely when playback is paused so timers stop cleanly
  if (!media.isPaused) {
    if (hasDuration) {
      const now = Date.now();
      const currentMs = Math.max(0, (media.currentTime || 0) * 1000);
      const totalMs = Math.max(currentMs, media.duration * 1000);
      activity.timestamps = {
        start: Math.floor(now - currentMs),
        end: Math.floor(now + (totalMs - currentMs)),
      };
    } else {
      const elapsedOffsetMs =
        Number.isFinite(media.currentTime) && media.currentTime > 0
          ? Math.floor(media.currentTime * 1000)
          : 0;
      const startMs = elapsedOffsetMs > 0
        ? Date.now() - elapsedOffsetMs
        : Math.floor(media.startedAt || Date.now());
      activity.timestamps = {
        start: startMs,
      };
    }
  }

  // External cover poster asset (auto-fetch if scraped cover is missing/generic or blocked)
  let coverUrl = media.coverUrl || '';
  if (settings.autoFetchCover !== false && isLowQualityOrGenericCover(coverUrl)) {
    const fetchedCover = await fetchAnimeCoverFromAniList(media.title);
    if (fetchedCover) {
      coverUrl = fetchedCover;
      media.coverUrl = fetchedCover;
      tabMediaMap.set(activeTrackedTabId, media);
      setStatus({ activeAnime: media });
    }
  }

  let resolvedLarge = undefined;
  if (coverUrl && assetAppId) {
    resolvedLarge = await resolveExternalAsset(coverUrl, assetAppId, token);
    if (!resolvedLarge && settings.autoFetchCover !== false) {
      const fallbackCover = await fetchAnimeCoverFromAniList(media.title);
      if (fallbackCover && fallbackCover !== coverUrl) {
        resolvedLarge = await resolveExternalAsset(fallbackCover, assetAppId, token);
        if (resolvedLarge) {
          coverUrl = fallbackCover;
          media.coverUrl = fallbackCover;
          tabMediaMap.set(activeTrackedTabId, media);
          setStatus({ activeAnime: media });
        }
      }
    }
  }

  // Only attach asset relay application_id when a real cover resolved (or user supplied their own App ID)
  const effectiveAppId = userAppId || (resolvedLarge ? ASSET_RELAY_APP_ID : '');
  if (effectiveAppId) {
    activity.application_id = effectiveAppId;
  }

  if (effectiveAppId && resolvedLarge) {
    activity.assets = {
      large_image: resolvedLarge,
      large_text: truncateText(media.title, 128),
    };
  }

  // Clickable "Watch Now" button with sanitized tab URL
  const safeUrl = sanitizePublicUrl(media.pageUrl);
  if (effectiveAppId && safeUrl) {
    activity.buttons = ['Watch Now'];
    activity.metadata = {
      button_urls: [safeUrl],
    };
  }

  return activity;
}

async function buildCustomActivity(settings) {
  const custom = settings.customPresence || DEFAULT_CUSTOM_PRESENCE;
  const userAppId = (settings.applicationId || DEFAULT_APP_ID).trim();
  const assetAppId = userAppId || ASSET_RELAY_APP_ID;
  const token = (settings.token || '').trim();
  const type = Number(custom.type ?? 3);

  const activity = {
    name: truncateText(custom.name || 'Represence', 128),
    type: [0, 1, 2, 3, 5].includes(type) ? type : 3,
  };

  if (type === 1) {
    const safeStreamUrl = sanitizePublicUrl(custom.streamUrl);
    if (safeStreamUrl) {
      activity.url = safeStreamUrl;
    }
  }

  if (custom.details?.trim()) {
    activity.details = truncateText(custom.details, 128);
  }
  if (custom.state?.trim()) {
    activity.state = truncateText(custom.state, 128);
  }

  // Timestamps
  if (custom.timestampMode === 'elapsed') {
    activity.timestamps = {
      start: Math.floor(custom.customStartTimestamp || Date.now()),
    };
  } else if (custom.timestampMode === 'countdown') {
    const mins = Math.max(1, Number(custom.countdownMinutes || 24));
    const start = Math.floor(custom.customStartTimestamp || Date.now());
    activity.timestamps = {
      start,
      end: start + mins * 60 * 1000,
    };
  }

  // Resolve custom images via user App ID or asset relay (never expose relay without a resolved large image)
  let resolvedLarge = undefined;
  if (custom.largeImageUrl?.trim() && assetAppId) {
    resolvedLarge = await resolveExternalAsset(custom.largeImageUrl, assetAppId, token);
  }
  let resolvedSmall = undefined;
  if (custom.smallImageUrl?.trim() && assetAppId && (userAppId || resolvedLarge)) {
    resolvedSmall = await resolveExternalAsset(custom.smallImageUrl, assetAppId, token);
  }

  const effectiveAppId = userAppId || (resolvedLarge ? ASSET_RELAY_APP_ID : '');
  if (effectiveAppId) {
    activity.application_id = effectiveAppId;

    const assets = {};
    if (resolvedLarge) {
      assets.large_image = resolvedLarge;
      if (custom.largeImageText?.trim()) {
        assets.large_text = truncateText(custom.largeImageText, 128);
      }
    }
    if (resolvedSmall) {
      assets.small_image = resolvedSmall;
      if (custom.smallImageText?.trim()) {
        assets.small_text = truncateText(custom.smallImageText, 128);
      }
    }
    if (Object.keys(assets).length > 0) {
      activity.assets = assets;
    }

    const buttonLabels = [];
    const buttonUrls = [];
    const btn1Url = sanitizePublicUrl(custom.button1Url);
    if (custom.button1Label?.trim() && btn1Url) {
      buttonLabels.push(truncateText(custom.button1Label, 32));
      buttonUrls.push(btn1Url);
    }
    const btn2Url = sanitizePublicUrl(custom.button2Url);
    if (custom.button2Label?.trim() && btn2Url) {
      buttonLabels.push(truncateText(custom.button2Label, 32));
      buttonUrls.push(btn2Url);
    }
    if (buttonLabels.length > 0) {
      activity.buttons = buttonLabels;
      activity.metadata = { button_urls: buttonUrls };
    }
  }

  return activity;
}

async function syncPresence({ force = false } = {}) {
  const settings = await getSettings();

  if (!settings.enabled || !settings.token) {
    if (wsReadyState === WebSocket.OPEN) {
      sendPresencePayload([]);
    }
    setStatus({ lastPresenceSummary: null });
    return;
  }

  if (wsReadyState !== WebSocket.OPEN) {
    return;
  }

  let activity = null;
  if (settings.mode === 'custom') {
    activity = await buildCustomActivity(settings);
  } else {
    activity = await buildAutoAnimeActivity(settings);
  }

  const activities = activity ? [activity] : [];
  // Compare signature excluding minor 1s elapsed jitter while still detecting start/end presence or seek shifts
  const signatureObj = activity
    ? {
        ...activity,
        timestamps: activity.timestamps
          ? {
              hasStart: Boolean(activity.timestamps.start),
              hasEnd: Boolean(activity.timestamps.end),
              bucket: activity.timestamps.end
                ? Math.round((activity.timestamps.end - activity.timestamps.start) / 1000)
                : 0,
            }
          : null,
      }
    : null;

  const signature = JSON.stringify(signatureObj);
  if (!force && signature === lastPresenceSignature) {
    return;
  }

  lastPresenceSignature = signature;
  sendPresencePayload(activities);

  setStatus({
    lastPresenceSummary: activity
      ? {
          type: activity.type,
          name: activity.name,
          details: activity.details || '',
          state: activity.state || '',
        }
      : null,
  });
}

function schedulePresenceSync(immediate = false) {
  if (immediate) {
    if (presenceThrottleTimer) {
      clearTimeout(presenceThrottleTimer);
      presenceThrottleTimer = null;
    }
    syncPresence({ force: true });
    return;
  }

  if (presenceThrottleTimer) return;
  presenceThrottleTimer = setTimeout(() => {
    presenceThrottleTimer = null;
    syncPresence({ force: false });
  }, 350);
}

// ---------------------------------------------------------------------------
// Chrome Lifecycle, Alarms & Message Listeners
// ---------------------------------------------------------------------------

function matchesDomainPattern(rawUrlOrHost, rawPattern) {
  let targetHost = '';
  let targetPath = '/';
  const rawInput = String(rawUrlOrHost || '').trim().toLowerCase();
  if (/^https?:\/\//i.test(rawInput)) {
    try {
      const parsed = new URL(rawInput);
      targetHost = parsed.hostname.toLowerCase().replace(/^www\./, '');
      targetPath = `${parsed.pathname || '/'}${parsed.search || ''}`.toLowerCase();
    } catch {
      targetHost = rawInput.replace(/^www\./, '');
    }
  } else {
    targetHost = rawInput.replace(/^www\./, '');
  }

  const cleanedPattern = String(rawPattern || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./, '');
  if (!targetHost || !cleanedPattern) return false;

  const slashIdx = cleanedPattern.indexOf('/');
  const hostPatRaw = slashIdx === -1 ? cleanedPattern : cleanedPattern.slice(0, slashIdx);
  const pathPatRaw = slashIdx === -1 ? '' : cleanedPattern.slice(slashIdx);

  // Treat "reanime.cz*" (dot already before suffix, trailing wildcard with no dot before *) as matching exact host or host subdomains/suffixes
  const normalizedHostPat =
    hostPatRaw.endsWith('*') && hostPatRaw.includes('.') && !hostPatRaw.endsWith('.*')
      ? hostPatRaw.slice(0, -1)
      : hostPatRaw;

  let hostMatches = false;
  if (normalizedHostPat.includes('*')) {
    const escaped = normalizedHostPat
      .split('*')
      .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
      .join('[a-z0-9.-]+');
    hostMatches = new RegExp(`(?:^|\\.)${escaped}$`, 'i').test(targetHost);
  } else {
    hostMatches = targetHost === normalizedHostPat || targetHost.endsWith(`.${normalizedHostPat}`);
  }

  if (!hostMatches) return false;
  if (!pathPatRaw || pathPatRaw === '/*' || pathPatRaw === '*') return true;

  const escapedPath = pathPatRaw
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${escapedPath}`, 'i').test(targetPath);
}

function isTabUrlAllowed(rawUrl, scraper) {
  if (!rawUrl || typeof rawUrl !== 'string') return true;
  if (!/^https?:\/\//i.test(rawUrl)) return false;
  const mode = scraper?.domainMode || 'allowlist';
  const allowList = (scraper?.allowlistDomains || scraper?.domains || []).filter(Boolean);
  const blockList = (scraper?.blocklistDomains || []).filter(Boolean);

  if (blockList.some((p) => matchesDomainPattern(rawUrl, p))) {
    return false;
  }
  if (mode === 'allowlist') {
    return allowList.some((p) => matchesDomainPattern(rawUrl, p));
  }
  return true;
}

async function scanTabMedia(tabId, urlHint = '') {
  if (!tabId) return;
  if (urlHint && !/^https?:\/\//i.test(urlHint)) return;
  try {
    await chrome.tabs.sendMessage(tabId, { type: 'RESCAN_MEDIA' });
  } catch {
    // Content script wasn't injected yet (e.g., tab open before extension install/reload)
    try {
      await chrome.scripting.executeScript({
        target: { tabId, allFrames: true },
        files: ['content.js'],
      });
    } catch {
      // Restricted chrome:// or extension page
    }
  }
}

async function scanOpenTabs() {
  try {
    const tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] });
    const active = tabs.find((t) => t.active);
    if (active?.id) {
      await scanTabMedia(active.id, active.url);
    }
    for (const tab of tabs) {
      if (tab.id && tab.id !== active?.id) {
        scanTabMedia(tab.id, tab.url);
      }
    }
  } catch {
    // Ignore tab query errors
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  tabMediaMap.clear();
  activeTrackedTabId = null;
  lastPresenceSignature = '';
  setStatus({ activeAnime: null });
  await saveInitialDefaults();
  const settings = await getSettings();
  await scanOpenTabs();
  chrome.alarms.create(UPDATE_CHECK_ALARM, { periodInMinutes: 60 });
  if (settings.enabled && settings.autoConnect && settings.token) {
    connectGateway();
  }
});

chrome.runtime.onStartup.addListener(async () => {
  tabMediaMap.clear();
  activeTrackedTabId = null;
  lastPresenceSignature = '';
  setStatus({ activeAnime: null });
  await saveInitialDefaults();
  const settings = await getSettings();
  await scanOpenTabs();
  chrome.alarms.create(UPDATE_CHECK_ALARM, { periodInMinutes: 60 });
  if (settings.enabled && settings.autoConnect && settings.token) {
    connectGateway();
  }
  setTimeout(() => {
    attemptSilentAutoUpdate().catch(() => {});
  }, 8000);
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === AUTO_LINK_ALARM) {
    await pollPendingAutoLinkTab();
    return;
  }
  if (alarm.name === UPDATE_CHECK_ALARM) {
    await attemptSilentAutoUpdate().catch(() => {});
    return;
  }
  if (alarm.name !== KEEPALIVE_ALARM) return;
  const settings = await getSettings();
  if (!settings.enabled || !settings.token || intentionalDisconnect) {
    return;
  }
  const state = await syncSocketStateFromOffscreen();
  if (state === WebSocket.CLOSED || state === WebSocket.CLOSING) {
    connectGateway({ resume: Boolean(sessionId && resumeGatewayUrl) });
  } else if (state === WebSocket.OPEN) {
    sendHeartbeat();
  }
});

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try {
    const tab = await chrome.tabs.get(tabId);
    if (tabMediaMap.has(tabId)) {
      const media = tabMediaMap.get(tabId);
      const settings = await getSettings();
      if (media?.title && isTabUrlAllowed(media.pageUrl || tab?.url, settings.scraper)) {
        activeTrackedTabId = tabId;
        setStatus({ activeAnime: media });
        schedulePresenceSync(true);
      }
    }
    if (tab?.url) {
      await scanTabMedia(tabId, tab.url);
    }
  } catch {
    // Ignore tab lookup failure
  }
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  const { pendingAutoLinkTabId } = await chrome.storage.local.get(['pendingAutoLinkTabId']);
  if (pendingAutoLinkTabId === tabId && tab?.url && tab.url.startsWith('https://discord.com/')) {
    await installTokenGrabberHooks(tabId);
    if (changeInfo.status === 'complete' || changeInfo.url) {
      const token = await extractTokenFromTab(tabId);
      if (token) {
        await finalizeAutoLink(tabId, token);
      }
    }
    return;
  }

  if (changeInfo.status === 'complete' && tab?.url && /^https?:\/\//i.test(tab.url)) {
    scanTabMedia(tabId, tab.url);
  }
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  const { pendingAutoLinkTabId } = await chrome.storage.local.get(['pendingAutoLinkTabId']);
  if (pendingAutoLinkTabId === tabId) {
    await stopLoginWatcher();
  }
  if (tabMediaMap.has(tabId)) {
    tabMediaMap.delete(tabId);
    if (activeTrackedTabId === tabId) {
      const nextEntry = tabMediaMap.keys().next();
      activeTrackedTabId = nextEntry.done ? null : nextEntry.value;
      setStatus({
        activeAnime: activeTrackedTabId ? tabMediaMap.get(activeTrackedTabId) : null,
      });
      schedulePresenceSync(true);
    }
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.target === 'offscreen') {
    return false;
  }

  if (message?.type === 'OFFSCREEN_READY') {
    if (offscreenReadyResolver) {
      offscreenReadyResolver();
      offscreenReadyResolver = null;
    }
    sendResponse({ ok: true });
    return false;
  }

  const isInternalExtensionSender = sender?.id === chrome.runtime.id && !sender?.tab;

  (async () => {
    switch (message?.type) {
      case 'OFFSCREEN_WS_OPEN': {
        if (!isInternalExtensionSender) {
          sendResponse({ ok: false });
          return;
        }
        wsReadyState = WebSocket.OPEN;
        chrome.alarms.create(KEEPALIVE_ALARM, { periodInMinutes: 0.5 });
        sendResponse({ ok: true });
        break;
      }

      case 'OFFSCREEN_WS_MESSAGE': {
        if (!isInternalExtensionSender) {
          sendResponse({ ok: false });
          return;
        }
        await handleGatewayMessage(message.data);
        sendResponse({ ok: true });
        break;
      }

      case 'OFFSCREEN_WS_CLOSE': {
        if (!isInternalExtensionSender) {
          sendResponse({ ok: false });
          return;
        }
        handleGatewayClose(message.code, {
          opened: message.opened,
          reason: message.reason,
          wasClean: message.wasClean,
        });
        sendResponse({ ok: true });
        break;
      }

      case 'ANIME_MEDIA_UPDATE': {
        if (sender?.id !== chrome.runtime.id || !sender?.tab?.id) {
          sendResponse({ ok: false });
          return;
        }
        const tabId = sender.tab.id;
        const settings = await getSettings();
        const existing = tabMediaMap.get(tabId) || {};
        const incoming = message.payload || {};
        const isTopFrame = sender.frameId === 0;
        const pageUrl = isTopFrame && incoming.pageUrl ? incoming.pageUrl : existing.pageUrl || sender.tab.url || '';

        if (!isTabUrlAllowed(pageUrl, settings.scraper)) {
          tabMediaMap.delete(tabId);
          if (activeTrackedTabId === tabId) {
            activeTrackedTabId = null;
            setStatus({ activeAnime: null });
            schedulePresenceSync(true);
          }
          sendResponse({ ok: false, blockedByFilter: true });
          return;
        }

        const now = Date.now();
        const merged = {
          ...existing,
          pageUrl,
          siteName:
            isTopFrame && incoming.siteName !== undefined
              ? incoming.siteName
              : existing.siteName || inferSiteNameFromUrl(pageUrl) || '',
          title: isTopFrame && incoming.title ? incoming.title : existing.title || incoming.title || '',
          episode: isTopFrame && incoming.episode ? incoming.episode : existing.episode || incoming.episode || '',
          episodeTitle: isTopFrame
            ? incoming.episodeTitle ?? existing.episodeTitle ?? ''
            : existing.episodeTitle || '',
          coverUrl: isTopFrame && incoming.coverUrl ? incoming.coverUrl : existing.coverUrl || incoming.coverUrl || '',
          isBrowsing: isTopFrame ? Boolean(incoming.isBrowsing) : Boolean(existing.isBrowsing),
          startedAt: existing.startedAt || now,
          updatedAt: now,
        };

        if (incoming.hasVideo) {
          const sameFrame = existing.videoFrameId === undefined || existing.videoFrameId === sender.frameId;
          const activeFrameRecentlyPlaying =
            Boolean(existing.hasVideo) &&
            !existing.isPaused &&
            now - (existing.videoUpdatedAt || 0) < 12000;

          // Prevent hidden/idle secondary iframe <video> tags from overwriting an actively playing player with a false pause state
          const acceptVideoUpdate = sameFrame || !incoming.isPaused || !activeFrameRecentlyPlaying;

          if (acceptVideoUpdate) {
            const incomingTime = Number(incoming.currentTime ?? 0);
            const incomingDuration = Number(incoming.duration ?? 0);
            const incomingPaused = Boolean(incoming.isPaused);
            const resumedFromPause = Boolean(existing.isPaused) && !incomingPaused;
            const startedFirstVideo = !existing.hasVideo && !incomingPaused;

            merged.hasVideo = true;
            merged.isBrowsing = false;
            merged.videoFrameId = sender.frameId;
            merged.currentTime = Number.isFinite(incomingTime) ? incomingTime : 0;
            merged.duration = Number.isFinite(incomingDuration) ? incomingDuration : 0;
            merged.isPaused = incomingPaused;
            merged.videoUpdatedAt = now;

            if (!incomingPaused && (startedFirstVideo || resumedFromPause || incoming.seeked || !existing.startedAt)) {
              merged.startedAt = Math.max(0, now - merged.currentTime * 1000);
            }
          }
        } else if (isTopFrame && incoming.isBrowsing && (!existing.hasVideo || now - (existing.videoUpdatedAt || 0) > 4000)) {
          merged.hasVideo = false;
          merged.isPaused = false;
          merged.currentTime = 0;
          merged.duration = 0;
          merged.isBrowsing = true;
          delete merged.videoFrameId;
        }

        tabMediaMap.set(tabId, merged);

        const hasTrackableActivity = Boolean(merged.title) || Boolean(merged.isBrowsing);
        const shouldPromote =
          hasTrackableActivity &&
          (sender.tab?.active || (merged.hasVideo && !merged.isPaused) || activeTrackedTabId === null || activeTrackedTabId === tabId);

        if (shouldPromote) {
          activeTrackedTabId = tabId;
        }

        if (activeTrackedTabId === tabId && hasTrackableActivity) {
          setStatus({ activeAnime: merged });
          const stateChanged =
            Boolean(existing.isPaused) !== Boolean(merged.isPaused) ||
            Boolean(existing.hasVideo) !== Boolean(merged.hasVideo) ||
            Boolean(existing.isBrowsing) !== Boolean(merged.isBrowsing) ||
            (!existing.duration && merged.duration > 0) ||
            existing.title !== merged.title ||
            existing.episode !== merged.episode ||
            Boolean(incoming.seeked) ||
            Boolean(incoming.forceSync);
          schedulePresenceSync(stateChanged);
        }

        sendResponse({ ok: true });
        break;
      }

      case 'ANIME_MEDIA_CLEARED': {
        if (sender?.id !== chrome.runtime.id) {
          sendResponse({ ok: false });
          return;
        }
        const tabId = sender?.tab?.id;
        if (tabId && tabMediaMap.has(tabId)) {
          tabMediaMap.delete(tabId);
          if (activeTrackedTabId === tabId) {
            const nextEntry = tabMediaMap.keys().next();
            activeTrackedTabId = nextEntry.done ? null : nextEntry.value;
            setStatus({
              activeAnime: activeTrackedTabId ? tabMediaMap.get(activeTrackedTabId) : null,
            });
            schedulePresenceSync(true);
          }
        }
        sendResponse({ ok: true });
        break;
      }

      case 'SCAN_ACTIVE_TAB': {
        if (!isInternalExtensionSender) {
          sendResponse({ ok: false });
          return;
        }
        try {
          const [activeTab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
          if (activeTab?.id && activeTab.url) {
            await scanTabMedia(activeTab.id, activeTab.url);
          }
        } catch {
          // Ignore
        }
        sendResponse({ ok: true, status: gatewayStatus });
        break;
      }

      case 'GET_STATUS': {
        if (!isInternalExtensionSender) {
          sendResponse({ ok: false });
          return;
        }
        const settings = await getSettings();
        sendResponse({
          status: gatewayStatus,
          extensionVersion: chrome.runtime.getManifest().version,
          settings: toPublicSettings(settings),
        });
        break;
      }

      case 'SAVE_TOKEN': {
        if (!isInternalExtensionSender) {
          sendResponse({ ok: false });
          return;
        }
        const raw = typeof message.token === 'string' ? message.token.replace(/^"|"$/g, '').trim() : '';
        if (!raw) {
          sendResponse({ ok: false, error: 'Please enter a Discord token.' });
          return;
        }
        await saveEncryptedToken(raw);
        intentionalDisconnect = false;
        reconnectAttempts = 0;
        const settings = await getSettings();
        if (settings.enabled) {
          await connectGateway({ resume: false, force: true });
        }
        sendResponse({ ok: true, hasToken: true, status: gatewayStatus });
        break;
      }

      case 'CLEAR_TOKEN': {
        if (!isInternalExtensionSender) {
          sendResponse({ ok: false });
          return;
        }
        await saveEncryptedToken('');
        disconnectGateway('Token cleared', true);
        sendResponse({ ok: true, hasToken: false, status: gatewayStatus });
        break;
      }

      case 'CHECK_FOR_UPDATES': {
        if (!isInternalExtensionSender) {
          sendResponse({ ok: false });
          return;
        }
        const res = await checkGitHubForUpdate();
        sendResponse(res);
        break;
      }

      case 'FETCH_UPDATE_FILES': {
        if (!isInternalExtensionSender) {
          sendResponse({ ok: false });
          return;
        }
        const res = await fetchGitHubUpdateBundle();
        sendResponse(res);
        break;
      }

      case 'TRY_SILENT_UPDATE': {
        if (!isInternalExtensionSender) {
          sendResponse({ ok: false });
          return;
        }
        const res = await attemptSilentAutoUpdate({ forceEvenIfSame: true });
        sendResponse(res);
        break;
      }

      case 'OPEN_UPDATER': {
        if (!isInternalExtensionSender) {
          sendResponse({ ok: false });
          return;
        }
        await chrome.tabs.create({
          url: chrome.runtime.getURL('options.html?tab=connection&update=1'),
          active: true,
        });
        sendResponse({ ok: true });
        break;
      }

      case 'RELOAD_EXTENSION': {
        if (!isInternalExtensionSender) {
          sendResponse({ ok: false });
          return;
        }
        sendResponse({ ok: true });
        setTimeout(() => {
          chrome.runtime.reload();
        }, 80);
        break;
      }

      case 'CONNECT_GATEWAY': {
        if (!isInternalExtensionSender) {
          sendResponse({ ok: false });
          return;
        }
        intentionalDisconnect = false;
        reconnectAttempts = 0;
        tabMediaMap.clear();
        activeTrackedTabId = null;
        lastPresenceSignature = '';
        await scanOpenTabs();
        await connectGateway({ resume: false, force: true });
        sendResponse({ ok: true, status: gatewayStatus });
        break;
      }

      case 'DISCONNECT_GATEWAY': {
        if (!isInternalExtensionSender) {
          sendResponse({ ok: false });
          return;
        }
        disconnectGateway('Disconnected by user', true);
        sendResponse({ ok: true, status: gatewayStatus });
        break;
      }

      case 'CLEAR_PRESENCE': {
        if (!isInternalExtensionSender) {
          sendResponse({ ok: false });
          return;
        }
        lastPresenceSignature = '';
        if (wsReadyState === WebSocket.OPEN) {
          sendPresencePayload([]);
        }
        setStatus({ lastPresenceSummary: null });
        sendResponse({ ok: true });
        break;
      }

      case 'SETTINGS_UPDATED': {
        if (!isInternalExtensionSender) {
          sendResponse({ ok: false });
          return;
        }
        const settings = await getSettings();
        for (const [tabId, media] of tabMediaMap.entries()) {
          if (!isTabUrlAllowed(media.pageUrl, settings.scraper)) {
            tabMediaMap.delete(tabId);
            if (activeTrackedTabId === tabId) {
              activeTrackedTabId = null;
              setStatus({ activeAnime: null });
            }
          }
        }
        if (settings.mode === 'auto') {
          await scanOpenTabs();
        }
        if (!settings.enabled || !settings.token) {
          disconnectGateway(settings.enabled ? 'Token cleared' : 'RPC disabled', true);
        } else if (wsReadyState !== WebSocket.OPEN) {
          await connectGateway({ resume: false });
        } else {
          await syncPresence({ force: true });
        }
        sendResponse({ ok: true, status: gatewayStatus });
        break;
      }

      case 'TEST_CONNECTION': {
        if (!isInternalExtensionSender) {
          sendResponse({ ok: false });
          return;
        }
        const providedToken =
          typeof message.token === 'string' ? message.token.replace(/^"|"$/g, '').trim() : '';
        const tokenToTest = providedToken || (await getDecryptedToken());
        if (!tokenToTest) {
          sendResponse({ ok: false, error: 'Enter a Discord token or link your account first.' });
          return;
        }
        try {
          const res = await fetch(`${DISCORD_API_BASE}/users/@me`, {
            headers: { Authorization: tokenToTest },
          });
          if (!res.ok) {
            sendResponse({ ok: false, error: `Discord returned HTTP ${res.status}` });
            return;
          }
          const user = await res.json();
          sendResponse({
            ok: true,
            user: {
              id: user.id,
              username: user.username,
              globalName: user.global_name || user.username,
            },
          });
        } catch {
          sendResponse({ ok: false, error: 'Network error reaching Discord API.' });
        }
        break;
      }

      case 'AUTO_LINK_DISCORD': {
        if (!isInternalExtensionSender) {
          sendResponse({ ok: false });
          return;
        }
        const result = await autoLinkDiscordFromTab();
        sendResponse(result);
        break;
      }

      default:
        sendResponse({ ok: false });
    }
  })();
  return true; // Keep message channel open for async responses
});

// ---------------------------------------------------------------------------
// 1-Click Auto-Link: Open Discord & Automatically Retrieve User Token
// ---------------------------------------------------------------------------

let loginPollTimer = null;

async function installTokenGrabberHooks(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      world: 'MAIN',
      func: () => {
        if (window.__represenceHooksInstalled) return;
        window.__represenceHooksInstalled = true;

        const isValidDiscordToken = (val) =>
          typeof val === 'string' &&
          val.length > 20 &&
          val.includes('.') &&
          !val.startsWith('Bot ') &&
          !val.startsWith('Bearer ');

        try {
          const origSetHeader = XMLHttpRequest.prototype.setRequestHeader;
          XMLHttpRequest.prototype.setRequestHeader = function (name, value) {
            if (typeof name === 'string' && name.toLowerCase() === 'authorization' && isValidDiscordToken(value)) {
              window.__represenceCapturedToken = value.replace(/^"|"$/g, '').trim();
            }
            return origSetHeader.apply(this, arguments);
          };
        } catch {
          // Ignore XHR hook failure
        }

        try {
          const origFetch = window.fetch;
          if (typeof origFetch === 'function') {
            window.fetch = function (input, init) {
              try {
                const headers = init?.headers || (input && typeof input === 'object' ? input.headers : null);
                if (headers) {
                  let auth = '';
                  if (typeof headers.get === 'function') {
                    auth = headers.get('Authorization') || headers.get('authorization') || '';
                  } else if (typeof headers === 'object') {
                    auth = headers.Authorization || headers.authorization || '';
                  }
                  if (isValidDiscordToken(auth)) {
                    window.__represenceCapturedToken = auth.replace(/^"|"$/g, '').trim();
                  }
                }
              } catch {
                // Ignore fetch inspection failure
              }
              return origFetch.apply(this, arguments);
            };
          }
        } catch {
          // Ignore fetch hook failure
        }
      },
    });
  } catch {
    // Tab may not be ready yet
  }
}

async function extractTokenFromTab(tabId) {
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      world: 'MAIN',
      func: () => {
        const isToken = (val) =>
          typeof val === 'string' &&
          val.length > 20 &&
          val.includes('.') &&
          !val.startsWith('Bot ') &&
          !val.startsWith('Bearer ');

        // 1. Captured from live Discord API request headers
        if (isToken(window.__represenceCapturedToken)) {
          const tok = window.__represenceCapturedToken;
          delete window.__represenceCapturedToken;
          return tok;
        }

        // 2. Clean iframe localStorage (bypasses Discord's window.localStorage deletion)
        try {
          const frame = document.createElement('iframe');
          frame.style.display = 'none';
          document.documentElement.appendChild(frame);
          const ls = frame.contentWindow?.localStorage;
          const rawToken = ls?.getItem('token');
          const rawMultiTokens = ls?.getItem('tokens');
          const activeUserId = ls?.getItem('user_id_cache')?.replace(/^"|"$/g, '');
          frame.remove();

          if (rawToken) {
            const cleaned = rawToken.replace(/^"|"$/g, '').trim();
            if (isToken(cleaned)) return cleaned;
          }

          // Multi-account switcher fallback
          if (rawMultiTokens) {
            const parsed = JSON.parse(rawMultiTokens);
            if (parsed && typeof parsed === 'object') {
              if (activeUserId && isToken(parsed[activeUserId])) {
                return parsed[activeUserId].trim();
              }
              for (const val of Object.values(parsed)) {
                if (isToken(val)) return val.trim();
              }
            }
          }
        } catch {
          // Fallback to webpack scan
        }

        // 3. Webpack internal token store scan (safe string chunk ID)
        try {
          let found = '';
          window.webpackChunkdiscord_app?.push([
            [`represence_${Date.now()}`],
            {},
            (req) => {
              for (const mod of Object.values(req.c || {})) {
                const exp = mod?.exports?.default || mod?.exports;
                if (typeof exp?.getToken === 'function') {
                  const t = exp.getToken();
                  if (isToken(t)) {
                    found = t.trim();
                    break;
                  }
                }
              }
            },
          ]);
          if (isToken(found)) return found;
        } catch {
          // Ignore
        }

        return '';
      },
    });
    return results?.[0]?.result || '';
  } catch {
    return '';
  }
}

async function showConnectedToastOnDiscordTab(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        const existing = document.getElementById('represence-linked-toast');
        if (existing) existing.remove();
        const toast = document.createElement('div');
        toast.id = 'represence-linked-toast';
        toast.textContent = 'Represence: Account linked! Your encrypted token is saved locally.';
        Object.assign(toast.style, {
          position: 'fixed',
          top: '16px',
          right: '16px',
          zIndex: '2147483647',
          background: '#111214',
          color: '#FFFFFF',
          border: '1px solid #23A55A',
          borderRadius: '10px',
          padding: '12px 16px',
          fontSize: '13px',
          fontWeight: '600',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          boxShadow: '0 10px 28px rgba(0,0,0,0.35)',
        });
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 5000);
      },
    });
  } catch {
    // Ignore toast injection failure
  }
}

async function stopLoginWatcher() {
  if (loginPollTimer) {
    clearInterval(loginPollTimer);
    loginPollTimer = null;
  }
  await chrome.storage.local.remove(['pendingAutoLinkTabId']);
  await chrome.alarms.clear(AUTO_LINK_ALARM);
}

async function finalizeAutoLink(tabId, token) {
  await stopLoginWatcher();
  await saveEncryptedToken(token);
  await chrome.storage.local.set({ enabled: true });
  intentionalDisconnect = false;
  reconnectAttempts = 0;
  await connectGateway({ resume: false });
  if (tabId) {
    await showConnectedToastOnDiscordTab(tabId);
  }
}

async function pollPendingAutoLinkTab() {
  const { pendingAutoLinkTabId } = await chrome.storage.local.get(['pendingAutoLinkTabId']);
  if (!pendingAutoLinkTabId) return false;
  try {
    const tab = await chrome.tabs.get(pendingAutoLinkTabId);
    if (!tab) {
      await stopLoginWatcher();
      return false;
    }
    await installTokenGrabberHooks(pendingAutoLinkTabId);
    const token = await extractTokenFromTab(pendingAutoLinkTabId);
    if (token) {
      await finalizeAutoLink(pendingAutoLinkTabId, token);
      return true;
    }
    return false;
  } catch {
    await stopLoginWatcher();
    return false;
  }
}

function startLoginWatcher(tabId) {
  if (loginPollTimer) {
    clearInterval(loginPollTimer);
    loginPollTimer = null;
  }
  chrome.storage.local.set({ pendingAutoLinkTabId: tabId });
  chrome.alarms.create(AUTO_LINK_ALARM, { periodInMinutes: 0.5 });

  let attempts = 0;
  loginPollTimer = setInterval(async () => {
    attempts += 1;
    if (attempts > 200) {
      await stopLoginWatcher();
      return;
    }
    const done = await pollPendingAutoLinkTab();
    if (done) {
      clearInterval(loginPollTimer);
      loginPollTimer = null;
    }
  }, 1500);
}

async function autoLinkDiscordFromTab() {
  const existingTabs = await chrome.tabs.query({ url: 'https://discord.com/*' });

  // Prefer already-open Discord app/channels tabs first
  const sortedTabs = [...existingTabs].sort((a, b) => {
    const aApp = /discord\.com\/(channels|app)/.test(a.url || '') ? 0 : 1;
    const bApp = /discord\.com\/(channels|app)/.test(b.url || '') ? 0 : 1;
    return aApp - bApp;
  });

  for (const tab of sortedTabs) {
    if (!tab.id) continue;
    await installTokenGrabberHooks(tab.id);
    const token = await extractTokenFromTab(tab.id);
    if (token) {
      await chrome.tabs.update(tab.id, { active: true });
      await finalizeAutoLink(tab.id, token);
      return { ok: true, linked: true };
    }
  }

  // Otherwise open or focus https://discord.com/app so user can sign in once
  let targetTab = sortedTabs[0];
  if (targetTab?.id) {
    const onAppOrLogin = /discord\.com\/(channels|app|login)/.test(targetTab.url || '');
    await chrome.tabs.update(targetTab.id, {
      active: true,
      ...(onAppOrLogin ? {} : { url: 'https://discord.com/app' }),
    });
  } else {
    targetTab = await chrome.tabs.create({ url: 'https://discord.com/app', active: true });
  }

  if (targetTab?.id) {
    setStatus({
      state: 'connecting',
      message: 'Waiting for Discord login...',
    });
    await installTokenGrabberHooks(targetTab.id);
    startLoginWatcher(targetTab.id);
  }

  return {
    ok: true,
    linked: false,
    pendingLogin: true,
    message: 'Brought you to Discord — sign in and Represence will grab your token automatically.',
  };
}

// ---------------------------------------------------------------------------
// Direct Public GitHub Updater & Silent Background Auto-Update
// ---------------------------------------------------------------------------

function isNewerVersion(latest, current) {
  const toParts = (v) => String(v || '0').split('.').map((n) => parseInt(n, 10) || 0);
  const lat = toParts(latest);
  const cur = toParts(current);
  for (let i = 0; i < Math.max(cur.length, lat.length); i++) {
    const a = cur[i] || 0;
    const b = lat[i] || 0;
    if (b > a) return true;
    if (b < a) return false;
  }
  return false;
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function decodeBase64Utf8(b64) {
  const bin = atob(String(b64 || '').replace(/\s+/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

async function fetchPublicManifest() {
  const prefixes = GITHUB_SUBPATH ? [GITHUB_SUBPATH, ''] : [''];
  let lastStatus = 0;

  // 1. Prefer raw.githubusercontent.com (no 60/hr REST API rate limit)
  for (const prefix of prefixes) {
    const rel = prefix ? `${prefix}/manifest.json` : 'manifest.json';
    const rawUrl = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${GITHUB_BRANCH}/${rel}?t=${Date.now()}`;
    try {
      const r = await fetch(rawUrl, { cache: 'no-store' });
      lastStatus = r.status;
      if (r.ok) {
        const manifest = await r.json();
        if (manifest?.version) {
          return { ok: true, prefix, manifest };
        }
      }
    } catch {
      // Try next prefix or API fallback
    }
  }

  // 2. GitHub Contents API fallback (in case raw CDN hasn't updated after visibility change)
  const ghHeaders = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  for (const prefix of prefixes) {
    const rel = prefix ? `${prefix}/manifest.json` : 'manifest.json';
    const encoded = rel.split('/').map(encodeURIComponent).join('/');
    const apiUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${encoded}?ref=${GITHUB_BRANCH}`;
    try {
      const r = await fetch(apiUrl, { headers: ghHeaders, cache: 'no-store' });
      lastStatus = r.status;
      if (r.ok) {
        const json = await r.json();
        const manifest = JSON.parse(decodeBase64Utf8(json?.content || ''));
        if (manifest?.version) {
          return { ok: true, prefix, manifest };
        }
      }
    } catch {
      // Continue
    }
  }

  return { ok: false, status: lastStatus };
}

async function checkGitHubForUpdate() {
  const currentVersion = chrome.runtime.getManifest().version;
  try {
    const hit = await fetchPublicManifest();
    if (!hit.ok) {
      let error = `GitHub returned HTTP ${hit.status || 'error'}.`;
      if (hit.status === 404) {
        error = `Could not find manifest.json on public GitHub (${GITHUB_OWNER}/${GITHUB_REPO}, branch ${GITHUB_BRANCH}).`;
      } else if (hit.status === 403) {
        error = 'GitHub rate limit reached. Try again in a minute.';
      }
      return { ok: false, currentVersion, error };
    }

    const latestVersion = String(hit.manifest.version || currentVersion);
    return {
      ok: true,
      currentVersion,
      latestVersion,
      updateAvailable: isNewerVersion(latestVersion, currentVersion),
      prefix: hit.prefix,
      source: 'github',
    };
  } catch (err) {
    return {
      ok: false,
      currentVersion,
      error: err instanceof Error ? err.message : 'Network error reaching GitHub.',
    };
  }
}

async function fetchGitHubUpdateBundle() {
  const check = await checkGitHubForUpdate();
  if (!check.ok) return check;

  const ghHeaders = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  try {
    const treeUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/trees/${encodeURIComponent(GITHUB_BRANCH)}?recursive=1`;
    const treeRes = await fetch(treeUrl, { headers: ghHeaders, cache: 'no-store' });
    if (!treeRes.ok) {
      throw new Error(`GitHub tree request returned HTTP ${treeRes.status}`);
    }
    const treeJson = await treeRes.json();
    const allNodes = Array.isArray(treeJson?.tree) ? treeJson.tree : [];
    const prefixSlash = check.prefix ? `${check.prefix}/` : '';

    const targetBlobs = allNodes.filter((node) => {
      if (node.type !== 'blob' || !node.path) return false;
      if (prefixSlash && !node.path.startsWith(prefixSlash)) return false;
      const rel = prefixSlash ? node.path.slice(prefixSlash.length) : node.path;
      return Boolean(rel) && !rel.startsWith('.');
    });

    const files = [];
    for (const node of targetBlobs) {
      const relPath = prefixSlash ? node.path.slice(prefixSlash.length) : node.path;
      const rawUrl = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${GITHUB_BRANCH}/${node.path}?t=${Date.now()}`;
      let base64 = '';
      try {
        const rawRes = await fetch(rawUrl, { cache: 'no-store' });
        if (rawRes.ok) {
          const buf = await rawRes.arrayBuffer();
          base64 = arrayBufferToBase64(buf);
        }
      } catch {
        // Fallback to Git Blobs API
      }

      if (!base64 && node.sha) {
        const blobUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/blobs/${encodeURIComponent(node.sha)}`;
        const blobRes = await fetch(blobUrl, { headers: ghHeaders, cache: 'no-store' });
        if (!blobRes.ok) {
          throw new Error(`GitHub blob error ${blobRes.status}`);
        }
        const blobJson = await blobRes.json();
        base64 = String(blobJson?.content || '').replace(/\s+/g, '');
      }

      if (base64) {
        files.push({ path: relPath, base64 });
      }
    }

    if (files.length === 0) {
      return {
        ok: false,
        currentVersion: check.currentVersion,
        error: 'No extension files found in the GitHub repository.',
      };
    }

    return {
      ok: true,
      currentVersion: check.currentVersion,
      version: check.latestVersion,
      source: 'github',
      files,
    };
  } catch (err) {
    return {
      ok: false,
      currentVersion: check.currentVersion,
      error: err instanceof Error ? err.message : 'Failed downloading extension files from GitHub.',
    };
  }
}

async function attemptSilentAutoUpdate({ forceEvenIfSame = false } = {}) {
  const check = await checkGitHubForUpdate();
  if (!check.ok) {
    return { ok: false, updated: false, error: check.error };
  }
  if (!check.updateAvailable && !forceEvenIfSame) {
    return { ok: true, updated: false, version: check.currentVersion };
  }

  const bundle = await fetchGitHubUpdateBundle();
  if (!bundle.ok || !Array.isArray(bundle.files) || bundle.files.length === 0) {
    return { ok: false, updated: false, error: bundle.error || 'Download failed' };
  }

  try {
    const writeRes = await sendToOffscreen({
      type: 'OFFSCREEN_SILENT_WRITE_FILES',
      files: bundle.files,
    });
    if (writeRes?.ok) {
      setTimeout(() => {
        chrome.runtime.reload();
      }, 250);
      return { ok: true, updated: true, version: bundle.version };
    }
    return {
      ok: false,
      updated: false,
      reason: writeRes?.reason || 'needs_permission',
      version: bundle.version,
    };
  } catch {
    return { ok: false, updated: false, reason: 'offscreen_error', version: bundle.version };
  }
}
