/* ---------- Anime Rhythm (Mobile-first 4-lane anime beat tapper) ---------- */
const RH_LANES=['#38bdf8','#a78bfa','#f472b6','#fbbf24'];
const RH_KEYS=['D','F','J','K'];
const RH_DIFF={
  easy:{label:'Easy',minGap:0.36,speed:1.75,dbl:0,sub:1,pct:0.45,hold:0.5,win:[0.075,0.14,0.2],miss:4,fail:false},
  normal:{label:'Normal',minGap:0.22,speed:1.35,dbl:0.04,sub:2,pct:0.55,hold:0.45,win:[0.065,0.125,0.19],miss:7,fail:true},
  hard:{label:'Hard',minGap:0.12,speed:1.05,dbl:0.1,sub:4,pct:0.6,hold:0.4,win:[0.05,0.1,0.16],miss:9,fail:true}
};
const RH={q:'',searching:false,loading:null,settingsOpen:false,checkOpen:false,checking:false,check:null,checkVerdict:'',results:[],diff:'normal',mode:ls.get('amlq-rh-mode','lanes')==='circles'?'circles':'lanes',track:null,run:null,result:null,msg:'',sfx:ls.get('amlq-rh-sfx',false)===true,offset:Number(ls.get('amlq-rh-off',0))||0,_userOffset:ls.get('amlq-rh-offset-manual',false)===true};
function rhClickSfx(ctx,lane){
  if(!RH.sfx||!ctx)return;
  try{
    const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
    o.type='sine';                       // softer than triangle
    o.frequency.setValueAtTime([523.25,659.25,783.99,987.77][lane]||660,t);
    o.frequency.exponentialRampToValueAtTime(300,t+0.04);
    g.gain.setValueAtTime(0.06,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.045);  // quieter, shorter
    o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+0.05);
  }catch{}
}
function rhStop(){
  const loading=RH.loading;
  if(loading){
    RH.loading=null;loading.abort.abort();void loading.ctx.close().catch(()=>{});
    RH.msg='';
  }
  const r=RH.run;if(!r)return;
  RH.run=null;
  cancelAnimationFrame(r.raf);
  try{r.src?.stop()}catch{}
  try{if(r.el)rhReleaseAudio(r.el)}catch{}
  void r.ctx.close().catch(()=>{});
}
// Share a quota across scan, recheck and individual probes. Interactive searches stay independent.
let rhNextProbe=0;
async function rhProbeTurn(){
  while(Date.now()<rhNextProbe){
    const wait=rhNextProbe-Date.now();
    if(wait>10000)throw Object.assign(new Error('Search rate limited. Retry later.'),{transient:true});
    await new Promise(resolve=>setTimeout(resolve,wait));
  }
  rhNextProbe=Date.now()+3200;
}
async function rhFindTracks(q,{alternateRecordings=false,country='',themes=true}={}){
  if(alternateRecordings)await rhProbeTurn();
  const [it,an]=await Promise.allSettled([kkItunesSearch(q,18,country),themes?kkAnimeSearch(q):[]]);
  if(it.status==='rejected'&&alternateRecordings){
    const wait=Number(it.reason?.retryAfter);
    if(wait>0)rhNextProbe=Math.max(rhNextProbe,Date.now()+wait*1000);
  }
  if(it.status==='rejected'&&(an.status==='rejected'||!an.value.length))
    throw Object.assign(new Error('Rhythm search unavailable. Retry later.'),{transient:true});
  const seen=new Set(),out=[];
  const push=track=>{
    const key=alternateRecordings?track.src:kkSongName(track.title+' '+track.artist);
    if(!key||seen.has(key))return;
    seen.add(key);out.push(track);
  };
  if(an.status==='fulfilled')for(const anime of an.value){
    for(const song of anime.themes||[]){
      if(!song.audio)continue;
      push({key:'at'+kkSongName(anime.name+song.label+song.title),title:String(song.title).slice(0,120),
        artist:(song.artist||anime.name).slice(0,80),native:song.native,kind:'preview',src:song.audio,dur:0,
        art:/^https:\/\/s\d+\.anilist\.co\//.test(anime.art||'')?anime.art:'',note:anime.name+' '+song.label,full:true});
    }
  }
  if(it.status==='fulfilled')for(const x of it.value){
    if(KK_JUNK.test((x.trackName||'')+' '+(x.artistName||'')))continue;
    push({...kkItunes(x),year:Number(String(x.releaseDate||'').slice(0,4))||0});
  }
  return out;
}
async function rhSearch(){
  const q=RH.q.trim();if(!q&&!RH.searching){RH.msg='Type a song or artist first.';arcPage();document.getElementById('rh-q')?.focus();return}
  if(!q||RH.searching||RH.loading)return;
  RH.searching=true;RH.msg='';RH.result=null;arcPage();
  try{
    RH.results=(await rhFindTracks(q)).slice(0,14);
    if(!RH.results.length)RH.msg='No playable songs found. Try a song title, artist or anime name.';
  }catch{RH.msg='Search is unavailable. You can still play the practice beat.'}
  RH.searching=false;
  if(VIEW==='arcade'&&ARC.game==='rhythm'&&!RH.run)arcPage();
}
function rhBuildChart(abuf,diffKey){
  const d=RH_DIFF[diffKey]||RH_DIFF.normal;
  const ch=abuf.getChannelData(0),sr=abuf.sampleRate;
  const hop=Math.round(sr*0.01),win=Math.round(sr*0.04),fps=sr/hop;
  const nF=Math.max(0,Math.floor((ch.length-win)/hop));
  const en=new Float32Array(nF),lo=new Float32Array(nF);
  const a=1-Math.exp(-2*Math.PI*180/sr);let lp=0;
  for(let f=0;f<nF;f++){let s1=0,s2=0;const o=f*hop;for(let k=0;k<win;k+=2){const v=ch[o+k];lp+=a*(v-lp);s1+=v*v;s2+=lp*lp}en[f]=Math.sqrt(s1/(win/2));lo[f]=Math.sqrt(s2/(win/2))}
  const flux=new Float32Array(nF);
  for(let f=1;f<nF;f++)flux[f]=Math.max(0,en[f]-en[f-1])+0.5*Math.max(0,lo[f]-lo[f-1]);
  // tempo from autocorrelation of the onset curve (70-180 BPM)
  let bestLag=Math.round(fps*0.5),bestV=-1;
  const minL=Math.round(fps*60/180),maxL=Math.round(fps*60/70);
  for(let L=minL;L<=maxL;L++){let v=0;for(let f=0;f+L<nF;f+=2)v+=flux[f]*flux[f+L];v*=1+0.15*Math.exp(-Math.pow((60*fps/L-120)/40,2));if(v>bestV){bestV=v;bestLag=L}}
  const P=bestLag/fps;
  let phase=0,bestP=-1;
  for(let ph=0;ph<bestLag;ph++){let v=0;for(let f=ph;f<nF;f+=bestLag)v+=flux[f];if(v>bestP){bestP=v;phase=ph}}
  const sorted=Array.from(flux).filter(v=>v>0.002).sort((x,y)=>x-y);
  const q=p=>sorted.length?sorted[Math.min(sorted.length-1,Math.floor(sorted.length*p))]:0.02;
  const thr=q(d.pct),strong=q(0.93);
  const step=P/d.sub,notes=[];let lastT=-9,laneLo=0,laneHi=2,same=0,lastLane=-1;
  const peakNear=t=>{const c=Math.round(t*fps),w=Math.round(fps*0.035);let bi=-1,bv=0;for(let f=Math.max(1,c-w);f<=Math.min(nF-2,c+w);f++)if(flux[f]>bv){bv=flux[f];bi=f}return [bi,bv]};
  for(let k=0;;k++){
    const gt=phase/fps+k*step;if(gt>abuf.duration-0.8)break;if(gt<1.0)continue;
    const onBeat=k%d.sub===0,[fi,fv]=peakNear(gt);if(fi<0)continue;
    const need=onBeat?thr*0.8:thr*1.15;
    if(fv<need||gt-lastT<d.minGap)continue;
    const t=Math.abs(fi/fps-gt)<0.03?fi/fps:gt;
    const low=lo[fi]>en[fi]*0.55;
    let lane=low?(laneLo=1-laneLo):(laneHi=laneHi===2?3:2);
    if(lane===lastLane&&++same>=2){lane=(lane+1)%4;same=0}else if(lane!==lastLane)same=0;
    const n={t,lane,accent:fv>=strong,hit:false,missed:false};
    // hold when the sound keeps ringing
    if(d.hold){let f2=fi+1;const base=en[fi]*0.62;while(f2<nF&&en[f2]>base&&(f2-fi)/fps<2.2)f2++;const len=(f2-fi)/fps;if(len>=d.hold+0.15)n.end=t+Math.max(d.hold,Math.round(len/(P/2))*(P/2)-0.05)}
    notes.push(n);
    if(fv>=strong&&d.dbl&&Math.random()<d.dbl*6&&!n.end)notes.push({t,lane:(lane+2)%4,accent:false,hit:false,missed:false});
    lastT=n.end?n.end:t;lastLane=lane;
  }
  if(notes.length<8){ // fallback: plain onset picking
    let lt=0.9;
    for(let f=2;f<nF-2;f++){const t=f/fps;if(t<1||t>abuf.duration-0.8)continue;if(flux[f]>=thr&&flux[f]>=flux[f-1]&&flux[f]>=flux[f+1]&&t-lt>=d.minGap){notes.push({t,lane:f%4,hit:false,missed:false});lt=t}}
  }
  return notes.sort((x,y)=>x.t-y.t);
}
function rhBuildDemo(ctx,diffKey){
  const bpm=128,spb=60/bpm,dur=78,sr=ctx.sampleRate,d=RH_DIFF[diffKey]||RH_DIFF.normal;
  const buf=ctx.createBuffer(1,Math.ceil(dur*sr),sr),ch=buf.getChannelData(0);
  const prog=[[64,67,71],[62,65,69],[60,64,67],[59,62,67]];
  const tone=(t,freq,len,vol)=>{const st=Math.floor(t*sr),n=Math.floor(len*sr);for(let i=0;i<n&&st+i<ch.length;i++){const env=Math.min(1,i/(sr*0.005))*Math.exp(-i/(sr*Math.max(0.06,len*0.45)));ch[st+i]+=vol*env*(Math.sin(2*Math.PI*freq*i/sr)+0.3*Math.sin(4*Math.PI*freq*i/sr))}};
  const kick=t=>{const st=Math.floor(t*sr);for(let i=0;i<sr*0.12&&st+i<ch.length;i++)ch[st+i]+=0.45*Math.exp(-i/(sr*0.03))*Math.sin(2*Math.PI*(110-i/sr*500)*i/sr)};
  const hat=t=>{const st=Math.floor(t*sr);for(let i=0;i<sr*0.03&&st+i<ch.length;i++)ch[st+i]+=0.06*Math.exp(-i/(sr*0.006))*(Math.random()*2-1)};
  const notes=[];let lane=0;const hz=m=>440*Math.pow(2,(m-69)/12);
  for(let step=0;;step++){
    const t=1.5+step*spb*0.5;if(t>dur-1.5)break;
    const bar=Math.floor(step/8),pos=step%8,sec=bar<4?'intro':bar<12?'verse':bar<16?'build':'chorus',chord=prog[bar%4];
    if(pos%2===0)kick(t);hat(t);
    const isBeat=pos%2===0;
    if(sec!=='intro'||isBeat)tone(t,hz(chord[pos%3]+12),pos===0&&sec==='chorus'?spb*1.5:0.18,isBeat?0.2:0.11);
    if(pos===0)tone(t,hz(chord[0]-12),spb*1.8,0.16);
    let want=isBeat;if(d.sub>=2&&sec!=='intro')want=want||pos%4===3;if(d.sub>=4&&(sec==='chorus'||sec==='build'))want=true;
    if(diffKey==='easy'&&sec==='intro')want=pos%4===0;
    if(!want)continue;
    lane=(lane+(pos%3===0?2:1))%4;
    const n={t,lane,accent:pos===0,hit:false,missed:false};
    if(pos===0&&sec==='chorus'&&bar%2===0)n.end=t+spb*1.4;
    if(pos===0&&sec==='verse'&&bar%4===3&&diffKey!=='easy')n.end=t+spb;
    notes.push(n);
    if(d.dbl&&pos===4&&sec==='chorus')notes.push({t,lane:(lane+2)%4,hit:false,missed:false});
  }
  return {buf,notes,dur};
}
// Notes on a musical grid for a song we can play but not decode (e.g. AnimeThemes .ogg,
// which the browser plays via <audio> but blocks fetch+decodeAudioData on). We can't read
// its real beats, so we lay a comfortable, steady beat. Density is set per difficulty by a
// fixed gap between notes (not by subdividing a fast tempo), so Normal stays playable.
function rhBuildGrid(dur,diffKey){
  // seconds between notes: Easy relaxed, Normal moderate, Hard busier
  const gap={easy:0.60,normal:0.42,hard:0.30}[diffKey]||0.42;
  const d=RH_DIFF[diffKey]||RH_DIFF.normal;
  const intro=4.0;                       // let the song's opening play before notes begin
  const notes=[];let lane=0,lastLane=-1,same=0,k=0;
  for(let t=intro;t<dur-1.0;t+=gap,k++){
    // sparser during the first ~10s (usually the instrumental intro before vocals)
    if(t<intro+8&&k%2===1)continue;
    lane=(lane+1+(k%3===0?1:0))%4;
    if(lane===lastLane&&++same>=2){lane=(lane+1)%4;same=0}else if(lane!==lastLane)same=0;
    const n={t,lane,accent:k%8===0,hit:false,missed:false};
    if(d.hold&&k%12===6)n.end=t+gap*2.2;   // occasional long note
    notes.push(n);lastLane=lane;
  }
  return notes;
}
function rhLoopBuffer(ctx,abuf,minDur){
  if(abuf.duration>=minDur)return abuf;
  const reps=Math.ceil(minDur/abuf.duration),len=abuf.length,out=ctx.createBuffer(abuf.numberOfChannels,len*reps,abuf.sampleRate),fade=Math.floor(abuf.sampleRate*0.04);
  for(let c=0;c<abuf.numberOfChannels;c++){const src=abuf.getChannelData(c),dst=out.getChannelData(c);for(let r=0;r<reps;r++){dst.set(src,r*len);for(let i=0;i<fade;i++){dst[r*len+i]*=i/fade;dst[r*len+len-1-i]*=i/fade}}}
  return out;
}
// Timing calibration: play steady beeps, the user taps with each; the average lateness
// becomes the audio offset so notes line up with what they hear.
async function rhCalibrate(){
  if(RH._cal)return;
  const ctx=new (window.AudioContext||window.webkitAudioContext)();
  try{await ctx.resume()}catch{}
  const bpm=120,spb=60/bpm,lead=ctx.currentTime+0.6,beats=12,t0=performance.now();
  const beatTimes=[];                 // audible beat moments in performance-clock ms
  for(let i=0;i<beats;i++){
    const at=lead+i*spb;
    const osc=ctx.createOscillator(),g=ctx.createGain();
    osc.frequency.value=1000;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(0.3,at+0.005);g.gain.exponentialRampToValueAtTime(0.001,at+0.08);
    osc.connect(g).connect(ctx.destination);osc.start(at);osc.stop(at+0.1);
    // map the audio-context time to the performance clock the taps use
    const perfAt=t0+(at-ctx.currentTime)*1000+(performance.now()-t0);
    beatTimes.push(at);
  }
  const taps=[];
  const onTap=e=>{if(e.key&&!['d','f','j','k','D','F','J','K',' '].includes(e.key))return;taps.push(ctx.currentTime)};
  window.addEventListener('keydown',onTap);
  document.addEventListener('pointerdown',onTap);
  RH._cal=true;RH.msg='🎯 Calibrating… tap D (or tap the screen) on every beep.';arcPage();
  await new Promise(r=>setTimeout(r,(lead-ctx.currentTime+beats*spb+0.4)*1000));
  window.removeEventListener('keydown',onTap);document.removeEventListener('pointerdown',onTap);
  RH._cal=false;
  // For each tap, find the nearest beep; lateness = tap - beep (seconds)
  const diffs=[];
  for(const tp of taps){let best=9,bd=9;for(const b of beatTimes){const d=tp-b;if(Math.abs(d)<Math.abs(bd)&&Math.abs(d)<spb*0.6){bd=d;}}if(Math.abs(bd)<spb*0.6)diffs.push(bd)}
  try{ctx.close()}catch{}
  if(diffs.length<4){RH.msg='Not enough taps — try Calibrate again and tap on each beep.';return arcPage()}
  diffs.sort((x,y)=>x-y);const med=diffs[Math.floor(diffs.length/2)];     // median lateness, seconds
  // You tapped `med` seconds after the beep → notes should come that much earlier.
  RH.offset=Math.max(-150,Math.min(150,Math.round(med*1000)));
  RH._userOffset=true;
  ls.set('amlq-rh-off',RH.offset);ls.set('amlq-rh-offset-manual',true);
  RH.msg=`✓ Calibrated: notes set ${Math.abs(RH.offset)} ms ${RH.offset>0?'earlier':'later'}.`;
  arcPage();
}
// Device check: tells the user if their browser/device can run the rhythm game well —
// sound support, audio delay (latency), clock accuracy, and anime-song (.ogg) playback.
async function rhDeviceCheck(){
  if(RH.checking)return;
  RH.checking=true;RH.checkOpen=true;RH.check=null;RH.checkVerdict='';arcPage();
  const res=[];
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC){
    res.push({name:'Sound engine',ok:false,detail:'This browser has no Web Audio. The rhythm game cannot play here.'});
    RH.check=res;RH.checkVerdict='Your browser cannot run the game. Try Chrome, Edge or Safari.';RH.checking=false;return arcPage();
  }
  res.push({name:'Sound engine',ok:true,detail:'Web Audio is supported.'});
  let ctx;try{ctx=new AC();await ctx.resume().catch(()=>{})}catch{}
  let latMs=0;
  if(ctx){
    latMs=Math.round(((ctx.outputLatency||ctx.baseLatency||0))*1000);
    const latOk=latMs<=120;
    res.push({name:'Audio delay',ok:latOk?true:null,
      detail:latMs>0?`About ${latMs} ms. ${latOk?'Low — notes line up well.':'A bit high — the game shifts notes to match, so it still plays in time.'}`
        :'Not reported by this browser. The game uses a safe default.'});
  }
  if(ctx){
    try{
      const t0=ctx.currentTime,p0=performance.now();
      await new Promise(r=>setTimeout(r,700));
      const dCtx=ctx.currentTime-t0,dPerf=(performance.now()-p0)/1000;
      const drift=Math.abs(dCtx-dPerf)*1000;
      res.push({name:'Timing clock',ok:drift<=60?true:null,
        detail:drift<=60?'Steady — taps will be judged fairly.':`Clock drifted ~${Math.round(drift)} ms. Timing may feel slightly loose.`});
    }catch{res.push({name:'Timing clock',ok:null,detail:'Could not measure.'});}
  }
  try{ctx&&ctx.close()}catch{}
  try{
    const sound=await rhLoadAudio('https://a.animethemes.moe/KimiNoNaWa-OP1.ogg',AbortSignal.timeout(8000),true).catch(()=>null);
    const ok=!!sound;
    if(sound)rhReleaseAudio(sound);
    res.push({name:'Anime songs',ok:ok?true:null,
      detail:ok?'Anime openings load and play full length.':'Could not load an anime song now — check your internet. Other songs still work.'});
  }catch{res.push({name:'Anime songs',ok:null,detail:'Could not test anime song playback.'});}
  const bad=res.some(r=>r.ok===false),warn=res.some(r=>r.ok===null);
  RH.checkVerdict=bad?'Some checks failed — the game may not run well here.'
    :warn?'Good to play. A couple of things could be smoother, noted above.'
    :'All good — your device runs the rhythm game well.';
  RH.check=res;RH.checking=false;arcPage();
}
// Circle (osu-style) mode: give each note a spot on the field (0..1), spaced from the
// last one so circles don't stack. Holds become plain taps here.
function rhPlaceCircles(notes){
  let px=0.5,py=0.5,ang=Math.random()*Math.PI*2;
  for(const n of notes){
    delete n.end;
    // step a random-ish distance in a turning direction, bounce off the margins
    ang+=(Math.random()-0.5)*2.2;
    const step=0.18+Math.random()*0.16;
    let x=px+Math.cos(ang)*step,y=py+Math.sin(ang)*step;
    if(x<0.12||x>0.88){ang=Math.PI-ang;x=Math.max(0.12,Math.min(0.88,x))}
    if(y<0.14||y>0.86){ang=-ang;y=Math.max(0.14,Math.min(0.86,y))}
    n.cx=x;n.cy=y;px=x;py=y;
  }
}
function rhReleaseAudio(el){
  el.pause();el.removeAttribute('src');el.load();
}
function rhLoadAudio(url,signal,probe=false){
  const el=new Audio();
  if(probe)el.dataset.rhythmProbe='';
  el.preload='auto';
  return new Promise((resolve,reject)=>{
    const finish=(error)=>{
      clearTimeout(timer);
      el.oncanplay=null;el.onerror=null;
      signal?.removeEventListener('abort',abort);
      if(error){rhReleaseAudio(el);reject(error)}
      else resolve(el);
    };
    const abort=()=>finish(signal.reason);
    const timer=setTimeout(()=>finish(new Error('The song took too long to load.')),15000);
    if(signal?.aborted){abort();return}
    signal?.addEventListener('abort',abort,{once:true});
    el.oncanplay=()=>finish();
    el.onerror=()=>finish(new Error('Could not load this song. Try another.'));
    el.src=url;
  });
}
async function rhPrepareTrack(track,ctx,diff,{signal,probe=false}={}){
  let abuf;
  try{
    let data;
    if(track.file)data=await track.file.arrayBuffer();
    else{
      const response=await fetch(track.src,{credentials:'omit',signal:requestSignal(AbortSignal.timeout(15000),signal)});
      if(!response.ok)throw new Error('Could not fetch the audio clip.');
      data=await response.arrayBuffer();
    }
    abuf=await ctx.decodeAudioData(data);
  }catch(error){
    if(signal?.aborted||error?.name==='TimeoutError')throw error;
    if(track.file)throw new Error('Could not read that audio file. Try another.');
    const el=await rhLoadAudio(track.src,signal,probe);
    const dur=Number.isFinite(el.duration)&&el.duration>5?el.duration:90;
    return {el,dur,notes:rhBuildGrid(dur,diff)};
  }
  signal?.throwIfAborted();
  if(!track.file)abuf=rhLoopBuffer(ctx,abuf,62);
  const notes=rhBuildChart(abuf,diff);
  if(notes.length<8)throw new Error('Could not detect clear beats in this clip. Try another song.');
  return {abuf,notes,dur:abuf.duration};
}
async function rhProbeSong(song){
  const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!Offline||!(window.AudioContext||window.webkitAudioContext))return {status:'fail',reason:'Web Audio is unavailable in this browser.'};
  try{
    const title=kkSongName(kkClean(song.title));
    const artist=song.artist||'';
    const match=track=>
      [track.title,track.native].some(name=>name&&kkSongName(kkClean(name))===title)&&
      (!artist||kkVideoArtistMatches(artist,track.artist)||kkVideoArtistMatches(track.artist,artist)||
        kkCredits(artist).some(credit=>kkCredits(track.artist).includes(credit)));
    const region=song.store||(song.cat==='Anime/J-Pop'?'jp':song.cat==='K-Pop'?'kr':'us');
    const primary=[kkClean(song.title),artist].filter(Boolean).join(' ');
    const queries=[[song.rhythmQuery||primary,region,true],[song.rhythmQuery?primary:kkClean(song.title),region==='us'?'sg':'us',false]];
    let matches=[], interrupted=false;
    for(const [query,country,themes] of queries){
      try{
        const results=await rhFindTracks(query,{alternateRecordings:true,country,themes});

        matches=results.filter(match);
        if(matches.length)break;
      }catch(error){
        if(!error.transient)throw error;
        interrupted=true;
      }
    }
    if(!matches.length && interrupted)return {status:'pending',transient:true,reason:'Search unavailable. Retry later.'};
    if(!matches.length)return {status:'fail',reason:'No matching Rhythm audio found on Apple Music or AnimeThemes.'};

    const ctx=new Offline(1,1,44100);
    let fallback,reason;
    for(const track of matches.slice(0,2)){
      try{
        const {el,notes}=await rhPrepareTrack(track,ctx,'normal',{probe:true});
        if(!el)return {status:'ready',reason:`Beat chart verified on Normal · ${notes.length} notes · ${track.full?'full track':'looped preview'}`,track};
        rhReleaseAudio(el);
        fallback||={status:'warn',reason:'Audio loads with a generated timing grid.',track};
      }catch(error){
        reason=error?.name==='TimeoutError'?'The audio clip took too long to load.':error?.message;
      }
    }
    return fallback||{status:'fail',reason:reason||'Could not verify this audio clip.'};
  }catch(error){
    return {status:'fail',reason:error?.message||'Could not check Rhythm audio.'};
  }
}
async function rhStart(track,diff=RH.diff){
  rhStop();
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC){RH.msg='Web Audio is unavailable in this browser.';return arcPage()}
  const ctx=new AC(),loading=RH.loading={ctx,abort:new AbortController()};
  RH.track=track;RH.result=null;RH.msg='';arcPage();
  const active=()=>RH.loading===loading&&VIEW==='arcade'&&ARC.game==='rhythm';
  try{
    await ctx.resume();
    if(!active())return;
    // Auto-sync: if the user hasn't calibrated, use the device's own audio output delay
    // so notes line up with what you hear — the same idea as the music/lyric auto-sync.
    if(!RH._userOffset){
      const lat=(ctx.outputLatency||ctx.baseLatency||0)*1000;
      if(lat>0&&lat<300)RH.offset=Math.round(lat);
    }

    let abuf,notes,dur,src,el,t0;
    if(track.demo){
      const demo=rhBuildDemo(ctx,diff);
      abuf=demo.buf;notes=demo.notes;dur=demo.dur;
    }else{
      ({abuf,notes,dur,el}=await rhPrepareTrack(track,ctx,diff,{signal:loading.abort.signal}));
      if(!active()){if(el)rhReleaseAudio(el);return}
    }
    if(el){
      // The game clock IS the song's own currentTime (see rhTime), so notes can never run
      // ahead of the music. The grid's intro gives the lead-in. Start the song now.
      t0=0;
      el.currentTime=0;
      try{await el.play()}
      catch(error){rhReleaseAudio(el);throw error}
      if(!active()){rhReleaseAudio(el);return}
    }else{
      src=ctx.createBufferSource();
      src.buffer=abuf;src.connect(ctx.destination);
      t0=ctx.currentTime+2.1;
      src.start(t0);
    }
    RH.msg='';
    RH.loading=null;
    const mode=RH.mode;
    if(mode==='circles')rhPlaceCircles(notes);
    RH.run={ctx,src,el,t0,dur,notes,diff,mode,score:0,combo:0,maxCombo:0,perfect:0,great:0,good:0,miss:0,hp:100,held:[null,null,null,null],holdsOk:0,holds:mode==='circles'?0:notes.filter(n=>n.end).length,
      cursor:0,flash:[-Infinity,-Infinity,-Infinity,-Infinity],bursts:[],judge:null,raf:0};
    arcPage();
    app.querySelector('.rh-stage')?.scrollIntoView({block:'start'});
    if(document.hidden)void rhPause(true);
    else RH.run.raf=requestAnimationFrame(rhLoop);
  }catch(e){
    if(active()){
      rhStop();
      RH.msg=e?.name==='TimeoutError'?'The audio clip took too long to load.':e?.message||'Could not start song.';
      arcPage();
    }
  }finally{
    if(RH.loading===loading)rhStop();
  }
}
window.rhythmAnalytics={
  findTracks:rhFindTracks,
  checkSong:rhProbeSong,
  play(track){arcOpen('rhythm');return rhStart(track)}
};
