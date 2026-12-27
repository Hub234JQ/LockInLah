/* LockInLah — Revi's Anime look: opens frontend/companion/ in a locked frame (scripts only: no saved data, no sign-in, no other sites)
   and tells it what Revi is doing. Nothing loads until this look is chosen. Credits: frontend/companion/README.md */
(function () {
  const CAST = [['sori', 'Sori', 'Jake-wide7god'], ['nukoruku', 'Nukoruku', 'Nukoruk7'], ['lana', 'LanA', 'aed312961-web']];
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let portrait = null, fallback = null, speech=null;
  // Without WebGL, paint the original layers at their native resolution.
  async function layeredPreview(image,name) {
    const base=new URL('./frontend/companion/',location.href);
    try {
      const rig=await (await fetch(new URL('characters/'+name+'/rig.json',base))).json();
      if(portrait!==image)return;
      const layers=await Promise.all(rig.parts.filter(p=>p.opacity&&!p.id.endsWith('_starry')&&p.id!=='mouth_pout')
        .sort((a,b)=>a.zIndex-b.zIndex).map(async p=>{
          const img=new Image();img.src=new URL(p.src,base);await img.decode();return {...p,img};
        }));
      if(portrait!==image)return;
      const stage=document.createElement('canvas'),ctx=stage.getContext('2d');
      stage.className=image.className;stage.style.cssText=image.style.cssText;
      stage.style.maxWidth='min(100%, 1080px)';const top=Math.max(0,Math.min(...layers.map(p=>p.bounds.y))-20);
      stage.width=rig.canvasWidth;stage.height=Math.min(rig.canvasHeight-top,Math.ceil((rig.headPivot[1]-top)*3.2));
      image.replaceWith(stage);portrait=stage;
      let previous='';
      fallback=now=>{
        const blink=!calm()&&now%4100<135;
        const open=!!speech&&(!speech.duration||now-speech.at<speech.duration*1000)&&Math.sin((now-speech.at)*.027)>-.25;
        const key=blink+':'+open;if(previous===key)return;previous=key;
        ctx.clearRect(0,0,stage.width,stage.height);
        for(const {id,bounds:b,img,opacity,visible} of layers){
          if(id.startsWith('eye_')?blink!==id.endsWith('_closed'):
             id.startsWith('mouth_')?open===id.endsWith('_closed'):!visible)continue;
          ctx.globalAlpha=opacity;ctx.drawImage(img,b.x,b.y-top,b.w,b.h);
        }
      };
      fallback(performance.now());
    } catch { /* retain the small preview when files are unavailable */ }
  }
  let box = null, ready = false, id = 'sori', mode = 'sleep', timer = 0, gone = null, flags = '';
  const tell = (t, more) => { try { box?.contentWindow?.postMessage({ t, ...more }, (location.origin === 'null' ? '*' : location.origin)); } catch {} };
  const pick = v => CAST.some(c => c[0] === v) ? v : 'sori';

  addEventListener('message', e => {
    if (!box || e.source !== box.contentWindow || e.data?.from !== 'revi-anime') return;
    if (e.data.t === 'hello') { tell('show', { id }); }
    else if (e.data.t === 'ready') { clearTimeout(timer); ready = true; flags = ''; box.classList.add('on'); portrait?.remove(); portrait=null; tell('mode', { mode }); if(speech)tell('say',speech); }
    else if (e.data.t === 'fail') lost();
  });
  function lost() {
    clearTimeout(timer); box?.remove(); box=null; ready=false;
    if (portrait) layeredPreview(portrait,id);
    else {const back=gone; off(); back?.();}
  }
  function on(root, want, failed) {
    const next=pick(want);
    if (id===next && box?.isConnected) return;
    off(); id=next; gone=failed;
    // Display the bundled portrait while loading and keep it on devices without WebGL.
    const image=portrait=document.createElement('img');
    image.alt=''; image.className='noe-girl on'; image.style.objectFit='contain';image.style.maxWidth='min(100%, 300px)';image.style.marginInline='auto';image.style.right='0';
    image.onerror=()=>{
      if (portrait!==image) return;
      image.remove(); portrait=null;
      if (!box) lost();
    };
    image.src='./frontend/companion/characters/'+id+'/avatar.png';
    root.prepend(image);
    if (!window.WebGL2RenderingContext) { layeredPreview(image,id);return; }
    ready = false;
    box = document.createElement('iframe');
    box.className = 'noe-girl'; box.title = 'Revi'; box.tabIndex = -1; box.setAttribute('aria-hidden', 'true');
    box.setAttribute('sandbox', 'allow-scripts'); box.referrerPolicy = 'no-referrer';
    box.src = './frontend/companion/index.html?v=6';
    root.prepend(box);
    clearTimeout(timer); timer = setTimeout(function late() { if (ready) return; if (document.hidden) timer = setTimeout(late, 30000); else lost(); }, 30000);
  }
  function off() { fallback=speech=null; clearTimeout(timer); portrait?.remove(); portrait=null; box?.remove(); box = null; ready = false; gone = null; }
  /* called on every picture of Revi's page: keep the frame above the words */
  function place(height, state) {
    if (!box && !portrait) return;
    if(fallback&&!state.off)fallback(performance.now());
    const y=Math.round(height);
    for (const layer of [box,portrait]) {
      if (!layer) continue;
      const h=Math.max(1,y-layer.offsetTop)+'px';
      if (layer.style.height!==h) {layer.style.height=h;layer.parentElement.style.setProperty('--girl',y+'px');}
    }
    const f = `${+calm()}${+!!state.slow}${+!!state.off}`; if (ready && f !== flags) { flags = f; tell('set', { calm: calm(), slow: state.slow, off: state.off }); }
  }
  const MOODS = [[/\b(sorry|could ?n[o']t|cannot|can't|unavailable|went wrong|failed)\b|ごめん|すみません|できません/i, 'shy'], [/\b(well done|great|nice|good job|correct|congrat|awesome|perfect|welcome|good (morning|afternoon|evening))\b|うれしい|おめでとう|よくでき|素晴らしい|[!！]/i, 'happy'], [/\b(due (today|tomorrow)|late|overdue|careful|warning)\b|締め切り|注意/i, 'surprised']];
  window.reviAnime = {
    cast: CAST, pick, on, off, place,
    mode(m) { if (m === mode) return; mode = m; tell('mode', { mode: m }); },
    say(text, rate, duration) { if(!box&&!portrait)return; speech={text,rate,duration,at:performance.now()};tell('say',speech); const mood = MOODS.find(m => m[0].test(text)); tell('feel', { id: mood ? mood[1] : 'default' }); },
    word(i) { tell('word', { i }); },
    hush() { speech=null; tell('hush'); },
    look(x, y) { if (ready) tell('look', { x, y }); },
    active: () => !!(box || portrait), ready: () => ready
  };
})();
