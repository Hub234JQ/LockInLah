/* LockInLah — Super-Admin User Permissions Manager & Real-Time Enforcement Guard */
(function () {
  const PERM_GROUPS = [
    {
      title: 'Social & Cloud',
      server: true,
      desc: 'Enforced server-side in Firestore Security Rules — cannot be bypassed from DevTools.',
      items: [
        { key: 'friends',     label: 'Friends & Chat',        desc: 'Add friends, friend codes, and private chat' },
        { key: 'multiplayer', label: 'Online Multiplayer',    desc: 'Create or join online Chess, Pocket TCG & Live Quiz rooms' },
        { key: 'leaderboard', label: 'Leaderboards',          desc: 'Post scores to Sprint, Coins, Anime & Song leaderboards' },
        { key: 'feedback',    label: 'Submit Feedback',       desc: 'Send bug reports and feature suggestions' }
      ]
    },
    {
      title: 'Study & Productivity',
      server: false,
      desc: 'Controls access to study pages and AI tools.',
      items: [
        { key: 'study',   label: 'Quiz & Daily 5-Min',  desc: 'Practice quizzes, Daily Quiz & Unlimited mode' },
        { key: 'tracker', label: 'Projects & Tracker',  desc: 'Project overview, Tracker & checklists' },
        { key: 'files',   label: 'Files & Obsidian',    desc: 'Local notes, PDFs & linked folders' },
        { key: 'notes',   label: 'Notes & Timetable',   desc: 'Quick notes, reminders & semester timetable' },
        { key: 'ai',      label: 'AI Chat & Voice',     desc: 'Floating AI assistant and voice mode' }
      ]
    },
    {
      title: 'Entertainment & Media',
      server: false,
      desc: 'Controls Manga, Anime Watch & K-Sing.',
      items: [
        { key: 'manga', label: 'Manga Reader',     desc: 'Browse and read manga' },
        { key: 'anime', label: 'Anime Watch',      desc: 'Anime catalog, trailers & player' },
        { key: 'ksing', label: 'K-Sing & Rhythm',  desc: 'Karaoke, lyrics & 4-lane Rhythm game' }
      ]
    },
    {
      title: 'Games',
      server: false,
      desc: 'Turn off Games Hub or individual games.',
      items: [
        { key: 'games',   label: 'Games Hub (Master)', desc: 'Master switch for the Games section' },
        { key: 'tcg',     label: 'Pocket TCG',         desc: 'Booster packs, deck builder & TCG battle' },
        { key: 'chess',   label: 'Chess (2D/3D/4D)',   desc: 'Classic, 3D & 4D multiverse chess' },
        { key: 'jutsu',   label: 'Anime Jutsu Cam',    desc: 'Hand-tracking anime VFX & face filter' },
        { key: 'fog',     label: 'Fog Mirror',         desc: 'Frosted glass mirror drawing game' },
        { key: 'puzzles', label: 'Puzzles',            desc: 'Sudoku, Mines & Block Drop' }
      ]
    },
    {
      title: 'Tools & Analytics',
      server: false,
      desc: 'Offline utilities and diagnostics.',
      items: [
        { key: 'tools',     label: 'Offline Tools', desc: 'Language Learning, Guitar & Direction Map' },
        { key: 'analytics', label: 'Analytics',     desc: 'Music, Video & Storage scanners' }
      ]
    }
  ];

  const ALL_KEYS = PERM_GROUPS.flatMap(g => g.items.map(i => i.key));

  const VIEW_PERM_MAP = {
    home: 'study', quiz: 'study', 'daily-quiz': 'study',
    overview: 'tracker', projects: 'tracker', tracker: 'tracker', 'ov-detail': 'tracker', edit: 'tracker',
    files: 'files',
    note: 'notes', timetable: 'notes',
    story: 'ai',
    manga: 'manga',
    'anime-watch': 'anime',
    karaoke: 'ksing', rhythm: 'ksing',
    games: 'games',
    tcg: 'tcg',
    chess: 'chess', chess3d: 'chess', chess4d: 'chess',
    jutsu: 'jutsu',
    fog: 'fog',
    puzzles: 'puzzles',
    lang: 'tools', guitar: 'tools', mrt: 'tools',
    analytics: 'analytics',
    friends: 'friends',
    leaderboard: 'leaderboard'
  };

  const PRESETS = {
    standard: () => {
      const o = { suspended: false };
      ALL_KEYS.forEach(k => { o[k] = true; });
      return o;
    },
    studyOnly: () => {
      const o = { suspended: false };
      ALL_KEYS.forEach(k => { o[k] = ['study', 'tracker', 'files', 'notes', 'ai', 'feedback'].includes(k); });
      return o;
    },
    noGames: () => {
      const o = { suspended: false };
      ALL_KEYS.forEach(k => { o[k] = !['games', 'tcg', 'chess', 'jutsu', 'fog', 'puzzles', 'ksing'].includes(k); });
      return o;
    },
    locked: () => {
      const o = { suspended: true };
      ALL_KEYS.forEach(k => { o[k] = false; });
      return o;
    }
  };

  /* ---------- Live Current-User Permission Guard ---------- */
  const MY_PERM = { uid: '', data: null, unsub: null };

  const isSuper = () => typeof accountRole === 'function' && accountRole() === 'superadmin';

  window.isUserSuspended = function isUserSuspended() {
    if (isSuper()) return false;
    return MY_PERM.data?.suspended === true;
  };

  window.hasPerm = function hasPerm(key) {
    if (isSuper()) return true;
    if (!MY_PERM.data) return true;
    if (MY_PERM.data.suspended === true) return false;
    if (!key) return true;
    // Individual games also respect the master `games` switch
    if (['tcg', 'chess', 'jutsu', 'fog', 'puzzles'].includes(key) && MY_PERM.data.games === false) return false;
    return MY_PERM.data[key] !== false;
  };

  window.canAccessView = function canAccessView(viewId) {
    if (isSuper()) return true;
    if (window.isUserSuspended()) return ['signin', 'profile', 'help'].includes(viewId);
    const key = VIEW_PERM_MAP[viewId];
    return key ? window.hasPerm(key) : true;
  };

  window.renderPermBlocked = function renderPermBlocked(viewId) {
    const root = document.getElementById('app');
    if (!root) return;
    const susp = window.isUserSuspended();
    root.innerHTML = `<section class="card" style="max-width:480px;margin:48px auto;padding:24px;text-align:center;display:grid;gap:12px;justify-items:center">
      <div style="font-size:38px">${susp ? '⛔' : '🔒'}</div>
      <h2 style="margin:0">${susp ? 'Account Restricted' : 'Access Restricted'}</h2>
      <p class="mut" style="margin:0;font-size:13.5px">${susp
        ? 'Your account has been temporarily restricted by the site admin. Contact the admin if you believe this is a mistake.'
        : 'This feature has been disabled for your account by the site admin.'}</p>
      ${susp ? '' : `<button type="button" class="btn" data-a="nav:profile" style="min-height:38px;padding:6px 18px">Go to Profile</button>`}
    </section>`;
  };

  window.enforceCurrentViewPerm = function enforceCurrentViewPerm() {
    if (isSuper()) return;
    const v = typeof VIEW !== 'undefined' ? VIEW : '';
    if (v && !window.canAccessView(v)) {
      window.renderPermBlocked(v);
    }
    // Hide floating AI chat bubble if AI permission is disabled
    const aiBtn = document.querySelector('[data-a="ask-open"], #ask-fab');
    if (aiBtn) aiBtn.style.display = window.hasPerm('ai') ? '' : 'none';
  };

  window.initUserPermGuard = function initUserPermGuard(user) {
    try { MY_PERM.unsub?.(); } catch {}
    MY_PERM.unsub = null;
    if (!user || user.isAnonymous || !window.SY?.db || !window.SY?.fs) {
      MY_PERM.uid = '';
      MY_PERM.data = null;
      return;
    }
    MY_PERM.uid = user.uid;
    const ref = window.SY.fs.doc(window.SY.db, 'userPermissions', user.uid);
    MY_PERM.unsub = window.SY.fs.onSnapshot(ref, snap => {
      if (MY_PERM.uid !== user.uid) return;
      MY_PERM.data = snap.exists() ? snap.data() : null;
      window.enforceCurrentViewPerm();
    }, () => {});
  };

  /* ---------- Super-Admin Permissions Editor State & UI ---------- */
  const UI = {
    loaded: false,
    loading: false,
    saving: false,
    byUid: {},      // uid -> stored Firestore doc
    selUid: '',
    draft: null,    // editable copy for selected user
    q: '',
    msg: '',
    err: ''
  };

  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  function normalizedDraft(raw) {
    const d = { suspended: raw?.suspended === true };
    for (const k of ALL_KEYS) d[k] = raw ? raw[k] !== false : true;
    return d;
  }

  function countRestricted(raw) {
    if (!raw) return 0;
    if (raw.suspended) return ALL_KEYS.length;
    return ALL_KEYS.filter(k => raw[k] === false).length;
  }

  async function loadAllPermissions() {
    if (UI.loading || !window.SY?.db || !window.SY?.fs) return;
    UI.loading = true;
    UI.err = '';
    rerender();
    try {
      const snap = await window.SY.fs.getDocs(window.SY.fs.collection(window.SY.db, 'userPermissions'));
      const map = {};
      snap.forEach(d => { map[d.id] = d.data(); });
      UI.byUid = map;
      UI.loaded = true;
      if (UI.selUid) UI.draft = normalizedDraft(UI.byUid[UI.selUid]);
    } catch (e) {
      UI.err = e?.code === 'permission-denied'
        ? 'Publish the updated firestore/firestore.rules in Firebase Console to enable User Permissions.'
        : (e?.message || 'Could not load permissions.');
    } finally {
      UI.loading = false;
      rerender();
    }
  }

  async function saveSelectedPermissions() {
    if (!UI.selUid || !UI.draft || UI.saving || !window.SY?.db || !window.SY?.fs || !window.SY?.user) return;
    UI.saving = true;
    UI.msg = '';
    UI.err = '';
    rerender();
    try {
      const payload = {
        suspended: !!UI.draft.suspended,
        updatedAt: Date.now(),
        by: window.SY.user.uid
      };
      for (const k of ALL_KEYS) payload[k] = !!UI.draft[k];
      await window.SY.fs.setDoc(window.SY.fs.doc(window.SY.db, 'userPermissions', UI.selUid), payload);
      UI.byUid[UI.selUid] = payload;
      UI.msg = 'Permissions saved & applied live!';
    } catch (e) {
      UI.err = e?.code === 'permission-denied'
        ? 'Permission denied — publish the updated firestore/firestore.rules in Firebase Console first.'
        : ('Save failed: ' + (e?.message || e));
    } finally {
      UI.saving = false;
      rerender();
    }
  }

  async function resetSelectedPermissions() {
    if (!UI.selUid || UI.saving || !window.SY?.db || !window.SY?.fs) return;
    UI.saving = true;
    UI.msg = '';
    UI.err = '';
    rerender();
    try {
      await window.SY.fs.deleteDoc(window.SY.fs.doc(window.SY.db, 'userPermissions', UI.selUid));
      delete UI.byUid[UI.selUid];
      UI.draft = normalizedDraft(null);
      UI.msg = 'Reset to default (Standard User) permissions.';
    } catch (e) {
      UI.err = e?.message || 'Could not reset permissions.';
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
    if (!isSuper()) {
      el.innerHTML = `<p class="mut">Super admin only.</p>`;
      return;
    }
    if (!UI.loaded && !UI.loading) void loadAllPermissions();

    const me = window.SY?.user?.uid || '';
    const rows = (Array.isArray(window.ADM?.rows) ? window.ADM.rows : [])
      .filter(r => r && r.uid && r.uid !== me);
    const q = UI.q.trim().toLowerCase();
    const filtered = rows.filter(r => !q || String(r.name || '').toLowerCase().includes(q) || String(r.email || '').toLowerCase().includes(q));

    if (!UI.selUid && filtered.length) {
      UI.selUid = filtered[0].uid;
      UI.draft = normalizedDraft(UI.byUid[UI.selUid]);
    }
    const selUser = rows.find(r => r.uid === UI.selUid) || null;
    if (selUser && !UI.draft) UI.draft = normalizedDraft(UI.byUid[selUser.uid]);

    el.innerHTML = `<div style="display:grid;gap:14px">
      <div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <div>
          <h3 style="margin:0 0 2px">User Permissions</h3>
          <p class="mut" style="margin:0;font-size:12.5px">Control exactly what each account can view &amp; use. Social/Cloud rules are enforced server-side in Firestore.</p>
        </div>
        <button type="button" class="chip" id="perm-reload" style="min-height:32px;padding:3px 11px;font-size:12px"${UI.loading ? ' disabled' : ''}>${UI.loading ? 'Loading…' : '↻ Reload'}</button>
      </div>

      ${UI.err ? `<div style="padding:10px 12px;border-radius:10px;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.4);color:#f87171;font-size:12.5px">${esc(UI.err)}</div>` : ''}
      ${UI.msg ? `<div style="padding:10px 12px;border-radius:10px;background:color-mix(in srgb,var(--ok) 12%,var(--bg));border:1px solid color-mix(in srgb,var(--ok) 45%,var(--line));color:var(--ok);font-size:12.5px">${esc(UI.msg)}</div>` : ''}

      <div style="display:grid;grid-template-columns:minmax(210px,260px) minmax(0,1fr);gap:14px;align-items:start" class="adm-perm-grid">
        <div style="display:grid;gap:8px;padding:10px;border-radius:14px;border:1px solid var(--line);background:var(--bg)">
          <input id="perm-q" type="search" value="${esc(UI.q)}" placeholder="Search user…" style="min-height:34px;padding:4px 10px;border-radius:9px;border:1px solid var(--line);background:var(--zone);color:var(--ink);font-size:12.5px;width:100%">
          <div style="display:grid;gap:5px;max-height:460px;overflow-y:auto">
            ${filtered.map(r => {
              const saved = UI.byUid[r.uid];
              const susp = saved?.suspended === true;
              const offCnt = countRestricted(saved);
              const isSel = r.uid === UI.selUid;
              return `<button type="button" data-perm-uid="${esc(r.uid)}" style="text-align:left;padding:9px 10px;border-radius:10px;border:1px solid ${isSel ? 'var(--co)' : 'var(--line)'};background:${isSel ? 'color-mix(in srgb,var(--co) 14%,var(--zone))' : 'var(--zone)'};color:var(--ink);cursor:pointer;display:grid;gap:3px">
                <div class="row" style="justify-content:space-between;align-items:center;gap:6px;flex-wrap:nowrap">
                  <b style="font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(r.name || 'Unnamed')}</b>
                  ${susp ? `<span class="tag" style="font-size:10px;border-color:#ef4444;color:#f87171">Locked</span>`
                    : offCnt > 0 ? `<span class="tag" style="font-size:10px;border-color:#fbbf24;color:#fbbf24">${offCnt} off</span>`
                    : `<span class="tag" style="font-size:10px;color:var(--mut)">Default</span>`}
                </div>
                <span class="mut" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(r.email || r.uid)}</span>
              </button>`;
            }).join('') || '<p class="mut" style="font-size:12px;margin:8px 4px">No other accounts found yet.</p>'}
          </div>
        </div>

        ${selUser && UI.draft ? `<div style="display:grid;gap:12px">
          <div style="padding:14px;border-radius:14px;border:1px solid var(--line);background:var(--bg);display:grid;gap:10px">
            <div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
              <div>
                <b style="font-size:16px">${esc(selUser.name || 'Unnamed')}</b>
                <div class="mut" style="font-size:12px">${esc(selUser.email || selUser.uid)}</div>
              </div>
              <div class="row" style="gap:6px;flex-wrap:wrap">
                <button type="button" class="btn alt" id="perm-reset" style="min-height:34px;padding:4px 11px;font-size:12px"${UI.saving ? ' disabled' : ''}>Reset Default</button>
                <button type="button" class="btn" id="perm-save" style="min-height:34px;padding:4px 16px;font-size:12.5px"${UI.saving ? ' disabled' : ''}>${UI.saving ? 'Saving…' : 'Save Permissions'}</button>
              </div>
            </div>

            <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center;padding-top:6px;border-top:1px solid var(--line)">
              <span class="mut" style="font-size:11.5px;margin-right:2px">Quick preset:</span>
              <button type="button" class="chip" data-perm-preset="standard" style="min-height:28px;padding:2px 10px;font-size:11.5px">Standard</button>
              <button type="button" class="chip" data-perm-preset="studyOnly" style="min-height:28px;padding:2px 10px;font-size:11.5px">Study Only</button>
              <button type="button" class="chip" data-perm-preset="noGames" style="min-height:28px;padding:2px 10px;font-size:11.5px">No Games</button>
              <button type="button" class="chip" data-perm-preset="locked" style="min-height:28px;padding:2px 10px;font-size:11.5px;color:#f87171">Lock Account</button>
            </div>
          </div>

          <div class="adm-toggle" style="border-color:${UI.draft.suspended ? '#ef4444' : 'var(--line)'};background:${UI.draft.suspended ? 'rgba(239,68,68,.1)' : 'var(--bg)'}">
            <div>
              <b style="color:${UI.draft.suspended ? '#f87171' : 'var(--ink)'}">⛔ Suspend / Lock Account <span class="tag" style="font-size:10px;margin-left:4px;border-color:#4ade80;color:#4ade80">🔒 Server</span></b>
              <span class="mut">Immediately blocks the entire app and rejects all cloud writes in Firestore.</span>
            </div>
            <button type="button" class="adm-switch ${UI.draft.suspended ? 'on' : ''}" role="switch" aria-checked="${UI.draft.suspended}" data-perm-tog="suspended"><i></i></button>
          </div>

          ${PERM_GROUPS.map(grp => `<div style="padding:12px 14px;border-radius:14px;border:1px solid var(--line);background:var(--bg);display:grid;gap:8px;opacity:${UI.draft.suspended ? '.45' : '1'}">
            <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <div class="row" style="gap:6px;align-items:center">
                <b style="font-size:13.5px">${esc(grp.title)}</b>
                ${grp.server ? `<span class="tag" style="font-size:10px;border-color:#4ade80;color:#4ade80">🔒 Server-enforced</span>` : `<span class="tag" style="font-size:10px;color:var(--mut)">App guard</span>`}
              </div>
              <span class="mut" style="font-size:11.5px">${esc(grp.desc)}</span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px">
              ${grp.items.map(it => {
                const on = !!UI.draft[it.key];
                return `<div class="adm-toggle" style="padding:9px 11px;border-radius:11px;background:var(--zone)">
                  <div style="min-width:0">
                    <b style="font-size:13px">${esc(it.label)}</b>
                    <span class="mut" style="font-size:11.5px">${esc(it.desc)}</span>
                  </div>
                  <button type="button" class="adm-switch ${on ? 'on' : ''}" role="switch" aria-checked="${on}" data-perm-tog="${it.key}"${UI.draft.suspended ? ' disabled' : ''}><i></i></button>
                </div>`;
              }).join('')}
            </div>
          </div>`).join('')}
        </div>` : `<div style="padding:24px;border-radius:14px;border:1px solid var(--line);background:var(--bg);text-align:center"><p class="mut" style="margin:0">Select an account on the left to configure permissions.</p></div>`}
      </div>
    </div>`;

    el.querySelector('#perm-reload')?.addEventListener('click', () => { UI.loaded = false; void loadAllPermissions(); });
    el.querySelector('#perm-q')?.addEventListener('input', e => {
      UI.q = e.target.value;
      rerender();
      const inp = document.getElementById('perm-q');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
    el.querySelectorAll('[data-perm-uid]').forEach(b => b.addEventListener('click', () => {
      UI.selUid = b.dataset.permUid;
      UI.draft = normalizedDraft(UI.byUid[UI.selUid]);
      UI.msg = ''; UI.err = '';
      rerender();
    }));
    el.querySelectorAll('[data-perm-preset]').forEach(b => b.addEventListener('click', () => {
      const fn = PRESETS[b.dataset.permPreset];
      if (fn) { UI.draft = fn(); UI.msg = ''; rerender(); }
    }));
    el.querySelectorAll('[data-perm-tog]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.permTog;
      if (!UI.draft) return;
      UI.draft[k] = !UI.draft[k];
      UI.msg = '';
      rerender();
    }));
    el.querySelector('#perm-save')?.addEventListener('click', () => void saveSelectedPermissions());
    el.querySelector('#perm-reset')?.addEventListener('click', () => {
      if (confirm('Reset this user back to default Standard permissions?')) void resetSelectedPermissions();
    });
  };
})();
