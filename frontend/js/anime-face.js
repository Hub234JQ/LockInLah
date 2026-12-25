/* LockInLah - Anime Face tab of the Anime Cam page. Hold up two hands like a picture frame: inside it you are an anime character.
   The colours come from camera-kit effects; the eyes, brows, nose and mouth are one flat 2D design drawn here, placed by where your real face is. */
(function () {
  const K = window.camKit, { CAM, FIT, toPx, fx } = K, KEY = 'amlq-anime-face';
  const EYES = { brown: ['#5b1f16', '#d9683a'], blue: ['#12306f', '#58b4f5'], green: ['#0f4a33', '#6fd08a'], violet: ['#3a1766', '#b98af2'] };
  const SET = Object.assign({ look: 'anime', whole: matchMedia('(pointer:coarse)').matches, eyes: 'brown' }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(SET)); } catch {} };

  const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
  const MID = [70, 63, 105, 66, 9, 296, 334, 293, 300, 265, 340, 352, 411, 434, 432, 422, 424, 418, 421, 200, 201, 194, 204, 202, 212, 214, 187, 123, 111, 35];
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
      first ||= f; shape(f.line, [...f.line.keys()], '#f00'); shape(lm, MID, '#0f0', tall * .035 / h); shape(f.line, [...Array(21).keys()], '#0f0'); // the lower face is always skin, even in shadow
      blob((lm[152].x) * w, lm[152].y * h, tall * .75);
    }
    for (const hand of CAM.hands) { const r = Math.hypot((hand[0].x - hand[12].x) * w, (hand[0].y - hand[12].y) * h); blob(hand[9].x * w, hand[9].y * h, Math.max(24, r * 1.3)); }
    if (!first) return null;
    const rgb = t => `rgb(${t.map(Math.round).join()})`; s.fillStyle = rgb(first.tone); s.fillRect(0, 0, skin.width, skin.height);
    for (const f of CAM.faces) if (f !== first && f.tone) { const c = f.lm[1], r = Math.abs(f.lm[10].y - f.lm[152].y) * skin.height * 1.1; s.fillStyle = rgb(f.tone); s.beginPath(); s.arc(c.x * skin.width, c.y * skin.height, r, 0, 7); s.fill(); }
    return skin;
  }

  /* ---------- drawing one anime face ----------
     Flat 2D on purpose. The real points only say where the head is, how big, how tilted, how far it turns, and what the eyes and mouth are doing.
     Every shape is then drawn from one fixed anime design, so nothing bends, slides or wobbles with single points. */
  function pose(f) {
    const P = i => toPx(f.lm[i]), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const top = P(10), chin = P(152), eyeA = mid(P(33), P(133)), eyeB = mid(P(263), P(362)), [l, r] = eyeA.x < eyeB.x ? [eyeA, eyeB] : [eyeB, eyeA], tall = D(top, chin), U = Math.max(tall * .8, D(P(234), P(454)));
    const lean = Math.atan2(r.y - l.y, r.x - l.x), up = Math.atan2(chin.y - top.y, chin.x - top.x) - Math.PI / 2, a = Math.abs(lean - up) < .5 ? lean * .5 + up * .5 : up, ex = { x: Math.cos(a), y: Math.sin(a) }, ey = { x: -ex.y, y: ex.x };
    const mouth = mid(P(13), P(14)), eyes = mid(l, r), to = (p, o) => ({ x: ((p.x - o.x) * ex.x + (p.y - o.y) * ex.y) / U, y: ((p.x - o.x) * ey.x + (p.y - o.y) * ey.y) / U });
    const sides = [P(234), P(454)], cheek = mid(sides[0], sides[1]), turn = clamp(to(P(1), cheek).x * 1.9, -.75, .75), centre = { x: eyes.x, y: eyes.y };
    const lids = (a1, b1, c, d) => D(P(a1), P(b1)) / Math.max(1, D(P(c), P(d))), first = eyeA.x < eyeB.x;
    f.wide ??= [.2, .2]; const eo = [lids(159, 145, 33, 133), lids(386, 374, 263, 362)].map((v, i) => { f.wide[i] = Math.max(f.wide[i] * .9995, Math.min(v, .42)); return v / f.wide[i]; });
    const b = f.bs, open = (blink, lid) => Math.min(clamp((.74 - (blink || 0)) / .4), clamp((lid - .22) / .55)), oa = open(b.eyeBlinkRight, eo[0]), ob = open(b.eyeBlinkLeft, eo[1]);
    const look = (iris, eye) => { const v = to(P(iris), eye); return v; }, la = look(468, eyeA), lb = look(473, eyeB);
    const next = { cx: centre.x, cy: centre.y, U, a, turn, ol: first ? oa : ob, or: first ? ob : oa, gx: clamp((la.x + lb.x) / 2 * 11, -1, 1), gy: clamp((la.y + lb.y) / 2 * 9, -.6, .8), smile: ((b.mouthSmileLeft || 0) + (b.mouthSmileRight || 0)) / 2, gap: D(P(13), P(14)) / U, mw: D(P(78), P(308)) / U, my: to(mouth, centre).y, brow: (b.browInnerUp || 0) - ((b.browDownLeft || 0) + (b.browDownRight || 0)) / 2 };
    /* size, tilt and turn change slowly, so they are steadied hard. Place, eyes and mouth stay quick */
    const o = f.pose, keep = { U: .25, a: .35, turn: .25, my: .25, brow: .3, smile: .35, gx: .4, gy: .4, mw: .4, gap: .6, ol: .7, or: .7, cx: .75, cy: .75 };
    if (o && Math.hypot(o.cx - next.cx, o.cy - next.cy) < U) for (const k in keep) { let q = keep[k]; if (k === 'cx' || k === 'cy') q = clamp(q + Math.hypot(o.cx - next.cx, o.cy - next.cy) / U * 2); next[k] = o[k] + (next[k] - o[k]) * q; }
    return f.pose = next;
  }
  /* the edge of the face as one smooth line: distances from the middle in 40 directions, evened out twice. In video pixels, so the skin colour fills exactly the same shape */
  function outline(f, vw, vh) {
    const at = q => ({ x: q.x * vw, y: q.y * vh }), pts = OVAL.map(i => at(f.lm[i])), c = pts.reduce((s, q) => ({ x: s.x + q.x / pts.length, y: s.y + q.y / pts.length }), { x: 0, y: 0 }), N = 40, d = [];
    const lean = Math.atan2(pts[18].y - pts[0].y, pts[18].x - pts[0].x) - Math.PI / 2;
    for (let i = 0; i < N; i++) {
      const t = i / N * Math.PI * 2 + lean, dx = Math.cos(t), dy = Math.sin(t); let far = 0;
      for (let k = 0; k < pts.length; k++) { const A = pts[k], B = pts[(k + 1) % pts.length], ax = A.x - c.x, ay = A.y - c.y, bx = B.x - A.x, by = B.y - A.y, det = dx * by - dy * bx; if (Math.abs(det) < 1e-6) continue; const s = (ax * by - ay * bx) / det, u = (ax * dy - ay * dx) / det; if (s > 0 && u >= 0 && u <= 1) far = Math.max(far, s); }
      d.push(far);
    }
    /* on a turned head the nose or cheek is the real edge, not the far ear */
    for (let k = 0; k < 468; k += 2) { const q = at(f.lm[k]), x = q.x - c.x, y = q.y - c.y, i = Math.round(((Math.atan2(y, x) - lean) / (Math.PI * 2) + 2) * N) % N; d[i] = Math.max(d[i], Math.hypot(x, y)); }
    for (let r = 0; r < 3; r++) { const w = d.slice(); for (let i = 0; i < N; i++) d[i] = w[i] * .5 + (w[(i + 1) % N] + w[(i + N - 1) % N]) * .25; }
    const old = f.edge; f.edge = old ? d.map((v, i) => old[i] + (v - old[i]) * .45) : d;
    f.line = f.edge.map((v, i) => { const t = i / N * Math.PI * 2 + lean; return { x: (c.x + Math.cos(t) * v) / vw, y: (c.y + Math.sin(t) * v) / vh }; });
  }
  function drawFace(ctx, f) {
    const p = pose(f), { U, smile } = p, edge = f.line.map(toPx);
    ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; ctx.globalAlpha = clamp((450 - (f.age || 0)) / 150);
    /* jaw line: from ear to ear, under the chin */
    ctx.strokeStyle = 'rgba(58,26,30,.78)'; ctx.lineWidth = U * .012; curve(ctx, edge.slice(0, 21)); ctx.stroke();

    /* from here everything is drawn on a flat card: x across the face, y down it, 1 = one face width */
    ctx.translate(p.cx, p.cy); ctx.rotate(p.a); ctx.scale(U, U);
    const slide = p.turn * .1, near = s => 1 - clamp(p.turn * s, 0, .75) * .28; // the eye on the far side gets a little narrower
    for (const s of [-1, 1]) {
      const cx = s * .245 * near(s) + slide * .7, g = ctx.createRadialGradient(cx, .19, 0, cx, .19, .1), a = .2 + smile * .25;
      g.addColorStop(0, `rgba(240,92,92,${a})`); g.addColorStop(.6, `rgba(240,92,92,${a * .8})`); g.addColorStop(1, 'rgba(240,92,92,0)'); ctx.fillStyle = g; ctx.fillRect(cx - .1, .09, .2, .2);
      if (smile > .35) { ctx.strokeStyle = `rgba(205,70,70,${(smile - .3) * .8})`; ctx.lineWidth = .006; for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(cx + k * .026 + .008, .17); ctx.lineTo(cx + k * .026 - .008, .2); ctx.stroke(); } }
      ctx.save(); ctx.translate(s * .205 * near(s) + slide, .008); ctx.scale(s * near(s), 1); eye(ctx, s < 0 ? p.ol : p.or, p.gx * s, p.gy, smile, s); ctx.restore();
      ctx.save(); ctx.translate(s * .205 * near(s) + slide, -.158 - clamp(p.brow, -.4, 1) * .035); ctx.scale(s * near(s), 1); ctx.rotate(clamp(-p.brow, 0, .6) * .3 - clamp(p.brow, 0, 1) * .12); brow(ctx); ctx.restore();
    }
    /* nose: one small tick on the side you turn to */
    const side = p.turn < -.06 ? -1 : 1, ny = p.my * .56; ctx.fillStyle = 'rgba(150,62,54,.55)'; ctx.beginPath(); ctx.moveTo(slide * 1.5, ny - .028); ctx.quadraticCurveTo(slide * 1.5 + side * .026, ny + .006, slide * 1.5, ny + .02); ctx.quadraticCurveTo(slide * 1.5 + side * .006, ny, slide * 1.5, ny - .028); ctx.fill();
    ctx.translate(slide * 1.1, p.my); mouth(ctx, p);
    ctx.restore();
  }
  function curve(ctx, pts) {
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) ctx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  }

  /* one eye design, drawn for the right side of the picture and flipped for the left. x goes to the outer corner */
  function eye(ctx, open, gx, gy, smile, s) {
    const w = .128, h = .098 * (.4 + .6 * open), ink = .02;
    if (open < .16) { /* shut: a soft arc, turned up when smiling */
      const up = smile > .4 ? -1 : 1; ctx.strokeStyle = INK; ctx.lineWidth = ink * 1.15; ctx.beginPath(); ctx.moveTo(-w * .9, up > 0 ? .02 : .04); ctx.quadraticCurveTo(0, .02 + up * .055, w * .95, up > 0 ? .015 : .035); ctx.stroke();
      ctx.lineWidth = ink * .6; ctx.beginPath(); ctx.moveTo(w * .8, .02 + up * .012); ctx.lineTo(w * 1.18, up * .012); ctx.stroke(); return;
    }
    const white = () => { ctx.beginPath(); ctx.moveTo(-w * .9, h * .2); ctx.bezierCurveTo(-w * .78, -h * .85, w * .2, -h * 1.3, w, -h * .2); ctx.bezierCurveTo(w * .92, h * .7, w * .3, h * 1.02, -w * .2, h * .98); ctx.bezierCurveTo(-w * .66, h * .92, -w * .86, h * .6, -w * .9, h * .2); };
    ctx.save(); white(); ctx.fillStyle = '#fffdfb'; ctx.fill(); ctx.clip();
    const rx = .068, ry = .092, ix = gx * w * .3, iy = gy * .022, [dark, light] = EYES[SET.eyes] || EYES.brown, oval = (x, y, a, b) => { ctx.beginPath(); ctx.ellipse(x, y, a, b, 0, 0, 7); };
    /* flat colours in two steps, like a drawing, not a shiny ball */
    oval(ix, iy, rx, ry); ctx.fillStyle = dark; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = light; oval(ix, iy + ry * .92, rx * 1.15, ry * .82); ctx.fill(); ctx.restore();
    oval(ix, iy, rx, ry); ctx.strokeStyle = '#1b0b10'; ctx.lineWidth = .009; ctx.stroke();
    oval(ix, iy + ry * .02, rx * .4, ry * .42); ctx.fillStyle = '#12060a'; ctx.fill();
    ctx.fillStyle = 'rgba(60,40,80,.28)'; ctx.beginPath(); ctx.moveTo(-w * 1.2, -h * 1.5); ctx.lineTo(w * 1.2, -h * 1.5); ctx.lineTo(w * 1.2, -h * .1); ctx.quadraticCurveTo(w * .1, -h * .95, -w * 1.2, h * .1); ctx.fill(); // shadow of the upper lid
    ctx.fillStyle = '#fff'; oval(ix - s * rx * .34, iy - ry * .38, rx * .32, ry * .22); ctx.fill(); oval(ix + s * rx * .36, iy + ry * .4, rx * .15, ry * .11); ctx.fill();
    ctx.restore();
    /* upper lashes: thick, longer at the outer corner */
    ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-w * .98, h * .26); ctx.bezierCurveTo(-w * .8, -h * .92, w * .2, -h * 1.36, w * 1.03, -h * .18); ctx.lineTo(w * 1.3, -h * .22 - .024); ctx.lineTo(w * 1.1, -h * .3 - .018); ctx.lineTo(w * 1.18, -h * .48 - .03); ctx.bezierCurveTo(w * .6, -h * 1.34 - ink * 1.1, -w * .74, -h * 1.0 - ink * .8, -w * .98, h * .26); ctx.fill();
    ctx.strokeStyle = 'rgba(70,30,34,.55)'; ctx.lineWidth = .006; ctx.beginPath(); ctx.moveTo(-w * .6, -h * 1.0 - .034); ctx.quadraticCurveTo(w * .25, -h * 1.32 - .04, w * .98, -h * .62 - .042); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = .008; ctx.beginPath(); ctx.moveTo(w * .98, -h * .04); ctx.quadraticCurveTo(w * .84, h * .78, w * .25, h * .98); ctx.stroke();
  }
  function brow(ctx) { ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-.1, .014); ctx.quadraticCurveTo(.02, -.034, .138, .02); ctx.quadraticCurveTo(.03, -.006, -.096, .034); ctx.closePath(); ctx.fill(); }

  function mouth(ctx, p) {
    const up = clamp(p.smile * 1.3), g = p.gap;
    if (g < .025) { const w = .062 + up * .035, dip = .006 + up * .036; ctx.strokeStyle = '#7c2a2e'; ctx.lineWidth = .012; ctx.beginPath(); ctx.moveTo(-w, -dip * .5); ctx.quadraticCurveTo(0, dip * 1.5, w, -dip * .5); ctx.stroke(); return; }
    const w = clamp(p.mw * .42, .045, .12) + up * .02, h = clamp(g * 1.15, .035, .2), t = -h * .42;
    const path = () => { ctx.beginPath(); ctx.moveTo(-w, t); ctx.quadraticCurveTo(0, t - h * .14 + up * h * .2, w, t); ctx.bezierCurveTo(w * 1.02, t + h * .75, w * .55, t + h, 0, t + h); ctx.bezierCurveTo(-w * .55, t + h, -w * 1.02, t + h * .75, -w, t); };
    ctx.save(); path(); ctx.fillStyle = '#7a1622'; ctx.fill(); ctx.clip();
    ctx.fillStyle = '#f07a80'; ctx.beginPath(); ctx.ellipse(0, t + h * 1.02, w * .72, h * .36, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fffaf6'; ctx.fillRect(-w * .82, t - h * .3, w * 1.64, h * .3 + Math.min(h * .24, .022)); ctx.restore();
    path(); ctx.strokeStyle = '#551820'; ctx.lineWidth = .01; ctx.stroke();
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
    const heat = SET.look === 'heat', art = heat ? fx.heat(vid) : (() => { for (const f of CAM.faces) outline(f, vid.videoWidth, vid.videoHeight); const s = masks(vid); return fx.anime(vid, mask, s); })();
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
