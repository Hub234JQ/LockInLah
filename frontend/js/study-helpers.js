/* LockInLah — study helpers with no page code: reading pasted AI replies, marking short answers,
   reading a class timetable picture, and drawing a Word file. Tested in tests/study-helpers.test.js. */
(function (root) {
  'use strict';

  /* ---------- Pasted AI replies ----------
     Copying from a chat page can add Markdown marks (\_ or a \ at the end of each line), HTML codes (&#x20;),
     curly quotes or a missing end. All of that is cleaned before reading the questions. */
  const ENT = { quot: '"', amp: '&', lt: '<', gt: '>', nbsp: ' ', apos: "'" };
  const entities = t => t.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|(quot|amp|lt|gt|nbsp|apos));/gi, (m, h, d, n) => {
    if (n) return ENT[n.toLowerCase()];
    const c = h ? parseInt(h, 16) : +d; return c > 0 && c < 0x110000 ? (c === 34 ? '\\"' : String.fromCodePoint(c)) : m;
  });
  const unescapeMd = t => t.replace(/\\(\r?\n|[\s\S]|$)/g, (m, c) => !c ? '' : '"\\/bfnrtu'.includes(c) ? m : /[\r\n]/.test(c) ? '\n' : c);
  function fixStrings(t) { // real line breaks and tabs are not allowed inside JSON text
    let out = '', inside = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (inside && c === '\\') { out += c + (t[++i] ?? ''); continue; }
      if (c === '"') inside = !inside;
      out += inside && c === '\n' ? '\\n' : inside && c === '\r' ? '' : inside && c === '\t' ? '\\t' : c;
    }
    return out;
  }
  const noTrailing = t => t.replace(/,(\s*[}\]])/g, '$1');
  const validItem = x => {
    if (!x || typeof x !== 'object') return false;
    if (Array.isArray(x.o) && x.a !== undefined) {
      const okIdx = i => Number.isInteger(i) && i >= 0 && i < x.o.length;
      if (Array.isArray(x.a)) return x.a.length > 0 && x.a.every(okIdx);
      return okIdx(x.a);
    }
    return true;
  };
  /* Returns {items, cut}. items is null when nothing could be read. */
  function readReply(text) {
    const src = String(text || '').replace(/^\uFEFF/, '').replace(/\u00a0/g, ' ').replace(/```[a-zA-Z]*/g, '');
    const list = v => Array.isArray(v) ? v : v && Array.isArray(v.questions) ? v.questions : v && Array.isArray(v.qs) ? v.qs : null;
    const steps = [t => t, entities, unescapeMd, fixStrings, noTrailing, t => /"/.test(t.replace(/\\"/g, '')) ? t : t.replace(/[“”„]/g, '"')];
    let t = src;
    for (const step of steps) {
      t = step(t);
      const at = t.search(/\[\s*\{/), obj = t.indexOf('{');
      for (const [a, b] of [[at, t.lastIndexOf(']') + 1], [obj, t.lastIndexOf('}') + 1]]) {
        if (a < 0 || b <= a) continue;
        try { const v = list(JSON.parse(t.slice(a, b))); if (v) return { items: v.filter(validItem), cut: false }; } catch {}
      }
    }
    // Read each question on its own, so one bad or unfinished question does not lose the others.
    const items = []; let depth = 0, from = -1, inside = false, bad = 0;
    for (let i = Math.max(0, t.search(/\[\s*\{/)); i < t.length; i++) {
      const c = t[i];
      if (inside) { if (c === '\\') i++; else if (c === '"') inside = false; continue; }
      if (c === '"') inside = true;
      else if (c === '{') { if (!depth++) from = i; }
      else if (c === '}' && depth && !--depth) { try { const obj = JSON.parse(t.slice(from, i + 1)); if (validItem(obj)) items.push(obj); } catch { bad++; } }
    }
    return items.length ? { items, cut: bad > 0 || depth > 0 || !/\]\s*$/.test(t) } : { items: null, cut: false };
  }

  /* ---------- Short answers: keywords and structure ---------- */
  const STOP = new Set('the a an of to in and is or for with it its as be are was were by on from this that these those which when where who what how if then than so such into at can will would could should may might do does did has have had been being they them their there here you your we our i use uses used using check checks show shows give gives return returns select selects mean means called call refer refers specific certain also only each any all some one same other more most very just make makes get gets value values example e g eg ie etc'.split(' '));
  const SAME = ['absence absent missing empty blank without no none nothing lack', 'presence present exist exists existing contain contains', 'increase increases rise grow higher raise', 'decrease decreases reduce reduces fall lower drop', 'fast faster quick quickly speed', 'big large larger huge', 'small smaller little tiny', 'begin start first initial', 'end finish last final', 'wrong incorrect error invalid', 'right correct accurate valid', 'delete remove erase', 'add insert append', 'change modify update edit alter', 'join combine merge', 'group category class type kind', 'predict forecast estimate', 'data information record records row rows', 'column columns field attribute', 'important key essential main', 'stop prevent avoid', 'help helps improve improves better', 'need require requires must', 'different differ difference unlike', 'bad badly poor poorly worse', 'good well strong', 'new unseen unfamiliar', 'learn learns memorise memorises memorize memorizes', 'split divide separate partition', 'send transmit', 'keep store save retain', 'pick choose choice', 'link connect relate relationship', 'cost expensive price', 'safe secure protect', 'unique distinct', 'average mean', 'repeat duplicate duplicates repeated', 'simple easy', 'hard difficult complex'];
  const NEG = /^(not|never|cannot|cant|isnt|arent|doesnt|dont|didnt|wont|wasnt|werent|hasnt|havent|neither|nor)$/;
  const NEG_CUE = /^(not|never|cannot|cant|isnt|arent|doesnt|dont|didnt|wont|wasnt|werent|hasnt|havent|neither|nor|without|no)$/;
  const stem = w => /\d/.test(w) || w.length < 4 ? w : w.replace(/ies$/, 'y').replace(/(ss|sh|ch|x|z)es$/, '$1').replace(/([^s])s$/, '$1').replace(/(ation|ition|ment|ness|ingly|edly|ing|ion|ed|ly|er|al|ence|ance|ent|ant|e)$/, m => w.length - m.length >= 4 ? '' : m).replace(/(.)\1$/, '$1');
  const words = t => (String(t || '').normalize('NFKC').replace(/−/g, '-').replace(/[’']/g, '').toLowerCase().match(/[+-]?\d+(?:\.\d+)?%?|[\p{L}_][\p{L}\p{N}_]*/gu) || []);
  const GROUP = {}; SAME.forEach((line, i) => line.split(' ').forEach(w => { GROUP[stem(w)] = i; }));
  function near(a, b) { // one typing mistake in a long word is fine
    if (a[0] !== b[0] || Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 5) return false;
    let i = 0, j = 0, miss = 0;
    while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; } else { if (miss++) return false; if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; } } }
    return miss + (a.length - i) + (b.length - j) <= 1;
  }
  const isCode = w => /\d/.test(w) || w.includes('_');
  function matchesWord(word, a) {
    if (word === a) return true;
    if (isCode(word)) return false;
    if (GROUP[word] !== undefined && GROUP[a] === GROUP[word]) return true;
    return near(word, a) || (word.length > 5 && a.length > 5 && word.slice(0, 6) === a.slice(0, 6));
  }
  function matches(word, answer) {
    if (answer.set.has(word)) return true;
    if (isCode(word)) return false;
    if (GROUP[word] !== undefined && answer.groups.has(GROUP[word])) return true;
    return answer.list.some(a => near(word, a) || (word.length > 5 && a.length > 5 && word.slice(0, 6) === a.slice(0, 6)));
  }
  const isSqlIsNotNull = (arr, i) => arr[i] === 'not' && arr[i - 1] === 'is' && arr[i + 1] === 'null';
  function isNegatedInAnswer(word, answer) {
    if (GROUP[word] === 0) return false; // absence synonyms ("no", "without", "missing") are inherently negative concepts
    let found = false, hasPositive = false;
    for (const cl of answer.clauses) {
      for (let i = 0; i < cl.stems.length; i++) {
        if (!matchesWord(word, cl.stems[i])) continue;
        found = true;
        let neg = false;
        for (let j = Math.max(0, i - 4); j < i; j++) {
          if (NEG_CUE.test(cl.raw[j]) && !isSqlIsNotNull(cl.raw, j)) { neg = true; break; }
        }
        if (!neg) hasPositive = true;
      }
    }
    return found && !hasPositive;
  }
  function scorePoint(point, answer, text) {
    if (/[<>=]/.test(point)) { const squash = t => t.toLowerCase().replace(/\s+/g, '').replace(/"/g, "'"); if (squash(text).includes(squash(point))) return 1; if (/[<>=]\s*['"\d\w]/.test(point) && !/ [a-z]+ [a-z]+ [a-z]+ /i.test(point)) return 0; }
    const raw = [...new Set(words(point))], not = raw.some((w, i) => NEG.test(w) && !isSqlIsNotNull(raw, i));
    let need = [...new Set(raw.filter(w => !STOP.has(w) && !NEG.test(w)).map(stem))];
    if (!need.length) need = raw.map(stem);
    if (!need.length) return 1;
    const codes = need.filter(isCode), matched = need.filter(w => matches(w, answer));
    if (!not && matched.some(w => isNegatedInAnswer(w, answer))) return 0;
    let r = matched.length / need.length;
    if (codes.length && codes.some(w => !matches(w, answer))) r = Math.min(r, .5);
    if (not && !answer.not) r = Math.min(r, .5);
    return r;
  }
  const clauses = t => String(t).split(/(?:[.;\n•]|(?<=\w),\s(?:and|but|while)\s)+/).map(x => x.trim()).filter(x => words(x).length > 2).slice(0, 6);
  const splitAnswerClauses = t => String(t).split(/(?:[.;,:\n•]+|\b(?:and|but|while|whereas|however)\b)/i).map(x => { const r = words(x); return { raw: r, stems: r.map(stem) }; }).filter(c => c.raw.length);
  /* One tip about how the answer is written. It never changes the mark. */
  function structureTip(question, answer) {
    const q = String(question).toLowerCase(), a = String(answer).toLowerCase(), n = words(answer).length;
    if (/\b(differen(ce|t)|compare|contrast|versus|vs)\b/.test(q) && !/\b(while|whereas|but|however|unlike|instead|on the other hand|compared|than|both)\b/.test(a)) return 'Compare both sides in one sentence, using a word like “while” or “but”.';
    if (/\b(why|explain|justify|reason)\b/.test(q) && !/\b(because|since|so|as|therefore|this means|due to|to|which)\b/.test(a)) return 'Say why, using a word like “because” or “so”.';
    if (/\bexample\b/.test(q) && !/\b(example|e\.g|such as|like|for instance)\b/.test(a)) return 'Add an example, starting with “for example”.';
    if (n < 6 && /\b(explain|describe|discuss|compare|difference)\b/.test(q)) return 'Write one or two full sentences.';
    return '';
  }
  /* {correct, points:[{p,s}], tip, feedback}: s is 2 found, 1 partly, 0 not found. */
  function gradeShort({ question = '', model = '', points = [] }, text) {
    const rawList = words(text), list = rawList.map(stem), answer = { list, set: new Set(list), groups: new Set(list.map(w => GROUP[w]).filter(g => g !== undefined)), not: rawList.some((w, i) => NEG.test(w) && !isSqlIsNotNull(rawList, i)), clauses: splitAnswerClauses(text) };
    let want = points.filter(p => words(p).length);
    if (!want.length) want = clauses(model);
    if (!want.length) want = [String(model)];
    const rows = want.map(p => { const r = scorePoint(p, answer, String(text)); return { p, s: r >= .6 ? 2 : r >= .34 ? 1 : 0 }; });
    const found = rows.filter(r => r.s === 2).length, score = rows.reduce((n, r) => n + r.s, 0) / (2 * rows.length);
    const correct = list.length > 0 && found > 0 && score >= .6;
    return { correct, points: rows, tip: structureTip(question, text), feedback: `${found} of ${rows.length} key point${rows.length === 1 ? '' : 's'} found.` };
  }

  /* ---------- Class timetable from a picture or PDF ----------
     items: [{x, y, s}] with y going up. Works with days across the top or down the side.
     Returns [{day, s, e, mod, kind, loc}] in minutes. The user checks it before saving. */
  const DAY = /^(mon|tue|wed|thu|fri)(?:day|s|sday|nesday|r|rs|rsday)?\.?(?=$|[\s,(\/|-])/i, DAYS = ['mon', 'tue', 'wed', 'thu', 'fri'];
  const T = String.raw`(\d{1,2})\s?[:.]?\s?(\d{2})\s*(am|pm|h|hrs)?`;
  const RANGE = new RegExp(`(?<!\\d)${T}\\s*(?:-|–|—|to|~)\\s*${T}(?!\\d)`, 'i'), ONE = new RegExp(`^${T}$`, 'i'), HOUR = /^(\d{1,2})\s*(am|pm)$/i;
  const mins = (h, m, ap) => { h = +h; m = +(m || 0); if (/pm/i.test(ap || '') && h < 12) h += 12; if (/am/i.test(ap || '') && h === 12) h = 0; return h < 24 && m < 60 ? h * 60 + m : null; };
  function rangeOf(t) {
    const m = RANGE.exec(t); if (!m) return null;
    let s = mins(m[1], m[2], m[3] || (/am|pm/i.test(m[6] || '') && +m[1] <= +m[4] && +m[4] !== 12 ? m[6] : '')), e = mins(m[4], m[5], m[6]);
    if (s == null || e == null) return null;
    if (s < 420) s += 720; if (e <= s) e += 720;
    return s >= 420 && e <= 1380 && e > s && e - s <= 600 ? { s, e, text: m[0] } : null;
  }
  const timeOf = t => { const r = rangeOf(t); if (r) return { s: r.s, e: r.e }; const m = ONE.exec(t), h = HOUR.exec(t); let s = m ? mins(m[1], m[2], m[3]) : h ? mins(h[1], 0, h[2]) : null; if (s == null) return null; if (s < 420) s += 720; return s <= 1380 ? { s, e: 0 } : null; };
  const CODE = /\b[A-Z]{2,4}\d{3,4}[A-Z]?\b/, KIND = /\b(LEC|LECTURE|TUT|TUTORIAL|LAB|PRA|PRACTICAL|PEM|SEM|WORKSHOP|E-?LEARNING)\b/i;
  /* Makes a timetable picture easy to read: every box becomes white, grid lines go, text turns dark (also white text on a colour).
     data is RGBA and is changed in place. Returns boxAt(x, y): the box around that point, used to see how long a class is. */
  function cleanTable(data, w, h) {
    const n = w * h, id = new Int32Array(n), stack = new Int32Array(n), regions = [null];
    for (let start = 0; start < n; start++) {
      if (id[start]) continue;
      const k = regions.length, q = start * 4, r = data[q], g = data[q + 1], b = data[q + 2], R = { r, g, b, n: 0, x0: w, x1: 0, y0: h, y1: 0 };
      let top = 0; stack[top++] = start; id[start] = k;
      while (top) {
        const i = stack[--top], x = i % w, y = (i - x) / w; R.n++;
        if (x < R.x0) R.x0 = x; if (x > R.x1) R.x1 = x; if (y < R.y0) R.y0 = y; if (y > R.y1) R.y1 = y;
        for (let s = 0; s < 4; s++) {
          if (s === 0 ? !x : s === 1 ? x === w - 1 : s === 2 ? !y : y === h - 1) continue;
          const j = s === 0 ? i - 1 : s === 1 ? i + 1 : s === 2 ? i - w : i + w; if (id[j]) continue;
          const p = j * 4; if (Math.abs(data[p] - r) + Math.abs(data[p + 1] - g) + Math.abs(data[p + 2] - b) < 36) { id[j] = k; stack[top++] = j; }
        }
      }
      const rw = R.x1 - R.x0 + 1, rh = R.y1 - R.y0 + 1;
      R.back = R.n > 1200 && Math.min(rw, rh) > 24 && R.n > rw * rh * .2; R.line = !R.back && (rw > 150 || rh > 150); regions.push(R);
    }
    for (let y = 0; y < h; y++) { let back = null; for (let x = 0; x < w; x++) {
      const i = y * w + x, R = regions[id[i]], p = i * 4; let v = 255;
      if (R.back) back = R; else if (!R.line && back) v = 255 - Math.min(255, (Math.abs(data[p] - back.r) + Math.abs(data[p + 1] - back.g) + Math.abs(data[p + 2] - back.b)) * .7);
      data[p] = data[p + 1] = data[p + 2] = v; data[p + 3] = 255;
    } }
    return (x, y) => { x = Math.round(x); y = Math.round(y); if (y < 0 || y >= h) return null; for (let k = 2; k < 40 && x - k >= 0; k++) { const R = regions[id[y * w + x - k]]; if (R?.back) return R; } return null; };
  }
  /* A list, as on a phone: a day, then times with the module and room under them. */
  function readList(cells) {
    const rows = []; for (const c of [...cells].sort((a, b) => a.p - b.p || b.y - a.y)) { const r = rows.at(-1); if (r && r.p === c.p && Math.abs(r.y - c.y) < 9) r.c.push(c); else rows.push({ p: c.p, y: c.y, c: [c] }); }
    const out = []; let day = 0, cur = null;
    for (const r of rows) {
      let s = r.c.sort((a, b) => a.x - b.x).map(c => c.s).join(' ').trim(); const m = DAY.exec(s);
      if (m) { day = DAYS.indexOf(m[1].toLowerCase()) + 1; cur = null; s = s.slice(m[0].length).trim(); } else if (/^(sat|sun)(urday|day)?\b/i.test(s)) { day = 0; cur = null; continue; }
      if (!day) continue;
      const two = /(\d{1,2}[:.]\d{2}(?: ?[ap]m)?)\s+(\d{1,2}[:.]\d{2}(?: ?[ap]m)?)/i.exec(s), t = rangeOf(s) || (two && rangeOf(`${two[1]} - ${two[2]}`));
      if (t) { cur = { day, s: t.s, e: t.e, lines: [] }; out.push(cur); s = s.replace(t.text, ' ').replace(two ? two[0] : t.text, ' ').trim(); }
      s = s.replace(/^[\s,;:·|()-]+|[\s,;:·|(-]+$/g, ''); if (cur && /[A-Za-z]{2}|\d{2}/.test(s) && cur.lines.length < 4) cur.lines.push(s);
    }
    return out.filter(c => /[A-Za-z]{2}/.test(c.lines.join(' ')) && !/^(lunch|break|recess|free)\b/i.test(c.lines[0])).map(c => ({ day: c.day, s: c.s, e: c.e, ...describe(c.lines) }));
  }
  function describe(lines) {
    const all = lines.join(' '), code = CODE.exec(all)?.[0], main = lines.find(l => code && l.includes(code)) || lines[0], kind = KIND.exec(all)?.[0] || '';
    const rest = lines.filter(l => l !== main), loc = rest.find(l => /\d/.test(l) && l.length < 26 && !KIND.test(l)) || rest.find(l => /^(online|e-?learning|ms teams|zoom)$/i.test(l)) || '';
    return { mod: main.slice(0, 32), kind: kind && !main.includes(kind) && kind !== loc ? kind : '', loc: loc.slice(0, 40) };
  }
  function readClasses(items) {
    /* the picture reader often sees the S of a module code as a dollar sign: $T0502, S$T0502 */
    items = items.map(i => ({ ...i, s: String(i.s).replace(/S?\$(?=[A-Z]{1,3}\d{3})/g, 'S') }));
    const cells = items.map(i => ({ ...i, s: String(i.s).trim() })).filter(i => i.s), table = readTable(items), list = readList(cells);
    return list.length > table.length ? list.sort((a, b) => a.day - b.day || a.s - b.s).slice(0, 60) : table;
  }
  function readTable(items) {
    const cells = items.map(i => ({ ...i, s: String(i.s).trim(), c: i.x + String(i.s).length * 2.6 })).filter(i => i.s);
    const heads = [];
    for (const c of cells) { const m = DAY.exec(c.s); if (m && c.s.length < 40) heads.push({ ...c, d: DAYS.indexOf(m[1].toLowerCase()) + 1 }); }
    let best = null;
    for (const h of heads) {
      const row = heads.filter(o => o.p === h.p && Math.abs(o.y - h.y) < 9), col = heads.filter(o => o.p === h.p && Math.abs(o.x - h.x) < 22);
      for (const [across, set] of [[true, row], [false, col]]) { const uniq = [...new Map(set.map(o => [o.d, o])).values()]; if (uniq.length >= 2 && (!best || uniq.length > best.set.length)) best = { across, set: uniq, p: h.p }; }
    }
    if (!best) return [];
    const { across } = best, days = best.set.sort((a, b) => across ? a.c - b.c : b.y - a.y), page = cells.filter(c => c.p === best.p), out = [];
    const headY = Math.min(...days.map(d => d.y)), leftX = Math.min(...days.map(d => d.x));
    const step = days.length > 1 ? Math.abs(across ? (days.at(-1).c - days[0].c) : (days[0].y - days.at(-1).y)) / Math.max(1, days.at(-1).d - days[0].d || days.length - 1) : 90;
    const axis = page.filter(c => across ? c.y < headY - 2 && c.c < days[0].c - step * .5 : c.y > days[0].y + 3 && c.x > leftX + 8).map(c => ({ ...c, t: timeOf(c.s) })).filter(c => c.t).sort((a, b) => across ? b.y - a.y : a.c - b.c);
    // A time label the reader missed is filled in from the even spacing of the others.
    const at = a => across ? -a.y : a.c, gaps = axis.slice(1).map((a, i) => at(a) - at(axis[i])).sort((a, b) => a - b), g = gaps[gaps.length >> 1] || 0;
    if (axis.length > 2 && g > 8) {
      const mid = axis.slice(1).map((a, i) => a.t.s - axis[i].t.s).sort((a, b) => a - b)[gaps.length >> 1], put = (a, k) => ({ ...a, y: across ? a.y - g * k : a.y, c: across ? a.c : a.c + g * k, t: { s: a.t.s + mid * k, e: a.t.e ? a.t.e + mid * k : 0 }, made: true });
      if (mid >= 15) {
        for (let i = axis.length - 1; i > 0; i--) { const k = Math.round((at(axis[i]) - at(axis[i - 1])) / g); if (k > 1 && k < 6 && axis[i].t.s - axis[i - 1].t.s === mid * k) for (let j = k - 1; j > 0; j--) axis.splice(i, 0, put(axis[i - 1], j)); }
        while (axis[0].t.s - mid >= 420 && (across ? axis[0].y + g < headY - g * .4 : axis[0].c - g > leftX + g * .6)) axis.unshift(put(axis[0], -1));
      }
    }
    const slot = pos => { if (!axis.length) return null; let k = 0; axis.forEach((a, i) => { if (Math.abs((across ? a.y : a.c) - pos) < Math.abs((across ? axis[k].y : axis[k].c) - pos)) k = i; }); const a = axis[k], n = axis[k + 1]; return { s: a.t.s, e: a.t.e || n?.t.s || a.t.s + 60 }; };
    // A box taller (or wider) than one slot: count the time labels beside it.
    const gapOf = axis.length > 1 ? Math.abs(across ? axis[0].y - axis.at(-1).y : axis[0].c - axis.at(-1).c) / (axis.length - 1) : 0;
    const inBox = b => { if (!b || !gapOf || (across ? b.x1 - b.x0 > step * 1.6 || b.y0 - b.y1 > gapOf * 7 : b.y0 - b.y1 > step * 1.6 || b.x1 - b.x0 > gapOf * 7)) return null;
      const list = axis.filter(a => across ? a.y <= b.y0 + gapOf * .3 && a.y > b.y1 + gapOf * .3 : a.c >= b.x0 - gapOf * .3 && a.c < b.x1 - gapOf * .3); if (!list.length) return null;
      const z = list.at(-1), next = axis[axis.indexOf(z) + 1]; return { s: list[0].t.s, e: z.t.e || next?.t.s || z.t.s + 60 }; };
    for (const d of days) {
      const mine = page.filter(c => !DAY.test(c.s) || rangeOf(c.s)).filter(c => across
        ? c.y < headY - 2 && Math.abs(c.c - d.c) < step / 2
        : c.x > leftX + 8 && !axis.some(a => a.x === c.x && a.y === c.y) && Math.abs(c.y - d.y) <= step / 2 + 2).sort((a, b) => across ? b.y - a.y || a.x - b.x : a.c - b.c || b.y - a.y);
      let cur = null; const blocks = [];
      for (const c of mine) {
        const same = cur && c.box && cur.last.box === c.box && inBox(c.box);
        const r = rangeOf(c.s), code = CODE.test(c.s), gap = cur && !same && c.box && cur.last.box && c.box !== cur.last.box && inBox(c.box) ? true : cur && !same && (across ? cur.last.y - c.y > 30 : Math.abs(c.c - cur.last.c) > Math.max(34, step * .4));
        if (!cur || gap || (r && cur.r) || (code && cur.code && !(r && !cur.r))) { cur = { lines: [], first: c }; blocks.push(cur); }
        if (r) cur.r = r; if (code) cur.code = true;
        cur.lines.push(r ? c.s.replace(r.text, ' ').trim() : c.s); cur.last = c;
      }
      for (const b of blocks) {
        const lines = b.lines.flatMap(l => l.split(/\s*[|\n]\s*/)).map(l => l.replace(/^[\s,;:·()-]+|[\s,;:·(-]+$/g, '')).filter(l => /[A-Za-z]{2}|\d{2}/.test(l) && !ONE.test(l)), all = lines.join(' ');
        const t = b.r || inBox(b.first.box) || slot(across ? (b.first.y + b.last.y) / 2 : b.first.c); if (!lines.length || !t || !(/[A-Za-z]{3}/.test(all) || CODE.test(all)) || /^(lunch|break|recess|free)\b/i.test(all)) continue;
        out.push({ day: d.d, s: t.s, e: t.e, ...describe(lines) });
      }
    }
    out.sort((a, b) => a.day - b.day || a.s - b.s);
    // The same class in the next slot is one longer class.
    return out.filter((c, i) => { const p = out.slice(0, i).findLast(x => x.day === c.day && !x.gone); if (p && p.mod === c.mod && c.s - p.e >= 0 && c.s - p.e <= 15) { p.e = c.e; if (!p.loc) p.loc = c.loc; c.gone = true; return false; } return true; }).map(({ gone, ...c }) => c).slice(0, 60);
  }

  /* ---------- Word file as a page ----------
     Draws headings, bold/italic/colour, lists, tables, pictures and alignment. All text is escaped. */
  const E = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }, esc = t => String(t ?? '').replace(/[&<>"]/g, c => E[c]);
  const kids = (n, name) => n ? [...n.children].filter(c => c.localName === name) : [], kid = (n, name) => kids(n, name)[0];
  const val = (n, a = 'val') => { if (!n) return null; for (const x of n.attributes) if (x.localName === a) return x.value; return ''; };
  const on = n => !!n && !/^(0|false|none|off)$/i.test(val(n) || '1');
  const dark = h => { const n = parseInt(h.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 < 110; };
  const pt = (v, d = 20) => Math.round(Math.max(-200, Math.min(800, Number(v) / d)) * 10) / 10;
  const hex = v => /^[0-9a-f]{6}$/i.test(v || '') ? '#' + v : '';
  const MARK = { yellow: '#ff0', green: '#7fff7f', cyan: '#7ff', magenta: '#f9f', red: '#ff9a9a', lightGray: '#d9d9d9', darkYellow: '#d6c36a' };
  const alphaNum = (n, f) => { if (/Letter/.test(f)) { let s = ''; while (n > 0) { n--; s = String.fromCharCode(97 + n % 26) + s; n = Math.floor(n / 26); } return f[0] === 'u' ? s.toUpperCase() : s; } if (/Roman/.test(f)) { const R = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]; let s = ''; for (const [v, r] of R) while (n >= v) { s += r; n -= v; } return f[0] === 'u' ? s.toUpperCase() : s; } return String(n); };
  async function wordHTML(zip, parse = t => new DOMParser().parseFromString(t, 'application/xml'), urlOf = b => URL.createObjectURL(b)) {
    const xml = async p => { const f = zip.file(p); return f ? parse(await f.async('text')).documentElement : null; };
    const doc = await xml('word/document.xml'); if (!doc) throw new Error('This Word file could not be read.');
    const styles = await xml('word/styles.xml'), nums = await xml('word/numbering.xml'), rels = {}, imgs = {};
    const readRels = async (p, into) => { const r = await xml(p); if (r) for (const x of r.children) into[x.getAttribute('Id')] = { t: x.getAttribute('Target') || '', ext: x.getAttribute('TargetMode') === 'External' }; };
    await readRels('word/_rels/document.xml.rels', rels);
    const TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp', svg: 'image/svg+xml' };
    for (const [id, r] of Object.entries(rels)) { const ext = /\.(\w+)$/.exec(r.t)?.[1]?.toLowerCase(), f = !r.ext && TYPES[ext] && zip.file(r.t[0] === '/' ? r.t.slice(1) : 'word/' + r.t.replace(/^\.\//, '')); if (f) imgs[id] = urlOf(new Blob([await f.async('uint8array')], { type: TYPES[ext] })); }
    const ST = {}; for (const s of kids(styles, 'style')) ST[val(s, 'styleId')] = { name: (val(kid(s, 'name')) || '').toLowerCase(), base: val(kid(s, 'basedOn')), p: kid(s, 'pPr'), r: kid(s, 'rPr') };
    const chain = id => { const out = []; for (let i = 0; id && ST[id] && i < 8; i++) { out.unshift(ST[id]); id = ST[id].base; } return out; };
    const ABS = {}, NUM = {}; for (const a of kids(nums, 'abstractNum')) ABS[val(a, 'abstractNumId')] = kids(a, 'lvl').map(l => ({ f: val(kid(l, 'numFmt')) || 'decimal', t: val(kid(l, 'lvlText')) || '', s: Number(val(kid(l, 'start')) || 1), ind: kid(kid(l, 'pPr'), 'ind') }));
    for (const n of kids(nums, 'num')) NUM[val(n, 'numId')] = ABS[val(kid(n, 'abstractNumId'))];
    const counts = {}, order = new Map([...doc.getElementsByTagName('*')].filter(x => x.localName === 'p' && (x.namespaceURI || '').includes('wordprocessingml')).map((x, i) => [x, i])); // paragraph numbers, used when the file is edited
    const runCss = props => { const o = {}; for (const r of props) if (r) for (const x of r.children) { const v = val(x); switch (x.localName) {
      case 'b': o['font-weight'] = on(x) ? '700' : '400'; break; case 'i': o['font-style'] = on(x) ? 'italic' : 'normal'; break;
      case 'u': o.u = on(x); break; case 'strike': o.s = on(x); break; case 'caps': if (on(x)) o['text-transform'] = 'uppercase'; break;
      case 'color': if (hex(v)) o.color = hex(v); break; case 'sz': if (Number(v)) o['font-size'] = pt(v, 2) + 'pt'; break;
      case 'highlight': if (MARK[v]) o.background = MARK[v]; break; case 'shd': if (hex(val(x, 'fill'))) o.background = hex(val(x, 'fill')); break;
      case 'vertAlign': if (/^su/.test(v)) { o['vertical-align'] = v === 'superscript' ? 'super' : 'sub'; o['font-size'] = '.75em'; } break;
      case 'rFonts': { const f = val(x, 'ascii'); if (f && /^[\w \-]{2,40}$/.test(f)) o['font-family'] = `'${f}',Calibri,Arial,sans-serif`; } } }
      const line = [o.u && 'underline', o.s && 'line-through'].filter(Boolean).join(' '); delete o.u; delete o.s; if (line) o['text-decoration'] = line; return o; };
    const css = o => Object.entries(o).map(([k, v]) => `${k}:${v}`).join(';');
    const wrap = (tag, o, h) => { const c = css(o); return c ? `<${tag} style="${esc(c)}">${h}</${tag}>` : h; };
    function picture(n) {
      const blip = [...n.getElementsByTagName('*')].find(x => x.localName === 'blip' || x.localName === 'imagedata'); if (!blip) return '';
      const url = imgs[val(blip, 'embed') || val(blip, 'id')], ext = [...n.getElementsByTagName('*')].find(x => x.localName === 'extent'), w = ext ? pt(ext.getAttribute('cx'), 12700) : 0;
      return url ? `<img src="${esc(url)}" alt="" style="${w > 0 ? `width:${w}pt;` : ''}max-width:100%">` : '<span class="wd-nopic">[picture]</span>';
    }
    function inline(p, base) {
      let h = '', field = 0, code = '';
      const go = n => { for (const x of n.children) switch (x.localName) {
        case 'r': { const rp = kid(x, 'rPr'), st = chain(val(kid(rp, 'rStyle'))).map(s => s.r); let t = '';
          for (const c of x.children) switch (c.localName) {
            case 'fldChar': { const k = val(c, 'fldCharType'); field = k === 'begin' ? 1 : k === 'separate' ? 2 : 0; if (field === 1) code = ''; break; } case 'instrText': code += c.textContent; break;
            case 't': t += esc(c.textContent); break; case 'tab': t += '<span class="wd-tab"></span>'; break; case 'noBreakHyphen': t += '‑'; break;
            case 'br': t += val(c, 'type') === 'page' ? '<span class="wd-break"></span>' : '<br>'; break; case 'cr': t += '<br>'; break;
            case 'drawing': case 'pict': case 'object': t += picture(c); break; case 'AlternateContent': { const ch = kid(c, 'Choice') || kid(c, 'Fallback'); if (ch) { t += picture(ch); const box = [...ch.getElementsByTagName('*')].find(z => z.localName === 'txbxContent'); if (box) t += `<span class="wd-box">${kids(box, 'p').map(q => inline(q, {})).join('<br>')}</span>`; } break; }
            case 'sym': t += '•'; break; }
          if (t && field !== 1) h += wrap('span', runCss([...st, rp]), t); break; }
        case 'hyperlink': { const was = h; h = ''; go(x); const r = rels[val(x, 'id')], ok = r?.ext && /^(https?:|mailto:)/i.test(r.t); h = was + (ok ? `<a href="${esc(r.t)}" target="_blank" rel="noopener noreferrer">${h}</a>` : h); break; }
        case 'ins': case 'smartTag': case 'moveTo': case 'fldSimple': go(x); break; case 'sdt': go(kid(x, 'sdtContent') || x); break;
        case 'oMath': case 'oMathPara': h += `<i>${esc(x.textContent)}</i>`; } };
      go(p); return h;
    }
    function para(p) {
      const pp = kid(p, 'pPr'), id = val(kid(pp, 'pStyle')) || Object.keys(ST).find(k => ST[k].name === 'normal'), list = chain(id), name = list.at(-1)?.name || '';
      const o = runCss(list.map(s => s.r)), props = [...list.map(s => s.p), pp].filter(Boolean); let num = null, lvl = 0;
      for (const q of props) { const jc = val(kid(q, 'jc')); if (jc) o['text-align'] = { center: 'center', right: 'right', end: 'right', both: 'justify' }[jc] || 'left'; const sp = kid(q, 'spacing'); if (sp) { if (val(sp, 'before')) o['margin-top'] = pt(val(sp, 'before')) + 'pt'; if (val(sp, 'after')) o['margin-bottom'] = pt(val(sp, 'after')) + 'pt'; if (val(sp, 'line') && !/exact|atLeast/i.test(val(sp, 'lineRule') || '')) o['line-height'] = Math.max(1, Math.min(3, Number(val(sp, 'line')) / 240 * 1.17)).toFixed(2); }
        const ind = kid(q, 'ind'); if (ind) { const l = val(ind, 'left') || val(ind, 'start'), f = val(ind, 'firstLine'), hg = val(ind, 'hanging'); if (l) o['margin-left'] = pt(l) + 'pt'; if (f) o['text-indent'] = pt(f) + 'pt'; if (hg) o['text-indent'] = -pt(hg) + 'pt'; }
        if (hex(val(kid(q, 'shd'), 'fill'))) o.background = hex(val(kid(q, 'shd'), 'fill')); if (kid(kid(q, 'pBdr'), 'bottom')) o['border-bottom'] = '1px solid #888';
        const np = kid(q, 'numPr'); if (np) { if (kid(np, 'numId')) num = val(kid(np, 'numId')); if (kid(np, 'ilvl')) lvl = Number(val(kid(np, 'ilvl'))) || 0; } }
      let mark = ''; const L = num && num !== '0' && NUM[num], def = L?.[lvl];
      if (def) { const c = counts[num] ||= []; c[lvl] = (c[lvl] ?? def.s - 1) + 1; c.length = lvl + 1;
        mark = def.f === 'bullet' ? '•◦▪'[lvl % 3] : def.f === 'none' ? '' : def.t.replace(/%(\d)/g, (m, k) => alphaNum(c[k - 1] ?? L[k - 1]?.s ?? 1, L[k - 1]?.f || 'decimal'));
        const l = val(def.ind, 'left') || val(def.ind, 'start') || 720 * (lvl + 1); if (!kid(pp, 'ind')) o['margin-left'] = pt(l) + 'pt'; o['text-indent'] = '-18pt'; }
      const body = inline(p, o), h = /^heading ([1-6])/.exec(name) || (name === 'title' && [0, 1]), tag = h ? 'h' + h[1] : 'p';
      return `<${tag} style="${esc(css(o))}"${order.has(p) ? ` data-p="${order.get(p)}"` : ''}>${mark ? `<span class="wd-mark">${esc(mark)}</span>` : ''}${body || '<br>'}</${tag}>`;
    }
    function table(t) {
      const grid = kids(kid(t, 'tblGrid'), 'gridCol').map(c => Number(val(c, 'w')) || 0), sum = grid.reduce((a, b) => a + b, 0), rows = kids(t, 'tr'), open = {};
      const plain = !kid(kid(t, 'tblPr'), 'tblBorders') && !val(kid(kid(t, 'tblPr'), 'tblStyle')) && !rows.some(r => kids(r, 'tc').some(c => kid(kid(c, 'tcPr'), 'tcBorders')));
      const out = rows.map(r => { let at = 0; return kids(r, 'tc').map(c => { const pr = kid(c, 'tcPr'), span = Number(val(kid(pr, 'gridSpan'))) || 1, vm = kid(pr, 'vMerge'), cell = { span, rows: 1, fill: hex(val(kid(pr, 'shd'), 'fill')), va: val(kid(pr, 'vAlign')), n: c }, col = at; at += span; if (vm && val(vm) !== 'restart' && open[col]) { open[col].rows++; return null; } open[col] = vm ? cell : null; return cell; }).filter(Boolean); });
      return `<div class="wd-tw"><table${plain ? ' class="plain"' : ''}>${sum ? `<colgroup>${grid.map(g => `<col style="width:${(g / sum * 100).toFixed(1)}%">`).join('')}</colgroup>` : ''}${out.map(r => `<tr>${r.map(c => `<td${c.span > 1 ? ` colspan="${c.span}"` : ''}${c.rows > 1 ? ` rowspan="${c.rows}"` : ''} style="${c.fill ? `background:${c.fill};` + (dark(c.fill) ? 'color:#fff;' : '') : ''}${c.va === 'center' ? 'vertical-align:middle' : ''}">${blocks(c.n)}</td>`).join('')}</tr>`).join('')}</table></div>`;
    }
    const blocks = n => [...n.children].map(x => x.localName === 'p' ? para(x) : x.localName === 'tbl' ? table(x) : x.localName === 'sdt' ? blocks(kid(x, 'sdtContent') || x) : x.localName === 'ins' ? blocks(x) : '').join('');
    const body = kid(doc, 'body'), sect = kid(body, 'sectPr') || [...body.getElementsByTagName('*')].find(x => x.localName === 'sectPr'), size = kid(sect, 'pgSz'), mar = kid(sect, 'pgMar');
    const w = size ? pt(val(size, 'w')) : 595, side = mar ? Math.max(20, pt(val(mar, 'left'))) : 72, top = mar ? Math.max(20, pt(val(mar, 'top'))) : 72;
    const base = runCss([kid(kid(kid(styles, 'docDefaults'), 'rPrDefault'), 'rPr')]);
    return { html: `<div class="wd-page" style="max-width:${w}pt;--wd-x:${side}pt;--wd-y:${top}pt;${esc(css(base))}">${blocks(body) || '<p>(This Word file is empty)</p>'}</div>`, urls: Object.values(imgs) };
  }

  const api = { readReply, gradeShort, readClasses, cleanTable, wordHTML };
  root.STUDY = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
