/* ----- Mines: the first square you open is always safe ----- */
let MI=null;
const MI_LV={easy:{label:'Easy',w:9,h:9,m:10},medium:{label:'Medium',w:16,h:16,m:40},hard:{label:'Hard',w:24,h:16,m:70}};
function miNew(lv){const L=MI_LV[lv];MI={lv,w:L.w,h:L.h,m:L.m,mine:null,open:new Uint8Array(L.w*L.h),flag:new Uint8Array(L.w*L.h),start:0,end:0,over:false,won:false,boom:-1,flagMode:false,best:false}}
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
  if(n===MI.w*MI.h-MI.m){MI.over=MI.won=true;MI.end=Date.now();for(let k=0;k<MI.flag.length;k++)if(MI.mine[k])MI.flag[k]=1;MI.best=arcSaveBest('mines:'+MI.lv,MI.end-MI.start,true)}
}
function miFlag(i){if(!MI||MI.over||MI.open[i])return;MI.flag[i]^=1}
function miHTML(){
  if(!MI)miNew('easy');
  const m=MI,flags=m.flag.reduce((a,b)=>a+b,0),best=arcBest()['mines:'+m.lv],s=`clamp(22px,calc((min(100vw,1000px) - 90px)/${m.w}),36px)`;
  const cells=[...Array(m.w*m.h).keys()].map(i=>{
    const o=m.open[i],mine=m.mine?.[i],n=o&&!mine?miCount(i):0,show=m.over&&mine&&!m.flag[i],wrong=m.over&&!m.won&&m.flag[i]&&!mine;
    const txt=o?(mine?'💣':n||''):show?'💣':wrong?'❌':m.flag[i]?'🚩':'';
    return `<button class="mi-c${o||show?' o':''}${i===m.boom?' boom':''}${n?' n'+n:''}" data-arc="mi-cell" data-v="${i}" aria-label="${o?(mine?'Mine':n?n+' mines near':'Empty'):m.flag[i]?'Flagged':'Closed'}">${txt}</button>`}).join('');
  return `${arcLevels('mi-new',m.lv,MI_LV)}
    <div class="arc-stats mi-stats" style="margin:10px 0"><span>Mines left <b>${m.m-flags}</b></span><span>Time <b id="arc-time">${arcTime(m.start?(m.end||Date.now())-m.start:0)}</b></span>${Number.isFinite(best)?`<span>Best <b>${arcTime(best)}</b></span>`:''}
      <button class="chip${m.flagMode?' on':''}" data-arc="mi-flagmode" aria-pressed="${m.flagMode}">🚩 Flag mode ${m.flagMode?'on':'off'}</button><button class="chip" data-arc="mi-new" data-v="${m.lv}">↻ New game</button></div>
    <div class="mi-wrap"><div class="mi-grid" style="grid-template-columns:repeat(${m.w},var(--s));--s:${s}" role="grid" aria-label="Mines board">${cells}</div></div>
    ${m.won?`<p class="arc-msg win" role="status">Cleared in ${arcTime(m.end-m.start)}!${m.best?' New best time 🎉':''}</p>`:m.over?'<p class="arc-msg lose" role="status">Boom! You hit a mine. Press New game to try again.</p>':'<p class="mut" style="margin:8px 0 0;font-size:13px;text-align:center"><span class="by-keys">Click to open. Right-click to place a flag. Click a number whose mines are all flagged to open the squares around it.</span><span class="by-touch">Tap to open. Hold to place a flag. Tap a number whose mines are all flagged to open the squares around it.</span></p>'}`;
}

