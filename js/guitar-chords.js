/* LockInLah — Interactive Guitar Chords, Progression Trainer & Mic Tuner (100% Offline) */
(function(){
  const OPEN_MIDI = [40, 45, 50, 55, 59, 64]; // E2 A2 D3 G3 B3 E4
  const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'];
  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  /* frets: [E, A, D, G, B, e] (-1 = muted, 0 = open, 1.. = fret), fingers: [0..4] */
  const CHORDS = {
    C:     { frets: [-1,3,2,0,1,0], fingers: [0,3,2,0,1,0], cat: 'Major' },
    D:     { frets: [-1,-1,0,2,3,2], fingers: [0,0,0,1,3,2], cat: 'Major' },
    E:     { frets: [0,2,2,1,0,0], fingers: [0,2,3,1,0,0], cat: 'Major' },
    F:     { frets: [1,3,3,2,1,1], fingers: [1,3,4,2,1,1], cat: 'Major', barre: 1 },
    G:     { frets: [3,2,0,0,0,3], fingers: [2,1,0,0,0,3], cat: 'Major' },
    A:     { frets: [-1,0,2,2,2,0], fingers: [0,0,1,2,3,0], cat: 'Major' },
    B:     { frets: [-1,2,4,4,4,2], fingers: [0,1,2,3,4,1], cat: 'Major', barre: 2 },
    Am:    { frets: [-1,0,2,2,1,0], fingers: [0,0,2,3,1,0], cat: 'Minor' },
    Dm:    { frets: [-1,-1,0,2,3,1], fingers: [0,0,0,2,3,1], cat: 'Minor' },
    Em:    { frets: [0,2,2,0,0,0], fingers: [0,2,3,0,0,0], cat: 'Minor' },
    Bm:    { frets: [-1,2,4,4,3,2], fingers: [0,1,3,4,2,1], cat: 'Minor', barre: 2 },
    'F#m': { frets: [2,4,4,2,2,2], fingers: [1,3,4,1,1,1], cat: 'Minor', barre: 2 },
    Cmaj7: { frets: [-1,3,2,0,0,0], fingers: [0,3,2,0,0,0], cat: '7th & Color' },
    G7:    { frets: [3,2,0,0,0,1], fingers: [3,2,0,0,0,1], cat: '7th & Color' },
    D7:    { frets: [-1,-1,0,2,1,2], fingers: [0,0,0,2,1,3], cat: '7th & Color' },
    A7:    { frets: [-1,0,2,0,2,0], fingers: [0,0,2,0,3,0], cat: '7th & Color' },
    E7:    { frets: [0,2,0,1,0,0], fingers: [0,2,0,1,0,0], cat: '7th & Color' },
    Cadd9: { frets: [-1,3,2,0,3,3], fingers: [0,2,1,0,3,4], cat: '7th & Color' },
    Dsus4: { frets: [-1,-1,0,2,3,3], fingers: [0,0,0,1,2,3], cat: '7th & Color' },
    Asus2: { frets: [-1,0,2,2,0,0], fingers: [0,0,1,2,0,0], cat: '7th & Color' }
  };

  const PROGRESSIONS = [
    { name: 'Pop Classic (I–V–vi–IV)', chords: ['C','G','Am','F'] },
    { name: 'Anime Royal Road (IV–V–iii–vi)', chords: ['F','G','Em','Am'] },
    { name: 'Acoustic Warmth (G–D–Em–C)', chords: ['G','D','Em','C'] },
    { name: 'Indie Folk (Am–F–C–G)', chords: ['Am','F','C','G'] },
    { name: 'Blues Turnaround (E7–A7–E7–B)', chords: ['E7','A7','E7','B'] },
    { name: 'Smooth Jazz (Dm–G7–Cmaj7–A7)', chords: ['Dm','G7','Cmaj7','A7'] }
  ];

  const midiToFreq = m => 440 * Math.pow(2, (m - 69) / 12);
  let audioCtx = null;
  function getCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function pluckNote(freq, delay = 0, duration = 1.6, gainVal = 0.22) {
    const ctx = getCtx();
    const now = ctx.currentTime + delay;
    const osc1 = ctx.createOscillator(), osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    osc1.type = 'triangle'; osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 1.0015, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(4200, freq * 7), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.4), now + duration * 0.85);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    const g2 = ctx.createGain(); g2.gain.value = 0.28;
    osc1.connect(filter); osc2.connect(g2); g2.connect(filter);
    filter.connect(gain); gain.connect(ctx.destination);
    osc1.start(now); osc2.start(now);
    osc1.stop(now + duration + 0.04); osc2.stop(now + duration + 0.04);
  }

  function strumChord(name, arpeggio = false) {
    const c = CHORDS[name]; if (!c) return;
    const step = arpeggio ? 0.14 : 0.036;
    let d = 0;
    c.frets.forEach((f, i) => {
      if (f < 0) return;
      pluckNote(midiToFreq(OPEN_MIDI[i] + f), d, arpeggio ? 1.8 : 2.1, 0.18);
      d += step;
    });
  }

  const STATE = {
    tab: 'chords', chord: 'C', progIdx: 0, bpm: 92,
    progPlaying: false, progStep: -1, progTimer: null,
    tunerOn: false, tunerStream: null, tunerRAF: 0,
    tunerNote: '—', tunerFreq: 0, tunerCents: 0, tunerErr: ''
  };

  function stopProg() {
    STATE.progPlaying = false; STATE.progStep = -1;
    if (STATE.progTimer) { clearInterval(STATE.progTimer); STATE.progTimer = null; }
  }

  function stopTuner() {
    STATE.tunerOn = false;
    if (STATE.tunerRAF) { cancelAnimationFrame(STATE.tunerRAF); STATE.tunerRAF = 0; }
    if (STATE.tunerStream) { STATE.tunerStream.getTracks().forEach(t => t.stop()); STATE.tunerStream = null; }
  }

  function autoCorrelate(buf, sampleRate) {
    let rms = 0;
    for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / buf.length);
    if (rms < 0.014) return -1;
    let r1 = 0, r2 = buf.length - 1, thres = 0.2;
    for (let i = 0; i < buf.length / 2; i++) if (Math.abs(buf[i]) < thres) { r1 = i; break; }
    for (let i = 1; i < buf.length / 2; i++) if (Math.abs(buf[buf.length - i]) < thres) { r2 = buf.length - i; break; }
    const slice = buf.slice(r1, r2), size = slice.length;
    if (size < 32) return -1;
    const c = new Float32Array(size);
    for (let i = 0; i < size; i++) for (let j = 0; j < size - i; j++) c[i] += slice[j] * slice[j + i];
    let d = 0; while (d < size - 1 && c[d] > c[d + 1]) d++;
    let maxVal = -1, maxPos = -1;
    for (let i = d; i < size; i++) if (c[i] > maxVal) { maxVal = c[i]; maxPos = i; }
    if (maxPos <= 0) return -1;
    return sampleRate / maxPos;
  }

  async function startTuner() {
    STATE.tunerErr = '';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      STATE.tunerStream = stream; STATE.tunerOn = true;
      const ctx = getCtx();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      src.connect(analyser);
      const buf = new Float32Array(analyser.fftSize);
      const tick = () => {
        if (!STATE.tunerOn || (typeof VIEW !== 'undefined' && VIEW !== 'guitar')) { stopTuner(); return; }
        analyser.getFloatTimeDomainData(buf);
        const freq = autoCorrelate(buf, ctx.sampleRate);
        if (freq > 65 && freq < 1000) {
          const midiF = 69 + 12 * Math.log2(freq / 440);
          const midiR = Math.round(midiF);
          const cents = Math.round((midiF - midiR) * 100);
          STATE.tunerNote = NOTE_NAMES[(midiR % 12 + 12) % 12] + (Math.floor(midiR / 12) - 1);
          STATE.tunerFreq = freq;
          STATE.tunerCents = Math.max(-50, Math.min(50, cents));
          const nEl = document.getElementById('gt-tn-note');
          const fEl = document.getElementById('gt-tn-freq');
          const needle = document.getElementById('gt-tn-needle');
          const stEl = document.getElementById('gt-tn-st');
          if (nEl) nEl.textContent = STATE.tunerNote;
          if (fEl) fEl.textContent = freq.toFixed(1) + ' Hz';
          if (needle) needle.style.left = (50 + STATE.tunerCents) + '%';
          if (stEl) {
            const ok = Math.abs(STATE.tunerCents) <= 6;
            stEl.textContent = ok ? 'In tune ✓' : (STATE.tunerCents < 0 ? 'Too flat (tune up ↑)' : 'Too sharp (tune down ↓)');
            stEl.style.color = ok ? 'var(--ok,#22c55e)' : 'var(--co)';
          }
        }
        STATE.tunerRAF = requestAnimationFrame(tick);
      };
      guitarPage();
      STATE.tunerRAF = requestAnimationFrame(tick);
    } catch (e) {
      STATE.tunerErr = 'Microphone access denied or unavailable.';
      stopTuner(); guitarPage();
    }
  }

  function chordDiagramSVG(name) {
    const c = CHORDS[name];
    if (!c) return '';
    const W = 240, H = 260, left = 44, top = 46, strGap = 32, fretGap = 38;
    const maxF = Math.max(4, ...c.frets);
    const minF = Math.min(...c.frets.filter(f => f > 0), 1);
    const baseFret = maxF > 5 ? minF : 1;

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:min(250px,100%);height:auto;display:block;margin:0 auto;color:var(--ink)">`;
    if (baseFret === 1) {
      svg += `<rect x="${left}" y="${top - 4}" width="${strGap * 5}" height="6" rx="2" fill="currentColor"/>`;
    } else {
      svg += `<text x="${left - 24}" y="${top + fretGap * 0.65}" font-size="13" font-weight="700" fill="var(--co)">${baseFret}fr</text>`;
    }
    for (let f = 0; f <= 5; f++) {
      const y = top + f * fretGap;
      svg += `<line x1="${left}" y1="${y}" x2="${left + strGap * 5}" y2="${y}" stroke="currentColor" stroke-opacity=".28" stroke-width="${f === 0 ? 2 : 1.5}"/>`;
    }
    for (let s = 0; s < 6; s++) {
      const x = left + s * strGap;
      svg += `<line x1="${x}" y1="${top}" x2="${x}" y2="${top + fretGap * 5}" stroke="currentColor" stroke-opacity=".6" stroke-width="${2.4 - s * 0.25}"/>`;
      svg += `<text x="${x}" y="${top + fretGap * 5 + 18}" text-anchor="middle" font-size="12" fill="var(--mut)">${STRING_NAMES[s]}</text>`;
      const fr = c.frets[s];
      if (fr === -1) {
        svg += `<text x="${x}" y="${top - 14}" text-anchor="middle" font-size="15" font-weight="700" fill="var(--no,#ef4444)">×</text>`;
      } else if (fr === 0) {
        svg += `<circle cx="${x}" cy="${top - 19}" r="6" fill="none" stroke="var(--co)" stroke-width="2.2"/>`;
      } else {
        const y = top + (fr - baseFret + 0.5) * fretGap;
        svg += `<g class="gt-dot" data-str="${s}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="11" fill="var(--co)"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--bg)">${c.fingers[s] || ''}</text></g>`;
      }
      if (fr >= 0) {
        svg += `<rect x="${x - 13}" y="${top - 28}" width="26" height="${fretGap * 5 + 32}" fill="transparent" class="gt-str-hit" data-str="${s}" style="cursor:pointer"/>`;
      }
    }
    svg += '</svg>';
    return svg;
  }

  window.guitarPage = function guitarPage() {
    if (typeof setAppView === 'function') setAppView('guitar'); else if (typeof VIEW !== 'undefined') VIEW = 'guitar';
    const root = document.getElementById('app');
    if (!root) return;

    const prog = PROGRESSIONS[STATE.progIdx];
    const cats = ['Major', 'Minor', '7th & Color'];

    root.innerHTML = `<div class="gm-page" style="max-width:960px;margin:0 auto">
      <header class="dashboard-head gm-head">
        <div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap">
          <button type="button" class="backbtn" data-a="games" title="Back to Games" aria-label="Back to Games"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <div><h2 style="margin:0">Music Chords &amp; Guitar</h2><p class="mut" style="margin:0;font-size:12.5px">Offline chord diagrams · Web Audio guitar synth · Progression trainer · Mic tuner</p></div>
        </div>
      </header>

      <div class="chips" style="margin-bottom:14px">
        <button type="button" class="chip${STATE.tab === 'chords' ? ' on' : ''}" data-gt-tab="chords">Chord Library</button>
        <button type="button" class="chip${STATE.tab === 'prog' ? ' on' : ''}" data-gt-tab="prog">Progression Trainer</button>
        <button type="button" class="chip${STATE.tab === 'tuner' ? ' on' : ''}" data-gt-tab="tuner">Guitar Tuner</button>
      </div>

      ${STATE.tab === 'chords' ? `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px;align-items:start">
          <section class="card" style="padding:16px;text-align:center">
            <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:8px">
              <h3 style="margin:0;font-size:24px">${STATE.chord}</h3>
              <div class="row" style="gap:6px">
                <button type="button" class="btn" id="gt-strum" style="min-height:36px;padding:5px 14px">▶ Strum</button>
                <button type="button" class="btn alt" id="gt-arp" style="min-height:36px;padding:5px 12px">Arpeggio</button>
              </div>
            </div>
            ${chordDiagramSVG(STATE.chord)}
            <p class="mut" style="font-size:12px;margin:8px 0 0">Tap any string on the fretboard to pluck it individually.</p>
          </section>
          <section class="card" style="padding:14px;display:grid;gap:12px">
            ${cats.map(cat => `<div><p class="lbl" style="margin:0 0 6px">${cat}</p><div class="chips">${Object.entries(CHORDS).filter(([, v]) => v.cat === cat).map(([k]) => `<button type="button" class="chip${STATE.chord === k ? ' on' : ''}" data-gt-chord="${k}" style="min-width:48px">${k}</button>`).join('')}</div></div>`).join('')}
          </section>
        </div>
      ` : STATE.tab === 'prog' ? `
        <section class="card" style="padding:16px;display:grid;gap:14px">
          <div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <label style="flex:1 1 220px;display:grid;gap:4px;font-size:12.5px"><span class="mut">Progression</span>
              <select id="gt-prog-sel" style="min-height:38px;border-radius:10px;padding:6px 10px;background:var(--bg);color:var(--ink);border:1px solid var(--line)">
                ${PROGRESSIONS.map((p, i) => `<option value="${i}"${i === STATE.progIdx ? ' selected' : ''}>${p.name}</option>`).join('')}
              </select>
            </label>
            <label style="flex:0 1 180px;display:grid;gap:4px;font-size:12.5px"><span class="mut">Tempo: <b id="gt-bpm-val">${STATE.bpm}</b> BPM</span>
              <input id="gt-bpm" type="range" min="55" max="150" value="${STATE.bpm}">
            </label>
            <button type="button" class="btn" id="gt-prog-toggle" style="margin-top:16px;min-height:38px;padding:6px 16px">${STATE.progPlaying ? '⏹ Stop' : '▶ Play loop'}</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px">
            ${prog.chords.map((ch, idx) => `<div class="card" data-prog-box="${idx}" style="padding:12px;text-align:center;cursor:pointer;border-color:${STATE.progStep === idx ? 'var(--co)' : 'var(--line)'};box-shadow:${STATE.progStep === idx ? '0 0 0 2px color-mix(in srgb,var(--co) 35%,transparent)' : 'none'}">
              <div style="font-size:20px;font-weight:800;margin-bottom:6px">${ch}</div>
              ${chordDiagramSVG(ch)}
            </div>`).join('')}
          </div>
        </section>
      ` : `
        <section class="card" style="padding:18px;display:grid;gap:14px;text-align:center;max-width:520px;margin:0 auto">
          <div>
            <div id="gt-tn-note" style="font-size:52px;font-weight:800;line-height:1.1">${STATE.tunerNote}</div>
            <div id="gt-tn-freq" class="mut" style="font-size:14px">${STATE.tunerFreq ? STATE.tunerFreq.toFixed(1) + ' Hz' : 'Tap Start Tuner and pluck a string'}</div>
            <div id="gt-tn-st" style="font-size:13.5px;font-weight:600;margin-top:4px;min-height:20px">${STATE.tunerOn ? 'Listening…' : ''}</div>
          </div>
          <div style="position:relative;height:14px;border-radius:99px;background:var(--bg);border:1px solid var(--line);overflow:hidden">
            <div style="position:absolute;left:50%;top:0;bottom:0;width:2px;background:var(--ok,#22c55e);transform:translateX(-50%)"></div>
            <div id="gt-tn-needle" style="position:absolute;left:${50 + STATE.tunerCents}%;top:1px;bottom:1px;width:10px;border-radius:99px;background:var(--co);transform:translateX(-50%);transition:left .08s linear"></div>
          </div>
          <div class="row" style="justify-content:center;gap:8px">
            <button type="button" class="btn" id="gt-tn-btn">${STATE.tunerOn ? '⏹ Stop Tuner' : '🎙 Start Mic Tuner'}</button>
          </div>
          ${STATE.tunerErr ? `<p style="color:var(--no,#ef4444);margin:0;font-size:13px">${STATE.tunerErr}</p>` : ''}
          <div>
            <p class="lbl" style="margin:6px 0 8px">Reference tones (Standard E A D G B e)</p>
            <div class="chips" style="justify-content:center">
              ${OPEN_MIDI.map((m, i) => `<button type="button" class="chip" data-gt-ref="${m}" style="min-width:48px">${STRING_NAMES[i]}</button>`).join('')}
            </div>
          </div>
        </section>
      `}
    </div>`;

    root.querySelectorAll('[data-gt-tab]').forEach(b => b.addEventListener('click', () => {
      stopProg(); if (b.dataset.gtTab !== 'tuner') stopTuner();
      STATE.tab = b.dataset.gtTab; guitarPage();
    }));

    root.querySelectorAll('[data-gt-chord]').forEach(b => b.addEventListener('click', () => {
      STATE.chord = b.dataset.gtChord; strumChord(STATE.chord); guitarPage();
    }));
    root.querySelector('#gt-strum')?.addEventListener('click', () => strumChord(STATE.chord, false));
    root.querySelector('#gt-arp')?.addEventListener('click', () => strumChord(STATE.chord, true));
    root.querySelectorAll('.gt-str-hit').forEach(el => el.addEventListener('click', () => {
      const s = Number(el.dataset.str), f = CHORDS[STATE.chord].frets[s];
      if (f >= 0) pluckNote(midiToFreq(OPEN_MIDI[s] + f), 0, 1.8, 0.24);
    }));

    root.querySelector('#gt-prog-sel')?.addEventListener('change', e => {
      stopProg(); STATE.progIdx = Number(e.target.value); guitarPage();
    });
    root.querySelector('#gt-bpm')?.addEventListener('input', e => {
      STATE.bpm = Number(e.target.value);
      const v = document.getElementById('gt-bpm-val'); if (v) v.textContent = STATE.bpm;
      if (STATE.progPlaying) { stopProg(); startProg(); }
    });
    const startProg = () => {
      const chords = PROGRESSIONS[STATE.progIdx].chords;
      STATE.progPlaying = true; STATE.progStep = 0;
      const playStep = () => {
        if (!STATE.progPlaying || (typeof VIEW !== 'undefined' && VIEW !== 'guitar')) { stopProg(); return; }
        strumChord(chords[STATE.progStep]);
        root.querySelectorAll('[data-prog-box]').forEach((box, idx) => {
          box.style.borderColor = idx === STATE.progStep ? 'var(--co)' : 'var(--line)';
          box.style.boxShadow = idx === STATE.progStep ? '0 0 0 2px color-mix(in srgb,var(--co) 35%,transparent)' : 'none';
        });
        STATE.progStep = (STATE.progStep + 1) % chords.length;
      };
      playStep();
      STATE.progTimer = setInterval(playStep, Math.round((60000 / STATE.bpm) * 2));
    };
    root.querySelector('#gt-prog-toggle')?.addEventListener('click', () => {
      if (STATE.progPlaying) { stopProg(); guitarPage(); }
      else { startProg(); const btn = document.getElementById('gt-prog-toggle'); if (btn) btn.textContent = '⏹ Stop'; }
    });
    root.querySelectorAll('[data-prog-box]').forEach(box => box.addEventListener('click', () => {
      const ch = PROGRESSIONS[STATE.progIdx].chords[Number(box.dataset.progBox)];
      if (ch) strumChord(ch);
    }));

    root.querySelector('#gt-tn-btn')?.addEventListener('click', () => {
      if (STATE.tunerOn) { stopTuner(); guitarPage(); } else startTuner();
    });
    root.querySelectorAll('[data-gt-ref]').forEach(b => b.addEventListener('click', () => {
      pluckNote(midiToFreq(Number(b.dataset.gtRef)), 0, 2.2, 0.25);
    }));
  };
})();
