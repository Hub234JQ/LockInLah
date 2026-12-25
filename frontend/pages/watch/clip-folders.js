function bonusTitleFromName(name){
  return name.replace(/\.[^.]+$/,'')
    .replace(/(?:-\d+)?[_ .-](?:360p|480p|540p|576p|720p|1080p|1440p|2160p|4k)$/i,'')
    .replace(/[_-]+/g,' ').trim().slice(0,160)||name.slice(0,160);
}
async function loadBonusFolders(owner){
  if(bonusFolders?.owner===owner)return bonusFolders;
  const saved=await bonusClipStorage('readonly',store=>store.get(owner),'folders');
  if(bonusFolders?.owner===owner)return bonusFolders;
  const records=saved?.folders??(saved?.handle?[{id:'original-folder',handle:saved.handle}]:[]);
  const excluded=ls.get('rq-watch-excluded:'+owner,[]);
  const library={owner,entries:records.map(row=>({
    id:row.id,handle:row.handle,name:row.handle.name,kind:row.handle.kind,files:null,job:null,message:''
  })),excluded:new Set(Array.isArray(excluded)?excluded.filter(key=>typeof key==='string'):[]),busy:false};
  if(owner===bonusQuizOwner()||owner===bonusLibraryOwner())bonusFolders=library;
  return library;
}
function bonusFolderClip(file,path,folderId,handle){
  return {id:`folder:${folderId}:${path}:${file.lastModified}:${file.size}`,sourceId:folderId,title:bonusTitleFromName(file.name),file,handle,video:true,watchFolder:path.split('/').slice(0,-1).join('/')};
}
async function scanBonusDirectory(directory,folderId,prefix='',clips=[]){
  let queued=[];
  const drain=async()=>{
    const batch=await Promise.all(queued);
    queued=[];
    for(const item of batch){
      if(item?.error)throw item.error;
      if(item)clips.push(item);
    }
  };
  for await(const [name,handle] of directory.entries()){
    const path=prefix+name;
    try{
      if(handle.kind==='directory'){
        await drain();
        await scanBonusDirectory(handle,folderId,path+'/',clips);
      }
      else if(bonusVideoName(name)){
        queued.push(handle.getFile().then(file=>file.size?bonusFolderClip(file,path,folderId,handle):null)
          .catch(error=>error?.name==='NotFoundError'?null:{error}));
        if(queued.length===12)await drain();
      }
    }catch(error){if(error?.name!=='NotFoundError')throw error}
  }
  await drain();
  return clips;
}
function renderBonusFolders(panel,library){
  if(!panel?.isConnected||library.owner!==bonusLibraryOwner())return;
  for(const button of panel.querySelectorAll('#bonus-choose-folder,#bonus-choose-files'))button.disabled=library.busy;
  const filter=panel.querySelector('#bonus-library-filter').value.trim().toLowerCase();
  const entries=sortBonusSources(library.entries).filter(entry=>entry.name.toLowerCase().includes(filter));
  panel.querySelector('#bonus-library-count').textContent=filter?`${entries.length} of ${library.entries.length} sources shown`
    :`${entries.length} linked source${entries.length===1?'':'s'}`;
  panel.querySelector('#bonus-library-list').innerHTML=entries.length?renderBonusSourceGroups(entries,entry=>`<li class="bonus-folder-row">
    <div class="bonus-entry">
      <span class="bonus-entry-icon">${ic(entry.kind==='directory'?'folder':'film')}</span>
      <span><b>${esc(entry.name)}</b>
        ${entry.job?'<small class="mut">Checking…</small>':entry.message?`<small class="mut">${esc(entry.message)}</small>`
          :entry.kind==='directory'&&entry.files?`<small class="mut">${entry.files.length} video${entry.files.length===1?'':'s'}</small>`:''}
      </span>
    </div>
    <div class="bonus-row-actions">
      <button type="button" data-bonus-sync="${esc(entry.id)}" aria-label="Sync ${esc(entry.name)}" title="Sync" ${entry.job||library.busy?'disabled':''}>${ic('refresh')}<span>Sync</span></button>
      <button type="button" data-bonus-unlink="${esc(entry.id)}" aria-label="Unlink ${esc(entry.name)}" title="Unlink" ${entry.job||library.busy?'disabled':''}>${ic('link')}<span>Unlink</span></button>
    </div>
  </li>`,true):`<p class="mut">${filter?'No matching sources.':'Link a folder or video to get started.'}</p>`;
}
async function storeBonusFolders(library,entries){
  await bonusClipStorage('readwrite',store=>store.put({
    owner:library.owner,folders:entries.filter(entry=>entry.handle).map(({id,handle})=>({id,handle}))
  }),'folders');
  library.entries=entries;
}
function bonusFolderPickError(error){
  return error?.name==='SecurityError'||error?.name==='NotAllowedError'
    ?'Choose a video folder inside the drive, then allow read access.'
    :'Could not link this source. Check that the drive is connected and unlocked.';
}
async function linkBonusHandles(library,kind,handles,current){
  const entries=[...library.entries],added=[];
  for(const handle of handles){
    if(kind==='file'&&!bonusVideoName(handle.name))continue;
    let duplicate=false;
    for(const entry of entries){
      if(entry.kind===kind&&entry.handle&&await handle.isSameEntry(entry.handle).catch(()=>false)){duplicate=true;break}
    }
    if(duplicate)continue;
    const entry={id:crypto.randomUUID(),handle,name:handle.name,kind,files:null,job:null,message:''};
    entries.push(entry);added.push(entry);
  }
  if(!current()||!added.length)return [];
  await storeBonusFolders(library,entries);
  return added;
}
async function syncBonusSource(entry,askPermission=false){
  if(!entry.handle)return entry.files||[];
  if(entry.job)return entry.job;
  entry.job=(async()=>{
    try{
      const options={mode:'read'};
      const permission=askPermission?await entry.handle.requestPermission(options):await entry.handle.queryPermission(options);
      if(permission==='granted'){
        if(entry.kind==='file'){
          const file=await entry.handle.getFile();
          entry.files=file.size&&bonusVideoName(file.name)?[bonusFolderClip(file,file.name,entry.id,entry.handle)]:[];
        }else entry.files=await scanBonusDirectory(entry.handle,entry.id,entry.name+'/');
        entry.message=entry.files.length?'':'No playable MP4 or WebM files found.';
      }else{
        entry.files=[];
        entry.message=`Allow access to ${entry.name} using Sync.`;
      }
      entry.offline=false;
    }catch{
      entry.files=[];
      entry.offline=true;
      entry.message='Drive or folder unavailable. Waiting for it to reconnect.';
    }
    return entry.files;
  })();
  try{return await entry.job}
  finally{entry.job=null;entry.checkedAt=Date.now()}
}
async function readWatchSources(entries){
  const groups=await Promise.all(entries.map(async entry=>{
    const clip=entry.files?.[0];
    if(clip?.handle&&!entry.offline){
      const current=await clip.handle.getFile().catch(()=>null);
      if(current?.size===clip.file.size&&current.lastModified===clip.file.lastModified)return entry.files;
    }else if(!entry.handle)return entry.files||[];
    return syncBonusSource(entry);
  }));
  return groups.flat();
}
async function scanBonusSources(entries){
  const files=[];
  for(let i=0;i<entries.length;i+=6){
    const batch=await Promise.all(entries.slice(i,i+6).map(entry=>syncBonusSource(entry)));
    for(const group of batch)files.push(...group);
  }
  return files;
}
let bonusDailyJob;
function checkDailyFolderSync(){
  const owner=bonusQuizOwner();
  const hosting=watchLive?.host&&!watchLive.failed&&watchLive.owner===owner;
  if(!owner||(document.hidden&&!hosting)||bonusDailyJob)return;
  bonusDailyJob=(async()=>{
    const library=await loadBonusFolders(owner);
    if(owner!==bonusQuizOwner())return;
    const due=library.entries.filter(entry=>entry.handle&&!entry.job&&(!document.hidden||entry.offline)&&
      Date.now()-(entry.checkedAt||0)>=(entry.offline?BONUS_RECONNECT_INTERVAL:BONUS_SYNC_INTERVAL));
    if(!due.length)return;
    const previous=due.map(entry=>[entry.message,entry.files?.length]);
    await scanBonusSources(due);
    if(owner!==bonusQuizOwner())return;
    const session=watchLive;
    if(session?.host&&session.unavailableSource&&due.some(entry=>entry.id===session.unavailableSource&&!entry.offline&&entry.files?.length)){
      session.unavailableSource=null;
      watchLiveStatus(session,'Drive reconnected. Your phone can retry playback.');
      if(session.channel?.readyState==='open')try{session.channel.send(JSON.stringify({sourceBack:true}))}catch{}
    }
    if(due.some((entry,i)=>entry.message!==previous[i][0]||entry.files?.length!==previous[i][1])||due.some(entry=>!entry.offline)){
      renderBonusFolders(app.querySelector('#bonus-library'),library);
      refreshBonusPlay();
    }
  })().catch(()=>{}).finally(()=>{bonusDailyJob=null});
}
setInterval(checkDailyFolderSync,BONUS_RECONNECT_INTERVAL);
document.addEventListener('visibilitychange',checkDailyFolderSync);
window.addEventListener('focus',checkDailyFolderSync);
function bindBonusFolders(panel,library){
  const choose=panel.querySelector('#bonus-choose-folder'),chooseFiles=panel.querySelector('#bonus-choose-files');
  const picker=panel.querySelector('#bonus-folder-picker'),filePicker=panel.querySelector('#bonus-video-picker');
  const status=panel.querySelector('#bonus-folder-status');
  const canLink=typeof window.showDirectoryPicker==='function',canChooseFolder='webkitdirectory' in picker;
  const canLinkFiles=typeof window.showOpenFilePicker==='function';
  let replacingId;
  if(!canLink)choose.querySelector('span').textContent='Choose folder';
  if(!canLink&&!canChooseFolder)choose.hidden=true;
  if(!canLinkFiles)chooseFiles.querySelector('span').textContent='Choose videos for this tab';
  const current=()=>library.owner===bonusLibraryOwner()&&bonusFolders===library;
  const render=()=>renderBonusFolders(app.querySelector('#bonus-library'),library);
  status.textContent=canLink||canLinkFiles?''
    :'Selections last for this tab. Use Sync to choose the updated source.';
  panel.querySelector('#bonus-library-filter').addEventListener('input',()=>{
    render();
    panel.querySelector('#bonus-library-list').scrollTop=0;
  });
  async function linkSources(kind){
    if(!current()||library.busy)return;
    replacingId=null;
    if(kind==='directory'&&!canLink){picker.click();return}
    if(kind==='file'&&!canLinkFiles){filePicker.multiple=true;filePicker.click();return}
    library.busy=true;
    render();
    let notice;
    try{
      const handles=kind==='directory'?[await window.showDirectoryPicker({mode:'read',id:'bonus-quiz-videos'})]
        :await window.showOpenFilePicker({multiple:true,excludeAcceptAllOption:true,
          types:[{description:'MP4 or WebM video',accept:{'video/mp4':['.mp4'],'video/webm':['.webm']}}]});
      if(!current())return;
      notice=fileNotice('Video source import');notice.update('Checking local videos…');
      const added=await linkBonusHandles(library,kind,handles,current);
      if(!current()){notice.element.remove();return}
      if(added.length){
        render();
        await scanBonusSources(added);
        status.textContent=`Linked ${added.length} source${added.length===1?'':'s'}.`;
      }else status.textContent='No new sources linked. Choose an MP4 or WebM video, or a different folder.';
    }catch(error){
      if(error?.name!=='AbortError'&&current())status.textContent=bonusFolderPickError(error);
    }finally{
      if(current()&&status.textContent)notice?.finish(status.textContent);else notice?.element.remove();
      library.busy=false;render();refreshBonusPlay();
    }
  }
  choose.addEventListener('click',()=>linkSources('directory'));
  chooseFiles.addEventListener('click',()=>linkSources('file'));
  function addSessionSources(input,kind){
    const files=[...input.files];
    input.value='';
    if(!current()||!files.length)return;
    const target=library.entries.find(entry=>entry.id===replacingId);
    const eligible=files.filter(file=>file.size&&bonusVideoName(file.name));
    const makeEntry=(name,group,id=crypto.randomUUID())=>{
      const clips=group.map(file=>bonusFolderClip(file,file.webkitRelativePath||file.name,id));
      return {id,name,kind,files:clips,message:clips.length?'':'No MP4 or WebM videos found.',job:null};
    };
    const entries=kind==='directory'?[makeEntry(files[0].webkitRelativePath.split('/')[0]||'Selected folder',eligible,target?.id)]
      :eligible.map((file,index)=>makeEntry(file.name,[file],index===0?target?.id:undefined));
    if(!entries.length){status.textContent='Choose an MP4 or WebM video.';fileResult('Video source import',status.textContent);return}
    library.entries=target?[...library.entries.filter(row=>row!==target),...entries]:[...library.entries,...entries];
    replacingId=null;
    status.textContent='These selections last for this browser tab.';
    fileResult('Video source import',eligible.length?`${eligible.length} video${eligible.length===1?'':'s'} available in this tab.`:'No MP4 or WebM videos found.');
    render();refreshBonusPlay();
  }
  picker.addEventListener('change',()=>addSessionSources(picker,'directory'));
  filePicker.addEventListener('change',()=>addSessionSources(filePicker,'file'));
  panel.querySelector('#bonus-library-list').addEventListener('click',async event=>{
    const button=event.target.closest('button');
    if(!button||!current()||library.busy)return;
    const entry=library.entries.find(row=>row.id===(button.dataset.bonusSync||button.dataset.bonusUnlink));
    if(!entry||entry.job)return;
    if(button.dataset.bonusSync){
      if(!entry.handle){
        replacingId=entry.id;
        if(entry.kind==='directory')picker.click();
        else{filePicker.multiple=false;filePicker.click()}
        return;
      }
      const checking=syncBonusSource(entry,true);
      render();
      await checking;
      render();refreshBonusPlay();
    }else{
      library.busy=true;
      render();
      try{await storeBonusFolders(library,library.entries.filter(row=>row!==entry))}
      catch{if(current())status.textContent='Could not unlink this source.'}
      finally{library.busy=false;render();refreshBonusPlay()}
    }
  });
}
async function refreshBonusFolderPanel(panel,owner){
  const status=panel.querySelector('#bonus-folder-status');
  try{
    const library=await loadBonusFolders(owner);
    if(!panel.isConnected||owner!==bonusLibraryOwner())return;
    bindBonusFolders(panel,library);
    const checking=scanBonusSources(library.entries.filter(entry=>entry.handle&&entry.files===null));
    renderBonusFolders(panel,library);
    await checking;
    renderBonusFolders(panel,library);
  }catch{if(panel.isConnected)status.textContent='Could not load the folder links.'}
}
async function bonusClipHasVideo(file,signal){
  signal.throwIfAborted();
  const url=URL.createObjectURL(file);
  try{return await readVideoMetadata(url,signal)}
  finally{URL.revokeObjectURL(url)}
}
function uniqueBonusVideos(clips){
  const seen=new Set();
  return clips.filter(({file})=>{
    const key=JSON.stringify([file.name,file.size,file.lastModified]);
    if(seen.has(key))return false;
    seen.add(key);return true;
  });
}
async function bonusVideoDuration(clip,signal){
  const duration=clip.duration??bonusDurations.get(clip.id)??(await bonusClipHasVideo(clip.file,signal).catch(()=>null))?.duration??0;
  if(duration)bonusDurations.set(clip.id,duration);
  return duration;
}
