/* LockInLah - Anime Character tab of the Anime Cam page. You become a whole anime character that copies you: head, eyes, mouth, arms, fingers and legs.
   The characters and places are drawn in anime-cast.js. This file turns what the camera sees into their pose. */
(function () {
  const K = window.camKit, { CAM, FIT, toPx, fx } = K, KEY = 'amlq-anime-face', PI = Math.PI;
  const SET = Object.assign({ look: 'anime', place: 'whole', world: 'comet', who: 'f', size: 'full' }, (() => { try { const { look, place, world, who, size } = JSON.parse(localStorage.getItem(KEY)) || {}; return Object.fromEntries(Object.entries({ look, place, world, who, size }).filter(e => e[1])); } catch { return {}; } })());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(SET)); } catch {} };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

  /* the drawings are only fetched when this tab is opened */
  let cast = null, asked = false;
  function getCast() {
    if (window.animeCast) { cast = window.animeCast; if (!cast.WORLDS[SET.world]) SET.world = 'comet'; return; } if (asked) return; asked = true;
    const s = document.createElement('script'); s.src = './frontend/js/anime-cast.js?v=1'; s.onload = () => { getCast(); if (CAM.def === def) K.update(); }; s.onerror = () => { asked = false; s.remove(); }; document.head.append(s);
  }

  /* ---------- from the camera to a pose ---------- */
  function readFace(f) {
    const P = i => toPx(f.lm[i]), top = P(10), chin = P(152), eyeA = mid(P(33), P(133)), eyeB = mid(P(263), P(362)), first = eyeA.x < eyeB.x, [l, r] = first ? [eyeA, eyeB] : [eyeB, eyeA], U = Math.max(dist(top, chin) * .8, dist(P(234), P(454)));
    const lean = Math.atan2(r.y - l.y, r.x - l.x), up = Math.atan2(chin.y - top.y, chin.x - top.x) - PI / 2, a = Math.abs(lean - up) < .5 ? lean * .5 + up * .5 : up, ex = { x: Math.cos(a), y: Math.sin(a) }, to = (p, o) => ({ x: ((p.x - o.x) * ex.x + (p.y - o.y) * ex.y) / U, y: ((p.x - o.x) * -ex.y + (p.y - o.y) * ex.x) / U });
    const cheek = mid(P(234), P(454)), nose = to(P(1), cheek), lids = (a1, b1, c, d) => dist(P(a1), P(b1)) / Math.max(1, dist(P(c), P(d))), b = f.bs;
    f.wide ??= [.2, .2]; const eo = [lids(159, 145, 33, 133), lids(386, 374, 263, 362)].map((v, i) => { f.wide[i] = Math.max(f.wide[i] * .9995, Math.min(v, .42)); return v / f.wide[i]; });
    const open = (blink, lid) => Math.min(clamp((.74 - (blink || 0)) / .4), clamp((lid - .22) / .55)), oa = open(b.eyeBlinkRight, eo[0]), ob = open(b.eyeBlinkLeft, eo[1]), la = to(P(468), eyeA), lb = to(P(473), eyeB);
    return { x: cheek.x, y: cheek.y, chin, U, a, turn: clamp(nose.x * 1.9, -.75, .75), nod: clamp((nose.y - .1) * 4, -1, 1), ol: first ? oa : ob, or: first ? ob : oa, gx: clamp((la.x + lb.x) / 2 * 11, -1, 1), gy: clamp((la.y + lb.y) / 2 * 9, -.6, .8), smile: ((b.mouthSmileLeft || 0) + (b.mouthSmileRight || 0)) / 2, gap: dist(P(13), P(14)) / U, mw: dist(P(78), P(308)) / U, brow: clamp((to(mid(P(105), P(334)), mid(l, r)).y + .2) * -6, -.5, 1) };
  }
  const sure = v => clamp((v - .4) / .3);
  /* the smoothed pose. Angles go the short way round */
  const now0 = { t: 0 }; let me = null, seenAt = 0, swayV = 0, sway = 0, lastX = 0, trails = [[], []];
  const near = (o, n, k) => o + (n - o) * k, turnTo = (o, n, k) => o + Math.atan2(Math.sin(n - o), Math.cos(n - o)) * k;
  function follow(t, cw, ch, look) {
    const dt = clamp(t - now0.t, .001, .1); now0.t = t; const k = s => 1 - Math.exp(-dt / s);
    me ||= { ...cast.rest(), cx: cw / 2, cy: 0, sw: cw * .2, on: 0, armOn: [0, 0], legOn: 0, drop: 0 };
    const body = look && CAM.bodies[0], face = look && CAM.faces[0], idle = Math.sin(t * 1.1) * .02, F = face && readFace(face);
    let want = null;
    if (body) {
      const P = i => toPx(body.lm[i]), V = i => sure(body.bs['v' + i] || 0) * (body.lm[i].x > -.04 && body.lm[i].x < 1.04 && body.lm[i].y < 1.04 && body.lm[i].y > -.06 ? 1 : 0), flip = P(11).x > P(12).x, S = flip ? [[12, 14, 16, 24, 26, 28], [11, 13, 15, 23, 25, 27]] : [[11, 13, 15, 23, 25, 27], [12, 14, 16, 24, 26, 28]];
      const a = P(S[0][0]), b = P(S[1][0]), n = mid(a, b), yaw = clamp((body.bs.yaw || 0) * (CAM.mirror ? 1 : -1), -.9, .9), sw = Math.max(dist(a, b) / Math.max(.55, Math.cos(yaw)), F ? F.U * 1.15 : 0, 8), hips = V(23) * V(24), h = mid(P(23), P(24));
      want = { x: n.x, y: n.y, sw, yaw, lean: hips > .5 ? clamp(Math.atan2(n.x - h.x, h.y - n.y), -.45, .45) : clamp(Math.atan2(b.y - a.y, b.x - a.x) * .5, -.25, .25), arms: S.map(s => ({ s: P(s[0]), e: P(s[1]), w: P(s[2]), on: V(s[0]) * V(s[1]), on2: V(s[1]) * V(s[2]) })), legs: S.map(s => ({ h: P(s[3]), k: P(s[4]), a: P(s[5]), on: V(s[3]) * V(s[4]), on2: V(s[4]) * V(s[5]) })) };
    } else if (F) want = { x: F.chin.x, y: F.chin.y + F.U * .45, sw: F.U * 1.9, yaw: 0, lean: F.a * .3, arms: null, legs: null };
    if (want) seenAt = t; const lost = t - seenAt > .6;
    if (want) { const q = k(.05); me.cx = near(me.cx, want.x, q); me.cy = near(me.cy, want.y, q); me.sw = near(me.sw, want.sw, k(.14)); me.yaw = near(me.yaw, want.yaw, k(.12)); me.lean = near(me.lean, want.lean + idle * .5, k(.1)); }
    else if (lost) { me.lean = near(me.lean, idle, k(.4)); me.yaw = near(me.yaw, 0, k(.4)); me.cx = near(me.cx, cw / 2, k(.5)); }
    /* arms: seen ones copy you, the others hang down. With no one there, one hand waves */
    const R0 = cast.rest(), hello = lost && !CAM.on; me.lift = 0;
    me.arms.forEach((m, i) => {
      const e = i ? 1 : -1, w = want?.arms?.[i]; let ta = R0.arms[i].a - e * idle, tb = R0.arms[i].b - e * idle * 1.5, fa = 1, fb = 1, q = k(.25);
      if (hello && i) { ta = -.15; tb = -1.35 + Math.sin(t * 5) * .28; q = k(.12); }
      if (w && w.on > .3) { ta = Math.atan2(w.e.y - w.s.y, w.e.x - w.s.x); fa = clamp(dist(w.s, w.e) / (me.sw * .86), .45, 1); if (w.on2 > .3) { tb = Math.atan2(w.w.y - w.e.y, w.w.x - w.e.x); fb = clamp(dist(w.e, w.w) / (me.sw * .74), .45, 1); } else tb = ta + (tb - ta) * .5; q = k(.045); }
      m.a = turnTo(m.a, ta, q); m.b = turnTo(m.b, tb, q); m.fa = near(m.fa, fa, k(.09)); m.fb = near(m.fb, fb, k(.09)); m.hand = null;
      if (w && w.on2 > .2) { let best = null, far = me.sw * .55; for (const lm of CAM.hands) { const d = dist(toPx(lm[0]), w.w); if (d < far) { far = d; best = lm; } } if (best) { const o = toPx(best[0]), kn = toPx(best[9]), side = Math.max(dist(toPx(best[5]), toPx(best[17])) * 1.55, dist(o, kn), 4); m.hand = best.map(p => { const z = toPx(p); return { x: (z.x - o.x) / side * .345, y: (z.y - o.y) / side * .345 }; }); } }
    });
    me.legs.forEach((m, i) => { const w = want?.legs?.[i], e = i ? 1 : -1; let ta = R0.legs[i].a - me.lean * .15, tb = R0.legs[i].b + me.lean * .1, q = k(.25); if (w && w.on > .4) { ta = clamp(Math.atan2(w.k.y - w.h.y, w.k.x - w.h.x), -.3, PI + .3); if (w.on2 > .4) tb = clamp(Math.atan2(w.a.y - w.k.y, w.a.x - w.k.x), .2, PI - .2); q = k(.06); } m.a = turnTo(m.a, ta, q); m.b = turnTo(m.b, tb, q); });
    const H = me.head, E = me.face; if (F) { for (const [o, n, s] of [['a', clamp(F.a, -.6, .6), .06], ['turn', F.turn, .06], ['nod', F.nod, .08]]) H[o] = near(H[o], n, k(s)); for (const [n, s] of [['ol', .03], ['or', .03], ['gx', .06], ['gy', .06], ['smile', .07], ['gap', .035], ['mw', .05], ['brow', .09]]) E[n] = near(E[n], F[n], k(s)); }
    else { const blink = t % 3.7 < .13 ? 0 : 1; for (const [o, n] of [['a', want ? me.lean * .4 : idle], ['turn', Math.sin(t * .5) * .18], ['nod', 0]]) H[o] = near(H[o], n, k(.3)); E.ol = near(E.ol, blink, k(.03)); E.or = near(E.or, blink, k(.03)); E.gx = E.gy = 0; E.gap = near(E.gap, hello ? .06 : 0, k(.1)); E.smile = near(E.smile, .55, k(.2)); E.brow = near(E.brow, 0, k(.2)); }
    /* clothes lag behind when you move */
    const vx = (me.cx - lastX) / Math.max(40, me.sw) / dt; lastX = me.cx; swayV += (-clamp(vx, -4, 4) * .09 - sway) * dt * 60 * .06; swayV *= .86; sway += swayV * dt * 60; me.sway = clamp(sway, -.35, .35); me.lost = lost;
    return me;
  }

  /* a ribbon of light behind a quick hand */
  function ribbons(ctx, hands, H, t, colour) {
    hands.forEach((p, i) => {
      const l = trails[i]; l.push({ ...p, t }); while (l.length && t - l[0].t > .28) l.shift(); if (l.length < 4) return; let long = 0; for (let n = 1; n < l.length; n++) long += dist(l[n], l[n - 1]); if (long < H * 1.1 || long > H * 14) return;
      const a = clamp((long / H - 1.1) / 1.6); ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
      for (const [w, c, o] of [[.3, colour, .35], [.17, colour, .8], [.06, '#fff', .95]]) for (let n = 1; n < l.length; n++) { ctx.globalAlpha = a * o * (n / l.length); ctx.strokeStyle = c; ctx.lineWidth = H * w * (n / l.length); ctx.beginPath(); ctx.moveTo(l[n - 1].x, l[n - 1].y); ctx.lineTo(l[n].x, l[n].y); ctx.stroke(); }
      ctx.restore();
    });
  }

  /* how much of the picture the buttons cover at the bottom: the ground is lifted by that, so the feet stay in view */
  let room = 0, roomAt = 0;
  function lift() { const now = performance.now(); if (now - roomAt > 400) { roomAt = now; const d = document.getElementById('cam-dock'), s = d?.closest('.cam-stage'); room = s?.clientHeight ? Math.min(.3, (d.offsetHeight + 6) / s.clientHeight) : 0; } return room; }
  function paintWorld(ctx, cw, ch, t, live, still) {
    const w = SET.world, full = SET.size === 'full' && SET.place === 'whole'; pic = cast.scene(w, cw, ch), up = full ? Math.round(ch * lift()) : 0; ctx.drawImage(pic, 0, -up); if (up) ctx.drawImage(pic, 0, ch - 2, cw, 2, 0, ch - up - 1, cw, up + 1);
    const p = follow(t, cw, ch, live); let H;
    if (full) { /* the whole character stands on the ground, at one size, and steps sideways with you */
      const foot = Math.max(...p.legs.map(l => Math.sin(l.a) * 1.52 + Math.sin(l.b) * 1.5)) + 1.94 + .26; H = Math.min((ch * .955 - up) * .93 / 6.75, cw / 5.2); p.drop = p.drop ? near(p.drop, foot, .3) : foot;
      p.x = cw / 2 + clamp((p.cx - cw / 2) * .75, -cw / 2 + H * 1.3, cw / 2 - H * 1.3); p.y = ch * .955 - up - p.drop * H; p.H = H;
      ctx.fillStyle = 'rgba(8,8,30,.32)'; ctx.beginPath(); ctx.ellipse(p.x - Math.sin(p.lean) * H * 1.7, ch * .955 - up, H * .95, H * .13, 0, 0, 7); ctx.fill();
    } else if (live && !p.lost) { H = p.sw / (SET.who === 'f' ? .92 : 1.12); p.H = H; p.x = p.cx; p.y = p.cy - H * .12; } else { H = ch * .3; p.H = near(p.H || H, H, .1); p.x = p.cx; p.y = ch * .55; }
    const out = cast.draw(ctx, w + '-' + SET.who, p, t); if (live && out) ribbons(ctx, out.hands, p.H, t, cast.WORLDS[w].trail); if (!still) cast.air(ctx, w, cw, ch, t);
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
    const { cw, ch, vid, live, now, t } = o, heat = SET.look === 'heat', whole = SET.place === 'whole';
    if (!live) { if (cast) { ctx.save(); paintWorld(ctx, cw, ch, t, false); ctx.restore(); } else { ctx.fillStyle = '#151a30'; ctx.fillRect(0, 0, cw, ch); } return; }
    const shape = whole ? null : windowShape(now); if (shape && win.grow === 1) everFramed = true;
    const busy = K.AI.loading || !cast && !heat;
    K.hint(whole ? (heat || busy || CAM.bodies.length || CAM.faces.length ? '' : 'Step into the picture') : shape || everFramed ? '' : 'Make an L shape with each hand, like holding a picture frame');
    if (!whole || heat || !cast) K.drawVideo(ctx, cw, vid);
    if (!whole && !shape || !heat && !cast) return;
    if (heat && !fx.ok()) { K.hint('This browser cannot draw the effect'); return; }
    if (heat && !['paint', 'blur', 'copy', 'heat'].map(fx.ready).every(Boolean)) return; // still being prepared
    ctx.save();
    if (shape) { ctx.beginPath(); shape.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.clip('evenodd'); }
    if (heat) K.drawVideo(ctx, cw, fx.heat(vid)); else paintWorld(ctx, cw, ch, t, true);
    ctx.restore();
  }

  const pick = (key, val, text) => `<button type="button" class="chip${SET[key] === val ? ' on' : ''}" aria-pressed="${SET[key] === val}" data-face="${key}:${val}">${text}</button>`;
  const def = {
    tab: 'face', view: 'jutsu', effects: ['paint', 'blur', 'copy', 'heat'], noCam: 'The anime character needs a camera to copy you.', demo: () => false,
    start: { title: 'Anime Character', text: 'Your character copies how you move. Your video stays on this device.' },
    needs: () => SET.look === 'heat' ? ['hands'] : ['body', 'faces', 'hands'], uses: () => SET.look === 'heat' ? (SET.place === 'whole' ? {} : { hands: 1 }) : { body: 1, faces: 2, hands: SET.place === 'whole' ? 2 : 1 }, hold: { hands: 350, faces: 500, body: 400 },
    status: () => SET.look === 'heat' ? '' : CAM.bodies.length ? 'Following you' : '',
    dock: () => `<span class="cam-seg" role="group" aria-label="Look">${pick('look', 'anime', 'Character')}${pick('look', 'heat', 'Heatmap')}</span><span class="cam-seg" role="group" aria-label="Where it shows">${pick('place', 'whole', 'Whole view')}${pick('place', 'frame', 'Hand frame')}</span>`,
    under: () => SET.look !== 'anime' ? '' : `<div class="cam-cast"><div class="project-strip" role="group" aria-label="World">${Object.entries(cast?.WORLDS || {}).map(([k, w]) => pick('world', k, w.name)).join('')}</div>
      <div class="cam-cast-row"><span class="cam-seg" role="group" aria-label="Character">${pick('who', 'f', 'Female')}${pick('who', 'm', 'Male')}</span>${SET.place === 'whole' ? `<span class="cam-seg" role="group" aria-label="Size">${pick('size', 'full', 'Full body')}${pick('size', 'close', 'Close up')}</span>` : ''}</div><p class="mut">Our own characters, drawn in the mood of each anime.</p></div>`,
    bind(root) { root.querySelectorAll('[data-face]').forEach(b => b.addEventListener('click', () => { const [k, v] = b.dataset.face.split(':'); SET[k] = v; save(); win.p = null; win.grow = 0; if (me) me.drop = 0; if (CAM.on) K.need?.(def.needs()); K.update(); document.querySelector(`[data-face="${b.dataset.face}"]`)?.focus({ preventScroll: true }); })); },
    frame, stop() { win.p = null; win.grow = 0; me = null; trails = [[], []]; K.hint(''); }
  };
  window.animeFacePage = () => { getCast(); K.render(def); };
})();
