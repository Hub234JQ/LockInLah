/* Moving Scenes (Settings > Look > Scene). Part 1: Aurora (owner asked 30 Dec 2026, idea from a reel they liked). Part 2 at the end: motion over the other pictures.
   A moving picture behind every page: northern lights over snowy mountains, mirrored in a still lake, stars and the odd shooting star.
   Our own drawing on a <canvas>, no pictures or libraries. It runs only while <html data-pic="aurora"> is set (scene.js),
   draws at reduced size (about 30 frames a second, 24 on phones), stops when the tab is hidden, and draws one still frame
   when the device asks for less motion. */
(() => {
  'use strict';
  const root = document.documentElement;
  let cv = null, cx = null, sky = null, land = null, raf = 0, last = 0, t0 = 0, W = 0, H = 0, horizon = 0, shoot = null, on = false;
  const phone = () => innerWidth < 700;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* slowly changing colours of the lights: green, teal, violet, pink */
  const HUES = [[60, 255, 170], [40, 220, 255], [170, 110, 255], [255, 90, 190]];
  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const hue = t => { const p = (t / 26000) % HUES.length, i = Math.floor(p), k = p - i, s = k * k * (3 - 2 * k); return mix(HUES[i], HUES[(i + 1) % HUES.length], s); };
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);

  function size() {
    const scale = phone() ? .5 : .55, w = Math.max(320, Math.round(innerWidth * scale)), h = Math.max(240, Math.round(innerHeight * scale));
    if (w === W && h === H) return; W = cv.width = w; H = cv.height = h; horizon = Math.round(H * .62);
    /* sky with stars, drawn once */
    sky = document.createElement('canvas'); sky.width = W; sky.height = horizon; const s = sky.getContext('2d');
    const g = s.createLinearGradient(0, 0, 0, horizon); g.addColorStop(0, '#02040f'); g.addColorStop(.55, '#071433'); g.addColorStop(1, '#0d2442');
    s.fillStyle = g; s.fillRect(0, 0, W, horizon);
    for (let i = 0, n = Math.round(W * horizon / 900); i < n; i++) { const r = rnd(); s.fillStyle = `rgba(255,255,255,${.25 + r * .7})`; s.fillRect(rnd() * W, rnd() * horizon * .95, r > .93 ? 1.6 : 1, r > .93 ? 1.6 : 1); }
    /* mountains with snow, drawn once */
    land = document.createElement('canvas'); land.width = W; land.height = H; const m = land.getContext('2d');
    const ridge = (base, amp, step, col, snow) => {
      const pts = []; let y = base;
      for (let x = -step; x <= W + step; x += step) { y = base - amp * (.35 + .65 * Math.abs(Math.sin(x * .011 + base) * Math.cos(x * .004 + amp))) - rnd() * amp * .12; pts.push([x, y]); }
      m.beginPath(); m.moveTo(-step, horizon); pts.forEach(([x, py]) => m.lineTo(x, py)); m.lineTo(W + step, horizon); m.closePath();
      const lg = m.createLinearGradient(0, base - amp, 0, horizon); lg.addColorStop(0, col[0]); lg.addColorStop(1, col[1]); m.fillStyle = lg; m.fill();
      if (snow) { m.save(); m.clip(); const sg = m.createLinearGradient(0, base - amp, 0, base - amp * .35); sg.addColorStop(0, 'rgba(215,235,255,.55)'); sg.addColorStop(1, 'rgba(215,235,255,0)'); m.fillStyle = sg; m.fillRect(0, base - amp * 1.3, W, amp); m.restore(); m.beginPath(); pts.forEach(([x, py], i) => i ? m.lineTo(x, py) : m.moveTo(x, py)); m.strokeStyle = 'rgba(190,225,255,.35)'; m.lineWidth = 1; m.stroke(); }
    };
    ridge(horizon - H * .02, H * .2, Math.max(10, W / 48), ['#2a3a55', '#0b1426'], true);
    ridge(horizon + 1, H * .11, Math.max(8, W / 64), ['#16233b', '#070d1b'], true);
  }

  /* one curtain of light: thin columns whose top edge waves and whose glow fades upwards */
  function curtain(c, t, base, height, speed, off, col, alpha) {
    const step = phone() ? 3 : 2;
    for (let x = 0; x < W; x += step) {
      const u = x / W, wave = Math.sin(u * 6.3 + t * speed + off) * .5 + Math.sin(u * 13.1 - t * speed * 1.7 + off * 2) * .25 + Math.sin(u * 2.1 + t * speed * .4) * .25;
      const top = base - height * (.55 + .45 * wave), rays = .62 + .38 * Math.sin(x * .9 + Math.sin(x * .07 + t * .6) * 3), bright = Math.max(0, .35 + .65 * Math.sin(u * 9 + t * speed * 2.3 + off)) * alpha * rays;
      if (bright < .02) continue;
      const g = c.createLinearGradient(0, top, 0, base + height * .12);
      g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(.45, `rgba(${col},${bright * .55})`); g.addColorStop(.85, `rgba(${col},${bright})`); g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g; c.fillRect(x, top, step, base + height * .12 - top);
    }
  }

  function frame(now) {
    raf = 0; if (!on) return;
    const fps = phone() ? 24 : 30;
    if (now - last < 1000 / fps - 2 && !still()) { raf = requestAnimationFrame(frame); return; }
    last = now; const t = (now - t0) / 1000, c = cx;
    c.globalCompositeOperation = 'source-over'; c.drawImage(sky, 0, 0);
    /* twinkle */
    for (let i = 0; i < 14; i++) { const x = (Math.sin(i * 91.7) * .5 + .5) * W, y = (Math.cos(i * 37.3) * .5 + .5) * horizon * .8, a = .5 + .5 * Math.sin(t * (1.3 + i * .21) + i); c.fillStyle = `rgba(255,255,255,${a * .8})`; c.fillRect(x, y, 1.4, 1.4); }
    /* the lights */
    c.globalCompositeOperation = 'lighter';
    const a = hue(now), b = hue(now + 9000), d = hue(now + 17000);
    curtain(c, t, horizon * .8, horizon * .7, .18, 0, a.join(','), .95);
    curtain(c, t, horizon * .68, horizon * .55, .24, 2.1, b.join(','), .7);
    curtain(c, t, horizon * .9, horizon * .45, .13, 4.2, d.join(','), .55);
    /* a soft glow along the horizon */
    const glow = c.createLinearGradient(0, horizon * .55, 0, horizon); glow.addColorStop(0, 'rgba(0,0,0,0)'); glow.addColorStop(1, `rgba(${a.join(',')},.28)`); c.fillStyle = glow; c.fillRect(0, horizon * .55, W, horizon * .45);
    /* shooting star now and then */
    if (!shoot && !still() && Math.random() < .004) shoot = { x: W * (.3 + Math.random() * .6), y: horizon * (.05 + Math.random() * .25), life: 0 };
    if (shoot) { const p = shoot.life / 40, x = shoot.x - p * W * .25, y = shoot.y + p * horizon * .18, g = c.createLinearGradient(x, y, x + W * .06, y - horizon * .04); g.addColorStop(0, `rgba(255,255,255,${.9 * (1 - p)})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.strokeStyle = g; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + W * .06, y - horizon * .04); c.stroke(); if (++shoot.life > 40) shoot = null; }
    c.globalCompositeOperation = 'source-over';
    c.drawImage(land, 0, 0);
    /* the lake: the sky and mountains upside down, with small ripples, darker further down */
    const band = phone() ? 4 : 3, deep = H - horizon;
    for (let y = 0; y < deep; y += band) {
      const src = horizon - y - band, shift = Math.sin(y * .25 + t * 1.6) * (1 + y / deep * 3);
      if (src < 0) break;
      c.globalAlpha = .55 * (1 - y / deep * .7);
      c.drawImage(cv, 0, src, W, band, shift, horizon + y, W, band);
    }
    c.globalAlpha = 1;
    const lake = c.createLinearGradient(0, horizon, 0, H); lake.addColorStop(0, 'rgba(4,10,28,.15)'); lake.addColorStop(1, 'rgba(2,5,16,.85)'); c.fillStyle = lake; c.fillRect(0, horizon, W, deep);
    c.fillStyle = 'rgba(200,230,255,.12)'; c.fillRect(0, horizon, W, 1);
    if (!still() && !document.hidden) raf = requestAnimationFrame(frame);
  }

  function start() {
    if (on) return; on = true;
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'aurora-scene'; cv.setAttribute('aria-hidden', 'true'); cx = cv.getContext('2d'); }
    document.body.prepend(cv); t0 = t0 || performance.now(); size(); last = 0; raf = requestAnimationFrame(frame);
  }
  function stop() { on = false; if (raf) cancelAnimationFrame(raf); raf = 0; cv?.remove(); }
  const sync = () => (root.dataset.pic === 'aurora' && root.dataset.scene ? start() : stop());
  addEventListener('resize', () => { if (on) { size(); if (still()) frame(performance.now()); } });
  document.addEventListener('visibilitychange', () => { if (on && !document.hidden && !raf) raf = requestAnimationFrame(frame); });
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-pic', 'data-scene'] });
  window.auroraScene = { sync };
  if (document.body) sync(); else document.addEventListener('DOMContentLoaded', sync, { once: true });
})();

/* Part 2: the other Scene pictures move (owner asked, 30 Dec 2026). A see-through canvas (#scene-fx) above the picture:
   clouds and birds by day, twinkling stars and a shooting star at night, falling petals on Sakura, sparkles on the Sea,
   fireflies on Hills at night and rain on Neon. Half size, about 30 frames a second, nothing when the device asks for less motion. */
(() => {
  'use strict';
  const root = document.documentElement;
  let cv = null, cx = null, raf = 0, last = 0, W = 0, H = 0, S = 1, key = '', P = null, hero = null, hx = null, heroAt = 0, shoot = null;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = () => innerWidth < 700;
  const R = (a, b) => a + Math.random() * (b - a);
  const want = () => root.dataset.scene && root.dataset.pic && !/^(aurora|hanabi)$/.test(root.dataset.pic) && root.dataset.design === 'new' && !still();
  const CLOUD = { day: '255,255,255', dawn: '255,228,236', dusk: '255,206,192', night: '190,200,255' };

  function build() {
    const pic = root.dataset.pic, t = root.dataset.scene, night = t === 'night', n = phone() ? .6 : 1;
    P = { pic, t, night, clouds: [], stars: [], petals: [], glints: [], flies: [], rain: [], birds: null, birdAt: performance.now() + R(3000, 8000) };
    if (pic !== 'neon') for (let i = 0; i < 5; i++) P.clouds.push({ x: R(-.2, 1), y: R(.04, .34), w: R(.16, .3), s: R(.004, .01) });
    if (night && pic !== 'neon') for (let i = 0; i < 60 * n; i++) P.stars.push({ x: Math.random(), y: R(0, .42), r: R(.6, 1.6), f: R(.8, 2.4), o: R(0, 6) });
    if (pic === 'sakura') for (let i = 0; i < 38 * n; i++) P.petals.push({ x: Math.random(), y: Math.random(), v: R(.03, .07), sw: R(.6, 1.6), a: R(0, 6), sp: R(1, 3), z: R(.7, 1.4) });
    if (pic === 'sea') for (let i = 0; i < 34 * n; i++) P.glints.push({ x: Math.random(), y: R(.66, .97), w: R(.006, .016), f: R(1, 3), o: R(0, 6) });
    if (pic === 'hills' && night || pic === 'town' && night) for (let i = 0; i < 18 * n; i++) P.flies.push({ x: Math.random(), y: R(.6, .95), a: R(0, 6), f: R(.5, 1.5) });
    if (pic === 'neon') for (let i = 0; i < 80 * n; i++) P.rain.push({ x: Math.random(), y: Math.random(), l: R(.015, .03), v: R(.7, 1.1) });
  }
  function size() {
    S = phone() ? .6 : .7; const w = Math.round(innerWidth * S), h = Math.round(innerHeight * S);
    if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; }
  }
  function cloud(c, x, y, w, col, a) {
    for (let i = 0; i < 5; i++) {
      const cx2 = x + (i - 2) * w * .18, cy = y + Math.sin(i * 1.7) * w * .04, r = w * (.16 + .08 * Math.cos(i * 2.1));
      const g = c.createRadialGradient(cx2, cy, 0, cx2, cy, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g; c.fillRect(cx2 - r, cy - r, r * 2, r * 2);
    }
  }
  function frame(now) {
    raf = 0; if (!cv) return;
    if (now - last < 1000 / (phone() ? 24 : 30) - 2) { raf = requestAnimationFrame(frame); return; }
    const dt = Math.min(.1, (now - (last || now)) / 1000); last = now;
    const k = [root.dataset.pic, root.dataset.scene].join(); if (k !== key) { key = k; build(); }
    const c = cx, t = now / 1000, light = root.dataset.tone === 'light'; c.clearRect(0, 0, W, H);
    /* clouds */
    const col = CLOUD[P.t] || CLOUD.day, ca = P.night ? .1 : light ? .7 : .45;
    for (const q of P.clouds) { q.x += q.s * dt; if (q.x - q.w > 1.1) { q.x = -q.w; q.y = R(.04, .34); } cloud(c, q.x * W, q.y * H, q.w * W, col, ca); }
    /* stars and a shooting star */
    for (const s of P.stars) { c.fillStyle = `rgba(255,255,255,${.25 + .65 * (.5 + .5 * Math.sin(t * s.f + s.o))})`; c.fillRect(s.x * W, s.y * H, s.r, s.r); }
    if (P.night && P.pic !== 'neon') {
      if (!shoot && Math.random() < .003) shoot = { x: R(.35, .95), y: R(.04, .22), l: 0 };
      if (shoot) { const p = shoot.l / 36, x = (shoot.x - p * .3) * W, y = (shoot.y + p * .12) * H, g = c.createLinearGradient(x, y, x + W * .07, y - H * .03); g.addColorStop(0, `rgba(255,255,255,${.9 * (1 - p)})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.strokeStyle = g; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + W * .07, y - H * .03); c.stroke(); if (++shoot.l > 36) shoot = null; }
    }
    /* birds by day on the open pictures */
    if (!P.night && /^(mtn|hills|sea|town)$/.test(P.pic)) {
      if (!P.birds && now > P.birdAt) { const y = R(.12, .3), n = 3 + (Math.random() * 3 | 0); P.birds = Array.from({ length: n }, (_, i) => ({ x: -.05 - i * .03, y: y + (i % 2 ? .02 : 0) * i * .5, f: R(0, 6) })); }
      if (P.birds) {
        c.strokeStyle = light ? 'rgba(40,40,70,.55)' : 'rgba(20,20,40,.5)'; c.lineWidth = 1.3;
        for (const b of P.birds) { b.x += .035 * dt; const x = b.x * W, y = b.y * H, s = 5 * (W / 900 + .5), u = Math.sin(t * 8 + b.f) * s * .6; c.beginPath(); c.moveTo(x - s, y - u); c.quadraticCurveTo(x - s * .4, y - u * .3, x, y); c.quadraticCurveTo(x + s * .4, y - u * .3, x + s, y - u); c.stroke(); }
        if (P.birds.every(b => b.x > 1.08)) { P.birds = null; P.birdAt = now + R(12000, 25000); }
      }
    }
    /* sakura petals */
    for (const p of P.petals) {
      p.y += p.v * dt; p.a += p.sp * dt; const x = (p.x + Math.sin(t * .6 + p.sw * 3) * .02) * W, y = p.y * H;
      if (p.y > 1.05) { p.y = -.05; p.x = Math.random(); }
      c.save(); c.translate(x, y); c.rotate(p.a); c.scale(p.z, p.z * (.6 + .4 * Math.abs(Math.sin(p.a)))); c.fillStyle = P.night ? 'rgba(255,190,215,.6)' : 'rgba(255,178,206,.9)';
      c.beginPath(); c.ellipse(0, 0, 4, 2.4, 0, 0, 6.3); c.fill(); c.restore();
    }
    /* sparkles on the sea */
    for (const g of P.glints) { const a = Math.max(0, Math.sin(t * g.f + g.o)); if (a < .2) continue; c.fillStyle = `rgba(255,255,255,${a * (P.night ? .5 : .85)})`; c.fillRect(g.x * W, g.y * H, g.w * W, 1.2); }
    /* fireflies */
    for (const f of P.flies) { f.a += f.f * dt; const x = (f.x + Math.sin(f.a) * .02) * W, y = (f.y + Math.cos(f.a * 1.3) * .015) * H, a = .5 + .5 * Math.sin(t * 2 * f.f + f.a); const g = c.createRadialGradient(x, y, 0, x, y, 7); g.addColorStop(0, `rgba(255,236,140,${a})`); g.addColorStop(1, 'rgba(255,236,140,0)'); c.fillStyle = g; c.fillRect(x - 7, y - 7, 14, 14); }
    /* rain on Neon */
    if (P.rain.length) { c.strokeStyle = 'rgba(170,215,255,.35)'; c.lineWidth = 1; c.beginPath(); for (const d of P.rain) { d.y += d.v * dt; if (d.y > 1.03) { d.y = -.03; d.x = Math.random(); } const x = d.x * W, y = d.y * H; c.moveTo(x, y); c.lineTo(x - d.l * H * .18, y + d.l * H); } c.stroke(); }
    /* the Home card has its own picture: copy the same motion into it */
    if (now - heroAt > 500) { heroAt = now; const h = document.querySelector('#app .ht-hero'); if (h !== hero?.parentNode) { hero?.remove(); hero = null; if (h) { hero = document.createElement('canvas'); hero.className = 'ht-fx'; hero.setAttribute('aria-hidden', 'true'); h.prepend(hero); hx = hero.getContext('2d'); } } }
    if (hero?.isConnected) {
      const r = hero.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight && r.width) {
        const w = Math.round(r.width * S), h = Math.round(r.height * S); if (hero.width !== w || hero.height !== h) { hero.width = w; hero.height = h; }
        hx.clearRect(0, 0, w, h); hx.drawImage(cv, -r.left * S, -r.top * S);
      }
    }
    if (!document.hidden) raf = requestAnimationFrame(frame);
  }
  function start() {
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'scene-fx'; cv.setAttribute('aria-hidden', 'true'); cx = cv.getContext('2d'); }
    if (!cv.isConnected) document.body.prepend(cv);
    size(); key = ''; if (!raf) raf = requestAnimationFrame(frame);
  }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; cv?.remove(); hero?.remove(); hero = null; }
  const sync = () => (want() ? start() : stop());
  addEventListener('resize', () => { if (cv?.isConnected) size(); });
  document.addEventListener('visibilitychange', () => { if (cv?.isConnected && !document.hidden && !raf) raf = requestAnimationFrame(frame); });
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-pic', 'data-scene'] });
  if (document.body) sync(); else document.addEventListener('DOMContentLoaded', sync, { once: true });
})();

/* Part 3: Hanabi (owner asked, 30 Dec 2026, from a fireworks reel): a Japanese fireworks night. Shells rise and open as peonies,
   gold chrysanthemums, split shells with small coloured flowers inside and falling willow trails. The bursts light the mountains,
   a pagoda stands on the left and everything shows again in the lake. Our own drawing on <canvas id="hanabi-scene">. */
(() => {
  'use strict';
  const root = document.documentElement;
  let cv = null, cx = null, fx = null, fc = null, land = null, dots = null, lit = null, lc = null, raf = 0, last = 0, W = 0, H = 0, hz = 0, on = false, next = 0;
  let shells = [], sparks = [], flashes = [], glow = [0, 0, 0];
  const phone = () => innerWidth < 700, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches, R = (a, b) => a + Math.random() * (b - a);
  const COLS = [[255, 120, 170], [120, 200, 255], [255, 210, 120], [170, 140, 255], [120, 255, 190], [255, 150, 90]], GOLD = [255, 205, 140];
  const pick = () => COLS[Math.random() * COLS.length | 0];

  function size() {
    const s = phone() ? .55 : .6, w = Math.max(320, Math.round(innerWidth * s)), h = Math.max(240, Math.round(innerHeight * s));
    if (w === W && h === H) return; W = cv.width = fx.width = w; H = cv.height = fx.height = h; hz = Math.round(H * .74);
    /* mountains and the pagoda, drawn once as a dark cut-out; the light of the bursts is painted over them each frame */
    land = document.createElement('canvas'); land.width = W; land.height = hz; const m = land.getContext('2d');
    const ridge = (base, amp, step, col) => { m.beginPath(); m.moveTo(0, hz); let x = 0; while (x <= W + step) { const y = base - amp * (.45 + .55 * Math.abs(Math.sin(x * .013 + amp) * Math.cos(x * .005 + base))) - Math.random() * amp * .12; m.lineTo(x, y); x += step; } m.lineTo(W, hz); m.closePath(); m.fillStyle = col; m.fill(); };
    ridge(hz - H * .04, H * .2, Math.max(6, W / 90), '#101426'); ridge(hz, H * .1, Math.max(5, W / 120), '#090b16');
    const px = W * .07, pw = W * .034, ph = H * .2; m.fillStyle = '#05060d';
    for (let i = 0; i < 5; i++) { const y = hz - ph * (i + 1) / 5.4, w = pw * (1.25 - i * .17); m.fillRect(px - w * .35, y, w * .7, ph / 5.4 + 1); m.beginPath(); m.moveTo(px - w * .75, y + 2); m.lineTo(px + w * .75, y + 2); m.lineTo(px + w * .45, y - ph * .04); m.lineTo(px - w * .45, y - ph * .04); m.closePath(); m.fill(); m.fillStyle = 'rgba(255,170,90,.55)'; m.fillRect(px - 1, y + ph * .05, 2, 2); m.fillStyle = '#05060d'; }
    m.fillRect(px - .8, hz - ph * 1.08, 1.6, ph * .2);
    dots = document.createElement('canvas'); dots.width = W; dots.height = hz; const d = dots.getContext('2d'), px2 = m.getImageData(0, 0, W, hz).data;
    d.fillStyle = '#fff'; for (let y = 0; y < hz; y += 2) for (let x = 0; x < W; x += 2) { const i = (y * W + x) * 4; if (px2[i + 3] > 200 && px2[i] > 8 && Math.random() < .55) { d.globalAlpha = R(.35, 1); d.fillRect(x, y, 1, 1); } }
    lit = document.createElement('canvas'); lit.width = W; lit.height = hz; lc = lit.getContext('2d');
  }
  function burst(s) {
    const n = (phone() ? .55 : 1), a = s.col, add = (k, sp, life, col, drag, grav, x = s.x, y = s.y) => { for (let i = 0; i < k * n; i++) { const t = i / (k * n) * 6.283 + R(-.03, .03), v = sp * R(.85, 1.05); sparks.push({ x, y, vx: Math.cos(t) * v, vy: Math.sin(t) * v, life, age: 0, col, drag, grav, tw: Math.random() < .3 }); } };
    const big = W * .0008 * R(.8, 1.3);
    if (s.kind === 'peony') add(140, big * 210, 1.6, a, .975, 30);
    if (s.kind === 'chrys') add(170, big * 230, 2.2, GOLD, .97, 40);
    if (s.kind === 'willow') add(110, big * 190, 3.4, GOLD, .955, 55);
    if (s.kind === 'split') { add(160, big * 240, 2, GOLD, .972, 35); for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283, r = W * .05; shells.push({ kind: 'small', x: s.x + Math.cos(t) * r, y: s.y + Math.sin(t) * r, at: performance.now() + 450 + i * 60, col: pick(), up: false }); } }
    if (s.kind === 'small') add(55, big * 85, 1.3, s.col, .965, 25);
    const w = s.kind === 'small' ? .25 : 1; flashes.push({ x: s.x, y: s.y, col: s.kind === 'peony' || s.kind === 'small' ? s.col : GOLD, a: w, r: W * (s.kind === 'small' ? .06 : .22) }); glow = glow.map((g, i) => Math.min(1.6, g + (s.kind === 'peony' || s.kind === 'small' ? a : GOLD)[i] / 255 * w));
  }
  function launch(now) {
    const kinds = ['peony', 'peony', 'chrys', 'split', 'willow'], kind = kinds[Math.random() * kinds.length | 0];
    shells.push({ kind, x: W * R(.2, .85), y: hz, ty: H * R(.16, .42), col: pick(), up: true, at: now });
  }
  function frame(now) {
    raf = 0; if (!on) return;
    if (now - last < 1000 / (phone() ? 24 : 30) - 2) { raf = requestAnimationFrame(frame); return; }
    const dt = Math.min(.08, (now - (last || now)) / 1000); last = now;
    if (now > next && sparks.length < (phone() ? 700 : 1500)) { launch(now); if (Math.random() < .5) launch(now); if (Math.random() < .2) launch(now); next = now + R(500, 1500); }
    /* fading trails: the spark layer keeps a little of the last frame */
    fc.globalCompositeOperation = 'destination-out'; fc.fillStyle = 'rgba(0,0,0,.22)'; fc.fillRect(0, 0, W, H); fc.globalCompositeOperation = 'lighter';
    shells = shells.filter(s => {
      if (s.up) { s.y -= (s.y - s.ty) * 2.2 * dt + H * .12 * dt; fc.fillStyle = 'rgba(255,220,170,.9)'; fc.fillRect(s.x + Math.sin(now / 60) * .6, s.y, 1.4, 3); if (s.y - s.ty < 3) { burst(s); return false; } return true; }
      if (now >= s.at) { burst(s); return false; } return true;
    });
    sparks = sparks.filter(p => {
      p.age += dt; if (p.age > p.life) return false;
      p.vx *= p.drag; p.vy = p.vy * p.drag + p.grav * dt * (W / 900); p.x += p.vx * dt; p.y += p.vy * dt;
      const k = 1 - p.age / p.life, a = k * k * (p.tw ? .5 + .5 * Math.sin(p.age * 40) : 1);
      fc.fillStyle = `rgba(${p.col[0]},${p.col[1]},${p.col[2]},${a})`; fc.fillRect(p.x - .6, p.y - .6, 2.4, 2.4); fc.fillStyle = `rgba(${p.col[0]},${p.col[1]},${p.col[2]},${a * .22})`; fc.fillRect(p.x - 2, p.y - 2, 5, 5); return true;
    });
    glow = glow.map(g => g * Math.pow(.25, dt));
    /* sky, the burst light on the sky and mountains, then sparks and lake */
    const c = cx, gl = glow.map(v => Math.round(Math.min(1, v) * 255)), gs = Math.min(1, (glow[0] + glow[1] + glow[2]) / 3);
    const sky = c.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, '#020309'); sky.addColorStop(1, `rgb(${8 + gl[0] * .06 | 0},${10 + gl[1] * .05 | 0},${22 + gl[2] * .06 | 0})`);
    c.globalCompositeOperation = 'source-over'; c.fillStyle = sky; c.fillRect(0, 0, W, hz);
    flashes = flashes.filter(q => { q.a *= Math.pow(.2, dt); if (q.a < .02) return false; c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r); g.addColorStop(0, `rgba(${q.col},${q.a * .35})`); g.addColorStop(1, `rgba(${q.col},0)`); c.fillStyle = g; c.fillRect(q.x - q.r, q.y - q.r, q.r * 2, q.r * 2); c.globalCompositeOperation = 'source-over'; return true; });
    c.drawImage(land, 0, 0);
    /* the bursts light the mountains: a coloured wash kept only where the dotted ridges are */
    lc.globalCompositeOperation = 'source-over'; lc.clearRect(0, 0, W, hz); const mc = gl.map((v, i) => Math.max(v, [90, 100, 160][i])), g = lc.createLinearGradient(0, hz * .45, 0, hz); g.addColorStop(0, `rgba(${mc},${.4 + gs * 1.1})`); g.addColorStop(1, `rgba(${mc},${.12 + gs * .4})`); lc.fillStyle = g; lc.fillRect(0, 0, W, hz);
    lc.globalCompositeOperation = 'destination-in'; lc.drawImage(dots, 0, 0); c.globalCompositeOperation = 'lighter'; c.drawImage(lit, 0, 0); c.globalCompositeOperation = 'source-over';
    c.globalCompositeOperation = 'lighter'; c.drawImage(fx, 0, 0); c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#03040a'; c.fillRect(0, hz, W, H - hz);
    const band = phone() ? 3 : 2, deep = H - hz;
    for (let y = 0; y < deep; y += band) { const src = hz - y * 1.6 - band; if (src < 0) break; c.globalAlpha = .5 * (1 - y / deep * .8); c.drawImage(cv, 0, src, W, band, Math.sin(y * .5 + now / 300) * (1 + y / deep * 4), hz + y, W, band); }
    c.globalAlpha = 1;
    if (!still() && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function start() {
    if (on) return; on = true;
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'hanabi-scene'; cv.setAttribute('aria-hidden', 'true'); cx = cv.getContext('2d'); fx = document.createElement('canvas'); fc = fx.getContext('2d'); }
    document.body.prepend(cv); size(); last = 0; next = 0;
    if (still()) { launch(performance.now()); shells.forEach(s => { s.y = s.ty; }); for (let i = 0; i < 20; i++) { last = 0; frame(performance.now() + i * 40); } }
    else raf = requestAnimationFrame(frame);
  }
  function stop() { on = false; if (raf) cancelAnimationFrame(raf); raf = 0; cv?.remove(); shells = []; sparks = []; }
  const sync = () => (root.dataset.pic === 'hanabi' && root.dataset.scene ? start() : stop());
  addEventListener('resize', () => { if (on) size(); });
  document.addEventListener('visibilitychange', () => { if (on && !document.hidden && !raf) raf = requestAnimationFrame(frame); });
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-pic', 'data-scene'] });
  if (document.body) sync(); else document.addEventListener('DOMContentLoaded', sync, { once: true });
})();

/* Part 4: Sea and City (owner, 30 Dec 2026: "redo a few, remove the rest"). Two more night scenes drawn live like Aurora and Hanabi:
   Sea = a moonlit sea with a moon path that shimmers, waves, a lighthouse and a sailboat drifting past.
   City = a night skyline whose windows switch on and off, red roof lights, searchlights, a plane and a train.
   One <canvas id="night-scene">; the still parts are drawn once per size, only the moving bits each frame. */
(() => {
  'use strict';
  const root = document.documentElement, phone = () => innerWidth < 700, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = (a, b) => a + Math.random() * (b - a), lay = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  let cv = null, cx = null, raf = 0, last = 0, W = 0, H = 0, cur = '', S = null;
  const grad = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
  const makeStars = (n, maxY) => Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * maxY, r: R(.5, 1.4), f: R(.6, 2.2), o: R(0, 6) }));
  const drawStars = (c, st, t) => { for (const s of st) { c.fillStyle = `rgba(255,255,255,${.2 + .6 * (.5 + .5 * Math.sin(t * s.f + s.o))})`; c.fillRect(s.x, s.y, s.r, s.r); } };
  const drawClouds = (c, cl, dt, col) => { for (const k of cl) { k.x += k.v * dt; if (k.x - k.w > W) k.x = -k.w; for (let i = 0; i < 4; i++) { const x = k.x + (i - 1.5) * k.w * .28, y = k.y + Math.sin(i * 2.1) * k.w * .03, r = k.w * (.22 + .06 * Math.cos(i * 1.7)), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${k.a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } } };
  const makeClouds = (n, y0, y1, a) => Array.from({ length: n }, () => ({ x: R(-.2, 1) * W, y: R(y0, y1) * H, w: R(.25, .45) * W, v: R(4, 10) * W / 900, a }));

  function sea() {
    const hz = Math.round(H * .6), mx = W * .7, my = H * .22, mr = Math.max(12, Math.min(W, H) * .05), [base, b] = lay(W, H);
    b.fillStyle = grad(b, 0, hz, [[0, '#06102c'], [.5, '#15225a'], [.85, '#34407a'], [1, '#5a4e88']]); b.fillRect(0, 0, W, hz);
    let g = b.createRadialGradient(mx, my, 0, mx, my, mr * 7); g.addColorStop(0, 'rgba(220,225,255,.32)'); g.addColorStop(1, 'rgba(210,215,255,0)'); b.fillStyle = g; b.fillRect(0, 0, W, hz);
    g = b.createRadialGradient(mx - mr * .3, my - mr * .3, mr * .1, mx, my, mr); g.addColorStop(0, '#fffdf0'); g.addColorStop(1, '#e6e1c8'); b.fillStyle = g; b.beginPath(); b.arc(mx, my, mr, 0, 7); b.fill();
    b.fillStyle = 'rgba(120,110,90,.12)'; [[-.3, -.1, .22], [.25, .2, .16], [.1, -.35, .1]].forEach(([x, y, r]) => { b.beginPath(); b.arc(mx + x * mr, my + y * mr, r * mr, 0, 7); b.fill(); });
    const isle = (x0, x1, h, col) => { b.fillStyle = col; b.beginPath(); b.moveTo(x0, hz); for (let x = x0; x <= x1; x += 3) { const k = (x - x0) / (x1 - x0); b.lineTo(x, hz - h * Math.sin(k * Math.PI) * (.8 + .2 * Math.sin(k * 17))); } b.lineTo(x1, hz); b.fill(); };
    isle(-W * .05, W * .38, H * .07, '#0b1133'); isle(W * .1, W * .26, H * .035, '#080d28'); isle(W * .8, W * 1.02, H * .03, '#0b1133');
    const lx = W * .9, ly = hz - H * .03; b.fillStyle = '#080d28'; b.fillRect(lx - 2, ly - H * .05, 4, H * .05);
    b.fillStyle = grad(b, hz, H, [[0, '#22306e'], [.4, '#101a48'], [1, '#050a24']]); b.fillRect(0, hz, W, H - hz);
    g = b.createLinearGradient(mx - W * .12, 0, mx + W * .12, 0); g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(.5, 'rgba(255,240,200,.07)'); g.addColorStop(1, 'rgba(255,240,200,0)'); b.fillStyle = g; b.fillRect(mx - W * .12, hz, W * .24, H - hz);
    const n = phone() ? .6 : 1, stars = makeStars(90 * n, hz * .8), clouds = makeClouds(4, .06, .38, .07);
    const glints = Array.from({ length: 170 * n }, () => { const d = Math.random() ** 1.3; return { d, y: hz + 2 + d * (H - hz - 2), u: R(-1, 1), f: R(1, 3), o: R(0, 6) }; });
    const waves = Array.from({ length: 60 * n }, () => { const d = Math.random(); return { d, y: hz + 3 + d * (H - hz), x: Math.random() * W, l: (8 + d * 50) * W / 900, v: R(4, 12) * W / 900 }; });
    const boat = { x: -.1, v: 1 / 110 };
    return (c, t, dt) => {
      c.drawImage(base, 0, 0); drawStars(c, stars, t); drawClouds(c, clouds, dt, '150,160,215');
      /* lighthouse: a turning beam and a blinking lamp */
      const a = Math.cos(t * .9), ly2 = ly - H * .05; if (Math.abs(a) > .2) { c.globalCompositeOperation = 'lighter'; const dir = a > 0 ? -1 : 1, len = W * .35 * Math.abs(a); g = c.createLinearGradient(lx, 0, lx + dir * len, 0); g.addColorStop(0, `rgba(255,235,170,${.18 * Math.abs(a)})`); g.addColorStop(1, 'rgba(255,235,170,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(lx, ly2); c.lineTo(lx + dir * len, ly2 - H * .03); c.lineTo(lx + dir * len, ly2 + H * .02); c.fill(); c.globalCompositeOperation = 'source-over'; }
      c.fillStyle = `rgba(255,235,170,${.5 + .5 * Math.abs(a)})`; c.fillRect(lx - 1.5, ly2 - 2, 3, 3);
      c.lineWidth = 1; for (const w of waves) { w.x += w.v * dt; if (w.x > W + w.l) w.x = -w.l; c.strokeStyle = `rgba(150,175,240,${.05 + .1 * w.d})`; c.beginPath(); c.moveTo(w.x, w.y); c.lineTo(w.x + w.l, w.y); c.stroke(); }
      /* the moon path: short bright dashes that come and go, wider nearer the shore */
      c.globalCompositeOperation = 'lighter';
      for (const q of glints) { const al = Math.sin(t * q.f + q.o); if (al < .1) continue; const sp = W * (.015 + .13 * q.d), x = mx + q.u * sp + Math.sin(t * .6 + q.o) * sp * .12; c.fillStyle = `rgba(255,240,205,${al * (.9 - Math.abs(q.u) * .5)})`; c.fillRect(x, q.y, 2 + q.d * 12, 1 + q.d * 1.2); }
      c.globalCompositeOperation = 'source-over';
      /* a sailboat drifts across, bobbing, with its reflection */
      boat.x += boat.v * dt; if (boat.x > 1.1) boat.x = -.1; const bx = boat.x * W, by = hz + (H - hz) * .18 + Math.sin(t * 1.3) * 1.5, s = Math.max(.6, W / 900), tilt = Math.sin(t * 1.1) * .04;
      for (const flip of [1, -1]) { c.save(); c.translate(bx, by); c.scale(s, flip * s); c.rotate(tilt * flip); c.globalAlpha = flip > 0 ? 1 : .25; c.fillStyle = '#060a20';
        c.beginPath(); c.moveTo(-22, 0); c.lineTo(22, 0); c.lineTo(15, 7); c.lineTo(-15, 7); c.fill(); c.fillRect(-1, -46, 2, 46);
        c.beginPath(); c.moveTo(2, -44); c.lineTo(2, -3); c.lineTo(22, -3); c.fill(); c.beginPath(); c.moveTo(-2, -38); c.lineTo(-2, -3); c.lineTo(-17, -3); c.fill(); c.restore(); }
      c.globalAlpha = 1;
    };
  }

  function city() {
    const hz = Math.round(H * .9), [base, b] = lay(W, H), [win, w] = lay(W, H), cell = Math.max(2, Math.round(W / 260)), lamps = [], wins = [], beacons = [];
    b.fillStyle = grad(b, 0, hz, [[0, '#06071f'], [.35, '#1a1650'], [.6, '#4a2470'], [.8, '#93437c'], [1, '#c2607a']]); b.fillRect(0, 0, W, hz);
    const cx0 = W * .16, cy0 = H * .15, cr = Math.max(8, Math.min(W, H) * .03); b.fillStyle = '#fff5dc'; b.beginPath(); b.arc(cx0, cy0, cr, 0, 7); b.fill(); b.fillStyle = '#0a0a24'; b.beginPath(); b.arc(cx0 + cr * .45, cy0 - cr * .2, cr * .9, 0, 7); b.fill();
    const COL = ['#ffd98a', '#ffe7b5', '#a8dcff', '#ffb57e', '#ffd0f0'];
    [[.3, .5, '#2c2763', 0], [.28, .62, '#1a1543', .3], [.16, .46, '#0b0a22', .42]].forEach(([h0, h1, col, lit], li) => {
      let x = -R(0, W * .03); while (x < W) { const bw = W * R(.035, .08) * (li === 2 ? 1.4 : 1), bh = H * R(h0, h1), top = hz - bh; b.fillStyle = col; b.fillRect(x, top, bw, bh);
        if (li && Math.random() < .5) { b.fillRect(x + bw * .3, top - H * .02, bw * .4, H * .02); }
        if (bh > H * (h1 - .06)) { b.fillRect(x + bw / 2 - 1, top - H * .05, 2, H * .05); beacons.push({ x: x + bw / 2, y: top - H * .05, o: R(0, 6) }); }
        if (lit) for (let y = top + cell * 2; y < hz - cell * 2; y += cell * 2.4) for (let wx = x + cell; wx < x + bw - cell * 1.5; wx += cell * 2) wins.push({ x: wx, y, on: Math.random() < lit, c: COL[Math.random() * COL.length | 0] });
        x += bw + (li === 2 ? R(0, W * .015) : 0); } });
    b.fillStyle = '#05040f'; b.fillRect(0, hz, W, H - hz); b.fillStyle = '#0c0a1e'; b.fillRect(0, hz - H * .045, W, H * .012);
    let g = b.createLinearGradient(0, hz - H * .35, 0, H); g.addColorStop(0, 'rgba(255,120,170,0)'); g.addColorStop(1, 'rgba(255,140,120,.18)'); b.fillStyle = g; b.fillRect(0, hz - H * .35, W, H * .45);
    const paint = q => { w.clearRect(q.x, q.y, cell, cell * 1.4); if (q.on) { w.fillStyle = q.c; w.globalAlpha = .85; w.fillRect(q.x, q.y, cell, cell * 1.4); w.globalAlpha = 1; } };
    wins.forEach(paint);
    const n = phone() ? .6 : 1, stars = makeStars(45 * n, H * .4), clouds = makeClouds(3, .05, .3, .06);
    const lights = [{ x: W * .3, o: 0 }, { x: W * .72, o: 2.4 }], train = { x: -1, at: 3 }, plane = { x: -1, at: 6, y: 0 };
    return (c, t, dt) => {
      c.drawImage(base, 0, 0); drawStars(c, stars, t);
      c.globalCompositeOperation = 'lighter';
      for (const l of lights) { const a = Math.sin(t * .25 + l.o) * .5, len = H * 1.1, sp = .05; c.save(); c.translate(l.x, hz); c.rotate(a); g = c.createLinearGradient(0, 0, 0, -len); g.addColorStop(0, 'rgba(200,200,255,.12)'); g.addColorStop(1, 'rgba(200,200,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-3, 0); c.lineTo(-len * sp, -len); c.lineTo(len * sp, -len); c.lineTo(3, 0); c.fill(); c.restore(); }
      c.globalCompositeOperation = 'source-over';
      drawClouds(c, clouds, dt, '190,160,230');
      /* windows switch on and off now and then */
      if (Math.random() < dt * 6) { const q = wins[Math.random() * wins.length | 0]; if (q) { q.on = !q.on; paint(q); } }
      c.drawImage(win, 0, 0);
      for (const k of beacons) { const a = Math.max(0, Math.sin(t * 2.2 + k.o)); if (a < .05) continue; g = c.createRadialGradient(k.x, k.y, 0, k.x, k.y, 6); g.addColorStop(0, `rgba(255,60,70,${a})`); g.addColorStop(1, 'rgba(255,60,70,0)'); c.fillStyle = g; c.fillRect(k.x - 6, k.y - 6, 12, 12); }
      /* a plane crosses the sky now and then, blinking */
      if (plane.x < 0 && t > plane.at) { plane.x = 0; plane.y = H * R(.08, .26); } if (plane.x >= 0) { plane.x += W * .03 * dt; const px = plane.x, py = plane.y - plane.x * .02; c.fillStyle = `rgba(255,255,255,${Math.sin(t * 6) > .6 ? 1 : .25})`; c.fillRect(px, py, 2, 2); c.fillStyle = 'rgba(255,80,80,.8)'; c.fillRect(px - 4, py + 1, 1.5, 1.5); if (px > W + 10) { plane.x = -1; plane.at = t + R(12, 30); } }
      /* the train on its bridge, lit windows */
      if (train.x < 0 && t > train.at) train.x = 0; if (train.x >= 0) { train.x += W * .32 * dt; const len = W * .3, tx = train.x - len, ty = hz - H * .045 - cell * 3.2, th = cell * 3.2; c.fillStyle = '#0c0a1e'; c.fillRect(tx, ty, len, th);
        c.fillStyle = 'rgba(255,230,170,.9)'; for (let x = tx + cell; x < tx + len - cell * 2; x += cell * 3) if ((x - tx) % (len / 5) > cell * 2) c.fillRect(x, ty + cell * .8, cell * 1.6, cell * 1.2);
        c.fillStyle = '#fff3c0'; c.fillRect(tx + len - 2, ty + th * .5, 2, 2); if (tx > W) { train.x = -1; train.at = t + R(10, 20); } }
    };
  }

  const SC = { tide: sea, city };
  function size() { const s = phone() ? .55 : .62, w = Math.max(320, Math.round(innerWidth * s)), h = Math.max(240, Math.round(innerHeight * s)); if (w === W && h === H && S) return; W = cv.width = w; H = cv.height = h; S = SC[cur](); }
  function frame(now) {
    raf = 0; if (!cur || !S) return;
    if (now - last < 1000 / (phone() ? 24 : 30) - 2) { raf = requestAnimationFrame(frame); return; }
    const dt = Math.min(.08, (now - (last || now)) / 1000); last = now; S(cx, now / 1000, dt);
    if (!still() && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function start(k) {
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'night-scene'; cv.setAttribute('aria-hidden', 'true'); cx = cv.getContext('2d'); }
    if (cur !== k) { cur = k; S = null; } if (!cv.isConnected) document.body.prepend(cv); size(); last = 0; if (!raf) raf = requestAnimationFrame(frame);
  }
  function stop() { cur = ''; S = null; if (raf) cancelAnimationFrame(raf); raf = 0; cv?.remove(); }
  const sync = () => { const k = root.dataset.pic; root.dataset.scene && SC[k] ? start(k) : stop(); };
  addEventListener('resize', () => { if (cur) { size(); if (still()) frame(performance.now()); } });
  document.addEventListener('visibilitychange', () => { if (cur && !document.hidden && !raf) raf = requestAnimationFrame(frame); });
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-pic', 'data-scene'] });
  if (document.body) sync(); else document.addEventListener('DOMContentLoaded', sync, { once: true });
})();
