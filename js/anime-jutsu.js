/* LockInLah — Anime Jutsu Cam (60 FPS GPU 2-Hand Motion Capture + Pre-Baked Additive Anime VFX) */
(function () {
  const HI_KEY = 'amlq-jutsu-hi-v1';

  const SPELLS = [
    { id: 'rasengan', name: 'Rasengan',          jp: '螺旋丸',             anime: 'Naruto',          gesture: '1 Open Palm ✋',      color: '#38bdf8' },
    { id: 'chidori',  name: 'Chidori',           jp: '千鳥',               anime: 'Naruto',          gesture: '1 Fist ✊',           color: '#60a5fa' },
    { id: 'void',     name: 'Unlimited Void',    jp: '領域展開・無量空処', anime: 'Jujutsu Kaisen',  gesture: 'Peace Sign ✌️',       color: '#a855f7' },
    { id: 'shrine',   name: 'Malevolent Shrine', jp: '領域展開・伏魔御廚子', anime: 'Jujutsu Kaisen', gesture: 'Hands Together 🙏',   color: '#ef4444' },
    { id: 'purple',   name: 'Hollow Purple',     jp: '虚式「茈」',         anime: 'Jujutsu Kaisen',  gesture: '2 Open Palms ✋✋',   color: '#c084fc' },
    { id: 'fireball', name: 'Fireball Jutsu',    jp: '火遁・豪火球の術',   anime: 'Naruto',          gesture: 'Rock / Fox 🤘',       color: '#f97316' }
  ];

  const STATE = {
    camOn: false,
    loadingAI: false,
    aiReady: false,
    aiErr: '',
    facing: 'user',
    mirror: true,
    showSkeleton: true,
    muted: false,
    mode: 'free',
    demoSpell: '',
    activeSpell: '',
    spellStartedAt: 0,
    spellCharge: 0,
    handsCount: 0,
    fps: 0,
    score: 0,
    combo: 0,
    timeLeft: 60,
    targetSpell: null,
    hi: Number(localStorage.getItem(HI_KEY) || 0) || 0,
    gameOver: false,
    bannerText: '',
    bannerJp: '',
    bannerColor: '#38bdf8',
    bannerUntil: 0,
    flashAlpha: 0,
    flashColor: '#ffffff'
  };

  let handLandmarker = null;
  let stream = null;
  let rafId = 0;
  let timerId = 0;
  let lastVideoTime = -1;
  let frameCount = 0;
  let fpsStamp = performance.now();
  let lastResults = null;
  let lastDetectedSpell = '';
  let lostSpellAt = 0;
  let audioCtx = null;
  let lastSfxSpell = '';
  let lastSfxAt = 0;
  let pointerPos = { x: 0.5, y: 0.52 };
  const smoothA = { x: 0.5, y: 0.5, ok: false };
  const smoothB = { x: 0.5, y: 0.5, ok: false };

  // Pre-allocated zero-GC particle pool (180 particles)
  const POOL_SIZE = 180;
  const pool = Array.from({ length: POOL_SIZE }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, r: 3, life: 0, decay: 0.03, color: '#38bdf8' }));
  let poolIdx = 0;
  const slashes = [];
  const stars = Array.from({ length: 110 }, () => ({ a: Math.random() * Math.PI * 2, d: 0.04 + Math.random() * 0.96, sp: 0.008 + Math.random() * 0.014, s: 1.2 + Math.random() * 2.4 }));

  // Pre-baked offscreen additive glow sprites (eliminates per-frame shadowBlur & gradients -> 60 FPS!)
  const GLOW = {};
  function makeGlowSprite(c0, c1, c2) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, c0);
    g.addColorStop(0.32, c1);
    g.addColorStop(0.7, c2);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return c;
  }
  function ensureGlowSprites() {
    if (GLOW.cyan) return;
    GLOW.cyan   = makeGlowSprite('rgba(255,255,255,1)', 'rgba(125,211,252,0.9)', 'rgba(14,165,233,0.35)');
    GLOW.blue   = makeGlowSprite('rgba(255,255,255,1)', 'rgba(147,197,253,0.9)', 'rgba(37,99,235,0.35)');
    GLOW.red    = makeGlowSprite('rgba(255,255,255,1)', 'rgba(252,165,165,0.9)', 'rgba(220,38,38,0.4)');
    GLOW.purple = makeGlowSprite('rgba(255,255,255,1)', 'rgba(216,180,254,0.95)', 'rgba(147,51,234,0.45)');
    GLOW.fire   = makeGlowSprite('rgba(255,251,235,1)', 'rgba(251,146,60,0.92)', 'rgba(220,38,38,0.38)');
  }
  function drawGlow(ctx, sprite, x, y, radius) {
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
      p.vx = Math.cos(a) * v;
      p.vy = Math.sin(a) * v - upBias;
      p.r = 2 + Math.random() * 4.5;
      p.life = 1;
      p.decay = 0.025 + Math.random() * 0.025;
      p.color = color;
    }
  }

  /* ---------- Synthesized Anime VFX Sound Effects ---------- */
  function playSfx(kind) {
    if (STATE.muted) return;
    const nowMs = performance.now();
    if (kind === lastSfxSpell && nowMs - lastSfxAt < 1600) return;
    lastSfxSpell = kind; lastSfxAt = nowMs;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t = audioCtx.currentTime;
      const tone = (type, f1, f2, dur, vol = 0.14) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f1, t);
        o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(t); o.stop(t + dur + 0.02);
      };
      if (kind === 'void' || kind === 'shrine') {
        tone('sine', 150, 30, 0.95, 0.3);
        tone('triangle', kind === 'void' ? 880 : 210, kind === 'void' ? 1480 : 75, 0.72, 0.1);
      } else if (kind === 'chidori') {
        tone('sawtooth', 980, 240, 0.22, 0.09);
        tone('square', 1560, 420, 0.16, 0.06);
      } else if (kind === 'rasengan' || kind === 'purple') {
        tone('sine', 240, 680, 0.45, 0.15);
        tone('triangle', 480, 820, 0.38, 0.08);
      } else if (kind === 'fireball') {
        tone('sawtooth', 165, 58, 0.52, 0.16);
      } else if (kind === 'hit') {
        tone('sine', 520, 1120, 0.22, 0.18);
      }
    } catch {}
  }

  /* ---------- MediaPipe GPU HandLandmarker Loader ---------- */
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
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.5,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5
        });
      } catch {
        handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: modelUrl, delegate: 'CPU' },
          runningMode: 'VIDEO',
          numHands: 2
        });
      }
      STATE.aiReady = true;
      STATE.loadingAI = false;
      updateHud();
      return true;
    } catch (e) {
      STATE.loadingAI = false;
      STATE.aiErr = 'Could not load Hand Tracking AI: ' + (e?.message || 'check connection');
      updateHud();
      return false;
    }
  }

  /* ---------- Fast Hand Gesture Classifier ---------- */
  function dist2(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function fingerStates(lm) {
    const w = lm[0];
    const ext = (tip, pip) => dist2(lm[tip], w) > dist2(lm[pip], w) * 1.14;
    const palm = {
      x: (lm[0].x + lm[5].x + lm[9].x + lm[13].x + lm[17].x) * 0.2,
      y: (lm[0].y + lm[5].y + lm[9].y + lm[13].y + lm[17].y) * 0.2
    };
    return {
      index: ext(8, 6), middle: ext(12, 10), ring: ext(16, 14), pinky: ext(20, 18),
      palm, tipIdx: lm[8]
    };
  }

  function classifyHands(landmarksList) {
    if (!landmarksList || !landmarksList.length) return { spell: '', anchors: [] };
    const hands = landmarksList.map(fingerStates);
    if (hands.length >= 2) {
      const h0 = hands[0], h1 = hands[1];
      const palmDist = dist2(h0.palm, h1.palm);
      const mid = { x: (h0.palm.x + h1.palm.x) * 0.5, y: (h0.palm.y + h1.palm.y) * 0.5 };
      const open0 = h0.index && h0.middle && h0.ring && h0.pinky;
      const open1 = h1.index && h1.middle && h1.ring && h1.pinky;
      if (palmDist < 0.145) return { spell: 'shrine', anchors: [mid], palmDist };
      if (open0 && open1)   return { spell: 'purple', anchors: [h0.palm, h1.palm, mid], palmDist };
    }
    for (const h of hands) {
      if (h.index && h.middle && !h.ring && !h.pinky) return { spell: 'void', anchors: [h.tipIdx] };
      if (h.index && !h.middle && !h.ring && h.pinky) return { spell: 'fireball', anchors: [h.palm] };
      if (!h.index && !h.middle && !h.ring && !h.pinky) return { spell: 'chidori', anchors: [h.palm] };
      if (h.index && h.middle && h.ring && h.pinky)   return { spell: 'rasengan', anchors: [h.palm] };
    }
    return { spell: '', anchors: hands.map(h => h.palm) };
  }

  const HAND_CONNS = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];

  function lerpAnchor(target, smooth) {
    if (!target) { smooth.ok = false; return null; }
    if (!smooth.ok) { smooth.x = target.x; smooth.y = target.y; smooth.ok = true; }
    else { smooth.x += (target.x - smooth.x) * 0.38; smooth.y += (target.y - smooth.y) * 0.38; }
    return smooth;
  }
  function toPx(pt, w, h) {
    return { x: (STATE.mirror ? (1 - pt.x) : pt.x) * w, y: pt.y * h };
  }

  /* ---------- High-FPS Anime VFX Renderers ---------- */
  function drawRasengan(ctx, x, y, t, age) {
    const grow = Math.min(1.18, 0.55 + age * 1.4);
    const r = (48 + Math.sin(t * 16) * 4) * grow;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawGlow(ctx, GLOW.cyan, x, y, r * 2.1);
    // 7 fast spiraling chakra wind-rings
    for (let i = 0; i < 7; i++) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * (7 + i * 0.9) + i * 0.9);
      ctx.scale(1, 0.32 + (i % 3) * 0.14);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(224,242,254,0.92)' : 'rgba(56,189,248,0.8)';
      ctx.lineWidth = i < 3 ? 3 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * (0.65 + (i % 3) * 0.2), 0, Math.PI * 1.45);
      ctx.stroke();
      ctx.restore();
    }
    // Expanding shockwave ring
    const sw = (t * 1.8) % 1;
    ctx.strokeStyle = `rgba(186,230,253,${(1 - sw) * 0.65})`;
    ctx.lineWidth = 2.5 * (1 - sw);
    ctx.beginPath(); ctx.arc(x, y, r * (0.8 + sw * 1.5), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    if (Math.random() < 0.85) spawnParticles(x, y, Math.random() < 0.5 ? '#e0f2fe' : '#38bdf8', 2, 5.2);
  }

  function drawChidori(ctx, x, y, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawGlow(ctx, GLOW.blue, x, y, 108 + Math.sin(t * 32) * 10);
    // Jagged branching lightning arcs (zero shadowBlur -> ultra fast!)
    for (let b = 0; b < 13; b++) {
      const ang = (Math.PI * 2 * b) / 13 + Math.sin(t * 24 + b) * 0.45;
      let cx = x, cy = y;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let s = 1; s <= 5; s++) {
        const len = 18 + Math.random() * 26;
        const j = (Math.random() - 0.5) * 32;
        cx += Math.cos(ang) * len - Math.sin(ang) * j;
        cy += Math.sin(ang) * len + Math.cos(ang) * j;
        ctx.lineTo(cx, cy);
      }
      ctx.strokeStyle = 'rgba(56,189,248,0.6)';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    ctx.restore();
    if (Math.random() < 0.9) spawnParticles(x, y, '#bae6fd', 3, 7.5);
  }

  function drawUnlimitedVoid(ctx, w, h, t, age) {
    const expand = Math.min(1, age * 3.2);
    const rx = w * 0.5, ry = h * 0.48;
    const maxR = Math.hypot(w, h) * 0.72;
    ctx.save();
    // Sweeping dark cosmic barrier dome
    const bg = ctx.createRadialGradient(rx, ry, 20, rx, ry, Math.max(40, maxR * expand));
    bg.addColorStop(0, 'rgba(15,23,42,0.16)');
    bg.addColorStop(0.5, 'rgba(59,7,100,0.52)');
    bg.addColorStop(1, 'rgba(2,6,23,0.86)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = 'lighter';
    const rad = Math.min(w, h) * (0.28 + Math.sin(t * 3.5) * 0.018) * expand;
    drawGlow(ctx, GLOW.purple, rx, ry, rad * 1.45);

    // Gojo Infinity dual cosmic rings
    ctx.strokeStyle = 'rgba(216,180,254,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(rx, ry, rad, 0, Math.PI * 2); ctx.stroke();

    ctx.strokeStyle = 'rgba(56,189,248,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(rx, ry, rad * 1.2, t * 2, t * 2 + Math.PI * 1.45); ctx.stroke();
    ctx.beginPath(); ctx.arc(rx, ry, rad * 0.78, -t * 2.4, -t * 2.4 + Math.PI * 1.2); ctx.stroke();

    // Warp-speed star streaks
    for (const st of stars) {
      const prevD = st.d;
      st.d += st.sp * (0.6 + st.d * 1.8);
      if (st.d > 1.15) st.d = 0.04;
      const a = st.a + t * 0.22;
      const x1 = rx + Math.cos(a) * prevD * maxR * 0.85;
      const y1 = ry + Math.sin(a) * prevD * maxR * 0.85;
      const x2 = rx + Math.cos(a) * st.d * maxR * 0.85;
      const y2 = ry + Math.sin(a) * st.d * maxR * 0.85;
      ctx.strokeStyle = st.s > 2.4 ? 'rgba(125,211,252,0.85)' : 'rgba(233,213,255,0.75)';
      ctx.lineWidth = st.s * st.d;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    ctx.restore();
  }

  function drawMalevolentShrine(ctx, w, h, t) {
    ctx.save();
    ctx.fillStyle = 'rgba(69,10,10,0.46)';
    ctx.fillRect(0, 0, w, h);

    // Glowing Crimson Torii Gate silhouette behind user
    ctx.strokeStyle = 'rgba(239,68,68,0.34)';
    ctx.lineWidth = 8;
    const gx = w * 0.5, gy = h * 0.24, gw = Math.min(w * 0.55, 340);
    ctx.beginPath();
    ctx.moveTo(gx - gw * 0.62, gy); ctx.quadraticCurveTo(gx, gy + 18, gx + gw * 0.62, gy);
    ctx.moveTo(gx - gw * 0.45, gy + 28); ctx.lineTo(gx + gw * 0.45, gy + 28);
    ctx.moveTo(gx - gw * 0.34, gy + 10); ctx.lineTo(gx - gw * 0.38, h);
    ctx.moveTo(gx + gw * 0.34, gy + 10); ctx.lineTo(gx + gw * 0.38, h);
    ctx.stroke();

    // Cleave & Dismantle razor slashes
    if (Math.random() < 0.6) {
      const cx = Math.random() * w, cy = Math.random() * h;
      const ang = (Math.random() - 0.5) * Math.PI;
      const len = 140 + Math.random() * 260;
      slashes.push({ x1: cx - Math.cos(ang) * len, y1: cy - Math.sin(ang) * len, x2: cx + Math.cos(ang) * len, y2: cy + Math.sin(ang) * len, life: 1 });
      spawnParticles(cx, cy, '#fca5a5', 4, 6);
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = slashes.length - 1; i >= 0; i--) {
      const s = slashes[i];
      ctx.strokeStyle = `rgba(239,68,68,${s.life * 0.85})`;
      ctx.lineWidth = 7 * s.life;
      ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${s.life})`;
      ctx.lineWidth = 2 * s.life;
      ctx.stroke();
      s.life -= 0.085;
      if (s.life <= 0) slashes.splice(i, 1);
    }
    ctx.strokeStyle = `rgba(239,68,68,${0.4 + Math.sin(t * 10) * 0.18})`;
    ctx.lineWidth = 12;
    ctx.strokeRect(0, 0, w, h);
    ctx.restore();
  }

  function drawHollowPurple(ctx, a0, a1, palmDist, w, h, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fused = palmDist != null ? palmDist < 0.27 : true;
    if (!fused && a0 && a1) {
      const p0 = toPx(a0, w, h), p1 = toPx(a1, w, h);
      drawGlow(ctx, GLOW.cyan, p0.x, p0.y, 76 + Math.sin(t * 14) * 5);
      drawGlow(ctx, GLOW.red,  p1.x, p1.y, 76 + Math.cos(t * 14) * 5);
      // Magnetic attraction arc
      ctx.strokeStyle = 'rgba(216,180,254,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo((p0.x + p1.x) * 0.5, (p0.y + p1.y) * 0.5 + Math.sin(t * 20) * 24, p1.x, p1.y);
      ctx.stroke();
    } else {
      const mid = a0 && a1 ? { x: (a0.x + a1.x) * 0.5, y: (a0.y + a1.y) * 0.5 } : (a0 || pointerPos);
      const p = toPx(mid, w, h);
      const r = 82 + Math.sin(t * 18) * 9;
      drawGlow(ctx, GLOW.purple, p.x, p.y, r * 2.2);
      const sw = (t * 2.2) % 1;
      ctx.strokeStyle = `rgba(243,232,255,${(1 - sw) * 0.9})`;
      ctx.lineWidth = 4 * (1 - sw);
      ctx.beginPath(); ctx.arc(p.x, p.y, r * (0.8 + sw * 1.8), 0, Math.PI * 2); ctx.stroke();
      if (Math.random() < 0.9) spawnParticles(p.x, p.y, Math.random() < 0.5 ? '#e9d5ff' : '#a855f7', 3, 6.5);
    }
    ctx.restore();
  }

  function drawFireball(ctx, x, y, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const r = 64 + Math.sin(t * 18) * 8;
    drawGlow(ctx, GLOW.fire, x, y, r * 2.0);
    // Swirling flame tongues
    for (let i = 0; i < 5; i++) {
      const a = t * 6 + i * 1.26;
      const fx = x + Math.cos(a) * r * 0.35;
      const fy = y + Math.sin(a) * r * 0.25 - 12;
      drawGlow(ctx, GLOW.fire, fx, fy, r * 0.72);
    }
    ctx.restore();
    if (Math.random() < 0.9) spawnParticles(x, y - 10, Math.random() < 0.5 ? '#fb923c' : '#fde047', 3, 4.5, 3.2);
  }

  function drawSkeleton(ctx, lm, w, h, color) {
    ctx.save();
    ctx.strokeStyle = color || 'rgba(56,189,248,0.85)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (const [a, b] of HAND_CONNS) {
      const pa = toPx(lm[a], w, h), pb = toPx(lm[b], w, h);
      ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y);
    }
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (const pt of lm) {
      const p = toPx(pt, w, h);
      ctx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
    }
    ctx.restore();
  }

  /* ---------- Battle Mode ---------- */
  function pickNextTarget() {
    const poolSp = SPELLS.filter(s => s.id !== STATE.targetSpell?.id);
    STATE.targetSpell = poolSp[Math.floor(Math.random() * poolSp.length)] || SPELLS[0];
    STATE.spellCharge = 0;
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
    STATE.camOn = false; STATE.handsCount = 0; STATE.fps = 0; lastResults = null;
  }

  async function startCamera() {
    stopCamera();
    STATE.aiErr = '';
    try {
      // 640x480 webcam feed = 4x faster MediaPipe GPU inference & 60 FPS animation!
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
      STATE.aiErr = 'Camera unavailable (' + (e?.message || 'denied') + '). Tap any jutsu below to cast with mouse/touch!';
      window.jutsuPage();
    }
  }

  function updateHud() {
    const hud = document.getElementById('jutsu-hud');
    if (hud) {
      const aiTxt = STATE.loadingAI ? 'Loading GPU AI…' : STATE.aiReady ? 'GPU AI: live' : (STATE.camOn ? 'Camera live' : 'Demo Mode');
      hud.textContent = `${STATE.handsCount}/2 hands · ${STATE.fps} FPS · ${aiTxt}`;
    }
    const bat = document.getElementById('jutsu-battle-hud');
    if (bat && STATE.mode === 'battle' && STATE.targetSpell) {
      bat.innerHTML = `<b>Cast: ${esc(STATE.targetSpell.name)}</b> <span style="opacity:.85">(${esc(STATE.targetSpell.gesture)})</span> · Score: <b>${STATE.score}</b> · ×${STATE.combo} · ⏱ <b>${STATE.timeLeft}s</b>`;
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

      const cw = canvas.clientWidth || 720;
      const ch = canvas.clientHeight || 420;
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }

      frameCount++;
      if (now - fpsStamp >= 500) {
        STATE.fps = Math.round((frameCount * 1000) / (now - fpsStamp));
        frameCount = 0; fpsStamp = now;
        updateHud();
      }

      // Draw video or dark dojo backdrop
      ctx.save();
      if (STATE.camOn && vid && vid.readyState >= 2) {
        if (STATE.mirror) { ctx.translate(cw, 0); ctx.scale(-1, 1); }
        const vw = vid.videoWidth || cw, vh = vid.videoHeight || ch;
        const sc = Math.max(cw / vw, ch / vh);
        const dw = vw * sc, dh = vh * sc;
        ctx.drawImage(vid, (cw - dw) * 0.5, (ch - dh) * 0.5, dw, dh);
      } else {
        ctx.fillStyle = '#090d16';
        ctx.fillRect(0, 0, cw, ch);
      }
      ctx.restore();

      // GPU Hand Tracking on new video frame
      if (STATE.camOn && handLandmarker && vid && vid.readyState >= 2 && vid.currentTime !== lastVideoTime) {
        lastVideoTime = vid.currentTime;
        try {
          lastResults = handLandmarker.detectForVideo(vid, now);
          STATE.handsCount = lastResults?.landmarks?.length || 0;
        } catch {}
      }

      const detected = classifyHands(lastResults?.landmarks || []);
      // Tiny 140ms hold debounce so brief tracking drops never flicker the spell
      let camSpell = detected.spell;
      if (camSpell) { lastDetectedSpell = camSpell; lostSpellAt = 0; }
      else if (lastDetectedSpell) {
        if (!lostSpellAt) lostSpellAt = now;
        if (now - lostSpellAt < 140) camSpell = lastDetectedSpell;
        else lastDetectedSpell = '';
      }

      const activeId = camSpell || STATE.demoSpell;
      const spellObj = SPELLS.find(s => s.id === activeId) || null;

      if (activeId && activeId !== STATE.activeSpell) {
        STATE.activeSpell = activeId;
        STATE.spellStartedAt = t;
        if (spellObj) {
          STATE.bannerText = spellObj.name;
          STATE.bannerJp = spellObj.jp;
          STATE.bannerColor = spellObj.color;
          STATE.bannerUntil = now + 2100;
          STATE.flashAlpha = activeId === 'void' || activeId === 'shrine' ? 0.72 : 0.32;
          STATE.flashColor = activeId === 'shrine' ? '#ef4444' : '#ffffff';
          playSfx(activeId);
        }
      } else if (!activeId) {
        STATE.activeSpell = '';
      }

      const age = Math.max(0, t - STATE.spellStartedAt);
      const a0 = lerpAnchor(detected.anchors[0], smoothA);
      const a1 = lerpAnchor(detected.anchors[1], smoothB);

      if (activeId === 'void') {
        drawUnlimitedVoid(ctx, cw, ch, t, age);
      } else if (activeId === 'shrine') {
        drawMalevolentShrine(ctx, cw, ch, t);
      } else if (activeId === 'rasengan') {
        const pt = a0 ? toPx(a0, cw, ch) : { x: pointerPos.x * cw, y: pointerPos.y * ch };
        drawRasengan(ctx, pt.x, pt.y - 26, t, age);
      } else if (activeId === 'chidori') {
        const pt = a0 ? toPx(a0, cw, ch) : { x: pointerPos.x * cw, y: pointerPos.y * ch };
        drawChidori(ctx, pt.x, pt.y, t);
      } else if (activeId === 'purple') {
        drawHollowPurple(ctx, a0, a1, detected.palmDist, cw, ch, t);
      } else if (activeId === 'fireball') {
        const pt = a0 ? toPx(a0, cw, ch) : { x: pointerPos.x * cw, y: pointerPos.y * ch };
        drawFireball(ctx, pt.x, pt.y - 18, t);
      }

      if (STATE.showSkeleton && lastResults?.landmarks?.length) {
        for (const lm of lastResults.landmarks) drawSkeleton(ctx, lm, cw, ch, spellObj?.color || 'rgba(56,189,248,0.85)');
      }

      // Update & draw zero-GC particle pool
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < POOL_SIZE; i++) {
        const p = pool[i];
        if (!p.on) continue;
        p.x += p.vx; p.y += p.vy; p.life -= p.decay;
        if (p.life <= 0) { p.on = false; continue; }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // Impact activation flash
      if (STATE.flashAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = STATE.flashAlpha;
        ctx.fillStyle = STATE.flashColor;
        ctx.fillRect(0, 0, cw, ch);
        ctx.restore();
        STATE.flashAlpha *= 0.84;
      }

      // Battle mode charge bar
      if (STATE.mode === 'battle' && !STATE.gameOver && STATE.targetSpell) {
        if (activeId === STATE.targetSpell.id) {
          STATE.spellCharge = Math.min(1, STATE.spellCharge + 0.032);
          if (STATE.spellCharge >= 1) {
            STATE.combo++;
            STATE.score += 100 + STATE.combo * 25;
            STATE.flashAlpha = 0.4; STATE.flashColor = STATE.targetSpell.color;
            playSfx('hit');
            spawnParticles(cw * 0.5, ch * 0.5, STATE.targetSpell.color, 32, 9);
            pickNextTarget();
            updateHud();
          }
        } else {
          STATE.spellCharge = Math.max(0, STATE.spellCharge - 0.015);
        }
        if (STATE.spellCharge > 0.02) {
          ctx.fillStyle = 'rgba(15,23,42,0.75)';
          ctx.fillRect(cw * 0.25, ch - 24, cw * 0.5, 9);
          ctx.fillStyle = STATE.targetSpell.color;
          ctx.fillRect(cw * 0.25, ch - 24, cw * 0.5 * STATE.spellCharge, 9);
        }
      }

      // Anime Kanji Callout
      if (now < STATE.bannerUntil && STATE.bannerText) {
        const alpha = Math.min(1, (STATE.bannerUntil - now) / 380);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.textAlign = 'center';
        ctx.font = `900 ${Math.round(Math.min(34, cw * 0.055))}px system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillText(STATE.bannerJp, cw * 0.5 + 2, ch * 0.2 + 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(STATE.bannerJp, cw * 0.5, ch * 0.2);
        ctx.font = `800 ${Math.round(Math.min(17, cw * 0.028))}px system-ui, sans-serif`;
        ctx.fillStyle = STATE.bannerColor;
        ctx.fillText(STATE.bannerText.toUpperCase(), cw * 0.5, ch * 0.2 + 25);
        ctx.restore();
      }

      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
  }

  window.jutsuPage = function jutsuPage() {
    if (typeof setAppView === 'function') setAppView('jutsu'); else if (typeof VIEW !== 'undefined') VIEW = 'jutsu';
    const root = document.getElementById('app');
    if (!root) return;

    root.innerHTML = `<div class="gm-page" style="max-width:1020px;margin:0 auto;display:grid;gap:14px">
      <header class="dashboard-head gm-head" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap;min-width:0">
          <button type="button" class="backbtn" id="jutsu-back" data-a="games" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <div style="min-width:0">
            <h2 style="margin:0">Anime Jutsu Cam</h2>
            <p class="mut" style="margin:0;font-size:12.5px">60 FPS GPU hand-tracking · Rasengan, Chidori &amp; Domain Expansion</p>
          </div>
        </div>
        <div class="project-strip" role="tablist" style="width:fit-content">
          <button type="button" class="chip${STATE.mode === 'free' ? ' on' : ''}" id="jutsu-mode-free">Free Play</button>
          <button type="button" class="chip${STATE.mode === 'battle' ? ' on' : ''}" id="jutsu-mode-battle">Handspell Battle</button>
        </div>
      </header>

      <section class="card" style="padding:12px;display:grid;gap:10px">
        <div style="position:relative;border-radius:14px;overflow:hidden;background:#090d16;border:1px solid var(--line);aspect-ratio:16/10;min-height:280px;max-height:62vh">
          <video id="jutsu-video" playsinline muted style="display:none"></video>
          <canvas id="jutsu-canvas" style="width:100%;height:100%;display:block;touch-action:none"></canvas>

          <div id="jutsu-hud" style="position:absolute;top:10px;left:10px;padding:5px 11px;border-radius:999px;background:rgba(15,23,42,0.74);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,0.16);color:#f8fafc;font-size:12px;font-weight:700;font-family:monospace">
            ${STATE.handsCount}/2 hands · ${STATE.fps} FPS · ${STATE.loadingAI ? 'Loading GPU AI…' : STATE.aiReady ? 'GPU AI: live' : 'Demo Mode'}
          </div>

          ${STATE.mode === 'battle' && STATE.targetSpell && !STATE.gameOver ? `<div id="jutsu-battle-hud" style="position:absolute;top:10px;right:10px;padding:6px 12px;border-radius:12px;background:rgba(15,23,42,0.84);backdrop-filter:blur(8px);border:1px solid ${STATE.targetSpell.color};color:#fff;font-size:12.5px">
            <b>Cast: ${esc(STATE.targetSpell.name)}</b> <span style="opacity:.85">(${esc(STATE.targetSpell.gesture)})</span> · Score: <b>${STATE.score}</b> · ⏱ <b>${STATE.timeLeft}s</b>
          </div>` : ''}

          ${!STATE.camOn && !STATE.demoSpell ? `<div style="position:absolute;inset:0;display:grid;place-items:center;padding:20px;text-align:center;pointer-events:none">
            <div style="max-width:360px;display:grid;gap:10px;justify-items:center;pointer-events:auto">
              <div style="font-size:38px">✋⚡🌀</div>
              <b style="font-size:17px;color:#fff">Turn on Camera for Live Hand Jutsu</b>
              <p style="margin:0;font-size:12.5px;color:#cbd5e1">100% on-device GPU AI — video never leaves your browser. Or tap any technique below to preview with mouse/touch!</p>
              <button type="button" class="btn" id="jutsu-start-cam" style="min-height:40px;padding:6px 20px;font-size:13.5px">📷 Start Live AI</button>
            </div>
          </div>` : ''}

          ${STATE.mode === 'battle' && STATE.gameOver ? `<div style="position:absolute;inset:0;background:rgba(2,6,23,0.78);display:grid;place-items:center;text-align:center;padding:20px">
            <div style="display:grid;gap:10px;justify-items:center">
              <b style="font-size:24px;color:#fff">Time's Up!</b>
              <div style="font-size:15px;color:#cbd5e1">Score: <b style="color:var(--ac)">${STATE.score}</b> · Best: <b>${STATE.hi}</b></div>
              <button type="button" class="btn" id="jutsu-play-again">Play Again</button>
            </div>
          </div>` : ''}

          <div style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);display:flex;gap:6px;flex-wrap:wrap;justify-content:center;padding:5px 8px;border-radius:999px;background:rgba(15,23,42,0.74);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,0.14)">
            <button type="button" class="${STATE.camOn ? 'btn alt' : 'btn'}" id="jutsu-cam-toggle" style="min-height:30px;padding:3px 12px;font-size:12px">${STATE.camOn ? '⏹ Stop Cam' : '📷 Live AI'}</button>
            <button type="button" class="chip${STATE.showSkeleton ? ' on' : ''}" id="jutsu-skel" style="min-height:30px;padding:3px 10px;font-size:12px">Skeleton</button>
            <button type="button" class="chip" id="jutsu-flip" style="min-height:30px;padding:3px 10px;font-size:12px" title="Flip Camera">🔄 Flip</button>
            <button type="button" class="chip" id="jutsu-mute" style="min-height:30px;padding:3px 10px;font-size:12px">${STATE.muted ? '🔇' : '🔊'}</button>
          </div>
        </div>

        ${STATE.aiErr ? `<div style="padding:8px 12px;border-radius:10px;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.4);color:#f87171;font-size:12.5px">${esc(STATE.aiErr)}</div>` : ''}

        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px">
          ${SPELLS.map(sp => {
            const on = STATE.demoSpell === sp.id || STATE.activeSpell === sp.id;
            return `<button type="button" class="card" data-jutsu-demo="${sp.id}" style="padding:10px 11px;text-align:left;cursor:pointer;display:grid;gap:3px;border-color:${on ? sp.color : 'var(--line)'};box-shadow:${on ? `0 0 0 1px ${sp.color}` : 'none'}">
              <div class="row" style="justify-content:space-between;align-items:center;gap:4px">
                <b style="font-size:13px;color:${sp.color}">${esc(sp.name)}</b>
                <span class="mut" style="font-size:10.5px">${esc(sp.anime)}</span>
              </div>
              <div style="font-size:11.5px;font-weight:600">${esc(sp.gesture)}</div>
              <div class="mut" style="font-size:10.5px">${esc(sp.jp)}</div>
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
      canvas.addEventListener('pointerdown', setPt);
    }

    root.querySelector('#jutsu-back')?.addEventListener('click', stopCamera);
    root.querySelector('#jutsu-start-cam')?.addEventListener('click', startCamera);
    root.querySelector('#jutsu-cam-toggle')?.addEventListener('click', () => { if (STATE.camOn) { stopCamera(); jutsuPage(); } else void startCamera(); });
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

    root.querySelectorAll('[data-jutsu-demo]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.jutsuDemo;
      STATE.demoSpell = STATE.demoSpell === id ? '' : id;
      if (STATE.demoSpell) {
        const sp = SPELLS.find(x => x.id === id);
        if (sp) {
          STATE.bannerText = sp.name; STATE.bannerJp = sp.jp; STATE.bannerColor = sp.color;
          STATE.bannerUntil = performance.now() + 2100;
          STATE.spellStartedAt = performance.now() * 0.001;
          STATE.flashAlpha = id === 'void' || id === 'shrine' ? 0.72 : 0.32;
          STATE.flashColor = id === 'shrine' ? '#ef4444' : '#ffffff';
          playSfx(id);
        }
      }
      jutsuPage();
    }));
  };
})();
