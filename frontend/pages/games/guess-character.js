/* ---------- Guess the character: zoomed-in official AniList art, zooms out for fewer points ---------- */
const ANIME_ACCURACY='amlq-anime-accuracy';
function recordAnimeAnswer(correct){
  const stats=ls.get(ANIME_ACCURACY,{tried:0,correct:0})||{};
  ls.set(ANIME_ACCURACY,{tried:(stats.tried||0)+1,correct:(stats.correct||0)+(correct?1:0)});
}
const GUESS_BEST='amlq-guess-best'; /* amlq- so best scores sync to the account (was rq-guess-best, device only) */
try{const old=JSON.parse(localStorage.getItem('rq-guess-best')||'null');if(old&&typeof old==='object'){const cur=JSON.parse(localStorage.getItem(GUESS_BEST)||'{}');for(const k in old)if(Number.isInteger(old[k]))cur[k]=Math.max(cur[k]||0,old[k]);localStorage.setItem(GUESS_BEST,JSON.stringify(cur));localStorage.removeItem('rq-guess-best')}}catch(e){}
const GUESS_ZOOM=[4,2.6,1.7,1],SCENE_ZOOM=[1,1,1,1],SCENE_TILES=20,GUESS_PTS=[100,70,40,20],GUESS_ROUNDS=10;
const SCENE_LEVELS={
  easy:{label:'Easy',tiles:[8,12,16,20],clip:[6,12,20,30],zoom:[2.2,1.7,1.3,1]},
  normal:{label:'Normal',tiles:[3,6,11,20],clip:[3,6,12,30],zoom:[4,2.6,1.7,1]},
  hard:{label:'Hard',tiles:[1,3,7,20],clip:[1,3,6,30],zoom:[6,4,2.6,1]}
};
const ANIME_MEDIA_MODES={mix:'All',scene:'Scene',char:'Character',song:'Opening'};
const ANIME_MEDIA_SUB={mix:'Every type mixed',scene:'Name the anime from a scene',char:'Name the character',song:'Name the anime from its song'};
/* "Clues" is the quiz where you type a title from its type, year and episodes (restrictedAnimePage plays it). It is one more question type on the same page */
let AQ_CLUE=false;
const aqClueOk=()=>canOpenUnlimitedQuiz()&&!signedOutVisitor(),aqClueOn=()=>AQ_CLUE&&aqClueOk();
function aqTypes(cur,dis){
  return `<div class="aq-group"><div class="lbl" id="aq-media-label">Question type</div>
      <div class="aq-levels aq-type" role="group" aria-labelledby="aq-media-label">${[...Object.entries(ANIME_MEDIA_MODES).map(([k,l])=>[k,l,ANIME_MEDIA_SUB[k]]),...(aqClueOk()?[['clue','Clues','Type the title']]:[])].map(([key,label,sub])=>`<button class="chip${key===cur?' on':''}" aria-pressed="${key===cur}" data-a="guess-media" data-v="${key}" ${dis}><b>${label}</b><small>${sub}</small></button>`).join('')}</div></div>`;
}
function aqCluePage(dis){
  const picker=app.querySelector('.uq-cover-picker');if(picker)unlimitedCover.open=picker.open;
  const e=restrictedAnime.error;
  return `<section class="zone aq-start aq-clue"><div class="aq-head"><h3>New game</h3></div>${aqTypes('clue',dis)}
      <div class="aq-group"><div class="lbl" id="unlimited-quiz-title" tabindex="-1">Pick a genre to start</div><p class="mut">You see the type, the year and the number of episodes, and sometimes a cover or a trailer.</p>
      <div class="uq-genres">${UQ_GENRES.map(([id,name])=>`<button class="chip" data-a="restricted-anime-genre" data-v="${id}">${name}</button>`).join('')}</div></div>
      <p class="mut aq-err" role="status">${esc(e||'')}</p>
      <details class="aq-more aq-opts" ${e&&restrictedAnime.sourceUrl&&!UQ_GENRES.some(([id])=>restrictedAnime.sourceUrl.endsWith('/'+id))?'open':''}><summary><b>Use a link</b><span class="mut">A MyAnimeList genre page</span></summary>
      <form id="restricted-anime-source"><div class="uq-link-row"><label class="field">Link<input id="restricted-anime-url" type="url" inputmode="url" required maxlength="2048" autocomplete="off" placeholder="https://myanimelist.net/anime/genre/1/Action" value="${esc(restrictedAnime.sourceUrl)}"></label>
      <button class="btn" type="submit">Play</button></div><p class="mut">A public catalog API or a page with title data works too.</p></form></details>
      ${unlimitedCoverPicker()}</section>`;
}
const ANIME_MEDIA_TITLES={scene:'Popular anime',char:'Anime characters',song:'Openings',mix:'All types'};
/* Scene / All with an anime typed in: find it (our own scenery frames first, else AniList + Kitsu episode pictures) */
async function scenePickLoad(s){
  const n=normT(s),local=SCENE_SHOTS.find(x=>normT(x[0])===n);
  if(local)return {name:local[0],imgs:local[1]};
  const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query:'query($s:String){Media(search:$s,type:ANIME,isAdult:false,sort:[POPULARITY_DESC]){title{romaji english} bannerImage}}',variables:{s}}),signal:AbortSignal.timeout(12000),credentials:'omit'});
  const m=(await r.json())?.data?.Media;
  if(!m)throw new Error('No anime found with that name. Check the spelling, or leave the box empty.');
  const names=[m.title?.english,m.title?.romaji].filter(Boolean),loc=SCENE_SHOTS.find(x=>names.some(t=>normT(t)===normT(x[0])));
  return loc?{name:loc[0],imgs:loc[1]}:{name:String(names[0]).slice(0,80),romaji:m.title?.romaji||names[0],banner:allowedWebUrl(m.bannerImage,WEB_IMAGE_HOSTS)||''};
}
const SONG_MEDIA={audio:'Audio',video:'Video',both:'Both'};
const HIDE_STYLES={tiles:'Square tiles',zoom:'Zoom in',both:'Both'};
const pictureHide=(g)=>g.hide==='both'?((g.plan?g.plan.slice(0,g.n).filter(item=>!item||item==='char').length:g.n)%2?'tiles':'zoom'):g.hide;
/* [anime, [still images in assets/scenes/]]: frames taken from AnimeThemes opening videos and hand-checked: scenery only, no characters. */
const SCENE_SHOTS=[
  ["Attack on Titan",["shingekinokyojins4-88.webp", "shingekinokyojins4-462.webp"]],
  ["JUJUTSU KAISEN",["jujutsukaisen-190.webp"]],
  ["Death Note",["deathnote-360.webp"]],
  ["My Hero Academia",["bokunoheroacademia-292.webp"]],
  ["Hunter x Hunter (2011)",["hunterhunter2011-54.webp", "hunterhunter2011-156.webp"]],
  ["One-Punch Man",["onepunchman-190.webp", "onepunchman-428.webp"]],
  ["ONE PIECE",["onepiece-258.webp", "onepiece-496.webp", "onepiece-530.webp", "onepiece-700.webp"]],
  ["Fullmetal Alchemist",["fullmetalalchemistbrotherhood-598.webp"]],
  ["A Silent Voice",["koenokatachi-190.webp"]],
  ["Your Name.",["kiminonawa-462.webp", "kiminonawa-632.webp", "kiminonawa-666.webp", "kiminonawa-700.webp"]],
  ["Mob Psycho 100",["mobpsycho100-20.webp"]],
  ["The Promised Neverland",["yakusokunoneverland-156.webp", "yakusokunoneverland-530.webp"]],
  ["Assassination Classroom",["ansatsukyoushitsu-20.webp", "ansatsukyoushitsu-122.webp", "ansatsukyoushitsu-224.webp", "ansatsukyoushitsu-258.webp"]],
  ["ERASED",["bokudakegainaimachi-360.webp", "bokudakegainaimachi-598.webp", "bokudakegainaimachi-734.webp"]],
  ["Steins;Gate",["steinsgate-88.webp", "steinsgate-530.webp"]],
  ["HAIKYU!!",["haikyuu-20.webp", "haikyuu-156.webp"]],
  ["Rascal Does Not Dream of Bunny Girl Senpai",["aobuta-20.webp", "aobuta-666.webp"]],
  ["Dr. STONE",["drstone-88.webp"]],
  ["Vinland Saga",["vinlandsaga-88.webp", "vinlandsaga-462.webp", "vinlandsaga-632.webp"]],
  ["Violet Evergarden",["violetevergarden-326.webp", "violetevergarden-394.webp", "violetevergarden-666.webp", "violetevergarden-700.webp"]],
  ["Horimiya",["horimiya-734.webp"]],
  ["Toradora!",["toradora-326.webp"]],
  ["No Game, No Life",["nogamenolife-462.webp", "nogamenolife-666.webp"]],
  ["Noragami",["noragami-20.webp", "noragami-802.webp"]],
  ["The Seven Deadly Sins",["nanatsunotaizai-326.webp", "nanatsunotaizai-428.webp", "nanatsunotaizai-836.webp"]],
  ["KONOSUBA",["konosuba-20.webp", "konosuba-54.webp"]],
  ["Code Geass",["codegeass-20.webp", "codegeass-326.webp", "codegeass-802.webp"]],
  ["DARLING in the FRANXX",["darlinginthefranxx-700.webp"]]
];
function newGuessRun(mode){
  return {mode,mediaType:'scene',songMedia:'audio',hide:mode==='scene'?'tiles':'zoom',mediaCount:10,plan:null,difficulty:'normal',series:'',busy:false,msg:'',chars:[],round:null,n:0,score:0,title:'',request:0};
}
const guessRuns={scene:newGuessRun('scene'),char:newGuessRun('char')};
let guess=guessRuns.char;
const guessRoundCount=g=>g.plan?.length||(g.mode==='char'?Math.min(20,Math.max(1,Math.round(Number(g.mediaCount))||GUESS_ROUNDS)):GUESS_ROUNDS);
const guessRunning=g=>!!g.plan?.length||g.chars.length>0;
const guessRoundPoints=r=>(r.kind==='song'?SONG_PTS:GUESS_PTS)[r.zoom];
const guessBoard=g=>g.mode!=='scene'?'char':g.mediaType==='song'?'song':g.mediaType==='mix'?'coins':'anime';
function resetGuessRun(){
  guess.request++;
  stopSongPreview();
  Object.assign(guess,{plan:null,chars:[],round:null,n:0,score:0,done:false,busy:false,loading:false,msg:''});
}
const sceneLevel=g=>SCENE_LEVELS[g.difficulty]||SCENE_LEVELS.normal;
function guessBestKey(g,count=guessRoundCount(g)){
  if(g.mode!=='scene')return g.mode+':'+g.title+(g.hide==='zoom'?'':':'+g.hide)+(count!==10?':'+count+'q':'')+(g.difficulty&&g.difficulty!=='normal'?':'+g.difficulty:'');
  const type=g.mediaType;
  const base=type+':'+ANIME_MEDIA_TITLES[type];
  const difficulty=g.difficulty!=='normal'?':'+g.difficulty:'';
  const media=(type==='song'||type==='mix')&&g.songMedia!=='audio'?':'+g.songMedia:'';
  return base+difficulty+media+(g.hide!=='tiles'&&type!=='song'?':'+g.hide:'')+(count===10?'':':'+count);
}
function guessQualifiesForBoard(g){
  return g.mode==='scene'&&guessRoundCount(g)===10&&g.difficulty==='normal'&&(g.mediaType==='song'||g.mediaType==='scene'&&g.hide==='tiles');
}
const songClip=(g,zoom)=>sceneLevel(g).clip[zoom];
/* scene mode: popular anime. Scene = an episode screenshot from Kitsu (no AniList banner: those are character posters). Character = a main character's AniList picture. */
async function guessLoadScenes(){
  const query=`query{Page(perPage:60){media(type:ANIME,isAdult:false,sort:[POPULARITY_DESC]){id title{romaji english} characters(perPage:6,sort:[ROLE,FAVOURITES_DESC]){nodes{name{full} image{large}}}}}}`;
  const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query}),signal:AbortSignal.timeout(12000),credentials:'omit'});
  const list=(await r.json())?.data?.Page?.media||[],seen=new Set(),chars=[];
  for(const m of list){const name=String(m.title?.english||m.title?.romaji||'').trim().replace(/\s*(:\s.*|\s-[^-].*|\sthe movie.*|\s0$|season \d+.*|\d+(st|nd|rd|th) season.*|part \d+.*|(the )?final season.*)$/i,'').trim(); /* one entry per series: seasons would make two right answers */if(!name||seen.has(name))continue;seen.add(name);const people=(m.characters?.nodes||[]).map(c=>({who:String(c?.name?.full||'').slice(0,80),image:allowedWebUrl(c?.image?.large,WEB_IMAGE_HOSTS)})).filter(c=>c.who&&c.image&&!/default\.(jpg|png)/.test(c.image));chars.push({name:name.slice(0,80),romaji:m.title?.romaji||name,id:m.id,people})}
  if(chars.length<4)throw new Error('Could not load the anime list. Try again.');
  return {title:'Popular anime',chars};
}
async function kitsuScene(animeId,count=0){
  const offset=count>20?Math.floor(Math.random()*(count-19)):0;
  const r=await fetch(`https://kitsu.io/api/edge/anime/${encodeURIComponent(animeId)}/episodes?page%5Blimit%5D=20&page%5Boffset%5D=${offset}`,{headers:{Accept:'application/vnd.api+json'},signal:AbortSignal.timeout(10000),credentials:'omit'});
  const shots=((await r.json())?.data||[]).map(e=>allowedWebUrl(e?.attributes?.thumbnail?.original,WEB_IMAGE_HOSTS)).filter(Boolean);
  return shots.length?shots[Math.floor(Math.random()*shots.length)]:'';
}
async function sceneImage(c){
  try{
    const r=await fetch('https://kitsu.io/api/edge/anime?'+new URLSearchParams({'filter[text]':c.romaji,'page[limit]':'1'}),{headers:{Accept:'application/vnd.api+json'},signal:AbortSignal.timeout(10000),credentials:'omit'});
    const x=(await r.json())?.data?.[0];
    const shot=x&&await kitsuScene(x.id,+x.attributes?.episodeCount||0);if(shot)return shot;
  }catch{}
  return '';
}
async function guessLoad(series){
  const query=`query($s:String){a:Page(perPage:1){media(search:$s,isAdult:false,type:ANIME,sort:[POPULARITY_DESC]){...F}} m:Page(perPage:1){media(search:$s,isAdult:false,sort:[POPULARITY_DESC]){...F}}} fragment F on Media{title{romaji english} characters(perPage:40,sort:[ROLE,FAVOURITES_DESC]){edges{role node{name{full} image{large} favourites}}}}`;
  const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query,variables:{s:series}}),signal:AbortSignal.timeout(12000),credentials:'omit'});
  const d=(await r.json())?.data,m=d?.a?.media?.[0]||d?.m?.media?.[0]; /* anime shows first, then manga */
  if(!m)throw new Error('No anime or manga found with that name. Check the spelling and try again.');
  const seen=new Set(),chars=[];
  /* well-known characters only: every main character, plus supporting ones fans actually know (by favourites) */
  const edges=(m.characters?.edges||[]).filter(e=>e?.node);
  const topFav=Math.max(1,...edges.map(e=>e.node.favourites||0));
  const known=edges.filter(e=>e.role==='MAIN'||(e.node.favourites||0)>=Math.max(50,topFav*0.08)).sort((a,b)=>(b.node.favourites||0)-(a.node.favourites||0));
  for(const e of (known.length>=4?known:edges.slice().sort((a,b)=>(b.node.favourites||0)-(a.node.favourites||0))).slice(0,16)){
    const c=e.node,name=String(c?.name?.full||'').trim(),image=allowedWebUrl(c?.image?.large,WEB_IMAGE_HOSTS);
    if(!name||!image||/default\.(jpg|png)/.test(image)||seen.has(name))continue;
    seen.add(name);chars.push({name:name.slice(0,80),image});
  }
  if(chars.length<4)throw new Error('This series has too few characters with pictures. Try a bigger series.');
  return {title:m.title?.english||m.title?.romaji||series,chars};
}
function guessOpeningRound(track){
  const opts=track.opts.map(name=>({name}));
  return {kind:'song',track,ans:opts.find(option=>option.name===track.anime),opts,zoom:0,picked:null,clipSeed:Math.random()};
}
async function guessNewRound(g){
  const track=g.plan?.[g.n-1];
  if(track&&typeof track==='object'){g.round=guessOpeningRound(track);return}
  const charRound=track==='char',hasPeople=c=>!charRound||c.people?.length;
  /* the anime typed in: about 1 in 3 picture rounds show it; the other choices are still different anime */
  if(g.mode==='scene'&&!charRound&&g.pick&&g.n%3===1){
    const p=g.pick,req=g.request;let image='';
    if(p.imgs)image='assets/scenes/'+p.imgs[Math.floor(Math.random()*p.imgs.length)];
    else{g.round=null;g.loading=true;if(VIEW==='guess'&&guess===g)guessPage();for(let k=0;k<2&&!image;k++){image=await sceneImage({romaji:p.romaji});if(g.request!==req)return}image=image||p.banner;g.loading=false}
    if(image){
      const ans={name:p.name,image},others=[...new Set([...g.chars.map(c=>c.name),...SCENE_SHOTS.map(s=>s[0])])].filter(x=>normT(x)!==normT(p.name));
      g.round={kind:'scene',ans,opts:shuffle([ans,...shuffle(others).slice(0,3).map(x=>({name:x}))]),zoom:0,x:15+Math.random()*70,y:15+Math.random()*70,tiles:shuffle([...Array(SCENE_TILES).keys()]),part:'Which anime is this scene from?',picked:null};
      return;
    }
  }
  if(g.mode==='scene'&&!charRound&&SCENE_SHOTS.length){
    /* scenery frames picked by hand from opening videos (no characters), shown as a paused video frame */
    const used=Array.isArray(g.usedShots)?g.usedShots:(g.usedShots=[]);
    let pool=SCENE_SHOTS.filter(s=>!used.includes(s[0])&&s[0]!==g.pick?.name);if(!pool.length){used.length=0;pool=SCENE_SHOTS.filter(s=>s[0]!==g.pick?.name)}
    const [name,imgs]=pool[Math.floor(Math.random()*pool.length)];used.push(name);
    const others=[...new Set([...g.chars.map(c=>c.name),...SCENE_SHOTS.map(s=>s[0])])].filter(n=>n!==name);
    const ans={name,image:'assets/scenes/'+imgs[Math.floor(Math.random()*imgs.length)]};
    g.round={kind:'scene',ans,opts:shuffle([ans,...shuffle(others).slice(0,3).map(n=>({name:n}))]),zoom:0,x:15+Math.random()*70,y:15+Math.random()*70,tiles:shuffle([...Array(SCENE_TILES).keys()]),part:'Which anime is this scene from?',picked:null};
    return;
  }
  const used=g.used||(g.used=new Set()),chars=g.chars,request=g.request;
  let ans;
  for(let i=0;i<4;i++){
    let pool=chars.filter(c=>!used.has(c.name)&&hasPeople(c));if(!pool.length){used.clear();pool=chars.filter(hasPeople)}
    const c=pool[Math.floor(Math.random()*pool.length)];used.add(c.name);
    if(g.mode!=='scene'){ans=c;break}
    if(charRound){const p=c.people[Math.floor(Math.random()*c.people.length)];ans={name:p.who,image:p.image,anime:c.name};break}
    g.round=null;g.loading=true;if(VIEW==='guess'&&guess===g)guessPage();
    const image=await sceneImage(c);
    if(g.request!==request)return;
    if(image){ans={...c,image};break}
  }
  g.loading=false;
  if(!ans){g.msg='Could not load a scene. Try again.';g.chars=[];g.plan=null;return}
  if(g.mode==='scene'){const R=(a,b)=>a+Math.random()*(b-a);const others=charRound?[...new Set(g.chars.flatMap(c=>(c.people||[]).map(p=>p.who)))].filter(n=>n!==ans.name).map(name=>({name})):g.chars.filter(c=>c.name!==ans.name);
    g.round={kind:charRound?'char':'scene',ans,opts:shuffle([ans,...shuffle(others).slice(0,3)]),zoom:0,x:R(15,85),y:R(15,85),tiles:shuffle([...Array(SCENE_TILES).keys()]),part:'Which anime is this scene from?',picked:null};if(charRound){const [part,x,y]=guessCharPart();Object.assign(g.round,{part,x,y})}return}
  const opts=shuffle([ans,...shuffle(g.chars.filter(c=>c.name!==ans.name)).slice(0,3)]);
  /* zoom on one part of the picture; AniList pictures are mostly upper body, so the areas are approximate */
  const [part,x,y]=guessCharPart();
  g.round={ans,opts,zoom:0,x,y,part,tiles:shuffle([...Array(SCENE_TILES).keys()]),picked:null};
}
/* zoom on one part of a character picture (same as the Character tab) */
function guessCharPart(){
  const R=(a,b)=>a+Math.random()*(b-a);
  const parts=[['Hair',()=>[R(25,75),R(2,16)]],['Eyes',()=>[R(35,65),R(22,34)]],['Outfit',()=>[R(25,75),R(62,92)]],['Arm or hand',()=>[Math.random()<.5?R(2,18):R(82,98),R(55,90)]],['Accessory or weapon',()=>[Math.random()<.5?R(5,25):R(75,95),R(20,60)]]];
  const [part,pos]=parts[Math.floor(Math.random()*parts.length)];
  return [part,...pos()];
}
const aqSeriesHint=(t,ser)=>t==='char'?(ser?'Characters from this anime only.':'Characters from many popular anime.'):t==='song'?(ser?'About 1 in 3 openings from this anime.':'Openings from many popular anime.'):ser?'About 1 in 3 questions from this anime.':'Many popular anime.';
const GUESS_TIMER_KEY='amlq-anime-round-seconds';
const GUESS_TIMER_CHOICES=[0,15,30,45,60];
const guessTimerSetting=()=>{const value=ls.get(GUESS_TIMER_KEY,30);return GUESS_TIMER_CHOICES.includes(value)?value:30};
let guessClock=null,guessClockAt=0;
function pauseGuessClock(){
  if(!guessClockAt)return;
  guessClock.remaining=Math.max(0,guessClock.remaining-(performance.now()-guessClockAt));
  guessClockAt=0;
}
function paintGuessClock(){
  const meter=document.getElementById('guess-clock'),round=guess.round;
  if(VIEW!=='guess'||document.hidden||!meter||round?.picked!=null){pauseGuessClock();return}
  if(!round?.clockReady)return;
  if(guessClock!==round){pauseGuessClock();guessClock=round}
  const now=performance.now();
  if(guessClockAt)round.remaining=Math.max(0,round.remaining-(now-guessClockAt));
  guessClockAt=now;
  const seconds=Math.ceil(round.remaining/1000);
  const label=meter.querySelector('b'),text=seconds+' s';
  if(label.textContent!==text)label.textContent=text;
  meter.classList.toggle('low',seconds<=5);
  meter.querySelector('progress').value=round.remaining/1000;
  if(!seconds)finishGuessAnswer(-1);
}
function mountGuessClock(g,round){
  if(!g.seconds||!round||round.picked!=null)return;
  round.remaining??=g.seconds*1000;
  if(round.clockReady){paintGuessClock();return}
  if(round.clockLoading)return;
  round.clockLoading=true;
  const media=round.kind==='song'?songAudio():new Image();
  const ready=()=>{
    round.clockReady=true;
    if(guess===g&&g.round===round)paintGuessClock();
  };
  if(!media||media.readyState>=2){ready();return}
  const fallback=setTimeout(ready,6000);
  const finish=()=>{clearTimeout(fallback);ready()};
  media.addEventListener(round.kind==='song'?'loadeddata':'load',finish,{once:true});
  media.addEventListener('error',finish,{once:true});
  if(round.kind!=='song')media.src=round.ans.image;
}
tickWhile(paintGuessClock,125,()=>VIEW==='guess'&&guess.round&&guess.round.picked==null,()=>pauseGuessClock());
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGuessClock();else paintGuessClock()});
function finishGuessAnswer(picked){
  const r=guess.round;
  if(!r||r.picked!=null)return;
  pauseGuessClock();stopSongPreview();r.picked=picked;
  const correct=r.opts[picked]===r.ans;
  recordAnimeAnswer(correct);
  if(correct)guess.score+=guessRoundPoints(r);
  if(picked<0)guess.focus=true;
  guessPage();songPlay();
}
function guessPage(){
  VIEW='guess';
  const g=guess,r=g.round,best=lsr(GUESS_BEST,{});
  let body;
  const active=guessRunning(g),total=guessRoundCount(g);
  if(g.loading||(active&&!r)){
    body=`<section class="zone"><p class="mut" role="status">Loading the next question…</p></section>`;
  }else if(!active&&g.mode==='scene'&&aqClueOn()){
    body=aqCluePage(g.busy?'disabled':'');
  }else if(!active&&g.mode==='scene'){
    const level=sceneLevel(g),hi=best[guessBestKey(g,Number(g.mediaCount))];
    const t=g.mediaType,aud=t==='song'||t==='mix',pic=t!=='song',ser=guessRuns.char.series.trim(),dis=g.busy?'disabled':'';
    const row=(id,act,items,cur)=>`<div class="aq-levels" role="group" aria-labelledby="${id}">${items.map(([key,label])=>`<button class="chip${key===cur?' on':''}" aria-pressed="${key===cur}" data-a="${act}" data-v="${key}" ${dis}>${label}</button>`).join('')}</div>`;
    const hint=aqSeriesHint(t,ser);
    const optSum=[aud?(g.songMedia==='both'?'Audio + video':SONG_MEDIA[g.songMedia]):'',pic?(g.hide==='both'?'Tiles + zoom':HIDE_STYLES[g.hide]):''].filter(Boolean).join(' · ');
    /* "All" keeps the extra options folded away; one type shows them open. Opening or closing it is remembered until the type changes. */
    const moreOpen=g.moreOpen??(!NEW_DESIGN&&t!=='mix');
    const secs=guessTimerSetting(),optAll=[g.mediaCount+' questions',level.label,secs?secs+' s each':'No timer',optSum].filter(Boolean).join(' · ');
    body=`<section class="zone aq-start"><div class="aq-head"><h3>New game</h3><div class="aq-series"><input id="guess-series" type="text" maxlength="80" value="${esc(guessRuns.char.series)}" placeholder="Anime (optional), e.g. Dagashi Kashi" aria-label="Anime or manga (optional)" aria-describedby="aq-series-hint" ${dis}><p class="mut aq-hint" id="aq-series-hint">${hint}</p></div></div>
      ${aqTypes(t,dis)}
      ${NEW_DESIGN?`<details class="aq-more aq-opts" id="aq-more" ${moreOpen?'open':''}><summary><b>Options</b><span class="mut">${optAll}</span></summary>`:''}
      <div class="aq-group aq-row2"><label class="field">Questions<input id="guess-count" type="number" min="${t==='mix'?3:1}" max="20" step="1" inputmode="numeric" required value="${esc(g.mediaCount)}" ${dis}></label>
      <div><div class="lbl" id="aq-level-label">Difficulty</div>${row('aq-level-label','guess-level',Object.entries(SCENE_LEVELS).map(([k,i])=>[k,i.label]),g.difficulty)}</div></div>
      <div class="aq-group"><div class="lbl" id="aq-timer-label">Time per question</div>${row('aq-timer-label','guess-timer',GUESS_TIMER_CHOICES.map(seconds=>[seconds,seconds?seconds+' s':'Off']),guessTimerSetting())}</div>
      ${NEW_DESIGN?'':`<details class="aq-more" id="aq-more" ${moreOpen?'open':''}><summary>⚙ More options <span class="mut" style="font-weight:500">· ${optSum}</span></summary>`}
      ${aud?`<div class="lbl" id="aq-songmedia-label">Opening as</div>${row('aq-songmedia-label','guess-songmedia',Object.entries(SONG_MEDIA),g.songMedia)}`:''}
      ${pic?guessHideChips(g):''}</details>
      <p class="mut" aria-live="polite">${[g.mediaType==='song'?'':g.hide==='both'?'square tiles and zoom vary by picture':g.hide==='zoom'?'pictures start zoomed in '+level.zoom[0]+'×':level.tiles[0]+' of '+SCENE_TILES+' tiles shown at the start',g.mediaType==='song'||g.mediaType==='mix'?'first clip '+level.clip[0]+' s':''].filter(Boolean).join(' · ').replace(/^./,c=>c.toUpperCase())}.</p>
      ${hi!=null?`<p class="mut">Best: ${hi} points.</p>`:''}
      <button class="btn" data-a="guess-start" ${g.busy?'disabled':''}>${g.busy?'Loading…':'Start'}</button>
      <p class="mut" role="status">${esc(g.msg)}</p>
      <details><summary>How scoring works</summary><p class="mut">Each correct answer starts at 100 points. Revealing more of the scene or hearing a longer opening clip reduces the points. Each mode and question count has a separate best score. Ten-question Normal Scene and Opening games count toward their leaderboards.</p></details>
    </section>`;
  }else if(!active&&g.busy){
    body=`<section class="zone"><p class="mut" role="status">Loading characters from ${esc(g.series)}…</p></section>`;
  }else if(!active){
    /* the old Character tab setup now lives in Scene & Opening → Character (an error from loading the anime is shown there) */
    const m=g.msg;g.msg='';guess=guessRuns.scene;if(!guessRunning(guess)&&!guess.busy){guess.mediaType='char';if(m)guess.msg=m}return guessPage();
  }else if(!active){
    body=`<section class="zone"><h3 style="margin-bottom:8px">How to play</h3><ol class="how">
      <li>Type an anime or manga you know, then press <b>Start</b>.</li>
      ${g.hide==='both'?'<li>Picture rounds alternate between square tiles and zoom.</li><li>Use a hint to reveal more for fewer points.</li>':g.hide==='tiles'?'<li>You see a character picture <b>hidden behind square tiles</b>.</li><li>Pick their name from 4 choices. <b>Reveal more</b> tiles if stuck, for fewer points.</li>':'<li>You see a <b>zoomed-in part</b> of a character (hair, eyes, outfit…).</li><li>Pick their name from 4 choices. <b>Zoom out</b> if stuck, for fewer points.</li>'}</ol>
    ${guessHideChips(g)}
    <label class="field">Anime or manga<input id="guess-series" type="text" maxlength="80" value="${esc(g.series)}" placeholder="Example: Dagashi Kashi"></label>
    <button class="btn" data-a="guess-start" ${g.busy?'disabled':''}>${g.busy?'Loading…':'Start'}</button>
    <p class="mut" role="status">${esc(g.msg)}</p>
    ${(()=>{const tops=Object.entries(best).filter(([k])=>k.startsWith('char:')).sort((a,b)=>b[1]-a[1]).slice(0,5);return tops.length?`<p class="lbl">Your best</p><ul class="mut" style="margin:0">${tops.map(([k,v])=>`<li>${esc(k.slice(5))}: ${v} points</li>`).join('')}</ul>`:''})()}</section>`;
  }else if(g.n>=total&&r?.picked!=null&&g.done){
    const hi=Math.max(best[guessBestKey(g)]||0,g.score),scene=g.mode==='scene';
    body=`<section class="zone aq-result"><h3>${esc(g.title)}${scene?' · '+sceneLevel(g).label:''}</h3><p class="aq-score">${g.score.toLocaleString()} points</p>
    <p>${g.earned?`<span class="coin-tag">+${g.earned} 🪙</span> `:''}<span class="mut">Best: ${hi.toLocaleString()} · Total ${coins().toLocaleString()} coins</span></p>
    <div class="aq-result-actions"><button class="btn" data-a="guess-again">Play again</button><button class="btn alt" data-a="guess-new">Quiz settings</button>
    ${guessQualifiesForBoard(g)&&!signedOutVisitor()?`<button class="btn alt aq-share" data-a="leaderboard" data-v="${guessBoard(g)}">Share on leaderboard</button>`:''}</div></section>`;
  }else{
    const opening=r.kind==='song',isChar=r.kind==='char',scene=g.mode==='scene'&&!opening&&!isChar,points=guessRoundPoints(r),right=r.picked!=null&&r.opts[r.picked]===r.ans;
    /* picture rounds are hidden by square tiles or by zooming in, as picked on the setup page */
    const tiles=!opening&&pictureHide(g)==='tiles'&&Array.isArray(r.tiles);
    const prompt=opening?'Which anime is this song from?':scene?r.part:tiles?(g.mode==='scene'?'Who is this character?':'Who is this?'):'Guess from: '+(r.part||'Hair');
    const z=r.picked!=null||tiles?1:sceneLevel(g).zoom[r.zoom];
    const media=opening?guessSongClue(r):`<div class="guess-pic${scene?' scene':''}" role="img" aria-label="${tiles?'Picture partly hidden by tiles':scene?'Zoomed-in anime scene':'Zoomed-in picture of a character'}" style="background-image:url('${esc(r.ans.image)}');background-repeat:no-repeat;background-size:${scene&&z===1?'cover':z*100+'% auto'};background-position:${z===1?(scene?'50% 50%':'50% 20%'):r.x+'% '+r.y+'%'}">${tiles?sceneTileClue(r,g):''}</div>`;
    const hint=opening?`<button class="chip" data-a="guess-zoom">Longer clip: ${songClip(g,r.zoom+1)} s (−${points-SONG_PTS[r.zoom+1]})</button>`:guessImageHint(r,tiles);
    const quit=`<button class="chip" data-a="guess-quit">✕ Quit${NEW_DESIGN?'':' game'}</button>`,next=r.picked!=null?`<button class="btn" data-a="guess-next">${g.n>=total?'See score':'Next'}</button>`:'';
    body=`<section class="zone aq-round">${NEW_DESIGN?`<div class="aq-now"><span class="mut">Round ${g.n} of ${total}${g.mode==='scene'?' · '+sceneLevel(g).label:''}</span><b>${g.score} points</b>${quit}</div><h3 class="aq-ask">${esc(prompt)}</h3>`:`<div class="row" style="justify-content:space-between"><span class="mut">${esc(g.title)} · Round ${g.n} of ${total}${g.mode==='scene'?' · '+sceneLevel(g).label:''} · <b>${esc(prompt)}</b></span><b>${g.score} points</b></div>`}
    ${g.seconds&&r.picked==null?`<div class="guess-clock" id="guess-clock"><progress aria-label="Round time remaining" max="${g.seconds}" value="${(r.remaining??g.seconds*1000)/1000}"></progress><b role="timer" aria-label="Time remaining">${Math.ceil((r.remaining??g.seconds*1000)/1000)} s</b></div>`:''}
    ${media}
    ${NEW_DESIGN?'<div class="aq-say">':`<div class="aq-quit">${quit}</div>`}
    ${r.picked==null?`<p class="mut">Worth ${points} points${r.zoom<GUESS_ZOOM.length-1?' · '+hint:''}</p>`:
      `<p style="color:var(${right?'--ok':'--no'})" role="status"><b>${right?`Correct! +${points}`:`${r.picked===-1?"Time’s up. ":""}It was ${esc(r.ans.name)}`}</b>${isChar&&r.ans.anime?` <span class="mut">(${esc(r.ans.anime)})</span>`:''}</p>`}${NEW_DESIGN?next+'</div>':''}
    <div class="guess-opts">${r.opts.map((o,i)=>`<button class="opt${r.picked!=null&&o===r.ans?' ok':''}${r.picked===i&&o!==r.ans?' no':''}" data-a="guess-pick" data-v="${i}" ${r.picked!=null?'disabled':''}>${esc(o.name)}</button>`).join('')}</div>
    ${NEW_DESIGN?'':next}
    <p class="mut" id="guess-keys" style="font-size:12px;margin:8px 0 0">Keys: 1–4 pick · Z ${opening?'longer clip':tiles?'reveal more':'zoom out'} · N next</p>
    <p class="mut" style="font-size:12px;margin-top:10px">${opening?(r.track.video?'Opening videos from <a href="https://animethemes.moe" target="_blank" rel="noopener noreferrer">AnimeThemes</a>':(r.track.src==='at'?'Opening audio from <a href="https://animethemes.moe" target="_blank" rel="noopener noreferrer">AnimeThemes</a>':'30-second previews from Apple Music (iTunes Search API).')):isChar?'Pictures from <a href="https://anilist.co" target="_blank" rel="noopener noreferrer">AniList</a>':scene?(/^scenes\//.test(r.ans.image||'')?'Scenery from opening videos on <a href="https://animethemes.moe" target="_blank" rel="noopener noreferrer">AnimeThemes</a>':'Episode scenes from <a href="https://kitsu.app" target="_blank" rel="noopener noreferrer">Kitsu</a>'):'Pictures from <a href="https://anilist.co" target="_blank" rel="noopener noreferrer">AniList</a>'}</p></section>`;
  }
  app.innerHTML=`<div class="dashboard-head"><div class="row" style="align-items:center;gap:12px;flex-wrap:nowrap"><button class="backbtn" data-a="games" title="Back to Games" aria-label="Back to Games"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>🎌 Anime Quiz</h2></div></div>${NEW_DESIGN&&active&&!(g.n>=total&&g.done)?'':webTabs(g.mode)}${body}`;
  if(app.querySelector('.uq-cover-picker'))unlimitedCoverFeedback();
  /* keep keyboard focus in the game: Next after answering, else the first choice */
  if(g.focus){g.focus=false;(app.querySelector('[data-a="guess-next"]')||app.querySelector('[data-a="guess-pick"]')||app.querySelector('[data-a="guess-again"]'))?.focus({preventScroll:true})}
  if(r&&r.picked==null&&active)app.querySelector('.guess-opts')?.setAttribute('aria-describedby','guess-keys');
  mountGuessClock(g,r);
}
function guessHideChips(g){
  return `<div class="lbl" id="aq-hide-label">Hide the picture with</div>
      <div class="aq-levels" role="group" aria-labelledby="aq-hide-label">${Object.entries(HIDE_STYLES).map(([key,label])=>`<button class="chip${key===g.hide?' on':''}" aria-pressed="${key===g.hide}" data-a="guess-hide" data-v="${key}" ${g.busy?'disabled':''}>${label}</button>`).join('')}</div>`;
}
function sceneTileClue(round,g){
  const open=new Set(round.picked!=null?round.tiles:round.tiles.slice(0,sceneLevel(g).tiles[round.zoom]));
  return `<div class="scene-covers" aria-hidden="true">${Array.from({length:SCENE_TILES},(_,i)=>`<i class="${open.has(i)?'open':''}"></i>`).join('')}</div>`;
}
function guessImageHint(round,scene){
  const cost=revealCost(round),free=revealFree(),poor=!free&&coins()<cost;
  return `<button class="chip" data-a="guess-zoom" ${poor?'disabled title="Not enough coins"':''}>${scene?'Reveal more':'Zoom out'} (${free?'free · admin':'−'+cost+' 🪙'})</button>${poor?` <span class="mut" style="font-size:12px">Need ${cost} 🪙 (you have ${coins()})</span>`:''}`;
}
function guessSongClue(round){
  const p=round.track,r=round,lim=r.picked!=null?30:songClip(guess,r.zoom);
  if(p.video)return `<div class="song-video"><video id="song-audio" src="${esc(p.video)}" preload="auto" playsinline></video><div class="song-box"><button class="song-play" data-a="guess-play-clip" aria-label="Play the clip again">▶</button><div><b id="song-time">0 / ${lim} s</b><p class="mut" style="margin:2px 0 0;font-size:13px">${r.picked!=null&&p.song?`“${esc(p.song)}”`:'Tap ▶ to play again'}</p></div></div></div>`;
  return `<div class="song-box"><button class="song-play" data-a="guess-play-clip" aria-label="Play the clip again">▶</button><div><b id="song-time">0 / ${lim} s</b><p class="mut" style="margin:2px 0 0;font-size:13px">${r.picked!=null?`“${esc(p.song)}”${p.artist?' by '+esc(p.artist):''}${p.link?` · <a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">Apple Music ↗</a>`:''}`:'Tap ▶ to play again'}</p></div></div><audio id="song-audio" src="${esc(p.audio)}" preload="auto"></audio>`;
}
app.addEventListener('toggle',e=>{if(e.target.id==='aq-more'&&VIEW==='guess'){guess.moreOpen=e.target.open;aqOptText()}},true);
/* the closed Options line always says what is chosen now */
function aqOptText(){const s=document.querySelector('.aq-opts>summary .mut'),t=guessTimerSetting();if(s)s.textContent=s.textContent.replace(/^\S+/,guess.mediaCount).replace(/\d+ s each|No timer/,t?t+' s each':'No timer')}
/* a wrong number inside closed Options has to be seen */
const aqCountOk=c=>{const d=c.closest('details');if(d&&!c.checkValidity())d.open=true;return c.reportValidity()};
app.addEventListener('input',event=>{
  if(event.target.id==='guess-count')guessRuns.scene.mediaCount=event.target.value;
  else if(event.target.id==='guess-series'){guessRuns.char.series=event.target.value;const h=document.getElementById('aq-series-hint'),s=event.target.value.trim(),t=guess.mediaType;if(h)h.textContent=aqSeriesHint(t,s)}
});
/* Keys: 1–4 pick, Z for a longer clue, N next. Enter starts from a setup input. */
document.addEventListener('keydown',e=>{
  if(VIEW!=='guess'||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.target.id==='guess-series'||e.target.id==='guess-count'){if(e.key==='Enter'){e.preventDefault();guessStart()}return}
  if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
  const r=guess.round;if(!r)return;
  if(r.picked==null&&/^[1-4]$/.test(e.key)){const b=app.querySelector(`[data-a="guess-pick"][data-v="${+e.key-1}"]`);if(b){e.preventDefault();guess.focus=true;guessAction('guess-pick',b)}}
  else if(r.picked==null&&(e.key==='z'||e.key==='Z')){e.preventDefault();guess.focus=true;guessAction('guess-zoom')}
  else if(r.picked!=null&&(e.key==='n'||e.key==='N')){e.preventDefault();guess.focus=true;guessAction('guess-next')}
});
async function makeAnimeMediaPlan(count,type,songMedia='audio',pickName=''){
  const songCount=type==='song'?count:type==='mix'?Math.max(1,Math.floor(count/3)):0;
  const charCount=type==='char'?count:type==='mix'?Math.floor((count-songCount)/2):0;
  const sceneCount=count-songCount-charCount,video=songMedia==='video',mixed=songMedia==='both';
  /* audio: AnimeThemes opening audio (many more anime) where the browser plays .ogg, topped up with Apple Music previews */
  const ogg=!video&&!!document.createElement('audio').canPlayType('audio/ogg; codecs="opus"');
  const scenes=sceneCount||charCount||(songCount&&(video||mixed||ogg))?await guessLoadScenes():{chars:[]};
  let songs=[];
  if(songCount&&video)songs=await videoPick(songCount,scenes.chars);
  else if(songCount){
    const videoTarget=mixed?(songCount===1?Math.round(Math.random()):Math.floor(songCount/2)):0;
    const videos=mixed?await videoPick(songCount,scenes.chars).catch(()=>[]):[];
    const want=ogg?Math.ceil(songCount*2/3):0;
    const [themes,apple]=await Promise.all([want?videoPick(want,scenes.chars,'audio').catch(()=>[]):[],songPick(songCount).catch(()=>[])]);
    songs=[...themes,...apple.filter(a=>!themes.some(t=>normT(t.anime).startsWith(normT(a.anime).split(' ')[0])))].slice(0,songCount);
    if(songs.length<songCount&&ogg)songs=[...songs,...(await videoPick(songCount,scenes.chars,'audio').catch(()=>[])).filter(t=>!songs.some(s=>s.anime===t.anime))].slice(0,songCount);
    if(mixed){
      const audio=songs,chosen=videos.slice(0,videoTarget);
      songs=[...chosen,...audio.slice(0,songCount-chosen.length)];
      songs.push(...videos.slice(chosen.length,songCount-audio.length));
    }
    songs=shuffle(songs);
  }
  /* the anime typed in: about 1 in 3 opening clips come from it (needs AnimeThemes: video, or audio where .ogg plays) */
  if(pickName&&songCount&&(video||mixed||ogg)){
    const pickedKind=video||mixed&&(!ogg||songs.some(s=>s.video))?'video':'audio';
    const mine=await animeOpsFor(pickName,Math.max(1,Math.round(songCount/3)),pickedKind,scenes.chars.map(c=>c.name)).catch(e=>{if(type==='song')throw e;return []});
    if(type==='song'&&!mine.length)throw new Error('No opening clips found for that anime. Check the spelling, or leave the box empty.');
    if(mine.length){
      const other=songs.filter(x=>normT(x.anime)!==normT(mine[0].anime));
      if(mixed)other.sort((a,b)=>Number(!!a.video===!!mine[0].video)-Number(!!b.video===!!mine[0].video));
      songs=shuffle([...mine,...other].slice(0,songCount));
    }
  }
  if(songs.length<songCount)throw new Error(`Found ${songs.length} playable opening clips. Choose fewer questions or try Scene.`);
  if((sceneCount||charCount)&&scenes.chars.length<4)throw new Error('Could not load the anime list. Try again.');
  return {chars:scenes.chars,plan:shuffle([...Array(sceneCount).fill(null),...Array(charCount).fill('char'),...songs]),title:ANIME_MEDIA_TITLES[type]};
}
/* openings of one anime (typed by the player): AniList finds it, AnimeThemes gives its OP clips */
async function animeOpsFor(name,n,kind,others){
  const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query:'query($s:String){Media(search:$s,type:ANIME,isAdult:false,sort:[POPULARITY_DESC]){id title{romaji english}}}',variables:{s:name}}),signal:AbortSignal.timeout(12000),credentials:'omit'});
  const m=(await r.json())?.data?.Media;
  if(!m)throw new Error('No anime found with that name. Check the spelling, or leave the box empty.');
  const title=String(m.title?.english||m.title?.romaji||name).slice(0,80);
  const q='{a:findAnimeByExternalSite(site:ANILIST,id:'+Number(m.id)+'){animethemes{type song{title{romaji}} animethemeentries{nsfw spoiler videos{nodes{link basename audio{link}}}}}}}';
  const d=(await (await fetch('https://graphql.animethemes.moe/',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query:q}),signal:AbortSignal.timeout(15000),credentials:'omit'})).json())?.data||{};
  const pool=[...new Set(others)].filter(x=>normT(x)!==normT(title)&&normT(x)!==normT(m.title?.romaji||''));
  const out=[];
  for(const op of shuffle((d.a?.[0]?.animethemes||[]).filter(t=>t.type==='OP'))){
    if(out.length>=n)break;
    const vids=(op.animethemeentries||[]).filter(e=>!e.nsfw&&!e.spoiler).flatMap(e=>e.videos?.nodes||[]).filter(v=>/^https:\/\/v\.animethemes\.moe\/[\w.-]+\.webm$/.test(v.link||''));
    const v=vids.find(x=>/-NC/.test(x.basename||''))||vids[0];if(!v)continue;
    const media=kind==='audio'?(/^https:\/\/a\.animethemes\.moe\/[\w.-]+\.ogg$/.test(v.audio?.link||'')?{audio:v.audio.link,src:'at'}:null):{video:v.link};if(!media)continue;
    out.push({anime:title,song:String(op.song?.title?.romaji||'').slice(0,120),artist:'',...media,opts:shuffle([title,...shuffle(pool).slice(0,3)])});
  }
  return out;
}
/* opening videos: AnimeThemes GraphQL, looked up by AniList id. Prefers creditless (NC) cuts so on-screen credits do not give the title away. */
async function videoPick(n,list,kind='video'){
  const pool=shuffle(list.filter(c=>c.id)).slice(0,n+8);
  if(!pool.length)return [];
  const q='{'+pool.map((c,i)=>'a'+i+':findAnimeByExternalSite(site:ANILIST,id:'+Number(c.id)+'){animethemes{type song{title{romaji}} animethemeentries{nsfw spoiler videos{nodes{link basename audio{link}}}}}}').join(' ')+'}';
  const r=await fetch('https://graphql.animethemes.moe/',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query:q}),signal:AbortSignal.timeout(15000),credentials:'omit'});
  const data=(await r.json())?.data||{},out=[],names=list.map(c=>c.name);
  pool.forEach((c,i)=>{
    if(out.length>=n)return;
    const ops=(data['a'+i]?.[0]?.animethemes||[]).filter(t=>t.type==='OP');
    const op=ops[Math.floor(Math.random()*ops.length)];if(!op)return;
    const vids=(op.animethemeentries||[]).filter(e=>!e.nsfw&&!e.spoiler).flatMap(e=>e.videos?.nodes||[]).filter(v=>/^https:\/\/v\.animethemes\.moe\/[\w.-]+\.webm$/.test(v.link||''));
    const v=vids.find(x=>/-NC/.test(x.basename||''))||vids[0];if(!v)return;
    const media=kind==='audio'?(/^https:\/\/a\.animethemes\.moe\/[\w.-]+\.ogg$/.test(v.audio?.link||'')?{audio:v.audio.link,src:'at'}:null):{video:v.link};if(!media)return;
    out.push({anime:c.name,song:String(op.song?.title?.romaji||'').slice(0,120),artist:'',...media,opts:shuffle([c.name,...shuffle(names.filter(a=>a!==c.name)).slice(0,3)])});
  });
  return out;
}
async function guessStart(){
  const g=guess;
  if(g.busy||guessRunning(g))return;
  /* Scene & Opening → Character with an anime typed in: play that anime's cast (the old Character tab game) */
  if(g.mode==='scene'&&g.mediaType==='char'){const v=document.getElementById('guess-series')?.value.trim()||'';if(v){const c=guessRuns.char;if(c.busy||guessRunning(c))return;c.series=v;c.hide=g.hide;c.difficulty=g.difficulty;const cnt=document.getElementById('guess-count');if(cnt&&!aqCountOk(cnt))return;c.mediaCount=cnt?cnt.value:g.mediaCount;c.msg='';guess=c;return guessStart()}}
  const input=document.getElementById('guess-series'),countInput=document.getElementById('guess-count');
  if(input)g.series=input.value.trim();
  if(g.mode==='char'&&!g.series){g.msg='Type an anime or manga first.';guessPage();return}
  if(countInput&&!aqCountOk(countInput))return;
  const count=Number(g.mediaCount),request=++g.request;
  g.seconds=guessTimerSetting();
  /* Scene or All with an anime typed in: some picture rounds come from it */
  const pickName=g.mode==='scene'&&g.mediaType!=='char'?guessRuns.char.series.trim():'';
  g.busy=true;g.msg='';guessPage();
  try{
    g.pick=pickName&&g.mediaType!=='song'?await scenePickLoad(pickName):null;
    if(g.request!==request)return;
    const d=g.mode==='scene'?await makeAnimeMediaPlan(count,g.mediaType,g.songMedia,pickName):await guessLoad(g.series);
    if(g.request!==request)return;
    Object.assign(g,{chars:d.chars,title:d.title,plan:d.plan||null,n:1,score:0,used:new Set(),done:false,round:null});
    await guessNewRound(g);
  }catch(e){
    if(g.request===request){
      const msg=/fetch|network|timed? ?out|abort/i.test(e?.message||e?.name||'')?'Could not reach an anime source. Check your internet and try again.':e.message||'Could not load the quiz.';
      Object.assign(g,{plan:null,chars:[],round:null,loading:false,msg});
    }
  }finally{
    if(g.request===request){
      g.busy=false;
      if(VIEW==='guess'&&guess===g){guessPage();songPlay()}
    }
  }
}
async function nextGuessRound(g=guess){
  if(guess===g)stopSongPreview();
  const request=g.request;
  await guessNewRound(g);
  if(VIEW==='guess'&&guess===g&&g.request===request){g.focus=true;guessPage();songPlay()}
}
function resumeGuessPage(){
  const g=guess;
  guessPage();
  if(!g.round&&guessRunning(g)&&g.n>0&&!g.loading&&!g.busy)nextGuessRound(g);
}
function openGuessMode(mode,setupType){
  stopSongPreview();
  guess=guessRuns[mode];
  if(setupType&&!guessRunning(guess)&&!guess.busy){guess.mediaType=setupType;AQ_CLUE=false}
  resumeGuessPage();window.scrollTo(0,0);
}
function guessAction(a,b){
  const r=guess.round;
  if(a==='guess'){guessPage();window.scrollTo(0,0)}
  else if(a==='guess-quit'){const quit=()=>{resetGuessRun();guessPage();window.scrollTo(0,0)};if(guess.score)showModal('Quit this game?','Your points so far will not count.','Quit',quit,true,null,'Keep playing');else quit()}
  else if(a==='guess-mode')openGuessMode(b.dataset.v==='char'&&guessRunning(guessRuns.char)?'char':'scene',b.dataset.v==='char'?'char':undefined);
  else if(a==='guess-media'&&b.dataset.v==='clue'&&!guess.busy&&!guessRunning(guess)&&aqClueOk()){
    stopSongPreview();AQ_CLUE=true;restrictedAnime.error='';guessPage();app.querySelector('[data-a="guess-media"][aria-pressed="true"]')?.focus({preventScroll:true});
  }
  else if(a==='guess-media'&&!guess.busy&&!guessRunning(guess)&&Object.hasOwn(ANIME_MEDIA_MODES,b.dataset.v)){
    AQ_CLUE=false;
    guess.mediaType=b.dataset.v;guess.msg='';if(!NEW_DESIGN)guess.moreOpen=null;
    if(guess.mediaType==='mix'&&Number(guess.mediaCount)<3)guess.mediaCount=3;
    guessPage();app.querySelector('[data-a="guess-media"][aria-pressed="true"]')?.focus({preventScroll:true});
  }
  else if(a==='guess-hide'&&!guess.busy&&!guessRunning(guess)&&Object.hasOwn(HIDE_STYLES,b.dataset.v)){
    guess.hide=b.dataset.v;guessPage();
    app.querySelector('[data-a="guess-hide"][aria-pressed="true"]')?.focus({preventScroll:true});
  }
  else if(a==='guess-songmedia'&&guess.mode==='scene'&&!guess.busy&&!guessRunning(guess)&&Object.hasOwn(SONG_MEDIA,b.dataset.v)){
    guess.songMedia=b.dataset.v;guessPage();
    app.querySelector('[data-a="guess-songmedia"][aria-pressed="true"]')?.focus({preventScroll:true});
  }
  else if(a==='guess-level'&&guess.mode==='scene'&&!guess.busy&&!guessRunning(guess)&&Object.hasOwn(SCENE_LEVELS,b.dataset.v)){
    guess.difficulty=b.dataset.v;guessPage();
    app.querySelector('[data-a="guess-level"][aria-pressed="true"]')?.focus({preventScroll:true});
  }
  else if(a==='guess-timer'&&!guess.busy&&!guessRunning(guess)){
    const value=Number(b.dataset.v);
    if(!GUESS_TIMER_CHOICES.includes(value))return;
    ls.set(GUESS_TIMER_KEY,value);
    for(const chip of b.parentElement.querySelectorAll('button')){
      chip.classList.toggle('on',chip===b);chip.setAttribute('aria-pressed',chip===b);
    }
    aqOptText();
  }
  else if(a==='guess-start')guessStart();
  else if(a==='guess-play-clip')songPlay();
  else if(a==='guess-zoom'&&r&&r.picked==null&&r.zoom<GUESS_ZOOM.length-1){
    if(r.kind!=='song'&&!revealFree()&&!spendCoins(revealCost(r)))return;
    stopSongPreview();r.zoom++;guessPage();songPlay();
  }
  else if(a==='guess-pick'&&r&&r.picked==null){
    const picked=Number(b.dataset.v);
    if(!Number.isInteger(picked)||!r.opts[picked])return;
    finishGuessAnswer(picked);
  }
  else if(a==='guess-next'&&r&&r.picked!=null&&!guess.done){
    if(guess.n>=guessRoundCount(guess)){
      stopSongPreview();guess.done=true;guess.earned=addCoins(guess.score);
      const k=guessBestKey(guess),best=lsr(GUESS_BEST,{});best[k]=Math.max(best[k]||0,guess.score);
      try{localStorage.setItem(GUESS_BEST,JSON.stringify(best))}catch{}
      guessPage();
    }else{guess.n++;nextGuessRound()}
  }
  else if(a==='guess-again'){
    if(guess.mode==='scene'){resetGuessRun();guessStart()}
    else{Object.assign(guess,{n:1,score:0,done:false,used:new Set()});nextGuessRound()}
  }
  else if(a==='guess-new'){resetGuessRun();if(guess.mode==='char'){guess=guessRuns.scene;if(!guessRunning(guess)&&!guess.busy)guess.mediaType='char'}guessPage()}
}
