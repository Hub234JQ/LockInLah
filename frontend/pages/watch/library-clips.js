function awLibraryCompilationRows(favorites,folders,folder){
  favorites=favorites.filter(row=>!awFrameLink(awWebUrl(row.url)));
  if(AW.smartLibrarySelMode){
    return awVisibleLibraryRows(favorites,folder).filter(row=>AW.smartLibrarySel?.has(row.url));
  }
  const scope=folder?awFolderDescendants(folders,folder):new Set(['',...favorites.map(row=>row.folder||'')]);
  return awVisibleLibraryRows(favorites,folder,scope);
}
function awLibraryQualityRank(height){
  return height<=720?720-height:1000+height;
}
async function awReadLibraryStreamClip(row,seconds,limit,signal){
  const {stream}=await awReadHentaiCityPlayer(row.url,true);
  const variants=await awFindHentaiCityDownloads(stream.href,signal);
  const url=variants.sort((a,b)=>awLibraryQualityRank(a.height)-awLibraryQualityRank(b.height))[0]?.url||stream.href;
  const playlist=await awReadHentaiCityPlaylist(url,signal);
  const urls=awHentaiCitySegments(playlist,url);
  let offset=0,nextLength=0;
  const segments=[];
  for(const line of playlist){
    if(line.startsWith('#EXTINF:'))nextLength=Number(line.slice(8).split(',')[0]);
    if(line&&!line.startsWith('#')){
      if(!Number.isFinite(nextLength)||nextLength<=0)throw new Error('The playlist is missing clip durations.');
      segments.push({url:urls[segments.length],start:offset});
      offset+=nextLength;
      nextLength=0;
    }
  }
  const start=Math.max(0,offset-seconds)*Math.random();
  const first=Math.max(0,segments.findLastIndex(segment=>segment.start<=start));
  const selected=segments.slice(first).filter(segment=>segment.start<start+seconds+1);
  const Muxer=await awLoadMp4Muxer();
  signal.throwIfAborted();
  if(!Muxer)throw new Error('The MP4 converter could not load.');
  const muxer=new Muxer({remux:true}),output=[];
  let clipDuration=0;
  muxer.on('data',segment=>{
    if(!output.length)output.push(segment.initSegment);
    output.push(segment.data);
  });
  muxer.on('videoSegmentTimingInfo',timing=>{
    clipDuration+=(timing.end.dts-timing.start.dts)/90000;
  });
  const download=new AbortController();
  const segmentSignal=AbortSignal.any([signal,download.signal]);
  const tooLarge='This clip is too large to prepare in the browser.';
  try{
    for(let index=0;index<selected.length;index+=3){
      const groups=await Promise.all(selected.slice(index,index+3).map(async segment=>{
        const response=await awFetchHentaiCitySegment(segment.url,segmentSignal);
        return awReadLimited(response,limit,tooLarge);
      }));
      for(const chunks of groups)for(const chunk of chunks){
        limit-=chunk.byteLength;
        if(limit<0)throw new Error(tooLarge);
        muxer.push(chunk);
      }
    }
    muxer.flush();
    if(!output.length)throw new Error('This stream could not supply an MP4 clip.');
    return {file:new File(output,'library-clip.mp4',{type:'video/mp4'}),start:start-segments[first].start,clipDuration};
  }finally{
    download.abort();
    muxer.dispose();
  }
}
async function awReadLibraryClipInBrowser(row,seconds,limit,signal){
  let file,start,clipDuration;
  if(awCloudVideoUrl(row.url)){
    const url=await awReadCloudVideo(row.url,signal);
    const response=await awBrowserResponse(url,signal);
    file=new File(await awReadLimited(response,limit,'This video is too large to prepare in the browser.'),'provider-video.mp4',{type:'video/mp4'});
  }else if(row.url.startsWith(AW_EPORNER)){
    const page=awOfficialEmbed(awWebUrl(row.url))?.watch||row.url;
    const {files}=await awFindBrowserVideos(page,signal);
    const source=files.filter(file=>file.size<=limit&&/\.(mp4|webm)$/i.test(file.filename))
      .sort((a,b)=>(a.size||Infinity)-(b.size||Infinity))[0];
    if(!source)throw new Error('The source did not offer a readable video within the size limit.');
    const response=await awBrowserResponse(source.url,signal);
    file=new File(await awReadLimited(response,limit,'This video is too large to prepare in the browser.'),
      source.filename,{type:source.filename.toLowerCase().endsWith('.webm')?'video/webm':'video/mp4'});
  }else{
    ({file,start,clipDuration}=await awReadLibraryStreamClip(row,seconds,limit,signal));
  }
  return {file,start,clipDuration};
}
async function awReadHostedLibraryClip(row,seconds,limit,signal,config){
  const url=awOfficialEmbed(awWebUrl(row.url))?.watch||row.url;
  const response=await fetch(config.endpoint+'/library-clip',{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+config.token},
    body:JSON.stringify({url,seconds}),credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal
  });
  if(!response.ok){
    const result=await response.json().catch(()=>null);
    const error=new Error(typeof result?.error==='string'?result.error:'The hosted service could not prepare a clip.');
    error.status=response.status;error.hosted=true;
    if(/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(result?.blockedHost||''))error.blockedHost=result.blockedHost;
    throw error;
  }
  if(awResponseType(response)!=='video/mp4'){
    await response.body?.cancel();
    throw new Error('The hosted service returned an invalid clip.');
  }
  const data=await awReadLimited(response,limit,'The hosted clip exceeded the size limit.');
  return {file:new File(data,'hosted-clip.mp4',{type:'video/mp4'}),start:0};
}
async function awPrepareLibraryClip(row,seconds,limit,signal,config){
  let result,hostError;
  if(config&&!awCloudVideoUrl(row.url)){
    for(let attempt=0;attempt<2;attempt++){
      try{result=await awReadHostedLibraryClip(row,seconds,limit,signal,config);break}
      catch(error){
        signal.throwIfAborted();
        if(error.hosted&&error.status!==404)hostError=error;
        if(attempt||![429,502,503,504].includes(error.status))break;
        await new Promise(resolve=>setTimeout(resolve,500));
        signal.throwIfAborted();
      }
    }
  }
  if(!result){
    try{result=await awReadLibraryClipInBrowser(row,seconds,limit,signal)}
    catch(error){throw hostError||error}
  }
  let {file,start,clipDuration}=result;
  const metadata=await bonusClipHasVideo(file,signal);
  const duration=metadata?.duration||clipDuration;
  if(!Number.isFinite(duration)||duration<=0)throw new Error('The browser could not read the clip duration.');
  const clipLength=Math.min(seconds,Math.floor(duration));
  if(!clipLength)throw new Error('The source did not supply a full second of video.');
  file=new File([file],`Clip ${crypto.randomUUID()}.${file.type==='video/webm'?'webm':'mp4'}`,{type:file.type});
  const clipStart=start===undefined?Math.random()*(duration-clipLength):Math.min(start,duration-clipLength);
  return {id:row.url,title:row.title,file,video:true,clipStart,clipLength};
}
function awLibraryClipFailure(error){
  if(error.name==='TimeoutError')return 'the request timed out';
  if(error.hosted&&error.status===403)return 'the hosted connection rejected the access key';
  if(error.hosted&&error.status===429)return 'the hosted service was busy';
  if(error.blockedHost)return `the hosted allowlist is missing ${error.blockedHost}`;
  if(/hosted downloader is unavailable for this source/i.test(error.message))return 'the source host is missing from the hosted allowlist';
  const denied=/HTTP (401|403|451|472)\b/.exec(error.message);
  if(denied||[401,403,451,472].includes(error.status))return denied?`the source denied access (HTTP ${denied[1]})`:'the source denied access';
  if(/too large|size limit|media limit/i.test(error.message))return 'the clip exceeded the size limit';
  if(error instanceof TypeError||/could not read this link in the browser/i.test(error.message))return 'the source blocked browser access';
  if(error.hosted&&error.status===422)return error.message.replace(/[.!]$/,'').slice(0,140).toLowerCase();
  return 'the source didn’t provide a readable clip';
}
function awOpenLibraryCompilation(previous){
  const owner=bonusQuizOwner();
  const rows=previous?.rows||awLibraryCompilationRows(awFavorites(),awLibraryTree(),AW.smartLibraryFolder);
  if(!owner||!rows.length)return;
  const maxPicks=Math.min(5,rows.length);
  const maxSeconds=300;
  const defaultSeconds=previous?.seconds||maxSeconds;
  const defaultDuration=Math.min(previous?.duration||1200,defaultSeconds*maxPicks);
  closeModal();
  const dialog=document.createElement('dialog'),controller=new AbortController();
  MODAL=dialog;
  dialog.className='privacy-dialog aw-library-compilation-dialog';
  dialog.setAttribute('aria-labelledby','aw-library-compilation-title');
  dialog.innerHTML=`<header class="privacy-dialog-head"><h2 id="aw-library-compilation-title">Compilation length</h2></header>
    <form class="privacy-dialog-body">
      <div class="compilation-settings" role="group" aria-labelledby="aw-library-compilation-title">
        <label class="field">Total length<span class="unit-input"><input name="minutes" type="number" inputmode="decimal"
          min="0.08" step="any" value="${Number((defaultDuration/60).toFixed(2))}" aria-describedby="aw-library-compile-limit" required><span>min</span></span></label>
        <label class="field">Clip length<span class="unit-input"><input name="seconds" type="number" inputmode="numeric"
          min="5" max="${maxSeconds}" value="${defaultSeconds}" aria-describedby="aw-library-compile-limit" required><span>sec</span></span></label>
      </div>
      <div class="row"><span class="mut" id="aw-library-compile-limit"></span><button type="button" class="chip" data-max>Max</button></div>
      <p class="mut" role="status" hidden></p>
      <div class="row"><button type="button" class="chip">Cancel</button><button type="submit" class="btn">Generate compilation</button></div>
    </form>`;
  const form=dialog.querySelector('form'),status=form.querySelector('[role="status"]');
  const generate=form.querySelector('[type="submit"]');
  const {minutes,seconds:clipLength}=form.elements;
  const hint=form.querySelector('#aw-library-compile-limit');
  const show=message=>{status.hidden=false;status.textContent=message};
  const maxButton=form.querySelector("[data-max]");
  const updateLimit=()=>{
    const seconds=clipLength.valueAsNumber;
    const duration=Math.round(minutes.valueAsNumber*60);
    maxButton.disabled=!clipLength.validity.valid;
    if(maxButton.disabled){hint.textContent='Choose 5 to 300 seconds per clip.';return}
    const maximum=maxPicks*seconds;
    const picks=Math.min(maxPicks,Math.ceil(duration/seconds));
    minutes.setCustomValidity(duration>maximum?'Shorten the total length or increase the clip length.':'');
    hint.textContent=`Maximum ${musicTime(maximum)} from ${maxPicks} random ${maxPicks===1?'video':'videos'}.`+
      (picks>0&&picks<maxPicks?` This run picks ${picks}.`:'');
  };
  maxButton.onclick=()=>{
    minutes.value=Number((maxPicks*clipLength.valueAsNumber/60).toFixed(2));
    updateLimit();
  };
  form.oninput=updateLimit;
  updateLimit();
  form.querySelector('button.chip:not([data-max])').onclick=closeModal;
  dialog.addEventListener('close',()=>{
    controller.abort();
    if(MODAL===dialog)MODAL=null;
    dialog.remove();
  });
  form.onsubmit=async event=>{
    event.preventDefault();
    maxButton.disabled=generate.disabled=minutes.disabled=clipLength.disabled=true;
    const seconds=clipLength.valueAsNumber,target=Math.round(minutes.valueAsNumber*60);
    const picks=Math.min(maxPicks,Math.ceil(target/seconds));
    const candidates=shuffle(rows.slice()).slice(0,picks);
    const rounds=[],failures=new Map();
    const deadline=AbortSignal.timeout(seconds>30?900000:210000);
    const active=()=>dialog.open&&!controller.signal.aborted&&owner===bonusQuizOwner()&&VIEW==='bonus-quiz';
    const configured=await awHostedConfigReady().catch(()=>null);
    let config=null,duration=0,checked=0;
    if(configured&&active()){
      show('Checking the hosted downloader…');
      try{
        const health=await awBrowserResponse(configured.endpoint+'/health',
          AbortSignal.any([controller.signal,AbortSignal.timeout(12000)]));
        const info=await health.json();
        if(info.libraryClips===true&&seconds<=(info.libraryClipMaxSeconds||30))config=configured;
      }catch{}
    }
    const batchSize=seconds>30?1:2;
    for(let index=0;active()&&index<candidates.length&&!deadline.aborted;index+=batchSize){
      const batch=candidates.slice(index,index+batchSize);
      show(`Preparing ${picks} random ${picks===1?'video':'videos'}… ${checked} checked · ${rounds.length} clips ready.`);
      const results=await Promise.allSettled(batch.map((row,offset)=>{
        const wanted=Math.max(5,Math.min(seconds,target-duration-offset*seconds));
        const signal=AbortSignal.any([controller.signal,deadline,AbortSignal.timeout(seconds>30?170000:config?65000:35000)]);
        return awPrepareLibraryClip(row,wanted,(seconds>30?128:24)*1024*1024,signal,config);
      }));
      if(!active())return;
      results.forEach((result,offset)=>{
        checked++;
        if(result.status==='fulfilled'){
          const clip=result.value,clipLength=Math.min(clip.clipLength,target-duration);
          if(clipLength>0){
            rounds.push({...clip,clipLength,offset:duration});
            duration+=clipLength;
          }
          return;
        }
        const provider=batch[offset].url.startsWith(AW_EPORNER)?'p1':'ggg1';
        const reason=provider+' · '+awLibraryClipFailure(result.reason);
        failures.set(reason,(failures.get(reason)||0)+1);
      });
    }
    if(!active())return;
    const details=[...failures].map(([reason,count])=>`${count} × ${reason}`);
    if(!rounds.length){
      show(`Couldn’t prepare a clip. Checked ${checked} of ${picks} random videos${details.length?' · '+details.join(', '):''}.${deadline.aborted?' The search timed out.':''}${!configured?' Connect the hosted downloader in Settings to prepare clips from restricted sources.':!config?' Update the connected downloader or try clips of 30 seconds or less.':''}`);
      maxButton.disabled=generate.disabled=minutes.disabled=clipLength.disabled=false;
      return;
    }
    clearRestrictedAnimeRun(bonusQuiz);
    bonusQuiz.run={bonusOwner:owner,rounds,index:0,compilation:true,duration,
      libraryCompilation:{rows,seconds,duration:target,skipped:checked-rounds.length,details}};
    closeModal();
    smartWatchPage();
  };
  document.body.append(dialog);
  dialog.showModal();
}
// Temporary view only. No rules or categories are written to library records.
let awGrouping=null;
function awGroupLabel(row,rules){
  const source=awFavoriteSource(row);
  const group=source==='openVideo'?'Other':['cloud','hentaicity'].includes(source)?'H':'P';
  const title=' '+row.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ')+' ';
  const index=rules.findIndex(words=>words.some(word=>title.includes(' '+word+' ')));
  return group+(rules.length?index<0?' · Other':' · '+(index+1):'');
}
function awFavoriteLibraryHTML(favorites){
  const sync=awFavoriteSync,history=AW.smartLibraryTab==='history';
  const folders=awLibraryTree();
  const current=folders.get(AW.smartLibraryFolder),folder=current?.id||'';
  const query=(AW.smartLibraryQuery||'').trim();
  const rows=awVisibleLibraryRows(favorites,folder),provider=AW.smartLibrarySource||'all';
  const grouping=!history&&awGrouping?.owner===bonusQuizOwner()?awGrouping:null;
  const groupOf=row=>awGroupLabel(row,grouping.rules);
  if(grouping)rows.sort((a,b)=>groupOf(a).localeCompare(groupOf(b),undefined,{numeric:true}));
  const selMode=!history&&!!AW.smartLibrarySelMode;
  const selSet=AW.smartLibrarySel||(AW.smartLibrarySel=new Set());
  if(selMode){const valid=new Set(rows.map(r=>r.url));for(const id of [...selSet])if(!valid.has(id))selSet.delete(id)}
  const countLabel=name=>{
    const count=awVisibleLibraryRows(favorites,name).length;
    return count+(count===1?' video':' videos');
  };
  const compileCount=history?0:awLibraryCompilationRows(favorites,folders,folder).length;
  const compileButton=`<button type="button" class="chip${grouping?' on':''}" data-aw-group aria-pressed="${!!grouping}">${grouping?'Undo auto sort':'Auto sort'}</button><button type="button" class="chip" data-aw-library-compilation${compileCount?'':' disabled'}>Compilation</button>`;
  const secTitle=history?'Watch history':current?esc(current.name):query?'Search results':'';
  return `<section class="zone aw-folder-library" id="aw-favorites">
    <div class="aw-library-tabs">
      ${awLibraryTabs('aw-smart-library-tab',AW.smartLibraryTab,'Smart Watch Library views')}
      <div class="set-tabs" role="tablist" aria-label="Video sources">${[['all','All'],...AW_LIBRARY_SOURCES].map(([key,label])=>
        `<button type="button" class="chip${key===provider?' on':''}" role="tab" aria-selected="${key===provider}" data-a="aw-smart-library-source" data-v="${key}">${esc(sourceDisplayLabel("watch",bonusQuizOwner(),key,label))}</button>`).join('')}</div>
    </div>
    ${!history?awLibraryFolderPath(folders,folder,'aw-library-open-folder'):''}
    <div class="aw-hc-filters"><input type="search" id="aw-library-search" aria-label="Search ${history?'history':'Library'}" placeholder="Search by title" value="${esc(AW.smartLibraryQuery||'')}">
      ${history?'':`<select id="aw-library-sort" aria-label="Sort Library"><option value="recent">Recently saved</option><option value="title"${AW.smartLibrarySort==='title'?' selected':''}>Title A–Z</option></select>`}</div>
    ${history?'':awLibraryToolbarHTML(folder,rows.length>0,selMode,selSet.size,rows.length,compileButton)+awLibraryFolderTiles(folders,folder,'aw-library-open-folder',countLabel)}
    ${grouping?`<details class="aw-groups"><summary>Subgroups · ${grouping.rules.length} rules</summary>
      <p class="mut">Group visible titles by keyword. Separate groups with commas and alternatives with |. Rules last until you undo or reload.</p>
      <form class="row" autocomplete="off"><input type="password" aria-label="Private keywords" maxlength="512" placeholder="Keywords" autocomplete="off"><button type="button" class="chip">Apply</button></form></details>`:''}
    ${secTitle||rows.length?`<div class="mg-sec-h">${secTitle?`<h3>${secTitle}</h3>`:'<span></span>'}
      <span class="mut">${rows.length} ${rows.length===1?'video':'videos'}</span></div>`:''}
    ${rows.length?`<div class="aw-hc-grid">${rows.map((row,index)=>{
      const heading=grouping&&(!index||groupOf(rows[index-1])!==groupOf(row))?`<h3 style="grid-column:1/-1">${groupOf(row)}</h3>`:'';
      const image=awFavoriteImage(row.image)||awFavoriteImages.get(row.url);
      const drag=!history&&!selMode&&folders.size?awLibraryDragAttributes(row.url):'';
      const isSel=selMode&&selSet.has(row.url);
      return `${heading}<div class="aw-favorite-card${selMode?' aw-sel-card':''}${isSel?' is-sel':''}">
        ${selMode?`<span class="aw-sel-badge" aria-hidden="true">${isSel?'✓':''}</span>`:''}
        <button type="button" class="aw-fa-card aw-hc-card" ${drag} ${selMode?`data-aw-sel-id="${esc(row.url)}"`:`data-a="${history?'aw-history-play':'aw-favorite-play'}" data-v="${esc(row.url)}"`} aria-label="${selMode?(isSel?'Deselect ':'Select '):'Watch '}${esc(row.title)}" title="${esc(row.title)}">
          <span class="aw-fa-th aw-hc-thumb">${image?`<img src="${esc(image)}" alt="" draggable="false" loading="lazy" referrerpolicy="no-referrer">`:'<span aria-hidden="true">▶</span>'}
          ${row.duration?`<span class="aw-fa-len">${esc(row.duration)}</span>`:''}</span><b>${esc(row.title)}</b>
          ${history?`<time class="mut" data-upload-date>${esc(awAgo(row.at))}</time>`:
            row.uploaded&&Number.isFinite(Date.parse(row.uploaded))?`<time class="mut" data-upload-date datetime="${esc(row.uploaded)}">${esc(awCatalogUploadDate(row.uploaded))}</time>`:'<time data-upload-date hidden></time>'}</button>
        ${history||selMode?'':`<div class="aw-card-acts">
          <button type="button" class="chip" data-aw-item-move="${esc(row.url)}" data-aw-item-folder="${esc(row.folder||'')}" data-aw-item-title="${esc(row.title)}" aria-label="Move ${esc(row.title)} to folder">${ic('folder')} Move</button>
          <button type="button" class="chip aw-favorite-remove" data-a="aw-favorite-remove" data-v="${esc(row.url)}" aria-label="Remove ${esc(row.title)}" title="Remove from Library">${ic('trash')} Remove</button>
        </div>`}</div>`;
    }).join('')}</div>`:`<p class="mut">${history&&awHistorySync?.loading?'Loading watch history…':!history&&sync?.loading?'Loading your Library…':'No matching videos.'}</p>`}
    <p id="aw-favorite-status" class="mut" role="status">${history?(awHistorySync?.failed?'Could not sync watch history. New activity is saved on this device until it can sync.':''):
      sync?.failed?'Could not sync your Library. Your saved videos are still on this device.':''}</p></section>`;
}
function awBindFavoriteLibrary(){
  const panel=document.getElementById('aw-favorites');
  if(!panel)return;
  panel.querySelector('#aw-library-search').oninput=event=>{AW.smartLibraryQuery=event.target.value;awRefreshFavorites()};
  const sort=panel.querySelector('#aw-library-sort');
  if(sort)sort.onchange=()=>{AW.smartLibrarySort=sort.value;awRefreshFavorites()};
  const folders=awLibraryTree(),current=folders.get(AW.smartLibraryFolder);
  const favorites=awFavorites();
  const rows=awVisibleLibraryRows(favorites,current?.id||'');
  panel.querySelector('[data-aw-group]')?.addEventListener('click',()=>{
    const owner=bonusQuizOwner();
    awGrouping=awGrouping?.owner===owner?null:{owner,rules:[]};
    awRefreshFavorites();
  });
  const groupForm=panel.querySelector('.aw-groups form');
  groupForm?.querySelector('button')?.addEventListener('click',()=>groupForm.requestSubmit());
  groupForm?.addEventListener('submit',event=>{
    event.preventDefault();
    if(!awGrouping||awGrouping.owner!==bonusQuizOwner())return;
    awGrouping.rules=event.target.querySelector('input').value.toLowerCase().split(',')
      .map(rule=>rule.split('|').map(word=>word.replace(/[^\p{L}\p{N}]+/gu,' ').trim()).filter(Boolean)).filter(rule=>rule.length);
    awRefreshFavorites();
  });
  panel.querySelector('[data-aw-library-compilation]')?.addEventListener('click',()=>awOpenLibraryCompilation());
  awBindLibraryFolderUI(panel,{
    folders,current,unit:'video',
    countItems:id=>favorites.filter(r=>r.folder===id).length,
    countLabel:id=>{const c=awVisibleLibraryRows(favorites,id).length;return c+(c===1?' video':' videos')},
    onFolderChange:async change=>{
      if(change?.deleteFolder&&AW.smartLibraryFolder===change.deleteFolder){
        AW.smartLibraryFolder=folders.get(change.deleteFolder)?.parent||'';
      }
      await awUpdateLibraryFolder(change);
    },
    onMoveItems:(urls,dest)=>awMoveFavoritesBatch(urls,dest),
    onCreateAndMove:async(nf,urls)=>{
      await awUpdateLibraryFolder({newFolder:nf});
      awMoveFavoritesBatch(urls,nf.id);
    },
    getSelectedSet:()=>AW.smartLibrarySel||(AW.smartLibrarySel=new Set()),
    toggleSelectMode:force=>{
      AW.smartLibrarySelMode=typeof force==='boolean'?force:!AW.smartLibrarySelMode;
      if(!AW.smartLibrarySelMode)AW.smartLibrarySel?.clear();
      awRefreshFavorites();
    },
    toggleSelectAll:()=>{
      const set=AW.smartLibrarySel||(AW.smartLibrarySel=new Set());
      if(set.size>=rows.length)set.clear();else for(const r of rows)set.add(r.url);
      awRefreshFavorites();
    },
    refresh:awRefreshFavorites
  });
  const status=panel.querySelector('#aw-favorite-status');
  if(!AW.smartLibrarySelMode)awBindLibraryDrag(panel,status,awMoveFavorite);
}
function awBindLibraryDrag(panel,status,moveItem){
  let dragged='',selected=null,touchDrag=null;
  const targets=panel.querySelectorAll('[data-aw-library-drop]');
  if(!targets.length)return;
  const initialStatus=status.textContent;
  function highlightTarget(target){
    for(const folder of targets)folder.classList.toggle('aw-library-drop-active',folder===target);
  }
  function showTargets(show){
    panel.classList.toggle('aw-library-moving',show);
    highlightTarget(null);
    status.textContent=show?'Choose a destination folder.':initialStatus;
  }
  function selectMove(button){
    selected?.classList.remove('aw-library-drag-source');
    selected=button;
    selected?.classList.add('aw-library-drag-source');
    showTargets(!!selected);
  }
  panel.onclick=event=>{
    const target=event.target.closest('[data-aw-library-drop]');
    if(!selected||!target)return;
    event.stopPropagation();
    const buttonToFocus=selected;
    selectMove(null);
    buttonToFocus.focus();
    moveItem(buttonToFocus.dataset.awDragVideo,target.dataset.awLibraryDrop);
  };
  panel.onkeydown=event=>{
    const card=event.target.closest('[data-aw-drag-video]');
    if(card&&event.key.toLowerCase()==='m'&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
      event.preventDefault();
      selectMove(card);
      targets[0]?.focus();
      return;
    }
    if(event.key!=='Escape'||!selected)return;
    event.stopPropagation();
    selected.focus();
    selectMove(null);
  };
  panel.ondragstart=event=>{
    const card=event.target.closest('[data-aw-drag-video]');
    if(!card)return;
    if(touchDrag){event.preventDefault();return}
    selectMove(null);
    dragged=card.dataset.awDragVideo;
    event.dataTransfer.effectAllowed='move';
    event.dataTransfer.setData('text/plain','Move saved video');
    showTargets(true);
  };
  panel.ondragover=event=>{
    if(!dragged)return;
    const target=event.target.closest('[data-aw-library-drop]');
    highlightTarget(target);
    if(!target)return;
    event.preventDefault();
    event.dataTransfer.dropEffect='move';
  };
  panel.ondragleave=event=>{
    const target=event.target.closest('[data-aw-library-drop]');
    if(target&&!target.contains(event.relatedTarget))target.classList.remove('aw-library-drop-active');
  };
  panel.ondrop=event=>{
    const target=event.target.closest('[data-aw-library-drop]');
    if(!dragged||!target)return;
    event.preventDefault();
    const url=dragged;
    dragged='';
    showTargets(false);
    moveItem(url,target.dataset.awLibraryDrop);
  };
  panel.ondragend=()=>{
    dragged='';
    showTargets(false);
  };
  function touchTarget(point){
    const target=document.elementFromPoint(point.clientX,point.clientY)?.closest('[data-aw-library-drop]');
    return panel.contains(target)?target:null;
  }
  function positionPreview(drag,point){
    const halfWidth=drag.preview.offsetWidth/2;
    drag.preview.style.left=Math.max(halfWidth,Math.min(innerWidth-halfWidth,point.clientX))+'px';
    drag.preview.style.top=Math.max(drag.preview.offsetHeight,point.clientY-12)+'px';
  }
  function endTouchDrag(target){
    const {card,preview,timer}=touchDrag;
    clearTimeout(timer);
    touchDrag=null;
    if(!preview)return;
    preview.remove();
    card.classList.remove('aw-library-drag-source');
    showTargets(false);
    if(target)moveItem(card.dataset.awDragVideo,target.dataset.awLibraryDrop);
  }
  panel.addEventListener('touchstart',event=>{
    if(touchDrag){endTouchDrag(null);return}
    const card=event.target.closest('.aw-fa-th')?.closest('[data-aw-drag-video]');
    if(!card||event.touches.length!==1)return;
    const start=event.changedTouches[0];
    const drag=touchDrag={card,start,preview:null,timer:setTimeout(()=>{
      if(touchDrag!==drag||!card.isConnected)return;
      selectMove(null);
      showTargets(true);
      card.classList.add('aw-library-drag-source');
      drag.preview=document.createElement('span');
      drag.preview.className='aw-library-drag-preview';
      drag.preview.setAttribute('aria-hidden','true');
      drag.preview.textContent=card.title;
      panel.append(drag.preview);
      positionPreview(drag,start);
    },320)};
  },{passive:true});
  panel.addEventListener('touchmove',event=>{
    if(!touchDrag)return;
    const point=Array.from(event.changedTouches).find(touch=>touch.identifier===touchDrag.start.identifier);
    if(!point)return;
    if(!touchDrag.preview){
      if(Math.hypot(point.clientX-touchDrag.start.clientX,point.clientY-touchDrag.start.clientY)>7)endTouchDrag(null);
      return;
    }
    if(!event.cancelable){endTouchDrag(null);return}
    event.preventDefault();
    positionPreview(touchDrag,point);
    highlightTarget(touchTarget(point));
  },{passive:false});
  panel.addEventListener('touchend',event=>{
    if(!touchDrag)return;
    const point=Array.from(event.changedTouches).find(touch=>touch.identifier===touchDrag.start.identifier);
    if(!point)return;
    if(touchDrag.preview)event.preventDefault();
    endTouchDrag(touchDrag.preview?touchTarget(point):null);
  },{passive:false});
  panel.ontouchcancel=()=>{if(touchDrag)endTouchDrag(null)};
  panel.oncontextmenu=event=>{
    if(touchDrag&&event.target.closest('.aw-fa-th'))event.preventDefault();
  }
}
function awAnimeLibraryHTML(lib){
  const items=Object.values(lib),history=awHist(),action='aw-anime-open-folder';
  const folders=awAnimeLibraryTree(),current=folders.get(AW.animeLibraryFolder),folder=current?.id||'';
  const searching=!!AW.libQ?.trim();
  const matching=awListApply('lib',items,item=>{
    const position=item.yt?awPos(item.yt):null;
    const progress=position?(position.d?position.t/position.d*100:0):
      (item.episodes?(item.progress||0)/item.episodes*100:item.progress?1:0);
    const watched=history.find(row=>row.m.id===item.id||row.vid===item.yt);
    return {title:awSeriesName(item.title),at:watched?.at||0,pc:progress};
  });
  const rows=matching.filter(item=>folder?item.folder===folder:searching||!folders.has(item.folder));
  const selMode=!!AW.animeLibrarySelMode;
  const selSet=AW.animeLibrarySel||(AW.animeLibrarySel=new Set());
  if(selMode){const valid=new Set(rows.map(r=>String(r.id)));for(const id of [...selSet])if(!valid.has(id))selSet.delete(id)}
  const secTitle=current?esc(current.name):searching?'Search results':'';
  return `<section class="zone aw-folder-library" id="aw-anime-library">
    <div class="aw-library-tabs">${awLibraryTabs('aw-anime-library-tab',AW.libraryTab,'Library and history')}</div>
    ${awLibraryFolderPath(folders,folder,action)}
    ${awListBar('lib',AW_LIST_SORTS,AW_LIST_FILTERS)}
    ${awLibraryToolbarHTML(folder,rows.length>0,selMode,selSet.size,rows.length)}
    ${awLibraryFolderTiles(folders,folder,action,name=>matching.filter(item=>item.folder===name).length+' anime')}
    ${secTitle||rows.length?`<div class="mg-sec-h">${secTitle?`<h3>${secTitle}</h3>`:'<span></span>'}<span class="mut">${rows.length} anime</span></div>`:''}
    ${rows.length?`<div class="aw-fa-grid">${rows.map(item=>{
      const vid=item.yt||'',title=awAnimeTitle(awSeriesName(item.title),item.rawTitle||item.title),idStr=String(item.id);
      const watched=history.find(row=>row.m.id===item.id||row.vid===vid);
      const ep=vid&&!item.movie?(awEpAt(vid)||item.ep||0):0;
      const progress=vid?(item.movie?'Movie':ep?'Ep '+ep:(awPos(vid).t?'':'Not started')):`Ep ${item.progress||0}${item.episodes?'/'+item.episodes:''}`;
      const isSel=selMode&&selSet.has(idStr);
      const cardHtml=awCardHTML(selMode?'':('aw-open-lib'),idStr,vid?'https://i.ytimg.com/vi/'+vid+'/mqdefault.jpg':item.cover,title,[progress,watched?awAgo(watched.at):''].filter(Boolean).join(' · '),vid,!selMode&&!!folders.size);
      if(selMode){
        return `<div class="aw-favorite-card aw-sel-card${isSel?' is-sel':''}" data-aw-sel-id="${esc(idStr)}">
          <span class="aw-sel-badge" aria-hidden="true">${isSel?'✓':''}</span>
          ${cardHtml}
        </div>`;
      }
      return `<div class="aw-favorite-card">
        ${cardHtml}
        <div class="aw-card-acts">
          <button type="button" class="chip" data-aw-item-move="${esc(idStr)}" data-aw-item-folder="${esc(item.folder||'')}" data-aw-item-title="${esc(title)}" aria-label="Move ${esc(title)} to folder">${ic('folder')} Move</button>
          <button type="button" class="chip aw-favorite-remove" data-a="aw-remove-lib" data-v="${esc(idStr)}" aria-label="Remove ${esc(title)}" title="Remove from Library">${ic('trash')} Remove</button>
        </div>
      </div>`;
    }).join('')}</div>`:items.length?`<p class="mut">${folder?'No matching anime in this folder.':searching||AW.libF?'Nothing matches.':'No anime here yet.'}</p>`:
      '<p class="mut">Tap <b>＋ Library</b> on any anime to save it here.</p><button type="button" class="btn" data-a="aw-tab" data-v="catalog">Find anime</button>'}
    <div class="mut" role="status"></div>
  </section>`;
}
function awBindAnimeLibrary(){
  const panel=document.getElementById('aw-anime-library');
  if(!panel)return;
  awWatchFavoriteSync(awLibraryOwner());
  const folders=awAnimeLibraryTree(),current=folders.get(AW.animeLibraryFolder);
  const libObj=awLib(),items=Object.values(libObj);
  const searching=!!AW.libQ?.trim();
  const visibleIds=items.filter(item=>current?.id?item.folder===current.id:searching||!folders.has(item.folder)).map(i=>String(i.id));
  const applyLocalFolderChange=change=>{
    const nextFolders=awAnimeLibraryTree();
    const removed=awApplyFolderChange(nextFolders,change);
    if(removed){
      if(AW.animeLibraryFolder===removed.id)AW.animeLibraryFolder=removed.parent||'';
      const lib=awLib();
      for(const item of Object.values(lib))if(item.folder===removed.id)item.folder=removed.parent||'';
      awSaveLib(lib);
    }
    ls.set(AW_LIB_FOLDERS_KEY,[...nextFolders.values()]);
    animeWatchPage();
  };
  const moveAnimeBatch=(ids,dest)=>{
    const lib=awLib();
    let changed=false;
    for(const id of ids){
      const item=lib[id];
      if(item&&(item.folder||'')!==dest){lib[id]={...item,folder:dest};changed=true}
    }
    if(changed){awSaveLib(lib);animeWatchPage()}
  };
  awBindLibraryFolderUI(panel,{
    folders,current,unit:'anime',
    countItems:id=>items.filter(i=>i.folder===id).length,
    countLabel:id=>items.filter(i=>i.folder===id).length+' anime',
    onFolderChange:applyLocalFolderChange,
    onMoveItems:moveAnimeBatch,
    onCreateAndMove:(nf,ids)=>{
      const nextFolders=awAnimeLibraryTree();
      awApplyFolderChange(nextFolders,{newFolder:nf});
      ls.set(AW_LIB_FOLDERS_KEY,[...nextFolders.values()]);
      moveAnimeBatch(ids,nf.id);
    },
    getSelectedSet:()=>AW.animeLibrarySel||(AW.animeLibrarySel=new Set()),
    toggleSelectMode:force=>{
      AW.animeLibrarySelMode=typeof force==='boolean'?force:!AW.animeLibrarySelMode;
      if(!AW.animeLibrarySelMode)AW.animeLibrarySel?.clear();
      animeWatchPage();
    },
    toggleSelectAll:()=>{
      const set=AW.animeLibrarySel||(AW.animeLibrarySel=new Set());
      if(set.size>=visibleIds.length)set.clear();else for(const id of visibleIds)set.add(id);
      animeWatchPage();
    },
    refresh:animeWatchPage
  });
  if(!AW.animeLibrarySelMode){
    awBindLibraryDrag(panel,panel.querySelector('[role="status"]'),(id,folder)=>moveAnimeBatch([id],folder));
  }
}
let awFillingFavoriteImages=false;
async function awFillFavoriteImages(){
  if(awFillingFavoriteImages)return;
  awFillingFavoriteImages=true;
  try{
    for(const row of awFavorites()){
      if(!document.getElementById('aw-favorites'))break;
      if(row.image||awFrameLink(awWebUrl(row.url))||row.url.startsWith(AW_EPORNER)||awFavoriteImages.has(row.url))continue;
      awFavoriteImages.set(row.url,'');
      const parse=html=>awFavoriteImage(html.match(/\bimage:\s*['"](https:\/\/[^'"\s]+)['"]/)?.[1]);
      try{
        const image=await awReadProviderPage(row.url,8000,async response=>
          parse(await new Blob(await awReadLimited(response,2*1024*1024,'The video page was too large.')).text()),parse,{background:true});
        if(image){awFavoriteImages.set(row.url,image);awRefreshFavorites()}
      }catch{}
    }
  }finally{awFillingFavoriteImages=false}
}
function awBrowseSelection(value=AW.videoInput){
  const imported=awImportedWatchRows(false).find(item=>item.url===value);
  if(imported)return imported;
  const url=awCloudVideoUrl(value)||awOfficialEmbed(awWebUrl(value))?.src;
  const selected=AW.browseSelection;
  if(selected?.owner===bonusQuizOwner()&&selected.item.url===url)return selected.item;
  return awCloudCatalog.items?.find(item=>item.url===url)||AW.hentaiCity?.items.find(item=>item.url===url)||awFavorites().find(item=>item.url===url);
}
function awFavoriteButton(){
  const item=awBrowseSelection();
  if(!item||!awFavoriteRows([item]).length)return '';
  const saved=awFavorites().some(row=>row.url===item.url);
  return `<div class="row"><button type="button" class="chip" data-a="aw-favorite" aria-pressed="${saved}">${saved?'Remove from Library':'Add to Library'}</button><span id="aw-favorite-status" class="mut" role="status"></span></div>`;
}
