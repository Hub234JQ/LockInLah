/* Usage counts for the admin dashboard: which pages and buttons were used, one small record per account per day.
   Only page names and button codes from the site's own code are saved, never text, titles, searches or file names. */
const USAGE={pages:{},clicks:{},visits:0,at:0,page:'',uid:'',off:false,saving:false};
const USAGE_SKIP=['admin','signin','gate','boot','mic-remote','bonus-quiz','restricted-anime','watch-folder'];
const usageDay=(ms=Date.now())=>{const d=new Date(ms);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const usageGuest=()=>!!SY.user?.isAnonymous;
function usageOn(){
  const u=SY.user;
  if(!u||!SY.fs||navigator.globalPrivacyControl)return false;
  if(USAGE.uid&&USAGE.uid!==u.uid){USAGE.uid=u.uid;USAGE.off=false;USAGE.page='';USAGE.pages={};USAGE.clicks={};USAGE.visits=0}
  else if(!USAGE.uid)USAGE.uid=u.uid;
  return !USAGE.off&&(usageGuest()||AGREE.usage());
}
function usagePage(){
  const key=currentTrailKey(),page=key.startsWith('fun-folder:')?(key==='fun-folder:games'?'games':'entertainment'):key;
  if(!usageOn()){USAGE.page='';return}
  if(page===USAGE.page)return;
  USAGE.page=page;
  if(!/^[a-z0-9-]{2,30}$/.test(page)||USAGE_SKIP.includes(page))return;
  if(Date.now()-USAGE.at>30*60000)USAGE.visits++;
  USAGE.at=Date.now();USAGE.pages[page]=(USAGE.pages[page]||0)+1;
}
document.addEventListener('click',event=>{
  if(!event.isTrusted||!usageOn())return;
  if(!USAGE.page)usagePage();
  if(USAGE_SKIP.includes(USAGE.page)||!/^[a-z0-9-]{2,30}$/.test(USAGE.page))return;
  const button=event.target.closest?.('[data-a],[data-arc]'),code=button?.dataset.arc||button?.dataset.a||'';
  USAGE.at=Date.now();
  if(!/^[a-z][a-z0-9-]{1,29}$/.test(code)||button.classList.contains('backbtn'))return;
  const key=USAGE.page+'~'+code;
  if(USAGE.clicks[key]||Object.keys(USAGE.clicks).length<40)USAGE.clicks[key]=(USAGE.clicks[key]||0)+1;
},true);
async function usageSave(){
  if(!usageOn()||USAGE.saving||!(USAGE.visits||Object.keys(USAGE.pages).length||Object.keys(USAGE.clicks).length))return;
  const {fs,db,user}=SY,day=usageDay(),plus=counts=>Object.fromEntries(Object.entries(counts).map(([key,n])=>[key,fs.increment(n)]));
  const data=user.isAnonymous
    ?{uid:user.uid,day,visits:fs.increment(USAGE.visits),pages:plus(USAGE.pages),clicks:plus(USAGE.clicks),guest:true,at:fs.serverTimestamp()}
    :{uid:user.uid,day,visits:fs.increment(USAGE.visits),pages:plus(USAGE.pages),clicks:plus(USAGE.clicks),at:fs.serverTimestamp()};
  USAGE.visits=0;USAGE.pages={};USAGE.clicks={};USAGE.saving=true;
  try{await fs.setDoc(fs.doc(db,'siteUsage',user.uid+'_'+day),data,{merge:true})}
  catch(error){if(error?.code==='permission-denied')USAGE.off=true}
  finally{USAGE.saving=false}
}
setInterval(()=>{if(document.visibilityState==='visible')void usageSave()},60000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')void usageSave()});
async function usageDelete(uid){
  const {fs,db}=SY,found=await fs.getDocs(fs.query(fs.collection(db,'siteUsage'),fs.where('uid','==',uid)));
  await Promise.all(found.docs.map(doc=>fs.deleteDoc(doc.ref)));
}
const ONLINE_MS=5*60000;
setInterval(()=>{if(document.visibilityState==='visible'&&SY.user&&!SY.user.isAnonymous)memberPing()},2*60000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&SY.user&&!SY.user.isAnonymous&&Date.now()-(memberPing.at||0)>60000)memberPing()});
app.addEventListener('input',event=>{
  if(event.target.id==='restricted-anime-url')restrictedAnime.sourceUrl=event.target.value;
  else if(event.target.id==='uq-cover-title'||event.target.id==='uq-cover-url'){
    unlimitedCover[event.target.id==='uq-cover-title'?'titleUrl':'coverUrl']=event.target.value;
    clearUnlimitedCover();unlimitedCoverFeedback();
  }
});
app.addEventListener('submit',event=>{
  if(event.target.id==='app-registration'){event.preventDefault();registerAppAccount(event.target)}
  if(event.target.id==='restricted-anime-source'){event.preventDefault();restrictedAnimeAction('restricted-anime-start',1)}
  if(event.target.id==='uq-title-form'){
    event.preventDefault();
    const run=restrictedAnime.run,round=run?.rounds[run.index];
    const answer=animeAnswerKey(document.getElementById('uq-answer').value.trim());
    if(VIEW!=='restricted-anime'||!round||run.picked!==null||!answer)return;
    run.picked=answer===animeAnswerKey(round.title);
    recordAnimeAnswer(run.picked);
    if(run.picked)run.score++;
    restrictedAnimePage();
    app.querySelector('[data-a="restricted-anime-next"]')?.focus({preventScroll:true});
  }
  else if(event.target.id==='uq-cover-form'){event.preventDefault();previewUnlimitedCover()}
});
/* Restricted titles require an account grant. The former genre preset has been retired. */
const folderQuizAllowed=()=>ANIME_MANAGER||restrictedAnime.allowed;
const FOLDER_QUIZ_GENRES=new Set([12,49]);
const safeAnimeRow=row=>!row?.isAdult&&!/^Rx/i.test(row?.rating||'')&&!row?.explicit_genres?.length&&!row?.genres?.some(g=>FOLDER_QUIZ_GENRES.has(g?.mal_id));
function animeCatalogSource(value){
  let url;
  try{url=new URL(value.trim())}catch{throw new Error('Enter a public HTTPS source URL.')}
  if(url.protocol!=='https:'||url.username||url.password)throw new Error('Enter a public HTTPS source URL.');
  const isMal=['myanimelist.net','www.myanimelist.net'].includes(url.hostname);
  if(!isMal)return {url,source:'custom'};
  const genre=url.pathname.match(/^\/anime\/genre\/(\d+)(?:\/|$)/)?.[1];
  if(!genre)throw new Error('For MyAnimeList, enter an anime genre page URL.');
  if(Number(genre)===12)throw new Error('This genre is no longer available from a catalog link.');
  if(FOLDER_QUIZ_GENRES.has(Number(genre))&&!folderQuizAllowed())throw new Error('That genre is not available. Pick another one.');
  const api=new URL('https://api.jikan.moe/v4/anime');
  api.search=new URLSearchParams({genres:genre,...(folderQuizAllowed()?{}:{sfw:'true'}),order_by:'members',sort:'desc',limit:'25'});
  return {url:api,source:'myanimelist',genre:Number(genre)};
}
function animeSourceRows(body){
  const json=body.trimStart();
  if(json.startsWith('[')||json.startsWith('{')){
    let data;
    try{data=JSON.parse(json)}catch{throw new Error('The source returned invalid JSON.')}
    const rows=Array.isArray(data)?data:data?.titles??data?.data;
    if(Array.isArray(rows))return rows;
    throw new Error('The JSON source needs a list of titles.');
  }
  const rows=[];
  function collect(value,depth=0){
    if(!value||depth>6)return;
    if(Array.isArray(value)){value.forEach(item=>collect(item,depth+1));return}
    const types=[value['@type']].flat();
    if(types.includes('TVSeries')||types.includes('Movie'))rows.push(value);
    collect(value['@graph'],depth+1);
    collect(value.itemListElement,depth+1);
    collect(value.item,depth+1);
  }
  for(const [,script] of body.matchAll(/<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)){
    let data;
    try{data=JSON.parse(script)}catch{continue}
    collect(data);
  }
  if(!rows.length)throw new Error('This page has no supported title data. Use a direct JSON or API link.');
  return rows;
}
function animeSourceTitle(row){
  const item=row?.attributes??row;
  if(!item||typeof item!=='object')return null;
  const types=[item['@type']].flat();
  const type=item.type||item.subtype||(types.includes('Movie')?'Movie':types.includes('TVSeries')?'TV':'');
  const date=item.datePublished||item.startDate||item.aired?.from||'';
  const formats={tv:'TV',ova:'OVA',ona:'ONA',movie:'Movie',special:'Special','tv special':'TV Special',music:'Music'};
  return {
    title:item.title_english||item.title||item.canonicalTitle||item.name,
    year:Number(item.year||item.aired?.prop?.from?.year||String(date).slice(0,4)),
    episodes:Number(item.episodes??item.episodeCount??item.numberOfEpisodes??(String(type).toLowerCase()==='movie'?1:0)),
    type:formats[String(type).trim().toLowerCase()]
  };
}
function catalogTitles(rows,withMedia=false){
  const preferences=withMedia?ls.get(UNLIMITED_COVER_PREFS,{}):null;
  const titles=readAnimeTitles(rows.slice(0,500).map(row=>{
    const title=animeSourceTitle(row);
    if(!title||!withMedia||!eligibleAnimeClue(row))return title;
    const covers=animeProviderCovers(row),variant=preferences?.[row.mal_id];
    return {...title,media:{
      cover:(Number.isInteger(variant)?covers[variant]:'')||covers.find(Boolean),
      trailer:row.trailer?.youtube_id
    }};
  }));
  if(titles.length<4)throw new Error('The source needs at least four distinct titles with a release year, format and episode count.');
  return titles;
}
function animeCatalogSignal(signal){
  const timeout=AbortSignal.timeout(10000);
  return signal?(AbortSignal.any?.([signal,timeout])??signal):timeout;
}
// Fixed general-audience sample from the cedya77 Anime Offline Database (ODbL).
const ACTION_STARTER_CATALOG=[
  ["World Trigger", 2014, 73, "https://cdn.myanimelist.net/images/anime/1783/106843.jpg"],
  ["Boku no Hero Academia", 2016, 13, "https://cdn.myanimelist.net/images/anime/10/78745.jpg"],
  ["Fairy Tail", 2009, 175, "https://cdn.myanimelist.net/images/anime/5/18179.jpg"],
  ["Naruto", 2002, 220, "https://cdn.myanimelist.net/images/anime/1141/142503.jpg"],
  ["Dragon Ball", 1986, 153, "https://cdn.myanimelist.net/images/anime/1887/92364.jpg"],
  ["Dragon Ball Z", 1989, 291, "https://cdn.myanimelist.net/images/anime/1277/142022.jpg"],
  ["Mob Psycho 100", 2016, 12, "https://cdn.myanimelist.net/images/anime/8/80356.jpg"],
  ["Dragon Ball Super", 2015, 131, "https://cdn.myanimelist.net/images/anime/7/74606.jpg"],
  ["Black Clover", 2017, 170, "https://cdn.myanimelist.net/images/anime/2/88336.jpg"],
  ["Soul Eater", 2008, 51, "https://cdn.myanimelist.net/images/anime/1071/149486.jpg"]
].map(([title,year,episodes,cover])=>({title,year,episodes,type:'TV',media:{cover}}));
/* one page of a catalog, retried once when the API is busy (Jikan allows ~3 requests a second) */
async function fetchCatalogPage(url,source,signal){
  for(let attempt=0;;attempt++){
    let response;
    try{response=await fetch(url,{credentials:'omit',redirect:source==='myanimelist'?'error':'follow',signal:animeCatalogSignal(signal)})}
    catch(error){if(signal?.aborted||attempt)throw error;await new Promise(r=>setTimeout(r,1200));continue}
    if(response.ok){
      const body=await response.text();
      if(body.length>2000000)throw new Error('This source is too large. Use a smaller title list or a paginated API link.');
      return animeSourceRows(body);
    }
    if(attempt||![429,500,502,503,504].includes(response.status))throw new Error(`The source returned HTTP ${response.status}. Check the link and try again.`);
    await new Promise(r=>setTimeout(r,1200));
  }
}
/* MyAnimeList genres: two random pages out of the top 150, so each quiz gets different titles */
async function fetchCatalogRows(url,source,signal){
  if(source!=='myanimelist')return fetchCatalogPage(url,source,signal);
  const pages=shuffle([1,2,3,4,5,6]).slice(0,2);let rows=[],lastError;
  for(const page of [...pages,1]){
    if(rows.length>=20)break;
    if(page===1&&pages.includes(1))continue;
    const u=new URL(url);u.searchParams.set('page',page);
    try{rows=rows.concat(await fetchCatalogPage(u,source,signal))}catch(error){if(signal?.aborted)throw error;lastError=error;if(!/HTTP/.test(error?.message||''))break}
    await new Promise(r=>setTimeout(r,400));
  }
  if(!rows.length)throw lastError||new Error('No titles found for this genre.');
  return rows;
}
/* the genre chips use AniList first (fast and reliable), with a random page so each quiz differs */
async function fetchAniListGenre(name,signal){
  const query=`query($g:String,$p:Int){Page(page:$p,perPage:50){media(type:ANIME,genre:$g,isAdult:false,sort:[POPULARITY_DESC]){title{english romaji} format seasonYear startDate{year} episodes coverImage{large} trailer{id site}}}}`;
  const response=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
    body:JSON.stringify({query,variables:{g:name,p:1+Math.floor(Math.random()*6)}}),credentials:'omit',signal:animeCatalogSignal(signal)});
  if(!response.ok)throw new Error('AniList could not provide a catalog.');
  const {data}=await response.json();
  const titles=readAnimeTitles(shuffle(data?.Page?.media||[]).map(item=>({
    title:item.title?.english||item.title?.romaji,
    year:item.seasonYear||item.startDate?.year,
    type:item.format==='TV_SHORT'?'TV':item.format==='MOVIE'?'Movie':item.format==='SPECIAL'?'Special':item.format,
    episodes:item.episodes,
    media:{cover:item.coverImage?.large,trailer:item.trailer?.site==='youtube'?item.trailer.id:''}
  })));
  if(titles.length<4)throw new Error('AniList returned too few titles.');
  return titles;
}
async function fetchAnimeCatalog(sourceUrl,signal){
  const {url,source,genre}=animeCatalogSource(sourceUrl);
  const chip=source==='myanimelist'&&UQ_GENRES.find(([id])=>id===genre);
  if(chip){try{return {titles:await fetchAniListGenre(chip[1],signal)}}catch(error){if(signal?.aborted)throw error}}
  try{
    const rows=(await fetchCatalogRows(url,source,signal)).filter(row=>folderQuizAllowed()||safeAnimeRow(row));
    const matches=genre?rows.filter(row=>[row?.genres,row?.explicit_genres].some(list=>Array.isArray(list)&&list.some(item=>item?.mal_id===genre))):rows;
    return {titles:catalogTitles(matches,source==='myanimelist')};
  }catch(error){
    if(signal?.aborted)throw error;
    if(genre===1)return {titles:readAnimeTitles(ACTION_STARTER_CATALOG),usedActionStarter:true};
    throw error;
  }
}
function animeSourceError(error){
  return error?.name==='TimeoutError'||error instanceof TypeError
    ?'Could not read this URL from the browser. Try another public catalog or API link.'
    :error.message;
}
async function removeAppRegistration(uid){
  if(!ISADMIN||!uid||uid===SY.user?.uid||ADM.admins.has(uid)||!ADM.rows?.some(row=>row.uid===uid))return;
  const {fs,db,user}=SY;
  try{
    const batch=fs.writeBatch(db);
    batch.delete(fs.doc(db,'members',uid));
    if(ANIME_MANAGER)batch.delete(animeAccessRef(uid));
    await batch.commit();
    if(SY.user!==user)return;
    ADM.rows=ADM.rows.filter(row=>row.uid!==uid);
    ADM.msg='Registration removed. Saved progress is kept.';
  }catch(error){
    if(SY.user!==user)return;
    ADM.msg='Could not remove registration ('+(error.code||'error')+').';
  }
  if(VIEW==='admin')adminPage();
}
async function adminLoad(){
  if(!ISADMIN)return;ADM.busy=true;ADM.msg='';adminPage();
  try{
    const {fs,db}=SY;
    const [ms,as,vs]=await Promise.all([fs.getDocs(fs.collection(db,'members')),fs.getDocs(fs.collection(db,'admins')),fs.getDocs(fs.collection(db,'mediaViewers')).catch(()=>null)]);
    ADM.admins=new Set(as.docs.map(d=>d.id));
    ADM.catalogAdmins=new Set(as.docs.filter(d=>d.data()?.catalogAccess===true).map(d=>d.id));
    ADM.viewers=new Set(vs?vs.docs.map(d=>d.id):[]);
    ADM.rows=ms.docs.map(d=>({uid:d.id,...d.data()})).sort((a,b)=>(b.lastSeen?.toMillis?.()||0)-(a.lastSeen?.toMillis?.()||0));
    ADM.admins.forEach(uid=>{if(!ADM.rows.some(r=>r.uid===uid))ADM.rows.push({uid,name:'(not seen yet)',email:''})});
    /* old records may still hold a full email: replace it with the masked form in Firestore */
    ADM.rows.forEach(r=>{const m=maskEmail(r.email);if(r.email&&m!==r.email){r.email=m;fs.updateDoc(fs.doc(db,'members',r.uid),{email:m}).catch(()=>{})}});
  }catch(e){ADM.msg='Could not load users: '+(e?.code||e?.message||'error')+'. Check that the rules in backend/database/admin.rules are added in the Firebase console.'}
  ADM.busy=false;adminPage();
}
function adminRetentionPanel(){
  return `<div class="adm-retention">
    <div class="adm-directory-head"><div><h3>Account retention</h3><p class="mut">Setup checklist for the super admin</p></div></div>
    <p>Start with a read-only audit. The reminder stage uses a verified sender and emails eligible accounts after six months of inactivity. Cleanup eligibility begins after twelve months of inactivity and at least 30 days after confirmed delivery.</p>
    <ol>
      <li><b>Prepare Firebase access.</b> Create <code>lockinlah-retention</code> with Firebase Authentication Viewer and Cloud Datastore Viewer. Create a JSON key under Keys. <a href="https://console.cloud.google.com/iam-admin/serviceaccounts?project=revision-quiz-aab03" target="_blank" rel="noopener noreferrer">Open service accounts ↗</a></li>
      <li><b>Set up the audit.</b> Add the JSON to the <code>LOCKINLAH_FIREBASE_SERVICE_ACCOUNT</code> repository secret. Set the <code>LOCKINLAH_RETENTION_MODE</code> variable to <code>audit</code>. <a href="https://github.com/Hub234JQ/LockInLah/settings/secrets/actions" target="_blank" rel="noopener noreferrer">Open GitHub Actions settings ↗</a></li>
      <li><b>Review the results.</b> On the Account retention workflow, select Run workflow on <code>main</code>. Audit mode reports counts without sending reminders or deleting accounts. <a href="https://github.com/Hub234JQ/LockInLah/actions/workflows/account-retention.yml" target="_blank" rel="noopener noreferrer">Open workflow ↗</a></li>
    </ol>
    <p class="mut">Use the full setup guide when you’re ready to verify a Resend sender and enable reminders or cleanup.</p>
    <a href="https://github.com/Hub234JQ/LockInLah/tree/main/backend/account-cleanup" target="_blank" rel="noopener noreferrer">Full retention setup guide ↗</a>
  </div>`;
}
/* Every page of the site, read from the router and the page picker, so a new page shows up here by itself. */
const PAGE_GROUPS={
  Study:['overview','home','daily-quiz','proj','tracker','timetable','note','files','noema','lang','read','news','learn','mrt'],
  Games:['anime-play','chess','tcg','puzzles','board-games','sports','ice-breaker','story'],
  'Cool stuff':['jutsu','fog','booth','dance','karaoke','rhythm','piano','guitar','courts','weather','cooking'],
  Entertainment:['manga','anime-watch','anime-list','watch-folder'],
  Account:['analytics','profile','friends','leaderboard','settings','help']
};
PAGE_GROUPS['Cool stuff'].push('sg-drive');
const PAGE_EXTRA_NAMES={overview:'Overview',note:'Notes',proj:'Projects','daily-quiz':'Daily Quiz',fog:'Fog Mirror'};
const PAGE_EXTRA_ICONS={proj:'folder','daily-quiz':'zap',fog:'sparkles'};
const PAGE_NOT_PAGES=['signin','music','chess3d','chess4d','admin','start','fun','entertainment','games']; // sign-in window, music panel, hubs, and aliases
function sitePages(){
  const routes=new Set([...openNavPage.toString().matchAll(/page===['"]([\w-]+)['"]/g)].map(match=>match[1]));
  const names=new Map(NAV_ADDABLE_PAGES.map(([id,name])=>[id,name]));
  const title=id=>PAGE_EXTRA_NAMES[id]||names.get(id)||id.split('-').map(word=>word.charAt(0).toUpperCase()+word.slice(1)).join(' ');
  return [...new Set([...Object.values(PAGE_GROUPS).flat(),...names.keys(),...routes])]
    .filter(id=>!PAGE_NOT_PAGES.includes(id)&&(id!=='watch-folder'||bonusQuizOwner())&&fabPageAvailable(id)&&routes.has(id))
    .map(id=>({id,name:title(id),group:Object.keys(PAGE_GROUPS).find(group=>PAGE_GROUPS[group].includes(id))||'New'}));
}
const ADM_USE={rows:null,busy:false,err:'',days:7,who:'all'};
async function adminUsageLoad(){
  if(!ISADMIN||ADM_USE.busy)return;
  ADM_USE.busy=true;ADM_USE.err='';
  try{
    const {fs,db}=SY,cut=usageDay(Date.now()-89*864e5);
    const [now,old]=await Promise.all([fs.getDocs(fs.query(fs.collection(db,'siteUsage'),fs.where('day','>=',cut))),
      fs.getDocs(fs.query(fs.collection(db,'siteUsage'),fs.where('day','<',cut))).catch(()=>null)]);
    ADM_USE.rows=now.docs.map(doc=>doc.data());
    old?.docs.forEach(doc=>fs.deleteDoc(doc.ref).catch(()=>{}));
  }catch(error){ADM_USE.rows=[];ADM_USE.err=error?.code||'error'}
  ADM_USE.busy=false;
  if(VIEW==='admin'&&(ADM.tab||'dash')==='dash')adminPage();
}
const usageWords=code=>{const text=code.replace(/^(?:kk|km|mg|aw-fa|aw|adm|tcg|tk|nt|ov|fx|ch|rh|obs|fr|arc|mc)-/,'').replace(/-/g,' ');return text.charAt(0).toUpperCase()+text.slice(1)};
function adminDashPanel(users,onlineCount,newFeedback){
  if(ADM_USE.rows==null&&!ADM_USE.busy)void adminUsageLoad();
  if(FBA.rows==null&&!FBA.busy)void fbAdminLoad();
  const me=SY.user?.uid,days=Array.from({length:ADM_USE.days},(_,i)=>usageDay(Date.now()-(ADM_USE.days-1-i)*864e5));
  const who=ADM_USE.who||'all';
  const rows=(ADM_USE.rows||[]).filter(row=>row.uid!==me&&!ADM.admins?.has(row.uid)&&days.includes(row.day)&&(who==='all'||(who==='guest'?!!row.guest:!row.guest)));
  const visits=days.map(day=>rows.filter(row=>row.day===day).reduce((sum,row)=>sum+(Number(row.visits)||0),0)),top=Math.max(1,...visits);
  const total=visits.reduce((sum,n)=>sum+n,0),people=new Set(rows.map(row=>row.uid)).size;
  const add=field=>{const sum={};rows.forEach(row=>Object.entries(row[field]||{}).forEach(([key,n])=>{sum[key]=(sum[key]||0)+(Number(n)||0)}));return Object.entries(sum).sort((a,b)=>b[1]-a[1]).slice(0,8)};
  const names=new Map(NAV_ADDABLE_PAGES.map(([id,name])=>[id,name])),name=id=>names.get(id)||PAGE_EXTRA_NAMES[id]||VIEW_NAME[id]||usageWords(id);
  const label=day=>new Date(day+'T12:00').toLocaleDateString([],{day:'numeric',month:'short'});
  const card=(n,text,tab)=>`<${tab?`button type="button" data-a="adm-tab" data-v="${tab}"`:'div'} class="adm-kpi"><b>${n}</b><span>${text}</span></${tab?'button':'div'}>`;
  const bars=(title,list,text)=>`<section class="adm-box"><h3>${title}</h3>${list.length?`<ol class="adm-bars">${list.map(([key,n])=>`<li><span>${esc(text(key))}</span><b>${n}</b><i style="width:${Math.max(2,n/list[0][1]*100)}%"></i></li>`).join('')}</ol>`:'<p class="mut">Nothing yet.</p>'}</section>`;
  const wait=ADM_USE.rows==null,num=n=>wait?'…':ADM_USE.err?'–':n;
  const guestHint=who==='guest'&&!wait&&!ADM_USE.err&&!rows.length?' No guest visits recorded yet — guest counting requires publishing the updated Firestore rule.':'';
  return `<div class="adm-dash">
    ${ADM_USE.err?`<div class="adm-setup" role="status"><b>${ADM_USE.err==='permission-denied'?'Turn on visit counts':'Could not load visit counts'}</b><p>${ADM_USE.err==='permission-denied'?'Firebase is blocking them until you add one rule. Copy the full rules, replace the text in Firebase, then press Publish.':'Check your connection, then press Refresh.'}</p>${ADM_USE.err==='permission-denied'?`<div class="row"><button type="button" class="btn" data-a="adm-copy-rules">Copy rules</button><a class="chip" href="https://console.firebase.google.com/project/revision-quiz-aab03/firestore/rules" target="_blank" rel="noopener noreferrer">Open Firebase</a></div>`:''}</div>`:''}
    <div class="adm-kpis">${card(onlineCount,'Online now','online')}${card(users,'Accounts','users')}${card(num(people),'Visitors')}${card(num(total),'Visits')}${card(newFeedback,'Open feedback','feedback')}</div>
    <section class="adm-box"><div class="adm-box-head"><h3>Visits per day</h3><div class="row" style="gap:8px;flex-wrap:wrap"><select id="adm-who" aria-label="Show">${[['all','Normal + Guests'],['user','Normal users'],['guest','Guests']].map(([v,l])=>`<option value="${v}"${who===v?' selected':''}>${l}</option>`).join('')}</select><select id="adm-days" aria-label="Period">${[7,30,90].map(n=>`<option value="${n}"${ADM_USE.days===n?' selected':''}>Last ${n} days</option>`).join('')}</select></div></div>
      <div class="adm-chart" role="img" aria-label="${esc(days.map((day,i)=>label(day)+': '+visits[i]).join(', '))}">${days.map((day,i)=>`<div class="adm-col" title="${label(day)}: ${visits[i]} ${visits[i]===1?'visit':'visits'}">${ADM_USE.days===7?`<b>${visits[i]||''}</b>`:''}<i style="height:${visits[i]/top*100}%"></i></div>`).join('')}</div>
      <div class="adm-axis">${ADM_USE.days===7?days.map(day=>`<span>${label(day)}</span>`).join(''):`<span>${label(days[0])}</span><span>${label(days.at(-1))}</span>`}</div></section>
    <div class="adm-two">${bars('Most opened pages',add('pages'),name)}${bars('Most clicked',add('clicks'),key=>{const [page,code]=key.split('~');return usageWords(code||'')+' · '+name(page)})}</div>
    <p class="mut">Shows normal users and guests (admins and your own visits are left out). Records are kept for 90 days.${guestHint}</p>
  </div>`;
}
function adminPagesPanel(){
  const pages=sitePages();
  const icon=new Map([...NAV_ADDABLE_PAGES.map(([id,,name])=>[id,name]),...Object.entries(PAGE_EXTRA_ICONS)]);
  return `<div class="adm-pages-head"><h3>${pages.length} pages</h3><input type="search" id="adm-page-find" placeholder="Find a page" aria-label="Find a page" autocomplete="off"></div>
    ${['New',...Object.keys(PAGE_GROUPS)].map(group=>{
      const list=pages.filter(page=>page.group===group);
      return list.length?`<section class="adm-pages"><h4>${group}</h4><div>${list.map(page=>`<button type="button" data-a="adm-open-page" data-v="${esc(page.id)}"><i>${ic(icon.get(page.id)||'file')}</i><span>${esc(page.name)}</span></button>`).join('')}</div></section>`:'';
    }).join('')}<p class="mut" id="adm-page-none" hidden>No page found.</p>`;
}
function adminPage(){
  VIEW='admin';
  if(!ISADMIN){app.innerHTML=`<div class="dashboard-head"><div class="row" style="align-items:center;gap:12px;flex-wrap:nowrap"><button class="backbtn" data-a="profile" title="Back to Profile" aria-label="Back to Profile"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>Admin</h2></div></div><section class="zone"><p>Only admins can see this page.</p></section>`;return}
  const me=SY.user?.uid,rows=ADM.rows||[];
  const when=t=>{const ms=t?.toMillis?.();return ms?new Date(ms).toLocaleString([], {dateStyle:'medium',timeStyle:'short'}):'—'};
  const now=Date.now(),seen=r=>r.lastSeen?.toMillis?.()||0,online=r=>now-seen(r)<ONLINE_MS;
  const isAdm=r=>ADM.admins.has(r.uid),users=rows.filter(r=>!isAdm(r)&&seen(r)),onU=users.filter(online),onA=rows.filter(r=>isAdm(r)&&online(r));
  const canManageVideos=!!bonusLibraryOwner();
  if(ADM.tab==='bonus-videos'&&!canManageVideos)ADM.tab='features';
  const isOwner=accountRole()==='superadmin';
  if(['links','retention'].includes(ADM.tab)&&!isOwner)ADM.tab='dash';
  const tab=ADM.tab||'dash';
  const fbOpenN=(FBA.rows||[]).filter(fbOpen).length;
  const admins=rows.filter(isAdm),byLast=(a,b)=>seen(b)-seen(a);
  const stat=(n,t,ic)=>`<div class="adm-stat"><span class="adm-ic">${ic}</span><div><b>${n}</b><span>${t}</span></div></div>`;
  const card=r=>{
    const isA=isAdm(r),self=r.uid===me,on=online(r),email=maskEmail(r.email);
    const catalogAccess=!!ADM.catalogAdmins?.has(r.uid);
    return `<article class="adm-row">
      <div class="adm-card-top"><span class="adm-av ${isA?'a':''}" aria-hidden="true">${esc((r.name||'?').trim().charAt(0).toUpperCase()||'?')}${on?'<i></i>':''}</span>
        <b>${esc(r.name||'(no name)')}${self?' <span class="mut">(you)</span>':''}</b></div>
      <div class="adm-who">${email?`<span class="mut">${esc(email)}</span>`:''}<span class="mut adm-seen">${on?'<span class="adm-on">Online now</span>':'Last seen '+esc(when(r.lastSeen))}</span>
        ${isA?`<span><span class="tag">${self&&accountRole()==='superadmin'?'Super admin':'Admin'}</span></span>`:''}</div>
      ${self||(isA&&!isOwner)?'':`<div class="adm-act"><button class="chip" data-a="adm-set" data-uid="${esc(r.uid)}" data-v="${isA?0:1}">${isA?'Remove admin':'Make admin'}</button>
        ${isOwner&&tab==='admins'&&isA?`<button class="chip${catalogAccess?' on':''}" type="button" data-a="adm-catalog-access" data-uid="${esc(r.uid)}" aria-pressed="${catalogAccess}"${ADM.catalogPending?.has(r.uid)?' disabled':''}>${catalogAccess?'Revoke GGG access':'Allow GGG access'}</button>`:''}
        ${isA?'':`<button class="chip${ADM.viewers?.has(r.uid)?' on':''}" data-a="adm-media" data-uid="${esc(r.uid)}" aria-pressed="${!!ADM.viewers?.has(r.uid)}">${ADM.viewers?.has(r.uid)?'✓ Media access':'Allow media access'}</button>`}
        ${tab==='users'?`<button class="adm-delete" data-a="adm-registration" data-uid="${esc(r.uid)}">Remove registration</button>`:''}</div>`}
    </article>`;
  };
  const side=(k,icon,label,on=tab===k,count=0)=>`<button type="button"${on?' aria-current="page"':''} data-a="adm-tab" data-v="${k}">${ic(icon)}<span>${label}</span>${count?`<b>${count}</b>`:''}</button>`;
  const directory=tab==='users'?users:tab==='admins'?admins:tab==='online'?[...onU,...onA]:null;
  const directoryTitle=tab==='users'?'Users':tab==='admins'?'Admins':'Online accounts';
  const panel=tab==='dash'?adminDashPanel(rows.filter(r=>seen(r)).length,rows.filter(online).length,fbOpenN):tab==='links'?ownerLinksPanel():tab==='permissions'?(window.adminPermissionsPanel?window.adminPermissionsPanel():''):tab==='pages'?adminPagesPanel():tab==='retention'?adminRetentionPanel():tab==='feedback'?fbAdminPanel():tab==='bonus-videos'?bonusLibraryPanel()
    :tab==='features'?`<div class="adm-directory-head"><div><h3>Add-ons</h3><p class="mut">Preferences are saved to your account.</p></div></div>
      <div class="adm-feats">${ADMIN_FEATURES.filter(f=>!f.manager||ANIME_MANAGER).map(f=>{
        const on=feat(f.key);
        return `<div class="adm-toggle"><div><b>${f.icon} ${esc(f.name)}</b><span class="mut">${esc(f.desc)}</span></div><button class="adm-switch ${on?'on':''}" role="switch" aria-checked="${on}" aria-label="${esc(f.name)}" data-a="adm-feat" data-v="${f.key}"><i></i></button></div>`;
      }).join('')}</div>`
    :`<div class="project-strip adm-people" role="group" aria-label="Accounts">${[['online','Online',onU.length+onA.length],['users','Users',users.length],['admins','Admins',admins.length]].map(([k,l,n])=>`<button type="button" class="chip${tab===k?' on':''}" aria-pressed="${tab===k}" data-a="adm-tab" data-v="${k}">${l} <span class="project-count">${n}</span></button>`).join('')}</div>
      <div class="adm-directory-head"><div><h3>${directoryTitle}</h3>${tab==='online'?'<p class="mut">Active in the last 5 minutes</p>':''}</div>
        ${directory.length?`<input class="adm-q" id="adm-q" type="search" placeholder="Search name or email" aria-label="Search accounts" value="${esc(ADM.accountQuery||'')}">`:''}</div>
      <div id="adm-directory-results" tabindex="-1"></div>`;
  const body=ADM.busy?pageLoader('Loading admin data…'):`<div class="adm-shell"><nav class="adm-side" aria-label="Admin sections">
      ${side('dash','chart','Dashboard')}${side('online','users','Accounts',['online','users','admins'].includes(tab))}${isOwner?side('permissions','lock','Permissions'):''}${side('feedback','chat','Feedback',tab==='feedback',fbOpenN)}
      ${side('pages','folder','Pages')}${isOwner?side('links','lock','Links'):''}${canManageVideos?side('bonus-videos','film','Watch Folder'):''}
      ${side('features','gear','Add-ons')}${isOwner?side('retention','calendar','Retention'):''}
    </nav>
    <section class="${tab==='dash'?'':'zone'} adm-main">${ADM.msg?`<div role="status" style="margin-bottom:12px;padding:9px 12px;border-radius:10px;border:1px solid color-mix(in srgb,var(--co) 45%,var(--line));background:color-mix(in srgb,var(--co) 10%,var(--bg));font-size:12.5px">${esc(ADM.msg)}</div>`:''}${panel}</section></div>`;
  const icon=(a,t,svg)=>`<button class="backbtn" data-a="${a}" title="${t}" aria-label="${t}">${svg}</button>`;
  app.innerHTML=`<div class="dashboard-head"><div class="row" style="align-items:center;gap:12px;flex-wrap:nowrap"><button type="button" class="backbtn" id="adm-back" data-a="adm-back" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>Admin</h2></div><div class="row" style="gap:8px">${icon('adm-load','Refresh','<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>')}</div></div>${body}`;
  const back=app.querySelector('#adm-back');if(back)back.onclick=()=>{while(PAGE_TRAIL.length&&PAGE_TRAIL[PAGE_TRAIL.length-1]==='admin')PAGE_TRAIL.pop();if(pageTrailBack())return;PAGE_RESTORING=true;try{const to=areasOn()?'start':'profile';openNavPage(to);PAGE_CUR=to}finally{PAGE_RESTORING=false}window.scrollTo(0,0)};
  app.querySelector('.adm-side [aria-current]')?.scrollIntoView({block:'nearest',inline:'center'});
  const find=app.querySelector('#adm-page-find');if(find)find.oninput=()=>{const q=find.value.trim().toLowerCase();let any=false;app.querySelectorAll('.adm-pages').forEach(box=>{let n=0;box.querySelectorAll('button').forEach(b=>{b.hidden=!b.textContent.toLowerCase().includes(q);if(!b.hidden)n++});box.hidden=!n;any||=!!n});app.querySelector('#adm-page-none').hidden=any};
  const period=app.querySelector('#adm-days');if(period)period.onchange=()=>{ADM_USE.days=Number(period.value);adminPage()};
  const audience=app.querySelector('#adm-who');if(audience)audience.onchange=()=>{ADM_USE.who=audience.value;adminPage()};
  mountBonusLibrary();
  window.ADM=ADM;ownerLinksMount();
  if(tab==='permissions')window.mountAdminPermissions?.();
  const results=app.querySelector('#adm-directory-results');
  if(!results||!directory)return;
  const searchBox=app.querySelector('#adm-q'),sorted=directory.slice().sort(byLast);
  const pageSize=25;
  function showAccounts(){
    const query=(ADM.accountQuery||'').trim().toLowerCase();
    const matching=sorted.filter(row=>((row.name||'')+' '+maskEmail(row.email)).toLowerCase().includes(query));
    const pages=Math.max(1,Math.ceil(matching.length/pageSize));
    const page=Math.max(0,Math.min(ADM.accountPage||0,pages-1));
    ADM.accountPage=page;
    const start=page*pageSize;
    const empty=query?'No matching accounts.':tab==='online'?'No accounts online.':tab==='admins'?'No admins.':'No users yet.';
    results.innerHTML=matching.length?`${pages>1?`<div class="adm-directory-footer"><span class="mut" role="status">${start+1}–${Math.min(start+pageSize,matching.length)} of ${matching.length}</span>
        <div class="row"><button class="chip" type="button" data-adm-page="-1" ${page===0?'disabled':''}>Previous</button>
          <button class="chip" type="button" data-adm-page="1" ${page===pages-1?'disabled':''}>Next</button></div></div>`:''}
      <div class="adm-directory-grid">${matching.slice(start,start+pageSize).map(card).join('')}</div>`
      :`<p class="mut adm-none" role="status">${empty}</p>`;
  }
  searchBox?.addEventListener('input',()=>{
    ADM.accountQuery=searchBox.value;
    ADM.accountPage=0;
    showAccounts();
  });
  results.addEventListener('click',event=>{
    const button=event.target.closest('[data-adm-page]');
    if(!button||button.disabled)return;
    const step=button.dataset.admPage;
    ADM.accountPage+=Number(step);
    showAccounts();
    (results.querySelector(`[data-adm-page="${step}"]:not(:disabled)`)||results).focus({preventScroll:true});
  });
  showAccounts();
}
function openAdminCatalogAccess(button){
  const uid=button.dataset.uid,owner=SY.user;
  if(accountRole()!=='superadmin'||!uid||uid===owner?.uid||!ADM.admins.has(uid)||ADM.catalogPending?.has(uid))return;
  const on=!ADM.catalogAdmins?.has(uid);
  const name=ADM.rows?.find(row=>row.uid===uid)?.name||'this admin';
  closeModal();
  const dialog=document.createElement('dialog');
  MODAL=dialog;
  dialog.className='start-dialog';
  dialog.setAttribute('aria-labelledby','adm-catalog-dialog-title');
  dialog.innerHTML=`<form method="dialog">
    <h3 id="adm-catalog-dialog-title">${on?'Allow':'Revoke'} GGG access?</h3>
    <p>${esc(name)} will ${on?'gain':'lose'} access to:</p>
    <ul>
      <li><b>Analytics → Music &amp; videos → GGG</b> to search for sources and check compatibility.</li>
      <li><b>Analytics → GGG → Saved</b> to review and export saved sources.</li>
      <li><b>Settings → Connections → Web Search</b> to copy the service URL.</li>
    </ul>
    <p class="mut">Smart Watch Folder and the private manga catalog use separate permissions.</p>
    <div class="start-actions">
      <button type="submit" class="btn alt" value="cancel" autofocus>Cancel</button>
      <button type="submit" class="btn${on?'':' bad'}" value="confirm">${on?'Allow':'Revoke'} GGG access</button>
    </div>
  </form>`;
  dialog.addEventListener('close',()=>{
    if(MODAL===dialog)MODAL=null;
    dialog.remove();
    if(button.isConnected)button.focus({preventScroll:true});
    if(dialog.returnValue==='confirm'&&SY.user===owner&&VIEW==='admin')void adminSetCatalogAccess(button,on);
  },{once:true});
  document.body.append(dialog);
  dialog.showModal();
}
async function adminSetCatalogAccess(button,on){
  const uid=button.dataset.uid,{user,fs,db}=SY;
  if(accountRole()!=='superadmin'||!uid||uid===user?.uid||!ADM.admins.has(uid))return;
  const pending=ADM.catalogPending??=new Set();
  if(pending.has(uid)||on===!!ADM.catalogAdmins?.has(uid))return;
  pending.add(uid);
  button.disabled=true;
  try{
    await fs.updateDoc(fs.doc(db,'admins',uid),{catalogAccess:on});
    if(SY.user!==user)return;
    ADM.catalogAdmins??=new Set();
    on?ADM.catalogAdmins.add(uid):ADM.catalogAdmins.delete(uid);
    ADM.msg=on?'GGG access granted.':'GGG access revoked.';
  }catch(e){
    if(SY.user===user)ADM.msg=e?.code==='permission-denied'
      ?'Could not change GGG access. The Firestore access rule must be published.'
      :'Could not change GGG access. Try again.';
  }finally{
    pending.delete(uid);
    if(SY.user===user&&VIEW==='admin'){
      adminPage();
      [...app.querySelectorAll('[data-a="adm-catalog-access"]')].find(node=>node.dataset.uid===uid)?.focus({preventScroll:true});
    }
  }
}
async function adminSet(uid,on){
  if(!ISADMIN||!uid||uid===SY.user?.uid)return;
  if(!on&&accountRole()!=='superadmin'){ADM.msg='Only the owner can remove an admin.';return adminPage()}
  const {fs,db}=SY,ref=fs.doc(db,'admins',uid);
  try{if(on)await fs.setDoc(ref,{role:'admin',by:SY.user.uid});else await fs.deleteDoc(ref);on?ADM.admins.add(uid):ADM.admins.delete(uid);if(!on)ADM.catalogAdmins?.delete(uid);ADM.msg=on?'Made admin.':'Admin removed.'}
  catch(e){ADM.msg='Could not change that: '+(e?.code||e?.message||'error')}
  adminPage();
}
function syncHTML(){
  let h=`<div class="gap"></div><section class="zone"><h3 style="margin-bottom:6px">${SY.user?'Your account':'Sync phone + laptop'} ${SY.user?'<span class="tag" style="background:var(--okz);color:var(--ok)">On</span>':'<span class="tag">Off</span>'}</h3>`;
  if(window.claude&&window.claude.use){return h.replace('<span class="tag">Off</span>',CDB.on?'<span class="tag" style="background:var(--okz);color:var(--ok)">On</span>':'<span class="tag">Off</span>')+`<p class="mut" style="margin:0">${CDB.on?'Your progress, where you are in the quiz, Ask chats and projects are saved to <b>your claude.ai account</b>. Open this page on any phone or laptop signed in to claude.ai and you carry on where you stopped. Only you can see it.':'Open this page signed in to claude.ai and your progress is saved to your account, so it follows you to any device.'}</p><p class="mut" id="syncst" style="margin:8px 0 0">${esc(SY.status)}</p></section>`}
  if(!FIREBASE)return h+`<p class="mut" style="margin:0">Live sync is not set up on this site yet. Use <b>Download backup</b> below for now.</p></section>`;
  if(!SY.user){
    h+=`<p class="mut" style="margin:0 0 10px">Sign in with the same Google account on your phone and laptop. Everything (projects, progress, where you are in the quiz, Ask chats and your AI keys) then stays the same on both, even when both are open.</p>
    <div class="row"><button class="btn" data-a="syncin" ${SY.loading?'disabled':''}>${SY.loading?'Loading…':'Sign in with Google'}</button></div>`;
  }else{
    h+=`<p class="mut" style="margin:0 0 10px">Signed in as <b style="color:var(--ink)">${esc(maskEmail(SY.user.email)||firstName(SY.user.displayName)||'you')}</b>.</p><p class="mut" style="margin:0;font-size:13px">Projects, quiz progress, Revi chats and AI settings sync automatically.</p>
    <details class="old" style="margin-top:14px"><summary>Account ID</summary><p class="mut" style="margin:0;padding:0 14px 12px;font-size:13px">Your user ID: <code style="user-select:all">${esc(SY.user.uid)}</code></p></details>
    <details class="old"><summary>Delete my account</summary><div style="padding:0 14px 12px"><p class="mut" style="margin:8px 0">Deletes your saved projects, answers, settings and leaderboard score from the cloud and this device, and removes your Google sign-in from this site. This can't be undone. Your Google account itself is not affected.</p><label class="field" style="margin:0 0 10px;max-width:360px">${SY.user.email?`Type your Gmail address to confirm <span class="mut">(${esc(maskEmail(SY.user.email))})</span>`:'Type DELETE to confirm'}<input id="del-confirm" type="email" autocomplete="off" spellcheck="false" placeholder="${SY.user.email?'you@gmail.com':'DELETE'}"></label><button class="btn bad" data-a="sync-delete" id="del-btn" disabled>Delete my account</button></div></details>`;
  }
  return h+`<p class="mut" id="syncst" style="margin:8px 0 0">${esc(SY.status)}</p></section>`;
}
