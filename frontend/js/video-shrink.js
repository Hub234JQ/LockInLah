/* LockInLah — "Make smaller" tab of Smart Watch Folder. The page part: files, names, queue and results.
   The work is done in frontend/js/video-shrink-worker.js, on this device. Originals are only read, never changed or deleted. */
(function () {
  /* ---------- names: "Title - Episode 03 - 720p" ---------- */
  const JUNK = /\b(?:x ?26[45]|h ?26[45]|hevc|avc|av1|vp9|10 ?bits?|8 ?bits?|web ?-?dl|web ?-?rip|web|blu ?-?ray|b[dr] ?-?rip|dvd ?-?rip|hdtv|aac|flac|opus|ddp? ?\d(?: ?\d)?|dual audio|multi ?subs?|60 ?fps|uhd|fhd)\b/gi;
  const SIZE = /\b(?:\d{3,4}p|4k|\d{3,4} ?[x×] ?\d{3,4})\b/gi;
  const FIND = [
    [/\bs(?:eason)? ?(\d{1,2}) ?[-. ]? ?e(?:p(?:isode)?)? ?(\d{1,4})\b/i, m => ({ season: +m[1], number: +m[2] })],
    [/\bep(?:isode|s)?[ .#-]*(\d{1,4})\b/i, m => ({ number: +m[1] })], [/\bpart[ .#-]*(\d{1,3})\b/i, m => ({ number: +m[1], word: 'Part' })], [/\b(?:vol(?:ume)?)[ .#-]*(\d{1,3})\b/i, m => ({ number: +m[1], word: 'Volume' })],
    [/\be(\d{1,3})\b/i, m => ({ number: +m[1] })], [/(?: - |#)(\d{1,3})(?=$| )(?:v\d)?/, m => ({ number: +m[1] })], [/ (\d{1,3})(?:v\d)?$/, m => ({ number: +m[1] })], [/^(\d{1,3})(?= - |$)/, m => ({ number: +m[1] })]
  ];
  const tidy = s => s.replace(/\(\s*\)|\[\s*\]/g, ' ').replace(/\s+/g, ' ').replace(/^[\s\-–_.,]+|[\s\-–_.,]+$/g, '');
  const safe = s => tidy(String(s).replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')).slice(0, 150).trim() || 'Video';
  function read(name, folder = '') {
    let s = name.replace(/\.[^.]+$/, ''); if (!/ /.test(s)) s = s.replace(/[._]+/g, ' ').replace(/ /.test(s.replace(/[._]+/g, ' ')) ? /(?!)/ : /-+/g, ' '); else s = s.replace(/_+/g, ' ');
    s = tidy(s.replace(SIZE, ' ').replace(/^\s*\[[^\]]*\]/, ' ').replace(JUNK, ' ').replace(/\[[^\]]*\]/g, ' '));
    for (const [find, get] of FIND) {
      const m = find.exec(s); if (!m) continue; const before = tidy(s.slice(0, m.index)), after = tidy(s.slice(m.index + m[0].length));
      return { title: polish(before || folder || after || 'Video'), extra: before || folder ? after : '', word: 'Episode', season: 0, ...get(m) };
    }
    return { title: polish(s || folder || 'Video'), extra: '', word: '', season: 0, number: null };
  }
  const polish = t => t === t.toLowerCase() ? t.replace(/(^|[\s(])\p{L}/gu, c => c.toUpperCase()) : t;
  /* fills in .name for a list of { title, season, word, number, extra, height, custom } */
  function label(list) {
    const same = x => [x.title.toLowerCase(), x.season, x.word, x.number, x.extra.toLowerCase()].join('|'), count = {}, wide = {};
    for (const x of list) { count[same(x)] = (count[same(x)] || 0) + 1; const t = x.title.toLowerCase(); wide[t] = Math.max(wide[t] || 2, String(x.number ?? '').length); }
    for (const x of list) x.name = x.custom || safe([x.title, x.number == null ? '' : `${x.season > 1 ? `Season ${String(x.season).padStart(2, '0')} ` : ''}${x.word} ${String(x.number).padStart(wide[x.title.toLowerCase()], '0')}`, x.extra, count[same(x)] > 1 && x.height ? x.height + 'p' : ''].filter(Boolean).join(' - '));
    return list.sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }) || a.season - b.season || a.word.localeCompare(b.word) || (a.number ?? 0) - (b.number ?? 0) || (a.height || 0) - (b.height || 0));
  }
  if (typeof module !== 'undefined') { module.exports = { read, label, safe }; return; }

  /* ---------- state: kept while you look at other pages ---------- */
  const KEY = 'rq-shrink', FORMATS = { avc: ['Plays everywhere', 'H.264. Works on almost any phone, computer and chat app.'], hevc: ['Sharper on newer phones', 'HEVC. Plays on iPhones and most phones and TVs from 2017 on. Not in every browser.'], av1: ['Sharpest for its size', 'AV1. Plays in Chrome, Edge, Firefox, VLC and most phones from 2022 on.'] };
  const HOW = { half: ['Half the size', 'Quick. Usually still looks good on a phone or laptop.', { kind: 'share', share: 0.5 }], quarter: ['A quarter of the size', 'Quick. The picture gets smaller too when that keeps it clearer.', { kind: 'share', share: 0.25 }],
    mb25: ['Under 25 MB', 'Quick. Fits most email limits.', { kind: 'under', bytes: 25e6 }], mb10: ['Under 10 MB', 'Quick. For chats and forms with a small limit.', { kind: 'under', bytes: 10e6 }],
    same: ['Looks the same', 'Slow. Checks the quality of every scene, and keeps the original if it cannot get smaller.', null] };
  const S = { list: [], want: 'avc', how: 'half', sort: false, folder: null, now: null, worker: null, paused: false, note: '', el: null, awake: null, looking: null };
  try { const k = JSON.parse(localStorage.getItem(KEY)) || {}; if (FORMATS[k.want] && k.how) S.want = k.want; if (HOW[k.how]) S.how = k.how; S.sort = !!k.sort; } catch {}
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ want: S.want, how: S.how, sort: S.sort })); } catch {} };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mb = n => n >= 1e9 ? (n / 1e9).toFixed(2) + ' GB' : n >= 1e8 ? Math.round(n / 1e6) + ' MB' : (n / 1e6).toFixed(1) + ' MB';
  const span = s => s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min` : s >= 90 ? Math.round(s / 60) + ' min' : Math.max(1, Math.round(s)) + ' s';
  const clock = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600); return (h ? h + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0'); };
  const able = () => 'VideoEncoder' in window && !!navigator.storage?.getDirectory && 'WebAssembly' in window;
  const isVideo = n => /\.(mp4|webm|m4v|mov|mkv)$/i.test(n);
  const LABEL = { done: 'Smaller', fine: 'Already small enough', larger: 'Kept original - output was larger', review: 'Needs review', failed: 'Needs review', cancelled: 'Cancelled', wait: 'Waiting' };
  const newWorker = () => new Worker('./frontend/js/video-shrink-worker.js?v=1', { type: 'module' });
  const newFitter = () => new Worker('./frontend/js/video-fit-worker.js?v=1', { type: 'module' });
  const guess = x => { const g = HOW[S.how][2]; return !g ? 0 : g.kind === 'share' ? x.file.size * g.share : Math.min(x.file.size, g.bytes); };
  let count = 0;

  async function add(files) {
    let skipped = 0, again = 0;
    for (const { file, folder } of files) {
      if (!isVideo(file.name) || !file.size) { skipped++; continue; }
      if (S.list.some(x => x.file.name === file.name && x.file.size === file.size && x.file.lastModified === file.lastModified)) { again++; continue; }
      S.list.push({ id: `shrink-${Date.now().toString(36)}-${++count}`, file, ...read(file.name, folder), height: 0, state: 'wait', part: 0 });
    }
    S.note = [skipped && `${skipped} other file${skipped > 1 ? 's' : ''} skipped (only MP4, MOV, MKV and WebM).`, again && `${again} already in the list.`].filter(Boolean).join(' ');
    label(S.list); draw(); look();
  }
  /* sizes and lengths, so names and rows are complete before you start */
  function look() {
    if (S.looking || !able()) return; const x = S.list.find(i => !i.looked); if (!x) return;
    const w = S.looking = newWorker(), end = () => { clearTimeout(t); w.terminate(); S.looking = null; x.looked = true; label(S.list); draw(); look(); }, t = setTimeout(end, 20000);
    w.onerror = end; w.onmessage = ({ data }) => { if (data.type === 'looked') Object.assign(x, { height: Math.min(data.width, data.height), width: data.width, tall: data.height, codec: data.codec, seconds: data.seconds }); end(); };
    w.postMessage({ cmd: 'look', file: x.file });
  }
  async function scan(dir, name, out = [], deep = 0) {
    for await (const [n, h] of dir.entries()) { if (h.kind === 'directory') { if (deep < 4 && !/^(done|haven't done)$/i.test(n)) await scan(h, n, out, deep + 1); } else if (isVideo(n)) out.push({ file: await h.getFile(), folder: name }); if (out.length >= 500) break; }
    return out;
  }
  async function pickFolder(use) {
    try { return await window.showDirectoryPicker({ mode: use, id: use === 'read' ? 'shrink-from' : 'shrink-to' }); }
    catch (e) { if (e.name !== 'AbortError') { S.note = 'That folder could not be opened. Try another one.'; draw(); } return null; }
  }

  /* ---------- the queue, one video at a time ---------- */
  function start() {
    if (S.now) return; const x = S.list.find(i => i.state === 'wait'); if (!x) { S.awake?.release?.().catch(() => {}); S.awake = null; draw(); return; }
    if (!S.awake) navigator.wakeLock?.request('screen').then(l => { S.awake = l; }, () => {});
    S.now = x; Object.assign(x, { state: 'run', text: 'Starting', part: 0, left: null, result: null, saved: '', problem: '' }); label(S.list);
    const rule = HOW[S.how][2];
    if (rule?.kind === 'under' && x.file.size <= rule.bytes) return finish(x, { state: 'fine', problem: `This one is already ${HOW[S.how][0].toLowerCase().replace('mb', 'MB')}.` });
    if (rule) hire(x, newFitter()).postMessage({ cmd: 'fit', name: x.id, clips: [{ file: x.file }], rule, want: S.want });
    else hire(x, newWorker()).postMessage({ cmd: 'shrink', file: x.file, want: S.want, name: x.id });
    draw();
  }
  function hire(x, w) {
    S.worker?.terminate(); S.worker = w;
    w.onerror = e => { e.preventDefault?.(); finish(x, { state: 'failed', problem: 'The video tools could not load. Check your internet and try again.' }); };
    w.onmessage = ({ data }) => {
      if (S.now !== x || S.worker !== w) return;
      if (data.type === 'step') { x.text = data.text; x.part = data.part; x.left = data.left; bar(x); }
      else if (data.type === 'cancelled') finish(x, { state: 'cancelled' });
      else if (data.type === 'failed') finish(x, x.result?.made && !x.saved ? { state: x.result.status, problem: `The copy is ready but could not be saved: ${data.message} Use Save copy.` } : { state: 'failed', problem: data.message });
      else if (data.type === 'result') { x.result = data.result; x.result.made ? S.folder ? store(x) : finish(x, { state: data.result.status }) : S.folder && S.sort ? store(x) : finish(x, { state: data.result.status }); }
      else if (data.type === 'saved') { x.saved = data.path; if (x.result.made) x.result.made = null; finish(x, { state: x.result.status }); }
    };
    return w;
  }
  function store(x) {
    x.text = 'Saving to your folder'; x.part = 1; x.left = null; bar(x); const w = x.result.quick ? hire(x, newWorker()) : S.worker;
    if (x.result.made) w.postMessage({ cmd: 'save', name: x.id, folder: S.folder, sub: S.sort ? 'done' : '', base: safe(x.name), type: x.result.type });
    else w.postMessage({ cmd: 'copy', file: x.file, folder: S.folder, sub: "haven't done", base: safe(x.name), ext: x.file.name.match(/\.[^.]+$/)[0].toLowerCase() });
  }
  function finish(x, more) { Object.assign(x, more); S.worker?.terminate(); S.worker = null; S.now = null; S.paused = false; draw(); if (!S.halt) start(); else { S.halt = false; S.awake?.release?.().catch(() => {}); S.awake = null; } }
  function pause() { if (!S.now) return; S.paused = !S.paused; S.worker.postMessage({ cmd: S.paused ? 'pause' : 'resume' }); draw(); }
  function cancel(x, all) {
    if (S.now !== x) return; S.halt = !!all; x.text = 'Stopping and cleaning up'; bar(x); const w = S.worker; w.postMessage({ cmd: 'cancel', name: x.id });
    setTimeout(async () => { if (S.now === x && S.worker === w) { w.terminate(); await clear(x.id); finish(x, { state: 'cancelled' }); } }, 6000);
  }
  async function clear(name) { try { await (await navigator.storage.getDirectory()).removeEntry(name); } catch {} }
  /* temporary files left by a closed tab */
  function sweep() {
    if (!able()) return; navigator.locks?.request('lockinlah-shrink', { ifAvailable: true }, async lock => {
      if (!lock) return; try { const root = await navigator.storage.getDirectory(); for await (const name of root.keys()) if (name.startsWith('shrink-') && !S.list.some(x => x.id === name)) await clear(name); } catch {}
      await new Promise(() => {}); // held while this tab is open, so another tab does not clear our files
    });
  }
  function saveCopy(x) {
    const a = document.createElement('a'), url = URL.createObjectURL(x.result.made); a.href = url; a.download = `${safe(x.name)}.${x.result.type}`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000); x.saved = 'your downloads'; draw();
  }
  /* the original and the new one on top of each other, with a line to drag */
  function compare(x) {
    const d = document.createElement('dialog'), urls = [x.file, x.result.made].map(f => URL.createObjectURL(f)); d.className = 'shr-cmp'; d.setAttribute('aria-label', 'Before and after');
    d.innerHTML = `<div class="shr-head"><h3>Before and after</h3><button type="button" class="chip" data-x>Close</button></div><div class="shr-two">${urls.map((u, i) => `<video src="${u}" playsinline preload="auto"${i ? ' muted' : ''}></video>`).join('')}<i></i></div>
      <input type="range" min="0" max="100" value="50" aria-label="Move the line"><div class="shr-head"><span>Original, ${mb(x.result.before)}</span><button type="button" class="btn" data-play>Play</button><span>New, ${mb(x.result.after)}</span></div>`;
    document.body.append(d); const [a, b] = d.querySelectorAll('video'), line = d.querySelector('.shr-two'), play = d.querySelector('[data-play]'), at = d.querySelector('input');
    const move = () => line.style.setProperty('--at', at.value + '%'), sync = () => { if (Math.abs(a.currentTime - b.currentTime) > 0.08) b.currentTime = a.currentTime; };
    a.onloadedmetadata = () => { line.style.aspectRatio = `${a.videoWidth}/${a.videoHeight}`; a.currentTime = b.currentTime = Math.min(a.duration / 3, 20); }; a.ontimeupdate = a.onseeked = sync; a.onended = () => { play.textContent = 'Play'; };
    at.oninput = move; move(); play.onclick = () => { if (a.paused) { a.play(); b.play(); play.textContent = 'Pause'; } else { a.pause(); b.pause(); sync(); play.textContent = 'Play'; } };
    d.querySelector('[data-x]').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; d.onclose = () => { a.pause(); b.pause(); urls.forEach(u => URL.revokeObjectURL(u)); d.remove(); }; d.showModal();
  }
  addEventListener('beforeunload', e => { if (S.now) e.preventDefault(); });

  /* ---------- the page ---------- */
  function css() {
    if (document.getElementById('shrink-css')) return; const s = document.createElement('style'); s.id = 'shrink-css';
    s.textContent = `.shr{display:grid;gap:16px}.shr p{margin:0}.shr-pick,.shr-go{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.shr-set{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:14px;align-items:start}.shr-set .field{margin:0;display:grid;gap:5px;min-width:0}.shr-set select{width:100%}.shr small{font-weight:400}
.shr-check{display:flex;gap:9px;align-items:flex-start;cursor:pointer;font-size:14px;line-height:1.4}.shr-check input{flex:none;width:18px;height:18px;margin:1px 0 0}
.shr-group{border-top:1px solid var(--line);padding-top:14px;display:grid;gap:10px}.shr-title{display:grid;gap:5px;max-width:520px;margin:0}
.shr-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 12px;padding:12px;border:1px solid var(--line);border-radius:10px;min-width:0}
.shr-name{display:flex;align-items:center;gap:6px;min-width:0}.shr-name input{flex:1;min-width:0;width:100%}.shr-row small{overflow-wrap:anywhere}
.shr-act{display:flex;gap:6px;align-items:flex-start}.shr-wide{grid-column:1/-1;min-width:0;overflow-wrap:anywhere}
.shr-bar{height:6px;border-radius:3px;background:var(--line);overflow:hidden}.shr-bar i{display:block;height:100%;width:0;background:var(--co,#6b8afd);transition:width .3s}
.shr-tag{display:inline-block;font-size:13px;font-weight:650;padding:3px 9px;border-radius:7px;border:1px solid var(--line)}.shr-tag.done{color:var(--ok);background:var(--okz);border-color:transparent}.shr-tag.review,.shr-tag.failed{color:var(--no);background:var(--noz);border-color:transparent}
.shr-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px 14px;margin:0}.shr-facts div{min-width:0}.shr-facts dt{font-size:12.5px;color:var(--mut)}.shr-facts dd{margin:0;font-weight:600;font-variant-numeric:tabular-nums}
.shr details summary{cursor:pointer;font-size:14px;padding:4px 0}.shr-points{display:flex;flex-wrap:wrap;gap:6px;list-style:none;margin:6px 0 0;padding:0}.shr-points li{font-size:13px;border:1px solid var(--line);border-radius:7px;padding:3px 8px;font-variant-numeric:tabular-nums}
.shr-cmp{width:min(94vw,900px);max-height:92dvh;border:1px solid var(--line);border-radius:14px;background:var(--pop,var(--bg));color:var(--ink);padding:16px;overflow:auto}.shr-cmp::backdrop{background:#000a}.shr-head{display:flex;justify-content:space-between;align-items:center;gap:10px}.shr-head h3{margin:0}.shr-head .btn,.shr-head .chip{margin:0}
.shr-two{position:relative;margin:12px auto;max-height:62dvh;max-width:100%;background:#000;border-radius:8px;overflow:hidden}.shr-two video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}.shr-two video+video{clip-path:inset(0 0 0 var(--at,50%))}.shr-two i{position:absolute;top:0;bottom:0;left:var(--at,50%);width:2px;margin-left:-1px;background:#fff}.shr-cmp input{width:100%;margin:0 0 10px}
@media(max-width:600px){.shr-row{grid-template-columns:minmax(0,1fr)}.shr-act{flex-wrap:wrap}.shr-pick .btn,.shr-pick .chip{flex:1 1 140px}}`;
    document.head.append(s);
  }
  const act = (a, id, text, cls = 'chip') => `<button type="button" class="${cls}" data-shr="${a}" data-id="${id}">${text}</button>`;
  function row(x) {
    const run = S.now === x, r = x.result, ended = !run && x.state !== 'wait', ext = r?.type || (S.how === 'same' && /\.webm$/i.test(x.file.name) && S.want === 'av1' ? 'webm' : 'mp4');
    return `<li class="shr-row" data-row="${x.id}"><div class="shr-name"><input type="text" data-shr-name="${x.id}" value="${esc(x.name)}" maxlength="150" aria-label="New file name"${run || x.saved ? ' disabled' : ''}><span class="mut">.${ext}</span></div>
      <div class="shr-act">${run ? act('pause', x.id, S.paused ? 'Resume' : 'Pause') + act('cancel', x.id, 'Cancel') : (r?.made && (!S.folder || x.problem) ? act('save', x.id, x.saved ? 'Save again' : 'Save copy', 'btn') : '') + (r?.made ? act('compare', x.id, 'Compare') : '') + (ended && !['done', 'fine'].includes(x.state) ? act('retry', x.id, 'Retry') : '') + act('drop', x.id, 'Remove')}</div>
      <small class="mut shr-wide">${esc(x.file.name)} · ${mb(x.file.size)}${x.width ? ` · ${x.width} × ${x.tall}` : ''}${x.codec ? ' · ' + esc(x.codec) : ''}${x.seconds ? ' · ' + clock(x.seconds) : ''}${x.state === 'wait' && guess(x) && guess(x) < x.file.size ? ` · <b>about ${mb(guess(x))} after</b>` : ''}</small>
      ${run ? `<div class="shr-wide"><p class="mut" role="status" data-shr-text></p><div class="shr-bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100"><i></i></div></div>` : ''}
      ${ended ? `<div class="shr-wide"><span class="shr-tag ${x.state}">${LABEL[x.state]}</span>${x.saved ? ` <small class="mut">Saved to ${esc(x.saved)}</small>` : ''}</div>` : ''}
      ${ended && (r?.reason || x.problem) ? `<p class="shr-wide">${esc(x.problem || r.reason)}</p>` : ''}
      ${ended && r?.after ? `<dl class="shr-facts shr-wide"><div><dt>Original</dt><dd>${mb(r.before)}</dd></div><div><dt>New</dt><dd>${mb(r.after)}</dd></div><div><dt>Saved</dt><dd>${Math.round((1 - r.after / r.before) * 100)}%</dd></div><div><dt>Resolution</dt><dd>${r.width} × ${r.height}${r.shrunk ? `<br><small class="mut">was ${r.shrunk}</small>` : ''}</dd></div><div><dt>Format</dt><dd>${esc(r.from)} → ${esc(r.to)}</dd></div>${r.quick ? '' : `<div><dt>Quality (VMAF)</dt><dd>${r.mean.toFixed(1)} of 100</dd></div>`}</dl>
        ${r.warnings.map(w => `<p class="shr-wide"><b>Check this:</b> ${esc(w)}</p>`).join('')}
        ${r.points ? `<details class="shr-wide"><summary>Quality check: lowest scene ${r.worst.toFixed(1)}, needs 95 or more</summary><p class="mut">Every frame of the new file was played. ${r.frames.toLocaleString()} frames, length, frame rate, shape and sound match the original. Scores by time:</p><ul class="shr-points">${r.points.map(p => `<li>${clock(p.at)} <b>${p.value.toFixed(1)}</b></li>`).join('')}</ul></details>` : ''}` : ''}</li>`;
  }
  function bar(x) {
    const at = S.el?.querySelector(`[data-row="${x.id}"]`), t = at?.querySelector('[data-shr-text]'); if (!t) return;
    const p = Math.round((x.part || 0) * 100), words = S.paused ? 'Paused' : `${x.text}${p ? ` ${p}%` : ''}${x.left ? `, about ${span(x.left)} left` : ''}`; if (t.textContent !== words) t.textContent = words;
    const b = at.querySelector('.shr-bar'); b.setAttribute('aria-valuenow', p); b.firstElementChild.style.width = p + '%';
  }
  function draw() {
    const el = S.el; if (!el?.isConnected) return; const focus = document.activeElement?.dataset?.shrName || '', open = new Set([...el.querySelectorAll('details[open]')].map(d => d.closest('[data-row]')?.dataset.row));
    const picker = typeof window.showDirectoryPicker === 'function', groups = new Map(); for (const x of S.list) { const k = x.title; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); }
    const waiting = S.list.filter(x => x.state === 'wait').length, loose = S.list.filter(x => x.result?.made && !x.saved), made = S.list.filter(x => x.result?.after), before = made.reduce((a, x) => a + x.result.before, 0), after = made.reduce((a, x) => a + x.result.after, 0);
    el.innerHTML = `<section class="zone shr"><div><h3 style="margin:0 0 6px">Make videos smaller</h3><p class="mut">Makes a smaller copy of each video. Nothing is uploaded, and your originals are never changed or deleted.</p></div>
      ${able() ? `<div class="shr-pick"><button type="button" class="btn" data-shr="files">Choose videos</button>${picker ? '<button type="button" class="btn alt" data-shr="folder">Choose a folder</button>' : ''}<input type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.m4v,.mov,.mkv" multiple hidden></div>
      <div class="shr-set"><label class="field">How small<select data-shr-how${S.now ? ' disabled' : ''}>${Object.entries(HOW).map(([k, v]) => `<option value="${k}"${k === S.how ? ' selected' : ''}>${v[0]}</option>`).join('')}</select><small class="mut">${HOW[S.how][1]}</small></label>
        <label class="field">Format<select data-shr-want${S.now ? ' disabled' : ''}>${Object.entries(FORMATS).map(([k, v]) => `<option value="${k}"${k === S.want ? ' selected' : ''}>${v[0]}</option>`).join('')}</select><small class="mut">${FORMATS[S.want][1]}</small></label>
        ${picker ? `<div class="field"><span>Save copies in</span><div class="shr-pick"><button type="button" class="btn alt" data-shr="to"${S.now ? ' disabled' : ''}>${S.folder ? 'Change folder' : 'Choose where to save'}</button></div><small class="mut">${S.folder ? 'Saving to ' + esc(S.folder.name) : 'No folder yet. You can also save each copy when it is ready.'}</small></div>
        ${S.folder ? `<label class="shr-check"><input type="checkbox" data-shr-sort${S.sort ? ' checked' : ''}${S.now ? ' disabled' : ''}><span>Sort into two folders<br><small class="mut">Smaller copies go in “done”. For the rest, a copy of the original goes in “haven't done”.</small></span></label>` : ''}` : ''}</div>` : '<p>This browser cannot do this. Use Chrome or Edge on a laptop.</p>'}
      ${S.note ? `<p class="mut" role="status">${esc(S.note)}</p>` : ''}
      ${S.list.length ? `<div class="shr-go"><button type="button" class="btn" data-shr="start"${S.now || !waiting ? ' disabled' : ''}>${S.now ? 'Working…' : `Start${waiting ? ` (${waiting})` : ''}`}</button>${S.now && waiting ? '<button type="button" class="chip" data-shr="stop">Stop all</button>' : ''}${loose.length > 1 ? `<button type="button" class="btn alt" data-shr="saveall">Save all (${loose.length})</button>` : ''}${!S.now ? '<button type="button" class="chip" data-shr="clear">Clear list</button>' : ''}
        ${made.length ? `<span class="mut">${made.length} done, ${mb(before)} → ${mb(after)}, ${mb(before - after)} saved</span>` : ''}</div>${S.now ? '<p class="mut">Keep this tab open. You can use other pages of LockInLah while it works.</p>' : ''}` : ''}
      ${[...groups].map(([title, list]) => `<div class="shr-group"><label class="field shr-title">Title<input type="text" data-shr-title="${esc(title)}" value="${esc(title)}" maxlength="120"${list.some(x => x === S.now) ? ' disabled' : ''}></label><ul style="list-style:none;margin:0;padding:0;display:grid;gap:10px">${list.map(row).join('')}</ul></div>`).join('')}</section>`;
    for (const d of el.querySelectorAll('details')) if (open.has(d.closest('[data-row]').dataset.row)) d.open = true;
    if (focus) el.querySelector(`[data-shr-name="${focus}"]`)?.focus(); if (S.now) bar(S.now);
  }
  async function click(e) {
    const b = e.target.closest('[data-shr]'); if (!b) return; const a = b.dataset.shr, x = S.list.find(i => i.id === b.dataset.id);
    if (a === 'files') S.el.querySelector('input[type=file]').click();
    else if (a === 'folder') { const d = await pickFolder('read'); if (!d) return; S.note = 'Looking through the folder…'; draw(); try { const l = await scan(d, d.name); if (l.length) await add(l); else { S.note = 'No videos in that folder.'; draw(); } } catch { S.note = 'Some files in that folder could not be read.'; draw(); } }
    else if (a === 'to') { const d = await pickFolder('readwrite'); if (d) { S.folder = d; draw(); } }
    else if (a === 'start') start(); else if (a === 'stop') cancel(S.now, true); else if (a === 'pause') pause(); else if (a === 'cancel') cancel(x);
    else if (a === 'retry') { await clear(x.id); Object.assign(x, { state: 'wait', result: null, problem: '', saved: '' }); draw(); if (!S.now) start(); }
    else if (a === 'save') saveCopy(x); else if (a === 'compare') compare(x);
    else if (a === 'saveall') for (const i of S.list.filter(i => i.result?.made && !i.saved)) { saveCopy(i); await new Promise(r => setTimeout(r, 400)); }
    else if (a === 'drop') { const go = () => { if (S.now === x) return; S.list = S.list.filter(i => i !== x); void clear(x.id); label(S.list); draw(); }; lost([x], go); }
    else if (a === 'clear') lost(S.list, () => { if (S.now) return; for (const i of S.list) void clear(i.id); S.list = []; S.note = ''; draw(); });
  }
  /* a finished copy that was never saved would be lost */
  function lost(list, go) { const n = list.filter(x => x.result?.made && !x.saved).length; if (n && typeof showModal === 'function') showModal('Remove without saving?', `${n === 1 ? 'A smaller copy has' : n + ' smaller copies have'} not been saved yet. Your original is safe.`, 'Remove', go, true); else go(); }
  function change(e) {
    const t = e.target;
    if (t.type === 'file') { const l = [...t.files].map(file => ({ file, folder: '' })); t.value = ''; add(l); }
    else if (t.dataset.shrWant !== undefined) { S.want = t.value; keep(); draw(); S.el.querySelector('[data-shr-want]')?.focus(); }
    else if (t.dataset.shrHow !== undefined) { S.how = t.value; keep(); draw(); S.el.querySelector('[data-shr-how]')?.focus(); }
    else if (t.dataset.shrSort !== undefined) { S.sort = t.checked; keep(); }
    else if (t.dataset.shrName) { const x = S.list.find(i => i.id === t.dataset.shrName); x.custom = t.value.trim() ? safe(t.value) : ''; label(S.list); draw(); }
    else if (t.dataset.shrTitle !== undefined) { const v = safe(t.value || t.dataset.shrTitle); for (const x of S.list) if (x.title === t.dataset.shrTitle && x !== S.now && !x.saved) { x.title = v; x.custom = ''; } label(S.list); draw(); }
  }
  window.shrinkMount = el => { css(); if (!S.el) sweep(); S.el = el; if (!el.dataset.shrink) { el.dataset.shrink = '1'; el.addEventListener('click', click); el.addEventListener('change', change); } draw(); look(); };
  window.shrinkState = S;
})();
