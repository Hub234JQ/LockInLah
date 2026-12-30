/* update check: compare the page on the server with the one loaded; show a reload button when it changed */
const APP_SHELL_VERSION=789; // Keep in step with the app shell cache in sw.js
const APP_UPDATE_ID='2026-12-25-v5.0';
const APP_UPDATE_NOTE='Upgraded Chess to true sculpted 3D meshes with drag-to-orbit camera & ray-picked clicks, plus drag-and-drop Edit mode and Search page picker in Fun Hub & Folder pages.';
const UPD={last:0,ready:false,checking:false,idleAt:Date.now(),tick:null,reloading:false};
const UPD_AUTO_KEY='rq-auto-update-enabled';
const updAutoOn=()=>ls.get(UPD_AUTO_KEY,false)===true;
const pageHash=t=>{let h=5381;for(let i=0;i<t.length;i++)h=(h*33^t.charCodeAt(i))>>>0;return h};
function updateBlocker(){
  if(typeof FX!=='undefined'&&FX.draft?.dirty)return 'Paused until you save your file.';
  if(watchLive&&!watchLive.failed&&(watchLive.host||watchLive.joined))return 'Paused until Live Watch ends.';
  if(typeof bonusExport!=='undefined'&&bonusExport?.controller)return 'Paused while export runs.';
  if(window.camKit?.CAM.on)return 'Paused while the camera is on.';
  if(window.__analyticsScanning||window.musicAnalyticsBusy?.()||window.mediaAnalytics?.searching?.()||window.animeSiteAnalytics?.searching?.())return 'Auto-update paused while Analytics is running.';
  const mediaPlaying=[...document.querySelectorAll('video,audio')].some(m=>!m.paused&&!m.ended);
  const ytWatchPlaying=!!(document.getElementById('aw-yt-frame')&&(AWC.state===1||AWC.state===3));
  const embedWatchOpen=!!(VIEW==='anime-watch'&&typeof AW!=='undefined'&&AW?.streamMode==='embed'&&document.getElementById('aw-link-player')?.querySelector('iframe'));
  const musicActive=typeof musicPlaying==='function'&&(musicPlaying()||(typeof youtube!=='undefined'&&youtube?.session?.state===3));
  if(mediaPlaying||ytWatchPlaying||embedWatchOpen||musicActive)return 'Auto-update paused while video or music is playing.';
  if((VIEW==='live'&&liveGame?.room)||(VIEW==='arcade'&&(KK.run||RH.run))||
     (VIEW==='mic-remote'&&KM.localStream))return 'Paused until your session ends.';
  return '';
}
const UPD_FROM_KEY='rq-updated-from';
async function doUpdateReload(automatic=false){
  /* a click while an automatic try is still running used to be ignored, and the automatic try then gave up because the click counted as activity */
  if(!automatic){UPD.manual=true;const b=document.querySelector('.upd-pop [data-upd]');if(b){b.disabled=true;b.textContent='Updating…'}}
  if(UPD.reloading)return;UPD.reloading=true;stopUpdateAuto();
  const lastActivity=UPD.idleAt;
  try{await fetch(location.pathname,{cache:'reload',credentials:'same-origin',signal:AbortSignal.timeout(8000)})}catch{}
  if(automatic&&!UPD.manual&&(!updAutoOn()||UPD.later>Date.now()||updateBlocker()||UPD.idleAt!==lastActivity)){
    UPD.reloading=false;
    if(updAutoOn()&&!(UPD.later>Date.now()))startUpdateAuto();
    return;
  }
  ls.set('amlq-just-updated',1);
  try{sessionStorage.setItem(UPD_FROM_KEY,String(APP_SHELL_VERSION))}catch{}
  /* let the new service worker take over first, then open the page marked ?upd so it waits for the new copy (a slow network used to show the old one) */
  try{const r=await navigator.serviceWorker?.getRegistration();await r?.update();const w=r?.installing||r?.waiting;
    if(w)await new Promise(res=>{const t=setTimeout(res,10000);w.addEventListener('statechange',()=>{if(w.state==='activated'||w.state==='redundant'){clearTimeout(t);res()}})})}catch{}
  location.replace(location.pathname+(location.search?location.search+'&':'?')+'upd='+Date.now()+location.hash);
}
function stopUpdateAuto(){if(UPD.tick){clearInterval(UPD.tick);UPD.tick=null}}
function syncUpdatePop(){
  const p=document.querySelector('.upd-pop:not(.upd-done)');if(!p)return;
  const on=updAutoOn(),sub=p.querySelector('.upd-tx small'),bar=p.querySelector('.upd-bar i');
  if(!sub)return;
  const blocker=updateBlocker();
  if(blocker&&!p.hidden){UPD.idleAt=Date.now();sub.textContent=blocker;p.style.setProperty('--p',on?1:0);if(bar)bar.style.width=on?'100%':'0%';return}
  if(!on||p.hidden){sub.textContent='Reload for the latest version.';p.style.setProperty('--p',0);if(bar)bar.style.width='0%';return}
  const left=Math.max(0,5-Math.floor((Date.now()-UPD.idleAt)/1000));
  p.style.setProperty('--p',Math.max(0,(4000-(Date.now()-UPD.idleAt))/5000).toFixed(3));if(bar)bar.style.width=(left/5*100)+'%';
  if(left<=0){sub.textContent='Reloading now…';doUpdateReload(true);return}
  sub.textContent=`Reloads by itself in ${left}s`;
}
for(const event of ['play','pause','ended'])document.addEventListener(event,()=>{
  if(UPD.ready){UPD.idleAt=Date.now();syncUpdatePop()}
},true);
function startUpdateAuto(){
  stopUpdateAuto();
  if(!updAutoOn()||!UPD.ready)return;
  UPD.idleAt=Date.now();syncUpdatePop();
  UPD.tick=setInterval(()=>{
    const p=document.querySelector('.upd-pop');
    if(!p||p.hidden||!updAutoOn()){stopUpdateAuto();return}
    syncUpdatePop();
  },500);
}
{let lastMove=0;const markActive=()=>{UPD.idleAt=Date.now();if(UPD.tick)syncUpdatePop()};
  for(const ev of ['pointerdown','keydown','wheel','touchstart','input'])document.addEventListener(ev,markActive,{passive:true,capture:true});
  document.addEventListener('mousemove',()=>{const n=Date.now();if(n-lastMove>400){lastMove=n;markActive()}},{passive:true});}
async function checkForUpdate(onReturn=false){
  const now=Date.now();
  if(UPD.checking||!/^https?:$/.test(location.protocol)||now-UPD.last<(onReturn?5000:60000))return;
  UPD.last=now;UPD.checking=true;
  try{
    /* sw.js is tiny and always carries the same number as the page, so this stays cheap even with an update waiting */
    const r=await fetch('./sw.js?v='+now,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(10000)});
    if(!r.ok)return;
    const version=Number((await r.text()).match(/app-shell-v(\d+)/)?.[1]||0);
    if(version>APP_SHELL_VERSION){ // only a higher number is new: GitHub can still serve an older copy for a few minutes
      UPD.ready=true;UPD.version=Math.max(version,UPD.version||0);
      showUpdate();
    }
  }catch{}
  finally{UPD.checking=false}
}
/* a new version: a small popup at the top that says how many updates are waiting. The owner sees it for every release; everyone else at most once in 12 hours. Later hides it until the next release. */
const UPD_SHOWN_KEY='rq-update-shown-at';
const updShownLately=()=>{try{return Date.now()-Number(localStorage.getItem(UPD_SHOWN_KEY)||0)<12*3600000}catch{return false}};
function showUpdate(){
  document.querySelector('.upd-done')?.remove();
  let p=document.querySelector('.upd-pop');
  const hidden=!p||p.hidden,fresh=UPD.version!==UPD.shownFor,count=Math.max(1,(UPD.version||0)-APP_SHELL_VERSION);
  if(hidden&&(!fresh||accountRole()!=='superadmin'&&updShownLately()))return;
  if(!hidden&&!fresh)return;
  UPD.shownFor=UPD.version;UPD.later=0;
  try{localStorage.setItem(UPD_SHOWN_KEY,String(Date.now()))}catch{}
  if(!p){p=document.createElement('div');p.className='upd-pop';p.setAttribute('role','status');p.setAttribute('aria-live','polite');
    p.innerHTML='<span class="upd-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/></svg></span><span class="upd-tx"><b></b><small>Reload for the latest version.</small></span><span class="upd-acts"><button type="button" class="btn alt" data-upd-later>Later</button><button type="button" class="btn" data-upd>Update</button></span><span class="upd-bar" aria-hidden="true"><i></i></span>';
    p.querySelector('[data-upd-later]').onclick=()=>{UPD.later=Date.now()+12*3600000;p.hidden=true;stopUpdateAuto()};
    document.body.append(p)}
  p.querySelector('.upd-tx b').textContent=count===1?'1 update ready':count+' updates ready';
  p.hidden=false;
  if(updAutoOn())startUpdateAuto();else syncUpdatePop();
}
/* refresh the browser's own copy first, or a reload within ~10 min can show the old page again */
document.addEventListener('click',e=>{if(!e.target.closest('[data-upd]'))return;doUpdateReload()});
function checkUpdateOnReturn(){
  if(UPD.ready)syncUpdatePop();
  void checkForUpdate(true);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdateOnReturn()});
window.addEventListener('focus',checkUpdateOnReturn);
window.addEventListener('pageshow',checkUpdateOnReturn);
window.addEventListener('online',checkUpdateOnReturn);
if(/[?&]upd=\d+/.test(location.search))history.replaceState(history.state,'',location.pathname+location.search.replace(/([?&])upd=\d+&?/,'$1').replace(/[?&]$/,'')+location.hash);
/* after the page reloaded for an update: say how many were added. It waits for you to come back, then goes 8 seconds after your first move */
function showUpdated(){
  let from=0;try{from=Number(sessionStorage.getItem(UPD_FROM_KEY)||0);sessionStorage.removeItem(UPD_FROM_KEY)}catch{}
  const n=from?APP_SHELL_VERSION-from:0;
  /* the reload still gave the old page (a stale saved copy): clear the saved copies and try once more */
  if(from&&n<1){let tried=false;try{tried=sessionStorage.getItem('rq-upd-retry')==='1';sessionStorage.setItem('rq-upd-retry','1')}catch{}
    if(!tried){(async()=>{try{for(const k of await caches.keys())await caches.delete(k)}catch{}
      try{sessionStorage.setItem(UPD_FROM_KEY,String(from))}catch{}
      location.replace(location.pathname+(location.search?location.search+'&':'?')+'upd='+Date.now()+location.hash)})()}
    return}
  try{sessionStorage.removeItem('rq-upd-retry')}catch{}
  if(n<1)return;
  const p=document.createElement('div');p.className='upd-pop upd-done';p.setAttribute('role','status');
  p.innerHTML=`<span class="upd-tx"><b>${n===1?'1 update added':n+' updates added'}</b>${typeof ISADMIN!=='undefined'&&ISADMIN?'<button type="button" class="upd-new">See what’s new</button>':''}</span><span class="upd-acts"><button type="button" class="btn">OK</button></span>`;
  p.querySelector('.btn').onclick=()=>p.remove();
  const nw=p.querySelector('.upd-new');if(nw)nw.onclick=()=>{p.remove();helpPage('new');scrollTo(0,0)};
  document.body.append(p);
  const seen=()=>{for(const e of ['pointermove','pointerdown','keydown'])document.removeEventListener(e,seen,true);setTimeout(()=>p.remove(),8000)};
  setTimeout(()=>{for(const e of ['pointermove','pointerdown','keydown'])document.addEventListener(e,seen,true)},1000);
}
showUpdated();
setInterval(checkForUpdate,2*60000);checkForUpdate();
/* Update notification state: tracks all unread versions in CHANGES since last seen, cleared after closing Alerts */
function getUnreadUpdates(){
  if(typeof CHANGES==='undefined'||!CHANGES.length)return [];
  const seenVer=ls.get('amlq-seen-upd-ver','');
  const seenId=ls.get('amlq-seen-upd','');
  if(!seenVer&&!seenId){
    ls.set('amlq-seen-upd-ver',CHANGES[0].v);
    ls.set('amlq-seen-upd',APP_UPDATE_ID);
    return [];
  }
  if(seenVer){
    const idx=CHANGES.findIndex(c=>c.v===seenVer);
    if(idx>0)return CHANGES.slice(0,idx);
    if(idx===0)return seenId&&seenId!==APP_UPDATE_ID?[CHANGES[0]]:[];
    return [CHANGES[0]];
  }
  return seenId!==APP_UPDATE_ID?[CHANGES[0]]:[];
}
function hasUnreadUpdate(){return getUnreadUpdates().length>0}
function markUpdateSeen(){
  if(typeof CHANGES!=='undefined'&&CHANGES[0])ls.set('amlq-seen-upd-ver',CHANGES[0].v);
  ls.set('amlq-seen-upd',APP_UPDATE_ID);
  ls.set('amlq-just-updated',0);
  if(typeof ntUnreadAlertCount==='function'){
    document.querySelectorAll('[data-a="nt-open"]').forEach(x=>{
      const n=ntUnreadAlertCount();x.querySelector('.nt-dot')?.remove();
      if(n)x.insertAdjacentHTML('beforeend',`<span class="nt-dot">${n>99?'99+':n}</span>`);
    });
  }
}
/* Sleek global scroll progress indicator + global .aw-top-btn for all long pages */
(function initScrollUX(){
  if(document.getElementById('lil-scroll-bar'))return;
  const bar=document.createElement('div');bar.id='lil-scroll-bar';bar.setAttribute('aria-hidden','true');bar.innerHTML='<i></i>';
  const fill=bar.firstElementChild;
  const topBtn=document.createElement('button');
  topBtn.id='lil-global-top';topBtn.type='button';topBtn.className='aw-top-btn';
  topBtn.title='Back to top';topBtn.setAttribute('aria-label','Back to top');
  topBtn.innerHTML='<svg class="svi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  let lastScroller=null;
  topBtn.onclick=()=>{
    if(lastScroller&&lastScroller!==document.documentElement&&lastScroller.isConnected&&lastScroller.scrollTop>0){
      lastScroller.scrollTo({top:0,behavior:'smooth'});
    }else{
      window.scrollTo({top:0,behavior:'smooth'});
    }
  };
  document.body.append(bar,topBtn);
  addEventListener('resize',()=>syncTopBtn&&setTimeout(syncTopBtn,50));
  let hideT=null;
  const syncTopBtn=()=>{
    const winCan=document.documentElement.scrollHeight>window.innerHeight+40&&window.scrollY>350;
    const elCan=!!(lastScroller&&lastScroller!==document.documentElement&&lastScroller.isConnected&&lastScroller.clientHeight>240&&lastScroller.scrollHeight>lastScroller.clientHeight+40&&lastScroller.scrollTop>350);
    if(!elCan&&lastScroller&&lastScroller!==document.documentElement&&!lastScroller.isConnected)lastScroller=null;
    const on=(winCan||elCan)&&VIEW!=='gate'&&!document.querySelector('dialog[open]');
    topBtn.classList.toggle('show',on);
    /* Sit centred above the round menu button when it is on screen */
    const fab=on&&document.getElementById('menufab'),r=fab&&fab.getClientRects().length&&getComputedStyle(fab).visibility!=='hidden'&&getComputedStyle(fab).position==='fixed'?fab.getBoundingClientRect():null;
    if(r&&r.width){const w=topBtn.offsetWidth||44;topBtn.style.right=Math.max(4,innerWidth-(r.left+r.width/2)-w/2)+'px';topBtn.style.bottom=Math.max(8,innerHeight-r.top+12)+'px';}
    else{topBtn.style.right='';topBtn.style.bottom='';}
  };
  const showProgress=target=>{
    let ratio=0,isWin=(!target||target===document||target===document.documentElement||target===document.body);
    if(isWin){
      const max=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);
      ratio=Math.min(1,Math.max(0,window.scrollY/max));
      lastScroller=document.documentElement;
      syncTopBtn();
    }else if(target&&target.scrollHeight>target.clientHeight+16){
      const max=Math.max(1,target.scrollHeight-target.clientHeight);
      ratio=Math.min(1,Math.max(0,target.scrollTop/max));
      if(target.clientHeight>240){
        lastScroller=target;
        syncTopBtn();
      }
    }else{syncTopBtn();return;}
    fill.style.width=(ratio*100).toFixed(1)+'%';
    bar.classList.add('show');
    clearTimeout(hideT);
    hideT=setTimeout(()=>bar.classList.remove('show'),850);
  };
  window.addEventListener('scroll',()=>showProgress(document.documentElement),{passive:true});
  window.addEventListener('resize',syncTopBtn,{passive:true});
  document.addEventListener('scroll',e=>{if(e.target&&e.target!==document&&e.target.nodeType===1)showProgress(e.target)},{passive:true,capture:true});
  const appEl=document.getElementById('app');
  if(appEl)new MutationObserver(()=>requestAnimationFrame(syncTopBtn)).observe(appEl,{childList:true});
})();
/* Global auto-resize fallback for every textarea (cross-browser, follows text length) */
(function initAutoResizeTextareas(){
  const skip=el=>!el||el.tagName!=='TEXTAREA'||el.classList.contains('fx-ta')||el.classList.contains('obs-ed-ta');
  const fit=el=>{
    if(skip(el))return;
    const cs=getComputedStyle(el);
    if(cs.fieldSizing==='content')return;
    el.style.height='auto';
    const cssMax=parseFloat(cs.maxHeight)||0;
    const maxH=el.id==='askin'?140:cssMax;
    const next=el.scrollHeight+2;
    if(maxH&&next>maxH){el.style.height=maxH+'px';el.style.overflowY='auto'}
    else{el.style.height=Math.max(40,next)+'px';el.style.overflowY='hidden'}
  };
  document.addEventListener('input',e=>{if(e.target?.tagName==='TEXTAREA')fit(e.target)},true);
  const scan=root=>{if(root?.nodeType===1){if(root.tagName==='TEXTAREA')fit(root);else root.querySelectorAll?.('textarea').forEach(fit)}};
  new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(scan)}).observe(document.body,{childList:true,subtree:true});
  scan(document.body);
})();
