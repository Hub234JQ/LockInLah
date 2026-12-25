const WATCH_SCENE_PROFILE='profile';
const watchSceneRecords=owner=>bonusClipStorage('readonly',store=>store.index('owner').getAll(owner),'scenes');
const watchSceneClipId=clip=>JSON.stringify(clip.sourceId?[clip.sourceId,clip.watchFolder,clip.file.name]:[clip.id]);
const watchSceneRefreshers=new WeakMap();
let watchSceneJob;
function watchSceneRecordMatches(row,clip){
  return row?.size===clip.file.size&&row.modified===clip.file.lastModified&&Array.isArray(row.moments);
}
function paintWatchSceneScanner(panel,owner,clips){
  if(!panel.isConnected||owner!==bonusQuizOwner())return;
  const box=panel.querySelector('#bonus-scanner');
  const input=box.querySelector('#bonus-scene-target');
  const current=watchSceneJob?.owner===owner?watchSceneJob:null;
  const running=!!current?.running;
  input.disabled=running;
  for(const button of box.querySelectorAll('#bonus-scene-pilot,#bonus-scene-all'))
    button.disabled=running||!clips.length||!input.value.trim();
  box.querySelector('#bonus-scene-stop').hidden=!running;
  const progress=box.querySelector('progress');
  progress.hidden=!running;
  if(Number.isFinite(current?.progress))progress.value=current.progress;
  else progress.removeAttribute('value');
  const status=box.querySelector('#bonus-scene-status');
  const message=current?.message||'';
  if(status.textContent!==message)status.textContent=message;
  if(running)box.open=true;
}
function bindWatchSceneScanner(panel,owner,selected){
  const box=panel.querySelector('#bonus-scanner');
  // Phone playback uses the active laptop's scan. Scanning requires the local files.
  if(mobileNav.matches||typeof Worker==='undefined'){box.hidden=true;return ()=>{}}
  const input=box.querySelector('#bonus-scene-target');
  const refresh=()=>paintWatchSceneScanner(panel,owner,selected());
  watchSceneRefreshers.set(panel,refresh);
  const start=limit=>{
    const target=input.value.trim(),clips=uniqueBonusVideos(selected()).slice(0,WATCH_MAX_FILES);
    if(!navigator.locks){void scanWatchScenes(owner,target,clips,limit);return}
    void navigator.locks.request('watch-scene-scan:'+owner,{ifAvailable:true},lock=>{
      if(lock)return scanWatchScenes(owner,target,clips,limit);
      if(watchSceneJob?.running)return;
      watchSceneJob={owner,message:'A scan is already running in another tab.'};
      refresh();
    }).catch(()=>{box.querySelector('#bonus-scene-status').textContent='Could not start the scan. Try again.'});
  };
  input.oninput=refresh;
  box.querySelector('#bonus-scene-pilot').onclick=()=>start(3);
  box.querySelector('#bonus-scene-all').onclick=()=>start(Infinity);
  box.querySelector('#bonus-scene-stop').onclick=()=>{
    if(watchSceneJob?.owner===owner&&watchSceneJob.running)watchSceneJob.controller.abort();
  };
  if(watchSceneJob?.owner===owner&&watchSceneJob.running)input.value=watchSceneJob.target;
  else void bonusClipStorage('readonly',store=>store.get([owner,WATCH_SCENE_PROFILE]),'scenes').then(row=>{
    if(panel.isConnected&&owner===bonusQuizOwner()&&!input.value&&document.activeElement!==input&&typeof row?.target==='string'){
      input.value=row.target;
      refresh();
    }
  }).catch(()=>{});
  return refresh;
}
async function scanWatchScenes(owner,target,clips,limit){
  if(!target||!clips.length||watchSceneJob?.running||owner!==bonusQuizOwner())return;
  const controller=new AbortController(),{signal}=controller;
  const job=watchSceneJob={owner,target,controller,running:true,message:'Checking your previous scans…'};
  let scanner;
  const update=()=>watchSceneRefreshers.get(app.querySelector('#bonus-quiz'))?.();
  const active=()=>{
    if(owner!==bonusQuizOwner())controller.abort();
    signal.throwIfAborted();
  };
  update();
  try{
    const {createSceneScanner,scanWatchVideo,SCENE_SCAN_VERSION}=await import('./frontend/js/watch-scene-scanner.js?v=1');
    const rows=await watchSceneRecords(owner);
    const byId=new Map(rows.map(row=>[row.id,row]));
    const previous=byId.get(WATCH_SCENE_PROFILE);
    const profile=previous?.target===target&&previous.version===SCENE_SCAN_VERSION?previous.profile:crypto.randomUUID();
    const cached=clips.filter(clip=>{
      const row=byId.get(watchSceneClipId(clip));
      return row?.profile===profile&&watchSceneRecordMatches(row,clip);
    });
    const cachedIds=new Set(cached.map(watchSceneClipId));
    const pending=clips.filter(clip=>!cachedIds.has(watchSceneClipId(clip))).slice(0,limit);
    active();
    if(!pending.length){job.message='The selected videos are already scanned for this description.';return}
    job.message='Loading the scene matching model…';update();
    scanner=createSceneScanner(signal);
    await scanner.prepare(target,percent=>{
      job.progress=percent/100;
      job.message=`Loading the scene matching model… ${percent}%`;update();
    });
    let scanned=0,matched=0,unreadable=0;
    for(const clip of pending){
      active();
      const finished=scanned+unreadable;
      job.progress=finished/pending.length;
      job.message=`Scanning video ${finished+1} of ${pending.length}…`;
      update();
      let moments;
      try{
        moments=await scanWatchVideo(clip.file,scanner,signal,fraction=>{
          job.progress=(finished+fraction)/pending.length;update();
        });
      }catch(error){
        if(signal.aborted||error?.name!=='NotReadableError')throw error;
        unreadable++;continue;
      }
      active();
      await bonusClipStorage('readwrite',store=>{
        store.put({owner,id:WATCH_SCENE_PROFILE,target,version:SCENE_SCAN_VERSION,profile});
        store.put({owner,id:watchSceneClipId(clip),profile,size:clip.file.size,modified:clip.file.lastModified,moments});
      },'scenes');
      scanned++;
      if(moments.length)matched++;
    }
    job.message=`${scanned} scanned · ${matched} with matches${cached.length?' · '+cached.length+' reused':''}${unreadable?' · '+unreadable+' unreadable':''}.`;
  }catch(error){
    job.message=signal.aborted?'Scan stopped. Completed videos are saved.':
      error?.message||'Could not scan your videos. Try again.';
  }finally{
    scanner?.stop();job.running=false;update();
  }
}
async function readWatchSceneIndexes(clips,owner,signal){
  const rows=await watchSceneRecords(owner);
  const profile=rows.find(row=>row.id===WATCH_SCENE_PROFILE);
  if(profile?.profile){
    const byId=new Map(rows.filter(row=>row.profile===profile.profile).map(row=>[row.id,row]));
    const browser=new Map();
    for(const clip of clips){
      const id=watchSceneClipId(clip);
      const row=byId.get(id);
      if(watchSceneRecordMatches(row,clip))browser.set(id,row.moments);
    }
    signal.throwIfAborted();
    if(browser.size)return {browser};
    throw new Error('Scan these videos in Smart Watch Folder on your laptop, then try again.');
  }
  const entries=(await loadBonusFolders(owner)).entries;
  const usedSources=new Set(clips.map(clip=>clip.sourceId));
  const indexes=new Map();
  await Promise.all(entries.filter(entry=>entry.kind==='directory'&&usedSources.has(entry.id)).map(async entry=>{
    try{
      const handle=await entry.handle.getFileHandle('.lockinlah-scene-index.json');
      const file=await handle.getFile();
      if(file.size>4_000_000)return;
      const index=JSON.parse(await file.text());
      if(index?.version===1&&index.files&&typeof index.files==='object'&&!Array.isArray(index.files))
        indexes.set(entry.id,{root:entry.name,files:index.files});
    }catch{}
  }));
  signal.throwIfAborted();
  if(!indexes.size)throw new Error('Scan these videos in Smart Watch Folder on your laptop, then try again.');
  return {folders:indexes};
}
function watchIndexedMoments(clip,indexes){
  if(indexes?.browser)return indexes.browser.get(watchSceneClipId(clip))||[];
  const index=indexes?.folders?.get(clip.sourceId);
  if(!index||!clip.watchFolder)return [];
  const path=clip.watchFolder.slice(index.root.length+1);
  const key=path?path+'/'+clip.file.name:clip.file.name;
  if(!Object.hasOwn(index.files,key))return [];
  const row=index.files[key];
  return row?.size===clip.file.size&&row.modified===clip.file.lastModified&&Array.isArray(row.moments)
    ?row.moments.slice(0,24).filter(t=>Number.isFinite(t)&&t>=0):[];
}
async function buildBonusRounds(clips,signal,settings,owner){
  const distinct=uniqueBonusVideos(settings?shuffle(clips):sortBonusSources(clips.map(clip=>({...clip,name:clip.title}))));
  if(settings){
    const {clipSeconds,duration:total,intro,outro}=settings;
    const count=Math.ceil(total/clipSeconds),fullCount=count-1,lastLength=total-fullCount*clipSeconds;
    const rounds=[];
    let lastCandidate=null,usedMark=false;
    const marks=settings.preferMarked?readWatchMoments(owner):new Map();
    if(settings.preferMarked&&!marks.size)throw new Error('No saved moments are available. Reconnect and try Auto-pick scenes.');
    const indexes=settings.preferIndexed?await readWatchSceneIndexes(distinct,owner,signal):null;
    const candidates=marks.size?await Promise.all(distinct.map(async clip=>({clip,mark:marks.get(await watchMomentId(clip))})))
      :distinct.map(clip=>({clip,moments:watchIndexedMoments(clip,indexes)}));
    if(marks.size||indexes)candidates.sort((a,b)=>
      Number(b.mark!==undefined||!!b.moments?.length)-Number(a.mark!==undefined||!!a.moments?.length));
    const excerpt=(clip,available,length,mark)=>{
      if(mark!==undefined)usedMark=true;
      const start=mark===undefined?intro+Math.floor(Math.random()*(available-length)*1000)/1000:
        Math.max(intro,Math.min(mark-length/2,intro+available-length));
      return {...clip,clipStart:start,clipLength:length};
    };
    for(let i=0;i<candidates.length&&!signal.aborted;){
      const batch=candidates.slice(i,i+4);
      i+=batch.length;
      const group=await Promise.all(batch.map(async ({clip,mark,moments})=>{
        const duration=await bonusVideoDuration(clip,signal);
        return {clip,mark:mark??moments?.find(t=>t>=intro&&t<=duration-outro),hasMoments:!!moments?.length,available:duration-intro-outro};
      }));
      for(const {clip,mark,hasMoments,available} of group){
        if((mark===undefined&&hasMoments)||(mark!==undefined&&(mark<intro||mark>intro+available))){
          candidates.push({clip});continue;
        }
        if(rounds.length<fullCount&&available>=clipSeconds){
          rounds.push(excerpt(clip,available,clipSeconds,mark));
        }else if(!lastCandidate&&available>=lastLength){
          lastCandidate=excerpt(clip,available,lastLength,mark);
        }
        if(rounds.length===fullCount&&lastCandidate){
          if(settings.preferMarked&&!usedMark)throw new Error('No marked moments fit the selected videos and trim settings.');
          return [...rounds,lastCandidate];
        }
      }
    }
    if(signal.aborted)return [];
    throw new Error('The available video length changed. Check the limit under Total video.');
  }
  return shuffle(distinct).map(clip=>({...clip,clipStart:0,clipLength:0}));
}
async function startBonusQuiz(reuseSettings=null){
  const owner=bonusQuizOwner();
  if(!owner||bonusQuiz.pending)return;
  const {mode}=bonusQuiz;
  const settings=mode==='compile'?(reuseSettings??readCompilationSettings(app.querySelector('#bonus-quiz'),true)):null;
  if(mode==='compile'&&!settings)return;
  if(settings)ls.set(COMPILATION_SETTINGS_KEY,settings);
  clearRestrictedAnimeRun(bonusQuiz);
  const request=new AbortController();
  bonusQuiz.pending=request;
  restrictedAnimePage();
  try{
    const saved=(await bonusClipStorage('readonly',store=>store.index('owner').getAll(owner))).filter(clip=>clip.video&&!clip.libraryCompilation);
    const library=await loadBonusFolders(owner);
    const folders=library.entries.filter(entry=>!library.excluded.has(entry.id));
    await readWatchSources(folders);
    const clips=(library.excluded.has('saved-copies')?[]:saved).concat(folders.flatMap(entry=>selectedWatchClips(library,entry)));
    if(request.signal.aborted||owner!==bonusQuizOwner())return;
    if(!clips.length)throw new Error(folders.find(entry=>entry.message)?.message||'No videos in the selected sources.');
    const rounds=await buildBonusRounds(clips,request.signal,settings,owner);
    if(request.signal.aborted||owner!==bonusQuizOwner())return;
    const interchangeable=settings?rounds.filter(clip=>clip.clipLength===rounds[0].clipLength).length:0;
    if(!settings?.preferMarked&&!settings?.preferIndexed&&interchangeable>1&&(rounds[0].key||rounds[0].id)===bonusQuiz.lastStart){
      const next=1+Math.floor(Math.random()*(interchangeable-1));
      [rounds[0],rounds[next]]=[rounds[next],rounds[0]];
    }
    bonusQuiz.lastStart=rounds[0].key||rounds[0].id;
    let duration=0;
    for(const clip of rounds){clip.offset=duration;duration+=clip.clipLength}
    bonusQuiz.run={bonusOwner:owner,rounds,index:0,compilation:!!settings,settings,duration,watchSources:clips};
  }catch(error){
    if(!request.signal.aborted&&owner===bonusQuizOwner())bonusQuiz.error=error.message||'Could not load the saved clips.';
  }finally{
    if(bonusQuiz.pending===request){
      bonusQuiz.pending=null;
      if(VIEW==='bonus-quiz')restrictedAnimePage();
    }
  }
}
