/* First-time guide: small tasks on the real site, one highlighted button at a time.
   Everything else is covered while a task is open, so nothing can be changed by accident. */
(() => {
  const KEY = 'amlq-guide-step', $ = (s, r = document) => r.querySelector(s);
  const seen = el => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const pick = (...all) => all.flatMap(s => typeof s === 'string' ? [...document.querySelectorAll(s)] : [s()]).find(seen) || null;
  const nav = page => () => pick(`.nav-destinations [data-page="${page}"]`);
  const withText = text => () => [...document.querySelectorAll('#app button,#app [data-a]')].find(el => seen(el) && el.innerText.includes(text));
  const laptop = () => typeof showDirectoryPicker === 'function' && innerWidth > 820 && !localStorage.getItem('amlq-lf-proj-name'); // already linked: nothing to do
  const save = v => { try { v == null ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, v); } catch { /* private window */ } };
  const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

  const neu = () => document.documentElement.dataset.design === 'new';
  const TASKS = [
    { id: 'folder', title: 'Link your school folder', text: 'Choose the folder that holds your notes and projects, then press Done. No folder yet? Just press Done.', when: laptop, open: () => openFolderOnboarding(), at: () => $('#ob-onboard-bd .ov-mcard'), done: () => !$('#ob-onboard-bd'), free: true },
    { id: 'project', title: neu() ? 'Open Study' : 'Open Project', text: 'It shows your quiz, tasks and next deadline.', at: neu() ? () => pick('#app [data-a="nav:overview"]', nav('overview')) : nav('overview'), page: neu() ? 'start' : 'overview' },
    { id: 'write', title: 'Write a note', text: 'Type something like "revise tomorrow 8pm", then press Enter.', when: neu, page: 'overview', at: () => pick('#ov-note-quick'), done: () => sent },
    { id: 'note', when: () => !neu(), title: 'Start a note', text: 'Press Add to open a new note.', page: 'overview', at: () => pick('#ov-note-quick button[type="submit"]', '#ov-note-quick button'), done: () => !!$('#nt-ed-bd') },
    { id: 'close', when: () => !neu(), title: 'Close the note', text: 'Write something and press Save, or press ✕ to close it.', at: () => $('#nt-ed-bd .ov-mx'), done: () => !$('#nt-ed-bd'), free: true },
    { id: 'quiz', title: 'Find your quiz', text: 'Upload notes or slides here and they become practice questions.', page: 'overview', at: () => pick(neu() ? nav('home') : withText('Open Quiz'), nav('home')) },
    { id: 'fun', title: 'Take a break', text: neu() ? 'Home takes you to Games, Cool stuff and Entertainment.' : 'Games, music and handy tools are here.', page: neu() ? 'start' : 'overview', at: () => pick('#app [data-a="nav:fun"]', nav('fun'), nav('start')) },
    { id: 'menu', title: 'Open the ✦ menu', text: 'Search, timer and calculator are here on every page.', at: () => pick('#menufab'), after: () => setTimeout(() => { if (seen($('#fabmenu'))) $('#menufab')?.click(); }, 900) },
    { id: 'profile', title: 'Open Profile', text: 'Your settings, friends and coins are here.', page: neu() ? 'start' : '', at: nav('profile') }
  ];

  let list = [], at = -1, box = null, timer = 0, target = null, clicked = false, opened = false, sent = false, shownAt = 0, opener = null;
  const css = `#gd{position:fixed;inset:0;z-index:2147483000;pointer-events:none}#gd .gd-b{position:fixed;background:rgba(8,5,12,.68);pointer-events:auto}#gd .gd-r{position:fixed;border:2px solid var(--co);border-radius:14px;box-shadow:0 0 0 5px color-mix(in srgb,var(--co) 28%,transparent);transition:left .22s ease,top .22s ease,width .22s ease,height .22s ease}
#gd .gd-c{position:fixed;width:min(320px,calc(100vw - 24px));padding:16px;border:1px solid var(--line);border-radius:12px;background:var(--pop,var(--bg));color:var(--ink);box-shadow:0 18px 50px rgba(0,0,0,.5);pointer-events:auto}#gd .gd-c.mid{left:50%;top:50%;transform:translate(-50%,-50%);width:min(400px,calc(100vw - 32px));padding:22px}
#gd h3{margin:0 0 6px;font-size:18px}#gd .mid h3{font-size:22px}#gd p{margin:0;font-size:14.5px;line-height:1.5}#gd .gd-n{display:flex;align-items:center;justify-content:space-between;color:var(--mut);font-size:12.5px;font-weight:600;margin-bottom:8px}#gd .gd-x{display:grid;place-items:center;width:40px;height:40px;margin:-10px -10px -8px 0;padding:0;border:0;border-radius:10px;background:none;color:var(--ink);font:inherit;font-size:15px;cursor:pointer}#gd .gd-p{height:5px;margin-bottom:12px;border-radius:5px;background:color-mix(in srgb,var(--co) 20%,transparent);overflow:hidden}#gd .gd-p i{display:block;height:100%;border-radius:5px;background:var(--co);transition:width .25s ease}
#gd .gd-a{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}#gd .gd-a button{min-height:42px;margin:0;padding:6px 14px;font-size:14px}#gd .gd-list{margin:12px 0 0;padding:0;list-style:none;display:grid;gap:6px;font-size:14px}#gd .gd-list li::before{content:"✓";margin-right:8px;color:var(--co);font-weight:700}
@media(prefers-reduced-motion:reduce){#gd .gd-r,#gd .gd-p i{transition:none}}`;

  function mount() {
    if (!$('#gd-css')) { const s = document.createElement('style'); s.id = 'gd-css'; s.textContent = css; document.head.append(s); }
    box?.remove(); box = document.createElement('div'); box.id = 'gd'; document.body.append(box); return box;
  }
  function card(title, text, buttons, extra = '') {
    mount().innerHTML = `<div class="gd-b" style="inset:0"></div><section class="gd-c mid" role="dialog" aria-modal="true" aria-labelledby="gd-t"><h3 id="gd-t">${title}</h3><p>${text}</p>${extra}<div class="gd-a">${buttons.map(([k, l], i) => `<button type="button" class="btn${i ? ' alt' : ''}" data-gd="${k}">${l}</button>`).join('')}</div></section>`;
    $('[data-gd]', box).focus();
  }
  function start(name = '') {
    stop(false); opener = document.activeElement; list = TASKS.filter(t => !t.when || t.when()); at = -1; save('0');
    const safe = String(name).replace(/[<>&"]/g, '').slice(0, 24);
    card(`Welcome${safe ? ', ' + safe : ' to LockInLah'}`, `Learn the site by doing ${list.length} small tasks. We highlight what to press, and the rest is locked until you finish.`, [['go', 'Start'], ['quit', 'Not now']]);
  }
  function resume() { const id = saved(); list = TASKS.filter(t => !t.when || t.when()); const i = list.findIndex(t => t.id === id); if (i < 0) return start(); show(i); }
  function stop(done = true) {
    clearInterval(timer); timer = 0; box?.remove(); box = null; target = null;
    if (done) { save(null); window.guideFinished?.(); if (opener?.isConnected) opener.focus?.(); opener = null; }
  }
  function show(i) {
    clearInterval(timer); at = i; clicked = false; target = null; opened = false; sent = false; shownAt = Date.now();
    if (i >= list.length) { save(null); window.guideFinished?.(); card('You’re ready', 'You can do this again any time from Help → Guide me.', [['quit', 'Done']], `<ul class="gd-list">${list.map(t => `<li>${t.title}</li>`).join('')}</ul>`); return; }
    const t = list[i]; save(t.id); if (t.open) t.open();
    mount().innerHTML = `${t.free ? '' : '<div class="gd-b"></div>'.repeat(4)}<div class="gd-r" hidden></div><section class="gd-c" role="dialog" aria-live="polite" aria-labelledby="gd-t"><div class="gd-n"><span>Task ${i + 1} of ${list.length}</span><button type="button" class="gd-x" data-gd="quit" aria-label="End the guide">✕</button></div><div class="gd-p"><i style="width:${i / list.length * 100}%"></i></div><h3 id="gd-t">${t.title}</h3><p>${t.text}</p>${t.id === 'folder' ? '' : '<div class="gd-a"><button type="button" class="btn alt" data-gd="skip">Skip</button></div>'}</section>`;
    place(); timer = setInterval(place, 120);
  }
  function next() { const t = list[at]; t?.after?.(); show(at + 1); }
  function place() {
    const t = list[at]; if (!box || !t) return;
    if ($('#app-nav')?.hidden) return stop(false); // signed out: carry on from this task after sign-in
    const found = t.at(), ready = Date.now() - shownAt > 350;
    if (ready && (t.done ? t.done() && (clicked || t.free) : clicked)) return next();
    if (!found) { const w = Date.now() - shownAt; if (!opened && t.page && w > 250) { opened = true; window.openNavPage?.(t.page); } else if (w > 5000) next(); return cover(null, t); } // not on this account's page: move on
    if (found !== target) { target = found; const r = found.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 170) found.scrollIntoView({ block: 'center' }); }
    cover(found.getBoundingClientRect(), t);
  }
  function cover(r, t) {
    const b = box.querySelectorAll('.gd-b'), ring = $('.gd-r', box), tip = $('.gd-c', box), W = innerWidth, H = innerHeight, set = (el, x, y, w, h) => { el.style.cssText = `left:${x}px;top:${y}px;width:${Math.max(0, w)}px;height:${Math.max(0, h)}px`; };
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    if (!r) { if (b.length) { set(b[0], 0, 0, W, H); for (let i = 1; i < 4; i++) set(b[i], 0, 0, 0, 0); } ring.hidden = true; tip.style.left = (W - tw) / 2 + 'px'; tip.style.top = (H - th) / 2 + 'px'; return; }
    const p = 5, x = Math.max(2, r.left - p), y = Math.max(2, r.top - p), x2 = Math.min(W - 2, r.right + p), y2 = Math.min(H - 2, r.bottom + p);
    if (b.length) { set(b[0], 0, 0, W, y); set(b[1], 0, y2, W, H - y2); set(b[2], 0, y, x, y2 - y); set(b[3], x2, y, W - x2, y2 - y); }
    ring.hidden = t.id === 'folder'; if (!ring.hidden) set(ring, x, y, x2 - x, y2 - y);
    let tx, ty;
    if (t.free) { tx = W > 820 ? 14 : (W - tw) / 2; ty = H - th - 14; }
    else if (W - x2 > tw + 24 && x < 260 && W > 820) { tx = x2 + 14; ty = y; }
    else { tx = (x + x2) / 2 - tw / 2; ty = y2 + 14 + th < H ? y2 + 14 : y - th - 14; }
    tip.style.left = Math.min(W - tw - 12, Math.max(12, tx)) + 'px'; tip.style.top = Math.min(H - th - 12, Math.max(12, ty)) + 'px';
  }
  document.addEventListener('click', e => {
    const own = e.target.closest?.('[data-gd]');
    if (own && box?.contains(own)) {
      e.preventDefault(); e.stopPropagation(); const k = own.dataset.gd;
      if (k === 'go') show(0); else if (k === 'again') start();
      else { if (k === 'skip') { if (list[at].id === 'folder') $('#ob-onboard-bd')?.remove(); if (list[at].id === 'close') { $('#nt-ed-bd .ov-mx')?.click(); if ($('#nt-ed-bd')) return; } show(at + 1); } else { if (list[at]?.id === 'folder') $('#ob-onboard-bd')?.remove(); stop(); } }
      return;
    }
    if (e.target.closest?.('[data-a="guide-start"]')) { e.preventDefault(); e.stopPropagation(); start(); return; }
    if (box && target?.contains(e.target)) clicked = true;
  }, true);
  document.addEventListener('submit', e => { if (box && target === e.target && e.target.querySelector('input')?.value.trim()) sent = clicked = true; }, true);
  // Keep the keyboard inside the task too.
  document.addEventListener('keydown', e => {
    if (!box || list[at]?.free || box.contains(e.target) || target?.contains(e.target)) return;
    if (e.key === 'Tab') { e.preventDefault(); (target && !target.disabled ? target : $('[data-gd]', box)).focus(); } else { e.preventDefault(); e.stopPropagation(); }
  }, true);
  window.startGuide = start;
  window.resumeGuide = () => { if (!saved() || box) return false; resume(); return true; };
})();
