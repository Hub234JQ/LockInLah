/* ---------- NEW DESIGN: the small Revi chat ----------
   The round button is Revi's crystal. One tap opens the chat, and what you ask about pops up as cards beside it (revi-cards.js).
   The chat window and the AI are still the ones in frontend/pages/ai/chat.js: here they get a new layout, and their buttons keep working. */
/* false until everything in this folder is loaded, because the pages start drawing before that */
function rvOn(){return window.rvReady===true&&NEW_DESIGN&&FEAT.ai}
const RVC={open:.04,glow:.55,t:0,last:0,raf:0,until:0};
const RV_I={face:ndIcon('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.400 3.600-7 8-7s8 2.600 8 7"/>'),wave:ndIcon('<path d="M4 10v4M8 7v10M12 4v16M16 7.500v9M20 10v4"/>'),web:ndIcon('<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c2.600 2.500 3.600 5.300 3.600 8.500s-1 6-3.600 8.500c-2.600-2.500-3.600-5.300-3.600-8.500s1-6 3.600-8.500z"/>'),more:ndIcon('<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="3"/>'),up:ndIcon('<path d="M12 19V5M5.500 11.500 12 5l6.500 6.500"/>'),mic:ndIcon('<rect x="9" y="3.500" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>'),clip:ndIcon('<path d="m19 11-7.500 7.500a4.500 4.500 0 0 1-6.400-6.400l8-8a3 3 0 0 1 4.300 4.300l-8 8a1.500 1.500 0 0 1-2.100-2.100L14 7.500"/>')};

/* ---------- the crystal: 20 triangles that drift apart while Revi thinks ---------- */
const RV_FACES=(()=>{
  const p=(1+Math.sqrt(5))/2,n=Math.hypot(1,p),v=[[-1,p,0],[1,p,0],[-1,-p,0],[1,-p,0],[0,-1,p],[0,1,p],[0,-1,-p],[0,1,-p],[p,0,-1],[p,0,1],[-p,0,-1],[-p,0,1]].map(a=>a.map(x=>x/n));
  return [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]].map((f,s)=>{
    const c=[0,1,2].map(k=>(v[f[0]][k]+v[f[1]][k]+v[f[2]][k])/3),l=Math.hypot(...c);return {p:f.map(j=>v[j]),m:c,d:c.map(x=>x/l),s};
  });
})(),RV_TONE=[[236,120,150],[201,120,235],[120,140,235],[96,205,190]];
function rvDraw(now){
  RVC.raf=0;
  const busy=ASKING,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(now-RVC.last>=30){
    const dt=Math.min(.05,(now-RVC.last)/1000);RVC.last=now;
    if(still){RVC.open=busy?.5:.04;RVC.glow=.8}else{RVC.t+=dt;RVC.open+=((busy?.95:.04)-RVC.open)*.12;RVC.glow+=((busy?.6:1)-RVC.glow)*.08}
    for(const c of document.querySelectorAll('canvas[data-core]'))rvCrystal(c);
  }
  if(!still&&(busy||now<RVC.until||document.querySelector('.chatpanel:not([hidden]) .rv-core')||RVC.open>.06))RVC.raf=requestAnimationFrame(rvDraw);
}
function rvSpin(ms=0){RVC.until=Math.max(RVC.until,performance.now()+ms);if(!RVC.raf)RVC.raf=requestAnimationFrame(rvDraw)}
function rvCrystal(cv){
  const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
  if(cv.width!==w*2){cv.width=w*2;cv.height=h*2}
  const x=cv.getContext('2d');x.setTransform(2,0,0,2,0,0);x.clearRect(0,0,w,h);
  const R=h*(cv.dataset.core==='bub'?.31:.27),ry=RVC.t*(ASKING?1.3:.35)+.4,rx=.42,list=[];
  const turn=([a,b,c])=>{const X=a*Math.cos(ry)+c*Math.sin(ry),Z=c*Math.cos(ry)-a*Math.sin(ry);return [X,b*Math.cos(rx)-Z*Math.sin(rx),b*Math.sin(rx)+Z*Math.cos(rx)]};
  const flat=p=>{const d=3.4/(3.4-p[2]*.8);return [w/2+p[0]*R*d,h/2-p[1]*R*d]};
  for(const f of RV_FACES){
    const off=RVC.open*(.7+.35*Math.sin(RVC.t*1.7+f.s)),an=RVC.open*(RVC.t*.9+f.s),c=Math.cos(an),s=Math.sin(an),shrink=1-RVC.open*.42,tip=1+.34*(1+.35*Math.sin(RVC.t*1.3+f.s));
    const move=p=>{const e=p.map((v,n)=>(v-f.m[n])*shrink);return turn([e[0]*c-e[1]*s+f.m[0]+f.d[0]*off,e[0]*s+e[1]*c+f.m[1]+f.d[1]*off,e[2]+f.m[2]+f.d[2]*off])};
    const P=f.p.map(move),t=move(f.m.map((v,n)=>v+f.d[n]*(tip-1)*.62));for(let n=0;n<3;n++)list.push([P[n],P[(n+1)%3],t]);
  }
  list.sort((a,b)=>a[0][2]+a[1][2]+a[2][2]-b[0][2]-b[1][2]-b[2][2]);x.lineJoin='round';
  for(const [a,b,c] of list){
    const u=b.map((v,n)=>v-a[n]),v=c.map((e,n)=>e-a[n]);let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1;n=n.map(e=>e/l);
    const lit=Math.max(0,-n[0]*.45+n[1]*.62+n[2]*.64),g=Math.max(0,Math.min(2.99,((a[1]+b[1]+c[1])/3*.42+.5+n[0]*.22)*3)),z=g|0,tone=RV_TONE[z].map((e,j)=>e+(RV_TONE[z+1][j]-e)*(g-z)),shade=(.32+lit*.9)*(.7+RVC.glow*.4);
    x.beginPath();x.moveTo(...flat(a));x.lineTo(...flat(b));x.lineTo(...flat(c));x.closePath();
    x.fillStyle=`rgba(${tone.map(e=>Math.min(255,Math.round(e*shade+lit*lit*46)))},${n[2]>0?.92:.35})`;x.fill();
    x.strokeStyle=`rgba(255,240,236,${n[2]>0?.25+lit*.4:.05})`;x.lineWidth=.7;x.stroke();
  }
}

/* ---------- the round button ---------- */
function rvToggle(){
  if(!document.getElementById('fabmenu')?.hidden){toggleFabMenu(false);return}
  if(CHATOPEN){chatClose();return}
  if(!ASKQ)fillAsk();
  document.getElementById('chatfab')?.click();
  /* on a phone the chat fills most of the screen, but leaves room for the question while you are on one */
  const pan=document.getElementById('chatpanel');
  if(pan&&PHONE()&&!document.getElementById('askslot')){pan.classList.add('big');syncChatLayout(pan,true);chatPlace()}
  const log=document.getElementById('chatbody');if(log)log.scrollTop=log.scrollHeight;
  document.getElementById('rv-hint')?.remove();ls.set('amlq-revi-seen',1);
}
function rvBubble(fab){
  const on=rvOn(),revi=on&&fabTapRevi(),face=fab.firstElementChild;fab.classList.toggle('rv-bub',on);
  if(revi&&face.tagName!=='CANVAS'){
    const c=ndEl('canvas');c.dataset.core='bub';c.setAttribute('aria-hidden','true');face.replaceWith(c);
    fab.setAttribute('aria-label','Ask Revi');fab.title='Ask Revi. Hold it or right-click for your tools.';fab.removeAttribute('aria-controls');fab.removeAttribute('aria-expanded');rvSpin(4000);
  }else if(!revi&&face.tagName==='CANVAS'){face.replaceWith(ndEl('span','','✦'));fab.setAttribute('aria-controls','fabmenu');fab.setAttribute('aria-expanded','false')}
  if(on&&!revi){fab.setAttribute('aria-label','Tools');fab.title='Tools. Hold it or right-click to ask Revi.'}
  if(fab._rv)return;fab._rv=true;
  fab.addEventListener('click',e=>{if(!rvOn()||Date.now()-(fab._dragEnd||0)<400||Date.now()-(fab._held||0)<700)return;if(!fabTapRevi()){if(CHATOPEN){e.stopImmediatePropagation();chatClose()}return}e.stopImmediatePropagation();rvToggle()},true);
  fab.addEventListener('contextmenu',e=>{if(!rvOn())return;e.preventDefault();if(!fab.classList.contains('dragging')){fab._held=Date.now();if(fabTapRevi())toggleFabMenu(true);else rvToggle()}});
  fab.addEventListener('pointerenter',()=>rvSpin(2500));
}
/* the first time only: say what the crystal is for */
function rvHint(){
  const fab=document.getElementById('menufab');
  if(!rvOn()||!fabTapRevi()||!fab||fab.hidden||CHATOPEN||ls.get('amlq-revi-seen',0)||document.getElementById('rv-hint')||document.querySelector('dialog[open],.modal'))return;
  const b=ndEl('button','rv-hint','Ask Revi about your classes, tests or notes');b.id='rv-hint';b.type='button';b.onclick=rvToggle;document.body.append(b);
  setTimeout(()=>{b.remove();ls.set('amlq-revi-seen',1)},9000);
}

/* ---------- the window ---------- */
function rvPanel(pan){
  const $=s=>pan.querySelector(s),head=$('.chd'),icon=(b,i,label)=>{b.innerHTML=i;b.title=label;b.setAttribute('aria-label',label)};
  icon($('#chvoice'),RV_I.mic,'Speak your question');$('#chsend').before($('#chvoice'));icon($('#chclose'),ND_I.x,'Close');icon($('#chsend'),RV_I.up,'Send');icon($('#chatt'),RV_I.clip,'Add a picture or file');
  const more=ndEl('button','',RV_I.more);more.id='rvmore';more.type='button';more.title='More';more.setAttribute('aria-label','More');more.setAttribute('aria-expanded','false');more.setAttribute('aria-controls','rvmenu');
  /* the two pages of Revi: talking, and answers with their sources. What is typed already goes along */
  const go=(id,i,label,voice)=>{const b=ndEl('button');b.id=id;b.type='button';icon(b,i,label);b.onclick=()=>{const t=document.getElementById('askin'),q=(t?.value||'').trim();if(t)t.value='';openReviPage(voice,q,!voice)};return b};
  $('#chclose').before(go('rvtalk',RV_I.wave,'Voice: talk with Revi',true),go('rvweb',RV_I.web,'Search with sources',false),more);
  /* everything that is not needed for asking lives under ⋯ */
  const menu=ndEl('div','rv-menu'),row=(b,label)=>{b.className='rv-mi';b.innerHTML=label;return b};menu.id='rvmenu';menu.hidden=true;
  $('#chsplit').className='rv-mi';
  const model=$('#chmod');model.classList.add('rv-model');
  /* one button beside the name: her avatar on the page and reading replies aloud go on and off together */
  const side=ndEl('button','rv-av',RV_I.face);side.id='chside';side.type='button';side.setAttribute('aria-pressed','false');side.title=side.ariaLabel='Avatar and voice · Off';
  side.onclick=e=>{
    e.stopPropagation();const on=!(document.getElementById('rv-side-avatar')?.hidden===false);
    ls.set('revi-quick-read',on);if(!on)chatVoiceStop();
    else if(!window.reviSpeech?.enabled())chvShow('note','Turn on Read replies aloud in Revi settings so she can speak.');
    window.toggleChatSideAvatar?.(side);
  };
  $('.cht b').after(side);
  const clr=row($('#chclr'),'Clear chats');clr.classList.add('rv-mi-end');
  const vb=row(ndEl('button'),'Voice');vb.type='button';vb.id='rvvoice';vb.onclick=()=>{const b=$('#chsty');b.hidden=false;rvVoice(b)};
  menu.append(row($('#chstyb'),'How Revi answers'),vb,$('#chsplit'),model,clr);
  head.after(menu);
  more.onclick=()=>rvMenu();
  menu.addEventListener('click',e=>{if(e.target.closest('button'))rvMenu(false)});
  pan.addEventListener('pointerdown',e=>{if(!menu.hidden&&!e.target.closest('.rv-menu,#rvmore'))rvMenu(false);if(!e.target.closest('.rv-clip,#chatt'))rvClip(false)});
  pan.addEventListener('keydown',e=>{if(e.key!=='Escape')return;e.stopPropagation();if(!menu.hidden){rvMenu(false);more.focus()}else if($('.rv-clip')){rvClip(false);$('#chatt').focus()}else if(!$('#chsty').hidden){$('#chsty').hidden=true;more.focus()}else{chatClose();document.getElementById('menufab')?.focus({preventScroll:true})}});
  /* suggested questions: the wheel and a drag with the mouse move the row, like a finger does on a phone */
  const asks=$('#ch-prompts');let dx=null;
  asks.addEventListener('wheel',e=>{if(asks.scrollWidth<=asks.clientWidth||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;e.preventDefault();asks.scrollLeft+=e.deltaY},{passive:false});
  asks.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&!e.button&&asks.scrollWidth>asks.clientWidth)dx={x:e.clientX,l:asks.scrollLeft,on:false}});
  addEventListener('pointermove',e=>{if(!dx)return;const d=e.clientX-dx.x;if(!dx.on&&Math.abs(d)<5)return;dx.on=true;asks.scrollLeft=dx.l-d});
  addEventListener('pointerup',()=>{if(dx?.on){const stop=e=>{e.stopPropagation();e.preventDefault()};asks.addEventListener('click',stop,{capture:true,once:true});setTimeout(()=>asks.removeEventListener('click',stop,{capture:true}),60)}dx=null});
  /* phones: keep the window above the keyboard, and pull it down to close */
  const vv=window.visualViewport,fit=()=>{pan.style.setProperty('--rv-kb',Math.max(0,Math.round(innerHeight-vv.height-vv.offsetTop))+'px');pan.style.setProperty('--rv-vh',Math.round(vv.height)+'px')};
  if(vv){vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit);fit()}
  let y0=null;head.addEventListener('touchstart',e=>{y0=PHONE()&&!e.target.closest('button')?e.touches[0].clientY:null},{passive:true});
  head.addEventListener('touchmove',e=>{if(y0!=null)pan.style.translate='0 '+Math.max(0,e.touches[0].clientY-y0)+'px'},{passive:true});
  const drop=e=>{if(y0==null)return;const d=(e.changedTouches?.[0]?.clientY??y0)-y0;y0=null;pan.style.translate='';if(d>90)chatClose()};head.addEventListener('touchend',drop);head.addEventListener('touchcancel',drop);
}
/* how Revi answers: takes the place of the chat until Done */
function rvStyle(box){
  box.innerHTML=`<h3>How Revi answers</h3><p class="rv-len-note">Revi answers short. Ask for “step by step” or “explain more” when you want more.</p><label for="ansown">Anything Revi should always do?</label><textarea id="ansown" rows="3" maxlength="600" placeholder="Use small numbers when you trace code">${esc(ansGet())}</textarea><button type="button" class="btn" data-len-done>Done</button>`;
  /* the chat tools from Revi's page, so they are one tap away here too */
  box.querySelector('.rv-chats')?.remove();
  box.querySelector('[data-len-done]')?.insertAdjacentHTML('beforebegin','<div class="rv-chats"><b>Chats</b><div><button type="button" data-rv-noe="log">Read this chat</button><button type="button" data-rv-noe="memory">Memory</button><button type="button" data-rv-noe="temporary">Private chat</button></div><small>A private chat uses LM Studio only and stays on this device until you end it.</small></div>');
  box.onclick=e=>{
    const n=e.target.closest('[data-rv-noe]')?.dataset.rvNoe;
    if(n){box.hidden=true;openReviPage(false,'',false);let k=0;const t=setInterval(()=>{const root=document.getElementById('noe');if(!root&&++k<40)return;clearInterval(t);if(!root)return;const b=document.createElement('button');b.type='button';b.hidden=true;b.dataset.noe=n;root.append(b);b.click();b.remove()},100);return}
        if(e.target.closest('[data-len-done]')){box.hidden=true;document.getElementById('askin')?.focus({preventScroll:true})}
  };
  box.querySelector('#ansown').oninput=e=>ansSave({own:e.target.value});
}
/* Revi's voice, without leaving Quick chat: read aloud on or off, which voice, how fast, and a test (v782) */
function rvVoice(box){
  const R=window.reviSpeech,P=R?.prefs?.();
  if(!P){box.innerHTML='<h3>Voice</h3><p class="rv-len-note">Voice is still loading. Try again in a moment.</p><button type="button" class="btn" data-len-done>Done</button>';box.onclick=e=>{if(e.target.closest('[data-len-done]'))box.hidden=true};return}
  const opts=P.list.map(v=>`<option value="${esc(v.id)}"${v.id===P.current?' selected':''}>${esc(v.label)}</option>`).join('');
  box.innerHTML=`<h3>Voice</h3>
<label class="rv-vrow"><span>Read replies aloud</span><input type="checkbox" id="rvv-on"${P.on?' checked':''}></label>
<label class="rv-vcol" for="rvv-voice">Voice</label>${P.list.length?`<select id="rvv-voice">${opts}</select>`:'<p class="rv-len-note">No voices found yet. Open all voice settings to set one up.</p>'}
<label class="rv-vcol" for="rvv-rate">Speed <output id="rvv-rv">${P.rate.toFixed(1)}×</output></label><input type="range" id="rvv-rate" min="0.6" max="1.6" step="0.1" value="${P.rate}">
<div class="rv-vacts"><button type="button" class="btn" data-rvv-test>Test voice</button><button type="button" class="btn ghost" data-rvv-all>All voice settings</button><button type="button" class="btn primary" data-len-done>Done</button></div>`;
  const q=s=>box.querySelector(s);
  q('#rvv-on').onchange=e=>R.set({on:e.target.checked});
  if(q('#rvv-voice'))q('#rvv-voice').onchange=e=>R.set({voice:e.target.value});
  q('#rvv-rate').oninput=e=>{q('#rvv-rv').textContent=(+e.target.value).toFixed(1)+'×'};
  q('#rvv-rate').onchange=e=>R.set({rate:e.target.value});
  box.onclick=e=>{
    if(e.target.closest('[data-rvv-test]')){R.read?.('Hi! This is how I sound.');return}
    if(e.target.closest('[data-rvv-all]')){box.hidden=true;openReviPage(true,'',false);let k=0;const t=setInterval(()=>{const root=document.getElementById('noe');if(!root&&++k<40)return;clearInterval(t);if(root)setTimeout(()=>window.reviSpeech?.openVoice?.(),300)},100);return}
    if(e.target.closest('[data-len-done]')){box.hidden=true;document.getElementById('askin')?.focus({preventScroll:true})}
  };
}
/* the paper clip: files, or a whole folder */
function rvClip(show){
  const pan=document.getElementById('chatpanel'),old=pan.querySelector('.rv-clip'),btn=pan.querySelector('#chatt');old?.remove();btn.setAttribute('aria-expanded','false');
  if(show===false||old)return;
  const m=ndEl('div','rv-menu rv-clip','<button type="button" class="rv-mi" data-clip="file">Files or pictures</button><button type="button" class="rv-mi" data-clip="folder">Folder<small>up to 2 GB</small></button>');
  m.onclick=e=>{
    const k=e.target.closest('[data-clip]')?.dataset.clip;if(!k)return;rvClip(false);
    if(k==='file')return pan.querySelector('#chfile').click();
    const i=ndEl('input');i.type='file';i.webkitdirectory=true;i.id='chdir';i.hidden=true;pan.querySelector('#chdir')?.remove();pan.append(i);
    i.onchange=()=>{const f=[...i.files];i.remove();if(f.length)chFolder(f,(f[0].webkitRelativePath||'Folder').split('/')[0])};i.click();
  };
  pan.querySelector('.chf').append(m);btn.setAttribute('aria-expanded','true');m.querySelector('button').focus({preventScroll:true});
}
function rvMenu(show){
  const m=document.getElementById('rvmenu'),b=document.getElementById('rvmore');if(!m)return;show??=m.hidden;m.hidden=!show;b.setAttribute('aria-expanded',show);if(show)m.scrollTop=0;
}
/* leave the chat before the page changes: on a phone it covers the page, and its own step back must finish first */
function rvAway(go){
  if(!PHONE()||!CHATOPEN)return go();
  let done=false;const once=()=>{if(done)return;done=true;go()};
  chatClose();if(!CHAT_POPPING)return once();
  addEventListener('popstate',()=>setTimeout(once),{once:true});setTimeout(once,600);
}
/* called by chatUI() each time the chat is shown, hidden or moved to another question */
function rvSync(pan){
  /* cards belong to what you just asked, so they go when the chat closes or another question opens */
  const at=ASKQ?.q?.id||'';if(pan.hidden||at!==RVC.at)RVC.cards=[];RVC.at=at;
  if(!pan.hidden){rvSpin(600);pan.classList.toggle('on-question',!!ASKQ?.q)}else{rvMenu(false);rvClip(false);document.getElementById('chsty').hidden=true}
  const t=document.getElementById('askin'),where=document.getElementById('chwhere');
  if(t)t.placeholder=ASKQ?.q?'Ask about this question':'Ask Revi';
  if(where)where.textContent=ASKING?'Thinking…':ASKQ?.q?ASKQ.where.split(' · ')[0]:ASKQ?.tk?ASKQ.where:'';
  rvPlace();
}
/* called by drawChat() after the messages are drawn */
function rvDrawn(){
  const w=document.getElementById('chwhere'),pan=document.getElementById('chatpanel');if(!pan)return;
  pan.classList.toggle('busy',ASKING);if(w)w.textContent=ASKING?'Thinking…':ASKQ?.q?ASKQ.where.split(' · ')[0]:ASKQ?.tk?ASKQ.where:'';
  /* a button that belongs to the last answer, such as Undo */
  const last=CHAT.m.at(-1),box=document.getElementById('askmsgs');
  if(RVC.after&&!ASKING&&last&&last.time===RVC.afterAt)box?.append(ndEl('div','rv-after',RVC.after));
  rvSpin(1200);rvPlace();
}
const rvHello=()=>`<b>${ASKQ?.q?'Stuck on this one?':'Hi'+(firstName(SY.user?.displayName)?', '+esc(firstName(SY.user.displayName)):'')+'.'}</b><p>${ASKQ?.q?(SAMPLE?'Ask for a hint, or why the answer is right.':'Connect an AI in Settings and I can explain it.'):'Ask about your classes, tests, notes or anything you are studying.'}</p>`;
