function waitForBonusMedia(media,event,signal){
  return new Promise((resolve,reject)=>{
    const listeners=new AbortController();
    function finish(error){
      signal.removeEventListener('abort',abort);
      listeners.abort();
      if(error)reject(error);else resolve();
    }
    const abort=()=>finish(signal.reason);
    if(signal.aborted){abort();return}
    signal.addEventListener('abort',abort,{once:true});
    media.addEventListener(event,()=>finish(),{signal:listeners.signal});
    media.addEventListener('error',()=>finish(new Error('Could not read this video.')),{signal:listeners.signal});
  });
}
function fileNotice(title){
  let stack=document.getElementById('file-notices');
  if(!stack){
    stack=document.createElement('div');stack.id='file-notices';stack.className='file-notices';
    document.body.appendChild(stack);
  }
  for(const settled of stack.querySelectorAll('.file-notice[data-finished]:not([data-keep])'))settled.remove();
  const element=document.createElement('aside');
  element.className='file-notice';element.setAttribute('aria-label',title);
  element.innerHTML='<div><strong></strong><small role="status"></small></div><button type="button" class="chip" hidden></button>';
  element.querySelector('strong').textContent=title;
  const status=element.querySelector('small'),button=element.querySelector('button');
  const update=(message,action,label='Cancel import')=>{
    if(status.textContent!==message)status.textContent=message;
    button.hidden=!action;
    if(action&&button.textContent!==label)button.textContent=label;
    button.onclick=action||null;
  };
  let timer=0;
  const finish=(message,onDismiss)=>{
    if(timer){clearTimeout(timer);timer=0}
    if(!element.hasAttribute('data-finished'))for(const old of stack.querySelectorAll('.file-notice[data-finished]:not([hidden])')){
      if(old!==element&&!old.hasAttribute('data-keep'))old.remove();
    }
    element.dataset.finished='';
    if(onDismiss)element.dataset.keep='';
    const close=()=>{if(timer){clearTimeout(timer);timer=0}element.remove();onDismiss?.()};
    update(message,close,'Dismiss');
    if(!onDismiss)timer=setTimeout(close,5000);
  };
  stack.appendChild(element);
  return {element,update,finish};
}
function fileResult(title,message){fileNotice(title).finish(message)}
function renderBonusExport(){
  if(bonusExport&&bonusExport.owner!==SY.user?.uid){
    bonusExport.controller?.abort();
    bonusExport.notice?.element.remove();
    bonusExport=null;
  }
  const job=bonusExport,running=!!job?.controller;
  const inline=VIEW==='bonus-quiz'&&bonusQuiz.run?.compilation&&app.querySelector('#bonus-compile-export');
  const sameRun=!!job&&!!inline&&bonusQuiz.run.exportKey===job.key;
  if(inline){
    app.querySelector('[data-a="restricted-anime-compilation-download"]').disabled=running;
    inline.querySelector('#bonus-export-quality').disabled=running;
    const fallback=inline.querySelector('[data-a="restricted-anime-compilation-realtime"]');
    fallback.hidden=!sameRun||!job.fallback;
    fallback.disabled=running;
    inline.querySelector('[data-a="restricted-anime-compilation-cancel"]').hidden=!sameRun||!running;
    const status=app.querySelector('#bonus-compile-export-status');
    const message=sameRun?job.message:'';
    if(status&&status.textContent!==message)status.textContent=message;
    const bar=app.querySelector('#bonus-export-bar');
    if(bar){bar.hidden=!sameRun||!running;bar.value=job?.part||0}
  }
  if(!job)return;
  if(sameRun){
    if(job.notice)job.notice.element.hidden=true;
    return;
  }
  const notice=job.notice??=fileNotice('Video export');
  notice.element.hidden=false;
  if(running)notice.update(job.message,()=>job.controller?.abort(),'Cancel export');
  else notice.finish(job.message,()=>{if(bonusExport===job)bonusExport=null});
}
function guardWatchDownload(event){
  if(!bonusExport?.controller)return;
  event.preventDefault();event.returnValue='';
}
function beginBonusExport(run,message,fallback=false){
  if(bonusExport?.controller)return null;
  bonusExport?.notice?.element.remove();
  const job={key:run.exportKey??=Symbol(),owner:run.bonusOwner,controller:new AbortController(),message,fallback};
  window.addEventListener('beforeunload',guardWatchDownload);
  bonusExport=job;renderBonusExport();
  return job;
}
function setBonusExportMessage(job,message){
  if(job.message===message)return;
  job.message=message;
  if(bonusExport===job)renderBonusExport();
}
function finishBonusExport(job){
  job.controller=null;
  if(!bonusExport?.controller)window.removeEventListener('beforeunload',guardWatchDownload);
  if(bonusExport===job)renderBonusExport();
}
const exportSize=n=>n<1e6?Math.max(1,Math.round(n/1e3))+' KB':n<1e9?(n/1e6).toFixed(n<1e7?1:0)+' MB':(n/1e9).toFixed(1)+' GB';
const exportRule=quality=>{const preset=BONUS_EXPORT_QUALITIES[quality];return preset?.width?{kind:'size',width:preset.width,height:preset.height,bitrate:preset.bitrate}:{kind:'detail',rich:quality==='copy'}};
/* the size to expect, under the quality choice */
let exportGuess=null;
function showExportGuess(){
  exportGuess?.terminate();exportGuess=null;
  const run=bonusQuiz.run,select=app.querySelector('#bonus-export-quality'),line=app.querySelector('#bonus-export-guess');
  if(!line)return;
  line.textContent='';
  if(!run?.compilation||!('VideoEncoder' in window))return;
  const worker=exportGuess=new Worker('./frontend/js/video-fit-worker.js?v=1',{type:'module'}),quality=select.value;
  const end=()=>{clearTimeout(timer);worker.terminate();if(exportGuess===worker)exportGuess=null},timer=setTimeout(end,15000);
  worker.onerror=end;
  worker.onmessage=({data})=>{
    if(data.type!=='guess')return;
    end();
    if(!data.before||!line.isConnected)return;
    line.textContent=quality==='copy'?`About ${exportSize(data.before)}`:`About ${exportSize(data.after)}, from about ${exportSize(data.before)}`;
  };
  worker.postMessage({cmd:'guess',clips:run.rounds.map(({file,clipStart,clipLength})=>({file,clipStart,clipLength})),rule:exportRule(quality)});
}
document.addEventListener('change',event=>{if(event.target.id==='bonus-export-quality')showExportGuess()});
async function downloadCompilation(run){
  const job=beginBonusExport(run,'Loading the video encoder…');
  if(!job)return;
  const {controller}=job,signal=controller.signal;
  const message=text=>setBonusExportMessage(job,text);
  const quality=app.querySelector('#bonus-export-quality')?.value||'copy';ls.set('rq-export-quality',quality);
  const clips=run.rounds.map(({file,clipStart,clipLength})=>({file,clipStart,clipLength}));
  const canFit='VideoEncoder' in window&&!!navigator.storage?.getDirectory;
  let worker,began=0,started=0,timer=0,step='',operation=quality==='copy'?'Cutting':'Encoding',awake=null;
  const leftText=sec=>sec==null?'':sec<60?' · under a minute left':` · about ${Math.round(sec/60)} min left`;
  const show=(f,sec)=>{job.part=f;message(`${step} (${Math.round(f*100)}%)`+leftText(sec!==undefined?sec:started&&f>.02?(Date.now()-started)/1000*(1-f)/f:null))};
  /* one worker at a time. It must start within 90 seconds, and the fast one must keep sending news */
  const work=(file,data,options)=>new Promise((resolve,reject)=>{
    const late=(ms,text)=>{clearTimeout(timer);timer=ms?setTimeout(()=>reject(new Error(text)),ms):0};
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
    worker?.terminate();worker=new Worker(file,options);started=0;late(90000,'The video encoder took too long to load.');
    worker.onerror=()=>reject(new Error('The video encoder could not start.'));
    worker.onmessage=({data})=>{
      late(options?30000:0,'The fast encoder stopped.');
      if(data.type==='ready'){started=Date.now();began||=started;message('Preparing clips…')}
      else if(data.type==='step'){step=data.text;show(data.part,data.left)}
      else if(data.type==='fallback'){if(canFit&&quality==='copy')return reject(new Error('mixed'));operation='Encoding';message(data.reason==='trim'?'Encoding to preserve the selected clip lengths…':`Mixed video formats. Encoding at ${data.width} × ${data.height}…`)}
      else if(data.type==='audio'){operation='Matching audio for';message('Keeping the original video and matching audio…')}
      else if(data.type==='progress'){step=`${operation} clip ${data.index} of ${data.count}`;show(data.value)}
      else if(data.type==='fraction')show(data.value);
      else if(data.type==='combine')message('Joining clips into one MP4…');
      else if(data.type==='result')resolve({...data.result,file:data.result.made,sourceBytes:data.result.before});
      else if(data.type==='complete')resolve(data);
      else if(data.type==='error'||data.type==='failed')reject(new Error(data.message));
    };
    worker.postMessage(data);
  });
  const fit=()=>work('./frontend/js/video-fit-worker.js?v=1',{cmd:'fit',name:'export-compilation',clips,rule:exportRule(quality)},{type:'module'});
  const slow=()=>work('./frontend/js/compilation-export-worker.js?v=8',{quality,clips});
  try{
    navigator.wakeLock?.request('screen').then(lock=>{awake=lock;if(!job.controller)lock.release()},()=>{});
    let made=null;
    /* the device's own encoder is many times faster; the older way stays as the backup */
    if(canFit&&quality!=='copy')try{made=await fit()}catch(error){signal.throwIfAborted();console.warn('Fast video encoder:',error.message);message('Trying the slower way…')}
    if(!made)try{made=await slow()}catch(error){signal.throwIfAborted();if(error.message!=='mixed')throw error;message('These clips do not fit together as they are. Making a new video…');made=await fit()}
    const {bytes,file,width,height,sourceBytes}=made,length=file?.size||bytes?.length;
    signal.throwIfAborted();
    if(!length)throw new Error('The video encoder returned an empty file.');
    saveFile('lockinlah-compilation.mp4',file||bytes,'video/mp4',null);
    if(file)setTimeout(()=>{if(!bonusExport?.controller)navigator.storage.getDirectory().then(d=>d.removeEntry('export-compilation')).catch(()=>{})},600000); // after the download has finished
    const size=(width&&height?` · ${width} × ${height}`:'')+' · '+exportSize(length)+(sourceBytes?`, was about ${exportSize(sourceBytes)}`:'')+(sourceBytes&&quality!=='copy'&&length<sourceBytes*.97?` (${Math.round((1-length/sourceBytes)*100)}% smaller)`:'');
    message(`MP4 ready in ${Math.max(1,Math.round((Date.now()-(began||Date.now()))/1000))} s${size}. Check your downloads.`);
  }catch(error){
    const cancelled=error.name==='AbortError';
    job.fallback=!cancelled;
    message(cancelled?'Export cancelled.':`Could not make the video: ${error.message||'unknown problem'} Try again, or choose Export in real time.`);
  }finally{
    clearTimeout(timer);worker?.terminate();job.part=null;awake?.release?.();
    finishBonusExport(job);
  }
}
async function recordCompilation(run){
  if(bonusExport?.controller)return;
  const canvas=document.createElement('canvas'),Audio=window.AudioContext||window.webkitAudioContext;
  const types=['video/mp4;codecs=avc1,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm'];
  const type=types.find(value=>window.MediaRecorder?.isTypeSupported(value));
  const job=beginBonusExport(run,'Preparing the download… Keep this tab open.',true);
  if(!job)return;
  const {controller}=job,signal=controller.signal;
  const message=text=>setBonusExportMessage(job,text);
  if(!type||!canvas.captureStream||!Audio){
    message('Video export is unavailable in this browser. Try Chrome or Edge.');
    finishBonusExport(job);
    return;
  }

  const media=document.createElement('video');
  media.playsInline=true;media.preload='auto';
  const quality=app.querySelector('#bonus-export-quality')?.value||'copy';
  const output=Object.hasOwn(BONUS_EXPORT_QUALITIES,quality)&&BONUS_EXPORT_QUALITIES[quality].width
    ?BONUS_EXPORT_QUALITIES[quality]:BONUS_EXPORT_QUALITIES.high;
  canvas.width=output.width;canvas.height=output.height;
  const context=canvas.getContext('2d'),parts=[];
  let audio,stream,recorder,url;
  const releaseMedia=()=>{
    media.pause();media.removeAttribute('src');media.load();
    if(url){URL.revokeObjectURL(url);url=null}
  };
  try{
    audio=new Audio();
    const destination=audio.createMediaStreamDestination();
    audio.createMediaElementSource(media).connect(destination);
    await audio.resume();
    signal.throwIfAborted();
    if(audio.state!=='running')throw new Error('Audio export could not start. Try Download video again.');
    stream=canvas.captureStream(30);
    destination.stream.getAudioTracks().forEach(track=>stream.addTrack(track));
    recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:output.bitrate,audioBitsPerSecond:quality==='fullhd'||quality==='compress'?192000:128000});
    recorder.ondataavailable=event=>{if(event.data.size)parts.push(event.data)};
    recorder.onerror=()=>controller.abort(new Error('This browser could not encode the compilation.'));
    const complete=new Promise(resolve=>recorder.addEventListener('stop',resolve,{once:true}));
    const draw=()=>{
      const scale=Math.min(canvas.width/media.videoWidth,canvas.height/media.videoHeight);
      const width=media.videoWidth*scale,height=media.videoHeight*scale;
      context.fillStyle='#000';context.fillRect(0,0,canvas.width,canvas.height);
      context.drawImage(media,(canvas.width-width)/2,(canvas.height-height)/2,width,height);
    };
    for(const [index,clip] of run.rounds.entries()){
      const load=AbortSignal.any([signal,AbortSignal.timeout(15000)]);
      const loaded=waitForBonusMedia(media,'loadeddata',load);
      url=URL.createObjectURL(clip.file);media.src=url;
      await loaded;
      if(quality==='compress'&&index===0){canvas.width=Math.max(2,Math.ceil(media.videoWidth/2)*2);canvas.height=Math.max(2,Math.ceil(media.videoHeight/2)*2)}
      if(Math.abs(media.currentTime-clip.clipStart)>.001){
        const seeked=waitForBonusMedia(media,'seeked',load);
        media.currentTime=clip.clipStart;
        await seeked;
      }
      signal.throwIfAborted();
      draw();
      message(`Exporting clip ${index+1} of ${run.rounds.length}. Keep this tab open.`);
      if(index===0)recorder.start(1000);
      else recorder.resume();
      await media.play();
      const playing=AbortSignal.any([signal,AbortSignal.timeout((clip.clipLength+20)*1000)]);
      await new Promise((resolve,reject)=>{
        const end=clip.clipStart+clip.clipLength;
        const finish=()=>{
          clearInterval(timer);
          playing.removeEventListener('abort',abort);
          if(playing.aborted)reject(playing.reason);else resolve();
        };
        const abort=()=>finish();
        const timer=setInterval(()=>{
          if(media.readyState>=2)draw();
          if(media.error){controller.abort(new Error('A source video could not be read.'));return}
          if(media.ended||media.currentTime>=end-.01)finish();
        },25);
        playing.addEventListener('abort',abort,{once:true});
        if(playing.aborted)finish();
      });
      if(index+1<run.rounds.length)recorder.pause();
      else recorder.stop();
      releaseMedia();
    }
    await complete;
    signal.throwIfAborted();
    const file=new Blob(parts,{type:recorder.mimeType});
    if(!file.size)throw new Error('This browser returned an empty recording.');
    const extension=type.startsWith('video/mp4')?'mp4':'webm';
    saveFile('lockinlah-compilation.'+extension,file,file.type,null);
    job.fallback=false;
    message('Video ready. Check your downloads.');
  }catch(error){
    message(error.name==='AbortError'?'Export cancelled.':error.name==='TimeoutError'
      ?'A clip took too long to load or play. Try the export again.':error.message||'Could not export the compilation.');
  }finally{
    releaseMedia();
    if(recorder&&recorder.state!=='inactive')recorder.stop();
    stream?.getTracks().forEach(track=>track.stop());
    audio?.close().catch(()=>{});
    finishBonusExport(job);
  }
}
/* general-audience MyAnimeList genres for one-tap start */
const UQ_GENRES=[[1,'Action'],[2,'Adventure'],[4,'Comedy'],[8,'Drama'],[10,'Fantasy'],[7,'Mystery'],[22,'Romance'],[24,'Sci-Fi'],[36,'Slice of Life'],[30,'Sports']];
let awSavedThumbnailObserver;
function awRenderSavedCompilations(owner){
  const panel=document.getElementById('aw-saved-compilations');
  if(!panel||owner!==bonusQuizOwner())return;
  awSavedThumbnailObserver?.disconnect();
  const rows=readWatchSaved(owner);
  panel.innerHTML=`<div class="mg-sec-h"><h3>Saved compilations</h3></div>
    <p class="mut">Saved compilations sync to your account. To play files stored on another device, connect to that device with Live Watch.</p>
    <div class="row watch-saved-actions">
      ${rows.length?'<button type="button" class="chip" id="aw-share-saved">Share saved compilations</button>':''}
      <button type="button" class="chip" id="aw-connect-saved">Connect to another device</button>
    </div>
    ${rows.length?`<ul class="watch-saved-list">${rows.map((row,index)=>{
      const thumbnail=watchSavedThumbnail(owner,row);
      return `<li><div class="watch-saved-preview"><span class="watch-saved-thumb" aria-hidden="true"${thumbnail?'':` data-watch-thumbnail="${index}"`}>
      ${thumbnail?`<img src="${esc(thumbnail)}" alt="">`:MUSIC_IC.play}</span><div><b>Compilation · ${musicTime(row.duration)}</b>
      <div class="mut">${esc(new Date(row.at).toLocaleString())}</div></div></div><div class="row">
      <button type="button" class="btn" data-watch-open="${index}">Rewatch</button>
      <button type="button" class="chip" data-watch-remove="${index}">Remove</button></div></li>`;
    }).join('')}</ul>`:
      `<p class="mut">${watchSavedSync?.loading?'Loading saved compilations…':'Save a compilation from the player to rewatch it here.'}</p>`}
    <p class="mut" role="status" id="watch-saved-status">${esc(bonusQuiz.error||(watchSavedSync?.failed?'Could not sync saved compilations. Check your connection and reopen Folder.':''))}</p>`;
  awSavedThumbnailObserver=awBindSavedThumbnails(panel,owner,rows);
  document.getElementById('aw-connect-saved').onclick=()=>watchLiveJoin('',true);
  const share=document.getElementById('aw-share-saved');
  if(share)share.onclick=()=>void shareSavedWatch(owner,rows,share);
  for(const button of app.querySelectorAll('[data-watch-open]'))button.onclick=()=>void openSavedWatch(owner,rows[button.dataset.watchOpen]);
  for(const button of app.querySelectorAll('[data-watch-remove]'))button.onclick=()=>{
    try{
      const index=Number(button.dataset.watchRemove);
      writeWatchSaved(owner,rows.filter((_,i)=>i!==index),rows);
      ls.del(watchSavedThumbnailKey(owner,rows[index]));
      if(rows[index].library)void removeLibraryCompilationFiles(owner,rows[index].clips).catch(()=>{});
      awRenderSavedCompilations(owner);
    }
    catch{app.querySelector('#watch-saved-status').textContent='Could not remove this compilation.'}
  };
}
