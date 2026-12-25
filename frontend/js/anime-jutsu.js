/* LockInLah - Anime Jutsu tab of the Anime Cam page. Hand signs start a technique; the domains replace your background and leave you in front.
   The camera, hand finding and graphics effects come from cam-kit.js. */
(function () {
  const K = window.camKit, { CAM, toPx, fx, esc } = K, HI_KEY = 'amlq-jutsu-hi-v1';
  const SPELLS = [
    { id: 'rasengan', name: 'Rasengan', jp: '螺旋丸', gesture: 'Open palm', color: '#4cc3ff', rgb: '76,195,255' },
    { id: 'chidori', name: 'Chidori', jp: '千鳥', gesture: 'Fist (side)', color: '#8fb8ff', rgb: '143,184,255' },
    { id: 'fireball', name: 'Fireball Jutsu', jp: '豪火球の術', gesture: 'Rock sign', color: '#ff8a3c', rgb: '255,138,60' },
    { id: 'musou', name: 'Electro Sword', jp: '無想の一太刀', gesture: 'Fist on chest → pull out', color: '#c46bff', rgb: '196,107,255', sword: true },
    { id: 'purple', name: 'Hollow Purple', jp: '虚式「茈」', gesture: 'Two open palms', color: '#c07bff', rgb: '192,123,255' },
    { id: 'void', name: 'Unlimited Void', jp: '無量空処', gesture: 'Peace / crossed fingers', color: '#8ea2ff', rgb: '142,162,255', domain: true },
    { id: 'shrine', name: 'Malevolent Shrine', jp: '伏魔御厨子', gesture: 'Hands clasped', color: '#ff4a3d', rgb: '255,74,61', domain: true }
  ];
  const spell = id => SPELLS.find(s => s.id === id) || null;
  const STATE = {
    mode: 'free', demo: '', active: '', charge: 0, readyDing: false, purpleMerged: false,
    cooldownUntil: 0, waitSign: '', letGoAt: 0,
    battle: 0, muted: false, lines: false, score: 0, combo: 0, left: 60, want: null, over: false,
    hi: Number(localStorage.getItem(HI_KEY)) || 0, dom: '', open: 0, domainUntil: 0,
    shake: 0, flash: 0, flashColor: '255,255,255', impact: 0, impactColor: '255,255,255', title: null
  };
  /* Raiden Shogun Electro Sword (Musou Isshin) state: '' | 'seal' (fist on chest) | 'drawn' (pulled out, swinging left/right) */
  const sword = { stage: '', origin: null, handId: null, angle: -1.57, lastSwing: 0, lastPx: 0, openAt: 0, drawProg: 0 };
  const slashes = [], rifts = [];
  let timer = 0, lastThrow = 0, lastAt = 0;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (a = 1, b = 0) => b + Math.random() * (a - b), ease = v => 1 - (1 - clamp(v)) ** 3;

  /* ---------- sound: jutsu-sound.js makes it, loaded the first time it is needed ---------- */
  let sound = null, soundCtx = null, soundAsk = null;
  const side = x => clamp((x / (CAM.wide || 1) - .5) * 1.7, -1, 1);
  function wantSound() {
    if (STATE.muted) return null;
    if (sound) { if (soundCtx.state === 'suspended') soundCtx.resume().catch(() => {}); return sound; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    soundAsk ||= new Promise((ok, no) => { if (window.makeJutsuSound) return ok(); const e = document.createElement('script'); e.src = './frontend/js/jutsu-sound.js?v=2'; e.onload = ok; e.onerror = () => { e.remove(); no(); }; document.head.append(e); })
      .then(() => { soundCtx = new AC(); sound = window.makeJutsuSound(soundCtx); if (STATE.active && !STATE.muted) sound.start(STATE.active, side(hand.x)); }).catch(() => { soundAsk = null; });
    return null;
  }
  const quiet = () => sound?.stop();

  /* ---------- reading hand signs: joint-curl angles + normalized palm ratios + anatomical anchors ---------- */
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const jointCos = (a, b, c) => {
    const ux = b.x - a.x, uy = b.y - a.y, vx = c.x - b.x, vy = c.y - b.y;
    const d = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    return d > 1e-4 ? (ux * vx + uy * vy) / d : 0;
  };
  function readHand(lm) {
    const q = lm.map(toPx);
    const mid = ids => ids.reduce((s, i) => ({ x: s.x + q[i].x / ids.length, y: s.y + q[i].y / ids.length }), { x: 0, y: 0 });
    const palm = mid([0, 5, 9, 13, 17]);
    const size = Math.max(dist(q[0], q[9]), dist(q[5], q[17]) * 1.2, 1);
    const chains = [[5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
    const up = [], curled = [];
    for (const [mcp, pip, , tip] of chains) {
      const ratio = dist(q[tip], q[0]) / Math.max(1, dist(q[pip], q[0]));
      const straight = jointCos(q[mcp], q[pip], q[tip]);
      const tipPalm = dist(q[tip], palm) / size;
      const isUp = (ratio > 1.12 && straight > .34 && tipPalm > .82) || (ratio > 1.24 && straight > .12 && tipPalm > .92);
      const isCurled = !isUp && (ratio < 1.07 || straight < .22 || tipPalm < .78);
      up.push(isUp);
      curled.push(isCurled);
    }
    const thumbOut = dist(q[4], q[17]) > dist(q[3], q[17]) * 1.06 && dist(q[4], q[5]) > size * .42;
    const open = up.every(Boolean);
    const fist = curled.every(Boolean) && [8, 12, 16, 20].every(i => dist(q[i], palm) < size * 1.05);
    const crossed = up[0] && up[1] && curled[2] && curled[3] && dist(q[8], q[12]) < size * .46;
    const knuckles = mid([5, 9, 13, 6, 10]);
    const cup = { x: palm.x * .62 + q[9].x * .38, y: palm.y * .62 + q[9].y * .38 };
    const firePt = { x: (q[8].x + q[20].x) * .3 + q[9].x * .4, y: Math.min(q[8].y, q[20].y, q[9].y) - size * .18 };
    const voidPt = { x: (q[8].x + q[12].x) * .5, y: (q[8].y + q[12].y) * .5 };
    return {
      q, f: up, up, curled, thumbOut, open, fist, crossed,
      palm, cup, knuckles, firePt, voidPt, wrist: q[0], size, id: lm.id, conf: lm.conf ?? 1
    };
  }

  /* clasped hands often occlude one another, so track genuine inward closure in front of the user (not hands exiting frame) */
  const clasp = { near: 0, on: false, two: 0, other: 0, gap: 9, shut: 0, met: 0, was: [], close: 0, jump: 0, edge: false, mid: null };
  function inChestZone(h, W, H) {
    if (!h) return false;
    const nx = h.palm.x / Math.max(1, W), ny = h.palm.y / Math.max(1, H);
    return nx >= .30 && nx <= .70 && ny >= .45 && ny <= .90;
  }
  function anchorFor(id, h) {
    if (!h) return null;
    if (id === 'rasengan') return h.cup;
    if (id === 'chidori' || id === 'musou') return h.knuckles;
    if (id === 'fireball') return h.firePt;
    if (id === 'void') return h.voidPt;
    return h.palm;
  }
  function readSign(now, handsInput) {
    const rawHands = handsInput || CAM.hands;
    const h = rawHands.map(readHand), none = { id: '', at: h.map(x => x.palm), size: h[0]?.size || 0, hands: h, gap: 9 };
    const W = CAM.wide || 1, H = CAM.high || 1;
    /* one at a time: while the Electro Sword is sealed or drawn, stay locked to it until the user opens their hand (lets go) */
    if (sword.stage && h.length) {
      const sh = h.find(x => x.id === sword.handId) || h[0];
      const stillGripping = sh.fist || (sh.up.filter(Boolean).length <= 1 && sh.curled.filter(Boolean).length >= 2);
      if (stillGripping) {
        return { ...none, id: 'musou', at: [sh.knuckles], size: sh.size, wrist: sh.wrist, handRef: sh };
      }
      return { ...none, id: '', at: [sh.knuckles], size: sh.size, wrist: sh.wrist, handRef: sh };
    }
    if (h.length >= 2) {
      /* keep left hand first and right hand second so Blue & Red never randomly swap sides */
      const pair = h[0].palm.x <= h[1].palm.x ? [h[0], h[1]] : [h[1], h[0]];
      const avgSize = (pair[0].size + pair[1].size) / 2;
      const gap = dist(pair[0].palm, pair[1].palm) / avgSize;
      const was = clasp.was;
      if (!was.length || was[was.length - 1].gap !== gap) was.push({ t: now, gap });
      while (was.length && now - was[0].t > 1200) was.shift();
      const leap = gap - clasp.gap;
      clasp.gap = gap;
      clasp.shut = Math.max(...was.map(w => w.gap)) - gap;
      const mid = { x: (pair[0].palm.x + pair[1].palm.x) / 2, y: (pair[0].palm.y + pair[1].palm.y) / 2 };
      clasp.mid = mid;
      if (clasp.close && now - clasp.close < 280 && leap > 1.45 && gap > 1.8) clasp.jump = now;
      if (clasp.jump && now - clasp.jump < 900) return { ...none, id: 'shrine', at: [mid], size: avgSize };
      clasp.jump = 0;
      if (gap < 1.65 && clasp.shut > .55) clasp.close = now;
      clasp.edge = pair.some(x => x.palm.y > H * .86 || x.palm.x < W * .08 || x.palm.x > W * .92);
      clasp.met = 0;
      clasp.two = now;
      if (gap < 1.55) clasp.near = now;
      clasp.on = gap < 1.02 && !clasp.edge;
      if (clasp.on) return { ...none, id: 'shrine', at: [mid], size: avgSize };
      const purpleHold = steady === 'purple' && gap >= 1.0 && !pair[0].fist && !pair[1].fist && (pair[0].up.filter(Boolean).length >= 3 && pair[1].up.filter(Boolean).length >= 3);
      if ((pair[0].open && pair[1].open) || purpleHold) {
        return { ...none, id: 'purple', gap, at: [pair[0].cup, pair[1].cup, mid], size: avgSize, hands: pair };
      }
    } else if (h.length === 1) {
      const f = h[0].f;
      if (!(f[0] && !f[2] && f[1] !== f[3])) clasp.other = now;
      if (now - clasp.near < 300 && !clasp.edge) clasp.on = true;
      if (clasp.on && (h[0].open || now - clasp.other > 360 || now - clasp.two > 3200)) clasp.on = false;
      if (clasp.on) return { ...none, id: 'shrine', at: [h[0].palm], size: h[0].size };
    } else if (now - clasp.near > 420) {
      clasp.on = false;
    }
    if (h.length < 2 && clasp.jump && now - clasp.jump < 900) { clasp.met = now; clasp.jump = 0; }
    if (h.length < 2 && !clasp.met && now - clasp.two < 550 && !clasp.edge && (clasp.gap < 1.35 || (clasp.gap < 2.4 && clasp.shut > .85))) clasp.met = now;
    if (clasp.met && (h.length >= 2 || now - clasp.met > 2600 || (h.length === 1 && h[0].open && now - clasp.met > 350))) clasp.met = 0;
    if (clasp.met) return { ...none, id: 'shrine', at: clasp.mid ? [clasp.mid] : none.at };
    for (const x of h) {
      const wantSword = x.fist && STATE.active !== 'chidori' && inChestZone(x, W, H);
      const id = (x.up[0] && x.up[1] && x.curled[2] && x.curled[3]) ? 'void'
        : (x.up[0] && x.up[3] && x.curled[1] && x.curled[2]) ? 'fireball'
          : wantSword ? 'musou'
            : x.fist ? 'chidori'
              : x.open ? 'rasengan'
                : '';
      if (id) return { ...none, id, at: [anchorFor(id, x)], size: x.size, wrist: x.wrist, handRef: x };
    }
    return none;
  }

  /* temporal vote filter: rejects 1-frame misreads while keeping genuine sign transitions snappy */
  const votes = []; let steady = '', steadyAt = 0;
  function settle(id, now, fresh) {
    if (fresh) votes.push({ id, t: now });
    while (votes.length && now - votes[0].t > 320) votes.shift();
    const n = {};
    votes.forEach(v => { n[v.id] = (n[v.id] || 0) + 1; });
    if (n[steady]) {
      let lastT = now;
      for (let i = votes.length - 1; i >= 0; i--) if (votes[i].id === steady) { lastT = votes[i].t; break; }
      steadyAt = Math.max(steadyAt, lastT);
    }
    let top = '';
    for (const k in n) if (k && (!top || n[k] > n[top])) top = k;
    if (top && top !== steady) {
      const first = votes.find(v => v.id === top);
      const span = now - first.t, share = n[top] / votes.length;
      const needSpan = spell(top)?.domain ? 185 : 95;
      if (n[top] >= 3 && share >= .58 && span >= needSpan) { steady = top; steadyAt = now; }
    }
    if (steady && now - steadyAt > 440) steady = '';
    return steady;
  }

  /* ---------- sparks, debris & floating embers ---------- */
  const sparks = [], debris = [];
  function spark(x, y, rgb, n, speed, up = 0, inward = 0, ringR = 0) {
    for (let i = 0; i < n && sparks.length < 320; i++) {
      const a = rnd(6.283), v = rnd(1.3, .35) * speed;
      if (inward) {
        const d = rnd(1.55, .75) * inward;
        sparks.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: -Math.cos(a) * d * .09, vy: -Math.sin(a) * d * .09, r: rnd(2.8, 1.1), life: 1, fade: .072, rgb, pull: 1, swirl: ringR ? (Math.random() < .5 ? 1 : -1) * .16 : 0, cx: x, cy: y });
      } else {
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, r: rnd(3.5, 1.1), life: 1, fade: rnd(.045, .02), rgb });
      }
    }
  }
  function drawSparks(ctx, k, dpr) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      if (p.swirl && p.pull) {
        const dx = p.x - p.cx, dy = p.y - p.cy;
        p.vx += -dy * p.swirl * .06 * k; p.vy += dx * p.swirl * .06 * k;
      }
      p.x += p.vx * k; p.y += p.vy * k;
      if (!p.pull) { p.vx *= .965; p.vy = p.vy * .965 + .05 * k; }
      p.life -= p.fade * k;
      if (p.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.strokeStyle = `rgba(${p.rgb},${clamp(p.life)})`;
      ctx.lineWidth = p.r * p.life * dpr;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 2.4, p.y - p.vy * 2.4); ctx.stroke();
    }
    ctx.restore();
  }
  function spawnDebris(x, y, r, n, rgb) {
    for (let i = 0; i < n && debris.length < 36; i++) {
      debris.push({ cx: x, cy: y, a: rnd(6.283), rad: r * rnd(1.5, .7), va: rnd(.09, .03) * (Math.random() < .5 ? 1 : -1), sz: rnd(5.5, 2.2), life: 1, rgb });
    }
  }
  function drawDebris(ctx, cx, cy, k, dpr) {
    ctx.save();
    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i];
      d.a += d.va * k; d.rad *= 1 - .012 * k; d.life -= .024 * k;
      if (d.life <= 0 || d.rad < 6) { debris.splice(i, 1); continue; }
      const x = cx + Math.cos(d.a) * d.rad, y = cy + Math.sin(d.a) * d.rad * .72, s = d.sz * dpr * d.life;
      ctx.save(); ctx.translate(x, y); ctx.rotate(d.a * 2.4);
      ctx.fillStyle = `rgba(18,8,28,${d.life * .92})`; ctx.strokeStyle = `rgba(${d.rgb},${d.life * .9})`; ctx.lineWidth = 1.2 * dpr;
      ctx.beginPath(); ctx.moveTo(-s, -s * .5); ctx.lineTo(s * .8, -s * .9); ctx.lineTo(s, s * .6); ctx.lineTo(-s * .7, s * .9); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /* ---------- anime cinematography helpers: speed lines & impact frames ---------- */
  function speedLines(ctx, cw, ch, cx, cy, intensity, rgb, t, dpr) {
    if (intensity <= .04) return;
    ctx.save();
    const n = 44, maxR = Math.hypot(cw, ch) * .82, inner = Math.min(cw, ch) * (.44 - intensity * .12);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const seed = Math.sin(i * 127.1 + Math.floor(t * 24) * 31.7) * 43758.5453;
      const frac = seed - Math.floor(seed);
      const a = (i / n) * 6.283 + (frac - .5) * .08;
      const r0 = inner * (.85 + frac * .35), w = (.9 + frac * 2.2) * dpr;
      ctx.fillStyle = `rgba(${rgb},${intensity * (.16 + frac * .22)})`;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a - .014) * maxR, cy + Math.sin(a - .014) * maxR);
      ctx.lineTo(cx + Math.cos(a + .014) * maxR, cy + Math.sin(a + .014) * maxR);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  function triggerImpact(rgb, power = 1) {
    STATE.impact = Math.max(STATE.impact, power);
    STATE.impactColor = rgb;
  }
  function drawImpact(ctx, cw, ch, cx, cy, k, dpr) {
    if (STATE.impact <= .04) { STATE.impact = 0; return; }
    const p = STATE.impact;
    ctx.save();
    /* 1-2 frame high-contrast anime sakuga impact flash + black ink rays */
    ctx.fillStyle = p > .68 ? `rgba(255,255,255,${clamp((p - .5) * 1.4, 0, .75)})` : `rgba(${STATE.impactColor},${p * .5})`;
    ctx.fillRect(0, 0, cw, ch);
    const maxR = Math.hypot(cw, ch), spikes = 22;
    ctx.fillStyle = p > .68 ? `rgba(8,10,18,${p * .55})` : `rgba(255,255,255,${p * .55})`;
    for (let i = 0; i < spikes; i++) {
      const a = (i / spikes) * 6.283 + p * .7, r0 = Math.min(cw, ch) * (.18 + (i % 3) * .09);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a - .032) * maxR, cy + Math.sin(a - .032) * maxR);
      ctx.lineTo(cx + Math.cos(a + .032) * maxR, cy + Math.sin(a + .032) * maxR);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    STATE.impact *= .42 ** k;
  }

  /* ---------- core effect primitives ---------- */
  function glow(ctx, x, y, r, rgb, a = 1) {
    if (r <= 0) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.4, `rgba(${rgb},${a * .34})`); g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function light(ctx, cw, ch, x, y, r, rgb, power) {
    ctx.save(); ctx.fillStyle = `rgba(4,6,18,${.52 * power})`; ctx.fillRect(0, 0, cw, ch);
    ctx.globalCompositeOperation = 'screen'; glow(ctx, x, y, r, rgb, .66 * power); ctx.restore();
  }
  function orb(ctx, kind, x, y, d, power, c1, c2, rgb) {
    if (fx.ready('orb')) { ctx.drawImage(fx.orb(kind, d, power, c1, c2), x - d / 2, y - d / 2, d, d); return; }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, d / 2, rgb); glow(ctx, x, y, d / 5, '255,255,255'); ctx.restore();
  }
  function bolt(ctx, x0, y0, x1, y1, rough, width, rgb, a = 1) {
    let pts = [{ x: x0, y: y0 }, { x: x1, y: y1 }], off = rough;
    for (let n = 0; n < 5; n++) {
      const next = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i - 1], q = pts[i], dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1, o = rnd(1, -1) * off;
        next.push({ x: (p.x + q.x) / 2 - dy / l * o, y: (p.y + q.y) / 2 + dx / l * o }, q);
      }
      pts = next; off *= .54;
    }
    const path = () => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); };
    for (const [w, c, al] of [[width * 5.2, rgb, .18], [width * 2.2, rgb, .56], [width, '255,255,255', 1]]) {
      path(); ctx.strokeStyle = `rgba(${c},${al * a})`; ctx.lineWidth = w; ctx.stroke();
    }
    return pts;
  }

  /* ---------- anime-accurate Naruto & JJK techniques ---------- */
  function drawRasengan(ctx, x, y, size, c, t, dpr) {
    const d = size * (1.85 + c * 1.65), jx = c > .85 ? rnd(2.2, -2.2) * dpr : 0, jy = c > .85 ? rnd(2.2, -2.2) * dpr : 0;
    const cx = x + jx, cy = y + jy;
    orb(ctx, 0, cx, cy, d, c, [.45, .86, 1], [.03, .34, 1], '76,195,255');
    /* crossed anime chakra shell ribbons + high-speed wind-whip blades at full charge */
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    const bands = 3 + Math.round(c * 2);
    for (let i = 0; i < bands; i++) {
      const ang = t * (6.5 + i * 2.1 + c * 5) * (i % 2 ? -1 : 1) + i * 1.1;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
      ctx.strokeStyle = i % 2 ? `rgba(215,244,255,${.42 + c * .35})` : `rgba(88,205,255,${.35 + c * .35})`;
      ctx.lineWidth = (1.6 + c * 1.6) * dpr;
      ctx.beginPath(); ctx.ellipse(0, 0, d * (.24 + (i % 3) * .04), d * (.11 + (i % 2) * .05), 0, .2, 3.8); ctx.stroke();
      ctx.restore();
    }
    if (c > .72) {
      const bladeA = (c - .72) / .28;
      for (let i = 0; i < 4; i++) {
        const ang = t * 14 + i * 1.57;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
        ctx.strokeStyle = `rgba(220,248,255,${bladeA * .65})`; ctx.lineWidth = (2.2 * bladeA) * dpr;
        ctx.beginPath(); ctx.arc(0, 0, d * (.34 + bladeA * .14), -.4, .65); ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
    spark(cx, cy, '175,232,255', c > .7 ? 2 : 1, 0, 0, d * .85, 1);
    return { x: cx, y: cy, r: d * .44 };
  }

  function drawChidori(ctx, x, y, size, c, t, dpr, wrist) {
    /* tight blinding plasma core gripping the fist (not an oversized soft bubble) */
    const coreD = size * (1.45 + c * .85);
    orb(ctx, 2, x, y, coreD, c, [.68, .88, 1], [.1, .34, 1], '143,184,255');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const n = 6 + Math.round(c * 7), away = wrist ? Math.atan2(y - wrist.y, x - wrist.x) : -Math.PI / 2;
    for (let i = 0; i < n; i++) {
      const a = i % 3 ? rnd(6.283) : away + rnd(.85, -.85);
      const len = size * rnd(2.35, .85) * (.7 + c * .95);
      const pts = bolt(ctx, x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, len * .24, rnd(2.1, .9) * dpr, '96,170,255', rnd(1, .55));
      if (i % 2) {
        const p = pts[Math.floor(pts.length * .52)], b = a + rnd(1.1, -1.1);
        bolt(ctx, p.x, p.y, p.x + Math.cos(b) * len * .45, p.y + Math.sin(b) * len * .45, len * .1, 1.05 * dpr, '130,196,255', .75);
      }
    }
    /* anime signature: lightning wrapping back across the wrist & up the forearm */
    if (wrist) {
      const dx = wrist.x - x, dy = wrist.y - y;
      for (let i = 0; i < 3; i++) {
        const reach = 1.2 + i * .55;
        bolt(ctx, x + rnd(size * .18, -size * .18), y + rnd(size * .18, -size * .18),
          wrist.x + dx * reach + rnd(size * .45, -size * .45), wrist.y + dy * reach + rnd(size * .45, -size * .45),
          size * .28, (1.4 - i * .2) * dpr, '110,180,255', .8);
      }
    }
    ctx.restore();
    if (Math.random() < .82) spark(x, y, '200,228,255', 2, 10 * dpr);
    return { x, y, r: size * 1.15 };
  }

  function drawFireball(ctx, x, y, size, c, t, dpr) {
    const d = size * (2.35 + c * 2.15);
    orb(ctx, 1, x, y, d, c, [1, .62, .12], [1, .12, 0], '255,138,60');
    /* curling anime flame tongues & heat ring */
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const ang = t * (4.5 + i * 1.3) * (i % 2 ? 1 : -1) + i * 1.5;
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.strokeStyle = i % 2 ? `rgba(255,215,110,${.38 + c * .3})` : `rgba(255,95,28,${.35 + c * .3})`;
      ctx.lineWidth = (2.4 + c * 1.8) * dpr;
      ctx.beginPath(); ctx.arc(0, 0, d * (.24 + i * .035), 0, 1.5); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    if (Math.random() < .88) spark(x + rnd(d, -d) * .22, y + rnd(d * .1, -d * .1), Math.random() < .45 ? '255,175,65' : '255,235,140', 2, 3.8 * dpr, 3.2 * dpr);
    return { x, y, r: d * .42 };
  }

  function drawPurple(ctx, s, cw, ch, c, t, dpr, k) {
    const rgb = '192,123,255', power = .35 + c * .65;
    if (s.at.length > 1 && s.gap > 1.85) {
      /* Stage 1: Lapse Blue (left) + Reversal Red (right) pulling together with crackling violet space-warp */
      STATE.purpleMerged = false;
      const [a, b, m] = s.at, d = s.size * (1.5 + c * .75);
      light(ctx, cw, ch, m.x, m.y, Math.max(cw, ch) * .62, rgb, power * .85);
      orb(ctx, 3, a.x, a.y, d, c, [.32, .74, 1], [.04, .22, 1], '70,155,255');
      orb(ctx, 3, b.x, b.y, d, c, [1, .38, .32], [1, .04, .08], '255,75,75');
      spark(a.x, a.y, '115,190,255', 1, 0, 0, d * .75, 1); // Blue pulls inward
      spark(b.x, b.y, '255,120,105', 1, 5.5 * dpr); // Red blasts outward
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const arcs = s.gap < 2.5 ? 3 : 2;
      for (let i = 0; i < arcs; i++) bolt(ctx, a.x, a.y, b.x, b.y, dist(a, b) * (.1 + i * .04), (1.7 - i * .3) * dpr, '206,138,255', .85);
      /* crisp mini anime kanji cues beside each palm: 蒼 (Blue) & 赫 (Red) */
      ctx.font = `900 ${Math.max(13 * dpr, s.size * .24)}px "Yu Mincho","Hiragino Mincho ProN","Noto Serif JP",serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowBlur = 10 * dpr;
      ctx.shadowColor = '#4da6ff'; ctx.fillStyle = 'rgba(210,238,255,.9)'; ctx.fillText('蒼', a.x, a.y - d * .44);
      ctx.shadowColor = '#ff4b4b'; ctx.fillStyle = 'rgba(255,220,215,.9)'; ctx.fillText('赫', b.x, b.y - d * .44);
      ctx.restore();
      return { x: m.x, y: m.y, r: 0 };
    }
    /* Stage 2: Merged Hollow Purple — imaginary mass singularity! */
    const m = s.at[2] || s.at[0], d = s.size * (2.55 + c * 2.15);
    if (!STATE.purpleMerged && s.at.length > 1) {
      STATE.purpleMerged = true;
      STATE.shake = Math.max(STATE.shake, 11);
      STATE.flash = Math.max(STATE.flash, .42); STATE.flashColor = rgb;
      triggerImpact(rgb, .75);
      wantSound()?.merge(side(m.x));
      spark(m.x, m.y, '226,184,255', 28, 10 * dpr);
      spawnDebris(m.x, m.y, d * .55, 10, rgb);
    }
    light(ctx, cw, ch, m.x, m.y, d * 2.8, rgb, power);
    orb(ctx, 2, m.x, m.y, d, c, [.88, .54, 1], [.42, .05, .96], rgb);
    /* orbiting spatial debris & razor-sharp violet-white lightning around the void core */
    if (Math.random() < .22) spawnDebris(m.x, m.y, d * .62, 1, rgb);
    drawDebris(ctx, m.x, m.y, k, dpr);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3 + Math.round(c * 3); i++) {
      const a0 = rnd(6.283), a1 = a0 + rnd(1.5, .6), rr = d * rnd(.44, .3);
      bolt(ctx, m.x + Math.cos(a0) * rr, m.y + Math.sin(a0) * rr, m.x + Math.cos(a1) * rr * 1.15, m.y + Math.sin(a1) * rr * 1.15, d * .08, 1.3 * dpr, '210,150,255', .8);
    }
    ctx.restore();
    spark(m.x, m.y, '228,186,255', 2, 0, 0, d * .88, 1);
    return { x: m.x, y: m.y, r: d * .44 };
  }

  /* ---------- Raiden Shogun Electro Sword (Musou Isshin) visuals, swings & final dimension slash ---------- */
  function drawChestSigil(ctx, cx, cy, r, t, dpr, prog = 0) {
    ctx.save(); ctx.translate(cx, cy); ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 0, 0, r * (1.8 + prog * .6), '196,107,255', .78);
    ctx.rotate(t * (1.6 + prog * 2.5));
    /* outer & inner electro rings */
    ctx.strokeStyle = 'rgba(225,180,255,.92)'; ctx.lineWidth = 2.4 * dpr;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(182,86,255,.7)'; ctx.lineWidth = 1.4 * dpr;
    ctx.beginPath(); ctx.arc(0, 0, r * .72, 0, 7); ctx.stroke();
    /* Raiden electro mitsudomoe (3 swirling commas) */
    for (let i = 0; i < 3; i++) {
      ctx.save(); ctx.rotate(i * 2.0944);
      ctx.fillStyle = 'rgba(240,215,255,.95)';
      ctx.beginPath(); ctx.arc(r * .44, 0, r * .17, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(215,150,255,.9)'; ctx.lineWidth = 3 * dpr;
      ctx.beginPath(); ctx.arc(0, 0, r * .44, -.08, 1.05); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function spawnSwingSlash(x, y, len, angle, dir, dpr) {
    slashes.push({ x, y, len, angle, dir, life: 1, dpr });
    const a = angle + (dir > 0 ? -.45 : .45);
    rifts.push({ x: x + Math.cos(angle) * len * .45, y: y + Math.sin(angle) * len * .45, a, l: len * 1.15, life: 1 });
    spark(x + Math.cos(angle) * len * .65, y + Math.sin(angle) * len * .65, '220,170,255', 10, 11 * dpr);
  }

  function unleashMusou(cw, ch, x, y, dpr) {
    wantSound()?.hit('musou', side(x));
    sparks.length = 0; debris.length = 0; slashes.length = 0; rifts.length = 0;
    STATE.shake = 16; STATE.flash = .45; STATE.flashColor = '210,130,255';
    triggerImpact('196,107,255', .68);
    /* crisp, clean Musou no Hitotachi diagonal slash that clears promptly */
    const diag = Math.hypot(cw, ch);
    rifts.push({ x: cw * .5, y: ch * .48, a: -.42, l: diag * .92, life: .9, big: true });
    for (let i = 0; i < 2; i++) {
      const f = i ? .2 : -.2;
      rifts.push({ x: cw * .5 + f * cw, y: ch * .48 - f * ch * .4, a: -.42 + (i ? .5 : -.5), l: diag * .22, life: .72 });
    }
    slashes.push({ x: cw * .5, y: ch * .5, len: diag * .44, angle: -.42, dir: 1, life: .85, dpr, big: true });
    spark(x, y, '230,185,255', 22, 13 * dpr);
  }

  function drawSlashesAndRifts(ctx, k, dpr) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    /* crescent electro slash ribbons */
    for (let i = slashes.length - 1; i >= 0; i--) {
      const s = slashes[i]; s.life -= (s.big ? .055 : .075) * k;
      if (s.life <= 0) { slashes.splice(i, 1); continue; }
      const p = clamp(s.life), span = s.big ? 2.1 : 1.65;
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
      for (const [w, col] of [[(s.big ? 26 : 18) * p * dpr, `rgba(175,65,255,${p * .42})`], [(s.big ? 12 : 8) * p * dpr, `rgba(218,145,255,${p * .75})`], [(s.big ? 4.5 : 3) * p * dpr, `rgba(255,255,255,${p})`]]) {
        ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, w);
        ctx.beginPath();
        ctx.arc(0, 0, s.len * (.72 + (1 - p) * .22), s.dir > 0 ? -span * .7 : -span * .3, s.dir > 0 ? span * .3 : span * .7);
        ctx.stroke();
      }
      ctx.restore();
    }
    /* dark-violet dimension tear cracks (signature Raiden Shogun visual) */
    for (let i = rifts.length - 1; i >= 0; i--) {
      const r = rifts[i]; r.life -= (r.big ? .045 : .065) * k;
      if (r.life <= 0) { rifts.splice(i, 1); continue; }
      const a = clamp(r.life), dx = Math.cos(r.a) * r.l * .5, dy = Math.sin(r.a) * r.l * .5;
      const w = (r.big ? 18 : 6) * dpr * a;
      ctx.save(); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(12,4,24,${a * .82})`;
      ctx.beginPath();
      ctx.moveTo(r.x - dx, r.y - dy);
      ctx.quadraticCurveTo(r.x - Math.sin(r.a) * w, r.y + Math.cos(r.a) * w, r.x + dx, r.y + dy);
      ctx.quadraticCurveTo(r.x + Math.sin(r.a) * w, r.y - Math.cos(r.a) * w, r.x - dx, r.y - dy);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = `rgba(215,130,255,${a * .95})`; ctx.lineWidth = (r.big ? 3.5 : 1.6) * dpr;
      ctx.beginPath(); ctx.moveTo(r.x - dx, r.y - dy); ctx.lineTo(r.x + dx, r.y + dy); ctx.stroke();
      if (r.big) {
        ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 2.2 * dpr;
        ctx.beginPath(); ctx.moveTo(r.x - dx * .95, r.y - dy * .95); ctx.lineTo(r.x + dx * .95, r.y + dy * .95); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawMusouSword(ctx, x, y, size, c, t, dpr, cw, ch, vx, wrist, now) {
    const rgb = '196,107,255', power = .45 + c * .55;
    light(ctx, cw, ch, x, y, size * 6.5, rgb, power * .85);
    /* Stage 1: Fist on chest — glowing Electro chest sigil & pull-out blade preview */
    if (sword.stage === 'seal' && sword.origin) {
      const ox = sword.origin.x, oy = sword.origin.y, pulled = dist({ x, y }, sword.origin);
      const prog = sword.drawProg = clamp(pulled / Math.max(1, size * 1.1), 0, 1);
      drawChestSigil(ctx, ox, oy, size * (.68 + prog * .22), t, dpr, prog);
      if (prog > .15) {
        /* glowing katana hilt & tip emerging out of the chest sigil as you pull! */
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) bolt(ctx, ox, oy, x, y, size * .18, (1.8 - i * .35) * dpr, '215,140,255', .9);
        const ang = Math.atan2(y - oy, x - ox);
        const bx = x + Math.cos(ang) * size * (.8 + prog * 1.6), by = y + Math.sin(ang) * size * (.8 + prog * 1.6);
        ctx.strokeStyle = 'rgba(205,120,255,.85)'; ctx.lineWidth = 10 * dpr; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(bx, by); ctx.stroke();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5 * dpr;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(bx, by); ctx.stroke();
        ctx.restore();
      }
      if (Math.random() < .7) spark(ox, oy, '220,165,255', 2, 6 * dpr);
      return { x, y, r: 0 };
    }

    /* Stage 2: Drawn Musou Isshin — curved Electro katana locked to fist, swinging left & right! */
    const baseAng = wrist ? Math.atan2(y - wrist.y, x - wrist.x) : -Math.PI / 2;
    const clampedBase = clamp(baseAng, -Math.PI * .95, -Math.PI * .05);
    const swingTilt = clamp((vx || 0) / Math.max(1, size * 10), -1.1, 1.1);
    const targetAng = clampedBase + swingTilt;
    sword.angle += (targetAng - sword.angle) * .42;

    const bladeLen = size * 4.25, hiltLen = size * .82, ang = sword.angle;
    const tipX = x + Math.cos(ang) * bladeLen, tipY = y + Math.sin(ang) * bladeLen;
    /* trigger anime electro crescent slash & sound on every deliberate left/right swing */
    const swingSpeed = Math.abs(vx || 0) / Math.max(1, size);
    if (swingSpeed > 3.6 && now - sword.lastSwing > 135) {
      sword.lastSwing = now;
      const dir = Math.sign(vx) || 1;
      spawnSwingSlash(x, y, bladeLen * .95, ang, dir, dpr);
      wantSound()?.swing(side(x), dir);
      if (STATE.shake < 6) STATE.shake = 6;
    }

    /* draw the glowing curved Electro Tachi (hilt in fist, ornate tsuba, blazing white-violet blade) */
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    /* dark wrapped hilt (tsuka) */
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#241038'; ctx.lineWidth = 9 * dpr;
    ctx.beginPath(); ctx.moveTo(-hiltLen, 0); ctx.lineTo(size * .18, 0); ctx.stroke();
    ctx.strokeStyle = '#b47cff'; ctx.lineWidth = 2.2 * dpr;
    for (let i = -3; i <= 0; i++) { const hx = i * (hiltLen * .25); ctx.beginPath(); ctx.moveTo(hx - 2 * dpr, -3.5 * dpr); ctx.lineTo(hx + 2 * dpr, 3.5 * dpr); ctx.stroke(); }
    /* ornate Electro crossguard (tsuba) */
    ctx.fillStyle = '#f2d9ff'; ctx.shadowColor = '#c46bff'; ctx.shadowBlur = 14 * dpr;
    ctx.beginPath(); ctx.ellipse(size * .22, 0, 5.5 * dpr, 15 * dpr, 0, 0, 7); ctx.fill();
    /* subtle curved katana blade (slight sori curve) */
    ctx.globalCompositeOperation = 'lighter';
    const curve = -size * .28;
    const bladePath = (thick) => {
      ctx.beginPath();
      ctx.moveTo(size * .24, -thick * .5);
      ctx.quadraticCurveTo(bladeLen * .55, curve - thick * .55, bladeLen, curve * 1.15);
      ctx.quadraticCurveTo(bladeLen * .55, curve + thick * .55, size * .24, thick * .5);
      ctx.closePath();
    };
    ctx.shadowColor = '#b44dff'; ctx.shadowBlur = 28 * dpr;
    ctx.fillStyle = 'rgba(176,72,255,.52)'; bladePath(22 * dpr); ctx.fill();
    ctx.shadowBlur = 14 * dpr;
    ctx.fillStyle = 'rgba(222,155,255,.86)'; bladePath(11 * dpr); ctx.fill();
    ctx.shadowBlur = 6 * dpr;
    ctx.fillStyle = '#ffffff'; bladePath(4.8 * dpr); ctx.fill();
    ctx.restore();

    /* crackling violet lightning crawling from crossguard up to blade tip */
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const f0 = rnd(.35, .05), f1 = Math.min(1, f0 + rnd(.55, .28));
      bolt(ctx, x + Math.cos(ang) * bladeLen * f0, y + Math.sin(ang) * bladeLen * f0,
        x + Math.cos(ang) * bladeLen * f1, y + Math.sin(ang) * bladeLen * f1,
        size * .22, (1.4 - i * .2) * dpr, '210,130,255', .85);
    }
    ctx.restore();
    if (Math.random() < .75) spark(tipX, tipY, '225,175,255', 2, 6 * dpr);
    return { x, y, r: 0 };
  }

  function technique(ctx, id, s, cw, ch, t, dpr, k, vx, now) {
    const c = STATE.charge, x = s.at[0].x, y = s.at[0].y, size = s.size, rgb = spell(id).rgb, power = .35 + c * .65;
    if (id === 'rasengan') { light(ctx, cw, ch, x, y, size * (4.8 + c * 3), rgb, power); return drawRasengan(ctx, x, y, size, c, t, dpr); }
    if (id === 'chidori') { light(ctx, cw, ch, x, y, size * 6.5, rgb, power * rnd(1, .72)); return drawChidori(ctx, x, y, size, c, t, dpr, s.wrist); }
    if (id === 'fireball') { light(ctx, cw, ch, x, y, size * (5.2 + c * 3.5), rgb, power * rnd(1, .88)); return drawFireball(ctx, x, y, size, c, t, dpr); }
    if (id === 'musou') return drawMusouSword(ctx, x, y, size, c, t, dpr, cw, ch, vx, s.wrist, now);
    if (id === 'purple') return drawPurple(ctx, s, cw, ch, c, t, dpr, k);
    return { x, y, r: size };
  }
  function ring(ctx, p, rgb, dpr) {
    if (!p.r || STATE.charge > .985) return;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 2.5 * dpr; ctx.strokeStyle = 'rgba(255,255,255,.15)';
    const r = p.r + 7 * dpr; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.stroke();
    ctx.strokeStyle = `rgba(${rgb},${STATE.charge > .95 ? .65 : .95})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, -Math.PI / 2, -Math.PI / 2 + 6.283 * STATE.charge); ctx.stroke(); ctx.restore();
  }

  /* ---------- Malevolent Shrine: high-detail demon shrine architecture drawn once, raised behind you ---------- */
  let shrineCv = null;
  function shrineArt() {
    if (shrineCv) return shrineCv;
    const c = shrineCv = document.createElement('canvas'); c.width = 1000; c.height = 700; const x = c.getContext('2d');
    const roof = (y, w, h, lift) => {
      x.beginPath();
      x.moveTo(500 - w * .15, y - h);
      x.quadraticCurveTo(500 - w * .23, y - h * .2, 500 - w * .5, y - lift);
      x.quadraticCurveTo(500 - w * .57, y - lift - 28, 500 - w * .6, y - lift - 48);
      x.quadraticCurveTo(500 - w * .56, y + 6, 500 - w * .4, y + 18);
      x.lineTo(500 + w * .4, y + 18);
      x.quadraticCurveTo(500 + w * .56, y + 6, 500 + w * .6, y - lift - 48);
      x.quadraticCurveTo(500 + w * .57, y - lift - 28, 500 + w * .5, y - lift);
      x.quadraticCurveTo(500 + w * .23, y - h * .2, 500 + w * .15, y - h);
      x.closePath(); x.fill(); x.stroke();
    };
    const g = x.createLinearGradient(0, 40, 0, 700); g.addColorStop(0, '#2c0608'); g.addColorStop(.55, '#140305'); g.addColorStop(1, '#070102');
    x.fillStyle = g; x.strokeStyle = 'rgba(255,82,44,.82)'; x.lineWidth = 3; x.shadowColor = 'rgba(255,54,20,.75)'; x.shadowBlur = 18;
    /* sweeping horned bone-rib arches flanking the shrine */
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      x.beginPath(); const bx = 500 + s * (296 + i * 44), top = 235 + i * 74;
      x.moveTo(bx, 700); x.quadraticCurveTo(bx + s * (102 - i * 8), top + 170, bx + s * (24 - i * 12), top);
      x.quadraticCurveTo(bx + s * (58 - i * 8), top + 190, bx - s * 32, 700); x.closePath(); x.fill(); x.stroke();
    }
    /* horned demon finial atop the upper roof */
    for (const s of [-1, 1]) {
      x.beginPath(); x.moveTo(500 + s * 42, 108); x.quadraticCurveTo(500 + s * 96, 62, 500 + s * 78, 22);
      x.quadraticCurveTo(500 + s * 68, 72, 500 + s * 20, 102); x.closePath(); x.fill(); x.stroke();
    }
    x.fillRect(268, 380, 464, 320);
    roof(196, 430, 102, 8);
    x.fillRect(352, 206, 296, 76); x.strokeRect(352, 206, 296, 76);
    roof(392, 680, 118, 14);
    for (const px of [292, 392, 588, 688]) { x.fillRect(px, 404, 22, 296); x.strokeRect(px, 404, 22, 296); }
    /* hanging hitodama ghostly crimson lanterns under the lower eaves */
    for (const lx of [246, 754]) {
      x.strokeStyle = 'rgba(255,120,80,.7)'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(lx, 384); x.lineTo(lx, 428); x.stroke();
      x.save(); x.shadowColor = '#ff4422'; x.shadowBlur = 24;
      x.fillStyle = '#ff6a3d'; x.beginPath(); x.ellipse(lx, 444, 14, 20, 0, 0, 7); x.fill();
      x.fillStyle = '#ffe5c4'; x.beginPath(); x.ellipse(lx, 444, 6, 10, 0, 0, 7); x.fill();
      x.restore();
    }
    /* glowing demon eyes in the upper sanctum */
    x.save(); x.shadowColor = '#ff2211'; x.shadowBlur = 18; x.fillStyle = '#ff5a36';
    for (const s of [-1, 1]) { x.beginPath(); x.ellipse(500 + s * 46, 244, 18, 7, s * -.18, 0, 7); x.fill(); }
    x.restore();
    /* central gaping fanged demon maw */
    x.shadowBlur = 42; x.fillStyle = '#ff3618'; x.beginPath(); x.ellipse(500, 560, 84, 106, 0, 0, 7); x.fill();
    x.shadowBlur = 0; x.fillStyle = '#140103'; x.beginPath(); x.ellipse(500, 566, 72, 94, 0, 0, 7); x.fill();
    x.fillStyle = '#f3d9c4';
    for (let i = -3; i <= 3; i++) {
      const k = 1 - Math.abs(i) * .13;
      for (const [y, d] of [[566 - 90 * k, 1], [566 + 90 * k, -1]]) {
        x.beginPath(); x.moveTo(500 + i * 18 - 8, y); x.lineTo(500 + i * 18 + 8, y); x.lineTo(500 + i * 18, y + d * 36 * k); x.fill();
      }
    }
    /* base skull mound */
    for (let i = 0; i < 26; i++) {
      const sx = 30 + i * 38 + (i % 3) * 9, sy = 682 - (i * 37 % 34), r = 17 + i % 4 * 4;
      x.fillStyle = '#2b1210'; x.strokeStyle = 'rgba(255,120,80,.42)'; x.lineWidth = 2;
      x.beginPath(); x.arc(sx, sy, r, Math.PI * .9, Math.PI * 2.1); x.lineTo(sx + r * .5, sy + r * .9); x.lineTo(sx - r * .5, sy + r * .9); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#050101'; for (const s of [-1, 1]) { x.beginPath(); x.arc(sx + s * r * .38, sy + 1, r * .24, 0, 7); x.fill(); }
    }
    return c;
  }

  const cuts = [];
  function domain(ctx, o, k) {
    const { cw, ch, dpr, vid, live, t } = o, id = STATE.dom, open = ease(STATE.open), shrine = id === 'shrine';
    const me = live ? K.person(vid, shrine ? 'rgba(155,12,8,.32)' : 'rgba(62,72,210,.26)') : null;
    ctx.save();
    if (live && !me) ctx.globalAlpha = .68;
    if (fx.ready(id)) ctx.drawImage(fx.place(id, cw, ch, open), 0, 0, cw, ch);
    else { ctx.fillStyle = shrine ? `rgba(70,6,8,${open * .85})` : `rgba(8,8,40,${open * .88})`; ctx.fillRect(0, 0, cw, ch); }
    ctx.restore();

    if (shrine) {
      const a = shrineArt(), h = ch * .76, w = h * 1000 / 700, up = ease((STATE.open - .2) / .8);
      if (up > 0) {
        ctx.save(); ctx.globalAlpha = up;
        ctx.drawImage(a, (cw - w) / 2, ch * .75 - h + (1 - up) * h * .48, w, h);
        ctx.restore();
      }
    } else if (STATE.open > .25) {
      /* Unlimited Void floating celestial infinity rings behind the user */
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const cx = cw * .5, cy = ch * .42;
      for (let i = 0; i < 3; i++) {
        const ang = t * (.35 + i * .18) * (i % 2 ? 1 : -1);
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
        ctx.strokeStyle = i === 0 ? `rgba(180,220,255,${.24 * open})` : `rgba(155,130,255,${.2 * open})`;
        ctx.lineWidth = (1.5 + i * .6) * dpr;
        ctx.beginPath(); ctx.ellipse(0, 0, Math.min(cw, ch) * (.28 + i * .14), Math.min(cw, ch) * (.1 + i * .06), 0, 0, 7); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    /* User silhouette with crisp anime cursed-energy rim glow */
    if (me) {
      ctx.save();
      ctx.shadowColor = shrine ? 'rgba(255,62,28,.98)' : 'rgba(150,205,255,.98)';
      ctx.shadowBlur = 24 * dpr * open;
      K.drawVideo(ctx, cw, me);
      ctx.restore();
    }

    if (shrine && STATE.open > .55) {
      /* Cleave & Dismantle: rapid diagonal blade slashes + sudden spiderweb cross-cuts */
      if (Math.random() < .36 * k) {
        const x = rnd(cw), y = rnd(ch), l = rnd(1.05, .45) * Math.hypot(cw, ch);
        const a = rnd(.85, -.85) + (Math.random() < .5 ? 0 : 1.45);
        cuts.push({ x, y, a, l, life: 1 });
        /* Cleave cross-cut partner 35% of the time */
        if (Math.random() < .35) cuts.push({ x: x + rnd(40, -40) * dpr, y: y + rnd(40, -40) * dpr, a: a + Math.PI / 2 + rnd(.25, -.25), l: l * .7, life: 1 });
        wantSound()?.cut(side(x));
        if (STATE.shake < 4.5) STATE.shake = 4.5;
        spark(x, y, '255,145,110', 5, 8 * dpr);
      }
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = cuts.length - 1; i >= 0; i--) {
        const s = cuts[i]; s.life -= .078 * k;
        if (s.life <= 0) { cuts.splice(i, 1); continue; }
        const e = 1 - s.life, dx = Math.cos(s.a) * s.l / 2, dy = Math.sin(s.a) * s.l / 2, w = 7.5 * dpr * s.life;
        for (const [f, col] of [[2.8, 'rgba(255,36,18,.5)'], [1.05, '#fff']]) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(s.x - dx, s.y - dy);
          ctx.quadraticCurveTo(s.x - Math.sin(s.a) * w * f, s.y + Math.cos(s.a) * w * f, s.x + dx * Math.min(1, e * 5.2), s.y + dy * Math.min(1, e * 5.2));
          ctx.quadraticCurveTo(s.x + Math.sin(s.a) * w * f, s.y - Math.cos(s.a) * w * f, s.x - dx, s.y - dy);
          ctx.fill();
        }
      }
      ctx.restore();
    } else if (!shrine && STATE.open > .4) {
      /* Foreground floating starlight motes passing in front of the user */
      if (Math.random() < .65) spark(rnd(cw), rnd(ch), Math.random() < .5 ? '195,225,255' : '220,195,255', 1, 1.4 * dpr);
    }
    if (STATE.open > .15 && STATE.open < .75) speedLines(ctx, cw, ch, cw * .5, ch * .48, (1 - Math.abs(STATE.open - .45) / .3) * .8, shrine ? '255,95,70' : '165,205,255', t, dpr);
  }

  /* ---------- throwing & sakuga impact detonations ---------- */
  const shots = [];
  function release(id, x, y, vx, vy, size, dpr, releasedSign = '', now = performance.now()) {
    const s = spell(id);
    if (!s || now - lastThrow < 440) return;
    lastThrow = now;
    /* clear old charging particles immediately so the screen stays crisp after discharge */
    sparks.length = 0; debris.length = 0; STATE.title = null;
    if (!s.domain) wantSound()?.throw(id, side(x), Math.sign(vx) * Math.min(1, Math.abs(vx) / (Math.hypot(vx, vy) || 1)));
    STATE.shake = 12; STATE.flash = .32; STATE.flashColor = s.rgb; triggerImpact(s.rgb, .6);
    if (s.domain) { STATE.dom = id; STATE.domainUntil = now + 4500; return; }
    if (s.sword) {
      unleashMusou(CAM.wide || 960, CAM.high || 720, x, y, dpr);
      sword.stage = ''; sword.origin = null; sword.openAt = 0;
      STATE.cooldownUntil = now + 900; STATE.waitSign = releasedSign || 'rasengan'; votes.length = 0; steady = '';
      return;
    }
    const m = Math.hypot(vx, vy), dx = m > 1 ? vx / m : rnd(.25, -.25), dy = m > 1 ? vy / m : -.35;
    shots.push({ id, x, y, vx: dx * 15 * dpr, vy: dy * 15 * dpr, size: Math.max(size, 48 * dpr), age: 0, trail: [] });
    spark(x, y, s.rgb, 14, 9 * dpr);
    STATE.cooldownUntil = now + 900; STATE.waitSign = releasedSign || id; votes.length = 0; steady = '';
  }
  function drawShots(ctx, k, dpr) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const b = shots[i], s = spell(b.id); b.age += .034 * k;
      if (b.age >= 1) { shots.splice(i, 1); continue; }
      const [kind, c1, c2] = {
        rasengan: [0, [.45, .86, 1], [.03, .34, 1]],
        chidori: [2, [.68, .88, 1], [.1, .34, 1]],
        fireball: [1, [1, .62, .12], [1, .12, 0]],
        purple: [2, [.88, .54, 1], [.42, .05, .96]]
      }[b.id];
      if (b.age < .52) {
        b.x += b.vx * k; b.y += b.vy * k;
        b.trail.push({ x: b.x, y: b.y }); if (b.trail.length > 6) b.trail.shift();
        /* comet wake */
        if (b.trail.length > 2) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
          for (let j = 1; j < b.trail.length; j++) {
            const frac = j / b.trail.length;
            ctx.strokeStyle = `rgba(${s.rgb},${frac * .38})`; ctx.lineWidth = b.size * (.32 + b.age * .8) * frac;
            ctx.beginPath(); ctx.moveTo(b.trail[j - 1].x, b.trail[j - 1].y); ctx.lineTo(b.trail[j].x, b.trail[j].y); ctx.stroke();
          }
          ctx.restore();
        }
        orb(ctx, kind, b.x, b.y, b.size * (2.0 + b.age * 3.8), 1, c1, c2, s.rgb);
        if (b.id === 'chidori') {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          for (let j = 0; j < 2; j++) bolt(ctx, b.x, b.y, b.x + rnd(b.size * 1.6, -b.size * 1.6), b.y + rnd(b.size * 1.6, -b.size * 1.6), b.size * .35, 1.5 * dpr, '120,185,255', .8);
          ctx.restore();
        }
        spark(b.x, b.y, s.rgb, 2, 6 * dpr);
      } else {
        if (!b.hit) {
          b.hit = true; wantSound()?.hit(b.id, side(b.x));
          STATE.shake = 15; STATE.flash = .38; STATE.flashColor = s.rgb; triggerImpact(s.rgb, .62);
          spark(b.x, b.y, s.rgb, 26, 14 * dpr);
        }
        const p = (b.age - .52) / .48, r = b.size * (1.9 + ease(p) * 3.6);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - p) ** 1.7;
        glow(ctx, b.x, b.y, r, s.rgb); glow(ctx, b.x, b.y, r * .36, '255,255,255');
        for (const [f, w] of [[.62, 8], [.9, 4]]) {
          ctx.strokeStyle = f < .7 ? '#fff' : `rgba(${s.rgb},.9)`; ctx.lineWidth = w * (1 - p) * dpr;
          ctx.beginPath(); ctx.ellipse(b.x, b.y, r * f, r * f * .82, 0, 0, 7); ctx.stroke();
        }
        if (b.id === 'chidori' || b.id === 'purple') {
          for (let j = 0; j < 3; j++) {
            const a = (j / 3) * 6.283 + p * 2;
            bolt(ctx, b.x, b.y, b.x + Math.cos(a) * r * .8, b.y + Math.sin(a) * r * .8, r * .12, 1.6 * (1 - p) * dpr, s.rgb, 1 - p);
          }
        }
        ctx.restore();
      }
    }
  }

  /* ---------- anime brush-slash title card ---------- */
  function say(s, big = false) { STATE.title = { s, big, at: performance.now() }; }
  function drawTitle(ctx, o) {
    const T = STATE.title; if (!T) return;
    const age = (o.now - T.at) / 1000, long = 1.05;
    if (age > long) { STATE.title = null; return; }
    const { cw, ch, dpr } = o, a = Math.min(1, age * 8, (long - age) * 4.5);
    const slide = (1 - ease(age * 4.6)) * cw * .24, y = ch * .2;
    const size = Math.min(cw * .095, ch * .135, 76 * dpr) * (T.big ? 1.12 : 1);
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const g = ctx.createLinearGradient(0, 0, cw, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.26, 'rgba(5,6,14,.68)'); g.addColorStop(.74, 'rgba(5,6,14,.68)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.transform(1, 0, -.16, 1, 0, 0);
    const sx = cw / 2 + y * .16;
    ctx.fillRect(-cw * .1, y - size * .72, cw * 1.4, size * 1.72);
    /* crisp anime accent stripe along top & bottom edge of the slash banner */
    const sg = ctx.createLinearGradient(0, 0, cw, 0);
    sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(.35, T.s.color); sg.addColorStop(.65, T.s.color); sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg; ctx.fillRect(-cw * .1, y - size * .72, cw * 1.4, 2 * dpr); ctx.fillRect(-cw * .1, y + size * .98, cw * 1.4, 2 * dpr);
    ctx.font = `900 ${size}px "Yu Mincho","Hiragino Mincho ProN","Noto Serif JP","MS PMincho",serif`;
    ctx.shadowColor = T.s.color; ctx.shadowBlur = 24 * dpr; ctx.fillStyle = '#fff';
    ctx.fillText((T.s.domain ? '領域展開・' : '') + T.s.jp, sx - slide, y);
    ctx.shadowBlur = 6 * dpr; ctx.font = `800 ${Math.max(12.5 * dpr, size * .26)}px system-ui,sans-serif`; ctx.fillStyle = T.s.color;
    ctx.fillText((T.s.domain ? 'DOMAIN EXPANSION: ' : '') + T.s.name.toUpperCase(), sx + slide, y + size * .68);
    ctx.restore();
  }

  /* ---------- battle ---------- */
  function nextWant() { const rest = SPELLS.filter(s => s !== STATE.want); STATE.want = rest[Math.floor(Math.random() * rest.length)]; STATE.battle = 0; }
  function battle() {
    Object.assign(STATE, { mode: 'battle', score: 0, combo: 0, left: 60, over: false, demo: '' }); nextWant(); clearInterval(timer);
    timer = setInterval(() => {
      if (STATE.mode !== 'battle' || CAM.def !== def || !document.getElementById('cam-stage')) { clearInterval(timer); return; }
      if (!CAM.on) return;
      if (--STATE.left <= 0) { STATE.left = 0; STATE.over = true; clearInterval(timer); if (STATE.score > STATE.hi) { STATE.hi = STATE.score; try { localStorage.setItem(HI_KEY, STATE.hi); } catch {} } K.update(); }
    }, 1000); K.update(); if (!CAM.on) void K.start();
  }
  function drawBattle(ctx, o, id, k, at) {
    if (STATE.mode !== 'battle' || !STATE.want || !CAM.on || STATE.over) return;
    const { cw, dpr } = o, w = STATE.want;
    if (id === w.id) {
      STATE.battle += .034 * k;
      if (STATE.battle >= 1) {
        STATE.combo++; STATE.score += 100 + STATE.combo * 25;
        if (STATE.combo % 5 === 0) STATE.left = Math.min(99, STATE.left + 5);
        release(w.id, at.x, at.y, 0, -9, 60 * dpr, dpr); wantSound()?.point(STATE.combo); nextWant();
      }
    } else STATE.battle = Math.max(0, STATE.battle - .014 * k);
    const one = `${w.name}  (${w.gesture})`, two = `${STATE.score} points   ${STATE.left}s${STATE.combo > 1 ? '   x' + STATE.combo : ''}`;
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 ${15 * dpr}px system-ui,sans-serif`;
    const bw = Math.min(cw * .64, Math.max(230 * dpr, ctx.measureText(one).width + 40 * dpr)), x = (cw - bw) / 2, y = 52 * dpr, h = 54 * dpr;
    ctx.fillStyle = 'rgba(6,8,20,.78)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, bw, h, 14 * dpr) : ctx.rect(x, y, bw, h); ctx.fill(); ctx.clip();
    ctx.fillStyle = w.color; ctx.fillRect(x, y + h - 4 * dpr, bw * clamp(STATE.battle), 4 * dpr);
    ctx.fillText(one, cw / 2, y + 18 * dpr, bw - 16 * dpr); ctx.fillStyle = '#e8ebf6'; ctx.font = `600 ${13 * dpr}px system-ui,sans-serif`; ctx.fillText(two, cw / 2, y + 37 * dpr); ctx.restore();
  }

  /* ---------- snappy hand lock + intentional-only throw detector ---------- */
  const hand = { x: 0, y: 0, size: 0, vx: 0, vy: 0, grow: 0, at: 0, ok: false, vHist: [], pushFrames: 0 };
  const second = { x: 0, y: 0, ok: false };
  let pointer = { x: .5, y: .56 }, lastSign = null;
  function followLocked(o, p, size) {
    if (!p) { o.ok = false; return; }
    if (!o.ok) { o.x = p.x; o.y = p.y; o.ok = true; return; }
    const dx = p.x - o.x, dy = p.y - o.y, step = Math.hypot(dx, dy);
    const ref = Math.max(1, size || 60);
    /* near-instant tracking on real hand movement, light jitter filter when still, strict leash so it NEVER lags off-hand */
    const a = step < ref * .09 ? .62 : .92;
    o.x += dx * a; o.y += dy * a;
    const err = Math.hypot(p.x - o.x, p.y - o.y), maxLeash = ref * .28;
    if (err > maxLeash) { o.x = p.x - (p.x - o.x) / err * maxLeash; o.y = p.y - (p.y - o.y) / err * maxLeash; }
  }
  function isIntentionalThrow(hObj, p, now) {
    const go = Math.hypot(hObj.vx, hObj.vy) / Math.max(1, hObj.size);
    const hist = hObj.vHist;
    const consistentFlick = hist.length >= 2 && go > 8.6 && ((hist[hist.length - 1].vx * hist[hist.length - 2].vx + hist[hist.length - 1].vy * hist[hist.length - 2].vy) > 0);
    const push = hObj.pushFrames >= 2;
    const gone = !p && go > 5.5 && hist.length >= 2 && now - hObj.at > 70 && now - hObj.at < 340;
    return { yes: (consistentFlick && !!p) || (push && !!p) || gone, fast: consistentFlick || gone };
  }
  /* deliberate let-go release check: lets you discharge any charged technique cleanly by releasing/opening your hand */
  function isLetGoRelease(activeId, rawSign) {
    const h0 = rawSign?.handRef || rawSign?.hands?.[0];
    if (!h0) return false;
    if (activeId === 'musou') return h0.open || h0.up.filter(Boolean).length >= 3;
    if (activeId === 'chidori') return h0.open || h0.up.filter(Boolean).length >= 3;
    if (activeId === 'fireball') return h0.open || (!rawSign.id && h0.up.filter(Boolean).length >= 3);
    if (activeId === 'rasengan') return h0.fist;
    if (activeId === 'purple') return STATE.purpleMerged && (!rawSign.id || (rawSign.hands.length >= 2 && rawSign.hands.every(x => x.fist)));
    return false;
  }

  function frame(ctx, o) {
    const { cw, ch, dpr, now, live, vid } = o, k = clamp((now - lastAt) / 16.7, .2, 3); lastAt = now;
    ctx.save();
    if (STATE.shake > .4) { ctx.translate(rnd(1, -1) * STATE.shake * dpr * .5, rnd(1, -1) * STATE.shake * dpr * .5); STATE.shake *= .86 ** k; }
    if (live) K.drawVideo(ctx, cw, vid);
    else { const g = ctx.createRadialGradient(cw / 2, ch * .5, 0, cw / 2, ch * .5, Math.max(cw, ch) * .7); g.addColorStop(0, '#1c2036'); g.addColorStop(1, '#090b14'); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch); }

    CAM.wide = cw; CAM.high = ch;
    const sign = readSign(now);
    /* after discharging, ignore the leftover hand pose (e.g. open palm right after letting go of Sword/Chidori) until the hand drops or changes sign */
    if (STATE.waitSign && (!sign.id || sign.id !== STATE.waitSign)) STATE.waitSign = '';
    const inCooldown = now < STATE.cooldownUntil || (!!STATE.waitSign && sign.id === STATE.waitSign);
    const settled = live && !inCooldown ? settle(sign.id, now, o.fresh) : '';
    const camId = sword.stage ? 'musou' : settled;
    const id = camId || (now < STATE.cooldownUntil ? '' : STATE.demo), base = Math.min(cw, ch) * .16;
    if (sign.id && sign.id === camId) lastSign = sign;

    /* keep anchored to the exact hand that cast the sign, even during brief 1-frame sign transition */
    let p = sign.at[0], who = sign.hands[0];
    if (sign.hands.length) {
      who = (camId !== sign.id && sign.hands.find(x => x.id === hand.who)) || sign.hands.find(x => anchorFor(sign.id, x) === p || x.palm === p) || who;
      if (camId !== sign.id && camId !== 'purple') p = anchorFor(camId || STATE.active, who);
    }
    if (o.fresh && p) {
      const dt = Math.max(.016, (now - hand.at) / 1000), z = who?.size || sign.size || 1;
      if (hand.at && dt < .26 && hand.who === who?.id) {
        const ivx = (p.x - hand.rx) / dt, ivy = (p.y - hand.ry) / dt;
        hand.vx = hand.vx + (ivx - hand.vx) * .65;
        hand.vy = hand.vy + (ivy - hand.vy) * .65;
        hand.grow = hand.grow + ((z - hand.rs) / Math.max(1, hand.rs) / dt - hand.grow) * .6;
        hand.vHist.push({ vx: ivx, vy: ivy }); if (hand.vHist.length > 3) hand.vHist.shift();
        hand.pushFrames = hand.grow > 1.75 ? hand.pushFrames + 1 : 0;
      } else { hand.vx = hand.vy = hand.grow = 0; hand.vHist.length = 0; hand.pushFrames = 0; }
      hand.rx = p.x; hand.ry = p.y; hand.rs = z; hand.at = now; hand.who = who?.id;
    }
    if (p) hand.size += ((sign.size || base) - hand.size) * (hand.size ? .42 : 1);
    followLocked(hand, p, hand.size || base);
    followLocked(second, camId === 'purple' ? sign.at[1] : null, hand.size || base);

    /* Raiden Shogun Electro Sword 3-stage lifecycle: Chest Seal -> Pull Out -> Swing Left/Right -> Open Hand Discharge */
    if (live && !inCooldown) {
      if (camId === 'musou' && !sword.stage && p) {
        sword.stage = 'seal'; sword.origin = { x: hand.x, y: hand.y }; sword.handId = who?.id; sword.openAt = 0; sword.drawProg = 0;
      } else if (sword.stage === 'seal') {
        if (!p) { sword.stage = ''; sword.origin = null; }
        else if (isLetGoRelease('musou', sign)) {
          sword.openAt ||= now;
          if (now - sword.openAt >= 120) { sword.stage = ''; sword.origin = null; sword.openAt = 0; STATE.active = ''; quiet(); }
        } else {
          sword.openAt = 0;
          if (sword.origin && dist({ x: hand.x, y: hand.y }, sword.origin) >= Math.max(36, (hand.size || base) * 1.05)) {
            sword.stage = 'drawn'; sword.drawProg = 1;
            wantSound()?.draw(side(hand.x));
            STATE.shake = 14; STATE.flash = .48; STATE.flashColor = '210,135,255';
            triggerImpact('196,107,255', .82);
            say(spell('musou'), true);
            spark(sword.origin.x, sword.origin.y, '225,175,255', 34, 12 * dpr);
          }
        }
      } else if (sword.stage === 'drawn') {
        if (isLetGoRelease('musou', sign)) {
          sword.openAt ||= now;
          if (now - sword.openAt >= 115) {
            release('musou', hand.x, hand.y, hand.vx, hand.vy, hand.size || base, dpr, sign.id || 'rasengan', now);
            STATE.active = ''; STATE.charge = 0; STATE.readyDing = false; quiet();
          }
        } else if (!p && now - hand.at > 450) {
          sword.stage = ''; sword.origin = null; sword.openAt = 0; STATE.active = ''; quiet();
        } else {
          sword.openAt = 0;
        }
      }
    } else if (!live && STATE.demo === 'musou' && now >= STATE.cooldownUntil) {
      /* no-camera demo mode: sword is already drawn and swings smoothly with pointer left/right! */
      sword.stage = 'drawn';
    } else if (!live && sword.stage) {
      sword.stage = ''; sword.origin = null;
    }

    /* Discharge for non-sword projectile techniques: intentional flick/push OR deliberate let-go (~125ms) */
    const was = STATE.active;
    if (was && STATE.charge >= .45 && !spell(was).domain && !spell(was).sword && live) {
      const thr = isIntentionalThrow(hand, p, now);
      let letGoFired = false;
      if (isLetGoRelease(was, sign)) {
        STATE.letGoAt ||= now;
        if (now - STATE.letGoAt >= 125) letGoFired = true;
      } else {
        STATE.letGoAt = 0;
      }
      if (thr.yes || letGoFired) {
        const tx = was === 'purple' && second.ok ? (hand.x + second.x) / 2 : hand.x;
        const ty = was === 'purple' && second.ok ? (hand.y + second.y) / 2 : hand.y;
        const leftover = letGoFired ? (sign.id || (was === 'rasengan' ? 'chidori' : 'rasengan')) : was;
        release(was, tx, ty, thr.fast ? hand.vx : 0, thr.fast ? hand.vy : -8 * dpr, hand.size || base, dpr, leftover, now);
        STATE.active = ''; STATE.charge = 0; STATE.readyDing = false; STATE.letGoAt = 0;
        hand.vx = hand.vy = hand.grow = 0; hand.vHist.length = 0; hand.pushFrames = 0;
        quiet();
      }
    } else {
      STATE.letGoAt = 0;
    }

    const activeId = now < STATE.cooldownUntil ? '' : (sword.stage ? 'musou' : id);
    if (activeId && activeId !== STATE.active) {
      STATE.active = activeId; STATE.charge = .12; STATE.readyDing = false; STATE.purpleMerged = false; STATE.letGoAt = 0;
      if (activeId !== 'musou' || !live) say(spell(activeId));
      STATE.flash = .32; STATE.flashColor = spell(activeId).domain ? '255,255,255' : spell(activeId).rgb;
      if (spell(activeId).domain) triggerImpact(spell(activeId).rgb, .9);
      wantSound()?.start(activeId, side(p?.x ?? cw * pointer.x));
    } else if (activeId) {
      const prevC = STATE.charge;
      STATE.charge = Math.min(1, STATE.charge + .015 * k);
      if (prevC < .96 && STATE.charge >= .96 && !STATE.readyDing && !spell(activeId).domain && !spell(activeId).sword) {
        STATE.readyDing = true; wantSound()?.ready(activeId, side(p?.x ?? cw * pointer.x));
      }
      sound?.hold(STATE.charge, side(p?.x ?? cw * pointer.x));
    } else {
      if (STATE.active) quiet();
      STATE.active = ''; STATE.charge = 0; STATE.readyDing = false; STATE.purpleMerged = false; STATE.letGoAt = 0;
    }

    const dom = activeId && spell(activeId).domain ? activeId : now < STATE.domainUntil ? STATE.dom : '';
    if (dom && dom !== STATE.dom) { STATE.dom = dom; STATE.open = 0; cuts.length = 0; }
    STATE.open = clamp(STATE.open + (dom ? .024 : -.05) * k);
    if (STATE.open > 0) domain(ctx, o, k); else STATE.dom = dom;

    let spot = { x: cw * pointer.x, y: ch * pointer.y, r: 0 };
    const demoVx = !live ? (spot.x - (sword.lastPx || spot.x)) * 55 : 0;
    sword.lastPx = spot.x;
    if (activeId && !spell(activeId).domain) {
      const activeHands = camId && p ? (activeId === 'purple' && second.ok ? [{ x: hand.x, y: hand.y }, { x: second.x, y: second.y }, { x: (hand.x + second.x) / 2, y: (hand.y + second.y) / 2 }] : [{ x: hand.x, y: hand.y }]) : [spot];
      const s = camId && p ? { ...lastSign, ...sign, at: activeHands, size: hand.size, gap: activeId === 'purple' ? (sign.gap ?? lastSign?.gap ?? 1.4) : 0 } : { at: [spot], size: base, wrist: null, gap: 1.2 };
      spot = technique(ctx, activeId, s, cw, ch, o.t, dpr, k, camId && p ? hand.vx : demoVx, now);
      if (STATE.charge > .78 && activeId !== 'musou') speedLines(ctx, cw, ch, spot.x, spot.y, (STATE.charge - .78) / .22 * .65, spell(activeId).rgb, o.t, dpr);
      if (STATE.mode === 'free' && activeId !== 'musou') ring(ctx, spot, spell(activeId).rgb, dpr);
    }
    drawSlashesAndRifts(ctx, k, dpr); drawShots(ctx, k, dpr); drawSparks(ctx, k, dpr);

    /* crisp anime hand-skeleton overlay so tracking accuracy can be inspected directly */
    if (STATE.lines) {
      const col = activeId ? spell(activeId).color : '#ffffff';
      ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = '#fff'; ctx.lineWidth = 2 * dpr;
      for (const h of CAM.hands) {
        const q = h.map(toPx);
        for (const f of [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]]) {
          ctx.beginPath(); f.forEach((i, n) => n ? ctx.lineTo(q[i].x, q[i].y) : ctx.moveTo(q[i].x, q[i].y)); ctx.stroke();
        }
        for (const pt of q) { ctx.beginPath(); ctx.arc(pt.x, pt.y, 2.5 * dpr, 0, 7); ctx.fill(); }
      }
      if (hand.ok && activeId && !spell(activeId).domain) {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5 * dpr; ctx.beginPath(); ctx.arc(hand.x, hand.y, 7 * dpr, 0, 7); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();

    drawImpact(ctx, cw, ch, spot.x || cw * .5, spot.y || ch * .5, k, dpr);
    if (STATE.flash > .02) { ctx.fillStyle = `rgba(${STATE.flashColor},${STATE.flash})`; ctx.fillRect(0, 0, cw, ch); STATE.flash *= .66 ** k; }
    drawBattle(ctx, o, activeId, k, spot); drawTitle(ctx, o); STATE.spot = spot;
    let tip = '';
    if (!live && STATE.demo === 'musou') tip = 'Move left & right to swing the Electro Sword · Tap to unleash final cut';
    else if (live && !STATE.over && !K.AI.loading) {
      if (!CAM.hands.length && !STATE.demo && STATE.mode === 'free' && !STATE.title) {
        tip = K.dark() ? 'It is dark in front of you. Turn on a light, so your hands can be seen' : 'Open palm for Rasengan · Fist on chest & pull out for Electro Sword';
      } else if (activeId === 'musou') {
        tip = sword.stage === 'seal' ? 'Electro seal lit! Pull your fist out to draw the sword' : 'Swing left & right to slash! Open your hand to unleash final cut';
      } else if (activeId === 'chidori') {
        tip = STATE.charge >= .45 ? 'Open your hand or flick forward to discharge Chidori' : 'Hold your fist to charge Chidori…';
      } else if (activeId === 'fireball') {
        tip = STATE.charge >= .45 ? 'Open your hand or flick forward to launch Fireball' : 'Hold rock sign to charge Fireball…';
      } else if (activeId === 'rasengan') {
        tip = STATE.charge >= .45 ? 'Flick forward or close your hand to launch Rasengan' : 'Hold open palm to charge Rasengan…';
      } else if (activeId === 'purple') {
        tip = !STATE.purpleMerged && sign.gap > 1.85 ? 'Bring both palms together to fuse Blue and Red into Hollow Purple' : STATE.charge >= .45 ? 'Flick forward or let go to fire Hollow Purple' : 'Charging Hollow Purple…';
      }
    }
    K.hint(tip);
  }

  let bound = null;
  const def = {
    tab: 'jutsu', view: 'jutsu', effects: ['orb', 'void', 'shrine'], noCam: 'Tap a technique below, then tap the picture to throw it.',
    start: { title: 'Anime Jutsu', text: 'Make a hand sign to start a technique, then flick to throw it. Or tap a technique below to try it without a camera.' },
    needs: () => ['hands', 'person'], uses: () => STATE.open > 0 || spell(STATE.active)?.domain ? { hands: 1, person: 1 } : { hands: 1 }, demo: () => !!STATE.demo && !CAM.on,
    status: () => STATE.active ? spell(STATE.active).name : `${CAM.hands.length}/2 hands`,
    dock: () => `<button type="button" class="chip${STATE.lines ? ' on' : ''}" id="jutsu-lines" aria-pressed="${STATE.lines}">Hand lines</button><button type="button" class="chip cam-ico" id="jutsu-mute" aria-pressed="${STATE.muted}" title="${STATE.muted ? 'Sound on' : 'Sound off'}" aria-label="${STATE.muted ? 'Sound on' : 'Sound off'}">${STATE.muted ? K.ICON.quiet : K.ICON.sound}</button>`,
    under: () => `${STATE.over ? `<div class="card cam-over" role="status"><b>Time's up: ${STATE.score} points</b><span class="mut">Best ${STATE.hi}</span><button type="button" class="btn" id="jutsu-again">Play again</button></div>` : ''}
      <div class="cam-row"><div class="project-strip" role="group" aria-label="Mode"><button type="button" class="chip${STATE.mode === 'free' ? ' on' : ''}" aria-pressed="${STATE.mode === 'free'}" id="jutsu-free">Free play</button><button type="button" class="chip${STATE.mode === 'battle' ? ' on' : ''}" aria-pressed="${STATE.mode === 'battle'}" id="jutsu-battle">Battle</button></div><span class="mut">${STATE.mode === 'battle' ? 'Copy the sign shown. 60 seconds.' : STATE.hi ? 'Best battle score ' + STATE.hi : ''}</span></div>
      ${STATE.mode === 'free' ? `<div class="cam-spells">${SPELLS.map(s => `<button type="button" class="card cam-spell" data-spell="${s.id}" aria-pressed="${STATE.demo === s.id}" style="--c:${s.color}"><i aria-hidden="true"></i><span><b>${esc(s.name)}</b><small>${esc(s.gesture)}</small></span></button>`).join('')}</div>` : ''}`,
    bind(root) {
      const on = (q, f) => root.querySelector(q)?.addEventListener('click', f);
      on('#jutsu-lines', () => { STATE.lines = !STATE.lines; K.update(); });
      on('#jutsu-mute', () => { STATE.muted = !STATE.muted; if (STATE.muted) quiet(); else if (STATE.active) wantSound()?.start(STATE.active); K.update(); });
      on('#jutsu-free', () => { STATE.mode = 'free'; STATE.over = false; clearInterval(timer); K.update(); });
      on('#jutsu-battle', battle); on('#jutsu-again', battle);
      root.querySelectorAll('[data-spell]').forEach(b => b.addEventListener('click', () => { const id = b.dataset.spell; STATE.demo = STATE.demo === id ? '' : id; K.update(); }));
      const c = root.querySelector('#cam-canvas'); if (bound === c) return; bound = c;
      const move = e => { const r = c.getBoundingClientRect(); pointer = { x: clamp((e.clientX - r.left) / r.width, .05, .95), y: clamp((e.clientY - r.top) / r.height, .05, .95) }; };
      c.addEventListener('pointermove', move);
      c.addEventListener('pointerdown', e => {
        if (CAM.def !== def) return; move(e);
        if (STATE.active) {
          const d = c.width / c.clientWidth;
          release(STATE.active, STATE.spot?.x ?? pointer.x * c.width, STATE.spot?.y ?? pointer.y * c.height, 0, -9, hand.size || Math.min(c.width, c.height) * .16, d);
          STATE.charge = 0; STATE.readyDing = false;
        }
      });
    },
    frame,
    stop() {
      quiet(); clearInterval(timer);
      Object.assign(STATE, { mode: 'free', demo: '', active: '', charge: 0, readyDing: false, purpleMerged: false, cooldownUntil: 0, waitSign: '', letGoAt: 0, over: false, open: 0, dom: '', domainUntil: 0, title: null, flash: 0, impact: 0, shake: 0 });
      Object.assign(sword, { stage: '', origin: null, handId: null, angle: -1.57, lastSwing: 0, lastPx: 0, openAt: 0, drawProg: 0 });
      sparks.length = shots.length = cuts.length = debris.length = slashes.length = rifts.length = 0;
      hand.ok = second.ok = false; hand.at = hand.size = hand.pushFrames = 0; hand.vHist.length = 0;
      votes.length = 0; steady = ''; steadyAt = 0;
      Object.assign(clasp, { near: 0, on: false, two: 0, met: 0, gap: 9, shut: 0, was: [], close: 0, jump: 0, edge: false, mid: null });
      K.hint('');
    }
  };
  window._jutsuInternals = { SPELLS, STATE, sword, readHand, readSign, settle, followLocked, isIntentionalThrow, isLetGoRelease, inChestZone, anchorFor, reset: () => def.stop() };
  window.jutsuPage = tab => !tab && K.last() ? K.open(K.last()) : K.render(def);
  addEventListener('lil-sync', e => { if (e.detail.includes(HI_KEY)) STATE.hi = Math.max(STATE.hi, Number(localStorage.getItem(HI_KEY)) || 0); });
})();
