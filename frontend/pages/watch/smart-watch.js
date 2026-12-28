let SWF_TAB='link',awFolderTab='choose';
const awBrowsePositions=new Map();
const awLandscape=matchMedia('(orientation:landscape) and (max-height:600px)');
let awCinemaOverride=null;
function awCinemaButton(inPlayer=false){
  return `<button type="button" id="aw-cinema"${inPlayer?'':' class="chip"'} aria-label="Cinema mode" title="Cinema mode" aria-pressed="false">${inPlayer?WATCH_IC.cinema:'Cinema mode'}</button>`;
}
function awLayoutCinema(){
  const view=document.getElementById('aw-watch-view');
  if(!view)return;
  const active=awCinemaOverride??awLandscape.matches;
  view.dataset.cinema=String(active);
  view.querySelector('#aw-cinema')?.setAttribute('aria-pressed',String(active));
}
awLandscape.addEventListener('change',()=>{
  awCinemaOverride=null;
  awLayoutCinema();
});
function awRememberBrowsePosition(){
  if(awBrowsePageActive()&&document.getElementById('aw-browse-source'))awBrowsePositions.set(AW.browseSource,window.scrollY);
}
window.addEventListener('scroll',awRememberBrowsePosition,{passive:true});
function smartWatchPage(){
  awEpornerObserver?.disconnect();
  awSavedThumbnailObserver?.disconnect();
  awWatchFloating?.abort();
  stopBonusClip();
  const owner=bonusQuizOwner(),{run,pending,error}=bonusQuiz;
  if(!owner){clearRestrictedAnimeRun(bonusQuiz);gamesPage();return}
  if(VIEW!=='bonus-quiz'){
    awRememberAnimeWatch();
    awResetPlayback();AW.streamMode='';AW.videoInput='';
    AW.ytId='';AW.ytList='';
    if(awWatchSession?.owner===owner){
      const {owner:_,resume,...selection}=awWatchSession;
      Object.assign(AW,selection,{watchResume:resume});
      if(AW.videoInput&&!AW.streamUrl){AW.playErr='Playback paused. Retry to load the video.';AW.playRetry=true}
    }
  }
  VIEW='bonus-quiz';
  awSmartContext=true;
  awWatchHostedSync();
  awWatchFavoriteSync(owner);
  awWatchHistorySync(owner);
  if(SWF_TAB==='folder')watchSavedAccountSync(owner);
  const playing=run?.bonusOwner===owner;
  const canWatch=!!AW.videoInput;
  if(SWF_TAB==='watch'&&!canWatch)SWF_TAB='link';
  const title=watchPageHeading('Smart Watch Folder');
  const tabs=playing?'':`<div class="set-tabs aw-tabs" role="tablist" aria-label="Smart Watch Folder">${[['link','Browse'],...(canWatch?[['watch','Watch']]:[]),['library','Library'],['folder','Folder'],['downloads','Settings']].map(([k,l])=>`<button type="button" class="chip${SWF_TAB===k?' on':''}" role="tab" aria-selected="${SWF_TAB===k}" data-a="swf-tab" data-v="${k}">${l}</button>`).join('')}</div>${SWF_TAB==='link'?'':'<div class="gap"></div>'}`;
  if(!playing&&SWF_TAB==='link'){
    if(!AW_BROWSE_SOURCES.some(([key])=>key===AW.browseSource))AW.browseSource=AW_BROWSE_SOURCES[0][0];
    const source=AW.browseSource,provider=AW_WATCH_PROVIDERS[source];
    const searchForm=provider.form,query=provider.query()||'';
    const placeholder=source==='imported'?'Search added links…':source!=='p4'&&awFrameSources[source]?'Search this list…':'Search videos…';
    app.innerHTML=`<div class="aw-shell aw-browse-layout">
      ${title}<div class="aw-tabs-bar">${tabs}<div class="aw-tabs-search">
        <input type="search" name="query" maxlength="100" form="${searchForm}" value="${esc(query)}" placeholder="${placeholder}" aria-label="Search by title">
        <button type="submit" class="btn" form="${searchForm}">Search</button>
      </div></div>
      <div class="aw-source-line"><div id="aw-browse-source" class="aw-source-tabs" role="tablist" aria-label="Video source">${AW_BROWSE_SOURCES.map(([key,label])=>
        `<button type="button" id="aw-browse-source-${key}" class="chip${key===source?' on':''}" role="tab"
          aria-controls="aw-browse-panel" aria-selected="${key===source}" tabindex="${key===source?0:-1}" data-source="${key}">${esc(sourceDisplayLabel("watch",owner,key,label))}</button>`).join('')}</div>
      ${source==='imported'?'':'<button type="button" data-a="swf-tab" data-v="downloads" class="chip aw-add-link">+ Add link</button>'}</div>
      <div id="aw-browse-panel" role="tabpanel" aria-labelledby="aw-browse-source-${source}">
        ${provider.render()}
      </div></div>`;
    const sourceTabs=document.getElementById('aw-browse-source');
    const field=app.querySelector('.aw-tabs-search input');
    field.addEventListener('search',()=>{
      if(!field.value&&provider.query())field.form?.requestSubmit();
    });
    app.querySelector('#aw-browse-panel').addEventListener('click',event=>{
      if(!event.target.closest('[data-clear-query]'))return;
      field.value='';
      field.form?.requestSubmit();
      app.querySelector('.aw-tabs-search input')?.focus({preventScroll:true});
    });
    app.querySelector('.aw-browse-layout').addEventListener('submit',event=>{
      if(event.target.id!==searchForm)return;
      awBrowsePositions.delete(source);
      window.scrollTo(0,0);
    },true);
    const selected=sourceTabs.querySelector('[aria-selected=true]');
    if(selected&&selected.offsetLeft+selected.offsetWidth>sourceTabs.clientWidth){
      sourceTabs.scrollLeft=selected.offsetLeft-sourceTabs.offsetLeft-(sourceTabs.clientWidth-selected.offsetWidth)/2;
    }
    const changeSource=next=>{
      if(next===source)return;
      awRememberBrowsePosition();
      AW.browseSource=next;
      smartWatchPage();
      document.getElementById('aw-browse-source-'+next)?.focus({preventScroll:true});
    };
    sourceTabs.onclick=event=>{
      const button=event.target.closest('[data-source]');
      if(button)changeSource(button.dataset.source);
    };
    sourceTabs.onkeydown=event=>{
      const index=AW_BROWSE_SOURCES.findIndex(([key])=>key===source);
      const last=AW_BROWSE_SOURCES.length-1;
      const next={ArrowLeft:(index+last)%(last+1),ArrowRight:(index+1)%(last+1),Home:0,End:last}[event.key];
      if(next===undefined)return;
      event.preventDefault();
      changeSource(AW_BROWSE_SOURCES[next][0]);
    };
    awHentaiCityObserver?.disconnect();
    awUploadDateObserver?.disconnect();
    provider.bind();
    provider.load();
    window.scrollTo(0,awBrowsePositions.get(source)||0);
    return;
  }
  if(!playing&&SWF_TAB==='watch'){
    awRememberWatch();
    const epornerWatch=AW.videoInput.startsWith(AW_EPORNER)?awOfficialEmbed(awWebUrl(AW.videoInput))?.watch:'';
    const cloud=awCloudVideoUrl(AW.videoInput);
    const frame=awFrameLink(awWebUrl(AW.videoInput));
    const downloadSource=frame?'':cloud?awCloudMediaUrl(AW.streamUrl,cloud):epornerWatch||awDownloadUrl(AW.providerWatch||AW.videoInput);
    const inlineExport=!!(downloadSource&&(cloud||epornerWatch));
    const fromLibrary=AW.browseSelection?.source==='library';
    app.innerHTML=`<div id="aw-watch-view" data-cinema="false">
      <div class="aw-watch-chrome">${title}${tabs}</div>
      <div class="aw-shell">
        <div class="aw-watch-toolbar">
          <button type="button" class="chip" data-a="swf-tab" data-v="${fromLibrary?'library':'link'}">← ${fromLibrary?'Back to Library':'Back to Browse'}</button>
          ${AW.streamUrl&&['embed','yt'].includes(AW.streamMode)?awCinemaButton():''}
        </div>
        <section class="zone aw-watch-stage">
          ${awWatchIsLoading()&&!AW.streamUrl?awWatchLoadingHTML(true):awPlayerHTML()}
          <div class="aw-watch-meta">
            ${awPlaybackStatusHTML()}
            ${awBrowseSelection()?.title?`<h3 class="aw-watch-title">${esc(awBrowseSelection().title)}</h3>`:''}
            <div class="aw-watch-actions">
              ${AW.streamMode!=='episode'||!AW.streamUrl?`<div class="aw-watch-navigation" role="group" aria-label="Video navigation">
                <button type="button" class="chip" id="aw-watch-previous" data-a="aw-watch-select" aria-label="Previous video" disabled>${MUSIC_IC.prev}<span>Previous</span></button>
                <button type="button" class="chip" id="aw-watch-next" data-a="aw-watch-select" aria-label="Next video" disabled><span>Next</span>${MUSIC_IC.next}</button>
              </div>`:''}
              ${awFavoriteButton()}
              ${inlineExport?`<button type="button" class="btn" id="aw-export" aria-expanded="false" aria-controls="aw-link-download">Export video</button>`:''}
              ${epornerWatch?`<button type="button" class="chip" data-a="aw-copy-download">Copy download link</button>`:''}
              ${['episode','embed'].includes(AW.streamMode)&&AW.streamUrl?`<button type="button" class="chip aw-float-button" id="aw-link-float" aria-controls="aw-link-player" aria-pressed="false">Floating player</button>`:''}
            </div>
            ${epornerWatch?`<input id="aw-copy-download-url" aria-label="Download page link" value="${esc(epornerWatch)}" readonly hidden>
              <div id="aw-copy-download-status" class="mut" role="status"></div>`:''}
            ${inlineExport?`<div id="aw-link-download" hidden>${awDownloadFormHTML(downloadSource)}</div>`:
              downloadSource?`<details class="aw-more" id="aw-link-download"><summary>Export video</summary>${awDownloadFormHTML(downloadSource)}</details>`:''}
          </div>
        </section>
        <div id="aw-watch-episodes">${awWatchEpisodesHTML()}</div>
        ${mediaLoadingBadge('Loading video…',{hidden:!awWatchIsLoading(),playback:true})}
      </div>
    </div>`;
    awLayoutCinema();
    document.getElementById('aw-cinema')?.addEventListener('click',()=>{
      const view=document.getElementById('aw-watch-view');
      if(!view)return;
      awCinemaOverride=view.dataset.cinema!=='true';
      awLayoutCinema();
    });
    awBindVideoForm();
    awBindCtl();
    awBindWatchFloating();
    awUpdateWatchQueueButtons();
    const downloadForm=document.getElementById('aw-download-form');
    if(downloadForm)awBindDownloadForm(downloadForm,{
      hosted:!cloud,trigger:document.getElementById('aw-export'),
      playerFiles:inlineExport?()=>awPlayerDownloads(cloud):null,
      allowed:()=>awLinkPageActive()&&bonusQuizOwner()===owner
    });
    if(AW.videoInput)void awFindWatchEpisodes();
    return;
  }
  if(!playing&&SWF_TAB==='library'){
    app.innerHTML=`${title}${tabs}${awFavoriteLibraryHTML(awFavorites(owner))}`;
    awBindFavoriteLibrary();
    if(AW.smartLibraryTab!=='history')void awFillFavoriteImages();
    return;
  }
  if(!playing&&SWF_TAB==='downloads'){
    app.innerHTML=`${title}${tabs}<div class="aw-shell aw-preferences">${awPasteVideoHTML(true)}${sourceLabelSettingsHTML("watch",owner,AW_BROWSE_SOURCES)}</div>`;
    awBindPasteVideo(true);
    return;
  }
  const folderTabs=!playing&&!pending?`<div class="aw-folder-shell"><div class="set-tabs" role="tablist" aria-label="Folder sections">${[['choose','Choose videos'],['saved','Saved compilations']].map(([key,label])=>
    `<button type="button" class="chip${key===awFolderTab?' on':''}" role="tab" aria-selected="${key===awFolderTab}" data-a="swf-folder-tab" data-v="${key}">${label}</button>`).join('')}</div></div><div class="gap"></div>`:'';
  if(!playing&&!pending&&awFolderTab==='choose'&&watchLive&&!watchLive.host){
    app.innerHTML=`${title}${tabs}${folderTabs}<div id="aw-live-watch-inline"></div>`;
    document.getElementById('aw-live-watch-inline').append(watchLive.dialog);
    return;
  }
  if(!playing&&!pending&&awFolderTab==='saved'){
    app.innerHTML=`${title}${tabs}${folderTabs}<section class="zone aw-folder-shell" id="aw-saved-compilations"></section>`;
    awRenderSavedCompilations(owner);
    return;
  }
  const body=playing?watchPlayerHTML(run):pending
    ?'<div class="row"><p class="mut" role="status">Checking selected videos…</p><button type="button" class="chip" data-a="restricted-anime-cancel">Cancel</button></div>'
    :bonusQuizSetup();
  app.innerHTML=`${title}${tabs}${folderTabs}<section class="zone${playing?'':' aw-folder-shell'}">${body}<p class="mut" role="status">${esc(error)}</p></section>`;
  bonusPlayer=app.querySelector('#bonus-player');
  if(bonusPlayer)playWatchPlaylist(run);
  renderBonusExport();
  const bonusPanel=app.querySelector('#bonus-quiz');
  if(bonusPanel){
    bindBonusPhone(bonusPanel);
    const clipUnit=bonusPanel.querySelector('#bonus-clip-unit'),clipLength=bonusPanel.querySelector('#bonus-clip-length');
    let previousUnit=clipUnit?.value;
    if(clipUnit&&clipLength)clipUnit.oninput=()=>{
      const seconds=Math.round(clipLength.valueAsNumber*(previousUnit==='min'?60:1));
      previousUnit=clipUnit.value;
      clipLength.step=previousUnit==='min'?'any':'1';
      clipLength.min=previousUnit==='min'?'0.01':'1';
      if(Number.isFinite(seconds))clipLength.value=clipUnitValue(seconds,previousUnit);
      ls.set(CLIP_UNIT_KEY,previousUnit);
    };

    bonusPanel.addEventListener('click',event=>{
      const choice=event.target.closest('[data-bonus-setting]');
      if(!choice)return;
      const setting=choice.dataset.bonusSetting;
      bonusQuiz[setting]=choice.value;
      for(const button of choice.parentElement.querySelectorAll('button')){
        button.classList.toggle('on',button===choice);
        button.setAttribute('aria-pressed',button===choice);
      }
      bonusPanel.querySelector('#bonus-compile-options').hidden=bonusQuiz.mode!=='compile';
      bonusPanel.querySelector('[data-a="restricted-anime-bonus"]').textContent=bonusQuiz.mode==='compile'?'Compile':'Play videos';
    });
    refreshBonusPlay();
  }
}

function watchPageHeading(name){
  return `<div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap">
    <button type="button" class="backbtn" data-a="fun-overview" title="Back" aria-label="Back">${ic('chevl')}</button>
    <h2 class="aw-page-title" style="margin:0">${esc(name)}</h2></div>`;
}
function videoShrinkPage(){
  if(!bonusQuizOwner())return;
  VIEW='video-shrink';
  app.innerHTML=watchPageHeading('Make smaller')+`
    <div class="set-tabs" role="group" aria-label="Video tools">
      <button type="button" id="shrink-tab" aria-pressed="true" class="chip on">Make smaller</button>
      <button type="button" id="convert-tab" aria-pressed="false" class="chip">YouTube</button>
    </div>
    <div id="video-shrink">${pageLoader()}</div>
    <form id="yt-convert" hidden>
      <h3>Convert a YouTube video</h3>
      <p class="mut">Use videos you own or have permission to convert. The link goes to your connected downloader.</p>
      <div style="display:flex;align-items:end;gap:12px;flex-wrap:wrap">
        <label style="flex:1 1 18rem;min-width:0">YouTube link
          <input name="link" required style="width:100%" placeholder="https://www.youtube.com/watch?v=…" inputmode="url"></label>
        <label>Format<select name="format" style="display:block"><option value="mp4">MP4 · Video</option><option value="mp3">MP3 · Audio</option><option value="m4a">M4A · Audio</option></select></label>
        <button type="submit" class="btn primary">Convert &amp; download</button>
        <button type="button" class="chip" hidden>Cancel</button>
      </div>
      <p role="status" class="mut"></p>
    </form>`;
  const form=document.getElementById('yt-convert');
  const tabs=['shrink-tab','convert-tab'].map(id=>document.getElementById(id));
  tabs.forEach((tab,index)=>tab.onclick=()=>{
    el.hidden=!!index;form.hidden=!index;
    tabs.forEach(item=>{item.classList.toggle('on',item===tab);item.setAttribute('aria-pressed',String(item===tab))});
  });
  form.onsubmit=event=>{event.preventDefault();awConvertVideo(form)};

  const el=document.getElementById('video-shrink');
  const mount=()=>{if(el.isConnected&&VIEW==='video-shrink'&&bonusQuizOwner())window.shrinkMount(el)};
  if(window.shrinkMount){mount();return}
  const script=document.createElement('script');
  script.src='./frontend/js/video-shrink.js?v=3';
  script.onload=mount;
  script.onerror=()=>{
    script.remove();
    el.innerHTML='<p class="mut">Could not load the video tool.</p><button class="chip" type="button">Retry</button>';
    el.querySelector('button').onclick=videoShrinkPage;
  };
  document.head.append(script);
}
async function awConvertVideo(form){
  const status=form.querySelector('[role=status]'),submit=form.querySelector('[type=submit]'),cancel=form.querySelector('[type=button]');
  if(submit.disabled)return;
  const id=awYouTube(form.elements.link.value.trim())?.id,format=form.elements.format.value;
  if(!id){status.textContent='Paste a link to one YouTube video.';return}
  const owner=bonusQuizOwner(),controller=new AbortController();
  const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(250000)]);
  cancel.onclick=()=>controller.abort();
  cancel.hidden=false;
  submit.disabled=form.elements.link.disabled=form.elements.format.disabled=true;
  status.textContent='Checking video…';
  const active=()=>form.isConnected&&owner&&owner===bonusQuizOwner()&&!signal.aborted;
  try{
    const config=await awHostedConfigReady();
    if(!active())return;
    if(!config)throw new Error('Connect your downloader in Settings → Connections.');
    const {title,files}=await awFindHostedVideos('https://www.youtube.com/watch?v='+id,config,signal);
    if(!active())return;
    const file=files.find(f=>/\.mp4$/i.test(f.filename));
    if(!file)throw new Error('No compatible MP4 stream was available for this video.');
    if(format==='mp4'){
      const frame=document.createElement('iframe');
      frame.setAttribute('sandbox','allow-downloads');
      frame.referrerPolicy='no-referrer';frame.hidden=true;frame.src=file.hosted;
      document.body.appendChild(frame);
      setTimeout(()=>frame.remove(),600000);
    }else{
      status.textContent='Preparing audio…';
      const response=await fetch(config.endpoint+'/convert-audio',{method:'POST',signal,
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+config.token},
        credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',body:JSON.stringify({ticket:file.ticket,format})});
      if(response.status===404)throw new Error('Update your connected downloader to enable audio conversion.');
      const type=format==='mp3'?'audio/mpeg':'audio/mp4';
      if(!response.ok||!response.headers.get('content-type')?.startsWith(type))throw new Error('Audio conversion failed. Check that your downloader supports audio or try a shorter video.');
      const audio=new Blob(await awReadLimited(response,128*1024*1024,'Audio exceeds 128 MB.'),{type});
      if(!audio.size)throw new Error('No audio received.');
      if(!active())return;
      const a=document.createElement('a');
      a.href=URL.createObjectURL(audio);
      a.download=(title||id).replace(/[^\p{L}\p{N}._() -]/gu,'_').slice(0,110)+'.'+format;
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    }
    status.textContent='Download requested. Check your browser downloads for progress.';
  }catch(error){status.textContent=error.message||'Conversion failed.'}
  finally{
    if(signal.aborted)status.textContent=controller.signal.aborted?'Cancelled.':'Conversion timed out.';
    cancel.hidden=true;
    submit.disabled=form.elements.link.disabled=form.elements.format.disabled=false;
  }
}
