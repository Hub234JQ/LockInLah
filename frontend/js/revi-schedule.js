/* Your own routines for Revi (owner asked, like a Jarvis that does jobs on a schedule):
   say or type "every morning at 8, summarise my inbox" or "quiz me on this week's topics every Friday at 9 pm".
   At that time, with LockInLah open on any page, Revi asks "It's 8 am: summarise my inbox?" and does it when you tap Do it.
   On the Revi page it just does it. If the app was closed, it still offers it up to 3 hours late.
   Email stays private: the job goes to Revi like a typed question, and Revi reads the inbox only with the laptop AI.
   Routines learnt from what you do often are a different thing: revi-routines.js.
   Keys: amlq-revi-plans (synced with your account), rq-revi-plans-ran (this device: which day each one last ran). */
(() => {
  'use strict';
  const W = typeof window !== 'undefined' ? window : globalThis, D = typeof document !== 'undefined' ? document : null;
  const KEY = 'amlq-revi-plans', RAN = 'rq-revi-plans-ran', GO = 'rq-revi-plan-go', MAX = 20, LATE = 3 * 36e5;
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const day = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const list = () => (Array.isArray(get(KEY, [])) ? get(KEY, []) : []).filter(p => p && p.task && Array.isArray(p.days) && /^\d\d:\d\d$/.test(p.at));
  let hooks = { run: null, busy: () => false };

  /* ---------- reading "every friday at 9 pm, quiz me" ---------- */
  const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const SHORT = { sun: 0, mon: 1, tue: 2, tues: 2, wed: 3, thu: 4, thur: 4, thurs: 4, fri: 5, sat: 6 };
  const dayNo = w => { w = w.toLowerCase().replace(/s$/, ''); const i = DAYS.indexOf(w); return i >= 0 ? i : SHORT[w] ?? -1; };
  const PART = { morning: 8, afternoon: 14, evening: 19, night: 21 };
  const DAYW = '(?:sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:day)?s?';
  const WHEN = `(?:every|each)\\s+(?:single\\s+)?(day|morning|afternoon|evening|night|weekday|weekend|${DAYW}(?:\\s*(?:,|and|&)\\s*${DAYW})*)(?:\\s+(morning|afternoon|evening|night))?|daily|on\\s+weekdays|on\\s+weekends|(${DAYW}(?:\\s*(?:,|and|&)\\s*${DAYW})*)\\s+(morning|afternoon|evening|night)s`;
  /* a time needs "at" in front, or am/pm after it, so "chapter 5 every day" is not 5 pm */
  const AT = '(?:at\\s+|(?=\\d{1,2}(?:[:.]\\d{2})?\\s*[ap]\\.?m))(noon|midnight|\\d{1,2}(?:[:.]\\d{2})?\\s*(?:a\\.?m\\.?|p\\.?m\\.?)?)';
  function time(s, part) {
    s = String(s || '').toLowerCase().trim();
    if (s === 'noon') return '12:00'; if (s === 'midnight') return '00:00';
    const m = s.match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?$/); if (!m) return '';
    let h = +m[1]; const mi = +(m[2] || 0), ap = (m[3] || '').replace(/\./g, '');
    if (h > 23 || mi > 59) return '';
    if (ap === 'pm' && h < 12) h += 12; else if (ap === 'am' && h === 12) h = 0;
    else if (!ap && h < 12 && (part === 'evening' || part === 'night' || (part === 'afternoon' && h < 7))) h += 12;
    else if (!ap && !part && h >= 1 && h <= 6) h += 12; // "at 5" with nothing else means 5 pm
    return String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0');
  }
  function daysOf(w) {
    w = String(w || '').toLowerCase();
    if (/^(day|morning|afternoon|evening|night|daily)$/.test(w)) return [0, 1, 2, 3, 4, 5, 6];
    if (/weekday/.test(w)) return [1, 2, 3, 4, 5];
    if (/weekend/.test(w)) return [0, 6];
    const out = w.split(/\s*(?:,|and|&)\s*/).map(dayNo).filter(n => n >= 0);
    return [...new Set(out)].sort();
  }
  const tidy = t => String(t || '').replace(/^\s*(?:,|then|to|and|please|revi)\s+/i, '').replace(/^[\s,:;-]+|[\s,.;:!-]+$/g, '').replace(/^(?:remind me to|can you|could you|please)\s+/i, '').trim();
  /* returns { task, days, at } or null. Works for "every morning at 8, summarise my inbox" and "summarise my inbox every morning at 8" */
  function parse(q) {
    let s = String(q || '').replace(/\s+/g, ' ').trim().replace(/[?!.]+$/, '');
    s = s.replace(/^(?:revi[, ]+)?(?:please\s+|can you\s+|could you\s+)?(?:remind me to\s+|set (?:up )?a routine(?: to| that)?\s+|make a routine(?: to)?\s+)?/i, '');
    if (/^(?:what|how|why|when|where|who|which|should|shall|do|does|did|is|are|was|can i|could i|will)\b/i.test(s)) return null; // a question about a time, not a job
    const re = new RegExp(`(?:^|\\s|,)(?:(?:${AT}\\s+)?(?:${WHEN})(?:\\s+${AT})?)(?=$|\\s|,|:|;)`, 'i');
    const m = s.match(re); if (!m) return null;
    const g = m.slice(1), first = g[0], w = g[1] || (/^daily$/i.test(m[0].trim().split(/\s+/).pop()) ? 'day' : '') || (/weekdays?/i.test(m[0]) ? 'weekday' : /weekends?/i.test(m[0]) ? 'weekend' : '') || g[3], part = g[2] || g[4] || (/^(morning|afternoon|evening|night)$/i.test(w) ? w.toLowerCase() : ''), last = g[5];
    const days = daysOf(w || 'day'); if (!days.length) return null;
    const at = time(last || first, part) || (part ? String(PART[part]).padStart(2, '0') + ':00' : '09:00');
    let task = tidy((s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length)).replace(/\s+/g, ' '));
    if (task.length < 3 || task.length > 160) return null;
    return { task, days, at };
  }
  const ampm = at => { const [h, m] = at.split(':').map(Number); return (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? ' am' : ' pm'); };
  function when(p) {
    const d = [...p.days].sort().join(), names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const w = d === '0,1,2,3,4,5,6' ? 'Every day' : d === '1,2,3,4,5' ? 'Weekdays' : d === '0,6' ? 'Weekends' : p.days.length === 1 ? 'Every ' + DAYS[p.days[0]][0].toUpperCase() + DAYS[p.days[0]].slice(1) : p.days.map(n => names[n]).join(', ');
    return w + ' at ' + ampm(p.at);
  }
  const say = p => `${when(p)}: ${p.task}`;

  /* ---------- the list ---------- */
  function add(p) {
    const l = list(); if (l.length >= MAX) return null;
    const dup = l.find(x => x.task.toLowerCase() === p.task.toLowerCase() && x.at === p.at && x.days.join() === p.days.join()); if (dup) return dup;
    const r = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), task: p.task, days: p.days, at: p.at, on: true, made: Date.now() };
    // made after today's time: it starts tomorrow, so it is not offered straight away
    if (p.days.includes(new Date().getDay()) && mins(new Date()) >= toMin(p.at)) { const ran = get(RAN, {}); ran[r.id] = day(); put(RAN, ran); }
    put(KEY, [...l, r]); paint();
    try { if (W.Notification?.permission === 'default' && !get(RAN, {}).asked) { const ran = get(RAN, {}); ran.asked = 1; put(RAN, ran); W.Notification.requestPermission().then(paint).catch(() => {}); } } catch {}
    return r;
  }
  const remove = id => { put(KEY, list().filter(x => x.id !== id)); paint(); };
  const toggle = id => { put(KEY, list().map(x => x.id === id ? { ...x, on: x.on === false } : x)); paint(); };
  const last = () => [...list()].sort((a, b) => (b.made || 0) - (a.made || 0))[0] || null;

  /* ---------- running on time ---------- */
  const toMin = at => { const [h, m] = at.split(':').map(Number); return h * 60 + m; };
  const mins = d => d.getHours() * 60 + d.getMinutes();
  /* the routines due now: today is one of its days, its time has come in the last 3 hours, and it has not run today */
  function due(now = Date.now()) {
    const d = new Date(now), ran = get(RAN, {}), m = mins(d);
    return list().filter(p => p.on !== false && p.days.includes(d.getDay()) && ran[p.id] !== day(now) && m >= toMin(p.at) && (m - toMin(p.at)) * 6e4 <= LATE);
  }
  const mark = (p, now = Date.now()) => { const ran = get(RAN, {}); ran[p.id] = day(now); put(RAN, ran); };
  function doIt(p) {
    mark(p);
    if (W.VIEW === 'noema' && typeof hooks.run === 'function') return hooks.run(p.task);
    try { sessionStorage.setItem(GO, p.task); } catch {}
    W.openNavPage?.('noema');
  }
  /* the Revi page asks for a job that was started from another page */
  const take = () => { let t = ''; try { t = sessionStorage.getItem(GO) || ''; sessionStorage.removeItem(GO); } catch {} return t; };
  /* what kind of job it is, so it can run by itself away from the Revi page */
  const MAILY = /\b(?:inbox|e-?mails?|gmail|mail)\b/i, BRIEF = /^(?:brief me|(?:my |the |daily )?briefing|plan my day|what'?s on today|my day)$/i, PAGEY = /^(?:open|go to|start|begin|show me (?:my|the) )\b/i;
  const kindOf = t => MAILY.test(t) ? 'mail' : BRIEF.test(t.trim()) ? 'brief' : PAGEY.test(t.trim()) ? 'page' : 'ask';
  const show = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*\w])\*(?!\s)([^*\n]+?)\*(?!\w)/g, '$1<i>$2</i>').replace(/^\s*[-*•] +/gm, '• ').replace(/\n+/g, '<br>');
  /* the job runs by itself and its answer fills the card. Only opening a page or Google's Connect still needs a tap */
  const OPEN = 'rq-revi-plan-open', ss = W.sessionStorage;
  function card(p, now) {
    if (!D || D.getElementById('rv-plan')) return false;
    try { ss?.setItem(OPEN, JSON.stringify({ id: p.id, d: day(now) })); } catch {}
    const b = D.createElement('div'); b.id = 'rv-plan'; b.setAttribute('role', 'status');
    const late = mins(new Date(now)) - toMin(p.at) > 10, k = kindOf(p.task);
    b.innerHTML = `<b class="rvp-who">Revi · ${late ? 'missed ' : ''}${esc(ampm(p.at))} routine</b><p class="rvp-task">${esc(p.task)}</p><div class="rvp-out"></div><div class="rvp-acts">${k === 'page' ? '<button type="button" class="btn" data-k="go">Do it</button>' : ''}<button type="button" class="btn" data-k="revi">Open in Revi</button><button type="button" class="btn" data-k="close">Close</button></div>`;
    const out = b.querySelector('.rvp-out'), say2 = t => { if (out.isConnected) out.innerHTML = show(t); };
    b.addEventListener('click', e => { const c = e.target.closest('[data-k]')?.dataset.k; if (!c) return; if (c === 'gm') { gmail(true); return; } if (c === 'go' || c === 'revi') doIt(p); try { ss?.removeItem(OPEN); } catch {} b.remove(); });
    D.body.append(b); mark(p, now);
    /* Google needs one tap on Connect each hour; after that the summary starts by itself */
    async function gmail(tap) {
      const G = W.gmailBox;
      if (tap) { out.innerHTML = '<p>Waiting for Google…</p>'; try { await G.connect(); } catch (e) { say2((G.nice?.(e) || 'Google did not connect.') + ' Try again.'); b.querySelector('[data-k=gm]')?.removeAttribute('hidden'); return; } }
      if (!G.on()) { say2('Connect Gmail once (Google asks every hour), then I read it by myself.'); const g = D.createElement('button'); g.type = 'button'; g.className = 'btn'; g.dataset.k = 'gm'; g.textContent = 'Connect Gmail'; b.querySelector('.rvp-acts').prepend(g); return; }
      b.querySelector('[data-k=gm]')?.remove(); say2('LM Studio is reading your inbox on this laptop…');
      try { say2(await G.tell(t => say2(t)) || 'No answer. Open in Revi to try again.'); } catch (e) { say2((e?.nice || 'Could not read your inbox.') + ' Open in Revi to try again.'); }
    }
    if (k === 'brief') say2(W.reviBriefText?.() || 'Open Revi for your briefing.');
    else if (k === 'mail') {
      const G = W.gmailBox; // email is read by the laptop AI only (gmail-reader.js uses aiBridge.askLocal)
      if (!G?.asks?.(p.task)) say2('Reading your inbox is only on for admins.');
      else gmail(false);
    }
    else if (k === 'ask') {
      const A = W.aiBridge;
      if (!A?.ready?.()) say2('Connect an AI in Settings, then I can do this by myself.');
      else { say2('Working on it…'); Promise.resolve().then(() => A.ask([{ role: 'system', content: 'You are Revi, a study buddy for a polytechnic student. Do the task straight away, no greeting and no follow-up question. Only state facts you are sure are true; if unsure, say so. Plain words, at most 6 short lines.' }, { role: 'user', content: p.task }], { onText: c => c?.text && say2(c.text) })).then(r => say2(String(r?.text ?? r ?? '').trim() || 'No answer.')).catch(() => say2('The AI did not answer. Open in Revi to try again.')); }
    }
    return true;
  }
  function tick(now = Date.now()) {
    if (D && !D.hidden && !D.getElementById('rv-plan') && !['gate', 'live', 'boot', ''].includes(String(W.VIEW || ''))) { try { const o = JSON.parse(ss?.getItem(OPEN) || 'null'), q = o && o.d === day(now) && list().find(x => x.id === o.id); if (q) { card(q, now); return q; } if (o) ss.removeItem(OPEN); } catch {} }
    const p = due(now)[0]; if (!p || !D) return null;
    if (D.hidden) { // a quiet system alert, only if you allowed alerts; the card waits for you to come back
      if (W.Notification?.permission === 'granted' && !(get(RAN, {})['n:' + p.id] === day(now))) { try { new Notification('Revi · your routine', { body: `${ampm(p.at)}: ${p.task}`, tag: 'revi-plan-' + p.id }); } catch {} const ran = get(RAN, {}); ran['n:' + p.id] = day(now); put(RAN, ran); }
      return null;
    }
    if (['gate', 'live', 'boot', ''].includes(String(W.VIEW || '')) || D.body.classList.contains('kp-on')) return null;
    if (W.VIEW === 'noema' && typeof hooks.run === 'function') { if (hooks.busy()) return null; mark(p, now); hooks.run(p.task); return p; }
    return card(p, now) ? p : null;
  }

  /* ---------- Revi settings: My routines ---------- */
  function html() {
    const l = list(), perm = W.Notification?.permission;
    return `<p class="noe-hint">Tell Revi what to do and when, e.g. “every morning at 8, summarise my inbox” or “every Friday at 9 pm, quiz me on this week’s topics”. Revi does it by itself at that time while LockInLah is open.</p>`
      + `<div class="noe-plan-add"><input type="text" maxlength="200" placeholder="every weekday at 7 pm, brief me" aria-label="New routine" data-plan-in><button type="button" class="noe-chip" data-noe="plan" data-p="add">Add</button></div><p class="noe-plan-msg" aria-live="polite"></p>`
      + (l.length ? `<ul class="noe-plan-l">${l.map(p => `<li class="${p.on === false ? 'off' : ''}"><span><b>${esc(when(p))}</b>${esc(p.task)}</span><button type="button" data-noe="plan" data-p="run" data-id="${esc(p.id)}" title="Do it now" aria-label="Do it now">▶</button><button type="button" data-noe="plan" data-p="toggle" data-id="${esc(p.id)}" aria-pressed="${p.on !== false}">${p.on === false ? 'Off' : 'On'}</button><button type="button" data-noe="plan" data-p="del" data-id="${esc(p.id)}" title="Delete" aria-label="Delete routine">×</button></li>`).join('')}</ul>` : '<p class="noe-hint">No routines yet.</p>')
      + (W.Notification && perm !== 'granted' ? `<div class="noe-row"><button type="button" class="noe-chip" data-noe="plan" data-p="alerts"${perm === 'denied' ? ' disabled' : ''}>${perm === 'denied' ? 'Alerts are blocked in this browser' : 'Alert me when LockInLah is in the background'}</button></div>` : '');
  }
  function paint() { if (D) for (const el of D.querySelectorAll('#noe .noe-plans')) el.innerHTML = html(); }
  function act(b) {
    const k = b.dataset.p, id = b.dataset.id, p = list().find(x => x.id === id);
    if (k === 'add') {
      const box = b.closest('.noe-plans'), inp = box?.querySelector('[data-plan-in]'), msg = box?.querySelector('.noe-plan-msg'), r = parse(inp?.value);
      if (!r) { if (msg) msg.textContent = 'Say when and what, e.g. “every Monday at 8 am, open my timetable”.'; return; }
      const made = add(r), m2 = D?.querySelector('#noe .noe-plans .noe-plan-msg'); // add() redraws the list
      if (m2) m2.textContent = made ? 'Added: ' + say(made) : 'You have 20 routines already.';
      return;
    }
    if (k === 'alerts') { W.Notification?.requestPermission?.().then(paint).catch(() => {}); return; }
    if (!p) return;
    if (k === 'run') doIt(p); else if (k === 'toggle') toggle(id); else if (k === 'del') remove(id);
  }
  const attach = h => { hooks = { ...hooks, ...h }; };

  if (D) {
    const css = D.createElement('style');
    css.textContent = `#rv-plan{position:fixed;right:18px;bottom:88px;z-index:71;width:min(320px,calc(100vw - 24px));padding:12px 14px;border:1px solid var(--line,#8884);border-radius:14px;background:var(--card,#1d2030);color:var(--ink,inherit);box-shadow:0 10px 30px #0006}
#rv-plan .rvp-who{font-size:12px;color:var(--co,#a78bfa)}#rv-plan p{margin:4px 0 10px;line-height:1.4}#rv-plan .rvp-task{font-weight:600}#rv-plan .rvp-out{max-height:45vh;overflow:auto;margin:0 0 10px;line-height:1.45;font-size:14px}#rv-plan .rvp-out:empty{display:none}#rv-plan .rvp-acts{display:flex;flex-wrap:wrap;gap:8px}#rv-plan .btn{min-height:40px;padding:6px 14px}
@media(max-width:600px){#rv-plan{left:12px;right:12px;width:auto;bottom:150px}}
#noe .noe-plan-add{display:flex;gap:8px}#noe .noe-plan-add input{flex:1;min-width:0;min-height:40px;padding:6px 10px;border:1px solid #ffffff2e;border-radius:10px;background:#ffffff0d;color:inherit;font:inherit;font-size:14px}
#noe .noe-plan-msg{margin:6px 0;font-size:13px;color:#c9bfe6;min-height:1em}#noe .noe-plan-l{list-style:none;margin:6px 0;padding:0;display:grid;gap:6px}
#noe .noe-plan-l li{display:flex;align-items:center;gap:6px;padding:8px 10px;border:1px solid #ffffff1f;border-radius:10px}#noe .noe-plan-l li.off{opacity:.55}
#noe .noe-plan-l span{flex:1;min-width:0;display:grid;gap:2px;font-size:14px;line-height:1.35;overflow-wrap:anywhere}#noe .noe-plan-l b{font-size:12px;font-weight:600;color:#b8add8}
#noe .noe-plan-l button{flex:none;min-width:40px;min-height:40px;border:1px solid #ffffff26;border-radius:10px;background:none;color:inherit;font:inherit;font-size:13px;cursor:pointer}#noe .noe-plan-l button[aria-pressed=true]{border-color:#5cebc4;color:#5cebc4}`;
    D.head?.append(css);
    setTimeout(() => { tick(); setInterval(tick, 30000); }, 8000);
    D.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('#noe [data-plan-in]')) { e.preventDefault(); const b = e.target.closest('.noe-plans')?.querySelector('[data-p=add]'); if (b) act(b); } });
    D.addEventListener('visibilitychange', () => { if (!D.hidden) setTimeout(tick, 1500); });
  }
  W.reviSchedule = { kindOf, parse, when, say, add, remove, toggle, list, last, due, tick, mark, take, html, paint, act, attach };
})();
