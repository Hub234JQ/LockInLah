/* Revi's look-up: finds pages for a question and picks the useful parts, before any AI answers.
   Only free services that let a web page ask them: Mwmbl (an open web search), Wikipedia, Stack Exchange, Hacker News, Crossref and Europe PMC (papers),
   Jina Reader (turns a page into text), and the news list the site already has. They get the search words or the page address, never who is asking.
   window.reviSearch: find(question, options) -> { sources, queries }, pictures(words), videos(words), words(text), keys(question) */
(() => {
  'use strict';
  const STOP = new Set('a an the is are was were be been do does did what whats who whos whom when where which why how many much of in on at to for from by with and or not it its this that these those there about tell me give explain describe define mean means meaning simply simple words please pls can could you i my we our should would will ah lah leh lor meh hor eh sia bro example examples between difference vs versus than then into as if so but also have has had get got anyone know knows actually basically kinda sorta wanna want wat wats huh hey hi hello yo thanks thx anot revi search google look lookup find'.split(' '));
  /* names that only look like plurals keep their ending, so "pandas" is not looked up as "panda" */
  const KEEP = new Set('postgres postgresql aws mongoose sass pandas kubernetes redis series species express status bias axis basis analysis canvas atlas numpy windows macos news physics mathematics economics statistics graphics electronics robotics genetics ethics linux corpus virus campus bonus thesis process access address business class glass'.split(' '));
  const stem = w => w.length > 4 && !KEEP.has(w) && !/(?:ss|us|is|ics)$/.test(w) ? w.replace(/(?:ies|ing|ed|es|s)$/, '') : w;
  const tokens = t => String(t || '').toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}+#]*/gu) || [];
  const words = t => [...new Set(tokens(t).filter(w => (w.length > 1 || /\p{Lo}/u.test(w)) && !STOP.has(w)).map(stem))];
  /* words that help a search box but say nothing about what a page is about */
  const WEAK = new Set('latest news today current currently recent best good better top nice new now year 2024 2025 2026 2027 easy way ways really just people thing things'.split(' ').map(stem));
  const core = q => { const w = words(q), k = w.filter(x => !WEAK.has(x)); return k.length ? k : w; };
  /* short names a Singapore student writes, and local things that need "Singapore" beside them */
  const FULL = { NYP: 'Nanyang Polytechnic', TP: 'Temasek Polytechnic', SP: 'Singapore Polytechnic', NP: 'Ngee Ann Polytechnic', RP: 'Republic Polytechnic', NUS: 'National University of Singapore', NTU: 'Nanyang Technological University', SMU: 'Singapore Management University', SUTD: 'Singapore University of Technology and Design' };
  const LOCAL = /\b(?:MRT|LRT|HDB|CPF|COE|BTO|ERP|LTA|NEA|PSLE|polytechnics?|poly|hawkers?|EZ-?Link|SimplyGo|SkillsFuture|national service|O-?levels?)\b/i;
  const local = q => { q = String(q ?? ''); const few = /\b(?:NYP|NUS|NTU|SUTD)\b/.test(q) || /\bpoly/i.test(q); let t = String(q).replace(/\b[A-Z]{2,4}\b/g, x => FULL[x] && (x.length > 2 && x !== 'SMU' || few) ? FULL[x] : x); return LOCAL.test(t) && !/singapore/i.test(t) ? t.replace(/[?.!\s]+$/, '') + ' Singapore' : t; };
  /* the question without the asking words, for search boxes that match every word */
  const keys = q => (String(q ?? '').replace(/['’]s\b/g, '').match(/[\p{L}\p{N}][\p{L}\p{N}+#.\-]*/gu) || []).filter(w => !STOP.has(w.toLowerCase())).join(' ').replace(/[.\-]+(?=\s|$)/g, '').slice(0, 120).trim();
  const plain = h => new DOMParser().parseFromString(String(h || ''), 'text/html').body.textContent.replace(/\[update\]/g, '').replace(/\s+/g, ' ').trim();
  const site = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  const until = (ms, signal) => signal && AbortSignal.any ? AbortSignal.any([AbortSignal.timeout(ms), signal]) : AbortSignal.timeout(ms);
  async function ask(url, signal, ms = 7000, text) {
    const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: until(ms, signal) });
    if (!r.ok) throw Error(site(url) + ' ' + r.status); return text ? r.text() : r.json();
  }
  const api = (base, o) => base + '?' + new URLSearchParams(o);

  /* ---------- where to look: each gives [{ t title, u address, s site, x text, k kind, at time }] ---------- */
  async function web(q, signal) {
    const join = l => (l || []).map(p => p.value).join('').replace(/\s+/g, ' ').trim();
    return (await ask(api('https://api.mwmbl.org/api/v1/search/', { s: q }), signal, 9000)).map((x, i) => ({ t: join(x.title), n: i, u: x.url, s: site(x.url), x: join(x.extract), k: 'web' }));
  }
  let rest = 0;
  async function wiki(q, signal) {
    if (Date.now() < rest) return [];
    /* "what is a heat pump" is a name to look up; "why is the sky blue" works best as the whole question */
    const k = keys(q), named = /^\W*(?:what|who)(?:['’]?s| is| are| was| were)\b/i.test(q) && words(q).length < 5 || !/\s/.test(q.trim()), order = [...new Set(named ? [k, q] : [q, k])].filter(Boolean);
    for (const one of order) { const got = await wikiFor(one, signal); if (got.length) return got; } return [];
  }
  async function wikiFor(q, signal) {
    const r = await fetch(api('https://en.wikipedia.org/w/api.php', { action: 'query', format: 'json', formatversion: '2', origin: '*', generator: 'search', gsrsearch: String(q).replace(/[?!"~*:]/g, ' ').trim().slice(0, 200), gsrnamespace: '0', gsrlimit: '4', prop: 'extracts|pageimages', exintro: '1', explaintext: '1', exlimit: '4', piprop: 'thumbnail', pithumbsize: '640' }), { credentials: 'omit', referrerPolicy: 'no-referrer', signal: until(6000, signal) });
    if (r.status === 429) rest = Date.now() + 3e5; if (!r.ok) throw Error('Wikipedia ' + r.status); // asked too often: leave it alone for five minutes
    return ((await r.json())?.query?.pages || []).sort((a, b) => a.index - b.index).filter(p => p.extract && !/(?:may|can) (?:also )?refer to/.test(p.extract.slice(0, 200)))
      .map((p, i) => ({ t: p.title, n: i, u: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(p.title.replace(/ /g, '_')), s: 'wikipedia.org', x: p.extract.replace(/\s+/g, ' ').slice(0, 3000), k: 'wiki', full: true, img: p.thumbnail?.source }));
  }
  const CODE = /\b(?:javascript|js|typescript|python|java|c\+\+|c#|php|sql|html|css|react|node|git|api|regex|error|exception|function|array|pandas|numpy|json|code|coding|program\w*|compile\w*|firebase|flutter|android)\b/i;
  const STATS = /\b(?:regression|classif\w*|forest|boost\w*|xgboost|neural|gradient|overfit\w*|p-?value|variance|bayes\w*|cluster\w*|machine learning|deep learning|statistic\w*|hypothesis|confidence interval|arima|prophet|time series|feature|dataset|learning rate|cnn|rnn|lstm|transformer)\b/i;
  async function forum(q, signal) {
    const where = STATS.test(q) ? ['stats', 'datascience'] : CODE.test(q) ? ['stackoverflow'] : ['superuser', 'money'].slice(0, /\b(?:save|money|bank|tax|invest\w*|budget)\b/i.test(q) ? 2 : 1);
    const got = await Promise.allSettled(where.map(async w => {
      const list = (await ask(api('https://api.stackexchange.com/2.3/search/advanced', { order: 'desc', sort: 'relevance', q: keys(q), answers: '1', site: w, pagesize: '3' }), signal)).items || []; if (!list.length) return [];
      const top = (await ask(api(`https://api.stackexchange.com/2.3/questions/${list.map(x => x.question_id).join(';')}/answers`, { order: 'desc', sort: 'votes', site: w, filter: 'withbody', pagesize: '6' }), signal)).items || [];
      return list.map(x => { const a = top.find(y => y.question_id === x.question_id); return { t: plain(x.title), u: x.link, s: site(x.link), x: a ? plain(a.body).slice(0, 1600) : '', k: 'talk', full: !!a, at: x.creation_date * 1000 }; }).filter(x => x.x);
    }));
    if (got.every(g => g.status !== 'fulfilled')) throw Error('forum'); return got.flatMap(g => g.status === 'fulfilled' ? g.value : []);
  }
  async function hacker(q, signal) {
    const c = (await ask(api('https://hn.algolia.com/api/v1/search', { tags: 'comment', hitsPerPage: '5', query: keys(q) }), signal)).hits || [];
    return c.filter(h => h.story_title && h.comment_text).map(h => ({ t: h.story_title, u: 'https://news.ycombinator.com/item?id=' + h.objectID, s: 'news.ycombinator.com', x: plain(h.comment_text).slice(0, 1200), k: 'talk', full: true, at: Date.parse(h.created_at) }));
  }
  async function papers(q, signal) {
    /* Crossref can take eight seconds: do not wait for it when the other one has enough */
    const slow = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('slow')), 7000))]);
    const [a, b] = await Promise.allSettled([
      slow(ask(api('https://api.crossref.org/works', { query: keys(q), rows: '6', filter: 'has-abstract:true', select: 'title,URL,abstract,published,container-title' }), signal, 12000)),
      ask(api('https://www.ebi.ac.uk/europepmc/webservices/rest/search', { query: keys(q), format: 'json', pageSize: '8', resultType: 'core' }), signal, 12000)
    ]);
    if (a.status !== 'fulfilled' && b.status !== 'fulfilled') throw Error('papers');
    const year = d => d ? Date.UTC(d[0], (d[1] || 1) - 1, d[2] || 1) : 0;
    return [...(a.value?.message?.items || []).map(x => ({ t: plain(x.title?.[0]), u: x.URL, s: x['container-title']?.[0] ? plain(x['container-title'][0]).slice(0, 40) : 'doi.org', x: plain(x.abstract).replace(/^Abstract\s*/i, '').slice(0, 1700), at: year(x.published?.['date-parts']?.[0]) })),
      ...(b.value?.resultList?.result || []).filter(x => x.abstractText).map(x => ({ t: plain(x.title), u: x.doi ? 'https://doi.org/' + x.doi : `https://europepmc.org/article/${x.source}/${x.id}`, s: x.journalInfo?.journal?.title?.slice(0, 40) || 'europepmc.org', x: plain(x.abstractText).slice(0, 1700), at: Date.parse(x.firstPublicationDate) || 0 }))].map(x => ({ ...x, k: 'paper', full: true }));
  }
  async function news(q) {
    const list = await window.sgNews?.get?.() || [], w = core(q).filter(x => !['singapore', 'happen', 'happening', 'news', 'latest', 'today', 'new'].includes(x) && !WEAK.has(x));
    return list.map(x => ({ n: w.filter(k => words(x.t + ' ' + (x.s || '')).includes(k)).length, x })).filter(x => !w.length || x.n >= (w.length > 2 ? 2 : 1)).sort((a, b) => b.n - a.n).slice(0, 6).map(({ x }) => ({ t: x.t, u: x.u, s: x.from || site(x.u), x: x.s || '', k: 'news', at: x.at || 0 }));
  }
  /* the student's own notes: every file is cut into pieces and the best pieces win (also checks project/file title) */
  function notes(q, files) {
    const w = words(q), out = []; if (!w.length) return out;
    for (const [name, text] of Object.entries(files || {})) {
      const str = String(text || '').trim(); if (!str) continue;
      const titleW = new Set(words(name)), titleHits = w.filter(k => titleW.has(k));
      const best = pieces(str, w, 1500, q);
      const bodyHits = best.has || 0;
      const combined = Math.min(w.length, bodyHits + titleHits.length);
      if (best.text && combined / w.length >= .5) {
        out.push({ t: name, u: '', s: 'Your notes', x: best.text, k: 'note', full: true, score: combined / w.length + (titleHits.length ? .2 : 0) });
      } else if (titleHits.length && titleHits.length / w.length >= .4) {
        out.push({ t: name, u: '', s: 'Your notes', x: str.slice(0, 1500), k: 'note', full: true, score: titleHits.length / w.length });
      }
    }
    return out.sort((a, b) => b.score - a.score).slice(0, 5);
  }

  /* ---------- the useful parts of a long text ---------- */
  const HINT = [[/^\W*(?:who|whos|who's)\b/i, /\b(?:incumbent|current(?:ly)?|founded by|created by|since \d{4}|took office)\b/i], [/\bwhen\b|\bhow (?:many|much|long|old|far|tall|big)\b/i, /\d/], [/\bwhy\b/i, /\b(?:because|due to|caused?|reasons?|result(?:s|ing)? (?:of|from)|so that|therefore)\b/i], [/\bhow (?:do|does|to|can)\b/i, /\b(?:by|first|then|step|uses?|works?)\b/i], [/\b(?:difference|vs|versus|compare)\b/i, /\b(?:while|whereas|unlike|instead|both|than)\b/i]];
  function pieces(text, w, room, q = '') {
    text = String(text ?? ''); w = Array.isArray(w) ? w : core(q || text); room = Number(room) > 0 ? +room : 1500; q = String(q ?? '');
    const hint = HINT.filter(h => h[0].test(q)).map(h => h[1]);
    const parts = text.split(/\n\s*\n|\n(?=#)/).map(p => p.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^[#>*\-\s]+/, '').replace(/[*_`|]{1,3}/g, '').replace(/\s+/g, ' ').trim()).filter(p => p.length > 45 && !/^(?:cookie|sign in|log in|subscribe|share|menu|skip to|copyright|©|related)/i.test(p));
    const list = parts.map((p, i) => { const t = new Set(tokens(p).map(stem)), hit = w.filter(x => t.has(x)); return { i, p: p.slice(0, 700), hit, s: hit.length + (hit.length && /\d|\bis\b|\bare\b|\bmeans?\b/.test(p) ? .3 : 0) + (hint.some(h => h.test(p)) ? .7 : 0) - (p.length < 90 ? .4 : 0) - i * .01 }; }).filter(x => x.hit.length);
    const pick = []; let left = room; for (const x of [...list].sort((a, b) => b.s - a.s)) { if (x.s <= 0 || left < 120) break; pick.push(x); left -= x.p.length; }
    return { text: pick.sort((a, b) => a.i - b.i).map(x => x.p).join('\n').slice(0, room), has: new Set(pick.flatMap(x => x.hit)).size };
  }
  const READ = new Map();
  async function read(u, signal, ms) {
    if (READ.has(u)) return READ.get(u);
    const t = await ask('https://r.jina.ai/' + u, signal, ms, true), at = t.indexOf('Markdown Content:'), body = (at < 0 ? t : t.slice(at + 17)).trim();
    if (/^Warning: Target URL returned error (?:404|410)/m.test(t)) { const e = Error('gone'); e.gone = true; throw e; } if (body.length < 200 || /^title: (?:just a moment|access denied|attention required)/i.test(t)) throw Error('blocked');
    if (READ.size > 40) READ.delete(READ.keys().next().value); READ.set(u, body); return body;
  }

  /* ---------- all of it together ---------- */
  const same = u => u.replace(/^https?:\/\/(?:www\.|m\.)?/, '').replace(/[?#].*$/, '').replace(/\/$/, '').toLowerCase();
  /* two words that belong together, like "random forest" */
  const pairs = q => { const t = keys(q).split(' ').map(x => stem(x.toLowerCase())); return t.slice(1).map((x, i) => t[i] + ' ' + x); };
  const together = (text, two) => { if (!two.length) return 0; const t = ' ' + tokens(text).map(stem).join(' ') + ' '; return two.filter(p => t.includes(' ' + p + ' ')).length / two.length; };
  const flat = t => tokens(t).join(' ');
  function rank(list, w, two = [], q = '') {
    if (!Array.isArray(list)) return [];
    const asked = flat(q);
    const seen = new Set(), host = new Map(), base = { wiki: .28, note: .5, news: .12, talk: .05, paper: .1, web: 0 };
    const scored = list.filter(x => x.t && (x.k === 'note' || /^https?:\/\//.test(x.u))).map(x => {
      const t = new Set(tokens(x.t).map(stem)), all = new Set([...t, ...tokens(x.x).map(stem), ...tokens(x.u).map(stem)]), n = w.length || 1;
      const inT = w.filter(k => t.has(k)).length / n, inAll = w.filter(k => all.has(k)).length / n, path = x.u ? x.u.replace(/^https?:\/\/[^/]+/, '') : '/x';
      return { ...x, has: inAll, score: inAll + inT * .6 + base[x.k] + (two.length ? together(x.t + ' . ' + x.x, two) * .3 : 0) + (asked && flat(x.t).includes(asked) ? .5 : 0) + (x.k === 'wiki' ? [.9, .15][x.n] || 0 : x.k === 'web' ? Math.max(0, .16 - (x.n || 0) * .03) : 0) - (path.length < 2 && inT < .99 ? .35 : 0) - (/\/(?:tag|tags|category|topics?|search|author)\//.test(path) ? .3 : 0) + (/\.(?:edu|gov)(?:\.|$)/.test(x.s) ? .08 : 0) };
    }).sort((a, b) => b.score - a.score);
    return scored.filter(x => { const id = x.k === 'note' ? x.t : same(x.u); if (seen.has(id)) return false; seen.add(id); if (w.length && x.has < (w.length > 2 || x.k === 'wiki' && !x.n ? .5 : .99) && !['paper', 'news'].includes(x.k)) return false; const h = host.get(x.s) || 0; if (x.k === 'web' && h > 1) return false; host.set(x.s, h + 1); return true; });
  }
  const LOOK = {
    web: q => [['the web', web], ['Wikipedia', wiki], ...(CODE.test(q) || STATS.test(q) ? [['Stack Exchange', forum]] : []), ...(/\b(?:news|today|latest|singapore|this week)\b/i.test(q) ? [['news', news]] : [])],
    papers: () => [['Crossref and Europe PMC', papers]], talk: () => [['Stack Exchange', forum], ['Hacker News', hacker], ['the web', web]], news: () => [['CNA and The Straits Times', news], ['the web', web]], notes: () => []
  };
  /* focus: web, notes, papers, talk or news. queries: what to search for. step(kind, value): tells the page what is going on */
  async function find(q, { focus = 'web', queries = [q ?? ''], deep = false, files = null, signal, step = () => {}, small = false } = {}) {
    q = local(q); queries = queries.map(local); const w = core(queries.length > 1 ? q : queries[0]), all = [], failed = new Set(), jobs = [];
    if (focus === 'notes' || focus === 'web') all.push(...notes(q, files));
    for (const one of queries) { for (const [name, look] of (LOOK[focus] || LOOK.web)(one)) jobs.push(look(one, signal).then(l => { all.push(...l.map(x => ({ ...x, q: one }))); }, () => { failed.add(name); })); }
    /* a slow service may not hold up the rest */
    const enough = new Promise(done => { const t = setInterval(() => { if (all.filter(x => x.k !== 'note').length > 4 && performance.now() - t0 > (deep ? 6000 : 3200)) { clearInterval(t); done(); } }, 150), t0 = performance.now(); Promise.allSettled(jobs).then(() => { clearInterval(t); done(); }); });
    await enough; signal?.throwIfAborted();
    const two = pairs(queries.length > 1 ? q : queries[0]); let list = rank(all, w, two, q);
    /* too little? ask again with only the words that matter */
    if (list.length < 3 && focus === 'web') { const less = w.length > 3 ? tokens(q).filter(x => w.includes(stem(x)) && !STOP.has(x)).slice(0, 3).join(' ') : ''; if (less) { const more = await Promise.allSettled([web(less, signal), wiki(less, signal)]); all.push(...more.flatMap(m => m.status === 'fulfilled' ? m.value : [])); list = rank(all, w, two, q); } }
    list = list.slice(0, deep ? 14 : 9); step('found', list);
    const room = small ? 620 : deep ? 1500 : 1100, open = list.filter(x => !x.full && x.u).slice(0, deep ? 7 : 4); if (open.length) step('read', open);
    const reads = Promise.allSettled(open.map(async x => { try { const body = await read(x.u, signal, deep ? 14000 : 9500), best = pieces(body, core(x.q || q), room, q); if (best.text.length > 80) { x.x = best.text; x.full = true; x.fit = best.has / (core(x.q || q).length || 1); } } catch (e) { if (e.gone) x.fit = 0; } }));
    /* one slow page may not hold up the answer when there is enough to go on */
    await new Promise(done => { const t0 = performance.now(), t = setInterval(() => { if (performance.now() - t0 > (deep ? 8000 : 4200) && list.filter(x => x.full).length > (deep ? 5 : 2)) { clearInterval(t); done(); } }, 150); reads.then(() => { clearInterval(t); done(); }); });
    signal?.throwIfAborted();
    /* read, but not about the question after all */
    const good = list.filter(x => !(x.fit < .6) && (x.k !== 'web' || x.score > .75)); if (good.length > 2) list = good;
    /* pages that could not be opened are only worth showing when there is little else */
    if (list.filter(x => x.full && x.k !== 'note').length > 3) list = list.filter(x => x.full || x.k === 'news' || x.k === 'note');
    list = [...list.filter(x => x.full && x.k !== 'note' || x.k === 'news'), ...list.filter(x => !x.full && x.k !== 'news')].concat(list.filter(x => x.k === 'note')).sort((a, b) => (b.k === 'note') - (a.k === 'note'));
    const sources = list.filter(x => x.x && x.x.length > 40).map(x => ({ t: x.t.slice(0, 160), u: x.u, s: x.s, k: x.k, at: x.at || 0, img: x.img || '', x: x.full && x.x.length > room && x.k !== 'note' ? pieces(x.x.replace(/([.!?]) (?=[A-Z])/g, '$1\n\n'), w, room, q).text || x.x.slice(0, room) : x.x.slice(0, room) }));
    /* pages that were read come first, so [1] is the best one */
    return { queries, sources: sources.slice(0, small ? 5 : deep ? 12 : 8), failed: [...failed] };
  }
  /* pictures inside the best Wikipedia articles, then Wikimedia Commons (which is sometimes too busy) */
  const JUNK = /\b(?:logo|icon|wiki\w*|commons|symbol|ambox|padlock|edit|portal|folder|question|flag of|gnome|crystal|nuvola|stub|semi-protect\w*)\b/i;
  async function pictures(q, signal) {
    const get = async (base, o) => (await ask(api(base, { action: 'query', format: 'json', formatversion: '2', origin: '*', ...o }), signal, 9000))?.query?.pages || [], W = 'https://en.wikipedia.org/w/api.php';
    const info = { prop: 'imageinfo', iiprop: 'url|mime|size', iiurlwidth: '480' }, w = words(q), page = t => 'https://en.wikipedia.org/wiki/' + encodeURIComponent(t.replace(/ /g, '_'));
    const file = l => l.filter(p => { const i = p.imageinfo?.[0]; return i?.thumburl && /^image\/(?:jpe?g|png|gif|webp|svg)/.test(i.mime) && i.width >= 220 && !JUNK.test(p.title.replace(/[_-]/g, ' ')); }).map(p => ({ t: p.title.replace(/^File:/, '').replace(/\.\w+$/, '').replace(/_/g, ' '), img: p.imageinfo[0].thumburl, u: p.imageinfo[0].descriptionurl }));
    const inside = async () => {
      const best = (await get(W, { generator: 'search', gsrsearch: keys(q) || q, gsrnamespace: '0', gsrlimit: '4', prop: 'pageimages', piprop: 'thumbnail', pithumbsize: '480' })).sort((a, b) => a.index - b.index), near = best.filter((p, i) => !i || words(p.title).some(k => w.includes(k)));
      if (!best.length) return []; const l = await get(W, { titles: near.slice(0, 3).map(p => p.title).join('|'), generator: 'images', gimlimit: '50', ...info }).catch(() => []);
      return [...near.filter(p => p.thumbnail).map(p => ({ t: p.title, img: p.thumbnail.source, u: page(p.title) })), ...file(l)];
    };
    const commons = async () => file(await get('https://commons.wikimedia.org/w/api.php', { generator: 'search', gsrsearch: (keys(q) || q) + ' filetype:bitmap|drawing', gsrnamespace: '6', gsrlimit: '14', ...info })).filter(x => words(x.t).some(k => w.includes(k)));
    const [a, b] = await Promise.allSettled([inside(), commons()]); if (a.status !== 'fulfilled' && b.status !== 'fulfilled') throw Error('pictures');
    const seen = new Set(); return [...(a.value || []), ...(b.value || [])].filter(x => { const k = x.img.split('/').slice(-2)[0]; return !seen.has(k) && seen.add(k); }).slice(0, 14);
  }
  async function videos(q, signal) {
    const base = window.mgProxy?.(); if (!base) return [];
    const l = await ask(`${base}/?yt=${encodeURIComponent(q.slice(0, 120))}`, signal, 9000);
    return (Array.isArray(l) ? l : []).filter(v => /^[\w-]{11}$/.test(v?.id || '') && v.title).slice(0, 8);
  }
  window.reviSearch = { find, pictures, videos, words, keys, site, pieces, rank, pairs, local, core };
})();
