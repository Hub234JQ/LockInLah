/* Facts for the AI. Small models guess dates, sums and names, so the app works out sums and dates itself
   and gives the AI a short passage from the student's notes or Wikipedia to read before it answers. */
(() => {
  'use strict';
  const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], DAY = 864e5;
  const HOLIDAY = { christmas: [25, 11], 'christmas day': [25, 11], 'christmas eve': [24, 11], 'new year': [1, 0], 'new years': [1, 0], 'new years day': [1, 0], 'new years eve': [31, 11], 'valentines day': [14, 1], valentines: [14, 1], halloween: [31, 9], 'national day': [9, 7], 'singapore national day': [9, 7] };
  const midnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const nice = (d, now) => d.toLocaleDateString('en-SG', { weekday: 'long', day: 'numeric', month: 'long', ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) });
  /* "14 feb", "feb 14 2027", "14/2", "christmas". dir 1: the next one, -1: the last one */
  function date(text, now, dir) {
    const t = text.toLowerCase().replace(/['’]/g, '').replace(/\b(the|of|on|this|next|coming|last)\b/g, ' ').replace(/(\d)(st|nd|rd|th)\b/g, '$1').replace(/[,.]/g, ' ').replace(/\s+/g, ' ').trim();
    const today = midnight(now); let m, d, mo, y;
    if (t === 'today') return today; if (t === 'tomorrow') return new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    if (HOLIDAY[t]) [d, mo] = HOLIDAY[t];
    else if (m = t.match(/^(\d{1,2}) ([a-z]{3,9})(?: (\d{4}))?$/)) { d = +m[1]; mo = MON.indexOf(m[2].slice(0, 3)); y = m[3]; }
    else if (m = t.match(/^([a-z]{3,9}) (\d{1,2})(?: (\d{4}))?$/)) { d = +m[2]; mo = MON.indexOf(m[1].slice(0, 3)); y = m[3]; }
    else if (m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)) { y = m[1]; mo = m[2] - 1; d = +m[3]; }
    else if (m = t.match(/^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?$/)) { d = +m[1]; mo = m[2] - 1; y = m[3]; }
    else return null;
    if (mo < 0) return null;
    const make = year => { const x = new Date(year, mo, d); return x.getMonth() === mo && x.getDate() === d ? x : null; };
    if (y) return make(+y);
    const here = make(now.getFullYear()); if (dir > 0 && here && here < today) return make(now.getFullYear() + 1); if (dir < 0 && here && here > today) return make(now.getFullYear() - 1);
    return here;
  }
  const gap = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / DAY);
  const num = n => String(+n.toPrecision(12)).includes('e') ? String(n) : (+n.toPrecision(12)).toLocaleString('en-US', { maximumFractionDigits: 10 });
  /* + - * / ^ and brackets, without eval */
  function calc(src) {
    const norm = src.replace(/\s+/g, '').replace(/(\d|\))(?=\()/g, '$1*').replace(/\)(?=\d)/g, ')*');
    const k = norm.match(/\d+(?:\.\d+)?|\.\d+|[-+*/^()]/g) || []; let i = 0;
    if (k.join('') !== norm) return NaN;
    const atom = () => { const x = k[i++]; if (x === '(') { const v = sum(); return k[i++] === ')' ? v : NaN; } if (x === '-') return -power(); return x === undefined || /[^\d.]/.test(x) ? NaN : +x; };
    const power = () => { const v = atom(); return k[i] === '^' ? (i++, v ** power()) : v; };
    const times = () => { let v = power(); while (k[i] === '*' || k[i] === '/') v = k[i++] === '*' ? v * power() : v / power(); return v; };
    const sum = () => { let v = times(); while (k[i] === '+' || k[i] === '-') v = k[i++] === '+' ? v + times() : v - times(); return v; };
    const v = sum(); return i === k.length ? v : NaN;
  }
  /* an exact answer the app can work out, or null */
  /* casual and Singlish texting to plain words, so "eh wat time rn" is read like "what time now" */
  const SHORTS = { wat: 'what', wats: 'whats', wut: 'what', tmr: 'tomorrow', tmrw: 'tomorrow', tml: 'tomorrow', tdy: 'today', wk: 'week', abt: 'about', avg: 'average', ur: 'your', rn: 'now', pls: 'please', plz: 'please', thx: 'thanks', b4: 'before', hw: 'homework' };
  function casual(q) {
    let t = String(q ?? '').toLowerCase().replace(/[’]/g, "'").replace(/\s+/g, ' ').trim();
    t = t.replace(/[a-z0-9']+/g, w => Object.hasOwn(SHORTS, w) ? SHORTS[w] : w);
    for (let i = 0; i < 3; i++) t = t.replace(/^(?:eh|ehh|oi|yo|hey|hi|bro|sis|sian|wah|aiyo|revi|please)[,!.]?\s+/, '').replace(/\s+(?:please|lah|leh|lor|sia|bro|ah|anot|or not)[?!.]*$/, '');
    return t.trim();
  }
  function clockMinutes(text) {
    if (text==='noon') return 720;
    if (text==='midnight') return 0;
    const match=text.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
    if(!match)return null;
    const hour=Number(match[1]), minute=Number(match[2]||0), period=match[3];
    if(minute>59 || (period ? hour<1||hour>12 : !match[2]||hour>23))return null;
    return (period ? hour%12+(period==='pm'?12:0) : hour)*60+minute;
  }
  function calendarAnswer(t,now){
    const offset=t.match(/^(?:(?:what|which) (?:date|day) (?:is|was|will it be|will be) )?(\d{1,5}) (days?|weeks?) (from now|from today|after today|ago|before today)$/)
      || t.match(/^(?:what|which) (?:date|day) (?:will it be|is it) in (\d{1,5}) (days?|weeks?)$/);
    if(offset){
      const target=midnight(now);
      const days=Number(offset[1])*(offset[2].startsWith('week')?7:1);
      target.setDate(target.getDate()+(/ago|before/.test(offset[3])?-days:days));
      return target.toLocaleDateString('en-SG',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+'.';
    }
    const span=t.match(/^(?:(how long|how many minutes|how many hours|time difference) )?(?:from |between )?([\da-z: ]{1,12}?) (?:to|until|till|and) ([\da-z: ]{1,12})$/);
    if(!span || (t.includes(' and ')&&!t.includes('between ')))return null;
    const start=clockMinutes(span[2]),end=clockMinutes(span[3]);
    if(start===null||end===null)return null;
    const elapsed=(end-start+1440)%1440, hours=Math.floor(elapsed/60), mins=elapsed%60;
    const minutes=n=>n+' minute'+(n===1?'':'s');
    const duration=span[1]==='how many minutes'||!hours?minutes(elapsed):
      hours+' hour'+(hours===1?'':'s')+(mins?' '+minutes(mins):'');
    return duration+(end<start?' (ends the next day)':'')+'.';
  }
  function sum(q, now = new Date()) {
    q = casual(q);
    const spoken = {'plus':'+','minus':'-','times':'×','multiplied by':'×','divided by':'÷'};
    const t = String(q).trim().toLowerCase().replace(/[’]/g, "'").replace(/[?!=\s]+$/, '').replace(/^(?:hey |hi )?(?:revi,? )?(?:please |can you |could you )?(?:tell me )?/, '').replace(/ (?:ah|please|pls|lah|leh)$/, ''); let m, d;
    const calendar=calendarAnswer(t,now);
    if(calendar)return calendar;
    const ask = "(?:what(?:'s| is|s)?|calculate|compute|work out|solve|how much is)?\\s*";
    const expression=t.replace(/(\d) (plus|minus|times|multiplied by|divided by) (?=[-\d.])/g,
      (_,digit,op)=>digit+' '+spoken[op]+' ').replace(/^(calculate|compute|solve|work out) (\d+)-(\d+)$/,'$1 $2 - $3');
    if (m = t.match(new RegExp(`^${ask}\\$?([\\d,]*\\.?\\d+)\\s*(?:%|percent) of (\\$?)([\\d,]*\\.?\\d+)$`))) {
      const p = +m[1].replace(/,/g, ''), of = +m[3].replace(/,/g, ''), v = p * of / 100; return `${num(p)}% of ${m[2]}${num(of)} is ${m[2]}${num(v)}.\n\nWorking: ${num(p)} ÷ 100 × ${num(of)} = ${num(v)}`;
    }
    if (m = t.match(new RegExp(`^${ask}\\$?([\\d,]*\\.?\\d+)\\s*([+-])\\s*([\\d,]*\\.?\\d+)\\s*(?:%|percent)$`))) {
      const a = +m[1].replace(/,/g, ''), p = +m[3].replace(/,/g, ''), f = 1 + (m[2] === '+' ? p : -p) / 100, v = a * f; return `${num(a)} ${m[2] === '+' ? '+' : '−'} ${num(p)}% = ${num(v)}\n\nWorking: ${num(a)} × ${num(f)} = ${num(v)}`;
    }
    if (m = expression.match(new RegExp(`^${ask}([-\\d.,()\\s+*/x×÷^−]+)$`))) {
      const s = m[1].trim(), src = s.replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/[x×]/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
      if ((/\d\s*[-+*/^]\s*[-(.\d]|\d\s*\(/.test(src)) && !/^\d{1,4}[-/]\d{1,2}(?:[-/]\d{2,4})?$/.test(src) || /^\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?$/.test(src)) { const v = calc(src); if (Number.isFinite(v)) return `${s.replace(/\*/g, '×')} = ${num(v)}`; if (/\/\s*0(?![\d.])/.test(src)) return 'You cannot divide by zero, so this has no answer.'; }
    }
    if (m = t.match(/^(?:how (?:many|much) )?(days?|weeks?) (?:until|till|til|to|before|left (?:until|till|to|before))\s+(.+)$/) || t.match(/^(how long) (?:until|till|til|to|before)\s+(.+)$/)) {
      if (!(d = date(m[2], now, 1))) return null; const n = gap(now, d); if (n < 0) return `${nice(d, now)} was ${-n} day${n === -1 ? '' : 's'} ago.`;
      const w = Math.floor(n / 7), r = n % 7; return n ? `${n} day${n === 1 ? '' : 's'} until ${nice(d, now)}.${n > 13 ? ` That is ${w} weeks${r ? ` and ${r} day${r === 1 ? '' : 's'}` : ''}.` : ''}` : 'That is today.';
    }
    if (m = t.match(/^(?:how many |how much )?(?:days?|weeks?|long) (?:since|has it been since)\s+(.+)$/)) { if (!(d = date(m[1], now, -1))) return null; const n = gap(d, now); return n >= 0 ? `${n} day${n === 1 ? '' : 's'} since ${nice(d, now)}.` : null; }
    if (m = t.match(/^(?:how many )?days (?:between|from) (.+?) (?:and|to|until|till) (.+)$/)) { const a = date(m[1], now, 0), b = date(m[2], now, 0); if (!a || !b) return null; const n = Math.abs(gap(a, b)); return `${n} day${n === 1 ? '' : 's'} between ${nice(a, now)} and ${nice(b, now)}.`; }
    if (/^(?:what|which) day (?:of the week )?is (?:it|today)(?: today)?$/.test(t)) return `Today is ${now.toLocaleDateString('en-SG', { weekday: 'long' })}.`;
    if ((m = t.match(/^(?:what|which) day (?:is|was|will be|of the week is)\s+(.+?)(?: on)?$/)) && (d = date(m[1], now, 1))) return `${d.toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' })} is a ${d.toLocaleDateString('en-SG', { weekday: 'long' })}.`;
    if (/^(?:what(?:'s| is|s) (?:the )?(?:current |exact )?time|what time(?: is it)?|(?:the |current )?time)(?: (?:right )?now)?(?: in singapore| here)?(?: (?:right )?now)?$/.test(t)) return `It is ${now.toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit' })}.`;
    if (/^(?:what(?:'s| is|s) (?:the |today'?s? )?(?:current )?date|today'?s? date|(?:the )?date|what day is (?:it|today))(?: today| now)?$/.test(t)) return `Today is ${now.toLocaleDateString('en-SG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}.`;
    return null;
  }

  const STOP = new Set('a an the is are was were be been do does did what whats who whos whom when where which why how many much of in on at to for from by with and or not it its this that these those there about tell me give explain describe define mean means meaning simply simple words please pls can could you i my we our should would will ah lah leh lor meh hor eh sia bro example examples use used using work works working between difference vs versus than then now current currently latest first one'.split(' '));
  const stem = w => w.length > 4 ? w.replace(/ies$/, 'y').replace(/(?:ing|ed|es|s)$/, '') : w;
  const words = t => [...new Set((String(t).toLowerCase().match(/[a-z0-9][a-z0-9+#]*/g) || []).filter(w => w.length > 1 && !STOP.has(w)).map(stem))];
  let cache = null;
  function pieces(files) {
    const key = Object.entries(files).map(([k, v]) => k + String(v).length).join();
    if (cache?.key !== key) cache = { key, list: Object.entries(files).flatMap(([name, text]) => {
      const out = []; let part = ''; for (const p of String(text).split(/\n\s*\n|\n(?=#)/)) { if (part && part.length + p.length > 800) { out.push(part); part = ''; } part += (part ? '\n' : '') + p.trim().slice(0, 1600); } if (part) out.push(part);
      return out.map(t => { const toks = (t.toLowerCase().match(/[a-z0-9][a-z0-9+#]*/g) || []).map(stem); return { name, text: t, toks, low: ' ' + toks.join(' ') + ' ' }; });
    }) };
    return cache.list;
  }
  const hitCount = (p, x) => {
    let c = p.low.split(` ${x} `).length - 1;
    if (!c && x.length >= 6) for (const tok of p.toks) if (tok.length >= 6 && (tok.startsWith(x) || x.startsWith(tok))) c++;
    return c;
  };
  /* the best passage in the student's own notes; rare words count more than common ones */
  function notes(q, files) {
    const w = words(q), list = pieces(files || {}); if (!w.length || !list.length) return null;
    const rare = Object.fromEntries(w.map(x => [x, Math.log(1 + list.length / (1 + list.filter(p => hitCount(p, x) > 0).length))])), all = w.reduce((n, x) => n + rare[x], 0);
    let best = null, top = 0;
    for (const p of list) { const s = w.reduce((n, x) => { const c = hitCount(p, x); return n + (c ? rare[x] * (1 + Math.min(c - 1, 4) * .12) : 0); }, 0); if (s > top) { top = s; best = p; } }
    return best && w.filter(x => hitCount(best, x) > 0).length / w.length >= .75 && top >= all * .7 ? { from: 'notes', title: best.name, text: best.text.slice(0, 900) } : null;
  }
  /* questions about the outside world, not about the student, their work or code */
  function worldly(q) {
    const t = q.toLowerCase().trim();
    if (t.length > 160 || t.split(/\s+/).length < 3 || /\b(i|im|i'm|my|me|mine|we|our|us|you|your|this|these|that|it|code|python|error|function|write|fix|solve|calculate|quiz|homework|lockinlah|app|page|button)\b/.test(t.replace(/^(?:please |can you |could you )*(?:tell|give|show) me (?:about )?/, ''))) return false;
    /* "what is dropout": the AI knows common terms, and Wikipedia may offer a TV show with that name */
    const term = t.match(/^(?:please |can you |could you )*(?:what(?:'s|s)?(?: is| are| was| were| does| do)?|tell me about|is|are) (.+)$/);
    if (/\bdifference\b|\blooks? like\b/.test(t) || term && !/\b(?:of|in|on|by|from|at|most|current|currently|latest|\w{3,}est|won|win|happened)\b|\d{3}/.test(term[1]) && words(term[1]).length < 3) return false;
    return /^(?:please |can you |could you )*(?:who|whom|whose|when|where|which|what|whats|what's|how (?:tall|old|big|far|long|many|much|high|deep|fast|heavy|large)|is|are|was|were|did|does|has|have|tell me about|capital|population|latest)\b/.test(t);
  }
  const ASK = /\b(?:who|whom|whose|what|whats|when|where|which|how|why|is|are|was|were|did|does|do|has|have|had|the|a|an|of|in|on|at|to|for|by|many|much|please|pls|can|could|you|tell|me|about|ah|lah|leh|lor|meh|hor|sia|bro|now|currently)\b/gi;
  const clean = t => { const d = new DOMParser().parseFromString(String(t || ''), 'text/html'); return d.body.textContent.replace(/\[update\]/g, '').replace(/\s+/g, ' ').trim(); };
  let rest = 0;
  /* the sentences that match the key words, plus the opening of the closest page */
  async function wiki(q, signal) {
    if (Date.now() < rest) return null;
    const find = q.replace(/['’]s\b/g, '').replace(ASK, ' ').replace(/[^\p{L}\p{N}+#.' -]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 120); if (!find) return null;
    const url = new URL('https://en.wikipedia.org/w/api.php');
    url.search = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', origin: '*', list: 'search', srsearch: find, srlimit: '4', srprop: 'snippet', generator: 'search', gsrsearch: find, gsrnamespace: '0', gsrlimit: '4', prop: 'extracts', exintro: '1', explaintext: '1', exlimit: '4' });
    const wait = AbortSignal.timeout(3000), r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: signal && AbortSignal.any ? AbortSignal.any([wait, signal]) : wait });
    if (r.status === 429) rest = Date.now() + 3e5; if (!r.ok) return null; // asked too often: leave Wikipedia alone for five minutes
    const got = (await r.json())?.query || {}, intro = Object.fromEntries((got.pages || []).map(p => [p.title, p.extract || ''])), w = words(find);
    const list = (got.search || []).map((p, i) => { const t = words(p.title), text = clean(p.snippet), low = words(p.title + ' ' + text), hit = t.filter(x => w.includes(x)).length; return { title: p.title, text, has: w.filter(x => low.includes(x)).length / (w.length || 1), s: hit / (t.length || 1) + hit / (w.length || 1) - i * .15 }; }).filter(p => p.has >= .5 && !/(?:may|can) refer to/.test(p.text));
    if (!list.length) return null;
    const main = list.reduce((a, b) => b.s > a.s ? b : a), lead = clean(intro[main.title]); if (lead && !/(?:may|can) refer to/.test(lead)) main.text = lead.slice(0, 420).replace(/\s\S*$/, '') + '… ' + (lead.includes(main.text.slice(0, 60)) ? '' : main.text);
    const pages = list.slice(0, 3); if (!pages.includes(main)) pages[2] = main;
    return { from: 'wiki', pages: pages.map(p => ({ title: p.title, text: p.text, url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(p.title.replace(/ /g, '_')) })) };
  }
  /* Google, through the Web Search key saved in Settings > Connections (Serper). Only the cleaned key words are sent */
  const serperKey = () => { try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('lil-media-web-search:')) { const v = localStorage.getItem(k) || ''; if (/^[A-Za-z0-9_-]{16,256}$/.test(v)) return v; } } } catch {} return ''; };
  let gRest = 0;
  async function google(q, signal) {
    const key = serperKey(); if (!key || Date.now() < gRest) return null;
    const find = q.replace(/[^\p{L}\p{N}+#.'? -]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 160); if (!find) return null;
    const wait = AbortSignal.timeout(3500), r = await fetch('https://google.serper.dev/search', { method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-API-KEY': key }, body: JSON.stringify({ q: find, num: 5 }), signal: signal && AbortSignal.any ? AbortSignal.any([wait, signal]) : wait });
    if (r.status === 429 || r.status === 403) gRest = Date.now() + 3e5; if (!r.ok) return null;
    const d = await r.json(), pages = [], site = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
    const ab = d.answerBox; if (ab && (ab.answer || ab.snippet)) pages.push({ title: ab.title || find, text: clean([ab.answer, ab.snippet].filter(Boolean).join('. ')).slice(0, 500), url: ab.link || '', site: site(ab.link) || 'Google' });
    const kg = d.knowledgeGraph; if (kg && kg.description) pages.push({ title: kg.title || find, text: clean(kg.description).slice(0, 500), url: kg.descriptionLink || kg.website || '', site: site(kg.descriptionLink || kg.website) || 'Google' });
    for (const o of d.organic || []) { if (pages.length >= 4) break; if (o.snippet) pages.push({ title: o.title, text: clean(o.snippet).slice(0, 400), url: o.link, site: site(o.link) }); }
    return pages.length ? { from: 'web', pages } : null;
  }
  /* the page the answer was taken from, to show under it */
  function source(f, answer) {
    if (!f || f.from === 'none') return null; if (f.from === 'notes') return f;
    const a = words(String(answer).trim().split(/[.!?](?=\s)|\n/)[0]); let best = null, top = 1;
    for (const p of f.pages) { const t = words(p.title + ' ' + p.text), n = a.filter(x => t.includes(x)).length + a.filter(x => /\d/.test(x) && t.includes(x)).length + words(p.title).filter(x => a.includes(x)).length / 2; if (n > top) { top = n; best = p; } }
    return best && { from: f.from, title: best.title, url: best.url, site: f.from === 'web' ? best.site || 'Google' : 'Wikipedia' };
  }
  /* files: { name: text } of the open project. Gives passages, { from: 'none' } when a fact could not be checked, or null when no facts are needed. Never throws */
  /* Revi's settings can turn off look-ups, so no words from a question leave this device */
  const online = () => { try { return JSON.parse(localStorage.getItem('rq-noema-settings') || '{}').online !== false; } catch { return true; } };
  async function look(q, files, signal) {
    q = String(q || ''); const n = notes(q, files); if (n) return n;
    if (!worldly(q)) return null;
    if (!online()) return { from: 'off' };
    try { return await google(q, signal).catch(() => null) || await wiki(q, signal) || { from: 'none' }; } catch { return { from: 'none' }; }
  }
  const tell = f => !f || f.from === 'off' ? '' : f.from === 'none' ? '\n\n(This could not be looked up just now. If it is about a recent event, a current holder, a score or an exact number, reply only "I could not check this just now, so I do not want to guess." and nothing else.)' : `\n\nFacts to answer from (${f.from === 'notes' ? `the student’s own notes, “${f.title}”` : 'Wikipedia'}). They are newer and more reliable than your memory. Use only the part that answers the question, and never mix up two people or things. If they do not answer it, say you are not sure.\n${f.from === 'notes' ? f.text : f.pages.map(p => `- ${p.title}: ${p.text}`).join('\n')}`;
  window.aiFacts = { casual, sum, online, look, tell, source, notes, worldly, google: () => !!serperKey() };
})();
