const unlimitedCover={open:false,titleUrl:'',coverUrl:'',request:null,preview:null,message:''};
function stopUnlimitedQuizHint(){
  if(!restrictedAnime.hintAudio)return;
  restrictedAnime.hintAudio=null;
  window.speechSynthesis?.cancel();
}
function playUnlimitedQuizHint(initials){
  stopUnlimitedQuizHint();
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
  const utterance=new SpeechSynthesisUtterance('Title initials. '+initials.join(', '));
  restrictedAnime.hintAudio=utterance;
  utterance.onend=utterance.onerror=()=>{
    if(restrictedAnime.hintAudio===utterance)restrictedAnime.hintAudio=null;
  };
  speechSynthesis.speak(utterance);
}
function clearRestrictedAnimeRun(state=restrictedAnime){
  stopUnlimitedQuizHint();
  state.pending?.abort();
  Object.assign(state,{run:null,pending:null,error:''});
}
const animeAccessRef=uid=>SY.fs.doc(SY.db,'restrictedAnimeAccess',uid);
const animeCatalogRef=()=>SY.fs.doc(SY.db,'restrictedAnimeContent','catalog');
function canOpenUnlimitedQuiz(){return true}
const SWF_WARN_UNTIL_KEY='amlq-swf-ok-until';
const SWF_PROMPT_KEY='amlq-swf-prompt';
const SWF_PROMPT_OPTIONS=[['timed','Ask after 30 minutes'],['always','Always ask'],['never','Never ask']];
function swfPromptMode(){
  const mode=ls.get(SWF_PROMPT_KEY,'timed');
  return SWF_PROMPT_OPTIONS.some(([value])=>value===mode)?mode:'timed';
}
function openUnlimitedQuiz(bonus=false,confirmed=false,onOpen){
  if(!canOpenUnlimitedQuiz())return;
  const prompt=bonus&&!confirmed&&VIEW!=='bonus-quiz'?swfPromptMode():'never';
  if(prompt==='always'||(prompt==='timed'&&!(Number(ls.get(SWF_WARN_UNTIL_KEY,0))>Date.now()))){
    showModal(
      'Open Smart Watch Folder?',
      prompt==='timed'?'You can reopen the folder for 30 minutes without another prompt.':'Do you want to open the folder?',
      'Yes, open',
      ()=>{
        if(prompt==='timed')ls.set(SWF_WARN_UNTIL_KEY,Date.now()+30*60000);
        openUnlimitedQuiz(true,true,onOpen);
        window.scrollTo(0,0);
      }
    );
    return;
  }
  stopSongPreview();
  restrictedAnimePage(bonus);
  onOpen?.();
}
function restoreUnlimitedQuiz(){
  if(!canOpenUnlimitedQuiz()||tabView?.view!=='restricted-anime'||!canRestoreTab()||VIEW!=='home')return false;
  tabView=null;openUnlimitedQuiz();return true;
}
function redrawAnimeTabs(){
  if(VIEW==='restricted-anime'||VIEW==='bonus-quiz'){restrictedAnimePage();return}
  if(VIEW==='guess'){stopSongPreview();guessPage()}
  else if(VIEW==='webquiz')webQuizPage();
  else if(VIEW==='live'&&liveGame?.kind==='anime')drawLiveGame();
}
function watchAnimeAccess(user){
  restrictedAnime.unsub?.();
  const changed=canOpenUnlimitedQuiz();
  ANIME_MANAGER=false;mgOtherReset();clearRestrictedAnimeRun();clearUnlimitedCover();
  if(VIEW==='manga'&&MG.tab==='library')mangaPage();
  clearRestrictedAnimeRun(bonusQuiz);bonusQuiz.lastStart=null;
  bonusDurations.clear();
  bonusFolders=null;
  Object.assign(unlimitedCover,{open:false,titleUrl:'',coverUrl:''});
  Object.assign(restrictedAnime,{allowed:false,unsub:null,sourceUrl:''});
  if(changed)redrawAnimeTabs();
  if(!user||user.isAnonymous||!SY.fs)return;
  const update=allowed=>{
    if(SY.user?.uid!==user.uid||restrictedAnime.allowed===allowed)return;
    restrictedAnime.allowed=allowed;
    if(allowed)checkDailyFolderSync();
    if(!bonusQuizOwner())clearRestrictedAnimeRun(bonusQuiz);
    if(!canOpenUnlimitedQuiz()){clearRestrictedAnimeRun();clearUnlimitedCover();restrictedAnime.sourceUrl=''}
    if(!restoreUnlimitedQuiz())redrawAnimeTabs();
  };
  restrictedAnime.unsub=SY.fs.onSnapshot(animeAccessRef(user.uid),{includeMetadataChanges:true},snapshot=>{
    update(!snapshot.metadata?.fromCache&&snapshot.data()?.granted===true);
  },()=>update(false));
}
const ANIME_COVER_HOSTS=new Set(['cdn.myanimelist.net','s4.anilist.co']);
const ANIME_CLUE_RATINGS=new Set(['G - All Ages','PG - Children','PG-13 - Teens 13 or older']);
function animeCoverUrl(value){
  const url=allowedWebUrl(value,ANIME_COVER_HOSTS);
  return /^https:\/\/(?:cdn\.myanimelist\.net\/images\/anime|s4\.anilist\.co\/file\/anilistcdn\/media\/anime\/cover)\/[a-z0-9/_-]+\.(?:jpg|jpeg|png|webp)$/i.test(url)?url:'';
}
function animeClueMedia(value){
  const cover=animeCoverUrl(value?.cover);
  const trailer=typeof value?.trailer==='string'&&/^[A-Za-z0-9_-]{11}$/.test(value.trailer)?value.trailer:'';
  return {cover,trailer};
}
function eligibleAnimeClue(row){
  return ANIME_CLUE_RATINGS.has(row?.rating)&&!row?.explicit_genres?.length&&!row?.genres?.some(genre=>genre.mal_id===12);
}
function animeProviderCovers(row){
  const {jpg,webp}=row.images||{};
  return [jpg?.image_url,webp?.image_url,jpg?.large_image_url,webp?.large_image_url,jpg?.small_image_url,webp?.small_image_url].map(animeCoverUrl);
}
function clearUnlimitedCover(){
  unlimitedCover.request?.abort();
  Object.assign(unlimitedCover,{request:null,preview:null,message:''});
}
function unlimitedCoverFeedback(){
  const panel=document.getElementById('uq-cover-feedback');
  if(!panel)return;
  const {preview,message}=unlimitedCover;
  const saved=preview&&Number.isInteger(ls.get(UNLIMITED_COVER_PREFS,{})?.[preview.id]);
  panel.innerHTML=`<p class="mut" role="status">${esc(message)}</p>${preview?`
    <figure style="margin:0"><img class="uq-cover" src="${esc(preview.cover)}" alt="Verified cover preview" referrerpolicy="no-referrer">
    <figcaption class="mut">${esc(preview.title)}</figcaption></figure>
    <div class="row"><button class="chip" type="button" data-a="uq-cover-save">Save cover</button>
    ${saved?'<button class="chip" type="button" data-a="uq-cover-reset">Use original cover</button>':''}</div>`:''}`;
}
function unlimitedCoverPicker(){
  return `<details class="aq-source uq-cover-picker" ${unlimitedCover.open?'open':''}>
    <summary>Choose a cover</summary>
    <p class="mut">Choose a MyAnimeList cover for a general-audience title. It will appear when that title comes up in Play from URL.</p>
    <form id="uq-cover-form">
      <label class="field">MyAnimeList title URL<input id="uq-cover-title" type="url" required maxlength="2048" autocomplete="off" value="${esc(unlimitedCover.titleUrl)}"></label>
      <label class="field">Cover image URL<input id="uq-cover-url" type="url" required maxlength="2048" autocomplete="off" value="${esc(unlimitedCover.coverUrl)}"></label>
      <div class="row"><button class="chip" type="submit">Preview cover</button></div>
    </form><div id="uq-cover-feedback"></div>
  </details>`;
}
async function previewUnlimitedCover(){
  if(VIEW!=='restricted-anime'||!canOpenUnlimitedQuiz())return;
  clearUnlimitedCover();
  const user=SY.user,request=new AbortController();
  unlimitedCover.request=request;
  const current=()=>unlimitedCover.request===request&&SY.user===user&&canOpenUnlimitedQuiz();
  try{
    let titleUrl;
    try{titleUrl=new URL(unlimitedCover.titleUrl.trim())}catch{throw new Error('Enter a MyAnimeList title page URL.')}
    const id=titleUrl.protocol==='https:'&&!titleUrl.port&&!titleUrl.username&&!titleUrl.password&&
      ['myanimelist.net','www.myanimelist.net'].includes(titleUrl.hostname)?titleUrl.pathname.match(/^\/anime\/([1-9]\d{0,8})(?:\/|$)/)?.[1]:null;
    if(!id)throw new Error('Enter a MyAnimeList title page URL.');
    const cover=animeCoverUrl(unlimitedCover.coverUrl.trim());
    if(!cover)throw new Error('Enter a direct MyAnimeList cover image URL.');
    unlimitedCover.message='Checking the cover…';unlimitedCoverFeedback();
    const response=await fetch('https://api.jikan.moe/v4/anime/'+id,{
      credentials:'omit',redirect:'error',signal:animeCatalogSignal(request.signal)
    });
    if(!response.ok)throw new Error('Could not verify this title. Check the link and try again.');
    const {data}=await response.json();
    if(!current())return;
    if(String(data?.mal_id)!==id||!eligibleAnimeClue(data))throw new Error('Cover previews are available for verified general-audience titles.');
    const variant=animeProviderCovers(data).indexOf(cover);
    if(variant<0)throw new Error('This image does not match a published cover for that title.');
    unlimitedCover.preview={id,cover,variant,title:data.title_english||data.title};
    unlimitedCover.message='Cover verified.';
  }catch(error){
    if(current())unlimitedCover.message=error instanceof TypeError||error?.name==='TimeoutError'
      ?'Could not contact the MyAnimeList metadata service. Try again later.':error.message;
  }finally{
    if(current()){unlimitedCover.request=null;unlimitedCoverFeedback()}
  }
}
function saveUnlimitedCover(useDefault){
  const {preview}=unlimitedCover;
  if(!preview||VIEW!=='restricted-anime'||!canOpenUnlimitedQuiz())return;
  const preferences={...ls.get(UNLIMITED_COVER_PREFS,{})};
  if(useDefault)delete preferences[preview.id];else preferences[preview.id]=preview.variant;
  ls.set(UNLIMITED_COVER_PREFS,preferences);
  unlimitedCover.message=useDefault?'Original cover restored.':'Cover saved for this title.';
  unlimitedCoverFeedback();
}
app.addEventListener('error',event=>{
  if(event.target.matches?.('.uq-cover'))event.target.remove();
},true);
function readAnimeTitles(raw){
  const seen=new Set();
  return (Array.isArray(raw)?raw:[]).flatMap(entry=>{
    const title=typeof entry?.title==='string'?entry.title.trim().slice(0,160):'';
    const key=title.toLowerCase();
    const year=entry?.year,episodes=entry?.episodes,type=entry?.type;
    if(!title||seen.has(key)||!Number.isInteger(year)||year<1960||year>2099||
      !Number.isInteger(episodes)||episodes<1||episodes>1500||!['TV','OVA','ONA','Movie','Special','TV Special','Music'].includes(type))return [];
    const media=animeClueMedia(entry.media);
    seen.add(key);
    return [{title,year,episodes,type,...(media.cover||media.trailer?{media}:{})}];
  }).slice(0,50);
}
const UQ_RECENT='amlq-uq-recent';
const COMPILATION_DEFAULTS={clipSeconds:30,duration:300,intro:15,outro:60,preferMarked:false,preferIndexed:false};
const COMPILATION_SETTINGS_KEY='rq-compilation-settings';
const CLIP_UNIT_KEY='rq-compilation-clip-unit';
const clipUnitValue=(seconds,unit)=>unit==='min'?Number((seconds/60).toFixed(8)):seconds;
const BONUS_SYNC_INTERVAL=24*60*60*1000;
const BONUS_RECONNECT_INTERVAL=5000;
const bonusDurations=new Map();
let bonusDbPromise,bonusPlayer,bonusMediaUrl,bonusExport,bonusFolders,stopCompilation;
let ANIME_MANAGER=false;
function bonusQuizOwner(){return ANIME_MANAGER?trackerUser()||'':''}
function bonusLibraryOwner(){return bonusQuizOwner()}
function stopBonusClip(){
  stopCompilation?.();
  stopCompilation=null;
  bonusPlayer?.pause();
  if(bonusMediaUrl)URL.revokeObjectURL(bonusMediaUrl);
  bonusPlayer=bonusMediaUrl=null;
}
async function bonusClipStorage(mode,operation,storeName='clips'){
  if(!bonusDbPromise)bonusDbPromise=new Promise((resolve,reject)=>{
    const request=indexedDB.open('revision-quiz-bonus',3);
    request.onupgradeneeded=event=>{
      const db=request.result;
      if(event.oldVersion<1)db.createObjectStore('clips',{keyPath:['owner','id']}).createIndex('owner','owner');
      if(event.oldVersion<2)db.createObjectStore('folders',{keyPath:'owner'});
      if(event.oldVersion<3)db.createObjectStore('scenes',{keyPath:['owner','id']}).createIndex('owner','owner');
    };
    request.onsuccess=()=>{
      const db=request.result;
      db.onversionchange=()=>{db.close();bonusDbPromise=null};
      resolve(db);
    };
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(new Error('Clip storage is blocked.'));
  }).catch(error=>{bonusDbPromise=null;throw error});
  const db=await bonusDbPromise;
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(storeName,mode);
    const request=operation(tx.objectStore(storeName));
    tx.oncomplete=()=>resolve(request?.result);
    tx.onabort=()=>reject(tx.error);
  });
}

