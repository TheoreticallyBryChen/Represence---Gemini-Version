// Represence — Content Script Scraper & HTML5 <video> Tracker
// Auto-detects Reanime, HiAnime, AniWatch, Crunchyroll, Netflix, AnimeKai, Miruro,
// 9anime, Aniwave, Gogoanime, AnimePahe, KickAssAnime, Bilibili, YouTube + generic HTML5 <video>

(function initRepresenceContentScript() {
  if (window.__REPRESENCE_INITIALIZED__) return;
  window.__REPRESENCE_INITIALIZED__ = true;

  const isTopFrame = window === window.top;
  const scriptInitTime = Date.now();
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
  ];

  let scraperConfig = {
    enabled: true,
    domainMode: 'allowlist',
    allowlistDomains: [...DEFAULT_ALLOWLIST_DOMAINS],
    blocklistDomains: [],
    domains: [],
    globalSelectors: { title: '', episode: '', episodeTitle: '', cover: '' },
    siteRules: [],
  };

  let trackedVideo = null;
  let lastUrl = location.href;
  let lastReportTime = 0;
  let mutationDebounce = null;

  // -------------------------------------------------------------------------
  // Built-in Modular Site Adapters
  // -------------------------------------------------------------------------

  const SITE_ADAPTERS = [
    {
      name: 'Reanime',
      match: (host) => /reanime/i.test(host),
      scrape: () => {
        const title =
          getText('.anime-title') ||
          getText('.show-title') ||
          getText('h1.title') ||
          getText('h1');
        const epNode =
          document.querySelector('.episode-item.active') ||
          document.querySelector('.ep-item.active') ||
          document.querySelector('.episode-active') ||
          document.querySelector('[data-episode].active');
        const episode =
          epNode?.getAttribute('data-episode') ||
          epNode?.getAttribute('data-number') ||
          extractEpisodeNumber(epNode?.textContent || getText('.ep-number')) ||
          extractEpisodeNumber(location.pathname + ' ' + location.search) ||
          extractEpisodeNumber(document.title);
        const episodeTitle = getText('.episode-title') || getText('.ep-name') || '';
        const cover =
          getAttr('.anime-poster img', 'src') ||
          getAttr('img.poster', 'src') ||
          getMeta('og:image');
        return { title, episode, episodeTitle, coverUrl: cover };
      },
    },
    {
      name: 'HiAnime / AniWatch / Kaido',
      match: (host) => /(hianime|aniwatch|zoro|kaido)/i.test(host),
      scrape: () => {
        const title =
          getText('.anisc-detail .film-name a') ||
          getText('.film-infor-top .film-name') ||
          getText('.film-name.dynamic-name') ||
          getText('h2.film-name') ||
          cleanDocumentTitle(document.title);
        const activeEp =
          document.querySelector('.ss-list .ep-item.active') ||
          document.querySelector('.episodes-ul .ep-item.active') ||
          document.querySelector('a.ssl-item.ep-item.active');
        const episode =
          activeEp?.getAttribute('data-number') ||
          extractEpisodeNumber(activeEp?.textContent || '') ||
          extractEpisodeNumber(getText('.watching-title')) ||
          extractEpisodeNumber(document.title);
        const episodeTitle =
          activeEp?.querySelector('.ep-name')?.textContent?.trim() ||
          activeEp?.getAttribute('title') ||
          '';
        const cover =
          getAttr('.anisc-poster img', 'src') ||
          getAttr('.film-poster-img', 'src') ||
          getMeta('og:image');
        return { title, episode, episodeTitle, coverUrl: cover };
      },
    },
    {
      name: 'Crunchyroll',
      match: (host) => /crunchyroll\.com$/i.test(host),
      scrape: () => {
        const title =
          getText('.show-title-link h4') ||
          getText('[data-t="show-title"] h4') ||
          getText('a[href*="/series/"] h4') ||
          cleanDocumentTitle(document.title);
        const rawEpHeading = getText('h1.title') || getText('[data-t="episode-title"]');
        const epMatch = rawEpHeading.match(/E(\d+)\s*[-–:]?\s*(.*)/i);
        const episode = epMatch ? epMatch[1] : extractEpisodeNumber(rawEpHeading || document.title);
        const episodeTitle = epMatch && epMatch[2] ? epMatch[2].trim() : rawEpHeading;
        const cover =
          getAttr('img[data-t="show-poster"]', 'src') ||
          getMeta('og:image');
        return { title, episode, episodeTitle, coverUrl: cover };
      },
    },
    {
      name: 'Netflix',
      match: (host) => /netflix\.com$/i.test(host),
      scrape: () => {
        const titleEl = document.querySelector('[data-uia="video-title"]');
        const title =
          titleEl?.querySelector('h4')?.textContent?.trim() ||
          getText('.video-title h4') ||
          cleanDocumentTitle(document.title);
        const spans = titleEl ? Array.from(titleEl.querySelectorAll('span')) : [];
        const epText = spans.map((s) => s.textContent.trim()).join(' ');
        const epMatch = epText.match(/(?:S\d+:?\s*)?E(\d+)\s*(.*)/i);
        const episode = epMatch ? epMatch[1] : extractEpisodeNumber(epText);
        const episodeTitle = epMatch && epMatch[2] ? epMatch[2].trim() : spans[1]?.textContent?.trim() || '';
        const cover = getMeta('og:image');
        return { title, episode, episodeTitle, coverUrl: cover };
      },
    },
    {
      name: 'AnimeKai / Miruro',
      match: (host) => /(animekai|anikai|miruro)/i.test(host),
      scrape: () => {
        const title =
          getText('.anime-title') ||
          getText('h1.title') ||
          getText('.detail-info h1') ||
          getText('h1') ||
          cleanDocumentTitle(document.title);
        const activeEp =
          document.querySelector('.eplist a.active') ||
          document.querySelector('[data-episode].active') ||
          document.querySelector('button[aria-current="true"]');
        const episode =
          activeEp?.getAttribute('data-episode') ||
          activeEp?.getAttribute('data-num') ||
          extractEpisodeNumber(activeEp?.textContent || '') ||
          extractEpisodeNumber(location.pathname + ' ' + location.search) ||
          extractEpisodeNumber(document.title);
        const episodeTitle = getText('.episode-name') || '';
        const cover =
          getAttr('.poster img', 'src') ||
          getAttr('.anime-poster img', 'src') ||
          getMeta('og:image');
        return { title, episode, episodeTitle, coverUrl: cover };
      },
    },
    {
      name: '9anime / Aniwave / Gogoanime',
      match: (host) => /(9anime|aniwave|gogoanime|anitaku)/i.test(host),
      scrape: () => {
        const title =
          getText('.theatre-info h1 a') ||
          getText('.anime_info_body_bg h1') ||
          getText('h1.title') ||
          getText('h1') ||
          cleanDocumentTitle(document.title);
        const activeEp =
          document.querySelector('#episodes .active') ||
          document.querySelector('.ep-range a.active') ||
          document.querySelector('.active.ep');
        const episode =
          activeEp?.getAttribute('data-num') ||
          extractEpisodeNumber(activeEp?.textContent || getText('#episodeMenu')) ||
          extractEpisodeNumber(location.pathname + ' ' + location.search) ||
          extractEpisodeNumber(document.title);
        const cover =
          getAttr('.anime-poster img', 'src') ||
          getAttr('.anime_info_body_bg img', 'src') ||
          getMeta('og:image');
        return { title, episode, episodeTitle: '', coverUrl: cover };
      },
    },
    {
      name: 'AnimePahe / KickAssAnime / AllAnime',
      match: (host) => /(animepahe|kickassanime|kaa\.|allanime|yugenanime|aniworld|anix)/i.test(host),
      scrape: () => {
        const title =
          getText('.theatre-info h1 a') ||
          getText('.anime-info h1') ||
          getText('h1') ||
          cleanDocumentTitle(document.title);
        const episode =
          extractEpisodeNumber(getText('#episodeMenu') || getText('.episode-active')) ||
          extractEpisodeNumber(location.pathname + ' ' + location.search) ||
          extractEpisodeNumber(document.title);
        const cover =
          getAttr('.anime-poster img', 'src') ||
          getAttr('.poster-container img', 'src') ||
          getMeta('og:image');
        return { title, episode, episodeTitle: '', coverUrl: cover };
      },
    },
    {
      name: 'Bilibili / YouTube',
      match: (host) => /(bilibili\.(tv|com)|youtube\.com|youtu\.be)$/i.test(host),
      scrape: () => {
        const isYouTube = /(youtube\.com|youtu\.be)$/i.test(location.hostname);
        if (isYouTube && !/^\/(watch|shorts|live|embed)/i.test(location.pathname)) {
          return {
            title: cleanDocumentTitle(document.title) || 'YouTube',
            episode: '',
            episodeTitle: '',
            coverUrl: '',
          };
        }
        const rawTitle =
          getText('h1.ytd-watch-metadata yt-formatted-string') ||
          getText('h1.ytd-watch-metadata') ||
          getText('.video-info-title') ||
          getText('.mediainfo_mediaTitle__ZYI9r') ||
          getText('h1') ||
          cleanDocumentTitle(document.title);
        const epMatch = rawTitle.match(/^(.*?)\s*[-–|]?\s*(?:Episode|Ep\.?|E)\s*(\d+)(?:\s*[-–:]\s*(.*))?$/i);
        const title = epMatch ? epMatch[1].trim() : cleanDocumentTitle(rawTitle);
        const episode = epMatch ? epMatch[2] : extractEpisodeNumber(rawTitle);
        const channelName =
          getText('#owner ytd-channel-name yt-formatted-string a') ||
          getText('ytd-channel-name yt-formatted-string a') ||
          getText('.up-name');
        const episodeTitle = epMatch && epMatch[3] ? epMatch[3].trim() : !episode ? channelName : '';
        let ytVideoId = '';
        if (isYouTube) {
          ytVideoId =
            new URLSearchParams(location.search).get('v') ||
            (location.pathname.match(/^\/(?:shorts|live|embed)\/([^/?#]+)/i)?.[1] || '');
        }
        const cover = ytVideoId
          ? `https://i.ytimg.com/vi/${ytVideoId}/hqdefault.jpg`
          : getCoverMeta('og:image') || getCoverMeta('twitter:image');
        return { title, episode, episodeTitle, coverUrl: cover };
      },
    },
  ];

  // -------------------------------------------------------------------------
  // DOM & Metadata Helpers
  // -------------------------------------------------------------------------

  function getText(selector) {
    if (typeof selector !== 'string' || !selector.trim()) return '';
    try {
      const el = document.querySelector(selector);
      return el && typeof el.textContent === 'string'
        ? el.textContent.replace(/\s+/g, ' ').trim()
        : '';
    } catch {
      return '';
    }
  }

  function getAttr(selector, attr) {
    if (typeof selector !== 'string' || !selector.trim()) return '';
    try {
      const el = document.querySelector(selector);
      if (!el) return '';
      const rawPrimary = el.getAttribute(attr) || '';
      const isPlaceholder =
        !rawPrimary ||
        /^data:image\/(gif|svg)/i.test(rawPrimary) ||
        /placeholder|blank\./i.test(rawPrimary);
      const val =
        (!isPlaceholder ? rawPrimary : '') ||
        el.getAttribute('data-src') ||
        el.getAttribute('data-lazy-src') ||
        el.getAttribute('data-original') ||
        el.currentSrc ||
        rawPrimary ||
        '';
      if (!val || /^data:/i.test(val)) return '';
      return new URL(val, location.href).toString();
    } catch {
      return '';
    }
  }

  function getMeta(nameOrProp) {
    const el =
      document.querySelector(`meta[property="${nameOrProp}"]`) ||
      document.querySelector(`meta[name="${nameOrProp}"]`);
    return el?.getAttribute('content')?.trim() || '';
  }

  function getCoverMeta(nameOrProp) {
    const raw = getMeta(nameOrProp);
    if (!raw || /^data:/i.test(raw)) return '';
    try {
      return new URL(raw, location.href).toString();
    } catch {
      return '';
    }
  }

  function extractEpisodeNumber(text) {
    if (!text) return '';
    const explicit = text.match(/(?:Episode|Ep\.?)\s*[-:#]?\s*(\d+(?:\.\d+)?)/i);
    if (explicit) return explicit[1];
    const shortEp = text.match(/\bE(\d{1,4})\b/i);
    if (shortEp) return shortEp[1];
    const epQuery = text.match(/[?&](?:ep|episode)=(\d{1,4})\b/i);
    if (epQuery) return epQuery[1];
    return '';
  }

  function cleanDocumentTitle(raw) {
    if (!raw || typeof raw !== 'string') return '';
    return raw
      .replace(/^\s*\(\d+\+?\)\s*/g, '')
      .replace(/^\s*Watch\s+/i, '')
      .replace(/\s*[-–|]\s*(HiAnime\w*|AniWatch\w*|Crunchyroll|Reanime|Netflix|AnimeKai|Miruro|9anime\w*|Aniwave|Gogoanime|AnimePahe|KickAssAnime|Bilibili|YouTube|AllAnime).*$/i, '')
      .replace(/\s*(?:Episode|Ep\.?)\s*\d+.*$/i, '')
      .replace(/\s+online\s+free.*$/i, '')
      .replace(/\s+English\s+(?:Sub|Dub).*$/i, '')
      .trim();
  }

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

  function isDomainExplicitlyAllowlisted() {
    if (!isTopFrame) return false;
    const url = location.href.toLowerCase();
    const allowList = (scraperConfig.allowlistDomains || scraperConfig.domains || []).filter(Boolean);
    return allowList.some((d) => matchesDomainPattern(url, d));
  }

  function isDomainAllowed() {
    // Child iframes host third-party video embeds — background checks full tab URL
    if (!isTopFrame) return true;
    const url = location.href.toLowerCase();
    if (!/^https?:\/\//i.test(url)) return false;
    const allowList = (scraperConfig.allowlistDomains || scraperConfig.domains || []).filter(Boolean);
    const blockList = (scraperConfig.blocklistDomains || []).filter(Boolean);

    if (blockList.some((d) => matchesDomainPattern(url, d))) {
      return false;
    }
    if (scraperConfig.domainMode === 'allowlist') {
      return allowList.some((d) => matchesDomainPattern(url, d));
    }
    return true;
  }

  function getMatchingCustomRule() {
    const host = location.hostname.toLowerCase();
    const rules = Array.isArray(scraperConfig?.siteRules) ? scraperConfig.siteRules : [];
    const siteMatch = rules.find((rule) => {
      const domain = String(rule?.domain || '').trim().toLowerCase();
      return domain && (host === domain || host.endsWith(`.${domain}`));
    });
    if (siteMatch && typeof siteMatch === 'object') {
      return siteMatch;
    }
    const globalSel = scraperConfig?.globalSelectors;
    return globalSel && typeof globalSel === 'object' ? globalSel : {};
  }

  function detectSiteName(rawHost) {
    const h = String(rawHost || '').toLowerCase().replace(/^www\./, '');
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

    const ogSite = getMeta('og:site_name');
    if (ogSite && ogSite.length <= 28 && !/^(anime|watch|stream|video)$/i.test(ogSite)) {
      return ogSite;
    }
    return '';
  }

  function scrapeMetadata() {
    if (!isTopFrame) return {};

    const custom = getMatchingCustomRule() || {};
    const host = location.hostname;
    const adapter = SITE_ADAPTERS.find((a) => a.match(host));
    const adapterResult = (adapter ? adapter.scrape() : {}) || {};

    const fallbackTitle =
      cleanDocumentTitle(getMeta('og:title')) ||
      cleanDocumentTitle(getText('h1')) ||
      cleanDocumentTitle(document.title);
    const fallbackEpisode =
      extractEpisodeNumber(getMeta('og:title')) ||
      extractEpisodeNumber(document.title) ||
      extractEpisodeNumber(location.pathname + location.search);
    const fallbackCover =
      getCoverMeta('og:image') ||
      getCoverMeta('og:image:secure_url') ||
      getCoverMeta('twitter:image') ||
      getAttr('link[rel="image_src"]', 'href') ||
      getAttr('video[poster]', 'poster');

    const customTitle = typeof custom?.title === 'string' && custom.title ? getText(custom.title) : '';
    const customEpisodeRaw = typeof custom?.episode === 'string' && custom.episode ? getText(custom.episode) : '';
    const customEpisode = customEpisodeRaw ? extractEpisodeNumber(customEpisodeRaw) || customEpisodeRaw : '';
    const customEpisodeTitle = typeof custom?.episodeTitle === 'string' && custom.episodeTitle ? getText(custom.episodeTitle) : '';
    const customCover =
      typeof custom?.cover === 'string' && custom.cover
        ? getAttr(custom.cover, 'src') || getAttr(custom.cover, 'href')
        : '';

    return {
      title: customTitle || adapterResult.title || fallbackTitle || '',
      episode: customEpisode || adapterResult.episode || fallbackEpisode || '',
      episodeTitle: customEpisodeTitle || adapterResult.episodeTitle || '',
      coverUrl: customCover || adapterResult.coverUrl || fallbackCover || '',
      siteName: detectSiteName(host),
      pageUrl: location.href,
    };
  }

  // -------------------------------------------------------------------------
  // HTML5 <video> Discovery & Listeners
  // -------------------------------------------------------------------------

  function findPrimaryVideo() {
    const videos = Array.from(document.querySelectorAll('video'));
    if (videos.length === 0) return null;

    const scored = videos
      .map((v) => {
        const rect = v.getBoundingClientRect();
        const area = rect.width * rect.height;
        const score = (v.paused ? 0 : 1000000) + (v.duration > 30 ? 10000 : 0) + area;
        return { v, score, area };
      })
      .filter((item) => item.area > 0 || item.v.readyState > 0 || !item.v.paused)
      .sort((a, b) => b.score - a.score);

    return scored[0]?.v || videos[0];
  }

  let lastSentKey = '';

  function hasActiveVideoElement(video) {
    return Boolean(
      video &&
        (video.duration > 20 ||
          video.readyState >= 1 ||
          !video.paused ||
          Boolean(video.currentSrc || video.src))
    );
  }

  function isWatchOrPlaybackUrl() {
    const pathAndQuery = `${location.pathname} ${location.search}`;
    return /\/(watch|episode|ep[\s\-_]*\d+|shorts|live|embed|play|v)\b|[?&](?:v|ep|episode)=/i.test(
      pathAndQuery
    );
  }

  function isKnownMediaSite() {
    const host = location.hostname.toLowerCase();
    const rule = getMatchingCustomRule();
    return (
      isDomainExplicitlyAllowlisted() ||
      SITE_ADAPTERS.some((a) => a.match(host)) ||
      Boolean(rule.title || rule.episode)
    );
  }

  function looksLikePlaybackPage(meta, video) {
    if (hasActiveVideoElement(video)) return true;
    const hasEmbedIframe = Boolean(document.querySelector('iframe[src], iframe[data-src]'));
    if (meta.episode) return true;
    if (isKnownMediaSite() && (hasEmbedIframe || isWatchOrPlaybackUrl())) return true;
    const textHint = `${document.title} ${location.pathname} ${location.search}`;
    if (meta.title && hasEmbedIframe && /(episode|ep[\s\-_]*\d+|watch|stream|play)/i.test(textHint)) {
      return true;
    }
    return false;
  }

  function safeSendMessage(msg) {
    try {
      if (!chrome?.runtime?.id) return;
      Promise.resolve(chrome.runtime.sendMessage(msg)).catch(() => {});
    } catch {
      // Extension context invalidated after reload
    }
  }

  function computePausedState(video) {
    if (!video) return false;
    if (video.ended) return true;
    if (!video.paused) return false;
    // Avoid reporting newly mounted unbuffered videos as "Paused" on initial startup before playback starts
    if (video.currentTime === 0 && video.readyState < 2 && Date.now() - scriptInitTime < 4500) {
      return false;
    }
    return true;
  }

  function reportPresence({ force = false, seeked = false } = {}) {
    if (!chrome?.runtime?.id) return;
    if (!scraperConfig.enabled || !isDomainAllowed()) return;

    const video = findPrimaryVideo();
    const meta = isTopFrame ? scrapeMetadata() : {};

    if (!isTopFrame && !video) return;

    const isPlayback = looksLikePlaybackPage(meta, video);
    const isBrowsing = Boolean(isTopFrame && !isPlayback && !video && isKnownMediaSite());

    if (isTopFrame && !isPlayback && !isBrowsing) return;

    const hasVideo = Boolean(video);
    const duration = video && Number.isFinite(video.duration) ? Number(video.duration) : 0;
    const currentTime = video ? Number(video.currentTime || 0) : 0;
    const isPaused = computePausedState(video);

    const stateKey = isTopFrame
      ? `${meta.title || ''}|${meta.episode || ''}|${meta.episodeTitle || ''}|${isPaused}|${hasVideo ? 1 : 0}|${duration > 0 ? 1 : 0}|${isBrowsing ? 1 : 0}`
      : `${isPaused}|${hasVideo ? 1 : 0}|${duration > 0 ? 1 : 0}`;
    const stateChanged = stateKey !== lastSentKey;

    const now = Date.now();
    if (!force && !stateChanged && now - lastReportTime < 450) return;

    lastReportTime = now;
    lastSentKey = stateKey;

    safeSendMessage({
      type: 'ANIME_MEDIA_UPDATE',
      payload: {
        ...(isTopFrame ? meta : {}),
        hasVideo,
        isBrowsing,
        currentTime,
        duration,
        isPaused,
        seeked,
        forceSync: Boolean(force || stateChanged),
      },
    });
  }

  function attachVideoListeners(video) {
    if (!video || video === trackedVideo) return;
    detachVideoListeners();
    trackedVideo = video;

    const onPlay = () => reportPresence({ force: true });
    const onPlaying = () => reportPresence({ force: true });
    const onPause = () => reportPresence({ force: true });
    const onSeeked = () => reportPresence({ force: true, seeked: true });
    const onLoadedMeta = () => reportPresence({ force: true });
    const onDurationChange = () => reportPresence({ force: true });
    const onCanPlay = () => reportPresence({ force: true });
    const onTimeUpdate = () => reportPresence({ force: false });

    video.__represenceHandlers = {
      onPlay,
      onPlaying,
      onPause,
      onSeeked,
      onLoadedMeta,
      onDurationChange,
      onCanPlay,
      onTimeUpdate,
    };
    video.addEventListener('play', onPlay);
    video.addEventListener('playing', onPlaying);
    video.addEventListener('pause', onPause);
    video.addEventListener('seeked', onSeeked);
    video.addEventListener('loadedmetadata', onLoadedMeta);
    video.addEventListener('durationchange', onDurationChange);
    video.addEventListener('canplay', onCanPlay);
    video.addEventListener('ended', onPause);
    video.addEventListener('timeupdate', onTimeUpdate);

    reportPresence({ force: true });
  }

  function detachVideoListeners() {
    if (!trackedVideo || !trackedVideo.__represenceHandlers) {
      trackedVideo = null;
      return;
    }
    const h = trackedVideo.__represenceHandlers;
    trackedVideo.removeEventListener('play', h.onPlay);
    trackedVideo.removeEventListener('playing', h.onPlaying);
    trackedVideo.removeEventListener('pause', h.onPause);
    trackedVideo.removeEventListener('seeked', h.onSeeked);
    trackedVideo.removeEventListener('loadedmetadata', h.onLoadedMeta);
    trackedVideo.removeEventListener('durationchange', h.onDurationChange);
    trackedVideo.removeEventListener('canplay', h.onCanPlay);
    trackedVideo.removeEventListener('ended', h.onPause);
    trackedVideo.removeEventListener('timeupdate', h.onTimeUpdate);
    delete trackedVideo.__represenceHandlers;
    trackedVideo = null;
  }

  function scanDom(forceReport = false) {
    if (!chrome?.runtime?.id) return;
    if (isTopFrame && location.href !== lastUrl) {
      lastUrl = location.href;
      lastSentKey = '';
      lastReportTime = 0;
      safeSendMessage({ type: 'ANIME_MEDIA_CLEARED' });
    }
    const video = findPrimaryVideo();
    if (video) {
      attachVideoListeners(video);
    } else if (trackedVideo && !document.contains(trackedVideo)) {
      detachVideoListeners();
    }
    if (isTopFrame) {
      reportPresence({ force: forceReport });
    } else if (video) {
      reportPresence({ force: forceReport });
    }
  }

  // -------------------------------------------------------------------------
  // SPA Navigation & MutationObserver
  // -------------------------------------------------------------------------

  const observer = new MutationObserver(() => {
    if (mutationDebounce) clearTimeout(mutationDebounce);
    mutationDebounce = setTimeout(() => scanDom(false), 350);
  });

  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  }

  const wrapHistoryMethod = (method) => {
    const original = history[method];
    history[method] = function (...args) {
      const result = original.apply(this, args);
      setTimeout(() => {
        scanDom(true);
      }, 250);
      return result;
    };
  };

  wrapHistoryMethod('pushState');
  wrapHistoryMethod('replaceState');
  window.addEventListener('popstate', () => setTimeout(() => scanDom(true), 250));
  window.addEventListener('hashchange', () => setTimeout(() => scanDom(true), 250));
  window.addEventListener('beforeunload', () => {
    if (isTopFrame) {
      safeSendMessage({ type: 'ANIME_MEDIA_CLEARED' });
    }
  });

  // Allow background/popup to trigger an immediate scan
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === 'RESCAN_MEDIA') {
      scanDom(true);
      sendResponse({ ok: true });
      return false;
    }
    return false;
  });

  // -------------------------------------------------------------------------
  // Sync Settings from chrome.storage.local
  // -------------------------------------------------------------------------

  async function loadConfig() {
    try {
      const data = await chrome.storage.local.get(['enabled', 'scraper']);
      scraperConfig = {
        enabled: data.enabled !== false,
        domainMode: data.scraper?.domainMode || 'allowlist',
        allowlistDomains: Array.isArray(data.scraper?.allowlistDomains)
          ? data.scraper.allowlistDomains
          : Array.isArray(data.scraper?.domains) && data.scraper.domains.length > 0 && data.scraper.domainMode !== 'blocklist'
          ? data.scraper.domains
          : [...DEFAULT_ALLOWLIST_DOMAINS],
        blocklistDomains: Array.isArray(data.scraper?.blocklistDomains)
          ? data.scraper.blocklistDomains
          : data.scraper?.domainMode === 'blocklist' && Array.isArray(data.scraper?.domains)
          ? data.scraper.domains
          : [],
        domains: data.scraper?.domains || [],
        globalSelectors: data.scraper?.globalSelectors || {},
        siteRules: data.scraper?.siteRules || [],
      };
      scanDom(true);
    } catch {
      // Ignore
    }
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && (changes.enabled || changes.scraper)) {
      loadConfig();
    }
  });

  loadConfig();
})();
