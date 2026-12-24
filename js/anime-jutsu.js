/* LockInLah — Anime Jutsu Cam v3 (10-Round Polish: Exact Cover-Fit Alignment, Smooth Gaze Anime Face, 2-Hand Frame, Charge/Throw VFX, Mobile Portrait UX) */
(function () {
  const HI_KEY = 'amlq-jutsu-hi-v1';

  const SPELLS = [
    { id: 'rasengan', name: 'Rasengan',          gesture: 'Open Palm',     icon: '🌀', color: '#38bdf8' },
    { id: 'chidori',  name: 'Chidori',           gesture: 'Fist',          icon: '⚡', color: '#60a5fa' },
    { id: 'void',     name: 'Unlimited Void',    gesture: 'Peace Sign',    icon: '🌌', color: '#a855f7' },
    { id: 'shrine',   name: 'Malevolent Shrine', gesture: 'Hands Clasped', icon: '⛩️', color: '#ef4444' },
    { id: 'purple',   name: 'Hollow Purple',     gesture: '2 Open Palms',  icon: '🟣', color: '#c084fc' },
    { id: 'fireball', name: 'Fireball Jutsu',    gesture: 'Rock Sign',     icon: '🔥', color: '#f97316' }
  ];

  const STATE = {
    camOn: false,
    loadingAI: false,
    aiReady: false,
    faceReady: false,
    aiErr: '',
    facing: 'user',
    mirror: true,
    faceMode: 'face',   // 'face' | 'frame' | 'off'
    showSkeleton: false,
    muted: false,
    mode: 'free',
    demoSpell: '',
    activeSpell: '',
    spellStartedAt: 0,
    charge: 0,
    battleCharge: 0,
    handsCount: 0,
    fps: 0,
    score: 0,
    combo: 0,
    timeLeft: 60,
    targetSpell: null,
    hi: Number(localStorage.getItem(HI_KEY) || 0) || 0,
    gameOver: false,
    bannerText: '',
    bannerSub: '',
    bannerColor: '#38bdf8',
    bannerUntil: 0,
    flashAlpha: 0,
    flashColor: '#ffffff',
    shake: 0,
    domainActive: '',
    domainUntil: 0
  };

  let handLandmarker = null;
  let faceLandmarker = null;
  let stream = null;
  let rafId = 0;
  let timerId = 0;
  let lastVideoTime = -1;
  let frameCount = 0;
  let fpsStamp = performance.now();
  let lastHandRes = null;
  let lastFaceRes = null;
  let faceTick = 0;
  let lastDetectedSpell = '';
  let lostSpellAt = 0;
  let audioCtx = null;
  let noiseBuf = null;
  let lastSfxKey = '';
  let lastSfxAt = 0;
  let pointerPos = { x: 0.5, y: 0.54 };

  // Exact video cover-fit geometry (fixes mobile portrait alignment!)
  const VID_FIT = { dw: 720, dh: 460, ox: 0, oy: 0 };

  // Smooth hand anchors & velocity
  const smoothA = { x: 0.5, y: 0.5, vx: 0, vy: 0, size: 0.14, ok: false };
  const smoothB = { x: 0.5, y: 0.5, vx: 0, vy: 0, size: 0.14, ok: false };
  // Smooth face pose & expression state (eliminates anime face jitter!)
  const smoothFace = { cx: 0, cy: 0, fw: 0, fh: 0, angle: 0, blinkL: 0, blinkR: 0, jaw: 0, smile: 0, ok: false };
  let lastThrowAt = 0;

  const blasts = [];
  const slashes = [];
  const POOL_SIZE = 240;
  const pool = Array.from({ length: POOL_SIZE }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, r: 3, life: 0, decay: 0.03, color: '#38bdf8' }));
  let poolIdx = 0;
  const stars = Array.from({ length: 120 }, () => ({ a: Math.random() * Math.PI * 2, d: 0.04 + Math.random() * 0.96, sp: 0.009 + Math.random() * 0.015, s: 1.2 + Math.random() * 2.5 }));

  // Pre-baked additive glow sprites (zero per-frame shadowBlur -> 60 FPS!)
  const GLOW = {};
  function makeGlowSprite(c0, c1, c2) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, c0); g.addColorStop(0.32, c1); g.addColorStop(0.7, c2); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return c;
  }
  function ensureGlowSprites() {
    if (GLOW.cyan) return;
    GLOW.cyan   = makeGlowSprite('rgba(255,255,255,1)', 'rgba(125,211,252,0.95)', 'rgba(14,165,233,0.38)');
    GLOW.blue   = makeGlowSprite('rgba(255,255,255,1)', 'rgba(147,197,253,0.95)', 'rgba(37,99,235,0.42)');
    GLOW.red    = makeGlowSprite('rgba(255,255,255,1)', 'rgba(252,165,165,0.95)', 'rgba(220,38,38,0.42)');
    GLOW.purple = makeGlowSprite('rgba(255,255,255,1)', 'rgba(216,180,254,0.98)', 'rgba(147,51,234,0.48)');
    GLOW.fire   = makeGlowSprite('rgba(255,251,235,1)', 'rgba(251,146,60,0.95)', 'rgba(220,38,38,0.42)');
  }
  function drawGlow(ctx, sprite, x, y, radius) {
    if (radius <= 0) return;
    ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
  }

  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  function spawnParticles(x, y, color, count, speed = 4, upBias = 0) {
    for (let i = 0; i < count; i++) {
      const p = pool[poolIdx];
      poolIdx = (poolIdx + 1) % POOL_SIZE;
      const a = Math.random() * Math.PI * 2;
      const v = (0.35 + Math.random()) * speed;
      p.on = true; p.x = x; p.y = y;
      p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v - upBias;
      p.r = 2 + Math.random() * 4.5; p.life = 1;
      p.decay = 0.024 + Math.random() * 0.025; p.color = color;
    }
  }

  function spawnInwardParticles(cx, cy, color, count, radius) {
    for (let i = 0; i < count; i++) {
      const p = pool[poolIdx];
      poolIdx = (poolIdx + 1) % POOL_SIZE;
      const a = Math.random() * Math.PI * 2;
      const d = radius * (0.9 + Math.random() * 0.8);
      p.on = true; p.x = cx + Math.cos(a) * d; p.y = cy + Math.sin(a) * d;
      p.vx = -Math.cos(a) * (d * 0.09); p.vy = -Math.sin(a) * (d * 0.09);
      p.r = 2 + Math.random() * 3; p.life = 0.85; p.decay = 0.06; p.color = color;
    }
  }

  /* ---------- Authentic Anime Procedural Web Audio SFX ---------- */
  function getAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) {
      audioCtx = new AC();
      const len = audioCtx.sampleRate * 1.2;
      noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playNoise(ctx, t, dur, filterType, f1, f2, q, vol) {
    if (!noiseBuf) return;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const flt = ctx.createBiquadFilter(); flt.type = filterType; flt.Q.value = q;
    flt.frequency.setValueAtTime(f1, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.05, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(flt); flt.connect(g); g.connect(ctx.destination);
    src.start(t); src.stop(t + dur + 0.02);
  }

  function playTone(ctx, t, type, f1, f2, dur, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.03, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function playSfx(kind, force = false) {
    if (STATE.muted) return;
    const nowMs = performance.now();
    if (!force && kind === lastSfxKey && nowMs - lastSfxAt < 1200) return;
    lastSfxKey = kind; lastSfxAt = nowMs;
    try {
      const ctx = getAudio();
      if (!ctx) return;
      const t = ctx.currentTime;
      if (kind === 'rasengan') {
        playNoise(ctx, t, 0.78, 'bandpass', 420, 2000, 3.4, 0.22);
        playTone(ctx, t, 'sine', 260, 780, 0.62, 0.12);
        playTone(ctx, t + 0.06, 'triangle', 520, 1140, 0.52, 0.06);
      } else if (kind === 'chidori') {
        playNoise(ctx, t, 0.44, 'highpass', 3200, 1800, 1.5, 0.16);
        for (let i = 0; i < 7; i++) {
          const dt = i * 0.05;
          playTone(ctx, t + dt, 'sawtooth', 1800 + Math.random() * 1500, 720 + Math.random() * 600, 0.065, 0.065);
        }
      } else if (kind === 'void') {
        playTone(ctx, t, 'sine', 145, 25, 1.15, 0.34);
        playNoise(ctx, t, 0.35, 'bandpass', 2400, 320, 2, 0.14);
        [523.25, 659.25, 987.77, 1318.5].forEach((f, idx) => playTone(ctx, t + 0.12 + idx * 0.04, 'sine', f, f * 1.01, 0.98, 0.055));
      } else if (kind === 'shrine') {
        playTone(ctx, t, 'sine', 96, 30, 1.05, 0.32);
        playTone(ctx, t, 'sawtooth', 142, 65, 0.85, 0.08);
        for (let i = 0; i < 4; i++) playNoise(ctx, t + 0.14 + i * 0.11, 0.12, 'bandpass', 5200, 1100, 4.5, 0.18);
      } else if (kind === 'purple') {
        playTone(ctx, t, 'sine', 190, 540, 0.55, 0.15);
        playTone(ctx, t, 'triangle', 420, 175, 0.55, 0.12);
        playTone(ctx, t + 0.32, 'sine', 110, 26, 0.78, 0.28);
      } else if (kind === 'fireball') {
        playNoise(ctx, t, 0.82, 'lowpass', 1150, 230, 1.4, 0.3);
        playTone(ctx, t, 'sawtooth', 145, 46, 0.68, 0.14);
      } else if (kind === 'throw') {
        playNoise(ctx, t, 0.45, 'bandpass', 1900, 210, 1.8, 0.28);
        playTone(ctx, t, 'sine', 220, 32, 0.52, 0.32);
        playTone(ctx, t, 'triangle', 700, 140, 0.28, 0.12);
      } else if (kind === 'hit') {
        playTone(ctx, t, 'sine', 520, 1220, 0.22, 0.18);
      }
    } catch {}
  }

  function triggerDischarge(spellId, px, py, vx, vy, cw, ch) {
    const now = performance.now();
    if (now - lastThrowAt < 460) return;
    lastThrowAt = now;
    const sp = SPELLS.find(s => s.id === spellId);
    if (!sp) return;

    playSfx('throw', true);
    STATE.shake = spellId === 'purple' || spellId === 'void' || spellId === 'shrine' ? 16 : 11;
    STATE.flashAlpha = 0.42;
    STATE.flashColor = sp.color;
    STATE.bannerText = spellId === 'rasengan' ? 'RASENGAN BLAST!' :
      spellId === 'chidori' ? 'CHIDORI PIERCE!' :
      spellId === 'purple' ? 'HOLLOW PURPLE!' :
      spellId === 'fireball' ? 'GREAT FIREBALL!' :
      spellId === 'void' ? 'UNLIMITED VOID!' : 'MALEVOLENT SHRINE!';
    STATE.bannerSub = spellId === 'void' || spellId === 'shrine' ? 'DOMAIN EXPANSION' : sp.name;
    STATE.bannerColor = sp.color;
    STATE.bannerUntil = now + 1700;

    if (spellId === 'void' || spellId === 'shrine') {
      STATE.domainActive = spellId;
      STATE.domainUntil = now + 3600;
      spawnParticles(cw * 0.5, ch * 0.5, sp.color, 46, 10);
      return;
    }

    const mag = Math.hypot(vx, vy);
    const dirX = mag > 0.015 ? (STATE.mirror ? -vx : vx) / mag : (Math.random() - 0.5) * 0.25;
    const dirY = mag > 0.015 ? vy / mag : -0.18;

    blasts.push({
      id: spellId, color: sp.color, x: px, y: py,
      vx: dirX * 15, vy: dirY * 15,
      r: spellId === 'purple' ? 70 : 50,
      age: 0, maxAge: 0.9, exploded: false
    });
    spawnParticles(px, py, sp.color, 28, 8.5);
  }

  /* ---------- MediaPipe GPU Hand + Face Landmarkers ---------- */
  async function ensureAI() {
    if (handLandmarker && faceLandmarker) return true;
    if (STATE.loadingAI) return false;
    STATE.loadingAI = true; STATE.aiErr = ''; updateHud();
    try {
      const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm');
      const fileset = await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
      const handUrl = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
      const faceUrl = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

      if (!handLandmarker) {
        try {
          handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: handUrl, delegate: 'GPU' },
            runningMode: 'VIDEO', numHands: 2,
            minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5
          });
        } catch {
          handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: handUrl, delegate: 'CPU' },
            runningMode: 'VIDEO', numHands: 2
          });
        }
      }
      STATE.aiReady = true; updateHud();

      if (!faceLandmarker) {
        try {
          faceLandmarker = await vision.FaceLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: faceUrl, delegate: 'GPU' },
            runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true
          });
          STATE.faceReady = true;
        } catch {
          try {
            faceLandmarker = await vision.FaceLandmarker.createFromOptions(fileset, {
              baseOptions: { modelAssetPath: faceUrl, delegate: 'CPU' },
              runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true
            });
            STATE.faceReady = true;
          } catch {}
        }
      }
      STATE.loadingAI = false; updateHud();
      return true;
    } catch (e) {
      STATE.loadingAI = false;
      STATE.aiErr = 'Could not load AI models: ' + (e?.message || 'check internet');
      updateHud();
      return false;
    }
  }

  function dist2(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function toPx(pt) {
    const nx = STATE.mirror ? (1 - pt.x) : pt.x;
    return { x: nx * VID_FIT.dw + VID_FIT.ox, y: pt.y * VID_FIT.dh + VID_FIT.oy };
  }

  function fingerStates(lm) {
    const w = lm[0];
    const ext = (tip, pip) => dist2(lm[tip], w) > dist2(lm[pip], w) * 1.14;
    const palm = {
      x: (lm[0].x + lm[5].x + lm[9].x + lm[13].x + lm[17].x) * 0.2,
      y: (lm[0].y + lm[5].y + lm[9].y + lm[13].y + lm[17].y) * 0.2
    };
    return { index: ext(8, 6), middle: ext(12, 10), ring: ext(16, 14), pinky: ext(20, 18), palm, size: dist2(lm[0], lm[9]), tipIdx: lm[8], tipThumb: lm[4] };
  }

  function classifyHands(landmarksList) {
    if (!landmarksList || !landmarksList.length) return { spell: '', anchors: [], sizes: [], frameBox: null };
    const hands = landmarksList.map(fingerStates);

    // Optional 2-hand framing box for 'frame' anime filter mode
    let frameBox = null;
    if (hands.length >= 2) {
      const p0 = toPx(hands[0].tipIdx), p1 = toPx(hands[1].tipIdx);
      const t0 = toPx(hands[0].tipThumb), t1 = toPx(hands[1].tipThumb);
      const minX = Math.min(p0.x, p1.x, t0.x, t1.x);
      const maxX = Math.max(p0.x, p1.x, t0.x, t1.x);
      const minY = Math.min(p0.y, p1.y, t0.y, t1.y);
      const maxY = Math.max(p0.y, p1.y, t0.y, t1.y);
      if (maxX - minX > 60 && maxY - minY > 60) {
        frameBox = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
      }
    }

    if (hands.length >= 2) {
      const h0 = hands[0], h1 = hands[1];
      const palmDist = dist2(h0.palm, h1.palm);
      const mid = { x: (h0.palm.x + h1.palm.x) * 0.5, y: (h0.palm.y + h1.palm.y) * 0.5 };
      const open0 = h0.index && h0.middle && h0.ring && h0.pinky;
      const open1 = h1.index && h1.middle && h1.ring && h1.pinky;
      if (palmDist < 0.145) return { spell: 'shrine', anchors: [mid], sizes: [(h0.size + h1.size) * 0.5], palmDist, frameBox };
      if (open0 && open1)   return { spell: 'purple', anchors: [h0.palm, h1.palm, mid], sizes: [h0.size, h1.size], palmDist, frameBox };
    }
    for (const h of hands) {
      if (h.index && h.middle && !h.ring && !h.pinky) return { spell: 'void', anchors: [h.tipIdx], sizes: [h.size], frameBox };
      if (h.index && !h.middle && !h.ring && h.pinky) return { spell: 'fireball', anchors: [h.palm], sizes: [h.size], frameBox };
      if (!h.index && !h.middle && !h.ring && !h.pinky) return { spell: 'chidori', anchors: [h.palm], sizes: [h.size], frameBox };
      if (h.index && h.middle && h.ring && h.pinky)   return { spell: 'rasengan', anchors: [h.palm], sizes: [h.size], frameBox };
    }
    return { spell: '', anchors: hands.map(h => h.palm), sizes: hands.map(h => h.size), frameBox };
  }

  const HAND_CONNS = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];

  function lerpAnchor(target, sizeVal, smooth) {
    if (!target) { smooth.ok = false; smooth.vx = smooth.vy = 0; return null; }
    if (!smooth.ok) {
      smooth.x = target.x; smooth.y = target.y; smooth.size = sizeVal || 0.14;
      smooth.vx = smooth.vy = 0; smooth.ok = true;
    } else {
      const nx = smooth.x + (target.x - smooth.x) * 0.44;
      const ny = smooth.y + (target.y - smooth.y) * 0.44;
      smooth.vx = nx - smooth.x; smooth.vy = ny - smooth.y;
      smooth.x = nx; smooth.y = ny;
      if (sizeVal) smooth.size += (sizeVal - smooth.size) * 0.35;
    }
    return smooth;
  }

  /* ---------- Smoothed Live GPU Anime Face Filter (Tracks Pose, Gaze, Blinks, Mouth, Brows & Power Eyes!) ---------- */
  function drawAnimeFaceFilter(ctx, faceRes, activeSpell, t, clipBox) {
    const lm = faceRes?.faceLandmarks?.[0];
    if (!lm || lm.length < 460) { smoothFace.ok = false; return; }

    const bs = {};
    const cats = faceRes?.faceBlendshapes?.[0]?.categories || [];
    for (let i = 0; i < cats.length; i++) bs[cats[i].categoryName] = cats[i].score;

    const pTop   = toPx(lm[10]);
    const pChin  = toPx(lm[152]);
    const pLeft  = toPx(lm[234]);
    const pRight = toPx(lm[454]);

    const rCx = (pLeft.x + pRight.x) * 0.5;
    const rCy = (pTop.y + pChin.y) * 0.5;
    const rFw = Math.hypot(pRight.x - pLeft.x, pRight.y - pLeft.y);
    const rFh = Math.hypot(pChin.x - pTop.x, pChin.y - pTop.y);
    if (rFw < 24 || rFh < 24) return;
    const rAng = Math.atan2(pRight.y - pLeft.y, pRight.x - pLeft.x);

    // Smooth face pose & expressions so anime face glides cleanly with zero jitter
    const fA = 0.52;
    if (!smoothFace.ok) {
      Object.assign(smoothFace, { cx: rCx, cy: rCy, fw: rFw, fh: rFh, angle: rAng, blinkL: bs.eyeBlinkLeft || 0, blinkR: bs.eyeBlinkRight || 0, jaw: bs.jawOpen || 0, smile: 0, ok: true });
    } else {
      smoothFace.cx += (rCx - smoothFace.cx) * fA;
      smoothFace.cy += (rCy - smoothFace.cy) * fA;
      smoothFace.fw += (rFw - smoothFace.fw) * fA;
      smoothFace.fh += (rFh - smoothFace.fh) * fA;
      smoothFace.angle += (rAng - smoothFace.angle) * fA;
      smoothFace.blinkL += ((bs.eyeBlinkLeft || 0) - smoothFace.blinkL) * 0.65;
      smoothFace.blinkR += ((bs.eyeBlinkRight || 0) - smoothFace.blinkR) * 0.65;
      smoothFace.jaw += (Math.min(1, (bs.jawOpen || 0) * 1.45) - smoothFace.jaw) * 0.6;
      const sm = Math.min(1, ((bs.mouthSmileLeft || 0) + (bs.mouthSmileRight || 0)) * 0.65);
      smoothFace.smile += (sm - smoothFace.smile) * 0.5;
    }

    const { cx, cy, fw, fh, angle, blinkL, blinkR, jaw: jawOpen, smile } = smoothFace;
    const browUp = bs.browInnerUp || 0;
    const browDown = ((bs.browDownLeft || 0) + (bs.browDownRight || 0)) * 0.5;
    const lookX = ((bs.eyeLookOutLeft || 0) - (bs.eyeLookInLeft || 0)) * (STATE.mirror ? -1 : 1);
    const lookY = ((bs.eyeLookDownLeft || 0) - (bs.eyeLookUpLeft || 0));

    const eyeTheme = activeSpell === 'void' || activeSpell === 'purple'
      ? { iris: '#38bdf8', deep: '#0369a1', glow: '#7dd3fc', power: 'sixeyes' }
      : activeSpell === 'shrine'
        ? { iris: '#ef4444', deep: '#7f1d1d', glow: '#fca5a5', power: 'sukuna' }
        : activeSpell === 'chidori' || activeSpell === 'fireball'
          ? { iris: '#dc2626', deep: '#450a0a', glow: '#f87171', power: 'sharingan' }
          : activeSpell === 'rasengan'
            ? { iris: '#f59e0b', deep: '#92400e', glow: '#fde047', power: 'sage' }
            : { iris: '#92400e', deep: '#451a03', glow: '#fcd34d', power: 'normal' };

    ctx.save();
    if (clipBox) {
      // 2-hand finger-frame window mode!
      ctx.beginPath();
      ctx.rect(clipBox.x, clipBox.y, clipBox.w, clipBox.h);
      ctx.clip();
    }

    ctx.translate(cx, cy);
    ctx.rotate(angle);

    const rx = fw * 0.52, ry = fh * 0.56;
    const skinGrad = ctx.createLinearGradient(0, -ry, 0, ry);
    skinGrad.addColorStop(0, '#ffe4cd');
    skinGrad.addColorStop(0.65, '#ffd7b8');
    skinGrad.addColorStop(1, '#f3be9a');

    ctx.beginPath();
    ctx.moveTo(-rx * 0.96, -ry * 0.15);
    ctx.bezierCurveTo(-rx * 1.02, -ry * 0.98, rx * 1.02, -ry * 0.98, rx * 0.96, -ry * 0.15);
    ctx.bezierCurveTo(rx * 0.92, ry * 0.5, rx * 0.45, ry * 0.88, 0, ry * 1.02);
    ctx.bezierCurveTo(-rx * 0.45, ry * 0.88, -rx * 0.92, ry * 0.5, -rx * 0.96, -ry * 0.15);
    ctx.closePath();
    ctx.fillStyle = skinGrad; ctx.fill();
    ctx.lineWidth = Math.max(2, fw * 0.018); ctx.strokeStyle = '#1e1b2e'; ctx.stroke();

    // Cheek blush
    ctx.fillStyle = 'rgba(251,113,133,0.28)';
    ctx.beginPath(); ctx.ellipse(-rx * 0.52, ry * 0.18, rx * 0.18, ry * 0.08, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(rx * 0.52, ry * 0.18, rx * 0.18, ry * 0.08, 0, 0, Math.PI * 2); ctx.fill();

    if (eyeTheme.power === 'sukuna') {
      ctx.strokeStyle = '#18181b'; ctx.lineWidth = Math.max(2, fw * 0.02);
      ctx.beginPath();
      ctx.moveTo(-rx * 0.62, ry * 0.16); ctx.lineTo(-rx * 0.34, ry * 0.2);
      ctx.moveTo(rx * 0.62, ry * 0.16);  ctx.lineTo(rx * 0.34, ry * 0.2);
      ctx.moveTo(-rx * 0.18, -ry * 0.52); ctx.lineTo(rx * 0.18, -ry * 0.52);
      ctx.stroke();
    }

    const drawAnimeEye = (ex, ey, blink, side) => {
      const ew = fw * 0.195;
      const openFactor = Math.max(0.08, 1 - blink * 1.15);
      const eh = fw * 0.155 * openFactor;
      ctx.save(); ctx.translate(ex, ey);

      if (openFactor < 0.2) {
        ctx.strokeStyle = '#18181b'; ctx.lineWidth = Math.max(2.6, fw * 0.024); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-ew, 0); ctx.quadraticCurveTo(0, smile > 0.35 ? -ew * 0.35 : ew * 0.2, ew, 0); ctx.stroke();
        ctx.restore(); return;
      }

      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(0, 0, ew, eh, 0, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.beginPath(); ctx.ellipse(0, 0, ew * 0.96, eh * 0.96, 0, 0, Math.PI * 2); ctx.clip();

      const ir = ew * 0.62;
      const gx = Math.max(-ew * 0.25, Math.min(ew * 0.25, lookX * ew * 0.45));
      const gy = Math.max(-eh * 0.22, Math.min(eh * 0.22, lookY * eh * 0.35));
      const ig = ctx.createRadialGradient(gx, gy - ir * 0.15, ir * 0.1, gx, gy, ir);
      ig.addColorStop(0, eyeTheme.glow); ig.addColorStop(0.55, eyeTheme.iris); ig.addColorStop(1, eyeTheme.deep);
      ctx.fillStyle = ig; ctx.beginPath(); ctx.arc(gx, gy, ir, 0, Math.PI * 2); ctx.fill();

      if (eyeTheme.power === 'sharingan') {
        ctx.strokeStyle = '#111'; ctx.lineWidth = Math.max(1.5, ir * 0.1);
        ctx.beginPath(); ctx.arc(gx, gy, ir * 0.62, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 3; k++) {
          const a = t * 4.5 + (Math.PI * 2 * k) / 3;
          ctx.fillStyle = '#111';
          ctx.beginPath(); ctx.arc(gx + Math.cos(a) * ir * 0.62, gy + Math.sin(a) * ir * 0.62, ir * 0.14, 0, Math.PI * 2); ctx.fill();
        }
      } else if (eyeTheme.power === 'sage') {
        ctx.fillStyle = '#18181b'; ctx.fillRect(gx - ir * 0.65, gy - ir * 0.14, ir * 1.3, ir * 0.28);
      } else {
        ctx.fillStyle = eyeTheme.power === 'sixeyes' ? '#e0f2fe' : '#18181b';
        ctx.beginPath(); ctx.arc(gx, gy, ir * 0.36, 0, Math.PI * 2); ctx.fill();
      }

      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(gx - ir * 0.32, gy - ir * 0.32, ir * 0.26, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(gx + ir * 0.28, gy + ir * 0.24, ir * 0.12, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      ctx.strokeStyle = '#14121f'; ctx.lineWidth = Math.max(3.2, fw * 0.03); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-ew * 1.08, eh * 0.15); ctx.quadraticCurveTo(0, -eh * 1.38, ew * 1.08, eh * 0.12); ctx.stroke();
      ctx.lineWidth = Math.max(1.4, fw * 0.012);
      ctx.beginPath(); ctx.moveTo(-ew * 0.65, eh * 0.92); ctx.quadraticCurveTo(0, eh * 1.12, ew * 0.65, eh * 0.92); ctx.stroke();

      const browY = -eh * 1.48 - browUp * fw * 0.07 + browDown * fw * 0.05;
      const tilt = (browDown * 0.35 + (activeSpell ? 0.18 : 0)) * side;
      ctx.lineWidth = Math.max(2.4, fw * 0.02);
      ctx.beginPath(); ctx.moveTo(-ew * 0.85, browY - tilt * ew * 0.4); ctx.quadraticCurveTo(0, browY - ew * 0.15, ew * 0.85, browY + tilt * ew * 0.4); ctx.stroke();
      ctx.restore();
    };

    const eyeY = -ry * 0.06, eyeSep = rx * 0.43;
    drawAnimeEye(-eyeSep, eyeY, STATE.mirror ? blinkR : blinkL, 1);
    drawAnimeEye(eyeSep,  eyeY, STATE.mirror ? blinkL : blinkR, -1);

    // Nose & Mouth
    ctx.strokeStyle = '#c58b67'; ctx.lineWidth = Math.max(1.8, fw * 0.014); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, ry * 0.08); ctx.lineTo(-fw * 0.025, ry * 0.24); ctx.lineTo(fw * 0.015, ry * 0.26); ctx.stroke();

    const mouthY = ry * 0.5;
    const mw = rx * (0.26 + smile * 0.18 + jawOpen * 0.1);
    if (jawOpen > 0.16) {
      const mh = ry * (0.1 + jawOpen * 0.28);
      ctx.fillStyle = '#9f1239';
      ctx.beginPath();
      ctx.moveTo(-mw, mouthY - mh * 0.25);
      ctx.quadraticCurveTo(0, mouthY - mh * 0.45, mw, mouthY - mh * 0.25);
      ctx.quadraticCurveTo(mw * 0.78, mouthY + mh, 0, mouthY + mh);
      ctx.quadraticCurveTo(-mw * 0.78, mouthY + mh, -mw, mouthY - mh * 0.25);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fb7185'; ctx.beginPath(); ctx.ellipse(0, mouthY + mh * 0.58, mw * 0.56, mh * 0.34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-mw * 0.78, mouthY - mh * 0.28, mw * 1.56, mh * 0.24);
      ctx.strokeStyle = '#18181b'; ctx.lineWidth = Math.max(2, fw * 0.016); ctx.stroke();
    } else {
      ctx.strokeStyle = '#18181b'; ctx.lineWidth = Math.max(2.2, fw * 0.018); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-mw, mouthY); ctx.quadraticCurveTo(0, mouthY + (smile > 0.2 ? ry * (0.08 + smile * 0.14) : ry * 0.04), mw, mouthY); ctx.stroke();
    }

    // Stylized anime bangs + sheen
    ctx.fillStyle = '#1c1926';
    ctx.beginPath();
    ctx.moveTo(-rx * 1.02, -ry * 0.35);
    ctx.quadraticCurveTo(-rx * 0.9, -ry * 1.18, 0, -ry * 1.14);
    ctx.quadraticCurveTo(rx * 0.9, -ry * 1.18, rx * 1.02, -ry * 0.35);
    ctx.lineTo(rx * 0.76, -ry * 0.58); ctx.lineTo(rx * 0.52, -ry * 0.26); ctx.lineTo(rx * 0.24, -ry * 0.6);
    ctx.lineTo(0, -ry * 0.28); ctx.lineTo(-rx * 0.26, -ry * 0.58); ctx.lineTo(-rx * 0.54, -ry * 0.26); ctx.lineTo(-rx * 0.78, -ry * 0.58);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = Math.max(2, fw * 0.02);
    ctx.beginPath(); ctx.arc(0, -ry * 0.3, rx * 0.62, -Math.PI * 0.78, -Math.PI * 0.22); ctx.stroke();
    ctx.restore();

    if (clipBox) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(clipBox.x, clipBox.y, clipBox.w, clipBox.h);
      ctx.restore();
    }
  }

  /* ---------- VFX Renderers ---------- */
  function drawSpeedLines(ctx, w, h, color, intensity, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = color; ctx.globalAlpha = 0.26 * intensity;
    const cx = w * 0.5, cy = h * 0.5, outer = Math.hypot(w, h) * 0.62;
    const inner = Math.min(w, h) * (0.34 - intensity * 0.06);
    ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < 36; i++) {
      const a = (Math.PI * 2 * i) / 36 + Math.sin(t * 24 + i) * 0.03;
      const r1 = inner + ((i * 37 + Math.floor(t * 90)) % 45);
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
    }
    ctx.stroke(); ctx.restore();
  }

  function drawRasengan(ctx, x, y, t, charge, dpr) {
    const scale = (0.55 + charge * 0.75) * dpr;
    const r = (46 + Math.sin(t * 18) * (3 + charge * 4)) * scale;
    x += charge > 0.85 ? (Math.random() - 0.5) * 4 * dpr : 0;
    y += charge > 0.85 ? (Math.random() - 0.5) * 4 * dpr : 0;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    drawGlow(ctx, GLOW.cyan, x, y, r * 2.25);
    for (let i = 0; i < 8; i++) {
      ctx.save(); ctx.translate(x, y);
      ctx.rotate(t * (8 + i * 1.1 + charge * 6) + i * 0.85);
      ctx.scale(1, 0.28 + (i % 3) * 0.15);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(224,242,254,0.95)' : 'rgba(56,189,248,0.82)';
      ctx.lineWidth = (i < 3 ? 3 : 2) * dpr;
      ctx.beginPath(); ctx.arc(0, 0, r * (0.6 + (i % 3) * 0.22), 0, Math.PI * 1.48); ctx.stroke();
      ctx.restore();
    }
    const sw = (t * (1.6 + charge)) % 1;
    ctx.strokeStyle = `rgba(186,230,253,${(1 - sw) * 0.75})`; ctx.lineWidth = 3 * (1 - sw) * dpr;
    ctx.beginPath(); ctx.arc(x, y, r * (0.7 + sw * 1.6), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    if (charge < 0.9) spawnInwardParticles(x, y, '#7dd3fc', 2, r * 2.4);
    else spawnParticles(x, y, '#e0f2fe', 3, 6 * dpr);
  }

  function drawChidori(ctx, x, y, t, charge, dpr) {
    const r = (80 + charge * 52 + Math.sin(t * 36) * 10) * dpr;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    drawGlow(ctx, GLOW.blue, x, y, r);
    const bolts = 10 + Math.round(charge * 6);
    for (let b = 0; b < bolts; b++) {
      const ang = (Math.PI * 2 * b) / bolts + Math.sin(t * 28 + b) * 0.45;
      let cx = x, cy = y;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      for (let s = 1; s <= 5; s++) {
        const len = (14 + Math.random() * 24) * (0.7 + charge * 0.6) * dpr;
        const j = (Math.random() - 0.5) * 30 * dpr;
        cx += Math.cos(ang) * len - Math.sin(ang) * j;
        cy += Math.sin(ang) * len + Math.cos(ang) * j;
        ctx.lineTo(cx, cy);
      }
      ctx.strokeStyle = 'rgba(56,189,248,0.65)'; ctx.lineWidth = 5 * dpr; ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8 * dpr; ctx.stroke();
    }
    ctx.restore();
    if (Math.random() < 0.9) spawnParticles(x, y, '#bae6fd', 3, 8 * dpr);
  }

  function drawUnlimitedVoid(ctx, w, h, t, charge) {
    const expand = Math.min(1, 0.3 + charge * 0.9);
    const rx = w * 0.5, ry = h * 0.48, maxR = Math.hypot(w, h) * 0.75;
    ctx.save();
    const bg = ctx.createRadialGradient(rx, ry, 20, rx, ry, Math.max(40, maxR * expand));
    bg.addColorStop(0, 'rgba(15,23,42,0.12)');
    bg.addColorStop(0.48, 'rgba(59,7,100,0.52)');
    bg.addColorStop(1, 'rgba(2,6,23,0.88)');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = 'lighter';
    const rad = Math.min(w, h) * (0.28 + Math.sin(t * 3.5) * 0.02) * expand;
    drawGlow(ctx, GLOW.purple, rx, ry, rad * 1.55);
    ctx.strokeStyle = 'rgba(224,242,254,0.95)'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(rx, ry, rad, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(56,189,248,0.85)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(rx, ry, rad * 1.24, t * 2.1, t * 2.1 + Math.PI * 1.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(rx, ry, rad * 0.78, -t * 2.6, -t * 2.6 + Math.PI * 1.25); ctx.stroke();

    for (const st of stars) {
      const prevD = st.d;
      st.d += st.sp * (0.65 + st.d * 2.0);
      if (st.d > 1.15) st.d = 0.04;
      const a = st.a + t * 0.25;
      ctx.strokeStyle = st.s > 2.3 ? 'rgba(125,211,252,0.9)' : 'rgba(233,213,255,0.8)';
      ctx.lineWidth = st.s * st.d;
      ctx.beginPath();
      ctx.moveTo(rx + Math.cos(a) * prevD * maxR * 0.85, ry + Math.sin(a) * prevD * maxR * 0.85);
      ctx.lineTo(rx + Math.cos(a) * st.d * maxR * 0.85,  ry + Math.sin(a) * st.d * maxR * 0.85);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMalevolentShrine(ctx, w, h, t, charge) {
    ctx.save();
    ctx.fillStyle = `rgba(69,10,10,${0.25 + charge * 0.3})`;
    ctx.fillRect(0, 0, w, h);

    const rise = Math.min(1, 0.35 + charge * 0.8);
    ctx.strokeStyle = `rgba(239,68,68,${0.4 * rise})`; ctx.lineWidth = 9;
    const gx = w * 0.5, gy = h * (0.4 - rise * 0.18), gw = Math.min(w * 0.65, 360);
    ctx.beginPath();
    ctx.moveTo(gx - gw * 0.65, gy); ctx.quadraticCurveTo(gx, gy + 20, gx + gw * 0.65, gy);
    ctx.moveTo(gx - gw * 0.46, gy + 30); ctx.lineTo(gx + gw * 0.46, gy + 30);
    ctx.moveTo(gx - gw * 0.34, gy + 12); ctx.lineTo(gx - gw * 0.39, h);
    ctx.moveTo(gx + gw * 0.34, gy + 12); ctx.lineTo(gx + gw * 0.39, h);
    ctx.stroke();

    if (Math.random() < 0.42 + charge * 0.45) {
      const cx = Math.random() * w, cy = Math.random() * h;
      const ang = (Math.random() - 0.5) * Math.PI;
      const len = 150 + Math.random() * 280;
      slashes.push({ x1: cx - Math.cos(ang) * len, y1: cy - Math.sin(ang) * len, x2: cx + Math.cos(ang) * len, y2: cy + Math.sin(ang) * len, life: 1 });
      spawnParticles(cx, cy, '#fca5a5', 4, 7);
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = slashes.length - 1; i >= 0; i--) {
      const s = slashes[i];
      ctx.strokeStyle = `rgba(239,68,68,${s.life * 0.9})`; ctx.lineWidth = 8 * s.life;
      ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${s.life})`; ctx.lineWidth = 2.2 * s.life;
      ctx.stroke();
      s.life -= 0.085;
      if (s.life <= 0) slashes.splice(i, 1);
    }
    ctx.strokeStyle = `rgba(239,68,68,${0.38 + Math.sin(t * 11) * 0.2})`;
    ctx.lineWidth = 12; ctx.strokeRect(0, 0, w, h);
    ctx.restore();
  }

  function drawHollowPurple(ctx, a0, a1, palmDist, t, charge, dpr) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const fused = palmDist != null ? palmDist < 0.27 : true;
    if (!fused && a0 && a1) {
      const p0 = toPx(a0), p1 = toPx(a1);
      drawGlow(ctx, GLOW.cyan, p0.x, p0.y, (70 + charge * 25) * dpr);
      drawGlow(ctx, GLOW.red,  p1.x, p1.y, (70 + charge * 25) * dpr);
      ctx.strokeStyle = 'rgba(216,180,254,0.85)'; ctx.lineWidth = 3.5 * dpr;
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo((p0.x + p1.x) * 0.5, (p0.y + p1.y) * 0.5 + Math.sin(t * 22) * 26 * dpr, p1.x, p1.y);
      ctx.stroke();
    } else {
      const mid = a0 && a1 ? { x: (a0.x + a1.x) * 0.5, y: (a0.y + a1.y) * 0.5 } : (a0 || pointerPos);
      const p = toPx(mid);
      const r = ((62 + charge * 44) + Math.sin(t * 20) * 8) * dpr;
      drawGlow(ctx, GLOW.purple, p.x, p.y, r * 2.2);
      const sw = (t * 2.4) % 1;
      ctx.strokeStyle = `rgba(243,232,255,${(1 - sw) * 0.95})`; ctx.lineWidth = 4.5 * (1 - sw) * dpr;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * (0.75 + sw * 1.9), 0, Math.PI * 2); ctx.stroke();
      if (charge < 0.9) spawnInwardParticles(p.x, p.y, '#d8b4fe', 3, r * 2.4);
      else spawnParticles(p.x, p.y, '#e9d5ff', 4, 7.5 * dpr);
    }
    ctx.restore();
  }

  function drawFireball(ctx, x, y, t, charge, dpr) {
    const r = ((50 + charge * 40) + Math.sin(t * 18) * 7) * dpr;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    drawGlow(ctx, GLOW.fire, x, y, r * 2.1);
    for (let i = 0; i < 6; i++) {
      const a = t * 7 + i * 1.05;
      drawGlow(ctx, GLOW.fire, x + Math.cos(a) * r * 0.38, y + Math.sin(a) * r * 0.28 - 10 * dpr, r * 0.72);
    }
    ctx.restore();
    if (Math.random() < 0.9) spawnParticles(x, y - 10 * dpr, Math.random() < 0.5 ? '#fb923c' : '#fde047', 3, 5 * dpr, 3.6 * dpr);
  }

  function drawBlasts(ctx, t) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = blasts.length - 1; i >= 0; i--) {
      const b = blasts[i];
      b.age += 0.018;
      if (b.age >= b.maxAge) { blasts.splice(i, 1); continue; }
      const prog = b.age / b.maxAge;
      const spr = b.id === 'fireball' ? GLOW.fire : b.id === 'purple' ? GLOW.purple : b.id === 'chidori' ? GLOW.blue : GLOW.cyan;
      if (prog < 0.55) {
        b.x += b.vx; b.y += b.vy;
        const rad = b.r * (1 + prog * 1.9);
        drawGlow(ctx, spr, b.x, b.y, rad * 2.1);
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(b.x, b.y, rad * 0.9, t * 14, t * 14 + Math.PI * 1.5); ctx.stroke();
        spawnParticles(b.x, b.y, b.color, 3, 6);
      } else {
        if (!b.exploded) {
          b.exploded = true;
          STATE.shake = Math.max(STATE.shake, 14);
          STATE.flashAlpha = Math.max(STATE.flashAlpha, 0.36);
          spawnParticles(b.x, b.y, b.color, 42, 12);
        }
        const dp = (prog - 0.55) / 0.45;
        const rad = b.r * (2.2 + dp * 4.5);
        ctx.globalAlpha = Math.max(0, 1 - dp);
        drawGlow(ctx, spr, b.x, b.y, rad);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6 * (1 - dp);
        ctx.beginPath(); ctx.arc(b.x, b.y, rad * 0.85, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawSkeleton(ctx, lm, color, dpr) {
    ctx.save();
    ctx.strokeStyle = color || 'rgba(56,189,248,0.85)';
    ctx.lineWidth = 2 * dpr;
    ctx.beginPath();
    for (const [a, b] of HAND_CONNS) {
      const pa = toPx(lm[a]), pb = toPx(lm[b]);
      ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y);
    }
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (const pt of lm) {
      const p = toPx(pt);
      ctx.fillRect(p.x - 2 * dpr, p.y - 2 * dpr, 4 * dpr, 4 * dpr);
    }
    ctx.restore();
  }

  /* ---------- Battle Mode ---------- */
  function pickNextTarget() {
    const poolSp = SPELLS.filter(s => s.id !== STATE.targetSpell?.id);
    STATE.targetSpell = poolSp[Math.floor(Math.random() * poolSp.length)] || SPELLS[0];
    STATE.battleCharge = 0;
  }

  function startBattleMode() {
    STATE.mode = 'battle'; STATE.score = 0; STATE.combo = 0; STATE.timeLeft = 60;
    STATE.gameOver = false; STATE.demoSpell = '';
    pickNextTarget();
    clearInterval(timerId);
    timerId = setInterval(() => {
      if (STATE.mode !== 'battle' || STATE.gameOver || !document.getElementById('jutsu-canvas')) { clearInterval(timerId); return; }
      STATE.timeLeft = Math.max(0, STATE.timeLeft - 1);
      if (STATE.timeLeft === 0) {
        STATE.gameOver = true; clearInterval(timerId);
        if (STATE.score > STATE.hi) { STATE.hi = STATE.score; try { localStorage.setItem(HI_KEY, String(STATE.hi)); } catch {} }
        window.jutsuPage(); return;
      }
      updateHud();
    }, 1000);
    window.jutsuPage();
  }

  function stopCamera() {
    cancelAnimationFrame(rafId); rafId = 0;
    clearInterval(timerId);
    if (stream) { try { stream.getTracks().forEach(t => t.stop()); } catch {} stream = null; }
    STATE.camOn = false; STATE.handsCount = 0; STATE.fps = 0;
    lastHandRes = null; lastFaceRes = null; smoothFace.ok = false;
  }

  async function startCamera() {
    stopCamera(); STATE.aiErr = '';
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: STATE.facing, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60 } },
        audio: false
      });
      STATE.camOn = true;
      window.jutsuPage();
      const vid = document.getElementById('jutsu-video');
      if (vid) { vid.srcObject = stream; await vid.play().catch(() => {}); }
      void ensureAI();
      startLoop();
    } catch (e) {
      STATE.camOn = false;
      STATE.aiErr = 'Camera unavailable (' + (e?.message || 'denied') + '). Tap any spell below & tap screen to launch!';
      window.jutsuPage();
    }
  }

  function updateHud() {
    const hud = document.getElementById('jutsu-hud');
    if (hud) {
      const aiTxt = STATE.loadingAI ? 'Loading AI…' : STATE.aiReady ? 'GPU AI' : (STATE.camOn ? 'Cam' : 'Demo');
      hud.textContent = `${STATE.handsCount}/2 · ${STATE.fps} FPS · ${aiTxt}`;
    }
    const bat = document.getElementById('jutsu-battle-hud');
    if (bat && STATE.mode === 'battle' && STATE.targetSpell) {
      bat.innerHTML = `<b>${esc(STATE.targetSpell.icon)} ${esc(STATE.targetSpell.name)}</b> <span style="opacity:.8">(${esc(STATE.targetSpell.gesture)})</span> · <b>${STATE.score}</b>${STATE.combo > 1 ? ` · 🔥×${STATE.combo}` : ''} · ⏱<b>${STATE.timeLeft}s</b>`;
    }
  }

  function startLoop() {
    cancelAnimationFrame(rafId);
    ensureGlowSprites();
    const loop = () => {
      const canvas = document.getElementById('jutsu-canvas');
      if (!canvas) { stopCamera(); return; }
      const ctx = canvas.getContext('2d', { alpha: false });
      const vid = document.getElementById('jutsu-video');
      const now = performance.now();
      const t = now * 0.001;

      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const cw = Math.round((canvas.clientWidth || 720) * dpr);
      const ch = Math.round((canvas.clientHeight || 420) * dpr);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }

      frameCount++;
      if (now - fpsStamp >= 500) {
        STATE.fps = Math.round((frameCount * 1000) / (now - fpsStamp));
        frameCount = 0; fpsStamp = now;
        updateHud();
      }

      ctx.save();
      if (STATE.shake > 0.4) {
        ctx.translate((Math.random() - 0.5) * STATE.shake * dpr, (Math.random() - 0.5) * STATE.shake * dpr);
        STATE.shake *= 0.85;
      }

      // Draw webcam with exact cover-fit geometry stored in VID_FIT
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
        ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, cw, ch);
      }
      ctx.restore();

      // Run MediaPipe Hand + Face tracking
      if (STATE.camOn && vid && vid.readyState >= 2 && vid.currentTime !== lastVideoTime) {
        lastVideoTime = vid.currentTime;
        if (handLandmarker) {
          try {
            lastHandRes = handLandmarker.detectForVideo(vid, now);
            STATE.handsCount = lastHandRes?.landmarks?.length || 0;
          } catch {}
        }
        if (STATE.faceMode !== 'off' && faceLandmarker) {
          faceTick++;
          if (STATE.fps === 0 || STATE.fps >= 26 || (faceTick % 2 === 0)) {
            try { lastFaceRes = faceLandmarker.detectForVideo(vid, now); } catch {}
          }
        }
      }

      const detected = classifyHands(lastHandRes?.landmarks || []);
      let camSpell = detected.spell;
      if (camSpell) { lastDetectedSpell = camSpell; lostSpellAt = 0; }
      else if (lastDetectedSpell) {
        if (!lostSpellAt) lostSpellAt = now;
        if (now - lostSpellAt < 140) camSpell = lastDetectedSpell;
        else lastDetectedSpell = '';
      }

      const prevSpell = STATE.activeSpell;
      const activeId = camSpell || STATE.demoSpell;
      const spellObj = SPELLS.find(s => s.id === activeId) || null;

      const prevSizeA = smoothA.size;
      const a0 = lerpAnchor(detected.anchors[0], detected.sizes[0], smoothA);
      const a1 = lerpAnchor(detected.anchors[1], detected.sizes[1], smoothB);

      if (prevSpell && STATE.charge >= 0.55) {
        const speedA = Math.hypot(smoothA.vx, smoothA.vy);
        const pushFwd = a0 && (smoothA.size - prevSizeA) > 0.018;
        const flicked = speedA > 0.052 || pushFwd;
        const released = !activeId && prevSpell !== 'void' && prevSpell !== 'shrine';
        if (flicked || released) {
          const pt = a0 ? toPx(a0) : { x: pointerPos.x * cw, y: pointerPos.y * ch };
          triggerDischarge(prevSpell, pt.x, pt.y, smoothA.vx, smoothA.vy, cw, ch);
          STATE.charge = 0;
        }
      }

      if (activeId && activeId !== STATE.activeSpell) {
        STATE.activeSpell = activeId;
        STATE.spellStartedAt = t;
        STATE.charge = 0.15;
        if (spellObj) {
          STATE.bannerText = spellObj.name.toUpperCase();
          STATE.bannerSub = activeId === 'void' || activeId === 'shrine' ? 'DOMAIN EXPANSION' : 'HOLD TO CHARGE · FLICK TO THROW';
          STATE.bannerColor = spellObj.color;
          STATE.bannerUntil = now + 1700;
          STATE.flashAlpha = activeId === 'void' || activeId === 'shrine' ? 0.65 : 0.25;
          STATE.flashColor = activeId === 'shrine' ? '#ef4444' : '#ffffff';
          playSfx(activeId);
        }
      } else if (activeId) {
        const wasFull = STATE.charge >= 1;
        STATE.charge = Math.min(1, STATE.charge + 0.018);
        if (!wasFull && STATE.charge >= 1 && (activeId === 'void' || activeId === 'shrine')) {
          triggerDischarge(activeId, cw * 0.5, ch * 0.5, 0, 0, cw, ch);
        }
      } else {
        STATE.activeSpell = '';
        STATE.charge = Math.max(0, STATE.charge - 0.05);
      }

      const effectiveDomain = (activeId === 'void' || activeId === 'shrine')
        ? activeId
        : (now < STATE.domainUntil ? STATE.domainActive : '');

      // 1. Background Domain Expansion VFX
      if (effectiveDomain === 'void') drawUnlimitedVoid(ctx, cw, ch, t, activeId === 'void' ? STATE.charge : 1);
      else if (effectiveDomain === 'shrine') drawMalevolentShrine(ctx, cw, ch, t, activeId === 'shrine' ? STATE.charge : 1);

      // 2. Live Anime Face Filter ('face' always on face, or 'frame' inside 2-hand finger frame!)
      if (STATE.faceMode !== 'off' && STATE.camOn && lastFaceRes) {
        const clip = STATE.faceMode === 'frame' ? detected.frameBox : null;
        if (STATE.faceMode === 'face' || clip) {
          drawAnimeFaceFilter(ctx, lastFaceRes, activeId || effectiveDomain, t, clip);
        }
      }

      // 3. Hand Technique VFX
      if (activeId === 'rasengan') {
        const pt = a0 ? toPx(a0) : { x: pointerPos.x * cw, y: pointerPos.y * ch };
        drawRasengan(ctx, pt.x, pt.y - 24 * dpr, t, STATE.charge, dpr);
      } else if (activeId === 'chidori') {
        const pt = a0 ? toPx(a0) : { x: pointerPos.x * cw, y: pointerPos.y * ch };
        drawChidori(ctx, pt.x, pt.y, t, STATE.charge, dpr);
      } else if (activeId === 'purple') {
        drawHollowPurple(ctx, a0, a1, detected.palmDist, t, STATE.charge, dpr);
      } else if (activeId === 'fireball') {
        const pt = a0 ? toPx(a0) : { x: pointerPos.x * cw, y: pointerPos.y * ch };
        drawFireball(ctx, pt.x, pt.y - 18 * dpr, t, STATE.charge, dpr);
      }

      // 4. Thrown Blasts & Shockwaves
      if (blasts.length) drawBlasts(ctx, t);

      // 5. Anime Action Speed-Lines
      if ((STATE.charge > 0.72 && spellObj) || blasts.length) {
        drawSpeedLines(ctx, cw, ch, spellObj?.color || '#ffffff', blasts.length ? 1 : STATE.charge, t);
      }

      // 6. Optional Hand Skeleton
      if (STATE.showSkeleton && lastHandRes?.landmarks?.length) {
        for (const lm of lastHandRes.landmarks) drawSkeleton(ctx, lm, spellObj?.color || '#38bdf8', dpr);
      }

      // 7. Zero-GC Particle Pool
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < POOL_SIZE; i++) {
        const p = pool[i];
        if (!p.on) continue;
        p.x += p.vx; p.y += p.vy; p.life -= p.decay;
        if (p.life <= 0) { p.on = false; continue; }
        ctx.globalAlpha = p.life; ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // 8. Charge Bar
      if (activeId && spellObj && STATE.mode === 'free') {
        const bw = Math.min(240 * dpr, cw * 0.48), bx = (cw - bw) * 0.5, by = ch - 62 * dpr;
        ctx.fillStyle = 'rgba(15,23,42,0.72)'; ctx.fillRect(bx, by, bw, 7 * dpr);
        ctx.fillStyle = STATE.charge >= 0.98 ? '#ffffff' : spellObj.color;
        ctx.fillRect(bx, by, bw * STATE.charge, 7 * dpr);
        if (STATE.charge >= 0.55) {
          ctx.fillStyle = '#f8fafc';
          ctx.font = `700 ${Math.round(11 * dpr)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(STATE.charge >= 0.98 ? 'MAX! FLICK OR TAP TO LAUNCH' : 'CHARGING…', cw * 0.5, by - 6 * dpr);
        }
      }

      // 9. Battle Mode Charge & Streak Bonus
      if (STATE.mode === 'battle' && !STATE.gameOver && STATE.targetSpell) {
        if (activeId === STATE.targetSpell.id) {
          STATE.battleCharge = Math.min(1, STATE.battleCharge + 0.034);
          if (STATE.battleCharge >= 1) {
            STATE.combo++;
            STATE.score += 100 + STATE.combo * 25;
            if (STATE.combo % 5 === 0) STATE.timeLeft = Math.min(99, STATE.timeLeft + 5);
            triggerDischarge(STATE.targetSpell.id, cw * 0.5, ch * 0.5, 0, -0.3, cw, ch);
            playSfx('hit', true);
            pickNextTarget();
            updateHud();
          }
        } else {
          STATE.battleCharge = Math.max(0, STATE.battleCharge - 0.014);
        }
        if (STATE.battleCharge > 0.02) {
          const bw = cw * 0.48, bx = cw * 0.26, by = ch - 62 * dpr;
          ctx.fillStyle = 'rgba(15,23,42,0.75)'; ctx.fillRect(bx, by, bw, 8 * dpr);
          ctx.fillStyle = STATE.targetSpell.color; ctx.fillRect(bx, by, bw * STATE.battleCharge, 8 * dpr);
        }
      }

      // 10. Clean English Anime Callout Banner
      if (now < STATE.bannerUntil && STATE.bannerText) {
        const alpha = Math.min(1, (STATE.bannerUntil - now) / 360);
        ctx.save(); ctx.globalAlpha = alpha; ctx.textAlign = 'center';
        ctx.font = `900 ${Math.round(Math.min(32 * dpr, cw * 0.056))}px system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillText(STATE.bannerText, cw * 0.5 + 2 * dpr, ch * 0.19 + 2 * dpr);
        ctx.fillStyle = '#ffffff'; ctx.fillText(STATE.bannerText, cw * 0.5, ch * 0.19);
        if (STATE.bannerSub) {
          ctx.font = `800 ${Math.round(Math.min(13 * dpr, cw * 0.024))}px system-ui, sans-serif`;
          ctx.fillStyle = STATE.bannerColor; ctx.fillText(STATE.bannerSub, cw * 0.5, ch * 0.19 + 22 * dpr);
        }
        ctx.restore();
      }

      // 11. Impact Flash
      if (STATE.flashAlpha > 0.01) {
        ctx.fillStyle = STATE.flashColor; ctx.globalAlpha = STATE.flashAlpha;
        ctx.fillRect(0, 0, cw, ch); ctx.globalAlpha = 1;
        STATE.flashAlpha *= 0.82;
      }

      ctx.restore();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
  }

  window.jutsuPage = function jutsuPage() {
    if (typeof setAppView === 'function') setAppView('jutsu'); else if (typeof VIEW !== 'undefined') VIEW = 'jutsu';
    const root = document.getElementById('app');
    if (!root) return;

    const faceLabel = STATE.faceMode === 'face' ? '✨ Face' : STATE.faceMode === 'frame' ? '🖼️ Frame' : '✨ Off';

    root.innerHTML = `<div class="gm-page cam-game-page" style="max-width:980px;margin:0 auto;display:grid;gap:10px">
      <header class="dashboard-head gm-head" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap;min-width:0">
          <button type="button" class="backbtn" id="jutsu-back" data-a="games" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <div style="min-width:0">
            <h2 style="margin:0;font-size:clamp(18px,4vw,24px)">Anime Jutsu Cam</h2>
            <p class="mut" style="margin:0;font-size:11.5px">Hold sign to charge · Flick or tap to launch</p>
          </div>
        </div>
        <div class="project-strip" role="tablist" style="width:fit-content">
          <button type="button" class="chip${STATE.mode === 'free' ? ' on' : ''}" id="jutsu-mode-free">Free</button>
          <button type="button" class="chip${STATE.mode === 'battle' ? ' on' : ''}" id="jutsu-mode-battle">Battle</button>
        </div>
      </header>

      <section class="card cam-stage-card" style="padding:8px;display:grid;gap:8px">
        <div id="jutsu-stage" class="cam-stage">
          <video id="jutsu-video" playsinline muted style="display:none"></video>
          <canvas id="jutsu-canvas" style="width:100%;height:100%;display:block;touch-action:none;cursor:crosshair"></canvas>

          <div id="jutsu-hud" class="cam-hud-pill">
            ${STATE.handsCount}/2 · ${STATE.fps} FPS · ${STATE.loadingAI ? 'Loading AI…' : STATE.aiReady ? 'GPU AI' : 'Demo'}
          </div>

          <div style="position:absolute;top:10px;right:10px;display:flex;gap:6px;align-items:center">
            ${STATE.mode === 'battle' && STATE.targetSpell && !STATE.gameOver ? `<div id="jutsu-battle-hud" class="cam-hud-pill" style="position:static;border-color:${STATE.targetSpell.color}">
              <b>${esc(STATE.targetSpell.icon)} ${esc(STATE.targetSpell.name)}</b> <span style="opacity:.8">(${esc(STATE.targetSpell.gesture)})</span> · <b>${STATE.score}</b> · ⏱<b>${STATE.timeLeft}s</b>
            </div>` : ''}
            <button type="button" class="cam-hud-pill" id="jutsu-fs" style="position:static;cursor:pointer" title="Fullscreen" aria-label="Fullscreen">⛶</button>
          </div>

          ${!STATE.camOn && !STATE.demoSpell ? `<div style="position:absolute;inset:0;display:grid;place-items:center;padding:16px;text-align:center;pointer-events:none">
            <div style="max-width:320px;display:grid;gap:9px;justify-items:center;pointer-events:auto;padding:16px;border-radius:16px;background:rgba(15,23,42,0.74);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,0.14)">
              <div style="font-size:32px">✋⚡🌌</div>
              <b style="font-size:15.5px;color:#fff">Start Live Anime Motion Capture</b>
              <p style="margin:0;font-size:12px;color:#cbd5e1">100% on-device GPU hand tracking &amp; live Anime Face filter — or tap a jutsu below to test.</p>
              <button type="button" class="btn" id="jutsu-start-cam" style="min-height:38px;padding:6px 20px;font-size:13px">📷 Start Live AI</button>
            </div>
          </div>` : ''}

          ${STATE.mode === 'battle' && STATE.gameOver ? `<div style="position:absolute;inset:0;background:rgba(2,6,23,0.82);display:grid;place-items:center;text-align:center;padding:20px">
            <div style="display:grid;gap:10px;justify-items:center">
              <b style="font-size:24px;color:#fff">Time's Up!</b>
              <div style="font-size:15px;color:#cbd5e1">Score: <b style="color:var(--ac)">${STATE.score}</b> · Best: <b>${STATE.hi}</b></div>
              <button type="button" class="btn" id="jutsu-play-again">Play Again</button>
            </div>
          </div>` : ''}

          <div class="cam-dock">
            <button type="button" class="${STATE.camOn ? 'btn alt' : 'btn'}" id="jutsu-cam-toggle" style="min-height:34px;padding:3px 12px;font-size:12px">${STATE.camOn ? '⏹ Stop' : '📷 Live AI'}</button>
            <button type="button" class="chip${STATE.faceMode !== 'off' ? ' on' : ''}" id="jutsu-face" style="min-height:34px;padding:3px 10px;font-size:12px" title="Cycle Anime Face / 2-Hand Frame / Off">${faceLabel}</button>
            <button type="button" class="chip${STATE.showSkeleton ? ' on' : ''}" id="jutsu-skel" style="min-height:34px;padding:3px 10px;font-size:12px">Hands</button>
            <button type="button" class="chip" id="jutsu-flip" style="min-height:34px;padding:3px 9px;font-size:12px" title="Flip Camera">🔄</button>
            <button type="button" class="chip" id="jutsu-mute" style="min-height:34px;padding:3px 9px;font-size:12px">${STATE.muted ? '🔇' : '🔊'}</button>
          </div>
        </div>

        ${STATE.aiErr ? `<div style="padding:8px 12px;border-radius:10px;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.4);color:#f87171;font-size:12px">${esc(STATE.aiErr)}</div>` : ''}

        <div class="cam-spell-strip">
          ${SPELLS.map(sp => {
            const on = STATE.demoSpell === sp.id || STATE.activeSpell === sp.id;
            return `<button type="button" class="card cam-spell-card" data-jutsu-demo="${sp.id}" style="padding:8px 10px;text-align:left;cursor:pointer;display:grid;gap:2px;border-color:${on ? sp.color : 'var(--line)'};box-shadow:${on ? `0 0 0 1px ${sp.color}` : 'none'}">
              <div style="font-size:12.5px;font-weight:700;color:${sp.color};white-space:nowrap">${sp.icon} ${esc(sp.name)}</div>
              <div class="mut" style="font-size:11px;white-space:nowrap">${esc(sp.gesture)}</div>
            </button>`;
          }).join('')}
        </div>
      </section>
    </div>`;

    if (STATE.camOn && stream) {
      const vid = document.getElementById('jutsu-video');
      if (vid && vid.srcObject !== stream) { vid.srcObject = stream; vid.play().catch(() => {}); }
    }
    startLoop();

    const canvas = document.getElementById('jutsu-canvas');
    if (canvas) {
      const setPt = e => {
        const rect = canvas.getBoundingClientRect();
        pointerPos = {
          x: Math.max(0.05, Math.min(0.95, (e.clientX - rect.left) / rect.width)),
          y: Math.max(0.05, Math.min(0.95, (e.clientY - rect.top) / rect.height))
        };
      };
      canvas.addEventListener('pointermove', setPt);
      canvas.addEventListener('pointerdown', e => {
        setPt(e);
        if (STATE.activeSpell) {
          triggerDischarge(STATE.activeSpell, pointerPos.x * canvas.width, pointerPos.y * canvas.height, 0, -0.4, canvas.width, canvas.height);
          STATE.charge = 0;
        }
      });
    }

    root.querySelector('#jutsu-back')?.addEventListener('click', stopCamera);
    root.querySelector('#jutsu-start-cam')?.addEventListener('click', startCamera);
    root.querySelector('#jutsu-cam-toggle')?.addEventListener('click', () => { if (STATE.camOn) { stopCamera(); jutsuPage(); } else void startCamera(); });
    root.querySelector('#jutsu-face')?.addEventListener('click', () => {
      STATE.faceMode = STATE.faceMode === 'face' ? 'frame' : STATE.faceMode === 'frame' ? 'off' : 'face';
      jutsuPage();
    });
    root.querySelector('#jutsu-skel')?.addEventListener('click', () => { STATE.showSkeleton = !STATE.showSkeleton; jutsuPage(); });
    root.querySelector('#jutsu-flip')?.addEventListener('click', () => {
      STATE.facing = STATE.facing === 'user' ? 'environment' : 'user';
      STATE.mirror = STATE.facing === 'user';
      if (STATE.camOn) void startCamera();
    });
    root.querySelector('#jutsu-mute')?.addEventListener('click', () => { STATE.muted = !STATE.muted; jutsuPage(); });
    root.querySelector('#jutsu-mode-free')?.addEventListener('click', () => { STATE.mode = 'free'; clearInterval(timerId); jutsuPage(); });
    root.querySelector('#jutsu-mode-battle')?.addEventListener('click', startBattleMode);
    root.querySelector('#jutsu-play-again')?.addEventListener('click', startBattleMode);
    root.querySelector('#jutsu-fs')?.addEventListener('click', () => {
      const st = document.getElementById('jutsu-stage');
      if (!st) return;
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      else st.requestFullscreen?.().catch(() => {});
    });

    root.querySelectorAll('[data-jutsu-demo]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.jutsuDemo;
      STATE.demoSpell = STATE.demoSpell === id ? '' : id;
      if (STATE.demoSpell) {
        const sp = SPELLS.find(x => x.id === id);
        if (sp) {
          STATE.bannerText = sp.name.toUpperCase();
          STATE.bannerSub = 'TAP SCREEN TO LAUNCH';
          STATE.bannerColor = sp.color;
          STATE.bannerUntil = performance.now() + 1700;
          STATE.spellStartedAt = performance.now() * 0.001;
          STATE.charge = 0.25;
          STATE.flashAlpha = id === 'void' || id === 'shrine' ? 0.65 : 0.25;
          STATE.flashColor = id === 'shrine' ? '#ef4444' : '#ffffff';
          playSfx(id, true);
        }
      }
      jutsuPage();
    }));
  };
})();
