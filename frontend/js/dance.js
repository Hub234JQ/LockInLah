/* LockInLah - Dance Tracker. Finds your body with the camera and scores how well you follow the moves.
   Three ways: follow the figure, copy a dance video of your own, or dance freely to any music. Loaded only when the page opens.
   The camera picture and the video never leave this device. */
(function () {
  const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KEY = 'amlq-dance', MODES = { follow: 'Follow the moves', video: 'Copy a video', free: 'Free dance' };
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const S = Object.assign({ mode: 'follow', song: 'easy', beat: true, log: [] }, read()); if (!MODES[S.mode]) S.mode = 'follow'; if (!Array.isArray(S.log)) S.log = [];
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

  /* ---------- the moves. Angles in degrees: 0 = down, 90 = out to the side, 180 = up. [upper arm, lower arm] and [thigh, shin].
     L is the left side of the screen. You see yourself as in a mirror, so your left arm copies the arm on the left. ---------- */
  const REST = { L: [14, 8], R: [14, 8], l: [7, 4], r: [7, 4] }, P = (name, L, R, l = [7, 4], r = [7, 4]) => ({ name, L, R, l, r }), flip = (p, name) => ({ name, L: p.R, R: p.L, l: p.r, r: p.l });
  const M = { up: P('Hands up', [160, 172], [160, 172]), tee: P('Arms out', [90, 90], [90, 90]), cactus: P('Cactus', [90, 180], [90, 180]), robot: P('Robot', [90, 0], [90, 0]), hips: P('Hands on hips', [48, -48], [48, -48]), star: P('Star', [138, 138], [138, 138], [28, 26], [28, 26]), disco: P('Disco point', [32, 32], [148, 148]), wave: P('Wave', [90, 180], [30, 20]), lunge: P('Side step', [90, 90], [90, 90], [44, -4], [24, 24]), dab: P('Dab', [112, 112], [100, 245]), roof: P('Roof', [140, 220], [140, 220]), reach: P('Reach', [165, 172], [48, -48]) };
  for (const [k, n] of [['disco', 'Disco, other side'], ['wave', 'Wave, other side'], ['lunge', 'Step, other side'], ['dab', 'Dab, other side'], ['reach', 'Reach, other side']]) M[k + '2'] = flip(M[k], n);
  const SONGS = {
    easy: ['Easy', 92, 4, 'up hips tee hips cactus robot cactus up reach hips reach2 hips'],
    pop: ['Normal', 108, 4, 'tee cactus up star hips reach hips reach2 robot cactus robot up disco disco2 wave wave2 star hips'],
    fast: ['Fast', 124, 2, 'disco disco2 disco disco2 tee cactus up star lunge hips lunge2 hips dab up dab2 up wave wave2 wave wave2 roof tee robot star']
  };
  const plan = k => { const [, bpm, hold, seq] = SONGS[k], step = 60 / bpm * hold, l = seq.split(' '); return { bpm, step, moves: [...l, ...l].slice(0, Math.max(l.length, Math.ceil(44 / step))).map((n, i) => ({ ...M[n], at: 60 / bpm * 8 + i * step })) }; };
  if (!SONGS[S.song]) S.song = 'easy';

  /* ---------- finding the body: a background worker, so the picture stays smooth ---------- */
  async function core(chip) {
    const LIB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14', V = await import(LIB + '/+esm'), F = await V.FilesetResolver.forVisionTasks(LIB + '/wasm');
    /* the body model is kept on this device (its server only lets browsers keep it for an hour), so later starts skip the 6 MB download */
    const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'; let buf = null;
    try { const c = await caches.open('lil-models-v1'); let r = await c.match(MODEL); if (!r) { r = await fetch(MODEL); if (r.ok) await c.put(MODEL, r.clone()); } if (r.ok) buf = new Uint8Array(await r.arrayBuffer()); } catch { buf = null; }
    const m = await V.PoseLandmarker.createFromOptions(F, { baseOptions: buf ? { modelAssetBuffer: buf, delegate: chip } : { modelAssetPath: MODEL, delegate: chip }, runningMode: 'VIDEO', numPoses: 1 });
    return (img, t) => { const l = m.detectForVideo(img, t).landmarks?.[0]; if (!l) return null; const a = new Float32Array(99); l.forEach((p, i) => { a[i * 3] = p.x; a[i * 3 + 1] = p.y; a[i * 3 + 2] = p.visibility ?? 1; }); return a; };
  }
  const inside = () => { let f; onmessage = async e => { const d = e.data; if (d.make) { try { f = await core(d.make); postMessage({ ready: 1 }); } catch (x) { postMessage({ fail: String(x?.message || x) }); } return; } let p = null; try { p = f(d.img, d.t); } catch {} d.img.close(); postMessage({ p, t: d.t }, p ? [p.buffer] : []); }; };
  let codeUrl = '';
  const make = chip => new Promise((yes, no) => {
    codeUrl ||= URL.createObjectURL(new Blob([`const core=${core};(${inside})()`], { type: 'text/javascript' }));
    const w = new Worker(codeUrl), late = setTimeout(() => { w.terminate(); no(Error('slow')); }, 45000), F = { w, busy: false, last: 0, got: null, end() { w.terminate(); } };
    w.onmessage = e => { const d = e.data; if (d.ready) { clearTimeout(late); yes(F); } else if (d.fail) { clearTimeout(late); w.terminate(); no(Error(d.fail)); } else { F.busy = false; F.got?.(d.p, d.t); } };
    w.onerror = e => { e.preventDefault?.(); clearTimeout(late); no(Error('worker')); }; w.postMessage({ make: chip });
  });
  const finder = () => make('GPU').catch(() => make('CPU'));
  /* While the Dance page is open, fetch the body-finding files in the background, so Start does not wait for the download.
     Skipped when the phone asks to save data or the connection is slow. */
  let warmed = false;
  function warm() {
    const n = navigator.connection; if (warmed || n?.saveData || /(^|-)2g|3g/.test(n?.effectiveType || '')) return; warmed = true;
    const LIB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14', MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
    const later = window.requestIdleCallback || (f => setTimeout(f, 1500));
    later(() => {
      ['/+esm', '/wasm/vision_wasm_internal.js', '/wasm/vision_wasm_internal.wasm'].forEach(f => fetch(LIB + f, { credentials: 'omit', priority: 'low' }).then(r => r.arrayBuffer()).catch(() => { warmed = false; }));
      caches.open('lil-models-v1').then(async c => { if (!(await c.match(MODEL))) { const r = await fetch(MODEL, { credentials: 'omit', priority: 'low' }); if (r.ok) await c.put(MODEL, r); } }).catch(() => { warmed = false; });
    });
  }
  function feed(F, v, now, scale = 384) {
    if (!F || F.busy || v.readyState < 2 || !v.videoWidth || F.time === v.currentTime) return; F.busy = true; F.time = v.currentTime; const k = Math.min(1, scale / Math.max(v.videoWidth, v.videoHeight));
    createImageBitmap(v, { resizeWidth: Math.round(v.videoWidth * k), resizeHeight: Math.round(v.videoHeight * k) }).then(img => { F.last = Math.max(F.last + 1, Math.round(now)); F.w.postMessage({ img, t: F.last }, [img]); }, () => { F.busy = false; });
  }

  /* ---------- comparing two bodies: which way each arm and leg points ---------- */
  const BONES = [['L', 0, 11, 13, 1.2], ['L', 1, 13, 15, 1.2], ['R', 0, 12, 14, 1.2], ['R', 1, 14, 16, 1.2], ['l', 0, 23, 25, .35], ['l', 1, 25, 27, .25], ['r', 0, 24, 26, .35], ['r', 1, 26, 28, .25]];
  /* directions from a camera picture. mirror: seen as in a mirror. ratio: width / height of the picture */
  function dirs(p, ratio, mirror) {
    if (!p) return null; const o = []; let seen = 0;
    BONES.forEach(([, , a, b], i) => { if (p[a * 3 + 2] < .5 || p[b * 3 + 2] < .5) { o.push(null); return; } const x = (p[b * 3] - p[a * 3]) * ratio * (mirror ? -1 : 1), y = p[b * 3 + 1] - p[a * 3 + 1], n = Math.hypot(x, y) || 1; o.push([x / n, y / n]); if (i < 4) seen++; });
    return seen >= 3 ? o : null;
  }
  const vec = (side, a) => { const r = a * Math.PI / 180; return [(/[Ll]/.test(side) ? -1 : 1) * Math.sin(r), Math.cos(r)]; };
  const want = m => BONES.map(([s, i]) => vec(s, m[s][i]));
  /* 0 to 1. A limb within about 20 degrees is full marks, more than 65 degrees off is nothing. One arm in the wrong place costs extra */
  function match(a, b) { let sum = 0, w = 0, worst = 1; if (!a || !b) return 0; BONES.forEach((B, i) => { if (!a[i] || !b[i]) return; const off = Math.acos(Math.max(-1, Math.min(1, a[i][0] * b[i][0] + a[i][1] * b[i][1]))) * 57.3, k = Math.max(0, Math.min(1, (65 - off) / 45)); sum += B[4] * k; w += B[4]; if (i < 4) worst = Math.min(worst, k); }); return w ? sum / w * (.65 + .35 * worst) : 0; }
  /* a dancer on a screen can be followed two ways: like a mirror (their right arm is your left), or with the same side as them */
  const sides = d => [[2, 3, 0, 1, 6, 7, 4, 5].map(i => d[i]), d.map(v => v && [-v[0], v[1]])];
  const WORD = s => s >= .8 ? ['Perfect', 3] : s >= .6 ? ['Good', 2] : s >= .38 ? ['Almost', 1] : ['Missed', 0];

  /* ---------- the page ---------- */
  let phase = 'ready', stream = null, me = null, other = null, body = null, bodyAt = 0, run = 0, raf = 0, err = '', file = '', fileName = '', G = null, guard = 0, lock = null, audio = null, trail = [];
  const here = () => !!$('dance'), mirror = true;
  const BACK = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function figure(m, o = {}) {
    const j = (s, x, y, len) => { const a = vec(s, m[s][0]), b = vec(s, m[s][1]), x1 = x + a[0] * len[0], y1 = y + a[1] * len[0]; return `<polyline points="${x},${y} ${x1.toFixed(1)},${y1.toFixed(1)} ${(x1 + b[0] * len[1]).toFixed(1)},${(y1 + b[1] * len[1]).toFixed(1)}"/>`; };
    return `<svg viewBox="0 0 120 150" class="dn-fig" aria-hidden="true"${o.label ? ` data-n="${esc(o.label)}"` : ''}><g fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round" stroke-linejoin="round">${j('L', 47, 47, [23, 21])}${j('R', 73, 47, [23, 21])}${j('l', 53, 84, [28, 27])}${j('r', 67, 84, [28, 27])}</g><path d="M42 42h36l-7 45H49z" fill="currentColor" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/><circle cx="60" cy="22" r="12.500" fill="currentColor"/></svg>`;
  }
  const seg = (name, list, on) => `<div class="project-strip dn-seg" role="group" aria-label="${name}">${list.map(([v, t]) => `<button type="button" class="chip${v === on ? ' on' : ''}" aria-pressed="${v === on}" data-dn="${name}" data-v="${v}">${t}</button>`).join('')}</div>`;
  const best = () => Math.max(0, ...S.log.filter(x => x.m === S.mode && !x.f && (S.mode !== 'video' || (x.v?.id || '') === (online() ? pickd.id : '')) && (S.mode !== 'follow' || x.s === S.song)).map(x => x.p || 0));

  function draw() {
    const root = $('app'); if (!root) return; const live = phase === 'live';
    root.innerHTML = `<div class="gm-page dn-page" id="dance" data-phase="${phase}" data-mode="${S.mode}">
      <header class="dashboard-head gm-head"><button type="button" class="backbtn" data-a="games" title="Back" aria-label="Back">${BACK}</button><h2>Dance</h2></header>
      ${live ? '' : `<div class="project-strip" role="tablist" aria-label="How to dance">${Object.entries(MODES).map(([k, t]) => `<button type="button" class="chip${k === S.mode ? ' on' : ''}" role="tab" aria-selected="${k === S.mode}" data-dn="mode" data-v="${k}">${t}</button>`).join('')}</div>`}
      ${live ? stage() : phase === 'done' ? result() : hello()}
      <p class="dn-err" role="alert"${err && !top_() ? '' : ' hidden'}>${esc(err)}</p>
      ${live ? '' : history()}
      <input type="file" id="dn-file" accept="video/*" hidden></div>`;
    const d = $('dance'); d.addEventListener('click', tap); d.addEventListener('submit', e => { e.preventDefault(); void search(e.target.elements.q.value); }); $('dn-file').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) pick(f); });
    if (live) begin();
  }
  /* ---------- finding a dance on YouTube. It plays in YouTube's own player; nothing is downloaded ---------- */
  const QUICK = ['Beginner', 'K-pop', 'TikTok dances', 'Hip hop', 'Anime songs', 'Warm up'], canShare = () => !!navigator.mediaDevices?.getDisplayMedia && matchMedia('(hover:hover) and (pointer:fine)').matches;
  let list = null, asked = '', finding = false, pickd = null, share = null, yt = { at: 0, len: 0, state: -1 };
  const okId = id => /^[\w-]{11}$/.test(id);
  /* rows of videos that show straight away, like K Sing. Kept on this device for a day */
  const ROWS = [['Popular K-pop', 'kpop dance practice'], ['TikTok dances', 'tiktok dance tutorial'], ['Easy for beginners', 'easy dance tutorial for beginners'], ['Anime songs', 'anime song dance cover']], ROW_KEY = 'rq-dn-rows';
  let rows = (() => { try { const o = JSON.parse(localStorage.getItem(ROW_KEY)); return o?.day === new Date().toDateString() ? o.data : null; } catch { return null; } })(), rowsBusy = false;
  async function loadRows() {
    if (rows || rowsBusy) return; rowsBusy = true;
    const base = window.mgProxy?.() || 'https://lockinlah-manga.qiqi-kjqkjq.workers.dev', got = {};
    await Promise.all(ROWS.map(async ([name, q]) => { try { const r = await fetch(base + '/?yt=' + encodeURIComponent(q), { credentials: 'omit', signal: AbortSignal.timeout(12000) }); if (r.ok) { const l = await r.json(); got[name] = (Array.isArray(l) ? l : []).filter(x => okId(x.id)).slice(0, 12).map(ofList); } } catch {} }));
    rowsBusy = false; rows = got;
    if (Object.values(got).some(l => l.length)) try { localStorage.setItem(ROW_KEY, JSON.stringify({ day: new Date().toDateString(), data: got })); } catch {}
    if (here() && phase === 'ready' && S.mode === 'video' && !file && !pickd && !list && !finding) draw();
  }
  const rowsHTML = () => { if (!rows) { void loadRows(); return ROWS.map(([n]) => `<h3 class="dn-h">${esc(n)}</h3><ul class="dn-row" aria-busy="true">${'<li><span class="dn-wait"></span></li>'.repeat(4)}</ul>`).join(''); }
    return ROWS.filter(([n]) => rows[n]?.length).map(([n]) => `<h3 class="dn-h">${esc(n)}</h3><ul class="dn-row">${rows[n].map(card).join('')}</ul>`).join(''); };
  async function search(q) {
    q = String(q || '').trim().slice(0, 80); if (!q) return; asked = q; finding = true; err = ''; draw(); const mine = asked;
    try {
      const base = window.mgProxy?.() || 'https://lockinlah-manga.qiqi-kjqkjq.workers.dev', r = await fetch(base + '/?yt=' + encodeURIComponent(/dance|choreo|tutorial|warm/i.test(q) ? q : q + ' dance practice'), { credentials: 'omit', signal: AbortSignal.timeout(10000) }); if (!r.ok) throw Error('search');
      const l = await r.json(); if (mine !== asked) return; list = (Array.isArray(l) ? l : []).filter(x => okId(x.id)).slice(0, 12);
    } catch { if (mine !== asked) return; list = null; err = 'The search did not answer. Check your internet and try again.'; }
    finding = false; if (here() && phase === 'ready' && S.mode === 'video') draw();
  }
  async function choose(v) {
    pickd = v; file = ''; err = ''; draw(); scrollTo(0, 0); document.querySelector('[data-dn=start]')?.focus({ preventScroll: true });
    try { const r = await fetch('https://www.youtube.com/oembed?' + new URLSearchParams({ format: 'json', url: 'https://www.youtube.com/watch?v=' + v.id }), { credentials: 'omit', signal: AbortSignal.timeout(6000) }); if ([401, 403, 404].includes(r.status) && pickd === v) { pickd = null; err = 'That video can only be watched on YouTube. Pick another one.'; if (phase === 'ready') draw(); } } catch {}
  }
  const card = v => `<li><button type="button" class="dn-card" data-dn="vid" data-v="${esc(v.id)}"><span><img src="https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer">${v.s ? `<i>${esc(v.s)}</i>` : ''}</span><b>${esc(v.t)}</b><small>${esc(v.a || '')}</small></button></li>`;
  const ofList = x => ({ id: x.id, t: String(x.title || x.t || '').slice(0, 120), a: String(x.ch || x.a || '').slice(0, 60), s: /^[\d:]+$/.test(x.len || '') ? x.len : '' });
  const top_ = () => S.mode === 'video' && !file && !pickd && phase !== 'live' && phase !== 'done'; // the search shows its own messages, right under the box
  function finderPage() {
    const old = [], ids = new Set(); for (const x of S.log) if (x.v && okId(x.v.id) && !ids.has(x.v.id)) { ids.add(x.v.id); old.push({ id: x.v.id, t: x.v.t, a: (b => b ? `Your best: ${b}%` : '')(Math.max(0, ...S.log.filter(y => y.v?.id === x.v.id && !y.f).map(y => y.p || 0))) }); }
    return `<form class="dn-find" role="search"><input type="search" name="q" placeholder="Song or dance, like Dynamite" aria-label="Find a dance video" value="${esc(asked)}" autocomplete="off" enterkeyhint="search"><button type="submit" class="btn">Search</button></form>
      <div class="dn-quick" role="group" aria-label="Quick picks">${QUICK.map(t => `<button type="button" class="chip${asked === t ? ' on' : ''}" data-dn="quick" data-v="${t}">${t}</button>`).join('')}</div>${err ? `<p class="dn-err" role="alert">${esc(err)}</p>` : ''}
      ${finding ? `<ul class="dn-grid" aria-busy="true">${'<li><span class="dn-wait"></span></li>'.repeat(8)}</ul>` : list ? list.length ? `<ul class="dn-grid">${list.map(x => card(ofList(x))).join('')}</ul>` : '<p class="mut">Nothing found. Try the name of a song.</p>' : (old.length ? `<h3 class="dn-h">Dance again</h3><ul class="dn-row">${old.slice(0, 8).map(card).join('')}</ul>` : '') + (rowsHTML() || (old.length ? '' : `<div class="dn-hello"><div class="dn-pics">${['tee', 'dab', 'up'].map(k => figure(M[k])).join('')}</div><h3>Find a dance and follow it</h3><p class="mut">Search a song, pick a video, then dance next to it.</p></div>`))}
      <p class="dn-own"><button type="button" class="chip" data-dn="pick">Use a video from this device</button></p>`;
  }
  const ready = () => `<div class="dn-cols"><div class="dn-pickd"><img src="https://i.ytimg.com/vi/${esc(pickd.id)}/hqdefault.jpg" alt="" referrerpolicy="no-referrer"></div>
      <section class="dn-side"><h3>${esc(pickd.t)}</h3>${pickd.a ? `<p class="mut">${esc(pickd.a)}</p>` : ''}
        <div><span class="dn-l">Speed</span>${seg('speed', [['0.5', 'Slow'], ['0.75', 'Easy'], ['1', 'Normal']], String(S.speed || 1))}</div>
        ${canShare() ? `<label class="dn-tick"><input type="checkbox" data-on="score"${S.score === false ? '' : ' checked'}> Give me a score</label>${S.score === false ? '' : '<p class="mut">Your browser will ask to share this tab. Press Share, so the app can see the dancer. Nothing is recorded. One dancer in full view works best.</p>'}` : '<p class="mut">On a phone you follow the video and see how much you move. Scores need a laptop.</p>'}
        <button type="button" class="btn" data-dn="start">${phase === 'load' ? 'Getting ready…' : 'Start'}</button><button type="button" class="btn alt" data-dn="other">Pick another</button><p class="mut">The camera picture stays on this device.</p></section></div>`;
  /* YouTube's own player answers by messages: where it is, how long it is, and when it ends */
  const tell = (func, ...args) => $('dn-yt')?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), 'https://www.youtube-nocookie.com');
  addEventListener('message', e => {
    const f = $('dn-yt'); if (!f || e.source !== f.contentWindow || e.origin !== 'https://www.youtube-nocookie.com') return; let d; try { d = JSON.parse(e.data); } catch { return; }
    const i = d.info || {}; if (d.event === 'onError') { leave(); phase = 'ready'; pickd = null; err = 'YouTube does not let this video play here. Pick another one.'; draw(); return; }
    if (typeof i === 'object') { if (i.currentTime != null) yt.at = i.currentTime; if (i.duration) yt.len = i.duration; if (i.playerState != null) yt.state = i.playerState; } if (d.event === 'onReady') tell('setPlaybackRate', +S.speed || 1);
    if (yt.state === 0 && G?.at && yt.at > 3) finish();
  });
  function hello() {
    if (S.mode === 'video' && !file) return pickd ? ready() : finderPage();
    const m = S.mode, pics = m === 'follow' ? ['disco', 'star', 'cactus'] : m === 'video' ? ['tee', 'dab', 'up'] : ['wave', 'lunge', 'roof'];
    const text = { follow: ['Copy the figure on the beat', 'Stand back so your arms fit in the picture. Move like in a mirror.'], video: ['Copy your own dance video', 'The app finds the dancer and scores how well you match.'], free: ['Dance to anything', 'Play a song in Music, then start. You see how much you move, how fast, and which parts move most.'] }[m];
    return `<div class="dn-cols"><div class="dn-hello"><div class="dn-pics">${pics.map(k => figure(M[k])).join('')}</div><h3>${text[0]}</h3><p class="mut">${text[1]}</p></div>
      <section class="dn-side">
        ${m === 'follow' ? `<div><span class="dn-l">Speed</span>${seg('song', Object.entries(SONGS).map(([k, v]) => [k, v[0]]), S.song)}</div><label class="dn-tick"><input type="checkbox" data-on="beat"${S.beat ? ' checked' : ''}> Play the built-in beat</label>` : ''}
        ${m === 'video' ? `<p class="mut dn-name">${esc(fileName)}</p><button type="button" class="btn alt" data-dn="other">Pick another</button>` : ''}
        ${m === 'free' ? '<button type="button" class="btn alt" data-dn="music">Open Music</button>' : ''}
        <button type="button" class="btn" data-dn="start"${m === 'video' && !file ? ' disabled' : ''}>${phase === 'load' ? 'Getting ready…' : 'Start'}</button>
        ${best() ? `<p class="mut">Your best: ${best()}${m === 'free' ? ' energy' : '%'}</p>` : ''}
        <p class="mut">The camera picture stays on this device.</p>
      </section></div>`;
  }
  const online = () => S.mode === 'video' && !file && !!pickd;
  const stage = () => `${online() ? `<div class="dn-duo"><div class="dn-tube"><iframe id="dn-yt" title="${esc(pickd.t)}" src="https://www.youtube-nocookie.com/embed/${pickd.id}?enablejsapi=1&playsinline=1&rel=0&origin=${encodeURIComponent(location.origin)}" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>` : ''}<div class="dn-stage" id="dn-stage"><canvas id="dn-cv"></canvas><video id="dn-cam" playsinline muted></video>
      ${S.mode === 'video' && file ? '<video id="dn-vid" class="dn-vid" playsinline></video>' : ''}
      ${S.mode === 'follow' ? '<div class="dn-now" id="dn-now"></div><div class="dn-next" id="dn-next"></div>' : ''}
      <div class="dn-score" id="dn-score"></div><div class="dn-word" id="dn-word" aria-live="polite"></div><div class="dn-tip" id="dn-tip" role="status">Finding you…</div><i class="dn-bar"><b id="dn-bar"></b></i></div>${online() ? '</div>' : ''}
      <div class="dn-go">${online() ? `<button type="button" class="btn alt" data-dn="back10">Back 10 s</button><button type="button" class="btn alt" data-dn="rate" aria-label="Speed ${S.speed || 1}">${S.speed || 1}×</button>` : ''}<button type="button" class="btn alt" data-dn="stop">${S.mode === 'free' || online() ? 'Finish' : 'Stop'}</button></div>`;
  function history() {
    const l = S.log.slice(0, 5); if (!l.length) return ''; const mins = Math.round(S.log.filter(x => Date.now() - x.at < 7 * 864e5).reduce((a, x) => a + (x.t || 0), 0) / 60);
    return `<section class="dn-log"><h4>Your dances</h4><p class="mut">${mins ? `${mins} minute${mins > 1 ? 's' : ''} in the last 7 days` : 'Less than a minute this week'}</p><ul>${l.map(x => `<li><span>${x.v?.t ? esc(x.v.t) : esc(MODES[x.m] || '')}${x.s && SONGS[x.s] ? ', ' + SONGS[x.s][0].toLowerCase() : ''}</span><span class="mut">${new Date(x.at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short' })}</span><b>${x.p}${x.m === 'free' || x.f ? '' : '%'}</b></li>`).join('')}</ul></section>`;
  }
  function result() {
    const r = G?.end || {}, stars = r.p >= 85 ? 3 : r.p >= 60 ? 2 : r.p >= 30 ? 1 : 0;
    const row = (a, b) => `<li><span>${a}</span><b>${b}</b></li>`;
    return `<div class="dn-cols"><div class="dn-hello"><div class="dn-pics">${figure(M[stars > 1 ? 'star' : stars ? 'up' : 'hips'])}</div><h3>${r.free ? `You danced for ${time(r.t)}` : r.p >= 85 ? 'That was tight' : r.p >= 60 ? 'Nice moves' : r.p >= 30 ? 'Good start' : 'Give it another go'}</h3>${r.note ? `<p class="mut">${r.note}</p>` : ''}</div>
      <section class="dn-side"><div class="dn-big">${r.p}<small>${r.free ? ' energy' : '%'}</small></div><ul class="dn-rows">${(r.rows || []).map(x => row(...x)).join('')}</ul><button type="button" class="btn" data-dn="start">Again</button><button type="button" class="btn alt" data-dn="back">Choose another</button></section></div>`;
  }
  const time = s => `${Math.floor((s || 0) / 60)}:${String(Math.round(s || 0) % 60).padStart(2, '0')}`;

  function pick(f) { if (!/^video\//.test(f.type) && !/\.(mp4|webm|mov|m4v)$/i.test(f.name)) { err = 'That is not a video.'; draw(); return; } if (file) URL.revokeObjectURL(file); file = URL.createObjectURL(f); fileName = f.name; pickd = null; err = ''; phase = 'ready'; draw(); }
  async function start() {
    if (phase === 'load' || phase === 'live') return; if (S.mode === 'video' && !file && !pickd) return; const mine = ++run; err = ''; phase = 'load'; sound(); draw(); const b = document.querySelector('[data-dn=start]'); if (b) b.disabled = true;
    if (online() && canShare() && S.score !== false) {
      try { const t = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: 'browser', frameRate: { ideal: 30 } }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude' }); if (mine !== run || !here()) { t.getTracks().forEach(x => x.stop()); return; } share = t; if (t.getVideoTracks()[0]?.getSettings?.().displaySurface && t.getVideoTracks()[0].getSettings().displaySurface !== 'browser') { unshare(); note = 'Share this tab, not the whole screen, to get a score.'; } }
      catch { note = 'No score this time, because the tab was not shared.'; if (mine !== run) return; }
    }
    try {
      const got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }, audio: false });
      if (mine !== run || !here()) { got.getTracks().forEach(t => t.stop()); return; } stream = got;
      got.getVideoTracks()[0]?.addEventListener('ended', () => { if (stream === got && phase === 'live') { leave(); err = 'The camera stopped. Check that no other app is using it.'; phase = 'ready'; draw(); } });
      clearInterval(guard); guard = setInterval(() => { if (!here()) leave(); }, 700);
    } catch (e) { if (mine !== run) return; unshare(); phase = 'ready'; err = /denied|NotAllowed/i.test(e?.name + e?.message) ? 'The camera is blocked. Allow it in the address bar, then press Start.' : 'No camera could be started.'; draw(); return; }
    try { const [a, c] = await Promise.all([me || finder(), S.mode === 'video' && (file || share) ? other || finder() : other]); if (mine !== run || !here()) { if (!me) a?.end(); if (!other) c?.end(); leave(); return; } me = a; other = c; }
    catch { if (mine !== run) return; leave(); phase = 'ready'; err = 'The part that finds your body could not load. Check your internet and try again.'; draw(); return; }
    phase = 'live'; draw();
  }
  let note = '';
  function unshare() { if (share) { const s = share; share = null; s.getTracks().forEach(t => t.stop()); } }
  function off() { unshare(); cancelAnimationFrame(raf); raf = 0; if (stream) { const s = stream; stream = null; s.getTracks().forEach(t => t.stop()); } hush(); try { lock?.release(); } catch {} lock = null; const v = $('dn-vid'); if (v) v.pause(); }
  function leave() { run++; off(); clearInterval(guard); guard = 0; if (phase !== 'done') phase = 'ready'; clearTimeout(leave.t); leave.t = setTimeout(() => { if (!here()) { me?.end(); other?.end(); me = other = null; } }, 20000); }

  /* ---------- the built-in beat, made in the browser ---------- */
  function sound() { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); void audio.resume(); } catch {} }
  let bus = null;
  function hush() { if (bus) { const b = bus; bus = null; try { b.gain.cancelScheduledValues(0); b.gain.setTargetAtTime(0, audio.currentTime, .05); setTimeout(() => b.disconnect(), 400); } catch {} } }
  function music(bpm, secs, from) {
    if (!audio || !S.beat) return; bus = audio.createGain(); bus.gain.value = .55; bus.connect(audio.destination); const b = 60 / bpm, t0 = from; let n = 0; const mine = bus;
    const hit = (f0, f1, t, len, vol, type = 'sine') => { const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(mine); o.start(t); o.stop(t + len + .02); };
    const len = Math.ceil(audio.sampleRate * .2), nb = audio.createBuffer(1, len, audio.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;
    const hiss = (t, l, vol, hz) => { const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); s.buffer = nb; f.type = 'highpass'; f.frequency.value = hz; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + l); s.connect(f).connect(g).connect(mine); s.start(t); s.stop(t + l); };
    const bass = [55, 55, 82.4, 73.4, 65.4, 65.4, 98, 82.4], tune = [440, 523.3, 659.3, 587.3, 523.3, 659.3, 784, 659.3];
    const fill = () => { if (bus !== mine) return; while (t0 + n * b / 2 < audio.currentTime + .6 && n * b / 2 < secs) { const t = t0 + n * b / 2, beat = n >> 1; if (n % 2 === 0) { hit(150, 45, t, .22, .9); if (beat % 2) hiss(t, .16, .32, 1500); if (beat >= 8) hit(bass[beat % 8] * 1.01, bass[beat % 8], t, b * .8, .34, 'triangle'); } hiss(t, .05, n % 2 ? .16 : .09, 7000); if (beat >= 8 && (n % 4 === 1 || n % 8 === 6)) hit(tune[(beat >> 1) % 8] * 1.005, tune[(beat >> 1) % 8], t, .2, .1, 'square'); n++; } setTimeout(fill, 180); }; fill();
  }

  /* ---------- dancing ---------- */
  function begin() {
    const v = $('dn-cam'); v.srcObject = stream; void v.play().catch(() => {}); body = null; bodyAt = 0; trail = []; const mine = run;
    navigator.wakeLock?.request('screen').then(l => { if (mine === run && phase === 'live') lock = l; else l.release(); }).catch(() => {});
    G = { at: 0, i: 0, best: 0, sum: 0, n: 0, combo: 0, top: 0, marks: [0, 0, 0, 0], parts: { left: 0, right: 0, arms: 0, legs: 0 }, move: 0, moveN: 0, wave: [], seen: 0, tried: 0, dancer: [], tick: 0, near: [0, 0], way: [0, 0] };
    me.got = (p, t) => { body = p ? smooth(p) : null; const now = performance.now(); if (p) bodyAt = now; if (G) { G.tried++; if (p) G.seen++; energy(now); } };
    if (S.mode === 'follow') G.plan = plan(S.song);
    if (online()) {
      yt = { at: 0, len: 0, state: -1 }; const f = $('dn-yt'), mine2 = run, hi = setInterval(() => { if (run !== mine2 || !$('dn-yt') || yt.len) return clearInterval(hi); f.contentWindow?.postMessage('{"event":"listening","id":"dn","channel":"widget"}', 'https://www.youtube-nocookie.com'); }, 400);
      if (share && other) { G.tab = document.createElement('video'); G.tab.muted = true; G.tab.playsInline = true; G.tab.srcObject = share; void G.tab.play().catch(() => {}); share.getVideoTracks()[0].onended = () => { if (G) G.tab = null; }; other.got = p => { const x = dirs(p, G.cut || 1.78, false); if (x && (x[4] || x[6])) { /* legs too, so a face in an advert is not scored */ G.dancer.push({ t: performance.now(), d: sides(x) }); if (G.dancer.length > 60) G.dancer.shift(); } }; }
    }
    if (S.mode === 'video' && file) { const o = $('dn-vid'); o.src = file; o.playsInline = true; other.got = p => { const x = dirs(p, o.videoWidth / o.videoHeight || 1, false); if (x) { G.dancer.push({ t: performance.now(), d: sides(x) }); if (G.dancer.length > 60) G.dancer.shift(); } }; o.onended = () => finish(); o.onerror = () => { if (phase !== 'live') return; leave(); phase = 'ready'; err = 'This video could not play here. Try an MP4 file.'; draw(); }; }
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  let soft = null;
  function smooth(p) { if (!soft || performance.now() - bodyAt > 500) soft = p.slice(); else for (let i = 0; i < 99; i++) soft[i] += (p[i] - soft[i]) * (i % 3 === 2 ? .5 : .62); return soft; }
  /* start only when the arms can be seen, so nobody misses the first moves while walking back */
  function go(now) {
    G.at = now; tip('');
    if (S.mode === 'follow') { const p = G.plan, lead = .15; G.at = now + lead * 1000; G.total = p.moves[p.moves.length - 1].at + p.step; if (audio) music(p.bpm, G.total, audio.currentTime + lead); }
    if (online()) { tell('setPlaybackRate', +S.speed || 1); tell('seekTo', 0, true); tell('playVideo'); }
    if (S.mode === 'video' && file) { const o = $('dn-vid'); o.currentTime = 0; void o.play().catch(() => { o.muted = true; void o.play().catch(() => {}); }); }
  }
  const tip = t => { const e = $('dn-tip'); if (e && e.textContent !== t) { e.textContent = t; e.hidden = !t; } };
  function say(s, late) { const [w, k] = WORD(s), e = $('dn-word'); G.marks[k]++; G.sum += s; G.n++; if (k >= 2) { G.combo++; G.top = Math.max(G.top, G.combo); } else G.combo = 0; if (!e) return; e.textContent = w; e.dataset.k = k; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); if (S.mode !== 'free') $('dn-score').innerHTML = `<b>${Math.round(G.sum / G.n * 100)}%</b>${G.combo > 1 ? `<span>${G.combo} in a row</span>` : ''}`; }

  /* only the part of the shared tab where the video is */
  function feedTab(now) {
    const v = G.tab, F = other; if (!v || !F || F.busy || v.readyState < 2 || !v.videoWidth || F.time === v.currentTime) return; const r = $('dn-yt').getBoundingClientRect(), k = v.videoWidth / innerWidth, x = Math.max(0, r.left * k), y = Math.max(0, r.top * k), w = Math.min(v.videoWidth - x, r.width * k), h = Math.min(v.videoHeight - y, r.height * k); if (w < 60 || h < 60) return;
    F.busy = true; F.time = v.currentTime; G.cut = w / h; const s = Math.min(1, 640 / Math.max(w, h)); createImageBitmap(v, x, y, w, h, { resizeWidth: Math.round(w * s), resizeHeight: Math.round(h * s) }).then(img => { F.last = Math.max(F.last + 1, Math.round(now)); F.w.postMessage({ img, t: F.last }, [img]); }, () => { F.busy = false; });
  }
  function loop() {
    if (!here() || phase !== 'live') { off(); return; } raf = requestAnimationFrame(loop); const now = performance.now(), v = $('dn-cam'), cv = $('dn-cv'); if (!cv) return;
    if (v.readyState >= 2 && !v.paused) feed(me, v, now); else if (v.paused) void v.play().catch(() => {});
    paint(cv, v); const ratio = v.videoWidth / v.videoHeight || 1.33, d = now - bodyAt < 500 ? dirs(body, ratio, mirror) : null;
    if (!G.at) { G.ok = d ? (G.ok || now) : 0; tip(d ? 'Got you. Get ready…' : bodyAt ? 'Step back so I can see both arms' : 'Finding you…'); if (d && now - G.ok > 900) go(now); return; }
    const t = (now - G.at) / 1000; tip(d || now - bodyAt < 1500 ? '' : 'Step back so I can see both arms');
    if (S.mode === 'follow') {
      const l = G.plan.moves, m = l[G.i]; if (!m) { if (t > G.total - G.plan.step + .8) finish(); return; }
      const lead = m.at - t; if (G.shown !== G.i) { G.shown = G.i; $('dn-now').innerHTML = figure(m) + `<b>${m.name}</b>`; $('dn-next').innerHTML = l[G.i + 1] ? `<span>Next</span>${figure(l[G.i + 1])}` : ''; }
      $('dn-now').style.setProperty('--near', Math.max(0, Math.min(1, 1 - lead / G.plan.step)).toFixed(3)); if (lead < .3) G.best = Math.max(G.best, match(d, want(m)));
      if (t > m.at + Math.min(.6, G.plan.step * .45)) { say(G.best); G.best = 0; G.i++; } $('dn-bar').style.width = Math.min(100, t / G.total * 100) + '%';
      if (t < 0) return; const c = Math.ceil(l[0].at - t); if (G.i === 0 && c > 0 && c <= 3 && G.c !== c) { G.c = c; const e = $('dn-word'); e.textContent = c; e.dataset.k = ''; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
    } else if (online() && !G.tab) {
      if (yt.len) $('dn-bar').style.width = yt.at / yt.len * 100 + '%'; if (t > 7 && !yt.at && ![1, 3].includes(yt.state)) tip('Press play on the video'); const e = Math.round(level()); if (t - G.tick > 1.5 && yt.state === 1) { G.tick = t; const w = $('dn-word'); w.dataset.k = e > 45 ? 3 : 2; w.textContent = e > 75 ? 'On fire' : e > 45 ? 'Big moves' : e > 15 ? 'Keep going' : ''; }
    } else if (S.mode === 'video') {
      const o = $('dn-vid'); if (o) { feed(other, o, now); if (o.duration) $('dn-bar').style.width = o.currentTime / o.duration * 100 + '%'; } else { feedTab(now); if (yt.len) $('dn-bar').style.width = yt.at / yt.len * 100 + '%'; if (yt.state !== 1) { if (t > 7 && !yt.at && yt.state !== 3) tip('Press play on the video'); G.dancer = []; return; } }
      /* people copy a little late, so compare with where the dancer was in the last 0.7 seconds */
      if (d) for (const x of G.dancer) if (now - x.t < 700) x.d.forEach((y, i) => { G.near[i] = Math.max(G.near[i], match(d, y)); }); if (t - G.tick > 1.2 && G.dancer.some(x => now - x.t < 900)) { G.tick = t; G.near.forEach((y, i) => { G.way[i] += y; }); say(G.near[G.way[1] > G.way[0] ? 1 : 0]); G.near = [0, 0]; }
    } else { $('dn-score').innerHTML = `<b>${time(t)}</b>`; const e = Math.round(level()); $('dn-bar').style.width = e + '%'; if (t - G.tick > 1) { G.tick = t; const w = $('dn-word'); w.dataset.k = e > 60 ? 3 : e > 30 ? 2 : 1; w.textContent = e > 75 ? 'On fire' : e > 45 ? 'Big moves' : e > 15 ? 'Keep going' : ''; } }
  }
  /* how much each joint moved since the last look, measured in body sizes, so near or far does not matter */
  const PARTS = [[15, 'left', 'arms'], [16, 'right', 'arms'], [13, 'left', 'arms'], [14, 'right', 'arms'], [27, 'left', 'legs'], [28, 'right', 'legs'], [25, 'left', 'legs'], [26, 'right', 'legs']]; let was = null;
  function energy(now) {
    const p = body; if (!p) { was = null; return; } const big = Math.hypot((p[33] + p[36] - p[69] - p[72]) / 2, (p[34] + p[37] - p[70] - p[73]) / 2) || .3; let e = 0;
    if (was && now - was.t < 400 && now > was.t) { const dt = (now - was.t) / 1000; for (const [j, side, part] of PARTS) { if (p[j * 3 + 2] < .5 || was.p[j * 3 + 2] < .5) continue; const s = Math.min(9, Math.hypot(p[j * 3] - was.p[j * 3], p[j * 3 + 1] - was.p[j * 3 + 1]) / big / dt); if (s < .12) continue; e += s; if (G.at) { G.parts[side] += s * dt; G.parts[part] += s * dt; } } if (G.at) { G.move += e * dt; G.moveN += dt; G.wave.push([now, e]); if (G.wave.length > 1500) G.wave.shift(); } }
    was = { t: now, p: p.slice() };
  }
  const level = (l = G.wave.filter(x => performance.now() - x[0] < 2500)) => l.length ? Math.min(100, l.reduce((a, x) => a + x[1], 0) / l.length * 7) : 0;
  /* the speed you move at: the time after which the movement repeats best */
  function tempo() {
    const w = G.wave; if (w.length < 60) return 0; const t0 = w[0][0], n = Math.floor((w[w.length - 1][0] - t0) / 50); if (n < 120) return 0; const a = new Float32Array(n); let k = 0; for (let i = 0; i < n; i++) { while (k < w.length - 1 && w[k + 1][0] <= t0 + i * 50) k++; a[i] = w[k][1]; }
    const avg = a.reduce((x, y) => x + y, 0) / n; let bestL = 0, top = 0, zero = 0; for (let i = 0; i < n; i++) zero += (a[i] - avg) ** 2; for (let l = 7; l <= 20; l++) { let c = 0; for (let i = l; i < n; i++) c += (a[i] - avg) * (a[i - l] - avg); if (c > top) { top = c; bestL = l; } } return zero && top / zero > .18 ? Math.round(60000 / (bestL * 50) / 2) * 2 : 0;
  }
  function paint(cv, v) {
    const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(1.5, devicePixelRatio || 1); if (!w || v.readyState < 2) return; if (cv.width !== Math.round(w * k)) { cv.width = Math.round(w * k); } if (cv.height !== Math.round(h * k)) cv.height = Math.round(h * k);
    const c = cv.getContext('2d'), W = cv.width, H = cv.height, s = Math.max(W / v.videoWidth, H / v.videoHeight), dw = v.videoWidth * s, dh = v.videoHeight * s, ox = (W - dw) / 2, oy = (H - dh) / 2; c.setTransform(-1, 0, 0, 1, W, 0); c.drawImage(v, ox, oy, dw, dh);
    if (body && performance.now() - bodyAt < 400) { const at = i => [body[i * 3] * dw + ox, body[i * 3 + 1] * dh + oy], ok = i => body[i * 3 + 2] > .5; c.lineCap = c.lineJoin = 'round'; for (const [col, wide] of [['rgba(0,0,0,.45)', 11], ['#f5b82e', 6]]) { c.strokeStyle = col; c.lineWidth = wide * k; c.beginPath(); for (const [a, b] of [[11, 12], [11, 23], [12, 24], [23, 24], ...BONES.map(x => [x[2], x[3]])]) if (ok(a) && ok(b)) { c.moveTo(...at(a)); c.lineTo(...at(b)); } c.stroke(); } }
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
  function finish() {
    if (phase !== 'live') return; const g = G, t = g.at ? Math.max(0, (performance.now() - g.at) / 1000) : 0, follow = online() && G.n < 4, free = S.mode === 'free' || follow, vid = online() ? { id: pickd.id, t: pickd.t.slice(0, 80) } : null, why = note || (G.tab ? 'The dancer was hard to see, so there is no score. One dancer in full view works best.' : ''); note = ''; off(); clearInterval(guard); guard = 0;
    if (!g.at || t < 4 || (!free && !g.n)) { phase = 'ready'; run++; draw(); return; }
    const p = free ? Math.round(g.moveN ? Math.min(100, g.move / g.moveN * 7) : 0) : Math.round(g.sum / g.n * 100), b = tempo(), a = g.parts, pc = (x, y) => Math.round(x / ((x + y) || 1) * 100), old = best();
    g.end = { free, p, t, note: follow && why ? why : !free && old && p > old ? `New best. It was ${old}%.` : a.left + a.right > 2 && Math.abs(pc(a.left, a.right) - 50) > 12 ? `Your ${a.left > a.right ? 'left' : 'right'} side does more. Try to use both.` : '', rows: free ? [['Time', time(t)], b ? ['Your speed', b + ' a minute'] : null, ['Arms and legs', `${pc(a.arms, a.legs)}% and ${100 - pc(a.arms, a.legs)}%`], ['Left and right', `${pc(a.left, a.right)}% and ${100 - pc(a.left, a.right)}%`]].filter(Boolean) : [['Perfect', g.marks[3]], ['Good', g.marks[2]], ['Almost', g.marks[1]], ['Missed', g.marks[0]], ['Longest run', g.top]] };
    S.log = [{ at: Date.now(), m: S.mode, ...(vid ? { v: vid } : {}), ...(follow ? { f: 1 } : {}), ...(S.mode === 'follow' ? { s: S.song } : {}), p, t: Math.round(t) }, ...S.log].slice(0, 60); keep(); run++; phase = 'done'; draw(); document.querySelector('[data-dn=start]')?.focus({ preventScroll: true });
  }
  function tap(e) {
    const b = e.target.closest('[data-dn]'), i = e.target.closest('input[data-on]'); if (i) { if (i.dataset.on === 'score') { S.score = i.checked; keep(); draw(); $('dance').querySelector('[data-on=score]')?.focus({ preventScroll: true }); return; } S.beat = i.checked; keep(); return; } if (!b) return; const k = b.dataset.dn, v = b.dataset.v;
    if (k === 'mode') { S.mode = v; keep(); phase = 'ready'; err = ''; draw(); document.querySelector('#dance [role=tab][aria-selected=true]')?.focus({ preventScroll: true }); }
    else if (k === 'song') { S.song = v; keep(); draw(); document.querySelector(`#dance [data-dn=song][data-v=${v}]`)?.focus({ preventScroll: true }); }
    else if (k === 'speed') { S.speed = +v; keep(); draw(); document.querySelector(`#dance [data-dn=speed][data-v="${v}"]`)?.focus({ preventScroll: true }); }
    else if (k === 'quick') void search(v); else if (k === 'vid') { const x = (list || []).map(ofList).find(y => y.id === v) || Object.values(rows || {}).flat().find(y => y.id === v) || S.log.find(y => y.v?.id === v)?.v; if (x) void choose({ a: '', ...x }); }
    else if (k === 'other') { if (file) URL.revokeObjectURL(file); file = ''; pickd = null; phase = 'ready'; draw(); } else if (k === 'back10') tell('seekTo', Math.max(0, yt.at - 10), true);
    else if (k === 'rate') { const l = [.5, .75, 1]; S.speed = l[(l.indexOf(+S.speed || 1) + 1) % 3]; keep(); tell('setPlaybackRate', S.speed); b.textContent = `${S.speed}×`; b.setAttribute('aria-label', `Speed ${S.speed}`); }
    else if (k === 'start') void start(); else if (k === 'back') { phase = 'ready'; draw(); } else if (k === 'pick') $('dn-file').click(); else if (k === 'music') { if (window.aiBridge?.find) aiBridge.find('music')?.go(); }
    else if (k === 'stop') { if (S.mode === 'free' || online() && G?.at && performance.now() - G.at > 4000) finish(); else { const n = G?.n || 0; if (n >= 4) finish(); else { leave(); phase = 'ready'; draw(); } } }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && phase === 'live' && here()) { if (S.mode === 'free') return; leave(); phase = 'ready'; err = 'Stopped because you left the page.'; draw(); } });
  window.danceMount = () => { if (typeof setAppView === 'function') setAppView('dance'); warm(); if (phase === 'live' || phase === 'load') leave(); if (phase !== 'done') phase = 'ready'; err = ''; draw(); };
  /* changed on your other device or in another tab: read it again, so this page never saves an old copy over it */
  addEventListener('lil-sync', e => { if (!e.detail.includes(KEY)) return; const l = read().log; if (Array.isArray(l)) S.log = l; });
  addEventListener('lil-sync-draw', e => { if (e.detail.view === 'dance' && e.detail.keys.includes(KEY) && phase === 'ready') draw(); });
})();
