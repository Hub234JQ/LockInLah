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
  const tabs=[['catalog','Browse'],...(canWatch?[['full','Watch']]:[]),['library','Library & History'],['providers','Where to watch'],['streams','Settings']];
  if(AW.tab==='link')AW.tab='streams'; // the link box moved into Settings
  if(!tabs.some(([id])=>id===AW.tab))AW.tab='catalog';
  let body='';
  if(AW.tab==='providers')body=awProvidersHTML();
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
      ${busyNow||AW.moreBusy?mediaLoadingBadge(fqq?'Searching anime…':'Loading videos…'):''}
      ${canExtend?`<div class="aw-pager" id="aw-scroll-more"${remote?' data-remote="true"':''}${manual?' data-manual="true"':''}><button type="button" class="chip"${AW.moreBusy||busyNow?' disabled':''}>${AW.moreBusy?'Loading more…':!shown.length&&!busyNow&&(movies?AW.movieErr:AW.faErr)?'Try again':'Load more'}</button></div>`:''}`;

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
  if(AW.tab==='providers')awBindProviders();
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

function awProviderLink(value){
  let u;
  try{u=new URL(value)}catch{return null}
  if(!['http:','https:'].includes(u.protocol)||u.port||u.username||u.password)return null;
  const name={'www.netflix.com':'Netflix','www.crunchyroll.com':'Crunchyroll','www.hulu.com':'Hulu','tubitv.com':'Tubi'}[u.hostname];
  if(!name||!/^\/[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\/?$/i.test(u.pathname))return null;
  if(name==='Netflix'&&!/^\/title\/\d+$/.test(u.pathname))return null;
  return [name,'https://'+u.hostname+u.pathname];
}
function awProvidersHTML(){
  return `<section class="zone">
    <form id="aw-providers"><input type="search" aria-label="Find anime by title" placeholder="Find anime by title…" maxlength="100" value="${esc(AW.faQ||'')}"><button class="btn" type="submit">Search</button></form>
    <p class="mut">Links from Kitsu vary by region and subscription. Hulu and Tubi may redirect to a regional homepage.</p>
    <details><summary>Browse streaming services</summary><div class="media-directory-grid">
      ${[['Crunchyroll','www.crunchyroll.com/videos/popular'],['HIDIVE','www.hidive.com/'],['Netflix','www.netflix.com/browse/genre/7424'],['iQIYI','www.iq.com/anime'],['RetroCrush','www.retrocrush.tv/'],['Aniplus Asia','www.aniplus-asia.com/'],['VIZ','www.viz.com/anime']].map(([name,url])=>`<a class="media-directory-link" href="https://${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`).join('')}
    </div></details>
    <div id="aw-services" aria-live="polite"></div></section>`;
}
function awBindProviders(){
  const form=document.getElementById('aw-providers'),out=document.getElementById('aw-services');
  let request;
  async function search(){
    request?.abort();
    const task=request=new AbortController(),q=form.querySelector('input').value.trim();
    const params=new URLSearchParams(q?{'filter[text]':q}:{sort:'-userCount'});
    params.set('include','streamingLinks');
    out.textContent='Looking up titles…';
    try{
      const response=await fetch('https://kitsu.app/api/edge/anime?'+params,{
        signal:AbortSignal.any([task.signal,AbortSignal.timeout(12000)]),credentials:'omit',referrerPolicy:'no-referrer'
      });
      if(!response.ok)throw Error();
      const page=await response.json();
      if(!out.isConnected||request!==task)return;
      const links=new Map((page.included||[]).filter(row=>row.type==='streamingLinks').map(row=>[row.id,awProviderLink(row.attributes.url)]));
      out.innerHTML=page.data.map(row=>{
        const a=row.attributes;
        if(!/^\d+$/.test(row.id)||a.nsfw||a.ageRating==='R18')return '';
        const providers=new Map((row.relationships?.streamingLinks?.data||[]).map(x=>links.get(x.id)).filter(Boolean)
          .sort(([a],[b])=>Number(['Hulu','Tubi'].includes(a))-Number(['Hulu','Tubi'].includes(b))));
        const cover=a.posterImage?.small||'',year=a.startDate?.slice(0,4);
        const title=a.titles?.en||a.canonicalTitle||'Untitled';
        return `<article class="media-directory-link">${cover.startsWith('https://media.kitsu.app/anime/')?`<img loading="lazy" referrerpolicy="no-referrer" src="${esc(cover)}" alt="">`:''}
          <div><b>${esc(title)}</b><small>${esc([year,a.episodeCount?a.episodeCount+' episodes':''].filter(Boolean).join(' · '))}</small>
          <div class="row">${providers.size?[...providers].map(([name,url])=>`<a class="chip" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`).join(''):'<small>No provider listed</small>'}
          <a href="https://kitsu.app/anime/${row.id}" target="_blank" rel="noopener noreferrer">Details ↗</a></div></div></article>`;
      }).join('')||'No titles found. Try a shorter title.';
    }catch{
      if(out.isConnected&&request===task){
        out.innerHTML='<span>Title lookup unavailable. Try the services above.</span><button type="button" class="chip">Retry</button>';
        out.querySelector('button').onclick=search;
      }
    }
  }
  form.onsubmit=e=>{e.preventDefault();void search()};
  void search();
}
