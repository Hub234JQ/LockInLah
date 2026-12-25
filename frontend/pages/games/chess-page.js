let CH_LOOK_OPEN=false;
app.addEventListener('toggle',e=>{if(e.target.id==='ch-look')CH_LOOK_OPEN=e.target.open},true);
function chessPage(){
  VIEW='chess';if(!CH)chNew('ai',2);
  const active=app.contains(document.activeElement)?document.activeElement:null;
  const keepFocus=active?.dataset.a?.startsWith('ch-')?{action:active.dataset.a,value:active.dataset.v}:null;
  const st=CH,{inCheck}=chStatus(),shown=st.hist[st.viewPly]||st,viewing=shown!==st,flip=(st.mode==='ai'||st.mode==='online')&&st.you==='b',king=shown.b.indexOf(shown.turn+'K');
  const themeKey=lsr(CH_THEME_KEY,'classic'),th=CH_THEMES[themeKey]||CH_THEMES.classic,side=lsr(CH_SIDE_KEY,'w'),br=chBrain(),setup=!st.started,soundOn=lsr(CH_SOUND_KEY,true)!==false;
  const LV=['Easy','Medium','Hard','Learning'];
  const sq=[];for(let k=0;k<64;k++){const i=flip?63-k:k,[r,c]=chRC(i),x=shown.b[i],dot=!viewing&&st.moves.some(m=>m.to===i),queued=!viewing&&(st.queueFrom===i||st.queued?.from===i||st.queued?.to===i);
    sq.push(`<button class="ch-sq ${(r+c)%2?'dk':'lt'}${!viewing&&st.sel===i?' sel':''}${queued?' queued':''}${shown.last&&(shown.last.from===i||shown.last.to===i)?' last':''}${!viewing&&inCheck&&i===king?' chk':''}${dot?(x?' cap':' dot'):''}" data-a="ch-sq" data-v="${i}" draggable="${!!x&&!viewing&&!setup}" ${setup?'disabled':''} aria-label="${'abcdefgh'[c]}${8-r}${x?' '+({K:'king',Q:'queen',R:'rook',B:'bishop',N:'knight',P:'pawn'})[x[1]]+(x[0]==='w'?' white':' black'):''}">${x?`<span class="pc ${x[0]}${ls.get(CH_PIECE_STYLE,'classic')==='anime'?' pc-anime':''}">${chPiece(x)}</span>`:''}</button>`)}
  /* pieces each side has taken, and the material lead */
  const START={P:8,N:2,B:2,R:2,Q:1},left={w:{},b:{}};for(const x of st.b)if(x)left[x[0]][x[1]]=(left[x[0]][x[1]]||0)+1;
  const taken=c=>{const foe=c==='w'?'b':'w';let html='',val=0;for(const t of['Q','R','B','N','P']){const n=Math.max(0,START[t]-(left[foe][t]||0));val+=n*CH_VAL[t];html+=CH_GLYPH[foe+t].repeat(n)}return{html,val}};
  const tw=taken('w'),tb=taken('b'),lead=c=>{const d=(c==='w'?tw.val-tb.val:tb.val-tw.val)/100;return d>0?`<b>+${Math.round(d)}</b>`:''};
  /* your own card uses your profile picture and name (Profile page, else the Google account) */
  const pd=profileDetails(),myPhoto=pd.photo||accountPhoto(),myAv=myPhoto?`<img src="${esc(myPhoto)}" alt="" referrerpolicy="no-referrer">`:'🙂',myName=esc(pd.name||(SY.user&&!SY.user.isAnonymous?myNick():'')||'You');
  const who=c=>st.mode==='online'?(c===st.you?{av:myAv,name:esc((c==='w'?st.online?.wName:st.online?.bName)||'')||myName,sub:c==='w'?'White':'Black'}:{av:'🌐',name:esc((c==='w'?st.online?.wName:st.online?.bName)||'Waiting…'),sub:c==='w'?'White':'Black'}):st.mode==='2p'?{av:c==='w'?'♔':'♚',name:c==='w'?'White':'Black',sub:'Player '+(c==='w'?1:2)}
    :c===st.you?{av:myAv,name:myName,sub:c==='w'?'White':'Black'}:{av:'🤖',name:'Computer',sub:` ${LV[st.level-1]} · ${c==='w'?'White':'Black'}`};
  const bar=c=>{const p=who(c),t=c==='w'?tw:tb,on=!setup&&!st.over&&st.turn===c;
    return `<div class="ch-player${on?' turn':''}"><span class="ch-av" aria-hidden="true">${p.av}</span><span class="ch-pn"><b class="${on&&st.thinking?'ch-dots':''}">${p.name}</b><small>${p.sub}</small></span><span class="ch-capt" aria-label="Captured pieces">${t.html}${lead(c)}</span>${st.clock?`<span class="ch-time${st.clock[c]<20000?' low':''}" data-c="${c}" role="timer" aria-label="${c==='w'?'White':'Black'} time left">${chFmt(st.clock[c])}</span>`:''}</div>`};
  const top=flip?'w':'b',bottom=flip?'b':'w';
  const seg=(act,cur,items)=>`<div class="ch-seg" data-count="${items.length}" style="--ch-options:${items.length}">${items.map(([value,label])=>`<button type="button" data-a="${act}" data-v="${value}" aria-pressed="${String(cur)===String(value)}">${label}</button>`).join('')}</div>`;
  const group=(label,content,extra='')=>`<div class="ch-opt" role="group" aria-label="${label}"><div class="ch-opt-label"><span>${label}</span>${extra}</div>${content}</div>`;
  const style=ls.get(CH_PIECE_STYLE,'classic'),themeLabel=th[0];
  const learning=st.level===4?`<small>${br.l} ${br.l===1?'win':'wins'}</small>${br.g>0?'<button type="button" class="ch-reset-memory" data-a="ch-brain-reset">Reset memory</button>':''}`:'';
  const appearance=`<section class="ch-appearance" aria-labelledby="ch-appearance-heading">
    <div class="ch-appearance-title"><h3 id="ch-appearance-heading">Appearance</h3><span class="mut">${themeLabel}</span></div>
    <div class="ch-appearance-pair">
      ${group('Pieces',seg('ch-piece-style',style,[['classic','Classic'],['anime','Anime']]))}
      ${group('Sound',seg('ch-sound',soundOn?'on':'off',[['on','On'],['off','Off']]))}
    </div>
    ${group('Board',`<div class="ch-themes">${Object.entries(CH_THEMES).map(([key,[name,light,dark]])=>`<button type="button" data-a="ch-theme" data-v="${key}" aria-pressed="${key===themeKey}" title="${name}" aria-label="${name} board" style="background:linear-gradient(135deg,${light} 50%,${dark} 50%)"></button>`).join('')}</div>`)}
  </section>`;
  const settings=`<section aria-labelledby="ch-game-heading"><h3 id="ch-game-heading">Game setup</h3><div class="ch-option-list">
    ${group('Opponent',seg('ch-mode',st.mode,[['ai','Computer'],['2p','Same device'],['online','Online']]))}
    ${st.mode==='ai'?group('Difficulty',seg('ch-level',st.level,LV.map((label,i)=>[i+1,label])),learning)+
      group('Play as',seg('ch-side',side,[['w','White'],['b','Black'],['r','Random']])):''}
    ${st.mode==='online'?'':group('Timer',seg('ch-clock',+lsr(CH_CLOCK_KEY,0)||0,[[0,'Off'],[3,'3 min'],[5,'5 min'],[10,'10 min']]))}
  </div></section>`;
  /* phone, New design: Start sits right under the game choices and the look of the board folds away */
  const foldLook=NEW_DESIGN&&mobileNav.matches,lookBox=foldLook?`<details class="aq-more aq-opts" id="ch-look"${CH_LOOK_OPEN?' open':''}><summary><b>Look and sound</b><span class="mut">${[style==='anime'?'Anime pieces':'Classic pieces',themeLabel,soundOn?'sound on':'sound off'].join(' · ')}</span></summary>${appearance}</details>`:'';
  const o=st.online,msg=st.mode==='online'&&!st.over?(o?.pending!=null?'Sending move…':o?.status==='waiting'?'Waiting for your friend to join…':o?.status==='gone'?'This game was closed.':st.turn===st.you?`Your move${inCheck?' · <b style="color:var(--no)">Check!</b>':''}`:`${esc((st.you==='w'?o?.bName:o?.wName)||'Friend')} to move`):st.over?`<b>${esc(st.over)}</b>${st.earned?` <span class="coin-tag">+${st.earned} 🪙</span>`:''}`
    :st.thinking?'Computer is thinking…'
    :st.mode==='ai'?(st.turn===st.you?`Your move${inCheck?' · <b style="color:var(--no)">Check!</b>':''}`:'Computer to move')
    :`${st.turn==='w'?'White':'Black'} to move${inCheck?' · <b style="color:var(--no)">Check!</b>':''}`;
  const chViewMode=ls.get('amlq-ch-vmode',ls.get('amlq-ch-3d',true)!==false?'3d':'2d');
  const is4d=chViewMode==='4d'&&typeof chess4dMount==='function';
  const is3d=!is4d&&chViewMode==='3d'&&typeof renderReal3DChess==='function';
  const viewBar=`<div class="set-tabs">
      <button type="button" class="chip${is3d?' on':''}" data-ch-vmode="3d">3D board</button>
      <button type="button" class="chip${!is3d&&!is4d?' on':''}" data-ch-vmode="2d">2D board</button>
      <button type="button" class="chip${is4d?' on':''}" data-ch-vmode="4d">4D time travel</button>
  </div>`;
  const board=is3d
    ?`${viewBar}<div style="position:relative;width:100%;aspect-ratio:1.12;min-height:300px;max-height:520px;border-radius:14px;background:radial-gradient(circle at 50% 42%,color-mix(in srgb,var(--co) 10%,var(--zone)),var(--bg));border:1px solid var(--line);overflow:hidden"><canvas id="ch-3d-cv" style="width:100%;height:100%;display:block;cursor:pointer;touch-action:none"></canvas><span class="mut" style="position:absolute;bottom:8px;left:10px;font-size:11px;pointer-events:none;background:color-mix(in srgb,var(--bg) 70%,transparent);padding:2px 8px;border-radius:999px">Tap to move · drag to orbit</span><div style="position:absolute;bottom:6px;right:8px;display:flex;gap:4px;padding:3px;border-radius:10px;background:color-mix(in srgb,var(--zone) 85%,var(--bg));border:1px solid var(--line)"><button type="button" class="chip" data-ch-cam="def" style="min-height:34px;padding:1px 8px;font-size:11px">Default</button><button type="button" class="chip" data-ch-cam="top" style="min-height:34px;padding:1px 8px;font-size:11px">Top</button><button type="button" class="chip" data-ch-cam="side" style="min-height:34px;padding:1px 8px;font-size:11px">Side</button></div></div>`
    :`${viewBar}<div class="ch-board${st.glow&&!st.glowed?' won':''}${th[4]?' fx-'+th[4]:''}" role="grid" aria-label="Chess board" style="--chl:${th[1]};--chd:${th[2]};${th[3]||''}">${sq.join('')}${chMarks(st.marks||[],flip)}</div>`;
  app.innerHTML=`<div class="dashboard-head"><div class="row" style="align-items:center;gap:12px;flex-wrap:nowrap"><button class="backbtn" data-a="games" title="Back to Games" aria-label="Back to Games"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>♟️ Chess</h2></div></div>
    ${is4d?`${viewBar}<div id="ch-4d-host" style="max-width:1040px;margin:0 auto"></div>`:`<section class="ch-screen"><div class="ch-wrap${setup?' ch-setup':''}">
      <div class="ch-board-area${setup?' ch-preview':''}">${setup?`<p class="ch-preview-title">Board preview</p>${board}`:bar(top)+board+bar(bottom)}</div>
      <div class="ch-side">${setup?`
        <div class="ch-card ch-game-options">${settings}${foldLook?'':appearance}
          <div class="ch-start-row${st.mode==='online'?' ch-online-start':''}">${st.mode==='online'?chOnlineSetup():`<button class="btn" data-a="ch-start">Start game</button>${st.mode==='ai'?`<span class="mut">${chWinCoins(st)} coins for a win</span>`:''}`}</div>${lookBox}</div>`
      :`
        <div class="ch-card ch-status-card" aria-live="polite"><div class="ch-status-top">${st.over?'<span class="ch-turn-dot over" aria-hidden="true">🏁</span>':`<span class="ch-turn-dot ${st.turn}" title="${st.turn==='w'?'White':'Black'} to move" aria-hidden="true"></span>`}<p class="ch-msg ch-status">${msg}</p></div>
          <p class="mut ch-tip">${viewing?'Viewing an earlier position.':st.queued?'Premove queued. Select another piece to change it.':st.over?'Play again or change the settings below.':'Tap a piece and a square, or drag the piece.'+(st.mode==='ai'?` Win for ${chWinCoins(st)} coins.`:'')}</p>
          ${st.friendResult?`<p class="fr-result"><b>${esc(st.friendResult.score)}</b>${st.friendResult.coins?` · ${st.friendResult.coins>0?'+':'−'}${Math.abs(st.friendResult.coins)} coins`:''}</p>`:''}${st.mode==='online'?chOnlineActs()+(o?.err?`<p class="mut" style="color:var(--no)">${esc(o.err)}</p>`:''):''}<div class="ch-acts">${st.mode!=='online'&&st.over?'<button class="btn" data-a="ch-new">Play again</button>':''}<button class="btn alt" data-a="ch-setup" title="Leave this game and choose new settings">${st.mode==='online'?(st.over||o?.status!=='playing'?'✕ Leave':'🏳️ Resign'):'✕ End game'}</button></div></div>${chHistory(st)}`}
      </div></div></section>`}`;
  if(is4d){
    const host=document.getElementById('ch-4d-host');
    if(host&&typeof chess4dMount==='function')chess4dMount(host);
  }
  if(st.glow)st.glowed=true;
  document.body.classList.toggle('kp-on',!!(GUEST&&st.online));
  if(keepFocus){
    const {action,value}=keepFocus;
    Array.from(app.querySelectorAll('[data-a]')).find(button=>button.dataset.a===action&&button.dataset.v===value)?.focus({preventScroll:true});
  }
  {const list=app.querySelector('.ch-moves'),on=list?.querySelector('.ch-mv.on')||list?.lastElementChild;if(list&&on)list.scrollTop=on.offsetTop-list.clientHeight/2}
  if(!viewing&&!is3d&&!is4d)chAnimate(st);
  if(!is3d&&!is4d)bindChessBoard(st);
  let camRot=Math.max(-30,Math.min(30,Number(ls.get('amlq-ch-rot',0))||0)),camTilt=Number(ls.get('amlq-ch-tilt',42))||42,hoverSq=-1,rafId=0;
  const draw3d=()=>{
    rafId=0;
    const cv=document.getElementById('ch-3d-cv');
    if(!cv||typeof renderReal3DChess!=='function')return;
    renderReal3DChess(cv,{
      board:shown.b,flip,sel:!viewing?st.sel:null,hover:hoverSq,moves:!viewing?st.moves:[],
      last:shown.last,inCheck:!viewing&&inCheck,kingIdx:king,
      ltHex:th[1],dkHex:th[2],pieceStyle:style,
      tilt:camTilt,yaw:camRot
    });
  };
  const sched3d=()=>{if(!rafId)rafId=requestAnimationFrame(draw3d)};
  if(is3d){
    draw3d();
    const cv=document.getElementById('ch-3d-cv');
    if(cv){
      let orbit=null,moved=false;
      cv.addEventListener('pointerdown',e=>{
        orbit={x:e.clientX,y:e.clientY,rot:camRot,tilt:camTilt};
        moved=false;try{cv.setPointerCapture(e.pointerId)}catch{}
      });
      cv.addEventListener('pointermove',e=>{
        if(orbit){
          const dx=e.clientX-orbit.x,dy=e.clientY-orbit.y;
          if(Math.hypot(dx,dy)>5)moved=true;
          if(!moved)return;
          camRot=Math.max(-70,Math.min(70,Math.round(orbit.rot+dx*0.45))); /* your own side always stays nearest */
          camTilt=Math.max(18,Math.min(68,Math.round(orbit.tilt+dy*0.35)));
          sched3d();
          return;
        }
        if(e.pointerType==='mouse'&&!setup&&!viewing&&cv._ch3dPick){
          const rc=cv.getBoundingClientRect();
          const sq=cv._ch3dPick(e.clientX-rc.left,e.clientY-rc.top);
          if(sq!==hoverSq){hoverSq=sq;sched3d()}
        }
      });
      cv.addEventListener('pointerleave',()=>{if(hoverSq!==-1){hoverSq=-1;sched3d()}});
      cv.addEventListener('dblclick',()=>{camTilt=42;camRot=0;ls.set('amlq-ch-tilt',42);ls.set('amlq-ch-rot',0);sched3d()});
      cv.addEventListener('pointerup',e=>{
        const wasMoved=moved;orbit=null;
        if(wasMoved){ls.set('amlq-ch-rot',camRot);ls.set('amlq-ch-tilt',camTilt);return}
        if(setup||viewing||!cv._ch3dPick)return;
        const rc=cv.getBoundingClientRect();
        const sqIdx=cv._ch3dPick(e.clientX-rc.left,e.clientY-rc.top);
        if(sqIdx>=0)chSelectSquare(st,sqIdx);
      });
      cv.addEventListener('pointercancel',()=>{orbit=null});
    }
    app.querySelectorAll('[data-ch-cam]').forEach(btn=>btn.addEventListener('click',()=>{
      const p=btn.dataset.chCam;
      if(p==='def'){camTilt=42;camRot=0}
      else if(p==='top'){camTilt=66;camRot=0}
      else if(p==='side'){camTilt=34;camRot=-32}
      ls.set('amlq-ch-tilt',camTilt);ls.set('amlq-ch-rot',camRot);
      sched3d();
    }));
  }
  app.querySelectorAll('[data-ch-vmode]').forEach(btn=>btn.addEventListener('click',()=>{
    const m=btn.dataset.chVmode;
    ls.set('amlq-ch-vmode',m);
    if(m==='3d'||m==='2d')ls.set('amlq-ch-3d',m==='3d');
    chessPage();
  }));
}
function chessAction(a,b){
  if(a==='games'){gamesPage();window.scrollTo(0,0);return}
  if(a==='chess'){chessPage();window.scrollTo(0,0);chAiTurn();return}
  const st=CH;if(!st)return;
  if(st.started&&['ch-mode','ch-level','ch-side','ch-clock','ch-piece-style','ch-theme','ch-sound','ch-brain-reset'].includes(a))return;
  const live=st.started&&st.hist.length&&!st.over;
  const fresh=(mode,level,started=false)=>{chNew(mode,level);CH.started=started;chessPage();chAiTurn()};
  if(a==='ch-start'){st.started=true;const pick=lsr(CH_SIDE_KEY,'w');if(pick==='r')st.you=Math.random()<.5?'w':'b';chessPage();return chAiTurn()}
  if(a==='ch-setup'&&st.online)return chOnlineEnd();
  if(a==='ch-online-link')return chOnlineCreate('','');
  if(a==='ch-copy-link'&&st.online){navigator.clipboard?.writeText(chLink(st.online.id));b.textContent='✓ Copied';return}
  if(a==='ch-setup'){const again=()=>{chNew(st.mode,st.level);chessPage()};if(live)return showModal('End this game?','Your moves will not be saved.','End game',again,true);return again()}
  if(a==='ch-new')return fresh(st.mode,st.level,true);
  if(a==='ch-mode'){return fresh(['2p','online'].includes(b.dataset.v)?b.dataset.v:'ai',st.level)}
  if(a==='ch-level'){return fresh('ai',+b.dataset.v||2)}
  if(a==='ch-side'){localStorage.setItem(CH_SIDE_KEY,JSON.stringify(['w','b','r'].includes(b.dataset.v)?b.dataset.v:'w'));return fresh('ai',st.level)}
  if(a==='ch-clock'){localStorage.setItem(CH_CLOCK_KEY,JSON.stringify([0,3,5,10].includes(+b.dataset.v)?+b.dataset.v:0));return fresh(st.mode,st.level)}
  if(a==='ch-piece-style'){
    ls.set(CH_PIECE_STYLE,b.dataset.v==='anime'?'anime':'classic');return chessPage();
  }
  if(a==='ch-history'){
    const ply=Math.max(0,Math.min(st.hist.length,+b.dataset.v));
    st.viewPly=ply===st.hist.length?null:ply;
    st.marks=[];chessPage();
    document.querySelector(`[data-history-focus="${b.dataset.historyFocus||'live'}"]`)?.focus({preventScroll:true});
    return;
  }
  if(a==='ch-sound'){const on=b.dataset.v==='on';localStorage.setItem(CH_SOUND_KEY,JSON.stringify(on));if(on)chSound('move');return chessPage()}
  if(a==='ch-theme'){if(CH_THEMES[b.dataset.v])localStorage.setItem(CH_THEME_KEY,JSON.stringify(b.dataset.v));return chessPage()}
  if(a==='ch-brain-reset'){return showModal('Reset the learning computer?','It forgets everything it has learned from your games.','Reset',()=>{localStorage.removeItem(CH_BRAIN_KEY);chessPage()},true)}
  if(a==='ch-sq')chSelectSquare(st,+b.dataset.v);
}
function chMarks(marks,flip){
  const xy=i=>{const square=flip?63-i:i;return [square%8+.5,Math.floor(square/8)+.5]};
  return `<svg class="ch-markup" viewBox="0 0 8 8" aria-hidden="true"><defs><marker id="ch-arrowhead" markerWidth="3" markerHeight="3" refX="2.6" refY="1.5" orient="auto"><path d="M0 0L3 1.5 0 3z" fill="#dd7520"/></marker></defs>${marks.map(([from,to])=>{
    const [x,y]=xy(from),[tx,ty]=xy(to);
    return from===to?`<circle cx="${x}" cy="${y}" r=".39" stroke="#dd7520" stroke-width=".11" fill="none"/>`:`<line x1="${x}" y1="${y}" x2="${tx}" y2="${ty}" stroke="#dd7520" stroke-width=".15" marker-end="url(#ch-arrowhead)"/>`;
  }).join('')}</svg>`;
}
function chHistory(st){
  if(!st.hist.length)return '';
  const ply=st.viewPly??st.hist.length,offset=st.historyOffset||0;
  const n=st.hist.length;
  const nav=(target,icon,focus,label,off)=>`<button class="ch-nav" data-a="ch-history" data-v="${target}" data-history-focus="${focus}" title="${label}" aria-label="${label}" ${off?'disabled':''}>${icon}</button>`;
  const cell=i=>i<0||i>=n?'<span></span>':`<button class="ch-mv${ply===i+1?' on':''}" data-a="ch-history" data-v="${i+1}" data-history-focus="move-${i+1}" aria-pressed="${ply===i+1}">${esc(st.hist[i].notation)}</button>`;
  /* one row per move number: White's move, then Black's */
  const rows=[];for(let i=(offset%2?-1:0);i<n;i+=2)rows.push(`<div class="ch-mvrow"><span class="ch-mvn">${Math.floor((offset+i)/2)+1}.</span>${cell(i)}${cell(i+1)}</div>`);
  return `<div class="ch-card ch-hist-card"><div class="ch-hist-head"><h3>Moves</h3>${ply<n?`<button class="chip ch-golive" data-a="ch-history" data-v="${n}" data-history-focus="live">● Back to live</button>`:''}</div>${offset?`<p class="mut" style="font-size:12px;margin:0 0 6px">Earlier moves are not shown.</p>`:''}
    <div class="ch-history-list ch-moves">${rows.join('')}</div>
    <div class="ch-navs">${nav(0,'⏮','first','First position',ply===0)}${nav(Math.max(0,ply-1),'‹','prev','Previous move',ply===0)}${nav(Math.min(n,ply+1),'›','next','Next move',ply>=n)}${nav(n,'⏭','live','Latest move',ply>=n)}</div></div>`;
}
function chTurnAvailable(st){
  return st.mode==='2p'||(st.turn===st.you&&!st.thinking&&(st.mode!=='online'||(st.online?.status==='playing'&&st.online.pending==null)));
}
function chCommit(st,move){
  if(CH!==st||st.over||!chTurnAvailable(st))return false;
  const legal=chLegal(st).find(m=>m.from===move.from&&m.to===move.to&&(m.promo||'')===(move.promo||''));
  if(!legal)return false;
  if(st.mode==='online'){chOnlinePush(st,legal);return true}
  chMove(legal);chStatus();
  if(VIEW==='chess')chessPage();
  chAiTurn();return true;
}
function chPlayQueued(){
  const st=CH,move=st?.queued;
  if(!move||st.over||!chTurnAvailable(st))return false;
  st.queued=null;st.queueFrom=null;
  return chCommit(st,move);
}
function chChoosePromotion(apply){
  closeModal();
  const dialog=document.createElement('dialog');
  MODAL=dialog;dialog.className='start-dialog';dialog.setAttribute('aria-label','Promote pawn');
  dialog.innerHTML=`<h2>Promote pawn</h2><div class="row start-actions">${['Q','R','B','N'].map(piece=>`<button class="btn alt" data-promote="${piece}">${CH_PIECE_NAMES[piece]}</button>`).join('')}<button class="chip">Cancel</button></div>`;
  dialog.addEventListener('cancel',e=>{e.preventDefault();closeModal()});
  dialog.addEventListener('click',e=>{
    const button=e.target.closest('button');if(!button)return;
    closeModal();if(button.dataset.promote)apply(button.dataset.promote);
  });
  document.body.append(dialog);dialog.showModal();
}
function chSelectSquare(st,i,from=null){
  if(!st.started||st.over||st.viewPly!=null||st.online?.pending!=null)return;
  const piece=st.b[i];st.marks=[];
  if(!chTurnAvailable(st)){
    if(st.mode==='online'&&st.online?.status!=='playing')return;
    const origin=from??st.queueFrom;
    if(origin!=null&&st.b[origin]?.[0]===st.you&&origin!==i&&piece?.[0]!==st.you){
      const moving=st.b[origin],promotion=moving[1]==='P'&&(i>>3)===(st.you==='w'?0:7);
      const queue=promo=>{
        if(CH!==st||st.over)return;
        const move={from:origin,to:i,promo};
        if(chTurnAvailable(st))return chCommit(st,move);
        st.queued=move;st.queueFrom=null;chessPage();
      };
      return promotion?chChoosePromotion(queue):queue();
    }
    st.queued=null;st.queueFrom=piece?.[0]===st.you?i:null;
    return chessPage();
  }
  const origin=from??st.sel;
  const choices=origin>=0?chLegal(st).filter(m=>m.from===origin&&m.to===i):[];
  if(choices.length>1)return chChoosePromotion(promo=>chCommit(st,{from:origin,to:i,promo}));
  if(choices.length)return chCommit(st,choices[0]);
  st.sel=piece?.[0]===st.turn?i:-1;
  st.moves=st.sel>=0?chLegal(st).filter(m=>m.from===i):[];
  if(st.sel>=0)chSound('select');
  chessPage();
}
function bindChessBoard(st){
  const board=app.querySelector('.ch-board');
  if(!board||!st.started)return;
  const square=e=>e?.closest('.ch-sq');
  let drag=null,mark=null;
  board.addEventListener('dragstart',e=>{
    const cell=square(e.target);if(!cell||st.viewPly!=null)return;
    drag=+cell.dataset.v;e.dataTransfer.setData('text/plain',String(drag));e.dataTransfer.effectAllowed='move';
  });
  board.addEventListener('dragover',e=>{if(drag!==null)e.preventDefault()});
  board.addEventListener('drop',e=>{
    const cell=square(e.target);if(drag===null||!cell)return;
    e.preventDefault();chSelectSquare(st,+cell.dataset.v,drag);drag=null;
  });
  board.addEventListener('dragend',()=>{drag=null});
  board.addEventListener('contextmenu',e=>e.preventDefault());
  board.addEventListener('pointerdown',e=>{
    const cell=square(e.target);if(e.button!==2||!cell)return;
    mark=+cell.dataset.v;board.setPointerCapture(e.pointerId);
  });
  board.addEventListener('pointerup',e=>{
    if(e.button!==2||mark===null)return;
    const cell=square(document.elementFromPoint(e.clientX,e.clientY)),from=mark;
    mark=null;if(!cell)return;
    const to=+cell.dataset.v,marks=st.marks??=[],i=marks.findIndex(([a,b])=>a===from&&b===to);
    if(i>=0)marks.splice(i,1);else{if(marks.length>=32)marks.shift();marks.push([from,to])}
    chessPage();
  });
  board.addEventListener('pointercancel',()=>{mark=null});
}
const restrictedAnime={allowed:false,unsub:null,run:null,pending:null,error:'',sourceUrl:'',hintAudio:null};
const bonusQuiz={run:null,pending:null,error:'',lastStart:null,mode:'full'};
const UNLIMITED_COVER_PREFS='amlq-unlimited-cover-variants';
