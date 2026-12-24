/* LockInLah — Fog Mirror v3 (10-Round Polish: Exact Cover-Fit Alignment, Creamy Multi-Pass Steam, Droplets, Undo, Mobile Portrait UX) */
(function () {
  const BRUSH_PRESETS = [
    { id: 'fine', label: 'Fine', size: 12 },
    { id: 'med',  label: 'Med',  size: 20 },
    { id: 'bold', label: 'Bold', size: 30 }
  ];

  const STATE = {
    camOn: false,
    micOn: false,
    loadingAI: false,
    aiReady: false,
    aiErr: '',
    facing: 'user',
    mirror: true,
    autoFog: false,
    soundOn: false,
    holdingBreath: false,
    breathLevel: 0,
    handsCount: 0,
    gestureMode: '',
    fps: 0,
    brushIdx: 1
  };

  let handLandmarker = null;
  let camStream = null;
  let micStream = null;
  let audioCtx = null;
  let analyser = null;
  let freqData = null;
  let sfxCtx = null;
  let noiseBuf = null;
  let lastSfxAt = 0;
  let rafId = 0;
  let lastVideoTime = -1;
  let frameCount = 0;
  let fpsStamp = performance.now();
  let lastHandRes = null;

  // Video cover-fit geometry (updated every frame so hand coordinates match pixels 1:1 on mobile portrait & desktop!)
  const VID_FIT = { dw: 720, dh: 460, ox: 0, oy: 0 };

  // Offscreen buffers for 2-pass Gaussian frosted glass + condensation grain + undo ring
  let maskCanvas = null, maskCtx = null;
  let blur1 = null, blur1Ctx = null;
  let blur2 = null, blur2Ctx = null;
  let compCanvas = null, compCtx = null;
  let grainCanvas = null;
  let steamBrush = null;
  let fingerBrush = null;
  let wipeBrush = null;
  const undoStack = [];

  const handTrack = [
    { x: 0, y: 0, mx: 0, my: 0, active: false, mode: '', pinching: false, lostAt: 0 },
    { x: 0, y: 0, mx: 0, my: 0, active: false, mode: '', pinching: false, lostAt: 0 }
  ];
  let mouseDown = false;
  let mouseTrack = { x: 0, y: 0, mx: 0, my: 0, active: false };

  const drops = [];
  const breathPlumes = [];

  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const curBrushSize = () => BRUSH_PRESETS[STATE.brushIdx]?.size || 20;

  function makeRadialBrush(size, stops) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d');
    const r = size * 0.5;
    const g = x.createRadialGradient(r, r, r * 0.04, r, r, r);
    for (const [pos, col] of stops) g.addColorStop(pos, col);
    x.fillStyle = g;
    x.fillRect(0, 0, size, size);
    return c;
  }

  function makeCondensationGrain(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    // Multi-stop cool frosted bathroom glass sheen + gentle edge vignette
    const sheen = x.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, 'rgba(246, 250, 255, 0.36)');
    sheen.addColorStop(0.42, 'rgba(220, 234, 246, 0.28)');
    sheen.addColorStop(0.68, 'rgba(255, 255, 255, 0.38)');
    sheen.addColorStop(1, 'rgba(202, 220, 238, 0.34)');
    x.fillStyle = sheen;
    x.fillRect(0, 0, w, h);

    const vig = x.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.3, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(255,255,255,0)');
    vig.addColorStop(1, 'rgba(180,202,224,0.16)');
    x.fillStyle = vig;
    x.fillRect(0, 0, w, h);

    // Pre-baked microscopic mist droplets (zero per-frame cost!)
    const count = Math.min(3000, Math.round((w * h) / 130));
    for (let i = 0; i < count; i++) {
      const gx = Math.random() * w;
      const gy = Math.random() * h;
      const gr = 0.55 + Math.random() * 1.45;
      x.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.24)' : 'rgba(175,198,220,0.13)';
      x.beginPath(); x.arc(gx, gy, gr, 0, Math.PI * 2); x.fill();
    }
    return c;
  }

  function pushUndo() {
    if (!maskCanvas || !maskCanvas.width || !maskCanvas.height) return;
    const snap = document.createElement('canvas');
    snap.width = maskCanvas.width; snap.height = maskCanvas.height;
    snap.getContext('2d').drawImage(maskCanvas, 0, 0);
    undoStack.push(snap);
    if (undoStack.length > 6) undoStack.shift();
  }

  function popUndo() {
    if (!undoStack.length || !maskCtx || !maskCanvas) return;
    const snap = undoStack.pop();
    maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
    maskCtx.drawImage(snap, 0, 0, maskCanvas.width, maskCanvas.height);
    drops.length = 0;
  }

  function playGlassSfx(kind) {
    if (!STATE.soundOn) return;
    const now = performance.now();
    if (now - lastSfxAt < 340) return;
    lastSfxAt = now;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!sfxCtx) {
        sfxCtx = new AC();
        const len = sfxCtx.sampleRate * 0.6;
        noiseBuf = sfxCtx.createBuffer(1, len, sfxCtx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      if (sfxCtx.state === 'suspended') sfxCtx.resume();
      const t = sfxCtx.currentTime;
      const src = sfxCtx.createBufferSource();
      src.buffer = noiseBuf;
      const flt = sfxCtx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.Q.value = kind === 'wipe' ? 2.6 : 1.4;
      flt.frequency.setValueAtTime(kind === 'wipe' ? 1100 : 520, t);
      flt.frequency.exponentialRampToValueAtTime(kind === 'wipe' ? 680 : 980, t + 0.24);
      const g = sfxCtx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(kind === 'wipe' ? 0.045 : 0.06, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.26);
      src.connect(flt); flt.connect(g); g.connect(sfxCtx.destination);
      src.start(t); src.stop(t + 0.28);
    } catch {}
  }

  function ensureOffscreens(w, h) {
    if (!maskCanvas) {
      maskCanvas = document.createElement('canvas'); maskCtx = maskCanvas.getContext('2d');
      blur1 = document.createElement('canvas'); blur1Ctx = blur1.getContext('2d');
      blur2 = document.createElement('canvas'); blur2Ctx = blur2.getContext('2d');
      compCanvas = document.createElement('canvas'); compCtx = compCanvas.getContext('2d');

      steamBrush = makeRadialBrush(128, [
        [0, 'rgba(255,255,255,0.34)'],
        [0.45, 'rgba(255,255,255,0.18)'],
        [0.82, 'rgba(255,255,255,0.05)'],
        [1, 'rgba(255,255,255,0)']
      ]);
      fingerBrush = makeRadialBrush(64, [
        [0, 'rgba(0,0,0,1)'],
        [0.7, 'rgba(0,0,0,0.98)'],
        [0.88, 'rgba(0,0,0,0.52)'],
        [1, 'rgba(0,0,0,0)']
      ]);
      wipeBrush = makeRadialBrush(128, [
        [0, 'rgba(0,0,0,0.78)'],
        [0.5, 'rgba(0,0,0,0.45)'],
        [0.82, 'rgba(0,0,0,0.14)'],
        [1, 'rgba(0,0,0,0)']
      ]);
    }
    if (maskCanvas.width !== w || maskCanvas.height !== h) {
      let prevCopy = null;
      if (maskCanvas.width > 0 && maskCanvas.height > 0) {
        prevCopy = document.createElement('canvas');
        prevCopy.width = maskCanvas.width; prevCopy.height = maskCanvas.height;
        prevCopy.getContext('2d').drawImage(maskCanvas, 0, 0);
      }
      maskCanvas.width = w; maskCanvas.height = h;
      compCanvas.width = w; compCanvas.height = h;
      blur1.width = Math.max(48, Math.round(w / 6));
      blur1.height = Math.max(36, Math.round(h / 6));
      blur2.width = Math.max(24, Math.round(w / 15));
      blur2.height = Math.max(18, Math.round(h / 15));
      grainCanvas = makeCondensationGrain(w, h);
      if (prevCopy) {
        maskCtx.clearRect(0, 0, w, h);
        maskCtx.drawImage(prevCopy, 0, 0, w, h);
      } else {
        fillFullFog(false);
      }
    }
  }

  function fillFullFog(saveUndo = true) {
    if (!maskCtx || !maskCanvas) return;
    if (saveUndo) pushUndo();
    maskCtx.save();
    maskCtx.globalCompositeOperation = 'source-over';
    maskCtx.fillStyle = 'rgba(255,255,255,0.97)';
    maskCtx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);
    maskCtx.restore();
    drops.length = 0;
    playGlassSfx('steam');
  }

  function clearAllFog() {
    if (!maskCtx || !maskCanvas) return;
    pushUndo();
    maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
    drops.length = 0;
    playGlassSfx('wipe');
  }

  function addSteamPuff(cx, cy, radius, strength = 0.25) {
    if (!maskCtx || !steamBrush) return;
    maskCtx.save();
    maskCtx.globalCompositeOperation = 'source-over';
    maskCtx.globalAlpha = Math.min(1, strength);
    maskCtx.drawImage(steamBrush, cx - radius, cy - radius, radius * 2, radius * 2);
    maskCtx.restore();
  }

  function stampCurve(x0, y0, cx, cy, x1, y1, radius, soft = false) {
    if (!maskCtx) return;
    const brush = soft ? wipeBrush : fingerBrush;
    const dist = Math.hypot(cx - x0, cy - y0) + Math.hypot(x1 - cx, y1 - cy);
    const step = Math.max(1.8, radius * (soft ? 0.28 : 0.16));
    const n = Math.max(1, Math.ceil(dist / step));
    maskCtx.save();
    maskCtx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const mt = 1 - t;
      const px = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
      const py = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
      maskCtx.drawImage(brush, px - radius, py - radius, radius * 2, radius * 2);
    }
    maskCtx.restore();
    if (soft && dist > 10) playGlassSfx('wipe');

    if (!soft && Math.random() < 0.08 && drops.length < 30) {
      drops.push({
        x: x1 + (Math.random() - 0.5) * radius * 0.7,
        y: y1,
        vx: (Math.random() - 0.5) * 0.12,
        vy: 0.28 + Math.random() * 0.55,
        r: 2.5 + Math.random() * 2.8,
        life: 1
      });
    }
  }

  /* ---------- MediaPipe GPU Hand Tracking ---------- */
  async function ensureAI() {
    if (handLandmarker) return true;
    if (STATE.loadingAI) return false;
    STATE.loadingAI = true; STATE.aiErr = ''; updateHud();
    try {
      const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm');
      const fileset = await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
      const modelUrl = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
      try {
        handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: modelUrl, delegate: 'GPU' },
          runningMode: 'VIDEO', numHands: 2,
          minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5
        });
      } catch {
        handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: modelUrl, delegate: 'CPU' },
          runningMode: 'VIDEO', numHands: 2
        });
      }
      STATE.aiReady = true; STATE.loadingAI = false; updateHud();
      return true;
    } catch (e) {
      STATE.loadingAI = false;
      STATE.aiErr = 'Could not load Hand AI: ' + (e?.message || 'check internet');
      updateHud();
      return false;
    }
  }

  function dist2(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  // Exact cover-fit coordinate mapping (pixel-accurate on mobile portrait AND desktop landscape!)
  function toPx(pt) {
    const nx = STATE.mirror ? (1 - pt.x) : pt.x;
    return { x: nx * VID_FIT.dw + VID_FIT.ox, y: pt.y * VID_FIT.dh + VID_FIT.oy };
  }

  function classifyHandAction(lm, prevPinching) {
    const wrist = lm[0];
    const handSize = Math.max(0.06, dist2(wrist, lm[9]));
    const pinchRatio = dist2(lm[4], lm[8]) / handSize;

    const isPinch = prevPinching ? pinchRatio < 0.55 : pinchRatio < 0.43;
    if (isPinch) {
      return { mode: 'draw', pinching: true, pt: { x: (lm[4].x + lm[8].x) * 0.5, y: (lm[4].y + lm[8].y) * 0.5 }, size: handSize };
    }
    const ext = (tip, pip) => dist2(lm[tip], wrist) > dist2(lm[pip], wrist) * 1.15;
    if (ext(8, 6) && ext(12, 10) && ext(16, 14) && ext(20, 18)) {
      const palm = {
        x: (lm[0].x + lm[5].x + lm[9].x + lm[13].x + lm[17].x) * 0.2,
        y: (lm[0].y + lm[5].y + lm[9].y + lm[13].y + lm[17].y) * 0.2
      };
      return { mode: 'wipe', pinching: false, pt: palm, size: handSize };
    }
    return { mode: '', pinching: false, pt: lm[8], size: handSize };
  }

  /* ---------- Spectral Breath-to-Fog Mic Detector (Ignores normal talking!) ---------- */
  async function startMic() {
    if (STATE.micOn) return;
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: false });
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
      const src = audioCtx.createMediaStreamSource(micStream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.72;
      src.connect(analyser);
      freqData = new Uint8Array(analyser.frequencyBinCount);
      STATE.micOn = true;
      updateHud();
    } catch { STATE.micOn = false; }
  }

  function stopMic() {
    if (micStream) { try { micStream.getTracks().forEach(t => t.stop()); } catch {} micStream = null; }
    if (audioCtx) { try { audioCtx.close(); } catch {} audioCtx = null; }
    analyser = null; freqData = null; STATE.micOn = false; STATE.breathLevel = 0;
  }

  function sampleBreath() {
    if (STATE.holdingBreath) {
      STATE.breathLevel = Math.min(1, STATE.breathLevel + 0.12);
      return STATE.breathLevel;
    }
    if (!STATE.micOn || !analyser || !freqData) { STATE.breathLevel *= 0.8; return STATE.breathLevel; }
    analyser.getByteFrequencyData(freqData);
    // Airy breath has strong broadband energy in mid-highs (600–3500 Hz) relative to tonal voice fundamentals
    let low = 0, breathBand = 0;
    for (let i = 2; i < 7; i++) low += freqData[i];
    for (let i = 7; i < 42; i++) breathBand += freqData[i];
    const avgBreath = breathBand / (35 * 255);
    const avgLow = low / (5 * 255);
    const airyBoost = avgBreath > avgLow * 0.45 ? 1 : 0.45;
    const lvl = Math.max(0, Math.min(1, (avgBreath - 0.065) * 4.2 * airyBoost));
    STATE.breathLevel = STATE.breathLevel * 0.68 + lvl * 0.32;
    return STATE.breathLevel;
  }

  function stopAll() {
    cancelAnimationFrame(rafId); rafId = 0;
    if (camStream) { try { camStream.getTracks().forEach(t => t.stop()); } catch {} camStream = null; }
    stopMic();
    STATE.camOn = false; STATE.handsCount = 0; STATE.fps = 0; lastHandRes = null;
  }

  async function startCamera() {
    stopAll();
    STATE.aiErr = '';
    try {
      camStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: STATE.facing, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60 } },
        audio: false
      });
      STATE.camOn = true;
      window.fogMirrorPage();
      const vid = document.getElementById('fog-video');
      if (vid) { vid.srcObject = camStream; await vid.play().catch(() => {}); }
      void ensureAI();
      void startMic();
      startLoop();
    } catch (e) {
      STATE.camOn = false;
      STATE.aiErr = 'Camera unavailable (' + (e?.message || 'denied') + '). Drag with your finger or mouse to draw!';
      window.fogMirrorPage();
    }
  }

  function updateHud() {
    const hud = document.getElementById('fog-hud');
    if (hud) {
      const modeTxt = STATE.gestureMode === 'draw' ? '👌 Drawing' : STATE.gestureMode === 'wipe' ? '✋ Wiping' : STATE.breathLevel > 0.14 ? '💨 Fogging…' : (STATE.aiReady ? 'Ready' : STATE.loadingAI ? 'Loading AI…' : 'Touch / Mouse');
      hud.textContent = `${STATE.handsCount}/2 · ${STATE.fps} FPS · ${modeTxt}`;
    }
    const bar = document.getElementById('fog-breath-bar');
    if (bar) bar.style.width = Math.round(STATE.breathLevel * 100) + '%';
  }

  function startLoop() {
    cancelAnimationFrame(rafId);
    const loop = () => {
      const canvas = document.getElementById('fog-canvas');
      if (!canvas) { stopAll(); return; }
      const ctx = canvas.getContext('2d', { alpha: false });
      const vid = document.getElementById('fog-video');
      const now = performance.now();

      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const cw = Math.round((canvas.clientWidth || 720) * dpr);
      const ch = Math.round((canvas.clientHeight || 460) * dpr);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      ensureOffscreens(cw, ch);

      frameCount++;
      if (now - fpsStamp >= 450) {
        STATE.fps = Math.round((frameCount * 1000) / (now - fpsStamp));
        frameCount = 0; fpsStamp = now;
        updateHud();
      }

      // 1. Draw crisp live reflection + record exact cover-fit rect for 1:1 finger alignment!
      ctx.save();
      if (STATE.camOn && vid && vid.readyState >= 2) {
        const vw = vid.videoWidth || cw, vh = vid.videoHeight || ch;
        const sc = Math.max(cw / vw, ch / vh);
        const dw = vw * sc, dh = vh * sc;
        const ox = (cw - dw) * 0.5, oy = (ch - dh) * 0.5;
        VID_FIT.dw = dw; VID_FIT.dh = dh; VID_FIT.ox = ox; VID_FIT.oy = oy;
        if (STATE.mirror) { ctx.translate(cw, 0); ctx.scale(-1, 1); }
        ctx.drawImage(vid, ox, oy, dw, dh);
      } else {
        VID_FIT.dw = cw; VID_FIT.dh = ch; VID_FIT.ox = 0; VID_FIT.oy = 0;
        const bg = ctx.createLinearGradient(0, 0, cw, ch);
        bg.addColorStop(0, '#1e293b'); bg.addColorStop(1, '#334155');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, cw, ch);
      }
      ctx.restore();

      // 2. Hand Tracking -> Smooth Bezier Pinch Draw & Palm Wipe
      if (STATE.camOn && handLandmarker && vid && vid.readyState >= 2 && vid.currentTime !== lastVideoTime) {
        lastVideoTime = vid.currentTime;
        try {
          lastHandRes = handLandmarker.detectForVideo(vid, now);
          STATE.handsCount = lastHandRes?.landmarks?.length || 0;
        } catch {}
      }

      const lms = lastHandRes?.landmarks || [];
      let curMode = '';
      const cursors = [];
      const brushPx = curBrushSize() * dpr;
      for (let i = 0; i < 2; i++) {
        const lm = lms[i];
        const tr = handTrack[i];
        if (!lm) {
          if (tr.active && !tr.lostAt) tr.lostAt = now;
          if (now - tr.lostAt > 95) { tr.active = false; tr.mode = ''; tr.pinching = false; }
          continue;
        }
        tr.lostAt = 0;
        const act = classifyHandAction(lm, tr.pinching);
        tr.pinching = act.pinching;
        const raw = toPx(act.pt);

        if (act.mode) {
          curMode = act.mode;
          const moveDist = tr.active ? Math.hypot(raw.x - tr.x, raw.y - tr.y) : 0;
          const alpha = Math.min(0.75, Math.max(0.28, moveDist / (38 * dpr)));
          const nx = tr.active && tr.mode === act.mode ? tr.x + (raw.x - tr.x) * alpha : raw.x;
          const ny = tr.active && tr.mode === act.mode ? tr.y + (raw.y - tr.y) * alpha : raw.y;
          const rad = act.mode === 'wipe' ? Math.max(46 * dpr, act.size * Math.min(VID_FIT.dw, VID_FIT.dh) * 0.45) : brushPx;

          if (tr.active && tr.mode === act.mode) {
            const mx = (tr.x + nx) * 0.5, my = (tr.y + ny) * 0.5;
            stampCurve(tr.mx, tr.my, tr.x, tr.y, mx, my, rad, act.mode === 'wipe');
            tr.mx = mx; tr.my = my;
          } else {
            pushUndo();
            stampCurve(nx, ny, nx, ny, nx, ny, rad, act.mode === 'wipe');
            tr.mx = nx; tr.my = ny;
          }
          tr.x = nx; tr.y = ny; tr.active = true; tr.mode = act.mode;
          cursors.push({ x: nx, y: ny, mode: act.mode, rad });
        } else {
          tr.active = false; tr.mode = '';
          cursors.push({ x: raw.x, y: raw.y, mode: 'hover', rad: 6 * dpr });
        }
      }
      STATE.gestureMode = curMode;

      // 3. Organic Expanding Breath Steam Clouds
      const breath = sampleBreath();
      if (breath > 0.13) {
        if (Math.random() < 0.78) {
          breathPlumes.push({
            x: cw * (0.5 + (Math.random() - 0.5) * 0.26),
            y: ch * (0.55 + (Math.random() - 0.5) * 0.18),
            r: (42 + breath * 50) * dpr,
            maxR: (125 + breath * 165) * dpr,
            strength: 0.08 + breath * 0.15
          });
        }
        updateHud();
      } else if (STATE.autoFog) {
        maskCtx.save();
        maskCtx.globalCompositeOperation = 'source-over';
        maskCtx.fillStyle = 'rgba(255,255,255,0.0035)';
        maskCtx.fillRect(0, 0, cw, ch);
        maskCtx.restore();
      }

      for (let i = breathPlumes.length - 1; i >= 0; i--) {
        const bp = breathPlumes[i];
        addSteamPuff(bp.x, bp.y, bp.r, bp.strength);
        bp.r += 5.5 * dpr;
        bp.strength *= 0.89;
        if (bp.r >= bp.maxR || bp.strength < 0.01) breathPlumes.splice(i, 1);
      }

      // 4. Water droplets trickling smoothly down wet carved trails
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        const nx = d.x + d.vx + Math.sin(d.y * 0.04) * 0.14 * dpr;
        const ny = d.y + d.vy * dpr;
        stampCurve(d.x, d.y, d.x, (d.y + ny) * 0.5, nx, ny, d.r * dpr, false);
        d.x = nx; d.y = ny;
        d.vy = Math.min(2.2, d.vy + 0.014);
        d.life -= 0.006;
        if (d.life <= 0 || d.y > ch + 14) drops.splice(i, 1);
      }

      // 5. Two-Pass Creamy Gaussian Frosted Glass Composite (60 FPS)
      blur1Ctx.imageSmoothingEnabled = true; blur1Ctx.imageSmoothingQuality = 'high';
      blur2Ctx.imageSmoothingEnabled = true; blur2Ctx.imageSmoothingQuality = 'high';
      blur1Ctx.drawImage(canvas, 0, 0, blur1.width, blur1.height);
      blur2Ctx.drawImage(blur1, 0, 0, blur2.width, blur2.height);
      blur1Ctx.drawImage(blur2, 0, 0, blur1.width, blur1.height);

      compCtx.clearRect(0, 0, cw, ch);
      compCtx.globalCompositeOperation = 'source-over';
      compCtx.drawImage(maskCanvas, 0, 0);
      compCtx.globalCompositeOperation = 'source-in';
      compCtx.imageSmoothingEnabled = true;
      compCtx.imageSmoothingQuality = 'high';
      compCtx.drawImage(blur1, 0, 0, cw, ch);
      if (grainCanvas) compCtx.drawImage(grainCanvas, 0, 0);

      // Subtle physical wet-rim shadow where frosted steam meets cleared mirror
      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.24)';
      ctx.shadowBlur = 4 * dpr;
      ctx.shadowOffsetY = 1 * dpr;
      ctx.drawImage(compCanvas, 0, 0);
      ctx.restore();

      // 6. Glassy Specular Water Droplets
      if (drops.length) {
        ctx.save();
        for (const d of drops) {
          const dr = d.r * dpr;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
          ctx.beginPath(); ctx.arc(d.x, d.y + 1.2 * dpr, dr, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(235, 245, 255, 0.45)';
          ctx.beginPath(); ctx.arc(d.x, d.y, dr, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.beginPath(); ctx.arc(d.x - dr * 0.3, d.y - dr * 0.3, dr * 0.34, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // Clean minimal cursor dot
      for (const c of cursors) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.mode === 'wipe' ? c.rad * 0.55 : c.mode === 'draw' ? brushPx * 0.48 : 5 * dpr, 0, Math.PI * 2);
        if (c.mode === 'hover') {
          ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
        } else {
          ctx.strokeStyle = c.mode === 'draw' ? 'rgba(255,255,255,0.88)' : 'rgba(224,242,254,0.65)';
          ctx.lineWidth = (c.mode === 'draw' ? 2 : 1.5) * dpr;
          ctx.stroke();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
  }

  window.fogMirrorPage = function fogMirrorPage() {
    if (typeof setAppView === 'function') setAppView('fog'); else if (typeof VIEW !== 'undefined') VIEW = 'fog';
    const root = document.getElementById('app');
    if (!root) return;

    const curBrush = BRUSH_PRESETS[STATE.brushIdx] || BRUSH_PRESETS[1];

    root.innerHTML = `<div class="gm-page cam-game-page" style="max-width:960px;margin:0 auto;display:grid;gap:10px">
      <header class="dashboard-head gm-head" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap;min-width:0">
          <button type="button" class="backbtn" id="fog-back" data-a="games" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <div style="min-width:0">
            <h2 style="margin:0;font-size:clamp(18px,4vw,24px)">Fog Mirror</h2>
            <p class="mut" style="margin:0;font-size:11.5px">👌 Pinch draw · ✋ Palm wipe · 💨 Breathe to fog</p>
          </div>
        </div>
        <div class="row" style="gap:5px;align-items:center;flex-wrap:nowrap">
          <button type="button" class="chip" id="fog-undo" style="min-height:34px;padding:3px 10px;font-size:12px" title="Undo stroke">↩</button>
          <button type="button" class="chip" id="fog-refog" style="min-height:34px;padding:3px 10px;font-size:12px">🌫️ Fog</button>
          <button type="button" class="chip" id="fog-clear" style="min-height:34px;padding:3px 10px;font-size:12px">✨ Clear</button>
          <button type="button" class="chip" id="fog-snap" style="min-height:34px;padding:3px 10px;font-size:12px" title="Save Photo">📸</button>
        </div>
      </header>

      <section class="card cam-stage-card" style="padding:8px;display:grid;gap:8px">
        <div id="fog-stage" class="cam-stage">
          <video id="fog-video" playsinline muted style="display:none"></video>
          <canvas id="fog-canvas" style="width:100%;height:100%;display:block;touch-action:none;cursor:crosshair"></canvas>

          <div id="fog-hud" class="cam-hud-pill">
            ${STATE.handsCount}/2 · ${STATE.fps} FPS · ${STATE.aiReady ? 'Ready' : 'Touch / Mouse'}
          </div>

          <div style="position:absolute;top:10px;right:10px;display:flex;gap:6px;align-items:center">
            ${STATE.micOn ? `<div class="cam-hud-pill" style="position:static;display:flex;align-items:center;gap:5px">
              <span>💨</span>
              <div style="width:38px;height:5px;border-radius:999px;background:rgba(255,255,255,0.2);overflow:hidden"><div id="fog-breath-bar" style="width:0%;height:100%;background:#7dd3fc;transition:width .08s"></div></div>
            </div>` : ''}
            <button type="button" class="cam-hud-pill" id="fog-fs" style="position:static;cursor:pointer" title="Fullscreen" aria-label="Fullscreen">⛶</button>
          </div>

          ${!STATE.camOn ? `<div style="position:absolute;inset:0;display:grid;place-items:center;padding:16px;text-align:center;pointer-events:none">
            <div style="max-width:320px;display:grid;gap:9px;justify-items:center;pointer-events:auto;padding:16px;border-radius:16px;background:rgba(15,23,42,0.74);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,0.14)">
              <div style="font-size:32px">🪞👌💨</div>
              <b style="font-size:15.5px;color:#fff">Start Steamy Mirror</b>
              <p style="margin:0;font-size:12px;color:#cbd5e1">Pinch to draw, wave palm to wipe, and breathe into mic to fog up — or drag with your finger!</p>
              <button type="button" class="btn" id="fog-start-cam" style="min-height:38px;padding:6px 20px;font-size:13px">📷 Start Mirror</button>
            </div>
          </div>` : ''}

          <div class="cam-dock">
            <button type="button" class="${STATE.camOn ? 'btn alt' : 'btn'}" id="fog-cam-toggle" style="min-height:34px;padding:3px 12px;font-size:12px">${STATE.camOn ? '⏹ Stop' : '📷 Mirror'}</button>
            <button type="button" class="chip" id="fog-breathe-hold" style="min-height:34px;padding:3px 10px;font-size:12px" title="Hold to puff steam">💨 Steam</button>
            <button type="button" class="chip" id="fog-brush" style="min-height:34px;padding:3px 10px;font-size:12px" title="Brush size">✏️ ${curBrush.label}</button>
            <button type="button" class="chip${STATE.micOn ? ' on' : ''}" id="fog-mic-toggle" style="min-height:34px;padding:3px 9px;font-size:12px" title="Breath Mic">🎙️</button>
            <button type="button" class="chip${STATE.autoFog ? ' on' : ''}" id="fog-auto" style="min-height:34px;padding:3px 9px;font-size:12px" title="Gradual Auto-Fog">🌫️</button>
            <button type="button" class="chip" id="fog-flip" style="min-height:34px;padding:3px 9px;font-size:12px" title="Flip Camera">🔄</button>
          </div>
        </div>

        ${STATE.aiErr ? `<div style="padding:8px 12px;border-radius:10px;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.4);color:#f87171;font-size:12px">${esc(STATE.aiErr)}</div>` : ''}
      </section>
    </div>`;

    if (STATE.camOn && camStream) {
      const vid = document.getElementById('fog-video');
      if (vid && vid.srcObject !== camStream) { vid.srcObject = camStream; vid.play().catch(() => {}); }
    }
    startLoop();

    const canvas = document.getElementById('fog-canvas');
    if (canvas) {
      const getPos = e => {
        const rect = canvas.getBoundingClientRect();
        return { x: (e.clientX - rect.left) * (canvas.width / rect.width), y: (e.clientY - rect.top) * (canvas.height / rect.height) };
      };
      canvas.addEventListener('pointerdown', e => {
        mouseDown = true;
        pushUndo();
        canvas.setPointerCapture?.(e.pointerId);
        const p = getPos(e);
        const dpr = Math.min(1.5, window.devicePixelRatio || 1);
        mouseTrack = { x: p.x, y: p.y, mx: p.x, my: p.y, active: true };
        stampCurve(p.x, p.y, p.x, p.y, p.x, p.y, curBrushSize() * dpr, false);
      });
      canvas.addEventListener('pointermove', e => {
        if (!mouseDown || !mouseTrack.active) return;
        const p = getPos(e);
        const dpr = Math.min(1.5, window.devicePixelRatio || 1);
        const mx = (mouseTrack.x + p.x) * 0.5, my = (mouseTrack.y + p.y) * 0.5;
        stampCurve(mouseTrack.mx, mouseTrack.my, mouseTrack.x, mouseTrack.y, mx, my, curBrushSize() * dpr, false);
        mouseTrack.x = p.x; mouseTrack.y = p.y; mouseTrack.mx = mx; mouseTrack.my = my;
      });
      const stopDraw = () => { mouseDown = false; mouseTrack.active = false; };
      canvas.addEventListener('pointerup', stopDraw);
      canvas.addEventListener('pointercancel', stopDraw);
    }

    root.querySelector('#fog-back')?.addEventListener('click', stopAll);
    root.querySelector('#fog-start-cam')?.addEventListener('click', startCamera);
    root.querySelector('#fog-cam-toggle')?.addEventListener('click', () => { if (STATE.camOn) { stopAll(); fogMirrorPage(); } else void startCamera(); });
    root.querySelector('#fog-mic-toggle')?.addEventListener('click', async () => { if (STATE.micOn) { stopMic(); fogMirrorPage(); } else { await startMic(); fogMirrorPage(); } });
    root.querySelector('#fog-auto')?.addEventListener('click', () => { STATE.autoFog = !STATE.autoFog; fogMirrorPage(); });
    root.querySelector('#fog-brush')?.addEventListener('click', () => { STATE.brushIdx = (STATE.brushIdx + 1) % BRUSH_PRESETS.length; fogMirrorPage(); });
    root.querySelector('#fog-flip')?.addEventListener('click', () => {
      STATE.facing = STATE.facing === 'user' ? 'environment' : 'user';
      STATE.mirror = STATE.facing === 'user';
      if (STATE.camOn) void startCamera();
    });
    root.querySelector('#fog-undo')?.addEventListener('click', popUndo);
    root.querySelector('#fog-refog')?.addEventListener('click', () => fillFullFog(true));
    root.querySelector('#fog-clear')?.addEventListener('click', clearAllFog);
    root.querySelector('#fog-fs')?.addEventListener('click', () => {
      const st = document.getElementById('fog-stage');
      if (!st) return;
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      else st.requestFullscreen?.().catch(() => {});
    });
    const holdBtn = root.querySelector('#fog-breathe-hold');
    if (holdBtn) {
      holdBtn.addEventListener('pointerdown', e => { e.preventDefault(); STATE.holdingBreath = true; });
      const endHold = () => { STATE.holdingBreath = false; };
      holdBtn.addEventListener('pointerup', endHold);
      holdBtn.addEventListener('pointerleave', endHold);
      holdBtn.addEventListener('pointercancel', endHold);
    }
    root.querySelector('#fog-snap')?.addEventListener('click', () => {
      const c = document.getElementById('fog-canvas');
      if (!c) return;
      const a = document.createElement('a');
      a.download = `fog-mirror-${Date.now()}.png`;
      a.href = c.toDataURL('image/png');
      a.click();
    });
  };
})();
