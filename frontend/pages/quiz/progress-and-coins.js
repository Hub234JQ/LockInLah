const save=()=>{
  const key=quizKey();
  ls.set(bankKey()+':p',P);ls.set(key+':cfg',CFG);
  if(S)ls.set(MODE_KEYS[S.mode]||key+':s',S);
  else ls.del(key+':s');
  /* keep one unfinished lab quiz per lab choice, so starting another one does not lose it */
  if(S&&!S.mode&&S.sig){const m=ls.get(key+':saved',{});if(S.done||!S.ids.some(id=>!S.res[id]))delete m[S.sig];else m[S.sig]=S;ls.set(key+':saved',m)}
};
const count=(ids,progress=P)=>{let c=0,w=0;ids.forEach(id=>{const r=progress[id];if(r&&r.r==='c')c++;else if(r&&r.r==='w')w++});return{c,w,u:ids.length-c-w,t:ids.length}};
const bar=(x,cls='')=>`<div class="bar ${cls}" role="img" aria-label="${x.c} right, ${x.w} wrong, ${x.u} not tried"><i class="bc" style="width:${x.t?x.c/x.t*100:0}%"></i><i class="bw" style="width:${x.t?x.w/x.t*100:0}%"></i></div>`;
/* tracker numbers follow the current quiz order: questions in the quiz come first, in quiz order */
const runSort=ids=>{if(!S||!S.ids)return ids;const pos=new Map(S.ids.map((id,i)=>[id,i]));return ids.map((id,i)=>[id,pos.has(id)?pos.get(id):1e6+i]).sort((x,y)=>x[1]-y[1]).map(x=>x[0])};
const idsOf=l=>runSort(B.filter(q=>q.l===l&&!q.g).map(q=>q.id));
const aiIds=()=>{
  const set=currentQuizSet();
  return runSort(B.filter(q=>q.g&&(!set||set.topics.includes(q.l))).map(q=>q.id));
};
const typeMatch=(q,type=CFG.type)=>type==='mix'||(type==='x'?q.t==='m'&&MULTI(q):type==='m'?q.t==='m'&&!MULTI(q):q.t===type);
function pool(type=CFG.type,result=CFG.pool){
  return B.filter(q=>!q.g&&CFG.labs.includes(q.l)&&typeMatch(q,type)&&(
    (result!=='wrong'&&result!=='right')||(result==='wrong'&&P[q.id]?.r==='w')||(result==='right'&&P[q.id]?.r==='c')));
}

/* one tracker for the picked lab and the AI questions, switched with tabs */
let TRK='lab',TRK_OPEN=false,TRK_RUN=null;
document.addEventListener('toggle',e=>{if(e.target.classList?.contains('question-tracker'))TRK_OPEN=e.target.open},true);
/* the tracker follows what is on screen: the quiz in progress if there is one, else the questions the current choices would pick */
function status(){
  const sel=LABS.filter(l=>CFG.labs.includes(l[0])),aids=aiIds(),ax=count(aids);
  const run=typeof canResume==='function'&&canResume()?S:null;
  if(run&&TRK_RUN!==run){TRK_RUN=run;TRK='lab'}
  const hasLab=sel.length||run;
  if(!hasLab&&!aids.length)return'';
  const tab=!aids.length?'lab':!hasLab?'ai':TRK;
  const cells=(ids,label,res=id=>P[id]?.r||'',cur=-1)=>`<div class="cells big trk-cells">`+ids.map((id,i)=>`<button class="sq ${res(id)}${i===cur?' now':''}" data-rev="${id}" aria-label="${label} question ${i+1}${i===cur?', current':''}">${i+1}</button>`).join('')+`</div>`;
  const counts=x=>`<span class="trk-counts"><span class="c"><b>${x.c}</b> right</span><span class="w"><b>${x.w}</b> wrong</span><span class="mut"><b>${x.u}</b> not tried</span></span>`;
  const TYPE_NAME={s:'SAQ',m:'Single answer',x:'Multiple answers'};
  const filt=[TYPE_NAME[CFG.type]||'',CFG.pool==='wrong'?'only wrong ones':CFG.pool==='right'?'only correct ones':''].filter(Boolean).join(' · ');
  let labs,shown=[];
  if(run){
    const res=id=>run.res[id]||'',x={c:0,w:0,u:0,t:run.ids.length};run.ids.forEach(id=>{const r=res(id);r==='c'?x.c++:r==='w'?x.w++:x.u++});
    labs=`<div class="trk-head"><b>▶ Current quiz <span class="mut" style="font-weight:500">· question ${Math.min(run.i+1,run.ids.length)} of ${run.ids.length}</span></b>${counts(x)}</div>${bar(x)}${cells(run.ids,'Current quiz',res,run.i)}`;
    shown=run.ids;
  }else labs=sel.map(([k,name])=>{const ids=pool().filter(q=>q.l===k).map(q=>q.id),x=count(ids);shown.push(...ids);
    return `<div class="trk-head"><b><span style="color:var(--co)">${k}</span> ${esc(name)}${filt?` <span class="mut" style="font-weight:500">· ${esc(filt)}</span>`:''}</b>${counts(x)}</div>${ids.length?bar(x)+cells(ids,k):`<p class="mut" style="margin:0">No questions match these choices${CFG.pool==='wrong'?' (no wrong ones yet)':CFG.pool==='right'?' (no correct ones yet)':''}.</p>`}`}).join('');
  const ai=aids.length?`<div class="trk-head"><b>✨ AI questions</b>${counts(ax)}</div>${bar(ax)}${cells(aids,'AI')}
    <div class="row trk-act"><button class="btn" data-a="genPlay">Practise all</button>${ax.w?`<button class="btn alt" data-a="genWrong">Retry wrong (${ax.w})</button>`:''}${GENDEL?`<span class="mut">Remove all ${aids.length}?</span><button class="chip fr-danger" data-a="genDelYes">Remove</button><button class="chip" data-a="genDelNo">Cancel</button>`:`<button class="chip trk-del" data-a="genDel">🗑️ Remove AI questions</button>`}</div>`:'';
  const tabs=hasLab&&aids.length?`<div class="chips trk-tabs" role="tablist">${[['lab',run?'▶ Current quiz':'📘 '+(sel.length>1?UNIT:sel[0][0]+' '+sel[0][1])+(filt?' · '+filt:'')],['ai','✨ AI questions · '+aids.length]].map(([v,t])=>`<button class="chip ${v===tab?'on':''}" role="tab" aria-selected="${v===tab}" data-a="trk-tab" data-v="${v}">${esc(t)}</button>`).join('')}</div>`:'';
  const all=count(tab==='ai'?aids:shown);
  return `<details class="zone question-tracker" ${TRK_OPEN||GENDEL?'open':''}><summary><span>Question tracker</span><span class="trk-sum"><span class="c">${all.c}✓</span> <span class="w">${all.w}✗</span> <span class="mut">${all.u} left</span></span></summary>
    <p class="mut" style="margin:8px 0 12px">Tap a number to review that question.</p>${tabs}
    ${hasLab?`<div data-trk="lab" ${tab==='lab'?'':'hidden'}>${labs}</div>`:''}${aids.length?`<div data-trk="ai" ${tab==='ai'?'':'hidden'}>${ai}</div>`:''}</details>`;
}

function review(){
  VIEW='review';
  const q=BY[RV],r=P[q.id],lids=RVLIST&&RVLIST.length&&RVLIST.includes(q.id)&&RVLIST.every(id=>BY[id])?RVLIST:q.g?aiIds():idsOf(q.l),li=lids.indexOf(q.id),lx=count(lids);
  let h=`<div class="top" style="justify-content:flex-start;gap:10px;flex-wrap:nowrap"><button class="backbtn" data-a="home" title="Back to tracker" aria-label="Back to tracker"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><span class="mut">${q.l} · ${esc(LN[q.l])} · <span class="c" title="right" aria-label="${lx.c} right"><b>${lx.c}</b></span> · <span class="w" title="wrong" aria-label="${lx.w} wrong"><b>${lx.w}</b></span></span><span style="display:flex;gap:8px;margin-left:auto;flex:none"><button class="backbtn" data-rev="${lids[li-1]||''}" title="Previous question" aria-label="Previous question" ${li?'':'disabled'}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="backbtn" data-rev="${lids[li+1]||''}" title="Next question" aria-label="Next question" ${li<lids.length-1?'':'disabled'}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></span></div><div class="gap"></div><div class="cells big" style="margin:0 0 14px">${lids.map((id,j)=>`<button class="sq ${P[id]?P[id].r:''}" data-rev="${id}" style="${id===q.id?'outline:2px solid var(--co);outline-offset:2px':''}">${j+1}</button>`).join('')}</div><section class="card"><span class="tag">${r?(r.r==='c'?'You got it right':'You got it wrong'):'Not tried yet'}</span>${q.g?'<span class="tag">AI-generated</span>':''}<div class="q">${fmt(q.q)}</div>${q.c?`<pre class="lil-code">${codeHTML(q.c)}</pre>`:''}${questionImage(q)}`;
  if(q.t==='m'){
    const mu=MULTI(q),ok=i=>mu?q.a.includes(i):i===q.a,mine=i=>!!r&&(Array.isArray(r.ans)?r.ans.includes(i):r.ans===i);
    if(mu)h+=`<p class="mut" style="margin:-4px 0 10px"><b>Select all that apply</b> (${q.a.length} answers)</p>`;
    q.o.forEach((t,i)=>{const cl=ok(i)?'ok':(mine(i)?'no':'');h+=`<div class="opt ${cl}"><span class="L">${ok(i)?'✓':(mine(i)?'✗':'')}</span><span>${fmt(t)}${mine(i)?' <b>(your answer)</b>':''}</span></div>`});
    h+=`<div class="exp ${r&&r.r==='c'?'c':'w'}">${fmt(q.e)}</div>`;
  }else{
    if(r&&r.ans)h+=`<b>Your answer</b><pre class="${looksLikeCode(r.ans)?'':'wrap'}" style="margin-top:8px">${esc(r.ans)}</pre>`;
    h+=`<div class="ans"><b>Model answer</b><pre class="${hasProse(q.a)?'wrap':''}" style="margin-top:8px">${esc(q.a)}</pre><b>Key points</b><ul>${q.k.map(k=>`<li>${esc(k)}</li>`).join('')}</ul></div>`;
  }
  h+=questionSource(q);
  h+=`<div id="askslot"></div></section>`;
  app.innerHTML=h;window.scrollTo(0,0);fillAsk(q,true);
}

function continueItems(){
  const sel=CFG.labs,items=[];
  if(!sel.length)return items;
  const labsOf=ids=>[...new Set(ids.map(id=>BY[id]?.l).filter(Boolean))];
  const names=L=>PROJ?L.map(l=>LN[l]||l):L;
  const short=L=>L.length>3?`${L.length} ${PROJ?'topics':'labs'}`:names(L).join(', ');
  /* only sets you have started, and only when every lab in them is picked */
  const fits=L=>L.length&&L.every(l=>sel.includes(l));
  const started=r=>Object.keys(r.res||{}).length>0;
  const saved=ls.get(quizKey()+':saved',{});
  if(S&&!S.mode&&S.sig&&!S.done)saved[S.sig]=S;
  for(const [sig,r] of Object.entries(saved)){
    if(!r||r.done||!Array.isArray(r.ids)||!r.ids.every(id=>BY[id])||!started(r))continue;
    const left=r.ids.filter(id=>!r.res[id]).length;if(!left)continue;
    const L=labsOf(r.ids);if(!fits(L))continue;
    const prog=r.unlimited?`${r.uTotal||0} answered`:`${r.ids.length-left} of ${r.ids.length} done`;
    items.push({name:r.unlimited?'Unlimited':PROJ?'Quiz':'Lab quiz',labs:L,prog,sub:`${short(L)} · ${prog}`,a:'resume-saved',sig,cur:S&&S.sig===sig&&!S.mode});
  }
  items.sort((a,b)=>b.cur-a.cur);
  if(!PROJ&&!quizSetId){
    const last=ls.get(KEY+':last-mode','');
    for(const m of Object.keys(MODE_NAMES).filter(m=>m!=='test2'&&m!=='code').sort((a,b)=>(b===last)-(a===last))){
      const r=loadMode(m);if(!r||!started(r))continue;
      const L=labsOf(r.ids);if(!fits(L))continue;
      items.push({name:MODE_NAMES[m],labs:L,prog:`Question ${r.i+1} of ${r.ids.length}`,sub:`${short(L)} · Question ${r.i+1} of ${r.ids.length}`,a:m});
    }
  }
  return items;
}
function continueRows(items){
  return items.map(it=>`<div class="quiz-resume-row"><div><b>${esc(it.name)}</b><small class="mut">${esc(it.sub)}</small></div>
    <button class="chip" data-a="${it.a}"${it.sig?` data-sig="${esc(it.sig)}"`:''}>Continue</button>
    <button class="chip" data-a="resume-del" ${it.sig?`data-sig="${esc(it.sig)}"`:`data-mode="${it.a}"`} aria-label="Delete saved ${esc(it.name)}">Delete</button></div>`).join('');
}
/* privacy: show emails as j•••@gmail.com and only first names, so screenshots don't leak details */
function maskEmail(e){e=String(e||'');const at=e.indexOf('@');if(at<1)return e?'•••':'';return e[0]+'•••'+e.slice(at)}
const firstName=n=>String(n||'').trim().split(/\s+/)[0]||'';
/* Coins: every game's points are added to one total (synced with the account: the key starts with amlq-). */
const COINS='amlq-coins',BOARD_OFF='amlq-board-off';
function coins(){const v=ls.get(COINS,0);return Number.isInteger(v)&&v>0?v:0}
/* Games played before coins existed never added coins: once per account, credit the saved best scores.
   Runs only after the first sync, and only if the account has never had a coin balance anywhere. */
function coinsCatchUp(remote){
  if(localStorage.getItem(COINS)!=null||remote?.[COINS]||ls.get('amlq-coins-seeded',false))return;
  const best=lsr(GUESS_BEST,{}),total=Object.values(best).filter(Number.isInteger).reduce((a,b)=>a+b,0);
  ls.set('amlq-coins-seeded',true);if(total>0){ls.set(COINS,total);boardsPush(true);if(VIEW==='profile')profile()}
}
/* only a real, sensible number counts. Infinity, NaN, text and minus numbers are 0 */
const coinAmount=n=>Number.isFinite(+n)?Math.min(100000,Math.max(0,Math.round(+n))):0;
function spendCoins(n){if(!Number.isFinite(+n)||+n<0)return false;n=Math.round(+n);if(coins()<n)return false;ls.set(COINS,coins()-n);boardsPush();return true}
/* Admin add-ons with account-level preferences. */
const ADMIN_FEATURES=[
  {key:'free-reveal',icon:'🪙',name:'Free "Reveal more" for admins',desc:'On: admins reveal for free in Anime quiz. Off: admins pay coins like everyone.',def:true},
];
const featKey=k=>'amlq-admin-feat-'+k;
function feat(k){const f=ADMIN_FEATURES.find(x=>x.key===k);const v=ls.get(featKey(k),null);return v==null?!!f?.def:v===true}
function revealFree(){return ISADMIN&&feat('free-reveal')}
function revealCost(r){return GUESS_PTS[r.zoom]-GUESS_PTS[r.zoom+1]}
function addCoins(n){n=coinAmount(n);if(!n)return 0;ls.set(COINS,coins()+n);boardsPush();return n}
/* Two devices can earn or spend at the same time. Each sends only what changed since the last agreed total, so no win is ever overwritten by an older total. */
const COIN_BASE='amlq-sync-coinbase';
const coinMerge=(remote,local,base)=>Math.max(0,(Number(remote)||0)+(Number(local)||0)-(Number(base)||0));
const coinBase=()=>lsr(COIN_BASE,null);
const coinBaseSet=(v,t)=>rawSet(COIN_BASE,JSON.stringify({v:Number(v)||0,t,by:SDEV}));
function coinApply(d){
  const base=coinBase(),local=localStorage.getItem(COINS),v=d.del?'0':String(d.v);
  if(!base||local==null){SY.pushed[COINS]=v;coinBaseSet(v,d.t);if(local===v)return false;
    if(local!=null&&(lsr(SMETA,{})[COINS]||0)>d.t){delete SY.pushed[COINS];SY.queue.add(COINS);return false}
    rawSet(COINS,v);return COINS}
  if(d.t<=base.t||d.dev===base.by)return false; // already counted on this device
  const next=String(coinMerge(v,local,base.v));
  SY.pushed[COINS]=v;coinBaseSet(v,d.t);
  if(next!==v){SY.queue.add(COINS);clearTimeout(SY.timer);SY.timer=setTimeout(syncPush,2500)}
  if(next===local)return false;
  rawSet(COINS,next);return COINS;
}
async function coinPush(user){
  const local=localStorage.getItem(COINS),t=Date.now();if(local==null)return;
  const total=await SY.fs.runTransaction(SY.db,async tx=>{
    const snap=await tx.get(sref(COINS)),d=snap.exists()?snap.data():null,base=coinBase();
    const next=!d||d.del?Number(local)||0:base?coinMerge(d.v,local,base.v):Number(local)||0;
    if(!d||d.del||String(d.v)!==String(next))tx.set(sref(COINS),{v:String(next),t,dev:SDEV});
    return next;
  });
  if(SY.user!==user)return;
  const now=localStorage.getItem(COINS);coinBaseSet(total,t);SY.pushed[COINS]=String(total);syncKnow(COINS,String(total),t);
  rawSet(COINS,String(Math.max(0,total+(Number(now)||0)-(Number(local)||0))));
  if(now!==local)SY.queue.add(COINS);
}
const coinTag=()=>`<span class="coin-tag" title="Coins from all games">🪙 ${coins().toLocaleString()}</span>`;
/* Leaderboards use the profile name automatically and update themselves; "Hide me" turns that off. */
function boardName(){
  const n=(profileDetails().name||firstName(SY.user?.displayName)||'').replace(/[^A-Za-z0-9 _-]/g,'').trim().slice(0,24);
  return n.length>=2?n:'Player '+String(SY.user?.uid||'0000').slice(0,4);
}
let boardsTimer=null;
function boardsPush(now){
  if(!SY.user||SY.user.isAnonymous||!SY.fs||ls.get(BOARD_OFF,false))return Promise.resolve();
  clearTimeout(boardsTimer);
  const run=()=>Promise.all(Object.keys(BOARDS).map(k=>{const best=BOARDS[k].best();const api=sprintBoardApi(k);return api&&Number.isInteger(best)&&best>0&&best<=BOARDS[k].max?api.share(boardName(),best).catch(()=>{}):null}));
  if(now)return run();
  boardsTimer=setTimeout(run,2000);return Promise.resolve();
}
/* each game keeps its own shared leaderboard */
const BOARDS={
  coins:{col:'coinsLeaderboard',title:'🪙 Coins',max:1e8,best:()=>coins()||null,how:'Play any game to earn coins',play:'games',unit:'coins'},
  sprint:{col:'sprintLeaderboard',title:'⚡ Quiz Sprint',max:2125,best:()=>{const b=ls.get(SPRINT_BEST,null);return Number.isInteger(b)?b:null},how:'Finish a Sprint to set a score',play:'sprint'},
  anime:{col:'animeLeaderboard',title:'🎬 Scene',max:1000,best:()=>{const b=lsr(GUESS_BEST,{})['scene:Popular anime'];return Number.isInteger(b)?b:null},how:'Finish a 10-question Normal Scene game to set a score',play:'scene-tab'},
  song:{col:'songLeaderboard',title:'🎵 Opening',max:1000,best:()=>{const b=lsr(GUESS_BEST,{})['song:Openings'];return Number.isInteger(b)?b:null},how:'Finish a 10-question Opening game to set a score',play:'song-tab'},
  char:{col:'charLeaderboard',title:'🧑 Character',max:1000,best:()=>{const v=Object.entries(lsr(GUESS_BEST,{})).filter(([k,x])=>k.startsWith('char:')&&Number.isInteger(x)).map(([,x])=>x);return v.length?Math.max(...v):null},how:'Finish a Guess the character game (any series) to set a score',play:'char-play'}
};
function sprintBoardApi(kind){
  if(!SY.user||!SY.fs||SY.user.isAnonymous)return null;
  const {fs,db,user}=SY;
  const collection=fs.collection(db,BOARDS[kind].col);
  const mine=fs.doc(collection,user.uid);
  return {
    async read(){
      const [top,entry]=await Promise.all([
        fs.getDocs(fs.query(collection,fs.orderBy('points','desc'),fs.limit(20))),
        fs.getDoc(mine)
      ]);
      return {rows:top.docs.map(doc=>({...doc.data(),own:doc.id===user.uid})),mine:entry.data()};
    },
    share(name,points){
      return fs.runTransaction(db,async tx=>{
        const previous=(await tx.get(mine)).data();
        tx.set(mine,{name,points:Math.max(points,previous?.points??0)});
      });
    },
    remove(){return fs.deleteDoc(mine)}
  };
}

let sprintBoard=null;
function drawSprintBoard(board){
  if(VIEW!=='leaderboard'||board!==sprintBoard)return;
  const B_=BOARDS[board.kind],best=B_.best(),unit=B_.unit==='coins'?'coins':'pts',hidden=ls.get(BOARD_OFF,false);
  /* the three anime boards share one "Anime" tab, with a chip per mode (scores are not comparable across modes) */
  const ANIME_BOARDS=['anime','song','char'],inAnime=ANIME_BOARDS.includes(board.kind);
  const tab=(k,label,on)=>`<button class="chip ${on?'on':''}" role="tab" aria-selected="${on}" data-a="leaderboard" data-v="${k}">${esc(label)}</button>`;
  const tabs=Object.entries(BOARDS).filter(([k])=>(k!=='sprint'||!(PROJ||EMPTY))&&(!ANIME_BOARDS.includes(k)||k==='anime')).map(([k,v])=>k==='anime'?tab(inAnime?board.kind:'anime','🎌 Anime',inAnime):tab(k,v.title,k===board.kind)).join('')
    +'</div>'+(inAnime?`<div class="chips lb-sub" role="tablist" aria-label="Anime mode">${ANIME_BOARDS.map(k=>tab(k,BOARDS[k].title,k===board.kind)).join('')}`:'<div hidden>');
  /* ties share a rank */
  let rank=0;const ranked=(board.rows||[]).map((row,i)=>{if(i===0||row.points!==board.rows[i-1].points)rank=i+1;return {...row,rank}});
  const me=ranked.find(r=>r.own),num=v=>esc(Number(v).toLocaleString());
  const you='<span class="lb-you">YOU</span>';
  const pod=(r,cls,medal)=>r?`<div class="lb-pod ${cls}${r.own?' own':''}"><span class="m" aria-hidden="true">${medal}</span><b title="${esc(r.name)}">${esc(r.name)}</b>${r.own?you:''}<span class="pts">${num(r.points)} ${unit}</span></div>`:'<div></div>';
  const podium=ranked.length?`<div class="lb-podium" aria-label="Top three">${pod(ranked[1],'p2','🥈')}${pod(ranked[0],'p1','🥇')}${pod(ranked[2],'p3','🥉')}</div>`:'';
  const list=ranked.slice(3).map(r=>`<div class="lb-row${r.own?' own':''}"><span class="r">#${r.rank}</span><span class="nm">${esc(r.name)}${r.own?you:''}</span><span class="n">${num(r.points)}</span></div>`).join('');
  const myScore=best===null?'—':num(best);
  const myRank=!board.api?'—':hidden?'Hidden':me?'#'+me.rank:board.rows?'20+':'…';
  app.innerHTML=`<div class="dashboard-head"><div class="row" style="align-items:center;gap:12px;flex-wrap:nowrap"><button class="backbtn" data-a="profile" title="Back to Profile" aria-label="Back to Profile"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>🏆 Leaderboard</h2></div></div>
    <div class="set-tabs" role="tablist" aria-label="Leaderboards">${tabs}</div>
    <section class="zone" style="margin-top:10px">
      <div class="lb-me"><div><small>Your rank</small><span class="lb-big">${myRank}</span></div><div><small>${B_.unit==='coins'?'Your coins':'Your best'}</small><span class="lb-big">${myScore}</span></div>
        <div class="lb-act"><button class="btn" data-a="${B_.play}">${best===null?'Play now':'Play again'}</button></div></div>
      ${best===null?`<p class="mut" style="margin:10px 0 0">${esc(B_.how)}.</p>`:''}
      <p class="mut" role="status" style="margin:10px 0 0" ${board.message?'':'hidden'}>${esc(board.message)}</p>
      ${board.api&&!board.rows&&!board.busy?'<button class="chip" data-a="leaderboard">Try again</button>':''}
      ${podium}${list?`<div class="lb-list">${list}</div>`:''}
      ${board.rows&&!ranked.length?'<p class="mut" style="text-align:center;margin:18px 0">No scores yet. Be the first!</p>':''}
      ${board.api?`<div class="lb-foot mut">${hidden?`<span>You are hidden from the leaderboards.</span><button class="chip" data-a="board-show" ${board.busy?'disabled':''}>Show me</button>`
        :`<span>You appear as <b style="color:var(--ink)">${esc(boardName())}</b> (your Profile name, updates by itself).</span><button class="chip" data-a="board-remove" ${board.busy?'disabled':''}>Hide me</button>`}</div>`:''}
    </section>${board.api?'':'<div class="gap"></div>'+signInBox('Sign in to see the scores','You can still play and earn coins without an account.')}`;
}

async function refreshSprintBoard(board,action,message){
  board.busy=true;
  board.message=action?'Saving…':'Loading leaderboard…';
  drawSprintBoard(board);
  try{
    if(action)await action();
    const {rows,mine}=await board.api.read();
    Object.assign(board,{rows,mine,name:mine?.name??board.name,message});
  }catch{
    board.message=action?'Could not confirm the update. Open the leaderboard again to check.':'Could not load the leaderboard. Try again later.';
  }finally{
    board.busy=false;
    drawSprintBoard(board);
  }
}

function leaderboard(kind){
  VIEW='leaderboard';
  if(!BOARDS[kind])kind=sprintBoard?.kind||'coins';
  const api=sprintBoardApi(kind);
  const board=sprintBoard={kind,api,name:sprintBoard?.name||'',message:''};
  if(api)refreshSprintBoard(board,ls.get(BOARD_OFF,false)?null:()=>boardsPush(true),'');else drawSprintBoard(board);
  window.scrollTo(0,0);
}

function shareSprintScore(){
  const board=sprintBoard,best=board&&BOARDS[board.kind].best();
  if(!board?.api||board.busy||!Number.isInteger(best)||best<0||best>BOARDS[board.kind].max)return;
  board.name=document.getElementById('board-name').value.trim();
  if(!/^[A-Za-z0-9 _-]{2,24}$/.test(board.name)){
    app.querySelector('[role="status"]').textContent='Use 2–24 letters, numbers, spaces, hyphens or underscores.';
    return;
  }
  refreshSprintBoard(board,()=>board.api.share(board.name,best),'Your best score is on the leaderboard.');
}

let profileDraft=null,PF={menu:false,busy:false,msg:'',view:false};
/* photo menu: Escape or a click outside closes it; Escape also closes the big photo */
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&VIEW==='profile'&&(PF.view||PF.menu)){PF.view=false;PF.menu=false;profile();app.querySelector('.pf-pic')?.focus()}});
/* the Export / Import menu on the Study page closes after a choice or a click outside it */
document.addEventListener('click',e=>{document.querySelectorAll('details.xio[open]').forEach(d=>{if(!d.contains(e.target)||e.target.closest('.pf-menu [data-a],.pf-menu [data-tk]'))d.open=false})});
document.addEventListener('toggle',e=>{
  const d=e.target;if(!d?.matches?.('details.xio')||!d.open)return;
  const m=d.querySelector('.pf-menu');if(!m)return;
  m.style.left='';m.style.right='';m.style.maxWidth='calc(100vw - 24px)';
  const r=m.getBoundingClientRect();
  if(r.left<8){m.style.left='0';m.style.right='auto'}
  else if(r.right>window.innerWidth-8){m.style.left='auto';m.style.right='0'}
},true);
document.addEventListener('click',e=>{if(PF.menu&&!e.target.closest('.pf-pic-wrap')){PF.menu=false;app.querySelector('.pf-menu')?.remove();app.querySelector('.pf-pic')?.setAttribute('aria-expanded','false')}});
