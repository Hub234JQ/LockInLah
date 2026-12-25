function rhTime(run,stamp=performance.now()){
  // <audio>-element songs: clock from the element before it starts, its currentTime after.
  if(run.el)return run.el.currentTime;
  const current=run.ctx.currentTime;
  const output=run.ctx.getOutputTimestamp?.();
  // Use the same audible clock for the lane display and input judgement.
  const clock=output?.performanceTime>0&&run.ctx.state==='running'
    ?Math.max(0,Math.min(current,output.contextTime+(stamp-output.performanceTime)/1000)):current;
  return clock-run.t0;
}
async function rhPause(paused){
  const run=RH.run;
  if(!run||run.transition||!!run.paused===paused)return;
  run.transition=true;
  if(paused){run.paused=true;cancelAnimationFrame(run.raf)}
  try{
    if(run.el){if(paused)run.el.pause();else if(run.el.currentTime>0)await run.el.play().catch(()=>{})}
    else await (paused?run.ctx.suspend():run.ctx.resume());
  }
  catch{if(RH.run===run){rhStop();RH.msg='Audio could not resume. Try playing again.';arcPage()}return}
  finally{run.transition=false}
  if(RH.run!==run)return;
  run.paused=paused;
  document.getElementById('rh-pause-layer').hidden=!paused;
  const button=app.querySelector('.rh-actions [data-arc="rh-pause"]');
  button.textContent=paused?'Resume':'Pause';
  if(paused)document.querySelector('#rh-pause-layer button')?.focus({preventScroll:true});
  else{button.focus({preventScroll:true});run.raf=requestAnimationFrame(rhLoop)}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&RH.run)void rhPause(true)});
function rhTap(lane,stamp){
  const r=RH.run;if(!r||r.paused||r.transition)return;
  const now=rhTime(r,stamp)+RH.offset/1000,W=(RH_DIFF[r.diff]||RH_DIFF.normal).win;
  r.flash[lane]=performance.now();
  const pad=document.querySelector(`[data-rh-lane="${lane}"]`);
  if(pad){pad.classList.add('hit');setTimeout(()=>pad.classList.remove('hit'),90)}
  let best=null,bestD=1;
  for(let i=r.cursor;i<r.notes.length;i++){
    const n=r.notes[i];
    if(n.t>now+W[2])break;
    if(n.hit||n.missed||n.lane!==lane)continue;
    const d=Math.abs(n.t-now);
    if(d<bestD){bestD=d;best=n}
  }
  if(!best||bestD>W[2])return;
  best.hit=true;if(best.end){best.holding=true;r.held[lane]=best}
  rhClickSfx(r.ctx,lane);
  let pts=0,lbl='GOOD',col='#38bdf8';
  if(bestD<=W[0]){pts=300;lbl='PERFECT';col='#5cf08a';r.perfect++;r.hp=Math.min(100,r.hp+2)}
  else if(bestD<=W[1]){pts=200;lbl='GREAT';col='#a78bfa';r.great++;r.hp=Math.min(100,r.hp+1)}
  else{pts=100;lbl='GOOD';col='#38bdf8';r.good++}
  if(best.accent)pts+=80;
  r.combo++;if(r.combo>r.maxCombo)r.maxCombo=r.combo;
  const feverMul=r.combo>=15?1.25:1;
  r.score+=Math.round(pts*(1+Math.min(r.combo,50)*0.02)*feverMul);
  r.bursts.push({lane,col,at:performance.now()});
  r.judge={lbl,col,at:performance.now(),combo:r.combo,timing:bestD<=W[0]?'':now<best.t?'Early':'Late'};
}
// osu-style tap: hit the earliest circle inside the timing window (position is just visual).
function rhTapCircle(stamp){
  const r=RH.run;if(!r||r.paused||r.transition)return;
  const now=rhTime(r,stamp)+RH.offset/1000,W=(RH_DIFF[r.diff]||RH_DIFF.normal).win;
  let best=null,bestD=1;
  for(let i=r.cursor;i<r.notes.length;i++){
    const n=r.notes[i];
    if(n.t>now+W[2])break;
    if(n.hit||n.missed)continue;
    const d=Math.abs(n.t-now);
    if(d<bestD){bestD=d;best=n}
  }
  if(!best||bestD>W[2])return;
  best.hit=true;
  rhClickSfx(r.ctx,best.lane%4);
  let pts=0,lbl='GOOD',col='#38bdf8';
  if(bestD<=W[0]){pts=300;lbl='PERFECT';col='#5cf08a';r.perfect++;r.hp=Math.min(100,r.hp+2)}
  else if(bestD<=W[1]){pts=200;lbl='GREAT';col='#a78bfa';r.great++;r.hp=Math.min(100,r.hp+1)}
  else{pts=100;lbl='GOOD';col='#38bdf8';r.good++}
  if(best.accent)pts+=80;
  r.combo++;if(r.combo>r.maxCombo)r.maxCombo=r.combo;
  const feverMul=r.combo>=15?1.25:1;
  r.score+=Math.round(pts*(1+Math.min(r.combo,50)*0.02)*feverMul);
  // burst at the circle's screen spot
  const cv=document.getElementById('rh-cv');
  if(cv){const Wd=cv.clientWidth||460,H=cv.clientHeight||460,R=Math.max(20,Math.min(Wd,H)*0.072);
    r.bursts.push({col,at:performance.now(),x:8+R+best.cx*(Wd-16-2*R),y:8+R+best.cy*(H-16-2*R)});}
  r.judge={lbl,col,at:performance.now(),combo:r.combo,timing:bestD<=W[0]?'':now<best.t?'Early':'Late'};
}
function rhHoldDone(r,n,ok){
  n.holding=false;n.done=true;r.held[n.lane]=null;
  if(ok){r.holdsOk++;r.combo++;if(r.combo>r.maxCombo)r.maxCombo=r.combo;r.score+=Math.round(120*(n.end-n.t)*(1+Math.min(r.combo,50)*0.02));r.judge={lbl:'HOLD!',col:'#fbbf24',at:performance.now(),combo:r.combo};r.bursts.push({lane:n.lane,col:'#fbbf24',at:performance.now()})}
  else{r.combo=0;r.hp-=5;r.judge={lbl:'RELEASED',col:'#f87171',at:performance.now(),combo:0}}
}
function rhRelease(lane,stamp){
  const r=RH.run;if(!r||r.paused)return;const n=r.held[lane];if(!n)return;
  const now=rhTime(r,stamp)+RH.offset/1000;rhHoldDone(r,n,now>=n.end-0.15);
}
function rhFinish(){
  const r=RH.run;if(!r)return;
  const tot=r.notes.length||1;
  const acc=Math.round(((r.perfect+r.great*0.75+r.good*0.5)/tot)*100);
  const grade=r.failed?'F':acc>=93?'S':acc>=82?'A':acc>=68?'B':'C';
  const key='rhythm:'+String(RH.track?.key||'demo')+':'+r.diff;
  const isBest=arcSaveBest(key,r.score,false);
  let earned=0;
  if(!r.failed&&acc>=50&&typeof addCoins==='function'){earned=grade==='S'?25:grade==='A'?15:8;addCoins(earned)}
  RH.result={failed:!!r.failed,holdsOk:r.holdsOk,holds:r.holds,title:RH.track?.title||'Song',diff:r.diff,score:r.score,maxCombo:r.maxCombo,acc,grade,perfect:r.perfect,great:r.great,good:r.good,miss:r.miss,isBest,earned};
  rhStop();arcPage();
}
function rhLoop(){
  const r=RH.run;
  if(!r||VIEW!=='arcade'||ARC.game!=='rhythm'){rhStop();return}
  if(r.paused)return;
  const elapsed=rhTime(r),now=elapsed+RH.offset/1000,D=RH_DIFF[r.diff]||RH_DIFF.normal;
  while(r.cursor<r.notes.length&&now-r.notes[r.cursor].t>D.win[2]){
    const n=r.notes[r.cursor++];
    if(!n.hit){n.missed=true;r.miss++;r.combo=0;r.hp-=D.miss;r.judge={lbl:'MISS',col:'#f87171',at:performance.now(),combo:0}}
  }
  for(const n of r.held)if(n&&now>=n.end)rhHoldDone(r,n,true);
  if(D.fail&&r.hp<=0){r.failed=true;rhFinish();return}
  r.hp=Math.max(0,r.hp);
  const done=r.perfect+r.great+r.good+r.miss;
  if(r.painted!==done){
    r.painted=done;
    document.getElementById('rh-score').textContent=r.score.toLocaleString();
    document.getElementById('rh-combo').textContent=r.combo+'×';
    document.getElementById('rh-acc').textContent=done?Math.round(((r.perfect+r.great*0.75+r.good*0.5)/done)*100)+'%':'–';
    document.getElementById('rh-cv').classList.toggle('fever',r.combo>=15);
  }
  if(r.mode==='circles')rhDrawCircles(now,elapsed);else rhDraw(now,elapsed);
  if(elapsed>=r.dur+0.4){rhFinish();return}
  r.raf=requestAnimationFrame(rhLoop);
}
// osu-style: each note is a circle that appears early with a big "approach ring" that
// shrinks to meet it at the note's time. Tap when the ring meets the circle.
function rhDrawCircles(now,elapsed){
  const cv=document.getElementById('rh-cv'),r=RH.run;if(!cv||!r)return;
  const dpr=Math.min(window.devicePixelRatio||1,2),W=cv.clientWidth||460,H=cv.clientHeight||460;
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
  const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
  const bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#0a0d16');bg.addColorStop(1,'#141020');
  c.fillStyle=bg;c.fillRect(0,0,W,H);
  const tNow=performance.now();
  const approach=(RH_DIFF[r.diff]||RH_DIFF.normal).speed; // seconds the ring takes to close
  const R=Math.max(20,Math.min(W,H)*0.072);               // circle radius in px
  const px=n=>8+R+n.cx*(W-16-2*R), py=n=>8+R+n.cy*(H-16-2*R);
  const motion=!window.matchMedia||!matchMedia('(prefers-reduced-motion:reduce)').matches;
  // draw upcoming circles far -> near so nearer ones sit on top
  for(let i=Math.min(r.notes.length-1,r.cursor+6);i>=r.cursor;i--){
    const n=r.notes[i];if(!n||n.hit||n.missed)continue;
    const dt=n.t-now;if(dt>approach||dt<-0.25)continue;
    const x=px(n),y=py(n),col=RH_LANES[n.lane%4];
    const prog=Math.max(0,Math.min(1,1-dt/approach)); // 0 far -> 1 at hit time
    // approach ring shrinks from 2.6R to R
    const ring=R*(2.6-1.6*prog);
    c.save();c.globalAlpha=0.25+0.6*prog;c.strokeStyle=col;c.lineWidth=3;c.shadowColor=col;c.shadowBlur=motion?10:0;
    c.beginPath();c.arc(x,y,ring,0,Math.PI*2);c.stroke();c.restore();
    // circle body
    c.save();c.shadowColor=col;c.shadowBlur=motion?14:0;
    c.fillStyle=col;c.globalAlpha=0.9;c.beginPath();c.arc(x,y,R,0,Math.PI*2);c.fill();
    c.globalAlpha=1;c.fillStyle='rgba(255,255,255,.9)';c.beginPath();c.arc(x,y,R*0.34,0,Math.PI*2);c.fill();c.restore();
    // key hint letter
    c.fillStyle='#0a0d16';c.font=`800 ${Math.round(R*0.8)}px "Space Grotesk",Inter,sans-serif`;c.textAlign='center';c.textBaseline='middle';
    c.fillText(RH_KEYS[n.lane%4],x,y+1);c.textBaseline='alphabetic';
  }
  // hit bursts at the circle position
  r.bursts=r.bursts.filter(b=>tNow-b.at<320);
  for(const b of r.bursts){
    const p=(tNow-b.at)/320,ease=1-Math.pow(1-p,3),x=b.x??W/2,y=b.y??H/2;
    c.save();c.globalAlpha=(1-p)*0.9;c.strokeStyle=b.col;c.lineWidth=3;c.shadowColor=b.col;c.shadowBlur=12;
    c.beginPath();c.arc(x,y,R*0.6+ease*R*1.3,0,Math.PI*2);c.stroke();c.restore();
    if(motion&&p<0.7){c.save();c.globalAlpha=(1-p/0.7)*0.9;c.fillStyle=b.col;for(let s=0;s<5;s++){const a=p*4+s*1.25,d=ease*R*1.4;c.beginPath();c.arc(x+Math.cos(a)*d,y+Math.sin(a)*d,2.4*(1-p),0,Math.PI*2);c.fill()}c.restore();}
  }
  // judgement text
  if(elapsed<0){c.fillStyle='#fff';c.font='800 48px "Space Grotesk",Inter,sans-serif';c.textAlign='center';c.fillText(String(Math.ceil(-elapsed)),W/2,H/2);}
  else if(r.judge&&tNow-r.judge.at<460){
    const t=(tNow-r.judge.at)/460,a=Math.max(0,1-t),pop=tNow-r.judge.at;
    const scale=motion?(pop<90?0.6+0.6*(pop/90):1.15-0.15*Math.min(1,(pop-90)/120)):1;
    c.save();c.globalAlpha=a;c.textAlign='center';c.translate(W/2,46);c.scale(scale,scale);
    c.fillStyle=r.judge.col;c.shadowColor=r.judge.col;c.shadowBlur=motion?14:0;c.font='800 26px "Space Grotesk",Inter,sans-serif';
    c.fillText(r.judge.timing?r.judge.lbl+' · '+r.judge.timing:r.judge.lbl,0,0);c.restore();
    if(r.judge.combo>=3){c.save();c.globalAlpha=a;c.textAlign='center';c.fillStyle=r.judge.combo>=25?'#fbbf24':'#fff';c.font='800 16px Inter,sans-serif';c.fillText(r.judge.combo+' COMBO',W/2,72);c.restore();}
  }
  // progress + hp bars (same as lanes)
  const prog=Math.max(0,Math.min(1,elapsed/Math.max(1,r.dur)));c.fillStyle='#a78bfa';c.fillRect(0,0,W*prog,4);
  const hp=Math.max(0,r.hp)/100;c.fillStyle='rgba(255,255,255,.12)';c.fillRect(W-12,12,6,H-60);c.fillStyle=hp>0.5?'#5cf08a':hp>0.25?'#fbbf24':'#f87171';c.fillRect(W-12,12+(H-60)*(1-hp),6,(H-60)*hp);
}
function rhDraw(now,elapsed){
  const cv=document.getElementById('rh-cv'),r=RH.run;if(!cv||!r)return;
  const dpr=Math.min(window.devicePixelRatio||1,2),W=cv.clientWidth||460,H=cv.clientHeight||380;
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
  const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
  // soft vertical gradient background (brighter at the hit line)
  const bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#0a0d16');bg.addColorStop(1,'#141020');
  c.fillStyle=bg;c.fillRect(0,0,W,H);
  const lw=W/4,hitY=H-36,lead=(RH_DIFF[r.diff]||RH_DIFF.normal).speed;
  const tNow=performance.now();
  for(let i=0;i<4;i++){
    const x=i*lw;
    const fl=Math.max(0,1-(tNow-r.flash[i])/160);
    if(fl>0){const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,RH_LANES[i]+'00');g.addColorStop(1,RH_LANES[i]+Math.round(fl*74).toString(16).padStart(2,'0'));c.fillStyle=g;c.fillRect(x,0,lw,H)}
    c.strokeStyle='rgba(255,255,255,.08)';c.lineWidth=1;c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke();
    // target ring glows when the lane was just hit
    c.save();c.strokeStyle=RH_LANES[i];c.lineWidth=2.5;c.shadowColor=RH_LANES[i];c.shadowBlur=6+fl*18;c.globalAlpha=0.5+fl*0.5;
    c.beginPath();c.roundRect(x+8,hitY-10,lw-16,20,8);c.stroke();c.restore();
  }
  // bright hit line with a soft white glow
  c.save();c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=2.5;c.shadowColor='rgba(255,255,255,.7)';c.shadowBlur=10;
  c.beginPath();c.moveTo(0,hitY);c.lineTo(W,hitY);c.stroke();c.restore();
  for(let i=r.cursor;i<r.notes.length;i++){
    const n=r.notes[i],dt=n.t-now;
    if(dt>lead)break;
    if(n.end&&!n.missed&&!n.done){
      const yS=n.holding?hitY:hitY-(dt/lead)*(hitY-16),yE=Math.max(0,hitY-((n.end-now)/lead)*(hitY-16)),bx=n.lane*lw+lw/2-9;
      if(yE<yS){c.globalAlpha=n.holding?0.85:0.5;c.fillStyle=RH_LANES[n.lane];c.beginPath();c.roundRect(bx,yE,18,yS-yE,8);c.fill();c.globalAlpha=1}
      if(n.holding)continue;
    }
    if(n.hit||n.missed||dt<-.22)continue;
    const y=hitY-(dt/lead)*(hitY-16);
    const x=n.lane*lw+10,nw=lw-20;
    // brighter and more glow as the note nears the line
    const near=Math.max(0,Math.min(1,1-dt/lead));
    c.save();c.shadowColor=RH_LANES[n.lane];c.shadowBlur=8+near*14;
    c.fillStyle=RH_LANES[n.lane];
    c.beginPath();c.roundRect(x,y-9,nw,18,7);c.fill();
    c.restore();
    c.fillStyle='rgba(255,255,255,'+(0.45+near*0.4)+')';
    c.beginPath();c.roundRect(x+4,y-5,nw-8,n.accent?10:5,3);c.fill();
  }
  r.bursts=r.bursts.filter(b=>tNow-b.at<320);
  const motion=!window.matchMedia||!matchMedia('(prefers-reduced-motion:reduce)').matches;
  for(const b of r.bursts){
    const p=(tNow-b.at)/320,cx=b.lane*lw+lw/2,ease=1-Math.pow(1-p,3);  // ease-out
    // expanding glowing ring
    c.save();c.globalAlpha=(1-p)*0.9;c.strokeStyle=b.col;c.lineWidth=3;c.shadowColor=b.col;c.shadowBlur=12;
    c.beginPath();c.arc(cx,hitY,12+ease*34,0,Math.PI*2);c.stroke();c.restore();
    // bright core flash at the moment of the hit
    if(p<0.5){c.save();c.globalAlpha=(1-p*2)*0.8;c.fillStyle='#fff';c.shadowColor=b.col;c.shadowBlur=16;
      c.beginPath();c.arc(cx,hitY,7*(1-p),0,Math.PI*2);c.fill();c.restore();}
    // little sparks flying up (skipped under reduced motion)
    if(motion&&p<0.7){c.save();c.globalAlpha=(1-p/0.7)*0.9;c.fillStyle=b.col;
      for(let s=0;s<4;s++){const a=(-Math.PI/2)+(s-1.5)*0.5,d=ease*30;c.beginPath();c.arc(cx+Math.cos(a)*d,hitY+Math.sin(a)*d,2.2*(1-p),0,Math.PI*2);c.fill()}c.restore();}
  }
  if(elapsed<0){
    c.fillStyle='#fff';c.font='800 48px "Space Grotesk",Inter,sans-serif';c.textAlign='center';
    c.fillText(String(Math.ceil(-elapsed)),W/2,H/2);
  }else if(r.judge&&tNow-r.judge.at<460){
    const t=(tNow-r.judge.at)/460,a=Math.max(0,1-t);
    // springy pop: overshoot to ~1.15x then settle (gentle if reduced motion)
    const pop=tNow-r.judge.at,scale=motion?(pop<90?0.6+0.6*(pop/90):1.15-0.15*Math.min(1,(pop-90)/120)):1;
    const cy=hitY-58-(1-a)*20;
    c.save();c.globalAlpha=a;c.textAlign='center';c.translate(W/2,cy);c.scale(scale,scale);
    c.fillStyle=r.judge.col;c.shadowColor=r.judge.col;c.shadowBlur=motion?14:0;
    c.font='800 26px "Space Grotesk",Inter,sans-serif';
    c.fillText(r.judge.timing?r.judge.lbl+' · '+r.judge.timing:r.judge.lbl,0,0);
    c.restore();
    if(r.judge.combo>=3){c.save();c.globalAlpha=a;c.textAlign='center';
      c.fillStyle=r.judge.combo>=25?'#fbbf24':'#fff';c.font='800 16px Inter,sans-serif';
      c.fillText(r.judge.combo+' COMBO',W/2,hitY-34-(1-a)*20);c.restore();}
  }
  for(const n of r.held)if(n&&n.end>now){const yE=Math.max(0,hitY-((n.end-now)/lead)*(hitY-16)),bx=n.lane*lw+lw/2-9;c.globalAlpha=0.85;c.fillStyle=RH_LANES[n.lane];c.beginPath();c.roundRect(bx,yE,18,hitY-yE,8);c.fill();c.globalAlpha=1;c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.roundRect(n.lane*lw+8,hitY-10,lw-16,20,8);c.stroke()}
  const prog=Math.max(0,Math.min(1,elapsed/Math.max(1,r.dur)));
  c.fillStyle='#a78bfa';c.fillRect(0,0,W*prog,4);
  const hp=Math.max(0,r.hp)/100;c.fillStyle='rgba(255,255,255,.12)';c.fillRect(W-12,12,6,H-60);c.fillStyle=hp>0.5?'#5cf08a':hp>0.25?'#fbbf24':'#f87171';c.fillRect(W-12,12+(H-60)*(1-hp),6,(H-60)*hp);
}
function rhMount(){
  const rf=document.getElementById('rh-file');if(rf)rf.onchange=()=>{const f=rf.files?.[0];if(f)rhStart({key:'file:'+f.name.slice(0,60)+':'+f.size,title:f.name.replace(/\.[^.]+$/,'').slice(0,80),file:f})};
  const inp=document.getElementById('rh-q');
  if(inp){inp.oninput=()=>{RH.q=inp.value};inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();rhSearch()}}}
  const settings=app.querySelector('.rh-settings');
  if(settings)settings.ontoggle=()=>{RH.settingsOpen=settings.open};
  const checkBox=document.getElementById('rh-check-box');
  if(checkBox)checkBox.ontoggle=()=>{RH.checkOpen=checkBox.open};
  for(const button of app.querySelectorAll('[data-rh-lane]')){
    button.onclick=event=>{if(!event.detail)rhTap(Number(button.dataset.rhLane),event.timeStamp)};
  }
}
function rhHTML(){
  const r=RH.run,res=RH.result;
  if(r){
    const circles=r.mode==='circles';
    return `<div class="rh-stage${circles?' rh-circles':''}">
      <div class="kk-live-head"><b>${esc(RH.track?.title||'Anime Rhythm')}</b><div class="rh-actions row"><button type="button" class="chip" data-arc="rh-pause">${r.paused?'Resume':'Pause'}</button><button type="button" class="chip" data-arc="rh-stop">Exit</button></div></div>
      <div class="rh-hud"><div><b id="rh-score">0</b><small>Score</small></div><div><b id="rh-combo">0×</b><small>Combo</small></div><div><b id="rh-acc">100%</b><small>Accuracy</small></div></div>
      <div class="rh-playfield">
        <canvas id="rh-cv" class="rh-cv" role="img" aria-label="${circles?'Tap each circle when its ring shrinks to it.':'Four lanes. Tap when a note reaches the line.'}"></canvas>
        <div id="rh-pause-layer" class="rh-pause-layer"${r.paused?'':' hidden'}><button type="button" class="btn" data-arc="rh-pause">Resume game</button></div>
      </div>
      ${circles
        ?`<p class="mut" style="text-align:center;margin:8px 0 0;font-size:12.5px">Tap each circle when the ring closes in.<span class="has-keys"> Keys <b>D F J K</b> also hit the next circle.</span></p>`
        :`<div class="rh-pads">${RH_LANES.map((col,i)=>`<button type="button" class="rh-pad" aria-label="Lane ${i+1}, key ${RH_KEYS[i]}" data-rh-lane="${i}" style="--lc:${col}">${RH_KEYS[i]}</button>`).join('')}</div>`}
    </div>`;
  }
  if(RH.loading)return `<section class="rh-res"><b>${esc(RH.track.title)}</b><p class="mut" role="status">Preparing the rhythm track…</p><button type="button" class="chip" data-arc="rh-stop">Cancel</button></section>`;
  const resHTML=res?`<div class="rh-res" role="status"><div class="rh-grade">${res.grade}</div><b>${esc(res.title)} · ${res.score.toLocaleString()} pts${res.miss===0?' · FULL COMBO ✨':''}${res.isBest?' · New best 🎉':''}</b><div class="rh-stats"><span>Accuracy <b>${res.acc}%</b></span><span>Max combo <b>${res.maxCombo}×</b></span><span>Perfect <b>${res.perfect}</b></span><span>Great <b>${res.great}</b></span><span>Good <b>${res.good}</b></span><span>Miss <b>${res.miss}</b></span>${res.earned?`<span>+${res.earned} coins</span>`:''}</div><div class="row"><button type="button" class="btn" data-arc="rh-replay">Play again</button></div></div><div class="gap"></div>`:'';
  const diffChips=Object.entries(RH_DIFF).map(([k,d])=>`<button type="button" class="chip${RH.diff===k?' on':''}" data-arc="rh-diff" data-v="${k}" aria-pressed="${RH.diff===k}">${d.label}</button>`).join('');
  const bests=arcBest();
  const listHTML=RH.results.length?`<ul class="kk-results" style="margin-top:10px">${RH.results.map((x,i)=>{const bs=bests['rhythm:'+x.key+':'+RH.diff];return `<li><button type="button" data-arc="rh-pick" data-v="${i}">${x.art?`<img src="${esc(x.art)}" alt="" width="44" height="44" loading="lazy">`:'<span class="kk-noart">🎵</span>'}<span class="kk-rt"><b>${esc(x.title)}</b><small>${esc(x.artist)}${Number.isFinite(bs)?' · Best '+bs.toLocaleString():''}</small></span><span class="kk-sel">▶</span></button></li>`}).join('')}</ul>`:'';
  return `${resHTML}<section class="kk-card rh-setup">
    <div class="rh-intro"><div><h3>Rhythm</h3><p class="mut">Search a song, then tap the note when it hits the line. Hold long notes to the end.<span class="has-keys"> Keys <b>D F J K</b>.</span> Anime songs play full; others are short clips.</p></div></div>
    <div class="kk-searchrow"><input id="rh-q" type="search" maxlength="120" placeholder="Search songs or artists" value="${esc(RH.q)}" aria-label="Search songs or artists"><button type="button" class="btn alt" data-arc="rh-search"${RH.searching?' disabled':''}>${RH.searching?'Searching…':'Search'}</button></div>
    <div class="row"><span class="mut">Mode</span><div class="aq-levels" role="group" aria-label="Game mode">
      <button type="button" class="chip${RH.mode==='lanes'?' on':''}" data-arc="rh-mode" data-v="lanes" aria-pressed="${RH.mode==='lanes'}">⬇ Lanes</button>
      <button type="button" class="chip${RH.mode==='circles'?' on':''}" data-arc="rh-mode" data-v="circles" aria-pressed="${RH.mode==='circles'}">◎ Circles</button>
    </div></div>
    <div class="row"><span class="mut">Difficulty</span><div class="aq-levels" role="group" aria-label="Song difficulty">${diffChips}</div></div>
    ${RH.msg?`<p class="mut kk-note" role="status">${esc(RH.msg)}</p>`:''}
    ${listHTML}
    <details class="rh-settings"${RH.settingsOpen?' open':''}><summary>Sound and timing</summary>
      <p class="mut" style="margin:6px 0;font-size:12.5px">Timing syncs automatically to your device. Still feel off-beat? Tap <b>Calibrate</b> and tap the key with each beep, or nudge the notes below.</p>
      <div class="row"><button type="button" class="btn" data-arc="rh-calibrate">🎯 Calibrate timing</button>
      <button type="button" class="chip${RH.sfx?' on':''}" data-arc="rh-sfx" aria-pressed="${RH.sfx}">Tap sound</button></div>
      <div class="row" style="margin-top:8px"><button type="button" class="chip" data-arc="rh-off" data-v="20">Notes earlier</button><button type="button" class="chip" data-arc="rh-off" data-v="-20">Notes later</button><button type="button" class="chip" data-arc="rh-off" data-v="reset">Reset</button>
      <output class="mut">${RH.offset?Math.abs(RH.offset)+' ms '+(RH.offset>0?'earlier':'later'):'Original timing'}</output></div>
    </details>
    <details class="rh-settings"${RH.checkOpen?' open':''} id="rh-check-box"><summary>Device check</summary>
      <p class="mut" style="margin:6px 0;font-size:12.5px">Not sure the game will run smoothly? This checks your browser's sound, how much your device delays audio, and whether anime songs can play.</p>
      <div class="row"><button type="button" class="btn" data-arc="rh-check"${RH.checking?' disabled':''}>${RH.checking?'Checking…':'Run device check'}</button></div>
      ${RH.check?`<div class="rh-check-res" style="margin-top:10px;display:grid;gap:7px">${RH.check.map(r=>`<div class="row" style="gap:8px;align-items:flex-start;font-size:13px"><span style="font-size:15px">${r.ok===true?'✅':r.ok===false?'❌':'⚠️'}</span><span><b>${esc(r.name)}</b><br><span class="mut">${esc(r.detail)}</span></span></div>`).join('')}<p class="mut" style="font-size:12px;margin:2px 0 0">${esc(RH.checkVerdict||'')}</p></div>`:''}
    </details>
  </section>`;
}
