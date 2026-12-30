/* Revi's memory. An AI can only read so much at once (its context), so this file:
   1. counts what goes into a question and shows it (the ring at the top of Revi)
   2. sums up older questions of a long chat by itself, so the start is not forgotten
   3. keeps facts about you that you can read and delete: `amlq-revi-mem`, the same on every device
   4. keeps every chat until you delete it, in this browser's big storage (IndexedDB `lockinlah-revi`). The newest 40 also sync (`amlq-revi-lib`)
   5. finds an older chat about the same thing and gives a short piece of it to the AI */
(() => {
  'use strict';
  const FACTS = 'amlq-revi-mem', GONE = 'amlq-revi-gone', WHEN = 'rq-revi-compact', LEARN = 'rq-revi-learn', DAYS = 'amlq-chat-retention-days';
  const B = () => window.aiBridge || {}, A = () => window.reviAnswers || {};
  const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const short = (t, n) => (t = String(t || '').replace(/\s+/g, ' ').trim()).length > n ? t.slice(0, n - 1).trim() + '…' : t, id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  /* about four letters make one token; Chinese and Japanese letters are nearly one each */
  const tokens = t => { t = String(t || ''); const other = (t.match(/[^\x00-\x7f]/g) || []).length; return Math.ceil((t.length - other) / 4 + other * .8); };
  const k = n => n < 1000 ? String(n) : (n / 1000).toFixed(n < 1e4 ? 1 : 0).replace(/\.0$/, '') + 'K';

  /* ---------- how much the AI can read at once ---------- */
  let LIMIT = null, looked = 0;
  async function limit(again) {
    if (LIMIT && !again && Date.now() - looked < 60000) return LIMIT;
    looked = Date.now(); try { LIMIT = await B().context?.() || LIMIT; } catch {} return LIMIT ||= { size: 8192, local: !!B().local?.() };
  }
  /* what the earlier part of a chat may use. A laptop AI needs seconds to read a long text, so it gets less */
  const room = () => { const l = LIMIT || { size: 8192, local: !!B().local?.() }; return l.local ? Math.min(1300, Math.round(l.size * .2)) : Math.min(16000, Math.round(l.size * .2)); };

  /* ---------- facts about you ---------- */
  const facts = () => { const l = get(FACTS, []); return (Array.isArray(l) ? l : []).filter(f => f && typeof f.t === 'string' && f.id); };
  const same = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  /* never keep secrets: these facts sync to every device and go to the AI. Passwords, keys, tokens, NRIC, one-time codes, PINs, card numbers */
  const SECRET = /\b(?:pass(?:word|wd|code|phrase)s?|pwd|api[\s_-]?keys?|private key|secret key|client secret|otp|one[\s-]?time (?:code|password)|cvv|cvc|security code|nric|bearer)\b|\b(?:token|pin(?:\s*(?:no|number|code))?|login|card(?:\s*(?:no|number))?)\s*(?:is|was|:|=)\s*\S*\d|\bpin\s*\d{4,6}\b/i;
  const SECRET_SHAPE = /\bsk-[\w-]{8,}|\bAIza[\w-]{10,}|\bgh[pousr]_[A-Za-z0-9]{10,}|\bxox[abp]-[\w-]{8,}|\beyJ[\w-]{10,}\.|\b[STFGM]\d{7}[A-Z]\b|\b(?:\d[ -]?){13,19}\b|\b\d{6}\b.*\b(?:code|otp)\b/i;
  const secret = t => SECRET.test(t) || SECRET_SHAPE.test(t);
  function learn(t, by = 'me') {
    t = short(t, 420).replace(/^[-*•\s]+/, '').replace(/[.\s]+$/, ''); if (t.length < 4 || window.reviSession?.explicit.test(t)) return false; if (secret(t)) return false;
    const l = facts(); if (l.some(f => same(f.t) === same(t))) return true;
    l.unshift({ id: id(), t: t[0].toUpperCase() + t.slice(1), at: Date.now(), by }); while (l.length > 80) l.splice(l.findLastIndex(f => f.by === 'ai') >= 0 ? l.findLastIndex(f => f.by === 'ai') : l.length - 1, 1); return put(FACTS, l);
  }
  /* "remember that I ...", "fyi ...", "take note: ...", "for info only ...": answered here, without an AI */
  const INFO_ONLY = /\b(?:for info only|info only|just for info|just info|fyi|for your info|for reference|for future(?: reference| use)?|for later|for next time|next time\b|in future|from now on|going forward|keep in mind|bear in mind|take note|not (?:making|building|doing|starting) (?:it |this )?(?:now|yet)|don['’]?t (?:make|build|start|do|run) (?:it |this |anything )?(?:yet|now)|no need to (?:make|build|start|do)|just (?:remember|remeber|rember|save|note|keep|telling|sharing|letting you know)|whenever i (?:want to|ask|say|make|build|create|start))\b/i;
  const TELL_RE = /^(?:(?:please|pls|hey|hi|revi|can you|could you|would you)[, ]+)*(?:remem?ber|remeber|rember|keep in mind|bear in mind|don['’]?t forget|take note(?: of)?|jot down|bookmark|memor[iz]se|save|store|note|fyi|just letting you know|just telling you)(?:\s+(?:that|this|the following)\b)?(?:\s+(?:for|as|about|down))?\s*[:,]?\s+(?!to\b|when\b|how\b|what\b|the time\b|last\b|me\b)(\S[\s\S]{2,})$/i;
  const CORRECTION_RE = /\b(?:no,?\s*i\s+meant|that['’]?s\s+wrong|wrong\b|not\s+what\s+i\s+(?:asked|meant|wanted)|i\s+didn['’]?t\s+(?:ask|mean|want)|stop\s+(?:doing|saying|showing|suggesting|proposing)|don['’]?t\s+(?:do|suggest|propose|make|build|say)\b|not\s+making\s+(?:it\s+)?now|for\s+info\s+only|too\s+(?:slow|long|manual|messy|confusing|cluttered)|i\s+already\s+(?:said|told)|i\s+told\s+you|you\s+missed|still\s+(?:broken|buggy|wrong|slow))\b/i;
  const PREF_HINT = /\b(?:don['’]?t|never|always|prefer|stop|keep it|short|simple|brief|for info only|not making)\b/i;
  function told(q) {
    q = String(q || '').trim();
    if (!q || /\?\s*$/.test(q)) {
      if (/^(?:what|tell me what) (?:do|did|can) you (?:know|remember|keep) (?:about|of) me\W*$/i.test(q)) { const l = facts(); return l.length ? 'This is what I know about you:\n' + l.slice(0, 40).map(f => '- ' + f.t).join('\n') + '\n\nPress the ring at the top to delete one.' : 'Nothing yet. Tell me with “remember that …”, for example your course or a goal.'; }
      return '';
    }
    let m = q.match(TELL_RE);
    if (!m && INFO_ONLY.test(q) && q.length >= 10) m = [q, q];
    if (m) { const t = m[1].replace(/\s+/g, ' ').trim(); return secret(t) ? 'I will not keep passwords, keys, codes or card numbers. Keep them in a password manager.' : learn(t) ? `Okay, I will remember this (info only): ${short(t, 200)}` : 'I cannot keep that.'; }
    if (/^(?:what|tell me what) (?:do|did|can) you (?:know|remember|keep) (?:about|of) me\W*$/i.test(q)) { const l = facts(); return l.length ? 'This is what I know about you:\n' + l.slice(0, 40).map(f => '- ' + f.t).join('\n') + '\n\nPress the ring at the top to delete one.' : 'Nothing yet. Tell me with “remember that …”, for example your course or a goal.'; }
    if (m = q.match(/^(?:please )?forget (?:that |about )?(\S.{2,})$/i)) { const w = words(m[1]), f = facts().find(x => w.length && w.filter(v => words(x.t).includes(v)).length >= Math.max(1, w.length * .6)); if (f) { forget(f.id); return `Forgotten: ${f.t}`; } }
    return '';
  }
  /* automatically log natural corrections from chat so revi-grow improves without manual thumbs-down clicks */
  function noteCorrection(q, prevQ, prevA) {
    const s = String(q || '').trim();
    if (s.length < 5 || s.length > 500 || !CORRECTION_RE.test(s) || (!prevQ && !prevA)) return false;
    const RATE_KEY = 'rq-revi-rate', pq = short(prevQ || '', 260), pa = short(prevA || '', 1500);
    const list = (Array.isArray(get(RATE_KEY, [])) ? get(RATE_KEY, []) : []).filter(r => !(r && r.q === pq && r.a === pa));
    list.unshift({ q: pq, a: pa, v: 'down', why: short(s, 240), at: Date.now(), auto: 1 });
    put(RATE_KEY, list.slice(0, 60));
    if (get(LEARN, true) !== false && PREF_HINT.test(s) && !secret(s)) learn(s, 'ai');
    return true;
  }
  const forget = x => put(FACTS, facts().filter(f => f.id !== x));
  const STOP = new Set('about after again also because been before being could does doing down each explain from give have help here how into just know like make many mean more most much need only other over please same should show some such tell than that their them then there these they thing think this those very want was were what when where which while will with would write your you the and for are can did not but has had its our out who why use used using example difference between'.split(' '));
  const words = t => [...new Set((String(t).toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []).filter(w => !STOP.has(w)).map(w => w.replace(/(?<=.{3})(?:ies|es|s)$/, '')))];
  /* every fact costs reading time, so only the ones that fit go along: first those about the question, then the newest */
  function about(q) {
    const w = words(q), l = facts().map((f, i) => ({ f, s: words(f.t).filter(x => w.includes(x)).length * 100 - i })).sort((a, b) => b.s - a.s), out = []; let n = 0;
    for (const { f } of l) { const line = '- ' + (/\b(?:i|my|me|i['’]m)\b/i.test(f.t) ? `The student said: “${f.t}”` : f.t); n += tokens(line) + 1; if (n > 220 || out.length > 11) break; out.push(line); }
    return out.length ? '\n\nWHAT YOU KNOW ABOUT THIS STUDENT (use it only when the question needs it, do not mention it otherwise)\n' + out.join('\n') : '';
  }

  /* ---------- every chat, kept in the browser's big storage ---------- */
  let DB = null; const mem = new Map(); // mem: when the browser has no storage (private window), chats last until the page closes
  const open = () => DB ||= new Promise((ok, no) => { const r = indexedDB.open('lockinlah-revi', 1); r.onupgradeneeded = () => r.result.createObjectStore('talks', { keyPath: 'key' }); r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); DB = null; }; ok(r.result); }; r.onerror = r.onblocked = () => no(r.error); }).catch(e => { DB = null; throw e; });
  const work = async (mode, f) => { const db = await open(); return new Promise((ok, no) => { const t = db.transaction('talks', mode), r = f(t.objectStore('talks')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
  const who = () => B().uid?.() || 'local', keyOf = x => who() + '|' + x;
  const gone = () => new Set(get(GONE, []).map?.(g => g?.id) || []);
  let cache = null, cacheOf = '';
  async function all() {
    const me = who(); if (cache && cacheOf === me) return cache;
    let rows = []; try { rows = (await work('readonly', s => s.getAll())) || []; } catch { rows = [...mem.values()]; }
    const days = +get(DAYS, 0) || 0, from = days ? Date.now() - days * 864e5 : 0, dead = gone(), old = [];
    cache = rows.filter(r => r.owner === me && r.talk?.turns?.length).filter(r => { const bad = dead.has(r.talk.id) || (r.talk.at || 0) < from; if (bad) old.push(r.key); return !bad; }).map(r => r.talk).sort((a, b) => (b.at || 0) - (a.at || 0)); cacheOf = me;
    if (old.length) work('readwrite', s => { old.forEach(x => s.delete(x)); }).catch(() => {}); return cache;
  }
  /* two copies of one chat (this device and a synced one): keep every question once, and the longer answer */
  function join(a, b) {
    if (!a) return b; const turns = new Map(); for (const t of [...a.turns, ...b.turns]) { const o = turns.get(t.id); if (!o || (t.a || '').length >= (o.a || '').length) turns.set(t.id, t); }
    const n = (b.at || 0) >= (a.at || 0) ? b : a; return { ...a, ...n, sum: n.sum || a.sum || b.sum, sumTo: n.sum ? n.sumTo : a.sum ? a.sumTo : b.sumTo, turns: [...turns.values()].sort((x, y) => (x.at || 0) - (y.at || 0)) };
  }
  async function save(talk) {
    const l = await all(), full = join(l.find(t => t.id === talk.id), talk), row = { key: keyOf(talk.id), owner: who(), talk: full };
    cache = [full, ...l.filter(t => t.id !== talk.id)].sort((a, b) => (b.at || 0) - (a.at || 0)); mem.set(row.key, row); try { await work('readwrite', s => s.put(row)); mem.delete(row.key); } catch {} 
    if (!save.asked && navigator.storage?.persist && !/firefox/i.test(navigator.userAgent)) { save.asked = true; navigator.storage.persist().catch(() => {}); } // ask the browser not to clear it when the disk is full (Firefox would show a question)
    return full;
  }
  /* chats that came from another device join the ones here */
  async function gather(list) { const l = await all(), dead = gone(); for (const t of list) { if (dead.has(t.id)) continue; const o = l.find(x => x.id === t.id); if (!o || t.at > o.at || t.turns.some(x => !o.turns.some(y => y.id === x.id))) await save(t); } return all(); }
  async function drop(x) { put(GONE, [{ id: x, at: Date.now() }, ...get(GONE, []).filter?.(g => g?.id !== x) || []].slice(0, 600)); cache = (await all()).filter(t => t.id !== x); mem.delete(keyOf(x)); try { await work('readwrite', s => s.delete(keyOf(x))); } catch {} }

  /* the account was deleted: its chats go too */
  async function wipe() { cache = null; mem.clear(); await work('readwrite', s => s.clear()); dispatchEvent(new CustomEvent('revi-wiped')); } // every saved chat, on this device
  async function erase(owner) { cache = null; mem.clear(); const l = (await work('readonly', s => s.getAll())) || []; await work('readwrite', s => { l.filter(r => r.owner === owner).forEach(r => s.delete(r.key)); }); }
  const fresh = () => { cache = null; return all(); };

  /* ---------- an older chat about the same thing ---------- */
  const BACK = /\b(?:last time|earlier|yesterday|last (?:week|month)|the other day|we (?:talked|spoke|discussed)|(?:you|i) (?:said|told|asked)|remember when|as before|same as before)\b/i;
  async function recall(q, not, first) {
    const w = words(q), asked = BACK.test(q); if (!first && !asked) return null; if (w.length < (asked ? 1 : 2)) return null; const l = (await all()).filter(t => t.id !== not).slice(0, 1500); if (!l.length) return null;
    const rows = l.flatMap(t => t.turns.map(x => ({ t, x, q: new Set(words(x.q)), a: new Set(words(x.a.slice(0, 3000))) }))), idf = w.map(v => Math.log(1 + rows.length / (1 + rows.filter(r => r.q.has(v) || r.a.has(v)).length)));
    let best = null; for (const r of rows) { let s = 0, hit = 0; w.forEach((v, i) => { if (r.q.has(v)) { s += idf[i] * 2; hit++; } else if (r.a.has(v)) { s += idf[i] * .7; hit += .5; } }); if (hit >= (asked ? 1 : Math.max(2, w.length * .6)) && (!best || s > best.s)) best = { s, r }; }
    if (!best) return null; const { t, x } = best.r; return { id: t.id, title: short(t.t || x.q, 70), text: `\n\nFROM AN EARLIER CHAT WITH THIS STUDENT (${new Date(x.at || t.at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })})\nQ: ${short(x.q, 200)}\nA: ${short(x.a.replace(/\s*\[\d+\]/g, ''), LIMIT?.local === false ? 900 : 420)}` };
  }

  /* ---------- a long chat: a summary of the start, then the newest questions in full ---------- */
  const line = (t, n) => `Q: ${short(t.q, 300)}\nA: ${short(t.a.replace(/\s*\[\d+\]/g, ''), n)}`;
  function split(talk, before) { const at = talk?.sum ? before.findIndex(t => t.id === talk.sumTo) : -1; return { sum: talk?.sum && (at >= 0 || !before.some(t => t.id === talk.sumTo)) ? talk.sum : '', rest: before.slice(at + 1) }; }
  function earlier(talk, before) {
    const { sum, rest } = split(talk, before), max = room() - tokens(sum), out = []; let n = 0;
    for (const t of [...rest].reverse()) { const s = line(t, out.length ? out.length > 1 ? 260 : 700 : 1500), c = tokens(s); if (out.length && n + c > max) break; out.unshift(s); n += c; }
    return { sum, text: (sum ? '\n\nNOTES OF THIS CHAT SO FAR\n' + sum : '') + (out.length ? '\n\nEARLIER IN THIS CHAT\n' + out.join('\n') : ''), left: rest.length - out.length };
  }
  const when = () => ['soon', 'off'].includes(get(WHEN, '')) ? get(WHEN, '') : 'auto';
  /* a fact counts only when most of its words were really said by the student */
  const fits = (t, said) => { const w = words(t.replace(/\b(?:student|studies|study|named?|called)\b/gi, '')), s = words(said); return w.length > 0 && w.filter(x => s.includes(x)).length >= w.length * .6; };
  let job = null, timer = 0;
  /* is there enough old text to be worth a summary? The newest two questions always stay in full */
  function due(talk, force) { const done = talk.turns.filter(t => t.a), { rest } = split(talk, done), old = rest.slice(0, force ? -1 : -2); return old.length && (force || when() !== 'off' && tokens(old.map(t => line(t, 1500)).join('\n')) > room() * (when() === 'soon' ? .15 : .4)) ? old : null; }
  async function compact(talk, force) {
    const old = due(talk, force); if (!old || !B().ready?.()) return false; job?.abort(); const c = job = new AbortController(), cap = room() * 2; let text = ''; const use = [];
    for (const t of old) { const s = line(t, 1200); if (use.length && tokens(text + s) > cap) break; text += '\n' + s; use.push(t); }
    const own = get(LEARN, true) !== false;
    try {
      const r = await B().ask([{ role: 'user', content: `Update the notes of a chat between a student and an assistant. Keep what a reader needs to go on with the chat: what the student wants, facts and numbers that were found, choices made, and questions still open. At most 9 short lines starting with "- ", at most 150 words in all. Do not add anything new.${own ? '\nThen, only when the student said something lasting about themself (name, course, school, goal, what they like or find hard), add one line for each that starts with REMEMBER: and says it in a few words. Most chats have none: then add no such line. A question about a topic is not a fact about the student.' : ''}${talk.sum ? '\n\nNOTES SO FAR\n' + talk.sum : ''}\n\nNEW PART OF THE CHAT${text}` }], { signal: c.signal, temperature: .2, reviSize: 4, max_tokens: 420, cache: false });
      if (c.signal.aborted) return false; const raw = String(r?.text ?? r ?? ''), said = same(use.map(t => t.q).join(' ')), notes = [];
      for (const l of raw.split('\n')) { const m = /^\W*REMEMBER\W*:?\s*(.+)$/i.exec(l.trim()); if (m) { if (own && /\b(?:i|my|me|i'm|im)\b/i.test(use.map(t => t.q).join(' ')) && fits(m[1], said)) learn(m[1].replace(/\*+/g, '').replace(/^(?:the )?student(?:['’]s)? /i, '').replace(/^(?:his|her|their) /i, ''), 'ai'); } else if (l.trim() && !/^(?:here (?:are|is)|notes)\b.*:?$/i.test(l.trim())) notes.push('- ' + l.trim().replace(/^[-*•\s]+/, '').replace(/\*\*/g, '')); }
      if (!notes.length) return false; talk.sum = short(notes.slice(0, 12).join('\u0001'), 1500).split('\u0001').join('\n'); talk.sumTo = use.at(-1).id; talk.sumAt = Date.now(); return true;
    } catch { return false; } finally { if (job === c) job = null; }
  }
  /* after an answer, when nothing else is running */
  function later(talk, done) { clearTimeout(timer); if (due(talk)) timer = setTimeout(async () => { if (await compact(talk)) done?.(talk); }, 1500); }
  const wait = () => { clearTimeout(timer); job?.abort(); };

  /* ---------- the talking page: its chats are kept too ---------- */
  let voice = null;
  function said(q, a, by) { if (!voice || Date.now() - voice.at > 36e5 * 6) voice = { id: 'v' + id(), t: short(q, 120), at: 0, voice: true, turns: [] }; voice.at = Date.now(); voice.turns.push({ id: id(), q: String(q).slice(0, 2000), a: String(a).slice(0, 9000), src: [], next: [], by: by || '', focus: 'none', at: Date.now(), steps: {} }); A().keep?.(voice); later(voice, () => A().keep?.(voice)); }
  const voiceNotes = () => voice?.sum ? '\n\nNOTES OF THIS CHAT SO FAR\n' + voice.sum : '';

  /* ---------- the ring and its window ---------- */
  const PARTS = [['rules', 'Instructions', '#3a78d0'], ['src', 'Sources', '#d08a10'], ['you', 'About you', '#a34a8c'], ['sum', 'Summary of older questions', '#1a9b80'], ['chat', 'This chat', '#dc5a36'], ['old', 'From an older chat', '#7a6bd2'], ['room', 'Kept for the answer', 'color-mix(in srgb,var(--mut) 60%,transparent)']];
  const share = u => { const n = PARTS.reduce((s, [p]) => s + (p === 'room' ? 0 : u?.[p] || 0), 0); return { n, part: Math.min(1, n / (LIMIT?.size || 8192)) }; };
  const pct = p => p < .01 ? '<1%' : Math.round(p * 100) + '%';
  const ring = u => { const p = share(u).part; return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="3" opacity=".25"/><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="${(p * 56.5).toFixed(1)} 57" transform="rotate(-90 12 12)"/></svg>`; };
  const css = `.rm{width:min(480px,calc(100vw - 24px));max-height:calc(100dvh - 24px);margin:auto;padding:20px;border:1px solid var(--line);border-radius:14px;background:var(--pop,var(--bg));color:var(--ink);overflow:auto;font-size:16px;line-height:1.5}.rm::backdrop{background:rgba(0,0,0,.6);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}.rm{border-radius:20px!important;padding:22px 22px 18px!important;box-shadow:0 30px 80px #0008}.rm:focus{outline:none}.rm h4{padding-top:16px;border-top:1px solid var(--line)}.rm-x:focus:not(:focus-visible){outline:none}.rm-x:hover{background:color-mix(in srgb,currentColor 10%,transparent)}.rm-del{color:#ff8f8f!important;border-color:#ff8f8f66!important}.rm-del.on{background:#ff5a5a!important;color:#fff!important;border-color:#ff5a5a!important}.rm *{box-sizing:border-box}.rm h3,.rm h4,.rm p,.rm ul{margin:0;padding:0;list-style:none}.rm h3{font-size:20px}.rm h4{margin:24px 0 8px;font-size:16px}.rm small,.rm .m{color:var(--mut);font-size:14px}
  .rm-h{display:flex;align-items:center;justify-content:space-between}.rm-x{display:grid;place-items:center;width:44px;height:44px;margin:-8px -10px -8px 0;padding:0;border:0;border-radius:10px;background:none;color:inherit;cursor:pointer}.rm-n{display:flex;justify-content:space-between;align-items:baseline;margin:12px 0 8px!important}.rm-n b{font-size:18px}
  .rm-bar{display:flex;gap:2px;height:10px;border-radius:5px;overflow:hidden;background:color-mix(in srgb,var(--mut) 25%,transparent)}.rm-bar i{flex:none;min-width:2px;background:var(--c)}.rm-l{display:grid;margin-top:10px!important}.rm-l li{display:flex;align-items:center;gap:10px;min-height:32px;font-size:15px}.rm-l li>i{flex:none;width:12px;height:12px;border-radius:3px;background:var(--c)}.rm-l li>span:last-child{margin-left:auto;color:var(--mut);font-variant-numeric:tabular-nums}
  .rm-r{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;border-top:1px solid var(--line)}.rm-r select{width:auto;min-height:44px;margin:0}.rm-r input[type=checkbox]{width:20px;height:20px;margin:0}.rm-f li{display:flex;align-items:center;gap:8px;min-height:46px;border-top:1px solid var(--line);overflow-wrap:anywhere}.rm-f li span{flex:1;min-width:0}.rm-f .rm-x{margin:0 -10px 0 0;color:var(--mut)}.rm form{display:flex;gap:8px;margin:4px 0 8px}.rm form input{flex:1;min-width:0;min-height:44px;margin:0}.rm form .btn,.rm .row .btn{flex:none;margin:0}.rm .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.rm-s{white-space:pre-wrap;font-size:15px}.rm summary{min-height:44px;padding:10px 0;cursor:pointer;font-size:15px;font-weight:600}`;
  const X = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const size = n => n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + ' KB' : (n / 1e6).toFixed(1) + ' MB';
  /* the memory meter: what the AI read for the last question, out of what it can read at once */
  function meter(u) {
    u = u || {}; const { n, part } = share(u), max = LIMIT?.size || 8192, free = Math.max(0, max - n - (u.room || 0));
    const seg = PARTS.filter(([p]) => u[p]);
    return `<div style="padding:4px 0 10px"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><b>Memory ${pct(part)} used</b><small style="opacity:.75">${k(n)} of ${k(max)} · ${LIMIT ? LIMIT.local ? 'LM Studio' : esc(LIMIT.name || 'online AI') : 'checking…'}</small></div>
      <div role="img" aria-label="${pct(part)} of what the AI can read at once" style="display:flex;gap:2px;height:8px;margin:8px 0;border-radius:4px;overflow:hidden;background:color-mix(in srgb,currentColor 15%,transparent)">${seg.map(([p, , c]) => `<i style="flex:none;min-width:2px;width:${(u[p] / max * 100).toFixed(2)}%;background:${c}"></i>`).join('')}</div>
      <div style="display:flex;flex-wrap:wrap;gap:4px 12px;font-size:13px;opacity:.85">${seg.map(([p, t, c]) => `<span><i style="display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px;background:${c}"></i>${t} ${k(u[p])}</span>`).join('')}<span>Free ${k(free)}</span></div>
      <small style="display:block;margin-top:6px;opacity:.7">${window.reviMemory?.lastUse ? 'From your last question.' : 'An estimate until you ask something.'} 1K is about 750 words.</small></div>`;
  }
  async function panel(talk, use, done) {
    const d = document.createElement('dialog'); d.className = 'rm'; d.setAttribute('aria-labelledby', 'rm-h'); document.body.append(d); d.addEventListener('close', () => { d.remove(); done?.(); }); let busy = false, safe = false, sure = false;
    await limit(true); try { safe = await navigator.storage?.persisted?.() || false; } catch {} let kept = await all();
    const draw = () => {
      const u = use?.() || {}, { n, part } = share(u), max = LIMIT.size, days = +get(DAYS, 0) || 0, mine = facts(), older = talk && due(talk, true), at = d.scrollTop;
      d.innerHTML = `<style>${css}</style><div class="rm-h"><h3 id="rm-h">Revi’s memory</h3><button type="button" class="rm-x" data-m="x" aria-label="Close">${X}</button></div>
      ${use ? meter(use()) : ''}<div class="rm-r" style="margin-top:4px"><label for="rm-w">Summarise older questions</label><select id="rm-w">${[['auto', 'By itself'], ['soon', 'Sooner, uses less'], ['off', 'Only when I press']].map(([v, t]) => `<option value="${v}"${when() === v ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
      ${older || busy ? `<div class="row"><button type="button" class="btn alt" data-m="sum"${busy ? ' disabled' : ''}>${busy ? 'Summarising…' : 'Summarise now'}</button></div>` : ''}${talk?.sum ? `<details><summary>Summary of this chat</summary><p class="rm-s">${esc(talk.sum)}</p></details>` : ''}
      <h4>What Revi knows about you</h4><form data-m="add"><input type="text" maxlength="160" placeholder="I study AI at NYP" aria-label="Something Revi should remember"><button type="submit" class="btn">Add</button></form>
      ${mine.length ? `<ul class="rm-f">${mine.map(f => `<li><span>${esc(f.t)}</span><button type="button" class="rm-x" data-m="del" data-id="${esc(f.id)}" aria-label="Forget: ${esc(f.t)}">${X}</button></li>`).join('')}</ul>` : '<p class="m">Nothing yet. You can also type “remember that …” in the chat.</p>'}
      <label class="rm-r"><span>Learn about me from my chats</span><input type="checkbox" data-m="learn"${get(LEARN, true) !== false ? ' checked' : ''}></label><p class="m">The same on all your devices. These facts go to the AI you use with each question.</p>
      <h4>Saved chats</h4><p>${kept.length} ${kept.length === 1 ? 'chat' : 'chats'}, ${kept.reduce((s, t) => s + t.turns.length, 0)} questions, ${size(JSON.stringify(kept).length)}</p>
      <p class="m">${days ? `Chats older than ${days} ${days === 1 ? 'day are' : 'days are'} deleted. Change this in Settings.` : 'Kept until you delete them.'} All are in this browser${safe ? ', protected from clean-up by the browser' : ''}. The newest 40 are on your other devices too.</p>${kept.length ? `<div class="row"><button type="button" class="btn alt" data-m="file">Save all as a file</button><button type="button" class="btn alt rm-del${sure ? ' on' : ''}" data-m="wipe">${sure ? `Tap again to delete ${kept.length} ${kept.length === 1 ? 'chat' : 'chats'}` : 'Delete all chats'}</button></div>${sure ? '<p class="m" role="status">This cannot be undone. Save them as a file first if you may need them.</p>' : ''}` : ''}`;
      d.scrollTop = at;
    };
    draw(); d.showModal(); d.querySelector('.rm-x')?.blur(); d.focus?.(); // no big ring on the close button when it opens
    d.addEventListener('submit', e => { e.preventDefault(); const i = d.querySelector('form input'); if (learn(i.value)) { draw(); d.querySelector('form input').focus({ preventScroll: true }); } });
    d.addEventListener('change', e => { if (e.target.id === 'rm-w') { put(WHEN, e.target.value); draw(); } if (e.target.dataset.m === 'learn') put(LEARN, e.target.checked); });
    d.addEventListener('click', async e => {
      const b = e.target.closest('[data-m]'), m = b?.dataset.m; if (e.target === d || m === 'x') return d.close(); if (m === 'del') { forget(b.dataset.id); draw(); }
      if (m === 'wipe') { if (!sure) { sure = true; draw(); return; } sure = false; await wipe(); kept = await all(); A().keep?.(null); if (d.isConnected) { draw(); d.querySelector('h4:last-of-type')?.insertAdjacentHTML('afterend', '<p class="m" role="status">All chats deleted.</p>'); } return; }
      if (sure && m !== 'wipe') { sure = false; draw(); }
      if (m === 'file') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([markdown(kept)], { type: 'text/markdown' })); a.download = 'revi-chats-' + new Date().toLocaleDateString('en-CA') + '.md'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
      if (m === 'sum') { busy = true; draw(); const ok = await compact(talk, true); busy = false; if (ok) A().keep?.(talk); if (!d.isConnected) return; draw(); if (!ok) d.querySelector('[data-m=sum]')?.insertAdjacentHTML('afterend', '<p class="m" role="status">The AI did not answer. Try again.</p>'); else d.querySelector('details')?.setAttribute('open', ''); }
    });
  }
  /* one file with every chat. It opens in Obsidian or any text app */
  const markdown = l => '# Chats with Revi\n\n' + l.map(t => `## ${short(t.t || t.turns[0].q, 120)}\n\n${new Date(t.at).toLocaleString('en-SG')}\n\n` + t.turns.map(x => `### ${short(x.q, 300)}\n\n${x.a}${x.src?.some(s => s.u) ? '\n\n' + x.src.map((s, i) => s.u ? `${i + 1}. [${s.t.replace(/[[\]]/g, '')}](${s.u})` : `${i + 1}. ${s.t}`).join('\n') : ''}`).join('\n\n')).join('\n\n---\n\n') + '\n';

  addEventListener('lil-sync', e => { if (e.detail?.some?.(x => x === GONE || x === DAYS)) cache = null; });
  window.reviMemory = { wipe, secret, tokens, limit, facts, learn, told, noteCorrection, forget, about, all, fresh, erase, save, gather, drop, recall, earlier, compact, later, wait, said, voiceNotes, voiceEnd: () => { voice = null; }, used: u => share(u || {}).part, voiceId: () => voice?.id || '', voiceTalk: () => voice, voiceUse: () => window.reviMemory.lastUse || (() => { const l = voice?.turns.slice(LIMIT?.local === false ? -6 : -2) || []; return { rules: 420, you: tokens(about(voice?.turns.at(-1)?.q || '')), sum: tokens(voice?.sum), chat: tokens(l.map(t => line(t, 900)).join('')), room: LIMIT?.local === false ? 4000 : 2000 }; })(), meter, ring, share, pct, panel, markdown, get size() { return LIMIT?.size || 8192; } };
})();
