const KK_SKIP_INTRO_KEY='amlq-kk-skip-intro';
function kkSkipIntro(run,elapsed,duration){
  if(run.introHandled||!ls.get(KK_SKIP_INTRO_KEY,false)||!KK.lyr?.synced||!kkTimed())return;
  const first=KK.lyr.lines.find(line=>line.text);
  if(!first||!Number.isFinite(duration)||duration<=0)return;
  const start=first.t-(KK.lyr.base||0)-KK.lyrOff-2;
  run.introHandled=true;
  if(start<=elapsed+1||start>=duration)return;
  if(run.element)run.element.currentTime=start;
  else run.player?.seekTo?.(start,true);
}
function kkSeek(run,to){
  const length=run.element?.duration??run.player?.getDuration?.()??0,end=Number.isFinite(length)&&length>0?length-1:to;
  const at=Math.max(0,Math.min(end,to));
  run.lk='';run.lastLyricTime=null;run.progressStep=-1;run.introHandled=true;
  if(run.element)run.element.currentTime=at;
  else run.player?.seekTo?.(at,true);
}
/* Next song: a random one (follows the type picked beside Random song) or the next of your own songs. */
const KK_NEXT_KEY='amlq-kk-next';
function kkMySongs(){
  const list=kkPlaylist(),keys=new Set(list.map(song=>song.key));
  return [...list,...kkLoadList(KK_FAVS_KEY).filter(song=>!keys.has(song.key))];
}
const kkNextMode=()=>kkMySongs().length&&ls.get(KK_NEXT_KEY,kkPlaylist().length?'mine':'random')==='mine'?'mine':'random';
/* Player icons: back/forward 10 s, pause/play and next. */
const kkIcon10=way=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g${way>0?' transform="matrix(-1 0 0 1 24 0)"':''}><path d="M4.500 8.500A9 9 0 1 1 3 13"/><path d="M4 3.500v5h5"/></g><text x="12" y="16.200" text-anchor="middle" font-size="8" font-weight="700" font-family="Inter,sans-serif" fill="currentColor" stroke="none">10</text></svg>`;
const kkIconFill=path=>`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${path}"/></svg>`;
const KK_ICON={back:kkIcon10(-1),forward:kkIcon10(1),play:kkIconFill('M8 5v14l11-7z'),pause:kkIconFill('M7 5h3.500v14H7zM13.500 5H17v14h-3.500z'),next:kkIconFill('M6 5v14l9.500-7zM16.500 5H19v14h-2.500z')};
function kkPlayIcon(playing){
  if(MUSICOPEN)updateMusicControls();
  const button=document.getElementById('kk-play-btn'),label=playing?'Pause':'Play';
  const tv=app.querySelector('.kk-tv [data-arc="kk-play-toggle"]');if(tv)tv.innerHTML=playing?KK_ICON.pause:KK_ICON.play;
  if(!button||button.title===label)return;
  button.innerHTML=playing?KK_ICON.pause:KK_ICON.play;button.title=label;button.setAttribute('aria-label',label);
}
const kkNextFrom=()=>`<label class="mut kk-nextfrom">Next song from ${kkNextSelect()}</label>`;
function kkNextSelect(){
  const count=kkMySongs().length,mode=kkNextMode();
  return `<select id="kk-next-mode" aria-label="Where the next song comes from"><option value="random"${mode==='random'?' selected':''}>Random</option><option value="mine"${mode==='mine'?' selected':''}${count?'':' disabled'}>My songs${count?'':' (none saved)'}</option></select>`;
}
function kkNextControl(){return `<span class="kk-nextset"><button type="button" class="chip" data-arc="kk-next-song">Next song</button>${kkNextSelect()}</span>`}
async function kkNextSong(){
  if(KK.starting||KK.rolling)return;
  const track=KK.track;
  KK.keepVoice=!!KK.run?.videoVoice;
  if(kkNextMode()==='mine'){
    const list=kkMySongs(),keys=[track?.key,track?.fullCandidate?.key,track?.themeFallback?.key];
    KK.result=null;
    return kkPlayQueued(list[(list.findIndex(song=>keys.includes(song.key))+1)%list.length]);
  }
  kkStop();KK.result=null;KK.tab='';
  return kkSingRandom(track);
}
async function kkSingRandom(track=KK.track){
  // Some random songs have no full recording, so try up to three.
  for(let i=0,last=track;i<3;i++){
    await kkRandom();
    if(KK.track===last||KK.run||KK.starting||KK.searching||VIEW!=='arcade'||ARC.game!=='karaoke')return;
    last=KK.track;
    await (last.kind==='theme'?kkPlayTheme(last):kkStart());
    if(KK.run||!KK.track?.fullUnavailable)return;
  }
}
function kkVideoProgress(run,elapsed,duration){
  const step=Math.floor(elapsed),total=Number.isFinite(duration)?Math.floor(duration):0;
  if(step===run.progressStep&&total===run.progressDuration)return;
  const bar=document.getElementById('kk-video-progress'),label=document.getElementById('kk-video-elapsed');
  if(!bar||!label)return;
  bar.max=total||1;if(!run.scrub)bar.value=step;
  const clock=seconds=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  label.textContent=clock(step)+(total?' / '+clock(total):'');
  run.progressStep=step;run.progressDuration=total;
}
function kkCloseVideoVoice(run){
  const voice=run.videoVoice;
  if(!voice)return;
  run.videoVoice=null;
  voice.guideRequest?.abort();
  voice.stream?.getTracks().forEach(track=>track.stop());
  voice.ctx?.close().catch(()=>{});
}
/* One singer: their mic, pitch history, trail and score. Player 1 is run.videoVoice itself; Player 2 is run.videoVoice.p2. */
const KK_ZERO={hits:0,total:0,streak:0,bestStreak:0,score:0,flatCnt:0,sharpCnt:0,guideHits:0,guideTotal:0,intonationHits:0,intonationTotal:0};
const KK_PLAYER_INK=['#5b9dff','#c084fc'];
function kkSinger(ctx){
  const analyser=ctx.createAnalyser(),filter=ctx.createBiquadFilter();
  analyser.fftSize=4096;filter.type='highpass';filter.frequency.value=65;filter.connect(analyser);
  return {analyser,filter,buffer:new Float32Array(analyser.fftSize),input:null,source:null,ph:[],trail:[],...KK_ZERO};
}
function kkSingerInput(ctx,p,stream){
  if(p.input===(stream||null))return;
  p.source?.disconnect();p.source=null;p.input=stream||null;p.ph=[];p.trail=[];
  if(stream){p.source=ctx.createMediaStreamSource(stream);p.source.connect(p.filter)}
}
const kkSingers=voice=>voice?[voice,voice.p2].filter(Boolean):[];
function kkSingerScore(p){
  const guided=p.guideTotal>=12,samples=guided?p.guideTotal:p.intonationTotal;
  return samples>=12?Math.round((guided?p.guideHits:p.intonationHits)*100/samples):null;
}
async function kkToggleVideoVoice(button){
  const run=KK.run,status=document.getElementById('kk-voice-status'),panel=document.getElementById('kk-voice-panel');
  if(!run?.video||!status||!panel)return;
  if(run.videoVoice){
    KK.keepVoice=false;kkCloseVideoVoice(run);panel.hidden=true;status.textContent='';
    document.getElementById('kk-target-status').textContent='';
    button.classList.remove('on');button.setAttribute('aria-pressed','false');
    return;
  }
  const phone=kmInput(0),second=kmInput(1);
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio||(!phone&&!second&&!navigator.mediaDevices?.getUserMedia)){status.textContent='Microphone input is unavailable here.';return}
  const voice=run.videoVoice={};
  button.disabled=true;status.textContent=phone?'Connecting phone microphone…':'Allow the microphone to show your pitch.';
  try{
    voice.ctx=new Audio();
    // Player 1 is phone slot 1 or this device's mic. Player 2 can still sing when Player 1 has no mic.
    let stream=phone;
    if(!stream)try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true}})}catch(error){if(!kmInput(1))throw error}
    if(KK.run!==run||run.videoVoice!==voice){if(stream&&stream!==phone)stream.getTracks().forEach(track=>track.stop());return}
    voice.stream=stream===phone?null:stream;
    await voice.ctx.resume();
    if(KK.run!==run||run.videoVoice!==voice)return;
    Object.assign(voice,kkSinger(voice.ctx),{idleT:0,p2:null});
    kkSingerInput(voice.ctx,voice,stream);
    Object.assign(run,{trail:[],notes:run.notes||[],lo:45,hi:84});
    panel.hidden=false;
    status.textContent='';
    button.classList.add('on');button.setAttribute('aria-pressed','true');
    const tStatus=document.getElementById('kk-target-status');
    if(run.element){
      /* Attach live real-time vocal-band song melody tracker directly to the playing <video>/<audio> */
      try{
        if(!run.element._kkMediaSrc){
          run.element._kkMediaSrc=voice.ctx.createMediaElementSource(run.element);
          run.element._kkMediaCtx=voice.ctx;
        }
        if(run.element._kkMediaCtx===voice.ctx){
          const bp=voice.ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=420;bp.Q.value=0.7;
          const sa=voice.ctx.createAnalyser();sa.fftSize=2048;
          run.element._kkMediaSrc.connect(voice.ctx.destination);
          run.element._kkMediaSrc.connect(bp);bp.connect(sa);
          voice.songAnalyser=sa;voice.songBuf=new Float32Array(2048);voice.songPh=[];
          run.liveNotes=[];
        }
      }catch{}
      if(tStatus)tStatus.textContent=voice.songAnalyser?'🎯 Matching live song melody…':'Loading song melody guide…';
      kkReadVideoGuide(run,voice,KK.track).then(ok=>{
        if(KK.run===run&&run.videoVoice===voice&&!ok&&tStatus){
          tStatus.textContent=voice.songAnalyser?'🎯 Matching live song melody':'No melody guide for this song · sing steady notes to score';
        }
      });
    }else if(tStatus){
      tStatus.textContent='No melody guide for this song · sing steady notes to score';
    }
  }catch(error){
    if(KK.run===run){
      kkCloseVideoVoice(run);
      status.textContent=error.name==='NotAllowedError'?'Microphone access blocked. Allow it in your browser’s site settings.':
        error.name==='NotFoundError'?'No microphone found. Check your system’s sound input settings.':
        error.name==='NotReadableError'?'Could not start the microphone. Check your system’s input settings and other apps using the mic.':
        'Could not access the microphone.';
    }
  }finally{if(KK.run===run)button.disabled=false}
}
async function kkAnalyzeGuide(track,sources,signal,onProgress=()=>{}){
  const Audio=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!Audio||track.file?.size>40e6)return null;
  const decoder=new Audio(1,1,44100);
  for(const source of new Set(sources.filter(Boolean))){
    signal.throwIfAborted();
    try{
      let data;
      if(track.file)data=await track.file.arrayBuffer();
      else{
        if(!track.file&&/\.(webm|mp4)(\?|$)/i.test(source)&&track.dur>150)continue;
        const response=await fetch(source,{credentials:'omit',signal:requestSignal(AbortSignal.timeout(12000),signal)});
        const cl=Number(response.headers.get('Content-Length'));
        if(!response.ok||cl>18e6)continue;
        data=await response.arrayBuffer();
      }
      if(data.byteLength>18e6&&!track.file)continue;
      const buffer=await decoder.decodeAudioData(data);
      if(buffer.duration>600)continue;
      const notes=await kkMelody(buffer,onProgress,signal);
      if(notes.length)return {source,duration:buffer.duration,notes};
    }catch{signal.throwIfAborted()}
  }
  return null;
}
async function kkReadVideoGuide(run,voice,track){
  if(!run.element)return false;
  const request=voice.guideRequest=new AbortController();
  const active=()=>KK.run===run&&run.videoVoice===voice;
  const guideKey=run.element.src;
  try{
    const guide=track.checkedGuide?.source===guideKey?track.checkedGuide:
      track.guide?.key===guideKey?track.guide:track.kind==='preview'&&KK.prep?.abuf?
      {notes:KK.prep.notes,duration:KK.prep.abuf.duration}:
      await kkAnalyzeGuide(track,[guideKey],request.signal,pct=>{
        if(active()){const ts=document.getElementById('kk-target-status');if(ts)ts.textContent='Loading song melody guide… '+pct+'%'}
      });
    if(!active()||!guide?.notes.length)return false;
    track.guide={...guide,key:guideKey};
    run.notes=guide.notes;run.lo=Math.min(45,...run.notes.map(note=>note.m))-2;run.hi=Math.max(84,...run.notes.map(note=>note.m))+2;
    document.getElementById('kk-target-status').textContent=track.kind==='chart'?'Chart melody':'Estimated song melody';
    /* Auto-align mismatched TV-size/full lyrics to the first detected vocal onset if not manually synced yet */
    if(KK.lyr?.timingMismatch&&!run.manualLyrics&&!KK.lyrOff){
      const refL=KK.lyr.referenceLines||KK.lyr.lines||[];
      const firstL=refL.find(l=>l.text&&Number.isFinite(l.t));
      const firstN=guide.notes.find(n=>n.dur>=0.15&&n.t>=0.5)||guide.notes[0];
      if(firstL&&firstN){
        const autoOff=firstL.t-firstN.t-(KK.lyr.base||0);
        if(Math.abs(autoOff)<=35){
          run.manualLyrics=true;run.autoAligned=true;
          kkSetOffset(autoOff);
          const badge=document.getElementById('kk-sync-badge');
          if(badge){badge.textContent='✓ Auto-aligned';badge.style.borderColor='color-mix(in srgb,#22c55e 55%,var(--line))';badge.style.color='#4ade80'}
        }
      }
    }
    return true;
  }catch{return false}
}
