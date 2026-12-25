/* ----- Mines: the first square you open is always safe ----- */
let MI=null;
const MI_LV={easy:{label:'Easy',w:9,h:9,m:10},medium:{label:'Medium',w:16,h:16,m:40},hard:{label:'Hard',w:24,h:16,m:70}};
/* On a phone the bigger boards are tall instead of wide, so every square stays big enough for a finger */
const MI_TALL={medium:{w:10,h:16,m:26},hard:{w:11,h:22,m:46}};
function miNew(lv){const tall=innerWidth<700&&MI_TALL[lv],L=tall||MI_LV[lv];MI={lv,key:'mines:'+lv+(tall?':tall':''),w:L.w,h:L.h,m:L.m,mine:null,open:new Uint8Array(L.w*L.h),flag:new Uint8Array(L.w*L.h),start:0,end:0,over:false,won:false,boom:-1,flagMode:false,best:false}}
function miNb(i){const x=i%MI.w,y=i/MI.w|0,o=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=x+dx,ny=y+dy;if(nx>=0&&ny>=0&&nx<MI.w&&ny<MI.h)o.push(ny*MI.w+nx)}return o}
const miCount=i=>miNb(i).reduce((n,j)=>n+MI.mine[j],0);
function miLay(first){const safe=new Set([first,...miNb(first)]),cand=[...Array(MI.w*MI.h).keys()].filter(i=>!safe.has(i));MI.mine=new Uint8Array(MI.w*MI.h);for(const i of shuffle(cand).slice(0,MI.m))MI.mine[i]=1;MI.start=Date.now()}
function miReveal(i){
  if(MI.open[i]||MI.flag[i])return;
  if(MI.mine[i]){MI.open[i]=1;MI.boom=i;MI.over=true;MI.end=Date.now();return}
  const st=[i];while(st.length){const k=st.pop();if(MI.open[k]||MI.flag[k])continue;MI.open[k]=1;if(!miCount(k))for(const j of miNb(k))if(!MI.open[j]&&!MI.mine[j])st.push(j)}
}
function miOpen(i){
  if(!MI||MI.over||MI.flag[i])return;if(!MI.mine)miLay(i);
  if(MI.open[i]){const n=miCount(i);if(n&&miNb(i).filter(j=>MI.flag[j]).length===n)for(const j of miNb(i))miReveal(j)} /* open a number with all its flags placed: open the rest around it */
  else miReveal(i);
  if(MI.over)return;
  let n=0;for(let k=0;k<MI.open.length;k++)if(MI.open[k])n++;
  if(n===MI.w*MI.h-MI.m){MI.over=MI.won=true;MI.end=Date.now();for(let k=0;k<MI.flag.length;k++)if(MI.mine[k])MI.flag[k]=1;MI.best=arcSaveBest(MI.key,MI.end-MI.start,true)}
}
function miFlag(i){if(!MI||MI.over||MI.open[i])return;MI.flag[i]^=1}
/* A started board is kept on this device, so a reload or another page does not lose it. The clock only counts while it is open. */
const MI_SAVED='rq-mines';
function miSave(){
  try{if(!MI?.mine||MI.over)localStorage.removeItem(MI_SAVED);else localStorage.setItem(MI_SAVED,JSON.stringify({lv:MI.lv,key:MI.key,w:MI.w,h:MI.h,m:MI.m,mine:MI.mine.join(''),open:MI.open.join(''),flag:MI.flag.join(''),used:(MI.hold||Date.now())-MI.start}))}catch{}
}
function miLoad(){
  try{
    const s=JSON.parse(localStorage.getItem(MI_SAVED)),n=s?s.w*s.h:0,bits=t=>new RegExp(`^[01]{${n}}$`).test(t)?Uint8Array.from(t,Number):null;
    if(!s||!MI_LV[s.lv]||!(s.w>=8&&s.w<=30&&s.h>=8&&s.h<=30))return false;
    const mine=bits(s.mine),open=bits(s.open),flag=bits(s.flag);if(!mine||!open||!flag||mine.reduce((a,b)=>a+b,0)!==s.m)return false;
    MI={lv:s.lv,key:String(s.key||'mines:'+s.lv).slice(0,30),w:s.w,h:s.h,m:s.m,mine,open,flag,start:Date.now()-Math.max(0,+s.used||0),end:0,over:false,won:false,boom:-1,flagMode:false,best:false};return true;
  }catch{return false}
}
function miPause(){if(MI?.start&&!MI.over&&!MI.hold){MI.hold=Date.now();miSave()}}
function miResume(){if(MI?.hold){MI.start+=Date.now()-MI.hold;MI.hold=0}}
addEventListener('pagehide',()=>{if(MI)miSave()});
function miHTML(){
  if(!MI&&!miLoad())miNew('easy');
  miResume();miSave();
  const miAgain=`<div class="su-again"><button type="button" class="btn" data-arc="mi-new" data-v="${MI.lv}">Play again</button></div>`,m=MI,flags=m.flag.reduce((a,b)=>a+b,0),best=arcBest()[m.key],s=`clamp(22px,calc((min(100vw,1000px) - ${innerWidth<700?48+2*m.w:90}px)/${m.w}),36px)`;
  const cells=[...Array(m.w*m.h).keys()].map(i=>{
    const o=m.open[i],mine=m.mine?.[i],n=o&&!mine?miCount(i):0,show=m.over&&mine&&!m.flag[i],wrong=m.over&&!m.won&&m.flag[i]&&!mine;
    const txt=o?(mine?'💣':n||''):show?'💣':wrong?'❌':m.flag[i]?'🚩':'';
    return `<button class="mi-c${o||show?' o':''}${i===m.boom?' boom':''}${n?' n'+n:''}" data-arc="mi-cell" data-v="${i}" aria-label="${o?(mine?'Mine':n?n+' mines near':'Empty'):m.flag[i]?'Flagged':'Closed'}">${txt}</button>`}).join('');
  return `${arcLevels('mi-new',m.lv,MI_LV)}
    <div class="arc-stats mi-stats" style="margin:10px 0"><span>Mines left <b>${m.m-flags}</b></span><span>Time <b id="arc-time">${arcTime(m.start?(m.end||Date.now())-m.start:0)}</b></span>${Number.isFinite(best)?`<span>Best <b>${arcTime(best)}</b></span>`:''}
      <button class="chip${m.flagMode?' on':''}" data-arc="mi-flagmode" aria-pressed="${m.flagMode}">🚩 Flag mode ${m.flagMode?'on':'off'}</button><button class="chip" data-arc="mi-new" data-v="${m.lv}">↻ New game</button></div>
    <div class="mi-wrap"><div class="mi-grid" style="grid-template-columns:repeat(${m.w},var(--s));--s:${s}" role="grid" aria-label="Mines board">${cells}</div></div>
    ${m.won?`<p class="arc-msg win" role="status">Cleared in ${arcTime(m.end-m.start)}!${m.best?' New best time 🎉':''}</p>`+miAgain:m.over?'<p class="arc-msg lose" role="status">Boom! You hit a mine.</p>'+miAgain:'<p class="mut" style="margin:8px 0 0;font-size:13px;text-align:center"><span class="by-keys">Click to open. Right-click to place a flag. Click a number whose mines are all flagged to open the squares around it.</span><span class="by-touch">Tap to open. Hold to place a flag. Tap a number whose mines are all flagged to open the squares around it.</span></p>'}`;
}

