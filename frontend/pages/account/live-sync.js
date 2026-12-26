/* ---------- Live sync (Firebase): sign in with Google on phone + laptop, data stays in step ---------- */
const FIREBASE={apiKey:'AIzaSyA-KioPu4eRqXd06Dv_Z1z4LsFDdtE_EOc',authDomain:'revision-quiz-aab03.firebaseapp.com',projectId:'revision-quiz-aab03',storageBucket:'revision-quiz-aab03.firebasestorage.app',messagingSenderId:'156069238223',appId:'1:156069238223:web:2a1a25d886227460f22eba'}; /* public web config; data is protected by Firestore rules (each user can only touch users/{their uid}) */
const SYNC_SDK='https://www.gstatic.com/firebasejs/11.0.2/';
const SMETA='amlq-sync-meta',SKEYOPT='amlq-sync-key',SON='amlq-sync-on',SUID='amlq-sync-uid';
/* each Google account keeps its own data: when someone else signs in on this device, or on sign-out, this device's copy is cleared (the account's copy stays in Firebase) */
function wipeLocal(){tabView=null;try{sessionStorage.removeItem(TAB_VIEW_KEY)}catch{}const ks=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^amlq-|^rq-(?:revi-private:|gittoken:|spotify-token$)/.test(k)&&k!=='amlq-est')ks.push(k)}SY.applying=true;ks.forEach(k=>{try{localStorage.removeItem(k)}catch(e){}});SY.applying=false;
  PROJS.splice(0,PROJS.length);P={};S=null;SY.pushed={};SY.queue.clear();SY.synced=false;clearTimeout(SY.retryTimer);SY.retryTimer=null;SY.startFails=0;SY.pushFails=0;SY.oversized.clear();SY.gone=true} // gone: this page still remembers the old account, so it saves nothing more until it reloads
const SDEV=Math.random().toString(36).slice(2,10);
const SY={user:null,status:'',ready:false,loading:false,au:null,fs:null,auth:null,db:null,unsub:null,applying:false,queue:new Set(),timer:null,writing:null,pushed:{},projectDeletes:new Set(),synced:false,retryTimer:null,startFails:0,pushFails:0,oversized:new Set(),storageFull:false,retryBaseMs:0};window.SY=SY;
const SYNC_PROJ_BYTES=900000,SYNC_MAX_BYTES=950000,SYNC_BATCH_BYTES=4000000,SYNC_RETRY_MAX=6;
const syncByteSize=s=>{
  if(s==null)return 0;
  const str=String(s);
  if(typeof TextEncoder==='function')return new TextEncoder().encode(str).length;
  let n=0;for(let i=0;i<str.length;i++){const c=str.charCodeAt(i);n+=c<0x80?1:c<0x800?2:c>=0xd800&&c<=0xdbff?(i++,4):3}
  return n;
};
const syncBackoff=(fails,e)=>e?.code==='resource-exhausted'?9e5:Math.min(300000,(SY.retryBaseMs||5000)*Math.pow(2,Math.max(0,fails-1)));
const syncIsQuotaError=e=>!!e&&(e.name==='QuotaExceededError'||e.name==='NS_ERROR_DOM_QUOTA_REACHED'||e.code===22||e.code===1014||/quota/i.test(String(e.message||'')));
let syncQuotaWarnAt=0;
function syncQuotaWarn(){
  SY.storageFull=true;
  const msg='Browser storage is full — your latest change could not be saved. Delete old projects or notes to free space.';
  syncStatus(msg);
  const now=Date.now();
  if(now-syncQuotaWarnAt>30000){
    syncQuotaWarnAt=now;
    if(typeof tellUser==='function'&&!MODAL)try{tellUser('Storage full',msg)}catch{}
  }
}
function syncOversizedLabel(id){
  if(id.startsWith('proj~')){const p=PROJS.find(x=>x.id===id.slice(5));return p?.name?`project "${p.name}"`:'a project'}
  return id;
}
const APP_REG_CACHE='amlq-sync-app-registration';
let offlineAppSession=false;
const AUTH_SCREEN={mode:'login',user:null,checking:false,retry:false,saving:false,unsub:null};
const CDB={on:false,col:null,busy:false,first:true,unsub:null};
/* Logs and lists that can be fetched again stay on the device: syncing them wasted the free daily database limit. */
const SYNC_LOCAL=['amlq-est','amlq-flash','amlq-chatpos','amlq-debug-log-v1','amlq-debug-log-ver','amlq-kk-shelves','amlq-mg-covers','amlq-tcgdex-sets-v1','amlq-guide-step'];
/* Things that belong to one device: where you dragged a button, menu width, folders linked on this laptop, sound delay, open files. */
const SYNC_DEVICE=/^amlq-(?:pos-|nav-w$|nav-collapsed$|music-pos$|music-bar-(?:pct|lock)$|chat-layout$|chatpos-new$|lf-|tk-syncdir:|tk-syncat:|tk-mapzoom$|rh-off|push-last$|obs-dirs$|fx-tabs$|settab$|tcg-room$|tcg-match$|just-updated$|swf-)/;
const syncable=k=>/^amlq-/.test(k)&&!/^amlq-sync/.test(k)&&!SYNC_LOCAL.includes(k)&&!SYNC_DEVICE.test(k)&&
  (!k.startsWith(MG_OTHER_DATA_PREFIX)||(!CDB.on&&SY.user&&!SY.user.isAnonymous&&mgOtherAccountDataKey(k,SY.user.uid)));
const sref=id=>SY.fs.doc(SY.db,'users',SY.user.uid,'kv',id);
/* What the server already has: {id:{t,h,del}}. Lets a page load read only the items changed since the last visit. */
const SYNC_KNOWN='amlq-sync-known',SYNC_SINCE='amlq-sync-since',SYNC_FULL_MS=3*864e5,SYNC_SLACK=36e5;
const syncHash=v=>v==null?'':v.length+':'+pageHash(v);
let syncKnownNew={};
function syncKnow(id,value,t){syncKnownNew[id]=value==null?{t,del:true}:{t,h:syncHash(value)}}
function syncKnownSave(){if(!Object.keys(syncKnownNew).length||!SY.user)return;rawSet(SYNC_KNOWN,JSON.stringify({...lsr(SYNC_KNOWN,{}),...syncKnownNew}));syncKnownNew={}}
function syncLocalValue(id){if(!id.startsWith('proj~'))return localStorage.getItem(id);const p=PROJS.find(x=>x.id===id.slice(5));if(!p)return null;const j=JSON.stringify(p);return syncByteSize(j)>SYNC_PROJ_BYTES?JSON.stringify({...p,files:{}}):j}
/* The known list, or null when something is missing here and everything must be read again. */
function syncKnownReady(uid){
  const since=lsr(SYNC_SINCE,null),known=lsr(SYNC_KNOWN,null);
  if(!known||since?.uid!==uid||!(since.t>0)||Date.now()-since.full>SYNC_FULL_MS||since.t>Date.now()+6e4)return null;
  const m=lsr(SMETA,{}),dead=new Set(lsr(DEADKEY,[])),pushed={},stale=[];
  for(const [id,k] of Object.entries(known)){
    const proj=id.startsWith('proj~');
    if(k.del||(!proj&&!syncable(id)))continue;
    const value=syncLocalValue(id);
    if(syncHash(value)===k.h){pushed[id]=value;continue}
    if(proj?(dead.has(id.slice(5))||(value!=null&&(m[PKEY]||0)>k.t)):(m[id]||0)>k.t){pushed[id]=undefined;continue} // changed here since: it is sent as usual
    if(stale.push(id)>60)return null; // a few items that do not match are read one by one
  }
  return {since,known,pushed,stale};
}
const DEADKEY='amlq-sync-deleted',RESTORE_PROJECTS='amlq-sync-project-restore';
const projectRestorePending=id=>lsr(RESTORE_PROJECTS,[]).includes(id);
function finishProjectRestore(id){
  if(projectRestorePending(id))rawSet(RESTORE_PROJECTS,JSON.stringify(lsr(RESTORE_PROJECTS,[]).filter(pid=>pid!==id)));
}
let syncCleaningDead=false;
function syncRecordDeletedProject(pid){
  if(!pid)return;
  SY.projectDeletes.add(pid);
  const dead=lsr(DEADKEY,[]);
  if(!dead.includes(pid)){
    dead.push(pid);
    syncCleaningDead=true;
    try{rawSet(DEADKEY,JSON.stringify(dead.slice(-200)))}finally{syncCleaningDead=false}
  }
}
/* Remove leftover timetable, quiz, tracker, and pin references for a deleted project so reload or another device cannot resurrect it. */
function syncCleanupDeletedProject(pid,{local=true,t=Date.now()}={}){
  if(!pid||pid==='aml')return;
  const prefix='amlq-p-'+pid+':',tlKey='amlq-timeline:'+pid,drop=[];
  for(let i=0;i<localStorage.length;i++){
    const k=localStorage.key(i);
    if(k===tlKey||(k&&k.startsWith(prefix)))drop.push(k);
  }
  for(const k of drop){
    if(local){try{localStorage.removeItem(k)}catch(e){}}
    else{rawSet(k,null);delete SY.pushed[k];if(SY.user&&!CDB.on)syncKnow(k,null,t)}
  }
  try{
    const rawTk=localStorage.getItem(TK_KEY);
    if(rawTk){
      const tk=JSON.parse(rawTk);
      if(tk&&Array.isArray(tk.people)){
        const rmIds=new Set(tk.people.filter(p=>p&&p.proj===pid).map(p=>p.id));
        if(rmIds.size){
          const keep=tk.people.filter(p=>p&&!rmIds.has(p.id)&&!rmIds.has(p.parent));
          const next={...tk,people:keep};
          if(rmIds.has(next.cur)||!keep.some(p=>p.id===next.cur))next.cur=keep[0]?.id||'';
          const out=JSON.stringify(next);
          if(local)localStorage.setItem(TK_KEY,out);else rawSet(TK_KEY,out);
        }
      }
    }
  }catch{}
  try{
    const pins=lsr('amlq-proj-pins',null);
    if(Array.isArray(pins)&&pins.includes(pid)){
      const out=JSON.stringify(pins.filter(x=>x!==pid));
      if(local)localStorage.setItem('amlq-proj-pins',out);else rawSet('amlq-proj-pins',out);
    }
  }catch{}
}
const rawSet=(k,v)=>{
  const prevDead=k===DEADKEY&&!syncCleaningDead?lsr(DEADKEY,[]):null;
  SY.applying=true;let ok=true;
  try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){ok=false;if(syncIsQuotaError(e))syncQuotaWarn()}
  SY.applying=false;
  if(ok&&prevDead){
    const nextDead=lsr(DEADKEY,[]);
    const added=nextDead.filter(id=>id&&!prevDead.includes(id));
    if(added.length){
      syncCleaningDead=true;
      try{added.forEach(id=>{SY.projectDeletes.add(id);syncCleanupDeletedProject(id,{local:true})})}finally{syncCleaningDead=false}
    }
  }
  return ok;
};
function syncStatus(t){SY.status=t;const el=document.getElementById('syncst');if(el)el.textContent=t}
function syncTouch(k){
  if(!/^amlq-/.test(k)||/^amlq-sync/.test(k))return;
  const m=lsr(SMETA,{});m[k]=Date.now();rawSet(SMETA,JSON.stringify(m));
  if((SY.user||CDB.on)&&syncable(k)){SY.pushFails=0;SY.queue.add(k);clearTimeout(SY.timer);SY.timer=setTimeout(syncPush,2500)}
}
{const _set=Storage.prototype.setItem,_rm=Storage.prototype.removeItem;
  const mine=(s,k)=>s===localStorage&&!SY.applying,was=(s,k)=>mine(s,k)&&SYNC_MIX.test(k)?s.getItem(k):undefined;
  const after=(k,old)=>{if(old!==undefined)try{syncBaseKeep(k,old)}catch{}syncTouch(k)};
  Storage.prototype.setItem=function(k,v){
    if(SY.gone&&mine(this,k)&&/^amlq-(?!est$)/.test(k))return;
    const old=was(this,k);
    try{_set.call(this,k,v)}catch(e){if(this===localStorage&&syncIsQuotaError(e))syncQuotaWarn();throw e}
    if(mine(this,k))after(k,old);
  };
  Storage.prototype.removeItem=function(k){const old=was(this,k);_rm.call(this,k);if(mine(this,k))after(k,old)};}
async function syncPush(){
  if(CDB.on)return cdbPush();
  if(offlineAppSession||!navigator.onLine)return;
  if(!SY.user||SY.user.isAnonymous||!SY.queue.size)return SY.writing;
  if(!SY.synced)return SY.writing;
  if(SY.writing)return SY.writing;
  const user=SY.user,keys=[...SY.queue];SY.queue.clear();clearTimeout(SY.timer);
  let retry=0;
  SY.writing=flushSync(keys,user).then(()=>{SY.pushFails=0}).catch(e=>{
    if(SY.user!==user)return;
    SY.pushFails++;
    keys.forEach(k=>SY.queue.add(k));
    if(SY.pushFails<=SYNC_RETRY_MAX)retry=syncBackoff(SY.pushFails,e);
    syncStatus(syncErrorText(e));
  }).finally(()=>{
    SY.writing=null;
    if(SY.user&&SY.queue.size&&(retry||SY.pushFails===0)){clearTimeout(SY.timer);SY.timer=setTimeout(syncPush,retry||2500)}
  });
  return SY.writing;
}
const syncErrorText=e=>e?.code==='resource-exhausted'?'Today’s sync limit is used up. Your work is saved on this device and syncs again after about 4 pm.':'Could not sync ('+(e?.code||'error')+'). Your work is saved on this device.';
async function flushSync(keys,user){
  const t=Date.now(),pending=new Map();
  let coinChanged=false;
  const put=(id,value)=>{
    if(SY.pushed[id]===value)return;
    pending.set(id,value);
  };
  for(const k of keys){
    if(!syncable(k))continue;
    if(k===PKEY){const arr=lsr(PKEY,[]),seen=new Set();
      for(const p of arr){if(!p||!p.id)continue;seen.add(p.id);let j=JSON.stringify(p);if(syncByteSize(j)>SYNC_PROJ_BYTES)j=JSON.stringify(Object.assign({},p,{files:{}}));
        put('proj~'+p.id,j)}
      const dead=new Set(lsr(DEADKEY,[]));
      const known=lsr(SYNC_KNOWN,{});
      const deadIds=new Set([...Object.keys(SY.pushed),...Object.keys(known)].filter(x=>x.startsWith('proj~')&&!seen.has(x.slice(5))&&dead.has(x.slice(5))&&!known[x]?.del));
      deadIds.forEach(x=>put(x,null));
      continue}
    if(k===COINS){coinChanged=localStorage.getItem(k)!==SY.pushed[k];continue}
    put(k,localStorage.getItem(k));
  }
  if(!pending.size&&!coinChanged)return;
  await syncLookFirst(pending,user);
  if(SY.user!==user)return;
  /* Isolate any single item over ~950 KB UTF-8 so it never breaks the whole batch for other keys. */
  const writes=[];
  for(const [id,value] of pending){
    if(value!==null&&syncByteSize(value)>SYNC_MAX_BYTES){
      SY.oversized.add(id);
      continue;
    }
    SY.oversized.delete(id);
    writes.push([id,value]);
  }
  for(let i=0;i<writes.length;){
    if(SY.user!==user)return;
    const chunk=[];let bytes=0;
    while(i<writes.length&&chunk.length<400){
      const item=writes[i],sz=item[1]===null?64:syncByteSize(item[1])+64;
      if(chunk.length&&bytes+sz>SYNC_BATCH_BYTES)break;
      chunk.push(item);bytes+=sz;i++;
    }
    const batch=SY.fs.writeBatch(SY.db);
    for(const [id,value] of chunk)batch.set(sref(id),value===null?{del:true,t,dev:SDEV}:{v:value,t,dev:SDEV});
    await batch.commit();
    if(SY.user!==user)return;
    for(const [id,value] of chunk){
      syncKnow(id,value,t);syncSent(id,value);
      if(value===null&&id.startsWith('proj~'))delete SY.pushed[id];else{SY.pushed[id]=value;if(id.startsWith('proj~'))finishProjectRestore(id.slice(5))}
    }
  }
  if(coinChanged)await coinPush(user);
  syncKnownSave();
  if(SY.oversized.size){
    const names=[...SY.oversized].slice(0,3).map(syncOversizedLabel).join(', ');
    syncStatus(`Skipped ${names} (over 950 KB, kept on this device only). Other data synced ✓`);
  }else{
    syncStatus('Synced ✓ '+new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}));
  }
}
/* Back after a while (screen was off, no internet): another device may have changed the same list. Look before sending. */
let syncAway=0,syncLook=0;
document.addEventListener('visibilitychange',()=>{if(document.hidden)syncAway=Date.now();else if(syncAway&&Date.now()-syncAway>15000)syncLook=Date.now()});
addEventListener('online',()=>{
  syncLook=Date.now();
  if(!SY.user||SY.user.isAnonymous||offlineAppSession)return;
  SY.startFails=0;SY.pushFails=0;
  if(!SY.synced||!SY.unsub)void syncStart();
  else if(SY.queue.size)void syncPush();
});
async function syncLookFirst(pending,user){
  if(!syncLook||Date.now()-syncLook>120000)return;
  syncLook=0;
  const ids=[...pending.keys()].filter(id=>pending.get(id)!==null&&(id.startsWith('proj~')||syncBaseGet(id)!==null)).slice(0,12),ch=[];
  for(const x of await Promise.all(ids.map(id=>SY.fs.getDocFromServer(sref(id)).catch(()=>null)))){
    if(SY.user!==user)return;
    const d=x?.exists()?x.data():null;if(!d||d.dev===SDEV||d.del)continue;
    const r=syncApply(x.id,d);if(r)ch.push(r);
    const now=syncLocalValue(x.id);if(now===d.v)pending.delete(x.id);else if(now!=null)pending.set(x.id,now);
  }
  if(ch.length)syncRefresh(ch);
}
/* What is here and not in the account yet. Empty: this device can be cleared and nothing is lost. */
function syncUnsent(){
  const known={...lsr(SYNC_KNOWN,{}),...syncKnownNew},out=[],sent=(id,v)=>!!known[id]&&!known[id].del&&known[id].h===syncHash(v);
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k!==PKEY&&syncable(k)&&!sent(k,localStorage.getItem(k)))out.push(k)}
  for(const id in known)if(!known[id].del&&(id.startsWith('proj~')?lsr(DEADKEY,[]).includes(id.slice(5)):syncable(id)&&localStorage.getItem(id)===null))out.push(id); // deleted here
  for(const p of PROJS)if(p?.id&&!sent('proj~'+p.id,syncLocalValue('proj~'+p.id)))out.push('proj~'+p.id);
  return out;
}
/* Projects whose files are too big to sync: those files are only here. */
const syncTooBig=()=>PROJS.filter(p=>p?.id&&Object.keys(p.files||{}).length&&syncByteSize(JSON.stringify(p))>SYNC_PROJ_BYTES);
/* Send everything now. Gives back what could not be sent. Before the account was read this visit nothing is sent, so an old copy never replaces a newer one. */
async function syncSendAll(ms=12000){
  const end=Date.now()+ms;
  for(let n=0;n<4&&SY.unsub&&navigator.onLine&&Date.now()<end;n++){
    const left=syncUnsent();if(!left.length)break;
    left.forEach(id=>SY.queue.add(id.startsWith('proj~')?PKEY:id));
    await Promise.race([syncPush(),new Promise(r=>setTimeout(r,end-Date.now()))]);
  }
  return syncUnsent();
}
/* Signed out or changed account in another tab: this tab still shows the old account, so it starts again. */
let tabOwner='';
addEventListener('storage',e=>{
  if(e.storageArea!==localStorage||e.key!==SUID||!tabOwner||SY.gone)return;
  if(lsr(SUID,'')!==tabOwner||e.newValue===null){SY.gone=true;location.reload()}
});
const syncSoon=()=>{clearTimeout(SY.timer);SY.timer=setTimeout(syncPush,1200)};
/* apply one remote doc to this device; returns what changed */
function syncApply(id,d){
  if(!d)return false;
  const known=syncKnownNew[id]||(id.startsWith('proj~')?lsr(SYNC_KNOWN,{})[id]:null);
  if(id.startsWith('proj~')){
    const pid=id.slice(5),i=PROJS.findIndex(p=>p.id===pid);
    if(i>=0&&projectRestorePending(pid)){
      if(!d.del&&d.v===JSON.stringify(PROJS[i]))finishProjectRestore(pid);
      else{delete SY.pushed[id];SY.queue.add(PKEY);if(SY.user&&!CDB.on)syncKnow(id,d.del?null:d.v,d.t);return false}
    }
    if(!d.del&&lsr(DEADKEY,[]).includes(pid)){SY.pushed[id]=d.v;SY.queue.add(PKEY);if(SY.user&&!CDB.on)syncKnow(id,d.v,d.t);return false} /* deleted here: push the delete instead */
    if(d.del){
      delete SY.pushed[id];
      syncRecordDeletedProject(pid);
      syncCleanupDeletedProject(pid,{local:false,t:d.t});
      if(SY.user&&!CDB.on)syncKnow(id,null,d.t);
      if(i<0)return false;
      const removed=PROJS.splice(i,1)[0];
      if(!rawSet(PKEY,JSON.stringify(PROJS))){PROJS.splice(i,0,removed);return false}
      return 'proj';
    }else{
      let p;try{p=JSON.parse(d.v)}catch{return false}
      if(!p||p.id!==pid)return false;
      const last=SY.pushed[id];SY.projectDeletes.delete(pid);
      if(i>=0){
        const here=syncLocalValue(id);
        if(here===d.v){SY.pushed[id]=d.v;if(SY.user&&!CDB.on)syncKnow(id,d.v,d.t);return false}
        const when=lsr(SMETA,{})[PKEY]||0,sure=!!known&&!known.del&&when>known.t,old=typeof last==='string'?last:sure&&known.h===syncHash(d.v)?d.v:null;
        const changed=old!==null?here!==old:sure&&syncHash(here)!==known.h; // changed here and not sent yet
        if(changed&&old===d.v){SY.pushed[id]=d.v;SY.queue.add(PKEY);syncSoon();if(SY.user&&!CDB.on)syncKnow(id,d.v,d.t);return false}
        if(changed){let b;try{b=old===null?undefined:JSON.parse(old)}catch{}
          p=syncMix(b,PROJS[i],p,when>d.t);SY.queue.add(PKEY);syncSoon()}
        else if(p.files&&!Object.keys(p.files).length&&syncByteSize(JSON.stringify(PROJS[i]))>400000)p.files=PROJS[i].files||p.files; // too big to send with its files
        const prev=PROJS[i];PROJS[i]=p;
        if(!rawSet(PKEY,JSON.stringify(PROJS))){PROJS[i]=prev;return false}
      }else{
        PROJS.push(p);
        if(!rawSet(PKEY,JSON.stringify(PROJS))){PROJS.pop();return false}
      }
      SY.pushed[id]=d.v;
      if(SY.user&&!CDB.on)syncKnow(id,d.v,d.t);
      return 'proj';
    }
  }
  if(!syncable(id))return false;
  /* Ignore stale timeline/quiz docs for a deleted project so it cannot be resurrected. */
  const projOwner=id.startsWith('amlq-timeline:')?id.slice(14):id.startsWith('amlq-p-')?id.slice(7).split(':')[0]:'';
  if(projOwner&&projOwner!=='aml'&&!d.del&&!projectRestorePending(projOwner)&&(SY.projectDeletes.has(projOwner)||lsr(DEADKEY,[]).includes(projOwner))){
    if(SY.user&&!CDB.on)syncKnow(id,d.v,d.t);
    return false;
  }
  if(id===COINS&&SY.user&&!CDB.on){const r=coinApply(d);if(SY.user&&!CDB.on)syncKnow(id,d.del?null:d.v,d.t);return r}
  const cur=localStorage.getItem(id),v=d.del?null:d.v;
  if(cur===v){SY.pushed[id]=v;syncSent(id,null);if(SY.user&&!CDB.on)syncKnow(id,v,d.t);return false}
  const m=lsr(SMETA,{}),both=syncBoth(id,v,(m[id]||0)>d.t);
  if(both!==null&&both!==v){
    if(both===cur){SY.pushed[id]=v;syncBaseSet(id,v);SY.queue.add(id);syncSoon();if(SY.user&&!CDB.on)syncKnow(id,v,d.t);return false}
    if(!rawSet(id,both))return false;
    SY.pushed[id]=v;syncBaseSet(id,v);SY.queue.add(id);syncSoon();
    if(SY.user&&!CDB.on)syncKnow(id,v,d.t);
    m[id]=Date.now();rawSet(SMETA,JSON.stringify(m));return id;
  }
  if(both===null&&(m[id]||0)>d.t){SY.queue.add(id);if(SY.user&&!CDB.on)syncKnow(id,v,d.t);return false}
  if(!rawSet(id,v))return false;
  SY.pushed[id]=v;syncSent(id,null);if(SY.user&&!CDB.on)syncKnow(id,v,d.t);m[id]=d.t;rawSet(SMETA,JSON.stringify(m));return id;
}
/* reload what the open page holds in memory */
function syncRefresh(ch){
  if(!ch.length)return;
  const has=k=>ch.includes(k);
  dispatchEvent(new CustomEvent('lil-sync',{detail:ch})); // games and tools that keep their data in memory read it again, so an old copy is never saved over the new one
  const projectChanged=has('proj')||has(TK_KEY)||ch.some(key=>key.startsWith('amlq-timeline:')||key.endsWith(':quiz-sets'));
  if(projectChanged&&ovRecoverOrphanProjects()&&!has('proj'))ch.push('proj');
  const inStudy=['quiz','result','review'].includes(VIEW);
  if(has(KEY+':quiz-sets')&&quizSetId&&!currentQuizSet()){
    useQuizSet('');
    if(inStudy)return home();
  }
  if(separateQuiz&&has(bankKey()+':bank')){
    const run=S;
    loadQuizBank();
    if(VIEW==='quiz'||VIEW==='result'){
      if(!run?.ids.every(id=>BY[id]))return home();
      S=run;
    }
    if(VIEW==='review'&&!BY[RV])return home();
  }
  if(has(bankKey()+':p'))P=ls.get(bankKey()+':p',{})||{};
  if(has(quizKey()+':cfg')){const c=ls.get(quizKey()+':cfg',null);if(c&&Array.isArray(c.labs)){c.labs=c.labs.filter(k=>LN[k]);CFG=c}}
  if(has(quizKey()+':s')&&!S?.mode&&!['quiz','music','calc'].includes(VIEW)){const s=ls.get(quizKey()+':s',null);S=Array.isArray(s?.ids)&&s.ids.every(id=>BY[id])?s:null}
  if(has(bankKey()+':gen')){for(let i=B.length-1;i>=0;i--)if(B[i].g){delete BY[B[i].id];B.splice(i,1)}
    ls.get(bankKey()+':gen',[]).filter(usableGenerated).map(fairOptions).forEach(q=>{B.push(q);BY[q.id]=q})}
  if(has(LAP_LINK)){lapAdopt();if(VIEW==='settings')settings()}
  if(has(AIKEY)||Object.values(PROVS).some(v=>has(v.key)||has(v.mkey)))setAI();
  if(has(THEME_KEY)||has(THEME_MODE))applyTheme();
  if(has(CHAT_RETENTION)||ch.some(key=>key.includes(':chat-log:')))expireChatHistory();
  syncDraw(ch);
}
/* Draw the open page again. Waits while you type or the tab is hidden, so nothing you typed is lost. */
let syncWait=null,syncTick=0;
const syncBusy=()=>{const a=document.activeElement;return document.hidden||!!a&&app.contains(a)&&(a.isContentEditable||a.matches('textarea,select,input:not([type=checkbox],[type=radio],[type=button],[type=range],[type=file])'))};
const syncLater=()=>setTimeout(()=>{if(syncWait)syncDraw([])},300);
document.addEventListener('focusout',syncLater);document.addEventListener('visibilitychange',syncLater);
function syncDraw(more){
  const all=new Set([...(syncWait||[]),...more]);
  if(syncBusy()){syncWait=all;clearTimeout(syncTick);if(!document.hidden)syncTick=setTimeout(syncLater,3000);return}
  syncWait=null;
  const ch=[...all],has=k=>all.has(k),y=scrollY,at=VIEW;
  const projectChanged=has('proj')||has(TK_KEY)||ch.some(key=>key.startsWith('amlq-timeline:')||key.endsWith(':quiz-sets'));
  const dayChanged=projectChanged||has(NT_KEY)||has(OV_CLASSES_KEY)||has(OV_OFF_WKS_KEY)||has('amlq-notif-log');
  if((has('amlq-nav-layout')||has(NAV_PARTS)||has('amlq-mobile-nav'))&&!NAV_ED.on){navRender();if(NEW_DESIGN&&areasOn()&&has(NAV_PARTS)&&(AREA_LISTS[VIEW]||VIEW==='start'))VIEW==='start'?startPage():areaPage(VIEW)}
  if(dayChanged){ntRefreshBell();if(NEW_DESIGN)ndNavCount()}
  if(ch.includes(TK_KEY)&&VIEW==='tracker'&&!TK.imp&&!TK.form)trackerPage();
  if(VIEW==='home')home();else if(VIEW==='proj'&&!NPFORM&&!EDP&&!NPT&&!MAN)projects();else if(VIEW==='settings')settings();else if(VIEW==='profile')profile();
  else if(VIEW==='manga'&&!MG.cur&&!MG.reader&&!MG.shelfEdit&&!MODAL&&
    (MG.tab==='library'||MG.tab==='activity')&&ch.some(k=>
      [MG_LIB_KEY,MG_PROG_KEY,'amlq-manga-shelves','amlq-manga-shelfmap'].includes(k)||mgOtherAccountDataKey(k,SY.user?.uid)))mangaPage();
  else if(VIEW==='overview'&&(dayChanged||ch.some(key=>/:(?:test-date|p)$/.test(key))))overviewPage();
  else if(VIEW==='timetable'&&dayChanged&&!TT.form&&!OV.imp)timetablePage();
  else if(VIEW==='note'&&dayChanged)notePage();
  else if(VIEW==='start'&&(dayChanged||has(COINS)))startPage();
  else dispatchEvent(new CustomEvent('lil-sync-draw',{detail:{keys:ch,view:VIEW}}));
  if(VIEW===at&&Math.abs(scrollY-y)>2)scrollTo(0,y);
}
/* The same site open in two tabs: take over what the other tab saved. */
const tabKeys=new Set();let tabTimer=0;
addEventListener('storage',e=>{
  if(e.storageArea!==localStorage||!e.key||e.key===AKEY||!/^amlq-(?!sync)/.test(e.key))return;
  tabKeys.add(e.key);clearTimeout(tabTimer);
  tabTimer=setTimeout(()=>{
    const c=[...tabKeys];tabKeys.clear();
    if(c.includes(PKEY)){PROJS.splice(0,PROJS.length,...lsr(PKEY,[]).filter(p=>p?.id));c.push('proj')}
    syncRefresh(c);
  },400);
});
function syncScheduleStartRetry(user,e){
  if(SY.user!==user||offlineAppSession)return;
  SY.startFails++;
  if(SY.startFails>SYNC_RETRY_MAX)return;
  clearTimeout(SY.retryTimer);
  const delay=syncBackoff(SY.startFails,e);
  SY.retryTimer=setTimeout(()=>{
    SY.retryTimer=null;
    if(SY.user!==user||offlineAppSession||!navigator.onLine)return;
    void syncStart();
  },delay);
}
async function syncStart(){
  const user=SY.user;
  if(!user)return;
  clearTimeout(SY.retryTimer);SY.retryTimer=null;
  const F=SY.fs,col=F.collection(SY.db,'users',user.uid,'kv');syncStatus('Syncing…');
  const started=Date.now(),part=syncKnownReady(user.uid);
  let snap,extra=[];
  try{
    [snap,extra]=await Promise.all([F.getDocs(part?F.query(col,F.where('t','>',part.since.t-SYNC_SLACK)):col),Promise.all((part?.stale||[]).map(id=>F.getDoc(sref(id))))]);
  }catch(e){
    if(SY.user===user){syncStatus(syncErrorText(e));syncScheduleStartRetry(user,e)}
    return;
  }
  if(SY.user!==user)return;
  /* Never treat a cached snapshot as authoritative cloud state — wait for a real server read before pushing anything. */
  if(snap.metadata?.fromCache||extra.some(d=>d?.metadata?.fromCache)){
    syncStatus('Waiting for connection to sync…');
    syncScheduleStartRetry(user);
    return;
  }
  SY.startFails=0;SY.synced=true;
  const migrateManga=(remote,changed)=>{
    for(const part of ['library','progress']){
      const key=mgOtherDataKey(user.uid,part);
      if(!syncable(key)||remote[key]||localStorage.getItem(key)!==null)continue;
      const saved=ls.get(mgOtherKey(user.uid,part),null);
      if(saved&&Object.keys(saved).length){ls.set(key,saved);changed.push(key)}
    }
  };
  const remote={},ch=[];snap.forEach(d=>{remote[d.id]=d.data()});extra.forEach(d=>{if(d.exists())remote[d.id]??=d.data();else if(localStorage.getItem(d.id)!==null)SY.queue.add(d.id)});
  if(part)for(const [id,value] of Object.entries(part.pushed)){if(!(id in SY.pushed))SY.pushed[id]=value;if(value===undefined&&!id.startsWith('proj~'))SY.queue.add(id)}
  else{rawSet(SYNC_SINCE,null);syncKnownNew={}}
  for(const id in remote){const r=syncApply(id,remote[id]);if(r)ch.push(r)}
  if(!part)rawSet(SYNC_KNOWN,'{}'); // after the lines above: they need what was known before
  if(part)for(const [id,k] of Object.entries(part.known))remote[id]??={t:k.t,del:!!k.del};
  migrateManga(remote,ch);
  if(ovRecoverOrphanProjects())ch.push('proj');
  const m=lsr(SMETA,{});
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!syncable(k))continue;if(k===PKEY){SY.queue.add(k);continue}const r=remote[k];if(!r||(m[k]||0)>r.t)SY.queue.add(k)}
  SY.queue.add(PKEY);await syncPush();
  if(SY.user!==user)return;
  if(!lsr(AMLK,false)&&!lsr(AMLOFF,false)&&remote['amlq-lab-v1:p']&&!remote['amlq-lab-v1:p'].del){ls.set(AMLK,true);await syncPush()}
  if(lsr(AMLK,false)&&!AMLON){location.reload();return}
  if(ch.includes(AKEY)&&(lsr(AKEY,'aml')!==(PROJ?PROJ.id:'aml'))){location.reload();return}
  syncRefresh(ch);coinsCatchUp(remote);
  if(SY.status==='Syncing…')syncStatus('Synced ✓');
  if(SY.unsub)SY.unsub();
  syncKnownSave();rawSet(SYNC_SINCE,JSON.stringify({uid:user.uid,t:started,full:part?part.since.full:started}));
  SY.unsub=F.onSnapshot(F.query(col,F.where('t','>',started-6e5)),s=>{
    if(SY.user!==user)return;
    const c=[];
    s.docChanges().forEach(x=>{if(x.type==='removed'||x.doc.metadata.hasPendingWrites)return;const d=x.doc.data();if(d.dev===SDEV)return;const r=syncApply(x.doc.id,d);if(r)c.push(r)});
    syncKnownSave();
    if(c.length){syncRefresh(c);syncStatus('Updated from your other device ✓')}
  },e=>{
    if(SY.user!==user)return;
    if(SY.unsub){try{SY.unsub()}catch{}SY.unsub=null}
    syncStatus(syncErrorText(e));
    syncScheduleStartRetry(user,e);
  });
}
