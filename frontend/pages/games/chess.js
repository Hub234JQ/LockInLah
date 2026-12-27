/* ---------- Chess: play the computer or a friend on the same device ---------- */
/* our own flat pieces, drawn as shapes: letters for chess pieces look different, or turn into emoji, on every phone */
const CH_BASE='<path d="M11 39.8h23v-3a3 3 0 0 0-3-3H14a3 3 0 0 0-3 3z"/>';
const CH_FLAT={
  P:'<path d="M15.2 33.8c.8-5.4 4.3-7.2 4.7-12.6h5.2c.4 5.4 3.9 7.2 4.7 12.6z"/><path d="M16.4 19h12.2v3H16.4z"/><circle cx="22.5" cy="13.4" r="5.8"/>',
  R:'<path d="M14.2 33.8l2.3-3.6V20.4h12v9.8l2.3 3.6z"/><path d="M12.2 8.4h4.9v3.4h3V8.4h4.8v3.4h3V8.4h4.9v8.4l-4 3.6H16.2l-4-3.6z"/>',
  N:'<path d="M14.4 33.8c-.3-6 3.2-8.9 6.5-12.4-2.9.6-5 .9-6.4 3-1.1 1.7-3.2 2-4.4.5-1.3-1.5-.8-3.2.3-4.9 2-3 3.3-6.4 5.7-8.7l-.4-5.1 5.2 3.1c8.3.4 12.6 6.7 12.8 14.3.1 4-.6 6.8-1 10.2z"/><path class="d" d="M18.4 14.6h.1M27.4 14.4c2.6 2.6 3.5 6.2 3.3 10.4"/>',
  B:'<path d="M17 33.8l1.7-4.3h7.6l1.7 4.3z"/><path d="M22.5 9.8c5.2 3.9 8.2 8 8.2 12.4 0 3.4-1.9 5.8-4.4 7.3h-7.6c-2.5-1.5-4.4-3.9-4.4-7.3 0-4.4 3-8.5 8.2-12.4z"/><circle cx="22.5" cy="7.8" r="2.5"/><path class="d" d="M22.5 16.6v7.6M18.7 20h7.6"/>',
  Q:'<path d="M9.4 14.6l4.5 19.2h17.2l4.5-19.2-6.6 7.6-1.4-11.4-5.1 10.4-5.1-10.4L16 22.2z"/><circle cx="8.9" cy="12.6" r="2.4"/><circle cx="17" cy="8.8" r="2.4"/><circle cx="28" cy="8.8" r="2.4"/><circle cx="36.1" cy="12.6" r="2.4"/><path class="d" d="M15.6 29.4h13.8"/>',
  K:'<path d="M21 4.6h3v3.1h3.1v3H24v4h-3v-4h-3.1v-3H21z"/><path d="M22.5 14c2.5 0 4.3 1.6 4.7 3.8 4.9-2.7 10.4.1 9.8 5.4-.4 3.8-3.7 6.2-5.1 10.6H13.1c-1.4-4.4-4.7-6.8-5.1-10.6-.6-5.3 4.9-8.1 9.8-5.4.4-2.2 2.2-3.8 4.7-3.8z"/><path class="d" d="M22.5 19.6v9.8M14.6 29.4h15.8"/>'
};
function chFlat(piece){const f=CH_FLAT[piece?.[1]?.toUpperCase()];return f?`<svg class="chp ${piece[0]}" viewBox="0 0 45 45" aria-hidden="true">${CH_BASE}${f}</svg>`:''}
const CH_PIECE_STYLE='amlq-ch-piece-style';
const CH_PIECE_NAMES={K:'King',Q:'Queen',R:'Rook',B:'Bishop',N:'Knight',P:'Pawn'};
const CH_CROWNS={
  K:'<path d="M23 7v12M17 13h12M13 25l4-7h12l4 7"/>',
  Q:'<path d="M12 24l-3-12 9 5 5-9 5 9 9-5-3 12z"/>',
  R:'<path d="M13 24v-12h5v5h4v-5h4v5h4v-5h5v12z"/>',
  B:'<path d="M15 23q0-7 8-15 9 8 9 15zM25 14l-4 6"/>',
  N:'<path d="M11 24l3-10 6 3 6-7 9 2-2 12zM24 17h1"/>',
  P:'<path d="M15 24q1-11 8-11 8 0 9 11z"/><circle cx="23" cy="11" r="3"/>'
};
function chPiece(piece){
  if(ls.get(CH_PIECE_STYLE,'classic')!=='anime')return chFlat(piece);
  const ink=piece[0]==='w'?'#542d63':'#f7d8fe',body=piece[0]==='w'?'#fff2f8':'#42305f',accent=piece[0]==='w'?'#f7a1c5':'#7856a7';
  return `<svg aria-hidden="true" viewBox="0 0 46 50" fill="none"><g stroke="${ink}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
    <path fill="${body}" d="M8 32c0-9 6-14 15-14s15 5 15 14-6 13-15 13S8 41 8 32z"/>
    <g fill="${accent}">${CH_CROWNS[piece[1]]}</g><path d="M17 32v2m12-2v2m-8 3q2 2 4 0"/>
    <path stroke="${accent}" stroke-width="3" d="M12 36h2m18 0h2"/></g></svg>`;
}
const CH_VAL={P:100,N:320,B:330,R:500,Q:900,K:0},CH_WIN_COINS=300,CH_DRAW_COINS=50;
let CH=null;
const CH_THEMES={classic:['Wood','#ecd9b9','#ae8a68'],green:['Green','#eeeed2','#769656'],blue:['Ocean','#dee3e6','#7c97b0'],purple:['Purple','#e8dff5','#9a7fc0'],night:['Night','#a3adbf','#5d6b84'],
  /* anime-style boards: [name, light, dark, piece colours, effect class] */
  sakura:['🌸 Sakura','#ffe6ee','#f0a3bb','--pw:#fffafc;--pws:#8a3155;--pb:#5a1835;--pbsh:0 1px 2px rgba(255,255,255,.6)','sakura'],
  neon:['🌃 Neon Tokyo','#3a2f6b','#1d1640','--pw:#e9fbff;--pws:#00c8ff;--pwsh:0 0 8px #00e1ff;--pb:#ff4fd8;--pbsh:0 0 8px #ff4fd8','neon'],
  sunset:['🌅 Summer sunset','#ffe4bd','#e9876a','--pw:#fffdf6;--pws:#7a3518;--pb:#3b1630','sunset'],
  sky:['☁️ Blue sky','#eef8ff','#86bfeb','--pw:#ffffff;--pws:#1f4f7a;--pb:#173a5c','sky']};
const CH_SOUND_KEY='amlq-ch-sound';let chAC=null;
/* small synth sounds, no files needed */
function chSound(kind){
  if(lsr(CH_SOUND_KEY,true)===false)return;
  try{chAC=chAC||new (window.AudioContext||window.webkitAudioContext)();if(chAC.state==='suspended')chAC.resume();
    const t0=chAC.currentTime;
    const tone=(f,at,dur,type='triangle',vol=.28,to)=>{const o=chAC.createOscillator(),g=chAC.createGain();o.type=type;o.frequency.setValueAtTime(f,t0+at);if(to)o.frequency.exponentialRampToValueAtTime(to,t0+at+dur);
      g.gain.setValueAtTime(.0001,t0+at);g.gain.exponentialRampToValueAtTime(vol,t0+at+.008);g.gain.exponentialRampToValueAtTime(.0001,t0+at+dur);o.connect(g);g.connect(chAC.destination);o.start(t0+at);o.stop(t0+at+dur+.02)};
    const knock=(at,f=210,vol=.35)=>{tone(f,at,.09,'triangle',vol,f*.55);tone(f*3.1,at,.03,'sine',vol*.25)};
    if(kind==='move')knock(0);
    else if(kind==='capture'){knock(0,260,.4);knock(.06,170,.3)}
    else if(kind==='castle'){knock(0);knock(.11,190)}
    else if(kind==='check'){knock(0);tone(660,.04,.12,'sine',.18);tone(880,.15,.18,'sine',.18)}
    else if(kind==='select')tone(520,0,.04,'sine',.08);
    else if(kind==='win')[523,659,784,1047].forEach((f,i)=>tone(f,i*.11,.25,'sine',.22));
    else if(kind==='lose')[392,330,262].forEach((f,i)=>tone(f,i*.16,.3,'sine',.2));
    else if(kind==='draw'){tone(440,0,.22,'sine',.18);tone(440,.2,.3,'sine',.14)}
  }catch(e){}
}
/* slide the moved piece (and the rook when castling) from its old square */
function chAnimate(st){
  const a=st.anim;if(!a||a.done)return;a.done=true;
  const board=document.querySelector('.ch-board');if(!board)return;
  const cell=i=>board.querySelector(`.ch-sq[data-v="${i}"]`);
  if(a.cap!=null)cell(a.cap)?.classList.add('gone');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  for(const[from,to]of a.paths){const f=cell(from),t=cell(to),pc=t?.querySelector('.pc');if(!f||!pc)continue;
    const fr=f.getBoundingClientRect(),tr=t.getBoundingClientRect();
    pc.classList.add('mv');pc.style.transform=`translate(${fr.left-tr.left}px,${fr.top-tr.top}px)`;pc.style.transition='none';
    requestAnimationFrame(()=>requestAnimationFrame(()=>{pc.style.transition='transform .22s cubic-bezier(.3,.7,.3,1)';pc.style.transform='';
      pc.addEventListener('transitionend',()=>{pc.classList.remove('mv');pc.classList.add('land')},{once:true})}));
  }
}
/* chess clock: minutes per side (0 = off); runs only while the chess page is open */
const CH_CLOCK_KEY='amlq-ch-clock',chFmt=ms=>{const s=Math.ceil(Math.max(0,ms)/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
tickWhile(()=>{const st=CH;if(!st)return;
  if(!st.clock||!st.started||st.over||st.mode==='online'||VIEW!=='chess'||document.hidden){st.tickAt=0;return}
  const now=Date.now();if(st.tickAt)st.clock[st.turn]=Math.max(0,st.clock[st.turn]-(now-st.tickAt));st.tickAt=now;
  if(st.clock[st.turn]<=0){st.over=(st.turn==='w'?'Black':'White')+' wins on time';st.thinking=false;chessPage();return}
  for(const c of['w','b']){const el=document.querySelector(`.ch-time[data-c="${c}"]`);if(el){el.textContent=chFmt(st.clock[c]);el.classList.toggle('low',st.clock[c]<20000)}}
},250,()=>CH&&CH.clock&&CH.started&&!CH.over&&CH.mode!=='online'&&VIEW==='chess',()=>{if(CH)CH.tickAt=0});
const CH_THEME_KEY='amlq-ch-theme',CH_SIDE_KEY='amlq-ch-side',CH_BRAIN_KEY='amlq-ch-brain',CH_BRAIN_MAX=2500;
const chBrain=()=>Object.assign({g:0,w:0,l:0,d:0,p:{}},lsr(CH_BRAIN_KEY,{}));
/* Learning level gets deeper as it plays more games */
const chBrainDepth=br=>br.g<3?2:br.g<10?3:4;
const chDepth=st=>st.level===4?chBrainDepth(chBrain()):[0,1,2,4][st.level];
const chWinCoins=st=>st.level===4?100+100*chDepth(st):Math.round(CH_WIN_COINS*st.level/2);
function chKey(st){const s=st.b.map(x=>x||'..').join('')+st.turn+(st.castle.wK?1:0)+(st.castle.wQ?1:0)+(st.castle.bK?1:0)+(st.castle.bQ?1:0);let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(36)}
/* after a game, every position is scored for the side that moved into it: +1 if that side won, -1 if it lost */
function chLearn(st,winner){
  const br=chBrain();br.g++;const ai=st.you==='w'?'b':'w';
  if(!winner)br.d++;else if(winner===ai)br.w++;else br.l++;
  for(const t of st.trail){const r=!winner?0:t.by===winner?1:-1;if(!r)continue;const v=Math.max(-9,Math.min(9,(br.p[t.k]||0)+r));if(v)br.p[t.k]=v;else delete br.p[t.k]}
  const keys=Object.keys(br.p);if(keys.length>CH_BRAIN_MAX)for(const k of keys.slice(0,keys.length-CH_BRAIN_MAX))delete br.p[k];
  localStorage.setItem(CH_BRAIN_KEY,JSON.stringify(br));
}
function chNew(mode,level){
  if(CH?.online)chOnlineStop();
  stopChessEngine();
  const back=['R','N','B','Q','K','B','N','R'],b=Array(64).fill(null);
  for(let i=0;i<8;i++){b[i]='b'+back[i];b[8+i]='bP';b[48+i]='wP';b[56+i]='w'+back[i]}
  const pick=lsr(CH_SIDE_KEY,'w'),you=pick==='r'?(Math.random()<.5?'w':'b'):pick==='b'?'b':'w';
  const m=mode||CH?.mode||'ai',mins=m==='online'?0:(+lsr(CH_CLOCK_KEY,0)||0);
  CH={mode:m,level:level||CH?.level||2,you,clock:mins?{w:mins*60000,b:mins*60000}:null,tickAt:0,started:false,trail:[],marks:[],b,turn:'w',castle:{wK:1,wQ:1,bK:1,bQ:1},ep:-1,sel:-1,moves:[],last:null,hist:[],over:'',thinking:false,paid:false};
}
const chRC=i=>[i>>3,i&7],chOn=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
function chAttacked(st,sq,by){
  const b=st.b,[r,c]=chRC(sq);
  const pr=by==='w'?r+1:r-1;for(const dc of[-1,1])if(chOn(pr,c+dc)&&b[pr*8+c+dc]===by+'P')return true;
  for(const[dr,dc]of[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]])if(chOn(r+dr,c+dc)&&b[(r+dr)*8+c+dc]===by+'N')return true;
  for(const[dr,dc]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]])if(chOn(r+dr,c+dc)&&b[(r+dr)*8+c+dc]===by+'K')return true;
  for(const[dr,dc,t]of[[1,0,'RQ'],[-1,0,'RQ'],[0,1,'RQ'],[0,-1,'RQ'],[1,1,'BQ'],[1,-1,'BQ'],[-1,1,'BQ'],[-1,-1,'BQ']]){
    let rr=r+dr,cc=c+dc;while(chOn(rr,cc)){const x=b[rr*8+cc];if(x){if(x[0]===by&&t.includes(x[1]))return true;break}rr+=dr;cc+=dc}
  }
  return false;
}
function chPseudo(st,side){
  const b=st.b,out=[],foe=side==='w'?'b':'w',dir=side==='w'?-1:1;
  for(let i=0;i<64;i++){const x=b[i];if(!x||x[0]!==side)continue;const[r,c]=chRC(i),t=x[1];
    const add=(to,extra)=>out.push({from:i,to,...extra});
    if(t==='P'){
      const r1=r+dir,last=side==='w'?0:7;
      const pawnMove=to=>{if(r1===last)for(const promo of ['Q','R','B','N'])add(to,{promo});else add(to)};
      if(chOn(r1,c)&&!b[r1*8+c]){pawnMove(r1*8+c);const start=side==='w'?6:1;if(r===start&&!b[(r+2*dir)*8+c])add((r+2*dir)*8+c,{double:1})}
      for(const dc of[-1,1]){if(!chOn(r1,c+dc))continue;const to=r1*8+c+dc;if(b[to]&&b[to][0]===foe)pawnMove(to);else if(to===st.ep)add(to,{epCap:r*8+c+dc})}
    }else if(t==='N'||t==='K'){
      const steps=t==='N'?[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]]:[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
      for(const[dr,dc]of steps)if(chOn(r+dr,c+dc)){const to=(r+dr)*8+c+dc;if(!b[to]||b[to][0]===foe)add(to)}
      if(t==='K'&&!chAttacked(st,i,foe)){const home=side==='w'?60:4;if(i===home){
        if(st.castle[side+'K']&&!b[i+1]&&!b[i+2]&&b[i+3]===side+'R'&&!chAttacked(st,i+1,foe)&&!chAttacked(st,i+2,foe))add(i+2,{castle:'K'});
        if(st.castle[side+'Q']&&!b[i-1]&&!b[i-2]&&!b[i-3]&&b[i-4]===side+'R'&&!chAttacked(st,i-1,foe)&&!chAttacked(st,i-2,foe))add(i-2,{castle:'Q'});
      }}
    }else{
      const dirs=t==='R'?[[1,0],[-1,0],[0,1],[0,-1]]:t==='B'?[[1,1],[1,-1],[-1,1],[-1,-1]]:[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
      for(const[dr,dc]of dirs){let rr=r+dr,cc=c+dc;while(chOn(rr,cc)){const to=rr*8+cc;if(b[to]){if(b[to][0]===foe)add(to);break}add(to);rr+=dr;cc+=dc}}
    }
  }
  return out;
}
function chApply(st,m){
  const b=st.b.slice(),x=b[m.from],side=x[0],castle={...st.castle};
  b[m.to]=m.promo?side+m.promo:x;b[m.from]=null;
  if(m.epCap!=null)b[m.epCap]=null;
  if(m.castle==='K'){b[m.from+1]=b[m.from+3];b[m.from+3]=null}
  if(m.castle==='Q'){b[m.from-1]=b[m.from-4];b[m.from-4]=null}
  if(x[1]==='K'){castle[side+'K']=0;castle[side+'Q']=0}
  for(const[sq,k]of[[63,'wK'],[56,'wQ'],[7,'bK'],[0,'bQ']])if(m.from===sq||m.to===sq)castle[k]=0;
  return {...st,b,castle,turn:side==='w'?'b':'w',ep:m.double?(m.from+m.to)/2:-1};
}
function chLegal(st,side=st.turn){const foe=side==='w'?'b':'w';return chPseudo(st,side).filter(m=>{const n=chApply(st,m);return !chAttacked(n,n.b.indexOf(side+'K'),foe)})}
function chEval(st){let v=0;for(let i=0;i<64;i++){const x=st.b[i];if(!x)continue;const[r,c]=chRC(i);let s=CH_VAL[x[1]]+((x[1]==='N'||x[1]==='B'||x[1]==='P')?(3.5-Math.abs(3.5-c))*4+(3.5-Math.abs(3.5-r))*3:0);if(x[1]==='P')s+=(x[0]==='w'?6-r:r-1)*6;v+=x[0]==='w'?s:-s}return v}
function chSearch(st,depth,alpha,beta){
  const moves=chLegal(st);
  if(!moves.length)return chAttacked(st,st.b.indexOf(st.turn+'K'),st.turn==='w'?'b':'w')?-99999-depth:0;
  if(!depth)return (st.turn==='w'?1:-1)*chEval(st);
  moves.sort((a,b)=>(st.b[b.to]?CH_VAL[st.b[b.to][1]]:0)-(st.b[a.to]?CH_VAL[st.b[a.to][1]]:0));
  for(const m of moves){const v=-chSearch(chApply(st,m),depth-1,-beta,-alpha);if(v>alpha)alpha=v;if(alpha>=beta)break}
  return alpha;
}
function chBest(st,depth,brain){
  let best=null,bestV=-Infinity;const moves=shuffle(chLegal(st)),bonus=brain?40:0,room=bonus*9;
  for(const m of moves){const n=chApply(st,m);let v=-chSearch(n,depth-1,-Infinity,-(bestV-2*room));if(brain)v+=(brain.p[chKey(n)]||0)*bonus;if(v>bestV){bestV=v;best=m}}
  return best;
}
/* king against king, with at most one bishop or knight, or bishops that all stand on one colour: nobody can win */
function chTooFew(b){
  const rest=b.map((x,i)=>x&&x[1]!=='K'?[x[1],((i>>3)+(i&7))%2]:0).filter(Boolean);
  return !rest.length||rest.length===1&&'BN'.includes(rest[0][0])||rest.every(([p,c])=>p==='B'&&c===rest[0][1]);
}
/* a game with the computer or on one device also ends when nothing new can happen */
function chStale(st){
  if(st.trail.length&&st.trail.filter(x=>x.k===st.trail.at(-1).k).length>=3)return 'Draw (same position three times)';
  let calm=0;for(let i=st.hist.length-1;i>=0&&/^[KQRBNO]/.test(st.hist[i].notation)&&!st.hist[i].notation.includes('×');i--)calm++;
  return calm>=100?'Draw (50 moves each without a capture or pawn move)':'';
}
function chPositionStatus(st){
  const moves=chLegal(st),inCheck=chAttacked(st,st.b.indexOf(st.turn+'K'),st.turn==='w'?'b':'w');
  const result=!moves.length?(inCheck?(st.turn==='w'?'Black':'White')+' wins by checkmate':'Draw (stalemate)'):chTooFew(st.b)?'Draw (not enough pieces left to win)':'';
  return {inCheck,moves,result};
}
function chStatus(){
  const st=CH,{inCheck,moves,result}=chPositionStatus(st);
  if(!st.over)st.over=result||(st.mode==='online'?'':chStale(st));
  if(st.over&&!st.paid&&st.mode==='ai'){st.paid=true;const winner=st.over.startsWith('White')?'w':st.over.startsWith('Black')?'b':'';
    st.earned=winner===st.you?addCoins(chWinCoins(st)):!winner?addCoins(CH_DRAW_COINS):0;chLearn(st,winner)}
  if(st.over&&!st.sounded){st.sounded=true;chSave();const w=st.over.startsWith('White')?'w':st.over.startsWith('Black')?'b':'';st.glow=st.mode==='2p'?!!w:w===st.you;setTimeout(()=>chSound(!w?'draw':st.mode==='2p'||w===st.you?'win':'lose'),260)}
  return {inCheck,moves};
}
const chSquare=i=>'abcdefgh'[i%8]+(8-(i>>3));
function chHistoryEntry(st,m){
  const piece=st.b[m.from][1],took=!!st.b[m.to]||m.epCap!=null;
  const notation=m.castle?(m.castle==='K'?'O-O':'O-O-O'):(piece==='P'?'':piece)+chSquare(m.from)+(took?'×':'–')+chSquare(m.to)+(m.promo?'='+m.promo:'');
  return {b:st.b,turn:st.turn,castle:st.castle,ep:st.ep,last:st.last,notation};
}
function chMove(m){
  const by=CH.turn,took=!!CH.b[m.to]||m.epCap!=null;
  CH.hist.push(chHistoryEntry(CH,m));
  const paths=[[m.from,m.to]];if(m.castle==='K')paths.push([m.from+3,m.from+1]);if(m.castle==='Q')paths.push([m.from-4,m.from-1]);
  Object.assign(CH,chApply(CH,m),{sel:-1,moves:[],last:m,marks:[],queueFrom:null});CH.anim={paths,cap:took?(m.epCap??m.to):null};CH.trail.push({k:chKey(CH),by});
  chSound(chAttacked(CH,CH.b.indexOf(CH.turn+'K'),by)?'check':took?'capture':m.castle?'castle':'move');
  chSave();
}
/* An unfinished game is kept on this device as its list of moves, so a reload or another page does not lose it */
const CH_SAVED='rq-chess';
function chSave(){
  const st=CH;if(!st||st.mode==='online')return;
  try{
    if(!st.started||st.over||!st.hist.length)return localStorage.removeItem(CH_SAVED);
    localStorage.setItem(CH_SAVED,JSON.stringify({mode:st.mode,level:st.level,you:st.you,clock:st.clock,moves:[...st.hist.slice(1).map(h=>h.last),st.last].map(m=>[m.from,m.to,m.promo||''])}));
  }catch{}
}
function chLoad(){
  let s;try{s=JSON.parse(localStorage.getItem(CH_SAVED))}catch{}
  if(!s||!['ai','2p'].includes(s.mode)||!Array.isArray(s.moves)||!s.moves.length||s.moves.length>600)return false;
  chNew(s.mode,[1,2,3,4].includes(s.level)?s.level:2);
  const st=CH,ms=x=>Math.min(6e5,Math.max(1000,+x||0));st.you=s.you==='b'?'b':'w';st.clock=s.clock?{w:ms(s.clock.w),b:ms(s.clock.b)}:null;
  for(const [from,to,promo] of s.moves){
    const m=chLegal(st).find(x=>x.from===from&&x.to===to&&(x.promo||'')===promo);if(!m){CH=null;return false}
    const by=st.turn;st.hist.push(chHistoryEntry(st,m));Object.assign(st,chApply(st,m),{last:m});st.trail.push({k:chKey(st),by});
  }
  st.started=true;return true;
}
addEventListener('pagehide',chSave);
/* unpkg: jsDelivr refuses this package (over its 150 MB limit) */
const STOCKFISH='https://unpkg.com/stockfish@17.1.0/src/stockfish-17.1-lite-single-03e3232';
let chessEngine=null;
function stopChessEngine(){
  if(!chessEngine)return;
  const engine=chessEngine;chessEngine=null;
  engine.pending?.(null);engine.worker.terminate();URL.revokeObjectURL(engine.url);
}
function chEngineMove(st){
  if(!window.Worker||st.engineUnavailable)return Promise.resolve(null);
  return new Promise(resolve=>{
    try{
      const first=!chessEngine;
      if(!chessEngine){
        const url=URL.createObjectURL(new Blob([`importScripts("${STOCKFISH}.js");`],{type:'text/javascript'}));
        try{chessEngine={url,worker:new Worker(url+'#'+encodeURIComponent(STOCKFISH+'.wasm')),pending:null}}
        catch(error){URL.revokeObjectURL(url);throw error}
      }
      const engine=chessEngine,worker=engine.worker;
      const fail=()=>{if(chessEngine===engine){st.engineUnavailable=true;stopChessEngine()}};
      const timeout=setTimeout(fail,first?25000:6500);
      engine.pending=move=>{clearTimeout(timeout);engine.pending=null;resolve(move)};
      worker.onerror=fail;
      worker.onmessage=({data})=>{
        const match=/^bestmove ([a-h][1-8])([a-h][1-8])([qrbn])?/i.exec(data);
        if(!match)return;
        const [,from,to,promo]=match;
        engine.pending?.(chLegal(st).find(m=>chSquare(m.from)===from&&chSquare(m.to)===to&&(m.promo||'')===(promo||'').toUpperCase())||null);
      };
      const rows=Array.from({length:8},(_,r)=>st.b.slice(r*8,r*8+8).map(x=>x?x[0]==='w'?x[1]:x[1].toLowerCase():'1').join('').replace(/1+/g,g=>g.length)).join('/');
      const castle=Object.entries(st.castle).filter(([,can])=>can).map(([key])=>key[0]==='w'?key[1]:key[1].toLowerCase()).join('')||'-';
      const learned=chBrain().l,skill=st.level===4?Math.min(19,3+learned*2):[0,0,6,20][st.level];
      const limit=st.level===4?Math.min(800,180+learned*60):[0,130,320,1000][st.level];
      worker.postMessage('setoption name Skill Level value '+skill);
      worker.postMessage(`position fen ${rows} ${st.turn} ${castle} ${st.ep<0?'-':chSquare(st.ep)} 0 ${1+Math.floor(st.hist.length/2)}`);
      worker.postMessage('go movetime '+limit);
    }catch{st.engineUnavailable=true;stopChessEngine();resolve(null)}
  });
}
function chAiTurn(){
  const st=CH;if(!st||!st.started||st.mode!=='ai'||st.over||st.turn===st.you||st.thinking)return;
  st.thinking=true;
  const el=document.querySelector('.ch-status');if(el)el.textContent='Computer is thinking…';
  setTimeout(async()=>{
    if(CH!==st||st.over)return;
    const move=await chEngineMove(st);
    if(CH!==st||st.over)return;
    const fallbackDepth=Math.min(3,chDepth(st));
    const mv=move||chBest(st,fallbackDepth,st.level===4?chBrain():null);
    st.thinking=false;if(mv)chMove(mv);
    if(!chPlayQueued()&&VIEW==='chess')chessPage();
  },150);
}

