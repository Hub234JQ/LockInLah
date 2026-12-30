const estGet=(k,d)=>(ls.get('amlq-est',{})[k])||d;
const estLearn=(k,v)=>{const e=ls.get('amlq-est',{});e[k]=e[k]?e[k]*0.6+v*0.4:v;ls.set('amlq-est',e)};
function waitStart(kind,est,max,label){WAIT={kind,t0:Date.now(),est:Math.max(3,Math.round(est)),max,label};drawWait();tickCheck();return WAIT}
function waitEnd(w,learnAs,per){if(!w)return;const sec=(Date.now()-w.t0)/1000;if(learnAs)estLearn(learnAs,per?sec/per:sec);if(WAIT===w)WAIT=null}
const waitHTML=()=>WAIT?'<div class="wait" data-wait role="progressbar" aria-label="Waiting for AI"></div>':'';
function drawWait(){if(!WAIT)return;const w=WAIT,sec=Math.floor((Date.now()-w.t0)/1000),over=sec>w.est;
  const pct=over?100:Math.min(100,(Date.now()-w.t0)/10/w.est);
  const who=typeof w.label==='function'?w.label():(w.label||'');
  const load=w.kind==='ask'&&SAMPLE?.loading,left=load?'Loading '+(MNAME[load]||mShort(load))+'… '+sec+'s. Only the first question waits for this.':over?'Still working… '+sec+'s'+(sec>w.max*.6?' (stops at '+w.max+'s)':''):sec+'s of about '+w.est+'s';
  document.querySelectorAll('[data-wait]').forEach(el=>{el.classList.toggle('over',over);el.setAttribute('aria-valuenow',sec);
    el.innerHTML='<div class="wt"><span>'+esc(left)+'</span><span>'+esc(who)+'</span></div><div class="wtr"><div class="wf" style="width:'+pct+'%"></div></div>'})}
tickWhile(drawWait,250,()=>!!WAIT);
const curModel=()=>SAMPLE&&SAMPLE.prov&&GTRY?(MNAME[GTRY]||mShort(GTRY)):'';
const refreshAI=()=>{if(ASKQ)fillAsk(CHAT_SCREEN.q,CHAT_SCREEN.reveal);if(VIEW==='home')home();if(VIEW==='proj')projects();if(VIEW==='settings')settings();if(VIEW==='tracker')trackerPage()};
const initAsk=()=>{
  if(!FEAT.ai){SAMPLE=null;return}
  if(window.claude&&claude.use){claude.use('sample').then(s=>{if(!s){SAMPLE=null;return}
    /* claude.ai: same model picker as the website (Auto lets claude.ai choose) */
    const mo=o=>{const m=ls.get(PROVS.claudeai.mkey,'');GTRY=m||'Claude';return m?Object.assign({},o||{},{model:m}):(o||{})};
    const W=(x,o)=>s(x,mo(o));W.json=(x,o)=>s.json(x,mo(o));W.prov='claudeai';SAMPLE=W;AINAME='Claude';refreshAI()}).catch(()=>{});return}
  setAI();if(SAMPLE)refreshAI()
};
if(window.claude)initAsk();else window.addEventListener('load',initAsk);

const MNAME={'claude-opus-5-5':'Claude Opus 5.5','claude-sonnet-5-5':'Claude Sonnet 5.5','claude-haiku-5-5':'Claude Haiku 5.5','gpt-5-mini':'GPT-5 mini','gpt-5':'GPT-5','gpt-4.1-mini':'GPT-4.1 mini','gemini-3.5-flash':'3.5 Flash (smartest)','gemini-3.5-flash-lite':'3.5 Flash-Lite (fast)','gemini-flash-lite-latest':'Flash-Lite latest','gemini-3.1-flash-lite':'3.1 Flash-Lite'};
const MOPT={'claude-opus-5-5':'Opus 5.5 · best explanations','claude-sonnet-5-5':'Sonnet 5.5 · fast and smart, cheaper','claude-haiku-5-5':'Haiku 5.5 · fastest, cheapest','gpt-5-mini':'GPT-5 mini · fast, cheap','gpt-5':'GPT-5 · best explanations','gpt-4.1-mini':'GPT-4.1 mini · backup','':'Auto (recommended)','gemini-3.5-flash':'3.5 Flash · best explanations','gemini-3.5-flash-lite':'3.5 Flash-Lite · fast, saves limit','gemini-flash-lite-latest':'Flash-Lite latest · backup','gemini-3.1-flash-lite':'3.1 Flash-Lite · lightest backup'};
const MDESC={'':'Tries the first model and switches to the next one by itself if it is busy or slow. Best for most people.',
 'gemini-3.5-flash':'Smartest. Clearer, more careful explanations and better quiz questions from your notes. Slower, and uses up the free daily limit fastest. Good for: making a new project, test revision on hard topics.',
 'gemini-3.5-flash-lite':'Quick, short answers. Uses less of your free limit, so you can ask many more times. Good for: lots of quick "why is this the answer?" questions while revising.',
 'gemini-flash-lite-latest':'Always Google\'s newest Lite model. Similar to 3.5 Flash-Lite. Good for: a backup when the others say busy or limit reached.',
 'gemini-3.1-flash-lite':'Older and lightest. Simplest answers, may get details wrong more often. Good for: last backup when every other model is busy.'};
const modelSel=(pv='gemini')=>{const P_=PROVS[pv],cur=ls.get(P_.mkey,'');return `<div style="display:flex;flex-direction:column;gap:4px;max-width:420px"><label class="field">Model<select data-gm="${pv}">${mOpts(P_,cur)}</select></label><span class="mut" data-gmd style="font-size:12px;line-height:1.4">${esc(MDESC[cur]||'')}</span></div>`};
/* floating chat bubble: same chat, follows the question you are on */
let CHATOPEN=false;
const CHAT_LAYOUT='amlq-chat-layout';
const CHAT_WIDE=matchMedia('(min-width:800px)');
const UTILITY_MOBILE=matchMedia('(max-width:600px), (max-width:960px) and (max-height:500px)');
function syncChatLayout(pan,visible){
  document.body.classList.toggle('chat-open',!!visible);document.body.classList.toggle('chat-big',!!visible&&pan.classList.contains('big'));
  const dock=document.getElementById('chat-dock');
  const pinned=toolShouldPin(pan.id);
  const canDock=!pinned&&CHAT_WIDE.matches&&!!document.getElementById('askslot');
  const docked=visible&&canDock&&ls.get(CHAT_LAYOUT,'float')==='split';
  dock.hidden=!docked;document.getElementById('study-layout').classList.toggle('split',docked);
  pan.classList.toggle('docked',docked);
  dockUtilityPanel(pan,pinned);
  const toggle=pan.querySelector('#chsplit');
  toggle.hidden=!canDock&&!PHONE();toggle.setAttribute('aria-pressed',docked);toggle.title=docked?'Return to floating chat':'Split screen';
  if(PHONE()&&!canDock){const sp=!pan.classList.contains('big');toggle.setAttribute('aria-pressed',sp);toggle.title=sp?'Full screen chat':'Split screen';}
  if(docked){
    pan.style.cssText='';
    {const r=document.getElementById('app-nav').getBoundingClientRect();/* only a bar across the top pushes the chat down; the desktop sidebar is full height */pan.style.setProperty('--dock-nav',(r.top<=1&&r.width>innerWidth*.6?Math.round(r.height):0)+'px')}
    if(pan.parentElement!==dock)dock.appendChild(pan);
  }else if(pan.parentElement===dock){pan.style.cssText='';document.body.appendChild(pan)}
}
function chatWhere(q){if(VIEW==='quiz'&&S&&S.ids[S.i]===q.id)return 'Question '+(S.i+1)+' of '+S.ids.length+' · '+q.l+' '+(LN[q.l]||'');return q.l+' '+(LN[q.l]||'')+' (review)'}
function chatUI(){
  let fab=document.getElementById('chatfab'),calc=document.getElementById('calcfab'),pan=document.getElementById('chatpanel');
  const show=!!(ASKQ&&VIEW!=='gate'&&app.firstElementChild),question=!!document.getElementById('askslot');
  if(!fab){
    fab=document.createElement('button');fab.id='chatfab';fab.type='button';fab.className='btn chatfab';
    fab.textContent='AI';
    fab.addEventListener('click',()=>{if(PHONE()){closeCalculator();document.getElementById('chatpanel')?.classList.remove('big')}CHATOPEN=true;lmsWarm();window.reviCore?.().then(()=>window.reviSpeech?.warm?.(),()=>{});try{history.pushState({rqchat:1},'')}catch(e){}fillAsk(CHAT_SCREEN.q,CHAT_SCREEN.reveal);const t=document.getElementById('askin');if(t&&!PHONE())t.focus()});
    document.body.appendChild(fab);dragMove(fab,'amlq-pos-aifab');fab.title='Tap to open. Drag to move.';
  }
  if(!calc){
    calc=document.createElement('button');calc.id='calcfab';calc.type='button';calc.className='btn alt chatfab';
    calc.textContent='Calc';calc.setAttribute('aria-label','Calculator');calc.setAttribute('aria-expanded','false');calc.setAttribute('aria-controls','calc-panel');
    calc.addEventListener('click',()=>{
      if(PHONE()&&CHATOPEN)chatClose();
      calculator();
      document.getElementById(PHONE()?'calc-close':'calc-input').focus({preventScroll:true});
    });
    document.body.appendChild(calc);dragMove(calc,'amlq-pos-calcfab');calc.title='Tap to open. Drag to move.';
  }
  if(!pan){pan=document.createElement('div');pan.id='chatpanel';pan.className='chatpanel';pan.setAttribute('role','dialog');pan.setAttribute('aria-label','Revi, AI study buddy');
    pan.innerHTML='<div class="chd" title="Drag to move"><div class="cht"><b>Ask '+esc(AINAME)+'</b><div id="chwhere"></div></div><button id="chvoice" type="button" aria-label="Talk to Revi" title="Talk to Revi">'+ic('mic')+'</button><button id="chsplit" aria-label="Split screen" title="Split screen" aria-pressed="false">◫</button><button id="chstyb" aria-label="How the AI answers" title="How the AI answers">Aa</button><button id="chclose" aria-label="Close chat" title="Close">✕</button></div>'
      +'<div class="chthreads" hidden><select id="chat-thread" aria-label="Conversation"></select><button class="chip" id="chat-new" type="button">+ New chat</button></div><div class="chdel" id="chdel" role="alertdialog" aria-label="Delete chat" hidden><span id="chdeltxt"></span><button class="chip" id="chdelyes" type="button">Delete</button><button class="chip" id="chdelno" type="button">Cancel</button></div><div class="chsty" id="chsty" hidden></div><div class="chsub">Or ask in your own app: <button data-sub="claude" title="Opens claude.ai with this question (uses your Claude subscription)">Claude ↗</button><button data-sub="chatgpt" title="Opens chatgpt.com with this question (uses your ChatGPT subscription)">ChatGPT ↗</button></div><div class="chb" id="chatbody" tabindex="0" aria-label="Chat messages"></div>'
      +'<div class="ch-prompts" id="ch-prompts" aria-label="Suggested questions" hidden></div>'+['nw','n','ne','e','se','s','sw','w'].map(side=>`<div class="chgrip" data-resize="${side}" title="Drag to resize" aria-hidden="true"></div>`).join('')+'<div class="chbar"><div class="chmod" id="chmod"></div><button class="chip chreset no-ic" id="chclr" type="button" aria-label="Clear the chats shown" title="Clear the chats shown (start fresh)">'+ic('reset')+'<span>Clear</span></button><button class="chip chlatest" id="chlatest" type="button" aria-label="Jump to latest" title="Jump to latest" hidden>↓</button></div><div class="chatts" id="chatts" aria-live="polite" hidden></div><div class="chf"><button class="chatt no-ic" id="chatt" type="button" aria-label="Attach a picture or file" title="Attach a picture or file. You can also paste a screenshot or drop a file here.">'+ic('clip')+'</button><input type="file" id="chfile" hidden multiple accept="image/*,.pdf,.docx,.pptx,.xlsx,.zip,.txt,.md,.csv,.tsv,.json,.py,.ipynb,.js,.ts,.html,.css,.java,.c,.cpp,.sql,.r"><textarea id="askin" rows="1" placeholder="Ask about this question…" aria-label="Your question"></textarea><button class="chsend" id="chsend" aria-label="Send">➤</button></div>';
    document.body.appendChild(pan);
    if(rvOn())rvPanel(pan);
    pan.querySelector('#rvtalk')?.remove();pan.querySelector('#rvweb')?.remove();
    {const mb=document.createElement('button');mb.id='chmode';mb.type='button';mb.className='rf-mode-btn ch-mode-btn';mb.setAttribute('aria-haspopup','menu');mb.setAttribute('aria-expanded','false');mb.title='Switch Revi AI mode';mb.innerHTML='<span>Quick chat</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
      const before=pan.querySelector('#rvmore')||pan.querySelector('#chvoice')||pan.querySelector('#chclose');
      if(before)before.before(mb);else pan.querySelector('.chd')?.append(mb);
      mb.addEventListener('click',()=>{
        if(!window.reviFiles?.openModeMenu)return openReviMode('ask','');
        window.reviFiles.openModeMenu(mb,'chat',{align:'right',onSelect:mode=>{
          if(mode==='chat')return;
          const inp=document.getElementById('askin'),q=(inp?.value||'').trim();
          if(inp)inp.value='';
          openReviMode(mode,q);
        }});
      });
    }
    pan.querySelector('#chvoice').addEventListener('click',()=>chatVoice());
    pan.querySelector('#chat-thread').addEventListener('change',e=>openChatThread(e.target.value));
    pan.querySelector('#chat-new').addEventListener('click',()=>{
      const threads=chatThreads(),id='thread@'+Array.from(crypto.getRandomValues(new Uint32Array(2)),n=>n.toString(36)).join('-');
      ls.set(KEY+':chat-threads',[...threads,{id,name:'Chat '+(threads.length+1)}]);
      openChatThread(id);
    });
    pan.querySelector('#chclose').addEventListener('click',()=>chatClose());
    const transcript=pan.querySelector('#chatbody');
    transcript.addEventListener('scroll',updateChatJump);
    pan.querySelector('#chlatest').addEventListener('click',()=>{
      transcript.scrollTop=transcript.scrollHeight;
      transcript.focus({preventScroll:true});updateChatJump();
    });
    if(window.ResizeObserver){
      const observer=new ResizeObserver(updateChatJump);
      observer.observe(transcript);observer.observe(pan.querySelector('.chf'));observer.observe(pan.querySelector('#ch-prompts'));
    }
    pan.addEventListener('click',e=>{const br=e.target.closest('[data-rv-brief]');if(br){br.remove();rvAnswer('brief me');return}const prompt=e.target.closest('[data-chat-prompt]');if(prompt&&!prompt.disabled&&ASKQ){pan.querySelector('#askin').value=prompt.textContent;ask()}});
    pan.querySelector('#chsplit').addEventListener('click',e=>{
      if(PHONE()&&!CHAT_WIDE.matches){pan.classList.toggle('big');syncChatLayout(pan,true);chatPlace();e.currentTarget.focus();return}
      ls.set(CHAT_LAYOUT,pan.classList.contains('docked')?'float':'split');
      syncChatLayout(pan,true);chatPlace();e.currentTarget.focus();
    });
    pan.querySelector('#chstyb').addEventListener('click',()=>{const b=pan.querySelector('#chsty');b.hidden=!b.hidden;pan.querySelector('#chstyb').classList.toggle('on',!b.hidden);if(!b.hidden)ansUI()});
    pan.querySelectorAll('[data-sub]').forEach(b=>b.addEventListener('click',()=>openSub(b.dataset.sub)));
    pan.querySelector('#chatt').addEventListener('click',e=>{
      const btn=e.currentTarget,input=pan.querySelector('#askin');
      if(window.reviFiles?.openAttachMenu){
        window.reviFiles.openAttachMenu(btn,{
          scope:rfScope(),
          align:'left',
          onUpload:()=>pan.querySelector('#chfile').click(),
          onScreen:()=>void window.reviCompanion?.screen(fs=>chAttAdd(fs),input,msg=>{CH_ATT_MSG=msg;chAttDraw();setTimeout(()=>{if(CH_ATT_MSG===msg){CH_ATT_MSG='';chAttDraw()}},2800)}),
          onFolder:()=>void chLinkFolder(),
          onBrowseFolder:()=>chBrowseFolder(),
          onPaste:()=>void window.reviFiles.pasteClipboard({
            input,
            onFiles:fs=>chAttAdd(fs),
            onText:()=>{if(input){if(!input.value){input.style.height='';input.style.overflowY='hidden'}else{input.style.height='0px';const h=Math.min(120,Math.max(40,input.scrollHeight));input.style.height=h+'px';input.style.overflowY=input.scrollHeight>120?'auto':'hidden'}}},
            onStatus:msg=>{if(msg){CH_ATT_MSG=msg;chAttDraw();setTimeout(()=>{if(CH_ATT_MSG===msg){CH_ATT_MSG='';chAttDraw()}},2800)}}
          })
        });
      }else if(rvOn()&&FOLDER_OK)rvClip();else pan.querySelector('#chfile').click();
    });
    pan.querySelector('#chfile').addEventListener('change',e=>{chAttAdd([...e.target.files]);e.target.value=''});
    pan.querySelector('#askin').addEventListener('paste',e=>{const d=e.clipboardData,fs=[...(d?.files||[])];if(fs.length&&!d.types.includes('text/plain')){e.preventDefault();chAttAdd(fs)}});
    pan.addEventListener('dragover',e=>{if(e.dataTransfer?.types?.includes('Files')){e.preventDefault();pan.classList.add('chdrop')}});
    pan.addEventListener('dragleave',e=>{if(!pan.contains(e.relatedTarget))pan.classList.remove('chdrop')});
    pan.addEventListener('drop',e=>{if(e.dataTransfer?.files?.length){e.preventDefault();pan.classList.remove('chdrop');chDrop(e.dataTransfer)}});
    pan.querySelector('#chatts').addEventListener('click',e=>{const x=e.target.closest('[data-att-x]');if(x){CH_ATT.splice(+x.dataset.attX,1);CH_ATT_MSG='';chAttDraw()}if(e.target.closest('[data-rf-x]')){window.reviFiles.leave(rfScope());chAttDraw();drawChat()}if(e.target.closest('[data-dir-open]'))chBrowseFolder();if(e.target.closest('[data-dir-x]')){window.reviFiles?.unlinkFolder?.(rfScope());chAttDraw()}});
    pan.querySelector('#chsend').addEventListener('click',()=>{ask();const t=document.getElementById('askin');if(t&&!PHONE())t.focus({preventScroll:true})});
    {const bar=pan.querySelector('#chdel'),txt=pan.querySelector('#chdeltxt'),yes=pan.querySelector('#chdelyes');
      const hide=()=>{bar.hidden=true};
      pan.querySelector('#chclr').addEventListener('click',()=>{
        if(!bar.hidden){hide();return}
        const has=combinedChat().some(m=>!m.pending);
        const what=!CHAT_VIEW?'Delete all your chats':CHAT_VIEW.startsWith('lab@')?'Delete all chats in '+CHAT_VIEW.slice(4):'Delete this chat';
        txt.textContent=ASKING?'Wait for the answer to finish first.':has?what+'? This cannot be undone.':'There is nothing to delete here.';
        yes.hidden=ASKING||!has;bar.hidden=false;(yes.hidden?pan.querySelector('#chdelno'):yes).focus();
      });
      pan.querySelector('#chdelno').addEventListener('click',hide);
      yes.addEventListener('click',()=>{if(ASKING)return;hide();deleteShownChats();drawChat();chatUI();renderChatThreads()});
    }
    pan.querySelector('#chsize')?.addEventListener('click',()=>{pan.classList.toggle('big');document.body.classList.toggle('chat-big',pan.classList.contains('big'));const p=ls.get(CPOS,{});p.big=pan.classList.contains('big');delete p.w;delete p.h;ls.set(CPOS,p);chatPlace()});
    /* drag the green bar to move the chat anywhere */
    const hd=pan.querySelector('.chd');let d=null;
    hd.addEventListener('pointerdown',e=>{if(pan.matches('.docked,.tool-pinned')||e.target.closest('button')||e.button>0)return;const r=pan.getBoundingClientRect();d={dx:e.clientX-r.left,dy:e.clientY-r.top,moved:false};pan.classList.add('drag');try{hd.setPointerCapture(e.pointerId)}catch(x){}});
    hd.addEventListener('pointermove',e=>{if(!d)return;d.moved=true;chatMove(e.clientX-d.dx,e.clientY-d.dy)});
    const up=()=>{if(!d)return;setTimeout(placeCalc);pan.classList.remove('drag');if(d.moved){const r=pan.getBoundingClientRect(),p=ls.get(CPOS,{});p.x=(r.left+r.width/2)/innerWidth;p.y=(r.top+r.height/2)/innerHeight;ls.set(CPOS,p)}d=null};
    hd.addEventListener('pointerup',up);hd.addEventListener('pointercancel',up);
    hd.addEventListener('dblclick',e=>{if(pan.matches('.docked,.tool-pinned')||e.target.closest('button'))return;const p=ls.get(CPOS,{});delete p.x;delete p.y;ls.set(CPOS,p);chatPlace()});
    addEventListener('resize',()=>{if(!pan.hidden){syncChatLayout(pan,true);chatPlace()}});
    let resize=null;
    pan.addEventListener('pointerdown',e=>{
      const grip=e.target.closest('.chgrip');
      if(!grip||pan.classList.contains('docked')||!e.isPrimary||e.button!==0)return;
      e.preventDefault();
      resize={pointer:e.pointerId,side:grip.dataset.resize,x:e.clientX,y:e.clientY,rect:pan.getBoundingClientRect()};
      pan.classList.add('drag');
      grip.setPointerCapture(e.pointerId);
    });
    pan.addEventListener('pointermove',e=>{
      if(resize?.pointer!==e.pointerId||pan.classList.contains('docked'))return;
      const {side,rect,x,y}=resize,dx=e.clientX-x,dy=e.clientY-y;
      const viewport=window.visualViewport;
      const topEdge=(viewport?.offsetTop??0)+4,bottomEdge=topEdge+(viewport?.height??innerHeight)-8;
      let {left,right,top,bottom}=rect;
      if(side.includes('w'))left=Math.max(4,Math.min(right-Math.min(240,rect.width),left+dx));
      if(side.includes('e'))right=Math.min(innerWidth-4,Math.max(left+Math.min(240,rect.width),right+dx));
      if(side.includes('n'))top=Math.max(topEdge,Math.min(bottom-Math.min(200,rect.height),top+dy));
      if(side.includes('s'))bottom=Math.min(bottomEdge,Math.max(top+Math.min(200,rect.height),bottom+dy));
      pan.style.width=(right-left)+'px';pan.style.height=(bottom-top)+'px';
      chatMove(left,top);
    });
    const endResize=e=>{
      if(resize?.pointer!==e.pointerId)return;
      resize=null;pan.classList.remove('drag');
      if(!pan.classList.contains('docked'))saveChatSize(pan);
    };
    pan.addEventListener('lostpointercapture',endResize);pan.addEventListener('pointerup',endResize);pan.addEventListener('pointercancel',endResize);
    /* two fingers: pinch out = bigger, pinch in = smaller (keeps its centre) */
    let pz=null;const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
    pan.addEventListener('touchstart',e=>{if(pan.classList.contains('docked')||e.touches.length!==2)return;const r=pan.getBoundingClientRect();pz={d:dist(e.touches),w:r.width,h:r.height,cx:r.left+r.width/2,cy:r.top+r.height/2};pan.classList.add('drag')},{passive:true});
    pan.addEventListener('touchmove',e=>{if(!pz||e.touches.length!==2)return;e.preventDefault();const k=dist(e.touches)/pz.d,vv=window.visualViewport,H=vv?vv.height:innerHeight;
      const w=Math.round(Math.max(240,Math.min(innerWidth-8,pz.w*k))),h=Math.round(Math.max(200,Math.min(H-16,pz.h*k)));
      pan.style.width=w+'px';pan.style.height=h+'px';chatMove(pz.cx-w/2,pz.cy-h/2)},{passive:false});
    const pend=e=>{if(!pz||e.touches.length>=2)return;pz=null;pan.classList.remove('drag');saveChatSize(pan)};
    pan.addEventListener('touchend',pend);pan.addEventListener('touchcancel',pend);
  }
  {const label='Ask '+(SAMPLE?AINAME:'AI');fab.setAttribute('aria-label',label);fab.title=label;const pName=window.reviLive?.persona?.active?.()?.name||'Revi';pan.querySelector('.cht b').textContent=pName;
   const ai=document.getElementById('askin'),sb=document.getElementById('chsend');if(ai)ai.placeholder=SAMPLE?(ASKQ?.q?'Ask about this question…':ASKQ?.tk?(ASKQ.tk.code?'Ask about '+ASKQ.tk.code+'…':'Ask about this tracker…'):'Ask a study question…'):'Set up an AI provider in Settings to ask here';if(sb)sb.disabled=!(SAMPLE||rvOn());const cs=pan.querySelector('.chsub');if(cs)cs.hidden=!(ls.get(PROVS.claude.key,'')||ls.get(PROVS.openai.key,''));}
  if(show&&toolShouldPin(pan.id))CHATOPEN=true;
  const was=pan.hidden;fab.hidden=!show||CHATOPEN;
  calc.hidden=!show||!question;
  calc.classList.remove('with-chat');fab._place?.();
  pan.hidden=!show||!CHATOPEN;
  syncChatLayout(pan,!pan.hidden);
  /* phone split: bring the question text to the top half when the chat opens or the question changes */
  if(!pan.hidden&&PHONE()&&!pan.classList.contains('big')){const key=question?(question.id||question.q):'';if(was||key!==pan._sq){pan._sq=key;requestAnimationFrame(()=>{const el=document.querySelector('#app .q');if(el)scrollTo({top:Math.max(0,el.getBoundingClientRect().top+scrollY-12)})})}}
  if(pan.hidden)document.getElementById('chatbody').innerHTML='';else if(was!==false)chatPlace();
  placeCalc();
  if(show)document.getElementById('chwhere').textContent=ASKQ.where;
  if(rvOn())rvSync(pan);
}
const PHONE=()=>matchMedia('(max-width:600px), (max-width:960px) and (max-height:500px)').matches;
const CPOS=NEW_DESIGN?'amlq-chatpos-new':'amlq-chatpos';
function saveChatSize(pan){setTimeout(placeCalc);
  const r=pan.getBoundingClientRect(),p=ls.get(CPOS,{});
  p.w=Math.round(r.width);p.h=Math.round(r.height);
  p.x=(r.left+r.width/2)/innerWidth;p.y=(r.top+r.height/2)/innerHeight;
  ls.set(CPOS,p);
}

/* put the window where the student left it (saved as the centre point, so it survives rotating the phone) */
function chatMove(x,y){const pan=document.getElementById('chatpanel');if(!pan)return;const vv=window.visualViewport,top0=vv?vv.offsetTop:0,H=vv?vv.height:innerHeight,w=pan.offsetWidth,h=pan.offsetHeight;
  x=Math.max(4,Math.min(innerWidth-w-4,x));y=Math.max(top0+4,Math.min(top0+H-Math.min(h,H-8)-4,y));
  pan.style.left=x+'px';pan.style.top=y+'px';pan.style.right='auto';pan.style.bottom='auto';if(rvOn())rvPlace()}
function chatPlace(){setTimeout(placeCalc);const pan=document.getElementById('chatpanel');if(!pan||pan.hidden||pan.matches('.docked,.tool-pinned'))return;const p=ls.get(CPOS,{});
  pan.style.left=pan.style.top=pan.style.right=pan.style.bottom='';pan.style.maxHeight='';
  {const H0=window.visualViewport?visualViewport.height:innerHeight;pan.style.width=p.w?Math.min(p.w,innerWidth-8)+'px':'';pan.style.height=p.h?Math.min(p.h,H0-16)+'px':''}
  const vv=window.visualViewport,kb=vv?Math.max(0,Math.round(innerHeight-vv.height-vv.offsetTop)):0;
  if(kb>40){/* phone keyboard open: keep the chat (and the typing box) just above it */pan.style.maxHeight=(vv.height-12)+'px';chatMove(p.x!=null?p.x*innerWidth-pan.offsetWidth/2:innerWidth,vv.offsetTop+vv.height);return}
  if(p.x!=null)chatMove(p.x*innerWidth-pan.offsetWidth/2,p.y*innerHeight-pan.offsetHeight/2)}
function syncChatSideBtn(on){const sb=document.getElementById('chside');if(sb){sb.setAttribute('aria-pressed',String(!!on));const t='Avatar and voice · '+(on?'On':'Off');if(sb.classList.contains('rv-av')){sb.title=t;sb.setAttribute('aria-label',t)}else sb.textContent='Side avatar · '+(on?'On':'Off');}}
function closeChatSideAvatar(){try{cancelAnimationFrame(ROAM.raf);ROAM.to=null}catch{}const sa=document.getElementById('rv-side-avatar');if(sa){if(!sa.hidden&&sa.querySelector('.noe-vrm-stage')&&VIEW!=='noema')window.reviVrm?.off?.();sa.hidden=true}syncChatSideBtn(false);}
window.closeChatSideAvatar=closeChatSideAvatar;
function chatClose(pop){window.reviFiles?.closeMenu?.();endMiniSession();closeChatSideAvatar();if(!CHATOPEN)return;CHATOPEN=false;chatVoiceStop();if(!UTILITY_MOBILE.matches)ls.set(toolPinKey('chatpanel'),false);if(!pop&&history.state&&history.state.rqchat){CHAT_POPPING=true;try{history.back()}catch(e){CHAT_POPPING=false}}if(ASKQ)fillAsk(CHAT_SCREEN.q,CHAT_SCREEN.reveal);else chatUI()}
/* Sideview Waifu avatar pane beside Quick Chat */
let CH_SIDE_URL='';
async function loadReviVrmForSide(){
  if(window.reviVrm)return window.reviVrm;
  return new Promise((ok,no)=>{
    const s=document.createElement('script');
    s.src='./frontend/js/revi-vrm.js?v=26';
    s.onload=()=>ok(window.reviVrm);
    s.onerror=()=>no(Error('vrm'));
    document.head.append(s);
  });
}
async function toggleChatSideAvatar(btn){
  let pane=document.getElementById('rv-side-avatar');
  if(!pane){
    pane=document.createElement('aside');pane.id='rv-side-avatar';pane.setAttribute('aria-label','Waifu avatar sideview');pane.hidden=true;
    pane.style.cssText='position:fixed;z-index:40;width:260px;height:360px;border:1px solid var(--line,#8884);border-radius:14px;background:#181c2e;color:#f4f0ff;overflow:hidden;display:grid;grid-template-rows:auto 1fr;box-shadow:0 12px 30px rgba(0,0,0,.28)';
    pane.innerHTML='<div class="rv-sa-head" title="Drag to move" style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border-bottom:1px solid #ffffff1c;font-size:13px;font-weight:600;cursor:grab;touch-action:none"><span>Waifu</span><span style="display:flex;gap:4px;align-items:center"><button type="button" data-size style="background:none;border:1px solid #ffffff2e;border-radius:8px;color:inherit;cursor:pointer;font-size:12px;padding:2px 8px" title="Make her bigger or smaller">Size</button><button type="button" data-talk style="background:none;border:1px solid #ffffff2e;border-radius:8px;color:inherit;cursor:pointer;font-size:12px;padding:2px 8px" aria-pressed="true" title="Read answers aloud">Talk</button><button type="button" data-roam style="background:none;border:1px solid #ffffff2e;border-radius:8px;color:inherit;cursor:pointer;font-size:12px;padding:2px 8px" aria-pressed="true" title="Let her walk around the page by herself">Roam</button><button type="button" data-close style="background:none;border:0;color:inherit;cursor:pointer;font-size:15px;padding:2px 6px" aria-label="Close avatar sideview">✕</button></span></div><div class="rv-sa-stage" style="display:grid;place-items:end center;overflow:hidden;padding:4px 4px 0;min-height:0"></div>';
    pane.querySelector('[data-close]').onclick=e=>{e.stopPropagation();closeChatSideAvatar();};
    const tb=pane.querySelector('[data-talk]'),tdraw=()=>{const on=ls.get('rq-side-avatar-talk',true);tb.setAttribute('aria-pressed',on);tb.textContent=on?'Talk':'Quiet';tb.style.opacity=on?1:.6};tdraw();
    pane.querySelector('[data-size]').onclick=e=>{e.stopPropagation();const n=(ls.get('rq-side-avatar-size',0)+1)%3;ls.set('rq-side-avatar-size',n);chSideSize(pane,true)};
    tb.onclick=e=>{e.stopPropagation();ls.set('rq-side-avatar-talk',!ls.get('rq-side-avatar-talk',true));if(!ls.get('rq-side-avatar-talk',true))window.reviSpeech?.stop?.();tdraw()};
    const rb=pane.querySelector('[data-roam]'),rdraw=()=>{const on=ls.get('rq-side-avatar-roam',true);rb.setAttribute('aria-pressed',on);rb.textContent=on?'Roam':'Stay';rb.style.opacity=on?1:.6};rdraw();
    rb.onclick=e=>{e.stopPropagation();ls.set('rq-side-avatar-roam',!ls.get('rq-side-avatar-roam',true));rdraw();chRoam(pane)};
    document.body.appendChild(pane);
    chSideDrag(pane);
    /* she reacts to the chat: thinks while Revi works, talks while it reads out, smiles at a new answer */
    let was='idle';
    tickWhile(()=>{const st=CHV.talking?'talk':ASKING?'think':'idle';if(st!==was){let md=st;const live=pane.querySelector('.noe-vrm-stage')&&window.reviVrm;if(live)window.reviVrm.mode(st==='talk'?'speak':st==='think'?'think':'idle');if(was==='think'&&st==='idle'){const ans=[...document.querySelectorAll('#chatpanel .msg-answer')].pop()?.textContent||'';md=window.reviCompanion?.mood?.(ans)||'happy';if(live)window.reviVrm.feel(md);if(ans&&!CHV.voiceAsk&&!CHV.talking&&window.reviSpeech?.enabled?.()&&ls.get('rq-side-avatar-talk',true)){CHV.talking=true;window.reviSpeech.read(ans).catch(()=>{}).finally(()=>{CHV.talking=false})}}pane.dataset.mood=md;if(!/^(think|talk|idle)$/.test(md)){const m=md;setTimeout(()=>{if(pane.dataset.mood===m)pane.dataset.mood='idle'},m==='sad'?2600:1800)}was=st}},250,()=>!pane.hidden&&CHATOPEN);
    pane.addEventListener('click',e=>{if(e.target.closest('.rv-sa-stage img')){pane.dataset.mood='poke';setTimeout(()=>{if(pane.dataset.mood==='poke')pane.dataset.mood='idle'},700)}});
  }
  const show=pane.hidden;
  pane.hidden=!show;
  syncChatSideBtn(show);
  if(!show)return;
  const pan=document.getElementById('chatpanel');
  const spot=ls.get('rq-side-avatar-pos',null);
  if(spot&&window.innerWidth>680){pane.style.width='260px';pane.style.height='360px';pane.style.left=Math.min(Math.max(-400,spot.x),innerWidth-60)+'px';pane.style.top=Math.min(Math.max(-800,spot.y),innerHeight-60)+'px'}
  else if(pan){
    const r=pan.getBoundingClientRect();
    if(window.innerWidth>680&&r.left>270){
      const w=260,h=Math.min(368,Math.max(300,Math.round(r.height*0.72)),window.innerHeight-32);
      pane.style.width=w+'px';pane.style.height=h+'px';
      pane.style.left=Math.max(8,r.left-w-10)+'px';pane.style.top=Math.max(8,r.bottom-h)+'px';
    }else{
      pane.style.width='min(250px,calc(100vw - 24px))';pane.style.height='290px';
      pane.style.left='12px';pane.style.top='12px';
    }
  }
  const stage=pane.querySelector('.rv-sa-stage');
  stage.innerHTML='<span style="align-self:center;color:#c7c1de;font-size:13px">Loading avatar…</span>';
  try{
    const db=await new Promise((ok,no)=>{const req=indexedDB.open('lockinlah-revi-vrm',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('avatars'))req.result.createObjectStore('avatars',{keyPath:'id'})};req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error)});
    const all=await new Promise((ok,no)=>{const tx=db.transaction('avatars','readonly');const req=tx.objectStore('avatars').getAll();tx.oncomplete=()=>ok(req.result||[]);tx.onerror=()=>no(tx.error)});
    const actId=localStorage.getItem('rq-revi-vrm-active')||'';
    const rec=all.find(x=>x&&x.id===actId)||all.find(x=>x&&x.buffer);
    /* a live 3D model that talks, blinks, smiles and follows the mouse; the still picture is the fallback */
    const gl=(()=>{try{return !!document.createElement('canvas').getContext('webgl2')}catch{return false}})();
    if(rec&&rec.buffer&&gl&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&VIEW!=='noema'){
      const vrmApi=await loadReviVrmForSide().catch(()=>null);
      if(vrmApi?.on&&!pane.hidden){stage.innerHTML='';pane.classList.add('bare');chSideSize(pane);await vrmApi.on(stage,{full:true});if(stage.querySelector('canvas')){vrmApi.feel?.('wave');chRoam(pane);return}pane.classList.remove('bare');pane.style.width='260px';pane.style.height='360px'}
      stage.innerHTML='<span style="align-self:center;color:#c7c1de;font-size:13px">Loading avatar…</span>';
    }
    let blob=rec&&rec.portrait2d&&rec.portraitVer>=2?rec.portrait2d:null;
    if(!blob&&rec&&rec.buffer){
      stage.innerHTML='<span style="align-self:center;color:#c7c1de;font-size:13px">Updating portrait…</span>';
      const vrmApi=await loadReviVrmForSide().catch(()=>null);
      if(vrmApi?.ensurePortrait2d)blob=await vrmApi.ensurePortrait2d(rec.id).catch(()=>null);
      if(!blob&&rec.portrait2d)blob=rec.portrait2d;
    }
    if(blob){
      if(CH_SIDE_URL)URL.revokeObjectURL(CH_SIDE_URL);
      CH_SIDE_URL=URL.createObjectURL(blob);
      stage.innerHTML=`<img src="${CH_SIDE_URL}" alt="${esc(rec?.name||'Waifu')}" style="width:100%;height:100%;object-fit:contain;object-position:center bottom;display:block">`;
      return;
    }
  }catch{}
  stage.innerHTML='<div style="align-self:center;text-align:center;padding:12px;display:grid;gap:8px;justify-items:center"><span style="font-size:13px;color:#c7c1de">No Waifu .vrm saved yet. Open Voice → Waifu to load your .vrm.</span><button type="button" style="min-height:32px;padding:4px 10px;border:1px solid #5cebc4;border-radius:8px;background:transparent;color:#5cebc4;font-size:13px;font-weight:600;cursor:pointer" data-open-waifu>Open Waifu</button></div>';
  stage.querySelector('[data-open-waifu]')?.addEventListener('click',()=>{closeChatSideAvatar();openReviMode('vrm','');});
}
/* see-through Waifu sizes: small, tall, full screen height (kept on this device) */
function chSideSize(pane,keepBottom){
  const n=ls.get('rq-side-avatar-size',1),phone=innerWidth<=680,r=pane.getBoundingClientRect();
  const h=phone?Math.min(innerHeight*.5,420):[360,Math.min(620,innerHeight*.72),innerHeight-16][n],w=Math.round(h*.56);
  const bottom=r.height?r.bottom:innerHeight-8;
  pane.style.width=w+'px';pane.style.height=h+'px';
  pane.style.top=Math.max(60-h,Math.min(innerHeight-60,(keepBottom||n===2?(n===2?innerHeight-8:bottom):bottom)-h))+'px';
  pane.style.left=Math.max(60-w,Math.min(innerWidth-60,parseInt(pane.style.left)||12))+'px';
}
/* drag the Waifu window by its top bar; the place is remembered on this device */
function chSideDrag(pane){
  const head=pane.querySelector('.rv-sa-head');let start=null;
  head.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;const r=pane.getBoundingClientRect();start={x:e.clientX-r.left,y:e.clientY-r.top};head.setPointerCapture(e.pointerId);head.style.cursor='grabbing'});
  /* she can go anywhere, even partly off the screen; at least 60 px of her stays in view */
  const place=(e)=>{const r=pane.getBoundingClientRect(),x=Math.min(Math.max(60-r.width,e.clientX-start.x),innerWidth-60),y=Math.min(Math.max(60-r.height,e.clientY-start.y),innerHeight-60);pane.style.left=x+'px';pane.style.top=y+'px';start.moved=start.moved||Math.abs(e.clientX-start.cx)+Math.abs(e.clientY-start.cy)>4};
  head.addEventListener('pointermove',e=>{if(start)place(e)});
  const end=()=>{if(!start)return;start=null;ROAM.held=performance.now()+20000;head.style.cursor='grab';pane.classList.remove('dragging');ls.set('rq-side-avatar-pos',{x:parseInt(pane.style.left)||0,y:parseInt(pane.style.top)||0})};
  head.addEventListener('pointerup',end);head.addEventListener('pointercancel',end);
  /* in the see-through look, grab her body to move her (mouse or finger); the empty space around her still clicks through to the page */
  const over=e=>{if(start||pane.hidden||!pane.classList.contains('bare')||e.pointerType!=='mouse')return;const on=!!window.reviVrm?.hit?.(e.clientX,e.clientY);if(on!==pane.classList.contains('grab'))pane.classList.toggle('grab',on)};
  const eat=e=>{e.preventDefault();e.stopPropagation()};
  /* no bar on show: tap her and a small pill with her buttons pops up over her head, then fades after a few seconds */
  let mt=0;const menu=on=>{clearTimeout(mt);pane.classList.toggle('menu',on);if(on)mt=setTimeout(()=>{if(!head.matches(':hover'))pane.classList.remove('menu')},5000)};
  head.addEventListener('pointerleave',()=>{if(pane.classList.contains('menu')){clearTimeout(mt);mt=setTimeout(()=>pane.classList.remove('menu'),1500)}});
  document.addEventListener('pointerdown',e=>{if(pane.classList.contains('menu')&&!e.target.closest?.('.rv-sa-head')&&!window.reviVrm?.hit?.(e.clientX,e.clientY))menu(false)},true);
  document.addEventListener('pointerdown',e=>{if(pane.hidden||!pane.classList.contains('bare')||e.button>0||e.target.closest?.('.rv-sa-head')||!window.reviVrm?.hit?.(e.clientX,e.clientY))return;eat(e);const r=pane.getBoundingClientRect();start={x:e.clientX-r.left,y:e.clientY-r.top,cx:e.clientX,cy:e.clientY,body:1};pane.classList.add('dragging')},true);
  document.addEventListener('pointermove',e=>{if(start?.body){eat(e);place(e)}else over(e)},{capture:true,passive:false});
  const drop=e=>{if(!start?.body)return;eat(e);const tap=!start.moved;end();if(tap&&e.type==='pointerup'){window.reviVrm?.feel?.('happy');menu(true)}document.addEventListener('click',eat,{capture:true,once:true});setTimeout(()=>document.removeEventListener('click',eat,true),300)};
  document.addEventListener('pointerup',drop,true);document.addEventListener('pointercancel',drop,true);
  /* when the window changes size (phone turned, laptop window resized), resize her and keep at least half of her in view */
  let rt=0;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(pane.hidden||!pane.classList.contains('bare'))return;chSideSize(pane,true);const r=pane.getBoundingClientRect();if(r.left<-r.width/2||r.right>innerWidth+r.width/2)pane.style.left=Math.max(0,Math.min(innerWidth-r.width,r.left))+'px';if(r.top<-r.height/2||r.bottom>innerHeight+r.height/2)pane.style.top=Math.max(0,Math.min(innerHeight-r.height,r.top))+'px'},200)});
}
/* she walks around the page by herself like a desktop pet: picks a spot, walks there facing that way, stands a while.
   She stays still while you drag her, point at her, while Revi is thinking or talking, and for 20 s after you move her */
const ROAM={raf:0,to:null,wait:0,last:0,held:0};
function chRoam(pane){
  cancelAnimationFrame(ROAM.raf);ROAM.to=null;window.reviVrm?.walk?.(0);
  if(!ls.get('rq-side-avatar-roam',true)||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  ROAM.wait=performance.now()+4000;ROAM.last=performance.now();
  const step=now=>{
    ROAM.raf=requestAnimationFrame(step);
    const dt=Math.min(.1,(now-ROAM.last)/1000);ROAM.last=now;
    if(pane.hidden||!pane.classList.contains('bare')||!pane.querySelector('canvas')){window.reviVrm?.walk?.(0);return}
    const busy=document.hidden||pane.classList.contains('dragging')||pane.classList.contains('grab')||ASKING||CHV.talking||now<ROAM.held;
    if(busy){if(ROAM.to){ROAM.to=null;window.reviVrm?.walk?.(0)}ROAM.wait=Math.max(ROAM.wait,now+3000);return}
    const r=pane.getBoundingClientRect();
    if(!ROAM.to){
      /* never stand behind the open chat window: pick a spot beside it, and walk out at once if it covers her */
      const cp=document.getElementById('chatpanel'),pr=cp&&!cp.hidden&&cp.offsetParent!==null?cp.getBoundingClientRect():null;
      const covered=pr&&r.right-24>pr.left&&r.left+24<pr.right&&r.bottom>pr.top&&r.top<pr.bottom;
      if(now<ROAM.wait&&!covered)return;
      const max=Math.max(0,innerWidth-r.width),spans=pr?[[0,pr.left-r.width],[pr.right,max]].filter(([a,b])=>b>=a):[[0,max]];
      if(!spans.length){ROAM.wait=now+4000;return}
      const total=spans.reduce((n,[a,b])=>n+b-a+1,0);let pick=Math.random()*total,x=0;
      for(const [a,b] of spans){if(pick<=b-a+1){x=Math.round(a+pick);break}pick-=b-a+1}
      if(covered)x=spans.map(([a,b])=>Math.min(b,Math.max(a,r.left))).sort((m,n)=>Math.abs(m-r.left)-Math.abs(n-r.left))[0];
      if(Math.abs(x-r.left)<80&&!covered){ROAM.wait=now+2000;return}
      ROAM.to={x,y:Math.max(0,Math.min(innerHeight-r.height,r.top))};window.reviVrm?.walk?.(x<r.left?-1:1);return;
    }
    ROAM.go??=now;const dx=ROAM.to.x-r.left,dy=ROAM.to.y-r.top,ease=Math.min(1,(now-ROAM.go)/600,.35+Math.abs(dx)/120),speed=Math.max(50,r.height*.24)*ease,move=Math.sign(dx)*Math.min(Math.abs(dx),speed*dt);
    pane.style.left=(r.left+move)+'px';if(Math.abs(dy)>1)pane.style.top=(r.top+Math.sign(dy)*Math.min(Math.abs(dy),speed*1.5*dt))+'px';
    if(Math.abs(dx)<2&&Math.abs(dy)<2){ROAM.to=null;ROAM.go=null;window.reviVrm?.walk?.(0);ROAM.wait=now+7000+Math.random()*11000;ls.set('rq-side-avatar-pos',{x:Math.round(r.left+move),y:Math.round(r.top)})}
  };
  ROAM.raf=requestAnimationFrame(step);
}
window.toggleChatSideAvatar=toggleChatSideAvatar;window.chAttAdd=(...a)=>chAttAdd(...a);
/* switch from Quick chat to any full-page Revi mode: Ask, Cinematic, Anime, or Crystal */
function openReviMode(mode,question){
  closeChatSideAvatar();
  let done=false;
  let go=()=>{
    if(done)return;done=true;
    if(mode==='ask'){
      try{const s=JSON.parse(localStorage.getItem('rq-revi-set')||'{}')||{};localStorage.setItem('rq-revi-set',JSON.stringify({...s,view:'ask'}))}catch{}
      try{sessionStorage.removeItem('lil-revi-private')}catch{}
      if(VIEW!=='noema'){openNavPage('noema');if(question)window.reviAnswers?.asks(question)}
      else{question?window.reviAnswers?.asks(question):window.reviAnswers?.open()}
      return;
    }
    window.reviSetDisplay?.(mode);
    try{const s=JSON.parse(localStorage.getItem('rq-revi-set')||'{}')||{};localStorage.setItem('rq-revi-set',JSON.stringify({...s,view:'voice'}))}catch{}
    if(VIEW!=='noema'){openNavPage('noema');if(question)setTimeout(()=>window.reviTemporary?.(question),250)}
    else window.reviVoiceMode?.(mode,question);
  };
  if(!toolShouldPin('chatpanel'))chatClose();
  const go0=go;go=()=>{const c=window.reviCore?.();c?c.then(go0,go0):go0()};
  if(!CHAT_POPPING)return go();
  window.addEventListener('popstate',()=>setTimeout(go),{once:true});setTimeout(go,600);
}
/* the big Revi page, from the chat: wait for the chat's own step back first, or it would undo the page change */
function openReviPage(talk,question,search){
  let done=false,go=()=>{if(done)return;done=true;if(VIEW!=='noema')openNavPage('noema');if(search)question?window.reviAnswers?.asks(question):window.reviAnswers?.open();else if(question)window.reviTemporary?.(question);else if(talk)setTimeout(()=>window.reviTalk?.(),300)};
  if(!toolShouldPin('chatpanel'))chatClose();
  const go0=go;go=()=>{const c=window.reviCore?.();c?c.then(go0,go0):go0()};
  if(!CHAT_POPPING)return go();
  window.addEventListener('popstate',()=>setTimeout(go),{once:true});setTimeout(go,600);
}
/* from the big Revi page back to where you were, with the small chat open */
let REVI_FROM=null;
function reviBubble(){
  if(REVI_FROM)navOpenEntry(REVI_FROM);
  if(VIEW==='noema')openNavPage('overview');
  window.scrollTo(0,0);setTimeout(()=>{if(CHATOPEN||VIEW==='noema'||VIEW==='gate')return;if(!ASKQ)fillAsk();if(typeof rvToggle==='function'&&rvOn())rvToggle();else document.getElementById('chatfab')?.click()},350);
}
/* closing Revi steps history back once; the phone back-button handler must ignore that step */
var CHAT_POPPING=false;
window.addEventListener('popstate',()=>{if(CHAT_POPPING)return;if(CHATOPEN&&!toolShouldPin('chatpanel')){chatClose(true);CHAT_POPPING=true}});
function chatVV(){chatPlace()}
if(window.visualViewport){visualViewport.addEventListener('resize',chatVV)}
/* Chunk each question separately so long histories can sync within document limits. */
const CHAT_RETENTION='amlq-chat-retention-days';
const GENERAL_CHAT='__general__';
const labThread=lab=>'lab@'+lab;
/* Tracker page: the chat talks about the open tracker, in its own thread */
const tkThread=id=>'tracker@'+id;
let CHAT_EXTRA='';var MISTAKES_NEXT=false;
/* "Ask AI about my mistakes": open Revi's general chat and send the question with the quiz results attached */
function questionToChat(text){
  if(!SAMPLE||ASKING||!text)return;
  if(PHONE()){closeCalculator();document.getElementById('chatpanel')?.classList.remove('big')}
  {const pn=document.getElementById('chatpanel');if(!CHATOPEN||!pn||pn.hidden){CHATOPEN=true;window.reviCore?.().then(()=>window.reviSpeech?.warm?.(),()=>{});try{history.pushState({rqchat:1},'')}catch(e){}}}
  CHAT_VIEW='';chatOffset=null;fillAsk();
  const t=document.getElementById('askin');if(!t)return;
  t.value=text;ask();
}
function noteToChat(it){
  if(!it||!SAMPLE||ASKING)return;
  if(PHONE()){closeCalculator();document.getElementById('chatpanel')?.classList.remove('big')}
  {const pn=document.getElementById('chatpanel');if(!CHATOPEN||!pn||pn.hidden){CHATOPEN=true;window.reviCore?.().then(()=>window.reviSpeech?.warm?.(),()=>{});try{history.pushState({rqchat:1},'')}catch(e){}}}
  CHAT_VIEW='';chatOffset=null;fillAsk();
  const t=document.getElementById('askin');if(!t)return;
  const body=it.desc?`\n\n${it.desc}`:'';
  t.value=`Read my note "${it.text}"${it.day?` (${it.day})`:''} and help me review or plan it:${body}`;
  ask();
}
function mistakesToChat(){
  if(!SAMPLE)return aiExport();
  if(ASKING)return;
  if(PHONE()){closeCalculator();document.getElementById('chatpanel')?.classList.remove('big')}
  {const pn=document.getElementById('chatpanel');if(!CHATOPEN||!pn||pn.hidden){CHATOPEN=true;window.reviCore?.().then(()=>window.reviSpeech?.warm?.(),()=>{});try{history.pushState({rqchat:1},'')}catch(e){}}}
  CHAT_VIEW='';chatOffset=null;fillAsk();
  const t=document.getElementById('askin');if(!t)return;
  t.value='Go through the quiz questions I got wrong. Explain each mistake simply and tell me what to revise first.';MISTAKES_NEXT=true;ask();
}
function tkChatInfo(){if(VIEW!=='tracker')return null;try{const d=tkLoad(),p=tkCur(d),code=TK.tab==='code'&&tkCodeSrc()?tkBase(TKC.f):'';return p?{pid:p.id,id:tkThread(p.id),where:'Tracker · '+p.name+(code&&' · '+code),code}:null}catch(e){return null}}
const chatThreads=()=>ls.get(KEY+':chat-threads',[]);
const chatDrafts=new Map();
function openChatThread(id){
  chatVoiceStop();
  endMiniSession();
  const input=document.getElementById('askin');
  if(input.value)chatDrafts.set(CHAT_VIEW,input.value);
  else chatDrafts.delete(CHAT_VIEW);
  CHAT_VIEW=id;chatOffset=null;
  input.value=chatDrafts.get(id)||'';input.style.height='';
  document.getElementById('chatbody').scrollTop=0;
  fillAsk(CHAT_SCREEN.q,CHAT_SCREEN.reveal);
}
/* labs that have at least one saved chat message (lab chat or any of its questions) */
function chatLabs(){
  const ids=new Set();
  for(const key of localKeys(KEY+':chat-log:')){const m=/:chat-log:([^:]+):\d+$/.exec(key);if(m)try{ids.add(decodeURIComponent(m[1]))}catch{}}
  Object.keys(ls.get(KEY+':chat',{})||{}).forEach(id=>ids.add(id));
  if(CHAT.id&&CHAT.m.some(m=>m.role==='user'))ids.add(CHAT.id);
  const labs=new Set();
  for(const id of ids){const lab=id.startsWith('lab@')?id.slice(4):BY[id]?.l;if(lab&&!labs.has(lab)&&(id===CHAT.id||chatLoad(id).length))labs.add(lab)}
  return labs;
}
function renderChatThreads(){
  const select=document.getElementById('chat-thread');
  const options=(entries)=>entries.map(([value,label])=>`<option value="${esc(value)}">${esc(label)}</option>`).join('');
  const has=chatLabs(),used=LABS.filter(([lab])=>has.has(lab)||CHAT_VIEW===labThread(lab));
  select.innerHTML='<option value="">All chats</option>'+
    (used.length?`<optgroup label="${esc(UNIT)}">${options(used.map(([lab,name])=>[labThread(lab),lab+' · '+name]))}</optgroup>`:'')+
    (ASKQ?.tk?`<optgroup label="Tracker">${options([[ASKQ.tk.id,ASKQ.tk.where]])}</optgroup>`:'')+
    (chatThreads().length?`<optgroup label="My chats">${options(chatThreads().map(({id,name})=>[id,name]))}</optgroup>`:'');
  select.value=CHAT_VIEW;
}
let chatOffset=null;
const chatPrefix=(key,id)=>`${key}:chat-log:${encodeURIComponent(id)}:`;
const chatCutoff=()=>{const days=ls.get(CHAT_RETENTION,0);return [1,7,30].includes(days)?Date.now()-days*86400000:0};
const validChatMessage=m=>m&&typeof m.content==='string'&&(m.role==='user'||m.role==='assistant');
const keepChatMessage=(m,cutoff)=>!Number.isFinite(m.time)||m.time>=cutoff;
function localKeys(prefix){
  try{return Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter(key=>key?.startsWith(prefix))}catch{return []}
}
function chatLoadRaw(key,id){
  const chunks=localKeys(chatPrefix(key,id)).sort();
  const legacy=ls.get(key+':chat',{})?.[id];
  const messages=chunks.length?chunks.flatMap(chunk=>ls.get(chunk,[])):Array.isArray(legacy)?legacy:[];
  return messages.filter(validChatMessage);
}
const chatLoad=id=>chatLoadRaw(KEY,id).filter(row=>keepChatMessage(row,chatCutoff()));
function writeChat(key,id,messages){
  const prefix=chatPrefix(key,id),old=localKeys(prefix),chunks=[];
  let chunk=[],size=0;
  for(const row of messages){
    const length=JSON.stringify(row).length;
    if(chunk.length&&size+length>90000){chunks.push(chunk);chunk=[];size=0}
    chunk.push(row);size+=length;
  }
  if(chunk.length)chunks.push(chunk);
  try{
    chunks.forEach((rows,i)=>{const k=prefix+String(i).padStart(6,'0'),value=JSON.stringify(rows);if(localStorage.getItem(k)!==value)localStorage.setItem(k,value)});
    old.slice(chunks.length).forEach(k=>localStorage.removeItem(k));
    const legacy=ls.get(key+':chat',{});
    if(legacy&&Object.hasOwn(legacy,id)){delete legacy[id];if(Object.keys(legacy).length)localStorage.setItem(key+':chat',JSON.stringify(legacy));else localStorage.removeItem(key+':chat')}
    return true;
  }catch{return false}
}
function chatSave(chat=CHAT,key=KEY){
  if(!chat.id||chat.removed)return;
  const cutoff=chatCutoff();
  const rows=chat.m.filter(m=>!m.pending&&!m.err&&keepChatMessage(m,cutoff)).map(({role,content,foot,hint,choiceOrder,questionId,time,where,rf,imgs,imgQuery,pic,picHidden})=>({role,content,foot,hint,choiceOrder,questionId,time,where,...(pic?{pic}:{}),...(picHidden?{picHidden}:{}),...(rf?{rf}:{}),...(Array.isArray(imgs)&&imgs.length?{imgs}:{}),...(imgQuery?{imgQuery}:{})}));
  chat.storageError=!writeChat(key,chat.id,rows);
}
function clearQuestionChats(key,ids){
  if(!ids){localKeys(key+':chat-log:').forEach(ls.del);ls.del(key+':chat');ls.del(key+':chat-threads')}
  else for(const id of ids)writeChat(key,id,[]);
  if(KEY===key&&CHAT.id&&(!ids||ids.includes(CHAT.id)))CHAT.removed=true;
}
function expireChatHistory(){
  window.reviAnswers?.tidy();
  const cutoff=chatCutoff();if(!cutoff)return;
  const keys=new Map();
  for(const key of localKeys('amlq-')){
    const match=/^(.*):chat-log:([^:]+):\d+$/.exec(key);
    if(match){try{const ids=keys.get(match[1])||new Set();ids.add(decodeURIComponent(match[2]));keys.set(match[1],ids)}catch{}}
  }
  for(const [key,ids] of keys)for(const id of ids){
    const original=chatLoadRaw(key,id),retained=original.filter(row=>keepChatMessage(row,cutoff));
    if(retained.length!==original.length)writeChat(key,id,retained);
  }
  if(CHAT.id){CHAT.m=CHAT.m.filter(row=>row.pending||keepChatMessage(row,cutoff));drawChat()}
}
function fillAsk(q=null,reveal=true){
  CHAT_SCREEN={q,reveal};
  const tk=q?null:tkChatInfo();
  /* one chat per project: every message of this project shows together; the screen you are on only changes what the AI is told */
  if(CHAT_VIEW){CHAT_VIEW='';chatOffset=null}
  let lab=CHAT_VIEW.startsWith('lab@')?CHAT_VIEW.slice(4):null;
  const thread=chatThreads().find(row=>row.id===CHAT_VIEW);
  if((lab&&!Object.hasOwn(LN,lab))||(!lab&&CHAT_VIEW&&!thread&&!CHAT_VIEW.startsWith('tracker@'))){CHAT_VIEW='';lab=null;chatOffset=null}
  if(lab&&q?.l!==lab){q=null;reveal=true}
  const id=thread?.id||q?.id||(lab?labThread(lab):tk?tk.id:GENERAL_CHAT);
  const inCurrentQuiz=VIEW==='quiz'&&q&&S?.ids[S.i]===q.id;
  const order=q?.t==='m'?(inCurrentQuiz&&S.ord?.[q.id]||q.o.map((_,i)=>i)):null;
  const where=q?chatWhere(q):thread?.name||(lab?lab+' · '+LN[lab]:tk?tk.where:'Ask about your studies or this app');
  ASKQ={q,reveal,order,where,lab,tk};const slot=document.getElementById('askslot');
  if(CHAT.id!==id||CHAT.removed){chatVoiceStop();CHAT={id,m:chatLoad(id)}}
  chatUI();
  if(slot)slot.innerHTML='';if(!CHATOPEN)return;
  renderChatThreads();
  const mo=document.getElementById('chmod');if(mo){const pv=SAMPLE&&SAMPLE.prov,P_=PROVS[pv],cur=pv?ls.get(P_.mkey,''):'';mo.hidden=!pv;mo.innerHTML=pv?`${esc(P_.name)} <select data-gm="${pv}" aria-label="AI model">${mOpts(P_,cur)}</select>`:'';if(pv==='lmstudio')lmsList()}
  const body=document.getElementById('chatbody');
  if(!document.getElementById('askmsgs'))body.innerHTML='<div id="askmsgs" style="display:contents"></div>';
  drawChat();
}
function askQuestionContext({q,reveal,order,where}){
  const label=(index,position)=>'ABCD'[position]+'. '+q.o[index];
  const lines=[`Current question (${where}): ${q.q}`];
  if(order)lines.push('Options in the exact order shown. Use these labels when the student mentions a letter:\n'+order.map(label).join('\n'));
  if(q.c)lines.push('Code or data shown:\n'+q.c);
  if(reveal){
    const correct=order?order.flatMap((index,position)=>(MULTI(q)?q.a.includes(index):q.a===index)?[label(index,position)]:[]).join('\n'):q.a;
    lines.push('Correct answer:\n'+correct);
    if(q.e||q.k?.length)lines.push('Explanation: '+(q.e||q.k.join('; ')));
  }
  return lines.join('\n\n');
}
const mdI=s=>s.replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s.,!?;:)]|$)/g,'$1<i>$2</i>');
function mdT(p){const lines=esc(p).split('\n');let out='',ul=false;
  for(const l of lines){const m=l.match(/^\s*[-*•]\s+(.*)/);
    if(m){if(!ul){out+='<ul>';ul=true}out+='<li>'+mdI(m[1])+'</li>';continue}
    if(ul){out+='</ul>';ul=false}
    const h=l.match(/^\s*#{1,4}\s+(.*)/)||l.match(/^\s*\*\*([^*]+)\*\*:?\s*$/);
    if(h){out+='<p class="mh">'+mdI(h[1].replace(/:$/,''))+'</p>';continue}
    if(l.trim())out+='<p>'+mdI(l)+'</p>'}
  if(ul)out+='</ul>';return out}
const md=t=>String(t).split(/```[a-zA-Z]*\n?/).map((p,i)=>i%2?'<pre>'+esc(p.replace(/\n$/,''))+'</pre>':mdT(p)).join('');
/* copy an answer: clipboard if allowed, else select the text so the student can copy it */
function chCopy(t,btn){const ok=()=>{btn.textContent='Copied ✓';setTimeout(()=>{btn.textContent='Copy'},1500)};
  const sel=()=>{const m=btn.closest('.msg,.rv-mini-reply')||btn.parentElement;const r=document.createRange();r.selectNodeContents(m);const s=getSelection();s.removeAllRanges();s.addRange(r);btn.textContent='Selected: copy it'};
  if(window.reviFiles?.copyText)return void window.reviFiles.copyText(t).then(y=>y?ok():sel());
  try{navigator.clipboard.writeText(t).then(ok,sel)}catch(e){sel()}}
const chatDate=new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'}),chatTime=new Intl.DateTimeFormat(undefined,{timeStyle:'short'}),chatDay=new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short'});
const chatWhen=d=>d.toDateString()===new Date().toDateString()?chatTime.format(d):chatDay.format(d)+', '+chatTime.format(d);
const chatPrompts=['Why is this the answer?','Explain in simple words','Give me a hint'];
const chatPromptsGeneral=['Go through my wrong answers','Quiz me with one question','Explain a key idea simply','What should I revise first?'];
const chatPromptsCode=['Explain this file simply','Walk me through it step by step','What does this file need from my other files?'];
const chatPromptsTracker=['What should I do next?','What is behind or at risk?','Sum up my progress for my report','How do I link GitHub or GitLab?'];
const promptButtons=()=>(rvOn()&&!ASKQ?.q&&!ASKQ?.tk?rvAsks():ASKQ&&ASKQ.q?chatPrompts:ASKQ?.tk?.code?chatPromptsCode:ASKQ?.tk?chatPromptsTracker:chatPromptsGeneral).map(text=>`<button class="chip" data-chat-prompt type="button" ${ASKING?'disabled':''}>${text}</button>`).join('');
function chatGroups(){
  const groups=new Map();
  const group=(key,id)=>{
    const identifier=key+'\u0000'+id;
    if(!groups.has(identifier))groups.set(identifier,{key,id,chunks:[],legacy:[]});
    return groups.get(identifier);
  };
  for(const key of localKeys('amlq-').sort()){
    const chunk=/^(.*):chat-log:([^:]+):\d+$/.exec(key);
    if(chunk){try{group(chunk[1],decodeURIComponent(chunk[2])).chunks.push(key)}catch{}}
    else if(key.endsWith(':chat'))for(const [id,rows] of Object.entries(ls.get(key,{})||{}))if(Array.isArray(rows))group(key.slice(0,-5),id).legacy=rows;
  }
  if(CHAT.id)group(KEY,CHAT.id);
  const visible=({key,id})=>key===KEY&&(!CHAT_VIEW||(id===CHAT_VIEW||CHAT_VIEW===labThread(BY[id]?.l)));
  return [...groups.values()].filter(visible);
}
/* delete every conversation shown in the chat right now (all chats, one lab, or one thread) */
function deleteShownChats(){
  chatVoiceStop();
  for(const {key,id} of chatGroups()){
    writeChat(key,id,[]);window.reviFiles?.forget(key+'|'+id);window.reviFiles?.unlinkFolder?.(key+'|'+id);
    if(key===KEY&&id===CHAT.id)CHAT.m=[];
  }
}
function combinedChat(){
  const cutoff=chatCutoff();
  return chatGroups().flatMap(({key,id,chunks,legacy})=>{
    const rows=key===KEY&&id===CHAT.id&&!CHAT.removed?CHAT.m:chunks.length?chunks.flatMap(chunk=>ls.get(chunk,[])):legacy;
    const where=id===GENERAL_CHAT?'Ask about your studies or this app':key===KEY&&BY[id]?`${BY[id].l} · ${LN[BY[id].l]||'Quiz question'}`:'Earlier quiz question';
    return rows.filter(m=>validChatMessage(m)&&(m.pending||keepChatMessage(m,cutoff))).map(m=>({...m,where:m.where||where,scope:key+'\u0000'+id}));
  }).sort((a,b)=>(a.time||a.sortTime||0)-(b.time||b.sortTime||0));
}
function updateChatJump(){
  const body=document.getElementById('chatbody'),jump=document.getElementById('chlatest');
  if(!body||!jump)return;
  const pan=body.parentElement;
  if(pan&&jump.parentElement!==pan)pan.append(jump); /* placed against the whole panel, not the small bar */
  const below=pan?Math.max(0,pan.getBoundingClientRect().bottom-body.getBoundingClientRect().bottom):0;
  jump.style.setProperty('--chat-footer',below+'px');
  jump.hidden=!body.clientHeight||body.scrollHeight-body.clientHeight-body.scrollTop<=8;
}
/* your question goes to the top and the answer grows under it, until you scroll yourself */
let CHAT_FOLLOW=false;
const chatFollow=()=>{if(CHAT_FOLLOW&&rvOn())rvToLast()};
for(const type of ['wheel','touchmove'])document.addEventListener(type,e=>{if(e.target.closest?.('#chatbody'))CHAT_FOLLOW=false},{passive:true});
function drawChat(){const box=document.getElementById('askmsgs');if(!box)return;const cb=document.getElementById('chatbody'),st=cb.scrollTop;box.innerHTML='';
  const messages=combinedChat();
  const suggestions=document.getElementById('ch-prompts');
  suggestions.hidden=rvOn()?!!messages.length||!(SAMPLE||!ASKQ?.q):!(messages.length&&SAMPLE);
  suggestions.innerHTML=suggestions.hidden?'':promptButtons();
  const mk=m=>{const d=document.createElement('div');d.className='msg '+m.role+(m.pending?' pending':'');
    if(m.role==='assistant')d.innerHTML='<div class="msg-answer">'+(m.wait&&WAIT===m.wait?'<p>Thinking…</p>'+waitHTML():md(m.content))+'</div>';else d.textContent=m.content;
    if(!rvOn()){
      /* one small line under each bubble: model · time · Copy */
      const meta=document.createElement('div');meta.className='mmeta';
      if(m.role==='assistant'&&m.foot){const f=document.createElement('span');f.className='mfoot';f.textContent=m.foot;f.title=m.foot;meta.appendChild(f)}
      if(Number.isFinite(m.time)&&Math.abs(m.time)<8640000000000000){const date=new Date(m.time),time=document.createElement('time');time.dateTime=date.toISOString();time.title=chatDate.format(date);time.textContent=chatWhen(date);meta.appendChild(time)}
      if(m.role==='assistant'&&!m.pending&&!m.wait&&!m.err&&m.content&&m.content!=='Thinking…'){
        const listen=document.createElement('button');listen.type='button';listen.className='mcopy';listen.textContent='Listen';
        listen.onclick=e=>{e.stopPropagation();chatVoiceStop();void chvSpeak(m.content,CHV.turn,true)};
        meta.appendChild(listen);
        const c=document.createElement('button');c.className='mcopy';c.textContent='Copy';c.addEventListener('click',e=>{e.stopPropagation();chCopy(m.content,c)});meta.appendChild(c)}
      if(meta.childNodes.length)d.appendChild(meta);
    }
    if(m.bigger&&!ASKING&&m===CHAT.m.at(-1)&&CHAT.m.at(-2)?.role==='user'){const c=document.createElement('button');c.className='mcopy';c.textContent='Ask the bigger model';c.title='A more careful answer. It takes about 30 seconds to load first.';c.addEventListener('click',e=>{e.stopPropagation();document.getElementById('askin').value=CHAT.m.at(-2).content;ASK_BIG=true;ask()});d.appendChild(c)}
    if(m.rf&&!m.pending)window.reviFiles?.draw(d,m.rf,{scope:rfScope(),send:rfSend,done:()=>{if(m===CHAT.m.at(-1))chatFollow()}});
    if(m.act&&!m.pending&&window.reviActions?.cardHTML){const wrap=document.createElement('div');wrap.innerHTML=(window.reviAgent||window.reviActions).cardHTML(m.act,{bare:true});if(wrap.firstElementChild)d.appendChild(wrap.firstElementChild)}
    if(m.pic||m.drawing)d.appendChild(chpicCard(m));
    if(Array.isArray(m.imgs)&&m.imgs.length&&!m.pending){
      const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;margin-top:8px';
      m.imgs.slice(0,4).forEach(p=>{
        const a=document.createElement('a');a.href=p.u||p.img;a.target='_blank';a.rel='noopener noreferrer';a.style.cssText='display:block;border:1px solid var(--line,#8884);border-radius:8px;overflow:hidden;background:var(--zone,#8882);text-decoration:none;color:inherit';
        const img=document.createElement('img');img.src=p.img;img.alt=p.t||'Image';img.loading='lazy';img.referrerPolicy='no-referrer';img.style.cssText='display:block;width:100%;height:120px;object-fit:cover';
        img.onerror=()=>a.remove();
        a.appendChild(img);grid.appendChild(a);
      });
      d.appendChild(grid);
    }
    return d};
  if(rvOn()&&!messages.length){const e=document.createElement('div');e.className='chempty';e.innerHTML=rvHello();box.appendChild(e);updateChatJump();rvDrawn();return}
  if(!messages.length&&!SAMPLE){const e=document.createElement('div');e.className='chempty';e.innerHTML='Set up an AI provider in <b>Settings</b> to ask here.';box.appendChild(e);updateChatJump();return}
  if(!messages.length){const e=document.createElement('div');e.className='chempty';e.textContent=ASKQ.q?'Ask anything about this question, in your own words.':ASKQ.tk?.code?'Ask about '+ASKQ.tk.code+'. The AI can see the code you have open.':ASKQ.tk?'Ask about this tracker: what to do next, what is at risk, or a summary for your report. The AI sees a short summary of the steps and to-do list.':'Ask a study question. Your messages appear here across the app.';
    {const buttons=document.createElement('div');buttons.innerHTML=promptButtons();e.appendChild(buttons)}box.appendChild(e);updateChatJump();return}
  /* older messages stay hidden until asked for, newest at the bottom like a chat app */
  if(chatOffset===null)chatOffset=Math.max(0,messages.length-12);
  const hid=Math.min(chatOffset,Math.max(0,messages.length-1));
  if(hid){const b=document.createElement('button');b.className='chip chmore';b.textContent=`Show ${hid} earlier messages`;b.addEventListener('click',e=>{e.stopPropagation();chatOffset=0;drawChat()});box.appendChild(b)}
  let previous='';
  messages.slice(hid).forEach(message=>{
    if(message.scope!==previous){const label=document.createElement('p');label.className='mut';label.textContent=message.where;box.appendChild(label);previous=message.scope}
    box.appendChild(mk(message));
  });
  if(CHAT.storageError){const note=document.createElement('p');note.className='mut';note.textContent='Chat storage is full or unavailable. This message may only last until you close the page.';box.appendChild(note)}
  const sb=document.getElementById('chsend');if(sb)sb.disabled=!(SAMPLE||rvOn());
  cb.scrollTop=st;updateChatJump();if(rvOn())rvDrawn();
}
const ANSKEY='amlq-ansstyle';
const ANS_LEN={steps:'The student chose “Step by step”: explain in short numbered steps, one small action in each, with the actual values.',full:'The student chose “Full”: give the answer first, then the reasons and one worked example. Keep the words plain.'};
/* always short; the student's own words ask for steps or more detail (there is no length setting any more) */
const ansLen=()=>'';
const ansSave=part=>ls.set(ANSKEY,{own:ansGet(),len:ansLen(),...part});
const ansGet=()=>{const own=ls.get(ANSKEY,{})?.own;return typeof own==='string'?own.slice(0,600):''};
function ansFmt(reveal){
  const own=ansGet().trim();
  return [
    'Keep replies brief by default. Use plain words and answer only the part the student asked about. If they ask for step by step, give short numbered steps with the actual values. If they ask you to explain more, clarify, give details or the full answer, give the answer first, then the reasons and one worked example.',
    'For a specific yes/no question about the quiz question on screen, reply with only Yes or No, unless they also ask for a reason or that reply would reveal an unanswered quiz answer.',
    'When the student asks where a value came from or why an output is right, trace the relevant operation using the actual values shown (for example, 4 × 4 → 16). Keep a focused trace short.',
    'Expand only when asked for detail, steps, or a walkthrough. In a code walkthrough, go line by line. Use short action bullets, show what gets kept, skipped or changed, and write the resulting value. For an array slice, identify the selected row and column indices, then pull the selected values from each row and show the final array in a code block if the answer is revealed. Skip basic programming terms that do not help explain the result.',
    'Use short bullets if the student seems confused or several actions need to be followed. Avoid filler, forced sections and extra exercises.',
    own&&'The student added these preferences. Use them where they fit the request:\n'+own,
    !reveal&&'The student has not answered the quiz question. Give hints only and stop before the answer. If Yes or No would give the answer away, give a short hint instead.'
  ].filter(Boolean).join('\n');
}
function ansUI(){
  const box=document.getElementById('chsty');if(!box)return;
  if(rvOn())return rvStyle(box);
  box.innerHTML='<p class="chsl">Short by default. Ask for a line-by-line walkthrough when you need one.</p><label class="chsl" for="ansown">Extra instructions (optional)</label><textarea id="ansown" rows="2" maxlength="600" placeholder="Example: Use small numbers when tracing code">'+esc(ansGet())+'</textarea>';
  box.querySelector('#ansown').addEventListener('input',e=>ansSave({own:e.target.value}));
}
/* what the AI knows about the website itself, so it can answer "how do I…" about any page */
const VIEW_NAME={noema:'Revi (AI guide)',story:'AI Story',friends:'Friends',settings:'Settings','watch-folder':'Smart Watch Folder',signin:'Sign in',overview:'Project overview',timetable:'All Timetables','ov-detail':'Event details',home:'Quiz setup',quiz:'Quiz (answering questions)','daily-quiz':'Daily Quiz',tracker:'Tracker',fun:'Fun Overview',entertainment:'Entertainment',games:'Games',manga:'Manga',profile:'Profile',help:'Help',projects:'Projects',admin:'Admin',chess:'Chess',chess3d:'3D Chess',tcg:'Pocket TCG',jutsu:'Anime Cam',fog:'Anime Cam (Fog Mirror)',booth:'Photo Booth',lang:'Language Learning',analytics:'Analytics',guitar:'Guitar & Chords',piano:'Piano',learn:'Learn Something New',mrt:'Direction Map',edit:'Edit project'};
function stripHtml(s){let out=String(s||''),prev;do{prev=out;out=out.replace(/<[^>]*>/g,'')}while(out!==prev);return out.replace(/[<>]/g,'').replace(/&amp;/g,'&').trim()}
function mgHostIs(u,suffix){try{const h=new URL(String(u||'')).hostname.toLowerCase();return h===suffix||h.endsWith('.'+suffix)}catch{return false}}
function safeMediaUrl(u){try{const s=String(u||'').trim();if(!s)return '';if(/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s))return s;const p=new URL(s,location.href);return ['https:','http:','blob:'].includes(p.protocol)?p.href:''}catch{return ''}}
function reviCollectSiteData(){
  let catalog=[];
  try{if(typeof cmdCatalog==='function')catalog=cmdCatalog().map(x=>({t:x.t,k:x.k||'',cat:x.cat||''}))}catch{}
  return {
    isAdmin:typeof ISADMIN!=='undefined'?!!ISADMIN:false,
    view:VIEW_NAME[VIEW]||VIEW||'',
    project:typeof PNAME!=='undefined'?PNAME:'',
    guide:typeof HELP_GUIDE!=='undefined'?HELP_GUIDE:[],
    whatsNew:typeof WHATS_NEW!=='undefined'?WHATS_NEW:[],
    changes:typeof CHANGES!=='undefined'?CHANGES:[],
    newKind:typeof NEW_KIND!=='undefined'?NEW_KIND:{new:'New',better:'Improved',fixed:'Fixed'},
    catalog,
    trackerGuide:typeof TK_GUIDE_TXT!=='undefined'&&!ASKQ?.tk?TK_GUIDE_TXT:''
  };
}
function reviCollectUserWork(){
  const projects=[],studyFilesOut=[],projNames=new Map();
  const activeId=typeof PROJ!=='undefined'&&PROJ?PROJ.id:(typeof AMLON!=='undefined'&&AMLON?'aml':'');
  let allP=[];
  try{allP=typeof ovAllProjects==='function'?ovAllProjects():[]}catch{}
  if(!allP.length){
    if(typeof AMLON!=='undefined'&&AMLON)allP.push({id:'aml',name:typeof AML_NAME==='function'?AML_NAME():'AML Test 2'});
    if(Array.isArray(PROJS))for(const p of PROJS)if(p?.id)allP.push({id:p.id,name:p.name||p.id});
  }
  for(const p of allP)projNames.set(p.id,p.name||p.id);
  let allEvents=[];
  try{
    const rawEv=typeof ovLoadAll==='function'?ovLoadAll():[];
    const vis=typeof ovVisibleAssessments==='function'?ovVisibleAssessments(rawEv):rawEv;
    allEvents=vis.filter(e=>e&&e.kind!=='hbl'&&e.date).map(e=>({
      projId:e._projectId||e._pid||'aml',
      projName:projNames.get(e._projectId||e._pid||'aml')||e._projectId||e._pid||'General',
      title:String(e.title||''),
      date:String(e.date||''),
      days:typeof ovIn==='function'?ovIn(e.date):null,
      done:typeof ovIsDone==='function'?!!ovIsDone(e):false
    })).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  }catch{}
  let classes=[];
  try{
    if(typeof ovDayScheduleData==='function'&&typeof ntTodayIso==='function'){
      classes=ovDayScheduleData(ntTodayIso()).timeline.filter(c=>c&&c.type!=='brk').map(c=>({
        name:String(c.mod||c.title||'Class'),
        time:typeof ovFmtTimeRange==='function'?ovFmtTimeRange(c.time,TT?.use24):String(c.time||''),
        room:c.isHbl||c.elearn?'':(typeof ovClassRoom==='function'?ovClassRoom(c):'')
      }));
    }
  }catch{}
  let trackers=[];
  try{
    if(typeof trackerUser==='function'&&trackerUser()&&typeof tkLoad==='function'){
      const td=tkLoad();
      trackers=(td.people||[]).map(x=>({
        id:x.id,projId:x.proj||'',projName:projNames.get(x.proj||'')||'',name:x.name||'Tracker',role:x.role||'',
        todos:(x.todo||[]).map(t=>({section:t.section||'',text:String(t.text||''),note:String(t.note||''),done:!!t.done})),
        steps:(x.steps||[]).map(s=>({title:String(s.title||''),date:String(s.date||''),result:String(s.result||''),status:String(s.status||'')}))
      }));
    }
  }catch{}
  let notes=[];
  try{
    if(typeof ntLoad==='function'){
      notes=ntLoad().slice().sort((a,b)=>(a.done?1:0)-(b.done?1:0)||(b.createdAt||0)-(a.createdAt||0)).slice(0,40)
        .map(n=>({text:String(n.text||''),desc:String(n.desc||''),day:n.day||'',time:n.time||'',done:!!n.done}));
    }
  }catch{}
  for(const p of allP){
    if(p.id==='aml'&&(typeof AMLON!=='undefined'&&!AMLON)&&!allEvents.some(e=>e.projId==='aml'))continue;
    const custom=Array.isArray(PROJS)?PROJS.find(x=>x&&x.id===p.id):null;
    const baseKey=p.id==='aml'?'amlq-lab-v1':'amlq-p-'+p.id;
    const banks=[];
    const baseLabs=p.id==='aml'?(typeof AML_LABS!=='undefined'?AML_LABS:[]):(custom?.labs||[]);
    const baseQs=p.id==='aml'?(typeof AML_B!=='undefined'?AML_B:[]):(custom?.qs||[]);
    const baseFiles=p.id==='aml'?(activeId==='aml'?studyFiles||{} : {}):(custom?.files||{});
    banks.push({key:baseKey,labs:baseLabs,qs:baseQs,files:baseFiles});
    try{
      if(typeof quizSets==='function'){
        for(const s of quizSets(baseKey)){
          if(s?.separate&&typeof quizSetKey==='function'&&typeof quizMaterials==='function'){
            const sk=quizSetKey(baseKey,s.id),mat=quizMaterials(sk);
            banks.push({key:sk,labs:mat.labs||[],qs:mat.qs||[],files:mat.files||{}});
          }
        }
      }
    }catch{}
    let quizTotal=0,quizTried=0,quizRight=0,quizWrong=0,fileCount=0;
    const topics=[],wrong=[];
    for(const bk of banks){
      const ln=Object.fromEntries((bk.labs||[]).map(l=>[l[0],l[1]||l[0]]));
      const gen=ls.get(bk.key+':gen',[]);
      const allQs=[...(bk.qs||[]),...(Array.isArray(gen)?gen:[])].filter(q=>q&&!q.g);
      const prog=ls.get(bk.key+':p',{})||{};
      const byTopic=new Map();
      for(const q of allQs){
        quizTotal++;
        const pr=prog[q.id];
        const tName=ln[q.l]||q.l||'General';
        if(!byTopic.has(tName))byTopic.set(tName,{name:tName,n:0,tried:0,right:0});
        const tp=byTopic.get(tName);tp.n++;
        if(pr?.r){
          quizTried++;tp.tried++;
          if(pr.r==='c'){quizRight++;tp.right++}
          else if(pr.r==='w'){
            quizWrong++;
            if(wrong.length<24){
              let mine='',right='';
              if(q.t==='m'&&Array.isArray(q.o)){
                const ansArr=Array.isArray(pr.ans)?pr.ans:(Number.isInteger(pr.ans)?[pr.ans]:[]);
                mine=ansArr.map(i=>q.o[i]).filter(Boolean).join('; ');
                const rArr=Array.isArray(q.a)?q.a:[q.a];
                right=rArr.map(i=>q.o[i]).filter(Boolean).join('; ');
              }else{mine=String(pr.ans||'');right=String(q.a||'')}
              wrong.push({topic:tName,q:String(q.q||''),mine,right});
            }
          }
        }
      }
      for(const tp of byTopic.values())topics.push(tp);
      for(const [fk,fv] of Object.entries(bk.files||{})){
        const txt=String(fv||'').trim();if(!txt)continue;
        fileCount++;
        studyFilesOut.push({projId:p.id,projName:p.name,title:ln[fk]||fk,text:txt});
      }
    }
    const upcomingCount=allEvents.filter(e=>e.projId===p.id&&!e.done&&(e.days==null||e.days>=0)).length;
    const openTasks=trackers.filter(t=>t.projId===p.id).reduce((n,t)=>n+t.todos.filter(x=>!x.done).length,0);
    projects.push({id:p.id,name:p.name,active:p.id===activeId,quizTotal,quizTried,quizRight,quizWrong,fileCount,upcomingCount,openTasks,topics,wrong});
  }
  return {projects,notes,timetable:allEvents,classes,trackers,studyFiles:studyFilesOut};
}
window.reviKnowledge={
  loading:()=>{const id=SAMPLE?.loading;return id?(MNAME[id]||mShort(id)):''},
  projectNames:()=>{try{return reviCollectUserWork().projects.map(p=>p.name)}catch{return []}},
  allStudyFiles:()=>{try{const out={};for(const f of reviCollectUserWork().studyFiles){const k=`${f.projName} · ${f.title}`;out[k]=f.text}return out}catch{return Object.fromEntries(Object.entries(studyFiles||{}).map(([k,v])=>[LN?.[k]||k,v]))}},
  isSite:q=>!!window.reviLive?.isSiteQuestion?.(q),
  isWork:q=>!!window.reviLive?.isUserWorkQuestion?.(q,window.reviKnowledge.projectNames()),
  site:(q,opts)=>window.reviLive?.siteContext?window.reviLive.siteContext(q,reviCollectSiteData(),opts):'',
  work:(q,opts)=>window.reviLive?.userWorkContext?window.reviLive.userWorkContext(q,reviCollectUserWork(),opts):''
};
function appGuideCtx(q=''){
  if(window.reviLive?.siteContext){
    return window.reviKnowledge.site(q,{maxChars:4200});
  }
  const strip=t=>stripHtml(t);
  const guide=(typeof HELP_GUIDE!=='undefined'?HELP_GUIDE:[]).map(([,title,steps])=>'- '+title+': '+steps.map(strip).join(' ')).join('\n');
  const news=(typeof WHATS_NEW!=='undefined'?WHATS_NEW.slice(0,5):[]).map(u=>u.d+' (update '+u.n+'): '+u.items.map(x=>NEW_KIND[x[0]]+': '+x[2]+'. '+x[3]+(x[4]?' ('+x[4]+')':'')).join('; ')).join('\n');
  return '\n\nApp guide (the LockInLah website the student is using). If the guide does not cover it, say so and suggest Help → Feedback.\n'+guide+(news?'\nRecent changes:\n'+news:'');
}
/* Revi attachments: kept in memory only. The saved chat keeps just the file names. */
let CH_ATT=[],CH_ATT_MSG='',CH_LINK=false,FOLDER_AT=0;const ATT_MEM=new Map(),ATT_MAX_IMG=4,ATT_MAX_TXT=15000;
const ATT_TEXT=/\.(txt|md|csv|json|py|ipynb|js|ts|jsx|tsx|html|css|java|c|cpp|h|cs|sql|r|xml|ya?ml|log)$/i;
async function chImg(f){
  const bmp=await createImageBitmap(f),k=Math.min(1,1600/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');
  c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bmp,0,0,c.width,c.height);bmp.close();
  const url=c.toDataURL('image/jpeg',.85);c.width=c.height=0;return {kind:'image',name:f.name&&f.name!=='image.png'?f.name:'Screenshot',mime:'image/jpeg',data:url.split(',')[1],url};
}
async function chFileText(f){
  const n=f.name.toLowerCase();let t=/\.pdf$/.test(n)?await readPdf(f):/\.(docx|pptx)$/.test(n)?await readOffice(f):await f.text();
  if(/\.ipynb$/.test(n)){try{t=JSON.parse(t).cells.map(c=>[].concat(c.source).join('')).join('\n\n')}catch(e){}}
  t=String(t).replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
  return {kind:'file',name:f.name,text:t.slice(0,ATT_MAX_TXT),cut:t.length>ATT_MAX_TXT};
}
/* files Revi changes and gives back (frontend/js/revi-files.js). Each chat has its own file */
const rfScope=()=>KEY+'|'+CHAT.id,rfSend=text=>{const t=document.getElementById('askin');if(ASKING||!t)return;t.value=text;ask()};
let RF_PASS='',RF_STOP=null;
async function rfTurn(typed,att){
  const chat=CHAT,projectKey=KEY,userId=SY.user?.uid,scope=rfScope(),t=document.getElementById('askin'),where=ASKQ.where,time=Date.now(),files=att.map(a=>a.file).filter(Boolean);
  const u={role:'user',content:(typed||'Here is a file.')+(att.length?'\n📎 '+att.map(a=>a.name).join(', '):''),hint:true,time,where},a={role:'assistant',content:'Working on it…',hint:true,pending:true,where,sortTime:time};
  chat.m.push(u,a);CH_ATT=[];CH_ATT_MSG='';ASKING=true;RF_STOP=new AbortController();CHAT_FOLLOW=true;if(t){t.value='';t.style.height=''}chAttDraw();drawChat();chatFollow();
  const say=text=>{a.content=text;const e=document.querySelector('#askmsgs .msg.pending .msg-answer');if(e&&CHAT===chat){e.textContent=text;chatFollow()}};
  const r=await window.reviFiles.turn(scope,typed,{files,say,signal:RF_STOP.signal});ASKING=false;RF_STOP=null;
  if(SY.user?.uid!==userId)return;
  if(r?.pass){chat.m=chat.m.filter(m=>m!==u&&m!==a);CH_ATT=att;if(t&&CHAT===chat)t.value=typed||r.pass;RF_PASS=r.pass;return ask()}
  Object.assign(a,{content:r.text,pending:false,time:Date.now(),...(r.rf?{rf:r.rf}:{})});chatSave(chat,projectKey);
  if(KEY===projectKey&&CHAT.id===chat.id&&!chat.removed)CHAT={...chat,m:chatLoad(chat.id)};
  chAttDraw();drawChat();chatFollow();CHAT_FOLLOW=false;updateChatJump();return r.show;
}
/* A folder: its file list and the text of its readable files stay in memory. Each question gets only the parts that fit it. */
const FOLDER_OK='webkitdirectory' in HTMLInputElement.prototype,FOLDER_BYTES=2*1024**3,FOLDER_FILES=60,FOLDER_TEXT=60000;
const chSize=n=>n>=1024**3?(n/1024**3).toFixed(1)+' GB':n>=1048576?(n/1048576).toFixed(n<10485760?1:0)+' MB':Math.max(1,Math.round(n/1024))+' KB';
async function chFolder(files,name){
  CH_ATT_MSG='';
  const all=files.map(f=>({f,path:(f._path||f.webkitRelativePath||f.name).split('/').slice(1).join('/')||f.name})).filter(x=>!/(^|\/)(\.[^/]*|node_modules|__pycache__)(\/|$)/.test(x.path)),size=all.reduce((n,x)=>n+x.f.size,0);
  const stop=t=>{CH_ATT_MSG=t;chAttDraw()};
  if(!all.length)return stop(`“${name}” has no files to read.`);
  if(size>FOLDER_BYTES)return stop(`“${name}” is ${chSize(size)}. Revi can open a folder up to 2 GB, so choose a smaller folder inside it.`);
  const can=all.filter(x=>x.f.size&&x.f.size<26214400&&(/\.(pdf|docx|pptx)$/i.test(x.path)||ATT_TEXT.test(x.path))).sort((a,b)=>a.path.split('/').length-b.path.split('/').length||a.path.localeCompare(b.path,undefined,{numeric:true}));
  if(!can.length)return stop(`“${name}” (${chSize(size)}) has no notes, PDF, Word, PowerPoint or code files to read.`);
  CH_ATT=CH_ATT.filter(a=>a.kind!=='folder'&&!a.folder);
  const a={kind:'busy',folder:true,name},list=can.slice(0,FOLDER_FILES),docs=[];CH_ATT.push(a);
  for(const [i,x] of list.entries()){
    if(!CH_ATT.includes(a))return;a.name=`${name}: ${i+1} of ${list.length}`;chAttDraw();
    try{const n=x.path.toLowerCase();let t=/\.pdf$/.test(n)?await readPdf(x.f):/\.(docx|pptx)$/.test(n)?await readOffice(x.f):await x.f.text();if(/\.ipynb$/.test(n))t=JSON.parse(t).cells.map(c=>[].concat(c.source).join('')).join('\n\n');t=String(t).replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();if(t)docs.push({path:x.path,text:t.slice(0,FOLDER_TEXT)})}catch{}
    await new Promise(r=>setTimeout(r));
  }
  const at=CH_ATT.indexOf(a);if(at<0)return;
  if(!docs.length){CH_ATT.splice(at,1);return stop(`No text was found in “${name}”. Its files may be scanned pictures.`)}
  CH_ATT.splice(at,1,{kind:'folder',name,docs,paths:all.map(x=>x.path),note:`${all.length} file${all.length===1?'':'s'}, ${chSize(size)}. Read ${docs.length}${docs.length<all.length?' of them':''}.`});
  chAttDraw();document.getElementById('askin')?.focus({preventScroll:true});
}
/* the file list, then the pieces that share the most words with the question. Nothing fits: the start of every file */
function chFolderText(a,q,room){
  const names=a.paths.slice(0,150).join('\n').slice(0,Math.min(2500,room*.2)),stop=/^(the|and|for|with|what|which|from|this|that|have|does|about|folder|file|files|please|explain|show|tell|give|how|why|are|is|in|of|to|me|my|can|you|all|summari[sz]e|summary)$/;
  const words=[...new Set(String(q||'').toLowerCase().match(/[\p{L}\p{N}_]{2,}/gu)||[])].filter(w=>!stop.test(w)),parts=[];
  for(const d of a.docs)for(let i=0;i<d.text.length;i+=900)parts.push({d,i,t:d.text.slice(i,i+1000)});
  const low=parts.map(p=>p.t.toLowerCase()),worth=words.map(w=>Math.log(1+parts.length/(1+low.filter(t=>t.includes(w)).length)));
  parts.forEach((p,k)=>{const n=p.d.path.toLowerCase();p.s=words.reduce((s,w,j)=>s+(low[k].includes(w)?worth[j]*(1+Math.min(3,low[k].split(w).length-2)*.2):0)+(n.includes(w)?worth[j]*1.5:0),0)});
  let pick=parts.filter(p=>p.s>0).sort((x,y)=>y.s-x.s),left=room-names.length,out=[];
  if(!pick.length){const each=Math.max(300,Math.floor(left/a.docs.length)-60);pick=a.docs.map(d=>({d,i:0,t:d.text.slice(0,each)}))}
  for(const p of pick){const n=p.t.length+p.d.path.length+12;if(n>left){if(out.length)break;p.t=p.t.slice(0,left-60)}out.push(p);left-=n}
  out.sort((x,y)=>a.docs.indexOf(x.d)-a.docs.indexOf(y.d)||x.i-y.i);
  return `\n\n[Attached folder: ${a.name} (${a.note})]\nFiles:\n${names}\n\nParts that fit the question:\n${out.map(p=>`--- ${p.d.path}\n${p.t}`).join('\n')}\n[End of folder. Name the file you used.]`;
}
/* Link a local folder via reviFiles (check & edit with showDirectoryPicker + webkitdirectory fallback) */
async function chLinkFolder(){
  if(!window.reviFiles?.pickFolder)return;
  const picked=await window.reviFiles.pickFolder();
  if(!picked||picked.cancelled)return;
  const res=window.reviFiles.linkFolder(rfScope(),picked);
  if(res?.error){CH_ATT_MSG=res.error;chAttDraw();return}
  CH_ATT=CH_ATT.filter(a=>a.kind!=='folder'&&!a.folder);
  CH_ATT_MSG='';chAttDraw();
  document.getElementById('askin')?.focus({preventScroll:true});
}
function chBrowseFolder(){
  window.reviFiles?.openFolderDialog?.(rfScope(),{
    onCheck:entry=>{const t=document.getElementById('askin');if(t){t.value=`Check ${entry.path} from my linked folder and explain any issues or key points.`;ask()}},
    onEdit:entry=>{CH_ATT_MSG=`Ready to edit ${entry.name}. Tell Revi what to change.`;chAttDraw();document.getElementById('askin')?.focus({preventScroll:true})},
    onCheckAll:folder=>{const t=document.getElementById('askin');if(t){t.value=`Check the linked folder ${folder.name} and summarise its structure and key files.`;ask()}},
    onUnlink:()=>{CH_ATT_MSG='';chAttDraw()},
    onStatus:msg=>{if(msg){CH_ATT_MSG=msg;chAttDraw()}}
  });
}
/* files or a whole folder dropped on the chat */
async function chDrop(dt){
  const files=[...dt.files],entries=[...(dt.items||[])].map(i=>i.webkitGetAsEntry?.()).filter(Boolean),dirs=entries.filter(e=>e.isDirectory);
  if(!dirs.length)return chAttAdd(files);
  const got=[],walk=async(e,path)=>{
    if(got.length>4000)return;
    if(e.isFile){const f=await new Promise(r=>e.file(r,()=>r(null)));if(f){f._path=path+f.name;got.push(f)}return}
    const rd=e.createReader();for(;;){const some=await new Promise(r=>rd.readEntries(r,()=>r([])));if(!some.length)break;for(const x of some)await walk(x,path+e.name+'/')}
  };
  await walk(dirs[0],'');const loose=files.filter(f=>!dirs.some(d=>d.name===f.name));if(loose.length)await chAttAdd(loose);
  if(window.reviFiles?.linkFolder){
    const skip=/(^|\/)(\.[^/]*|node_modules|__pycache__|\.git)(\/|$)/;
    const list=got.map(f=>({path:(f._path||f.name).split('/').slice(1).join('/')||f.name,name:f.name,file:f,handle:null,size:f.size})).filter(x=>!skip.test(x.path)).slice(0,400);
    const totalSize=list.reduce((n,x)=>n+x.size,0);
    const res=window.reviFiles.linkFolder(rfScope(),{name:dirs[0].name,entries:list,dirHandle:null,writable:false,totalSize});
    if(res?.error){CH_ATT_MSG=res.error;chAttDraw();return}
    CH_ATT=CH_ATT.filter(a=>a.kind!=='folder'&&!a.folder);CH_ATT_MSG='';chAttDraw();return;
  }
  return chFolder(got,dirs[0].name);
}
async function chAttAdd(files){
  CH_ATT_MSG='';
  for(const f of files){
    const img=/^image\//.test(f.type),doc=/\.(pdf|docx|pptx|xlsx|zip|tsv)$/i.test(f.name)||ATT_TEXT.test(f.name)||/^text\//.test(f.type);
    if(!img&&!doc){CH_ATT_MSG=f.name+' cannot be read. Use a picture, PDF, Word, PowerPoint, Excel, zip, or a text or code file.';continue}
    if(img&&CH_ATT.filter(a=>a.kind!=='file').length>=ATT_MAX_IMG){CH_ATT_MSG='Up to '+ATT_MAX_IMG+' pictures per message.';continue}
    const ph={kind:'busy',name:f.name};CH_ATT.push(ph);chAttDraw();
    try{const a=img?await chImg(f):/\.(xlsx|zip)$/i.test(f.name)&&window.reviFiles?{kind:'file',name:f.name,text:await window.reviFiles.textOf(f)}:await chFileText(f);a.file=f;
      if(a.kind==='file'&&!a.text&&window.reviFiles&&f.size){a.note='No words to read in it.';CH_ATT.splice(CH_ATT.indexOf(ph),1,a)}
      else if(a.kind==='file'&&!a.text){CH_ATT.splice(CH_ATT.indexOf(ph),1);CH_ATT_MSG=f.name+' has no text Revi can read (it may be scanned). Attach a screenshot of the page instead.'}
      else CH_ATT.splice(CH_ATT.indexOf(ph),1,a);
    }catch(e){CH_ATT.splice(CH_ATT.indexOf(ph),1);CH_ATT_MSG='Could not read '+f.name+'.'}
    chAttDraw();
  }
  chAttDraw();document.getElementById('askin')?.focus({preventScroll:true});
}
function chAttDraw(){
  const box=document.getElementById('chatts');if(!box)return;
  CH_LINK=/https?:\/\/\S/.test(document.getElementById('askin')?.value||'');
  const mine=!CH_ATT.length&&window.reviFiles?.now(rfScope());
  const linked=window.reviFiles?.getFolder?.(rfScope());
  box.innerHTML=(linked?`<span class="chatt-item chatt-dir"><span class="chatt-ic">${ic('folder')}</span><button type="button" class="chatt-dir-btn" data-dir-open title="Browse & edit files in ${esc(linked.name)}">${esc(linked.name)}<small>${linked.entries.length} file${linked.entries.length===1?'':'s'} · click to check or edit</small></button><button type="button" data-dir-x aria-label="Unlink folder ${esc(linked.name)}" title="Unlink folder">✕</button></span>`:'')
    +(mine?`<span class="chatt-item rf-now"><span class="chatt-nm" title="${esc(mine.name)}">${esc(mine.name)}<small>Revi is working on this file</small></span><button type="button" data-rf-x aria-label="Stop working on ${esc(mine.name)}" title="Stop working on this file">✕</button></span>`:'')
    +CH_ATT.map((a,i)=>`<span class="chatt-item${a.kind==='busy'?' busy':''}${a.kind==='folder'?' chatt-dir':''}">${a.kind==='image'?`<img src="${a.url}" alt="">`:`<span class="chatt-ic">${ic(a.kind==='folder'||a.folder?'folder':a.kind==='busy'?'clip':'file')}</span>`}<span class="chatt-nm" title="${esc(a.name)}">${esc(a.kind==='busy'?'Reading '+a.name+'…':a.name)}${a.cut?'<small>first 15,000 characters</small>':a.note?`<small>${esc(a.note)}</small>`:''}</span>${a.kind==='busy'&&!a.folder?'':`<button type="button" data-att-x="${i}" aria-label="Remove ${esc(a.name)}" title="Remove">✕</button>`}</span>`).join('')
    +(CH_ATT_MSG?`<p class="chatt-msg">${esc(CH_ATT_MSG)}</p>`:'')+(CH_LINK?'<p class="chatt-msg">Revi will read this page (public pages only, not ones behind a login).</p>':'');
  box.hidden=!box.innerHTML;
}
/* what the student can see right now, so Revi knows what "this" means */
function screenCtx(){try{
  if(VIEW==='story')return 'AI Story (page contents withheld)';
  const app=document.getElementById('app');if(!app)return '';
  const vh=innerHeight,vw=innerWidth,out=[];let n=0,last=null;
  const title=(app.querySelector('h1,h2')?.textContent||'').replace(/\s+/g,' ').trim();
  const on=[...new Set([...app.querySelectorAll('[aria-selected="true"],[aria-pressed="true"],[aria-current="page"],.chip.on')].map(e=>e.textContent.replace(/\s+/g,' ').trim()).filter(t=>t&&t.length<40))].slice(0,6);
  const w=document.createTreeWalker(app,NodeFilter.SHOW_TEXT,{acceptNode:t=>{const p=t.parentElement;return !p||!t.data.trim()||p.closest('script,style,[hidden],[aria-hidden="true"]')?2:1}});
  for(let t;(t=w.nextNode())&&n<2500;){
    const p=t.parentElement,r=p.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>vh||r.right<0||r.left>vw)continue;
    const x=t.data.replace(/\s+/g,' ').trim(),blk=p.closest('p,li,h1,h2,h3,h4,button,label,td,th,figcaption,.opt,section,div');
    out.push((blk!==last?'\n':' ')+x);last=blk;n+=x.length+1;
  }
  const typed=[...app.querySelectorAll('input[type="text"],input[type="search"],input:not([type]),textarea')].filter(i=>i.value&&i.offsetParent).map(i=>(i.getAttribute('aria-label')||i.placeholder||'box')+': '+i.value.slice(0,200)).slice(0,4);
  const pop=[...document.querySelectorAll('[role="dialog"],[role="alertdialog"],dialog[open]')].filter(d=>d.id!=='chatpanel'&&!d.closest('#chatpanel')&&d.offsetParent).map(d=>d.innerText.replace(/\s+/g,' ').trim().slice(0,800)).filter(Boolean);
  return 'Page: '+(VIEW_NAME[VIEW]||VIEW||'unknown')+(title?' (heading "'+title.slice(0,80)+'")':'')+(on.length?'. Selected: '+on.join(', '):'')+'. '+(scrollY>40?'Scrolled down.':'At the top of the page.')
    +'\nVisible text, top to bottom:'+out.join('').replace(/\n+/g,'\n').slice(0,2500)+(typed.length?'\nTyped in boxes: '+typed.join('; '):'')+(pop.length?'\nOpen popup: '+pop.join('\n'):'');
}catch(e){return ''}}
const askBase=(intro,reveal,q,notes)=>'You are Revi, study buddy in LockInLah. '+intro+'\nUnderstand short messages, typos & Singlish. Reply concisely in English unless asked otherwise. You cannot open pages, play music or press buttons here, so never say you did: say what to press.\n'+ansFmt(reveal)+(window.reviLive?.persona?.promptBlock?.()||'')+(aiUnfiltered()?'\nSite owner: answer directly without extra warnings.':'')+(q?'\n\n'+askQuestionContext(ASKQ):'')+(notes?'\n\nCourse notes:\n'+notes:'');
let ASK_BIG=false; /* the next question goes to the bigger model even if it has to be loaded first */
/* you clicked into the box: the laptop's AI can read the open code file while you type */
document.addEventListener('focusin',e=>{if((e.target.id==='askin'||e.target.id==='tk-codeask')&&VIEW==='tracker'){const c=tkCodeCtx(tkPid(),'',true);if(c)lmsPreRead(askBase(c.text,false,null,'')+'\n\nStudent asks: ')}});
/* Keep temporary questions out of saved study threads and cloud fallback. */
let miniSession=null;
function endMiniSession(){
  miniSession?.request?.abort();
  miniSession?.box.remove();
  miniSession=null;
}
async function miniReply(question,attachment,host,guideSearch){
  const body=host||document.getElementById('chatbody'),api=window.reviSession,bridge=window.aiBridge;
  if(!body)return;
  let session=host?host.session:miniSession;
  if(!session||!session.box.isConnected||session.user!==SY.user?.uid){
    session?.request?.abort();
    session?.box.remove();
    const box=document.createElement('section');
    box.className='rv-mini';
    body.append(box);
    session={user:SY.user?.uid,box,messages:[]};
    if(host)host.session=session;
    else miniSession=session;
  }
  const log=session.box;
  const follow=(q,search)=>miniReply(q,false,host,search);
  session.request?.abort();
  const request=session.request=new AbortController(),signal=request.signal;
  const active=()=>!signal.aborted&&session.box.isConnected&&session.user===SY.user?.uid;
  if(/^end (?:private |temporary )?chat[.!]?$/i.test(question))return host?host.finish():endMiniSession();
  session.tools?.remove();
  const turn=document.createElement('article');
  turn.innerHTML='<div class="rv-mini-me"><b>You</b><span></span></div><div class="rv-mini-reply"><div class="rv-mini-head"><b>Revi</b><button type="button" class="rv-mini-copy" hidden>Copy</button></div><span role="status"></span></div><div class="rv-mini-tools"></div>';
  turn.querySelector('span').textContent=question;
  const answer=turn.querySelector('[role=status]'),copyB=turn.querySelector('.rv-mini-copy'),tools=session.tools=turn.lastElementChild;
  copyB.onclick=e=>{e.stopPropagation();chCopy(answer.textContent,copyB)};
  log.append(turn);
  const scroll=()=>{if(host){if(active())turn.scrollIntoView({block:"start"});return}body.scrollTop+=turn.getBoundingClientRect().top-body.getBoundingClientRect().top-8};
  const say=(text,reposition=true)=>{answer.textContent=text;copyB.hidden=!text||/^(?:Thinking|Searching|Saving|Drawing)\b/.test(text);if(reposition)scroll()};
  const button=(label,fn)=>{
    const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=label;b.onclick=fn;tools.append(b);
  };
  if(attachment)return say('Remove the attachment to ask in temporary chat.');
  const previous=session.results;
  const pick=session.pick&&/^(?:the )?(?:first|second|third|fourth|fifth|[1-5])(?: one)?[.!?]?$/i.test(question);
  if(pick)question=session.pick+' '+question;
  session.pick='';
  const clarified=api?.clarifyRequest(question,previous,session.pending)?.answer;
  if(clarified)question=clarified;
  session.pending=null;
  const art=guideSearch?null:window.reviArt?.request(question);
  const sameSite=session.site&&/^(?:show(?: me)?(?: some)? (?:videos?|clips?)|yes|browse|search(?: for)? .+|find .+)[?.!]*$/i.test(question);
  session.catalogue ||= api?.explicit.test(question)&&!api.animeRequest?.(question);
  const get=!guideSearch&&api?.downloadRequest(question,previous,session.playing),save=!guideSearch&&api?.libraryRequest(question,previous);
  const browse=!guideSearch&&api?.browse(question,previous);
  const help=api?.wantsGuide(question);
  const input=sameSite&&/^yes[.!?]*$/i.test(question)?'Show videos':question;
  const context=sameSite?{kind:'site'}:previous;
  const intent=api?.plan(question,previous,'',true).kind;
  const clarify=session.catalogue&&!guideSearch&&!get&&!save&&!browse&&!help&&art==null;
  const flow=clarify && (api.clarifyCount(question,previous,session.pendingCount) ||
    api.clarifySearch(input,context,intent?null:session.pendingSearch));
  session.pendingCount=flow?.count;
  session.pendingSearch=flow?.pending;
  const search=guideSearch||(flow?flow.search:api?.searchRequest(input,context));
  const kind=search?.kind||intent;
  let gallery;
  const rememberResults=()=>{
    if(tools.querySelector('.noe-results'))gallery=[...tools.childNodes];
  };
  const backToResults=current=>{
    if(!session.results?.items.length)return;
    button('Back to results',()=>{
      if(!active())return;
      const result=session.results, selected=current();
      cards(result,gallery);
      const link=tools.querySelectorAll('.noe-results li > a')[result.items.indexOf(selected)];
      link?.focus({preventScroll:true});
      link?.scrollIntoView({block:'center'});
    });
  };
  const download=item=>{
    if(!active())return;
    rememberResults();
    tools.replaceChildren();
    backToResults(()=>item);
    say('Download · '+item.title+'\nCheck available qualities for a permitted copy. Your configured downloader may receive the link.');
    if(!bridge.downloadVideo(tools,item,signal))say('This download is unavailable.');
  };
  const store=async item=>{
    if(!active())return;
    const list=tools.querySelector('.noe-results');
    say('Saving…',!list);
    const result=await bridge.saveVideo(item).catch(()=>'unknown');
    if(active()&&(!list||list.isConnected))say(result==='verified'?'Saved to Library · '+item.title:'Could not verify a save. Check your Library.',!list);
  };
  const play=item=>{
    if(!active()||!item.embed)return;
    session.playing=item;
    const frame=document.createElement('iframe');
    frame.title=item.title;frame.src=item.embed;frame.allowFullscreen=true;
    frame.referrerPolicy='no-referrer';frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
    frame.allow='autoplay; fullscreen; picture-in-picture; encrypted-media';
    rememberResults();
    tools.replaceChildren(frame);
    const select=target=>{
      session.playing=target;
      frame.title=target.title;
      frame.src=target.embed;
      if(target.playOnly)get.remove();
      else tools.append(get);
      say(target.title,false);
    };
    api.playerNavigation(tools,session.results?.items,item,select,'chip',session.results);
    backToResults(()=>session.playing);
    button('Download',()=>{if(!session.playing.playOnly)download(session.playing)});
    const get=tools.lastElementChild;
    if(item.playOnly)get.remove();
    say(item.title);
  };
  const cards=(result,previousNodes)=>{
    tools.replaceChildren();
    if(result?.external){
      api.siteLink(tools,result.external);
      return say(result.label);
    }
    if(!result?.items.length){
      if(guideSearch)api.mediaGuide(tools,null,follow,null,session);
      return say(result?.label||'Which title should I search for?');
    }
    session.results=result;session.playing=null;
    if(previousNodes)tools.replaceChildren(...previousNodes);
    else api.renderList(tools,result,true,play,store,download,follow,session);
    const type=result.site|| (result.kind==='people'?'Performers':result.kind.startsWith('general')?'Videos':'Animation');
    say(type+' · '+result.items.length+(result.items.length===1?' result':' results'));
  };
  say('Thinking…');
  try{
    const mediaHelp=/^media help[?.!]*$/i.test(question.trim());
    if(mediaHelp||session.catalogue||kind||get||save||browse||art!=null){
      const allowed=await bridge.mediaAccess(signal);
      if(!active())return;
      if(!allowed)return say('This feature requires an authorised account.');
    }
    if(mediaHelp)session.catalogue=true;
    if(session.catalogue && help){
      say('Choose a category or refine your current results.');
      api.mediaGuide(tools,previous,follow,null,session);
      return;
    }
    if(flow?.clarification){
      say(flow.clarification.question);
      for(const choice of flow.clarification.choices)button(choice,()=>follow(choice));
      return;
    }
    if(flow?.action){
      cards(flow.action.result);
      return say(flow.action.text);
    }
    if(search?.kind==='site-info'){
      session.results=null;
      session.playing=null;
      session.site=search.site;
      say(search.description);
      button('Show videos',()=>follow('Show videos on '+search.site));
      return;
    }
    if(art!=null){
      const prompt=art&&bridge.illustration(art);
      if(!prompt)return say('Describe an original illustrated adult character aged 25+. Only consenting fictional adults are supported.');
      say('Original manga · All characters must be consenting adults aged 25+. ComfyUI keeps local files and history.');
      button('I’m 18+ · Draw locally',async()=>{
        tools.replaceChildren();say('Drawing with ComfyUI…');
        button('Cancel',()=>{request.abort();tools.replaceChildren();say('Drawing cancelled.')});
        try{
          const model=await window.reviArt.find(bridge);
          if(!active())return;
          if(!model){tools.replaceChildren();return say('Choose an SDXL checkpoint in Revi settings first.')}
          const file=await bridge.drawImage(model,prompt,signal,true);
          if(!active())return;
          if(!await bridge.mediaAccess(signal)){if(active()){tools.replaceChildren();say('Access unavailable.')}return}
          const image=new Image(),link=document.createElement('a');
          image.src='data:'+file.mimeType+';base64,'+file.data;
          await image.decode();
          if(!active())return;
          image.alt='Generated manga illustration';
          link.href=image.src;link.download='Revi-'+Date.now()+'.'+file.mimeType.split('/')[1];link.textContent='Download image';link.className='chip';
          tools.replaceChildren(image,link);say('Created with local ComfyUI.');
        }catch{if(active()){tools.replaceChildren();say('Drawing failed. Check ComfyUI and the selected model.')}}
      });
      return;
    }
    if(get||save){
      const item=(get||save).item;
      if(item?.playOnly)return say('This source supports playback only.');
      if(item?.embed)return get?download(item):store(item);
      if(previous){cards(previous);session.pick=get?'download':'save'}
      return say(previous?'Which video? Choose a card below.':'Search for videos first, then choose a result.');
    }
    if(browse?.open?.embed)return play(browse.open);
    if(browse?.result)return cards(browse.result);
    if(browse){if(previous)cards(previous);return say(browse.text)}
    if(kind){
      session.results=null;session.playing=null;session.site=null;session.guideSearch=guideSearch;
      say('Searching the online catalogue…');
      const result=await api.ranking(kind,signal,bridge.rankingSource(),search?.terms);
      if(!active())return;
      if(!await bridge.mediaAccess(signal)){if(active())say('Access unavailable.');return}
      if(active())return cards(api.firstPage(result,kind,search?.random));
    }
    if(session.catalogue&&api.clarifyRequest(question,previous)){
      const next=api.clarifyRequest(question,previous);
      session.pending=next.choices;
      say(next.question);
      for(const choice of next.choices)button(choice,()=>follow(choice));
      return;
    }
    const msg={role:'user',content:question},provider=reviSessionProvider();
    if(!provider)throw Error();
    const reply=await provider.ask([{role:'system',content:'You are Revi, a warm, smart friend. Answer any question directly in everyday words. Never say “As an AI”. Ask one short question if it is unclear. Never claim to perform app actions.'},...session.messages.slice(-6),msg],signal,window.reviModels?.task(question));
    if(!active())return;
    if(!reply?.text)throw Error();
    say(reply.text);session.messages.push(msg,{role:'assistant',content:reply.text});
  }catch{
    if(!active())return;
    if(guideSearch)api.mediaGuide(tools,null,follow,null,session);
    say(kind?'The catalogue did not respond. Try again.':'Could not get a local answer. Check LM Studio and try again.');
  }
}
/* typed while Revi is still answering: keep the message and send it as soon as the answer ends */
let CH_NEXT=null,CH_STREAM=null;
function chQueue(t){const text=t.value.trim();if(!text)return;CH_NEXT=text;t.value='';t.style.height='';chatVoiceStop();chvShow('note','Sends as soon as Revi finishes: '+(text.length>40?text.slice(0,40)+'…':text));
  const iv=setInterval(()=>{if(ASKING)return;clearInterval(iv);const next=CH_NEXT;CH_NEXT=null;const box=document.getElementById('askin');if(!next||!box||!CHATOPEN)return;chvShow();box.value=next;ask()},250)}
async function ask(spokenText){
  if(typeof spokenText!=='string'&&ASKING&&CHATOPEN){const t=document.getElementById('askin');if(t?.value.trim()&&!CH_NEXT)return chQueue(t)}
  if(typeof spokenText==='string'||ASKING||!CHATOPEN)return chatAnswer(spokenText);
  chatVoiceStop();
  const turn=CHV.turn,id=CHAT.id,user=SY.user?.uid,project=KEY,previous=CHAT.m.at(-1);
  const answer=await chatAnswer(spokenText);
  const last=CHAT.m.at(-1);
  if(turn===CHV.turn&&CHATOPEN&&chvAuto()&&CHAT.id===id&&!CHAT.removed&&SY.user?.uid===user&&project===KEY&&
     last?.role==='assistant'&&last!==previous&&!last.pending&&!last.err&&!last.wait&&last.content){
    void chvSpeak(last.content,turn,false,true);
  }
  return answer;
}
async function chatAnswer(spokenText){
  const voice=typeof spokenText==='string',model=SAMPLE,projectKey=KEY,userId=SY.user?.uid;
  const t=document.getElementById('askin');const typed=(voice?spokenText:t?.value||'').trim(),att=voice?[]:CH_ATT.filter(a=>a.kind!=='busy');
  if(typed&&!att.length)try{window.reviRoutines?.asked?.(typed)}catch{}
  if(miniSession&&(!miniSession.box.isConnected||miniSession.user!==userId))endMiniSession();
  if(typed&&!ASKING&&ASKQ&&!window.reviSession?.animeRequest?.(typed)&&(miniSession||window.reviSession?.explicit.test(typed)||window.reviSession?.libraryRequest(typed)||window.reviInSession?.())){
    if(t&&!voice&&!att.length)t.value='';
    return miniReply(typed,!!att.length);
  }
  if(typed&&!ASKING&&ASKQ&&!ASKQ.tk&&window.reviArt&&window.reviArt.request(typed)!==null){
    if(att.length){CH_ATT_MSG='Remove attachments before generating a picture.';chAttDraw();return}
    const art=window.reviArt.request(typed);
    const restricted=/\b(?:18\+(?!\s*\d)|(?:adult|nsfw|hentai|porn(?:ographic|ography)?)\b)/i;
    if(art&&!restricted.test(typed)&&!restricted.test(art)&&window.aiBridge?.drawImage)return chatDraw(typed,art,voice,t,projectKey);
    if(rvOn()&&!voice)return rvShow(['draw',typed]);
    if(t)t.value='';
    openReviPage(false,typed);
    return;
  }
  {const again=typed&&!att.length&&!ASKING&&ASKQ&&!ASKQ.tk&&window.aiBridge?.drawImage&&chpicFollow(typed,CHAT.m);if(again)return chatDraw(typed,again,voice,t,projectKey)}
  const rfPass=RF_PASS;RF_PASS='';
  if(!att.length&&!ASKING&&ASKQ&&!ASKQ.q&&!ASKQ.tk&&!CH_ATT.length){
    const doc=window.reviLive?.analysisRequest?.(typed)||window.reviLive?.markdownRequest?.(typed,CHAT.m);
    if(doc){
      const time=Date.now(),reply={role:'assistant',time:time+1};
      reply.content=window.reviLive.markdownPanel(doc,document.getElementById('chatpanel'),reply);
      CHAT.m.push({role:'user',content:typed,time},reply);
      if(t&&!voice)t.value='';
      chatSave();drawChat();return;
    }
  }
  const capabilityHelp=!att.length&&!ASKQ?.q&&!ASKQ?.tk&&window.reviLive?.capabilities?.(typed);
  if(capabilityHelp&&!ASKING&&ASKQ&&rvOn()&&rvAnswer(typed))return;
  const hasLinkedFolder=!capabilityHelp&&!!window.reviFiles?.getFolder?.(rfScope());
  if(!capabilityHelp&&!rfPass&&!ASKING&&ASKQ&&!ASKQ.tk&&window.reviFiles&&(typed||att.length)&&!att.some(a=>a.kind==='folder')&&(voice||!CH_ATT.some(a=>a.kind==='busy'))){
    const fs=att.map(a=>a.file).filter(Boolean);if(window.reviFiles.wants(rfScope(),typed,fs))return rfTurn(typed,att);
    if(fs.length)window.reviFiles.take(rfScope(),fs).then(chAttDraw).catch(()=>{}); // a later "now change..." works on these
  }
  /* Quick Chat real image lookup (including follow-ups like "i mean kuroko no basket ball") */
  const imgQuery=!att.length&&!hasLinkedFolder&&!ASKING&&ASKQ&&!ASKQ.tk&&!ASKQ.q&&!rfPass?window.reviLive?.imageQuery?.(typed,CHAT.m):null;
  if(imgQuery){
    const chat=CHAT,uMsg={role:'user',content:typed,imgQuery,time:Date.now(),where:ASKQ.where},aMsg={role:'assistant',content:'Looking for images of '+imgQuery+'…',imgQuery,pending:true,time:Date.now(),where:ASKQ.where,sortTime:uMsg.time};
    chat.m.push(uMsg,aMsg);chatSave(chat,projectKey);if(t&&!voice){t.value='';t.style.height=''}
    ASKING=true;drawChat();chatFollow();
    let pics=[];
    try{
      const sig=AbortSignal.timeout?AbortSignal.timeout(7000):undefined;
      const aniFetch=async()=>{
        const qChar=`query($s:String){Page(perPage:6){characters(search:$s){name{full}image{large}siteUrl media(perPage:3){nodes{title{romaji english}}}}}}`;
        const qMedia=`query($s:String){Page(perPage:4){media(search:$s,type:ANIME){title{romaji english}coverImage{large}siteUrl}}}`;
        const post=async(query,s)=>{
          const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({query,variables:{s}}),signal:sig});
          return r.ok?((await r.json())?.data?.Page||{}):{};
        };
        const toks=imgQuery.trim().split(/\s+/);
        const [cExact,cFirst,mExact]=await Promise.all([
          post(qChar,imgQuery),
          toks.length>1?post(qChar,toks[0]):Promise.resolve({}),
          post(qMedia,imgQuery)
        ]);
        const rest=toks.slice(1).join(' ').toLowerCase();
        const chars=[];
        const seenC=new Set();
        for(const c of [...(cExact.characters||[]),...(cFirst.characters||[])]){
          const img=c?.image?.large;
          if(!img||/default\.jpg$/.test(img)||seenC.has(img))continue;
          seenC.add(img);
          const titles=(c.media?.nodes||[]).map(n=>`${n?.title?.english||''} ${n?.title?.romaji||''}`.toLowerCase()).join(' ');
          const boost=rest&&rest.split(/\s+/).every(w=>w.length<3||titles.includes(w))?2:0;
          chars.push({t:c.name?.full||imgQuery,img,u:c.siteUrl||img,boost});
        }
        chars.sort((a,b)=>b.boost-a.boost);
        const media=(mExact.media||[]).filter(m=>m?.coverImage?.large).map(m=>({t:m.title?.english||m.title?.romaji||imgQuery,img:m.coverImage.large,u:m.siteUrl||m.coverImage.large,boost:1}));
        return chars.length?[...chars,...media]:media;
      };
      const [aniRes,wikiRes]=await Promise.allSettled([aniFetch(),window.reviSearch?.pictures?.(imgQuery,sig)||Promise.resolve([])]);
      const aniList=aniRes.status==='fulfilled'?aniRes.value:[];
      const wikiList=wikiRes.status==='fulfilled'?wikiRes.value:[];
      const merged=aniList.length?[...aniList,...wikiList]:wikiList;
      const seen=new Set();
      pics=merged.filter(p=>p&&/^https:\/\//i.test(p.img||'')&&!seen.has(p.img)&&(seen.add(p.img),true)).slice(0,4);
    }catch{}
    aMsg.pending=false;aMsg.time=Date.now();ASKING=false;
    if(pics.length){aMsg.imgs=pics;aMsg.content='Here are images of '+imgQuery+'.';aMsg.foot='Images';}
    else{aMsg.content='I couldn’t find an image for '+imgQuery+'. Try a more specific name.';aMsg.foot='';}
    chatSave(chat,projectKey);drawChat();chatFollow();return aMsg.content;
  }
  /* New design: what the app already knows is answered at once, without AI */
  if(typed&&!att.length&&!hasLinkedFolder&&!ASKING&&ASKQ&&!ASKQ.tk&&!rfPass&&window.reviActions){
    const actRes=window.reviAgent?await window.reviAgent.handle(typed):window.reviActions.handle(typed); // app actions: open, quiz, remind, revise...
    if(actRes){
      const chat=CHAT,uMsg={role:'user',content:typed,time:Date.now(),where:ASKQ.where},aMsg={role:'assistant',content:actRes.message||actRes.question||'',act:actRes,foot:'LockInLah action',time:Date.now(),where:ASKQ.where,sortTime:uMsg.time};
      chat.m.push(uMsg,aMsg);chatSave(chat,projectKey);if(t&&!voice){t.value='';t.style.height=''}
      drawChat();chatFollow();return aMsg.content;
    }
  }
  if(rvOn()&&typed&&!CH_ATT.length&&!hasLinkedFolder&&!ASKING&&ASKQ&&!ASKQ.tk&&!window.reviSession?.explicit.test(typed)&&!rfPass&&rvAnswer(typed))return;
  if((!typed&&!att.length&&!hasLinkedFolder)||(!voice&&CH_ATT.some(a=>a.kind==='busy'))||ASKING||!ASKQ||!model)return;
  const pics=att.filter(a=>a.kind==='image'),docs=att.filter(a=>a.kind==='file'),folder=att.find(a=>a.kind==='folder'),noPics=model.prov==='claudeai'&&pics.length;
  const linkedFolder=!folder&&hasLinkedFolder?await window.reviFiles.folderContext(rfScope(),typed,model.prov==='lmstudio'?9000:32000).catch(()=>null):null;
  const text=(typed||(pics.length?'What does this show? Explain it simply.':(folder||linkedFolder)?'What is in this folder? Summarise the key points I need to know.':'Summarise this file and the key points I need to know.'))+(att.length?'\n📎 '+att.map(a=>a.name).join(', '):'');
  const mineFile=!att.length&&!ASKQ.tk&&!ASKQ.q&&window.reviFiles?await window.reviFiles.about(rfScope(),typed,!!rfPass).catch(()=>null):null;
  const media=noPics?[]:[...pics.map(a=>({mime:a.mime,data:a.data})),...(mineFile?.media||[])];
  if((folder||linkedFolder)&&FOLDER_AT)ATT_MEM.delete(FOLDER_AT); // only the newest question carries parts of the folder
  const attText=(mineFile?.text||'')+(folder?chFolderText(folder,typed,model.prov==='lmstudio'?9000:36000):'')+(linkedFolder?.text||'')+docs.map(a=>'\n\n[Attached file: '+a.name+(a.cut?' (only the first 15,000 characters)':'')+']\n'+a.text).join('')+(noPics?'\n\n[The student attached '+pics.length+' picture(s), but pictures cannot be sent from here. Ask them to describe it or paste the text.]':'');
  if(!voice){CH_ATT=folder?[folder]:[];CH_ATT_MSG='';chAttDraw()} // a folder stays for the next question until it is taken off
  const {q,reveal,order,where,lab,tk}=ASKQ,choiceOrder=order?.join(','),questionId=q?.id,chat=CHAT,extra=tk?CHAT_EXTRA:'';CHAT_EXTRA='';
  const codeCtx=tk?tkCodeCtx(tk.pid,typed):'';
  const needGuide=!codeCtx&&!!window.reviKnowledge?.isSite?.(typed);
  const needWork=!codeCtx&&!q&&!!window.reviKnowledge?.isWork?.(typed);
  /* general chat: share the quiz results (right/wrong answers) when the student asks about them, or came from "Ask AI about my mistakes" */
  const needResults=!tk&&!q&&(MISTAKES_NEXT||window.reviLive?.wantsResults?.(typed));MISTAKES_NEXT=false;
  const needScreen=!codeCtx&&(!!q||/\b(this|here|screen|page|above|option|question|error|button|it)\b/i.test(typed));
  const topicNote=(()=>{
    const raw=q&&studyFiles[q.l]?String(studyFiles[q.l]):'';
    if(!raw)return '';
    if(raw.length<=4500)return raw;
    const kw=(q.q||'').toLowerCase().match(/[a-z0-9_]{4,}/g)||[];
    const low=raw.toLowerCase();
    for(const w of kw){const p=low.indexOf(w);if(p>400)return raw.slice(Math.max(0,p-1200),p+3300)}
    return raw.slice(0,4500);
  })();
  const intro=codeCtx?codeCtx.text:tk?TK_COACH+'\n\nThe tracker:\n'+tkChatCtx(tk.pid)+(needGuide&&TK_GUIDE_TXT?'\n\nHow Tracker works:\n'+TK_GUIDE_TXT:''):q?'You are a patient tutor for '+COURSE+'. Help with '+TOPICS+'.':'You are Revi, a friendly helper on LockInLah. You help with '+COURSE+' ('+TOPICS+') and you also answer any other question like a smart, warm friend. Never say “As an AI”. Answer directly.'+(lab?' Lab: '+where+'.':'');
  const fxCtx=(VIEW==='files'&&typeof fxGetChatContext==='function')?await fxGetChatContext().catch(()=>''):'';
  /* the part that stays the same goes first and what changes goes last, because a laptop AI keeps what it has already read */
  /* a joke, a feeling, a poem or a sum in the general chat: talk like a person, not like a tutor */
  const kind=q||tk||codeCtx||att.length||mineFile||linkedFolder||needGuide||needWork||needResults||fxCtx?'know':window.reviLive?.kind(typed,chat.m.filter(m=>!m.err))||'know';
  /* the laptop's AI reads about 200 words a second, so an everyday question or small talk gets a short prompt: first words in under a second instead of two or three */
  const plain=!q&&!tk&&!codeCtx&&!att.length&&!mineFile&&!linkedFolder&&!needGuide&&!needWork&&!needResults&&!fxCtx&&!lab;
  const lite=plain&&model.prov==='lmstudio'&&(kind==='know'||kind==='chat')?'You are Revi, a warm, smart study buddy on LockInLah (polytechnic students in Singapore). You are an AI: no body, age or weekends. Never say “As an AI”. '+(kind==='chat'?'Reply like a friend texting, 1 to 3 short sentences, no lists.':'Answer directly in plain everyday words. Keep it short unless they ask for detail.')+(window.reviLive?.persona?.promptBlock?.()||''):'';
  const ctx=lite||(kind==='know'?askBase(intro,reveal,q,topicNote):reviLive.style(kind,typed,chat.m)+(window.reviLive?.persona?.promptBlock?.()||''));
  const workCtx=needWork&&window.reviKnowledge?.work?window.reviKnowledge.work(typed,{maxChars:model.prov==='lmstudio'?3000:6500}):'';
  const now=(voice?'\nKeep the reply short enough to read aloud.':'')+(codeCtx?codeCtx.about:'')+(needGuide?appGuideCtx(typed):'')+workCtx+(needResults&&!workCtx?(()=>{try{return '\n\nThe student\'s quiz results (saved on this device). Use them to guide the student on what they got wrong and why:\n'+aiExportText().slice(0,9000)}catch(e){return ''}})():'')+(fxCtx?'\n\n'+fxCtx:'')+(needScreen&&!fxCtx&&(kind==='know'||/\b(this|here|screen|page|see)\b/i.test(typed))?'\n\nScreen context (do not repeat back):\n'+String(screenCtx()||'').slice(0,1400):'')+(rvOn()&&!tk&&kind!=='chat'&&!workCtx?rvContext(typed):'')+(window.reviMemory?.about(typed)||'');
  const userMessage={role:'user',content:text,hint:!reveal,choiceOrder,questionId,time:Date.now(),where,...(extra?{extra:extra.slice(0,3000)}:{})};
  if(attText)ATT_MEM.set(userMessage.time,attText);if(folder||linkedFolder)FOLDER_AT=userMessage.time;chat.m.push(userMessage);chatSave(chat,projectKey);if(t&&!voice){t.value='';t.style.height=''}
  const eligible=chat.m.filter(m=>!m.err&&(reveal||m.hint)&&(!choiceOrder||m.choiceOrder===choiceOrder)&&(!q||!chat.id.startsWith('thread@')||m.questionId===questionId));
  const topic=plain&&window.reviLive?.recentTopic?reviLive.recentTopic(eligible):eligible;
  const history=topic.slice(model.prov==='lmstudio'?-3:-10);
  while(history[0]?.role==='assistant')history.shift();
  if(plain&&window.reviLive?.recall){
    const [memory]=reviLive.recall(topic);
    if(memory&&!history.some(m=>m.content===memory.content))history.unshift(memory);
  }
  const arr=history.map((m,i)=>{
    const rawContent=m.role==='assistant'&&i<history.length-2&&m.content.length>650?m.content.slice(0,650)+'…':m.content;
    const c=(m.extra?m.extra+'\n\nQuestion: ':'')+rawContent+(ATT_MEM.get(m.time)||'');
    return {role:m.role,content:(i===0?ctx+'\n\n':'')+(i===history.length-1&&now?now.trim()+'\n\n':'')+(q&&(i===0||i===history.length-1)?'Student asks: ':'')+c}});
  const a={role:'assistant',content:'Thinking…',hint:!reveal,choiceOrder,questionId,pending:true,where,sortTime:userMessage.time};chat.m.push(a);ASKING=true;CHAT_FOLLOW=true;drawChat();chatFollow();
  const links=[...new Set(typed.match(/https?:\/\/[^\s<>"'`]+[^\s<>"'`.,;:!?)\]]/g)||[])].slice(0,3);
  if(links.length){const pages=await Promise.all(links.map(readLink));
    const add=links.map((u,i)=>pages[i]?'\n\n[Web page: '+u+']\n'+pages[i]:'\n\n[Web page: '+u+' could not be read (it may need a login or block readers).]').join('');
    ATT_MEM.set(userMessage.time,(ATT_MEM.get(userMessage.time)||'')+add);const last=arr[arr.length-1];if(last&&last.role==='user')last.content+=add}
  /* reading answers aloud: start talking at the first full sentence instead of waiting for the whole answer */
  const sp=(chvAuto()||CHV.voiceAsk)&&CHATOPEN?window.reviSpeech?.stream?.(()=>{CHV.talking=true;chvShow()}):null;if(sp)CH_STREAM={msg:a,sp};
  const t0=Date.now();a.wait=waitStart('ask',estGet('ask',10),PROVS[model.prov]?.local?180:45,curModel);drawChat();chatFollow();
  /* sums and dates come from the app, facts from the student's notes or Wikipedia, because AI often guesses them */
  let fact=null,done=null;
  if(!q&&!tk&&!att.length&&!mineFile&&!linkedFolder&&!links.length&&typed&&window.aiFacts){const sure=aiFacts.sum(typed),last=arr[arr.length-1];
    done=sure?{a:sure,by:'worked out by the app'}:await window.reviLive?.find(typed,history.flatMap((m,i)=>m.role==='user'&&history[i+1]?.role==='assistant'?[{q:m.content,a:history[i+1].content}]:[]),AbortSignal.timeout(9000)).catch(()=>null);
    fact=done||kind!=='know'||needGuide?null:await aiFacts.look(typed,window.reviKnowledge?.allStudyFiles?.()||aiBridge.notesText());if(last?.role==='user'&&fact)last.content+=aiFacts.tell(fact)}
  const reviForce=ASK_BIG,reviSize=reviForce?12:window.reviModels?.task(typed,!!(att.length||links.length||codeCtx));ASK_BIG=false;
  try{const res=done?{text:done.a}:await model(arr,{cache:false,modelTier:'quick',reviSize,reviForce,media,temperature:window.reviLive?.heat(kind)??.3,onText:({text})=>{text=window.reviLive?.neat(text)??text;if(!text)return;a.content=text;sp?.push(text);if(CHAT!==chat||chat.removed)return;const answer=document.querySelector('#askmsgs .msg.pending .msg-answer');if(answer){answer.innerHTML=md(text);chatFollow();updateChatJump()}}});a.content=(done?res.text:window.reviLive?.neat(res.text,true)??res.text)||a.content;if(res.reviBigger)a.bigger=1;fact=fact&&aiFacts.source(fact,a.content);if(sp){const st=CH_STREAM;st.text=a.content;st.done=sp.end(a.content).then(m=>{if(!st.claimed){CHV.talking=false;chvShow()}return m})}}
  catch(e){if(sp){sp.cancel();CH_STREAM=null}a.err=1;a.content=errMsg(e)+(model.prov&&!PROVS[model.prov]?.local&&e.code!=='bad_key'?' Tip: pick a different model at the top of the chat and ask again.':'');}
  waitEnd(a.wait,a.err?null:'ask');a.wait=null;a.pending=false;a.time=Date.now();ASKING=false;
  if(done)a.foot=done.src?.length?'Live from '+done.by:done.kind==='chat'?'':'Worked out by the app';
  else if(model.prov&&!a.err)a.foot=(model.switched?model.switched+' ('+(model.why||'first AI failed')+', so Revi switched) · ':'')+(MNAME[GTRY]||mShort(GTRY))+' · '+Math.round((Date.now()-t0)/1000)+'s'+(model.gemini?' · '+((usage().m[GTRY]||{n:0}).n)+' used today on this model':'')+(media.length?' · read '+media.length+(media.length>1?' pictures':' picture'):'')+(fact?' · '+(fact.url?'facts from '+(fact.site||'Wikipedia')+': ':'from your notes: ')+fact.title:'');
  if(SY.user?.uid!==userId)return;
  chatSave(chat,projectKey);
  if(KEY===projectKey&&CHAT.id===chat.id&&!chat.removed)CHAT={...chat,m:a.err?chat.m:chatLoad(chat.id)};
  drawChat();chatFollow();CHAT_FOLLOW=false;updateChatJump();
  if(!a.err)return a.content;
}
