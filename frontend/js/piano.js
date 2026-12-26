/* LockInLah - Piano. Play with the laptop keys, the mouse or your fingers, learn a song one note at a time, or record your own.
   The sound is made on this device, nothing is downloaded. Loaded only when the page opens. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'amlq-piano', NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], isBlack = m => [1, 3, 6, 8, 10].includes(m % 12), name = m => NAMES[m % 12] + (Math.floor(m / 12) - 1);
  /* two rows of the laptop, laid out like a piano: Z to M is one octave, Q to ] is the next one and a half */
  const CODES = 'KeyZ KeyS KeyX KeyD KeyC KeyV KeyG KeyB KeyH KeyN KeyJ KeyM KeyQ Digit2 KeyW Digit3 KeyE KeyR Digit5 KeyT Digit6 KeyY Digit7 KeyU KeyI Digit9 KeyO Digit0 KeyP BracketLeft Equal BracketRight'.split(' ');
  const CAP = { BracketLeft: '[', BracketRight: ']', Equal: '=' }, cap = i => CAP[CODES[i]] || CODES[i]?.replace(/Key|Digit/, '') || '';
  /* the tunes are old enough to be free for everyone. note,beats */
  const SONGS = [
    ['twinkle', 'Twinkle Twinkle Little Star', 'Easy', 100, 'C4 C4 G4 G4 A4 A4 G4,2 F4 F4 E4 E4 D4 D4 C4,2 G4 G4 F4 F4 E4 E4 D4,2 G4 G4 F4 F4 E4 E4 D4,2 C4 C4 G4 G4 A4 A4 G4,2 F4 F4 E4 E4 D4 D4 C4,2'],
    ['mary', 'Mary Had a Little Lamb', 'Easy', 110, 'E4 D4 C4 D4 E4 E4 E4,2 D4 D4 D4,2 E4 G4 G4,2 E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4,4'],
    ['joy', 'Ode to Joy', 'Easy', 110, 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4,1.5 D4,.5 D4,2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4,1.5 C4,.5 C4,2 D4 D4 E4 C4 D4 E4,.5 F4,.5 E4 C4 D4 E4,.5 F4,.5 E4 D4 C4 D4 G3,2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4,1.5 C4,.5 C4,2'],
    ['jingle', 'Jingle Bells', 'Easy', 140, 'E4 E4 E4,2 E4 E4 E4,2 E4 G4 C4,1.5 D4,.5 E4,4 F4 F4 F4,1.5 F4,.5 F4 E4 E4 E4,.5 E4,.5 E4 D4 D4 E4 D4,2 G4,2 E4 E4 E4,2 E4 E4 E4,2 E4 G4 C4,1.5 D4,.5 E4,4 F4 F4 F4,1.5 F4,.5 F4 E4 E4 E4,.5 E4,.5 G4 G4 F4 D4 C4,4'],
    ['saints', 'When the Saints Go Marching In', 'Easy', 150, 'C4 E4 F4 G4,4 C4 E4 F4 G4,4 C4 E4 F4 G4,2 E4,2 C4,2 E4,2 D4,4 E4 E4 D4 C4,3 C4 E4,2 G4 G4 G4 F4,3 E4 F4 G4,2 E4,2 C4,2 D4,2 C4,4'],
    ['birthday', 'Happy Birthday', 'Medium', 110, 'C4,.75 C4,.25 D4 C4 F4 E4,2 C4,.75 C4,.25 D4 C4 G4 F4,2 C4,.75 C4,.25 C5 A4 F4 E4 D4 A#4,.75 A#4,.25 A4 F4 G4 F4,2'],
    ['auld', 'Auld Lang Syne', 'Medium', 110, 'C4 F4,1.5 F4,.5 F4 A4 G4,1.5 F4,.5 G4 A4 F4,1.5 F4,.5 A4 C5 D5,3 D5 C5,1.5 A4,.5 A4 F4 G4,1.5 F4,.5 G4 A4 F4,1.5 D4,.5 D4 C4 F4,3 D5 C5,1.5 A4,.5 A4 F4 G4,1.5 F4,.5 G4 D5 C5,1.5 A4,.5 A4 C5 D5,3 D5 C5,1.5 A4,.5 A4 F4 G4,1.5 F4,.5 G4 A4 F4,1.5 D4,.5 D4 C4 F4,3'],
    ['grace', 'Amazing Grace', 'Medium', 90, 'C4 F4,2 A4,.5 F4,.5 A4,2 G4 F4,2 D4 C4,2 C4 F4,2 A4,.5 F4,.5 A4,2 G4 C5,5 A4 C5,2 A4,.5 F4,.5 A4,2 G4 F4,2 D4 C4,2 C4 F4,2 A4,.5 F4,.5 A4,2 G4 F4,5'],
    ['sakura', 'Sakura Sakura', 'Medium', 90, 'A4 A4 B4,2 A4 A4 B4,2 A4 B4 C5 B4 A4 B4,.5 A4,.5 F4,2 E4 C4 E4 F4 E4 E4,.5 C4,.5 B3,2 A4 B4 C5 B4 A4 B4,.5 A4,.5 F4,2 E4 C4 E4 F4 E4 E4,.5 C4,.5 B3,2 A4 A4 B4,2 A4 A4 B4,2 E4 F4 B4,.5 A4,.5 F4 E4,4'],
    ['sleeves', 'Greensleeves', 'Hard', 130, 'A4 C5,2 D5 E5,1.5 F5,.5 E5 D5,2 B4 G4,1.5 A4,.5 B4 C5,2 A4 A4,1.5 G#4,.5 A4 B4,2 G#4 E4,2 A4 C5,2 D5 E5,1.5 F5,.5 E5 D5,2 B4 G4,1.5 A4,.5 B4 C5,1.5 B4,.5 A4 G#4,1.5 F#4,.5 G#4 A4,3 A4,3'],
    ['canon', 'Canon by Pachelbel', 'Hard', 100, 'E5,2 D5,2 C5,2 B4,2 A4,2 G4,2 A4,2 B4,2 C5,2 B4,2 A4,2 G4,2 F4,2 E4,2 F4,2 D4,2 C4 E4 G4 F4 E4 C4 E4 D4 C4 A3 C4 G4 F4 A4 G4 F4 E4 C4 D4 B4 C5 E5 G5 G4 A4 F4 G4 E4 C4 C5 C5,1.5 B4,.5 C5,4'],
    ['elise', 'Für Elise, the opening', 'Hard', 70, 'E5,.5 D#5,.5 E5,.5 D#5,.5 E5,.5 B4,.5 D5,.5 C5,.5 A4,1.5 C4,.5 E4,.5 A4,.5 B4,1.5 E4,.5 G#4,.5 B4,.5 C5,1.5 E4,.5 E5,.5 D#5,.5 E5,.5 D#5,.5 E5,.5 B4,.5 D5,.5 C5,.5 A4,1.5 C4,.5 E4,.5 A4,.5 B4,1.5 E4,.5 C5,.5 B4,.5 A4,3']
  ].map(([id, t, hard, bpm, s]) => ({ id, t, hard, bpm, s }));
  const midi = s => { const m = /^([A-G])(#?)(\d)$/.exec(s); return { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0) + 12 * (+m[3] + 1); };
  const notes = s => { let t = 0; return s.split(' ').map(x => { const [n, d = 1] = x.split(','), o = { m: midi(n), t, d: +d }; t += +d; return o; }); };

  const read = () => { try { const s = JSON.parse(localStorage.getItem(KEY)) || {}; return { done: s.done && typeof s.done === 'object' ? s.done : {}, rec: Array.isArray(s.rec) ? s.rec.filter(r => r && r.id && Array.isArray(r.e)) : [], song: s.song || '', slow: [.5, .75, 1].includes(s.slow) ? s.slow : .75 }; } catch { return { done: {}, rec: [], song: '', slow: .75 }; } };
  let S = read(); const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch { return false; } };

  /* ---------- sound: each note is built once from its overtones, the way a string rings, then kept ---------- */
  let ac = null, out = null; const made = new Map(), voices = new Map(), RATE = 44100;
  function build(m) {
    if (made.has(m)) return made.get(m);
    const f = 440 * 2 ** ((m - 69) / 12), len = Math.floor(RATE * Math.max(1.6, Math.min(6, 6.4 - (m - 36) * .085))), b = new AudioBuffer({ length: len, numberOfChannels: 2, sampleRate: RATE }), stiff = 28e-5 * 2 ** ((m - 60) / 16), slow = .55 + Math.max(0, m - 36) * .028;
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch), f0 = f * (ch ? 1.00035 : .99965);
      for (let k = 1; k <= 18; k++) {
        const fk = f0 * k * Math.sqrt(1 + stiff * k * k); if (fk > 11000) break;
        const amp = (.18 + .82 * Math.abs(Math.sin(Math.PI * k / 7.6))) / k ** 1.35, w = 2 * Math.PI * fk / RATE, c = 2 * Math.cos(w); let y1 = Math.sin(-w + ch * .6 * k), y2 = Math.sin(-2 * w + ch * .6 * k);
        let e1 = amp * .72, e2 = amp * .28; const r1 = Math.exp(-slow * (2.6 + k * .75) / RATE), r2 = Math.exp(-slow * (.75 + k * .22) / RATE);
        for (let i = 0; i < len; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; d[i] += y * (e1 + e2); e1 *= r1; e2 *= r2; }
      }
      let low = 0; for (let i = 0; i < 900; i++) { low += ((Math.random() * 2 - 1) - low) * .16; d[i] += low * .55 * Math.exp(-i / 190); }
      for (let i = 0; i < 70; i++) d[i] *= i / 70; for (let i = 0; i < 2400; i++) d[len - 1 - i] *= i / 2400;
    }
    let top = 0; for (const x of b.getChannelData(0)) if (x > top) top = x; else if (-x > top) top = -x; for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] *= .62 / top; }
    made.set(m, b); return b;
  }
  function audio() {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); out = ac.createGain(); out.gain.value = .85;
      const press = ac.createDynamicsCompressor(), room = ac.createConvolver(), wet = ac.createGain(), rate = ac.sampleRate, n = Math.floor(rate * 1.3), ir = ac.createBuffer(2, n, rate); // the echo must have the same rate as the device
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let low = 0; for (let i = 0; i < n; i++) { low += ((Math.random() * 2 - 1) - low) * .35; d[i] = low * Math.exp(-i / rate * 4.6); } }
      room.buffer = ir; wet.gain.value = .22; press.threshold.value = -14; press.ratio.value = 5; out.connect(press); out.connect(room); room.connect(wet).connect(press); press.connect(ac.destination);
    }
    if (ac.state !== 'running') void ac.resume(); return ac;
  }
  function sound(m, vel) {
    const c = audio(), t = c.currentTime; quiet(m, .02); const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = build(m); g.gain.value = vel; f.type = 'lowpass'; f.frequency.value = 900 + vel * vel * 9000 + (m - 48) * 40;
    s.connect(f).connect(g).connect(out); s.start(t); const v = { s, g }; voices.set(m, v); s.onended = () => { if (voices.get(m) === v) voices.delete(m); };
    if (voices.size > 26) quiet(voices.keys().next().value, .05);
  }
  function quiet(m, slow = .11) { const v = voices.get(m); if (!v) return; voices.delete(m); v.g.gain.setTargetAtTime(0, ac.currentTime, slow); try { v.s.stop(ac.currentTime + slow * 7); } catch {} }

  /* ---------- the page ---------- */
  let root, base = 48, whites = [], shift = 0, held = new Map(), codes = new Map(), ptrs = new Map(), kept = new Set(), pedal = false, G = null, rec = null, trail = [], frame = 0, last = 0, note = '', wide = false, box = new Map(), sure = '', later = null;
  const live = () => window.VIEW === 'piano' && !!$('pn-keys'), kbase = () => 48 + shift * 12, letter = m => { const i = m - kbase(); return wide && i >= 0 && i < CODES.length ? cap(i) : ''; };
  const song = () => SONGS.find(s => s.id === S.song), tune = () => { const s = song(); if (s) return { list: notes(s.s), bpm: s.bpm }; const r = S.rec.find(r => r.id === S.song); return r ? { list: r.e.map(([t, m, d]) => ({ m, t: t / 1000, d: d / 1000 })), bpm: 60, mine: true } : null; };
  const stage = () => { const s = song(), r = S.rec.find(r => r.id === S.song), on = G && !G.end; return s ? on ? '<button type="button" class="btn" data-pn="stop">Stop</button>' : `<button type="button" class="btn" data-pn="learn">Learn it</button><button type="button" class="btn alt" data-pn="listen">Listen</button>` : r ? on ? '<button type="button" class="btn" data-pn="stop">Stop</button>' : `<button type="button" class="btn" data-pn="listen">Play it</button><button type="button" class="btn alt" data-pn="drop">${sure === r.id ? 'Press again to delete' : 'Delete'}</button>` : `<button type="button" class="btn${rec ? '' : ' alt'}" data-pn="rec" aria-pressed="${!!rec}">${rec ? 'Stop and save' : 'Record'}</button>`; };
  const bar = () => {
    const opt = (v, t) => `<option value="${esc(v)}"${v === S.song ? ' selected' : ''}>${esc(t)}</option>`;
    return `<label class="pn-song"><span class="sr">Song</span><select id="pn-song" aria-label="Song">${opt('', 'Play freely')}${['Easy', 'Medium', 'Hard'].map(h => `<optgroup label="${h}">${SONGS.filter(s => s.hard === h).map(s => opt(s.id, s.t + (S.done[s.id] != null ? ' ✓' : ''))).join('')}</optgroup>`).join('')}${S.rec.length ? `<optgroup label="My recordings">${S.rec.map(r => opt(r.id, r.n)).join('')}</optgroup>` : ''}</select></label>
      ${song() ? `<select id="pn-slow" aria-label="Speed">${[[.5, 'Slow'], [.75, 'Medium'], [1, 'Full speed']].map(([v, t]) => `<option value="${v}"${v === S.slow ? ' selected' : ''}>${t}</option>`).join('')}</select>` : ''}<div class="pn-go">${stage()}</div>`;
  };
  const hint = () => note || (song() ? wide ? 'Press the letter on the yellow key. The song waits for you.' : 'Press the yellow key. The song waits for you.' : wide ? '<span>Low notes <b>Z</b> to <b>M</b>, high notes <b>Q</b> to <b>]</b></span><span>Hold <b>Space</b> to let notes ring</span><span><b>←</b> <b>→</b> move up or down</span>' : 'Slide your finger along the keys. Use the arrows for lower and higher notes.');
  const top = () => { if ($('pn-bar')) $('pn-bar').innerHTML = bar(); if ($('pn-hint')) $('pn-hint').innerHTML = hint(); };
  function draw() {
    root.innerHTML = `<div class="gm-page pn-page"><header class="dashboard-head gm-head"><button type="button" class="backbtn" data-a="games" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div><h2>Piano</h2></div></header>
      <div id="pn-bar" class="pn-bar"></div>
      <div class="pn-box"><canvas id="pn-fall" aria-hidden="true"></canvas><div id="pn-keys" class="pn-keys" role="group" aria-label="Piano keys" tabindex="-1"></div></div>
      <div class="pn-foot"><div class="pn-move"><button type="button" class="btn alt" data-pn="down" aria-label="Lower notes" title="Lower notes"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button type="button" class="btn alt" data-pn="up" aria-label="Higher notes" title="Higher notes"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div><p id="pn-hint" class="pn-hint" role="status"></p></div></div>`;
    wide = matchMedia('(hover:hover) and (pointer:fine)').matches && innerWidth >= 700; layout(); top(); $('pn-keys').focus({ preventScroll: true });
  }
  const whiteUp = (m, n) => { while (n > 0) { m++; if (!isBlack(m)) n--; } while (n < 0) { m--; if (!isBlack(m)) n++; } return m; };
  function layout() {
    const k = $('pn-keys'); if (!k) return; const w = k.clientWidth, n = Math.max(8, Math.min(22, Math.floor(w / 41))); if (isBlack(base)) base--; base = Math.max(24, Math.min(base, whiteUp(108, 1 - n)));
    whites = [base]; while (whites.length < n) whites.push(whiteUp(whites.at(-1), 1)); const ww = 100 / n, bw = ww * .6; box = new Map(); whites.forEach((m, i) => { box.set(m, [i * ww, ww]); if (i < n - 1 && isBlack(m + 1)) box.set(m + 1, [(i + 1) * ww - bw / 2, bw]); });
    k.innerHTML = [...box].sort((a, b) => isBlack(a[0]) - isBlack(b[0])).map(([m, [x, y]]) => `<button type="button" tabindex="-1" class="${isBlack(m) ? 'pn-b' : 'pn-w'}" data-m="${m}" style="left:${x}%;width:${y}%" aria-label="${name(m)}">${letter(m) ? `<b>${esc(letter(m))}</b>` : ''}${isBlack(m) ? '' : `<small>${m % 12 === 0 || !wide ? name(m) : ''}</small>`}</button>`).join('');
    const c = $('pn-fall'), r = Math.min(2, devicePixelRatio || 1); c.width = Math.round(c.clientWidth * r); c.height = Math.round(c.clientHeight * r);
    marks(); paint(); warm();
  }
  /* the notes on the screen are built ahead, a few at a time, so the first press is quick */
  let warming = 0; function warm() { clearTimeout(warming); const next = [...box.keys()].find(m => !made.has(m)); if (next && live()) { build(next); warming = setTimeout(warm, 25); } }
  const el = m => $('pn-keys')?.querySelector(`[data-m="${m}"]`);
  function marks() { $('pn-keys')?.querySelectorAll('.next').forEach(b => b.classList.remove('next')); if (G && !G.end && G.how === 'learn') el(G.list[G.i].m)?.classList.add('next'); for (const m of held.keys()) el(m)?.classList.add('on'); }
  /* move the keys so that a note is on the screen */
  function show(m, ahead) { if (box.has(m)) return; const l = ahead.length ? ahead : [m], lo = Math.min(m, ...l); base = isBlack(lo) ? lo - 1 : lo; if (whiteUp(base, whites.length - 1) < m) base = isBlack(m) ? m - 1 : m; layout(); }

  function press(m, vel = .75, mine = true) {
    if (m < 21 || m > 108) return; held.set(m, (held.get(m) || 0) + 1); kept.delete(m); sound(m, vel); el(m)?.classList.add('on'); trail.push({ m, a: performance.now(), b: 0 }); if (trail.length > 120) trail.shift(); kick(); if (!mine) return;
    if (rec) { rec.e.push([Math.round(performance.now() - rec.at), m, 0]); if (rec.e.length >= 1200) recordStop(); }
    if (G && !G.end && G.how === 'learn') {
      const want = G.list[G.i].m; if (m !== want) { G.wrong++; const b = el(m); b?.classList.add('bad'); setTimeout(() => b?.classList.remove('bad'), 260); return; }
      G.i++; if (G.i >= G.list.length) return finish(); const go = () => { if (!G || G.end) return; show(G.list[G.i].m, G.list.slice(G.i, G.i + 5).map(x => x.m)); marks(); };
      if (ptrs.size && !box.has(G.list[G.i].m)) { later = go; marks(); } else go(); // the keys never move while a finger is on them
    }
  }
  function release(m) {
    const n = (held.get(m) || 0) - 1; if (n > 0) return held.set(m, n); held.delete(m); el(m)?.classList.remove('on'); const t = trail.findLast(t => t.m === m && !t.b); if (t) t.b = performance.now();
    if (rec) { const e = rec.e.findLast(e => e[1] === m && !e[2]); if (e) e[2] = Math.max(60, Math.round(performance.now() - rec.at - e[0])); }
    if (pedal) kept.add(m); else quiet(m);
  }
  const foot = on => { pedal = on; if (!on) { for (const m of kept) quiet(m); kept.clear(); } $('pn-keys')?.classList.toggle('ring', on); };
  const lift = () => { for (const m of [...held.keys()]) { held.set(m, 1); release(m); } codes.clear(); ptrs.clear(); later = null; foot(false); };

  /* ---------- songs ---------- */
  function start(how) {
    const t = tune(); if (!t?.list.length) return; audio(); lift(); note = ''; G = { ...t, how, i: 0, pos: -1.5, wrong: 0, offs: [] }; shift = 0;
    const all = t.list.map(x => x.m); base = wide ? 48 : 60; layout(); if (!box.has(all[0])) show(all[0], all.slice(0, 5)); marks(); top(); kick();
  }
  function finish() {
    const w = G.wrong; G.end = true; if (G.how === 'learn' && song()) { const b = S.done[S.song]; S.done[S.song] = b == null ? w : Math.min(b, w); save(); note = w ? `You played the whole song, with ${w} wrong ${w === 1 ? 'note' : 'notes'}.` : 'You played the whole song with no wrong notes.'; }
    marks(); top();
  }
  function stop() { if (G) for (const o of G.offs) release(o.m); G = null; marks(); top(); paint(); }
  function recordStop() {
    lift(); const e = rec.e.map(x => [x[0] - rec.e[0][0], x[1], x[2] || 200]); rec = null; if (!e.length) { note = 'Nothing was played, so nothing was saved.'; return top(); }
    let n = 1; while (S.rec.some(r => r.n === 'My song ' + n)) n++; const r = { id: 'r' + Date.now().toString(36), n: 'My song ' + n, at: Date.now(), e }; S.rec = [r, ...S.rec].slice(0, 12); S.song = r.id; note = save() ? `Saved as ${r.n}.` : 'This browser is full, so it could not be saved.'; top();
  }

  /* ---------- the falling notes ---------- */
  const kick = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  function tick(now) {
    frame = 0; if (!live()) return leave(); const dt = Math.min(.08, (now - last) / 1000); last = now;
    if (G && !G.end) {
      const rate = G.bpm / 60 * (G.mine ? 1 : S.slow);
      if (G.how === 'learn') { const to = G.list[G.i].t; G.pos = Math.min(to, G.pos + Math.max(rate, (to - G.pos) * 5) * dt); }
      else {
        G.pos += rate * dt; G.offs = G.offs.filter(o => { if (o.t > G.pos) return true; release(o.m); return false; });
        while (G.i < G.list.length && G.list[G.i].t <= G.pos) { const x = G.list[G.i++]; show(x.m, G.list.slice(G.i - 1, G.i + 4).map(y => y.m)); const o = G.offs.findIndex(o => o.m === x.m); if (o >= 0) { release(x.m); G.offs.splice(o, 1); } press(x.m, .7, false); G.offs.push({ m: x.m, t: x.t + x.d * .92 }); }
        if (G.i >= G.list.length && !G.offs.length) finish();
      }
    }
    trail = trail.filter(t => !t.b || now - t.b < 4000); paint(); if (G && !G.end || trail.length) kick();
  }
  function paint() {
    const c = $('pn-fall'); if (!c) return; const x = c.getContext('2d'), r = c.width / Math.max(1, c.clientWidth), W = c.clientWidth, H = c.clientHeight, css = getComputedStyle(c); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, W, H);
    x.fillStyle = css.getPropertyValue('--pn-line'); for (const m of whites) if (m % 12 === 0) x.fillRect(box.get(m)[0] / 100 * W, 0, 1, H);
    const at = (m, y, h, fill, text) => { const b = box.get(m); if (!b || y > H || y + h < 0) return; const l = b[0] / 100 * W + 1.5, w = b[1] / 100 * W - 3; x.fillStyle = fill; x.beginPath(); x.roundRect(l, y, w, Math.max(4, h), 4); x.fill(); if (text && h > 17 && w > 12) { x.fillStyle = fill === '#e2ad27' ? '#2b1f00' : '#fff'; x.font = '700 14px system-ui,sans-serif'; x.textAlign = 'center'; x.fillText(text, l + w / 2, y + h - 6); } };
    if (G && !G.end) { const px = H / (G.mine ? 2.5 : 4); G.list.forEach((n, i) => { if (G.how === 'learn' && i < G.i) return; const bottom = H - (n.t - G.pos) * px, h = n.d * px - 3; if (bottom < 0 || bottom - h > H) return; at(n.m, bottom - h, Math.min(h, H - bottom + h), G.how === 'learn' && i === G.i ? '#e2ad27' : isBlack(n.m) ? '#1f4680' : '#3f74bf', letter(n.m) || name(n.m).slice(0, -1)); }); }
    else { const now = performance.now(), v = H / 2600; for (const t of trail) { const y = H - (now - t.a) * v, e = t.b ? H - (now - t.b) * v : H; at(t.m, y, e - y, isBlack(t.m) ? '#1f4680' : '#3f74bf'); } }
  }
  function leave() { if (rec) rec = null; lift(); G = null; trail = []; clearTimeout(warming); for (const m of [...voices.keys()]) quiet(m, .2); if (ac?.state === 'running') setTimeout(() => { if (!live()) void ac.suspend(); }, 900); }

  /* ---------- hands ---------- */
  const move = n => { shift = Math.max(-1, Math.min(2, shift + n)); lift(); if (wide) base = kbase(); else base = whiteUp(base, n * 4); layout(); };
  function tap(e) {
    const b = e.target.closest('[data-pn]'); if (!b) return; const k = b.dataset.pn; if (k !== 'drop') sure = '';
    if (k === 'learn' || k === 'listen') start(k); else if (k === 'stop') { note = ''; stop(); } else if (k === 'down' || k === 'up') move(k === 'up' ? 1 : -1);
    else if (k === 'rec') { if (rec) recordStop(); else { audio(); note = 'Recording. Play now.'; rec = { at: performance.now(), e: [] }; top(); } }
    else if (k === 'drop') { if (sure === S.song) { S.rec = S.rec.filter(r => r.id !== S.song); S.song = ''; sure = ''; save(); note = 'Deleted.'; } else sure = S.song; top(); }
    if (e.detail) $('pn-keys')?.focus({ preventScroll: true });
  }
  function change(e) { const t = e.target; if (t.id === 'pn-song') { if (rec) rec = null; note = ''; sure = ''; stop(); S.song = t.value; save(); top(); $('pn-keys').focus({ preventScroll: true }); } else if (t.id === 'pn-slow') { S.slow = +t.value; save(); $('pn-keys').focus({ preventScroll: true }); } }
  const under = e => { const k = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#pn-keys [data-m]'); return k ? [+k.dataset.m, k.getBoundingClientRect()] : null; }, hard = (e, r) => Math.max(.4, Math.min(1, .45 + (e.clientY - r.top) / r.height * .5));
  function down(e) { const h = e.target.closest('#pn-keys') && under(e); if (!h || e.button) return; e.preventDefault(); try { e.target.releasePointerCapture(e.pointerId); } catch {} $('pn-keys').focus({ preventScroll: true }); ptrs.set(e.pointerId, h[0]); press(h[0], hard(e, h[1])); }
  window.addEventListener('pointermove', e => { if (!ptrs.has(e.pointerId) || !live()) return; const was = ptrs.get(e.pointerId), h = under(e), m = h ? h[0] : null; if (m === was) return; if (was != null) release(was); ptrs.set(e.pointerId, m); if (m != null) press(m, hard(e, h[1])); });
  const up = e => { if (!ptrs.has(e.pointerId)) return; const m = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); if (m != null) release(m); if (!ptrs.size && later) { const go = later; later = null; go(); } };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); window.addEventListener('blur', () => { if (live()) lift(); });
  const typing = t => !!t?.closest?.('input,textarea,select,[contenteditable=true],[role=dialog],dialog');
  /* the piano hears a key before the page's own shortcuts do, but never while somebody is typing */
  window.addEventListener('keydown', e => {
    if (!live() || e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return; const i = CODES.indexOf(e.code), space = e.code === 'Space' && !e.target.closest?.('button,a,summary'), arrow = !G && (e.code === 'ArrowLeft' || e.code === 'ArrowRight');
    if (i < 0 && !space && !arrow) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
    if (space) foot(true); else if (arrow) move(e.code === 'ArrowRight' ? 1 : -1); else if (!codes.has(e.code)) { const m = kbase() + i; codes.set(e.code, m); press(m, e.shiftKey ? 1 : .75); }
  }, true);
  window.addEventListener('keyup', e => { if (e.code === 'Space' && pedal) foot(false); const m = codes.get(e.code); if (m != null) { codes.delete(e.code); release(m); } }, true);
  let sized = 0; window.addEventListener('resize', () => { clearTimeout(sized); sized = setTimeout(() => { if (live()) { wide = matchMedia('(hover:hover) and (pointer:fine)').matches && innerWidth >= 700; layout(); top(); } }, 120); });

  window.pianoMount = () => {
    root = document.getElementById('app'); if (typeof setAppView === 'function') setAppView('piano'); S = read(); if (S.song && !tune()) S.song = ''; G = null; rec = null; note = ''; sure = ''; trail = []; shift = 0; wide = matchMedia('(hover:hover) and (pointer:fine)').matches && innerWidth >= 700; base = wide ? 48 : 60; draw();
    for (const [t, f] of [['click', tap], ['change', change], ['pointerdown', down]]) { root.removeEventListener(t, root['_pn' + t]); root['_pn' + t] = e => { if (window.VIEW === 'piano') f(e); }; root.addEventListener(t, root['_pn' + t]); }
  };
  window.pianoTest = { get S() { return S; }, get G() { return G; }, voices, made, box: () => box, SONGS, notes, build };
})();
