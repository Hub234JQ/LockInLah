/* LockInLah - Sport games inside Board Games: Bowling (2-4 players, take turns), Pool (8-ball),
   Table Tennis and Soccer (2 players: person or computer; two people can share one touch screen or keyboard).
   Drawn on a canvas. Loaded only when one of these games starts. */
(function () {
  const W = 360, H = 640, hyp = Math.hypot, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const COL = ['#ef4444', '#facc15', '#14b8a6', '#a855f7'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let C = null, M = null, raf = 0, last = 0;
  const ptr = new Map(), keys = new Set(), now = () => performance.now();
  const who = i => esc(C.who(i)), cv = () => document.getElementById('sg-cv');
  function collide(a, b, e) {
    const dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy), r = a.r + b.r; if (d >= r || !d) return false;
    const nx = dx / d, ny = dy / d, im = 1 / a.m + 1 / b.m, o = (r - d) / im;
    a.x -= nx * o / a.m; a.y -= ny * o / a.m; b.x += nx * o / b.m; b.y += ny * o / b.m;
    const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (vn < 0) { const j = -(1 + e) * vn / im; a.vx -= j * nx / a.m; a.vy -= j * ny / a.m; b.vx += j * nx / b.m; b.vy += j * ny / b.m; }
    return true;
  }
  const circle = (g, x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); };
  const text = (g, t, x, y, size, col, al = 'center') => { g.font = `700 ${size}px system-ui,sans-serif`; g.fillStyle = col; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  const segDist = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0; return hyp(px - ax - t * dx, py - ay - t * dy); };

  /* ---------- Bowling ---------- */
  function frames(r) {
    const out = []; let s = 0, i = 0;
    for (let f = 0; f < 10 && i < r.length; f++) {
      if (r[i] === 10) { if (r[i + 2] === undefined) break; s += 10 + r[i + 1] + r[i + 2]; i++; }
      else { if (r[i + 1] === undefined) break; if (r[i] + r[i + 1] === 10) { if (r[i + 2] === undefined) break; s += 10 + r[i + 2]; } else s += r[i] + r[i + 1]; i += 2; }
      out.push(s);
    }
    return out;
  }
  const total = r => { const f = frames(r); return f.length ? f[f.length - 1] : 0; };
  const BW = {
    n: () => C.n,
    init() { this.s = { p: C.first % C.n, f: Array(C.n).fill(0), rolls: [...Array(C.n)].map(() => []), cf: [], won: -1, msg: 'Press on the lane and swipe up to bowl.' }; this.rack(); this.ball(); },
    rack() { const P = []; [[180], [167, 193], [154, 180, 206], [141, 167, 193, 219]].forEach((r, i) => r.forEach(x => P.push({ x, y: 150 - i * 22, x0: x, y0: 150 - i * 22, r: 7, m: 1.5, vx: 0, vy: 0, down: false, gone: false }))); this.s.pins = P; },
    ball() { const s = this.s; s.b = { x: 180, y: 585, r: 12, m: 6, vx: 0, vy: 0, gut: false }; s.phase = 'aim'; s.cpuAt = 0; s.drag = null; },
    turn() { return this.s.won >= 0 ? -1 : this.s.p; }, over() { return this.s.won >= 0; },
    info(i) { return `Frame ${Math.min(this.s.f[i] + 1, 10)} · ${total(this.s.rolls[i])}`; },
    throw(vx, vy) { const s = this.s; s.b.vx = vx; s.b.vy = vy; s.phase = 'roll'; s.t0 = now(); },
    step(f) {
      const s = this.s, b = s.b;
      if (s.phase === 'wait' && now() > s.wait) { s.phase = 'aim'; s.msg = `${who(s.p)}${C.cpu[s.p] ? ' is bowling…' : ': press on the lane and swipe up.'}`; }
      if (s.phase === 'aim' && C.cpu[s.p]) {
        if (!s.cpuAt) s.cpuAt = now() + 700;
        else if (now() > s.cpuAt) {
          const st = s.pins.filter(p => !p.gone), tx = st.length === 10 ? 186 : st.reduce((a, p) => a + p.x, 0) / (st.length || 1);
          b.x = 180 + rnd(-22, 22); const vy = -rnd(10, 13), t = 435 / -vy; this.throw((tx - b.x) / t + rnd(-.75, .75), vy);
        }
      }
      if (s.phase !== 'roll') return;
      for (let k = 0; k < 4; k++) {
        const g = f / 4; b.x += b.vx * g; b.y += b.vy * g;
        if (!b.gut && (b.x < 80 || b.x > 280)) { b.gut = true; b.vx = 0; b.x = b.x < 80 ? 70 : 290; }
        for (const p of s.pins) { if (p.gone) continue; p.x += p.vx * g; p.y += p.vy * g; if (!b.gut && collide(b, p, .6)) p.down = true; }
        for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) { const a = s.pins[i], c = s.pins[j]; if (!a.gone && !c.gone && collide(a, c, .7)) a.down = c.down = true; }
      }
      for (const p of s.pins) { p.vx *= .96 ** f; p.vy *= .96 ** f; if (hyp(p.x - p.x0, p.y - p.y0) > 3) p.down = true; if (p.x < 74 || p.x > 286 || p.y < 6) { p.gone = true; p.down = true; } }
      const moving = s.pins.some(p => !p.gone && hyp(p.vx, p.vy) > .05), t = now() - s.t0;
      if ((b.y < -20 || hyp(b.vx, b.vy) < .3) && t > 600 && (!moving || t > 5000)) this.settle();
    },
    settle() {
      const s = this.s, p = s.p, k = s.pins.filter(q => q.down && !q.counted).length;
      s.pins.forEach(q => { if (q.down) { q.counted = true; q.gone = true; } });
      s.rolls[p].push(k); s.cf.push(k);
      const c = s.cf, tenth = s.f[p] === 9; let end = false, reset = false;
      if (!tenth) end = c[0] === 10 || c.length === 2;
      else if (c.length === 1) reset = k === 10;
      else if (c.length === 2) { if (c[0] === 10) reset = k === 10; else if (c[0] + c[1] === 10) reset = true; else end = true; }
      else end = true;
      s.msg = k === 10 && (c.length === 1 || (tenth && c[c.length - 2] === 10)) ? 'Strike!' : c.length >= 2 && c[c.length - 2] !== 10 && c[c.length - 2] + k === 10 ? 'Spare!' : k ? `${k} pin${k > 1 ? 's' : ''}` : 'No pins.';
      if (end) {
        s.f[p]++; s.cf = []; this.rack();
        if (s.f.every(x => x >= 10)) { const t = s.rolls.map(total), w = t.indexOf(Math.max(...t)); s.won = w; s.msg = `<b>${who(w)}</b> wins with ${t[w]}!`; C.win(w); this.ball(); s.phase = 'done'; return C.redraw(); }
        s.p = (p + 1) % C.n;
      } else if (reset) this.rack();
      this.ball(); s.phase = 'wait'; s.wait = now() + 1000; C.redraw();
    },
    down(q) { const s = this.s; if (s.phase !== 'aim' || C.cpu[s.p] || q.y < 300) return; s.b.x = clamp(q.x, 92, 268); s.drag = [{ ...q, t: now() }]; },
    move(q) { const d = this.s.drag; if (d) { d.push({ ...q, t: now() }); if (d.length > 12) d.shift(); } },
    up() {
      const s = this.s, d = s.drag; s.drag = null; if (!d || d.length < 2) return;
      const a = d.find(q => now() - q.t < 140) || d[0], z = d[d.length - 1], dt = Math.max(16, z.t - a.t);
      let vx = (z.x - a.x) / dt * 16, vy = (z.y - a.y) / dt * 16;
      if (vy > -2) { s.msg = 'Swipe up the lane a bit faster.'; return; }
      const sp = clamp(hyp(vx, vy), 7, 15), k = sp / hyp(vx, vy); vx = clamp(vx * k, -2.5, 2.5); vy = -Math.sqrt(sp * sp - vx * vx);
      this.throw(vx, vy);
    },
    paint(g) {
      const s = this.s;
      g.fillStyle = '#1f2937'; g.fillRect(0, 0, W, H); g.fillStyle = '#475569'; g.fillRect(60, 0, 240, H);
      const lg = g.createLinearGradient(80, 0, 280, 0); lg.addColorStop(0, '#d6a46b'); lg.addColorStop(.5, '#e8c08f'); lg.addColorStop(1, '#d6a46b'); g.fillStyle = lg; g.fillRect(80, 0, 200, H);
      g.fillStyle = 'rgba(0,0,0,.08)'; for (let x = 80; x < 280; x += 14) g.fillRect(x, 0, 1, H);
      g.fillStyle = '#7c2d12'; for (let i = 0; i < 7; i++) { const x = 104 + i * 25.3, y = 420; g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x - 5, y + 4); g.lineTo(x + 5, y + 4); g.fill(); }
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(80, 520, 200, 2);
      for (const p of s.pins) if (!p.gone) { circle(g, p.x + 1.5, p.y + 2, p.r, 'rgba(0,0,0,.25)'); circle(g, p.x, p.y, p.r, p.down ? '#d1d5db' : '#fff'); g.strokeStyle = '#dc2626'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, p.r - 2.5, 0, 7); g.stroke(); }
      const b = s.b; if (s.phase !== 'done') { circle(g, b.x + 2, b.y + 3, b.r, 'rgba(0,0,0,.3)'); const rg = g.createRadialGradient(b.x - 4, b.y - 4, 2, b.x, b.y, b.r); rg.addColorStop(0, '#93c5fd'); rg.addColorStop(1, COL[s.p] === '#facc15' ? '#a16207' : COL[s.p]); circle(g, b.x, b.y, b.r, rg); }
      if (s.drag && s.drag.length > 1) { const z = s.drag[s.drag.length - 1]; g.strokeStyle = 'rgba(255,255,255,.7)'; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x + (z.x - s.drag[0].x), b.y + (z.y - s.drag[0].y)); g.stroke(); g.setLineDash([]); }
    },
    extra() {
      const s = this.s, mk = r => { const out = []; let i = 0; for (let f = 0; f < 10 && i < r.length; f++) { if (f < 9) { if (r[i] === 10) { out.push('X'); i++; } else { out.push((r[i] || '-') + (r[i + 1] === undefined ? '' : r[i] + r[i + 1] === 10 ? '/' : (r[i + 1] || '-'))); i += 2; } } else out.push(r.slice(i).map((v, j, a) => v === 10 ? 'X' : j && a[j - 1] !== 10 && a[j - 1] + v === 10 ? '/' : v || '-').join('')); } return out; };
      return `<div class="sg-score"><table><tr><th></th>${[...Array(10)].map((_, i) => `<th>${i + 1}</th>`).join('')}<th>Total</th></tr>${[...Array(C.n).keys()].map(i => `<tr${i === s.p && s.won < 0 ? ' class="on"' : ''}><th style="color:${COL[i]}">${who(i)}</th>${[...Array(10)].map((_, f) => `<td>${mk(s.rolls[i])[f] || ''}</td>`).join('')}<td><b>${total(s.rolls[i])}</b></td></tr>`).join('')}</table></div>`;
    }
  };

  /* ---------- Pool (8-ball) ---------- */
  const PC = ['#fff', '#facc15', '#2563eb', '#dc2626', '#7c3aed', '#f97316', '#16a34a', '#7f1d1d', '#111'];
  const POCK = [[30, 40], [330, 40], [26, 320], [334, 320], [30, 600], [330, 600]];
  const PL = {
    n: () => 2,
    init() {
      const B = [{ x: 180, y: 470, n: 0 }], order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15]; let k = 0;
      for (let row = 0; row < 5; row++) for (let i = 0; i <= row; i++) B.push({ x: 180 + (i - row / 2) * 19 + rnd(-.2, .2), y: 170 - row * 16.6, n: order[k++] });
      B.forEach(b => Object.assign(b, { r: 9, m: 1, vx: 0, vy: 0, in: false }));
      this.s = { b: B, p: C.first % 2, grp: [0, 0], phase: 'aim', won: -1, pot: [], first: null, aim: null, msg: 'Pull back from the white ball and let go to shoot.' };
    },
    cue() { return this.s.b[0]; },
    turn() { return this.s.won >= 0 ? -1 : this.s.p; }, over() { return this.s.won >= 0; },
    mine(n, q) { const g = this.s.grp[q]; return g === 1 ? n > 0 && n < 8 : g === 2 ? n > 8 : n > 0 && n !== 8; },
    left(q) { return this.s.grp[q] ? this.s.b.filter(b => !b.in && this.mine(b.n, q)).length : 7; },
    info(i) { const g = this.s.grp[i]; return (g ? (g === 1 ? 'Solids' : 'Stripes') + ' · ' + this.left(i) + ' left' : 'Open table'); },
    free(x, y) { return this.s.b.every(b => b.in || b.n === 0 || hyp(b.x - x, b.y - y) > 19); },
    shoot(dx, dy, sp) { const s = this.s, c = this.cue(), d = hyp(dx, dy) || 1; c.vx = dx / d * sp; c.vy = dy / d * sp; s.phase = 'roll'; s.pot = []; s.first = null; s.aim = null; },
    step(f) {
      const s = this.s;
      if (C.cpu[s.p] && s.won < 0 && (s.phase === 'aim' || s.phase === 'place')) { if (!s.cpuAt) s.cpuAt = now() + 900; else if (now() > s.cpuAt) { s.cpuAt = 0; this.cpu(); } }
      if (s.phase !== 'roll') return;
      const B = s.b.filter(b => !b.in);
      for (let k = 0; k < 5; k++) {
        const g = f / 5;
        for (const b of B) {
          if (b.in) continue; b.x += b.vx * g; b.y += b.vy * g;
          if (POCK.some(([px, py]) => hyp(b.x - px, b.y - py) < 15)) { b.in = true; b.vx = b.vy = 0; s.pot.push(b.n); continue; }
          if (b.x < 30 + b.r) { b.x = 30 + b.r; b.vx = Math.abs(b.vx) * .8; } if (b.x > 330 - b.r) { b.x = 330 - b.r; b.vx = -Math.abs(b.vx) * .8; }
          if (b.y < 40 + b.r) { b.y = 40 + b.r; b.vy = Math.abs(b.vy) * .8; } if (b.y > 600 - b.r) { b.y = 600 - b.r; b.vy = -Math.abs(b.vy) * .8; }
        }
        for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], c = B[j]; if (!a.in && !c.in && collide(a, c, .95) && s.first === null && (a.n === 0 || c.n === 0)) s.first = a.n || c.n; }
      }
      let moving = false;
      for (const b of B) { b.vx *= .986 ** f; b.vy *= .986 ** f; if (hyp(b.vx, b.vy) < .05) b.vx = b.vy = 0; else moving = true; }
      if (!moving) this.resolve();
    },
    resolve() {
      const s = this.s, p = s.p, o = 1 - p, pot = s.pot, c = this.cue(), first = s.first;
      let foul = pot.includes(0) || first === null || (s.grp[p] && !this.mine(first, p) && !(first === 8 && this.left(p) === 0));
      if (!s.grp[p] && first === 8) foul = true;
      if (pot.includes(8)) {
        const ok = !foul && s.grp[p] && this.left(p) === 0, w = ok ? p : o;
        s.won = w; s.phase = 'done'; s.msg = ok ? `<b>${who(p)}</b> pots the 8 ball and wins!` : `${who(p)} potted the 8 ball too early. <b>${who(o)}</b> wins!`; C.win(w); return C.redraw();
      }
      const own = pot.filter(n => n && n !== 8);
      if (!s.grp[p] && !foul && own.length) { s.grp[p] = own[0] < 8 ? 1 : 2; s.grp[o] = 3 - s.grp[p]; }
      const keep = !foul && own.some(n => this.mine(n, p));
      if (pot.includes(0)) { c.in = false; c.x = 180; c.y = 470; while (!this.free(c.x, c.y)) c.y -= 20; }
      if (foul) { s.p = o; s.phase = 'place'; s.msg = `${pot.includes(0) ? 'The white ball went in' : first === null ? 'No ball was hit' : 'Wrong ball hit first'}. ${who(o)} can place the white ball.`; }
      else { s.phase = 'aim'; if (!keep) s.p = o; s.msg = keep ? `${who(p)} potted a ball and goes again.` : `${who(s.p)}'s turn.`; }
      s.cpuAt = 0; C.redraw();
    },
    cpu() {
      const s = this.s, p = s.p, c = this.cue(), B = s.b.filter(b => !b.in && b.n);
      if (s.phase === 'place') { c.x = 180; c.y = 470; let t = 0; while (!this.free(c.x, c.y) && t++ < 50) { c.x = rnd(60, 300); c.y = rnd(380, 560); } s.phase = 'aim'; }
      const tg = B.filter(b => this.left(p) === 0 && s.grp[p] ? b.n === 8 : this.mine(b.n, p));
      const clear = (ax, ay, bx, by, skip) => s.b.every(q => q.in || skip.includes(q) || segDist(q.x, q.y, ax, ay, bx, by) > 17);
      let best = null;
      for (const t of tg) for (const [px, py] of POCK) {
        const dx = px - t.x, dy = py - t.y, dl = hyp(dx, dy), ux = dx / dl, uy = dy / dl, gx = t.x - ux * 18, gy = t.y - uy * 18;
        const vx = gx - c.x, vy = gy - c.y, vl = hyp(vx, vy), cos = (vx * ux + vy * uy) / vl;
        if (cos < .25 || !clear(c.x, c.y, gx, gy, [c, t]) || !clear(t.x, t.y, px, py, [t])) continue;
        const sc = cos * 1.5 - (vl + dl) / 900; if (!best || sc > best.sc) best = { sc, vx, vy, d: vl + dl };
      }
      if (best) { const a = Math.atan2(best.vy, best.vx) + rnd(-.02, .02); return this.shoot(Math.cos(a), Math.sin(a), clamp(5 + best.d / 55, 6, 17)); }
      const t = tg.sort((a, b) => hyp(a.x - c.x, a.y - c.y) - hyp(b.x - c.x, b.y - c.y))[0] || B[0];
      this.shoot(t.x - c.x + rnd(-3, 3), t.y - c.y + rnd(-3, 3), 12);
    },
    down(q) {
      const s = this.s; if (C.cpu[s.p] || s.won >= 0) return;
      if (s.phase === 'place') { const x = clamp(q.x, 40, 320), y = clamp(q.y, 50, 590); if (this.free(x, y)) { Object.assign(this.cue(), { x, y }); s.phase = 'aim'; s.msg = 'Now pull back from the white ball to shoot.'; } return; }
      if (s.phase === 'aim') s.aim = q;
    },
    move(q) { if (this.s.aim) this.s.aim = q; },
    up() {
      const s = this.s, a = s.aim, c = this.cue(); if (!a) return; s.aim = null;
      const dx = c.x - a.x, dy = c.y - a.y, pw = clamp((hyp(dx, dy) - 14) / 150, 0, 1); if (pw < .04) return;
      this.shoot(dx, dy, 2 + pw * 16);
    },
    paint(g) {
      const s = this.s;
      g.fillStyle = '#5b3416'; g.fillRect(0, 0, W, H); g.fillStyle = '#7a4a22'; g.fillRect(10, 20, 340, 600);
      g.fillStyle = '#15803d'; g.fillRect(30, 40, 300, 560); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(30, 470, 300, 1);
      for (const [x, y] of POCK) circle(g, x, y, 15, '#0b0b0b');
      for (const b of s.b) if (!b.in) {
        circle(g, b.x + 1.5, b.y + 2, b.r, 'rgba(0,0,0,.35)');
        const col = PC[b.n > 8 ? b.n - 8 : b.n];
        if (b.n > 8) { circle(g, b.x, b.y, b.r, '#fff'); g.save(); g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.clip(); g.fillStyle = col; g.fillRect(b.x - b.r, b.y - 4.5, b.r * 2, 9); g.restore(); }
        else circle(g, b.x, b.y, b.r, col);
        if (b.n) { circle(g, b.x, b.y, 4.2, '#fff'); text(g, b.n, b.x, b.y + .5, 6, '#111'); }
        circle(g, b.x - 3, b.y - 3, 2, 'rgba(255,255,255,.55)');
      }
      const c = this.cue();
      if (s.aim && !c.in) {
        const dx = c.x - s.aim.x, dy = c.y - s.aim.y, d = hyp(dx, dy) || 1, ux = dx / d, uy = dy / d, pw = clamp((d - 14) / 150, 0, 1);
        g.strokeStyle = 'rgba(255,255,255,.75)'; g.setLineDash([5, 6]); g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(c.x + ux * 420, c.y + uy * 420); g.stroke(); g.setLineDash([]);
        g.strokeStyle = '#d4a373'; g.lineWidth = 5; g.beginPath(); g.moveTo(c.x - ux * (14 + pw * 40), c.y - uy * (14 + pw * 40)); g.lineTo(c.x - ux * (170 + pw * 40), c.y - uy * (170 + pw * 40)); g.stroke(); g.lineWidth = 1;
        g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(40, 610, 280, 8); g.fillStyle = pw > .75 ? '#ef4444' : '#facc15'; g.fillRect(40, 610, 280 * pw, 8);
      }
      if (s.phase === 'place' && !C.cpu[s.p]) text(g, 'Tap to place the white ball', 180, 520, 13, '#fff');
    }
  };

  /* ---------- Table Tennis ---------- */
  const PY = [590, 50], PW = 64;
  const TT = {
    n: () => 2,
    init() { this.s = { sc: [0, 0], srv: C.first % 2, won: -1, pad: [{ x: 180, tx: 180 }, { x: 180, tx: 180 }], b: null, wait: now() + 900, msg: 'First to 11 wins. Move your bat left and right.', err: 0 }; },
    turn() { return -1; }, over() { return this.s.won >= 0; },
    info(i) { return this.s.sc[i] + ' points' + (this.s.won < 0 && this.s.srv === i ? ' · serving' : ''); },
    point(w) {
      const s = this.s; s.sc[w]++; s.b = null; s.wait = now() + 900;
      if ((s.sc[0] + s.sc[1]) % 2 === 0) s.srv = 1 - s.srv;
      if (s.sc[w] >= 11 && s.sc[w] - s.sc[1 - w] >= 2) { s.won = w; s.msg = `<b>${who(w)}</b> wins ${s.sc[w]}–${s.sc[1 - w]}!`; C.win(w); }
      else s.msg = `Point to ${who(w)}. ${s.sc[0]}–${s.sc[1]}`;
      C.redraw();
    },
    step(f) {
      const s = this.s; if (s.won >= 0) return;
      for (const i of [0, 1]) {
        const pd = s.pad[i]; let sp = 24;
        if (C.cpu[i]) {
          sp = 5.2 + Math.min(s.sc[1 - i], 6) * .2; let tx = 180;
          if (s.b && (i === 0 ? s.b.vy > 0 : s.b.vy < 0)) { let x = s.b.x + s.b.vx * (PY[i] - s.b.y) / s.b.vy; for (let k = 0; k < 4; k++) { if (x < 37) x = 74 - x; if (x > 323) x = 646 - x; } tx = x + s.err; }
          pd.tx = tx;
        } else {
          const half = [...ptr.values()].find(q => i === 0 ? q.y > 320 : q.y < 320 || humansN() === 1);
          if (half) pd.tx = half.x;
          const L = i === 0 ? ['ArrowLeft'] : ['a', 'A'], R = i === 0 ? ['ArrowRight'] : ['d', 'D'];
          if (L.some(k => keys.has(k)) || (humansN() === 1 && i === 1 && keys.has('ArrowLeft'))) pd.tx = pd.x - 30; if (R.some(k => keys.has(k)) || (humansN() === 1 && i === 1 && keys.has('ArrowRight'))) pd.tx = pd.x + 30;
        }
        pd.x += clamp(pd.tx - pd.x, -sp * f, sp * f); pd.x = clamp(pd.x, 30 + PW / 2 - 10, 330 - PW / 2 + 10);
      }
      if (!s.b) { if (now() > s.wait) { const p = s.pad[s.srv]; s.b = { x: p.x, y: s.srv ? 70 : 570, vx: rnd(-2, 2), vy: s.srv ? 6 : -6, r: 7 }; s.err = rnd(-30, 30); } return; }
      const b = s.b;
      for (let k = 0; k < 4; k++) {
        const g = f / 4; b.x += b.vx * g; b.y += b.vy * g;
        if (b.x < 30 + b.r) { b.x = 30 + b.r; b.vx = Math.abs(b.vx); } if (b.x > 330 - b.r) { b.x = 330 - b.r; b.vx = -Math.abs(b.vx); }
        for (const i of [0, 1]) {
          const pd = s.pad[i], y = PY[i], toward = i === 0 ? b.vy > 0 : b.vy < 0, hit = i === 0 ? b.y + b.r >= y - 6 && b.y < y + 8 : b.y - b.r <= y + 6 && b.y > y - 8;
          if (toward && hit && Math.abs(b.x - pd.x) < PW / 2 + b.r) { const sp = Math.min(13, Math.abs(b.vy) * 1.05); b.vy = i === 0 ? -sp : sp; b.vx = clamp(b.vx + (b.x - pd.x) * .12, -7, 7); s.err = rnd(-44, 44); }
        }
      }
      if (b.y > H + 10) this.point(1); else if (b.y < -10) this.point(0);
    },
    paint(g) {
      const s = this.s;
      g.fillStyle = '#0f172a'; g.fillRect(0, 0, W, H); g.fillStyle = '#1d4ed8'; g.fillRect(30, 70, 300, 500);
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(30, 70, 300, 500); g.lineWidth = 1; g.beginPath(); g.moveTo(180, 70); g.lineTo(180, 570); g.stroke();
      g.fillStyle = '#e5e7eb'; g.fillRect(22, 317, 316, 6);
      text(g, s.sc[1], 180, 200, 72, 'rgba(255,255,255,.18)'); text(g, s.sc[0], 180, 440, 72, 'rgba(255,255,255,.18)');
      for (const i of [0, 1]) { const pd = s.pad[i]; g.fillStyle = COL[i]; g.beginPath(); g.roundRect(pd.x - PW / 2, PY[i] - 6, PW, 12, 6); g.fill(); }
      if (s.b) { circle(g, s.b.x + 2, s.b.y + 3, s.b.r, 'rgba(0,0,0,.35)'); circle(g, s.b.x, s.b.y, s.b.r, '#fb923c'); }
    }
  };

  /* ---------- Soccer ---------- */
  const GX = [125, 235];
  const SC = {
    n: () => 2,
    init() { this.s = { sc: [0, 0], won: -1, msg: 'First to 5 goals wins. Move your player to push the ball.' }; this.kick(); },
    kick() { const s = this.s; s.d = [{ x: 180, y: 540, r: 22, m: 1e6, vx: 0, vy: 0, tx: 180, ty: 540 }, { x: 180, y: 100, r: 22, m: 1e6, vx: 0, vy: 0, tx: 180, ty: 100 }]; s.ball = { x: 180, y: 320, r: 11, m: 1, vx: rnd(-1, 1), vy: Math.random() < .5 ? 2.5 : -2.5 }; s.wait = now() + 900; s.still = now(); },
    turn() { return -1; }, over() { return this.s.won >= 0; },
    info(i) { return this.s.sc[i] + (this.s.sc[i] === 1 ? ' goal' : ' goals'); },
    goal(w) {
      const s = this.s; s.sc[w]++;
      if (s.sc[w] >= 5) { s.won = w; s.msg = `<b>${who(w)}</b> wins ${s.sc[w]}–${s.sc[1 - w]}!`; C.win(w); }
      else { s.msg = `Goal for ${who(w)}! ${s.sc[0]}–${s.sc[1]}`; this.kick(); }
      C.redraw();
    },
    step(f) {
      const s = this.s, b = s.ball; if (s.won >= 0) return;
      for (const i of [0, 1]) {
        const d = s.d[i], lo = i === 0 ? 320 + d.r : 20 + d.r, hi = i === 0 ? 620 - d.r : 320 - d.r; let sp = 10;
        if (C.cpu[i]) {
          sp = 5.6; const gy = i === 0 ? 20 : 620, mine = (i === 0 ? b.y > 320 : b.y < 320) && !(s.calm > now());
          if (mine) { const dx = 180 - b.x, dy = gy - b.y, l = hyp(dx, dy), ux = dx / l, uy = dy / l, bx = b.x - ux * (d.r + b.r + 4), by = b.y - uy * (d.r + b.r + 4);
            if (hyp(d.x - bx, d.y - by) < 10) { d.tx = b.x + ux * 30; d.ty = b.y + uy * 30; } else { d.tx = bx; d.ty = by; } }
          else { d.tx = clamp(b.x + (s.kerr || 0), 100, 260); d.ty = i === 0 ? 545 : 95; }
        } else {
          const q = [...ptr.values()].find(q => i === 0 ? q.y > 320 : q.y < 320 || humansN() === 1); if (q) { d.tx = q.x; d.ty = q.y; }
          const K = i === 0 || humansN() === 1 ? ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'] : ['a', 'd', 'w', 's'];
          const kx = (keys.has(K[1]) || keys.has(K[1].toUpperCase()) ? 1 : 0) - (keys.has(K[0]) || keys.has(K[0].toUpperCase()) ? 1 : 0), ky = (keys.has(K[3]) || keys.has(K[3].toUpperCase()) ? 1 : 0) - (keys.has(K[2]) || keys.has(K[2].toUpperCase()) ? 1 : 0);
          if (kx || ky) { d.tx = d.x + kx * 40; d.ty = d.y + ky * 40; }
        }
        const dx = d.tx - d.x, dy = d.ty - d.y, l = hyp(dx, dy), m = Math.min(l, sp * f), ox = d.x, oy = d.y;
        if (l > .5) { d.x += dx / l * m; d.y += dy / l * m; }
        d.x = clamp(d.x, 20 + d.r, 340 - d.r); d.y = clamp(d.y, lo, hi); d.vx = (d.x - ox) / f; d.vy = (d.y - oy) / f;
      }
      if (now() < s.wait) return;
      for (let k = 0; k < 4; k++) {
        const g = f / 4; b.x += b.vx * g; b.y += b.vy * g;
        for (const d of s.d) if (collide(d, b, .9)) s.kerr = rnd(-55, 55);
        const sp = hyp(b.vx, b.vy); if (sp > 16) { b.vx *= 16 / sp; b.vy *= 16 / sp; }
        if (b.x < 20 + b.r) { b.x = 20 + b.r; b.vx = Math.abs(b.vx) * .9; } if (b.x > 340 - b.r) { b.x = 340 - b.r; b.vx = -Math.abs(b.vx) * .9; }
        const inGoal = b.x > GX[0] + b.r && b.x < GX[1] - b.r;
        if (b.y < 20 + b.r) { if (inGoal) return this.goal(0); b.y = 20 + b.r; b.vy = Math.abs(b.vy) * .9; }
        if (b.y > 620 - b.r) { if (inGoal) return this.goal(1); b.y = 620 - b.r; b.vy = -Math.abs(b.vy) * .9; }
      }
      b.vx *= .991 ** f; b.vy *= .991 ** f;
      if (hyp(b.vx, b.vy) > .4) s.still = now(); else if (now() - s.still > 1200) { const dx = 180 - b.x, dy = 320 - b.y, l = hyp(dx, dy) || 1; b.vx = dx / l * 5 + rnd(-1, 1); b.vy = dy / l * 5; s.still = now(); s.calm = now() + 700; }
    },
    paint(g) {
      const s = this.s;
      for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#15803d' : '#16a34a'; g.fillRect(0, i * 80, W, 80); }
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.strokeRect(20, 20, 320, 600); g.beginPath(); g.moveTo(20, 320); g.lineTo(340, 320); g.stroke();
      g.beginPath(); g.arc(180, 320, 50, 0, 7); g.stroke(); g.strokeRect(95, 20, 170, 70); g.strokeRect(95, 550, 170, 70); g.lineWidth = 1;
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(GX[0], 4, GX[1] - GX[0], 16); g.fillRect(GX[0], 620, GX[1] - GX[0], 16);
      text(g, s.sc[1], 300, 290, 34, 'rgba(255,255,255,.35)'); text(g, s.sc[0], 300, 352, 34, 'rgba(255,255,255,.35)');
      for (const i of [0, 1]) { const d = s.d[i]; circle(g, d.x + 2, d.y + 3, d.r, 'rgba(0,0,0,.3)'); circle(g, d.x, d.y, d.r, COL[i]); circle(g, d.x, d.y, d.r - 7, 'rgba(255,255,255,.35)'); }
      const b = s.ball; circle(g, b.x + 2, b.y + 3, b.r, 'rgba(0,0,0,.3)'); circle(g, b.x, b.y, b.r, '#fff'); circle(g, b.x, b.y, 4, '#111');
    }
  };

  const MODS = { bowling: BW, pool: PL, tt: TT, soccer: SC };
  const humansN = () => [...Array(M.n()).keys()].filter(i => !C.cpu[i]).length;
  function loop(t) {
    raf = 0; if (!M || !C.visible()) return;
    const f = clamp((t - (last || t)) / 16.67, .2, 2.5) || 1; last = t;
    M.step(f); const c = cv(); if (c) M.paint(c.getContext('2d'));
    const m = document.getElementById('sg-msg'); if (m && m.dataset.t !== M.s.msg) { m.dataset.t = M.s.msg; m.innerHTML = M.s.msg; }
    if (!M.over()) raf = requestAnimationFrame(loop);
  }
  const run = () => { if (!raf && M && !M.over()) { last = 0; raf = requestAnimationFrame(loop); } };
  window.sportGames = {
    start(game, ctx) { cancelAnimationFrame(raf); raf = 0; C = ctx; M = MODS[game]; ptr.clear(); M.init(); C.redraw(); run(); },
    stop() { cancelAnimationFrame(raf); raf = 0; ptr.clear(); keys.clear(); },
    resume() { run(); },
    count() { return M ? M.n() : 2; },
    over() { return !M || M.over(); }, turn() { return M ? M.turn() : -1; }, info(i) { return M ? M.info(i) : ''; }, viewer() { return 0; },
    html() {
      requestAnimationFrame(() => { const c = cv(); if (c && M) M.paint(c.getContext('2d')); });
      return `<p class="tg-msg" id="sg-msg" data-t="${esc(M.s.msg)}">${M.s.msg}</p><canvas id="sg-cv" class="sg-cv" width="${W}" height="${H}"></canvas>${M.extra ? M.extra() : ''}`
        + (M.over() ? '<div class="bg-row bg-end"><button type="button" class="btn" data-bg="new">Play again</button><button type="button" class="btn alt" data-bg="setup">Change players</button></div>' : '');
    },
    CSS: `.sg-cv{display:block;width:min(94vw,calc((100dvh - 250px) * 9 / 16),420px);min-width:220px;height:auto;aspect-ratio:9/16;border-radius:14px;touch-action:none;user-select:none;-webkit-user-select:none;margin:4px auto}
  .sg-score{overflow-x:auto;max-width:100%;margin-top:8px}.sg-score table{border-collapse:collapse;font-size:12px}.sg-score th,.sg-score td{border:1px solid var(--line);padding:3px 5px;text-align:center;min-width:22px}
  @media(max-width:600px){.sg-cv{width:min(94vw,calc((100dvh - 330px) * 9 / 16))}}.sg-score th:first-child{text-align:left;max-width:80px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sg-score tr.on{background:color-mix(in srgb,var(--card) 70%,#facc15)}`
  };
  const pos = e => { const c = cv(), r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
  document.addEventListener('pointerdown', e => { if (!M || e.target.id !== 'sg-cv') return; e.preventDefault(); try { e.target.setPointerCapture(e.pointerId); } catch {} const q = pos(e); ptr.set(e.pointerId, q); M.down?.(q); });
  document.addEventListener('pointermove', e => { if (!M || !ptr.has(e.pointerId) || !cv()) return; const q = pos(e); ptr.set(e.pointerId, q); M.move?.(q); });
  const lift = e => { if (!M || !ptr.has(e.pointerId)) return; ptr.delete(e.pointerId); M.up?.(); };
  document.addEventListener('pointerup', lift); document.addEventListener('pointercancel', lift);
  const GAME_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a', 'd', 'w', 's', 'A', 'D', 'W', 'S'];
  document.addEventListener('keydown', e => { if (!M || !cv() || !GAME_KEYS.includes(e.key) || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; keys.add(e.key); e.preventDefault(); });
  document.addEventListener('keyup', e => keys.delete(e.key));
  window.addEventListener('blur', () => keys.clear());
})();
