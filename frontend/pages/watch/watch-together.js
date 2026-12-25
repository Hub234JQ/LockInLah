/* Private browser-to-browser playback. Firestore carries pairing data only. */
const WATCH_ROOM_TTL=3*60_000,WATCH_ROOM_HEARTBEAT=60_000,WATCH_BLOCK=32*1024,WATCH_MAX_FILES=1000;
const WATCH_SAVE_MESSAGE_LIMIT=48*1024;
const WATCH_CODE=/^(?:[0-9]{6}|[A-HJ-NP-Z2-9]{6})$/;
const WATCH_LAPTOP_ID='rq-watch-laptop',WATCH_LAST_LAPTOP='rq-watch-last-laptop:';
const WATCH_WAKE_MS=5*60_000;
function watchResumeState(owner,value){
  if(!owner)return null;
  const key='rq-watch-wake:'+owner;
  try{
    if(value===null){localStorage.removeItem(key);return null}
    if(value!==undefined){localStorage.setItem(key,JSON.stringify(value));return value}
    const result=JSON.parse(localStorage.getItem(key)||'null');
    return result?.laptopId&&Date.now()-result.at<WATCH_WAKE_MS?result:null;
  }catch{return null}
}
const watchSavedKey=owner=>'rq-watch-saved:'+owner;
const watchFileKey=({name,size,modified,folder})=>JSON.stringify([name,size,modified,folder]);
const watchMomentsKey=owner=>'rq-watch-moments:'+owner;
function readWatchMoments(owner){
  return new Map(Object.entries(ls.get(watchMomentsKey(owner),{})||{}).filter(([,time])=>Number.isFinite(time)&&time>=0));
}
async function watchMomentId(clip){
  const identity=watchFileKey(watchClipDetails(clip));
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(identity));
  return Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,'0')).join('');
}
const watchRecipeKey=clips=>JSON.stringify(clips);
const watchSavedCloudKey=owner=>watchSavedKey(owner)+':cloud';
const watchSavedPendingKey=owner=>watchSavedKey(owner)+':pending';
let watchSavedSync;
function validWatchSaved(rows){
  return Array.isArray(rows)?rows.filter(row=>row&&Number.isFinite(row.at)&&Math.abs(row.at)<=8640000000000000&&
    Number.isFinite(row.duration)&&row.duration>0&&Array.isArray(row.clips)&&row.clips.length&&
    row.clips.every(clip=>Array.isArray(clip)&&typeof clip[0]==='string'&&Number.isFinite(clip[1])&&clip[1]>=0&&
      Number.isSafeInteger(clip[2])&&clip[2]>0)):[];
}
function watchSavedState(data,legacy=[],changes=[]){
  const rows=new Map(validWatchSaved(data?.rows).map(row=>[watchRecipeKey(row.clips),row]));
  const removed=new Set(Array.isArray(data?.removed)?data.removed:[]);
  for(const row of legacy){
    const key=watchRecipeKey(row.clips);
    if(!rows.has(key)&&!removed.has(key))rows.set(key,row);
  }
  for(const {key,row,copiedTo} of changes){
    if(row){removed.delete(key);rows.set(key,row)}
    else if(copiedTo){
      const current=rows.get(key);
      if(current)rows.set(key,{...current,copiedTo:[...new Set([...(current.copiedTo||[]),...copiedTo])]});
    }else{rows.delete(key);removed.add(key)}
  }
  return {rows:[...rows.values()].sort((a,b)=>b.at-a.at),removed:[...removed]};
}
function readWatchSaved(owner){
  return watchSavedState(ls.get(watchSavedCloudKey(owner),null),
    validWatchSaved(ls.get(watchSavedKey(owner),[])),ls.get(watchSavedPendingKey(owner),[])).rows;
}
function writeWatchSaved(owner,rows,previous=readWatchSaved(owner)){
  const before=new Map(previous.map(row=>[watchRecipeKey(row.clips),row]));
  const next=new Map(rows.map(row=>[watchRecipeKey(row.clips),row]));
  const changes=[];
  for(const [key,row] of next){
    const existing=before.get(key);
    if(!existing)changes.push({id:crypto.randomUUID(),key,row});
    else{
      const copiedTo=(row.copiedTo||[]).filter(device=>!existing.copiedTo?.includes(device));
      if(copiedTo.length)changes.push({id:crypto.randomUUID(),key,copiedTo});
    }
  }
  for(const key of before.keys())if(!next.has(key))changes.push({id:crypto.randomUUID(),key});
  if(!changes.length)return;
  const key=watchSavedPendingKey(owner);
  localStorage.setItem(key,JSON.stringify([...ls.get(key,[]),...changes]));
  watchSavedAccountSync(owner);
}
function stopWatchSavedSync(){
  watchSavedSync?.stop?.();
  watchSavedSync=null;
}
function refreshSyncedWatchSaved(owner){
  if(VIEW==='bonus-quiz'&&SWF_TAB==='folder')awRenderSavedCompilations(owner);
  if(watchLive?.owner===owner)watchLive.refreshSaved?.();
}
function watchSavedCloudData(snapshot){
  try{return JSON.parse(snapshot.data()?.value||'{}')}
  catch{return {}}
}
function flushWatchSaved(sync){
  if(watchSavedSync!==sync||sync.writing)return;
  const {owner,ref}=sync;
  const key=watchSavedPendingKey(owner);
  const queued=ls.get(key,[]);
  const legacy=validWatchSaved(ls.get(watchSavedKey(owner),[]));
  if(!legacy.length&&!queued.length)return;
  sync.writing=true;
  void SY.fs.runTransaction(SY.db,async tx=>{
    const snapshot=await tx.get(ref);
    const next=watchSavedState(watchSavedCloudData(snapshot),legacy,queued);
    tx.set(ref,{value:JSON.stringify(next)});
    return next;
  }).then(next=>{
    if(watchSavedSync!==sync)return;
    ls.set(watchSavedCloudKey(owner),next);
    ls.del(watchSavedKey(owner));
    const sent=new Set(queued.map(change=>change.id));
    ls.set(key,ls.get(key,[]).filter(change=>!sent.has(change.id)));
    sync.failed=false;
  }).catch(()=>{sync.failed=true}).finally(()=>{
    sync.writing=false;
    if(watchSavedSync!==sync)return;
    refreshSyncedWatchSaved(owner);
    if(!sync.failed)flushWatchSaved(sync);
  });
}
function watchSavedAccountSync(owner){
  if(watchSavedSync?.owner===owner){flushWatchSaved(watchSavedSync);return watchSavedSync}
  stopWatchSavedSync();
  if(!owner||SY.user?.uid!==owner||SY.user.isAnonymous||!SY.db||!SY.fs?.onSnapshot||!SY.fs.runTransaction)return;
  const ref=SY.fs.doc(SY.db,'users',owner,'privateSettings','watchCompilations');
  const sync=watchSavedSync={owner,ref,loading:true};
  sync.stop=SY.fs.onSnapshot(ref,{includeMetadataChanges:true},snapshot=>{
    if(watchSavedSync!==sync||snapshot.metadata?.fromCache||snapshot.metadata?.hasPendingWrites)return;
    const next=watchSavedCloudData(snapshot);
    const changed=JSON.stringify(ls.get(watchSavedCloudKey(owner),null))!==JSON.stringify(next);
    ls.set(watchSavedCloudKey(owner),next);
    const loading=sync.loading;
    sync.loading=false;sync.failed=false;
    if(changed||loading)refreshSyncedWatchSaved(owner);
  },()=>{
    if(watchSavedSync!==sync)return;
    sync.loading=false;sync.failed=true;refreshSyncedWatchSaved(owner);
  });
  flushWatchSaved(sync);
  return sync;
}
window.addEventListener('online',()=>{if(watchSavedSync)flushWatchSaved(watchSavedSync)});
function receiveWatchSave(session,request){
  if(!Number.isSafeInteger(request.id)||request.id<1)return;
  const {plan,at}=request;
  let result='invalid';
  if(Number.isSafeInteger(at)&&at>0&&at<=8640000000000000&&Array.isArray(plan)&&plan.length&&plan.length<=session.catalog.length&&
    plan.every(clip=>Array.isArray(clip)&&clip.length===3&&Number.isInteger(clip[0])&&!!session.catalog[clip[0]]&&
      Number.isFinite(clip[1])&&clip[1]>=0&&Number.isSafeInteger(clip[2])&&clip[2]>0)){
    const duration=plan.reduce((total,clip)=>total+clip[2],0);
    if(Number.isSafeInteger(duration)){
      const clips=plan.map(([source,start,length])=>[watchFileKey(session.catalog[source]),start,length]);
      const rows=readWatchSaved(session.owner),key=watchRecipeKey(clips);
      const isNew=!rows.some(row=>watchRecipeKey(row.clips)===key);
      try{
        if(isNew){
          writeWatchSaved(session.owner,[{at,duration,clips},...rows].sort((a,b)=>b.at-a.at));
        }
        result='saved';
      }catch{result='storage'}
    }
  }
  if(session.channel?.readyState==='open')try{session.channel.send(JSON.stringify({savedCompilation:{id:request.id,result}}))}catch{}
  if(result==='saved'&&VIEW==='bonus-quiz'&&SWF_TAB==='folder')awRenderSavedCompilations(session.owner);
}
let watchLive=null;
const WATCH_RELAY_BLOCK=128*1024;
const watchPacketLimit=channel=>channel.relay?WATCH_RELAY_BLOCK:WATCH_BLOCK;
function watchRelayBase64(bytes){
  let str='';
  for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(str);
}
const watchRelayBytes=value=>Uint8Array.from(atob(value),char=>char.charCodeAt(0));
const watchRelayId=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{32,64}$/.test(value);
function watchRelayChannel(config,room,side,key,viewer){
  const controller=new AbortController(),encoder=new TextEncoder(),decoder=new TextDecoder();
  const remote=side==='host'?'phone':'host';
  const associated=(sender,sequence)=>encoder.encode(room+':'+sender+':'+sequence);
  let sent=0,received=0,sending=false;
  const queue=[];
  const channel={relay:true,readyState:'connecting',start:poll,send,close};
  async function exchange(packets,wait){
    const body={action:'exchange',room,side,viewer,seq:sent,ack:received,packets,wait,connected:channel.readyState==='open'};
    for(let attempt=0;;attempt++){
      try{return await awHostedRequest(config,'/live-watch',body,AbortSignal.any([controller.signal,AbortSignal.timeout(16000)]))}
      catch(error){
        if(controller.signal.aborted||attempt>=3||(error.status&&error.status!==429&&error.status<500))throw error;
        await new Promise(resolve=>setTimeout(resolve,300*(attempt+1)));
      }
    }
  }
  async function encode(data,sequence){
    const binary=typeof data!=='string',bytes=binary?new Uint8Array(data):encoder.encode(data);
    const value=new Uint8Array(bytes.length+1);
    value[0]=Number(binary);value.set(bytes,1);
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:associated(side,sequence)},key,value));
    const packet=new Uint8Array(iv.length+cipher.length);
    packet.set(iv);packet.set(cipher,iv.length);
    return watchRelayBase64(packet);
  }
  async function sendQueued(){
    if(sending||!queue.length||controller.signal.aborted)return;
    sending=true;
    try{
      while(queue.length&&!controller.signal.aborted){
        const batch=queue.slice(0,8);
        const packets=await Promise.all(batch.map((data,index)=>encode(data,sent+index)));
        const result=await exchange(packets,false);
        if(result.sent!==sent+batch.length)throw new Error('The relay dropped a packet.');
        sent=result.sent;queue.splice(0,batch.length);
      }
    }catch(error){if(!controller.signal.aborted)close(error)}
    finally{sending=false}
  }
  function send(data){
    if(channel.readyState!=='open'||queue.length>=96)throw new Error('The relay is unavailable.');
    queue.push(data);void sendQueued();
  }
  async function poll(){
    try{
      while(!controller.signal.aborted){
        const result=await exchange([],true);
        if(controller.signal.aborted)return;
        if(result.connected&&channel.readyState==='connecting'){
          channel.readyState='open';channel.onopen?.();
        }
        if(result.first!==received||!Array.isArray(result.packets))throw new Error('The relay dropped a packet.');
        for(const packet of result.packets){
          const bytes=watchRelayBytes(packet);
          const plain=new Uint8Array(await crypto.subtle.decrypt({
            name:'AES-GCM',iv:bytes.subarray(0,12),additionalData:associated(remote,received)
          },key,bytes.subarray(12)));
          if(controller.signal.aborted)return;
          received++;
          channel.onmessage?.({data:plain[0]===1?plain.buffer.slice(1):decoder.decode(plain.subarray(1))});
        }
      }
    }catch(error){if(!controller.signal.aborted)close(error)}
  }
  function close(error){
    if(controller.signal.aborted)return;
    controller.abort();channel.readyState='closed';queue.length=0;
    if(side==='host')void awHostedRequest(config,'/live-watch',{action:'close',room,side},AbortSignal.timeout(5000)).catch(()=>{});
    channel.onclose?.(error);
  }
  return channel;
}
async function watchLivePublishRelay(session){
  if(watchLive!==session||session.failed)return;
  watchLiveResetPeer(session);
  const panel=session.dialog.querySelector('.watch-live-code');
  panel.hidden=true;panel.querySelector('.mic-qr').hidden=true;
  watchLiveStatus(session,'Opening a private relay room…');
  const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0');
  const ref=session.ref=watchRoomRef(session.owner,code);
  const active=()=>watchLive===session&&session.ref===ref;
  let closeRelay;
  try{
    const config=await awHostedConfigReady();
    if(!config)throw new Error('Connect the hosted downloader in Settings to use the Live Watch relay.');
    if(!active())return;
    const created=await awHostedRequest(config,'/live-watch',{action:'create'},AbortSignal.timeout(40000));
    if(!watchRelayId(created.room)||!watchRelayId(created.host)||!watchRelayId(created.phone))throw new Error('This hosted service does not support Live Watch.');
    const hostConfig={endpoint:config.endpoint,token:created.host};
    closeRelay=()=>void awHostedRequest(hostConfig,'/live-watch',{action:'close',room:created.room,side:'host'},AbortSignal.timeout(5000)).catch(()=>{});
    if(!active()){closeRelay();return}
    const bytes=crypto.getRandomValues(new Uint8Array(32));
    const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt']);
    const channel=watchRelayChannel(hostConfig,created.room,'host',key);
    watchLiveAttach(session,channel);
    closeRelay=null;
    await session.fs.runTransaction(SY.db,async tx=>{
      const existing=(await tx.get(ref)).data();
      if(existing?.expires>Date.now())throw new Error('Room code in use. Start Live Watch again.');
      if(!active())throw new Error('Room closed.');
      tx.set(ref,{transport:'relay-v1',relay:{room:created.room,token:created.phone,key:watchRelayBase64(bytes)},
        expires:Date.now()+WATCH_ROOM_TTL,laptopId:session.laptopId,laptopName:session.laptopName});
    });
    if(!active()){session.fs.deleteDoc(ref).catch(()=>{});return}
    session.created=true;
    session.unsub=session.fs.onSnapshot(ref,{includeMetadataChanges:true},snapshot=>{
      const room=snapshot.data();
      if(active()&&!snapshot.metadata?.fromCache&&room?.viewer&&room.left===room.viewer)void watchLivePublishRelay(session);
    });
    session.heartbeat=setInterval(()=>{
      if(active())session.fs.updateDoc(ref,{expires:Date.now()+WATCH_ROOM_TTL}).catch(()=>{});
    },WATCH_ROOM_HEARTBEAT);
    channel.start();
    const link=watchLiveLink(code);
    panel.querySelector('strong').textContent=code;panel.hidden=false;
    panel.querySelector('button').onclick=async()=>{
      try{await navigator.clipboard.writeText(link);watchLiveStatus(session,'Join link copied.')}
      catch{watchLiveStatus(session,'Enter the six-digit code on your phone.')}
    };
    watchLiveStatus(session,'Waiting for your phone. Keep this laptop tab open.');
    try{
      if(!QRLIB)QRLIB=(await import('https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm')).default;
      const svg=await QRLIB.toString(link,{type:'svg',margin:4,errorCorrectionLevel:'M'});
      if(active()&&!session.failed){
        const qr=panel.querySelector('.mic-qr');qr.innerHTML=svg;qr.hidden=false;
      }
    }catch{}
  }catch(error){
    closeRelay?.();
    if(active())watchLiveFail(session,watchLiveQuotaError(error)?WATCH_LIVE_QUOTA_NOTICE:
      error.status===404?'The hosted service has not deployed the Live Watch relay yet.':
      error.message||'Could not open the relay room.');
  }
}
function watchLiveLink(code){
  const url=new URL('./',location.href);
  url.hash='watch-live='+code;
  return url.href;
}
function watchLiveOwner(){
  return SY.user&&!SY.user.isAnonymous&&liveAccess()?SY.user.uid:'';
}
function watchRoomRef(owner,code){return SY.fs.doc(SY.db,'users',owner,'watchRooms',code)}
async function watchLiveCleanRooms(owner){
  const {fs,db}=SY,collection=fs.collection(db,'users',owner,'watchRooms');
  const stale=await fs.getDocs(fs.query(collection,fs.where('expires','<',Date.now()-86400_000),fs.limit(20)));
  if(stale.empty)return;
  const batch=fs.writeBatch(db);
  stale.forEach(room=>batch.delete(room.ref));
  await batch.commit();
}
function watchLiveQuotaError(error){
  return error?.code==='resource-exhausted'||error?.code==='firestore/resource-exhausted';
}
const WATCH_LIVE_QUOTA_NOTICE='Firebase has reached a usage limit for room setup. If the daily quota is exhausted, try again after it resets.';
function watchLiveStatus(session,message){
  if(watchLive!==session)return;
  session.status.textContent=message;
  if(message!==WATCH_LIVE_QUOTA_NOTICE)return;
  const usage=document.createElement('a');
  usage.href=`https://console.firebase.google.com/project/${encodeURIComponent(FIREBASE.projectId)}/firestore/usage`;
  usage.target='_blank';
  usage.rel='noopener noreferrer';
  usage.textContent='Check Firestore usage';
  session.status.append(' ',usage);
}
function watchLiveResetPeer(session){
  clearTimeout(session.timer);clearTimeout(session.disconnectTimer);clearInterval(session.heartbeat);
  const {ref,created,unsub,channel,pc}=session;
  Object.assign(session,{ref:null,created:false,unsub:null,channel:null,pc:null});
  if(session.host){
    session.dialog.classList.remove('watch-live-connected');
    const pill=session.dialog.querySelector('[data-watch-minimized]');
    pill.textContent='Live Watch';
    pill.setAttribute('aria-label','Show Live Watch room');
  }
  session.preparing?.abort();
  session.preparing=null;
  unsub?.();channel?.close();pc?.close();
  if(ref&&session.host&&created)session.fs.deleteDoc(ref).catch(()=>{});
}
function watchLiveClose(session=watchLive,preserve=false){
  if(!session||watchLive!==session)return;
  watchLive=null;
  if(session.dialog.open)session.dialog.close();
  session.dialog.remove();
  if(session.host){
    const launcher=document.getElementById('watch-live-host');
    launcher?.dispatchEvent(new Event('aw-live-state'));
    if(launcher?.getClientRects().length)launcher.focus({preventScroll:true});
  }
  clearTimeout(session.wakeTimer);clearTimeout(session.retryTimer);session.dragSignal?.abort();
  if(!session.host&&!preserve)watchResumeState(session.owner,null);
  if(!session.host&&session.joined&&session.ref)
    session.fs.updateDoc(session.ref,{left:session.viewer}).catch(()=>{});
  session.stopPlayer?.();
  watchLiveResetPeer(session);
  for(const request of session.requests.values()){
    clearTimeout(request.timer);request.reject(new Error('Watch room closed.'));
  }
  session.requests.clear();
}
function watchLiveFail(session,message){
  if(watchLive!==session)return;
  watchLiveStatus(session,message);
  session.failed=true;
  session.stopPlayer?.();
  watchLiveResetPeer(session);
  if(session.host){
    session.dialog.querySelector('[data-watch-minimized]').textContent='Watch ended';
    session.dialog.querySelector('#watch-live-exit').textContent='Close';
  }else{
    const retry=session.dialog.querySelector('[data-watch-find]');
    retry.hidden=false;retry.textContent='Connect to laptop';
    retry.onclick=()=>watchLiveJoin('',true,watchResumeState(session.owner));
  }
  const code=session.dialog.querySelector('.watch-live-code');if(code)code.hidden=true;
  const resume=!session.host&&session.makeResume&&Date.now()-(session.wokeAt||0)<30_000&&watchResumeState(session.owner);
  if(resume&&!document.hidden&&!(resume.reconnections>=2))watchLiveJoin('',true,nextWatchReconnect(resume));
}
const nextWatchReconnect=resume=>({...resume,reconnections:(resume.reconnections||0)+1});
function watchLiveExpand(session){
  const {dialog}=session;
  if(!dialog.classList.contains('watch-live-minimized'))return;
  if(dialog.open)dialog.close();
  for(const prop of ['left','top','right','bottom'])dialog.style[prop]='';
  dialog.classList.remove('watch-live-minimized');dialog.show();
  dialog.querySelector('[data-watch-minimize]').focus({preventScroll:true});
}
function watchLiveDialog(host,resume){
  watchLiveClose(watchLive,!!resume);
  const dialog=document.createElement(host?'dialog':'section');
  dialog.className=host?'tt-link-review watch-live-room':'zone watch-live-inline';
  dialog.setAttribute('aria-labelledby','watch-live-title');
  dialog.innerHTML=`<div class="watch-live-body">
    ${host?'<button type="button" data-watch-minimized aria-label="Show Live Watch room">Live Watch</button>':''}
    <div class="watch-live-heading row"${host?' data-watch-expanded':''}><h3 id="watch-live-title">${host?'Live Watch room':'Connect to laptop'}</h3>
      <div class="row">${host?`<button type="button" class="chip" data-watch-minimize>Minimize</button><button type="button" class="chip" data-watch-tuck>Move to menu</button>`:''}
      <button type="button" class="chip" id="watch-live-exit">${host?'Stop sharing':'Cancel'}</button></div></div>
    ${host?`<p class="mut" data-watch-expanded>On your phone, sign in to the same account. Scan the QR code, enter the code, or tap Connect to laptop.</p>
      <div class="watch-live-code" hidden><strong class="mic-code"></strong><div class="mic-qr" hidden></div>
      <button class="chip" type="button" id="watch-live-copy">Copy join link</button></div>`:
      `<p class="mut" role="status" id="watch-live-status"></p>
      <div class="watch-live-laptops" aria-label="Available laptops" hidden></div>
      <button type="button" class="chip" data-watch-find hidden>Check again</button>
      <button type="button" class="chip" data-watch-code-fallback hidden>Use a room code</button>
      <form id="watch-live-join"><label for="watch-live-input">Room code</label>
      <div class="row"><input id="watch-live-input" required maxlength="6" pattern="[A-Za-z0-9]{6}" inputmode="numeric" autocomplete="off" autocapitalize="characters" placeholder="6-digit code">
      <button type="submit" class="btn">Join</button></div></form>
      <div class="watch-live-player" hidden>
        <div class="compilation-player">
          <video playsinline preload="auto" aria-label="Live Watch video"></video>
          ${awFloatToolsHTML()}
          <div class="compilation-controls" role="group" aria-label="Live Watch playback">
            <div class="compilation-readout"><span data-watch-position></span><span data-watch-time></span></div>
            <div class="watch-timeline"><input type="range" aria-label="Playback position" min="0" max="0" value="0" step="any" disabled><div class="watch-timeline-marks" aria-hidden="true"></div></div>
            <div class="compilation-toolbar"><div class="compilation-group">
              <button type="button" class="compilation-play" data-watch-control="play" aria-label="Play">${MUSIC_IC.play}</button>
              <button type="button" data-watch-control="back" aria-label="Go back 10 seconds">−10s</button>
              <button type="button" data-watch-control="forward" aria-label="Skip forward 10 seconds">+10s</button>
              <button type="button" data-watch-control="next" aria-label="Random next video" title="Random next video">${MUSIC_IC.next}</button>
            </div><div class="compilation-group">
              <button type="button" data-watch-control="mute" aria-label="Mute">${WATCH_IC.volume}</button>
              <button type="button" data-watch-quick-save aria-label="Save compilation" title="Save compilation" hidden>${WATCH_IC.save}</button>
              <button type="button" data-watch-quick-new aria-label="New compilation" title="New compilation" hidden>${ic('plus')}</button>
              <button type="button" data-watch-control="fullscreen" aria-label="Enter fullscreen">${WATCH_IC.fullscreen}</button>
            </div></div>
          </div>
          <div class="watch-live-toast" role="status"></div>
          <div class="watch-live-quick" role="dialog" aria-labelledby="watch-quick-title" hidden><section>
            <div class="row"><h4 id="watch-quick-title">New compilation</h4><button type="button" class="chip" data-watch-quick-close>Close setup</button></div>
          </section></div>
        </div>
        <div class="watch-live-options">
          <div class="watch-live-modes" role="group" aria-label="Playback mode" hidden>
            <button type="button" class="chip" data-watch-mode="full">Full videos</button>
            <button type="button" class="chip" data-watch-mode="compile">Compilation</button>
          </div>
          <details class="watch-live-browser" hidden>
            <summary>Browse videos</summary>
            <input type="search" aria-label="Search shared folders and videos" placeholder="Search folders or videos">
            <div class="watch-live-tree"></div>
          </details>
          <button type="button" class="chip aw-float-button" data-watch-float aria-pressed="false">Floating player</button>
          <div class="row" data-watch-compilation-actions hidden>
            <button type="button" class="btn" data-watch-save>Save compilation</button>
          </div>
          <details class="watch-live-compilation" hidden>
            <summary>New compilation</summary>
            <form>
              <fieldset class="watch-live-lengths" aria-label="Compilation lengths">
                <div class="field"><label for="watch-live-total-length">Total length</label><span class="unit-input">
                  <input id="watch-live-total-length" aria-label="Total length in minutes" name="minutes" type="number" min="0.1" step="any" inputmode="decimal" required><span aria-hidden="true">min</span></span></div>
                <div class="field"><label for="watch-live-clip-length">Clip length</label><span class="unit-input">
                  <input id="watch-live-clip-length" name="clip" type="number" min="1" step="any" inputmode="decimal" required>
                  <select aria-label="Clip length unit" name="unit"><option value="sec">sec</option><option value="min">min</option></select></span></div>
              </fieldset>
              <label class="row" data-watch-index-option hidden><input type="checkbox" name="preferIndexed"> Auto-pick scenes</label>
              <p class="mut" data-watch-estimate></p>
              <button type="submit" class="btn">Create compilation</button>
              <p class="mut" data-watch-build-note role="status"></p>
            </form>
          </details>
          <details class="watch-live-compilation" data-watch-saved hidden>
            <summary>Saved compilations</summary><div class="watch-live-saved"></div>
          </details>
        </div>
      </div>`}
    ${host?'<p class="mut" role="status" id="watch-live-status"></p>':''}
  </div>`;
  const session={dialog,status:dialog.querySelector('#watch-live-status'),host,fs:SY.fs,
    owner:watchLiveOwner(),requests:new Map(),catalog:[],serial:0,resume};
  watchLive=session;
  if(!host&&!resume)watchResumeState(session.owner,null);
  const requestClose=()=>{
    const connected=session.channel?.readyState==='open';
    const leave=()=>{
      watchLiveClose(session);
      if(!host&&VIEW==='bonus-quiz'&&SWF_TAB==='folder')smartWatchPage();
    };
    if(host||!connected)leave();
    else showModal('Leave Live Watch?','Playback will stop. You can connect again while the laptop stays on.','Leave',leave,true,null,'Stay');
  };
  dialog.querySelector('#watch-live-exit').onclick=requestClose;
  dialog.addEventListener('cancel',event=>{event.preventDefault();if(!session.closePlayerLayer?.())requestClose()});
  if(host){
    const minimize=dialog.querySelector('[data-watch-minimize]'),expand=dialog.querySelector('[data-watch-minimized]');
    const tuck=dialog.querySelector('[data-watch-tuck]'),launcher=()=>document.getElementById('menufab');
    const fold=intoMenu=>{
      if(dialog.open)dialog.close();
      dialog.classList.add('watch-live-minimized');
      if(intoMenu){launcher()?.focus({preventScroll:true});return}
      dialog.show();dialog._place?.();expand.focus({preventScroll:true});
    };
    session.minimize=()=>{
      if(dialog.open&&!dialog.classList.contains('watch-live-minimized'))fold(false);
    };
    minimize.onclick=session.minimize;
    tuck.onclick=()=>fold(true);
    if(!launcher())tuck.hidden=true;
    expand.onclick=()=>watchLiveExpand(session);
    session.dragSignal=new AbortController();
    dragMove(dialog,'rq-live-watch-pill',null,false,{
      active:()=>dialog.classList.contains('watch-live-minimized')&&dialog.open,
      signal:session.dragSignal.signal,grab:expand,onDrop:event=>{
        const target=launcher()?.getBoundingClientRect();
        if(target&&target.width&&event.clientX>=target.left&&event.clientX<=target.right&&
          event.clientY>=target.top&&event.clientY<=target.bottom)fold(true);
      }
    });
  }
  if(host){document.body.append(dialog);dialog.show()}
  else{
    if(awLinkPageActive()&&awEpisodePlayer)awParkWatchPlayer();
    SWF_TAB='folder';awFolderTab='choose';
    smartWatchPage();
    dialog.scrollIntoView({block:'nearest'});
  }
  return session;
}
function watchLiveAttach(session,channel){
  if(watchLive!==session)return channel.close();
  session.channel=channel;
  channel.binaryType='arraybuffer';
  channel.onclose=error=>{
    if(watchLive!==session||session.failed||session.channel!==channel)return;
    if(channel.relay){
      if(session.host&&error?.status===410)void watchLivePublishRelay(session);
      else if(!session.host&&error?.status===410&&!document.hidden&&session.laptopId&&session.relayReconnects<2){
        const resume={...session.makeResume?.(),laptopId:session.laptopId,reconnections:session.relayReconnects+1};
        watchLiveJoin('',true,resume,session.requestedCompilation);
      }else watchLiveFail(session,error?.message||'The relay connection ended.');
      return;
    }
    watchLiveFail(session,'Playback ended. Use Connect to laptop to try again.');
  };
  channel.onopen=()=>{
    if(watchLive!==session||session.failed||session.channel!==channel)return;
    clearTimeout(session.timer);
    watchLiveStatus(session,session.host?'Phone connected. Keep this tab open.':'Connected. Loading the video list…');
    if(!session.host&&session.laptopId)ls.set(WATCH_LAST_LAPTOP+session.owner,session.laptopId);
    if(session.host){
      session.dialog.classList.add('watch-live-connected');
      const pill=session.dialog.querySelector('[data-watch-minimized]');
      pill.textContent='Live Watch · Connected';
      pill.setAttribute('aria-label','Show Live Watch room, phone connected');
      if(!session.autoMinimized){
        session.autoMinimized=true;
        session.minimize();
      }
      for(let i=0;i<session.catalog.length;i+=15){
        channel.send(JSON.stringify({catalog:session.catalog.slice(i,i+15)}));
      }
      for(const row of session.sharedSaved||[])channel.send(JSON.stringify({sharedSaved:row}));
      channel.send(JSON.stringify({ready:true,modes:true,saveTransfer:true,sceneIndex:true,settings:session.settings,
        startCompilation:session.startCompilation,chooseOnPhone:channel.relay,plan:session.initialPlan}));
    }
  };
  channel.onmessage=async event=>{
    if(watchLive!==session||session.failed||session.channel!==channel)return;
    if(session.host){
      if(typeof event.data!=='string'||event.data.length>WATCH_SAVE_MESSAGE_LIMIT)return;
      let request;
      try{request=JSON.parse(event.data)}catch{return}
      if(request?.saveCompilation){receiveWatchSave(session,request.saveCompilation);return}
      if(event.data.length>260)return;
      if(request?.compile){await watchLiveBuild(session,request.compile);return}
      if(!request||![request.id,request.file,request.offset,request.length].every(Number.isSafeInteger))return;
      if(session.sending>=12){
        channel.send(JSON.stringify({fileUnavailable:request.id}));return;
      }
      const file=session.files[request.file];
      if(!file||request.offset<0||request.length<1||request.length>watchPacketLimit(channel)||request.offset+request.length>file.size)return;
      session.sending++;
      try{
        const read=source=>source.slice(request.offset,request.offset+request.length).arrayBuffer();
        const bytes=await read(file).catch(async error=>{
          const refreshed=await session.clips[request.file].handle?.getFile();
          if(!refreshed||refreshed.size!==file.size||refreshed.lastModified!==file.lastModified)throw error;
          const recovered=await read(refreshed);
          session.files[request.file]=refreshed;
          return recovered;
        });
        if(watchLive!==session||session.channel!==channel||channel.readyState!=='open')return;
        if(session.sourceUnavailable){
          session.sourceUnavailable=false;watchLiveStatus(session,'Phone connected. Keep this tab open.');
        }
        const packet=new Uint8Array(4+bytes.byteLength);
        new DataView(packet.buffer).setUint32(0,request.id);
        packet.set(new Uint8Array(bytes),4);
        channel.send(packet);
      }catch{
        if(watchLive===session&&session.channel===channel&&channel.readyState==='open'){
          session.sourceUnavailable=true;
          const sourceId=session.clips[request.file].sourceId;
          const entry=bonusFolders?.owner===session.owner&&bonusFolders.entries.find(item=>item.id===sourceId);
          if(entry){entry.offline=true;entry.checkedAt=0;session.unavailableSource=sourceId}
          watchLiveStatus(session,'Video source unavailable. Reconnect and unlock the drive, then retry on your phone.');
          try{channel.send(JSON.stringify({fileUnavailable:request.id}))}catch{}
        }
      }finally{session.sending--}
      return;
    }
    if(typeof event.data==='string'){
      let message;
      try{message=JSON.parse(event.data)}catch{return}
      if(message?.savedCompilation){session.onSavedCompilation?.(message.savedCompilation);return}
      if(message?.sourceBack&&session.sourceUnavailable){
        watchLiveStatus(session,'Drive reconnected. Tap Play to continue.');return;
      }
      if(Number.isSafeInteger(message?.fileUnavailable)){
        const request=session.requests.get(message.fileUnavailable);
        if(request){
          if(request.file===session.activeFile){
            session.sourceUnavailable=true;
            watchLiveStatus(session,'Video source unavailable. Reconnect and unlock the drive on the laptop, then press Play.');
          }
          session.requests.delete(message.fileUnavailable);clearTimeout(request.timer);
          request.reject(new Error('The video source is unavailable.'));
        }
        return;
      }
      const compilation=Array.isArray(message?.compilation),batch=compilation?message.compilation:message?.catalog;
      if(Array.isArray(batch)&&!session.stopPlayer){
        if(session.catalog.length+batch.length>WATCH_MAX_FILES||(session.catalog.length&&session.compilation!==compilation)||
          !batch.every(file=>file&&typeof file.name==='string'&&['video/mp4','video/webm'].includes(file.type)&&
            Number.isSafeInteger(file.size)&&file.size>0&&(!compilation||
              (Number.isFinite(file.start)&&file.start>=0&&Number.isSafeInteger(file.length)&&file.length>0)))){
          watchLiveFail(session,'This Watch room sent an invalid video list. Start a new room.');return;
        }
        session.compilation=compilation;
        session.catalog.push(...batch);
      }
      if(message?.sharedSaved&&!session.stopPlayer&&Array.isArray(message.sharedSaved.plan)){
        (session.sharedSaved??=[]).push(message.sharedSaved);
      }
      if(message?.ready&&session.catalog.length&&!session.stopPlayer)watchLivePlayer(session,message);
      else if(message?.build)session.onBuild?.(message.build);
      return;
    }
    if(!(event.data instanceof ArrayBuffer)||event.data.byteLength<5||event.data.byteLength>watchPacketLimit(channel)+4)return;
    const id=new DataView(event.data).getUint32(0),request=session.requests.get(id);
    if(!request)return;
    session.requests.delete(id);clearTimeout(request.timer);
    if(event.data.byteLength!==request.length+4){request.reject(new Error('Incomplete video chunk.'));return}
    request.resolve(event.data.slice(4));
  };
}
function watchLiveFolders(panel,catalog,onChoose){
  const search=panel.querySelector('input'),tree=panel.querySelector('.watch-live-tree');
  const root={folders:new Map(),videos:[]};
  const order=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
  catalog.forEach((file,index)=>{
    let folder=root;
    for(const name of (typeof file.folder==='string'?file.folder:'').split('/').filter(Boolean).slice(0,30)){
      if(!folder.folders.has(name))folder.folders.set(name,{folders:new Map(),videos:[]});
      folder=folder.folders.get(name);
    }
    folder.videos.push({file,index});
  });
  const render=(node,query)=>{
    const list=document.createDocumentFragment();
    for(const [name,child] of [...node.folders].sort(([a],[b])=>order.compare(a,b))){
      const contents=render(child,query&&name.toLowerCase().includes(query)?'':query);
      if(!contents.childNodes.length)continue;
      const group=document.createElement('details'),summary=document.createElement('summary');
      summary.textContent=name;group.open=!!query;
      group.append(summary,contents);list.append(group);
    }
    for(const {file,index} of node.videos.slice().sort((a,b)=>order.compare(a.file.name,b.file.name))){
      if(query&&!file.name.toLowerCase().includes(query))continue;
      const button=document.createElement('button');
      button.type='button';button.className='chip';button.textContent=file.name;
      button.onclick=()=>onChoose(index);list.append(button);
    }
    return list;
  };
  search.oninput=()=>{
    const list=render(root,search.value.trim().toLowerCase());
    tree.replaceChildren(list.childNodes.length?list:'No matching folders or videos.');
    tree.scrollTop=0;
  };
  panel.addEventListener('toggle',()=>{if(panel.open&&!tree.hasChildNodes())search.oninput()});
}
function watchTimelineMarks(box){
  const container=box.querySelector('.watch-timeline-marks'),nextMark=document.createElement('span');
  nextMark.className='watch-next-mark';
  let previous=null,index=-1;
  return (offsets,total,next)=>{
    if(previous!==offsets){
      previous=offsets;index=-1;container.replaceChildren(nextMark);
      const step=Math.max(1,Math.ceil(offsets.length/72));
      if(total>0)for(let i=1;i<offsets.length;i+=step){
        const mark=document.createElement('span');mark.style.left=offsets[i]/total*100+'%';container.insertBefore(mark,nextMark);
      }
    }
    if(index===next)return;
    index=next;nextMark.hidden=!total||next<=0||next>=offsets.length;
    if(!nextMark.hidden)nextMark.style.left=offsets[next]/total*100+'%';
  };
}
function bindWatchControls(box,video,jump){
  const options=new AbortController(),{signal}=options;
  const controls=box.querySelector('.compilation-controls');
  const mobileLayout=matchMedia('(max-width:600px), (max-width:960px) and (max-height:540px)');
  const inlineMobile=()=>mobileLayout.matches&&!box.matches('.aw-floating,.watch-expanded,:fullscreen');
  let idle,tap,flashTimer,animation,lastTap=null,held=false,touchPinned=false;
  const flash=document.createElement('span');
  flash.className='watch-seek-flash';flash.setAttribute('aria-hidden','true');flash.hidden=true;box.append(flash);
  const animateSeek=side=>{
    clearTimeout(flashTimer);animation?.cancel();
    flash.textContent=side>0?'+10s':'−10s';flash.classList.toggle('forward',side>0);flash.hidden=false;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      animation=flash.animate([{opacity:0,scale:.88},{opacity:1,scale:1,offset:.25},{opacity:0,scale:1.12}],{duration:550});
    flashTimer=setTimeout(()=>{flash.hidden=true},550);
  };
  function visible(show){
    show=show||inlineMobile();
    box.classList.toggle('watch-controls-hidden',!show);controls.inert=!show;
  }
  function scheduleHide(){
    clearTimeout(idle);
    if(!inlineMobile()&&!touchPinned&&!controls.inert&&!video.paused)idle=setTimeout(()=>{
      if(!held&&!controls.querySelector(':focus-visible')&&!video.paused)visible(false);
    },3000);
  }
  const flip=(touch=false)=>{
    touchPinned=touch&&controls.inert;
    visible(controls.inert);scheduleHide();
  };
  video.tabIndex=0;
  video.setAttribute('aria-description','Double-tap either side to skip ten seconds.');
  mobileLayout.addEventListener('change',()=>{visible(true);scheduleHide()},{signal});
  video.addEventListener('focus',()=>{
    if(video.matches(':focus-visible')){visible(true);scheduleHide()}
  },{signal});
  video.addEventListener('keydown',event=>{
    if(event.key==='Enter'){event.preventDefault();flip()}
    else if(controls.inert){visible(true);scheduleHide()}
  },{signal});
  video.addEventListener('pointerup',event=>{
    if(!event.isPrimary||event.button!==0)return;
    const bounds=video.getBoundingClientRect(),side=event.clientX<bounds.left+bounds.width/2?-1:1;
    const now=performance.now();
    if(lastTap&&now-lastTap.time<300){
      clearTimeout(tap);clearTimeout(idle);visible(false);
      if(lastTap.side===side){jump(side*10);animateSeek(side)}
      lastTap=null;return;
    }
    lastTap={side,time:now};
    clearTimeout(tap);tap=setTimeout(()=>{lastTap=null;flip(event.pointerType==='touch')},300);
  },{signal});
  box.addEventListener('pointermove',event=>{if(event.pointerType==='mouse')scheduleHide()},{signal});
  controls.addEventListener('pointerdown',()=>{held=true;scheduleHide()},{signal});
  for(const event of ['pointerup','pointercancel'])window.addEventListener(event,()=>{if(held){held=false;scheduleHide()}},{signal});
  controls.addEventListener('focusout',scheduleHide,{signal});
  for(const event of ['playing','pause','ended','error'])video.addEventListener(event,scheduleHide,{signal});
  const restoreFloat=bindFloatingVideo(box,box.parentElement.querySelector('[data-watch-float]'),signal);
  return {
    restoreFloat,
    show:()=>{visible(true);scheduleHide()},
    stop:()=>{clearTimeout(idle);clearTimeout(tap);clearTimeout(flashTimer);animation?.cancel();flash.remove();options.abort()}
  };
}
function watchLivePlayer(session,room){
  const panel=session.dialog.querySelector('.watch-live-player'),video=panel.querySelector('video');
  const {catalog}=session,box=panel.querySelector('.compilation-player'),seek=box.querySelector('input');
  const paintMarks=watchTimelineMarks(box);
  const modes=panel.querySelector('.watch-live-modes'),browser=panel.querySelector('.watch-live-browser');
  const compOptions=panel.querySelector('.watch-live-compilation'),form=compOptions.querySelector('form');
  const savedPanel=panel.querySelector('[data-watch-saved]'),savedList=savedPanel.querySelector('.watch-live-saved');
  const save=panel.querySelector('[data-watch-save]'),saveRow=save.parentElement;
  const quick=box.querySelector('.watch-live-quick'),quickSave=box.querySelector('[data-watch-quick-save]'),quickNew=box.querySelector('[data-watch-quick-new]');
  const toast=box.querySelector('.watch-live-toast');
  let toastTimer,quickRequest=false;
  const full=catalog.map((_,source)=>({source,start:0,length:0}));
  const fileKeys=catalog.map(watchFileKey);
  const sourceByKey=new Map(fileKeys.map((key,source)=>[key,source]));
  let saved=readWatchSaved(session.owner);
  watchSavedAccountSync(session.owner);
  const validPlan=plan=>Array.isArray(plan)&&plan.length>0&&plan.length<=catalog.length&&plan.every(clip=>
    Array.isArray(clip)&&Number.isInteger(clip[0])&&!!catalog[clip[0]]&&Number.isFinite(clip[1])&&clip[1]>=0&&
    Number.isSafeInteger(clip[2])&&clip[2]>0);
  const restorePlan=row=>row.clips.map(([key,start,length])=>[sourceByKey.get(key),start,length]);
  const sharedSaved=(session.sharedSaved||[]).filter(row=>Number.isFinite(row.at)&&validPlan(row.plan))
    .map(row=>({at:row.at,duration:row.plan.reduce((total,clip)=>total+clip[2],0),
      clips:row.plan.map(([source,start,length])=>[fileKeys[source],start,length])}));
  let plan=validPlan(room.plan)?room.plan:null;
  if(session.compilation)plan=catalog.map((file,source)=>[source,file.start,file.length]);
  let compilation=false,rounds=full,offsets=[],fullIndex=0,compileSerial=0,buildTimer;
  const timeLabel=panel.querySelector('[data-watch-time]'),positionLabel=panel.querySelector('[data-watch-position]');
  const controls=Object.fromEntries([...panel.querySelectorAll('[data-watch-control]')].map(button=>[button.dataset.watchControl,button]));
  const setButton=(button,label,icon)=>{
    if(button.getAttribute('aria-label')===label)return;
    button.setAttribute('aria-label',label);button.title=label;button.innerHTML=icon;
  };
  let total=0,index=-1,offset=0,lastTime=0,ready=false,wantsPlay=false,finished=false,frame=0,preview=null,playRequest=0;
  let remaining=[];
  const position=()=>finished?total:offset+(ready?Math.max(0,video.currentTime-rounds[index].start):0);
  const duration=()=>compilation?total:(ready?video.duration:0);
  const paint=()=>{
    const length=duration(),time=preview??Math.min(position(),length);
    const clock=`${musicTime(time)} / ${musicTime(length)}`;
    if(timeLabel.textContent!==clock){timeLabel.textContent=clock;seek.setAttribute('aria-valuetext',clock)}
    if(Number(seek.max)!==length){seek.max=length;seek.disabled=!length}
    if(preview===null)seek.value=time;
    setButton(controls.play,finished||video.ended?'Replay':wantsPlay?'Pause':'Play',finished||video.ended?WATCH_IC.replay:wantsPlay?MUSIC_IC.pause:MUSIC_IC.play);
    controls.back.disabled=time<=0;controls.forward.disabled=time>=length;
    controls.next.disabled=compilation?index===rounds.length-1:rounds.length<2;
    paintMarks(offsets,total,index+1);
  };
  let resumeTimer,restorePlayback=null;
  const clearRestore=()=>{clearTimeout(resumeTimer);restorePlayback=null};
  const play=()=>{
    const request=++playRequest;
    video.play().catch(error=>{
      if(request!==playRequest)return;
      if(restorePlayback&&error.name!=='NotAllowedError')return;
      wantsPlay=false;paint();
      if(error.name==='NotAllowedError'){
        clearRestore();playerControls.show();watchLiveStatus(session,'Tap Play to continue.');
      }
    });
  };
  const load=(next,start=0)=>{
    const entry=rounds[next];
    box.hidden=false;
    const url=new URL('./watch-stream/'+session.viewer+'/'+entry.source,location.href).href;
    index=next;offset=offsets[next];lastTime=offset+start;ready=false;finished=false;
    session.activeFile=entry.source;session.sourceUnavailable=false;session.streamError=false;
    ++playRequest;video.pause();cancelAnimationFrame(frame);
    remaining=remaining.filter(item=>item!==next);
    if(!compilation){
      fullIndex=next;
      browser.querySelector('summary').textContent='Browse videos · '+catalog[next].name;
    }
    positionLabel.textContent=compilation?`Clip ${next+1} of ${rounds.length}`:`Video ${next+1} of ${rounds.length}`;
    watchLiveStatus(session,'');
    video.onloadedmetadata=()=>{
      if(session.failed||video.currentSrc!==url||!Number.isFinite(video.duration))return;
      ready=true;
      video.currentTime=Math.min(Math.max(0,video.duration-.05),entry.start+start);
      paint();if(wantsPlay)play();
    };
    video.src=url;
    video.load();paint();
  };
  const jump=time=>{
    if(session.failed||!duration())return;
    preview=null;
    const target=Math.max(0,Math.min(duration(),time));
    if(compilation){
      if(target===total){finished=true;wantsPlay=false;++playRequest;video.pause();paint();return}
      const next=offsets.findLastIndex(start=>start<=target);
      finished=false;
      if(next!==index||!ready){load(next,target-offsets[next]);return}
    }
    video.currentTime=rounds[index].start+target-offset;
    paint();
  };
  const advance=()=>{
    if(compilation){
      if(index+1<rounds.length)jump(offsets[index+1]);else jump(total);
    }else if(catalog.length>1){
      if(!remaining.length)remaining=shuffle(catalog.map((_,i)=>i).filter(i=>i!==index));
      load(remaining[0]);
    }
  };
  const update=()=>{
    if(session.failed||!ready||video.seeking||finished)return;
    lastTime=position();
    if(compilation&&wantsPlay&&position()>=offset+rounds[index].length-.025)advance();
    else paint();
  };
  const tick=()=>{update();if(!video.paused)frame=requestAnimationFrame(tick)};
  video.onplaying=()=>{cancelAnimationFrame(frame);tick()};
  video.ontimeupdate=update;
  video.onended=()=>{
    if(wantsPlay&&(compilation||catalog.length>1))advance();
    else{wantsPlay=false;paint()}
  };
  video.onerror=()=>{
    if(restorePlayback&&!session.sourceUnavailable&&video.error?.code!==3)return;
    clearRestore();
    wantsPlay=false;ready=false;paint();
    if(session.failed)return;
    const message=session.sourceUnavailable
      ?'Video source unavailable. Reconnect and unlock the drive on the laptop, then press Play.'
      :session.streamError||video.error?.code===2
        ?'The video stream was interrupted. Press Play to retry.'
        :video.error?.code===3||video.error?.code===4
          ?'Your browser couldn’t decode this file. Try an MP4 with H.264 video and AAC audio, or choose another video.'
          :'This video could not play. Press Play to retry or choose another video.';
    playerControls.show();watchLiveStatus(session,message);
  };
  controls.play.onclick=()=>{
    clearRestore();
    if(finished){wantsPlay=true;load(0);return}
    if(session.sourceUnavailable){wantsPlay=true;load(index,lastTime-offset);return}
    wantsPlay=!wantsPlay;
    if(wantsPlay){if(ready)play();else if(video.error)load(index,lastTime-offset)}
    else{++playRequest;video.pause()}
    paint();
  };
  controls.back.onclick=()=>jump(position()-10);
  controls.forward.onclick=()=>jump(position()+10);
  controls.next.onclick=()=>{clearRestore();wantsPlay=true;advance()};
  watchLiveFolders(browser,catalog,next=>{
    clearRestore();browser.open=false;wantsPlay=true;load(next);
    if(matchMedia('(max-width:960px) and (max-height:540px) and (orientation:landscape)').matches)
      session.dialog.scrollIntoView({block:'start'});
  });
  seek.oninput=()=>{preview=seek.valueAsNumber;paint()};
  seek.onchange=()=>jump(seek.valueAsNumber);
  seek.onpointercancel=()=>{preview=null;paint()};
  const playerControls=bindWatchControls(box,video,amount=>{clearRestore();jump(position()+amount)});
  const isExpanded=()=>document.fullscreenElement===box||box.classList.contains('watch-expanded');
  const paintFullscreen=()=>{
    setButton(controls.fullscreen,isExpanded()?'Exit fullscreen':'Enter fullscreen',isExpanded()?WATCH_IC.exit:WATCH_IC.fullscreen);
    playerControls.show();
  };
  const flashMessage=message=>{
    clearTimeout(toastTimer);toast.textContent=message;
    toastTimer=setTimeout(()=>{toast.textContent=''},3000);
  };
  const closeQuick=()=>{
    if(quick.hidden)return false;
    compOptions.append(form);quick.hidden=true;
    playerControls.show();
    return true;
  };
  quickSave.onclick=()=>save.click();
  quickNew.onclick=()=>{
    quick.querySelector('section').append(form);quick.hidden=false;
    quick.querySelector('[data-watch-quick-close]').focus({preventScroll:true});
  };
  quick.querySelector('[data-watch-quick-close]').onclick=closeQuick;
  session.closePlayerLayer=()=>{
    if(closeQuick())return true;
    if(box.classList.contains('aw-floating')){playerControls.restoreFloat();return true}
    if(!box.classList.contains('watch-expanded'))return false;
    box.classList.remove('watch-expanded');paintFullscreen();return true;
  };
  controls.mute.onclick=()=>{
    video.muted=!video.muted;
    setButton(controls.mute,video.muted?'Unmute':'Mute',video.muted?WATCH_IC.muted:WATCH_IC.volume);
  };
  controls.fullscreen.onclick=async()=>{
    if(box.classList.contains('aw-floating'))playerControls.restoreFloat();
    if(box.classList.contains('watch-expanded')){closeQuick();box.classList.remove('watch-expanded');paintFullscreen();return}
    try{
      if(document.fullscreenElement===box)await document.exitFullscreen();
      else if(document.fullscreenEnabled)await box.requestFullscreen();
      else box.classList.add('watch-expanded');
    }catch{if(document.fullscreenElement!==box)box.classList.add('watch-expanded')}
    paintFullscreen();
  };
  box.onfullscreenchange=()=>{if(!isExpanded())closeQuick();paintFullscreen()};
  const showMode=(compile,playNow=false,chooseFirst=false)=>{
    compilation=compile;wantsPlay=playNow;total=0;preview=null;ready=false;
    rounds=compile?(plan||[]).map(([source,start,length])=>({source,start,length})):full;
    offsets=rounds.map(({length})=>{const start=total;total+=length;return start});
    for(const button of modes.querySelectorAll('button')){
      const active=(button.dataset.watchMode==='compile')===compile;
      button.classList.toggle('on',active);button.setAttribute('aria-pressed',active);
    }
    const empty=!rounds.length;
    browser.hidden=compile;box.hidden=empty||chooseFirst;saveRow.hidden=!compile||empty||!room.modes;
    quickSave.hidden=saveRow.hidden;quickNew.hidden=!room.modes;
    compOptions.hidden=!compile||!room.modes;compOptions.open=compile&&empty;
    savedPanel.hidden=!room.modes||!(saved.length||sharedSaved.length);
    setButton(controls.next,compile?'Next clip':'Random next video',MUSIC_IC.next);
    if(empty||chooseFirst){
      ++playRequest;cancelAnimationFrame(frame);video.onloadedmetadata=null;
      video.pause();video.removeAttribute('src');video.load();
      if(chooseFirst)browser.open=true;
    }else load(compile?0:fullIndex);
  };
  for(const button of modes.querySelectorAll('button'))button.onclick=()=>{
    const compile=button.dataset.watchMode==='compile';
    if(compilation!==compile){clearRestore();showMode(compile)}
  };
  const updateSaved=value=>{
    try{writeWatchSaved(session.owner,value,saved);saved=value;return true}
    catch{watchLiveStatus(session,'Could not save on this phone. Check browser storage.');return false}
  };
  let copyId=0,copyJob=null,requestedCopy=null;
  const attempted=new Set();
  const copyStatus=(message,toast=message)=>{watchLiveStatus(session,message);flashMessage(toast)};
  function syncSavedToLaptop(){
    if(copyJob||!room.saveTransfer||!session.laptopId||watchLive!==session||session.channel?.readyState!=='open')return;
    const explicit=requestedCopy;
    requestedCopy=null;
    const row=explicit||saved.find(entry=>!attempted.has(watchRecipeKey(entry.clips))&&
      !(Array.isArray(entry.copiedTo)&&entry.copiedTo.includes(session.laptopId))&&validPlan(restorePlan(entry)));
    if(!row)return;
    const key=watchRecipeKey(row.clips),id=++copyId,plan=restorePlan(row);
    attempted.add(key);
    const timeout=setTimeout(()=>{
      if(copyJob?.id!==id)return;
      copyJob=null;
      if(explicit)copyStatus('Saved on this phone. Reconnect to retry the laptop copy.','Saved on phone');
      syncSavedToLaptop();
    },6500);
    copyJob={id,key,timeout,explicit};
    try{session.channel.send(JSON.stringify({saveCompilation:{id,at:row.at,plan}}))}
    catch{
      clearTimeout(timeout);copyJob=null;
      if(explicit)copyStatus('Saved on this phone. Reconnect to retry the laptop copy.','Saved on phone');
    }
  }
  session.onSavedCompilation=({id,result})=>{
    if(copyJob?.id!==id)return;
    const {key,timeout,explicit}=copyJob;
    clearTimeout(timeout);copyJob=null;
    if(result==='saved'){
      const previous=saved;
      saved=saved.map(row=>watchRecipeKey(row.clips)===key?{...row,copiedTo:[...new Set([
        ...(Array.isArray(row.copiedTo)?row.copiedTo:[]),session.laptopId])]}:row);
      try{writeWatchSaved(session.owner,saved,previous)}catch{}
      if(explicit)copyStatus('Saved on this phone and your laptop. Open Saved to rewatch.','Saved on phone and laptop');
    }else if(explicit)copyStatus(result==='storage'
      ?'Saved on this phone. The laptop could not write to browser storage.'
      :'Saved on this phone. The laptop could not restore that clip list.','Saved on phone');
    syncSavedToLaptop();
  };
  const drawSaved=()=>{
    savedList.replaceChildren();
    const entries=new Map(sharedSaved.map(row=>[watchRecipeKey(row.clips),{row,shared:true}]));
    for(const row of saved)entries.set(watchRecipeKey(row.clips),{row,shared:false});
    for(const {row,shared} of entries.values()){
      const restored=restorePlan(row),key=watchRecipeKey(row.clips);
      const item=document.createElement('div'),open=document.createElement('button'),remove=document.createElement('button');
      item.className='row';open.type=remove.type='button';open.className=remove.className='chip';
      open.textContent=musicTime(row.duration)+' · '+new Date(row.at).toLocaleString()+(shared?' · Shared':'');
      open.disabled=!validPlan(restored);
      if(open.disabled){const note=document.createElement('small');note.textContent='Source videos missing';item.append(note)}
      open.onclick=()=>{plan=restored;showMode(true,true);savedPanel.open=false};
      remove.textContent='Remove';
      remove.onclick=()=>{if(updateSaved(saved.filter(entry=>watchRecipeKey(entry.clips)!==key)))drawSaved()};
      item.append(open);
      if(!shared)item.append(remove);
      savedList.append(item);
    }
    savedPanel.hidden=!room.modes||!entries.size;
    if(sharedSaved.length&&!savedPanel.dataset.sharedOpened){
      savedPanel.open=true;savedPanel.dataset.sharedOpened='1';
    }
  };
  save.onclick=()=>{
    if(!plan)return;
    const clips=plan.map(([source,start,length])=>[fileKeys[source],start,length]);
    const key=watchRecipeKey(clips),existing=saved.find(row=>watchRecipeKey(row.clips)===key);
    const row=existing||{at:Date.now(),duration:total,clips};
    if(!existing&&!updateSaved([row,...saved])){flashMessage('Could not save the compilation');return}
    drawSaved();savedPanel.open=true;
    if(!room.saveTransfer||!session.laptopId){
      copyStatus('Saved on this phone. Update and reconnect the laptop to copy it.','Saved on phone');return;
    }
    copyStatus('Saved on this phone. Copying to your laptop…','Copying to laptop…');
    if(copyJob?.key===key)copyJob.explicit=row;
    else {requestedCopy=row;syncSavedToLaptop()}
  };
  const {minutes,clip,unit,preferIndexed}=form.elements;
  const settings={...COMPILATION_DEFAULTS,...room.settings};
  form.querySelector('[data-watch-index-option]').hidden=room.sceneIndex!==true;
  preferIndexed.checked=room.sceneIndex===true&&settings.preferIndexed===true;
  const estimate=form.querySelector('[data-watch-estimate]'),buildNote=form.querySelector('[data-watch-build-note]');
  const submit=form.querySelector('button'),lengths=form.querySelector('fieldset');
  const readLengths=()=>({duration:Math.round(minutes.valueAsNumber*60),
    clipSeconds:Math.round(clip.valueAsNumber*(unit.value==='min'?60:1))});
  const updateEstimate=()=>{
    const {duration,clipSeconds}=readLengths(),count=Math.ceil(duration/clipSeconds);
    estimate.textContent=Number.isSafeInteger(count)&&duration>=6&&clipSeconds>=1
      ?`${count} ${count===1?'clip':'clips'} · ${catalog.length} ${catalog.length===1?'video':'videos'} available`:'';
  };
  minutes.value=String(settings.duration/60);
  const fillClip=seconds=>{
    clip.min=unit.value==='min'?'0.01':'1';
    clip.value=clipUnitValue(seconds,unit.value);
  };
  unit.value=ls.get(CLIP_UNIT_KEY,'sec')==='min'?'min':'sec';
  let previousUnit=unit.value;
  fillClip(settings.clipSeconds);
  updateEstimate();
  form.oninput=event=>{
    if(event.target===unit)return;
    buildNote.textContent='';updateEstimate();
  };
  unit.onchange=()=>{
    const seconds=clip.valueAsNumber*(previousUnit==='min'?60:1);
    previousUnit=unit.value;
    if(Number.isFinite(seconds))fillClip(seconds);else clip.min=unit.value==='min'?'0.01':'1';
    ls.set(CLIP_UNIT_KEY,unit.value);
    buildNote.textContent='';updateEstimate();
  };
  session.onBuild=reply=>{
    if(reply.id!==compileSerial||!submit.disabled)return;
    clearTimeout(buildTimer);submit.disabled=lengths.disabled=preferIndexed.disabled=false;
    submit.textContent='Create compilation';buildNote.textContent='';
    if(!validPlan(reply.plan)){
      if(!quick.hidden)buildNote.textContent=reply.error||'Could not create the compilation.';
      else if(quickRequest)flashMessage(reply.error||'Could not create the compilation.');
      else if(compilation){compOptions.open=true;buildNote.textContent=reply.error||'Could not create the compilation.'}
      else watchLiveStatus(session,reply.error||'Could not create the compilation.');
      return;
    }
    plan=reply.plan;
    if(compilation||quickRequest){closeQuick();showMode(true,true);compOptions.open=false}
    else watchLiveStatus(session,'Compilation ready. Open the Compilation tab to play.');
  };
  form.onsubmit=event=>{
    event.preventDefault();
    const {duration,clipSeconds}=readLengths();
    if(!Number.isSafeInteger(duration)||duration<6||!Number.isSafeInteger(clipSeconds)||clipSeconds<1||
      Math.ceil(duration/clipSeconds)>catalog.length){
      buildNote.textContent='Choose a shorter total length or longer clips.';return;
    }
    const id=++compileSerial;
    quickRequest=!quick.hidden;
    try{session.channel.send(JSON.stringify({compile:{id,duration,clipSeconds,preferIndexed:preferIndexed.checked,preferMarked:false}}))}
    catch{buildNote.textContent='The connection ended. Start a new Watch room to reconnect.';return}
    submit.disabled=lengths.disabled=preferIndexed.disabled=true;
    submit.textContent='Creating…';buildNote.textContent='The laptop is preparing your clips.';
    buildTimer=setTimeout(()=>session.onBuild({id,error:'Creation took too long. Try again or choose a shorter compilation.'}),90_000);
  };
  session.stopPlayer=()=>{
    clearTimeout(copyJob?.timeout);
    clearTimeout(buildTimer);clearTimeout(toastTimer);clearRestore();++playRequest;cancelAnimationFrame(frame);panel.inert=true;playerControls.stop();
    video.pause();video.removeAttribute('src');video.load();
  };
  modes.hidden=!room.modes;
  session.dialog.querySelector('#watch-live-title').textContent='Live Watch';
  session.dialog.querySelector('#watch-live-exit').textContent='Disconnect';
  session.dialog.querySelector('[data-watch-find]').hidden=true;
  session.dialog.querySelector('#watch-live-join').hidden=true;panel.hidden=false;
  session.dialog.querySelector('.watch-live-laptops').hidden=true;
  session.dialog.querySelector('[data-watch-code-fallback]').hidden=true;
  watchLiveStatus(session,'');
  session.refreshSaved=()=>{if(watchLive===session){saved=readWatchSaved(session.owner);drawSaved()}};
  drawSaved();
  syncSavedToLaptop();
  const requested=session.requestedCompilation;
  if(requested){
    const restored=restorePlan(requested);
    if(validPlan(restored)){plan=restored;showMode(true,true)}
    else{
      showMode(false);
      watchLiveStatus(session,'This laptop is not sharing all the original videos for that compilation.');
    }
  }else{
    const compile=!!(session.compilation||room.startCompilation||plan);
    showMode(compile,false,!compile&&room.chooseOnPhone===true);
  }
  let recovered=null;
  if(session.resume){
    const {clips,file,time,playing}=session.resume;
    const restored=clips?.map(([key,start,length])=>[fileKeys.indexOf(key),start,length]);
    if(validPlan(restored)){
      plan=restored;showMode(true,playing);jump(time);recovered=session.resume;
    }else{
      const source=fileKeys.indexOf(file);
      if(source!==-1){showMode(false,playing);load(source,time);recovered=session.resume}
    }
    const resume=session.resume;
    session.resume=null;
    if(resume.playing)watchResumeState(session.owner,resume);
  }
  session.makeResume=()=>index>=0&&session.laptopId&&rounds[index]?{
    laptopId:session.laptopId,at:Date.now(),time:ready?position():lastTime,playing:wantsPlay,
    file:compilation?'':fileKeys[rounds[index].source],
    clips:compilation?plan.map(([source,start,length])=>[fileKeys[source],start,length]):null
  }:null;
  session.pauseForScreen=()=>{clearRestore();++playRequest;video.pause()};
  session.resumePlayback=resume=>{
    if(!resume.playing||finished)return;
    clearRestore();restorePlayback=resume;wantsPlay=true;paint();
    const check=retry=>{
      resumeTimer=setTimeout(()=>{
        if(watchLive!==session||document.hidden||restorePlayback!==resume)return;
        if(position()>resume.time+.04&&!video.paused){clearRestore();return}
        if(retry){
          load(index,Math.max(0,resume.time-offset));
          watchLiveStatus(session,'Restoring playback…');check(false);
        }else if(!(resume.reconnections>=2))watchLiveJoin('',true,nextWatchReconnect(resume));
        else {
          clearRestore();wantsPlay=false;paint();playerControls.show();
          if(video.error)video.onerror();
          else watchLiveStatus(session,'Playback is still waiting for the laptop. Tap Play to retry.');
        }
      },retry?3200:5500);
    };
    if(video.error)load(index,Math.max(0,resume.time-offset));else if(ready)play();
    check(true);
  };
  if(recovered?.playing)session.resumePlayback(recovered);
}
function watchLiveChunk(session,file,offset,length){
  return new Promise((resolve,reject)=>{
    if(watchLive!==session||session.channel?.readyState!=='open'||session.requests.size>=12){
      reject(new Error('Watch room unavailable.'));return;
    }
    const id=session.serial++>>>0,timer=setTimeout(()=>{
      session.requests.delete(id);reject(new Error('Video request timed out.'));
    },12000);
    session.requests.set(id,{resolve,reject,timer,length,file});
    try{session.channel.send(JSON.stringify({id,file,offset,length}))}
    catch(error){session.requests.delete(id);clearTimeout(timer);reject(error)}
  });
}
async function watchLiveRead(session,file,offset,length){
  if(!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(length)||length<1||length>4*WATCH_BLOCK)
    throw new Error('Invalid video range.');
  if(session.channel?.relay||length<=WATCH_BLOCK)return watchLiveChunk(session,file,offset,length);
  const reads=[];
  for(let i=0;i<length;i+=WATCH_BLOCK)reads.push(watchLiveChunk(session,file,offset+i,Math.min(WATCH_BLOCK,length-i)));
  const blocks=await Promise.all(reads),result=new Uint8Array(length);
  blocks.forEach((block,i)=>result.set(new Uint8Array(block),i*WATCH_BLOCK));
  return result.buffer;
}
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',event=>{
  const session=watchLive,port=event.ports[0],data=event.data;
  if(!port||data?.type!=='watch-live-file')return;
  const file=session&&!session.host&&session.viewer===data.viewer&&session.channel?.readyState==='open'&&session.catalog[data.file];
  if(!file){port.postMessage({error:true});port.close();return}
  let cancelled=false;
  port.onmessage=async item=>{
    if(item.data?.cancel){cancelled=true;port.close();return}
    try{
      const {offset,length}=item.data;
      const read=()=>cancelled?null:watchLiveRead(session,data.file,offset,length);
      const pending=(session.rangeQueue||Promise.resolve()).then(read);
      session.rangeQueue=pending.catch(()=>{});
      const bytes=await pending;
      if(!cancelled)port.postMessage({bytes},[bytes]);
    }catch{
      if(!cancelled){
        if(session.activeFile===data.file)session.streamError=true;
        port.postMessage({error:true});port.close();
      }
    }
  };
  port.postMessage({type:file.type,size:file.size,maxRead:4*WATCH_BLOCK});
});
// An updated phone can still join a direct room opened before the rollout.
function watchLiveWatchDirectRoom(session,peer){
  let task=Promise.resolve();
  const active=()=>watchLive===session&&!session.failed&&session.pc===peer.pc;
  session.unsub=session.fs.onSnapshot(session.ref,{includeMetadataChanges:true},snapshot=>{
    task=task.then(async()=>{
      if(!active()||snapshot.metadata?.fromCache)return;
      const room=snapshot.data();
      if(room){await peer.addRemote(room.hostIce||[]);return}
      if(session.joined&&!session.makeResume&&session.laptopId&&!document.hidden&&(session.resume?.reconnections||0)<2){
        const reconnect=nextWatchReconnect({...session.resume,laptopId:session.laptopId});
        watchLiveJoin('',true,reconnect,session.requestedCompilation);
      }else watchLiveFail(session,'This Watch room has ended.');
    }).catch(()=>{if(active())watchLiveFail(session,'The devices could not exchange connection details. Try a new room.')});
  },()=>{if(active())watchLiveFail(session,'Lost access to the Watch room. Sign in again and try a new room.')});
}
function watchLivePlan(session,rounds){
  const sources=new Map(session.clips.map(({file},index)=>[file,index]));
  return rounds.map(clip=>[sources.get(clip.file),clip.clipStart,clip.clipLength]);
}
function watchClipDetails({file,watchFolder}){
  return {name:file.name.slice(0,240),size:file.size,type:/\.webm$/i.test(file.name)?'video/webm':'video/mp4',
    modified:file.lastModified,folder:(watchFolder||'').slice(0,300)};
}
async function watchLiveBuild(session,{id,duration,clipSeconds,preferMarked,preferIndexed}){
  if(!Number.isSafeInteger(id))return;
  const channel=session.channel;
  const send=result=>{
    if(watchLive===session&&session.channel===channel&&channel.readyState==='open')
      channel.send(JSON.stringify({build:{id,...result}}));
  };
  if(session.preparing){send({error:'The laptop is still creating the previous compilation. Try again shortly.'});return}
  const request=session.preparing=new AbortController();
  try{
    if(!Number.isSafeInteger(duration)||duration<6||!Number.isSafeInteger(clipSeconds)||clipSeconds<1||
      Math.ceil(duration/clipSeconds)>session.clips.length)throw new Error('Choose a shorter compilation, or increase the clip length.');
    const settings={...session.settings,duration,clipSeconds,
      preferMarked:typeof preferMarked==='boolean'?preferMarked:session.settings.preferMarked,
      preferIndexed:typeof preferIndexed==='boolean'?preferIndexed:session.settings.preferIndexed};
    const rounds=await buildBonusRounds(session.clips,request.signal,settings,session.owner);
    if(!request.signal.aborted)send({plan:watchLivePlan(session,rounds)});
  }catch(error){
    if(!request.signal.aborted)send({error:error.message?.startsWith('The available video length changed')?
      'There is not enough usable footage. Try a shorter total length or longer clips.':error.message||'Could not create a compilation.'});
  }finally{if(session.preparing===request)session.preparing=null}
}
async function watchLiveHost(clips,{settings=null,rounds=[],startCompilation=false,savedRows=[]}={}){
  if(watchLive?.host&&!watchLive.failed){
    watchLiveExpand(watchLive);return;
  }
  const session=watchLiveDialog(true);
  const supported=clips.filter(({file})=>file?.size&&bonusVideoName(file.name));
  if(!session.owner||!bonusQuizOwner()||!supported.length){
    watchLiveFail(session,'Sign in and link MP4 or WebM videos on this laptop.');return;
  }
  session.settings={...COMPILATION_DEFAULTS,...ls.get(COMPILATION_SETTINGS_KEY,{}),...settings};
  session.startCompilation=startCompilation;
  session.clips=uniqueBonusVideos(rounds.concat(supported)).slice(0,WATCH_MAX_FILES);
  session.files=session.clips.map(clip=>clip.file);session.sending=0;
  session.catalog=session.clips.map(watchClipDetails);
  const sourceByKey=new Map(session.catalog.map((file,index)=>[watchFileKey(file),index]));
  session.sharedSaved=savedRows.flatMap(row=>{
    const plan=row.clips.map(([key,start,length])=>[sourceByKey.get(key),start,length]);
    return plan.length<=session.catalog.length&&plan.every(([source])=>source!==undefined)?[{at:row.at,plan}]:[];
  });
  if(savedRows.length&&!session.sharedSaved.length){
    watchLiveStatus(session,'The source videos for these compilations are missing. Reconnect the original folder and try again.');return;
  }
  if(rounds.length&&rounds.length<=WATCH_MAX_FILES)session.initialPlan=watchLivePlan(session,rounds);
  session.laptopId=ls.get(WATCH_LAPTOP_ID,null)||crypto.randomUUID();
  ls.set(WATCH_LAPTOP_ID,session.laptopId);
  const platform=navigator.userAgentData?.platform||navigator.platform;
  session.laptopName=/mac/i.test(platform)?'Mac':/win/i.test(platform)?'Windows laptop':
    /chrome os/i.test(platform)?'Chromebook':'Laptop';
  await watchLivePublishRelay(session);
  const cleanupKey='rq-watch-room-cleanup:'+session.owner;
  if(watchLive===session&&session.created&&Date.now()-ls.get(cleanupKey,0)>86400_000){
    ls.set(cleanupKey,Date.now());
    watchLiveCleanRooms(session.owner).catch(()=>{});
  }
}
async function watchLiveWorkerReady(){
  if(!('serviceWorker' in navigator))return false;
  const worker=navigator.serviceWorker;
  if(!worker.controller)await new Promise(resolve=>{
    const done=()=>{clearTimeout(timer);worker.removeEventListener('controllerchange',done);resolve()};
    const timer=setTimeout(done,5000);
    worker.addEventListener('controllerchange',done,{once:true});
    if(worker.controller)done();
  });
  const controller=worker.controller;
  if(!controller)return false;
  return new Promise(resolve=>{
    const port=new MessageChannel();
    const finish=ok=>{clearTimeout(timer);port.port1.close();resolve(ok)};
    const timer=setTimeout(()=>finish(false),1500);
    port.port1.onmessage=()=>finish(true);
    controller.postMessage({type:'watch-live-ready'},[port.port2]);
  });
}
function watchLiveJoin(code='',discover=false,resume=null,compilation=null){
  if(watchLive?.host&&!watchLive.failed){
    watchLiveExpand(watchLive);
    return;
  }
  if(!bonusQuizOwner())return;
  const session=watchLiveDialog(false,resume),form=session.dialog.querySelector('form'),input=form.querySelector('input'),submit=form.querySelector('button');
  session.requestedCompilation=compilation;
  session.relayReconnects=resume?.reconnections||0;
  const laptops=session.dialog.querySelector('.watch-live-laptops');
  const fallback=session.dialog.querySelector('[data-watch-code-fallback]');
  input.value=code;
  watchLiveStatus(session,compilation?'On your laptop, open Folder → Saved compilations and select Share saved compilations.':'Use the same LockInLah account as the laptop.');
  const join=async value=>{
    if(watchLive!==session||submit.disabled)return;
    if(!WATCH_CODE.test(value)){watchLiveStatus(session,'Enter the room code from the laptop.');return}
    if(!session.owner){watchLiveStatus(session,'Sign in to the same account on both devices.');return}
    submit.disabled=true;
    try{
      if(!await watchLiveWorkerReady()){
        watchLiveStatus(session,'Reopen LockInLah so the Watch player can update, then try again.');
        submit.disabled=false;return;
      }
      if(watchLive!==session)return;
      const ref=session.ref=watchRoomRef(session.owner,value);
      const room=(await session.fs.getDocFromServer(ref)).data();
      if(watchLive!==session)return;
      if((!room?.offer&&room?.transport!=='relay-v1')||room.expires<=Date.now()||room.viewer){
        watchLiveStatus(session,'This laptop is unavailable or already in use. Try connecting again.');
        if(discover)session.dialog.querySelector('[data-watch-find]').hidden=false;
        submit.disabled=false;return;
      }
      session.laptopId=room.laptopId;
      const viewer=session.viewer=crypto.randomUUID().replaceAll('-','');
      if(room.transport==='relay-v1'){
        const config=await awHostedConfigReady();
        if(!config)throw new Error('The hosted connection is missing on this phone. Check Settings.');
        if(!watchRelayId(room.relay?.room)||!watchRelayId(room.relay?.token)||
           !/^[A-Za-z0-9+/]{43}=$/.test(room.relay?.key||''))throw new Error('This relay room is invalid.');
        const key=await crypto.subtle.importKey('raw',watchRelayBytes(room.relay.key),'AES-GCM',false,['encrypt','decrypt']);
        if(watchLive!==session)return;
        await session.fs.runTransaction(SY.db,async tx=>{
          const next=(await tx.get(ref)).data();
          if(watchLive!==session||next?.relay?.room!==room.relay.room||next.expires<=Date.now()||next.viewer)
            throw new Error('This room is no longer available.');
          tx.update(ref,{viewer});
        });
        if(watchLive!==session){
          session.fs.updateDoc(ref,{left:viewer}).catch(()=>{});
          return;
        }
        session.joined=true;
        const channel=watchRelayChannel({endpoint:config.endpoint,token:room.relay.token},
          room.relay.room,'phone',key,viewer);
        watchLiveAttach(session,channel);
        watchLiveStatus(session,'Connecting through the relay…');
        channel.start();
        return;
      }
      if(!window.RTCPeerConnection)throw new Error('This older room needs a browser with WebRTC.');
      const peer=kmPeer(ref,'phone',session),pc=peer.pc;
      pc.ondatachannel=event=>watchLiveAttach(session,event.channel);
      await pc.setRemoteDescription(room.offer);
      await pc.setLocalDescription(await pc.createAnswer());
      if(watchLive!==session)return;
      await session.fs.runTransaction(SY.db,async tx=>{
        const next=(await tx.get(ref)).data();
        if(watchLive!==session||!next?.offer||next.expires<=Date.now()||next.viewer)throw new Error('Room closed.');
        tx.update(ref,{viewer,answer:pc.localDescription.toJSON()});
      });
      if(watchLive!==session)return;
      session.joined=true;
      peer.publish();watchLiveWatchDirectRoom(session,peer);
      if(session.channel?.readyState!=='open'){
        session.timer=setTimeout(()=>watchLiveFail(session,'The devices could not connect directly. Connect both devices to the same Wi-Fi and try again.'),25000);
        watchLiveStatus(session,'Connecting to your laptop…');
      }
    }catch(error){watchLiveFail(session,watchLiveQuotaError(error)?WATCH_LIVE_QUOTA_NOTICE:error.message||'Could not join the room.')}
  };
  form.onsubmit=event=>{event.preventDefault();void join(input.value.trim().toUpperCase())};
  if(discover){
    fallback.hidden=false;form.hidden=true;
    fallback.onclick=()=>{fallback.hidden=true;form.hidden=false;input.focus()};
    const retry=session.dialog.querySelector('[data-watch-find]');
    retry.onclick=()=>void watchLiveFindLaptops(session,laptops,join,retry);
    void watchLiveFindLaptops(session,laptops,join,retry);
  }else if(code)void join(code);
}
async function watchLiveFindLaptops(session,list,join,retry,attempt=0){
  if(!session.owner){watchLiveStatus(session,'Sign in to the same LockInLah account as the laptop.');return}
  retry.hidden=true;list.hidden=true;list.replaceChildren();
  watchLiveStatus(session,session.resume?'Reconnecting to your laptop…':'Looking for your laptop…');
  const {fs}=session;
  const retryResume=()=>{
    if(!session.resume||attempt>=7||watchLive!==session)return false;
    session.retryTimer=setTimeout(()=>{
      if(watchLive===session&&!session.joined)void watchLiveFindLaptops(session,list,join,retry,attempt+1);
    },2500);
    return true;
  };
  try{
    const rooms=fs.collection(SY.db,'users',session.owner,'watchRooms');
    const q=fs.query(rooms,fs.where('expires','>',Date.now()),fs.orderBy('expires','desc'),fs.limit(30));
    const snapshot=await fs.getDocsFromServer(q);
    if(watchLive!==session||session.joined||!session.dialog.querySelector('#watch-live-input').closest('form').hidden)return;
    const last=ls.get(WATCH_LAST_LAPTOP+session.owner,null);
    const unique=new Map();
    for(const doc of snapshot.docs){
      const {laptopId,laptopName,viewer,offer,transport}=doc.data();
      if(typeof laptopId!=='string'||!laptopId||viewer||(!offer&&transport!=='relay-v1')||!WATCH_CODE.test(doc.id)||unique.has(laptopId))continue;
      unique.set(laptopId,{id:laptopId,code:doc.id,name:typeof laptopName==='string'?laptopName.slice(0,60):'Laptop'});
    }
    const available=[...unique.values()];
    if(session.resume){
      const laptop=unique.get(session.resume.laptopId);
      if(laptop){void join(laptop.code);return}
      if(retryResume())return;
      retry.hidden=false;
      watchLiveStatus(session,'Your laptop is still unavailable. Keep it awake with Live Watch open, then check again.');return;
    }
    if(available.length===1){void join(available[0].code);return}
    if(!available.length){
      retry.hidden=false;
      watchLiveStatus(session,'No laptop available. Keep LockInLah open on your awake laptop with Live Watch started.');return;
    }
    available.sort((a,b)=>Number(b.id===last)-Number(a.id===last)||a.name.localeCompare(b.name));
    list.hidden=false;
    for(const laptop of available){
      const button=document.createElement('button');button.type='button';button.className='chip';
      const label=available.some(other=>other!==laptop&&other.name===laptop.name)?`${laptop.name} · ${laptop.id.slice(-4)}`:laptop.name;
      button.textContent=label+(laptop.id===last?' · Last used':'');
      button.onclick=()=>void join(laptop.code);list.append(button);
    }
    watchLiveStatus(session,'Choose a laptop.');
  }catch(error){
    if(watchLiveQuotaError(error)){retry.hidden=false;watchLiveStatus(session,WATCH_LIVE_QUOTA_NOTICE);return}
    if(retryResume())return;
    retry.hidden=false;
    watchLiveStatus(session,'Could not check for laptops. Check your internet connection and try again.');
  }
}
function watchLiveForeground(){
  const session=watchLive;
  if(document.hidden||!session||session.host||!session.screenOff)return;
  session.screenOff=false;session.wokeAt=Date.now();clearTimeout(session.wakeTimer);
  const resume=watchResumeState(session.owner);
  if(!resume){watchLiveClose(session);return}
  if(session.failed||session.channel?.readyState!=='open'||['disconnected','failed','closed'].includes(session.pc?.connectionState))
    watchLiveJoin('',true,nextWatchReconnect(resume));
  else session.resumePlayback?.(resume);
}
document.addEventListener('visibilitychange',()=>{
  const session=watchLive;
  if(!session||session.host)return;
  if(!document.hidden){watchLiveForeground();return}
  if(session.screenOff)return;
  const resume=session.makeResume?.();
  if(!resume)return;
  session.screenOff=true;
  watchResumeState(session.owner,resume);
  session.pauseForScreen?.();
  clearTimeout(session.wakeTimer);
  session.wakeTimer=setTimeout(()=>{
    if(document.hidden&&watchLive===session)watchLiveClose(session);
  },WATCH_WAKE_MS);
});
window.addEventListener('focus',watchLiveForeground);
window.addEventListener('pageshow',event=>{
  if(!event.persisted||watchLive||!bonusQuizOwner())return;
  const resume=watchResumeState(watchLiveOwner());
  if(resume)watchLiveJoin('',true,nextWatchReconnect(resume));
});
window.addEventListener('pagehide',()=>{
  const session=watchLive;
  const resume=session?.makeResume?.();
  if(resume){
    if(!session.screenOff)watchResumeState(session.owner,resume);
    watchLiveClose(session,true);
  }else watchLiveClose();
});

