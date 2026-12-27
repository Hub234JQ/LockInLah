const AW_WATCH_LOADING_MESSAGES=new Set([
  'Loading the provider stream…','Loading video…','Buffering video…','Buffering the requested position…',
  'Trying another playback method…','Returning to the last playable position…',
  'Reconnecting at the last position…','Reconnecting at the requested position…','Switching playback quality…'
]);
const awWatchIsLoading=()=>awLinkPageActive()&&!AW.playRetry&&AW_WATCH_LOADING_MESSAGES.has(AW.playErr);
function awWatchLoadingHTML(placeholder=false){
  return `<div id="aw-watch-loading" class="aw-watch-loading${placeholder?' aw-player':''}" role="status"${awWatchIsLoading()?'':' hidden'}>
    <span class="aw-watch-loading-icon" aria-hidden="true"></span><span>Loading video…</span></div>`;
}
function awSetPlaybackStatus(message,retry=false){
  AW.playErr=message;AW.playRetry=retry;
  const button=document.getElementById('aw-playback-retry');
  if(button)button.hidden=!retry;
  const status=document.getElementById('aw-playback-status');
  const loading=awWatchIsLoading();
  if(status){status.textContent=loading?'':message;status.hidden=loading||!message}
  const overlay=document.getElementById('aw-watch-loading');
  if(overlay)overlay.hidden=!loading;
  const notice=app.querySelector('.aw-player-notice');
  if(notice)notice.hidden=!retry;
  const badge=app.querySelector('[data-media-playback-loading]');
  if(badge)badge.hidden=!!retry||!AW_WATCH_LOADING_MESSAGES.has(message);
  if(awLinkPageActive())awRememberWatch();
}
function awSetStreamQualities(state,variants,change,current=null){
  const byHeight=new Map();
  for(const variant of variants){
    if(variant.height>0&&!byHeight.has(variant.height))byHeight.set(variant.height,variant);
  }
  state.qualities=[...byHeight.values()].sort((a,b)=>b.height-a.height);
  state.directQuality=!!current;state.selectedQuality=current?.height||'';
  state.changeQuality=change;
  state.paintQuality?.();
}
function awEnableSound(state){
  const video=state.node;
  video.defaultMuted=false;
  video.muted=false;
  if(video.volume===0)video.volume=1;
}
function awTryEpisodePlay(state){
  // Only request sound on a fresh player. Preserve a deliberate mute on resume or seek.
  if(state.smartWatch&&!state.soundRequested&&!state.soundAdjusted){
    state.soundRequested=true;
    awEnableSound(state);
  }
  void state.node.play().catch(error=>{
    if(awEpisodePlayer!==state)return;
    if(!state.seekTarget)clearTimeout(state.startTimer);
    if(state.smartWatch&&error.name==='NotAllowedError'){
      state.audioBlocked=true;
      state.paintSoundPrompt?.();
    }
  });
}
function awRenderEpisodePlayer(){
  const node=app.querySelector('#aw-episode-video');
  if(!node){awStopEpisodePlayer();return}
  if(awLinkPageActive()&&awParkedEpisode){
    const {state,paused,owner}=awParkedEpisode;
    if(state.key===AW.streamUrl&&owner===bonusQuizOwner()&&!state.node.error&&!state.parkedError){
      awStopEpisodePlayer();
      awParkedEpisode=null;
      awEpisodePlayer=state;
      state.node.id=node.id;
      state.node.hidden=false;
      node.replaceWith(state.node);
      awBindLinkPlayer(state);
      AW.watchResume=null;
      if(!paused)awTryEpisodePlay(state);
      return;
    }
    awClearParkedEpisode();
  }
  if(awEpisodePlayer?.key===AW.streamUrl){
    node.replaceWith(awEpisodePlayer.node);
    awBindLinkPlayer(awEpisodePlayer);
    return;
  }
  awStopEpisodePlayer();
  const options=AW.sources.length?AW.sources.slice():[{url:AW.streamUrl}];
  const state=awEpisodePlayer={node,key:AW.streamUrl,hls:null,index:-1,smartWatch:awLinkPageActive(),owner:bonusQuizOwner()};
  if(state.smartWatch&&AW.watchResume?.key===state.key&&AW.watchResume.seek){
    state.seekTarget=state.requestedSeek=AW.watchResume;
  }
  state.observer=new MutationObserver(()=>{
    if(node.isConnected||awEpisodePlayer!==state)return;
    if(state.smartWatch)awParkWatchPlayer();
    else awStopEpisodePlayer();
    if(VIEW!=='anime-watch'&&AW.localUrl)awResetPlayback();
  });
  state.observer.observe(app,{childList:true});
  awBindLinkPlayer(state);
  const status=(message,retry)=>{if(awEpisodePlayer===state)awSetPlaybackStatus(message,retry)};
  if(state.smartWatch){
    const finishSeek=()=>{
      if(!state.seekTarget||node.seeking||node.readyState<2||Math.abs(node.currentTime-state.seekTarget.time)>2)return;
      state.seekTarget=null;
      state.requestedSeek=null;
      clearTimeout(state.startTimer);
      if(AW.playErr==='Buffering the requested position…')status('');
    };
    node.addEventListener('timeupdate',()=>{
      finishSeek();
      awRememberWatchPosition(state);
      if(node.paused||node.seeking||node.readyState<2||node.currentTime<=0)return;
      if(!state.seekTarget)state.lastPlayedTime=node.currentTime;
      awRecordWatchHistory(state);
    });
    node.addEventListener('seeked',finishSeek);
    node.addEventListener('playing',finishSeek);
  }
  let resume=state.seekTarget||(state.smartWatch&&AW.watchResume?.key===state.key?AW.watchResume:null);
  async function next(){
    if(awEpisodePlayer!==state)return;
    const source=options[++state.index],index=state.index;
    node.onerror=null;node.oncanplay=null;node.onloadedmetadata=null;node.onwaiting=null;node.onseeking=null;node.onplaying=null;
    clearTimeout(state.startTimer);
    const previous=state.hls;state.hls=null;previous?.destroy();
    if(!source){
      awSetStreamQualities(state,[]);
      const embed=state.smartWatch&&awLinkPageActive()?awOfficialEmbed(awWebUrl(AW.videoInput)):null;
      if(embed?.src.startsWith(AW_HENTAICITY_HOME+'embed/')&&awHentaiCityMediaUrl(state.key)){
        const requested=state.requestedSeek;
        const fallback=state.lastPlayedTime||requested?.fallbackTime||0;
        const position=requested||{time:fallback||AW.failedWatchPosition?.time||0,paused:node.paused};
        AW.failedWatchPosition=position;
        if((requested||fallback)&&!AW.reconnectTried){
          AW.reconnectTried=true;
          AW.streamUrl='';
          awCheckedHentaiCity.delete(embed.src);
          if(awNextStream?.url===embed.src)awNextStream=null;
          awStopEpisodePlayer();
          void awPlayHentaiCity(embed,position);
          return;
        }
        if(requested&&fallback>0&&!state.recoveredSeek){
          state.recoveredSeek=true;
          state.seekTarget={time:fallback,paused:requested.paused};
          options.push(options[0]);
          state.index--;
          void next();
          return;
        }
        AW.streamUrl='';
        if(!requested&&!position.time){
          AW.streamMode='embed';
          AW.streamUrl=embed.src;
        }
        AW.playErr=requested?'This part of the stream could not load. Retry playback at the requested position.'
          :position.time?'This part of the stream could not load. Retry playback to reconnect at the last position.'
          :'Direct playback was unavailable. Try the provider player below.';
        AW.playRetry=true;
        awStopEpisodePlayer();
        awRedrawPlayback();
        return;
      }
      if(embed?.src.startsWith(AW_EPORNER+'embed/')||['p2','p3'].includes(embed?.source)){
        awStopEpisodePlayer();
        awUseEpornerEmbed(embed);
        awRedrawPlayback();
        return;
      }
      if(state.smartWatch)AW.failedWatchPosition=state.requestedSeek||resume||null;
      status(awLinkPageActive()?'The video could not start. Retry playback to request a fresh stream.'
        :'This source could not play here. Try another link or open it on the original site.',awLinkPageActive());
      return;
    }
    const hls=source.hls||/\.m3u8(?:[?#]|$)/i.test(source.url);
    const native=!!node.canPlayType('application/vnd.apple.mpegurl');
    const engines=hls?(native?['native','hls.js']:['hls.js']):['native'];
    let attempt=0;
    if(state.seekTarget)resume=state.seekTarget;
    async function start(){
      if(awEpisodePlayer!==state||state.index!==index)return;
      const engine=engines[attempt++];
      if(!engine){void next();return}
      node.onerror=null;node.oncanplay=null;node.onloadedmetadata=null;node.onwaiting=null;node.onseeking=null;node.onplaying=null;
      clearTimeout(state.startTimer);
      const old=state.hls;state.hls=null;old?.destroy();
      state.ready=false;
      node.removeAttribute('src');node.load();
      awSetStreamQualities(state,[]);
      status(state.recoveredSeek?'Returning to the last playable position…':attempt===1?'Loading video…':'Trying another playback method…');
      let failed=false;
      const fail=()=>{
        if(failed||awEpisodePlayer!==state||state.index!==index)return;
        if(state.seekTarget)resume=state.seekTarget;
        else if(node.currentTime>0)resume={time:node.currentTime,paused:node.paused};
        failed=true;void start();
      };
      node.onerror=fail;
      node.onloadedmetadata=()=>{
        if(resume&&Number.isFinite(node.duration)){
          const time=Math.min(resume.time,node.duration);
          if(state.seekTarget===resume)state.seekTarget={...resume,time};
          node.currentTime=time;
        }
      };
      const ready=()=>{
        state.ready=true;
        node.oncanplay=null;
        clearTimeout(state.startTimer);
        const target=state.seekTarget?.time??node.currentTime;
        status(state.seekTarget?'Buffering the requested position…':'');
        const paused=resume?.paused;
        resume=null;
        if(awLinkPageActive())AW.watchResume=null;
        if(state.smartWatch)state.startTimer=setTimeout(()=>{
          if(state.seekTarget||(!node.paused&&Math.abs(node.currentTime-target)<.1))fail();
        },12000);
        if(paused)node.pause();
        else awTryEpisodePlay(state);
        awWarmNextStream();
      };
      node.oncanplay=ready;
      if(state.smartWatch){
        node.onplaying=()=>{
          if(awEpisodePlayer!==state)return;
          if(!state.seekTarget)clearTimeout(state.startTimer);
          if(AW.playErr==='Buffering video…')status('');
        };
        node.onseeking=()=>{
          if(!state.seekTarget||awEpisodePlayer!==state)return;
          status('Buffering the requested position…');
          clearTimeout(state.startTimer);
          state.startTimer=setTimeout(()=>{if(state.seekTarget)fail()},12000);
        };
        node.onwaiting=()=>{
          if(!state.ready||node.paused||awEpisodePlayer!==state)return;
          const time=state.seekTarget?.time??node.currentTime;
          status(state.seekTarget?'Buffering the requested position…':'Buffering video…');
          clearTimeout(state.startTimer);
          state.startTimer=setTimeout(()=>{
            if(!node.paused&&node.readyState<3&&(state.seekTarget||Math.abs(node.currentTime-time)<0.1))fail();
          },12000);
        };
      }
      state.startTimer=setTimeout(fail,18000);
      if(engine==='native'){
        node.src=source.url;
        if(!hls&&state.paintQuality&&source.height>0){
          const files=options.filter(file=>!file.hls&&!/\.m3u8(?:[?#]|$)/i.test(file.url));
          awSetStreamQualities(state,files,variant=>{
            if(!variant||failed||awEpisodePlayer!==state||state.index!==index)return;
            resume=state.seekTarget||resume||{time:node.currentTime,paused:node.paused};
            failed=true;
            // Try the chosen file first, then the other files if it fails.
            options.splice(options.indexOf(variant),1);
            options.unshift(variant);
            state.index=-1;
            void next();
          },source);
        }
        if(hls&&state.paintQuality&&awHentaiCityMediaUrl(source.url)){
          void awFindHentaiCityDownloads(source.url,AbortSignal.timeout(10000)).then(variants=>{
            if(failed||awEpisodePlayer!==state||state.index!==index)return;
            awSetStreamQualities(state,variants,variant=>{
              resume??={time:node.currentTime,paused:node.paused};
              state.ready=false;
              node.autoplay=false;
              node.oncanplay=ready;
              status('Switching playback quality…');
              clearTimeout(state.startTimer);
              state.startTimer=setTimeout(fail,18000);
              node.src=variant?.url||source.url;
            });
          }).catch(()=>{});
        }
        return;
      }
      const Hls=await awLoadHls();
      if(failed||awEpisodePlayer!==state||state.index!==index)return;
      if(!Hls?.isSupported()){fail();return}
      const recovering=state.smartWatch&&!!(resume?.seek||resume?.time);
      const lowStart=state.smartWatch&&matchMedia('(max-width: 600px) and (pointer: coarse)').matches;
      const player=state.hls=new Hls(recovering?{autoStartLoad:false}:lowStart?{startLevel:0}:undefined);
      let recoveredMedia=false;
      player.on(Hls.Events.ERROR,(_,data)=>{
        if(!data.fatal||state.hls!==player)return;
        if(awParkedEpisode?.state===state)state.parkedError=true;
        else if(state.smartWatch&&!recoveredMedia&&data.type==='mediaError'&&typeof player.recoverMediaError==='function'){
          recoveredMedia=true;
          player.recoverMediaError();
        }else fail();
      });
      if(state.paintQuality||recovering)player.on(Hls.Events.MANIFEST_PARSED,()=>{
        if(awEpisodePlayer!==state||state.hls!==player)return;
        const variants=player.levels.map((level,index)=>({height:level.height,index,bitrate:level.bitrate}));
        variants.sort((a,b)=>b.bitrate-a.bitrate);
        if(state.paintQuality)awSetStreamQualities(state,variants,variant=>{player.nextLevel=variant?.index??-1});
        const selected=variants.find(variant=>String(variant.height)===state.selectedQuality);
        if(selected)player.currentLevel=selected.index;
        if(recovering)player.startLoad?.(resume?.time??-1);
      });
      player.loadSource(source.url);player.attachMedia(node);
    }
    void start();
  }
  void next();
}
