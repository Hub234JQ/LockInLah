/* LockInLah — Fast Real 3D Sculpted Chess Renderer (Backface Culled, Precomputed Normals, Hover & Coordinates) */
(function () {
  /* Staunton pieces, built once. A face is {v: points, n: outward direction, k: darkness (1 = piece colour)}. Pieces look towards -z. */
  const SEG = 16, TAU = Math.PI * 2;
  const unitV = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  // Turned parts: [radius, height] from the bottom up.
  function lathe(out, prof, dark) {
    for (let i = 0; i < prof.length - 1; i++) {
      const [r0, y0] = prof[i], [r1, y1] = prof[i + 1];
      for (let s = 0; s < SEG; s++) {
        const a0 = s / SEG * TAU, a1 = (s + 1) / SEG * TAU, am = (a0 + a1) / 2, at = (r, y, a) => [r * Math.cos(a), y, r * Math.sin(a)];
        out.push({ v: [at(r0, y0, a0), at(r0, y0, a1), at(r1, y1, a1), at(r1, y1, a0)], n: unitV((y1 - y0) * Math.cos(am), r0 - r1, (y1 - y0) * Math.sin(am)), k: dark && dark(s, y0) ? .3 : 1 });
      }
    }
  }
  const ball = (y, r, from = -.8) => Array.from({ length: 8 }, (_, i) => { const a = from + (Math.PI / 2 - from) * i / 7; return [Math.max(.001, r * Math.cos(a)), y + r * Math.sin(a)]; });
  function box(out, cx, cy, cz, wx, wy, wz) {
    const p = (a, b, c) => [cx + a * wx, cy + b * wy, cz + c * wz];
    [[[1, 0, 0], [1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], [[-1, 0, 0], [-1, -1, -1], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1]], [[0, 1, 0], [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]], [[0, 0, 1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[0, 0, -1], [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]]]
      .forEach(([n, ...v]) => out.push({ v: v.map(q => p(...q)), n, k: 1 }));
  }
  const FOOT = [[.34, 0], [.355, .05], [.34, .1], [.28, .13], [.29, .17], [.22, .22]];
  function build(type) {
    const out = [];
    if (type === 'P') lathe(out, [...FOOT, [.14, .32], [.105, .46], [.18, .5], [.18, .53], [.1, .55], ...ball(.68, .16)]);
    if (type === 'R') {
      lathe(out, [...FOOT, [.2, .3], [.175, .58], [.25, .64], [.265, .68], [.265, .78], [.17, .78], [.17, .74], [.001, .74]]);
      for (let i = 0; i < 6; i++) { // battlements
        const a0 = i / 6 * TAU, a1 = a0 + TAU / 6 * .62, am = (a0 + a1) / 2, at = (r, y, a) => [r * Math.cos(a), y, r * Math.sin(a)], O = .265, I = .17, lo = .78, hi = .93;
        const add = (n, ...v) => out.push({ v, n, k: 1 });
        for (const [b0, b1] of [[a0, am], [am, a1]]) { const bm = (b0 + b1) / 2;
          add([Math.cos(bm), 0, Math.sin(bm)], at(O, lo, b0), at(O, lo, b1), at(O, hi, b1), at(O, hi, b0));
          add([-Math.cos(bm), 0, -Math.sin(bm)], at(I, lo, b0), at(I, lo, b1), at(I, hi, b1), at(I, hi, b0));
          add([0, 1, 0], at(O, hi, b0), at(O, hi, b1), at(I, hi, b1), at(I, hi, b0)); }
        add([Math.sin(a0), 0, -Math.cos(a0)], at(O, lo, a0), at(I, lo, a0), at(I, hi, a0), at(O, hi, a0));
        add([-Math.sin(a1), 0, Math.cos(a1)], at(O, lo, a1), at(I, lo, a1), at(I, hi, a1), at(O, hi, a1));
      }
    }
    if (type === 'N') { // a horse's head, cut from the side view: [forward, height]
      lathe(out, [...FOOT, [.23, .26], [.001, .27]]);
      const H = [[-.19, .25], [-.24, .42], [-.23, .6], [-.17, .77], [-.08, .89], [-.03, 1.02], [.04, .91], [.12, .85], [.22, .73], [.33, .6], [.35, .52], [.3, .46], [.22, .48], [.13, .54], [.06, .5], [.09, .4], [.17, .31], [.18, .25]];
      const T = 1.0, cz = .02, cy = .6, ct = Math.cos(T), st = Math.sin(T), rot = (x, y, z) => [x * ct - z * st, y, -(x * st + z * ct)];
      const area = H.reduce((n, p, i) => { const q = H[(i + 1) % H.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1;
      const ins = ([z, y]) => [cz + (z - cz) * .86, y < .3 ? y : cy + (y - cy) * .92], thick = y => y < .45 ? .15 : .115;
      for (const side of [1, -1]) {
        out.push({ v: H.map(p => { const [z, y] = ins(p); return rot(side * thick(y), y, z); }), n: rot(side, 0, 0), k: 1 });
        H.forEach((p, i) => { const q = H[(i + 1) % H.length], a = ins(p), b = ins(q), nz = (q[1] - p[1]) * area, ny = -(q[0] - p[0]) * area, l = Math.hypot(nz, ny) || 1; out.push({ v: [rot(side * thick(p[1]) * .5, p[1], p[0]), rot(side * thick(q[1]) * .5, q[1], q[0]), rot(side * thick(b[1]), b[1], b[0]), rot(side * thick(a[1]), a[1], a[0])], n: unitV(...rot(side * .7, ny / l, nz / l)), k: 1 }); });
        const mark = (list, k) => out.push({ v: list.map(([z, y]) => rot(side * (thick(y) + .004), y, z)), n: rot(side, 0, 0), k, top: 1 });
        mark([[.07, .74], [.1, .765], [.135, .745], [.1, .72]], .2); mark([[.27, .565], [.29, .575], [.3, .555], [.28, .545]], .25);
        for (const y of [.5, .62, .74]) mark([[-.2, y], [-.09, y + .035], [-.09, y + .055], [-.195, y + .03]], .62);
      }
      H.forEach((p, i) => { const q = H[(i + 1) % H.length], nz = (q[1] - p[1]) * area, ny = -(q[0] - p[0]) * area, a = thick(p[1]) * .5, b = thick(q[1]) * .5; out.push({ v: [rot(a, p[1], p[0]), rot(b, q[1], q[0]), rot(-b, q[1], q[0]), rot(-a, p[1], p[0])], n: unitV(...rot(0, ny, nz)), k: 1 }); });
    }
    if (type === 'B') lathe(out, [...FOOT, [.15, .34], [.11, .58], [.19, .63], [.19, .66], [.12, .68], [.12, .71], [.165, .78], [.175, .85], [.155, .93], [.11, 1.01], [.05, 1.08], ...ball(1.12, .05)], (s, y) => (s === 1 || s === 9) && y > .77 && y < 1);
    if (type === 'Q') {
      lathe(out, [...FOOT, [.17, .34], [.12, .7], [.21, .75], [.21, .78], [.14, .81], [.14, .86], [.17, .98], [.235, 1.1], [.17, 1.1], [.12, 1.12], [.06, 1.15], ...ball(1.2, .055)]);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, w = TAU / 16, at = (r, y, b) => [r * Math.cos(b), y, r * Math.sin(b)], tip = at(.245, 1.2, a), o0 = at(.235, 1.1, a - w), o1 = at(.235, 1.1, a + w), m = at(.17, 1.1, a);
        out.push({ v: [o0, o1, tip], n: [Math.cos(a), 0, Math.sin(a)], k: 1 }, { v: [o0, m, tip], n: unitV(-Math.cos(a + 1), .1, -Math.sin(a + 1)), k: 1 }, { v: [o1, m, tip], n: unitV(-Math.cos(a - 1), .1, -Math.sin(a - 1)), k: 1 }); }
    }
    if (type === 'K') { lathe(out, [...FOOT, [.18, .34], [.13, .74], [.22, .79], [.22, .82], [.15, .85], [.15, .9], [.18, 1.02], [.225, 1.13], [.2, 1.17], [.1, 1.21], [.05, 1.24], [.001, 1.25]]); box(out, 0, 1.35, 0, .035, .12, .035); box(out, 0, 1.37, 0, .1, .035, .035); }
    for (const f of out) f.c = f.v.reduce((s, p) => [s[0] + p[0], s[1] + p[1], s[2] + p[2]], [0, 0, 0]).map(x => x / f.v.length);
    return out;
  }
  const MESHES = {};
  for (const k of 'PRNBQK') MESHES[k] = build(k);
  const [LX, LY, LZ] = unitV(-.5, .8, .5);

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
    const [ex, ey, ez] = (() => { const y1 = dist * sp, z0 = dist * cp; return [z0 * syw, y1, z0 * cyw]; })();
    return { project, toCamZ, pickBoardSquare, eye: [ex, ey, ez], view: { cyw, syw, cp, sp, dist, fov, cx, cy } };
  }

  /* The pieces are drawn by the graphics card, so turning the board stays smooth. Same shapes, colours and light as the plain drawing below, which is kept for devices without it. */
  let GL = null, glOff = false;
  function triangles(f) { // cut a face into triangles; the horse's head bends inwards, so corners are cut one by one
    const n = f.v.length; if (n < 5) return Array.from({ length: n - 2 }, (_, i) => [0, i + 1, i + 2]);
    const l = Math.hypot(f.n[0], f.n[2]) || 1, P = f.v.map(q => [(q[0] * f.n[2] - q[2] * f.n[0]) / l, q[1]]), cr = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]);
    const dir = P.reduce((t, a, i) => { const b = P[(i + 1) % n]; return t + a[0] * b[1] - b[0] * a[1]; }, 0) > 0 ? 1 : -1, left = P.map((_, i) => i), out = [];
    for (let guard = 0; left.length > 3 && guard < 200; guard++) { let cut = false;
      for (let i = 0; i < left.length; i++) { const a = left[(i + left.length - 1) % left.length], b = left[i], c = left[(i + 1) % left.length]; if (cr(a, b, c) * dir <= 0 || left.some(q => q !== a && q !== b && q !== c && cr(a, b, q) * dir >= 0 && cr(b, c, q) * dir >= 0 && cr(c, a, q) * dir >= 0)) continue; out.push([a, b, c]); left.splice(i, 1); cut = true; break; }
      if (!cut) break; }
    for (let i = 1; i < left.length - 1; i++) out.push([left[0], left[i], left[i + 1]]);
    return out;
  }
  function startGL() {
    if (GL || glOff) return GL;
    try {
      const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, failIfMajorPerformanceCaveat: true }); if (!gl) throw 0;
      const make = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const pr = gl.createProgram();
      gl.attachShader(pr, make(gl.VERTEX_SHADER, `precision highp float;
        attribute vec3 v,n,c;attribute vec2 k;uniform vec3 at,eye,base;uniform vec4 rot,lens;uniform vec2 size;uniform float turn,shine,dist;varying vec3 col;
        void main(){vec3 t=vec3(turn,1.,turn),N=n*t,C=c*t+at,p=v*t+at,E=eye-C,L=normalize(vec3(-.5,.8,.5));
          if(dot(N,E)<=0.){gl_Position=vec4(0.,0.,9.,1.);col=vec3(0.);return;}
          float g=pow(max(0.,dot(N,normalize(L+normalize(E)))),24.)*shine*k.x,b=(.5+.56*pow(dot(N,L)*.5+.5,1.4))*k.x;col=min(base*b+g,1.);
          float x=p.x*rot.x-p.z*rot.y,z=-(p.x*rot.y+p.z*rot.x),y=p.y*rot.z+z*rot.w,w=-p.y*rot.w+z*rot.z+dist,f=2.*lens.x;
          gl_Position=vec4((2.*lens.y/size.x-1.)*w+x*f/size.x,(1.-2.*lens.z/size.y)*w+y*f/size.y,(w-k.y)*1.1-4.4,w);}`));
      gl.attachShader(pr, make(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec3 col;void main(){gl_FragColor=vec4(col,1.);}'));
      gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link'); gl.useProgram(pr);
      const data = [], part = {}; for (const t in MESHES) { const from = data.length / 11; for (const f of MESHES[t]) for (const tri of triangles(f)) for (const i of tri) data.push(...f.v[i], ...f.n, ...f.c, f.k, f.top ? .05 : 0); part[t] = [from, data.length / 11 - from]; }
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      [['v', 3, 0], ['n', 3, 12], ['c', 3, 24], ['k', 2, 36]].forEach(([a, n, o]) => { const i = gl.getAttribLocation(pr, a); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, o); });
      const U = {}; for (const u of ['at', 'eye', 'base', 'rot', 'lens', 'size', 'turn', 'shine', 'dist']) U[u] = gl.getUniformLocation(pr, u);
      gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
      cv.addEventListener('webglcontextlost', () => { GL = null; });
      GL = { cv, gl, U, part };
    } catch { glOff = true; }
    return GL;
  }
  function piecesByGL(ctx, pieces, cam, flip, W, H, dpr) {
    const g = startGL(); if (!g || g.gl.isContextLost()) return false;
    const { cv, gl, U, part } = g, v = cam.view, w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3fv(U.eye, cam.eye); gl.uniform4f(U.rot, v.cyw, v.syw, v.cp, v.sp); gl.uniform4f(U.lens, v.fov, v.cx, v.cy, 0); gl.uniform2f(U.size, W, H); gl.uniform1f(U.dist, v.dist);
    for (const p of pieces) { const white = p.piece[0] === 'w', [from, n] = part[p.piece[1]] || part.P;
      gl.uniform3f(U.at, p.wx, p.lift, p.wz); gl.uniform1f(U.turn, white === !flip ? 1 : -1); gl.uniform1f(U.shine, white ? .1 : .26); gl.uniform3fv(U.base, white ? [246 / 255, 238 / 255, 224 / 255] : [86 / 255, 78 / 255, 108 / 255]); gl.drawArrays(gl.TRIANGLES, from, n); }
    ctx.drawImage(cv, 0, 0, W, H); return true;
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

    if (!isAnime && !window.CHESS_NO_GL) {
      for (const p of pieces) { ringPts(p.wx + 0.07, p.wz + 0.07, 0.35, 0.012, 10); ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.fill(); if (sel === p.idx) { ringPts(p.wx, p.wz, 0.42, 0.016, 12); ctx.strokeStyle = 'rgba(96,165,250,.92)'; ctx.lineWidth = 2.2; ctx.stroke(); } }
      if (piecesByGL(ctx, pieces, cam, flip, W, H, dpr)) { canvas._ch3dPick = (px, py) => cam.pickBoardSquare(px, py, flip); return; }
    }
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

      const baseRgb = isW ? [246, 238, 224] : [86, 78, 108];

      if (sel === p.idx) {
        ringPts(p.wx, p.wz, 0.42, 0.016, 12);
        ctx.strokeStyle = 'rgba(96,165,250,.92)';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      // White looks up the board and Black looks down it; the board can be turned round for Black.
      const turn = isW === !flip ? 1 : -1, draw = [];
      for (const f of MESHES[type] || MESHES.P) {
        const nx = f.n[0] * turn, ny = f.n[1], nz = f.n[2] * turn;
        const wx = p.wx + f.c[0] * turn, wy = f.c[1] + p.lift, wz = p.wz + f.c[2] * turn;
        const ex = cam.eye[0] - wx, ey = cam.eye[1] - wy, ez = cam.eye[2] - wz;
        if (nx * ex + ny * ey + nz * ez <= 0) continue; // facing away
        const lit = nx * LX + ny * LY + nz * LZ, el = Math.hypot(ex, ey, ez), hx = LX + ex / el, hy = LY + ey / el, hz = LZ + ez / el;
        const gloss = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / (Math.hypot(hx, hy, hz) || 1)), 24);
        draw.push({ z: cam.toCamZ(wx, wy, wz) - (f.top ? .05 : 0), f, fill: shadeRgb(baseRgb, (.5 + .56 * (lit * .5 + .5) ** 1.4) * f.k, gloss * (isW ? .1 : .26) * f.k) });
      }
      draw.sort((a, b) => b.z - a.z);
      ctx.lineWidth = .7; ctx.lineJoin = 'round';
      for (const t of draw) {
        ctx.beginPath();
        t.f.v.forEach((q, i) => { const s = cam.project(p.wx + q[0] * turn, q[1] + p.lift, p.wz + q[2] * turn); if (i) ctx.lineTo(s[0], s[1]); else ctx.moveTo(s[0], s[1]); });
        ctx.closePath(); ctx.fillStyle = ctx.strokeStyle = t.fill; ctx.fill(); ctx.stroke();
      }
    }
    canvas._ch3dPick = (px, py) => cam.pickBoardSquare(px, py, flip);
  };
})();
