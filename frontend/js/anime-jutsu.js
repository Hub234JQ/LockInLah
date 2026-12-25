/* LockInLah - Anime Jutsu tab of the Anime Cam page. Hand signs start a technique; the domains replace your background and leave you in front.
   The camera, hand finding and graphics effects come from cam-kit.js. */
(function () {
  const K = window.camKit, { CAM, toPx, fx, esc } = K, HI_KEY = 'amlq-jutsu-hi-v1';
  const SPELLS = [
    { id: 'rasengan', name: 'Rasengan', jp: '螺旋丸', gesture: 'Open palm', color: '#4cc3ff', rgb: '76,195,255' },
    { id: 'chidori', name: 'Chidori', jp: '千鳥', gesture: 'Fist', color: '#8fb8ff', rgb: '143,184,255' },
    { id: 'fireball', name: 'Fireball Jutsu', jp: '豪火球', gesture: 'Rock sign', color: '#ff8a3c', rgb: '255,138,60' },
    { id: 'purple', name: 'Hollow Purple', jp: '虚式「茈」', gesture: 'Two open palms', color: '#c07bff', rgb: '192,123,255' },
    { id: 'void', name: 'Unlimited Void', jp: '無量空処', gesture: 'Peace sign', color: '#8ea2ff', rgb: '142,162,255', domain: true },
    { id: 'shrine', name: 'Malevolent Shrine', jp: '伏魔御厨子', gesture: 'Hands clasped', color: '#ff4a3d', rgb: '255,74,61', domain: true }
  ];
  const spell = id => SPELLS.find(s => s.id === id) || null;
  const STATE = { mode: 'free', demo: '', active: '', charge: 0, battle: 0, muted: false, lines: false, score: 0, combo: 0, left: 60, want: null, over: false, hi: Number(localStorage.getItem(HI_KEY)) || 0, dom: '', open: 0, domainUntil: 0, shake: 0, flash: 0, flashColor: '255,255,255', title: null };
  let timer = 0, lastThrow = 0, lastAt = 0;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (a = 1, b = 0) => b + Math.random() * (a - b), ease = v => 1 - (1 - clamp(v)) ** 3;

  /* ---------- sound: jutsu-sound.js makes it, loaded the first time it is needed ---------- */
  let sound = null, soundCtx = null, soundAsk = null;
  const side = x => clamp((x / (CAM.wide || 1) - .5) * 1.7, -1, 1);
  function wantSound() {
    if (STATE.muted) return null;
    if (sound) { if (soundCtx.state === 'suspended') soundCtx.resume().catch(() => {}); return sound; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    soundAsk ||= new Promise((ok, no) => { if (window.makeJutsuSound) return ok(); const e = document.createElement('script'); e.src = './frontend/js/jutsu-sound.js?v=1'; e.onload = ok; e.onerror = () => { e.remove(); no(); }; document.head.append(e); })
      .then(() => { soundCtx = new AC(); sound = window.makeJutsuSound(soundCtx); if (STATE.active && !STATE.muted) sound.start(STATE.active, side(hand.x)); }).catch(() => { soundAsk = null; });
    return null;
  }
  const quiet = () => sound?.stop();

  /* ---------- reading the hand signs, measured in hand sizes so distance from the camera does not matter ---------- */
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function readHand(lm) {
    const q = lm.map(toPx), out = (tip, pip) => dist(q[tip], q[0]) > dist(q[pip], q[0]) * 1.14, mid = ids => ids.reduce((s, i) => ({ x: s.x + q[i].x / ids.length, y: s.y + q[i].y / ids.length }), { x: 0, y: 0 });
    const f = [out(8, 6), out(12, 10), out(16, 14), out(20, 18)];
    return { q, f, open: f.every(Boolean), fist: !f.some(Boolean), palm: mid([0, 5, 9, 13, 17]), wrist: q[0], size: Math.max(dist(q[0], q[9]), dist(q[5], q[17]) * 1.2, 1), id: lm.id };
  }
  /* clasped hands often look like one hand, so remember two hands that met */
  const clasp = { near: 0, on: false, two: 0, other: 0, gap: 0, shut: 0, met: 0, was: [], close: 0, jump: 0 };
  function readSign(now) {
    const h = CAM.hands.map(readHand), none = { id: '', at: h.map(x => x.palm), size: h[0]?.size || 0, hands: h };
    if (h.length >= 2) {
      const gap = dist(h[0].palm, h[1].palm) / ((h[0].size + h[1].size) / 2); const was = clasp.was; if (!was.length || was[was.length - 1].gap !== gap) was.push({ t: now, gap }); while (now - was[0].t > 1500) was.shift(); const leap = gap - clasp.gap; clasp.gap = gap; clasp.shut = Math.max(...was.map(w => w.gap)) - gap;
      const mid2 = { x: (h[0].palm.x + h[1].palm.x) / 2, y: (h[0].palm.y + h[1].palm.y) / 2 }; if (clasp.close && now - clasp.close < 300 && leap > 1.4) clasp.jump = now; // no real hand moves that far in one picture: both are hidden and the finder grabbed something else
      if (clasp.jump && now - clasp.jump < 1400) return { ...none, id: 'shrine', at: [mid2] }; clasp.jump = 0; if (gap < 1.7 && clasp.shut > .6) clasp.close = now;
      clasp.edge = h.some(x => x.palm.y > CAM.high * .88 || x.palm.x < CAM.wide * .08 || x.palm.x > CAM.wide * .92); clasp.met = 0;
      clasp.two = now; if (gap < 1.7) clasp.near = now;
      clasp.on = gap < 1; const mid = { x: (h[0].palm.x + h[1].palm.x) / 2, y: (h[0].palm.y + h[1].palm.y) / 2 };
      if (clasp.on) return { ...none, id: 'shrine', at: [mid] };
      if (h[0].open && h[1].open) return { ...none, id: 'purple', gap, at: [h[0].palm, h[1].palm, mid], size: (h[0].size + h[1].size) / 2 };
    } else if (h.length === 1) { const f = h[0].f; if (!(f[0] && !f[2] && f[1] !== f[3])) clasp.other = now; if (now - clasp.near < 350) clasp.on = true; if (clasp.on && (h[0].open || now - clasp.other > 400 || now - clasp.two > 6000)) clasp.on = false; if (clasp.on) return { ...none, id: 'shrine' }; }
    else if (now - clasp.near > 500) clasp.on = false;
    if (h.length < 2 && clasp.jump && now - clasp.jump < 1400) { clasp.met = now; clasp.jump = 0; }
    /* pressed palms hide each other, so the finder often sees nothing at all. Two hands that were closing in on each other and then vanished have met */
    if (h.length < 2 && !clasp.met && now - clasp.two < 700 && !clasp.edge && (clasp.gap < 1.5 || (clasp.gap < 2.8 && clasp.shut > .9))) clasp.met = now;
    if (clasp.met && (h.length >= 2 || now - clasp.met > 4000 || (h.length === 1 && h[0].open && now - clasp.met > 500))) clasp.met = 0;
    if (clasp.met) return { ...none, id: 'shrine' };
    for (const x of h) {
      const [i, m, r, p] = x.f, id = i && m && !r && !p ? 'void' : i && !m && !r && p ? 'fireball' : x.fist ? 'chidori' : x.open ? 'rasengan' : '';
      if (id) return { ...none, id, at: [x.palm], size: x.size, wrist: x.wrist };
    }
    return none;
  }

  /* one picture can be read wrongly, so a sign counts when most of the last third of a second agrees, and it stays through short gaps */
  const votes = []; let steady = '', steadyAt = 0;
  function settle(id, now, fresh) {
    if (fresh) votes.push({ id, t: now }); while (votes.length && now - votes[0].t > 340) votes.shift();
    const n = {}; votes.forEach(v => { n[v.id] = (n[v.id] || 0) + 1; }); if (n[steady]) steadyAt = Math.max(steadyAt, votes.findLast?.(v => v.id === steady)?.t || now);
    let top = ''; for (const k in n) if (k && (!top || n[k] > n[top])) top = k;
    if (top && top !== steady) {
      const span = now - votes.find(v => v.id === top).t, share = n[top] / votes.length;
      if (n[top] >= 3 && share >= .6 && span >= (spell(top).domain ? 200 : 110)) { steady = top; steadyAt = now; }
    }
    if (steady && now - steadyAt > 480) steady = '';
    return steady;
  }

  /* ---------- sparks ---------- */
  const sparks = [];
  function spark(x, y, rgb, n, speed, up = 0, inward = 0) {
    for (let i = 0; i < n && sparks.length < 260; i++) {
      const a = rnd(6.283), v = rnd(1.3, .3) * speed;
      if (inward) { const d = rnd(1.5, .8) * inward; sparks.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: -Math.cos(a) * d * .085, vy: -Math.sin(a) * d * .085, r: rnd(2.6, 1), life: 1, fade: .075, rgb, pull: 1 }); }
      else sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, r: rnd(3.4, 1), life: 1, fade: rnd(.045, .02), rgb });
    }
  }
  function drawSparks(ctx, k, dpr) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]; p.x += p.vx * k; p.y += p.vy * k; if (!p.pull) { p.vx *= .97; p.vy = p.vy * .97 + .05 * k; } p.life -= p.fade * k; if (p.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.strokeStyle = `rgba(${p.rgb},${p.life})`; ctx.lineWidth = p.r * p.life * dpr; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2); ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- effects ---------- */
  function glow(ctx, x, y, r, rgb, a = 1) { if (r <= 0) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.4, `rgba(${rgb},${a * .34})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  /* darken the room and let the technique light it */
  function light(ctx, cw, ch, x, y, r, rgb, power) {
    ctx.save(); ctx.fillStyle = `rgba(4,6,20,${.5 * power})`; ctx.fillRect(0, 0, cw, ch); ctx.globalCompositeOperation = 'screen'; glow(ctx, x, y, r, rgb, .62 * power); ctx.restore();
  }
  function orb(ctx, kind, x, y, d, power, c1, c2, rgb) {
    if (fx.ready('orb')) { ctx.drawImage(fx.orb(kind, d, power, c1, c2), x - d / 2, y - d / 2, d, d); return; }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, d / 2, rgb); glow(ctx, x, y, d / 5, '255,255,255'); ctx.restore();
  }
  function bolt(ctx, x0, y0, x1, y1, rough, width, rgb, a = 1) {
    let pts = [{ x: x0, y: y0 }, { x: x1, y: y1 }], off = rough;
    for (let n = 0; n < 5; n++) { const next = [pts[0]]; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1, o = rnd(1, -1) * off; next.push({ x: (p.x + q.x) / 2 - dy / l * o, y: (p.y + q.y) / 2 + dx / l * o }, q); } pts = next; off *= .54; }
    const path = () => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); };
    for (const [w, c, al] of [[width * 5, rgb, .16], [width * 2.3, rgb, .5], [width, '255,255,255', 1]]) { path(); ctx.strokeStyle = `rgba(${c},${al * a})`; ctx.lineWidth = w; ctx.stroke(); }
    return pts;
  }
  function chidori(ctx, x, y, size, power, dpr, wrist) {
    orb(ctx, 2, x, y, size * (1.9 + power), power, [.6, .8, 1], [.12, .3, 1], '143,184,255');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
    const n = 5 + Math.round(power * 6), away = wrist ? Math.atan2(y - wrist.y, x - wrist.x) : -Math.PI / 2;
    for (let i = 0; i < n; i++) {
      const a = i % 3 ? rnd(6.283) : away + rnd(.9, -.9), len = size * rnd(2.4, .9) * (.7 + power * .9), pts = bolt(ctx, x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, len * .2, rnd(2.2, .9) * dpr, '96,150,255', rnd(1, .5));
      if (i % 2) { const p = pts[Math.floor(pts.length * .55)], b = a + rnd(1, -1); bolt(ctx, p.x, p.y, p.x + Math.cos(b) * len * .4, p.y + Math.sin(b) * len * .4, len * .09, 1 * dpr, '96,150,255', .7); }
    }
    if (wrist) for (let i = 0; i < 2; i++) bolt(ctx, x, y, wrist.x + (wrist.x - x) * 1.3 + rnd(size * .4, -size * .4), wrist.y + (wrist.y - y) * 1.3 + rnd(size * .4, -size * .4), size * .3, 1.3 * dpr, '96,150,255', .7);
    ctx.restore(); if (Math.random() < .7) spark(x, y, '190,215,255', 2, 9 * dpr);
  }
  function technique(ctx, id, s, cw, ch, t, dpr) {
    const c = STATE.charge, x = s.at[0].x, y = s.at[0].y, size = s.size, rgb = spell(id).rgb, power = .35 + c * .65; let r = size * 2;
    if (id === 'rasengan') {
      const d = size * (1.9 + c * 1.7), jx = c > .9 ? rnd(2, -2) * dpr : 0, oy = y - size * .25; light(ctx, cw, ch, x, oy, d * 2.6, rgb, power);
      orb(ctx, 0, x + jx, oy + jx, d, c, [.45, .84, 1], [.03, .32, 1], rgb); r = d * .5; spark(x, oy, '170,228,255', 1, 0, 0, d * .8);
    } else if (id === 'chidori') { light(ctx, cw, ch, x, y, size * 6.5, rgb, power * rnd(1, .8)); chidori(ctx, x, y, size, c, dpr, s.wrist); r = size * 1.3; }
    else if (id === 'fireball') {
      const d = size * (2.6 + c * 2.4), oy = y - size * .5; light(ctx, cw, ch, x, oy, d * 2.2, rgb, power * rnd(1, .9)); orb(ctx, 1, x, oy, d, c, [1, .6, .1], [1, .1, 0], rgb); r = d * .45; if (Math.random() < .8) spark(x + rnd(d, -d) * .2, oy, Math.random() < .5 ? '255,170,70' : '255,225,130', 2, 3.4 * dpr, 2.6 * dpr);
    } else if (id === 'purple') {
      if (s.at.length > 1 && s.gap > 3.1) { /* blue in one hand, red in the other */
        const [a, b] = s.at, d = size * (1.6 + c * .8), m = s.at[2]; light(ctx, cw, ch, m.x, m.y, Math.max(cw, ch) * .6, rgb, power);
        orb(ctx, 2, a.x, a.y, d, c, [.35, .7, 1], [.02, .16, 1], '80,150,255'); orb(ctx, 2, b.x, b.y, d, c, [1, .42, .36], [1, .03, .08], '255,80,80');
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; bolt(ctx, a.x, a.y, b.x, b.y, dist(a, b) * .1, 1.6 * dpr, '192,123,255', .8); ctx.restore(); return { x: m.x, y: m.y, r: 0 };
      }
      const m = s.at[2] || s.at[0], d = size * (2.6 + c * 2.2); light(ctx, cw, ch, m.x, m.y, d * 2.6, rgb, power); orb(ctx, 2, m.x, m.y, d, c, [.86, .5, 1], [.42, .04, .95], rgb); spark(m.x, m.y, '222,180,255', 1, 0, 0, d * .8); return { x: m.x, y: m.y, r: d * .46 };
    }
    return { x, y: id === 'rasengan' ? y - size * .25 : id === 'fireball' ? y - size * .5 : y, r };
  }
  function ring(ctx, p, rgb, dpr) { /* how charged it is */
    if (!p.r || STATE.charge > .985) return; ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 2.5 * dpr; ctx.strokeStyle = 'rgba(255,255,255,.14)'; const r = p.r + 6 * dpr; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.stroke();
    ctx.strokeStyle = `rgba(${rgb},${STATE.charge > .98 ? .55 : .95})`; ctx.beginPath(); ctx.arc(p.x, p.y, r, -Math.PI / 2, -Math.PI / 2 + 6.283 * STATE.charge); ctx.stroke(); ctx.restore();
  }

  /* ---------- the shrine: drawn once, then raised behind you ---------- */
  let shrineCv = null;
  function shrineArt() {
    if (shrineCv) return shrineCv; const c = shrineCv = document.createElement('canvas'); c.width = 1000; c.height = 700; const x = c.getContext('2d');
    const roof = (y, w, h, lift) => { x.beginPath(); x.moveTo(500 - w * .16, y - h); x.quadraticCurveTo(500 - w * .24, y - h * .2, 500 - w * .5, y - lift); x.quadraticCurveTo(500 - w * .56, y - lift - 26, 500 - w * .585, y - lift - 44); x.quadraticCurveTo(500 - w * .56, y + 6, 500 - w * .4, y + 16); x.lineTo(500 + w * .4, y + 16); x.quadraticCurveTo(500 + w * .56, y + 6, 500 + w * .585, y - lift - 44); x.quadraticCurveTo(500 + w * .56, y - lift - 26, 500 + w * .5, y - lift); x.quadraticCurveTo(500 + w * .24, y - h * .2, 500 + w * .16, y - h); x.closePath(); x.fill(); x.stroke(); };
    const g = x.createLinearGradient(0, 40, 0, 700); g.addColorStop(0, '#2a0709'); g.addColorStop(.6, '#120305'); g.addColorStop(1, '#070102'); x.fillStyle = g; x.strokeStyle = 'rgba(255,86,48,.75)'; x.lineWidth = 3; x.shadowColor = 'rgba(255,60,24,.7)'; x.shadowBlur = 16;
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { x.beginPath(); const bx = 500 + s * (300 + i * 42), top = 250 + i * 72; x.moveTo(bx, 700); x.quadraticCurveTo(bx + s * (96 - i * 8), top + 170, bx + s * (22 - i * 12), top); x.quadraticCurveTo(bx + s * (56 - i * 8), top + 190, bx - s * 30, 700); x.closePath(); x.fill(); x.stroke(); }
    x.fillRect(268, 380, 464, 320); roof(196, 420, 100, 6); x.fillRect(352, 206, 296, 76); x.strokeRect(352, 206, 296, 76); roof(392, 660, 116, 12);
    for (const px of [292, 392, 588, 688]) { x.fillRect(px, 404, 22, 296); x.strokeRect(px, 404, 22, 296); }
    x.shadowBlur = 40; x.fillStyle = '#ff3b1c'; x.beginPath(); x.ellipse(500, 560, 82, 104, 0, 0, 7); x.fill(); x.shadowBlur = 0; x.fillStyle = '#180204'; x.beginPath(); x.ellipse(500, 566, 70, 92, 0, 0, 7); x.fill();
    x.fillStyle = '#f3d9c4'; for (let i = -3; i <= 3; i++) { const k = 1 - Math.abs(i) * .13; for (const [y, d] of [[566 - 88 * k, 1], [566 + 88 * k, -1]]) { x.beginPath(); x.moveTo(500 + i * 18 - 8, y); x.lineTo(500 + i * 18 + 8, y); x.lineTo(500 + i * 18, y + d * 34 * k); x.fill(); } }
    for (let i = 0; i < 26; i++) { const sx = 30 + i * 38 + (i % 3) * 9, sy = 682 - (i * 37 % 34), r = 17 + i % 4 * 4; x.fillStyle = '#2b1210'; x.strokeStyle = 'rgba(255,120,80,.4)'; x.lineWidth = 2; x.beginPath(); x.arc(sx, sy, r, Math.PI * .9, Math.PI * 2.1); x.lineTo(sx + r * .5, sy + r * .9); x.lineTo(sx - r * .5, sy + r * .9); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#050101'; for (const s of [-1, 1]) { x.beginPath(); x.arc(sx + s * r * .38, sy + 1, r * .24, 0, 7); x.fill(); } }
    return c;
  }
  const cuts = [];
  function domain(ctx, o, k) {
    const { cw, ch, dpr, vid, live, t } = o, id = STATE.dom, open = ease(STATE.open), shrine = id === 'shrine', me = live ? K.person(vid, shrine ? 'rgba(150,14,8,.3)' : 'rgba(70,60,190,.24)') : null;
    ctx.save(); if (live && !me) ctx.globalAlpha = .62; // still finding the outline: let you show through
    if (fx.ready(id)) ctx.drawImage(fx.place(id, cw, ch, open), 0, 0, cw, ch); else { ctx.fillStyle = shrine ? `rgba(70,6,8,${open * .8})` : `rgba(10,8,44,${open * .85})`; ctx.fillRect(0, 0, cw, ch); }
    ctx.restore();
    if (shrine) { const a = shrineArt(), h = ch * .74, w = h * 1000 / 700, up = ease((STATE.open - .25) / .75); if (up > 0) { ctx.save(); ctx.globalAlpha = up; ctx.drawImage(a, (cw - w) / 2, ch * .74 - h + (1 - up) * h * .5, w, h); ctx.restore(); } }
    if (me) { ctx.save(); ctx.shadowColor = shrine ? 'rgba(255,72,32,.95)' : 'rgba(165,190,255,.95)'; ctx.shadowBlur = 20 * dpr * open; K.drawVideo(ctx, cw, me); ctx.restore(); }
    if (shrine && STATE.open > .6) {
      if (Math.random() < .3 * k) { const a = rnd(.9, -.9) + (Math.random() < .5 ? 0 : 1.3), x = rnd(cw), y = rnd(ch), l = rnd(1, .5) * Math.hypot(cw, ch); cuts.push({ x, y, a, l, life: 1 }); wantSound()?.cut(side(x)); if (STATE.shake < 4) STATE.shake = 4; spark(x, y, '255,150,120', 4, 7 * dpr); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = cuts.length - 1; i >= 0; i--) { const s = cuts[i]; s.life -= .075 * k; if (s.life <= 0) { cuts.splice(i, 1); continue; } const e = 1 - s.life, dx = Math.cos(s.a) * s.l / 2, dy = Math.sin(s.a) * s.l / 2, w = 7 * dpr * s.life; for (const [f, col] of [[2.4, 'rgba(255,40,20,.45)'], [1, '#fff']]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(s.x - dx, s.y - dy); ctx.quadraticCurveTo(s.x - Math.sin(s.a) * w * f, s.y + Math.cos(s.a) * w * f, s.x + dx * Math.min(1, e * 5), s.y + dy * Math.min(1, e * 5)); ctx.quadraticCurveTo(s.x + Math.sin(s.a) * w * f, s.y - Math.cos(s.a) * w * f, s.x - dx, s.y - dy); ctx.fill(); } }
      ctx.restore();
    } else if (!shrine && Math.random() < .5) spark(rnd(cw), rnd(ch), '200,215,255', 1, 1 * dpr);
  }

  /* ---------- throwing ---------- */
  const shots = [];
  function release(id, x, y, vx, vy, size, dpr) {
    const now = performance.now(), s = spell(id); if (!s || now - lastThrow < 460) return; lastThrow = now; if (!s.domain) wantSound()?.throw(id, side(x), Math.sign(vx) * Math.min(1, Math.abs(vx) / (Math.hypot(vx, vy) || 1))); STATE.shake = 14; STATE.flash = .5; STATE.flashColor = s.rgb; say(s, true);
    if (s.domain) { STATE.dom = id; STATE.domainUntil = now + 4200; return; }
    const m = Math.hypot(vx, vy), dx = m > 1 ? vx / m : rnd(.3, -.3), dy = m > 1 ? vy / m : -.3; shots.push({ id, x, y, vx: dx * 13 * dpr, vy: dy * 13 * dpr, size: Math.max(size, 50 * dpr), age: 0 }); spark(x, y, s.rgb, 26, 9 * dpr);
  }
  function drawShots(ctx, k, dpr) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const b = shots[i], s = spell(b.id); b.age += .021 * k; if (b.age >= 1) { shots.splice(i, 1); continue; }
      const [kind, c1, c2] = { rasengan: [0, [.45, .84, 1], [.03, .32, 1]], chidori: [2, [.6, .8, 1], [.12, .3, 1]], fireball: [1, [1, .6, .1], [1, .1, 0]], purple: [2, [.86, .5, 1], [.42, .04, .95]] }[b.id];
      if (b.age < .5) { b.x += b.vx * k; b.y += b.vy * k; orb(ctx, kind, b.x, b.y, b.size * (2.4 + b.age * 6), 1, c1, c2, s.rgb); spark(b.x, b.y, s.rgb, 3, 6 * dpr); }
      else {
        if (!b.hit) { b.hit = true; wantSound()?.hit(b.id, side(b.x)); STATE.shake = 20; STATE.flash = .7; STATE.flashColor = s.rgb; spark(b.x, b.y, s.rgb, 60, 16 * dpr); }
        const p = (b.age - .5) * 2, r = b.size * (2.6 + ease(p) * 6); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - p) ** 1.5; glow(ctx, b.x, b.y, r, s.rgb); glow(ctx, b.x, b.y, r * .4, '255,255,255');
        for (const [f, w] of [[.72, 9], [.95, 4]]) { ctx.strokeStyle = '#fff'; ctx.lineWidth = w * (1 - p) * dpr; ctx.beginPath(); ctx.ellipse(b.x, b.y, r * f, r * f * .82, 0, 0, 7); ctx.stroke(); } ctx.restore();
      }
    }
  }

  /* ---------- the name card, like in the anime ---------- */
  function say(s, big = false) { STATE.title = { s, big, at: performance.now() }; }
  function drawTitle(ctx, o) {
    const T = STATE.title; if (!T) return; const age = (o.now - T.at) / 1000, long = 1.7; if (age > long) { STATE.title = null; return; }
    const { cw, ch, dpr } = o, a = Math.min(1, age * 7, (long - age) * 4), slide = (1 - ease(age * 4)) * cw * .3, y = ch * .24, size = Math.min(cw * .105, ch * .15, 84 * dpr) * (T.big ? 1.12 : 1);
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const g = ctx.createLinearGradient(0, 0, cw, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.3, 'rgba(4,5,14,.62)'); g.addColorStop(.7, 'rgba(4,5,14,.62)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.transform(1, 0, -.16, 1, 0, 0); const sx = cw / 2 + y * .16; ctx.fillRect(-cw * .1, y - size * .78, cw * 1.4, size * 1.86);
    ctx.font = `900 ${size}px "Yu Mincho","Hiragino Mincho ProN","Noto Serif JP","MS PMincho",serif`; ctx.shadowColor = T.s.color; ctx.shadowBlur = 22 * dpr; ctx.fillStyle = '#fff'; ctx.fillText(T.s.jp, sx - slide, y); ctx.shadowBlur = 6 * dpr; ctx.font = `800 ${Math.max(13 * dpr, size * .27)}px system-ui,sans-serif`; ctx.fillStyle = T.s.color; ctx.fillText((T.s.domain ? 'Domain Expansion: ' : '') + T.s.name, sx + slide, y + size * .74); ctx.restore();
  }

  /* ---------- battle ---------- */
  function nextWant() { const rest = SPELLS.filter(s => s !== STATE.want); STATE.want = rest[Math.floor(Math.random() * rest.length)]; STATE.battle = 0; }
  function battle() {
    Object.assign(STATE, { mode: 'battle', score: 0, combo: 0, left: 60, over: false, demo: '' }); nextWant(); clearInterval(timer);
    timer = setInterval(() => {
      if (STATE.mode !== 'battle' || CAM.def !== def || !document.getElementById('cam-stage')) { clearInterval(timer); return; }
      if (!CAM.on) return; // the clock waits for the camera
      if (--STATE.left <= 0) { STATE.left = 0; STATE.over = true; clearInterval(timer); if (STATE.score > STATE.hi) { STATE.hi = STATE.score; try { localStorage.setItem(HI_KEY, STATE.hi); } catch {} } K.update(); }
    }, 1000); K.update(); if (!CAM.on) void K.start();
  }
  function drawBattle(ctx, o, id, k, at) {
    if (STATE.mode !== 'battle' || !STATE.want || !CAM.on || STATE.over) return; const { cw, dpr } = o, w = STATE.want;
    if (id === w.id) { STATE.battle += .034 * k; if (STATE.battle >= 1) { STATE.combo++; STATE.score += 100 + STATE.combo * 25; if (STATE.combo % 5 === 0) STATE.left = Math.min(99, STATE.left + 5); release(w.id, at.x, at.y, 0, -9, 60 * dpr, dpr); wantSound()?.point(STATE.combo); nextWant(); } } else STATE.battle = Math.max(0, STATE.battle - .014 * k);
    const one = `${w.name}  (${w.gesture})`, two = `${STATE.score} points   ${STATE.left}s${STATE.combo > 1 ? '   x' + STATE.combo : ''}`; ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 ${15 * dpr}px system-ui,sans-serif`; const bw = Math.min(cw * .64, Math.max(230 * dpr, ctx.measureText(one).width + 40 * dpr)), x = (cw - bw) / 2, y = 52 * dpr, h = 54 * dpr;
    ctx.fillStyle = 'rgba(6,8,20,.74)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, bw, h, 14 * dpr) : ctx.rect(x, y, bw, h); ctx.fill(); ctx.clip(); ctx.fillStyle = w.color; ctx.fillRect(x, y + h - 4 * dpr, bw * clamp(STATE.battle), 4 * dpr); ctx.fillText(one, cw / 2, y + 18 * dpr, bw - 16 * dpr); ctx.fillStyle = '#e8ebf6'; ctx.font = `600 ${13 * dpr}px system-ui,sans-serif`; ctx.fillText(two, cw / 2, y + 37 * dpr); ctx.restore();
  }

  /* ---------- every picture ---------- */
  const hand = { x: 0, y: 0, size: 0, vx: 0, vy: 0, grow: 0, at: 0, ok: false }, second = { x: 0, y: 0, ok: false };
  let pointer = { x: .5, y: .56 }, lastSign = null;
  function follow(o, p, a) { if (!p) { o.ok = false; return; } if (!o.ok) { o.x = p.x; o.y = p.y; o.ok = true; } else { o.x += (p.x - o.x) * a; o.y += (p.y - o.y) * a; } }
  function frame(ctx, o) {
    const { cw, ch, dpr, now, live, vid } = o, k = clamp((now - lastAt) / 16.7, .2, 3); lastAt = now;
    ctx.save(); if (STATE.shake > .4) { ctx.translate(rnd(1, -1) * STATE.shake * dpr * .5, rnd(1, -1) * STATE.shake * dpr * .5); STATE.shake *= .86 ** k; }
    if (live) K.drawVideo(ctx, cw, vid); else { const g = ctx.createRadialGradient(cw / 2, ch * .5, 0, cw / 2, ch * .5, Math.max(cw, ch) * .7); g.addColorStop(0, '#1c2036'); g.addColorStop(1, '#090b14'); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch); }

    CAM.wide = cw; CAM.high = ch;
    const sign = readSign(now), camId = live ? settle(sign.id, now, o.fresh) : '', id = camId || STATE.demo, base = Math.min(cw, ch) * .16; if (sign.id && sign.id === camId) lastSign = sign;
    /* while the sign is unclear for a moment, stay with the hand that made it */
    let p = sign.at[0], who = sign.hands[0]; if (sign.hands.length) { who = (camId !== sign.id && sign.hands.find(x => x.id === hand.who)) || sign.hands.find(x => x.palm === p) || who; if (camId !== sign.id && camId !== 'purple') p = who.palm; }
    if (o.fresh && p) {
      const dt = Math.max(.016, (now - hand.at) / 1000), z = who?.size || sign.size || 1;
      if (hand.at && dt < .3 && hand.who === who?.id) { const e = (a, b) => a + (b - a) * .6; hand.vx = e(hand.vx, (p.x - hand.rx) / dt); hand.vy = e(hand.vy, (p.y - hand.ry) / dt); hand.grow = e(hand.grow, (z - hand.rs) / hand.rs / dt); } else hand.vx = hand.vy = hand.grow = 0;
      hand.rx = p.x; hand.ry = p.y; hand.rs = z; hand.at = now; hand.who = who?.id;
    }
    const near = 1 - .45 ** k; follow(hand, p, near); follow(second, camId === 'purple' ? sign.at[1] : null, near); if (p) hand.size += ((sign.size || base) - hand.size) * (hand.size ? .3 : 1);

    /* throw: a quick flick, a push at the camera, or letting go of the sign. A hand that is only lost for a moment is not a throw */
    const was = STATE.active;
    if (was && STATE.charge >= .55 && !spell(was).domain && live) { const go = Math.hypot(hand.vx, hand.vy) / Math.max(1, hand.size), fast = go > 8, push = hand.grow > 1.6, gone = !p && go > 4 && now - hand.at > 90 && now - hand.at < 400; if (((fast || push) && p) || gone || (!id && was !== id && p)) { release(was, hand.x, hand.y, fast || gone ? hand.vx : 0, fast || gone ? hand.vy : 0, hand.size || base, dpr); STATE.charge = 0; hand.vx = hand.vy = hand.grow = 0; } }
    if (id && id !== was) { STATE.active = id; STATE.charge = .12; say(spell(id)); STATE.flash = .3; STATE.flashColor = spell(id).domain ? '255,255,255' : spell(id).rgb; wantSound()?.start(id, side(p?.x ?? cw * pointer.x)); }
    else if (id) { STATE.charge = Math.min(1, STATE.charge + .014 * k); sound?.hold(STATE.charge, side(p?.x ?? cw * pointer.x)); } else { if (STATE.active) quiet(); STATE.active = ''; STATE.charge = 0; }

    const dom = id && spell(id).domain ? id : now < STATE.domainUntil ? STATE.dom : ''; if (dom && dom !== STATE.dom) { STATE.dom = dom; STATE.open = 0; cuts.length = 0; }
    STATE.open = clamp(STATE.open + (dom ? .022 : -.05) * k); if (STATE.open > 0) domain(ctx, o, k); else STATE.dom = dom;

    let spot = { x: cw * pointer.x, y: ch * pointer.y, r: 0 };
    if (id && !spell(id).domain) {
      const s = camId && p ? { ...lastSign, ...sign, at: sign.at.length > 1 ? [{ x: hand.x, y: hand.y }, { x: second.x, y: second.y }, { x: (hand.x + second.x) / 2, y: (hand.y + second.y) / 2 }] : [{ x: hand.x, y: hand.y }], size: hand.size } : { at: [spot], size: base, wrist: null };
      if (id !== 'purple') s.at = [s.at[0]]; spot = technique(ctx, id, s, cw, ch, o.t, dpr); if (STATE.mode === 'free') ring(ctx, spot, spell(id).rgb, dpr);
    }
    drawShots(ctx, k, dpr); drawSparks(ctx, k, dpr);
    if (STATE.lines) for (const h of CAM.hands) { const q = h.map(toPx); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2 * dpr; for (const f of [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]]) { ctx.beginPath(); f.forEach((i, n) => n ? ctx.lineTo(q[i].x, q[i].y) : ctx.moveTo(q[i].x, q[i].y)); ctx.stroke(); } }
    ctx.restore();
    if (STATE.flash > .02) { ctx.fillStyle = `rgba(${STATE.flashColor},${STATE.flash})`; ctx.fillRect(0, 0, cw, ch); STATE.flash *= .8 ** k; }
    drawBattle(ctx, o, id, k, spot); drawTitle(ctx, o); STATE.spot = spot;
    K.hint(!live ? '' : STATE.over ? '' : K.AI.loading ? '' : !CAM.hands.length && !STATE.demo && STATE.mode === 'free' && !STATE.title ? (K.dark() ? 'It is dark in front of you. Turn on a light, so your hands can be seen' : 'Show an open palm to start a Rasengan') : id && !spell(id).domain && STATE.charge > .97 ? 'Fully charged. Flick your hand or tap to throw' : '');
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
      on('#jutsu-lines', () => { STATE.lines = !STATE.lines; K.update(); }); on('#jutsu-mute', () => { STATE.muted = !STATE.muted; if (STATE.muted) quiet(); else if (STATE.active) wantSound()?.start(STATE.active); K.update(); });
      on('#jutsu-free', () => { STATE.mode = 'free'; STATE.over = false; clearInterval(timer); K.update(); }); on('#jutsu-battle', battle); on('#jutsu-again', battle);
      root.querySelectorAll('[data-spell]').forEach(b => b.addEventListener('click', () => { const id = b.dataset.spell; STATE.demo = STATE.demo === id ? '' : id; K.update(); }));
      const c = root.querySelector('#cam-canvas'); if (bound === c) return; bound = c; const move = e => { const r = c.getBoundingClientRect(); pointer = { x: clamp((e.clientX - r.left) / r.width, .05, .95), y: clamp((e.clientY - r.top) / r.height, .05, .95) }; };
      c.addEventListener('pointermove', move); c.addEventListener('pointerdown', e => { if (CAM.def !== def) return; move(e); if (STATE.active) { const d = c.width / c.clientWidth; release(STATE.active, STATE.spot?.x ?? pointer.x * c.width, STATE.spot?.y ?? pointer.y * c.height, 0, -9, hand.size || Math.min(c.width, c.height) * .16, d); STATE.charge = 0; } });
    },
    frame, stop() { quiet(); clearInterval(timer); Object.assign(STATE, { mode: 'free', demo: '', active: '', charge: 0, over: false, open: 0, dom: '', domainUntil: 0, title: null, flash: 0, shake: 0 }); sparks.length = shots.length = cuts.length = 0; hand.ok = second.ok = false; hand.at = hand.size = 0; votes.length = 0; steady = ''; Object.assign(clasp, { near: 0, on: false, two: 0, met: 0, shut: 0, was: [], close: 0, jump: 0 }); K.hint(''); }
  };
  window.jutsuPage = tab => !tab && K.last() ? K.open(K.last()) : K.render(def);
  addEventListener('lil-sync', e => { if (e.detail.includes(HI_KEY)) STATE.hi = Math.max(STATE.hi, Number(localStorage.getItem(HI_KEY)) || 0); });
})();
