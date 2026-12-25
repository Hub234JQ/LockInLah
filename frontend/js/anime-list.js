/* LockInLah - My Anime & Manga List. Keep track of what you watch and read, bring your list over from Kitsu, AniList or a MyAnimeList file,
   and send your progress back to them. The manga reader and the anime page call window.mediaTrack when something is finished.
   Loaded only when needed. Searches go to AniList (free). Kitsu's sign-in token stays on this device; its password is never kept. */
(function () {
  if (window.mediaTrack) return;
  const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MAX = 1500, KINDS = {
    anime: { key: 'amlq-anime-list', T: 'ANIME', count: 'episodes', ks: 'episodeCount', a: 'an anime', tabs: { w: 'Watching', p: 'Plan to watch', c: 'Finished', h: 'On hold', d: 'Dropped' }, unit: 'Episode', units: 'episodes', go: 'Start watching', did: 'Watched' },
    manga: { key: 'amlq-manga-list', T: 'MANGA', count: 'chapters', ks: 'chapterCount', a: 'a manga', tabs: { w: 'Reading', p: 'Plan to read', c: 'Finished', h: 'On hold', d: 'Dropped' }, unit: 'Chapter', units: 'chapters', go: 'Start reading', did: 'Read' }
  };
  const readL = k => { try { const o = JSON.parse(localStorage.getItem(KINDS[k].key)); return Array.isArray(o?.l) ? o.l.filter(x => x && x.t && KINDS.anime.tabs[x.st]) : []; } catch { return []; } };
  let kind = 'anime', K = KINDS.anime, TABS = K.tabs, L = readL('anime'), tab = 'w', q = '', found = null, note = '', busy = '', open = false, ask = 0, undo = null, shelf = null, airs = {};
  const saveL = (k, l) => { try { localStorage.setItem(KINDS[k].key, JSON.stringify({ l })); return true; } catch { note = 'This browser is out of space, so the list was not saved.'; return false; } }, save = () => saveL(kind, L);
  const setKind = k => { kind = KINDS[k] ? k : 'anime'; K = KINDS[kind]; TABS = K.tabs; L = readL(kind); };
  const norm = t => String(t).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''), img = u => /^https:\/\/(?:s\d+\.anilist\.co|media\.kitsu\.(?:io|app)|cdn\.myanimelist\.net)\//.test(u || '') ? u : '';
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const gql = async (query, variables) => { const r = await fetch('https://graphql.anilist.co', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, credentials: 'omit', body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(20000) }), j = await r.json().catch(() => ({})); if (!r.ok || j.errors) throw Error(r.status === 404 ? 'none' : r.status === 429 ? 'AniList is busy. Try again in a minute.' : j.errors?.[0]?.message || 'AniList did not answer.'); return j.data; };
  const media = k => `id idMal isAdult ${KINDS[k].count} status title{romaji english} coverImage{large}${k === 'anime' ? ' nextAiringEpisode{episode airingAt}' : ''}`;
  const fromAL = m => ({ al: m.id, mal: m.idMal || 0, t: m.title.english || m.title.romaji, img: img(m.coverImage?.large), n: m.episodes || m.chapters || 0 });

  const marks = x => [x.al && 'a' + x.al, x.mal && 'm' + x.mal, x.ki && 'k' + x.ki, 't' + norm(x.t)].filter(Boolean);
  /* titles you took off yourself stay off, until you add or read them again */
  const GONE = 'amlq-list-gone', gone = () => { try { const a = JSON.parse(localStorage.getItem(GONE)); return Array.isArray(a) ? a : []; } catch { return []; } }, setGone = a => { try { localStorage.setItem(GONE, JSON.stringify(a.slice(-400))); } catch { } };
  /* puts new entries in. The same title is updated, and never loses progress */
  function merge(list, L_ = L, kd = kind) {
    const L = L_; let add = 0, up = 0; const by = new Map(), back = new Set(); for (const x of L) for (const i of marks(x)) by.set(i, x);
    for (const x of list) {
      if (!x.t) continue; const old = x.al && by.get('a' + x.al) || x.mal && by.get('m' + x.mal) || x.ki && by.get('k' + x.ki) || by.get('t' + norm(x.t));
      if (old) { const was = old.p || 0, p = Math.max(was, x.p || 0), st = x.p >= (old.p || 0) ? x.st : old.st; if (p !== old.p || st !== old.st || (x.sc && x.sc !== old.sc)) up++; Object.assign(old, { p, st, sc: x.sc || old.sc || 0, al: old.al || x.al || 0, mal: old.mal || x.mal || 0, ki: old.ki || x.ki || 0, img: old.img || x.img || '', n: old.n || x.n || 0, at: p > was ? x.at || Date.now() : old.at }); continue; }
      if (L.length >= MAX) break; const y = { id: id(), al: 0, mal: 0, ki: 0, img: '', n: 0, p: 0, sc: 0, st: 'p', at: Date.now(), ...x, t: String(x.t).slice(0, 160) }; L.push(y); add++; for (const i of marks(y)) { by.set(i, y); back.add(kd + i); }
    }
    const g = gone(); if (g.some(i => back.has(i))) setGone(g.filter(i => !back.has(i)));
    return [add, up];
  }
  async function anilist(name, k = kind, run = gql) {
    const d = await run(`query($n:String){MediaListCollection(userName:$n,type:${KINDS[k].T}){lists{isCustomList entries{status progress updatedAt score(format:POINT_10) media{${media(k)}}}}}}`, { n: name }).catch(e => { throw e.message === 'none' ? Error('AniList has no user with that name, or the list is private.') : e; });
    const st = { CURRENT: 'w', REPEATING: 'w', PLANNING: 'p', COMPLETED: 'c', PAUSED: 'h', DROPPED: 'd' };
    return (d.MediaListCollection?.lists || []).filter(l => !l.isCustomList).flatMap(l => l.entries).filter(e => e.media && !e.media.isAdult).map(e => ({ ...fromAL(e.media), p: e.progress || 0, ...(e.updatedAt ? { at: e.updatedAt * 1000 } : {}), sc: Math.round(e.score || 0), st: st[e.status] || 'p' }));
  }
  async function kitsu(name, say, k = kind, me = 0) {
    const api = KAPI, get = async u => { if (me) return kget(u.slice(KAPI.length)); const r = await fetch(u, { headers: { Accept: 'application/vnd.api+json' }, credentials: 'omit', signal: AbortSignal.timeout(20000) }); if (!r.ok) throw Error('Kitsu did not answer. Try again.'); return r.json(); }; let user = me || null;
    if (!me) for (const f of ['slug', 'name']) { const j = await get(`${api}users?${new URLSearchParams({ [`filter[${f}]`]: f === 'slug' ? name.toLowerCase() : name, 'fields[users]': 'name', 'page[limit]': '1' })}`); if (j.data?.[0]) { user = j.data[0].id; break; } }
    if (!user) throw Error('Kitsu has no user with that name.'); const st = { current: 'w', planned: 'p', completed: 'c', on_hold: 'h', dropped: 'd' }, out = []; let at = 0;
    for (; ;) {
      const j = await get(`${api}library-entries?${new URLSearchParams({ 'filter[userId]': user, 'filter[kind]': k, 'page[limit]': '500', 'page[offset]': at, include: k, 'fields[libraryEntries]': 'status,progress,ratingTwenty,progressedAt,updatedAt,' + k, [`fields[${k}]`]: `canonicalTitle,titles,${KINDS[k].ks},posterImage,ageRating${k === 'anime' ? ',nsfw' : ''}` })}`), m = new Map((j.included || []).filter(x => x.type === k).map(x => [x.id, x.attributes]));
      for (const e of j.data || []) { const a = m.get(e.relationships?.[k]?.data?.id); if (a && !a.nsfw && a.ageRating !== 'R18') out.push({ ki: +e.relationships[k].data.id, t: a.titles?.en || a.canonicalTitle, img: img(a.posterImage?.small || a.posterImage?.tiny), n: a[KINDS[k].ks] || 0, p: e.attributes.progress || 0, ...(Date.parse(e.attributes.progressedAt || e.attributes.updatedAt) ? { at: Date.parse(e.attributes.progressedAt || e.attributes.updatedAt) } : {}), sc: Math.round((e.attributes.ratingTwenty || 0) / 2), st: st[e.attributes.status] || 'p' }); }
      at += 500; say(`Got ${out.length} so far…`); if (!(j.data?.length === 500) || at >= MAX) break;
    }
    return out;
  }
  async function malFile(f) {
    if (f.size > 30e6) throw Error('That file is too big.'); let blob = f; const b = new Uint8Array(await f.slice(0, 2).arrayBuffer());
    if (b[0] === 31 && b[1] === 139) blob = await new Response(f.stream().pipeThrough(new DecompressionStream('gzip'))).blob();
    const x = new DOMParser().parseFromString(await blob.text(), 'text/xml'), k = x.getElementsByTagName('manga').length ? 'manga' : 'anime', a = [...x.getElementsByTagName(k)], g = (n, t) => n.getElementsByTagName(t)[0]?.textContent.trim() || ''; if (!a.length) throw Error('That is not a list from MyAnimeList.');
    /* the file says itself what it is, so an anime file picked on the manga side still lands in the right place */
    if (k !== kind) { setKind(k); strip(); }
    const st = { 'watching': 'w', 'reading': 'w', '1': 'w', 'completed': 'c', '2': 'c', 'on-hold': 'h', '3': 'h', 'dropped': 'd', '4': 'd', 'plan to watch': 'p', 'plan to read': 'p', '6': 'p' }, F = k === 'manga' ? ['manga_mangadb_id', 'manga_title', 'manga_chapters', 'my_read_chapters'] : ['series_animedb_id', 'series_title', 'series_episodes', 'my_watched_episodes'];
    return a.map(n => ({ mal: +g(n, F[0]) || 0, t: g(n, F[1]), n: +g(n, F[2]) || 0, p: +g(n, F[3]) || 0, sc: +g(n, 'my_score') || 0, st: st[g(n, 'my_status').toLowerCase()] || 'p' }));
  }
  /* MyAnimeList files have no pictures, so AniList fills those in and says when the next episode is out */
  async function fill() {
    const mine = ask, k = kind, M = media(k), need = L.filter(x => (x.al || x.mal) && (!x.img || !x.al || kind === 'anime' && x.st === 'w' && !airs[x.id])).slice(0, 150); if (!need.length || !navigator.onLine) return; let got = false;
    for (let i = 0; i < need.length; i += 50) {
      const part = need.slice(i, i + 50), al = part.filter(x => x.al).map(x => x.al), mal = part.filter(x => !x.al).map(x => x.mal);
      try {
        const d = await gql(`query($a:[Int],$m:[Int]){${al.length ? `a:Page(perPage:50){media(id_in:$a,type:${KINDS[k].T}){${M}}}` : ''}${mal.length ? `m:Page(perPage:50){media(idMal_in:$m,type:${KINDS[k].T}){${M}}}` : ''}}`.replace(al.length ? '' : '$a:[Int],', '').replace(mal.length ? '' : /,?\$m:\[Int\]/, ''), { ...(al.length ? { a: al } : {}), ...(mal.length ? { m: mal } : {}) });
        if (k !== kind) return;
        for (const m of [...d.a?.media || [], ...d.m?.media || []]) { const x = part.find(x => x.al === m.id || x.mal && x.mal === m.idMal); if (!x) continue; if (m.isAdult) { L = L.filter(y => y !== x); got = true; continue; } if (!x.img || !x.al || !x.n) { Object.assign(x, { al: m.id, img: x.img || img(m.coverImage?.large), n: x.n || m.episodes || m.chapters || 0 }); got = true; } airs[x.id] = m.nextAiringEpisode ? { e: m.nextAiringEpisode.episode, at: m.nextAiringEpisode.airingAt * 1000 } : { e: 0 }; }
      } catch { break; }
    }
    if (got) save(); if (mine === ask && $('al-list') && !found) list();
  }

  /* ---------- keeping in step with the linked sites ---------- */
  const KAPI = 'https://kitsu.io/api/edge/', KTOK = 'rq-kitsu', ATOK = 'amlq-manga-al-tok', JA = 'application/vnd.api+json';
  const ktok = () => { try { return JSON.parse(localStorage.getItem(KTOK)); } catch { return null; } }, atok = () => { try { return String(JSON.parse(localStorage.getItem(ATOK)) || '').trim(); } catch { return ''; } };
  async function kauth(body) {
    const r = await fetch('https://kitsu.io/api/oauth/token', { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body), signal: AbortSignal.timeout(20000) }), j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) throw Error(r.status === 400 || r.status === 401 ? 'Kitsu did not accept that email or password.' : 'Kitsu did not answer. Try again.');
    return { a: j.access_token, r: j.refresh_token || '', x: Date.now() + (j.expires_in || 86400) * 1000 };
  }
  async function kget(path, o = {}) {
    let t = ktok(); if (!t) throw Error('off');
    if (t.x < Date.now() + 6e4) { try { t = { ...t, ...await kauth({ grant_type: 'refresh_token', refresh_token: t.r }) }; localStorage.setItem(KTOK, JSON.stringify(t)); } catch (e) { if (/accept/.test(e.message)) localStorage.removeItem(KTOK); throw e; } }
    const r = await fetch(KAPI + path, { ...o, credentials: 'omit', headers: { Accept: JA, ...(o.body ? { 'Content-Type': JA } : {}), Authorization: 'Bearer ' + t.a }, signal: AbortSignal.timeout(20000) });
    if (r.status === 401) { localStorage.removeItem(KTOK); throw Error('off'); } if (!r.ok) throw Error('Kitsu ' + r.status); return r.json();
  }
  async function kitsuIn(user, pass) {
    const t = await kauth({ grant_type: 'password', username: user, password: pass }), r = await fetch(KAPI + 'users?filter[self]=true&fields[users]=name', { credentials: 'omit', headers: { Accept: JA, Authorization: 'Bearer ' + t.a }, signal: AbortSignal.timeout(20000) }), j = await r.json(), u = j.data?.[0];
    if (!u) throw Error('Kitsu did not answer. Try again.'); localStorage.setItem(KTOK, JSON.stringify({ ...t, id: u.id, name: u.attributes?.name || 'you' }));
  }
  const KST = { w: 'current', p: 'planned', c: 'completed', h: 'on_hold', d: 'dropped' }, AST = { w: 'CURRENT', p: 'PLANNING', c: 'COMPLETED', h: 'PAUSED', d: 'DROPPED' };
  /* up: this came from reading or watching, so never put a site back to an earlier chapter */
  async function toKitsu(k, x, up) {
    const me = ktok().id;
    if (!x.ki) for (const [site, v] of [['anilist', x.al], ['myanimelist', x.mal]]) if (v && !x.ki) x.ki = +((await kget(`mappings?${new URLSearchParams({ 'filter[externalSite]': `${site}/${k}`, 'filter[externalId]': v, include: 'item' })}`)).data?.[0]?.relationships?.item?.data?.id || 0);
    if (!x.ki) { const j = await kget(`${k}?${new URLSearchParams({ 'filter[text]': x.t, 'page[limit]': '5', [`fields[${k}]`]: 'canonicalTitle,titles' })}`); x.ki = +((j.data || []).find(m => [m.attributes.canonicalTitle, ...Object.values(m.attributes.titles || {})].some(t => t && norm(t) === norm(x.t)))?.id || 0); }
    if (!x.ki) return 'none';
    const old = (await kget(`library-entries?${new URLSearchParams({ 'filter[userId]': me, [`filter[${k}Id]`]: x.ki, 'page[limit]': '1' })}`)).data?.[0]; if (up && old && old.attributes.progress >= x.p) { x.p = old.attributes.progress; return 'ok'; }
    const attributes = { status: KST[x.st], progress: x.p, ...(x.sc ? { ratingTwenty: x.sc * 2 } : {}) };
    await kget('library-entries' + (old ? '/' + old.id : ''), { method: old ? 'PATCH' : 'POST', body: JSON.stringify({ data: { type: 'libraryEntries', ...(old ? { id: old.id } : {}), attributes, ...(old ? {} : { relationships: { user: { data: { type: 'users', id: String(me) } }, media: { data: { type: k, id: String(x.ki) } } } }) } }) }); return 'ok';
  }
  const alAuth = async (query, variables) => { const r = await fetch('https://graphql.anilist.co', { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: 'Bearer ' + atok() }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(20000) }), j = await r.json().catch(() => ({})); if (!r.ok || j.errors) throw Error('AniList ' + r.status); return j.data; };
  async function toAniList(k, x, up) {
    if (!x.al) await match(k, [x]); if (!x.al) return 'none';
    if (up) { const m = await alAuth('query($i:Int){Media(id:$i){mediaListEntry{progress}}}', { i: x.al }), p = m.Media?.mediaListEntry?.progress || 0; if (p >= x.p) { x.p = p; return 'ok'; } }
    await alAuth('mutation($i:Int,$p:Int,$s:MediaListStatus){SaveMediaListEntry(mediaId:$i,progress:$p,status:$s){id}}', { i: x.al, p: x.p, s: AST[x.st] }); return 'ok';
  }
  /* finds the AniList and MyAnimeList numbers of titles that came without them. Only an exact title counts */
  async function match(k, list) {
    for (let i = 0; i < list.length; i += 15) {
      const part = list.slice(i, i + 15), v = {}; part.forEach((x, n) => v['q' + n] = x.t);
      const d = await gql(`query(${part.map((_, n) => `$q${n}:String`).join()}){${part.map((_, n) => `r${n}:Page(perPage:4){media(search:$q${n},type:${KINDS[k].T},isAdult:false){${media(k)} synonyms title{native}}}`).join(' ')}}`, v);
      part.forEach((x, n) => { const m = d['r' + n]?.media?.find(m => [m.title.english, m.title.romaji, m.title.native, ...(m.synonyms || [])].some(t => t && norm(t) === norm(x.t))); if (m) Object.assign(x, { al: x.al || m.id, mal: x.mal || m.idMal || 0, img: x.img || img(m.coverImage?.large), n: x.n || m.episodes || m.chapters || 0 }); });
    }
  }
  const sites = () => [ktok() && ['Kitsu', 'uk', toKitsu], atok() && ['AniList', 'ua', toAniList]].filter(Boolean);
  let line = Promise.resolve();
  /* one at a time. What could not be sent is marked and sent again later */
  function send(k, ids, up) {
    if (!sites().length) return Promise.resolve('');
    const mark = readL(k); for (const x of mark) if (ids.includes(x.id)) for (const [, f] of sites()) x[f] = up ? 1 : 2; saveL(k, mark); if (k === kind) L = readL(k);
    return line = line.then(() => flush(k)).catch(() => '');
  }
  async function flush(k) {
    const done = new Set(), bad = new Set();
    for (const x of readL(k)) for (const [name, f, go] of sites()) {
      if (!x[f] || bad.has(name) || !navigator.onLine) continue; const was = JSON.stringify([x.p, x.st]); let r = ''; try { r = await go(k, x, x[f] === 1); } catch { bad.add(name); continue; }
      /* the list may have changed while the site was answering */
      const now = readL(k), y = now.find(z => z.id === x.id); if (!y) continue; for (const i of ['al', 'mal', 'ki', 'img', 'n']) y[i] = y[i] || x[i]; if (JSON.stringify([y.p, y.st]) === was) { if (k === 'manga' && x.p > y.p) window.mangaPulled?.([{ ...y, p: x.p, at: 0 }]); y.p = x.p; delete y[f]; } if (r === 'none') y.no = [...new Set([...(y.no || []), name])]; else done.add(name); saveL(k, now); if (k === kind) L = now;
    }
    for (const el of document.querySelectorAll('[data-trk]')) el.dispatchEvent(new Event('trk'));
    return bad.size ? `${[...bad].join(' and ')} did not answer. It is sent again next time.` : done.size ? `Sent to ${[...done].join(' and ')}.` : '';
  }
  /* what was read somewhere else, in Mihon for example, comes in from the linked sites. Progress only ever goes up, and what you changed here goes out first */
  const PULL = 'rq-list-pull', pulls = {}, when = () => { try { return JSON.parse(localStorage.getItem(PULL)) || {}; } catch { return {}; } };
  window.mediaPull = (k, now) => {
    if (!KINDS[k] || !sites().length || !navigator.onLine || !now && Date.now() - (when()[k] || 0) < 6e5) return Promise.resolve(null);
    return pulls[k] ||= (line = line.then(() => flush(k)).catch(() => '')).then(() => pull(k)).catch(() => null).finally(() => { pulls[k] = null; });
  };
  async function pull(k) {
    const got = [], bad = [], t = ktok();
    if (t) try { got.push(['Kitsu', await kitsu('', () => { }, k, t.id)]); } catch { bad.push('Kitsu'); }
    if (atok()) try { got.push(['AniList', await anilist((await alAuth('query{Viewer{name}}')).Viewer.name, k, alAuth)]); } catch { bad.push('AniList'); }
    try { localStorage.setItem(PULL, JSON.stringify({ ...when(), [k]: Date.now() - (got.length ? 0 : 54e4) })); } catch { }
    const l = readL(k), off = new Set(gone()), by = new Map(), news = new Map(); for (const x of l) for (const i of marks(x)) by.set(i, x);
    for (const [site, list] of got) for (const x of list) {
      const i = marks(x).find(i => by.has(i)), old = i && by.get(i);
      if (!old) { if (x.st !== 'w' || l.length >= MAX || marks(x).some(i => off.has(k + i))) continue; merge([x], l, k); const y = l.at(-1); for (const i of marks(y)) by.set(i, y); news.set(y, { site, fresh: true }); continue; }
      for (const i of ['al', 'mal', 'ki', 'img', 'n']) old[i] = old[i] || x[i] || (i === 'img' ? '' : 0); if (old.uk === 2 || old.ua === 2) continue;
      if (x.p > old.p) { old.p = x.p; old.st = x.st; old.at = x.at || Date.now(); news.set(old, { fresh: news.get(old)?.fresh, site }); } else if (x.p === old.p && x.st === 'c' && old.st === 'w') { old.st = 'c'; news.set(old, news.get(old) || { site }); }
    }
    if (!saveL(k, l)) return null; const all = [...news]; if (k === kind) { L = l; if (all.length) undo = null; }
    if (k === 'manga' && all.length) window.mangaPulled?.(all.map(([x, o]) => ({ ...x, ...o, list: KINDS.manga.tabs[x.st] })));
    if (all.length && sites().length > 1) void send(k, all.slice(0, 20).map(([x]) => x.id), true);
    for (const el of document.querySelectorAll('[data-trk]')) el.dispatchEvent(new Event('trk'));
    const from = [...new Set(all.map(([, o]) => o.site))].join(' and '), U = KINDS[k].unit;
    return { n: all.length, bad, text: all.length === 1 ? `${U} ${all[0][0].p} of ${all[0][0].t} came in from ${from}.` : all.length ? `${all.length} titles came in from ${from}.` : bad.length ? `${bad.join(' and ')} did not answer. Try again later.` : 'Everything is up to date.' };
  }
  function pullHere(now, quiet) { const k = kind; void window.mediaPull(k, now || quiet).then(r => { if (!$('al-list') || k !== kind) return; if (r?.n && !found) list(); if (r && (now || r.n) && !busy) say(r.text); if (now) bring(); }); }
  /* called by the manga reader and the anime page. Something finished: keep it, and tell the linked sites */
  window.mediaTrack = async (k, m, num) => {
    num = Math.floor(+num) || 0; if (!KINDS[k] || !m?.title || num < 1) return null; const l = readL(k); let x = entry(k, m, l);
    if (!x) { merge([{ al: +m.alId || 0, t: m.title, img: img(m.cover), n: +m.total || 0, p: 0, st: 'w' }], l, k); x = entry(k, m, l); if (!x) return null; }
    if (num <= x.p) return x; x.p = num; x.at = Date.now(); x.st = x.n && x.p >= x.n ? 'c' : 'w'; if (m.alId && !x.al) x.al = +m.alId; if (!saveL(k, l)) return null; if (k === kind) L = l; if ($('al-list') && k === kind && !found) list();
    if (!x.img || !x.al) { try { await match(k, [x]); const now = readL(k), y = now.find(z => z.id === x.id); if (y) { for (const i of ['al', 'mal', 'img', 'n']) y[i] = y[i] || x[i]; saveL(k, now); if (k === kind) L = now; } } catch { } }
    void send(k, [x.id], true); return x;
  };
  const entry = (k, m, l = readL(k)) => l.find(x => m.alId && x.al === +m.alId) || l.find(x => norm(x.t) === norm(m.title));
  /* the small tracking row on a manga's own page */
  window.mediaRow = (el, k, m) => {
    const T = KINDS[k]; el.dataset.trk = '1';
    const show = (msg = '') => {
      if (!el.isConnected) return; const x = entry(k, m), on = sites().map(s => s[0]);
      el.innerHTML = x ? `<select aria-label="Where it is on my list">${Object.entries(T.tabs).map(([v, t]) => `<option value="${v}"${v === x.st ? ' selected' : ''}>${t}</option>`).join('')}</select><span>${T.unit} ${x.p}${x.n ? ' of ' + x.n : ''}</span><button type="button" class="chip" data-t="up" aria-label="${T.did} one more ${T.unit.toLowerCase()}">+1</button><small class="mut" role="status">${esc(msg || (on.length ? (x.uk || x.ua ? 'Waiting to send to ' : 'Kept in step with ') + on.join(' and ') : 'On My List'))}</small>`
        : `<button type="button" class="chip" data-t="add">Track this</button><small class="mut">Counts ${T.units} on My List${on.length ? ' and ' + on.join(' and ') : ''}</small>`;
    };
    const edit = (f, up) => { const l = readL(k), x = entry(k, m, l); if (!x) return; f(x); x.at = Date.now(); if (!saveL(k, l)) return; if (k === kind) L = l; if (k === 'manga') window.mangaPulled?.([{ ...x, at: 0 }]); show(); void send(k, [x.id], up).then(show); };
    el.onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; if (b.dataset.t === 'add') { const l = readL(k), n = +m.read || 0; merge([{ al: +m.alId || 0, t: m.title, img: img(m.cover), n: +m.total || 0, p: n, st: n ? 'w' : 'p' }], l, k); saveL(k, l); if (k === kind) L = l; edit(() => { }, true); el.querySelector('select')?.focus({ preventScroll: true }); } else { edit(x => { x.p = Math.min(x.n || 99999, x.p + 1); x.st = x.n && x.p >= x.n ? 'c' : 'w'; }, true); el.querySelector('[data-t=up]')?.focus({ preventScroll: true }); } };
    el.onchange = e => edit(x => { x.st = e.target.value; if (x.st === 'c' && x.n) x.p = x.n; }); el.addEventListener('trk', () => show()); show();
  };
  /* a file MyAnimeList can take in, because it has no free way for a website to write to a list */
  async function malOut() {
    if (busy || !L.length) return say('Your list is empty.'); busy = '1'; const k = kind; say('Making the file…'); undo = null; const need = L.filter(x => !x.mal).slice(0, 300); try { if (need.length) { await match(k, need); if (k === kind) save(); } } catch { }
    busy = ''; if (k !== kind) return; const l = L.filter(x => x.mal), S = k === 'manga' ? { w: 'Reading', p: 'Plan to Read', c: 'Completed', h: 'On-Hold', d: 'Dropped' } : { w: 'Watching', p: 'Plan to Watch', c: 'Completed', h: 'On-Hold', d: 'Dropped' }, cd = t => `<![CDATA[${String(t).replace(/]]>/g, '')}]]>`; if (!l.length) return say('None of these titles were found on MyAnimeList.');
    const xml = `<?xml version="1.0" encoding="UTF-8" ?>\n<myanimelist>\n<myinfo><user_export_type>${k === 'manga' ? 2 : 1}</user_export_type></myinfo>\n${l.map(x => k === 'manga' ? `<manga><manga_mangadb_id>${x.mal}</manga_mangadb_id><manga_title>${cd(x.t)}</manga_title><manga_volumes>0</manga_volumes><manga_chapters>${x.n || 0}</manga_chapters><my_read_volumes>0</my_read_volumes><my_read_chapters>${x.p}</my_read_chapters><my_score>${x.sc || 0}</my_score><my_status>${S[x.st]}</my_status><update_on_import>1</update_on_import></manga>` : `<anime><series_animedb_id>${x.mal}</series_animedb_id><series_title>${cd(x.t)}</series_title><series_episodes>${x.n || 0}</series_episodes><my_watched_episodes>${x.p}</my_watched_episodes><my_score>${x.sc || 0}</my_score><my_status>${S[x.st]}</my_status><update_on_import>1</update_on_import></anime>`).join('\n')}\n</myanimelist>`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([xml], { type: 'text/xml' })); a.download = `lockinlah-${k}-for-myanimelist.xml`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    say(`${l.length} titles saved to a file${L.length > l.length ? `, ${L.length - l.length} not found on MyAnimeList` : ''}. Now open MyAnimeList’s import page and pick it.`);
  }

  const back = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function draw() {
    const root = $('app'); if (!root) return;
    root.innerHTML = `<div class="gm-page al-page" id="anime-list"><header class="dashboard-head gm-head"><button type="button" class="backbtn" data-a="games" title="Back" aria-label="Back">${back}</button><h2>My List</h2></header>
      <div class="project-strip" role="tablist" aria-label="Anime or manga" id="al-kind"></div>
      <form class="al-find" id="al-find"><input type="search" id="al-q" placeholder="Search ${K.a} to add" aria-label="Search ${K.a} to add" value="${esc(q)}" maxlength="80"><button class="btn">Search</button><button type="button" class="btn alt" data-al="bring" aria-expanded="${open}">Link my accounts</button></form>
      <section class="zone al-bring" id="al-bring"${open ? '' : ' hidden'}></section><p class="al-note" id="al-note" role="status"></p>
      <div class="project-strip" role="tablist" aria-label="My list" id="al-tabs"></div><div id="al-list"></div></div>`;
    const p = $('anime-list'); p.addEventListener('click', tap); p.addEventListener('submit', submit); p.addEventListener('change', change); strip(); bring(); list(); void fill(); if (sites().length) { void line.then(() => flush(kind)).then(t => t && $('al-list') && say(t)); pullHere(); }
  }
  function strip() { const s = $('al-kind'); if (s) s.innerHTML = Object.keys(KINDS).map(k => `<button type="button" class="chip${k === kind ? ' on' : ''}" role="tab" aria-selected="${k === kind}" data-al="kind" data-v="${k}">${k === 'anime' ? 'Anime' : 'Manga'}</button>`).join(''); const i = $('al-q'); if (i) { i.placeholder = `Search ${K.a} to add`; i.setAttribute('aria-label', i.placeholder); } }
  let kerr = '';
  function bring() {
    const k = ktok(), a = atok(), dis = busy ? ' disabled' : '', what = kind;
    $('al-bring').innerHTML = `<section><h3>Bring your ${what} list here</h3>
        <p class="mut">Kitsu or AniList: type your user name. The list must be public.</p><form class="al-name" id="al-name"><select id="al-site" aria-label="Site"><option value="kitsu">Kitsu</option><option value="anilist">AniList</option></select><input type="text" id="al-user" placeholder="User name" aria-label="User name" maxlength="60" autocomplete="off" required><button class="btn"${dis}>Get it</button></form>
        <p class="mut">MyAnimeList: open <a href="https://myanimelist.net/panel.php?go=export" target="_blank" rel="noopener noreferrer">the export page</a>, download your ${what} list, then pick that file.</p><button type="button" class="btn alt" data-al="file"${dis}>Pick the file</button><input type="file" id="al-file" accept=".xml,.gz" hidden></section>
      <section><h3>Keep in step</h3><p class="mut">${what === 'manga' ? 'Link the same account in Mihon, under Settings, Tracking. Chapters you read there show up here, and chapters you read here are sent to the account.' : 'Episodes you finish here are sent to the account, and what you watch elsewhere comes in.'}</p>${k || a ? `<button type="button" class="btn alt" data-al="pull"${dis}>Get the latest now</button>` : ''}
        <div class="al-site"><b>Kitsu</b>${k ? `<span class="mut">On, as ${esc(k.name)}</span><button type="button" class="chip" data-al="koff">Disconnect</button>` : `<form class="al-name" id="al-kin"><input type="email" id="al-kmail" placeholder="Kitsu email" aria-label="Kitsu email" autocomplete="username" required><input type="password" id="al-kpass" placeholder="Kitsu password" aria-label="Kitsu password" autocomplete="current-password" required><button class="btn"${dis}>Connect</button></form><small class="mut">It goes straight to Kitsu and is not kept.</small>`}<small role="alert">${esc(kerr)}</small></div>
        <div class="al-site"><b>AniList</b>${a ? '<span class="mut">On</span><button type="button" class="chip" data-al="aoff">Disconnect</button>' : `<form class="al-name" id="al-ain"><input type="password" id="al-atok" placeholder="AniList token" aria-label="AniList token" autocomplete="off" required><button class="btn">Connect</button></form><small class="mut">Make a token in <a href="https://anilist.co/settings/developer" target="_blank" rel="noopener noreferrer">AniList’s developer settings</a>.</small>`}</div>
        <div class="al-site"><b>MyAnimeList</b><button type="button" class="btn alt" data-al="malout"${dis}>Save an update file</button><small class="mut">Then pick it on <a href="https://myanimelist.net/import.php" target="_blank" rel="noopener noreferrer">the import page</a>. MyAnimeList does not let websites update it by themselves.</small></div></section>`;
  }
  const say = t => { note = t; const n = $('al-note'); if (n) n.innerHTML = esc(t) + (undo ? ' <button type="button" class="chip" data-al="undo">Undo</button>' : ''); };
  const due = x => { const a = airs[x.id]; if (!a?.e || a.at < Date.now()) return ''; const d = new Date(a.at), days = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5); return `Episode ${a.e} ${days === 0 ? 'today' : days === 1 ? 'tomorrow' : days < 7 ? d.toLocaleDateString('en-SG', { weekday: 'long' }) : d.toLocaleDateString('en-SG', { day: 'numeric', month: 'short' })}, ${d.toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit' })}`; };
  function list() {
    const box = $('al-list'), tabs = $('al-tabs'); if (!box) return; const pic = x => x.img ? `<img src="${esc(x.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="al-none" aria-hidden="true">${esc(x.t.slice(0, 1))}</span>`;
    tabs.hidden = !!found; tabs.innerHTML = Object.entries(TABS).map(([k, t]) => { const n = L.filter(x => x.st === k).length; return `<button type="button" class="chip${k === tab ? ' on' : ''}" role="tab" aria-selected="${k === tab}" data-al="tab" data-v="${k}">${t}${n ? ` <span class="project-count">${n}</span>` : ''}</button>`; }).join('');
    if (found) { box.innerHTML = `<div class="al-fh"><h3>${found.length ? 'Results' : 'Nothing found'}</h3><button type="button" class="chip" data-al="close">Back to my list</button></div><ul class="al-grid">${found.map((x, i) => { const have = L.find(y => y.al === x.al); return `<li>${pic(x)}<div><b>${esc(x.t)}</b><small class="mut">${x.n ? x.n + ' ' + K.units : K.unit + 's not known yet'}</small>${have ? `<small>${TABS[have.st]}</small>` : `<div class="al-row"><button type="button" class="btn" data-al="add" data-v="${i}" data-st="w">${TABS.w}</button><button type="button" class="btn alt" data-al="add" data-v="${i}" data-st="p">Plan</button></div>`}</div></li>`; }).join('')}</ul>`; return; }
    const l = L.filter(x => x.st === tab).sort((a, b) => (tab === 'w' ? (airs[a.id]?.at || 9e15) - (airs[b.id]?.at || 9e15) : 0) || (b.at || 0) - (a.at || 0));
    box.innerHTML = l.length ? `<ul class="al-grid">${l.slice(0, list.n || 60).map(x => { const d = due(x), done = x.n && x.p >= x.n; return `<li>${pic(x)}<div><b>${esc(x.t)}</b><small class="mut">${tab === 'p' && !x.p ? (x.n ? x.n + ' ' + K.units : 'Not started') : `${K.unit} ${x.p}${x.n ? ' of ' + x.n : ''}`}${x.sc ? ` · ${x.sc}/10` : ''}</small>${x.n && x.p && !done ? `<i class="al-bar"><i style="width:${Math.min(100, x.p / x.n * 100)}%"></i></i>` : ''}${d ? `<small>${d}</small>` : ''}
        <div class="al-row">${kind === 'manga' && window.mangaOpenTracked ? `<button type="button" class="btn alt" data-al="read" data-v="${x.id}">Read</button>` : ''}${tab === 'w' || tab === 'h' ? `<button type="button" class="btn" data-al="up" data-v="${x.id}" aria-label="${K.did} one more ${K.unit.toLowerCase()} of ${esc(x.t)}">+1 ${K.unit.toLowerCase()}</button>` : tab === 'p' || tab === 'd' ? `<button type="button" class="btn" data-al="go" data-v="${x.id}">${K.go}</button>` : ''}<select data-id="${x.id}" aria-label="Move ${esc(x.t)}">${Object.entries(TABS).map(([k, t]) => `<option value="${k}"${k === x.st ? ' selected' : ''}>${t}</option>`).join('')}<option value="x">Take off the list</option></select></div></div></li>`; }).join('')}</ul>${l.length > (list.n || 60) ? '<button type="button" class="btn alt" data-al="more">Show more</button>' : ''}`
      : `<div class="al-empty"><h3>${L.length ? 'Nothing here' : 'Your list is empty'}</h3><p class="mut">${L.length ? `Move ${K.a} here with the menu under its name.` : `Search for ${K.a} above, or press Link my accounts to bring your list from Kitsu, AniList or MyAnimeList.${kind === 'manga' ? ' Chapters you finish in Manga are added by themselves.' : ''}`}</p></div>`;
  }
  async function search() {
    const mine = ++ask; q = $('al-q').value.trim(); undo = null; if (!q) { found = null; say(''); list(); return; } say('Searching…');
    try { const d = await gql(`query($q:String){Page(perPage:12){media(search:$q,type:${K.T},isAdult:false,sort:SEARCH_MATCH){${media(kind)}}}}`, { q }); if (mine !== ask) return; found = d.Page.media.filter(m => !m.isAdult).map(fromAL); say(''); } catch (e) { if (mine !== ask) return; say(/busy/.test(e.message) ? e.message : 'The search did not work. Check your internet and try again.'); return; }
    if ($('al-list')) list();
  }
  async function get(how, from) {
    if (busy) return; busy = '1'; undo = null; const was = JSON.stringify(L); say('Getting your list…'); bring(); const k0 = kind;
    try { const l = await how(); if (kind !== k0 && !/file/.test(from)) setKind(k0), strip(); if (kind !== k0) { undo = null; } const old = kind === k0 ? was : JSON.stringify(L), [a, u] = merge(l); save(); from = from.replace(' file', ''); busy = ''; if (!l.length) say(`That ${from} list is empty or private.`); else { undo = a || u ? old : null; shelf = kind === 'manga' && window.mangaTake?.(l.map(x => ({ ...x, list: TABS[x.st] }))); open = false; $('al-bring') && ($('al-bring').hidden = true, document.querySelector('[data-al=bring]').setAttribute('aria-expanded', 'false')); found = null; tab = L.some(x => x.st === 'w') ? 'w' : L[0]?.st || 'w'; say(`${a} added${u ? `, ${u} updated` : ''} from ${from}.`); } }
    catch (e) { busy = ''; from = from.replace(' file', ''); say(/abort|timeout|fetch/i.test(e.name + e.message) ? `${from} did not answer. Check your internet and try again.` : e.message); }
    if ($('al-list')) { const v = $('al-user')?.value || '', s = $('al-site')?.value; bring(); $('al-user').value = v; if (s) $('al-site').value = s; list(); } ask++; void fill();
  }
  function submit(e) { e.preventDefault(); const t = e.target.id; if (t === 'al-find') void search();
    else if (t === 'al-kin') { const m = $('al-kmail').value.trim(), p = $('al-kpass'), v = p.value; p.value = ''; if (busy || !m || !v) return; kerr = 'Connecting…'; busy = '1'; bring(); kitsuIn(m, v).then(() => { kerr = ''; undo = null; say(`Kitsu is connected. From now on, ${kind === 'manga' ? 'chapters you read' : 'episodes you watch'} are sent there.`); pullHere(false, true); }, x => { kerr = /abort|timeout|fetch/i.test(x.name + x.message) ? 'Kitsu did not answer. Check your internet.' : x.message; }).finally(() => { busy = ''; if ($('al-bring')) { bring(); $('al-kmail') && ($('al-kmail').value = m); } }); }
    else if (t === 'al-ain') { const v = $('al-atok').value.trim(); if (v.length < 20 || /\s/.test(v)) return say('That does not look like an AniList token.'); typeof ls !== 'undefined' && ls?.set ? ls.set(ATOK, v) : localStorage.setItem(ATOK, JSON.stringify(v)); say('Checking with AniList…'); alAuth('query{Viewer{name}}').then(d => { undo = null; say(`AniList is connected as ${d.Viewer.name}.`); pullHere(false, true); }, () => { localStorage.removeItem(ATOK); say('AniList did not accept that token.'); }).finally(() => $('al-bring') && bring()); }
    else { const n = $('al-user').value.trim().replace(/^@/, ''), s = $('al-site').value; if (n) void get(() => s === 'kitsu' ? kitsu(n, say) : anilist(n), s === 'kitsu' ? 'Kitsu' : 'AniList'); } }
  function change(e) {
    if (e.target.id === 'al-file') { const f = e.target.files[0]; e.target.value = ''; if (f) void get(() => malFile(f), 'MyAnimeList file'); return; } const x = L.find(y => y.id === e.target.dataset.id); if (!x) return; undo = JSON.stringify(L);
    if (e.target.value === 'x') { L = L.filter(y => y !== x); setGone([...gone(), ...marks(x).map(i => kind + i)]); say(`${x.t} is off your list.`); } else { x.st = e.target.value; x.at = Date.now(); if (x.st === 'c' && x.n) x.p = x.n; say(`${x.t} moved to ${TABS[x.st]}.`); } save(); list(); if (e.target.value !== 'x') void send(kind, [x.id]).then(sent);
  }
  function tap(e) {
    const b = e.target.closest('[data-al]'); if (!b) return; const k = b.dataset.al, v = b.dataset.v, x = L.find(y => y.id === v);
    if (k === 'kind') { if (busy || v === kind) return; setKind(v); found = null; undo = null; q = $('al-q').value = ''; tab = 'w'; ask++; say(''); strip(); bring(); list(); $('al-kind').querySelector('[aria-selected=true]').focus({ preventScroll: true }); void fill(); pullHere(); }
    else if (k === 'koff') { localStorage.removeItem(KTOK); bring(); say('Kitsu is disconnected on this device.'); } else if (k === 'aoff') { typeof ls !== 'undefined' && ls?.del ? ls.del(ATOK) : localStorage.removeItem(ATOK); bring(); say('AniList is disconnected.'); } else if (k === 'malout') void malOut(); else if (k === 'pull') { undo = null; say('Checking…'); pullHere(true); } else if (k === 'read' && x) window.mangaOpenTracked({ alId: x.al, title: x.t, cover: x.img, alProg: x.p });
    else if (k === 'tab') { tab = v; list.n = 0; list(); $('al-tabs').querySelector('[aria-selected=true]').focus({ preventScroll: true }); } else if (k === 'bring') { open = !open; $('al-bring').hidden = !open; b.setAttribute('aria-expanded', open); if (open) $('al-user').focus({ preventScroll: true }); }
    else if (k === 'file') $('al-file').click(); else if (k === 'close') { found = null; q = $('al-q').value = ''; list(); } else if (k === 'more') { list.n = (list.n || 60) + 60; list(); }
    else if (k === 'undo') { if (undo) { if (shelf && /^\d+ added/.test(note)) shelf(); shelf = null; const was = new Map(L.map(x => [x.id, x.p + x.st])); L = JSON.parse(undo); undo = null; save(); say('Put back.'); list(); const ch = L.filter(x => was.has(x.id) && was.get(x.id) !== x.p + x.st); if (ch.length === 1) void send(kind, [ch[0].id]); } }
    else if (k === 'add') { const f = found[+v]; undo = JSON.stringify(L); merge([{ ...f, st: b.dataset.st, p: 0 }]); save(); say(`${f.t} added to ${TABS[b.dataset.st]}.`); list(); ask++; void fill(); void send(kind, [L.find(y => y.al === f.al)?.id]).then(sent); }
    else if (k === 'up' && x) { undo = JSON.stringify(L); x.p = Math.min(x.n || 9999, x.p + 1); x.at = Date.now(); x.st = 'w'; if (x.n && x.p >= x.n) { x.st = 'c'; say(`You finished ${x.t}.`); } else say(`${K.unit} ${x.p} of ${x.t}.`); save(); if (kind === 'manga') window.mangaPulled?.([{ ...x, at: 0 }]); list(); void send(kind, [v]).then(sent); $('al-list').querySelector(`[data-al=up][data-v="${v}"]`)?.focus({ preventScroll: true }); }
    else if (k === 'go' && x) { undo = JSON.stringify(L); x.st = 'w'; x.at = Date.now(); save(); say(`${x.t} moved to ${TABS.w}.`); list(); void fill(); void send(kind, [v]).then(sent); }
  }
  const sent = t => { if (t && $('al-note') && !busy) say(note.replace(/ (?:Sent to|\S+(?: and \S+)? did not answer).*$/, '') + ' ' + t); };
  window.animeListMount = () => { setKind(window.MEDIA_KIND || kind); window.MEDIA_KIND = ''; tab = 'w'; open = !!window.MEDIA_LINK; window.MEDIA_LINK = false;  found = null; q = ''; undo = null; if (typeof setAppView === 'function') setAppView('anime-list'); draw(); };
  /* changed on your other device or in another tab: read it again, so this page never saves an old copy over it */
  addEventListener('lil-sync', e => { if (e.detail.includes(K.key)) { L = readL(kind); undo = null; } });
  addEventListener('lil-sync-draw', e => { if (e.detail.view === 'anime-list' && e.detail.keys.includes(K.key) && !busy) list(); });
})();
