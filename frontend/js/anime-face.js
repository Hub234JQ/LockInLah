/* LockInLah - Anime Face tab of the Anime Cam page. Hold up two hands like a picture frame: inside it you are an anime character.
   The colours come from camera-kit effects; the eyes, brows, nose and mouth are drawn here from the points on your real face. */
(function () {
  const K = window.camKit, { CAM, FIT, toPx, fx } = K, KEY = 'amlq-anime-face';
  const EYES = { brown: ['#5b1f16', '#d9683a'], blue: ['#12306f', '#58b4f5'], green: ['#0f4a33', '#6fd08a'], violet: ['#3a1766', '#b98af2'] };
  const SET = Object.assign({ look: 'anime', whole: matchMedia('(pointer:coarse)').matches, eyes: 'brown' }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(SET)); } catch {} };

  const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
  const JAW = [454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234];
  const MID = [70, 63, 105, 66, 9, 296, 334, 293, 300, 265, 340, 352, 411, 434, 432, 422, 424, 418, 421, 200, 201, 194, 204, 202, 212, 214, 187, 123, 111, 35];
  const LIP_UP = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308], LIP_LOW = [324, 318, 402, 317, 14, 87, 178, 88, 95];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const INK = '#22131a';

  /* where skin may be painted: the face, the features to hide, and the area round the neck and hands */
  const mask = document.createElement('canvas'), skin = document.createElement('canvas');
  function masks(vid) {
    const w = 176, h = Math.round(w * vid.videoHeight / vid.videoWidth);
    if (mask.width !== w || mask.height !== h) { mask.width = w; mask.height = h; skin.width = 72; skin.height = Math.round(72 * h / w); }
    const m = mask.getContext('2d'), s = skin.getContext('2d');
    m.globalCompositeOperation = 'source-over'; m.fillStyle = '#000'; m.fillRect(0, 0, w, h); m.globalCompositeOperation = 'lighter';
    const shape = (lm, ids, colour, up = 0) => { m.beginPath(); ids.forEach((i, n) => { const y = (lm[i].y - (n < 9 ? up : 0)) * h; n ? m.lineTo(lm[i].x * w, y) : m.moveTo(lm[i].x * w, y); }); m.closePath(); m.fillStyle = colour; m.fill(); };
    const blob = (x, y, r) => { const g = m.createRadialGradient(x, y, r * .55, x, y, r); g.addColorStop(0, '#00f'); g.addColorStop(1, '#000'); m.fillStyle = g; m.fillRect(x - r, y - r, r * 2, r * 2); };
    let first = null;
    for (const f of CAM.faces) {
      const lm = f.lm, tall = Math.hypot((lm[10].x - lm[152].x) * w, (lm[10].y - lm[152].y) * h);
      if (!f.tone) continue;
      first ||= f; shape(lm, OVAL, '#f00'); shape(lm, MID, '#0f0', tall * .035 / h); blob((lm[152].x) * w, lm[152].y * h, tall * .75);
    }
    for (const hand of CAM.hands) { const r = Math.hypot((hand[0].x - hand[12].x) * w, (hand[0].y - hand[12].y) * h); blob(hand[9].x * w, hand[9].y * h, Math.max(24, r * 1.3)); }
    if (!first) return null;
    const rgb = t => `rgb(${t.map(Math.round).join()})`; s.fillStyle = rgb(first.tone); s.fillRect(0, 0, skin.width, skin.height);
    for (const f of CAM.faces) if (f !== first && f.tone) { const c = f.lm[1], r = Math.abs(f.lm[10].y - f.lm[152].y) * skin.height * 1.1; s.fillStyle = rgb(f.tone); s.beginPath(); s.arc(c.x * skin.width, c.y * skin.height, r, 0, 7); s.fill(); }
    return skin;
  }

  /* ---------- drawing one anime face ---------- */
  function drawFace(ctx, f) {
    const P = i => toPx(f.lm[i]), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), top = P(10), chin = P(152), U = Math.max(D(top, chin) * .8, D(P(234), P(454)));
    const down = { x: (chin.x - top.x) / D(top, chin), y: (chin.y - top.y) / D(top, chin) }, mixp = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
    /* how open each eye is, compared with how open this person's eyes usually are */
    const lids = (a, b, c, d) => D(P(a), P(b)) / Math.max(1, D(P(c), P(d))); f.wide ??= [.2, .2]; const eo = [lids(159, 145, 33, 133), lids(386, 374, 263, 362)].map((v, i) => { f.wide[i] = Math.max(f.wide[i] * .9995, Math.min(v, .42)); return v / f.wide[i]; });
    const smile = ((f.bs.mouthSmileLeft || 0) + (f.bs.mouthSmileRight || 0)) / 2;
    ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; ctx.globalAlpha = clamp((450 - (f.age || 0)) / 150);

    /* jaw line */
    ctx.strokeStyle = 'rgba(58,26,30,.72)'; ctx.lineWidth = U * .011; curve(ctx, JAW.map(P)); ctx.stroke();

    /* cheeks */
    for (const i of [205, 425]) {
      const c = P(i), r = U * .115, g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, r), a = .16 + smile * .22; g.addColorStop(0, `rgba(240,92,92,${a})`); g.addColorStop(1, 'rgba(240,92,92,0)'); ctx.fillStyle = g; ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
      if (smile > .35) { ctx.strokeStyle = `rgba(205,70,70,${(smile - .3) * .8})`; ctx.lineWidth = U * .006; for (const k of [-1, 0, 1]) { const x = c.x + k * U * .026, y = c.y - U * .01; ctx.beginPath(); ctx.moveTo(x + U * .008, y - U * .014); ctx.lineTo(x - U * .008, y + U * .014); ctx.stroke(); } }
    }

    /* nose: a small tick and its shadow */
    const tip = P(1), side = P(CAM.mirror ? 48 : 278), wing = mixp(tip, side, .34);
    ctx.fillStyle = 'rgba(150,62,54,.5)'; ctx.beginPath(); ctx.moveTo(tip.x - down.x * U * .03, tip.y - down.y * U * .03); ctx.quadraticCurveTo(wing.x + down.x * U * .01, wing.y + down.y * U * .01, tip.x + down.x * U * .026, tip.y + down.y * U * .026); ctx.quadraticCurveTo(tip.x, tip.y, tip.x - down.x * U * .03, tip.y - down.y * U * .03); ctx.fill();

    eye(ctx, P(133), P(33), P(468), f.bs.eyeBlinkRight || 0, eo[0], U, down, smile);
    eye(ctx, P(362), P(263), P(473), f.bs.eyeBlinkLeft || 0, eo[1], U, down, smile);
    brow(ctx, [70, 63, 105, 66, 107].map(P), U, down); brow(ctx, [300, 293, 334, 296, 336].map(P), U, down);
    mouth(ctx, P, D, U, down, smile);
    ctx.restore();
  }
  function curve(ctx, pts, move = true) {
    if (move) { ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); }
    for (let i = 1; i < pts.length - 1; i++) ctx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  }

  function eye(ctx, inner, outer, iris, blink, lid, U, down, smile) {
    const len = Math.hypot(outer.x - inner.x, outer.y - inner.y) || 1, ex = { x: (outer.x - inner.x) / len, y: (outer.y - inner.y) / len };
    const flip = ex.x * down.y - ex.y * down.x < 0 ? -1 : 1; // the two eyes are mirror images
    const cx = (inner.x + outer.x) / 2 + down.x * U * .012, cy = (inner.y + outer.y) / 2 + down.y * U * .012;
    const open = Math.min(clamp((.74 - blink) / .4), clamp((lid - .22) / .55)), w = len * .5 * 1.24, h = U * .084 * (.35 + .65 * open);
    ctx.save(); ctx.transform(ex.x, ex.y, -ex.y * flip, ex.x * flip, cx, cy); // x goes to the outer corner, y goes down the face
    const ink = U * .02;
    if (open < .16) { /* shut: a soft arc, turned up when smiling */
      const up = smile > .4 ? -1 : 1; ctx.strokeStyle = INK; ctx.lineWidth = ink * 1.15; ctx.beginPath(); ctx.moveTo(-w * .9, up > 0 ? 0 : U * .02); ctx.quadraticCurveTo(0, up * U * .055, w * .95, up > 0 ? -U * .005 : U * .015); ctx.stroke();
      ctx.lineWidth = ink * .6; ctx.beginPath(); ctx.moveTo(w * .8, up * U * .012); ctx.lineTo(w * 1.18, up * U * .012 - U * .02); ctx.stroke(); ctx.restore(); return;
    }
    const white = () => { ctx.beginPath(); ctx.moveTo(-w * .98, h * .3); ctx.bezierCurveTo(-w * .78, -h * .95, w * .25, -h * 1.45, w, -h * .22); ctx.bezierCurveTo(w * .9, h * .72, w * .2, h * 1.02, -w * .3, h * .98); ctx.bezierCurveTo(-w * .7, h * .92, -w * .9, h * .6, -w * .98, h * .3); };
    ctx.save(); white(); ctx.fillStyle = '#fffdfb'; ctx.fill(); ctx.clip();
    /* the iris looks where you look */
    const gaze = clamp(((iris.x - cx) * ex.x + (iris.y - cy) * ex.y) / len * 2.1, -.42, .42), turn = clamp(len / (U * .215), .55, 1.06);
    const drop = clamp(((iris.x - cx) * down.x + (iris.y - cy) * down.y) / len * 1.6 + .06, -.16, .3);
    const rx = U * .066 * turn, ry = U * .088, ix = gaze * w, iy = -h * .06 + drop * h, [dark, light] = EYES[SET.eyes] || EYES.brown;
    let g = ctx.createLinearGradient(0, iy - ry, 0, iy + ry); g.addColorStop(0, '#1b0b10'); g.addColorStop(.36, dark); g.addColorStop(1, light);
    const oval = (x, y, a, b) => { ctx.beginPath(); ctx.ellipse(x, y, a, b, 0, 0, 7); };
    oval(ix, iy, rx, ry); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#1b0b10'; ctx.lineWidth = U * .008; ctx.stroke();
    ctx.globalAlpha = .55; ctx.fillStyle = '#fff'; oval(ix, iy + ry * .62, rx * .62, ry * .2); ctx.fill(); ctx.globalAlpha = 1;
    oval(ix, iy + ry * .04, rx * .42, ry * .46); ctx.fillStyle = '#12060a'; ctx.fill();
    g = ctx.createLinearGradient(0, -h * 1.2, 0, -h * .1); g.addColorStop(0, 'rgba(60,40,80,.62)'); g.addColorStop(1, 'rgba(60,40,80,0)'); ctx.fillStyle = g; ctx.fillRect(-w * 1.2, -h * 1.4, w * 2.4, h * 1.4);
    ctx.fillStyle = '#fff'; const lit = CAM.mirror ? flip : -flip; oval(ix + lit * rx * .34, iy - ry * .36, rx * .32, ry * .22); ctx.fill(); oval(ix - lit * rx * .36, iy + ry * .34, rx * .15, ry * .11); ctx.fill();
    ctx.restore();
    /* upper lashes: thick, longer at the outer corner */
    ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-w * 1.02, h * .34); ctx.bezierCurveTo(-w * .8, -h * 1.02, w * .25, -h * 1.52, w * 1.03, -h * .2); ctx.lineTo(w * 1.3, -h * .22 - U * .026); ctx.lineTo(w * 1.1, -h * .3 - U * .02); ctx.lineTo(w * 1.2, -h * .5 - U * .034); ctx.bezierCurveTo(w * .6, -h * 1.5 - ink * 1.1, -w * .74, -h * 1.12 - ink * .8, -w * 1.02, h * .34); ctx.fill();
    ctx.strokeStyle = 'rgba(70,30,34,.55)'; ctx.lineWidth = U * .006; ctx.beginPath(); ctx.moveTo(-w * .6, -h * 1.12 - U * .032); ctx.quadraticCurveTo(w * .25, -h * 1.45 - U * .04, w * .98, -h * .68 - U * .042); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = U * .008; ctx.beginPath(); ctx.moveTo(w * .98, -h * .06); ctx.quadraticCurveTo(w * .82, h * .78, w * .25, h * .98); ctx.stroke();
    ctx.restore();
  }

  function brow(ctx, p, U, down) {
    const thick = [.006, .017, .021, .021, .015], up = p.map(q => ({ x: q.x - down.x * U * .016, y: q.y - down.y * U * .016 }));
    ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(up[0].x, up[0].y);
    for (let i = 1; i < 5; i++) ctx.lineTo(up[i].x, up[i].y); for (let i = 4; i >= 0; i--) ctx.lineTo(up[i].x + down.x * U * thick[i], up[i].y + down.y * U * thick[i]);
    ctx.closePath(); ctx.fill();
  }

  function mouth(ctx, P, D, U, down, smile) {
    const a = P(78), b = P(308), up = P(13), low = P(14), gap = D(up, low) / U, mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    if (gap < .022) {
      const c = { x: (up.x + low.x) / 2 + down.x * U * (.004 + smile * .02), y: (up.y + low.y) / 2 + down.y * U * (.004 + smile * .02) }, k = .82, l = { x: mid.x + (a.x - mid.x) * k, y: mid.y + (a.y - mid.y) * k }, r = { x: mid.x + (b.x - mid.x) * k, y: mid.y + (b.y - mid.y) * k };
      ctx.strokeStyle = '#7c2a2e'; ctx.lineWidth = U * .012; ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.quadraticCurveTo(c.x * 2 - mid.x, c.y * 2 - mid.y, r.x, r.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(150,62,54,.4)'; ctx.lineWidth = U * .008; ctx.beginPath(); ctx.moveTo(c.x - U * .03, c.y + down.y * U * .05); ctx.quadraticCurveTo(c.x + down.x * U * .058, c.y + down.y * U * .058, c.x + U * .03, c.y + down.y * U * .05); ctx.stroke(); return;
    }
    const grow = q => ({ x: mid.x + (q.x - mid.x) * 1.04, y: mid.y + (q.y - mid.y) * 1.1 }), path = () => { const q = [...LIP_UP, ...LIP_LOW].map(P).map(grow); ctx.beginPath(); q.forEach((o, i) => { const n = q[(i + 1) % q.length]; i ? ctx.quadraticCurveTo(o.x, o.y, (o.x + n.x) / 2, (o.y + n.y) / 2) : ctx.moveTo((o.x + n.x) / 2, (o.y + n.y) / 2); }); ctx.closePath(); };
    ctx.save(); path(); ctx.fillStyle = '#7a1622'; ctx.fill(); ctx.clip();
    const wide = D(a, b), g = D(up, low); ctx.translate(mid.x, mid.y); ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x) + (b.x < a.x ? Math.PI : 0));
    const at = q => ({ y: (q.x - mid.x) * down.x + (q.y - mid.y) * down.y }); const uy = at(up).y, ly = at(low).y;
    ctx.fillStyle = '#f07a80'; ctx.beginPath(); ctx.ellipse(0, ly + g * .1, wide * .34, g * .52, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fffaf6'; ctx.fillRect(-wide * .4, uy - g * .8, wide * .8, g * .8 + Math.min(g * .26, U * .022)); ctx.restore();
    path(); ctx.strokeStyle = '#551820'; ctx.lineWidth = U * .01; ctx.stroke();
  }

  /* ---------- the window between your fingers ---------- */
  const win = { p: null, seen: 0, grow: 0 };
  function windowShape(now) {
    if (CAM.hands.length >= 2 && Math.min(...CAM.hands.map(l => l.age)) < 160) { // one hand may be lost for a moment, not both
      const h = CAM.hands.slice(0, 2).map(l => ({ i: toPx(l[8]), t: toPx(l[4]), x: toPx(l[9]).x })).sort((a, b) => a.x - b.x), next = [h[0].i, h[1].i, h[1].t, h[0].t];
      win.p = win.p && now - win.seen < 400 ? win.p.map((o, k) => { const a = clamp(.75 + Math.hypot(next[k].x - o.x, next[k].y - o.y) / 40); return { x: o.x + (next[k].x - o.x) * a, y: o.y + (next[k].y - o.y) * a }; }) : next;
      win.seen = now;
    }
    const on = now - win.seen < 280; win.grow = clamp(win.grow + (on ? .16 : -.14)); if (!win.p || win.grow <= 0) { win.p = null; return null; }
    const c = win.p.reduce((s, q) => ({ x: s.x + q.x / 4, y: s.y + q.y / 4 }), { x: 0, y: 0 }), e = 1 - (1 - win.grow) ** 3;
    return win.p.map(q => ({ x: c.x + (q.x - c.x) * e, y: c.y + (q.y - c.y) * e }));
  }

  let everFramed = false;
  function frame(ctx, o) {
    const { cw, ch, vid, live, now } = o;
    if (!live) { const g = ctx.createLinearGradient(0, 0, cw, ch); g.addColorStop(0, '#2a1c33'); g.addColorStop(1, '#101526'); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch); return; }
    K.drawVideo(ctx, cw, vid);
    const shape = SET.whole ? null : windowShape(now); if (shape && win.grow === 1) everFramed = true;
    K.hint(SET.whole ? (CAM.faces.length || SET.look === 'heat' || K.AI.loading ? '' : 'Look at the camera') : shape || everFramed ? '' : 'Make an L shape with each hand, like holding a picture frame');
    if (!SET.whole && !shape) return;
    if (!fx.ok()) { K.hint('This browser cannot draw the effect'); return; }
    if (!['paint', 'blur', 'copy', SET.look].map(fx.ready).every(Boolean)) return; // still being prepared
    const heat = SET.look === 'heat', art = heat ? fx.heat(vid) : (() => { const s = masks(vid); return fx.anime(vid, mask, s); })();
    ctx.save();
    if (shape) { ctx.beginPath(); shape.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.clip('evenodd'); }
    K.drawVideo(ctx, cw, art); if (!heat) for (const f of CAM.faces) drawFace(ctx, f);
    ctx.restore();
  }

  const pick = (key, val, text) => `<button type="button" class="chip${SET[key] === val ? ' on' : ''}" aria-pressed="${SET[key] === val}" data-face="${key}:${val}">${text}</button>`;
  const def = {
    tab: 'face', view: 'jutsu', effects: ['paint', 'blur', 'copy', 'anime', 'heat'], noCam: 'Anime Face needs a camera.',
    start: { title: 'Anime Face', text: 'Frame yourself with your fingers and see your anime self. Your video stays on this device.' },
    needs: () => SET.look === 'heat' ? ['hands'] : ['hands', 'faces'], uses: () => SET.look === 'heat' ? (SET.whole ? {} : { hands: 1 }) : { hands: SET.whole ? 3 : 1, faces: 1 }, hold: { hands: 600, faces: 450 }, still: true,
    status: () => SET.whole ? (CAM.faces.length > 1 ? CAM.faces.length + ' faces' : '') : `${CAM.hands.length}/2 hands`,
    dock: () => `<span class="cam-seg" role="group" aria-label="Look">${pick('look', 'anime', 'Anime')}${pick('look', 'heat', 'Heatmap')}</span><span class="cam-seg" role="group" aria-label="Where it shows">${pick('whole', false, 'Hand frame')}${pick('whole', true, 'Whole view')}</span>`,
    under: () => SET.look === 'anime' ? `<div class="cam-eyes" role="group" aria-label="Eye colour"><span class="mut">Eyes</span>${Object.entries(EYES).map(([k, c]) => `<button type="button" class="cam-dot" data-face="eyes:${k}" aria-pressed="${SET.eyes === k}" title="${k[0].toUpperCase() + k.slice(1)}" aria-label="${k} eyes" style="--c1:${c[0]};--c2:${c[1]}"></button>`).join('')}</div>` : '',
    bind(root) { root.querySelectorAll('[data-face]').forEach(b => b.addEventListener('click', () => { const [k, v] = b.dataset.face.split(':'); SET[k] = k === 'whole' ? v === 'true' : v; save(); win.p = null; win.grow = 0; if (CAM.on) K.need?.(def.needs()); K.update(); document.querySelector(`[data-face="${b.dataset.face}"]`)?.focus({ preventScroll: true }); })); },
    frame, stop() { win.p = null; win.grow = 0; K.hint(''); }
  };
  window.animeFacePage = () => K.render(def);
})();
