/* Revi's live flowchart: Mic → Heard → Understood → (On device | Web | AI | Picture | Research) → Reply → Voice.
   Each box lights up when Revi reaches it and shows how long that step took; the big timer is the whole turn.
   Also the Ring orb (a glowing ring look for the voice page). Own code. */
(() => {
  'use strict';
  const KEY = 'rq-revi-flow';
  const NODES = [
    ['mic', 'MIC', 20, 99, 74], ['heard', 'HEARD', 112, 99, 80], ['understood', 'UNDERSTOOD', 210, 99, 110],
    ['device', 'ON DEVICE', 372, 12, 100], ['web', 'WEB LOOKUP', 372, 55, 100], ['ai', 'AI', 372, 98, 100], ['picture', 'PICTURE', 372, 141, 100], ['research', 'RESEARCH', 372, 184, 100],
    ['reply', 'REPLY', 526, 99, 80], ['voice', 'VOICE', 626, 99, 80]
  ];
  const BRANCH = ['device', 'web', 'ai', 'picture', 'research'], H = 28;
  const node = id => NODES.find(n => n[0] === id);
  const F = { on: (() => { try { if (!localStorage.getItem(KEY + '-ring')) { localStorage.setItem(KEY + '-ring', '1'); localStorage.setItem(KEY, '1'); } return localStorage.getItem(KEY) === '1'; } catch { return false; } })(), /* owner: Flow only as the ring around the core (v709), never the card */ t0: 0, last: 0, run: false, at: {}, route: '', how: '', raf: 0, state: '' };
  const $ = s => document.querySelector(s);
  const now = () => performance.now();
  const ms = v => v < 1000 ? Math.round(v) + 'ms' : (v / 1000).toFixed(v < 10000 ? 2 : 1) + 's';

  function svg() {
    const box = ([id, label, x, y, w]) => `<g class="rfl-n" data-n="${id}"><rect x="${x}" y="${y}" width="${w}" height="${H}" rx="4"/><text x="${x + w / 2}" y="${y + 18}" text-anchor="middle">${label}</text><text class="rfl-ms" x="${x + w / 2}" y="${y + H + 12}" text-anchor="middle"></text></g>`;
    const mid = y => y + H / 2, link = (a, b, d = '') => `<path class="rfl-b" d="${d}"/><path class="rfl-l" data-l="${a}-${b}" pathLength="1" d="${d}"/><path class="rfl-f" data-f="${a}-${b}" pathLength="1" d="${d}"/>`; // dim track, a glow that draws itself along, and dots that keep flowing
    const u = node('understood'), r = node('reply'), m = node('mic'), h = node('heard'), v = node('voice');
    let lines = link('mic', 'heard', `M${m[2] + m[4]} ${mid(m[3])}H${h[2]}`) + link('heard', 'understood', `M${h[2] + h[4]} ${mid(h[3])}H${u[2]}`) + link('reply', 'voice', `M${r[2] + r[4]} ${mid(r[3])}H${v[2]}`);
    for (const b of BRANCH) { const n = node(b); lines += link('understood', b, `M${u[2] + u[4]} ${mid(u[3])}H${u[2] + u[4] + 21}V${mid(n[3])}H${n[2]}`) + link(b, 'reply', `M${n[2] + n[4]} ${mid(n[3])}H${n[2] + n[4] + 27}V${mid(r[3])}H${r[2]}`); }
    return `<svg viewBox="0 0 720 230" role="img" aria-label="How Revi handled your last message">${lines}${NODES.map(box).join('')}</svg>`;
  }
  const SAY = { mic: 'Mic on', heard: 'Heard you', understood: 'Understood', device: 'On this device', web: 'Web lookup', ai: 'AI thinking', picture: 'Picture', research: 'Research', reply: 'Reply', voice: 'Voice' };
  /* the same steps as a clear list, for the corner: one row each, a line joining them, the time on the right */
  function list() { return `<ol class="rfl-list">${NODES.map(([id]) => `<li data-n="${id}"${BRANCH.includes(id) ? ' class="br"' : ''}><i></i><span>${SAY[id]}</span><em class="rfl-ms"></em></li>`).join('')}</ol>`; }
  function el() { return $('#noe .rfl'); }
  function mount(root) {
    root = root || $('#noe'); if (!root) return;
    css(); let p = root.querySelector('.rfl');
    if (!p) { p = document.createElement('section'); p.className = 'rfl'; p.setAttribute('aria-label', 'How Revi thinks'); p.innerHTML = `<header><b class="rfl-st">Ready</b><span class="rfl-route"></span><b class="rfl-t">0ms</b><i class="rfl-bar"></i><svg class="rfl-more" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg></header>${svg()}${list()}<svg class="rfl-arc" aria-hidden="true"><circle class="t"/><circle class="v"/></svg>`; root.append(p);
      /* a small bar so the core stays the centrepiece; tap it to see every step */
      p.querySelector('header').addEventListener('click', () => { delete p.dataset.auto; const big = p.classList.toggle('min') ? '0' : '1'; try { localStorage.setItem(KEY + '-big2', big); } catch {} place(); });
      if (window.ResizeObserver) { const ro = new ResizeObserver(() => place()); ro.observe(root); const sp = root.querySelector('.noe-spot'); if (sp) ro.observe(sp); }
      p.querySelector('header').setAttribute('title', 'Show or hide every step'); }
    let big = '1'; try { big = localStorage.getItem(KEY + '-big2') || '1'; } catch {} // the whole chart by default, under the core (owner picked option 5) p.classList.toggle('min', big !== '1');
    p.hidden = !F.on; root.classList.toggle('rfl-on', F.on); place(); paint();
  }
  /* just under the top bar, which is taller on a phone */
  function place() {
    const p = el(), root = document.getElementById('noe'), top = root?.querySelector('.noe-top'); if (!p || !top) return;
    const vrm = root.classList.contains('vrm'), spot = root.querySelector('.noe-spot'), rr = root.getBoundingClientRect(), words = root.querySelector('.noe-words')?.getBoundingClientRect(), hud = root.querySelector('.noe-hud.r'), hr = hud?.getBoundingClientRect();
    /* a wide screen: the chart lives in the right-hand corner, under Coming up, so the core and the reply keep the middle */
    const corner = false; // owner: one slim horizontal row everywhere, so it never sits beside or over the chat
    p.classList.toggle('corner', corner);
    const under = !p.hidden && !p.classList.contains('min') && !vrm && !corner;
    root.classList.toggle('rfl-big', under);
    /* everywhere but the corner it is one slim horizontal row of steps. With the character beside the chat it sits at her feet, off the chat */
    /* Orbit (owner picked): with room around the core, the steps sit on a ring around it and light up in turn */
    const cr = parseFloat(getComputedStyle(root).getPropertyValue('--core-r')) || 0, sp = spot?.getBoundingClientRect();
    /* the ring of steps sits just outside the HUD rings, pulled in when the reply is beside the core, so the labels still fit */
    const cs = getComputedStyle(root), cxv = parseFloat(cs.getPropertyValue('--core-x')) || rr.width / 2, ringv = parseFloat(cs.getPropertyValue('--ring-r')) || 0;
    const want = ringv ? ringv * 1.3 + 40 : cr * 1.95, fit = Math.min(want, cxv - 105, sp ? sp.height / 2 + 10 : want);
    F.R = fit;
    const orbit = !vrm && !p.hidden && !p.classList.contains('min') && cr > 0 && sp && fit >= (ringv ? ringv * .95 : cr * 1.4);
    p.classList.toggle('orbit', orbit);
    /* owner: never the card. When the ring cannot fit (a phone), the steps are one slim boxless row under the top bar */
    const line = !orbit && !vrm && !p.hidden && !p.classList.contains('min'); p.classList.toggle('rfl-line', line); p.classList.remove('rfl-off');
    if (line) { root.classList.remove('rfl-big'); p.classList.remove('side', 'in-foot', 'corner'); p.classList.add('flat'); if (p.parentElement !== root) root.append(p); p.querySelectorAll('.rfl-list li').forEach(li => { li.style.left = li.style.top = ''; delete li.dataset.side; }); Object.assign(p.style, { height: '', width: '', left: '', right: '', top: Math.round(top.getBoundingClientRect().bottom - rr.top + 6) + 'px' }); return; }
    if (orbit) {
      root.classList.remove('rfl-big'); p.classList.remove('flat', 'side', 'in-foot'); if (p.parentElement !== root) root.append(p);
      Object.assign(p.style, { left: '0px', right: 'auto', width: rr.width + 'px', top: '0px', height: rr.height + 'px' });
      orbitLay(); return;
    }
    p.style.height = ''; p.querySelectorAll('.rfl-list li').forEach(li => { li.style.left = li.style.top = ''; delete li.dataset.side; }); // back from the orbit: rows again
    p.classList.toggle('flat', !corner);
    const stage = vrm ? root.querySelector('.noe-vrm-stage')?.getBoundingClientRect() : null, side = !!(stage && stage.width && words && words.width && stage.left < words.left - 40 && stage.width < rr.width * .75);
    p.classList.toggle('side', side);
    const foot = root.querySelector('.noe-foot'), host = vrm && !side && foot ? foot : root;
    if (p.parentElement !== host) { if (host === foot) foot.prepend(p); else root.append(p); }
    p.classList.toggle('in-foot', host === foot);
    if (p.hidden || host === foot) { if (host === foot) { p.style.top = ''; p.style.left = ''; p.style.width = ''; } return; }
    const r0 = rr.top;
    if (side) {
      const w = Math.round(Math.min(480, stage.width - 32));
      p.style.width = w + 'px'; p.style.left = Math.round(stage.left - rr.left + (stage.width - w) / 2) + 'px'; p.style.right = 'auto';
      p.style.top = Math.round(Math.min(stage.bottom, rr.bottom) - r0 - p.offsetHeight - 16) + 'px';
      return;
    }
    p.style.left = ''; p.style.right = '';
    if (corner) {
      const w = Math.round(Math.max(230, Math.min(300, pans0(hud) || 280)));
      p.style.width = w + 'px';
      const pans = hud ? [...hud.querySelectorAll('.noe-pan')].map(x => x.getBoundingClientRect()).filter(x => x.height) : [], below = pans.length ? Math.max(...pans.map(x => x.bottom)) : top.getBoundingClientRect().bottom;
      p.style.top = Math.round(below - r0 + 10) + 'px';
      return;
    }
    p.style.width = '';
    if (under && spot) { /* the whole chart sits under the core, which keeps the space above it */
      const h = Math.round(p.offsetHeight + 14); if (root.style.getPropertyValue('--rfl-h') !== h + 'px') root.style.setProperty('--rfl-h', h + 'px');
      p.style.top = Math.round(spot.getBoundingClientRect().bottom - r0 + 6) + 'px';
    } else p.style.top = Math.round(top.getBoundingClientRect().bottom - r0 + 8) + 'px';
  }
  addEventListener('resize', () => place());
  function show(on) { F.on = on ?? !F.on; try { localStorage.setItem(KEY, F.on ? '1' : '0'); } catch {} mount(); return F.on; }
  function paint() {
    const p = el(); if (!p) return;
    for (const [id] of NODES) {
      const a = F.at[id], skip = F.run || F.t0 ? (BRANCH.includes(id) ? F.route && F.route !== id : (F.how === 'text' && (id === 'mic' || id === 'heard'))) : false;
      for (const g of p.querySelectorAll(`[data-n="${id}"]`)) { g.dataset.s = a?.done ? 'done' : a ? 'on' : skip ? 'skip' : ''; g.querySelector('.rfl-ms').textContent = a?.done && a.ms != null ? ms(a.ms) : ''; }
    }
    p.querySelectorAll('.rfl-l,.rfl-f').forEach(l => { const [a, b] = (l.dataset.l || l.dataset.f).split('-'); l.classList.toggle('hot', !!(F.at[a]?.done && F.at[b])); });
    p.classList.toggle('run', F.run);
    const path = ['mic', 'heard', 'understood', F.route || 'ai', 'reply', 'voice'].filter(id => !(F.how === 'text' && (id === 'mic' || id === 'heard'))), got = path.filter(id => F.at[id]).length;
    p.style.setProperty('--rfl-p', F.run || F.t0 ? Math.max(.04, (got - (F.run ? .5 : 0)) / path.length) : 0);
    p.querySelector('.rfl-st').textContent = F.state || 'Ready';
    p.querySelector('.rfl-route').textContent = F.route ? '· ' + node(F.route)[1].toLowerCase() : '';
    orbitLay();
  }
  function tick() {
    cancelAnimationFrame(F.raf); const p = el(); if (!p) return;
    p.querySelector('.rfl-t').textContent = ms((F.run ? now() : F.end || now()) - F.t0 || 0);
    if (F.run && !p.hidden) F.raf = requestAnimationFrame(tick);
  }
  /* a step was reached: the step before it is done, with its time */
  function at(id) {
    if (!node(id) || F.at[id]) return;
    if (!F.run) begin('text');
    const t = now();
    for (const [k, a] of Object.entries(F.at)) if (!a.done) { a.done = true; a.ms = t - a.t; }
    if (BRANCH.includes(id)) F.route = F.route || id;
    F.at[id] = { t }; F.state = id === 'mic' ? 'Listening' : id === 'reply' || id === 'voice' ? 'Responding' : id === 'heard' ? 'Listening' : 'Thinking';
    paint(); tick();
  }
  function begin(how) {
    F.how = how; F.t0 = now(); F.run = true; F.end = 0; F.at = {}; F.route = '';
    const p0 = el(); if (p0?.dataset.auto) { delete p0.dataset.auto; p0.classList.remove('min'); place(); }
    if (how === 'voice') at('mic'); else { F.at = {}; paint(); }
  }
  /* a message is being answered: start (typed) or move on (spoken) */
  function ask(how) { if (how === 'text' || !(F.run && F.how === 'voice' && F.at.mic && !F.at.understood)) begin(how === 'voice' && !F.run ? 'voice-late' : 'text'); at('understood'); }
  function route(id) { if (!F.route) { if (!F.at.understood) ask(); at(id); } }
  function end(failed) {
    if (!F.run) return; const t = now();
    for (const a of Object.values(F.at)) if (!a.done) { a.done = true; a.ms = t - a.t; }
    F.run = false; F.end = t; F.state = failed ? 'Stopped' : 'Done'; paint(); tick();
    /* under the core the chart folds to its slim bar once the answer is in, so the reply has room (tap to open it again) */
    if (typeof setTimeout !== "function") return; clearTimeout(F.fold); F.fold = setTimeout(() => { const p = el(); if (!p || F.run || p.classList.contains('min') || p.classList.contains('corner') || p.classList.contains('flat') || p.classList.contains('orbit')) return; p.dataset.auto = '1'; p.classList.add('min'); place(); }, 1400);
  }
  /* each lit step on the ring: from lower left, over the top, to lower right; the timer sits above the core */
  function orbitLay() {
    const p = el(), root = document.getElementById('noe'); if (!p || !p.classList.contains('orbit')) return;
    const sp = root.querySelector('.noe-spot')?.getBoundingClientRect(), rb = root.getBoundingClientRect(); if (!sp) return;
    const cr = Math.max(30, Math.min(sp.height * .34, sp.width * .2, rb.width * .2, 172)), cy = sp.top - rb.top + sp.height / 2, cx = parseFloat(getComputedStyle(root).getPropertyValue('--core-x')) || root.clientWidth / 2, ring = parseFloat(getComputedStyle(root).getPropertyValue('--ring-r')) || 0, R = F.R || (ring ? ring * 1.3 + 40 : cr * 1.95); // just outside the HUD rings
    const items = [...p.querySelectorAll('.rfl-list li')].filter(li => getComputedStyle(li).display !== 'none'), n = items.length;
    /* first half up the left side (8 to 11 o'clock), the rest down the right (1 to 4 o'clock): never on top of the core or the reply */
    const nl = Math.ceil(n / 2), nr = n - nl, ang = i => i < nl ? -125 + (nl > 1 ? 75 * i / (nl - 1) : 37) : 50 + (nr > 1 ? 75 * (i - nl) / (nr - 1) : 37);
    const a0 = -125, a1 = 125;
    let cur = -1;
    items.forEach((li, i) => {
      const a = ang(i) * Math.PI / 180, x = Math.max(105, Math.min(root.clientWidth - 105, cx + R * Math.sin(a))), y = Math.max(20, cy - R * Math.cos(a)); // never past the screen edge
      li.style.left = Math.round(x) + 'px'; li.style.top = Math.round(y) + 'px';
      li.dataset.side = Math.sin(a) < -.2 ? 'l' : Math.sin(a) > .2 ? 'r' : 'c';
      if (li.dataset.s === 'on' || li.dataset.s === 'done') cur = i;
    });
    /* owner: lines from step to step, with an arrow, so you can see where it goes next (like the old flowchart) */
    const arc = p.querySelector('.rfl-arc'); if (arc) {
      const W = root.clientWidth, H = root.clientHeight, pt = d => { const a = d * Math.PI / 180; return [(cx + R * Math.sin(a)).toFixed(1), (cy - R * Math.cos(a)).toFixed(1)]; };
      let segs = '', dot = '';
      for (let i = 0; i < n - 1; i++) {
        const a = ang(i) + 4, b = ang(i + 1) - 4; if (b <= a) continue;
        const [x0, y0] = pt(a), [x1, y1] = pt(b), d = `M${x0} ${y0}A${R.toFixed(1)} ${R.toFixed(1)} 0 ${b - a > 180 ? 1 : 0} 1 ${x1} ${y1}`;
        const nx = items[i + 1].dataset.s, st = nx === 'on' ? 'on' : nx === 'done' ? 'done' : nx === 'skip' ? 'skip' : '';
        segs += `<path class="seg ${st}" d="${d}" marker-end="url(#rfl-ah${st === 'on' || st === 'done' ? '-hot' : ''})"/>`;
        if (st === 'on') dot = `<circle class="dot" r="3.5"><animateMotion dur="1.1s" repeatCount="indefinite" path="${d}"/></circle>`;
      }
      const key = W + '|' + H + '|' + segs; if (arc.__k !== key) { arc.__k = key; arc.setAttribute('viewBox', `0 0 ${W} ${H}`);
        arc.innerHTML = `<defs><marker id="rfl-ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L9 5L0 9z" fill="#7be7ff" fill-opacity=".45"/></marker><marker id="rfl-ah-hot" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L9 5L0 9z" fill="#a5f0ff"/></marker></defs>${segs}${dot}`; }
    }
    const head = p.querySelector('header'); if (head) { head.style.left = cx + 'px'; head.style.top = Math.round(cy + cr * 1.5) + 'px'; }
  }
  function pans0(hud) { const r = hud?.querySelector('.noe-pan')?.getBoundingClientRect(); return r && r.width ? r.width : 0; }
  function css() {
    if (document.getElementById('rfl-css')) return;
    const s = document.createElement('style'); s.id = 'rfl-css';
    s.textContent = `
#noe .rfl{position:absolute;z-index:4;top:76px;left:50%;transform:translateX(-50%);width:min(720px,calc(100% - 32px));padding:10px 14px 4px;border:1px solid #6fe3ff33;border-radius:10px;background:#030b16d9;backdrop-filter:blur(6px);font:600 11px/1.2 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#bfefff;letter-spacing:.06em;pointer-events:none;animation:rfl-in .25s ease}
#noe .rfl[hidden]{display:none}
#noe .rfl header{display:flex;align-items:baseline;gap:8px;text-transform:uppercase}#noe .rfl .rfl-st{color:#fff}#noe .rfl .rfl-route{opacity:.6;flex:1}#noe .rfl .rfl-t{font-size:22px;color:#7be7ff;font-variant-numeric:tabular-nums;text-shadow:0 0 12px #3fd4ff88}
#noe .rfl svg{display:block;width:100%;height:auto;margin-top:2px}
#noe .rfl .rfl-n rect{fill:#06182a;stroke:#3f7fa0;stroke-width:1}#noe .rfl .rfl-n text{fill:#8fb6c8;font-size:10.5px;letter-spacing:.08em}#noe .rfl .rfl-ms{fill:#5fd2ff!important;font-size:9.5px!important}
#noe .rfl .rfl-n[data-s=on] rect{stroke:#7be7ff;stroke-width:1.6;fill:#0a2e48;filter:drop-shadow(0 0 6px #3fd4ff)}#noe .rfl .rfl-n[data-s=on] text{fill:#fff}
#noe .rfl .rfl-n[data-s=done] rect{stroke:#4fc7f0;fill:#0a2338}#noe .rfl .rfl-n[data-s=done] text{fill:#d8f6ff}
#noe .rfl .rfl-n[data-s=skip]{opacity:.28}
#noe .rfl .rfl-b{fill:none;stroke:#2b5670;stroke-width:1}
#noe .rfl .rfl-l{fill:none;stroke:#7be7ff;stroke-width:1.8;stroke-dasharray:1;stroke-dashoffset:1;filter:drop-shadow(0 0 3px #3fd4ff);transition:stroke-dashoffset .55s cubic-bezier(.3,.7,.2,1)}#noe .rfl .rfl-l.hot{stroke-dashoffset:0}
#noe .rfl .rfl-f{fill:none;stroke:#e9fbff;stroke-width:2.4;stroke-linecap:round;stroke-dasharray:.001 .09;opacity:0;transition:opacity .4s}#noe .rfl.run .rfl-f.hot{opacity:.95;animation:rfl-flow 1.1s linear infinite}
#noe .rfl .rfl-n rect,#noe .rfl .rfl-n text{transition:fill .35s,stroke .35s,opacity .35s}#noe .rfl .rfl-n{transition:opacity .4s}#noe .rfl .rfl-n rect{transform-box:fill-box;transform-origin:center}
#noe .rfl .rfl-n[data-s=on] rect{animation:rfl-pulse 1s ease-in-out infinite}#noe .rfl .rfl-n[data-s=done] rect{animation:rfl-pop .4s cubic-bezier(.2,.9,.3,1.4)}#noe .rfl .rfl-ms{animation:rfl-up .35s ease-out}
#noe .rfl .rfl-bar{display:none;position:absolute;left:12px;right:12px;bottom:3px;height:2px;border-radius:2px;background:#ffffff14;overflow:hidden}#noe .rfl.min .rfl-bar{display:block}
#noe .rfl .rfl-bar::before{content:'';position:absolute;inset:0;transform-origin:left;transform:scaleX(var(--rfl-p,0));background:linear-gradient(90deg,#3fd4ff,#e9fbff);transition:transform .5s cubic-bezier(.3,.7,.2,1)}
#noe .rfl.run .rfl-bar::after{content:'';position:absolute;top:0;bottom:0;width:30%;background:linear-gradient(90deg,transparent,#ffffffaa,transparent);animation:rfl-shine 1.2s linear infinite}
#noe .rfl.min{position:absolute}#noe.rfl-big .noe-spot{margin-bottom:var(--rfl-h,0px)!important}#noe .rfl.in-foot{position:relative;top:auto;left:auto;transform:none;width:auto;max-width:560px;margin:0 auto 6px;animation:none}#noe .rfl.in-foot:not(.min){padding:8px 10px 2px}#noe.rfl-big .rfl{transition:top .25s ease}
@media(min-width:641px){#noe.rfl-big .rfl:not(.min){width:min(420px,calc(100% - 32px))}#noe.rfl-big.cinematic{grid-template-rows:auto minmax(calc(var(--rfl-h,0px) + 150px),1fr) minmax(110px,auto) auto}#noe.rfl-big.cinematic .noe-words{max-height:19dvh}}@media(min-width:641px) and (max-height:880px){#noe.rfl-big.cinematic :is(.noe-ideas,.noe-stat){display:none!important}}
@media(max-width:640px){#noe .rfl:not(.min){width:calc(100% - 24px);padding:8px 8px 2px}#noe.rfl-big.cinematic{grid-template-rows:auto minmax(calc(var(--rfl-h,0px) + 150px),1fr) minmax(110px,auto) auto}}#noe .rfl.run .rfl-t{text-shadow:0 0 10px #3fd4ff}
@keyframes rfl-flow{to{stroke-dashoffset:-.09}}@keyframes rfl-pulse{50%{stroke:#e9fbff;filter:drop-shadow(0 0 10px #3fd4ff)}}@keyframes rfl-pop{40%{transform:scale(1.12)}}@keyframes rfl-up{from{opacity:0;transform:translateY(3px)}}@keyframes rfl-shine{from{left:-30%}to{left:100%}}
@media(prefers-reduced-motion:reduce){#noe .rfl *{animation:none!important;transition:none!important}}
@media(min-width:900px){#noe .rfl{width:min(720px,calc(100% - 470px))}}
#noe .rfl header{cursor:pointer}#noe .rfl .rfl-more{flex:none;width:14px;height:14px;opacity:.7;transition:transform .2s}#noe .rfl:not(.min) .rfl-more{transform:rotate(180deg)}
#noe .rfl.min{width:auto;min-width:220px;max-width:calc(100% - 32px);padding:6px 12px;border-radius:999px}#noe .rfl.min svg{display:none}#noe .rfl.min .rfl-t{font-size:15px}
#noe.rfl-on.vrm.wl-side .rfl{left:auto;right:16px;transform:none;width:min(560px,48%)}
@media(max-width:700px){#noe .rfl{padding:8px 8px 2px}#noe .rfl .rfl-t{font-size:17px}}
@media(max-width:430px){#noe .noe-modes{gap:5px!important;flex-wrap:nowrap!important}#noe .noe-mode{padding:6px 8px!important;gap:4px!important;font-size:12px!important}#noe.ring .noe-mode{font-size:10.5px!important;letter-spacing:.02em!important}#noe .noe-mode svg{width:14px;height:14px}}
@keyframes rfl-in{from{opacity:0;transform:translate(-50%,-6px)}}
#noe .rfl-list{display:none;list-style:none;margin:8px 0 4px;padding:0}
#noe .rfl.corner{left:auto;right:16px;transform:none;padding:12px 14px 8px;border-radius:14px;animation:none;transition:top .25s ease}
#noe .rfl:not(.min) svg{display:none!important}#noe .rfl:not(.min) .rfl-list{display:block}#noe .rfl.flat:not(.min){width:min(520px,calc(100% - 24px));padding:8px 14px 6px;border-radius:14px}
#noe .rfl.flat.side{transform:none;animation:none}
#noe .rfl.flat .rfl-t{font-size:15px}#noe .rfl.flat header{font-size:10.5px}
#noe .rfl.flat .rfl-list{display:flex;margin:6px 0 0}
#noe .rfl.flat .rfl-list li{flex:1 1 0;min-width:0;flex-direction:column;justify-content:flex-start;gap:4px;min-height:0;padding:0;font-size:12px;text-align:center}
#noe .rfl.flat .rfl-list li span{flex:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
#noe .rfl.flat .rfl-list li em{font-size:10.5px;min-height:11px}
#noe .rfl.flat .rfl-list li i::before{display:none}
#noe .rfl.flat .rfl-list li+li::before{content:'';position:absolute;top:5px;right:calc(50% + 9px);width:calc(100% - 18px);height:1.5px;background:currentColor;opacity:.4}
#noe .rfl.corner .rfl-t{font-size:20px}#noe .rfl.corner.min{width:auto!important;min-width:0}
#noe .rfl-list li{position:relative;display:flex;align-items:center;gap:10px;min-height:30px;padding-left:2px;font:500 13px/1.2 system-ui,-apple-system,'Segoe UI',sans-serif;letter-spacing:0;color:#ffffff59;transition:color .3s,opacity .3s}
#noe .rfl-list li i{position:relative;flex:none;width:10px;height:10px;border-radius:50%;border:1.5px solid currentColor;transition:background .3s,box-shadow .3s}
#noe .rfl-list li+li i::before{content:'';position:absolute;left:50%;bottom:100%;width:1.5px;height:20px;transform:translateX(-50%);background:currentColor;opacity:.45}
#noe .rfl-list li span{flex:1}#noe .rfl-list li em{font:600 11.5px/1 ui-monospace,Consolas,monospace;font-style:normal;color:inherit;opacity:.9}
#noe .rfl-list li[data-s=skip],#noe .rfl-list li.br:not([data-s=on]):not([data-s=done]){display:none}
#noe .rfl-list li[data-s=done]{color:#c8f2ff}#noe .rfl-list li[data-s=done] i{background:#3fd4ff;border-color:#3fd4ff}
#noe .rfl-list li[data-s=on]{color:#fff}#noe .rfl-list li[data-s=on] i{border-color:#e9fbff;box-shadow:0 0 0 4px #7be7ff33,0 0 12px #3fd4ff;animation:rfl-dot 1s ease-in-out infinite}
#noe .rfl-list li.br[data-s]{font-weight:700}
#noe .rfl-arc{display:none}
#noe .rfl.rfl-off{display:none!important}#noe .rfl.rfl-line{left:50%!important;transform:translateX(-50%)!important;width:min(calc(100% - 16px),520px)!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;animation:none!important;z-index:3}#noe .rfl.rfl-line header,#noe .rfl.rfl-line .rfl-more,#noe .rfl.rfl-line .rfl-bar{display:none!important}#noe.rfl-on .rfl.rfl-line .rfl-list li{font-size:11.5px}#noe .rfl.orbit{position:absolute;inset:0 auto auto 0;transform:none;padding:0;border:0;border-radius:0;background:none;backdrop-filter:none;-webkit-backdrop-filter:none;animation:none;z-index:2;overflow:visible}
#noe .rfl.orbit svg:not(.rfl-arc){display:none!important}
#noe .rfl.orbit .rfl-arc{display:block!important;position:absolute;inset:0;width:100%;height:100%;overflow:visible}
#noe .rfl.orbit .rfl-arc .seg{fill:none;stroke:#7be7ff;stroke-opacity:.35;stroke-width:1.3;stroke-dasharray:3 6;stroke-linecap:round}#noe .rfl.orbit .rfl-arc .seg.done{stroke:#a5f0ff;stroke-opacity:.9;stroke-width:1.8;stroke-dasharray:none;filter:drop-shadow(0 0 4px #3fd4ff)}#noe .rfl.orbit .rfl-arc .seg.on{stroke:#d4f8ff;stroke-opacity:1;stroke-width:2;stroke-dasharray:7 6;animation:rfl-flow .7s linear infinite;filter:drop-shadow(0 0 5px #3fd4ff)}#noe .rfl.orbit .rfl-arc .seg.skip{stroke-opacity:.12}#noe .rfl.orbit .rfl-arc .dot{fill:#fff;filter:drop-shadow(0 0 6px #3fd4ff)}@keyframes rfl-flow{to{stroke-dashoffset:-13}}@media(prefers-reduced-motion:reduce){#noe .rfl.orbit .rfl-arc .seg.on{animation:none}#noe .rfl.orbit .rfl-arc .dot{display:none}}#noe .rfl.orbit .rfl-arc circle{fill:none;stroke-linecap:round}#noe .rfl.orbit .rfl-arc .t{stroke:#7be7ff;stroke-opacity:.14;stroke-width:1}#noe .rfl.orbit .rfl-arc .v{stroke:#7be7ff;stroke-width:2;filter:drop-shadow(0 0 4px #3fd4ff);transition:stroke-dasharray .6s cubic-bezier(.3,.7,.2,1)}
#noe .rfl.orbit header{display:none!important;position:absolute;transform:translate(-50%,0);gap:8px;align-items:baseline;white-space:nowrap;pointer-events:auto;padding:2px 10px;border-radius:999px;background:#030b1699}
#noe .rfl.orbit .rfl-route{flex:none}#noe .rfl.orbit .rfl-t{font-size:16px}#noe .rfl.orbit .rfl-more,#noe .rfl.orbit .rfl-bar{display:none!important}
#noe .rfl.orbit .rfl-list{display:block!important;margin:0}
#noe .rfl.orbit .rfl-list li{position:absolute;min-height:0;gap:8px;white-space:nowrap;font-size:13px;transition:left .5s cubic-bezier(.3,.7,.2,1),top .5s cubic-bezier(.3,.7,.2,1),color .3s;animation:rfl-up .4s ease-out}
#noe .rfl.orbit .rfl-list li span{flex:none}
#noe .rfl.orbit .rfl-list li i::before{display:none}
#noe .rfl.orbit .rfl-list li[data-side=l]{transform:translate(calc(-100% + 5px),-50%);flex-direction:row-reverse}
#noe .rfl.orbit .rfl-list li[data-side=r]{transform:translate(-5px,-50%)}
#noe .rfl.orbit .rfl-list li[data-side=c]{transform:translate(-50%,-50%)}
#noe .rfl.orbit .rfl-list li:not([data-s]),#noe .rfl.orbit .rfl-list li[data-s='']{color:#ffffff40}
@keyframes rfl-dot{50%{box-shadow:0 0 0 7px #7be7ff11,0 0 16px #3fd4ff}}
@media(prefers-reduced-motion:reduce){#noe .rfl{animation:none}}

/* Ring orb */
#noe .rring{position:absolute;left:50%;top:var(--ry,40%);width:var(--rs,300px);aspect-ratio:1;transform:translate(-50%,-50%);pointer-events:none;z-index:1;color:#ff3d7f;--talk:0;perspective:700px}
#noe .rring[hidden]{display:none}
#noe .rring svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
#noe .rring .rr-a{animation:rr-spin 24s linear infinite;transform-origin:50% 50%}#noe .rring .rr-b{animation:rr-spin 14s linear infinite reverse;transform-origin:50% 50%}#noe .rring .rr-c{animation:rr-spin 40s linear infinite;transform-origin:50% 50%}
#noe .rring .rr-core{filter:drop-shadow(0 0 calc(10px + var(--talk) * 40px) #ff2d78) drop-shadow(0 0 30px #ff2d7866);transform-origin:50% 50%;transform:scale(calc(1 + var(--talk) * .08))}
#noe .rring .rr-name{font:900 italic 58px/1 Impact,'Arial Black',system-ui,sans-serif;letter-spacing:-.02em;fill:#fff;filter:drop-shadow(0 0 6px #ff2d78)}
#noe .rring .rr-tilt{transform-style:preserve-3d;transition:transform .7s cubic-bezier(.2,.8,.2,1);transform-origin:50% 50%}
#noe[data-phase=think] .rring .rr-tilt{transform:rotateY(62deg) rotateX(12deg)}
#noe[data-phase=think] .rring .rr-a{animation-duration:3s}#noe[data-phase=think] .rring .rr-b{animation-duration:2.2s}
#noe[data-phase=listen] .rring .rr-a{animation-duration:6s}#noe[data-phase=listen] .rring .rr-name{opacity:.25}
#noe[data-phase=think] .rring .rr-name{opacity:0}
#noe.ring{background:radial-gradient(ellipse at 50% 40%,#0b1a2b 0,#04070d 55%,#000 100%)!important}
#noe.ring .noe-bg{display:none}
#noe.ring :is(.noe-top .noe-ic,.noe-top .rf-mode-btn,.noe-mode,.noe-ideas button,.noe-chip){border-radius:3px;border-color:#ffffff59;background:#00000066;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.06em;text-transform:uppercase;font-size:12px}
#noe.ring .noe-ideas :is(button,.noe-chip){text-transform:none;letter-spacing:0;font-family:inherit;font-size:13px}#noe[data-phase=think] .rring .rr-sys{opacity:0}
#noe.ring .noe-bar{border-radius:4px;border-color:#ff3d7f55}
@keyframes rr-spin{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){#noe .rring :is(.rr-a,.rr-b,.rr-c){animation:none}}`;
    document.head.append(s);
  }
  /* the Ring orb: glowing pink rings, they spin faster while listening and turn sideways while thinking */
  function ringHTML(name) {
    const ticks = Array.from({ length: 60 }, (_, i) => { const a = i * 6 * Math.PI / 180, r1 = 92, r2 = i % 5 ? 96 : 100; return `<line x1="${100 + r1 * Math.cos(a)}" y1="${100 + r1 * Math.sin(a)}" x2="${100 + r2 * Math.cos(a)}" y2="${100 + r2 * Math.sin(a)}"/>`; }).join('');
    const nm = String(name || 'REVI').toUpperCase().slice(0, 6);
    return `<svg viewBox="0 0 200 200" aria-hidden="true"><g class="rr-tilt">
      <g class="rr-c" stroke="#ff9fbf" stroke-opacity=".55" stroke-width=".8">${ticks}</g>
      <g class="rr-a" fill="none" stroke="currentColor"><circle cx="100" cy="100" r="86" stroke-width="1" stroke-dasharray="40 8 6 8" stroke-opacity=".8"/><path d="M100 14a86 86 0 0 1 60 25" stroke-width="3"/></g>
      <g class="rr-b" fill="none" stroke="#fff" stroke-opacity=".7"><circle cx="100" cy="100" r="76" stroke-width="1.2" stroke-dasharray="2 5"/><path d="M40 150a76 76 0 0 1-12-26" stroke-width="2.5" stroke="currentColor" stroke-opacity="1"/></g>
      <g class="rr-core" fill="none"><circle cx="100" cy="100" r="62" stroke="currentColor" stroke-width="7"/><circle cx="100" cy="100" r="62" stroke="#ffd0e0" stroke-width="1.5"/><circle cx="100" cy="100" r="52" stroke="currentColor" stroke-opacity=".5" stroke-width="1"/>
        <path d="M100 40v12M100 148v12M40 100h12M148 100h12" stroke="#ffd0e0" stroke-width="1"/></g>
      <text class="rr-name" x="100" y="100" text-anchor="middle" dominant-baseline="central" transform="rotate(-6 100 100)" font-size="${nm.length > 4 ? 28 : 36}">${nm}</text>
      <text class="rr-sys" x="100" y="132" text-anchor="middle" fill="#ff9fbf" font-size="5.5" letter-spacing="2" font-family="ui-monospace,monospace">SYS // ONLINE</text></g></svg>`;
  }
  function ring(root, on, name) {
    root = root || $('#noe'); if (!root) return null; css();
    let r = root.querySelector('.rring');
    if (on && !r) { r = document.createElement('div'); r.className = 'rring'; r.innerHTML = ringHTML(name); root.querySelector('.noe-spot')?.before(r) || root.prepend(r); }
    if (r) r.hidden = !on; root.classList.toggle('ring', !!on); return r;
  }
  function ringPlace(y, size, talk) { const r = $('#noe .rring'); if (!r || r.hidden) return; r.style.setProperty('--ry', y + 'px'); r.style.setProperty('--rs', size + 'px'); r.style.setProperty('--talk', Math.max(0, Math.min(1, talk || 0)).toFixed(3)); }
  window.reviFlow = { mount, show, isOn: () => F.on, begin, at, ask, route, end, state: () => ({ ...F }), ring, ringPlace, place, css };
})();
