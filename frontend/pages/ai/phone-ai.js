/* ---------- LM Studio on your laptop, used from your phone (LAP) ----------
   The laptop keeps this site open and answers; the phone asks. Both must be signed in to the same Google account.
   They meet in users/{your id}/aiCalls and aiReplies (only you can read those), then talk to each other directly over an
   encrypted link. If the network blocks a direct link, the question and answer pass through your own account and are deleted after. */
const LAP_HOST='rq-ai-host',LAP_ID='rq-ai-device',LAP_LINK='amlq-ai-link',LAP_SEEN='rq-ai-link-seen',LAP_PATHS=/^\/(?:models|api\/v0\/models|chat\/completions)$/;
var LAP={state:'',why:'',down:0,relayUntil:0,pc:null,ch:null,opening:null,calls:new Map(),stop:null,used:0,peers:new Set()};
const lapICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]};
const lapMe=()=>{let id=ls.get(LAP_ID,'');if(!id)ls.set(LAP_ID,id=crypto.randomUUID().slice(0,8));return id};
const lapUser=()=>SY.user&&!SY.user.isAnonymous&&SY.fs&&SY.db?SY.user.uid:'';
const lapDoc=(name,id)=>SY.fs.doc(SY.db,'users',lapUser(),name,id);
const lapDrop=(name,id)=>{if(lapUser())SY.fs.deleteDoc(lapDoc(name,id)).catch(()=>{})};
/* true on a phone or tablet when a laptop on this account shares its AI. Used by provNow, so it must never throw */
function lapOn(){try{return !LMS_OK&&!!ls.get('amlq-ai-link',null)?.on}catch{return false}}
const lmsHere=()=>LMS_OK||lapOn();
const LAP_ASLEEP='Your laptop did not answer. Keep it on, with LockInLah open in a tab and LM Studio running.';
/* a phone starts using the laptop when the switch is turned on there. After that, your own choice in Settings stays */
function lapAdopt(){
  if(LMS_OK)return;const link=ls.get(LAP_LINK,null);
  if(link?.on&&link.at!==ls.get(LAP_SEEN,0)){ls.set(LAP_SEEN,link.at);ls.set(PROVS.lmstudio.mkey,link.model);ls.set(LMS_USE,true)}
  if(link?.on)PROVS.lmstudio.models=link.models||[link.model];
  if(!link?.on)lapClose();
  setAI();
}
function lapClose(){const {pc,ch}=LAP;LAP.pc=LAP.ch=null;try{ch?.close();pc?.close()}catch{}for(const c of LAP.calls.values())c.fail(new TypeError(LAP_ASLEEP));LAP.calls.clear()}
function lapState(state,why=''){if(LAP.state===state&&LAP.why===why)return;LAP.state=state;LAP.why=why;const e=document.getElementById('lap-state');if(e)e.innerHTML=lapStateHTML()}

/* ---------- both sides ---------- */
const lapGathered=pc=>new Promise(done=>{if(pc.iceGatheringState==='complete')return done();let t=setTimeout(done,1200);pc.addEventListener('icecandidate',e=>{if(!e.candidate||e.candidate.type==='srflx'){clearTimeout(t);t=setTimeout(done,e.candidate?120:0)}})});
const lapDesc=pc=>({type:pc.localDescription.type,sdp:pc.localDescription.sdp});
/* long text goes in pieces a phone can take, and waits when the line is full */
async function lapPieces(ch,i,text){
  for(let n=0;n<text.length;n+=15000){
    while(ch.bufferedAmount>800000&&ch.readyState==='open')await new Promise(r=>setTimeout(r,40));
    if(ch.readyState!=='open')throw new TypeError(LAP_ASLEEP);
    ch.send(JSON.stringify({i,k:'d',d:text.slice(n,n+15000)}));
  }
}

/* ---------- the laptop: answers calls from your own account ---------- */
async function lapAskLocal(path,body,signal){
  if(!LAP_PATHS.test(path))return new Response('{"error":{"message":"Not allowed"}}',{status:403});
  LAP.used=Date.now();const e=document.getElementById('lap-used');if(e)e.textContent=lapUsedText();
  try{return await fetch((path.startsWith('/api')?lmsBase().replace(/\/v1$/,''):lmsBase())+path,{signal,cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body}:{})})}
  catch(e){if(signal.aborted)throw e;return new Response('{"error":{"message":"LM Studio is off on your laptop. Start its server."}}',{status:503,headers:{'content-type':'application/json'}})}
}
function lapServe(ch){
  const jobs=new Map();
  ch.onclose=()=>{for(const j of jobs.values())j.stop.abort();jobs.clear()};
  ch.onmessage=async e=>{
    let m;try{m=JSON.parse(e.data)}catch{return}
    if(m.k==='q'){jobs.set(m.i,{path:String(m.path),body:'',stop:new AbortController()});return}
    const j=jobs.get(m.i);if(!j)return;
    if(m.k==='d'){j.body+=m.d;if(j.body.length>4e7){j.stop.abort();jobs.delete(m.i)}return}
    if(m.k==='x'){j.stop.abort();jobs.delete(m.i);return}
    if(m.k!=='go')return;
    try{
      const r=await lapAskLocal(j.path,j.body,j.stop.signal);
      ch.send(JSON.stringify({i:m.i,k:'r',s:r.status,t:r.headers.get('content-type')||''}));
      const read=r.body.getReader(),dec=new TextDecoder();
      for(;;){const {done,value}=await read.read();const text=done?dec.decode():dec.decode(value,{stream:true});if(text)await lapPieces(ch,m.i,text);if(done)break}
      ch.send(JSON.stringify({i:m.i,k:'e'}));
    }catch{try{if(!j.stop.signal.aborted)ch.send(JSON.stringify({i:m.i,k:'f'}))}catch{}}
    jobs.delete(m.i);
  };
}
async function lapAnswer(id,call){
  const pc=new RTCPeerConnection(lapICE);LAP.peers.add(pc);
  const end=()=>{LAP.peers.delete(pc);pc.close()},late=setTimeout(end,25000);
  pc.ondatachannel=e=>{clearTimeout(late);lapServe(e.channel)};
  pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState))end()};
  try{
    await pc.setRemoteDescription(call.offer);await pc.setLocalDescription(await pc.createAnswer());await lapGathered(pc);
    await SY.fs.setDoc(lapDoc('aiReplies',id),{answer:lapDesc(pc),at:Date.now()});
  }catch{clearTimeout(late);end()}
}
/* the network blocks a direct link: write the answer to your own account as it grows, about once a second */
async function lapRelay(id,call){
  const ref=lapDoc('aiReplies',id),stop=new AbortController(),put=x=>SY.fs.setDoc(ref,{...x,at:Date.now()});
  const gone=SY.fs.onSnapshot(lapDoc('aiCalls',id),s=>{if(!s.exists())stop.abort()},()=>{});
  try{
    await put({seen:true});
    const r=await lapAskLocal(call.path,call.body,stop.signal),type=r.headers.get('content-type')||'';
    if(!/event-stream/.test(type)||!r.ok){await put({s:r.status,t:type,body:(await r.text()).slice(0,900000),done:true});return}
    let shown='',busy=null,last=0;
    const j=await lmsStream(r,({text})=>{shown=text;if(!busy&&Date.now()-last>900){last=Date.now();busy=put({s:200,t:type,x:shown}).catch(()=>{}).finally(()=>{busy=null})}});
    await busy;
    await put(j.error?{s:500,t:'application/json',body:JSON.stringify({error:j.error}),done:true}:{s:200,t:type,x:j.choices[0].message.content.slice(0,900000),f:j.choices[0].finish_reason||'stop',done:true});
  }catch{if(!stop.signal.aborted)await put({s:503,t:'application/json',body:'{"error":{"message":"Your laptop could not finish the answer."}}',done:true}).catch(()=>{})}
  finally{gone();if(stop.signal.aborted)lapDrop('aiReplies',id)}
}
/* only one tab answers, and only while the switch is on */
function lapStart(){
  const uid=lapUser(),want=LMS_OK&&uid&&ls.get(LAP_HOST,false);
  if(!want||LAP.stop&&LAP.uid!==uid){LAP.stop?.abort();LAP.stop=null}
  if(!want){LAP.peers.forEach(p=>p.close());LAP.peers.clear();return}
  if(LAP.stop)return;
  LAP.uid=uid;const stop=LAP.stop=new AbortController(),me=lapMe();
  const listen=()=>new Promise(done=>{
    if(stop.signal.aborted)return done();
    const off=SY.fs.onSnapshot(SY.fs.collection(SY.db,'users',uid,'aiCalls'),s=>{
      for(const c of s.docChanges()){
        if(c.type!=='added')continue;const id=c.doc.id,call=c.doc.data();
        if(Math.abs(Date.now()-call.at)>180000){lapDrop('aiCalls',id);lapDrop('aiReplies',id);continue}
        if(call.to!==me)continue;
        if(call.offer)void lapAnswer(id,call);else if(call.path)void lapRelay(id,call);
      }
    },()=>{off();LAP.stop===stop&&(LAP.stop=null);done()});
    stop.signal.addEventListener('abort',()=>{off();done()},{once:true});
  });
  if(navigator.locks)navigator.locks.request('lil-ai-host',{signal:stop.signal},listen).catch(()=>{});else listen();
}
/* the switch in Settings, on the laptop */
function lapShare(on){
  ls.set(LAP_HOST,on);const model=ls.get(PROVS.lmstudio.mkey,'');
  ls.set(LAP_LINK,on?{on:true,id:lapMe(),model,models:PROVS.lmstudio.models.length?PROVS.lmstudio.models:[model],at:Date.now()}:{on:false,at:Date.now()});
  lapStart();
}
/* another model was picked on the laptop: tell the phone */
function lapTell(){const link=ls.get(LAP_LINK,null),model=ls.get(PROVS.lmstudio.mkey,'');if(LMS_OK&&ls.get(LAP_HOST,false)&&link?.on&&link.id===lapMe()&&(link.model!==model||String(link.models)!==String(PROVS.lmstudio.models))&&model)lapShare(true)}

/* ---------- the phone: asks ---------- */
function lapReply(id,ms){ // the laptop's note for one call, or null when none came in time
  return new Promise(done=>{
    const end=v=>{clearTimeout(t);off?.();done(v)},t=setTimeout(()=>end(null),ms);
    const off=SY.fs.onSnapshot(lapDoc('aiReplies',id),s=>{if(s.exists())end(s.data())},()=>end(null));
  });
}
async function lapOpen(){
  const link=ls.get(LAP_LINK,null),id=crypto.randomUUID(),pc=new RTCPeerConnection(lapICE),ch=pc.createDataChannel('ai');
  const opened=new Promise(done=>{ch.onopen=()=>done(true);pc.addEventListener('connectionstatechange',()=>{if(pc.connectionState==='failed')done(false)})});
  try{
    await pc.setLocalDescription(await pc.createOffer());await lapGathered(pc);
    await SY.fs.setDoc(lapDoc('aiCalls',id),{to:link.id,offer:lapDesc(pc),at:Date.now()});
    const reply=await lapReply(id,9000);
    if(!reply){LAP.down=Date.now()+20000;lapState('off',LAP_ASLEEP);throw new TypeError(LAP_ASLEEP)}
    await pc.setRemoteDescription(reply.answer);
    if(!await Promise.race([opened,new Promise(r=>setTimeout(()=>r(false),7000))])){pc.close();LAP.relayUntil=Date.now()+600000;lapState('relay');return null}
  }catch(e){pc.close();throw e}
  finally{lapDrop('aiCalls',id);lapDrop('aiReplies',id)}
  LAP.pc=pc;LAP.ch=ch;lapState('on');
  ch.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}LAP.calls.get(m.i)?.take(m)};
  const lost=()=>{if(LAP.ch===ch){lapState('');lapClose()}};
  ch.onclose=lost;pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState))lost()};
  return ch;
}
const lapChannel=()=>LAP.ch?.readyState==='open'?Promise.resolve(LAP.ch):LAP.opening||=lapOpen().finally(()=>{LAP.opening=null});
/* works like fetch(), but the laptop does the asking */
async function lapFetch(path,{body='',signal}={}){
  if(!lapUser())throw new TypeError('Sign in to use your laptop’s AI here.');
  if(!navigator.onLine)throw new TypeError('This phone is offline.');
  if(LAP.down>Date.now())throw new TypeError(LAP_ASLEEP);
  signal?.throwIfAborted();
  const cut=signal&&new Promise((_,no)=>signal.addEventListener('abort',()=>no(signal.reason),{once:true}));cut?.catch(()=>{});
  const wait=p=>cut?Promise.race([p,cut]):p;
  const ch=LAP.relayUntil>Date.now()?null:await wait(lapChannel());
  return ch?lapOverLink(ch,path,body,signal,wait):lapOverAccount(path,body,signal,wait);
}
async function lapOverLink(ch,path,body,signal,wait){
  const i=crypto.randomUUID();let feed,head,no;
  const stream=new ReadableStream({start(c){feed=c},cancel(){end('x')}}),enc=new TextEncoder();
  const first=new Promise((a,b)=>{head=a;no=b});first.catch(()=>{});
  const end=how=>{if(!LAP.calls.delete(i))return;if(how==='x')try{ch.send(JSON.stringify({i,k:'x'}))}catch{}};
  const fail=e=>{no(e);try{feed.error(e)}catch{}};
  LAP.calls.set(i,{fail,take(m){
    if(m.k==='r')head(m);else if(m.k==='d')feed.enqueue(enc.encode(m.d));
    else if(m.k==='e'){end();feed.close()}else if(m.k==='f'){end();fail(new TypeError('Your laptop could not finish the answer.'))}
  }});
  signal?.addEventListener('abort',()=>{if(LAP.calls.has(i)){end('x');fail(signal.reason)}},{once:true});
  try{ch.send(JSON.stringify({i,k:'q',path}));if(body)await lapPieces(ch,i,body);ch.send(JSON.stringify({i,k:'go'}))}
  catch(e){end();throw new TypeError(LAP_ASLEEP)}
  const m=await wait(first);
  return new Response(stream,{status:m.s,headers:{'content-type':m.t}});
}
async function lapOverAccount(path,body,signal,wait){
  if(body.length>900000)throw new TypeError('This picture is too big for this network. Use the same Wi-Fi as your laptop.');
  const id=crypto.randomUUID(),link=ls.get(LAP_LINK,null),enc=new TextEncoder();let feed,head,no,sent='',off=null;
  const stream=new ReadableStream({start(c){feed=c},cancel(){end()}}),first=new Promise((a,b)=>{head=a;no=b});first.catch(()=>{});
  const end=()=>{if(!off)return;off();off=null;clearTimeout(quiet);lapDrop('aiCalls',id);lapDrop('aiReplies',id)};
  const fail=e=>{end();no(e);try{feed.error(e)}catch{}};
  let quiet=setTimeout(()=>{LAP.down=Date.now()+20000;lapState('off',LAP_ASLEEP);fail(new TypeError(LAP_ASLEEP))},9000);
  off=SY.fs.onSnapshot(lapDoc('aiReplies',id),s=>{
    if(!s.exists())return;const m=s.data();clearTimeout(quiet);lapState('relay');
    if(m.s)head(m);
    if(m.x!=null&&m.x.startsWith(sent)&&m.x.length>sent.length){feed.enqueue(enc.encode('data: '+JSON.stringify({choices:[{delta:{content:m.x.slice(sent.length)}}]})+'\n\n'));sent=m.x}
    if(m.done){if(m.body)feed.enqueue(enc.encode(m.body));else feed.enqueue(enc.encode('data: '+JSON.stringify({choices:[{delta:{},finish_reason:m.f}]})+'\n\n'));end();feed.close()}
  },()=>fail(new TypeError(LAP_ASLEEP)));
  signal?.addEventListener('abort',()=>{if(off)fail(signal.reason)},{once:true});
  try{await SY.fs.setDoc(lapDoc('aiCalls',id),{to:link.id,path,body,at:Date.now()})}catch{const e=new TypeError(LAP_ASLEEP);fail(e);throw e}
  const m=await wait(first);
  return new Response(stream,{status:m.s,headers:{'content-type':m.t||'application/json'}});
}
if(!LMS_OK){const l=ls.get(LAP_LINK,null);if(l?.on)PROVS.lmstudio.models=l.models||[l.model]}
/* every call to LM Studio goes through here */
const lmsFetch=(path,o)=>lapOn()?lapFetch(path,o):fetch((path.startsWith('/api')?lmsBase().replace(/\/v1$/,''):lmsBase())+path,o);
window.laptopLink={get on(){return lapOn()},models:signal=>lapFetch('/models',{signal})};

/* ---------- Settings ---------- */
const lapUsedText=()=>LAP.used?'Last used by your phone at '+new Date(LAP.used).toLocaleTimeString('en-SG',{hour:'numeric',minute:'2-digit'}):'';
const lapSwitchHTML=()=>!lapUser()?'<p class="mut lap-row">Sign in with Google to use this AI on your phone too.</p>':
  `<div class="lap-row"><button type="button" class="ai-toggle ${ls.get(LAP_HOST,false)?'on':''}" role="switch" aria-checked="${!!ls.get(LAP_HOST,false)}" data-lap="share" aria-label="Use on my phone"></button><div><b>Use on my phone</b><small>Sign in on your phone with the same Google account. Keep this laptop on with LockInLah open.</small><small id="lap-used">${lapUsedText()}</small></div></div>`;
const lapStateHTML=()=>`<span class="ais-dot ${LAP.state==='relay'?'on':LAP.state}"></span>${LAP.state==='on'?'Connected to your laptop':LAP.state==='relay'?'Connected through your account':LAP.state==='off'?esc(LAP.why):'Connects when you ask'}`;
function lapSettings(){
  const using=provNow()==='lmstudio',saved=ls.get(PROVS.lmstudio.mkey,''),list=[...new Set([...PROVS.lmstudio.models,...(saved?[saved]:[])])],backup=provChain()[0];
  return `<div id="lms-zone" class="ai-lms"><p class="mut ai-cost">LM Studio on your laptop. No key and no daily limit.${using?backup?` When the laptop is off, Revi uses <b>${esc(PROVS[backup].name)}</b>.`:' Save a free Gemini or OpenRouter key too, so Revi still works when the laptop is off.':''}</p>
    <p class="lap-state" id="lap-state" role="status">${lapStateHTML()}</p>
    <div class="chips">${using?'<button type="button" class="chip" data-lap="test">Test</button><button type="button" class="chip" data-a="lms-stop">Stop using</button>':'<button type="button" class="btn" data-lap="use">Use my laptop</button>'}</div>
    ${using&&list.length>1?`<div class="ai-pick"><label class="field">Model<select id="lms-model" data-lms-now>${lmsPicks(PROVS.lmstudio.models)}</select></label></div>`:''}
    <p class="mut ai-msg" role="status">${esc(LMS_MSG)}</p></div>`;
}
const lapHintHTML=()=>LMS_OK||lapOn()?'':'<p class="mut lap-hint">Want LM Studio from your laptop here? On the laptop, open Settings, AI, LM Studio and turn on <b>Use on my phone</b>.</p>';
document.addEventListener('click',async e=>{
  const b=e.target.closest?.('[data-lap]');if(!b)return;const a=b.dataset.lap;
  if(a==='share'){lapShare(!ls.get(LAP_HOST,false));settings()}
  else if(a==='use'){const link=ls.get(LAP_LINK,null);if(!link?.on)return;ls.set(PROVS.lmstudio.mkey,link.model);ls.set(LMS_USE,true);LMS_MSG='';setAI();refreshAI()}
  else if(a==='test'){LAP.down=0;LAP.relayUntil=0;testLMStudio()}
});
