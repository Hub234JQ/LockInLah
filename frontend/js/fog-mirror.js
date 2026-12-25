/* LockInLah - Fog Mirror tab of the Anime Cam page. A soft foggy mirror: pinch to draw, wipe with a fist, blow to fog it up again. */
(function () {
  const K = window.camKit, { CAM, toPx, fx } = K, KEY = 'amlq-fog-brush';
  const S = { mic: false, brush: Number(localStorage.getItem(KEY)) || 20, breath: 0, touched: false, v: 1 };
  const fog = document.createElement('canvas'), fc = fog.getContext('2d'), undo = [], puffs = [];
  let puffBrush = null, wipeBrush = null, dpr = 1;

  function soft(stops) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 2, 64, 64, 64); stops.forEach(([p, a]) => g.addColorStop(p, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c; }
  function fit(w, h) {
    puffBrush ||= soft([[0, .5], [.45, .26], [.8, .07], [1, 0]]); wipeBrush ||= soft([[0, .9], [.5, .6], [.8, .2], [1, 0]]);
    if (fog.width === w && fog.height === h) return;
    let old = null; if (S.made) { old = document.createElement('canvas'); old.width = fog.width; old.height = fog.height; old.getContext('2d').drawImage(fog, 0, 0); }
    fog.width = w; fog.height = h; undo.length = 0; S.made = true; S.v++; if (old) fc.drawImage(old, 0, 0, w, h); else fill();
  }
  function fill() { S.v++; fc.globalCompositeOperation = 'source-over'; fc.globalAlpha = 1; fc.fillStyle = '#fff'; fc.fillRect(0, 0, fog.width, fog.height); }
  function keep() { const c = document.createElement('canvas'); c.width = Math.ceil(fog.width / 2); c.height = Math.ceil(fog.height / 2); c.getContext('2d').drawImage(fog, 0, 0, c.width, c.height); undo.push(c); if (undo.length > 12) undo.shift(); }
  function back() { const c = undo.pop(); if (!c) return; S.v++; fc.globalCompositeOperation = 'copy'; fc.drawImage(c, 0, 0, fog.width, fog.height); fc.globalCompositeOperation = 'source-over'; }

  /* ---------- drawing: the hand point is eased, the brush chases it, and lines curve through the middle points, so nothing kinks ---------- */
  function line(b, size) {
    S.v++; fc.save(); fc.globalCompositeOperation = 'destination-out'; fc.lineCap = fc.lineJoin = 'round'; fc.strokeStyle = '#fff';
    for (const [w, a] of [[size + 5 * dpr, .4], [size, 1]]) { fc.globalAlpha = a; fc.lineWidth = w; fc.beginPath(); fc.moveTo(b.mx, b.my); fc.quadraticCurveTo(b.x, b.y, (b.x + b.nx) / 2, (b.y + b.ny) / 2); fc.stroke(); }
    fc.restore(); b.mx = (b.x + b.nx) / 2; b.my = (b.y + b.ny) / 2; b.x = b.nx; b.y = b.ny;
  }
  const pen = (x, y) => ({ ex: x, ey: y, x, y, mx: x, my: y, nx: x, ny: y });
  function chase(b, x, y, ease, follow) {
    b.ex += (x - b.ex) * ease; b.ey += (y - b.ey) * ease; const nx = b.x + (b.ex - b.x) * follow, ny = b.y + (b.ey - b.y) * follow;
    if (Math.hypot(nx - b.x, ny - b.y) < .9 * dpr) return; b.nx = nx; b.ny = ny; line(b, S.brush * 2 * dpr);
  }
  /* wiping counts the distance moved, not the time, so it works like a real cloth */
  function wipe(h, x, y, r) {
    const d = Math.hypot(x - h.wx, y - h.wy), n = Math.floor(d / (r * .22)); if (!n) return;
    S.v++; fc.save(); fc.globalCompositeOperation = 'destination-out';
    for (let i = 1; i <= n; i++) { const k = i / n; fc.drawImage(wipeBrush, h.wx + (x - h.wx) * k - r, h.wy + (y - h.wy) * k - r, r * 2, r * 2); }
    fc.restore(); h.wx = x; h.wy = y;
  }

  /* ---------- hands ---------- */
  const tracks = [];
  function readHands(now, fresh) {
    if (fresh) {
      tracks.forEach(t => { t.hit = false; });
      for (const lm of CAM.hands) {
        const q = lm.map(toPx), d = (a, b) => Math.hypot(q[a].x - q[b].x, q[a].y - q[b].y), size = Math.max(d(0, 9), d(5, 17) * 1.2, 1);
        let t = tracks.filter(o => !o.hit).sort((a, b) => Math.hypot(a.cx - q[9].x, a.cy - q[9].y) - Math.hypot(b.cx - q[9].x, b.cy - q[9].y))[0];
        if (!t || Math.hypot(t.cx - q[9].x, t.cy - q[9].y) > size * 2.5) tracks.push(t = { pinch: false, off: 0, ang: 0 });
        t.hit = true; t.seen = now; t.size = size; t.cx = q[9].x; t.cy = q[9].y;
        const far = (tip, joint) => d(tip, 0) > d(joint, 0) * 1.12, ratio = d(4, 8) / size, indexOut = d(8, 0) > d(5, 0) * 1.12;
        /* pinch needs a clear touch to start and a clear gap to end; a fist also brings the thumb near, so the index finger must be out */
        if (!t.pinch) { if (ratio < .25 && indexOut) { t.pinch = true; t.off = 0; t.pen = null; } }
        else if (ratio > .4 || !indexOut) { if (++t.off >= 2) { t.pinch = false; t.pen = null; } } else t.off = 0;
        t.fist = !t.pinch && ![[8, 6], [12, 10], [16, 14], [20, 18]].some(([a, b]) => far(a, b));
        t.tx = (q[4].x + q[8].x) / 2; t.ty = (q[4].y + q[8].y) / 2; t.px = (q[0].x + q[9].x) / 2; t.py = (q[0].y + q[9].y) / 2;
      }
    }
    for (let i = tracks.length - 1; i >= 0; i--) if (now - tracks[i].seen > 250) tracks.splice(i, 1);
    for (const t of tracks) {
      if (t.pinch) { if (!t.pen) { keep(); t.pen = pen(t.tx, t.ty); line(t.pen, S.brush * 2 * dpr); } chase(t.pen, t.tx, t.ty, .55, .5); t.wiping = false; }
      else if (t.fist) { if (!t.wiping) { keep(); t.wiping = true; t.wx = t.px; t.wy = t.py; } wipe(t, t.px, t.py, t.size * .85); }
      else t.wiping = false;
    }
  }
  function cursors(ctx, t) {
    for (const h of tracks) {
      ctx.save(); const x = h.pen ? h.pen.ex : h.fist ? h.px : h.tx, y = h.pen ? h.pen.ey : h.fist ? h.py : h.ty;
      if (h.pinch) {
        const r = (11 + S.brush * .35) * dpr; ctx.translate(x, y); ctx.rotate(t * .9); ctx.shadowColor = 'rgba(255,214,240,.95)'; ctx.shadowBlur = 16 * dpr; ctx.fillStyle = '#fff'; ctx.beginPath();
        for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * .13, -r * .13, r, 0); ctx.quadraticCurveTo(r * .13, r * .13, 0, 0); ctx.lineTo(0, -r); } ctx.fill();
      } else { ctx.strokeStyle = h.fist ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.5 * dpr; ctx.beginPath(); ctx.arc(x, y, h.fist ? h.size * .6 : (6 + S.brush * .4) * dpr, 0, 7); ctx.stroke(); }
      ctx.restore();
    }
  }

  /* ---------- breath: airy sound from the microphone, placed at your mouth ---------- */
  let micStream = null, actx = null, an = null, bins = null, micAsk = 0;
  async function micOn() {
    const mine = ++micAsk;
    try {
      const got = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (mine !== micAsk || CAM.def !== def || !CAM.on) { got.getTracks().forEach(t => t.stop()); return; }
      micStream = got; actx = new (window.AudioContext || window.webkitAudioContext)(); an = actx.createAnalyser(); an.fftSize = 512; an.smoothingTimeConstant = .7; actx.createMediaStreamSource(got).connect(an); bins = new Uint8Array(an.frequencyBinCount); S.mic = true;
    } catch { S.mic = false; }
    K.update();
  }
  function micOff() { micAsk++; micStream?.getTracks().forEach(t => t.stop()); actx?.close?.().catch?.(() => {}); micStream = actx = an = null; S.mic = false; S.breath = 0; room = -1; mouth.open = false; }
  /* Your breath only fogs the glass when the camera sees your mouth open AND the microphone hears air above the room's own noise (a fan or a video playing is not breath). */
  const mouth = { open: false, since: 0 }; let room = -1;
  function mouthOpen(now) {
    const l = CAM.faces[0]?.lm; if (!l) { mouth.open = false; return false; }
    const d = (a, b) => Math.hypot(l[a].x * CAM.wide - l[b].x * CAM.wide, l[a].y * CAM.high - l[b].y * CAM.high), gap = d(13, 14) / Math.max(1, d(10, 152));
    if (gap > .03) { if (!mouth.open) { mouth.open = true; mouth.since = now; } } else if (gap < .018) mouth.open = false;
    return mouth.open && now - mouth.since > 120;
  }
  function breath(now) {
    let v = 0; const open = mouthOpen(now);
    if (an) {
      an.getByteFrequencyData(bins); let low = 0, air = 0; for (let i = 2; i < 7; i++) low += bins[i]; for (let i = 7; i < 42; i++) air += bins[i]; air /= 35 * 255; low /= 5 * 255;
      if (room < 0) room = air; else if (!open) room += (air - room) * (air < room ? .2 : .03); // learn the room only while your mouth is closed
      if (open) v = Math.max(0, Math.min(1, (air - room - .05) * 4.2 * (air > low * .45 ? 1 : .4)));
    }
    S.breath += (v - S.breath) * (open ? .3 : .5); return S.breath;
  }
  function blow(cw, ch, now) {
    const b = breath(now), f = CAM.faces[0];
    if (b > .15 && mouth.open && f) { const m = toPx({ x: (f.lm[13].x + f.lm[14].x) / 2, y: (f.lm[13].y + f.lm[14].y) / 2 }); if (puffs.length < 26) puffs.push({ x: m.x + (Math.random() - .5) * 40 * dpr, y: m.y + (Math.random() - .5) * 30 * dpr, r: 34 * dpr, max: (120 + b * 190) * dpr, a: .14 + b * .2 }); }
    for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; S.v++; fc.globalCompositeOperation = 'source-over'; fc.globalAlpha = p.a; fc.drawImage(puffBrush, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); p.r += 5 * dpr; p.a *= .93; if (p.r > p.max || p.a < .012) puffs.splice(i, 1); }
    fc.globalAlpha = 1;
  }

  const plain = document.createElement('canvas'), layer = document.createElement('canvas');
  function frame(ctx, o) {
    dpr = o.dpr; CAM.wide = o.cw; CAM.high = o.ch; fit(o.cw, o.ch); readHands(o.now, o.fresh); if (o.live) blow(o.cw, o.ch, o.now);
    if (o.live && fx.ready('fog') && fx.ready('blur') && fx.ready('copy')) ctx.drawImage(fx.fog(o.vid, fog, o.cw, o.ch, S.v), 0, 0, o.cw, o.ch);
    else { /* no camera yet, or no graphics chip: the same idea with plain drawing */
      const scene = c => { if (o.live) K.drawVideo(c, o.cw, o.vid); else { const g = c.createLinearGradient(0, 0, o.cw, o.ch); g.addColorStop(0, '#3a2f4f'); g.addColorStop(.55, '#5a4560'); g.addColorStop(1, '#233049'); c.fillStyle = g; c.fillRect(0, 0, o.cw, o.ch); } };
      scene(ctx); plain.width = 48; plain.height = Math.round(48 * o.ch / o.cw); const p = plain.getContext('2d'); p.drawImage(ctx.canvas, 0, 0, plain.width, plain.height);
      if (layer.width !== o.cw || layer.height !== o.ch) { layer.width = o.cw; layer.height = o.ch; } const l = layer.getContext('2d'); l.globalCompositeOperation = 'copy'; l.drawImage(fog, 0, 0); l.globalCompositeOperation = 'source-atop'; l.imageSmoothingQuality = 'high'; l.drawImage(plain, 0, 0, o.cw, o.ch); l.fillStyle = 'rgba(232,229,243,.52)'; l.fillRect(0, 0, o.cw, o.ch); ctx.drawImage(layer, 0, 0);
    }
    if (!o.photo) cursors(ctx, o.t);
    if (o.live) K.hint(S.touched || undo.length ? '' : 'Pinch your thumb and finger to draw. Wipe with a fist.');
  }

  let ptr = null, bound = null;
  const at = e => { const c = bound, r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * c.width / r.width, y: (e.clientY - r.top) * c.height / r.height }; };
  const def = {
    tab: 'fog', view: 'fog', effects: ['fog', 'blur', 'copy'], noCam: 'You can still draw on the glass with your finger or mouse.',
    start: { title: 'Fog Mirror', text: 'Pinch to draw, wipe with a fist, and blow with your mouth open to fog it up. Uses your camera and microphone, on this device only.' },
    needs: () => ['hands', 'faces'], still: () => !ptr && (CAM.on || !S.touched), uses: () => ({ hands: 1, faces: S.mic ? 3 : 0 }), demo: () => S.touched && !CAM.on,
    status: () => tracks.some(t => t.pinch) ? 'drawing' : tracks.some(t => t.fist) ? 'wiping' : S.breath > .15 ? 'fogging' : `${CAM.hands.length}/2 hands`,
    dock: () => `<label class="cam-slide" title="Brush size">${K.ICON.spark}<input type="range" min="6" max="46" value="${S.brush}" id="fog-brush" aria-label="Brush size"></label><button type="button" class="chip cam-ico" id="fog-undo" title="Undo" aria-label="Undo">${K.ICON.undo}</button><button type="button" class="chip" id="fog-up">Fog up</button><button type="button" class="chip" id="fog-clear">Clear</button>${CAM.on ? `<button type="button" class="chip cam-ico${S.mic ? ' on' : ''}" id="fog-mic" aria-pressed="${S.mic}" title="Breath: open your mouth and blow to add fog" aria-label="Open your mouth and blow to add fog">${K.ICON.mic}</button>` : ''}`,
    bind(root) {
      root.querySelector('#fog-brush').addEventListener('input', e => { S.brush = +e.target.value; try { localStorage.setItem(KEY, S.brush); } catch {} });
      root.querySelector('#fog-undo').addEventListener('click', back);
      root.querySelector('#fog-up').addEventListener('click', () => { keep(); fill(); });
      root.querySelector('#fog-clear').addEventListener('click', () => { keep(); S.v++; fc.clearRect(0, 0, fog.width, fog.height); });
      root.querySelector('#fog-mic')?.addEventListener('click', () => { if (S.mic) { micOff(); K.update(); } else void micOn(); });
      const c = root.querySelector('#cam-canvas'); if (bound === c) return; bound = c;
      c.addEventListener('pointerdown', e => { if (CAM.def !== def) return; const p = at(e); keep(); ptr = pen(p.x, p.y); line(ptr, S.brush * 2 * dpr); try { c.setPointerCapture(e.pointerId); } catch {} if (!S.touched) { S.touched = true; if (!CAM.on) K.update(); } });
      c.addEventListener('pointermove', e => { if (!ptr || CAM.def !== def) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = at(q); chase(ptr, p.x, p.y, 1, .8); } });
      for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, () => { ptr = null; });
    },
    started() { S.touched = false; void micOn(); },
    frame, stop() { micOff(); tracks.length = puffs.length = 0; ptr = null; K.hint(''); }
  };
  window.fogMirrorPage = () => { K.render(def); if (CAM.on && !S.mic) void micOn(); };
})();
