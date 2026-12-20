/* Restricted media search and browser compatibility checks. */
window.createMediaAnalytics = ({
  session, isOpen, AW_EPORNER, AW_HENTAICITY_HOME, MG_OTHER_KISU,
  awBrowserResponse, awSiteUrl, awReadBrowserPage, awHostedConfig, awHostedRequest,
  awParsePage, awHentaiCityItems, mgOtherModule, awReadLimited, awOfficialEmbed, awWebUrl, readVideoMetadata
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

  async function checkLink(url, signal) {
    const embed = playableEmbed(url);
    if (embed) return {status: 'partial', message: 'LockInLah recognizes this provider’s player. Open the preview to test playback.', embed: embed.src};
    if (/\.(?:mp4|webm|m4v|ogv)$/i.test(url.pathname)) {
      const metadata = await readVideoMetadata(url.href, signal);
      if (!metadata) return {status: 'issue', message: 'The file did not report a video track.'};
      return {status: 'ready', message: `Video metadata loaded · ${metadata.width} × ${metadata.height}. Playback may depend on the codec.`};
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
    await response.body?.cancel();
    return {status: 'ready', message: 'The browser can read this page.'};
  }

  const statuses = {
    ready: ['✓ Ready', 'ready'], partial: ['⚠︎ Partial', 'partial'],
    issue: ['× Issue', 'issue'], unchecked: ['Unchecked', 'unchecked']
  };
  const typeLabels = {video: 'Video', manga: 'Manga', site: 'Site'};
  const sourceLabels = {p1: 'p1', 'ggg-video': 'ggg1 · Video', 'ggg-manga': 'ggg1 · Manga'};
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
    return {
      uid, mode: 'live', type: 'all', source: 'all', status: 'all',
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

    function render() {
      if (!active()) return;
      const rows = filtered();
      const available = rows.filter(row => !row.result).slice(0, state.limit).length;
      const {ready, partial, issue} = tally(state.rows.values());
      const checked = ready + partial + issue;
      const saved = state.mode === 'saved';
      get('live').hidden = saved;
      get('saved').hidden = !saved;
      el.querySelector('.ggg-actions').hidden = saved;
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
        if (row.result?.embed) {
          const preview = document.createElement('button'), player = document.createElement('div');
          preview.type = 'button'; preview.className = 'chip'; preview.textContent = 'Preview';
          player.className = 'ggg-preview';
          preview.onclick = () => { if (active()) openPreview(player, row.result.embed); };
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
      const settled = await Promise.allSettled(selected.map(provider => provider.search(query, signal)));
      if (!active() || view.search !== request) return;
      const found = new Map(), failed = [];
      state.external = [];
      settled.forEach((result, index) => {
        const provider = selected[index], label = sourceLabels[provider.id];
        if (result.status === 'rejected') {
          failed.push(label);
          if (provider.external) state.external.push({label, href: provider.external(query).href});
          return;
        }
        for (const item of result.value) {
          if (publicURL(item.url) && !found.has(item.url))
            found.set(item.url, {...item, type: provider.type, source: provider.id, fromSearch: true, result: state.rows.get(item.url)?.result});
        }
      });
      for (const [key, row] of state.rows) if (row.fromSearch) state.rows.delete(key);
      for (const [key, row] of found) state.rows.set(key, row);
      state.status = 'all';
      searchStatus.textContent = (found.size ? found.size + (found.size === 1 ? ' result.' : ' results.') :
        failed.length === selected.length ? 'Search unavailable.' : 'No matches found.') +
        (failed.length ? ' Could not reach ' + failed.join(', ') + '.' : '');
      view.search = null;
      render();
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
