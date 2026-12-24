/* ---------- Export / import / shared ---------- */
const PFMT='revision-quiz-project';
function cleanProj(o){
  if(!o||o.format!==PFMT||typeof o.name!=='string'||!Array.isArray(o.labs)||!Array.isArray(o.qs))return null;
  const labs=o.labs.filter(l=>Array.isArray(l)&&typeof l[0]==='string'&&typeof l[1]==='string').map(l=>[l[0].slice(0,12),l[1].slice(0,80)]);
  const codes=new Set(labs.map(l=>l[0]));
  const qs=o.qs.flatMap(x=>{const q=parseQs([x])[0],web=cleanWebReference(x?.web);return q&&codes.has(q.l)?[{...q,...(x.generated===true?{generated:true}:{}),...(web?{web}:{})}]:[]});
  if(!labs.length||!qs.length)return null;
  const files={};labs.forEach(([c])=>{const f=o.files&&o.files[c];if(typeof f==='string')files[c]=f.slice(0,30000)});
  const id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
  return{id,name:o.name.slice(0,60),labs,qs:qs.map((q,i)=>Object.assign(q,{id:q.l+'-'+id+i,t:q.t==='s'?'s':'m'})),files};
}

/* Local study audio is kept in this browser, outside quiz and account sync. */
const musicAudio=new Audio();
musicAudio.preload='metadata';
const music={tracks:[],id:null,url:null,loaded:false,busy:false,local:true,message:'',db:null,queueActive:false};
const youtube={api:null,session:null};
const MUSIC_YOUTUBE_KEY='rq-music-youtube-key';
const musicSearch={query:'',results:[],message:'',request:null};
const isMusicVideo=track=>!!(track?.videoId||track?.playlistId);
function musicPlaylistCanStep(direction){
  if(!musicTrack()?.playlistId||!youtube.session?.ready)return false;
  const player=youtube.session.player;
  const index=player.getPlaylistIndex?.(),target=index+direction;
  return index>=0&&target>=0&&target<(player.getPlaylist?.()?.length||0);
}
var MUSICOPEN=false;
const MUSIC_LAST='rq-music-current';
const LAPTOP_MUSIC_KEY='rq-laptop-music-code';
const HELPER_ON='rq-music-helper-on';
const laptopMusic={on:!!ls.get(HELPER_ON,false),checked:false,found:false,code:ls.get(LAPTOP_MUSIC_KEY,''),timer:null,controller:null,track:null,at:0,version:0,tick:null};
const musicTrack=()=>music.tracks.find(track=>track.id===music.id);
const MUSIC_IC={prev:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2.2v14H6zM19 5.6v12.8c0 .8-.9 1.3-1.6.8L8.7 12.8a1 1 0 0 1 0-1.6l8.7-6.4c.7-.5 1.6 0 1.6.8z"/></svg>',
  play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.7v12.6c0 .8.9 1.3 1.6.8l9.4-6.3a1 1 0 0 0 0-1.6L9.6 4.9C8.9 4.4 8 4.9 8 5.7z"/></svg>',
  pause:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>',
  next:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.8 5H18v14h-2.2zM5 5.6v12.8c0 .8.9 1.3 1.6.8l8.7-6.4a1 1 0 0 0 0-1.6L6.6 4.8C5.9 4.3 5 4.8 5 5.6z"/></svg>',
  pin:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4l5 5-3 1-4 4 1 4-2 2-4-4-4 4M7 13l4 4"/></svg>',
  expand:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>'};
/* play/pause is an icon; its label stays for screen readers */
/* after Play/Pause, Windows or Spotify can report the old state for a moment: keep the new state for up to 3 s so the icon doesn't flip back */ function playHold(h,t){if(!h||!t)return null;if(Date.now()-h.at>3000||t.title!==h.title||!!t.playing===h.want)return null;t.playing=h.want;return h}
function musicPlayBtn(el,playing){if(!el)return;const k=playing?'pause':'play';if(el.dataset.ic!==k){el.innerHTML=MUSIC_IC[k];el.dataset.ic=k}el.setAttribute('aria-label',playing?'Pause':'Play');el.title=playing?'Pause':'Play'}
/* full songs: search YouTube through free public Invidious servers (no key); the first one that answers wins */
const INV_HOSTS=['invidious.f5.si','inv.tux.pizza','invidious.privacyredirect.com'];
async function invidiousSearch(q,signal){
  for(const host of INV_HOSTS){
    try{
      const r=await fetch('https://'+host+'/api/v1/search?'+new URLSearchParams({q,type:'video',sort_by:'relevance'}),{credentials:'omit',signal:AbortSignal.any([signal,AbortSignal.timeout(7000)])});
      if(!r.ok)continue;
      const d=await r.json();if(!Array.isArray(d))continue;
      const out=d.filter(v=>v&&v.type==='video'&&/^[A-Za-z0-9_-]{11}$/.test(v.videoId||'')&&!v.liveNow&&v.lengthSeconds>=60&&v.lengthSeconds<=900).slice(0,12)
        .map(v=>{const title=String(v.title||'').slice(0,160),artist=String(v.author||'').replace(/\s*-\s*Topic$/,'').slice(0,80);
          return {videoId:v.videoId,customName:true,title,artist,len:musicTime(v.lengthSeconds),thumb:'https://i.ytimg.com/vi/'+v.videoId+'/mqdefault.jpg',name:[title,artist].filter(Boolean).join(' · ').slice(0,220)}});
      if(out.length)return out;
    }catch(e){if(signal.aborted)throw e}
  }
  return null;
}
const musicIndex=()=>music.tracks.findIndex(track=>track.id===music.id);
const nextMusicTrack=()=>music.tracks[musicIndex()+1];
const musicPlaying=()=>isMusicVideo(musicTrack())?youtube.session?.state===1:!musicAudio.paused&&!musicAudio.ended;
const musicFinished=()=>isMusicVideo(musicTrack())?youtube.session?.state===0:musicAudio.ended;

const MUSIC_HELPER_LOCAL='%USERPROFILE%\\OneDrive\\Desktop\\My Work\\Personal Project\\Website\\LockInLah\\tools\\LockInLah-Music.exe';
function laptopMusicCard(){
  const {on,found,checked}=laptopMusic;
  const st=!on?'Spotify, YouTube or any app on this laptop':found?'Connected to this laptop':checked?'Waiting for the music helper…':'Checking for the music helper…';
  const btn=!on?'<button class="chip" data-music="helper-connect">Connect</button>':`<button class="chip" data-music="helper-off">${found?'Disconnect':'Cancel'}</button>`;
  const steps=on&&!found&&checked?`<details class="helper-steps" id="laptop-music-help" open><summary>Run the music helper (Windows)</summary>
    <div class="helper-steps-body">
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <button type="button" class="btn" style="min-height:38px;padding:6px 14px;font-size:13.5px" data-music="helper-copy-cmd">${ic('copy')} Copy Win+R run command</button>
      </div>
      <ol>
        <li><span>Click <b>Copy Win+R run command</b>, press <b>Win + R</b>, paste (<b>Ctrl + V</b>), and press <b>Enter</b>.</span></li>
        <li><span>Choose <b>Yes</b> when asked to start with Windows so it runs automatically next time you boot.</span></li>
        <li><span>If your browser asks to look for devices on your local network, click <b>Allow</b>.</span></li>
      </ol>
      <p class="helper-steps-note">Path: <code>\\LockInLah\\tools\\LockInLah-Music.exe</code> · Runs quietly near the clock and only shares song title, artist &amp; playback time.</p>
    </div></details>`:'';
  return `<div class="msrc${found?' on':''}"><span class="msrc-ic" aria-hidden="true">💻</span><div class="msrc-t"><b>This laptop</b><span id="laptop-music-status" class="mut" role="status">${st}</span></div>${btn}</div>${steps}`;
}
function laptopMusicFound(found){
  const changed=found!==laptopMusic.found||!laptopMusic.checked;
  laptopMusic.found=found;laptopMusic.checked=true;
  if(found&&!ls.get(HELPER_ON,false))ls.set(HELPER_ON,true);
  if(changed&&musicWatchOK()&&!music.busy)drawMusic();
}
function helperConnect(on){
  laptopMusic.on=on;ls.set(HELPER_ON,on);laptopMusic.checked=false;laptopMusic.found=false;
  stopLaptopMusicCheck();
  if(!on&&laptopMusic.track){laptopMusic.track=null}
  drawMusic();if(on)watchLaptopMusic();
}

function laptopMusicStatus(text){
  const status=document.getElementById('laptop-music-status');
  if(status&&status.textContent!==text)status.textContent=text;
}

function stopLaptopMusicCheck(){
  clearTimeout(laptopMusic.timer);laptopMusic.timer=null;
  const controller=laptopMusic.controller;laptopMusic.controller=null;controller?.abort();
}

function watchLaptopMusic(){
  if(!musicWatchOK()||document.hidden){stopLaptopMusicCheck();return}
  if(!laptopMusic.on||laptopMusic.controller||laptopMusic.timer!==null)return;
  pollLaptopMusic();
}

async function pollLaptopMusic(){
  const controller=new AbortController();laptopMusic.controller=controller;
  const timeout=setTimeout(()=>controller.abort(),3500);
  let interval=1500;
  try{
    const response=await fetch('http://127.0.0.1:8767/now-playing',{
      headers:laptopMusic.code?{Authorization:'Bearer '+laptopMusic.code}:{},signal:controller.signal,cache:'no-store',credentials:'omit',redirect:'error'
    });
    if(laptopMusic.controller!==controller)return;
    if(response.status===401){laptopMusic.track=null;laptopMusicFound(false);laptopMusicStatus('Your music helper is an old version. Close its window and download the new one below.');interval=8000;updateMusicControls();return}
    if(!response.ok)throw new Error('Unavailable');
    const {track,unavailable}=await response.json();
    if(laptopMusic.controller!==controller)return;
    laptopMusicFound(true);
    laptopMusic.track=track&&typeof track.title==='string'?track:null;laptopMusic.at=Date.now();
    /* just after a seek Windows can still report the old time: keep the new spot for up to 3 s so the bar doesn't jump back */
    laptopMusic.playHold=playHold(laptopMusic.playHold,laptopMusic.track);{const h=laptopMusic.hold,lt=laptopMusic.track;if(h&&lt){const age=(Date.now()-h.at)/1000,want=h.pos+(lt.playing?age:0);if(age>3||lt.title!==h.title||Math.abs((lt.position||0)-want)<=2)laptopMusic.hold=null;else lt.position=want}}
    if(track&&typeof track.title==='string'){
      laptopMusicStatus('Connected to this laptop');
    }else laptopMusicStatus(unavailable?'Windows media information is temporarily unavailable.':'Connected. No track reported by Windows.');
    updateMusicControls();
  }catch{
    if(laptopMusic.controller!==controller)return;
    interval=2000;laptopMusicFound(false);
    if(laptopMusic.track){laptopMusic.track=null;updateMusicControls()}

  }finally{
    clearTimeout(timeout);
    if(laptopMusic.controller===controller){
      laptopMusic.controller=null;
      if(musicWatchOK()&&!document.hidden&&laptopMusic.on)laptopMusic.timer=setTimeout(()=>{laptopMusic.timer=null;watchLaptopMusic()},interval);
    }
  }
}
document.addEventListener('visibilitychange',watchLaptopMusic);

