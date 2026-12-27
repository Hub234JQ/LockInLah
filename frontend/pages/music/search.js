const ytmState={token:'',busy:false,playlists:[],message:'',needEnableApi:false,tab:'search'};
try{ytmState.token=sessionStorage.getItem(YTM_TOK_KEY)||''}catch{}
function ytmDraw(){
  const box=document.getElementById('ytm-box');
  if(box)box.innerHTML=ytmHTML();
}
function ytmHTML(){
  const apiLink=`https://console.cloud.google.com/apis/library/youtube.googleapis.com?project=${encodeURIComponent(FIREBASE?.projectId||'revision-quiz-aab03')}`;
  if(!ytmState.token){
    return `<div class="ytm-hd"><b>▶ YouTube Music</b></div>
      <button type="button" class="btn alt" data-music="ytm-connect" style="width:100%;border-radius:10px" ${ytmState.busy?'disabled':''}>${ytmState.busy?'Connecting…':'Connect YouTube Music'}</button>
      ${ytmState.busy&&ytmState.message?pageLoader(ytmState.message):ytmState.message?`<p class="mut msrc-help" role="status" style="margin:0">${esc(ytmState.message)}</p>`:''}`;
  }
  return `<div class="ytm-hd">
      <b>▶ YouTube Music</b>
      <div class="ytm-hd-acts">
        <button type="button" class="chip" data-music="ytm-refresh" ${ytmState.busy?'disabled':''}>Refresh</button>
        <button type="button" class="chip" data-music="ytm-disconnect" ${ytmState.busy?'disabled':''}>Disconnect</button>
      </div>
    </div>
    ${ytmState.busy&&ytmState.message?pageLoader(ytmState.message):ytmState.message?`<p class="mut msrc-help" role="status" style="margin:0">${esc(ytmState.message)}${ytmState.needEnableApi?` <a href="${apiLink}" target="_blank" rel="noopener noreferrer" style="color:var(--co);text-decoration:underline">Enable YouTube Data API v3</a>`:''}</p>`:''}
    ${ytmState.playlists.length?`<div class="ytm-list">${ytmState.playlists.map(pl=>`<button type="button" class="ytm-pl" data-music="ytm-play-pl" data-pl="${esc(pl.id)}" data-pl-title="${esc(pl.title)}" ${music.busy||ytmState.busy?'disabled':''}>
      ${pl.thumb?`<img src="${esc(pl.thumb)}" alt="" loading="lazy">`:'<span class="ytm-ico" aria-hidden="true">♪</span>'}
      <span><b>${esc(pl.title)}</b><small>${esc(pl.sub||'YouTube Music')}</small></span>
    </button>`).join('')}</div>`:''}`;
}
async function ytmConnect(){
  if(ytmState.busy)return;
  ytmState.busy=true;ytmState.message='';ytmState.needEnableApi=false;ytmDraw();
  try{
    await syncLoad();
    if(!SY.au||!SY.auth)throw new Error('Sign in with Google first.');
    const provider=new SY.au.GoogleAuthProvider();
    provider.addScope('https://www.googleapis.com/auth/youtube.readonly');
    const params={prompt:'consent'};
    if(SY.auth.currentUser?.email)params.login_hint=SY.auth.currentUser.email;
    provider.setCustomParameters(params);
    const res=SY.auth.currentUser&&!SY.auth.currentUser.isAnonymous
      ?await SY.au.reauthenticateWithPopup(SY.auth.currentUser,provider)
      :await SY.au.signInWithPopup(SY.auth,provider);
    const token=SY.au.GoogleAuthProvider.credentialFromResult(res)?.accessToken||'';
    if(!token)throw new Error('No YouTube access token returned.');
    ytmState.token=token;
    try{sessionStorage.setItem(YTM_TOK_KEY,token)}catch{}
    ytmState.busy=false;
    await ytmLoadPlaylists();
    return;
  }catch(e){
    const code=e?.code||'';
    ytmState.message=code==='auth/popup-closed-by-user'?'Sign-in cancelled.':(e?.message||'Could not connect YouTube Music.');
  }
  ytmState.busy=false;ytmDraw();
}
function ytmDisconnect(){
  ytmState.token='';ytmState.playlists=[];ytmState.message='';ytmState.needEnableApi=false;
  try{sessionStorage.removeItem(YTM_TOK_KEY)}catch{}
  ytmDraw();
}
async function ytmLoadPlaylists(){
  if(!ytmState.token||ytmState.busy)return;
  ytmState.busy=true;ytmState.message='Loading your playlists…';ytmState.needEnableApi=false;ytmDraw();
  try{
    const r=await fetch('https://www.googleapis.com/youtube/v3/playlists?part=snippet,contentDetails&mine=true&maxResults=50',{
      headers:{Authorization:'Bearer '+ytmState.token},signal:AbortSignal.timeout(12000)
    });
    const d=await r.json().catch(()=>({}));
    if(r.status===401){ytmDisconnect();ytmState.message='Session expired. Tap Connect YouTube Music again.';ytmDraw();return}
    if(!r.ok){
      const msg=d?.error?.message||'Could not load playlists.';
      ytmState.needEnableApi=/not been used|disabled|accessNotConfigured/i.test(msg);
      ytmState.message=ytmState.needEnableApi?'Enable YouTube Data API v3 once in Google Cloud, then tap Refresh.':msg;
      ytmState.busy=false;ytmDraw();return;
    }
    const items=(d.items||[]).map(pl=>{
      const rawThumb=pl.snippet?.thumbnails?.default?.url||pl.snippet?.thumbnails?.medium?.url||'';
      return {
        id:pl.id,
        title:pl.snippet?.title||'Playlist',
        thumb:/^https:\/\//i.test(rawThumb)?rawThumb:'',
        sub:(pl.contentDetails?.itemCount!=null?pl.contentDetails.itemCount+' tracks':'Playlist')
      };
    });
    ytmState.playlists=[{id:'LM',title:'Liked Music',thumb:'',sub:'YouTube Music likes'},...items];
    ytmState.message=items.length?'':'No playlists found on this account (Liked Music is ready).';
  }catch{
    ytmState.message='Could not load playlists. Try again.';
  }
  ytmState.busy=false;ytmDraw();
}
async function ytmPlayPlaylist(playlistId,title){
  if(!ytmState.token||music.busy||ytmState.busy)return;
  ytmState.busy=true;ytmState.message=`Loading “${title}”…`;ytmDraw();
  try{
    let r=await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&playlistId=${encodeURIComponent(playlistId)}&maxResults=50`,{
      headers:{Authorization:'Bearer '+ytmState.token},signal:AbortSignal.timeout(12000)
    });
    if(!r.ok&&playlistId==='LM'){
      r=await fetch('https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&playlistId=LL&maxResults=50',{
        headers:{Authorization:'Bearer '+ytmState.token},signal:AbortSignal.timeout(12000)
      });
    }
    const d=await r.json().catch(()=>({}));
    if(r.status===401){ytmDisconnect();ytmState.message='Session expired. Tap Connect YouTube Music again.';ytmDraw();return}
    if(!r.ok)throw new Error(d?.error?.message||'Could not load tracks.');
    const tracks=(d.items||[]).map(it=>{
      const vid=it.contentDetails?.videoId||it.snippet?.resourceId?.videoId||'';
      const t=it.snippet?.title||'';
      if(!/^[A-Za-z0-9_-]{11}$/.test(vid)||t==='Private video'||t==='Deleted video')return null;
      const artist=(it.snippet?.videoOwnerChannelTitle||'').replace(/\s*-\s*Topic$/i,'');
      return {id:newTrackId(),videoId:vid,customName:true,title:t,artist,thumb:'https://i.ytimg.com/vi/'+encodeURIComponent(vid)+'/mqdefault.jpg',name:[t,artist].filter(Boolean).join(' · ').slice(0,220)};
    }).filter(Boolean);
    if(!tracks.length){ytmState.message=`No playable tracks found in “${title}”.`;ytmState.busy=false;ytmDraw();return}
    tracks.forEach((t,i)=>{t.position=i});
    const oldIds=music.tracks.map(t=>t.id);
    music.tracks=[];
    for(const id of oldIds){try{await writeMusic([],id)}catch{}}
    ytmState.message=`Playing “${title}” (${tracks.length} tracks)`;
    ytmState.busy=false;
    await appendMusic(tracks);
    setMusicTrack(tracks[0],true);
    return;
  }catch(e){
    ytmState.message=e?.message||'Could not load playlist tracks.';
  }
  ytmState.busy=false;ytmDraw();
}
async function clearMusicQueue(){
  if(music.busy||!music.tracks.length)return;
  music.busy=true;
  const ids=music.tracks.map(t=>t.id);
  try{
    pauseMusic();
    music.tracks=[];setMusicTrack(null,false);drawMusic();
    for(const id of ids){try{await writeMusic([],id)}catch{}}
  }finally{finishMusicEdit()}
}

function resetMusicSearch(){
  musicSearch.request?.abort();
  Object.assign(musicSearch,{results:[],request:null,message:''});
}
function drawMusicSearch(){
  const box=document.getElementById('music-search-results');
  if(!box)return;
  box.innerHTML=(musicSearch.message?`<p class="mut msrc-help" role="status">${esc(musicSearch.message)}</p>`:'<p class="sr-only" role="status"></p>')+
    (musicSearch.results.length?`<ol class="music-queue">${musicSearch.results.map((track,index)=>
      `<li><button class="music-track mres" type="button" data-music="search-play" data-result="${index}" ${music.busy?'disabled':''} aria-label="Play ${esc(track.name)}">${track.thumb?`<img src="${esc(track.thumb)}" alt="" loading="lazy">`:''}<span><b>${esc(track.title||track.name)}</b><small>${esc([track.artist,track.len].filter(Boolean).join(' · '))}</small></span></button></li>`).join('')}</ol>`:'');
}
async function searchMusic(query){
  query=query.trim();
  if(!query)return;
  resetMusicSearch();
  const request=new AbortController(),key=ls.get(MUSIC_YOUTUBE_KEY,'');
  Object.assign(musicSearch,{query,request,message:'Searching…'});drawMusicSearch();
  let note='';
  try{
    let results;
    const px=typeof mgProxy==='function'?mgProxy():'';
    if(px){
      const r=await fetch(px+'/?yt='+encodeURIComponent(query+' song'),{signal:AbortSignal.any([request.signal,AbortSignal.timeout(12000)])});
      if(r.ok){
        const list=await r.json();
        if(Array.isArray(list)&&list.length){
          results=list.filter(v=>/^[A-Za-z0-9_-]{11}$/.test(v.id||'')&&v.title).slice(0,12).map(v=>({
            videoId:v.id,customName:true,title:v.title,artist:(v.ch||'').replace(/\s*-\s*Topic$/i,''),len:v.len||'',
            thumb:'https://i.ytimg.com/vi/'+encodeURIComponent(v.id)+'/mqdefault.jpg',
            name:[v.title,(v.ch||'').replace(/\s*-\s*Topic$/i,'')].filter(Boolean).join(' · ').slice(0,220)
          }));
        }
      }
    }
    if(!results?.length&&key){
      const params=new URLSearchParams({key,q:query,part:'snippet',type:'video',videoCategoryId:'10',videoEmbeddable:'true',videoSyndicated:'true',maxResults:'12'});
      const response=await fetch('https://www.googleapis.com/youtube/v3/search?'+params,{credentials:'omit',signal:AbortSignal.any([request.signal,AbortSignal.timeout(12000)])});
      if(!response.ok)throw new Error('YouTube search unavailable');
      const data=await response.json();
      results=(data.items||[]).filter(item=>/^[A-Za-z0-9_-]{11}$/.test(item.id?.videoId||'')&&item.snippet?.title)
        .map(({id,snippet})=>({videoId:id.videoId,customName:true,title:snippet.title,artist:snippet.channelTitle,thumb:snippet.thumbnails?.medium?.url||'',name:[snippet.title,snippet.channelTitle].filter(Boolean).join(' · ').slice(0,220)}));
    }else if(!results?.length){
      results=await invidiousSearch(query,request.signal);
      if(!results){
        note='Full songs are unavailable right now, so these are 30-second previews.';
        results=(await kkItunesSearch(query,12)).map(song=>({previewUrl:song.previewUrl,title:song.trackName,artist:song.artistName,len:'30 s preview',thumb:/^https:\/\/[a-z0-9.-]+\.mzstatic\.com\//.test(song.artworkUrl100||'')?song.artworkUrl100:'',name:[song.trackName,song.artistName,'Preview'].filter(Boolean).join(' · ').slice(0,220)}));
      }
    }
    if(musicSearch.request!==request)return;
    musicSearch.results=[...new Map(results.map(track=>[track.videoId||track.previewUrl,track])).values()];
    musicSearch.message=musicSearch.results.length?note:'No playable results. Try a different song or artist.';
  }catch{
    if(musicSearch.request!==request)return;
    musicSearch.message=key?'YouTube search is unavailable. Check your key or remove it to search previews.':'Music search is unavailable. Try again in a moment.';
  }
  musicSearch.request=null;drawMusicSearch();
}
function playSearchResults(index){
  if(music.busy||!musicSearch.results[index])return;
  const oldIds=music.tracks.map(t=>t.id);
  const tracks=musicSearch.results.slice(index).map((result,i)=>({...result,id:newTrackId(),position:i}));
  music.tracks=[];
  for(const id of oldIds)void writeMusic([],id).catch(()=>{});
  appendMusic(tracks);setMusicTrack(tracks[0],true);
}
function youtubePlaylistId(value){
  try{
    const url=new URL(value);
    const id=url.searchParams.get('list')||'';
    if(url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtu.be'].includes(url.hostname)&&/^[A-Za-z0-9_-]{8,128}$/.test(id))return id;
  }catch{}
  return '';
}
function addYouTube(){
  if(music.busy)return;
  const url=document.getElementById('music-youtube').value;
  const playlistId=youtubePlaylistId(url),videoId=playlistId?'':youtubeId(url);
  if(!playlistId&&!videoId){document.getElementById('music-link-status').textContent='Enter a YouTube or YouTube Music video or playlist link.';return}
  const track=music.tracks.find(item=>playlistId?item.playlistId===playlistId:item.videoId===videoId);
  if(track){setMusicTrack(track,true);return}
  const added={id:newTrackId(),name:playlistId?'YouTube playlist':'YouTube · '+videoId,playlistId,videoId,position:(music.tracks.at(-1)?.position??-1)+1};
  appendMusic([added]);setMusicTrack(added,true);
}

async function addMusic(files){
  if(music.busy)return;
  let position=music.tracks.at(-1)?.position??-1;
  const tracks=files.filter(file=>file.size>0&&(file.type.startsWith('audio/')||/\.(mp3|m4a|wav|flac|ogg|opus)$/i.test(file.name)))
    .map(file=>({id:newTrackId(),name:file.name.replace(/\.[^.]+$/,'')||file.name,file,position:++position}));
  music.message=tracks.length<files.length?'Some selected files were not audio files.':'';
  if(!tracks.length){fileResult('Audio import','Choose an audio file to add.');updateMusicControls();return}
  const notice=fileNotice('Audio import');
  notice.update('Adding audio to the queue…');
  await appendMusic(tracks);
  notice.finish(`${tracks.length} audio file${tracks.length===1?'':'s'} added${music.local?' to your queue.':' for this session.'}`);
}

async function editMusic(action,id){
  if(music.busy)return;
  const index=music.tracks.findIndex(track=>track.id===id);
  if(index<0)return;
  const track=music.tracks[index];
  music.busy=true;
  if(action==='remove'){
    const wasPlaying=musicPlaying();
    music.tracks.splice(index,1);
    if(id===music.id)setMusicTrack(music.tracks[index],wasPlaying);
    drawMusic();await writeMusic([],id);
  }else{
    const target=index+(action==='up'?-1:1),other=music.tracks[target];
    if(other){
      [track.position,other.position]=[other.position,track.position];
      [music.tracks[index],music.tracks[target]]=[other,track];
      drawMusic();await writeMusic([track,other]);
    }
  }
  finishMusicEdit();
}

