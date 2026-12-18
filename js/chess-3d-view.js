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

  const ANIME_W = { K: [255, 215, 120], Q: [255, 158, 205], R: [165, 216, 255], B: [196, 181, 253], N: [167, 243, 208], P: [255, 234, 242] };
  const ANIME_B = { K: [244, 63, 94], Q: [192, 132, 252], R: [56, 189, 248], B: [129, 140, 248], N: [52, 211, 153], P: [110, 114, 245] };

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
      const baseRgb = isAnime
        ? (isW ? (ANIME_W[type] || ANIME_W.P) : (ANIME_B[type] || ANIME_B.P))
        : (isW ? [246, 238, 224] : [78, 72, 98]);

      if (sel === p.idx) {
        ringPts(p.wx, p.wz, 0.42, 0.016, 12);
        ctx.strokeStyle = 'rgba(96,165,250,.92)';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      } else if (isAnime && (type === 'K' || type === 'Q')) {
        ringPts(p.wx, p.wz, 0.43, 0.016, 12);
        ctx.fillStyle = isW ? 'rgba(255,205,110,.26)' : 'rgba(244,63,94,.26)';
        ctx.fill();
        ctx.strokeStyle = isW ? 'rgba(255,220,140,.75)' : 'rgba(244,114,182,.75)';
        ctx.lineWidth = 1.4;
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
