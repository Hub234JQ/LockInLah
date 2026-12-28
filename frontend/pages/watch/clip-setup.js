function bonusQuizSetup(){
  const settings={...COMPILATION_DEFAULTS,...ls.get(COMPILATION_SETTINGS_KEY,{})};
  const minutes=typeof settings.minutes==='string'&&+settings.minutes>0?settings.minutes:'5';
  const clipUnit=ls.get(CLIP_UNIT_KEY,'sec')==='min'?'min':'sec';
  const seconds=(name,label,min,hint='')=>`<label class="field">${label}<span class="unit-input"><input type="number" inputmode="numeric" step="1" min="${min}" data-compile-setting="${name}" value="${esc(settings[name])}" required><span>sec</span></span>${hint?`<small class="mut">${hint}</small>`:''}</label>`;
  const choice=(setting,value,label,detail='')=>{
    const selected=bonusQuiz[setting]===value;
    return `<button type="button" class="chip${selected?' on':''}" data-bonus-setting="${setting}" value="${value}" aria-pressed="${selected}">${label}${detail?'<small>'+detail+'</small>':''}</button>`;
  };
  return `<section id="bonus-quiz" class="aq-start" aria-labelledby="unlimited-quiz-title">
    <div class="bonus-source-heading">
      <h3 id="unlimited-quiz-title" tabindex="-1">Choose videos</h3>
      <button type="button" class="chip" data-a="adm-tab" data-v="bonus-videos">${ic('settings')} Settings</button>
    </div>
    ${bonusPhoneHelp()}
    <div class="aq-group">
      <div class="lbl" id="bonus-mode-label">Playback mode</div>
      <div class="aq-levels aq-type folder-quiz-modes" role="group" aria-labelledby="bonus-mode-label">
        ${choice('mode','full','Full videos')}
        ${choice('mode','compile','Compilation')}
      </div>
    </div>
    <div class="aq-group bonus-watch-sources" role="group" aria-labelledby="watch-sources-title" hidden>
      <div class="bonus-source-heading">
        <div class="lbl" id="watch-sources-title">Folders and videos</div>
        <div class="row" data-watch-source-actions>
          <button type="button" class="chip" data-watch-select-all>Select all</button>
          <button type="button" class="chip" data-watch-clear-all>Clear all</button>
        </div>
      </div>
      <div class="bonus-watch-source-list"></div>
    </div>
    <p class="mut" id="bonus-watch-folder-status" role="status" hidden></p>
    <div class="aq-group" id="bonus-compile-options" ${bonusQuiz.mode==='compile'?'':'hidden'}>
      <div class="lbl" id="bonus-compile-label">Compilation length</div>
      <div class="compilation-settings" role="group" aria-labelledby="bonus-compile-label">
        <label class="field">Total length<span class="unit-input"><input type="number" inputmode="decimal" step="any" min="0.1" data-compile-setting="duration" aria-describedby="bonus-compile-limit" value="${esc(minutes)}" required><span>min</span></span><small class="mut" id="bonus-compile-limit" aria-live="polite"></small></label>
        <div class="field"><label for="bonus-clip-length">Clip length</label><span class="unit-input"><input id="bonus-clip-length" type="number" inputmode="decimal" step="${clipUnit==='min'?'any':'1'}" min="${clipUnit==='min'?'0.01':'1'}" data-compile-setting="clipSeconds" value="${esc(clipUnitValue(settings.clipSeconds,clipUnit))}" required>
          <select id="bonus-clip-unit" aria-label="Clip length unit"><option value="sec"${clipUnit==='sec'?' selected':''}>sec</option><option value="min"${clipUnit==='min'?' selected':''}>min</option></select></span></div>
        <details><summary>Skip intros and credits <span class="mut" id="bonus-compile-trims"></span></summary>
          <div class="compilation-settings">${seconds('intro','Skip from start',0)}${seconds('outro','Skip from end',0)}</div>
          <p class="mut aq-hint">These parts are cut from every video.</p>
        </details>
        <label class="row"><input id="bonus-prefer-indexed" type="checkbox"${settings.preferIndexed===true?' checked':''}> Auto-pick scenes</label>
        <small class="mut">Uses matching scenes found on this laptop and fills spare slots with random clips.</small>
        <details id="bonus-scanner">
          <summary>Scan videos in this browser</summary>
          <div class="watch-scanner-fields">
            <label class="field">What should the scanner look for?
              <input id="bonus-scene-target" type="text" maxlength="100" autocomplete="off" spellcheck="false" placeholder="Describe the scene in a short phrase">
            </label>
            <small class="mut">Your description and results stay in this browser. The first scan loads about 175 MB of model files.</small>
            <div class="row">
              <button type="button" class="btn" id="bonus-scene-pilot" disabled>Try 3 videos</button>
              <button type="button" class="chip" id="bonus-scene-all" disabled>Scan selected videos</button>
              <button type="button" class="chip" id="bonus-scene-stop" hidden>Stop scan</button>
            </div>
            <progress id="bonus-scene-progress" max="1" hidden aria-label="Scene scan progress"></progress>
            <p class="mut" id="bonus-scene-status" role="status"></p>
          </div>
        </details>
      </div>
    </div>
    <div class="aq-group folder-quiz-start">
      <button type="button" class="btn" data-a="restricted-anime-bonus" disabled>${bonusQuiz.mode==='compile'?'Compile':'Play videos'}</button>
      <p class="mut" id="bonus-play-status" role="status">Loading videos…</p>
    </div>
  </section>`;
}
function readCompilationSettings(panel,report=false){
  const inputs=[...panel.querySelectorAll('[data-compile-setting]')];
  const unit=panel.querySelector('#bonus-clip-unit').value;
  const settings={};
  for(const field of inputs){
    const name=field.dataset.compileSetting, multiplier=name==='duration'||(name==='clipSeconds'&&unit==='min')?60:1;
    const value=multiplier===60?Math.round(field.valueAsNumber*60):field.valueAsNumber;
    if(field.validity.valid&&Number.isSafeInteger(value)&&(name!=='clipSeconds'||value>=1)){
      settings[name]=value;
      continue;
    }
    if(report){
      const details=field.closest('details');
      if(details)details.open=true;
      field.reportValidity();
    }
    return null;
  }
  return {...settings,minutes:panel.querySelector('[data-compile-setting="duration"]').value.trim(),
    preferIndexed:panel.querySelector('#bonus-prefer-indexed').checked};
}
async function refreshBonusPlay(){
  const panel=app.querySelector('#bonus-quiz'),owner=bonusQuizOwner();
  if(!owner||!panel)return;
  const status=panel.querySelector('#bonus-play-status'),play=panel.querySelector('[data-a="restricted-anime-bonus"]');
  try{
    const saved=(await bonusClipStorage('readonly',store=>store.index('owner').getAll(owner))).filter(clip=>clip.video&&!clip.libraryCompilation);
    const library=await loadBonusFolders(owner);
    await scanBonusSources(library.entries.filter(entry=>entry.handle&&entry.files===null));
    if(!panel.isConnected||owner!==bonusQuizOwner())return;
    const sourceStatus=panel.querySelector('#bonus-watch-folder-status');
    const total=panel.querySelector('[data-compile-setting="duration"]');
    const limit=panel.querySelector('#bonus-compile-limit');
    const trims=panel.querySelector('#bonus-compile-trims');
    const share=panel.querySelector('#watch-live-host');
    const linked=library.entries.filter(entry=>entry.handle);
    const sources=bindWatchSources(panel,library,saved.length,showCount);
    let selected=[],shareable=[],durations=null,starting=false;
    const refreshScanner=bindWatchSceneScanner(panel,owner,()=>selected);
    function validateDuration(){
      total.setCustomValidity('');total.removeAttribute('aria-invalid');limit.classList.remove('invalid');
      const compilation=bonusQuiz.mode==='compile';
      play.disabled=!selected.length;
      const sharing=watchLive?.host&&!watchLive.failed;
      share.disabled=starting||(!shareable.length&&!sharing);
      share.textContent=sharing?'Show Live Watch':'Start Live Watch';
      panel.querySelector('.bonus-phone .watch-laptop-only').textContent=sharing?'Your laptop is sharing.':
        'Keep this tab open. Connect with the same account and choose a linked video on your phone.';
      const settings=readCompilationSettings(panel);
      if(!settings){
        trims.textContent='';limit.textContent='Enter a valid length for each setting.';
        if(compilation)play.disabled=true;
        return;
      }
      trims.textContent=settings.intro||settings.outro?`· ${settings.intro}s start, ${settings.outro}s end`:'· Off';
      if(bonusQuiz.mode!=='compile')return;
      if(!selected.length){limit.textContent='Select videos to calculate the maximum.';return}
      const clipLength=settings.clipSeconds;
      let maximum=selected.length*clipLength;
      if(durations){
        const available=durations.map(length=>Math.max(0,Math.floor(length-settings.intro-settings.outro)));
        const full=available.filter(length=>length>=clipLength).length;
        const last=Math.max(0,...available.filter(length=>length<clipLength));
        maximum=full*clipLength+last;
      }
      const tooLong=settings.duration>maximum;
      play.disabled=tooLong;
      limit.textContent=!maximum?'No usable time after trimming. Shorten the exclusions or select more videos.'
        :tooLong?`Maximum ${musicTime(maximum)} with these videos. Lower the total or select more videos.`
          :durations?`Maximum ${musicTime(maximum)} with these videos.`:`Up to ${musicTime(maximum)} based on the selected videos.`;
      if(tooLong){
        total.setCustomValidity(limit.textContent);total.setAttribute('aria-invalid','true');limit.classList.add('invalid');
      }
    }
    function checkDurations(){
      const lengths=selected.map(clip=>clip.duration??bonusDurations.get(clip.id));
      durations=lengths.every(Number.isFinite)?lengths:null;
      validateDuration();
    }
    function showCount(){
      shareable=uniqueBonusVideos(saved.concat(library.entries.flatMap(entry=>entry.files||[])));
      selected=uniqueBonusVideos((library.excluded.has('saved-copies')?[]:saved)
        .concat(library.entries.flatMap(entry=>selectedWatchClips(library,entry))));
      const count=selected.length;
      refreshScanner();
      status.textContent=count?`${count} video${count===1?'':'s'} selected`
        :library.entries.length||saved.length?'Select folders or videos to play.':'Link folders or videos in Settings.';
      checkDurations();
    }
    share.onclick=async()=>{
      if(watchLive?.host&&!watchLive.failed){watchLiveExpand(watchLive);return}
      if(starting)return;
      starting=share.disabled=true;
      sourceStatus.hidden=false;sourceStatus.textContent='Checking linked video sources…';
      try{
        await readWatchSources(linked);
        if(!panel.isConnected||owner!==bonusQuizOwner())return;
        sources.refresh();
        showCount();
        if(shareable.length){
          sourceStatus.hidden=true;
          await watchLiveHost(shareable);
        }else sourceStatus.textContent='No linked videos are readable. Reconnect your drive or use Sync in Settings.';
      }finally{starting=false;validateDuration()}
    };
    share.addEventListener('aw-live-state',validateDuration);
    panel.oninput=event=>{if(event.target.matches('[data-compile-setting],#bonus-clip-unit'))validateDuration()};
    panel.onclick=event=>{if(event.target.closest('[data-bonus-setting="mode"]'))checkDurations()};
    showCount();
  }catch{status.textContent='Could not read available videos.'}
}
function bonusLibraryPanel(){
  return `<section id="bonus-library" aria-labelledby="bonus-management-title">
      <div class="bonus-head"><div><h3 id="bonus-management-title">Linked sources</h3>
      <p class="mut">Link MP4 and WebM files or folders, including on an external SSD.</p></div>
        <button type="button" class="chip" data-a="swf-tab" data-v="watch">Back to Watch</button></div>
    <section class="bonus-panel" aria-label="Linked sources">
      <div class="bonus-library-toolbar">
        <label class="bonus-search">${ic('search')}<input id="bonus-library-filter" type="search" aria-label="Find a source" placeholder="Search folders or videos"></label>
        <div class="bonus-library-actions">
          <button class="btn" id="bonus-choose-folder" type="button">${ic('folder')}<span>Link folder</span></button>
          <button class="btn alt" id="bonus-choose-files" type="button">${ic('film')}<span>Link videos</span></button>
        </div>
      </div>
      <input id="bonus-folder-picker" type="file" aria-label="Video folder" webkitdirectory multiple hidden>
      <input id="bonus-video-picker" type="file" aria-label="Video files" accept="video/mp4,video/webm,.mp4,.webm" multiple hidden>
      <div class="bonus-library-meta">
        <p class="mut" id="bonus-library-count"></p>
        <p class="mut" id="bonus-folder-status" role="status"></p>
      </div>
      <div id="bonus-library-list" tabindex="0" role="region" aria-label="Linked folders and videos"></div>
    </section>
  </section>`;
}
const bonusVideoName=name=>/\.(mp4|webm)$/i.test(name);
const bonusSourceOrder=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
const sortBonusSources=entries=>entries.slice().sort((a,b)=>bonusSourceOrder.compare(a.name,b.name));
function renderBonusSourceGroups(sources,renderItem,list=false){
  return Object.entries({directory:'Folders',file:'Videos',saved:'Browser copies'}).map(([kind,title])=>{
    const entries=sources.filter(entry=>entry.kind===kind);
    if(!entries.length)return '';
    const content=entries.map(renderItem).join('');
    return `<section class="bonus-source-group"><h5>${title} <span class="mut">(${entries.length})</span></h5>${list?`<ul>${content}</ul>`:content}</section>`;
  }).join('');
}
const watchSubfolderKey=(entry,path)=>entry.id+'::'+path;
const watchDirectKey=(entry,path)=>JSON.stringify([entry.id,path]);
const watchFolderPath=clip=>(clip.watchFolder||'').split('/').slice(1).join('/');
const inWatchFolder=(folder,path)=>!folder||path===folder||path.startsWith(folder+'/');
function watchClipSelected(excluded,entry,path){
  if(excluded.has(entry.id)||excluded.has(watchDirectKey(entry,path)))return false;
  const names=path?path.split('/'):[];
  return names.every((_,i)=>!excluded.has(watchSubfolderKey(entry,names.slice(0,i+1).join('/'))));
}
function selectedWatchClips(library,entry){
  return (entry.files||[]).filter(clip=>watchClipSelected(library.excluded,entry,watchFolderPath(clip)));
}
function watchFolderCounts(entry,excluded){
  const totals=new Map([['',{count:0,selected:0}]]);
  for(const clip of entry.files||[]){
    const path=watchFolderPath(clip),selected=watchClipSelected(excluded,entry,path);
    const parts=path?path.split('/'):[];
    for(let i=0;i<=parts.length;i++){
      const name=parts.slice(0,i).join('/');
      if(!totals.has(name))totals.set(name,{count:0,selected:0});
      const total=totals.get(name);
      total.count++;if(selected)total.selected++;
    }
  }
  return totals;
}
function setWatchFolderSelection(library,entry,folder,enabled){
  const {excluded}=library;
  const blocked=folder?[...new Set((entry.files||[]).map(watchFolderPath))]
    .filter(path=>inWatchFolder(folder,path)?!enabled:!watchClipSelected(excluded,entry,path)):[];
  const directPrefix='['+JSON.stringify(entry.id)+',';
  excluded.delete(entry.id);
  for(const key of excluded)if(key.startsWith(entry.id+'::')||key.startsWith(directPrefix))excluded.delete(key);
  if(!folder){
    if(!enabled)excluded.add(entry.id);
    return;
  }
  for(const path of blocked)excluded.add(watchDirectKey(entry,path));
}
function bindWatchSources(panel,library,savedCount,onChange){
  const section=panel.querySelector('.bonus-watch-sources'),list=section.querySelector('.bonus-watch-source-list');
  const saved={id:'saved-copies',name:'Previously imported videos',kind:'saved'};
  const entries=()=>sortBonusSources(library.entries).concat(savedCount?[saved]:[]);
  const checkbox=(entry,path,label)=>`<label class="row"><input type="checkbox" data-watch-source="${esc(entry.id)}" data-watch-path="${esc(path)}"
    aria-label="Include ${esc(path?entry.name+'/'+path:label)}"><span>${esc(label)}</span><small class="mut" data-watch-source-count></small></label>`;
  function update(){
    const totals=new Map(library.entries.map(entry=>[entry.id,watchFolderCounts(entry,library.excluded)]));
    totals.set(saved.id,new Map([['',{count:savedCount,selected:library.excluded.has(saved.id)?0:savedCount}]]));
    for(const field of list.querySelectorAll('[data-watch-source]')){
      const total=totals.get(field.dataset.watchSource)?.get(field.dataset.watchPath);
      const count=total?.count||0,selected=total?.selected||0;
      field.checked=count>0&&selected===count;
      field.indeterminate=selected>0&&selected<count;
      field.disabled=!count;
      field.parentElement.querySelector('[data-watch-source-count]').textContent=count
        ?`${selected===count?count:selected+' / '+count} ${count===1?'video':'videos'}`
        :library.entries.find(entry=>entry.id===field.dataset.watchSource)?.message||'No videos';
    }
  }
  function refresh(){
    const open=new Set([...list.querySelectorAll('details[open]')].map(node=>node.dataset.watchFolder));
    const sources=entries();
    section.hidden=!sources.length;
    list.innerHTML=renderBonusSourceGroups(sources,entry=>{
      const paths=[...watchFolderCounts(entry,library.excluded).keys()].filter(Boolean).sort(bonusSourceOrder.compare);
      return `<li class="bonus-folder-row">${checkbox(entry,'',entry.name)}
        ${paths.length?`<details class="bonus-subfolders" data-watch-folder="${esc(entry.id)}"${open.has(entry.id)?' open':''}>
          <summary>Subfolders (${paths.length})</summary><div>${paths.map(path=>checkbox(entry,path,path)).join('')}</div></details>`:''}</li>`;
    },true);
    update();
  }
  const changed=()=>{
    ls.set('rq-watch-excluded:'+library.owner,[...library.excluded]);
    update();onChange();
  };
  list.onchange=event=>{
    const field=event.target;
    if(!field.matches('[data-watch-source]'))return;
    const entry=entries().find(entry=>entry.id===field.dataset.watchSource);
    if(!entry)return;
    setWatchFolderSelection(library,entry,field.dataset.watchPath,field.checked);
    changed();
  };
  section.querySelector('[data-watch-select-all]').onclick=()=>{library.excluded.clear();changed()};
  section.querySelector('[data-watch-clear-all]').onclick=()=>{
    library.excluded=new Set(entries().map(entry=>entry.id));changed();
  };
  refresh();
  return {refresh};
}
