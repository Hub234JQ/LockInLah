/* LockInLah — Noema: a full-page AI guide with its own look, sound and voice. Original design: a folded-paper crystal. */
(function () {
  const B = () => window.aiBridge || {};
  const $ = s => document.querySelector('#noe ' + s);
  const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lerp = (a, b, k) => a + (b - a) * k;

  /* ---------- Saved on this device only ---------- */
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const CFG_KEY = 'rq-noema-settings';
  const chatKey = () => 'rq-noema-chat:' + (B().uid?.() || 'local');
  const CFG = Object.assign({ voice: true, sfx: true, hum: true, talk: false, rate: 1, voiceName: '' }, load(CFG_KEY, {}));
  const saveCfg = () => store(CFG_KEY, CFG);

  const S = { mode: 'idle', turn: 0, chat: [], key: '', rec: null, abort: null, tick: 0, woke: false, say: 0, drawer: '' };

  /* ---------- Sound: everything is made in the browser, no audio files ---------- */
  const A = { ctx: null, out: null, hum: null, noise: null };
  function audio() {
    if (!A.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { A.ctx = new AC(); } catch { return null; }
      const c = A.ctx, comp = c.createDynamicsCompressor(), delay = c.createDelay(1), fb = c.createGain(), wet = c.createGain();
      A.out = c.createGain(); A.out.gain.value = .5;
      delay.delayTime.value = .23; fb.gain.value = .34; wet.gain.value = .3;
      A.out.connect(comp); A.out.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(comp); comp.connect(c.destination);
      const len = c.sampleRate; A.noise = c.createBuffer(1, len, len);
      const d = A.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (A.ctx.state === 'suspended') A.ctx.resume().catch(() => {});
    return A.ctx;
  }
  /* a glass note: one tone plus a quick-fading higher one */
  function glass(freq, at = 0, vol = .16, long = 1.1) {
    const c = CFG.sfx && audio(); if (!c) return;
    const t = c.currentTime + at;
    for (const [mul, v, l] of [[1, vol, long], [2.76, vol * .35, long * .4], [5.4, vol * .12, long * .18]]) {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = freq * mul;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + l);
      o.connect(g); g.connect(A.out); o.start(t); o.stop(t + l + .05);
    }
  }
  function sweep(from, to, secs, vol = .12) {
    const c = CFG.sfx && audio(); if (!c) return;
    const t = c.currentTime, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    n.buffer = A.noise; n.loop = true; f.type = 'bandpass'; f.Q.value = 2.4;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + secs);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + secs * .4); g.gain.linearRampToValueAtTime(0, t + secs);
    n.connect(f); f.connect(g); g.connect(A.out); n.start(t); n.stop(t + secs + .05);
  }
  const SCALE = [293.66, 349.23, 440, 523.25, 587.33, 698.46, 880];
  const SFX = {
    wake() { sweep(180, 2600, 1.1, .1); [0, 2, 3, 5, 6].forEach((n, i) => glass(SCALE[n], .25 + i * .11, .13, 1.6)); },
    listen() { glass(SCALE[2], 0, .12, .5); glass(SCALE[4], .09, .12, .7); },
    send() { sweep(500, 3200, .38, .1); glass(SCALE[6], .02, .07, .4); },
    think() { glass(SCALE[Math.floor(Math.random() * SCALE.length)] * (Math.random() < .4 ? 2 : 1), 0, .035, .5); },
    answer() { sweep(2400, 260, .7, .09); [0, 2, 4, 6].forEach((n, i) => glass(SCALE[n], i * .035, .12, 2.2)); },
    card() { glass(SCALE[5] * 2, 0, .03, .3); },
    stop() { glass(SCALE[2], 0, .09, .35); glass(SCALE[0], .08, .09, .5); },
    error() { glass(196, 0, .13, .5); glass(174.6, .13, .13, .8); }
  };
  function humOn() {
    if (!CFG.hum || A.hum) return;
    const c = audio(); if (!c) return;
    const g = c.createGain(), f = c.createBiquadFilter(), lfo = c.createOscillator(), depth = c.createGain(), parts = [];
    f.type = 'lowpass'; f.frequency.value = 420; lfo.frequency.value = .07; depth.gain.value = 160; lfo.connect(depth); depth.connect(f.frequency);
    for (const [hz, v] of [[73.42, .5], [110.2, .32], [146.6, .22], [220.7, .1]]) {
      const o = c.createOscillator(), og = c.createGain(); o.type = 'triangle'; o.frequency.value = hz; og.gain.value = v;
      o.connect(og); og.connect(f); o.start(); parts.push(o);
    }
    lfo.start(); parts.push(lfo);
    g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(.09, c.currentTime + 3);
    f.connect(g); g.connect(A.ctx.destination);
    A.hum = { g, parts };
  }
  function humOff() {
    const h = A.hum; if (!h) return; A.hum = null;
    const t = A.ctx.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, .25);
    h.parts.forEach(o => { try { o.stop(t + 1.5); } catch {} });
  }

  /* ---------- Voice ---------- */
  const synth = window.speechSynthesis, canTalk = !!(synth && window.SpeechSynthesisUtterance);
  const voices = () => canTalk ? synth.getVoices().filter(v => /^en/i.test(v.lang)) : [];
  function pickVoice() {
    const all = voices();
    return all.find(v => v.name === CFG.voiceName)
      || all.find(v => /natural/i.test(v.name) && /female|sonia|libby|jenny|aria|luna/i.test(v.name))
      || all.find(v => /natural/i.test(v.name)) || all.find(v => /UK English Female|Samantha|Zira/i.test(v.name)) || all[0] || null;
  }
  const spoken = t => String(t).replace(/\x60\x60\x60[\s\S]*?\x60\x60\x60/g, ' The code is on the screen. ').replace(/https?:\/\/\S+/g, '')
    .replace(/^\s*[-*•]\s+/gm, '').replace(/[*_#>~\x60|]/g, ' ').replace(/([^.!?:])\n+/g, '$1. ').replace(/\s+/g, ' ').trim();
  function speak(text, turn) {
    if (!CFG.voice || !canTalk) return Promise.resolve();
    /* short pieces, because Chrome cuts off long ones */
    const parts = (spoken(text).match(/[^.!?]+[.!?]*\s*/g) || []).reduce((a, s) => {
      if (a.length && (a[a.length - 1] + s).length < 190) a[a.length - 1] += s; else a.push(s); return a;
    }, []);
    const voice = pickVoice();
    return parts.reduce((p, part) => p.then(() => new Promise(done => {
      if (turn !== S.turn || !part.trim()) return done();
      const u = new SpeechSynthesisUtterance(part), guard = setTimeout(done, 4000 + part.length * 130);
      if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-US';
      u.rate = CFG.rate; u.pitch = 1.04;
      u.onboundary = () => { V.kick = Math.min(1, V.kick + .55); };
      u.onend = u.onerror = () => { clearTimeout(guard); done(); };
      S.utter = u; synth.speak(u);
    })), Promise.resolve());
  }

  /* ---------- Picture ---------- */
  const COLORS = [[255, 122, 110], [186, 120, 255], [92, 235, 196]]; // coral, violet, mint
  const mix = k => { k = Math.max(0, Math.min(.9999, k)) * 2; const i = Math.floor(k), f = k - i; return COLORS[i].map((c, n) => Math.round(lerp(c, COLORS[i + 1][n], f))); };
  const FACES = (() => { // the 20 sides of an icosahedron; each one is folded up into a small peak
    const p = (1 + Math.sqrt(5)) / 2, n = Math.hypot(1, p);
    const v = [[-1, p, 0], [1, p, 0], [-1, -p, 0], [1, -p, 0], [0, -1, p], [0, 1, p], [0, -1, -p], [0, 1, -p], [p, 0, -1], [p, 0, 1], [-p, 0, -1], [-p, 0, 1]].map(a => a.map(x => x / n));
    return [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].map((f, i) => {
      const c = [0, 1, 2].map(k => (v[f[0]][k] + v[f[1]][k] + v[f[2]][k]) / 3), l = Math.hypot(...c);
      return { pts: f.map(j => v[j]), mid: c, dir: c.map(x => x / l), seed: i * 1.7 };
    });
  })();
  const V = { raf: 0, last: 0, t: 0, ry: 0, kick: 0, open: .1, peak: .3, spin: .25, glow: .5, wave: [], motes: [], slow: 0, scale: 1, gl: null, cv: null, x: null, w: 0, h: 0, burst: 0, px: 0, py: 0 };
  const LOOK = { // how each state looks: gap between pieces, height of the peaks, turning speed, brightness
    sleep: { open: 0, peak: .02, spin: .08, glow: .22 }, idle: { open: .04, peak: .34, spin: .22, glow: .5 },
    listen: { open: .16, peak: .75, spin: .4, glow: .8 }, think: { open: .95, peak: .2, spin: 1.15, glow: .75 },
    speak: { open: .1, peak: .5, spin: .3, glow: 1 }, error: { open: .3, peak: .08, spin: .05, glow: .25 }
  };

  const FRAG = `\n#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nuniform vec2 r;uniform float t,g,b;
  float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float m(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
  void main(){vec2 u=(gl_FragCoord.xy*2.-r)/min(r.x,r.y);float T=t*.05;
  vec2 q=vec2(m(u*.9+T),m(u*.9-T+4.));float f=m(u*vec2(.7,1.5)+q*1.8+vec2(T*.7,-T));
  float veil=smoothstep(.42,.86,f+q.x*.18);float d=length(u-vec2(0,.22));
  vec3 c=vec3(.028,.024,.075);
  c+=vec3(.34,.16,.62)*veil*.62;c+=vec3(.08,.5,.44)*smoothstep(.5,.95,q.y+f*.35)*.42;
  c+=vec3(.75,.24,.26)*smoothstep(.62,1.02,q.x+f*.3)*.5;
  c+=vec3(.42,.26,.6)*exp(-d*d*2.4)*(.18+g*.3);c+=vec3(1.,.72,.66)*exp(-d*3.)*b*.55;
  c*=1.-smoothstep(.9,2.4,length(u))*.65;c+=(h(gl_FragCoord.xy+t)-.5)*.018;gl_FragColor=vec4(c,1.);}`;
  function startGL(cv) {
    const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const vs = sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}'), fs = sh(gl.FRAGMENT_SHADER, FRAG); if (!vs || !fs) return null;
    const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    return { gl, cv, u: Object.fromEntries(['r', 't', 'g', 'b'].map(k => [k, gl.getUniformLocation(pr, k)])) };
  }
  function resize() {
    const root = document.getElementById('noe'); if (!root || !V.cv) return;
    const r = root.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.6) * V.scale;
    V.w = r.width; V.h = r.height;
    V.cv.width = Math.round(r.width * d); V.cv.height = Math.round(r.height * d); V.x.setTransform(d, 0, 0, d, 0, 0);
    if (V.gl) { const k = .5 * V.scale; V.gl.cv.width = Math.max(2, Math.round(r.width * k)); V.gl.cv.height = Math.max(2, Math.round(r.height * k)); V.gl.gl.viewport(0, 0, V.gl.cv.width, V.gl.cv.height); }
  }
  /* where the crystal sits: the empty space above the words */
  function place() {
    const spot = $('.noe-spot'), root = document.getElementById('noe'); if (!spot || !root) return;
    const a = spot.getBoundingClientRect(), b = root.getBoundingClientRect();
    V.tx = a.left - b.left + a.width / 2; V.ty = a.top - b.top + a.height / 2;
    V.tr = Math.max(34, Math.min(a.height * .27, a.width * .2, 128));
  }
  function burst(power = 1) {
    V.burst = Math.min(1.2, power); V.wave.push({ a: 0, r: Math.random() * 6 }, { a: -.16, r: Math.random() * 6 });
    for (const m of V.motes) { m.v = (1.2 + Math.random() * 2.6) * power; }
  }
  function frame(now) {
    const root = document.getElementById('noe');
    if (!root || root !== V.root || B().view?.() !== 'noema') { leave(); return; }
    V.raf = requestAnimationFrame(frame);
    const raw = Math.min(100, now - V.last || 16); V.last = now;
    /* if the device struggles, draw fewer pixels */
    V.slow = lerp(V.slow, raw, .04); if (V.slow > 30 && V.scale > .55 && V.t > 3) { V.scale *= .8; V.slow = 16; resize(); }
    const quiet = calm(), dt = raw / 1000 * (quiet ? .3 : 1); V.t += dt;
    const L = LOOK[S.mode === 'idle' && !S.woke ? 'sleep' : S.mode] || LOOK.idle, k = 1 - Math.pow(.02, raw / 1000);
    V.open = lerp(V.open, L.open, k); V.peak = lerp(V.peak, L.peak, k); V.spin = lerp(V.spin, L.spin, k); V.glow = lerp(V.glow, L.glow, k);
    V.kick *= Math.pow(.03, raw / 1000); V.burst *= Math.pow(.12, raw / 1000);
    const talk = S.mode === 'speak' ? .22 + .16 * Math.sin(V.t * 9) * Math.sin(V.t * 5.3) + V.kick * .5 : S.mode === 'listen' ? V.kick * .8 + .06 * Math.sin(V.t * 4) : 0;
    place();
    if (V.cx == null) { V.cx = V.tx; V.cy = V.ty; V.r = V.tr; }
    V.cx = lerp(V.cx, V.tx, k); V.cy = lerp(V.cy, V.ty, k); V.r = lerp(V.r, V.tr, k);
    V.ry += dt * V.spin;

    if (V.gl) { const { gl, u, cv } = V.gl; gl.uniform2f(u.r, cv.width, cv.height); gl.uniform1f(u.t, V.t); gl.uniform1f(u.g, V.glow + talk); gl.uniform1f(u.b, quiet ? 0 : V.burst); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    const x = V.x, { cx, cy, r: R } = V; x.clearRect(0, 0, V.w, V.h);
    const ay = V.ry + V.px * .35, ax = .42 + Math.sin(V.t * .31) * .18 + V.py * .25, cY = Math.cos(ay), sY = Math.sin(ay), cX = Math.cos(ax), sX = Math.sin(ax);
    const turn = p => { const X = p[0] * cY + p[2] * sY, Z = -p[0] * sY + p[2] * cY; return [X, p[1] * cX - Z * sX, p[1] * sX + Z * cX]; };
    const flat = p => { const d = 3.4 / (3.4 - p[2] * .8); return [cx + p[0] * R * d, cy - p[1] * R * d]; };
    x.globalCompositeOperation = 'lighter';

    /* two long ribbons that drift round the crystal */
    for (let i = 0; i < 2; i++) for (let s = 0; s < 3; s++) {
      x.beginPath();
      for (let a = 0; a <= 72; a++) {
        const q = a / 72 * Math.PI * 2, w = 2.25 + i * .5 + s * .05 + Math.sin(q * 3 + V.t * (.5 + i * .2)) * (.16 + talk * .5);
        const p = turn([Math.cos(q + V.t * .1) * w, Math.sin(q * 2 + V.t * .23 + i * 2) * .55 + Math.sin(q + i * 1.6) * .8, Math.sin(q + V.t * .1) * w * .55]), f = flat(p);
        a ? x.lineTo(f[0], f[1]) : x.moveTo(f[0], f[1]);
      }
      const c = mix((Math.sin(V.t * .2 + i * 2.4) + 1) / 2); x.strokeStyle = `rgba(${c},${(.1 + V.glow * .16) / (s + 1)})`; x.lineWidth = 1 + s * 1.6; x.stroke();
    }

    /* light behind it */
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, R * (2.1 + talk)), ga = .16 + V.glow * .26 + talk * .3 + V.burst * .4;
    g.addColorStop(0, `rgba(255,214,204,${Math.min(.95, ga)})`); g.addColorStop(.28, `rgba(196,120,255,${ga * .5})`); g.addColorStop(1, 'rgba(60,200,190,0)');
    x.fillStyle = g; x.fillRect(cx - R * 3, cy - R * 3, R * 6, R * 6);

    /* drifting specks; while thinking, near ones join up like a thought forming */
    const near = [];
    for (const m of V.motes) {
      m.v = lerp(m.v, S.mode === 'think' ? -.28 : .05, .02 + (quiet ? .2 : 0)); m.d += m.v * dt; m.a += dt * m.s * (S.mode === 'think' ? 3 : 1);
      if (m.d > 5.5) m.d = 1.3 + Math.random(); if (m.d < 1.25) m.d = 3 + Math.random() * 2.2;
      const f = flat(turn([Math.cos(m.a) * m.d, m.y * m.d * .6, Math.sin(m.a) * m.d * .6])), c = mix(m.c), tw = .35 + .35 * Math.sin(V.t * 2 + m.c * 40);
      x.fillStyle = `rgba(${c},${tw * (.4 + V.glow * .6)})`; x.beginPath(); x.moveTo(f[0], f[1] - m.z * 1.7); x.lineTo(f[0] + m.z, f[1]); x.lineTo(f[0], f[1] + m.z * 1.7); x.lineTo(f[0] - m.z, f[1]); x.fill();
      if (V.open > .4 && near.length < 40 && m.d < 3.4) near.push([f, c]);
    }
    if (near.length) { x.lineWidth = .8; for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) {
      const d = Math.hypot(near[i][0][0] - near[j][0][0], near[i][0][1] - near[j][0][1]) / R; if (d > .85) continue;
      x.strokeStyle = `rgba(${near[i][1]},${(1 - d / .85) * .42 * V.open})`; x.beginPath(); x.moveTo(...near[i][0]); x.lineTo(...near[j][0]); x.stroke(); } }

    /* a five-sided ripple when it wakes or answers */
    V.wave = V.wave.filter(w => (w.a += dt * .85) < 1);
    for (const w of V.wave) { if (w.a < 0) continue; x.beginPath(); for (let i = 0; i <= 5; i++) { const q = w.r + w.a * .8 + i / 5 * Math.PI * 2, d = R * (1 + w.a * 5.5); x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(q) * d, cy + Math.sin(q) * d); } x.strokeStyle = `rgba(255,190,176,${(1 - w.a) * .5})`; x.lineWidth = 2 + (1 - w.a) * 3; x.stroke(); }
    x.globalCompositeOperation = 'source-over';

    /* the crystal: 20 folded pieces, 3 small sides each, drawn back to front */
    const tris = [], size = .82 + talk * .16 + V.burst * .14;
    for (const f of FACES) {
      const off = V.open * (.75 + .4 * Math.sin(V.t * 1.7 + f.seed)), tilt = V.open * (V.t * .9 + f.seed), hi = 1 + V.peak * (1 + .35 * Math.sin(V.t * 1.3 + f.seed)) + talk * (.8 + .8 * Math.sin(V.t * 11 + f.seed * 3));
      const c = Math.cos(tilt), s = Math.sin(tilt), shrink = 1 - V.open * .42;
      const mv = p => { const q = p.map((v, i) => (v - f.mid[i]) * shrink), a = q[0] * c - q[1] * s, b = q[0] * s + q[1] * c; return turn([a + f.mid[0] + f.dir[0] * off, b + f.mid[1] + f.dir[1] * off, q[2] + f.mid[2] + f.dir[2] * off].map(v => v * size)); };
      const P = f.pts.map(mv), top = mv(f.mid.map((v, i) => v + f.dir[i] * (hi - 1) * .62));
      for (let i = 0; i < 3; i++) tris.push([P[i], P[(i + 1) % 3], top]);
    }
    tris.sort((a, b) => (a[0][2] + a[1][2] + a[2][2]) - (b[0][2] + b[1][2] + b[2][2]));
    x.lineJoin = 'round';
    for (const [a, b, c] of tris) {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l);
      const lit = Math.max(0, n[0] * -.45 + n[1] * .62 + n[2] * .64), front = n[2] > 0, col = mix((a[1] + b[1] + c[1]) / 3 * .42 + .5 + n[0] * .22);
      const A1 = flat(a), B1 = flat(b), C1 = flat(c), sh = (.24 + lit * .95) * (.62 + V.glow * .5);
      x.beginPath(); x.moveTo(...A1); x.lineTo(...B1); x.lineTo(...C1); x.closePath();
      x.fillStyle = `rgba(${col.map(q => Math.min(255, Math.round(q * sh + lit * lit * 46)))},${front ? .8 : .3})`; x.fill();
      x.strokeStyle = `rgba(255,236,230,${front ? .2 + lit * .45 : .07})`; x.lineWidth = .9; x.stroke();
    }
  }

  /* ---------- Page ---------- */
  function css() {
    if (document.getElementById('noe-css')) return;
    const st = document.createElement('style'); st.id = 'noe-css';
    st.textContent = `
body.noe-on #chatfab,body.noe-on #menufab,body.noe-on #fabmenu,body.noe-on #calcfab,body.noe-on #musicfab{display:none!important}
body.noe-on #app{max-width:1600px!important}
#noe{position:relative;height:calc(100dvh - 48px);min-height:460px;border-radius:22px;overflow:hidden;isolation:isolate;color:#f4efff;background:radial-gradient(120% 90% at 50% 30%,#2b1b54,#0b0918 70%);display:grid;grid-template-rows:auto minmax(120px,1fr) auto auto;font-size:15px}
#noe:fullscreen{border-radius:0;height:100dvh}
#noe canvas{position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}
#noe button,#noe textarea,#noe select{font:inherit;color:inherit}
#noe button:focus-visible,#noe textarea:focus-visible,#noe select:focus-visible{outline:2px solid #5cebc4;outline-offset:2px}
.noe-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px}
.noe-name{display:flex;align-items:baseline;gap:10px;min-width:0}.noe-name b{font-size:19px;letter-spacing:.02em}
.noe-state{color:#c9bfe6;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.noe-btns{display:flex;gap:6px}
.noe-ic{width:40px;height:40px;display:inline-grid;place-items:center;border-radius:12px;border:1px solid #ffffff26;background:#140f2a8c;cursor:pointer;font-size:16px;padding:0;transition:background .2s,border-color .2s}
.noe-ic:hover,.noe-chip:hover{background:#ffffff1f;border-color:#ffffff59}.noe-ic[aria-pressed=true]{border-color:#5cebc4;color:#5cebc4}.noe-ic svg{display:block}
.noe-spot{background:none;border:0;cursor:pointer;width:min(100%,420px);justify-self:center;border-radius:40px;padding:0}
.noe-spot,.noe-spot:hover,.noe-spot:active{background:none!important;box-shadow:none!important;transform:none!important;border:0!important;filter:none!important}
.noe-words{width:min(100% - 32px,720px);justify-self:center;max-height:38dvh;overflow:auto;text-align:center;padding:4px 6px 12px;scrollbar-width:thin;scrollbar-color:#ffffff40 transparent}
.noe-you{margin:0 0 8px;color:#c9bfe6;font-size:13.5px}
.noe-say{font-size:clamp(17px,2vw,21px);line-height:1.5;text-wrap:pretty}.noe-say p{margin:0 0 8px}.noe-say pre{text-align:left;font-size:13.5px;background:#0a0718cc;border:1px solid #ffffff26;border-radius:12px;padding:12px;overflow:auto}.noe-say code{background:#ffffff1f;border-radius:5px;padding:1px 5px;color:inherit}.noe-say ul,.noe-say ol{text-align:left;display:inline-block;margin:4px 0;padding-left:22px}
.noe-w{opacity:0;animation:noe-w .45s ease forwards}@keyframes noe-w{from{opacity:0;filter:blur(6px);transform:translateY(5px)}to{opacity:1;filter:none;transform:none}}
.noe-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:8px;margin-top:10px;text-align:left}
.noe-card{position:relative;padding:11px 13px 11px 16px;border-radius:4px 16px 16px 16px;background:#140f2ab8;border:1px solid #ffffff29;font-size:14px;line-height:1.42;opacity:0;animation:noe-c .6s cubic-bezier(.2,1.2,.4,1) forwards}
.noe-card::before{content:"";position:absolute;left:-1px;top:-1px;width:26px;height:3px;background:linear-gradient(90deg,#ff7a6e,#ba78ff)}
.noe-card p{margin:0}.noe-end{margin-top:12px;font-size:15px;color:#ddd3f5}
@keyframes noe-c{from{opacity:0;transform:translateY(22px) rotateX(-50deg) scale(.9)}to{opacity:1;transform:none}}
.noe-foot{padding:0 16px 16px;display:grid;gap:9px;justify-items:center}
.noe-ideas{display:flex;flex-wrap:wrap;gap:7px;justify-content:center}
.noe-chip{border:1px solid #ffffff2e;background:#140f2a8c;border-radius:12px;padding:8px 13px;min-height:38px;cursor:pointer;font-size:13.5px!important;transition:background .2s,border-color .2s}
.noe-bar{width:min(100%,720px);display:flex;align-items:flex-end;gap:8px;padding:7px;border-radius:18px;background:#0d0a1fd9;border:1px solid #ffffff33}
.noe-bar:focus-within{border-color:#ba78ff}
.noe-bar textarea{flex:1;min-width:0;resize:none;border:0;background:none;padding:9px 6px;max-height:120px;line-height:1.4;font-size:16px!important;outline:0!important;min-height:0;box-shadow:none}.noe-bar textarea::placeholder{color:#a99fc8}
.noe-send{background:linear-gradient(135deg,#ff8a7c,#c58bff)!important;color:#160b2c!important;border:0}.noe-send:hover{filter:brightness(1.12)}
.noe-mic.on{border-color:#ff8a7c;color:#ff8a7c;animation:noe-m 1.2s infinite}@keyframes noe-m{50%{box-shadow:0 0 0 6px #ff8a7c33}}
.noe-draw{position:absolute;inset:0 0 0 auto;width:min(100%,360px);z-index:3;background:#0f0b22f5;border-left:1px solid #ffffff2b;padding:16px;overflow:auto;display:grid;gap:12px;align-content:start;animation:noe-d .28s ease}
.noe-draw[hidden]{display:none}@keyframes noe-d{from{transform:translateX(40px);opacity:0}}
.noe-draw header{display:flex;justify-content:space-between;align-items:center}.noe-draw h3{margin:0;font-size:17px;color:inherit}
.noe-opt{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:44px;border-bottom:1px solid #ffffff1a;padding-bottom:8px}.noe-opt small{display:block;color:#b8add8;font-size:12.5px}
.noe-opt select{max-width:180px;min-width:0;background:#1a1436;border:1px solid #ffffff33;border-radius:10px;padding:8px}
.noe-sw{flex:none;width:46px;height:26px;border-radius:13px;border:1px solid #ffffff40;background:#ffffff14;position:relative;cursor:pointer;padding:0}.noe-sw i{position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:9px;background:#cfc6e8;transition:.2s}.noe-sw[aria-checked=true]{background:#5cebc4;border-color:#5cebc4}.noe-sw[aria-checked=true] i{left:23px;background:#0f0b22}
.noe-log{display:grid;gap:10px}.noe-log div{padding:9px 12px;border-radius:12px;background:#ffffff12;font-size:14px;line-height:1.45;overflow-wrap:anywhere}.noe-log .me{background:#ba78ff2e;margin-left:28px}.noe-log pre{overflow:auto;font-size:12.5px}.noe-log p{margin:0 0 6px}
@media(max-width:900px){#noe{height:calc(100dvh - 104px)}}
@media(max-width:640px){#noe [data-noe=full]{display:none}#noe{border-radius:16px;min-height:420px}.noe-top{padding:10px 10px 4px 14px}.noe-foot{padding:0 10px 10px}.noe-words{width:calc(100% - 20px);max-height:44dvh}.noe-ideas .noe-chip:nth-child(n+3){display:none}.noe-cards{grid-template-columns:1fr}}
@media(max-height:560px){#noe{min-height:340px}.noe-ideas{display:none}}
@media(prefers-reduced-motion:reduce){.noe-w,.noe-card{animation-duration:.01s;animation-delay:0s!important}.noe-mic.on,.noe-draw{animation:none}}`;
    document.head.append(st);
  }
  const I = {
    log: '<path d="M4 6h16M4 12h16M4 18h10"/>', set: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    send: '<path d="M12 19V5M6 11l6-6 6 6"/>', stop: '<rect x="7" y="7" width="10" height="10" rx="1.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', new: '<path d="M12 5v14M5 12h14"/>',
    loud: '<path d="M4 10v4h4l5 4V6L8 10zM17 9a4 4 0 0 1 0 6"/>', mute: '<path d="M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4"/>'
  };
  const icon = k => `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
  const btn = (act, ic, label, extra = '') => `<button type="button" class="noe-ic ${extra}" data-noe="${act}" title="${label}" aria-label="${label}">${icon(ic)}</button>`;
  const IDEAS = ['What should I study next?', 'Explain overfitting simply', 'Quiz me with one question', 'Make me a 25-minute study plan'];

  const STATE_TXT = { idle: 'Ready', listen: 'Listening…', think: 'Thinking…', speak: 'Speaking', error: 'Something went wrong' };
  /* the round button stops a reply, unless a new question is already typed */
  function sendIcon() {
    const go = $('.noe-send'), busy = S.mode === 'think' || (S.mode === 'speak' && !$('textarea').value.trim()), label = busy ? 'Stop' : 'Send';
    if (!go || go.title === label) return;
    go.innerHTML = icon(busy ? 'stop' : 'send'); go.dataset.noe = busy ? 'stop' : 'send'; go.title = label; go.setAttribute('aria-label', label);
  }
  function setMode(m, txt) {
    S.mode = m; const s = $('.noe-state'); if (s) s.textContent = txt || (m === 'idle' ? (B().ready?.() ? 'Ready · ' + B().name() : 'No AI connected') : STATE_TXT[m]);
    const mic = $('.noe-mic'); if (mic) { mic.classList.toggle('on', m === 'listen'); mic.setAttribute('aria-pressed', m === 'listen'); }
    sendIcon(); clearInterval(S.tick);
    if (m === 'think') { const t0 = Date.now(); let n = 0; S.tick = setInterval(() => { if (n++ % 2 === 0) SFX.think(); const e = $('.noe-state'); if (e && n % 4 === 0) e.textContent = `Thinking… ${Math.round((Date.now() - t0) / 1000)}s`; }, 250); }
  }
  /* words appear one after another, in the order they are read */
  function reveal(box) {
    let n = 0; const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), list = []; while (w.nextNode()) if (!w.currentNode.parentElement.closest('pre')) list.push(w.currentNode);
    for (const t of list) { const f = document.createDocumentFragment(); for (const p of t.data.split(/(\s+)/)) { if (!p.trim()) { f.append(p); continue; } const s = document.createElement('span'); s.className = 'noe-w'; s.style.animationDelay = Math.min(n++ * 38, 3200) + 'ms'; s.textContent = p; f.append(s); } t.replaceWith(f); }
    return Math.min(n * 38, 3200);
  }
  function showAnswer(q, text, plain) {
    const box = $('.noe-words'); if (!box) return;
    /* a few short points become cards; code and long lists stay as normal text */
    const dot = /^\s*[-*•]\s+(?=\S)/, lines = String(text).split('\n'), at = lines.flatMap((l, i) => dot.test(l) ? [i] : []), from = at[0], to = at.at(-1) + 1, mid = lines.slice(from, to).filter(l => l.trim());
    const cards = !plain && at.length > 1 && at.length < 7 && mid.every(l => dot.test(l) && l.length < 190) && !text.includes('\x60\x60\x60'), md = B().md || esc;
    const body = cards ? lines.slice(0, from).join('\n').trim() : text, end = cards ? lines.slice(to).join('\n').trim() : '';
    box.innerHTML = `${q ? `<p class="noe-you">${esc(q)}</p>` : ''}<div class="noe-say">${md(body)}</div>${cards ? `<div class="noe-cards">${mid.map(p => `<div class="noe-card">${md(p.replace(dot, ''))}</div>`).join('')}</div>` : ''}${end ? `<div class="noe-say noe-end">${md(end)}</div>` : ''}`;
    const wait = Math.max(...[...box.querySelectorAll('.noe-say')].map(reveal));
    box.querySelectorAll('.noe-card').forEach((c, i) => { const d = Math.min(wait, 900) + i * 170; c.style.animationDelay = d + 'ms'; if (!calm()) setTimeout(() => { if (c.isConnected) SFX.card(); }, d); });
    box.scrollTop = 0;
  }

  /* ---------- Asking ---------- */
  function prompt(q) {
    const b = B(), d = new Date(), has = r => r.test(q);
    const notes = has(/\b(notes?|remind\w*|due|today|tomorrow|plan|next|deadline|test|exam|todo|to-do)\b/i) ? b.notes?.() : '', res = has(/\b(wrong|mistakes?|results?|scores?|weak\w*|progress|study next|revis\w*|quiz me|plan)\b/i) ? b.results?.() : '';
    return 'You are Noema, the calm and precise AI guide inside LockInLah, a study site for polytechnic students. You are your own original character, not one from any show, game or book. '
      + 'Give the answer first, in plain words. Stay under 90 words unless asked for more, because your reply is read aloud. When steps or key points help, add 2 to 4 short lines that start with "- ". Understand typos and Singlish. If you are not sure, say so.\n'
      + `Now: ${d.toLocaleString('en-SG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' })}. Current project: ${b.project?.() || 'none'}.`
      + (notes ? '\nTheir pending notes:\n' + notes : '') + (res ? '\nTheir quiz results:\n' + res : '');
  }
  async function askNoema(q) {
    q = String(q || '').trim(); if (!q) return;
    if (!B().ready?.()) { needAI(); return; }
    halt(); const turn = ++S.turn; wake(true);
    S.abort = new AbortController();
    S.chat.push({ role: 'user', content: q.slice(0, 6000) });
    const past = S.chat.filter(m => !m.err).slice(-9); while (past[0]?.role === 'assistant') past.shift();
    const msgs = past.map((m, i) => ({ role: m.role, content: (i ? '' : prompt(q) + '\n\nThe student says: ') + (i < past.length - 1 ? m.content.slice(0, 700) : m.content) }));
    SFX.send(); burst(.45); $('.noe-ideas')?.replaceChildren();
    const box = $('.noe-words'); if (box) box.innerHTML = `<p class="noe-you">${esc(q)}</p>`;
    setMode('think');
    let text;
    try { text = String((await B().ask(msgs, { signal: S.abort.signal })).text || '').trim(); if (!text) throw { detail: 'The AI sent an empty reply. Try again.' }; }
    catch (e) {
      if (turn !== S.turn) return;
      S.chat.pop(); SFX.error(); setMode('error'); showAnswer(q, B().err?.(e) || 'Could not get a reply. Try again.', true);
      const inp = $('textarea'); if (inp && !inp.value) { inp.value = q; grow(inp); }
      return;
    }
    if (turn !== S.turn) return;
    S.chat.push({ role: 'assistant', content: text }); S.chat = S.chat.slice(-40); store(S.key, S.chat); drawLog();
    SFX.answer(); burst(1); showAnswer(q, text); setMode('speak', CFG.voice && canTalk ? 'Speaking' : 'Answering');
    if (CFG.voice && canTalk) await speak(text, turn); else await new Promise(r => setTimeout(r, Math.min(3400, text.length * 9)));
    if (turn !== S.turn || !document.getElementById('noe')) return;
    setMode('idle'); if (CFG.talk && CFG.voice) listen();
  }
  function halt() { // stop whatever is going on, quietly
    S.turn++; S.abort?.abort(); S.abort = null; const r = S.rec; S.rec = null; try { r?.abort(); } catch {}
    if (canTalk && S.utter) { S.utter = null; synth.cancel(); } clearInterval(S.tick);
  }
  function stop() { if (S.mode === 'think' && S.chat.at(-1)?.role === 'user') S.chat.pop(); halt(); SFX.stop(); setMode('idle'); }
  function needAI() {
    SFX.error(); const box = $('.noe-words'); if (!box) return;
    box.innerHTML = '<div class="noe-say"><p>I need an AI to think with. Connect a free one, or use LM Studio on your laptop.</p></div><button type="button" class="noe-chip" data-noe="setup">Set up AI</button>'; setMode('idle');
  }
  const HEAR = { 'not-allowed': 'The microphone is blocked. Allow it in the browser’s site settings, then try again.', 'audio-capture': 'No microphone was found.', network: 'The browser’s speech service could not connect. Type your question instead.', 'no-speech': '' };
  function listen() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { SFX.error(); showAnswer('', 'This browser cannot listen. Use Chrome or Edge, or type your question.', true); return; }
    if (!B().ready?.()) { needAI(); return; }
    halt(); wake(true); const turn = S.turn, rec = new SR(); S.rec = rec;
    rec.lang = navigator.language || 'en-US'; rec.interimResults = true; let heard = '', bad = null;
    const on = () => S.rec === rec && turn === S.turn, inp = $('textarea');
    rec.onspeechstart = () => { V.kick = 1; };
    rec.onresult = e => { if (!on()) return; heard = Array.from(e.results).map(r => r[0].transcript).join(' ').replace(/\s+/g, ' ').trim(); V.kick = 1; if (inp) { inp.value = heard; grow(inp); } };
    rec.onerror = e => { bad = HEAR[e.error] ?? 'Listening stopped. Try again, or type your question.'; };
    rec.onend = () => {
      if (!on()) return; S.rec = null;
      if (heard) { if (inp) { inp.value = ''; grow(inp); } askNoema(heard); return; }
      if (bad) { SFX.error(); showAnswer('', bad, true); } else SFX.stop(); setMode('idle');
    };
    SFX.listen(); setMode('listen');
    try { rec.start(); } catch { S.rec = null; setMode('idle'); }
  }
  function wake(quiet) {
    humOn(); if (S.woke) return; S.woke = true; burst(quiet ? .6 : 1); if (!quiet) SFX.wake(); setMode('idle');
  }

  /* ---------- Panels and buttons ---------- */
  function drawLog() { const l = $('.noe-log'); if (l) l.innerHTML = S.chat.length ? S.chat.map(m => `<div class="${m.role === 'user' ? 'me' : ''}">${m.role === 'user' ? esc(m.content) : (B().md || esc)(m.content)}</div>`).join('') : '<p>Nothing yet. Your chats stay on this device.</p>'; }
  const sw = (k, name, sub) => `<div class="noe-opt"><span>${name}<small>${sub}</small></span><button type="button" class="noe-sw" role="switch" aria-checked="${!!CFG[k]}" aria-label="${name}" data-noe="sw" data-k="${k}"><i></i></button></div>`;
  function openDrawer(which) {
    const d = $('.noe-draw'); S.drawer = S.drawer === which ? '' : which; d.hidden = !S.drawer; if (d.hidden) return;
    const mine = pickVoice()?.name, vs = voices();
    d.innerHTML = `<header><h3>${which === 'log' ? 'This chat' : 'Settings'}</h3>${btn('close', 'x', 'Close')}</header>` + (which === 'log'
      ? `<div class="noe-log"></div>${S.chat.length ? '<button type="button" class="noe-chip" data-noe="new">Start a new chat</button>' : ''}`
      : sw('voice', 'Voice', canTalk ? 'Noema reads replies aloud' : 'Not available in this browser') + sw('talk', 'Hands-free', 'Listens again after each reply') + sw('sfx', 'Sound effects', 'Chimes and sweeps') + sw('hum', 'Background hum', 'A soft, low tone')
        + (vs.length ? `<div class="noe-opt"><label for="noe-voice">Which voice</label><select id="noe-voice">${vs.map(v => `<option${v.name === mine ? ' selected' : ''} value="${esc(v.name)}">${esc(v.name.replace(/^(Microsoft|Google) /, '').replace(/ Online \(Natural\)/, ' (natural)'))}</option>`).join('')}</select></div>` : '')
        + `<div class="noe-opt"><label for="noe-rate">Speed</label><select id="noe-rate">${[.8, 1, 1.15, 1.3].map(r => `<option value="${r}"${CFG.rate === r ? ' selected' : ''}>${r}×</option>`).join('')}</select></div>`
        + `<div class="noe-opt"><span>AI in use<small>${esc(B().ready?.() ? B().name() : 'None connected')}</small></span><button type="button" class="noe-chip" data-noe="setup">Change</button></div>`);
    if (which === 'log') { drawLog(); d.scrollTop = d.scrollHeight; }
    d.querySelector('button').focus({ preventScroll: true });
  }
  const grow = t => { t.style.height = 'auto'; t.style.height = Math.min(120, t.scrollHeight) + 'px'; sendIcon(); };
  const sendBox = () => { const t = $('textarea'), q = t.value.trim(); if (!q) { t.focus(); return; } t.value = ''; grow(t); askNoema(q); };
  function act(b) {
    const a = b.dataset.noe;
    if (a === 'core') { if (S.mode === 'think' || S.mode === 'speak' || S.mode === 'listen') stop(); else if (!S.woke) { wake(); if (B().ready?.()) greet(); else needAI(); } else listen(); }
    else if (a === 'mic') S.mode === 'listen' ? stop() : listen();
    else if (a === 'send') sendBox(); else if (a === 'stop') stop();
    else if (a === 'idea') askNoema(b.textContent);
    else if (a === 'log' || a === 'set') openDrawer(a); else if (a === 'close') { openDrawer(S.drawer); }
    else if (a === 'mute') { const on = !(CFG.voice || CFG.sfx || CFG.hum); CFG.voice = CFG.sfx = CFG.hum = on; saveCfg(); if (on) humOn(); else { humOff(); if (S.mode === 'speak') stop(); } muteIcon(); }
    else if (a === 'sw') { const k = b.dataset.k; CFG[k] = !CFG[k]; saveCfg(); b.setAttribute('aria-checked', CFG[k]); if (k === 'hum') CFG.hum ? humOn() : humOff(); if (k === 'sfx') SFX.listen(); if (k === 'voice' && !CFG.voice && S.mode === 'speak') stop(); muteIcon(); }
    else if (a === 'new') { if (!confirm('Clear this chat and start a new one?')) return; halt(); S.chat = []; store(S.key, []); openDrawer(S.drawer); setMode('idle'); hello(); }
    else if (a === 'setup') B().setup?.();
    else if (a === 'full') document.fullscreenElement ? document.exitFullscreen() : document.getElementById('noe').requestFullscreen?.().catch(() => {});
  }
  function muteIcon() { const m = $('[data-noe=mute]'), on = CFG.voice || CFG.sfx || CFG.hum; if (m) { m.innerHTML = icon(on ? 'loud' : 'mute'); m.title = on ? 'Mute everything' : 'Turn sound on'; m.setAttribute('aria-label', m.title); } }
  function ideas() { const i = $('.noe-ideas'); if (i) i.innerHTML = IDEAS.map(t => `<button type="button" class="noe-chip" data-noe="idea">${t}</button>`).join(''); }
  function hello() { ideas(); const box = $('.noe-words'); if (box) { box.innerHTML = `<div class="noe-say"><p>${S.woke ? 'What are we working on?' : 'Tap the crystal to wake Noema.'}</p></div>`; reveal(box); } }
  function greet() {
    const h = new Date().getHours(), t = `Good ${h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'}. I’m Noema. What are we working on?`, turn = ++S.turn;
    showAnswer('', t, true); setMode('speak'); (CFG.voice && canTalk ? speak(t, turn) : new Promise(r => setTimeout(r, 1200))).then(() => { if (turn === S.turn) setMode('idle'); });
  }
  function leave() {
    cancelAnimationFrame(V.raf); V.raf = 0; halt(); humOff(); S.mode = 'idle'; S.drawer = ''; document.body.classList.remove('noe-on');
    V.gl?.gl.getExtension('WEBGL_lose_context')?.loseContext(); V.gl = null; V.root = null; V.ro?.disconnect(); V.mo?.disconnect();
  }
  document.addEventListener('visibilitychange', () => { if (!V.root || !A.ctx) return; if (document.hidden) humOff(); else if (S.woke) humOn(); });

  window.noemaPage = function noemaPage() {
    const app = document.getElementById('app'); if (!app) return;
    if (B().off?.()) { app.innerHTML = B().offHTML(); return; }
    if (V.root) leave(); css(); window.setAppView?.('noema'); document.body.classList.add('noe-on');
    S.key = chatKey(); S.chat = load(S.key, []); if (!Array.isArray(S.chat)) S.chat = []; S.woke = false;
    app.innerHTML = `<section id="noe" aria-label="Noema, AI guide"><canvas class="noe-bg"></canvas><canvas class="noe-fg"></canvas>
      <div class="noe-top"><div class="noe-name"><b>Noema</b><span class="noe-state" role="status"></span></div><div class="noe-btns">${btn('mute', 'loud', 'Mute everything')}${btn('log', 'log', 'This chat')}${btn('set', 'set', 'Settings')}${document.fullscreenEnabled ? btn('full', 'full', 'Full screen') : ''}</div></div>
      <button type="button" class="noe-spot" data-noe="core" aria-label="Talk to Noema"></button>
      <div class="noe-words" aria-live="polite"></div>
      <div class="noe-foot"><div class="noe-ideas"></div><div class="noe-bar">${btn('mic', 'mic', 'Speak', 'noe-mic')}<textarea rows="1" maxlength="6000" placeholder="Ask Noema…" aria-label="Ask Noema"></textarea>${btn('send', 'send', 'Send', 'noe-send')}</div></div>
      <aside class="noe-draw" hidden></aside></section>`;
    const root = V.root = document.getElementById('noe'), t = $('textarea');
    root.addEventListener('click', e => { const b = e.target.closest('[data-noe]'); if (b) { e.stopPropagation(); act(b); } });
    root.addEventListener('change', e => { if (e.target.id === 'noe-voice') { CFG.voiceName = e.target.value; saveCfg(); halt(); speak('This is my voice.', S.turn); } if (e.target.id === 'noe-rate') { CFG.rate = +e.target.value; saveCfg(); } });
    root.addEventListener('pointermove', e => { V.px = (e.clientX / innerWidth - .5) * 2; V.py = (e.clientY / innerHeight - .5) * 2; });
    root.addEventListener('keydown', e => { if (e.key === 'Escape' && S.drawer) { e.stopPropagation(); openDrawer(S.drawer); } });
    t.addEventListener('input', () => grow(t)); t.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendBox(); } });
    V.cv = $('.noe-fg'); V.x = V.cv.getContext('2d'); try { V.gl = startGL($('.noe-bg')); } catch { V.gl = null; } if (!V.gl) $('.noe-bg').remove();
    V.motes = Array.from({ length: innerWidth < 700 ? 70 : 130 }, () => ({ a: Math.random() * 6.28, d: 1.4 + Math.random() * 3.6, y: Math.random() * 2 - 1, s: .04 + Math.random() * .12, z: .8 + Math.random() * 1.9, c: Math.random(), v: 0 }));
    V.cx = null; V.wave = []; V.t = Math.random() * 20; V.slow = 16; V.last = 0;
    V.mo = new MutationObserver(() => { if (!root.isConnected) leave(); }); V.mo.observe(app, { childList: true });
    V.ro = new ResizeObserver(resize); V.ro.observe(root); resize(); muteIcon(); setMode('idle'); hello();
    V.raf = requestAnimationFrame(frame);
  };
})();
