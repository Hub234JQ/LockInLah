/* Spotify connect: shows and controls what is playing on the student's Spotify account (phone, laptop, any device).
   Uses Spotify's sign-in with PKCE, so no secret is stored in this page. */
const SPOTIFY_CLIENT_ID='08159f6ec76a4a91be72a226301bf0e3';
const SPOT_TOKEN='rq-spotify-token',SPOT_CLIENT='rq-spotify-client';
var spotOpen=false;
const spot={client:SPOTIFY_CLIENT_ID||ls.get(SPOT_CLIENT,''),tok:ls.get(SPOT_TOKEN,null),track:null,at:0,timer:null,busy:false,msg:'',nextFor:''};
const spotEmbedded=(()=>{try{return window.top!==window}catch{return true}})();
const spotRedirect=()=>location.origin+location.pathname;
const b64u=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function spotSave(t){spot.tok=t;if(t)ls.set(SPOT_TOKEN,t);else ls.del(SPOT_TOKEN)}
async function spotLogin(){
  if(!/^[0-9a-f]{32}$/i.test(spot.client)){spot.msg='Add the Spotify client ID first.';drawMusic();return}
  const verifier=b64u(crypto.getRandomValues(new Uint8Array(48)));
  const challenge=b64u(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));
  const state=b64u(crypto.getRandomValues(new Uint8Array(12)));
  sessionStorage.setItem('rq-spot-pkce',JSON.stringify({verifier,state}));
  location.href='https://accounts.spotify.com/authorize?'+new URLSearchParams({client_id:spot.client,response_type:'code',redirect_uri:spotRedirect(),code_challenge_method:'S256',code_challenge:challenge,state,scope:'user-read-currently-playing user-read-playback-state user-modify-playback-state'});
}
async function spotTokenCall(body){
  const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:spot.client,...body})});
  if(!r.ok)throw new Error('token '+r.status);
  const j=await r.json();
  spotSave({access:j.access_token,refresh:j.refresh_token||spot.tok?.refresh,exp:Date.now()+(j.expires_in-60)*1000});
}
(function spotReturn(){
  let q;try{q=new URLSearchParams(location.search)}catch{return}
  if(!q.has('state')||!(q.has('code')||q.has('error')))return;
  const saved=JSON.parse(sessionStorage.getItem('rq-spot-pkce')||'null');sessionStorage.removeItem('rq-spot-pkce');
  const u=new URL(location.href);['code','state','error'].forEach(k=>u.searchParams.delete(k));history.replaceState(history.state,'',u.pathname+u.search+u.hash);
  if(!saved||saved.state!==q.get('state'))return;
  spotOpen=true;
  if(q.has('error')){spot.msg=q.get('error')==='access_denied'?'Spotify sign-in was cancelled.':'Spotify sign-in failed.';return}
  spot.busy=true;
  spotTokenCall({grant_type:'authorization_code',code:q.get('code'),redirect_uri:spotRedirect(),code_verifier:saved.verifier})
    .then(()=>{spot.msg=''})
    .catch(()=>{spot.msg='Could not finish Spotify sign-in. Check the redirect URI in your Spotify app matches '+spotRedirect()})
    .finally(()=>{spot.busy=false;if(MUSICOPEN)drawMusic();else if(VIEW!=='gate'&&spotOpen){spotOpen=false;openMusic()}});
})();
async function spotFetch(path,opts={}){
  if(!spot.tok)return null;
  if(Date.now()>spot.tok.exp){
    try{await spotTokenCall({grant_type:'refresh_token',refresh_token:spot.tok.refresh})}
    catch{spotSave(null);spot.track=null;spot.msg='Spotify signed you out. Connect again.';drawMusic();return null}
  }
  return fetch('https://api.spotify.com/v1'+path,{...opts,headers:{Authorization:'Bearer '+spot.tok.access,...(opts.headers||{})}});
}
function spotDisconnect(){clearTimeout(spot.timer);spot.timer=null;spotSave(null);spot.track=null;spot.msg='';drawMusic()}
function spotSaveClient(){
  const v=(document.getElementById('spotify-client')?.value||'').trim();
  if(!/^[0-9a-f]{32}$/i.test(v)){spot.msg='A client ID is 32 letters and numbers, copied from your Spotify app.';drawMusic();return}
  spot.client=v;ls.set(SPOT_CLIENT,v);spot.msg='';drawMusic();
}
function watchSpotify(){
  return; /* Spotify connect is switched off: Spotify only allows 5 users and needs the owner to have Premium */
  if(!spot.tok||spot.timer||!MUSICOPEN||document.hidden)return;
  spot.timer=setTimeout(async()=>{
    let wait=3000;
    try{
      const r=await spotFetch('/me/player');
      if(r&&r.status===204){spot.track=null;spot.msg=''}
      else if(r&&r.ok){
        const j=await r.json(),it=j.item;
        if(it){
          const id=it.id||it.uri;
          spot.track={source:'spotify',title:it.name,artist:(it.artists||it.show&&[it.show]||[]).map(a=>a.name).join(', '),app:'Spotify',device:j.device?.name||'',playing:!!j.is_playing,position:(j.progress_ms||0)/1000,duration:(it.duration_ms||0)/1000,
            canNext:!j.actions?.disallows?.skipping_next,canPrevious:!j.actions?.disallows?.skipping_prev,canToggle:true,next:spot.track?.id===id?spot.track.next:'',id};
          spot.at=Date.now();spot.msg='';spot.playHold=playHold(spot.playHold,spot.track);
          if(spot.nextFor!==id){spot.nextFor=id;spotFetch('/me/player/queue').then(q=>q&&q.ok?q.json():null).then(q=>{const n=q?.queue?.[0];if(spot.track&&spot.track.id===id){spot.track.next=n?n.name+(n.artists?' · '+n.artists.map(a=>a.name).join(', '):''):'End of queue';updateMusicControls()}}).catch(()=>{})}
        }else spot.track=null;
      }else if(r&&r.status===401){spot.tok.exp=0}
      else if(r&&r.status===403){spot.track=null;let why='';try{why=(await r.json())?.error?.message||''}catch{}spot.msg='Spotify refused'+(why?': "'+why+'"':'')+'. The site owner needs Spotify Premium, and your Spotify email must be added under User Management in the Spotify app dashboard.';wait=15000}
      else if(r&&r.status===429){wait=15000}
    }catch{wait=8000}
    spot.timer=null;
    const st=document.getElementById('spotify-status');if(st)st.textContent=spotStatusText();
    updateMusicControls();
    if(MUSICOPEN&&!document.hidden)spot.timer=setTimeout(()=>{spot.timer=null;watchSpotify()},wait-0);
  },0);
}
document.addEventListener('visibilitychange',watchSpotify);
async function spotControl(action){
  const t=spot.track;if(!t)return;
  const call=action==='next'?['POST','/me/player/next']:action==='previous'?['POST','/me/player/previous']:t.playing?['PUT','/me/player/pause']:['PUT','/me/player/play'];
  try{
    const r=await spotFetch(call[1],{method:call[0]});
    if(r&&r.status===403){spot.msg='Spotify only lets Premium accounts play, pause and skip from other apps. You can still see what is playing.';document.getElementById('spotify-status').textContent=spot.msg;return}
    if(action==='toggle'){t.position=spotPos(t);t.playing=!t.playing;spot.at=Date.now();spot.playHold={title:t.title,want:!!t.playing,at:Date.now()};updateMusicControls()}
  }catch{}
  clearTimeout(spot.timer);spot.timer=null;setTimeout(watchSpotify,400);
}
const spotPos=t=>Math.min(t.duration,t.position+(t.playing?(Date.now()-spot.at)/1000:0));
function spotStatusText(){
  if(spot.msg)return spot.msg;
  if(spot.busy)return 'Signing in to Spotify…';
  const t=spot.track;
  if(t)return (t.playing?'Playing':'Paused')+': '+t.title+(t.artist?' · '+t.artist:'')+(t.device?' on '+t.device:'');
  return 'Connected. Play something in Spotify on any device and it shows up here.';
}
function spotifyCard(){
  let body;
  if(spotEmbedded)body=`<p class="mut">Open the <a href="https://hub234jq.github.io/LockInLah/" target="_blank" rel="noopener noreferrer">LockInLah website</a> to connect Spotify. It cannot sign in from inside this preview.</p>`;
  else if(!/^[0-9a-f]{32}$/i.test(spot.client))body=`<p class="mut">One-time setup by the site owner: create an app at <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noopener noreferrer">developer.spotify.com/dashboard</a>, tick Web API, and add this Redirect URI: <code>${esc(spotRedirect())}</code>. Then paste its Client ID here.</p>
    <div class="row"><input id="spotify-client" type="text" placeholder="Spotify client ID" aria-label="Spotify client ID" autocomplete="off" maxlength="32" style="flex:1 1 200px"><button class="btn alt" data-music="spotify-client">Save</button></div>${spot.msg?`<p class="mut" role="status">${esc(spot.msg)}</p>`:''}`;
  else if(!spot.tok)body=`<p class="mut" id="spotify-status" role="status">${esc(spot.msg||(spot.busy?'Signing in to Spotify…':'Sign in once, then whatever you play in Spotify on your phone or laptop shows up in the Player below.'))}</p><button class="btn" data-music="spotify-connect" ${spot.busy?'disabled':''}>Connect Spotify</button>`;
  else body=`<p class="mut" id="spotify-status" role="status">${esc(spotStatusText())}</p><button class="chip" data-music="spotify-disconnect">Disconnect</button>`;
  return `<section class="zone" style="margin-bottom:14px"><h3>Spotify (phone or laptop)</h3>${body}</section>`;
}
/* ListenBrainz: free "now playing" with no download and no key. The student links Spotify to ListenBrainz once,
   then types their ListenBrainz username here. It shares the song name and artist, not the time in the song. */
const LB_USER='rq-listenbrainz-user';
const lb={user:ls.get(LB_USER,''),track:null,timer:null,msg:'',state:'check',last:null};
function listenbrainzCard(){
  if(!lb.user)return `<div class="msrc"><span class="msrc-ic" aria-hidden="true">🎧</span><div class="msrc-t"><b>ListenBrainz</b><span class="mut">Phone or laptop, no download. Song name only.</span></div></div>
    <div class="msrc-form"><input id="lb-user" type="text" placeholder="ListenBrainz username" aria-label="ListenBrainz username" autocomplete="off" maxlength="64"><button class="btn alt" data-music="lb-connect">Connect</button></div>
    <p class="mut msrc-help">First time: sign in free at <a href="https://listenbrainz.org/settings/music-services/details/" target="_blank" rel="noopener noreferrer">ListenBrainz → Connect services</a> and connect Spotify.</p>${lb.msg?`<p class="mut msrc-help" role="status">${esc(lb.msg)}</p>`:''}`;
  setTimeout(watchListenbrainz,0);
  return `<div class="msrc ${lbClass()}" id="lb-card"><span class="msrc-ic" aria-hidden="true">🎧</span><div class="msrc-t"><b>ListenBrainz · ${esc(lb.user)}</b><span id="lb-status" class="mut" role="status">${esc(lbStatus())}</span></div><button class="chip" data-music="lb-off">Disconnect</button></div>`;
}
/* the card says what ListenBrainz really has: green only when songs are arriving */
const lbAgo=sec=>{if(sec<3600)return Math.max(1,Math.round(sec/60))+' min ago';if(sec<86400)return Math.round(sec/3600)+' h ago';const d=Math.round(sec/86400);return d+(d===1?' day ago':' days ago')};
const lbClass=()=>({live:'on',idle:'on',stale:'warn',empty:'warn',bad:'bad'})[lb.state]||'';
function lbStatus(){
  if(lb.msg)return lb.msg;
  const t=lb.track,l=lb.last;
  if(t)return (t.recent?'Just played: ':'Now playing: ')+t.title+(t.artist?' · '+t.artist:'');
  if(lb.state==='check')return 'Checking ListenBrainz…';
  if(lb.state==='empty')return 'Not receiving songs yet. On listenbrainz.org, open Settings → Connect services and connect Spotify.';
  const ago=l?lbAgo(Date.now()/1000-l.at):'';
  if(lb.state==='stale')return 'Not receiving songs. The last one came in '+ago+'. On listenbrainz.org, open Settings → Connect services, then disconnect and reconnect Spotify.';
  return l?'Connected. Last song '+ago+': '+l.title+'. New songs can take a few minutes to show up.':'Waiting for a Spotify listen.';
}
function lbPaint(){
  const st=document.getElementById('lb-status');if(st)st.textContent=lbStatus();
  const c=document.getElementById('lb-card');if(c)c.className='msrc '+lbClass();
}
function listenbrainzSet(on){
  stopListenbrainz();lb.msg='';lb.track=null;lb.state='check';lb.last=null;
  if(on){const v=(document.getElementById('lb-user')?.value||'').trim();if(!/^[\w.-]{1,64}$/.test(v)){lb.msg='Type your ListenBrainz username.';drawMusic();return}lb.user=v;ls.set(LB_USER,v)}
  else{lb.user='';ls.del(LB_USER)}
  drawMusic();updateMusicControls();
}
function stopListenbrainz(){
  clearTimeout(lb.timer);lb.timer=null;
  lb.request?.abort();lb.request=null;
}
async function watchListenbrainz(){
  if(!lb.user||lb.request||lb.timer!==null||!musicWatchOK()||document.hidden)return;
  const controller=new AbortController(),username=lb.user;
  lb.request=controller;
  const base='https://api.listenbrainz.org/1/user/'+encodeURIComponent(username)+'/';
  const get=path=>fetch(base+path,{cache:'no-store',credentials:'omit',
    signal:AbortSignal.any([controller.signal,AbortSignal.timeout(6500)])});
  const results=await Promise.allSettled([get('playing-now'),get('listens?count=1')].map(async response=>{
    const r=await response;
    return {status:r.status,data:r.ok?(await r.json())?.payload:null};
  }));
  if(lb.request!==controller||lb.user!==username)return;
  const [live,history]=results.map(result=>result.value);
  const current=live?.data?.listens?.[0]?.track_metadata;
  const latest=history?.data?.listens?.[0];
  if(history?.data)lb.last=latest?{at:latest.listened_at,title:String(latest.track_metadata?.track_name||'a song')}:null;
  const recent=!current?.track_name&&latest&&Date.now()/1000-latest.listened_at<900;
  const meta=current?.track_name?current:recent?latest.track_metadata:null;
  lb.track=meta?.track_name?{source:'listenbrainz',title:String(meta.track_name),artist:String(meta.artist_name||''),
    playing:!recent,recent,canNext:false,canPrevious:false,canToggle:false,canSeek:false}:null;
  lb.msg='';
  if(current?.track_name)lb.state='live';
  else if(history?.data)lb.state=!latest?'empty':Date.now()/1000-latest.listened_at>43200?'stale':'idle';
  else if(live?.status===404||history?.status===404){lb.state='bad';lb.msg='Check your ListenBrainz username.'}
  else{lb.state='bad';lb.msg='Could not check listening history. Retrying…'}
  lbPaint();updateMusicControls();
  lb.request=null;
  if(musicWatchOK()&&!document.hidden)lb.timer=setTimeout(()=>{lb.timer=null;watchListenbrainz()},lb.state==='bad'?30000:15000);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopListenbrainz();else watchListenbrainz()});
/* a song playing in K Sing, for the music bar: it shows that song, and its buttons work it */
const kkNow=()=>{
  const run=KK.run,t=KK.track;if(!run?.video||!t||run.previewSeconds||VIEW!=='arcade')return null;
  const el=run.element,p=run.player,n=(f,d=0)=>{try{const v=f();return Number.isFinite(v)?v:d}catch{return d}};
  return {source:'ksing',app:'K Sing',title:run.P?.title||t.title||'K Sing',artist:t.artist||'',videoId:t.kind==='youtube'?t.id:'',art:t.art||'',
    playing:el?!el.paused&&!el.ended:n(()=>p.getPlayerState(),-1)===1,position:el?n(()=>el.currentTime):n(()=>p.getCurrentTime()),duration:el?n(()=>el.duration,t.dur||0):n(()=>p.getDuration())||t.dur||0,
    canToggle:true,canPrevious:true,canNext:true,canSeek:true,previous:'Back 10 seconds'};
};
const kkBarControl=(action,position)=>{
  const run=KK.run;if(!run?.video)return;
  if(action==='seek'){if(run.element)run.element.currentTime=position;else run.player?.seekTo?.(position,true)}
  else app.querySelector(action==='toggle'?'#kk-play-btn':action==='next'?'[data-arc="kk-next-song"]':'[data-arc="kk-seek"][data-v="-10"]')?.click();
  setTimeout(updateMusicControls,400);
};
const extTrack=()=>{
  const sing=kkNow();if(sing)return sing;
  const laptop=laptopMusic.track,spotify=spot.track,listen=lb.track;
  return [laptop,spotify].find(t=>t?.playing)||laptop||spotify||(!musicTrack()?listen:null);
};
const laptopMode=()=>!!kkNow()||!!extTrack()&&!(musicTrack()&&(music.queueActive||musicPlaying()));
function laptopPosition(){
  const t=extTrack();if(!t||!t.duration)return [0,0];
  if(t.source==='spotify')return [spotPos(t),t.duration];
  if(t.source==='ksing')return [Math.min(t.duration,t.position),t.duration];
  const moved=t.playing?(Date.now()-laptopMusic.at)/1000:0;
  return [Math.min(t.duration,(t.position||0)+moved),t.duration];
}
document.addEventListener('input',e=>{
  if(e.target.id!=='music-seek')return;
  const value=Number(e.target.value);
  if(laptopMode()){laptopMusic.dragging=true;const d=Number(e.target.max)||0;document.getElementById('music-time').textContent=`${musicTime(value)} / ${musicTime(d)}`;return}
  if(isMusicVideo(musicTrack())){if(youtube.session?.ready)youtube.session.player.seekTo(value,true)}
  else if(Number.isFinite(musicAudio.duration))musicAudio.currentTime=value;
  updateMusicTime();
});
document.addEventListener('change',e=>{
  if(e.target.id==='music-files'){addMusic([...e.target.files]);return}
  if(e.target.id!=='music-seek'||!laptopMusic.dragging)return;
  laptopMusic.dragging=false;
  const pos=Number(e.target.value),t=extTrack();
  if(t&&laptopMode()&&t.source!=='spotify')laptopSeek(t,pos);
});
async function loadLaptopArt(id){
  if(laptopMusic.artLoading===id)return;laptopMusic.artLoading=id;
  try{
    const r=await fetch('http://127.0.0.1:8767/thumbnail?v='+encodeURIComponent(id),{cache:'no-store',credentials:'omit',redirect:'error'});
    if(!r.ok)throw 0;
    const blob=await r.blob();if(!/^image\//.test(blob.type))throw 0;
    if(laptopMusic.art)URL.revokeObjectURL(laptopMusic.art.url);
    laptopMusic.art={id,url:URL.createObjectURL(blob)};
  }catch{laptopMusic.art={id,url:''}}
  finally{laptopMusic.artLoading=null;updateMusicControls()}
}
function laptopSeek(t,pos){if(t.source==='ksing'){kkBarControl('seek',pos);return}t.position=pos;laptopMusic.at=Date.now();laptopMusic.hold={title:t.title,pos,at:Date.now()};updateMusicTime();laptopControl('seek',pos)}
async function laptopControl(action,position){
  try{
    const r=await fetch('http://127.0.0.1:8767/control',{method:'POST',headers:{...(laptopMusic.code?{Authorization:'Bearer '+laptopMusic.code}:{}),'Content-Type':'application/json'},body:JSON.stringify(position===undefined?{action}:{action,position}),cache:'no-store',credentials:'omit',redirect:'error'});
    if(r.status===403||r.status===404||r.status===501||(r.status===400&&action==='seek')){laptopMusicStatus('Your music helper is an old version. Close its window and download the new one.');return}
    if(action==='toggle'&&laptopMusic.track){const lt=laptopMusic.track;lt.playing=!lt.playing;laptopMusic.playHold={title:lt.title,want:!!lt.playing,at:Date.now()};updateMusicControls()}
  }catch{laptopMusicStatus('Could not reach the music helper. Keep its window open.');return}
  stopLaptopMusicCheck();setTimeout(watchLaptopMusic,350);
}
function youtubeId(value){
  try{
    const url=new URL(value.trim());
    if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.port)return '';
    const path=url.pathname.split('/').filter(Boolean);
    let id='';
    if(url.hostname==='youtu.be')id=path[0];
    else if(['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com'].includes(url.hostname)){
      if(path[0]==='watch')id=url.searchParams.get('v');
      else if(['shorts','live','embed'].includes(path[0]))id=path[1];
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id||'')?id:'';
  }catch{return ''}
}

