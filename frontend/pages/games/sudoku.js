/* ---------- Arcade: Sudoku, Mines and Block Drop. Played on this device; best scores are kept here. ---------- */
const ARC_BEST='amlq-arcade-best';
const ARC_GAMES={sudoku:{name:'Sudoku',icon:'pencil',desc:'Fill the 9×9 grid so every row, column and box has 1 to 9. Three levels.'},mines:{name:'Mines',icon:'flag',desc:'Open every safe square without hitting a mine. A number tells how many mines touch it.'},blocks:{name:'Block Drop',icon:'gamepad',desc:'Turn and drop the falling blocks. Fill a whole row to clear it.'},karaoke:{name:'K Sing',icon:'music',desc:'Pick a song and sing along with English lyrics, a pitch guide, and phone mic.'},rhythm:{name:'Anime Rhythm',icon:'zap',desc:'4-lane anime beat tapper. Tap falling notes to any anime song.'},analyzer:{name:'Top 100 Analyzer',icon:'search',desc:'Test Top 100 songs (2020–2026) for full YouTube video and synced lyrics.'}};
const ARC={game:'',tick:null};
const arcBest=()=>{const b=ls.get(ARC_BEST,{});return b&&typeof b==='object'?b:{}};
function arcSaveBest(key,val,lower){const b=arcBest(),old=b[key],better=!Number.isFinite(old)||(lower?val<old:val>old);if(better){b[key]=val;ls.set(ARC_BEST,b)}return better}
const arcTime=ms=>{const s=Math.max(0,Math.floor(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const arcBits=m=>{let n=0;while(m){m&=m-1;n++}return n};
/* Sudoku, Mines and Block Drop share one "Puzzles" tile; tabs switch between them */
const ARC_PUZ=['sudoku','mines','blocks'],ARC_LAST='amlq-arcade-last';
const arcPuzLast=()=>{const g=ls.get(ARC_LAST,'');return ARC_PUZ.includes(g)?g:'sudoku'};
function arcOpen(game){KK.tab='';if(!KK.run)KK.result=null;if(!ARC_GAMES[game])return;if(ARC.game==='blocks'&&game!=='blocks'&&BD&&!BD.over)BD.paused=true;if(ARC.game==='rhythm'&&game!=='rhythm')rhStop();if(ARC.game==='karaoke'&&game!=='karaoke'){kkStop();kkStopWarmup()}ARC.game=game;arcPage();window.scrollTo(0,0)}
function arcPage(){
  VIEW='arcade';const g=ARC.game,back='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const puz=ARC_PUZ.includes(g),mus=['karaoke','rhythm'].includes(g);if(puz)ls.set(ARC_LAST,g);
  const tabs=puz
    ?`<div class="set-tabs" role="tablist" aria-label="Puzzle">${Object.entries(ARC_GAMES).filter(([k])=>ARC_PUZ.includes(k)).map(([k,x])=>`<button class="chip${k===g?' on':''}" role="tab" aria-selected="${k===g}" data-arc="open" data-v="${k}">${ic(x.icon)}${x.name}</button>`).join('')}</div>`
    :mus
    ?`<div class="set-tabs" role="tablist" aria-label="Anime Music">${[['karaoke','music','K Sing'],['list','star','Playlist'],['rhythm','zap','Rhythm']].map(([k,i,l])=>{const on=k===(g==='karaoke'&&KK.tab==='list'?'list':g);return `<button class="chip${on?' on':''}" role="tab" aria-selected="${on}" ${k==='list'?'data-arc="kk-tab"':`data-arc="open" data-v="${k}"`}>${ic(i)}${l}</button>`}).join('')}</div>`
    :'';
  const singing=g==='karaoke'&&(KK.run||KK.result?.complete);
  const playing=g==='rhythm'&&(RH.run||RH.result||RH.loading);
  const side=mus&&(g==='rhythm'||KK.tab==='list'); /* Playlist and Rhythm go back to the K Sing tab first */
  const backAction=singing?'data-arc="kk-stop"':playing?'data-arc="rh-stop"':side?'data-arc="open" data-v="karaoke"':'data-a="games"';
  const backLabel=singing||playing?'Back to songs':side?'Back to K Sing':'Back to Games';
  const body=g==='sudoku'?suHTML():g==='mines'?miHTML():g==='karaoke'?kkHTML():g==='rhythm'?rhHTML():bdHTML();
  app.innerHTML=`<div class="dashboard-head"><div class="row" style="align-items:center;gap:12px;flex-wrap:nowrap"><button class="backbtn" ${backAction} title="${backLabel}" aria-label="${backLabel}">${back}</button><h2>${puz?ic('puzzle')+' Puzzles':mus?ic('music')+' K Sing':ic(ARC_GAMES[g].icon)+' '+ARC_GAMES[g].name}</h2></div></div>${tabs}<div class="gap"></div><section class="zone">${body}</section>`;
  clearInterval(ARC.tick);ARC.tick=setInterval(arcTickDraw,500);
  if(g==='blocks')bdMount();
  if(g==='karaoke'){kkMountSample();void kmWake()}
  if(g==='rhythm')rhMount();
}
function arcTickDraw(){
  if(VIEW!=='arcade'||ARC.game!=='sudoku'||document.hidden)suPause();else suResume();
  if(VIEW!=='arcade'||ARC.game!=='mines'||document.hidden)miPause();else miResume();
  if(VIEW!=='arcade'){clearInterval(ARC.tick);ARC.tick=null;if(BD&&!BD.over)BD.paused=true;rhStop();return}
  const el=document.getElementById('arc-time');if(!el)return;
  if(ARC.game==='sudoku'&&SU)el.textContent=arcTime((SU.end||Date.now())-SU.start);
  else if(ARC.game==='mines'&&MI)el.textContent=arcTime(MI.start?(MI.end||Date.now())-MI.start:0);
}
const arcLevels=(act,cur,L)=>`<div class="aq-levels" role="group" aria-label="Level">${Object.entries(L).map(([k,x])=>`<button class="chip${k===cur?' on':''}" aria-pressed="${k===cur}" data-arc="${act}" data-v="${k}">${x.label}</button>`).join('')}</div>`;

/* ----- Sudoku: a random full grid, then numbers taken away while the puzzle still has exactly one answer ----- */
let SU=null;
const SU_LV={easy:{label:'Easy',holes:38},medium:{label:'Medium',holes:47},hard:{label:'Hard',holes:54}};
const suBox=i=>((i/27|0)*3)+((i%9)/3|0);
function suSolve(g,limit,random){
  const a=g.slice(),R=new Array(9).fill(0),C=new Array(9).fill(0),B=new Array(9).fill(0);let count=0,sol=null;
  for(let i=0;i<81;i++)if(a[i]){const m=1<<a[i];R[i/9|0]|=m;C[i%9]|=m;B[suBox(i)]|=m}
  const rec=()=>{
    let best=-1,bm=0,bc=10;
    for(let i=0;i<81;i++)if(!a[i]){const m=~(R[i/9|0]|C[i%9]|B[suBox(i)])&0x3fe,n=arcBits(m);if(n<bc){bc=n;best=i;bm=m;if(n<2)break}}
    if(best<0){count++;if(!sol)sol=a.slice();return count>=limit}
    if(!bc)return false;
    const r=best/9|0,c=best%9,b=suBox(best),ds=[1,2,3,4,5,6,7,8,9].filter(d=>bm&(1<<d));
    for(const d of random?shuffle(ds):ds){const m=1<<d;a[best]=d;R[r]|=m;C[c]|=m;B[b]|=m;if(rec())return true;R[r]&=~m;C[c]&=~m;B[b]&=~m;a[best]=0}
    return false};
  rec();return {count,sol};
}
function suNew(lv){
  const full=suSolve(new Array(81).fill(0),1,true).sol,puz=full.slice();let holes=0;
  for(const i of shuffle([...Array(81).keys()])){if(holes>=SU_LV[lv].holes)break;const k=puz[i];puz[i]=0;if(suSolve(puz,2).count!==1)puz[i]=k;else holes++}
  SU={lv,sol:full,given:puz.map(x=>x>0),cells:puz.slice(),notes:new Array(81).fill(0),sel:-1,notesOn:false,mistakes:0,start:Date.now(),end:0,won:false,best:false};
}
/* The puzzle is kept on this device, so a reload or another page does not lose it. The clock only counts while it is open. */
const SU_SAVED='rq-sudoku';
function suSave(){
  if(!SU)return;
  try{if(SU.won)localStorage.removeItem(SU_SAVED);else localStorage.setItem(SU_SAVED,JSON.stringify({lv:SU.lv,sol:SU.sol.join(''),given:SU.given.map(Number).join(''),cells:SU.cells.join(''),notes:SU.notes,mistakes:SU.mistakes,used:(SU.hold||Date.now())-SU.start}))}catch{}
}
function suLoad(){
  try{
    const s=JSON.parse(localStorage.getItem(SU_SAVED)),list=(t,re)=>re.test(t)?[...t].map(Number):null;if(!s||!SU_LV[s.lv])return false;
    const sol=list(s.sol,/^[1-9]{81}$/),given=list(s.given,/^[01]{81}$/),cells=list(s.cells,/^[0-9]{81}$/);
    if(!sol||!given||!cells||!Array.isArray(s.notes)||s.notes.length!==81)return false;
    SU={lv:s.lv,sol,given:given.map(Boolean),cells,notes:s.notes.map(x=>x&1022),sel:-1,notesOn:false,mistakes:+s.mistakes||0,start:Date.now()-Math.max(0,+s.used||0),end:0,won:false,best:false};return true;
  }catch{return false}
}
function suPause(){if(SU&&!SU.end&&!SU.hold){SU.hold=Date.now();suSave()}}
function suResume(){if(SU?.hold){SU.start+=Date.now()-SU.hold;SU.hold=0}}
addEventListener('pagehide',()=>suSave());
const suPeer=(a,b)=>a!==b&&((a/9|0)===(b/9|0)||a%9===b%9||suBox(a)===suBox(b));
function suHTML(){
  if(!SU&&!suLoad())suNew('easy');
  suResume();suSave();
  const s=SU,selV=s.sel>=0?s.cells[s.sel]:0,best=arcBest()['sudoku:'+s.lv],left=d=>9-s.cells.filter((x,i)=>x===d&&x===s.sol[i]).length;
  const cells=s.cells.map((v,i)=>{const cls=['su-c',s.given[i]?'g':'',i===s.sel?'sel':s.sel>=0&&suPeer(i,s.sel)?'peer':'',v&&selV&&v===selV&&i!==s.sel?'same':'',v&&!s.given[i]&&v!==s.sol[i]?'bad':''].filter(Boolean).join(' ');
    const inner=v?v:s.notes[i]?`<span class="su-notes">${[1,2,3,4,5,6,7,8,9].map(d=>`<span>${s.notes[i]&(1<<d)?d:''}</span>`).join('')}</span>`:'';
    return `<button class="${cls}" data-arc="su-cell" data-v="${i}" aria-label="Row ${(i/9|0)+1} column ${i%9+1}${v?': '+v:': empty'}">${inner}</button>`}).join('');
  return `${arcLevels('su-new',s.lv,SU_LV)}
    <div class="arc-stats" style="margin:10px 0"><span>Time <b id="arc-time">${arcTime((s.end||Date.now())-s.start)}</b></span><span>Mistakes <b>${s.mistakes}</b></span>${Number.isFinite(best)?`<span>Best <b>${arcTime(best)}</b></span>`:''}</div>
    <div class="su-grid" role="grid" aria-label="Sudoku grid">${cells}</div>
    ${s.won?`<p class="arc-msg win" role="status">Solved in ${arcTime(s.end-s.start)} with ${s.mistakes} mistake${s.mistakes===1?'':'s'}!${s.best?' New best time 🎉':''}</p><div class="su-again"><button type="button" class="btn" data-arc="su-new" data-v="${s.lv}">New puzzle</button></div>`:`<div class="su-pad">${[1,2,3,4,5,6,7,8,9].map(d=>`<button data-arc="su-num" data-v="${d}"${left(d)<=0?' disabled':''} aria-label="Put ${d}">${d}<small>${Math.max(0,left(d))}</small></button>`).join('')}</div>
    <div class="arc-bar su-tools"><button class="chip${s.notesOn?' on':''}" data-arc="su-notes" aria-pressed="${s.notesOn}" title="Write small numbers">Notes</button><button class="chip" data-arc="su-erase">Erase</button><button class="chip" data-arc="su-hint">Hint</button><button class="chip" data-arc="su-new" data-v="${s.lv}" title="New puzzle">New</button></div><p class="mut" style="margin:6px 0 0;font-size:13px;text-align:center">Tap a square, then a number.<span class="by-keys"> Keys: 1–9, Backspace, arrows, N for notes.</span></p>`}`;
}
function suPut(d){
  const s=SU;if(!s||s.won||s.sel<0||s.given[s.sel])return;const i=s.sel;
  if(s.notesOn&&d){if(!s.cells[i])s.notes[i]^=1<<d;return}
  if(!d){s.cells[i]=0;s.notes[i]=0;return}
  if(s.cells[i]===d)return;
  s.cells[i]=d;s.notes[i]=0;
  if(d!==s.sol[i])s.mistakes++;else for(let j=0;j<81;j++)if(suPeer(i,j))s.notes[j]&=~(1<<d);
  if(s.cells.every((x,k)=>x===s.sol[k])){s.won=true;s.end=Date.now();s.best=arcSaveBest('sudoku:'+s.lv,s.end-s.start,true)}
}

