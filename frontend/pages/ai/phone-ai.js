/* ---------- LM Studio on your laptop, used from your phone (LAP) ----------
   The laptop keeps this site open and answers; the phone asks. Both must be signed in to the same Google account.
   They meet in users/{your id}/aiCalls and aiReplies (only you can read those), then talk to each other directly over an
   encrypted link. If the network blocks a direct link, the question and answer pass through your own account and are deleted after. */
const LAP_HOST='rq-ai-host',LAP_ID='rq-ai-device',LAP_LINK='amlq-ai-link',LAP_SEEN='rq-ai-link-seen',LAP_PATHS=/^\/(?:models|api\/v0\/models|chat\/completions)$/;
var LAP={guests:new Set(),pals:null,palsAt:0,admins:null,adminsAt:0,adminsBusy:null,adminNames:{},syncFailAt:0,shareBad:'',want:'',toldModel:'',state:'',why:'',down:0,relayUntil:0,pc:null,ch:null,opening:null,calls:new Map(),stop:null,used:0,peers:new Set()};
const LAP_ADM_TTL=300000;
const lapIsAdmin=()=>typeof ISADMIN!=='undefined'&&!!ISADMIN;
const lapICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]};
const lapMe=()=>{let id=ls.get(LAP_ID,'');if(!id)ls.set(LAP_ID,id=crypto.randomUUID().slice(0,8));return id};
const lapUser=()=>SY.user&&!SY.user.isAnonymous&&SY.fs&&SY.db?SY.user.uid:'';
/* notes between your own devices sit in your account; notes with a friend sit under the laptop owner's share */
const lapDoc=(name,id,host='')=>host?SY.fs.doc(SY.db,'aiShares',host,name==='aiCalls'?'calls':'replies',id):SY.fs.doc(SY.db,'users',lapUser(),name,id);
const lapDrop=(name,id,host='')=>{if(lapUser())SY.fs.deleteDoc(lapDoc(name,id,host)).catch(()=>{})};
/* the friend's laptop picked on this device (their id, name, laptop and model), or null */
const LAP_PAL='rq-ai-pal',LAP_SHARE='rq-ai-share',LAP_GUESTS='rq-ai-guests',LAP_DAY=100;
const lapPal=()=>{const p=ls.get(LAP_PAL,null),me=lapUser();return p?.uid&&(!me||p.me===me)?p:null};
/* true when another laptop answers: your own (on a phone or tablet), or a friend's. Used by provNow, so it must never throw */
function lapOn(){try{return !!lapPal()||!LMS_OK&&!!ls.get('amlq-ai-link',null)?.on}catch{return false}}
const lapHost=()=>lapPal()?.uid||'',lapTo=()=>lapPal()?.id||ls.get(LAP_LINK,null)?.id;
const lapWho=()=>{const p=lapPal();return p?p.name+'’s laptop':'your laptop'},lapWhoCap=()=>lapWho().replace(/^y/,'Y');
const lapAsleep=()=>lapPal()?lapWho()+' did not answer. It must be on, with LockInLah open in a tab and LM Studio running.':LAP_ASLEEP;
const lmsHere=()=>LMS_OK||lapOn();
const LAP_ASLEEP='Your laptop did not answer. Keep it on, with LockInLah open in a tab and LM Studio running.';
/* a phone starts using the laptop when the switch is turned on there. After that, your own choice in Settings stays */
function lapAdopt(){
  if(LMS_OK||lapPal())return;const link=ls.get(LAP_LINK,null);
  if(link?.on&&link.at!==ls.get(LAP_SEEN,0)){ls.set(LAP_SEEN,link.at);ls.set(PROVS.lmstudio.mkey,link.model);ls.set(LMS_USE,true)}
  if(link?.on)PROVS.lmstudio.models=link.models||[link.model];
  if(!link?.on)lapClose();
  setAI();
}
function lapClose(){const {pc,ch}=LAP;LAP.pc=LAP.ch=null;try{ch?.close();pc?.close()}catch{}for(const c of LAP.calls.values())c.fail(new TypeError(lapAsleep()));LAP.calls.clear()}
function lapState(state,why=''){if(LAP.state===state&&LAP.why===why)return;LAP.state=state;LAP.why=why;const e=document.getElementById('lap-state');if(e)e.innerHTML=lapStateHTML()}

/* ---------- both sides ---------- */
const lapGathered=pc=>new Promise(done=>{if(pc.iceGatheringState==='complete')return done();let t=setTimeout(done,1200);pc.addEventListener('icecandidate',e=>{if(!e.candidate||e.candidate.type==='srflx'){clearTimeout(t);t=setTimeout(done,e.candidate?120:0)}})});
const lapDesc=pc=>({type:pc.localDescription.type,sdp:pc.localDescription.sdp});
/* long text goes in pieces a phone can take, and waits when the line is full */
async function lapPieces(ch,i,text){
  for(let n=0;n<text.length;n+=15000){
    while(ch.bufferedAmount>800000&&ch.readyState==='open')await new Promise(r=>setTimeout(r,40));
    if(ch.readyState!=='open')throw new TypeError(lapAsleep());
    ch.send(JSON.stringify({i,k:'d',d:text.slice(n,n+15000)}));
  }
}

/* ---------- the laptop: answers calls from your own devices, and from other admins ---------- */
const lapShared=()=>{if(!lapIsAdmin())return {on:false,allow:[]};const v=ls.get(LAP_SHARE,null);return {on:v?!!v.on:true,allow:Array.isArray(v?.allow)?v.allow:[]}};
function lapAdminName(uid){
  const a=typeof ADM!=='undefined'&&Array.isArray(ADM?.rows)?ADM.rows.find(r=>r.uid===uid):null;
  if(a?.name&&a.name!=='(not seen yet)')return a.name;
  const f=typeof FR!=='undefined'&&Array.isArray(FR?.rows)?FR.rows.find(r=>r.uid===uid):null;
  if(f?.name)return f.name;
  return LAP.adminNames?.[uid]||'';
}
async function lapFetchAdmins(force=false){
  const uid=lapUser();if(!uid||!lapIsAdmin())return null;
  if(!force&&LAP.admins&&Date.now()-LAP.adminsAt<LAP_ADM_TTL)return LAP.admins;
  if(LAP.adminsBusy)return LAP.adminsBusy;
  LAP.adminsBusy=(async()=>{
    try{
      const snap=await SY.fs.getDocs(SY.fs.collection(SY.db,'admins'));
      const others=[...new Set(snap.docs.map(d=>d.id).filter(id=>id&&id!==uid))].sort().slice(0,20);
      LAP.admins=others;LAP.adminsAt=Date.now();
      const missing=others.filter(id=>!lapAdminName(id)&&!(id in LAP.adminNames));
      if(missing.length){
        await Promise.all(missing.map(id=>SY.fs.getDoc(SY.fs.doc(SY.db,'members',id))
          .then(d=>{LAP.adminNames[id]=String(d.data()?.name||'').trim()})
          .catch(()=>{LAP.adminNames[id]=''})));
      }
      return others;
    }catch{return LAP.admins}
    finally{LAP.adminsBusy=null}
  })();
  return LAP.adminsBusy;
}
function lapShareNeedsWrite(){
  const uid=lapUser();if(!LMS_OK||!uid||lapPal()||!lapIsAdmin())return false;
  if(LAP.syncFailAt&&Date.now()-LAP.syncFailAt<60000)return false;
  const sh=lapShared(),on=!!sh.on,model=ls.get(PROVS.lmstudio.mkey,''),me=lapMe();
  if(on&&!model)return false;
  const saved=ls.get(LAP_SHARE,null);
  if(!saved?.synced||saved.uid!==uid||!!saved.on!==on||String(saved.model||'')!==String(model||'')||saved.id!==me)return true;
  if(on&&LAP.admins){
    const cur=Array.isArray(saved.allow)?saved.allow:[];
    if(JSON.stringify(cur)!==JSON.stringify(LAP.admins))return true;
  }
  return false;
}
async function lapSyncAdminShare(force=false){
  const uid=lapUser();if(!LMS_OK||!uid||lapPal()||!lapIsAdmin())return;
  const hadAdmins=!!LAP.admins;
  const others=await lapFetchAdmins(force);
  if(!others)return;
  const sh=lapShared(),on=!!sh.on,allow=on?others:[],model=ls.get(PROVS.lmstudio.mkey,''),me=lapMe();
  const saved=ls.get(LAP_SHARE,null);
  const same=!!saved?.synced&&saved.uid===uid&&!!saved.on===on
    &&String(saved.model||'')===String(model||'')&&saved.id===me
    &&JSON.stringify(Array.isArray(saved.allow)?saved.allow:[])===JSON.stringify(allow);
  if(same){
    if(!hadAdmins&&VIEW==='settings')settings();
    return;
  }
  if(on&&!model){
    ls.set(LAP_SHARE,{on:true,allow,model:'',id:me,uid,synced:false});
    lapStart(true);
    if(VIEW==='settings')settings();
    return;
  }
  await lapSharePals(on,allow);
}
const lapNo=(status,message)=>new Response(JSON.stringify({error:{message}}),{status,headers:{'content-type':'application/json'}});
const lapToday=()=>{const day=new Date().toLocaleDateString('en-CA'),v=ls.get(LAP_GUESTS,null);return v?.day===day?v:{day,n:{}}};
/* a friend can only chat with the model you share. No files, no other address, no other model, one answer at a time */
async function lapAskGuest(uid,path,body,signal){
  const sh=lapShared();if(!sh.on||!sh.allow.includes(uid))return lapNo(403,'This laptop is not shared with you any more.');
  if(!LAP_PATHS.test(path))return lapNo(403,'Not allowed');
  const model=ls.get(PROVS.lmstudio.mkey,'');
  const here=async p=>{const x=await lapFetchHere(p,'',signal);return x.ok?{list:(await x.json()).data||[]}:{bad:x}};
  if(path!=='/chat/completions'){
    const a=await here(path);if(a.bad)return a.bad;
    const on=a.list.find(m=>m.state==='loaded'&&m.type!=='embeddings'&&!/embed/i.test(m.id));
    return new Response(JSON.stringify({data:path==='/models'?[{id:model}]:on?[{id:model,type:'llm',state:'loaded',loaded_context_length:on.loaded_context_length}]:[]}),{headers:{'content-type':'application/json'}});
  }
  let q;try{q=JSON.parse(body)}catch{return lapNo(400,'The question could not be read.')}
  if(!Array.isArray(q?.messages)||!q.messages.length)return lapNo(400,'The question could not be read.');
  const day=lapToday();if((day.n[uid]||0)>=LAP_DAY)return lapNo(429,'You asked '+LAP_DAY+' questions on this laptop today. Try again tomorrow.');
  if(LAP.guests.size>=3||LAP.guests.has(uid))return lapNo(503,'The laptop is answering someone else. Try again in a moment.');
  LAP.guests.add(uid);
  try{
    const up=await here('/api/v0/models').catch(()=>({})),on=up.list?.find(m=>m.state==='loaded'&&m.type!=='embeddings'&&!/embed/i.test(m.id));
    const safe={model:on?.id||model,messages:q.messages,stream:!!q.stream,max_tokens:Math.min(4000,Number(q.max_tokens)||2000)};
    for(const k of ['temperature','top_p','stop','response_format','stream_options'])if(q[k]!=null)safe[k]=q[k];
    day.n[uid]=(day.n[uid]||0)+1;ls.set(LAP_GUESTS,day);const e=document.getElementById('lap-n-'+uid);if(e)e.textContent=lapCount(uid);
    const x=await lapFetchHere(path,JSON.stringify(safe),signal);if(!x.body){LAP.guests.delete(uid);return x}
    /* free for the next question once the whole answer is out */
    const read=x.body.getReader(),free=()=>LAP.guests.delete(uid);
    signal.addEventListener('abort',free,{once:true});
    return new Response(new ReadableStream({async pull(c){try{const {done,value}=await read.read();if(done){free();c.close()}else c.enqueue(value)}catch(err){free();c.error(err)}},cancel(){free();read.cancel().catch(()=>{})}}),{status:x.status,headers:{'content-type':x.headers.get('content-type')||''}});
  }catch(e){LAP.guests.delete(uid);throw e}
}
async function lapAskLocal(path,body,signal,guest=''){
  if(guest)return lapAskGuest(guest,path,body,signal);
  if(!LAP_PATHS.test(path))return lapNo(403,'Not allowed');
  LAP.used=Date.now();const e=document.getElementById('lap-used');if(e)e.textContent=lapUsedText();
  return lapFetchHere(path,body,signal);
}
async function lapFetchHere(path,body,signal){
  try{return await fetch((path.startsWith('/api')?lmsBase().replace(/\/v1$/,''):lmsBase())+path,{signal,cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body}:{})})}
  catch(e){if(signal.aborted)throw e;return lapNo(503,'LM Studio is off on that laptop. Its server must be started.')}
}
function lapServe(ch,guest=''){
  const jobs=new Map();
  ch.onclose=()=>{for(const j of jobs.values())j.stop.abort();jobs.clear()};
  ch.onmessage=async e=>{
    let m;try{m=JSON.parse(e.data)}catch{return}
    if(m.k==='q'){jobs.set(m.i,{path:String(m.path),body:'',stop:new AbortController()});return}
    const j=jobs.get(m.i);if(!j)return;
    if(m.k==='d'){j.body+=m.d;if(j.body.length>(guest?12e6:4e7)){j.stop.abort();jobs.delete(m.i)}return}
    if(m.k==='x'){j.stop.abort();jobs.delete(m.i);return}
    if(m.k!=='go')return;
    try{
      const r=await lapAskLocal(j.path,j.body,j.stop.signal,guest);
      ch.send(JSON.stringify({i:m.i,k:'r',s:r.status,t:r.headers.get('content-type')||''}));
      const read=r.body.getReader(),dec=new TextDecoder();
      for(;;){const {done,value}=await read.read();const text=done?dec.decode():dec.decode(value,{stream:true});if(text)await lapPieces(ch,m.i,text);if(done)break}
      ch.send(JSON.stringify({i:m.i,k:'e'}));
    }catch{try{if(!j.stop.signal.aborted)ch.send(JSON.stringify({i:m.i,k:'f'}))}catch{}}
    jobs.delete(m.i);
  };
}
async function lapAnswer(id,call,guest=''){
  const pc=new RTCPeerConnection(lapICE),mine=guest?lapUser():'';pc.guest=guest;LAP.peers.add(pc);
  const end=()=>{LAP.peers.delete(pc);pc.close()},late=setTimeout(end,25000);
  pc.ondatachannel=e=>{clearTimeout(late);lapServe(e.channel,guest)};
  pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState))end()};
  try{
    await pc.setRemoteDescription(call.offer);await pc.setLocalDescription(await pc.createAnswer());await lapGathered(pc);
    await SY.fs.setDoc(lapDoc('aiReplies',id,mine),{answer:lapDesc(pc),at:Date.now(),...(guest?{to:guest}:{})});
  }catch{clearTimeout(late);end()}
}
/* the network blocks a direct link: write the answer to your own account as it grows, about once a second */
async function lapRelay(id,call,guest=''){
  const mine=guest?lapUser():'',ref=lapDoc('aiReplies',id,mine),stop=new AbortController(),put=x=>SY.fs.setDoc(ref,{...x,at:Date.now(),...(guest?{to:guest}:{})});
  const gone=SY.fs.onSnapshot(lapDoc('aiCalls',id,mine),s=>{if(!s.exists())stop.abort()},()=>{});
  try{
    await put({seen:true});
    const r=await lapAskLocal(call.path,call.body,stop.signal,guest),type=r.headers.get('content-type')||'';
    if(!/event-stream/.test(type)||!r.ok){await put({s:r.status,t:type,body:(await r.text()).slice(0,900000),done:true});return}
    let shown='',busy=null,last=0;
    const j=await lmsStream(r,({text})=>{shown=text;if(!busy&&Date.now()-last>900){last=Date.now();busy=put({s:200,t:type,x:shown}).catch(()=>{}).finally(()=>{busy=null})}});
    await busy;
    await put(j.error?{s:500,t:'application/json',body:JSON.stringify({error:j.error}),done:true}:{s:200,t:type,x:j.choices[0].message.content.slice(0,900000),f:j.choices[0].finish_reason||'stop',done:true});
  }catch{if(!stop.signal.aborted)await put({s:503,t:'application/json',body:'{"error":{"message":"Your laptop could not finish the answer."}}',done:true}).catch(()=>{})}
  finally{gone();if(stop.signal.aborted)lapDrop('aiReplies',id,mine)}
}
/* only one tab answers, and only while a switch is on */
function lapStart(skipSync=false){
  const uid=lapUser();
  if(!uid){LAP.admins=null;LAP.adminsAt=0;LAP.pals=null;LAP.palsAt=0;LAP.adminNames={};LAP.syncFailAt=0}
  const own=!!ls.get(LAP_HOST,false),pals=lapShared(),share=lapIsAdmin()&&pals.on&&pals.allow.length>0;
  if(!skipSync&&LMS_OK&&uid&&!lapPal()&&lapIsAdmin())void lapSyncAdminShare();
  const want=LMS_OK&&uid&&!lapPal()&&(own||share)?uid+(own?'+me':'')+(share?'+friends':''):'';
  if(LAP.stop&&LAP.want!==want){LAP.stop.abort();LAP.stop=null}
  LAP.peers.forEach(p=>{if(!want||(p.guest?!share||!pals.allow.includes(p.guest):!own)){p.close();LAP.peers.delete(p)}});
  if(!want||LAP.stop)return;
  LAP.want=want;const stop=LAP.stop=new AbortController(),me=lapMe();
  const watch=(from,friends,done)=>SY.fs.onSnapshot(from,s=>{
    for(const c of s.docChanges()){
      if(c.type!=='added')continue;const id=c.doc.id,call=c.doc.data(),host=friends?uid:'';
      if(!(Math.abs(Date.now()-call.at)<=180000)){lapDrop('aiCalls',id,host);lapDrop('aiReplies',id,host);continue}
      if(call.to!==me)continue;const guest=friends?String(call.from||''):'';
      if(friends&&(!lapIsAdmin()||!lapShared().allow.includes(guest))){lapDrop('aiCalls',id,host);continue}
      if(call.offer)void lapAnswer(id,call,guest);else if(call.path)void lapRelay(id,call,guest);
    }
  },done);
  const listen=()=>new Promise(done=>{
    if(stop.signal.aborted)return done();
    const offs=[],end=()=>{offs.forEach(f=>f());LAP.stop===stop&&(LAP.stop=null);done()};
    if(own)offs.push(watch(SY.fs.collection(SY.db,'users',uid,'aiCalls'),false,end));
    if(share)offs.push(watch(SY.fs.collection(SY.db,'aiShares',uid,'calls'),true,end));
    stop.signal.addEventListener('abort',()=>{offs.forEach(f=>f());done()},{once:true});
  });
  if(navigator.locks)navigator.locks.request('lil-ai-host',{signal:stop.signal},listen).catch(()=>{});else listen();
}
/* Share with admins: who may ask this laptop. The rules and this laptop both check the list */
async function lapSharePals(on,allow){
  const uid=lapUser();if(!uid||!lapIsAdmin())return;
  const model=ls.get(PROVS.lmstudio.mkey,''),me=lapMe();LAP.shareBad='';
  const clean=[...new Set(allow)].filter(id=>id&&id!==uid).sort().slice(0,20);
  const next={on:!!on,allow:on?clean:[],model,id:me,uid,synced:false},before=ls.get(LAP_SHARE,null);
  ls.set(LAP_SHARE,next);lapStart(true);
  try{
    await SY.fs.setDoc(SY.fs.doc(SY.db,'aiShares',uid),{on:next.on,allow:next.allow,id:me,model:String(model).slice(0,120),name:String(myNick()).slice(0,24),at:Date.now()});
    LAP.syncFailAt=0;
    ls.set(LAP_SHARE,{...next,synced:true});
  }catch(e){
    LAP.syncFailAt=Date.now();
    ls.set(LAP_SHARE,before||{on:false,allow:[]});lapStart(true);
    LAP.shareBad=e?.code==='permission-denied'?'Sharing is not allowed for this account.':'Not saved. Check your internet and try again.';
  }
  if(VIEW==='settings')settings();
}
/* the switch in Settings, on the laptop */
function lapShare(on){
  ls.set(LAP_HOST,on);const model=ls.get(PROVS.lmstudio.mkey,'');
  ls.set(LAP_LINK,on?{on:true,id:lapMe(),model,models:PROVS.lmstudio.models.length?PROVS.lmstudio.models:[model],at:Date.now()}:{on:false,at:Date.now()});
  lapStart();
}
/* another model was picked on the laptop: tell the phone */
function lapTell(){const sh=lapShared(),now=ls.get(PROVS.lmstudio.mkey,'');if(LMS_OK&&!lapPal()&&lapIsAdmin()&&sh.on&&now&&ls.get(LAP_SHARE,null)?.model!==now&&LAP.toldModel!==now&&lapUser()){LAP.toldModel=now;void lapSyncAdminShare()}const link=ls.get(LAP_LINK,null),model=ls.get(PROVS.lmstudio.mkey,'');if(LMS_OK&&ls.get(LAP_HOST,false)&&link?.on&&link.id===lapMe()&&(link.model!==model||String(link.models)!==String(PROVS.lmstudio.models))&&model)lapShare(true)}

/* ---------- the phone: asks ---------- */
function lapReply(id,ms){ // the laptop's note for one call, or null when none came in time
  return new Promise(done=>{
    const end=v=>{clearTimeout(t);off?.();done(v)},t=setTimeout(()=>end(null),ms);
    const off=SY.fs.onSnapshot(lapDoc('aiReplies',id,lapHost()),s=>{if(s.exists())end(s.data())},()=>end(null));
  });
}
/* a friend can change model, laptop or mind: look at their share again every five minutes */
async function lapPalFresh(){
  const p=lapPal();if(!p||Date.now()-(LAP.palAt||0)<300000)return;
  let d=null;try{d=(await SY.fs.getDoc(SY.fs.doc(SY.db,'aiShares',p.uid))).data()}catch(e){if(e?.code!=='permission-denied')throw new TypeError(lapAsleep())}
  if(!d?.on||!d.allow?.includes(lapUser())){LAP.down=Date.now()+20000;lapState('off',p.name+' is not sharing their AI with you right now.');throw new TypeError(p.name+' is not sharing their AI with you right now.')}
  LAP.palAt=Date.now();ls.set(LAP_PAL,{...p,id:d.id,model:d.model});ls.set(PROVS.lmstudio.mkey,d.model);PROVS.lmstudio.models=[d.model];
}
async function lapOpen(){
  await lapPalFresh();
  const host=lapHost(),id=crypto.randomUUID(),pc=new RTCPeerConnection(lapICE),ch=pc.createDataChannel('ai');
  const opened=new Promise(done=>{ch.onopen=()=>done(true);pc.addEventListener('connectionstatechange',()=>{if(pc.connectionState==='failed')done(false)})});
  try{
    await pc.setLocalDescription(await pc.createOffer());await lapGathered(pc);
    await SY.fs.setDoc(lapDoc('aiCalls',id,host),{to:lapTo(),offer:lapDesc(pc),at:Date.now(),...(host?{from:lapUser()}:{})});
    const reply=await lapReply(id,9000);
    if(!reply){LAP.down=Date.now()+20000;lapState('off',lapAsleep());throw new TypeError(lapAsleep())}
    await pc.setRemoteDescription(reply.answer);
    if(!await Promise.race([opened,new Promise(r=>setTimeout(()=>r(false),7000))])){pc.close();LAP.relayUntil=Date.now()+600000;lapState('relay');return null}
  }catch(e){pc.close();if(e?.code==='permission-denied'){LAP.down=Date.now()+20000;LAP.palAt=0;const t=lapHost()?lapPal().name+' is not sharing their AI with you right now.':lapAsleep();lapState('off',t);throw new TypeError(t)}throw e}
  finally{lapDrop('aiCalls',id,host);lapDrop('aiReplies',id,host)}
  LAP.pc=pc;LAP.ch=ch;lapState('on');
  ch.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}LAP.calls.get(m.i)?.take(m)};
  const lost=()=>{if(LAP.ch===ch){lapState('');lapClose()}};
  ch.onclose=lost;pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState))lost()};
  return ch;
}
const lapChannel=()=>LAP.ch?.readyState==='open'?Promise.resolve(LAP.ch):LAP.opening||=lapOpen().finally(()=>{LAP.opening=null});
/* works like fetch(), but the laptop does the asking */
async function lapFetch(path,{body='',signal}={}){
  if(!lapUser())throw new TypeError('Sign in to use '+lapWho()+' here.');
  if(!navigator.onLine)throw new TypeError('This device is offline.');
  if(LAP.down>Date.now())throw new TypeError(LAP.why||lapAsleep());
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
    else if(m.k==='e'){end();feed.close()}else if(m.k==='f'){end();fail(new TypeError(lapWhoCap()+' could not finish the answer.'))}
  }});
  signal?.addEventListener('abort',()=>{if(LAP.calls.has(i)){end('x');fail(signal.reason)}},{once:true});
  try{ch.send(JSON.stringify({i,k:'q',path}));if(body)await lapPieces(ch,i,body);ch.send(JSON.stringify({i,k:'go'}))}
  catch(e){end();throw new TypeError(lapAsleep())}
  const m=await wait(first);
  return new Response(stream,{status:m.s,headers:{'content-type':m.t}});
}
async function lapOverAccount(path,body,signal,wait){
  if(body.length>900000)throw new TypeError('This picture is too big for this network. Use the same Wi-Fi as '+lapWho()+'.');
  await lapPalFresh();const id=crypto.randomUUID(),host=lapHost(),enc=new TextEncoder();let feed,head,no,sent='',off=null;
  const stream=new ReadableStream({start(c){feed=c},cancel(){end()}}),first=new Promise((a,b)=>{head=a;no=b});first.catch(()=>{});
  const end=()=>{if(!off)return;off();off=null;clearTimeout(quiet);lapDrop('aiCalls',id,host);lapDrop('aiReplies',id,host)};
  const fail=e=>{end();no(e);try{feed.error(e)}catch{}};
  let quiet=setTimeout(()=>{LAP.down=Date.now()+20000;lapState('off',lapAsleep());fail(new TypeError(lapAsleep()))},9000);
  off=SY.fs.onSnapshot(lapDoc('aiReplies',id,host),s=>{
    if(!s.exists())return;const m=s.data();clearTimeout(quiet);lapState('relay');
    if(m.s)head(m);
    if(m.x!=null&&m.x.startsWith(sent)&&m.x.length>sent.length){feed.enqueue(enc.encode('data: '+JSON.stringify({choices:[{delta:{content:m.x.slice(sent.length)}}]})+'\n\n'));sent=m.x}
    if(m.done){if(m.body)feed.enqueue(enc.encode(m.body));else feed.enqueue(enc.encode('data: '+JSON.stringify({choices:[{delta:{},finish_reason:m.f}]})+'\n\n'));end();feed.close()}
  },()=>fail(new TypeError(lapAsleep())));
  signal?.addEventListener('abort',()=>{if(off)fail(signal.reason)},{once:true});
  try{await SY.fs.setDoc(lapDoc('aiCalls',id,host),{to:lapTo(),path,body,at:Date.now(),...(host?{from:lapUser()}:{})})}catch{const e=new TypeError(lapAsleep());fail(e);throw e}
  const m=await wait(first);
  return new Response(stream,{status:m.s,headers:{'content-type':m.t||'application/json'}});
}
{const p=ls.get(LAP_PAL,null),l=ls.get(LAP_LINK,null);if(p?.uid)PROVS.lmstudio.models=[p.model];else if(!LMS_OK&&l?.on)PROVS.lmstudio.models=l.models||[l.model]}
/* every call to LM Studio goes through here */
const lmsFetch=(path,o)=>lapOn()?lapFetch(path,o):fetch((path.startsWith('/api')?lmsBase().replace(/\/v1$/,''):lmsBase())+path,o);
window.laptopLink={get on(){return lapOn()},models:signal=>lapFetch('/models',{signal})};

/* ---------- Settings ---------- */
const lapUsedText=()=>LAP.used?'Last used by your phone at '+new Date(LAP.used).toLocaleTimeString('en-SG',{hour:'numeric',minute:'2-digit'}):'';
const lapSwitchHTML=()=>!lapUser()?'<p class="mut lap-row">Sign in with Google to use this AI on your phone too.</p>':
  `<div class="lap-row"><button type="button" class="ai-toggle ${ls.get(LAP_HOST,false)?'on':''}" role="switch" aria-checked="${!!ls.get(LAP_HOST,false)}" data-lap="share" aria-label="Use on my phone"></button><div><b>Use on my phone</b><small>Sign in on your phone with the same Google account. Keep this laptop on with LockInLah open.</small><small id="lap-used">${lapUsedText()}</small></div></div>`;
const lapStateHTML=()=>`<span class="ais-dot ${LAP.state==='relay'?'on':LAP.state}"></span>${LAP.state==='on'?'Connected to '+esc(lapWho()):LAP.state==='relay'?'Connected'+(lapPal()?' to '+esc(lapWho()):' through your account'):LAP.state==='off'?esc(LAP.why):'Connects when you ask'}`;
/* ---------- Share with admins, on the laptop ---------- */
const lapCount=uid=>{const n=lapToday().n[uid]||0;return n?n+(n===1?' question today':' questions today'):''};
function lapShareHTML(){
  if(!lapUser()||!lapIsAdmin())return '';
  const sh=lapShared();
  if(!LAP.adminsBusy&&(!LAP.admins||Date.now()-LAP.adminsAt>=LAP_ADM_TTL||lapShareNeedsWrite()))setTimeout(()=>void lapSyncAdminShare());
  const uids=LAP.admins;
  const listHTML=!uids?'<small>Loading admins…</small>'
    :uids.length?`<div class="lap-admins">${uids.map(id=>`<div class="lap-adm"><span>${esc(lapAdminName(id)||'Admin')}</span><small id="lap-n-${esc(id)}">${lapCount(id)}</small></div>`).join('')}</div>`
    :'<small>No other admins yet.</small>';
  return `<div class="lap-row"><button type="button" class="ai-toggle ${sh.on?'on':''}" role="switch" aria-checked="${sh.on}" data-lap="pals" aria-label="Share with admins"></button><div class="lap-share"><b>Share with admins</b><small>Automatically shared with other admins while this laptop is on and LockInLah is open. They cannot see your files, chats or notes.</small>
    ${sh.on?`${listHTML}<small>Included admins must also be on your Friends list to connect. Up to ${LAP_DAY} questions each a day.</small>`:''}
    ${LAP.shareBad?`<small class="lap-bad" role="alert">${esc(LAP.shareBad)}</small>`:''}</div></div>`;
}
/* ---------- another admin's laptop, on any device ---------- */
async function lapFindPals(){
  const me=lapUser();if(!me||!lapIsAdmin()||Date.now()-LAP.palsAt<60000)return;LAP.palsAt=Date.now();const fs=SY.fs;
  try{const s=await fs.getDocs(fs.query(fs.collection(SY.db,'aiShares'),fs.where('allow','array-contains',me),fs.limit(10)));
    const out=new Set(frBlocked().map(x=>x.uid)),was=JSON.stringify(LAP.pals);
    LAP.pals=s.docs.map(d=>({uid:d.id,...d.data()})).filter(d=>d.on&&d.model&&d.uid!==me&&!out.has(d.uid));
    if(JSON.stringify(LAP.pals)!==was&&VIEW==='settings')settings();
  }catch{LAP.pals=LAP.pals||[]}
}
function lapPalsHTML(){
  if(!lapUser()||!lapIsAdmin())return '';
  setTimeout(lapFindPals);const now=lapPal(),list=(LAP.pals||[]).filter(p=>p.uid!==now?.uid);
  return !list.length?'':`<div class="lap-offers"><b>Shared by admins</b>${list.map(p=>`<div><span><b>${esc(p.name)}’s laptop</b><small>${esc(mName(p.model))}</small></span><button type="button" class="btn" data-lap="pick" data-v="${esc(p.uid)}">Use</button></div>`).join('')}<small>What you ask, and the notes Revi reads for it, go to that laptop. You connect directly, so both devices can see each other’s internet address.</small></div>`;
}
function lapPick(uid){
  const p=(LAP.pals||[]).find(x=>x.uid===uid);if(!p)return;const old=lapPal(),K=PROVS.lmstudio;
  lapClose();LAP.down=LAP.relayUntil=0;LAP.palAt=Date.now();lapState('');
  ls.set(LAP_PAL,{me:lapUser(),uid,name:String(p.name||'Friend').slice(0,24),id:p.id,model:p.model,prev:old?.prev||{model:ls.get(K.mkey,''),use:!!ls.get(LMS_USE,false),models:K.models}});
  ls.set(K.mkey,p.model);ls.set(LMS_USE,true);K.models=[p.model];LMS_MSG='';lapStart();setAI();refreshAI();
}
function lapLeave(){
  const prev=ls.get(LAP_PAL,null)?.prev||{},K=PROVS.lmstudio;lapClose();LAP.down=LAP.relayUntil=0;ls.set(LAP_PAL,null);lapState('');
  ls.set(K.mkey,prev.model||'');ls.set(LMS_USE,!!prev.use);K.models=prev.models||[];LMS_MSG='';lapStart();setAI();refreshAI();
}
function lapPalSettings(p){
  const backup=provChain()[0];
  return `<div id="lms-zone" class="ai-lms"><p class="mut ai-cost">${esc(p.name)}’s laptop answers, with ${esc(mName(p.model))}.${backup?` When it is off, Revi uses <b>${esc(PROVS[backup].name)}</b>.`:' Save a free Gemini or OpenRouter key too, so Revi still works when it is off.'}</p>
    <p class="lap-state" id="lap-state" role="status">${lapStateHTML()}</p>
    <div class="chips"><button type="button" class="chip" data-lap="test">Test</button><button type="button" class="chip" data-lap="leave">Stop using</button></div>
    <p class="mut ai-msg" role="status">${esc(LMS_MSG)}</p></div>`;
}
function lapSettings(){
  const pal=lapPal();if(pal)return lapPalSettings(pal);
  const using=provNow()==='lmstudio',saved=ls.get(PROVS.lmstudio.mkey,''),list=[...new Set([...PROVS.lmstudio.models,...(saved?[saved]:[])])],backup=provChain()[0];
  return `<div id="lms-zone" class="ai-lms"><p class="mut ai-cost">LM Studio on your laptop. No key and no daily limit.${using?backup?` When the laptop is off, Revi uses <b>${esc(PROVS[backup].name)}</b>.`:' Save a free Gemini or OpenRouter key too, so Revi still works when the laptop is off.':''}</p>
    <p class="lap-state" id="lap-state" role="status">${lapStateHTML()}</p>
    <div class="chips">${using?'<button type="button" class="chip" data-lap="test">Test</button><button type="button" class="chip" data-a="lms-stop">Stop using</button>':'<button type="button" class="btn" data-lap="use">Use my laptop</button>'}</div>
    ${using&&list.length>1?`<div class="ai-pick"><label class="field">Model<select id="lms-model" data-lms-now>${lmsPicks(PROVS.lmstudio.models)}</select></label></div>`:''}
    <p class="mut ai-msg" role="status">${esc(LMS_MSG)}</p></div>`;
}
const lapHintHTML=()=>lapPalsHTML()+(LMS_OK||lapOn()?'':'<p class="mut lap-hint">Want LM Studio from your laptop here? On the laptop, open Settings, AI, LM Studio and turn on <b>Use on my phone</b>.</p>');
document.addEventListener('click',async e=>{
  const b=e.target.closest?.('[data-lap]');if(!b)return;const a=b.dataset.lap;
  if(a==='share'){lapShare(!ls.get(LAP_HOST,false));settings()}
  else if(a==='use'){const link=ls.get(LAP_LINK,null);if(!link?.on)return;ls.set(PROVS.lmstudio.mkey,link.model);ls.set(LMS_USE,true);LMS_MSG='';setAI();refreshAI()}
  else if(a==='pals'){
    if(!lapIsAdmin())return;
    LAP.syncFailAt=0;
    const sh=lapShared(),nextOn=!sh.on;
    if(nextOn){const others=LAP.admins||await lapFetchAdmins()||sh.allow;void lapSharePals(true,others)}
    else void lapSharePals(false,[]);
    settings();
  }
  else if(a==='pick'){if(lapIsAdmin())lapPick(b.dataset.v)}
  else if(a==='leave')lapLeave();
  else if(a==='friends')openNavPage('friends');
  else if(a==='test'){LAP.palAt=0;LAP.down=0;LAP.relayUntil=0;testLMStudio()}
});
