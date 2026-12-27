/* LockInLah - Photo Booth page. Takes a few photos with a countdown and joins them into one picture. Saved pictures stay in a library on this device and can be opened and changed again. Nothing leaves this device. */
(function () {
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SHAPES = { wide: ['Wide', 800, 600], square: ['Square', 700, 700], tall: ['Tall', 600, 800] }; // name and size of one photo
  const PHONE = matchMedia('(max-width:720px) and (orientation:portrait)').matches; // held upright, a square loses less of the camera picture than a wide one
  /* name, photos, columns, the photo shape that suits it. "big" is one large photo with three small ones, "card" has the words beside the photo */
  const LAYOUTS = {
    strip: ['Strip', 4, 1, PHONE ? 'square' : 'wide'], short: ['Short strip', 3, 1, PHONE ? 'square' : 'wide'], across: ['Long strip', 4, 4, 'tall'], three: ['Three across', 3, 3, 'tall'], pair: ['Side by side', 2, 2, 'tall'],
    grid: ['Grid', 4, 2, PHONE ? 'square' : 'wide'], six: ['Six', 6, 3, 'square'], big: ['Big and small', 4, 0, 'square'], card: ['Postcard', 1, -1, PHONE ? 'square' : 'wide'], one: ['One photo', 1, 1, PHONE ? 'tall' : 'wide'],
    collage: ['Collage', 6, -2, 'square'] // two tilted strips on fabric with an old gold frame and sweets, sized for a phone story
  };
  /* the collage: a 1080 x 1920 story. Each strip holds three photos; [centre x, centre y, turn] */
  const CW = 1080, CH = 1920, CS = 300, CG = 18, CB = 24, CSTRIPS = [[400, 860, -.06], [690, 1000, .07]];
  const P = 40, G = 26; // the edge around the photos and the space between them
  const shape = () => S.shape || LAYOUTS[S.layout][3], ratio = () => SHAPES[shape()][1] / SHAPES[shape()][2];
  /* where each photo goes: [x, y, width, height], and the size of the photo part */
  function places(k = S.layout, sh = S.shape || LAYOUTS[k][3]) {
    const [, n, cols] = LAYOUTS[k]; let [, w, h] = SHAPES[sh];
    if (cols === -2) { const cells = []; for (const [cx, cy] of CSTRIPS) for (let i = 0; i < 3; i++) cells.push([cx - CS / 2, cy - (CS * 3 + CG * 2) / 2 + i * (CS + CG), CS, CS]); return { cells, w: CW - P * 2, h: CH - P - 130, side: 0, collage: true }; }
    if (cols === -1) { const f = 1.5; w = Math.round(w * f); h = Math.round(h * f); return { cells: [[P, P, w, h]], w, h, side: 560 }; }
    if (!cols) { const sw = 460, s = Math.round(sw * h / w), bh = s * 3 + G * 2, bw = Math.round(bh * w / h); return { cells: [[P, P, bw, bh], ...[0, 1, 2].map(i => [P + bw + G, P + i * (s + G), sw, s])], w: bw + G + sw, h: bh, side: 0 }; }
    const rows = Math.ceil(n / cols);
    return { cells: Array.from({ length: n }, (_, i) => [P + (i % cols) * (w + G), P + Math.floor(i / cols) * (h + G), w, h]), w: cols * w + (cols - 1) * G, h: rows * h + (rows - 1) * G, side: 0 };
  }
  /* each look is a list of CSS filter steps. The camera shows them with CSS, and the saved photo uses the same sums (Safari cannot filter a canvas) */
  const LOOKS = { none: ['Normal', []], bw: ['B&W', [['grayscale', 1], ['contrast', 1.12]]], warm: ['Warm', [['sepia', .28], ['saturate', 1.25], ['brightness', 1.04]]], film: ['Film', [['sepia', .5], ['contrast', .92], ['brightness', 1.05]]], bright: ['Bright', [['brightness', 1.1], ['saturate', 1.3]]] };
  /* name, paper, ink, pattern colour */
  const FRAMES = {
    white: ['White', '#ffffff', '#171717'], black: ['Black', '#171717', '#ffffff'], cream: ['Cream', '#f4ecdc', '#3b2f1c'], pink: ['Pink', '#f6c9d4', '#5a2333'], blue: ['Blue', '#bcd6ee', '#1d3550'], green: ['Green', '#c4dcc0', '#24402a'], lilac: ['Lilac', '#d9cdf0', '#3a2563'], red: ['Red', '#b3261e', '#ffffff'],
    lock: ['LockInLah', '#f5efff', '#4d0f8f', '#dcc8f7'], fabric: ['Red fabric', '#a8231c', '#ffffff', '#8c1a14'], checks: ['Checks', '#ffffff', '#171717', '#f2a7b8'], dots: ['Dots', '#fbeecb', '#4a3a12', '#e2ad27'], stripes: ['Stripes', '#ffffff', '#7a1712', '#e8807a'], hearts: ['Hearts', '#fde3ea', '#7c1f3a', '#e8718f'], stars: ['Night sky', '#1d2a4d', '#ffffff', '#f5cf5b'], snow: ['Snow', '#1f5b46', '#ffffff', '#ffffff'], paper: ['Notebook', '#fcfbf5', '#22406b', '#b9d2ea'], reel: ['Film', '#171717', '#ffffff', '#ffffff']
  };
  const STYLES = { plain: 'Plain', round: 'Round', line: 'Outline', scrap: 'Scrapbook' };
  const LOGO = 'data:image/png;base64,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';
  const KEY = 'rq-booth', S = Object.assign({ layout: 'strip', shape: '', look: 'none', frame: 'white', style: 'plain', wait: 3, words: '', date: true, brand: true, poses: true, sound: true }, read());
  let phase = 'ready', shots = [], from = 'camera', stream = null, run = 0, ask = 0, err = '', busy = false, again = -1, guard = 0, printing = false, tab = 'layout', ideas = [], view = 'booth', taken = new Date(), kept = '', changed = false;

  function read() { try { const o = JSON.parse(localStorage.getItem(KEY)) || {}; if (!LAYOUTS[o.layout]) delete o.layout; if (!LOOKS[o.look]) delete o.look; if (!FRAMES[o.frame]) delete o.frame; if (!SHAPES[o.shape]) delete o.shape; if (!STYLES[o.style]) delete o.style; if (![3, 5, 10].includes(o.wait)) delete o.wait; o.words = String(o.words || '').slice(0, 30); return o; } catch { return {}; } }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  const need = () => LAYOUTS[S.layout][1], here = () => !!$('booth'), all = () => shots.filter(Boolean).length >= Math.min(need(), again >= 0 ? 1 : 9);
  /* a layout with more photos than were taken shows the first ones again until they are changed */
  const shotAt = i => { if (shots[i]) return shots[i]; const l = shots.filter(Boolean); return l.length ? l[i % l.length] : null; };
  const css = () => LOOKS[S.look][1].map(([n, v]) => `${n}(${v})`).join(' ') || 'none';

  /* ---------- camera ---------- */
  async function camera() {
    if (stream?.active) return true;
    const mine = ++ask; err = '';
    try {
      const got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      if (mine !== ask || !here()) { got.getTracks().forEach(t => t.stop()); return false; }
      stream = got; got.getVideoTracks()[0]?.addEventListener('ended', () => { if (stream !== got) return; const was = phase; off(); if (was === 'shooting') { run++; phase = all() ? 'done' : 'ready'; again = -1; } err = 'The camera stopped. Check that no other app is using it.'; draw(); });
      clearInterval(guard); guard = setInterval(() => { if (!here()) leave(); }, 700); // the page was left: turn the camera off
      return true;
    } catch (e) {
      if (mine !== ask) return false;
      err = /denied|NotAllowed/i.test(e?.name + e?.message) ? 'The camera is blocked. Allow it in the address bar, or use photos you already have.' : 'No camera could be started. You can use photos you already have.';
      return false;
    }
  }
  function off() { ask++; stream?.getTracks().forEach(t => t.stop()); stream = null; clearInterval(guard); }
  function leave() { run++; off(); if (typeof photoCopyStop === 'function') photoCopyStop(); if (phase === 'shooting') { phase = all() ? 'done' : 'ready'; again = -1; } }

  /* ---------- taking photos ---------- */
  /* the camera shows you like a mirror, but the photo is saved the right way round, so words on a shirt can be read.
     The whole picture is kept (at most 1400 px), and cut to the photo's place when it is drawn, so the layout can still be changed */
  function whole(src, sw, sh) {
    const c = document.createElement('canvas'), k = Math.min(1, 1400 / Math.max(sw, sh)); c.width = Math.max(1, Math.round(sw * k)); c.height = Math.max(1, Math.round(sh * k)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c;
  }
  function cut(shot, w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const k = Math.max(w / shot.width, h / shot.height), a = w / k, b = h / k;
    c.getContext('2d').drawImage(shot, (shot.width - a) / 2, (shot.height - b) / 2, a, b, 0, 0, w, h); return c;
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
      shots[i] = whole(v, v.videoWidth, v.videoHeight); count(i, ''); flash(); click(); small();
    }
    await sleep(450); if (mine !== run) return; if (only < 0) { taken = new Date(); kept = ''; tab = 'layout'; } changed = true; off(); phase = 'done'; again = -1; printing = true; draw(); printer();
  }
  function count(i, n) { const c = $('booth-count'), s = $('booth-step'); if (c) { c.textContent = n; if (n) { c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); } } if (s) s.textContent = again < 0 ? `Photo ${i + 1} of ${need()}` : `Retaking photo ${i + 1}`; const p = $('booth-pose'); if (p) p.textContent = S.poses ? ideas[i % ideas.length] : ''; }
  function flash() { const f = $('booth-flash'); if (!f) return; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  function stopIt() { run++; off(); phase = again >= 0 ? 'done' : 'ready'; if (again < 0) shots = []; again = -1; draw(); }

  async function pick(files, at = -1) {
    const list = [...files].filter(f => f.type.startsWith('image/')).slice(0, at < 0 ? need() : 1), got = [];
    for (const f of list) { const u = URL.createObjectURL(f); try { const im = new Image(); im.src = u; await im.decode(); got.push(whole(im, im.naturalWidth, im.naturalHeight)); } catch {} finally { URL.revokeObjectURL(u); } }
    if (!here()) return; if (!got.length) { err = 'Those pictures could not be opened. Try JPG or PNG.'; draw(); return; }
    err = ''; if (at >= 0) shots[at] = got[0]; else { shots = Array.from({ length: need() }, (_, i) => got[i % got.length]); from = 'files'; clear(); taken = new Date(); kept = ''; tab = 'layout'; }
    changed = true; off(); phase = 'done'; printing = true; draw();
  }

  /* ---------- the finished picture ---------- */
  const mul = (a, b) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o.push(a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0)); return o; };
  const STEP = {
    brightness: v => [v, 0, 0, 0, 0, v, 0, 0, 0, 0, v, 0], contrast: v => { const o = 127.5 * (1 - v); return [v, 0, 0, o, 0, v, 0, o, 0, 0, v, o]; },
    saturate: s => [.213 + .787 * s, .715 - .715 * s, .072 - .072 * s, 0, .213 - .213 * s, .715 + .285 * s, .072 - .072 * s, 0, .213 - .213 * s, .715 - .715 * s, .072 + .928 * s, 0],
    grayscale: v => { const g = 1 - v; return [.2126 + .7874 * g, .7152 - .7152 * g, .0722 - .0722 * g, 0, .2126 - .2126 * g, .7152 + .2848 * g, .0722 - .0722 * g, 0, .2126 - .2126 * g, .7152 - .7152 * g, .0722 + .9278 * g, 0]; },
    sepia: v => { const g = 1 - v; return [.393 + .607 * g, .769 - .769 * g, .189 - .189 * g, 0, .349 - .349 * g, .686 + .314 * g, .168 - .168 * g, 0, .272 - .272 * g, .534 - .534 * g, .131 + .869 * g, 0]; }
  };
  const done = new WeakMap(); // the cut and coloured copy of each photo, so changing the frame is instant
  function looked(shot, W, H) {
    const steps = LOOKS[S.look][1], key = S.look + W + 'x' + H, had = done.get(shot); if (had?.key === key) return had.c;
    const c = cut(shot, W, H), x = c.getContext('2d');
    if (steps.length) {
      const im = x.getImageData(0, 0, W, H), d = im.data, m = steps.map(([n, v]) => STEP[n](v)).reduce((a, b) => mul(b, a));
      for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; d[i] = m[0] * r + m[1] * g + m[2] * b + m[3]; d[i + 1] = m[4] * r + m[5] * g + m[6] * b + m[7]; d[i + 2] = m[8] * r + m[9] * g + m[10] * b + m[11]; }
      x.putImageData(im, 0, 0);
    }
    done.set(shot, { key, c }); return c;
  }
  /* ---------- the paper: one colour, or a pattern drawn from small shapes ---------- */
  const SHAPE = { heart: 'M50 90C8 60 4 34 18 20c12-11 27-5 32 9 5-14 20-20 32-9 14 14 10 40-32 70z', star: 'M50 6l13 29 31 4-23 22 6 32-27-16-27 16 6-32L6 39l31-4z', cap: 'M50 18L98 40 50 62 2 40zM24 56v20c10 11 42 11 52 0V56L50 68zM92 44h5v26h-5z', flake: 'M46 4h8v92h-8zM8 24l4-7 80 46-4 7zM88 17l4 7-80 46-4-7z' };
  function each(x, w, h, step, draw) { for (let j = 0, y = step / 2; y < h + step / 2; j++, y += step) for (let i = 0; i * step < w + step; i++) { x.save(); x.translate(i * step + (j % 2 ? step / 2 : 0), y); draw(x, i, j); x.restore(); } }
  const stamp = (k, size, turn = 0) => { const p = paths['~' + k] ||= new Path2D(SHAPE[k]); return (x, i, j) => { x.rotate(turn * ((i + j) % 3 - 1)); x.scale(size / 100, size / 100); x.translate(-50, -50); x.fill(p); }; };
  function paper(x, w, h, k) {
    const [, bg, , mark] = FRAMES[k]; x.fillStyle = bg; x.fillRect(0, 0, w, h); if (!mark) return; x.fillStyle = mark;
    if (k === 'checks') { const q = 24; for (let j = 0; j * q < h; j++) for (let i = j % 2; i * q < w; i += 2) x.fillRect(i * q, j * q, q, q); }
    else if (k === 'dots') { for (let j = 0; j * 24 < h; j++) for (let i = 0; i * 48 < w + 48; i++) { x.beginPath(); x.arc(i * 48 + (j % 2 ? 24 : 0), j * 24 + 12, 6, 0, 7); x.fill(); } }
    else if (k === 'reel') { for (let y = 18; y < h - 20; y += 44) for (const l of [13, w - 35]) { x.beginPath(); x.roundRect ? x.roundRect(l, y, 22, 26, 5) : x.rect(l, y, 22, 26); x.fill(); } }
    else if (k === 'stripes') { x.save(); x.rotate(-Math.PI / 4); const d = w + h; for (let a = -d; a < d; a += 44) x.fillRect(a, -d, 20, d * 3); x.restore(); }
    else if (k === 'paper') { for (let y = 30; y < h; y += 34) x.fillRect(0, y, w, 3); x.fillStyle = '#e59a9a'; x.fillRect(20, 0, 3, h); }
    else if (k === 'hearts') each(x, w, h, 52, stamp('heart', 25, .25));
    else if (k === 'stars') each(x, w, h, 58, (c, i, j) => stamp('star', (i * 7 + j * 5) % 3 ? 13 : 25, .3)(c, i, j));
    else if (k === 'snow') each(x, w, h, 60, (c, i, j) => stamp('flake', (i * 5 + j * 3) % 3 ? 17 : 30, .3)(c, i, j));
    else if (k === 'lock') each(x, w, h, 66, stamp('cap', 34, .2));
    else if (k === 'fabric') { x.globalAlpha = .35; for (let y = 0; y < h; y += 6) x.fillRect(0, y, w, 2); x.fillStyle = '#c8352b'; for (let i = 0; i < w; i += 6) x.fillRect(i, 0, 2, h); x.globalAlpha = 1; }
  }
  /* a small round sample of a frame for its button, drawn with the same code */
  const samples = {};
  function sample(k) { return samples[k] ||= (() => { const c = document.createElement('canvas'), z = k === 'reel' ? .8 : .5, n = 96 / z; c.width = c.height = 96; const x = c.getContext('2d'); x.scale(z, z); paper(x, n, n, k); return c.toDataURL('image/png'); })(); }
  const badge = new Image(); badge.onload = () => { if (here() && phase === 'done') fresh(); }; badge.src = LOGO;
  const type = () => getComputedStyle(document.body).fontFamily;
  /* the LockInLah logo and name, starting at x (or centred on it) */
  function brand(x, at, y, size, colour, centred) {
    x.save(); x.font = `700 ${Math.round(size * .66)}px ${type()}`; x.textBaseline = 'middle'; x.textAlign = 'left'; const gap = size * .28, word = x.measureText('LockInLah').width, w = size + gap + word, l = centred ? at - w / 2 : at;
    if (badge.complete && badge.naturalWidth) { x.save(); x.beginPath(); x.roundRect ? x.roundRect(l, y - size / 2, size, size, size * .24) : x.rect(l, y - size / 2, size, size); x.clip(); x.drawImage(badge, l, y - size / 2, size, size); x.restore(); }
    x.fillStyle = colour; x.fillText('LockInLah', l + size + gap, y + size * .03); x.restore(); return w;
  }
  const day = () => taken.toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' });
  function photo(x, i, [l, t, w, h]) {
    const shot = shotAt(i); if (!shot) return; const c = looked(shot, w, h), ink = FRAMES[S.frame][2]; x.save();
    if (S.style === 'round') { x.beginPath(); x.roundRect ? x.roundRect(l, t, w, h, Math.min(w, h) * .09) : x.rect(l, t, w, h); x.clip(); x.drawImage(c, l, t); }
    else if (S.style === 'scrap') {
      const b = Math.round(Math.min(w, h) * .03), k = .955; x.translate(l + w / 2, t + h / 2); x.rotate([-.022, .018, -.012, .024, -.018, .014][i % 6]); x.scale(k, k);
      x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 16; x.shadowOffsetY = 5; x.fillStyle = '#fff'; x.fillRect(-w / 2, -h / 2, w, h); x.shadowColor = 'transparent'; x.drawImage(c, 0, 0, w, h, -w / 2 + b, -h / 2 + b, w - b * 2, h - b * 2);
      x.rotate(i % 2 ? .05 : -.05); x.globalAlpha = .82; x.fillStyle = '#f3df9b'; x.fillRect(-w * .13, -h / 2 - 20, w * .26, 42);
    } else { x.drawImage(c, l, t); if (S.style === 'line') { x.strokeStyle = ink; x.lineWidth = 8; x.strokeRect(l + 4, t + 4, w - 8, h - 8); } }
    x.restore();
  }
  /* ---------- the collage ---------- */
  function oldFrame(x, cx, cy, rx, ry) {
    x.save(); x.translate(cx, cy);
    const g = x.createLinearGradient(-rx, -ry, rx, ry); g.addColorStop(0, '#5a4524'); g.addColorStop(.3, '#c9a35a'); g.addColorStop(.5, '#7a5f31'); g.addColorStop(.75, '#d8b86e'); g.addColorStop(1, '#4a381c');
    x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 30; x.shadowOffsetY = 12;
    x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, 7); x.fill(); x.shadowColor = 'transparent';
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 14) { x.beginPath(); x.ellipse(Math.cos(a) * rx * .93, Math.sin(a) * ry * .9, 22, 16, a, 0, 7); x.fillStyle = a % (Math.PI / 7) < .01 ? '#e6c98a' : '#8a6a35'; x.fill(); }
    x.fillStyle = '#3b2c15'; x.beginPath(); x.ellipse(0, 0, rx * .78, ry * .7, 0, 0, 7); x.fill();
    x.strokeStyle = '#e6c98a'; x.lineWidth = 6; x.beginPath(); x.ellipse(0, 0, rx * .74, ry * .66, 0, 0, 7); x.stroke();
    x.fillStyle = '#2a1f0f'; x.beginPath(); x.ellipse(0, 0, rx * .7, ry * .62, 0, 0, 7); x.fill(); x.restore();
  }
  /* sweets and a flower, drawn as simple shapes: [what, x, y, size, turn] */
  const TREATS = [['cookie', 300, 330, 120, -.3], ['flower', 850, 380, 150, .4], ['choc', 230, 940, 150, -.35], ['bar', 600, 520, 110, .5], ['berry', 860, 1280, 95, .3], ['box', 290, 1500, 150, -.15], ['cake', 760, 1600, 190, 0]];
  function treat(x, [k, cx, cy, s, r]) {
    x.save(); x.translate(cx, cy); x.rotate(r); x.scale(s / 100, s / 100); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 14; x.shadowOffsetY = 6;
    const dot = (a, b, rr, c) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, rr, 0, 7); x.fill(); };
    if (k === 'cookie') { for (const [a, b] of [[-14, 6], [18, -4]]) { dot(a, b, 38, '#c9894a'); x.shadowColor = 'transparent'; for (let i = 0; i < 6; i++) dot(a + Math.cos(i * 2.3) * 20, b + Math.sin(i * 1.7) * 20, 5, '#4a2a14'); } }
    else if (k === 'flower') { x.fillStyle = '#f08fb0'; for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * Math.PI / 3); x.beginPath(); x.ellipse(0, -30, 14, 34, 0, 0, 7); x.fill(); x.restore(); } x.shadowColor = 'transparent'; dot(0, 0, 10, '#f5d36b'); for (let i = 0; i < 6; i++) dot(Math.cos(i) * 16, Math.sin(i) * 16, 3, '#a3401f'); }
    else if (k === 'choc') { x.fillStyle = '#c9ccd1'; x.fillRect(-50, -40, 100, 80); x.shadowColor = 'transparent'; x.fillStyle = '#5a3220'; x.fillRect(-40, -32, 80, 64); x.strokeStyle = '#3a1e12'; x.lineWidth = 3; for (let i = -20; i <= 20; i += 20) { x.beginPath(); x.moveTo(i, -32); x.lineTo(i, 32); x.stroke(); } x.beginPath(); x.moveTo(-40, 0); x.lineTo(40, 0); x.stroke(); }
    else if (k === 'bar') { x.fillStyle = '#4a2a18'; x.fillRect(-50, -20, 100, 40); x.shadowColor = 'transparent'; for (let i = -36; i <= 36; i += 18) { x.fillStyle = '#c9965a'; x.beginPath(); x.ellipse(i, 0, 8, 13, .4, 0, 7); x.fill(); } }
    else if (k === 'berry') { x.fillStyle = '#d42b35'; x.beginPath(); x.moveTo(0, 45); x.bezierCurveTo(-45, 10, -35, -35, 0, -30); x.bezierCurveTo(35, -35, 45, 10, 0, 45); x.fill(); x.shadowColor = 'transparent'; x.fillStyle = '#3d1d12'; x.beginPath(); x.moveTo(0, 46); x.bezierCurveTo(-30, 20, -34, 0, -32, -4); x.lineTo(32, -4); x.bezierCurveTo(34, 0, 30, 20, 0, 46); x.fill(); x.fillStyle = '#3f8f3a'; x.beginPath(); x.moveTo(-20, -30); x.lineTo(0, -46); x.lineTo(20, -30); x.fill(); }
    else if (k === 'box') { x.fillStyle = '#c4161c'; x.beginPath(); x.moveTo(0, 46); x.bezierCurveTo(-60, 10, -50, -46, 0, -24); x.bezierCurveTo(50, -46, 60, 10, 0, 46); x.fill(); x.shadowColor = 'transparent'; x.fillStyle = '#3a1a10'; x.beginPath(); x.moveTo(0, 36); x.bezierCurveTo(-48, 8, -40, -36, 0, -16); x.bezierCurveTo(40, -36, 48, 8, 0, 36); x.fill(); for (const [a, b, c] of [[-18, -8, '#7a4a2a'], [14, -8, '#f2e6d0'], [-6, 14, '#5a3220'], [20, 12, '#7a4a2a']]) dot(a, b, 11, c); }
    else if (k === 'cake') { x.fillStyle = '#f6efe2'; x.beginPath(); x.ellipse(0, 20, 52, 18, 0, 0, 7); x.fill(); x.fillRect(-52, -14, 104, 34); x.shadowColor = 'transparent'; x.fillStyle = '#fffaf0'; x.beginPath(); x.ellipse(0, -14, 52, 18, 0, 0, 7); x.fill(); for (let i = 0; i < 7; i++) dot(Math.cos(i * .9) * 34, -14 + Math.sin(i * .9) * 10, 8, '#d42b35'); }
    x.restore();
  }
  function collage(c) {
    c.width = CW; c.height = CH; const x = c.getContext('2d'), ink = FRAMES[S.frame][2];
    paper(x, CW, CH, S.frame); oldFrame(x, 540, 920, 500, 330);
    CSTRIPS.forEach(([cx, cy, r], s) => {
      const sw = CS + CB * 2, sh = CS * 3 + CG * 2 + CB * 2; x.save(); x.translate(cx, cy); x.rotate(r);
      x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 24; x.shadowOffsetY = 10; x.fillStyle = '#fbfaf6'; x.fillRect(-sw / 2, -sh / 2, sw, sh); x.shadowColor = 'transparent';
      for (let i = 0; i < 3; i++) { const shot = shotAt(s * 3 + i), t = -sh / 2 + CB + i * (CS + CG); if (shot) x.drawImage(looked(shot, CS, CS), -CS / 2, t, CS, CS); else { x.fillStyle = '#e6e2d8'; x.fillRect(-CS / 2, t, CS, CS); } }
      x.restore();
    });
    TREATS.forEach(t => treat(x, t));
    const words = S.words.trim() || (S.date ? day() : '');
    if (words) { x.save(); x.font = `italic 700 46px ${type()}`; x.textAlign = 'right'; x.textBaseline = 'middle'; x.lineWidth = 8; x.strokeStyle = 'rgba(0,0,0,.35)'; x.strokeText(words, CW - 70, CH - 190); x.fillStyle = ink; x.fillText(words, CW - 70, CH - 190); x.restore(); }
    if (S.brand) brand(x, CW / 2, CH - 80, 54, ink, true);
  }
  let area = null; // size of the photo part last time, so stickers move with it when the layout changes
  function base(c) {
    if (S.layout === 'collage') { area = null; return collage(c); }
    const g = places(), [, bg, ink, mark] = FRAMES[S.frame], words = S.words.trim(), date = S.date ? day() : '', texts = !!(words || date), flat = g.w > 1300; // on a wide picture the words and the logo share one line
    if (area && marks.length && (area[0] !== g.w || area[1] !== g.h)) { const a = g.w / area[0], b = g.h / area[1]; for (const m of marks) { if (m.line) m.line = m.line.map(([x, y]) => [P + (x - P) * a, P + (y - P) * b]); else { m.x = P + (m.x - P) * a; m.y = P + (m.y - P) * b; } } } area = [g.w, g.h];
    const high = words && date ? 104 : 60, foot = g.side || !texts && !S.brand ? P : flat ? 60 + (texts ? high : 64) + (texts && !(words && date) ? 14 : 0) : 48 + (texts ? high : 0) + (S.brand ? 60 : 0) + (texts && S.brand ? 8 : 0);
    c.width = P * 2 + g.w + (g.side ? g.side + P : 0); c.height = P + g.h + foot; const x = c.getContext('2d'), W = c.width, H = c.height; paper(x, W, H, S.frame);
    g.cells.forEach((q, i) => photo(x, i, q));
    if (!texts && !S.brand) return;
    const plate = (l, t, w, h) => { if (mark && S.frame !== 'reel') { x.fillStyle = bg; x.beginPath(); x.roundRect ? x.roundRect(l, t, w, h, 14) : x.rect(l, t, w, h); x.fill(); } };
    /* the words and the date, one under the other */
    const lines = (at, y, room, align, max = 50) => {
      const big = words || date; let size = max; x.fillStyle = ink; x.textAlign = align; x.textBaseline = 'middle'; do x.font = `700 ${size}px ${type()}`; while (x.measureText(big).width > room && --size > 18);
      x.fillText(big, at, words && date ? y - 22 : y); if (words && date) { x.font = `500 30px ${type()}`; x.fillText(date, at, y + 28); }
    };
    if (g.side) {
      const l = P * 2 + g.w, mid = l + g.side / 2, y = P + g.h / 2; plate(l, P, g.side, g.h);
      if (texts) lines(mid, S.brand ? y - 60 : y, g.side - 60, 'center', 64); if (S.brand) brand(x, mid, texts ? y + 70 : y, 74, ink, true);
      x.strokeStyle = ink; x.lineWidth = 4; x.strokeRect(l + 14, P + 14, g.side - 28, g.h - 28); return;
    }
    const top = P + g.h; plate(P, top + 16, g.w, foot - 32);
    if (flat && texts && S.brand) { const y = top + foot / 2; x.font = `700 42px ${type()}`; const w = 64 * 1.28 + x.measureText('LockInLah').width; lines(P + 26, y, g.w - w - 90, 'left', 46); brand(x, P + g.w - w - 26, y, 64, ink, false); }
    else { const y = top + 24; if (texts) lines(W / 2, y + high / 2, g.w - 40, 'center'); if (S.brand) brand(x, W / 2, flat ? top + foot / 2 : y + (texts ? high + 8 : 0) + 30, 54, ink, true); }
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
    const { cells } = places(), [l, t, w, h] = cells[marks.filter(m => m.k).length % cells.length]; // the next sticker lands on the next photo
    sel = { k, x: l + w * (.35 + Math.random() * .3), y: t + h * .4, s: Math.max(2, w / 330), r: (Math.random() - .5) * .4 }; marks.push(sel); changed = true; redraw(); tools();
  }
  function drag(c) {
    c.addEventListener('touchstart', e => { const p = spot(c, e.touches[0]); if (tab === 'draw' || grip(c, p) || marks.some(m => inside(m, p))) e.preventDefault(); }, { passive: false }); // anywhere else the page still scrolls
    c.addEventListener('pointerdown', e => {
      if (e.button) return; const p = spot(c, e); try { c.setPointerCapture(e.pointerId); } catch {}
      if (tab === 'draw') { sel = null; const m = { line: [p], c: INKS[ink] }; marks.push(m); hold = { id: e.pointerId, m, how: 'draw' }; changed = true; }
      else if (grip(c, p)) hold = { id: e.pointerId, m: sel, how: 'turn' };
      else { const m = [...marks].reverse().find(q => inside(q, p)); sel = m || null; if (m) { marks.push(marks.splice(marks.indexOf(m), 1)[0]); hold = { id: e.pointerId, m, how: 'move', dx: m.x - p[0], dy: m.y - p[1] }; if (tab !== 'stickers') { tab = 'stickers'; side(); } } }
      redraw(); tools();
    });
    c.addEventListener('pointermove', e => {
      if (!hold || e.pointerId !== hold.id) { if (e.pointerType === 'mouse') { const p = spot(c, e); c.style.cursor = tab === 'draw' ? 'crosshair' : grip(c, p) ? 'nwse-resize' : marks.some(m => inside(m, p)) ? 'grab' : ''; } return; }
      const p = spot(c, e), m = hold.m; changed = true;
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
    changed = true;
    if (k === 'undo') { if (marks.pop() === sel) sel = null; } else if (k === 'wipe') clear();
    else if (sel) { if (k === 'remove') { marks.splice(marks.indexOf(sel), 1); sel = null; } else if (k === 'bigger') size(sel, sel.s * 1.2); else if (k === 'smaller') size(sel, sel.s / 1.2); else if (k === 'turn') sel.r += Math.PI / 12; }
    redraw(); tools();
  }
  function tools() { const n = marks.length; $('booth')?.querySelectorAll('[data-act]').forEach(b => { b.disabled = ['undo', 'wipe'].includes(b.dataset.act) ? !n : !sel; }); }

  /* ---------- saving and sharing ---------- */
  const file = async (two = false) => {
    let c = document.createElement('canvas'); paint(c);
    if (two) { const o = document.createElement('canvas'), g = 60; o.width = c.width * 2 + g * 3; o.height = c.height + g * 2; const x = o.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, o.width, o.height); x.drawImage(c, g, g); x.drawImage(c, g * 2 + c.width, g); x.strokeStyle = '#9a9a96'; x.lineWidth = 3; x.setLineDash([18, 14]); x.beginPath(); x.moveTo(o.width / 2, 0); x.lineTo(o.width / 2, o.height); x.stroke(); c = o; }
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .93)); if (!b) throw Error('no picture'); return new File([b], `lockinlah-photo-${taken.toLocaleDateString('en-CA')}${two ? '-two-copies' : ''}.jpg`, { type: 'image/jpeg' });
  };
  const down = f => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); };
  async function save(two) {
    try { const f = await file(two); down(f); if (two) { say('Saved. Print it and cut along the dotted line.'); return; } say(await store(f) ? 'Saved to your downloads and your library.' : 'Saved to your downloads. The library has no room on this device.'); } catch { say('The picture could not be made. Try again.'); }
  }

  /* ---------- library: finished pictures kept on this device, with the photos behind them, so they can be opened and changed again ---------- */
  const lib = { list: null, open: '', urls: [], db: null };
  const openLib = () => lib.db ||= new Promise((ok, no) => { const r = indexedDB.open('lockinlah-photo-booth', 1); r.onupgradeneeded = () => r.result.createObjectStore('pics', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => { lib.db = null; no(r.error); }; });
  const inLib = async (mode, work) => { const db = await openLib(); return new Promise((ok, no) => { const t = db.transaction('pics', mode), q = work(t.objectStore('pics')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }); };
  const blobOf = c => new Promise(r => c.toBlob(r, 'image/jpeg', .9));
  async function store(f) {
    try {
      const own = shots.map(c => c || null), id = kept || 'b' + Date.now(), { layout, look, frame, style, words, date, brand } = S;
      const row = { id, time: taken.getTime(), saved: Date.now(), w: pic.width, h: pic.height, pic: f, shots: await Promise.all(own.map(c => c ? blobOf(c) : null)), from, set: { layout, shape: shape(), look, frame, style, words, date, brand }, marks: JSON.parse(JSON.stringify(marks)) };
      await inLib('readwrite', s => s.put(row)); kept = id; changed = false; lib.list = null; void navigator.storage?.persist?.(); void count2(); return true;
    } catch { return false; }
  }
  async function pics() { if (!lib.list) lib.list = (await inLib('readonly', s => s.getAll())).sort((a, b) => b.saved - a.saved); return lib.list; }
  async function count2() { try { const n = (await pics()).length, e = $('booth-n'); if (e) e.textContent = n || ''; } catch {} }
  const url = b => { const u = URL.createObjectURL(b); lib.urls.push(u); return u; };
  const dayOf = r => new Date(r.time).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' });
  async function library() {
    const e = $('booth-lib'); if (!e) return; lib.urls.splice(0).forEach(u => URL.revokeObjectURL(u)); let list;
    try { list = await pics(); } catch { e.innerHTML = '<p class="cam-err" role="alert">The library could not be opened in this browser. A private window may block it.</p>'; return; }
    if (!$('booth-lib')) return; const one = list.find(r => r.id === lib.open);
    if (one) e.innerHTML = `<div class="bo-cols"><div class="bo-main"><div class="bo-result"><img src="${url(one.pic)}" alt="Photo booth picture from ${dayOf(one)}"></div></div><section class="card bo-side"><b>${esc(one.set.words || dayOf(one))}</b>${one.set.words ? `<span class="mut">${dayOf(one)}</span>` : ''}
        <div class="bo-go"><button type="button" class="btn" data-lib="get">Download</button>${canShare() ? '<button type="button" class="btn alt" data-lib="share">Share</button>' : ''}<button type="button" class="btn alt" data-lib="edit">Edit</button><button type="button" class="btn alt" data-lib="del">Delete</button></div><p class="bo-say" id="booth-say" role="status"></p></section></div>`;
    else e.innerHTML = list.length ? `<p class="mut bo-tip">${list.length} picture${list.length > 1 ? 's' : ''}, kept on this device only.</p><div class="bo-grid">${list.map(r => `<button type="button" class="bo-pic" data-lib="open" data-v="${r.id}" aria-label="Open picture from ${dayOf(r)}"><span><img src="${url(r.pic)}" alt="" loading="lazy" width="${r.w}" height="${r.h}"></span><small>${esc(r.set.words || dayOf(r))}</small></button>`).join('')}</div>`
      : '<div class="bo-none"><b>No pictures yet</b><p class="mut">Press Save picture in the booth and it is kept here.</p><button type="button" class="btn" data-lib="booth">Take photos</button></div>';
  }
  async function reopen(r) {
    const got = await Promise.all(r.shots.map(async b => { if (!b) return null; const m = await createImageBitmap(b), c = whole(m, m.width, m.height); m.close?.(); return c; }));
    shots = got; from = r.from; Object.assign(S, r.set); keep(); marks = JSON.parse(JSON.stringify(r.marks || [])); sel = null; area = null; taken = new Date(r.time); kept = r.id; changed = false; phase = 'done'; tab = 'frame'; view = 'booth'; lib.open = ''; draw();
  }
  async function libTap(k, v) {
    const r = lib.list?.find(x => x.id === lib.open), asFile = () => new File([r.pic], `lockinlah-photo-${new Date(r.time).toLocaleDateString('en-CA')}.jpg`, { type: 'image/jpeg' });
    if (k === 'booth') { view = 'booth'; draw(); } else if (k === 'open') { lib.open = v; draw(); scrollTo(0, 0); } else if (k === 'list') { lib.open = ''; draw(); }
    else if (!r) return; else if (k === 'get') { down(asFile()); say('Saved to your downloads.'); }
    else if (k === 'share') { try { await navigator.share({ files: [asFile()] }); } catch (e) { if (e?.name !== 'AbortError') say('Sharing did not work here. Use Download.'); } }
    else if (k === 'edit') leaveFirst(() => void reopen(r).catch(() => say('This picture could not be opened for editing.')));
    else if (k === 'del') window.showModal('Delete this picture?', 'It is removed from this device and cannot be brought back.', 'Delete', async () => { await inLib('readwrite', s => s.delete(r.id)); if (kept === r.id) { kept = ''; changed = true; } lib.list = null; lib.open = ''; draw(); }, true);
  }
  /* a finished picture that was not saved yet is never thrown away without asking */
  function leaveFirst(next) {
    if (phase !== 'done' || !changed) return next();
    window.showModal('Keep this picture?', 'It is not saved yet.', 'Save to library', async () => { try { await store(await file()); } catch {} next(); }, false, { label: 'Don’t keep', run: next });
  }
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
  /* a small drawing of a layout */
  function drawn(k, sh) { const g = places(k, sh), foot = g.side ? P : 130, w = P * 2 + g.w + (g.side ? g.side + P : 0), h = P + g.h + foot; return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><rect class="p" width="${w}" height="${h}" rx="16"/>${g.cells.map(([x, y, a, b]) => `<rect class="c" x="${x}" y="${y}" width="${a}" height="${b}" rx="10"/>`).join('')}${g.side ? `<path class="l" d="M${P * 3 + g.w} ${h / 2 - 40}h${g.side - P * 2}M${P * 4 + g.w} ${h / 2 + 50}h${g.side - P * 4}"/>` : `<path class="l" d="M${w * .3} ${h - 68}h${w * .4}"/>`}</svg>`; }
  const mini = () => `<div aria-hidden="true">${drawn(S.layout)}</div>`;
  const layouts = () => field('Layout', `<div class="bo-lays" role="group" aria-label="Layout">${Object.entries(LAYOUTS).map(([k, v]) => `<button type="button" data-bo="layout" data-v="${k}" aria-pressed="${k === S.layout}">${drawn(k)}<span>${v[0]}</span></button>`).join('')}</div>`) + field('Photo shape', seg('shape', Object.entries(SHAPES).map(([k, v]) => [k, v[0]]), shape()));
  const box = (k, label) => `<label class="bo-date"><input type="checkbox" data-on="${k}"${S[k] ? ' checked' : ''}> ${label}</label>`;
  const does = (list) => `<div class="bo-acts">${list.map(([k, t]) => `<button type="button" class="chip" data-act="${k}">${t}</button>`).join('')}</div>`;
  const looks = () => field('Photo look', seg('look', Object.entries(LOOKS).map(([k, v]) => [k, v[0]]), S.look));
  const TABS = {
    layout: ['Layout', () => layouts() + field('Photo style', seg('style', Object.entries(STYLES), S.style)) + field(need() > 1 ? 'Tap a photo to change it' : 'Tap the photo to change it', '<div class="bo-shots" id="booth-shots"></div>')],
    frame: ['Frame', () => field('Paper', `<div class="bo-frames" role="group" aria-label="Paper">${Object.entries(FRAMES).map(([k, f]) => `<button type="button" class="bo-frame" data-bo="frame" data-v="${k}" aria-pressed="${k === S.frame}" title="${f[0]}" aria-label="${f[0]}" style="background-image:url(${sample(k)})"></button>`).join('')}</div>`) + looks()
      + field('Words', `<input id="booth-words" type="text" maxlength="30" value="${esc(S.words)}" placeholder="Add a name or message" aria-label="Words on the picture" autocomplete="off">`) + `<div class="bo-two">${box('brand', 'LockInLah logo')}${box('date', 'Date')}</div>`],
    stickers: ['Stickers', () => `<div class="bo-sticks" role="group" aria-label="Stickers">${Object.keys(STICK).map(k => `<button type="button" data-bo="stick" data-v="${k}" title="${STICK[k][0]}" aria-label="Add ${STICK[k][0]}">${icon(k)}</button>`).join('')}</div><p class="bo-tip mut">Tap to add one, then drag it into place. Drag the round dot to resize and turn it.</p>${does([['bigger', 'Bigger'], ['smaller', 'Smaller'], ['turn', 'Turn'], ['remove', 'Remove'], ['wipe', 'Clear all']])}`],
    draw: ['Draw', () => `<div class="bo-frames" role="group" aria-label="Pen colour">${Object.entries(INKS).map(([k, c]) => `<button type="button" class="bo-frame" data-bo="ink" data-v="${k}" aria-pressed="${k === ink}" title="${k}" aria-label="${k} pen" style="--b:${c}"></button>`).join('')}</div><p class="bo-tip mut">Draw on the picture with your finger or mouse.</p>${does([['undo', 'Undo'], ['wipe', 'Clear all']])}`],
    friend: ['Friends', () => `<div class="bo-qr" id="booth-qr"></div><div class="bo-go">${canShare() ? '<button type="button" class="btn alt" data-bo="share">Share</button>' : ''}${canCopy() ? '<button type="button" class="btn alt" data-bo="copy">Copy picture</button>' : ''}<button type="button" class="btn alt" data-bo="two">Two to print</button></div>`]
  };
  function panel() {
    if (phase === 'shooting') return '<p class="bo-tip">Look at the camera and hold still when it reaches 1.</p><div class="bo-go"><button type="button" class="btn alt" data-bo="stop">Stop</button></div>';
    if (phase === 'ready') return `<div class="bo-go"><button type="button" class="btn" data-bo="start">Start</button><button type="button" class="btn alt" data-bo="files">Use my own photos</button></div>`
      + layouts() + looks() + field('Countdown', seg('wait', [[3, '3 s'], [5, '5 s'], [10, '10 s']], S.wait)) + `<div class="bo-two">${box('poses', 'Pose ideas')}${box('sound', 'Sounds')}</div>`;
    return `<div class="bo-go bo-keep"><button type="button" class="btn" data-bo="save">Save picture</button><button type="button" class="btn alt" data-bo="tab" data-v="friend" aria-pressed="${tab === 'friend'}">Friends</button><button type="button" class="btn alt" data-bo="new">New photos</button></div>`
      + `<div class="project-strip bo-seg" role="tablist" aria-label="Decorate">${Object.entries(TABS).filter(([k]) => k !== 'friend').map(([k, t]) => `<button type="button" class="chip${k === tab ? ' on' : ''}" role="tab" aria-selected="${k === tab}" data-bo="tab" data-v="${k}">${t[0]}</button>`).join('')}</div>` + TABS[tab][1]();
  }
  function side() {
    const e = $('booth-side'); if (!e) return; $('booth').dataset.tab = phase === 'done' ? tab : ''; if (typeof photoCopyStop === 'function') photoCopyStop();
    e.innerHTML = panel() + `<p class="bo-say" id="booth-say" role="status"></p>${err ? `<p class="cam-err" role="alert">${esc(err)}</p>` : ''}`; const shown = !!err; err = ''; small(); tools(); if (shown) e.querySelector('.cam-err')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    if (phase === 'done' && tab === 'friend') friendCode();
  }
  function draw() {
    const root = $('app'); if (!root) return; const n = need(); stale = true; if (phase !== 'done') tab = 'layout';
    root.innerHTML = `<div class="gm-page bo-page" id="booth" data-phase="${phase}" style="--r:${ratio()}">
      <header class="dashboard-head gm-head cam-head"><button type="button" class="backbtn" ${view === 'lib' && lib.open ? 'data-lib="list" title="Back to the library" aria-label="Back to the library"' : 'data-a="games" title="Back" aria-label="Back"'}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>Photo Booth</h2></header>
      ${phase === 'shooting' ? '' : `<div class="set-tabs" role="tablist" aria-label="Photo Booth">${[['booth', 'Booth', ''], ['lib', 'Library', lib.list?.length || '']].map(([k, t, n]) => `<button type="button" class="chip${view === k ? ' on' : ''}" role="tab" aria-selected="${view === k}" data-part="${k}">${t}${k === 'lib' ? ` <span id="booth-n">${n}</span>` : ''}</button>`).join('')}</div>`}
      ${view === 'lib' ? '<div id="booth-lib" class="bo-lib"></div></div>' : `<div class="bo-cols">
        <div class="bo-main">${phase === 'done' ? `<div class="bo-result${printing ? ' print' : ''}"><i class="bo-slot"></i><div class="bo-out"><canvas id="booth-canvas" tabindex="0" role="img" aria-label="Your finished picture"></canvas></div></div>` : `<div class="bo-stage">
          ${phase === 'shooting' ? `<video id="booth-video" playsinline muted style="filter:${css()}"></video><div class="bo-step" id="booth-step" role="status"></div><div class="bo-pose" id="booth-pose"></div><div class="bo-count" id="booth-count" aria-live="assertive"></div><div class="bo-flash" id="booth-flash"></div><div class="bo-shots bo-over" id="booth-shots"></div>`
            : `<div class="bo-hello"><div class="bo-mini" id="booth-mini">${mini()}</div><b>${ready()}</b><p>A countdown runs before each one. Your photos stay on this device.</p></div>`}
        </div>`}</div>
        <section class="card bo-side" id="booth-side"></section>
      </div><input type="file" id="booth-file" accept="image/*" multiple hidden></div>`}`;
    const page = $('booth'); page.addEventListener('click', tap); if (view === 'lib') { void library(); return; }
    if (!lib.list) void count2(); printing = false; side();
    const v = $('booth-video'); if (v && stream) { v.srcObject = stream; v.play().catch(() => {}); }
    const c = $('booth-canvas'); if (c) { paint(c, true); drag(c); }
    page.addEventListener('input', e => { if (e.target.id !== 'booth-words') return; S.words = e.target.value; keep(); changed = true; fresh(); });
    page.addEventListener('change', e => { const k = e.target.dataset?.on; if (!k) return; S[k] = e.target.checked; keep(); if (k === 'date' || k === 'brand') { changed = true; fresh(); } });
    let at = -1; $('booth-file').addEventListener('change', e => { void pick(e.target.files, at); e.target.value = ''; });
    page.openFiles = i => { at = i; const f = $('booth-file'); f.multiple = i < 0; f.click(); };
  }
  const ready = () => need() === 1 ? 'Ready for your photo?' : `Ready for ${need()} photos?`;
  const fresh = () => { stale = true; paint($('booth-canvas'), true); };
  /* small copies of the photos taken so far */
  function small() {
    const box = $('booth-shots'); if (!box) return; const real = phase === 'done';
    box.innerHTML = Array.from({ length: need() }, (_, i) => real ? `<button type="button" data-bo="again" data-v="${i}" aria-label="Change photo ${i + 1}"></button>` : '<span></span>').join('');
    const cells = places().cells; [...box.children].forEach((b, i) => { const shot = real ? shotAt(i) : shots[i]; if (!shot) return; const [, , w, h] = cells[i], c = document.createElement('canvas'); c.height = 120; c.width = Math.round(120 * w / h); c.getContext('2d').drawImage(real ? looked(shot, w, h) : cut(shot, c.width, 120), 0, 0, c.width, 120); b.append(c); });
  }
  function tap(e) {
    const go = e.target.closest('[data-part]'); if (go) { if (go.dataset.part !== view || lib.open) { view = go.dataset.part; lib.open = ''; draw(); $('booth').querySelector('[role=tab][aria-selected=true]')?.focus({ preventScroll: true }); } return; }
    const l = e.target.closest('[data-lib]'); if (l) { e.stopPropagation(); return void libTap(l.dataset.lib, l.dataset.v); }
    const a = e.target.closest('[data-act]'); if (a) return act(a.dataset.act); const b = e.target.closest('[data-bo]'); if (!b) return; const k = b.dataset.bo, v = b.dataset.v;
    if (k === 'start') void shoot(); else if (k === 'stop') stopIt(); else if (k === 'files') $('booth').openFiles(-1);
    else if (k === 'again') { if (from === 'files') $('booth').openFiles(+v); else void shoot(+v); }
    else if (k === 'new') leaveFirst(() => { phase = 'ready'; shots = []; kept = ''; changed = false; clear(); draw(); $('booth')?.querySelector('[data-bo="start"]')?.focus({ preventScroll: true }); });
    else if (k === 'save') void save(false); else if (k === 'two') void save(true); else if (k === 'share') void share(); else if (k === 'copy') void copy(); else if (k === 'code') friendCode();
    else if (k === 'stick') addSticker(v); else if (k === 'tab') { tab = v; if (v !== 'stickers') sel = null; redraw(); side(); $('booth-side').querySelector('[role=tab][aria-selected=true],[data-v=friend]')?.focus({ preventScroll: true }); }
    else if (k === 'ink') { ink = v; $('booth').querySelectorAll('[data-bo=ink]').forEach(o => o.setAttribute('aria-pressed', o === b)); }
    else {
      S[k] = k === 'wait' ? +v : v; if (k === 'layout') { S.shape = ''; if (v === 'collage' && S.frame === 'white') S.frame = 'fabric'; } keep(); $('booth').querySelectorAll(`[data-bo="${k}"]`).forEach(o => { const on = o === b; o.classList.toggle('on', on && k !== 'frame'); o.setAttribute('aria-pressed', on); });
      if (k === 'layout' || k === 'shape') { $('booth').style.setProperty('--r', ratio()); $('booth').querySelectorAll('[data-bo=shape]').forEach(o => { const on = o.dataset.v === shape(); o.classList.toggle('on', on); o.setAttribute('aria-pressed', on); }); }
      if (phase === 'done') { changed = true; fresh(); if (k !== 'frame' && k !== 'style') small(); }
      else if (k === 'layout' || k === 'shape') { $('booth-mini').innerHTML = `<div aria-hidden="true">${drawn(S.layout, shape())}</div>`; $('booth').querySelector('.bo-hello b').textContent = ready(); }
    }
  }
  window.photoBoothPage = () => { if (typeof setAppView === 'function') setAppView('booth'); if (phase === 'shooting') leave(); view = 'booth'; lib.open = ''; draw(); };
})();
