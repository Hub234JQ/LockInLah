/* LockInLah — Revi's Anime look: opens frontend/companion/ in a locked frame (scripts only: no saved data, no sign-in, no other sites)
   and tells it what Revi is doing. Nothing loads until this look is chosen. Credits: frontend/companion/README.md */
(function () {
  const CAST = [['sori', 'Sori', 'Jake-wide7god'], ['nukoruku', 'Nukoruku', 'Nukoruk7'], ['lana', 'LanA', 'aed312961-web']];
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let box = null, ready = false, id = 'sori', mode = 'sleep', timer = 0, gone = null, flags = '';
  const tell = (t, more) => { try { box?.contentWindow?.postMessage({ t, ...more }, '*'); } catch {} };
  const pick = v => CAST.some(c => c[0] === v) ? v : 'sori';

  addEventListener('message', e => {
    if (!box || e.source !== box.contentWindow || e.data?.from !== 'revi-anime') return;
    if (e.data.t === 'hello') { tell('show', { id }); }
    else if (e.data.t === 'ready') { clearTimeout(timer); ready = true; flags = ''; box.classList.add('on'); tell('mode', { mode }); }
    else if (e.data.t === 'fail') lost();
  });
  function lost() { const back = gone; off(); back?.(); }
  function on(root, want, failed) {
    id = pick(want); gone = failed;
    if (box?.isConnected) { tell('show', { id }); return; }
    if (!document.createElement('canvas').getContext('webgl2')) { setTimeout(lost); return; }
    ready = false;
    box = document.createElement('iframe');
    box.className = 'noe-girl'; box.title = 'Revi'; box.tabIndex = -1; box.setAttribute('aria-hidden', 'true');
    box.setAttribute('sandbox', 'allow-scripts'); box.referrerPolicy = 'no-referrer';
    box.src = './frontend/companion/index.html?v=1';
    root.prepend(box);
    clearTimeout(timer); timer = setTimeout(function late() { if (ready) return; if (document.hidden) timer = setTimeout(late, 30000); else lost(); }, 30000);
  }
  function off() { clearTimeout(timer); box?.remove(); box = null; ready = false; gone = null; }
  /* called on every picture of Revi's page: keep the frame above the words */
  function place(height, state) {
    if (!box) return;
    const y = Math.round(height), h = y - box.offsetTop + 'px'; if (box.style.height !== h) { box.style.height = h; box.parentElement.style.setProperty('--girl', y + 'px'); }
    const f = `${+calm()}${+!!state.slow}${+!!state.off}`; if (ready && f !== flags) { flags = f; tell('set', { calm: calm(), slow: state.slow, off: state.off }); }
  }
  const MOODS = [[/\b(sorry|could ?n[o']t|cannot|can't|unavailable|went wrong|failed)\b/i, 'shy'], [/\b(well done|great|nice|good job|correct|congrat|awesome|perfect|welcome|good (morning|afternoon|evening))\b|!/i, 'happy'], [/\b(due (today|tomorrow)|late|overdue|careful|warning)\b/i, 'surprised']];
  window.reviAnime = {
    cast: CAST, pick, on, off, place,
    mode(m) { if (m === mode) return; mode = m; tell('mode', { mode: m }); },
    say(text, rate) { tell('say', { text, rate }); const mood = MOODS.find(m => m[0].test(text)); tell('feel', { id: mood ? mood[1] : 'default' }); },
    word(i) { tell('word', { i }); },
    hush() { tell('hush'); },
    look(x, y) { if (ready) tell('look', { x, y }); },
    active: () => !!box, ready: () => ready
  };
})();
