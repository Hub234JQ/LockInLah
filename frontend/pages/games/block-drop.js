/* ----- Block Drop: falling blocks on a 10×20 board ----- */
let BD=null;
const BD_W=10,BD_H=20,BD_SHAPES={I:[[0,1],[1,1],[2,1],[3,1]],O:[[0,0],[1,0],[0,1],[1,1]],T:[[1,0],[0,1],[1,1],[2,1]],S:[[1,0],[2,0],[0,1],[1,1]],Z:[[0,0],[1,0],[1,1],[2,1]],J:[[0,0],[0,1],[1,1],[2,1]],L:[[2,0],[0,1],[1,1],[2,1]]};
const BD_SIZE={I:4,O:2,T:3,S:3,Z:3,J:3,L:3},BD_COL={I:'#7dd3fc',O:'#fcd34d',T:'#f9a8d4',S:'#86efac',Z:'#fca5a5',J:'#a5b4fc',L:'#fdba74'};
function bdNew(){BD={board:Array.from({length:BD_H},()=>new Array(BD_W).fill('')),bag:[],cur:null,next:null,score:0,lines:0,level:1,over:false,paused:false,started:false,acc:0,last:0,raf:0,best:false};BD.next=bdTake();bdSpawn()}
function bdTake(){if(!BD.bag.length)BD.bag=shuffle(Object.keys(BD_SHAPES));return BD.bag.pop()}
function bdSpawn(){const k=BD.next;BD.next=bdTake();BD.cur={k,cells:BD_SHAPES[k].map(c=>c.slice()),x:k==='O'?4:3,y:k==='I'?-1:0};if(!bdFits(BD.cur.cells,BD.cur.x,BD.cur.y))bdEnd()}
function bdFits(cells,x,y){return cells.every(([cx,cy])=>{const X=x+cx,Y=y+cy;return X>=0&&X<BD_W&&Y<BD_H&&(Y<0||!BD.board[Y][X])})}
function bdMove(dx,dy){const c=BD.cur;if(!c||!bdFits(c.cells,c.x+dx,c.y+dy))return false;c.x+=dx;c.y+=dy;return true}
function bdRotate(dir){const c=BD.cur;if(!c||c.k==='O')return;const n=BD_SIZE[c.k],r=c.cells.map(([x,y])=>dir>0?[n-1-y,x]:[y,n-1-x]);
  for(const [kx,ky] of [[0,0],[-1,0],[1,0],[-2,0],[2,0],[0,-1]])if(bdFits(r,c.x+kx,c.y+ky)){c.cells=r;c.x+=kx;c.y+=ky;return}}
function bdSfx(kind){
  try{
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    if(!bdSfx._c)bdSfx._c=new AC();
    const c=bdSfx._c;if(c.state==='suspended')c.resume();
    const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;
    o.type=kind==='clear'?'triangle':'sine';
    const f=kind==='clear'?560:kind==='drop'?150:kind==='rot'?360:240;
    o.frequency.setValueAtTime(f,t);
    if(kind==='clear')o.frequency.exponentialRampToValueAtTime(880,t+0.14);
    if(kind==='drop')o.frequency.exponentialRampToValueAtTime(75,t+0.09);
    g.gain.setValueAtTime(kind==='clear'?0.12:0.06,t);
    g.gain.exponentialRampToValueAtTime(0.001,t+(kind==='clear'?0.18:0.07));
    o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+0.2);
  }catch{}
}
function bdLock(){
  const c=BD.cur;for(const [cx,cy] of c.cells){const Y=c.y+cy;if(Y<0){bdEnd();return}BD.board[Y][c.x+cx]=c.k}
  if(!BD._fx)BD._fx={parts:[],pop:null,shake:0,combo:0};
  const clearedRows=[];
  for(let y=BD_H-1;y>=0;y--)if(BD.board[y].every(Boolean)){clearedRows.push(y);BD.board.splice(y,1);BD.board.unshift(new Array(BD_W).fill(''));y++}
  const n=clearedRows.length;
  BD.holdUsed=false;
  if(n){
    BD._fx.combo=(BD._fx.combo||0)+1;
    const bonus=BD._fx.combo>1?BD._fx.combo*50*BD.level:0;
    BD.lines+=n;BD.score+=[0,100,300,500,800][n]*BD.level+bonus;BD.level=1+Math.floor(BD.lines/10);
    BD._fx.shake=n>=4?9:5;
    const lbls=['','SINGLE','DOUBLE!','TRIPLE!!','TETRIS!!!'];
    BD._fx.pop={text:lbls[n]+(BD._fx.combo>1?` ×${BD._fx.combo}`:''),y:Math.max(120,clearedRows[0]*30),life:1};
    for(const ry of clearedRows){
      for(let x=0;x<BD_W;x++){
        for(let p=0;p<3;p++)BD._fx.parts.push({x:x*30+15,y:ry*30+15,vx:(Math.random()-0.5)*7,vy:-1.5-Math.random()*5,col:['#f472b6','#60a5fa','#34d399','#fbbf24'][p%4],life:1});
      }
    }
    bdSfx('clear');
  }else{
    BD._fx.combo=0;
    bdSfx('drop');
  }
  bdSpawn();
}
function bdHold(){
  if(!BD||BD.over||!BD.started||BD.paused||BD.holdUsed||!BD.cur)return;
  const curK=BD.cur.k;
  if(BD.hold){
    const k=BD.hold;BD.hold=curK;
    BD.cur={k,cells:BD_SHAPES[k].map(p=>[...p]),x:3,y:0};
  }else{
    BD.hold=curK;bdSpawn();
  }
  BD.holdUsed=true;bdSfx('rot');bdDraw();
}
function bdEnd(){BD.over=true;BD.cur=null;BD.best=arcSaveBest('blocks',BD.score,false);if(VIEW==='arcade'&&ARC.game==='blocks')arcPage()}
const bdSpeed=()=>Math.max(90,800-(BD.level-1)*70);
function bdAct(a){
  if(!BD||BD.over||!BD.started)return;
  if(a==='pause'){BD.paused=!BD.paused;BD.last=0;bdStats();return}
  if(BD.paused)return;
  if(a==='hold'){bdHold();return}
  if(a==='left'){if(bdMove(-1,0))bdSfx('move')}
  else if(a==='right'){if(bdMove(1,0))bdSfx('move')}
  else if(a==='rot'){bdRotate(1);bdSfx('rot')}
  else if(a==='rotl'){bdRotate(-1);bdSfx('rot')}
  else if(a==='down'){if(bdMove(0,1))BD.score+=1;else bdLock();BD.acc=0}
  else if(a==='drop'){let n=0;while(bdMove(0,1))n++;BD.score+=n*2;if(!BD._fx)BD._fx={parts:[],pop:null,shake:0,combo:0};BD._fx.shake=4;bdLock();BD.acc=0}
  bdDraw();bdStats();
}
function bdLoop(t){
  if(!BD||VIEW!=='arcade'||ARC.game!=='blocks'){if(BD)BD.raf=0;return}
  if(!BD.over&&!BD.paused&&BD.started){if(BD.last)BD.acc+=t-BD.last;BD.last=t;while(BD.acc>=bdSpeed()&&!BD.over){BD.acc-=bdSpeed();if(!bdMove(0,1))bdLock()}bdDraw();bdStats()}else BD.last=0;
  BD.raf=requestAnimationFrame(bdLoop);
}
function bdHTML(){
  if(!BD)bdNew();const b=BD,best=arcBest().blocks;
  return `<div class="bd-wrap"><canvas class="bd-cv" id="bd-cv" width="300" height="600" aria-label="Block Drop board" role="img"></canvas>
    <div class="bd-side"><span class="mut" style="font-size:13px">Next</span><canvas id="bd-next" width="96" height="96" aria-hidden="true"></canvas>
      <span class="mut" style="font-size:13px">Hold</span><canvas id="bd-hold" width="96" height="64" aria-hidden="true" style="border-radius:8px;border:1px solid var(--line);background:#0f1420"></canvas>
      <div class="arc-stats" style="flex-direction:column;align-items:flex-start;gap:4px"><span>Score <b id="bd-score">${b.score}</b></span><span>Lines <b id="bd-lines">${b.lines}</b></span><span>Level <b id="bd-level">${b.level}</b></span>${Number.isFinite(best)?`<span>Best <b>${best}</b></span>`:''}</div>
      ${!b.started||b.over?`<button class="btn" data-arc="bd-start">${b.over?'Play again':'Start'}</button>`:`<button class="btn alt" data-arc="bd-key" data-v="pause" id="bd-pause">${b.paused?'▶ Resume':'⏸ Pause'}</button><button class="chip" data-arc="bd-start">↻ Restart</button>`}</div></div>
    ${b.over?`<p class="arc-msg${b.best&&b.score?' win':''}" role="status" style="text-align:center">Game over: ${b.score} points, ${b.lines} line${b.lines===1?'':'s'}.${b.best&&b.score?' New best score 🎉':''}</p>`:''}
    <div class="bd-pad" aria-label="Controls"><button data-arc="bd-key" data-v="left" aria-label="Move left">◀</button><button data-arc="bd-key" data-v="rot" aria-label="Turn">⟳</button><button data-arc="bd-key" data-v="right" aria-label="Move right">▶</button><button data-arc="bd-key" data-v="hold" aria-label="Hold">Hold</button><button data-arc="bd-key" data-v="drop" aria-label="Drop">⤓</button></div>
    <p class="mut" style="margin:8px 0 0;font-size:12.5px;text-align:center"><span class="by-keys">Keys: ← → move, ↑ or X turn, C hold, ↓ down, Space drop, P pause.</span><span class="by-touch">Swipe the board to move or drop. Tap it to turn.</span></p>`;
}
function bdStats(){for(const [id,v] of [['bd-score',BD.score],['bd-lines',BD.lines],['bd-level',BD.level]]){const e=document.getElementById(id);if(e)e.textContent=v}const p=document.getElementById('bd-pause');if(p)p.textContent=BD.paused?'▶ Resume':'⏸ Pause'}
function bdCell(ctx,x,y,s,col,ghost){
  if(ghost){ctx.strokeStyle=col;ctx.globalAlpha=0.55;ctx.lineWidth=2;ctx.strokeRect(x*s+3,y*s+3,s-6,s-6);ctx.globalAlpha=1;return}
  ctx.fillStyle=col;ctx.fillRect(x*s+1,y*s+1,s-2,s-2);
  ctx.fillStyle='rgba(255,255,255,.32)';ctx.fillRect(x*s+1,y*s+1,s-2,4);ctx.fillRect(x*s+1,y*s+1,3,s-2);
  ctx.fillStyle='rgba(0,0,0,.28)';ctx.fillRect(x*s+1,y*s+s-4,s-2,3);ctx.fillRect(x*s+s-4,y*s+1,3,s-2);
}
function bdDraw(){
  const cv=document.getElementById('bd-cv');if(!cv||!BD)return;const ctx=cv.getContext('2d'),s=30;
  const fx=BD._fx||(BD._fx={parts:[],pop:null,shake:0,combo:0});
  ctx.save();
  if(fx.shake>0.2){const sh=fx.shake;ctx.translate((Math.random()-0.5)*sh,(Math.random()-0.5)*sh);fx.shake*=0.78}else fx.shake=0;
  ctx.fillStyle='#0d1220';ctx.fillRect(0,0,300,600);ctx.strokeStyle='rgba(255,255,255,.045)';ctx.lineWidth=1;
  for(let x=1;x<BD_W;x++){ctx.beginPath();ctx.moveTo(x*s,0);ctx.lineTo(x*s,600);ctx.stroke()}for(let y=1;y<BD_H;y++){ctx.beginPath();ctx.moveTo(0,y*s);ctx.lineTo(300,y*s);ctx.stroke()}
  BD.board.forEach((row,y)=>row.forEach((k,x)=>{if(k)bdCell(ctx,x,y,s,BD_COL[k])}));
  const c=BD.cur;if(c){let gy=c.y;while(bdFits(c.cells,c.x,gy+1))gy++;for(const [cx,cy] of c.cells)if(gy+cy>=0)bdCell(ctx,c.x+cx,gy+cy,s,BD_COL[c.k],true);for(const [cx,cy] of c.cells)if(c.y+cy>=0)bdCell(ctx,c.x+cx,c.y+cy,s,BD_COL[c.k])}
  for(let i=fx.parts.length-1;i>=0;i--){const p=fx.parts[i];p.x+=p.vx;p.y+=p.vy;p.vy+=0.22;p.life-=0.032;if(p.life<=0){fx.parts.splice(i,1);continue}ctx.globalAlpha=p.life;ctx.fillStyle=p.col;ctx.fillRect(p.x-3,p.y-3,6,6)}
  ctx.globalAlpha=1;
  if(fx.pop&&fx.pop.life>0){ctx.save();ctx.globalAlpha=fx.pop.life;ctx.font='800 22px Inter,sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.shadowColor='#f472b6';ctx.shadowBlur=14;ctx.fillText(fx.pop.text,150,fx.pop.y);ctx.restore();fx.pop.y-=0.9;fx.pop.life-=0.025}
  ctx.restore();
  if(!BD.started||BD.paused){ctx.fillStyle='rgba(13,18,32,.72)';ctx.fillRect(0,0,300,600);ctx.fillStyle='#fff';ctx.font='700 22px Inter,sans-serif';ctx.textAlign='center';ctx.fillText(BD.paused?'Paused':'Press Start',150,300)}
  const nv=document.getElementById('bd-next');if(nv){const n=nv.getContext('2d'),k=BD.next,ns=20,sz=BD_SIZE[k];n.fillStyle='#0d1220';n.fillRect(0,0,96,96);n.save();n.translate((96-sz*ns)/2,(96-sz*ns)/2+(k==='I'?-ns/2:0));for(const [x,y] of BD_SHAPES[k])bdCell(n,x,y,ns,BD_COL[k]);n.restore()}
  const hv=document.getElementById('bd-hold');if(hv){const n=hv.getContext('2d');n.fillStyle='#0d1220';n.fillRect(0,0,96,64);if(BD.hold){const k=BD.hold,ns=16,sz=BD_SIZE[k];n.save();n.translate((96-sz*ns)/2,(64-sz*ns)/2+(k==='I'?-ns/2:0));for(const [x,y] of BD_SHAPES[k])bdCell(n,x,y,ns,BD_COL[k]);n.restore()}}
}
function bdMount(){
  bdDraw();
  const cv=document.getElementById('bd-cv');
  if(cv&&!cv._bdTouch){
    cv._bdTouch=true;let sx=0,sy=0,moved=false;
    cv.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;moved=false});
    cv.addEventListener('pointermove',e=>{
      if(!BD?.started||BD.paused||BD.over||!(e.buttons||e.pointerType==='touch'))return;
      const dx=e.clientX-sx,dy=e.clientY-sy;
      if(Math.abs(dx)>24){bdAct(dx>0?'right':'left');sx=e.clientX;moved=true}
      else if(dy>48){bdAct('drop');sy=e.clientY;moved=true}
    });
    cv.addEventListener('pointerup',e=>{if(!moved&&BD?.started&&!BD.paused&&!BD.over&&Math.hypot(e.clientX-sx,e.clientY-sy)<12)bdAct('rot')});
  }
  if(!BD.raf)BD.raf=requestAnimationFrame(bdLoop);
}
