/* LockInLah — Real 3D Sculpted Chess Renderer (100% Offline, True 3D Meshes, Lighting & Ray-Plane Picking) */
(function(){
  /* Lathe profiles [radius, height] for authentic 3D Staunton-style chess pieces */
  const PROFILES = {
    P: [[0.34,0],[0.34,0.08],[0.26,0.16],[0.16,0.28],[0.13,0.48],[0.20,0.54],[0.13,0.58],[0.20,0.72],[0.14,0.84],[0.01,0.88]],
    R: [[0.36,0],[0.36,0.10],[0.28,0.18],[0.22,0.28],[0.19,0.72],[0.28,0.80],[0.28,0.96],[0.20,0.96],[0.20,0.88],[0.01,0.88]],
    N: [[0.36,0],[0.36,0.10],[0.28,0.18],[0.21,0.34],[0.19,0.56],[0.24,0.74],[0.14,0.92],[0.01,0.96]],
    B: [[0.36,0],[0.36,0.10],[0.27,0.18],[0.17,0.34],[0.15,0.62],[0.23,0.70],[0.19,0.88],[0.10,1.02],[0.06,1.08],[0.01,1.12]],
    Q: [[0.38,0],[0.38,0.11],[0.30,0.20],[0.19,0.38],[0.16,0.74],[0.27,0.86],[0.20,0.96],[0.28,1.12],[0.12,1.18],[0.06,1.24],[0.01,1.28]],
    K: [[0.39,0],[0.39,0.12],[0.31,0.22],[0.20,0.40],[0.17,0.80],[0.28,0.92],[0.22,1.04],[0.26,1.18],[0.11,1.24],[0.06,1.38],[0.01,1.42]]
  };

  function buildLatheMesh(type, segs = 12) {
    const prof = PROFILES[type] || PROFILES.P;
    const faces = [];
    for (let i = 0; i < prof.length - 1; i++) {
      const [r0, y0] = prof[i], [r1, y1] = prof[i + 1];
      for (let s = 0; s < segs; s++) {
        const a0 = (s / segs) * Math.PI * 2;
        const a1 = ((s + 1) / segs) * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        const skew0 = type === 'N' && y0 > 0.5 ? 0.14 * (y0 - 0.5) : 0;
        const skew1 = type === 'N' && y1 > 0.5 ? 0.14 * (y1 - 0.5) : 0;
        faces.push([
          [r0 * c0, y0, r0 * s0 + skew0],
          [r0 * c1, y0, r0 * s1 + skew0],
          [r1 * c1, y1, r1 * s1 + skew1],
          [r1 * c0, y1, r1 * s0 + skew1]
        ]);
      }
    }
    if (type === 'K') {
      // Top cross bar
      const addBox = (cx, cy, cz, wx, wy, wz) => {
        const x0 = cx - wx, x1 = cx + wx, y0 = cy - wy, y1 = cy + wy, z0 = cz - wz, z1 = cz + wz;
        faces.push([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]]);
        faces.push([[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]]);
        faces.push([[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]]);
        faces.push([[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]]);
        faces.push([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]]);
      };
      addBox(0, 1.38, 0, 0.045, 0.12, 0.045);
      addBox(0, 1.40, 0, 0.11, 0.04, 0.045);
    }
    return faces;
  }

  const MESHES = {};
  for (const k of Object.keys(PROFILES)) MESHES[k] = buildLatheMesh(k, 16);

  function hexToRgb(hex) {
    const h = String(hex || '#999999').replace('#', '');
    const v = h.length === 3 ? h.split('').map(c => c + c).join('') : h.padEnd(6, '8').slice(0, 6);
    return [parseInt(v.slice(0, 2), 16) || 128, parseInt(v.slice(2, 4), 16) || 128, parseInt(v.slice(4, 6), 16) || 128];
  }
  function shadeRgb(rgb, f, spec = 0) {
    const r = Math.min(255, Math.max(0, Math.round(rgb[0] * f + spec * 255)));
    const g = Math.min(255, Math.max(0, Math.round(rgb[1] * f + spec * 255)));
    const b = Math.min(255, Math.max(0, Math.round(rgb[2] * f + spec * 255)));
    return `rgb(${r},${g},${b})`;
  }

  function makeCamera(w, h, tiltDeg, yawDeg) {
    const pitch = (tiltDeg * Math.PI) / 180;
    const yaw = (yawDeg * Math.PI) / 180;
    const dist = 12.2;
    const fov = Math.min(w, h) * 1.15;
    const cx = w * 0.5, cy = h * 0.56;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const cyw = Math.cos(yaw), syw = Math.sin(yaw);

    function toCam(x, y, z) {
      // Positive z = front (White, closer to camera); negative z = back (Black, farther)
      const rx = x * cyw - z * syw;
      const rz = -(x * syw + z * cyw);
      const ry2 = y * cp + rz * sp;
      const rz2 = -y * sp + rz * cp + dist;
      return [rx, ry2, rz2];
    }
    function project(x, y, z) {
      const [rx, ry, rz] = toCam(x, y, z);
      const s = fov / Math.max(0.5, rz);
      return [cx + rx * s, cy - ry * s, rz];
    }
    function pickBoardSquare(px, py, flip) {
      const dx = (px - cx) / fov;
      const dy = -(py - cy) / fov;
      const dz = 1;
      const inv = (vx, vy, vz) => {
        const y1 = vy * cp - vz * sp;
        const rz1 = vy * sp + vz * cp;
        const z0 = -rz1;
        const x2 = vx * cyw + z0 * syw;
        const z2 = -vx * syw + z0 * cyw;
        return [x2, y1, z2];
      };
      const orig = inv(0, 0, -dist);
      const dir = inv(dx, dy, dz);
      if (Math.abs(dir[1]) < 1e-5) return -1;
      const t = -orig[1] / dir[1];
      if (t <= 0) return -1;
      const wx = orig[0] + dir[0] * t;
      const wz = orig[2] + dir[2] * t;
      const c = Math.floor(wx + 4);
      const r = Math.floor(wz + 4);
      if (c < 0 || c > 7 || r < 0 || r > 7) return -1;
      const k = r * 8 + c;
      return flip ? 63 - k : k;
    }
    return { project, toCam, pickBoardSquare };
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

    const { board, flip, sel, moves, last, inCheck, kingIdx, ltHex, dkHex, tilt, yaw, pieceStyle } = opts;
    const isAnime = pieceStyle === 'anime';
    const cam = makeCamera(W, H, tilt, yaw);
    const ltRgb = hexToRgb(ltHex || '#ecd9b9');
    const dkRgb = hexToRgb(dkHex || '#8b6f9e');
    const moveSet = new Set((moves || []).map(m => m.to));

    // 1. Thick 3D board slab rim
    const slabH = -0.34, pad = 4.22;
    const rimCorners = [[-pad,0,-pad],[pad,0,-pad],[pad,0,pad],[-pad,0,pad]];
    const rimBot = [[-pad,slabH,-pad],[pad,slabH,-pad],[pad,slabH,pad],[-pad,slabH,pad]];
    const drawPoly = (pts, fill, stroke) => {
      ctx.beginPath();
      pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
      ctx.closePath();
      ctx.fillStyle = fill; ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
    };
    const rimFaces = [];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const p0 = cam.project(...rimCorners[i]), p1 = cam.project(...rimCorners[j]);
      const p2 = cam.project(...rimBot[j]), p3 = cam.project(...rimBot[i]);
      rimFaces.push({ z: (p0[2] + p1[2] + p2[2] + p3[2]) / 4, pts: [p0, p1, p2, p3], shade: i % 2 ? 0.34 : 0.24 });
    }
    rimFaces.sort((a, b) => b.z - a.z);
    rimFaces.forEach(f => drawPoly(f.pts, shadeRgb(dkRgb, f.shade), 'rgba(0,0,0,.35)'));
    drawPoly(rimCorners.map(c => cam.project(...c)), shadeRgb(dkRgb, 0.48), 'rgba(255,255,255,.16)');

    // 2. 64 3D Board Squares
    for (let k = 0; k < 64; k++) {
      const idx = flip ? 63 - k : k;
      const r = Math.floor(k / 8), c = k % 8;
      const x0 = c - 4, z0 = r - 4;
      const pts = [
        cam.project(x0, 0.005, z0),
        cam.project(x0 + 1, 0.005, z0),
        cam.project(x0 + 1, 0.005, z0 + 1),
        cam.project(x0, 0.005, z0 + 1)
      ];
      let fill = (r + c) % 2 ? shadeRgb(dkRgb, 0.96) : shadeRgb(ltRgb, 0.98);
      if (last && (last.from === idx || last.to === idx)) fill = 'rgba(251,191,36,.68)';
      if (sel === idx) fill = 'rgba(96,165,250,.82)';
      if (inCheck && idx === kingIdx) fill = 'rgba(239,68,68,.85)';
      drawPoly(pts, fill, 'rgba(0,0,0,.08)');

      if (moveSet.has(idx)) {
        const ctr = cam.project(x0 + 0.5, 0.02, z0 + 0.5);
        const rad = Math.max(4, (pts[1][0] - pts[0][0]) * 0.16);
        ctx.beginPath();
        ctx.arc(ctr[0], ctr[1], Math.abs(rad), 0, Math.PI * 2);
        ctx.fillStyle = board[idx] ? 'rgba(239,68,68,.8)' : 'rgba(20,24,40,.45)';
        ctx.fill();
      }
    }

    // 3. Collect & depth-sort all 3D sculpted pieces + ground shadows
    const pieces = [];
    for (let k = 0; k < 64; k++) {
      const idx = flip ? 63 - k : k;
      const piece = board[idx];
      if (!piece) continue;
      const r = Math.floor(k / 8), c = k % 8;
      const wx = c - 3.5, wz = r - 3.5;
      const depth = cam.toCam(wx, 0.4, wz)[2];
      pieces.push({ idx, piece, wx, wz, depth, lift: sel === idx ? 0.24 : 0 });
    }
    pieces.sort((a, b) => b.depth - a.depth);

    const lightDir = [-0.45, 0.82, -0.35];
    const normL = Math.hypot(...lightDir);
    const L = lightDir.map(v => v / normL);

    for (const p of pieces) {
      // Soft elliptical ground shadow
      const shPts = [];
      for (let s = 0; s < 12; s++) {
        const a = (s / 12) * Math.PI * 2;
        shPts.push(cam.project(p.wx + Math.cos(a) * 0.36 + 0.08, 0.012, p.wz + Math.sin(a) * 0.36 + 0.08));
      }
      drawPoly(shPts, 'rgba(0,0,0,.34)');

      const isW = p.piece[0] === 'w';
      const type = p.piece[1];
      const animeW = { K:[255,215,120], Q:[255,158,205], R:[165,216,255], B:[196,181,253], N:[167,243,208], P:[255,232,240] };
      const animeB = { K:[244,63,94], Q:[192,132,252], R:[56,189,248], B:[129,140,248], N:[52,211,153], P:[99,102,241] };
      const baseRgb = isAnime ? (isW ? (animeW[type] || [255,232,240]) : (animeB[type] || [99,102,241]))
        : (isW ? [246, 238, 224] : [58, 52, 74]);
      const mesh = MESHES[type] || MESHES.P;
      const dirFlip = (isW ? -1 : 1) * (flip ? -1 : 1);
      const tris = [];

      if (isAnime && (type === 'K' || type === 'Q')) {
        // Subtle anime aura ring on the board under King/Queen
        const aura = [];
        for (let s = 0; s < 16; s++) {
          const a = (s / 16) * Math.PI * 2;
          aura.push(cam.project(p.wx + Math.cos(a) * 0.44, 0.018, p.wz + Math.sin(a) * 0.44));
        }
        drawPoly(aura, isW ? 'rgba(255,205,110,.28)' : 'rgba(244,63,94,.28)', isW ? 'rgba(255,220,140,.75)' : 'rgba(244,114,182,.75)');
      }

      for (const quad of mesh) {
        const wpts = quad.map(([x, y, z]) => [p.wx + x, y + p.lift, p.wz + z * dirFlip]);
        // Face normal for lighting
        const ax = wpts[1][0] - wpts[0][0], ay = wpts[1][1] - wpts[0][1], az = wpts[1][2] - wpts[0][2];
        const bx = wpts[2][0] - wpts[0][0], by = wpts[2][1] - wpts[0][1], bz = wpts[2][2] - wpts[0][2];
        let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
        const nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl; ny /= nl; nz /= nl;
        const p2d = wpts.map(v => cam.project(...v));
        const avgZ = (p2d[0][2] + p2d[1][2] + p2d[2][2] + p2d[3][2]) * 0.25;
        const dot = Math.max(0, Math.abs(nx * L[0] + ny * L[1] + nz * L[2]));
        let shade, spec;
        if (isAnime) {
          // 3-step cel-shading band for crisp anime look
          shade = dot > 0.72 ? 1.06 : dot > 0.36 ? 0.84 : 0.62;
          spec = dot > 0.88 ? 0.26 : 0;
        } else {
          shade = (isW ? 0.56 : 0.42) + dot * (isW ? 0.44 : 0.65);
          spec = Math.pow(dot, 10) * (isW ? 0.16 : 0.22);
        }
        tris.push({ z: avgZ, pts: p2d, fill: shadeRgb(baseRgb, shade, spec) });
      }
      tris.sort((a, b) => b.z - a.z);
      for (const t of tris) drawPoly(t.pts, t.fill, isAnime ? (isW ? 'rgba(42,20,38,.28)' : 'rgba(255,255,255,.16)') : t.fill);
    }
    canvas._ch3dPick = (px, py) => cam.pickBoardSquare(px, py, flip);
  };
})();
