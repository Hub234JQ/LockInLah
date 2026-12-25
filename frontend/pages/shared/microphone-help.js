/* Nothing was heard: listen to the microphone for a moment and say what is wrong (muted, or just too quiet) */
async function micWhy(){
  let stream,ctx;
  try{
    stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
    const track=stream.getAudioTracks()[0],name=track.label.replace(/^Default - /,'').replace(/\s*\(.*$/,'')||'microphone';
    ctx=new AudioContext();await ctx.resume();
    const meter=ctx.createAnalyser(),data=new Float32Array(meter.fftSize);ctx.createMediaStreamSource(stream).connect(meter);
    let peak=0;for(let i=0;i<14;i++){await new Promise(r=>setTimeout(r,50));meter.getFloatTimeDomainData(data);for(const v of data)peak=Math.max(peak,Math.abs(v))}
    if(track.muted||peak<.0004)return `No sound is coming from your microphone (${name}). It is probably muted. Press the mic key on your keyboard, or check Windows Settings → System → Sound → Input, then try again.`;
    return `I did not catch any words. Your microphone (${name}) works, so speak a little louder or closer, then try again.`;
  }catch{return 'I did not hear anything. Check that your microphone is on and allowed, then try again.'}
  finally{stream?.getTracks().forEach(t=>t.stop());ctx?.close().catch(()=>{})}
}
const micNet=()=>navigator.brave?'Brave blocks speech to text. Open this site in Chrome or Edge to talk to Revi.':'The browser’s speech service could not connect. Check your internet and try again.';
window.reviMic={why:micWhy,net:micNet};
const vcRecognition=()=>window.SpeechRecognition||window.webkitSpeechRecognition;
if(typeof ovRecoverOrphanProjects==='function')ovRecoverOrphanProjects();
if(GATE){
  const hadSession=!!(lsr(SUID,'')&&ls.get(APP_REG_CACHE,null));
  if(PENDING_PHOTO){
    void photoGetPage(PENDING_PHOTO);
  }else if(PENDING_MIC){
    micRemotePage(PENDING_MIC);
    syncLoad();
  }else if(hadSession&&!PENDING_VIEW&&!PENDING_JOIN&&!PENDING_CHESS&&!PENDING_TCG){
    /* Keep signed-in users off the Sign-in/Register screen while Firebase restores the session */
    VIEW='boot';applyTheme();
    app.innerHTML='<div style="min-height:60dvh;display:grid;place-items:center"><p class="mut" style="display:flex;align-items:center;gap:10px;font-size:14px"><img src="./icons/icon-64.png" width="24" height="24" alt="" style="border-radius:6px">Restoring your session…</p></div>';
    /* Phones can leave the sign-in check hanging after the app wakes up. Reload once by itself, then offer buttons. */
    const BOOT_RETRY='amlq-boot-retry';
    setTimeout(()=>{
      if(VIEW!=='boot')return;
      let tried=true;
      try{tried=Date.now()-Number(sessionStorage.getItem(BOOT_RETRY)||0)<120000;sessionStorage.setItem(BOOT_RETRY,Date.now())}catch{}
      if(!tried&&navigator.onLine){location.reload();return}
      app.innerHTML='<div style="min-height:60dvh;display:grid;place-items:center"><div style="text-align:center"><p role="status">This is taking longer than usual. Check your internet, then try again.</p><div class="row" style="justify-content:center"><button type="button" class="btn" id="boot-again">Try again</button><button type="button" class="chip" id="boot-signin">Go to sign in</button></div></div></div>';
      document.getElementById('boot-again').onclick=()=>location.reload();
      document.getElementById('boot-signin').onclick=()=>gate();
    },10000);
    syncLoad().then(async()=>{
      if(!SY.ready&&VIEW==='boot'){gate();return}
      try{await SY.auth?.authStateReady?.()}catch{}
      if(VIEW==='boot'&&(!SY.auth?.currentUser||SY.auth.currentUser.isAnonymous))gate();
    });
  }else{
    gate();
    syncLoad().then(()=>{
      if(!SY.ready&&VIEW==='live'&&liveGame?.joinOnly){
        liveGame.status='Could not connect. Check your internet and try again.';drawLiveGame();return;
      }
      if((!SY.user||SY.user.isAnonymous)&&VIEW==='gate')gate();
    });
  }
}
else if(FIREBASE&&ls.get(SON,false)&&!(window.claude&&window.claude.use))syncLoad();
if(window.claude&&window.claude.use)cdbStart();
if(location.hostname==='localhost')window.__rqsync={SY,syncStart,syncPush,syncHTML,get P(){return P}};
