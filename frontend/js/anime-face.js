/* LockInLah - Anime Character tab of the Anime Cam page. Your camera picture stays; your head becomes a real anime character's head
   that copies you: turning, nodding, blinking, where you look, eyebrows, smile and talking.
   The heads are the same drawings Revi uses (frontend/companion/, unchanged art, credits in its README.md). They are drawn there, in a locked frame. */
(function () {
  const K = window.camKit, { CAM, toPx, fx } = K, KEY = 'amlq-anime-face', PI = Math.PI;
  const CAST = [['sori', 'Sori', 'Jake-wide7god'], ['nukoruku', 'Nukoruku', 'Nukoruk7'], ['lana', 'LanA', 'aed312961-web']], ART = 'https://creativecommons.org/licenses/by-nc-nd/4.0/';
  const SET = Object.assign({ look: 'anime', place: 'whole', girl: 'sori', size: 100 }, (() => { try { const { look, place, girl, size } = JSON.parse(localStorage.getItem(KEY)) || {}; return Object.fromEntries(Object.entries({ look, place, girl, size: Math.max(80, Math.min(130, +size || 100)) }).filter(e => e[1])); } catch { return {}; } })());
  if (!CAST.some(c => c[0] === SET.girl)) SET.girl = 'sori';
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(SET)); } catch {} };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

  /* ---------- the drawn heads: one for you, one for a friend beside you ---------- */
  const heads = []; let broken = false;
  const idFor = n => CAST[(CAST.findIndex(c => c[0] === SET.girl) + n) % CAST.length][0];
  function head(n) {
    const id = idFor(n); let h = heads[n];
    if (!h) {
      const box = document.createElement('iframe'); box.className = 'cam-puppet'; box.title = ''; box.tabIndex = -1; box.setAttribute('aria-hidden', 'true');
      box.setAttribute('sandbox', 'allow-scripts'); box.referrerPolicy = 'no-referrer'; box.src = './frontend/companion/index.html?v=4';
      h = heads[n] = { box, id, img: null, spot: null, ready: false, sent: 0, last: 0, on: 0, m: null }; document.body.append(box);
    } else if (h.id !== id) { h.id = id; h.ready = false; h.sent = 0; tell(h, 'show', { id }); }
    return h;
  }
  const tell = (h, t, more) => { try { h.box.contentWindow?.postMessage({ t, ...more }, '*'); } catch {} };
  addEventListener('message', e => {
    if (e.data?.from !== 'revi-anime') return; const h = heads.find(x => x && x.box.contentWindow === e.source); if (!h) return;
    if (e.data.t === 'hello') tell(h, 'copy', { id: h.id, size: Math.min(innerWidth, innerHeight) < 700 ? 420 : 560 });
    else if (e.data.t === 'ready' && e.data.id === h.id) { h.next = e.data.spot; h.ready = true; h.sent = 0; }
    else if (e.data.t === 'pic') { h.sent = 0; if (e.data.img) { if (!h.ready) { e.data.img.close(); return; } h.img?.close(); h.img = e.data.img; h.spot = h.next; } }
    else if (e.data.t === 'fail') broken = true;
  });
  function closeHeads() { for (const h of heads) { h.img?.close(); h.box.remove(); } heads.length = 0; }

  /* ---------- from the camera to a face ---------- */
  function readFace(f) {
    const P = i => toPx(f.lm[i]), top = P(10), chin = P(152), eyeA = mid(P(33), P(133)), eyeB = mid(P(263), P(362)), first = eyeA.x < eyeB.x, [l, r] = first ? [eyeA, eyeB] : [eyeB, eyeA], b = f.bs, yaw = (b.yaw || 0) * (CAM.mirror ? -1 : 1), tip = b.pitch || 0;
    /* a camera above or below you makes you look tilted all the time: learn, slowly, what straight ahead looks like */
    f.flat = f.flat === undefined ? clamp(tip, -.35, .35) : clamp(f.flat + (tip - f.flat) * .002, -.35, .35); const pitch = tip - f.flat;
    /* the width of the head stays the same when it turns away */
    const U = Math.max(dist(top, chin) * .8 / Math.max(.8, Math.cos(pitch)), dist(P(234), P(454)) / Math.max(.6, Math.cos(yaw)));
    const lean = Math.atan2(r.y - l.y, r.x - l.x), up = Math.atan2(chin.y - top.y, chin.x - top.x) - PI / 2, a = Math.abs(lean - up) < .5 ? lean * .5 + up * .5 : up, ex = { x: Math.cos(a), y: Math.sin(a) }, to = (p, o) => ({ x: ((p.x - o.x) * ex.x + (p.y - o.y) * ex.y) / U, y: ((p.x - o.x) * -ex.y + (p.y - o.y) * ex.x) / U });
    const cheek = mid(P(234), P(454)), lids = (a1, b1, c, d) => dist(P(a1), P(b1)) / Math.max(1, dist(P(c), P(d)));
    f.wide ??= [.2, .2]; const eo = [lids(159, 145, 33, 133), lids(386, 374, 263, 362)].map((v, i) => { f.wide[i] = Math.max(f.wide[i] * .9995, Math.min(v, .42)); return v / f.wide[i]; });
    const open = (blink, lid) => Math.min(clamp((.74 - (blink || 0)) / .4), clamp((lid - .22) / .55)), oa = open(b.eyeBlinkRight, eo[0]), ob = open(b.eyeBlinkLeft, eo[1]), la = to(P(468), eyeA), lb = to(P(473), eyeB);
    return { x: cheek.x, y: cheek.y, chin, U, a, turn: clamp(yaw * 57.3, -60, 60), nod: clamp(pitch * 57.3, -45, 45), ol: first ? oa : ob, or: first ? ob : oa, gx: clamp((la.x + lb.x) / 2 * 11, -1, 1), gy: clamp((la.y + lb.y) / 2 * 9, -.6, .8), smile: ((b.mouthSmileLeft || 0) + (b.mouthSmileRight || 0)) / 2, gap: dist(P(13), P(14)) / U, mw: dist(P(78), P(308)) / U, brow: clamp((to(mid(P(105), P(334)), mid(l, r)).y + .2) * -6, -.5, 1) };
  }
  const near = (o, n, k) => o + (n - o) * k;
  const still = () => ({ x: 0, y: 0, U: 0, a: 0, turn: 0, nod: 0, ol: 1, or: 1, gx: 0, gy: 0, smile: .5, gap: 0, mw: .4, brow: 0, fun: 0, puck: 0 });
  /* small shakes are smoothed away; blinks and lips stay quick */
  const SOFT = { x: .025, y: .025, U: .1, a: .05, turn: .06, nod: .07, ol: .03, or: .03, gx: .06, gy: .06, smile: .07, gap: .03, mw: .05, brow: .08, fun: .05, puck: .05 };
  function pose(h, F, now, idle) {
    const m = h.m ||= { ...still(), fresh: true }, dt = clamp((now - (h.at || now)) / 1000, .001, .1); h.at = now;
    for (const k in SOFT) if (Number.isFinite(F[k])) m[k] = m.fresh ? F[k] : near(m[k], F[k], 1 - Math.exp(-dt / SOFT[k])); m.fresh = false;
    if (!h.ready || h.sent && now - h.sent < 700) return m;
    const smile = clamp(m.smile * 1.5), up = clamp(m.brow * 5, -1, 1), eye = v => clamp(v * 1.05);
    m.bx = Math.sign(m.turn) * clamp((Math.abs(m.turn) - 18) / 130, 0, .3); m.by = clamp(m.nod / 200, -.2, .2);
    tell(h, 'pose', { bend: [m.bx, m.by], dt: h.last ? (now - h.last) / 1000 : .03, p: {
      ParamAngleX: clamp(m.turn * 1.15, -30, 30), ParamAngleY: clamp(-m.nod * 1.2, -30, 30), ParamAngleZ: m.a * 57 * .25, ParamEyeLOpen: eye(m.or), ParamEyeROpen: eye(m.ol), ParamEyeLSmile: smile > .6 ? (smile - .6) * 1.6 : 0, ParamEyeRSmile: smile > .6 ? (smile - .6) * 1.6 : 0,
      ParamEyeBallX: clamp(m.gx, -1, 1), ParamEyeBallY: clamp(-m.gy, -1, 1), ParamBrowLY: up, ParamBrowRY: up, ParamMouthOpenY: clamp((m.gap - .012) * 6.5), ParamMouthForm: clamp(smile * 1.5 - .25 - m.puck, -1, 1), ParamMouthFunnel: clamp(m.fun), ParamMouthPucker: clamp(m.puck), ParamCheek: smile * .6 } });
    h.sent = h.last = now; return m;
  }
  /* the drawn head goes over yours: chin on chin (the drawn chin moves when the head turns), a touch wider so your own face does not show */
  function place(ctx, h, x, y, U, a, alpha = 1) {
    if (!h.img || !h.spot) return; const s = U * SIZE * SET.size / 100 / h.spot.w, m = h.m || {}, cx = clamp((m.turn || 0) / 26, -1, 1) * .045 + (m.bx || 0) * .17, cy = clamp((m.nod || 0) / 25, -1, 1) * .035 + (m.by || 0) * .12;
    ctx.save(); ctx.globalAlpha = alpha; ctx.imageSmoothingQuality = 'high'; ctx.translate(x, y); ctx.rotate(a); ctx.drawImage(h.img, -(h.spot.x + cx) * s, -(h.spot.chin + cy) * s, s, s); ctx.restore();
  }
  const SIZE = 1.12;
  function people(ctx, now, dt) {
    const list = CAM.faces.slice(0, 2).map(f => ({ f, F: readFace(f) })).filter(o => o.F.U > 8);
    /* each head stays with its own person */
    const free = [0, 1].filter(n => !list.some(o => o.f.who === n)); for (const o of list) if (o.f.who === undefined || o.f.who > 1) o.f.who = free.shift() ?? 1;
    if (list.length === 1 && list[0].f.who === 1 && !(heads[0]?.on > 0)) list[0].f.who = 0;
    const shown = new Set();
    for (const { f, F } of list.sort((p, q) => p.F.U - q.F.U)) {
      const h = head(f.who); shown.add(h); if (h.on <= 0 && h.m) h.m.fresh = true; h.on = Math.min(1, h.on + dt * 6);
      const b = f.bs, open = F.gap * F.U * .75, m = pose(h, { ...F, x: F.chin.x + Math.sin(F.a) * open, y: F.chin.y - Math.cos(F.a) * open, fun: b.mouthFunnel || 0, puck: (b.mouthPucker || 0) * .8 }, now);
      place(ctx, h, m.x - Math.sin(m.a) * m.U * .07, m.y + Math.cos(m.a) * m.U * .07, m.U, m.a, h.on);
    }
    for (const h of heads) if (h && !shown.has(h) && h.on > 0) { h.on -= dt * 5; if (h.m && h.on > 0) place(ctx, h, h.m.x, h.m.y + h.m.U * .07, h.m.U, h.m.a, h.on); }
    return list.length;
  }
  /* before the camera is on: the character looks around by itself */
  function alone(ctx, cw, ch, t, now) {
    ctx.fillStyle = '#34506b'; ctx.fillRect(0, 0, cw, ch);
    const wide = cw > ch * 1.2, h = head(0), U = wide ? ch * .34 : Math.min(ch * .25, cw * .38); h.on = 0; const m = pose(h, { ...still(), U, a: Math.sin(t * .8) * .06, turn: Math.sin(t * .6) * 30, nod: Math.sin(t * .9) * 10, ol: t % 3.7 < .13 ? 0 : 1, or: t % 3.7 < .13 ? 0 : 1, gx: Math.sin(t * .6) * .5, smile: .45, gap: t % 9 > 7.4 ? .05 + Math.sin(t * 14) * .04 : 0 }, now);
    place(ctx, h, cw * (wide ? .3 : .5), ch * (wide ? .62 : .43), U, m.a);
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

  let everFramed = false, lastDraw = 0;
  function frame(ctx, o) {
    const { cw, ch, vid, live, now, t, photo } = o, heat = SET.look === 'heat', whole = SET.place === 'whole', dt = clamp((now - lastDraw) / 1000, 0, .1); lastDraw = now;
    if (!live) { alone(ctx, cw, ch, t, now); return; }
    const shape = whole ? null : windowShape(now); if (shape && win.grow === 1) everFramed = true;
    const got = CAM.faces.length, busy = K.AI.loading, canPaint = fx.ok() && ['paint', 'blur', 'copy', 'heat'].map(fx.ready).every(Boolean);
    K.hint(whole ? heat || busy || got ? broken && !heat ? 'The character could not load. Check your internet, then open this page again.' : '' : 'Show your face' : shape || everFramed ? '' : 'Make an L shape with each hand, like holding a picture frame');
    if (!whole || !canPaint) K.drawVideo(ctx, cw, vid);
    if (!whole && !shape) { if (!heat) for (const h of heads) if (h) h.on = 0; return; }
    if (heat && !fx.ok()) { K.hint('This browser cannot draw the effect'); return; }
    ctx.save();
    if (shape) { ctx.beginPath(); shape.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.clip('evenodd'); }
    if (canPaint) K.drawVideo(ctx, cw, heat ? fx.heat(vid) : fx.paint(vid));
    if (!heat) people(ctx, now, dt);
    ctx.restore();
    if (photo && !heat && got) { /* the artists are named on every saved photo */
      const names = [...new Set(CAM.faces.slice(0, 2).map(f => idFor(f.who || 0)))].map(id => CAST.find(c => c[0] === id)), text = 'Art: ' + names.map(c => c[1] + ' by ' + c[2]).join(', ') + ' (CC BY-NC-ND 4.0)', z = Math.max(11, ch * .018);
      ctx.font = `600 ${z}px system-ui,sans-serif`; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, ch - z * 1.9, ctx.measureText(text).width + z * 1.6, z * 1.9); ctx.fillStyle = '#fff'; ctx.fillText(text, z * .8, ch - z * .65);
    }
  }

  const pick = (key, val, text) => `<button type="button" class="chip${SET[key] === val ? ' on' : ''}" aria-pressed="${SET[key] === val}" data-face="${key}:${val}">${text}</button>`;
  const def = {
    tab: 'face', view: 'jutsu', effects: ['paint', 'blur', 'copy', 'heat'], noCam: 'The anime character needs a camera to copy you.', demo: () => false,
    start: { title: 'Anime Character', text: 'Your face becomes an anime character that copies you. Your video stays on this device.' },
    needs: () => [...SET.look === 'heat' ? [] : ['faces'], ...SET.place === 'frame' || SET.look === 'heat' ? ['hands'] : []], uses: () => ({ ...SET.look === 'heat' ? {} : { faces: 1 }, ...SET.place === 'frame' ? { hands: 1 } : {} }), hold: { hands: 350, faces: 500 },
    status: () => SET.look === 'heat' ? '' : CAM.faces.length > 1 ? 'Copying you both' : CAM.faces.length ? 'Copying you' : '',
    dock: () => `<span class="cam-seg" role="group" aria-label="Look">${pick('look', 'anime', 'Character')}${pick('look', 'heat', 'Heatmap')}</span><span class="cam-seg" role="group" aria-label="Where it shows">${pick('place', 'whole', 'Whole view')}${pick('place', 'frame', 'Hand frame')}</span>`,
    under: () => SET.look !== 'anime' ? '' : `<div class="cam-cast"><div class="cam-faces" role="group" aria-label="Character">${CAST.map(([id, name]) => `<button type="button" class="cam-face${SET.girl === id ? ' on' : ''}" aria-pressed="${SET.girl === id}" data-face="girl:${id}"><img src="./frontend/companion/characters/${id}/avatar.png" alt="" width="64" height="64" loading="lazy">${name}</button>`).join('')}</div>
      <label class="cam-size">Head size <input type="range" id="face-size" min="80" max="130" step="5" value="${SET.size}"></label>
      <p class="mut">Your video stays on this device. A friend beside you becomes the next one. Art by ${CAST.map(c => c[2]).join(', ')}, <a href="${ART}" target="_blank" rel="noopener">CC BY-NC-ND 4.0</a>.</p></div>`,
    bind(root) { root.querySelector('#face-size')?.addEventListener('input', e => { SET.size = +e.target.value; save(); }); root.querySelectorAll('[data-face]').forEach(b => b.addEventListener('click', () => { const [k, v] = b.dataset.face.split(':'); SET[k] = v; save(); win.p = null; win.grow = 0; if (CAM.on) K.need?.(def.needs()); K.update(); document.querySelector(`[data-face="${b.dataset.face}"]`)?.focus({ preventScroll: true }); })); },
    frame, stop() { win.p = null; win.grow = 0; for (const h of heads) if (h) { h.m = null; h.on = 0; } K.hint(''); setTimeout(() => { if (CAM.def !== def || !document.getElementById('cam-stage')) closeHeads(); });  }
  };
  window.animeFacePage = () => { broken = false; K.render(def); };
})();
