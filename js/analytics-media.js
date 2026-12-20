/* Restricted media search and browser compatibility checks. */
window.createMediaAnalytics = ({
  session, isOpen, AW_EPORNER, AW_HENTAICITY_HOME, MG_OTHER_KISU,
  awBrowserResponse, awSiteUrl, awReadBrowserPage, awHostedConfig, awHostedRequest,
  awParsePage, awHentaiCityItems, mgOtherModule, awReadLimited, awOfficialEmbed, awWebUrl, readVideoMetadata
}) => {
  let access, panel;
  const providers = [
    {type: 'video', name: 'p1', search: searchVideos},
    {type: 'video', name: 'ggg1', search: searchCatalog, external: catalogURL},
    {type: 'manga', name: 'ggg1', search: searchManga}
  ];
  const currentUser = () => {
    const {user} = session();
    return user && !user.isAnonymous ? user : null;
  };
  const allowed = () => !!access && access.uid === currentUser()?.uid &&
    access.roles.some(Boolean);

  async function confirmAccess() {
    if (!allowed()) return false;
    const current = access;
    const {fs, db} = session();
    const checks = await Promise.allSettled(['admins', 'mediaViewers'].map(collection =>
      fs.getDocFromServer(fs.doc(db, collection, current.uid))));
    return current === access && allowed() &&
      checks.some(check => check.status === 'fulfilled' && check.value.exists());
  }

  function closePanel() {
    if (!panel) return;
    panel.search?.abort();
    panel.check?.abort();
    panel = null;
  }

  function stop() {
    const previous = access;
    access = null;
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
      if (!allowed()) closePanel();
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
    if (embed) return {message: 'LockInLah recognizes this provider’s player. Open the preview to test playback.', embed: embed.src};
    if (/\.(?:mp4|webm|m4v|ogv)$/i.test(url.pathname)) {
      const metadata = await readVideoMetadata(url.href, signal);
      if (!metadata) return {message: 'The file did not report a video track.'};
      return {message: `Video metadata loaded · ${metadata.width} × ${metadata.height}. Playback may depend on the codec.`};
    }
    const response = await fetch(url, {credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', signal});
    if (!response.ok) {
      await response.body?.cancel();
      return {message: 'The site returned HTTP ' + response.status + '.'};
    }
    if (/\.m3u8$/i.test(url.pathname)) {
      const bytes = await awReadLimited(response, 1024 * 1024, 'The playlist is too large.');
      return {message: (await new Blob(bytes).text()).trimStart().startsWith('#EXTM3U')
        ? 'HLS playlist readable. Playback depends on the player and stream access.'
        : 'The link did not return an HLS playlist.'};
    }
    await response.body?.cancel();
    return {message: 'The browser can read this page. Embedded playback is unverified.'};
  }

  function mount(el) {
    closePanel();
    if (!allowed()) return;
    const view = panel = {el};
    const active = () => panel === view && el.isConnected && allowed();
    el.innerHTML = `
      <div class="ggg-analytics">
        <section class="card ggg-card">
          <h3>Search</h3>
          <form id="ggg-search">
            <input type="search" name="query" aria-label="Search by title" maxlength="100" placeholder="Search by title…" required>
            <select name="type" aria-label="Media type"><option value="all">All media</option><option value="video">Video</option><option value="manga">Manga</option></select>
            <button class="btn" type="submit">Search</button>
          </form>
          <p class="mut" id="ggg-search-status" role="status"></p>
          <ul id="ggg-results"></ul>
        </section>
        <section class="card ggg-card">
          <h3>Check a link</h3>
          <form id="ggg-check">
            <input type="url" name="link" aria-label="Site or video link" maxlength="2048" placeholder="Paste an HTTPS site or video link…" required>
            <button class="btn alt" type="submit">Check</button>
          </form>
          <p class="mut" id="ggg-check-status" role="status"></p>
          <div id="ggg-preview"></div>
        </section>
      </div>`;
    const searchForm = el.querySelector('#ggg-search');
    const searchStatus = el.querySelector('#ggg-search-status');
    const results = el.querySelector('#ggg-results');
    const checkForm = el.querySelector('#ggg-check');
    const checkStatus = el.querySelector('#ggg-check-status');
    const preview = el.querySelector('#ggg-preview');

    searchForm.onsubmit = async event => {
      event.preventDefault();
      if (!active()) return;
      const query = searchForm.elements.query.value.trim();
      if (!query) return;
      view.search?.abort();
      const request = view.search = new AbortController();
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(18000)]);
      const type = searchForm.elements.type.value;
      const selected = providers.filter(provider => type === 'all' || provider.type === type);
      searchStatus.textContent = 'Searching…';
      results.replaceChildren();
      const verified = await confirmAccess();
      if (!active() || view.search !== request) return;
      if (!verified) { searchStatus.textContent = 'Could not verify media access with Firebase.'; return; }
      const settled = await Promise.allSettled(selected.map(provider => provider.search(query, signal)));
      if (!active() || view.search !== request) return;
      const failed = [];
      const rows = new Map();
      const external = [];
      settled.forEach((result, index) => {
        const provider = selected[index];
        const label = (provider.type === 'video' ? 'Video' : 'Manga') + ' · ' + provider.name;
        if (result.status === 'rejected') {
          failed.push(label);
          if (provider.external) external.push({label, href: provider.external(query).href});
          return;
        }
        for (const item of result.value) if (!rows.has(item.url) && publicURL(item.url)) rows.set(item.url, {...item, label});
      });
      searchStatus.textContent = (rows.size ? rows.size + (rows.size === 1 ? ' result.' : ' results.') :
        failed.length === selected.length ? 'Search unavailable.' : 'No matches found.') +
        (failed.length ? ' Could not reach ' + failed.join(', ') + '.' : '');
      for (const item of rows.values()) {
        const row = document.createElement('li'), title = document.createElement('a'), source = document.createElement('small');
        title.href = item.url;
        title.target = '_blank';
        title.rel = 'noopener noreferrer';
        title.textContent = item.title;
        source.className = 'mut';
        source.textContent = item.label;
        row.append(title, source);
        if (item.label.startsWith('Video')) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'chip';
          button.textContent = 'Check';
          button.onclick = () => {
            if (!active()) return;
            checkForm.elements.link.value = item.url;
            checkForm.scrollIntoView({block: 'nearest'});
            checkForm.requestSubmit();
          };
          row.append(button);
        }
        results.append(row);
      }
      for (const item of external) {
        const row = document.createElement('li'), link = document.createElement('a');
        link.href = item.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Search ' + item.label + ' on its site';
        row.append(link);
        results.append(row);
      }
    };

    checkForm.onsubmit = async event => {
      event.preventDefault();
      if (!active()) return;
      const url = publicURL(checkForm.elements.link.value.trim());
      view.check?.abort();
      preview.replaceChildren();
      if (!url) { checkStatus.textContent = 'Enter a public HTTPS link.'; return; }
      const request = view.check = new AbortController();
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(10000)]);
      checkStatus.textContent = 'Checking…';
      const verified = await confirmAccess();
      if (!active() || view.check !== request) return;
      if (!verified) { checkStatus.textContent = 'Could not verify media access with Firebase.'; return; }
      try {
        const result = await checkLink(url, signal);
        if (!active() || view.check !== request) return;
        checkStatus.textContent = result.message;
        if (result.embed) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'chip';
          button.textContent = 'Open preview';
          button.onclick = () => {
            if (!active() || view.check !== request) return;
            const frame = document.createElement('iframe');
            frame.title = 'Provider preview';
            frame.referrerPolicy = 'no-referrer';
            frame.sandbox.add('allow-scripts', 'allow-same-origin', 'allow-presentation');
            frame.allowFullscreen = true;
            frame.src = result.embed;
            button.replaceWith(frame);
          };
          preview.append(button);
        }
      } catch {
        if (!active() || view.check !== request) return;
        checkStatus.textContent = 'The browser could not read this link. The provider may block browser checks or the link may be unavailable.';
      }
    };
  }

  return {allowed, watch, mount, closePanel, stop};
};
