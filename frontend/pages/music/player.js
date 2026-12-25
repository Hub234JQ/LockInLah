function loadYouTube(){
  if(window.YT?.Player)return Promise.resolve();
  if(youtube.api)return youtube.api;
  youtube.api=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    const previous=window.onYouTubeIframeAPIReady;
    const fail=()=>{
      clearTimeout(timer);script.remove();window.onYouTubeIframeAPIReady=previous;
      reject(new Error('YouTube could not load.'));
    };
    const timer=setTimeout(fail,12000);
    window.onYouTubeIframeAPIReady=()=>{clearTimeout(timer);window.onYouTubeIframeAPIReady=previous;resolve()};
    script.src='https://www.youtube.com/iframe_api';script.onerror=fail;document.head.append(script);
  }).catch(error=>{youtube.api=null;throw error});
  return youtube.api;
}

const YOUTUBE_WATCH_ORIGIN='https://www.youtube.com';
function youtubeFrame(id,endSeconds=0,karaoke=false){
  const iframe=document.createElement('iframe');
  const src=new URL('/embed/'+encodeURIComponent(id),YOUTUBE_WATCH_ORIGIN);
  src.searchParams.set('enablejsapi','1');src.searchParams.set('playsinline','1');
  src.searchParams.set('rel','0');src.searchParams.set('iv_load_policy','3');
  src.searchParams.set('modestbranding','1');   // less YouTube branding/UI clutter in the small box
  if(endSeconds)src.searchParams.set('end',endSeconds);
  // The music player has its own controls, so hide YouTube's own UI (like karaoke does).
  if(karaoke){src.searchParams.set('controls','0');src.searchParams.set('disablekb','1');src.searchParams.set('fs','0')}
  if(/^https?:$/.test(location.protocol))src.searchParams.set('origin',location.origin);
  iframe.src=src.href;iframe.title='YouTube player';iframe.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
  iframe.referrerPolicy='strict-origin-when-cross-origin';iframe.allowFullscreen=true;
  return iframe;
}

const MUSIC_POS_KEY='amlq-music-pos';
let musicLastPosSave=0;
function savedMusicPos(track){
  if(!track)return 0;
  const s=ls.get(MUSIC_POS_KEY,null);
  if(!s||!Number.isFinite(s.t)||s.t<2)return 0;
  if(s.id===track.id||(track.videoId&&s.videoId===track.videoId))return Math.floor(s.t);
  return 0;
}
function saveMusicPos(force=false){
  const now=Date.now();
  if(!force&&now-musicLastPosSave<2000)return;
  const track=musicTrack();
  if(!track)return;
  let t=0;
  if(isMusicVideo(track)){
    if(!youtube.session?.ready)return;
    t=Number(youtube.session.player?.getCurrentTime?.()||0);
  }else t=Number(musicAudio.currentTime||0);
  if(!Number.isFinite(t)||t<1)return;
  musicLastPosSave=now;
  ls.set(MUSIC_POS_KEY,{id:track.id,videoId:track.videoId||'',t:Math.floor(t)});
}
function clearSavedMusicPos(track){
  const s=ls.get(MUSIC_POS_KEY,null);
  if(!s)return;
  if(!track||s.id===track.id||(track.videoId&&s.videoId===track.videoId))ls.del(MUSIC_POS_KEY);
}
window.addEventListener('pagehide',()=>saveMusicPos(true));
window.addEventListener('beforeunload',()=>saveMusicPos(true));

function clearYouTube(){
  saveMusicPos(true);
  const session=youtube.session;
  youtube.session=null;
  if(session){clearTimeout(session.timer);clearInterval(session.clock);session.player?.destroy()}
  musicVideoBox().replaceChildren();
}

function pauseMusic(){
  saveMusicPos(true);
  musicAudio.pause();
  const session=youtube.session;
  if(!session)return;
  session.shouldPlay=false;
  if(session.ready&&(session.state===1||session.state===3)){
    session.state=2;session.player.pauseVideo();
  }
  clearInterval(session.clock);
}

async function playYouTube(track){
  if(!MUSICOPEN)await openMusic();
  if(!MUSICOPEN||music.id!==track.id)return;
  const existing=youtube.session;
  if(existing){existing.shouldPlay=true;if(existing.ready){existing.player.playVideo();existing.advert()}return}
  const resumeAt=savedMusicPos(track);
  const session={id:track.id,player:null,ready:false,shouldPlay:true,state:-1,timer:null,clock:null,resumeAt};
  /* YouTube says "not started" while an advert plays. The time still moves, so Pause must work and Skip must be pressable */
  session.advert=()=>{
    clearInterval(session.clock);let at=session.player.getCurrentTime?.()||0;
    session.clock=setInterval(()=>{
      const t=session.player.getCurrentTime?.()||0;
      if(youtube.session!==session){clearInterval(session.clock);return}
      if(session.player.getPlayerState?.()!==-1||t<=at+.2)return;
      clearInterval(session.clock);session.state=1;
      if(!MUSICOPEN){pauseMusic();return}
      musicVideoBox().classList.add('advert');music.message='An advert is playing. Press Skip on the video when it shows.';updateMusicControls();
    },350);
  };
  youtube.session=session;music.message='Loading YouTube…';updateMusicControls();
  const fail=message=>{
    if(youtube.session!==session)return;
    clearYouTube();music.message=message;updateMusicControls();
  };
  try{
    await loadYouTube();
    if(youtube.session!==session)return;
    const iframe=youtubeFrame(track.videoId||'videoseries',0,true);   // clean frame: no YouTube UI, the panel's own controls drive it
    if(track.playlistId||resumeAt>0){
      const url=new URL(iframe.src);
      if(track.playlistId){url.searchParams.set('list',track.playlistId);iframe.title='YouTube playlist'}
      if(resumeAt>0&&!track.playlistId)url.searchParams.set('start',String(resumeAt));
      iframe.src=url.href;
    }
    musicVideoBox().replaceChildren(iframe);
    session.timer=setTimeout(()=>fail('YouTube could not load. Try opening the video on YouTube.'),12000);
    session.player=new YT.Player(iframe,{events:{
      onReady:e=>{
        if(youtube.session!==session)return;
        clearTimeout(session.timer);session.ready=true;music.message='';
        if(session.resumeAt>0&&!track.playlistId){try{e.target.seekTo(session.resumeAt,true)}catch{}}
        if(MUSICOPEN&&session.shouldPlay)e.target.playVideo();else updateMusicControls();
      },
      onStateChange:e=>{
        if(youtube.session!==session)return;
        session.state=e.data;
        clearInterval(session.clock);musicVideoBox().classList.remove('advert');
        if(session.state===-1&&session.shouldPlay)session.advert();
        if(session.state===1){
          if(!MUSICOPEN){pauseMusic();return}
          const title=e.target.getVideoData?.()?.title;
          if(title&&!track.playlistId&&!track.customName)track.name=title;
          music.message='';session.clock=setInterval(()=>{updateMusicTime();saveMusicPos()},350);
        }else if(session.state===2){
          saveMusicPos(true);
        }else if(session.state===0){
          clearSavedMusicPos(track);
        }
        updateMusicControls();
        if(session.state===0&&MUSICOPEN&&nextMusicTrack()&&!musicPlaylistCanStep(1))setMusicTrack(nextMusicTrack(),true);
      },
      onAutoplayBlocked:()=>{
        if(youtube.session!==session)return;
        music.message='Press play in the YouTube video.';updateMusicControls();
      },
      onError:()=>{const nx=nextMusicTrack();if(youtube.session===session&&nx&&MUSICOPEN){clearYouTube();music.message='Skipped a video that cannot play here.';setMusicTrack(nx,true);return}fail('This video could not play here. Try opening it on YouTube.')}
    }});
  }catch{fail('YouTube could not load. Try opening the video on YouTube.')}
}

function musicDb(){
  if(!music.db)music.db=new Promise((resolve,reject)=>{
    const request=indexedDB.open('revision-quiz-music',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('tracks',{keyPath:'id'});
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(new Error('Music storage blocked'));
  });
  return music.db;
}

async function readMusic(){
  const db=await musicDb();
  return new Promise((resolve,reject)=>{
    const request=db.transaction('tracks','readonly').objectStore('tracks').getAll();
    request.onsuccess=()=>resolve(request.result.sort((a,b)=>a.position-b.position));
    request.onerror=()=>reject(request.error);
  });
}

async function writeMusic(put,remove){
  if(!music.local)return;
  try{
    const db=await musicDb();
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('tracks','readwrite');
      tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
      const store=tx.objectStore('tracks');
      put.forEach(track=>store.put(track));
      if(remove)store.delete(remove);
    });
  }catch{music.local=false}
}

function musicTime(seconds){
  if(!Number.isFinite(seconds))return '0:00';
  const total=Math.max(0,Math.floor(seconds));
  return `${Math.floor(total/60)}:${String(total%60).padStart(2,'0')}`;
}

function updateMusicTime(){
  const seek=document.getElementById('music-seek');
  if(!seek)return;
  if(laptopMode()){if(laptopMusic.dragging)return;const [pos,dur]=laptopPosition();seek.max=dur;seek.value=pos;seek.disabled=!dur||extTrack().source==='spotify'||extTrack().canSeek===false;const tx=`${musicTime(pos)} / ${musicTime(dur)}`;seek.setAttribute('aria-valuetext',tx);document.getElementById('music-time').textContent=tx;return}
  const player=youtube.session?.ready?youtube.session.player:null;
  const position=isMusicVideo(musicTrack())?(player?.getCurrentTime()||0):musicAudio.currentTime;
  const duration=isMusicVideo(musicTrack())?(player?.getDuration()||0):(Number.isFinite(musicAudio.duration)?musicAudio.duration:0);
  seek.max=duration;seek.value=position;seek.disabled=!duration;
  const time=`${musicTime(position)} / ${musicTime(duration)}`;
  seek.setAttribute('aria-valuetext',time);
  document.getElementById('music-time').textContent=time;
}

const HELPER_VIDEO_AUTOPLAY='rq-music-helper-video-autoplay';
const helperVideo={key:'',id:'',links:new Map(),attempted:false,lookup:null,message:''};
const helperVideoAutoplay=track=>ls.get(HELPER_VIDEO_AUTOPLAY,track.app==='YouTube Music'||!!youtubeId(track.url||''));
function updateHelperVideo(track){
  const area=document.getElementById('music-helper-video');
  if(!area)return;
  const supported=track&&['Chrome','Edge','Firefox','YouTube Music'].includes(track.app);
  const direct=supported?youtubeId(track.url||''):'';
  const key=supported?JSON.stringify([track.app,track.title,track.artist,direct]):'';
  const frame=document.getElementById('music-helper-player');
  if(helperVideo.key!==key){
    Object.assign(helperVideo,{key,id:'',attempted:false,lookup:null,message:''});
    frame.replaceChildren();
    document.getElementById('music-helper-link').value='';
    document.getElementById('music-helper-status').textContent='';
    document.getElementById('music-helper-link-box').open=false;
  }
  area.hidden=!key;
  if(!key)return;
  document.getElementById('music-helper-link-box').hidden=true;
  document.getElementById('music-helper-watch')?.classList.add('ext-off');
  const auto=helperVideoAutoplay(track);
  document.getElementById('music-helper-autoplay').checked=auto;
  helperVideo.id=helperVideo.links.get(key)||direct;
  if(auto&&track.playing){
    if(helperVideo.id)playHelperVideo();
    else if(!helperVideo.attempted)findHelperVideo(true);
  }
  if(frame.firstChild&&!musicIsPinned())document.getElementById('music-art').hidden=true;
  document.getElementById('music-helper-play').hidden=!helperVideo.id||!!frame.firstChild;
  const link=document.getElementById('music-helper-watch');
  link.hidden=!helperVideo.id;
  if(helperVideo.id)link.href='https://music.youtube.com/watch?v='+helperVideo.id;
  document.getElementById('music-helper-status').textContent=helperVideo.message;
}
async function findHelperVideo(automatic=false){
  const {key}=helperVideo,track=laptopMusic.track;
  if(!MUSICOPEN||!track||!key)return;
  const show=message=>{
    helperVideo.message=message;
    const status=document.getElementById('music-helper-status');
    if(status)status.textContent=message;
  };
  const manual=automatic?'':document.getElementById('music-helper-link').value.trim();
  if(manual){
    const id=youtubeId(manual);
    if(!id){show('Paste a YouTube Music or YouTube video link.');return}
    helperVideo.lookup=null;
    helperVideo.links.set(key,id);show('');
    updateHelperVideo(track);playHelperVideo(true);
    return;
  }
  if(helperVideo.lookup)return;
  helperVideo.attempted=true;
  const parsed=kkYouTubeSong({title:track.title,author:track.artist});
  const title=parsed.title,artist=parsed.artist||track.artist;
  if(!artist){show('Paste the video link from YouTube Music.');return}
  const request=helperVideo.lookup={};
  const current=()=>MUSICOPEN&&helperVideo.lookup===request&&helperVideo.key===key;
  show('Looking for a matching video…');
  try{
    const id=await recordingYouTube({title,artist},current);
    if(!current())return;
    if(!id){show('No matching video link found. Paste the link from YouTube Music.');return}
    helperVideo.links.set(key,id);show('');
    updateHelperVideo(laptopMusic.track);
    if(!automatic)playHelperVideo(true);
  }catch{
    if(current())show('Video lookup is unavailable. Paste the link from YouTube Music.');
  }finally{
    if(helperVideo.lookup===request)helperVideo.lookup=null;
  }
}
function playHelperVideo(focus=false){
  if(!helperVideo.id)return;
  const frame=document.getElementById('music-helper-player');
  if(frame.firstChild?.dataset.videoId===helperVideo.id){
    if(focus)frame.firstChild.focus();
    return;
  }
  const iframe=youtubeFrame(helperVideo.id);
  const src=new URL(iframe.src);
  src.searchParams.set('autoplay','1');
  src.searchParams.set('mute','1');
  iframe.src=src.href;
  iframe.dataset.videoId=helperVideo.id;
  iframe.title='YouTube Music video';
  frame.replaceChildren(iframe);
  if(!musicIsPinned())document.getElementById('music-art').hidden=true;
  document.getElementById('music-helper-play').hidden=true;
  if(focus){document.getElementById('music-helper-link-box').open=false;iframe.focus()}
}
/* bigger YouTube thumbnails: maxres when it exists, else hq (sharper than the 320 px mq) */
const hiThumb=u=>String(u).replace(/\/(mq)?default\.jpg$/,'/hqdefault.jpg');
document.addEventListener('load',e=>{const a=e.target;if(a.id!=='music-art')return;if(/maxresdefault/.test(a.src)&&a.naturalWidth<=120)a.src=a.src.replace('maxresdefault','hqdefault')},true);
document.addEventListener('error',e=>{const a=e.target;if(a.id!=='music-art')return;if(/maxresdefault/.test(a.src))a.src=a.src.replace('maxresdefault','hqdefault');else a.hidden=true},true);
var musicSearchOpen=false;
document.addEventListener('click',e=>{if(!e.target.closest('[data-mq-show]'))return;musicSearchOpen=true;updateMusicControls();document.querySelector('#music-search-form input')?.focus()});
function updateMusicControls(){
  const current=musicTrack(),next=nextMusicTrack();
  musicVideoBox().hidden=!MUSICOPEN||!youtube.session||laptopMode();
  if(MUSICOPEN)placeVideoInCover(document.getElementById('music-body'));
  if(isMusicVideo(current)&&!MUSICOPEN)pauseMusic();
  const running=current&&musicPlaying(),finished=musicFinished();
  const mini=document.getElementById('music-mini');
  mini.hidden=true;
  document.getElementById('mini-track').textContent=current?(running?'Playing: ':finished?'Finished: ':'Paused: ')+current.name:'';
  document.getElementById('mini-play').textContent=running?'Pause':'Play';
  document.getElementById('mini-next').disabled=!next&&!musicPlaylistCanStep(1);
  if(!MUSICOPEN)return;
  const panelEl=document.getElementById('music-panel');
  if(panelEl)panelEl.classList.toggle('is-playing',laptopMode()?!!extTrack()?.playing:!!running);
  const now=document.getElementById('music-current');
  if(!now)return;
  const compactTitle=document.getElementById('music-compact-title');
  const external=laptopMode()?extTrack():null;
  const title=external?external.title+(external.source==='listenbrainz'&&external.artist?' · '+external.artist:''):
    current?.name||'No track selected';
  if(compactTitle.textContent!==title)compactTitle.textContent=compactTitle.title=title;
  const follow=document.getElementById('music-follow-connected');
  if(follow)follow.hidden=!extTrack()||!music.queueActive;
  /* a song from this laptop or Spotify is showing: hide search and queue until asked */
  {const q=document.querySelector('#music-body .music-queue-section');if(q)q.classList.toggle('ext',laptopMode()&&!musicSearchOpen)}
  const art=document.getElementById('music-art');
  if(art){const sing=kkNow(),ytid=sing?sing.videoId:laptopMode()?(helperVideo.id||youtubeId(extTrack().url||'')):'';
    const curThumb=current?(current.thumb||(current.videoId?'https://i.ytimg.com/vi/'+encodeURIComponent(current.videoId)+'/mqdefault.jpg':'')):'';
    const url=ytid?'https://i.ytimg.com/vi/'+ytid+'/maxresdefault.jpg':sing?sing.art:laptopMode()?(extTrack().thumb&&laptopMusic.art?.id===extTrack().thumb?laptopMusic.art.url:''):current&&(!isMusicVideo(current)||musicIsPinned())?hiThumb(curThumb):'';
    const safeUrl=safeMediaUrl(url);
    art.hidden=!safeUrl;if(safeUrl&&art.dataset.want!==safeUrl){art.dataset.want=safeUrl;art.setAttribute('src',safeUrl)}}
  if(laptopMode()&&extTrack().thumb&&laptopMusic.art?.id!==extTrack().thumb)loadLaptopArt(extTrack().thumb);
  updateHelperVideo(laptopMode()&&extTrack()===laptopMusic.track?laptopMusic.track:null);
  if(laptopMode()){
    const t=extTrack(),sp=t.source==='spotify';
    const lf=t.source==='listenbrainz';
    now.textContent=title;
    document.getElementById('music-external-controls').hidden=lf;document.getElementById('music-current-label').textContent=t.recent?'Last played':'Now playing';document.getElementById('music-current-label').hidden=!t.recent;document.getElementById('music-next-info').hidden=true;document.getElementById('music-next-title').textContent=sp?(t.next||'Checking…'):lf?'Check your music app':'Check '+(t.app||'your music app');
    const play=document.getElementById('music-play');musicPlayBtn(play,t.playing);play.disabled=t.canToggle===false;
    const seekable=!sp&&t.canSeek&&t.duration>0;
    document.getElementById('music-prev').disabled=t.canPrevious===false&&!seekable;
    document.getElementById('music-next').disabled=t.canNext===false&&!seekable;
    document.getElementById('music-status').textContent=lf?(t.recent?'Recent Spotify listen from ListenBrainz. Live playback is unavailable.':'Now playing on Spotify via ListenBrainz. Control playback in Spotify.'):t.source==='ksing'?(t.playing?'Playing':'Paused')+' in K Sing. These buttons control it.':sp?(t.playing?'Playing':'Paused')+' in Spotify'+(t.device?' on '+t.device:'')+'. These buttons control it (Spotify Premium).':(t.playing?'Playing':'Paused')+' in '+(t.app||'an app on this laptop');
    document.getElementById('music-watch').hidden=true;
    updateMusicTime();
    if(!laptopMusic.tick)laptopMusic.tick=setInterval(()=>{if(!MUSICOPEN||!laptopMode()){clearInterval(laptopMusic.tick);laptopMusic.tick=null;return}updateMusicTime()},1000);
    return;
  }
  document.getElementById('music-external-controls').hidden=false; // the video has no buttons of its own
  document.getElementById('music-next-info').hidden=false;
  document.getElementById('music-current-label').textContent='Current track';document.getElementById('music-current-label').hidden=false;
  now.textContent=title;
  document.getElementById('music-next-title').textContent=musicPlaylistCanStep(1)?'Next in YouTube playlist':next?.name||'End of queue';
  musicPlayBtn(document.getElementById('music-play'),running);
  document.getElementById('music-play').disabled=!music.tracks.length;
  document.getElementById('music-prev').disabled=musicIndex()<1&&!musicPlaylistCanStep(-1);
  document.getElementById('music-next').disabled=!next&&!musicPlaylistCanStep(1);
  document.getElementById('music-status').textContent=music.message||(!music.local?'This browser can keep these tracks only until you reload.':'');
  document.querySelectorAll('#music-track-queue .music-track').forEach((button,i)=>{
    const track=music.tracks[i];if(!track)return;
    button.setAttribute('aria-current',button.dataset.track===music.id);
    button.textContent=`${i+1}. ${track.name}`;
    const row=button.closest('li');
    for(const [action,label] of [['up',`Move ${track.name} up`],['down',`Move ${track.name} down`],['remove',`Remove ${track.name}`]])row.querySelector(`[data-music="${action}"]`).setAttribute('aria-label',label);
  });
  const link=document.getElementById('music-watch');
  link.hidden=!isMusicVideo(current)||!!youtube.session;
  if(current?.playlistId)link.href='https://www.youtube.com/playlist?list='+current.playlistId;
  else if(current?.videoId)link.href='https://www.youtube.com/watch?v='+current.videoId;
  updateMusicTime();
}

function setMusicTrack(track,play){
  if(!track||track.id!==music.id){
    clearYouTube();
    musicAudio.pause();musicAudio.removeAttribute('src');musicAudio.load();
    if(music.url)URL.revokeObjectURL(music.url);
    music.id=track?.id??null;music.url=null;music.message='';
    if(track){
      ls.set(MUSIC_LAST,track.id);
      if(track.previewUrl)musicAudio.src=track.previewUrl;
      else if(track.file){music.url=URL.createObjectURL(track.file);musicAudio.src=music.url}
    }else ls.del(MUSIC_LAST);
    if('mediaSession' in navigator&&typeof MediaMetadata==='function')navigator.mediaSession.metadata=track&&!isMusicVideo(track)?new MediaMetadata({title:track.name,album:'LockInLah'}):null;
  }
  updateMusicControls();
  if(track&&play)playMusic();
}

function playMusic(){
  const track=musicTrack();if(!track)return;
  music.queueActive=true;
  if(isMusicVideo(track)){playYouTube(track);return}
  const {id}=track;
  musicAudio.play().catch(()=>{
    if(id!==music.id)return;
    music.message='Could not play that file. Try another track.';updateMusicControls();
  });
}

function musicButton(b){
  const action=b.dataset.music,id=b.dataset.track;
  if(action==='import')document.getElementById('music-files')?.click();
  else if(action==='search-play')playSearchResults(Number(b.dataset.result));
  else if(action==='search-key-clear'){ls.del(MUSIC_YOUTUBE_KEY);resetMusicSearch();drawMusic()}
  else if(action==='follow-connected'){pauseMusic();music.queueActive=false;updateMusicControls()}
  else if(action==='helper-connect')helperConnect(true);
else if(action==='helper-copy-cmd'){navigator.clipboard?.writeText(`"${MUSIC_HELPER_LOCAL}"`).then(()=>fileResult('Music helper','Copied! Press Win + R, paste, and press Enter.')).catch(()=>fileResult('Music helper',MUSIC_HELPER_LOCAL))}
  else if(action==='helper-off')helperConnect(false);
  else if(action==='spotify-connect')spotLogin();
  else if(action==='spotify-disconnect')spotDisconnect();
  else if(action==='spotify-client')spotSaveClient();
  else if(action==='helper-video-find')findHelperVideo();
  else if(action==='helper-video-play')playHelperVideo(true);
  else if(action==='lb-connect')listenbrainzSet(true);
  else if(action==='lb-off')listenbrainzSet(false);
  else if(action==='ytm-connect')void ytmConnect();
  else if(action==='ytm-refresh')void ytmLoadPlaylists();
  else if(action==='ytm-disconnect')ytmDisconnect();
  else if(action==='ytm-play-pl')void ytmPlayPlaylist(b.dataset.pl,b.dataset.plTitle||'Playlist');
  else if(action==='ytm-tab'){ytmState.tab=b.dataset.tab==='playlists'?'playlists':'search';drawMusic()}
  else if(action==='music-compact'){
    const on=!ls.get('amlq-music-disc-only',false);
    ls.set('amlq-music-disc-only',on);
    applyMusicTransparency();
  }
  else if(action==='queue-clear')void clearMusicQueue();
  else if(['up','down','remove'].includes(action))editMusic(action,id);
  else musicAction(action,id);
}
function musicAction(action,id){
  if(['toggle','next','previous'].includes(action)&&laptopMode()){const t=extTrack();if(t.source==='listenbrainz')return;if(t.source==='ksing'){kkBarControl(action);return}if(t.source==='spotify'){spotControl(action);return}
    /* a single YouTube video has no Next/Previous: jump to its end (autoplay plays the next one) or back to the start */
    if(action==='next'&&t.canNext===false&&t.canSeek&&t.duration){laptopSeek(t,Math.max(0,t.duration-1));return}
    if(action==='previous'&&t.canPrevious===false&&t.canSeek){laptopSeek(t,0);return}
    laptopControl(action);return}
  if(action==='next'&&musicPlaylistCanStep(1)){youtube.session.player.nextVideo();return}
  if(action==='previous'&&musicPlaylistCanStep(-1)){youtube.session.player.previousVideo();return}
  if(action==='toggle'){
    if(!music.id)setMusicTrack(music.tracks[0],true);
    else if(musicPlaying()||youtube.session?.state===3){pauseMusic();updateMusicControls()}else playMusic();
  }else if(action==='play')setMusicTrack(music.tracks.find(track=>track.id===id),true);
  else if(action==='next'&&nextMusicTrack())setMusicTrack(nextMusicTrack(),true);
  else if(action==='previous'&&musicIndex()>0)setMusicTrack(music.tracks[musicIndex()-1],true);
}

for(const event of ['play','pause','loadedmetadata','emptied'])musicAudio.addEventListener(event,updateMusicControls);
musicAudio.addEventListener('timeupdate',updateMusicTime);
musicAudio.addEventListener('ended',()=>{const next=nextMusicTrack();if(next)setMusicTrack(next,!isMusicVideo(next)||MUSICOPEN);else updateMusicControls()});
musicAudio.addEventListener('error',()=>{
  if(!music.id||isMusicVideo(musicTrack()))return;
  music.message='Could not play that file. Try another track.';updateMusicControls();
});
if('mediaSession' in navigator){
  const actions={play:()=>{if(music.id&&!isMusicVideo(musicTrack()))playMusic()},pause:()=>{pauseMusic();updateMusicControls()},previoustrack:()=>musicAction('previous'),nexttrack:()=>musicAction('next')};
  Object.entries(actions).forEach(([action,handler])=>{try{navigator.mediaSession.setActionHandler(action,handler)}catch{}});
}

