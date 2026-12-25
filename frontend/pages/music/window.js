const MUSIC_PINNED='rq-music-pinned',MUSIC_BAR_POS='amlq-pos-music-bar',MUSIC_BAR_LOCK='amlq-music-bar-lock';
const MUSIC_COMPACT_POS='rq-music-compact-pos';const MUSIC_HIDE_SECS='rq-music-hide-secs',MUSIC_HIDE_OPTS=[3,5,10,30,60,0];
/* how long minimized Music stays before hiding (0 = never hide) */
const musicHideSecs=()=>{const v=Number(ls.get(MUSIC_HIDE_SECS,3));return MUSIC_HIDE_OPTS.includes(v)?v:3};
const MUSIC_MINIMIZE_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
let musicHideTimer;
const TOOL_ORDER='rq-tool-pin-order';
const toolPinKey=id=>id==='music-panel'?MUSIC_PINNED:'rq-pin-'+id;
/* only the music player can sit in the side column. Chat, calculator and timer always float */
const toolShouldPin=id=>id==='music-panel'&&!UTILITY_MOBILE.matches&&ls.get(toolPinKey(id),false)===true;
const utilityOrder=()=>{const order=ls.get(TOOL_ORDER,[]);return Array.isArray(order)?order:[]};
function toolPinControls(title,icon=false){
  return `<span class="utility-order" hidden><button type="button" class="chip" data-pin-move="-1" aria-label="Move ${title} up" title="Move up">↑</button><button type="button" class="chip" data-pin-move="1" aria-label="Move ${title} down" title="Move down">↓</button></span><button type="button" class="chip tool-pin-button" data-tool-pin="${title}" ${icon?'data-pin-icon':''} aria-pressed="false">Pin</button>`;
}
function refreshUtilityOrder(){
  const dock=document.getElementById('utility-dock');
  if(!dock)return;
  const panels=[...dock.children].filter(panel=>!panel.hidden);
  panels.forEach((panel,index)=>{
    panel.querySelector('.utility-order').hidden=panels.length<2;
    panel.querySelector('[data-pin-move="-1"]').setAttribute('aria-disabled',index===0);
    panel.querySelector('[data-pin-move="1"]').setAttribute('aria-disabled',index===panels.length-1);
  });
}
function utilityDock(){
  let dock=document.getElementById('utility-dock');
  if(dock)return dock;
  dock=document.createElement('aside');dock.className='utility-dock';dock.id='utility-dock';dock.setAttribute('aria-label','Pinned tools');
  document.body.append(dock);
  /* drag a pinned tool by its title bar to put it above or below the others */
  dock.addEventListener('pointerdown',e=>{
    const head=e.target.closest('.calculator-head,.chd');
    if(!head||e.button>0||e.target.closest('button,input,select,textarea,a,label'))return;
    const panel=head.closest('.tool-pinned');if(!panel||panel.parentElement!==dock)return;
    if([...dock.children].filter(c=>!c.hidden).length<2)return;
    e.preventDefault();head.setPointerCapture?.(e.pointerId);
    let moved=false;const startY=e.clientY;
    const move=ev=>{
      if(!moved&&Math.abs(ev.clientY-startY)<6)return;
      if(!moved){moved=true;panel.classList.add('dragging');dock.classList.add('reordering')}
      const y=ev.clientY,others=[...dock.children].filter(c=>!c.hidden&&c!==panel);
      const before=others.find(o=>{const r=o.getBoundingClientRect();return y<r.top+r.height/2})||null;
      const now=[...dock.children].filter(c=>!c.hidden);const want=before?others.indexOf(before):others.length;
      if(now.indexOf(panel)!==want){const ref=before||null;if(dock.moveBefore)dock.moveBefore(panel,ref);else dock.insertBefore(panel,ref)}
      const dr=dock.getBoundingClientRect();if(y<dr.top+40)dock.scrollTop-=14;else if(y>dr.bottom-40)dock.scrollTop+=14;
    };
    const up=()=>{
      head.removeEventListener('pointermove',move);head.removeEventListener('pointerup',up);head.removeEventListener('pointercancel',up);
      panel.classList.remove('dragging');dock.classList.remove('reordering');
      if(!moved)return;
      const order=[...dock.children].map(child=>child.id);
      ls.set(TOOL_ORDER,[...order,...utilityOrder().filter(id=>!order.includes(id))]);
      refreshUtilityOrder();
    };
    head.addEventListener('pointermove',move);head.addEventListener('pointerup',up);head.addEventListener('pointercancel',up);
  });
  dock.addEventListener('click',event=>{
    const button=event.target.closest('[data-pin-move]');
    if(!button||button.getAttribute('aria-disabled')==='true')return;
    const panel=button.closest('.tool-pinned');
    const panels=[...dock.children].filter(child=>!child.hidden);
    const direction=Number(button.dataset.pinMove);
    const other=panels[panels.indexOf(panel)+direction];
    if(!other)return;
    const before=direction<0?other:other.nextElementSibling;
    if(dock.moveBefore)dock.moveBefore(panel,before);
    else dock.insertBefore(panel,before);
    const order=[...dock.children].map(child=>child.id);
    ls.set(TOOL_ORDER,[...order,...utilityOrder().filter(id=>!order.includes(id))]);
    refreshUtilityOrder();
    button.focus({preventScroll:true});
    panel.scrollIntoView({block:'nearest'});
  });
  return dock;
}
function dockUtilityPanel(panel,pinned){
  panel.classList.toggle('tool-pinned',pinned);
  panel.setAttribute('role',pinned?'complementary':'dialog');
  const header=panel.querySelector('.calculator-head');
  if(header)header.toggleAttribute('data-floating',!pinned);
  const button=panel.querySelector('[data-tool-pin]');
  const head=panel.querySelector('.calculator-head,.chd');if(head){if(pinned)head.title='Drag to move up or down';else if(head.classList.contains('chd'))head.title='Drag to move';}
  if(button){const label=(pinned?'Expand ':'Pin ')+button.dataset.toolPin;
    button.innerHTML=pinned?MUSIC_IC.expand:MUSIC_IC.pin;button.classList.add('mpin');
    button.setAttribute('aria-label',label);button.title=label;button.setAttribute('aria-pressed',pinned)}
  if(pinned){
    const dock=utilityDock();
    if(panel.parentElement!==dock){
      const order=utilityOrder(),index=order.indexOf(panel.id);
      const before=index<0?null:[...dock.children].find(child=>order.indexOf(child.id)>index)||null;
      dock.insertBefore(panel,before);
      if(index<0)ls.set(TOOL_ORDER,[...order,panel.id]);
    }
  }else if(panel.parentElement?.id==='utility-dock'){
    const uo=panel.querySelector('.utility-order');if(uo)uo.hidden=true;
    document.body.append(panel);
  }
  refreshUtilityOrder();
}
function toggleToolPin(panel){
  if(UTILITY_MOBILE.matches)return;
  const pinned=!toolShouldPin(panel.id);
  ls.set(toolPinKey(panel.id),pinned);
  dockUtilityPanel(panel,pinned);
  if(!pinned)panel._place?.();
  panel.querySelector('[data-tool-pin]').focus({preventScroll:true});
}
const musicIsPinned=()=>!!document.getElementById('music-panel')?.classList.contains('music-pinned');
/* the box with the YouTube video. An iframe starts again when it is taken out of the page, so it is moved with moveBefore (it keeps playing) and never drawn over */
function musicVideoBox(){
  let v=document.getElementById('music-video');if(v)return v;
  v=document.createElement('section');v.id='music-video';v.className='music-video';v.hidden=true;v.setAttribute('aria-label','YouTube video');
  const body=document.getElementById('music-body');if(body)body.before(v);else document.body.append(v);return v;
}
function musicMove(parent,node,before=null){
  if(!node||node.parentElement===parent&&node.nextSibling===before)return;
  try{parent.moveBefore(node,before)}catch{parent.insertBefore(node,before)}
}
function layoutMusicPlayer(panel){
  const player=panel.querySelector('.music-player');
  if(!player)return;
  const cover=panel.querySelector('.music-cover');
  const controls=panel.querySelector('#music-external-controls');
  if(panel.classList.contains('music-pinned')){
    musicMove(panel.querySelector('.music-cover-slot'),cover);
    panel.querySelector('.music-controls-slot').append(controls);
  }else{
    if(player.firstElementChild!==cover)musicMove(player,cover,player.firstChild);
    player.insertBefore(controls,player.querySelector('#music-status'));
  }
}
function musicDock(){
  let dock=document.getElementById('music-dock');
  if(dock)return dock;
  dock=document.createElement('aside');
  dock.id='music-dock';dock.className='utility-dock';dock.setAttribute('aria-label','Minimized music player');
  document.body.append(dock);
  dragMove(dock,MUSIC_COMPACT_POS,'.calculator-head',false,{onDrop:revealMinimizedMusic});
  dock.addEventListener('dblclick',event=>{
    if(event.target.closest('.calculator-head')&&!event.target.closest('button'))dock._reset();
  });
  return dock;
}
function showCompactMusic(panel,visible){
  if(!visible&&panel.contains(document.activeElement))
    document.getElementById('menufab')?.focus({preventScroll:true});
  panel.classList.toggle('music-auto-hidden',!visible);
  panel.inert=!visible;
  document.getElementById('musicfab')?.setAttribute('aria-expanded',String(visible));
  if(visible&&musicIsPinned())panel.parentElement._place?.();
}
function revealMinimizedMusic(){
  const panel=document.getElementById('music-panel');
  if(!MUSICOPEN||!panel||!musicIsPinned()||UTILITY_MOBILE.matches)return;
  clearTimeout(musicHideTimer);
  showCompactMusic(panel,true);
  const secs=musicHideSecs();if(!secs)return;
  musicHideTimer=setTimeout(function hide(){
    if(panel.parentElement.classList.contains('dragging')){
      musicHideTimer=setTimeout(hide,secs*1000);return;
    }
    showCompactMusic(panel,false);
  },secs*1000);
}
const musicBarBgPct=()=>{const v=Number(ls.get('amlq-music-bar-bg-pct',50));return Number.isFinite(v)?Math.max(0,Math.min(100,Math.round(v))):50};
const musicBarPct=()=>{const v=Number(ls.get('amlq-music-bar-pct',100));return Number.isFinite(v)?Math.max(20,Math.min(100,Math.round(v))):100};
const fcfgSliderPct=(el)=>((Number(el.value)-Number(el.min||0))/Math.max(1,Number(el.max||100)-Number(el.min||0))*100).toFixed(1)+'%';
document.addEventListener('input',event=>{
  if(event.target.id==='theme-pick-accent'||event.target.id==='theme-pick-bg'||event.target.id==='theme-pick-text'){
    const cur=getCustomTheme();
    if(event.target.id==='theme-pick-accent')cur.accent=event.target.value;
    else if(event.target.id==='theme-pick-bg'){cur.bg=event.target.value;cur.text=''}
    else cur.text=event.target.value;
    ls.set(THEME_CUSTOM_KEY,cur);
    ls.set(THEME_KEY,'custom');
    applyTheme();
    const ah=document.getElementById('theme-pick-accent-hex');if(ah)ah.textContent=cur.accent;
    const bh=document.getElementById('theme-pick-bg-hex');if(bh)bh.textContent=cur.bg;
    const ti=document.getElementById('theme-pick-text'),th=document.getElementById('theme-pick-text-hex');
    if(ti&&event.target.id==='theme-pick-bg')ti.value=autoInkForBg(cur.bg);
    if(th)th.textContent=cur.text||'Auto';
    const cb=document.querySelector('[data-theme-choice="custom"]');
    if(cb){
      cb.style.setProperty('--sample',cur.accent);
      cb.style.setProperty('--sample-bg',cur.bg);
      document.querySelectorAll('[data-theme-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b===cb)));
    }
    return;
  }
  if(event.target.id==='music-bar-bg-pct'){
    ls.set('amlq-music-bar-bg-pct',Number(event.target.value));
    event.target.style.setProperty('--val',fcfgSliderPct(event.target));
    const o=document.getElementById('music-bar-bg-pct-v');if(o)o.textContent=event.target.value+'%';
    applyMusicTransparency();
  }else if(event.target.id==='music-bar-pct'){
    ls.set('amlq-music-bar-pct',Number(event.target.value));
    event.target.style.setProperty('--val',fcfgSliderPct(event.target));
    const o=document.getElementById('music-bar-pct-v');if(o)o.textContent=event.target.value+'%';
    applyMusicTransparency();
  }
});
document.addEventListener('change',event=>{
  if(event.target.id!=='music-hide-secs')return;
  ls.set(MUSIC_HIDE_SECS,Number(event.target.value));
  const panel=document.getElementById('music-panel');
  if(MUSICOPEN&&panel&&musicIsPinned())revealMinimizedMusic();
});
function applyMusicTransparency(){
  const panel=document.getElementById('music-panel');
  const bg=musicBarBgPct(),bar=musicBarPct(),compact=!!ls.get('amlq-music-disc-only',false);
  if(panel){
    panel.style.setProperty('--music-bar-bg',bg+'%');
    panel.style.setProperty('--music-bar-opacity',String(bar/100));
    panel.classList.toggle('music-disc-only',compact);
    const btn=panel.querySelector('[data-music="music-compact"]');
    if(btn){btn.classList.toggle('on',compact);btn.setAttribute('aria-pressed',String(compact))}
  }
}
function toggleMusicPanel(){
  if(MUSICOPEN){
    if(musicIsPinned())revealMinimizedMusic();
    else closeMusic();
  }else{
    if(PHONE()){closeCalculator();if(CHATOPEN)chatClose()}
    openMusic();
  }
}
document.addEventListener('keydown',event=>{
  const k=event.key,c=event.code,kc=event.keyCode;
  if(k==='AudioVolumeUp'||c==='AudioVolumeUp'||k==='VolumeUp'||kc===175||k==='AudioVolumeDown'||c==='AudioVolumeDown'||k==='VolumeDown'||kc===174){
    if(MUSICOPEN){
      if(musicIsPinned())revealMinimizedMusic();
    }else if(!UTILITY_MOBILE.matches&&VIEW!=='gate'){
      ls.set(MUSIC_PINNED,true);
      openMusic();
    }
  }
},true);
function musicBarButtons(panel){
  const lock=panel.querySelector('[data-music-lock]'),top=panel.querySelector('[data-music-top]');if(!lock)return;
  const on=!!ls.get(MUSIC_BAR_LOCK,false),moved=!!ls.get(MUSIC_BAR_POS,null);
  lock.classList.toggle('on',on);lock.setAttribute('aria-pressed',String(on));
  lock.title=on?'Bubble is locked. Press to let it move.':'Lock the bubble so it can’t be moved';lock.setAttribute('aria-label','Lock bubble position');
  top.disabled=!moved;top.title=moved?'Move the bubble back to the top centre':'The bubble is at the top centre';
}
function setMusicPinned(panel,pinned){
  clearTimeout(musicHideTimer);
  panel.classList.toggle('music-pinned',pinned);
  panel.classList.toggle('tool-pinned',pinned);
  panel.setAttribute('role',pinned?'complementary':'dialog');
  const header=panel.querySelector('.calculator-head');
  header.toggleAttribute('data-floating',!pinned);
  const locked=pinned&&ls.get(MUSIC_BAR_LOCK,false);
  panel.classList.toggle('music-locked',locked);
  header.title=locked?'':'Drag to move. Double-click to reset position.';
  musicBarButtons(panel);
  const button=panel.querySelector('[data-music-minimize]');
  const label=pinned?'Expand Music':'Minimize Music';
  button.innerHTML=pinned?MUSIC_IC.expand:MUSIC_MINIMIZE_ICON;
  button.setAttribute('aria-label',label);button.title=label;
  if(pinned){
    panel.style.left='';panel.style.top='';panel.style.right='';panel.style.bottom='';
  }
  layoutMusicPlayer(panel);
  if(pinned){panel._place?.();revealMinimizedMusic()}
  else{
    showCompactMusic(panel,true);
    panel._place();
  }
}
function musicPanel(){
  let panel=document.getElementById('music-panel');
  if(!panel){
    panel=document.createElement('aside');panel.id='music-panel';panel.className='calculator musicpanel';panel.hidden=true;
    panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Music');
    panel.innerHTML=`<header class="calculator-head">
      <div class="music-cover-slot"></div>
      <span class="music-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
      <h2 id="music-title"><span class="music-panel-title">Music</span><span class="music-compact-title" id="music-compact-title">Music</span></h2>
      <div class="music-controls-slot"></div>
      <div class="tool-header-actions">
        <button class="chip${ls.get('amlq-music-disc-only',false)?' on':''}" type="button" data-music="music-compact" aria-pressed="${!!ls.get('amlq-music-disc-only',false)}" aria-label="Compact minimized bar (cover and equalizer only)" title="Compact mode (cover &amp; equalizer only)"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
        <button class="chip" type="button" data-music-lock aria-label="Lock bubble position">${ic('lock')}</button>
        <button class="chip" type="button" data-music-top aria-label="Move bubble to top centre"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14M12 20V9m-5 5 5-5 5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <button class="chip" type="button" data-music-minimize aria-label="Minimize Music" title="Minimize Music">${MUSIC_MINIMIZE_ICON}</button>
        <button class="chip" id="music-close" type="button" aria-label="Close music" title="Close music"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
      </div>
    </header><div id="music-body"></div>`;
    panel.insertBefore(musicVideoBox(),panel.querySelector('#music-body'));
    panel.addEventListener('submit',event=>{
      if(event.target.id==='music-youtube-form'){event.preventDefault();addYouTube()}
      else if(event.target.id==='music-search-form'){event.preventDefault();searchMusic(new FormData(event.target).get('song'))}
      else if(event.target.id==='music-search-key-form'){
        event.preventDefault();
        const key=new FormData(event.target).get('key').trim();
        if(key){ls.set(MUSIC_YOUTUBE_KEY,key);resetMusicSearch();drawMusic()}
      }
    });
    panel.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.id==='music-close'){closeMusic(true);return}
      if(b.matches('[data-music-sing]')){musicSing();return}
      if(b.matches('[data-music-lock]')){ls.set(MUSIC_BAR_LOCK,!ls.get(MUSIC_BAR_LOCK,false));musicBarButtons(panel);return}
      if(b.matches('[data-music-top]')){ls.del(MUSIC_BAR_POS);musicBarButtons(panel);return}
      if(b.matches('[data-music-minimize]')){
        if(UTILITY_MOBILE.matches)return;
        const pinned=!musicIsPinned();
        ls.set(MUSIC_PINNED,pinned);setMusicPinned(panel,pinned);updateMusicControls();
        if(!panel.inert)b.focus({preventScroll:true});
        return;
      }
      if(b.dataset.music){
        musicButton(b);
        if(musicIsPinned())revealMinimizedMusic();
      }
    });
    document.body.append(panel);dragMove(panel,()=>musicIsPinned()?MUSIC_BAR_POS:'amlq-pos-music','.calculator-head',false,{movable:()=>!musicIsPinned()||!ls.get(MUSIC_BAR_LOCK,false),onDrop:()=>{if(musicIsPinned())revealMinimizedMusic()}});
    panel.addEventListener('dblclick',e=>{if(e.target.closest('.calculator-head')&&!e.target.closest('button')){panel._reset()}});
  }
  return panel;
}
function closeMusic(restoreFocus=false,keepPin=false){
  const panel=document.getElementById('music-panel');if(!panel||panel.hidden)return;
  clearTimeout(musicHideTimer);
  panel.hidden=true;panel.inert=false;MUSICOPEN=false;stopLaptopMusicCheck();stopListenbrainz();
  if(!keepPin&&musicIsPinned())ls.set(MUSIC_PINNED,false);
  Object.assign(helperVideo,{key:'',id:'',lookup:null});
  document.getElementById('music-helper-player')?.replaceChildren();updateMusicControls();
  const fab=document.getElementById('musicfab');fab?.setAttribute('aria-expanded','false');
  if(restoreFocus)document.getElementById('menufab')?.focus({preventScroll:true});
}
function musicFab(){
  let fab=document.getElementById('musicfab');
  if(!fab){
    fab=document.createElement('button');fab.id='musicfab';fab.type='button';fab.className='btn alt chatfab';
    fab.textContent='♪';fab.setAttribute('aria-label','Music');fab.setAttribute('aria-expanded','false');fab.setAttribute('aria-controls','music-panel');
    fab.addEventListener('click',toggleMusicPanel);
    document.body.appendChild(fab);dragMove(fab,'amlq-pos-musicfab');fab.title='Music. Tap to open. Drag to move.';
  }
  fab.hidden=VIEW==='gate'||UTILITY_MOBILE.matches;
  if(fab.hidden)closeMusic(false,true);
  else restoreMusicFab();   // bring back the now-playing preview after a refresh
}
// After a page refresh the queue lives only in memory and is lost. Reload the saved
// track list and last-played track in the background so the mini-player shows what
// was playing (paused — browsers block auto-resume; one tap plays it again).
let MUSIC_FAB_RESTORED=false;
async function restoreMusicFab(){
  if(MUSIC_FAB_RESTORED||music.loaded||music.busy)return;
  if(!ls.get(MUSIC_LAST,null)&&!ls.get(MUSIC_POS_KEY,null))return;  // nothing was playing
  MUSIC_FAB_RESTORED=true;
  try{
    music.tracks=await readMusic();
    const savedPos=ls.get(MUSIC_POS_KEY,null);
    const last=music.tracks.find(t=>t.id===ls.get(MUSIC_LAST,null))
      ||(savedPos?.videoId&&music.tracks.find(t=>t.videoId===savedPos.videoId))
      ||music.tracks[0];
    if(last){music.loaded=true;setMusicTrack(last,false);updateMusicControls?.()}
  }catch{}
}
async function openMusic(){
  const panel=musicPanel();MUSICOPEN=true;panel.hidden=false;applyMusicTransparency();
  setMusicPinned(panel,!UTILITY_MOBILE.matches&&toolShouldPin(panel.id));
  if(!musicIsPinned()&&!UTILITY_MOBILE.matches)requestAnimationFrame(()=>panel._place());
  setTimeout(()=>{watchLaptopMusic();watchSpotify()});
  if(music.loaded||music.busy){drawMusic();return}
  music.busy=true;
  try{
    drawMusic();
    music.tracks=await readMusic();
    const savedPos=ls.get(MUSIC_POS_KEY,null);
    const lastTrack=music.tracks.find(track=>track.id===ls.get(MUSIC_LAST,null))
      ||(savedPos?.videoId&&music.tracks.find(track=>track.videoId===savedPos.videoId))
      ||music.tracks[0];
    setMusicTrack(lastTrack,false);
  }catch{music.local=false}
  finally{music.loaded=true;music.busy=false;drawMusic()}
}

/* "Connect your music" lives in Settings → Features */
function musicSourcesSettings(){
  const curHide=musicHideSecs(),bg=musicBarBgPct(),bar=musicBarPct();
  const barVal=((bar-20)/80*100).toFixed(1)+'%';
  const hideChips=MUSIC_HIDE_OPTS.map(v=>`<button type="button" class="chip${v===curHide?' on':''}" data-music-hide="${v}">${v===0?'Never':v<60?v+'s':'1 min'}</button>`).join('');
  return `<div class="music-sources" id="music-sources">
    <div><span class="fcfg-lbl">Hide minimized bar after</span><div class="fcfg-chips">${hideChips}</div><p class="mut" style="margin:6px 0 0;font-size:12px">Press Volume Up/Down to show the bar anytime.</p></div>
    <div class="fcfg-sec"><span class="fcfg-lbl">Minimized bar appearance</span>
      <div class="fcfg-sliders">
        <label class="fcfg-slider"><span class="fcfg-slider-hd"><span>Background opacity</span><b id="music-bar-bg-pct-v">${bg}%</b></span><input type="range" id="music-bar-bg-pct" min="0" max="100" step="5" value="${bg}" style="--val:${bg}%"></label>
        <label class="fcfg-slider"><span class="fcfg-slider-hd"><span>Bar visibility</span><b id="music-bar-pct-v">${bar}%</b></span><input type="range" id="music-bar-pct" min="20" max="100" step="5" value="${bar}" style="--val:${barVal}"></label>
      </div>
    </div>
    <div class="fcfg-sec"><span class="fcfg-lbl">Connected apps</span><div class="msrc-list">${laptopMusicCard()}${listenbrainzCard()}</div></div>
  </div>`;
}
function openFeatureConfigModal(kind){
  if(kind==='areas')return homeEdit(); // look-settings.js
  closeModal();
  MODAL=document.createElement('div');MODAL.className='modal';MODAL.setAttribute('role','dialog');MODAL.setAttribute('aria-modal','true');
  if(kind==='fsync'){
    const on=folderSyncOn(),ms=folderSyncMs();
    const opts=[[900000,'15 min'],[3600000,'1 hr'],[21600000,'6 hr'],[86400000,'1 day'],[259200000,'3 days']];
    MODAL.innerHTML=`<div class="card">
      <div class="fcfg-hd"><h3>${ic('folder')} Folder auto-sync</h3><button type="button" class="chip" data-m="no" aria-label="Close" style="width:34px;height:34px;min-width:34px;min-height:34px;padding:0;border-radius:10px">✕</button></div>
      <p class="mut" style="margin:0 0 12px;font-size:13px">Applies only to linked local <b>Tracker</b> and <b>Obsidian</b> folders. Timetable, Projects, Notes, and Quizzes always sync automatically to the cloud.</p>
      <div class="fcfg-sec"><div class="row" style="justify-content:space-between;align-items:center"><b>Auto-sync</b><div class="fcfg-chips"><button type="button" class="chip${on?' on':''}" data-a="fsync-on" data-v="1">On</button><button type="button" class="chip${!on?' on':''}" data-a="fsync-on" data-v="0">Off</button></div></div></div>
      <div class="fcfg-sec"><span class="fcfg-lbl">Sync interval</span><div class="fcfg-chips">${opts.map(([v,l])=>`<button type="button" class="chip${ms===v?' on':''}" data-a="fsync-ms" data-v="${v}">${l}</button>`).join('')}</div></div>
      <div class="row" style="justify-content:flex-end;margin-top:16px"><button type="button" class="btn" data-m="no" style="border-radius:10px;min-height:36px;padding:6px 18px">Done</button></div>
    </div>`;
  }else if(kind==='music'){
    MODAL.innerHTML=`<div class="card">
      <div class="fcfg-hd"><h3>${ic('music')} Music settings</h3><button type="button" class="chip" data-m="no" aria-label="Close" style="width:34px;height:34px;min-width:34px;min-height:34px;padding:0;border-radius:10px">✕</button></div>
      ${musicSourcesSettings()}
      <div class="row" style="justify-content:flex-end;margin-top:16px"><button type="button" class="btn" data-m="no" style="border-radius:10px;min-height:36px;padding:6px 18px">Done</button></div>
    </div>`;
    setTimeout(()=>{watchLaptopMusic();watchListenbrainz()},20);
  }
  MODAL.addEventListener('click',e=>{
    if(e.target===MODAL||e.target.closest('[data-m="no"]')){closeModal();if(VIEW==='settings')settings();return}
    const hideBtn=e.target.closest('[data-music-hide]');
    if(hideBtn){
      ls.set(MUSIC_HIDE_SECS,Number(hideBtn.dataset.musicHide));
      MODAL.querySelectorAll('[data-music-hide]').forEach(b=>b.classList.toggle('on',b===hideBtn));
      const panel=document.getElementById('music-panel');
      if(MUSICOPEN&&panel&&musicIsPinned())revealMinimizedMusic();
      return;
    }
    const btn=e.target.closest('[data-a]');
    if(btn&&kind==='fsync'){
      if(btn.dataset.a==='fsync-on'){ls.set('amlq-folder-sync-on',btn.dataset.v==='1');openFeatureConfigModal('fsync');if(VIEW==='settings')settings()}
      else if(btn.dataset.a==='fsync-ms'){ls.set('amlq-folder-sync-ms',Number(btn.dataset.v));openFeatureConfigModal('fsync');if(VIEW==='settings')settings()}
    }
    const mb=e.target.closest('[data-music]');
    if(mb)musicButton(mb);
  });
  document.body.appendChild(MODAL);
}
const musicWatchOK=()=>MUSICOPEN||!!document.getElementById('music-sources');
/* K Sing opens on the song that is playing */
function musicSing(){
  const ext=laptopMode()?extTrack():null,t=ext||musicTrack(),raw=ext?.source==='ksing'?'':String(t?.title||t?.name||'');
  const cut=raw.replace(/^\s*[\[(【「『][^\])】」』]*[\])】」』]\s*/,'').split(/[\[(【「『|｜《]|\s-\s*(?:official|music|lyric)/i)[0].replace(/\b(?:official|lyrics?|music) (?:music )?(?:video|audio)\b/gi,'').trim();
  const q=[cut.replace(/\s+[-–—·]\s+/g,' '),/\s[-–—]\s/.test(cut)?'':t?.artist].filter(Boolean).join(' ').slice(0,90).trim();
  if(!musicIsPinned())closeMusic(true);
  openNavPage('karaoke');
  if(q&&!KK.run&&!KK.starting&&!KK.track){KK.q=q;void kkSearch()}
}
function drawMusic(){
  {const ms=document.querySelector('#music-sources .msrc-list');if(ms)ms.innerHTML=laptopMusicCard()+listenbrainzCard()}
  const box=document.getElementById('music-body');
  if(!MUSICOPEN||!box)return;
  const panel=box.closest('.musicpanel');
  const video=box.querySelector('#music-helper-player iframe');
  const clip=musicVideoBox(),cover=box.querySelector('.music-cover'),stay=cover?.contains(clip)&&!!clip.querySelector('iframe'); // a video that is playing here stays where it is
  if(!stay&&panel.contains(clip))musicMove(panel,clip,box);
  for(const slot of panel.querySelectorAll('.music-cover-slot,.music-controls-slot'))slot.replaceChildren();
  const html=`<section class="zone music-player"><div class="music-cover">
      <img id="music-art" class="music-art" alt="Cover of the song playing" hidden>
      <span class="music-art-placeholder" aria-hidden="true">♪</span></div>
      <div id="music-helper-video" class="music-helper-video" hidden>
        <div id="music-helper-player"></div>
        <div class="row"><button type="button" class="chip" id="music-helper-play" data-music="helper-video-play" hidden>Show video</button>
        <a id="music-helper-watch" target="_blank" rel="noopener noreferrer" hidden>Open in YouTube Music</a></div>
        <details id="music-helper-link-box"><summary>YouTube Music video</summary>
          <label class="row"><input type="checkbox" id="music-helper-autoplay">Auto-play muted</label>
          <p class="mut msrc-help">Looks up the title and artist in MusicBrainz when a video link is missing.</p><div class="msrc-form">
          <input type="url" id="music-helper-link" aria-label="YouTube Music video link" maxlength="2000" placeholder="Paste video link (optional)">
          <button type="button" class="btn alt" data-music="helper-video-find">Find or open video</button></div></details>
        <p id="music-helper-status" class="mut" role="status"></p>
      </div>
      <div class="music-info"><div class="mnow"><span class="mut" id="music-current-label">Now playing</span><div id="music-current"></div></div><div id="music-next-info" class="mnext"><span class="mut">Up next</span> <span id="music-next-title"></span></div></div>
      <div id="music-external-controls">
      <div class="mctl"><button class="mbtn" data-music="previous" id="music-prev" aria-label="Previous" title="Previous">${MUSIC_IC.prev}</button><button class="mbtn main" data-music="toggle" id="music-play" aria-label="Play" title="Play" data-ic="play">${MUSIC_IC.play}</button><button class="mbtn" data-music="next" id="music-next" aria-label="Next" title="Next">${MUSIC_IC.next}</button></div>
      <div class="mseek"><input id="music-seek" type="range" min="0" max="0" step="0.1" value="0" aria-label="Track position"><span class="mut" id="music-time">0:00 / 0:00</span></div></div>
      <p id="music-status" class="mut" role="status" style="margin:4px 0 0"></p><a id="music-watch" target="_blank" rel="noopener noreferrer" hidden>Open on YouTube</a></section>
    <section class="zone music-queue-section">
      <button type="button" class="chip mq-show" data-mq-show>Play your own songs</button>
      <div class="ytm-tabs" role="tablist" aria-label="Music sections">
        <button type="button" role="tab" aria-selected="${ytmState.tab!=='playlists'}" class="${ytmState.tab!=='playlists'?'on':''}" data-music="ytm-tab" data-tab="search">Search</button>
        <button type="button" role="tab" aria-selected="${ytmState.tab==='playlists'}" class="${ytmState.tab==='playlists'?'on':''}" data-music="ytm-tab" data-tab="playlists">Playlists</button>
        <button type="button" data-music-sing title="Sing this song in K Sing">K Sing</button>
      </div>
      ${ytmState.tab==='playlists'
        ?`<div class="ytm-box" id="ytm-box">${ytmHTML()}</div>`
        :`<form id="music-search-form" class="msearch"><input name="song" type="search" placeholder="Search songs on YouTube Music…" aria-label="Search songs" value="${esc(musicSearch.query||'')}" maxlength="120" required><button class="btn" type="submit" ${music.busy?'disabled':''}>Search</button></form>
          <div id="music-search-results"></div>`}
      <button class="chip" id="music-follow-connected" data-music="follow-connected" type="button" hidden>Follow connected music</button></section>`;
  if(stay){
    const t=document.createElement('template');t.innerHTML=html;
    const player=cover.parentElement,fresh=t.content.querySelector('.music-player');fresh.querySelector('.music-cover').remove();
    for(const n of [...player.childNodes])if(n!==cover)n.remove();
    player.append(...fresh.childNodes);
    for(const n of [...box.childNodes])if(n!==player)n.remove();
    box.append(t.content.querySelector('.music-queue-section'));
  }else box.innerHTML=html;
  if(video)box.querySelector('#music-helper-player').append(video);
  layoutMusicPlayer(panel);
  // Show the YouTube video INSIDE the cover box (image-1 layout) instead of a separate chrome-heavy embed.
  placeVideoInCover(box);
  drawMusicSearch();
  if(ytmState.token&&!ytmState.playlists.length&&!ytmState.busy&&!ytmState.message)void ytmLoadPlaylists();
  updateMusicControls();
}
// Move the YouTube video (#music-video) into the cover box so it plays in the clean
// image-1 layout.
function placeVideoInCover(box){
  if(!box)return;
  const mv=musicVideoBox();
  const cover=box.querySelector('.music-cover');
  if(!mv||!cover)return;
  const hasVideo=mv.querySelector('iframe')&&!mv.hidden&&!(document.getElementById('music-panel')?.classList.contains('music-pinned'));
  if(hasVideo){
    musicMove(cover,mv);
    mv.classList.add('in-cover');
    cover.classList.add('has-video');
  }else{
    mv.classList.remove('in-cover');
    cover.classList.remove('has-video');
  }
}
document.addEventListener('click',e=>{if(!e.target.closest('[data-music-settings]'))return;SETTAB='features';ls.set('amlq-settab','features');settings();setTimeout(()=>{watchLaptopMusic();watchListenbrainz();document.getElementById('music-sources')?.scrollIntoView({block:'start',behavior:'smooth'})},50)});
document.addEventListener('change',event=>{
  if(event.target.id!=='music-helper-autoplay')return;
  const enabled=event.target.checked;
  ls.set(HELPER_VIDEO_AUTOPLAY,enabled);
  if(enabled)helperVideo.attempted=false;
  else if(helperVideo.lookup){
    helperVideo.lookup=null;
    helperVideo.message='';
  }
  updateMusicControls();
});

function finishMusicEdit(){
  music.busy=false;
  if(!MUSICOPEN)return;
  drawMusicSearch();
  document.querySelectorAll('#music-panel .music-queue [data-music="remove"], #music-panel [data-music="import"], #music-youtube-form button, #music-search-form button').forEach(button=>{button.disabled=false});
  document.querySelectorAll('#music-track-queue > li').forEach((item,i)=>{
    item.querySelector('[data-music="up"]').disabled=i===0;
    item.querySelector('[data-music="down"]').disabled=i===music.tracks.length-1;
  });
  updateMusicControls();
}

const newTrackId=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16)).join('-');
async function appendMusic(tracks){
  music.busy=true;music.tracks.push(...tracks);
  try{drawMusic();await writeMusic(tracks)}finally{finishMusicEdit()} // whatever happens, the list must not stay locked
}

const YTM_TOK_KEY='amlq-ytm-tok';
