/* Media discovery and browser compatibility checks. */
window.createMediaAnalytics = ({
  session, isOpen, anime = false, AW_EPORNER, AW_HENTAICITY_HOME, MG_OTHER_KISU, AW_CLOUD_ORIGIN, MG_OTHER_NINE,
  awSiteUrl, awReadBrowserPage, awHostedConfig, awHostedRequest,
  awParsePage, awWebUrl, saveFile, readCsv, canAddManga, addManga, canAddAnime, addAnime, checkChannel, channelPath,
  discoveryDestination, openDiscoveryLink, knownCatalog
}) => {
  let access, panel, workspace;
  const currentUser = () => {
    const {user} = session();
    return user && !user.isAnonymous ? user : null;
  };
  const adminPermission = snapshot => snapshot?.exists() ? snapshot.data()?.catalogAccess === true : null;
  function roleAllowsCatalog(uid, admin, viewer, owner) {
    if (!admin) return false;
    const permission = adminPermission(admin);
    return permission === null ? !!viewer?.exists() :
      permission || !!(owner?.exists() && owner.data()?.uid === uid);
  }

  const roleDocuments = uid => [['admins', uid], ['mediaViewers', uid], ['restrictedAnimeControl', 'manager']];
  const allowed = () => anime ? !!currentUser() :
    !!access && access.uid === currentUser()?.uid && roleAllowsCatalog(access.uid, ...access.roles);

  async function confirmAccess(signal) {
    if (!allowed()) return false;
    if (anime) return !signal.aborted;
    const current = access;
    const permitted = await verifyRole(current.uid, signal);
    return permitted && current === access && allowed();
  }

  async function verifyRole(uid, signal) {
    const {fs, db} = session();
    if (!fs?.getDocFromServer || !db || currentUser()?.uid !== uid) return false;
    const checks = Promise.allSettled(roleDocuments(uid).map(path =>
      fs.getDocFromServer(fs.doc(db, ...path))));
    const deadline = AbortSignal.any([signal, AbortSignal.timeout(8000)]);
    let abort;
    const results = await Promise.race([checks, new Promise(resolve => {
      abort = () => resolve([]);
      if (deadline.aborted) abort();
      else deadline.addEventListener('abort', abort, {once: true});
    })]);
    deadline.removeEventListener('abort', abort);
    return currentUser()?.uid === uid && !signal.aborted &&
      roleAllowsCatalog(uid, ...results.map(check => check.status === 'fulfilled' ? check.value : null));
  }

  function closePanel() {
    if (!panel) return;
    panel.audit?.abort();
    panel.candidateChecks?.forEach(request => request.abort());
    panel = null;
  }

  function stop() {
    const previous = access;
    access = null;
    workspace?.search?.abort();
    workspace = null;
    previous?.listeners.forEach(unsubscribe => unsubscribe());
    closePanel();
  }

  function watch(update) {
    const user = currentUser();
    const {fs, db} = session();
    if (!user || !fs || !db) { stop(); return; }
    if (access?.uid === user.uid) return;
    stop();
    const state = access = {uid: user.uid, roles: [null, null, null], listeners: []};
    const setRole = (index, enabled) => {
      if (state !== access || currentUser()?.uid !== state.uid) return;
      const previous = allowed();
      state.roles[index] = enabled;
      if (previous === allowed()) return;
      if (!allowed()) { workspace?.search?.abort(); closePanel(); workspace = null; }
      if (isOpen()) update();
    };
    roleDocuments(user.uid).forEach((path, index) => {
      const ref = fs.doc(db, ...path);
      state.listeners.push(fs.onSnapshot(ref, {includeMetadataChanges: true}, snapshot => {
        if (!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites) setRole(index, snapshot);
      }, () => setRole(index, null)));
    });
  }

  function publicURL(raw) {
    const url = awWebUrl(raw);
    return url?.protocol === 'https:' && !url.port && !url.username && !url.password &&
      /\.[a-z]{2,}$/i.test(url.hostname) && !/\.(?:localhost|local|internal|lan|test)$/i.test(url.hostname) ? url : null;
  }

  function siteOrigin(raw) {
    const url = publicURL(raw);
    return url?.origin || '';
  }

  const discoveryTypes = anime ? {
    anime: 'anime streaming episodes official licensed -site:youtube.com -site:youtu.be -hentai -porn -nsfw -xxx',
    youtube: 'official anime YouTube channel site:youtube.com -hentai -porn -nsfw'
  } : {
    'ggg-video': 'hentai anime video streaming catalog',
    p: 'live-action adult video streaming catalog',
    'ggg-manga': 'hentai manga doujinshi reading catalog'
  };
  const privateOrigins = {
    'ggg-video': siteOrigin(AW_HENTAICITY_HOME),
    p: siteOrigin(AW_EPORNER),
    'ggg-manga': siteOrigin(MG_OTHER_KISU)
  };

  const unprefixedHost = host => host.replace(/^www\./, '');
  const domainOf = origin => unprefixedHost(new URL(origin).hostname);
  const privateDomains = new Set([...Object.values(privateOrigins), AW_CLOUD_ORIGIN, MG_OTHER_NINE]
    .filter(Boolean).map(domainOf));
  const integratedOrigins = anime ? {} : privateOrigins;
  const integratedDomains = anime ? new Set() : privateDomains;
  const categoryLabel = category => category === 'youtube' ? 'YouTube channels' : category === 'anime' ? 'Anime sites' : category;
  const categoryOptions = Object.keys(discoveryTypes).map(category => `<option value="${category}">${categoryLabel(category)}</option>`).join('');
  // Older saved records and CSV exports can still contain the retired discovery category.
  const savedCategory = category => category === 'youtube' || Object.hasOwn(discoveryTypes, category);
  const savedCategoryOptions = categoryOptions + (anime ? '' : `<option value="youtube">${categoryLabel('youtube')}</option>`);
  const adultResult = /hentai|porn|\b(?:nsfw|xxx|doujinshi)\b|adult[ -]+(?:video|streaming|animation)/i;
  const outsideAnimeScope = (url, text) => privateDomains.has(domainOf(url.origin)) || adultResult.test(url.href + ' ' + text);

  function discoveryRank(candidate, type) {
    if (candidate.origin === integratedOrigins[type]) return 3;
    return candidate.result?.status === 'verified' ? 2 : 0;
  }

  const searchKey = uid => 'lil-media-web-search:' + uid;
  const searchKeyValid = key => /^[A-Za-z0-9_-]{16,256}$/.test(key);
  function readSearchKey(uid) {
    try {
      const key = localStorage.getItem(searchKey(uid)) || '';
      return searchKeyValid(key) ? key : '';
    } catch { return ''; }
  }

  function youtubeVideoId(url) {
    if (!url) return '';
    const host = unprefixedHost(url.hostname);
    const id = host === 'youtu.be' ? url.pathname.slice(1) :
      ['youtube.com', 'm.youtube.com', 'youtube-nocookie.com'].includes(host)
        ? url.pathname === '/watch' ? url.searchParams.get('v') : /^\/embed\/([\w-]{11})$/.exec(url.pathname)?.[1]
        : '';
    return id && /^[\w-]{11}$/.test(id) ? id : '';
  }

  const youtubeHost = url => /(?:^|\.)(?:youtube\.com|youtu\.be|youtube-nocookie\.com)$/i.test(url?.hostname || '');
  function channelURL(url) {
    const path = channelPath(url);
    return path ? new URL('https://www.youtube.com' + path) : null;
  }
  const channelIdentity = url => url.pathname.startsWith('/@') ? url.pathname.toLowerCase() : url.pathname;
  const channelNameKey = name => String(name || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

  function catalogExclusions(state, type, includeSaved = true) {
    const catalog = knownCatalog();
    const keys = new Set(type === 'youtube' ? [] : integratedDomains);
    const saved = includeSaved ? state.imported : [];
    const names = new Set([...catalog.channels, ...saved
      .filter(source => source.category === 'youtube' && source.status === 'verified')
      .map(source => source.title)].map(channelNameKey).filter(Boolean));
    function key(url) {
      if (!url) return '';
      if (type !== 'youtube') return youtubeHost(url) ? '' : domainOf(url.origin);
      const channel = channelURL(url);
      const video = youtubeVideoId(url);
      if (channel) return 'channel:' + channelIdentity(channel);
      return video ? 'video:' + video : '';
    }
    for (const value of [...catalog.urls, ...saved.map(source => source.url)]) {
      const id = key(publicURL(value));
      if (id) keys.add(id);
    }
    return {key, has: (url, publisher) => keys.has(key(url)) ||
      (type === 'youtube' && names.has(channelNameKey(publisher)))};
  }

  async function searchWebPage(query, type, host, key, page, signal) {
    const scope = discoveryTypes[type];
    const scoped = [host ? 'site:' + host : '', query, scope].filter(Boolean).join(' ');
    let response;
    try {
      response = await fetch('https://google.serper.dev/search', {
        method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
        cache: 'no-store', signal, headers: {'Content-Type': 'application/json', 'X-API-KEY': key},
        body: JSON.stringify({q: scoped, num: 10, page})
      });
    } catch {
      signal.throwIfAborted();
      throw new Error('Could not reach Serper from this browser. Check your connection or whether a browser extension is blocking google.serper.dev.');
    }
    const payload = await response.json().catch(() => null);
    signal.throwIfAborted();
    if (!response.ok) {
      const providerMessage = typeof payload?.message === 'string' ? payload.message : '';
      if (response.status === 402 || /\b(?:no credits|not enough credits|insufficient credits|out of credits)\b/i.test(providerMessage))
        throw new Error('Serper reports that this account is out of search credits.');
      if (response.status === 401 || response.status === 403)
        throw new Error('Serper rejected the API key. Check it in Settings → Connections.');
      if (response.status === 429)
        throw new Error('Serper is limiting requests. Wait a moment and search again.');
      throw new Error(`Serper returned HTTP ${response.status}. Try again shortly.`);
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload))
      throw new Error('Serper returned an unreadable response. Try again shortly.');
    const organic = Array.isArray(payload.organic) ? payload.organic.slice(0, 10) : [];
    const candidates = [];
    for (const item of organic) {
      let url = typeof item?.link === 'string' ? publicURL(item.link) : null;
      if (!url || (host && unprefixedHost(url.hostname) !== unprefixedHost(host))) continue;
      if ((anime || type === 'youtube') && outsideAnimeScope(url, [item.title, item.snippet].join(' '))) continue;
      if (type === 'youtube') {
        url = channelURL(url) || (youtubeVideoId(url) ? url : null);
        if (!url) continue;
      } else if (youtubeHost(url)) continue;
      url.hash = '';
      candidates.push({
        origin: url.origin, url, title: typeof item.title === 'string' ? item.title.trim().slice(0, 150) : ''
      });
      if (candidates.length === 10) break;
    }
    return {candidates, signature: organic.length ? JSON.stringify(organic.map(item => item?.link)) : ''};
  }

  const sourcesKey = uid => (anime ? 'lil-anime-discovered-sites:' : 'lil-media-discovered-sites:') + uid;
  const sourceIdentity = source => {
    const url = publicURL(source.url);
    const channel = channelURL(url);
    if (channel) return 'channel:' + channelIdentity(channel);
    const video = anime && youtubeVideoId(url);
    if (video) return 'youtube:' + video;
    return source.category === 'ggg-manga' && source.url !== source.origin+'/' ? source.url : domainOf(source.origin);
  };
  function sourceRecord(value) {
    const origin = siteOrigin(typeof value === 'string' ? value : value?.origin);
    if (!origin) return null;
    const page = value?.url ? publicURL(String(value.url)) : null;
    if (anime && outsideAnimeScope(page || new URL(origin), value?.title || '')) return null;
    return {
      origin,
      url: page?.origin === origin ? origin + page.pathname +
        ((anime && youtubeVideoId(page)) || value?.category === 'ggg-manga' ? page.search : '') : origin + '/',
      title: typeof value?.title === 'string' ? value.title.trim().slice(0, 150) : '',
      category: channelURL(page) ? 'youtube' : savedCategory(value?.category) ? value.category : '',
      status: ['verified', 'unsupported', 'partial', 'issue'].includes(value?.status) ? value.status :
        value?.status === 'ready' ? 'partial' : 'unchecked'
    };
  }

  function readSites(uid) {
    try {
      const saved = JSON.parse(localStorage.getItem(sourcesKey(uid)) || '[]');
      if (!Array.isArray(saved)) return [];
      const sites = new Map();
      for (const item of saved) {
        const source = sourceRecord(item);
        if (!source) continue;
        if (integratedDomains.has(domainOf(source.origin))) continue;
        const id = sourceIdentity(source);
        const previous = sites.get(id);
        if (!previous || (!previous.category && source.category)) sites.set(id, source);
        if (sites.size === 30) break;
      }
      return [...sites.values()];
    } catch { return []; }
  }

  function candidateSource(candidate, category) {
    return sourceRecord({
      origin: candidate.origin, url: candidate.result?.sample || candidate.url.href, title: candidate.title,
      category, status: candidate.result?.status
    });
  }

  function csvSources(text) {
    const [header, ...rows] = readCsv(text.replace(/^\uFEFF/, ''));
    const columns = header?.map(column => column.trim().toLowerCase()) || [];
    const fields = ['site_url', 'result_url', 'title', 'category'];
    if (fields.some(field => columns.indexOf(field) < 0 || columns.indexOf(field) !== columns.lastIndexOf(field))) {
      throw new Error('Choose a Saved sources CSV exported from Analytics.');
    }
    const [originColumn, urlColumn, titleColumn, categoryColumn] = fields.map(field => columns.indexOf(field));
    return rows.map(row => {
      if (row.length !== columns.length) return null;
      const origin = siteOrigin(row[originColumn].trim());
      const url = publicURL(row[urlColumn].trim());
      const category = row[categoryColumn].trim();
      if (!origin || !url || url.origin !== origin || (category && !savedCategory(category))) return null;
      return sourceRecord({origin, url: url.href, title: row[titleColumn], category: anime && !category ? 'anime' : category});
    });
  }

  function exportSavedSources(sources) {
    const rows = [
      ['site_url', 'result_url', 'title', 'category', 'compatibility'],
      ...sources.map(({origin, url, title, category, status}) =>
        [origin, url, title || new URL(origin).hostname, category, status])
    ];
    const cell = value => {
      const prefix = /^\s*[=+@-]|^[\t\r\n]/.test(value) ? "'" : '';
      return '"' + prefix + value.replace(/"/g, '""') + '"';
    };
    saveFile(anime ? 'saved-anime-sites.csv' : 'saved-sources.csv', '\uFEFF' + rows.map(row => row.map(cell).join(',')).join('\r\n') + '\r\n',
      'text/csv;charset=utf-8', 'Saved sources export');
  }

  function sameSiteURL(value, base) {
    if (!value) return null;
    try {
      const url = publicURL(new URL(value, base).href);
      return url?.origin === base.origin ? url : null;
    } catch { return null; }
  }

  function mediaSignature(bytes, kind) {
    const head = String.fromCharCode(...bytes);
    if (kind === 'video') return head.slice(4, 8) === 'ftyp' ||
      (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3);
    return (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) ||
      (bytes[0] === 0x89 && head.slice(1, 4) === 'PNG') || head.startsWith('GIF8') ||
      (head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP') ||
      (head.slice(4, 8) === 'ftyp' && /^avi[fs]$/.test(head.slice(8, 12)));
  }

  async function checkMedia(url, kind, signal) {
    try {
      const response = await fetch(url, {
        credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', signal,
        headers: {Range: 'bytes=0-15'}
      });
      const mime = response.headers.get('content-type') || '';
      const allowedType = kind === 'video' ? /^video\/(?:mp4|webm)\b/i : /^image\/(?:png|jpeg|gif|webp|avif)\b/i;
      if (!response.ok || !allowedType.test(mime)) {
        await response.body?.cancel();
        return false;
      }
      const reader = response.body?.getReader();
      if (!reader) return false;
      const bytes = new Uint8Array(16);
      try {
        let size = 0;
        while (size < bytes.length) {
          const chunk = await reader.read();
          if (chunk.done) break;
          const data = chunk.value.subarray(0, bytes.length - size);
          bytes.set(data, size);
          size += data.length;
        }
        return mediaSignature(bytes, kind);
      } finally { await reader.cancel().catch(() => {}); }
    } catch {
      signal.throwIfAborted();
      return false;
    }
  }

  async function inspectPage(page, url, title, kind, signal, follow = true) {
    const headings = Array.from(page.querySelectorAll('title,h1,meta[property="og:title"],meta[name="description"]'), element =>
      element.getAttribute('content') || element.textContent).join(' ').slice(0, 1600).replace(/\s+/g, ' ');
    const subject = [title, headings].join(' ');
    if (anime && outsideAnimeScope(url, subject)) return {status: 'unsupported', gone: true, message: 'This page falls outside anime discovery.'};
    const main = (page.querySelector('main,article')?.textContent || page.textContent || '').slice(0, 12000);
    if (/\b(?:site|service|platform) (?:has |is |was |will be )?(?:shut down|shutting down|permanently closed|closed permanently|discontinued)\b/i.test(headings) ||
        (/\bfinal update\b/i.test(headings) && /\b(?:no longer feels right to maintain|shutting down|permanently closed|discontinuing the service)\b/i.test(main))) {
      return {status: 'unsupported', gone: true, message: 'The site is serving a shutdown notice.'};
    }
    if (/\b(?:chatbots?|character chat|AI chat|AI roleplay)\b/i.test(subject)) {
      return {status: 'unsupported', message: 'This is a chat service. It does not offer a compatible media catalog.'};
    }
    if (/\b(?:setup guide|user guide|installation guide|documentation)\b|\bsetup\s*\|/i.test(subject) ||
        /\/(?:docs|documentation|guides)\//i.test(url.pathname)) {
      return {status: 'unsupported', message: 'This page is a guide or documentation.'};
    }

    const selector = kind === 'video'
      ? 'video[src],video[data-src],video source[src],video source[data-src],meta[property="og:video"],meta[property="og:video:secure_url"],meta[property="og:video:url"]'
      : '.chapter-content img,.reading-content img,#reader img,.chapter-reader img,[data-chapter-pages] img';
    const sources = new Map();
    for (const element of page.querySelectorAll(selector)) {
      const value = element.getAttribute('data-src') || element.getAttribute('src') || element.getAttribute('content');
      const media = sameSiteURL(value, url);
      if (media && (kind !== 'video' || /\.(?:mp4|webm)$/i.test(media.pathname))) sources.set(media.origin + media.pathname, media);
      if (sources.size >= (kind === 'video' ? 2 : 3)) break;
    }
    if (sources.size >= (kind === 'video' ? 1 : 2)) {
      const checks = await Promise.all([...sources.values()].map(media => checkMedia(media, kind, signal)));
      if (checks.filter(Boolean).length >= (kind === 'video' ? 1 : 2)) {
        return {status: 'verified', message: kind === 'video'
          ? 'A direct video file passed the browser sample check.'
          : 'Two chapter images passed the browser sample check.'};
      }
      return {status: 'partial', message: 'The page lists media, but the browser could not verify the sample.'};
    }
    if (follow) {
      const pathPattern = anime ? /\/(?:videos?|watch|episodes?)(?:\/|[-_])[^/]+/i :
        kind === 'video' ? /^\/(?:videos?|watch)\/.+/i : /^\/(?:chapter|read)\/.+/i;
      const visited = new Set();
      for (const link of page.querySelectorAll('a[href]')) {
        const detail = sameSiteURL(link.getAttribute('href'), url);
        if (!detail || detail.pathname === url.pathname || !pathPattern.test(detail.pathname)) continue;
        if (visited.has(detail.pathname)) continue;
        visited.add(detail.pathname);
        try {
          const result = await checkLink(detail, '', kind, signal, false);
          if (result.status === 'verified') return {...result, sample: detail.href};
        } catch { signal.throwIfAborted(); }
        if (visited.size >= 2) break;
      }
    }
    return {status: 'partial', message: kind === 'video'
      ? 'Page readable. No compatible video sample was verified.'
      : 'Page readable. No readable manga chapter sample was verified.'};
  }

  async function inspectCandidate(candidate, category, signal, useHosted = true) {
    if (category === 'youtube') {
      let channel = channelURL(candidate.url);
      if (!channel) {
        const id = youtubeVideoId(candidate.url);
        if (!id) return {status: 'unsupported', message: 'No YouTube channel was identified.'};
        const result = await inspectAnimeEmbed(id, signal);
        channel = channelURL(publicURL(result.channelUrl));
        if (!channel) return {status: 'unsupported', message: 'No compatible channel was confirmed.'};
        candidate.url = channel;
        candidate.origin = channel.origin;
        candidate.title = result.channel || channel.pathname;
        candidate.publisher = result.channel;
        return {status: 'verified', message: 'The channel has a public video embed.'};
      }
      const videos = await checkChannel(channel, signal, 8, candidate.title);
      if (!videos.length) return {status: 'partial', message: 'No public upload from this channel could be verified.'};
      candidate.title = videos[0].ch || candidate.title;
      candidate.publisher = videos[0].ch;
      return {status: 'verified', message: 'The channel has a public video embed.'};
    }
    const config = useHosted && !anime ? awHostedConfig() : null;
    const kind = category === 'ggg-manga' ? 'manga' : 'video';
    const browserSignal = AbortSignal.any([signal, AbortSignal.timeout(config ? 4800 : 7500)]);
    try { return await checkLink(candidate.url, candidate.title, kind, browserSignal); }
    catch {
      signal.throwIfAborted();
      if (config?.endpoint && config.token) {
        try {
          const result = await awHostedRequest(config, '/site-page', {url: candidate.url.href}, signal);
          const url = typeof result?.url === 'string' ? publicURL(result.url) : null;
          if (url && awSiteUrl(url.href, candidate.url.href) && typeof result.html === 'string' &&
              result.html.length <= 2 * 1024 * 1024)
            return await inspectPage(awParsePage(result.html), url, candidate.title, kind, signal);
        } catch {}
      }
      return {status: 'partial', message: 'Browser access could not be verified. The site may require an integration.'};
    }
  }

  async function inspectAnimeEmbed(id, signal) {
    const metadata = await window.videoAnalyzerEmbedMetadata?.(id, signal);
    const title = String(metadata?.title || '');
    const frame = typeof metadata?.html === 'string' ?
      awParsePage(metadata.html).querySelector('iframe[src]')?.getAttribute('src') : '';
    if (!frame || youtubeVideoId(publicURL(frame)) !== id ||
        !/\b(?:episode|ep\.?\s*\d+|full anime)\b/i.test(title) ||
        /\b(?:trailer|teaser|clip|preview|reaction|review|recap)\b/i.test(title) || adultResult.test(title)) {
      return {status: 'partial', message: 'No public YouTube episode embed was confirmed for this result.'};
    }
    return {status: 'verified', title, channelUrl: metadata.author_url, channel: String(metadata.author_name || '').slice(0, 120),
      message: 'YouTube lists a public embed for this anime episode.'};
  }

  async function checkLink(url, title, kind, signal, follow = true) {
    if (anime && outsideAnimeScope(url, title)) return {status: 'unsupported', gone: true, message: 'This page falls outside anime discovery.'};
    const youtubeId = anime ? youtubeVideoId(url) : '';
    if (youtubeId) return inspectAnimeEmbed(youtubeId, signal);
    const response = await fetch(url, {credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', signal});
    if (!response.ok) {
      await response.body?.cancel();
      return {status: 'issue', gone: [404, 410].includes(response.status), message: 'The site returned HTTP ' + response.status + '.'};
    }
    if (!/^text\/html\b/i.test(response.headers.get('content-type') || '')) {
      await response.body?.cancel();
      return {status: 'issue', message: 'This address did not return a website.'};
    }
    const page = await awReadBrowserPage(response).catch(() => null);
    signal.throwIfAborted();
    return page ? inspectPage(page, url, title, kind, signal, follow) :
      {status: 'partial', message: 'The page could not be inspected for compatibility.'};
  }

  function reportStorage(state, message) {
    state.storageMessage = message;
    panel?.syncSearch();
  }

  function storeSites(state, sites) {
    try { localStorage.setItem(sourcesKey(state.uid), JSON.stringify(sites)); }
    catch {
      reportStorage(state, 'This browser could not save the source list.');
      return false;
    }
    state.imported = sites;
    return true;
  }

  function saveVerified(state, candidates, category) {
    const seen = new Set([...integratedDomains, ...state.imported.map(source =>
      category === 'youtube' ? sourceIdentity(source) : domainOf(source.origin))]);
    const additions = [];
    for (const candidate of candidates) {
      const source = candidateSource(candidate, category);
      const id = source && (category === 'youtube' ? sourceIdentity(source) : domainOf(source.origin));
      if (!source || candidate.result?.status !== 'verified' || seen.has(id)) continue;
      if (state.imported.length + additions.length >= 30) {
        reportStorage(state, 'Saved sources is full (30). Remove a source to save more.');
        break;
      }
      additions.push(source);
      seen.add(id);
    }
    return additions.length && storeSites(state, [...state.imported, ...additions]) ? additions.length : 0;
  }

  const searchIdentity = ({type, query, host}) => JSON.stringify([type, query.toLowerCase().replace(/\s+/g, ' '), host]);
  const sameSearch = (left, right) => searchIdentity(left) === searchIdentity(right) &&
    left.until === right.until && (left.until || left.limit === right.limit);

  function directAddress(query) {
    if (!/^https:\/\//i.test(query) && !/^[a-z0-9.-]+\.[a-z]{2,}(?:\/\S*)?$/i.test(query)) return null;
    return publicURL(/^https:/i.test(query) ? query : 'https://' + query);
  }

  async function runSearch(state, options) {
    const {key, query, type, host, limit, until} = options;
    const direct = directAddress(query);
    const resume = state.resume && sameSearch(state.resume.options, options) ? state.resume : null;
    const request = state.search = new AbortController();
    const current = () => workspace === state && allowed() && state.uid === currentUser()?.uid && state.search === request;
    const publish = (message, refresh = false) => {
      if (!current()) return;
      state.checked = checked;
      state.webStatus = message;
      if (refresh) panel?.render();
      else panel?.syncSearch();
    };
    const searchId = searchIdentity(options);
    const exclusions = catalogExclusions(state, type, !direct);
    const previousResults = state.resultsSearchId === searchId ?
      state.candidates.filter(candidate => !exclusions.has(candidate.url, candidate.publisher)) : [];
    state.resultsSearchId = searchId;
    state.resume = null;
    if (!resume) {
      state.candidates = [];
      state.storageMessage = '';
    }

    const history = direct
      ? {pending: [{url: direct, origin: direct.origin, title: direct.hostname}]}
      : state.searches.get(searchId) || {page: 1, seen: new Set(), pending: [], signatures: new Set()};
    if (!direct) state.searches.set(searchId, history);
    const displayed = new Set(state.candidates.map(candidate => exclusions.key(candidate.url)));
    const endpoint = request.signal;
    let checked = resume?.checked ?? state.candidates.length;
    let verified = state.candidates.filter(candidate => candidate.result?.status === 'verified').length;
    publish(resume ? 'Resuming search…' : 'Checking search access…', true);
    let saved = resume?.saved || 0, skipped = resume?.skipped || 0, end = '';
    try {
      if (!await confirmAccess(endpoint)) {
        if (!endpoint.aborted) publish('Could not verify media access with Firebase.');
        return;
      }
      while (current() && !endpoint.aborted && (until ? verified === 0 : checked < limit)) {
        if (direct && !history.pending.length) break;
        if (!history.pending.length) {
          publish(`${checked} checked. Searching Serper page ${history.page}…`);
          const fetchPage = () => searchWebPage(query, type, host, key, history.page,
            AbortSignal.any([endpoint, AbortSignal.timeout(12000)]));
          const {candidates, signature} = await fetchPage().catch(error => {
            if (error.name !== 'TimeoutError' || endpoint.aborted) throw error;
            publish(`${checked} checked. Retrying Serper page ${history.page}…`);
            return fetchPage();
          });
          if (!current() || endpoint.aborted) break;
          if (!signature || history.signatures.has(signature)) {
            state.searches.delete(searchId);
            if (!checked && previousResults.length) {
              state.candidates = previousResults;
              end = 'No new sites found. Showing the previous results. Search again to start from page 1.';
            } else {
              end = checked || skipped ? 'No more new results from Serper.' : 'No sites matched this search. Try different keywords or a domain.';
            }
            break;
          }
          history.signatures.add(signature);
          history.page++;
          for (const candidate of candidates) {
            const match = exclusions.key(candidate.url);
            if (history.seen.has(match)) continue;
            history.seen.add(match);
            history.pending.push(candidate);
          }
        }
        history.pending = history.pending.filter(candidate => {
          if (!exclusions.has(candidate.url, candidate.publisher)) return true;
          skipped++;
          return false;
        });
        if (!history.pending.length) continue;
        const batch = history.pending.slice(0, until ? 1 : Math.min(type === 'youtube' ? 2 : 8, limit - checked));
        publish(`${checked} checked. Verifying ${batch.length} ${batch.length===1?'result':'results'}…`);
        await Promise.all(batch.map(async candidate => {
          const signal = AbortSignal.any([endpoint, AbortSignal.timeout(type === 'youtube' ? 12000 : 7500)]);
          try { candidate.result = await inspectCandidate(candidate, type, signal, false); }
          catch {
            if (!endpoint.aborted) candidate.result = {status: 'partial', message: 'The browser did not finish checking this sample. Select it to retry.'};
          }
        }));
        if (!current() || endpoint.aborted) break;
        history.pending.splice(0, batch.length);
        const fresh = batch.filter(candidate => {
          const id = exclusions.key(candidate.url);
          if (exclusions.has(candidate.url, candidate.publisher) || displayed.has(id)) {
            skipped++;
            return false;
          }
          if (!direct && type === 'youtube' && !channelURL(candidate.url)) return false;
          displayed.add(id);
          return true;
        });
        checked += fresh.length;
        verified += fresh.filter(candidate => candidate.result?.status === 'verified').length;
        if (!host) saved += saveVerified(state, fresh, type);
        state.candidates.push(...fresh);
        publish(`${checked} checked · ${verified} verified.`, true);
      }
    } catch (error) {
      if (current() && !endpoint.aborted) {
        if (error.name === 'TimeoutError') {
          state.resume = {options: {query, type, host, limit, until}, saved, checked, skipped};
          end = `Serper timed out twice on page ${history.page}. Resume search to continue from that page.`;
        } else {
          end = error.message || 'Web search failed.';
        }
      }
    } finally {
      if (current()) {
        state.search = null;
        if (endpoint.aborted && !direct && (until ? !verified : checked < limit)) {
          state.resume = {options: {query, type, host, limit, until}, saved, checked, skipped};
        }
        if (endpoint.aborted || end || checked || skipped) {
          const noun = host || type === 'youtube' ? 'result' : 'site';
          const count = `${checked} ${noun}${checked === 1 ? '' : 's'} checked · ${verified} verified.`;
          const savedNotice = saved ? ` ${saved} saved under ${categoryLabel(type)}.` : '';
          const summary = endpoint.aborted ? (state.resume ? 'Paused. Resume to continue this search.' : 'Search stopped.') : until && verified ? 'Found a verified result.' : end;
          const skippedNotice = skipped ? `${skipped} already known or duplicate ${skipped===1?'result':'results'} skipped.` : '';
          state.webStatus = [checked ? count + savedNotice : '', skippedNotice, summary].filter(Boolean).join(' ');
        }
        panel?.render();
      }
    }
  }

  function mount(el, mountScanner) {
    closePanel();
    if (!allowed()) return;
    const {uid} = currentUser();
    if (workspace && workspace.uid !== uid) stop();
    const view = panel = {el};
    const state = workspace ??= {
      uid, imported: readSites(uid), candidates: [], tab: mountScanner ? 'scanner' : 'discover',
      discoveryType: anime ? 'anime' : 'ggg-video', discoveryQuery: '', discoveryHost: '', resultLimit: 50, searches: new Map(), untilVerified: false
    };
    const active = () => panel === view && el.isConnected && allowed() && currentUser()?.uid === uid;
    el.innerHTML = `
      <div class="ggg-analytics">
        <div id="ggg-tabs" class="ggg-tabs" role="tablist" aria-label="Find and save sites">
          ${mountScanner ? '<button id="ggg-scanner-tab" type="button" class="chip" role="tab" aria-controls="ggg-scanner" data-section="scanner">Scanner</button>' : ''}
          <button id="ggg-discover-tab" type="button" class="chip" role="tab" aria-controls="ggg-discover" data-section="discover">Discover sites</button>
          <button id="ggg-saved-tab" type="button" class="chip" role="tab" aria-controls="ggg-saved-sites" data-section="saved">Saved</button>
        </div>
        ${mountScanner ? '<section id="ggg-scanner" role="tabpanel" aria-labelledby="ggg-scanner-tab" hidden></section>' : ''}
        <section id="ggg-discover" role="tabpanel" aria-labelledby="ggg-discover-tab">
          <section class="card ggg-filters">
            <form id="ggg-web-search">
              <h3>${anime ? 'Find anime sites' : 'Find new sites'}</h3>
              <div class="ggg-web-fields">
                <label class="ggg-web-query">Keywords or domain
                  <input type="search" name="q" maxlength="150" placeholder="Keywords or https://…">
                </label>
                <label><span id="ggg-search-category-label">Category</span>
                  <select name="kind" aria-labelledby="ggg-search-category-label">${categoryOptions}</select>
                </label>
                <label>Sites to check
                  <input name="limit" type="number" min="1" max="1000" step="1" inputmode="numeric" required>
                </label>
                <button type="submit" class="btn">Search sites</button>
              </div>
              <div class="ggg-search-options">
                <label><input name="until" type="checkbox"> Keep searching until one verifies</label>
                <button id="ggg-stop-search" type="button" class="chip" hidden>Pause search</button>
              </div>
              <progress id="ggg-progress" aria-label="Sites checked" hidden></progress>
              <p class="mut ggg-message" id="ggg-search-hint" hidden>Continues until a sample passes, there are no more results, or you stop.</p>
              <p class="mut ggg-message" id="ggg-web-status" role="status"></p>
            </form>
            <p class="mut ggg-message" id="ggg-discovery-status" role="status"></p>
          </section>
          <ul class="ggg-candidates" id="ggg-candidates" aria-label="Most likely to work"></ul>
          <details id="ggg-other-sites" hidden>
            <summary id="ggg-other-sites-label"></summary>
            <ul class="ggg-candidates" id="ggg-other-candidates" aria-label="Unverified sites"></ul>
          </details>
        </section>
        <section id="ggg-saved-sites" role="tabpanel" aria-labelledby="ggg-saved-tab" hidden>
          <header class="card ggg-saved-heading">
            <div>
              <h3>Saved sources</h3>
              <p id="ggg-saved-count" class="mut ggg-message"></p>
            </div>
            <div class="ggg-saved-controls">
              <label class="ggg-saved-filter">Category
                <select id="ggg-saved-category" aria-label="Category"><option value="all">All categories</option>${savedCategoryOptions}<option value="">Uncategorized</option></select>
              </label>
              <button id="ggg-export-saved" type="button" class="chip" disabled>Export CSV</button>
              <button id="ggg-import-saved" type="button" class="chip">Import CSV</button>
              <input id="ggg-import-file" type="file" accept=".csv,text/csv" hidden>
            </div>
          </header>
          <p id="ggg-saved-empty" class="mut ggg-message">Search Discover sites to save sources with verified media samples.</p>
          <p id="ggg-saved-status" class="mut ggg-message" role="status"></p>
          <ul id="ggg-sources" class="ggg-saved-list" aria-label="Saved sources"></ul>
        </section>
      </div>`;
    const get = id => el.querySelector('#ggg-' + id);
    const webForm = get('web-search'), webStatus = get('web-status');
    const tabs = [...get('tabs').querySelectorAll('[role="tab"]')];
    let scannerMounted = false;
    function selectTab(tab) {
      state.tab = tab;
      for (const button of tabs) {
        const selected = button.dataset.section === tab;
        button.classList.toggle('on', selected);
        button.setAttribute('aria-selected', String(selected));
        button.tabIndex = selected ? 0 : -1;
        el.querySelector('#' + button.getAttribute('aria-controls')).hidden = !selected;
      }
      if (tab === 'scanner' && !scannerMounted) {
        scannerMounted = true;
        mountScanner(get('scanner'));
      }
    }

    selectTab(state.tab);
    tabs.forEach((button, index) => {
      button.onclick = () => selectTab(button.dataset.section);
      button.onkeydown = event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 :
          (index + (event.key === 'ArrowLeft' ? -1 : 1) + tabs.length) % tabs.length;
        selectTab(tabs[next].dataset.section);
        tabs[next].focus();
      };
    });
    webForm.elements.q.value = state.discoveryQuery;
    webForm.elements.kind.value = state.discoveryType;
    webForm.elements.limit.value = state.resultLimit;
    webForm.elements.until.checked = state.untilVerified;
    function searchOptions() {
      const fields = webForm.elements;
      const options = {query: fields.q.value.trim(), type: fields.kind.value, host: state.discoveryHost,
        limit: Number(fields.limit.value), until: fields.until.checked};
      const previous = state.resume?.options;
      if (!options.host && previous && sameSearch(previous, {...options, host: previous.host})) options.host = previous.host;
      return options;
    }
    webForm.oninput = () => view.syncSearch();
    get('stop-search').onclick = () => state.search?.abort();
    view.syncSearch = () => {
      if (!active()) return;
      const busy = !!state.search;
      const fields = webForm.elements;
      const direct = directAddress(fields.q.value.trim());
      fields.kind.disabled = fields.q.disabled = busy;
      fields.until.disabled = busy || !!direct;
      fields.limit.disabled = busy || !!direct || fields.until.checked;
      const progress = get('progress');
      progress.hidden = !busy;
      progress.max = direct ? 1 : Number(fields.limit.value) || 1;
      if (!direct && fields.until.checked) progress.removeAttribute('value');
      else progress.value = state.checked || 0;
      const submit = webForm.querySelector('button[type="submit"]');
      submit.disabled = busy;
      submit.textContent = busy ? 'Checking…' : direct ? 'Check site' : state.resume && sameSearch(state.resume.options, searchOptions()) ? 'Resume search' : 'Search sites';
      get('stop-search').hidden = !busy;
      get('stop-search').textContent = direct ? 'Cancel' : 'Pause search';
      get('search-hint').hidden = busy && !fields.until.checked;
      get('search-hint').textContent = direct ? 'Checks this address directly without a web search.' :
        fields.until.checked ? 'Continues until a sample passes, results run out or you pause. Uses search credits.' :
        'Paste a site address to check it directly. Keyword searches use Serper credits.';
      webStatus.textContent = state.webStatus || '';
      get('discovery-status').textContent = state.storageMessage || '';
    };
    const categoryFilter = get('saved-category');
    if (categoryFilter) categoryFilter.onchange = () => render();
    const exportButton = get('export-saved');
    exportButton.onclick = () => {
      if (active() && state.imported.length) exportSavedSources(state.imported);
    };
    const importButton = get('import-saved'), importFile = get('import-file');
    importButton.onclick = () => importFile.click();
    importFile.onchange = async () => {
      const file = importFile.files?.[0];
      importFile.value = '';
      if (!file || !active()) return;
      importButton.disabled = true;
      const note = get('saved-status');
      try {
        if (file.size > 256 * 1024) throw new Error('Choose a CSV smaller than 256 KB.');
        const rows = csvSources(await file.text());
        if (!active() || !await confirmAccess(AbortSignal.timeout(8000)) || !active()) return;
        const ids = new Set(state.imported.map(sourceIdentity));
        const additions = [];
        let duplicates = 0, invalid = 0, full = 0;
        for (const source of rows) {
          if (!source) { invalid++; continue; }
          const id = sourceIdentity(source);
          if (ids.has(id) || integratedDomains.has(domainOf(source.origin))) { duplicates++; continue; }
          if (state.imported.length + additions.length >= 30) { full++; continue; }
          ids.add(id);
          additions.push(source);
        }
        if (additions.length && !storeSites(state, [...state.imported, ...additions])) {
          note.textContent = 'This browser could not save the imported sources.';
          return;
        }
        render();
        note.textContent = [`${additions.length} imported for review`, duplicates && `${duplicates} already saved or integrated`,
          invalid && `${invalid} invalid or for another catalog`, full && `${full} skipped because Saved is full`].filter(Boolean).join(' · ') + '.';
      } catch (error) {
        if (active()) note.textContent = error.message || 'Could not read the CSV.';
      } finally {
        importButton.disabled = false;
      }
    };

    function sourceActions(info, url, category) {
      const actions = document.createElement('div');
      const address = document.createElement('span');
      const button = document.createElement('button');
      actions.className = 'ggg-source-actions';
      address.className = 'ggg-source-url mut';
      address.textContent = url;
      info.append(address);
      const destination = discoveryDestination(category);
      if (destination) {
        const open = document.createElement('button');
        open.type = 'button';
        open.className = 'btn';
        open.textContent = 'Open in ' + destination;
        open.onclick = async () => {
          if (!active() || open.disabled) return;
          open.disabled = true;
          const status = get(state.tab === 'saved' ? 'saved-status' : 'discovery-status');
          try {
            if (!await confirmAccess(AbortSignal.timeout(8000)) || !active() ||
                !openDiscoveryLink(category, url)) {
              if (active()) status.textContent = 'Could not open this link with your current access.';
            }
          } catch {
            if (active()) status.textContent = 'Could not open the destination. Try again.';
          } finally {
            open.disabled = false;
          }
        };
        actions.append(open);
      }
      button.type = 'button';
      button.className = 'chip';
      button.textContent = 'Copy URL';
      button.onclick = async () => {
        try {
          await navigator.clipboard.writeText(url);
          button.textContent = 'Copied';
        } catch {
          const range = document.createRange();
          range.selectNodeContents(address);
          const selection = window.getSelection();
          selection?.removeAllRanges();
          selection?.addRange(range);
          button.textContent = 'URL selected';
        }
      };
      actions.append(button);
      return actions;
    }

    function renderCandidates() {
      const list = get('candidates'), unverified = get('other-candidates');
      const type = state.discoveryType;
      const installed = catalogExclusions(state, type, false);
      const ranked = state.candidates.filter(candidate => !installed.has(candidate.url, candidate.publisher))
        .sort((a, b) => discoveryRank(b, type) - discoveryRank(a, type));
      list.replaceChildren();
      unverified.replaceChildren();
      for (const candidate of ranked) {
        const row = document.createElement('li');
        const info = document.createElement('div');
        const title = document.createElement('b');
        const label = candidate.title || candidate.url.hostname;
        row.className = 'card ggg-source-row';
        info.className = 'ggg-source-info';
        const description = candidate.result?.message || 'Compatibility hasn’t been checked yet.';
        if (!discoveryRank(candidate, type)) {
          const check = document.createElement('button');
          check.type = 'button';
          check.className = 'ggg-result-title';
          check.textContent = label;
          check.title = description;
          check.setAttribute('aria-label', 'Check compatibility for ' + label);
          check.disabled = !!candidate.checking;
          check.onclick = () => void checkCandidate(candidate);
          info.append(check);
        } else {
          title.textContent = label;
          title.title = description;
          info.append(title);
        }
        const note = document.createElement('p');
        note.className = 'mut ggg-message';
        note.textContent = description;
        info.append(note);
        row.append(info, sourceActions(info, candidate.result?.sample || candidate.url.href, type));
        (discoveryRank(candidate, type) ? list : unverified).append(row);
      }
      const count = unverified.childElementCount;
      get('other-sites').hidden = !count;
      get('other-sites-label').textContent = `Unverified or unsupported sites (${count})`;
    }

    async function checkCandidate(candidate) {
      if (!active() || candidate.checking) return;
      const request = new AbortController();
      view.candidateChecks ??= new Set();
      view.candidateChecks.add(request);
      candidate.checking = true;
      renderCandidates();
      try {
        if (!await confirmAccess(request.signal) || request.signal.aborted || !active()) return;
        const signal = AbortSignal.any([request.signal, AbortSignal.timeout(14000)]);
        const result = await inspectCandidate(candidate, state.discoveryType, signal);
        if (active() && !request.signal.aborted && state.candidates.includes(candidate)) {
          candidate.result = result;
          const added = saveVerified(state, [candidate], state.discoveryType);
          if (added) state.storageMessage = 'Saved under ' + categoryLabel(state.discoveryType) + '.';
          else if (!state.storageMessage) state.storageMessage = result.message;
        }
      } catch {
        if (!request.signal.aborted && active()) candidate.result = {status: 'partial', message: 'The browser could not verify this source.'};
      } finally {
        view.candidateChecks.delete(request);
        candidate.checking = false;
        if (active()) render();
      }
    }

    async function verifySaved(source, signal, manual = false) {
      const candidate = {url: new URL(source.url), title: source.title};
      let result = await inspectCandidate(candidate, source.category, signal, manual);
      // A dead result page does not mean that the site itself has gone.
      if (result.gone && candidate.url.href !== source.origin + '/') {
        result = await inspectCandidate({url: new URL(source.origin)}, source.category, signal, manual);
      }
      return result;
    }

    async function auditSaved() {
      const originals = state.imported.slice().sort((a,b)=>Number(a.status==='verified')-Number(b.status==='verified'));
      if (!originals.length) return;
      const request = view.audit = new AbortController();
      const deadline = AbortSignal.any([request.signal, AbortSignal.timeout(anime ? 60000 : 17000)]);
      if (!await confirmAccess(deadline) || !active()) return;
      const results = new Map();
      let next = 0;
      const worker = async () => {
        while (!deadline.aborted && next < originals.length) {
          const source = originals[next++];
          try {
            const signal = AbortSignal.any([deadline, AbortSignal.timeout(source.category==='youtube' ? 12000 : 3200)]);
            results.set(source, await verifySaved(source, signal));
          } catch { /* Keep sources when the check is inconclusive. */ }
        }
      };
      await Promise.all(Array.from({length: Math.min(4, originals.length)}, worker));
      if (active() && !request.signal.aborted) applySavedChecks(results);
    }

    function applySavedChecks(results) {
      let removed = 0, changed = false;
      const sites = state.imported.flatMap(source => {
        const result = results.get(source);
        if (!result) return [source];
        if (result.gone) {
          removed++;
          changed = true;
          return [];
        }
        const updated = sourceRecord({...source, url: result.sample || source.url, status: result.status});
        if (!updated || (source.status === updated.status && source.url === updated.url)) return [source];
        changed = true;
        return [updated];
      });
      if (changed && storeSites(state, sites)) {
        if (removed) get('saved-status').textContent = `Removed ${removed} unavailable ${removed === 1 ? 'site' : 'sites'}.`;
        render();
      }
    }

    function render() {
      if (!active()) return;
      view.syncSearch();
      renderCandidates();
      const sources = get('sources');
      sources.replaceChildren();
      exportButton.disabled = !state.imported.length;
      const category = categoryFilter?.value || 'all';
      const shown = state.imported.filter(source => category === 'all' || source.category === category);
      get('saved-count').textContent = category === 'all'
        ? `${shown.length} ${shown.length === 1 ? 'source' : 'sources'}` : `${shown.length} of ${state.imported.length} sources`;
      get('saved-empty').textContent = state.imported.length
        ? 'No saved sources in this category.' : 'Search Discover sites to save sources with verified media samples.';
      const statusLabels = {verified: 'Sample verified', unsupported: 'Unsupported', partial: 'Unverified', issue: 'Access issue', unchecked: 'Unchecked'};
      get('saved-empty').hidden = !!shown.length;
      for (const source of shown) {
        const {origin, title: label, category, status} = source;
        const row = document.createElement('li'), title = document.createElement('b'), info = document.createElement('div');
        const details = document.createElement('p');
        const remove = document.createElement('button');
        const more = document.createElement('details');
        const summary = document.createElement('summary');
        const options = document.createElement('div');
        const host = new URL(origin).hostname;
        row.className = 'card ggg-source-row';
        info.className = 'ggg-source-info';
        title.textContent = label || host;
        details.className = 'mut ggg-message';
        const kind = youtubeVideoId(publicURL(source.url)) ? 'YouTube video' : categoryLabel(category);
        details.textContent = [label && label !== host ? host : '', kind, statusLabels[status]].filter(Boolean).join(' · ');
        info.append(title, details);
        const actions = sourceActions(info, source.url, category);
        more.className = 'xio ggg-saved-more';
        summary.className = 'chip';
        summary.textContent = 'More';
        summary.setAttribute('aria-label', 'More actions for ' + (label || host));
        options.className = 'pf-menu';
        more.append(summary, options);
        const select = document.createElement('select');
        select.setAttribute('aria-label', 'Category for ' + (label || host));
        select.innerHTML = '<option value="">Uncategorized</option>' + savedCategoryOptions;
        select.value = category;
        select.onchange = () => {
          if (active() && storeSites(state, state.imported.map(entry => entry === source ? {...entry, category: select.value} : entry))) render();
        };
        remove.type = 'button'; remove.className = 'chip'; remove.textContent = 'Remove';
        remove.onclick = () => {
          if (!active()) return;
          const index = [...sources.children].indexOf(row);
          if (!storeSites(state, state.imported.filter(site => site !== source))) return;
          render();
          get('saved-status').textContent = `${host} removed.`;
          const next = sources.children[Math.min(index, sources.children.length - 1)];
          (next?.querySelector('button') || get('saved-tab')).focus();
        };
        const check = document.createElement('button');
        check.type = 'button'; check.className = 'chip'; check.textContent = 'Check site';
        check.onclick = async () => {
          if (!active()) return;
          check.disabled = true;
          const signal = AbortSignal.timeout(14000);
          try {
            if (!await confirmAccess(signal) || !active()) return;
            const result = await verifySaved(source, signal, true);
            if (active() && state.imported.includes(source)) {
              get('saved-status').textContent = result.message;
              applySavedChecks(new Map([[source, result]]));
            }
          } catch {
            if (active()) get('saved-status').textContent = 'Could not confirm access to this site.';
          } finally { check.disabled = false; }
        };
        if (!anime && category !== 'youtube') options.append(select);
        options.append(check);
        const videoId = anime && youtubeVideoId(publicURL(source.url));
        const mangaLink = !anime && category === 'ggg-manga' && canAddManga();
        if ((videoId && canAddAnime()) || mangaLink) {
          const add = document.createElement('button');
          add.type = 'button';
          add.className = 'chip';
          add.textContent = videoId ? 'Add to Anime Watch' : 'Add to Other manga';
          add.onclick = async () => {
            if (!active() || add.disabled) return;
            add.disabled = true;
            const note = get('saved-status');
            try {
              const signal = AbortSignal.timeout(14000);
              if (!await confirmAccess(signal) || !active() || !state.imported.includes(source)) return;
              if (videoId) {
                const result = await inspectAnimeEmbed(videoId, signal);
                if (!active() || !state.imported.includes(source) || !canAddAnime()) return;
                note.textContent = result.status === 'verified' ? addAnime({id: videoId, ...result}) : result.message;
              } else if (canAddManga()) {
                const result = addManga(source.url, source.title);
                note.textContent = result.ok ? 'Added to Manga → Browse → Sources.' : result.message;
              }
            } catch {
              if (active()) note.textContent = 'Could not add this link. Try again.';
            } finally {
              add.disabled = false;
            }
          };
          options.append(add);
        }
        options.append(remove);
        actions.append(more);
        row.append(info, actions);
        sources.append(row);
      }
    }

    webForm.onsubmit = event => {
      event.preventDefault();
      if (!active() || state.search) return;
      const options = searchOptions();
      const {query, type, host, limit, until} = options;
      if (!Object.hasOwn(discoveryTypes, type) || (!directAddress(query) && !until && (!Number.isInteger(limit) || limit < 1 || limit > 1000))) return;
      state.discoveryHost = '';
      get('other-sites').open = false;
      state.discoveryQuery = query;
      if (Number.isInteger(limit) && limit > 0 && limit <= 1000) state.resultLimit = limit;
      state.untilVerified = until;
      const key = readSearchKey(state.uid);
      view.candidateChecks?.forEach(request => request.abort());
      const direct = directAddress(query);
      if (!direct && /^[a-z][a-z0-9+.-]*:\/\//i.test(query)) {
        state.webStatus = 'Enter a public HTTPS address without credentials.';
        view.syncSearch();
        return;
      }
      if (direct && catalogExclusions(state, type, false).has(direct)) {
        state.webStatus = 'This source is already in your catalog.';
        view.syncSearch();
        return;
      }
      if (direct && ((type === 'youtube') !== youtubeHost(direct) || (anime && outsideAnimeScope(direct, '')))) {
        state.webStatus = 'This address does not match the selected category.';
        view.syncSearch();
        return;
      }
      if (!key && !direct) {
        state.webStatus = 'To search the web, set up Serper in Settings → Connections.';
        render();
        return;
      }
      state.discoveryType = type;
      void runSearch(state, {key, ...options, ...(direct ? {limit: 1, until: false} : {})});
    };

    view.render = render;
    storeSites(state, state.imported);
    render();
    void auditSaved();
  }

  async function mountConnection(slot, cardSlot, renderCard) {
    const uid = currentUser()?.uid;
    const current = () => slot.isConnected && currentUser()?.uid === uid;
    if (!uid || (!anime && !await verifyRole(uid, AbortSignal.timeout(8000))) || !current()) return false;
    const updateCard = () => { cardSlot.innerHTML = renderCard(!!readSearchKey(uid)); };
    updateCard();
    cardSlot.hidden = false;
    slot.hidden = false;
    slot.innerHTML = `<details>
      <summary>Web search settings</summary>
      <form class="ggg-connection-form">
        <label for="ggg-search-key">Serper API key</label>
        <div class="ggg-input-row">
          <input id="ggg-search-key" type="password" name="key" autocomplete="off" maxlength="256" placeholder="Paste your Serper API key" required>
          <button type="submit" class="btn alt">Save connection</button>
        </div>
        <button type="button" class="chip" id="ggg-remove-search-key" hidden>Remove search key</button>
        <p class="mut ggg-message" role="status"></p>
      </form>
      </details>`;
    const form = slot.querySelector('form'), remove = slot.querySelector('#ggg-remove-search-key');
    const note = slot.querySelector('[role="status"]');
    const field = form.elements.key;
    remove.hidden = !readSearchKey(uid);
    note.textContent = remove.hidden ? 'The key stays in this browser and is used for catalog searches.' : 'Web search key saved on this browser.';
    form.onsubmit = async event => {
      event.preventDefault();
      const key = field.value.trim();
      if (!searchKeyValid(key)) { note.textContent = 'Enter a valid Serper API key.'; return; }
      if ((!anime && !await verifyRole(uid, AbortSignal.timeout(8000))) || !current()) return;
      try { localStorage.setItem(searchKey(uid), key); }
      catch { note.textContent = 'This browser could not save the connection.'; return; }
      field.value = '';
      remove.hidden = false;
      note.textContent = 'Web search key saved on this browser.';
      updateCard();
    };
    remove.onclick = () => {
      if (!current()) return;
      try { localStorage.removeItem(searchKey(uid)); }
      catch { note.textContent = 'This browser could not remove the search key.'; return; }
      remove.hidden = true;
      note.textContent = 'Search key removed.';
      field.focus();
      updateCard();
    };
    return true;
  }

  return {allowed, watch, mount, mountConnection, closePanel, stop, searching: () => !!workspace?.search};
};
