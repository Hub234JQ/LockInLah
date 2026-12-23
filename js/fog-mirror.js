/* LockInLah — Fog Mirror v2 (Photorealistic 60 FPS Frosted Glass · Bezier Wet Strokes · Droplets · Breath Steam) */
(function () {
  const STATE = {
    camOn: false,
    micOn: false,
    loadingAI: false,
    aiReady: false,
    aiErr: '',
    facing: 'user',
    mirror: true,
    autoFog: false,
    breathLevel: 0,
    handsCount: 0,
    gestureMode: '',
    fps: 0,
    brushSize: 19
  };

  let handLandmarker = null;
  let camStream = null;
  let micStream = null;
  let audioCtx = null;
  let analyser = null;
  let freqData = null;
  let rafId = 0;
  let lastVideoTime = -1;
  let frameCount = 0;
  let fpsStamp = performance.now();
  let lastHandRes = null;

  // Offscreen buffers for 2-pass creamy Gaussian frosted glass + condensation grain
  let maskCanvas = null, maskCtx = null;
  let blur1 = null, blur1Ctx = null;
  let blur2 = null, blur2Ctx = null;
  let compCanvas = null, compCtx = null;
  let grainCanvas = null;
  let steamBrush = null;
  let fingerBrush = null;
  let wipeBrush = null;

  // Per-hand smooth spline state with pinch hysteresis (eliminates jagged lines & pinch flicker!)
  const handTrack = [
    { x: 0, y: 0, mx: 0, my: 0, active: false, mode: '', pinching: false, lostAt: 0 },
    { x: 0, y: 0, mx: 0, my: 0, active: false, mode: '', pinching: false, lostAt: 0 }
  ];
  let mouseDown = false;
  let mouseTrack = { x: 0, y: 0, mx: 0, my: 0, active: false };

  // Realistic refractive water droplets rolling smoothly down wet streaks
  const drops = [];
  // Active expanding breath cloud plumes
  const breathPlumes = [];

  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  function makeRadialBrush(size, stops) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d');
    const r = size * 0.5;
    const g = x.createRadialGradient(r, r, r * 0.05, r, r, r);
    for (const [pos, col] of stops) g.addColorStop(pos, col);
    x.fillStyle = g;
    x.fillRect(0, 0, size, size);
    return c;
  }

  function makeCondensationGrain(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    // Cool frosted bathroom mirror sheen
    const sheen = x.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, 'rgba(244, 249, 255, 0.34)');
    sheen.addColorStop(0.45, 'rgba(222, 234, 246, 0.28)');
    sheen.addColorStop(0.65, 'rgba(255, 255, 255, 0.36)');
    sheen.addColorStop(1, 'rgba(208, 224, 240, 0.32)');
    x.fillStyle = sheen;
    x.fillRect(0, 0, w, h);

    // Subtle microscopic condensation beads across the glass (pre-baked once!)
    const count = Math.min(2600, Math.round((w * h) / 140));
    for (let i = 0; i < count; i++) {
      const gx = Math.random() * w;
      const gy = Math.random() * h;
      const gr = 0.6 + Math.random() * 1.4;
      x.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(180,200,220,0.12)';
      x.beginPath(); x.arc(gx, gy, gr, 0, Math.PI * 2); x.fill();
    }
    return c;
  }

  function ensureOffscreens(w, h) {
    if (!maskCanvas) {
      maskCanvas = document.createElement('canvas'); maskCtx = maskCanvas.getContext('2d');
      blur1 = document.createElement('canvas'); blur1Ctx = blur1.getContext('2d');
      blur2 = document.createElement('canvas'); blur2Ctx = blur2.getContext('2d');
      compCanvas = document.createElement('canvas'); compCtx = compCanvas.getContext('2d');

      // Soft warm steam puff brush
      steamBrush = makeRadialBrush(128, [
        [0, 'rgba(255,255,255,0.34)'],
        [0.45, 'rgba(255,255,255,0.18)'],
        [0.8, 'rgba(255,255,255,0.05)'],
        [1, 'rgba(255,255,255,0)']
      ]);
      // Organic wet fingertip brush (crisp center + subtle realistic wet-fog feathering at edge!)
      fingerBrush = makeRadialBrush(64, [
        [0, 'rgba(0,0,0,1)'],
        [0.72, 'rgba(0,0,0,0.98)'],
        [0.88, 'rgba(0,0,0,0.52)'],
        [1, 'rgba(0,0,0,0)']
      ]);
      // Wide soft palm wipe brush
      wipeBrush = makeRadialBrush(128, [
        [0, 'rgba(0,0,0,0.78)'],
        [0.5, 'rgba(0,0,0,0.45)'],
        [0.82, 'rgba(0,0,0,0.14)'],
        [1, 'rgba(0,0,0,0)']
      ]);
    }
    if (maskCanvas.width !== w || maskCanvas.height !== h) {
      const old = maskCanvas.width > 0 && maskCanvas.height > 0 ? maskCanvas.toDataURL() : null;
      maskCanvas.width = w; maskCanvas.height = h;
      compCanvas.width = w; compCanvas.height = h;
      // 2-pass cascade blur (w/6 -> w/15 -> w/6 -> full) = silky creamy Gaussian blur with zero pixel blocks!
      blur1.width = Math.max(48, Math.round(w / 6));
      blur1.height = Math.max(36, Math.round(h / 6));
      blur2.width = Math.max(24, Math.round(w / 15));
      blur2.height = Math.max(18, Math.round(h / 15));
      grainCanvas = makeCondensationGrain(w, h);
      fillFullFog();
      if (old) {
        const im = new Image();
        im.onload = () => { maskCtx.clearRect(0, 0, w, h); maskCtx.drawImage(im, 0, 0, w, h); };
        im.src = old;
      }
    }
  }

  function fillFullFog() {
    if (!maskCtx || !maskCanvas) return;
    maskCtx.save();
    maskCtx.globalCompositeOperation = 'source-over';
    maskCtx.fillStyle = 'rgba(255,255,255,0.97)';
    maskCtx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);
    maskCtx.restore();
    drops.length = 0;
  }

  function clearAllFog() {
    if (!maskCtx || !maskCanvas) return;
    maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
    drops.length = 0;
  }

  function addSteamPuff(cx, cy, radius, strength = 0.25) {
    if (!maskCtx || !steamBrush) return;
    maskCtx.save();
    maskCtx.globalCompositeOperation = 'source-over';
    maskCtx.globalAlpha = Math.min(1, strength);
    maskCtx.drawImage(steamBrush, cx - radius, cy - radius, radius * 2, radius * 2);
    maskCtx.restore();
  }

  /* Silky Quadratic Bezier brush stamping along smooth curve */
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

    // Realistic water droplets pooling at slow/thick finger strokes
    if (!soft && Math.random() < 0.08 && drops.length < 28) {
      drops.push({
        x: x1 + (Math.random() - 0.5) * radius * 0.7,
        y: y1,
        vx: (Math.random() - 0.5) * 0.12,
        vy: 0.25 + Math.random() * 0.55,
        r: 2.6 + Math.random() * 2.8,
        life: 1
      });
    }
  }

  /* ---------- MediaPipe GPU Hand Tracking ---------- */
  async function ensureAI() {
    if (handLandmarker) return true;
    if (STATE.loadingAI) return false;
    STATE.loadingAI = true;
    STATE.aiErr = '';
    updateHud();
    try {
      const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm');
      const fileset = await vision.FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      );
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
      STATE.aiReady = true;
      STATE.loadingAI = false;
      updateHud();
      return true;
    } catch (e) {
      STATE.loadingAI = false;
      STATE.aiErr = 'Could not load Hand AI: ' + (e?.message || 'check connection');
      updateHud();
      return false;
    }
  }

  function dist2(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function toPx(pt, w, h) { return { x: (STATE.mirror ? (1 - pt.x) : pt.x) * w, y: pt.y * h }; }

  function classifyHandAction(lm, prevPinching) {
    const wrist = lm[0];
    const handSize = Math.max(0.06, dist2(wrist, lm[9]));
    const pinchRatio = dist2(lm[4], lm[8]) / handSize;

    // Hysteresis prevents accidental breaks mid-stroke!
    const isPinch = prevPinching ? pinchRatio < 0.55 : pinchRatio < 0.43;
    if (isPinch) {
      return {
        mode: 'draw',
        pinching: true,
        pt: { x: (lm[4].x + lm[8].x) * 0.5, y: (lm[4].y + lm[8].y) * 0.5 },
        size: handSize
      };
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

  /* ---------- Microphone Breath-to-Fog Detector ---------- */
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
    } catch {
      STATE.micOn = false;
    }
  }

  function stopMic() {
    if (micStream) { try { micStream.getTracks().forEach(t => t.stop()); } catch {} micStream = null; }
    if (audioCtx) { try { audioCtx.close(); } catch {} audioCtx = null; }
    analyser = null; freqData = null; STATE.micOn = false; STATE.breathLevel = 0;
  }

  function sampleBreath() {
    if (!STATE.micOn || !analyser || !freqData) { STATE.breathLevel = 0; return 0; }
    analyser.getByteFrequencyData(freqData);
    let sum = 0;
    const start = 4, end = Math.min(36, freqData.length);
    for (let i = start; i < end; i++) sum += freqData[i];
    const avg = sum / ((end - start) * 255);
    const lvl = Math.max(0, Math.min(1, (avg - 0.08) * 3.9));
    STATE.breathLevel = STATE.breathLevel * 0.7 + lvl * 0.3;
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
      STATE.aiErr = 'Camera unavailable (' + (e?.message || 'denied') + '). Drag with mouse or touch to draw!';
      window.fogMirrorPage();
    }
  }

  function updateHud() {
    const hud = document.getElementById('fog-hud');
    if (hud) {
      const modeTxt = STATE.gestureMode === 'draw' ? '👌 Drawing' : STATE.gestureMode === 'wipe' ? '✋ Wiping' : STATE.breathLevel > 0.14 ? '💨 Fogging…' : (STATE.aiReady ? 'Ready' : STATE.loadingAI ? 'Loading AI…' : 'Touch / Mouse');
      hud.textContent = `${STATE.handsCount}/2 hands · ${STATE.fps} FPS · ${modeTxt}`;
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

      const cw = canvas.clientWidth || 720;
      const ch = canvas.clientHeight || 460;
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      ensureOffscreens(cw, ch);

      frameCount++;
      if (now - fpsStamp >= 450) {
        STATE.fps = Math.round((frameCount * 1000) / (now - fpsStamp));
        frameCount = 0; fpsStamp = now;
        updateHud();
      }

      // 1. Crisp live reflection underneath the glass
      ctx.save();
      if (STATE.camOn && vid && vid.readyState >= 2) {
        if (STATE.mirror) { ctx.translate(cw, 0); ctx.scale(-1, 1); }
        const vw = vid.videoWidth || cw, vh = vid.videoHeight || ch;
        const sc = Math.max(cw / vw, ch / vh);
        const dw = vw * sc, dh = vh * sc;
        ctx.drawImage(vid, (cw - dw) * 0.5, (ch - dh) * 0.5, dw, dh);
      } else {
        const bg = ctx.createLinearGradient(0, 0, cw, ch);
        bg.addColorStop(0, '#1e293b'); bg.addColorStop(1, '#334155');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, cw, ch);
      }
      ctx.restore();

      // 2. GPU Hand Tracking -> Smooth Bezier Pinch Draw & Wide Palm Wipe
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
      for (let i = 0; i < 2; i++) {
        const lm = lms[i];
        const tr = handTrack[i];
        if (!lm) {
          if (tr.active && !tr.lostAt) tr.lostAt = now;
          if (now - tr.lostAt > 90) { tr.active = false; tr.mode = ''; tr.pinching = false; }
          continue;
        }
        tr.lostAt = 0;
        const act = classifyHandAction(lm, tr.pinching);
        tr.pinching = act.pinching;
        const raw = toPx(act.pt, cw, ch);

        if (act.mode) {
          curMode = act.mode;
          // Adaptive velocity-aware smoothing (silky slow curves, responsive fast strokes!)
          const moveDist = tr.active ? Math.hypot(raw.x - tr.x, raw.y - tr.y) : 0;
          const alpha = Math.min(0.72, Math.max(0.28, moveDist / 42));
          const nx = tr.active && tr.mode === act.mode ? tr.x + (raw.x - tr.x) * alpha : raw.x;
          const ny = tr.active && tr.mode === act.mode ? tr.y + (raw.y - tr.y) * alpha : raw.y;
          const rad = act.mode === 'wipe' ? Math.max(48, act.size * Math.min(cw, ch) * 0.45) : STATE.brushSize;

          if (tr.active && tr.mode === act.mode) {
            const mx = (tr.x + nx) * 0.5;
            const my = (tr.y + ny) * 0.5;
            stampCurve(tr.mx, tr.my, tr.x, tr.y, mx, my, rad, act.mode === 'wipe');
            tr.mx = mx; tr.my = my;
          } else {
            stampCurve(nx, ny, nx, ny, nx, ny, rad, act.mode === 'wipe');
            tr.mx = nx; tr.my = ny;
          }
          tr.x = nx; tr.y = ny; tr.active = true; tr.mode = act.mode;
          cursors.push({ x: nx, y: ny, mode: act.mode, rad });
        } else {
          tr.active = false; tr.mode = '';
          cursors.push({ x: raw.x, y: raw.y, mode: 'hover', rad: 8 });
        }
      }
      STATE.gestureMode = curMode;

      // 3. Organic Expanding Breath Steam Clouds!
      const breath = sampleBreath();
      if (breath > 0.13) {
        if (Math.random() < 0.75) {
          breathPlumes.push({
            x: cw * (0.5 + (Math.random() - 0.5) * 0.24),
            y: ch * (0.56 + (Math.random() - 0.5) * 0.16),
            r: 42 + breath * 45,
            maxR: 120 + breath * 160,
            strength: 0.08 + breath * 0.14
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
        bp.r += 5.5;
        bp.strength *= 0.89;
        if (bp.r >= bp.maxR || bp.strength < 0.01) breathPlumes.splice(i, 1);
      }

      // 4. Realistic Refractive Water Droplets trickling down
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        const nx = d.x + d.vx + Math.sin(d.y * 0.05) * 0.12;
        const ny = d.y + d.vy;
        stampCurve(d.x, d.y, d.x, (d.y + ny) * 0.5, nx, ny, d.r * 1.05, false);
        d.x = nx; d.y = ny;
        d.vy = Math.min(2.1, d.vy + 0.012);
        d.life -= 0.006;
        if (d.life <= 0 || d.y > ch + 12) drops.splice(i, 1);
      }

      // 5. Two-Pass Creamy Gaussian Frosted Glass Composite (60 FPS!)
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
      // Pre-baked frosted condensation sheen + micro-droplet grain
      if (grainCanvas) compCtx.drawImage(grainCanvas, 0, 0);

      // Subtle wet shadow rim where condensation meets cleared glass (gives physical depth!)
      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1;
      ctx.drawImage(compCanvas, 0, 0);
      ctx.restore();

      // 6. Glassy Specular Water Droplets on top
      if (drops.length) {
        ctx.save();
        for (const d of drops) {
          // Subtle bottom drop shadow
          ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
          ctx.beginPath(); ctx.arc(d.x, d.y + 1.2, d.r, 0, Math.PI * 2); ctx.fill();
          // Translucent water bead
          ctx.fillStyle = 'rgba(235, 245, 255, 0.42)';
          ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
          // Crisp top-left specular gleam
          ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
          ctx.beginPath(); ctx.arc(d.x - d.r * 0.3, d.y - d.r * 0.3, d.r * 0.34, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // Minimal soft finger indicator dot (matches reference aesthetic!)
      for (const c of cursors) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.mode === 'wipe' ? c.rad * 0.55 : c.mode === 'draw' ? STATE.brushSize * 0.5 : 5, 0, Math.PI * 2);
        if (c.mode === 'hover') {
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.fill();
        } else {
          ctx.strokeStyle = c.mode === 'draw' ? 'rgba(255,255,255,0.85)' : 'rgba(224,242,254,0.6)';
          ctx.lineWidth = c.mode === 'draw' ? 2 : 1.5;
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

    root.innerHTML = `<div class="gm-page" style="max-width:960px;margin:0 auto;display:grid;gap:12px">
      <header class="dashboard-head gm-head" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap;min-width:0">
          <button type="button" class="backbtn" id="fog-back" data-a="games" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <div style="min-width:0">
            <h2 style="margin:0">Fog Mirror</h2>
            <p class="mut" style="margin:0;font-size:12px">👌 Pinch to draw · ✋ Palm to wipe · 💨 Breathe to fog</p>
          </div>
        </div>
        <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
          <button type="button" class="chip" id="fog-refog" style="min-height:32px;padding:3px 11px;font-size:12px">🌫️ Fog Up</button>
          <button type="button" class="chip" id="fog-clear" style="min-height:32px;padding:3px 11px;font-size:12px">✨ Clear</button>
          <button type="button" class="chip" id="fog-snap" style="min-height:32px;padding:3px 11px;font-size:12px">📸 Snap</button>
        </div>
      </header>

      <section class="card" style="padding:10px;display:grid;gap:10px">
        <div style="position:relative;border-radius:14px;overflow:hidden;background:#1e293b;border:1px solid var(--line);aspect-ratio:16/10;min-height:300px;max-height:72vh">
          <video id="fog-video" playsinline muted style="display:none"></video>
          <canvas id="fog-canvas" style="width:100%;height:100%;display:block;touch-action:none;cursor:crosshair"></canvas>

          <div id="fog-hud" style="position:absolute;top:10px;left:10px;padding:4px 10px;border-radius:999px;background:rgba(15,23,42,0.62);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,0.16);color:#f8fafc;font-size:11.5px;font-weight:700;font-family:monospace">
            ${STATE.handsCount}/2 hands · ${STATE.fps} FPS · ${STATE.aiReady ? 'Ready' : 'Touch / Mouse'}
          </div>

          ${STATE.micOn ? `<div style="position:absolute;top:10px;right:10px;padding:4px 10px;border-radius:999px;background:rgba(15,23,42,0.62);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,0.16);display:flex;align-items:center;gap:6px;font-size:11px;color:#e2e8f0">
            <span>💨</span>
            <div style="width:46px;height:5px;border-radius:999px;background:rgba(255,255,255,0.2);overflow:hidden"><div id="fog-breath-bar" style="width:0%;height:100%;background:#7dd3fc;transition:width .08s"></div></div>
          </div>` : ''}

          ${!STATE.camOn ? `<div style="position:absolute;inset:0;display:grid;place-items:center;padding:20px;text-align:center;pointer-events:none">
            <div style="max-width:340px;display:grid;gap:10px;justify-items:center;pointer-events:auto;padding:18px;border-radius:16px;background:rgba(15,23,42,0.72);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,0.14)">
              <div style="font-size:34px">🪞👌💨</div>
              <b style="font-size:16px;color:#fff">Turn on Camera &amp; Mic</b>
              <p style="margin:0;font-size:12.5px;color:#cbd5e1">Pinch to draw on the foggy mirror, wave an open palm to wipe clear, and breathe into the mic to fog it up!</p>
              <button type="button" class="btn" id="fog-start-cam" style="min-height:38px;padding:6px 20px;font-size:13px">📷 Start Mirror</button>
            </div>
          </div>` : ''}

          <div style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);display:flex;gap:6px;flex-wrap:wrap;justify-content:center;align-items:center;padding:5px 9px;border-radius:999px;background:rgba(15,23,42,0.68);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,0.14)">
            <button type="button" class="${STATE.camOn ? 'btn alt' : 'btn'}" id="fog-cam-toggle" style="min-height:30px;padding:3px 12px;font-size:12px">${STATE.camOn ? '⏹ Stop' : '📷 Mirror'}</button>
            <button type="button" class="chip${STATE.micOn ? ' on' : ''}" id="fog-mic-toggle" style="min-height:30px;padding:3px 10px;font-size:12px">💨 Mic</button>
            <button type="button" class="chip${STATE.autoFog ? ' on' : ''}" id="fog-auto" style="min-height:30px;padding:3px 10px;font-size:12px" title="Gradually re-fog over time">Auto-Fog</button>
            <button type="button" class="chip" id="fog-flip" style="min-height:30px;padding:3px 9px;font-size:12px" title="Flip Camera">🔄</button>
          </div>
        </div>

        ${STATE.aiErr ? `<div style="padding:8px 12px;border-radius:10px;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.4);color:#f87171;font-size:12.5px">${esc(STATE.aiErr)}</div>` : ''}
      </section>
    </div>`;

    if (STATE.camOn && camStream) {
      const vid = document.getElementById('fog-video');
      if (vid && vid.srcObject !== camStream) { vid.srcObject = camStream; vid.play().catch(() => {}); }
    }
    startLoop();

    // Silky smooth Bezier mouse/touch drawing directly on the mirror!
    const canvas = document.getElementById('fog-canvas');
    if (canvas) {
      const getPos = e => {
        const rect = canvas.getBoundingClientRect();
        return { x: (e.clientX - rect.left) * (canvas.width / rect.width), y: (e.clientY - rect.top) * (canvas.height / rect.height) };
      };
      canvas.addEventListener('pointerdown', e => {
        mouseDown = true;
        canvas.setPointerCapture?.(e.pointerId);
        const p = getPos(e);
        mouseTrack = { x: p.x, y: p.y, mx: p.x, my: p.y, active: true };
        stampCurve(p.x, p.y, p.x, p.y, p.x, p.y, STATE.brushSize, false);
      });
      canvas.addEventListener('pointermove', e => {
        if (!mouseDown || !mouseTrack.active) return;
        const p = getPos(e);
        const mx = (mouseTrack.x + p.x) * 0.5;
        const my = (mouseTrack.y + p.y) * 0.5;
        stampCurve(mouseTrack.mx, mouseTrack.my, mouseTrack.x, mouseTrack.y, mx, my, STATE.brushSize, false);
        mouseTrack.x = p.x; mouseTrack.y = p.y; mouseTrack.mx = mx; mouseTrack.my = my;
      });
      const stopDraw = () => { mouseDown = false; mouseTrack.active = false; };
      canvas.addEventListener('pointerup', stopDraw);
      canvas.addEventListener('pointercancel', stopDraw);
    }

    root.querySelector('#fog-back')?.addEventListener('click', stopAll);
    root.querySelector('#fog-start-cam')?.addEventListener('click', startCamera);
    root.querySelector('#fog-cam-toggle')?.addEventListener('click', () => { if (STATE.camOn) { stopAll(); fogMirrorPage(); } else void startCamera(); });
    root.querySelector('#fog-mic-toggle')?.addEventListener('click', async () => {
      if (STATE.micOn) { stopMic(); fogMirrorPage(); }
      else { await startMic(); fogMirrorPage(); }
    });
    root.querySelector('#fog-auto')?.addEventListener('click', () => { STATE.autoFog = !STATE.autoFog; fogMirrorPage(); });
    root.querySelector('#fog-flip')?.addEventListener('click', () => {
      STATE.facing = STATE.facing === 'user' ? 'environment' : 'user';
      STATE.mirror = STATE.facing === 'user';
      if (STATE.camOn) void startCamera();
    });
    root.querySelector('#fog-refog')?.addEventListener('click', fillFullFog);
    root.querySelector('#fog-clear')?.addEventListener('click', clearAllFog);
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
