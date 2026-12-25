const watchSavedThumbnailKey=(owner,row)=>'rq-watch-thumbnail:'+owner+':'+row.at+':'+pageHash(JSON.stringify(row.clips[0]));
function watchSavedThumbnail(owner,row){
  const image=ls.get(watchSavedThumbnailKey(owner,row),'');
  return typeof image==='string'&&image.startsWith('data:image/jpeg;base64,')?image:'';
}
function watchThumbnailFrame(video){
  if(!video?.videoWidth||!video.videoHeight||video.readyState<2)return '';
  const canvas=document.createElement('canvas');
  canvas.width=224;canvas.height=126;
  const scale=Math.max(canvas.width/video.videoWidth,canvas.height/video.videoHeight);
  const width=video.videoWidth*scale,height=video.videoHeight*scale;
  canvas.getContext('2d').drawImage(video,(canvas.width-width)/2,(canvas.height-height)/2,width,height);
  return canvas.toDataURL('image/jpeg',.72);
}
async function watchThumbnailFromClip(file,time,clipLength,signal){
  const video=document.createElement('video');
  video.muted=true;video.playsInline=true;video.preload='auto';
  const url=URL.createObjectURL(file);
  try{
    const loaded=waitForBonusMedia(video,'loadeddata',signal);
    video.src=url;
    await loaded;
    const target=Math.max(0,Math.min(time+Math.min(1,clipLength/2),video.duration-.05));
    if(Math.abs(video.currentTime-target)>.01){
      const seeked=waitForBonusMedia(video,'seeked',signal);
      video.currentTime=target;
      await seeked;
    }
    return watchThumbnailFrame(video);
  }finally{video.removeAttribute('src');video.load();URL.revokeObjectURL(url)}
}
function awBindSavedThumbnails(panel,owner,rows){
  const queue=[];
  let sources,busy=false;
  const observer=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting)continue;
      observer.unobserve(target);
      queue.push(target);
    }
    void fill();
  });
  async function fill(){
    if(busy)return;
    busy=true;
    try{
      while(panel.isConnected&&bonusQuizOwner()===owner&&queue.length){
        const target=queue.shift();
        if(!target.isConnected)continue;
        const row=rows[Number(target.dataset.watchThumbnail)];
        try{
          sources??=watchSavedSources(owner).then(clips=>new Map(clips.map(clip=>
            [watchFileKey(watchClipDetails(clip)),clip.file])));
          const [key,time,length]=row.clips[0];
          const file=(await sources).get(key);
          if(!file||!target.isConnected||bonusQuizOwner()!==owner)continue;
          const image=await watchThumbnailFromClip(file,time,length,AbortSignal.timeout(4500));
          if(image&&target.isConnected&&bonusQuizOwner()===owner){
            ls.set(watchSavedThumbnailKey(owner,row),image);
            const img=document.createElement('img');img.src=image;img.alt='';
            target.replaceChildren(img);
          }
        }catch{}
      }
    }finally{busy=false}
  }
  for(const target of panel.querySelectorAll('[data-watch-thumbnail]'))observer.observe(target);
  return observer;
}
async function saveWatchCompilation(run){
  const owner=run.bonusOwner,rows=readWatchSaved(owner);
  const clips=run.rounds.map(clip=>[watchFileKey(watchClipDetails(clip)),clip.clipStart,clip.clipLength]);
  const status=app.querySelector('#bonus-save-status');
  const button=app.querySelector('[data-a="restricted-anime-compilation-save"]');
  if(rows.some(row=>watchRecipeKey(row.clips)===watchRecipeKey(clips))){
    status.textContent='Already in Saved compilations.';return;
  }
  if(button?.disabled)return;
  if(button)button.disabled=true;
  let stored=false;
  try{
    if(run.libraryCompilation){
      status.textContent='Saving clips on this device…';
      await bonusClipStorage('readwrite',store=>{
        run.rounds.forEach(({file,title},index)=>{
          store.put({owner,id:'compilation:'+clips[index][0],title,file,video:true,libraryCompilation:true});
        });
      });
      stored=true;
    }
    if(owner!==bonusQuizOwner())throw new Error('Account changed.');
    const row={at:Date.now(),duration:run.duration,clips,settings:run.settings};
    if(run.libraryCompilation)row.library=true;
    writeWatchSaved(owner,[row,...readWatchSaved(owner)]);
    try{
      const image=bonusQuiz.run===run&&watchThumbnailFrame(bonusPlayer);
      if(image)ls.set(watchSavedThumbnailKey(owner,row),image);
    }catch{}
    status.textContent=run.libraryCompilation
      ?'Saved in Folder → Saved compilations. The clip files are stored on this device.'
      :'Saved. Open Folder → Saved compilations to rewatch.';
  }catch{
    if(stored)await removeLibraryCompilationFiles(owner,clips).catch(()=>{});
    status.textContent='Could not save the compilation. Check browser storage.';
  }finally{if(button)button.disabled=false}
}
async function removeLibraryCompilationFiles(owner,clips){
  const retained=new Set(readWatchSaved(owner).flatMap(row=>row.clips.map(([key])=>key)));
  const unused=clips.filter(([key])=>!retained.has(key));
  if(unused.length)await bonusClipStorage('readwrite',store=>{
    for(const [key] of unused)store.delete([owner,'compilation:'+key]);
  });
}
async function watchSavedSources(owner){
  const saved=await bonusClipStorage('readonly',store=>store.index('owner').getAll(owner));
  const library=await loadBonusFolders(owner);
  return saved.filter(clip=>clip.video).concat(await readWatchSources(library.entries));
}
async function shareSavedWatch(owner,rows,button){
  const status=document.getElementById('watch-saved-status');
  if(watchLive?.host&&!watchLive.failed){
    status.textContent='Stop the current Live Watch room before sharing the saved list.';
    watchLiveExpand(watchLive);
    return;
  }
  button.disabled=true;
  status.textContent='Checking the original videos…';
  try{
    const keys=new Set(rows.flatMap(row=>row.clips.map(([key])=>key)));
    const sources=(await watchSavedSources(owner)).filter(clip=>keys.has(watchFileKey(watchClipDetails(clip))));
    if(!button.isConnected||bonusQuizOwner()!==owner)return;
    if(!sources.length){status.textContent='Reconnect the original video folder to share these compilations.';return}
    status.textContent='';
    await watchLiveHost(sources,{savedRows:rows});
  }catch(error){
    if(button.isConnected)status.textContent=error.message||'Could not share the saved compilations.';
  }finally{if(button.isConnected)button.disabled=false}
}
async function openSavedWatch(owner,row){
  if(bonusQuiz.pending)return;
  const request=bonusQuiz.pending=new AbortController(),active=()=>!request.signal.aborted&&owner===bonusQuizOwner();
  bonusQuiz.error='';smartWatchPage();
  try{
    const sources=await watchSavedSources(owner);
    if(!active())return;
    const byKey=new Map(sources.map(clip=>[watchFileKey(watchClipDetails(clip)),clip]));
    const rounds=[];
    let duration=0;
    for(const [key,clipStart,clipLength] of row.clips){
      const source=byKey.get(key);
      if(!source){
        if(watchLiveOwner()){watchLiveJoin('',true,null,row);return}
        throw new Error('The original videos are on another device. Reconnect the source folder to play this compilation.');
      }
      rounds.push({...source,clipStart,clipLength,offset:duration});duration+=clipLength;
    }
    bonusQuiz.mode='compile';
    const settings=row.settings??{...COMPILATION_DEFAULTS,duration,clipSeconds:rounds[0].clipLength,minutes:String(duration/60)};
    bonusQuiz.run={bonusOwner:owner,rounds,index:0,compilation:true,settings,
      duration,watchSources:sources};
  }catch(error){if(active())bonusQuiz.error=error.message||'Could not open this compilation.'}
  finally{
    if(bonusQuiz.pending===request){bonusQuiz.pending=null;if(VIEW==='bonus-quiz')smartWatchPage()}
  }
}
const WATCH_IC={
  save:'<svg viewBox="0 0 24 24" aria-hidden="true"><path style="fill:none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M6 4h12v16l-6-4-6 4z"/></svg>',
  volume:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M15 9a4 4 0 0 1 0 6m2.5-8a7 7 0 0 1 0 10"/></svg>',
  muted:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="m16 10 4 4m0-4-4 4"/></svg>',
  fullscreen:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/></svg>',
  exit:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4"/></svg>',
  cinema:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2" style="fill:none" stroke="currentColor" stroke-width="1.8"/></svg>',
  replay:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M4 11a8 8 0 1 1 2 7M4 5v6h6"/></svg>'
};
const BONUS_EXPORT_QUALITIES={
  copy:{label:'Fastest · source resolution'},
  compress:{label:'Smaller file · source resolution',bitrate:8000000},
  fast:{label:'Fast · 360p',width:640,height:360,bitrate:1600000},
  standard:{label:'Standard · 540p',width:960,height:540,bitrate:2600000},
  high:{label:'High · 720p',width:1280,height:720,bitrate:4400000},
  fullhd:{label:'Full HD · 1080p',width:1920,height:1080,bitrate:8000000}
};
function watchPlayerHTML(run){
  const library=run.libraryCompilation;
  return `<section id="bonus-compilation"><div class="row"><h3>${run.compilation?`Compilation <span class="mut">· ${musicTime(run.duration)}</span>`:'Video playlist'}</h3>
      <div class="row">${run.compilation?`<button class="btn" type="button" data-a="restricted-anime-compilation-save">Save compilation</button><button class="chip" type="button" data-a="restricted-anime-compilation-download">Download video</button>${library?'':'<button class="chip" type="button" data-a="restricted-anime-compilation-stream">Watch on your phone</button>'}`:''}
      <button class="chip" data-a="restricted-anime-setup">${library?'Back to Library':'Back to setup'}</button></div></div>
    ${library?.skipped?`<details class="mut aw-library-compilation-skips"><summary>${library.skipped} ${library.skipped===1?'source skipped':'sources skipped'}</summary>
      <ul>${library.details.map(reason=>`<li>${esc(reason)}</li>`).join('')}</ul></details>`:''}
    <p class="mut" id="bonus-save-status" role="status"></p><p class="mut" id="bonus-compile-export-status" role="status"></p>
    <div class="compilation-player">
      <video id="bonus-player" aria-label="Video player" playsinline preload="auto"></video>
      <div class="compilation-controls" role="group" aria-label="Video playback">
        <div class="compilation-readout"><span id="bonus-compile-clip"></span><span id="bonus-compile-time"></span></div>
        <div class="watch-timeline"><input type="range" id="bonus-compile-seek" aria-label="Playback position" min="0" max="${run.duration}" step="any" value="0"><div class="watch-timeline-marks" aria-hidden="true"></div></div>
        <div class="compilation-toolbar">
          <div class="compilation-group">
            <button type="button" class="compilation-play" data-compile="play" aria-label="Pause" aria-keyshortcuts="Space" title="Pause (Space)">${MUSIC_IC.pause}</button>
            <button type="button" data-compile="back" aria-label="Go back 10 seconds" aria-keyshortcuts="ArrowLeft" title="Back 10 seconds (←)">−10s</button>
            <button type="button" data-compile="forward" aria-label="Skip forward 10 seconds" aria-keyshortcuts="ArrowRight" title="Forward 10 seconds (→)">+10s</button>
            <button type="button" data-compile="previous" aria-label="Previous ${run.compilation?'clip':'video'}" title="Previous">${MUSIC_IC.prev}</button>
            <button type="button" data-compile="next" aria-label="${run.compilation?'Next clip':'Random next video'}" title="${run.compilation?'Next clip':'Random next video'}">${MUSIC_IC.next}</button>
          </div>
          <div class="compilation-group compilation-audio">
            <button type="button" data-compile="mute" aria-label="Mute" title="Mute">${WATCH_IC.volume}</button>
            <input type="range" id="bonus-compile-volume" aria-label="Volume" min="0" max="100" step="1" value="100">
            <button type="button" data-compile="fullscreen" aria-label="Enter fullscreen" title="Enter fullscreen">${WATCH_IC.fullscreen}</button>
          </div>
        </div>
      </div>
    </div>
    <p id="bonus-media-error" class="mut" role="status" hidden>This clip could not play. Choose another clip on the timeline.</p>
    <div id="bonus-compile-export">
      ${run.compilation?`<label class="field export-quality">Download quality<select id="bonus-export-quality">${Object.entries(BONUS_EXPORT_QUALITIES).map(([v,preset])=>`<option value="${v}"${ls.get('rq-export-quality','copy')===v?' selected':''}>${preset.label}</option>`).join('')}</select><small class="mut">Smaller file keeps the source resolution and re-encodes at high quality. Size savings depend on the source; already-compressed videos may not get smaller. Fastest copies compatible clips when possible.</small></label>`:''}${run.compilation?'<div class="row"><button class="chip" type="button" data-a="restricted-anime-compilation-new">New video</button><button class="chip" type="button" data-a="restricted-anime-compilation-realtime" hidden>Export in real time</button><button class="chip" type="button" data-a="restricted-anime-compilation-cancel" hidden>Cancel export</button></div>':`<div class="field"><label for="watch-playlist">Playlist</label><select id="watch-playlist">${run.rounds.map((clip,index)=>`<option value="${index}">${esc(clip.title)}</option>`).join('')}</select></div>`}
      <p class="mut aq-hint">Keyboard · Space play/pause · ← / → skip 10 seconds</p>
    </div>
    </section>`;
}
function playWatchPlaylist(run){
  const player=bonusPlayer,view=app.querySelector('#bonus-compilation');
  const frameBox=view.querySelector('.compilation-player'),seek=view.querySelector('#bonus-compile-seek');
  const paintMarks=watchTimelineMarks(frameBox),clipOffsets=run.compilation?run.rounds.map(clip=>clip.offset):[];
  const volume=view.querySelector('#bonus-compile-volume');
  const clock=view.querySelector('#bonus-compile-time'),clipLabel=view.querySelector('#bonus-compile-clip');
  const error=view.querySelector('#bonus-media-error');
  const buttons=Object.fromEntries([...view.querySelectorAll('[data-compile]')].map(b=>[b.dataset.compile,b]));
  const {rounds}=run;
  let duration=run.duration;
  const playlist=view.querySelector('#watch-playlist');
  const active=()=>bonusQuiz.run===run&&bonusPlayer===player&&VIEW==='bonus-quiz'&&bonusQuizOwner()===run.bonusOwner;
  let loadedIndex=-1,ready=false,frame=null,preview=null,playRequest=0,remaining=[],history=[];
  run.position??=0;
  run.playing??=true;
  player.volume=Math.max(0,Math.min(1,Number(ls.get('rq-watch-volume',1))||0));
  player.muted=run.muted??false;
  buttons.fullscreen.hidden=!document.fullscreenEnabled;
  const setIcon=(button,icon,label,title=label)=>{
    if(button.dataset.icon===label)return;
    button.dataset.icon=label;
    button.innerHTML=icon;button.setAttribute('aria-label',label);button.title=title;
  };
  const paintVolume=()=>{
    const silent=player.muted||player.volume===0;
    const percent=silent?0:Math.round(player.volume*100);
    volume.value=percent;
    volume.setAttribute('aria-valuetext',percent+'%');
    setIcon(buttons.mute,silent?WATCH_IC.muted:WATCH_IC.volume,silent?'Unmute':'Mute');
  };
  paintVolume();

  const clipAt=time=>{
    if(!run.compilation)return run.index;
    const current=rounds[run.index];
    if(time>=current.offset&&time<current.offset+current.clipLength)return run.index;
    return rounds.findLastIndex(clip=>clip.offset<=time);
  };
  const paint=()=>{
    const time=preview??run.position,index=clipAt(time),complete=duration>0&&time===duration;
    const label=complete?(run.compilation?'Compilation finished':'Playlist finished'):`${run.compilation?'Clip':'Video'} ${index+1} of ${rounds.length}`;
    const timestamp=musicTime(time)+' / '+musicTime(duration);
    if(clock.textContent!==timestamp)clock.textContent=timestamp;
    if(clipLabel.textContent!==label)clipLabel.textContent=label;
    if(playlist&&playlist.selectedIndex!==run.index)playlist.selectedIndex=run.index;
    if(Number(seek.max)!==duration)seek.max=duration;
    seek.disabled=!duration;
    if(preview===null)seek.value=time;
    seek.setAttribute('aria-valuetext',timestamp+' · '+label);
    const action=complete?'Replay':run.playing?'Pause':'Play';
    setIcon(buttons.play,action==='Replay'?WATCH_IC.replay:run.playing?MUSIC_IC.pause:MUSIC_IC.play,action,action+' (Space)');
    buttons.back.disabled=time<=0;
    buttons.forward.disabled=complete;
    buttons.previous.disabled=run.compilation?index===0:!history.length;
    buttons.next.disabled=run.compilation?index===rounds.length-1:rounds.length<2;
    paintMarks(clipOffsets,run.compilation?duration:0,index+1);
  };
  const start=()=>{
    const request=++playRequest;
    player.play().catch(()=>{
      if(!active()||request!==playRequest)return;
      run.playing=false;paint();
    });
  };
  const seekTo=(time,keepPreview=false)=>{
    if(!active())return;
    if(!keepPreview)preview=null;
    run.position=Math.max(0,Math.min(duration,time));
    run.index=clipAt(run.position);
    if(duration>0&&run.position===duration){
      run.playing=false;
      ++playRequest;
      player.pause();
    }
    if(loadedIndex!==run.index){
      ready=false;loadedIndex=run.index;
      ++playRequest;
      player.pause();
      error.hidden=true;
      if(bonusMediaUrl)URL.revokeObjectURL(bonusMediaUrl);
      bonusMediaUrl=URL.createObjectURL(run.rounds[loadedIndex].file);
      player.src=bonusMediaUrl;
    }else if(ready){
      player.currentTime=run.compilation?rounds[loadedIndex].clipStart+run.position-rounds[loadedIndex].offset:run.position;
      if(run.playing&&player.paused)start();
    }
    paint();
  };
  const selectFull=(index,remember=true)=>{
    if(index===run.index)return;
    if(remember)history.push(run.index);
    remaining=remaining.filter(item=>item!==index);
    run.index=index;duration=0;seekTo(0);
  };
  const nextVideo=()=>{
    if(run.compilation){seekTo(rounds[run.index+1]?.offset??duration,true);return}
    if(rounds.length<2){seekTo(duration);return}
    if(!remaining.length)remaining=shuffle(rounds.map((_,i)=>i).filter(i=>i!==run.index));
    selectFull(remaining[0]);
  };
  const update=()=>{
    if(!active()||!ready||player.seeking||run.position===duration)return;
    if(!run.compilation){run.position=Math.min(duration,player.currentTime);paint();return}
    const clip=run.rounds[loadedIndex];
    const elapsed=Math.max(0,player.currentTime-clip.clipStart);
    if(elapsed>=clip.clipLength-.001)nextVideo();
    else{run.position=clip.offset+elapsed;paint()}
  };
  const tick=()=>{
    update();
    frame=active()&&!player.paused?requestAnimationFrame(tick):null;
  };
  const keyboard=new AbortController();
  const stopControls=bindWatchControls(frameBox,player,amount=>seekTo(run.position+amount));
  stopCompilation=()=>{cancelAnimationFrame(frame);keyboard.abort();stopControls.stop()};
  document.addEventListener('keydown',event=>{
    if(!active()||MODAL||event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||
      (event.target!==seek&&event.target.closest?.('input,textarea,select,[contenteditable],[role="dialog"]')))return;
    if(event.code==='Space'||event.key===' '){
      if(event.target.closest?.('button,a[href],summary,[role="button"]'))return;
      event.preventDefault();
      if(!event.repeat)buttons.play.click();
      return;
    }
    if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
    event.preventDefault();
    seekTo(run.position+(event.key==='ArrowLeft'?-10:10));
  },{signal:keyboard.signal});
  player.addEventListener('loadedmetadata',()=>{
    if(!active()||player.currentSrc!==bonusMediaUrl)return;
    if(!run.compilation)duration=Number.isFinite(player.duration)?player.duration:0;
    ready=true;seekTo(run.position,true);
  });
  player.addEventListener('playing',()=>{cancelAnimationFrame(frame);tick()});
  player.addEventListener('timeupdate',update);
  player.addEventListener('ended',()=>{
    if(ready&&(!run.compilation||run.position<duration)&&player.currentSrc===bonusMediaUrl)nextVideo();
  });
  player.addEventListener('error',()=>{
    if(!active()||player.currentSrc!==bonusMediaUrl)return;
    run.playing=false;ready=false;error.hidden=false;paint();
  });
  seek.addEventListener('input',()=>{preview=Number(seek.value);paint()});
  seek.addEventListener('change',()=>seekTo(Number(seek.value)));
  seek.addEventListener('pointercancel',()=>{preview=null;paint()});
  seek.addEventListener('blur',()=>{if(preview!==null)seekTo(preview)});
  buttons.play.onclick=()=>{
    if(duration>0&&run.position===duration){run.playing=true;seekTo(0);return}
    run.playing=!run.playing;
    if(!run.playing){++playRequest;player.pause()}
    else if(ready)start();
    else if(!error.hidden){error.hidden=true;player.load()}
    paint();
  };
  buttons.back.onclick=()=>seekTo(run.position-10);
  buttons.forward.onclick=()=>seekTo(run.position+10);
  buttons.previous.onclick=()=>{
    if(run.compilation)seekTo(rounds[run.index-1]?.offset??0);
    else if(history.length)selectFull(history.pop(),false);
  };
  buttons.next.onclick=()=>{preview=null;nextVideo()};
  playlist?.addEventListener('change',()=>selectFull(playlist.selectedIndex));
  player.addEventListener('volumechange',paintVolume);
  volume.addEventListener('input',()=>{
    player.volume=Number(volume.value)/100;
    run.muted=player.muted=false;
    ls.set('rq-watch-volume',player.volume);
    paintVolume();
  });
  buttons.mute.onclick=()=>{
    const silent=player.muted||player.volume===0;
    if(silent&&player.volume===0){player.volume=0.5;ls.set('rq-watch-volume',player.volume)}
    run.muted=player.muted=!silent;
    paintVolume();
  };
  buttons.fullscreen.onclick=async()=>{
    try{
      if(document.fullscreenElement===frameBox)await document.exitFullscreen();
      else await frameBox.requestFullscreen();
    }catch{}
  };
  frameBox.addEventListener('fullscreenchange',()=>{
    const full=document.fullscreenElement===frameBox;
    setIcon(buttons.fullscreen,full?WATCH_IC.exit:WATCH_IC.fullscreen,full?'Exit fullscreen':'Enter fullscreen');
  });
  seekTo(run.position);
}
