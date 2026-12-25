/* ---------- K Sing Phone-as-Microphone Pairing (KM) ---------- */
const KM={code:'',pc:null,unsub:null,ref:null,remoteStream:null,audioEl:null,monitor:false,status:'idle',localStream:null,muted:false,raf:0,attempt:0,meterContext:null,timer:0,relay:null,relayRef:null};
const KM_DUO={...KM};
const KM_REMOTE={...KM};
let kmSelected=0;
const kmSlots=[KM,KM_DUO];
/* The live audio of one phone, or null. Slot 0 is always Player 1 and slot 1 is always Player 2. */
const kmInput=index=>{
  const slot=kmSlots[index],live=slot.status==='connected'&&(!slot.pc||slot.pc.connectionState==='connected');
  return live&&slot.remoteStream?.getAudioTracks().some(track=>track.readyState==='live')?slot.remoteStream:null;
};
const kmInputs=()=>[kmInput(0),kmInput(1)].filter(Boolean);
/* Estimated seconds between singing into a phone and hearing it here. */
const kmLag=index=>Math.min(0.9,kmSlots[index].relay?.delay?.()??0.18);
const kmButtonLabel=()=>{const count=kmInputs().length;return ic('mic')+(count===2?'2 Phone Mics on':count?'Phone Mic on':'Phone Mic')};
const kmButton=()=>`<button type="button" class="chip km-btn${kmInputs().length?' on':''}" data-a="km-pair">${kmButtonLabel()}</button>`;
let kmLastCount=0;
const kmPairURL=(code,player=0)=>LIVE_SITE+'?mic='+encodeURIComponent(code)+(player?'&p='+player:'');
const kmAudioModule=()=>import('./frontend/js/phone-audio-relay.js?v=5');
/* the phone remembers its pairing in this tab only, so a refresh can join again without a new code */
const KM_BACK='lil-mic-back';
const kmBack=code=>{try{const b=JSON.parse(sessionStorage.getItem(KM_BACK)||'null');return b?.code===code&&Date.now()-b.at<2*3600000?b.config:null}catch{return null}};
const kmForget=()=>{try{sessionStorage.removeItem(KM_BACK)}catch{}};
/* opening K Sing wakes the Phone Mic service, so the window is ready sooner. Once in 4 minutes at most, and only if this account uses one. */
async function kmWake(){
  try{if(!SY.user||SY.user.isAnonymous||!liveAccess())return;const config=await kmRelayConfig();if(config)await (await kmAudioModule()).wakePhoneAudio(config)}catch{}
}
const kmSettingsKey=owner=>'lil-phone-audio:'+owner;
async function kmRelayConfig(){
  const owner=SY.user?.uid;
  if(!owner)return null;
  const key=kmSettingsKey(owner);
  const saved=ls.get(key,null);
  if(saved)return saved;
  // Seed this browser once from the owner's existing hosted connection.
  const current=await awHostedConfigReady();
  if(SY.user?.uid!==owner)return null;
  const selected=ls.get(key,null)||current;
  if(selected)ls.set(key,selected);
  return selected;
}
function kmAudioContext(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return null;
  try{
    const context=new Audio();
    context.resume().catch(()=>{});
    return context;
  }catch{return null}
}
function kmDeleteRoom(ref,relayRef){
  if(!ref)return Promise.resolve();
  if(!relayRef)return SY.fs.deleteDoc(ref).catch(()=>{});
  const batch=SY.fs.writeBatch(SY.db);
  batch.delete(relayRef);batch.delete(ref);
  return batch.commit().catch(()=>{});
}
function kmClose(session=KM){
  session.attempt++;
  clearTimeout(session.timer);
  if(session.raf)cancelAnimationFrame(session.raf);
  session.unsub?.();session.keep?.();session.keep=null;
  const {pc,ref,relay,relayRef}=session;
  session.pc=null;
  pc?.close();
  void relay?.close();
  const audio=session.audioEl;
  if(audio){audio.pause();audio.srcObject=null;audio.remove()}
  session.localStream?.getTracks().forEach(track=>track.stop());
  session.meterContext?.close().catch(()=>{});
  Object.assign(session,{code:'',unsub:null,ref:null,remoteStream:null,audioEl:null,monitor:false,status:'idle',localStream:null,muted:false,raf:0,meterContext:null,timer:0,relay:null,relayRef:null});
  return kmDeleteRoom(ref,relayRef);
}
function kmPeer(ref,side,session=KM){
  const pc=session.pc=new RTCPeerConnection({iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:stun.cloudflare.com:3478']}]});
  const localIce=[],applied=new Set();
  let published=false;
  const publishIce=()=>{
    if(published&&localIce.length&&session.pc===pc){
      SY.fs.updateDoc(ref,{[side+'Ice']:[...localIce]}).catch(()=>{});
    }
  };
  pc.onicecandidate=event=>{
    if(event.candidate&&localIce.length<64){localIce.push(event.candidate.toJSON());publishIce()}
  };
  return {
    pc,
    publish(){published=true;publishIce()},
    async addRemote(candidates){
      if(!pc.remoteDescription)return;
      for(const candidate of candidates){
        const key=JSON.stringify(candidate);
        if(applied.has(key))continue;
        applied.add(key);
        await pc.addIceCandidate(candidate).catch(()=>{});
      }
    }
  };
}
function kmWatch(ref,peer,apply,onError,session=KM){
  let updates=Promise.resolve();
  /* once the sound is flowing the pairing room is not needed: it expires after 14 minutes, and that must not end the mic */
  const linked=()=>/^(connected|disconnected)$/.test(peer.pc.connectionState);
  session.unsub=SY.fs.onSnapshot(ref,snapshot=>{
    updates=updates.then(async()=>{
      if(session.pc!==peer.pc)return;
      if(peer.pc.connectionState==='connected'){if(!snapshot.exists())session.gone=Date.now();return}
      if(!snapshot.exists()){onError('Pairing ended. Start a new pairing.');return}
      await apply(snapshot.data());
    }).catch(()=>{if(session.pc===peer.pc&&!linked())onError('Could not exchange the audio connection. Start a new pairing.')});
  },()=>{if(session.pc===peer.pc&&!linked())onError('Pairing access was lost. Start a new pairing.')});
}
function kmPaintButtons(){
  const count=kmInputs().length;
  for(const button of app.querySelectorAll('[data-a=km-pair]')){
    button.classList.toggle('on',count>0);
    button.innerHTML=kmButtonLabel();
  }
  // A phone that joins during a song opens Pitch Match, so the singer sees it working.
  if(count>kmLastCount&&KK.run?.video&&!KK.run.previewSeconds&&!KK.run.videoVoice){
    const button=app.querySelector('[data-arc="kk-voice"]');
    if(button)void kkToggleVideoVoice(button);
  }
  kmLastCount=count;
}
function kmAttachHostAudio(session,stream){
  session.remoteStream=stream;
  if(session.audioEl)return;
  const audio=session.audioEl=document.createElement('audio');
  audio.srcObject=stream;audio.muted=true;audio.autoplay=true;
  document.body.append(audio);
  audio.play().catch(()=>{});
}
async function kmStartRelayHost(session,ref,room,config,active,pending,fail){
  const audio=await kmAudioModule();
  if(!active())return;
  const hosted=await audio.createPhoneAudio(config);
  let relay, published=false;
  const relayRef=SY.fs.doc(ref,'relayConfig','connection');
  try{
    if(!active())return;
    relay=await audio.receivePhoneAudio(hosted,session.meterContext,state=>{
      if(!active())return;
      if(state==='ended'){fail('Phone Mic ended. Start a new pairing.');return}
      if(state==='connected')kmAttachHostAudio(session,relay.stream);
      pending(state==='connected'?'connected':'The phone is asleep or on another page. It joins again by itself when you open it.');
      kmPaintButtons();
    });
    if(!active())return;
    await SY.fs.runTransaction(SY.db,async tx=>{
      if((await tx.get(ref)).exists())throw new Error('Pairing code already in use.');
      if(!active())throw new Error('Pairing cancelled.');
      tx.set(ref,{...room,relay:true});
      tx.set(relayRef,hosted.connection);
    });
    published=true;
    if(!active())return;
    Object.assign(session,{ref,relayRef,relay,code:ref.id});
    pending('waiting');
    void relay.start();
  }finally{
    if(session.relay!==relay||!relay){
      if(relay)void relay.close();
      else void audio.closePhoneAudio(hosted);
      if(published)void kmDeleteRoom(ref,relayRef);
    }
  }
}
async function kmStartHost(session=KM){
  kmClose(session);kmPaintButtons();
  const attempt=session.attempt,active=()=>session.attempt===attempt;
  session.meterContext=kmAudioContext();
  const pending=text=>{if(session.attempt===attempt){session.status=text;kmRenderModal()}};
  pending('Creating a pairing link…');
  const fail=message=>{
    if(!active())return;
    void kmClose(session);
    session.status=message;kmPaintButtons();kmRenderModal();
  };
  try{
    await syncLoad();
    await SY.auth?.authStateReady?.();
    if(session.attempt!==attempt)return;
    if(!SY.user||SY.user.isAnonymous||!liveAccess()){
      fail('Sign in on the host device to use Phone Mic.');return;
    }
    const code=liveCode(),ref=SY.fs.doc(SY.db,'micRooms',code);
    const room={host:SY.user.uid,phone:null,expiresAt:SY.fs.Timestamp.fromMillis(Date.now()+14*60000),hostIce:[],phoneIce:[]};
    const config=session.meterContext?await kmRelayConfig():null;
    if(!active())return;
    if(config){
      session.wakeAt=Date.now();pending('Getting Phone Mic ready…');
      try{
        await kmStartRelayHost(session,ref,room,config,active,pending,fail);
        return;
      }catch(error){
        if(error?.status!==404&&!['phone-audio-unavailable','permission-denied'].includes(error?.code))throw error;
      }
    }
    if(!active())return;
    session.meterContext?.close().catch(()=>{});
    session.meterContext=null;
    if(!window.RTCPeerConnection){fail('Phone Mic is unavailable in this browser.');return;}
    await SY.fs.runTransaction(SY.db,async tx=>{
      if((await tx.get(ref)).exists())throw new Error('Pairing code already in use.');
      tx.set(ref,room);
    });
    if(session.attempt!==attempt){SY.fs.deleteDoc(ref).catch(()=>{});return}
    session.ref=ref;session.code=code;
    const peer=kmPeer(ref,'host',session),pc=peer.pc;
    let stream=null;
    session.timer=setTimeout(()=>fail('Pairing code expired. Start a new pairing.'),14*60000);
    const updateState=()=>{
      if(session.pc!==pc)return;
      if(pc.connectionState==='connected'&&stream){
        clearTimeout(session.timer);kmAttachHostAudio(session,stream);
        pending('connected');kmPaintButtons();
      }else if(pc.connectionState==='disconnected'&&session.status==='connected'){
        clearTimeout(session.timer);
        pending('Connection interrupted. Reconnecting…');kmPaintButtons();
        session.timer=setTimeout(()=>fail('Audio disconnected. Create a new link for this phone.'),Date.now()-(session.gone||0)<30000?1500:60000);
      }else if(pc.connectionState==='failed'){
        fail('Direct audio could not connect. Try a fresh pairing link, or check the hosted connection in Settings.');
      }
    };
    pc.ontrack=event=>{stream=event.streams[0]||new MediaStream([event.track]);updateState()};
    pc.onconnectionstatechange=updateState;
    kmWatch(ref,peer,async data=>{
      if(data.offer&&!pc.remoteDescription){
        pending('Phone found. Connecting audio…');
        clearTimeout(session.timer);
        session.timer=setTimeout(()=>fail('Direct audio timed out. Check the hosted connection in Settings or try a fresh link on the same Wi-Fi.'),25000);
        await pc.setRemoteDescription(data.offer);
        const answer=await pc.createAnswer();
        await pc.setLocalDescription(answer);
        if(session.pc!==pc)return;
        await SY.fs.updateDoc(ref,{answer:{type:pc.localDescription.type,sdp:pc.localDescription.sdp}});
        peer.publish();
      }
      await peer.addRemote(data.phoneIce||[]);
    },fail,session);
    pending('waiting');
  }catch(error){
    fail(error?.code==='permission-denied'?'This site could not create a Phone Mic room. Check sign-in and the Firestore rules.':
      [403,429].includes(error?.status)?error.message:error?.code==='phone-audio-asleep'?'The Phone Mic service is not answering. Try again in a minute.':'Could not open Phone Mic. Check your internet and try again.');
  }
}
function kmRenderModal(){
  const bd=document.getElementById('km-bd');if(!bd)return;
  const session=kmSlots[kmSelected],url=kmPairURL(session.code,kmSelected+1);
  const n=kmSelected+1,on=session.status==='connected',other=kmSlots[1-kmSelected];
  const busy=['waiting','Creating a pairing link…','Getting Phone Mic ready…','Phone found. Connecting audio…','The phone is asleep or on another page. It joins again by itself when you open it.'].includes(session.status);
  const sound=session.relay&&session.meterContext?.state!=='running'?'<button type="button" class="btn" data-km="audio">Allow sound from the phone</button>':'';
  bd.innerHTML=`<div class="ov-mcard km-card" role="dialog" aria-modal="true" aria-label="Phone Mic">
    <div class="ov-mhead"><h3>Phone Mic</h3><button type="button" class="ov-mx" data-km="close" aria-label="Close">✕</button></div>
    <div class="km-players" role="group" aria-label="Players">
      ${kmSlots.map((slot,index)=>`<button type="button" class="km-player kk-p${index+1}" data-km="slot" data-slot="${index}" aria-pressed="${index===kmSelected}"><b>Player ${index+1}</b><small>${slot.status==='connected'?'Connected':slot.code?'Waiting for phone':'No phone'}</small><span class="kk-level" aria-hidden="true"><i id="km-lv${index}"></i></span></button>`).join('')}
    </div>
    ${on?`<div class="km-done kk-p${n}"><b>Player ${n}'s phone is connected</b>
        <span class="mut">Say something. The bar under Player ${n} should move.</span>${sound}
        <label class="km-mon"><input type="checkbox" id="km-mon"${session.monitor?' checked':''}> Play this mic through the speakers</label></div>
      <div class="ov-mfoot"><button type="button" class="chip" data-km="disc">Disconnect</button><div class="ov-mfoot-r">${other.status==='connected'?'':`<button type="button" class="chip" data-km="slot" data-slot="${1-kmSelected}">Add Player ${2-kmSelected}</button>`}<button type="button" class="btn" data-km="close">Done</button></div></div>`
    :`<div class="km-pair kk-p${n}">
        ${session.code?`<div id="km-qr" class="mic-qr"><p class="mut">Making QR…</p></div>`:''}
        <div class="km-steps">${session.code?`<ol><li>Scan this with <b>Player ${n}'s</b> phone camera.</li><li>Tap <b>Start Mic</b> and allow the microphone.</li></ol>
          <div class="km-code"><span class="mut">Code</span><b class="mic-code">${esc(session.code)}</b></div>`:''}
          <p class="km-status" role="status">${busy?'<span class="km-dot" aria-hidden="true"></span>':''}${session.status==='waiting'?'Waiting for the phone…':esc(session.status)}</p>${session.status==='Getting Phone Mic ready…'?`<div class="km-wake" aria-hidden="true"><i style="--d:-${Math.round((Date.now()-session.wakeAt)/1000)}s"></i></div><p class="mut km-tip">The first time can take up to a minute. It carries on by itself, so there is no need to refresh.</p>`:''}${sound}
          ${kmSelected===0?'<p class="mut km-tip">No phone? Player 1 sings into this laptop\'s mic.</p>':''}</div>
      </div>
      <div class="ov-mfoot">${SY.user&&!SY.user.isAnonymous?'<button type="button" class="km-link" data-km="conn">Connection settings</button>':''}<div class="ov-mfoot-r">${session.code?'<button type="button" class="chip" data-km="copy">Copy link</button>':''}${busy?'':'<button type="button" class="btn" data-km="new">Try again</button>'}</div></div>`}
  </div>`;
  if(session.code&&session.status!=='connected'){
    (async()=>{
      try{
        if(!QRLIB)QRLIB=(await import('https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm')).default;
        const svg=await QRLIB.toString(url,{type:'svg',margin:1,errorCorrectionLevel:'M',color:{dark:'#000000',light:'#ffffff'}});
        const box=document.getElementById('km-qr');if(box&&session===kmSlots[kmSelected]&&url===kmPairURL(session.code,kmSelected+1))box.innerHTML=svg;
      }catch{}
    })();
  }
}
/* Live level bars in the Phone Mic window, so each player can check their mic before singing. */
function kmWatchLevels(bd){
  const buffer=new Float32Array(1024),meters=[null,null];
  let shared=null;
  const timer=setInterval(()=>{
    if(!bd.isConnected){clearInterval(timer);meters.forEach(meter=>meter?.source.disconnect());shared?.close().catch(()=>{});return}
    kmSlots.forEach((slot,index)=>{
      const stream=kmInput(index);
      if(meters[index]?.stream!==stream&&(stream||meters[index])){
        meters[index]?.source.disconnect();meters[index]=null;
        const context=stream&&(slot.meterContext||(shared||=kmAudioContext()));
        if(context)try{
          const source=context.createMediaStreamSource(stream),analyser=context.createAnalyser();
          analyser.fftSize=1024;source.connect(analyser);meters[index]={stream,source,analyser};
        }catch{}
      }
      const bar=document.getElementById('km-lv'+index);
      if(!bar)return;
      let sum=0;
      if(meters[index]){meters[index].analyser.getFloatTimeDomainData(buffer);for(const sample of buffer)sum+=sample*sample}
      bar.style.width=Math.min(100,Math.sqrt(sum/buffer.length)*1000)+'%';
    });
  },80);
}
async function kmOpenPairModal(){
  document.getElementById('km-bd')?.remove();
  const bd=document.createElement('div');bd.id='km-bd';bd.className='ov-mbd';
  bd.tabIndex=-1;document.body.append(bd);bd.focus({preventScroll:true});
  kmWatchLevels(bd);
  if(kmSlots[kmSelected].status==='idle'){void kmStartHost(kmSlots[kmSelected])}
  else{kmRenderModal()}
  bd.addEventListener('keydown',ev=>{if(ev.key==='Escape'){ev.stopPropagation();bd.remove();app.querySelector('[data-a=km-pair]')?.focus()}});
  bd.addEventListener('change',ev=>{
    const session=kmSlots[kmSelected];
    if(ev.target.id==='km-mon'){session.monitor=ev.target.checked;if(session.audioEl){session.audioEl.muted=!session.monitor;if(session.monitor)session.audioEl.play().catch(()=>{})}}
  });
  bd.addEventListener('submit',async ev=>{
    const form=ev.target,owner=SY.user?.uid,session=kmSlots[kmSelected];
    if(form.id!=='km-relay-settings'||!owner)return;
    ev.preventDefault();
    const fields=new FormData(form),note=form.querySelector('[role="status"]');
    try{
      const module=await kmAudioModule();
      if(!form.isConnected||owner!==SY.user?.uid)return;
      const config=module.phoneAudioSettings({endpoint:fields.get('endpoint').trim(),token:fields.get('token').trim()});
      localStorage.setItem(kmSettingsKey(owner),JSON.stringify(config));
      void kmStartHost(session);
    }catch(error){note.textContent=error.message}
  });
  bd.addEventListener('click',ev=>{
    const session=kmSlots[kmSelected];
    if(ev.target===bd){bd.remove();return}
    const b=ev.target.closest('[data-km]');if(!b)return;
    const act=b.dataset.km;
    if(act==='close'){bd.remove();return}
    if(act==='conn'){bd.remove();SETTAB='connections';ls.set('amlq-settab','connections');settings();window.scrollTo(0,0);return}
    if(act==='copy'&&session.code)navigator.clipboard?.writeText(kmPairURL(session.code,kmSelected+1)).then(()=>{b.textContent='Link copied'}).catch(()=>{b.textContent='Could not copy link'});
    if(act==='slot'){
      kmSelected=Number(b.dataset.slot);
      const selected=kmSlots[kmSelected];
      if(selected.status==='idle')void kmStartHost(selected);
      else kmRenderModal();
    }
    if(act==='audio')session.relay?.resume().then(kmRenderModal).catch(()=>{});
    if(act==='new')void kmStartHost(session);
    if(act==='disc'){kmClose(session);kmPaintButtons();bd.remove()}
  });
}
/* Sound bars around the mic's head. They grow with the voice. */
function kmDrawWave(canvas,bins,lv){
  const dpr=window.devicePixelRatio||1,W=canvas.clientWidth,H=canvas.clientHeight;
  if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr)}
  const c=canvas.getContext('2d'),box=canvas.getBoundingClientRect(),mic=canvas.nextElementSibling.getBoundingClientRect(),scale=mic.height/430,x=W/2,y=mic.top-box.top+92*scale,r=82*scale;
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
  if(lv<.02)return;
  c.strokeStyle=getComputedStyle(canvas).color;c.lineCap='round';c.lineWidth=4*scale+1;
  for(let i=0;i<=44;i++){
    const side=Math.abs(i-22),angle=-Math.PI/2+(i-22)/22*Math.PI*.72,size=4+bins[2+side]/255*lv*62*scale;
    c.globalAlpha=.35+.65*lv;
    c.beginPath();c.moveTo(x+Math.cos(angle)*r,y+Math.sin(angle)*r);c.lineTo(x+Math.cos(angle)*(r+size),y+Math.sin(angle)*(r+size));c.stroke();
  }
}
const PM_MIC=`<svg class="pm-mic" viewBox="0 0 200 430" aria-hidden="true">
  <defs>
    <radialGradient id="pm-ball" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#f4f6fb"/><stop offset=".45" stop-color="#9aa1b1"/><stop offset="1" stop-color="#3a3f4c"/></radialGradient>
    <linearGradient id="pm-body"><stop offset="0" stop-color="#14161c"/><stop offset=".3" stop-color="#565c6b"/><stop offset=".48" stop-color="#30343f"/><stop offset="1" stop-color="#0b0c10"/></linearGradient>
    <linearGradient id="pm-band"><stop offset="0" stop-color="#5d6474"/><stop offset=".35" stop-color="#fff"/><stop offset=".6" stop-color="#aab1c0"/><stop offset="1" stop-color="#4a505e"/></linearGradient>
    <pattern id="pm-mesh" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H9M0 0V9" stroke="#20242e" stroke-width="2.6"/></pattern>
    <clipPath id="pm-head"><path d="M30 92a70 70 0 0 1 140 0c0 26-9 46-22 62H52C39 138 30 118 30 92z"/></clipPath>
  </defs>
  <g clip-path="url(#pm-head)"><rect width="200" height="170" fill="url(#pm-ball)"/><rect class="pm-inner" width="200" height="170"/><rect width="200" height="170" fill="url(#pm-mesh)" opacity=".72"/><ellipse cx="74" cy="58" rx="26" ry="17" fill="#fff" opacity=".28" transform="rotate(-32 74 58)"/></g>
  <rect x="28" y="96" width="144" height="13" rx="6" fill="url(#pm-band)"/>
  <rect x="47" y="150" width="106" height="20" rx="7" fill="url(#pm-band)"/>
  <path d="M52 170h96l-15 236a14 14 0 0 1-14 13H81a14 14 0 0 1-14-13z" fill="url(#pm-body)"/>
  <rect class="pm-stripe" x="53.500" y="182" width="93" height="7"/>
  <rect x="82" y="214" width="36" height="62" rx="18" fill="#08090c" stroke="#6a7080" stroke-width="1.500"/>
  <rect class="pm-switch" x="87" y="244" width="26" height="27" rx="13" fill="url(#pm-band)"/>
  <circle class="pm-led" cx="100" cy="302" r="6"/>
</svg>`;
/* Keep a phone mic alive: the screen stays on, and the sound and mic start again after a call, a lock or another app. */
function kmKeepAwake(ctx,streamNow,renew){
  let lock=null,off=false,busy=false;
  const go=async()=>{
    if(off||document.visibilityState!=='visible')return;
    if(!lock||lock.released)try{lock=await navigator.wakeLock?.request('screen');if(off)lock?.release().catch(()=>{})}catch(e){}
    if(ctx&&ctx.state!=='running'&&ctx.state!=='closed')ctx.resume().catch(()=>{});
    const track=streamNow()?.getAudioTracks()[0];
    if(!busy&&track?.readyState==='ended'){busy=true;try{await renew();watch()}catch(e){}busy=false}
  };
  const watch=()=>{const track=streamNow()?.getAudioTracks()[0];if(track){track.onended=go;track.onunmute=go}};
  document.addEventListener('visibilitychange',go);window.addEventListener('pageshow',go);
  if(ctx)ctx.onstatechange=()=>setTimeout(go,300);
  watch();void go();
  return ()=>{off=true;document.removeEventListener('visibilitychange',go);window.removeEventListener('pageshow',go);if(ctx)ctx.onstatechange=null;lock?.release?.().catch(()=>{})};
}
function micRemotePage(code){
  VIEW='mic-remote';applyTheme();
  const c=String(code||'').toUpperCase();
  const link=new URLSearchParams(location.search),player=link.get('p')==='2'?2:1;
  const known=link.has('p');
  app.innerHTML=`<main class="mic-remote-shell kk-p${player}" data-state="idle">
    <header class="mic-remote-top"><h2>${known?'Player '+player:'Phone Mic'}</h2><button type="button" class="chip" id="km-exit">Exit</button></header>
    <section class="mic-remote-card" aria-label="Microphone">
      <div class="pm-stage"><canvas id="km-wave" class="pm-wave" aria-hidden="true"></canvas>${PM_MIC}<button type="button" id="km-tap" class="pm-tap" aria-label="Start Mic"></button></div>
      <div role="status" class="pm-status"><h3 id="km-state">Ready to sing</h3><p id="km-rst" class="mut">${kmBack(c)?'Tap the mic to join again.':'Tap the mic to start.'}</p></div>
      <div class="mic-remote-actions">
        <button type="button" class="btn" id="km-go">Start Mic</button>
        <button type="button" class="chip" id="km-mute" aria-pressed="false" hidden>Mute</button>
        <button type="button" class="chip" id="km-stop" hidden>Disconnect</button>
      </div>
      <details class="mic-remote-new"><summary>Use a new pairing code</summary>
        <form id="km-code-form"><input id="km-code-input" placeholder="6-character code" aria-label="New pairing code" maxlength="6" pattern="[A-Za-z0-9]{6}" autocomplete="off" required><button type="submit" class="chip">Use code</button></form>
      </details>
    </section>
  </main>`;
  document.getElementById('app-nav').hidden=true;
  const node=id=>document.getElementById(id);
  const state=node('km-state'),status=node('km-rst'),start=node('km-go'),mute=node('km-mute'),stop=node('km-stop'),shell=app.querySelector('.mic-remote-shell'),tap=node('km-tap');
  const show=(label,message)=>{
    state.textContent=label;status.textContent=message;
    const now=shell.dataset.state=label==='Connected'?'live':label==='Muted'?'muted':/^(Connecting|Reconnecting|Microphone permission)$/.test(label)?'busy':'idle';
    tap.setAttribute('aria-label',now==='live'?'Mute':now==='muted'?'Unmute':'Start Mic');
    tap.disabled=now==='busy'||(now==='idle'&&start.hidden);
  };
  const inactive=retry=>{
    start.disabled=false;start.hidden=!retry;start.textContent='Try again';
    mute.hidden=true;stop.hidden=true;shell.style.setProperty('--lv',0);
    node('km-wave').getContext('2d').clearRect(0,0,9999,9999);
  };
  const leave=async()=>{
    if(node('km-exit').disabled)return;
    node('km-exit').disabled=true;
    PENDING_MIC=null;kmForget();
    await Promise.race([kmClose(KM_REMOTE),new Promise(resolve=>setTimeout(resolve,1000))]);
    const url=new URL(location.href);url.searchParams.delete('mic');url.searchParams.delete('p');
    location.replace(url.href);
  };
  tap.onclick=()=>(mute.hidden?start:mute).click();
  node('km-exit').onclick=leave;
  node('km-code-form').onsubmit=async event=>{
    event.preventDefault();
    const next=node('km-code-input').value.trim().toUpperCase();
    if(!/^[A-Z0-9]{6}$/.test(next))return;
    kmForget();await kmClose(KM_REMOTE);
    if(start.isConnected&&!node('km-exit').disabled){const url=new URL(location.href);url.searchParams.delete('p');history.replaceState(history.state,'',url.href);PENDING_MIC=next;micRemotePage(next)}
  };
  start.onclick=async()=>{
    const attempt=++KM_REMOTE.attempt,current=()=>KM_REMOTE.attempt===attempt&&VIEW==='mic-remote'&&start.isConnected;
    start.disabled=true;show('Connecting','Looking for the host…');
    const ctx=KM_REMOTE.meterContext=kmAudioContext();
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw new Error('Open this pairing link in a browser with microphone access over HTTPS.');
      const step=(p,ms,msg)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error(msg)),ms))]);
      const back=kmBack(c);let room=back?{relay:true}:null,fs,ref;
      if(!back){
      await step(syncLoad(),15000,'Could not load the app (step 1). Check your connection and tap Try again.');
      if(!current())return;
      if(!SY.auth||!SY.fs||!SY.db)throw new Error('Could not load sign-in. Check your connection and retry.');
      show('Connecting','Signing in as a guest…');
      await step(Promise.resolve(SY.auth.authStateReady?.()),8000,'Sign-in is stuck (step 2). Turn off Private Browsing or open the link in Safari, then try again.');
      if(!current())return;
      const user=SY.auth.currentUser||(await step(SY.au.signInAnonymously(SY.auth),12000,'Guest sign-in timed out (step 3). Turn off Private Browsing or content blockers, then try again.')).user;
      if(!current())return;
      show('Connecting','Finding the host…');
      fs=SY.fs;ref=fs.doc(SY.db,'micRooms',c);
      try{room=(await step(fs.getDocFromServer(ref),10000,'slow')).data()}
      catch(e){if(e?.message!=='slow')throw e;room=(await step(fs.getDoc(ref),10000,'Could not reach the pairing service. Check your internet connection, then try again.')).data()}
      if(!current())return;
      if(!room||room.phone){
        void kmClose(KM_REMOTE);inactive(false);show('New code needed','Ask the host for a fresh pairing code or link.');return;
      }
      }
      show('Microphone permission','Allow access to continue.');
      const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false}});
      if(!current()){stream.getTracks().forEach(track=>track.stop());return}
      KM_REMOTE.localStream=stream;
      const fail=message=>{
        if(!current())return;
        kmForget();void kmClose(KM_REMOTE);inactive(false);show('Disconnected',message+' Ask the host for a new code.');
      };
      const connected=()=>show(KM_REMOTE.muted?'Muted':'Connected',
        KM_REMOTE.muted?'Tap the mic when you’re ready to sing.':'Sing into your phone. Keep this page open; the screen stays on.');
      let refresh=()=>{};
      if(room.relay){
        if(!ctx?.audioWorklet)throw new Error('Open this link in Safari or Chrome to use the Phone Mic relay.');
        const audio=await kmAudioModule();
        if(!current())return;
        let config=back;
        if(!back){
        const relayRef=fs.doc(ref,'relayConfig','connection');
        await fs.runTransaction(SY.db,async tx=>{
          const roomNow=(await tx.get(ref)).data();
          if(!current())throw new Error('Connection cancelled.');
          if(!roomNow?.relay||roomNow.phone)throw new Error('This code is in use. Ask the host for a fresh code.');
          tx.update(ref,{phone:user.uid});
        });
        if(!current()){void kmDeleteRoom(ref,relayRef);return}
        Object.assign(KM_REMOTE,{ref,relayRef});
        config=(await fs.getDocFromServer(relayRef)).data();
        if(!current())return;
        try{sessionStorage.setItem(KM_BACK,JSON.stringify({code:c,config,at:Date.now()}))}catch{}
        }
        const relay=await audio.sendPhoneAudio(config,ctx,stream,relayState=>{
          if(!current())return;
          if(relayState==='ended'){fail('The Phone Mic relay ended.');return}
          KM_REMOTE.status=relayState;
          if(relayState==='connected'){
            clearTimeout(KM_REMOTE.timer);connected();
          }else show('Reconnecting','This takes a few seconds. No new code is needed.');
        },current);
        if(!current()){void relay?.close();return}
        KM_REMOTE.relay=relay;
        KM_REMOTE.timer=setTimeout(()=>fail('The relay did not receive audio.'),25000);
      }else{
        if(!window.RTCPeerConnection)throw new Error('This browser needs a Phone Mic relay link.');
        const peer=kmPeer(ref,'phone',KM_REMOTE),pc=peer.pc;
        stream.getTracks().forEach(track=>pc.addTrack(track,stream));
        await pc.setLocalDescription(await pc.createOffer());
        if(!current())return;
        await fs.runTransaction(SY.db,async tx=>{
          const roomNow=(await tx.get(ref)).data();
          if(!current())throw new Error('Connection cancelled.');
          if(!roomNow||roomNow.phone)throw new Error('This code is in use. Ask the host for a fresh code.');
          tx.update(ref,{phone:user.uid,offer:{type:pc.localDescription.type,sdp:pc.localDescription.sdp}});
        });
        if(!current()){void fs.deleteDoc(ref).catch(()=>{});return}
        KM_REMOTE.ref=ref;peer.publish();
        const connection=()=>{
          if(!current()||KM_REMOTE.pc!==pc)return;
          if(pc.connectionState==='connected'){
            clearTimeout(KM_REMOTE.timer);
            connected();
          }else if(pc.connectionState==='disconnected'){
            clearTimeout(KM_REMOTE.timer);show('Reconnecting','Keep this screen open while the connection recovers.');
            KM_REMOTE.timer=setTimeout(()=>fail('The connection did not recover.'),60000);
          }else if(pc.connectionState==='failed')fail('The audio connection failed.');
        };
        pc.onconnectionstatechange=connection;
        KM_REMOTE.timer=setTimeout(()=>fail('The connection timed out.'),25000);
        kmWatch(ref,peer,async data=>{
          if(data.answer&&!pc.remoteDescription)await pc.setRemoteDescription(data.answer);
          await peer.addRemote(data.hostIce||[]);
        },()=>fail('The host pairing ended.'),KM_REMOTE);
        refresh=connection;
      }
      let hear=()=>{};
      KM_REMOTE.keep=kmKeepAwake(ctx,()=>KM_REMOTE.localStream,async()=>{
        const next=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false}});
        if(!current()){next.getTracks().forEach(track=>track.stop());return}
        const track=next.getAudioTracks()[0];track.enabled=!KM_REMOTE.muted;KM_REMOTE.localStream=next;
        const sender=KM_REMOTE.pc?.getSenders().find(x=>!x.track||x.track.kind==='audio');
        if(sender)await sender.replaceTrack(track);
        KM_REMOTE.relay?.swap?.(next);hear(next);
      });
      if(ctx)try{
        const an=ctx.createAnalyser();an.fftSize=256;
        hear=from=>ctx.createMediaStreamSource(from).connect(an);hear(stream);
        ctx.resume().catch(()=>{});
        const buf=new Uint8Array(an.fftSize),bins=new Uint8Array(an.frequencyBinCount);
        const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
        let last=0,lv=0;
        const tick=now=>{
          if(!current())return;
          if(now-last>=30){
            last=now;an.getByteTimeDomainData(buf);an.getByteFrequencyData(bins);
            let peak=0;for(const value of buf)peak=Math.max(peak,Math.abs(value-128));
            lv=KM_REMOTE.muted?0:Math.max(Math.min(1,peak/45),lv*.86);
            shell.style.setProperty('--lv',lv.toFixed(3));
            if(!calm)kmDrawWave(node('km-wave'),bins,lv);
          }
          KM_REMOTE.raf=requestAnimationFrame(tick);
        };
        KM_REMOTE.raf=requestAnimationFrame(tick);
      }catch{}
      mute.textContent='Mute';mute.setAttribute('aria-pressed','false');
      start.hidden=true;mute.hidden=false;stop.hidden=false;
      show('Connecting','Setting up the microphone connection…');
      refresh();
    }catch(error){
      if(!current())return;
      void kmClose(KM_REMOTE);
      const denied=error?.code==='permission-denied';
      inactive(!denied);
      show(denied?'New code needed':'Could not connect',
        error?.name==='NotAllowedError'?'Allow the microphone in your browser settings, then try again.':
        denied?'The link expired or is in use. Ask the host for a fresh code.':error.message||'Try again in a moment.');
    }
  };
  mute.onclick=()=>{
    KM_REMOTE.muted=!KM_REMOTE.muted;
    KM_REMOTE.localStream?.getAudioTracks().forEach(track=>track.enabled=!KM_REMOTE.muted);
    mute.textContent=KM_REMOTE.muted?'Unmute':'Mute';mute.setAttribute('aria-pressed',String(KM_REMOTE.muted));
    if(KM_REMOTE.status==='connected'||KM_REMOTE.pc?.connectionState==='connected')show(KM_REMOTE.muted?'Muted':'Connected',KM_REMOTE.muted?'Tap the mic when you’re ready to sing.':'Sing into your phone. Keep this page open; the screen stays on.');
  };
  stop.onclick=()=>{kmForget();void kmClose(KM_REMOTE);inactive(false);show('Disconnected','Use a fresh code to connect again.')};
}

window.addEventListener('pagehide',event=>{
  if(event.persisted)return; /* the page is only paused, not closed */
  if(VIEW==='mic-remote'&&!KM_REMOTE.relay)void kmClose(KM_REMOTE); /* with the relay, a refreshed phone joins the same pairing again */
  for(const session of kmSlots)if(session.relay)void kmClose(session);
});

