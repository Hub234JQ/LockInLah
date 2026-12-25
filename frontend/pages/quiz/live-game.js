/* Live games share one question at a time. The host keeps future answers locally. */
const LIVE_PLAN='rq-live-plan';
const LIVE_QUIZ_ROOMS={anime:'animeQuizRooms',school:'studyQuizRooms'};
let liveGame=null;
const liveKindFromCode=code=>code?.[0]==='0'?'anime':code?.[0]==='1'?'school':null;
const livePlayer=()=>liveGame?.playerUser||SY.user;
function getLivePlan(kind){
  try{
    const plan=JSON.parse(sessionStorage.getItem(LIVE_PLAN+':'+kind)||sessionStorage.getItem(LIVE_PLAN)||'null');
    return plan&&(plan.kind||'school')===kind&&plan.at&&Date.now()-plan.at<4*3600000?plan:null;
  }catch{return null}
}
function clearLivePlan(kind){
  try{
    sessionStorage.removeItem(LIVE_PLAN+':'+kind);
    const old=JSON.parse(sessionStorage.getItem(LIVE_PLAN)||'null');
    if(old&&(old.kind||'school')===kind)sessionStorage.removeItem(LIVE_PLAN);
  }catch{}
}
function saveLivePlan(plan){
  try{sessionStorage.setItem(LIVE_PLAN+':'+plan.kind,JSON.stringify(plan))}catch{}
}
function liveAccess(){return SY.user&&SY.fs&&SY.db}
function liveRef(code,collection){return SY.fs.doc(SY.db,collection||'liveRooms',code)}
async function findLiveRoom(code,collection){
  const {fs}=SY;
  const kind=liveKindFromCode(code);
  const preferred=collection||LIVE_QUIZ_ROOMS[kind];
  if(preferred&&preferred!=='liveRooms'){
    const ref=liveRef(code,preferred);
    try{
      const snapshot=await fs.getDocFromServer(ref);
      if(snapshot.exists()||collection)return {ref,snapshot,collection:preferred};
    }catch(error){
      if(collection||error.code!=='permission-denied')throw error;
    }
  }
  const ref=liveRef(code,'liveRooms');
  return {ref,snapshot:await fs.getDocFromServer(ref),collection:'liveRooms'};
}
async function createLiveQuizRoom(kind,room){
  const {fs,db}=SY;
  const alphabetPrefix=kind==='anime'?'0':'1';
  for(let attempt=0;attempt<4;attempt++){
    const code=alphabetPrefix+liveCode().slice(0,5);
    for(const collection of [LIVE_QUIZ_ROOMS[kind],'liveRooms']){
      const ref=liveRef(code,collection);
      try{
        const made=await fs.runTransaction(db,async tx=>{
          if((await tx.get(ref)).exists())return false;
          if(collection!=='liveRooms'&&(await tx.get(liveRef(code,'liveRooms'))).exists())return false;
          tx.set(ref,room);
          return true;
        });
        if(made)return {code,collection};
        break;
      }catch(error){
        if(collection==='liveRooms'||error.code!=='permission-denied')throw error;
      }
    }
  }
  throw new Error('Could not reserve a room code.');
}
function liveCode(){
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>alphabet[n%32]).join('');
}
function liveBank(){
  if(EMPTY)return [];
  /* labs picked on the Live game page (all labs when none picked), not the Study filters */
  const labs=liveGame?.labs?.length?liveGame.labs:LABS.map(l=>l[0]);
  return shuffle(B.filter(q=>!q.g&&labs.includes(q.l)&&q.t==='m'&&!MULTI(q))).slice(0,20).map(q=>{
    const order=shuffle(q.o.map((_,i)=>i));
    return {question:{text:q.q.slice(0,1200),code:(q.c||'').slice(0,12000),options:order.map(i=>q.o[i].slice(0,1500)),web:cleanWebReference(q.web)},
      solution:{correct:order.indexOf(q.a),explanation:(q.e||'').slice(0,1800)}};
  });
}
async function liveSongBank(){
  const list=await songPick(10);
  return list.map(p=>({question:{text:'🎵 Which anime is this song from?',code:'',options:p.opts,audio:p.audio},
    solution:{correct:p.opts.indexOf(p.anime),explanation:`“${p.song}” by ${p.artist} (${p.anime}).`}}));
}
/* anime live rounds: scenes (Kitsu/AniList), characters of one series, or a mix of scenes and songs */
async function liveSceneBank(n){
  if(SCENE_SHOTS.length){
    /* same hand-checked scenery frames as Scene mode: no characters */
    const names=[...new Set(SCENE_SHOTS.map(s=>s[0]))];
    return shuffle(SCENE_SHOTS.slice()).slice(0,n).map(([name,imgs])=>{const opts=shuffle([name,...shuffle(names.filter(x=>x!==name)).slice(0,3)]);
      return {question:{text:'🎬 Which anime is this scene from?',code:'',options:opts,image:'assets/scenes/'+imgs[Math.floor(Math.random()*imgs.length)]},solution:{correct:opts.indexOf(name),explanation:`It's from ${name}.`}}});
  }
  const d=await guessLoadScenes(),names=d.chars.map(c=>c.name);
  const picks=shuffle(d.chars.slice()).slice(0,n+4),got=await Promise.all(picks.map(c=>sceneImage(c).then(image=>image?{...c,image}:null).catch(()=>null)));
  return got.filter(Boolean).slice(0,n).map(c=>{const opts=shuffle([c.name,...shuffle(names.filter(x=>x!==c.name)).slice(0,3)]);
    return {question:{text:'🎬 Which anime is this scene from?',code:'',options:opts,image:c.image},solution:{correct:opts.indexOf(c.name),explanation:`It's from ${c.name}.`}}});
}
async function liveCharBank(series,n){
  const d=await guessLoad(series),names=d.chars.map(c=>c.name),R=(a,b)=>Math.round(a+Math.random()*(b-a));
  return shuffle(d.chars.slice()).slice(0,n).map(c=>{const opts=shuffle([c.name,...shuffle(names.filter(x=>x!==c.name)).slice(0,3)]);
    return {question:{text:`🧑 Who is this ${d.title.slice(0,60)} character?`,code:'',options:opts,image:c.image,zoom:1.7,x:R(25,75),y:R(5,60)},solution:{correct:opts.indexOf(c.name),explanation:`It's ${c.name}.`}}});
}
async function liveAnimeBank(game){
  if(game.src==='song')return liveSongBank();
  if(game.src==='char')return liveCharBank(game.series,10);
  if(game.src==='mix'){const [a,b]=await Promise.all([liveSceneBank(5).catch(()=>[]),liveSongBank().catch(()=>[])]);return shuffle([...a,...b.slice(0,5)])}
  return liveSceneBank(10);
}
/* picture for scene / character rounds; zoomed in while answering, full picture after the reveal */
function liveImage(q,full){
  const src=(/^scenes\/[\w-]+\.webp$/.test(q?.image||'')?q.image:'')||allowedWebUrl(q?.image,WEB_IMAGE_HOSTS);if(!src)return '';
  const z=!full&&q.zoom>1?q.zoom:0,scene=!q.zoom;
  return `<div class="guess-pic${scene?' scene':''}" role="img" aria-label="${scene?'Anime scene':'Picture of a character'}" style="background-image:url('${esc(src)}');background-size:${scene?'cover':z?z*100+'% auto':'100% auto'};background-position:${z?(+q.x||50)+'% '+(+q.y||30)+'%':'50% 20%'}"></div>`;
}
/* one audio player outside the page, so redraws don't restart the song */
let liveAudio=null;
function liveAudioSync(room){
  const q=room?.question,on=!!(q?.audio&&(room.phase==='question'||room.phase==='reveal'||room.phase==='scoring'));
  if(!on){if(liveAudio&&!liveAudio.paused)liveAudio.pause();return}
  if(!liveAudio){liveAudio=new Audio();liveAudio.preload='auto'}
  if(liveAudio.dataset.round!==room.round||liveAudio.dataset.src!==q.audio){liveAudio.dataset.round=room.round;liveAudio.dataset.src=q.audio;liveAudio.src=q.audio;liveAudio.currentTime=0;liveAudio.play().catch(()=>{})}
}
function closeLiveGame(){if(liveAudio){liveAudio.pause();liveAudio=null}
  if(!liveGame)return;
  const game=liveGame;liveGame=null;
  game.unsubscribe?.forEach(stop=>stop());game.unsubscribeAnswers?.();clearInterval(game.clock);
}
/* Kahoot-style joining: the host shows a QR code; scanning it opens the site with ?join=CODE */
const LIVE_SITE='https://hub234jq.github.io/LockInLah/';
const liveJoinURL=code=>LIVE_SITE+'?join='+encodeURIComponent(code);
let QRLIB=null,PENDING_JOIN=null,PENDING_MIC=null,PENDING_PHOTO=null;
try{const sp=new URLSearchParams(location.search);const j=sp.get('join'),m=sp.get('mic'),ph=sp.get('photo');if(ph&&/^[A-Za-z0-9]{6}$/.test(ph)){PENDING_PHOTO=ph.toUpperCase();const u=new URL(location.href);u.searchParams.delete('photo');history.replaceState(history.state,'',u.pathname+u.search+u.hash)}if(j&&/^[A-Za-z0-9]{6}$/.test(j)){PENDING_JOIN=j.toUpperCase();const u=new URL(location.href);u.searchParams.delete('join');history.replaceState(history.state,'',u.pathname+u.search+u.hash)}else if(m&&/^[A-Za-z0-9]{6}$/.test(m)){PENDING_MIC=m.toUpperCase();const u=new URL(location.href);u.searchParams.delete('mic');history.replaceState(history.state,'',u.pathname+u.search+u.hash)}}catch(e){}
async function drawLiveQR(game){
  const box=document.getElementById('live-qr');if(!box)return;
  if(game.qr&&game.qrFor===game.code){box.innerHTML=game.qr;return}
  try{
    if(!QRLIB)QRLIB=(await import('https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm')).default;
    const svg=await QRLIB.toString(liveJoinURL(game.code),{type:'svg',margin:1,errorCorrectionLevel:'M',color:{dark:'#000000',light:'#ffffff'}});
    game.qr=svg;game.qrFor=game.code;
    const now=document.getElementById('live-qr');if(now)now.innerHTML=svg;
  }catch(e){box.innerHTML='<p class="mut">Could not make the QR code. Share the code or link instead.</p>'}
}
/* Guests: people who scan the QR code can join with just a nickname (Firebase anonymous sign-in). */
let GUEST=false;
function guestJoinHTML(game){
  if(game.joinOnly)return `<div class="kp"><div class="kp-center"><h2>Join live game</h2>
    <p class="mut">${liveKindFromCode(game.code)==='anime'?'Anime Quiz · ':liveKindFromCode(game.code)==='school'?'Study Quiz · ':''}PIN ${esc(game.code)}</p>
    ${game.busy?'':`<form class="kp-card" id="live-invite-form"><input id="live-name" type="text" required minlength="2" maxlength="24" autocomplete="nickname" placeholder="Nickname" aria-label="Nickname" value="${esc(game.nickname)}">
      <button class="kp-go" type="submit">Join game</button></form>`}
    <p class="mut" role="status">${esc(game.status)}</p>
    <button class="kp-leave" data-a="live-invite-cancel">Cancel</button></div></div>`;
  return `<div class="kp"><div class="kp-center"><p class="kp-logo">Revision<span>Quiz</span></p>
    <div class="kp-card"><input id="live-code" type="text" maxlength="6" autocomplete="off" inputmode="text" placeholder="Game PIN" aria-label="Game PIN" value="${esc(game.code)}">
      <input id="live-name" type="text" maxlength="24" autocomplete="nickname" placeholder="Nickname" aria-label="Nickname" value="${esc(game.nickname)}">
      <button class="kp-go" data-a="guest-join" ${game.busy?'disabled':''}>${game.busy?'Joining…':'Enter'}</button></div>
    <p class="mut" role="status" style="min-height:1.2em;margin:0">${esc(game.status)}</p>
    <p class="mut" style="font-size:13px;margin:8px 0 0">No account needed. <button class="kp-leave" data-a="syncin">Sign in with Google</button> to save progress.</p></div></div>`;
}
function guestStart(code){GUEST=true;closeLiveGame();VIEW='live';liveGame={kind:liveKindFromCode(code)||'school',code:code||'',nickname:'',status:'',busy:false};drawLiveGame();document.getElementById(code?'live-name':'live-code')?.focus()}
async function guestJoin(){
  const game=liveGame;if(!game||game.busy)return;
  game.autoJoin=false;
  const code=(document.getElementById('live-code')?.value??game.code).trim().toUpperCase();
  const nickname=(document.getElementById('live-name')?.value??game.nickname).trim().slice(0,24);
  Object.assign(game,{code,nickname});
  if(!/^[A-Z0-9]{6}$/.test(code)||nickname.length<2){
    game.status='Enter the six-character code and a nickname of at least two characters.';return drawLiveGame();
  }
  game.busy=true;game.status='Connecting…';drawLiveGame();
  try{
    await syncLoad();
    if(!SY.auth||!SY.fs||!SY.db)throw new Error('The sign-in service could not load.');
    await SY.auth.authStateReady?.();
    if(liveGame!==game)return;
    const user=SY.auth.currentUser||SY.user||(await SY.au.signInAnonymously(SY.auth)).user;
    if(liveGame!==game)return;
    game.playerUser=user;
    if(user.isAnonymous)GUEST=true;
  }catch(error){
    if(liveGame!==game)return;
    game.busy=false;
    game.status=error?.code==='auth/operation-not-allowed'?'Guest sign-in is unavailable. Sign in with Google and try the room code again.':
      'Could not connect to sign-in. Check your internet and try again.';
    drawLiveGame();return;
  }
  game.busy=false;
  await startLiveGame('join');
}
app.addEventListener('submit',event=>{
  if(event.target.id!=='live-invite-form')return;
  event.preventDefault();guestJoin();
});
function autoJoinLiveInvite(){
  const game=liveGame;
  if(VIEW!=='live'||!game?.autoJoin||game.busy||!liveAccess()||SY.user.isAnonymous)return;
  game.autoJoin=false;
  const typed=(document.getElementById('live-name')?.value||'').trim();
  const name=(SY.user.displayName||'').trim().slice(0,24);
  if(typed||name.length<2)return;
  game.nickname=name;
  startLiveGame('join');
}
function takePendingJoin(){
  if(!PENDING_JOIN)return false;
  const code=PENDING_JOIN;PENDING_JOIN=null;
  openLiveGame(code,undefined,{joinOnly:true,autoJoin:true});
  return true;
}
function openLiveGame(presetCode,kind,{joinOnly=false,autoJoin=false,nickname}={}){
  closeLiveGame();VIEW='live';
  const preset=typeof presetCode==='string'?presetCode:'';
  const name=nickname??(joinOnly?'':(SY.user?.displayName||'').split(' ')[0].slice(0,24));
  kind=liveKindFromCode(preset)||(kind==='anime'?'anime':'school');
  liveGame={kind,src:kind==='anime'?'scene':'lab',series:guessRuns.char.series||'',code:preset,nickname:name,status:'',busy:false,joinOnly,autoJoin};
  drawLiveGame(false);window.scrollTo(0,0);
  if(autoJoin)autoJoinLiveInvite();
  if(preset&&!liveGame.busy)document.getElementById('live-name')?.focus();
}
function liveSeconds(room){return Math.max(0,Math.ceil(((room.deadline?.toMillis?.()||0)-Date.now())/1000))}
function livePlayerPoints(player){return Object.values(player.scores||{}).reduce((sum,earned)=>sum+(earned===1?1:0),0)}
const KP_SHAPES=['▲','◆','●','■'];
/* phone screen for players: big coloured answer tiles, one thing at a time */
function kpPlayerHTML(game,room){
  const me=livePlayer()?.uid,players=game.players.slice().sort((a,b)=>livePlayerPoints(b)-livePlayerPoints(a)||a.name.localeCompare(b.name));
  const mine=players.find(p=>p.id===me),pts=mine?livePlayerPoints(mine):0,rank=mine?players.indexOf(mine)+1:0,name=mine?.name||game.nickname||'You';
  const q=room.question,leave=GUEST?'guest-leave':'home';
  const top=`<div class="kp-top"><span class="kp-pill">${esc(name)}</span><span class="kp-pill">${room.phase==='lobby'?'PIN '+esc(game.code):room.phase==='finished'?'Final':`${room.index+1} / ${room.total}`}</span><span class="kp-pill">⭐ ${pts}</span></div>`;
  const foot=`<p style="text-align:center;margin:0"><button class="kp-leave" data-a="${leave}">Leave game</button></p>`;
  let body='';
  if(room.phase==='lobby')body=`<div class="kp-res wait"><div class="ic">🎮</div><p class="kp-big">You're in!</p><p>See your nickname on the host's screen.</p><p class="kp-dots">Waiting for the host to start</p></div>`;
  else if(room.phase==='question'&&q){
    if(game.submitted)body=`<div class="kp-res wait"><div class="ic">${KP_SHAPES[game.choice]??'✓'}</div><p class="kp-big">Answer sent</p><p class="kp-dots">Waiting for everyone</p></div>`;
    else{const left=liveSeconds(room);
      body=`<div class="kp-top"><span class="kp-pill" id="live-clock" role="timer">${left} s</span></div>${q.audio?'<p class="mut">Listen on the host’s device.</p>':''}
      ${game.checkingAnswer?'<p class="mut" role="status">Restoring your answer…</p>':game.busy?'<p class="mut" role="status">Sending answer…</p>':''}
      <p class="kp-q">${esc(q.text)}</p>${liveImage(q)}${q.code?`<pre style="margin:0;max-height:30vh;overflow:auto">${esc(q.code)}</pre>`:''}${questionImage(q)}
      <div class="kp-grid">${q.options.map((o,i)=>`<button class="kp-opt kp-c${i%4}" data-a="live-answer" data-choice="${i}" aria-label="${esc(String.fromCharCode(65+i)+'. '+o)}" ${left&&!game.busy&&!game.checkingAnswer?'':'disabled'}><span class="sh" aria-hidden="true">${KP_SHAPES[i%4]}</span><span>${esc(o)}</span></button>`).join('')}</div>`}
  }else if((room.phase==='reveal'||room.phase==='scoring')&&q){
    const right=room.solution?.correct,ok=game.choice!=null&&game.choice===right;
    if(room.phase==='scoring'||right==null)body=`<div class="kp-res wait"><div class="ic">⏳</div><p class="kp-big kp-dots">Checking answers</p></div>`;
    else body=`<div class="kp-res ${ok?'ok':'no'}"><div class="ic">${ok?'✓':game.choice==null?'⏰':'✗'}</div><p class="kp-big">${ok?'Correct!':game.choice==null?'Time\'s up':'Not this time'}</p>
      <p>Answer: <b>${KP_SHAPES[right%4]} ${esc(q.options[right]||'')}</b></p>${room.solution?.explanation?`<p class="exp">${esc(room.solution.explanation)}</p>`:''}<p>${rank?`You are #${rank} with ${pts} point${pts===1?'':'s'}`:''}</p></div>`;
  }else if(room.phase==='finished'){
    const medal=['🥇','🥈','🥉'][rank-1]||'🎉';
    body=`<div class="kp-center"><div style="font-size:64px">${medal}</div><p class="kp-big">${rank?`#${rank} of ${players.length}`:'Game over'}</p><p class="mut">${pts} point${pts===1?'':'s'}</p>
      <div class="kp-podium">${players.slice(0,5).map((p,i)=>`<div class="${p.id===me?'me':''}"><span>${i+1}. ${esc(p.name)}</span><b>${livePlayerPoints(p)}</b></div>`).join('')}</div></div>`;
  }else body=`<div class="kp-res wait"><p class="kp-dots">Loading</p></div>`;
  return `<div class="kp">${top}${body}<p class="mut" role="status" style="text-align:center;margin:0">${esc(game.status)}</p>${foot}</div>`;
}
function drawLiveGame(preserveInputs=true){
  if(VIEW!=='live'||!liveGame)return;
  const game=liveGame,room=game.room;
  const joinOnly=!room&&(GUEST||game.joinOnly);
  game.kp=false;document.body.classList.toggle('kp-on',joinOnly);
  const back=GUEST?'<button class="chip" data-a="guest-leave">Leave game</button>':'<button class="backbtn" data-a="home" title="Back to Quiz" aria-label="Back to Quiz"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
  if(joinOnly){
    game.kp=true;
    if(preserveInputs&&!game.busy){
      game.code=document.getElementById('live-code')?.value??game.code;
      game.nickname=document.getElementById('live-name')?.value??game.nickname;
    }
    app.innerHTML=guestJoinHTML(game);return;
  }
  if(!room){
    /* keep what was typed when the page redraws */
    if(preserveInputs&&!game.busy){
      game.code=document.getElementById('live-code')?.value??game.code;
      game.nickname=document.getElementById('live-name')?.value??game.nickname;
      game.series=document.getElementById('live-series')?.value??game.series;
    }
    const plan=getLivePlan(game.kind);
    const anime=game.kind==='anime';
    const head=anime?`<div class="dashboard-head"><div class="row" style="align-items:center;gap:12px;flex-wrap:nowrap"><button class="backbtn" data-a="anime-play" title="Back to Anime quiz" aria-label="Back to Anime quiz"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>Live anime game</h2></div></div>`:`<div class="dashboard-head"><h2>Live game</h2>${back}</div>`;
    const modes=[['mix','shuffle','All'],['scene','film','Scene'],['char','user','Character'],['song','music','Opening']];
    const animeOpts=`<p class="lbl">Round type</p><div class="chips">${modes.map(([v,i,t])=>`<button class="chip ${game.src===v?'on':''}" aria-pressed="${game.src===v}" data-a="live-src" data-v="${v}">${ic(i)}${t}</button>`).join('')}</div>
      <p class="mut">${{scene:'10 rounds. Everyone sees a screenshot and picks the anime.',song:'10 rounds. The host plays each clip. Players pick the anime on their devices.',char:'10 rounds. Everyone sees a zoomed-in character and picks their name.',mix:'10 rounds: 5 scenes and 5 openings. Clips play on the host’s device.'}[game.src]||''}</p>
      ${game.src==='char'?`<label class="field">Anime or manga<input id="live-series" type="text" maxlength="80" value="${esc(game.series)}" placeholder="Example: Naruto"></label>`:''}`;
    app.innerHTML=`${head}
      ${!liveAccess()?'<section class="zone"><p>Live games need Google sign-in, so they only work on the website. <a href="https://hub234jq.github.io/LockInLah/" target="_blank" rel="noopener">Open the live site ↗</a></p></section>':`<div class="lv-grid">
      <section class="zone lv-card"><div><h3>Host a game</h3><p class="mut lv-sub">Show a QR code on your screen. Friends join on their phones.</p></div>
      ${anime?animeOpts:`<p class="lbl">${UNIT}</p><div class="chips">${(()=>{const L=game.labs||[];const chip=(v,t,on)=>`<button class="chip ${on?'on':''}" aria-pressed="${on}" data-a="live-lab" data-v="${esc(v)}">${esc(t)}</button>`;return chip('','All',!L.length)+LABS.map(([k])=>chip(k,PROJ?(LN[k]||k):k,L.includes(k))).join('')})()}</div>
      <p class="mut">Up to 20 random single-answer questions from the ${UNIT.toLowerCase()} you pick.</p>`}
      <div class="row lv-acts"><button class="btn" data-a="live-host" ${game.busy?'disabled':''}>Host game</button>${plan?`<button class="chip" data-a="live-resume" ${game.busy?'disabled':''}>Resume hosting</button>`:''}</div></section>
      <section class="zone lv-card"><div><h3>Join a game</h3><p class="mut lv-sub">Type the 6-character code from the host's screen.</p></div>
      <label class="field">Join code<input id="live-code" type="text" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="ABC123" value="${esc(game.code)}"></label><label class="field">Nickname<input id="live-name" type="text" maxlength="24" autocomplete="off" value="${esc(game.nickname)}"></label>
      <div class="row lv-acts"><button class="btn" data-a="live-join" ${game.busy?'disabled':''}>Join game</button></div></section></div>`}
      <p class="mut" role="status">${esc(game.status)}</p>`;
    return;
  }
  const host=room.host===livePlayer()?.uid&&!game.asPlayer,waiting=room.phase==='lobby',asking=room.phase==='question',reveal=room.phase==='reveal';
  if(!host){game.kp=true;app.innerHTML=kpPlayerHTML(game,room);document.body.classList.add('kp-on');liveAudioSync(null);return}
  const scoring=room.phase==='scoring',finished=room.phase==='finished';
  const question=room.question;
  const players=game.players.slice().sort((a,b)=>livePlayerPoints(b)-livePlayerPoints(a)||a.name.localeCompare(b.name));
  const controls=host?`<div class="row" style="margin-top:12px">${waiting?`<button class="btn" data-a="live-next"${players.length?'':' disabled'}>Start game</button>`:asking||scoring?`<button class="btn" data-a="live-reveal">${scoring?'Finish scoring':'Reveal answers'}</button>`:reveal?`<button class="btn" data-a="live-next">${room.index+1===room.total?'Finish game':'Next question'}</button>`:''}${finished?'':'<button class="btn alt" data-a="live-end" title="Stop the game for everyone">✕ End game</button>'}</div>`:finished?'':'<div class="row" style="margin-top:12px"><button class="btn alt" data-a="live-leave">Leave game</button></div>';
  app.innerHTML=`<div class="dashboard-head"><h2>${game.kind==='anime'?'Live anime game':'Live study game'}</h2>${back}</div>
    <section class="zone"><div class="row" style="justify-content:space-between"><div><span class="mut">Join code</span><h3>${esc(game.code)}</h3></div><button class="chip" data-a="live-copy">Copy join code</button></div>
    ${host&&waiting?`<div class="live-join"><div id="live-qr" class="live-qr" aria-label="QR code to join this game"><p class="mut">Making QR code…</p></div><div><p style="margin:0 0 6px"><b>Scan to join</b> with a phone camera, or go to</p><p class="live-link">${esc(LIVE_SITE.replace('https://',''))}</p><p style="margin:6px 0">and enter code</p><p class="live-big">${esc(game.code)}</p><button class="chip" data-a="live-copylink">Copy join link</button></div></div>`:''}
    <p class="mut">${waiting?`${players.length} joined · ${room.seconds} seconds per question`:finished?'Game finished':`Question ${room.index+1} of ${room.total}`}</p>
    ${asking?`<div class="row"><span class="tag" id="live-clock" role="timer">${liveSeconds(room)} s</span>${game.roster&&game.answered?`<span class="mut">${[...game.roster].filter(uid=>game.answered.has(uid)).length} / ${game.roster.size} answered</span>`:''}</div>`:''}
    ${waiting&&!host?'<p>Waiting for the host to start.</p>':''}${scoring?'<p>Answers are locked. Scoring this round…</p>':''}
    ${controls}<p class="mut" role="status">${esc(game.status)}</p></section>
    ${question&&(asking||reveal)?`<section class="card" style="margin-top:14px"><h3>${esc(question.text)}</h3>${question.audio?'<div class="song-box"><button class="song-play" data-a="live-song" aria-label="Play the song">▶</button><span class="mut">Players listen on this device. Tap play if the clip is silent.</span></div>':''}${liveImage(question,reveal)}${questionImage(question)}${question.code?`<pre>${esc(question.code)}</pre>`:''}<div class="gap"></div>
      ${question.options.map((option,i)=>{
        const label=String.fromCharCode(65+i)+'. '+esc(option);
        return asking&&!host?`<button class="opt" style="width:100%;text-align:left" data-a="live-answer" data-choice="${i}" aria-label="${esc(String.fromCharCode(65+i)+'. '+option)}" ${game.submitted||!liveSeconds(room)?'disabled':''}>${label}</button>`:`<div class="opt ${reveal&&room.solution?.correct===i?'ok':''}">${label}</div>`;
      }).join('')}${asking&&!host&&game.submitted?'<p>Answer sent. Wait for the host.</p>':''}${reveal&&room.solution?.explanation?`<p>${esc(room.solution.explanation)}</p>`:''}${reveal?questionSource(question):''}</section>`:''}
    ${players.length?`<section class="card" style="margin-top:14px"><h3>${waiting?'Players':'Scores'}</h3><table><thead><tr><th>Nickname</th><th class="n">Points</th></tr></thead><tbody>${players.map(player=>`<tr><td>${esc(player.name)}</td><td class="n">${livePlayerPoints(player)}</td></tr>`).join('')}</tbody></table></section>`:''}`;
  if(game.busy)app.querySelectorAll('[data-a=live-next],[data-a=live-reveal],[data-a=live-answer],[data-a=live-end]').forEach(button=>{button.disabled=true});
  if(host&&waiting)drawLiveQR(game);
  liveAudioSync(room);
}
function autoRevealLiveAnime(game){
  const {room}=game;
  if(VIEW!=='live'||liveGame!==game||game.kind!=='anime'||game.asPlayer||!game.plan||game.busy||
    room.host!==SY.user?.uid||room.phase!=='question'||game.autoRevealRound===room.round)return;
  const answered=game.roster?.size&&[...game.roster].every(uid=>game.answered?.has(uid));
  if(!answered&&liveSeconds(room))return;
  game.autoRevealRound=room.round;
  liveRoomAction('reveal');
}
function watchLiveAnswers(game,ref){
  const room=game.room;
  const round=game.kind==='anime'&&!game.asPlayer&&game.plan&&room.host===SY.user?.uid&&room.phase==='question'?room.round:null;
  if(game.watchedRound===round)return;
  game.unsubscribeAnswers?.();
  game.unsubscribeAnswers=null;game.watchedRound=round;game.answered=null;
  if(!round)return;
  // The rules close player registration as soon as the first question starts.
  // Fetch that final roster once so early reveal cannot use a partial lobby snapshot.
  if(!game.roster&&!game.rosterPending){
    game.rosterPending=true;
    SY.fs.getDocsFromServer(SY.fs.collection(ref,'players')).then(snapshot=>{
      if(liveGame!==game)return;
      game.roster=new Set(snapshot.docs.map(doc=>doc.id));drawLiveGame();autoRevealLiveAnime(game);
    }).catch(()=>{}).finally(()=>{game.rosterPending=false});
  }
  game.unsubscribeAnswers=SY.fs.onSnapshot(SY.fs.collection(ref,'rounds',round,'answers'),snapshot=>{
    if(liveGame!==game||game.watchedRound!==round)return;
    game.answered=new Set(snapshot.docs.map(doc=>doc.id));
    drawLiveGame();autoRevealLiveAnime(game);
  },()=>{});
}
async function restoreLiveAnswer(game,round){
  const fs=SY.fs,answerRef=fs.doc(liveRef(game.code,game.collection),'rounds',round,'answers',livePlayer().uid);
  game.checkingAnswer=true;
  try{
    const snapshot=await fs.getDocFromServer(answerRef);
    if(liveGame!==game||game.room?.round!==round||!snapshot.exists())return false;
    game.choice=snapshot.data().choice;
    game.submitted=true;
    return true;
  }catch{return false}
  finally{
    if(liveGame===game&&game.room?.round===round){game.checkingAnswer=false;drawLiveGame()}
  }
}
function listenLive(code,plan,initial,asPlayer=false,collection){
  const {kind,nickname,playerUser,joinOnly}=liveGame||{};
  closeLiveGame();
  /* asPlayer: this device joined as a player, even if the same account hosts on another device */
  const game=liveGame={code,plan,asPlayer,kind,collection,nickname,playerUser,joinOnly,room:initial,players:[],status:'',busy:false,submitted:false,unsubscribe:[]};
  const fail=()=>{if(liveGame===game){game.status='Could not load live games. Check access and try again.';drawLiveGame()}};
  const fs=SY.fs,ref=liveRef(code,collection);
  game.unsubscribe.push(fs.onSnapshot(ref,snapshot=>{
    if(liveGame!==game)return;
    if(!snapshot.exists()){fail();return}
    const room=snapshot.data();
    if(room.round!==game.room?.round){game.submitted=false;game.choice=null;game.checkingAnswer=false}
    game.room=room;if(room.phase==='finished'&&getLivePlan(kind)?.code===code)clearLivePlan(kind);watchLiveAnswers(game,ref);drawLiveGame();
  },fail),fs.onSnapshot(fs.collection(ref,'players'),snapshot=>{
    if(liveGame!==game)return;
    game.players=snapshot.docs.map(doc=>({id:doc.id,...doc.data()}));drawLiveGame();autoRevealLiveAnime(game);
  },fail));
  game.clock=setInterval(()=>{
    const clock=document.getElementById('live-clock');
    if(!clock||liveGame!==game)return;
    const seconds=liveSeconds(game.room);
    clock.textContent=seconds?`${seconds} s`:'Time’s up';
    if(!seconds)app.querySelectorAll('[data-a=live-answer]').forEach(button=>{button.disabled=true});
    autoRevealLiveAnime(game);
  },250);
  watchLiveAnswers(game,ref);
  if(asPlayer&&initial.round&&initial.phase!=='finished')void restoreLiveAnswer(game,initial.round);
  drawLiveGame();
}
async function startLiveGame(action){
  const game=liveGame;if(!game||game.busy)return;
  const {fs,db}=SY,user=action==='join'?livePlayer():SY.user;
  if(!fs||!db||!user)return;
  if(action!=='join'&&user.isAnonymous){game.status='Sign in with Google to host a game.';drawLiveGame();return}
  const anime=action==='host'&&game.kind==='anime';let err='';
  if(anime){const si=document.getElementById('live-series');if(si)game.series=si.value.trim();
    if(game.src==='char'&&!game.series){game.status='Type an anime or manga first.';drawLiveGame();return}
    game.busy=true;game.status=game.src==='song'?'Finding songs…':'Loading rounds…';drawLiveGame()}
  let bank=null;try{bank=action==='host'?(anime?await liveAnimeBank(game):liveBank()):null}catch(e){bank=[];err=e?.message||''}
  if(liveGame!==game)return;
  if(anime)game.busy=false;
  const plan=action==='resume'?getLivePlan(game.kind):null;
  if(action==='resume'&&!plan){game.status='That hosted game has expired.';drawLiveGame();return}
  if(anime&&bank.length<3){game.status=game.src==='char'&&err&&!/fetch|network|abort|time/i.test(err)?err:'Could not load the rounds. Check your internet and try again.';drawLiveGame();return}
  if(action==='host'&&!bank.length){game.status='No single-answer questions in the picked '+UNIT.toLowerCase()+'. Pick another one.';drawLiveGame();return}
  game.busy=true;game.status='Connecting…';drawLiveGame();
  try{
    if(bank){
      const expiresAt=fs.Timestamp.fromMillis(Date.now()+4*3600000-60000);
      const room={host:user.uid,total:bank.length,seconds:game.kind==='anime'?20:(quizSeconds()||15),phase:'lobby',round:'',index:-1,expiresAt};
      const {code,collection}=await createLiveQuizRoom(game.kind,room);
      saveLivePlan({code,bank,kind:game.kind,collection,at:Date.now()});
      if(FR.quizFor){const uid=FR.quizFor;FR.quizFor='';void frSendInvite(uid,'quiz',liveJoinURL(code))}
      if(liveGame===game)listenLive(code,bank,room,false,collection);
      return;
    }
    const code=plan?.code||game.code;
    const {ref,snapshot,collection}=await findLiveRoom(code,plan?.collection);
    if(liveGame!==game)return;
    if(action==='join')game.kind=liveKindFromCode(code)||game.kind;
    if(!snapshot.exists()){if(action==='resume')clearLivePlan(game.kind);throw new Error('Game not found')}
    const room=snapshot.data();
    if(action==='resume'){
      if(room.host!==user.uid)throw new Error('Wrong host');
    }else{
      const player=fs.doc(ref,'players',user.uid);
      await fs.runTransaction(db,async tx=>{
        if((await tx.get(player)).exists())return;
        const current=(await tx.get(ref)).data();
        if(current?.phase!=='lobby')throw new Error(current?.phase==='finished'?'Game ended':'Game started');
        tx.set(player,{name:game.nickname,scores:{}});
      });
    }
    if(room.phase==='finished')throw new Error('Game ended');
    if(liveGame===game)listenLive(code,action==='join'?null:plan?.bank,room,action==='join',collection);
  }catch(error){
    if(liveGame!==game)return;
    const roomErrors={
      'Game started':'This game has already started. Ask the host for the next room code.',
      'Game not found':'No game with that code. Check the code with the host.',
      'Game ended':'This game has ended. Ask the host for a new code.'
    };
    game.busy=false;
    game.status=action!=='join'?'Could not open the game. Check your connection and live-game access.':
      roomErrors[error.message]||(error.code==='permission-denied'?
        'This room is closed or your account has lost access. Ask the host for a fresh code.':'Could not join. Check your internet and try again.');
    drawLiveGame();
  }
}
async function liveRoomAction(action,choice){
  const game=liveGame,room=game?.room;
  if(!room||game.busy)return;
  const {fs,db}=SY,user=game.asPlayer?livePlayer():SY.user,ref=liveRef(game.code,game.collection);
  if(!user)return;
  const host=user.uid===room.host&&!game.asPlayer;
  if(action==='answer'&&(!game.asPlayer||room.phase!=='question'||game.submitted||game.checkingAnswer||!liveSeconds(room)||!Number.isInteger(choice)||choice<0||choice>=(room.question?.options.length||0)))return;
  if(action!=='answer'&&(!host||!game.plan))return;
  if(action==='next'&&room.phase==='lobby'&&!game.players.length)return;
  game.busy=true;game.status='';drawLiveGame();
  try{
    if(action==='end'){
      await fs.updateDoc(ref,{phase:'finished'});
    }else if(action==='next'&&['lobby','reveal'].includes(room.phase)){
      const index=room.index+1;
      await fs.runTransaction(db,async tx=>{
        const current=(await tx.get(ref)).data();
        if(current.phase!==room.phase||current.index!==room.index)throw new Error('Game moved');
        if(index>=room.total)tx.update(ref,{phase:'finished'});
        else tx.update(ref,{phase:'question',index,round:'r'+index,question:game.plan[index].question,solution:null,deadline:fs.Timestamp.fromMillis(Date.now()+room.seconds*1000)});
      });
    }else if(action==='answer'){
      const answer=fs.doc(ref,'rounds',room.round,'answers',user.uid);
      await fs.setDoc(answer,{choice});
      if(game.room?.round===room.round){game.submitted=true;game.choice=choice}
    }else if(action==='reveal'&&['question','scoring'].includes(room.phase)){
      if(room.phase==='question')await fs.runTransaction(db,async tx=>{
        const current=(await tx.get(ref)).data();
        if(current.round!==room.round||current.phase!=='question')throw new Error('Game moved');
        tx.update(ref,{phase:'scoring'});
      });
      const answers=await fs.getDocsFromServer(fs.collection(ref,'rounds',room.round,'answers'));
      const solution=game.plan[room.index].solution;
      // Each round overwrites its own score entry, so retrying never awards points twice.
      for(let i=0;i<answers.docs.length;i+=400){
        const batch=fs.writeBatch(db);
        for(const answer of answers.docs.slice(i,i+400))batch.set(fs.doc(ref,'players',answer.id),{scores:{[room.round]:answer.data().choice===solution.correct?1:0}},{merge:true});
        await batch.commit();
      }
      await fs.runTransaction(db,async tx=>{
        const current=(await tx.get(ref)).data();
        if(current.round!==room.round||current.phase!=='scoring')throw new Error('Game moved');
        tx.update(ref,{phase:'reveal',solution});
      });
    }
  }catch{
    if(action==='answer'&&game.room?.round===room.round&&liveGame===game){
      if(!await restoreLiveAnswer(game,room.round)&&game.room?.round===room.round)game.status='Could not send the answer. Try again if there’s time left.';
    }else if(action!=='answer')game.status='Could not update the game. Try again.';
  }finally{game.busy=false;if(liveGame===game)drawLiveGame()}
}

