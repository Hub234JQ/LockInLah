/* LockInLah - Fog Mirror tab of the Anime Cam page. A realistic foggy mirror: pinch to draw, wipe with a fist, breathe or blow to condense organic fog on the glass. */
(function () {
  const K = window.camKit, { CAM, toPx, fx } = K, KEY = 'amlq-fog-brush';
  const S = { mic: false, micErr: false, brush: Number(localStorage.getItem(KEY)) || 20, breath: 0, touched: false, v: 1, cleared: false };
  const fog = document.createElement('canvas'), fc = fog.getContext('2d'), undo = [], puffs = [], vapors = [];
  let cloudBrushes = null, wipeBrush = null, dpr = 1;

  function soft(stops) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
    stops.forEach(([p, a]) => g.addColorStop(p, `rgba(255,255,255,${a})`));
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c;
  }
  /* irregular multi-lobe cloud stamps so exhaled condensation blooms organically instead of stamping identical circles */
  function makeCloudBrush(seed) {
    const c = document.createElement('canvas'); c.width = c.height = 160;
    const x = c.getContext('2d');
    const lobe = (cx, cy, r, a) => {
      const g = x.createRadialGradient(cx, cy, 1, cx, cy, r);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(.42, `rgba(255,255,255,${a * .52})`);
      g.addColorStop(.78, `rgba(255,255,255,${a * .14})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2);
    };
    lobe(80, 80, 56, .42);
    for (let i = 0; i < 6; i++) {
      const ang = seed * 1.9 + i * 1.047 + Math.sin(seed + i * 2.3) * .28;
      const dist = 16 + ((i * 19 + seed * 11) % 18);
      lobe(80 + Math.cos(ang) * dist, 80 + Math.sin(ang) * dist, 36 + ((i * 13 + seed * 7) % 18), .22);
    }
    return c;
  }
  function fit(w, h) {
    cloudBrushes ||= [makeCloudBrush(1), makeCloudBrush(2), makeCloudBrush(3)];
    wipeBrush ||= soft([[0, .92], [.5, .62], [.8, .2], [1, 0]]);
    if (fog.width === w && fog.height === h) return;
    let old = null;
    if (S.made) { old = document.createElement('canvas'); old.width = fog.width; old.height = fog.height; old.getContext('2d').drawImage(fog, 0, 0); }
    fog.width = w; fog.height = h; undo.length = 0; S.made = true; S.v++;
    if (old) fc.drawImage(old, 0, 0, w, h); else fill();
  }
  function fill() { S.v++; S.cleared = false; fc.globalCompositeOperation = 'source-over'; fc.globalAlpha = 1; fc.fillStyle = '#fff'; fc.fillRect(0, 0, fog.width, fog.height); }
  function keep() { const c = document.createElement('canvas'); c.width = Math.ceil(fog.width / 2); c.height = Math.ceil(fog.height / 2); c.getContext('2d').drawImage(fog, 0, 0, c.width, c.height); undo.push(c); if (undo.length > 12) undo.shift(); }
  function back() { const c = undo.pop(); if (!c) return; S.v++; fc.globalCompositeOperation = 'copy'; fc.drawImage(c, 0, 0, fog.width, fog.height); fc.globalCompositeOperation = 'source-over'; }

  /* ---------- drawing: eased fingertip line & distance-based cloth wipe ---------- */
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

  /* ---------- realistic breath detection: detects gentle warm "haaaah" AND pursed "whooo" blowing while rejecting steady fans & speech ---------- */
  let micStream = null, actx = null, an = null, bins = null, micAsk = 0;
  function wakeAudio() { if (actx && actx.state === 'suspended') actx.resume().catch(() => {}); }
  async function micOn() {
    const mine = ++micAsk; S.micErr = false;
    try {
      let got;
      try {
        got = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      } catch {
        got = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      if (mine !== micAsk || CAM.def !== def || !CAM.on) { got.getTracks().forEach(t => t.stop()); return; }
      micStream = got;
      const AC = window.AudioContext || window.webkitAudioContext;
      actx = new AC();
      await actx.resume().catch(() => {});
      an = actx.createAnalyser(); an.fftSize = 512; an.smoothingTimeConstant = .62;
      actx.createMediaStreamSource(got).connect(an);
      bins = new Uint8Array(an.frequencyBinCount);
      S.mic = true; roomAir = -1; roomLow = -1;
    } catch { S.mic = false; S.micErr = true; }
    K.update();
  }
  function micOff() {
    micAsk++; micStream?.getTracks().forEach(t => t.stop()); actx?.close?.().catch?.(() => {});
    micStream = actx = an = null; S.mic = false; S.breath = 0; roomAir = -1; roomLow = -1;
    mouth.open = false; mouth.last = null;
  }

  const mouth = { open: false, since: 0, last: null };
  let roomAir = -1, roomLow = -1, lastSpawn = 0;

  /* Detects wide warm breath ("haaaah"), pursed blowing ("whooo"), or MediaPipe jawOpen blendshape */
  function readMouth(now, faceOverride) {
    const f = faceOverride !== undefined ? faceOverride : CAM.faces[0];
    const l = f?.lm;
    if (!l) {
      if (mouth.last && now - mouth.last.at > 650) mouth.open = false;
      return { open: mouth.open, pt: mouth.last && now - mouth.last.at <= 1400 ? mouth.last : null, hasFace: false };
    }
    const W = CAM.wide || 1, H = CAM.high || 1;
    const d = (a, b) => Math.hypot((l[a].x - l[b].x) * W, (l[a].y - l[b].y) * H);
    const faceH = Math.max(1, d(10, 152)), faceW = Math.max(1, d(234, 454));
    const lipGap = d(13, 14) / faceH;
    const mouthW = d(61, 291) / faceW;
    const jaw = f.bs?.jawOpen || 0;
    const pursed = lipGap > .007 && mouthW < .36;
    const isOpen = lipGap > .017 || jaw > .08 || pursed;
    if (isOpen) { if (!mouth.open) { mouth.open = true; mouth.since = now; } }
    else if (lipGap < .011 && jaw < .04) mouth.open = false;
    const pt = toPx({ x: (l[13].x + l[14].x) / 2, y: (l[13].y + l[14].y) / 2 });
    mouth.last = { x: pt.x, y: pt.y, at: now, faceH };
    return { open: mouth.open && now - mouth.since > 70, pt: mouth.last, hasFace: true };
  }

  /* Spectral breath classifier: separates warm broadband breath & direct wind puffs from steady room fans and harmonic speech */
  function scoreSpectrum(freqBins, mouthIsOpen, hasFace) {
    let low = 0, air = 0, midSum = 0, midPeak = 0;
    /* wind buffeting on a mic capsule sits primarily in sub-300 Hz (bins 1..3), below most vocal formants */
    const lowEnd = Math.min(4, freqBins.length);
    for (let i = 1; i < lowEnd; i++) low += freqBins[i];
    low /= Math.max(1, lowEnd - 1) * 255;

    const midEnd = Math.min(14, freqBins.length);
    for (let i = 2; i < midEnd; i++) { const v = freqBins[i]; midSum += v; if (v > midPeak) midPeak = v; }
    const midMean = midSum / Math.max(1, midEnd - 2);
    const tonalRatio = midMean > 6 ? midPeak / midMean : 1; // harmonic speech/music has sharp peaks (> 3.2); breath is flat noise (~1.2-2.4)

    const airStart = 10, airEnd = Math.min(72, freqBins.length);
    for (let i = airStart; i < airEnd; i++) air += freqBins[i];
    air /= Math.max(1, airEnd - airStart) * 255;

    /* minimum-tracking noise floor: adapts downward immediately, upward very slowly ONLY when quiet so breath is never erased */
    if (roomAir < 0) { roomAir = air; roomLow = low; }
    else if (!mouthIsOpen && air < roomAir + .035) {
      roomAir += (air - roomAir) * (air < roomAir ? .18 : .006);
      roomLow += (low - roomLow) * (low < roomLow ? .18 : .006);
    } else if (air < roomAir) {
      roomAir += (air - roomAir) * .15;
    }

    const airDelta = Math.max(0, air - roomAir);
    const windDelta = Math.max(0, low - roomLow);
    const speechDamp = tonalRatio > 3.2 ? .18 : 1;

    let raw = 0;
    if (mouthIsOpen) {
      /* mouth visibly open or pursed: sensitive to both gentle warm "haaaah" hiss AND direct "whooo" blow puff */
      raw = Math.max((airDelta - .012) * 8.5, (windDelta - .055) * 4.2 + airDelta * 3.5) * speechDamp;
    } else if (!hasFace || (windDelta > .11 && airDelta > .018) || airDelta > .048) {
      /* close-up blowing where camera loses face landmarks, or unmistakable direct blow into the phone mic */
      raw = Math.max((airDelta - .036) * 6.5, (windDelta - .095) * 3.6 + (airDelta - .015) * 3.5) * speechDamp;
    }
    return Math.max(0, Math.min(1, raw));
  }

  function breath(now) {
    wakeAudio();
    const m = readMouth(now);
    let v = 0;
    if (an) {
      an.getByteFrequencyData(bins);
      v = scoreSpectrum(bins, m.open, m.hasFace);
    }
    S.breath += (v - S.breath) * (v > S.breath ? .42 : .24);
    return { level: S.breath, mouth: m };
  }

  function blow(cw, ch, now, k) {
    const { level: b, mouth: m } = breath(now);
    if (b > .08 && now - lastSpawn > 48) {
      lastSpawn = now;
      const origin = m.pt || { x: cw * .5, y: ch * .62, faceH: Math.min(cw, ch) * .35 };
      const spread = Math.min(cw, ch) * (.045 + b * .045);
      /* condensation cloud settling onto the cold glass */
      if (puffs.length < 34) {
        const ang = Math.random() * 6.283, rad = Math.random() * spread;
        puffs.push({
          x: origin.x + Math.cos(ang) * rad,
          y: origin.y + Math.sin(ang) * rad * .75,
          vx: (Math.random() - .5) * .6 * dpr,
          vy: -(0.35 + b * .55) * dpr, // warm breath rises subtly on cold glass
          r: (22 + b * 22) * dpr,
          max: (95 + b * 175) * dpr,
          a: .075 + b * .16,
          rot: Math.random() * 6.283,
          brush: cloudBrushes[Math.floor(Math.random() * cloudBrushes.length)]
        });
      }
      /* transient visible warm vapor mist swirling in front of the glass before vanishing */
      if (vapors.length < 18) {
        vapors.push({
          x: origin.x + (Math.random() - .5) * 32 * dpr,
          y: origin.y + (Math.random() - .5) * 20 * dpr,
          vx: (Math.random() - .5) * 1.4 * dpr,
          vy: -(1.1 + b * 1.6) * dpr,
          r: (28 + b * 24) * dpr,
          max: (125 + b * 160) * dpr,
          life: 1,
          a: .16 + b * .22,
          rot: Math.random() * 6.283,
          brush: cloudBrushes[Math.floor(Math.random() * cloudBrushes.length)]
        });
      }
    }
    /* stamp organically expanding condensation onto the persistent fog mask */
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i]; S.v++; S.cleared = false;
      fc.save();
      fc.globalCompositeOperation = 'source-over';
      fc.globalAlpha = p.a;
      fc.translate(p.x, p.y); fc.rotate(p.rot);
      fc.drawImage(p.brush, -p.r, -p.r, p.r * 2, p.r * 2);
      fc.restore();
      p.x += p.vx * k; p.y += p.vy * k;
      p.r += Math.max(1.4 * dpr, (p.max - p.r) * .11) * k; // fast initial bloom, decelerates softly like real steam
      p.a *= .91 ** k;
      if (p.r >= p.max * .98 || p.a < .009) puffs.splice(i, 1);
    }
    fc.globalAlpha = 1;
  }

  function drawVapors(ctx, k) {
    if (!vapors.length) return;
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (let i = vapors.length - 1; i >= 0; i--) {
      const v = vapors[i];
      v.x += v.vx * k; v.y += v.vy * k;
      v.r += (v.max - v.r) * .085 * k;
      v.life -= .038 * k;
      if (v.life <= 0) { vapors.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = v.a * Math.sin(Math.max(0, v.life) * Math.PI);
      ctx.translate(v.x, v.y); ctx.rotate(v.rot + (1 - v.life) * .4);
      ctx.drawImage(v.brush, -v.r, -v.r, v.r * 2, v.r * 2);
      ctx.restore();
    }
    ctx.restore();
  }

  const plain = document.createElement('canvas'), layer = document.createElement('canvas');
  let lastFrameAt = 0;
  function frame(ctx, o) {
    const k = Math.max(.25, Math.min(3, (o.now - (lastFrameAt || o.now - 16.7)) / 16.7)); lastFrameAt = o.now;
    dpr = o.dpr; CAM.wide = o.cw; CAM.high = o.ch; fit(o.cw, o.ch); readHands(o.now, o.fresh);
    if (o.live) blow(o.cw, o.ch, o.now, k);
    if (o.live && fx.ready('fog') && fx.ready('blur') && fx.ready('copy')) ctx.drawImage(fx.fog(o.vid, fog, o.cw, o.ch, S.v), 0, 0, o.cw, o.ch);
    else {
      const scene = c => { if (o.live) K.drawVideo(c, o.cw, o.vid); else { const g = c.createLinearGradient(0, 0, o.cw, o.ch); g.addColorStop(0, '#3a2f4f'); g.addColorStop(.55, '#5a4560'); g.addColorStop(1, '#233049'); c.fillStyle = g; c.fillRect(0, 0, o.cw, o.ch); } };
      scene(ctx); plain.width = 48; plain.height = Math.round(48 * o.ch / o.cw); const p = plain.getContext('2d'); p.drawImage(ctx.canvas, 0, 0, plain.width, plain.height);
      if (layer.width !== o.cw || layer.height !== o.ch) { layer.width = o.cw; layer.height = o.ch; } const l = layer.getContext('2d'); l.globalCompositeOperation = 'copy'; l.drawImage(fog, 0, 0); l.globalCompositeOperation = 'source-atop'; l.imageSmoothingQuality = 'high'; l.drawImage(plain, 0, 0, o.cw, o.ch); l.fillStyle = 'rgba(232,229,243,.52)'; l.fillRect(0, 0, o.cw, o.ch); ctx.drawImage(layer, 0, 0);
    }
    if (!o.photo) { drawVapors(ctx, k); cursors(ctx, o.t); }
    if (o.live) {
      let tip = '';
      if (S.micErr) tip = 'Microphone is blocked — allow mic access to blow fog, or tap Fog up';
      else if (S.cleared && S.mic) tip = 'Breathe gently ("haaaah") or blow at the screen to condense fog';
      else if (!S.touched && !undo.length) tip = 'Pinch to draw · Wipe with a fist · Blow at the glass to fog it up';
      K.hint(tip);
    }
  }

  let ptr = null, bound = null;
  const at = e => { const c = bound, r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * c.width / r.width, y: (e.clientY - r.top) * c.height / r.height }; };
  const def = {
    tab: 'fog', view: 'fog', effects: ['fog', 'blur', 'copy'], noCam: 'You can still draw on the glass with your finger or mouse.',
    start: { title: 'Fog Mirror', text: 'Pinch to draw, wipe with a fist, and breathe or blow at the screen to fog it up. Uses your camera and microphone, on this device only.' },
    needs: () => ['hands', 'faces'],
    still: () => !ptr && !puffs.length && !vapors.length && S.breath < .04 && (CAM.on || !S.touched),
    uses: () => ({ hands: 1, faces: S.mic ? 2 : 0 }),
    demo: () => S.touched && !CAM.on,
    status: () => tracks.some(t => t.pinch) ? 'drawing' : tracks.some(t => t.fist) ? 'wiping' : S.breath > .08 ? 'fogging…' : `${CAM.hands.length}/2 hands`,
    dock: () => `<label class="cam-slide" title="Brush size">${K.ICON.spark}<input type="range" min="6" max="46" value="${S.brush}" id="fog-brush" aria-label="Brush size"></label><button type="button" class="chip cam-ico" id="fog-undo" title="Undo" aria-label="Undo">${K.ICON.undo}</button><button type="button" class="chip" id="fog-up">Fog up</button><button type="button" class="chip" id="fog-clear">Clear</button>${CAM.on ? `<button type="button" class="chip cam-ico${S.mic ? ' on' : ''}" id="fog-mic" aria-pressed="${S.mic}" title="Breath: breathe or blow to add fog" aria-label="Breathe or blow to add fog">${K.ICON.mic}</button>` : ''}`,
    bind(root) {
      root.querySelector('#fog-brush').addEventListener('input', e => { S.brush = +e.target.value; try { localStorage.setItem(KEY, S.brush); } catch {} });
      root.querySelector('#fog-undo').addEventListener('click', () => { wakeAudio(); back(); });
      root.querySelector('#fog-up').addEventListener('click', () => { wakeAudio(); keep(); fill(); });
      root.querySelector('#fog-clear').addEventListener('click', () => { wakeAudio(); keep(); S.v++; S.cleared = true; fc.clearRect(0, 0, fog.width, fog.height); });
      root.querySelector('#fog-mic')?.addEventListener('click', () => { if (S.mic) { micOff(); K.update(); } else void micOn(); });
      const c = root.querySelector('#cam-canvas'); if (bound === c) return; bound = c;
      c.addEventListener('pointerdown', e => { wakeAudio(); if (CAM.def !== def) return; const p = at(e); keep(); ptr = pen(p.x, p.y); line(ptr, S.brush * 2 * dpr); try { c.setPointerCapture(e.pointerId); } catch {} if (!S.touched) { S.touched = true; if (!CAM.on) K.update(); } });
      c.addEventListener('pointermove', e => { if (!ptr || CAM.def !== def) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = at(q); chase(ptr, p.x, p.y, 1, .8); } });
      for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, () => { ptr = null; });
    },
    started() { S.touched = false; S.cleared = false; void micOn(); },
    frame,
    stop() { micOff(); tracks.length = puffs.length = vapors.length = 0; ptr = null; S.cleared = false; K.hint(''); }
  };
  window._fogInternals = { S, readMouth, scoreSpectrum, puffs, vapors, reset: () => { def.stop(); roomAir = -1; roomLow = -1; } };
  window.fogMirrorPage = () => { K.render(def); if (CAM.on && !S.mic) void micOn(); };
})();
