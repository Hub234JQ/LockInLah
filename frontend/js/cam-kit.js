/* LockInLah - camera kit shared by the three tabs of the Anime Cam page (Anime Jutsu, Fog Mirror, Anime Character).
   Part 1: the page around the camera (tabs, buttons, start/stop, photo).  Part 2: hand, face and person finding.
   Part 3: picture effects drawn by the graphics chip. Everything runs on the device; the video is never sent anywhere. */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const svg = d => `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    cam: svg('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.4"/>'),
    full: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    flip: svg('<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8M20 4v4h-4M20 12a8 8 0 0 1-13.7 5.6L4 16M4 20v-4h4"/>'),
    sound: svg('<path d="M5 9h3l4-4v14l-4-4H5zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>'),
    quiet: svg('<path d="M5 9h3l4-4v14l-4-4H5zM16 10l5 5M21 10l-5 5"/>'),
    mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
    undo: svg('<path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>'),
    spark: svg('<path d="M12 3c.8 5.2 3 7.600 9 9-6 1.400-8.200 3.800-9 9-.8-5.200-3-7.600-9-9 6-1.400 8.200-3.800 9-9z"/>')
  };

  /* ---------- 1. Page and camera ---------- */
  const CAM = { on: false, starting: false, facing: 'user', mirror: true, fps: 0, err: '', hands: [], faces: [], bodies: [], def: null };
  const FIT = { dw: 1, dh: 1, ox: 0, oy: 0 };
  let stream = null, rafId = 0, frames = 0, stamp = 0, wantPhoto = false, uses = {}, drawnAt = 0, shape = '';

  const canOpen = v => window.canAccessView?.(v) !== false;
  const TABS = [['jutsu', 'Anime Jutsu', 'jutsu'], ['fog', 'Fog Mirror', 'fog'], ['face', 'Anime Character', 'jutsu'], ['swords', 'Sword Rain', 'jutsu']];
  const openTab = id => id === 'swords' ? window.swordRainPage() : id === 'fog' ? window.fogMirrorPage() : id === 'face' ? window.animeFacePage() : window.jutsuPage('jutsu');
  /* the card on the Fun page goes back to the tab used last */
  function lastTab() { const id = localStorage.getItem('amlq-cam-tab'), t = TABS.find(x => x[0] === id); return t && id !== 'jutsu' && canOpen(t[2]) ? id : ''; }

  /* def: {tab, view, start:{title,text}, needs(), uses(), hold, still, dock(), under(), bind(root), started(), frame(ctx,info), stop()} */
  function render(def) {
    if (typeof setAppView === 'function') setAppView(def.view); else if (typeof window.VIEW !== 'undefined') window.VIEW = def.view;
    const root = $('app'); if (!root) return;
    const before = CAM.def; if (before && before !== def) before.stop?.();
    if (CAM.def !== def) CAM.err = ''; /* a message from another tab does not follow */
    CAM.def = def; shape = ''; try { localStorage.setItem('amlq-cam-tab', def.tab); } catch {}
    if (!$('cam-stage')) {
      root.innerHTML = `<div class="gm-page cam-game-page" id="cam-page">
        <header class="dashboard-head gm-head cam-head">
          <button type="button" class="backbtn" id="cam-back" data-a="games" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <h2>Anime Cam</h2>
          <div class="project-strip cam-tabs" role="tablist" aria-label="Camera page" id="cam-tabs"></div>
        </header>
        <div id="cam-stage" class="cam-stage">
          <video id="cam-video" class="cam-video" playsinline muted aria-hidden="true" tabindex="-1"></video>
          <canvas id="cam-canvas"></canvas>
          <div id="cam-hud" class="cam-hud-pill" role="status" hidden></div>
          <div class="cam-corner">
            <button type="button" class="cam-round" id="cam-photo" title="Take a photo" aria-label="Take a photo">${ICON.cam}</button>
            <button type="button" class="cam-round" id="cam-full" title="Full screen" aria-label="Full screen">${ICON.full}</button>
          </div>
          <div id="cam-start" class="cam-start"></div>
          <div id="cam-hint" class="cam-hint" hidden></div>
          <div class="cam-dock" id="cam-dock"></div>
        </div>
        <p class="cam-err" id="cam-err" role="alert" hidden></p>
        <div id="cam-under"></div>
      </div>`;
      $('cam-back').addEventListener('click', stop);
      $('cam-photo').addEventListener('click', () => { wantPhoto = true; });
      $('cam-full').addEventListener('click', () => {
        const s = $('cam-stage'); if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
        else if (s.requestFullscreen) s.requestFullscreen().catch(() => {}); else s.classList.toggle('fill'); // iPhones cannot make a part of the page full screen
      });
      if (CAM.on && stream) { $('cam-video').srcObject = stream; $('cam-video').play().catch(() => {}); }
    }
    $('cam-tabs').innerHTML = TABS.filter(t => canOpen(t[2])).map(([id, name]) => `<button type="button" class="chip${def.tab === id ? ' on' : ''}" role="tab" aria-selected="${def.tab === id}" data-cam-tab="${id}">${name}</button>`).join('');
    $('cam-tabs').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { const id = b.dataset.camTab; if (id === CAM.def?.tab) return; openTab(id); $('cam-tabs')?.querySelector(`[data-cam-tab="${id}"]`)?.focus({ preventScroll: true }); }));
    update(); loop0(); if (CAM.on) void need(def.needs());
    /* on a laptop, get the finders ready while you read the page, so the camera reacts at once */
    else if (matchMedia('(pointer:fine)').matches && !navigator.connection?.saveData) setTimeout(() => { if (CAM.def === def && $('cam-stage')) { clearTimeout(freeing); void need(def.needs()); } }, 500);
    if (def.effects) setTimeout(() => { if (CAM.def === def) fx.warm(def.effects); }, 60);
  }

  function update() {
    const def = CAM.def; if (!def || !$('cam-stage')) return;
    const had = document.activeElement?.id; shape = '';
    $('cam-stage').dataset.tab = def.tab;
    $('cam-start').hidden = CAM.on || !!def.demo?.();
    $('cam-start').innerHTML = `<div><b>${esc(def.start.title)}</b><p>${esc(def.start.text)}</p><button type="button" class="btn" id="cam-go">${CAM.starting ? 'Starting…' : 'Start camera'}</button><small id="cam-wait"></small></div>`;
    $('cam-go').addEventListener('click', () => start());
    $('cam-dock').innerHTML = `${def.dock()}<button type="button" class="chip cam-ico" id="cam-flip" title="Switch camera" aria-label="Switch camera">${ICON.flip}</button>${CAM.on ? '<button type="button" class="chip" id="cam-stop">Stop</button>' : ''}`;
    $('cam-flip').addEventListener('click', () => { CAM.facing = CAM.facing === 'user' ? 'environment' : 'user'; CAM.mirror = CAM.facing === 'user'; if (CAM.on) void start(true); });
    $('cam-stop')?.addEventListener('click', () => { stop(); update(); loop0(); });
    $('cam-under').innerHTML = def.under?.() || '';
    $('cam-err').textContent = CAM.err; $('cam-err').hidden = !CAM.err;
    def.bind?.($('cam-page')); if (had && document.activeElement?.id !== had) $(had)?.focus({ preventScroll: true });
    hud();
  }

  function hud() {
    const h = $('cam-hud'), def = CAM.def, w = $('cam-wait'); if (w) w.textContent = AI.loading && CAM.starting ? 'Getting ready. The first time takes a few seconds.' : ''; if (!h || !def) return;
    h.hidden = !CAM.on;
    const load = AI.loading ? 'getting ready…' : AI.err ? 'hand finding off' : '';
    h.textContent = [def.status?.() || '', load, CAM.fps + ' FPS'].filter(Boolean).join('  ');
  }
  let notice = ''; // a message about the camera itself comes before the tips of a tab
  function hint(text) { const h = $('cam-hint'); text = notice || text; if (h && h.textContent !== text) h.textContent = text; if (h) h.hidden = !text; }

  function stop() {
    cancelAnimationFrame(rafId); rafId = 0; ask++;
    if (stream) { const old = stream; stream = null; try { old.getTracks().forEach(t => t.stop()); } catch {} }
    CAM.on = false; CAM.starting = false; CAM.fps = 0; notice = ''; tries = 0; forget(); awake(false); $('cam-stage')?.classList.remove('fill');
    clearTimeout(freeing); freeing = setTimeout(free, 30000);
    CAM.def?.stop?.();
  }

  let ask = 0, tries = 0, freeing = 0;
  /* again: the camera is only being switched or brought back, so the tab carries on where it was */
  async function start(again = false) {
    const mine = ++ask; CAM.err = ''; if (!again) { CAM.starting = true; update(); }
    clearTimeout(freeing);
    try {
      const got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: CAM.facing, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } }, audio: false });
      if (mine !== ask || !$('cam-stage')) { got.getTracks().forEach(t => t.stop()); return; } // the page was left while the camera was starting
      const old = stream; stream = got; if (old) old.getTracks().forEach(t => t.stop());
      const track = got.getVideoTracks()[0];
      try { if (track.getCapabilities?.().focusMode?.includes('continuous')) void track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {}); } catch {}
      track.addEventListener('ended', () => { if (stream === got) void bringBack(); });
      track.addEventListener('mute', () => { if (stream === got) notice = 'Another app is using the camera. It comes back by itself.'; });
      track.addEventListener('unmute', () => { if (stream === got) notice = ''; });
      CAM.on = true; CAM.starting = false; notice = ''; forget(); newAt = performance.now();
      const v = $('cam-video'); v.srcObject = stream; watch(v); await v.play().catch(() => {});
      if (!$('cam-stage')) { stop(); return; }
      update(); loop0(); awake(true); if (!again) CAM.def.started?.(); void need(CAM.def.needs());
    } catch (e) {
      if (mine !== ask || !$('cam-stage')) return;
      if (again && CAM.on && stream) { void bringBack(); return; }
      CAM.on = false; CAM.starting = false; notice = '';
      CAM.err = /denied|NotAllowed/i.test(e?.name + e?.message) ? 'The camera is blocked. Allow it in the address bar, then press Start camera again.' : 'No camera could be started. ' + (CAM.def.noCam || 'Check that no other app is using it.');
      update();
    }
  }
  /* the camera went away (unplugged, laptop woke up, another app took it): try again a few times before giving up */
  function bringBack() {
    if (!CAM.on) return; notice = 'The camera stopped. Starting it again…';
    if (tries < 4) { const mine = ask; setTimeout(() => { if (CAM.on && mine === ask) void start(true); }, 500 + 900 * tries++); return; }
    stop(); CAM.err = 'The camera stopped. Check that no other app is using it, then press Start camera.'; update(); loop0();
  }
  /* keep the screen on while the camera is used */
  let lock = null;
  async function awake(on) { try { if (!on) { const l = lock; lock = null; await l?.release(); } else if (!lock || lock.released) lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; } }
  document.addEventListener('visibilitychange', () => { if (document.hidden || !CAM.on) return; newAt = performance.now(); void awake(true); const v = $('cam-video'); if (v?.paused) v.play().catch(() => {}); });

  /* a point from the hand or face finder (0 to 1) to a place on the canvas */
  const toPx = p => ({ x: (CAM.mirror ? 1 - p.x : p.x) * FIT.dw + FIT.ox, y: p.y * FIT.dh + FIT.oy });

  /* ---------- camera pictures. The last few are kept, so each one can be shown together with the points found in it ---------- */
  const tracks = { hands: [], faces: [], body: [] }, ring = []; let head = -1, count = 0, shown = 0, delay = 0, newAt = 0, lastTime = -1, calls = 0, usedCalls = 0, callAt = 0, slowSince = 0, slowSaid = false, came = 0;
  function watch(v) { if (!v.requestVideoFrameCallback || v.watched) return; v.watched = true; const on = () => { calls++; callAt = performance.now(); if (v.isConnected) v.requestVideoFrameCallback(on); }; v.requestVideoFrameCallback(on); }
  function isNew(v, now) {
    if (now - callAt < 700) { lastTime = v.currentTime; if (calls === usedCalls) return false; usedCalls = calls; return true; }
    if (v.currentTime === lastTime) return false; lastTime = v.currentTime; return true;
  }
  function keepPicture(v, now) {
    const w = v.videoWidth, h = v.videoHeight; head = (head + 1) % 8; let r = ring[head];
    if (!r || r.c.width !== w || r.c.height !== h) { const c = document.createElement('canvas'); c.width = c.videoWidth = w; c.height = c.videoHeight = h; r = ring[head] = { c, x: c.getContext('2d', { alpha: false }) }; }
    r.x.drawImage(v, 0, 0, w, h); r.t = now; r.n = ++count; if (tiny || typeof OffscreenCanvas === 'function') shrinkFrom(v, w, h); if (uses.hands === 1 && tiny) carry(r); return r;
  }

  /* Between two finds, and when a quick move blurs a hand so much that the finder misses it, each hand is followed by its colours:
     look for the same small patch of palm near the place it was in the picture before, rejecting flat walls and clamping drift so it never leaves the hand. */
  const GW = 96, GH = 72, grid = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(GW, GH).getContext('2d', { alpha: false, willReadFrequently: true }) : null;
  const moved = (k, from, to) => { let x = 0, y = 0; for (const f of k.flow) if (f.t > from + 1 && f.t <= to + 1) { x += f.x; y += f.y; } return { x, y }; };
  function carry(r) {
    if (!grid) return; grid.drawImage(tiny, 0, 0, GW, GH); r.s = grid.getImageData(0, 0, GW, GH).data;
    const old = ring[(head + 7) % 8]; if (!old?.s || old.n !== r.n - 1) return; const A = old.s, B = r.s;
    for (const k of tracks.hands) {
      const z = k.s[k.s.length - 1]; if (r.t - z.t > 360) continue; const m = moved(k, z.t, r.t), p = z.p, span = Math.max(.05, Math.hypot(p[0] - p[18], p[1] - p[19]));
      if (Math.hypot(m.x, m.y) > span * 1.15) { k.flow.push({ t: r.t, x: 0, y: 0, ok: false }); if (k.flow.length > 24) k.flow.shift(); continue; }
      const cx = Math.round(((p[0] + p[18] * 2) / 3 + m.x) * GW), cy = Math.round(((p[1] + p[19] * 2) / 3 + m.y) * GH);
      const q = Math.max(2, Math.min(6, Math.round(Math.hypot((p[0] - p[18]) * GW, (p[1] - p[19]) * GH) * .42))), last = k.flow[k.flow.length - 1], gx = last?.ok ? last.x * GW : 0, gy = last?.ok ? last.y * GH : 0;
      if (cx < q || cy < q || cx >= GW - q || cy >= GH - q) { k.flow.push({ t: r.t, x: 0, y: 0, ok: false }); continue; }
      const cost = (dx, dy) => { const x = cx + dx, y = cy + dy; if (x < q || y < q || x >= GW - q || y >= GH - q) return 1e9; let c = 0; for (let j = -q; j <= q; j++) { let a = ((cy + j) * GW + cx - q) * 4, b = ((y + j) * GW + x - q) * 4; for (let i = -q; i <= q; i++, a += 4, b += 4) c += Math.abs(A[a] - B[b]) + Math.abs(A[a + 1] - B[b + 1]) + Math.abs(A[a + 2] - B[b + 2]); } return c / ((2 * q + 1) ** 2 * 3) + Math.hypot(dx - gx, dy - gy) * .16 + Math.hypot(dx, dy) * .12; };
      let best = 1e9, bx = 0, by = 0, bright = 0, lo = 255, hi = 0, cnt = 0;
      for (let j = -q; j <= q; j += 2) for (let i = -q; i <= q; i += 2) { const g = A[((cy + j) * GW + cx + i) * 4 + 1]; bright += g; if (g < lo) lo = g; if (g > hi) hi = g; cnt++; }
      bright /= Math.max(1, cnt);
      if (hi - lo < 10) { k.flow.push({ t: r.t, x: 0, y: 0, ok: false }); if (k.flow.length > 24) k.flow.shift(); continue; } // flat wall/shirt: do not latch on
      for (let dy = -14; dy <= 14; dy += 2) for (let dx = -16; dx <= 16; dx += 2) { const c = cost(dx, dy); if (c < best) { best = c; bx = dx; by = dy; } }
      for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].map(([a, b]) => [bx + a, by + b])) { const c = cost(dx, dy); if (c < best) { best = c; bx = dx; by = dy; } }
      const fine = (a, b, c) => { const d = a + c - 2 * b; return d > 1e-6 && a < 1e8 && c < 1e8 ? Math.max(-.5, Math.min(.5, (a - c) / d / 2)) : 0; };
      k.flow.push({ t: r.t, x: (bx + fine(cost(bx - 1, by), best, cost(bx + 1, by))) / GW, y: (by + fine(cost(bx, by - 1), best, cost(bx, by + 1))) / GH, ok: best < 5.5 + bright * .11 }); if (k.flow.length > 24) k.flow.shift();
    }
  }
  function pickPicture(now) {
    let best = null, first = null;
    for (const r of ring) { if (!r?.n) continue; if (r.t <= now - delay + 3 && (!best || r.n > best.n)) best = r; if (r.n === shown) first = r; }
    best ||= first || ring.reduce((a, r) => r?.n && (!a || r.n < a.n) ? r : a, null);
    return best && first && best.n < shown ? first : best; // never step back in time
  }
  function forget() { ring.forEach(r => { r.n = 0; }); head = -1; shown = 0; lastTime = -1; CAM.hands = []; CAM.faces = []; CAM.bodies = []; tracks.hands.length = tracks.faces.length = tracks.body.length = 0; masks.length = 0; now0 = null; for (const k in finders) finders[k].n = 0; }

  function loop0() { cancelAnimationFrame(rafId); stamp = performance.now(); frames = came = 0; shape = ''; rafId = requestAnimationFrame(loop); }
  let now0 = null; // the picture on screen
  function loop() {
    const cv = $('cam-canvas'), def = CAM.def;
    if (!cv || !def) { stop(); return; }
    rafId = requestAnimationFrame(loop);
    const vid = $('cam-video'), now = performance.now(); let dpr = Math.min(2, window.devicePixelRatio || 1);
    uses = CAM.on ? def.uses?.() || Object.fromEntries(def.needs().map(k => [k, 1])) : {};
    if (CAM.on && vid.readyState >= 2 && vid.videoWidth > 0 && isNew(vid, now)) { newAt = now; came++; keepPicture(vid, now); for (const k in uses) feed(k, uses[k]); }
    else if (CAM.on && now - newAt > 2500) { newAt = now - 1500; if (vid.paused || vid.readyState < 2) vid.play().catch(() => {}); if (++loop.stuck >= 4) { loop.stuck = 0; bringBack(); } } // no new picture for a while
    if (now - newAt < 100) { loop.stuck = 0; if (tries && now - stamp > 400) tries = Math.max(0, tries - .02); }
    if (now - stamp > 500) { const s = (now - stamp) / 1000; CAM.fps = Math.round(frames / s); tellSlow(came / s, now); frames = came = 0; stamp = now; hud(); }

    const pic = CAM.on ? pickPicture(now) : null, live = !!pic, fresh = live && pic.n !== shown, key = `${cv.clientWidth}x${cv.clientHeight}|${def.tab}|${live}`;
    /* draw only when there is something new to show: this leaves the graphics chip free for finding hands */
    if (!wantPhoto && key === shape && ((typeof def.still === 'function' ? def.still() : def.still) ? live ? !fresh : now - drawnAt < 250 : live ? !fresh && now - drawnAt < 31 : now - drawnAt < 13)) return;
    shape = key; drawnAt = now;
    if (live) dpr = Math.min(dpr, Math.max(1, 1920 / Math.max(cv.clientWidth || 720, cv.clientHeight || 450))); // stay crisp on high-DPI phones without wasting GPU above 1080p
    const cw = Math.round((cv.clientWidth || 720) * dpr), ch = Math.round((cv.clientHeight || 450) * dpr); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    const vw = live ? pic.c.width : cw, vh = live ? pic.c.height : ch, s = Math.max(cw / vw, ch / vh); FIT.dw = vw * s; FIT.dh = vh * s; FIT.ox = (cw - FIT.dw) / 2; FIT.oy = (ch - FIT.dh) / 2;
    if (fresh) { shown = pic.n; now0 = pic; frames++; setDelay(); CAM.hands = uses.hands ? seen('hands', pic.t, def.hold?.hands ?? 180) : []; CAM.faces = uses.faces ? seen('faces', pic.t, def.hold?.faces ?? 400) : []; CAM.bodies = uses.body ? seen('body', pic.t, def.hold?.body ?? 400) : []; }
    const ctx = cv.getContext('2d'), photo = wantPhoto; wantPhoto = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    try { def.frame(ctx, { cw, ch, dpr, now, t: now / 1000, vid: live ? pic.c : vid, live, fresh, photo }); }
    catch (e) { if (!loop.said) { loop.said = 1; console.error('Anime Cam', e); } }
    if (notice) hint('');
    if (photo) { const a = document.createElement('a'); a.download = `anime-cam-${def.tab}-${Date.now()}.png`; a.href = cv.toDataURL('image/png'); a.click(); shape = ''; }
  }
  loop.stuck = 0;
  /* a webcam slows down by itself in a dark room, which no code can fix, so say it once */
  function tellSlow(rate, now) {
    if (!CAM.on || rate >= 20 || rate < 3) { slowSince = 0; if (notice.startsWith('Your camera gives')) notice = ''; return; }
    slowSince ||= now; if (!slowSaid && now - slowSince > 4000) { slowSaid = true; const text = notice = `Your camera gives only ${Math.round(rate)} pictures a second. More light makes it smoother.`; setTimeout(() => { if (notice === text) notice = ''; }, 6000); }
  }
  /* the plain camera picture, or any picture in camera shape, placed the way the screen shows it */
  function drawVideo(ctx, cw, src) {
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; if (CAM.mirror) { ctx.translate(cw, 0); ctx.scale(-1, 1); }
    ctx.drawImage(src, FIT.ox, FIT.oy, FIT.dw, FIT.dh); ctx.restore();
  }

  /* ---------- 2. Finding hands, faces and the person ----------
     Each finder works in its own background worker, so the picture never waits for it. Pictures are shown a few hundredths
     of a second late, together with the points found in that same picture, so nothing slides about. */
  const AI = { hands: false, faces: false, body: false, person: false, loading: 0, err: '' }, finders = {}, asked = {};
  const CHIP_KEY = 'amlq-cam-chip', chips = Object.assign({ hands: 'GPU', faces: 'CPU', body: 'GPU', person: 'CPU' }, (() => { try { return JSON.parse(localStorage.getItem(CHIP_KEY)) || {}; } catch { return {}; } })());

  /* runs inside the workers (or on the page in old browsers), so it cannot use anything from outside itself */
  async function finderCore(kind, chip) {
    const LIB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14', V = await import(LIB + '/+esm'), F = await V.FilesetResolver.forVisionTasks(LIB + '/wasm');
    const opt = (path, more) => ({ baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/' + path, delegate: chip }, runningMode: 'VIDEO', ...more });
    const flat = lm => { const a = new Float32Array(lm.length * 2); lm.forEach((p, i) => { a[i * 2] = p.x; a[i * 2 + 1] = p.y; }); return a; };
    const pad = (w, h) => typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
    if (kind === 'hands') {
      const sure = (find, keep) => ({ minHandDetectionConfidence: find, minHandPresenceConfidence: keep, minTrackingConfidence: keep });
      const make = n => V.HandLandmarker.createFromOptions(F, opt('hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', { numHands: n, ...sure(.01, .01) })), both = await make(2), one = await make(1);
      /* the first hand is slow to find, because the graphics chip has to be prepared. So let it "find" one in random colours before the camera starts */
      for (const m of [both, one]) { try { const c = pad(320, 240), x = c.getContext('2d'); for (let n = 1, got = 0; n < 5 && !got; n++) { for (let i = 0; i < 400; i++) { x.fillStyle = `hsl(${Math.random() * 50} 50% ${30 + Math.random() * 50}%)`; x.fillRect(Math.random() * 320, Math.random() * 240, 40, 40); } got = m.detectForVideo(c, n).landmarks.length; } } catch {} await m.setOptions(sure(.58, .45)); }
      /* searching the whole picture for a second hand takes most of the time. So while one hand is up, only follow that one, and search
         every fourth picture, or at once in the same picture when a quick move got away */
      let last = null, n = 0; const look = (m, img, t) => m.detectForVideo(img, t).landmarks || [];
      return (img, t) => {
        let got = null;
        if (last && ++n % 4) { got = look(one, img, t); const h = got[0], size = h ? Math.max(.05, Math.hypot(h[0].x - h[9].x, h[0].y - h[9].y)) : 1; if (!h || Math.hypot(h[9].x - last.x, h[9].y - last.y) > size * 2.5) got = null; }
        got ||= look(both, img, t); last = got.length === 1 ? { x: got[0][9].x, y: got[0][9].y } : null;
        return { list: got.map(lm => ({ p: flat(lm) })) };
      };
    }
    if (kind === 'faces') {
      const m = await V.FaceLandmarker.createFromOptions(F, opt('face_landmarker/face_landmarker/float16/1/face_landmarker.task', { numFaces: 4, minFaceDetectionConfidence: .5, minFacePresenceConfidence: .4, minTrackingConfidence: .4, outputFaceBlendshapes: true }));
      const x = pad(20, 16).getContext('2d', { willReadFrequently: true }); let n = 0;
      return (img, t) => {
        const r = m.detectForVideo(img, t), W = img.width, H = img.height;
        const list = (r.faceLandmarks || []).map((lm, i) => { const bs = {}; for (const k of r.faceBlendshapes?.[i]?.categories || []) if (/Blink|Smile|jawOpen/.test(k.categoryName)) bs[k.categoryName] = k.score; /* how far the head is turned: + is towards the right of the picture, and down */
          const deep = (a, b) => lm[b].z - lm[a].z, tall = (img.videoHeight || img.height || 3) / (img.videoWidth || img.width || 4); bs.yaw = Math.atan2(deep(234, 454), Math.max(.01, Math.abs(lm[454].x - lm[234].x))); bs.pitch = Math.atan2(deep(10, 152), Math.max(.01, Math.abs(lm[152].y - lm[10].y) * tall)); return { p: flat(lm), bs }; });
        if (list.length && (n++ < 4 || n % 6 === 0)) { /* skin colour: five small patches of each face */
          r.faceLandmarks.forEach((lm, i) => { const q = Math.max(1, Math.hypot((lm[10].x - lm[152].x) * W, (lm[10].y - lm[152].y) * H) * .05); [50, 280, 151, 205, 425].forEach((j, c) => x.drawImage(img, lm[j].x * W - q, lm[j].y * H - q, q * 2, q * 2, c * 4, i * 4, 4, 4)); });
          const d = x.getImageData(0, 0, 20, 16).data;
          list.forEach((f, i) => { const got = [0, 1, 2, 3, 4].map(c => { const s = [0, 0, 0]; for (let y = 0; y < 4; y++) for (let z = 0; z < 4; z++) for (let k = 0; k < 3; k++) s[k] += d[((i * 4 + y) * 20 + c * 4 + z) * 4 + k] / 16; return s; }); f.tone = got.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2])[3]; });
        }
        return { list };
      };
    }
    if (kind === 'body') { /* 33 points from head to feet, how sure each one is, and which way the chest points */
      const m = await V.PoseLandmarker.createFromOptions(F, opt('pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task', { numPoses: 1 }));
      return (img, t) => ({ list: (m.detectForVideo(img, t).landmarks || []).map(lm => { const bs = { yaw: Math.atan2((lm[12].z - lm[11].z) * .6, Math.max(.02, Math.abs(lm[11].x - lm[12].x))) }; lm.forEach((p, i) => { bs['v' + i] = p.visibility ?? 1; }); return { p: flat(lm), bs }; }) });
    }
    const m = await V.ImageSegmenter.createFromOptions(F, opt('image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite', { outputConfidenceMasks: true, outputCategoryMask: false })); let c = null, x, im;
    return (img, t) => {
      m.segmentForVideo(img, t, r => {
        const k = r.confidenceMasks?.[0]; if (!k) return; const w = k.width, h = k.height, a = k.getAsFloat32Array();
        if (!c || c.width !== w || c.height !== h) { c = pad(w, h); x = c.getContext('2d'); im = x.createImageData(w, h); }
        const d = im.data; for (let i = 0, j = 3; i < a.length; i++, j += 4) { const v = Math.max(0, Math.min(1, (a[i] - .35) / .4)) * 255; d[j] += (v - d[j]) * .75; }
        x.putImageData(im, 0, 0); k.close?.();
      });
      return { mask: c?.transferToImageBitmap ? c.transferToImageBitmap() : c };
    };
  }
  function workerMain() {
    let find = null;
    onmessage = async e => {
      const d = e.data;
      if (d.make) { try { find = await finderCore(d.make, d.chip); try { const c = new OffscreenCanvas(320, 240); c.getContext('2d').fillRect(0, 0, 320, 240); find(c.transferToImageBitmap(), 9); } catch {} postMessage({ ready: true }); } catch (x) { postMessage({ fail: String(x?.message || x) }); } return; }
      const a = performance.now(); let r; try { r = find(d.img, d.t); } catch (x) { r = { bad: String(x?.message || x) }; }
      d.img.close(); r.t = d.t; r.ms = performance.now() - a; postMessage(r, [...(r.list || []).map(o => o.p.buffer), ...(r.mask ? [r.mask] : [])]);
    };
  }
  let workerUrl = '';
  function background(kind, chip) {
    return new Promise((yes, no) => {
      workerUrl ||= URL.createObjectURL(new Blob([`const finderCore=${finderCore};(${workerMain})()`], { type: 'text/javascript' }));
      const w = new Worker(workerUrl), R = { chip, send(img, t) { w.postMessage({ img, t }, [img]); }, end() { R.got = null; w.terminate(); }, got: null };
      const quit = e => { clearTimeout(late); w.terminate(); no(new Error(e)); }, late = setTimeout(() => quit('took too long'), 60000);
      w.onmessage = e => { const d = e.data; if (d.ready) { clearTimeout(late); yes(R); } else if (d.fail) quit(d.fail); else R.got?.(d); };
      w.onerror = e => { e.preventDefault?.(); if (R.got) R.got({ bad: 'stopped', dead: true }); else quit(e.message || 'worker'); };
      w.postMessage({ make: kind, chip });
    });
  }
  async function onPage(kind, chip) {
    const find = await finderCore(kind, chip), R = { chip, main: true, end() { R.got = null; }, got: null };
    R.send = (img, t) => { const a = performance.now(); let r; try { r = find(img, t); } catch (x) { r = { bad: String(x) }; } r.t = t; r.ms = performance.now() - a; R.got?.(r); }; return R;
  }
  const otherChip = c => c === 'GPU' ? 'CPU' : 'GPU';
  function need(list) { return Promise.all(list.map(k => asked[k] ||= load(k))); }
  async function load(kind, first = chips[kind]) {
    const F = finders[kind] = { run: null, busy: false, at: 0, n: 0, lags: [], work: [], gaps: [], bad: 0, last: 0, tuned: false }; AI.loading++; hud(); let why = '';
    for (const go of [() => background(kind, first), () => background(kind, otherChip(first)), () => onPage(kind, 'GPU'), () => onPage(kind, 'CPU')]) {
      try { const R = await go(); if (finders[kind] !== F) { R.end(); break; } F.run = R; R.got = d => arrived(kind, R, d); AI[kind] = true; why = ''; break; } catch (e) { why = String(e?.message || e); if (!navigator.onLine) break; }
    }
    AI.loading--; AI.err = why; hud();
    if (why) { asked[kind] = null; setTimeout(() => { if (CAM.on && !asked[kind] && CAM.def?.needs().includes(kind)) void need([kind]); }, 8000); }
  }
  /* a finder that crashed or hangs is replaced, on the other chip if it keeps failing */
  function revive(kind, chip) { const F = finders[kind]; F?.run?.end(); AI[kind] = false; asked[kind] = load(kind, chip); }
  function free() { if (CAM.on) return; for (const k in finders) { finders[k].run?.end(); finders[k].rival?.end(); delete finders[k]; asked[k] = null; AI[k] = false; } }

  /* the finders get a smaller copy, kept in normal memory, so handing it over does not hold up the graphics chip */
  let tiny = null, lift = 0;
  function shrinkFrom(v, vw, vh) {
    const k = Math.min(1, 640 / Math.max(vw, vh)), w = Math.round(vw * k), h = Math.round(vh * k);
    if (!tiny || tiny.width !== w || tiny.height !== h) { tiny = new OffscreenCanvas(w, h); tiny.x = tiny.getContext('2d', { alpha: false, willReadFrequently: true }); }
    const x = tiny.x; x.drawImage(v, 0, 0, w, h);
    /* a dark hand in front of a bright window is hard to find, so the finders get a picture with the shadows lifted */
    if (grid) {
      if (count % 12 === 1) { grid.drawImage(tiny, 0, 0, GW, GH); const d = grid.getImageData(0, 0, GW, GH).data, l = []; for (let i = 0; i < d.length; i += 52) l.push(d[i] * .3 + d[i + 1] * .6 + d[i + 2] * .1); l.sort((a, b) => a - b); const v = l[Math.floor(l.length * .35)]; if (lift ? v > 82 : v < 66) lift = lift ? 0 : 1; if (lift) lift = v < (lift > 1 ? 38 : 30) ? 2 : 1; }
      x.globalCompositeOperation = 'screen'; for (let i = 0; i < lift; i++) x.drawImage(tiny, 0, 0); x.globalCompositeOperation = 'source-over';
    }
  }
  const shrink = c => createImageBitmap(tiny || c);
  /* every: 1 = look in each picture, 3 = in every third one */
  function feed(kind, every) {
    const F = finders[kind], r = ring[head], now = performance.now(); if (!F?.run || !r?.n) return;
    if (F.busy) { if (now - F.at > 5000) revive(kind); return; }
    if (r.n === F.n || (F.n && r.n - F.n < every)) return;
    F.busy = true; F.n = r.n; F.at = now; const run = F.run;
    if (run.main) { run.send(r.c, r.t); return; }
    const t = r.t; shrink(r.c).then(x => run.send(x, t)).catch(() => { F.busy = false; });
    if (F.rival && !F.rival.busy) { const v = F.rival; v.busy = true; shrink(r.c).then(x => v.send(x, t)).catch(() => { v.busy = false; }); }
  }
  function arrived(kind, R, d) {
    const F = finders[kind]; if (!F || F.run !== R) return; const now = performance.now(); F.busy = false;
    if (d.bad) { if (d.dead || ++F.bad > 3) revive(kind, d.dead ? undefined : otherChip(R.chip)); return; }
    F.bad = 0; const push = (a, v) => { a.push(v); if (a.length > 24) a.shift(); };
    push(F.lags, now - d.t); push(F.work, d.ms); if (F.last && now - F.last < 600) push(F.gaps, now - F.last); F.last = now;
    if (CAM.on) { if (d.mask) { masks.push({ t: d.t, m: d.mask }); while (masks.length > 6) masks.shift().m.close?.(); } if (d.list) learn(kind, d.list, d.t); if (uses[kind]) feed(kind, uses[kind]); tune(kind, F); }
  }
  /* on a slow device, try the other chip once in the background and keep the faster one */
  const middle = (a, at = .5) => [...a].sort((x, y) => x - y)[Math.floor(a.length * at)] ?? 0;
  function tune(kind, F) {
    if (F.tuned || F.run.main || F.work.length < 24 || middle(F.work) < 42) return; F.tuned = true;
    background(kind, otherChip(F.run.chip)).then(R => {
      if (finders[kind] !== F || !CAM.on) { R.end(); return; } const work = []; F.rival = R;
      R.got = d => { R.busy = false; if (d.bad) { F.rival = null; R.end(); return; } work.push(d.ms); if (work.length < 22) return;
        F.rival = null; if (middle(work.slice(6)) < middle(F.work) * .8) { F.run.end(); F.run = R; F.busy = false; F.lags = []; F.work = []; R.got = x => arrived(kind, R, x); chips[kind] = R.chip; try { localStorage.setItem(CHIP_KEY, JSON.stringify(chips)); } catch {} } else R.end(); };
    }).catch(() => {});
  }
  /* how late pictures are shown: just long enough for the points to be ready */
  function setDelay() {
    let want = 0; for (const k in uses) { const F = finders[k]; if (uses[k] === 1 && F?.lags.length > 3) want = Math.max(want, middle(F.lags, .6) + 4 + Math.max(0, middle(F.gaps) - 36) * .3); }
    want = Math.min(110, want); delay += Math.max(-.8, Math.min(4, want - delay));
  }

  /* the same hand or face keeps its place in the list. Between two finds its points are worked out for the exact moment of the picture;
     when it is lost for a moment it stays where it was, so one bad picture does not break the effect */
  const masks = [], SPOT = { hands: [9, 0, 9], faces: [1, 234, 454], body: [11, 11, 24] }; let nextId = 1;
  function learn(kind, list, t) {
    const T = tracks[kind], [mid, e1, e2] = SPOT[kind], span = p => Math.max(.04, Math.hypot(p[e1 * 2] - p[e2 * 2], p[e1 * 2 + 1] - p[e2 * 2 + 1])), pairs = [];
    /* reject collapsed or phantom hands before matching */
    const clean = kind === 'hands' ? list.filter(d => { const w = Math.hypot(d.p[0] - d.p[18], d.p[1] - d.p[19]), px = d.p[18], py = d.p[19]; return w >= .025 && w <= .92 && px > -.12 && px < 1.12 && py > -.12 && py < 1.12; }) : list;
    T.forEach(k => { k.taken = false; const z = k.s[k.s.length - 1]; const go = moved(k, z.t, t); clean.forEach(d => { const far = Math.hypot(d.p[mid * 2] - z.p[mid * 2] - go.x, d.p[mid * 2 + 1] - z.p[mid * 2 + 1] - go.y) / Math.max(span(z.p), span(d.p)); if (far < 1.3 + Math.min(1.4, (t - z.t) / 160)) pairs.push({ k, d, far }); }); });
    pairs.sort((a, b) => a.far - b.far);
    /* a quick move: one hand went and one came nearby in the same moment, so it is the same hand (reject cross-screen teleports) */
    const lone = () => { const gone = T.filter(k => !k.taken && t - k.s[k.s.length - 1].t < 380), came = clean.filter(d => !d.k); if (gone.length !== 1 || came.length !== 1) return; const z = gone[0].s[gone[0].s.length - 1], s0 = span(z.p), s1 = span(came[0].p), big = s1 / s0, far = Math.hypot(came[0].p[mid * 2] - z.p[mid * 2], came[0].p[mid * 2 + 1] - z.p[mid * 2 + 1]) / Math.max(s0, s1); if (big > .55 && big < 1.85 && far < 3.1) { gone[0].taken = true; came[0].k = gone[0]; } };
    for (const { k, d } of pairs) {
      if (k.taken || d.k) continue; k.taken = true; d.k = k; const z = k.s[k.s.length - 1], w = span(d.p), dt = t - z.t;
      if (dt > 0 && dt < 240) {
        const palmShift = Math.hypot(d.p[mid * 2] - z.p[mid * 2], d.p[mid * 2 + 1] - z.p[mid * 2 + 1]) / w;
        for (let i = 0; i < d.p.length; i += 2) {
          const dx = d.p[i] - z.p[i], dy = d.p[i + 1] - z.p[i + 1], mv = Math.hypot(dx, dy) / w;
          /* damp isolated single-joint glitch spikes while keeping whole-hand movement instant */
          let a = kind === 'faces' ? .4 + mv * 22 : mv < .06 ? .34 : .52 + mv * 10;
          if (kind === 'hands' && palmShift < .25 && mv > 1.25 && dt < 70) a = .38;
          if (a < 1) { d.p[i] = z.p[i] + dx * a; d.p[i + 1] = z.p[i + 1] + dy * a; }
        }
      }
      if (d.bs && z.bs) for (const n in d.bs) d.bs[n] = z.bs[n] + (d.bs[n] - z.bs[n]) * .7;
    }
    lone();
    for (const d of clean) {
      const k = d.k || { id: nextId++, s: [], flow: [], view: null }; if (!d.k) { const lm = Array.from({ length: d.p.length / 2 }, () => ({ x: 0, y: 0 })); lm.id = k.id; k.view = kind === 'hands' ? lm : { lm, id: k.id, bs: {}, tone: null }; T.push(k); }
      if (d.tone) k.view.tone = k.view.tone ? k.view.tone.map((v, i) => v + (d.tone[i] - v) * .25) : d.tone;
      k.s.push({ t, p: d.p, bs: d.bs }); if (k.s.length > 6) k.s.shift();
    }
    for (let i = T.length - 1; i >= 0; i--) if (t - T[i].s[T[i].s.length - 1].t > 1200) T.splice(i, 1);
  }
  function seen(kind, t, hold) {
    const out = [], clamp01 = v => Math.max(-.04, Math.min(1.04, v));
    for (const k of tracks[kind]) {
      const s = k.s, end = s[s.length - 1].t, age = t - end, held = k.flow.filter(f => f.t > end + 1 && f.t <= t + 1), sure = held.length && held.every(f => f.ok);
      const maxHold = sure ? Math.max(hold, 240) : hold;
      if (age > maxHold || t < s[0].t - 5) continue;
      let i = s.length - 1; while (i > 0 && s[i].t > t) i--;
      let a = s[i], b = s[i + 1], f = 0;
      const [mid, e1, e2] = SPOT[kind], handSpan = Math.max(.04, Math.hypot(a.p[e1 * 2] - a.p[e2 * 2], a.p[e1 * 2 + 1] - a.p[e2 * 2 + 1]));
      if (b && b.t - a.t < 350) f = (t - a.t) / (b.t - a.t);
      else if (!b && !sure && i > 0 && a.t - s[i - 1].t < 180 && t > a.t) {
        b = a; a = s[i - 1];
        const rawF = Math.min(t - b.t, 28) * .45 / Math.max(12, b.t - a.t);
        const step = Math.hypot(b.p[mid * 2] - a.p[mid * 2], b.p[mid * 2 + 1] - a.p[mid * 2 + 1]);
        const capF = step > 1e-4 ? Math.min(rawF, (handSpan * .32) / step) : 0;
        f = 1 + capF;
      } else b = a;
      /* follow the path the colours took, clamped strictly to plausible hand reach so it never drifts away */
      let ox = 0, oy = 0;
      if (k.flow.length) {
        if (a !== b && b.t > t) { const u = moved(k, a.t, t), w = moved(k, a.t, b.t), ok = k.flow.every(v => v.ok || v.t <= a.t || v.t > b.t + 1); if (ok) { ox = u.x - w.x * f; oy = u.y - w.y * f; } }
        else if (sure) { const u = moved(k, end, t), damp = age > 80 ? Math.max(0, 1 - (age - 80) / 220) : 1; ox = u.x * damp; oy = u.y * damp; }
        const mag = Math.hypot(ox, oy), lim = handSpan * .95;
        if (mag > lim) { ox = ox / mag * lim; oy = oy / mag * lim; }
      }
      const lm = kind === 'hands' ? k.view : k.view.lm;
      for (let j = 0; j < lm.length; j++) { const o = lm[j], n = j * 2; o.x = clamp01(a.p[n] + (b.p[n] - a.p[n]) * f + ox); o.y = clamp01(a.p[n + 1] + (b.p[n + 1] - a.p[n + 1]) * f + oy); }
      k.view.age = Math.max(0, age); k.view.conf = age <= 0 ? 1 : Math.max(0, 1 - age / Math.max(1, maxHold));
      if (kind !== 'hands') k.view.bs = (f > .5 ? b : a).bs; out.push(k.view);
    }
    return out;
  }

  /* the person cut out of the background, so effects can go behind them */
  let cutCv = null;
  function person(vid, tint) {
    if (!masks.length || !now0) return null; const best = masks.reduce((a, m) => Math.abs(m.t - now0.t) < Math.abs(a.t - now0.t) ? m : a); if (Math.abs(best.t - now0.t) > 350) return null;
    const w = Math.min(960, vid.videoWidth), h = Math.round(w * vid.videoHeight / vid.videoWidth);
    cutCv ||= document.createElement('canvas'); if (cutCv.width !== w || cutCv.height !== h) { cutCv.width = w; cutCv.height = h; }
    const x = cutCv.getContext('2d'); x.globalCompositeOperation = 'copy'; x.imageSmoothingQuality = 'high'; x.drawImage(best.m, 0, 0, w, h);
    x.globalCompositeOperation = 'source-in'; x.drawImage(vid, 0, 0, w, h); if (tint) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = tint; x.fillRect(0, 0, w, h); } x.globalCompositeOperation = 'source-over'; return cutCv;
  }
  /* for checking the speed */
  const speed = () => ({ fps: CAM.fps, delay: Math.round(delay), ...Object.fromEntries(Object.entries(finders).map(([k, F]) => [k, `${F.run?.main ? 'page ' : ''}${F.run?.chip || 'off'} ${Math.round(middle(F.work))}ms every ${Math.round(middle(F.gaps))}ms`])) });

  /* ---------- 3. Effects on the graphics chip ---------- */
  const VERT = 'attribute vec2 a;uniform float flip;varying vec2 u;void main(){u=a*.5+.5;if(flip>.5)u.y=1.-u.y;gl_Position=vec4(a,0.,1.);}';
  const TOP = 'precision highp float;varying vec2 u;uniform vec2 px;uniform float t;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}\n';
  /* cloudy noise from a small picture of random dots: quick, and it has no seams */
  const NOISE = 'uniform sampler2D N;float hs(vec2 p){return texture2D(N,(floor(p)+.5)/256.).r;}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(N,(i+f+.5)/256.).g;}float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+17.;a*=.5;}return v;}\n';
  const FS = {
    copy: 'uniform sampler2D A;void main(){gl_FragColor=vec4(texture2D(A,u).rgb,1.);}',
    /* paint: of every two opposite neighbours, keep the one more like this spot. Noise and texture melt into flat brush-like areas, edges stay sharp */
    paint: 'uniform sampler2D A;uniform float st;void main(){vec3 c=texture2D(A,u).rgb,s=c*2.;float n=2.;for(int j=0;j<5;j++)for(int i=-4;i<5;i++){vec2 o=vec2(float(i),float(j));if((j==0&&i<1)||dot(o,o)>18.5)continue;vec3 a=texture2D(A,u+o*px*st).rgb,b=texture2D(A,u-o*px*st).rgb;s+=dot(a-c,a-c)<dot(b-c,b-c)?a:b;n+=1.;}gl_FragColor=vec4(s/n,1.);}',
    blur: 'uniform sampler2D A;uniform vec2 dir;void main(){vec3 c=texture2D(A,u).rgb*.1964;c+=(texture2D(A,u+dir*1.411).rgb+texture2D(A,u-dir*1.411).rgb)*.2969;c+=(texture2D(A,u+dir*3.294).rgb+texture2D(A,u-dir*3.294).rgb)*.0945;c+=(texture2D(A,u+dir*5.176).rgb+texture2D(A,u-dir*5.176).rgb)*.0104;gl_FragColor=vec4(c,1.);}',
    /* crisp HD anime cel-shade: smooth flat color regions while keeping edges sharp, vibrant anime tones, and subtle ink linework */
    cel: `uniform sampler2D A,K;void main(){
      vec3 raw=texture2D(A,u).rgb,k=texture2D(K,u).rgb;
      float y=L(k);
      float a=L(texture2D(A,u+px*vec2(-1.,-1.)).rgb),b=L(texture2D(A,u+px*vec2(0.,-1.)).rgb),c=L(texture2D(A,u+px*vec2(1.,-1.)).rgb);
      float d=L(texture2D(A,u+px*vec2(-1.,0.)).rgb),e=L(texture2D(A,u+px*vec2(1.,0.)).rgb);
      float f=L(texture2D(A,u+px*vec2(-1.,1.)).rgb),g=L(texture2D(A,u+px*vec2(0.,1.)).rgb),h=L(texture2D(A,u+px).rgb);
      float edge=length(vec2(a+2.*d+f-c-2.*e-h,a+2.*b+c-f-2.*g-h));
      float ink=smoothstep(.24,.68,edge);
      /* blend sharp source detail with smooth edge-preserving paint so it looks crisp instead of muddy */
      vec3 base=mix(k,raw,.42);
      float yb=L(base);
      float band=yb*9.;float q=(floor(band)+smoothstep(.22,.78,fract(band)))/9.;
      vec3 o=base*(q+.06)/(yb+.06);
      /* vibrant anime colour grading: rich midtones, gentle cool shadows, warm luminous highlights */
      o=mix(vec3(L(o)),o,1.18+.22*smoothstep(.12,.55,yb));
      o=pow(clamp(o,0.,1.),vec3(.92));
      o=mix(o*vec3(.90,.92,1.08)+vec3(.008,.008,.02),o*vec3(1.03,1.01,.98),smoothstep(.1,.65,yb));
      o=mix(o,vec3(.09,.07,.13),ink*.52);
      gl_FragColor=vec4(clamp(o,0.,1.),1.);}`,
    /* soft dreamy bokeh background: keeps the live scene clean and gently luminous behind the sharp anime head */
    softbg: `uniform sampler2D A,B;void main(){
      vec3 c=texture2D(A,u).rgb,b=texture2D(B,u).rgb;
      float r=length((u-.5)*vec2(1.15,1.));
      float blurMix=smoothstep(.22,.68,r)*.78+.14;
      vec3 o=mix(c,b,blurMix);
      o=mix(vec3(L(o)),o,1.12);
      o=mix(o,o*vec3(.88,.90,1.06),smoothstep(.45,.95,r)*.32);
      gl_FragColor=vec4(clamp(o,0.,1.),1.);}`,
    heat: 'uniform sampler2D K,B;void main(){vec3 k=texture2D(K,u).rgb;float v=mix(L(k),L(texture2D(B,u).rgb),.15)+(k.r-k.b)*.55;v=smoothstep(.02,.98,v)*.88+.06;gl_FragColor=vec4(clamp(vec3(min(4.*v-1.5,-4.*v+4.5),min(4.*v-.5,-4.*v+3.5),min(4.*v+.5,-4.*v+2.5)),0.,1.),1.);}',
    /* fog: a very soft picture under a realistic frosted condensation layer with organic mottled dew edges and wet wipe highlights */
    fog: NOISE + `uniform sampler2D A,B,M;uniform vec4 fit;uniform float mir;void main(){vec2 v=(u-fit.xy)/fit.zw;if(mir>.5)v.x=1.-v.x;vec3 c=texture2D(A,v).rgb,b=texture2D(B,v).rgb;
      float raw=texture2D(M,u).a,mac=fb(u*4.2+vec2(.13,.27)),mic=fb(u*22.);
      float edge=((mac-.5)*.22+(mic-.5)*.11)*sin(clamp(raw,0.,1.)*3.14159);
      float m=smoothstep(.04,.92,clamp(raw+edge,0.,1.)),y=L(b);b=mix(vec3(y),b,.8);
      float grain=(ns(u*135.)-.5)*.026*m;
      vec3 fog=mix(pow(b,vec3(.84)),vec3(.89,.91,.96),.42+.07*mac)+vec3(grain);
      float up=texture2D(M,u-vec2(0.,px.y*3.)).a,dn=texture2D(M,u+vec2(0.,px.y*3.)).a;
      float lt=texture2D(M,u-vec2(px.x*3.,0.)).a,rt=texture2D(M,u+vec2(px.x*3.,0.)).a;
      float wet=(dn-up)*.12+(rt-lt)*.05;
      vec3 o=mix(c,fog,m);o+=wet*(1.-abs(m*2.-1.)*.5);gl_FragColor=vec4(clamp(o,0.,1.),1.);}`,
    /* balls of energy, on a clear background: 0 = Rasengan, 1 = Fireball, 2 = Hollow Purple / Chidori, 3 = Blue Lapse / Red Reversal */
    orb: NOISE + `uniform float kind,power;uniform vec3 c1,c2;void main(){vec2 p=(u-.5)*2.;float r=length(p),a=atan(p.y,p.x);vec3 o=vec3(0.);float al=0.;
      if(kind<.5){float R=.48+.04*power,z=sqrt(max(0.,1.-r*r/(R*R)));float in1=smoothstep(R+.015,R-.035,r);
        float sp=6.5+power*7.;float s1=pow(ns(vec2(cos(a+t*sp+r*5.4),sin(a+t*sp+r*5.4))*2.6+vec2(0.,r*8.-t*3.2)),1.8);
        float helix1=pow(abs(sin(a*2.+t*(12.+power*8.)-r*18.)),8.),helix2=pow(abs(sin(a*3.-t*(9.+power*7.)+r*23.)),11.),shell=pow(abs(sin(p.x*14.+p.y*9.+t*11.)),14.)*z;
        o=mix(c2*.72,c1,pow(z,.75))*in1*.9+vec3(.88,.97,1.)*(s1*.48+helix1*.65*z+helix2*.55+shell*.4)*in1+vec3(1.)*exp(-r*r*(38.-10.*power))*1.65;
        o+=c1*exp(-abs(r-R)*38.)*(1.35+.5*power);
        float w1=pow(max(0.,sin(a*2.-t*14.+r*11.)),14.)*smoothstep(.98,.52,r)*smoothstep(R-.02,R+.06,r);
        float w2=pow(max(0.,sin(a*3.+t*10.-r*13.)),18.)*smoothstep(.96,.58,r)*smoothstep(R,R+.08,r);
        o+=vec3(.82,.96,1.)*(w1+w2*.7)*(.45+power*.75)+c2*exp(-(r-R)*6.5)*step(R,r)*(.42+.18*power)*smoothstep(1.,.55,r);}
      else if(kind<1.5){vec2 q=p;q.y+=.14;float f=fb(vec2(q.x*2.4,q.y*2.2+t*(3.2+power*1.4)))+.55*fb(q*5.4+vec2(t*.9,t*5.6));float up=max(0.,-q.y);float d=length(q*vec2(1.06+up*.78,q.y<0.?.68:1.22));float v=1.22-d*(1.72-.18*power)-(f-.60)*(.78+up*1.15);v*=smoothstep(1.,.68,r);
        v=clamp(v,0.,1.);float cel=smoothstep(.12,.22,v)*.35+smoothstep(.35,.48,v)*.35+smoothstep(.62,.76,v)*.3;
        vec3 body=mix(vec3(.92,.14,.02),vec3(1.45,.46,.05),smoothstep(.12,.45,v));body=mix(body,vec3(1.55,.95,.25),smoothstep(.45,.75,v));body=mix(body,vec3(1.,.98,.85),smoothstep(.76,.94,v));
        o=body*(.55+.75*cel)+vec3(1.1,.35,.04)*exp(-r*r*3.5)*(.28+.22*power)*smoothstep(1.,.5,r);}
      else if(kind<2.5){vec2 e=p/max(r,.001);float f=fb(e*1.45+vec2(t*.65,r*5.8-t*3.8))*.6+fb(p*4.4+t*1.4)*.6;float R=.42+.04*power+.025*sin(t*11.);float body=smoothstep(R+.1*f,R-.15,r);
        float darkCore=c2.b>.6&&c2.r>.25?smoothstep(.26,.04,r)*(.55+.25*power):0.;
        o=mix(c2,c1,f)*body*1.25*(1.-darkCore*.75)+vec3(1.)*exp(-r*r*(28.-8.*power))*(1.25-darkCore*.65);
        o+=c1*exp(-abs(r-R)*24.)*(.7+f*.85)+vec3(1.,.92,1.)*exp(-abs(r-R*.82)*45.)*(.35+.35*power);
        o+=c2*exp(-(r-R)*5.2)*step(R,r)*(.55+.2*power)*smoothstep(1.,.52,r);
        float arc1=smoothstep(.042,0.,abs(fb(e*2.9+vec2(-t*1.8,t*2.5))-.5))*smoothstep(1.,.48,r)*smoothstep(R-.12,R+.08,r);
        float arc2=smoothstep(.035,0.,abs(fb(e*3.8+vec2(t*2.1,-t*1.9))-.5))*smoothstep(.96,.4,r)*smoothstep(R-.05,R+.14,r);
        o+=vec3(1.,.92,1.)*(arc1*.68+arc2*.48);}
      else{vec2 e=p/max(r,.001);float push=c1.r>c1.b?1.:-1.;float swirl=fb(vec2(cos(a+t*5.*push+r*6.*push),sin(a+t*5.*push+r*6.*push))*2.2+vec2(0.,r*7.-t*4.5*push));
        float R=.38+.05*power;float core=exp(-r*r*(30.-6.*power));float ring=exp(-abs(r-R)*30.)*(.8+.6*swirl);
        float lens=exp(-abs(r-(R+.16))*18.)*.55*smoothstep(1.,.5,r);
        o=mix(c2,c1,swirl)*smoothstep(R+.12,R-.18,r)*1.1+vec3(1.)*core*1.45+c1*ring+mix(c2,vec3(1.),.35)*lens+c2*exp(-(r-R)*6.)*step(R,r)*.45*smoothstep(1.,.52,r);}
      al=clamp(max(o.r,max(o.g,o.b)),0.,1.);gl_FragColor=vec4(min(o,1.),al*.94);}`,
    /* a black hole in deep space (Unlimited Void) */
    void: NOISE + `uniform float asp,open;void main(){vec2 p=(u-vec2(.5,.42))*vec2(asp,1.);float r=length(p),a=atan(p.y,p.x);vec2 w=p*(1.-.11/(r+.11));
      float n=fb(w*2.6+vec2(t*.06,-t*.04)),n2=fb(w*5.2-n*2.2+t*.08);vec3 o=vec3(.008,.008,.038)+vec3(.11,.18,.72)*pow(n,2.2)*1.75+vec3(.58,.12,.82)*pow(n2,2.8)*1.6+vec3(.06,.62,.88)*pow(max(0.,n-n2+.16),2.)*1.5;
      for(int i=0;i<3;i++){float k=28.+float(i)*24.;float id=floor((a+3.1416)/6.2832*k);float h=hs(vec2(id,float(i)*7.));float f=fract((a+3.1416)/6.2832*k)-.5;float z=fract(h*9.+t*(.32+h*.52));float len=smoothstep(.0,.18,z)*(.06+z*.28);float at=.16+z*1.18;float s=smoothstep(.48,.0,abs(f)*(5.2-z*2.3)*(.34+r*1.6))*smoothstep(len,0.,abs(r-at))*step(.4,h);o+=mix(vec3(.65,.92,1.),vec3(.92,.78,1.),h)*s*(.45+z*1.1);}
      vec2 g=floor(w*92.);float st=step(.991,hs(g))*smoothstep(.5,.08,length(fract(w*92.)-.5));o+=st*(.6+.4*sin(t*4.+hs(g+3.)*20.));
      float R=.17;o*=smoothstep(R*.95,R*1.24,r);o+=vec3(.94,.97,1.)*exp(-abs(r-R*1.03)*105.)*1.85+vec3(.5,.68,1.)*exp(-abs(r-R*1.12)*18.)*.95+vec3(.25,.75,1.)*exp(-abs(r-R*1.28)*26.)*.35;
      vec2 d=vec2(p.x,p.y*4.5+p.x*.52);float dr=length(d),da=atan(d.y,d.x)-t*1.05;float disk=exp(-abs(dr-R*1.78)*12.5)*(.6+.75*fb(vec2(cos(da),sin(da))*3.2+vec2(0.,dr*22.)));float front=step(0.,p.y+p.x*.12);disk*=mix(smoothstep(R,R*1.08,r),1.,front);o+=mix(vec3(.9,.94,1.),vec3(1.,.82,.98),fb(vec2(da,dr*8.)))*disk*1.2;
      float e=length((u-.5)*vec2(asp,1.)),E=open*1.32;float al=smoothstep(E,E-.035,e);float edge=exp(-abs(e-E)*28.)*(1.-smoothstep(.88,1.,open));o+=vec3(.85,.94,1.)*edge*1.4;gl_FragColor=vec4(min(o,1.),1.)*max(al,edge*.9);}`,
    /* blood-red sky, eclipsed crimson moon, and rippling blood water (Malevolent Shrine) */
    shrine: NOISE + `uniform float asp,open;vec3 sky(vec2 p){float n=fb(p*vec2(1.8,3.2)+vec2(t*.06,0.)),n2=fb(p*vec2(3.8,7.4)-vec2(t*.11,n));vec3 o=mix(vec3(.04,.003,.01),vec3(.58,.03,.035),smoothstep(-.12,.64,p.y+n*.36));o+=vec3(.65,.10,.03)*pow(n2,2.8)*1.45;float m=length(p-vec2(0.,.26));float moon=smoothstep(.192,.184,m);o=mix(o,vec3(1.,.32,.18)*(.68+.46*fb(p*8.5+vec2(t*.04,0.))),moon*.96);o+=vec3(1.,.14,.05)*exp(-max(0.,m-.185)*6.)*.62;return o*(1.-.58*smoothstep(.44,.74,n)*smoothstep(-.05,.32,p.y));}
      void main(){vec2 p=(u-.5)*vec2(asp,1.);float H=.17;vec3 o;if(p.y<H)o=sky(vec2(p.x,p.y));else{float d=p.y-H;float w=(ns(vec2(p.x*7.5/(d*2.+.2),d*65.-t*2.4))-.5)*.055*(1.+d*3.);o=sky(vec2(p.x+w,H-d*1.35+w))*vec3(.74,.38,.38)+vec3(.82,.07,.04)*pow(ns(vec2(p.x*5.5,d*98.-t*3.6)),5.5)*.65;o+=vec3(.95,.22,.12)*exp(-abs(p.x)*6.5)*exp(-d*4.)*.35;}
      for(int i=0;i<2;i++){float k=24.+float(i)*22.;vec2 g=vec2(p.x*k+sin(t*1.1+p.y*7.)*.75,p.y*k+t*(3.4+float(i)*2.2)),c=floor(g);float h=hs(c+float(i)*31.);vec2 q=fract(g)-.5-(vec2(fract(h*37.),fract(h*91.))-.5)*.6;o+=vec3(1.,.44,.14)*step(.91,h)*exp(-dot(q,q)*68.)*(.65+.35*sin(t*7.+h*60.));}float e=length(p),E=open*1.32;float edge=exp(-abs(e-E)*24.)*(1.-smoothstep(.88,1.,open));o+=vec3(1.,.24,.12)*edge*1.2;gl_FragColor=vec4(min(o,1.),1.)*max(smoothstep(E,E-.05,e),edge*.85);}`
  };

  let gl = null, glCv = null, noGL = false, progs = {}, texs = {}, targets = {};
  function boot() {
    if (gl || noGL) return !!gl;
    glCv = document.createElement('canvas');
    gl = glCv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) { noGL = true; return false; }
    glCv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; progs = {}; texs = {}; targets = {}; });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    later = gl.getExtension('KHR_parallel_shader_compile');
    const dots = new Uint8Array(256 * 256 * 4); for (let i = 0; i < dots.length; i++) dots[i] = Math.random() * 256;
    texs.noise = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texs.noise); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, dots);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return true;
  }
  /* effects are prepared in the background when possible, so nothing stops the first time one is used */
  let later = null;
  function prepare(name) {
    if (progs[name]) return progs[name]; const p = gl.createProgram(), made = [];
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, TOP + FS[name]]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); made.push(s); }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return progs[name] = { p, made, at: {}, ok: false };
  }
  function ready(name) {
    if (!boot()) return false; const P = prepare(name); if (P.ok) return true;
    if (later && !gl.getProgramParameter(P.p, later.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) console.error('Anime Cam effect ' + name, P.made.map(s => gl.getShaderInfoLog(s)).join(' ')); return P.ok = true;
  }
  function program(name) { ready(name); return progs[name]; }
  function blank() {
    const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return x;
  }
  /* version: a number that changes when the picture did, so the same one is not sent twice */
  function upload(name, src, version) {
    const x = texs[name] ||= blank(); gl.bindTexture(gl.TEXTURE_2D, x); if (version && x.version === version) return x; x.version = version;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); return x;
  }
  function target(name, w, h) {
    let o = targets[name];
    if (!o || o.w !== w || o.h !== h) {
      if (o) { gl.deleteTexture(o.x); gl.deleteFramebuffer(o.f); }
      o = targets[name] = { w, h, x: blank(), f: gl.createFramebuffer() };
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.x, 0);
    }
    return o;
  }
  /* run one effect. out: a target, or [w,h] for the result canvas */
  function run(name, out, tex, val = {}) {
    const P = program(name), toCanvas = Array.isArray(out), w = toCanvas ? out[0] : out.w, h = toCanvas ? out[1] : out.h;
    if (toCanvas && (glCv.width !== w || glCv.height !== h)) { glCv.width = w; glCv.height = h; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, toCanvas ? null : out.f); gl.viewport(0, 0, w, h); gl.useProgram(P.p);
    const at = k => k in P.at ? P.at[k] : (P.at[k] = gl.getUniformLocation(P.p, k));
    gl.uniform1f(at('flip'), toCanvas ? 1 : 0); gl.uniform2f(at('px'), 1 / w, 1 / h); gl.uniform1f(at('t'), performance.now() / 1000 % 600);
    if (FS[name].includes('sampler2D N')) tex = { ...tex, N: texs.noise };
    let i = 0; for (const k in tex) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[k]); gl.uniform1i(at(k), i++); }
    gl.activeTexture(gl.TEXTURE0);
    for (const k in val) { const v = val[k]; Array.isArray(v) ? gl['uniform' + v.length + 'fv'](at(k), v) : gl.uniform1f(at(k), v); }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return toCanvas ? glCv : out;
  }
  const even = n => Math.max(2, Math.round(n / 2) * 2);
  function sizes(vid, most) { const k = Math.min(1, most / Math.max(vid.videoWidth, vid.videoHeight)); return [even(vid.videoWidth * k), even(vid.videoHeight * k)]; }
  function soften(from, w, h, times, tag) {
    let a = run('copy', target(tag + 'a', w, h), { A: from }); const b = target(tag + 'b', w, h);
    for (let i = 0; i < times; i++) { run('blur', b, { A: a.x }, { dir: [1 / w, 0] }); run('blur', a, { A: b.x }, { dir: [0, 1 / h] }); }
    return a;
  }
  let placeCv = null;
  const small = () => Math.min(window.innerWidth, window.innerHeight) < 700 || (CAM.fps > 0 && CAM.fps < 18);
  let paintSize = 0;
  function painted(vid) {
    paintSize ||= small() ? 860 : 1200; const [w, h] = sizes(vid, paintSize), v = upload('vid', vid);
    const c = run('copy', target('p0', w, h), { A: v }), k1 = run('paint', target('p1', w, h), { A: c.x }, { st: .85 });
    return { w, h, v: c, k: k1, soft: soften(c.x, even(w / 5), even(h / 5), 2, 's') };
  }
  const fx = {
    ok: boot, ready, warm(names) { if (boot()) names.forEach(prepare); },
    heat(vid) { const p = painted(vid); return run('heat', [p.w, p.h], { K: p.k.x, B: p.soft.x }); },
    /* crisp HD anime cel-shaded background (replaces muddy 3-pass oil blur) */
    paint(vid) { const p = painted(vid); return run('cel', [p.w, p.h], { A: p.v.x, K: p.k.x }); },
    /* gentle edge-bokeh background so the ultra-sharp anime character pops */
    soft(vid) { const p = painted(vid); return run('softbg', [p.w, p.h], { A: p.v.x, B: p.soft.x }); },
    fog(vid, mask, cw, ch, version) {
      const v = upload('vid', vid), [w, h] = sizes(vid, 960), half = run('copy', target('f0', even(w / 2), even(h / 2)), { A: v }), q = soften(half.x, even(w / 4), even(h / 4), 2, 'f'), b = soften(q.x, even(w / 8), even(h / 8), 4, 'g');
      return run('fog', [cw, ch], { A: v, B: b.x, M: upload('fogm', mask, version) }, { fit: [FIT.ox / cw, FIT.oy / ch, FIT.dw / cw, FIT.dh / ch], mir: CAM.mirror ? 1 : 0 });
    },
    orb(kind, size, power, c1 = [.5, .85, 1], c2 = [.05, .4, 1]) { const s = Math.min(420, even(size)); return run('orb', [s, s], {}, { kind, power, c1, c2 }); },
    /* a whole new background. Thirty drawings a second are enough for it */
    place(name, cw, ch, open) {
      const k = Math.min(1, (small() ? 640 : 900) / Math.max(cw, ch)), w = even(cw * k), h = even(ch * k), now = performance.now(), c = placeCv ||= document.createElement('canvas');
      if (c.what === name && c.width === w && c.height === h && now - c.at < 30) return c;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } c.what = name; c.at = now; const x = c.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(run(name, [w, h], {}, { asp: w / h, open }), 0, 0); return c;
    }
  };

  window.camKit = { CAM, FIT, AI, ICON, fx, need, render, update, hud, hint, start, stop, toPx, drawVideo, person, esc, open: openTab, last: lastTab, speed, tracks, dark: () => lift > 0 };
})();
