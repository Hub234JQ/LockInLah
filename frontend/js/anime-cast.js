/* LockInLah - the anime characters of the Anime Cam page. Eight characters drawn here in code, one female and one male for each world.
   They are our own designs in the mood of each anime: no pictures, names or emblems from the shows are used.
   draw(ctx, who, rig, t): one unit is one head. The rig says where the neck is, how the arms, legs and head point, and what the face does. */
(function () {
  const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
  const LW = .018;
  /* each world is drawn the way its anime is drawn: how heavy the lines are, how big the head is, how the eyes, nose and cheeks look.
     eye: [half width, height] for her and for him. sharp: how pointed the eyes are. blush: how red the cheeks are */
  const STYLE = {
    comet: { lw: .8, head: .87, face: [.95, 1.0], eye: [[.093, .083], [.088, .06]], iris: 1.0, sharp: .25, lash: .75, blush: .2, nose: 0, brow: .75, skin: ['#ffe6d6', '#eeb29c', '#8a4c44'], cast: 'rgba(92,48,120,.11)', edge: 0, rim: '#ffd9a6' },
    demon: { lw: 1.4, head: .97, face: [1, .99], eye: [[.108, .098], [.106, .08]], iris: 1.12, sharp: .55, lash: 1.25, blush: .22, nose: 1, brow: 1.25, ring: 1, skin: ['#ffe3cf', '#e9a98c', '#5b2a2c'], cast: 'rgba(40,30,110,.1)', edge: .02, rim: '#e9e2ff' },
    titan: { lw: 1.25, head: .87, face: [.94, 1.05], eye: [[.093, .066], [.092, .05]], iris: 1.06, sharp: .7, lash: .85, blush: 0, nose: 2, brow: 1.35, hatch: 1, skin: ['#f8dcc2', '#d9a27f', '#4a2a20'], cast: '', edge: .034, rim: '' },
    curse: { lw: 1, head: .87, face: [.93, 1.04], eye: [[.098, .07], [.096, .047]], iris: 1.06, small: .8, sharp: 1, lash: 1, blush: 0, nose: 2, brow: 1, skin: ['#f6dac2', '#dba98d', '#3a2028'], cast: 'rgba(16,30,96,.1)', edge: .012, rim: '#8fb4ff' }
  };
  let ST = STYLE.comet, SKIN = ST.skin[0], SKIN2 = ST.skin[1], LINE = ST.skin[2];

  const WORLDS = {
    comet: { name: 'Your Name', trail: '#ff5a5a' }, demon: { name: 'Demon Slayer', trail: '#58c4f0' }, titan: { name: 'Attack on Titan', trail: '#e8f4ee' }, curse: { name: 'Jujutsu Kaisen', trail: '#4f7dff' }
  };
  /* hair: base, shade, light. eye: dark, light */
  const WHO = {
    'comet-f': { hair: ['#3b2a35', '#271a25', '#7a5562'], eye: ['#4a2418', '#d98a4e'], f: 1 },
    'comet-m': { hair: ['#2c3046', '#1c1f31', '#5a6690'], eye: ['#1d2c57', '#6fa6e8'] },
    'demon-f': { hair: ['#2d2746', '#1d1932', '#7a68b8'], eye: ['#4a1f6b', '#c58bf0'], f: 1 },
    'demon-m': { hair: ['#4a1e28', '#31121b', '#a34a4c'], eye: ['#5c1220', '#ef7d62'] },
    'titan-f': { hair: ['#b9824c', '#8f5c33', '#ecc489'], eye: ['#3d7a5c', '#b6e8bd'], f: 1 },
    'titan-m': { hair: ['#5a4334', '#3e2c22', '#96765c'], eye: ['#35707c', '#a8e4e4'] },
    'curse-f': { hair: ['#20304f', '#141f38', '#5878b4'], eye: ['#0f4d3a', '#6fe0ac'], f: 1 },
    'curse-m': { hair: ['#8f8aa8', '#67627f', '#cfcbe2'], eye: ['#3d2a6e', '#a98cf5'] }
  };

  /* ---------- small drawing tools ---------- */
  /* a soft closed (or open) shape through points. A third value of 1 makes that point sharp */
  function blob(p, open) {
    const o = new Path2D(), n = p.length, at = i => p[(i + n) % n], tan = i => { if (at(i)[2] || open && (i <= 0 || i >= n - 1)) return null; const a = at(i - 1), b = at(i + 1); return [(b[0] - a[0]) / 6, (b[1] - a[1]) / 6]; };
    o.moveTo(p[0][0], p[0][1]);
    for (let i = 0; i < (open ? n - 1 : n); i++) {
      const a = at(i), b = at(i + 1), t = tan(i), u = tan(open ? i + 1 : (i + 1) % n), dx = (b[0] - a[0]) / 3, dy = (b[1] - a[1]) / 3;
      o.bezierCurveTo(a[0] + (t ? t[0] : dx), a[1] + (t ? t[1] : dy), b[0] - (u ? u[0] : dx), b[1] - (u ? u[1] : dy), b[0], b[1]);
    }
    if (!open) o.closePath(); return o;
  }
  /* right half from top to bottom, mirrored to the left */
  const sym = h => blob([...h, ...h.filter(q => q[0] > .001).reverse().map(q => [-q[0], ...q.slice(1)])]);
  function paint(c, path, fill, ink = LINE, w = LW) { c.fillStyle = fill; c.fill(path); if (ink) { c.strokeStyle = ink; c.lineWidth = w * ST.lw; c.stroke(path); } }
  /* flat colour with a second, darker flat colour inside it */
  function cel(c, path, fill, dark, shade, ink, w) { c.fillStyle = fill; c.fill(path); if (shade) { c.save(); c.clip(path); c.fillStyle = dark; for (const s of [].concat(shade)) c.fill(s); c.restore(); } if (ink) { c.strokeStyle = ink; c.lineWidth = (w || LW) * ST.lw; c.stroke(path); } }
  const stroke = (c, path, ink, w = LW) => { c.strokeStyle = ink; c.lineWidth = w; c.stroke(path); };
  function pill(a, b, ra, rb) { const o = new Path2D(), t = Math.atan2(b.y - a.y, b.x - a.x); o.arc(a.x, a.y, ra, t + PI / 2, t - PI / 2); o.arc(b.x, b.y, rb, t - PI / 2, t + PI / 2); o.closePath(); return o; }
  const go = (p, a, l) => ({ x: p.x + Math.cos(a) * l, y: p.y + Math.sin(a) * l }), between = (a, b, k) => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) });
  /* a bent limb: both halves share one outline */
  function limb(c, a, b, d, r, fill, dark, ink, side) {
    const p = pill(a, b, r[0], r[1]), q = pill(b, d, r[1], r[2]); c.lineJoin = c.lineCap = 'round';
    for (const x of [p, q]) stroke(c, x, ink, LW * 2 * ST.lw); c.fillStyle = fill; c.fill(p); c.fill(q);
    c.save(); c.clip((() => { const o = new Path2D(p); o.addPath(q); return o; })()); c.fillStyle = dark; const s = side * .55, off = (u, v, k) => ({ x: u.x + s * k, y: u.y + Math.abs(s) * k * .25 }); c.fill(pill(off(a, 0, r[0]), off(b, 0, r[1]), r[0] * .82, r[1] * .82)); c.fill(pill(off(b, 0, r[1]), off(d, 0, r[2]), r[1] * .82, r[2] * .82)); c.restore();
  }
  /* a strip with changing width, for tails, braids and legs */
  function tube(pts, r) {
    const L = [], R = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / d * r[i], ny = (b.x - a.x) / d * r[i]; L.push([p.x + nx, p.y + ny, r[i] < .012 ? 1 : 0]); R.unshift([p.x - nx, p.y - ny]); }); return blob([...L, ...R]);
  }

  /* ---------- hair that hangs: little chains that swing ---------- */
  const chains = new Map();
  /* it leaves the head at angle d0 and soon hangs straight down */
  const hang = (d0, i) => mix(d0, Math.PI / 2, clamp(i / 3.2)) + .06 * Math.sin(i * .9);
  function chain(id, root, n, len, d0, t, stiff = .12, wind = 1) {
    let k = chains.get(id); if (!k || t - k.t > .5 || t < k.t || Math.hypot(k.p[0].x - root.x, k.p[0].y - root.y) > 1.5) { k = { t, p: [{ ...root, u: 0, v: 0 }] }; for (let i = 1; i < n; i++) k.p.push({ ...go(k.p[i - 1], hang(d0, i - 1), len), u: 0, v: 0 }); chains.set(id, k); }
    const steps = clamp(Math.round((t - k.t) * 60), 0, 4); k.t = t;
    for (let s = 0; s < steps; s++) {
      k.p[0].x = root.x; k.p[0].y = root.y;
      for (let i = 1; i < n; i++) { const p = k.p[i], q = k.p[i - 1], rest = go(q, hang(d0, i - 1), len); p.u = (p.u + (rest.x - p.x) * stiff + Math.sin(t * 1.7 + i * .6) * .0007 * wind) * .86; p.v = (p.v + (rest.y - p.y) * stiff + .0012) * .86; p.x += p.u; p.y += p.v; const d = Math.hypot(p.x - q.x, p.y - q.y) || 1; p.x = q.x + (p.x - q.x) / d * len; p.y = q.y + (p.y - q.y) / d * len; }
    }
    k.p[0].x = root.x; k.p[0].y = root.y; return k.p;
  }

  /* ---------- the head. Middle of the head is 0,0, the chin is at .5 ---------- */
  const lock = (x, y, w, tx, ty, bend = 0) => { const o = new Path2D(); o.moveTo(x - w / 2, y); o.quadraticCurveTo(mix(x, tx, .5) - w * .55 + bend, mix(y, ty, .55), tx, ty); o.quadraticCurveTo(mix(x, tx, .5) + w * .55 + bend, mix(y, ty, .45), x + w / 2, y); return o; };
  const FACE = f => (f ? [[0, -.47], [.28, -.38], [.385, -.12], [.374, .1], [.315, .275], [.185, .415], [.055, .492], [0, .502]] : [[0, -.47], [.28, -.38], [.385, -.12], [.378, .12], [.333, .3], [.21, .435], [.075, .508], [0, .516]]).map(q => [q[0] * ST.face[0], q[1] > 0 ? q[1] * ST.face[1] : q[1]]);
  const CAP = [[0, -.585], [.2, -.555], [.375, -.42], [.455, -.2], [.455, .02, 1], [.4, -.1], [.3, -.235], [.13, -.29], [0, -.3]];
  /* fringe: [root x, width, tip x, tip y, bend]. Later ones lie on top */
  const HAIR = {
    'comet-f': { back: [[0, -.565], [.2, -.54], [.365, -.41], [.445, -.2], [.515, -.05], [.52, .3], [.5, .56], [.42, .7, 1], [.33, .6], [.22, .7, 1], [.1, .6], [0, .64]], fringe: [[-.36, .22, -.405, .36, -.05], [.36, .22, .41, .36, .05], [-.24, .24, -.33, .03, -.05], [.27, .24, .335, .02, .05], [-.08, .24, -.17, -.005, -.02], [.14, .24, .13, .0, .03], [.02, .17, -.02, .01, 0]] },
    'comet-m': { back: [[0, -.565], [.2, -.54], [.365, -.41], [.445, -.2], [.5, -.12], [.47, .12], [.4, .26, 1], [.34, .18], [.26, .3, 1], [0, .2]], fringe: [[-.38, .18, -.43, .14, -.04], [.38, .18, .43, .15, .04], [-.27, .24, -.36, .0, -.03], [.29, .22, .36, -.02, .05], [-.13, .24, -.25, .035, .02], [.18, .24, .24, .02, .06], [.05, .24, -.06, .06, .06]], spikes: [[-.2, -.5, .2, -.36, -.68], [.02, -.54, .2, -.03, -.74], [.22, -.5, .2, .37, -.66], [.38, -.34, .2, .58, -.42], [-.38, -.34, .2, -.56, -.45]] },
    'demon-f': { back: [[0, -.565], [.2, -.54], [.365, -.41], [.445, -.2], [.54, -.02], [.6, .45], [.66, 1.0], [.6, 1.42, 1], [.47, 1.28], [.34, 1.5, 1], [.2, 1.32], [0, 1.52, 1]], tips: '#a27be0', fringe: [[-.36, .24, -.43, .52, -.05], [.36, .24, .43, .52, .05], [-.25, .25, -.32, .0, -.03], [.25, .25, .32, .0, .03], [-.09, .24, -.13, -.02, 0], [.09, .24, .13, -.02, 0], [0, .16, 0, -.005, 0]] },
    'demon-m': { back: [[0, -.565], [.2, -.54], [.365, -.41], [.445, -.2], [.58, -.12, 1], [.5, -.06], [.6, .18, 1], [.47, .16], [.48, .4, 1], [.34, .28], [.2, .44, 1], [0, .3]], tips: '#d9553f', fringe: [[-.38, .2, -.47, .2, -.04], [.38, .2, .47, .2, .04], [-.28, .24, -.4, -.03, -.05], [.27, .24, .37, -.06, .06], [-.13, .22, -.29, -.03, -.03], [.13, .22, .2, -.07, .06], [.02, .15, -.1, .03, .02]], spikes: [[-.22, -.48, .22, -.46, -.66], [.0, -.54, .22, -.1, -.77], [.2, -.5, .22, .3, -.74], [.37, -.38, .2, .6, -.55]] },
    'titan-f': { back: [[0, -.565], [.2, -.54], [.365, -.41], [.445, -.2], [.49, -.1], [.45, .16], [.36, .26, 1], [0, .2]], fringe: [[-.37, .2, -.42, .43, -.06], [.37, .2, .42, .43, .06], [-.27, .28, -.385, .1, -.09], [.12, .42, .385, .08, .16], [-.1, .28, -.27, -.03, -.1], [.0, .22, .12, -.08, .1]], tail: { x: .33, y: .12, n: 8, len: .145, r: .15, d0: .5, side: 1 } },
    'titan-m': { back: [[0, -.565], [.2, -.54], [.365, -.41], [.445, -.2], [.455, -.12], [.42, .12], [.36, .2, 1], [0, .15]], fringe: [[-.36, .16, -.4, .1, -.02], [.37, .16, .4, .1, .02], [.3, .22, .41, -.06, .06], [-.28, .2, -.35, -.1, -.02], [-.13, .32, .16, -.0, .06], [.05, .32, .3, -.03, .09], [-.2, .2, -.13, -.09, .05]], spikes: [[-.12, -.5, .3, .1, -.68], [.16, -.5, .26, .36, -.62]] },
    'curse-f': { back: [[0, -.565], [.2, -.54], [.365, -.41], [.445, -.2], [.5, -.05], [.46, .2], [.36, .3, 1], [0, .22]], fringe: [[-.37, .2, -.42, .5, -.04], [.37, .2, .42, .5, .04], [-.27, .2, -.3, .0, 0], [-.14, .2, -.16, .005, 0], [0, .2, 0, .01, 0], [.14, .2, .16, .005, 0], [.27, .2, .3, .0, 0]], tail: { x: -.2, y: -.5, n: 13, len: .17, r: .17, d0: PI * 1.08, side: 0 } },
    'curse-m': { back: [[0, -.565], [.2, -.54], [.365, -.41], [.445, -.2], [.52, -.14, 1], [.45, -.06], [.47, .14, 1], [.37, .1], [.33, .22, 1], [0, .16]], fringe: [[-.38, .18, -.44, .1, -.02], [.38, .18, .44, .1, .02], [-.27, .22, -.42, -.1, -.08], [.28, .24, .4, -.06, .06], [.13, .26, .27, .01, .08], [-.12, .24, -.24, -.1, -.08], [.03, .24, .1, .04, .09]], spikes: [[-.4, -.24, .18, -.66, -.3], [-.36, -.36, .18, -.62, -.55], [-.25, -.46, .18, -.44, -.75], [-.1, -.52, .2, -.2, -.85], [.07, -.53, .2, .08, -.88], [.22, -.48, .19, .34, -.8], [.34, -.4, .18, .57, -.62], [.4, -.26, .17, .67, -.36]] }
  };

  function eye(c, W, open, gx, gy, smile) {
    const f = W.f, [w, tall] = ST.eye[f ? 0 : 1], ink = '#1d1018', z = ST.sharp, k = ST.lash * (f ? 1 : .72), flick = (f ? .034 : .014) * (.6 + z * .5), out = -.02 - z * .02; // the outer corner sits a little higher on sharp eyes
    if (open < .18) { const up = smile > .38 ? -1 : 1; stroke(c, blob([[-w, up > 0 ? .02 : .045], [0, .03 + up * .035], [w * 1.12, up > 0 ? .008 : .035]], 1), ink, .02 * (.6 + k * .4)); if (f) stroke(c, blob([[w * .8, .02], [w * 1.35, .012 - (up < 0 ? -.03 : .0)]], 1), ink, .011); return; }
    const h = tall * (.35 + .65 * open), T = h * (1.02 - z * .1), white = blob([[-w, .026, 1], [-w * .5, -T * (.86 - z * .12)], [w * .15, -T], [w * .72, -T * .72], [w, out, 1], [w * .6, h * .66], [-w * .25, h * .72], [-w * .8, h * .42]]);
    c.save(); c.clip(white); c.fillStyle = '#fff'; c.fillRect(-.2, -.2, .4, .4);
    const ry = Math.max(tall * (f ? .92 : 1.08), .05) * ST.iris * (f ? 1 : ST.small || 1), rx = ry * (f ? .76 : .82), x = gx * w * .32, y = gy * .016 - T * .1, oval = (a, b, u, v) => { c.beginPath(); c.ellipse(a, b, u, v, 0, 0, 7); c.fill(); };
    const g = c.createLinearGradient(0, y - ry, 0, y + ry); g.addColorStop(.1, W.eye[0]); g.addColorStop(.95, W.eye[1]); c.fillStyle = '#160a12'; oval(x, y, rx + .007, ry + .007); c.fillStyle = g; oval(x, y, rx, ry);
    if (ST.ring) { c.strokeStyle = W.eye[1]; c.lineWidth = .006; c.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; c.moveTo(x + Math.cos(a) * rx * .62, y + Math.sin(a) * ry * .62); c.lineTo(x + Math.cos(a) * rx * .93, y + Math.sin(a) * ry * .93); } c.stroke(); }
    c.fillStyle = '#10060c'; oval(x, y, rx * .42, ry * .42); c.globalAlpha = .5; c.fillStyle = W.eye[1]; c.beginPath(); c.ellipse(x, y + ry * .52, rx * .6, ry * .26, 0, 0, PI); c.fill(); c.globalAlpha = 1;
    c.fillStyle = 'rgba(50,34,80,.3)'; c.fill(blob([[-.2, -.2, 1], [.2, -.2, 1], [w, -h * .1, 1], [w * .1, -T * .58], [-w, .0, 1]])); // shadow of the lid
    c.fillStyle = '#fff'; oval(x - rx * .36, y - ry * .3, rx * .3, ry * .22); if (f || ST.ring) oval(x + rx * .4, y + ry * .4, rx * .15, ry * .12); c.restore();
    c.fillStyle = ink; // the upper line: thick over the iris, thin at the nose, flicking out
    c.fill(blob([[-w * 1.04, .036, 1], [-w * .56, -T * (.87 - z * .12) - .005], [w * .15, -T * 1.03 - .012 * k], [w * .76, -T * .78 - .013 * k], [w * 1.1 + flick * .4, out - .012 - flick * .35], [w * 1.16 + flick, out - flick * .8, 1], [w * 1.0, out + .012, 1], [w * .7, -T * .66], [w * .1, -T * .9 + .01 * k], [-w * .52, -T * (.74 - z * .1) + .006]]));
    if (f && k > .7) c.fill(blob([[w * .74, -T * .76, 1], [w * 1.2, -T * .8 - .022, 1], [w * .98, -T * .46, 1]]));
    stroke(c, blob([[-w * .5, -T * 1.02 - .026], [w * .22, -T * 1.18 - .024], [w * .98, -T * .72 - .026]], 1), 'rgba(110,56,56,.6)', .0065); stroke(c, blob([[w * .98, out + .012], [w * .6, h * .7], [f ? w * .02 : w * .2, h * .77]], 1), 'rgba(50,24,34,.85)', .0085 * (.7 + z * .4));
  }
  function mouth(c, F, f) {
    const up = clamp(F.smile * 1.3), g = F.gap; if (g < .03) { const w = .055 + up * .035, d = .004 + up * .03; stroke(c, blob([[-w, -d * .6], [0, d * .8], [w, -d * .6]], 1), ST.blush ? '#9a3f3c' : LINE, .0115); if (!f) return; c.fillStyle = 'rgba(226,120,112,.45)'; c.beginPath(); c.ellipse(0, d * .8 + .02, .026, .008, 0, 0, 7); c.fill(); return; }
    const w = clamp(F.mw * .3, .045, .095) + up * .022, h = clamp(g * .95, .035, .15), p = blob([[-w, -h * .3 - up * h * .15, 1], [0, -h * .38 + up * h * .14], [w, -h * .3 - up * h * .15, 1], [w * .66, h * .45], [0, h * .68], [-w * .66, h * .45]]);
    c.save(); c.fillStyle = '#8c2430'; c.fill(p); c.clip(p); c.fillStyle = '#ee8486'; c.beginPath(); c.ellipse(0, h * .75, w * .7, h * .42, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(-w * .8, -h * .7, w * 1.6, h * .42 + .012); c.restore(); stroke(c, p, '#6d2028', .009);
  }
  const inkOf = W => W.hair[1];
  function backHair(c, who, W, h) { const H = HAIR[who], p = sym(H.back); c.save(); c.translate(-h.turn * .05, 0); cel(c, p, W.hair[1], W.hair[1], null, '#120c16', LW); if (H.tips) { c.save(); c.clip(p); const low = Math.max(...H.back.map(q => q[1])); c.fillStyle = H.tips; c.globalAlpha = .85; c.fill(blob([[-.9, low - .42, 1], [-.45, low - .3], [-.2, low - .46], [.1, low - .28], [.35, low - .44], [.9, low - .3, 1], [.9, low + .2, 1], [-.9, low + .2, 1]])); c.restore(); } c.restore(); }
  function head(c, who, W, h, F) {
    const H = HAIR[who], T = clamp(h.turn, -.75, .75), s = T * .13, nod = clamp(h.nod || 0, -1, 1) * .035, f = W.f;
    const skew = q => { const deep = clamp((q[1] + .5) / 1); return [q[0] * (1 - .05 * Math.abs(T)) + T * .05 * deep, q[1], q[2]]; };
    /* ears */
    for (const e of [-1, 1]) { const x = e * .385 - T * .05; if (e * T > .35) continue; paint(c, blob([[x, -.02], [x + e * .07, .0], [x + e * .06, .13], [x, .19]]), SKIN, LINE, .012); }
    const half = FACE(f), pts = [...half, ...half.slice(1, -1).reverse().map(q => [-q[0], q[1]])].map(skew), face = blob(pts);
    /* shadow of the fringe on the forehead */
    cel(c, face, SKIN, SKIN2, blob([[-.5, -.6, 1], [.5, -.6, 1], [.44, .06, 1], [.3, .0], [.12, -.06], [0, .015], [-.16, -.05], [-.3, .02], [-.44, .08, 1]]), LINE, .016);
    c.save(); c.clip(face); c.translate(0, nod);
    const near = e => 1 - clamp(T * e, 0, .75) * .3, ex = e => e * .183 * near(e) + s;
    if (ST.blush) for (const e of [-1, 1]) { c.fillStyle = `rgba(244,120,112,${ST.blush * (f ? 1 : .55) + F.smile * .14})`; c.beginPath(); c.ellipse(e * .235 * near(e) + s * .9, .225, .07, .034, 0, 0, 7); c.fill(); if (F.smile > .45) for (const k of [-1, 0, 1]) stroke(c, blob([[e * .235 * near(e) + s * .9 + k * .024 + .008, .21], [e * .235 * near(e) + s * .9 + k * .024 - .008, .24]], 1), 'rgba(220,88,84,.5)', .006); }
    for (const e of [-1, 1]) { c.save(); c.translate(ex(e), .105 + (f ? 0 : .008)); c.scale(e * near(e), 1); eye(c, W, e < 0 ? F.ol : F.or, F.gx * e, F.gy, F.smile); c.restore(); }
    const nx = s * 1.5, side = T < -.05 ? -1 : 1; if (ST.nose < 2) { c.fillStyle = 'rgba(180,84,70,.75)'; c.fill(blob([[nx + side * .004, .235, 1], [nx + side * .018, .26, 1], [nx - side * .002, .266, 1]])); }
    if (ST.nose) { stroke(c, blob([[nx + side * .012, .2], [nx + side * .024, .25], [nx + side * .004, .268]], 1), LINE, .008); if (ST.nose > 1) { c.fillStyle = SKIN2; c.globalAlpha = .75; c.fill(blob([[nx - side * .004, .13, 1], [nx + side * .03, .255], [nx - side * .004, .262, 1], [nx - side * .012, .2]])); c.globalAlpha = 1; } }
    /* the shaded side of the face, with pencil lines in the heavier styles */
    c.fillStyle = SKIN2; c.globalAlpha = ST.nose > 1 ? .75 : .5; c.fill(blob([[.36, -.1], [.3 + s * .3, .2], [.17 + s * .2, .4], [.02, .53, 1], [.5, .55, 1], [.5, -.1, 1]])); c.globalAlpha = 1; if (ST.hatch) for (let i = 0; i < 4; i++) stroke(c, blob([[.24 + s * .5 - i * .022, .17 + i * .012], [.205 + s * .5 - i * .022, .225 + i * .012]], 1), LINE, .0055);
    c.save(); c.translate(s * 1.05, .355); mouth(c, F, f); c.restore(); c.restore();

    /* front hair: far locks first, then the cap that hides their roots */
    const [base, dark, light] = W.hair, ink = '#170f1a'; c.save(); c.translate(T * .055, nod * .7);
    if (H.spikes) for (const [x, y, w, tx, ty] of H.spikes) { const a = Math.atan2(ty - y, tx - x) + PI / 2, u = Math.cos(a) * w / 2, v = Math.sin(a) * w / 2, p = blob([[x - u, y - v, 1], [mix(x - u, tx, .55), mix(y - v, ty, .6)], [tx, ty, 1], [mix(x + u, tx, .5), mix(y + v, ty, .45)], [x + u, y + v, 1]]); paint(c, p, base, ink, .015); }
    for (const [x, w, tx, ty, b] of H.fringe) { const p = lock(x, -.36, w, tx, ty + (F.air || 0), b); cel(c, p, base, dark, lock(x + w * .32, -.36, w * .7, tx + .005, ty, b + w * .3), ink, .013); c.save(); c.clip(p); for (const o of [-.22, .12]) stroke(c, blob([[x + w * o, -.34], [mix(x + w * o, tx, .5) + b * .8, mix(-.34, ty, .5)], [mix(x + w * o, tx, .88), mix(-.34, ty, .88)]], 1), dark, .006); c.restore(); }
    const cap = sym(CAP); c.fillStyle = base; c.fill(cap); 
    stroke(c, blob([[-.455, .0], [-.455, -.2], [-.375, -.42], [-.2, -.555], [0, -.585], [.2, -.555], [.375, -.42], [.455, -.2], [.455, .0]], 1), ink, .017);
    if (H.spikes) for (const [x, y, w, tx, ty] of H.spikes) { c.fillStyle = base; c.beginPath(); c.arc(x, y + .06, w * .52, 0, 7); c.fill(); stroke(c, blob([[x, y + .1], [mix(x, tx, .3), mix(y, ty, .35)]], 1), dark, .012); }
    /* a zigzag of light round the crown, and a few hair lines */
    c.fillStyle = light; c.globalAlpha = .75; const sh = []; for (let i = 0; i <= 10; i++) { const a = mix(-1.12, 1.12, i / 10), r = i % 2 ? .335 : .4; sh.push([Math.sin(a) * .4 + T * .04, -.02 - Math.cos(a) * r, 1]); } for (let i = 10; i >= 0; i--) { const a = mix(-1.12, 1.12, i / 10), r = i % 2 ? .4 : .435; sh.push([Math.sin(a) * .4 + T * .04, -.02 - Math.cos(a) * r]); } c.fill(blob(sh)); c.globalAlpha = 1;
    for (const [x, w, tx, ty] of H.fringe) if (Math.abs(x) < .3) stroke(c, blob([[x * .75, -.46], [x, -.32], [mix(x, tx, .4), mix(-.3, ty, .4)]], 1), dark, .008);
    /* what they wear in the hair */
    if (who === 'comet-f') { c.strokeStyle = '#d8393f'; c.lineWidth = .035; stroke(c, blob([[-.44, -.16], [-.3, -.36], [0, -.45], [.3, -.36], [.44, -.16]], 1), '#8f1f2a', .042); stroke(c, blob([[-.44, -.16], [-.3, -.36], [0, -.45], [.3, -.36], [.44, -.16]], 1), '#e2474a', .028); paint(c, blob([[.4, -.2, 1], [.56, -.32], [.55, -.14], [.42, -.17, 1]]), '#e2474a', '#8f1f2a', .012); paint(c, blob([[.41, -.17, 1], [.5, -.02], [.4, .04], [.38, -.14, 1]]), '#e2474a', '#8f1f2a', .012); }
    if (who === 'demon-f') { for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2, q = go({ x: -.36, y: -.22 }, a, .055); c.fillStyle = '#ffd6e4'; c.beginPath(); c.arc(q.x, q.y, .045, 0, 7); c.fill(); stroke(c, (() => { const o = new Path2D(); o.arc(q.x, q.y, .045, 0, 7); return o; })(), '#c25a80', .008); } c.fillStyle = '#f6c343'; c.beginPath(); c.arc(-.36, -.22, .03, 0, 7); c.fill(); }
    /* brows lie over the fringe, as in anime */
    c.translate(-T * .055, 0); const eh = ST.eye[f ? 0 : 1][1], bw = ST.brow; for (const e of [-1, 1]) { c.save(); c.translate(ex(e), .062 - eh - .045 - clamp(F.brow, -.4, 1) * .035); c.scale(e * near(e), 1); c.rotate((f ? -.04 : -.12 * ST.sharp) + clamp(-F.brow, 0, .6) * -.3 + clamp(F.brow, 0, 1) * .12); c.globalAlpha = .9; c.fillStyle = W.hair[1]; c.fill(blob([[-.08, .014, 1], [-.074, .014 - .02 * bw], [.02, -.012 - .014 * bw], [.115, .004, 1], [.02, -.006]])); c.restore(); }
    c.restore();
  }

  /* ---------- hands: 21 points, real ones from the camera or a relaxed hand ---------- */
  const REST = [[0, 0], [.1, .09], [.2, .15], [.29, .175], [.37, .18], [.33, .07], [.45, .085], [.53, .085], [.6, .075], [.345, .01], [.48, .015], [.57, .012], [.645, .0], [.335, -.045], [.46, -.05], [.54, -.055], [.605, -.065], [.305, -.095], [.4, -.11], [.46, -.12], [.515, -.13]];
  const FING = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
  function hand(c, at, ang, side, real, size) {
    let q; if (real) q = real.map(p => ({ x: at.x + p.x * size, y: at.y + p.y * size })); else { const u = Math.cos(ang), v = Math.sin(ang); q = REST.map(([x, y]) => ({ x: at.x + (x * u + y * side * v) * size, y: at.y + (x * v - y * side * u) * size })); }
    const r = .036 * size / .8 + .008, palm = new Path2D(); palm.addPath(blob([0, 1, 5, 9, 13, 17].map(i => [q[i].x, q[i].y]))); c.lineCap = c.lineJoin = 'round';
    const line = ids => { const o = new Path2D(); ids.forEach((i, n) => n ? o.lineTo(q[i].x, q[i].y) : o.moveTo(q[i].x, q[i].y)); return o; }, knuckle = { 0: 0, 1: 5, 2: 9, 3: 13, 4: 17 };
    stroke(c, palm, LINE, r * 1.5 + .03); FING.forEach((g, i) => stroke(c, line(i ? g : [0, ...g]), LINE, r * 2 + .028)); c.fillStyle = SKIN; c.fill(palm); stroke(c, palm, SKIN, r * 1.5);
    FING.forEach((g, i) => { if (i) stroke(c, line(g.slice(1)), LINE, r * 2 + .02); stroke(c, line(i ? g : [0, ...g]), SKIN, r * 2); if (i) stroke(c, (() => { const o = new Path2D(), a = q[knuckle[i]], b = q[g[1]], m = between(a, b, .1); o.moveTo(m.x, m.y); o.lineTo(b.x, b.y); return o; })(), SKIN, r * 2); });
  }

  /* ---------- clothes ---------- */
  const PAT = {}; // the pattern on the coats: overlapping waves for her, arrow feathers for him
  function pattern(c, f) {
    const id = f ? 'f' : 'm'; if (!PAT[id]) { const k = document.createElement('canvas'), x = k.getContext('2d'); if (f) { k.width = 64; k.height = 32; x.fillStyle = '#e88fae'; x.fillRect(0, 0, 64, 32); x.strokeStyle = '#fbdce6'; x.lineWidth = 3; for (const [a, b] of [[0, 32], [64, 32], [32, 48], [0, 64], [64, 64], [32, 16]].reverse()) for (const r of [30, 20, 10]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = r === 30 ? '#e88fae' : r === 20 ? '#e88fae' : '#f6b9cc'; x.fill(); x.stroke(); } } else { k.width = 48; k.height = 64; x.fillStyle = '#274a7c'; x.fillRect(0, 0, 48, 64); x.fillStyle = '#dfe8f4'; for (const [a, d] of [[0, 0], [24, 32]]) for (let y = -64; y < 128; y += 64) { x.beginPath(); x.moveTo(a, y + d); x.lineTo(a + 12, y + d + 12); x.lineTo(a + 24, y + d); x.lineTo(a + 24, y + d + 30); x.lineTo(a + 12, y + d + 42); x.lineTo(a, y + d + 30); x.fill(); } x.strokeStyle = '#1c365e'; x.lineWidth = 2; for (const a of [12, 36]) { x.beginPath(); x.moveTo(a, 0); x.lineTo(a, 64); x.stroke(); } } PAT[id] = k; }
    const p = c.createPattern(PAT[id], 'repeat'), z = f ? .34 / 64 : .3 / 48; p.setTransform(new DOMMatrix([z, 0, 0, z, 0, 0])); return p;
  }
  const BODY = f => f ? [[0, -.05], [.14, -.05], [.35, .02], [.475, .13], [.44, .5], [.41, .74], [.315, 1.18], [.35, 1.46], [.41, 1.8, 1], [0, 1.84]] : [[0, -.06], [.16, -.06], [.44, .01], [.61, .13], [.55, .55], [.48, .92], [.405, 1.3], [.4, 1.58], [.42, 1.84, 1], [0, 1.87]];

  /* the finished figure gets one more pass, like a cel in the anime: the colour of the place falls on it, light catches one edge, and a heavy line goes all round */
  let L1 = null, L2 = null;
  const sheet = (o, w, h) => { o ||= document.createElement('canvas'); if (o.width !== w || o.height !== h) { o.width = w; o.height = h; } const x = o.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, w, h); return o; };
  function draw(ctx, who, R, t) {
    const st = STYLE[who.slice(0, 5)], H = R.H, W = ctx.canvas.width, V = ctx.canvas.height, step = v => Math.ceil(v / 64) * 64, w = Math.min(W, step(H * 6.4)), h = Math.min(V, step(H * 8.8)); if (!(H > 4) || !st) return;
    const ox = w === W ? 0 : Math.round(R.x - w / 2), oy = h === V ? 0 : Math.round(R.y - H * 1.95); L1 = sheet(L1, w, h); const x = L1.getContext('2d'), out = figure(x, who, { ...R, x: R.x - ox, y: R.y - oy }, t); if (!out) return;
    if (st.cast) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = st.cast; x.fillRect(0, 0, w, h); }
    if (st.rim) { L2 = sheet(L2, w, h); const y = L2.getContext('2d'), d = H * .022; y.drawImage(L1, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = st.rim; y.fillRect(0, 0, w, h); y.globalCompositeOperation = 'destination-out'; y.drawImage(L1, -d, d * .7); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .62; x.drawImage(L2, 0, 0); x.globalAlpha = 1; }
    if (st.edge) { L2 = sheet(L2, w, h); const y = L2.getContext('2d'), d = H * st.edge; for (let i = 0; i < 12; i++) y.drawImage(L1, Math.cos(i / 12 * PI * 2) * d, Math.sin(i / 12 * PI * 2) * d); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#0d090f'; y.fillRect(0, 0, w, h); ctx.drawImage(L2, ox, oy); }
    ctx.drawImage(L1, ox, oy); for (const p of out.hands) { p.x += ox; p.y += oy; } return out;
  }
  function figure(c, who, R, t) {
    const W = WHO[who] || WHO['comet-f'], f = !!W.f, world = who.slice(0, 5), H = R.H; if (!(H > 4)) return; ST = STYLE[world]; [SKIN, SKIN2, LINE] = ST.skin;
    c.save(); c.translate(R.x, R.y); c.scale(H, H); c.lineJoin = c.lineCap = 'round';
    const PEL = 1.78, lean = clamp(R.lean || 0, -.5, .5), cy = Math.cos(clamp(R.yaw || 0, -.8, .8)), sy = Math.sin(clamp(R.yaw || 0, -.8, .8)), breath = Math.sin(t * 1.9) * .008;
    /* the neck is 0,0. The hips stay put under it when leaning */
    const hip = { x: -Math.sin(lean) * PEL, y: Math.cos(lean) * PEL }, up = (x, y) => ({ x: hip.x + x * Math.cos(lean) - (y - PEL) * Math.sin(lean), y: hip.y + x * Math.sin(lean) + (y - PEL) * Math.cos(lean) });
    const torso = fn => { c.save(); c.translate(hip.x, hip.y); c.rotate(lean); c.translate(0, -PEL + breath); fn(); c.restore(); };
    const sw = clamp(R.sway || 0, -.35, .35), wind = Math.sin(t * 1.3) * .02 + Math.sin(t * 2.9) * .008, hem = sw + wind;
    const sx = f ? .4 : .53, uA = f ? .96 : 1.02, fA = f ? .84 : .9, arms = [-1, 1].map((e, i) => { const a = R.arms[i], s = up(e * sx * cy, .17), el = go(s, a.a, uA * a.fa), wr = go(el, a.b, fA * a.fb); return { e, s, el, wr, a }; });
    const thigh = 1.52, shin = 1.5, legs = [-1, 1].map((e, i) => { const l = R.legs[i], h = { x: hip.x + e * (f ? .2 : .205) * Math.max(.6, cy), y: hip.y + .16 }, k = go(h, l.a, thigh), a = go(k, l.b, shin); return { e, h, k, a, l }; });

    /* the head sits on a short neck and tips with yours */
    const hd = R.head, nk = up(0, -.2), inHead = fn => { c.save(); c.translate(nk.x, nk.y); c.rotate(hd.a); c.scale(ST.head, ST.head); c.translate(hd.turn * .06, -.47); fn(); c.restore(); }, fromHead = (x, y) => { const a = Math.cos(hd.a), b = Math.sin(hd.a), X = (x + hd.turn * .06) * ST.head, Y = (y - .47) * ST.head; return { x: nk.x + X * a - Y * b, y: nk.y + X * b + Y * a }; };
    const G = HAIR[who].tail, tailAt = G && fromHead(G.x - hd.turn * .22, G.y);
    const drawTail = () => { const p = chain(who, tailAt, G.n, G.len, G.d0, t), r = p.map((_, i) => G.r * (i === 0 ? .45 : i === p.length - 1 ? .008 : 1 - .75 * (i / p.length) ** 2)); const path = tube(p, r); cel(c, path, W.hair[0], W.hair[1], tube(p.map(q => ({ x: q.x + G.r * .5, y: q.y })), r.map(v => v * .8)), '#170f1a', .016); for (const o of [-.35, .2]) stroke(c, blob(p.slice(0, -2).map((q, i) => [q.x + o * r[i], q.y]), 1), W.hair[1], .009); c.save(); c.translate(tailAt.x, tailAt.y); paint(c, blob([[-.09, .02], [0, -.02], [.09, .02], [.08, .08], [0, .1], [-.08, .08]]), who === 'curse-f' ? '#d9b24c' : '#4d7a58', '#170f1a', .012); c.restore(); };

    /* ---- behind the body ---- */
    if (world === 'titan') { const a = up(-.55 * cy, .1), b = up(.55 * cy, .1), p = blob([[a.x, a.y, 1], [a.x - .16 + hem * .5, 1.0], [a.x - .22 + hem * 1.3, 2.02, 1], [hip.x + hem * 1.4, 2.12], [b.x + .22 + hem * 1.3, 2.02, 1], [b.x + .16 + hem * .5, 1.0], [b.x, b.y, 1]]); cel(c, p, '#3f6b4c', '#2d4f39', [blob([[a.x + .25, .2], [a.x + .1 + hem, 2.2], [b.x - .1 + hem, 2.2], [b.x - .25, .2]])], '#1b3024'); }
    if (world === 'demon') { const a = up(-.46 * cy, .12), b = up(.46 * cy, .12), p = blob([[a.x, a.y, 1], [a.x - .1 + hem * .5, 1.2], [hip.x - .66 + hem * 1.4, 2.95, 1], [hip.x + hem * 1.5, 3.02], [hip.x + .66 + hem * 1.4, 2.95, 1], [b.x + .1 + hem * .5, 1.2], [b.x, b.y, 1]]); paint(c, p, f ? '#b85f80' : '#1b3358', '#1a1020'); 
      /* the sword: handle in front of the hip, sheath behind */ const s = { x: hip.x - .5, y: hip.y - .28 }, z = go(s, PI * .72, 2.0); stroke(c, (() => { const o = new Path2D(); o.moveTo(s.x, s.y); o.quadraticCurveTo(mix(s.x, z.x, .5) - .06, mix(s.y, z.y, .5) - .04, z.x, z.y); return o; })(), '#120d16', .135); stroke(c, (() => { const o = new Path2D(); o.moveTo(s.x, s.y); o.quadraticCurveTo(mix(s.x, z.x, .5) - .06, mix(s.y, z.y, .5) - .04, z.x, z.y); return o; })(), f ? '#7a3f63' : '#2f3a55', .1); }
    if (G && !G.side) drawTail();
    inHead(() => backHair(c, who, W, hd));

    /* ---- legs ---- */
    const DARK = { comet: f ? ['#2c3658', '#1f2742'] : ['#464c5e', '#343947'], demon: ['#2b2a38', '#1d1c28'], titan: ['#f2eee4', '#d2cabb'], curse: ['#252c48', '#181d33'] }[world], INK = world === 'titan' ? '#6d6354' : '#0f0d18';
    for (const g of legs.slice().sort((a, b) => a.k.y - b.k.y)) {
      const { e, h, k, a } = g, m1 = between(h, k, .45), m2 = between(k, a, .3), m3 = between(k, a, .7), foot = go(a, Math.atan2(a.y - k.y, a.x - k.x) * .25 + PI / 2 * .75, .1), bare = f && (world === 'comet' || world === 'curse');
      const slim = tube([h, m1, k, m2, m3, a], f ? [.205, .185, .125, .142, .095, .07] : [.21, .195, .145, .148, .105, .08]), side = tube([h, m1, k, m2, m3, a].map(q => ({ x: q.x + e * .1, y: q.y })), [.15, .135, .095, .11, .075, .055]);
      if (bare) {
        const tights = world === 'curse'; cel(c, slim, tights ? '#2f2c3d' : SKIN, tights ? '#211f2d' : SKIN2, side, tights ? '#0f0d18' : LINE);
        if (!tights) { const s0 = between(k, a, .06); cel(c, tube([s0, m2, m3, a], [.13, .149, .1, .076]), '#2a3050', '#1d2239', tube([s0, m2, m3, a].map(q => ({ x: q.x + e * .1, y: q.y })), [.1, .115, .075, .06]), '#12152a'); }
      } else if (world === 'demon') { /* wide trousers, wrapped shins */ cel(c, tube([between(k, a, .22), m3, a], [.13, .11, .082]), '#e9e4da', '#c9c0b2', tube([between(k, a, .22), m3, a].map(q => ({ x: q.x + e * .08, y: q.y })), [.12, .1, .07]), '#5e5548'); for (let i = 0; i < 5; i++) { const q = between(k, a, .38 + i * .12); stroke(c, blob([[q.x - .12, q.y - .03], [q.x + .12, q.y + .04]], 1), '#a89f90', .01); } const w = blob([[h.x - .23, h.y - .12, 1], [h.x + .23, h.y - .12, 1], [k.x + .27, k.y - .1], [between(k, a, .34).x + .24 + hem * .3, between(k, a, .34).y, 1], [between(k, a, .38).x, between(k, a, .38).y], [between(k, a, .34).x - .24 + hem * .3, between(k, a, .34).y, 1], [k.x - .27, k.y - .1]]); cel(c, w, DARK[0], DARK[1], blob([[h.x + e * .02, h.y], [k.x + e * .1, k.y], [k.x + e * .02, a.y], [k.x + e * .6, a.y], [h.x + e * .6, h.y]]), INK); stroke(c, blob([[h.x - e * .05, h.y + .3], [k.x - e * .08, k.y + .3]], 1), DARK[1], .014); }
      else { const loose = world === 'comet' || world === 'curse', p = loose ? tube([h, m1, k, m2, m3, go(a, PI / 2, -.02)], [.225, .215, .18, .168, .15, .138]) : slim; cel(c, p, DARK[0], DARK[1], tube([h, m1, k, m2, m3, a].map(q => ({ x: q.x + e * .13, y: q.y })), [.17, .155, .13, .12, .1, .09]), INK); if (world === 'titan') { stroke(c, blob([[m1.x - .19, m1.y - .08], [m1.x + .19, m1.y - .02]], 1), '#6b4a34', .04); const b0 = between(k, a, .02); cel(c, tube([b0, m2, m3, a], [.155, .162, .118, .094]), '#5f4030', '#452d21', tube([b0, m2, m3, a].map(q => ({ x: q.x + e * .1, y: q.y })), [.12, .125, .088, .07]), '#24150e'); stroke(c, blob([[b0.x - .15, b0.y + .02], [b0.x + .15, b0.y + .02]], 1), '#8a6248', .03); } }
      /* shoes */
      const S = { comet: f ? '#5b3227' : '#eef0f4', demon: '#e9e4da', titan: '#5f4030', curse: f ? '#1c1a26' : '#1f2233' }[world], q = { x: a.x + e * .05, y: a.y + .06 }; cel(c, blob([[q.x - .1, q.y - .09], [q.x + .1, q.y - .09], [q.x + .13 + e * .04, q.y + .11], [q.x + .1 + e * .05, q.y + .2, 1], [q.x - .1 + e * .05, q.y + .2, 1], [q.x - .13 + e * .04, q.y + .11]]), S, 'rgba(20,10,30,.25)', blob([[q.x - .3, q.y + .15, 1], [q.x + .3, q.y + .15, 1], [q.x + .3, q.y + .3, 1], [q.x - .3, q.y + .3, 1]]), '#1d141c'); if (world === 'demon') stroke(c, blob([[q.x - .1, q.y - .02], [q.x + e * .02, q.y + .1], [q.x + .1, q.y - .02]], 1), '#a03a3a', .025); if (world === 'comet' && !f) stroke(c, blob([[q.x - .07, q.y + .03], [q.x + .07, q.y + .03]], 1), '#8d94a8', .016);
    }

    const lower = () => {
    /* ---- skirt, or the top of the trousers ---- */
    if (f && (world === 'comet' || world === 'curse')) {
      const L = legs, wide = Math.max(.66, Math.abs(L[1].k.x - L[0].k.x) * .5 + .4), len = 2.86, a = up(-.33, 1.2), b = up(.33, 1.2), cx = hip.x + hem * .9 + (L[0].k.x + L[1].k.x) / 2 * .25 - hip.x * .25, p = blob([[a.x, a.y, 1], [a.x - .13, 1.66], [cx - wide, len, 1], [cx - wide * .5, len + .05], [cx, len + .06], [cx + wide * .5, len + .05], [cx + wide, len, 1], [b.x + .13, 1.66], [b.x, b.y, 1]]), folds = [];
      for (let i = 0; i < 6; i++) { const u = (i + .5) / 6; folds.push(blob([[mix(a.x, b.x, u), a.y, 1], [cx - wide + wide * 2 * (u + .035), len + .1, 1], [cx - wide + wide * 2 * (u - .055), len + .1, 1]])); }
      cel(c, p, world === 'comet' ? '#34406b' : '#2a3354', world === 'comet' ? '#252f52' : '#1c233d', folds, '#0f1224'); if (world === 'comet') { c.save(); c.clip(p); stroke(c, blob([[cx - wide, len - .13], [cx, len - .07], [cx + wide, len - .13]], 1), '#c8d2ef', .022); c.restore(); paint(c, blob([[a.x - .012, a.y - .02, 1], [b.x + .012, b.y - .02, 1], [b.x + .03, b.y + .1, 1], [a.x - .03, a.y + .1, 1]]), '#252f52', '#0f1224', .012); }
    } else { const a = up(-.38, 1.4), b = up(.38, 1.4), z = f ? .39 : .41; const hp = blob([[a.x, a.y, 1], [b.x, b.y, 1], [hip.x + z, hip.y + .16], [hip.x + z - .02, hip.y + .34, 1], [hip.x, hip.y + .33], [hip.x - z + .02, hip.y + .34, 1], [hip.x - z, hip.y + .16]]); cel(c, hp, DARK[0], DARK[1], [-1, 1].map(e => blob([[hip.x + e * .25, hip.y - .4], [hip.x + e * .27, hip.y + .16], [hip.x + e * .2, hip.y + .5], [hip.x + e, hip.y + .5, 1], [hip.x + e, hip.y - .5, 1]]))); stroke(c, blob([[hip.x, hip.y], [hip.x + .015, hip.y + .36]], 1), INK, .012); for (const e of [-1, 1]) stroke(c, blob([[(e < 0 ? a : b).x, a.y], [hip.x + e * z, hip.y + .16], [hip.x + e * (z - .02), hip.y + .34]], 1), INK); }
    };
    if (!(f && world === 'comet')) lower();

    /* ---- body ---- */
    const Bd = sym(BODY(f)), sd = sy * .22, half = blob([[.25 + sd, -.2], [.32 + sd, .7], [.2 + sd, 1.3], [.26 + sd, 2], [1.2, 2, 1], [1.2, -.2, 1]]);
    torso(() => {
      c.scale(cy, 1);
      if (world === 'comet') {
        cel(c, Bd, '#fbfbfd', '#d5dcee', [half, blob([[-.6, 1.05], [.1, 1.12], [.6, 1.0], [.6, 1.2], [-.6, 1.22]])], '#4a5170'); if (!f) { stroke(c, blob([[sd, .2], [sd * 1.1, 1.85]], 1), '#aab3cf', .012); for (const y of [.75, 1.1, 1.45]) { c.fillStyle = '#aab3cf'; c.beginPath(); c.arc(sd + .03, y, .018, 0, 7); c.fill(); } paint(c, blob([[.2 + sd, .55, 1], [.42 + sd * .7, .52, 1], [.41 + sd * .7, .76, 1], [.21 + sd, .78, 1]]), '#fbfbfd', '#aab3cf', .012); }
        else { stroke(c, blob([[sd, .45], [sd, 1.2]], 1), '#b9c2dc', .011); }
      } else if (world === 'demon') { cel(c, Bd, '#33313f', '#22212d', half, '#0d0b14'); stroke(c, blob([[sd, .1], [sd, 1.4]], 1), '#14121c', .014); for (const y of [.35, .65, .95]) { paint(c, blob([[sd + .06, y - .03], [sd + .1, y], [sd + .06, y + .03], [sd + .02, y]]), '#d9b24c', '#6b4d12', .008); } paint(c, blob([[-.4, 1.24, 1], [.4, 1.24, 1], [.41, 1.42, 1], [-.41, 1.42, 1]]), '#f0ece2', '#4c4438'); paint(c, blob([[sd - .07, 1.25, 1], [sd + .07, 1.25, 1], [sd + .07, 1.41, 1], [sd - .07, 1.41, 1]]), '#c9ccd6', '#4c4438', .012); }
      else if (world === 'titan') {
        cel(c, Bd, '#f4ead2', '#d9c9a6', half, '#6d5b3c'); const st = (...q) => { stroke(c, blob(q, 1), '#3a2418', .062); stroke(c, blob(q, 1), '#7a5139', .044); }; st([-.32, .05], [-.2 + sd, .75], [-.26 + sd, 1.5]); st([.32, .05], [.2 + sd, .75], [.26 + sd, 1.5]); st([-.5, .72], [sd, .78], [.5, .72]); paint(c, blob([[-.4, 1.42, 1], [.4, 1.42, 1], [.41, 1.55, 1], [-.41, 1.55, 1]]), '#5f4030', '#24150e', .012);
        for (const e of [-1, 1]) cel(c, blob([[e * (f ? .47 : .61), .1, 1], [e * .24, -.02, 1], [e * .23 + sd * .4, .5], [e * .3 + sd * .4, 1.08, 1], [e * (f ? .375 : .49), 1.14, 1], [e * (f ? .45 : .56), .6]]), '#b98a56', '#936a3e', e > 0 ? blob([[.42, 0], [.46, 1.2], [.9, 1.2, 1], [.9, 0, 1]]) : blob([[-.4, 1.0], [-.7, 1.0], [-.7, 1.3], [-.3, 1.3]]), '#4a3018'); paint(c, blob([[.27 + sd * .5, .46, 1], [.4 + sd * .4, .46, 1], [.4 + sd * .4, .62], [.335 + sd * .45, .69, 1], [.27 + sd * .5, .62]]), '#dfe6ea', '#4a5a66', .011);
      } else { cel(c, Bd, '#2a3354', '#1b2240', half, '#0c0f1e'); stroke(c, blob([[sd + .05, .02], [sd + .1, .9], [sd + .06, 1.84]], 1), '#10152b', .016); for (const [a, b] of [[-.16, .34], [-.12, .72]]) { const g = new Path2D(); g.arc(sd + a, b, .045, 0, 7); paint(c, g, '#e6b84a', '#7a5510', .012); } paint(c, blob([[f ? -.35 : -.41, 1.36, 1], [f ? .35 : .41, 1.36, 1], [f ? .355 : .41, 1.47, 1], [f ? -.355 : -.41, 1.47, 1]]), '#6b4430', '#1b0f0a', .012); paint(c, blob([[sd - .07, 1.345, 1], [sd + .07, 1.345, 1], [sd + .07, 1.485, 1], [sd - .07, 1.485, 1]]), '#d6b25a', '#4d360c', .012); }
    });
    if (f && world === 'comet') lower();
    /* neck */
    const nw = f ? .115 : .165, nb = [up(-nw - .01, .06), up(nw + .01, .06)], nt = [fromHead(nw / ST.head, .38), fromHead(-nw / ST.head, .38)]; cel(c, blob([[nb[0].x, nb[0].y, 1], [nt[1].x, nt[1].y, 1], [nt[0].x, nt[0].y, 1], [nb[1].x, nb[1].y, 1], [up(0, .16).x, up(0, .16).y]]), SKIN, SKIN2, blob([[nt[1].x - .1, nt[1].y - .1, 1], [nt[0].x + .1, nt[0].y - .1, 1], [nb[1].x + .05, mix(nt[0].y, nb[1].y, .55)], [mix(nb[0].x, nb[1].x, .55), mix(nt[0].y, nb[1].y, .95)], [nb[0].x - .05, mix(nt[0].y, nb[1].y, .4)]]), null); stroke(c, blob([[nb[0].x, nb[0].y], [nt[1].x, nt[1].y]], 1), LINE, .014); stroke(c, blob([[nb[1].x, nb[1].y], [nt[0].x, nt[0].y]], 1), LINE, .014);
    /* collars */
    torso(() => {
      c.scale(cy, 1); const d = sd * .8;
      if (world === 'comet' || world === 'titan') {
        const col = world === 'comet' ? ['#fbfbfd', '#4a5170'] : ['#fdf6e4', '#6d5b3c']; c.fillStyle = SKIN; c.fill(blob([[-.13, .02, 1], [.13, .02, 1], [d, .3, 1]])); for (const e of [-1, 1]) paint(c, blob([[e * .15, -.1, 1], [d + e * .015, .27, 1], [d + e * .19, .38, 1], [e * .33, .06, 1]]), col[0], col[1], .015);
        if (world === 'comet' && f) { for (const e of [-1, 1]) { cel(c, blob([[d, .3, 1], [d + e * .13, .2], [d + e * .25, .24], [d + e * .24, .4], [d + e * .11, .38]]), '#e2474a', '#b22c36', blob([[d, .3], [d + e * .3, .34], [d + e * .3, .5], [d, .5]]), '#7a1a26', .013); cel(c, blob([[d, .32, 1], [d + e * .13, .56, 1], [d + e * .05, .6, 1]]), '#c93840', '#b22c36', null, '#7a1a26', .013); } paint(c, blob([[d - .035, .27], [d + .035, .27], [d + .04, .35], [d - .04, .35]]), '#e2474a', '#7a1a26', .013); }
        if (world === 'comet' && !f) { const s = hem * .3; const tie = blob([[d - .045, .4, 1], [d + .045, .4, 1], [d + .1 + s, 1.05], [d + .01 + s, 1.22, 1], [d - .08 + s, 1.05]]); cel(c, tie, '#3d5fa8', '#2c4680', blob([[d + .02, .4], [d + .04 + s, 1.3], [d + .3, 1.3], [d + .3, .4]]), '#1a2850', .014); c.save(); c.clip(tie); for (const y of [.55, .72, .89, 1.06]) stroke(c, blob([[d - .15 + s, y + .06], [d + .15 + s, y - .06]], 1), '#e8b84a', .022); c.restore(); paint(c, blob([[d - .06, .3, 1], [d + .06, .3, 1], [d + .042, .42, 1], [d - .042, .42, 1]]), '#3d5fa8', '#1a2850', .013); }
      } else { const col = world === 'demon' ? ['#3b394a', '#0d0b14'] : ['#323d64', '#0c0f1e']; for (const e of [-1, 1]) paint(c, blob([[d * .7, .16, 1], [d * .6 + e * .02, -.1, 1], [e * .15, -.2], [e * .2, -.14, 1], [e * .24, .04, 1]]), col[0], col[1], .016); }
    });

    if (world === 'titan') for (const e of [-1, 1]) { const q = { x: hip.x + e * .6 + hem * .1, y: hip.y + .38 }; c.save(); c.translate(q.x, q.y); c.rotate(e * -.12); cel(c, blob([[-.13, -.42, 1], [.13, -.42, 1], [.13, .42, 1], [-.13, .42, 1]]), '#c3ccd4', '#8f9ba6', blob([[.02, -.5, 1], [.2, -.5, 1], [.2, .5, 1], [.02, .5, 1]]), '#36424c'); for (const y of [-.2, .02, .24]) stroke(c, blob([[-.12, y], [.12, y]], 1), '#5b6872', .014); c.restore(); }
    /* ---- the open coat, over the uniform ---- */
    if (world === 'demon') for (const e of [-1, 1]) { const a = up(e * .2 * cy, -.04), b = up(e * (f ? .5 : .62) * cy, .1), m = up(e * (.3 - .05) * cy + sd * .5, .9), l = { x: hip.x + e * .37 + hem * 1.1, y: 2.86 }, o = { x: hip.x + e * .68 + hem * 1.4, y: 2.84 }, p = blob([[a.x, a.y, 1], [m.x, m.y], [up(e * .34 * cy, 1.6).x, 1.7], [l.x, l.y, 1], [o.x, o.y, 1], [up(e * (f ? .52 : .6) * cy, 1.2).x, 1.25], [b.x, b.y, 1]]); c.fillStyle = pattern(c, f); c.fill(p); c.save(); c.clip(p); c.fillStyle = 'rgba(40,10,60,.22)'; c.fill(blob([[b.x - e * .06, b.y], [up(e * .5 * cy, 1.2).x, 1.25], [o.x - e * .12, o.y + .1], [o.x + e, o.y + .1, 1], [b.x + e, b.y, 1]])); c.restore(); stroke(c, p, f ? '#6d2944' : '#101d36'); stroke(c, blob([[a.x + e * .035, a.y + .03], [m.x + e * .035, m.y], [up(e * .375 * cy, 1.6).x, 1.7], [l.x + e * .035, l.y]], 1), f ? '#fdeef3' : '#eef3fa', .05); }

    /* ---- head ---- */
    if (G && G.side) drawTail();
    inHead(() => head(c, who, W, hd, R.face));

    /* ---- arms, the nearer one last ---- */
    for (const m of arms.slice().sort((a, b) => b.wr.y - a.wr.y)) {
      const { e, s, el, wr, a } = m, z = f ? .8 : .9, real = a.hand, melt = (r, col) => { const q = up(e * (sx - .2) * cy, .2); c.fillStyle = col; c.fill(pill(s, q, r - .012, r - .03)); };
      const sl = (r, fill, dark, ink) => limb(c, s, el, wr, r, fill, dark, ink, e);
      if (world === 'comet') {
        limb(c, s, el, wr, f ? [.1, .085, .06] : [.12, .1, .072], SKIN, SKIN2, LINE, e); hand(c, wr, a.b, e, real, z * .8);
        const cut = f ? .5 : .86, q = between(s, el, cut), p = pill(s, q, f ? .14 : .155, f ? .15 : .15); cel(c, p, '#fbfbfd', '#d5dcee', pill({ x: s.x + e * .1, y: s.y + .04 }, { x: q.x + e * .1, y: q.y + .03 }, .11, .11), '#4a5170'); melt(f ? .14 : .155, '#fbfbfd'); const n = a.a + PI / 2; stroke(c, blob([[go(q, n, .125).x + Math.cos(a.a) * .055, go(q, n, .125).y + Math.sin(a.a) * .055], [go(q, n, -.125).x + Math.cos(a.a) * .055, go(q, n, -.125).y + Math.sin(a.a) * .055]], 1), '#b9c2dc', .014);
        if (e > 0) { const u = between(el, wr, .93), k = a.b + PI / 2; for (const [w, col] of [[.05, '#8f1f2a'], [.034, '#e2474a']]) stroke(c, blob([[go(u, k, .085).x, go(u, k, .085).y], [go(u, k, -.085).x, go(u, k, -.085).y]], 1), col, w); }
      } else if (world === 'demon') {
        limb(c, s, el, wr, [.13, .11, .085], '#33313f', '#22212d', '#0d0b14', e); hand(c, wr, a.b, e, real, z * .8);
        /* a wide sleeve: it opens towards the hand and the cloth hangs down */
        const w2 = between(el, wr, .84), side = Math.cos(a.b) >= 0 ? 1 : -1, sd2 = Math.cos(a.a) >= 0 ? 1 : -1, dn = Math.abs(Math.cos(a.b)), pt = (p, ang, sg, l, g) => { const q = go(p, ang + PI / 2 * sg, l); return { x: q.x + hem * g, y: q.y + g * .5 }; };
        const n1 = pt(s, a.a, -sd2, .155, 0), n2 = pt(el, mix(a.a, a.b, .5), -side, .13, 0), n3 = pt(w2, a.b, -side, .15, 0), low = pt(w2, a.b, side, .2 + .2 * dn, .25 * dn), lo2 = pt(el, mix(a.a, a.b, .5), side, .17 + .06 * dn, .1 * dn), arm2 = pt(s, a.a, sd2, .16, 0);
        const p = blob([[n1.x, n1.y], [n2.x, n2.y], [n3.x, n3.y, 1], [low.x, low.y, 1], [lo2.x, lo2.y], [arm2.x, arm2.y]]); c.fillStyle = pattern(c, f); c.fill(p); c.save(); c.clip(p); c.fillStyle = 'rgba(40,10,60,.24)'; c.fill(blob([[arm2.x, arm2.y], [between(n2, lo2, .7).x, between(n2, lo2, .7).y], [between(n3, low, .7).x, between(n3, low, .7).y], [low.x + (low.x - n3.x), low.y + (low.y - n3.y)], [lo2.x + (lo2.x - n2.x), lo2.y + (lo2.y - n2.y)]])); c.restore(); stroke(c, p, f ? '#6d2944' : '#101d36'); const q1 = between(n3, el, .035), q2 = between(low, lo2, .035); stroke(c, blob([[q1.x, q1.y], [q2.x, q2.y]], 1), f ? '#fdeef3' : '#eef3fa', .05);
      } else {
        const col = world === 'titan' ? ['#b98a56', '#936a3e', '#4a3018'] : ['#2a3354', '#1b2240', '#0c0f1e']; hand(c, wr, a.b, e, real, z * .8); sl(f ? [.14, .115, .092] : [.16, .135, .106], ...col); melt(f ? .14 : .16, col[0]); const u = between(el, wr, .9), k = a.b + PI / 2, r = f ? .094 : .108; stroke(c, blob([[go(u, k, r).x, go(u, k, r).y], [go(u, k, -r).x, go(u, k, -r).y]], 1), world === 'titan' ? '#f4ead2' : '#e6b84a', world === 'titan' ? .045 : .018); stroke(c, blob([[go(el, a.a + PI / 2, .1).x, go(el, a.a + PI / 2, .1).y], [el.x, el.y + .02]], 1), col[2], .012);
        if (world === 'titan') { const q = { x: s.x + e * .02, y: s.y + .2 }; paint(c, blob([[q.x - .07, q.y - .09, 1], [q.x + .07, q.y - .09, 1], [q.x + .07, q.y + .04], [q.x, q.y + .11, 1], [q.x - .07, q.y + .04]]), '#dfe6ea', '#4a5a66', .011); }
      }
    }
    if (world === 'demon') { const s = { x: hip.x - .5, y: hip.y - .28 }, h = go(s, PI * 1.72, .62); for (const [w, col] of [[.12, '#120d16'], [.09, f ? '#f0dbe4' : '#d8dde8']]) stroke(c, blob([[s.x, s.y], [h.x, h.y]], 1), col, w); for (let i = 1; i < 6; i++) { const q = between(s, h, i / 6); stroke(c, blob([[q.x - .035, q.y - .02], [q.x + .035, q.y + .03]], 1), f ? '#7a3f63' : '#2f3a55', .018); } const g = new Path2D(); g.ellipse(s.x, s.y, .13, .05, PI * .22, 0, 7); paint(c, g, '#d9b24c', '#5a3f0c', .014); }
    c.restore();
    return { hands: arms.map(m => { const q = between(m.el, m.wr, 1.3); return { x: R.x + q.x * H, y: R.y + q.y * H }; }), foot: Math.max(...legs.map(l => l.a.y)) + .26 };
  }
  const rest = () => ({ x: 0, y: 0, H: 100, lean: 0, yaw: 0, sway: 0, arms: [{ a: PI / 2 + .17, b: PI / 2 + .02, fa: 1, fb: 1, hand: null }, { a: PI / 2 - .17, b: PI / 2 - .02, fa: 1, fb: 1, hand: null }], legs: [{ a: PI / 2 + .05, b: PI / 2 + .0 }, { a: PI / 2 - .05, b: PI / 2 - .0 }], head: { a: 0, turn: 0, nod: 0 }, face: { ol: 1, or: 1, gx: 0, gy: 0, smile: .25, gap: 0, mw: .3, brow: 0 } });

  /* ---------- the places. Painted once for each size, then only copied ---------- */
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const SKY = { comet: ['#1f2a63', '#5a4a94', '#d9789a', '#ffc48c'], demon: ['#0f1130', '#22204f', '#413a7c', '#6a5aa6'], titan: ['#3f8fd6', '#74b6ea', '#b5daf4', '#eaf5fb'], curse: ['#0a1026', '#15224a', '#24406f', '#3b6a93'] };
  function cloud(x, cx, cy, w, col, low, r) { for (const [c, dy, k] of [[low, w * .035, 1.02], [col, 0, 1]]) { x.fillStyle = c; x.beginPath(); const q = rnd(r); for (let i = 0; i < 11; i++) { const u = i / 10 - .5, rad = w * (.075 + .11 * (1 - 4 * u * u) * (.6 + q() * .6)) * k; x.moveTo(cx + u * w + rad, cy + dy - rad * .45); x.arc(cx + u * w, cy + dy - rad * .45, rad, 0, 7); } x.rect(cx - w * .5, cy + dy - w * .03, w, w * .05); x.fill(); } }
  let placed = null;
  function scene(world, w, h) {
    if (placed && placed.id === world && placed.width === w && placed.height === h) return placed;
    const k = placed || document.createElement('canvas'); k.width = w; k.height = h; k.id = world; placed = k; const x = k.getContext('2d'), u = h / 100, W = w / u, q = rnd(77), g = x.createLinearGradient(0, 0, 0, h * .8); x.lineCap = x.lineJoin = 'round';
    SKY[world].forEach((c, i) => g.addColorStop([0, .4, .8, 1][i], c)); x.fillStyle = g; x.fillRect(0, 0, w, h); x.save(); x.scale(u, u); const mid = W / 2;
    const poly = (c, p) => { x.fillStyle = c; x.beginPath(); p.forEach((a, i) => i ? x.lineTo(...a) : x.moveTo(...a)); x.closePath(); x.fill(); }, hill = (c, y, a, seed, step = 9) => { const r = rnd(seed), p = [[-5, 101]]; for (let i = -5; i <= W + step; i += step) p.push([i, y - r() * a, 0]); p.push([W + 20, 101]); x.fillStyle = c; x.fill(blob(p.map((b, i) => i === 0 || i === p.length - 1 ? [...b, 1] : b))); };
    const stars = (n, low) => { for (let i = 0; i < n; i++) { x.globalAlpha = .3 + q() * .7; x.fillStyle = '#fff'; x.beginPath(); x.arc(q() * W, q() * low, .1 + q() * .22, 0, 7); x.fill(); } x.globalAlpha = 1; };
    if (world === 'comet') {
      stars(130, 48);
      /* the comet: one bright head with a long tail, and small pieces breaking off */
      const tail = (ax, ay, bx, by, wide, c, a) => { const l = x.createLinearGradient(ax, ay, bx, by); l.addColorStop(0, c); l.addColorStop(1, 'rgba(255,255,255,0)'); x.globalAlpha = a; const n = Math.atan2(by - ay, bx - ax) + PI / 2, dx = Math.cos(n) * wide, dy = Math.sin(n) * wide; poly(l, [[ax - dx * .12, ay - dy * .12], [bx - dx, by - dy], [bx + dx, by + dy], [ax + dx * .12, ay + dy * .12]]); x.globalAlpha = 1; };
      const cx = mid + W * .2, cy = 34; tail(cx, cy, mid - W * .42, 2, 5, '#9fd4ff', .55); tail(cx, cy, mid - W * .3, -2, 2.2, '#ffffff', .8); tail(cx + 5, cy + 7, mid - W * .1, 12, 1.4, '#ffb3c8', .8); tail(cx - 2, cy + 9, mid - W * .12, 19, .8, '#ffd9a8', .8); x.fillStyle = '#fff'; for (const [a, b, r] of [[cx, cy, .9], [cx + 5, cy + 7, .5], [cx - 2, cy + 9, .35]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
      cloud(x, W * .1, 60, 44, '#f6b7ae', '#b06f9a', 5); cloud(x, W * .9, 64, 52, '#ffcfb0', '#c07a99', 9); cloud(x, W * .55, 67, 30, '#ffdcb8', '#d48b98', 31);
      hill('#6d4f86', 72, 9, 3, 14); hill('#4f3d72', 76, 7, 8, 10);
      poly('#f2a08c', [[-2, 79], [W + 2, 79], [W + 2, 88], [-2, 88]]); x.fillStyle = 'rgba(255,236,200,.7)'; for (let i = 0; i < 26; i++) x.fillRect(q() * W, 80 + q() * 6, 3 + q() * 9, .25); // the lake
      for (let i = 0; i < W / 3.2; i++) { const a = i * 3.4 + q() * 1.5, b = 2 + q() * 2.6, y = 83 + Math.abs(i * 3.4 - mid) / W * -3 + q() * 3; if (Math.abs(a - mid) < W * .08) continue; poly('#33294f', [[a - 2, y], [a, y - 1.7], [a + 2, y], [a + 2, y + b + 3], [a - 2, y + b + 3]]); if (q() > .35) { x.fillStyle = '#ffdb8a'; x.fillRect(a - .9, y + .9, .8, .8); } }
      hill('#2b2747', 91, 3, 21, 12); hill('#211e3a', 94.5, 1.4, 4, 16); for (let i = 0; i < W * 1.6; i++) { const a = q() * W; x.strokeStyle = '#191630'; x.lineWidth = .22; x.beginPath(); x.moveTo(a, 97); x.quadraticCurveTo(a + 1, 94, a + 1.8 + q(), 91.5 + q() * 2); x.stroke(); }
    } else if (world === 'demon') {
      stars(90, 60); const mx = mid + W * .16; for (const [r, a] of [[21, .1], [17, .16]]) { x.fillStyle = `rgba(255,244,214,${a})`; x.beginPath(); x.arc(mx, 27, r, 0, 7); x.fill(); } x.fillStyle = '#fff3cf'; x.beginPath(); x.arc(mx, 27, 13, 0, 7); x.fill(); x.fillStyle = 'rgba(226,205,160,.6)'; for (const [a, b, r] of [[-4, -3, 2.4], [3, 4, 3], [5, -5, 1.5], [-5, 5, 1.3]]) { x.beginPath(); x.arc(mx + a, 27 + b, r, 0, 7); x.fill(); }
      hill('#2b2a5e', 74, 16, 12, 17); hill('#211f4a', 81, 10, 5, 12);
      for (let i = 0; i < W / 5; i++) { const a = i * 5 + q() * 3, near = q() > .45, lean = (q() - .5) * 3; if (Math.abs(a - mid) < 13) continue; x.strokeStyle = near ? '#1d3a3e' : '#1a2c45'; x.lineWidth = near ? 1.5 : .9; x.beginPath(); x.moveTo(a, 101); x.lineTo(a + lean, -2); x.stroke(); x.strokeStyle = near ? '#2f5a55' : '#25405a'; x.lineWidth = .25; for (let y = 4 + q() * 8; y < 98; y += 9) { const c = a + lean * (1 - y / 100); x.beginPath(); x.moveTo(c - (near ? .85 : .5), y); x.lineTo(c + (near ? .85 : .5), y); x.stroke(); } } // bamboo
      hill('#15142f', 92, 4, 3, 11); hill('#100f26', 95.5, 1.5, 9, 14);
      for (let i = 0; i < W / 4.2; i++) { const a = i * 4.2 + q() * 3, l = 9 + q() * 17 * (Math.abs(a - mid) / mid * .8 + .2); for (let y = 0; y < l; y += 1.25) { const z = 1.7 * (1 - y / l) + .35; for (let n = -1; n < 2; n++) { x.fillStyle = ['#8c6bd0', '#a98be6', '#c9b2f4'][Math.floor(q() * 3)]; x.beginPath(); x.ellipse(a + n * z * .8, y, .75, .6, 0, 0, 7); x.fill(); } } } // hanging flowers
    } else if (world === 'titan') {
      cloud(x, W * .14, 24, 42, '#ffffff', '#cfe3f3', 5); cloud(x, W * .82, 17, 56, '#ffffff', '#cfe3f3', 19); cloud(x, W * .5, 34, 30, '#ffffff', '#d6e8f5', 3);
      x.strokeStyle = '#4d6b80'; x.lineWidth = .3; for (const [a, b] of [[W * .3, 14], [W * .34, 17], [W * .27, 19], [W * .69, 26]]) { x.beginPath(); x.moveTo(a - 1.6, b - .7); x.quadraticCurveTo(a - .7, b - 1.1, a, b); x.quadraticCurveTo(a + .7, b - 1.1, a + 1.6, b - .7); x.stroke(); }
      poly('#b9b3a4', [[-2, 41], [W + 2, 41], [W + 2, 92], [-2, 92]]); poly('#cfc9ba', [[-2, 39], [W + 2, 39], [W + 2, 43], [-2, 43]]); poly('#a19b8c', [[-2, 43], [W + 2, 43], [W + 2, 44.2], [-2, 44.2]]); // the great wall
      x.strokeStyle = '#a7a192'; x.lineWidth = .22; for (let y = 48; y < 90; y += 4) { x.beginPath(); x.moveTo(-2, y); x.lineTo(W + 2, y); x.stroke(); for (let a = y % 8 ? 0 : 4; a < W; a += 8) { x.beginPath(); x.moveTo(a, y); x.lineTo(a, y + 4); x.stroke(); } } for (let a = 8; a < W; a += 34) { poly('#c4beaf', [[a, 39], [a + 6, 39], [a + 6.8, 92], [a - .8, 92]]); poly('#ada797', [[a + 4.4, 39], [a + 6, 39], [a + 6.8, 92], [a + 4.6, 92]]); }
      const house = (a, y, z, c, d) => { poly('#efe3cb', [[a, y], [a + 9 * z, y], [a + 9 * z, y + 14 * z], [a, y + 14 * z]]); poly('#d9c9aa', [[a + 6 * z, y], [a + 9 * z, y], [a + 9 * z, y + 14 * z], [a + 6 * z, y + 14 * z]]); x.strokeStyle = '#7b5638'; x.lineWidth = .5 * z; x.beginPath(); for (const p of [0, 3, 6, 9]) { x.moveTo(a + p * z, y); x.lineTo(a + p * z, y + 14 * z); } x.moveTo(a, y + 5 * z); x.lineTo(a + 9 * z, y + 5 * z); x.stroke(); x.fillStyle = '#4c6a7c'; for (const p of [1, 4, 7]) x.fillRect(a + p * z, y + 1.4 * z, 1.3 * z, 2.2 * z); poly(c, [[a - 1 * z, y + .4], [a + 4.5 * z, y - 6 * z], [a + 10 * z, y + .4]]); poly(d, [[a + 4.5 * z, y - 6 * z], [a + 10 * z, y + .4], [a + 6.4 * z, y + .4]]); };
      for (let i = 0; i < W / 9; i++) house(i * 9.4 - 3, 74 + q() * 4, .85, '#b5654a', '#934c38'); for (let i = 0; i < W / 12 + 1; i++) { const a = i * 13 - 6; if (Math.abs(a + 6 - mid) < 15) continue; house(a, 80 + q() * 3, 1.25, '#c9714f', '#a3543c'); }
      poly('#cbbfa6', [[-2, 91], [W + 2, 91], [W + 2, 101], [-2, 101]]); x.strokeStyle = '#b3a68c'; x.lineWidth = .25; for (let i = 0; i < W * .9; i++) { const a = q() * W, y = 92 + q() * 8; x.beginPath(); x.ellipse(a, y, 1.3, .45, 0, 0, 7); x.stroke(); }
    } else {
      stars(150, 60); { const a = mid - W * .27; x.fillStyle = '#dfe9ff'; x.beginPath(); x.arc(a, 19, 6, -.95, 2.35, true); x.quadraticCurveTo(a - 5, 17.5, a + 3.5, 14.1); x.fill(); }
      hill('#1a3154', 70, 13, 14, 15); hill('#122440', 78, 9, 6, 11);
      const roof = (a, y, l, c) => { x.fillStyle = c; x.fill(blob([[a - l, y + 1.2, 1], [a - l * .62, y - 1.2], [a - l * .4, y - 5, 1], [a + l * .4, y - 5, 1], [a + l * .62, y - 1.2], [a + l, y + 1.2, 1], [a + l * .9, y + 2.2, 1], [a - l * .9, y + 2.2, 1]])); };
      for (const [a, z] of [[mid - W * .33, 1], [mid + W * .33, 1.15]]) { poly('#0f1b33', [[a - 12 * z, 62], [a + 12 * z, 62], [a + 12 * z, 93], [a - 12 * z, 93]]); x.fillStyle = '#ffce7a'; for (let i = 0; i < 6; i++) if (i !== 2) { x.fillRect(a - 10.5 * z + i * 3.6 * z, 67, 2.4 * z, 6); x.fillRect(a - 10.5 * z + i * 3.6 * z, 80, 2.4 * z, 6); } roof(a, 62, 16 * z, '#0a1326'); roof(a, 77, 17 * z, '#0a1326'); roof(a, 49, 11 * z, '#0a1326'); poly('#0f1b33', [[a - 7 * z, 50], [a + 7 * z, 50], [a + 7 * z, 60], [a - 7 * z, 60]]); }
      poly('#0d1629', [[-2, 91], [W + 2, 91], [W + 2, 101], [-2, 101]]); poly('#1b2a48', [[mid - 12, 91], [mid + 12, 91], [mid + 26, 101], [mid - 26, 101]]);
      x.fillStyle = '#a8323a'; for (const e of [-1, 1]) poly('#a8323a', [[mid + e * 27, 38], [mid + e * 29.4, 38], [mid + e * 31, 96], [mid + e * 28, 96]]); poly('#a8323a', [[mid - 33, 45], [mid + 33, 45], [mid + 33, 47.6], [mid - 33, 47.6]]); x.fillStyle = '#7d2230'; x.fill(blob([[mid - 38, 33, 1], [mid, 36], [mid + 38, 33, 1], [mid + 36, 38, 1], [mid, 39.6], [mid - 36, 38, 1]])); // the gate
      for (const a of [mid - W * .16 - 14, mid + W * .16 + 14]) { x.fillStyle = 'rgba(255,190,110,.16)'; x.beginPath(); x.arc(a, 83, 8, 0, 7); x.fill(); poly('#39415c', [[a - .8, 85], [a + .8, 85], [a + 1.1, 95], [a - 1.1, 95]]); poly('#ffd38a', [[a - 1.6, 81], [a + 1.6, 81], [a + 1.6, 85], [a - 1.6, 85]]); poly('#39415c', [[a - 2.6, 81], [a, 78.6], [a + 2.6, 81]]); }
    }
    x.restore(); return k;
  }
  /* small things that drift through the air */
  function air(c, world, w, h, t) {
    const q = rnd(4242), n = world === 'titan' ? 14 : 26, u = h / 100;
    for (let i = 0; i < n; i++) {
      const s = .5 + q() * .8, px = q(), py = q(), sp = .03 + q() * .05, a = q() * 6;
      if (world === 'curse') { const y = 1 - (py + t * sp) % 1; c.globalAlpha = Math.sin(y * PI) * .8; c.fillStyle = i % 3 ? '#6fa2ff' : '#cfe0ff'; c.beginPath(); c.arc((px + Math.sin(t * .6 + a) * .02) * w, y * h, .32 * s * u, 0, 7); c.fill(); continue; }
      if (world === 'comet') { c.globalAlpha = .25 + .75 * Math.abs(Math.sin(t * 1.3 + a)); c.fillStyle = '#fff'; const r = .28 * s * u, X = px * w, Y = py * h * .45; c.fillRect(X - r * 2.4, Y - r * .22, r * 4.8, r * .44); c.fillRect(X - r * .22, Y - r * 2.4, r * .44, r * 4.8); continue; }
      const y = (py + t * sp) % 1.1 - .05, x = ((px + t * sp * .7 + Math.sin(t + a) * .015) % 1.1 - .05) * w; c.save(); c.translate(x, y * h); c.rotate(t * (.5 + s) + a); c.scale(1, .45 + .5 * Math.abs(Math.sin(t * 1.4 + a))); c.globalAlpha = .9; c.fillStyle = world === 'demon' ? (i % 2 ? '#c9b2f4' : '#f3c6da') : i % 2 ? '#7fae5a' : '#a9cc78'; c.beginPath(); c.ellipse(0, 0, .9 * s * u, .5 * s * u, 0, 0, 7); c.fill(); c.restore();
    }
    c.globalAlpha = 1;
  }
  window.animeCast = { WORLDS, WHO, draw, rest, scene, air };
})();
