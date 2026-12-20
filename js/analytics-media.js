/* Restricted media search and browser compatibility checks. */
window.createMediaAnalytics = ({
  session, isOpen, AW_EPORNER, AW_HENTAICITY_HOME, MG_OTHER_KISU,
  awSiteUrl, awReadBrowserPage, awHostedConfig, awHostedRequest,
  awParsePage, awReadLimited, awWebUrl, readVideoMetadata,
  awDownloadFormHTML, awBindDownloadForm, saveFile
}) => {
  let access, panel, workspace;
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
    'ggg-video': 'hentai anime video streaming catalog',
    p: 'live-action adult video streaming catalog',
    'ggg-manga': 'hentai manga doujinshi reading catalog'
  };
  const integratedOrigins = {
    'ggg-video': siteOrigin(AW_HENTAICITY_HOME),
    p: siteOrigin(AW_EPORNER),
    'ggg-manga': siteOrigin(MG_OTHER_KISU)
  };

  const browsableOrigin = 'https://www.hentaicloud.com';

  function discoveryRank(candidate, type) {
    if (candidate.catalogVideo && !candidate.result) return 1;
    if (candidate.origin === integratedOrigins[type]) return 3;
    if (candidate.result?.status !== 'ready') return 0;
    return candidate.result.sample && type !== 'ggg-manga' ? 2 : 1;
  }

  const searchKey = uid => 'lil-media-web-search:' + uid;
  const searchKeyValid = key => /^[A-Za-z0-9_-]{16,256}$/.test(key);
  const unprefixedHost = host => host.replace(/^www\./, '');
  function readSearchKey(uid) {
    try {
      const key = localStorage.getItem(searchKey(uid)) || '';
      return searchKeyValid(key) ? key : '';
    } catch { return ''; }
  }

  async function searchWebPage(query, type, host, key, page, signal) {
    const scoped = [host ? 'site:' + host : '', query, discoveryTypes[type]].filter(Boolean).join(' ');
    const response = await fetch('https://google.serper.dev/search', {
      method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
      cache: 'no-store', signal, headers: {'Content-Type': 'application/json', 'X-API-KEY': key},
      body: JSON.stringify({q: scoped, num: 10, page})
    });
    if (response.status === 401 || response.status === 403) throw new Error('The search service rejected the connection key.');
    if (response.status === 429) throw new Error('The search connection has reached its request limit. Try again later.');
    if (!response.ok) throw new Error('The search service did not respond. Try again shortly.');
    const {organic} = await response.json();
    const candidates = [];
    for (const item of Array.isArray(organic) ? organic : []) {
      const url = typeof item?.link === 'string' ? publicURL(item.link) : null;
      if (!url || (host && unprefixedHost(url.hostname) !== unprefixedHost(host))) continue;
      url.hash = '';
      candidates.push({
        origin: url.origin, url, title: typeof item.title === 'string' ? item.title.trim().slice(0, 150) : '',
        snippet: typeof item.snippet === 'string' ? item.snippet.trim().slice(0, 180) : ''
      });
      if (candidates.length === 10) break;
    }
    return candidates;
  }

  const sourcesKey = uid => 'lil-media-discovered-sites:' + uid;
  function sourceRecord(value) {
    const origin = siteOrigin(typeof value === 'string' ? value : value?.origin);
    if (!origin) return null;
    const page = value?.url ? publicURL(String(value.url)) : null;
    return {
      origin,
      url: page?.origin === origin ? origin + page.pathname : origin + '/',
      title: typeof value?.title === 'string' ? value.title.trim().slice(0, 150) : '',
      category: Object.hasOwn(discoveryTypes, value?.category) ? value.category : '',
      status: ['ready', 'partial', 'issue'].includes(value?.status) ? value.status : 'unchecked'
    };
  }

  function readSites(uid) {
    try {
      const saved = JSON.parse(localStorage.getItem(sourcesKey(uid)) || '[]');
      if (!Array.isArray(saved)) return [];
      const sites = new Map();
      for (const item of saved) {
        const source = sourceRecord(item);
        if (source && !sites.has(source.origin)) sites.set(source.origin, source);
        if (sites.size === 30) break;
      }
      return [...sites.values()];
    } catch { return []; }
  }

  function candidateSource(candidate, category) {
    return sourceRecord({
      origin: candidate.origin, url: candidate.url.href, title: candidate.title,
      category, status: candidate.result?.status
    });
  }

  function exportSources(filename, sources) {
    const cell = value => {
      const prefix = /^\s*[=+@-]|^[\t\r\n]/.test(value) ? "'" : '';
      return '"' + prefix + value.replace(/"/g, '""') + '"';
    };
    const rows = sources.map(source => [
      source.origin, source.url, source.title || new URL(source.origin).hostname, source.category, source.status
    ]);
    const fields = ['site_url', 'result_url', 'title', 'category', 'compatibility'];
    const csv = [fields, ...rows].map(row => row.map(cell).join(',')).join('\r\n');
    saveFile(filename, '\uFEFF' + csv + '\r\n', 'text/csv;charset=utf-8', 'Source export');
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

  async function inspectCandidate(candidate, signal, useHosted = true) {
    const config = useHosted ? awHostedConfig() : null;
    const browserSignal = AbortSignal.any([signal, AbortSignal.timeout(config ? 4000 : 7500)]);
    if (candidate.catalogVideo) {
      const page = await readCatalogPage(candidate.url.href, browserSignal);
      for (const source of page.querySelectorAll('video source[src],video[src]')) {
        const url = publicURL(new URL(source.getAttribute('src'), candidate.url).href);
        if (url?.origin === browsableOrigin && /^\/media\/.+\.mp4$/i.test(url.pathname)) {
          return {status: 'ready', sample: url.href, message: 'A direct video is available to check and preview.'};
        }
      }
      return {status: 'partial', message: 'No direct video was found on this page.'};
    }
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
    if (!asSite && /\.(?:mp4|webm)$/i.test(url.pathname)) {
      const metadata = await readVideoMetadata(url.href, signal);
      if (!metadata) return {status: 'issue', message: 'The file did not report a video track.'};
      return {status: 'ready', message: `Video metadata loaded · ${metadata.width} × ${metadata.height}.`, exportable: /\.mp4$/i.test(url.pathname)};
    }
    const response = await fetch(url, {credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', signal});
    if (!response.ok) {
      await response.body?.cancel();
      return {status: 'issue', message: 'The site returned HTTP ' + response.status + '.'};
    }
    if (!asSite) {
      const bytes = await awReadLimited(response, 1024 * 1024, 'The playlist is too large.');
      return (await new Blob(bytes).text()).trimStart().startsWith('#EXTM3U')
        ? {status: 'partial', message: 'HLS playlist readable. Playback is unverified.'}
        : {status: 'issue', message: 'The link did not return an HLS playlist.'};
    }
    if (!/^text\/html\b/i.test(response.headers.get('content-type') || '')) {
      await response.body?.cancel();
      return {status: 'issue', message: 'This address did not return a website.'};
    }
    const page = await awReadBrowserPage(response).catch(() => null);
    signal.throwIfAborted();
    return page ? inspectPage(page, url) : {status: 'partial', message: 'The page could not be inspected for compatibility.'};
  }

  async function readCatalogPage(url, signal) {
    const response = await fetch(url, {credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', signal});
    if (!response.ok || !/^text\/html\b/i.test(response.headers.get('content-type') || '')) {
      await response.body?.cancel();
      throw new Error('Could not read this catalog page.');
    }
    return awReadBrowserPage(response);
  }

  function mount(el) {
    closePanel();
    if (!allowed()) return;
    const view = panel = {el};
    const state = workspace ??= {
      uid: access.uid, imported: readSites(access.uid), candidates: [], tab: 'discover',
      discoveryType: 'ggg-video', discoveryQuery: '', discoveryHost: '', resultLimit: 50, searches: new Map()
    };
    const active = () => panel === view && el.isConnected && allowed();
    el.innerHTML = `
      <div class="ggg-analytics">
        <div id="ggg-tabs" class="ggg-tabs" role="tablist" aria-label="Find and save sites">
          <button id="ggg-discover-tab" type="button" class="chip" role="tab" aria-controls="ggg-discover">Discover sites</button>
          <button id="ggg-saved-tab" type="button" class="chip" role="tab" aria-controls="ggg-saved-sites">Saved</button>
        </div>
        <section id="ggg-discover" role="tabpanel" aria-labelledby="ggg-discover-tab">
          <section class="card ggg-filters">
            <form id="ggg-web-search">
              <label for="ggg-web-query">Find new sites</label>
              <div class="ggg-web-fields">
                <select name="kind" aria-label="Kind of site">
                  <option value="ggg-video">ggg-video</option>
                  <option value="p">p</option>
                  <option value="ggg-manga">ggg-manga</option>
                </select>
                <input id="ggg-web-query" type="search" name="q" maxlength="150" placeholder="Keywords or a domain…">
                <select name="limit" aria-label="Results per search">
                  <option value="10">10 results</option>
                  <option value="30">30 results</option>
                  <option value="50">50 results</option>
                </select>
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
            <p class="mut ggg-message" id="ggg-discovery-status" role="status"></p>
          </section>
          <button id="ggg-export-results" type="button" class="btn alt ggg-csv" hidden>Export results CSV</button>
          <ul class="ggg-candidates" id="ggg-candidates" aria-label="Most likely to work"></ul>
          <details id="ggg-other-sites" hidden>
            <summary id="ggg-other-sites-label"></summary>
            <ul class="ggg-candidates" id="ggg-other-candidates" aria-label="Unverified sites"></ul>
          </details>
        </section>
        <section id="ggg-saved-sites" role="tabpanel" aria-labelledby="ggg-saved-tab" hidden>
          <header class="ggg-saved-heading">
            <div>
              <h3>Saved sources</h3>
              <p id="ggg-saved-count" class="mut ggg-message"></p>
            </div>
            <button id="ggg-export-saved" type="button" class="btn alt" disabled>Export saved CSV</button>
          </header>
          <p id="ggg-saved-empty" class="mut ggg-message">No saved sources. Use Add source in Discover sites to save a result.</p>
          <p id="ggg-saved-status" class="mut ggg-message" role="status"></p>
          <ul id="ggg-sources" class="ggg-candidates" aria-label="Saved sources"></ul>
        </section>
        <dialog class="tt-link-review ggg-export" id="ggg-export" aria-labelledby="ggg-export-title">
          <header><h3 id="ggg-export-title">Export video</h3></header>
          <div id="ggg-export-controls"></div>
          <footer><button type="button" class="chip" id="ggg-export-close">Close</button></footer>
        </dialog>
      </div>`;
    const get = id => el.querySelector('#ggg-' + id);
    const webForm = get('web-search'), webStatus = get('web-status');
    const tabs = [get('discover-tab'), get('saved-tab')];
    function selectTab(tab) {
      state.tab = tab;
      for (const [index, button] of tabs.entries()) {
        const selected = index === (tab === 'saved' ? 1 : 0);
        button.classList.toggle('on', selected);
        button.setAttribute('aria-selected', String(selected));
        button.tabIndex = selected ? 0 : -1;
        el.querySelector('#' + button.getAttribute('aria-controls')).hidden = !selected;
      }
    }

    selectTab(state.tab);
    tabs.forEach((button, index) => {
      button.onclick = () => selectTab(index ? 'saved' : 'discover');
      button.onkeydown = event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : 1 - index;
        selectTab(next ? 'saved' : 'discover');
        tabs[next].focus();
      };
    });
    get('export-results').onclick = () => {
      if (active() && state.candidates.length)
        exportSources('catalog-results.csv', state.candidates.map(candidate => candidateSource(candidate, state.discoveryType)));
    };
    get('export-saved').onclick = () => {
      if (active() && state.imported.length) exportSources('saved-sources.csv', state.imported);
    };
    webForm.elements.q.value = state.discoveryQuery;
    webForm.elements.kind.value = state.discoveryType;
    webForm.elements.limit.value = state.resultLimit;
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

    function renderCandidates() {
      const list = get('candidates'), unverified = get('other-candidates');
      const type = state.discoveryType;
      get('export-results').hidden = !state.candidates.length;
      const ranked = [...state.candidates].sort((a, b) => discoveryRank(b, type) - discoveryRank(a, type));
      list.replaceChildren();
      unverified.replaceChildren();
      for (const candidate of ranked) {
        const integrated = candidate.origin === integratedOrigins[type];
        const row = document.createElement('li'), info = document.createElement('div');
        const title = document.createElement('b'), note = document.createElement('p');
        row.className = 'card';
        title.textContent = new URL(candidate.origin).hostname;
        note.className = 'mut';
        note.textContent = integrated ? 'LockInLah already has an integration for this source.' :
          candidate.result?.message || (candidate.catalogVideo ? 'Check the video page for a playable file.' : 'Compatibility hasn’t been checked yet.');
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
        const listed = Object.values(integratedOrigins).includes(candidate.origin);
        const added = state.imported.some(source => source.origin === candidate.origin);
        if (!integrated && candidate.result?.status !== 'ready') {
          const check = document.createElement('button');
          check.type = 'button'; check.className = 'chip';
          check.textContent = candidate.checking ? 'Checking…' : 'Check compatibility';
          check.disabled = candidate.checking;
          check.onclick = () => void checkCandidate(candidate);
          row.append(check);
        }
        if (candidate.result?.status === 'ready' || listed || added) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'chip';
          button.textContent = added ? 'Added' : listed ? 'Already listed' : 'Add source';
          button.disabled = listed || added;
          button.onclick = async () => {
            if (!active() || !await confirmAccess(AbortSignal.timeout(8000)) || !active()) return;
            if (state.imported.some(source => source.origin === candidate.origin)) return;
            if (state.imported.length >= 30) {
              get('discovery-status').textContent = 'Remove an added source before adding another.';
              return;
            }
            if (storeSites([...state.imported, candidateSource(candidate, type)])) render();
          };
          row.append(button);
        }
        const sample = candidate.result?.sample;
        if (sample) {
          const check = document.createElement('button');
          check.type = 'button'; check.className = 'chip';
          check.textContent = candidate.checkingSample ? 'Checking…' : candidate.catalogVideo ? 'Check video' : 'Check sample video';
          check.disabled = !!candidate.checkingSample;
          check.onclick = () => void checkCandidate(candidate, true);
          row.append(check);
          const sampleResult = candidate.sampleResult;
          if (sampleResult) {
            const sampleNote = document.createElement('p');
            sampleNote.className = 'mut';
            sampleNote.textContent = sampleResult.message;
            info.append(sampleNote);
          }
          if (sampleResult?.status === 'ready') {
            const preview = document.createElement('button'), player = document.createElement('div');
            preview.type = 'button'; preview.className = 'chip'; preview.textContent = 'Preview';
            player.className = 'ggg-preview';
            preview.onclick = () => {
              if (!active()) return;
              if (player.hasChildNodes()) {
                player.replaceChildren();
                return;
              }
              const video = document.createElement('video');
              video.controls = true;
              video.playsInline = true;
              video.preload = 'metadata';
              video.setAttribute('aria-label', 'Sample video preview');
              video.src = sample;
              player.append(video);
            };
            row.append(preview);
            if (sampleResult.exportable) {
              const save = document.createElement('button');
              save.type = 'button'; save.className = 'chip'; save.textContent = 'Export';
              save.onclick = () => exportVideo(sample);
              row.append(save);
            }
            row.append(player);
          }
        }
        (discoveryRank(candidate, type) ? list : unverified).append(row);
      }
      const count = unverified.childElementCount;
      get('other-sites').hidden = !count;
      get('other-sites-label').textContent = `Unverified sites (${count})`;
    }

    async function checkCandidate(candidate, sample = false) {
      const pending = sample ? 'checkingSample' : 'checking';
      const target = sample ? 'sampleResult' : 'result';
      if (!active() || candidate[pending]) return;
      const request = new AbortController();
      view.candidateChecks ??= new Set();
      view.candidateChecks.add(request);
      candidate[pending] = true;
      renderCandidates();
      try {
        if (!await confirmAccess(request.signal) || request.signal.aborted || !active()) return;
        const signal = AbortSignal.any([request.signal, AbortSignal.timeout(sample ? 10000 : 14000)]);
        const result = sample ? await checkLink(new URL(candidate.result.sample), signal) : await inspectCandidate(candidate, signal);
        if (active() && state.candidates.includes(candidate)) candidate[target] = result;
      } catch {
        if (!request.signal.aborted && active()) candidate[target] = {status: 'partial', message: 'The browser could not verify this link.'};
      } finally {
        view.candidateChecks.delete(request);
        candidate[pending] = false;
        if (active()) renderCandidates();
      }
    }

    function storeSites(sites) {
      try { localStorage.setItem(sourcesKey(state.uid), JSON.stringify(sites)); }
      catch {
        get(state.tab === 'saved' ? 'saved-status' : 'discovery-status').textContent = 'This browser could not save the source list.';
        return false;
      }
      state.imported = sites;
      return true;
    }

    function exportVideo(sample) {
      if (!active()) return;
      const dialog = get('export');
      view.export?.abort();
      const request = view.export = new AbortController();
      const slot = get('export-controls');
      slot.innerHTML = awDownloadFormHTML(sample);
      awBindDownloadForm(slot.querySelector('form'), {
        signal: request.signal, allowed: () => active() && confirmAccess(request.signal),
        hosted: false, currentStream: false
      });
      dialog.showModal();
    }

    get('export-close').onclick = () => get('export').close();
    get('export').onclose = () => {
      view.export?.abort();
      get('export-controls').replaceChildren();
    };

    async function browseSavedCatalog() {
      if (!active()) return;
      view.webSearch?.abort();
      view.candidateChecks?.forEach(request => request.abort());
      const request = view.webSearch = new AbortController();
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(14000)]);
      const current = () => active() && view.webSearch === request;
      state.candidates = [];
      state.discoveryType = 'ggg-video';
      webForm.elements.kind.value = state.discoveryType;
      selectTab('discover');
      tabs[0].focus();
      renderCandidates();
      webStatus.textContent = 'Loading videos from the saved source…';
      try {
        if (!await confirmAccess(signal) || !current()) {
          if (current()) webStatus.textContent = 'Could not verify media access with Firebase.';
          return;
        }
        const page = await readCatalogPage(browsableOrigin + '/', signal);
        const candidates = new Map();
        for (const anchor of page.querySelectorAll('a[href^="/video/"]')) {
          const url = publicURL(new URL(anchor.getAttribute('href'), browsableOrigin).href);
          if (url?.origin !== browsableOrigin || !/^\/video\/[^/]+\/(?:[^/]+\/)*[^/]+\/?$/i.test(url.pathname)) continue;
          url.hash = '';
          url.search = '';
          const label = (anchor.getAttribute('title') || anchor.querySelector('img[alt]')?.getAttribute('alt') ||
            anchor.textContent.trim() || url.pathname.split('/').filter(Boolean).at(-1).replace(/[-_]/g, ' ')).trim();
          if (!candidates.has(url.href)) candidates.set(url.href, {
            url, origin: browsableOrigin, title: label.slice(0, 150), catalogVideo: true
          });
          if (candidates.size === 24) break;
        }
        if (!current()) return;
        state.candidates = [...candidates.values()];
        webStatus.textContent = candidates.size ? `${candidates.size} videos from the saved source.` : 'No videos were found in this catalog.';
        renderCandidates();
      } catch {
        if (current()) webStatus.textContent = 'Could not load this source’s catalog.';
      }
    }

    function render() {
      if (!active()) return;
      renderCandidates();
      const sources = get('sources');
      sources.replaceChildren();
      get('export-saved').disabled = !state.imported.length;
      get('saved-count').textContent = `${state.imported.length} ${state.imported.length === 1 ? 'source' : 'sources'}`;
      const statusLabels = {ready: 'Page readable', partial: 'Unverified', issue: 'Access issue', unchecked: 'Unchecked'};
      get('saved-empty').hidden = !!state.imported.length;
      for (const {origin, title: label, category, status} of state.imported) {
        const row = document.createElement('li'), title = document.createElement('b'), info = document.createElement('div');
        const actions = document.createElement('div'), details = document.createElement('p');
        const search = document.createElement('button'), remove = document.createElement('button');
        const host = new URL(origin).hostname;
        row.className = 'card';
        info.className = 'ggg-source-info';
        actions.className = 'ggg-source-actions';
        title.textContent = label || host;
        details.className = 'mut ggg-message';
        details.textContent = [label && label !== host ? host : '', category, statusLabels[status]].filter(Boolean).join(' · ');
        info.append(title, details);
        search.type = 'button'; search.className = 'chip'; search.textContent = 'Search this site';
        search.onclick = () => {
          if (!active()) return;
          state.discoveryHost = host;
          if (category) webForm.elements.kind.value = category;
          selectTab('discover');
          tabs[0].focus();
          webForm.requestSubmit();
        };
        remove.type = 'button'; remove.className = 'chip'; remove.textContent = 'Remove';
        remove.onclick = () => {
          if (!active()) return;
          const index = [...sources.children].indexOf(row);
          if (!storeSites(state.imported.filter(site => site.origin !== origin))) return;
          render();
          get('saved-status').textContent = `${host} removed.`;
          const next = sources.children[Math.min(index, sources.children.length - 1)];
          (next?.querySelector('button') || tabs[1]).focus();
        };
        if (unprefixedHost(host) === unprefixedHost(new URL(browsableOrigin).hostname)) {
          const browse = document.createElement('button');
          browse.type = 'button'; browse.className = 'chip'; browse.textContent = 'Browse videos';
          browse.onclick = () => void browseSavedCatalog();
          actions.append(browse);
        }
        actions.append(search, remove);
        row.append(info, actions);
        sources.append(row);
      }
    }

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
      const limit = Number(webForm.elements.limit.value);
      if (!Object.hasOwn(discoveryTypes, type) || ![10, 30, 50].includes(limit)) return;
      const host = state.discoveryHost;
      state.discoveryHost = '';
      get('discovery-status').textContent = '';
      get('other-sites').open = false;
      state.discoveryType = type;
      state.discoveryQuery = query;
      state.resultLimit = limit;
      const key = readSearchKey(state.uid);
      view.webSearch?.abort();
      view.webSearch = null;
      view.candidateChecks?.forEach(request => request.abort());
      if (!key) {
        const integrated = integratedOrigins[type];
        const choices = [...new Set([integrated, ...state.imported.map(source => source.origin)])].filter(origin =>
          (!host || unprefixedHost(new URL(origin).hostname) === unprefixedHost(host)) &&
          (!query || origin.includes(query.toLowerCase()) || origin === integrated));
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
        const searchId = JSON.stringify([type, query.toLowerCase().replace(/\s+/g, ' '), host]);
        const history = state.searches.get(searchId) || {page: 1, seen: new Set()};
        const pageCount = limit / 10;
        const pages = await Promise.all(Array.from({length: pageCount}, (_, index) =>
          searchWebPage(query, type, host, key, history.page + index, signal)));
        if (!current()) return;
        const seen = new Set(history.seen);
        const advance = () => state.searches.set(searchId, {page: history.page + pageCount, seen});
        const known = new Set([...Object.values(integratedOrigins), ...state.imported.map(source => source.origin)]
          .map(origin => unprefixedHost(new URL(origin).hostname)));
        const candidates = pages.flat().filter(candidate => {
          const domain = unprefixedHost(candidate.url.hostname);
          const match = host ? candidate.url.href : domain;
          if (seen.has(match) || (!host && known.has(domain))) return false;
          seen.add(match);
          return true;
        });
        if (!candidates.length) {
          advance();
          webStatus.textContent = 'No new results in this batch. Try different keywords or search again for the next pages.';
          return;
        }
        webStatus.textContent = `Checking compatibility for ${candidates.length} sites…`;
        const checkSignal = AbortSignal.any([request.signal, AbortSignal.timeout(6500)]);
        // Keep automatic probes browser-only. Individual checks can use the configured hosted connection.
        let next = 0;
        const worker = async () => {
          while (!checkSignal.aborted && next < candidates.length) {
            const candidate = candidates[next++];
              try {
              candidate.result = await inspectCandidate(candidate, AbortSignal.any([checkSignal, AbortSignal.timeout(1800)]), false);
            } catch {
              // Slow pages stay unverified and can be checked individually.
            }
          }
        };
        await Promise.all(Array.from({length: Math.min(8, candidates.length)}, worker));
        if (!current()) return;
        advance();
        state.candidates = candidates;
        const count = host ? `${candidates.length} new pages found.` : `${candidates.length} new sites found.`;
        webStatus.textContent = count + (candidates.some(candidate => discoveryRank(candidate, type))
          ? ' Readable pages appear first. Individual playback is unverified.'
          : ' Expand Unverified sites to review them.');
        render();
      } catch (error) {
        if (current()) webStatus.textContent = error.name === 'TimeoutError' ?
          'The web search timed out. Try again.' : error.message || 'Web search failed.';
      }
    };

    render();
  }

  return {allowed, watch, mount, closePanel, stop};
};
