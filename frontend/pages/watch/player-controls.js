const awFmt=t=>{t=t|0;const h=t/3600|0,m=(t%3600)/60|0,x=t%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
function awEpAt(id){const p=awPos(id);if(!p.d||p.d<3600)return 0;const n=Math.max(1,Math.round(p.d/1440));return Math.min(n,Math.floor(p.t/(p.d/n))+1)}
function awPosLabel(id){const p=awPos(id);if(!p.t)return '';const e=awEpAt(id);return (e?'Ep '+e+' · ':'')+awFmt(p.t)+(p.d?' / '+awFmt(p.d):'')}
function awYtListen(f){const send=o=>{try{f.contentWindow.postMessage(JSON.stringify(o),'*')}catch{}};send({event:'listening',id:'aw',channel:'widget'});
  /* full volume, re-sent a few times while the player starts */
  [300,1200,3000].forEach(ms=>setTimeout(()=>{send({event:'command',func:'unMute',args:[]});send({event:'command',func:'setVolume',args:[100]})},ms))}
let awPosSaved=0;
let awPosLive=null;const AWC={t:0,d:0,state:1,vol:100,muted:false,drag:false,cc:true};
function awYtCmd(func,args){const f=document.getElementById('aw-yt-frame');try{f?.contentWindow.postMessage(JSON.stringify({event:'command',func,args:args||[]}),'*')}catch{}}
let awControlsIdleTimer;
const AW_CONTROLS_IDLE_MS=1000;
const awCanHideControls=state=>state===1||state===2||state===3;
function awRevealFullscreenControls(event){
  clearTimeout(awControlsIdleTimer);
  const player=document.getElementById('aw-pwrap');
  if(!player)return;
  player.classList.remove('aw-controls-idle');
  if(document.fullscreenElement!==player||!player.classList.contains('aw-own')||!awCanHideControls(AWC.state))return;
  awControlsIdleTimer=setTimeout(()=>{
    if(document.fullscreenElement!==player||!awCanHideControls(AWC.state)||AWC.drag||
       (event?.type!=='click'&&event?.type!=='keydown'&&matchMedia('(hover: hover)').matches&&player.querySelector('.aw-ctl:hover')))return;
    player.classList.add('aw-controls-idle');
  },AW_CONTROLS_IDLE_MS);
}
document.addEventListener('fullscreenchange',awRevealFullscreenControls);
document.addEventListener('keydown',event=>{
  if(document.fullscreenElement?.classList.contains('aw-own'))awRevealFullscreenControls(event);
});
function awCtlUpdate(info){
  const previousState=AWC.state;
  if(typeof info.currentTime==='number')AWC.t=info.currentTime;if(info.duration)AWC.d=info.duration;if(typeof info.playerState==='number')AWC.state=info.playerState;
  if(previousState!==AWC.state&&UPD.ready)syncUpdatePop();
  awRememberAnimeWatch();
  if(typeof info.volume==='number')AWC.vol=info.volume;if(typeof info.muted==='boolean')AWC.muted=info.muted;
  const $=id=>document.getElementById(id);if(!$('aw-c-play'))return;
  const playing=AWC.state===1||AWC.state===3;
  const play=$('aw-c-play');
  play.textContent=playing?'⏸':'▶';
  play.title=playing?'Pause':'Play';
  play.setAttribute('aria-label',play.title);
  $('aw-hit')?.classList.toggle('paused',AWC.state===2||AWC.state===0);
  if(awCanHideControls(previousState)!==awCanHideControls(AWC.state))awRevealFullscreenControls();
  const cc=$('aw-c-cc');if(cc){cc.setAttribute('aria-pressed',AWC.cc);cc.classList.toggle('on',AWC.cc)}
  $('aw-c-time').textContent=awFmt(AWC.t)+' / '+awFmt(AWC.d);
  if(!AWC.drag&&AWC.d)$('aw-c-seek').value=Math.round(AWC.t/AWC.d*1000);
  const mute=$('aw-c-mute'),silent=AWC.muted||!AWC.vol;
  mute.textContent=silent?'🔇':'🔊';
  mute.title=silent?'Unmute':'Mute';
  mute.setAttribute('aria-label',mute.title);
}
function awSeekBy(seconds){
  AWC.t=Math.max(0,Math.min(AWC.d||Infinity,AWC.t+seconds));
  awYtCmd('seekTo',[AWC.t,true]);
  awCtlUpdate({});
}
document.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||
     (VIEW!=='anime-watch'&&!awLinkPageActive())||!document.getElementById('aw-c-play')||
     event.target.closest?.('input,textarea,select,[contenteditable], [role="dialog"]')||
     (event.key!=='ArrowLeft'&&event.key!=='ArrowRight'))return;
  event.preventDefault();
  awSeekBy(event.key==='ArrowRight'?10:-10);
});
function awBindCtl(){
  const $=id=>document.getElementById(id);if(!$('aw-c-play'))return;
  const toggle=event=>{
    if(AWC.state===1||AWC.state===3){awYtCmd('pauseVideo');AWC.state=2}
    else{awYtCmd('playVideo');AWC.state=1}
    awCtlUpdate({});
    awRevealFullscreenControls(event);
  };
  const player=$('aw-pwrap'),surface=$('aw-hit');
  let revealTap=false;
  player.onpointermove=awRevealFullscreenControls;
  player.onpointerleave=awRevealFullscreenControls;
  player.onfocusin=awRevealFullscreenControls;
  player.onfocusout=awRevealFullscreenControls;
  player.onpointerdown=event=>{
    revealTap=event.pointerType==='touch'&&event.target===surface&&player.classList.contains('aw-controls-idle');
    awRevealFullscreenControls();
  };
  player.onpointercancel=()=>{revealTap=false};
  $('aw-c-play').onclick=toggle;
  surface.onclick=event=>{if(revealTap&&event.detail){revealTap=false;return}toggle(event)};
  surface.ondblclick=()=>$('aw-c-full').click();
  const skip=(seconds,event)=>{
    awSeekBy(seconds);
    awRevealFullscreenControls(event);
  };
  $('aw-c-back').onclick=event=>skip(-10,event);
  $('aw-c-fwd').onclick=event=>skip(10,event);
  const sk=$('aw-c-seek');sk.oninput=()=>{AWC.drag=true;if(AWC.d)$('aw-c-time').textContent=awFmt(sk.value/1000*AWC.d)+' / '+awFmt(AWC.d)};
  sk.onchange=()=>{AWC.drag=false;if(AWC.d){AWC.t=sk.value/1000*AWC.d;awYtCmd('seekTo',[AWC.t,true])}awRevealFullscreenControls()};
  const vo=$('aw-c-vol');vo.value=AWC.muted?0:AWC.vol;vo.oninput=()=>{AWC.vol=+vo.value;awYtCmd('setVolume',[AWC.vol]);if(AWC.vol){awYtCmd('unMute');AWC.muted=false}awCtlUpdate({})};
  $('aw-c-mute').onclick=()=>{AWC.muted=!AWC.muted;awYtCmd(AWC.muted?'mute':'unMute');if(!AWC.muted&&!AWC.vol){AWC.vol=100;awYtCmd('setVolume',[100])}vo.value=AWC.muted?0:AWC.vol;awCtlUpdate({})};
  $('aw-c-cc').onclick=()=>{AWC.cc=!AWC.cc;if(AWC.cc){awYtCmd('loadModule',['captions']);awYtCmd('setOption',['captions','track',{languageCode:'en'}])}else awYtCmd('unloadModule',['captions']);awCtlUpdate({})};
  $('aw-c-full').onclick=()=>awToggleFullscreen($('aw-pwrap'),null);
  awCtlUpdate({});
}
function awToggleFullscreen(box,video){
  if(!box)return;
  const fsEl=document.fullscreenElement||document.webkitFullscreenElement;
  if(fsEl||box.classList.contains('aw-fs-fallback')){
    box.classList.remove('aw-fs-fallback');
    document.body.classList.remove('aw-fs-lock');
    if(document.fullscreenElement)void document.exitFullscreen?.().catch(()=>{});
    else if(document.webkitFullscreenElement)document.webkitExitFullscreen?.();
    try{screen.orientation?.unlock?.()}catch{}
    return;
  }
  const enterFallback=()=>{
    if(video&&typeof video.webkitEnterFullscreen==='function'){
      try{video.webkitEnterFullscreen();return}catch{}
    }
    box.classList.add('aw-fs-fallback');
    document.body.classList.add('aw-fs-lock');
    try{screen.orientation?.lock?.('landscape').catch(()=>{})}catch{}
  };
  const req=box.requestFullscreen?()=>box.requestFullscreen():box.webkitRequestFullscreen?()=>box.webkitRequestFullscreen():null;
  if(req){
    try{
      const p=req();
      if(p&&typeof p.then==='function'){
        p.then(()=>{try{if(innerWidth<960)screen.orientation?.lock?.('landscape').catch(()=>{})}catch{}}).catch(enterFallback);
      }
      return;
    }catch{}
  }
  enterFallback();
}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement){try{screen.orientation?.unlock?.()}catch{}}});
function awPosFlush(){const p=awPosLive;if(!p)return;const all=ls.get('amlq-aw-pos',{});all[p.id]={t:p.t,d:p.d||all[p.id]?.d||0};ls.set('amlq-aw-pos',all)}
addEventListener('pagehide',awPosFlush);
addEventListener('message',e=>{
  if(!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)||e.source!==document.getElementById('aw-yt-frame')?.contentWindow)return;
  let d;try{d=typeof e.data==='string'?JSON.parse(e.data):e.data}catch{return}
  const info=d&&d.info;if(!info||typeof info.currentTime!=='number'||!AW.ytId)return;
  awPosLive={id:AW.ytId,t:info.currentTime,d:info.duration||awPosLive?.d||0};awCtlUpdate(info);
  if(Date.now()-awPosSaved>5000){awPosSaved=Date.now();setTimeout(awPosFlush,0)}
});
const awHist=()=>{const h=ls.get('amlq-aw-history',[]),d=+localStorage.getItem('amlq-aw-hist-keep')||0;if(!d)return h;const cut=Date.now()-d*864e5,k=h.filter(x=>(x.at||0)>=cut);if(k.length!==h.length)ls.set('amlq-aw-history',k);return k};
const awAgo=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'};
function awAddHist(m,vid,lbl){
  if(!m)return;
  const keep={id:m.id,title:m.title,romaji:m.romaji,english:m.english,cover:m.cover,episodes:m.episodes,trailer:m.trailer,genres:m.genres,score:m.score,description:m.description};
  const h=awHist().filter(x=>x.m.id!==m.id);h.unshift({m:keep,vid,lbl,at:Date.now()});ls.set('amlq-aw-history',h.slice(0,50));
}
async function awFindYtEpisodes(item){
  const px=mgProxy();AW.ytEps=[];AW.ytFull=[];AW.ytEpsMsg='';
  if(!px){AW.ytEpsMsg='Set up the Manga Worker (Manga → More) to find free YouTube episodes.';return}
  AW.ytEpsBusy=true;
  const norm=t=>String(t||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim();
  const names=[item.title,item.romaji,item.english].filter(Boolean).map(norm);
  try{
    const qs=[item.title+' episode Muse Asia',item.title+' episode Ani-One',item.title+' English Sub Muse Asia',item.title+' full episode English sub',item.title+' episode 1 Crunchyroll',...(item.romaji&&item.romaji!==item.title?[item.romaji+' episode']:[])];
    const all=(await Promise.allSettled(qs.map(q=>fetch(px+'/?yt='+encodeURIComponent(q),{signal:AbortSignal.timeout(12000)}).then(r=>r.ok?r.json():[])))).flatMap(x=>x.status==='fulfilled'&&Array.isArray(x.value)?x.value:[]);
    if(AW.sel!==item)return;
    const byEp=new Map(),full=new Map();
    for(const v of all){
      if(!awEpisodeChannel(v.ch))continue;
      const secs=(v.len||'').split(':').reduce((t,x)=>t*60+(+x||0),0);if(secs&&secs<15*60)continue;
      const t=norm(v.title);if(!names.some(n=>n&&t.includes(n.split(' ').slice(0,3).join(' '))))continue;
      if(/trailer|\bpv\b|preview|recap|highlight|opening|ending|clip/i.test(v.title))continue;
      if(AW_COMPLETE_TITLE.test(v.title)){if(!full.has(v.id))full.set(v.id,{id:v.id,title:v.title,len:v.len});continue}
      const dub=awEnglishDub(v.title);
      const em=v.title.match(/(?:\bep(?:isode)?\.?\s*|#|第)(\d{1,4})(?:\s*[~～\-–]\s*(\d{1,4}))?/i);if(!em)continue;
      const ep=+em[1],had=byEp.get(ep);if(!had||(had.dub&&!dub))byEp.set(ep,{ep,to:em[2]&&+em[2]>ep?+em[2]:0,id:v.id,title:v.title,ch:v.ch,len:v.len,dub});
    }
    AW.ytEps=[...byEp.values()].sort((a,b)=>a.ep-b.ep);AW.ytFull=[...full.values()].slice(0,3);
    if(!AW.ytEps.length&&!AW.ytFull.length)AW.ytEpsMsg=all.length?'No free official episodes on YouTube for this anime. It may only be on paid sites, or blocked in your country.':'YouTube search did not answer. Update the Manga Worker code (Manga → More) and try again.';
  }catch{AW.ytEpsMsg='YouTube search failed. Try again later.'}
  finally{if(AW.sel===item){AW.ytEpsBusy=false;if(VIEW==='anime-watch')animeWatchPage()}}
}
