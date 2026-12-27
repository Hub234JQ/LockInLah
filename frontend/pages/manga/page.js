function mangaPage(){
  VIEW='manga';queueMicrotask(mgWatchMore);queueMicrotask(mgPullLists);
  if((MG.activeSrc==='other'&&!mgOtherOwner())||!mgOtherItemAllowed(MG.cur))mgOtherReset();
  if(!canMediaAdmin()){document.body.classList.remove('mg-shell');app.innerHTML=mediaDeniedHTML('Manga');return}
  if(!FEAT.games||!FEAT.manga){document.body.classList.remove('mg-shell');app.innerHTML=featOffHTML(!FEAT.manga?'Manga':'Games');return}
  if(!document.body.classList.contains('mg-shell'))mgPush('hub');
  document.body.classList.add('mg-shell');
  const bnav=cur=>`<nav class="mg-bnav" aria-label="Manga navigation">
    <b class="mg-nav-label">Manga</b>
    ${[['library','Library','book'],['activity','Activity','clock'],['browse','Browse','search'],['more','More','gear']].map(([id,label,icon])=>
      `<button type="button"${cur===id?' class="on" aria-current="page"':''} data-a="mg-tab" data-v="${id}"><span class="mg-bni">${ic(icon)}</span>${label}</button>`
    ).join('')}
  </nav>`;
  if(MG.linked?.key===mgLinkKey()&&(!MG.linked.owner||MG.linked.owner===mgOtherOwner())){mgRenderLinkedManga(MG.linked,bnav('browse'));return}
  MG.linked=null;
  if(MG.linkCatalog&&MG.linkCatalog.key!==mgLinkKey())mgClearLinkCatalog();
  mgWatchOtherSync();
  const lib=mgLib(),px=mgProxy();
  if(MG.tab==='updates'||MG.tab==='history'){MG.activityView=MG.tab;MG.tab='activity'}
  if(MG.linkCatalog){mgRenderLinkCatalog(bnav('browse'));return}


  if(MG.cur){
    const m=MG.cur,privateTitle=m.src==='other',saved=mgInLib(m.id),pr=(privateTitle?mgOtherProgress(m.owner):mgProg())[m.id]||{read:{},last:null};
    const chapterProvider=MG.chapters[0]?.src||(privateTitle?'other':m.wcId?'weebcentral':m.mpPath?'mangapill':m.mdId?'mangadex':null);
    const providerName={weebcentral:'WeebCentral',mangapill:'MangaPill',mangadex:'MangaDex',other:'Other'}[chapterProvider];
    let contIdx=-1;
    if(MG.chapters.length){
      /* Mihon Resume logic: if last chapter is still unread, resume it; else open the next unread chapter in ascending order */
      if(pr.last?.chId&&!pr.read?.[pr.last.chId])contIdx=MG.chapters.findIndex(c=>c.id===pr.last.chId);
      if(contIdx<0){
        const order=MG.sort==='desc'?[...MG.chapters.keys()].reverse():[...MG.chapters.keys()];
        const nextUnread=order.find(i=>!pr.read?.[MG.chapters[i].id]);
        contIdx=nextUnread!==undefined?nextUnread:order[order.length-1];
      }
    }
    const bgCov=!privateTitle&&mgSafeUrl(m.cover)&&!mgHostIs(m.cover,'uploads.mangadex.org')?`style="background-image:url('${esc(m.cover)}')"`:'';
    const downloads=mgDlIdx(),job=MG_DL_JOBS.get(mgDlKey(m.id,''));
    const pendingDownloads=MG.chapters.some(ch=>!downloads[mgDlKey(m.id,ch.id)]);
    const chHTML=(privateTitle||m.mdId||m.wcId||m.mpPath)?(
      `<div class="mg-ch-bar">
        <h3>${MG.chBusy?'Chapters':MG.chapters.length+' chapter'+(MG.chapters.length===1?'':'s')}</h3>
        ${m.mdId?`<select id="mg-lang" aria-label="Chapter language" style="width:auto;min-width:96px">
          <option value="en"${MG.lang==='en'?' selected':''}>English</option>
          <option value="ja"${MG.lang==='ja'?' selected':''}>Japanese</option>
          <option value="all"${MG.lang==='all'?' selected':''}>All</option>
        </select>`:''}
        ${!MG.chBusy&&MG.chapters.length&&(job?.running||pendingDownloads)?`<button type="button" class="chip" data-a="mg-dl-all" ${job?.cancelled&&job.running?'disabled':''}>${job?.running?(job.cancelled?'Stopping…':'Stop downloads'):'Download all chapters'}</button>`:''}
        <button type="button" class="chip" data-a="mg-sort">${MG.sort==='desc'?'↓ Newest':'↑ Oldest'}</button>
      </div>
      ${job?`<p class="mut mg-download-status" role="status">${job.running?`Saving chapters · ${job.saved+job.failed}/${job.total}`:`${job.saved} saved offline${job.failed?` · ${job.failed} failed`:''}${job.cancelled?' · stopped':''}`}</p>`:''}
      ${MG.chBusy?'<div class="mg-ch-skel" role="status" aria-label="Loading chapters">'+'<i></i>'.repeat(7)+'</div>':MG.chErr?`<p class="mut">${esc(MG.chErr)}</p>`:
        `<div class="mg-ch-list">${MG.chapters.map((c,i)=>{
          const isRead=!!pr.read?.[c.id],isLast=pr.last?.chId===c.id;
          const label=[c.vol?'Vol.'+c.vol:'',c.ch?'Ch.'+c.ch:'',c.title||(!c.ch?'Oneshot':'')].filter(Boolean).join(' · ');
          const sub=[c.date,c.group,c.pages?c.pages+'p':'',isLast?'Resume':''].filter(Boolean).join(' · ');
          const dlK=mgDlKey(m.id,c.id),dlBusy=MG_DL_BUSY[dlK],dlDone=!!downloads[dlK];
          const dlIco=dlBusy?esc(dlBusy):(dlDone?'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>':'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>');
          return `<div class="mg-ch${isRead?' read':''}">
            <span class="mg-ch-dot" aria-hidden="true"></span>
            <button type="button" class="mg-ch-main" data-a="mg-read" data-v="${i}">
              <div class="mg-ch-title">${esc(label)}</div>
              <div class="mg-ch-sub">${esc([sub,dlDone?'Offline':''].filter(Boolean).join(' · '))}</div>
            </button>
            <button type="button" class="mg-ch-dl${dlDone?' done':''}${dlBusy?' busy':''}" data-a="mg-dl" data-v="${i}" title="${dlDone?'Downloaded offline (tap to remove)':'Download for offline reading'}" aria-label="${dlDone?'Remove offline chapter':'Download chapter'}" ${dlBusy||job?.running?"disabled":""}>${dlIco}</button>
            <button type="button" class="chip mg-ch-mark" data-a="mg-mark" data-v="${esc(c.id)}" title="${isRead?'Mark unread':'Mark read'}">${isRead?'✓':'○'}</button>
          </div>`;
        }).join('')}</div>`}`
    ):`<div style="text-align:center;padding:10px 0"><p class="mut" style="margin:0 0 10px">Load readable chapters inside LockInLah:</p>
      ${/^kt:\d+$/.test(m.id)?`<a class="chip" href="https://kitsu.app/manga/${m.id.slice(3)}" target="_blank" rel="noopener noreferrer">Kitsu ↗</a>`:''}
      <button type="button" class="btn" data-a="mg-match-dex">Load chapters</button>
      ${MG.chBusy?'<p class="mut" style="margin-top:8px">Finding chapters…</p>':MG.chErr?`<p class="mut" style="margin-top:8px">${esc(MG.chErr)}</p>`:''}
    </div>`;

    app.innerHTML=`<div class="mg-head">
      <button type="button" class="backbtn" data-a="mg-back" title="Back to Manga" aria-label="Back to Manga">${ic('chevl')}</button>
      <h2>Manga</h2>
    </div>
    <section class="mg-hero">
      ${bgCov?`<div class="mg-hero-bg" ${bgCov}></div>`:''}
      <div class="mg-detail">
        <div class="mg-detail-cov">${mgCoverHTML(m)}</div>
        <div class="mg-detail-info">
          <h3>${esc(m.title)}</h3>
          <p class="mg-provider">${providerName?`<span class="mg-pill">${ic('book')} ${providerName}</span>`:MG.chBusy?'Finding a chapter source…':'No chapter source yet'}</p>
          <div class="mg-submeta">${[m.status,m.year,m.score,m.chaptersCount?m.chaptersCount+' ch':''].filter(Boolean).map(t=>`<span>${esc(String(t))}</span>`).join(' · ')}</div>
          <div class="mg-act-bar">
            ${contIdx>=0?`<button type="button" class="btn mg-icon-action" data-a="mg-read" data-v="${contIdx}" aria-label="${pr.last?.chId?'Resume reading':'Start reading'}" title="${pr.last?.chId?'Resume reading':'Start reading'}">${ic('play')}</button>`:''}
            <button type="button" class="chip mg-icon-action${saved?' on':''}" data-a="mg-lib-cur" aria-haspopup="dialog" aria-label="${saved?'Manage library folder':'Add to library'}" title="${saved?'In your library':'Add to library'}">${ic('book')}</button>
            ${privateTitle||m.mdId||m.wcId||m.mpPath?`<button type="button" class="chip mg-icon-action" data-a="mg-refresh" aria-label="Refresh chapters" title="Refresh chapters" ${MG.chBusy?'disabled':''}>${ic('refresh')}</button>`:''}
          </div>
          ${privateTitle?'':'<div class="mg-trk" id="mg-trk"></div>'}
        </div>
      </div>
      ${m.desc?`<div class="mg-syn"><p class="mg-desc${MG.descOpen?'':' clamp'}">${esc(m.desc)}</p>${m.desc.length>180?`<button type="button" class="chip" data-a="mg-desc" style="margin-top:6px;font-size:11px;padding:3px 10px">${MG.descOpen?'Show less':'Show more'}</button>`:''}</div>`:''}
      ${(m.tags||[]).length?`<div class="mg-tags">${m.tags.map(t=>`<span class="mg-tag">${esc(String(t))}</span>`).join('')}</div>`:''}
    </section>
    <section class="mg-ch-wrap">${chHTML}</section>
    ${contIdx>=0?`<button type="button" class="mg-fab mg-icon-action" data-a="mg-read" data-v="${contIdx}" aria-label="${pr.last?.chId?'Resume reading':'Start reading'}" title="${pr.last?.chId?'Resume reading':'Start reading'}">${ic('play')}</button>`:''}
    ${MG.chBusy?mediaLoadingBadge('Loading chapters…'):''}
    ${bnav(MG.tab)}`;
    const langSel=document.getElementById('mg-lang');
    if(langSel)langSel.onchange=()=>{MG.lang=langSel.value;mgLoadChapters()};
    const tr=document.getElementById('mg-trk');
    if(tr){
      const read=MG.chapters.reduce((n,c)=>pr.read?.[c.id]?Math.max(n,parseInt(c.ch,10)||mgExtractChNum(mgChLabel(c))):n,Number(m.alProg||0));
      loadListCode().then(()=>{if(tr.isConnected)window.mediaRow(tr,'manga',{alId:m.alId,title:m.title,cover:m.cover,read})}).catch(()=>{});
    }
    return;
  }

  let body='',headTitle={library:'Library',activity:'Activity',browse:'Browse',more:'More'}[MG.tab]||'Browse';
  if(MG.tab==='library'){
    const visible=mgVisibleLib(),shelves=mgShelves(),smap=mgShelfMap();
    if(MG.shelf&&!shelves.some(x=>x.id===MG.shelf))MG.shelf='';
    const curShelf=shelves.find(x=>x.id===MG.shelf);
    const folderFor=item=>shelves.some(folder=>folder.id===smap[item.id])?smap[item.id]:'';
    const inShelf=visible.map((m,i)=>[m,i]).filter(([m])=>folderFor(m)===(MG.shelf||''));
    const sources=[...new Set(inShelf.map(([m])=>m.src||'unknown'))];
    if(!sources.includes(MG.libraryFilter))MG.libraryFilter='';
    const labels={weebcentral:'WeebCentral',mangadex:'MangaDex',mangapill:'MangaPill',anilist:'AniList',kitsu:'Kitsu',other:'Other',unknown:'Imported'};
    const shelfBar=visible.length||shelves.length?`<div class="mg-shelves" role="group" aria-label="Libraries">
      <button type="button" class="chip${!MG.shelf?' on':''}" data-a="mg-shelf" data-v="" aria-pressed="${!MG.shelf}">Folder 1 <span class="mut">${visible.filter(m=>!folderFor(m)).length}</span></button>
      ${shelves.map(x=>`<button type="button" class="chip${MG.shelf===x.id?' on':''}" data-a="mg-shelf" data-v="${esc(x.id)}" aria-pressed="${MG.shelf===x.id}">${esc(x.name)} <span class="mut">${visible.filter(m=>smap[m.id]===x.id).length}</span></button>`).join('')}
      <button type="button" class="chip" data-a="mg-shelf-new">${ic('plus')} New library</button>
      ${curShelf?`<button type="button" class="chip" data-a="mg-shelf-ren">Rename</button><button type="button" class="chip" data-a="mg-shelf-del">Delete</button>`:''}
    </div>${MG.shelfEdit?`<form class="mg-shelf-form" id="mg-shelf-form"><input id="mg-shelf-name" type="text" maxlength="24" required aria-label="Library name" placeholder="Library name" value="${MG.shelfEdit==='new'?'':esc(curShelf?.name||'')}"><button type="submit" class="btn">${MG.shelfEdit==='new'?'Create':'Save'}</button><button type="button" class="chip" data-a="mg-shelf-cancel">Cancel</button></form>`:''}`:'';
    body=shelfBar+(inShelf.length?`<div class="mg-library-tools">
        <input type="search" id="mg-library-search" aria-label="Search this folder" placeholder="Search this folder…" value="${esc(MG.libraryQuery||'')}">
        <select id="mg-library-filter" aria-label="Filter library by source"><option value="">All sources</option>${sources.map(source=>`<option value="${esc(source)}"${source===MG.libraryFilter?' selected':''}>${esc(labels[source]||source)}</option>`).join('')}</select>
      </div>
      <div class="mg-grid" id="mg-library-grid">${inShelf.map(([m,i])=>mangaCardHTML(m,i,true)).join('')}</div>
      <p id="mg-library-empty" class="zone mut" role="status" hidden>No titles match your filters.</p>`
      :visible.length?`<div class="zone mg-activity-empty"><p>This folder is empty. Use the library button on a title to move it here.</p></div>`
      :`<div class="zone mg-activity-empty"><p>Your library is empty.</p><button type="button" class="btn" data-a="mg-tab" data-v="browse">Browse manga</button></div>`);

  }else if(MG.tab==='activity'){
    const view=MG.activityView;
    body=`<div class="mg-activity-filter" role="group" aria-label="Activity filter">
      ${[['updates','Updates'],['history','History']].map(([id,label])=>`<button type="button" class="chip${view===id?' on':''}" data-a="mg-activity-view" data-v="${id}" aria-pressed="${view===id}">${label}</button>`).join('')}
    </div>
    <div class="mg-activity single">
      ${view==='history'?mgActivityHistory():mgActivityUpdates(lib)}
    </div>`;
  }else if(MG.tab==='more'){
    const cfg=mgCfg();
    body=`<div class="mg-more-list">
      <div class="mg-more-stack">
      <section class="mg-more-row" aria-labelledby="mg-backups-title">
        <h3 id="mg-backups-title">Library backups</h3>
        <p class="mut">Save or restore your library and reading progress.</p>
        <div class="mg-backup-actions">
          <button type="button" class="chip" data-a="mg-bak-import" data-v="mg-tachibk-file">Import Mihon backup</button>
          <button type="button" class="chip" data-a="mg-bak-exp">Export LockInLah</button>
          <button type="button" class="chip" data-a="mg-bak-import" data-v="mg-json-file">Import LockInLah</button>
          <input id="mg-tachibk-file" type="file" accept=".tachibk,.proto.gz,.gz" hidden>
          <input id="mg-json-file" type="file" accept=".json,application/json" hidden>
        </div>
      </section>
      <section class="mg-more-row" aria-labelledby="mg-tracking-title">
        <h3 id="mg-tracking-title">Trackers</h3>
        <p class="mut">Bring your list from Kitsu, AniList or MyAnimeList. Chapters you finish here are counted on My List and sent back. Link the same account in Mihon, and the chapters you read there show up here.</p>
        <div class="mg-backup-actions"><button type="button" class="btn" data-a="mg-trackers" data-v="link">Link my accounts</button><button type="button" class="chip" data-a="mg-trackers">Open My List</button></div>
      </section>
      ${MG.syncMsg?`<p class="zone mut" role="status">${esc(MG.syncMsg)}</p>`:''}
      </div>
      <div class="mg-more-stack">
      <div class="mg-more-row">
        <div class="mg-more-top"><div><b>Reading mode</b><div class="mut" style="font-size:12.5px;margin-top:2px">Used when you open a chapter</div></div>
        <div class="mg-more-seg">${[['webtoon','Scroll'],['rtl','Right→left'],['ltr','Left→right']].map(([v,l])=>`<button type="button" class="chip${cfg.mode===v?' on':''}" data-a="mg-def-mode" data-v="${v}">${l}</button>`).join('')}</div></div>
      </div>
      ${mgWorkerSettingsHTML(px)}
      ${(()=>{const dls=Object.entries(mgDlIdx()).filter(([key])=>mgDlVisible(key)).sort((a,b)=>(b[1].at||0)-(a[1].at||0));const mb=(dls.reduce((s,[,v])=>s+(v.size||0),0)/1048576).toFixed(1);if(!dls.length)return '';return `<div class="mg-more-row">
        <div class="mg-more-top">
          <div><b>Downloads</b><div class="mut" style="font-size:12.5px;margin-top:2px">${dls.length?`${dls.length} chapter${dls.length===1?'':'s'} · ${mb} MB saved on this device`:'Tap ↓ on any chapter to save it for offline reading.'}</div></div>
          ${dls.length?'<button type="button" class="chip" data-a="mg-dl-clear">Clear all</button>':''}
        </div>
        ${dls.length?`<div class="mg-hist" style="margin-top:4px">${dls.slice(0,12).map(([k,d])=>`<div class="mg-upd-subrow" style="padding:8px 2px">
          <div><span style="font-weight:600">${esc(d.mangaTitle||'Manga')}</span><small>${esc(d.chTitle||'Chapter')}</small></div>
          <div style="display:flex;gap:6px;flex:none">
            <button type="button" class="chip" data-a="mg-dl-open" data-v="${esc(k)}" style="min-height:28px;padding:3px 10px;font-size:11.5px">Read</button>
            <button type="button" class="chip" data-a="mg-dl-del" data-v="${esc(k)}" title="Delete" style="min-height:28px;padding:3px 8px;font-size:11.5px">✕</button>
          </div>
        </div>`).join('')}</div>`:''}
      </div>`})()}
      <div class="mg-more-row">
        <div class="mg-more-top">
          <div><b>Local PDF / CBZ / Folder</b><div class="mut" style="font-size:12.5px;margin-top:2px">Read downloaded chapters offline.</div></div>
          <button type="button" class="chip" data-a="mg-open-local">Open</button>
        </div>
      </div>
      </div>
    </div>`;
  }else if(MG.activeSrc){
    const grouped=MG.activeSrc==='combined';
    const sObj=grouped?MG_COMBINED_SOURCE:mgAllSources().find(x=>x.id===MG.activeSrc)||MG_BUILTIN_SOURCES[0];
    headTitle=sObj.name;
    const other=MG.activeSrc==='other',connection=other?mgOtherConfig():null;
    const formats=other?mgOtherFormats(connection):[];
    const recent=other&&mgOtherRecentReader(connection,MG.otherFormat),fc=other&&MG.otherFormat==='fc';
    if(other&&!formats.length)body=`<div class="mg-err-box">
      <b>${mgOtherCloud?.loading?'Checking your account…':'Connect a private catalog'}</b>
      ${mgOtherCloud?.loading?'':'<p class="mut">Open Manga on a device where Other already works while signed in to this account, or configure a connection here.</p><button type="button" class="btn" data-a="mg-other-setup">Configure</button>'}
    </div>`;
    else if(other&&MG.browseTab==='search'){
      if(!MG.catalogStarted&&!MG.busy)queueMicrotask(()=>{
        if(VIEW==='manga'&&MG.tab==='browse'&&MG.browseTab==='search'&&MG.activeSrc==='other'&&!MG.catalogStarted)
          void mgSearchOtherTitles(MG.q,false);
      });
      body=mgOtherSearchHTML(formats);
    }
    else body=`${formats.length>1?`<div class="mg-subtabs" role="group" aria-label="Other catalog">
      ${formats.map(([format,origin])=>`<button type="button" class="${MG.otherFormat===format?'on':''}" data-a="mg-other-format" data-v="${format}" aria-pressed="${MG.otherFormat===format}">${esc(mgOtherSourceName(origin))}</button>`).join('')}
    </div>`:''}${other?mgSearchFormHTML(recent?'Filter the five newest catalog pages':'Search '+sObj.name+'…',recent?'Filter recent titles':'Search manga'):
      mgBrowseSearchBar('Search '+sObj.name+'…')}
    ${grouped?'<div class="mg-catalog-toolbar">':''}
    ${grouped?`<div class="mg-worker-options mg-catalog-filters" role="group" aria-label="Manga source">
      ${[{id:'all',name:'All'},...mgRegularSources()].map(({id,name})=>`<button type="button" class="chip${MG.source===id?' on':''}" data-a="mg-src" data-v="${id}" aria-pressed="${MG.source===id}">${esc(name.replace(' Catalog',''))}</button>`).join('')}
    </div>`:''}
    ${!other?mgBrowseFiltersHTML():''}
    <div class="mg-src-row">
      ${recent||fc?'<span class="mut">Latest galleries</span>':other&&MG.otherFormat==='gallery'?`<select id="mg-gallery-category" aria-label="Filter gallery categories" style="width:auto">${MG_GALLERY_CATEGORIES.map(([value,label])=>`<option value="${value}"${(MG.galleryCategory||'')===value?' selected':''}>${label}</option>`).join('')}</select>`:!['anilist','mangapill'].includes(MG.activeSrc)?`<div style="display:flex;gap:6px"><button type="button" class="chip${MG.browseMode==='popular'?' on':''}" data-a="mg-bmode" data-v="popular">Popular</button><button type="button" class="chip${MG.browseMode==='latest'?' on':''}" data-a="mg-bmode" data-v="latest">Latest</button></div>`:'<span></span>'}
      ${['auto','doujinshi','weebcentral'].includes(MG.activeSrc)?`<div class="mg-src-seg" role="group" aria-label="Status">${[['','All'],['done','Finished'],['ongoing','Ongoing']].map(([v,l])=>`<button type="button" class="chip${MG.statusF===v?' on':''}" data-a="mg-status" data-v="${v}" aria-pressed="${MG.statusF===v}">${l}</button>`).join('')}</div>`:''}
    </div>
    ${grouped?'</div>':''}
    ${MG.err&&!MG.results.length?`<div class="mg-err-box" role="alert">${/Worker code/i.test(MG.err)?`<b>Your Manga Worker needs an update</b><p class="mut">Copy the new code, then in Cloudflare open your Worker → Edit code → paste over everything → Deploy. Then tap Try again.</p><div class="row" style="gap:8px;justify-content:center"><button type="button" class="btn" data-a="mg-proxy-copy">Copy Worker code</button><button type="button" class="chip" data-a="mg-retry">Try again</button></div>${MG.setupMsg?`<p class="mut" role="status">${esc(MG.setupMsg)}</p>`:''}`:`<b>${/fetch|network|load failed/i.test(MG.err)?'Could not reach the source':'Nothing to show'}</b><p class="mut">${/fetch|network|load failed/i.test(MG.err)?'Check your internet, or the Manga Worker in More.':esc(MG.err)}</p><button type="button" class="btn" data-a="mg-retry">Try again</button>`}</div>`:MG.err?`<p class="mut" style="margin:0 0 10px">${esc(MG.err)}</p>`:''}
    ${MG.source==='anilist'&&MG.anilistFallback&&MG.results.length?'<p class="mut" role="status">AniList unavailable. Showing Kitsu results.</p>':''}
    ${MG.results.length?mgBrowseHTML(grouped?(mgRegularSources().find(source=>source.id===MG.source)||sObj):sObj)
      :(MG.busy?`<div class="mg-grid">${mgSkelCards(12)}</div>`:(MG.err?'':'<p class="mut">Type a manga title above and press Search.</p>'))}`;
    if(other&&MG.browseTab!=='search')body=mgPrivateLinksHTML()+body;
    if(other&&MG.browseTab==='search')headTitle='Browse';
  }else{
    /* Sources, Search and Local share one bar, so nothing moves when you switch */
    const sub=`<div class="aw-tabs-bar mg-search-toolbar">${mgBrowseTabs(true)}${MG.browseTab==='local'?'<div class="mg-search aw-tabs-search"><div class="mg-search-wrap"><span class="mut mg-bar-note">Read files from this device</span></div><label class="btn" for="mg-local-files">Choose files</label></div>'
      :`<div class="mg-search aw-tabs-search"><div class="mg-search-wrap"><input type="search" id="mg-source-filter" aria-label="Find a source" placeholder="Find a source…" value="${esc(MG.sourceFilter||'')}"></div><button type="button" class="btn${MG.addOpen?'':' alt'}" data-a="mg-add-toggle" aria-pressed="${!!MG.addOpen}">${MG.addOpen?'Done':'Manage sources'}</button></div>`}</div>`;
    if(MG.browseTab==='local'){
      body=sub+`<div class="mg-local-drop" id="mg-drop">
        <b>Read offline manga</b>
        <p class="mut" style="margin:0;font-size:13px;max-width:310px">Open downloaded manga chapters directly in the reader — nothing is uploaded.</p>
        <div class="mg-steps">
          <div class="mg-step"><b>1. Pick files</b>Choose a PDF, a CBZ or ZIP archive, or a folder of page images.</div>
          <div class="mg-step"><b>2. Read smoothly</b>Vertical scroll, RTL or LTR with saved zoom &amp; swipe support.</div>
        </div>
        <div class="mg-local-btns">
          <label class="btn mg-local-btn">Choose PDF / CBZ / Images<input type="file" id="mg-local-files" accept=".pdf,.cbz,.zip,image/*" multiple hidden></label>
          <label class="btn alt mg-local-btn">Choose chapter folder<input type="file" id="mg-local-dir" webkitdirectory multiple hidden></label>
        </div>
        <p class="mut" id="mg-local-status" role="status"></p>
        ${MG.lastLocal?`<p class="mut" style="margin:2px 0 0;font-size:12px">Last opened: <b>${esc(MG.lastLocal)}</b></p>`:''}
        ${MG.err?`<p class="mut" style="margin:0">${esc(MG.err)}</p>`:''}
      </div>`;
    }else if(MG.browseTab==='search'){
      const enabled=mgRegularSources();
      const recs=mgRecents();
      if(!MG.catalogStarted&&!MG.busy)queueMicrotask(()=>{
        if(VIEW==='manga'&&MG.tab==='browse'&&MG.browseTab==='search'&&!MG.activeSrc&&!MG.catalogStarted)void mgDoSearch(MG.q);
      });
      body=mgBrowseSearchBar('Search manga…')+`<section class="card mg-search-layout">${mgSearchScopes(false)}
        ${mgSearchSourcesHTML(enabled.map(({id,name})=>({id,name:name.replace(' Catalog','')})),MG.source,'mg-src')}
        ${mgBrowseFiltersHTML()}</section>`+
        `${!MG.results.length&&!MG.busy?mgSearchSuggestionsHTML(recs,MG_POPULAR_Q):''}
      ${MG.err&&!MG.results.length?`<div class="mg-err-box" role="alert">${/Worker code/i.test(MG.err)?`<b>Your Manga Worker needs an update</b><p class="mut">Copy the new code, then in Cloudflare open your Worker → Edit code → paste over everything → Deploy. Then tap Try again.</p><div class="row" style="gap:8px;justify-content:center"><button type="button" class="btn" data-a="mg-proxy-copy">Copy Worker code</button><button type="button" class="chip" data-a="mg-retry">Try again</button></div>${MG.setupMsg?`<p class="mut" role="status">${esc(MG.setupMsg)}</p>`:''}`:`<b>${/fetch|network|load failed/i.test(MG.err)?'Could not reach the source':'Nothing to show'}</b><p class="mut">${/fetch|network|load failed/i.test(MG.err)?'Check your internet, or the Manga Worker in More.':esc(MG.err)}</p><button type="button" class="btn" data-a="mg-retry">Try again</button>`}</div>`:MG.err?`<p class="mut" style="margin:0 0 10px">${esc(MG.err)}</p>`:''}
      ${MG.results.length?mgBrowseHTML({name:MG.source==='all'?'all sources':(mgAllSources().find(x=>x.id===MG.source)?.name||'this source')}):(MG.busy?`<div class="mg-grid">${mgSkelCards(12)}</div>`:'')}`;
    }else{
      const pins=mgPins(),dis=new Set(mgDisabled());
      const sources=(MG.addOpen?mgAllSources():[
        ...(mgRegularSources().length?[MG_COMBINED_SOURCE]:[]),
        ...mgEnabledSources().filter(source=>source.custom||source.id==='other')
      ]).sort((a,b)=>Number(pins.includes(b.id))-Number(pins.includes(a.id))||a.name.localeCompare(b.name));
      body=sub+`${MG.addOpen?`<details class="card mg-source-manager"${MG.addSourceOpen?' open':''}>
        <summary>Add new source</summary>
        <form class="mg-source-add" id="mg-link-form">
          <input type="url" id="mg-cust-url" aria-label="Manga or chapter URL" placeholder="Paste a manga or chapter URL" value="${esc(discoveryLinkValue('manga'))}" required>
          <select id="mg-source-destination" aria-label="Source destination">
            <option value="">Detect destination</option><option value="regular">Manga</option>
            ${mgOtherOwner()?'<option value="other">Other manga</option>':''}
          </select>
          <button type="submit" class="btn" name="check">Check &amp; add</button>
          <button type="submit" class="btn alt" name="open">Open link</button>
          <button type="submit" class="chip" name="save">Save link only</button>
          <p class="mut" id="mg-link-status" role="status">${esc(MG.addMsg)}</p>
        </form>
      </details>`:''}
      <div class="mg-source-grid" id="mg-source-grid">${sources.map(source=>{
        const id=esc(source.id), on=!dis.has(source.id), pinned=pins.includes(source.id);
        return `<article class="mg-src-item" data-source-name="${esc(source.name+' '+source.lang)}">
          <button type="button" class="mg-src-go" data-a="${source.custom?'mg-open-cust':'mg-pick-src'}" data-v="${id}" ${on?'':'disabled'}>
            <span class="mg-src-ic" style="--sc:${source.color}"><svg viewBox="0 0 24 24" aria-hidden="true">${source.svg}</svg></span>
            <span class="mg-src-tx"><b>${esc(source.name)}</b><small>${esc(source.lang)}</small></span>
          </button>
          <div class="mg-source-actions">
          ${MG.addOpen?`<button type="button" class="chip" data-a="mg-src-toggle" data-v="${id}" aria-label="Enable ${esc(source.name)}" aria-pressed="${on}">${on?'On':'Off'}</button>
            ${source.custom?`<button type="button" class="chip" data-a="mg-cust-del" data-v="${id}" aria-label="Remove ${esc(source.name)}">${ic('trash')}</button>`:''}`:
            `${!source.custom&&source.id!=='anilist'?`<button type="button" class="mg-src-lat" data-a="mg-pick-lat" data-v="${id}" aria-label="Latest on ${esc(source.name)}">Latest</button>`:''}
              <button type="button" class="mg-src-pin${pinned?' on':''}" data-a="mg-pin-src" data-v="${id}" aria-label="${pinned?'Unpin':'Pin'} ${esc(source.name)}">${MG_PIN_SVG}</button>`}
          </div>
        </article>`;
      }).join('')}</div>
      <p class="mut" id="mg-source-empty" hidden>No sources match.</p>
      <div id="mg-source-pages" class="row" hidden>
        <button type="button" class="chip" data-source-step="-1">Previous</button><span role="status"></span><button type="button" class="chip" data-source-step="1">Next</button>
      </div>
      <details class="zone"><summary>Read on publisher sites</summary>
        <div class="media-directory-grid">${[['Shonen Jump','www.viz.com/shonenjump'],['VIZ Manga','www.viz.com/vizmanga'],['Kodansha','kodansha.us/browse/'],['Omoi','www.omoi.com/discover'],['WEBTOON','www.webtoons.com/en/originals'],['Comikey','comikey.com/comics/'],['MANGA Plus','mangaplus.shueisha.co.jp/updates'],['J-Novel Club','j-novel.club/series?type=manga'],['BOOK☆WALKER','bookwalker.com/']].map(([name,url])=>`<a class="media-directory-link" href="https://${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`).join('')}</div>
      </details>${mediaDirectoryHTML('stores')}`;
    }
  }

  app.innerHTML=`<div class="mg-head">
    ${MG.activeSrc?`<button type="button" class="backbtn" data-a="mg-src-back" title="Back to Sources" aria-label="Back to Sources">${ic('chevl')}</button>`:`<button type="button" class="backbtn" data-a="mg-exit" title="Back" aria-label="Back">${ic('chevl')}</button>`}
    <h2>${esc(headTitle)}</h2>
  </div>
  ${body}
  ${MG.tab==='browse'&&MG.busy?pageLoader(MG.q?'Searching manga…':'Loading manga…'):''}
  ${bnav(MG.tab)}`;
  {const mh=app.querySelector(':scope>.mg-head');if(mh)requestAnimationFrame(()=>app.style.setProperty('--mg-head-h',mh.offsetHeight-6+'px'));} // the search bar pins right under the header

  bindMediaDirectory();
  const connectionFile=document.getElementById('mg-other-connection-file');
  if(connectionFile)connectionFile.onchange=()=>{
    const file=connectionFile.files?.[0];connectionFile.value='';
    if(file)mgImportOtherConnection(file);
  };
  const librarySearch=document.getElementById('mg-library-search');
  if(librarySearch){
    const filter=document.getElementById('mg-library-filter');
    const grid=document.getElementById('mg-library-grid');
    const applyFilters=()=>{
      MG.libraryQuery=librarySearch.value;MG.libraryFilter=filter.value;
      const query=MG.libraryQuery.trim().toLocaleLowerCase();
      let count=0;
      for(const card of grid.children){
        card.hidden=!(card.dataset.libraryTitle.toLocaleLowerCase().includes(query)&&(!filter.value||card.dataset.librarySource===filter.value));
        if(!card.hidden)count++;
      }
      document.getElementById('mg-library-empty').hidden=count>0;
    };
    librarySearch.oninput=applyFilters;filter.onchange=applyFilters;applyFilters();
  }
  const shf=document.getElementById('mg-shelf-form');
  if(shf){
    const inp=document.getElementById('mg-shelf-name');inp.focus();
    shf.onsubmit=e=>{e.preventDefault();const name=inp.value.trim();if(!name)return;const list=mgShelves();
      if(MG.shelfEdit==='new'){const id='s'+Date.now().toString(36);list.push({id,name});MG.shelf=id}
      else{const x=list.find(y=>y.id===MG.shelf);if(x)x.name=name}
      ls.set('amlq-manga-shelves',list);MG.shelfEdit='';mangaPage()};
  }
  const sf=document.getElementById('mg-search-form');
  if(sf)sf.onsubmit=e=>{e.preventDefault();mgDoSearch(document.getElementById('mg-q')?.value||'')};
  for(const [id,key] of [['mg-manga-genre','genre'],['mg-manga-type','publicationType']]){
    const filter=document.getElementById(id);
    if(filter)filter.onchange=()=>{
      MG[key]=filter.value;
      void mgDoSearch(document.getElementById('mg-q')?.value??MG.q);
      document.getElementById(id)?.focus({preventScroll:true});
    };
  }
  const galleryCategory=document.getElementById('mg-gallery-category');
  if(galleryCategory)galleryCategory.onchange=()=>{
    MG.galleryCategory=galleryCategory.value;
    mgDoSearch('');
    document.getElementById('mg-gallery-category')?.focus({preventScroll:true});
  };
  const sourceFilter=document.getElementById('mg-source-filter');
  if(sourceFilter){
    const cards=[...document.querySelector('#mg-source-grid').children];
    const pages=document.getElementById('mg-source-pages');
    const empty=document.getElementById('mg-source-empty');
    const show=()=>{
      const matches=cards.filter(card=>card.dataset.sourceName.toLowerCase().includes(sourceFilter.value.trim().toLowerCase()));
      const total=Math.max(1,Math.ceil(matches.length/25));
      MG.sourcePage=Math.min(Math.max(MG.sourcePage||0,0),total-1);
      const visible=new Set(matches.slice(MG.sourcePage*25,(MG.sourcePage+1)*25));
      cards.forEach(card=>{card.hidden=!visible.has(card)});
      empty.hidden=!!matches.length;
      pages.hidden=total<=1;
      pages.querySelector('span').textContent=`Page ${MG.sourcePage+1} of ${total}`;
      pages.firstElementChild.disabled=MG.sourcePage===0;
      pages.lastElementChild.disabled=MG.sourcePage===total-1;
    };
    sourceFilter.oninput=()=>{MG.sourceFilter=sourceFilter.value;MG.sourcePage=0;show()};
    pages.onclick=event=>{const step=Number(event.target.dataset.sourceStep);if(step){MG.sourcePage+=step;show()}};
    show();
  }
  const linkForm=document.getElementById('mg-link-form');
  if(linkForm){
    const destination=document.getElementById('mg-source-destination');
    destination.value=mgOtherOwner()&&discoveryLinkValue('manga')?'other':MG.addDestination||'';
    linkForm.closest('details').ontoggle=event=>{MG.addSourceOpen=event.currentTarget.open};
    destination.onchange=()=>{MG.addDestination=destination.value};
    linkForm.querySelector('input').oninput=event=>editDiscoveryLink('manga',event.target.value);
    linkForm.onsubmit=async event=>{
      event.preventDefault();
      const opening=event.submitter?.name==='open';
      const field=document.getElementById('mg-cust-url'),status=document.getElementById('mg-link-status');
      const url=awPastedURL(field.value.trim()),key=mgLinkKey();
      if(!url){status.textContent='Enter a public HTTPS manga or chapter link.';return}
      const controls=[...linkForm.querySelectorAll('button,input,select')];
      if(controls.some(control=>control.disabled)||!canMediaAdmin())return;
      const picked=destination.value;
      let result={category:mgLinkCategory(url)};
      if(!opening&&event.submitter?.name!=='save'){
        controls.forEach(control=>{control.disabled=true});
        status.textContent='Checking manga link…';
        try{result=await mgCheckSourceLink(url,AbortSignal.timeout(8000))}
        catch{result={error:'The browser could not check this page. Try Open link or a direct chapter image.'}}
        finally{controls.forEach(control=>{control.disabled=false})}
      }
      if(!linkForm.isConnected||key!==mgLinkKey()||!canMediaAdmin())return;
      if(result.error){status.textContent=result.error;return}
      const category=result.category==='other'?'other':picked||result.category;
      if(!category){status.textContent='Choose Manga or Other manga for this source.';destination.focus();return}
      if(category==='other'&&!mgOtherOwner()){status.textContent='Other manga is unavailable for this account.';return}
      if(opening){
        mgOpenSavedLink({name:result.title||url.hostname,url:url.href},category==='other'?mgOtherOwner():'');
        return;
      }
      const saved=mgSaveSourceLink(url.href,result.title,category);
      if(!saved.ok){status.textContent=saved.message;return}
      MG.addMsg=saved.message;MG.addSourceOpen=true;
      editDiscoveryLink('manga','');MG.sourceFilter='';MG.sourcePage=0;
      mangaPage();document.getElementById('mg-cust-url')?.focus({preventScroll:true});
    };
  }
  const lf=document.getElementById('mg-local-files'),ld=document.getElementById('mg-local-dir'),dr=document.getElementById('mg-drop');
  if(lf)lf.onchange=()=>mgOpenLocalFiles(lf.files);
  if(ld)ld.onchange=()=>mgOpenLocalFiles(ld.files);
  const tb=document.getElementById('mg-tachibk-file'),jf=document.getElementById('mg-json-file');
  if(tb)tb.onchange=()=>{if(tb.files?.[0])mgImportTachibk(tb.files[0])};
  if(jf)jf.onchange=()=>{if(jf.files?.[0])mgImportBackupJson(jf.files[0])};
  if(dr){
    dr.ondragover=e=>{e.preventDefault();dr.classList.add('drag')};
    dr.ondragleave=()=>dr.classList.remove('drag');
    dr.ondrop=e=>{e.preventDefault();dr.classList.remove('drag');mgOpenLocalFiles(e.dataTransfer?.files)};
  }
}
