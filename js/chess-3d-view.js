/* LockInLah — Fast Real 3D Sculpted Chess Renderer (Backface Culled, Precomputed Normals, Hover & Coordinates) */
(function () {
  /* Lathe profiles [radius, height] for authentic 3D Staunton-style chess pieces */
  const PROFILES = {
    P: [[0.33, 0], [0.33, 0.08], [0.24, 0.16], [0.14, 0.30], [0.12, 0.50], [0.20, 0.56], [0.13, 0.60], [0.20, 0.74], [0.13, 0.85], [0.01, 0.89]],
    R: [[0.35, 0], [0.35, 0.10], [0.27, 0.18], [0.21, 0.30], [0.19, 0.72], [0.28, 0.80], [0.28, 0.98], [0.20, 0.98], [0.01, 0.90]],
    N: [[0.35, 0], [0.35, 0.10], [0.27, 0.18], [0.20, 0.34], [0.18, 0.56], [0.25, 0.76], [0.14, 0.94], [0.01, 0.98]],
    B: [[0.35, 0], [0.35, 0.10], [0.26, 0.18], [0.16, 0.36], [0.15, 0.62], [0.23, 0.72], [0.18, 0.90], [0.09, 1.06], [0.01, 1.14]],
    Q: [[0.37, 0], [0.37, 0.11], [0.29, 0.20], [0.18, 0.40], [0.16, 0.74], [0.27, 0.86], [0.20, 0.96], [0.29, 1.14], [0.11, 1.22], [0.01, 1.30]],
    K: [[0.38, 0], [0.38, 0.12], [0.30, 0.22], [0.19, 0.42], [0.17, 0.80], [0.28, 0.92], [0.22, 1.04], [0.26, 1.18], [0.10, 1.26], [0.01, 1.42]]
  };

  /* Precompute quad vertices + unit face normals once at startup for blazing-fast rendering */
  function buildLatheMesh(type, segs = 10) {
    const prof = PROFILES[type] || PROFILES.P;
    const faces = [];
    const pushQuad = (v0, v1, v2, v3) => {
      const ax = v1[0] - v0[0], ay = v1[1] - v0[1], az = v1[2] - v0[2];
      const bx = v2[0] - v0[0], by = v2[1] - v0[1], bz = v2[2] - v0[2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      faces.push({ v: [v0, v1, v2, v3], n: [nx / nl, ny / nl, nz / nl] });
    };
    for (let i = 0; i < prof.length - 1; i++) {
      const [r0, y0] = prof[i], [r1, y1] = prof[i + 1];
      for (let s = 0; s < segs; s++) {
        const a0 = (s / segs) * Math.PI * 2;
        const a1 = ((s + 1) / segs) * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        const skew0 = type === 'N' && y0 > 0.5 ? 0.15 * (y0 - 0.5) : 0;
        const skew1 = type === 'N' && y1 > 0.5 ? 0.15 * (y1 - 0.5) : 0;
        pushQuad(
          [r0 * c0, y0, r0 * s0 + skew0],
          [r0 * c1, y0, r0 * s1 + skew0],
          [r1 * c1, y1, r1 * s1 + skew1],
          [r1 * c0, y1, r1 * s0 + skew1]
        );
      }
    }
    if (type === 'K') {
      const addBox = (cx, cy, cz, wx, wy, wz) => {
        const x0 = cx - wx, x1 = cx + wx, y0 = cy - wy, y1 = cy + wy, z0 = cz - wz, z1 = cz + wz;
        pushQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
        pushQuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
        pushQuad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
        pushQuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
        pushQuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
      };
      addBox(0, 1.38, 0, 0.045, 0.12, 0.045);
      addBox(0, 1.40, 0, 0.11, 0.04, 0.045);
    }
    return faces;
  }

  const MESHES = {};
  for (const k of Object.keys(PROFILES)) MESHES[k] = buildLatheMesh(k, 10);

  const LIGHT = [-0.45, 0.82, -0.35];
  const LN = Math.hypot(LIGHT[0], LIGHT[1], LIGHT[2]);
  const LX = LIGHT[0] / LN, LY = LIGHT[1] / LN, LZ = LIGHT[2] / LN;

  const ANIME_PALETTE = {
    w: {
      K: { hair: '#ffd166', hair2: '#f4a261', dress: '#fff5f8', trim: '#f59e0b', eye: '#3b82f6', badge: 'K' },
      Q: { hair: '#ff8fab', hair2: '#fb6f92', dress: '#fff0f6', trim: '#ec4899', eye: '#a855f7', badge: 'Q' },
      R: { hair: '#7dd3fc', hair2: '#38bdf8', dress: '#f0f9ff', trim: '#0284c7', eye: '#0ea5e9', badge: 'R' },
      B: { hair: '#c4b5fd', hair2: '#a78bfa', dress: '#f5f3ff', trim: '#7c3aed', eye: '#8b5cf6', badge: 'B' },
      N: { hair: '#6ee7b7', hair2: '#34d399', dress: '#ecfdf5', trim: '#059669', eye: '#10b981', badge: 'N' },
      P: { hair: '#fbcfe8', hair2: '#f472b6', dress: '#fff7fb', trim: '#f472b6', eye: '#ec4899', badge: 'P' }
    },
    b: {
      K: { hair: '#fb7185', hair2: '#be123c', dress: '#2d1636', trim: '#f43f5e', eye: '#f43f5e', badge: 'K' },
      Q: { hair: '#c084fc', hair2: '#7e22ce', dress: '#241438', trim: '#c084fc', eye: '#e879f9', badge: 'Q' },
      R: { hair: '#38bdf8', hair2: '#0369a1', dress: '#16243d', trim: '#38bdf8', eye: '#22d3ee', badge: 'R' },
      B: { hair: '#818cf8', hair2: '#4338ca', dress: '#1c1b3a', trim: '#818cf8', eye: '#a5b4fc', badge: 'B' },
      N: { hair: '#2dd4bf', hair2: '#0f766e', dress: '#132a2e', trim: '#2dd4bf', eye: '#5eead4', badge: 'N' },
      P: { hair: '#a5b4fc', hair2: '#4f46e5', dress: '#1e1b33', trim: '#818cf8', eye: '#c4b5fd', badge: 'P' }
    }
  };

  const ANIME_SPRITES = {};
  function getAnimeFigurine(pieceKey) {
    if (ANIME_SPRITES[pieceKey]) return ANIME_SPRITES[pieceKey];
    const side = pieceKey[0], type = pieceKey[1];
    const pal = (ANIME_PALETTE[side] || ANIME_PALETTE.w)[type] || ANIME_PALETTE.w.P;
    const isW = side === 'w';
    const cv = document.createElement('canvas');
    cv.width = 160; cv.height = 200;
    const c = cv.getContext('2d');
    const ink = isW ? '#3d1e3b' : '#f8e7ff';
    const skin = '#ffe6d9';

    c.lineJoin = 'round';
    c.lineCap = 'round';

    // Back flowing anime hair
    c.fillStyle = pal.hair2;
    c.strokeStyle = ink;
    c.lineWidth = 3.2;
    c.beginPath();
    if (type === 'Q' || type === 'K') {
      c.moveTo(46, 68); c.quadraticCurveTo(22, 118, 34, 168); c.lineTo(126, 168); c.quadraticCurveTo(138, 118, 114, 68);
    } else if (type === 'N') {
      // Dynamic twin-tail / ponytail
      c.moveTo(48, 72); c.quadraticCurveTo(18, 102, 28, 146); c.quadraticCurveTo(50, 140, 56, 114);
      c.lineTo(104, 114); c.quadraticCurveTo(110, 140, 132, 146); c.quadraticCurveTo(142, 102, 112, 72);
    } else {
      c.moveTo(46, 70); c.quadraticCurveTo(32, 115, 42, 148); c.lineTo(118, 148); c.quadraticCurveTo(128, 115, 114, 70);
    }
    c.closePath();
    c.fill(); c.stroke();

    // Cute anime dress / armor body
    c.fillStyle = pal.dress;
    c.beginPath();
    c.moveTo(64, 118); c.lineTo(96, 118);
    c.quadraticCurveTo(118, 146, 120, 176);
    c.quadraticCurveTo(80, 186, 40, 176);
    c.quadraticCurveTo(42, 146, 64, 118);
    c.closePath();
    c.fill(); c.stroke();

    // Dress trim & ribbon bow
    c.fillStyle = pal.trim;
    c.beginPath();
    c.moveTo(46, 164); c.quadraticCurveTo(80, 174, 114, 164); c.lineTo(118, 174); c.quadraticCurveTo(80, 184, 42, 174); c.closePath();
    c.fill();
    // Center bow on chest
    c.beginPath();
    c.moveTo(80, 126); c.lineTo(66, 120); c.lineTo(66, 134); c.closePath();
    c.moveTo(80, 126); c.lineTo(94, 120); c.lineTo(94, 134); c.closePath();
    c.fill(); c.stroke();

    // Role weapon / prop on side
    c.strokeStyle = pal.trim;
    c.lineWidth = 4;
    if (type === 'K' || type === 'B') {
      c.beginPath(); c.moveTo(126, 64); c.lineTo(120, 172); c.stroke();
      c.fillStyle = '#fde047'; c.strokeStyle = ink; c.lineWidth = 2.4;
      c.beginPath(); c.arc(126, 58, 10, 0, Math.PI * 2); c.fill(); c.stroke();
    } else if (type === 'N') {
      // Knight lance
      c.beginPath(); c.moveTo(128, 44); c.lineTo(118, 172); c.stroke();
      c.fillStyle = '#e2e8f0'; c.strokeStyle = ink; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(128, 30); c.lineTo(136, 56); c.lineTo(120, 56); c.closePath(); c.fill(); c.stroke();
    } else if (type === 'R') {
      // Shield
      c.fillStyle = pal.trim; c.strokeStyle = ink; c.lineWidth = 2.6;
      c.beginPath(); c.roundRect(106, 118, 28, 36, 8); c.fill(); c.stroke();
    } else if (type === 'P') {
      // Cute star wand/sword
      c.beginPath(); c.moveTo(122, 100); c.lineTo(118, 166); c.stroke();
    }

    // Head (chibi anime proportion)
    c.fillStyle = skin;
    c.strokeStyle = ink;
    c.lineWidth = 3.2;
    c.beginPath();
    c.ellipse(80, 82, 34, 32, 0, 0, Math.PI * 2);
    c.fill(); c.stroke();

    // Rosy anime cheeks
    c.fillStyle = 'rgba(255,118,158,.42)';
    c.beginPath(); c.ellipse(58, 92, 6.5, 3.8, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(102, 92, 6.5, 3.8, 0, 0, Math.PI * 2); c.fill();

    // Big expressive sparkling anime eyes
    for (const ex of [66, 94]) {
      c.fillStyle = '#1f1229';
      c.beginPath(); c.ellipse(ex, 82, 6.8, 8.8, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = pal.eye;
      c.beginPath(); c.ellipse(ex, 84, 5.2, 6.2, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(ex - 2.2, 79, 2.7, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(ex + 2.2, 86, 1.4, 0, Math.PI * 2); c.fill();
    }
    // Cute smile
    c.strokeStyle = '#9d4edd';
    c.lineWidth = 2.2;
    c.beginPath(); c.arc(80, 93, 4.5, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();

    // Front anime bangs & side locks
    c.fillStyle = pal.hair;
    c.strokeStyle = ink;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(44, 78);
    c.quadraticCurveTo(44, 42, 80, 42);
    c.quadraticCurveTo(116, 42, 116, 78);
    c.lineTo(106, 68); c.lineTo(96, 77); c.lineTo(84, 65); c.lineTo(74, 76); c.lineTo(62, 66); c.lineTo(52, 76);
    c.closePath();
    c.fill(); c.stroke();

    // Headgear / Crown / Hat by chess role!
    c.fillStyle = type === 'K' ? '#fbbf24' : pal.trim;
    c.strokeStyle = ink;
    c.lineWidth = 2.6;
    if (type === 'K') {
      // Royal Crown + Cross
      c.beginPath();
      c.moveTo(56, 46); c.lineTo(52, 24); c.lineTo(68, 34); c.lineTo(80, 16); c.lineTo(92, 34); c.lineTo(108, 24); c.lineTo(104, 46); c.closePath();
      c.fill(); c.stroke();
    } else if (type === 'Q') {
      // Tiara with star gem
      c.beginPath();
      c.moveTo(58, 46); c.lineTo(66, 26); c.lineTo(80, 36); c.lineTo(94, 26); c.lineTo(102, 46); c.closePath();
      c.fill(); c.stroke();
      c.fillStyle = '#fde047';
      c.beginPath(); c.arc(80, 22, 5.5, 0, Math.PI * 2); c.fill(); c.stroke();
    } else if (type === 'B') {
      // Cute pointed mage hat
      c.beginPath();
      c.moveTo(44, 48); c.quadraticCurveTo(80, 42, 116, 48); c.lineTo(94, 38); c.lineTo(82, 12); c.lineTo(64, 38); c.closePath();
      c.fill(); c.stroke();
    } else if (type === 'R') {
      // Castle-battlement headband
      c.beginPath();
      c.rect(58, 30, 10, 14); c.rect(75, 28, 10, 16); c.rect(92, 30, 10, 14);
      c.fill(); c.stroke();
    } else if (type === 'N') {
      // Cute winged knight ears/plume
      c.beginPath();
      c.moveTo(54, 46); c.lineTo(42, 24); c.lineTo(66, 38); c.closePath();
      c.moveTo(106, 46); c.lineTo(118, 24); c.lineTo(94, 38); c.closePath();
      c.fill(); c.stroke();
    } else {
      // Cute hair bow for Pawn
      c.beginPath();
      c.moveTo(80, 42); c.lineTo(62, 30); c.lineTo(66, 46); c.closePath();
      c.moveTo(80, 42); c.lineTo(98, 30); c.lineTo(94, 46); c.closePath();
      c.fill(); c.stroke();
    }

    ANIME_SPRITES[pieceKey] = cv;
    return cv;
  }

  function hexToRgb(hex) {
    const h = String(hex || '#999999').replace('#', '');
    const v = h.length === 3 ? h.split('').map(c => c + c).join('') : h.padEnd(6, '8').slice(0, 6);
    return [parseInt(v.slice(0, 2), 16) || 128, parseInt(v.slice(2, 4), 16) || 128, parseInt(v.slice(4, 6), 16) || 128];
  }

  function shadeRgb(rgb, f, spec) {
    const sp = spec ? spec * 255 : 0;
    const r = Math.min(255, Math.max(0, (rgb[0] * f + sp) | 0));
    const g = Math.min(255, Math.max(0, (rgb[1] * f + sp) | 0));
    const b = Math.min(255, Math.max(0, (rgb[2] * f + sp) | 0));
    return `rgb(${r},${g},${b})`;
  }

  function makeCamera(w, h, tiltDeg, yawDeg) {
    const pitch = (tiltDeg * Math.PI) / 180;
    const yaw = (yawDeg * Math.PI) / 180;
    const dist = 11.8;
    const fov = Math.min(w, h) * 1.18;
    const cx = w * 0.5, cy = h * 0.55;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const cyw = Math.cos(yaw), syw = Math.sin(yaw);

    function toCamZ(x, y, z) {
      const rz = -(x * syw + z * cyw);
      return -y * sp + rz * cp + dist;
    }
    function project(x, y, z) {
      const rx = x * cyw - z * syw;
      const rz = -(x * syw + z * cyw);
      const ry2 = y * cp + rz * sp;
      const rz2 = -y * sp + rz * cp + dist;
      const s = fov / (rz2 > 0.5 ? rz2 : 0.5);
      return [cx + rx * s, cy - ry2 * s, rz2];
    }
    function pickBoardSquare(px, py, flip) {
      const dx = (px - cx) / fov;
      const dy = -(py - cy) / fov;
      const dz = 1;
      const inv = (vx, vy, vz) => {
        const y1 = vy * cp - vz * sp;
        const rz1 = vy * sp + vz * cp;
        const z0 = -rz1;
        return [vx * cyw + z0 * syw, y1, -vx * syw + z0 * cyw];
      };
      const orig = inv(0, 0, -dist);
      const dir = inv(dx, dy, dz);
      if (Math.abs(dir[1]) < 1e-5) return -1;
      const t = -orig[1] / dir[1];
      if (t <= 0) return -1;
      const c = Math.floor(orig[0] + dir[0] * t + 4);
      const r = Math.floor(orig[2] + dir[2] * t + 4);
      if (c < 0 || c > 7 || r < 0 || r > 7) return -1;
      const k = r * 8 + c;
      return flip ? 63 - k : k;
    }
    return { project, toCamZ, pickBoardSquare };
  }

  window.renderReal3DChess = function renderReal3DChess(canvas, opts) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const W = Math.max(280, Math.round(rect.width || 500));
    const H = Math.max(280, Math.round(rect.height || 430));
    if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const { board, flip, sel, hover, moves, last, inCheck, kingIdx, ltHex, dkHex, tilt, yaw, pieceStyle } = opts;
    const isAnime = pieceStyle === 'anime';
    const cam = makeCamera(W, H, tilt, yaw);
    const ltRgb = hexToRgb(ltHex || '#ecd9b9');
    const dkRgb = hexToRgb(dkHex || '#8b6f9e');
    const moveSet = new Set((moves || []).map(m => m.to));

    const drawQuad = (p0, p1, p2, p3, fill, stroke) => {
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.lineTo(p3[0], p3[1]);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 0.85; ctx.stroke(); }
    };

    // 1. Thick 3D board slab rim
    const slabH = -0.34, pad = 4.28;
    const rimTop = [[-pad, 0, -pad], [pad, 0, -pad], [pad, 0, pad], [-pad, 0, pad]];
    const rimBot = [[-pad, slabH, -pad], [pad, slabH, -pad], [pad, slabH, pad], [-pad, slabH, pad]];
    const rimFaces = [];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const p0 = cam.project(rimTop[i][0], 0, rimTop[i][2]);
      const p1 = cam.project(rimTop[j][0], 0, rimTop[j][2]);
      const p2 = cam.project(rimBot[j][0], slabH, rimBot[j][2]);
      const p3 = cam.project(rimBot[i][0], slabH, rimBot[i][2]);
      rimFaces.push({ z: (p0[2] + p1[2] + p2[2] + p3[2]) * 0.25, p0, p1, p2, p3, shade: i % 2 ? 0.34 : 0.24 });
    }
    rimFaces.sort((a, b) => b.z - a.z);
    for (const f of rimFaces) drawQuad(f.p0, f.p1, f.p2, f.p3, shadeRgb(dkRgb, f.shade, 0), 'rgba(0,0,0,.32)');
    const rt = rimTop.map(c => cam.project(c[0], 0, c[2]));
    drawQuad(rt[0], rt[1], rt[2], rt[3], shadeRgb(dkRgb, 0.44, 0), 'rgba(255,255,255,.16)');

    // 2. 64 3D Board Squares
    const ltFill = shadeRgb(ltRgb, 0.98, 0), dkFill = shadeRgb(dkRgb, 0.95, 0);
    for (let k = 0; k < 64; k++) {
      const idx = flip ? 63 - k : k;
      const r = k >> 3, c = k & 7;
      const x0 = c - 4, z0 = r - 4;
      const p0 = cam.project(x0, 0.005, z0);
      const p1 = cam.project(x0 + 1, 0.005, z0);
      const p2 = cam.project(x0 + 1, 0.005, z0 + 1);
      const p3 = cam.project(x0, 0.005, z0 + 1);
      let fill = (r + c) & 1 ? dkFill : ltFill;
      if (last && (last.from === idx || last.to === idx)) fill = 'rgba(251,191,36,.64)';
      if (hover === idx && sel !== idx) fill = 'rgba(244,114,182,.42)';
      if (sel === idx) fill = 'rgba(96,165,250,.82)';
      if (inCheck && idx === kingIdx) fill = 'rgba(239,68,68,.86)';
      drawQuad(p0, p1, p2, p3, fill, null);

      if (moveSet.has(idx)) {
        const ctr = cam.project(x0 + 0.5, 0.02, z0 + 0.5);
        const rad = Math.max(4.5, Math.abs(p1[0] - p0[0]) * (board[idx] ? 0.34 : 0.16));
        ctx.beginPath();
        ctx.arc(ctr[0], ctr[1], rad, 0, Math.PI * 2);
        if (board[idx]) {
          ctx.strokeStyle = 'rgba(239,68,68,.92)';
          ctx.lineWidth = 3;
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(20,24,42,.52)';
          ctx.fill();
        }
      }
    }

    // Board file & rank labels along rim (a-h, 1-8)
    ctx.font = '600 10.5px system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,.68)';
    for (let i = 0; i < 8; i++) {
      const fChar = String.fromCharCode(97 + (flip ? 7 - i : i));
      const fp = cam.project(i - 3.5, 0.01, 4.14);
      ctx.fillText(fChar, fp[0], fp[1]);
      const rChar = String(flip ? i + 1 : 8 - i);
      const rp = cam.project(-4.14, 0.01, i - 3.5);
      ctx.fillText(rChar, rp[0], rp[1]);
    }

    // 3. Collect & depth-sort 3D sculpted pieces
    const pieces = [];
    for (let k = 0; k < 64; k++) {
      const idx = flip ? 63 - k : k;
      const piece = board[idx];
      if (!piece) continue;
      const r = k >> 3, c = k & 7;
      const wx = c - 3.5, wz = r - 3.5;
      pieces.push({ idx, piece, wx, wz, depth: cam.toCamZ(wx, 0.4, wz), lift: sel === idx ? 0.24 : 0 });
    }
    pieces.sort((a, b) => b.depth - a.depth);

    const ringPts = (wx, wz, rad, y, segs) => {
      ctx.beginPath();
      for (let s = 0; s < segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const pt = cam.project(wx + Math.cos(a) * rad, y, wz + Math.sin(a) * rad);
        if (s) ctx.lineTo(pt[0], pt[1]); else ctx.moveTo(pt[0], pt[1]);
      }
      ctx.closePath();
    };

    for (const p of pieces) {
      // Soft elliptical ground shadow
      ringPts(p.wx + 0.07, p.wz + 0.07, 0.35, 0.012, 10);
      ctx.fillStyle = 'rgba(0,0,0,.32)';
      ctx.fill();

      const isW = p.piece[0] === 'w';
      const type = p.piece[1];

      if (isAnime) {
        // 3D Glowing Pedestal Base
        const pal = (ANIME_PALETTE[isW ? 'w' : 'b'] || ANIME_PALETTE.w)[type] || ANIME_PALETTE.w.P;
        ringPts(p.wx, p.wz, 0.37, 0.03 + p.lift, 14);
        ctx.fillStyle = isW ? '#fff0f6' : '#231433';
        ctx.fill();
        ctx.strokeStyle = sel === p.idx ? '#60a5fa' : pal.trim;
        ctx.lineWidth = sel === p.idx ? 2.6 : 2;
        ctx.stroke();

        // Project upright 3D standee position & perspective-scaled height
        const basePt = cam.project(p.wx, 0.04 + p.lift, p.wz);
        const hScale = type === 'K' ? 1.56 : type === 'Q' ? 1.48 : type === 'P' ? 1.18 : 1.36;
        const topPt = cam.project(p.wx, hScale + p.lift, p.wz);
        const sprH = Math.max(28, Math.abs(basePt[1] - topPt[1]) * 1.18);
        const sprW = sprH * 0.8;
        const sprite = getAnimeFigurine(p.piece);
        ctx.drawImage(sprite, basePt[0] - sprW * 0.5, basePt[1] - sprH + sprH * 0.06, sprW, sprH);

        // Crisp mini role badge on front of pedestal so piece type is unmistakable
        ctx.font = '800 9.5px system-ui,sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isW ? '#3d1e3b' : '#ffffff';
        ctx.fillText(pal.badge, basePt[0], basePt[1] + 2);
        continue;
      }

      const baseRgb = isW ? [246, 238, 224] : [78, 72, 98];

      if (sel === p.idx) {
        ringPts(p.wx, p.wz, 0.42, 0.016, 12);
        ctx.strokeStyle = 'rgba(96,165,250,.92)';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      const mesh = MESHES[type] || MESHES.P;
      const dirFlip = (isW ? -1 : 1) * (flip ? -1 : 1);
      const tris = [];

      for (let i = 0; i < mesh.length; i++) {
        const f = mesh[i];
        const v = f.v;
        const p0 = cam.project(p.wx + v[0][0], v[0][1] + p.lift, p.wz + v[0][2] * dirFlip);
        const p1 = cam.project(p.wx + v[1][0], v[1][1] + p.lift, p.wz + v[1][2] * dirFlip);
        const p2 = cam.project(p.wx + v[2][0], v[2][1] + p.lift, p.wz + v[2][2] * dirFlip);
        const p3 = cam.project(p.wx + v[3][0], v[3][1] + p.lift, p.wz + v[3][2] * dirFlip);

        // Screen-space backface culling (~50% polygon reduction!)
        const cross = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p1[1] - p0[1]) * (p2[0] - p0[0]);
        if ((dirFlip > 0 ? cross < 0 : cross > 0) && type !== 'K') continue;

        const avgZ = (p0[2] + p1[2] + p2[2] + p3[2]) * 0.25;
        const dot = Math.abs(f.n[0] * LX + f.n[1] * LY + f.n[2] * dirFlip * LZ);
        let shade, spec;
        if (isAnime) {
          shade = dot > 0.72 ? 1.06 : dot > 0.36 ? 0.84 : 0.62;
          spec = dot > 0.88 ? 0.24 : 0;
        } else {
          shade = (isW ? 0.56 : 0.48) + dot * (isW ? 0.44 : 0.62);
          spec = dot > 0.82 ? (dot - 0.82) * 1.15 : 0;
        }
        tris.push({ z: avgZ, p0, p1, p2, p3, fill: shadeRgb(baseRgb, shade, spec) });
      }
      tris.sort((a, b) => b.z - a.z);
      const strokeCol = isAnime ? (isW ? 'rgba(42,20,38,.26)' : 'rgba(255,255,255,.15)') : null;
      for (let i = 0; i < tris.length; i++) {
        const t = tris[i];
        drawQuad(t.p0, t.p1, t.p2, t.p3, t.fill, strokeCol);
      }
    }
    canvas._ch3dPick = (px, py) => cam.pickBoardSquare(px, py, flip);
  };
})();
