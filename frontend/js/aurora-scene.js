/* Moving Scenes (Settings > Look > Scene).
   Four live night scenes drawn on <canvas> behind every page of the New design:
   - Part 1: Aurora (#aurora-scene) — folded northern lights over craggy alpine peaks, pine shore, cabin light & glacial lake
   - Part 2: Legacy #scene-fx guard (disabled for the four live scenes)
   - Part 3: Hanabi (#hanabi-scene) — Japanese summer fireworks with lit smoke, trails, mountain rim light, pagoda & lake boats
   - Part 4: Sea (tide) & City (city) (#night-scene) — moonlit ocean with lighthouse & sailboat; layered night skyline with waterfront
   All canvases maintain 1:1 square pixel aspect ratio across phones and laptops, pause when hidden, and draw one frame on reduced motion. */

/* Give the computer's power to the AI when it needs it: while an AI request is running (LM Studio, Ollama, Gemini,
   OpenRouter and the like) the scene pauses, and on pages other than Home it draws 12 times a second instead of 24-30. */
(() => {
  if (window.sceneFps) return;
  const AI = /^https?:\/\/(localhost|127\.0\.0\.1)(:(1234|11434|8080|5001))?\/|generativelanguage\.googleapis\.com|openrouter\.ai|api\.anthropic\.com|api\.openai\.com|api\.mistral\.ai|api\.cerebras\.ai/;
  let busy = 0, until = 0; const real = window.fetch;
  if (typeof real === 'function') window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : input?.url || String(input || '');
    if (!AI.test(url)) return real.apply(this, arguments);
    busy++; const done = () => { busy = Math.max(0, busy - 1); until = performance.now() + 1500; };
    const p = real.apply(this, arguments); p.then(done, done); return p;
  };
  window.sceneFps = base => busy > 0 || performance.now() < until ? 0 : /^(weather|chess|sports|board-games|jutsu|dance|rhythm|ksing)$/.test(window.VIEW || '') ? 0 : window.VIEW === 'start' ? base : Math.min(base, 12);
})();

(() => {
  'use strict';
  const root = document.documentElement;
  const phone = () => innerWidth < 700;
  /* Time of day: every scene follows the clock (morning 6-10, afternoon 10-17, evening 17-19, night).
     Night is the scene as drawn; the other times lay a day sky over it and light the land with haze.
     window._scenePhase = 'morning' | 'afternoon' | 'evening' | 'night' forces one (for testing). */
  const PH = {
    morning: { sky: [[0, '#5b8fc6'], [.6, '#a9c8e3'], [1, '#f4cfa4']], a: .9, haze: 'rgba(172,196,226,', far: .55, near: .3, all: .26 },
    afternoon: { sky: [[0, '#2e72be'], [.6, '#7db2e2'], [1, '#d3e7f6']], a: .94, haze: 'rgba(178,208,238,', far: .6, near: .34, all: .32 },
    evening: { sky: [[0, '#252b66'], [.55, '#9a4f7d'], [1, '#f2985a']], a: .8, haze: 'rgba(176,104,122,', far: .42, near: .2, all: .08 }
  };
  const phase = () => { let o = window._scenePhase; try { o = o || localStorage.getItem('rq-scene-time'); } catch {} if (o) return o; const h = new Date().getHours(); return h >= 6 && h < 10 ? 'morning' : h >= 10 && h < 17 ? 'afternoon' : h >= 17 && h < 19 ? 'evening' : 'night'; };
  const seen = {}, phaseChanged = k => { const p = phase(); if (seen[k] === p) return false; seen[k] = p; return true; };
  /* the same city, hills and boats at every time of day: drawing uses a fixed random sequence */
  const seeded = fn => { const r = Math.random; Math.random = makeRng(4242); try { return fn(); } finally { Math.random = r; } };
  function skyGrade(c, w, hz) { const p = PH[phase()]; if (!p) return; c.save(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = p.a; c.fillStyle = makeGrad(c, 0, 0, 0, hz, p.sky); c.fillRect(0, 0, w, hz); c.restore(); }
  function haze(cvs, k) { const p = PH[phase()]; if (!p || !p[k]) return; const x = cvs.getContext('2d'); x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = p.haze + p[k] + ')'; x.fillRect(0, 0, cvs.width, cvs.height); x.restore(); }
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mixRGB = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

  /* Square-pixel buffer sizing so circles (moon, bursts) never stretch into ovals on tall phone screens */
  function fitSize(scale, minDim = 280) {
    const iw = Math.max(1, innerWidth), ih = Math.max(1, innerHeight);
    let w = Math.round(iw * scale), h = Math.round(ih * scale);
    const small = Math.min(w, h);
    if (small < minDim) { const k = minDim / small; w = Math.round(w * k); h = Math.round(h * k); }
    return [w, h];
  }

  /* Deterministic PRNG & smooth 1D/2D fractal noise for crags, clouds and grain */
  function makeRng(seed = 1337) {
    let s = seed >>> 0 || 1;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }
  function fbm1(x, seed = 1) {
    const val = n => Math.abs(Math.sin(n * 127.1 + seed * 311.7) * 43758.5453) % 1;
    let sum = 0, amp = .5, freq = 1;
    for (let o = 0; o < 4; o++) {
      const xi = Math.floor(x * freq), f = x * freq - xi, u = f * f * (3 - 2 * f);
      sum += amp * lerp(val(xi), val(xi + 1), u);
      freq *= 2.07; amp *= .48;
    }
    return sum;
  }

  function makeGrad(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    for (const [o, col] of stops) g.addColorStop(o, col);
    return g;
  }

  /* Pre-rendered soft radial glow sprite (faster and smoother than per-frame gradients) */
  function makeGlowSprite(size, inner, mid, outer) {
    const [cv, c] = mkCanvas(size, size), r = size / 2;
    const g = c.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, inner);
    if (mid) g.addColorStop(.35, mid);
    g.addColorStop(1, outer);
    c.fillStyle = g; c.fillRect(0, 0, size, size);
    return cv;
  }

  /* Pre-rendered wispy organic cloud bank (never flat circles) */
  function makeCloudSprite(w, h, litCol, shadowCol, seed) {
    const [cv, c] = mkCanvas(w, h), rng = makeRng(seed);
    for (let i = 0; i < 34; i++) {
      const u = (i / 33) * .72 + .14 + (rng() - .5) * .12;
      const arch = Math.sin(u * Math.PI);
      const x = u * w, y = h * (.58 - arch * .22 + (rng() - .5) * .18);
      const rx = w * (.09 + rng() * .13) * (.55 + arch * .6), ry = rx * (.32 + rng() * .22);
      c.save(); c.translate(x, y); c.scale(1, ry / rx);
      const g = c.createRadialGradient(0, -rx * .15, 0, 0, 0, rx);
      const a = (.05 + rng() * .07) * (.45 + arch * .65);
      g.addColorStop(0, `rgba(${litCol},${a})`);
      g.addColorStop(.55, `rgba(${shadowCol},${a * .55})`);
      g.addColorStop(1, `rgba(${shadowCol},0)`);
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 6.283); c.fill();
      c.restore();
    }
    return cv;
  }

  /* Subtle cinematic film grain + gentle radial edge vignette, baked once per resize */
  function makeFilmOverlay(w, h, vigAlpha = .34, grainAlpha = 8) {
    const [cv, c] = mkCanvas(w, h), rng = makeRng(91);
    const img = c.createImageData(w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = (rng() * 255) | 0;
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = grainAlpha;
    }
    c.putImageData(img, 0, 0);
    const r = Math.hypot(w, h) * .56;
    const vg = c.createRadialGradient(w * .5, h * .46, r * .42, w * .5, h * .5, r);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(1,3,10,${vigAlpha})`);
    c.fillStyle = vg; c.fillRect(0, 0, w, h);
    return cv;
  }

  /* Varied-temperature starfield with brightness power curve */
  const STAR_COLS = ['255,244,225', '238,246,255', '210,230,255', '255,224,190'];
  function makeStars(n, w, maxY, seed = 42, moonX = -1, moonY = -1, moonKeepOut = 0) {
    const rng = makeRng(seed), out = [];
    for (let i = 0; i < n; i++) {
      const x = rng() * w, y = Math.pow(rng(), 1.25) * maxY;
      if (moonKeepOut > 0 && Math.hypot(x - moonX, y - moonY) < moonKeepOut * (.7 + rng() * .8)) continue;
      const bright = Math.pow(rng(), 2.4);
      out.push({
        x, y,
        r: .65 + bright * 1.4,
        base: .18 + bright * .75,
        f: .6 + rng() * 2.1,
        o: rng() * 6.28,
        col: STAR_COLS[(rng() * STAR_COLS.length) | 0]
      });
    }
    return out;
  }
  function drawStars(c, stars, t) {
    if (phase() === 'morning' || phase() === 'afternoon') return; // no stars in daylight
    for (const s of stars) {
      const tw = .65 + .35 * Math.sin(t * s.f + s.o);
      c.fillStyle = `rgba(${s.col},${s.base * tw})`;
      c.fillRect(s.x, s.y, s.r, s.r);
    }
  }

  /* Perspective water reflection without zig-zag moire slices */
  function drawWaterReflect(c, src, hz, w, h, t, { alpha = .52, darkTop = 'rgba(3,8,22,.22)', darkBot = 'rgba(2,4,14,.86)', rippleAmp = 1.6, lineCol = '155,185,235' } = {}) {
    const deep = h - hz;
    if (deep <= 0) return;
    c.save();
    c.beginPath(); c.rect(0, hz, w, deep); c.clip();
    // Soft flipped base
    c.globalAlpha = alpha;
    c.translate(0, hz * 2);
    c.scale(1, -1);
    c.drawImage(src, 0, Math.max(0, hz - deep), w, deep, 0, Math.max(0, hz - deep), w, deep);
    c.restore();

    // Depth darkening + subtle horizontal swell bands (closer swells are wider and slower)
    c.fillStyle = makeGrad(c, 0, hz, 0, h, [[0, darkTop], [.45, 'rgba(3,7,20,.58)'], [1, darkBot]]);
    c.fillRect(0, hz, w, deep);

    const bands = phone() ? 22 : 34;
    for (let i = 0; i < bands; i++) {
      const d = Math.pow(i / bands, 1.55);
      const y = hz + 2 + d * (deep - 4);
      const wave = Math.sin(i * 2.3 - t * (1.1 + (1 - d) * .8));
      if (wave > .15) {
        const len = w * (.08 + d * .26), x = ((Math.sin(i * 91.7) * .5 + .5) * w + Math.sin(t * .4 + i) * rippleAmp * 12) % (w + len) - len * .5;
        c.fillStyle = `rgba(${lineCol},${(.03 + .05 * (1 - d)) * wave})`;
        c.fillRect(x, y, len, .8 + d * 1.4);
      } else {
        c.fillStyle = `rgba(1,3,10,${.08 + d * .18})`;
        c.fillRect(0, y, w, 1 + d * 2.2);
      }
    }
    // Soft atmospheric mist right along the shoreline
    c.fillStyle = makeGrad(c, 0, hz - deep * .08, 0, hz + deep * .14, [[0, 'rgba(180,210,255,0)'], [.5, 'rgba(170,205,245,.09)'], [1, 'rgba(180,210,255,0)']]);
    c.fillRect(0, hz - deep * .08, w, deep * .22);
  }

  /* =========================================================================
     PART 1: AURORA (#aurora-scene)
     ========================================================================= */
  (() => {
    let cv = null, cx = null, sky = null, abuf = null, ac = null, landFar = null, landNear = null, film = null, glowSpr = null;
    let stars = [], clouds = [], raf = 0, last = 0, t0 = 0, W = 0, H = 0, hz = 0, shoot = null, on = false;
    const HUES = [[55, 245, 165], [45, 215, 250], [160, 115, 255], [235, 95, 185]];
    const hueAt = t => {
      const p = (t / 28000) % HUES.length, i = Math.floor(p), k = p - i, s = k * k * (3 - 2 * k);
      return mixRGB(HUES[i], HUES[(i + 1) % HUES.length], s);
    };

    function paintRidge(ctx, base, amp, step, fillStops, snowAlpha, seed) {
      const pts = [];
      for (let x = -step; x <= W + step; x += step) {
        const n = fbm1(x / Math.max(95, W * .16), seed);
        const crag = Math.abs(fbm1(x / Math.max(40, W * .06), seed + 19) - .5) * .32;
        const ridge = Math.abs(Math.sin(x * .0055 + seed) * .62 + Math.cos(x * .0024 - seed * .7) * .38);
        const y = base - amp * (.22 + .50 * ridge + .38 * n + crag);
        pts.push([x, y]);
      }
      ctx.beginPath(); ctx.moveTo(-step, hz + 2);
      for (const [x, y] of pts) ctx.lineTo(x, y);
      ctx.lineTo(W + step, hz + 2); ctx.closePath();
      ctx.fillStyle = makeGrad(ctx, 0, base - amp * 1.15, 0, hz, fillStops);
      ctx.fill();

      if (snowAlpha > 0) {
        // Continuous smooth snow band along upper crags (zero vertical block seams)
        ctx.save(); ctx.clip();
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          const [x, y] = pts[i];
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        for (let i = pts.length - 1; i >= 0; i--) {
          const [x, y] = pts[i];
          const elev = clamp((base - amp * .28 - y) / (amp * .55), 0, 1);
          const gully = .35 + .65 * fbm1(x / Math.max(36, W * .05), seed + 11);
          const depth = amp * (.06 + .34 * elev * gully);
          ctx.lineTo(x, y + depth);
        }
        ctx.closePath();
        ctx.fillStyle = makeGrad(ctx, 0, base - amp * 1.1, 0, base - amp * .1, [
          [0, `rgba(215,236,255,${snowAlpha})`],
          [.65, `rgba(185,215,248,${snowAlpha * .42})`],
          [1, 'rgba(170,205,245,0)']
        ]);
        ctx.fill();
        ctx.restore();
      }
    }

    function size() {
      const [w, h] = fitSize(phone() ? .56 : .58, 300);
      if (w === W && h === H) return;
      W = cv.width = w; H = cv.height = h;
      hz = Math.round(H * (phone() ? .60 : .63));

      // Half-res aurora buffer: bilinear upscaling creates authentic soft atmospheric curtains without bar-code stripes
      const aw = Math.max(180, Math.round(W * .5)), ah = Math.max(120, Math.round(hz * .95));
      [abuf, ac] = mkCanvas(aw, ah);

      // Night sky + subtle diagonal Milky Way dust wash
      [sky] = mkCanvas(W, hz);
      const sc = sky.getContext('2d');
      sc.fillStyle = makeGrad(sc, 0, 0, 0, hz, [[0, '#02040d'], [.55, '#07142b'], [1, '#0e2440']]);
      sc.fillRect(0, 0, W, hz);
      sc.save(); sc.translate(W * .52, hz * .32); sc.rotate(-.42); sc.scale(1, .26);
      const mw = sc.createRadialGradient(0, 0, 0, 0, 0, W * .65);
      mw.addColorStop(0, 'rgba(120,155,220,.08)'); mw.addColorStop(.5, 'rgba(80,115,180,.035)'); mw.addColorStop(1, 'rgba(0,0,0,0)');
      sc.fillStyle = mw; sc.beginPath(); sc.arc(0, 0, W * .65, 0, 6.283); sc.fill();
      sc.restore();

      stars = makeStars(Math.round(W * hz / 1100), W, hz * .88, 17);
      clouds = [
        { img: makeCloudSprite(Math.round(W * .42), Math.round(hz * .16), '95,125,170', '20,32,62', 11), x: W * .15, y: hz * .18, v: W * .003 },
        { img: makeCloudSprite(Math.round(W * .36), Math.round(hz * .14), '95,125,170', '20,32,62', 23), x: W * .62, y: hz * .28, v: W * .0022 }
      ];

      // Far hazy alpine peaks
      [landFar] = mkCanvas(W, hz);
      const lf = landFar.getContext('2d');
      paintRidge(lf, hz - H * .03, H * .22, Math.max(4, W / 110), [[0, '#223352'], [1, '#0e1930']], .32, 3.1);
      // Valley mist between far and near ridges
      lf.fillStyle = makeGrad(lf, 0, hz * .65, 0, hz, [[0, 'rgba(20,42,72,0)'], [1, 'rgba(24,52,82,.34)']]);
      lf.fillRect(0, hz * .65, W, hz * .35);
      haze(landFar, 'far');

      // Near dark shore ridge + irregular pine treeline + tiny remote cabin light for scale
      [landNear] = mkCanvas(W, hz);
      const ln = landNear.getContext('2d');
      paintRidge(ln, hz + 1, H * .11, Math.max(4, W / 120), [[0, '#0f192d'], [1, '#050913']], .14, 8.7);
      const rng = makeRng(55);
      ln.fillStyle = '#040710';
      for (let x = 0; x < W; x += Math.max(3, W / 140)) {
        const edge = Math.abs(x / W - .5);
        if (edge < .18 && rng() < .65) continue; // open central fjord view
        if (rng() < .32) continue; // natural treeline gaps
        const th = H * (.016 + rng() * .032) * (.6 + edge);
        const tw = th * (.36 + rng() * .16);
        const baseY = hz - 1;
        ln.beginPath(); ln.moveTo(x, baseY - th); ln.lineTo(x - tw, baseY + 2); ln.lineTo(x + tw, baseY + 2); ln.closePath(); ln.fill();
      }
      // Tiny cabin on far shore (left-of-center) for epic mountain scale
      const cx0 = Math.round(W * .26), cy0 = hz - 3;
      ln.fillStyle = '#060a14';
      ln.fillRect(cx0 - 4, cy0 - 4, 8, 5);
      ln.beginPath(); ln.moveTo(cx0 - 5, cy0 - 4); ln.lineTo(cx0, cy0 - 8); ln.lineTo(cx0 + 5, cy0 - 4); ln.closePath(); ln.fill();
      ln.fillStyle = 'rgba(255,195,110,.92)';
      ln.fillRect(cx0 - 1, cy0 - 2.5, 2.2, 2);
      haze(landNear, 'near');

      glowSpr = makeGlowSprite(64, 'rgba(255,205,130,.55)', 'rgba(255,170,90,.16)', 'rgba(255,150,70,0)');
      film = makeFilmOverlay(W, H, .36, 7);
    }

    function drawAuroraRibbon(t, base, height, speed, seed, lowCol, highCol, alpha) {
      const aw = abuf.width, ah = abuf.height;
      // Monotonic x-columns (zero overlapping vertical seams) + smooth folded height & intensity waves
      for (let x = 0; x < aw; x += 2) {
        const u = x / aw;
        const fold = Math.sin(u * 5.4 + t * speed + seed) * .5 + Math.cos(u * 11.2 - t * speed * 1.45 + seed * 1.7) * .32 + Math.sin(u * 2.3 + t * speed * .4) * .18;
        const yBot = base - height * (.26 * fold + .12 * Math.sin(u * 8.1 - t * speed * .9));
        // Where the curtain folds nearly edge-on (slope steepens), brightness swells naturally
        const dFold = Math.cos(u * 5.4 + t * speed + seed) * 2.7 - Math.sin(u * 11.2 - t * speed * 1.45 + seed * 1.7) * 3.5;
        const foldGlow = clamp(.6 + Math.abs(dFold) * .28, .6, 1.85);
        const shimmer = .45 + .55 * fbm1(u * 14 + t * speed * 1.5, seed + 4);
        const rayTex = .76 + .24 * fbm1(u * 48 + Math.sin(u * 6 + t * .4) * 2.5, seed + 13);
        const edgeFade = Math.pow(Math.sin(u * Math.PI), .75);
        const a = clamp(alpha * foldGlow * shimmer * rayTex * edgeFade, 0, .62);
        if (a < .015) continue;
        const rayH = height * (.48 + .42 * fbm1(u * 9 - t * speed * .8, seed + 8));
        const top = Math.max(0, yBot - rayH);
        const g = ac.createLinearGradient(0, top, 0, yBot + 5);
        g.addColorStop(0, `rgba(${highCol},0)`);
        g.addColorStop(.42, `rgba(${highCol},${a * .45})`);
        g.addColorStop(.82, `rgba(${lowCol},${a})`);
        g.addColorStop(.95, `rgba(${lowCol},${a * .9})`);
        g.addColorStop(1, `rgba(${lowCol},0)`);
        ac.fillStyle = g;
        ac.fillRect(x, top, 2, yBot + 5 - top);
      }
    }

    function frame(now) {
      raf = 0; if (!on) return;
      if (phaseChanged('aurora')) { W = 0; seeded(size); }
      const fps = sceneFps(phone() ? 24 : 30);
      if (now - last < 1000 / fps - 2 && !still()) { raf = requestAnimationFrame(frame); return; }
      const dt = Math.min(.08, (now - (last || now)) / 1000); last = now;
      const t = (now - t0) / 1000, c = cx;

      c.globalCompositeOperation = 'source-over';
      c.drawImage(sky, 0, 0);
      drawStars(c, stars, t);

      // Aurora on half-res buffer with smooth soft blur, composited cleanly onto sky
      ac.clearRect(0, 0, abuf.width, abuf.height);
      ac.globalCompositeOperation = 'source-over';
      const aCol = hueAt(now), bCol = hueAt(now + 11000), vCol = [165, 105, 245];
      drawAuroraRibbon(t, abuf.height * .76, abuf.height * .66, .14, 0, aCol.join(','), vCol.join(','), .52);
      ac.globalCompositeOperation = 'lighter';
      drawAuroraRibbon(t, abuf.height * .64, abuf.height * .56, .18, 2.3, bCol.join(','), aCol.join(','), .36);
      drawAuroraRibbon(t, abuf.height * .84, abuf.height * .44, .11, 4.7, aCol.join(','), bCol.join(','), .26);

      c.save();
      c.globalCompositeOperation = 'lighter';
      if ('filter' in c) c.filter = 'blur(3px)';
      c.drawImage(abuf, 0, 0, W, hz);
      c.restore();

      // Soft sky horizon glow behind mountains (starts from 0 opacity at top so there is zero seam)
      c.fillStyle = makeGrad(c, 0, hz * .2, 0, hz, [[0, 'rgba(0,0,0,0)'], [.55, `rgba(${aCol.join(',')},.06)`], [1, `rgba(${aCol.join(',')},.22)`]]);
      c.fillRect(0, hz * .2, W, hz * .8);

      // Wispy dark clouds drifting slowly across the stars & aurora
      c.globalCompositeOperation = 'source-over';
      for (const cl of clouds) {
        cl.x += cl.v * dt; if (cl.x > W + 10) cl.x = -cl.img.width - 10;
        c.globalAlpha = .52; c.drawImage(cl.img, cl.x, cl.y);
      }
      c.globalAlpha = 1;

      skyGrade(c, W, hz);
      // Occasional slow shooting star
      if (!shoot && !still() && Math.random() < .0035) shoot = { x: W * R(.3, .88), y: hz * R(.06, .28), life: 0 };
      if (shoot) {
        const p = shoot.life / 42, sx = shoot.x - p * W * .22, sy = shoot.y + p * hz * .16;
        c.strokeStyle = makeGrad(c, sx, sy, sx + W * .055, sy - hz * .04, [[0, `rgba(255,255,255,${.85 * (1 - p)})`], [1, 'rgba(255,255,255,0)']]);
        c.lineWidth = 1.3; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + W * .055, sy - hz * .04); c.stroke();
        if (++shoot.life > 42) shoot = null;
      }

      // Far mountains + subtle aurora rim tint + near dark shoreline + cabin glow
      c.drawImage(landFar, 0, 0);
      c.drawImage(landNear, 0, 0);
      c.globalCompositeOperation = 'lighter';
      c.drawImage(glowSpr, W * .26 - 10, hz - 12, 20, 20);
      c.globalCompositeOperation = 'source-over';

      // Glacial lake reflection
      drawWaterReflect(c, cv, hz, W, H, t, { alpha: .56, rippleAmp: 1.4, lineCol: `${aCol[0]},${aCol[1]},${aCol[2]}` });
      // Subtle cabin light column on the water
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = 'rgba(255,190,105,.24)';
      c.fillRect(W * .26 - 1, hz + 3, 2, 10);
      c.globalCompositeOperation = 'source-over';

      c.drawImage(film, 0, 0);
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

  /* =========================================================================
     PART 2: Legacy #scene-fx (flat pictures removed in v766; disabled for live scenes)
     ========================================================================= */
  (() => {
    const want = () => root.dataset.scene && root.dataset.pic && !/^(aurora|hanabi|tide|city)$/.test(root.dataset.pic) && root.dataset.design === 'new' && !still();
    const sync = () => { if (!want()) document.getElementById('scene-fx')?.remove(); };
    new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-pic', 'data-scene'] });
    if (document.body) sync(); else document.addEventListener('DOMContentLoaded', sync, { once: true });
  })();

  /* =========================================================================
     PART 3: HANABI (#hanabi-scene)
     ========================================================================= */
  (() => {
    let cv = null, cx = null, fx = null, fc = null, landFar = null, landNear = null, rimMask = null, rc = null, film = null, glowSpr = null, smokeSpr = null;
    let stars = [], boats = [], shells = [], sparks = [], flashes = [], smoke = [], glow = [0, 0, 0];
    let raf = 0, last = 0, W = 0, H = 0, hz = 0, on = false, next = 0, wind = 4;
    const COLS = [[255, 118, 168], [115, 200, 255], [255, 212, 125], [178, 138, 255], [118, 248, 192], [255, 148, 86]], GOLD = [255, 204, 132];
    const pick = () => COLS[(Math.random() * COLS.length) | 0];

    function drawMountainSil(ctx, base, amp, step, col, seed) {
      ctx.beginPath(); ctx.moveTo(-step, hz + 2);
      for (let x = -step; x <= W + step; x += step) {
        const n = fbm1(x / Math.max(100, W * .18), seed);
        const y = base - amp * (.32 + .48 * Math.abs(Math.sin(x * .007 + seed)) + .38 * n);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W + step, hz + 2); ctx.closePath();
      ctx.fillStyle = col; ctx.fill();
    }

    function size() {
      const [w, h] = fitSize(phone() ? .56 : .60, 300);
      if (w === W && h === H) return;
      W = cv.width = fx.width = w; H = cv.height = fx.height = h;
      hz = Math.round(H * (phone() ? .68 : .72));
      wind = W * .006;

      stars = makeStars(Math.round(W * hz / 1800), W, hz * .7, 71);
      glowSpr = makeGlowSprite(64, 'rgba(255,255,255,.9)', 'rgba(255,255,255,.25)', 'rgba(255,255,255,0)');
      smokeSpr = makeGlowSprite(96, 'rgba(215,220,240,.35)', 'rgba(180,190,220,.14)', 'rgba(120,130,170,0)');

      // Far mountain layer + smooth rim-light mask (dark natural silhouette, only lit slightly by bursts)
      [landFar] = mkCanvas(W, hz);
      const lf = landFar.getContext('2d');
      drawMountainSil(lf, hz - H * .04, H * .19, Math.max(4, W / 110), '#0a0d1b', 2.4);
      haze(landFar, 'far');
      [rimMask, rc] = mkCanvas(W, hz);

      // Near dark mountain ridge + rocky promontory + 5-story Japanese pagoda + crooked pines
      [landNear] = mkCanvas(W, hz);
      const ln = landNear.getContext('2d');
      drawMountainSil(ln, hz + 1, H * .09, Math.max(4, W / 120), '#070912', 6.9);

      // Promontory & Pagoda on the left
      const px = W * (phone() ? .14 : .11), pw = Math.max(14, W * .032), ph = H * .19;
      ln.fillStyle = '#04050b';
      ln.beginPath(); ln.moveTo(0, hz); ln.lineTo(px + pw * 1.9, hz); ln.quadraticCurveTo(px + pw * 1.2, hz - ph * .14, 0, hz - ph * .18); ln.closePath(); ln.fill();
      for (let i = 0; i < 5; i++) {
        const y = hz - ph * (i + 1) / 5.4, tw = pw * (1.28 - i * .16);
        ln.fillStyle = '#04050b';
        ln.fillRect(px - tw * .34, y, tw * .68, ph / 5.3 + 1);
        // Upturned pagoda eaves
        ln.beginPath();
        ln.moveTo(px - tw * .82, y + 1);
        ln.quadraticCurveTo(px, y + 3, px + tw * .82, y + 1);
        ln.lineTo(px + tw * .46, y - ph * .036);
        ln.lineTo(px - tw * .46, y - ph * .036);
        ln.closePath(); ln.fill();
        // Warm paper lantern glow inside tiers
        ln.fillStyle = i < 3 ? 'rgba(255,180,95,.75)' : 'rgba(255,165,80,.45)';
        ln.fillRect(px - 1.2, y + ph * .045, 2.4, 2.2);
      }
      // Spire (sorin)
      ln.fillStyle = '#04050b';
      ln.fillRect(px - .8, hz - ph * 1.10, 1.6, ph * .22);
      // Crooked pine silhouettes near pagoda
      const rng = makeRng(33);
      for (let t = 0; t < 4; t++) {
        const tx = px + pw * (.95 + t * .42), ty = hz - ph * .08;
        ln.fillStyle = '#04050b';
        ln.beginPath(); ln.ellipse(tx, ty - ph * (.09 + rng() * .05), pw * .36, ph * .05, -.2, 0, 6.283); ln.fill();
        ln.fillRect(tx - 1, ty - ph * .09, 2, ph * .1);
      }

      haze(landNear, 'near');
      // Tiny festival boats & shoreline lanterns for human scale
      boats = [
        { x: W * .34, y: hz + 3, vx: W * .0025, col: '255,195,115' },
        { x: W * .62, y: hz + 5, vx: -W * .002, col: '255,175,110' },
        { x: W * .78, y: hz + 2, vx: W * .0016, col: '255,210,145' }
      ];
      film = makeFilmOverlay(W, H, .38, 7);
    }

    function burst(s, now) {
      const n = phone() ? .6 : 1, a = s.col, big = W * .00085 * R(.82, 1.26);
      const add = (k, sp, life, col, drag, grav, x = s.x, y = s.y) => {
        const cnt = Math.round(k * n);
        for (let i = 0; i < cnt; i++) {
          const ang = (i / cnt) * 6.283 + R(-.04, .04);
          // 3D sphere depth factor: some stars burst toward/away from camera
          const z = Math.sin(R(0, Math.PI));
          const v = sp * z * R(.88, 1.06);
          sparks.push({ x, y, px: x, py: y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, life: life * R(.85, 1.15), age: 0, col, drag, grav, tw: Math.random() < .35, sz: .8 + z * .9 });
        }
      };
      if (s.kind === 'peony') add(130, big * 215, 1.7, a, .968, 34);
      if (s.kind === 'chrys') add(160, big * 235, 2.35, GOLD, .965, 42);
      if (s.kind === 'willow') add(110, big * 185, 3.3, GOLD, .952, 54);
      if (s.kind === 'split') {
        add(130, big * 220, 1.9, GOLD, .968, 36);
        for (let i = 0; i < 6; i++) {
          const t = (i / 6) * 6.283, r = W * .055;
          shells.push({ kind: 'small', x: s.x + Math.cos(t) * r, y: s.y + Math.sin(t) * r, px: s.x, py: s.y, at: now + 420 + i * 55, col: pick(), up: false });
        }
      }
      if (s.kind === 'small') add(50, big * 92, 1.25, s.col, .962, 26);

      const w = s.kind === 'small' ? .28 : 1;
      const bCol = (s.kind === 'peony' || s.kind === 'small') ? a : GOLD;
      flashes.push({ x: s.x, y: s.y, col: bCol, a: w, r: W * (s.kind === 'small' ? .07 : .24) });
      glow = glow.map((g, i) => Math.min(1.5, g + (bCol[i] / 255) * w));
      if (s.kind !== 'small') {
        for (let k = 0; k < 3; k++) {
          smoke.push({ x: s.x + R(-W * .03, W * .03), y: s.y + R(-H * .02, H * .02), r: W * R(.05, .09), life: R(5, 8), age: 0, lit: bCol });
        }
      }
    }

    function launch(now) {
      const kinds = ['peony', 'peony', 'chrys', 'split', 'willow'], kind = kinds[(Math.random() * kinds.length) | 0];
      const sx = W * R(.22, .86);
      shells.push({ kind, x: sx, y: hz, px: sx, py: hz, trail: [], vx: R(-W * .025, W * .025), ty: H * R(.14, .38), col: pick(), up: true, at: now });
    }

    function step(now, dt) {
      if (now > next && sparks.length < (phone() ? 650 : 1400)) {
        launch(now);
        if (Math.random() < .55) launch(now);
        next = now + R(500, 1300);
      }
      fc.globalCompositeOperation = 'destination-out';
      fc.fillStyle = 'rgba(0,0,0,.22)';
      fc.fillRect(0, 0, W, H);
      fc.globalCompositeOperation = 'lighter';

      shells = shells.filter(s => {
        if (s.up) {
          s.trail.push([s.x, s.y]);
          if (s.trail.length > 5) s.trail.shift();
          s.x += s.vx * dt;
          s.y -= (s.y - s.ty) * 2.4 * dt + H * .14 * dt;
          // Short fading incandescent tail
          for (let i = 1; i < s.trail.length; i++) {
            const k = i / s.trail.length;
            fc.strokeStyle = `rgba(255,215,155,${k * k * .55})`;
            fc.lineWidth = .5 + k * .5;
            fc.beginPath(); fc.moveTo(s.trail[i - 1][0], s.trail[i - 1][1]); fc.lineTo(s.trail[i][0], s.trail[i][1]); fc.stroke();
          }
          fc.fillStyle = 'rgba(255,245,220,.95)';
          fc.fillRect(s.x - .8, s.y - .8, 1.8, 1.8);
          if (s.y - s.ty < 4) { burst(s, now); return false; }
          return true;
        }
        if (now >= s.at) { burst(s, now); return false; }
        return true;
      });

      const dragScale = Math.pow(60 * dt, 1);
      sparks = sparks.filter(p => {
        p.age += dt; if (p.age > p.life) return false;
        p.px = p.x; p.py = p.y;
        const d = Math.pow(p.drag, dragScale);
        p.vx = p.vx * d + wind * dt * .35;
        p.vy = p.vy * d + p.grav * dt * (W / 900);
        p.x += p.vx * dt; p.y += p.vy * dt;
        const k = 1 - p.age / p.life;
        const tw = p.tw ? (.45 + .55 * Math.sin(p.age * 38)) : 1;
        const a = clamp(k * k * tw, 0, 1);
        // Continuous glowing trail + hot core
        fc.strokeStyle = `rgba(${p.col[0]},${p.col[1]},${p.col[2]},${a * .85})`;
        fc.lineWidth = Math.max(.8, p.sz * k * 1.4);
        fc.beginPath(); fc.moveTo(p.px, p.py); fc.lineTo(p.x, p.y); fc.stroke();
        if (k > .35) {
          fc.fillStyle = `rgba(255,250,240,${a * .75})`;
          fc.fillRect(p.x - .6, p.y - .6, 1.3, 1.3);
        }
        return true;
      });

      glow = glow.map(g => g * Math.pow(.22, dt));
      smoke = smoke.filter(m => { m.age += dt; m.x += wind * dt; m.r += W * .004 * dt; return m.age < m.life; });
    }

    function frame(now) {
      raf = 0; if (!on) return;
      if (phaseChanged('hanabi')) { W = 0; seeded(size); }
      if (now - last < 1000 / sceneFps(phone() ? 24 : 30) - 2 && !still()) { raf = requestAnimationFrame(frame); return; }
      const dt = Math.min(.07, (now - (last || now)) / 1000); last = now;
      step(now, dt);

      const c = cx, gl = glow.map(v => Math.round(Math.min(1, v) * 255)), gs = Math.min(1, (glow[0] + glow[1] + glow[2]) / 3);
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = makeGrad(c, 0, 0, 0, hz, [[0, '#020309'], [.65, '#070a1b'], [1, `rgb(${12 + (gl[0] * .09) | 0},${14 + (gl[1] * .07) | 0},${30 + (gl[2] * .09) | 0})`]]);
      c.fillRect(0, 0, W, hz);
      drawStars(c, stars, now / 1000);
      skyGrade(c, W, hz);

      // Smoke clouds illuminated by current sky glow & recent flash
      c.globalCompositeOperation = 'lighter';
      for (const m of smoke) {
        const k = 1 - m.age / m.life;
        c.globalAlpha = k * (.06 + gs * .16);
        c.drawImage(smokeSpr, m.x - m.r, m.y - m.r, m.r * 2, m.r * 2);
      }
      c.globalAlpha = 1;

      flashes = flashes.filter(q => {
        q.a *= Math.pow(.18, dt); if (q.a < .02) return false;
        const g = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r);
        g.addColorStop(0, `rgba(${q.col},${q.a * .34})`); g.addColorStop(1, `rgba(${q.col},0)`);
        c.fillStyle = g; c.fillRect(q.x - q.r, q.y - q.r, q.r * 2, q.r * 2);
        return true;
      });

      // Far mountain with subtle top-rim burst wash (no pale gray block)
      c.globalCompositeOperation = 'source-over';
      c.drawImage(landFar, 0, 0);
      if (gs > .04) {
        rc.globalCompositeOperation = 'source-over'; rc.clearRect(0, 0, W, hz);
        rc.drawImage(landFar, 0, 0);
        rc.globalCompositeOperation = 'source-in';
        rc.fillStyle = makeGrad(rc, 0, hz * .72, 0, hz * .92, [[0, `rgba(${gl[0]},${gl[1]},${gl[2]},${gs * .20})`], [1, 'rgba(0,0,0,0)']]);
        rc.fillRect(0, 0, W, hz);
        c.globalCompositeOperation = 'lighter'; c.drawImage(rimMask, 0, 0);
      }

      // Sparks, near mountain & pagoda silhouette
      c.globalCompositeOperation = 'lighter';
      c.drawImage(fx, 0, 0);
      c.globalCompositeOperation = 'source-over';
      c.drawImage(landNear, 0, 0);

      // Tiny glowing pagoda lantern halo
      const px = W * (phone() ? .14 : .11);
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = .45;
      c.drawImage(glowSpr, px - 14, hz - H * .13, 28, 28);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';

      // Lake reflection + drifting tiny festival lantern boats
      drawWaterReflect(c, cv, hz, W, H, now / 1000, { alpha: .52, rippleAmp: 1.8, lineCol: `${Math.max(120, gl[0])},${Math.max(130, gl[1])},${Math.max(170, gl[2])}` });
      for (const b of boats) {
        b.x += b.vx * dt; if (b.x > W + 15) b.x = -15; if (b.x < -15) b.x = W + 15;
        c.fillStyle = '#04060d'; c.fillRect(b.x - 4, b.y, 8, 1.8);
        c.fillStyle = `rgba(${b.col},.9)`; c.fillRect(b.x - 1, b.y - 1.5, 2, 1.6);
        c.fillStyle = `rgba(${b.col},.28)`; c.fillRect(b.x - 1, b.y + 3, 2, 6);
      }

      c.drawImage(film, 0, 0);
      if (!still() && !document.hidden) raf = requestAnimationFrame(frame);
    }

    function start() {
      if (on) return; on = true;
      if (!cv) { cv = document.createElement('canvas'); cv.id = 'hanabi-scene'; cv.setAttribute('aria-hidden', 'true'); cx = cv.getContext('2d'); fx = document.createElement('canvas'); fc = fx.getContext('2d'); }
      document.body.prepend(cv); size(); last = 0; next = 0;
      const tNow = performance.now();
      // Pre-warm bursts so fireworks & lit smoke appear immediately on first frame
      launch(tNow - 1200);
      for (let i = 0; i < 36; i++) step(tNow - (35 - i) * 35, .035);
      if (still()) frame(tNow); else raf = requestAnimationFrame(frame);
    }
    function stop() { on = false; if (raf) cancelAnimationFrame(raf); raf = 0; cv?.remove(); shells = []; sparks = []; smoke = []; flashes = []; }
    const sync = () => (root.dataset.pic === 'hanabi' && root.dataset.scene ? start() : stop());
    addEventListener('resize', () => { if (on) { size(); if (still()) frame(performance.now()); } });
    document.addEventListener('visibilitychange', () => { if (on && !document.hidden && !raf) raf = requestAnimationFrame(frame); });
    new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-pic', 'data-scene'] });
    if (document.body) sync(); else document.addEventListener('DOMContentLoaded', sync, { once: true });
  })();

  /* =========================================================================
     PART 4: SEA (tide) & CITY (city) (#night-scene)
     ========================================================================= */
  (() => {
    let cv = null, cx = null, raf = 0, last = 0, W = 0, H = 0, cur = '', S = null;

    function sea() {
      const hz = Math.round(H * (phone() ? .56 : .60));
      const mx = W * (phone() ? .74 : .76), my = H * (phone() ? .23 : .22);
      const mr = Math.max(15, Math.min(W, H) * .048);
      const [base, b] = mkCanvas(W, H);

      // Night sky brightening toward the moon's azimuth
      b.fillStyle = makeGrad(b, 0, 0, 0, hz, [[0, '#040a1d'], [.45, '#0e1b46'], [.82, '#222e62'], [1, '#3b3c6c']]);
      b.fillRect(0, 0, W, hz);
      const skyScatter = b.createRadialGradient(mx, my, mr, mx, my, Math.max(W, H) * .65);
      skyScatter.addColorStop(0, 'rgba(180,195,245,.22)'); skyScatter.addColorStop(.4, 'rgba(95,115,180,.07)'); skyScatter.addColorStop(1, 'rgba(0,0,0,0)');
      b.fillStyle = skyScatter; b.fillRect(0, 0, W, hz);
      skyGrade(b, W, hz);

      // Moon corona + crisp lunar disc with natural Maria
      const halo = b.createRadialGradient(mx, my, mr * .8, mx, my, mr * 5.2);
      halo.addColorStop(0, 'rgba(255,250,232,.46)'); halo.addColorStop(.25, 'rgba(210,220,255,.16)'); halo.addColorStop(1, 'rgba(180,200,255,0)');
      b.fillStyle = halo; b.fillRect(0, 0, W, hz);

      b.save();
      b.beginPath(); b.arc(mx, my, mr, 0, 6.283); b.clip();
      const mg = b.createRadialGradient(mx - mr * .25, my - mr * .25, mr * .1, mx, my, mr);
      mg.addColorStop(0, '#fffdf2'); mg.addColorStop(.78, '#ece6cf'); mg.addColorStop(1, '#c8c1a8');
      b.fillStyle = mg; b.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
      // Soft mottled lunar Maria (radial falloffs instead of cartoon oval spots)
      const mrng = makeRng(77);
      for (let i = 0; i < 26; i++) {
        const ang = mrng() * 6.283, dist = mrng() * mr * .68;
        const cxm = mx + Math.cos(ang) * dist, cym = my + Math.sin(ang) * dist, cr = mr * (.14 + mrng() * .28);
        const cg = b.createRadialGradient(cxm, cym, 0, cxm, cym, cr);
        cg.addColorStop(0, `rgba(110,105,94,${.035 + mrng() * .04})`);
        cg.addColorStop(1, 'rgba(110,105,94,0)');
        b.fillStyle = cg; b.beginPath(); b.arc(cxm, cym, cr, 0, 6.283); b.fill();
      }
      b.restore();

      // Craggy asymmetric distant island (left) & rocky lighthouse headland (right)
      const island = (x0, x1, h, col, seed, skew = .5) => {
        b.fillStyle = col; b.beginPath(); b.moveTo(x0, hz + 1);
        for (let x = x0; x <= x1; x += 3) {
          const k = (x - x0) / (x1 - x0);
          const arch = Math.pow(Math.sin(k * Math.PI), .75) * (1 + (k - .5) * skew);
          const crag = .45 + .55 * fbm1(k * 9, seed) + Math.abs(fbm1(k * 18, seed + 5) - .5) * .35;
          b.lineTo(x, hz - h * clamp(arch * crag, 0, 1.3));
        }
        b.lineTo(x1, hz + 1); b.closePath(); b.fill();
      };
      island(-W * .04, W * .35, H * .072, '#0b1334', 4.1, -.65);
      island(W * .76, W * 1.05, H * .042, '#070c22', 9.2, .75);

      // Tapered lighthouse on the right headland, moonlit on left edge, dark on right
      const lx = Math.round(W * .89), ly = hz - H * .026, lh = H * .058;
      b.fillStyle = makeGrad(b, lx - 4, 0, lx + 4, 0, [[0, '#3a4668'], [.45, '#171e38'], [1, '#070a18']]);
      b.beginPath(); b.moveTo(lx - 3.5, ly); b.lineTo(lx - 2, ly - lh); b.lineTo(lx + 2, ly - lh); b.lineTo(lx + 3.5, ly); b.closePath(); b.fill();
      b.fillStyle = '#070a18';
      b.fillRect(lx - 3.2, ly - lh - 2, 6.4, 2); // gallery
      b.fillRect(lx - 2, ly - lh - 5, 4, 3); // lantern roof

      // Ocean gradient + soft misty horizon seam
      b.fillStyle = makeGrad(b, 0, hz, 0, H, [[0, '#1e2c62'], [.35, '#0e1740'], [1, '#030616']]);
      b.fillRect(0, hz, W, H - hz);
      b.fillStyle = makeGrad(b, 0, hz - H * .03, 0, hz + H * .04, [[0, 'rgba(130,150,210,0)'], [.5, 'rgba(130,150,210,.12)'], [1, 'rgba(130,150,210,0)']]);
      b.fillRect(0, hz - H * .03, W, H * .07);

      // Subtle coastal surf foam near headland rocks
      b.fillStyle = 'rgba(195,215,255,.16)';
      b.fillRect(W * .79, hz, W * .21, 1.2);

      const n = phone() ? .65 : 1;
      const stars = makeStars(Math.round(95 * n), W, hz * .82, 101, mx, my, mr * 4.5);
      const clouds = [
        { img: makeCloudSprite(Math.round(W * .38), Math.round(hz * .16), '215,222,250', '35,48,95', 31), x: W * .52, y: hz * .10, v: W * .0035 },
        { img: makeCloudSprite(Math.round(W * .32), Math.round(hz * .14), '155,170,220', '22,30,68', 47), x: W * .08, y: hz * .24, v: W * .0025 },
        { img: makeCloudSprite(Math.round(W * .30), Math.round(hz * .13), '165,180,228', '24,33,72', 63), x: W * .35, y: hz * .32, v: W * .002 }
      ];
      const beamGlow = makeGlowSprite(64, 'rgba(255,232,165,.85)', 'rgba(255,215,130,.28)', 'rgba(255,200,110,0)');
      const glints = Array.from({ length: Math.round(240 * n) }, () => {
        const d = Math.pow(Math.random(), 1.35);
        // Box-Muller-like center concentration for natural Cox-Munk glitter cone
        const u = (Math.random() + Math.random() + Math.random()) / 3 * 2 - 1;
        return { d, y: hz + 2 + d * (H - hz - 4), u, f: R(1.1, 3.2), o: R(0, 6.28) };
      });
      const swells = Array.from({ length: Math.round(70 * n) }, () => {
        const d = Math.pow(Math.random(), 1.2);
        return { d, y: hz + 3 + d * (H - hz - 5), x: Math.random() * W, l: (12 + d * 64) * (W / 900), v: R(4, 11) * (W / 900) };
      });
      const boat = { x: .24, v: 1 / 120 };
      const film = makeFilmOverlay(W, H, .34, 7);

      haze(base, 'all');
      return (c, t, dt) => {
        c.drawImage(base, 0, 0);
        drawStars(c, stars, t);
        for (const cl of clouds) {
          cl.x += cl.v * dt; if (cl.x > W + 10) cl.x = -cl.img.width - 10;
          c.globalAlpha = .7; c.drawImage(cl.img, cl.x, cl.y);
        }
        c.globalAlpha = 1;

        // Distant horizon freighter lights for ocean scale
        const sx = W * .44;
        c.fillStyle = 'rgba(255,235,190,.65)'; c.fillRect(sx, hz - 1.5, 1.5, 1.5);
        c.fillStyle = 'rgba(255,95,95,.55)'; c.fillRect(sx + 3, hz - 1.2, 1.2, 1.2);

        // Rotating volumetric lighthouse beam
        const rot = Math.cos(t * .75), lyTop = ly - lh - 3.5;
        if (Math.abs(rot) > .15) {
          c.globalCompositeOperation = 'lighter';
          const dir = rot > 0 ? -1 : 1, len = W * .38 * Math.abs(rot), spread = H * .036;
          const bg = makeGrad(c, lx, 0, lx + dir * len, 0, [[0, `rgba(255,232,165,${.16 * Math.abs(rot)})`], [.5, `rgba(255,220,145,${.05 * Math.abs(rot)})`], [1, 'rgba(255,210,130,0)']]);
          c.fillStyle = bg;
          c.beginPath(); c.moveTo(lx, lyTop); c.lineTo(lx + dir * len, lyTop - spread); c.lineTo(lx + dir * len, lyTop + spread * .65); c.closePath(); c.fill();
          c.globalCompositeOperation = 'source-over';
        }
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = .45 + .5 * Math.abs(rot);
        c.drawImage(beamGlow, lx - 10, lyTop - 10, 20, 20);
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';

        // Soft tapered ocean swells & troughs (no 1px wireframe sticks)
        for (const wv of swells) {
          wv.x += wv.v * dt; if (wv.x > W + wv.l) wv.x = -wv.l;
          const sg = makeGrad(c, wv.x, 0, wv.x + wv.l, 0, [[0, 'rgba(130,165,230,0)'], [.5, `rgba(130,165,230,${.04 + .06 * wv.d})`], [1, 'rgba(130,165,230,0)']]);
          c.fillStyle = sg; c.fillRect(wv.x, wv.y, wv.l, .8 + wv.d * 1.2);
          c.fillStyle = `rgba(3,6,20,${.10 + .14 * wv.d})`;
          c.fillRect(wv.x + wv.l * .1, wv.y + 1.5, wv.l * .8, 1 + wv.d * 1.4);
        }

        // Cox-Munk moon glitter path (soft column glow + tapered specular ripples)
        c.globalCompositeOperation = 'lighter';
        const colW = W * .15;
        c.fillStyle = makeGrad(c, mx - colW, 0, mx + colW, 0, [[0, 'rgba(255,240,200,0)'], [.5, 'rgba(255,240,200,.05)'], [1, 'rgba(255,240,200,0)']]);
        c.fillRect(mx - colW, hz, colW * 2, H - hz);
        for (const q of glints) {
          const al = Math.sin(t * q.f + q.o);
          if (al < .05) continue;
          const cone = W * (.022 + .14 * q.d);
          const x = mx + q.u * cone + Math.sin(t * .5 + q.o) * cone * .08;
          const a = al * (.75 - Math.abs(q.u) * .6) * (.5 + .5 * (1 - q.d * .25));
          if (a <= .02) continue;
          const gw = 2.4 + q.d * 15, gh = .9 + q.d * 1.2;
          const gg = makeGrad(c, x - gw * .5, 0, x + gw * .5, 0, [[0, 'rgba(255,244,212,0)'], [.5, `rgba(255,244,212,${a})`], [1, 'rgba(255,244,212,0)']]);
          c.fillStyle = gg; c.fillRect(x - gw * .5, q.y, gw, gh);
        }
        c.globalCompositeOperation = 'source-over';

        // Drifting gaff-rigged sailboat: moonward luff catches silver rim, leeward side dark, warm cabin porthole + wake
        boat.x += boat.v * dt; if (boat.x > 1.12) boat.x = -.12;
        const bx = boat.x * W, by = hz + (H - hz) * .16 + Math.sin(t * 1.2) * 1.4;
        const bs = Math.max(.62, Math.min(W, H) / 760), tilt = Math.sin(t * 1.05) * .035;
        // Subtle water wake behind stern
        c.strokeStyle = 'rgba(170,195,245,.16)'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(bx - 18 * bs, by + 4 * bs); c.lineTo(bx - 52 * bs, by + 9 * bs);
        c.moveTo(bx - 18 * bs, by + 4 * bs); c.lineTo(bx - 46 * bs, by + 2 * bs); c.stroke();

        for (const flip of [1, -1]) {
          c.save(); c.translate(bx, by); c.scale(bs, flip * bs); c.rotate(tilt * flip);
          c.globalAlpha = flip > 0 ? 1 : .24;
          c.fillStyle = '#05091c';
          c.beginPath(); c.moveTo(-22, 0); c.lineTo(22, 0); c.lineTo(15, 7); c.lineTo(-16, 7); c.closePath(); c.fill();
          c.fillRect(-1, -46, 2, 46);
          // Mainsail & jib
          c.beginPath(); c.moveTo(2, -44); c.lineTo(2, -3); c.lineTo(22, -3); c.closePath(); c.fill();
          c.beginPath(); c.moveTo(-2, -38); c.lineTo(-2, -3); c.lineTo(-17, -3); c.closePath(); c.fill();
          if (flip > 0) {
            // Silver moon rim on right (moonward) sail edge + warm cabin light
            c.strokeStyle = 'rgba(220,230,255,.35)'; c.lineWidth = 1;
            c.beginPath(); c.moveTo(2, -44); c.lineTo(22, -3); c.stroke();
            c.fillStyle = 'rgba(255,195,110,.9)'; c.fillRect(-5, 2, 2.5, 2);
            c.fillStyle = 'rgba(255,245,210,.7)'; c.fillRect(-.7, -47, 1.4, 1.4);
          }
          c.restore();
        }
        c.globalAlpha = 1;
        c.drawImage(film, 0, 0);
      };
    }

    function city() {
      const hz = Math.round(H * (phone() ? .74 : .76));
      const [base, b] = mkCanvas(W, H), [win, w] = mkCanvas(W, H);
      const cell = Math.max(2, Math.round(Math.min(W, H) / 230));
      const wins = [], beacons = [];

      // Twilight-to-midnight sky with warm urban glow dome near horizon
      b.fillStyle = makeGrad(b, 0, 0, 0, hz, [[0, '#040618'], [.35, '#13113e'], [.68, '#381e59'], [.88, '#7a3763'], [1, '#b65c6e']]);
      b.fillRect(0, 0, W, hz);
      skyGrade(b, W, hz);

      // True transparent crescent moon via offscreen destination-out (no dark disc blocking stars!)
      const mx0 = W * .18, my0 = H * .15, mr0 = Math.max(10, Math.min(W, H) * .034);
      const [mc, mg] = mkCanvas(Math.ceil(mr0 * 4), Math.ceil(mr0 * 4)), mcC = mc.width / 2;
      const halo = mg.createRadialGradient(mcC, mcC, mr0 * .5, mcC, mcC, mr0 * 2);
      halo.addColorStop(0, 'rgba(255,242,210,.26)'); halo.addColorStop(1, 'rgba(255,235,195,0)');
      mg.fillStyle = halo; mg.fillRect(0, 0, mc.width, mc.height);
      const [disc, dg] = mkCanvas(Math.ceil(mr0 * 2.4), Math.ceil(mr0 * 2.4)), dC = disc.width / 2;
      dg.fillStyle = '#fff4d6'; dg.beginPath(); dg.arc(dC, dC, mr0, 0, 6.283); dg.fill();
      dg.globalCompositeOperation = 'destination-out';
      dg.beginPath(); dg.arc(dC + mr0 * .44, dC - mr0 * .18, mr0 * .9, 0, 6.283); dg.fill();
      b.drawImage(mc, mx0 - mcC, my0 - mcC);
      b.drawImage(disc, mx0 - dC, my0 - dC);

      const WCOL = ['#ffd88a', '#ffe8ba', '#9fd6ff', '#ffb076', '#f2c8ff'];
      const rng = makeRng(2026);
      const layers = [
        { h0: .32, h1: .56, col: '#221c52', wMin: .035, wMax: .065, lit: .14, gap: 0, haze: 'rgba(130,75,130,.22)' },
        { h0: .22, h1: .52, col: '#131036', wMin: .042, wMax: .082, lit: .32, gap: .006, haze: 'rgba(90,50,105,.18)' },
        { h0: .14, h1: .40, col: '#08071b', wMin: .052, wMax: .095, lit: .38, gap: .012, haze: null }
      ];

      layers.forEach((L, li) => {
        let x = -rng() * W * .03;
        while (x < W) {
          const bw = W * R(L.wMin, L.wMax), bh = H * R(L.h0, L.h1), top = hz - bh;
          b.fillStyle = L.col;
          b.fillRect(x, top, bw, bh);

          // Architectural roof variety: stepped crowns, slanted roofs, water tanks, spires
          const crown = rng();
          if (crown < .32 && bw > cell * 8) {
            b.fillRect(x + bw * .18, top - bh * .07, bw * .64, bh * .07);
            if (rng() < .5) b.fillRect(x + bw * .34, top - bh * .12, bw * .32, bh * .05);
          } else if (crown < .5) {
            b.beginPath(); b.moveTo(x, top); b.lineTo(x + bw, top - bh * .06); b.lineTo(x + bw, top); b.closePath(); b.fill();
          } else if (crown < .66 && li === 1) {
            // Rooftop water tank on stilts
            b.fillRect(x + bw * .22, top - cell * 3, cell * 2.2, cell * 2);
          }
          if (bh > H * (L.h1 - .08)) {
            const sx = x + bw * .5, sy = top - bh * .14;
            b.fillRect(sx - .8, sy, 1.6, bh * .14);
            beacons.push({ x: sx, y: sy, o: rng() * 6.28 });
          }

          // Organic window clusters with dark mechanical floors (not uniform polka-dot grids)
          if (L.lit > 0) {
            const stepY = cell * (li === 2 ? 3.1 : 2.7), stepX = cell * (li === 2 ? 2.8 : 2.4);
            const warmBias = rng() < .65;
            let floorIdx = 0;
            for (let y = top + cell * 3; y < hz - cell * 5; y += stepY, floorIdx++) {
              if (floorIdx % 11 === 5) continue; // dark mechanical floor band
              const floorLit = rng() < .68 ? L.lit * (0.7 + rng() * .8) : L.lit * .18;
              let run = rng() < .35;
              for (let wx = x + cell * 1.4; wx < x + bw - cell * 2.2; wx += stepX) {
                if (rng() < .32) run = rng() < floorLit;
                if (run || rng() < floorLit * .4) {
                  const col = warmBias ? (rng() < .8 ? WCOL[rng() < .5 ? 0 : 1] : WCOL[3]) : WCOL[(rng() * WCOL.length) | 0];
                  wins.push({ x: wx, y, on: true, c: col, a: .45 + rng() * .48, w: cell * (li === 2 ? 1.3 : 1.05), h: cell * 1.5 });
                } else if (rng() < .15) {
                  wins.push({ x: wx, y, on: false, c: WCOL[0], a: .65, w: cell * 1.1, h: cell * 1.5 });
                }
              }
            }
          }
          x += bw + (L.gap ? rng() * W * L.gap : 0);
        }
        // Atmospheric perspective mist between skyline depths
        if (L.haze) {
          b.fillStyle = makeGrad(b, 0, hz - H * .32, 0, hz, [[0, 'rgba(0,0,0,0)'], [1, L.haze]]);
          b.fillRect(0, hz - H * .32, W, H * .32);
        }
      });

      // Elevated viaduct + piers + waterfront seawall
      const railY = hz - H * .045;
      b.fillStyle = '#070616';
      b.fillRect(0, railY, W, H * .011);
      for (let px = W * .06; px < W; px += W * .14) b.fillRect(px, railY, Math.max(2, W * .005), hz - railY);
      b.fillStyle = '#040410';
      b.fillRect(0, hz - 3, W, 5);

      // Calm harbor / waterfront at bottom reflecting city glow
      b.fillStyle = makeGrad(b, 0, hz, 0, H, [[0, '#1c1236'], [.45, '#0b0922'], [1, '#03030d']]);
      b.fillRect(0, hz, W, H - hz);

      const paintWin = q => {
        w.clearRect(q.x, q.y, q.w + .5, q.h + .5);
        if (q.on) { w.fillStyle = q.c; w.globalAlpha = q.a; w.fillRect(q.x, q.y, q.w, q.h); w.globalAlpha = 1; }
      };
      wins.forEach(paintWin);

      haze(base, 'all');
      // Pre-bake smooth blurred waterfront reflection (downscaled flipped skyline + windows, zero barcode stripes)
      const [skyBake, sb] = mkCanvas(W, hz);
      sb.drawImage(base, 0, 0, W, hz, 0, 0, W, hz);
      sb.drawImage(win, 0, 0, W, hz, 0, 0, W, hz);
      const rw = Math.max(80, Math.round(W * .22)), rh = Math.max(40, Math.round((H - hz) * .28));
      const [smallRef, sr] = mkCanvas(rw, rh);
      sr.translate(0, rh); sr.scale(1, -1);
      sr.drawImage(skyBake, 0, Math.max(0, hz - (H - hz) * 1.4), W, Math.min(hz, (H - hz) * 1.4), 0, 0, rw, rh);
      const [waterRef, wr] = mkCanvas(W, H - hz);
      wr.globalAlpha = .58;
      wr.drawImage(smallRef, 0, 0, W, H - hz);
      wr.globalAlpha = 1;
      wr.fillStyle = makeGrad(wr, 0, 0, 0, H - hz, [[0, 'rgba(10,8,28,.35)'], [.45, 'rgba(6,5,18,.62)'], [1, 'rgba(2,2,10,.92)']]);
      wr.fillRect(0, 0, W, H - hz);

      const n = phone() ? .65 : 1;
      const stars = makeStars(Math.round(50 * n), W, H * .36, 88);
      const clouds = [
        { img: makeCloudSprite(Math.round(W * .38), Math.round(hz * .15), '175,130,185', '25,20,58', 19), x: W * .10, y: H * .08, v: W * .003 },
        { img: makeCloudSprite(Math.round(W * .34), Math.round(hz * .14), '195,140,180', '28,22,62', 37), x: W * .58, y: H * .18, v: W * .0022 }
      ];
      const lights = [{ x: W * .28, o: 0 }, { x: W * .72, o: 2.3 }];
      const train = { x: .18 * W, at: 0 }, plane = { x: -1, at: 4, y: 0 };
      const cars = Array.from({ length: Math.round(14 * n) }, (_, i) => ({
        x: Math.random() * W, dir: i % 2 ? 1 : -1, v: W * R(.018, .035)
      }));
      const lamps = Array.from({ length: Math.round(W / (phone() ? 32 : 42)) }, (_, i) => (i + .5) * (W / Math.round(W / (phone() ? 32 : 42))));
      const film = makeFilmOverlay(W, H, .35, 7);

      return (c, t, dt) => {
        c.drawImage(base, 0, 0);
        drawStars(c, stars, t);

        // Soft volumetric searchlights
        c.globalCompositeOperation = 'lighter';
        for (const l of lights) {
          const ang = Math.sin(t * .22 + l.o) * .45, len = H * 1.05, sp = .042;
          c.save(); c.translate(l.x, hz); c.rotate(ang);
          c.fillStyle = makeGrad(c, 0, 0, 0, -len, [[0, 'rgba(205,210,255,.10)'], [.5, 'rgba(185,195,255,.04)'], [1, 'rgba(185,195,255,0)']]);
          c.beginPath(); c.moveTo(-2, 0); c.lineTo(-len * sp, -len); c.lineTo(len * sp, -len); c.lineTo(2, 0); c.closePath(); c.fill();
          c.restore();
        }
        c.globalCompositeOperation = 'source-over';

        for (const cl of clouds) {
          cl.x += cl.v * dt; if (cl.x > W + 10) cl.x = -cl.img.width - 10;
          c.globalAlpha = .62; c.drawImage(cl.img, cl.x, cl.y);
        }
        c.globalAlpha = 1;

        if (Math.random() < dt * 5 && wins.length) {
          const q = wins[(Math.random() * wins.length) | 0];
          if (q) { q.on = !q.on; paintWin(q); }
        }
        c.globalAlpha = { morning: .4, afternoon: .25 }[phase()] || 1; c.drawImage(win, 0, 0); c.globalAlpha = 1; // fewer lit windows by day

        // Red aircraft warning beacons on tall spires
        for (const k of beacons) {
          const a = Math.max(0, Math.sin(t * 2.1 + k.o));
          if (a < .06) continue;
          const g = c.createRadialGradient(k.x, k.y, 0, k.x, k.y, 5.5);
          g.addColorStop(0, `rgba(255,65,75,${a})`); g.addColorStop(1, 'rgba(255,65,75,0)');
          c.fillStyle = g; c.fillRect(k.x - 6, k.y - 6, 12, 12);
        }

        // Distant blinking airplane
        if (plane.x < 0 && t > plane.at) { plane.x = 0; plane.y = H * R(.08, .24); }
        if (plane.x >= 0) {
          plane.x += W * .028 * dt;
          const px = plane.x, py = plane.y - plane.x * .02;
          c.fillStyle = `rgba(255,255,255,${Math.sin(t * 6) > .55 ? .95 : .2})`; c.fillRect(px, py, 2, 2);
          c.fillStyle = 'rgba(255,80,80,.75)'; c.fillRect(px - 4, py + 1, 1.5, 1.5);
          if (px > W + 10) { plane.x = -1; plane.at = t + R(12, 26); }
        }

        // Commuter train gliding along viaduct
        if (train.x < 0 && t > train.at) train.x = 0;
        if (train.x >= 0) {
          train.x += W * .24 * dt;
          const len = W * .28, tx = train.x - len, ty = railY - cell * 2.8, th = cell * 2.8;
          c.fillStyle = '#09081b'; c.fillRect(tx, ty, len, th);
          c.fillStyle = 'rgba(255,228,165,.92)';
          for (let wx = tx + cell; wx < tx + len - cell * 2; wx += cell * 2.6) {
            if ((wx - tx) % (len / 5) > cell * 1.8) c.fillRect(wx, ty + cell * .7, cell * 1.5, cell * 1.1);
          }
          c.fillStyle = '#fff5cc'; c.fillRect(tx + len - 2, ty + th * .45, 2.2, 1.8);
          if (tx > W + 20) { train.x = -1; train.at = t + R(8, 16); }
        }

        // Waterfront promenade streetlights + tiny moving cars for skyscraper scale
        for (const lx of lamps) {
          c.fillStyle = 'rgba(255,210,135,.85)'; c.fillRect(lx, hz - 5, 1.5, 1.5);
          c.fillStyle = 'rgba(255,200,120,.16)'; c.fillRect(lx - 1.5, hz + 2, 4, 14);
        }
        for (const cr of cars) {
          cr.x += cr.dir * cr.v * dt;
          if (cr.x > W + 10) cr.x = -10; if (cr.x < -10) cr.x = W + 10;
          c.fillStyle = cr.dir > 0 ? 'rgba(255,240,200,.85)' : 'rgba(255,75,75,.85)';
          c.fillRect(cr.x, hz - 2.2, 2.4, 1.2);
        }

        // Smeared harbor reflections + dark water ripples
        c.drawImage(waterRef, 0, hz);
        const deep = H - hz;
        for (let i = 0; i < 18; i++) {
          const d = Math.pow(i / 18, 1.4), y = hz + 3 + d * (deep - 5);
          c.fillStyle = `rgba(3,4,12,${.14 + .18 * d})`;
          c.fillRect(0, y + Math.sin(t + i) * .8, W, 1 + d * 2);
        }
        c.drawImage(film, 0, 0);
      };
    }

    const SC = { tide: sea, city };
    function size() {
      const [w, h] = fitSize(phone() ? .56 : .62, 300);
      if (w === W && h === H && S) return;
      W = cv.width = w; H = cv.height = h; S = seeded(() => SC[cur]());
    }
    function frame(now) {
      raf = 0; if (!cur || !S) return;
      if (phaseChanged('night')) { W = 0; size(); }
      if (now - last < 1000 / sceneFps(phone() ? 24 : 30) - 2 && !still()) { raf = requestAnimationFrame(frame); return; }
      const dt = Math.min(.08, (now - (last || now)) / 1000); last = now;
      S(cx, now / 1000, dt);
      if (!still() && !document.hidden) raf = requestAnimationFrame(frame);
    }
    function start(k) {
      if (!cv) { cv = document.createElement('canvas'); cv.id = 'night-scene'; cv.setAttribute('aria-hidden', 'true'); cx = cv.getContext('2d'); }
      if (cur !== k) { cur = k; S = null; }
      if (!cv.isConnected) document.body.prepend(cv);
      size(); last = 0; if (!raf) raf = requestAnimationFrame(frame);
    }
    function stop() { cur = ''; S = null; if (raf) cancelAnimationFrame(raf); raf = 0; cv?.remove(); }
    const sync = () => { const k = root.dataset.pic; root.dataset.scene && SC[k] ? start(k) : stop(); };
    addEventListener('resize', () => { if (cur) { size(); if (still()) frame(performance.now()); } });
    document.addEventListener('visibilitychange', () => { if (cur && !document.hidden && !raf) raf = requestAnimationFrame(frame); });
    new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-pic', 'data-scene'] });
    if (document.body) sync(); else document.addEventListener('DOMContentLoaded', sync, { once: true });
  })();
})();
