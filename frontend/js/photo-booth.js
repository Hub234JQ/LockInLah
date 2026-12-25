/* LockInLah - Photo Booth page. Takes a few photos with a countdown and joins them into one picture to save. Nothing leaves this device. */
(function () {
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const W = 800, H = 600; // size of one photo in the finished picture
  const LAYOUTS = { strip: ['Strip', 4, 1], short: ['Short strip', 3, 1], grid: ['Grid', 4, 2], one: ['One photo', 1, 1] }; // name, photos, columns
  /* each look is a list of CSS filter steps. The camera shows them with CSS, and the saved photo uses the same sums (Safari cannot filter a canvas) */
  const LOOKS = { none: ['Normal', []], bw: ['B&W', [['grayscale', 1], ['contrast', 1.12]]], warm: ['Warm', [['sepia', .28], ['saturate', 1.25], ['brightness', 1.04]]], film: ['Film', [['sepia', .5], ['contrast', .92], ['brightness', 1.05]]], bright: ['Bright', [['brightness', 1.1], ['saturate', 1.3]]] };
  const FRAMES = { white: ['White', '#ffffff', '#171717'], black: ['Black', '#171717', '#ffffff'], pink: ['Pink', '#f6c9d4', '#5a2333'], blue: ['Blue', '#bcd6ee', '#1d3550'], green: ['Green', '#c4dcc0', '#24402a'], checks: ['Checks', '#ffffff', '#171717', '#f2a7b8'], dots: ['Dots', '#fbeecb', '#4a3a12', '#e2ad27'], reel: ['Film', '#171717', '#ffffff', '#ffffff'] };
  const KEY = 'rq-booth', S = Object.assign({ layout: 'strip', look: 'none', frame: 'white', wait: 3, words: '', date: true, poses: true, sound: true }, read());
  let phase = 'ready', shots = [], from = 'camera', stream = null, run = 0, ask = 0, err = '', busy = false, again = -1, guard = 0, printing = false, tab = 'frame', ideas = [];

  function read() { try { const o = JSON.parse(localStorage.getItem(KEY)) || {}; if (!LAYOUTS[o.layout]) delete o.layout; if (!LOOKS[o.look]) delete o.look; if (!FRAMES[o.frame]) delete o.frame; if (![3, 5, 10].includes(o.wait)) delete o.wait; o.words = String(o.words || '').slice(0, 30); return o; } catch { return {}; } }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  const need = () => LAYOUTS[S.layout][1], here = () => !!$('booth');
  const css = () => LOOKS[S.look][1].map(([n, v]) => `${n}(${v})`).join(' ') || 'none';

  /* ---------- camera ---------- */
  async function camera() {
    if (stream?.active) return true;
    const mine = ++ask; err = '';
    try {
      const got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      if (mine !== ask || !here()) { got.getTracks().forEach(t => t.stop()); return false; }
      stream = got; got.getVideoTracks()[0]?.addEventListener('ended', () => { if (stream !== got) return; const was = phase; off(); if (was === 'shooting') { run++; phase = shots.length === need() ? 'done' : 'ready'; again = -1; } err = 'The camera stopped. Check that no other app is using it.'; draw(); });
      clearInterval(guard); guard = setInterval(() => { if (!here()) leave(); }, 700); // the page was left: turn the camera off
      return true;
    } catch (e) {
      if (mine !== ask) return false;
      err = /denied|NotAllowed/i.test(e?.name + e?.message) ? 'The camera is blocked. Allow it in the address bar, or use photos you already have.' : 'No camera could be started. You can use photos you already have.';
      return false;
    }
  }
  function off() { ask++; stream?.getTracks().forEach(t => t.stop()); stream = null; clearInterval(guard); }
  function leave() { run++; off(); if (typeof photoCopyStop === 'function') photoCopyStop(); if (phase === 'shooting') { phase = shots.length === need() ? 'done' : 'ready'; again = -1; } }

  /* ---------- taking photos ---------- */
  /* the camera shows you like a mirror, but the photo is saved the right way round, so words on a shirt can be read */
  function crop(src, sw, sh) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), k = Math.max(W / sw, H / sh), w = sw * k, h = sh * k;
    x.drawImage(src, (W - w) / 2, (H - h) / 2, w, h); return c;
  }
  /* ---------- sounds: made here, short and quiet ---------- */
  let actx = null;
  function hush() { if (!S.sound) return null; try { actx ||= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') void actx.resume(); return actx; } catch { return null; } }
  function tick(last) { const a = hush(); if (!a) return; const o = a.createOscillator(), g = a.createGain(), t = a.currentTime; o.frequency.value = last ? 1046 : 784; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + (last ? .28 : .14)); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .3); }
  function noise(at, long, vol, type, hz) { const a = hush(); if (!a) return; const n = Math.ceil(a.sampleRate * long), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + at; s.buffer = b; f.type = type; f.frequency.value = hz; f.Q.value = .8; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + long); s.connect(f).connect(g).connect(a.destination); s.start(t); }
  const click = () => { noise(0, .035, .5, 'bandpass', 2600); noise(.07, .05, .35, 'bandpass', 1500); };
  const printer = () => { for (let i = 0; i < 9; i++) noise(i * .17, .13, .09, 'bandpass', i % 2 ? 620 : 780); };
  const POSES = ['Big smile', 'Silly face', 'Look surprised', 'Peace sign', 'Finger heart', 'Look away', 'Too cool to smile', 'Strike a pose', 'Laugh out loud', 'Blow a kiss', 'Hands on cheeks', 'Point at the camera'];

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function shoot(only = -1) {
    if (busy) return; busy = true; const mine = ++run, ok = await camera(); busy = false;
    if (mine !== run || !here()) return; if (!ok) { draw(); return; }
    again = only; if (only < 0) { shots = []; clear(); } ideas = [...POSES].sort(() => Math.random() - .5); from = 'camera'; phase = 'shooting'; hush(); draw();
    const v = $('booth-video'); for (let i = 0; i < 60 && !v?.videoWidth; i++) await sleep(100);
    if (mine !== run) return;
    if (!v?.videoWidth) { off(); phase = only < 0 ? 'ready' : 'done'; again = -1; err = 'The camera gave no picture. Try again.'; draw(); return; }
    for (const i of only < 0 ? [...Array(need()).keys()] : [only]) {
      count(i, ''); if (only < 0 && i) await sleep(700);
      for (let n = S.wait; n > 0; n--) { if (mine !== run) return; count(i, n); tick(n === 1); await sleep(1000); }
      if (mine !== run || !here()) return;
      shots[i] = crop(v, v.videoWidth, v.videoHeight); count(i, ''); flash(); click(); small();
    }
    await sleep(450); if (mine !== run) return; off(); phase = 'done'; again = -1; printing = true; draw(); printer();
  }
  function count(i, n) { const c = $('booth-count'), s = $('booth-step'); if (c) { c.textContent = n; if (n) { c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); } } if (s) s.textContent = again < 0 ? `Photo ${i + 1} of ${need()}` : `Retaking photo ${i + 1}`; const p = $('booth-pose'); if (p) p.textContent = S.poses ? ideas[i % ideas.length] : ''; }
  function flash() { const f = $('booth-flash'); if (!f) return; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  function stopIt() { run++; off(); phase = again >= 0 ? 'done' : 'ready'; if (again < 0) shots = []; again = -1; draw(); }

  async function pick(files, at = -1) {
    const list = [...files].filter(f => f.type.startsWith('image/')).slice(0, at < 0 ? need() : 1), got = [];
    for (const f of list) { const u = URL.createObjectURL(f); try { const im = new Image(); im.src = u; await im.decode(); got.push(crop(im, im.naturalWidth, im.naturalHeight)); } catch {} finally { URL.revokeObjectURL(u); } }
    if (!here()) return; if (!got.length) { err = 'Those pictures could not be opened. Try JPG or PNG.'; draw(); return; }
    err = ''; if (at >= 0) shots[at] = got[0]; else { shots = Array.from({ length: need() }, (_, i) => got[i % got.length]); from = 'files'; clear(); }
    off(); phase = 'done'; printing = true; draw();
  }

  /* ---------- the finished picture ---------- */
  const mul = (a, b) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o.push(a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0)); return o; };
  const STEP = {
    brightness: v => [v, 0, 0, 0, 0, v, 0, 0, 0, 0, v, 0], contrast: v => { const o = 127.5 * (1 - v); return [v, 0, 0, o, 0, v, 0, o, 0, 0, v, o]; },
    saturate: s => [.213 + .787 * s, .715 - .715 * s, .072 - .072 * s, 0, .213 - .213 * s, .715 + .285 * s, .072 - .072 * s, 0, .213 - .213 * s, .715 - .715 * s, .072 + .928 * s, 0],
    grayscale: v => { const g = 1 - v; return [.2126 + .7874 * g, .7152 - .7152 * g, .0722 - .0722 * g, 0, .2126 - .2126 * g, .7152 + .2848 * g, .0722 - .0722 * g, 0, .2126 - .2126 * g, .7152 - .7152 * g, .0722 + .9278 * g, 0]; },
    sepia: v => { const g = 1 - v; return [.393 + .607 * g, .769 - .769 * g, .189 - .189 * g, 0, .349 - .349 * g, .686 + .314 * g, .168 - .168 * g, 0, .272 - .272 * g, .534 - .534 * g, .131 + .869 * g, 0]; }
  };
  const done = new WeakMap(); // the coloured copy of each photo, so changing the frame is instant
  function looked(shot) {
    const steps = LOOKS[S.look][1]; if (!steps.length) return shot; const had = done.get(shot); if (had?.look === S.look) return had.c;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(shot, 0, 0); const im = x.getImageData(0, 0, W, H), d = im.data;
    for (const [n, v] of steps) { const m = STEP[n](v); for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; d[i] = m[0] * r + m[1] * g + m[2] * b + m[3]; d[i + 1] = m[4] * r + m[5] * g + m[6] * b + m[7]; d[i + 2] = m[8] * r + m[9] * g + m[10] * b + m[11]; } }
    x.putImageData(im, 0, 0); done.set(shot, { look: S.look, c }); return c;
  }
  function base(c) {
    const [, n, cols] = LAYOUTS[S.layout], rows = Math.ceil(n / cols), P = 40, G = 26, foot = S.words || S.date ? 150 : P, [, bg, ink, mark] = FRAMES[S.frame];
    c.width = P * 2 + cols * W + (cols - 1) * G; c.height = P + rows * H + (rows - 1) * G + foot; const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
    if (S.frame === 'checks') { x.fillStyle = mark; const q = 24; for (let j = 0; j * q < c.height; j++) for (let i = j % 2; i * q < c.width; i += 2) x.fillRect(i * q, j * q, q, q); }
    if (S.frame === 'dots') { x.fillStyle = mark; for (let j = 0; j * 24 < c.height; j++) for (let i = 0; i * 48 < c.width + 48; i++) { x.beginPath(); x.arc(i * 48 + (j % 2 ? 24 : 0), j * 24 + 12, 6, 0, 7); x.fill(); } }
    if (S.frame === 'reel') { x.fillStyle = mark; for (let y = 18; y < c.height - 20; y += 44) for (const l of [13, c.width - 35]) { x.beginPath(); x.roundRect ? x.roundRect(l, y, 22, 26, 5) : x.rect(l, y, 22, 26); x.fill(); } }
    for (let i = 0; i < n; i++) if (shots[i]) x.drawImage(looked(shots[i]), P + (i % cols) * (W + G), P + Math.floor(i / cols) * (H + G));
    if (S.words || S.date) {
      const day = S.date ? new Date().toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' }) : '', y = c.height - foot / 2, font = getComputedStyle(document.body).fontFamily;
      if (mark && S.frame !== 'reel') { x.fillStyle = bg; x.fillRect(P, c.height - foot + 22, c.width - P * 2, foot - 44); }
      x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; const big = S.words || day; let size = 50; do x.font = `700 ${size}px ${font}`; while (x.measureText(big).width > c.width - P * 2 - 40 && --size > 20);
      x.fillText(big, c.width / 2, S.words && day ? y - 20 : y); if (S.words && day) { x.font = `500 28px ${font}`; x.fillText(day, c.width / 2, y + 30); }
    }
  }
  /* ---------- stickers and drawing on the picture ---------- */
  /* each sticker is drawn in a 100 x 100 box: [colour, path] pieces, then maybe a word */
  const STICK = {
    heart: ['Heart', [['#e5484d', 'M50 90C8 60 4 34 18 20c12-11 27-5 32 9 5-14 20-20 32-9 14 14 10 40-32 70z']]],
    star: ['Star', [['#f5b82e', 'M50 6l13 29 31 4-23 22 6 32-27-16-27 16 6-32L6 39l31-4z']]],
    crown: ['Crown', [['#f5b82e', 'M10 80V28l22 22 18-34 18 34 22-22v52z'], ['#e5484d', 'M44 66a6 6 0 1 0 12 0a6 6 0 1 0-12 0z'], ['#2d5fa8', 'M20 66a5 5 0 1 0 10 0a5 5 0 1 0-10 0zM70 66a5 5 0 1 0 10 0a5 5 0 1 0-10 0z']]],
    ears: ['Cat ears', [['#3a3a3a', 'M6 78L14 14l34 40zM94 78L86 14 52 54z'], ['#f2a7b8', 'M15 62l4-30 17 22zM85 62l-4-30-17 22z']]],
    hat: ['Party hat', [['#7a5bd0', 'M50 12l32 76H18z'], ['#f5b82e', 'M38 41l26 10 5 12-36-14zM28 64l49 18 3 6H60L25 73z'], ['#e5484d', 'M39 12a11 11 0 1 0 22 0a11 11 0 1 0-22 0z']]],
    shades: ['Sunglasses', [['#171717', 'M3 34h94v9l-5 4c-1 18-10 25-21 25S54 64 53 48h-6c-1 16-7 24-18 24S9 65 8 47l-5-4z'], ['#ffffff', 'M17 42h9l-7 12c-2-3-3-8-2-12zM62 42h9l-7 12c-2-3-3-8-2-12z']]],
    tash: ['Moustache', [['#3b2a20', 'M50 44c-9-12-26-9-32 3-4 8-11 8-15 2 0 19 15 28 30 24 8-2 14-8 17-14 3 6 9 12 17 14 15 4 30-5 30-24-4 6-11 6-15-2-6-12-23-15-32-3z']]],
    flower: ['Flower', [['#f2a7b8', 'M50 8a17 17 0 0 1 16 22 17 17 0 0 1 22 26 17 17 0 0 1-20 18 17 17 0 0 1-36 0 17 17 0 0 1-20-18 17 17 0 0 1 22-26A17 17 0 0 1 50 8z'], ['#f5b82e', 'M37 51a13 13 0 1 0 26 0a13 13 0 1 0-26 0z']]],
    bolt: ['Lightning', [['#f5b82e', 'M60 4L18 56h26l-8 40 46-56H54z']]],
    lol: ['LOL', [['#ffffff', 'M12 14h76a8 8 0 0 1 8 8v40a8 8 0 0 1-8 8H46L26 90V70H12a8 8 0 0 1-8-8V22a8 8 0 0 1 8-8z']], ['LOL', '#171717']],
    bff: ['BFF', [['#e5484d', 'M12 14h76a8 8 0 0 1 8 8v40a8 8 0 0 1-8 8H74v20L54 70H12a8 8 0 0 1-8-8V22a8 8 0 0 1 8-8z']], ['BFF', '#ffffff']]
  };
  const INKS = { white: '#ffffff', black: '#171717', red: '#e5484d', yellow: '#f5b82e', blue: '#2d5fa8', pink: '#f2a7b8' };
  let marks = [], sel = null, ink = 'white', stale = true, pic = null, hold = null, paths = {};
  function clear() { marks = []; sel = null; hold = null; }
  const icon = k => { const [n, p, w] = STICK[k]; return `<svg viewBox="-6 -6 112 112" aria-hidden="true"><g stroke="#fff" stroke-width="9" stroke-linejoin="round">${p.map(x => `<path d="${x[1]}" fill="#fff"/>`).join('')}</g>${p.map(x => `<path d="${x[1]}" fill="${x[0]}"/>`).join('')}${w ? `<text x="50" y="53" text-anchor="middle" font-size="32" font-weight="800" fill="${w[1]}">${w[0]}</text>` : ''}</svg>`; };
  function mark(x, m) {
    x.save(); x.lineJoin = x.lineCap = 'round';
    if (m.line) { const l = m.line; x.strokeStyle = m.c; x.lineWidth = 15; x.beginPath(); x.moveTo(...l[0]); if (l.length < 2) x.lineTo(l[0][0] + .1, l[0][1]); for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i]; x.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } x.stroke(); }
    else {
      const [, p, w] = STICK[m.k], P2 = paths[m.k] ||= p.map(q => new Path2D(q[1])); x.translate(m.x, m.y); x.rotate(m.r); x.scale(m.s, m.s); x.translate(-50, -50);
      x.strokeStyle = '#fff'; x.lineWidth = 9; P2.forEach(q => x.stroke(q)); P2.forEach((q, i) => { x.fillStyle = p[i][0]; x.fill(q); });
      if (w) { x.fillStyle = w[1]; x.font = `800 32px ${getComputedStyle(document.body).fontFamily}`; x.textAlign = 'center'; x.fillText(w[0], 50, 53); }
    }
    x.restore();
  }
  /* the frame and photos are kept ready in `pic`, so dragging a sticker only redraws the stickers */
  function paint(c, edit = false) {
    if (!c) return; if (stale || !pic) { base(pic ||= document.createElement('canvas')); stale = false; }
    if (c.width !== pic.width || c.height !== pic.height) { c.width = pic.width; c.height = pic.height; } const x = c.getContext('2d'); x.drawImage(pic, 0, 0); marks.forEach(m => mark(x, m));
    if (edit && sel) { const q = zoom(c), h = 50 * sel.s; x.save(); x.translate(sel.x, sel.y); x.rotate(sel.r); x.lineWidth = 2 * q; x.strokeStyle = '#171717'; x.strokeRect(-h, -h, h * 2, h * 2); x.setLineDash([6 * q, 5 * q]); x.strokeStyle = '#fff'; x.strokeRect(-h, -h, h * 2, h * 2); x.setLineDash([]); x.beginPath(); x.arc(h, h, 9 * q, 0, 7); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#171717'; x.stroke(); x.restore(); }
  }
  const zoom = c => c.width / Math.max(1, c.getBoundingClientRect().width);
  let due = 0; const redraw = () => { cancelAnimationFrame(due); due = requestAnimationFrame(() => paint($('booth-canvas'), true)); };
  const spot = (c, e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
  const inside = (m, [x, y]) => { if (!m.k) return false; const a = x - m.x, b = y - m.y, k = Math.cos(-m.r), n = Math.sin(-m.r), h = 52 * m.s; return Math.abs(a * k - b * n) < h && Math.abs(a * n + b * k) < h; };
  const grip = (c, [x, y]) => { if (!sel) return false; const d = 50 * Math.SQRT2 * sel.s, a = sel.r + Math.PI / 4; return Math.hypot(x - sel.x - d * Math.cos(a), y - sel.y - d * Math.sin(a)) < Math.min(24 * zoom(c), d * .6); };
  function addSticker(k) {
    const [, n, cols] = LAYOUTS[S.layout], i = marks.filter(m => m.k).length % n; // the next sticker lands on the next photo
    sel = { k, x: 40 + (i % cols) * (W + 26) + W * (.35 + Math.random() * .3), y: 40 + Math.floor(i / cols) * (H + 26) + H * .4, s: 2.4, r: (Math.random() - .5) * .4 }; marks.push(sel); redraw(); tools();
  }
  function drag(c) {
    c.addEventListener('touchstart', e => { const p = spot(c, e.touches[0]); if (tab === 'draw' || grip(c, p) || marks.some(m => inside(m, p))) e.preventDefault(); }, { passive: false }); // anywhere else the page still scrolls
    c.addEventListener('pointerdown', e => {
      if (e.button) return; const p = spot(c, e); try { c.setPointerCapture(e.pointerId); } catch {}
      if (tab === 'draw') { sel = null; const m = { line: [p], c: INKS[ink] }; marks.push(m); hold = { id: e.pointerId, m, how: 'draw' }; }
      else if (grip(c, p)) hold = { id: e.pointerId, m: sel, how: 'turn' };
      else { const m = [...marks].reverse().find(q => inside(q, p)); sel = m || null; if (m) { marks.push(marks.splice(marks.indexOf(m), 1)[0]); hold = { id: e.pointerId, m, how: 'move', dx: m.x - p[0], dy: m.y - p[1] }; if (tab !== 'stickers') { tab = 'stickers'; side(); } } }
      redraw(); tools();
    });
    c.addEventListener('pointermove', e => {
      if (!hold || e.pointerId !== hold.id) { if (e.pointerType === 'mouse') { const p = spot(c, e); c.style.cursor = tab === 'draw' ? 'crosshair' : grip(c, p) ? 'nwse-resize' : marks.some(m => inside(m, p)) ? 'grab' : ''; } return; }
      const p = spot(c, e), m = hold.m;
      if (hold.how === 'draw') { const l = m.line, z = l[l.length - 1]; if (Math.hypot(p[0] - z[0], p[1] - z[1]) > 5) l.push(p); }
      else if (hold.how === 'move') { m.x = Math.max(0, Math.min(c.width, p[0] + hold.dx)); m.y = Math.max(0, Math.min(c.height, p[1] + hold.dy)); }
      else { size(m, Math.hypot(p[0] - m.x, p[1] - m.y) / (50 * Math.SQRT2)); m.r = Math.atan2(p[1] - m.y, p[0] - m.x) - Math.PI / 4; }
      redraw();
    });
    for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, () => { hold = null; tools(); });
    c.addEventListener('keydown', e => {
      if (!sel) return; const go = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, -14], ArrowDown: [0, 14] }[e.key];
      if (go) { sel.x += go[0]; sel.y += go[1]; } else if (e.key === 'Delete' || e.key === 'Backspace') { act('remove'); } else if (e.key === '+' || e.key === '=') size(sel, sel.s * 1.12); else if (e.key === '-') size(sel, sel.s / 1.12); else return;
      e.preventDefault(); redraw();
    });
  }
  const size = (m, v) => { m.s = Math.max(.7, Math.min(9, v)); };
  function act(k) {
    if (k === 'undo') { if (marks.pop() === sel) sel = null; } else if (k === 'wipe') clear();
    else if (sel) { if (k === 'remove') { marks.splice(marks.indexOf(sel), 1); sel = null; } else if (k === 'bigger') size(sel, sel.s * 1.2); else if (k === 'smaller') size(sel, sel.s / 1.2); else if (k === 'turn') sel.r += Math.PI / 12; }
    redraw(); tools();
  }
  function tools() { const n = marks.length; $('booth')?.querySelectorAll('[data-act]').forEach(b => { b.disabled = ['undo', 'wipe'].includes(b.dataset.act) ? !n : !sel; }); }

  /* ---------- saving and sharing ---------- */
  const file = async (two = false) => {
    let c = document.createElement('canvas'); paint(c);
    if (two) { const o = document.createElement('canvas'), g = 60; o.width = c.width * 2 + g * 3; o.height = c.height + g * 2; const x = o.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, o.width, o.height); x.drawImage(c, g, g); x.drawImage(c, g * 2 + c.width, g); x.strokeStyle = '#9a9a96'; x.lineWidth = 3; x.setLineDash([18, 14]); x.beginPath(); x.moveTo(o.width / 2, 0); x.lineTo(o.width / 2, o.height); x.stroke(); c = o; }
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .93)); if (!b) throw Error('no picture'); return new File([b], `photo-booth-${new Date().toLocaleDateString('en-CA')}${two ? '-two-copies' : ''}.jpg`, { type: 'image/jpeg' });
  };
  async function save(two) { try { const f = await file(two), a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); say(two ? 'Saved. Print it and cut along the dotted line.' : 'Saved to your downloads.'); } catch { say('The picture could not be made. Try again.'); } }
  const canShare = () => { try { return !!navigator.canShare?.({ files: [new File([''], 'a.jpg', { type: 'image/jpeg' })] }); } catch { return false; } };
  const canCopy = () => !!(navigator.clipboard?.write && window.ClipboardItem);
  async function share() { try { await navigator.share({ files: [await file()] }); } catch (e) { if (e?.name !== 'AbortError') say('Sharing did not work here. Use Save picture.'); } }
  async function copy() { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': new Promise(r => { const c = document.createElement('canvas'); paint(c); c.toBlob(r, 'image/png'); }) })]); say('Copied. Paste it into a chat, such as WhatsApp Web.'); } catch { say('Copying did not work here. Use Save picture.'); } }
  const say = t => { const e = $('booth-say'); if (e) e.textContent = t; };
  let passed = 0;
  function friendCode() {
    if (typeof photoCopyStart !== 'function') return; passed = 0;
    void photoCopyStart(() => file(), (state, d) => {
      const e = $('booth-qr'); if (!e) { photoCopyStop(); return; } if (state === 'sent') passed++;
      e.innerHTML = state === 'code' ? `${d.qr ? `<div class="bo-code">${d.qr}</div>` : `<p class="bo-tip">${esc(d.url)}</p>`}<p class="bo-tip">${passed ? 'Sent! The next friend can scan now.' : 'Your friend scans this with their phone camera and saves their own copy.'}</p>`
        : state === 'signin' ? '<p class="bo-tip">Sign in with Google to make a code for your friends. The buttons below work without it.</p>'
        : state === 'error' ? `<p class="bo-tip">${esc(d)}</p><button type="button" class="btn alt" data-bo="code">New code</button>` : `<p class="bo-tip">${{ wait: 'Making a code…', sending: 'Sending it to your friend…', sent: 'Your friend has it!' }[state]}</p>`;
    });
  }

  /* ---------- page ---------- */
  const seg = (name, list, on) => `<div class="project-strip bo-seg" role="group" aria-label="${name}">${list.map(([v, t]) => `<button type="button" class="chip${v === on ? ' on' : ''}" aria-pressed="${v === on}" data-bo="${name}" data-v="${v}">${t}</button>`).join('')}</div>`;
  const field = (label, html) => `<div class="bo-field"><span class="bo-label">${label}</span>${html}</div>`;
  const mini = () => `<div style="--n:${LAYOUTS[S.layout][2]}" aria-hidden="true">${'<i></i>'.repeat(need())}</div>`; // a small drawing of the chosen layout
  const box = (k, label) => `<label class="bo-date"><input type="checkbox" data-on="${k}"${S[k] ? ' checked' : ''}> ${label}</label>`;
  const does = (list) => `<div class="bo-acts">${list.map(([k, t]) => `<button type="button" class="chip" data-act="${k}">${t}</button>`).join('')}</div>`;
  const looks = () => field('Photo look', seg('look', Object.entries(LOOKS).map(([k, v]) => [k, v[0]]), S.look));
  const TABS = {
    frame: ['Frame', () => field('Colour', `<div class="bo-frames" role="group" aria-label="Frame">${Object.entries(FRAMES).map(([k, f]) => `<button type="button" class="bo-frame" data-bo="frame" data-v="${k}" data-kind="${k}" aria-pressed="${k === S.frame}" title="${f[0]}" aria-label="${f[0]}" style="--b:${f[1]};--m:${f[3] || f[1]}"></button>`).join('')}</div>`) + looks()
      + field('Words', `<input id="booth-words" type="text" maxlength="30" value="${esc(S.words)}" placeholder="Add a name or message" aria-label="Words under the photos" autocomplete="off">`) + box('date', 'Show today’s date')
      + field(need() > 1 ? 'Tap a photo to change it' : 'Tap the photo to change it', '<div class="bo-shots" id="booth-shots"></div>')],
    stickers: ['Stickers', () => `<div class="bo-sticks" role="group" aria-label="Stickers">${Object.keys(STICK).map(k => `<button type="button" data-bo="stick" data-v="${k}" title="${STICK[k][0]}" aria-label="Add ${STICK[k][0]}">${icon(k)}</button>`).join('')}</div><p class="bo-tip mut">Tap to add one, then drag it into place. Drag the round dot to resize and turn it.</p>${does([['bigger', 'Bigger'], ['smaller', 'Smaller'], ['turn', 'Turn'], ['remove', 'Remove'], ['wipe', 'Clear all']])}`],
    draw: ['Draw', () => `<div class="bo-frames" role="group" aria-label="Pen colour">${Object.entries(INKS).map(([k, c]) => `<button type="button" class="bo-frame" data-bo="ink" data-v="${k}" aria-pressed="${k === ink}" title="${k}" aria-label="${k} pen" style="--b:${c}"></button>`).join('')}</div><p class="bo-tip mut">Draw on the picture with your finger or mouse.</p>${does([['undo', 'Undo'], ['wipe', 'Clear all']])}`],
    friend: ['Friends', () => `<div class="bo-qr" id="booth-qr"></div><div class="bo-go">${canShare() ? '<button type="button" class="btn alt" data-bo="share">Share</button>' : ''}${canCopy() ? '<button type="button" class="btn alt" data-bo="copy">Copy picture</button>' : ''}<button type="button" class="btn alt" data-bo="two">Two to print</button></div>`]
  };
  function panel() {
    if (phase === 'shooting') return '<p class="bo-tip">Look at the camera and hold still when it reaches 1.</p><div class="bo-go"><button type="button" class="btn alt" data-bo="stop">Stop</button></div>';
    if (phase === 'ready') return `<div class="bo-go"><button type="button" class="btn" data-bo="start">Start</button><button type="button" class="btn alt" data-bo="files">Use my own photos</button></div>`
      + field('Layout', seg('layout', Object.entries(LAYOUTS).map(([k, v]) => [k, v[0]]), S.layout)) + looks() + field('Countdown', seg('wait', [[3, '3 s'], [5, '5 s'], [10, '10 s']], S.wait)) + `<div class="bo-two">${box('poses', 'Pose ideas')}${box('sound', 'Sounds')}</div>`;
    return `<div class="bo-go bo-keep"><button type="button" class="btn" data-bo="save">Save picture</button><button type="button" class="btn alt" data-bo="new">New photos</button></div>`
      + `<div class="project-strip bo-seg" role="tablist" aria-label="Decorate and share">${Object.entries(TABS).map(([k, t]) => `<button type="button" class="chip${k === tab ? ' on' : ''}" role="tab" aria-selected="${k === tab}" data-bo="tab" data-v="${k}">${t[0]}</button>`).join('')}</div>` + TABS[tab][1]();
  }
  function side() {
    const e = $('booth-side'); if (!e) return; $('booth').dataset.tab = phase === 'done' ? tab : ''; if (typeof photoCopyStop === 'function') photoCopyStop();
    e.innerHTML = panel() + `<p class="bo-say" id="booth-say" role="status"></p>${err ? `<p class="cam-err" role="alert">${esc(err)}</p>` : ''}`; err = ''; small(); tools();
    if (phase === 'done' && tab === 'friend') friendCode();
  }
  function draw() {
    const root = $('app'); if (!root) return; const n = need(); stale = true; if (phase !== 'done') tab = 'frame';
    root.innerHTML = `<div class="gm-page bo-page" id="booth" data-phase="${phase}">
      <header class="dashboard-head gm-head cam-head"><button type="button" class="backbtn" data-a="games" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>Photo Booth</h2></header>
      <div class="bo-cols">
        <div class="bo-main">${phase === 'done' ? `<div class="bo-result${printing ? ' print' : ''}"><i class="bo-slot"></i><div class="bo-out"><canvas id="booth-canvas" tabindex="0" role="img" aria-label="Your finished picture"></canvas></div></div>` : `<div class="bo-stage">
          ${phase === 'shooting' ? `<video id="booth-video" playsinline muted style="filter:${css()}"></video><div class="bo-step" id="booth-step" role="status"></div><div class="bo-pose" id="booth-pose"></div><div class="bo-count" id="booth-count" aria-live="assertive"></div><div class="bo-flash" id="booth-flash"></div><div class="bo-shots bo-over" id="booth-shots"></div>`
            : `<div class="bo-hello"><div class="bo-mini" id="booth-mini">${mini()}</div><b>${ready()}</b><p>A countdown runs before each one. Your photos stay on this device.</p></div>`}
        </div>`}</div>
        <section class="card bo-side" id="booth-side"></section>
      </div><input type="file" id="booth-file" accept="image/*" multiple hidden></div>`;
    printing = false; side();
    const v = $('booth-video'); if (v && stream) { v.srcObject = stream; v.play().catch(() => {}); }
    const c = $('booth-canvas'); if (c) { paint(c, true); drag(c); }
    const page = $('booth'); page.addEventListener('click', tap);
    page.addEventListener('input', e => { if (e.target.id !== 'booth-words') return; S.words = e.target.value; keep(); fresh(); });
    page.addEventListener('change', e => { const k = e.target.dataset?.on; if (!k) return; S[k] = e.target.checked; keep(); if (k === 'date') fresh(); });
    let at = -1; $('booth-file').addEventListener('change', e => { void pick(e.target.files, at); e.target.value = ''; });
    page.openFiles = i => { at = i; const f = $('booth-file'); f.multiple = i < 0; f.click(); };
  }
  const ready = () => need() === 1 ? 'Ready for your photo?' : `Ready for ${need()} photos?`;
  const fresh = () => { stale = true; paint($('booth-canvas'), true); };
  /* small copies of the photos taken so far */
  function small() {
    const box = $('booth-shots'); if (!box) return; const real = phase === 'done';
    box.innerHTML = Array.from({ length: need() }, (_, i) => real ? `<button type="button" data-bo="again" data-v="${i}" aria-label="Change photo ${i + 1}"></button>` : '<span></span>').join('');
    [...box.children].forEach((b, i) => { if (!shots[i]) return; const c = document.createElement('canvas'); c.width = 160; c.height = 120; c.getContext('2d').drawImage(looked(shots[i]), 0, 0, 160, 120); b.append(c); });
  }
  function tap(e) {
    const a = e.target.closest('[data-act]'); if (a) return act(a.dataset.act); const b = e.target.closest('[data-bo]'); if (!b) return; const k = b.dataset.bo, v = b.dataset.v;
    if (k === 'start') void shoot(); else if (k === 'stop') stopIt(); else if (k === 'files') $('booth').openFiles(-1);
    else if (k === 'again') { if (from === 'files') $('booth').openFiles(+v); else void shoot(+v); }
    else if (k === 'new') { phase = 'ready'; shots = []; clear(); draw(); $('booth').querySelector('[data-bo="start"]').focus({ preventScroll: true }); }
    else if (k === 'save') void save(false); else if (k === 'two') void save(true); else if (k === 'share') void share(); else if (k === 'copy') void copy(); else if (k === 'code') friendCode();
    else if (k === 'stick') addSticker(v); else if (k === 'tab') { tab = v; if (v !== 'stickers') sel = null; redraw(); side(); $('booth-side').querySelector('[role=tab][aria-selected=true]').focus({ preventScroll: true }); }
    else if (k === 'ink') { ink = v; $('booth').querySelectorAll('[data-bo=ink]').forEach(o => o.setAttribute('aria-pressed', o === b)); }
    else {
      S[k] = k === 'wait' ? +v : v; keep(); $('booth').querySelectorAll(`[data-bo="${k}"]`).forEach(o => { const on = o === b; o.classList.toggle('on', on && k !== 'frame'); o.setAttribute('aria-pressed', on); });
      if (phase === 'done') { fresh(); if (k === 'look') small(); }
      else if (k === 'layout') { $('booth-mini').innerHTML = mini(); $('booth').querySelector('.bo-hello b').textContent = ready(); }
    }
  }
  window.photoBoothPage = () => { if (typeof setAppView === 'function') setAppView('booth'); if (phase === 'shooting') leave(); draw(); };
})();
