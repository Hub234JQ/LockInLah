/* study timer: counts down even when the panel is closed; the time shows on the menu bubble */
const STUDY_TIMER_KEY='rq-study-timer';
const timer=Object.assign({len:1500,left:1500,end:0,run:false},ls.get(STUDY_TIMER_KEY,null)||{});
const timerLeft=()=>timer.run?Math.max(0,Math.ceil((timer.end-Date.now())/1000)):timer.left;
const fmtT=sec=>{const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),x=sec%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
const timerSave=()=>ls.set(STUDY_TIMER_KEY,timer);
function timerSet(sec){timer.len=timer.left=Math.max(1,Math.min(sec,6*3600));timer.run=false;timer.end=0;timerSave();drawTimer()}
function timerToggle(){
  if(timer.run){timer.left=timerLeft();timer.run=false}
  else{if(timer.left<=0)timer.left=timer.len;timer.end=Date.now()+timer.left*1000;timer.run=true}
  timerSave();drawTimer();
}
function timerBeep(){
  try{const ac=new (window.AudioContext||window.webkitAudioContext)();[0,.35,.7].forEach(t=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.25,ac.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+t+.3);o.start(ac.currentTime+t);o.stop(ac.currentTime+t+.3)});setTimeout(()=>ac.close(),1500)}catch{}
  try{navigator.vibrate?.([200,100,200])}catch{}
}
function timerTick(){
  const left=timerLeft();
  if(timer.run&&left<=0){timer.run=false;timer.left=0;timerSave();timerBeep();timer.done=true;openTimer()}
  const badge=document.getElementById('fab-badge');
  if(badge){const show=timer.run||timer.done||(left>0&&left<timer.len);badge.hidden=!show;if(show){const t=timer.done?'Done!':fmtT(left);if(badge.textContent!==t)badge.textContent=t;badge.classList.toggle('paused',!timer.run&&!timer.done);badge.classList.toggle('done',!!timer.done)}}
  const big=document.getElementById('timer-left');if(big){const t=timer.done?"Time's up!":fmtT(left);if(big.textContent!==t)big.textContent=t}
}
setInterval(timerTick,500);
function openTimer(){
  let panel=document.getElementById('timer-panel');
  if(!panel){
    panel=document.createElement('aside');panel.id='timer-panel';panel.className='calculator timerpanel';
    panel.setAttribute('role','dialog');panel.setAttribute('aria-labelledby','timer-title');
    panel.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.matches('[data-tool-pin]')){toggleToolPin(panel);return}
      if(b.matches('[data-pin-move]'))return;
      timer.done=false;
      if(b.id==='timer-close'){closeTimer();return}
      if(b.dataset.tmin)timerSet(Number(b.dataset.tmin)*60);
      else if(b.id==='timer-go')timerToggle();
      else if(b.id==='timer-reset')timerSet(timer.len);
      else if(b.id==='timer-set'){const v=Number(document.getElementById('timer-min').value);if(v>0)timerSet(Math.round(v*60))}
      timerTick();
    });
    panel.addEventListener('keydown',e=>{if(e.target.id==='timer-min'&&e.key==='Enter'){e.preventDefault();document.getElementById('timer-set').click()}});
    document.body.append(panel);dragMove(panel,'amlq-pos-timer','.calculator-head[data-floating]');
    panel.addEventListener('dblclick',e=>{if(e.target.closest('[data-floating]')&&!e.target.closest('button'))panel._reset()});
  }
  panel.hidden=false;drawTimer();requestAnimationFrame(()=>panel._place());
}
function closeTimer(keepPin=false){
  const panel=document.getElementById('timer-panel');
  if(!panel||panel.hidden)return;
  panel.hidden=true;
  if(!keepPin&&!UTILITY_MOBILE.matches)ls.set(toolPinKey(panel.id),false);
  refreshUtilityOrder();
}
function drawTimer(){
  const panel=document.getElementById('timer-panel');if(!panel||panel.hidden)return;
  panel.innerHTML=`<header class="calculator-head"><h2 id="timer-title">Timer</h2><div class="tool-header-actions">${toolPinControls('Timer')}<button class="chip" id="timer-close" type="button" aria-label="Close timer">✕</button></div></header>
    <section class="zone"><div id="timer-left" class="timer-big" role="timer" aria-live="off">${timer.done?"Time's up!":fmtT(timerLeft())}</div>
    <div class="row" style="justify-content:center"><button class="btn" id="timer-go" type="button">${timer.run?'Pause':timerLeft()<timer.len&&timerLeft()>0?'Resume':'Start'}</button><button class="chip" id="timer-reset" type="button">Reset</button></div>
    <div class="timer-options"><div class="row timer-presets">${[5,10,25,50].map(m=>`<button class="chip${timer.len===m*60?' on':''}" type="button" data-tmin="${m}">${m} min</button>`).join('')}</div>
    <div class="row"><input id="timer-min" type="number" min="1" max="360" step="1" inputmode="numeric" placeholder="Minutes" aria-label="Custom minutes" style="flex:1 1 90px"><button class="chip" id="timer-set" type="button">Set</button></div>
    <p class="mut" style="margin:8px 0 0">Keeps counting when closed. The time shows on the ✦ bubble and it beeps when done.</p></div></section>`;
  dockUtilityPanel(panel,toolShouldPin(panel.id));
}
/* one menu bubble (SAO-style): tap it and AI, Calc and Music pop out to pick from */
function menuFab(){
  let fab=document.getElementById('menufab');
  if(!fab){
    fab=document.createElement('button');fab.id='menufab';fab.type='button';fab.className='btn chatfab';
    fab.innerHTML='<span aria-hidden="true">✦</span><span class="fab-badge" id="fab-badge" hidden></span>';fab.setAttribute('aria-label',FEAT.ai?'Menu: AI, Calc, Timer, Music':'Menu: Calc, Timer, Music');fab.setAttribute('aria-expanded','false');fab.setAttribute('aria-controls','fabmenu');
    fab.title='Tap for AI, Calc, Timer and Music. Drag to move.';
    fab.addEventListener('click',()=>toggleFabMenu());
    fab.addEventListener('pointermove',()=>requestAnimationFrame(placeFabMenu));
    fab.addEventListener('pointerup',()=>requestAnimationFrame(placeFabMenu));
    document.body.appendChild(fab);dragMove(fab,'amlq-pos-menufab',null,true);
    const menu=document.createElement('div');menu.id='fabmenu';menu.className='fabmenu';menu.hidden=true;menu.setAttribute('role','menu');
    menu.addEventListener('click',e=>{if(e.target.closest('[data-fm-more]')){const n=menu.querySelectorAll('.fm-item').length,M=Math.min(fabMainCount(),n),start=Math.floor((M-1)/2),end=start+n-M;FAB_DIAL.idx=FAB_DIAL.idx===end?start:Math.min(end,(FAB_DIAL.idx<start||FAB_DIAL.idx>end?start:FAB_DIAL.idx)+M);FAB_DIAL.scrolled=false;placeFabMenu();return}const b=e.target.closest('[data-fm]');if(!b||b.disabled)return;toggleFabMenu(false);if(b.dataset.fm==='ai'&&e.target.closest('.fm-mic')){openReviPage(true);return}fabPick(b.dataset.fm);});
    const spin=step=>{
      const btns=[...menu.querySelectorAll('.fm-item')];if(!btns.length)return;
      FAB_DIAL.idx=(FAB_DIAL.idx+step+btns.length)%btns.length;
      FAB_DIAL.scrolled=true;
      placeFabMenu();
    };
    const onWheel=e=>{if(menu.hidden)return;e.preventDefault();spin(e.deltaY>0?1:-1)};
    menu.addEventListener('wheel',onWheel,{passive:false});
    fab.addEventListener('wheel',onWheel,{passive:false});
    let tStart=null,tAcc=0;
    const onTStart=e=>{if(menu.hidden||!e.touches?.length)return;e.stopPropagation();tStart={x:e.touches[0].clientX,y:e.touches[0].clientY};tAcc=0};
    const onTMove=e=>{
      if(menu.hidden||!tStart||!e.touches?.length)return;e.stopPropagation();
      const dx=e.touches[0].clientX-tStart.x,dy=e.touches[0].clientY-tStart.y;
      const delta=Math.abs(dy)>Math.abs(dx)?dy:dx;
      if(Math.abs(delta-tAcc)>=34){
        e.preventDefault();
        spin(delta>tAcc?1:-1);
        tAcc=delta;
      }
    };
    const onTEnd=e=>{if(tStart)e.stopPropagation();tStart=null;tAcc=0};
    menu.addEventListener('touchstart',onTStart,{passive:true});
    menu.addEventListener('touchmove',onTMove,{passive:false});
    menu.addEventListener('touchend',onTEnd,{passive:true});
    document.body.appendChild(menu);
    document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!e.target.closest('#fabmenu,#menufab'))toggleFabMenu(false)});
    document.addEventListener('keydown',e=>{
      if(menu.hidden)return;
      if(e.key==='Escape'){toggleFabMenu(false);fab.focus()}
      else if(e.key==='ArrowUp'||e.key==='ArrowLeft'){e.preventDefault();spin(-1)}
      else if(e.key==='ArrowDown'||e.key==='ArrowRight'){e.preventDefault();spin(1)}
      else if(e.key==='Enter'){const act=menu.querySelector('.fm-item.fm-act');if(act&&!act.disabled){e.preventDefault();toggleFabMenu(false);fabPick(act.dataset.fm)}}
    });
  }
  fab.hidden=VIEW==='gate'||signedOutVisitor()||!fabShortcuts().length;
  document.body.classList.toggle('is-guest',signedOutVisitor());
  if(fab.hidden)toggleFabMenu(false);
  placeMenuLauncher(fab);
}
/* phones: tuck the round button away while reading down the page, bring it back on the way up */
let fabLastY=0;
addEventListener('scroll',()=>{const y=Math.max(0,scrollY);if(Math.abs(y-fabLastY)<8)return;document.body.classList.toggle('fab-away',y>fabLastY&&y>60&&innerHeight+y<document.documentElement.scrollHeight-4);fabLastY=y},{passive:true});
function placeMenuLauncher(fab=document.getElementById('menufab')){
  if(!fab)return;
  const docked=false;
  if(docked===fab.hasAttribute('data-docked'))return;
  toggleFabMenu(false);
  fab.toggleAttribute('data-docked',docked);
  if(docked){
    for(const side of ['top','right','bottom','left'])fab.style.removeProperty(side);
    document.querySelector('#app-nav .nav-destinations').append(fab);
  }else{
    document.body.append(fab);
    fab._place?.();
  }
}
