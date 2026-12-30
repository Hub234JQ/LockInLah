/* Revi as a desktop companion. No AI is used in this file and nothing leaves the device.
   1. nudges: a short line now and then while you study (break, a test today or tomorrow, a late to-do).
      Uses aiBridge.today(). Off with Revi settings → On the page → Nudges (rq-noema-settings.nudge).
   2. keys: Alt+R opens or closes Revi, Alt+V opens Revi and listens, Alt+S lets Revi look at your screen.
   3. screen: one picture of a shared window or screen, added to the chat like an attached picture.
   4. mood: how the Waifu window reacts to a reply (happy, sad, surprised, wave). */
(() => {
  'use strict';
  const SET = 'rq-noema-settings', SAID = 'rq-revi-nudged', MIN = 60000;
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const day = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const cut = (t, n) => (t = String(t || '').replace(/\s+/g, ' ').trim()).length > n ? t.slice(0, n - 1) + '…' : t;
  const okHere = () => !!document.getElementById('menufab') && !['gate', 'live', 'boot', ''].includes(window.VIEW || '') && !document.body.classList.contains('kp-on');
  const nudgesOn = () => get(SET, {})?.nudge !== false;

  /* ---------- 4. mood of a reply ---------- */
  function mood(text, asked) {
    const t = String(text || '').toLowerCase().slice(0, 700), q = String(asked || '').toLowerCase().trim();
    if (/^(hi|hello|hey|yo|good (morning|afternoon|evening|night)|bye|goodbye|see (you|ya)|good ?night)\b/.test(q) || /^(hi|hello|hey|good (morning|afternoon|evening))\b/.test(t)) return 'wave';
    if (/\b(sorry|unfortunately|i (can't|cannot|couldn't|could not)|failed|did not work|didn't work|no luck|oops)\b|[😢😞😔]/.test(t)) return 'sad';
    if (/\b(wow|whoa|did you know|surprising|believe it or not|fun fact)\b|[😮😲]/.test(t)) return 'surprised';
    return 'happy';
  }

  /* ---------- 3. one picture of the screen ---------- */
  const canScreen = () => !!navigator.mediaDevices?.getDisplayMedia && !matchMedia('(pointer:coarse)').matches;
  async function grab() {
    const st = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    try {
      const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.srcObject = st; await v.play();
      await new Promise(r => setTimeout(r, 300));
      const w = v.videoWidth, h = v.videoHeight, s = Math.min(1, 1600 / Math.max(w, h, 1)), c = document.createElement('canvas');
      c.width = Math.round(w * s); c.height = Math.round(h * s); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
      if (!blob) throw Error('empty');
      return new File([blob], `screen-${new Date().toTimeString().slice(0, 5).replace(':', '')}.jpg`, { type: 'image/jpeg' });
    } finally { st.getTracks().forEach(t => t.stop()); }
  }
  /* add: gets [File]; input: the chat box to fill; say: shows a short message */
  async function screen(add, input, say) {
    if (!canScreen()) { say?.('This browser cannot share the screen. Use a laptop with Chrome or Edge.'); return false; }
    try {
      const f = await grab(); add?.([f]);
      if (input && !input.value.trim()) { input.value = 'What is on my screen? Help me with it.'; input.dispatchEvent(new Event('input', { bubbles: true })); }
      input?.focus(); return true;
    } catch (e) { if (e?.name !== 'NotAllowedError' && e?.name !== 'AbortError') say?.('Could not take a picture of the screen.'); return false; }
  }

  /* ---------- 2. keys ---------- */
  const chatOpen = () => !!document.querySelector('#chatpanel:not([hidden])') && window.CHATOPEN;
  function openChat(then) {
    if (!chatOpen()) { if (typeof window.fabPick === 'function') window.fabPick('ai'); else document.querySelector('#menufab')?.click(); }
    setTimeout(() => then?.(), 120);
  }
  document.addEventListener('keydown', e => {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat || !okHere()) return;
    const k = e.code;
    if (k === 'KeyR') { e.preventDefault(); if (chatOpen()) window.chatClose?.(); else openChat(() => document.getElementById('askin')?.focus()); }
    else if (k === 'KeyV') { e.preventDefault(); openChat(() => document.getElementById('chvoice')?.click()); }
    else if (k === 'KeyS' && canScreen()) {
      e.preventDefault();
      /* the screen picker must open inside this key press, so it starts before the chat opens */
      const p = grab();
      openChat(async () => { try { const f = await p; window.chAttAdd?.([f]); const i = document.getElementById('askin'); if (i && !i.value.trim()) { i.value = 'What is on my screen? Help me with it.'; i.dispatchEvent(new Event('input', { bubbles: true })); } i?.focus(); } catch {} });
    }
  });

  /* ---------- 1. nudges ---------- */
  let studied = 0, lastMove = Date.now(), lastNudge = 0, breakSaid = false;
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(t => addEventListener(t, () => { lastMove = Date.now(); }, { passive: true, capture: true }));
  const busy = () => document.hidden || document.fullscreenElement || window.VIEW === 'noema' || chatOpen() || document.querySelector('.modal:not([hidden]),dialog[open],#rv-nudge') || document.body.classList.contains('kp-on');
  function said(id) { const s = get(SAID, {}); return s.d === day() && (s.k || []).includes(id); }
  function mark(id) { const s = get(SAID, {}), k = s.d === day() ? s.k || [] : []; put(SAID, { d: day(), k: [...k, id].slice(-40) }); }

  function pick() {
    const h = new Date().getHours();
    if (h < 8 || h >= 23) return null;
    if (studied >= 50 && !breakSaid) return { id: '', text: `You have been at it for ${studied} minutes. Stand up, drink some water, then come back in 5.`, ok: 'OK, break', run: () => { studied = 0; breakSaid = false; } };
    let d = null; try { d = window.aiBridge?.today?.(); } catch {}
    if (!d) { try { return window.reviRoutines?.pick?.() || null; } catch { return null; } }
    const soon = (d.next || []).find(e => e.days <= 1 && !said('n:' + e.title));
    if (soon) return { id: 'n:' + soon.title, text: `${cut(soon.title, 70)} is ${soon.days === 0 ? 'today' : 'tomorrow'}. Want to practise for it?`, ok: 'Ask Revi', run: () => openChat(() => { const i = document.getElementById('askin'); if (i) { i.value = `Help me get ready for ${cut(soon.title, 80)}`; i.focus(); } }) };
    const late = (d.notes || []).find(n => n.day && n.day < day() && !said('t:' + n.text));
    if (late) return { id: 't:' + late.text, text: `This to-do is late: ${cut(late.text, 70)}.`, ok: 'Open to-dos', run: () => window.openNavPage?.('overview') };
    try { return window.reviRoutines?.pick?.() || null; } catch { return null; }
  }
  function show(n) {
    const b = document.createElement('div'); b.id = 'rv-nudge'; b.setAttribute('role', 'status');
    b.innerHTML = `<b class="rvn-who">Revi</b><p>${esc(n.text)}</p><div class="rvn-acts"><button type="button" class="btn" data-k="ok">${esc(n.ok)}</button><button type="button" class="btn" data-k="later">Later</button><button type="button" class="rvn-off" data-k="off">${esc(n.offLabel || 'Turn off nudges')}</button></div>`;
    const done = () => { b.classList.add('out'); setTimeout(() => b.remove(), 220); };
    b.addEventListener('click', e => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; if (k === 'ok') n.run?.(); if (k === 'later') n.later?.(); if (k === 'off') { if (n.off) n.off(); else put(SET, { ...get(SET, {}), nudge: false }); } done(); });
    document.body.append(b); setTimeout(() => { if (b.isConnected) { n.later?.(); done(); } }, 45000); // left alone counts as waved away
    const side = document.getElementById('rv-side-avatar'); if (side && !side.hidden) { side.dataset.mood = 'wave'; setTimeout(() => { if (side.dataset.mood === 'wave') side.dataset.mood = 'idle'; }, 1800); }
  }
  function tick() {
    const away = Date.now() - lastMove;
    if (away > 10 * MIN) { studied = 0; breakSaid = false; } else if (!document.hidden && away < 2 * MIN) studied++;
    if (!nudgesOn() || !okHere() || busy() || Date.now() - lastNudge < 20 * MIN) return;
    const n = pick(); if (!n) return;
    if (n.id) mark(n.id); else breakSaid = true;
    lastNudge = Date.now(); show(n);
  }
  setTimeout(() => { lastNudge = Date.now() - 18 * MIN; setInterval(tick, MIN); }, 30000);

  const css = document.createElement('style');
  css.textContent = `body:has(#menufab.open) #rv-nudge{display:none}#rv-nudge{position:fixed;right:18px;bottom:88px;z-index:70;width:min(320px,calc(100vw - 24px));padding:12px 14px;border:1px solid var(--line,#8884);border-radius:14px;background:color-mix(in srgb,var(--card,#1d2030) 30%,#1b1d2e);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);color:#f3f2ff;box-shadow:0 12px 30px rgba(0,0,0,.25);font-size:14px;animation:rvn-in .22s ease-out}
#rv-nudge.out{opacity:0;transform:translateY(8px);transition:.2s}
#rv-nudge .rvn-who{font-size:12px;color:var(--co,#a78bfa)}#rv-nudge p{margin:4px 0 10px;line-height:1.4}
#rv-nudge .rvn-acts{display:flex;flex-wrap:wrap;gap:8px;align-items:center}#rv-nudge .btn{min-height:36px;padding:6px 12px}
#rv-nudge .rvn-off{margin-left:auto;background:none;border:0;padding:4px;color:#c3c0de;font-size:12px;cursor:pointer;text-decoration:underline}
@media(max-width:600px){#rv-nudge{right:12px;bottom:calc(84px + env(safe-area-inset-bottom))}}
@keyframes rvn-in{from{opacity:0;transform:translateY(10px)}}
@media(prefers-reduced-motion:reduce){#rv-nudge{animation:none}}`;
  document.head.append(css);

  window.reviCompanion = { mood, screen, canScreen, nudge: () => { const n = pick(); if (n) show(n); return n; } };
})();
