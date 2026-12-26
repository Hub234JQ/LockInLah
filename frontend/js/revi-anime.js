/* LockInLah — Revi's Anime look: opens frontend/companion/ in a locked frame (scripts only: no saved data, no sign-in, no other sites)
   and tells it what Revi is doing. Nothing loads until this look is chosen. Credits: frontend/companion/README.md */
(function () {
  const CAST = [['sori', 'Sori', 'Jake-wide7god'], ['nukoruku', 'Nukoruku', 'Nukoruk7'], ['lana', 'LanA', 'aed312961-web']];
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let portrait = null;
  let box = null, ready = false, id = 'sori', mode = 'sleep', timer = 0, gone = null, flags = '';
  const tell = (t, more) => { try { box?.contentWindow?.postMessage({ t, ...more }, '*'); } catch {} };
  const pick = v => CAST.some(c => c[0] === v) ? v : 'sori';

  addEventListener('message', e => {
    if (!box || e.source !== box.contentWindow || e.data?.from !== 'revi-anime') return;
    if (e.data.t === 'hello') { tell('show', { id }); }
    else if (e.data.t === 'ready') { clearTimeout(timer); ready = true; flags = ''; box.classList.add('on'); portrait?.remove(); portrait=null; tell('mode', { mode }); }
    else if (e.data.t === 'fail') lost();
  });
  function lost() {
    clearTimeout(timer); box?.remove(); box=null; ready=false;
    if (!portrait) {const back=gone; off(); back?.();}
  }
  function on(root, want, failed) {
    const next=pick(want);
    if (id===next && box?.isConnected) return;
    off(); id=next; gone=failed;
    // Display the bundled portrait while loading and keep it on devices without WebGL.
    const image=portrait=document.createElement('img');
    image.alt=''; image.className='noe-girl on'; image.style.objectFit='contain';
    image.onerror=()=>{
      if (portrait!==image) return;
      image.remove(); portrait=null;
      if (!box) lost();
    };
    image.src='./frontend/companion/characters/'+id+'/avatar.png';
    root.prepend(image);
    if (!window.WebGL2RenderingContext) return;
    ready = false;
    box = document.createElement('iframe');
    box.className = 'noe-girl'; box.title = 'Revi'; box.tabIndex = -1; box.setAttribute('aria-hidden', 'true');
    box.setAttribute('sandbox', 'allow-scripts'); box.referrerPolicy = 'no-referrer';
    box.src = './frontend/companion/index.html?v=4';
    root.prepend(box);
    clearTimeout(timer); timer = setTimeout(function late() { if (ready) return; if (document.hidden) timer = setTimeout(late, 30000); else lost(); }, 30000);
  }
  function off() { clearTimeout(timer); portrait?.remove(); portrait=null; box?.remove(); box = null; ready = false; gone = null; }
  /* called on every picture of Revi's page: keep the frame above the words */
  function place(height, state) {
    if (!box && !portrait) return;
    const y=Math.round(height);
    for (const layer of [box,portrait]) {
      if (!layer) continue;
      const h=Math.max(1,y-layer.offsetTop)+'px';
      if (layer.style.height!==h) {layer.style.height=h;layer.parentElement.style.setProperty('--girl',y+'px');}
    }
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
    active: () => !!(box || portrait), ready: () => ready
  };
})();
