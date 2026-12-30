/* signed out, these open only when the owner turned them on for guests */
const guestMayOpen=view=>OPEN_VIEWS.includes(view)||(['tcg','jutsu','fog','booth','dance','ice-breaker','piano','courts','weather','sg-drive','cooking','read','news','learn','lang','guitar','mrt','analytics','chess3d','board-games','sports'].includes(view)&&!!window.canAccessView?.(view));
function signedOutVisitor(){try{return !!GATE&&(!SY.user||SY.user.isAnonymous)&&!GUEST}catch(e){return false}}
let LAST_NAV_VIA_SIDEBAR=false,PREV_VIEW_FOR_BACK='';
const PAGE_TRAIL=[];let PAGE_CUR='',PAGE_RESTORING=false,BACK_AREA='';
/* steps inside a page: Back never stops on them, it goes to the page they were opened from */
const TRAIL_STEPS=new Set(['quiz','result','review','live','webquiz','tkview','restricted-anime']),TRAIL_PAGE={guess:'anime-play','bonus-quiz':'watch-folder','tracker-locked':'tracker'};
function goToAppHome(){
  openNavPage(areasOn()?'start':'overview');
}
/* Pages without a dedicated parent action return directly to Home. */
function ensureContextualBackBtn(){
  if(VIEW==='start'||VIEW==='boot'||VIEW==='gate'||VIEW==='signin'||areaBack()||VIEW==='overview')return;
  if(app.querySelector('.backbtn:not([data-rev])'))return;
  const guest=signedOutVisitor();if(guest&&VIEW==='games')return; /* Games is a guest's home */
  const hd=app.querySelector('.dashboard-head,.top');
  if(!hd)return;
  const btn=document.createElement('button');
  btn.type='button';btn.className='backbtn';btn.dataset.a='page-home';
  btn.title=guest?'Back to Games':'Back to Home';btn.setAttribute('aria-label',btn.title);
  btn.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const first=hd.firstElementChild;
  if(first&&first.tagName==='DIV'&&!first.classList.contains('row')){
    const wrap=document.createElement('div');
    wrap.className='row';wrap.style.cssText='align-items:center;gap:12px;flex-wrap:nowrap';
    hd.insertBefore(wrap,first);
    wrap.append(btn,first);
  }else{
    hd.prepend(btn);
  }
}
function currentTrailKey(){
  if(VIEW==='folder-detail'&&folderView)return folderView.area==='entertainment'?folderView.part:folderView.area;
  if(!VIEW||VIEW==='boot'||VIEW==='gate'||VIEW==='mic-remote')return '';
  if(VIEW==='entertainment')return 'fun-folder:'+(typeof FUN_CUR_FOLDER==='string'&&FUN_CUR_FOLDER?FUN_CUR_FOLDER:'entertainment');
  if(VIEW==='arcade'&&typeof ARC!=='undefined'&&ARC?.game){
    if(ARC.game==='karaoke'||ARC.game==='rhythm'||ARC.game==='analyzer')return 'karaoke';
    return 'puzzles';
  }
  return VIEW;
}
/* one module per project: its main questions and those of its own separate quizzes */
window.getDailyQuizModules=()=>{try{
  const own=[...(AMLON?[{id:'aml',name:AML_NAME(),labs:AML_LABS,qs:AML_B}]:[]),...PROJS];
  return own.map(p=>{
    const key=p.id==='aml'?'amlq-lab-v1':'amlq-p-'+p.id,banks=quizSets(key).filter(x=>x.separate).map(x=>quizMaterials(quizSetKey(key,x.id)));
    if(!ls.get(key+':main-hidden',false))banks.unshift({labs:p.labs||[],qs:p.qs||[]});
    return {id:p.id,name:p.name,labs:banks.flatMap(b=>b.labs),qs:banks.flatMap(b=>b.qs)};
  }).filter(p=>p.qs.length);
}catch{return []}};
let discoveryLinkDraft;
function discoveryLinkValue(destination){
  const draft=discoveryLinkDraft;
  return draft?.destination===destination&&draft.uid===SY.user?.uid?draft.url:'';
}
function editDiscoveryLink(destination,value){
  if(discoveryLinkDraft?.destination===destination&&discoveryLinkDraft.uid===SY.user?.uid)discoveryLinkDraft.url=value;
}
function discoveryDestination(anime,category){
  if(anime)return canMediaAdmin()?['anime','Anime Watch']:null;
  if(category==='ggg-manga')return mgOtherOwner()?['manga','Other manga']:null;
  return bonusQuizOwner()?['watch','Smart Watch Folder']:null;
}
function openDiscoveryLink(anime,category,value){
  const target=discoveryDestination(anime,category),url=awPastedURL(value);
  if(!target||!url)return false;
  const [destination]=target,uid=SY.user?.uid;
  const fill=()=>{
    if(SY.user?.uid!==uid||discoveryDestination(anime,category)?.[0]!==destination)return;
    discoveryLinkDraft={uid,destination,url:url.href};
    const field=document.querySelector(destination==='manga'?'#mg-cust-url':'#aw-paste-video input[name=url]');
    if(field){
      field.value=url.href;
      if(destination==='watch'){
        const choice=field.form.elements.collection;
        if(choice)choice.value=category==='ggg-video'?'animation':category==='p'?'adult':'';
      }
      field.focus({preventScroll:true});
    }
  };
  if(destination==='watch'){
    SWF_TAB='downloads';openUnlimitedQuiz(true,false,fill);
  }else if(destination==='anime'){
    AW.tab='link';AW.sel=null;openNavPage('anime-watch');fill();
  }else{
    mgOtherReset();mgClearLinkCatalog();MG.linked=null;MG.cur=null;MG.activeSrc=null;
    MG.tab='browse';MG.browseTab='sources';MG.source='all';MG.addOpen=MG.addSourceOpen=true;MG.addDestination='other';
    openNavPage('manga');fill();
  }
  return true;
}
window.analyticsIssueReports=(scans,catalog,cache,itemKey)=>{
  const ids=new Map(catalog.map(item=>[itemKey(item),item.id]));
  const latest=new Map();
  for(const scan of scans){
    for(const [i,item] of (scan.items||[]).entries()){
      const key=itemKey(item);
      const id=item.id||ids.get(key);
      const scanTime=Number(item.at)||Date.parse(scan.at)||0;
      const cached=id&&cache[id];
      const current=cached&&Number(cached.at)>=scanTime;
      const at=current?Number(cached.at):scanTime;
      const previous=latest.get(key);
      if(!previous||at>previous.at)latest.set(key,{scan,item:current?{...item,...cached}:item,i,at});
    }
  }
  const reports=new Map();
  for(const {scan,item,i} of latest.values()){
    if(item.status!=='warn'&&item.status!=='fail')continue;
    if(!reports.has(scan.id))reports.set(scan.id,[]);
    reports.get(scan.id).push({item,i});
  }
  return scans.flatMap(scan=>{
    const targets=reports.get(scan.id);
    if(!targets?.length)return [];
    const items=targets.map(target=>target.item);
    const warn=items.filter(item=>item.status==='warn').length;
    const label=String(scan.label||'Scan').replace(/\s*\(\d+(?: songs)?\)$/,'');
    return [{id:scan.id,label,at:scan.at,targets,items,warn,fail:items.length-warn}];
  });
};
window.initMediaAnalytics=(anime=false)=>{
  if(!window.createMediaAnalytics)return null;
  const key=anime?'animeSiteAnalytics':'mediaAnalytics';
  return window[key]??=window.createMediaAnalytics({
    anime,session:()=>SY,isOpen:()=>VIEW==='analytics',AW_EPORNER,AW_HENTAICITY_HOME,MG_OTHER_KISU,AW_CLOUD_ORIGIN,MG_OTHER_NINE,
    awSiteUrl,awReadBrowserPage,awHostedConfig,awHostedRequest,
    awParsePage,awWebUrl,saveFile,readCsv:ovCsvRows,checkChannel:awCheckCatalogLink,channelPath:awYouTubeChannel,
    knownCatalog:()=>{
      if(anime){
        const scanner=window.videoAnalyzerKnownSources?.()||{};
        const watched=[...(AW.faList||[]),...(AW.ltList||[]),...(AW.movieList||[]),...AW_CATALOG_EPISODES,
          ...awImportedVideos(),...Object.values(awLib()).filter(item=>item.yt)];
        return {
          urls:[...(scanner.urls||[]),'https://www.youtube.com/@ItsAnimeJP',...watched.flatMap(video=>[
            video.channelUrl,(video.yt||video.id)?'https://www.youtube.com/watch?v='+(video.yt||video.id):''
          ])],
          channels:[...AW_MORE_CH,...(scanner.channels||[]),...watched.map(video=>video.ch)]
        };
      }
      const watched=bonusQuizOwner()?[...awImportedWatchRows(false),...awFavorites()]:[];
      return {urls:[...Object.values(awFrameSources).map(source=>'https://'+source.host+'/'),
        ...watched.flatMap(video=>[video.url,video.channelUrl]),
        ...mgPrivateSourceLinks().map(source=>source.url)],channels:watched.map(video=>video.ch)};
    },
    discoveryDestination:category=>discoveryDestination(anime,category)?.[1]||'',
    openDiscoveryLink:(category,url)=>openDiscoveryLink(anime,category,url),
    canAddManga:()=>!!mgOtherOwner(),addManga:(url,title)=>mgSaveSourceLink(url,title,'other'),
    canAddAnime:canMediaAdmin,addAnime:({id,title,channel})=>{
      const lib=awLib(),key='yt:'+id;
      if(lib[key])return 'This episode is already in your Anime Watch library.';
      const episode=title.match(AW_EPISODE_NUMBER);
      const name=/^(?:full\s+)?(?:episode|ep\.)\s*\d+\s*\|\s*([^|]+)/i.exec(title)?.[1].trim()||awSeriesName(title);
      lib[key]={id:key,yt:id,title:name,rawTitle:title,cover:'https://i.ytimg.com/vi/'+id+'/mqdefault.jpg',
        status:'WATCHING',progress:0,ep:Number(episode?.[1])||0,ch:channel,full:!episode};
      awSaveLib(lib);
      return awLib()[key]?'Added to Anime Watch → Library & History.':'This browser could not save the episode.';
    }
  });
};
/* Pages in frontend/js/ that are downloaded only when somebody opens them */
const pageLoads=new Map();
function lazyPage(file,ver,mount,stub){
  window.scrollTo(0,0);const view=VIEW,run=()=>{if(VIEW===view)window[mount]()};
  if(typeof window[mount]==='function'&&window[mount]!==stub)return run();
  app.innerHTML='<div class="gm-page"><p class="mut" role="status">Opening…</p></div>';
  const finish=ok=>{
    if(VIEW!==view)return;
    if(ok&&typeof window[mount]==='function'&&window[mount]!==stub)return run();
    app.innerHTML='<div class="gm-page"><p>This page could not load. Check your internet.</p><button type="button" class="btn">Try again</button></div>';
    app.querySelector('.btn').onclick=()=>lazyPage(file,ver,mount,stub);
  };
  const pending=pageLoads.has(file);
  pageLoads.set(file,finish);
  if(pending)return;
  const s=document.createElement('script');s.src=`./frontend/js/${file}.js?v=${ver}`;
  const settle=ok=>{const latest=pageLoads.get(file);pageLoads.delete(file);latest(ok)};
  s.onload=()=>settle(true);
  s.onerror=()=>{s.remove();settle(false)};
  document.head.append(s);
}
/* Bigger feature files that only some pages need. They download the first time one of those pages opens, so the first visit is faster */
const JS_GROUPS={map:[['sg-mrt-classic',5],['sg-mrt',19]],tcg:[['tcg-rules',4],['tcg-battle',8],['poke-tcg',35]],analytics:[['analytics-media',29],['video-analyzer',20],['ai-diagnostics',1],['ksing-analyzer',50],['storage-analyzer',15]],cam:[['cam-kit',9],['anime-jutsu',7],['anime-face',6],['fog-mirror',6],['sword-rain',1]],chess3d:[['chess-3d-view',7]]};
const jsOnce=new Map();
function loadScriptOnce(src){
  if(jsOnce.has(src))return jsOnce.get(src);
  const p=new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();jsOnce.delete(src);no(Error('Could not load '+src))};document.head.append(s)});
  jsOnce.set(src,p);return p;
}
/* Revi helpers (files, plans, voices, pictures, study helpers) are not needed for the first paint: they load once the page is up,
   or straight away when the Revi page opens first. Callers check window.reviFiles, window.STUDY and so on before using them. */
const REVI_EXTRAS=['study-helpers.js?v=6','revi-anime.js?v=8','revi-art.js?v=8','revi-plan.js?v=2','revi-files.js?v=9','revi-vox.js?v=13'].map(f=>'./frontend/js/'+f);
let reviExtrasP=null;
window.reviExtrasReady=()=>!!window.reviExtrasDone;
window.reviExtras=()=>reviExtrasP||=REVI_EXTRAS.reduce((p,src)=>p.then(()=>loadScriptOnce(src).catch(()=>{})),Promise.resolve()).then(()=>{window.reviExtrasDone=true});
if(document.readyState==='complete')setTimeout(window.reviExtras,0);else addEventListener('load',()=>setTimeout(window.reviExtras,0),{once:true});
/* Revi's own page (talking page, answers page, flowchart, research board, web look-up) is big, so it loads the first time
   Revi or the chat is opened, not at start. Callers use window.reviTalk?.(), window.reviSpeech?. and so on, or wait for reviCore(). */
const REVI_CORE=['revi-flow.js?v=35','revi-research.js?v=6','noema.js?v=168','revi-search.js?v=8','revi-answers.js?v=18'].map(f=>'./frontend/js/'+f);
let reviCoreP=null;
window.reviCore=()=>reviCoreP||=REVI_CORE.reduce((p,src)=>p.then(()=>loadScriptOnce(src)),Promise.resolve()).catch(e=>{reviCoreP=null;throw e});
if(typeof window.noemaPage!=='function'){const stub=(...a)=>{app.innerHTML='<div class="gm-page"><p class="mut" role="status">Opening Revi…</p></div>';window.reviCore().then(()=>{if(window.noemaPage!==stub&&VIEW==='noema')window.noemaPage(...a)},()=>{app.innerHTML='<div class="gm-page"><p>Revi could not load. Check your internet, then try again.</p></div>'})};window.noemaPage=stub}
/* only some pages need these, so they load the first time one is used */
const MEDIA_JS='./frontend/js/analytics-media.js?v=29',VIDEO_JS='./frontend/js/video-analyzer.js?v=20',OFFICE_JS='./frontend/js/office-view.js?v=1';
if(!window.OFFICE){const stub=window.OFFICE={},real=()=>loadScriptOnce(OFFICE_JS).then(()=>{if(window.OFFICE===stub)throw Error('PowerPoint viewer did not load');return window.OFFICE});
  for(const k of ['slidesHTML','readParts','saveEdit'])stub[k]=async(...a)=>(await real())[k](...a);
  for(const k of ['startEdit','setText','pieces'])stub[k]=(...a)=>{if(window.OFFICE===stub)throw Error('PowerPoint viewer is still loading');return window.OFFICE[k](...a)};
}
const loadGroup=g=>JS_GROUPS[g].reduce((p,[f,v])=>p.then(()=>loadScriptOnce(`./frontend/js/${f}.js?v=${v}`)),Promise.resolve());
/* a page whose file is not here yet: show Opening…, load it, then open the real page (its file replaces this stand-in) */
function lazyGroupPage(group,mount,stub,args){
  window.scrollTo(0,0);const view=VIEW;
  if(typeof window[mount]==='function'&&window[mount]!==stub)return window[mount](...args);
  app.innerHTML='<div class="gm-page"><p class="mut" role="status">Opening…</p></div>';
  loadGroup(group).then(()=>{if(VIEW===view&&window[mount]!==stub)window[mount](...args)},()=>{
    if(VIEW!==view)return;
    app.innerHTML='<div class="gm-page"><p>This page could not load. Check your internet.</p><button type="button" class="btn">Try again</button></div>';
    app.querySelector('.btn').onclick=()=>lazyGroupPage(group,mount,stub,args);
  });
}
for(const [g,names] of [['map',['mrtPage']],['tcg',['tcgPage']],['analytics',['analyticsPage']],['cam',['jutsuPage','fogMirrorPage']]])
  for(const n of names)if(typeof window[n]!=='function'){const f=(...a)=>lazyGroupPage(g,n,f,a);window[n]=f}
/* helpers other pages call: they wait for the file, then do the real thing */
for(const [g,names] of [['map',['sgRoute','mapGoTo']],['tcg',['tcgOnlineCreate','tcgOnlineJoin']]])
  for(const n of names)if(typeof window[n]!=='function'){const f=(...a)=>loadGroup(g).then(()=>window[n]!==f?window[n](...a):null);window[n]=f}
window.loadGroup=loadGroup;
window.dailyReadPage=()=>{VIEW='read';lazyPage('daily-read',10,'dailyReadMount')};
window.newsPage=()=>{VIEW='news';lazyPage('daily-read',10,'dailyNewsMount')};
window.langPage=()=>{VIEW='lang';lazyPage('lang-learn',9,'langPage',window.langPage)};
window.guitarPage=()=>{VIEW='guitar';lazyPage('guitar-chords',7,'guitarPage',window.guitarPage)};
window.photoBoothPage=()=>{VIEW='booth';lazyPage('photo-booth',5,'photoBoothPage',window.photoBoothPage)};
window.pianoPage=()=>{VIEW='piano';lazyPage('piano',1,'pianoMount')};
window.learnPage=()=>{VIEW='learn';lazyPage('learn-new',1,'learnMount')};
window.dancePage=()=>{VIEW='dance';lazyPage('dance',5,'danceMount')};
window.courtsPage=()=>{VIEW='courts';lazyPage('courts',3,'courtsMount')};
window.weatherPage=()=>{VIEW='weather';lazyPage('weather',17,'weatherMount')};
window.sgDrivePage=()=>{window.__wxWantMode='drive';VIEW='weather';lazyPage('weather',17,'weatherMount')};
window.cookingPage=()=>{VIEW='cooking';lazyPage('cooking',2,'cookingMount')};
window.boardGamesPage=()=>{VIEW='board-games';lazyPage('board-games',5,'boardGamesMount')};
window.sportsPage=()=>{VIEW='sports';lazyPage('board-games',5,'boardGamesMount')};
window.iceBreakerPage=()=>{VIEW='ice-breaker';lazyPage('ice-breaker',3,'iceBreakerMount')};
/* a booked court is also a note with a date, so the bell and the to-do list show it. Without a note it is taken away */
window.courtReminder=(id,note)=>{
  const all=ntLoad(),old=all.find(n=>n.id===id),rest=all.filter(n=>n.id!==id);if(!note&&!old)return true;
  return ntSave(note?[{desc:'',kind:'todo',done:false,createdAt:Date.now(),...old,id,...note,notified:false},...rest]:rest)!==false;
};
window.animeListPage=()=>{VIEW='anime-list';lazyPage('anime-list',3,'animeListMount')};
/* My List also counts what is read in Manga and watched in Anime. Its file is only loaded when there is something to count */
let listCode=null;
const loadListCode=()=>window.mediaTrack?Promise.resolve():listCode||(listCode=new Promise((ok,no)=>{const s=document.createElement('script');s.src='./frontend/js/anime-list.js?v=3';s.onload=ok;s.onerror=()=>{listCode=null;s.remove();no()};document.head.append(s)}));
const trackMedia=(kind,item,num)=>loadListCode().then(()=>window.mediaTrack(kind,item,num)).catch(()=>null);
function openMyList(kind,link){window.MEDIA_KIND=kind;window.MEDIA_LINK=!!link;openNavPage('anime-list')}
window.setAppView=v=>{if(v==='noema'&&VIEW!=='noema')REVI_FROM={view:VIEW,key:KEY};VIEW=v};
/* The files in frontend/js/ cannot see this page's own const and let names, so the few they read are shared here (read only). */
for(const [name,read] of Object.entries({VIEW:()=>VIEW,KK:()=>KK,ls:()=>ls,mgProxy:()=>mgProxy,APP_VER:()=>APP_VER,APP_SHELL_VERSION:()=>APP_SHELL_VERSION,CHATOPEN:()=>CHATOPEN}))
  Object.defineProperty(window,name,{configurable:true,get(){try{return read()}catch{return undefined}}}); // undefined until that part of the page has loaded
/* what frontend/js/admin-permissions.js needs to know about the open page */
/* what frontend/js/noema.js uses: the chosen AI, and small bits of the student's own data when a question needs them */
// Keep temporary requests on the local server even with an online default.
function reviSessionProvider(){
  if(!FEAT.ai)return null;
  const model=makeLocalFirst(true);
  return {name:'LM Studio',ask:(messages,signal,reviSize,onText)=>model(messages,{signal,onText,cache:false,modelTier:'quick',reviSize})};
}
async function reviSaveVideo(video){
  const owner=bonusQuizOwner();
  if(!owner || owner!==SY.user?.uid)return 'account';
  const item={url:video.embed,title:video.title,image:video.image||'',duration:video.seconds?awFmt(video.seconds):''};
  if(!item.url?.startsWith(AW_EPORNER+'embed/')||!awFavoriteRows([item]).length)return 'invalid';
  const sync=awWatchFavoriteSync(owner);
  if(!sync)return 'account';
  try{
    await sync.update({item,addOnly:true});
    if(owner!==bonusQuizOwner()||owner!==SY.user?.uid||sync!==awFavoriteSync)return 'unknown';
    return awFavorites(owner).some(row=>row.url===item.url)?'verified':'unknown';
  }catch{return 'unknown'}
}
async function reviMediaAccess(signal){
  const uid=SY.user?.uid;
  if(!uid||SY.user.isAnonymous)return false;
  storyWatchAccess();
  for(let i=0;i<25&&!storyAllowed()&&!signal?.aborted&&uid===SY.user?.uid;i++)await new Promise(resolve=>setTimeout(resolve,100));
  return !signal?.aborted&&uid===SY.user?.uid&&storyAllowed();
}
function reviDownload(box,item,signal){
  if(!storyAllowed()||!item.embed?.startsWith(AW_EPORNER+'embed/')||!/^embed\/[a-z0-9]{5,32}\/$/i.test(item.embed.slice(AW_EPORNER.length)))return false;
  const uid=SY.user.uid;
  const watch=awOfficialEmbed(new URL(item.embed))?.watch;
  if(!watch)return false;
  box.insertAdjacentHTML('beforeend',awDownloadFormHTML(watch));
  const form=box.querySelector('#aw-download-form');
  const allowed=()=>!signal.aborted&&storyAllowed()&&uid===SY.user?.uid;
  form.addEventListener('click',e=>{if(!allowed()){e.preventDefault();e.stopImmediatePropagation();form.remove()}},true);
  awBindDownloadForm(form,{signal,allowed,currentStream:false});
  const source=document.createElement('a');
  source.href=watch;source.target='_blank';source.rel='noopener noreferrer';
  source.className='chip';source.textContent='Open original page';
  form.append(source);
  return true;
}
function reviIllustration(text){
  if(!storyAllowed()||comicRestricted(text))return '';
  const panel={picture:text,who:[],lines:[]};
  const count=comicSceneDirection(panel)[3]||1;
  const male=/\b(?:male|man)\b/i.test(text);
  const cast=[{look:(male?'man':'woman')+' '+(text.match(/\b(?:black|silver|red|blue|pink|brown|white|blonde|purple|golden) hair\b/i)?.[0]||'dark hair')}];
  if(count===2)cast.push({look:/\b(?:two women|both women)\b/i.test(text)?'woman':'man'});
  return comicPrompt(panel,cast,{adult:true,ink:/black and white|monochrome/i.test(text)});
}
window.aiBridge={
  inlineReply:miniReply,mediaAccess:reviMediaAccess,downloadVideo:reviDownload,illustration:reviIllustration,
  artModels:async()=>{
    const names=await (await storyComfyFetch('/models/checkpoints',{signal:AbortSignal.timeout(6500)})).json();
    return names.filter(name=>typeof name==='string'&&/\.safetensors$/i.test(name));
  },
  drawImage:async(model,text,signal,illustrated=false)=>{
    await storyComfyRoom();
    signal.throwIfAborted();
    try{
      if(illustrated&&!storyAllowed())throw Error('Access unavailable.');
      return await storyComfyImage(model,text,illustrated?'square':'revi',AbortSignal.any([signal,AbortSignal.timeout(1200000)]),undefined,{adult:illustrated});
    }
    finally{storyComfyDone()}
  },
  saveVideo:reviSaveVideo,localStatus:()=>({
  model:ls.get(PROVS.lmstudio.mkey,''),version:APP_SHELL_VERSION,
  signedIn:!!SY.user?.uid&&ls.get(APP_REG_CACHE,null)?.uid===SY.user.uid
}),diagnoseLocal:lmsWhy,sessionProvider:reviSessionProvider,rankingSource:()=>({
  base:AW_EPORNER,mixed:AW_P1_MIXED_FORMAT,image:awEpornerImage,readPage:awReadProviderPage,browserPage:awReadBrowserPage,parsePage:awParsePage
}),notesText:()=>Object.fromEntries(Object.entries(studyFiles||{}).map(([k,v])=>[LN[k]||k,v])),picture:topic=>wikiImage('s:'+topic),view:()=>VIEW,ready:()=>!!SAMPLE,name:()=>AINAME,warm:lmsWarm,person:()=>{try{const n=String(profileDetails().name||firstName(SY.user?.displayName)||'').trim().split(/\s+/)[0].slice(0,18);return /^(?:player|guest|you)$/i.test(n)?'':n}catch{return ''}},local:()=>FEAT.ai&&provNow()==='lmstudio',google:()=>FEAT.ai&&provNow()==='gemini'&&ls.get(GKEY,'')&&ls.get(GNO,'')!==ptDay()?geminiSearch:null,backup:()=>PROVS[provChain()[0]]?.name||'',bubble:()=>reviBubble(),musicOff:()=>{const on=musicPlaying();if(on)pauseMusic();return on},off:()=>!FEAT.ai,
  /* how much the AI in use can read at once, in tokens. LM Studio says what the loaded model was given */
  context:async()=>{
    const p=provNow();if(!FEAT.ai||!p)return null;
    if(p!=='lmstudio')return {size:p==='gemini'?1048576:131072,local:false,name:AINAME};
    const list=(await (await lmsFetch('/api/v0/models',{signal:AbortSignal.timeout(lapOn()?15000:3000),cache:'no-store'})).json()).data||[];
    const on=list.filter(m=>m.state==='loaded'&&m.type!=='embeddings'),m=on.find(x=>x.id===ls.get(PROVS.lmstudio.mkey,''))||on[0];
    return {size:m?.loaded_context_length||4096,local:true,name:'LM Studio'};
  },offHTML:()=>featOffHTML('AI'),uid:()=>SY.user?.uid||'',project:()=>PNAME,md,err:errMsg,
  prepareImage:chImg,format:md,clean:esc,coinTest:()=>[-50,'abc',Infinity,NaN].every(n=>coinAmount(n)===0),
  /* LM Studio on this laptop and nothing else, not even as a backup. For private things such as email. */
  askLocal:(messages,o)=>{if(lapPal())throw {detail:'Private things such as email are only read by the AI on your own laptop, not on a friend’s.'};return makeLocalFirst(true)(messages,{cache:false,modelTier:'quick',...o})},
  /* a file goes only to the AI the student has chosen, never to another one as a backup */
  aiNow:()=>{try{return FEAT.ai&&SAMPLE?provNow()||'':''}catch{return ''}},
  /* Gemini only: it can watch a public YouTube video from its link. Uses the student's own Gemini key */
  videoAsk:(prompt,o)=>{if(!FEAT.ai||!ls.get(PROVS.gemini.key,''))throw Error('no-gemini');return makeProv('gemini').json(prompt,{best:true,...o})},
  fileAsk:(messages,o)=>{const p=provNow();if(!FEAT.ai||!SAMPLE||!p)throw Error('no-ai');const m=p==='lmstudio'?makeLocalFirst(true):p==='claudeai'?SAMPLE:makeProv(p);return m.json(messages,{cache:false,modelTier:'default',...o})},
  ask:(messages,o)=>{
    // Full-screen image attachments stay on this device, even on connection failure.
    if(o?.media?.length&&provNow()!=='lmstudio')throw {detail:'Select LM Studio to read this image.'};
    const model=o?.media?.length?makeLocalFirst(true):SAMPLE;
    return model(messages,{cache:false,modelTier:'quick',...o});
  },
  openTodos:()=>rvOpenNotes(),
  notes:()=>ntLoad().filter(n=>!n.done).slice(0,12).map(n=>'- '+String(n.text).slice(0,140)+(n.day?' ('+n.day+(n.time?' '+n.time:'')+')':'')).join('\n'),
  results:()=>{try{return aiExportText().slice(0,3500)}catch{return ''}},
  setup:()=>{SETTAB='ai';settings();window.scrollTo(0,0)},
  pages:()=>navAddablePages().map(([page,label])=>[page,label]),go:openNavPage,find:rvOpen,
  addNote:n=>ntSave([{id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),text:n.text,desc:String(n.desc||''),day:n.day||'',time:n.time||'',kind:n.kind||'todo',done:false,notified:false,createdAt:Date.now()},...ntLoad()])!==false,
  today:()=>{const get=(f,d)=>{try{return f()}catch{return d}};return {project:PNAME,
    classes:get(()=>ovDayScheduleData(ntTodayIso()).timeline.filter(c=>c.type!=='brk').map(c=>({name:String(c.mod||c.title||'Class'),time:ovFmtTimeRange(c.time,TT.use24),at:c.span?ovFmtMin(c.span.s,TT.use24).toLowerCase():'',room:c.isHbl||c.elearn?'':ovClassRoom(c),s:c.span?.s??null,e:c.span?.e??null})),[]),
    notes:get(()=>ntLoad().filter(n=>!n.done).map(n=>({text:String(n.text),day:n.day||'',time:n.time||''})).sort((a,b)=>(a.day||'9').localeCompare(b.day||'9')||(a.time||'99').localeCompare(b.time||'99')),[]),
    next:get(()=>ovVisibleAssessments(ovLoadAll()).filter(e=>e&&e.kind!=='hbl'&&ovValidDate(e.date)&&!ovIsDone(e)&&ovIn(e.date)>=0).map(e=>({title:String(e.title),days:ovIn(e.date)})).sort((a,b)=>a.days-b.days),[]),
    topics:get(()=>LABS.map(([k,name])=>{const qs=B.filter(q=>q.l===k);return {name:name||k,n:qs.length,tried:qs.filter(q=>P[q.id]?.r).length,right:qs.filter(q=>P[q.id]?.r==='c').length}}).filter(t=>t.n),[]),
    daily:get(()=>dqMin()?dailyQuizStatus():null,null)}},
  crud:(()=>{
    const canWrite=domain=>{
      if(signedOutVisitor())return {ok:false,error:'Sign in required'};
      if(domain==='manga'&&(!FEAT.manga||window.permState?.()?.media===false))return {ok:false,error:'Sign in required'};
      return null;
    };
    const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&ovValidDate(d);
    const validTime=t=>{if(typeof t!=='string')return false;const m=/^(\d{2}):(\d{2})$/.exec(t);return !!m&&Number(m[1])<=23&&Number(m[2])<=59};
    const redraw=domain=>{
      try{
        if(domain==='notes'||domain==='timetable'){ntRefreshBell();if(NEW_DESIGN)ndNavCount()}
        if(domain==='notes'&&VIEW==='note')notePage();
        else if(domain==='timetable'&&VIEW==='timetable')timetablePage();
        else if(domain==='tracker'&&VIEW==='tracker')trackerPage();
        else if(domain==='projects'&&VIEW==='proj')projects();
        else if(domain==='projects'&&VIEW==='home')home();
        else if(domain==='manga'&&VIEW==='manga')mangaPage();
        else if((domain==='notes'||domain==='timetable'||domain==='tracker'||domain==='projects')&&VIEW==='overview')overviewPage();
        else if((domain==='notes'||domain==='timetable')&&VIEW==='start')startPage();
      }catch{}
    };
    return {
      notes:{
        list:()=>ntLoad().map(n=>({...n,title:n.text||''})),
        add:({title,date='',time='',desc=''}={})=>{
          const deny=canWrite('notes');if(deny)return deny;
          const text=String(title||'').trim().slice(0,300);
          if(!text)return {ok:false,error:'Note title is required.'};
          const day=String(date||'').trim(),tm=String(time||'').trim();
          if(day&&!validDate(day))return {ok:false,error:'Invalid date (use YYYY-MM-DD).'};
          if(tm&&!validTime(tm))return {ok:false,error:'Invalid time (use HH:MM).'};
          const prev=ntLoad(),snapshot=structuredClone(prev);
          const item={id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),text,desc:String(desc||'').slice(0,2000),day,time:tm,kind:'todo',done:false,notified:false,createdAt:Date.now()};
          if(ntSave([item,...prev])===false)return {ok:false,error:'Could not save note.'};
          ntQueuePushSync();syncTouch(NT_KEY);redraw('notes');
          return {ok:true,id:item.id,item:{...item,title:item.text},label:item.text,domain:'notes',snapshot};
        },
        update:(id,patch={})=>{
          const deny=canWrite('notes');if(deny)return deny;
          const prev=ntLoad(),idx=prev.findIndex(n=>n.id===id);
          if(idx<0)return {ok:false,error:'Note not found.'};
          const day=patch.date!==undefined?String(patch.date||'').trim():patch.day!==undefined?String(patch.day||'').trim():undefined;
          const tm=patch.time!==undefined?String(patch.time||'').trim():undefined;
          if(day&&!validDate(day))return {ok:false,error:'Invalid date (use YYYY-MM-DD).'};
          if(tm&&!validTime(tm))return {ok:false,error:'Invalid time (use HH:MM).'};
          const cur=prev[idx],snapshot=structuredClone(prev);
          const nextText=patch.title!==undefined?String(patch.title||'').trim().slice(0,300):patch.text!==undefined?String(patch.text||'').trim().slice(0,300):cur.text;
          if(!nextText)return {ok:false,error:'Note title cannot be empty.'};
          const updated={...cur,text:nextText,...(day!==undefined?{day}:{}),...(tm!==undefined?{time:tm}:{}),...(patch.desc!==undefined?{desc:String(patch.desc||'').slice(0,2000)}:{}),...(typeof patch.done==='boolean'?{done:patch.done}:{})};
          const next=prev.map((n,i)=>i===idx?updated:n);
          if(ntSave(next)===false)return {ok:false,error:'Could not save note.'};
          ntQueuePushSync();syncTouch(NT_KEY);redraw('notes');
          return {ok:true,id,item:{...updated,title:updated.text},label:updated.text,domain:'notes',snapshot};
        },
        toggle:(id,done)=>{
          const deny=canWrite('notes');if(deny)return deny;
          const prev=ntLoad(),idx=prev.findIndex(n=>n.id===id);
          if(idx<0)return {ok:false,error:'Note not found.'};
          const snapshot=structuredClone(prev),cur=prev[idx];
          const updated={...cur,done:typeof done==='boolean'?done:!cur.done};
          const next=prev.map((n,i)=>i===idx?updated:n);
          if(ntSave(next)===false)return {ok:false,error:'Could not save note.'};
          ntQueuePushSync();syncTouch(NT_KEY);redraw('notes');
          return {ok:true,id,item:{...updated,title:updated.text},label:updated.text,domain:'notes',snapshot};
        },
        remove:id=>{
          const deny=canWrite('notes');if(deny)return deny;
          const prev=ntLoad(),idx=prev.findIndex(n=>n.id===id);
          if(idx<0)return {ok:false,error:'Note not found.'};
          const snapshot=structuredClone(prev),removed=prev[idx];
          if(ntSave(prev.filter(n=>n.id!==id))===false)return {ok:false,error:'Could not delete note.'};
          ntQueuePushSync();syncTouch(NT_KEY);redraw('notes');
          return {ok:true,id,item:{...removed,title:removed.text},label:removed.text,domain:'notes',snapshot};
        },
        restore:snapshot=>{
          const deny=canWrite('notes');if(deny)return deny;
          if(!Array.isArray(snapshot))return {ok:false,error:'Invalid notes snapshot.'};
          if(ntSave(structuredClone(snapshot))===false)return {ok:false,error:'Could not restore notes.'};
          ntQueuePushSync();syncTouch(NT_KEY);redraw('notes');
          return {ok:true,id:'',item:snapshot,label:'Notes restored',domain:'notes',snapshot};
        }
      },
      timetable:{
        list:()=>ovLoadAll().map(e=>({...e,projectId:e._pid||e._projectId||'aml'})),
        addEvent:({title,date,time='',kind='test',projectId=''}={})=>{
          const deny=canWrite('timetable');if(deny)return deny;
          const t=String(title||'').trim().slice(0,120);
          if(!t)return {ok:false,error:'Event title is required.'};
          const d=String(date||'').trim(),tm=String(time||'').trim();
          if(!validDate(d))return {ok:false,error:'Invalid date (use YYYY-MM-DD).'};
          if(tm&&!validTime(tm))return {ok:false,error:'Invalid time (use HH:MM).'};
          const pid=String(projectId||tkPid()||'aml'),prev=ovLoadProj(pid),snapshot={projectId:pid,events:structuredClone(prev)};
          const item={id:'ev-'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),title:t,date:d,...(tm?{time:tm}:{}),kind:OV_KINDS[kind]?kind:'test'};
          ovSaveProj(pid,[...prev,item]);syncTouch('amlq-timeline:'+pid);redraw('timetable');
          return {ok:true,id:item.id,item:{...item,projectId:pid},label:item.title,domain:'timetable',snapshot};
        },
        updateEvent:(id,patch={})=>{
          const deny=canWrite('timetable');if(deny)return deny;
          let pid='',prev=null,idx=-1;
          for(const p of ovAllProjects()){const list=ovLoadProj(p.id),i=list.findIndex(e=>e.id===id);if(i>=0){pid=p.id;prev=list;idx=i;break}}
          if(idx<0)return {ok:false,error:'Timetable event not found.'};
          const d=patch.date!==undefined?String(patch.date||'').trim():undefined;
          const tm=patch.time!==undefined?String(patch.time||'').trim():undefined;
          if(d!==undefined&&!validDate(d))return {ok:false,error:'Invalid date (use YYYY-MM-DD).'};
          if(tm&&!validTime(tm))return {ok:false,error:'Invalid time (use HH:MM).'};
          const snapshot={projectId:pid,events:structuredClone(prev)},cur=prev[idx];
          const nextTitle=patch.title!==undefined?String(patch.title||'').trim().slice(0,120):cur.title;
          if(!nextTitle)return {ok:false,error:'Event title cannot be empty.'};
          const updated={...cur,title:nextTitle,...(d!==undefined?{date:d}:{}),...(tm!==undefined?(tm?{time:tm}:{time:''}):{}),...(patch.kind&&OV_KINDS[patch.kind]?{kind:patch.kind}:{}),...(patch.desc!==undefined?{desc:String(patch.desc||'').slice(0,1000)}:{}),...(typeof patch.done==='boolean'?{done:patch.done}:{})};
          ovSaveProj(pid,prev.map((e,i)=>i===idx?updated:e));syncTouch('amlq-timeline:'+pid);redraw('timetable');
          return {ok:true,id,item:{...updated,projectId:pid},label:updated.title,domain:'timetable',snapshot};
        },
        removeEvent:id=>{
          const deny=canWrite('timetable');if(deny)return deny;
          let pid='',prev=null,idx=-1;
          for(const p of ovAllProjects()){const list=ovLoadProj(p.id),i=list.findIndex(e=>e.id===id);if(i>=0){pid=p.id;prev=list;idx=i;break}}
          if(idx<0)return {ok:false,error:'Timetable event not found.'};
          const snapshot={projectId:pid,events:structuredClone(prev)},removed=prev[idx];
          ovSaveProj(pid,prev.filter(e=>e.id!==id));syncTouch('amlq-timeline:'+pid);redraw('timetable');
          return {ok:true,id,item:{...removed,projectId:pid},label:removed.title,domain:'timetable',snapshot};
        },
        restore:snapshot=>{
          const deny=canWrite('timetable');if(deny)return deny;
          if(!snapshot||typeof snapshot.projectId!=='string'||!Array.isArray(snapshot.events))return {ok:false,error:'Invalid timetable snapshot.'};
          ovSaveProj(snapshot.projectId,structuredClone(snapshot.events));syncTouch('amlq-timeline:'+snapshot.projectId);redraw('timetable');
          return {ok:true,id:snapshot.projectId,item:snapshot.events,label:'Timetable restored',domain:'timetable',snapshot};
        }
      },
      tracker:{
        list:()=>tkLoad().people.flatMap(p=>(p.todo||[]).map(t=>({...t,title:t.text||'',trackerId:p.id,trackerName:p.name,projectId:p.proj||''}))),
        addTask:({title,projectId='',due=''}={})=>{
          const deny=canWrite('tracker');if(deny)return deny;
          const text=String(title||'').trim().slice(0,300);
          if(!text)return {ok:false,error:'Task title is required.'};
          const dueStr=String(due||'').trim().slice(0,40);
          if(/^\d{4}-\d{2}-\d{2}$/.test(dueStr)&&!validDate(dueStr))return {ok:false,error:'Invalid due date.'};
          const d=tkLoad(),snapshot=structuredClone(d);
          let owner=(projectId&&d.people.find(p=>p.proj===projectId||p.id===projectId))||d.people.find(p=>p.id===d.cur)||d.people[0];
          if(!owner){owner={id:tkId(),name:PNAME||'Tracker',role:'',proj:projectId||tkPid()||'',steps:[],todo:[],todo0:[]};d.people.push(owner);d.cur=owner.id}
          const item={id:tkId(),section:'',text,note:dueStr?'Due: '+dueStr:'',...(dueStr?{due:dueStr}:{}),done:false};
          owner.todo.push(item);
          if(!tkSave(d,owner.id))return {ok:false,error:'Could not save tracker task.'};
          syncTouch(TK_KEY);redraw('tracker');
          return {ok:true,id:item.id,item:{...item,title:item.text,trackerId:owner.id,projectId:owner.proj||''},label:item.text,domain:'tracker',snapshot};
        },
        updateTask:(id,patch={})=>{
          const deny=canWrite('tracker');if(deny)return deny;
          const d=tkLoad(),snapshot=structuredClone(d);
          let owner=null,idx=-1;
          for(const p of d.people){const i=(p.todo||[]).findIndex(t=>t.id===id);if(i>=0){owner=p;idx=i;break}}
          if(!owner)return {ok:false,error:'Tracker task not found.'};
          const cur=owner.todo[idx];
          const nextText=patch.title!==undefined?String(patch.title||'').trim().slice(0,300):patch.text!==undefined?String(patch.text||'').trim().slice(0,300):cur.text;
          if(!nextText)return {ok:false,error:'Task title cannot be empty.'};
          const dueStr=patch.due!==undefined?String(patch.due||'').trim().slice(0,40):undefined;
          if(dueStr&&/^\d{4}-\d{2}-\d{2}$/.test(dueStr)&&!validDate(dueStr))return {ok:false,error:'Invalid due date.'};
          const updated={...cur,text:nextText,...(dueStr!==undefined?{due:dueStr,note:dueStr?'Due: '+dueStr:cur.note}:{}),...(patch.note!==undefined?{note:String(patch.note||'').slice(0,500)}:{}),...(patch.section!==undefined?{section:String(patch.section||'').slice(0,60)}:{}),...(typeof patch.done==='boolean'?{done:patch.done}:{})};
          owner.todo[idx]=updated;
          if(!tkSave(d,owner.id))return {ok:false,error:'Could not save tracker task.'};
          syncTouch(TK_KEY);redraw('tracker');
          return {ok:true,id,item:{...updated,title:updated.text,trackerId:owner.id,projectId:owner.proj||''},label:updated.text,domain:'tracker',snapshot};
        },
        toggleTask:(id,done)=>{
          const deny=canWrite('tracker');if(deny)return deny;
          const d=tkLoad(),snapshot=structuredClone(d);
          let owner=null,idx=-1;
          for(const p of d.people){const i=(p.todo||[]).findIndex(t=>t.id===id);if(i>=0){owner=p;idx=i;break}}
          if(!owner)return {ok:false,error:'Tracker task not found.'};
          const cur=owner.todo[idx],updated={...cur,done:typeof done==='boolean'?done:!cur.done};
          owner.todo[idx]=updated;
          if(!tkSave(d,owner.id))return {ok:false,error:'Could not save tracker task.'};
          syncTouch(TK_KEY);redraw('tracker');
          return {ok:true,id,item:{...updated,title:updated.text,trackerId:owner.id,projectId:owner.proj||''},label:updated.text,domain:'tracker',snapshot};
        },
        removeTask:id=>{
          const deny=canWrite('tracker');if(deny)return deny;
          const d=tkLoad(),snapshot=structuredClone(d);
          let owner=null,idx=-1;
          for(const p of d.people){const i=(p.todo||[]).findIndex(t=>t.id===id);if(i>=0){owner=p;idx=i;break}}
          if(!owner)return {ok:false,error:'Tracker task not found.'};
          const [removed]=owner.todo.splice(idx,1);
          if(!tkSave(d,owner.id))return {ok:false,error:'Could not remove tracker task.'};
          syncTouch(TK_KEY);redraw('tracker');
          return {ok:true,id,item:{...removed,title:removed.text,trackerId:owner.id,projectId:owner.proj||''},label:removed.text,domain:'tracker',snapshot};
        },
        restore:snapshot=>{
          const deny=canWrite('tracker');if(deny)return deny;
          if(!snapshot||!Array.isArray(snapshot.people))return {ok:false,error:'Invalid tracker snapshot.'};
          if(!tkSave(structuredClone(snapshot)))return {ok:false,error:'Could not restore tracker.'};
          syncTouch(TK_KEY);redraw('tracker');
          return {ok:true,id:'',item:snapshot,label:'Tracker restored',domain:'tracker',snapshot};
        }
      },
      projects:{
        list:()=>[...(AMLON?[{id:'aml',name:AML_NAME(),topics:(AML_LABS||[]).map(([id,title])=>({id,title}))}]:[]),...PROJS.map(p=>({id:p.id,name:p.name,topics:(p.labs||[]).map(([id,title])=>({id,title}))}))],
        rename:(id,name)=>{
          const deny=canWrite('projects');if(deny)return deny;
          const nm=String(name||'').trim().slice(0,60);
          if(!nm)return {ok:false,error:'Project name is required.'};
          if(id!=='aml'&&!PROJS.some(x=>x.id===id))return {ok:false,error:'Project not found.'};
          const snapshot={projs:structuredClone(PROJS),amlName:ls.get(AMLNK,null)};
          if(!renameProj(id,nm))return {ok:false,error:'Could not rename project.'};
          syncTouch(id==='aml'?AMLNK:PKEY);redraw('projects');
          return {ok:true,id,item:{id,name:nm},label:nm,domain:'projects',snapshot};
        },
        addTopic:(projectId,title)=>{
          const deny=canWrite('projects');if(deny)return deny;
          const t=String(title||'').trim().slice(0,80);
          if(!t)return {ok:false,error:'Topic title is required.'};
          const p=PROJS.find(x=>x.id===projectId);
          if(!p)return {ok:false,error:'Project not found.'};
          const snapshot={projs:structuredClone(PROJS),amlName:ls.get(AMLNK,null)};
          p.labs=Array.isArray(p.labs)?p.labs:[];
          let n=p.labs.length+1,k='T'+n;
          while(p.labs.some(x=>x[0]===k))k='T'+(++n);
          p.labs.push([k,t]);
          if(!saveProjs()){PROJS.splice(0,PROJS.length,...snapshot.projs);return {ok:false,error:'Could not save topic.'}}
          syncTouch(PKEY);redraw('projects');
          return {ok:true,id:k,item:{id:k,title:t,projectId},label:t,domain:'projects',snapshot};
        },
        removeTopic:(projectId,topicId)=>{
          const deny=canWrite('projects');if(deny)return deny;
          const p=PROJS.find(x=>x.id===projectId);
          if(!p)return {ok:false,error:'Project not found.'};
          const labs=Array.isArray(p.labs)?p.labs:[],low=String(topicId||'').toLowerCase();
          const idx=labs.findIndex(x=>x[0]===topicId||String(x[1]||'').toLowerCase()===low);
          if(idx<0)return {ok:false,error:'Topic not found.'};
          const snapshot={projs:structuredClone(PROJS),amlName:ls.get(AMLNK,null)};
          const [removed]=labs.splice(idx,1);
          if(!saveProjs()){PROJS.splice(0,PROJS.length,...snapshot.projs);return {ok:false,error:'Could not remove topic.'}}
          syncTouch(PKEY);redraw('projects');
          return {ok:true,id:removed[0],item:{id:removed[0],title:removed[1],projectId},label:removed[1],domain:'projects',snapshot};
        },
        restore:snapshot=>{
          const deny=canWrite('projects');if(deny)return deny;
          if(!snapshot||!Array.isArray(snapshot.projs))return {ok:false,error:'Invalid projects snapshot.'};
          PROJS.splice(0,PROJS.length,...structuredClone(snapshot.projs));
          if(!saveProjs())return {ok:false,error:'Could not restore projects.'};
          if(snapshot.amlName==null)ls.del(AMLNK);else ls.set(AMLNK,snapshot.amlName);
          syncTouch(PKEY);redraw('projects');
          return {ok:true,id:'',item:PROJS,label:'Projects restored',domain:'projects',snapshot};
        }
      },
      manga:{
        list:()=>mgLib().map(m=>({id:m.id,title:m.title||m.name||m.id,progress:mgProg()[m.id]||null})),
        markRead:(titleOrId,chapter)=>{
          const deny=canWrite('manga');if(deny)return deny;
          const q=String(titleOrId||'').trim(),ch=String(chapter??'').trim();
          if(!q||!ch)return {ok:false,error:'Manga title and chapter are required.'};
          const lib=mgLib(),low=q.toLowerCase();
          const m=lib.find(x=>x.id===q)||lib.find(x=>String(x.title||x.name||'').toLowerCase()===low)||lib.find(x=>String(x.title||x.name||'').toLowerCase().includes(low));
          if(!m)return {ok:false,error:'Manga not found in your library.'};
          const snapshot=structuredClone(mgProg()),label=`${m.title||m.name||m.id} Ch. ${ch}`;
          mgMarkRead(m.id,'ch-'+ch,1,1,m,'Ch. '+ch,1);
          syncTouch(MG_PROG_KEY);redraw('manga');
          return {ok:true,id:m.id,item:{id:m.id,title:m.title||m.name||m.id,chapter:ch},label,domain:'manga',snapshot};
        },
        restore:snapshot=>{
          const deny=canWrite('manga');if(deny)return deny;
          if(!snapshot||typeof snapshot!=='object'||Array.isArray(snapshot))return {ok:false,error:'Invalid manga snapshot.'};
          mgSaveProg(structuredClone(snapshot));syncTouch(MG_PROG_KEY);redraw('manga');
          return {ok:true,id:'',item:snapshot,label:'Manga progress restored',domain:'manga',snapshot};
        }
      }
    };
  })()};
const pageName=()=>{const p=currentTrailKey();return esc((typeof AREA_OWN==='object'&&AREA_OWN[p]?.[0])||NAV_ADDABLE_PAGES.find(x=>x[0]===p)?.[1]||'this page')};
window.permState=()=>({view:VIEW,name:pageName(),arcade:ARC.game==='karaoke'?'karaoke':ARC.game==='rhythm'?'rhythm':'puzzles',editing:FUN_EDIT,media:canMediaAdmin()});
function updateAppView(){
  if(VIEW!=='analytics')window.mediaAnalytics?.closePanel();
  if(VIEW!=='analytics')window.animeSiteAnalytics?.closePanel();
  const curKey=currentTrailKey();
  if(curKey&&curKey!==PAGE_CUR){
    if(!LAST_NAV_VIA_SIDEBAR&&!PAGE_RESTORING&&PAGE_CUR&&!TRAIL_STEPS.has(PAGE_CUR)){
      if(PAGE_TRAIL[PAGE_TRAIL.length-1]===curKey)PAGE_TRAIL.pop();
      else if(PAGE_TRAIL[PAGE_TRAIL.length-1]!==PAGE_CUR){
        PAGE_TRAIL.push(PAGE_CUR);
        if(PAGE_TRAIL.length>30)PAGE_TRAIL.shift();
      }
    }
    LAST_NAV_VIA_SIDEBAR=false;
    PAGE_CUR=curKey;
    /* the section (Study, Games…) the user went through, so Back returns there and then Home */
    if(typeof AREA_HOME==='object'){if(Object.values(AREA_HOME).includes(curKey))BACK_AREA=areaOf(curKey);else if(curKey==='start')BACK_AREA=''}
    PREV_VIEW_FOR_BACK=VIEW;
  }else if(VIEW!==PREV_VIEW_FOR_BACK){
    LAST_NAV_VIA_SIDEBAR=false;
    PREV_VIEW_FOR_BACK=VIEW;
  }
  ensureContextualBackBtn();areaFollow();
  try{agreeCard()}catch{}
  try{usagePage()}catch{} // USAGE is not ready during start-up
  if(watchLive&&watchLive.owner!==watchLiveOwner())watchLiveClose();
  if(watchSceneJob&&watchSceneJob.owner!==bonusQuizOwner()){
    watchSceneJob.controller?.abort();
    watchSceneJob=null;
  }
  if(VIEW!=='arcade'||ARC.game!=='rhythm')rhStop();
  if(VIEW!=='arcade'||ARC.game!=='karaoke'){
    if(KK.run)kkStop();
    if(KK.sample)kkStopSample();
    if(KK.readyScan)kkStopReadyScan();
  }
  if(VIEW!=='restricted-anime')stopUnlimitedQuizHint();
  if(VIEW!=='bonus-quiz')stopBonusClip();
  if(VIEW!=='manga'&&MG.reader)mgCloseReader();
  if(VIEW!=='manga'){mgOtherReset();MG.linked=null;mgClearLinkCatalog();document.body.classList.remove('mg-shell')}
  if(bonusExport)renderBonusExport();
  if(VIEW!=='guess'){pauseGuessClock();if(songPreviewTick!=null||songMediaWait)stopSongPreview()}
  /* not signed in (or a guest player): only the sign-in page, the live game and (signed out) the Games pages are allowed */
  let locked=false;try{locked=GATE&&(!SY.user||SY.user.isAnonymous)}catch(e){}
  if(locked&&!['boot','gate','live','tkview','mic-remote'].includes(VIEW)&&!(VIEW==='chess'&&GUEST&&CH?.online)&&!(VIEW==='tcg'&&GUEST&&window.tcgInMatch?.())&&!(signedOutVisitor()&&guestMayOpen(VIEW))){if(GUEST&&liveGame?.room){VIEW='live';return drawLiveGame()}return gate()}
  if(VIEW==='tracker'&&!trackerUser())return trackerPage(); /* signed out while on the Tracker */
  if(VIEW!=='live'&&!(VIEW==='chess'&&GUEST))document.body.classList.remove('kp-on');
  updateNavigation();
  animateTabsAndPage();
  musicFab();menuFab();watchLaptopMusic();watchSpotify();
  updateQuizClock();
  if(typeof saveTabView==='function'&&VIEW!=='boot'&&VIEW!=='gate')saveTabView();
  if(VIEW!=='live'&&liveGame)closeLiveGame();
  if(VIEW==='gate'||locked){
    for(const id of ['chatfab','calcfab','chatpanel']){const element=document.getElementById(id);if(element)element.hidden=true}
    const pan=document.getElementById('chatpanel');if(pan)syncChatLayout(pan,false);
    closeCalculator(false,true);closeTimer(true);
  }else{
    if(app.firstElementChild&&!document.getElementById('askslot')&&(!ASKQ||CHAT_SCREEN.q||!!ASKQ.tk!==(VIEW==='tracker')))fillAsk();
    if(toolShouldPin('timer-panel')&&!document.querySelector('#timer-panel:not([hidden])'))openTimer();
    if(toolShouldPin('calc-panel')&&!document.querySelector('#calc-panel:not([hidden])'))calculator();
  }
}
UTILITY_MOBILE.addEventListener('change',()=>{
  toggleFabMenu(false);
  if(UTILITY_MOBILE.matches&&MUSICOPEN)pauseMusic();
  for(const id of ['timer-panel','calc-panel']){
    const panel=document.getElementById(id);
    if(panel){dockUtilityPanel(panel,toolShouldPin(id));if(!toolShouldPin(id))panel._place?.()}
  }
  if(ASKQ)chatUI();
  updateAppView();
});
const mobileNav=matchMedia('(max-width:600px), (max-width:960px) and (max-height:500px)');
mobileNav.addEventListener('change',()=>{if(typeof navRender==='function')navRender();updateNavigation();placeMenuLauncher()});
/* hide / show the desktop sidebar; remembered across visits */
(function(){
  {const W='amlq-nav-w',root=document.documentElement;
    const set=w=>{
      if(w==='rail'){document.body.classList.add('nav-rail');root.style.removeProperty('--sbw-user');return}
      document.body.classList.remove('nav-rail');
      if(w)root.style.setProperty('--sbw-user',w+'px');else root.style.removeProperty('--sbw-user');
    };
    const fit=()=>{
      const w=+ls.get(W,0);
      if(w===-1){set('rail');return}
      if(w>0){set(Math.max(140,Math.min(w,Math.max(180,innerWidth-120))));return}
      const half=innerWidth>=601&&innerWidth<=1020&&innerHeight>=501;
      set(half?'rail':0);
    };
    fit();addEventListener('resize',fit);
    const h=document.querySelector('.nav-resize');
    if(h){h.addEventListener('pointerdown',e=>{e.preventDefault();h.setPointerCapture(e.pointerId);h.classList.add('drag');
      const mv=ev=>{
        if(ev.clientX<105){ls.set(W,-1);set('rail');return}
        const w=Math.max(140,Math.min(Math.round(ev.clientX),380,Math.max(180,innerWidth-120)));
        ls.set(W,w);
        set(w);
      };
      const up=()=>{h.classList.remove('drag');h.removeEventListener('pointermove',mv);h.removeEventListener('pointerup',up)};
      h.addEventListener('pointermove',mv);h.addEventListener('pointerup',up)});
      h.addEventListener('dblclick',()=>{ls.set(W,0);fit()})}}
  const KEY='amlq-nav-collapsed',btn=()=>document.getElementById('nav-collapse');
  function apply(on){
    document.body.classList.toggle('nav-collapsed',on);
    const b=btn();if(b){const t=on?'Show sidebar':'Hide sidebar';b.title=t;b.setAttribute('aria-label',t);b.setAttribute('aria-expanded',String(!on))}
  }
  let on=false;try{on=localStorage.getItem(KEY)==='1'}catch{}
  apply(on);
  document.addEventListener('click',e=>{
    if(!e.target.closest?.('[data-nav-collapse]'))return;
    on=!document.body.classList.contains('nav-collapsed');apply(on);
    try{localStorage.setItem(KEY,on?'1':'0')}catch{}
  });
})();
const TAB_PREV=new Map();
let LAST_VIEW_ANIM='';
/* Mobile edge-swipe back navigation & guard: go back through visited pages first, then warn only when no more history */
const NAV_HIST=[];
let NAV_CUR='',NAV_GOING_BACK=false;
let APP_GUARD_ACTIVATED=false,APP_GUARD_TOPUP=true;
const NAV_SKIP_VIEWS=new Set(['','gate','tkview','mic-remote']);
function navOpenEntry(entry){
  if(!entry||!entry.view)return false;
  NAV_GOING_BACK=true;
  if(entry.key&&entry.key!==KEY&&typeof D!=='undefined'&&D[entry.key])KEY=entry.key;
  switch(entry.view){
    case 'overview':overviewPage();break;
    case 'home':home();break;
    case 'projects':EDP=null;EDDEL=null;NPT=null;NPFORM=false;MAN=null;NPMSG='';DELP=null;projects();break;
    case 'obsidian':if(typeof obsidianOpen==='function')obsidianOpen();else projects();break;
    case 'tracker':trackerPage();break;
    case 'timetable':timetablePage();break;
    case 'note':notePage();break;
    case 'files':filesPage();break;
    case 'story':storyPage();break;
    case 'games':gamesPage();break;
    case 'anime-watch':animeWatchPage();break;
    case 'chess':chessPage();chAiTurn();break;
    case 'arcade':gamesPage();break;
    case 'profile':profile();break;
    case 'settings':settings();break;
    case 'friends':friendsPage();break;
    case 'leaderboard':leaderboard();break;
    case 'admin':if(ISADMIN)adminLoad();else profile();break;
    case 'help':helpPage();break;
    default:{const was=VIEW;openNavPage(entry.view);if(VIEW===was)overviewPage()}
  }
  window.scrollTo(0,0);
  return true;
}
function topUpMobileGuard(force=false){
  if(!mobileNav.matches||VIEW==='gate'||VIEW==='manga'||history.state?.mg||history.state?.rqchat)return;
  try{
    if(force||!APP_GUARD_ACTIVATED||!history.state?.act){
      APP_GUARD_ACTIVATED=true;
      history.pushState({lilGuard:1,act:1,v:VIEW},'');
      history.pushState({lilGuard:2,act:1,v:VIEW},'');
    }else if((history.state?.lilGuard||0)<2){
      history.pushState({lilGuard:2,act:1,v:VIEW},'');
    }
    APP_GUARD_TOPUP=false;
  }catch{}
}
function ensureMobileBackGuard(){
  if(VIEW!==NAV_CUR){
    if(!NAV_GOING_BACK&&!NAV_SKIP_VIEWS.has(NAV_CUR)&&!NAV_SKIP_VIEWS.has(VIEW)){
      const last=NAV_HIST[NAV_HIST.length-1];
      if(!last||last.view!==NAV_CUR||last.key!==KEY){
        NAV_HIST.push({view:NAV_CUR,key:KEY});
        if(NAV_HIST.length>30)NAV_HIST.shift();
      }
    }
    NAV_CUR=VIEW;
    NAV_GOING_BACK=false;
  }
  if(!mobileNav.matches)return;
  if(VIEW&&VIEW!=='gate'&&VIEW!=='manga'&&!history.state?.mg&&!history.state?.rqchat){
    if(!APP_GUARD_ACTIVATED){topUpMobileGuard(true);return}
    if(history.state?.v!==VIEW||(history.state?.lilGuard||0)<2){
      try{history.pushState({lilGuard:2,act:1,v:VIEW},'')}catch{}
    }
  }
}
for(const ev of ['touchstart','pointerdown','click'])document.addEventListener(ev,()=>{if(!APP_GUARD_ACTIVATED||APP_GUARD_TOPUP||(history.state?.lilGuard||0)<2)topUpMobileGuard()},{passive:true,capture:true});
window.addEventListener('pageshow',()=>{APP_GUARD_TOPUP=true;topUpMobileGuard(true)});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){APP_GUARD_TOPUP=true;topUpMobileGuard(true)}});
window.addEventListener('popstate',()=>{
  if(CHAT_POPPING){CHAT_POPPING=false;return}
  if(!mobileNav.matches)return;
  if(CHATOPEN||VIEW==='manga'||VIEW==='gate'||VIEW==='tkview')return;
  APP_GUARD_TOPUP=true;
  if(document.getElementById('mfs-sheet')){mobFolderClose();try{history.pushState({lilGuard:2,act:1,v:VIEW},'')}catch{}return}
  if(document.querySelector('.obs-img-lb')){document.querySelector('.obs-img-lb').remove();try{history.pushState({lilGuard:2,act:1,v:'obs-pop'},'')}catch{}return}
  if(document.querySelector('.obs-pop-bd')){if(typeof obsidianAction==='function')obsidianAction('obs-list');try{history.pushState({lilGuard:2,act:1,v:VIEW},'')}catch{}return}
  if(MODAL){closeModal();try{history.pushState({lilGuard:2,act:1,v:VIEW},'')}catch{}return}
  if(VIEW==='anime-watch'&&AW.sel){AW.sel=null;animeWatchPage();try{history.pushState({lilGuard:2,act:1,v:VIEW},'')}catch{}return}
  if(VIEW==='arcade'){if(ARC.game==='rhythm'&&RH.run){rhStop();arcPage();try{history.pushState({lilGuard:2,act:1,v:VIEW},'')}catch{}return}if(ARC.game==='karaoke'&&KK.run){kkStop();arcPage();try{history.pushState({lilGuard:2,act:1,v:VIEW},'')}catch{}return}}
  if(VIEW==='quiz'){home();try{history.pushState({lilGuard:2,act:1,v:VIEW},'')}catch{}return}
  /* Navigate back through in-app history first */
  while(NAV_HIST.length){
    const prev=NAV_HIST.pop();
    if(prev&&prev.view!==VIEW){
      navOpenEntry(prev);
      try{history.pushState({lilGuard:2,act:1,v:VIEW},'')}catch{}
      return;
    }
  }
  /* Fallback for direct sub-views entered without prior history */
  if(['arcade','chess','guess','webquiz','restricted-anime','bonus-quiz'].includes(VIEW)){NAV_GOING_BACK=true;gamesPage();try{history.pushState({lilGuard:2,act:1,v:VIEW},'')}catch{}return}
  if(['settings','friends','leaderboard','admin'].includes(VIEW)){NAV_GOING_BACK=true;profile();try{history.pushState({lilGuard:2,act:1,v:VIEW},'')}catch{}return}
  /* No more in-app history left: show Leave confirmation */
  try{history.pushState({lilGuard:1,act:1,v:VIEW},'')}catch{}
  showModal('Leave LockInLah?','No more pages to go back to. Do you want to leave the app?','Leave',()=>{try{history.go(-4)}catch{}},true,undefined,'Stay');
});

// Older browsers cannot query the sticky state in CSS.
if(typeof CSS!=='undefined'&&!CSS.supports('container-type: scroll-state')){
  let barFrame=0;
  window.addEventListener('scroll',()=>{
    if(barFrame)return;
    barFrame=requestAnimationFrame(()=>{
      barFrame=0;
      const bar=document.querySelector('.aw-tabs-bar');
      if(bar)bar.classList.toggle('is-pinned',window.scrollY>0&&bar.getBoundingClientRect().top<=(parseFloat(getComputedStyle(bar).top)||0)+1);
      const mh=document.querySelector('#app>.mg-head');if(mh)app.classList.toggle('mg-pinned',window.scrollY>0&&mh.getBoundingClientRect().top<=1);
    });
  },{passive:true});
}
