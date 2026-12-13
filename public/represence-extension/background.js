// Represence — Manifest V3 Background Service Worker
// Direct Discord Gateway v10 WebSocket client

const GATEWAY_URL = 'wss://gateway.discord.gg/?v=10&encoding=json';
const DISCORD_API_BASE = 'https://discord.com/api/v9';
const ANILIST_API_URL = 'https://graphql.anilist.co';
const KEEPALIVE_ALARM = 'represence-gateway-keepalive';
const AUTO_LINK_ALARM = 'represence-autolink-poll';
const UPDATE_CHECK_ALARM = 'represence-auto-update';
const DEFAULT_APP_ID = '';
const REPRESENCE_FALLBACK_LOGO_URL =
  'https://raw.githubusercontent.com/TheoreticallyBryChen/Represence---Gemini-Version/main/public/represence-extension/icons/icon128.png';
const GITHUB_OWNER = 'TheoreticallyBryChen';
const GITHUB_REPO = 'Represence---Gemini-Version';
const GITHUB_BRANCH = 'main';
const GITHUB_SUBPATH = 'public/represence-extension';

const KEYSTORE_DB = 'represence-keystore';
const KEYSTORE_STORE = 'keys';
const KEYSTORE_KEY_ID = 'token-aes-gcm-v1';
const LEGACY_KEYSTORE_KEY_ID = 'master-aes-gcm-key';

const ALLOWED_PLATFORMS = new Set(['', 'ps5', 'ps4', 'xbox']);
const ALLOWED_AUTO_ACTIVITY_TYPES = new Set(['auto', 'watching', 'listening']);
const ALLOWED_PAUSED_TS_MODES = new Set(['hide', 'line2', 'discord']);
const ALLOWED_ANILIST_TITLE_LANGS = new Set(['romaji', 'english', 'native']);
const ALLOWED_THEMES = new Set(['system', 'light', 'dark']);
const ALLOWED_ICON_THEMES = new Set(['auto', 'dark', 'light', 'badge']);
const LEGAL_CONSENT_VERSION = '2026-12-12';

const ACTION_LOGO_PATH =
  'M225.811 0H246.339V20.5282H225.811V0ZM82.113 41.0565H41.0565V20.5282H20.5282V0H61.5847V20.5282H82.113V41.0565ZM164.226 123.169H184.754V143.698H164.226V184.754H123.169V41.0565H143.698V20.5282H164.226V0H205.282V20.5282H225.811V41.0565H164.226V123.169ZM82.113 0H102.641V20.5282H82.113V0ZM102.641 20.5282H123.169V41.0565H102.641V20.5282ZM0 20.5282H20.5282V41.0565H0V20.5282ZM41.0565 123.169H82.113V102.641H41.0565V82.113H82.113V41.0565H102.641V184.754H82.113V143.698H41.0565V123.169ZM184.754 82.113H246.339V102.641H266.867V205.282H246.339V246.339H225.811V102.641H205.282V123.169H184.754V82.113ZM184.754 184.754H205.282V205.282H184.754V184.754ZM61.5847 205.282H184.754V225.811H164.226V246.339H123.169V225.811H61.5847V205.282ZM41.0565 225.811H61.5847V246.339H41.0565V225.811ZM205.282 246.339H225.811V266.867H205.282V246.339ZM184.754 266.867H205.282V287.395H184.754V266.867ZM143.698 266.867H164.226V287.395H143.698V266.867ZM164.226 287.395H184.754V307.924H164.226V287.395Z';

let lastAppliedActionIconKey = '';
let cachedActionIconImageData = null;
let lastOffscreenThemePollAt = 0;

const DEFAULT_READABLE_BLOCKLIST = [
  'chrome://extensions*',
  'chrome-extension://*',
  'https://chromewebstore.google.com/*',
  'https://chrome.google.com/webstore/*',
];

const DEFAULT_READABLE_ALLOWLIST = [
  'https://reanime.cz*',
  'https://aniwatch.*',
  'https://crunchyroll.com/*',
  'https://netflix.com/*',
  'https://animepahe.*',
  'https://bilibili.*',
  'https://youtube.com/*',
  'https://music.youtube.com/*',
];

const REMOVED_LEGACY_ALLOWLIST_PATTERNS = new Set([
  'https://gogoanime.*',
  'https://kickassanime.*',
  'https://allanime.*',
  'https://9anime.*',
  'https://anikai.*',
  'https://animekai.*',
  'https://kaido.*',
  'https://zoro.*',
  'https://hianimez.*',
  'https://hianime.*',
  'https://miruro.*',
  'https://aniwave.*',
]);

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
  'music.youtube.com': 'https://music.youtube.com/*',
};

const DEFAULT_CUSTOM_PRESENCE = {
  type: 3, // 0=Playing, 1=Streaming, 2=Listening, 3=Watching, 5=Competing
  streamUrl: '',
  name: '',
  platform: '',
  details: 'Watching Media in Browser',
  detailsUrl: '',
  state: 'Episode 1',
  stateUrl: '',
  largeImageUrl: '',
  largeImageText: '',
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
  legalConsentAccepted: false,
  legalConsentAt: 0,
  legalConsentVersion: '',
  applicationId: DEFAULT_APP_ID,
  enabled: true,
  autoConnect: true,
  manuallyDisconnected: false,
  showProgressBar: true,
  clearOnPause: false,
  pausedTimestampMode: 'hide', // 'hide' | 'line2' | 'discord'
  autoFetchCover: true,
  autoFetchTitle: true,
  anilistTitleLanguage: 'romaji', // 'romaji' | 'english' | 'native'
  showBrowsingStatus: false,
  theme: 'system', // 'system' | 'light' | 'dark'
  iconTheme: 'auto', // 'auto' | 'dark' | 'light' | 'badge'
  mode: 'auto', // 'auto' | 'custom'
  autoActivityType: 'auto', // 'auto' | 'watching' | 'listening'
  autoActivityName: '',
  autoActivityPlatform: '',
  autoNameMigrated: true,
  defaultPresetsCleared: true,
  watchLinkEnabled: true,
  watchButtonLabel: 'Watch Together',
  watchLinkUrl: '',
  showWatchButton: true,
  linkMediaTitle: true,
  linkCoverImage: true,
  customPresence: DEFAULT_CUSTOM_PRESENCE,
  presets: [],
  scraper: {
    seeded: true,
    patternFormatVersion: 4,
    detectAllSites: false,
    filterBlocklist: true,
    domainMode: 'allowlist', // synced for backward compatibility: 'all' | 'allowlist'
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

let availableUpdateVersion = '';
let isExtensionReloadPending = false;
let clearOptionsMonitorTimer = null;
let handledBootReopen = false;

let gatewayStatus = {
  state: 'disconnected', // 'disconnected' | 'connecting' | 'connected' | 'error'
  message: 'Disconnected',
  user: null,
  lastHeartbeatAt: null,
  lastPresenceSummary: null,
  activeMedia: null,
  updateAvailable: false,
  latestVersion: '',
};

// Per-tab merged media state
const tabMediaMap = new Map();
let activeTrackedTabId = null;
let lastPresenceSignature = '';
let presenceThrottleTimer = null;
let syncGeneration = 0;

const memoryAssetCache = new Map();
const memoryCoverCache = new Map();
const memoryAniListMetaCache = new Map();
let cachedChangelogData = null;
let cachedChangelogFetchedAt = 0;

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
  const needsAllowlistTrimUpgrade = currentVersion < 4;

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
          ? Array.from(
              new Set([
                ...DEFAULT_READABLE_ALLOWLIST,
                ...legacyDomains
                  .map(normalizeReadablePattern)
                  .filter((d) => !REMOVED_LEGACY_ALLOWLIST_PATTERNS.has(d)),
              ])
            )
          : [...DEFAULT_READABLE_ALLOWLIST];
      blocklistDomains = [...DEFAULT_READABLE_BLOCKLIST];
      if (!storedScraper.domainMode || storedScraper.domainMode === 'all') {
        domainMode = 'allowlist';
      }
    }
  } else if (needsPatternUpgrade) {
    allowlistDomains = (allowlistDomains || DEFAULT_READABLE_ALLOWLIST)
      .map(normalizeReadablePattern)
      .filter((d) => !REMOVED_LEGACY_ALLOWLIST_PATTERNS.has(d));
    blocklistDomains = [...DEFAULT_READABLE_BLOCKLIST, ...(blocklistDomains || []).map(normalizeReadablePattern)];
  } else if (needsDefaultBlocklistUpgrade) {
    allowlistDomains = (allowlistDomains || DEFAULT_READABLE_ALLOWLIST)
      .map(normalizeReadablePattern)
      .filter((d) => !REMOVED_LEGACY_ALLOWLIST_PATTERNS.has(d));
    blocklistDomains = [...DEFAULT_READABLE_BLOCKLIST, ...(blocklistDomains || []).map(normalizeReadablePattern)];
  } else if (needsAllowlistTrimUpgrade) {
    allowlistDomains = (allowlistDomains || DEFAULT_READABLE_ALLOWLIST)
      .map(normalizeReadablePattern)
      .filter((d) => !REMOVED_LEGACY_ALLOWLIST_PATTERNS.has(d));
  }

  const excludeHomeDomains = Array.isArray(storedScraper.excludeHomeDomains)
    ? storedScraper.excludeHomeDomains.map(normalizeReadablePattern).filter(Boolean)
    : [];

  const hasDetectAllBool = typeof storedScraper.detectAllSites === 'boolean';
  const hasFilterBlocklistBool = typeof storedScraper.filterBlocklist === 'boolean';
  const detectAllSites = hasDetectAllBool
    ? storedScraper.detectAllSites
    : domainMode === 'all' || domainMode === 'blocklist';
  const filterBlocklist = hasFilterBlocklistBool ? storedScraper.filterBlocklist : true;
  domainMode = detectAllSites ? 'all' : 'allowlist';

  const normalizedDomains = Array.isArray(storedScraper.domains)
    ? storedScraper.domains.filter(
        (d) => !REMOVED_LEGACY_ALLOWLIST_PATTERNS.has(normalizeReadablePattern(d))
      )
    : [];

  const normalizedScraper = {
    ...DEFAULT_SETTINGS.scraper,
    ...storedScraper,
    seeded: true,
    patternFormatVersion: 4,
    detectAllSites,
    filterBlocklist,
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
    domains: normalizedDomains,
  };

  if (
    needsSeed ||
    needsPatternUpgrade ||
    needsDefaultBlocklistUpgrade ||
    needsAllowlistTrimUpgrade ||
    !hasDetectAllBool ||
    !hasFilterBlocklistBool
  ) {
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
  const anilistTitleLanguage = ALLOWED_ANILIST_TITLE_LANGS.has(stored.anilistTitleLanguage)
    ? stored.anilistTitleLanguage
    : 'romaji';

  const theme = ALLOWED_THEMES.has(stored.theme) ? stored.theme : 'system';
  const iconTheme = ALLOWED_ICON_THEMES.has(stored.iconTheme) ? stored.iconTheme : 'auto';
  const autoActivityType = ALLOWED_AUTO_ACTIVITY_TYPES.has(stored.autoActivityType)
    ? stored.autoActivityType
    : 'auto';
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
  if (Number(rawCustom.type ?? 3) === 0 && rawCustom.platform) {
    rawCustom.name = '';
  }

  const resolvedWatchButtonLabel =
    typeof stored.watchButtonLabel === 'string' && stored.watchButtonLabel.trim()
      ? stored.watchButtonLabel.trim().slice(0, 32)
      : 'Watch Together';

  const defaultPresetsCleared = Boolean(stored.defaultPresetsCleared);
  const LEGACY_DEFAULT_PRESET_IDS = new Set([
    'preset-chilling-watch',
    'preset-streaming-live',
    'preset-afk',
  ]);
  let resolvedPresets = Array.isArray(stored.presets) ? stored.presets : [];
  if (!defaultPresetsCleared) {
    resolvedPresets = resolvedPresets.filter((p) => !LEGACY_DEFAULT_PRESET_IDS.has(p?.id));
    chrome.storage.local
      .set({ defaultPresetsCleared: true, presets: resolvedPresets })
      .catch(() => {});
  }

  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    legalConsentAccepted: Boolean(stored.legalConsentAccepted),
    legalConsentAt: Number(stored.legalConsentAt || 0),
    legalConsentVersion:
      typeof stored.legalConsentVersion === 'string' ? stored.legalConsentVersion : '',
    token: resolvedToken,
    hasToken: Boolean(resolvedToken),
    autoNameMigrated: true,
    defaultPresetsCleared: true,
    autoActivityType,
    autoActivityName: resolvedAutoActivityName,
    autoActivityPlatform,
    pausedTimestampMode,
    autoFetchCover: stored.autoFetchCover !== false,
    autoFetchTitle: stored.autoFetchTitle !== false,
    anilistTitleLanguage,
    theme,
    iconTheme,
    manuallyDisconnected: Boolean(stored.manuallyDisconnected),
    applicationId: migratedAppId,
    watchLinkEnabled: stored.watchLinkEnabled !== false,
    watchButtonLabel: resolvedWatchButtonLabel,
    watchLinkUrl: typeof stored.watchLinkUrl === 'string' ? stored.watchLinkUrl.trim() : '',
    showWatchButton: stored.showWatchButton !== false,
    linkMediaTitle: stored.linkMediaTitle !== false,
    linkCoverImage: stored.linkCoverImage !== false,
    customPresence: rawCustom,
    presets: resolvedPresets,
    scraper: normalizedScraper,
  };
}

async function saveInitialDefaults({ isFreshInstall = false } = {}) {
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
  const hasExistingToken = Boolean(
    existing.token ||
      existing.encryptedToken ||
      existing.encryptedTokenV1 ||
      existing.encryptedTokenLegacy
  );
  if (isFreshInstall) {
    patch.legalConsentAccepted = false;
    patch.legalConsentAt = 0;
    patch.legalConsentVersion = '';
  } else if (!('legalConsentAccepted' in existing) && (hasExistingToken || existing.initialized)) {
    // Preserve active pre-consent installs on silent update while keeping fresh installs gated
    patch.legalConsentAccepted = true;
    patch.legalConsentAt = Date.now();
    patch.legalConsentVersion = LEGAL_CONSENT_VERSION;
  }
  if (!('hasToken' in existing)) {
    patch.hasToken = hasExistingToken;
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

function setAvailableUpdateState(latestVersion) {
  const currentVersion = chrome.runtime.getManifest().version;
  const cleanLatest = typeof latestVersion === 'string' ? latestVersion.replace(/^v/i, '').trim() : '';
  const hasUpdate = Boolean(cleanLatest && isNewerVersion(cleanLatest, currentVersion));
  const nextAvailable = hasUpdate ? cleanLatest : '';
  const changed = availableUpdateVersion !== nextAvailable;

  availableUpdateVersion = nextAvailable;
  gatewayStatus = {
    ...gatewayStatus,
    updateAvailable: hasUpdate,
    latestVersion: nextAvailable || currentVersion,
  };

  chrome.storage.local
    .set({
      availableUpdateVersion: nextAvailable,
      lastUpdateCheckAt: Date.now(),
    })
    .catch(() => {});

  updateActionBadge(gatewayStatus.state);
  if (changed) {
    broadcastStatus();
  }
}

function updateActionBadge(state = gatewayStatus.state) {
  try {
    if (!chrome.action) return;
    const currentVersion = chrome.runtime.getManifest().version;
    const hasUpdate = Boolean(
      availableUpdateVersion && isNewerVersion(availableUpdateVersion, currentVersion)
    );
    if (!hasUpdate && availableUpdateVersion) {
      availableUpdateVersion = '';
      chrome.storage.local.set({ availableUpdateVersion: '' }).catch(() => {});
    }

    if (chrome.action.setBadgeTextColor) {
      chrome.action.setBadgeTextColor({ color: '#FFFFFF' }).catch(() => {});
    }

    if (state === 'error') {
      chrome.action.setBadgeText({ text: 'ERR' });
      chrome.action.setBadgeBackgroundColor({ color: '#DC2626' });
      chrome.action.setTitle?.({
        title: hasUpdate
          ? `Represence — Connection Error (Update v${availableUpdateVersion} available)`
          : 'Represence — Connection Error',
      });
      return;
    }

    if (hasUpdate) {
      chrome.action.setBadgeText({ text: 'UPD' });
      chrome.action.setBadgeBackgroundColor({ color: '#4F46E5' });
      const statusSuffix =
        state === 'connected'
          ? 'Connected'
          : state === 'connecting'
          ? 'Connecting'
          : 'Click to update';
      chrome.action.setTitle?.({
        title: `Represence — Update v${availableUpdateVersion} available (${statusSuffix})`,
      });
      return;
    }

    if (state === 'connected') {
      chrome.action.setBadgeText({ text: 'ON' });
      chrome.action.setBadgeBackgroundColor({ color: '#16A34A' });
      chrome.action.setTitle?.({ title: 'Represence — Connected' });
    } else if (state === 'connecting') {
      chrome.action.setBadgeText({ text: '...' });
      chrome.action.setBadgeBackgroundColor({ color: '#D97706' });
      chrome.action.setTitle?.({ title: 'Represence — Connecting...' });
    } else {
      chrome.action.setBadgeText({ text: '' });
      chrome.action.setTitle?.({ title: 'Represence' });
    }
  } catch {
    // Ignore badge errors
  }
}

function buildActionIconImageData(isDark, iconTheme = 'auto') {
  if (typeof OffscreenCanvas !== 'function' || typeof Path2D !== 'function') {
    return null;
  }
  const mode = ALLOWED_ICON_THEMES.has(iconTheme) ? iconTheme : 'auto';
  const useLightLogo = mode === 'light' || (mode === 'auto' && Boolean(isDark));
  const useBadge = mode === 'badge';
  const path = new Path2D(ACTION_LOGO_PATH);
  const sizes = [16, 32, 48];
  const imageData = {};

  for (const size of sizes) {
    const canvas = new OffscreenCanvas(size, size);
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    ctx.clearRect(0, 0, size, size);

    if (useBadge) {
      const r = Math.max(3, Math.round(size * 0.22));
      const inset = 0.5;
      const w = size - inset * 2;
      const badgeFill = isDark ? '#F4F4F5' : '#18181B';
      const badgeBorder = isDark ? 'rgba(9, 9, 11, 0.42)' : 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.roundRect(inset, inset, w, w, r);
      ctx.fillStyle = badgeFill;
      ctx.fill();
      ctx.lineWidth = Math.max(1, size * 0.05);
      ctx.strokeStyle = badgeBorder;
      ctx.stroke();

      const pad = size * 0.19;
      const drawScale = (size - pad * 2) / 308;
      const offsetX = (size - 267 * drawScale) / 2;
      const offsetY = (size - 308 * drawScale) / 2;
      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(drawScale, drawScale);
      ctx.fillStyle = isDark ? '#09090B' : '#FFFFFF';
      ctx.fill(path);
      ctx.restore();
    } else {
      const pad = size * 0.08;
      const drawScale = (size - pad * 2) / 308;
      const offsetX = (size - 267 * drawScale) / 2;
      const offsetY = (size - 308 * drawScale) / 2;
      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(drawScale, drawScale);

      // Subtle contrasting outer halo ensures the mark stays readable across custom Chrome toolbar colors
      ctx.lineWidth = size <= 16 ? 22 : 16;
      ctx.lineJoin = 'miter';
      ctx.strokeStyle = useLightLogo ? 'rgba(9, 9, 11, 0.88)' : 'rgba(255, 255, 255, 0.94)';
      ctx.stroke(path);

      const grad = ctx.createLinearGradient(-20.5282, 133.839, 267.472, 133.839);
      if (useLightLogo) {
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(1, '#E4E4E7');
      } else {
        grad.addColorStop(0, '#27272A');
        grad.addColorStop(1, '#000000');
      }
      ctx.fillStyle = grad;
      ctx.fill(path);
      ctx.restore();
    }

    imageData[size] = ctx.getImageData(0, 0, size, size);
  }
  return Object.keys(imageData).length > 0 ? imageData : null;
}

async function applyActionIconToOpenTabs(imageData, specificTabId = null) {
  if (!chrome.action?.setIcon || !imageData) return;
  if (typeof specificTabId === 'number') {
    chrome.action.setIcon({ imageData, tabId: specificTabId }).catch(() => {});
    return;
  }
  try {
    const tabs = await chrome.tabs.query({});
    for (const tab of tabs) {
      if (typeof tab?.id === 'number') {
        chrome.action.setIcon({ imageData, tabId: tab.id }).catch(() => {});
      }
    }
  } catch {
    // Ignore tab icon enumeration errors
  }
}

async function applyActionIconForTheme(isDark, iconThemeOverride = null, { force = false } = {}) {
  const dark = Boolean(isDark);
  let resolvedIconTheme = ALLOWED_ICON_THEMES.has(iconThemeOverride) ? iconThemeOverride : '';
  if (!resolvedIconTheme) {
    try {
      const stored = await chrome.storage.local.get(['iconTheme']);
      resolvedIconTheme = ALLOWED_ICON_THEMES.has(stored.iconTheme) ? stored.iconTheme : 'auto';
    } catch {
      resolvedIconTheme = 'auto';
    }
  }
  const key = `${resolvedIconTheme}:${dark}`;
  if (!force && lastAppliedActionIconKey === key && cachedActionIconImageData) {
    return;
  }
  try {
    if (!chrome.action?.setIcon) return;
    const imageData = buildActionIconImageData(dark, resolvedIconTheme);
    if (!imageData) return;
    cachedActionIconImageData = imageData;
    lastAppliedActionIconKey = key;
    await chrome.action.setIcon({ imageData });
    await applyActionIconToOpenTabs(imageData);
    chrome.storage.local.set({ chromePrefersDark: dark }).catch(() => {});
  } catch {
    // Ignore icon rendering failures
  }
}

async function initActionIconFromStorage() {
  try {
    const {
      chromePrefersDark,
      iconTheme,
      availableUpdateVersion: storedUpdateVer,
    } = await chrome.storage.local.get([
      'chromePrefersDark',
      'iconTheme',
      'availableUpdateVersion',
    ]);
    const currentVersion = chrome.runtime.getManifest().version;
    const cleanStored =
      typeof storedUpdateVer === 'string' ? storedUpdateVer.replace(/^v/i, '').trim() : '';
    if (cleanStored && isNewerVersion(cleanStored, currentVersion)) {
      availableUpdateVersion = cleanStored;
      gatewayStatus = {
        ...gatewayStatus,
        updateAvailable: true,
        latestVersion: cleanStored,
      };
    } else {
      availableUpdateVersion = '';
      if (cleanStored) {
        chrome.storage.local.set({ availableUpdateVersion: '' }).catch(() => {});
      }
    }
    updateActionBadge(gatewayStatus.state);

    const resolvedTheme = ALLOWED_ICON_THEMES.has(iconTheme) ? iconTheme : 'auto';
    if (typeof chromePrefersDark === 'boolean' || resolvedTheme !== 'auto') {
      await applyActionIconForTheme(Boolean(chromePrefersDark), resolvedTheme);
    }
  } catch {
    // Ignore
  }
}

async function maybeCheckForUpdateNotification({ force = false } = {}) {
  try {
    const existingAlarm = await chrome.alarms.get(UPDATE_CHECK_ALARM).catch(() => null);
    if (!existingAlarm) {
      chrome.alarms.create(UPDATE_CHECK_ALARM, { periodInMinutes: 60 });
    }
    const { lastUpdateCheckAt } = await chrome.storage.local.get(['lastUpdateCheckAt']);
    const elapsed = Date.now() - Number(lastUpdateCheckAt || 0);
    if (!force && elapsed < 60 * 60 * 1000) {
      return;
    }
    await checkGitHubForUpdate();
  } catch {
    // Ignore
  }
}

async function ensureThemeSyncFromOffscreen({ forcePoll = false } = {}) {
  try {
    const now = Date.now();
    const offscreenAlive = await hasOffscreenContext();
    if (!offscreenAlive && !forcePoll) {
      return;
    }
    if (!offscreenAlive && now - lastOffscreenThemePollAt < 4000) {
      return;
    }
    lastOffscreenThemePollAt = now;
    const res = await sendToOffscreen({ type: 'OFFSCREEN_GET_THEME' }, 2);
    if (typeof res?.isDark === 'boolean') {
      await applyActionIconForTheme(res.isDark);
    }
  } catch {
    // Ignore
  }
}

initActionIconFromStorage().catch(() => {});
ensureThemeSyncFromOffscreen({ forcePoll: true }).catch(() => {});
maybeCheckForUpdateNotification().catch(() => {});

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

const verifiedExternalAssetPaths = new Set();
const ASSET_CACHE_STORAGE_KEY = 'assetCacheV2';

// Evict stale v1 external asset cache entries that may contain unverified/broken mp:external paths
chrome.storage.local.remove('assetCache').catch(() => {});

async function isExternalAssetLoadableByDiscord(mpAsset) {
  if (!mpAsset || typeof mpAsset !== 'string' || !mpAsset.startsWith('mp:external/')) {
    return true;
  }
  if (verifiedExternalAssetPaths.has(mpAsset)) {
    return true;
  }
  const proxyUrl = `https://media.discordapp.net/${mpAsset.slice(3)}`;

  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    try {
      const res = await fetch(proxyUrl, {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      res.body?.cancel().catch(() => {});
      if (
        res.ok &&
        /^image\/(?:jpeg|jpg|png|webp|gif|bmp|x-icon|vnd\.microsoft\.icon|ico)\b/i.test(
          contentType
        )
      ) {
        verifiedExternalAssetPaths.add(mpAsset);
        return true;
      }
      if (attempt === 0 && (res.status === 404 || res.status >= 500)) {
        await new Promise((resolve) => setTimeout(resolve, 200));
        continue;
      }
      return false;
    } catch {
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 200));
        continue;
      }
      return false;
    } finally {
      clearTimeout(timeoutId);
    }
  }
  return false;
}

let autoSetupAppIdPromise = null;
let lastAutoAppIdAttemptAt = 0;

async function ensurePersonalDiscordApplicationId(token, { force = false } = {}) {
  const cleanToken = typeof token === 'string' ? token.replace(/^"|"$/g, '').trim() : '';
  if (!cleanToken) {
    return { ok: false, error: 'Link or save your Discord token first.' };
  }

  const stored = await chrome.storage.local.get(['applicationId']).catch(() => ({}));
  const existingAppId = typeof stored.applicationId === 'string' ? stored.applicationId.trim() : '';
  if (existingAppId && !force) {
    return { ok: true, applicationId: existingAppId, existing: true };
  }

  if (autoSetupAppIdPromise) {
    return autoSetupAppIdPromise;
  }

  const now = Date.now();
  if (!force && now - lastAutoAppIdAttemptAt < 60 * 1000) {
    return { ok: false, error: 'Recently attempted app setup; try again shortly.' };
  }
  lastAutoAppIdAttemptAt = now;

  autoSetupAppIdPromise = (async () => {
    try {
      await ensureDnrRulesetEnabled();
      const listRes = await fetch(`${DISCORD_API_BASE}/applications?with_team_applications=true`, {
        method: 'GET',
        headers: {
          Authorization: cleanToken,
        },
        cache: 'no-store',
      });

      if (listRes.ok) {
        const apps = await listRes.json().catch(() => []);
        if (Array.isArray(apps)) {
          const match =
            apps.find((a) => typeof a?.name === 'string' && a.name.trim().toLowerCase() === 'represence') ||
            apps.find((a) => typeof a?.id === 'string' && a.id.trim());
          if (match?.id) {
            const appId = String(match.id).trim();
            await chrome.storage.local.set({ applicationId: appId, autoProvisionedAppId: appId });
            return { ok: true, applicationId: appId, created: false };
          }
        }
      }

      const createRes = await fetch(`${DISCORD_API_BASE}/applications`, {
        method: 'POST',
        headers: {
          Authorization: cleanToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Represence',
          description: 'Personal Rich Presence client for Represence.',
        }),
      });

      if (!createRes.ok) {
        return {
          ok: false,
          error: `Discord returned HTTP ${createRes.status} while creating application.`,
        };
      }

      const createdApp = await createRes.json().catch(() => null);
      if (createdApp?.id) {
        const appId = String(createdApp.id).trim();
        await chrome.storage.local.set({ applicationId: appId, autoProvisionedAppId: appId });
        return { ok: true, applicationId: appId, created: true };
      }

      return { ok: false, error: 'Discord did not return an Application ID.' };
    } catch {
      return { ok: false, error: 'Network error communicating with Discord API.' };
    } finally {
      autoSetupAppIdPromise = null;
    }
  })();

  return autoSetupAppIdPromise;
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
    const cachedMp = memoryAssetCache.get(cacheKey);
    if (await isExternalAssetLoadableByDiscord(cachedMp)) {
      return cachedMp;
    }
    memoryAssetCache.delete(cacheKey);
  }

  try {
    const storedCacheObj = await chrome.storage.local.get(ASSET_CACHE_STORAGE_KEY);
    const assetCache = storedCacheObj?.[ASSET_CACHE_STORAGE_KEY] || {};
    if (assetCache[cacheKey]) {
      const storedMp = assetCache[cacheKey];
      if (await isExternalAssetLoadableByDiscord(storedMp)) {
        memoryAssetCache.set(cacheKey, storedMp);
        return storedMp;
      }
      delete assetCache[cacheKey];
      await chrome.storage.local.set({ [ASSET_CACHE_STORAGE_KEY]: assetCache }).catch(() => {});
    }
  } catch {
    // Ignore
  }

  if (!token || !appId) return undefined;

  try {
    await ensureDnrRulesetEnabled();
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

      const loadable = await isExternalAssetLoadableByDiscord(mpAsset);
      if (!loadable) {
        return undefined;
      }

      memoryAssetCache.set(cacheKey, mpAsset);
      try {
        const storedCacheObj = await chrome.storage.local.get(ASSET_CACHE_STORAGE_KEY);
        const assetCache = storedCacheObj?.[ASSET_CACHE_STORAGE_KEY] || {};
        const keys = Object.keys(assetCache);
        if (keys.length > 60) delete assetCache[keys[0]];
        assetCache[cacheKey] = mpAsset;
        await chrome.storage.local.set({ [ASSET_CACHE_STORAGE_KEY]: assetCache });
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

const pendingAssetResolutions = new Map();

async function resolveExternalAssetFast(rawUrl, appId, token, budgetMs = 450, onLateResolve = null) {
  if (!rawUrl || typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('mp:')) return trimmed;
  if (!/^https?:\/\//i.test(trimmed)) return undefined;

  const cacheKey = `${appId}:${trimmed}`;
  if (memoryAssetCache.has(cacheKey)) {
    const cachedMp = memoryAssetCache.get(cacheKey);
    if (verifiedExternalAssetPaths.has(cachedMp)) {
      return cachedMp;
    }
  }

  let promise = pendingAssetResolutions.get(cacheKey);
  if (!promise) {
    promise = resolveExternalAsset(trimmed, appId, token).finally(() => {
      pendingAssetResolutions.delete(cacheKey);
    });
    pendingAssetResolutions.set(cacheKey, promise);
  }

  const TIMED_OUT = Symbol('timeout');
  const raceResult = await Promise.race([
    promise,
    new Promise((resolve) => setTimeout(() => resolve(TIMED_OUT), budgetMs)),
  ]);

  if (raceResult !== TIMED_OUT) {
    return raceResult;
  }

  if (typeof onLateResolve === 'function') {
    promise.then((resolved) => {
      if (resolved) {
        onLateResolve(resolved);
      }
    });
  }
  return undefined;
}

function isDiscordCompatibleImageUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  if (/\.svg(?:$|[?#])/i.test(trimmed)) return false;
  return true;
}

function buildMergedTabLogoCandidates(rawCandidates = [], tabFaviconUrl = '', pageUrl = '') {
  const seen = new Set();
  const raster = [];
  const icos = [];
  const svgs = [];
  const add = (raw) => {
    const safe = sanitizePublicUrl(raw);
    if (!safe || seen.has(safe)) return;
    seen.add(safe);
    const lower = safe.toLowerCase();
    if (/\.svg(?:$|[?#])/i.test(lower)) {
      svgs.push(safe);
    } else if (/\.ico(?:$|[?#])/i.test(lower)) {
      icos.push(safe);
    } else {
      raster.push(safe);
    }
  };

  for (const cand of Array.isArray(rawCandidates) ? rawCandidates : []) {
    add(cand);
  }
  add(tabFaviconUrl);
  try {
    if (pageUrl && /^https?:\/\//i.test(pageUrl)) {
      add(new URL('/favicon.ico', pageUrl).toString());
    }
  } catch {
    // Ignore invalid pageUrl
  }

  return [...raster, ...icos, ...svgs].slice(0, 6);
}

async function resolveFirstTabLogoAssetFast(
  candidates,
  appId,
  token,
  budgetMs = 450,
  onLateResolve = null
) {
  if (!appId || !Array.isArray(candidates) || candidates.length === 0) return null;
  const eligible = candidates.filter((u) => isDiscordCompatibleImageUrl(u)).slice(0, 3);
  if (eligible.length === 0) return null;
  const results = await Promise.all(
    eligible.map((url) =>
      resolveExternalAssetFast(url, appId, token, budgetMs, onLateResolve).then((mp) =>
        mp ? { mpAsset: mp, sourceUrl: url } : null
      )
    )
  );
  return results.find(Boolean) || null;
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

function cleanSeriesTitle(rawTitle, siteName = '') {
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

function normalizeComparableTitle(val) {
  return String(val || '')
    .toLowerCase()
    .replace(/^\s*watch\s+/i, '')
    .replace(/[\s\-–—:|·•'"`~!@#$%^&*()_+=\[\]{};,.<>?/\\]+/g, ' ')
    .trim();
}

function cleanEpisodeTitle(rawEpTitle, episodeNum = '', candidateSeriesTitles = []) {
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
    if (new RegExp(`^0*${escapedEp}$`, 'i').test(cleaned)) {
      return '';
    }
  }

  if (/^(?:Episode|Ep\.?)\s*\d+\s*$/i.test(cleaned)) {
    return '';
  }

  cleaned = cleaned.replace(/^[-–|:·—\s]+|[-–|:·—\s]+$/g, '').trim();
  if (!cleaned) return '';

  const seriesNorms = [];
  for (const rawCandidate of candidateSeriesTitles || []) {
    const strCand = String(rawCandidate || '').trim();
    if (!strCand) continue;
    const norm = normalizeComparableTitle(strCand);
    if (!norm) continue;
    seriesNorms.push(norm);
    const colonIdx = strCand.search(/\s*(?:\.:|:|\s[-–|]\s)/);
    if (colonIdx > 4) {
      const subNorm = normalizeComparableTitle(strCand.slice(0, colonIdx));
      if (subNorm) seriesNorms.push(subNorm);
    }
  }

  const epNorm = normalizeComparableTitle(cleaned);
  if (!epNorm) return '';

  const epWords = epNorm.split(/\s+/).filter(Boolean);

  for (const sNorm of seriesNorms) {
    if (epNorm === sNorm) return '';
    if (epNorm.length >= 10 && sNorm.startsWith(epNorm)) return '';
    if (sNorm.length >= 10 && epNorm.startsWith(sNorm)) {
      const remainder = epNorm.slice(sNorm.length).trim();
      if (!remainder) return '';
    }
    if (epWords.length >= 4) {
      const sWordSet = new Set(sNorm.split(/\s+/).filter((w) => w.length >= 2));
      const sigEpWords = epWords.filter((w) => w.length >= 2);
      if (sigEpWords.length >= 3) {
        const matches = sigEpWords.filter((w) => sWordSet.has(w)).length;
        if (matches / sigEpWords.length >= 0.7) {
          return '';
        }
      }
    }
  }

  for (const rawCandidate of candidateSeriesTitles || []) {
    const cand = cleanSeriesTitle(String(rawCandidate || ''));
    const candidatesToStrip = [cand];
    const colonIdx = cand.search(/\s*(?:\.:|:|\s[-–|]\s)/);
    if (colonIdx >= 8) {
      candidatesToStrip.push(cand.slice(0, colonIdx).trim());
    }
    for (const prefixCand of candidatesToStrip) {
      if (prefixCand.length < 4) continue;
      const esc = prefixCand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const strippedPrefix = cleaned
        .replace(new RegExp(`^${esc}\\s*[-–|:·—]+\\s*`, 'i'), '')
        .trim();
      if (strippedPrefix !== cleaned) {
        cleaned = strippedPrefix;
        break;
      }
    }
  }

  return cleaned;
}

function pickAniListTitle(titles, preferredLang = 'romaji', fallbackTitle = '') {
  const cleanFallback = cleanSeriesTitle(fallbackTitle || '');
  if (!titles || typeof titles !== 'object') {
    return cleanFallback;
  }
  const romaji = typeof titles.romaji === 'string' ? titles.romaji.trim() : '';
  const english = typeof titles.english === 'string' ? titles.english.trim() : '';
  const nativeTitle = typeof titles.native === 'string' ? titles.native.trim() : '';
  const lang = ALLOWED_ANILIST_TITLE_LANGS.has(preferredLang) ? preferredLang : 'romaji';

  if (lang === 'native') {
    return nativeTitle || romaji || english || cleanFallback;
  }
  if (lang === 'english') {
    return english || romaji || nativeTitle || cleanFallback;
  }
  return romaji || english || nativeTitle || cleanFallback;
}

function buildAniListSearchCandidates(rawTitle) {
  const base = cleanSeriesTitle(String(rawTitle || ''))
    .replace(/\((?:sub|dub|uncensored|tv)\)/gi, '')
    .replace(/\[(?:sub|dub|uncensored)\]/gi, '')
    .replace(/(?:\.\.\.+|…)+$/g, '')
    .replace(/\s*["'([{\u201c\u2018][^"')\]}\u201d\u2019]*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!base) return [];

  const candidates = [base];
  const sepIdx = base.search(/\s*(?:\.:|:|\s+[-–—~]\s+)/);
  if (sepIdx >= 4) {
    const prefix = base.slice(0, sepIdx).replace(/[.:]+$/, '').trim();
    if (prefix.length >= 4 && prefix.toLowerCase() !== base.toLowerCase()) {
      candidates.push(prefix);
    }
  }
  const words = base.split(/\s+/).filter(Boolean);
  if (words.length > 6) {
    candidates.push(words.slice(0, 6).join(' ').replace(/[,.:;!?]+$/, ''));
  }
  return Array.from(new Set(candidates.filter(Boolean)));
}

function syncMediaPresentation(media, settings) {
  if (!media) return media;
  const rawTitle = cleanSeriesTitle(media.rawTitle || media.title || '', media.siteName || '');
  const allowAutoTitle = settings?.autoFetchTitle !== false;
  const lang = ALLOWED_ANILIST_TITLE_LANGS.has(settings?.anilistTitleLanguage)
    ? settings.anilistTitleLanguage
    : 'romaji';

  let displayTitle = rawTitle;
  if (allowAutoTitle && isAnimeLikelyMedia({ ...media, title: rawTitle }) && media.anilistTitles) {
    displayTitle = pickAniListTitle(media.anilistTitles, lang, rawTitle) || rawTitle;
  }

  const candidateSeriesTitles = [
    media.rawTitle,
    rawTitle,
    displayTitle,
    media.anilistTitles?.romaji,
    media.anilistTitles?.english,
    media.anilistTitles?.native,
    ...(Array.isArray(media.anilistSynonyms) ? media.anilistSynonyms : []),
  ].filter(Boolean);

  const rawEpTitle =
    media.rawEpisodeTitle !== undefined ? media.rawEpisodeTitle : media.episodeTitle || '';
  const displayEpTitle = cleanEpisodeTitle(rawEpTitle, media.episode || '', candidateSeriesTitles);

  media.rawTitle = rawTitle;
  media.title = displayTitle;
  media.rawEpisodeTitle = rawEpTitle;
  media.episodeTitle = displayEpTitle;
  return media;
}

async function fetchMediaMetadataFromAniList(rawTitle) {
  const candidates = buildAniListSearchCandidates(rawTitle);
  if (candidates.length === 0) return null;

  const cacheKey = candidates[0].toLowerCase();
  if (memoryAniListMetaCache.has(cacheKey)) {
    return memoryAniListMetaCache.get(cacheKey);
  }

  try {
    const { anilistMetaCache = {} } = await chrome.storage.local.get('anilistMetaCache');
    if (anilistMetaCache[cacheKey]) {
      memoryAniListMetaCache.set(cacheKey, anilistMetaCache[cacheKey]);
      return anilistMetaCache[cacheKey];
    }
  } catch {
    // Ignore
  }

  const query = `
    query ($search: String) {
      Media(search: $search, type: ANIME, sort: SEARCH_MATCH) {
        title {
          romaji
          english
          native
        }
        synonyms
        coverImage {
          extraLarge
          large
        }
      }
    }
  `;

  let allRequestsOk = true;
  for (const searchTerm of candidates) {
    try {
      const res = await fetch(ANILIST_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          query,
          variables: { search: searchTerm },
        }),
      });

      if (!res.ok) {
        allRequestsOk = false;
        continue;
      }
      const json = await res.json();
      const mediaObj = json?.data?.Media;
      if (!mediaObj) continue;

      const meta = {
        titles: {
          romaji: mediaObj.title?.romaji || '',
          english: mediaObj.title?.english || '',
          native: mediaObj.title?.native || '',
        },
        synonyms: Array.isArray(mediaObj.synonyms) ? mediaObj.synonyms.slice(0, 8) : [],
        coverUrl: mediaObj.coverImage?.extraLarge || mediaObj.coverImage?.large || '',
      };

      memoryAniListMetaCache.set(cacheKey, meta);
      if (meta.coverUrl) {
        memoryCoverCache.set(cacheKey, meta.coverUrl);
      }
      try {
        const { anilistMetaCache = {} } = await chrome.storage.local.get('anilistMetaCache');
        const keys = Object.keys(anilistMetaCache);
        if (keys.length > 80) delete anilistMetaCache[keys[0]];
        anilistMetaCache[cacheKey] = meta;
        await chrome.storage.local.set({ anilistMetaCache });
      } catch {
        // Ignore
      }
      return meta;
    } catch {
      allRequestsOk = false;
    }
  }

  if (allRequestsOk) {
    memoryAniListMetaCache.set(cacheKey, null);
  }
  return null;
}

async function fetchMediaCoverFromAniList(rawTitle) {
  const meta = await fetchMediaMetadataFromAniList(rawTitle);
  return meta?.coverUrl || '';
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
  if (!settings.legalConsentAccepted) {
    setStatus({
      state: 'disconnected',
      message: 'Accept Terms & Privacy to start',
      user: null,
    });
    return;
  }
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

function formatHostnameAsSiteName(rawHost) {
  let clean = String(rawHost || '')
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

function inferSiteNameFromUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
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

const ANIME_LIKELY_HOST_REGEX =
  /(?:reanime|hianime|aniwatch|zoro\.to|kaido\.to|crunchyroll|animekai|anikai|miruro|9anime|aniwave|gogoanime|anitaku|animepahe|kickassanime|kaa\.|allanime|yugenanime|aniworld|anix|anilist|myanimelist|kitsu\.app|kitsu\.io|anidb|livechart|hidive|wakanim|anime-planet|animetosho|nyaa)/i;
const ANIME_STRICT_KEYWORD_REGEX =
  /\b(?:anime|ova|ona|crunchyroll|simulcast|anilist|myanimelist|eng\s*sub|sub\s*ita|ger\s*sub)\b|\/anime\//i;
const NON_ANIME_GENERAL_HOST_REGEX =
  /(?:youtube\.com|youtu\.be|twitch\.tv|netflix\.com|hulu\.com|primevideo\.com|amazon\.[a-z.]+|max\.com|hbomax\.com|disneyplus\.com|peacocktv\.com|paramountplus\.com|tv\.apple\.com|plex\.tv|udemy\.com|coursera\.org|edx\.org|khanacademy\.org|ted\.com|vimeo\.com|dailymotion\.com|kick\.com|rumble\.com|odysee\.com|nebula\.tv|floatplane\.com|dropout\.tv|patreon\.com|bbc\.co\.uk|bbc\.com|itv\.com|channel4\.com|viki\.com|iq\.com|wetv\.vip|viu\.com|tiktok\.com|instagram\.com|facebook\.com|reddit\.com|twitter\.com|x\.com|spotify\.com|soundcloud\.com|music\.youtube\.com|bandcamp\.com|deezer\.com|tidal\.com|audiomack\.com|mixcloud\.com|pandora\.com|bilibili\.tv)/i;

function isAnimeLikelyMedia(media) {
  if (!media || media.mediaType === 'audio' || (media.isBrowsing && !media.hasVideo)) return false;
  let host = '';
  let pathname = '';
  try {
    if (media.pageUrl) {
      const parsed = new URL(media.pageUrl);
      host = parsed.hostname.toLowerCase();
      pathname = parsed.pathname.toLowerCase();
    }
  } catch {
    host = '';
    pathname = '';
  }

  if (host && ANIME_LIKELY_HOST_REGEX.test(host)) {
    return true;
  }

  const combinedText = `${media.title || ''} ${media.episodeTitle || ''} ${pathname} ${media.pageUrl || ''}`;
  if (host && NON_ANIME_GENERAL_HOST_REGEX.test(host)) {
    return ANIME_STRICT_KEYWORD_REGEX.test(combinedText);
  }

  if (ANIME_STRICT_KEYWORD_REGEX.test(combinedText)) {
    return true;
  }

  return false;
}

function resolveWireActivityName({
  customName = '',
  fallbackSite = '',
  fallbackTitle = '',
  defaultFallback = '\u2800',
} = {}) {
  // Discord Gateway Op 3 enforces min_length: 1 on activity.name. Keep user's explicit
  // activity name when provided; use invisible Braille blank (\u2800) when left empty or
  // platform-locked so "Represence" is never injected as the activity title.
  const explicit = typeof customName === 'string' ? customName.trim() : '';
  if (explicit) return truncateText(explicit, 128);
  const site = typeof fallbackSite === 'string' ? fallbackSite.trim() : '';
  if (site) return truncateText(site, 128);
  const title = typeof fallbackTitle === 'string' ? fallbackTitle.trim() : '';
  if (title) return truncateText(title, 128);
  return defaultFallback;
}

function resolveAutoActivityType(settings, media) {
  const modePref = ALLOWED_AUTO_ACTIVITY_TYPES.has(settings?.autoActivityType)
    ? settings.autoActivityType
    : 'auto';
  if (modePref === 'listening') return 2;
  if (modePref === 'watching') return 3;
  return media?.mediaType === 'audio' ? 2 : 3;
}

async function buildAutoPresenceActivity(settings) {
  if (!activeTrackedTabId || !tabMediaMap.has(activeTrackedTabId)) {
    return null;
  }

  const media = tabMediaMap.get(activeTrackedTabId);
  if (!media) {
    return null;
  }

  let userAppId = (settings.applicationId || DEFAULT_APP_ID).trim();
  const token = (settings.token || '').trim();
  if (!userAppId && token) {
    const provisioned = await ensurePersonalDiscordApplicationId(token);
    if (provisioned.ok && provisioned.applicationId) {
      userAppId = provisioned.applicationId;
    }
  }
  const platform = ALLOWED_PLATFORMS.has(settings.autoActivityPlatform)
    ? settings.autoActivityPlatform
    : '';
  const customHeader = (settings.autoActivityName || '').trim();
  const detectedSite = (media.siteName || inferSiteNameFromUrl(media.pageUrl) || '').trim();

  // Ensure AniList metadata (title language preference & fallback cover) is fetched for anime
  const rawQueryKey = cleanSeriesTitle(
    media.rawTitle || media.title || '',
    detectedSite
  ).toLowerCase();
  const isAnime = isAnimeLikelyMedia(media);
  const allowAniListTitle = settings.autoFetchTitle !== false && isAnime;
  const allowAniListCover = settings.autoFetchCover !== false && isAnime;

  if (rawQueryKey && isAnime && (allowAniListTitle || allowAniListCover)) {
    if (media.anilistFetchedFor !== rawQueryKey) {
      const anilistMeta = await fetchMediaMetadataFromAniList(media.rawTitle || media.title);
      media.anilistFetchedFor = rawQueryKey;
      if (anilistMeta) {
        media.anilistTitles = anilistMeta.titles;
        media.anilistSynonyms = anilistMeta.synonyms;
        media.anilistCoverUrl = anilistMeta.coverUrl || '';
      }
    }
  }

  syncMediaPresentation(media, settings);
  tabMediaMap.set(activeTrackedTabId, media);
  setStatus({ activeMedia: media });

  const trackedTabSnapshot = activeTrackedTabId;
  const mediaSnapshotUrl = media.pageUrl;
  const wireActivityName = resolveWireActivityName({
    customName: customHeader,
    fallbackSite: detectedSite,
    fallbackTitle: media.title || '',
    defaultFallback: 'Browser Media',
  });
  const autoActivityType = resolveAutoActivityType(settings, media);

  const customWatchUrl = sanitizePublicUrl(settings.watchLinkUrl);
  const activeMediaUrl = sanitizePublicUrl(media.pageUrl);
  const resolvedWatchUrl =
    settings.watchLinkEnabled !== false ? customWatchUrl || activeMediaUrl : '';
  const showWatchBtn = Boolean(resolvedWatchUrl && settings.showWatchButton !== false);
  const linkTitle = Boolean(resolvedWatchUrl && settings.linkMediaTitle !== false);
  const linkCover = Boolean(resolvedWatchUrl && settings.linkCoverImage !== false);
  const watchBtnLabel = truncateText(
    (settings.watchButtonLabel || 'Watch Together').trim() || 'Watch Together',
    32
  );

  // Non-playback browsing status (main/catalog pages)
  if (media.isBrowsing && !media.hasVideo) {
    if (!settings.showBrowsingStatus) {
      return null;
    }

    const browseVerbText = autoActivityType === 2 ? 'listen to' : 'watch';
    const browseActivity = {
      name: wireActivityName,
      type: 0, // Non-watching browsing status
      details: 'Browsing catalog',
      ...(linkTitle && activeMediaUrl ? { details_url: activeMediaUrl } : {}),
      state: truncateText(
        detectedSite
          ? `Looking for something to ${browseVerbText} on ${detectedSite}`
          : `Looking for something to ${browseVerbText}`,
        128
      ),
    };

    if (platform) {
      browseActivity.platform = platform;
    }

    if (userAppId) {
      browseActivity.application_id = userAppId;
      const onBrowseLogoLate = () => {
        if (activeTrackedTabId === trackedTabSnapshot) {
          schedulePresenceSync(true);
        }
      };
      const browseLogoCandidates = buildMergedTabLogoCandidates(
        [media.coverUrl, media.tabLogoUrl, ...(media.tabLogoCandidates || [])],
        media.tabFaviconUrl,
        media.pageUrl
      );
      const resolvedTabBrowse = await resolveFirstTabLogoAssetFast(
        browseLogoCandidates,
        userAppId,
        token,
        450,
        onBrowseLogoLate
      );
      let browseLogoAsset = resolvedTabBrowse?.mpAsset;
      if (resolvedTabBrowse?.sourceUrl && resolvedTabBrowse.sourceUrl !== media.coverUrl) {
        media.coverUrl = resolvedTabBrowse.sourceUrl;
        tabMediaMap.set(activeTrackedTabId, media);
        setStatus({ activeMedia: media });
      }
      if (!browseLogoAsset) {
        browseLogoAsset = await resolveExternalAssetFast(
          REPRESENCE_FALLBACK_LOGO_URL,
          userAppId,
          token,
          300,
          onBrowseLogoLate
        );
      }
      if (browseLogoAsset) {
        browseActivity.assets = {
          large_image: browseLogoAsset,
          ...(wireActivityName ? { large_text: truncateText(wireActivityName, 128) } : {}),
          ...(linkCover && activeMediaUrl ? { large_url: activeMediaUrl } : {}),
        };
      }
      if (activeMediaUrl && settings.showWatchButton !== false) {
        browseActivity.buttons = ['Open Page'];
        browseActivity.metadata = { button_urls: [activeMediaUrl] };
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
    name: wireActivityName,
    type: autoActivityType, // Listening to (2) vs Watching (3)
    details: truncateText(media.title, 128),
    ...(linkTitle ? { details_url: resolvedWatchUrl } : {}),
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

  // External cover art resolution (AniList fallback + Represence logo fallback instead of Discord '?')
  let coverUrl = media.coverUrl || '';
  if (allowAniListCover && isLowQualityOrGenericCover(coverUrl)) {
    const fetchedCover =
      media.anilistCoverUrl || (await fetchMediaCoverFromAniList(media.rawTitle || media.title));
    if (fetchedCover) {
      coverUrl = fetchedCover;
      media.coverUrl = fetchedCover;
      tabMediaMap.set(activeTrackedTabId, media);
      setStatus({ activeMedia: media });
    }
  }

  const onCoverResolvedLate = () => {
    const cur = tabMediaMap.get(trackedTabSnapshot);
    if (activeTrackedTabId === trackedTabSnapshot && cur && cur.pageUrl === mediaSnapshotUrl) {
      schedulePresenceSync(true);
    }
  };

  let resolvedLarge = undefined;
  if (coverUrl && userAppId) {
    resolvedLarge = await resolveExternalAssetFast(coverUrl, userAppId, token, 450, onCoverResolvedLate);
    if (!resolvedLarge && allowAniListCover) {
      const fallbackCover =
        media.anilistCoverUrl || (await fetchMediaCoverFromAniList(media.rawTitle || media.title));
      if (fallbackCover && fallbackCover !== coverUrl) {
        resolvedLarge = await resolveExternalAssetFast(fallbackCover, userAppId, token, 450, onCoverResolvedLate);
        if (resolvedLarge) {
          coverUrl = fallbackCover;
          media.coverUrl = fallbackCover;
          tabMediaMap.set(activeTrackedTabId, media);
          setStatus({ activeMedia: media });
        }
      }
    }
  }

  if (!resolvedLarge && userAppId) {
    const tabLogoCandidates = buildMergedTabLogoCandidates(
      [media.tabLogoUrl, ...(media.tabLogoCandidates || [])],
      media.tabFaviconUrl,
      media.pageUrl
    );
    const resolvedTabLogo = await resolveFirstTabLogoAssetFast(
      tabLogoCandidates,
      userAppId,
      token,
      450,
      onCoverResolvedLate
    );
    if (resolvedTabLogo?.mpAsset) {
      resolvedLarge = resolvedTabLogo.mpAsset;
      if (!coverUrl && resolvedTabLogo.sourceUrl) {
        coverUrl = resolvedTabLogo.sourceUrl;
        media.coverUrl = resolvedTabLogo.sourceUrl;
        tabMediaMap.set(activeTrackedTabId, media);
        setStatus({ activeMedia: media });
      }
    }
  }

  if (userAppId && !resolvedLarge) {
    resolvedLarge = await resolveExternalAssetFast(REPRESENCE_FALLBACK_LOGO_URL, userAppId, token, 300);
  }

  if (userAppId) {
    activity.application_id = userAppId;
  }

  if (userAppId && resolvedLarge) {
    activity.assets = {
      large_image: resolvedLarge,
      ...(media.title ? { large_text: truncateText(media.title, 128) } : {}),
      ...(linkCover ? { large_url: resolvedWatchUrl } : {}),
    };
  }

  if (userAppId && showWatchBtn) {
    activity.buttons = [watchBtnLabel];
    activity.metadata = {
      button_urls: [resolvedWatchUrl],
    };
  }

  return activity;
}

async function buildCustomActivity(settings) {
  const custom = settings.customPresence || DEFAULT_CUSTOM_PRESENCE;
  let userAppId = (settings.applicationId || DEFAULT_APP_ID).trim();
  const token = (settings.token || '').trim();
  if (!userAppId && token) {
    const provisioned = await ensurePersonalDiscordApplicationId(token);
    if (provisioned.ok && provisioned.applicationId) {
      userAppId = provisioned.applicationId;
    }
  }
  const rawType = Number(custom.type ?? 3);
  const type = [0, 1, 2, 3, 5].includes(rawType) ? rawType : 3;

  const platform =
    custom.platform && ALLOWED_PLATFORMS.has(custom.platform) ? custom.platform : '';
  const isNameLocked = type === 0 && Boolean(platform);
  const detailsText = custom.details?.trim() ? truncateText(custom.details, 128) : '';
  const safeDetailsUrl = sanitizePublicUrl(custom.detailsUrl);
  const stateText = custom.state?.trim() ? truncateText(custom.state, 128) : '';
  const safeStateUrl = sanitizePublicUrl(custom.stateUrl);
  const wireName = resolveWireActivityName({
    customName: isNameLocked ? '' : custom.name,
    fallbackSite: '',
    fallbackTitle: '',
    defaultFallback: '\u2800',
  });

  const activity = {
    name: wireName,
    type,
  };

  if (platform) {
    activity.platform = platform;
  }

  if (type === 1) {
    const safeStreamUrl = sanitizePublicUrl(custom.streamUrl);
    if (safeStreamUrl) {
      activity.url = safeStreamUrl;
    }
  }

  // Discord Gateway Op 3 promotes activity.name into Line 1 (and shifts state up) if
  // details is omitted or empty whitespace. Send an invisible Braille Blank ('\u2800')
  // when Line 1 is intentionally left empty so every field stays in its own slot.
  if (detailsText) {
    activity.details = detailsText;
    if (safeDetailsUrl) {
      activity.details_url = safeDetailsUrl;
    }
  } else {
    activity.details = '\u2800';
  }
  if (stateText) {
    activity.state = stateText;
    if (safeStateUrl) {
      activity.state_url = safeStateUrl;
    }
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
  if (custom.largeImageUrl?.trim() && userAppId) {
    resolvedLarge = await resolveExternalAsset(custom.largeImageUrl, userAppId, token);
  }
  if (!resolvedLarge && userAppId) {
    resolvedLarge = await resolveExternalAsset(REPRESENCE_FALLBACK_LOGO_URL, userAppId, token);
  }
  let resolvedSmall = undefined;
  if (custom.smallImageUrl?.trim() && userAppId) {
    resolvedSmall = await resolveExternalAsset(custom.smallImageUrl, userAppId, token);
  }

  if (userAppId) {
    activity.application_id = userAppId;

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
  const myGen = ++syncGeneration;
  const settings = await getSettings();
  if (myGen !== syncGeneration) return;

  if (!settings.legalConsentAccepted || !settings.enabled || !settings.token) {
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
  if (myGen !== syncGeneration || wsReadyState !== WebSocket.OPEN) {
    return;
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
  }, 100);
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
    const isRootOrHome = /^\/(?:|home|index(?:\.[a-z0-9]+)?)\/?$/i.test(p);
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

function isSameLogicalMediaUrl(urlA, urlB) {
  if (!urlA || !urlB) return false;
  try {
    const a = new URL(urlA);
    const b = new URL(urlB);
    if (a.origin !== b.origin) return false;
    if (/(youtube\.com|youtu\.be)$/i.test(a.hostname)) {
      const va = a.searchParams.get('v') || '';
      const vb = b.searchParams.get('v') || '';
      if (va || vb) {
        return a.pathname === b.pathname && va === vb;
      }
    }
    return a.pathname === b.pathname && a.search === b.search;
  } catch {
    return urlA === urlB;
  }
}

function isTabUrlAllowed(rawUrl, scraper, media = null) {
  if (!rawUrl || typeof rawUrl !== 'string') return true;
  if (!/^https?:\/\//i.test(rawUrl)) return false;

  const filterBlocklist = scraper?.filterBlocklist !== false;
  const detectAllSites =
    typeof scraper?.detectAllSites === 'boolean'
      ? scraper.detectAllSites
      : scraper?.domainMode === 'all' || scraper?.domainMode === 'blocklist';
  const allowList = (scraper?.allowlistDomains || scraper?.domains || []).filter(Boolean);
  const blockList = (scraper?.blocklistDomains || []).filter(Boolean);
  const excludeHomeDomains = (scraper?.excludeHomeDomains || []).filter(Boolean);

  if (filterBlocklist && blockList.some((p) => matchesDomainPattern(rawUrl, p))) {
    return false;
  }

  let isYtmActivePlayback = false;
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    if (
      host === 'music.youtube.com' &&
      media &&
      media.mediaType === 'audio' &&
      (media.hasVideo || (!media.isBrowsing && media.title))
    ) {
      isYtmActivePlayback = true;
    }
  } catch {
    isYtmActivePlayback = false;
  }

  if (isHomePageUrl(rawUrl) && !isYtmActivePlayback) {
    if (scraper?.excludeHomeTabs) {
      return false;
    }
    if (excludeHomeDomains.some((p) => matchesDomainPattern(rawUrl, p))) {
      return false;
    }
  }

  if (detectAllSites) {
    return true;
  }
  return allowList.some((p) => matchesDomainPattern(rawUrl, p));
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
    const backgroundScans = tabs
      .filter((tab) => tab.id && tab.id !== active?.id)
      .map((tab) => scanTabMedia(tab.id, tab.url));
    if (backgroundScans.length > 0) {
      await Promise.allSettled(backgroundScans);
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

function isExtensionOptionsUrl(url) {
  if (typeof url !== 'string' || !url) return false;
  const base = chrome.runtime.getURL('options.html');
  return url === base || url.startsWith(`${base}?`) || url.startsWith(`${base}#`);
}

async function queryOpenOptionsTabs() {
  try {
    const base = chrome.runtime.getURL('options.html');
    const tabs = await chrome.tabs.query({ url: [`${base}`, `${base}*`] });
    return Array.isArray(tabs) ? tabs : [];
  } catch {
    return [];
  }
}

async function syncOpenOptionsMonitor({ explicitUrl = '' } = {}) {
  if (clearOptionsMonitorTimer) {
    clearTimeout(clearOptionsMonitorTimer);
    clearOptionsMonitorTimer = null;
  }
  const tabs = await queryOpenOptionsTabs();
  const preferred = tabs.find((t) => t.active) || tabs[0];
  const resolvedUrl =
    preferred?.url && isExtensionOptionsUrl(preferred.url)
      ? preferred.url
      : isExtensionOptionsUrl(explicitUrl)
      ? explicitUrl
      : '';

  if (resolvedUrl) {
    await chrome.storage.local
      .set({
        openOptionsMonitor: {
          url: resolvedUrl,
          active: Boolean(preferred?.active ?? true),
          updatedAt: Date.now(),
        },
      })
      .catch(() => {});
    return resolvedUrl;
  }
  return '';
}

function scheduleOptionsMonitorClearIfClosed() {
  if (isExtensionReloadPending) return;
  if (clearOptionsMonitorTimer) clearTimeout(clearOptionsMonitorTimer);
  clearOptionsMonitorTimer = setTimeout(async () => {
    clearOptionsMonitorTimer = null;
    if (isExtensionReloadPending) return;
    const tabs = await queryOpenOptionsTabs();
    if (tabs.length === 0) {
      await chrome.storage.local.remove(['openOptionsMonitor']).catch(() => {});
    }
  }, 1500);
}

async function saveReopenOptionsStateForReload(explicitUrl = '') {
  isExtensionReloadPending = true;
  if (clearOptionsMonitorTimer) {
    clearTimeout(clearOptionsMonitorTimer);
    clearOptionsMonitorTimer = null;
  }
  const tabs = await queryOpenOptionsTabs();
  const preferred = tabs.find((t) => t.active) || tabs[0];
  const resolvedUrl =
    preferred?.url && isExtensionOptionsUrl(preferred.url)
      ? preferred.url
      : isExtensionOptionsUrl(explicitUrl)
      ? explicitUrl
      : '';

  if (resolvedUrl) {
    const payload = {
      url: resolvedUrl,
      active: true,
      ts: Date.now(),
    };
    await chrome.storage.local
      .set({
        reopenOptionsOnBoot: payload,
        openOptionsMonitor: {
          url: resolvedUrl,
          active: true,
          updatedAt: Date.now(),
        },
      })
      .catch(() => {});
  } else {
    const { openOptionsMonitor } = await chrome.storage.local
      .get(['openOptionsMonitor'])
      .catch(() => ({}));
    if (openOptionsMonitor?.url && Date.now() - Number(openOptionsMonitor.updatedAt || 0) < 30000) {
      await chrome.storage.local
        .set({
          reopenOptionsOnBoot: {
            url: openOptionsMonitor.url,
            active: Boolean(openOptionsMonitor.active ?? true),
            ts: Date.now(),
          },
        })
        .catch(() => {});
    }
  }
}

async function handlePostUpdateAndReopen({ reason = '', previousVersion = '' } = {}) {
  handledBootReopen = true;
  const currentVersion = chrome.runtime.getManifest().version;
  const stored = await chrome.storage.local
    .get([
      'reopenOptionsOnBoot',
      'openOptionsMonitor',
      'lastInstalledVersion',
      'unseenChangelogVersion',
      'lastChangelogMeta',
    ])
    .catch(() => ({}));

  const prevVer = String(previousVersion || stored.lastInstalledVersion || '').trim();
  const isVersionUpdate =
    Boolean(prevVer && prevVer !== currentVersion) &&
    (reason === 'update' || Boolean(stored.lastInstalledVersion));

  const storagePatch = {};
  if (stored.lastInstalledVersion !== currentVersion) {
    storagePatch.lastInstalledVersion = currentVersion;
  }
  if (isVersionUpdate) {
    storagePatch.unseenChangelogVersion = currentVersion;
    storagePatch.lastChangelogMeta = {
      version: currentVersion,
      previousVersion: prevVer,
      updatedAt: Date.now(),
    };
  }
  if (Object.keys(storagePatch).length > 0) {
    await chrome.storage.local.set(storagePatch).catch(() => {});
  }

  const bootState = stored.reopenOptionsOnBoot;
  const monitorState = stored.openOptionsMonitor;
  const hasRecentBootReopen =
    bootState?.url &&
    isExtensionOptionsUrl(bootState.url) &&
    Date.now() - Number(bootState.ts || 0) < 120000;
  const hasUpdateMonitor =
    reason === 'update' &&
    monitorState?.url &&
    isExtensionOptionsUrl(monitorState.url) &&
    Date.now() - Number(monitorState.updatedAt || 0) < 12 * 60 * 60 * 1000;

  if (bootState) {
    await chrome.storage.local.remove(['reopenOptionsOnBoot']).catch(() => {});
  }

  if (hasRecentBootReopen || hasUpdateMonitor) {
    const reopenUrl = hasRecentBootReopen ? bootState.url : monitorState.url;
    setTimeout(async () => {
      try {
        const existingTabs = await queryOpenOptionsTabs();
        if (existingTabs.length === 0) {
          await chrome.tabs.create({ url: reopenUrl, active: true });
        }
      } catch {
        // Ignore reopen tab error
      }
    }, 220);
  }
}

async function readBundledChangelog() {
  try {
    const url = chrome.runtime.getURL('changelog.json');
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return { releases: [] };
    const parsed = await res.json();
    const releases = Array.isArray(parsed?.releases) ? parsed.releases : [];
    return { releases };
  } catch {
    return { releases: [] };
  }
}

function parseMarkdownReleaseNotesToSections(markdownBody) {
  const lines = String(markdownBody || '').split(/\r?\n/);
  const sections = [];
  let currentHeading = 'Changes';
  let currentItems = [];

  const flush = () => {
    if (currentItems.length > 0) {
      sections.push({ heading: currentHeading, items: currentItems });
      currentItems = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^###\s*Manual Install/i.test(line)) break;
    const headingMatch = line.match(/^#{2,4}\s+(.+)$/);
    if (headingMatch) {
      flush();
      currentHeading = headingMatch[1].replace(/\*\*/g, '').trim() || 'Changes';
      continue;
    }
    const bulletMatch = line.match(/^[-*]\s+(.+)$/);
    if (bulletMatch) {
      const cleaned = bulletMatch[1]
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .trim();
      if (cleaned) currentItems.push(cleaned);
    }
  }
  flush();
  return sections;
}

async function loadExtensionChangelog({ forceRefresh = false } = {}) {
  const currentVersion = chrome.runtime.getManifest().version;
  const stored = await chrome.storage.local
    .get(['unseenChangelogVersion', 'lastChangelogMeta'])
    .catch(() => ({}));
  const bundled = await readBundledChangelog();
  const byVersion = new Map();

  for (const rel of bundled.releases) {
    if (!rel?.version) continue;
    const cleanVer = String(rel.version).replace(/^v/i, '').trim();
    byVersion.set(cleanVer, {
      version: cleanVer,
      date: String(rel.date || ''),
      title: String(rel.title || `Release v${cleanVer}`),
      sections: Array.isArray(rel.sections) ? rel.sections : [],
      source: 'bundled',
    });
  }

  const now = Date.now();
  if (!forceRefresh && cachedChangelogData && now - cachedChangelogFetchedAt < 10 * 60 * 1000) {
    for (const ghRel of cachedChangelogData) {
      if (ghRel?.version && !byVersion.has(ghRel.version)) {
        byVersion.set(ghRel.version, ghRel);
      }
    }
  } else {
    try {
      const res = await fetch(
        `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases?per_page=20`,
        {
          headers: {
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
          },
          cache: 'no-store',
        }
      );
      if (res.ok) {
        const ghList = await res.json();
        const parsedGh = [];
        if (Array.isArray(ghList)) {
          for (const rel of ghList) {
            if (!rel || rel.draft || !rel.tag_name) continue;
            const cleanVer = String(rel.tag_name).replace(/^v/i, '').trim();
            if (!isStrictSemverVersion(cleanVer)) continue;
            const sections = parseMarkdownReleaseNotesToSections(rel.body);
            const entry = {
              version: cleanVer,
              date: rel.published_at ? String(rel.published_at).slice(0, 10) : '',
              title: String(rel.name || `Represence v${cleanVer}`).replace(/^Represence\s+/i, ''),
              sections:
                sections.length > 0
                  ? sections
                  : [
                      {
                        heading: 'Release',
                        items: [`Updated Represence extension to v${cleanVer}.`],
                      },
                    ],
              source: 'github',
            };
            parsedGh.push(entry);
            if (!byVersion.has(cleanVer)) {
              byVersion.set(cleanVer, entry);
            }
          }
        }
        cachedChangelogData = parsedGh;
        cachedChangelogFetchedAt = now;
      }
    } catch {
      // Offline / rate-limited fallback uses bundled changelog.json cleanly
    }
  }

  if (!byVersion.has(currentVersion)) {
    byVersion.set(currentVersion, {
      version: currentVersion,
      date: '',
      title: `Represence v${currentVersion}`,
      sections: [
        {
          heading: 'Updated',
          items: [`Installed Represence v${currentVersion}.`],
        },
      ],
      source: 'local',
    });
  }

  const releases = Array.from(byVersion.values()).sort((a, b) =>
    compareVersionsDesc(a.version, b.version)
  );

  return {
    ok: true,
    currentVersion,
    unseenChangelogVersion:
      typeof stored.unseenChangelogVersion === 'string' ? stored.unseenChangelogVersion : '',
    lastChangelogMeta: stored.lastChangelogMeta || null,
    releases,
  };
}

chrome.runtime.onInstalled.addListener(async (details) => {
  const isFreshInstall = details?.reason === 'install';
  await saveInitialDefaults({ isFreshInstall });
  await handlePostUpdateAndReopen({
    reason: details?.reason || '',
    previousVersion: details?.previousVersion || '',
  });
  await initActionIconFromStorage();
  resetRuntimeMediaState();
  const settings = await getSettings();
  chrome.alarms.create(UPDATE_CHECK_ALARM, { periodInMinutes: 60 });
  if (!settings.legalConsentAccepted) {
    setStatus({
      state: 'disconnected',
      message: 'Accept Terms & Privacy to start',
      user: null,
    });
    if (isFreshInstall) {
      chrome.tabs
        .create({ url: chrome.runtime.getURL('options.html?onboarding=1'), active: true })
        .catch(() => {});
    }
  } else {
    await scanOpenTabs();
    if (settings.enabled && settings.autoConnect && !settings.manuallyDisconnected && settings.token) {
      connectGateway();
    }
  }
  ensureThemeSyncFromOffscreen({ forcePoll: true }).catch(() => {});
  setTimeout(() => {
    maybeCheckForUpdateNotification({ force: true }).catch(() => {});
  }, 5000);
});

chrome.runtime.onStartup.addListener(async () => {
  await saveInitialDefaults();
  if (!handledBootReopen) {
    await handlePostUpdateAndReopen({ reason: 'startup' });
  }
  await initActionIconFromStorage();
  resetRuntimeMediaState();
  const settings = await getSettings();
  chrome.alarms.create(UPDATE_CHECK_ALARM, { periodInMinutes: 60 });
  if (!settings.legalConsentAccepted) {
    setStatus({
      state: 'disconnected',
      message: 'Accept Terms & Privacy to start',
      user: null,
    });
  } else {
    await scanOpenTabs();
    if (settings.enabled && settings.autoConnect && !settings.manuallyDisconnected && settings.token) {
      connectGateway();
    }
  }
  ensureThemeSyncFromOffscreen({ forcePoll: true }).catch(() => {});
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
  if (
    !settings.legalConsentAccepted ||
    !settings.enabled ||
    !settings.token ||
    settings.manuallyDisconnected ||
    intentionalDisconnect
  ) {
    return;
  }
  const state = await syncSocketStateFromOffscreen();
  if (state === WebSocket.CLOSED || state === WebSocket.CLOSING) {
    connectGateway({ resume: Boolean(sessionId && resumeGatewayUrl) });
  } else if (state === WebSocket.OPEN) {
    sendHeartbeat();
  }
});

if (chrome.windows?.onFocusChanged) {
  chrome.windows.onFocusChanged.addListener((windowId) => {
    if (windowId === chrome.windows.WINDOW_ID_NONE) return;
    ensureThemeSyncFromOffscreen({ forcePoll: true }).catch(() => {});
  });
}

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try {
    if (cachedActionIconImageData) {
      applyActionIconToOpenTabs(cachedActionIconImageData, tabId).catch(() => {});
    } else {
      initActionIconFromStorage().catch(() => {});
    }
    ensureThemeSyncFromOffscreen({ forcePoll: true }).catch(() => {});
    const settings = await getSettings();
    if (!settings.legalConsentAccepted) return;
    const tab = await chrome.tabs.get(tabId);
    if (tabMediaMap.has(tabId)) {
      const media = tabMediaMap.get(tabId);
      const hiddenByPause = Boolean(media?.hasVideo && media?.isPaused && settings.clearOnPause);
      if (
        (media?.title || media?.isBrowsing) &&
        !hiddenByPause &&
        isTabUrlAllowed(media.pageUrl || tab?.url, settings.scraper, media)
      ) {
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

chrome.tabs.onCreated.addListener((tab) => {
  if (tab?.url && isExtensionOptionsUrl(tab.url)) {
    syncOpenOptionsMonitor({ explicitUrl: tab.url }).catch(() => {});
  }
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (tab?.url && isExtensionOptionsUrl(tab.url)) {
    syncOpenOptionsMonitor({ explicitUrl: tab.url }).catch(() => {});
  }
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

  if (changeInfo.favIconUrl && tabMediaMap.has(tabId)) {
    const existing = tabMediaMap.get(tabId);
    const safeFav = sanitizePublicUrl(changeInfo.favIconUrl);
    if (existing && safeFav && existing.tabFaviconUrl !== safeFav) {
      const nextCandidates = buildMergedTabLogoCandidates(
        existing.tabLogoCandidates || [],
        safeFav,
        existing.pageUrl
      );
      const nextPrimaryLogo = nextCandidates[0] || safeFav;
      const updated = {
        ...existing,
        tabFaviconUrl: safeFav,
        tabLogoCandidates: nextCandidates,
        tabLogoUrl: nextPrimaryLogo,
        ...((existing.isBrowsing && !existing.hasVideo) || !existing.coverUrl
          ? { coverUrl: nextPrimaryLogo }
          : {}),
      };
      tabMediaMap.set(tabId, updated);
      if (activeTrackedTabId === tabId) {
        setStatus({ activeMedia: updated });
        schedulePresenceSync(true);
      }
    }
  }

  if (changeInfo.status === 'complete' && tab?.url && /^https?:\/\//i.test(tab.url)) {
    scanTabMedia(tabId, tab.url);
  }
});

function selectBestFallbackTabId(settings, excludeTabId = null) {
  let bestTabId = null;
  let bestScore = -1;
  for (const [candidateTabId, candidateMedia] of tabMediaMap.entries()) {
    if (excludeTabId !== null && candidateTabId === excludeTabId) continue;
    if (!candidateMedia) continue;
    if (!isTabUrlAllowed(candidateMedia.pageUrl, settings?.scraper, candidateMedia)) continue;
    const hasDisplayable = Boolean(
      candidateMedia.title || (candidateMedia.isBrowsing && settings?.showBrowsingStatus)
    );
    if (!hasDisplayable) continue;
    if (candidateMedia.hasVideo && candidateMedia.isPaused && settings?.clearOnPause) continue;

    let score = 0;
    if (candidateMedia.hasVideo && !candidateMedia.isPaused) {
      score = 300;
    } else if (candidateMedia.hasVideo) {
      score = 200;
    } else if (candidateMedia.title && !candidateMedia.isBrowsing) {
      score = 100;
    } else if (candidateMedia.isBrowsing) {
      score = 50;
    }
    if (score > bestScore) {
      bestScore = score;
      bestTabId = candidateTabId;
    }
  }
  return bestTabId;
}

chrome.tabs.onRemoved.addListener(async (tabId) => {
  scheduleOptionsMonitorClearIfClosed();
  const { pendingAutoLinkTabId } = await chrome.storage.local.get(['pendingAutoLinkTabId']);
  if (pendingAutoLinkTabId === tabId) {
    await stopLoginWatcher();
  }
  if (tabMediaMap.has(tabId)) {
    tabMediaMap.delete(tabId);
    if (activeTrackedTabId === tabId) {
      const settings = await getSettings();
      activeTrackedTabId = selectBestFallbackTabId(settings, tabId);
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
    if (typeof message.isDark === 'boolean') {
      applyActionIconForTheme(message.isDark).catch(() => {});
    }
    if (offscreenReadyResolver) {
      offscreenReadyResolver();
      offscreenReadyResolver = null;
    }
    sendResponse({ ok: true });
    return false;
  }

  if (message?.type === 'CHROME_THEME_CHANGED') {
    if (!isTrustedExtensionSender(sender)) return false;
    applyActionIconForTheme(Boolean(message.isDark), null, { force: true }).catch(() => {});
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
      if (!settings.legalConsentAccepted) {
        sendResponse({ ok: false, consentRequired: true });
        return;
      }
      const existing = tabMediaMap.get(tabId) || {};
      const incoming = message.payload || {};
      const isTopFrame = sender.frameId === 0;
      const frameId = sender.frameId ?? 0;
      const pageUrl = isTopFrame && incoming.pageUrl ? incoming.pageUrl : existing.pageUrl || sender.tab.url || '';

      if (!isTabUrlAllowed(pageUrl, settings.scraper, incoming)) {
        tabMediaMap.delete(tabId);
        if (activeTrackedTabId === tabId) {
          activeTrackedTabId = selectBestFallbackTabId(settings, tabId);
          setStatus({
            activeMedia: activeTrackedTabId ? tabMediaMap.get(activeTrackedTabId) : null,
          });
          schedulePresenceSync(true);
        }
        sendResponse({ ok: false, blockedByFilter: true });
        return;
      }

      const now = Date.now();
      const sameLogicalUrl = !existing.pageUrl || isSameLogicalMediaUrl(existing.pageUrl, pageUrl);
      const siteName =
        isTopFrame && incoming.siteName !== undefined
          ? incoming.siteName
          : (sameLogicalUrl ? existing.siteName : '') || inferSiteNameFromUrl(pageUrl) || '';
      const rawTitleInput =
        isTopFrame && incoming.title !== undefined
          ? incoming.title
          : (sameLogicalUrl ? existing.rawTitle || existing.title : '') || incoming.title || '';
      const cleanedRawTitle = cleanSeriesTitle(rawTitleInput, siteName);
      const titleChanged =
        !sameLogicalUrl ||
        (Boolean(cleanedRawTitle) &&
          Boolean(existing.rawTitle) &&
          cleanedRawTitle.toLowerCase() !== existing.rawTitle.toLowerCase());
      const rawEpTitleInput = isTopFrame
        ? incoming.episodeTitle ?? (sameLogicalUrl ? existing.rawEpisodeTitle ?? existing.episodeTitle : '') ?? ''
        : (sameLogicalUrl ? existing.rawEpisodeTitle ?? existing.episodeTitle : '') ?? '';
      const nextEpisode =
        isTopFrame && incoming.episode !== undefined
          ? incoming.episode
          : (sameLogicalUrl ? existing.episode : '') || incoming.episode || '';
      const incomingTabFavicon = sanitizePublicUrl(sender?.tab?.favIconUrl || '');
      const tabFaviconUrl = incomingTabFavicon || (sameLogicalUrl ? existing.tabFaviconUrl || '' : '');
      const rawTabCandidates = [
        incoming.tabLogoUrl,
        ...(Array.isArray(incoming.tabLogoCandidates) ? incoming.tabLogoCandidates : []),
        ...(sameLogicalUrl && Array.isArray(existing.tabLogoCandidates) ? existing.tabLogoCandidates : []),
      ];
      const tabLogoCandidates = buildMergedTabLogoCandidates(rawTabCandidates, tabFaviconUrl, pageUrl);
      const tabLogoUrl = tabLogoCandidates[0] || tabFaviconUrl || '';
      const nextCoverUrl =
        isTopFrame && incoming.coverUrl !== undefined
          ? incoming.coverUrl
          : (sameLogicalUrl ? existing.coverUrl : '') || incoming.coverUrl || '';

      const merged = {
        ...(sameLogicalUrl ? existing : {}),
        pageUrl,
        siteName,
        rawTitle: cleanedRawTitle,
        title: cleanedRawTitle,
        episode: nextEpisode,
        rawEpisodeTitle: rawEpTitleInput,
        episodeTitle: rawEpTitleInput,
        coverUrl: nextCoverUrl,
        tabFaviconUrl,
        tabLogoUrl,
        tabLogoCandidates,
        mediaType:
          isTopFrame && incoming.mediaType
            ? incoming.mediaType
            : (sameLogicalUrl ? existing.mediaType : '') || incoming.mediaType || 'video',
        anilistTitles: titleChanged ? null : existing.anilistTitles || null,
        anilistSynonyms: titleChanged ? [] : existing.anilistSynonyms || [],
        anilistCoverUrl: titleChanged ? '' : existing.anilistCoverUrl || '',
        anilistFetchedFor: titleChanged ? '' : existing.anilistFetchedFor || '',
        startedAt: sameLogicalUrl && existing.startedAt ? existing.startedAt : now,
        updatedAt: now,
      };
      syncMediaPresentation(merged, settings);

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
          merged.coverUrl = merged.tabLogoUrl || merged.coverUrl || '';
        }
      }

      if (incoming.hasVideo) {
        const sameVideoFrame =
          !sameLogicalUrl ||
          existing.videoFrameId === undefined ||
          existing.videoFrameId === null ||
          existing.videoFrameId === frameId;
        const activeVideoFrameStale = existing.videoUpdatedAt && now - existing.videoUpdatedAt > 5000;
        const incomingIsActive = !incoming.isPaused || (incoming.currentTime || 0) > 0 || (incoming.duration || 0) > 0;

        if (sameVideoFrame || activeVideoFrameStale || incomingIsActive) {
          const prevPaused = sameLogicalUrl ? Boolean(existing.isPaused) : false;
          const nextPaused = Boolean(incoming.isPaused);
          merged.hasVideo = true;
          merged.isBrowsing = false;
          merged.videoFrameId = frameId;
          merged.currentTime = incoming.currentTime ?? 0;
          merged.duration = incoming.duration ?? 0;
          merged.isPaused = nextPaused;
          merged.pausedAt = nextPaused
            ? (!prevPaused || !sameLogicalUrl || !existing.pausedAt ? now : existing.pausedAt)
            : null;
          merged.videoUpdatedAt = now;

          if (
            !sameLogicalUrl ||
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
      const incomingHiddenByPause = Boolean(merged.hasVideo && merged.isPaused && settings.clearOnPause);
      const incomingActivelyPlaying = Boolean(merged.hasVideo && !merged.isPaused);
      const currentTracked = activeTrackedTabId !== null ? tabMediaMap.get(activeTrackedTabId) : null;
      const currentActivelyPlaying = Boolean(currentTracked?.hasVideo && !currentTracked?.isPaused);

      const shouldPromote =
        hasDisplayable &&
        !incomingHiddenByPause &&
        (activeTrackedTabId === null ||
          activeTrackedTabId === tabId ||
          incomingActivelyPlaying ||
          (sender.tab?.active && !currentActivelyPlaying));

      if (shouldPromote) {
        activeTrackedTabId = tabId;
      }

      // Pause-aware / clear-aware fallback: if the tracked tab is paused (with clearOnPause) or no longer displayable,
      // promote another playing or eligible tab instead of letting presence go blank unnecessarily.
      if (activeTrackedTabId === tabId && (!hasDisplayable || incomingHiddenByPause)) {
        const fallbackId = selectBestFallbackTabId(settings, tabId);
        if (fallbackId !== null) {
          activeTrackedTabId = fallbackId;
          setStatus({ activeMedia: tabMediaMap.get(fallbackId) || null });
          schedulePresenceSync(true);
          sendResponse({ ok: true, switchedToTabId: fallbackId });
          return;
        }
      }

      if (activeTrackedTabId === tabId) {
        if (hasDisplayable) {
          setStatus({ activeMedia: merged });
          const stateChanged =
            !sameLogicalUrl ||
            existing.pageUrl !== merged.pageUrl ||
            existing.isPaused !== merged.isPaused ||
            existing.hasVideo !== merged.hasVideo ||
            existing.isBrowsing !== merged.isBrowsing ||
            existing.mediaType !== merged.mediaType ||
            existing.title !== merged.title ||
            existing.episode !== merged.episode ||
            existing.episodeTitle !== merged.episodeTitle ||
            existing.coverUrl !== merged.coverUrl ||
            existing.tabLogoUrl !== merged.tabLogoUrl ||
            existing.tabFaviconUrl !== merged.tabFaviconUrl ||
            (!existing.duration && merged.duration > 0) ||
            Boolean(incoming.seeked);
          schedulePresenceSync(stateChanged);
        } else {
          activeTrackedTabId = null;
          setStatus({ activeMedia: null });
          schedulePresenceSync(true);
        }
      }

      sendResponse({ ok: true });
      return;
    }

    if (type === 'ANIME_MEDIA_CLEARED') {
      const tabId = sender?.tab?.id;
      if (tabId && tabMediaMap.has(tabId)) {
        tabMediaMap.delete(tabId);
        if (activeTrackedTabId === tabId) {
          const settings = await getSettings();
          activeTrackedTabId = selectBestFallbackTabId(settings, tabId);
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

      case 'ACCEPT_LEGAL_CONSENT': {
        await chrome.storage.local.set({
          legalConsentAccepted: true,
          legalConsentAt: Date.now(),
          legalConsentVersion: LEGAL_CONSENT_VERSION,
        });
        const updatedSettings = await getSettings();
        resetRuntimeMediaState();
        if (updatedSettings.mode === 'auto') {
          await scanOpenTabs();
        }
        if (
          updatedSettings.enabled &&
          !updatedSettings.manuallyDisconnected &&
          updatedSettings.token
        ) {
          await connectGateway({ resume: false });
        } else {
          setStatus({
            state: 'disconnected',
            message: updatedSettings.token ? 'Disconnected' : 'Token not configured',
          });
        }
        sendResponse({
          ok: true,
          status: gatewayStatus,
          settings: toPublicSettings(updatedSettings),
        });
        break;
      }

      case 'REVOKE_LEGAL_CONSENT': {
        await chrome.storage.local.set({
          legalConsentAccepted: false,
          legalConsentAt: 0,
          legalConsentVersion: '',
        });
        resetRuntimeMediaState();
        disconnectGateway('Accept Terms & Privacy to start', true);
        const updatedSettings = await getSettings();
        sendResponse({
          ok: true,
          status: gatewayStatus,
          settings: toPublicSettings(updatedSettings),
        });
        break;
      }

      case 'SCAN_ACTIVE_TAB': {
        const settings = await getSettings();
        if (!settings.legalConsentAccepted) {
          sendResponse({ ok: false, consentRequired: true, status: gatewayStatus });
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
        ensureThemeSyncFromOffscreen({ forcePoll: true }).catch(() => {});
        const settings = await getSettings();
        const changelogMeta = await chrome.storage.local
          .get(['unseenChangelogVersion', 'lastChangelogMeta'])
          .catch(() => ({}));
        sendResponse({
          status: gatewayStatus,
          extensionVersion: chrome.runtime.getManifest().version,
          unseenChangelogVersion:
            typeof changelogMeta.unseenChangelogVersion === 'string'
              ? changelogMeta.unseenChangelogVersion
              : '',
          lastChangelogMeta: changelogMeta.lastChangelogMeta || null,
          settings: toPublicSettings(settings),
        });
        break;
      }

      case 'OPTIONS_HEARTBEAT': {
        const url =
          typeof message.url === 'string' && message.url
            ? message.url
            : sender?.tab?.url || '';
        await syncOpenOptionsMonitor({ explicitUrl: url });
        sendResponse({ ok: true });
        break;
      }

      case 'GET_CHANGELOG': {
        const res = await loadExtensionChangelog({ forceRefresh: Boolean(message.forceRefresh) });
        sendResponse(res);
        break;
      }

      case 'DISMISS_CHANGELOG': {
        await chrome.storage.local.set({ unseenChangelogVersion: '' }).catch(() => {});
        sendResponse({ ok: true });
        break;
      }

      case 'SAVE_TOKEN': {
        const settings = await getSettings();
        if (!settings.legalConsentAccepted) {
          sendResponse({
            ok: false,
            consentRequired: true,
            error: 'Please accept the Terms of Service & Privacy Policy first.',
          });
          return;
        }
        const raw = typeof message.token === 'string' ? message.token : '';
        const saved = await saveEncryptedToken(raw);
        if (saved) {
          await chrome.storage.local.set({ manuallyDisconnected: false, enabled: true });
          if (!settings.applicationId) {
            await ensurePersonalDiscordApplicationId(saved).catch(() => {});
          }
          intentionalDisconnect = false;
          reconnectAttempts = 0;
          await connectGateway({ resume: false, force: true });
        } else {
          disconnectGateway('Token cleared', true);
        }
        sendResponse({ ok: true, hasToken: Boolean(saved), status: gatewayStatus });
        break;
      }

      case 'AUTO_SETUP_APP_ID': {
        const settings = await getSettings();
        if (!settings.legalConsentAccepted) {
          sendResponse({
            ok: false,
            consentRequired: true,
            error: 'Please accept the Terms of Service & Privacy Policy first.',
          });
          return;
        }
        const token = (settings.token || '').trim();
        if (!token) {
          sendResponse({
            ok: false,
            error: 'Link or save your Discord token first so Represence can create a personal Discord App ID.',
          });
          return;
        }
        const setupRes = await ensurePersonalDiscordApplicationId(token, { force: true });
        if (setupRes.ok && wsReadyState === WebSocket.OPEN) {
          await syncPresence({ force: true });
        }
        sendResponse(setupRes);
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

      case 'PREPARE_EXTENSION_RELOAD': {
        const returnUrl =
          typeof message.returnUrl === 'string' && message.returnUrl
            ? message.returnUrl
            : sender?.tab?.url || '';
        await saveReopenOptionsStateForReload(returnUrl);
        sendResponse({ ok: true });
        break;
      }

      case 'RELOAD_EXTENSION': {
        const returnUrl =
          typeof message.returnUrl === 'string' && message.returnUrl
            ? message.returnUrl
            : sender?.tab?.url || '';
        await saveReopenOptionsStateForReload(returnUrl);
        sendResponse({ ok: true });
        setTimeout(() => {
          chrome.runtime.reload();
        }, 80);
        break;
      }

      case 'CONNECT_GATEWAY': {
        const settings = await getSettings();
        if (!settings.legalConsentAccepted) {
          sendResponse({
            ok: false,
            consentRequired: true,
            error: 'Please accept the Terms of Service & Privacy Policy first.',
            status: gatewayStatus,
          });
          return;
        }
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
        const storedTheme = await chrome.storage.local.get(['chromePrefersDark']).catch(() => ({}));
        applyActionIconForTheme(Boolean(storedTheme?.chromePrefersDark), settings.iconTheme, {
          force: true,
        }).catch(() => {});
        ensureThemeSyncFromOffscreen({ forcePoll: true }).catch(() => {});
        if (!settings.legalConsentAccepted) {
          resetRuntimeMediaState();
          disconnectGateway('Accept Terms & Privacy to start', true);
          sendResponse({ ok: true, consentRequired: true, status: gatewayStatus });
          return;
        }
        for (const [tabId, media] of tabMediaMap.entries()) {
          if (!isTabUrlAllowed(media.pageUrl, settings.scraper, media)) {
            tabMediaMap.delete(tabId);
            if (activeTrackedTabId === tabId) {
              activeTrackedTabId = null;
            }
          } else {
            syncMediaPresentation(media, settings);
            tabMediaMap.set(tabId, media);
          }
        }
        if (settings.mode === 'auto') {
          await scanOpenTabs();
        }
        const currentTracked = activeTrackedTabId !== null ? tabMediaMap.get(activeTrackedTabId) : null;
        if (
          activeTrackedTabId === null ||
          !tabMediaMap.has(activeTrackedTabId) ||
          (currentTracked?.hasVideo && currentTracked?.isPaused && settings.clearOnPause)
        ) {
          const fallbackId = selectBestFallbackTabId(settings, activeTrackedTabId);
          activeTrackedTabId =
            fallbackId ?? (tabMediaMap.has(activeTrackedTabId) ? activeTrackedTabId : null);
          setStatus({
            activeMedia: activeTrackedTabId ? tabMediaMap.get(activeTrackedTabId) : null,
          });
        } else if (currentTracked) {
          setStatus({ activeMedia: currentTracked });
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
        const settings = await getSettings();
        if (!settings.legalConsentAccepted) {
          sendResponse({
            ok: false,
            consentRequired: true,
            error: 'Please accept the Terms of Service & Privacy Policy first.',
          });
          return;
        }
        const overrideRaw = typeof message.token === 'string' ? message.token.replace(/^"|"$/g, '').trim() : '';
        let activeToken = overrideRaw;
        if (overrideRaw) {
          activeToken = await saveEncryptedToken(overrideRaw);
        } else {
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
        const settings = await getSettings();
        if (!settings.legalConsentAccepted) {
          sendResponse({
            ok: false,
            consentRequired: true,
            error: 'Please accept the Terms of Service & Privacy Policy first.',
          });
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
            const wrappedFetch = function (input, init) {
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

            const desc = Object.getOwnPropertyDescriptor(window, 'fetch');
            if (!desc || ('value' in desc && desc.writable)) {
              window.fetch = wrappedFetch;
            } else if (desc.configurable) {
              Object.defineProperty(window, 'fetch', {
                configurable: true,
                enumerable: desc.enumerable ?? true,
                get: () => wrappedFetch,
              });
            }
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
  await chrome.storage.local.remove(['pendingAutoLinkTabId', 'pendingAutoLinkCreatedTab']);
  await chrome.alarms.clear(AUTO_LINK_ALARM);
}

async function finalizeAutoLink(tabId, token, options = {}) {
  let closeCreatedTab = typeof options.closeTab === 'boolean' ? options.closeTab : null;
  if (closeCreatedTab === null) {
    const stored = await chrome.storage.local
      .get(['pendingAutoLinkTabId', 'pendingAutoLinkCreatedTab'])
      .catch(() => ({}));
    closeCreatedTab = Boolean(
      stored.pendingAutoLinkCreatedTab && (!tabId || stored.pendingAutoLinkTabId === tabId)
    );
  }
  await stopLoginWatcher();
  const savedToken = await saveEncryptedToken(token);
  await chrome.storage.local.set({ enabled: true, manuallyDisconnected: false });
  if (savedToken) {
    await ensurePersonalDiscordApplicationId(savedToken).catch(() => {});
  }
  intentionalDisconnect = false;
  reconnectAttempts = 0;
  await connectGateway({ resume: false });
  if (tabId) {
    if (closeCreatedTab) {
      await chrome.tabs.remove(tabId).catch(() => {});
    } else {
      await showConnectedToastOnDiscordTab(tabId);
    }
  }
}

async function pollPendingAutoLinkTab() {
  const { pendingAutoLinkTabId, pendingAutoLinkCreatedTab } = await chrome.storage.local.get([
    'pendingAutoLinkTabId',
    'pendingAutoLinkCreatedTab',
  ]);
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
      await finalizeAutoLink(pendingAutoLinkTabId, token, {
        closeTab: Boolean(pendingAutoLinkCreatedTab),
      });
      return true;
    }
    return false;
  } catch {
    await stopLoginWatcher();
    return false;
  }
}

function startLoginWatcher(tabId, { createdTab = false } = {}) {
  if (loginPollTimer) {
    clearInterval(loginPollTimer);
    loginPollTimer = null;
  }
  chrome.storage.local.set({
    pendingAutoLinkTabId: tabId,
    pendingAutoLinkCreatedTab: Boolean(createdTab),
  });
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
      await finalizeAutoLink(tab.id, token, { closeTab: false });
      return { ok: true, linked: true };
    }
  }

  let targetTab = sortedTabs[0];
  let createdNewTab = false;
  if (targetTab?.id) {
    const onAppOrLogin = /discord\.com\/(channels|app|login)/.test(targetTab.url || '');
    await chrome.tabs.update(targetTab.id, {
      active: true,
      ...(onAppOrLogin ? {} : { url: 'https://discord.com/app' }),
    });
  } else {
    targetTab = await chrome.tabs.create({ url: 'https://discord.com/app', active: true });
    createdNewTab = true;
  }

  if (targetTab?.id) {
    setStatus({
      state: 'connecting',
      message: 'Waiting for Discord sign-in...',
    });
    await installTokenGrabberHooks(targetTab.id);
    startLoginWatcher(targetTab.id, { createdTab: createdNewTab });
  }

  return {
    ok: true,
    linked: false,
    pendingLogin: true,
    message: createdNewTab
      ? 'Opened Discord Web. Sign in to connect and close the tab automatically.'
      : 'Opened Discord Web. Sign in to connect automatically.',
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

function isStrictSemverVersion(ver) {
  return /^\d+\.\d+(?:\.\d+)*$/.test(String(ver || '').trim());
}

async function checkGitHubForUpdate() {
  const currentVersion = chrome.runtime.getManifest().version;
  const versionsRes = await fetchAvailableVersions();
  if (versionsRes?.ok) {
    const publishedTop = versionsRes.versions.find((v) => !v.isInstalledOnly) || null;
    if (publishedTop) {
      const updateAvailable = isNewerVersion(publishedTop.version, currentVersion);
      setAvailableUpdateState(updateAvailable ? publishedTop.version : '');
      return {
        ok: true,
        currentVersion,
        latestVersion: publishedTop.version,
        updateAvailable,
        prefix: GITHUB_SUBPATH,
        ref: publishedTop.ref,
        source: 'github-releases',
      };
    }
  }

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
    const updateAvailable = isNewerVersion(latestVersion, currentVersion);
    setAvailableUpdateState(updateAvailable ? latestVersion : '');
    return {
      ok: true,
      currentVersion,
      latestVersion,
      updateAvailable,
      prefix: hit.prefix,
      ref: GITHUB_BRANCH,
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

async function fetchAvailableVersions() {
  const currentVersion = chrome.runtime.getManifest().version;
  const ghHeaders = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  let releasesResult = [];
  let tagsResult = [];
  let lastHttpError = 0;

  try {
    const [relRes, tagRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases?per_page=100`, {
        headers: ghHeaders,
        cache: 'no-store',
      }),
      fetch(`https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/tags?per_page=100`, {
        headers: ghHeaders,
        cache: 'no-store',
      }),
    ]);

    if (relRes.ok) {
      const parsed = await relRes.json();
      if (Array.isArray(parsed)) releasesResult = parsed;
    } else {
      lastHttpError = relRes.status;
    }

    if (tagRes.ok) {
      const parsed = await tagRes.json();
      if (Array.isArray(parsed)) tagsResult = parsed;
    } else if (!lastHttpError) {
      lastHttpError = tagRes.status;
    }
  } catch (err) {
    return {
      ok: false,
      currentVersion,
      error: err instanceof Error ? err.message : 'Network error loading releases and tags.',
      versions: [],
    };
  }

  const byVersion = new Map();

  // 1. Published GitHub Releases (non-draft)
  for (const rel of releasesResult) {
    if (!rel || rel.draft || !rel.tag_name) continue;
    const tagName = String(rel.tag_name).trim();
    const version = tagName.replace(/^v/i, '').trim();
    if (!isStrictSemverVersion(version)) continue;

    byVersion.set(version, {
      version,
      ref: tagName,
      releaseUrl: pickReleaseDownloadUrl(rel),
      publishedAt: rel.published_at || '',
      prerelease: Boolean(rel.prerelease),
      isInstalledOnly: false,
    });
  }

  // 2. Git Tags (adds tags that don't have an explicit Release object or fills in ref)
  for (const tag of tagsResult) {
    const rawName = String(tag?.name || '').trim();
    const version = rawName.replace(/^v/i, '').trim();
    if (!isStrictSemverVersion(version)) continue;

    if (!byVersion.has(version)) {
      byVersion.set(version, {
        version,
        ref: rawName,
        releaseUrl: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/tag/${encodeURIComponent(rawName)}`,
        publishedAt: '',
        prerelease: false,
        isInstalledOnly: false,
      });
    }
  }

  if (byVersion.size === 0 && lastHttpError) {
    const error =
      lastHttpError === 403
        ? 'GitHub API rate limit reached. Please try again in a minute.'
        : `GitHub API returned HTTP ${lastHttpError}.`;
    return { ok: false, currentVersion, error, versions: [] };
  }

  // 3. Ensure currently installed local version is still represented in the list
  if (!byVersion.has(currentVersion)) {
    byVersion.set(currentVersion, {
      version: currentVersion,
      ref: '',
      releaseUrl: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`,
      publishedAt: '',
      prerelease: false,
      isInstalledOnly: true,
    });
  }

  const sorted = Array.from(byVersion.values()).sort((a, b) =>
    compareVersionsDesc(a.version, b.version)
  );
  const topPublished = sorted.find((v) => !v.isInstalledOnly) || sorted[0];

  const versions = sorted.map((entry) => ({
    ...entry,
    isCurrent: entry.version === currentVersion,
    isNewer: !entry.isInstalledOnly && isNewerVersion(entry.version, currentVersion),
    isOlder: isNewerVersion(currentVersion, entry.version),
    isLatest: Boolean(topPublished && entry.version === topPublished.version && !entry.isInstalledOnly),
  }));

  const topVersion = topPublished?.version || currentVersion;
  const updateAvailable = isNewerVersion(topVersion, currentVersion);
  setAvailableUpdateState(updateAvailable ? topVersion : '');
  return {
    ok: true,
    currentVersion,
    latestVersion: topVersion,
    updateAvailable,
    versions,
  };
}

async function fetchGitHubUpdateBundle(targetRef = '', expectedVersion = '') {
  const effectiveRef = targetRef || (expectedVersion ? `v${expectedVersion.replace(/^v/i, '')}` : GITHUB_BRANCH);
  const manifestRes = await fetchPublicManifest(effectiveRef);
  let resolvedRef = effectiveRef;
  let prefix = manifestRes.ok ? manifestRes.prefix : GITHUB_SUBPATH;
  let resolvedVersion = manifestRes.ok
    ? String(manifestRes.manifest.version || expectedVersion || chrome.runtime.getManifest().version)
    : expectedVersion;

  if (!manifestRes.ok && !targetRef && !expectedVersion) {
    const fallbackCheck = await checkGitHubForUpdate();
    if (!fallbackCheck.ok) return fallbackCheck;
    resolvedRef = fallbackCheck.ref || GITHUB_BRANCH;
    prefix = fallbackCheck.prefix;
    resolvedVersion = fallbackCheck.latestVersion;
  } else if (!manifestRes.ok) {
    return {
      ok: false,
      currentVersion: chrome.runtime.getManifest().version,
      error: `Release files not found for tag ${effectiveRef}.`,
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

  let resolvedDefaultRef = targetRef;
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
    resolvedDefaultRef = check.ref || `v${check.latestVersion}`;
  } else if (cleanTargetVersion === currentVersion && !forceEvenIfSame) {
    return {
      ok: true,
      updated: false,
      upToDate: true,
      version: currentVersion,
      latestVersion: currentVersion,
    };
  }

  const desiredRef = resolvedDefaultRef || (cleanTargetVersion ? `v${cleanTargetVersion}` : GITHUB_BRANCH);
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
        setAvailableUpdateState('');
        await saveReopenOptionsStateForReload();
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
        setAvailableUpdateState('');
        await prepareTokenStorageForVersion(nativeRes.version || resolvedVersion).catch(() => {});
        await saveReopenOptionsStateForReload();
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

    const hasNewer = isNewerVersion(resolvedVersion, currentVersion);
    setAvailableUpdateState(hasNewer ? resolvedVersion : '');
    const releaseUrl = await fetchReleasePackageUrl(resolvedVersion, desiredRef);
    return {
      ok: false,
      updated: false,
      updateAvailable: hasNewer,
      reason: failureReason,
      version: resolvedVersion,
      currentVersion,
      releaseUrl,
    };
  }

  // Even if tag tree bundle couldn't download, resolve release .zip package URL for selected version
  const hasNewer = isNewerVersion(resolvedVersion, currentVersion);
  setAvailableUpdateState(hasNewer ? resolvedVersion : '');
  const releaseUrl = await fetchReleasePackageUrl(resolvedVersion, desiredRef);
  return {
    ok: false,
    updated: false,
    updateAvailable: hasNewer,
    reason: 'needs_download',
    version: resolvedVersion,
    currentVersion,
    releaseUrl,
  };
}
