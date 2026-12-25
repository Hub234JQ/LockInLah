/* LockInLah - My Anime List. Keep track of what you watch, and bring your list over from Kitsu, AniList or a MyAnimeList file.
   Loaded only when the page opens. Searches go to AniList (free). A name you type is only used to fetch that public list. */
(function () {
  const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'amlq-anime-list', MAX = 1500, TABS = { w: 'Watching', p: 'Plan to watch', c: 'Finished', h: 'On hold', d: 'Dropped' };
  const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(o?.l) ? o.l.filter(x => x && x.t && TABS[x.st]) : []; } catch { return []; } };
  let L = read(), tab = 'w', q = '', found = null, note = '', busy = '', open = false, ask = 0, undo = null, airs = {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ l: L })); return true; } catch { note = 'This browser is out of space, so the list was not saved.'; return false; } };
  const norm = t => String(t).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''), img = u => /^https:\/\/(?:s\d+\.anilist\.co|media\.kitsu\.(?:io|app)|cdn\.myanimelist\.net)\//.test(u || '') ? u : '';
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const gql = async (query, variables) => { const r = await fetch('https://graphql.anilist.co', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, credentials: 'omit', body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(20000) }), j = await r.json().catch(() => ({})); if (!r.ok || j.errors) throw Error(r.status === 404 ? 'none' : r.status === 429 ? 'AniList is busy. Try again in a minute.' : j.errors?.[0]?.message || 'AniList did not answer.'); return j.data; };
  const MEDIA = 'id idMal isAdult episodes status title{romaji english} coverImage{large} nextAiringEpisode{episode airingAt}';
  const fromAL = m => ({ al: m.id, mal: m.idMal || 0, t: m.title.english || m.title.romaji, img: img(m.coverImage?.large), n: m.episodes || 0 });

  /* puts new entries in. The same anime is updated, and never loses progress */
  function merge(list) {
    let add = 0, up = 0; const by = new Map(); for (const x of L) { if (x.al) by.set('a' + x.al, x); if (x.mal) by.set('m' + x.mal, x); if (x.ki) by.set('k' + x.ki, x); by.set('t' + norm(x.t), x); }
    for (const x of list) {
      if (!x.t) continue; const old = x.al && by.get('a' + x.al) || x.mal && by.get('m' + x.mal) || x.ki && by.get('k' + x.ki) || by.get('t' + norm(x.t));
      if (old) { const p = Math.max(old.p || 0, x.p || 0), st = x.p >= (old.p || 0) ? x.st : old.st; if (p !== old.p || st !== old.st || (x.sc && x.sc !== old.sc)) up++; Object.assign(old, { p, st, sc: x.sc || old.sc || 0, al: old.al || x.al || 0, mal: old.mal || x.mal || 0, ki: old.ki || x.ki || 0, img: old.img || x.img || '', n: old.n || x.n || 0 }); continue; }
      if (L.length >= MAX) break; const y = { id: id(), al: 0, mal: 0, ki: 0, img: '', n: 0, p: 0, sc: 0, st: 'p', at: Date.now(), ...x, t: String(x.t).slice(0, 160) }; L.push(y); add++; if (y.al) by.set('a' + y.al, y); if (y.mal) by.set('m' + y.mal, y); if (y.ki) by.set('k' + y.ki, y); by.set('t' + norm(y.t), y);
    }
    save(); return [add, up];
  }
  async function anilist(name) {
    const d = await gql(`query($n:String){MediaListCollection(userName:$n,type:ANIME){lists{isCustomList entries{status progress score(format:POINT_10) media{${MEDIA}}}}}}`, { n: name }).catch(e => { throw e.message === 'none' ? Error('AniList has no user with that name, or the list is private.') : e; });
    const st = { CURRENT: 'w', REPEATING: 'w', PLANNING: 'p', COMPLETED: 'c', PAUSED: 'h', DROPPED: 'd' };
    return (d.MediaListCollection?.lists || []).filter(l => !l.isCustomList).flatMap(l => l.entries).filter(e => e.media && !e.media.isAdult).map(e => ({ ...fromAL(e.media), p: e.progress || 0, sc: Math.round(e.score || 0), st: st[e.status] || 'p' }));
  }
  async function kitsu(name, say) {
    const api = 'https://kitsu.io/api/edge/', get = async u => { const r = await fetch(u, { headers: { Accept: 'application/vnd.api+json' }, credentials: 'omit', signal: AbortSignal.timeout(20000) }); if (!r.ok) throw Error('Kitsu did not answer. Try again.'); return r.json(); }; let user = null;
    for (const f of ['slug', 'name']) { const j = await get(`${api}users?${new URLSearchParams({ [`filter[${f}]`]: f === 'slug' ? name.toLowerCase() : name, 'fields[users]': 'name', 'page[limit]': '1' })}`); if (j.data?.[0]) { user = j.data[0].id; break; } }
    if (!user) throw Error('Kitsu has no user with that name.'); const st = { current: 'w', planned: 'p', completed: 'c', on_hold: 'h', dropped: 'd' }, out = []; let at = 0;
    for (; ;) {
      const j = await get(`${api}library-entries?${new URLSearchParams({ 'filter[userId]': user, 'filter[kind]': 'anime', 'page[limit]': '500', 'page[offset]': at, include: 'anime', 'fields[libraryEntries]': 'status,progress,ratingTwenty,anime', 'fields[anime]': 'canonicalTitle,titles,episodeCount,posterImage,nsfw,ageRating' })}`), m = new Map((j.included || []).filter(x => x.type === 'anime').map(x => [x.id, x.attributes]));
      for (const e of j.data || []) { const a = m.get(e.relationships?.anime?.data?.id); if (a && !a.nsfw && a.ageRating !== 'R18') out.push({ ki: +e.relationships.anime.data.id, t: a.titles?.en || a.canonicalTitle, img: img(a.posterImage?.small || a.posterImage?.tiny), n: a.episodeCount || 0, p: e.attributes.progress || 0, sc: Math.round((e.attributes.ratingTwenty || 0) / 2), st: st[e.attributes.status] || 'p' }); }
      at += 500; say(`Got ${out.length} so far…`); if (!(j.data?.length === 500) || at >= MAX) break;
    }
    return out;
  }
  async function malFile(f) {
    if (f.size > 30e6) throw Error('That file is too big.'); let blob = f; const b = new Uint8Array(await f.slice(0, 2).arrayBuffer());
    if (b[0] === 31 && b[1] === 139) blob = await new Response(f.stream().pipeThrough(new DecompressionStream('gzip'))).blob();
    const x = new DOMParser().parseFromString(await blob.text(), 'text/xml'), a = [...x.getElementsByTagName('anime')], g = (n, k) => n.getElementsByTagName(k)[0]?.textContent.trim() || ''; if (!a.length) throw Error('That is not an anime list from MyAnimeList.');
    const st = { 'watching': 'w', '1': 'w', 'completed': 'c', '2': 'c', 'on-hold': 'h', '3': 'h', 'dropped': 'd', '4': 'd', 'plan to watch': 'p', '6': 'p' };
    return a.map(n => ({ mal: +g(n, 'series_animedb_id') || 0, t: g(n, 'series_title'), n: +g(n, 'series_episodes') || 0, p: +g(n, 'my_watched_episodes') || 0, sc: +g(n, 'my_score') || 0, st: st[g(n, 'my_status').toLowerCase()] || 'p' }));
  }
  /* MyAnimeList files have no pictures, so AniList fills those in and says when the next episode is out */
  async function fill() {
    const mine = ask, need = L.filter(x => (x.al || x.mal) && (!x.img || x.st === 'w' && !airs[x.id])).slice(0, 150); if (!need.length || !navigator.onLine) return; let got = false;
    for (let i = 0; i < need.length; i += 50) {
      const part = need.slice(i, i + 50), al = part.filter(x => x.al).map(x => x.al), mal = part.filter(x => !x.al).map(x => x.mal);
      try {
        const d = await gql(`query($a:[Int],$m:[Int]){${al.length ? `a:Page(perPage:50){media(id_in:$a,type:ANIME){${MEDIA}}}` : ''}${mal.length ? `m:Page(perPage:50){media(idMal_in:$m,type:ANIME){${MEDIA}}}` : ''}}`.replace(al.length ? '' : '$a:[Int],', '').replace(mal.length ? '' : /,?\$m:\[Int\]/, ''), { ...(al.length ? { a: al } : {}), ...(mal.length ? { m: mal } : {}) });
        for (const m of [...d.a?.media || [], ...d.m?.media || []]) { const x = part.find(x => x.al === m.id || x.mal && x.mal === m.idMal); if (!x) continue; if (m.isAdult) { L = L.filter(y => y !== x); got = true; continue; } if (!x.img || !x.al || !x.n) { Object.assign(x, { al: m.id, img: x.img || img(m.coverImage?.large), n: x.n || m.episodes || 0 }); got = true; } airs[x.id] = m.nextAiringEpisode ? { e: m.nextAiringEpisode.episode, at: m.nextAiringEpisode.airingAt * 1000 } : { e: 0 }; }
      } catch { break; }
    }
    if (got) save(); if (mine === ask && $('al-list') && !found) list();
  }

  const back = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function draw() {
    const root = $('app'); if (!root) return;
    root.innerHTML = `<div class="gm-page al-page" id="anime-list"><header class="dashboard-head gm-head"><button type="button" class="backbtn" data-a="games" title="Back" aria-label="Back">${back}</button><h2>My Anime List</h2></header>
      <form class="al-find" id="al-find"><input type="search" id="al-q" placeholder="Search an anime to add" aria-label="Search an anime to add" value="${esc(q)}" maxlength="80"><button class="btn">Search</button><button type="button" class="btn alt" data-al="bring" aria-expanded="${open}">Bring my list</button></form>
      <section class="zone al-bring" id="al-bring"${open ? '' : ' hidden'}></section><p class="al-note" id="al-note" role="status"></p>
      <div class="project-strip" role="tablist" aria-label="My list" id="al-tabs"></div><div id="al-list"></div></div>`;
    const p = $('anime-list'); p.addEventListener('click', tap); p.addEventListener('submit', submit); p.addEventListener('change', change); bring(); list(); void fill();
  }
  function bring() {
    $('al-bring').innerHTML = `<div><b>Kitsu or AniList</b><p class="mut">Type your user name. The list must be public.</p><form class="al-name" id="al-name"><select id="al-site" aria-label="Site"><option value="kitsu">Kitsu</option><option value="anilist">AniList</option></select><input type="text" id="al-user" placeholder="User name" aria-label="User name" maxlength="60" autocomplete="off" required><button class="btn"${busy ? ' disabled' : ''}>Get it</button></form></div>
      <div><b>MyAnimeList</b><p class="mut">Open <a href="https://myanimelist.net/panel.php?go=export" target="_blank" rel="noopener noreferrer">the export page</a>, download your anime list, then pick that file here.</p><button type="button" class="btn alt" data-al="file"${busy ? ' disabled' : ''}>Pick the file</button><input type="file" id="al-file" accept=".xml,.gz" hidden></div>`;
  }
  const say = t => { note = t; const n = $('al-note'); if (n) n.innerHTML = esc(t) + (undo ? ' <button type="button" class="chip" data-al="undo">Undo</button>' : ''); };
  const due = x => { const a = airs[x.id]; if (!a?.e || a.at < Date.now()) return ''; const d = new Date(a.at), days = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5); return `Episode ${a.e} ${days === 0 ? 'today' : days === 1 ? 'tomorrow' : days < 7 ? d.toLocaleDateString('en-SG', { weekday: 'long' }) : d.toLocaleDateString('en-SG', { day: 'numeric', month: 'short' })}, ${d.toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit' })}`; };
  function list() {
    const box = $('al-list'), tabs = $('al-tabs'); if (!box) return; const pic = x => x.img ? `<img src="${esc(x.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="al-none" aria-hidden="true">${esc(x.t.slice(0, 1))}</span>`;
    tabs.hidden = !!found; tabs.innerHTML = Object.entries(TABS).map(([k, t]) => { const n = L.filter(x => x.st === k).length; return `<button type="button" class="chip${k === tab ? ' on' : ''}" role="tab" aria-selected="${k === tab}" data-al="tab" data-v="${k}">${t}${n ? ` <span class="project-count">${n}</span>` : ''}</button>`; }).join('');
    if (found) { box.innerHTML = `<div class="al-fh"><h3>${found.length ? 'Results' : 'Nothing found'}</h3><button type="button" class="chip" data-al="close">Back to my list</button></div><ul class="al-grid">${found.map((x, i) => { const have = L.find(y => y.al === x.al); return `<li>${pic(x)}<div><b>${esc(x.t)}</b><small class="mut">${x.n ? x.n + ' episodes' : 'Episodes not known yet'}</small>${have ? `<small>${TABS[have.st]}</small>` : `<div class="al-row"><button type="button" class="btn" data-al="add" data-v="${i}" data-st="w">Watching</button><button type="button" class="btn alt" data-al="add" data-v="${i}" data-st="p">Plan</button></div>`}</div></li>`; }).join('')}</ul>`; return; }
    const l = L.filter(x => x.st === tab).sort((a, b) => (tab === 'w' ? (airs[a.id]?.at || 9e15) - (airs[b.id]?.at || 9e15) : 0) || (b.at || 0) - (a.at || 0));
    box.innerHTML = l.length ? `<ul class="al-grid">${l.slice(0, list.n || 60).map(x => { const d = due(x), done = x.n && x.p >= x.n; return `<li>${pic(x)}<div><b>${esc(x.t)}</b><small class="mut">${tab === 'p' && !x.p ? (x.n ? x.n + ' episodes' : 'Not started') : `Episode ${x.p}${x.n ? ' of ' + x.n : ''}`}${x.sc ? ` · ${x.sc}/10` : ''}</small>${x.n && x.p && !done ? `<i class="al-bar"><i style="width:${Math.min(100, x.p / x.n * 100)}%"></i></i>` : ''}${d ? `<small>${d}</small>` : ''}
        <div class="al-row">${tab === 'w' || tab === 'h' ? `<button type="button" class="btn" data-al="up" data-v="${x.id}" aria-label="Watched one more episode of ${esc(x.t)}">+1 episode</button>` : tab === 'p' || tab === 'd' ? `<button type="button" class="btn" data-al="go" data-v="${x.id}">Start watching</button>` : ''}<select data-id="${x.id}" aria-label="Move ${esc(x.t)}">${Object.entries(TABS).map(([k, t]) => `<option value="${k}"${k === x.st ? ' selected' : ''}>${t}</option>`).join('')}<option value="x">Take off the list</option></select></div></div></li>`; }).join('')}</ul>${l.length > (list.n || 60) ? '<button type="button" class="btn alt" data-al="more">Show more</button>' : ''}`
      : `<div class="al-empty"><h3>${L.length ? 'Nothing here' : 'Your list is empty'}</h3><p class="mut">${L.length ? 'Move an anime here with the menu under its name.' : 'Search for an anime above, or bring your list from Kitsu, AniList or MyAnimeList.'}</p></div>`;
  }
  async function search() {
    const mine = ++ask; q = $('al-q').value.trim(); undo = null; if (!q) { found = null; say(''); list(); return; } say('Searching…');
    try { const d = await gql(`query($q:String){Page(perPage:12){media(search:$q,type:ANIME,isAdult:false,sort:SEARCH_MATCH){${MEDIA}}}}`, { q }); if (mine !== ask) return; found = d.Page.media.filter(m => !m.isAdult).map(fromAL); say(''); } catch (e) { if (mine !== ask) return; say(/busy/.test(e.message) ? e.message : 'The search did not work. Check your internet and try again.'); return; }
    if ($('al-list')) list();
  }
  async function get(how, from) {
    if (busy) return; busy = '1'; undo = null; const was = JSON.stringify(L); say('Getting your list…'); bring();
    try { const l = await how(), [a, u] = merge(l); busy = ''; if (!l.length) say(`That ${from} list is empty or private.`); else { undo = a || u ? was : null; open = false; $('al-bring') && ($('al-bring').hidden = true, document.querySelector('[data-al=bring]').setAttribute('aria-expanded', 'false')); found = null; tab = L.some(x => x.st === 'w') ? 'w' : L[0]?.st || 'w'; say(`${a} added${u ? `, ${u} updated` : ''} from ${from}.`); } }
    catch (e) { busy = ''; say(/abort|timeout|fetch/i.test(e.name + e.message) ? `${from} did not answer. Check your internet and try again.` : e.message); }
    if ($('al-list')) { const v = $('al-user')?.value || '', s = $('al-site')?.value; bring(); $('al-user').value = v; if (s) $('al-site').value = s; list(); } ask++; void fill();
  }
  function submit(e) { e.preventDefault(); if (e.target.id === 'al-find') void search(); else { const n = $('al-user').value.trim().replace(/^@/, ''), s = $('al-site').value; if (n) void get(() => s === 'kitsu' ? kitsu(n, say) : anilist(n), s === 'kitsu' ? 'Kitsu' : 'AniList'); } }
  function change(e) {
    if (e.target.id === 'al-file') { const f = e.target.files[0]; e.target.value = ''; if (f) void get(() => malFile(f), 'MyAnimeList'); return; } const x = L.find(y => y.id === e.target.dataset.id); if (!x) return; undo = JSON.stringify(L);
    if (e.target.value === 'x') { L = L.filter(y => y !== x); say(`${x.t} is off your list.`); } else { x.st = e.target.value; x.at = Date.now(); if (x.st === 'c' && x.n) x.p = x.n; say(`${x.t} moved to ${TABS[x.st]}.`); } save(); list();
  }
  function tap(e) {
    const b = e.target.closest('[data-al]'); if (!b) return; const k = b.dataset.al, v = b.dataset.v, x = L.find(y => y.id === v);
    if (k === 'tab') { tab = v; list.n = 0; list(); $('al-tabs').querySelector('[aria-selected=true]').focus({ preventScroll: true }); } else if (k === 'bring') { open = !open; $('al-bring').hidden = !open; b.setAttribute('aria-expanded', open); if (open) $('al-user').focus(); }
    else if (k === 'file') $('al-file').click(); else if (k === 'close') { found = null; q = $('al-q').value = ''; list(); } else if (k === 'more') { list.n = (list.n || 60) + 60; list(); }
    else if (k === 'undo') { if (undo) { L = JSON.parse(undo); undo = null; save(); say('Put back.'); list(); } }
    else if (k === 'add') { const f = found[+v]; undo = JSON.stringify(L); merge([{ ...f, st: b.dataset.st, p: 0 }]); say(`${f.t} added to ${TABS[b.dataset.st]}.`); list(); ask++; void fill(); }
    else if (k === 'up' && x) { undo = JSON.stringify(L); x.p = Math.min(x.n || 9999, x.p + 1); x.at = Date.now(); x.st = 'w'; if (x.n && x.p >= x.n) { x.st = 'c'; say(`You finished ${x.t}.`); } else say(`Episode ${x.p} of ${x.t}.`); save(); list(); $('al-list').querySelector(`[data-al=up][data-v="${v}"]`)?.focus({ preventScroll: true }); }
    else if (k === 'go' && x) { undo = JSON.stringify(L); x.st = 'w'; x.at = Date.now(); save(); say(`${x.t} moved to Watching.`); list(); void fill(); }
  }
  window.animeListMount = () => { L = read(); found = null; q = ''; undo = null; if (typeof setAppView === 'function') setAppView('anime-list'); draw(); };
})();
