function awPlaybackStatusHTML(inPlayer=false){
  const smart=awLinkPageActive();
  if(smart&&!inPlayer&&AW.streamMode==='episode'&&AW.streamUrl)return '';
  const loading=awWatchIsLoading();
  const message=`<p id="aw-playback-status" class="mut" role="status"${AW.playErr&&!loading?'':' hidden'}>${loading?'':esc(AW.playErr)}</p>`;
  if(!smart)return message+mediaLoadingBadge('Loading video…',{hidden:!AW_WATCH_LOADING_MESSAGES.has(AW.playErr),playback:true});
  const retry=`<button id="aw-playback-retry" type="button" class="chip" data-a="aw-hc-retry"${AW.playRetry?'':' hidden'}>Retry playback</button>`;
  return inPlayer?`<div class="aw-player-notice"${AW.playRetry?'':' hidden'}>${message}${retry}</div>`:message+retry;
}
const awLocalVideoHTML=()=>`<button type="button" class="chip" id="aw-choose-video">Open video file</button><input id="aw-local-video" type="file" accept="video/mp4,video/webm,.mp4,.webm" hidden>`;
function awBindVideoForm(){
  const form=document.getElementById('aw-video-form');
  if(form){
    form.onsubmit=event=>{
      event.preventDefault();awPlayVideoInput(document.getElementById('aw-yt-url').value.trim());
    };
    const localVideo=document.getElementById('aw-local-video');
    document.getElementById('aw-choose-video').onclick=()=>localVideo.click();
    localVideo.onchange=event=>{
      const file=event.target.files?.[0];
      if(!file||!/\.(mp4|webm)$/i.test(file.name))return;
      awResetPlayback();AW.streamMode='episode';AW.streamUrl=AW.localUrl=URL.createObjectURL(file);
      awRedrawPlayback();
    };
  }
  awRenderEpisodePlayer();
  const badge=app.querySelector('[data-media-playback-loading]');
  const frame=app.querySelector('.aw-player iframe');
  if(badge&&frame&&!AW.playRetry){
    badge.hidden=false;
    frame.addEventListener('load',()=>{badge.hidden=true},{once:true});
  }
}
function animeWatchPage(){
  awCatalogObserver?.disconnect();awCatalogObserver=null;
  let catalogItems;

  if(VIEW!=='anime-watch'){
    if(awLinkPageActive())awParkWatchPlayer();
    if(awSmartContext){
      awSmartContext=false;
      awResetPlayback();AW.ytId='';AW.ytList='';AW.watch=null;AW.sel=null;AW.streamMode='';
      if(awAnimeSession&&awAnimeSession.owner===SY.user?.uid){
        const {owner,resume,...selection}=awAnimeSession;
        Object.assign(AW,selection,{streamMode:'yt',controlSwitch:resume});
      }
    }
  }
  if(VIEW!=='anime-watch'&&AW.tab==='full'&&awAnimeSession?.resume.id===AW.ytId)AW.controlSwitch=awAnimeSession.resume;
  VIEW='anime-watch';
  if(!canMediaAdmin()){app.innerHTML=mediaDeniedHTML('Anime Watch');return}
  const lib=awLib();
  if(AW.sel?.privateOwner)AW.sel=null;
  if(AW.sel){
    const m=AW.sel,saved=lib[m.id],prog=saved?.progress||0;
    const ytMuse='https://www.youtube.com/results?search_query='+encodeURIComponent(m.title+' Muse Asia');
    const ytAni='https://www.youtube.com/results?search_query='+encodeURIComponent(m.title+' Ani-One');
    const crUrl='https://www.crunchyroll.com/search?q='+encodeURIComponent(m.title);
    const ye=AW.ytEps||[],yf=AW.ytFull||[],curI=ye.findIndex(e=>e.id===AW.ytId),curF=yf.find(e=>e.id===AW.ytId);
    const epLbl=e=>'Ep '+e.ep+(e.to?'–'+e.to:''),fullLbl=e=>/season\s*(\d+)/i.test(e.title)?'Season '+e.title.match(/season\s*(\d+)/i)[1]+' (all)':'All episodes';
    const fullEpisodes=`<section class="zone aw-episode-options">
      <div class="aw-ep-head"><h3>Episodes</h3>${curI>=0?`<div class="aw-ep-nav"><button type="button" class="chip" data-a="aw-yt-ep" data-v="${curI-1}"${curI<1?' disabled':''} aria-label="Previous episode">‹</button><span>${epLbl(ye[curI])}</span><button type="button" class="chip" data-a="aw-yt-ep" data-v="${curI+1}"${curI>=ye.length-1?' disabled':''} aria-label="Next episode">›</button></div>`:curF?`<span class="mut">${esc(fullLbl(curF))}</span>`:''}</div>
      ${AW.ytEpsBusy?'<p class="mut">Finding free episodes…</p>':ye.length||yf.length?`${yf.length?`<div class="aw-eps-full">${yf.map((e,i)=>`<button type="button" class="aw-full${AW.ytId===e.id?' on':''}" data-a="aw-yt-full" data-v="${i}" title="${esc(e.title)}">▶ ${esc(fullLbl(e))}${e.len?` <span class="mut">${esc(e.len)}</span>`:''}</button>`).join('')}</div>`:''}${ye.length?`<div class="aw-ep-grid">${ye.map((e,i)=>`<button type="button" class="aw-ep${AW.ytId===e.id?' on':''}" data-a="aw-yt-ep" data-v="${i}" title="${esc(e.title)}" aria-label="${epLbl(e)}">${e.ep}${e.to?'–'+e.to:''}</button>`).join('')}</div>`:''}<p class="mut aw-ep-note">Free official uploads. Turn on CC in the player for subtitles.</p>`:`<p class="mut">${esc(AW.ytEpsMsg||'No free episodes found.')}</p>`}
      <details class="aw-more"><summary>Other ways to watch</summary>
        ${AW.licensed.length?`<div class="aw-eps">${AW.licensed.map((episode,i)=>awYouTube(episode.url)?`<button type="button" class="chip" data-a="aw-licensed-play" data-v="${i}">${esc(episode.title)}</button>`:'').join('')}</div>`:''}
        ${awVideoForm()}
        <div class="row aw-file-row">${awLocalVideoHTML()}</div>
      </details>
    </section>`;
    app.innerHTML=`<div class="aw-shell">
      <div class="dashboard-head"><div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap"><button type="button" class="backbtn" data-a="aw-back" aria-label="Back to Anime">${ic('chevl')}</button><h2>${esc(m.title)}</h2></div></div>
      ${awPlayerHTML(m)}
      ${awPlaybackStatusHTML()}
      ${fullEpisodes}
      <div class="row" style="gap:6px;flex-wrap:wrap">
        <button type="button" class="btn${saved?' alt':''}" data-a="aw-toggle-lib">${saved?'★ In Library':'＋ Add to Library'}</button>
        <button type="button" class="chip" data-a="aw-ep-plus">＋1 Ep (${prog}${m.episodes?' / '+m.episodes:''})</button>
        ${bonusQuizOwner()?'<button type="button" class="chip" data-a="aw-download-current">Download</button>':''}
        ${m.trailer?`<button type="button" class="chip${AW.streamMode==='trailer'?' on':''}" data-a="aw-mode-trailer">Trailer</button>`:''}
      </div>
      ${AW.themes.length?`<section class="zone"><b style="display:block;margin-bottom:8px">OP / ED HD Clips (AnimeThemes)</b><div class="row" style="gap:6px;flex-wrap:wrap">${AW.themes.map((th,i)=>`<button type="button" class="chip${AW.streamMode==='clip'&&AW.streamUrl===th.link?' on':''}" data-a="aw-clip" data-v="${i}">${esc(th.label)} · ${esc(th.title)}</button>`).join('')}</div></section>`:''}

      <section class="zone"><div class="aw-hero">${m.cover?`<img src="${esc(m.cover)}" alt="">`:''}<div><b>${esc(m.title)}</b><p class="mut" style="margin:4px 0 8px;font-size:13px">${[m.score?`★ ${m.score}%`:'',m.episodes?`${m.episodes} eps`:'',m.nextEp?`Ep ${m.nextEp.episode} ${awWhen(m.nextEp.timeUntilAiring)}`:''].filter(Boolean).join(' · ')}</p><div class="row" style="gap:4px;margin-bottom:8px">${(m.genres||[]).map(g=>`<span class="tag">${esc(g)}</span>`).join('')}</div><p style="margin:0;font-size:13.5px;line-height:1.5;color:var(--mut)">${esc((m.desc||'No synopsis available.').slice(0,480))}</p></div></div></section>
    </div>`;
    awBindVideoForm();
    return;
  }
  const canWatch=!!AW.watch&&!!AW.ytId;
  const tabs=[['catalog','Browse'],...(canWatch?[['full','Watch']]:[]),['library','Library & History'],['providers','Anime list'],['streams','Settings']];
  if(AW.tab==='link')AW.tab='streams'; // the link box moved into Settings
  if(!tabs.some(([id])=>id===AW.tab))AW.tab='catalog';
  let body='';
  if(AW.tab==='providers')body=awAnimeListHTML();
  else if(AW.tab==='streams'){
    body=awPasteVideoHTML()+(AW.pastedVideo&&AW.videoInput===AW.pastedVideo?
      `<section class="zone">${awPlaybackStatusHTML()}${awPlayerHTML()}</section>`:'')+`<section class="zone"><h3 style="margin:0 0 6px">Watch history</h3><p class="mut" style="margin:0 0 10px;font-size:13.5px">Saved on this device only. ${awHist().length} item${awHist().length===1?'':'s'} now.</p><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><label class="mut" for="aw-hist-keep">Auto-delete after</label><select id="aw-hist-keep">${[['0','Never'],['7','7 days'],['30','30 days'],['90','90 days'],['365','1 year']].map(([v,l])=>`<option value="${v}"${(localStorage.getItem('amlq-aw-hist-keep')||'0')===v?' selected':''}>${l}</option>`).join('')}</select><button type="button" class="chip" data-a="aw-hist-clear"${awHist().length?'':' disabled'}>Clear history now</button></div></section>`;
  }else if(AW.tab==='full'&&AW.watch){
    const w=AW.watch,eps=awWatchEpisodeGrid(w),saved=awLib()['yt:'+w.id];
    body=`<div class="aw-watch">
      ${awPlayerHTML()}${awPlaybackStatusHTML()}
      <div class="aw-watch-info"><div class="aw-watch-t"><h3>${esc(awAnimeTitle(w.name,w.title))}</h3><p class="mut" id="aw-watch-episode-meta">${awWatchEpisodeMeta(w)}</p></div>
        <div class="aw-watch-acts"><span class="aw-watch-acts" id="aw-watch-episode-nav">${awWatchNavigationHTML(w,eps)}</span><button type="button" class="chip${saved?' on':''}" data-a="aw-w-lib">${saved?'★ In Library':'＋ Library'}</button></div></div>
      ${w.full?'':`<section class="zone aw-episode-options"><div class="aw-ep-head"><h3>Episodes</h3><span class="mut" id="aw-watch-episode-count">${AW.watchEpsBusy?'Finding more…':eps.length+' found'}</span></div><div class="aw-ep-grid" id="aw-watch-episode-grid">${awWatchEpisodeGridHTML(w,eps)}</div><p class="mut aw-ep-note">Turn on CC for subtitles.</p>
        <div class="aw-episode-channels" id="aw-exact-results" aria-live="polite">${awEpisodeChannelsHTML(w)}</div></section>`}
      ${awRelatedSeasonsHTML(w)}
    </div>`;
  }else if(AW.tab==='full'){
    body='<section class="zone"><p class="mut">Choose an anime from Browse, Library, or History.</p><button type="button" class="btn" data-a="aw-tab" data-v="catalog">Browse anime</button></section>';
  }else if(AW.tab==='catalog'){
    const latest=AW.faView==='latest',movies=AW.faView==='movies',imported=AW.faView==='imported',all=AW.faView==='all';
    const fqq=(AW.faQ||'').trim(),fq=fqq.toLowerCase();
    if(movies){
      if(!AW.movieLoaded&&!AW.movieBusy){
        if(fqq)void awLoadAnimeMovies([fqq+' official anime movie',fqq+' full anime movie']);
        else void awLoadMore();
      }
    }else if(latest){if(!AW.ltLoaded&&!AW.ltBusy)awLoadLatest()}
    else if(!imported&&!AW.faLoaded&&!AW.faBusy)awLoadFullAnime();
    if(all&&!fqq){
      if(!AW.ltLoaded&&!AW.ltBusy)awLoadLatest();
      if(!AW.movieLoaded&&!AW.movieBusy)void awLoadAnimeMovies(awMovieQueries('','').slice(0,4));
    }
    const src=awCatalogVideos();
    const faCats=[['','All'],['sub','Sub'],['dub','Dub'],['chinese','Chinese']];
    if(AW.faCh&&!AW_CAT_LABELS[AW.faCh])AW.faCh='';
    let shown=src.filter(x=>{
      if(AW.faSeasonFilter){
        const candidate=awEpisodeIdentity(x.name);
        return candidate.title===AW.faSeasonFilter.title&&(candidate.season||1)===AW.faSeasonFilter.season;
      }
      return (!fq||x.title.toLowerCase().includes(fq)||(imported&&x.ch.toLowerCase().includes(fq)))&&awMatchesChannel(x,AW.faCh)&&awMatchesYear(x,AW.faYear||'');
    });
    const so=AW.faSort||(latest?'new':'');
    if(so==='new')shown=[...shown].sort((a,b)=>a.days-b.days);else if(so==='old')shown=[...shown].sort((a,b)=>b.days-a.days);else if(so==='az')shown=[...shown].sort((a,b)=>a.name.localeCompare(b.name));else if(so==='long')shown=[...shown].sort((a,b)=>awSecs(b.len)-awSecs(a.len));
    const faBar=`<div class="aw-fa-bar"><select id="aw-fa-kind" aria-label="Type">${[['all','All types'],['','Full series'],['latest','Episodes'],['movies','Movies'],['imported','Added links']].map(([k,l])=>`<option value="${k}"${(AW.faView||'')===k?' selected':''}>${l}</option>`).join('')}</select>
      <select id="aw-fa-sort" aria-label="Sort">${[['','Sort: default'],['new','Newest'],['old','Oldest'],['az','A–Z'],['long','Longest']].filter(([k])=>!(latest&&k==='')).map(([k,l])=>`<option value="${k}"${so===k?' selected':''}>${l}</option>`).join('')}</select>
      <select id="aw-fa-ch" aria-label="Language">${faCats.map(([k,l])=>`<option value="${k}"${(AW.faCh||'')===k?' selected':''}>${l}</option>`).join('')}</select>
      <button type="button" id="aw-fa-yr-btn" class="chip aw-yr-btn${AW.faYear?' on':''}" aria-haspopup="dialog">${ic('calendar')}<span>${AW.faYear?esc(AW.faYear):'All years'}</span></button></div>`;
    const busyNow=!imported&&(AW.epSearchBusy||(all?AW.faBusy||AW.ltBusy||AW.movieBusy:movies?AW.movieBusy:latest?AW.ltBusy:AW.faBusy));
    const load=awCatalogState(),limit=AW.faVisible||100,remote=!imported&&!fqq&&!load.done;
    const manual=shown.length<=limit&&(load.retry||busyNow||AW.moreBusy);
    const canExtend=shown.length>limit||remote;
    catalogItems=shown;
    body=`      <div class="mg-sec-h" style="margin:2px 0 10px"><p class="mut" style="margin:0;font-size:13px">${imported?'Videos you added from YouTube.':'Free anime from official YouTube channels. Turn on CC for subtitles.'}</p><span class="mut" style="white-space:nowrap;font-weight:600">${shown.length} found</span></div>
      ${faBar}
      ${imported?`<p class="mut" role="status">${esc(AW.faImportStatus||'Add a YouTube channel or video in Settings.')}</p>`:!fqq?awCatalogHighlights(shown):''}
      ${shown.length?`<div class="mg-sec-h"><h3>${fqq?'Results':imported?'Imported videos':movies?'Movies':latest?'Episodes':all?'All anime':'Full series'}</h3><span class="mut">${shown.length} found</span></div>`:''}
      <div id="aw-watch-grid" class="aw-fa-grid">${shown.slice(0,limit).map(video=>imported?`<div class="aw-favorite-card">${awCatalogCard(video)}<button type="button" class="chip" data-a="aw-remove-import" data-v="${esc(video.id)}" aria-label="Remove ${esc(video.name)}">Remove</button></div>`:awCatalogCard(video)).join('')}</div>
      ${!shown.length?`<p class="mut">${imported?'No imported videos match.':busyNow||AW.moreBusy?'Looking for videos…':esc(AW.faCh||AW.faYear?'No matching anime found for this filter.':(movies?AW.movieErr||'No matching movies found.':AW.faErr||'No matching anime found.'))}</p>`:''}
      ${AW.moreBusy?pageLoader('Loading more…'):busyNow?mediaLoadingBadge(fqq?'Searching anime…':'Loading videos…'):''}
      ${canExtend&&!AW.moreBusy?`<div class="aw-pager" id="aw-scroll-more"${remote?' data-remote="true"':''}${manual?' data-manual="true"':''}><button type="button" class="chip"${AW.moreBusy||busyNow?' disabled':''}>${!shown.length&&!busyNow&&(movies?AW.movieErr:AW.faErr)?'Try again':'Load more'}</button></div>`:''}`;

  }else if(AW.tab==='library'&&AW.libraryTab==='history'){
    const h=awHist(),hp=x=>{const p=awPos(x.vid);return{title:awSeriesName(x.m.title),at:x.at||0,pc:p.d?p.t/p.d*100:0}};
    const seenS=new Map();h.forEach((x,i)=>{const k=awSeriesName(x.m.title).toLowerCase();const o=seenS.get(k);if(!o||(x.at||0)>(o.at||0))seenS.set(k,{...x,i})});
    const hs=awListApply('h',[...seenS.values()],hp);
    body=`<section class="zone">
      <div class="aw-library-tabs">${awLibraryTabs('aw-anime-library-tab',AW.libraryTab,'Library and history')}</div>
      ${h.length?`${awListBar('h',AW_LIST_SORTS,AW_LIST_FILTERS)}${hs.length?`<div class="aw-fa-grid">${hs.map(x=>{const yt=String(x.m.id).startsWith('yt:');return awCardHTML('aw-hist-open',x.i,yt?'https://i.ytimg.com/vi/'+x.vid+'/mqdefault.jpg':x.m.cover||'https://i.ytimg.com/vi/'+x.vid+'/mqdefault.jpg',awAnimeTitle(awSeriesName(x.m.title),x.m.rawTitle||x.m.title),[x.lbl==='Movie'?'Movie':awEpAt(x.vid)?'Ep '+awEpAt(x.vid):x.lbl,awAgo(x.at)].filter(Boolean).join(' · '),x.vid)}).join('')}</div>`:'<p class="mut">Nothing matches.</p>'}`
        :'<p class="mut">Nothing watched yet. Episodes you play will show up here.</p>'}
    </section>`;
  }else if(AW.tab==='library'){
    body=awAnimeLibraryHTML(lib);
  }
  app.innerHTML=`<div class="aw-shell">
    ${NEW_DESIGN?`<div class="dashboard-head"><div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap"><button type="button" class="backbtn" data-a="fun-overview" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>Anime Watch</h2></div></div>`:'<h2 class="aw-page-title">Anime Watch</h2>'}
    <div class="aw-tabs-bar"><div class="set-tabs aw-tabs" role="tablist" aria-label="Anime Watch">${tabs.map(([k,l])=>`<button type="button" class="chip${AW.tab===k?' on':''}" role="tab" aria-selected="${AW.tab===k}" data-a="aw-tab" data-v="${k}">${l}</button>`).join('')}</div>${AW.tab==='catalog'?`<div class="aw-tabs-search"><input id="aw-fa-q" type="search" maxlength="80" placeholder="Search anime…" value="${esc(AW.faQ||'')}" aria-label="Search anime"><button type="button" class="btn" data-a="aw-fa-search"${(AW.faView==='movies'?AW.movieBusy:AW.faBusy)?' disabled':''}>Search</button></div>`:''}</div>
    ${body}
  </div>`;
  bindMediaDirectory();
  if(AW.tab==='providers')awBindAnimeList();
  awBindPasteVideo(false);
  awBindVideoForm();
  awBindCtl();
  awBindAnimeLibrary();
  if(catalogItems)awBindAnimeCatalog(catalogItems);
  if(document.getElementById('aw-exact-results')){
    const watch=AW.watch;
    queueMicrotask(()=>{if(AW.watch===watch&&VIEW==='anime-watch'&&AW.tab==='full')awFindMissingNext(watch)});
  }

  const hk=document.getElementById('aw-hist-keep');if(hk)hk.onchange=()=>{localStorage.setItem('amlq-aw-hist-keep',hk.value);animeWatchPage()};
  for(const k of ['h','lib']){
    const q=document.getElementById('aw-'+k+'-q');if(q)q.oninput=()=>{AW[k+'Q']=q.value;const pos=q.selectionStart;animeWatchPage();const n=document.getElementById('aw-'+k+'-q');n.focus();n.setSelectionRange(pos,pos)};
    const so=document.getElementById('aw-'+k+'-sort');if(so)so.onchange=()=>{AW[k+'Sort']=so.value;animeWatchPage()};
    const f=document.getElementById('aw-'+k+'-f');if(f)f.onchange=()=>{AW[k+'F']=f.value;animeWatchPage()};
  }
  const fkind=document.getElementById('aw-fa-kind');if(fkind)fkind.onchange=()=>{if(AW.faSeasonFilter)AW.faQ='';AW.faSeasonFilter=null;AW.faVisible=100;AW.faView=fkind.value;AW.faSort='';animeWatchPage()};
  const fso=document.getElementById('aw-fa-sort');if(fso)fso.onchange=()=>{AW.faSort=fso.value;AW.faVisible=100;animeWatchPage()};
  const fch=document.getElementById('aw-fa-ch');if(fch)fch.onchange=()=>{AW.faCh=fch.value;AW.faVisible=100;animeWatchPage();if(AW.faCh&&!awCatalogState().cursor)void awLoadMore()};
  const fyr=document.getElementById('aw-fa-yr-btn');if(fyr)fyr.onclick=()=>{awOpenYearPicker(awCatalogVideos())};
  const fq=document.getElementById('aw-fa-q');
  if(fq){fq.oninput=()=>{AW.faSeasonFilter=null;AW.faQ=fq.value;AW.faVisible=100;const pos=fq.selectionStart;animeWatchPage();const n=document.getElementById('aw-fa-q');n.focus();n.setSelectionRange(pos,pos)};fq.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();awAction('aw-fa-search')}}}
  const qi=document.getElementById('aw-q');
  if(qi){qi.oninput=()=>{AW.q=qi.value};qi.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();awLoadBrowse()}}}
}
function awAction(a,b){
  if(a==='aw-source-labels'&&VIEW==='bonus-quiz'&&SWF_TAB==='downloads'){
    saveSourceLabels('watch',bonusQuizOwner(),b);
    return;
  }
  if(a==='aw-copy-download'&&awLinkPageActive()){
    const link=document.getElementById('aw-copy-download-url');
    const status=document.getElementById('aw-copy-download-status');
    if(!link||!status)return;
    const manual=()=>{
      link.hidden=false;
      link.focus();
      link.select();
      status.textContent='Copy the selected link and paste it into Brave.';
    };
    if(navigator.clipboard?.writeText)void navigator.clipboard.writeText(link.value).then(()=>{
      status.textContent='Link copied. Paste it into Brave.';
    },manual);
    else manual();
    return;
  }

  if(a==='aw-control-mode'){
    if(!AW.ytId||AW.ytList)return;
    AW.controlSwitch={id:AW.ytId,time:AWC.t,paused:AWC.state===2||AWC.state===0};
    AW.nativeYouTubeControls=!AW.nativeYouTubeControls;
    awRedrawPlayback();
    app.querySelector('[data-a="aw-control-mode"]')?.focus({preventScroll:true});
    return;
  }

  const v=b?.dataset?.v||'';
  if(a==='aw-open-hub'){AW.sel=null;animeWatchPage();window.scrollTo(0,0);return}
  if(a==='aw-download-current'&&bonusQuizOwner()){
    const source=awDownloadSource();
    if(!source)return;
    SWF_TAB='watch';
    smartWatchPage();
    AW.videoInput=source;
    SWF_TAB='watch';
    smartWatchPage();
    const panel=document.getElementById('aw-link-download');
    const trigger=document.getElementById('aw-export');
    if(trigger)trigger.click();
    else if(panel){panel.open=true;panel.scrollIntoView({block:'nearest'})}
    return;
  }
  if(a==='aw-hc-shuffle'&&awBrowsePageActive()&&AW.hentaiCity?.items.length>1){
    awShuffleCatalog(AW.hentaiCity.items);
    awUpdateHentaiCityCatalog();
    app.querySelector('[data-a="aw-hc-shuffle"]')?.focus({preventScroll:true});
    return;
  }
  if(a==='aw-hc-recheck'&&awBrowsePageActive()){
    awCheckedHentaiCity.clear();AW.hentaiCity=null;void awLoadHentaiCity();return;
  }
  if((a==='aw-hc-load'||a==='aw-hc-more')&&awBrowsePageActive()){void awLoadHentaiCity(a==='aw-hc-more');return}
  if(a==='aw-smart-library-tab'&&VIEW==='bonus-quiz'&&SWF_TAB==='library'){
    AW.smartLibraryTab=v==='history'?'history':'library';AW.smartLibraryQuery='';AW.smartLibrarySelMode=false;AW.smartLibrarySel?.clear();awRefreshFavorites();return;
  }
  if(a==='aw-library-open-folder'&&VIEW==='bonus-quiz'&&SWF_TAB==='library'&&AW.smartLibraryTab!=='history'){
    AW.smartLibraryFolder=v;AW.smartLibrarySelMode=false;AW.smartLibrarySel?.clear();
    awRefreshFavorites();
    (document.querySelector('.aw-library-path button')||document.getElementById('aw-library-search'))?.focus({preventScroll:true});
    return;
  }
  if(a==='aw-smart-library-source'&&VIEW==='bonus-quiz'&&SWF_TAB==='library'){
    if(v==='all'||AW_LIBRARY_SOURCES.some(([key])=>key===v)){
      AW.smartLibrarySource=v;
      awRefreshFavorites();
      document.querySelector('[data-a="aw-smart-library-source"][aria-selected="true"]')?.focus({preventScroll:true});
    }
    return;
  }
  if(a==='aw-history-play'&&VIEW==='bonus-quiz'&&SWF_TAB==='library'){
    awOpenWatchVideo(awWatchHistory().find(row=>row.url===v));return;
  }
  if(a==='aw-catalog-save'&&awBrowsePageActive()){
    const owner=bonusQuizOwner();
    const items=AW_WATCH_PROVIDERS[AW.browseSource]?.items();
    const item=items?.find(row=>row.url===v);
    if(!owner||!item||awFavorites(owner).some(row=>row.url===v))return;
    const sync=awWatchFavoriteSync(owner);
    const announce=message=>{
      const status=document.getElementById('aw-catalog-save-status');
      if(status&&bonusQuizOwner()===owner)status.textContent=message;
    };
    if(!sync){announce('Connect to your account to save videos.');return}
    b.dataset.saving='true';
    b.disabled=true;
    void sync.update({item,addOnly:true}).then(()=>announce('Saved to Library.'))
      .catch(()=>announce('Could not save this video. Try again.'))
      .finally(()=>{
        delete b.dataset.saving;
        b.disabled=awFavorites(owner).some(row=>row.url===v);
      });
    return;
  }
  if(a==='aw-favorite'||a==='aw-favorite-play'||a==='aw-favorite-remove'){
    const owner=bonusQuizOwner();
    const inBrowse=awLinkPageActive();
    if(!owner||VIEW!=='bonus-quiz'||(a==='aw-favorite'?!inBrowse:SWF_TAB!=='library'))return;
    const rows=awFavorites(owner);
    const item=inBrowse?awBrowseSelection():rows.find(row=>row.url===b.dataset.v);
    if(!item)return;
    if(a==='aw-favorite-play'){
      awOpenWatchVideo(item);
      return;
    }
    const saved=rows.some(row=>row.url===item.url);
    const sync=awWatchFavoriteSync(owner);
    if(!sync){
      document.getElementById('aw-favorite-status').textContent='Connect to your account to update favorites.';
      return;
    }
    b.disabled=true;
    void sync.update({item,remove:saved}).catch(()=>{
      const status=document.getElementById('aw-favorite-status');
      if(status&&bonusQuizOwner()===owner)status.textContent='Could not sync this change. Try again.';
    }).finally(()=>{b.disabled=false});
    return;
  }
  if(a==='aw-hc-retry'&&awLinkPageActive()&&AW.playRetry){
    awCheckedHentaiCity.delete(AW.videoInput);
    awPlayVideoInput(AW.videoInput,AW.failedWatchPosition);
    return;
  }
  if(a==='aw-browse-play'&&awBrowsePageActive()){
    awOpenWatchVideo(AW_WATCH_PROVIDERS[AW.browseSource]?.card(Number(v)));
    return;
  }
  if(a==='aw-watch-remove-import'&&awBrowsePageActive()&&AW.browseSource==='imported'&&bonusQuizOwner()){
    const owner=bonusQuizOwner();
    showModal('Remove this link?','This removes the link from Added links on this device.','Remove',()=>{
      if(owner!==bonusQuizOwner()||!awBrowsePageActive()||AW.browseSource!=='imported')return;
      ls.set(awImportedWatchKey(owner),awImportedWatchRows(false).filter(item=>item.url!==v));
      AW.importedStatus=awImportedWatchRows(false).some(item=>item.url===v)?'Could not remove this link.':'Link removed.';
      smartWatchPage();
    },true);
    return;
  }
  if((a==='aw-watch-episode'||a==='aw-watch-select')&&awLinkPageActive()){
    awOpenWatchVideo(a==='aw-watch-episode'?awWatchEpisodes().find(item=>item.url===v):awWatchNeighbor(Number(v)));
    return;
  }
  if(a==='aw-anime-library-tab'&&VIEW==='anime-watch'&&AW.tab==='library'){
    AW.libraryTab=v==='history'?'history':'library';AW.animeLibrarySelMode=false;AW.animeLibrarySel?.clear();animeWatchPage();return;
  }
  if(a==='aw-anime-open-folder'&&VIEW==='anime-watch'&&AW.tab==='library'&&AW.libraryTab!=='history'){
    AW.animeLibraryFolder=v;AW.animeLibrarySelMode=false;AW.animeLibrarySel?.clear();
    animeWatchPage();
    (document.querySelector('#aw-anime-library .aw-library-path button')||document.getElementById('aw-lib-q'))?.focus({preventScroll:true});
    return;
  }
  if(a==='aw-scroll-top'){window.scrollTo({top:0,behavior:'smooth'});return}
  if(a==='aw-tab'){
    if(v===AW.tab)return;
    if(AW.tab==='catalog')awAnimeBrowseScroll=window.scrollY;
    awRememberAnimeWatch();
    AW.tab=v||'catalog';AW.sel=null;
    if(AW.tab==='full'&&awAnimeSession?.resume.id===AW.ytId)AW.controlSwitch=awAnimeSession.resume;
    animeWatchPage();
    window.scrollTo(0,AW.tab==='catalog'?awAnimeBrowseScroll:0);
    return;
  }
  if(a==='aw-cat'){AW.cat=v;AW.q='';awLoadBrowse();return}
  if(a==='aw-search'){awLoadBrowse();return}
  if(a==='aw-open'){const it=AW.items[+v];if(it)awOpenDetail(it);return}
  if(a==='aw-remove-lib'&&VIEW==='anime-watch'&&document.getElementById('aw-anime-library')){
    const owner=awLibraryOwner();
    if(!Object.hasOwn(awLib(),v))return;
    showModal('Remove from Library?','Your watch history will stay available.','Remove',()=>{
      if(owner!==awLibraryOwner())return;
      const lib=awLib();
      if(!Object.hasOwn(lib,v))return;
      delete lib[v];
      awSaveLib(lib);
      AW.animeLibrarySel?.delete(v);
      animeWatchPage();
    },true);
    return;
  }
  if(a==='aw-open-lib'){const it=awLib()[v];if(!it)return;if(it.yt){AW.tab='full';awWatch({id:it.yt,title:it.title,name:it.title,ch:it.ch||'',ep:it.ep||0,movie:it.movie},it.full!==false&&!it.ep)}else awOpenDetail(it);return}
  if(a==='aw-back'){awResetPlayback();AW.streamMode='clips';AW.sel=null;animeWatchPage();return}
  if(a==='aw-toggle-lib'&&AW.sel){
    const lib=awLib(),m=AW.sel;
    if(lib[m.id])delete lib[m.id];else lib[m.id]={...m,status:'WATCHING',progress:0};
    awSaveLib(lib);animeWatchPage();return;
  }
  if(a==='aw-ep-plus'&&AW.sel){
    const lib=awLib(),m=AW.sel;
    if(!lib[m.id])lib[m.id]={...m,status:'WATCHING',progress:0};
    lib[m.id].progress=(lib[m.id].progress||0)+1;
    if(m.episodes&&lib[m.id].progress>=m.episodes)lib[m.id].status='COMPLETED';
    awSaveLib(lib);void trackMedia('anime',{alId:m.id,title:m.title,cover:m.cover,total:m.episodes},lib[m.id].progress);
    animeWatchPage();return;
  }
  if(a==='aw-mode-trailer'){awResetPlayback();AW.streamMode='trailer';animeWatchPage();return}
  if(a==='aw-yt-ep'||a==='aw-yt-full'){
    const e=(a==='aw-yt-full'?AW.ytFull:AW.ytEps)?.[Number(v)];if(e){awAddHist(AW.sel,e.id,a==='aw-yt-full'?'All episodes':'Ep '+e.ep+(e.to?'–'+e.to:''));awPlayVideoInput('https://www.youtube.com/watch?v='+e.id);window.scrollTo({top:0,behavior:'smooth'})}
    return;
  }
  if(a==='aw-fa-play'){
    const x=awCatalogVideos().find(y=>y.id===v);if(!x)return;
    awWatch(x,!x.ep);return;
  }
  if(a==='aw-remove-import'&&VIEW==='anime-watch'&&AW.tab==='catalog'&&AW.faView==='imported'&&awImportedKey()){
    ls.set(awImportedKey(),awImportedVideos().filter(video=>video.id!==v));
    AW.faImportStatus='';animeWatchPage();return;
  }
  if(a==='aw-related-season'){
    const watch=AW.watch,season=Number(v);
    if(!watch||!awRelatedSeasons(watch).includes(season))return;
    const title=watch.name.replace(/\b(?:season|s)\s*\d+\b/gi,'').trim();
    const name=title+' Season '+season;
    const query=title.length>78?title.slice(0,72).replace(/\s+\S*$/,''):title;
    awRememberAnimeWatch();AW.tab='catalog';
    AW.faView='latest';AW.faSort='';AW.faCh='';AW.faVisible=100;AW.faQ=name;
    AW.faSeasonFilter={title:awEpisodeIdentity(watch.name).title,season};
    animeWatchPage();
    void awSearchEps([query+' Season '+season+' episode',query+' Season '+season+' Ani-One Asia',
      ...(season===1?[query+' episode 1 Ani-One Asia']:[])]);
    window.scrollTo(0,0);
    return;
  }
  if(a==='aw-w-back'){awAction('aw-tab',{dataset:{v:'catalog'}});return}
  if(a==='aw-w-choose-ep'||a==='aw-w-find-channels'){
    const w=AW.watch,episode=Number(v);
    if(!w||!Number.isInteger(episode)||episode<1)return;
    const items=new Set(awWatchUploads(w).filter(upload=>upload.ep===episode).map(upload=>upload.id));
    if(a==='aw-w-choose-ep'&&items.size===1){awAction('aw-w-ep',{dataset:{v:items.values().next().value}});return}
    w.choosingEpisode=episode;
    if(!items.size||a==='aw-w-find-channels')void awFindExactEpisode(w,episode);
    else awRefreshEpisodeChannels(w);
    return;
  }
  if(a==='aw-w-ep'){
    const w=AW.watch,e=w&&awWatchUploads(w).find(y=>y.id===v);if(!e)return;
    w.choosingEpisode=e.ep;
    if(AW.ytId===e.id){awRefreshEpisodeChannels(w);return}
    awAddHist({id:'yt:'+e.id,title:w.name,cover:'https://i.ytimg.com/vi/'+e.id+'/mqdefault.jpg'},e.id,'Ep '+e.ep);
    awPlayVideoInput('https://www.youtube.com/watch?v='+e.id);window.scrollTo(0,0);return;
  }
  if(a==='aw-w-lib'){
    const w=AW.watch;if(!w)return;const lib=awLib(),k='yt:'+w.id;
    if(lib[k])delete lib[k];else lib[k]={id:k,yt:w.id,title:w.name,rawTitle:w.title,cover:'https://i.ytimg.com/vi/'+w.id+'/mqdefault.jpg',status:'WATCHING',progress:0,ep:w.ep,ch:w.ch,full:w.full,movie:w.movie};
    awSaveLib(lib);animeWatchPage();return;
  }
  if(a==='aw-fa-view'){if(AW.faSeasonFilter)AW.faQ='';AW.faSeasonFilter=null;AW.faVisible=100;AW.faView=v||'';AW.faSort='';AW.faCh='';AW.faYear='';animeWatchPage();return}
  if(a==='aw-fa-lib'){
    const x=awCatalogVideos().find(y=>y.id===v);if(!x)return;
    const lib=awLib(),k='yt:'+x.id;
    if(lib[k])delete lib[k];else lib[k]={id:k,yt:x.id,title:x.name,cover:'https://i.ytimg.com/vi/'+x.id+'/mqdefault.jpg',status:'WATCHING',progress:0};
    awSaveLib(lib);animeWatchPage();return;
  }
  if(a==='aw-fa-search'){AW.faSeasonFilter=null;const q=(document.getElementById('aw-fa-q')?.value||'').trim();AW.faQ=q;AW.faVisible=100;if(AW.faView==='imported'){animeWatchPage();return}if(q&&AW.faView==='movies'){const language=AW.faCh==='dub'?' English dub':AW.faCh==='chinese'?' 劇場版':'';void awLoadAnimeMovies([q+' official anime movie'+language,q+' full movie'+language])}else if(q){const suffix=AW.faCh==='dub'?' English dub':AW.faCh==='chinese'?' 中文':'';const query=q+suffix;awLoadFullAnime(query);void awSearchEps(query)}else animeWatchPage();return}
  if(a==='aw-hist-open'){
    const x=awHist()[+v];if(!x)return;
    if(String(x.m.id).startsWith('yt:')){AW.tab='full';const ep=+(String(x.lbl).match(/Ep (\d+)/)||[])[1]||0;awWatch({id:x.vid,title:x.m.title,name:x.m.title,ep,movie:x.lbl==='Movie'},!ep);return}
    AW.tab='full';awOpenDetail(x.m);awPlayVideoInput('https://www.youtube.com/watch?v='+x.vid);window.scrollTo(0,0);return;
  }
  if(a==='aw-hist-clear'){showModal('Clear your watch history?','','Clear',()=>{ls.set('amlq-aw-history',[]);animeWatchPage()},true);return}
  if(a==='aw-licensed-play'){
    const episode=AW.licensed[Number(v)];if(episode)awPlayVideoInput(episode.url);
    return;
  }
  if(a==='aw-clip'){const th=AW.themes[+v];if(th){awResetPlayback();AW.streamMode='clip';AW.streamUrl=th.link;animeWatchPage()}return}
  if(a==='aw-al-sync'){const u=document.getElementById('aw-al-user')?.value?.trim();if(u)ls.set(MG_AL_KEY,{user:u});awSyncAniList();return}

}

function awAnimeListParams(mode,q,offset){
  const params=new URLSearchParams();
  if(q)params.set('filter[text]',q);
  if(mode==='upcoming')params.set('filter[status]','upcoming');
  if(mode==='new')params.set('filter[status]','current');
  if(!q||mode!=='all')params.set('sort',mode==='new'?'-startDate':mode==='upcoming'?'startDate':'-userCount');
  params.set('page[limit]',20);
  if(offset)params.set('page[offset]',offset);
  return params;
}
const awListCache=new Map();
async function awListRead(path,signal){
  const hit=awListCache.get(path);
  if(hit?.until>Date.now())return hit.json;
  const r=await fetch('https://kitsu.app/api/edge/anime'+path,{
    signal:AbortSignal.any([signal,AbortSignal.timeout(12000)]),credentials:'omit',referrerPolicy:'no-referrer'
  });
  if(!r.ok)throw Error();
  const json=await r.json();
  if(!json.data)throw Error();
  if(awListCache.size>=32)awListCache.delete(awListCache.keys().next().value);
  awListCache.set(path,{json,until:Date.now()+300000});
  return json;
}
function awReleaseDate(value){
  if(/^\d{4}-(0[1-9]|1[0-2])$/.test(value))return new Date(value+'-01').toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});
  const date=value?new Date(value):null;
  return date&&Number.isFinite(+date)?date.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'';
}
// Verified against https://arafo-kenja.com/ and /staffcast/index.html.
// Kitsu currently lists a year-end placeholder for this premiere.
function awReleaseAttributes(id,a){
  // Month and staff confirmed at https://otasukebu.com/
  if(id==='50681')return {...a,official:'https://otasukebu.com/',creator:'Naruki (なるき)',director:'Makoto Hoshino (星野真)',
    startDate:a.startDate?.startsWith('2027-04-')?a.startDate:'2027-04'};
  return id==='50682'?{...a,startDate:'2027-01-04',creator:'Yasukiyo Kotobuki',director:'Takayuki Inagaki',
    official:'https://arafo-kenja.com/',episodeCount:a.episodeCount||13}:a;
}
const awSubjectCache=new Map();
async function awOtherSubject(a){
  const name=a.titles?.ja_jp?.trim();
  if(!name)return;
  const key=[name,a.startDate,a.subtype].join('|');
  const cached=awSubjectCache.get(key);
  if(cached?.until>Date.now())return cached.task;
  const task=(async()=>{
    const read=async path=>{
      const response=await fetch('https://api.bgm.tv/'+path,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6500)});
      if(!response.ok)throw Error();
      return response.json();
    };
    const results=await read('search/subject/'+encodeURIComponent(name)+'?type=2');
    const matches=(results.list||[]).filter(x=>x.type===2&&x.name===name&&/^\d+$/.test(x.id));
    if(matches.length!==1)return;
    const subject=await read('v0/subjects/'+matches[0].id);
    if(subject.nsfw||subject.type!==2||subject.name!==name)return;
    if(a.startDate&&subject.date&&Math.abs(Date.parse(subject.date)-Date.parse(a.startDate))>366*86400000)return;
    return subject;
  })();
  if(awSubjectCache.size>=80)awSubjectCache.delete(awSubjectCache.keys().next().value);
  awSubjectCache.set(key,{task,until:Date.now()+300000});
  try{return await task}catch(error){awSubjectCache.delete(key);throw error}
}
function awSupplement(a,subject){
  if(!subject)return a;
  const field=key=>{
    const value=subject.infobox?.find(x=>x.key===key)?.value;
    return typeof value==='string'?value:'';
  };
  return {...a,creator:a.creator||field('原作'),director:a.director||field('导演'),
    episodeCount:a.episodeCount||subject.total_episodes||subject.eps||null,
    startDate:a.startDate||subject.date,subjectId:subject.id};
}
function awListCover(holder,a,eager){
  const p=a.posterImage||{};
  const urls=[...new Set([p.small,p.medium,p.large,p.tiny,p.original])].filter(u=>typeof u==='string'&&
    /^https:\/\/(?:media\.kitsu\.app|kitsu-production-media\.s3\.us-west-002\.backblazeb2\.com)\/anime\//.test(u));
  holder.textContent='Cover unavailable';
  const img=new Image();
  img.alt='';img.referrerPolicy='no-referrer';img.decoding='async';
  img.loading=eager?'eager':'lazy';
  const fallback=async()=>{
    if(!a.titles?.ja_jp){img.remove();return}
    holder.textContent='Finding cover…';
    const other=await awOtherSubject(a).catch(()=>null);
    const url=other?.images?.large?.replace(/^http:/,'https:');
    holder.textContent='Cover unavailable';
    if(!url?.startsWith('https://lain.bgm.tv/pic/cover/'))return;
    img.onerror=()=>img.remove();
    holder.append(img);img.src=url;
  };
  img.onerror=()=>{if(urls.length)img.src=urls.shift();else void fallback()};
  if(!urls.length){void fallback();return}
  holder.append(img);
  img.src=urls.shift();
}
function awCreditLabel(value,names={}){
  const native=String(value||'').replace(/\s*[（(][^()（）]*(?:連載|刊行|出版)[^()（）]*[）)]\s*$/u,'').trim();
  const key=native.replace(/\s/g,'');
  const english=Object.hasOwn(names,key)&&names[key];
  return english&&english!==native?english+' ('+native+')':native;
}
function awStaffRoles(entries){
  const names=Object.create(null),creator=new Set(),director=new Set();
  for(const {role,name} of entries){
    const full=name?.full?.trim(),native=name?.native?.trim();
    if(!full&&!native)continue;
    if(native&&full&&/[a-z]/i.test(full))names[native.replace(/\s/g,'')]=full;
    for(const part of String(role).split(/,\s*/)){
      const label=part.trim();
      if(/^(original (creator|story|work)|creator|原作)$/i.test(label))creator.add(native||full);
      if(/^(series director|director|导演|監督)$/i.test(label))director.add(native||full);
    }
  }
  return {creator:[...creator].join(', '),director:[...director].join(', '),names};
}
const awStaffCache=new Map();
async function awExtraStaff(included,signal,apply,missing){
  const mapping=site=>Number(included?.find(x=>x.type==='mappings'&&x.attributes.externalSite===site)?.attributes.externalId);
  const id=mapping('anilist/anime'),mal=mapping('myanimelist/anime');
  async function lookup(key,read){
    let credits=awStaffCache.get(key);
    if(!credits){
      credits=awStaffRoles(await read());
      if(awStaffCache.size>=60)awStaffCache.delete(awStaffCache.keys().next().value);
      awStaffCache.set(key,credits);
    }
    if(!signal.aborted)apply(credits);
  }
  let failed=false;
  if(Number.isSafeInteger(id)&&id>0){
    await lookup('al'+id,async()=>{
      const result=await awGql('query($id:Int!){Media(id:$id,type:ANIME){staff(perPage:50){edges{role node{name{full native}}}}}}',{id});
      return result.Media.staff.edges.map(edge=>({role:edge.role,name:edge.node.name}));
    }).catch(()=>{failed=true});
  }
  if(!signal.aborted&&missing()&&Number.isSafeInteger(mal)&&mal>0){
    await lookup('mal'+mal,async()=>{
      const r=await fetch('https://api.jikan.moe/v4/anime/'+mal+'/staff',{
        signal:AbortSignal.any([signal,AbortSignal.timeout(6500)]),credentials:'omit',referrerPolicy:'no-referrer'
      });
      if(!r.ok)throw Error();
      return (await r.json()).data.flatMap(x=>x.positions.map(role=>({role,name:{full:x.person.name}})));
    }).catch(()=>{failed=true});
  }
  if(failed&&missing())throw Error();
}
function awListFacts(a,included=[]){
  const people=new Map(included.filter(x=>x.type==='people').map(x=>[x.id,x.attributes.name]));
  const staff=included.filter(x=>x.type==='mediaStaff');
  const credit=re=>[...new Set(staff.filter(x=>re.test(x.attributes.role)).map(x=>people.get(x.relationships?.person?.data?.id)).filter(Boolean))].join(', ');
  const genres=[...new Set(included.filter(x=>['genres','categories'].includes(x.type)).map(x=>x.attributes.name||x.attributes.title).filter(Boolean))].slice(0,10).join(' · ');
  const date=a.startDate?new Date(a.startDate):null;
  const season=date&&Number.isFinite(+date)?['Winter','Spring','Summer','Fall'][Math.floor(date.getUTCMonth()/3)]+' '+date.getUTCFullYear():'';
  return [['Original creator',a.creator||credit(/original (creator|story|work)|^creator$/i)],['Director',a.director||credit(/(^|, )director(,|$)/i)],
    ['Premiere',a.startDate],['Season',season],['Total episodes',a.episodeCount],['Format',a.subtype],['Genres',genres]];
}
function awAnimeListHTML(){
  const filter=(name,label,items)=>`<select aria-label="${label}" name="${name}"><option value="">All ${label}</option>${items.map(x=>`<option value="${x}">${x}</option>`).join('')}</select>`;
  return `<section class="zone" id="aw-list"><div class="aw-list-tools">
    <div class="row" role="group" aria-label="Anime releases">${[['upcoming','Upcoming'],['new','New'],['all','All anime']].map(([key,label])=>`<button type="button" class="chip" data-release="${key}">${label}</button>`).join('')}</div>
    <form id="aw-title-search"><input type="search" aria-label="Anime title" placeholder="Search anime…" maxlength="100"><button class="btn">Search</button></form>
    </div><div id="aw-filters" class="row">
      ${filter('categories','genres',['Action','Adventure','Comedy','Drama','Fantasy','Horror','Mystery','Romance','Sci-Fi','Slice of Life','Sports','Thriller'])}
      ${filter('subtype','formats',['TV','Movie','OVA','ONA','Special'])}
      ${filter('season','seasons',['Winter','Spring','Summer','Fall'])}
      ${filter('seasonYear','years',Array.from({length:new Date().getFullYear()-1913},(_,i)=>new Date().getFullYear()+3-i))}
      <button class="chip" type="button">Reset</button>
    </div><div id="aw-title-grid"></div><div id="aw-list-status" role="status"></div></section><section id="aw-list-detail" hidden></section>`;
}
function awBindAnimeList(){
  const form=document.getElementById('aw-title-search'),grid=document.getElementById('aw-title-grid'),status=document.getElementById('aw-list-status');
  const list=document.getElementById('aw-list'),detail=document.getElementById('aw-list-detail');
  const filters=document.getElementById('aw-filters'),input=form.querySelector('input'),buttons=form.parentElement.querySelectorAll('[data-release]');
  let mode='upcoming',term='',task,offset=0,details,observer;
  const seen=new Set();
  function openDetail(card,id,title,a){
    const y=window.scrollY;
    list.hidden=true;detail.hidden=false;
    detail.innerHTML=`<button class="chip" type="button">← Back to anime list</button>
      <article class="aw-info">
        <div class="aw-poster" aria-hidden="true"></div>
        <header><h2 tabindex="-1">${esc(title)}</h2>
          ${a.titles?.ja_jp&&a.titles.ja_jp!==title?`<div class="mut" lang="ja">${esc(a.titles.ja_jp)}</div>`:''}</header>
        <button class="btn" type="button">Find in Browse</button>
        <div class="aw-facts"></div><div role="status"></div></article>`;
    awListCover(detail.querySelector('.aw-poster'),a,true);
    const back=detail.querySelector('.chip'),notice=detail.querySelector('[role=status]');
    back.onclick=()=>{
      details?.abort();detail.replaceChildren();detail.hidden=true;list.hidden=false;
      card.focus({preventScroll:true});window.scrollTo(0,y);
    };
    detail.querySelector('.btn').onclick=()=>{
      details?.abort();task?.abort();
      AW.tab='catalog';AW.faView='';AW.faQ=title;AW.faSeasonFilter=null;animeWatchPage();
      awAction('aw-fa-search',form);
    };
    detail.querySelector('h2').focus({preventScroll:true});detail.scrollIntoView({block:'start'});
    function show(data,included,names={}){
      const facts=new Map(awListFacts(data,included));
      facts.set('Premiere',awReleaseDate(data.startDate));
      const links=[['Kitsu','https://kitsu.app/anime/'+id]];
      if(data.official)links.push(['Official site',data.official]);
      if(data.subjectId)links.push(['Bangumi','https://bgm.tv/subject/'+data.subjectId]);
      const genres=String(facts.get('Genres')||'').split(' · ').filter(Boolean);
      const release=['Premiere','Season','Total episodes','Format'];
      const credits=['Original creator','Director'].filter(key=>facts.get(key));
      const rows=keys=>keys.map(key=>`<div><dt>${key}</dt><dd>${esc(String(facts.get(key)||'Not listed'))}</dd></div>`).join('');
      for(const key of credits)facts.set(key,awCreditLabel(facts.get(key),names));
      detail.querySelector('.aw-facts').innerHTML=`
        ${genres.length?`<ul aria-label="Genres" class="aw-genres">${genres.map(g=>`<li>${esc(g)}</li>`).join('')}</ul>`:''}
        <dl class="aw-release">${rows(release)}</dl>
        <h3>About</h3><p>${esc(data.synopsis||data.description||'No synopsis available yet.')}</p>
        ${credits.length?`<dl class="aw-credits">${rows(credits)}</dl>`:''}
        <nav aria-label="Sources" class="aw-detail-links">${links.map(([label,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`).join('')}</nav>`;
    }
    async function read(){
      const req=details=new AbortController();
      notice.innerHTML=pageLoader('Loading details…');
      try{
        const result=await awListRead('/'+id+'?include=staff.person,genres,categories,mappings&fields%5Bcategories%5D=title&fields%5Bpeople%5D=name&fields%5Bgenres%5D=name',req.signal);
        if(!notice.isConnected||req.signal.aborted)return;
        const data=awReleaseAttributes(id,{...a,...result.data.attributes});
        show(data,result.included);
        const facts=Object.fromEntries(awListFacts(data,result.included));
        const current={...data,creator:facts['Original creator'],director:facts.Director};
        const names=Object.create(null);
        const active=()=>notice.isConnected&&!req.signal.aborted;
        const missing=()=>!current.creator||!current.director;
        const jobs=[];
        if(missing()||!current.episodeCount||!current.startDate){
          jobs.push(awOtherSubject(data).then(subject=>{
            if(!active())return;
            Object.assign(current,awSupplement(current,subject));
            show(current,result.included,names);
          }));
        }
        if(missing()||[current.creator,current.director].some(x=>/^[^a-z]*[\u3040-\u9fff]/i.test(x))){
          jobs.push(awExtraStaff(result.included,req.signal,credits=>{
            if(!active())return;
            Object.assign(names,credits.names);
            current.creator||=credits.creator;
            current.director||=credits.director;
            show(current,result.included,names);
          },missing));
        }
        const outcomes=await Promise.allSettled(jobs);
        if(!active())return;
        if(missing()&&outcomes.some(x=>x.status==='rejected'))throw Error();
        notice.replaceChildren();
      }catch{
        if(req.signal.aborted||!notice.isConnected)return;
        notice.innerHTML='Some details could not load. <button class="chip">Retry</button>';
        notice.querySelector('button').onclick=read;
      }
    }
    show(a);void read();
  }
  async function load(reset){
    observer?.disconnect();task?.abort();
    const request=task=new AbortController();
    if(reset){
      term=input.value.trim();offset=0;seen.clear();grid.replaceChildren();
      for(const b of buttons){
        const selected=b.dataset.release===mode;
        b.classList.toggle('on',selected);b.setAttribute('aria-pressed',selected);
      }
    }
    status.innerHTML=pageLoader(offset?'Loading more…':'Loading anime…');
    try{
      const params=awAnimeListParams(mode,term,offset);
      for(const f of filters.querySelectorAll('select')){
        if(f.value)params.set('filter['+f.name+']',f.value==='Sci-Fi'?'science-fiction':f.value.toLowerCase().replaceAll(' ','-'));
      }
      params.set('fields[anime]','titles,canonicalTitle,posterImage,nsfw,ageRating,startDate,episodeCount,subtype');
      const page=await awListRead('?'+params,request.signal);
      if(task!==request||!grid.isConnected)return;
      const before=seen.size;
      for(const {attributes:raw,id} of page.data){
        const a=awReleaseAttributes(id,raw);
        if(!a||a.nsfw||a.ageRating==='R18'||seen.has(id)||!/^\d+$/.test(id))continue;
        const title=a.titles?.en||a.canonicalTitle||a.titles?.en_jp||a.titles?.ja_jp;
        if(!title)continue;
        seen.add(id);
        const when=awReleaseDate(a.startDate)||'Date TBA';
        const card=document.createElement('button');
        card.type='button';card.title=title;
        card.innerHTML=`<span class="aw-poster" aria-hidden="true"></span><b>${esc(title)}</b><small>${esc(when)}${a.episodeCount?' · '+esc(String(a.episodeCount))+' ep':''}</small>`;
        awListCover(card.firstElementChild,a,seen.size<=6);
        card.onclick=()=>openDetail(card,id,title,a);
        grid.append(card);
      }
      offset+=page.data.length;
      status.textContent=seen.size?'':'No titles found. Try another filter. ';
      if(page.links?.next&&page.data.length){
        const more=document.createElement('button');
        more.className='chip';more.textContent='Load more';more.onclick=()=>load(false);
        status.append(more);
        if(seen.size>before)observer=loadWhenNear(more,()=>load(false));
      }
    }catch{
      if(task!==request||!grid.isConnected)return;
      status.innerHTML='Could not load anime. <button class="chip">Retry</button>';
      status.querySelector('button').onclick=()=>load(false);
    }
  }
  filters.onchange=()=>load(true);
  filters.querySelector('button').onclick=()=>{
    for(const f of filters.querySelectorAll('select'))f.value='';
    input.value='';void load(true);
  };
  for(const button of buttons)button.onclick=()=>{mode=button.dataset.release;void load(true)};
  form.onsubmit=e=>{e.preventDefault();void load(true)};
  input.onsearch=()=>{if(!input.value&&term)void load(true)};
  void load(true);
}
