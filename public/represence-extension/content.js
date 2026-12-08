// Represence — Content Script Scraper & HTML5 <video> Tracker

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
    showBrowsingStatus: false,
    domainMode: 'allowlist',
    allowlistDomains: [...DEFAULT_ALLOWLIST_DOMAINS],
    blocklistDomains: [],
    excludeHomeTabs: false,
    excludeHomeDomains: [],
    domains: [],
    globalSelectors: { title: '', episode: '', episodeTitle: '', cover: '' },
    siteRules: [],
  };

  let trackedVideo = null;
  let lastUrl = location.href;
  let lastReportTime = 0;
  let mutationDebounce = null;
  let lastSentKey = '';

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
            isCatalogPage: true,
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
      const resolved = new URL(val, location.href).toString();
      return /^https?:\/\//i.test(resolved) ? resolved : '';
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
      const resolved = new URL(raw, location.href).toString();
      return /^https?:\/\//i.test(resolved) ? resolved : '';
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

  function isDomainExplicitlyAllowlisted() {
    if (!isTopFrame) return false;
    const allowList = (scraperConfig.allowlistDomains || scraperConfig.domains || []).filter(Boolean);
    return scraperConfig.domainMode === 'allowlist' && allowList.some((d) => matchesDomainPattern(location.href, d));
  }

  function isDomainAllowed() {
    if (!isTopFrame) return true;
    const allowList = (scraperConfig.allowlistDomains || scraperConfig.domains || []).filter(Boolean);
    const blockList = (scraperConfig.blocklistDomains || []).filter(Boolean);
    const excludeHomeDomains = (scraperConfig.excludeHomeDomains || []).filter(Boolean);

    if (blockList.some((d) => matchesDomainPattern(location.href, d))) {
      return false;
    }
    if (isHomePageUrl(location.href)) {
      if (scraperConfig.excludeHomeTabs) {
        return false;
      }
      if (excludeHomeDomains.some((d) => matchesDomainPattern(location.href, d))) {
        return false;
      }
    }
    if (scraperConfig.domainMode === 'allowlist') {
      return allowList.some((d) => matchesDomainPattern(location.href, d));
    }
    return true;
  }

  function getMatchingCustomRule() {
    const host = location.hostname.toLowerCase();
    const rules = Array.isArray(scraperConfig?.siteRules) ? scraperConfig.siteRules : [];
    const siteMatch = rules.find((rule) => matchesDomainPattern(host, rule?.domain));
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
      isCatalogPage: Boolean(adapterResult.isCatalogPage),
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

  function looksLikePlaybackPage(meta, video) {
    if (meta.isCatalogPage) return false;
    if (video && (video.duration > 20 || !video.paused || video.currentTime > 0 || (video.readyState >= 2 && Boolean(video.currentSrc || video.src)))) {
      return true;
    }
    const host = location.hostname.toLowerCase();
    const isKnownSite = isDomainExplicitlyAllowlisted() || SITE_ADAPTERS.some((a) => a.match(host));
    const hasEmbedIframe = Boolean(document.querySelector('iframe[src], iframe[data-src]'));
    const pathAndQuery = `${location.pathname} ${location.search}`;
    const looksLikeWatchUrl = /(?:\/watch|\/episode|\/ep[\-_]?\d+|\/v\/|\/video\/|\?v=|\/shorts\/|\/live\/)/i.test(pathAndQuery);

    if (isKnownSite && meta.title && (meta.episode || hasEmbedIframe || looksLikeWatchUrl)) {
      return true;
    }

    const rule = getMatchingCustomRule();
    if ((rule.title || rule.episode) && meta.title) return true;

    if (meta.title && (hasEmbedIframe || meta.episode) && /(episode|ep[\s\-_]*\d+|watch|stream|play)/i.test(`${document.title} ${pathAndQuery}`)) {
      return true;
    }
    return false;
  }

  function looksLikeBrowsingPage(meta) {
    if (!isTopFrame) return false;
    if (meta.isCatalogPage) return true;
    const host = location.hostname.toLowerCase();
    return isDomainExplicitlyAllowlisted() || SITE_ADAPTERS.some((a) => a.match(host));
  }

  function safeSendMessage(msg) {
    try {
      if (!chrome?.runtime?.id) return;
      Promise.resolve(chrome.runtime.sendMessage(msg)).catch(() => {});
    } catch {
      // Extension context invalidated
    }
  }

  function reportPresence({ force = false, seeked = false } = {}) {
    if (!chrome?.runtime?.id) return;
    if (!scraperConfig.enabled || !isDomainAllowed()) return;

    const video = findPrimaryVideo();
    const meta = isTopFrame ? scrapeMetadata() : {};

    if (!isTopFrame) {
      if (!video) return;
      // Do not emit an idle paused state from a freshly loaded unbuffered iframe
      if (video.paused && video.currentTime === 0 && video.readyState < 2 && Date.now() - scriptInitTime < 4500) {
        return;
      }
      const hasUsableVideo = !video.paused || video.currentTime > 0 || video.duration > 20 || video.readyState >= 2;
      if (!hasUsableVideo) return;
    } else {
      const isPlayback = looksLikePlaybackPage(meta, video);
      if (!isPlayback) {
        if (scraperConfig.showBrowsingStatus && looksLikeBrowsingPage(meta)) {
          const now = Date.now();
          const browseKey = `browse|${meta.siteName || ''}|${location.pathname}`;
          const browseChanged = browseKey !== lastSentKey;
          if (!force && !browseChanged && now - lastReportTime < 1500) return;
          lastReportTime = now;
          lastSentKey = browseKey;
          safeSendMessage({
            type: 'ANIME_MEDIA_UPDATE',
            payload: {
              ...meta,
              isBrowsing: true,
              hasVideo: false,
              currentTime: 0,
              duration: 0,
              isPaused: false,
              seeked: false,
            },
          });
        } else if (lastSentKey) {
          lastSentKey = '';
          safeSendMessage({ type: 'ANIME_MEDIA_CLEARED' });
        }
        return;
      }
    }

    // Startup guard: wait briefly before reporting an initial paused state if video hasn't buffered/started yet
    const startupUnbufferedPaused =
      video &&
      video.paused &&
      video.currentTime === 0 &&
      video.readyState < 2 &&
      Date.now() - scriptInitTime < 4500;

    if (startupUnbufferedPaused && isTopFrame) {
      // Send metadata without falsely pinning isPaused: true before playback begins
      const prePlayKey = `pre|${meta.title || ''}|${meta.episode || ''}`;
      if (force || prePlayKey !== lastSentKey) {
        lastReportTime = Date.now();
        lastSentKey = prePlayKey;
        safeSendMessage({
          type: 'ANIME_MEDIA_UPDATE',
          payload: {
            ...meta,
            hasVideo: false,
            currentTime: 0,
            duration: 0,
            isPaused: false,
            seeked: false,
          },
        });
      }
      return;
    }

    const isPaused = video ? Boolean(video.paused || video.ended) : false;
    const durationVal = video && Number.isFinite(video.duration) ? Number(video.duration) : 0;
    const stateKey = isTopFrame
      ? `${location.href}|${meta.title || ''}|${meta.episode || ''}|${meta.episodeTitle || ''}|${isPaused}|${video ? 1 : 0}|${Math.round(durationVal)}`
      : `${isPaused}|${video ? 1 : 0}|${Math.round(durationVal)}`;
    const stateChanged = stateKey !== lastSentKey;

    const now = Date.now();
    if (!force && !stateChanged && now - lastReportTime < 450) return;

    lastReportTime = now;
    lastSentKey = stateKey;

    safeSendMessage({
      type: 'ANIME_MEDIA_UPDATE',
      payload: {
        ...meta,
        hasVideo: Boolean(video),
        currentTime: video ? Number(video.currentTime || 0) : 0,
        duration: durationVal,
        isPaused,
        seeked,
      },
    });
  }

  function attachVideoListeners(video) {
    if (!video || video === trackedVideo) return;
    detachVideoListeners();
    trackedVideo = video;

    const onPlay = () => reportPresence({ force: true });
    const onPlaying = () => reportPresence({ force: true, seeked: true });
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
    mutationDebounce = setTimeout(() => scanDom(false), 250);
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
      }, 200);
      return result;
    };
  };

  wrapHistoryMethod('pushState');
  wrapHistoryMethod('replaceState');
  window.addEventListener('popstate', () => setTimeout(() => scanDom(true), 200));
  window.addEventListener('hashchange', () => setTimeout(() => scanDom(true), 200));
  window.addEventListener('yt-navigate-finish', () => setTimeout(() => scanDom(true), 250));
  window.addEventListener('beforeunload', () => {
    if (isTopFrame) {
      safeSendMessage({ type: 'ANIME_MEDIA_CLEARED' });
    }
  });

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
      const data = await chrome.storage.local.get(['enabled', 'showBrowsingStatus', 'scraper']);
      scraperConfig = {
        enabled: data.enabled !== false,
        showBrowsingStatus: Boolean(data.showBrowsingStatus),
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
        excludeHomeTabs: Boolean(data.scraper?.excludeHomeTabs),
        excludeHomeDomains: Array.isArray(data.scraper?.excludeHomeDomains)
          ? data.scraper.excludeHomeDomains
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
    if (area === 'local' && (changes.enabled || changes.showBrowsingStatus || changes.scraper)) {
      loadConfig();
    }
  });

  loadConfig();
})();
