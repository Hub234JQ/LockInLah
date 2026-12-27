/* Revi CRUD Actions & Safety Gate (window.reviActions).
   Parses imperative app commands, validates plans, enforces guest read-only,
   requires confirmation for delete/bulk edits, and provides 1-click Undo. */
(() => {
  'use strict';
  const UNDO_KEY = 'rq-revi-undo';
  const MAX_UNDO = 10;
  const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  const ORDINALS = { first: 0, '1st': 0, second: 1, '2nd': 1, third: 2, '3rd': 2, fourth: 3, '4th': 3, fifth: 4, '5th': 4, last: -1 };
  const ALLOWED_OPS = {
    notes: new Set(['add', 'update', 'toggle', 'remove']),
    timetable: new Set(['addEvent', 'updateEvent', 'removeEvent']),
    tracker: new Set(['addTask', 'updateTask', 'toggleTask', 'removeTask']),
    projects: new Set(['rename', 'addTopic', 'removeTopic']),
    manga: new Set(['markRead']),
  };

  const pendingConfirm = new Map();
  const pendingClarify = new Map();
  const memoryUndo = [];
  let seq = 0;
  const uid = p => `${p}_${Date.now().toString(36)}_${++seq}`;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function pad2(n) { return String(n).padStart(2, '0'); }
  function isoOf(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }

  function validateDate(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim());
    if (!m) return false;
    const y = +m[1], mo = +m[2], day = +m[3];
    if (mo < 1 || mo > 12 || day < 1 || day > 31) return false;
    const d = new Date(y, mo - 1, day);
    return d.getFullYear() === y && d.getMonth() === mo - 1 && d.getDate() === day;
  }

  function validateTime(s) {
    const m = /^(\d{2}):(\d{2})$/.exec(String(s || '').trim());
    if (!m) return false;
    const h = +m[1], min = +m[2];
    return h >= 0 && h <= 23 && min >= 0 && min <= 59;
  }

  function parseDateToken(raw, now = new Date()) {
    const t = String(raw || '').trim().toLowerCase().replace(/^on\s+/, '').replace(/(\d)(st|nd|rd|th)\b/g, '$1').trim();
    if (!t) return { ok: true, value: '' };
    if (t === 'today') return { ok: true, value: isoOf(now) };
    if (t === 'tomorrow') { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1); return { ok: true, value: isoOf(d) }; }
    let m;
    if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t))) {
      const iso = `${m[1]}-${pad2(+m[2])}-${pad2(+m[3])}`;
      return validateDate(iso) ? { ok: true, value: iso } : { ok: false, error: `Invalid date "${raw.trim()}".` };
    }
    if ((m = /^(\d{1,2})\s+([a-z]{3,9})(?:\s+(\d{4}))?$/.exec(t))) {
      const mo = MONTHS[m[2].slice(0, 3)];
      if (!mo) return { ok: false, error: `Unknown month in "${raw.trim()}".` };
      const day = +m[1];
      let y = m[3] ? +m[3] : now.getFullYear();
      let iso = `${y}-${pad2(mo)}-${pad2(day)}`;
      if (!validateDate(iso)) return { ok: false, error: `Invalid date "${raw.trim()}".` };
      if (!m[3]) {
        const cand = new Date(y, mo - 1, day);
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (cand < today) { y += 1; iso = `${y}-${pad2(mo)}-${pad2(day)}`; }
      }
      return { ok: true, value: iso };
    }
    if ((m = /^([a-z]{3,9})\s+(\d{1,2})(?:\s+(\d{4}))?$/.exec(t))) {
      const mo = MONTHS[m[1].slice(0, 3)];
      if (!mo) return { ok: false, error: `Unknown month in "${raw.trim()}".` };
      const day = +m[2];
      let y = m[3] ? +m[3] : now.getFullYear();
      let iso = `${y}-${pad2(mo)}-${pad2(day)}`;
      if (!validateDate(iso)) return { ok: false, error: `Invalid date "${raw.trim()}".` };
      if (!m[3]) {
        const cand = new Date(y, mo - 1, day);
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (cand < today) { y += 1; iso = `${y}-${pad2(mo)}-${pad2(day)}`; }
      }
      return { ok: true, value: iso };
    }
    return { ok: false, error: `Invalid date "${raw.trim()}".` };
  }

  function parseTimeToken(raw) {
    const t = String(raw || '').trim().toLowerCase().replace(/^at\s+/, '').trim();
    if (!t) return { ok: true, value: '' };
    let m;
    if ((m = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/.exec(t))) {
      let h = +m[1]; const min = m[2] ? +m[2] : 0; const ap = m[3];
      if (h < 1 || h > 12 || min > 59) return { ok: false, error: `Invalid time "${raw.trim()}".` };
      if (ap === 'pm' && h !== 12) h += 12;
      if (ap === 'am' && h === 12) h = 0;
      return { ok: true, value: `${pad2(h)}:${pad2(min)}` };
    }
    if ((m = /^(\d{1,2}):(\d{2})$/.exec(t))) {
      const out = `${pad2(+m[1])}:${m[2]}`;
      return validateTime(out) ? { ok: true, value: out } : { ok: false, error: `Invalid time "${raw.trim()}".` };
    }
    return { ok: false, error: `Invalid time "${raw.trim()}".` };
  }

  function stripQuotes(s) {
    const t = String(s || '').trim();
    if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'")) || (t.startsWith('“') && t.endsWith('”'))) {
      return t.slice(1, -1).trim();
    }
    return t;
  }

  function extractDateTime(text, now) {
    let s = String(text || '').trim();
    let date = '', time = '', error = '';
    const tm = /\b(?:at\s+)(\d{1,2}(?::\d{2})?\s*(?:am|pm)|\d{1,2}:\d{2})\b/i.exec(s);
    if (tm) {
      const p = parseTimeToken(tm[1]);
      if (!p.ok) return { text: s, date: '', time: '', error: p.error };
      time = p.value;
      s = (s.slice(0, tm.index) + ' ' + s.slice(tm.index + tm[0].length)).replace(/\s+/g, ' ').trim();
    }
    const dm = /\b(?:on\s+|due\s+)?(\d{4}-\d{1,2}-\d{1,2}|today|tomorrow|\d{1,2}(?:st|nd|rd|th)?\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:\s+\d{4})?|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:\s+\d{4})?)\b/i.exec(s);
    if (dm) {
      const p = parseDateToken(dm[1], now);
      if (!p.ok) return { text: s, date: '', time, error: p.error };
      date = p.value;
      s = (s.slice(0, dm.index) + ' ' + s.slice(dm.index + dm[0].length)).replace(/\s+/g, ' ').trim();
    }
    return { text: s, date, time, error };
  }

  /* Deterministic parser for imperative LockInLah CRUD commands */
  function parseCommand(input, now = new Date()) {
    const raw = String(input || '').trim();
    if (!raw || raw.length > 500) return null;
    // Strip polite prefix without touching quoted payload
    const q = raw.replace(/^(?:(?:hey|hi|ok|please|pls|can you|could you|help me(?: to)?)\s+)+/i, '').replace(/[.!?]+$/, '').trim();
    let m;

    // 1. MANGA: mark chapter 12 read for One Piece
    if ((m = /^mark\s+(?:chapter|ch\.?)\s*(\d+(?:\.\d+)?)\s*(?:as\s+)?read\s+(?:for|of|in)\s+(.+)$/i.exec(q)) ||
        (m = /^mark\s+(.+?)\s+(?:chapter|ch\.?)\s*(\d+(?:\.\d+)?)\s*(?:as\s+)?read$/i.exec(q))) {
      const isFirst = /^mark\s+(?:chapter|ch\.?)/i.test(q);
      const chapter = +(isFirst ? m[1] : m[2]);
      const title = stripQuotes(isFirst ? m[2] : m[1]);
      return { domain: 'manga', op: 'markRead', query: title, data: { titleOrId: title, chapter } };
    }

    // 2. PROJECTS: rename / add topic / remove topic
    // the kind of thing named first: "rename project ML to AI", "delete task lab 4", "delete event gym"
    if ((m = /^rename\s+(?:my\s+|the\s+)?project\s+(.+?)\s+to\s+(.+)$/i.exec(q))) {
      return { domain: 'projects', op: 'rename', query: stripQuotes(m[1]), data: { name: stripQuotes(m[2]) } };
    }
    if ((m = /^(?:delete|remove)\s+(?:my\s+|the\s+)?(?:task|to-?do)\s+(?!all\b)(.+)$/i.exec(q))) {
      return { domain: 'tracker', op: 'removeTask', query: stripQuotes(m[1]) };
    }
    if ((m = /^(?:delete|remove|cancel)\s+(?:my\s+|the\s+)?(?:event|class|lesson|test|exam)\s+(?!all\b)(.+)$/i.exec(q))) {
      return { domain: 'timetable', op: 'removeEvent', query: stripQuotes(m[1]) };
    }
    if ((m = /^rename\s+(?:my\s+|the\s+)?(?:(.+?)\s+)?project\s+to\s+(.+)$/i.exec(q))) {
      return { domain: 'projects', op: 'rename', query: stripQuotes(m[1] || ''), data: { name: stripQuotes(m[2]) } };
    }
    if ((m = /^(?:add|create)\s+(?:a\s+|new\s+)?topic\s+(.+?)(?:\s+(?:to|in)\s+(?:my\s+|the\s+)?(?:(.+?)\s+)?project)?$/i.exec(q))) {
      return { domain: 'projects', op: 'addTopic', query: stripQuotes(m[2] || ''), data: { title: stripQuotes(m[1]) } };
    }
    if ((m = /^(?:delete|remove)\s+(?:the\s+|my\s+)?topic\s+(.+?)(?:\s+(?:from|in)\s+(?:my\s+|the\s+)?(?:(.+?)\s+)?project)?$/i.exec(q))) {
      return { domain: 'projects', op: 'removeTopic', query: stripQuotes(m[1]), projectQuery: stripQuotes(m[2] || '') };
    }

    // 3. TRACKER: add / toggle / update / remove
    if ((m = /^(?:add|create)\s+(?:a\s+|new\s+)?(?:to-?do|task)\s+(?:to\s+|for\s+|:\s*)?(.+?)(?:\s+(?:in|to)\s+(?:my\s+)?tracker)?$/i.exec(q)) && /\b(?:to-?do|task|tracker)\b/i.test(q)) {
      const rest = m[1].replace(/\s+(?:in|to)\s+(?:my\s+)?tracker$/i, '').trim();
      const quoted = /^["'“]/.test(rest);
      const dt = quoted ? { text: stripQuotes(rest), date: '', time: '', error: '' } : extractDateTime(rest, now);
      if (dt.error) return { error: dt.error };
      return { domain: 'tracker', op: 'addTask', data: { title: stripQuotes(dt.text), due: dt.date } };
    }
    if ((m = /^(?:delete|remove)\s+(?:all\s+)?(?:my\s+|the\s+)?(.+?)\s+(?:to-?dos?|tasks?)(?:\s+(?:in|from)\s+(?:my\s+)?tracker)?$/i.exec(q))) {
      const bulk = /\ball\b/i.test(q);
      const target = stripQuotes(m[1]);
      const ord = Object.hasOwn(ORDINALS, target.toLowerCase()) ? ORDINALS[target.toLowerCase()] : null;
      return { domain: 'tracker', op: 'removeTask', query: ord === null ? target : '', ordinal: ord, bulk };
    }
    if ((m = /^(?:delete|remove)\s+(?:all\s+)(?:my\s+)?(?:to-?dos?|tasks?)(?:\s+(?:in|from)\s+(?:my\s+)?tracker)?$/i.exec(q))) {
      return { domain: 'tracker', op: 'removeTask', query: '', bulk: true };
    }
    if ((m = /^(?:mark|set|tick|check)\s+(?:all\s+)?(?:my\s+|the\s+)?(.+?)\s+(?:to-?dos?|tasks?)(?:\s+(?:in\s+)?(?:my\s+)?tracker)?\s+(?:as\s+)?(done|complete(?:d)?|undone|not done)$/i.exec(q))) {
      const done = !/^(?:undone|not done)$/i.test(m[2]);
      const bulk = /\ball\b/i.test(q);
      const target = stripQuotes(m[1]);
      const ord = Object.hasOwn(ORDINALS, target.toLowerCase()) ? ORDINALS[target.toLowerCase()] : null;
      return { domain: 'tracker', op: 'toggleTask', query: ord === null ? target : '', ordinal: ord, bulk, data: { done } };
    }
    if ((m = /^(?:change|update|edit|rename)\s+(?:my\s+|the\s+)?(.+?)\s+(?:to-?do|task)(?:\s+(?:in\s+)?(?:my\s+)?tracker)?\s+(?:due\s+date\s+)?to\s+(.+)$/i.exec(q))) {
      const isDue = /\bdue\s+date\b/i.test(q);
      if (isDue) {
        const p = parseDateToken(m[2], now);
        if (!p.ok) return { error: p.error };
        return { domain: 'tracker', op: 'updateTask', query: stripQuotes(m[1]), patch: { due: p.value } };
      }
      return { domain: 'tracker', op: 'updateTask', query: stripQuotes(m[1]), patch: { title: stripQuotes(m[2]) } };
    }

    // 4. TIMETABLE: add / update / remove event/test/exam/class/deadline
    if ((m = /^(?:add|schedule|create)\s+(?:a\s+|an\s+|new\s+)?(class|lesson|test|exam|deadline|event)\s+(?:for\s+|:\s*)?(.+)$/i.exec(q))) {
      const kind = m[1].toLowerCase();
      const dt = extractDateTime(m[2], now);
      if (dt.error) return { error: dt.error };
      return { domain: 'timetable', op: 'addEvent', data: { title: stripQuotes(dt.text), date: dt.date, time: dt.time, kind } };
    }
    if ((m = /^(?:change|move|reschedule|update)\s+(?:my\s+|the\s+)?(.+?)\s+(test|exam|class|lesson|event|deadline)(?:\s+(date|time))?\s+to\s+(.+)$/i.exec(q))) {
      const query = `${m[1]} ${m[2]}`.trim();
      const field = (m[3] || '').toLowerCase();
      const valRaw = m[4].trim();
      if (field === 'time' || (!field && /^\d{1,2}(?::\d{2})?\s*(?:am|pm)?$/i.test(valRaw) && /:|am|pm/i.test(valRaw))) {
        const pt = parseTimeToken(valRaw);
        if (!pt.ok) return { error: pt.error };
        return { domain: 'timetable', op: 'updateEvent', query, patch: { time: pt.value } };
      }
      const pd = parseDateToken(valRaw, now);
      if (!pd.ok) return { error: pd.error };
      return { domain: 'timetable', op: 'updateEvent', query, patch: { date: pd.value } };
    }
    if ((m = /^(?:delete|remove|cancel)\s+(?:all\s+)?(?:my\s+|the\s+)?(.+?)\s+(test|exam|class|lesson|event|deadline)s?$/i.exec(q))) {
      return { domain: 'timetable', op: 'removeEvent', query: `${m[1]} ${m[2]}`.trim(), bulk: /\ball\b/i.test(q) };
    }

    // 5. NOTES / REMINDERS: add / toggle / update / remove
    if ((m = /^(?:add|create|make|save|new)\s+(?:a\s+|new\s+)?(?:note|reminder)(?:\s+(?:to|about|for|:))?\s+(.+)$/i.exec(q))) {
      const body = m[1].trim();
      // Quoted payload is stored literally (prevents prompt injection inside quotes from being parsed)
      const qMatch = /^["'“]([^"'”]+)["'”](.*)$/.exec(body);
      if (qMatch) {
        const dt = extractDateTime(qMatch[2], now);
        if (dt.error) return { error: dt.error };
        return { domain: 'notes', op: 'add', data: { title: qMatch[1].trim(), date: dt.date, time: dt.time, desc: '' } };
      }
      const dt = extractDateTime(body, now);
      if (dt.error) return { error: dt.error };
      return { domain: 'notes', op: 'add', data: { title: stripQuotes(dt.text), date: dt.date, time: dt.time, desc: '' } };
    }
    // "remind me to call mum tomorrow 3pm" is a new reminder
    if ((m = /^remind\s+me\s+(?:to\s+|about\s+|that\s+)?(.+)$/i.exec(q))) {
      const qm = /^["'“]([^"'”]+)["'”](.*)$/.exec(m[1].trim()), dt = extractDateTime(qm ? qm[2] : m[1], now);
      if (dt.error) return { error: dt.error };
      const title = qm ? qm[1].trim() : stripQuotes(dt.text);
      return title ? { domain: 'notes', op: 'add', data: { title, date: dt.date, time: dt.time, desc: '' } } : { error: 'What should I remind you about?' };
    }
    // the note named after the word: "mark the reminder "buy milk" done", "tick off buy milk", "delete note buy milk", "rename reminder a to b"
    const NAMED = '(?:(?:my|the)\\s+)?(?:note|reminder|to-?do)\\s+';
    if ((m = new RegExp(`^(?:mark|set|tick|check)(?:\\s+off)?\\s+${NAMED}(.+?)(?:\\s+(?:as\\s+)?(done|complete(?:d)?|undone|not done))?$`, 'i').exec(q)) ||
        (m = /^(?:mark|set|tick|check)(?:\s+off)?\s+(["“'][^"”']+["”'])(?:\s+(?:as\s+)?(done|complete(?:d)?|undone|not done))?$/i.exec(q)) ||
        (m = /^tick\s+off\s+(?!all\b)(.+?)()$/i.exec(q))) {
      return { domain: 'notes', op: 'toggle', query: stripQuotes(m[1]), data: { done: !/^(?:undone|not done)$/i.test(m[2] || '') } };
    }
    if ((m = new RegExp(`^(?:delete|remove)\\s+${NAMED}(.+)$`, 'i').exec(q)) || (m = /^(?:delete|remove)\s+(["“'][^"”']+["”'])$/i.exec(q))) {
      return { domain: 'notes', op: 'remove', query: stripQuotes(m[1]) };
    }
    if ((m = new RegExp(`^(?:rename|change|update|edit)\\s+${NAMED}(.+?)\\s+to\\s+(.+)$`, 'i').exec(q))) {
      return { domain: 'notes', op: 'update', query: stripQuotes(m[1]), patch: { title: stripQuotes(m[2]) } };
    }
    if ((m = /^(?:mark|set|tick|check)\s+all\s+(?:my\s+|the\s+)?(?:notes?|reminders?)\s+(?:as\s+)?(done|complete(?:d)?|undone|not done)$/i.exec(q))) {
      return { domain: 'notes', op: 'toggle', query: '', bulk: true, data: { done: !/^(?:undone|not done)$/i.test(m[1]) } };
    }
    if ((m = /^(?:mark|set|tick|check)\s+(?:all\s+)?(?:my\s+|the\s+)?(.+?)\s+(?:notes?|reminders?)\s+(?:as\s+)?(done|complete(?:d)?|undone|not done)$/i.exec(q))) {
      const done = !/^(?:undone|not done)$/i.test(m[2]);
      const bulk = /\ball\b/i.test(q);
      const target = stripQuotes(m[1]);
      return { domain: 'notes', op: 'toggle', query: bulk && /^all$/i.test(target) ? '' : target, bulk, data: { done } };
    }
    if ((m = /^(?:delete|remove|clear)\s+all\s+(?:my\s+)?(?:notes?|reminders?)$/i.exec(q))) {
      return { domain: 'notes', op: 'remove', query: '', bulk: true };
    }
    if ((m = /^(?:delete|remove)\s+(?:my\s+|the\s+)?(.+?)\s+(?:note|reminder)$/i.exec(q))) {
      const target = stripQuotes(m[1]);
      const ord = Object.hasOwn(ORDINALS, target.toLowerCase()) ? ORDINALS[target.toLowerCase()] : null;
      return { domain: 'notes', op: 'remove', query: ord === null ? target : '', ordinal: ord };
    }
    if ((m = /^(?:change|update|move|edit|rename)\s+(?:my\s+|the\s+)?(.+?)\s+(?:note|reminder)(?:\s+(title|date|time|desc(?:ription)?))?\s+to\s+(.+)$/i.exec(q))) {
      const query = stripQuotes(m[1]);
      const field = (m[2] || 'title').toLowerCase();
      const valRaw = m[3].trim();
      if (field === 'date') {
        const pd = parseDateToken(valRaw, now);
        if (!pd.ok) return { error: pd.error };
        return { domain: 'notes', op: 'update', query, patch: { date: pd.value } };
      }
      if (field === 'time') {
        const pt = parseTimeToken(valRaw);
        if (!pt.ok) return { error: pt.error };
        return { domain: 'notes', op: 'update', query, patch: { time: pt.value } };
      }
      if (field.startsWith('desc')) return { domain: 'notes', op: 'update', query, patch: { desc: stripQuotes(valRaw) } };
      return { domain: 'notes', op: 'update', query, patch: { title: stripQuotes(valRaw) } };
    }
    return null;
  }

  /* JSON tool-call plan validator */
  function validatePlan(plan, state = {}) {
    if (!plan || typeof plan !== 'object') return { ok: false, error: 'Missing action plan.' };
    const { domain, op } = plan;
    if (!domain || !ALLOWED_OPS[domain]) return { ok: false, error: `Unknown domain "${domain}".` };
    if (!op || !ALLOWED_OPS[domain].has(op)) return { ok: false, error: `Unsupported operation "${op}" for ${domain}.` };
    const payload = plan.patch || plan.data || {};
    if (payload.date && !validateDate(payload.date)) return { ok: false, error: `Invalid date "${payload.date}".` };
    if (payload.due && !validateDate(payload.due)) return { ok: false, error: `Invalid due date "${payload.due}".` };
    if (payload.time && !validateTime(payload.time)) return { ok: false, error: `Invalid time "${payload.time}".` };
    if (op === 'add' && domain === 'notes' && !String(payload.title || '').trim()) return { ok: false, error: 'A note needs a title.' };
    if (op === 'addTask' && !String(payload.title || payload.name || '').trim()) return { ok: false, error: 'A task needs a title.' };
    if (op === 'addEvent' && !String(payload.title || payload.name || '').trim()) return { ok: false, error: 'An event needs a name.' };
    const needsId = ['update', 'toggle', 'remove', 'updateEvent', 'removeEvent', 'updateTask', 'toggleTask', 'removeTask', 'rename', 'removeTopic'].includes(op);
    if (needsId && plan.id !== undefined) {
      const list = Array.isArray(state[domain]) ? state[domain] : [];
      if (!list.some(x => String(x?.id) === String(plan.id))) {
        return { ok: false, error: `Item "${plan.id}" was not found in ${domain}.` };
      }
    }
    if (Array.isArray(plan.ids)) {
      const list = Array.isArray(state[domain]) ? state[domain] : [];
      const known = new Set(list.map(x => String(x?.id)));
      for (const id of plan.ids) {
        if (!known.has(String(id))) return { ok: false, error: `Item "${id}" was not found in ${domain}.` };
      }
    }
    return { ok: true };
  }

  function crudOf() { return window.aiBridge?.crud || null; }
  function isGuest() {
    if (typeof window.aiBridge?.signedOut === 'function' && window.aiBridge.signedOut()) return true;
    return false;
  }

  function loadUndo() {
    try {
      const raw = JSON.parse(localStorage.getItem(UNDO_KEY) || '[]');
      if (Array.isArray(raw)) return raw;
    } catch {}
    return memoryUndo.slice();
  }
  function saveUndo(list) {
    const trimmed = list.slice(-MAX_UNDO);
    memoryUndo.length = 0;
    memoryUndo.push(...trimmed);
    try { localStorage.setItem(UNDO_KEY, JSON.stringify(trimmed)); } catch {}
  }
  function pushUndo(entry) {
    const list = loadUndo();
    const id = uid('undo');
    list.push({ id, at: Date.now(), ...entry });
    saveUndo(list);
    return id;
  }

  function itemLabel(item) {
    return String(item?.title || item?.name || item?.label || item?.id || 'item').trim();
  }

  function matchItems(list, query, ordinal) {
    const arr = Array.isArray(list) ? list : [];
    if (ordinal !== null && ordinal !== undefined) {
      const idx = ordinal < 0 ? arr.length + ordinal : ordinal;
      return arr[idx] ? [arr[idx]] : [];
    }
    const q = String(query || '').trim().toLowerCase();
    if (!q) return arr;
    const exact = arr.filter(x => itemLabel(x).toLowerCase() === q);
    if (exact.length) return exact;
    const sub = arr.filter(x => itemLabel(x).toLowerCase().includes(q));
    if (sub.length) return sub;
    const toks = q.split(/\s+/).filter(w => w.length > 1);
    if (!toks.length) return [];
    return arr.filter(x => {
      const hay = (itemLabel(x) + ' ' + String(x?.desc || '') + ' ' + String(x?.kind || '')).toLowerCase();
      return toks.every(t => hay.includes(t));
    });
  }

  function callSingle(crud, domain, op, target, plan) {
    const api = crud[domain];
    if (!api || typeof api[op] !== 'function') return { ok: false, error: `Action "${domain}.${op}" is unavailable.` };
    if (op === 'add' || op === 'addEvent' || op === 'addTask') return api[op](plan.data);
    if (op === 'update' || op === 'updateEvent' || op === 'updateTask') return api[op](target.id, plan.patch);
    if (op === 'toggle' || op === 'toggleTask') return api[op](target.id, !!plan.data?.done);
    if (op === 'remove' || op === 'removeEvent' || op === 'removeTask') return api[op](target.id);
    if (op === 'rename') return api.rename(target.id, plan.data?.name);
    if (op === 'addTopic') return api.addTopic(target.id, plan.data?.title);
    if (op === 'removeTopic') return api.removeTopic(plan.projectId || target.projectId, target.id);
    if (op === 'markRead') return api.markRead(plan.data?.titleOrId || target?.id, plan.data?.chapter);
    return { ok: false, error: `Unsupported operation "${op}".` };
  }

  function runImmediate(crud, domain, op, targets, plan) {
    const snapshots = [];
    const results = [];
    for (const target of targets) {
      const res = callSingle(crud, domain, op, target, plan);
      if (!res || !res.ok) return { status: 'error', message: res?.error || 'Could not complete that change.' };
      if (res.snapshot !== undefined) snapshots.push({ domain, snapshot: res.snapshot });
      results.push(res);
    }
    const undoId = snapshots.length ? pushUndo({ domain, op, snapshots }) : null;
    const first = results[0];
    const label = first?.label || (targets[0] ? itemLabel(targets[0]) : plan.data?.title || plan.data?.name || 'item');
    const verbs = {
      add: `Added note “${label}”`,
      update: `Updated note “${label}”`,
      toggle: `${plan.data?.done ? 'Marked' : 'Unmarked'} note “${label}”${plan.data?.done ? ' as done' : ''}`,
      remove: results.length > 1 ? `Deleted ${results.length} notes` : `Deleted note “${label}”`,
      addEvent: `Added “${label}” to your timetable`,
      updateEvent: `Updated “${label}” in your timetable`,
      removeEvent: results.length > 1 ? `Removed ${results.length} timetable events` : `Removed “${label}” from your timetable`,
      addTask: `Added tracker task “${label}”`,
      updateTask: `Updated tracker task “${label}”`,
      toggleTask: `${plan.data?.done ? 'Completed' : 'Reopened'} tracker task “${label}”`,
      removeTask: results.length > 1 ? `Removed ${results.length} tracker tasks` : `Removed tracker task “${label}”`,
      rename: `Renamed project to “${plan.data?.name || label}”`,
      addTopic: `Added topic “${plan.data?.title || label}”`,
      removeTopic: `Removed topic “${label}”`,
      markRead: `Marked chapter ${plan.data?.chapter} read for “${label}”`,
    };
    const msg = (verbs[op] || `Updated ${label}`) + '.';
    return { status: 'done', message: msg, undoId, id: first?.id, item: first?.item, domain, count: results.length };
  }

  function execute(plan, opts = {}) {
    if (!plan) return null;
    if (plan.error) return { status: 'error', message: plan.error };
    if (isGuest()) return { status: 'error', message: 'Sign in to save or edit your LockInLah items. Guest mode is read-only.' };
    const crud = opts.crud || crudOf();
    if (!crud || !crud[plan.domain]) return { status: 'error', message: 'Editing is not available on this page right now.' };

    const api = crud[plan.domain];
    const list = typeof api.list === 'function' ? api.list() : [];
    const check = validatePlan(plan, { [plan.domain]: list });
    if (!check.ok) return { status: 'error', message: check.error };

    const { domain, op } = plan;
    const isCreate = op === 'add' || op === 'addEvent' || op === 'addTask' || op === 'markRead';
    const isDelete = op === 'remove' || op === 'removeEvent' || op === 'removeTask' || op === 'removeTopic';

    if (isCreate) {
      return runImmediate(crud, domain, op, [null], plan);
    }

    // Resolve targets
    let targets = [];
    if (plan.id !== undefined) {
      targets = list.filter(x => String(x?.id) === String(plan.id));
    } else if (Array.isArray(plan.ids)) {
      const set = new Set(plan.ids.map(String));
      targets = list.filter(x => set.has(String(x?.id)));
    } else if (op === 'rename' || op === 'addTopic') {
      targets = plan.query ? matchItems(list, plan.query) : (list.length === 1 ? [list[0]] : list);
    } else {
      targets = matchItems(list, plan.query, plan.ordinal);
    }

    if (!targets.length) {
      return { status: 'error', message: `Could not find a matching item in ${domain}.` };
    }

    if (targets.length > 1 && !plan.bulk && !Array.isArray(plan.ids)) {
      const clarifyId = uid('clarify');
      const choices = targets.slice(0, 6).map(t => ({ id: t.id, label: itemLabel(t) }));
      pendingClarify.set(clarifyId, { plan, crud });
      return {
        status: 'clarify',
        clarifyId,
        question: `More than one item matched in ${domain}. Which one did you mean?`,
        choices,
      };
    }

    // Safety Gate: Delete or Bulk (>1 item) ALWAYS requires explicit confirmation
    if (isDelete || targets.length > 1) {
      const confirmId = uid('confirm');
      const items = targets.map(t => ({ id: t.id, label: itemLabel(t) }));
      pendingConfirm.set(confirmId, { domain, op, targets, plan, crud });
      const labelList = items.slice(0, 4).map(i => `“${i.label}”`).join(', ') + (items.length > 4 ? ` and ${items.length - 4} more` : '');
      const message = isDelete
        ? `Confirm delete: remove ${items.length > 1 ? `${items.length} items (${labelList})` : labelList}?`
        : `Confirm bulk edit: update ${items.length} items (${labelList})?`;
      return { status: 'confirm', confirmId, message, items, destructive: isDelete };
    }

    return runImmediate(crud, domain, op, targets, plan);
  }

  function confirm(confirmId) {
    const entry = pendingConfirm.get(confirmId);
    if (!entry) return { status: 'error', message: 'That confirmation has expired.' };
    pendingConfirm.delete(confirmId);
    if (isGuest()) return { status: 'error', message: 'Sign in to save or edit your LockInLah items. Guest mode is read-only.' };
    return runImmediate(entry.crud, entry.domain, entry.op, entry.targets, entry.plan);
  }

  function cancel(confirmId) {
    pendingConfirm.delete(confirmId);
    return { status: 'cancelled', message: 'Cancelled. Nothing was changed.' };
  }

  function choose(clarifyId, itemId) {
    const entry = pendingClarify.get(clarifyId);
    if (!entry) return { status: 'error', message: 'That selection has expired.' };
    pendingClarify.delete(clarifyId);
    return execute({ ...entry.plan, id: itemId }, { crud: entry.crud });
  }

  function undo(undoId) {
    if (isGuest()) return { status: 'error', message: 'Sign in to undo changes.' };
    const list = loadUndo();
    const idx = undoId ? list.findIndex(x => x.id === undoId) : list.length - 1;
    if (idx < 0) return { status: 'error', message: 'Nothing left to undo.' };
    const entry = list[idx];
    const crud = crudOf();
    if (!crud) return { status: 'error', message: 'Undo is unavailable right now.' };
    const snaps = [...(entry.snapshots || [])].reverse();
    for (const s of snaps) {
      const api = crud[s.domain];
      if (!api || typeof api.restore !== 'function') return { status: 'error', message: `Cannot undo ${s.domain}.` };
      const r = api.restore(s.snapshot);
      if (!r || !r.ok) return { status: 'error', message: r?.error || 'Could not undo that change.' };
    }
    list.splice(idx, 1);
    saveUndo(list);
    return { status: 'undone', message: 'Undone. Restored previous state.' };
  }

  function handle(q, opts = {}) {
    const plan = parseCommand(q, opts.now || new Date());
    if (!plan) return null;
    return execute(plan, opts);
  }

  /* Flat UI card helper shared by Answers, Voice, and Quick Chat */
  function cardHTML(res) {
    if (!res) return '';
    const boxStyle = 'display:grid;gap:8px;margin-top:6px;padding:10px 12px;border:1px solid var(--line,#8884);border-radius:10px;background:var(--card,var(--bg,transparent));font-size:15px;line-height:1.45';
    const rowStyle = 'display:flex;flex-wrap:wrap;gap:6px;align-items:center';
    const btnStyle = 'min-height:34px;padding:4px 11px;border:1px solid var(--line,#8884);border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:14px;font-weight:600;cursor:pointer';
    const dangerStyle = 'min-height:34px;padding:4px 11px;border:1px solid #b3261e;border-radius:8px;background:#b3261e;color:#fff;font:inherit;font-size:14px;font-weight:600;cursor:pointer';
    if (res.status === 'done') {
      return `<div class="rv-act-card" style="${boxStyle}" data-rv-act-card><span>${esc(res.message)}</span>${res.undoId ? `<div style="${rowStyle}"><button type="button" style="${btnStyle}" data-rv-act="undo" data-id="${esc(res.undoId)}">Undo</button></div>` : ''}</div>`;
    }
    if (res.status === 'confirm') {
      return `<div class="rv-act-card" style="${boxStyle}" data-rv-act-card><span>${esc(res.message)}</span><div style="${rowStyle}"><button type="button" style="${res.destructive ? dangerStyle : btnStyle}" data-rv-act="confirm" data-id="${esc(res.confirmId)}">${res.destructive ? 'Confirm Delete' : 'Confirm'}</button><button type="button" style="${btnStyle}" data-rv-act="cancel" data-id="${esc(res.confirmId)}">Cancel</button></div></div>`;
    }
    if (res.status === 'clarify') {
      return `<div class="rv-act-card" style="${boxStyle}" data-rv-act-card><span>${esc(res.question)}</span><div style="${rowStyle}">${(res.choices || []).map(c => `<button type="button" style="${btnStyle}" data-rv-act="choose" data-cid="${esc(res.clarifyId)}" data-id="${esc(c.id)}">${esc(c.label)}</button>`).join('')}</div></div>`;
    }
    return `<div class="rv-act-card" style="${boxStyle}" data-rv-act-card><span>${esc(res.message || '')}</span></div>`;
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('click', e => {
      const btn = e.target?.closest?.('[data-rv-act]');
      if (!btn) return;
      const card = btn.closest('[data-rv-act-card]');
      if (!card) return;
      const act = btn.getAttribute('data-rv-act');
      const id = btn.getAttribute('data-id');
      let next = null;
      if (act === 'undo') next = undo(id);
      else if (act === 'confirm') next = confirm(id);
      else if (act === 'cancel') next = cancel(id);
      else if (act === 'choose') next = choose(btn.getAttribute('data-cid'), id);
      if (next) card.outerHTML = cardHTML(next);
    });
  }

  window.reviActions = {
    parseCommand,
    validatePlan,
    validateDate,
    validateTime,
    execute,
    handle,
    confirm,
    cancel,
    choose,
    undo,
    cardHTML,
  };
})();
