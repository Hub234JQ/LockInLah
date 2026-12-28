/* Revi routines: what you do often becomes a small routine Revi can offer.
   Learns on this device only, with no AI: the pages you open (and at what hour), a page you usually open after another,
   and questions you ask again and again. Something that repeats on 3 different days (or 3 separate times for a question)
   becomes a routine: a nudge card ("You usually open Quiz around 9 pm. Open it now?") or a one-tap chip in Revi and Quick Chat.
   Never learns secrets or email text. Nudges go through revi-companion.js, so quiet hours, the Nudges switch and the
   20-minute gap still apply. A routine you wave away twice is snoozed for a week.
   Settings: Revi settings → Extras → Routines (rename, turn off, delete). Key: rq-revi-routines (this device only). */
(() => {
  'use strict';
  const W = typeof window !== 'undefined' ? window : globalThis, D = typeof document !== 'undefined' ? document : null;
  const KEY = 'rq-revi-routines', DAY = 864e5, HOUR = 36e5, NEED = 3, KEEP_DAYS = 30, MAX_EV = 800, MAX_LIST = 20;
  const SKIP = new Set(['', 'gate', 'live', 'boot', 'start', 'all', 'cool', 'study', 'games']);
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const dayOf = t => { const d = new Date(t); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
  const hourOf = t => new Date(t).getHours();
  const ampm = h => (h % 12 || 12) + (h < 12 ? ' am' : ' pm');
  const load = () => { const s = get(KEY, {}); return { ev: Array.isArray(s.ev) ? s.ev : [], list: Array.isArray(s.list) ? s.list : [], gone: Array.isArray(s.gone) ? s.gone : [] }; };
  const save = s => put(KEY, { ev: s.ev.slice(-MAX_EV), list: s.list.slice(0, MAX_LIST), gone: (s.gone || []).slice(-50) });

  /* ---------- what may be learnt ---------- */
  const DULL = /^(?:yes|no|ok(?:ay)?|stop|thanks?|thank you|hi|hello|hey|new topic|repeat|again|continue|go on)\b/i;
  const SECRET = /\b(?:pass(?:word|wd|code|phrase)s?|pwd|api[\s_-]?keys?|private key|secret|otp|one[\s-]?time (?:code|password)|cvv|cvc|nric|token|pin|login|bank|card (?:no|number))\b/i;
  const PRIVATE = /@|\b(?:e-?mails?|inbox|gmail|mail from|reply to|dear\b)|\d{6,}|https?:\/\//i;
  function plain(q) {
    q = String(q || '').replace(/\s+/g, ' ').trim();
    if (q.length < 6 || q.length > 90 || DULL.test(q) || PRIVATE.test(q) || SECRET.test(q)) return '';
    try { if (W.reviMemory?.secret?.(q)) return ''; } catch {}
    return q.toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, '').replace(/\s+/g, ' ').trim();
  }

  /* ---------- learning: pure, so it can be tested ---------- */
  function learn(ev, now = Date.now()) {
    const since = now - 21 * DAY, out = [], recent = ev.filter(e => e.t >= since);
    // a page at about the same hour on 3 different days
    const byPage = new Map();
    for (const e of recent) if (e.k.startsWith('p:')) { const m = byPage.get(e.k) || new Map(), h = hourOf(e.t); (m.get(h) || m.set(h, new Set()).get(h)).add(dayOf(e.t)); byPage.set(e.k, m); }
    for (const [k, m] of byPage) {
      let best = null;
      for (const [h, days] of m) { const n = new Set([...days, ...(m.get((h + 23) % 24) || [])]).size; if (n >= NEED && (!best || n > best.n)) best = { h, n }; }
      if (best) out.push({ kind: 'time', key: 'time:' + k.slice(2) + '@' + best.h, page: k.slice(2), hour: best.h, n: best.n });
    }
    // a page you usually open after another one, on 3 different days
    const seq = new Map();
    for (const e of recent) if (e.k.startsWith('s:')) (seq.get(e.k) || seq.set(e.k, new Set()).get(e.k)).add(dayOf(e.t));
    for (const [k, days] of seq) if (days.size >= NEED) { const [a, b] = k.slice(2).split('>'); out.push({ kind: 'seq', key: 'seq:' + a + '>' + b, page: b, from: a, n: days.size }); }
    // the same question 3 separate times (at least an hour apart)
    const asks = new Map();
    for (const e of recent) if (e.k.startsWith('q:')) { const l = asks.get(e.k) || asks.set(e.k, []).get(e.k); if (!l.length || e.t - l[l.length - 1].t >= HOUR) l.push(e); }
    for (const [k, l] of asks) if (l.length >= NEED) out.push({ kind: 'ask', key: 'ask:' + k.slice(2), q: l[l.length - 1].q || k.slice(2), n: l.length });
    return out;
  }
  /* add new routines to the list; keep the person's names, choices and snoozes */
  function merge(list, found, now = Date.now()) {
    const out = list.slice();
    for (const f of found) {
      if (f.kind === 'time' && out.some(r => r.kind === 'time' && r.page === f.page && Math.abs(r.hour - f.hour) <= 1)) continue;
      const had = out.find(r => r.key === f.key);
      if (had) { had.n = f.n; if (f.q) had.q = f.q; continue; }
      if (out.length >= MAX_LIST) break;
      out.push({ ...f, id: 'r' + now.toString(36) + out.length, name: '', state: 'new', ignored: 0, snooze: 0, used: 0, made: now, offered: 0 });
    }
    return out;
  }

  /* ---------- page names ---------- */
  function pageInfo(v) {
    let it = null;
    try { it = (typeof W.cmdCatalog === 'function' ? W.cmdCatalog() : []).find(x => x && x.v === v && x.cat === 'Page'); } catch {}
    return { name: it?.t || (v === 'home' ? 'Quiz' : v === 'noema' ? 'Revi' : String(v).replace(/[-_]/g, ' ').replace(/^./, c => c.toUpperCase())), go: it?.go || (() => W.openNavPage?.(v)) };
  }
  function label(r) {
    if (r.name) return r.name;
    if (r.kind === 'ask') return r.q;
    if (r.kind === 'seq') return `${pageInfo(r.from).name}, then ${pageInfo(r.page).name}`;
    return `${pageInfo(r.page).name} around ${ampm(r.hour)}`;
  }

  /* ---------- watching (pages and questions) ---------- */
  let st = null, cur = '', at = 0, prev = null;
  const S = () => st || (st = load());
  function record(k, extra = {}, now = Date.now()) {
    const s = S(); s.ev.push({ k, t: now, ...extra });
    const cutoff = now - KEEP_DAYS * DAY; if (s.ev[0]?.t < cutoff) s.ev = s.ev.filter(e => e.t >= cutoff);
    const gone = new Set(s.gone || []); s.list = merge(s.list, learn(s.ev, now).filter(f => !gone.has(f.key)), now); save(s);
  }
  function settle(now = Date.now()) { // a page counts once it stays open for 15 s
    if (!cur || SKIP.has(cur) || now - at < 15000 || prev?.v === cur && prev.at === at) return;
    if (prev && prev.v !== cur && at - prev.left < 5 * 60000) record('s:' + prev.v + '>' + cur, {}, now);
    record('p:' + cur, {}, now);
    const s = S(); for (const r of s.list) if (r.page === cur && r.state !== 'off' && dayOf(r.lastUse || 0) !== dayOf(now)) { r.used++; r.lastUse = now; r.ignored = 0; if (r.state === 'new' && r.offered) r.state = 'on'; }
    save(s); prev = { v: cur, at, left: now };
  }
  function watch(now = Date.now()) {
    const v = String(W.VIEW || '');
    if (v !== cur) { if (prev?.v === cur && prev.at === at) prev.left = now; cur = v; at = now; }
    else settle(now);
  }
  function asked(q, now = Date.now()) {
    const k = plain(q); if (!k) return;
    record('q:' + k, { q: String(q).replace(/\s+/g, ' ').trim().slice(0, 90) }, now);
    const s = S(), r = s.list.find(x => x.key === 'ask:' + k); if (r && r.state !== 'off') { r.used++; r.lastUse = now; if (r.state === 'new') r.state = 'on'; save(s); }
  }

  /* ---------- offering (called by revi-companion.js, which keeps the quiet hours and the 20-minute gap) ---------- */
  function pick(now = Date.now(), view = String(W.VIEW || '')) {
    const s = S(), h = hourOf(now), today = dayOf(now);
    const fresh = r => r.state !== 'off' && (r.snooze || 0) < now && dayOf(r.offered || 0) !== today;
    const openedSince = (page, t) => s.ev.some(e => e.k === 'p:' + page && e.t >= t) || (cur === page && view === page);
    for (const r of s.list) {
      if (!fresh(r) || r.kind === 'ask') continue;
      let text = '';
      const info = pageInfo(r.page);
      if (r.kind === 'time' && (h === r.hour || h === (r.hour + 23) % 24) && view !== r.page && !openedSince(r.page, now - 3 * HOUR))
        text = `You usually open ${info.name} around ${ampm(r.hour)}. Open it now?`;
      if (r.kind === 'seq' && view === r.from && !openedSince(r.page, now - 10 * 60000))
        text = `After ${pageInfo(r.from).name} you usually go to ${info.name}. Go there now?`;
      if (!text) continue;
      if (r.name) text = `${r.name}: ${text}`;
      return offer(r, text, 'Open ' + info.name, () => info.go(), now);
    }
    return null;
  }
  function offer(r, text, ok, go, now = Date.now()) {
    const s = S(); r.offered = now; save(s);
    const upd = f => { const s2 = S(), x = s2.list.find(y => y.id === r.id); if (x) { f(x); save(s2); drawList(); } };
    return {
      id: 'r:' + r.id, text, ok, offLabel: 'Stop suggesting this',
      run: () => { upd(x => { x.state = 'on'; x.used++; x.lastUse = Date.now(); x.ignored = 0; }); go(); },
      later: () => upd(x => { x.ignored = (x.ignored || 0) + 1; if (x.ignored >= 2) { x.snooze = Date.now() + 7 * DAY; x.ignored = 0; } }),
      off: () => upd(x => { x.state = 'off'; })
    };
  }
  /* one-tap questions for Revi and Quick Chat */
  function chips(max = 2) {
    return S().list.filter(r => r.kind === 'ask' && r.state !== 'off').sort((a, b) => (b.used || 0) - (a.used || 0) || b.n - a.n).slice(0, max).map(r => r.name || r.q);
  }

  /* put a question in the open chat (the Revi page or Quick Chat) */
  function askNow(q) {
    if (typeof W.reviRoutinesAsk === 'function' && W.VIEW === 'noema') return W.reviRoutinesAsk(q);
    if (typeof W.fabPick === 'function') W.fabPick('ai');
    setTimeout(() => { const i = D?.getElementById('askin'); if (i) { i.value = q; i.focus(); } }, 300);
  }
  /* ---------- the list in Revi settings ---------- */
  function settingsHTML() {
    const l = S().list;
    return `<div id="rv-routines" class="rvr"><div class="rvr-h"><b>Routines</b><small>What you do often, offered at the right time. Learnt on this device only.</small></div>${listHTML(l)}</div>`;
  }
  function listHTML(l) {
    if (!l.length) return '<p class="rvr-none">Nothing yet. Open the same page at about the same time, or ask the same question, on 3 different days and it shows here.</p>';
    const kind = r => r.kind === 'ask' ? 'Question' : r.kind === 'seq' ? 'Next page' : 'Same time';
    return '<ul class="rvr-l">' + l.map(r => `<li data-id="${esc(r.id)}" class="${r.state === 'off' ? 'off' : ''}">
      <input type="text" maxlength="60" value="${esc(label(r))}" aria-label="Routine name" data-rt="name">
      <small>${kind(r)}${r.state === 'new' ? ' · new' : ''}${(r.snooze || 0) > Date.now() ? ' · snoozed' : ''}</small>
      <button type="button" class="rvr-b" data-rt="go" aria-label="Do it now" title="Do it now">▶</button>
      <button type="button" class="rvr-b" data-rt="toggle" aria-pressed="${r.state !== 'off'}" title="${r.state === 'off' ? 'Turn on' : 'Turn off'}">${r.state === 'off' ? 'Off' : 'On'}</button>
      <button type="button" class="rvr-b" data-rt="del" aria-label="Delete ${esc(label(r))}" title="Delete">✕</button></li>`).join('') + '</ul>';
  }
  function drawList() { const box = D?.getElementById('rv-routines'); if (box) box.innerHTML = box.innerHTML.replace(/<(ul|p) class="rvr-(l|none)"[\s\S]*$/, '') + listHTML(S().list); }
  if (D) {
    D.addEventListener('click', e => {
      const b = e.target.closest?.('#rv-routines [data-rt]'); if (!b || b.dataset.rt === 'name') return;
      const s = S(), r = s.list.find(x => x.id === b.closest('li')?.dataset.id); if (!r) return;
      if (b.dataset.rt === 'del') { s.list = s.list.filter(x => x !== r); s.ev = s.ev.filter(ev => !(r.kind === 'ask' ? ev.k === 'q:' + r.key.slice(4) : r.kind === 'seq' ? ev.k === 's:' + r.from + '>' + r.page : false)); s.gone = [...(s.gone || []), r.key]; }
      if (b.dataset.rt === 'toggle') { r.state = r.state === 'off' ? 'on' : 'off'; r.snooze = 0; r.ignored = 0; }
      if (b.dataset.rt === 'go') { r.used++; r.lastUse = Date.now(); if (r.state === 'new') r.state = 'on'; save(s); if (r.kind === 'ask') askNow(r.q); else pageInfo(r.page).go(); drawList(); return; }
      save(s); drawList();
    });
    D.addEventListener('change', e => {
      const i = e.target.closest?.('#rv-routines [data-rt="name"]'); if (!i) return;
      const s = S(), r = s.list.find(x => x.id === i.closest('li')?.dataset.id); if (!r) return;
      const v = i.value.replace(/\s+/g, ' ').trim().slice(0, 60); r.name = !v || v === label({ ...r, name: '' }) ? '' : v; save(s);
    });
    const css = D.createElement('style');
    css.textContent = `.rvr{display:grid;gap:8px;padding:6px 0 10px}.rvr-h{display:grid;gap:2px}.rvr-h small,.rvr-none{color:#b8add8;font-size:12.5px;margin:0}
.rvr-l{list-style:none;margin:0;padding:0;display:grid;gap:6px}.rvr-l li{display:grid;grid-template-columns:minmax(0,1fr) auto auto auto;align-items:center;gap:4px 6px;padding:6px 8px;border:1px solid #ffffff1f;border-radius:10px}
.rvr-l li.off{opacity:.55}.rvr-l input{grid-column:1;min-width:0;min-height:36px;padding:4px 8px;border:1px solid transparent;border-radius:8px;background:none;color:inherit;font:inherit;font-size:14px}
.rvr-l input:hover,.rvr-l input:focus{border-color:#ffffff33;background:#ffffff0d}.rvr-l small{grid-column:1;grid-row:2;padding-left:8px;color:#b8add8;font-size:12px}
.rvr-b{grid-row:1/3;min-width:40px;min-height:40px;padding:0 8px;border:1px solid #ffffff26;border-radius:10px;background:none;color:inherit;font:inherit;font-size:13px;cursor:pointer}
.rvr-b[aria-pressed=true]{border-color:#5cebc4;color:#5cebc4}`;
    D.head?.append(css);
    setInterval(watch, 3000);
  }
  W.reviRoutines = { learn, merge, plain, pick, chips, asked, watch, settle, settingsHTML, label, list: () => S().list, reset: () => { st = { ev: [], list: [], gone: [] }; save(st); } };
})();
