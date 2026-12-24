/* LockInLah — Start / Stop buttons for the AI that runs on this laptop (LM Studio).
   A web page cannot start a program, so tools/ai-button.ps1 adds two links once: lockinlah-ai-start: and lockinlah-ai-stop: */
(function () {
  const SETUP = 'irm https://hub234jq.github.io/LockInLah/tools/ai-button.ps1 | iex';
  const windows = /Windows/i.test(navigator.userAgent), here = /^https?:$/.test(location.protocol) ? /(^|\.)github\.io$|^localhost$|^127\./.test(location.hostname) : location.protocol === 'file:';
  const S = { state: '', at: 0, setup: false, msg: '', run: 0 };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const inUse = () => !!window.aiBridge?.local?.(); // also true while another AI is standing in
  // Use the same loopback address for discovery, warm-up and chat.
  const bases = ['http://localhost:1234/v1', 'http://127.0.0.1:1234/v1'];
  let base = bases[0];
  async function models(signal) {
    const first = base;
    let response;
    for (const url of [first, bases.find(b => b !== first)]) {
      try {
        const r = await fetch(url + '/models', {signal, cache:'no-store'});
        if (r.ok) { base = url; return r; }
        response ||= r;
      } catch (error) {
        if (signal.aborted || (url !== first && !response)) throw error;
      }
    }
    return response;
  }
  async function ping(ms = 4000) {
    try { return (await models(AbortSignal.timeout(ms))).ok; } catch { return false; }
  }
  function checking() {
    window.dispatchEvent(new Event('ai-checking'));
    set('');
  }
  async function recheck() {
    const run = ++S.run;
    checking();
    try {
      const r = await models(AbortSignal.timeout(5000));
      if (run !== S.run) return;
      if (r.ok) { connected(); return; }
      set('off', r.status === 401 ? 'LM Studio requires authentication. Check the server settings.' : 'Server returned HTTP ' + r.status + '. Check the server on port 1234.');
    } catch {
      const reason = window.aiBridge?.diagnoseLocal ? await window.aiBridge.diagnoseLocal() : 'Start the server in LM Studio → Developer on port 1234.';
      if (run === S.run) set('off', reason);
    }
  }
  function set(state, msg = '') {
    if (state === 'on') { S.setup = false; if (S.state !== 'on') window.dispatchEvent(new Event('ai-checking')); }
    const was = S.state; S.state = state; S.msg = msg; S.at = Date.now(); draw();
    if (was !== state && (state === 'on' || state === 'off')) window.dispatchEvent(new CustomEvent('ai-server', { detail: { on: state === 'on' } }));
  }
  function syncControls(state) {
    const zone = document.getElementById('lms-zone');
    zone?.querySelectorAll('[data-a="lms-test"],[data-a="lms-find"]').forEach(b => {
      if (state === 'starting' || state === 'stopping') {
        if (!b.disabled) { b.disabled = true; b.dataset.aisWait = '1'; }
      } else if (b.dataset.aisWait) { b.disabled = false; delete b.dataset.aisWait; }
    });
  }
  /* true, false, or true when this page does not need the laptop's AI */
  async function check() {
    if (S.state === 'starting' || S.state === 'stopping') return S.state === 'stopping';
    const run = S.run, on = await ping(); if (run === S.run && S.state !== 'starting' && S.state !== 'stopping') set(on ? 'on' : 'off', on ? '' : S.msg); return on;
  }
  // A successful model refresh or reply supersedes a pending startup poll.
  function connected() {
    if (S.state === 'stopping') return;
    S.run++; set('on');
  }
  function open(link) { const a = document.createElement('a'); a.href = link; a.style.display = 'none'; document.body.append(a); a.click(); a.remove(); }
  async function go(want) {
    if (!S.state) return;
    const run = ++S.run, up = want === 'on';
    S.setup = false;
    checking();
    const online = await ping(1800);
    if (run !== S.run) return;
    if (online === up) { set(want); return; }
    set(up ? 'starting' : 'stopping', up ? 'Choose Open if prompted. If nothing opens, start the server in LM Studio → Developer on port 1234.' : '');
    open(up ? 'lockinlah-ai-start:' : 'lockinlah-ai-stop:');
    for (const end = Date.now() + (up ? 45000 : 15000); Date.now() < end;) {
      await wait(1000); if (run !== S.run) return;
      if (await ping(2500) === up) { if (run !== S.run) return; S.setup = false; set(want); return; }
    }
    if (run !== S.run) return;
    if (up) return recheck();
    set('on', 'The server is still running. You can stop it in LM Studio.');
  }

  const WORDS = { on: 'AI server is on', off: 'AI server unavailable', starting: 'Starting the AI…', stopping: 'Stopping the AI…', '': 'Checking the AI server…' };
  const setupBox = () => `<div class="ais-setup"><b>First time on this laptop?</b><span>Open PowerShell, paste this and press Enter. You only do it once.</span><code>${SETUP}</code><button type="button" class="chip" data-ais="copy">Copy</button></div>`;
  function inside(kind) {
    const st = S.state, busy = st === 'starting' || st === 'stopping', on = st === 'on' || st === 'stopping';
    if (kind === 'mini') { const label = busy ? WORDS[st] : on ? 'Stop the AI server' : 'Start the AI server'; return inUse() && windows ? `<button type="button" class="noe-ic ais-pow ${st}" ${!st ? 'disabled' : ''} data-ais="${busy ? 'cancel' : on ? 'stop' : 'start'}" title="${label}" aria-label="${label}"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 3v9M6.6 6.8a8 8 0 1 0 10.8 0"/></svg></button>` : ''; }
    const retry = st && !busy ? '<button type="button" class="chip" data-ais="check">Check connection</button>' : '';
    if (!windows) return `<span role="status">${WORDS[st]}</span>${retry}<p class="mut">${S.msg || (on ? '' : 'Start the server in LM Studio → Developer on port 1234.')}</p>`;
    return `<div class="ais-row"><span class="ais-dot ${st}"></span><span class="ais-word" role="status">${WORDS[st]}</span><button type="button" class="btn${on ? ' alt' : ''}" ${!st ? 'disabled' : ''} data-ais="${busy ? 'cancel' : on ? 'stop' : 'start'}">${busy ? 'Cancel' : on ? 'Stop AI' : 'Start AI'}</button>${retry}${busy || !st || on ? '' : '<button type="button" class="chip" data-ais="setup">Setup help</button>'}</div>${S.msg ? `<p class="ais-msg">${S.msg}</p>` : ''}${S.setup ? setupBox() : ''}`;
  }
  function draw() { syncControls(S.state); document.querySelectorAll('[data-ais-slot]').forEach(e => { const h = inside(e.dataset.aisSlot); if (e.dataset.last !== h) { e.dataset.last = h; e.innerHTML = h; } }); }
  /* the slot asks once by itself, but only when this AI is the one in use (the browser may ask for permission) */
  function slot(kind = 'full') {
    if (!here) return ''; css();
    setTimeout(() => { draw(); if (inUse() && Date.now() - S.at > 15000 && S.state !== 'starting' && S.state !== 'stopping') check(); else if (!S.state && !inUse()) { S.state = 'off'; draw(); } }, 0);
    return kind === 'mini' ? '<span data-ais-slot="mini" style="display:contents"></span>' : `<div data-ais-slot="${kind}" class="ais"></div>`;
  }
  function css() {
    if (document.getElementById('ais-css')) return; const st = document.createElement('style'); st.id = 'ais-css';
    st.textContent = `.ais{display:grid;gap:10px;margin:12px 0}.ais-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.ais-word{font-weight:600;margin-right:4px}.ais-dot{width:10px;height:10px;border-radius:50%;background:#8a8a99;flex:none}.ais-dot.on{background:#35c98f}.ais-dot.off{background:#e2665a}.ais-dot.starting,.ais-dot.stopping{background:#e0a63a;animation:ais-b 1s infinite}@keyframes ais-b{50%{opacity:.35}}
.ais-msg{margin:0;font-size:.92em}.ais-setup{display:grid;gap:7px;justify-items:start;padding:12px 14px;border-radius:12px;border:1px solid currentColor;border-color:color-mix(in srgb,currentColor 25%,transparent);text-align:left}.ais-setup code{display:block;max-width:100%;overflow-wrap:anywhere;user-select:all;padding:8px 10px;border-radius:8px;background:color-mix(in srgb,currentColor 10%,transparent)}
#noe .ais{justify-items:center;margin:10px auto;max-width:520px}#noe .ais-row{justify-content:center}#noe .ais .btn,#noe .ais .chip{border:1px solid #5cebc4;background:#143040d9;color:inherit;border-radius:4px 16px 4px 16px;min-height:42px;padding:8px 18px}#noe .ais .chip{border-color:#ffffff40}#noe .ais-setup{background:#0d0a1fe6}
#noe .ais-pow.on{color:#5cebc4;border-color:#5cebc4}#noe .ais-pow.off{color:#ff9a8f;border-color:#ff9a8f}#noe .ais-pow.starting,#noe .ais-pow.stopping{color:#ffd27a;border-color:#ffd27a;animation:ais-b 1s infinite}@media(prefers-reduced-motion:reduce){.ais-dot,.ais-pow{animation:none!important}}`;
    document.head.append(st);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-ais]'); if (!b) return; e.preventDefault(); const a = b.dataset.ais;
    if (a === 'check') recheck();
    else if (a === 'start') go('on'); else if (a === 'stop') {
      if (!b.classList.contains('ais-pow') || confirm('Stop the LM Studio server on this laptop?')) go('off');
    } else if (a === 'setup') { S.setup = !S.setup; draw(); }
    else if (a === 'cancel') { S.run++; S.state = 'off'; S.msg = ''; check(); }
    else if (a === 'copy') navigator.clipboard?.writeText(SETUP).then(() => { b.textContent = 'Copied'; }, () => { b.textContent = 'Select the text and copy it'; });
  }, true);
  window.addEventListener('focus', () => {
    if (S.state === 'off' && inUse() && document.querySelector('[data-ais-slot]')) check();
  });
  window.aiServer = { models, get base() { return base; }, slot, check, connected, inUse, usable: here && windows, get state() { return S.state; } };
})();
