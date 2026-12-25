/* ----- K Sing "Music only": keeps the song and takes the singer out, so you sing it yourself. -----
   A file or preview: the singer is mixed the same into the left and right side, so taking one side from the other removes them (bass is kept).
   A YouTube song: its sound cannot be changed from here, so a karaoke version of the same song is looked for instead. */
function kkSound(run){
  if(run.sound)return run.sound;
  const media=run.element,AC=window.AudioContext||window.webkitAudioContext;
  /* sound from another site that does not allow this would go silent, so leave it alone */
  if(!media||!AC||!media.crossOrigin&&!/^(?:blob|data):/.test(media.src)&&!media.src.startsWith(location.origin+'/'))return null;
  try{
    const ctx=new AC(),src=ctx.createMediaElementSource(media),dry=ctx.createGain(),wet=ctx.createGain(),split=ctx.createChannelSplitter(2);
    const side=ctx.createGain(),flip=ctx.createGain(),low=ctx.createBiquadFilter(),low2=ctx.createBiquadFilter(),half=ctx.createGain(),sideAn=ctx.createAnalyser(),midAn=ctx.createAnalyser();
    src.connect(dry).connect(ctx.destination);
    src.connect(split);side.gain.value=.9;flip.gain.value=-1;split.connect(side,0);split.connect(flip,1);flip.connect(side);side.connect(wet);
    low.type=low2.type='lowpass';low.frequency.value=low2.frequency.value=130;half.gain.value=.5;split.connect(half,0);split.connect(half,1);half.connect(low).connect(low2).connect(wet);wet.gain.value=0;wet.connect(ctx.destination);
    sideAn.fftSize=midAn.fftSize=2048;side.connect(sideAn);half.connect(midAn);
    void ctx.resume();run.sound={ctx,src,dry,wet,sideAn,midAn,on:false};return run.sound;
  }catch{return null}
}
const kkLevel=an=>{const b=new Float32Array(an.fftSize);an.getFloatTimeDomainData(b);return Math.sqrt(b.reduce((s,x)=>s+x*x,0)/b.length)};
const KK_NO_SINGER=/karaoke|instrumental|off[\s-]?vocal|backing track|no vocals?|カラオケ|オフボーカル|伴奏|노래방|\binst\b|\bMR\b/i;
function kkPickMusicOnly(track,videos){
  const names=[track.title,track.native].filter(Boolean).flatMap(t=>[kkSongName(kkClean(t)),kkSongName(kkShortTitle(t))]).filter(n=>n.length>1),by=kkCredits(track.artist);let best=null;
  videos.forEach((v,order)=>{
    const text=String(v?.title||''),long=awSecs(v?.len);
    if(!/^[\w-]{11}$/.test(v?.id||'')||long<55||long>900||!KK_NO_SINGER.test(text)||/tutorial|lesson|\bpiano\b|\bguitar\b|music box|8d|slowed|sped up|nightcore|1\s*hour/i.test(text)||!names.some(n=>kkSongName(text).includes(n)))return;
    if(track.dur>60&&Math.abs(long-track.dur)>track.dur*.3)return;
    const score=(by.some(c=>(kkArtistKey(text)+' '+kkArtistKey(v.ch)).includes(c))?4:0)+(track.dur?Math.max(0,3-Math.abs(long-track.dur)/8):0)-order*.1;
    if(!best||score>best.score)best={id:v.id,duration:long,score};
  });
  return best;
}
async function kkMusicOnly(button){
  const run=KK.run,track=KK.track,say=t=>{const s=document.getElementById('kk-voice-status');if(s&&KK.run===run)s.textContent=t};if(!run?.video||button.disabled)return;
  if(track.sung){const sung=track.sung;kkStop();KK.track=sung;void kkFindLyrics(sung);return kkStartVideo(sung)}
  if(run.element){
    const s=kkSound(run);if(!s){say('The singer cannot be taken out of this song.');return}
    s.on=!s.on;const t=s.ctx.currentTime;void s.ctx.resume();s.dry.gain.setTargetAtTime(s.on?0:1,t,.05);s.wet.gain.setTargetAtTime(s.on?1:0,t,.05);
    button.classList.toggle('on',s.on);button.setAttribute('aria-pressed',s.on);say(s.on?'The singer is turned down. A little may still be heard.':'');clearTimeout(run.monoTimer);
    /* the same sound on both sides means nothing would be left */
    if(s.on)run.monoTimer=setTimeout(()=>{if(KK.run===run&&s.on&&!run.element.paused&&kkLevel(s.midAn)>.01&&kkLevel(s.sideAn)<kkLevel(s.midAn)*.03){kkMusicOnly(button);say('This recording has the singer and the music on one track, so they cannot be split.')}},2500);
    return;
  }
  if(!mgProxy()||!track.title){say('No karaoke version was found.');return}
  button.disabled=true;say('Looking for a karaoke version…');let found=null;
  const artist=String(track.artist||'').split(/\s*[&＆,，、《(（]\s*/)[0].trim(),title=kkShortTitle(kkClean(track.title));
  try{const skip=new Set();for(const q of [`${title} ${artist} karaoke instrumental`,`${kkClean(track.native||track.title)} カラオケ off vocal`]){const videos=await kkSearchVideos(q);for(let i=0;i<3&&!found;i++){const pick=kkPickMusicOnly(track,videos.filter(v=>!skip.has(v?.id)));if(!pick)break;if(await kkCanEmbed(pick.id))found=pick;else skip.add(pick.id)}if(found||KK.run!==run)break}}catch{say('The search did not answer. Try again.');button.disabled=false;return}
  if(KK.run!==run)return;button.disabled=false;
  if(!found){say('No karaoke version was found for this song.');return}
  const next={...kkOfficialPlayback(track.fullCandidate||track,found,{}),sung:track};delete next.fullCandidate;delete next.attemptedRecordings;
  kkStop();KK.track=next;void kkFindLyrics(next);return kkStartVideo(next);
}
