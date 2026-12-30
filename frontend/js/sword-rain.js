/* LockInLah - Sword Rain tab of the Anime Cam page. Hundreds of glowing flying swords follow your hand:
   open palm = shield ring, point one finger = stream, fist = gather into a ball, rock sign = rain from the sky.
   The camera and hand finding come from cam-kit.js; nothing leaves the device. */
(function () {
  const K = window.camKit, { CAM, toPx, esc } = K;
  const FORMS = [
    { id: 'ring', name: 'Shield', sign: 'Open palm' },
    { id: 'stream', name: 'Stream', sign: 'Point one finger' },
    { id: 'ball', name: 'Gather', sign: 'Fist' },
    { id: 'rain', name: 'Rain', sign: 'Rock sign' }
  ];
  const COLORS = ['157,255,122', '255,214,90', '111,240,255'];
  const S = { demo: '', form: '', pickAt: 0, said: '' };
  const swords = [], trail = [];
  const hand = { x: 0, y: 0, size: 60, ok: false, at: 0 };
  let ptr = { x: .5, y: .5 }, lastAt = 0, bound = null, votes = [];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);

  function make(n, cw, ch) {
    swords.length = 0;
    for (let i = 0; i < n; i++) swords.push({ x: rnd(0, cw), y: rnd(0, ch), vx: rnd(-1, 1), vy: rnd(-1, 1), c: i % 3, s: rnd(.75, 1.25), r: Math.random(), dx: 0, dy: -1 });
  }

  /* which fingers are straight: tip further from the wrist than the middle joint */
  function readSign(lm) {
    const d = (a, b) => Math.hypot(lm[a].x - lm[b].x, lm[a].y - lm[b].y);
    const up = [[8, 6], [12, 10], [16, 14], [20, 18]].map(([t, p]) => d(t, 0) > d(p, 0) * 1.12);
    const n = up.filter(Boolean).length;
    if (n >= 4) return 'ring';
    if (up[0] && up[3] && !up[1] && !up[2]) return 'rain';
    if (up[0] && !up[1] && !up[2] && !up[3]) return 'stream';
    if (n === 0) return 'ball';
    return '';
  }

  function readHand(now) {
    const lm = CAM.hands[0];
    if (!lm || !lm[9]) { if (now - hand.at > 400) hand.ok = false; return ''; }
    const p = toPx(lm[9]), w = toPx(lm[0]), tip = toPx(lm[8]);
    const size = Math.hypot(p.x - w.x, p.y - w.y) || 60;
    const k = hand.ok ? .45 : 1;
    hand.x += (p.x - hand.x) * k; hand.y += (p.y - hand.y) * k; hand.size += (size - hand.size) * .3; hand.ok = true; hand.at = now;
    const sign = readSign(lm);
    if (sign === 'stream') { trail.unshift({ x: tip.x, y: tip.y }); if (trail.length > 70) trail.length = 70; }
    votes.push(sign); if (votes.length > 6) votes.shift();
    const top = votes.filter(v => v === sign).length >= 4 ? sign : '';
    return top;
  }

  /* where sword i wants to be for this formation */
  function aim(sw, i, n, form, cx, cy, R, t, cw, ch, dpr) {
    if (form === 'ring') {
      const th = i * 2.39996 + t * .6, rad = R * (1.3 + 1.5 * sw.r);
      return { x: cx + Math.cos(th) * rad, y: cy + Math.sin(th) * rad, dx: Math.cos(th), dy: Math.sin(th), a: 1 };
    }
    if (form === 'ball' || !form) {
      const big = form === 'ball' ? R * 1.4 : Math.min(cw, ch) * .3;
      const spin = form === 'ball' ? t * 2.2 : form === 'ring' ? t * .9 : t * .25;
      const yy = 1 - 2 * (i + .5) / n, rr = Math.sqrt(1 - yy * yy), th = i * 2.39996 + spin;
      const z = Math.cos(th) * rr;
      const x = cx + Math.sin(th) * rr * big, y = cy + yy * big * (form ? 1 : .55);
      return { x, y, dx: Math.cos(th), dy: 0, a: (form ? .3 : .45) + .55 * (z + 1) / 2 };
    }
    if (form === 'stream') {
      const len = trail.length || 1, j = Math.floor(sw.r * len * .98), p = trail[j] || { x: cx, y: cy }, q = trail[Math.max(0, j - 1)] || p;
      const spread = (6 + j * .9) * dpr, ang = sw.r * 999 + t * 3;
      return { x: p.x + Math.cos(ang) * spread, y: p.y + Math.sin(ang) * spread, dx: q.x - p.x, dy: q.y - p.y, a: 1 - j / len * .6 };
    }
    return null;
  }

  function step(cw, ch, dpr, t, k) {
    const n = swords.length, R = hand.ok ? Math.max(40 * dpr, hand.size) : Math.min(cw, ch) * .12, form = S.form;
    const cx = hand.ok ? hand.x : ptr.x * cw, cy = hand.ok ? hand.y : ptr.y * ch;
    for (let i = 0; i < n; i++) {
      const sw = swords[i];
      if (form === 'rain') {
        const speed = (9 + sw.s * 7) * dpr;
        sw.vx += ((cx - sw.x) * .002 - sw.vx * .08) * k; sw.vy += (speed - sw.vy) * .15 * k;
        sw.x += sw.vx * k; sw.y += sw.vy * k; sw.dx = sw.vx * .2; sw.dy = 1; sw.a = 1;
        if (sw.y > ch + 30 * dpr) { sw.y = rnd(-ch * .6, -10); sw.x = cx + rnd(-1, 1) * Math.max(R * 4, cw * .35); sw.vy = speed; }
        continue;
      }
      const g = aim(sw, i, n, form, cx, cy, R, t, cw, ch, dpr);
      const pull = form === 'stream' ? .09 : form === 'ball' ? .07 : .045;
      sw.vx += ((g.x - sw.x) * pull - sw.vx * .16) * k; sw.vy += ((g.y - sw.y) * pull - sw.vy * .16) * k;
      sw.x += sw.vx * k; sw.y += sw.vy * k;
      const far = Math.hypot(g.x - sw.x, g.y - sw.y) > 40 * dpr, vm = Math.hypot(sw.vx, sw.vy) || 1, gm = Math.hypot(g.dx, g.dy) || 1;
      const tx = far ? sw.vx / vm : g.dx / gm, ty = far ? sw.vy / vm : g.dy / gm;
      sw.dx += (tx - sw.dx) * .2 * k; sw.dy += (ty - sw.dy) * .2 * k;
      sw.a = g.a;
    }
  }

  /* one small picture per colour, drawn once; each sword is then a single rotated copy (fast on phones) */
  let art = null, artDpr = 0;
  function sprites(dpr) {
    if (art && artDpr === dpr) return art; artDpr = dpr;
    art = COLORS.map(rgb => {
      const L = 15, H = 4, c = document.createElement('canvas'); c.width = Math.ceil((L + 6) * dpr); c.height = Math.ceil((H * 2 + 6) * dpr);
      const x = c.getContext('2d'); x.scale(dpr, dpr); x.translate(3, H + 3); x.lineCap = 'round';
      x.strokeStyle = `rgba(${rgb},.28)`; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 0); x.lineTo(L, 0); x.stroke();
      x.strokeStyle = `rgba(${rgb},1)`; x.lineWidth = 1.3; x.beginPath(); x.moveTo(0, 0); x.lineTo(L, 0); x.moveTo(L * .28, -2.6); x.lineTo(L * .28, 2.6); x.stroke();
      x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(L, 0, .9, 0, 7); x.fill();
      return { c, w: c.width, h: c.height, L: L * dpr };
    });
    return art;
  }

  function draw(ctx, dpr) {
    const sp = sprites(dpr);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const sw of swords) {
      const m = Math.hypot(sw.dx, sw.dy) || 1, ux = sw.dx / m * sw.s, uy = sw.dy / m * sw.s, a = sp[sw.c];
      ctx.globalAlpha = sw.a;
      ctx.setTransform(ux, uy, -uy, ux, sw.x, sw.y);
      ctx.drawImage(a.c, -a.L - 3 * dpr, -a.h / 2);
    }
    ctx.restore();
  }

  function frame(ctx, o) {
    const k = clamp((o.now - (lastAt || o.now - 16.7)) / 16.7, .25, 3); lastAt = o.now;
    CAM.wide = o.cw; CAM.high = o.ch;
    const want = Math.round((matchMedia('(max-width: 700px)').matches ? 320 : 600));
    if (swords.length !== want) make(want, o.cw, o.ch);
    if (o.live) {
      K.drawVideo(ctx, o.cw, o.vid);
      ctx.fillStyle = 'rgba(5,8,24,.55)'; ctx.fillRect(0, 0, o.cw, o.ch);
      const sign = readHand(o.now);
      if (sign && sign !== S.form) { S.form = sign; if (sign !== 'stream') trail.length = 0; }
      if (!hand.ok && o.now - hand.at > 1500) S.form = '';
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, o.ch); g.addColorStop(0, '#060a1f'); g.addColorStop(1, '#141a3a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, o.cw, o.ch);
      S.form = S.demo;
      if (S.form === 'stream') { trail.unshift({ x: ptr.x * o.cw, y: ptr.y * o.ch }); if (trail.length > 70) trail.length = 70; }
    }
    step(o.cw, o.ch, o.dpr, o.t, k);
    draw(ctx, o.dpr);
    if (o.live) {
      const f = FORMS.find(x => x.id === S.form);
      K.hint(!hand.ok ? 'Show your hand: open palm, point, fist or rock sign' : f ? f.name : '');
    }
  }

  const def = {
    tab: 'swords', view: 'jutsu', noCam: 'Tap a move below to try it with your mouse or finger.',
    start: { title: 'Sword Rain', text: 'Your hand controls hundreds of flying swords. Open palm makes a shield, point to make them follow, fist to gather, rock sign to make them rain. Or tap a move below to try it without a camera.' },
    needs: () => ['hands'], uses: () => ({ hands: 1 }), demo: () => !!S.demo && !CAM.on,
    status: () => (FORMS.find(f => f.id === S.form)?.name || '') + (CAM.on ? `  ${CAM.hands.length ? 1 : 0}/1 hand` : ''),
    dock: () => '',
    under: () => `<div class="cam-spells sr-moves">${FORMS.map(f => `<button type="button" class="card cam-spell" data-sword="${f.id}" aria-pressed="${CAM.on ? S.form === f.id : S.demo === f.id}" style="--c:rgb(${COLORS[f.id === 'rain' ? 1 : f.id === 'stream' ? 2 : 0]})"><i aria-hidden="true"></i><span><b>${esc(f.name)}</b><small>${esc(f.sign)}</small></span></button>`).join('')}</div>`,
    bind(root) {
      root.querySelectorAll('[data-sword]').forEach(b => b.addEventListener('click', () => {
        const id = b.dataset.sword;
        if (CAM.on) { S.form = id; votes = []; } else S.demo = S.demo === id ? '' : id;
        trail.length = 0; K.update();
      }));
      const c = root.querySelector('#cam-canvas'); if (bound === c) return; bound = c;
      const move = e => { if (CAM.def !== def) return; const r = c.getBoundingClientRect(); ptr = { x: clamp((e.clientX - r.left) / r.width, 0, 1), y: clamp((e.clientY - r.top) / r.height, 0, 1) }; };
      c.addEventListener('pointermove', move); c.addEventListener('pointerdown', move);
    },
    frame,
    stop() { S.demo = ''; S.form = ''; swords.length = trail.length = 0; votes = []; hand.ok = false; lastAt = 0; K.hint(''); }
  };
  window._swordInternals = { S, readSign, swords };
  window.swordRainPage = () => K.render(def);
})();
