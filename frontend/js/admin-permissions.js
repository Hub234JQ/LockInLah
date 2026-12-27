/* LockInLah — Role & User Permissions (Guest ⊆ Normal User ⊆ Admin ⊆ Super Admin) */
(function () {
  const PERM_GROUPS = [
    {
      title: 'Social & Cloud',
      server: true,
      items: [
        { key: 'friends',     label: 'Friends & Chat',     desc: 'Add friends, friend codes & private chat' },
        { key: 'multiplayer', label: 'Online Multiplayer', desc: 'Online Chess, Pocket TCG & Live Quiz rooms' },
        { key: 'leaderboard', label: 'Leaderboards',       desc: 'Post scores to public leaderboards' },
        { key: 'feedback',    label: 'Submit Feedback',    desc: 'Send bug reports and suggestions' }
      ]
    },
    {
      title: 'Study & Productivity',
      server: false,
      items: [
        { key: 'study',   label: 'Quiz & Daily 5-Min', desc: 'Practice quizzes, Daily Quiz & Unlimited' },
        { key: 'tracker', label: 'Projects & Tracker', desc: 'Project overview, Tracker & checklists' },
        { key: 'files',   label: 'Files & Obsidian',   desc: 'Local notes, PDFs & linked folders' },
        { key: 'notes',   label: 'Notes & Timetable',  desc: 'Quick notes, reminders & timetable' },
        { key: 'ai',      label: 'AI Chat & Revi page', desc: 'Floating AI assistant, voice mode & the full Revi page' }
      ]
    },
    {
      title: 'Entertainment & Media',
      server: false,
      items: [
        { key: 'manga',  label: 'Manga Reader', desc: 'Browse and read manga', media: true },
        { key: 'anime',  label: 'Anime Watch',  desc: 'Anime catalog, trailers & player', media: true },
        { key: 'ksing',  label: 'K Sing',       desc: 'Karaoke with live lyrics', guest: true },
        { key: 'rhythm', label: 'Rhythm',       desc: '4-lane anime rhythm game', guest: true }
      ]
    },
    {
      title: 'Games',
      server: false,
      items: [
        { key: 'games',     label: 'Games Hub (Master)', desc: 'Master switch for all games below', guest: true },
        { key: 'animequiz', label: 'Anime Quiz',         desc: 'Scenes, openings & characters', guest: true },
        { key: 'chess',     label: 'Chess (2D/3D)',      desc: 'Classic and 3D chess', guest: true },
        { key: 'tcg',       label: 'Pocket TCG',         desc: 'Booster packs, decks & battle', guest: true },
        { key: 'puzzles',   label: 'Puzzles',            desc: 'Sudoku, Mines & Block Drop', guest: true },
        { key: 'jutsu',      label: 'Anime Jutsu & Face', desc: 'Two tabs of the Anime Cam page', guest: true },
        { key: 'fog',        label: 'Fog Mirror',         desc: 'A tab of the Anime Cam page', guest: true },
        { key: 'booth',      label: 'Photo Booth',        desc: 'Photo strips, frames, stickers & library', guest: true },
        { key: 'dance',      label: 'Dance',              desc: 'Follow dance videos with camera scoring', guest: true },
        { key: 'icebreaker', label: 'Ice Breaker',        desc: 'Quick group & party games', guest: true }
      ]
    },
    {
      title: 'Tools & Analytics',
      server: false,
      items: [
        { key: 'lang',      label: 'Language Learning',   desc: 'Japanese, Korean & Spanish lessons', guest: true },
        { key: 'guitar',    label: 'Guitar & Chords',     desc: 'Fretboard, progressions & tuner', guest: true },
        { key: 'piano',     label: 'Piano',               desc: 'Keyboard synth, learn songs & record', guest: true },
        { key: 'map',       label: 'Direction Map',       desc: 'Bus, MRT and walking directions', guest: true },
        { key: 'courts',    label: 'Court Finder',        desc: 'Free ActiveSG courts and bookings', guest: true },
        { key: 'read',      label: 'Bible',          desc: 'Five-minute daily Bible reading & plans', guest: true },
        { key: 'news',      label: 'News',                desc: 'Daily Singapore news headlines', guest: true },
        { key: 'learn',     label: 'Learn Something New', desc: 'One non-school topic every day', guest: true },
        { key: 'analytics', label: 'Analytics',           desc: 'Music, Video & Storage scanners', guest: true }
      ]
    }
  ];

  const ALL_KEYS = PERM_GROUPS.flatMap(g => g.items.map(i => i.key));
  /* Guests have no account, so they only get what works without one. Everything else is always off for them. */
  const GUEST_KEYS = PERM_GROUPS.flatMap(g => g.items.filter(i => i.guest).map(i => i.key));
  const MEDIA_KEYS = PERM_GROUPS.flatMap(g => g.items.filter(i => i.media).map(i => i.key));
  const GAME_KEYS = ['animequiz', 'chess', 'tcg', 'puzzles', 'jutsu', 'fog', 'booth', 'dance', 'icebreaker'];
  const NEW_PERM_KEYS = ['booth', 'dance', 'icebreaker', 'piano', 'courts', 'read', 'news', 'learn'];
  /* Newer switches follow the older one that used to cover them until they are saved on their own. */
  const OLDER = {
    animequiz: 'games', rhythm: 'ksing', lang: 'tools', guitar: 'tools', map: 'tools',
    booth: 'games', dance: 'games', icebreaker: 'games',
    piano: 'tools', courts: 'tools', read: 'tools', news: 'tools', learn: 'tools'
  };
  const saved = (doc, k) => !doc ? undefined
    : typeof doc[k] === 'boolean' ? doc[k]
    : typeof doc[OLDER[k]] === 'boolean' ? doc[OLDER[k]] : undefined;
  const roleOn = (role, doc, k) => (role !== 'guest' || GUEST_KEYS.includes(k)) && (saved(doc, k) ?? !!ROLE_DEFAULTS[role][k]);

  /* Sensible defaults before any custom Firestore rolePermissions docs are saved */
  const ROLE_DEFAULTS = {
    guest: (() => {
      const o = {};
      ALL_KEYS.forEach(k => { o[k] = k === 'games' || GAME_KEYS.includes(k); });
      return o;
    })(),
    user: (() => {
      const o = {};
      ALL_KEYS.forEach(k => { o[k] = !['manga', 'anime'].includes(k); });
      return o;
    })(),
    admin: (() => {
      const o = {};
      ALL_KEYS.forEach(k => { o[k] = true; });
      return o;
    })()
  };

  const VIEW_PERM_MAP = {
    home: 'study', quiz: 'study', 'daily-quiz': 'study', result: 'study', review: 'study',
    overview: 'tracker', proj: 'tracker', projects: 'tracker', tracker: 'tracker', 'ov-detail': 'tracker', edit: 'tracker',
    files: 'files', obsidian: 'files',
    note: 'notes', timetable: 'notes',
    story: 'ai', noema: 'ai',
    manga: 'manga',
    'anime-watch': 'anime',
    ksing: 'ksing', karaoke: 'ksing', rhythm: 'rhythm',
    games: 'games',
    'anime-play': 'animequiz', guess: 'animequiz', webquiz: 'animequiz',
    tcg: 'tcg',
    chess: 'chess', chess3d: 'chess',
    jutsu: 'jutsu',
    fog: 'fog',
    booth: 'booth', dance: 'dance', 'ice-breaker': 'icebreaker',
    puzzles: 'puzzles', 'board-games': 'puzzles', sports: 'puzzles',
    lang: 'lang', guitar: 'guitar', piano: 'piano', mrt: 'map',
    courts: 'courts', read: 'read', news: 'news', learn: 'learn',
    analytics: 'analytics',
    friends: 'friends',
    leaderboard: 'leaderboard'
  };
  /* Puzzles, K Sing and Rhythm share one page, so look at which one is open. */
  const viewKey = v => v === 'arcade' ? VIEW_PERM_MAP[window.permState?.().arcade] || 'puzzles' : VIEW_PERM_MAP[v];

  /* ---------- Live Role + User Permission Guard ---------- */
  const LIVE = {
    uid: '',
    userDoc: null,
    /* the last guest settings seen on this device, so guest pages do not change while the live ones load */
    roles: { guest: (() => { try { return JSON.parse(localStorage.getItem('rq-guest-perms')) || null; } catch { return null; } })(), user: null, admin: null },
    waiting: 0, // role and account settings still loading
    guestSeen: !!localStorage.getItem('rq-guest-perms'), // guest settings known on this device
    unsubs: []
  };

  const isSuper = () => typeof accountRole === 'function' && accountRole() === 'superadmin';
  const isAdminRole = () => typeof accountRole === 'function' && accountRole() === 'admin';
  const isGuestNow = () => {
    try { return !window.SY?.user || !!window.SY.user.isAnonymous; } catch { return true; }
  };

  const roleVal = (role, key) => roleOn(role, LIVE.roles[role], key);

  /* guests: wait for the guest settings once (max 3 s) so game tiles do not swap after drawing */
  setTimeout(() => { if (!LIVE.guestSeen) { LIVE.guestSeen = true; permsChanged(); } }, 3000);
  window.guestPermsReady = () => LIVE.guestSeen;

  window.isUserSuspended = function isUserSuspended() {
    if (isSuper()) return false;
    return LIVE.userDoc?.suspended === true;
  };

  window.hasPerm = function hasPerm(key) {
    if (isSuper()) return true;
    if (LIVE.userDoc?.suspended === true) return false;
    if (!key) return true;

    const evalKey = k => {
      const gOn = roleVal('guest', k);
      if (isGuestNow()) return gOn;
      /* Manga and Anime are given person by person (Media access), not to every signed-in user. */
      const uOn = gOn || (MEDIA_KEYS.includes(k) ? !isAdminRole() && !!window.permState?.().media : roleVal('user', k));
      if (isAdminRole()) {
        // Admins ALWAYS keep anything Guest or Normal User already has!
        if (uOn) return true;
        if (saved(LIVE.userDoc, k) !== undefined) return saved(LIVE.userDoc, k);
        return roleVal('admin', k);
      }
      // Normal signed-in user: per-user override wins if explicitly set, else Guest ∪ User role
      if (saved(LIVE.userDoc, k) !== undefined) return saved(LIVE.userDoc, k);
      return uOn;
    };

    if (GAME_KEYS.includes(key) && !evalKey('games')) return false;
    return evalKey(key);
  };

  window.canAccessView = function canAccessView(viewId) {
    if (isSuper()) return true;
    if (window.isUserSuspended()) return ['signin', 'profile', 'help'].includes(viewId);
    const key = viewKey(viewId);
    return key ? window.hasPerm(key) : true;
  };

  /* ---------- Tabs inside a page (owner asked, 28 Dec 2026) ----------
     Each tab is named page/tab-name. A tab is hidden when the person's account setting, or else their role, says false.
     The super admin always sees every tab, and opening a page lists its tabs for the Permissions page (this device only). */
  const TAB_SEEN = 'rq-perm-tabs';
  const TAB_SEED = { analytics: { n: 'Analytics', t: { 'music-videos': 'Music & videos', ai: 'AI', 'ideas-safety': 'Ideas & safety', 'storage-health': 'Storage & health' } } };
  const tabSlug = s => String(s || '').replace(/\s+\d[\d,.]*\s*$/, '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  const tabLabel = b => String(b.textContent || '').replace(/\s+/g, ' ').replace(/\s+\d[\d,.]*\s*$/, '').trim().slice(0, 40);
  const tabPage = () => { try { const s = window.permState(); return s.view === 'arcade' ? s.arcade : s.view; } catch { return ''; } };
  function tabOff(key) {
    if (isSuper()) return false;
    const u = LIVE.userDoc?.tabs; if (u && typeof u[key] === 'boolean') return !u[key];
    const role = isGuestNow() ? 'guest' : isAdminRole() ? 'admin' : 'user';
    return LIVE.roles[role]?.tabs?.[key] === false;
  }
  window.tabAllowed = key => !tabOff(key);
  function seenTabs() { try { return JSON.parse(localStorage.getItem(TAB_SEEN)) || {}; } catch { return {}; } }
  function guardTabs() {
    const page = tabPage(); if (!page || ['admin', 'gate', 'boot', 'entertainment'].includes(page)) return;
    const bars = document.querySelectorAll('#app .set-tabs, #app [role=tablist]'); if (!bars.length) return;
    const record = isSuper(), seen = record ? seenTabs() : null; let changed = false;
    for (const bar of bars) {
      if (bar.closest('#adm-perm-host')) continue;
      const btns = [...bar.children].filter(b => b.matches('button,[role=tab],a'));
      let fix = null;
      for (const b of btns) {
        const label = tabLabel(b), slug = tabSlug(label); if (!slug) continue;
        const key = page + '/' + slug;
        if (record) { const pg = seen[page] || (seen[page] = { n: (document.querySelector('#app h2')?.textContent || page).trim().slice(0, 40), t: {} }); if (pg.t[slug] !== label) { pg.t[slug] = label; changed = true; } }
        const off = tabOff(key);
        if (off !== !!b.dataset.permHid) { if (off) { b.dataset.permHid = '1'; b.style.setProperty('display', 'none', 'important'); } else { delete b.dataset.permHid; b.style.removeProperty('display'); } }
        if (off && (b.classList.contains('on') || b.getAttribute('aria-selected') === 'true' || b.getAttribute('aria-pressed') === 'true')) fix = bar;
      }
      if (fix) { const first = btns.find(b => !b.dataset.permHid); if (first && !first.dataset.permClicked) { first.dataset.permClicked = '1'; setTimeout(() => first.click(), 0); } }
    }
    if (changed) try { localStorage.setItem(TAB_SEEN, JSON.stringify(seen)); } catch {}
  }
  let tabQueued = false;
  const queueTabs = () => { if (tabQueued) return; tabQueued = true; requestAnimationFrame(() => { tabQueued = false; try { guardTabs(); } catch {} }); };
  const startTabWatch = () => { const app = document.getElementById('app'); if (!app) return setTimeout(startTabWatch, 500); new MutationObserver(queueTabs).observe(app, { childList: true, subtree: true }); queueTabs(); };
  startTabWatch();

  window.renderPermBlocked = function renderPermBlocked() {
    const root = document.getElementById('app');
    if (!root) return;
    if (root.querySelector('[data-perm-blocked]')) return; // already showing
    const susp = window.isUserSuspended(), guest = isGuestNow();
    if (!susp && document.documentElement.dataset.design === 'new') { // the page keeps its name and a way back
      const name = window.permState?.().name || 'This page';
      root.innerHTML = `<div class="dashboard-head"><button type="button" class="backbtn" data-a="nav:start" title="Back to Home" aria-label="Back to Home"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>${name}</h2></div>
      <section class="zone" data-perm-blocked style="max-width:560px"><h3>${guest ? `Sign in to use ${name}` : `${name} is off for your account`}</h3>
        <p class="mut" style="margin:8px 0 14px">${guest ? 'It is free with a Google account. Games work without one.' : 'Ask the person who runs LockInLah to turn it on.'}</p>
        ${guest ? '<button type="button" class="btn" data-a="see-login">Sign in</button>' : ''}</section>`;
      window.updateNavigation?.();
      return;
    }
    root.innerHTML = `<section class="card" data-perm-blocked style="max-width:460px;margin:48px auto;padding:24px;text-align:center;display:grid;gap:12px;justify-items:center">
      <div style="font-size:38px">${susp ? '⛔' : '🔒'}</div>
      <h2 style="margin:0">${susp ? 'Account Restricted' : 'Access Restricted'}</h2>
      <p class="mut" style="margin:0;font-size:13.5px">${susp
        ? 'Your account has been restricted by the site admin.'
        : guest ? 'Sign in to use this feature.' : 'This feature is not enabled for your account role.'}</p>
      ${susp ? '' : `<button type="button" class="btn" data-a="${guest ? 'see-login' : 'nav:profile'}" style="min-height:38px;padding:6px 18px">${guest ? 'Sign in' : 'Go to Profile'}</button>`}
    </section>`;
  };

  window.enforceCurrentViewPerm = function enforceCurrentViewPerm() {
    if (isSuper()) return;
    const v = window.permState?.().view || '';
    if (v && !LIVE.waiting && !window.canAccessView(v)) window.renderPermBlocked();
    const aiBtn = document.querySelector('[data-a="ask-open"], #ask-fab');
    if (aiBtn) aiBtn.style.display = window.hasPerm('ai') ? '' : 'none';
  };

  /* A switch changed: redraw the menu and the game lists, which only show what is allowed. */
  function permsChanged() {
    try {
      const { view: v, editing } = window.permState();
      if (isGuestNow() && typeof navRender === 'function') navRender();
      if (!editing) {
        if (v === 'games' && typeof gamesPage === 'function') gamesPage();
        else if (v === 'fun' && typeof funOverviewPage === 'function') funOverviewPage();
        else if (v === 'entertainment' && typeof funFolderPage === 'function') funFolderPage();
        else if (v === 'gate' && typeof gateTiles === 'function') { const g = document.querySelector('.auth-game-grid'); if (g) g.innerHTML = gateTiles(); }
      }
    } catch {}
    window.enforceCurrentViewPerm();
    queueTabs();
  }

  /* Counts one setting still loading; the returned function counts it as arrived, once. */
  function arrived() {
    const run = LIVE.run;
    let open = true;
    LIVE.waiting++;
    return () => { if (open && run === LIVE.run) LIVE.waiting--; open = false; };
  }

  function watchRoles() {
    if (!window.SY?.db || !window.SY?.fs) return;
    for (const r of isGuestNow() ? ['guest'] : ['guest', 'user', 'admin']) {
      try {
        const done = arrived();
        const u = window.SY.fs.onSnapshot(window.SY.fs.doc(window.SY.db, 'rolePermissions', r), snap => {
          done();
          LIVE.roles[r] = snap.exists() ? snap.data() : null;
          if (r === 'guest') LIVE.guestSeen = true;
          if (r === 'guest') try { localStorage.setItem('rq-guest-perms', JSON.stringify({ ...Object.fromEntries(Object.entries(LIVE.roles.guest || {}).filter(([, v]) => typeof v === 'boolean')), ...(LIVE.roles.guest?.tabs ? { tabs: LIVE.roles.guest.tabs } : {}) })); } catch {}
          permsChanged();
        }, done);
        LIVE.unsubs.push(u);
      } catch {}
    }
  }

  window.initUserPermGuard = function initUserPermGuard(user) {
    LIVE.unsubs.forEach(fn => { try { fn(); } catch {} });
    LIVE.unsubs = [];
    LIVE.run = {}; LIVE.waiting = 0; LIVE.userDoc = null;
    watchRoles();
    if (!user || user.isAnonymous || !window.SY?.db || !window.SY?.fs) {
      LIVE.uid = ''; LIVE.userDoc = null;
      return;
    }
    LIVE.uid = user.uid;
    try {
      const done = arrived();
      const u = window.SY.fs.onSnapshot(window.SY.fs.doc(window.SY.db, 'userPermissions', user.uid), snap => {
        if (LIVE.uid !== user.uid) return;
        done();
        LIVE.userDoc = snap.exists() ? snap.data() : null;
        permsChanged();
      }, done);
      LIVE.unsubs.push(u);
    } catch {}
  };

  /* ---------- Super-Admin Permissions UI ---------- */
  const UI = {
    tab: 'guest',     // 'guest' | 'user' | 'admin' | 'specific'
    loaded: false,
    loading: false,
    saving: false,
    roles: { guest: null, user: null, admin: null },
    byUid: {},
    selUid: '',
    draft: null,
    msg: '',
    err: ''
  };

  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  function getEffectiveRoleMap(role) {
    const src = UI.roles[role];
    const m = {};
    for (const k of ALL_KEYS) {
      m[k] = roleOn(role, src, k);
    }
    return m;
  }

  /* Returns 'Guest' or 'User' if this key is inherited & locked ON by a lower role */
  function inheritedFrom(tab, key, selIsAdmin) {
    const gMap = getEffectiveRoleMap('guest');
    const uMap = getEffectiveRoleMap('user');
    if (tab === 'user') return gMap[key] ? 'Guest' : '';
    if (MEDIA_KEYS.includes(key)) return '';
    if (tab === 'admin') return gMap[key] ? 'Guest' : uMap[key] ? 'User' : '';
    if (tab === 'specific' && selIsAdmin) return gMap[key] ? 'Guest' : uMap[key] ? 'User' : '';
    return '';
  }

  function buildDraftForTab() {
    if (UI.tab === 'guest' || UI.tab === 'user' || UI.tab === 'admin') {
      return { ...getEffectiveRoleMap(UI.tab), tabs: { ...(UI.roles[UI.tab]?.tabs || {}) } };
    }
    const raw = UI.byUid[UI.selUid];
    const base = getEffectiveRoleMap('user');
    const d = { suspended: raw?.suspended === true, tabs: { ...(raw?.tabs || {}) } };
    for (const k of ALL_KEYS) {
      d[k] = saved(raw, k) ?? (MEDIA_KEYS.includes(k) ? !!window.ADM?.viewers?.has(UI.selUid) : base[k]);
    }
    return d;
  }

  async function loadAllPermissions() {
    if (UI.loading || !window.SY?.db || !window.SY?.fs) return;
    UI.loading = true; UI.err = ''; rerender();
    try {
      const [gSnap, uSnap, aSnap, usersSnap] = await Promise.all([
        window.SY.fs.getDoc(window.SY.fs.doc(window.SY.db, 'rolePermissions', 'guest')),
        window.SY.fs.getDoc(window.SY.fs.doc(window.SY.db, 'rolePermissions', 'user')),
        window.SY.fs.getDoc(window.SY.fs.doc(window.SY.db, 'rolePermissions', 'admin')),
        window.SY.fs.getDocs(window.SY.fs.collection(window.SY.db, 'userPermissions'))
      ]);
      UI.roles.guest = gSnap.exists() ? gSnap.data() : null;
      UI.roles.user  = uSnap.exists() ? uSnap.data() : null;
      UI.roles.admin = aSnap.exists() ? aSnap.data() : null;
      const map = {};
      usersSnap.forEach(d => { map[d.id] = d.data(); });
      UI.byUid = map;
      UI.loaded = true;
      UI.draft = buildDraftForTab();
    } catch (e) {
      UI.err = e?.code === 'permission-denied'
        ? 'Publish the updated firestore.rules in Firebase Console to enable Role Permissions.'
        : (e?.message || 'Could not load permissions.');
    } finally {
      UI.loading = false;
      rerender();
    }
  }

  /* The server only accepts switch names its rules know. Until the rules are updated, save without the newer ones. */
  async function writePerms(path, id, payload) {
    const ref = window.SY.fs.doc(window.SY.db, path, id);
    try { await window.SY.fs.setDoc(ref, payload); return payload; }
    catch (e) {
      if (e?.code !== 'permission-denied') throw e;
      if ('tabs' in payload) {
        const { tabs, ...rest } = payload;
        try { await window.SY.fs.setDoc(ref, rest); UI.err = 'Saved, except the tab switches. Those need the updated firestore.rules published in Firebase.'; return rest; }
        catch (e1) { if (e1?.code !== 'permission-denied') throw e1; payload = rest; }
      }
      const withoutNew = Object.fromEntries(Object.entries(payload).filter(([k]) => !NEW_PERM_KEYS.includes(k)));
      try {
        await window.SY.fs.setDoc(ref, withoutNew);
        UI.err = 'Saved, except Photo Booth, Dance, Ice Breaker, Piano, Court Finder, Bible, News and Learn Something New. Those need the updated firestore.rules published in Firebase.';
        return withoutNew;
      } catch (e2) {
        if (e2?.code !== 'permission-denied') throw e2;
        const older = Object.fromEntries(Object.entries(payload).filter(([k]) => !(k in OLDER)));
        await window.SY.fs.setDoc(ref, older);
        UI.err = 'Saved, except newer switches (Photo Booth, Dance, Ice Breaker, Piano, Court Finder, Bible, News, Learn, Anime Quiz, Rhythm, Languages, Guitar and Direction Map). Those need the updated firestore.rules published in Firebase.';
        return older;
      }
    }
  }

  async function saveCurrentTab() {
    if (!UI.draft || UI.saving || !window.SY?.db || !window.SY?.fs || !window.SY?.user) return;
    UI.saving = true; UI.msg = ''; UI.err = ''; rerender();
    try {
      const payload = { updatedAt: Date.now(), by: window.SY.user.uid };
      const selIsAdmin = UI.tab === 'specific' && !!window.ADM?.admins?.has(UI.selUid);
      for (const k of ALL_KEYS) {
        const inh = inheritedFrom(UI.tab, k, selIsAdmin);
        payload[k] = UI.tab === 'guest' && !GUEST_KEYS.includes(k) ? false : inh ? true : !!UI.draft[k];
      }
      const tabs = Object.fromEntries(Object.entries(UI.draft.tabs || {}).filter(([k, v]) => typeof v === 'boolean' && (UI.tab === 'specific' || v === false) && /^[a-z0-9-]{1,30}\/[a-z0-9-]{1,40}$/.test(k)).slice(0, 300));
      if (Object.keys(tabs).length) payload.tabs = tabs;
      payload.tools = payload.lang || payload.guitar || payload.piano || payload.map || payload.courts || payload.read || payload.news || payload.learn;
      if (UI.tab === 'specific') {
        if (!UI.selUid) return;
        payload.suspended = !!UI.draft.suspended;
        UI.byUid[UI.selUid] = await writePerms('userPermissions', UI.selUid, payload);
        if (!UI.err) UI.msg = 'User permissions saved & applied live!';
      } else {
        UI.roles[UI.tab] = await writePerms('rolePermissions', UI.tab, payload);
        if (!UI.err) UI.msg = `${UI.tab === 'guest' ? 'Guest' : UI.tab === 'user' ? 'Normal User' : 'Admin'} permissions saved & applied live!`;
      }
    } catch (e) {
      UI.err = e?.code === 'permission-denied'
        ? 'Permission denied — publish the updated firestore.rules first.'
        : ('Save failed: ' + (e?.message || e));
    } finally {
      UI.saving = false;
      if (!UI.msg && UI.err.startsWith('Saved')) UI.draft = buildDraftForTab();
      rerender();
    }
  }

  async function resetCurrentTab() {
    if (UI.saving || !window.SY?.db || !window.SY?.fs) return;
    UI.saving = true; UI.msg = ''; UI.err = ''; rerender();
    try {
      if (UI.tab === 'specific' && UI.selUid) {
        await window.SY.fs.deleteDoc(window.SY.fs.doc(window.SY.db, 'userPermissions', UI.selUid));
        delete UI.byUid[UI.selUid];
      } else if (UI.tab !== 'specific') {
        await window.SY.fs.deleteDoc(window.SY.fs.doc(window.SY.db, 'rolePermissions', UI.tab));
        UI.roles[UI.tab] = null;
      }
      UI.draft = buildDraftForTab();
      UI.msg = 'Reset to defaults.';
    } catch (e) {
      UI.err = e?.message || 'Could not reset.';
    } finally {
      UI.saving = false;
      rerender();
    }
  }

  function rerender() {
    const host = document.getElementById('adm-perm-host');
    if (host) window.mountAdminPermissions(host);
  }

  window.adminPermissionsPanel = function adminPermissionsPanel() {
    return `<div id="adm-perm-host"></div>`;
  };

  window.mountAdminPermissions = function mountAdminPermissions(host) {
    const el = host || document.getElementById('adm-perm-host');
    if (!el) return;
    if (!isSuper()) { el.innerHTML = `<p class="mut">Super admin only.</p>`; return; }
    if (!UI.loaded && !UI.loading) void loadAllPermissions();

    const me = window.SY?.user?.uid || '';
    const rows = (Array.isArray(window.ADM?.rows) ? window.ADM.rows : []).filter(r => r && r.uid && r.uid !== me);
    if (UI.tab === 'specific' && !UI.selUid && rows.length) UI.selUid = rows[0].uid;
    if (!UI.draft) UI.draft = buildDraftForTab();
    const selUser = rows.find(r => r.uid === UI.selUid) || null;
    const selIsAdmin = UI.tab === 'specific' && selUser && !!window.ADM?.admins?.has(selUser.uid);
    const selEmail = selUser ? (typeof maskEmail === 'function' ? maskEmail(selUser.email) : String(selUser.email || '')) : '';
    const selMs = selUser?.lastSeen?.toMillis?.() || 0;
    const selSeen = selMs ? (Date.now() - selMs < 5 * 60000 ? 'Online now' : 'Last seen ' + new Date(selMs).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })) : '';
    const selMeta = [selEmail, selSeen].filter(Boolean).join(' · ');

    const roleNote = UI.tab === 'guest'
      ? 'For people who have not signed in. Only features that work without an account are listed.'
      : UI.tab === 'user'
        ? 'Applies to all signed-in users. Features enabled for Guest are inherited automatically. Manga and Anime are given per person in Specific User.'
        : UI.tab === 'admin'
          ? 'Extra access for Admins. Features already enabled for Guest or Normal User cannot be restricted here.'
          : selUser
            ? (selIsAdmin ? 'Admin override — features enabled for Guest/Normal User stay locked ON.' : 'Custom override for this specific account.')
            : 'No other accounts registered yet.';

    el.innerHTML = `<div style="display:grid;gap:12px">
      <div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <div class="project-strip" role="tablist" aria-label="Permission levels" style="width:fit-content">
          <button type="button" class="chip${UI.tab === 'guest' ? ' on' : ''}" data-perm-tab="guest">Guest</button>
          <button type="button" class="chip${UI.tab === 'user' ? ' on' : ''}" data-perm-tab="user">Normal User</button>
          <button type="button" class="chip${UI.tab === 'admin' ? ' on' : ''}" data-perm-tab="admin">Admin</button>
          <button type="button" class="chip${UI.tab === 'specific' ? ' on' : ''}" data-perm-tab="specific">Specific User</button>
        </div>
        <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
          ${(UI.tab !== 'specific' || selUser) ? `<button type="button" class="btn alt" id="perm-reset" style="min-height:32px;padding:3px 11px;font-size:12px"${UI.saving ? ' disabled' : ''}>Reset</button>
          <button type="button" class="btn" id="perm-save" style="min-height:32px;padding:3px 15px;font-size:12.5px"${UI.saving ? ' disabled' : ''}>${UI.saving ? 'Saving…' : 'Save'}</button>` : ''}
          <button type="button" class="chip" id="perm-reload" style="min-height:32px;padding:3px 10px;font-size:12px" title="Reload"${UI.loading ? ' disabled' : ''}>${UI.loading ? '…' : '↻'}</button>
        </div>
      </div>

      <p class="mut" style="margin:-4px 0 0;font-size:12px">${esc(roleNote)}</p>
      ${(UI.tab !== 'specific' || selUser) ? `<label class="row" style="gap:8px;align-items:center;padding:6px 12px;border-radius:12px;border:1px solid var(--line);background:var(--bg);max-width:420px"><span aria-hidden="true" style="display:inline-flex;color:var(--mut)"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span><input id="perm-q" type="search" placeholder="Search features" aria-label="Search features" autocomplete="off" value="${esc(UI.q || '')}" style="flex:1;border:0;background:transparent;min-height:30px;padding:0;outline:none"></label>
      <p class="mut" id="perm-none" hidden style="margin:0;font-size:12.5px">No feature matches.</p>` : ''}

      ${UI.err ? `<div style="padding:9px 12px;border-radius:10px;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.4);color:#f87171;font-size:12.5px">${esc(UI.err)}</div>` : ''}
      ${UI.msg ? `<div style="padding:9px 12px;border-radius:10px;background:color-mix(in srgb,var(--ok) 12%,var(--bg));border:1px solid color-mix(in srgb,var(--ok) 45%,var(--line));color:var(--ok);font-size:12.5px">${esc(UI.msg)}</div>` : ''}

      ${UI.tab === 'specific' && rows.length ? `<div style="padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--bg);display:grid;gap:8px">
        <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
            <span class="mut" style="font-size:12px;font-weight:600">Account:</span>
            ${rows.map(r => {
              const isA = !!window.ADM?.admins?.has(r.uid);
              const susp = UI.byUid[r.uid]?.suspended === true;
              return `<button type="button" class="chip${r.uid === UI.selUid ? ' on' : ''}" data-perm-uid="${esc(r.uid)}" style="min-height:28px;padding:2px 10px;font-size:12px">${esc(r.name || 'Unnamed')}${isA ? ' (Admin)' : ''}${susp ? ' · Locked' : ''}</button>`;
            }).join('')}
          </div>
          ${selUser ? `<div class="row" style="gap:8px;align-items:center">
            <span style="font-size:12px;font-weight:700;color:${UI.draft.suspended ? '#f87171' : 'var(--ink)'}">⛔ Suspend</span>
            <button type="button" class="adm-switch ${UI.draft.suspended ? 'on' : ''}" role="switch" aria-checked="${!!UI.draft.suspended}" data-perm-tog="suspended" style="transform:scale(.88)"><i></i></button>
          </div>` : ''}
        </div>
        ${selUser && selMeta ? `<div class="mut" style="font-size:11.5px;padding-top:4px;border-top:1px solid var(--line)">${esc(selMeta)}</div>` : ''}
      </div>` : ''}

      ${(UI.tab !== 'specific' || selUser) ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(245px,1fr));gap:10px;align-items:start;opacity:${UI.tab === 'specific' && UI.draft.suspended ? '.45' : '1'}">
        ${PERM_GROUPS.map(g => UI.tab === 'guest' ? { ...g, items: g.items.filter(i => i.guest) } : UI.tab === 'user' ? { ...g, items: g.items.filter(i => !i.media) } : g).filter(g => g.items.length).map(grp => `<div data-perm-grp style="padding:11px 12px;border-radius:13px;border:1px solid var(--line);background:var(--bg);display:grid;gap:6px">
          <div class="row" style="justify-content:space-between;align-items:center;gap:6px;padding-bottom:5px;border-bottom:1px solid var(--line)">
            <b style="font-size:13px">${esc(grp.title)}</b>
            ${grp.server ? `<span class="tag" style="font-size:10px;border-color:#4ade80;color:#4ade80">🔒 Server</span>` : `<span class="tag" style="font-size:10px;color:var(--mut)">App</span>`}
          </div>
          <div style="display:grid;gap:4px">
            ${grp.items.map(it => {
              const inh = inheritedFrom(UI.tab, it.key, selIsAdmin);
                            const noHub = GAME_KEYS.includes(it.key) && !UI.draft.games && !inheritedFrom(UI.tab, 'games', selIsAdmin);
              const on = inh ? true : !noHub && !!UI.draft[it.key];
              const dis = !!inh || noHub || (UI.tab === 'specific' && UI.draft.suspended);
              return `<div class="row" data-perm-row="${esc((it.label + ' ' + (it.desc || '') + ' ' + grp.title).toLowerCase())}" style="justify-content:space-between;align-items:center;gap:6px;padding:3px 2px" title="${esc(inh ? `Inherited from ${inh} — cannot restrict below ${inh}` : noHub ? 'Turn on Games Hub first' : it.media ? it.desc + '. The account also needs Media access in Members.' : it.desc)}">
                <div class="row" style="gap:6px;align-items:center;min-width:0;flex-wrap:wrap">
                  <span style="font-size:12.5px;font-weight:600">${esc(it.label)}</span>
                  ${inh ? `<span class="tag" style="font-size:9.5px;padding:1px 6px;color:var(--mut)">From ${inh}</span>` : ''}
                  ${it.media && UI.tab === 'specific' && !selIsAdmin && !window.ADM?.viewers?.has(UI.selUid) ? '<span class="tag" style="font-size:9.5px;padding:1px 6px;color:var(--mut)">Needs Media access</span>' : ''}
                </div>
                <button type="button" class="adm-switch ${on ? 'on' : ''}" role="switch" aria-checked="${on}" aria-label="${esc(it.label)}" data-perm-tog="${it.key}"${dis ? ' disabled style="opacity:.55;cursor:not-allowed;transform:scale(.86);transform-origin:right center"' : ' style="transform:scale(.86);transform-origin:right center"'}><i></i></button>
              </div>`;
            }).join('')}
          </div>
        </div>`).join('')}
      </div>
      ${(() => {
        const reg = { ...TAB_SEED, ...seenTabs() }, pages = Object.entries(reg).filter(([, v]) => v && v.t && Object.keys(v.t).length).sort((a, b) => a[1].n.localeCompare(b[1].n));
        const roleTabs = UI.tab === 'specific' ? (UI.roles[window.ADM?.admins?.has(UI.selUid) ? 'admin' : 'user']?.tabs || {}) : {};
        return `<div data-perm-grp style="padding:11px 12px;border-radius:13px;border:1px solid var(--line);background:var(--bg);display:grid;gap:8px">
          <div class="row" style="justify-content:space-between;align-items:center;gap:6px;padding-bottom:5px;border-bottom:1px solid var(--line)"><b style="font-size:13px">Tabs inside pages</b><span class="tag" style="font-size:10px;color:var(--mut)">App</span></div>
          <p class="mut" style="margin:0;font-size:11.5px">Tap a tab to hide or show it. Open a page once on this device to list its tabs here.</p>
          ${pages.map(([pg, v]) => `<div data-perm-row="${esc((v.n + ' ' + Object.values(v.t).join(' ')).toLowerCase())}" style="display:grid;gap:5px;padding:4px 0;border-top:1px solid var(--line)"><span style="font-size:12.5px;font-weight:700">${esc(v.n)}</span><div class="row" style="gap:6px;flex-wrap:wrap">${Object.entries(v.t).map(([slug, label]) => { const k = pg + '/' + slug, d = UI.draft.tabs?.[k], on = typeof d === 'boolean' ? d : roleTabs[k] !== false; return `<button type="button" class="chip${on ? ' on' : ''}" data-perm-tabtog="${esc(k)}" aria-pressed="${on}" style="min-height:28px;padding:2px 10px;font-size:12px"${UI.tab === 'specific' && UI.draft.suspended ? ' disabled' : ''}>${on ? '' : '<s>'}${esc(label)}${on ? '' : '</s>'}</button>`; }).join('')}</div></div>`).join('') || '<p class="mut" style="margin:0;font-size:12px">No pages with tabs seen yet.</p>'}
        </div>`;
      })()}` : ''}
    </div>`;

    /* search filters the rows in place, so typing keeps the focus */
    const permFilter = () => {
      const q = String(UI.q || '').trim().toLowerCase(); let any = false;
      el.querySelectorAll('[data-perm-grp]').forEach(g => {
        const head = g.querySelector('b')?.textContent.toLowerCase() || '';
        let shown = 0;
        g.querySelectorAll('[data-perm-row]').forEach(r => { const ok = !q || head.includes(q) || r.dataset.permRow.includes(q); r.hidden = !ok; if (ok) shown++; });
        g.hidden = !shown; if (shown) any = true;
      });
      const none = el.querySelector('#perm-none'); if (none) none.hidden = any || !q;
    };
    const qIn = el.querySelector('#perm-q');
    if (qIn) qIn.addEventListener('input', () => { UI.q = qIn.value; permFilter(); });
    permFilter();
    el.querySelector('#perm-reload')?.addEventListener('click', () => { UI.loaded = false; void loadAllPermissions(); });
    el.querySelectorAll('[data-perm-tab]').forEach(b => b.addEventListener('click', () => {
      UI.tab = b.dataset.permTab;
      if (UI.tab === 'specific' && !UI.selUid && rows.length) UI.selUid = rows[0].uid;
      UI.draft = buildDraftForTab();
      UI.msg = ''; UI.err = '';
      rerender();
    }));
    el.querySelectorAll('[data-perm-uid]').forEach(b => b.addEventListener('click', () => {
      UI.selUid = b.dataset.permUid;
      UI.draft = buildDraftForTab();
      UI.msg = ''; UI.err = '';
      rerender();
    }));
    el.querySelectorAll('[data-perm-tog]').forEach(b => b.addEventListener('click', () => {
      if (b.disabled) return;
      const k = b.dataset.permTog;
      if (!UI.draft) return;
      UI.draft[k] = !UI.draft[k];
      UI.msg = '';
      rerender();
    }));
    el.querySelectorAll('[data-perm-tabtog]').forEach(b => b.addEventListener('click', () => {
      if (b.disabled || !UI.draft) return;
      const k = b.dataset.permTabtog; UI.draft.tabs = UI.draft.tabs || {};
      UI.draft.tabs[k] = b.getAttribute('aria-pressed') !== 'true';
      UI.msg = ''; rerender();
    }));
    el.querySelector('#perm-save')?.addEventListener('click', () => void saveCurrentTab());
    el.querySelector('#perm-reset')?.addEventListener('click', () => {
      window.showModal('Reset these permissions?', 'This tab goes back to its default settings.', 'Reset', () => void resetCurrentTab(), true);
    });
  };
})();
