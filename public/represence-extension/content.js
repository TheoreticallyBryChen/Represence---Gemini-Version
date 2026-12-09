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
    'https://music.youtube.com/*',
  ];

  let scraperConfig = {
    legalConsentAccepted: false,
    enabled: true,
    showBrowsingStatus: false,
    detectAllSites: false,
    filterBlocklist: true,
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
  let transitionRetryTimer = null;
  let lastSentKey = '';
  let navTransitionAt = 0;
  let navTransitionPrevYtId = '';
  let lastReportedYtId = '';
  let lastReportedVideoTitle = '';

  // -------------------------------------------------------------------------
  // Built-in Modular Site Adapters
  // -------------------------------------------------------------------------

  const CATALOG_PATH_REGEX =
    /^\/(?:|home|browse|catalog|directory|filter|search|trending|popular|most-popular|top-airing|recently-updated|recently-added|az-list|genre(?:\/.*)?|movies|shows|tv|tv-series|ova|ona|specials|anime|explore|discover|videos(?:\/.*)?|library(?:\/.*)?|index(?:\.[a-z0-9]+)?)\/?$/i;

  function extractYouTubeVideoId(rawUrl) {
    try {
      const u = new URL(rawUrl, location.href);
      return (
        u.searchParams.get('v') ||
        (u.pathname.match(/^\/(?:shorts|live|embed)\/([^/?#]+)/i)?.[1] || '')
      );
    } catch {
      return '';
    }
  }

  const SITE_ADAPTERS = [
    {
      name: 'YouTube Music',
      match: (host) => /^music\.youtube\.com$/i.test(host),
      scrape: () => {
        const mediaSession = getMediaSessionInfo();
        const playerBar = document.querySelector('ytmusic-player-bar');
        const domTitle =
          getText('ytmusic-player-bar .title.ytmusic-player-bar') ||
          getText('ytmusic-player-bar yt-formatted-string.title') ||
          getText('ytmusic-player-bar .title') ||
          '';
        const trackTitle = domTitle || mediaSession.title || '';

        let subtitle = '';
        const bylineEl =
          playerBar?.querySelector('.byline.ytmusic-player-bar') ||
          playerBar?.querySelector('.byline') ||
          playerBar?.querySelector('.subtitle');
        if (bylineEl && typeof bylineEl.textContent === 'string') {
          subtitle = bylineEl.textContent.replace(/\s+/g, ' ').trim();
        }
        if (!subtitle && mediaSession.subtitle) {
          subtitle = mediaSession.subtitle;
        }

        const playerLink = playerBar?.querySelector('a[href*="watch?v="], a[href*="v="]');
        const ytVideoId =
          extractYouTubeVideoId(location.href) ||
          (playerLink ? extractYouTubeVideoId(playerLink.getAttribute('href') || '') : '');

        const playerImg =
          getAttr('ytmusic-player-bar img.image.ytmusic-player-bar', 'src') ||
          getAttr('ytmusic-player-bar img.image', 'src') ||
          getAttr('ytmusic-player-bar .thumbnail-image-wrapper img', 'src');

        const cover =
          mediaSession.coverUrl ||
          playerImg ||
          (ytVideoId ? `https://i.ytimg.com/vi/${ytVideoId}/hqdefault.jpg` : '') ||
          getCoverMeta('og:image');

        const hasActivePlayerEl = Boolean(
          document.querySelector('video, audio') ||
            (playerBar && (domTitle || subtitle))
        );

        if (!trackTitle || !hasActivePlayerEl) {
          return {
            title: cleanDocumentTitle(document.title, 'YouTube Music') || 'YouTube Music',
            episode: '',
            episodeTitle: '',
            coverUrl: '',
            isCatalogPage: true,
          };
        }

        return {
          title: cleanDocumentTitle(trackTitle, 'YouTube Music'),
          episode: '',
          episodeTitle: subtitle,
          coverUrl: cover,
          isCatalogPage: false,
        };
      },
    },
    {
      name: 'Reanime',
      match: (host) => /reanime/i.test(host),
      scrape: () => {
        const rawTitle =
          getText('.anime-title') ||
          getText('.show-title') ||
          getText('h1.title') ||
          getText('h1') ||
          document.title;
        const title = cleanDocumentTitle(rawTitle, 'Reanime');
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
        const rawEpTitle = getText('.episode-title') || getText('.ep-name') || '';
        const episodeTitle = cleanEpisodeTitle(rawEpTitle, episode, [title, rawTitle]);
        const cover =
          getAttr('.anime-poster img', 'src') ||
          getAttr('img.poster', 'src') ||
          getMeta('og:image');
        const isCatalog =
          CATALOG_PATH_REGEX.test(location.pathname) && !epNode && !episode && !hasKnownVideoEmbedIframe();
        return { title, episode, episodeTitle, coverUrl: cover, isCatalogPage: isCatalog };
      },
    },
    {
      name: 'HiAnime / AniWatch / Kaido',
      match: (host) => /(hianime|aniwatch|zoro|kaido)/i.test(host),
      scrape: () => {
        const rawTitle =
          getText('.anisc-detail .film-name a') ||
          getText('.film-infor-top .film-name') ||
          getText('.film-name.dynamic-name') ||
          getText('h2.film-name') ||
          document.title;
        const title = cleanDocumentTitle(rawTitle, 'HiAnime');
        const activeEp =
          document.querySelector('.ss-list .ep-item.active') ||
          document.querySelector('.episodes-ul .ep-item.active') ||
          document.querySelector('a.ssl-item.ep-item.active');
        const episode =
          activeEp?.getAttribute('data-number') ||
          extractEpisodeNumber(activeEp?.textContent || '') ||
          extractEpisodeNumber(getText('.watching-title')) ||
          extractEpisodeNumber(document.title);
        const rawEpTitle =
          activeEp?.querySelector('.ep-name')?.textContent?.trim() ||
          activeEp?.getAttribute('title') ||
          '';
        const episodeTitle = cleanEpisodeTitle(rawEpTitle, episode, [title, rawTitle]);
        const cover =
          getAttr('.anisc-poster img', 'src') ||
          getAttr('.film-poster-img', 'src') ||
          getMeta('og:image');
        const isWatchPath = /^\/watch\//i.test(location.pathname);
        const isCatalog =
          !isWatchPath &&
          !activeEp &&
          (CATALOG_PATH_REGEX.test(location.pathname) || !episode);
        return { title, episode, episodeTitle, coverUrl: cover, isCatalogPage: isCatalog };
      },
    },
    {
      name: 'Crunchyroll',
      match: (host) => /crunchyroll\.com$/i.test(host),
      scrape: () => {
        if (!/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?watch\//i.test(location.pathname)) {
          return {
            title: cleanDocumentTitle(document.title, 'Crunchyroll') || 'Crunchyroll',
            episode: '',
            episodeTitle: '',
            coverUrl: '',
            isCatalogPage: true,
          };
        }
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
        if (!/^\/watch/i.test(location.pathname)) {
          return {
            title: cleanDocumentTitle(document.title, 'Netflix') || 'Netflix',
            episode: '',
            episodeTitle: '',
            coverUrl: '',
            isCatalogPage: true,
          };
        }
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
        const rawTitle =
          getText('.anime-title') ||
          getText('h1.title') ||
          getText('.detail-info h1') ||
          getText('h1') ||
          document.title;
        const title = cleanDocumentTitle(rawTitle, 'AnimeKai');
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
        const episodeTitle = cleanEpisodeTitle(getText('.episode-name') || '', episode, [title, rawTitle]);
        const cover =
          getAttr('.poster img', 'src') ||
          getAttr('.anime-poster img', 'src') ||
          getMeta('og:image');
        const isCatalog =
          CATALOG_PATH_REGEX.test(location.pathname) && !activeEp && !episode;
        return { title, episode, episodeTitle, coverUrl: cover, isCatalogPage: isCatalog };
      },
    },
    {
      name: '9anime / Aniwave / Gogoanime',
      match: (host) => /(9anime|aniwave|gogoanime|anitaku)/i.test(host),
      scrape: () => {
        const title = cleanDocumentTitle(
          getText('.theatre-info h1 a') ||
            getText('.anime_info_body_bg h1') ||
            getText('h1.title') ||
            getText('h1') ||
            document.title,
          '9anime'
        );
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
        const isCatalog =
          CATALOG_PATH_REGEX.test(location.pathname) && !activeEp && !episode;
        return { title, episode, episodeTitle: '', coverUrl: cover, isCatalogPage: isCatalog };
      },
    },
    {
      name: 'AnimePahe / KickAssAnime / AllAnime',
      match: (host) => /(animepahe|kickassanime|kaa\.|allanime|yugenanime|aniworld|anix)/i.test(host),
      scrape: () => {
        const title = cleanDocumentTitle(
          getText('.theatre-info h1 a') ||
            getText('.anime-info h1') ||
            getText('h1') ||
            document.title
        );
        const episode =
          extractEpisodeNumber(getText('#episodeMenu') || getText('.episode-active')) ||
          extractEpisodeNumber(location.pathname + ' ' + location.search) ||
          extractEpisodeNumber(document.title);
        const cover =
          getAttr('.anime-poster img', 'src') ||
          getAttr('.poster-container img', 'src') ||
          getMeta('og:image');
        const isCatalog = CATALOG_PATH_REGEX.test(location.pathname) && !episode;
        return { title, episode, episodeTitle: '', coverUrl: cover, isCatalogPage: isCatalog };
      },
    },
    {
      name: 'Bilibili / YouTube',
      match: (host) =>
        !/^music\.youtube\.com$/i.test(host) &&
        /(bilibili\.(tv|com)|youtube\.com|youtu\.be)$/i.test(host),
      scrape: () => {
        const isYouTube = /(youtube\.com|youtu\.be)$/i.test(location.hostname);
        if (isYouTube && !/^\/(watch|shorts|live|embed)/i.test(location.pathname)) {
          return {
            title: cleanDocumentTitle(document.title, 'YouTube') || 'YouTube',
            episode: '',
            episodeTitle: '',
            coverUrl: '',
            isCatalogPage: true,
          };
        }

        let ytVideoId = '';
        if (isYouTube) {
          ytVideoId = extractYouTubeVideoId(location.href);
          const flexy = document.querySelector('ytd-watch-flexy');
          const flexyVideoId = flexy?.getAttribute('video-id') || '';
          const inRecentNav = Date.now() - navTransitionAt < 1400;
          if (
            ytVideoId &&
            flexyVideoId &&
            flexyVideoId !== ytVideoId &&
            /^\/watch/i.test(location.pathname)
          ) {
            return {
              title: '',
              episode: '',
              episodeTitle: '',
              coverUrl: '',
              isTransitionStale: true,
            };
          }
          if (
            inRecentNav &&
            ytVideoId &&
            navTransitionPrevYtId &&
            ytVideoId !== navTransitionPrevYtId
          ) {
            const currentDomTitle =
              getText('h1.ytd-watch-metadata yt-formatted-string') ||
              getText('h1.ytd-watch-metadata') ||
              '';
            if (!currentDomTitle || currentDomTitle === lastReportedVideoTitle) {
              return {
                title: '',
                episode: '',
                episodeTitle: '',
                coverUrl: '',
                isTransitionStale: true,
              };
            }
          }
        }

        const rawTitle =
          getText('h1.ytd-watch-metadata yt-formatted-string') ||
          getText('h1.ytd-watch-metadata') ||
          getText('ytd-reel-video-renderer[is-active] h2.title') ||
          getText('.video-info-title') ||
          getText('.mediainfo_mediaTitle__ZYI9r') ||
          getText('h1') ||
          cleanDocumentTitle(document.title, isYouTube ? 'YouTube' : 'Bilibili');
        const epMatch = rawTitle.match(/^(.*?)\s*[-–|]?\s*(?:Episode|Ep\.?|E)\s*(\d+)(?:\s*[-–:]\s*(.*))?$/i);
        const title = epMatch ? epMatch[1].trim() : cleanDocumentTitle(rawTitle, isYouTube ? 'YouTube' : 'Bilibili');
        const episode = epMatch ? epMatch[2] : extractEpisodeNumber(rawTitle);
        const channelName =
          getText('#owner ytd-channel-name yt-formatted-string a') ||
          getText('ytd-watch-metadata ytd-channel-name yt-formatted-string a') ||
          getText('ytd-channel-name yt-formatted-string a') ||
          getText('.up-name');
        const episodeTitle = epMatch && epMatch[3] ? epMatch[3].trim() : !episode ? channelName : '';
        const cover = ytVideoId
          ? `https://i.ytimg.com/vi/${ytVideoId}/hqdefault.jpg`
          : getCoverMeta('og:image') || getCoverMeta('twitter:image');
        return {
          title,
          episode,
          episodeTitle,
          coverUrl: cover,
          _rawDomTitle: rawTitle,
          _ytVideoId: ytVideoId,
        };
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
    const seasonEp = text.match(/\bS\d+\s*[-_.: ]?\s*E(\d{1,4})\b/i);
    if (seasonEp) return seasonEp[1];
    const shortEp = text.match(/\bE(\d{1,4})\b/i);
    if (shortEp) return shortEp[1];
    const epQuery = text.match(/[?&](?:ep|episode)=(\d{1,4})\b/i);
    if (epQuery) return epQuery[1];
    const epPath = text.match(/\/(?:episode|ep)[-_\/](\d{1,4})\b/i);
    if (epPath) return epPath[1];
    return '';
  }

  function cleanDocumentTitle(raw, siteName = '') {
    if (!raw || typeof raw !== 'string') return '';
    let cleaned = raw
      .replace(/^\s*\(\d+\+?\)\s*/g, '')
      .replace(/^\s*Watch\s+(?:Online\s+)?/i, '')
      .replace(/\s*[-–|]\s*(HiAnime\w*|AniWatch\w*|Crunchyroll|Reanime|Netflix|AnimeKai|Miruro|9anime\w*|Aniwave|Gogoanime|AnimePahe|KickAssAnime|Bilibili|YouTube Music|YouTube|AllAnime).*$/i, '')
      .replace(/\s*(?:Episode|Ep\.?)\s*\d+.*$/i, '')
      .replace(/\s+online\s+free.*$/i, '')
      .replace(/\s+English\s+(?:Sub|Dub).*$/i, '');

    if (siteName && siteName.length >= 2) {
      const escapedSite = siteName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      cleaned = cleaned.replace(new RegExp(`\\s*[-–|•:]\\s*${escapedSite}(?:\\s*[-–|•:].*)?$`, 'i'), '');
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
        .replace(new RegExp(`^(?:S\\d+\\s*[-–:.]?\\s*)?(?:Episode|Ep\\.?|E)\\s*0*${escapedEp}(?:\\s*[-–|:·—]+\\s*|\\s+|$)`, 'i'), '')
        .replace(new RegExp(`(?:\\s*[-–|:·—]+\\s*|\\s+)(?:S\\d+\\s*[-–:.]?\\s*)?(?:Episode|Ep\\.?|E)\\s*0*${escapedEp}\\s*$`, 'i'), '')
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
      const norm = normalizeComparableTitle(rawCandidate);
      if (!norm) continue;
      seriesNorms.push(norm);
      const colonIdx = String(rawCandidate).indexOf(':');
      if (colonIdx > 4) {
        const subNorm = normalizeComparableTitle(String(rawCandidate).slice(0, colonIdx));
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

    // Strip leading "<series title> - " if episodeTitle includes both series and actual episode name
    for (const rawCandidate of candidateSeriesTitles || []) {
      const cand = cleanDocumentTitle(String(rawCandidate || ''));
      const candidatesToStrip = [cand];
      const colonIdx = cand.search(/\s*(?:\.:|:|\s[-–|]\s)/);
      if (colonIdx >= 8) {
        candidatesToStrip.push(cand.slice(0, colonIdx).trim());
      }
      for (const prefixCand of candidatesToStrip) {
        if (prefixCand.length < 4) continue;
        const esc = prefixCand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const strippedPrefix = cleaned.replace(new RegExp(`^${esc}\\s*[-–|:·—]+\\s*`, 'i'), '').trim();
        if (strippedPrefix !== cleaned) {
          cleaned = strippedPrefix;
          break;
        }
      }
    }

    return cleaned;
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

  function hasActiveYouTubeMusicPlayback() {
    if (!/^music\.youtube\.com$/i.test(location.hostname)) return false;
    const playerTitle =
      getText('ytmusic-player-bar .title.ytmusic-player-bar') ||
      getText('ytmusic-player-bar yt-formatted-string.title') ||
      getText('ytmusic-player-bar .title');
    if (playerTitle) return true;
    const media = document.querySelector('video, audio');
    return Boolean(media && (!media.paused || media.currentTime > 0 || media.readyState >= 1));
  }

  function isDomainExplicitlyAllowlisted() {
    if (!isTopFrame) return false;
    const allowList = (scraperConfig.allowlistDomains || scraperConfig.domains || []).filter(Boolean);
    return allowList.some((d) => matchesDomainPattern(location.href, d));
  }

  function isDomainAllowed() {
    if (!isTopFrame) return true;
    const allowList = (scraperConfig.allowlistDomains || scraperConfig.domains || []).filter(Boolean);
    const blockList = (scraperConfig.blocklistDomains || []).filter(Boolean);
    const excludeHomeDomains = (scraperConfig.excludeHomeDomains || []).filter(Boolean);

    if (scraperConfig.filterBlocklist && blockList.some((d) => matchesDomainPattern(location.href, d))) {
      return false;
    }
    if (isHomePageUrl(location.href) && !hasActiveYouTubeMusicPlayback()) {
      if (scraperConfig.excludeHomeTabs) {
        return false;
      }
      if (excludeHomeDomains.some((d) => matchesDomainPattern(location.href, d))) {
        return false;
      }
    }
    if (scraperConfig.detectAllSites) {
      return true;
    }
    return allowList.some((d) => matchesDomainPattern(location.href, d));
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

    const ogSite =
      getMeta('og:site_name') ||
      getMeta('application-name') ||
      getMeta('apple-mobile-web-app-title');
    if (ogSite) {
      const cleanedSite = ogSite.split(/\s*[-–|•]\s*/)[0].trim();
      if (
        cleanedSite &&
        cleanedSite.length <= 28 &&
        !/^(anime|watch|stream|video|home|player)$/i.test(cleanedSite)
      ) {
        return cleanedSite;
      }
    }
    return formatHostnameAsSiteName(h);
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

  function resolveHttpUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string' || /^data:/i.test(rawUrl)) return '';
    try {
      const resolved = new URL(rawUrl, location.href).toString();
      return /^https?:\/\//i.test(resolved) ? resolved : '';
    } catch {
      return '';
    }
  }

  function extractJsonLdMedia() {
    const empty = { title: '', episode: '', episodeTitle: '', coverUrl: '', isMediaEntity: false, isAudio: false };
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    if (!scripts.length) return empty;

    const findEntity = (node) => {
      if (!node || typeof node !== 'object') return null;
      if (Array.isArray(node)) {
        for (const item of node) {
          const hit = findEntity(item);
          if (hit) return hit;
        }
        return null;
      }
      if (Array.isArray(node['@graph'])) {
        const hit = findEntity(node['@graph']);
        if (hit) return hit;
      }
      const rawType = Array.isArray(node['@type']) ? node['@type'].join(' ') : String(node['@type'] || '');
      if (/\b(?:VideoObject|TVEpisode|Episode|Movie|TVSeries|Clip|AudioObject|MusicRecording|MediaObject)\b/i.test(rawType)) {
        return node;
      }
      return null;
    };

    for (const script of scripts) {
      try {
        const parsed = JSON.parse(script.textContent || '');
        const entity = findEntity(parsed);
        if (!entity) continue;
        const rawEntityType = Array.isArray(entity['@type'])
          ? entity['@type'].join(' ')
          : String(entity['@type'] || '');
        const isAudio = /\b(?:AudioObject|MusicRecording)\b/i.test(rawEntityType);
        const seriesName =
          typeof entity.partOfSeries?.name === 'string'
            ? entity.partOfSeries.name.trim()
            : typeof entity.partOfSeason?.partOfSeries?.name === 'string'
            ? entity.partOfSeason.partOfSeries.name.trim()
            : '';
        const entityName = typeof entity.name === 'string' ? entity.name.trim() : '';
        const title = seriesName || entityName || (typeof entity.headline === 'string' ? entity.headline.trim() : '');
        const episode =
          entity.episodeNumber !== undefined && entity.episodeNumber !== null
            ? String(entity.episodeNumber).trim()
            : '';
        const episodeTitle =
          seriesName && entityName && entityName.toLowerCase() !== seriesName.toLowerCase()
            ? entityName
            : typeof entity.byArtist?.name === 'string'
            ? entity.byArtist.name.trim()
            : '';
        const rawImg = Array.isArray(entity.thumbnailUrl)
          ? entity.thumbnailUrl[0]
          : entity.thumbnailUrl ||
            (typeof entity.image === 'string'
              ? entity.image
              : Array.isArray(entity.image)
              ? entity.image[0]?.url || entity.image[0]
              : entity.image?.url || '');
        return {
          title,
          episode,
          episodeTitle,
          coverUrl: resolveHttpUrl(typeof rawImg === 'string' ? rawImg : ''),
          isMediaEntity: true,
          isAudio,
        };
      } catch {
        // Ignore malformed JSON-LD blocks
      }
    }
    return empty;
  }

  function getMediaSessionInfo() {
    try {
      const md = navigator.mediaSession?.metadata;
      if (!md) return { title: '', subtitle: '', coverUrl: '' };
      let coverUrl = '';
      if (Array.isArray(md.artwork) && md.artwork.length > 0) {
        const sorted = [...md.artwork].sort((a, b) => {
          const aw = parseInt(String(a?.sizes || '').split('x')[0], 10) || 0;
          const bw = parseInt(String(b?.sizes || '').split('x')[0], 10) || 0;
          return bw - aw;
        });
        coverUrl = resolveHttpUrl(sorted[0]?.src || '');
      }
      return {
        title: typeof md.title === 'string' ? md.title.trim() : '',
        subtitle: [md.artist, md.album]
          .filter((v) => typeof v === 'string' && v.trim())
          .map((v) => v.trim())
          .join(' · '),
        coverUrl,
      };
    } catch {
      return { title: '', subtitle: '', coverUrl: '' };
    }
  }

  function findGenericDomEpisode() {
    const activeEp = document.querySelector(
      '[aria-current="true"], [aria-current="page"], .episode.active, .ep.active, .episodes .active, .ep-item.active, .episode-item.active, [data-episode].active, [data-ep].active'
    );
    if (!activeEp) return '';
    return (
      activeEp.getAttribute('data-episode') ||
      activeEp.getAttribute('data-ep') ||
      activeEp.getAttribute('data-number') ||
      activeEp.getAttribute('data-num') ||
      extractEpisodeNumber(activeEp.textContent || '') ||
      ''
    );
  }

  function findBestFallbackCover(jsonLd, mediaSessionInfo) {
    const metaOrAttrCover =
      mediaSessionInfo.coverUrl ||
      jsonLd.coverUrl ||
      getCoverMeta('og:image') ||
      getCoverMeta('og:image:secure_url') ||
      getCoverMeta('twitter:image') ||
      getCoverMeta('twitter:image:src') ||
      getAttr('link[rel="image_src"]', 'href') ||
      getAttr('video[poster]', 'poster');
    if (metaOrAttrCover) return metaOrAttrCover;

    const candidateImgs = Array.from(document.querySelectorAll('img')).filter((img) => {
      const hint = `${img.className || ''} ${img.id || ''} ${img.alt || ''} ${img.getAttribute('src') || ''}`;
      if (!/(poster|cover|thumb|artwork|backdrop)/i.test(hint)) return false;
      const rect = img.getBoundingClientRect();
      return rect.width >= 100 && rect.height >= 100;
    });
    if (candidateImgs.length > 0) {
      return resolveHttpUrl(candidateImgs[0].currentSrc || candidateImgs[0].getAttribute('src') || '');
    }
    return '';
  }

  function collectTabLogoInfo() {
    const scored = [];
    const seen = new Set();
    const pushCandidate = (rawUrl, baseScore) => {
      const resolved = resolveHttpUrl(rawUrl);
      if (!resolved || seen.has(resolved)) return;
      seen.add(resolved);
      const lower = resolved.toLowerCase();
      const isSvg = /\.svg(?:$|[?#])/i.test(lower);
      const isIco = /\.ico(?:$|[?#])/i.test(lower);
      let formatScore = 0;
      if (isSvg) formatScore = -1000;
      else if (isIco) formatScore = 100;
      else formatScore = 1000;
      scored.push({ url: resolved, score: baseScore + formatScore, isSvg });
    };

    const iconLinks = document.querySelectorAll(
      'link[rel~="apple-touch-icon"], link[rel~="apple-touch-icon-precomposed"], link[rel~="icon"], link[rel="shortcut icon"], link[rel~="fluid-icon"]'
    );
    for (const link of iconLinks) {
      const href = link.getAttribute('href') || '';
      if (!href || /^data:/i.test(href)) continue;
      const typeAttr = (link.getAttribute('type') || '').toLowerCase();
      if (typeAttr.includes('svg')) {
        const resolvedSvg = resolveHttpUrl(href);
        if (resolvedSvg && !seen.has(resolvedSvg)) {
          seen.add(resolvedSvg);
          scored.push({ url: resolvedSvg, score: -1000, isSvg: true });
        }
        continue;
      }
      const rel = (link.getAttribute('rel') || '').toLowerCase();
      const sizesAttr = (link.getAttribute('sizes') || '').toLowerCase();
      let maxDim = 0;
      for (const m of sizesAttr.matchAll(/(\d+)\s*x\s*(\d+)/g)) {
        maxDim = Math.max(maxDim, parseInt(m[1], 10) || 0);
      }
      const relBonus = rel.includes('apple-touch-icon') ? 300 : 150;
      pushCandidate(href, relBonus + Math.min(maxDim, 512));
    }

    try {
      const defaultIco = new URL('/favicon.ico', location.origin).toString();
      if (/^https?:\/\//i.test(defaultIco) && !seen.has(defaultIco)) {
        seen.add(defaultIco);
        scored.push({ url: defaultIco, score: 50, isSvg: false });
      }
    } catch {
      // Ignore invalid origin
    }

    scored.sort((a, b) => b.score - a.score);
    const rasterFirst = scored.filter((item) => !item.isSvg).map((item) => item.url);
    const svgUrls = scored.filter((item) => item.isSvg).map((item) => item.url);
    const allCandidates = [...rasterFirst, ...svgUrls].slice(0, 6);
    return {
      primary: rasterFirst[0] || svgUrls[0] || '',
      candidates: allCandidates,
    };
  }

  function scrapeMetadata() {
    if (!isTopFrame) return {};

    const custom = getMatchingCustomRule() || {};
    const host = location.hostname;
    const siteName = detectSiteName(host);
    const adapter = SITE_ADAPTERS.find((a) => a.match(host));
    const adapterResult = (adapter ? adapter.scrape() : {}) || {};

    if (adapterResult.isTransitionStale) {
      return {
        title: '',
        episode: '',
        episodeTitle: '',
        coverUrl: '',
        tabLogoUrl: '',
        tabLogoCandidates: [],
        siteName,
        pageUrl: location.href,
        isCatalogPage: false,
        isTransitionStale: true,
        hasJsonLdMedia: false,
        hasJsonLdAudio: false,
      };
    }

    const jsonLd = extractJsonLdMedia();
    const mediaSessionInfo = getMediaSessionInfo();
    const rawFallbackTitle =
      mediaSessionInfo.title ||
      jsonLd.title ||
      getMeta('og:title') ||
      getMeta('twitter:title') ||
      getText('main h1') ||
      getText('article h1') ||
      getText('h1') ||
      document.title;
    const fallbackTitle = cleanDocumentTitle(rawFallbackTitle, siteName);
    const fallbackEpisode =
      jsonLd.episode ||
      findGenericDomEpisode() ||
      extractEpisodeNumber(getMeta('og:title')) ||
      extractEpisodeNumber(document.title) ||
      extractEpisodeNumber(location.pathname + location.search);
    const fallbackEpisodeTitle = jsonLd.episodeTitle || mediaSessionInfo.subtitle || '';
    const fallbackCover = findBestFallbackCover(jsonLd, mediaSessionInfo);

    const customTitle =
      typeof custom?.title === 'string' && custom.title
        ? cleanDocumentTitle(getText(custom.title), siteName)
        : '';
    const customEpisodeRaw = typeof custom?.episode === 'string' && custom.episode ? getText(custom.episode) : '';
    const customEpisode = customEpisodeRaw ? extractEpisodeNumber(customEpisodeRaw) || customEpisodeRaw : '';
    const customEpisodeTitle = typeof custom?.episodeTitle === 'string' && custom.episodeTitle ? getText(custom.episodeTitle) : '';
    const customCover =
      typeof custom?.cover === 'string' && custom.cover
        ? getAttr(custom.cover, 'src') || getAttr(custom.cover, 'href')
        : '';

    const resolvedTitle = adapterResult.isCatalogPage
      ? customTitle || adapterResult.title || siteName
      : cleanDocumentTitle(customTitle || adapterResult.title || fallbackTitle || '', siteName);
    const resolvedEpisode = customEpisode || adapterResult.episode || fallbackEpisode || '';
    const rawResolvedEpisodeTitle = customEpisodeTitle || adapterResult.episodeTitle || fallbackEpisodeTitle || '';
    const resolvedEpisodeTitle = /^music\.youtube\.com$/i.test(host)
      ? rawResolvedEpisodeTitle
      : cleanEpisodeTitle(rawResolvedEpisodeTitle, resolvedEpisode, [
          resolvedTitle,
          rawFallbackTitle,
          adapterResult.title,
        ]);

    const tabLogoInfo = collectTabLogoInfo();

    return {
      title: resolvedTitle,
      episode: resolvedEpisode,
      episodeTitle: resolvedEpisodeTitle,
      coverUrl: customCover || adapterResult.coverUrl || fallbackCover || '',
      tabLogoUrl: tabLogoInfo.primary,
      tabLogoCandidates: tabLogoInfo.candidates,
      siteName,
      pageUrl: location.href,
      isCatalogPage: Boolean(adapterResult.isCatalogPage),
      isTransitionStale: false,
      _rawDomTitle: adapterResult._rawDomTitle || '',
      _ytVideoId: adapterResult._ytVideoId || '',
      hasJsonLdMedia: Boolean(jsonLd.isMediaEntity),
      hasJsonLdAudio: Boolean(jsonLd.isAudio),
    };
  }

  const AUDIO_DEDICATED_HOST_REGEX =
    /(?:^|\.)(?:music\.youtube\.com|open\.spotify\.com|spotify\.com|soundcloud\.com|music\.apple\.com|bandcamp\.com|tidal\.com|deezer\.com|audiomack\.com|mixcloud\.com|pandora\.com|music\.amazon\.[a-z.]+|tunein\.com|iheart\.com)$/i;

  function detectMediaType(video, meta) {
    const host = location.hostname.toLowerCase();
    if (AUDIO_DEDICATED_HOST_REGEX.test(host)) {
      return 'audio';
    }
    if (video?.tagName === 'AUDIO') return 'audio';
    const ogType = getMeta('og:type').toLowerCase();
    if (/^(?:music|audio)/i.test(ogType) || meta?.hasJsonLdAudio) {
      return 'audio';
    }
    if (video?.tagName === 'VIDEO') return 'video';
    return 'video';
  }

  // -------------------------------------------------------------------------
  // HTML5 <video> / <audio> Discovery & Listeners
  // -------------------------------------------------------------------------

  function findPrimaryVideo() {
    const videos = Array.from(document.querySelectorAll('video'));
    if (videos.length > 0) {
      const scored = videos
        .map((v) => {
          const rect = v.getBoundingClientRect();
          const area = rect.width * rect.height;
          const score = (v.paused ? 0 : 1000000) + (v.duration > 30 ? 10000 : 0) + area;
          return { v, score, area };
        })
        .filter(
          (item) =>
            item.area > 0 ||
            item.v.readyState > 0 ||
            !item.v.paused ||
            Boolean(item.v.srcObject || item.v.currentSrc || item.v.src)
        )
        .sort((a, b) => b.score - a.score);

      if (scored[0]?.v || videos[0]) {
        return scored[0]?.v || videos[0];
      }
    }

    const audios = Array.from(document.querySelectorAll('audio'));
    const activeAudio = audios.find(
      (a) =>
        !a.paused ||
        a.currentTime > 0 ||
        a.readyState >= 1 ||
        (Number.isFinite(a.duration) && a.duration > 5)
    );
    return activeAudio || null;
  }

  function hasKnownVideoEmbedIframe() {
    const iframes = document.querySelectorAll('iframe[src], iframe[data-src]');
    for (const iframe of iframes) {
      const src = iframe.getAttribute('src') || iframe.getAttribute('data-src') || '';
      if (
        /(?:youtube|vimeo|dailymotion|twitch|vidstream|filemoon|streamtape|mp4upload|megacloud|vidcloud|mixdrop|voe\.|dood|jwplayer|cloudflarestream|bunnycdn|mediadelivery|embed)/i.test(
          src
        )
      ) {
        return true;
      }
    }
    return false;
  }

  function looksLikePlaybackPage(meta, video) {
    if (meta.isTransitionStale || meta.isCatalogPage) return false;
    const host = location.hostname.toLowerCase();
    const isYouTubeMusic = host === 'music.youtube.com';
    if (isYouTubeMusic && meta.title && (video || hasActiveYouTubeMusicPlayback())) {
      return true;
    }
    const isKnownSite = isDomainExplicitlyAllowlisted() || SITE_ADAPTERS.some((a) => a.match(host));
    const hasEmbedIframe = hasKnownVideoEmbedIframe();
    const pathAndQuery = `${location.pathname} ${location.search}`;
    const looksLikeWatchUrl = /(?:\/watch|\/episode|\/ep[\-_]?\d+|\/v\/|\/video\/|\/player|\/stream|\?v=|\/shorts\/|\/live\/)/i.test(
      pathAndQuery
    );
    if (video) {
      const rect = video.tagName === 'VIDEO' ? video.getBoundingClientRect() : null;
      const isTinyMutedPreview =
        video.tagName === 'VIDEO' &&
        video.muted &&
        !looksLikeWatchUrl &&
        rect &&
        rect.width > 0 &&
        rect.width < 320 &&
        rect.height < 200 &&
        (!Number.isFinite(video.duration) || video.duration <= 90);
      if (
        !isTinyMutedPreview &&
        (video.duration > 20 ||
          !video.paused ||
          video.currentTime > 0 ||
          (video.readyState >= 1 && Boolean(video.currentSrc || video.src || video.srcObject)))
      ) {
        return true;
      }
    }

    const ogType = getMeta('og:type').toLowerCase();
    const isMediaOg = /^(?:video|music|movie|tv_show|episode)/i.test(ogType);

    if (isKnownSite && meta.title && (meta.episode || hasEmbedIframe || looksLikeWatchUrl)) {
      return true;
    }

    const rule = getMatchingCustomRule();
    if ((rule.title || rule.episode) && meta.title) return true;

    if (meta.title && (meta.hasJsonLdMedia || (isMediaOg && (looksLikeWatchUrl || hasEmbedIframe || Boolean(meta.episode))))) {
      return true;
    }

    if (meta.title && (hasEmbedIframe || meta.episode) && /(episode|ep[\s\-_]*\d+|watch|stream|play)/i.test(`${document.title} ${pathAndQuery}`)) {
      return true;
    }
    return false;
  }

  function looksLikeBrowsingPage(meta) {
    if (!isTopFrame) return false;
    if (meta.isTransitionStale) return false;
    if (meta.isCatalogPage) return true;
    const host = location.hostname.toLowerCase();
    if (isDomainExplicitlyAllowlisted() || SITE_ADAPTERS.some((a) => a.match(host))) {
      return true;
    }
    if (scraperConfig.detectAllSites) {
      const ogType = getMeta('og:type').toLowerCase();
      if (/^(?:video|music|movie|tv_show|website)/i.test(ogType) || meta.hasJsonLdMedia) {
        if (
          /^(?:video|music|movie|tv_show)/i.test(ogType) ||
          meta.hasJsonLdMedia ||
          CATALOG_PATH_REGEX.test(location.pathname) ||
          /\/(?:browse|catalog|directory|anime|series|movies|shows|videos|music|trending|popular|explore|discover)\b/i.test(
            location.pathname
          )
        ) {
          return true;
        }
      }
      const posterCards = document.querySelectorAll(
        'a[href*="/watch"], a[href*="/episode"], a[href*="/video"], a[href*="/anime"], [class*="poster"], [class*="card"] img, ytd-rich-item-renderer, ytd-video-renderer'
      ).length;
      if (posterCards >= 4) {
        return true;
      }
    }
    return false;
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
    if (!scraperConfig.legalConsentAccepted || !scraperConfig.enabled || !isDomainAllowed()) return;

    const video = findPrimaryVideo();
    const meta = isTopFrame ? scrapeMetadata() : {};
    if (meta.isTransitionStale) {
      if (!transitionRetryTimer) {
        transitionRetryTimer = setTimeout(() => {
          transitionRetryTimer = null;
          scanDom(true);
        }, 80);
      }
      return;
    }
    const mediaType = detectMediaType(video, meta);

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
          const browseCover = meta.tabLogoUrl || '';
          const browseKey = `browse|${meta.siteName || ''}|${location.pathname}|${browseCover}`;
          const browseChanged = browseKey !== lastSentKey;
          if (!force && !browseChanged && now - lastReportTime < 1200) return;
          lastReportTime = now;
          lastSentKey = browseKey;
          safeSendMessage({
            type: 'ANIME_MEDIA_UPDATE',
            payload: {
              ...meta,
              coverUrl: browseCover,
              mediaType,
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
      const prePlayKey = `pre|${meta.title || ''}|${meta.episode || ''}|${meta.episodeTitle || ''}|${meta.coverUrl || ''}|${meta.tabLogoUrl || ''}|${mediaType}`;
      if (force || prePlayKey !== lastSentKey) {
        lastReportTime = Date.now();
        lastSentKey = prePlayKey;
        if (meta._ytVideoId) {
          lastReportedYtId = meta._ytVideoId;
          lastReportedVideoTitle = meta._rawDomTitle || meta.title || '';
        }
        safeSendMessage({
          type: 'ANIME_MEDIA_UPDATE',
          payload: {
            ...meta,
            mediaType,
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
      ? `${location.href}|${mediaType}|${meta.title || ''}|${meta.episode || ''}|${meta.episodeTitle || ''}|${meta.coverUrl || ''}|${meta.tabLogoUrl || ''}|${isPaused}|${video ? 1 : 0}|${Math.round(durationVal)}`
      : `${mediaType}|${isPaused}|${video ? 1 : 0}|${Math.round(durationVal)}`;
    const stateChanged = stateKey !== lastSentKey;

    const now = Date.now();
    if (!force && !stateChanged && now - lastReportTime < 250) return;

    lastReportTime = now;
    lastSentKey = stateKey;
    if (isTopFrame && meta._ytVideoId) {
      lastReportedYtId = meta._ytVideoId;
      lastReportedVideoTitle = meta._rawDomTitle || meta.title || '';
    }

    safeSendMessage({
      type: 'ANIME_MEDIA_UPDATE',
      payload: {
        ...meta,
        mediaType,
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
      navTransitionPrevYtId = lastReportedYtId || extractYouTubeVideoId(lastUrl);
      navTransitionAt = Date.now();
      lastUrl = location.href;
      lastSentKey = '';
      lastReportTime = 0;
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
    mutationDebounce = setTimeout(() => scanDom(false), 70);
  });

  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.head) {
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
  }

  const scheduleSpaRescan = () => {
    setTimeout(() => scanDom(true), 45);
    setTimeout(() => scanDom(false), 300);
  };

  const wrapHistoryMethod = (method) => {
    const original = history[method];
    history[method] = function (...args) {
      const result = original.apply(this, args);
      scheduleSpaRescan();
      return result;
    };
  };

  wrapHistoryMethod('pushState');
  wrapHistoryMethod('replaceState');
  window.addEventListener('popstate', scheduleSpaRescan);
  window.addEventListener('hashchange', scheduleSpaRescan);
  window.addEventListener('yt-navigate-finish', scheduleSpaRescan);
  window.addEventListener('yt-page-data-updated', scheduleSpaRescan);
  window.addEventListener('beforeunload', () => {
    if (isTopFrame) {
      safeSendMessage({ type: 'ANIME_MEDIA_CLEARED' });
    }
  });

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === 'RESCAN_MEDIA') {
      lastSentKey = '';
      lastReportTime = 0;
      loadConfig()
        .then(() => {
          sendResponse({ ok: true });
        })
        .catch(() => {
          scanDom(true);
          sendResponse({ ok: true });
        });
      return true;
    }
    return false;
  });

  // -------------------------------------------------------------------------
  // Sync Settings from chrome.storage.local
  // -------------------------------------------------------------------------

  async function loadConfig() {
    try {
      const data = await chrome.storage.local.get([
        'legalConsentAccepted',
        'enabled',
        'showBrowsingStatus',
        'scraper',
      ]);
      const rawScraper = data.scraper || {};
      const domainMode = rawScraper.domainMode || 'allowlist';
      scraperConfig = {
        legalConsentAccepted: Boolean(data.legalConsentAccepted),
        enabled: data.enabled !== false,
        showBrowsingStatus: Boolean(data.showBrowsingStatus),
        detectAllSites:
          typeof rawScraper.detectAllSites === 'boolean'
            ? rawScraper.detectAllSites
            : domainMode === 'all' || domainMode === 'blocklist',
        filterBlocklist: rawScraper.filterBlocklist !== false,
        domainMode,
        allowlistDomains: Array.isArray(rawScraper.allowlistDomains)
          ? rawScraper.allowlistDomains
          : Array.isArray(rawScraper.domains) && rawScraper.domains.length > 0 && domainMode !== 'blocklist'
          ? rawScraper.domains
          : [...DEFAULT_ALLOWLIST_DOMAINS],
        blocklistDomains: Array.isArray(rawScraper.blocklistDomains)
          ? rawScraper.blocklistDomains
          : domainMode === 'blocklist' && Array.isArray(rawScraper.domains)
          ? rawScraper.domains
          : [],
        excludeHomeTabs: Boolean(rawScraper.excludeHomeTabs),
        excludeHomeDomains: Array.isArray(rawScraper.excludeHomeDomains)
          ? rawScraper.excludeHomeDomains
          : [],
        domains: rawScraper.domains || [],
        globalSelectors: rawScraper.globalSelectors || {},
        siteRules: rawScraper.siteRules || [],
      };
      if (!scraperConfig.legalConsentAccepted) {
        if (lastSentKey) {
          lastSentKey = '';
          safeSendMessage({ type: 'ANIME_MEDIA_CLEARED' });
        }
        return;
      }
      scanDom(true);
    } catch {
      // Ignore
    }
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (
      area === 'local' &&
      (changes.legalConsentAccepted || changes.enabled || changes.showBrowsingStatus || changes.scraper)
    ) {
      loadConfig();
    }
  });

  loadConfig();
})();
