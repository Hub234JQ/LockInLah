/* Restricted media search and browser compatibility checks. */
window.createMediaAnalytics = ({
  session, isOpen, AW_EPORNER, AW_HENTAICITY_HOME, MG_OTHER_KISU,
  awBrowserResponse, awSiteUrl, awReadBrowserPage, awHostedConfig, awHostedRequest,
  awParsePage, awHentaiCityItems, mgOtherModule, awReadLimited, awOfficialEmbed, awWebUrl, readVideoMetadata,
  awDownloadFormHTML, awBindDownloadForm, awReadHentaiCityPlayer
}) => {
  let access, panel, workspace;
  const providers = [
    {type: 'video', id: 'p1', search: searchVideos},
    {type: 'video', id: 'ggg-video', search: searchCatalog, external: catalogURL},
    {type: 'manga', id: 'ggg-manga', search: searchManga}
  ];
  const currentUser = () => {
    const {user} = session();
    return user && !user.isAnonymous ? user : null;
  };
  const allowed = () => !!access && access.uid === currentUser()?.uid &&
    access.roles.some(Boolean);

  async function confirmAccess(signal) {
    if (!allowed()) return false;
    const current = access;
    const {fs, db} = session();
    const checks = Promise.allSettled(['admins', 'mediaViewers'].map(collection =>
      fs.getDocFromServer(fs.doc(db, collection, current.uid))));
    const deadline = AbortSignal.any([signal, AbortSignal.timeout(8000)]);
    let abort;
    const results = await Promise.race([checks, new Promise(resolve => {
      abort = () => resolve([]);
      if (deadline.aborted) abort();
      else deadline.addEventListener('abort', abort, {once: true});
    })]);
    deadline.removeEventListener('abort', abort);
    return current === access && allowed() &&
      results.some(check => check.status === 'fulfilled' && check.value.exists());
  }

  function closePanel() {
    if (!panel) return;
    panel.search?.abort();
    panel.scan?.controller.abort();
    panel.discovery?.abort();
    panel.webSearch?.abort();
    panel.candidateChecks?.forEach(request => request.abort());
    panel.export?.abort();
    panel = null;
  }

  function stop() {
    const previous = access;
    access = null;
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
    const state = access = {uid: user.uid, roles: [false, false], listeners: []};
    const setRole = (index, enabled) => {
      if (state !== access || currentUser()?.uid !== state.uid) return;
      const previous = allowed();
      state.roles[index] = enabled;
      if (previous === allowed()) return;
      if (!allowed()) { closePanel(); workspace = null; }
      if (isOpen()) update();
    };
    ['admins', 'mediaViewers'].forEach((collection, index) => {
      const ref = fs.doc(db, collection, user.uid);
      state.listeners.push(fs.onSnapshot(ref, {includeMetadataChanges: true}, snapshot => {
        if (!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites) setRole(index, snapshot.exists());
      }, () => setRole(index, false)));
    });
  }

  async function searchVideos(query, signal) {
    const url = new URL('api/v2/video/search/', AW_EPORNER);
    url.search = new URLSearchParams({query, per_page: '20', order: 'relevance', format: 'json'});
    const response = await awBrowserResponse(url.href, signal);
    const {videos} = await response.json();
    if (!Array.isArray(videos)) throw new Error('Invalid catalog.');
    return videos.flatMap(video => (
      typeof video?.id === 'string' && /^[a-z0-9]{5,32}$/i.test(video.id) &&
      typeof video.title === 'string' && video.title.trim()
        ? [{title: video.title.trim().slice(0, 160), url: new URL('video-' + video.id + '/', AW_EPORNER).href}] : []
    ));
  }

  function catalogURL(query) {
    const url = new URL('customsearch.php', AW_HENTAICITY_HOME);
    url.search = new URLSearchParams({view: 'search', search_type: 'video', search: query, main_cat: '0'});
    return url;
  }

  async function searchCatalog(query, signal) {
    const url = catalogURL(query);
    let page;
    try {
      const direct = AbortSignal.any([signal, AbortSignal.timeout(5000)]);
      const response = await awBrowserResponse(url.href, direct);
      if (!awSiteUrl(response.url || url.href, url.href)) throw new Error('Invalid catalog.');
      page = await awReadBrowserPage(response);
    } catch (error) {
      signal.throwIfAborted();
      const config = awHostedConfig();
      if (!config?.endpoint || !config.token) throw error;
      const result = await awHostedRequest(config, '/site-page', {url: url.href}, signal);
      if (typeof result?.html !== 'string' || !awSiteUrl(result.url, url.href)) throw error;
      page = awParsePage(result.html);
    }
    return awHentaiCityItems(page).slice(0, 20).map(item => ({title: item.title, url: item.detail || item.url}));
  }

  async function searchManga(query, signal) {
    const url = new URL('/search', MG_OTHER_KISU);
    url.searchParams.set('s', query);
    const [parse, response] = await Promise.all([
      mgOtherModule(),
      fetch(url, {credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', signal})
    ]);
    if (!response.ok) throw new Error('Catalog unavailable.');
    const bytes = await awReadLimited(response, 2 * 1024 * 1024, 'The gallery search page is too large.');
    return parse.privateGalleryCatalog(await new Blob(bytes).text(), MG_OTHER_KISU).slice(0, 20)
      .map(item => ({title: item.title, url: new URL('/g/' + item.slug + '/', MG_OTHER_KISU).href}));
  }

  function playableEmbed(url) {
    const official = awOfficialEmbed(url);
    if (official) return official;
    if (url.origin === new URL(AW_EPORNER).origin) {
      const id = /^\/video-([a-z0-9]{5,32})(?:\/|$)/i.exec(url.pathname)?.[1];
      if (id) return awOfficialEmbed(new URL('embed/' + id + '/', AW_EPORNER));
    }
    if (url.origin === new URL(AW_HENTAICITY_HOME).origin) {
      const id = /^\/video\/[^/]+-([a-z0-9]{5,64})\.html$/i.exec(url.pathname)?.[1] ||
        /^\/click\/video\/([a-z0-9]{5,64})\//i.exec(url.pathname)?.[1];
      if (id) return awOfficialEmbed(new URL('embed/' + id, AW_HENTAICITY_HOME));
    }
    return null;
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

  const discoveryTypes = {
    animated: 'adult anime animation video streaming catalog',
    live: 'adult live action video streaming catalog',
    manga: 'adult manga doujinshi reading catalog'
  };
  const searchKey = uid => 'lil-media-web-search:' + uid;
  const searchKeyValid = key => /^[A-Za-z0-9_-]{16,256}$/.test(key);
  const unprefixedHost = host => host.replace(/^www\./, '');
  function readSearchKey(uid) {
    try {
      const key = localStorage.getItem(searchKey(uid)) || '';
      return searchKeyValid(key) ? key : '';
    } catch { return ''; }
  }

  async function searchWeb(query, type, host, key, signal) {
    const scoped = [host ? 'site:' + host : '', query, discoveryTypes[type]].filter(Boolean).join(' ');
    const response = await fetch('https://google.serper.dev/search', {
      method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
      cache: 'no-store', signal, headers: {'Content-Type': 'application/json', 'X-API-KEY': key},
      body: JSON.stringify({q: scoped, num: 10})
    });
    if (response.status === 401 || response.status === 403) throw new Error('The search service rejected the connection key.');
    if (response.status === 429) throw new Error('The search connection has reached its request limit. Try again later.');
    if (!response.ok) throw new Error('The search service did not respond. Try again shortly.');
    const {organic} = await response.json();
    const matches = new Map();
    for (const item of Array.isArray(organic) ? organic : []) {
      const url = typeof item?.link === 'string' ? publicURL(item.link) : null;
      if (!url || matches.has(url.origin) || (host && unprefixedHost(url.hostname) !== unprefixedHost(host))) continue;
      url.hash = '';
      matches.set(url.origin, {
        origin: url.origin, url, title: typeof item.title === 'string' ? item.title.trim().slice(0, 150) : '',
        snippet: typeof item.snippet === 'string' ? item.snippet.trim().slice(0, 180) : ''
      });
      if (matches.size === 10) break;
    }
    return [...matches.values()];
  }

  const sourcesKey = uid => 'lil-media-discovered-sites:' + uid;
  function readSites(uid) {
    try {
      const saved = JSON.parse(localStorage.getItem(sourcesKey(uid)) || '[]');
      return Array.isArray(saved) ? [...new Set(saved.map(siteOrigin).filter(Boolean))].slice(0, 30) : [];
    } catch { return []; }
  }

  function siteRow(origin) {
    return {title: new URL(origin).hostname, source: 'discovered', type: 'site', url: origin + '/'};
  }

  function inspectPage(page, url, hosted = false) {
    for (const element of page?.querySelectorAll('video[src],video source[src],meta[property="og:video:secure_url"]') || []) {
      const value = element.getAttribute('src') || element.getAttribute('content');
      if (!value) continue;
      let media;
      try { media = publicURL(new URL(value, url).href); } catch { continue; }
      if (media?.origin === url.origin && /\.(?:mp4|webm|m3u8)$/i.test(media.pathname))
        return {status: 'ready', sample: media.href, message: 'Page readable. A direct video link is available to test.'};
    }
    return {status: 'ready', message: hosted
      ? 'The hosted connection can read the page. In-app catalog and playback are unverified.'
      : 'The browser can read the page. In-app catalog and playback are unverified.'};
  }

  async function inspectCandidate(candidate, signal) {
    const config = awHostedConfig();
    const browserSignal = AbortSignal.any([signal, AbortSignal.timeout(config ? 4000 : 7500)]);
    try { return await checkLink(candidate.url, browserSignal, true); }
    catch {
      signal.throwIfAborted();
      if (config?.endpoint && config.token) {
        try {
          const result = await awHostedRequest(config, '/site-page', {url: candidate.url.href}, signal);
          const url = typeof result?.url === 'string' ? publicURL(result.url) : null;
          if (url && awSiteUrl(url.href, candidate.url.href) && typeof result.html === 'string' &&
              result.html.length <= 2 * 1024 * 1024)
            return inspectPage(awParsePage(result.html), url, true);
        } catch {}
      }
      return {status: 'partial', message: 'Browser access could not be verified. The site may block cross-origin access or require an integration.'};
    }
  }

  async function checkLink(url, signal, asSite = false) {
    const embed = !asSite && playableEmbed(url);
    if (embed) return {status: 'partial', message: 'LockInLah recognizes this provider’s player. Open the preview to test playback.', embed: embed.src};
    if (!asSite && /\.(?:mp4|webm|m4v|ogv)$/i.test(url.pathname)) {
      const metadata = await readVideoMetadata(url.href, signal);
      if (!metadata) return {status: 'issue', message: 'The file did not report a video track.'};
      return {status: 'ready', message: `Video metadata loaded · ${metadata.width} × ${metadata.height}.`, videoPreview: url.href, exportable: /\.mp4$/i.test(url.pathname)};
    }
    const response = await fetch(url, {credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', signal});
    if (!response.ok) {
      await response.body?.cancel();
      return {status: 'issue', message: 'The site returned HTTP ' + response.status + '.'};
    }
    if (/\.m3u8$/i.test(url.pathname)) {
      const bytes = await awReadLimited(response, 1024 * 1024, 'The playlist is too large.');
      return (await new Blob(bytes).text()).trimStart().startsWith('#EXTM3U')
        ? {status: 'partial', message: 'HLS playlist readable. Playback is unverified.'}
        : {status: 'issue', message: 'The link did not return an HLS playlist.'};
    }
    if (asSite) {
      if (!/^text\/html\b/i.test(response.headers.get('content-type') || '')) {
        await response.body?.cancel();
        return {status: 'issue', message: 'This address did not return a website.'};
      }
      const page = await awReadBrowserPage(response).catch(() => null);
      signal.throwIfAborted();
      return inspectPage(page, url);
    }
    await response.body?.cancel();
    return {status: 'ready', message: 'The browser can read this page.'};
  }

  const statuses = {
    ready: ['✓ Ready', 'ready'], partial: ['⚠︎ Partial', 'partial'],
    issue: ['× Issue', 'issue'], unchecked: ['Unchecked', 'unchecked']
  };
  const typeLabels = {video: 'Video', manga: 'Manga', site: 'Site'};
  const sourceLabels = {p1: 'p1', 'ggg-video': 'ggg1 · Video', 'ggg-manga': 'ggg1 · Manga', discovered: 'Added sites'};
  const reportsKey = uid => 'lil-media-scan-summaries:' + uid;
  function readReports(uid) {
    try {
      const saved = JSON.parse(localStorage.getItem(reportsKey(uid)) || '[]');
      return Array.isArray(saved) ? saved.filter(row => row && ['at', 'ready', 'partial', 'issue'].every(key =>
        Number.isSafeInteger(row[key]) && row[key] >= 0)).slice(0, 20) : [];
    } catch { return []; }
  }

  function scannerState(uid) {
    const sites = [
      {title: 'p1', source: 'p1', type: 'site', url: AW_EPORNER},
      {title: 'ggg1 video catalog', source: 'ggg-video', type: 'site', url: AW_HENTAICITY_HOME},
      {title: 'ggg1 manga catalog', source: 'ggg-manga', type: 'site', url: MG_OTHER_KISU}
    ];
    const imported = readSites(uid);
    sites.push(...imported.map(siteRow));
    return {
      uid, imported, candidates: [], discoveryType: 'animated', discoveryQuery: '', discoveryHost: '', mode: 'live', type: 'all', source: 'all', status: 'all',
      limit: 25, filter: '', query: '', rows: new Map(sites.map(row => [row.url, row])),
      reports: readReports(uid), external: []
    };
  }

  function tally(rows) {
    const counts = {ready: 0, partial: 0, issue: 0};
    for (const row of rows) if (row.result) counts[row.result.status]++;
    return counts;
  }

  function openPreview(target, embed) {
    if (target.querySelector('iframe')) {
      target.replaceChildren();
      return;
    }
    const frame = document.createElement('iframe');
    frame.title = 'Provider preview';
    frame.referrerPolicy = 'no-referrer';
    frame.sandbox.add('allow-scripts', 'allow-same-origin', 'allow-presentation');
    frame.allowFullscreen = true;
    frame.src = embed;
    target.append(frame);
  }

  function mount(el) {
    closePanel();
    if (!allowed()) return;
    const view = panel = {el};
    const state = workspace ??= scannerState(access.uid);
    const active = () => panel === view && el.isConnected && allowed();
    el.innerHTML = `
      <div class="ggg-analytics">
        <div class="ggg-toolbar">
          <div class="project-strip" role="tablist" aria-label="GGG scanner views">
            <button type="button" class="chip" role="tab" data-ggg-mode="live" aria-controls="ggg-live">Live <span class="project-count" id="ggg-live-count"></span></button>
            <button type="button" class="chip" role="tab" data-ggg-mode="saved" aria-controls="ggg-saved">Saved Scans <span class="project-count" id="ggg-saved-count"></span></button>
            <button type="button" class="chip" role="tab" data-ggg-mode="discover" aria-controls="ggg-discover">Discover sites</button>
          </div>
          <div class="ggg-actions">
            <button class="btn" id="ggg-scan" type="button"></button>
            <details class="xio"><summary class="chip" aria-label="Scan options" title="Scan options">⋯</summary><div class="pf-menu">
              <button type="button" id="ggg-rescan">Re-scan filtered items</button>
            </div></details>
          </div>
        </div>
        <div id="ggg-live" role="tabpanel">
          <div class="ggg-stats" id="ggg-stats" aria-label="Scan totals"></div>
          <section class="card ggg-filters" aria-label="Scan filters">
            <div class="ggg-filter-row"><span>Type</span><div class="chips" role="group" aria-label="Type">
              <button class="chip" type="button" data-ggg-type="all">All</button>
              <button class="chip" type="button" data-ggg-type="video">Videos</button>
              <button class="chip" type="button" data-ggg-type="manga">Manga</button>
              <button class="chip" type="button" data-ggg-type="site">Sites</button>
            </div></div>
            <div class="ggg-filter-row"><span>Source</span><div class="chips" role="group" aria-label="Source">
              <button class="chip" type="button" data-ggg-source="all">All</button>
              ${Object.entries(sourceLabels).map(([id, label]) => `<button class="chip" type="button" data-ggg-source="${id}">${label}</button>`).join('')}
            </div></div>
            <div class="ggg-scan-fields">
              <form id="ggg-search"><label for="ggg-query">Find titles</label><div class="ggg-input-row">
                <input id="ggg-query" type="search" name="query" maxlength="100" placeholder="Search by title…" required>
                <button class="btn alt" type="submit">Search</button>
              </div></form>
              <div><label for="ggg-limit">Items to scan <span class="mut" id="ggg-count-hint"></span></label>
                <input id="ggg-limit" type="number" min="1" max="100" inputmode="numeric">
              </div>
            </div>
            <div class="ggg-filter-row ggg-status-row"><span>Status</span><div class="chips" role="group" aria-label="Status">
              <button class="chip" type="button" data-ggg-status="all">All</button>
              <button class="chip" type="button" data-ggg-status="ready">✓ Ready</button>
              <button class="chip" type="button" data-ggg-status="partial">⚠︎ Partial</button>
              <button class="chip" type="button" data-ggg-status="issue">× Issues</button>
              <button class="chip" type="button" data-ggg-status="unchecked">Unchecked</button>
            </div><input type="search" id="ggg-filter" aria-label="Filter list" placeholder="Filter list…"></div>
            <details class="ggg-custom"><summary>Test a custom site or video link</summary>
              <form id="ggg-check" class="ggg-input-row">
                <input type="url" name="link" aria-label="Site or video link" maxlength="2048" placeholder="Paste an HTTPS link…" required>
                <button class="btn alt" type="submit">Check</button>
              </form>
              <p class="mut ggg-message" id="ggg-check-status" role="status"></p>
            </details>
          </section>
          <p class="mut ggg-message" id="ggg-search-status" role="status"></p>
          <div id="ggg-external"></div>
          <ul id="ggg-results" aria-label="Scan results"></ul>
        </div>
        <div id="ggg-saved" role="tabpanel" hidden></div>
        <div id="ggg-discover" role="tabpanel" hidden>
          <section class="card ggg-filters">
            <form id="ggg-web-search">
              <label for="ggg-web-query">Find new sites</label>
              <div class="ggg-web-fields">
                <select name="kind" aria-label="Kind of site">
                  <option value="animated">Animated videos</option>
                  <option value="live">Live-action videos</option>
                  <option value="manga">Manga</option>
                </select>
                <input id="ggg-web-query" type="search" name="q" maxlength="150" placeholder="Keywords or a domain…">
                <button type="submit" class="btn">Search sites</button>
              </div>
              <p class="mut ggg-message" id="ggg-web-status" role="status"></p>
            </form>
            <details id="ggg-search-connection">
              <summary>Web search connection</summary>
              <form id="ggg-connect-search">
                <label for="ggg-search-key">Serper API key</label>
                <div class="ggg-input-row">
                  <input id="ggg-search-key" type="password" name="key" autocomplete="off" maxlength="256" placeholder="Paste your Serper API key">
                  <button type="submit" class="btn alt">Save connection</button>
                </div>
                <button id="ggg-remove-search-key" type="button" class="chip" hidden>Remove search key</button>
                <p class="mut ggg-message" id="ggg-key-status" role="status">The key stays in this browser. New web searches use your Serper account.</p>
              </form>
            </details>
            <form id="ggg-import">
              <label for="ggg-site-links">Check found sites</label>
              <textarea id="ggg-site-links" name="links" maxlength="4096" rows="3" placeholder="Paste up to 8 HTTPS links, one per line" required></textarea>
              <button type="submit" class="btn alt">Check sites</button>
            </form>
            <p class="mut ggg-message" id="ggg-discovery-status" role="status"></p>
          </section>
          <ul class="ggg-candidates" id="ggg-candidates" aria-label="Candidate sites"></ul>
        </div>
        <dialog class="tt-link-review ggg-export" id="ggg-export" aria-labelledby="ggg-export-title">
          <header><h3 id="ggg-export-title">Export video</h3></header>
          <div id="ggg-export-controls"></div>
          <footer><button type="button" class="chip" id="ggg-export-close">Close</button></footer>
        </dialog>
      </div>`;
    const get = id => el.querySelector('#ggg-' + id);
    const searchForm = get('search'), queryInput = get('query'), limitInput = get('limit');
    const checkForm = get('check'), checkStatus = get('check-status');
    const scanButton = get('scan'), rescanButton = get('rescan');
    const searchStatus = get('search-status');
    const results = get('results');
    queryInput.value = state.query;
    limitInput.value = state.limit;
    get('filter').value = state.filter;

    const webForm = get('web-search'), webStatus = get('web-status');
    webForm.elements.q.value = state.discoveryQuery;
    webForm.elements.kind.value = state.discoveryType;
    const searchConnection = get('search-connection');
    const removeKey = get('remove-search-key');
    if (readSearchKey(state.uid)) {
      get('key-status').textContent = 'Web search key saved on this browser.';
      removeKey.hidden = false;
    }
    removeKey.onclick = () => {
      if (!active()) return;
      try { localStorage.removeItem(searchKey(state.uid)); }
      catch { get('key-status').textContent = 'This browser could not remove the search key.'; return; }
      removeKey.hidden = true;
      get('key-status').textContent = 'Search key removed.';
      get('search-key').focus();
    };

    function filtered() {
      const term = state.filter.trim().toLowerCase();
      return [...state.rows.values()].filter(row =>
        (state.type === 'all' || row.type === state.type) &&
        (state.source === 'all' || row.source === state.source) &&
        (state.status === 'all' || (row.result?.status || 'unchecked') === state.status) &&
        (!term || row.title.toLowerCase().includes(term)));
    }

    function renderSaved() {
      const saved = get('saved');
      saved.replaceChildren();
      if (!state.reports.length) {
        const empty = document.createElement('p');
        empty.className = 'mut';
        empty.textContent = 'No saved scans yet.';
        saved.append(empty);
        return;
      }
      for (const report of state.reports) {
        const card = document.createElement('article');
        card.className = 'card ggg-report';
        const date = document.createElement('b'), summary = document.createElement('p');
        date.textContent = new Date(report.at).toLocaleString();
        summary.className = 'mut';
        summary.textContent = `${report.ready} ready · ${report.partial} partial · ${report.issue} ${report.issue === 1 ? 'issue' : 'issues'}`;
        card.append(date, summary);
        saved.append(card);
      }
      const clear = document.createElement('button');
      clear.type = 'button'; clear.className = 'chip'; clear.textContent = 'Clear saved scans';
      clear.onclick = () => {
        if (!active() || !confirm('Clear saved scan summaries?')) return;
        state.reports = [];
        storeReports();
        render();
      };
      saved.append(clear);
    }

    function storeReports() {
      try { localStorage.setItem(reportsKey(state.uid), JSON.stringify(state.reports)); } catch {}
    }

    function renderCandidates() {
      const list = get('candidates');
      list.replaceChildren();
      for (const candidate of state.candidates) {
        const row = document.createElement('li'), info = document.createElement('div');
        const title = document.createElement('b'), note = document.createElement('p');
        row.className = 'card';
        title.textContent = new URL(candidate.origin).hostname;
        note.className = 'mut';
        note.textContent = candidate.result?.message || (candidate.checking ? 'Checking website…' : 'Check compatibility before adding this site.');
        if (candidate.title) title.textContent = candidate.title;
        info.append(title);
        if (candidate.title) {
          const website = document.createElement('p');
          website.className = 'mut'; website.textContent = new URL(candidate.origin).hostname;
          info.append(website);
        }
        if (candidate.snippet) {
          const snippet = document.createElement('p');
          snippet.className = 'mut'; snippet.textContent = candidate.snippet;
          info.append(snippet);
        }
        info.append(note);
        row.append(info);
        const listed = state.rows.get(candidate.origin + '/');
        const added = state.imported.includes(candidate.origin);
        if (!candidate.result || candidate.result.status === 'partial') {
          const check = document.createElement('button');
          check.type = 'button'; check.className = 'chip';
          check.textContent = candidate.checking ? 'Checking…' : 'Check compatibility';
          check.disabled = candidate.checking;
          check.onclick = () => void checkCandidate(candidate);
          row.append(check);
        }
        if (candidate.result?.status === 'ready' || listed) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'chip';
          button.textContent = added ? 'Added' : listed ? 'Already listed' : 'Add source';
          button.disabled = !!listed;
          button.onclick = async () => {
            if (!active() || !await confirmAccess(AbortSignal.timeout(8000)) || !active()) return;
            if (state.imported.includes(candidate.origin)) return;
            if (state.imported.length >= 30) {
              get('discovery-status').textContent = 'Remove an added source before adding another.';
              return;
            }
            const saved = [...state.imported, candidate.origin];
            if (!storeSites(saved)) return;
            const source = siteRow(candidate.origin);
            state.rows.set(source.url, {...source, result: candidate.result});
            render();
          };
          row.append(button);
        }
        if (candidate.result?.sample) {
          const check = document.createElement('button');
          check.type = 'button'; check.className = 'chip'; check.textContent = 'Check sample video';
          check.disabled = !!view.scan || !!view.search;
          check.onclick = () => {
            if (!active() || view.scan || view.search) return;
            const url = candidate.result.sample;
            const media = state.rows.get(url) || {url, title: new URL(url).hostname + ' · Sample video', type: 'video'};
            state.rows.set(url, media);
            state.mode = 'live';
            state.type = state.status = state.source = 'all';
            state.filter = get('filter').value = '';
            void runScan([media]);
          };
          row.append(check);
        }
        list.append(row);
      }
    }

    async function checkCandidate(candidate) {
      if (!active() || candidate.checking) return;
      const request = new AbortController();
      view.candidateChecks ??= new Set();
      view.candidateChecks.add(request);
      candidate.checking = true;
      renderCandidates();
      try {
        if (!await confirmAccess(request.signal) || !active()) return;
        const result = await inspectCandidate(candidate, AbortSignal.any([request.signal, AbortSignal.timeout(14000)]));
        if (active() && state.candidates.includes(candidate)) candidate.result = result;
      } catch {
        if (!request.signal.aborted && active()) candidate.result = {status: 'partial', message: 'The compatibility check timed out.'};
      } finally {
        view.candidateChecks.delete(request);
        candidate.checking = false;
        if (active()) renderCandidates();
      }
    }

    function storeSites(sites) {
      try { localStorage.setItem(sourcesKey(state.uid), JSON.stringify(sites)); }
      catch {
        (state.mode === 'discover' ? get('discovery-status') : searchStatus).textContent = 'This browser could not save the source list.';
        return false;
      }
      state.imported = sites;
      return true;
    }

    function exportVideo(row) {
      if (!active()) return;
      const url = publicURL(row.url);
      if (!url) return;
      const embed = playableEmbed(url);
      const supported = embed && [new URL(AW_EPORNER).origin, new URL(AW_HENTAICITY_HOME).origin].includes(url.origin);
      if (!row.result?.exportable && !supported) return;
      const dialog = get('export');
      view.export?.abort();
      const request = view.export = new AbortController();
      const slot = get('export-controls');
      slot.innerHTML = awDownloadFormHTML(url.href);
      const resolveStream = supported && url.origin === new URL(AW_HENTAICITY_HOME).origin
        ? async () => (await awReadHentaiCityPlayer(embed.src, true)).stream.href : null;
      awBindDownloadForm(slot.querySelector('form'), {
        signal: request.signal, allowed: () => active() && confirmAccess(request.signal),
        hosted: !!supported, currentStream: false, resolveStream
      });
      dialog.showModal();
    }

    get('export-close').onclick = () => get('export').close();
    get('export').onclose = () => {
      view.export?.abort();
      get('export-controls').replaceChildren();
    };

    function render() {
      if (!active()) return;
      const rows = filtered();
      const available = rows.filter(row => !row.result).slice(0, state.limit).length;
      const {ready, partial, issue} = tally(state.rows.values());
      const checked = ready + partial + issue;
      const saved = state.mode === 'saved';
      const live = state.mode === 'live', discover = state.mode === 'discover';
      get('live').hidden = !live;
      get('saved').hidden = !saved;
      get('discover').hidden = !discover;
      el.querySelector('.ggg-actions').hidden = !live;
      get('live-count').textContent = state.rows.size;
      get('saved-count').textContent = state.reports.length;
      for (const key of ['mode', 'type', 'source', 'status']) {
        el.querySelectorAll('[data-ggg-' + key + ']').forEach(button => {
          const selected = button.getAttribute('data-ggg-' + key) === state[key];
          button.classList.toggle('on', selected);
          button.setAttribute(key === 'mode' ? 'aria-selected' : 'aria-pressed', selected);
        });
      }
      scanButton.textContent = view.scan ? `■ Stop (${view.scan.done}/${view.scan.rows.length})` : `▶︎ Scan (${available})`;
      scanButton.disabled = !view.scan && (!available || !!view.search);
      rescanButton.disabled = !!view.scan || !!view.search || !rows.length;
      searchForm.querySelector('button').disabled = !!view.scan;
      checkForm.querySelector('button').disabled = !!view.scan || !!view.search;
      get('count-hint').textContent = available + ' to check';
      get('stats').innerHTML = [
        ['Checked', `${checked}/${state.rows.size}`, ''],
        ['✓ Ready', ready, 'ready'], ['⚠︎ Partial', partial, 'partial'], ['× Issues', issue, 'issue'],
        ['Ready rate', checked ? Math.round(ready / checked * 100) + '%' : '—', '']
      ].map(([label, value, status]) => `<div class="card ggg-stat ${status}"><span class="mut">${label}</span><b>${value}</b></div>`).join('');
      if (saved) { renderSaved(); return; }
      if (discover) { renderCandidates(); return; }

      results.replaceChildren();
      for (const row of rows) {
        const item = document.createElement('li'), content = document.createElement('div');
        const title = document.createElement('a'), label = document.createElement('p');
        const badge = document.createElement('span'), actions = document.createElement('div');
        item.className = 'card';
        const status = row.result?.status || 'unchecked';
        title.href = row.url; title.target = '_blank'; title.rel = 'noopener noreferrer'; title.textContent = row.title;
        label.className = 'mut';
        label.textContent = [typeLabels[row.type], sourceLabels[row.source], row.result?.message].filter(Boolean).join(' · ');
        content.append(title, label);
        badge.className = 'tag ggg-badge ' + statuses[status][1];
        badge.textContent = statuses[status][0];
        actions.className = 'ggg-row-actions';
        actions.append(badge);
        const check = document.createElement('button');
        check.type = 'button'; check.className = 'chip'; check.textContent = 'Check';
        check.disabled = !!view.scan || !!view.search;
        check.onclick = () => void runScan([row]);
        actions.append(check);
        item.append(content, actions);
        const rowURL = new URL(row.url);
        const exportSupported = row.type === 'video' && playableEmbed(rowURL) &&
          [new URL(AW_EPORNER).origin, new URL(AW_HENTAICITY_HOME).origin].includes(rowURL.origin);
        if (row.result?.exportable || exportSupported) {
          const save = document.createElement('button');
          save.type = 'button'; save.className = 'chip'; save.textContent = 'Export';
          save.onclick = () => exportVideo(row);
          actions.append(save);
        }
        if (row.source === 'discovered') {
          const search = document.createElement('button');
          search.type = 'button'; search.className = 'chip'; search.textContent = 'Search this site';
          search.onclick = () => {
            if (!active()) return;
            state.discoveryHost = rowURL.hostname;
            webForm.elements.q.value = state.query;
            state.mode = 'discover';
            render();
            webForm.requestSubmit();
          };
          const remove = document.createElement('button');
          remove.type = 'button'; remove.className = 'chip'; remove.textContent = 'Remove';
          remove.onclick = () => {
            if (!active() || view.scan) return;
            const savedSites = state.imported.filter(origin => origin !== rowURL.origin);
            if (!storeSites(savedSites)) return;
            state.rows.delete(row.url);
            render();
          };
          actions.append(search, remove);
        }
        if (row.result?.embed || row.result?.videoPreview) {
          const preview = document.createElement('button'), player = document.createElement('div');
          preview.type = 'button'; preview.className = 'chip'; preview.textContent = 'Preview';
          player.className = 'ggg-preview';
          preview.onclick = () => {
            if (!active()) return;
            if (row.result.embed) {
              openPreview(player, row.result.embed);
              return;
            }
            if (player.hasChildNodes()) {
              player.replaceChildren();
              return;
            }
            const video = document.createElement('video');
            video.controls = true;
            video.playsInline = true;
            video.preload = 'metadata';
            video.setAttribute('aria-label', 'Sample video preview');
            video.src = row.result.videoPreview;
            player.append(video);
          };
          actions.append(preview);
          item.append(player);
        }
        results.append(item);
      }
      if (!rows.length) {
        const empty = document.createElement('li');
        empty.className = 'mut';
        empty.textContent = 'No items match these filters.';
        results.append(empty);
      }
      const external = get('external');
      external.replaceChildren();
      for (const item of state.external) {
        const link = document.createElement('a');
        link.href = item.href; link.target = '_blank'; link.rel = 'noopener noreferrer';
        link.textContent = 'Search ' + item.label + ' on its site';
        external.append(link);
      }
    }

    async function runScan(rows, custom = false) {
      if (!active() || view.scan || view.search || !rows.length) return;
      const controller = new AbortController();
      const batch = view.scan = {controller, rows, done: 0, checked: []};
      render();
      const verified = await confirmAccess(controller.signal);
      if (!active()) return;
      if (!verified) {
        if (!controller.signal.aborted) (custom ? checkStatus : searchStatus).textContent = 'Could not verify media access with Firebase.';
      } else {
        let next = 0;
        const worker = async () => {
          while (!controller.signal.aborted && active() && next < rows.length) {
            const row = rows[next++];
            const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]);
            let result;
            try { result = await checkLink(new URL(row.url), signal); }
            catch { result = {status: 'partial', message: 'The browser could not verify this link.'}; }
            if (!active() || controller.signal.aborted) return;
            row.result = result;
            batch.checked.push(row);
            batch.done++;
            if (custom) checkStatus.textContent = result.message;
            scanButton.textContent = `■ Stop (${batch.done}/${batch.rows.length})`;
          }
        };
        await Promise.all(Array.from({length: Math.min(3, rows.length)}, worker));
      }
      if (!active()) return;
      if (custom && controller.signal.aborted) checkStatus.textContent = 'Check stopped.';
      if (batch.done) {
        state.reports.unshift({at: Date.now(), ...tally(batch.checked)});
        state.reports = state.reports.slice(0, 20);
        storeReports();
      }
      view.scan = null;
      render();
    }

    el.querySelectorAll('[data-ggg-mode],[data-ggg-type],[data-ggg-source],[data-ggg-status]').forEach(button => {
      button.onclick = () => {
        if (!active()) return;
        const key = ['mode', 'type', 'source', 'status'].find(name => button.hasAttribute('data-ggg-' + name));
        state[key] = button.getAttribute('data-ggg-' + key);
        render();
      };
    });
    limitInput.oninput = () => {
      state.limit = limitInput.value ? Math.max(1, Math.min(100, Math.trunc(Number(limitInput.value)) || 1)) : 25;
      render();
    };
    get('filter').oninput = event => { state.filter = event.target.value; render(); };
    scanButton.onclick = () => {
      if (view.scan) { view.scan.controller.abort(); return; }
      void runScan(filtered().filter(row => !row.result).slice(0, state.limit));
    };
    rescanButton.onclick = () => {
      rescanButton.closest('details').open = false;
      void runScan(filtered().slice(0, state.limit));
    };

    searchForm.onsubmit = async event => {
      event.preventDefault();
      if (!active() || view.scan) return;
      const query = queryInput.value.trim();
      if (!query) return;
      if (state.source === 'discovered') {
        if (!await confirmAccess(AbortSignal.timeout(8000)) || !active()) return;
        state.query = query;
        state.discoveryHost = '';
        webForm.elements.q.value = query;
        state.mode = 'discover';
        render();
        webForm.requestSubmit();
        return;
      }
      if (state.type === 'site') state.type = 'all';
      const selected = providers.filter(provider =>
        (state.type === 'all' || provider.type === state.type) &&
        (state.source === 'all' || provider.id === state.source));
      if (!selected.length) {
        searchStatus.textContent = 'Choose a source that supports this media type.';
        return;
      }
      view.search?.abort();
      const request = view.search = new AbortController();
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(18000)]);
      state.query = query;
      searchStatus.textContent = 'Searching…';
      render();
      const verified = await confirmAccess(signal);
      if (!active() || view.search !== request) return;
      if (!verified) {
        searchStatus.textContent = 'Could not verify media access with Firebase.';
        view.search = null;
        render();
        return;
      }
      const previousRows = new Map(state.rows);
      const found = new Set(), failed = [];
      state.external = [];
      for (const [key, row] of state.rows) if (row.fromSearch) state.rows.delete(key);
      state.status = 'all';
      const currentSearch = () => active() && view.search === request;
      await Promise.all(selected.map(async provider => {
        const label = sourceLabels[provider.id];
        try {
          const items = await provider.search(query, signal);
          if (!currentSearch()) return;
          for (const item of items) {
            if (!publicURL(item.url) || found.has(item.url)) continue;
            found.add(item.url);
            state.rows.set(item.url, {...item, type: provider.type, source: provider.id, fromSearch: true, result: previousRows.get(item.url)?.result});
          }
        } catch {
          if (!currentSearch()) return;
          failed.push(label);
          if (provider.external) state.external.push({label, href: provider.external(query).href});
        }
        searchStatus.textContent = found.size ? `${found.size} found. Checking other sources…` : 'Searching…';
        render();
      }));
      if (!currentSearch()) return;
      searchStatus.textContent = (found.size ? found.size + (found.size === 1 ? ' result.' : ' results.') :
        failed.length === selected.length ? 'Search unavailable.' : 'No matches found.') +
        (failed.length ? ' Could not reach ' + failed.join(', ') + '.' : '');
      view.search = null;
      render();
    };

    get('connect-search').onsubmit = event => {
      event.preventDefault();
      if (!active()) return;
      const field = event.currentTarget.elements.key, note = get('key-status');
      const key = field.value.trim();
      if (!searchKeyValid(key)) { note.textContent = 'Enter a valid Serper API key.'; return; }
      try { localStorage.setItem(searchKey(state.uid), key); }
      catch { note.textContent = 'This browser could not save the connection.'; return; }
      field.value = '';
      note.textContent = 'Web search key saved on this browser.';
      removeKey.hidden = false;
      searchConnection.open = false;
      webForm.elements.q.focus();
    };

    webForm.onsubmit = async event => {
      event.preventDefault();
      if (!active()) return;
      const query = webForm.elements.q.value.trim();
      const type = webForm.elements.kind.value;
      if (!Object.hasOwn(discoveryTypes, type)) return;
      const host = state.discoveryHost;
      state.discoveryHost = '';
      get('discovery-status').textContent = '';
      state.discoveryType = type;
      state.discoveryQuery = query;
      const key = readSearchKey(state.uid);
      view.webSearch?.abort();
      view.discovery?.abort();
      view.candidateChecks?.forEach(request => request.abort());
      if (!key) {
        const suggestions = type === 'animated' ? [AW_HENTAICITY_HOME] : type === 'live' ? [AW_EPORNER] : [MG_OTHER_KISU];
        const choices = [...new Set([...suggestions.map(siteOrigin), ...state.imported])].filter(origin =>
          (!host || new URL(origin).hostname === host) && (!query || origin.toLowerCase().includes(query.toLowerCase()) ||
            suggestions.some(site => siteOrigin(site) === origin)));
        state.candidates = choices.map(origin => ({origin, url: new URL(origin)}));
        webStatus.textContent = 'Showing suggested and saved sources. Connect Serper to search for new sites across the web here.';
        searchConnection.open = true;
        render();
        return;
      }
      const request = view.webSearch = new AbortController();
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(15000)]);
      const current = () => active() && view.webSearch === request;
      webStatus.textContent = 'Searching for matching sites…';
      state.candidates = [];
      render();
      if (!await confirmAccess(signal) || !current()) {
        if (current()) webStatus.textContent = 'Could not verify media access with Firebase.';
        return;
      }
      try {
        const candidates = await searchWeb(query, type, host, key, signal);
        if (!current()) return;
        state.candidates = candidates;
        webStatus.textContent = candidates.length
          ? `${candidates.length} sites found. Check a result for in-app compatibility.`
          : 'No matching sites found. Try different keywords.';
        render();
      } catch (error) {
        if (current()) webStatus.textContent = error.name === 'TimeoutError' ?
          'The web search timed out. Try again.' : error.message || 'Web search failed.';
      }
    };

    get('import').onsubmit = async event => {
      event.preventDefault();
      if (!active()) return;
      const note = get('discovery-status');
      const links = new Map();
      for (const raw of get('site-links').value.split(/\s+/)) {
        const url = publicURL(raw);
        if (url && !links.has(url.origin)) links.set(url.origin, url);
        if (links.size === 8) break;
      }
      if (!links.size) { note.textContent = 'Paste at least one public HTTPS website.'; return; }
      view.discovery?.abort();
      view.webSearch?.abort();
      view.candidateChecks?.forEach(request => request.abort());
      const request = view.discovery = new AbortController();
      const current = () => active() && view.discovery === request;
      webStatus.textContent = '';
      note.textContent = 'Verifying access…';
      if (!await confirmAccess(request.signal) || !current()) {
        if (current()) note.textContent = 'Could not verify media access with Firebase.';
        return;
      }
      state.candidates = [...links].map(([origin, url]) => ({origin, url}));
      note.textContent = 'Checking candidate websites…';
      render();
      let next = 0;
      const worker = async () => {
        while (current() && next < links.size) {
          const candidate = state.candidates[next++];
          const signal = AbortSignal.any([request.signal, AbortSignal.timeout(14000)]);
          let result;
          try { result = await inspectCandidate(candidate, signal); }
          catch { result = {status: 'partial', message: 'The compatibility check timed out.'}; }
          if (!current()) return;
          candidate.result = result;
          render();
        }
      };
      await Promise.all(Array.from({length: Math.min(3, links.size)}, worker));
      if (!current()) return;
      view.discovery = null;
      const count = state.candidates.filter(item => item.result?.status === 'ready').length;
      note.textContent = count ? `${count} readable. Add the sites you want to keep on this device.` : 'No readable websites found.';
    };

    checkForm.onsubmit = event => {
      event.preventDefault();
      if (!active() || view.scan || view.search) return;
      const url = publicURL(checkForm.elements.link.value.trim());
      if (!url) { checkStatus.textContent = 'Enter a public HTTPS link.'; return; }
      const row = state.rows.get(url.href) || {
        url: url.href, title: url.hostname + (url.pathname === '/' ? '' : url.pathname),
        type: playableEmbed(url) || /\.(?:mp4|webm|m4v|ogv|m3u8)$/i.test(url.pathname) ? 'video' : 'site'
      };
      state.rows.set(row.url, row);
      state.type = state.source = state.status = 'all';
      state.filter = get('filter').value = '';
      checkStatus.textContent = 'Checking…';
      void runScan([row], true);
    };
    render();
  }

  return {allowed, watch, mount, closePanel, stop, scanning: () => !!panel?.scan};
};
