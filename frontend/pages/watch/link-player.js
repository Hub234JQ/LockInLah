const awFloatToolsHTML=()=>`<div class="aw-float-tools"><button type="button" data-aw-float-drag aria-label="Move mini-player" title="Drag mini-player">⠿</button><button type="button" data-aw-float-restore aria-label="Restore video size" title="Restore video size">↙</button></div>`;
function awLinkPlayerHTML(){
  return `<div class="compilation-player" id="aw-link-player" tabindex="0" aria-label="Video player">
    <video id="aw-episode-video" playsinline preload="metadata"></video>
    <button type="button" class="btn aw-start-sound" id="aw-start-sound" hidden>Play with sound</button>
    ${awWatchLoadingHTML()}
    ${awPlaybackStatusHTML(true)}
    ${awFloatToolsHTML()}
    <div class="compilation-controls" role="group" aria-label="Video playback">
      <div class="compilation-readout"><span>${esc(awBrowseSelection()?.title||'')}</span><span id="aw-link-time">0:00 / 0:00</span></div>
      <input type="range" id="aw-link-seek" aria-label="Playback position" min="0" max="0" step="any" value="0">
      <div class="compilation-toolbar">
        <div class="compilation-group">
          <button type="button" class="compilation-play" id="aw-link-play" aria-label="Play">${MUSIC_IC.play}</button>
          <button type="button" id="aw-link-back" aria-label="Back 10 seconds">−10s</button>
          <button type="button" id="aw-link-forward" aria-label="Forward 10 seconds">+10s</button>
          <button type="button" id="aw-watch-previous" data-a="aw-watch-select" aria-label="Previous video" disabled>${MUSIC_IC.prev}</button>
          <button type="button" id="aw-watch-next" data-a="aw-watch-select" aria-label="Next video" disabled>${MUSIC_IC.next}</button>
        </div>
        <div class="compilation-group compilation-audio">
          <select id="aw-link-quality" aria-label="Playback quality" hidden></select>
          <button type="button" id="aw-link-mute" aria-label="Mute">${WATCH_IC.volume}</button>
          <input type="range" id="aw-link-volume" aria-label="Volume" min="0" max="1" step="0.01">
          ${awCinemaButton(true)}
          <button type="button" id="aw-link-fullscreen" aria-label="Fullscreen">${WATCH_IC.fullscreen}</button>
        </div>
      </div>
    </div>
  </div>`;
}
let awWatchFloating;
function awBindWatchFloating(){
  awWatchFloating?.abort();
  const box=document.getElementById('aw-link-player');
  const button=document.getElementById('aw-link-float');
  if(!box||!button)return;
  bindFloatingVideo(box,button,(awWatchFloating=new AbortController()).signal);
}
function bindFloatingVideo(box,button,signal){
  if(!button)return ()=>{};
  const dragHandle=box.querySelector('[data-aw-float-drag]');
  const restore=()=>{
    box.classList.remove('aw-floating');
    box.style.removeProperty('left');box.style.removeProperty('top');
    box.style.removeProperty('right');box.style.removeProperty('bottom');
    button.textContent='Floating player';
    button.setAttribute('aria-pressed','false');
  };
  button.onclick=()=>{
    if(box.classList.contains('aw-floating')){restore();return}
    box.classList.add('aw-floating');
    button.textContent='Restore player';
    button.setAttribute('aria-pressed','true');
  };
  box.querySelector('[data-aw-float-restore]').onclick=restore;
  let drag;
  function place(left,top){
    const {width,height}=box.getBoundingClientRect();
    box.style.left=Math.max(8,Math.min(left,window.innerWidth-width-8))+'px';
    box.style.top=Math.max(8,Math.min(top,window.innerHeight-height-8))+'px';
    box.style.right='auto';box.style.bottom='auto';
  }
  dragHandle.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    const bounds=box.getBoundingClientRect();
    drag={id:event.pointerId,x:event.clientX-bounds.left,y:event.clientY-bounds.top};
    dragHandle.setPointerCapture(event.pointerId);
  },{signal});
  dragHandle.addEventListener('pointermove',event=>{
    if(drag?.id===event.pointerId)place(event.clientX-drag.x,event.clientY-drag.y);
  },{signal});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])
    dragHandle.addEventListener(event,()=>{drag=null},{signal});
  dragHandle.addEventListener('keydown',event=>{
    const offset={ArrowLeft:[-20,0],ArrowRight:[20,0],ArrowUp:[0,-20],ArrowDown:[0,20]}[event.key];
    if(!offset)return;
    event.preventDefault();
    const bounds=box.getBoundingClientRect();
    place(bounds.left+offset[0],bounds.top+offset[1]);
  },{signal});
  window.addEventListener('resize',()=>{
    if(!box.isConnected||!box.classList.contains('aw-floating'))return;
    const bounds=box.getBoundingClientRect();
    place(bounds.left,bounds.top);
  },{signal});
  return restore;
}
function awBindLinkPlayer(state){
  const box=document.getElementById('aw-link-player');
  if(!box)return;
  awUpdateWatchQueueButtons();
  state.controls?.abort();
  const signal=(state.controls=new AbortController()).signal;
  const video=state.node;
  const controls=box.querySelector('.compilation-controls');
  let hideTimer,pointerHeld=false,touchPinned=false;
  function hideControls(){
    clearTimeout(hideTimer);
    touchPinned=false;
    if(controls.contains(document.activeElement))box.focus({preventScroll:true});
    box.classList.add('aw-controls-idle');
    controls.inert=true;
  }
  function showControls(){
    clearTimeout(hideTimer);
    box.classList.remove('aw-controls-idle');
    controls.inert=false;
    if(!pointerHeld&&!touchPinned)hideTimer=setTimeout(hideControls,2000);
  }
  for(const event of ['pointermove','pointerdown'])box.addEventListener(event,input=>{
    if(input.pointerType!=='touch')showControls();
  },{signal});
  box.addEventListener('focusin',event=>{if(event.target!==box)showControls()},{signal});
  controls.addEventListener('pointerdown',()=>{pointerHeld=true;clearTimeout(hideTimer)},{signal});
  for(const event of ['pointerup','pointercancel'])window.addEventListener(event,()=>{
    if(pointerHeld){pointerHeld=false;showControls()}
  },{signal});
  document.addEventListener('fullscreenchange',()=>{touchPinned=false;showControls()},{signal});
  signal.addEventListener('abort',()=>clearTimeout(hideTimer),{once:true});
  showControls();
  const control=id=>box.querySelector('#aw-link-'+id);
  const play=control('play'),seek=control('seek'),volume=control('volume'),mute=control('mute');
  const quality=control('quality');
  state.paintQuality=()=>{
    const variants=state.qualities||[];
    const direct=state.directQuality;
    quality.replaceChildren(...(direct?[]:[new Option('Auto','')]),...variants.map(variant=>new Option(variant.height+'p',variant.height)));
    quality.value=state.selectedQuality||'';
    quality.hidden=!variants.length;
    quality.disabled=direct&&variants.length===1;
    quality.title=quality.disabled?'Only this resolution is available':'Playback quality';
  };
  quality.onchange=()=>{
    state.selectedQuality=quality.value;
    state.changeQuality?.(state.qualities.find(variant=>String(variant.height)===quality.value));
    box.focus({preventScroll:true});
  };
  state.paintQuality();
  const startSound=box.querySelector('#aw-start-sound');
  state.paintSoundPrompt=()=>{
    const silent=!state.soundAdjusted&&!video.paused&&(video.muted||video.volume===0);
    startSound.hidden=!(silent||state.audioBlocked&&video.paused);
    startSound.textContent=silent?'Turn on sound':'Play with sound';
  };
  startSound.onclick=()=>{
    awEnableSound(state);
    if(video.paused)awTryEpisodePlay(state);
    state.paintSoundPrompt();
  };
  const toggle=()=>{if(video.paused)awTryEpisodePlay(state);else video.pause()};
  const seekTo=time=>{
    if(!Number.isFinite(video.duration)||video.duration<=0)return;
    const target=Math.max(0,Math.min(video.duration,time));
    if(Math.abs(video.currentTime-target)<.01)return;
    state.requestedSeek=state.seekTarget={
      time:target,paused:video.paused,seek:true,
      fallbackTime:state.lastPlayedTime??state.requestedSeek?.fallbackTime??video.currentTime
    };
    state.recoveredSeek=false;
    AW.reconnectTried=false;
    video.currentTime=target;
  };
  const jump=seconds=>seekTo((state.seekTarget?.time??video.currentTime)+seconds);
  let scrubbing=false;
  function paint(){
    const duration=Number.isFinite(video.duration)?video.duration:0;
    if(Number(seek.max)!==duration)seek.max=duration;
    seek.disabled=!duration;
    if(!scrubbing){
      const time=state.seekTarget?.time??video.currentTime;
      seek.value=time;
      control('time').textContent=awFmt(time)+' / '+awFmt(duration);
    }
    play.innerHTML=video.paused?MUSIC_IC.play:MUSIC_IC.pause;
    play.setAttribute('aria-label',video.paused?'Play':'Pause');
    const silent=video.muted||!video.volume;
    mute.innerHTML=silent?WATCH_IC.muted:WATCH_IC.volume;
    mute.setAttribute('aria-label',silent?'Unmute':'Mute');
    mute.setAttribute('aria-pressed',String(silent));
    volume.value=video.muted?0:video.volume;
    state.paintSoundPrompt();
  }
  video.addEventListener('playing',()=>{state.audioBlocked=false;paint()},{signal});
  for(const event of ['timeupdate','durationchange','play','pause','ended','volumechange'])video.addEventListener(event,paint,{signal});
  play.onclick=toggle;
  let lastTouch=-Infinity;
  video.onclick=event=>{
    if(event.pointerType==='touch'||event.sourceCapabilities?.firesTouchEvents||
       (event.detail>0&&performance.now()-lastTouch<450))return;
    box.focus({preventScroll:true});
    toggle();
  };
  let touchStart,lastTap,tapTimer;
  video.addEventListener('pointerdown',event=>{
    if(event.pointerType==='touch'&&event.isPrimary){
      lastTouch=performance.now();
      touchStart={id:event.pointerId,x:event.clientX,y:event.clientY};
    }
  },{signal});
  video.addEventListener('pointercancel',()=>{touchStart=null},{signal});
  video.addEventListener('pointerup',event=>{
    if(event.pointerType!=='touch'||!event.isPrimary)return;
    const start=touchStart;
    touchStart=null;
    if(start?.id!==event.pointerId||Math.hypot(event.clientX-start.x,event.clientY-start.y)>20)return;
    const bounds=video.getBoundingClientRect();
    const side=event.clientX<bounds.left+bounds.width/2?-1:1;
    clearTimeout(tapTimer);
    if(lastTap===side){
      lastTap=null;
      jump(side*10);
      return;
    }
    lastTap=side;
    tapTimer=setTimeout(()=>{
      lastTap=null;
      if(controls.inert){touchPinned=true;showControls()}
      else hideControls();
    },300);
  },{signal});
  signal.addEventListener('abort',()=>clearTimeout(tapTimer),{once:true});
  control('back').onclick=()=>jump(-10);
  control('forward').onclick=()=>jump(10);
  seek.oninput=()=>{
    scrubbing=true;
    control('time').textContent=awFmt(Number(seek.value))+' / '+awFmt(video.duration);
  };
  seek.onchange=()=>{scrubbing=false;seekTo(Number(seek.value));paint()};
  seek.onblur=()=>{scrubbing=false;paint()};
  volume.oninput=()=>{state.soundAdjusted=true;video.muted=false;video.volume=Number(volume.value)};
  mute.onclick=()=>{
    state.soundAdjusted=true;
    const silent=video.muted||!video.volume;
    if(silent&&!video.volume)video.volume=1;
    video.muted=!silent;
  };
  control('fullscreen').onclick=()=>{
    if(box.classList.contains('aw-floating'))box.querySelector('[data-aw-float-restore]').click();
    awToggleFullscreen(box,video);
  };
  document.addEventListener('keydown',event=>{
    if(event.defaultPrevented||!box.isConnected||!awLinkPageActive()||event.altKey||event.ctrlKey||event.metaKey)return;
    const target=event.target;
    if(!box.contains(target)&&target!==document.body&&target!==document.documentElement)return;
    if(box.contains(target)||event.key==='ArrowLeft'||event.key==='ArrowRight')showControls();
    if(target.closest('input,select,textarea,[contenteditable]'))return;
    if(event.key===' '&&box.contains(target)&&!target.closest('button')){event.preventDefault();toggle()}
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault();
      jump(event.key==='ArrowLeft'?-10:10);
    }
  },{signal});
  paint();
}
function awPlayerHTML(m){
  if(AW.streamMode==='provider-page'){
    const provider=awProviderPage(awWebUrl(AW.streamUrl));
    return provider?`<p class="mut" role="status">${esc(provider.message)}</p>
      <a class="btn alt" href="${esc(provider.url)}" target="_blank" rel="noopener noreferrer">Open on ${esc(provider.name)} ↗</a>`:'';
  }
  if(AW.streamMode==='embed'){
    const embed=awOfficialEmbed(awWebUrl(AW.streamUrl));
    return embed?`<div class="aw-player"${awLinkPageActive()?' id="aw-link-player"':''}><iframe src="${esc(embed.src)}" width="100%" height="100%" title="Embedded video"${embed.source?' referrerpolicy="no-referrer"':''}
      sandbox="allow-scripts allow-same-origin allow-forms" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe>${awLinkPageActive()?awFloatToolsHTML():''}</div>
      ${awLinkPageActive()?'':`<p><a href="${esc(embed.watch)}" target="_blank" rel="noopener noreferrer">Open on provider site</a></p>`}`:'';
  }
  if(AW.streamMode==='episode'&&AW.streamUrl){
    const player=awLinkPageActive()?awLinkPlayerHTML():'<div class="aw-player"><video id="aw-episode-video" controls playsinline autoplay preload="metadata"></video></div>';
    return `${player}${!awLinkPageActive()&&AW.providerWatch?`<p><a href="${esc(AW.providerWatch)}" target="_blank" rel="noopener noreferrer">Open on provider site</a></p>`:''}`;
  }else if(AW.streamMode==='yt'&&(AW.ytId||AW.ytList)){
    const own=!AW.ytList&&!AW.nativeYouTubeControls;
    const switchPosition=AW.controlSwitch;
    AW.controlSwitch=null;
    const saved=awPos(AW.ytId);
    const resume=switchPosition?.id===AW.ytId?switchPosition:null;
    const start=resume?Math.floor(resume.time):saved.t>15&&saved.t<saved.d-30?Math.floor(saved.t)-5:0;
    const src=AW.ytList?`${YOUTUBE_WATCH_ORIGIN}/embed/videoseries?list=${encodeURIComponent(AW.ytList)}&rel=0`:
      `${YOUTUBE_WATCH_ORIGIN}/embed/${encodeURIComponent(AW.ytId)}?rel=0&autoplay=${resume?.paused?0:1}&controls=${own?0:1}&disablekb=${own?1:0}&iv_load_policy=3&playsinline=1&fs=${own?0:1}&cc_load_policy=${AWC.cc?1:0}&cc_lang_pref=en&enablejsapi=1&origin=${encodeURIComponent(location.origin)}${start>0?'&start='+start:''}`;
    return `<div class="aw-pwrap${own?' aw-own':''}" id="aw-pwrap"><div class="aw-player"><iframe id="aw-yt-frame" ${own?'tabindex="-1"':''} onload="awYtListen(this)" src="${src}" title="${esc(m?.title||'YouTube')} player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe>${own?'<button type="button" class="aw-hit" id="aw-hit" aria-label="Play or pause"></button>':''}</div>${own?`<div class="aw-ctl" role="group" aria-label="Video controls">
      <div class="aw-ctl-seek">
        <input type="range" id="aw-c-seek" min="0" max="1000" value="0" step="1" aria-label="Seek">
        <span id="aw-c-time" class="aw-c-time">0:00 / 0:00</span>
      </div>
      <div class="aw-ctl-actions">
        <div class="aw-ctl-group" role="group" aria-label="Playback">
          <button type="button" id="aw-c-play" aria-label="Pause" title="Pause">⏸</button>
          <button type="button" id="aw-c-back" aria-label="Back 10 seconds" aria-keyshortcuts="ArrowLeft" title="Back 10 seconds (←)">−10</button>
          <button type="button" id="aw-c-fwd" aria-label="Forward 10 seconds" aria-keyshortcuts="ArrowRight" title="Forward 10 seconds (→)">+10</button>
        </div>
        <div class="aw-ctl-group" role="group" aria-label="Audio and display">
          <button type="button" id="aw-c-cc" aria-label="Subtitles" aria-pressed="true" title="Subtitles">CC</button>
          <button type="button" class="aw-quality" data-a="aw-control-mode" title="Use YouTube settings to choose video quality">Quality</button>
          <button type="button" id="aw-c-mute" aria-label="Mute" title="Mute">🔊</button>
          <input type="range" id="aw-c-vol" min="0" max="100" value="100" aria-label="Volume">
          <button type="button" id="aw-c-full" aria-label="Full screen" title="Full screen">⛶</button>
        </div>
      </div></div>`:''}
      ${AW.ytList||own?'':`<div class="aw-control-switch"><button type="button" class="chip" data-a="aw-control-mode">Use simple controls</button></div>`}</div>`;
  }else if(AW.streamMode==='clip'&&AW.streamUrl){
    return `<div class="aw-player"><video id="aw-video" src="${esc(AW.streamUrl)}" controls playsinline autoplay></video></div>`;
  }else if(AW.streamMode==='trailer'&&m?.trailer){
    return `<div class="aw-player"><iframe src="https://www.youtube.com/embed/${esc(m.trailer)}?rel=0" title="${esc(m.title)} trailer" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
  }
  return '';
}
function awVideoForm(){
  return `<form id="aw-video-form" class="aw-video-form">
    <input id="aw-yt-url" type="url" value="${esc(AW.videoInput)}" placeholder="Paste a video, provider page, or stream link" aria-label="Video or playlist link" required>
    <button type="submit" class="btn">Play link</button>
  </form>`;
}
function awPastedURL(value,base){
  try{
    const url=awWebUrl(new URL(value,base).href);
    if(url?.protocol==='https:'&&!url.port&&/\.[a-z]{2,}$/i.test(url.hostname)&&
      !/\.(?:local|localhost|internal|lan|test)$/i.test(url.hostname))return url;
  }catch{}
  return null;
}
const awDirectVideoPath=url=>/\.(?:mp4|webm|m3u8)$/i.test(url.pathname);
async function awResolvePastedVideo(url,smart,signal){
  if(awYouTube(url.href)||awDirectVideoPath(url))return url.href;
  if(smart){
    const embed=awOfficialEmbed(url);
    if(embed)return embed.src;
    if(awCloudVideoUrl(url.href))return url.href;
    const host=url.hostname.replace(/^www\./,'');
    const eporner=host==='eporner.com'&&url.pathname.match(/^\/video-([a-z0-9]{5,32})(?:\/|$)/i)?.[1];
    const hentaicity=host==='hentaicity.com'&&url.pathname.match(/^\/video\/[^/]+-([a-z0-9]{5,64})\.html$/i)?.[1];
    if(eporner)return AW_EPORNER+'embed/'+eporner+'/';
    if(hentaicity)return AW_HENTAICITY_HOME+'embed/'+hentaicity;
  }
  const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal});
  if(!response.ok||!/^text\/html\b/i.test(response.headers.get('content-type')||'')){
    await response.body?.cancel();return '';
  }
  const page=await awReadBrowserPage(response);
  for(const node of page.querySelectorAll('video[src],video[data-src],video source[src],video source[data-src],meta[property="og:video"],meta[property="og:video:secure_url"],meta[property="og:video:url"],iframe[src]')){
    const media=awPastedURL(node.getAttribute('data-src')||node.getAttribute('src')||node.getAttribute('content'),url.href);
    if(!media)continue;
    if(node.tagName!=='IFRAME'&&awDirectVideoPath(media))return media.href;
    if(awYouTube(media.href)&&(node.tagName!=='IFRAME'||media.pathname.startsWith('/embed/')))return media.href;
    const embed=smart&&awOfficialEmbed(media);
    if(embed)return embed.src;
  }
  return '';
}
function awYouTubeChannel(url){
  if(!url||!['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname))return '';
  const path=url.pathname.replace(/\/(?:videos|featured|shorts|streams|playlists)\/?$/i,'').replace(/\/$/,'');
  return /^\/@[\w.-]{3,30}$|^\/channel\/UC[\w-]{22}$/.test(path)?path:'';
}
async function awVerifyImportedVideo(id,video,channel,signal){
  await loadScriptOnce(VIDEO_JS).catch(()=>{});
  const metadata=await window.videoAnalyzerEmbedMetadata?.(id,signal);
  const title=typeof metadata?.title==='string'?metadata.title.trim().slice(0,200):'';
  const frame=typeof metadata?.html==='string'?awParsePage(metadata.html).querySelector('iframe[src]'):null;
  const embed=awPastedURL(frame?.getAttribute('src'));
  if(!title||embed?.pathname!=='/embed/'+id||awYouTube(embed.href)?.id!==id)return null;
  const author=awYouTubeChannel(awPastedURL(metadata.author_url));
  if(channel&&(!author||(channel.startsWith('/@')?author.toLowerCase()!==channel.toLowerCase():author!==channel)))return null;
  const ep=title.match(AW_EPISODE_NUMBER);
  const name=/^(?:full\s+)?(?:episode|ep\.)\s*\d+\s*\|\s*([^|]+)/i.exec(title)?.[1].trim()||awSeriesName(title);
  const ago=String(video?.ago||'').slice(0,40);
  return {id,title,name,ep:ep&&!ep[2]?Number(ep[1]):0,ch:String(metadata.author_name||'YouTube').slice(0,120),
    channelUrl:author?'https://www.youtube.com'+author:'',
    len:String(video?.len||'').slice(0,12),ago,days:awAgoDays(ago)};
}
async function awCheckCatalogLink(url,signal,sampleLimit=12,displayName=''){
  const channel=awYouTubeChannel(url),yt=awYouTube(url.href);
  if(yt?.id){
    const video=await awVerifyImportedVideo(yt.id,null,'',signal);
    return video?[video]:[];
  }
  if(!channel)throw new Error('Paste a YouTube video or a channel link such as youtube.com/@ItsAnimeJP.');
  const proxy=mgProxy();
  if(!proxy)throw new Error('Connect the Manga & Media Worker in Settings to look up channel uploads.');
  const query=channel.startsWith('/@')?channel.slice(1):channel.split('/').at(-1);
  const verified=[],seen=new Set();
  const bare=query.replace(/^@/,'').replace(/_/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2');
  // The saved title is a search hint only. Verify every uploader against the URL.
  const name=String(displayName).replace(/公式チャンネル$/,'').replace(/[「」]/g,'').trim().slice(0,100);
  const terms=[name,query+' anime full episode',query,bare.replace(/ official$/i,'')+' official'];
  for(const term of new Set(terms.filter(Boolean))){
    signal.throwIfAborted();
    const response=await fetch(proxy+'/?yt='+encodeURIComponent(term),{signal});
    if(!response.ok)throw new Error('The channel search service is unavailable. Try again shortly.');
    const videos=await response.json();
    if(!Array.isArray(videos))throw new Error('Invalid channel search response.');
    const candidates=[];
    for(const video of videos){
      if(!/^[\w-]{11}$/.test(video?.id||'')||seen.has(video.id))continue;
      seen.add(video.id);
      candidates.push(video);
      if(candidates.length>=sampleLimit)break;
    }
    for(let i=0;i<candidates.length&&!signal.aborted;i+=4){
      const checks=await Promise.allSettled(candidates.slice(i,i+4).map(video=>awVerifyImportedVideo(video.id,video,channel,signal)));
      verified.push(...checks.flatMap(check=>check.status==='fulfilled'&&check.value?[check.value]:[]));
    }
    if(verified.length)break;
  }
  if(!verified.length)signal.throwIfAborted();
  return verified;
}
const awImportedWatchKey=owner=>'rq-watch-imported:'+owner;
const AW_LINK_COLLECTIONS=[['general','General video'],['animation','Adult animation'],['adult','Adult video']];
function awLinkCollection(row){
  if(AW_LINK_COLLECTIONS.some(([id])=>id===row.collection))return row.collection;
  const url=awPastedURL(row.url),text=(url?.hostname||'')+' '+(url?.pathname||'')+' '+(row.title||'');
  if(/hentai/i.test(text)||(/(?:adult|nsfw|porn)/i.test(text)&&/animat|anime|cartoon/i.test(text)))return 'animation';
  if(/porn|nsfw|adult/i.test(text)||url?.hostname.replace(/^www\./,'')===new URL(AW_EPORNER).hostname.replace(/^www\./,''))return 'adult';
  return 'general';
}
function awImportedWatchRows(filtered=true){
  const owner=bonusQuizOwner();
  const rows=owner?ls.get(awImportedWatchKey(owner),[]):[];
  if(!filtered)return rows;
  const query=(AW.importedSearch||'').toLowerCase();
  return rows.filter(row=>(!AW.linkCollection||awLinkCollection(row)===AW.linkCollection)&&
    (!query||[row.title,row.url].some(value=>value.toLowerCase().includes(query))));
}
function awImportedWatchHTML(){
  const rows=awImportedWatchRows();
  return `<form id="aw-imported-search"></form>
    <div class="row aw-link-filter"><label>Collection
      <select id="aw-link-collection"><option value="">All collections</option>${AW_LINK_COLLECTIONS.map(([id,label])=>
        `<option value="${id}"${AW.linkCollection===id?' selected':''}>${label}</option>`).join('')}</select></label>
      <button type="button" class="chip" data-a="swf-tab" data-v="downloads">Add a video link</button></div>
    <div class="mg-sec-h aw-source-results">
      <h3>${AW.importedSearch?`Results for “${esc(AW.importedSearch)}”`:'Added links'}</h3>
      ${AW.importedSearch?'<button type="button" class="chip" data-clear-query>Clear search</button>':''}
      <span class="mut">${rows.length} ${rows.length===1?'link':'links'}</span>
    </div>
    <p class="mut" role="status">${esc(AW.importedStatus||(!rows.length?(AW.importedSearch?'No matches. Try another title or collection.':'No links here yet. Add a link to get started.') :''))}</p>
    <div class="aw-fa-grid">${rows.map((item,index)=>`<div class="aw-favorite-card">
      ${awCardHTML('aw-browse-play',index,item.image,item.title,new URL(item.url).hostname,'')}
      <label>Move to <select data-aw-move-link="${esc(item.url)}" aria-label="Move ${esc(item.title)} to collection">${AW_LINK_COLLECTIONS.map(([id,label])=>
        `<option value="${id}"${awLinkCollection(item)===id?' selected':''}>${label}</option>`).join('')}</select></label>
      <button type="button" class="chip" data-a="aw-watch-remove-import" data-v="${esc(item.url)}" aria-label="Remove ${esc(item.title)}">Remove</button>
    </div>`).join('')}</div>`;
}
function awBindImportedWatch(){
  document.getElementById('aw-imported-search').onsubmit=event=>{
    event.preventDefault();AW.importedStatus='';AW.importedSearch=String(new FormData(event.target).get('query')||'').trim();smartWatchPage();
  };
  document.getElementById('aw-link-collection').onchange=event=>{
    AW.linkCollection=event.target.value;AW.importedStatus='';awBrowsePositions.delete('imported');smartWatchPage();
    document.getElementById('aw-link-collection')?.focus({preventScroll:true});
  };
  app.querySelectorAll('[data-aw-move-link]').forEach(select=>select.onchange=()=>{
    const owner=bonusQuizOwner(),collection=select.value;
    if(!owner||!AW_LINK_COLLECTIONS.some(([id])=>id===collection))return;
    const rows=awImportedWatchRows(false);
    if(!rows.some(item=>item.url===select.dataset.awMoveLink))return;
    ls.set(awImportedWatchKey(owner),rows.map(item=>item.url===select.dataset.awMoveLink?{...item,collection}:item));
    if(!awImportedWatchRows(false).some(item=>item.url===select.dataset.awMoveLink&&item.collection===collection)){
      AW.importedStatus='This browser could not move the link.';
    }else{
      AW.linkCollection=collection;
      AW.importedStatus='Moved to '+AW_LINK_COLLECTIONS.find(([id])=>id===collection)[1]+'.';
    }
    smartWatchPage();
    const moved=[...app.querySelectorAll('[data-aw-move-link]')].find(field=>field.dataset.awMoveLink===select.dataset.awMoveLink);
    moved?.focus({preventScroll:true});
  });
}
async function awCheckSmartLink(url,signal){
  if(awYouTubeChannel(url)||awYouTube(url.href)?.id){
    const videos=await awCheckCatalogLink(url,signal);
    return videos.map(video=>({url:'https://www.youtube.com/watch?v='+video.id,title:video.title,channelUrl:video.channelUrl,ch:video.ch,
      image:'https://i.ytimg.com/vi/'+video.id+'/mqdefault.jpg'}));
  }
  const playable=await awResolvePastedVideo(url,true,signal);
  if(!playable)return [];
  const media=awPastedURL(playable);
  if(!media)return [];
  const embed=awOfficialEmbed(media);
  if(!embed&&!awCloudVideoUrl(media.href)){
    if(/\.m3u8$/i.test(media.pathname)){
      const response=await fetch(media,{credentials:'omit',redirect:'error',signal});
      if(!response.ok){await response.body?.cancel();return []}
      const manifest=await awReadLimited(response,1024*1024,'The playlist is too large to check.');
      if(!/^#EXTM3U\b/.test((await new Blob(manifest).text()).trimStart()))return [];
    }else if(!await readVideoMetadata(media.href,signal,false))return [];
  }
  const label=url.pathname.split('/').filter(Boolean).at(-1)?.replace(/[-_]+/g,' ')||url.hostname;
  return [{url:media.href,title:label.slice(0,160),image:'',collection:awLinkCollection({url:url.href,title:label})}];
}
function awPasteVideoHTML(smart=false){
  return `<section class="zone">${smart?'<h3>Add a video link</h3><p class="mut">Choose a collection to save the link, or play it once.</p>':''}<form id="aw-paste-video" class="aw-video-form">
    <input name="url" type="url" aria-label="Video URL" value="${esc(discoveryLinkValue(smart?'watch':'anime'))}" placeholder="${smart?'Paste a video or YouTube channel URL…':'Paste a YouTube video or channel URL…'}" required>
    ${smart?`<select name="collection" aria-label="Save to collection"><option value="">Detect collection</option>
      ${AW_LINK_COLLECTIONS.map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select>`:''}
    <button type="submit" name="add" class="btn">Check &amp; add${smart?'':' to Browse'}</button>
    <button type="submit" name="play" class="btn alt">Play link</button>
  </form><div class="row"><p id="aw-paste-status" class="mut ggg-message" role="status"></p>
    <a id="aw-paste-original" class="chip" target="_blank" rel="noopener noreferrer" hidden>Open original ↗</a></div></section>`;
}
function awBindPasteVideo(smart){
  const form=document.getElementById('aw-paste-video');
  if(!form)return;
  const status=document.getElementById('aw-paste-status'),original=document.getElementById('aw-paste-original');
  const buttons=[...form.querySelectorAll('button')];
  const destination=smart?'watch':'anime';
  form.elements.url.oninput=event=>editDiscoveryLink(destination,event.target.value);
  form.onsubmit=async event=>{
    event.preventDefault();
    const allowed=()=>smart?!!bonusQuizOwner():canMediaAdmin();
    if(buttons.some(button=>button.disabled)||!allowed())return;
    const url=awPastedURL(form.elements.url.value.trim());
    original.hidden=true;
    if(!url){status.textContent='Enter a public HTTPS video link.';return}
    buttons.forEach(button=>{button.disabled=true});
    status.textContent='Checking link…';
    const uid=SY.user?.uid;
    const current=()=>form.isConnected&&SY.user?.uid===uid&&allowed();
    if(event.submitter?.name==='add'||awYouTubeChannel(url)){
      try{
        if(smart){
          const owner=bonusQuizOwner(),key=awImportedWatchKey(owner);
          const videos=await awCheckSmartLink(url,AbortSignal.timeout(18000));
          if(!current()||owner!==bonusQuizOwner())return;
          if(!videos.length)throw new Error('No compatible video was found. Try a direct video or a supported video page.');
          const existing=awImportedWatchRows(false),urls=new Set(existing.map(item=>item.url));
          const chosen=form.elements.collection.value;
          const added=videos.filter(item=>!urls.has(item.url)).map(item=>({
            ...item,collection:chosen||awLinkCollection(item)
          }));
          if(existing.length+added.length>100)throw new Error('The link list is full. Remove a video and try again.');
          ls.set(key,[...added,...existing]);
          if(added.some(item=>!awImportedWatchRows(false).some(saved=>saved.url===item.url)))throw new Error('This browser could not save the imported videos.');
          const first=added[0]||existing.find(item=>videos.some(video=>video.url===item.url));
          AW.linkCollection=first?awLinkCollection(first):'';
          const name=AW_LINK_COLLECTIONS.find(([id])=>id===AW.linkCollection)?.[1];
          AW.importedStatus=added.length?`Added ${added.length} ${added.length===1?'video':'videos'} to ${name}.`:'These links are already saved.';
          editDiscoveryLink(destination,'');AW.browseSource='imported';AW.importedSearch='';SWF_TAB='link';smartWatchPage();return;
        }
        const key=awImportedKey();
        if(!key)throw new Error('Sign in to add videos to Browse.');
        const videos=await awCheckCatalogLink(url,AbortSignal.timeout(18000));
        if(!current())return;
        if(!videos.length)throw new Error('No matching upload could be confirmed as embeddable. Try a video URL or the channel’s @handle.');
        const existing=awImportedVideos(),ids=new Set(existing.map(video=>video.id));
        const added=videos.filter(video=>!ids.has(video.id));
        if(existing.length+added.length>100)throw new Error('The added links list is full. Remove a video and try again.');
        ls.set(key,[...added,...existing]);
        if(added.some(video=>!awImportedVideos().some(row=>row.id===video.id)))throw new Error('This browser could not save the imported videos.');
        AW.faImportStatus=added.length?`${added.length} ${added.length===1?'video':'videos'} added to Browse.`:'These videos are already in Browse.';
        editDiscoveryLink(destination,'');AW.tab='catalog';AW.faView='all';AW.faQ='';AW.faCh='';AW.faYear='';AW.faSort='';AW.faVisible=100;AW.faSeasonFilter=null;
        animeWatchPage();window.scrollTo(0,0);
      }catch(error){
        if(current())status.textContent=error.name==='TimeoutError'?'The compatibility check timed out. Try again.':error.message||'Could not check this link.';
      }finally{
        buttons.forEach(button=>{button.disabled=false});
      }
      return;
    }
    let playable='';
    try{playable=await awResolvePastedVideo(url,smart,AbortSignal.timeout(8000))}catch{}
    if(!current())return;
    buttons.forEach(button=>{button.disabled=false});
    if(!playable){
      status.textContent='This page did not expose a video the browser can play here. Try a direct video link or open the original.';
      original.href=url.href;original.hidden=false;return;
    }
    editDiscoveryLink(destination,'');
    if(smart){
      awOpenWatchVideo({url:playable,title:url.hostname});
    }else{
      AW.watch=null;AW.watchEps=[];AW.sel=null;
      AW.pastedVideo=playable;
      awPlayVideoInput(playable);
    }
  };
}
