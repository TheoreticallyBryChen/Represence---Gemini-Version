// Represence — Manifest V3 Background Service Worker
// Direct Discord Gateway v10 WebSocket client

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

const KEYSTORE_DB = 'represence-keystore';
const KEYSTORE_STORE = 'keys';
const KEYSTORE_KEY_ID = 'token-aes-gcm-v1';
const LEGACY_KEYSTORE_KEY_ID = 'master-aes-gcm-key';

const ALLOWED_PLATFORMS = new Set([
  '',
  'youtube',
  'ps5',
  'ps4',
  'xbox',
  'desktop',
  'ios',
  'android',
  'samsung',
  'embedded',
]);
const ALLOWED_PAUSED_TS_MODES = new Set(['hide', 'line2', 'discord']);
const ALLOWED_THEMES = new Set(['system', 'light', 'dark']);

const DEFAULT_READABLE_BLOCKLIST = [
  'chrome://extensions*',
  'chrome-extension://*',
  'https://chromewebstore.google.com/*',
  'https://chrome.google.com/webstore/*',
];

const DEFAULT_READABLE_ALLOWLIST = [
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
];

const LEGACY_TO_READABLE_MAP = {
  'reanime.*': 'https://reanime.cz*',
  'hianime.*': 'https://hianime.*',
  'hianimez.*': 'https://hianimez.*',
  'aniwatch.*': 'https://aniwatch.*',
  'zoro.*': 'https://zoro.*',
  'kaido.*': 'https://kaido.*',
  'crunchyroll.com': 'https://crunchyroll.com/*',
  'netflix.com': 'https://netflix.com/*',
  'animekai.*': 'https://animekai.*',
  'anikai.*': 'https://anikai.*',
  'miruro.*': 'https://miruro.*',
  '9anime.*': 'https://9anime.*',
  'aniwave.*': 'https://aniwave.*',
  'gogoanime.*': 'https://gogoanime.*',
  'animepahe.*': 'https://animepahe.*',
  'kickassanime.*': 'https://kickassanime.*',
  'allanime.*': 'https://allanime.*',
  'bilibili.*': 'https://bilibili.*',
  'youtube.com': 'https://youtube.com/*',
};

const DEFAULT_CUSTOM_PRESENCE = {
  type: 3, // 0=Playing, 1=Streaming, 2=Listening, 3=Watching, 5=Competing
  streamUrl: '',
  name: 'Represence',
  platform: '',
  details: 'Watching Media in Browser',
  detailsUrl: '',
  state: 'Episode 1',
  largeImageUrl: '',
  largeImageText: 'Represence',
  largeImageLinkUrl: '',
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
  manuallyDisconnected: false,
  showProgressBar: true,
  clearOnPause: false,
  pausedTimestampMode: 'hide', // 'hide' | 'line2' | 'discord'
  autoFetchCover: true,
  showBrowsingStatus: false,
  theme: 'system', // 'system' | 'light' | 'dark'
  mode: 'auto', // 'auto' | 'custom'
  autoActivityName: '',
  autoActivityPlatform: '',
  autoNameMigrated: true,
  customPresence: DEFAULT_CUSTOM_PRESENCE,
  presets: [
    {
      id: 'preset-chilling-watch',
      label: 'Chilling / Watching',
      data: {
        ...DEFAULT_CUSTOM_PRESENCE,
        type: 3,
        name: 'Watching',
        platform: '',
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
        platform: '',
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
        platform: '',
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
    patternFormatVersion: 3,
    domainMode: 'allowlist', // 'all' | 'allowlist' | 'blocklist'
    allowlistDomains: [...DEFAULT_READABLE_ALLOWLIST],
    blocklistDomains: [...DEFAULT_READABLE_BLOCKLIST],
    excludeHomeTabs: false,
    excludeHomeDomains: [],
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

// Runtime Gateway State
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
  activeMedia: null,
};

// Per-tab merged media state
const tabMediaMap = new Map();
let activeTrackedTabId = null;
let lastPresenceSignature = '';
let presenceThrottleTimer = null;

const memoryAssetCache = new Map();
const memoryCoverCache = new Map();

// ---------------------------------------------------------------------------
// AES-GCM Encrypted Token Storage (Web Crypto + IndexedDB Non-Extractable Key)
// ---------------------------------------------------------------------------

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToUint8Array(b64) {
  const bin = atob(String(b64 || '').replace(/\s+/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function decodeBase64Utf8(b64) {
  return new TextDecoder().decode(base64ToUint8Array(b64));
}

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

const cachedCryptoKeys = new Map();

async function getEncryptionKeyById(keyId, createIfMissing = true) {
  if (cachedCryptoKeys.has(keyId)) return cachedCryptoKeys.get(keyId);
  const db = await openKeystoreDb();
  const existing = await new Promise((resolve) => {
    const tx = db.transaction(KEYSTORE_STORE, 'readonly');
    const req = tx.objectStore(KEYSTORE_STORE).get(keyId);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => resolve(null);
  });
  if (existing) {
    cachedCryptoKeys.set(keyId, existing);
    return existing;
  }
  if (!createIfMissing) return null;

  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );

  await new Promise((resolve, reject) => {
    const tx = db.transaction(KEYSTORE_STORE, 'readwrite');
    tx.objectStore(KEYSTORE_STORE).put(key, keyId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  cachedCryptoKeys.set(keyId, key);
  return key;
}

async function getOrCreateEncryptionKey() {
  return getEncryptionKeyById(KEYSTORE_KEY_ID, true);
}

async function encryptSecretWithKeyId(plaintext, keyId = KEYSTORE_KEY_ID) {
  const key = await getEncryptionKeyById(keyId, true);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const cipherBuffer = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
  return {
    v: 1,
    iv: arrayBufferToBase64(iv.buffer),
    data: arrayBufferToBase64(cipherBuffer),
  };
}

async function decryptSecretWithKeyId(payload, keyId) {
  if (!payload || typeof payload !== 'object' || !payload.iv || !payload.data) return '';
  try {
    const key = await getEncryptionKeyById(keyId, false);
    if (!key) return '';
    const iv = base64ToUint8Array(payload.iv);
    const data = base64ToUint8Array(payload.data);
    const plainBuffer = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
    return new TextDecoder().decode(plainBuffer).replace(/^"|"$/g, '').trim();
  } catch {
    return '';
  }
}

async function decryptSecret(payload) {
  const primary = await decryptSecretWithKeyId(payload, KEYSTORE_KEY_ID);
  if (primary) return primary;
  return decryptSecretWithKeyId(payload, LEGACY_KEYSTORE_KEY_ID);
}

async function saveEncryptedToken(rawToken) {
  const cleaned = String(rawToken || '').replace(/^"|"$/g, '').trim();
  if (!cleaned) {
    await chrome.storage.local.remove([
      'encryptedToken',
      'encryptedTokenV1',
      'encryptedTokenLegacy',
      'token',
    ]);
    await chrome.storage.local.set({ hasToken: false });
    return '';
  }
  const [encryptedToken, encryptedTokenLegacy] = await Promise.all([
    encryptSecretWithKeyId(cleaned, KEYSTORE_KEY_ID),
    encryptSecretWithKeyId(cleaned, LEGACY_KEYSTORE_KEY_ID),
  ]);
  await chrome.storage.local.remove(['token']);
  await chrome.storage.local.set({
    encryptedToken,
    encryptedTokenV1: encryptedToken,
    encryptedTokenLegacy,
    hasToken: true,
  });
  return cleaned;
}

async function getDecryptedToken(storedObj) {
  if (storedObj?.encryptedToken) {
    const primaryDecrypted = await decryptSecretWithKeyId(storedObj.encryptedToken, KEYSTORE_KEY_ID);
    if (primaryDecrypted) {
      if (!storedObj.encryptedTokenLegacy || !storedObj.encryptedTokenV1) {
        const legacyEnv =
          storedObj.encryptedTokenLegacy ||
          (await encryptSecretWithKeyId(primaryDecrypted, LEGACY_KEYSTORE_KEY_ID).catch(() => null));
        if (legacyEnv) {
          chrome.storage.local
            .set({
              encryptedTokenV1: storedObj.encryptedToken,
              encryptedTokenLegacy: legacyEnv,
              hasToken: true,
            })
            .catch(() => {});
        }
      }
      return primaryDecrypted;
    }

    const legacyKeyDecrypted = await decryptSecretWithKeyId(
      storedObj.encryptedToken,
      LEGACY_KEYSTORE_KEY_ID
    );
    if (legacyKeyDecrypted) {
      await saveEncryptedToken(legacyKeyDecrypted).catch(() => {});
      return legacyKeyDecrypted;
    }
  }

  if (storedObj?.encryptedTokenV1) {
    const v1Decrypted = await decryptSecret(storedObj.encryptedTokenV1);
    if (v1Decrypted) {
      await saveEncryptedToken(v1Decrypted).catch(() => {});
      return v1Decrypted;
    }
  }

  if (storedObj?.encryptedTokenLegacy) {
    const backupDecrypted = await decryptSecret(storedObj.encryptedTokenLegacy);
    if (backupDecrypted) {
      await saveEncryptedToken(backupDecrypted).catch(() => {});
      return backupDecrypted;
    }
  }

  const legacyToken =
    typeof storedObj?.token === 'string' ? storedObj.token.replace(/^"|"$/g, '').trim() : '';
  if (legacyToken) {
    // Transparent migration from plaintext to AES-GCM
    await saveEncryptedToken(legacyToken).catch(() => {});
    return legacyToken;
  }
  return '';
}

async function prepareTokenStorageForVersion(targetVersion = '') {
  const stored = await chrome.storage.local.get([
    'token',
    'encryptedToken',
    'encryptedTokenV1',
    'encryptedTokenLegacy',
    'hasToken',
  ]);
  const resolvedToken = await getDecryptedToken(stored);
  if (!resolvedToken) {
    return { ok: true, preserved: false };
  }

  const cleanVer = String(targetVersion || '').replace(/^v/i, '').trim();
  const [v1Envelope, legacyEnvelope] = await Promise.all([
    encryptSecretWithKeyId(resolvedToken, KEYSTORE_KEY_ID),
    encryptSecretWithKeyId(resolvedToken, LEGACY_KEYSTORE_KEY_ID),
  ]);

  // Older builds (< 1.0.7) predate IndexedDB AES-GCM and read `stored.token` directly.
  if (cleanVer && isNewerVersion('1.0.7', cleanVer)) {
    await chrome.storage.local.set({
      encryptedToken: legacyEnvelope,
      encryptedTokenV1: v1Envelope,
      encryptedTokenLegacy: legacyEnvelope,
      token: resolvedToken,
      hasToken: true,
    });
    return { ok: true, preserved: true, mode: 'legacy-plain' };
  }

  // v1.0.7 uses MASTER_KEY_ID ('master-aes-gcm-key') in IndexedDB `represence-keystore`.
  if (cleanVer && (cleanVer === '1.0.7' || cleanVer.startsWith('1.0.7.'))) {
    await chrome.storage.local.remove(['token']);
    await chrome.storage.local.set({
      encryptedToken: legacyEnvelope,
      encryptedTokenV1: v1Envelope,
      encryptedTokenLegacy: legacyEnvelope,
      hasToken: true,
    });
    return { ok: true, preserved: true, mode: 'legacy-aes-gcm' };
  }

  // v1.0.8+ uses KEYSTORE_KEY_ID ('token-aes-gcm-v1').
  await chrome.storage.local.remove(['token']);
  await chrome.storage.local.set({
    encryptedToken: v1Envelope,
    encryptedTokenV1: v1Envelope,
    encryptedTokenLegacy: legacyEnvelope,
    hasToken: true,
  });
  return { ok: true, preserved: true, mode: 'v1-aes-gcm' };
}

function normalizeReadablePattern(raw) {
  const input = String(raw || '').trim();
  if (!input) return '';
  const mapped = LEGACY_TO_READABLE_MAP[input.toLowerCase()];
  if (mapped) return mapped;

  let cleaned = input.toLowerCase().replace(/\s+/g, '');
  if (/^(?:chrome|chrome-extension|edge|brave):\/\//i.test(cleaned)) {
    return cleaned;
  }
  const hasScheme = /^https?:\/\//i.test(cleaned);
  if (!hasScheme) {
    cleaned = cleaned.replace(/^www\./, '');
    if (!cleaned.includes('/') && !cleaned.endsWith('*')) {
      cleaned = `${cleaned}/*`;
    }
    return `https://${cleaned}`;
  }
  try {
    const u = new URL(cleaned.replace(/\*+$/g, ''));
    const host = u.hostname.replace(/^www\./, '');
    const rest = cleaned.slice(cleaned.indexOf(u.hostname) + u.hostname.length);
    if (!rest || rest === '/') {
      return `${u.protocol}//${host}/*`;
    }
    return `${u.protocol}//${host}${rest}`;
  } catch {
    return cleaned.replace(/^https?:\/\/www\./i, 'https://');
  }
}

// ---------------------------------------------------------------------------
// Storage & Settings Helpers
// ---------------------------------------------------------------------------

function toPublicSettings(settings) {
  const {
    token,
    encryptedToken,
    encryptedTokenV1,
    encryptedTokenLegacy,
    ...safe
  } = settings;
  return {
    ...safe,
    hasToken: Boolean(token || settings.hasToken),
  };
}

async function getSettings() {
  const keys = [
    ...Object.keys(DEFAULT_SETTINGS),
    'token',
    'encryptedToken',
    'encryptedTokenV1',
    'encryptedTokenLegacy',
    'hasToken',
  ];
  const stored = await chrome.storage.local.get(keys);
  chrome.storage.local.remove(['githubToken', 'updaterUrl']).catch(() => {});

  const resolvedToken = await getDecryptedToken(stored);
  const rawAppId = typeof stored.applicationId === 'string' ? stored.applicationId.trim() : '';
  const isLegacyThirdPartyAppId =
    rawAppId === '1196088332978008164' || rawAppId === '503557087041683458';
  const migratedAppId = isLegacyThirdPartyAppId ? DEFAULT_APP_ID : rawAppId;
  if (isLegacyThirdPartyAppId) {
    chrome.storage.local.set({ applicationId: DEFAULT_APP_ID }).catch(() => {});
  }

  const storedScraper = stored.scraper || {};
  const needsSeed = !storedScraper.seeded;
  const currentVersion = Number(storedScraper.patternFormatVersion || 0);
  const needsPatternUpgrade = currentVersion < 2;
  const needsDefaultBlocklistUpgrade = currentVersion < 3;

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
      allowlistDomains = [...DEFAULT_READABLE_ALLOWLIST];
      blocklistDomains = [...DEFAULT_READABLE_BLOCKLIST, ...legacyDomains.map(normalizeReadablePattern)];
    } else {
      allowlistDomains =
        legacyDomains.length > 0
          ? Array.from(new Set([...DEFAULT_READABLE_ALLOWLIST, ...legacyDomains.map(normalizeReadablePattern)]))
          : [...DEFAULT_READABLE_ALLOWLIST];
      blocklistDomains = [...DEFAULT_READABLE_BLOCKLIST];
      if (!storedScraper.domainMode || storedScraper.domainMode === 'all') {
        domainMode = 'allowlist';
      }
    }
  } else if (needsPatternUpgrade) {
    allowlistDomains = (allowlistDomains || DEFAULT_READABLE_ALLOWLIST).map(normalizeReadablePattern);
    blocklistDomains = [...DEFAULT_READABLE_BLOCKLIST, ...(blocklistDomains || []).map(normalizeReadablePattern)];
  } else if (needsDefaultBlocklistUpgrade) {
    blocklistDomains = [...DEFAULT_READABLE_BLOCKLIST, ...(blocklistDomains || []).map(normalizeReadablePattern)];
  }

  const excludeHomeDomains = Array.isArray(storedScraper.excludeHomeDomains)
    ? storedScraper.excludeHomeDomains.map(normalizeReadablePattern).filter(Boolean)
    : [];

  const normalizedScraper = {
    ...DEFAULT_SETTINGS.scraper,
    ...storedScraper,
    seeded: true,
    patternFormatVersion: 3,
    domainMode,
    excludeHomeTabs: Boolean(storedScraper.excludeHomeTabs),
    excludeHomeDomains: Array.from(new Set(excludeHomeDomains)),
    allowlistDomains: Array.from(new Set((allowlistDomains || [...DEFAULT_READABLE_ALLOWLIST]).filter(Boolean))),
    blocklistDomains: Array.from(new Set((blocklistDomains || [...DEFAULT_READABLE_BLOCKLIST]).filter(Boolean))),
    globalSelectors: {
      ...DEFAULT_SETTINGS.scraper.globalSelectors,
      ...(storedScraper.globalSelectors || {}),
    },
    siteRules: Array.isArray(storedScraper.siteRules) ? storedScraper.siteRules : [],
    domains: Array.isArray(storedScraper.domains) ? storedScraper.domains : [],
  };

  if (needsSeed || needsPatternUpgrade || needsDefaultBlocklistUpgrade) {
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

  const pausedTimestampMode = ALLOWED_PAUSED_TS_MODES.has(stored.pausedTimestampMode)
    ? stored.pausedTimestampMode
    : 'hide';

  const theme = ALLOWED_THEMES.has(stored.theme) ? stored.theme : 'system';
  const autoActivityPlatform = ALLOWED_PLATFORMS.has(stored.autoActivityPlatform)
    ? stored.autoActivityPlatform
    : '';

  const rawCustom = {
    ...DEFAULT_CUSTOM_PRESENCE,
    ...(stored.customPresence || {}),
  };
  if (!ALLOWED_PLATFORMS.has(rawCustom.platform)) {
    rawCustom.platform = '';
  }

  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    token: resolvedToken,
    hasToken: Boolean(resolvedToken),
    autoNameMigrated: true,
    autoActivityName: resolvedAutoActivityName,
    autoActivityPlatform,
    pausedTimestampMode,
    theme,
    manuallyDisconnected: Boolean(stored.manuallyDisconnected),
    applicationId: migratedAppId,
    customPresence: rawCustom,
    presets: Array.isArray(stored.presets) ? stored.presets : DEFAULT_SETTINGS.presets,
    scraper: normalizedScraper,
  };
}

async function saveInitialDefaults() {
  const checkKeys = [
    ...Object.keys(DEFAULT_SETTINGS),
    'initialized',
    'hasToken',
    'token',
    'encryptedToken',
    'encryptedTokenV1',
    'encryptedTokenLegacy',
  ];
  const existing = await chrome.storage.local.get(checkKeys);
  const patch = {};
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
    if (!(k in existing)) {
      patch[k] = v;
    }
  }
  if (!('hasToken' in existing)) {
    patch.hasToken = Boolean(
      existing.token ||
        existing.encryptedToken ||
        existing.encryptedTokenV1 ||
        existing.encryptedTokenLegacy
    );
  }
  if (!existing.initialized) {
    patch.initialized = true;
  }
  if (Object.keys(patch).length > 0) {
    await chrome.storage.local.set(patch);
  }
}

function broadcastStatus() {
  chrome.runtime
    .sendMessage({
      type: 'STATUS_BROADCAST',
      status: gatewayStatus,
    })
    .catch(() => {});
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

  if (trimmed.startsWith('mp:')) {
    return trimmed;
  }
  if (!/^https?:\/\//i.test(trimmed)) {
    return undefined;
  }

  const cacheKey = `${appId}:${trimmed}`;
  if (memoryAssetCache.has(cacheKey)) {
    return memoryAssetCache.get(cacheKey);
  }

  try {
    const { assetCache = {} } = await chrome.storage.local.get('assetCache');
    if (assetCache[cacheKey]) {
      memoryAssetCache.set(cacheKey, assetCache[cacheKey]);
      return assetCache[cacheKey];
    }
  } catch {
    // Ignore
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

    if (!response.ok) return undefined;

    const data = await response.json();
    if (Array.isArray(data) && data[0]?.external_asset_path) {
      const mpAsset = data[0].external_asset_path.startsWith('mp:')
        ? data[0].external_asset_path
        : `mp:${data[0].external_asset_path}`;

      memoryAssetCache.set(cacheKey, mpAsset);
      try {
        const { assetCache = {} } = await chrome.storage.local.get('assetCache');
        const keys = Object.keys(assetCache);
        if (keys.length > 60) delete assetCache[keys[0]];
        assetCache[cacheKey] = mpAsset;
        await chrome.storage.local.set({ assetCache });
      } catch {
        // Ignore
      }
      return mpAsset;
    }
  } catch {
    // Ignore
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

async function fetchMediaCoverFromAniList(rawTitle) {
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
    // Ignore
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
        // Ignore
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
    // Ignore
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
    .catch(() => {});
}

function sendHeartbeat() {
  if (wsReadyState !== WebSocket.OPEN) return;
  if (!heartbeatAcked) {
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
      receivedHello = true;
      wsReadyState = WebSocket.OPEN;
      const interval = d?.heartbeat_interval || 41250;
      startHeartbeatLoop(interval);
      const currentSettings = await getSettings();
      const activeToken = (currentSettings.token || '').trim();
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
      heartbeatAcked = true;
      setStatus({ lastHeartbeatAt: Date.now() });
      break;
    }

    case 1: {
      sendHeartbeat();
      break;
    }

    case 7: {
      closeOffscreenSocket(4000, 'Server requested reconnect');
      handleGatewayClose(4000);
      break;
    }

    case 9: {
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
        await scanOpenTabs();
        await syncPresence({ force: true });
      } else if (t === 'RESUMED') {
        reconnectAttempts = 0;
        setStatus({
          state: 'connected',
          message: 'Connected (Resumed)',
        });
        await scanOpenTabs();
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
  const token = (settings.token || '').trim();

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
      message: 'Rich Presence disabled',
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
    message: activeResumeFlag ? 'Resuming session...' : 'Connecting to Discord...',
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

async function buildAutoPresenceActivity(settings) {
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
  const platform = ALLOWED_PLATFORMS.has(settings.autoActivityPlatform)
    ? settings.autoActivityPlatform
    : '';

  // Non-playback browsing status (main/catalog pages)
  if (media.isBrowsing && !media.hasVideo) {
    if (!settings.showBrowsingStatus) {
      return null;
    }

    const browseActivity = {
      name: truncateText(activityName, 128),
      type: 0, // Non-watching browsing status
      details: 'Browsing catalog',
      state: truncateText(
        detectedSite ? `Looking for something to watch on ${detectedSite}` : 'Looking for something to watch',
        128
      ),
    };

    if (platform) {
      browseActivity.platform = platform;
    }

    if (userAppId) {
      browseActivity.application_id = userAppId;
      const safeUrl = sanitizePublicUrl(media.pageUrl);
      if (safeUrl) {
        browseActivity.buttons = ['Open Page'];
        browseActivity.metadata = { button_urls: [safeUrl] };
      }
    }

    return browseActivity;
  }

  if (!media.title) {
    return null;
  }

  if (settings.clearOnPause && media.isPaused) {
    return null;
  }

  const hasRawDuration = Number.isFinite(media.duration) && media.duration > 0;
  const hasDuration = settings.showProgressBar && hasRawDuration;
  const pausedMode = ALLOWED_PAUSED_TS_MODES.has(settings.pausedTimestampMode)
    ? settings.pausedTimestampMode
    : 'hide';

  let descPart = '';
  if (media.episode) {
    const epTitlePart = media.episodeTitle ? ` - ${media.episodeTitle}` : '';
    descPart = `Episode ${media.episode}${epTitlePart}`;
  } else if (media.episodeTitle) {
    descPart = media.episodeTitle;
  }

  let stateLine = '';
  if (media.isPaused) {
    if (pausedMode === 'line2') {
      let timePart = '';
      if (hasRawDuration) {
        timePart = `${formatPlaybackClock(media.currentTime)} - ${formatPlaybackClock(media.duration)}`;
      } else if (Number.isFinite(media.currentTime) && media.currentTime > 0) {
        timePart = formatPlaybackClock(media.currentTime);
      }
      const combined = [descPart, timePart].filter(Boolean).join(' · ');
      stateLine = truncateText(combined ? `${combined} (Paused)` : '(Paused)');
    } else {
      stateLine = truncateText(descPart ? `${descPart} (Paused)` : 'Paused');
    }
  } else if (descPart) {
    stateLine = truncateText(descPart);
  }

  const activity = {
    name: truncateText(activityName, 128),
    type: 3, // Watching
    details: truncateText(media.title, 128),
    ...(stateLine ? { state: stateLine } : {}),
  };

  if (platform) {
    activity.platform = platform;
  }

  // Handle timestamps based on active playback & pausedTimestampMode
  if (!media.isPaused) {
    const now = Date.now();
    if (hasDuration) {
      const currentMs = Math.max(0, (media.currentTime || 0) * 1000);
      const totalMs = Math.max(currentMs, media.duration * 1000);
      activity.timestamps = {
        start: Math.floor(now - currentMs),
        end: Math.floor(now + (totalMs - currentMs)),
      };
    } else if (Number.isFinite(media.currentTime) && media.currentTime > 0) {
      activity.timestamps = {
        start: Math.floor(now - media.currentTime * 1000),
      };
    } else {
      activity.timestamps = {
        start: Math.floor(media.startedAt || now),
      };
    }
  } else if (pausedMode === 'discord') {
    const now = Date.now();
    const pausedShiftMs = media.pausedAt ? Math.max(0, now - media.pausedAt) : 0;
    if (hasRawDuration) {
      const totalMs = media.duration * 1000;
      const currentMs = Math.min(totalMs, Math.max(0, (media.currentTime || 0) * 1000 + pausedShiftMs));
      activity.timestamps = {
        start: Math.floor(now - currentMs),
        end: Math.floor(now + (totalMs - currentMs)),
      };
    } else if (Number.isFinite(media.currentTime) && media.currentTime > 0) {
      activity.timestamps = {
        start: Math.floor(now - media.currentTime * 1000 - pausedShiftMs),
      };
    } else {
      activity.timestamps = {
        start: Math.floor(media.startedAt || now),
      };
    }
  } else if (pausedMode === 'hide') {
    const now = Date.now();
    activity.timestamps = {
      start: Math.floor(media.pausedAt || media.updatedAt || now),
    };
  }
  // When pausedMode is 'line2', omit activity.timestamps completely so only Line 2 shows the paused range.

  // External cover art resolution
  let coverUrl = media.coverUrl || '';
  if (settings.autoFetchCover !== false && isLowQualityOrGenericCover(coverUrl)) {
    const fetchedCover = await fetchMediaCoverFromAniList(media.title);
    if (fetchedCover) {
      coverUrl = fetchedCover;
      media.coverUrl = fetchedCover;
      tabMediaMap.set(activeTrackedTabId, media);
      setStatus({ activeMedia: media });
    }
  }

  let resolvedLarge = undefined;
  if (coverUrl && assetAppId) {
    resolvedLarge = await resolveExternalAsset(coverUrl, assetAppId, token);
    if (!resolvedLarge && settings.autoFetchCover !== false) {
      const fallbackCover = await fetchMediaCoverFromAniList(media.title);
      if (fallbackCover && fallbackCover !== coverUrl) {
        resolvedLarge = await resolveExternalAsset(fallbackCover, assetAppId, token);
        if (resolvedLarge) {
          coverUrl = fallbackCover;
          media.coverUrl = fallbackCover;
          tabMediaMap.set(activeTrackedTabId, media);
          setStatus({ activeMedia: media });
        }
      }
    }
  }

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

  if (custom.platform && ALLOWED_PLATFORMS.has(custom.platform)) {
    activity.platform = custom.platform;
  }

  if (type === 1) {
    const safeStreamUrl = sanitizePublicUrl(custom.streamUrl);
    if (safeStreamUrl) {
      activity.url = safeStreamUrl;
    }
  }

  if (custom.details?.trim()) {
    activity.details = truncateText(custom.details, 128);
    const safeDetailsUrl = sanitizePublicUrl(custom.detailsUrl);
    if (safeDetailsUrl) {
      activity.details_url = safeDetailsUrl;
    }
  }
  if (custom.state?.trim()) {
    activity.state = truncateText(custom.state, 128);
  }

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
    const safeLargeLinkUrl = sanitizePublicUrl(custom.largeImageLinkUrl);
    if (resolvedLarge) {
      assets.large_image = resolvedLarge;
      if (custom.largeImageText?.trim()) {
        assets.large_text = truncateText(custom.largeImageText, 128);
      }
      if (safeLargeLinkUrl) {
        assets.large_url = safeLargeLinkUrl;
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
    activity = await buildAutoPresenceActivity(settings);
  }

  const activities = activity ? [activity] : [];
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
          platform: activity.platform || '',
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
// Chrome Lifecycle, Domain Pattern Matching & Message Listeners
// ---------------------------------------------------------------------------

function extractHostPattern(rawPattern) {
  return String(rawPattern || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//i, '')
    .replace(/\/\*?.*$/, '')
    .replace(/\*$/, (match, offset, str) => {
      // Preserve subdomain/TLD wildcard like hianime.* or reanime.cz*, strip only path/url trailing star
      return str.includes('.') && str[offset - 1] !== '.' ? '' : match;
    })
    .replace(/^www\./, '');
}

function matchesDomainPattern(rawUrlOrHost, rawPattern) {
  const rawInput = String(rawUrlOrHost || '').trim().toLowerCase();
  const rawPat = String(rawPattern || '').trim().toLowerCase();
  if (!rawInput || !rawPat) return false;

  // Handle internal browser / extension scheme rules (chrome://extensions*, chrome-extension://*)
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

  // Handle patterns like reanime.cz* where * follows TLD instead of a dot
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
    if (pathPrefix && !pathname.startsWith(pathPrefix)) {
      return false;
    }
  }

  return true;
}

function isHomePageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const u = new URL(rawUrl);
    const p = u.pathname.toLowerCase();
    const isRootOrHome = /^\/(?:|home|index(?:\.[a-z0-9]+)?|browse)\/?$/i.test(p);
    if (!isRootOrHome) return false;
    if (
      u.searchParams.has('v') ||
      u.searchParams.has('ep') ||
      u.searchParams.has('episode') ||
      u.searchParams.has('list') ||
      u.searchParams.has('watch')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function isTabUrlAllowed(rawUrl, scraper) {
  if (!rawUrl || typeof rawUrl !== 'string') return true;
  if (!/^https?:\/\//i.test(rawUrl)) return false;

  const mode = scraper?.domainMode || 'allowlist';
  const allowList = (scraper?.allowlistDomains || scraper?.domains || []).filter(Boolean);
  const blockList = (scraper?.blocklistDomains || []).filter(Boolean);
  const excludeHomeDomains = (scraper?.excludeHomeDomains || []).filter(Boolean);

  if (blockList.some((p) => matchesDomainPattern(rawUrl, p))) {
    return false;
  }

  if (isHomePageUrl(rawUrl)) {
    if (scraper?.excludeHomeTabs) {
      return false;
    }
    if (excludeHomeDomains.some((p) => matchesDomainPattern(rawUrl, p))) {
      return false;
    }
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
    // Ignore
  }
}

function resetRuntimeMediaState() {
  tabMediaMap.clear();
  activeTrackedTabId = null;
  lastPresenceSignature = '';
  setStatus({ activeMedia: null });
}

chrome.runtime.onInstalled.addListener(async () => {
  await saveInitialDefaults();
  resetRuntimeMediaState();
  const settings = await getSettings();
  await scanOpenTabs();
  chrome.alarms.create(UPDATE_CHECK_ALARM, { periodInMinutes: 60 });
  if (settings.enabled && settings.autoConnect && !settings.manuallyDisconnected && settings.token) {
    connectGateway();
  }
});

chrome.runtime.onStartup.addListener(async () => {
  await saveInitialDefaults();
  resetRuntimeMediaState();
  const settings = await getSettings();
  await scanOpenTabs();
  chrome.alarms.create(UPDATE_CHECK_ALARM, { periodInMinutes: 60 });
  if (settings.enabled && settings.autoConnect && !settings.manuallyDisconnected && settings.token) {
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
  if (!settings.enabled || !settings.token || settings.manuallyDisconnected || intentionalDisconnect) {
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
      if ((media?.title || media?.isBrowsing) && isTabUrlAllowed(media.pageUrl || tab?.url, settings.scraper)) {
        activeTrackedTabId = tabId;
        setStatus({ activeMedia: media });
        schedulePresenceSync(true);
      }
    }
    if (tab?.url) {
      await scanTabMedia(tabId, tab.url);
    }
  } catch {
    // Ignore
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
        activeMedia: activeTrackedTabId ? tabMediaMap.get(activeTrackedTabId) : null,
      });
      schedulePresenceSync(true);
    }
  }
});

function isTrustedExtensionSender(sender) {
  if (!sender || sender.id !== chrome.runtime.id) return false;
  const extOrigin = `chrome-extension://${chrome.runtime.id}`;
  if (typeof sender.origin === 'string' && sender.origin === extOrigin) {
    return true;
  }
  if (typeof sender.url === 'string' && sender.url.startsWith(`${extOrigin}/`)) {
    return true;
  }
  return !sender.tab;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.target === 'offscreen') {
    return false;
  }

  if (message?.type === 'OFFSCREEN_READY') {
    if (!isTrustedExtensionSender(sender)) return false;
    if (offscreenReadyResolver) {
      offscreenReadyResolver();
      offscreenReadyResolver = null;
    }
    sendResponse({ ok: true });
    return false;
  }

  (async () => {
    const type = message?.type;

    // Content script reports are restricted to tab senders
    if (type === 'ANIME_MEDIA_UPDATE') {
      const tabId = sender?.tab?.id;
      if (!tabId) {
        sendResponse({ ok: false });
        return;
      }

      const settings = await getSettings();
      const existing = tabMediaMap.get(tabId) || {};
      const incoming = message.payload || {};
      const isTopFrame = sender.frameId === 0;
      const frameId = sender.frameId ?? 0;
      const pageUrl = isTopFrame && incoming.pageUrl ? incoming.pageUrl : existing.pageUrl || sender.tab.url || '';

      if (!isTabUrlAllowed(pageUrl, settings.scraper)) {
        tabMediaMap.delete(tabId);
        if (activeTrackedTabId === tabId) {
          activeTrackedTabId = null;
          setStatus({ activeMedia: null });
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
        episode: isTopFrame && incoming.episode !== undefined ? incoming.episode : existing.episode || incoming.episode || '',
        episodeTitle: isTopFrame
          ? incoming.episodeTitle ?? existing.episodeTitle ?? ''
          : existing.episodeTitle || '',
        coverUrl: isTopFrame && incoming.coverUrl ? incoming.coverUrl : existing.coverUrl || incoming.coverUrl || '',
        startedAt: existing.startedAt || now,
        updatedAt: now,
      };

      if (isTopFrame) {
        merged.isBrowsing = Boolean(incoming.isBrowsing && !incoming.hasVideo);
        if (incoming.isBrowsing && !incoming.hasVideo) {
          // Top frame transitioned to catalog/browsing view without playback
          merged.hasVideo = false;
          merged.isPaused = false;
          merged.pausedAt = null;
          merged.currentTime = 0;
          merged.duration = 0;
          merged.videoFrameId = null;
        }
      }

      if (incoming.hasVideo) {
        const sameVideoFrame = existing.videoFrameId === undefined || existing.videoFrameId === null || existing.videoFrameId === frameId;
        const activeVideoFrameStale = existing.videoUpdatedAt && now - existing.videoUpdatedAt > 5000;
        const incomingIsActive = !incoming.isPaused || (incoming.currentTime || 0) > 0 || (incoming.duration || 0) > 0;

        if (sameVideoFrame || activeVideoFrameStale || incomingIsActive) {
          const prevPaused = Boolean(existing.isPaused);
          const nextPaused = Boolean(incoming.isPaused);
          merged.hasVideo = true;
          merged.isBrowsing = false;
          merged.videoFrameId = frameId;
          merged.currentTime = incoming.currentTime ?? 0;
          merged.duration = incoming.duration ?? 0;
          merged.isPaused = nextPaused;
          merged.pausedAt = nextPaused
            ? (!prevPaused || !existing.pausedAt ? now : existing.pausedAt)
            : null;
          merged.videoUpdatedAt = now;

          if (
            !existing.hasVideo ||
            (prevPaused && !nextPaused) ||
            Boolean(incoming.seeked)
          ) {
            merged.startedAt = Math.floor(now - (merged.currentTime || 0) * 1000);
          }
        }
      }

      tabMediaMap.set(tabId, merged);

      const hasDisplayable = Boolean(merged.title || (merged.isBrowsing && settings.showBrowsingStatus));
      const shouldPromote =
        hasDisplayable &&
        (sender.tab?.active || (merged.hasVideo && !merged.isPaused) || activeTrackedTabId === null || activeTrackedTabId === tabId);

      if (shouldPromote) {
        activeTrackedTabId = tabId;
      }

      if (activeTrackedTabId === tabId && hasDisplayable) {
        setStatus({ activeMedia: merged });
        const stateChanged =
          existing.isPaused !== merged.isPaused ||
          existing.hasVideo !== merged.hasVideo ||
          existing.isBrowsing !== merged.isBrowsing ||
          existing.title !== merged.title ||
          existing.episode !== merged.episode ||
          (!existing.duration && merged.duration > 0) ||
          Boolean(incoming.seeked);
        schedulePresenceSync(stateChanged);
      }

      sendResponse({ ok: true });
      return;
    }

    if (type === 'ANIME_MEDIA_CLEARED') {
      const tabId = sender?.tab?.id;
      if (tabId && tabMediaMap.has(tabId)) {
        tabMediaMap.delete(tabId);
        if (activeTrackedTabId === tabId) {
          const nextEntry = tabMediaMap.keys().next();
          activeTrackedTabId = nextEntry.done ? null : nextEntry.value;
          setStatus({
            activeMedia: activeTrackedTabId ? tabMediaMap.get(activeTrackedTabId) : null,
          });
          schedulePresenceSync(true);
        }
      }
      sendResponse({ ok: true });
      return;
    }

    // All privileged management / gateway / credential actions require extension UI or offscreen sender
    if (!isTrustedExtensionSender(sender)) {
      sendResponse({ ok: false, error: 'Unauthorized sender' });
      return;
    }

    switch (type) {
      case 'OFFSCREEN_WS_OPEN': {
        wsReadyState = WebSocket.OPEN;
        chrome.alarms.create(KEEPALIVE_ALARM, { periodInMinutes: 0.5 });
        sendResponse({ ok: true });
        break;
      }

      case 'OFFSCREEN_WS_MESSAGE': {
        await handleGatewayMessage(message.data);
        sendResponse({ ok: true });
        break;
      }

      case 'OFFSCREEN_WS_CLOSE': {
        handleGatewayClose(message.code, {
          opened: message.opened,
          reason: message.reason,
          wasClean: message.wasClean,
        });
        sendResponse({ ok: true });
        break;
      }

      case 'SCAN_ACTIVE_TAB': {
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

      case 'GET_OPEN_TABS': {
        try {
          const selfBase = chrome.runtime.getURL('');
          const tabs = await chrome.tabs.query({});
          const cleaned = tabs
            .filter(
              (t) =>
                t?.url &&
                !t.url.startsWith(selfBase) &&
                (/^(?:https?|chrome-extension):\/\//i.test(t.url) ||
                  /^chrome:\/\/extensions/i.test(t.url))
            )
            .sort((a, b) => Number(Boolean(b.active)) - Number(Boolean(a.active)))
            .map((t) => ({
              id: t.id,
              title: t.title || 'Untitled tab',
              url: sanitizePublicUrl(t.url) || t.url,
              active: Boolean(t.active),
              favIconUrl:
                typeof t.favIconUrl === 'string' && /^https?:\/\//i.test(t.favIconUrl)
                  ? t.favIconUrl
                  : '',
              isHome: /^https?:\/\//i.test(t.url) && isHomePageUrl(t.url),
            }));
          sendResponse({ ok: true, tabs: cleaned });
        } catch {
          sendResponse({ ok: false, tabs: [] });
        }
        break;
      }

      case 'GET_STATUS': {
        const settings = await getSettings();
        sendResponse({
          status: gatewayStatus,
          extensionVersion: chrome.runtime.getManifest().version,
          settings: toPublicSettings(settings),
        });
        break;
      }

      case 'SAVE_TOKEN': {
        const raw = typeof message.token === 'string' ? message.token : '';
        const saved = await saveEncryptedToken(raw);
        if (saved) {
          await chrome.storage.local.set({ manuallyDisconnected: false, enabled: true });
          intentionalDisconnect = false;
          reconnectAttempts = 0;
          await connectGateway({ resume: false, force: true });
        } else {
          disconnectGateway('Token cleared', true);
        }
        sendResponse({ ok: true, hasToken: Boolean(saved), status: gatewayStatus });
        break;
      }

      case 'CLEAR_TOKEN': {
        await saveEncryptedToken('');
        disconnectGateway('Token cleared', true);
        sendResponse({ ok: true, hasToken: false, status: gatewayStatus });
        break;
      }

      case 'CHECK_FOR_UPDATES': {
        const res = await checkGitHubForUpdate();
        sendResponse(res);
        break;
      }

      case 'GET_AVAILABLE_VERSIONS': {
        const res = await fetchAvailableVersions();
        sendResponse(res);
        break;
      }

      case 'FETCH_UPDATE_FILES': {
        const cleanVer =
          typeof message.targetVersion === 'string'
            ? message.targetVersion.replace(/^v/i, '').trim()
            : '';
        const desiredRef =
          typeof message.targetRef === 'string' && message.targetRef
            ? message.targetRef
            : cleanVer
            ? `v${cleanVer}`
            : GITHUB_BRANCH;
        const res = await fetchGitHubUpdateBundle(desiredRef, cleanVer);
        sendResponse(res);
        break;
      }

      case 'TRY_SILENT_UPDATE': {
        const res = await attemptSilentAutoUpdate({
          forceEvenIfSame: Boolean(message.force),
          targetVersion: typeof message.targetVersion === 'string' ? message.targetVersion : '',
          targetRef: typeof message.targetRef === 'string' ? message.targetRef : '',
        });
        sendResponse(res);
        break;
      }

      case 'OPEN_UPDATER': {
        await chrome.tabs.create({
          url: chrome.runtime.getURL('options.html?tab=connection&update=1'),
          active: true,
        });
        sendResponse({ ok: true });
        break;
      }

      case 'PREPARE_TOKEN_FOR_VERSION': {
        const res = await prepareTokenStorageForVersion(
          typeof message.targetVersion === 'string' ? message.targetVersion : ''
        );
        sendResponse(res);
        break;
      }

      case 'RELOAD_EXTENSION': {
        sendResponse({ ok: true });
        setTimeout(() => {
          chrome.runtime.reload();
        }, 80);
        break;
      }

      case 'CONNECT_GATEWAY': {
        await chrome.storage.local.set({ manuallyDisconnected: false });
        intentionalDisconnect = false;
        reconnectAttempts = 0;
        resetRuntimeMediaState();
        await scanOpenTabs();
        await connectGateway({ resume: false, force: true });
        sendResponse({ ok: true, status: gatewayStatus });
        break;
      }

      case 'DISCONNECT_GATEWAY': {
        await chrome.storage.local.set({ manuallyDisconnected: true });
        disconnectGateway('Disconnected', true);
        sendResponse({ ok: true, status: gatewayStatus });
        break;
      }

      case 'CLEAR_PRESENCE': {
        lastPresenceSignature = '';
        if (wsReadyState === WebSocket.OPEN) {
          sendPresencePayload([]);
        }
        setStatus({ lastPresenceSummary: null });
        sendResponse({ ok: true });
        break;
      }

      case 'SETTINGS_UPDATED': {
        const settings = await getSettings();
        for (const [tabId, media] of tabMediaMap.entries()) {
          if (!isTabUrlAllowed(media.pageUrl, settings.scraper)) {
            tabMediaMap.delete(tabId);
            if (activeTrackedTabId === tabId) {
              activeTrackedTabId = null;
              setStatus({ activeMedia: null });
            }
          }
        }
        if (settings.mode === 'auto') {
          await scanOpenTabs();
        }
        if (!settings.enabled || !settings.token) {
          disconnectGateway(settings.enabled ? 'Token not configured' : 'Rich Presence disabled', true);
        } else if (wsReadyState === WebSocket.OPEN) {
          await syncPresence({ force: true });
        } else if (!settings.manuallyDisconnected && !intentionalDisconnect) {
          await connectGateway({ resume: false });
        }
        sendResponse({ ok: true, status: gatewayStatus });
        break;
      }

      case 'TEST_CONNECTION': {
        const overrideRaw = typeof message.token === 'string' ? message.token.replace(/^"|"$/g, '').trim() : '';
        let activeToken = overrideRaw;
        if (overrideRaw) {
          activeToken = await saveEncryptedToken(overrideRaw);
        } else {
          const settings = await getSettings();
          activeToken = (settings.token || '').trim();
        }

        if (!activeToken) {
          sendResponse({ ok: false, error: 'Please enter a Discord token first.' });
          return;
        }
        try {
          const res = await fetch(`${DISCORD_API_BASE}/users/@me`, {
            headers: { Authorization: activeToken },
          });
          if (!res.ok) {
            sendResponse({ ok: false, error: `Verification failed (HTTP ${res.status})` });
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
          sendResponse({ ok: false, error: 'Network error reaching Discord.' });
        }
        break;
      }

      case 'AUTO_LINK_DISCORD': {
        const result = await autoLinkDiscordFromTab();
        sendResponse(result);
        break;
      }

      default:
        sendResponse({ ok: false });
    }
  })();
  return true;
});

// ---------------------------------------------------------------------------
// 1-Click Account Link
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
          // Ignore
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
                // Ignore
              }
              return origFetch.apply(this, arguments);
            };
          }
        } catch {
          // Ignore
        }
      },
    });
  } catch {
    // Ignore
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

        if (isToken(window.__represenceCapturedToken)) {
          const captured = window.__represenceCapturedToken;
          delete window.__represenceCapturedToken;
          return captured;
        }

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
        toast.textContent = 'Represence: Discord account linked and ready.';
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
    // Ignore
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
  await chrome.storage.local.set({ enabled: true, manuallyDisconnected: false });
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
      message: 'Waiting for Discord sign-in...',
    });
    await installTokenGrabberHooks(targetTab.id);
    startLoginWatcher(targetTab.id);
  }

  return {
    ok: true,
    linked: false,
    pendingLogin: true,
    message: 'Opened Discord Web. Sign in to connect automatically.',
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

function compareVersionsDesc(a, b) {
  if (a === b) return 0;
  return isNewerVersion(b, a) ? 1 : -1;
}

async function fetchPublicManifest(ref = GITHUB_BRANCH) {
  const prefixes = GITHUB_SUBPATH ? [GITHUB_SUBPATH, ''] : [''];
  let lastStatus = 0;

  for (const prefix of prefixes) {
    const rel = prefix ? `${prefix}/manifest.json` : 'manifest.json';
    const rawUrl = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${encodeURIComponent(ref)}/${rel}?t=${Date.now()}`;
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

  const ghHeaders = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  for (const prefix of prefixes) {
    const rel = prefix ? `${prefix}/manifest.json` : 'manifest.json';
    const encoded = rel.split('/').map(encodeURIComponent).join('/');
    const apiUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${encoded}?ref=${encodeURIComponent(ref)}`;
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
    const hit = await fetchPublicManifest(GITHUB_BRANCH);
    if (!hit.ok) {
      let error = `Update server returned HTTP ${hit.status || 'error'}.`;
      if (hit.status === 404) {
        error = `Release manifest not found (${GITHUB_OWNER}/${GITHUB_REPO}, ${GITHUB_BRANCH}).`;
      } else if (hit.status === 403) {
        error = 'Rate limit reached. Please try again in a minute.';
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
      error: err instanceof Error ? err.message : 'Network error checking for updates.',
    };
  }
}

function pickReleaseDownloadUrl(rel) {
  const assets = Array.isArray(rel?.assets) ? rel.assets : [];
  const isHttps = (url) => typeof url === 'string' && /^https:\/\//i.test(url);
  const unpackedZip = assets.find(
    (a) =>
      typeof a?.name === 'string' &&
      /^represence-extension.*\.zip$/i.test(a.name) &&
      isHttps(a.browser_download_url)
  );
  if (unpackedZip) return unpackedZip.browser_download_url;

  const fallbackZip = assets.find(
    (a) =>
      typeof a?.name === 'string' &&
      a.name.toLowerCase().endsWith('.zip') &&
      !a.name.toLowerCase().includes('-cws-') &&
      isHttps(a.browser_download_url)
  );
  if (fallbackZip) return fallbackZip.browser_download_url;

  if (isHttps(rel?.html_url)) return rel.html_url;
  if (rel?.tag_name) {
    return `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/tag/${encodeURIComponent(rel.tag_name)}`;
  }
  return `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
}

async function fetchManifestVersionAtRef(ref) {
  const prefixes = GITHUB_SUBPATH ? [GITHUB_SUBPATH, ''] : [''];
  for (const prefix of prefixes) {
    const rel = prefix ? `${prefix}/manifest.json` : 'manifest.json';
    const rawUrl = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${encodeURIComponent(ref)}/${rel}`;
    try {
      const r = await fetch(rawUrl, { cache: 'no-store' });
      if (r.ok) {
        const manifest = await r.json();
        if (manifest?.version) {
          return String(manifest.version).replace(/^v/i, '').trim();
        }
      }
    } catch {
      // Ignore transient raw fetch errors
    }
  }
  return '';
}

function extractVersionFromCommitMessage(msg) {
  const firstLine = String(msg || '').split('\n')[0] || '';
  const match = firstLine.match(/\bv(\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?)\b/i);
  return match ? match[1] : '';
}

async function fetchAvailableVersions() {
  const currentVersion = chrome.runtime.getManifest().version;
  const ghHeaders = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const manifestPath = GITHUB_SUBPATH ? `${GITHUB_SUBPATH}/manifest.json` : 'manifest.json';

  const [releasesResult, tagsResult, commitsResult, branchCheck] = await Promise.all([
    fetch(`https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases?per_page=50`, {
      headers: ghHeaders,
      cache: 'no-store',
    })
      .then(async (r) => (r.ok ? r.json() : []))
      .catch(() => []),
    fetch(`https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/tags?per_page=50`, {
      headers: ghHeaders,
      cache: 'no-store',
    })
      .then(async (r) => (r.ok ? r.json() : []))
      .catch(() => []),
    fetch(
      `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/commits?path=${encodeURIComponent(manifestPath)}&per_page=30`,
      {
        headers: ghHeaders,
        cache: 'no-store',
      }
    )
      .then(async (r) => (r.ok ? r.json() : []))
      .catch(() => []),
    checkGitHubForUpdate(),
  ]);

  const byVersion = new Map();

  // 1. Live branch HEAD version (latest on main)
  if (branchCheck?.ok && branchCheck.latestVersion) {
    const branchVer = String(branchCheck.latestVersion).replace(/^v/i, '').trim();
    if (branchVer) {
      byVersion.set(branchVer, {
        version: branchVer,
        ref: GITHUB_BRANCH,
        releaseUrl: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`,
        publishedAt: '',
        prerelease: false,
      });
    }
  }

  // 2. Historical manifest.json commits (covers auto-bumped versions without separate tags/releases)
  if (Array.isArray(commitsResult) && commitsResult.length > 0) {
    const commitSlice = commitsResult.slice(0, 25);
    const commitEntries = await Promise.all(
      commitSlice.map(async (c) => {
        const sha = c?.sha;
        if (!sha) return null;
        const rawVer = await fetchManifestVersionAtRef(sha);
        const version = rawVer || extractVersionFromCommitMessage(c?.commit?.message);
        if (!version) return null;
        return {
          version,
          sha,
          date: c?.commit?.committer?.date || c?.commit?.author?.date || '',
        };
      })
    );

    for (const item of commitEntries) {
      if (!item) continue;
      if (!byVersion.has(item.version)) {
        byVersion.set(item.version, {
          version: item.version,
          ref: item.sha,
          releaseUrl: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/tree/${encodeURIComponent(item.sha)}/${GITHUB_SUBPATH}`,
          publishedAt: item.date,
          prerelease: false,
        });
      }
    }
  }

  // 3. Published GitHub Releases (attach downloadable .zip links or add any release-only versions)
  if (Array.isArray(releasesResult)) {
    for (const rel of releasesResult) {
      if (!rel || rel.draft || !rel.tag_name) continue;
      const tagVersion = String(rel.tag_name).replace(/^v/i, '').trim();
      if (!tagVersion) continue;
      const releaseUrl = pickReleaseDownloadUrl(rel);
      const existing = byVersion.get(tagVersion);
      if (existing) {
        if (releaseUrl) existing.releaseUrl = releaseUrl;
        if (rel.published_at) existing.publishedAt = rel.published_at;
        existing.prerelease = Boolean(rel.prerelease);
      } else {
        const verifiedVer = (await fetchManifestVersionAtRef(rel.tag_name)) || tagVersion;
        if (!byVersion.has(verifiedVer)) {
          byVersion.set(verifiedVer, {
            version: verifiedVer,
            ref: rel.tag_name,
            releaseUrl,
            publishedAt: rel.published_at || '',
            prerelease: Boolean(rel.prerelease),
          });
        }
      }
    }
  }

  // 4. Git Tags fallback
  if (Array.isArray(tagsResult)) {
    for (const tag of tagsResult) {
      const rawName = String(tag?.name || '').trim();
      const tagVersion = rawName.replace(/^v/i, '').trim();
      if (!tagVersion || !/^\d+\.\d+/.test(tagVersion)) continue;
      if (!byVersion.has(tagVersion)) {
        const ref = tag?.commit?.sha || rawName;
        const verifiedVer = (await fetchManifestVersionAtRef(ref)) || tagVersion;
        if (!byVersion.has(verifiedVer)) {
          byVersion.set(verifiedVer, {
            version: verifiedVer,
            ref,
            releaseUrl: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/tag/${encodeURIComponent(rawName)}`,
            publishedAt: '',
            prerelease: false,
          });
        }
      }
    }
  }

  // 5. Always include currently installed version
  if (!byVersion.has(currentVersion)) {
    byVersion.set(currentVersion, {
      version: currentVersion,
      ref: GITHUB_BRANCH,
      releaseUrl: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`,
      publishedAt: '',
      prerelease: false,
    });
  }

  const versions = Array.from(byVersion.values())
    .sort((a, b) => compareVersionsDesc(a.version, b.version))
    .map((entry, idx) => ({
      ...entry,
      isCurrent: entry.version === currentVersion,
      isNewer: isNewerVersion(entry.version, currentVersion),
      isOlder: isNewerVersion(currentVersion, entry.version),
      isLatest: idx === 0,
    }));

  const topVersion = versions[0]?.version || branchCheck?.latestVersion || currentVersion;
  return {
    ok: true,
    currentVersion,
    latestVersion: topVersion,
    updateAvailable: isNewerVersion(topVersion, currentVersion),
    versions,
  };
}

async function fetchGitHubUpdateBundle(targetRef = GITHUB_BRANCH, expectedVersion = '') {
  const manifestRes = await fetchPublicManifest(targetRef);
  let resolvedRef = targetRef;
  let prefix = manifestRes.ok ? manifestRes.prefix : GITHUB_SUBPATH;
  let resolvedVersion = manifestRes.ok
    ? String(manifestRes.manifest.version || expectedVersion || chrome.runtime.getManifest().version)
    : expectedVersion;

  if (!manifestRes.ok && targetRef !== GITHUB_BRANCH) {
    const fallbackCheck = await checkGitHubForUpdate();
    if (!fallbackCheck.ok) return fallbackCheck;
    resolvedRef = GITHUB_BRANCH;
    prefix = fallbackCheck.prefix;
    resolvedVersion = fallbackCheck.latestVersion;
  } else if (!manifestRes.ok) {
    return {
      ok: false,
      currentVersion: chrome.runtime.getManifest().version,
      error: `Release manifest not found (${GITHUB_OWNER}/${GITHUB_REPO}, ${targetRef}).`,
    };
  }

  const ghHeaders = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  try {
    const treeUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/trees/${encodeURIComponent(resolvedRef)}?recursive=1`;
    const treeRes = await fetch(treeUrl, { headers: ghHeaders, cache: 'no-store' });
    if (!treeRes.ok) {
      throw new Error(`Update server returned HTTP ${treeRes.status}`);
    }
    const treeJson = await treeRes.json();
    const allNodes = Array.isArray(treeJson?.tree) ? treeJson.tree : [];
    const prefixSlash = prefix ? `${prefix}/` : '';

    const targetBlobs = allNodes.filter((node) => {
      if (node.type !== 'blob' || !node.path) return false;
      if (prefixSlash && !node.path.startsWith(prefixSlash)) return false;
      const rel = prefixSlash ? node.path.slice(prefixSlash.length) : node.path;
      return Boolean(rel) && !rel.startsWith('.');
    });

    const files = [];
    for (const node of targetBlobs) {
      const relPath = prefixSlash ? node.path.slice(prefixSlash.length) : node.path;
      const rawUrl = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${encodeURIComponent(resolvedRef)}/${node.path}?t=${Date.now()}`;
      let base64 = '';
      try {
        const rawRes = await fetch(rawUrl, { cache: 'no-store' });
        if (rawRes.ok) {
          const buf = await rawRes.arrayBuffer();
          base64 = arrayBufferToBase64(buf);
        }
      } catch {
        // Fallback to blobs API
      }

      if (!base64 && node.sha) {
        const blobUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/blobs/${encodeURIComponent(node.sha)}`;
        const blobRes = await fetch(blobUrl, { headers: ghHeaders, cache: 'no-store' });
        if (!blobRes.ok) {
          throw new Error(`Update download error ${blobRes.status}`);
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
        currentVersion: chrome.runtime.getManifest().version,
        error: 'No extension files found.',
      };
    }

    return {
      ok: true,
      currentVersion: chrome.runtime.getManifest().version,
      version: resolvedVersion,
      ref: resolvedRef,
      source: 'github',
      files,
    };
  } catch (err) {
    return {
      ok: false,
      currentVersion: chrome.runtime.getManifest().version,
      error: err instanceof Error ? err.message : 'Failed downloading update files.',
    };
  }
}

async function tryNativeChromeUpdate() {
  if (typeof chrome?.runtime?.requestUpdateCheck !== 'function') {
    return { updated: false };
  }
  return await new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve({ updated: false });
      }
    }, 2500);
    try {
      chrome.runtime.requestUpdateCheck((status, details) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (chrome.runtime.lastError) {
          resolve({ updated: false });
          return;
        }
        if (status === 'update_available') {
          resolve({ updated: true, version: details?.version || '' });
        } else {
          resolve({ updated: false, status });
        }
      });
    } catch {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve({ updated: false });
      }
    }
  });
}

async function fetchReleasePackageUrl(version, tagRef = '') {
  const fallbackUrl = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
  const ghHeaders = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const candidates = [];
  const normalizedTag =
    tagRef && tagRef !== GITHUB_BRANCH
      ? tagRef
      : version
      ? `v${String(version).replace(/^v/i, '')}`
      : '';
  if (normalizedTag) {
    candidates.push(
      `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/tags/${encodeURIComponent(normalizedTag)}`
    );
  }
  candidates.push(`https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`);

  for (const url of candidates) {
    try {
      const res = await fetch(url, { headers: ghHeaders, cache: 'no-store' });
      if (!res.ok) continue;
      const release = await res.json();
      if (release) {
        return pickReleaseDownloadUrl(release);
      }
    } catch {
      // Try next release endpoint
    }
  }
  return fallbackUrl;
}

async function attemptSilentAutoUpdate({
  forceEvenIfSame = false,
  targetVersion = '',
  targetRef = '',
} = {}) {
  const currentVersion = chrome.runtime.getManifest().version;
  const cleanTargetVersion = String(targetVersion || '').replace(/^v/i, '').trim();
  const hasExplicitTarget = Boolean(cleanTargetVersion || targetRef);

  if (!hasExplicitTarget) {
    const check = await checkGitHubForUpdate();
    if (!check.ok) {
      return { ok: false, updated: false, error: check.error };
    }
    if (!check.updateAvailable && !forceEvenIfSame) {
      return {
        ok: true,
        updated: false,
        upToDate: true,
        version: check.currentVersion,
        latestVersion: check.latestVersion,
      };
    }
  } else if (cleanTargetVersion === currentVersion && !forceEvenIfSame) {
    return {
      ok: true,
      updated: false,
      upToDate: true,
      version: currentVersion,
      latestVersion: currentVersion,
    };
  }

  const desiredRef = targetRef || (cleanTargetVersion ? `v${cleanTargetVersion}` : GITHUB_BRANCH);
  const bundle = await fetchGitHubUpdateBundle(desiredRef, cleanTargetVersion);
  const resolvedVersion = bundle?.version || cleanTargetVersion || currentVersion;

  if (bundle?.ok && Array.isArray(bundle.files) && bundle.files.length > 0) {
    let failureReason = 'offscreen_error';
    try {
      await prepareTokenStorageForVersion(resolvedVersion).catch(() => {});
      const writeRes = await sendToOffscreen({
        type: 'OFFSCREEN_SILENT_WRITE_FILES',
        files: bundle.files,
      });
      if (writeRes?.ok) {
        setTimeout(() => {
          chrome.runtime.reload();
        }, 250);
        return { ok: true, updated: true, version: resolvedVersion };
      }
      failureReason = writeRes?.reason || 'needs_permission';
    } catch {
      failureReason = 'offscreen_error';
    }

    if (!hasExplicitTarget || isNewerVersion(resolvedVersion, currentVersion)) {
      const nativeRes = await tryNativeChromeUpdate();
      if (nativeRes.updated) {
        await prepareTokenStorageForVersion(nativeRes.version || resolvedVersion).catch(() => {});
        setTimeout(() => {
          chrome.runtime.reload();
        }, 350);
        return {
          ok: true,
          updated: true,
          native: true,
          version: nativeRes.version || resolvedVersion,
        };
      }
    }

    const releaseUrl = await fetchReleasePackageUrl(resolvedVersion, desiredRef);
    return {
      ok: false,
      updated: false,
      updateAvailable: isNewerVersion(resolvedVersion, currentVersion),
      reason: failureReason,
      version: resolvedVersion,
      currentVersion,
      releaseUrl,
    };
  }

  // Even if tag tree bundle couldn't download, resolve release .zip package URL for selected version
  const releaseUrl = await fetchReleasePackageUrl(resolvedVersion, desiredRef);
  return {
    ok: false,
    updated: false,
    updateAvailable: isNewerVersion(resolvedVersion, currentVersion),
    reason: 'needs_download',
    version: resolvedVersion,
    currentVersion,
    releaseUrl,
  };
}
