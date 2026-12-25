/* LockInLah - sounds for Anime Jutsu. Made live in the browser, no audio files. The rules are in docs/AUDIO.md.
   Every sound has a sharp start, a body and a tail in the same room, and is never played the same way twice.
   anime-jutsu.js loads this file the first time a technique starts. */
window.makeJutsuSound = function (c, to) {
  const R = (a, b) => a + Math.random() * (b - a), rate = c.sampleRate, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const gain = (v, out) => { const g = c.createGain(); g.gain.value = v; if (out) g.connect(out); return g; };

  /* ---------- the room: one limiter, one reverb, and a bed that steps back when something hits ---------- */
  const limit = c.createDynamicsCompressor(); limit.threshold.value = -9; limit.knee.value = 6; limit.ratio.value = 14; limit.attack.value = .002; limit.release.value = .16;
  const all = gain(.8, limit); limit.connect(to || c.destination);
  const floor = c.createBiquadFilter(); floor.type = 'highpass'; floor.frequency.value = 62; floor.connect(all); // no rumble that small speakers cannot play
  const bed = gain(1, floor), front = gain(1, all), hall = c.createConvolver(), room = gain(1, hall); hall.connect(gain(.5, all));
  hall.buffer = (() => {
    const n = Math.floor(rate * 2.4), b = c.createBuffer(2, n, rate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let low = 0; for (let i = 0; i < n; i++) { const t = i / rate, k = .62 * Math.exp(-t * 2.2) + .04; low += (Math.random() * 2 - 1 - low) * k; d[i] = t < .011 ? 0 : low * Math.exp(-t * 2.9); } for (const at of [.013, .021, .034, .047]) d[Math.floor((at + ch * .0037) * rate)] += .5 * (1 - at * 12); }
    return b;
  })();
  const fill = make => { const n = rate * 3, b = c.createBuffer(1, n, rate), d = b.getChannelData(0); make(d, n); return b; };
  const WHITE = fill((d, n) => { for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }), BROWN = fill((d, n) => { let v = 0; for (let i = 0; i < n; i++) { v = (v + (Math.random() * 2 - 1) * .05) / 1.004; d[i] = v * 2.4; } });
  const warm = (() => { const s = new Float32Array(257); for (let i = 0; i < 257; i++) s[i] = Math.tanh((i / 128 - 1) * 2.2) / Math.tanh(2.2); return s; })();
  let voices = 0; const busy = () => voices > 34;
  const run = (src, t, end) => { voices++; src.onended = () => { voices--; src.disconnect(); }; src.start(t, src.buffer ? R(0, 2) : undefined); src.stop(end); };
  const spot = (pan, wet, out = front) => { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); p.connect(out); if (wet) p.connect(gain(wet, room)); return p; };
  const duck = (t, deep = .25, back = .5) => { bed.gain.cancelScheduledValues(t); bed.gain.setTargetAtTime(deep, t, .012); bed.gain.setTargetAtTime(1, t + .16, back); };

  /* ---------- building blocks ---------- */
  /* air: filtered noise that moves from one pitch to another */
  function air(t, { buf = WHITE, type = 'bandpass', from, to: end = from, q = 1, up = .004, down = .2, v = .2, pan = 0, wet = .2, slide = down, out }) {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; s.playbackRate.value = R(.88, 1.14); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(Math.max(25, end), t + slide); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + up); g.gain.setTargetAtTime(0, t + up, down / 4.2);
    s.connect(f); f.connect(g); g.connect(spot(pan, wet, out)); run(s, t, t + up + down * 1.3 + .05);
  }
  /* weight: a skin or chest thump. The pitch falls fast at first, then settles, like a real drum */
  function weight(t, { from = 150, to: end = 48, drop = .05, down = .5, v = .6, pan = 0, wet = .12, hard = 1 }) {
    const o = c.createOscillator(), w = c.createWaveShaper(), g = c.createGain(), k = R(.94, 1.06); w.curve = warm; o.frequency.setValueAtTime(from * k, t); o.frequency.setTargetAtTime(end * k, t, drop);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .003); g.gain.setTargetAtTime(0, t + .02, down / 4); const d = gain(hard); o.connect(d); d.connect(w); w.connect(g); g.connect(spot(pan, wet)); run(o, t, t + down * 1.6);
  }
  /* metal or bell: partials that do not fit a scale, each fading at its own speed */
  function ring(t, base, parts, { v = .1, down = 1, pan = 0, wet = .4, up = .002 }) {
    const p = spot(pan, wet), tune = R(.985, 1.015);
    parts.forEach(([m, loud, long], i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = base * m * tune * R(.998, 1.002); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * loud, t + up); g.gain.setTargetAtTime(0, t + up, down * long / 4.5); o.connect(g); g.connect(p); run(o, t, t + down * long * 1.5 + .1); });
  }
  /* a crack of electricity: a handful of very short clicks, unevenly spaced */
  function crack(t, v = .2, pan = 0, n = 5) { let at = t; for (let i = 0; i < n; i++) { air(at, { type: 'highpass', from: R(1800, 5200), q: .7, up: .0006, down: R(.006, .03), v: v * R(.4, 1), pan: pan + R(-.35, .35), wet: .1 }); at += R(.003, .028); } }

  /* a sound that keeps going while you hold the sign */
  function hold(id, t) {
    const LOUD = { rasengan: .42, chidori: .9, fireball: .3, purple: .62, musou: .58, void: .5, shrine: .3 }, out = gain(0, bed), send = gain(.18, room), pan = c.createStereoPanner(), live = [], set = []; out.connect(send); pan.connect(out); out.gain.setTargetAtTime(LOUD[id] || .5, t, .12);
    const noise = (buf, type, hz, q, v, dest = pan) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = gain(v, dest); s.buffer = buf; s.loop = true; f.type = type; f.frequency.value = hz; f.Q.value = q; s.connect(f); f.connect(g); s.start(t, R(0, 2)); live.push(s); return { s, f, g }; };
    const tone = (type, hz, v, dest = pan) => { const o = c.createOscillator(), g = gain(v, dest); o.type = type; o.frequency.value = hz; o.connect(g); o.start(t); live.push(o); return { o, g }; };
    const wobble = (hz, deep, param) => { const o = c.createOscillator(), g = gain(deep); o.frequency.value = hz; o.connect(g); g.connect(param); o.start(t); live.push(o); return { o, g }; };
    const go = (param, v, at, slow = .08) => param.setTargetAtTime(v, at, slow);
    let grain = null, every = () => 1;
    if (id === 'rasengan') { /* wind that is spun faster and faster, going round your head */
      const a = noise(WHITE, 'bandpass', 520, 1.7, .12), b = noise(WHITE, 'bandpass', 1250, 2.6, .05), low = noise(BROWN, 'lowpass', 150, .5, .3), spin = wobble(3.4, .07, a.g.gain), spin2 = wobble(3.4, 340, b.f.frequency), side = wobble(1.7, .5, pan.pan);
      set.push((k, at) => { const hz = 3.4 + k * 9.5; go(spin.o.frequency, hz, at); go(spin2.o.frequency, hz, at); go(side.o.frequency, hz / 2, at); go(a.f.frequency, 460 + k * 420, at); go(a.g.gain, .11 + k * .1, at); go(b.f.frequency, 1100 + k * 1500, at); go(b.g.gain, .03 + k * .09, at); go(low.g.gain, .22 + k * .26, at); });
    } else if (id === 'chidori') { /* a thousand birds: chirps and cracks that get denser */
      const buzz = noise(BROWN, 'bandpass', 118, 9, .5), hiss = noise(WHITE, 'highpass', 5200, .5, .012); wobble(47, .3, buzz.g.gain);
      set.push((k, at) => { go(buzz.g.gain, .25 + k * .5, at); go(hiss.g.gain, .008 + k * .03, at); });
      every = k => R(.02, .13) / (.7 + k * 1.9); grain = (at, k, side) => { if (busy()) return; if (Math.random() < .42) crack(at, .1 + k * .14, side, 2 + Math.round(k * 4)); else { const o = c.createOscillator(), g = c.createGain(), hz = R(2300, 4700), long = R(.016, .05); o.type = 'triangle'; o.frequency.setValueAtTime(hz * R(1.1, 1.5), at); o.frequency.exponentialRampToValueAtTime(hz * R(.6, .9), at + long); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(R(.012, .04) * (.6 + k), at + .003); g.gain.linearRampToValueAtTime(0, at + long); o.connect(g); g.connect(spot(side + R(-.5, .5), .22, bed)); run(o, at, at + long + .01); } };
    } else if (id === 'fireball') { /* a fire that is breathed on: roar, flutter, sparks */
      const roar = noise(BROWN, 'lowpass', 420, .6, .8), mid = noise(WHITE, 'bandpass', 620, .7, .05); wobble(6.3, .16, roar.g.gain); wobble(9.7, .03, mid.g.gain); wobble(.8, 120, roar.f.frequency);
      set.push((k, at) => { go(roar.f.frequency, 330 + k * 620, at, .15); go(roar.g.gain, .5 + k * .5, at, .15); go(mid.g.gain, .04 + k * .09, at, .15); });
      every = k => R(.03, .2) / (.7 + k); grain = (at, k, side) => { if (!busy()) air(at, { type: 'bandpass', from: R(900, 3800), q: R(2, 7), up: .0008, down: R(.01, .045), v: R(.05, .28) * (.5 + k * .6), pan: side + R(-.4, .4), wet: .08, out: bed }); };
    } else if (id === 'purple') { /* two forces, one in each ear, pulled into the middle until they beat against each other */
      const L = c.createStereoPanner(), Q = c.createStereoPanner(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300; lp.Q.value = 1.4; L.pan.value = -.9; Q.pan.value = .9; L.connect(lp); Q.connect(lp); lp.connect(out);
      const blue = tone('sawtooth', 49, .16, L), red = tone('sawtooth', 73.5, .13, Q), blue2 = tone('sine', 98, .16, L), red2 = tone('sine', 147, .1, Q), pull = noise(WHITE, 'bandpass', 700, 1.1, .02, out); wobble(5.1, .03, blue.g.gain); wobble(7.3, .03, red.g.gain);
      set.push((k, at) => { go(L.pan, -.9 * (1 - k), at); go(Q.pan, .9 * (1 - k), at); go(red.o.frequency, 73.5 - k * 23, at, .3); go(red2.o.frequency, 147 - k * 46.5, at, .3); go(lp.frequency, 260 + k * 900, at); go(pull.f.frequency, 500 + k * 2600, at); go(pull.g.gain, .015 + k * .08, at); });
    } else if (id === 'musou') { /* drawn electro katana: taut steel resonance + quiet violet arc hum */
      const hum = noise(BROWN, 'bandpass', 155, 6, .42), edge = tone('triangle', 196, .045), edge2 = tone('sine', 294, .035);
      wobble(28, .18, hum.g.gain); wobble(6.5, .012, edge.g.gain);
      set.push((k, at) => { go(hum.g.gain, .26 + k * .32, at); go(edge.g.gain, .03 + k * .04, at); go(edge2.g.gain, .02 + k * .035, at); });
      every = k => R(.12, .34) / (.8 + k * .7);
      grain = (at, k, side) => { if (!busy()) crack(at, .06 + k * .07, side, 2); };
    } else if (id === 'void') { /* bowed glass, very far away, slightly out of tune with itself */
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(out); out.connect(gain(.6, room));
      [[110, .1], [164.2, .07], [233.4, .06], [311.8, .045], [466.9, .028], [622.4, .016]].forEach(([hz, v], i) => { const a = tone('sine', hz, 0, lp), b = tone('sine', hz * 1.0045, 0, lp); for (const x of [a, b]) { x.g.gain.setTargetAtTime(v, t + i * .13, .5); wobble(.11 + i * .037, v * .45, x.g.gain); } });
      set.push((k, at) => go(lp.frequency, 700 + k * 1700, at, .5)); every = () => R(.5, 1.6); grain = (at, k, side) => air(at, { from: R(3000, 6500), q: 14, up: .25, down: .8, v: .035, pan: R(-1, 1), wet: .9, out: bed });
    } else { /* shrine: something large breathing under the floor */
      const breath = noise(BROWN, 'lowpass', 190, 1.2, .7), growl = noise(BROWN, 'bandpass', 74, 7, .7); wobble(.42, .4, breath.g.gain); wobble(.42, 70, breath.f.frequency); wobble(21, .3, growl.g.gain);
      set.push((k, at) => go(breath.g.gain, .4 + k * .4, at, .3)); every = () => R(1.5, 2.6); grain = at => weight(at, { from: 88, to: 40, drop: .04, down: .5, v: .3, wet: .5 });
    }
    let next = t + .15;
    return {
      id, set(k, side, at) { set.forEach(f => f(k, at)); if (id !== 'rasengan' && id !== 'purple') go(pan.pan, side * .6, at); for (let n = 0; grain && next < at + .14 && n < 12; n++) { grain(Math.max(next, at), k, side); next = Math.max(next, at - .1) + every(k); } },
      end(at, soft = .12) { out.gain.cancelScheduledValues(at); out.gain.setTargetAtTime(0, at, soft); live.forEach(s => { try { s.stop(at + soft * 6); } catch {} }); setTimeout(() => { out.disconnect(); send.disconnect(); }, 2600); }
    };
  }

  const BELL = [[.5, .5, 1.3], [1, 1, 1], [1.19, .35, .6], [1.56, .3, .5], [2, .5, .55], [2.51, .22, .35], [2.66, .2, .3], [4.1, .1, .16]], BLADE = [[1, 1, 1], [1.41, .7, .8], [2.09, .55, .6], [2.63, .35, .45], [3.77, .2, .3]];
  let loop = null, lastCut = -1;
  const S = {
    out: all,
    /* the moment a sign is made */
    start(id, pan = 0, t = c.currentTime) {
      S.stop(t); duck(t, .4);
      if (id === 'rasengan') { air(t, { from: 260, to: 1500, q: 1.3, up: .16, down: .3, slide: .42, v: .34, pan }); air(t + .1, { buf: BROWN, type: 'lowpass', from: 240, up: .05, down: .3, v: .5, pan }); }
      else if (id === 'chidori') { crack(t, .5, pan, 9); weight(t, { from: 210, to: 70, down: .16, v: .35, pan }); crack(t + .11, .3, pan, 6); }
      else if (id === 'fireball') { air(t, { from: 900, to: 380, q: .8, up: .13, down: .06, slide: .16, v: .16, pan }); weight(t + .16, { from: 120, to: 45, drop: .08, down: .45, v: .6, pan }); air(t + .16, { buf: BROWN, type: 'lowpass', from: 1700, to: 260, q: .5, up: .015, down: .6, v: 1.1, pan, wet: .3 }); }
      else if (id === 'purple') { for (const s of [-1, 1]) { air(t, { from: s < 0 ? 380 : 760, to: s < 0 ? 210 : 1300, q: 1.6, up: .1, down: .35, v: .22, pan: s * .9 }); weight(t + (s > 0 ? .07 : 0), { from: s < 0 ? 96 : 140, to: s < 0 ? 44 : 66, down: .4, v: .4, pan: s * .7 }); } }
      else if (id === 'musou') { air(t, { from: 900, to: 3200, q: 1.8, up: .015, down: .22, slide: .24, v: .24, pan, wet: .35 }); ring(t + .01, 440, BLADE, { v: .08, down: .7, pan, wet: .45 }); crack(t + .02, .22, pan, 4); }
      else if (id === 'void') { air(t, { from: 4800, to: 180, q: .8, up: .008, down: .06, slide: .06, v: .22, wet: .7 }); weight(t + .055, { from: 78, to: 28, drop: .22, down: 1.55, v: .88, wet: .55 }); air(t + .055, { from: 5400, to: 220, q: .7, up: .01, down: .55, v: .22, wet: .85 }); ring(t + .32, 233.4, [[1, 1, 1], [2.67, .5, .8], [5.2, .2, .5]], { v: .055, down: 2.7, wet: 1, up: .35 }); }
      else if (id === 'shrine') { air(t, { from: 1600, to: 260, q: 1.1, up: .004, down: .045, slide: .045, v: .26, wet: .3 }); ring(t + .04, 98, BELL, { v: .32, down: 3.7, wet: .75 }); weight(t + .045, { from: 132, to: 42, drop: .05, down: .85, v: .65, wet: .55 }); weight(t + .54, { from: 118, to: 40, drop: .05, down: .72, v: .48, wet: .5 }); }
      loop = hold(id, t + .05);
    },
    /* Blue + Red snapping together into Hollow Purple */
    merge(pan = 0, t = c.currentTime) {
      duck(t, .18, .45);
      air(t, { from: 420, to: 2800, q: 1.8, up: .012, down: .14, slide: .15, v: .28, pan, wet: .35 });
      weight(t + .03, { from: 138, to: 44, drop: .08, down: .65, v: .72, pan, wet: .35, hard: 1.3 });
      ring(t + .035, 82, [[1, 1, 1], [1.51, .45, .65], [2.04, .22, .45]], { v: .14, down: 1.1, pan, wet: .45 });
    },
    /* drawing Musou Isshin out of the chest seal: steel ring + electro tear */
    draw(pan = 0, t = c.currentTime) {
      duck(t, .22, .45);
      air(t, { from: 1600, to: 5200, q: 2.2, up: .006, down: .22, slide: .2, v: .34, pan, wet: .45 });
      ring(t + .005, 880, BLADE, { v: .11, down: 1.15, pan, wet: .6 });
      weight(t + .02, { from: 155, to: 52, drop: .06, down: .45, v: .55, pan, wet: .3 });
      crack(t + .025, .34, pan, 6);
    },
    /* swinging the Electro Sword left or right: fast blade whoosh + steel edge + electro crack */
    swing(pan = 0, dir = 1, t = c.currentTime) {
      if (t - lastCut < .14 || busy()) return; lastCut = t;
      const far = clamp(pan + dir * .55, -1, 1);
      air(t, { from: R(2400, 3800), to: R(540, 880), q: 1.5, up: .005, down: .14, slide: .15, v: .38, pan: (pan + far) / 2, wet: .32 });
      ring(t + .006, R(1650, 2300), BLADE, { v: .048, down: .38, pan: far, wet: .5 });
      crack(t + .01, .18, far, 3);
    },
    /* subtle tactile lock-in when a technique reaches 100% charge, using its own material */
    ready(id, pan = 0, t = c.currentTime) {
      if (id === 'chidori') crack(t, .22, pan, 4);
      else if (id === 'fireball') air(t, { buf: BROWN, type: 'lowpass', from: 1100, to: 380, up: .01, down: .14, v: .45, pan, wet: .2 });
      else if (id === 'purple') weight(t, { from: 112, to: 52, drop: .04, down: .22, v: .32, pan, wet: .25 });
      else air(t, { from: 760, to: 1900, q: 2.2, up: .015, down: .12, slide: .13, v: .18, pan, wet: .2 });
    },
    hold(charge, pan = 0, t = c.currentTime) { loop?.set(charge, pan, t); },
    stop(t = c.currentTime, soft) { loop?.end(t, soft); loop = null; },
    /* letting go: a short push of air that passes you, in the direction of the throw */
    throw(id, pan = 0, dir = 0, t = c.currentTime) {
      S.stop(t, .05); const far = clamp(pan + dir * .8, -1, 1), hz = { fireball: 520, purple: 380, chidori: 1700, rasengan: 1000 }[id] || 900;
      air(t, { from: hz * 1.9, to: hz * .4, q: 1.1, up: .025, down: .34, slide: .36, v: .42, pan: (pan + far) / 2, wet: .25 }); weight(t, { from: 170, to: 62, down: .14, v: .3, pan });
      if (id === 'chidori') for (let i = 0; i < 4; i++) crack(t + .05 + i * .075, .26, pan + (far - pan) * i / 4, 4); else if (id === 'fireball') air(t, { buf: BROWN, type: 'lowpass', from: 1200, to: 300, up: .03, down: .5, v: .9, pan: far * .6 });
      else if (id === 'purple') air(t + .06, { type: 'bandpass', from: 300, to: 3600, q: 2, up: .3, down: .03, slide: .33, v: .2, pan: far * .4 }); // everything is sucked in before it bursts
    },
    /* the hit, when the picture shows it. Heavy sounds leave a hole of silence first */
    hit(id, pan = 0, t = c.currentTime) {
      duck(t, .12, .7); const big = id === 'purple', v = R(.88, 1);
      air(t, { type: 'highpass', from: 1500, q: .5, up: .0008, down: .03, v: .5 * v, pan, wet: .3 }); weight(t, { from: big ? 125 : 165, to: big ? 30 : 44, drop: big ? .11 : .05, down: big ? 1.5 : .75, v: .95 * v, pan: pan * .5, wet: .3, hard: 1.5 });
      air(t + .004, { buf: BROWN, type: 'lowpass', from: big ? 2600 : 1900, to: 110, q: .4, up: .003, down: big ? 1.5 : .8, v: 1.5 * v, pan: pan * .6, wet: .45 });
      let at = t + .07; for (let i = 0; i < (big ? 11 : 7); i++) { at += R(.02, .1); air(at, { from: R(300, 1500), q: R(1.5, 5), up: .002, down: R(.03, .11), v: R(.06, .2), pan: pan + R(-.6, .6), wet: .4 }); } // bits falling
      if (id === 'chidori') { crack(t, .5, pan, 12); crack(t + .17, .28, pan, 7); crack(t + .36, .16, pan, 5); } else if (id === 'musou') { ring(t, 640, BLADE, { v: .14, down: 1.6, pan, wet: .65 }); crack(t, .48, pan, 10); crack(t + .12, .26, pan, 6); air(t, { from: 4600, to: 520, q: 1.6, up: .003, down: .55, slide: .45, v: .48, pan, wet: .5 }); } else if (id === 'rasengan') air(t, { from: 2400, to: 320, q: 2.6, up: .01, down: .7, v: .4, pan, wet: .5 }); else if (id === 'fireball') air(t, { buf: BROWN, type: 'lowpass', from: 900, to: 200, up: .06, down: 1.4, v: 1, pan, wet: .4 }); else if (big) ring(t, 41, [[1, 1, 1], [1.51, .5, .8], [2.07, .3, .6]], { v: .3, down: 2.4, wet: .5 });
    },
    /* one slash inside the shrine: the edge, the steel, then what it went through. At most one every 90 ms */
    cut(pan = 0, t = c.currentTime) {
      if (t - lastCut < .09 || busy()) return; lastCut = t; const v = R(.5, 1);
      air(t, { from: R(5200, 7800), to: R(1500, 2400), q: 1.8, up: .002, down: .085, slide: .08, v: .3 * v, pan, wet: .3 }); ring(t + .008, R(2150, 3100), BLADE, { v: .035 * v, down: .34, pan, wet: .5 }); if (Math.random() < .6) { air(t + .05, { buf: BROWN, type: 'lowpass', from: 700, to: 160, up: .002, down: .16, v: .6 * v, pan: pan * .6, wet: .35 }); }
    },
    /* a point in battle: two wooden blocks, a little higher with each one in a row */
    point(combo = 1, t = c.currentTime) { const k = 1 + Math.min(combo, 8) * .035; for (const [at, hz] of [[0, 620], [.085, 830]]) { ring(t + at, hz * k, [[1, 1, 1], [2.76, .4, .4], [5.1, .12, .2]], { v: .16, down: .12, wet: .18 }); air(t + at, { from: 2600, q: 1, up: .0008, down: .014, v: .12 }); } },
    voices: () => voices
  };
  return S;
};
