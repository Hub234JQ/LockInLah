/* Aurora scene (Settings > Look > Scene > Aurora, owner asked 30 Dec 2026, idea from a reel they liked).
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
