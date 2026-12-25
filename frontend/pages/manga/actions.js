function mangaAction(a,b){
  const v=b?.dataset?.v||'';
  if(a==='mg-tab'){
    const retainFocus=b?.closest('.mg-bnav')&&b.matches(':focus-visible');
    mgOtherReset();mgClearLinkCatalog();MG.linked=null;MG.tab=v;MG.cur=null;MG.activeSrc=null;MG.err='';MG.busy=false;MG.moreBusy=false;
    mgSearchRequest++;
    mangaPage();window.scrollTo(0,0);
    if(retainFocus)app.querySelector('.mg-bnav [aria-current=page]')?.focus({preventScroll:true});
  }
  else if(a==='mg-activity-view'){
    MG.activityView=v;
    mangaPage();
    app.querySelector('.mg-activity-filter [aria-pressed=true]')?.focus({preventScroll:true});
  }
  else if(a==='mg-btab'){
    mgOtherReset();mgSearchRequest++;MG.browseTab=v;MG.activeSrc=null;MG.source='all';MG.err='';MG.results=[];MG.busy=false;MG.moreBusy=false;MG.catalogStarted=false;mangaPage();
  }
  else if(a==='mg-search-scope'&&(v==='regular'||(v==='other'&&mgOtherOwner()))){
    if((v==='other')===(MG.activeSrc==='other'))return;
    mgOtherReset();mgSearchRequest++;MG.browseTab='search';MG.activeSrc=v==='other'?'other':null;
    MG.source=v==='other'?'other':'all';MG.catalogStarted=false;MG.results=[];MG.err='';MG.q='';MG.busy=false;MG.moreBusy=false;MG.hasMore=false;
    if(v==='other'){MG.otherSearchSource='all';MG.otherSearchNotice=''}
    mangaPage();
    app.querySelector('[data-a="mg-search-scope"][aria-pressed=true]')?.focus({preventScroll:true});
  }
  else if(a==='mg-pick-src'||a==='mg-pick-lat'){
    if(v==='other'&&!mgOtherOwner())return;
    mgOtherReset();
    MG.tab='browse';MG.browseTab='sources';MG.workerPanel='';
    MG.activeSrc=v;MG.source=v==='combined'?'all':v;MG.browseMode=a==='mg-pick-lat'?'latest':'popular';MG.q='';MG.statusF='';
    if(v!=='other')ls.set(MG_LASTSRC_KEY,v);
    mgPush('src');
    mgDoSearch('');
  }
  else if(a==='mg-other-search-source'&&MG.activeSrc==='other'&&MG.browseTab==='search'&&mgOtherOwner()&&
     (v==='all'||mgOtherFormats(mgOtherConfig()).some(([id])=>id===v))){
    MG.otherSearchSource=v;
    mgDoSearch(document.getElementById('mg-q')?.value??MG.q);
    app.querySelector('[data-a="mg-other-search-source"][aria-pressed=true]')?.focus({preventScroll:true});
  }
  else if(a==='mg-other-format'&&MG.activeSrc==='other'&&mgOtherOwner()&&mgOtherFormats(mgOtherConfig()).some(([id])=>id===v)){
    MG.otherFormat=v;mgDoSearch('');
  }
  else if(a==='mg-source-labels'){saveSourceLabels('manga',mgOtherOwner(),b)}
  else if(a==='mg-other-export'){mgExportOtherConnection()}
  else if(a==='mg-other-import'){document.getElementById('mg-other-connection-file')?.click()}
  else if(a==='mg-other-copy'||a==='mg-other-rotate'||a==='mg-other-connect'){mgOtherSetupAction(a,b)}
  else if(a==='mg-worker-configure'){
    MG.workerPanel=MG.workerPanel?'':'online';
    MG.setupMsg='';MG.otherSetupMsg='';
    mangaPage();
    app.querySelector('[data-a="mg-worker-configure"]')?.focus({preventScroll:true});
  }
  else if(a==='mg-worker-select'&&(v==='online'||(v==='private'&&mgOtherOwner()))){
    MG.workerPanel=v;
    mangaPage();
    app.querySelector('.mg-worker-options [aria-pressed=true]')?.focus({preventScroll:true});
  }
  else if(a==='mg-other-setup'&&mgOtherOwner()){
    mgOtherReset();MG.tab='more';MG.workerPanel='private';MG.otherSetupMsg='';
    mangaPage();
    document.getElementById('mg-worker-settings')?.scrollIntoView({block:'nearest'});
  }
  else if(a==='mg-bmode'){MG.browseMode=v;mgDoSearch(MG.q)}
  else if(a==='mg-more'){mgDoSearch(MG.q,true)}
  else if(a==='mg-q-clr'){
    mgDoSearch('');
    document.getElementById('mg-q')?.focus();
  }
  else if(a==='mg-q-pick'){mgDoSearch(v)}
  else if(a==='mg-rec-clr'){
    const owner=MG.activeSrc==='other'&&MG.browseTab==='search'?mgOtherOwner():'';
    ls.set(owner?mgOtherKey(owner,'search-recents'):MG_REC_KEY,[]);mangaPage();
  }
  else if(a==='mg-add-toggle'){MG.addOpen=!MG.addOpen;MG.addMsg='';mangaPage()}
  else if(a==='mg-src-toggle'){const d=mgDisabled(),i=d.indexOf(v);if(i>=0)d.splice(i,1);else d.push(v);mgSaveDisabled(d);mangaPage()}
  else if(a==='mg-open-private-link'&&mgOtherOwner()){
    const item=mgPrivateSourceLinks().find(entry=>entry.id===v);
    if(item)mgOpenSavedLink(item,mgOtherOwner());
  }
  else if(a==='mg-remove-private-link'&&mgOtherOwner()){
    const item=mgPrivateSourceLinks().find(entry=>entry.id===v);
    if(!item)return;
    const key=mgOtherDataKey(mgOtherOwner(),'sources');
    ls.set(key,ls.get(key,[]).filter(entry=>entry.url!==item.url));
    ls.set(mgLinkKey(),ls.get(mgLinkKey(),[]).filter(entry=>entry.url!==item.url));
    mangaPage();
  }
  else if(a==='mg-cust-del'){
    for(const key of [mgLinkKey(),MG_CUST_KEY]){
      const entries=ls.get(key,[]);
      if(entries.some(item=>item.id===v))ls.set(key,entries.filter(item=>item.id!==v));
    }
    mgSavePins(mgPins().filter(id=>id!==v));mgSaveDisabled(mgDisabled().filter(id=>id!==v));
    mangaPage();
  }
  else if(a==='mg-open-cust'){
    const item=mgAllSources().find(link=>link.custom&&link.id===v);
    const url=mgLinkUrl(item?.url);
    if(!url||mgDisabled().includes(v))return;
    MG.addOpen=false;
    const catalog=MG.linkCatalog={item,url,key:mgLinkKey(),items:[],query:'',sort:'catalog',next:null,busy:false,error:''};
    mgPush('link-catalog');
    if(item.feed)mgLoadLinkFeed(catalog,url);else mangaPage();
    window.scrollTo(0,0);
  }
  else if(a==='mg-link-title'&&MG.linkCatalog){
    const item=MG.linkCatalog.visible[Number(v)];
    const url=mgLinkUrl(item?.url);
    if(!url)return;
    MG.linked={item,url,key:mgLinkKey(),preview:false};mgPush('linked');mangaPage();window.scrollTo(0,0);
  }
  else if(a==='mg-preview-link'&&MG.linked){MG.linked.preview=true;mangaPage()}
  else if(a==='mg-link-sort'&&MG.linkCatalog){MG.linkCatalog.sort=v;mangaPage()}
  else if(a==='mg-link-more'&&MG.linkCatalog?.next&&!MG.linkCatalog.busy)mgLoadLinkFeed(MG.linkCatalog,MG.linkCatalog.next);
  else if(a==='mg-link-retry'&&MG.linkCatalog?.failedUrl&&!MG.linkCatalog.busy)mgLoadLinkFeed(MG.linkCatalog,MG.linkCatalog.failedUrl);
  else if(a==='mg-link-website'&&MG.linkCatalog?.item.feed&&MG.linkCatalog.key===mgLinkKey()){
    const catalog=MG.linkCatalog, item={...catalog.item,feed:false};
    for(const key of [catalog.key,MG_CUST_KEY]){
      const entries=ls.get(key,[]);
      if(entries.some(entry=>entry.id===item.id)){
        ls.set(key,entries.map(entry=>entry.id===item.id?item:entry));
        break;
      }
    }
    Object.assign(catalog,{item,items:[],next:null,query:'',sort:'catalog',error:'',failedUrl:null});
    mangaPage();app.querySelector('[data-a="mg-catalog-add"]')?.focus();
  }
  else if(a==='mg-close-catalog'||a==='mg-catalog-add'){
    mgClearLinkCatalog();
    if(history.state?.mg==='link-catalog')history.replaceState({mg:'hub'},'');
    MG.addOpen=MG.addSourceOpen=a==='mg-catalog-add';MG.addMsg='';mangaPage();
    if(MG.addOpen)document.getElementById('mg-cust-url')?.focus();
  }
  else if(a==='mg-close-link'){
    MG.linked=null;
    if(history.state?.mg==='linked')history.replaceState({mg:'link-catalog'},'');
    mangaPage();
  }
  else if(a==='mg-src-back'){
    mgOtherReset();MG.activeSrc=null;MG.source='all';MG.err='';MG.busy=false;MG.moreBusy=false;mgSearchRequest++;mangaPage();
  }
  else if(a==='mg-pin-src'){const p=mgPins(),i=p.indexOf(v);if(i>=0)p.splice(i,1);else p.push(v);mgSavePins(p);mangaPage()}
  else if(a==='mg-def-mode'){const c=mgCfg();c.mode=v;mgSaveCfg(c);mangaPage()}
  else if(a==='mg-trackers')openMyList('manga',b.dataset.v==='link');
  else if(a==='mg-bak-import'){document.getElementById(v)?.click()}
  else if(a==='mg-bak-exp'){mgExportBackupJson()}
  else if(a==='mg-upd-check'){mgCheckLibUpdates()}
  else if(a==='mg-upd-exp'){if(!MG.updExp)MG.updExp={};MG.updExp[v]=!MG.updExp[v];mangaPage()}
  else if(a==='mg-upd-read'){
    const manga=mgLib().find(item=>item.id===b?.dataset.m);
    if(manga)mgActivityRead(manga,b.dataset.c);
  }
  else if(a==='mg-history-scope'&&(v==='regular'||(v==='other'&&mgOtherOwner()))){
    MG.historyScope=v;mangaPage();app.querySelector('[data-a="mg-history-scope"][aria-pressed=true]')?.focus({preventScroll:true});
  }
  else if(a==='mg-hist-del'){mgDeleteHistory(v)}
  else if(a==='mg-hist-clear'){
    showModal('Clear reading history?','This removes the history shown here. Your library stays.','Clear',()=>mgDeleteHistory(),true);
  }
  else if(a==='mg-dl-all'){mgDownloadManga()}
  else if(a==='mg-dl'){mgDownloadChapter(+v)}
  else if(a==='mg-dl-open'){mgOpenOfflineRec(v)}
  else if(a==='mg-dl-del'){mgDlDel(v).then(()=>mangaPage())}
  else if(a==='mg-dl-clear'){mgDlClearAll()}
  else if(a==='mg-open-local'){MG.tab='browse';MG.browseTab='local';MG.activeSrc=null;mangaPage()}
  else if(a==='mg-exit'){mgOtherReset();document.body.classList.remove('mg-shell');MG.cur=null;MG.activeSrc=null;if(!pageTrailBack()){if(areasOn())openNavPage(entOn()?'ent':'cool');else gamesPage();window.scrollTo(0,0)}}
  else if(a==='mg-retry'){mgDoSearch(MG.q)}
  else if(a==='mg-src'){
    MG.source=v;MG.statusF='';
    mgDoSearch(document.getElementById('mg-q')?.value??MG.q);
  }
  else if(a==='mg-status'){MG.statusF=v||'';mgDoSearch(MG.q)}
  else if(a==='mg-readable'){MG.readableOnly=!MG.readableOnly;if(MG.q||MG.source==='doujinshi')mgDoSearch(MG.q);else mangaPage()}
  else if(a==='mg-back'){
    if(history.state?.mg==='detail')history.back();
    else mgBackFromDetail();
  }
  else if(a==='mg-desc'){MG.descOpen=!MG.descOpen;mangaPage()}
  else if(a==='mg-refresh'){if(MG.cur?.src==='other')mgLoadOtherChapters();else if(MG.cur?.wcId)mgLoadWCChapters();else if(MG.cur?.mpPath)mgLoadMPChapters();else mgLoadChapters()}
  else if(a==='mg-sort'){MG.sort=MG.sort==='desc'?'asc':'desc';if(MG.cur?.src==='other'||MG.cur?.wcId||MG.cur?.mpPath){MG.chapters.reverse();mangaPage()}else mgLoadChapters()}
  else if(a==='mg-open-hist'){
    const entry=mgHistoryEntry(v);
    if(entry?.manga&&entry.last)mgActivityRead(entry.manga,entry.last.chId);
  }
  else if(a==='mg-proxy-save'){
    const u=String(document.getElementById('mg-proxy-in')?.value||'').trim().replace(/\/+$/,'');
    if(u&&!/^https?:\/\//i.test(u)){MG.setupMsg='Enter a valid https:// Worker URL.';mangaPage();return}
    ls.set(MG_PROXY_KEY,u);MG.setupMsg=u?'Worker saved. Choose a source in Browse to start reading.':'Cleared.';mangaPage();
  }
  else if(a==='mg-proxy-clear'){ls.set(MG_PROXY_KEY,'');MG.setupMsg='Removed Worker URL.';mangaPage()}
  else if(a==='mg-proxy-copy'){
    const status=document.getElementById('mg-online-worker-status');
    const report=message=>{MG.setupMsg=message;if(status?.isConnected)status.textContent=message;else if(VIEW==='manga')mangaPage()};
    if(navigator.clipboard)navigator.clipboard.writeText(MG_WORKER_CODE).then(
      ()=>report('Worker code copied.'),()=>report('Could not copy automatically.'));
    else report('Could not copy automatically.');
  }
  else if(a==='mg-open'){
    const [src,idx]=v.split(':'),item=(src==='lib'?mgVisibleLib():MG.results)[+idx];
    if(item)mgOpenDetail(item);
  }
  else if(a==='mg-lib-toggle'||a==='mg-lib-cur'){
    const item=a==='mg-lib-cur'?MG.cur:((v.split(':')[0]==='lib'?mgVisibleLib():MG.results)[+v.split(':')[1]]);
    if(!item||!mgOtherItemAllowed(item))return;
    mgLibraryPicker(item);
  }
  else if(a==='mg-shelf'){MG.shelf=v||'';MG.shelfEdit='';MG.libraryQuery='';MG.libraryFilter='';mangaPage()}
  else if(a==='mg-shelf-new'){MG.shelfEdit='new';mangaPage()}
  else if(a==='mg-shelf-ren'&&MG.shelf){MG.shelfEdit='ren';mangaPage()}
  else if(a==='mg-shelf-cancel'){MG.shelfEdit='';mangaPage()}
  else if(a==='mg-shelf-del'&&MG.shelf){
    const x=mgShelves().find(y=>y.id===MG.shelf);
    if(x)showModal('Delete this library?',`"${esc(x.name)}" is removed. Its manga move to Folder 1.`,'Delete',()=>{
      ls.set('amlq-manga-shelves',mgShelves().filter(y=>y.id!==x.id));
      const m=mgShelfMap();for(const k in m)if(m[k]===x.id)delete m[k];ls.set('amlq-manga-shelfmap',m);
      MG.shelf='';mangaPage();
    },true);
  }
  else if(a==='mg-sort'){MG.sort=MG.sort==='desc'?'asc':'desc';mgLoadChapters()}
  else if(a==='mg-read'){mgOpenChapter(+v)}
  else if(a==='mg-mark'&&MG.cur){mgToggleRead(MG.cur.id,v)}
  else if(a==='mg-match-dex'){mgMatchOnDex()}
}
