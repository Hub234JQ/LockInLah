async function awOpenDetail(item){
  awResetPlayback();++AW.episodeRequest;
  AW.sel=item;AW.eps=[];AW.licensed=[];AW.epBusy=false;AW.epErr='';AW.themes=[];AW.ytId='';AW.ytList='';AW.videoInput='';
  AW.streamMode=item.trailer?'trailer':'clips';
  animeWatchPage();window.scrollTo(0,0);
  void awLicensedEpisodes(item);
  void awFindYtEpisodes(item);
  try{
    const r=await fetch('https://api.animethemes.moe/anime?q='+encodeURIComponent(item.romaji||item.title)+'&include=animethemes.song,animethemes.animethemeentries.videos&page[size]=2',{signal:AbortSignal.timeout(8000)});
    if(!r.ok)return;
    const j=await r.json();
    const first=j.anime?.[0];
    if(!first||AW.sel!==item)return;
    AW.themes=(first.animethemes||[]).flatMap(theme=>{
      const url=awWebUrl(theme.animethemeentries?.[0]?.videos?.[0]?.link);
      return url?[{label:theme.slug||'OP',title:theme.song?.title||theme.slug,link:url.href}]:[];
    }).slice(0,6);
    if(!item.trailer&&AW.streamMode==='clips'&&AW.themes.length){
      AW.streamMode='clip';AW.streamUrl=AW.themes[0].link;
    }
    if(VIEW==='anime-watch')animeWatchPage();
  }catch{}
}
async function awFetchEpisodes(item){
  const api=awApi();if(!api)return;
  const privateStream=awPrivateStream(),owner=awPrivateStreamKey();
  AW.streamOwner=privateStream?owner:'';
  const request=++AW.episodeRequest;
  AW.epBusy=true;AW.epErr='';AW.eps=[];
  if(VIEW==='anime-watch')animeWatchPage();
  try{
    const j=await awStreamRequest(api,`/meta/anilist/info/${encodeURIComponent(item.id)}?dub=${AW.subDub==='dub'}`,privateStream?.token);
    if(!Array.isArray(j?.episodes))throw new Error('The response has no episode list.');
    if(request===AW.episodeRequest&&AW.sel===item&&(!privateStream||owner===awPrivateStreamKey()))
      AW.eps=j.episodes.filter(e=>typeof e?.id==='string'&&e.id).map(e=>({id:e.id,num:e.number??'—',title:e.title||''}));
  }catch(e){
    if(request===AW.episodeRequest&&AW.sel===item)AW.epErr='Could not load episodes from the Stream API. '+(e?.message||'');
  }finally{
    if(request===AW.episodeRequest&&AW.sel===item){
      AW.epBusy=false;
      if(VIEW==='anime-watch')animeWatchPage();
    }
  }
}
async function awPlayEpisode(ep){
  const api=awApi(),item=AW.sel;
  if(!api||!ep||!item)return;
  const privateStream=awPrivateStream(),owner=awPrivateStreamKey();
  AW.streamOwner=privateStream?owner:'';
  awResetPlayback();
  const request=AW.playRequest;
  AW.curEp=ep;AW.streamMode='episode';AW.playErr='Loading episode…';animeWatchPage();
  try{
    const j=await awStreamRequest(api,`/meta/anilist/watch/${encodeURIComponent(ep.id)}`,privateStream?.token);
    if(request!==AW.playRequest||AW.sel!==item||VIEW!=='anime-watch'||(privateStream&&owner!==awPrivateStreamKey()))return;
    const seen=new Set();
    AW.sources=(Array.isArray(j?.sources)?j.sources:[]).flatMap(source=>{
      const url=awWebUrl(source?.url);
      if(!url||seen.has(url.href))return [];
      seen.add(url.href);
      return [{url:url.href,hls:source.isM3U8===true,quality:String(source.quality||'')}];
    }).sort((a,b)=>(parseInt(b.quality,10)||0)-(parseInt(a.quality,10)||0));
    if(!AW.sources.length)throw new Error('The provider returned no playable video URL.');
    AW.streamUrl=AW.sources[0].url;AW.playErr='';animeWatchPage();
  }catch(e){
    if(request!==AW.playRequest||AW.sel!==item||VIEW!=='anime-watch')return;
    AW.playErr='Episode unavailable. '+(e?.message||'Try another episode.');animeWatchPage();
  }
}
let awEpisodePlayer,awHlsLoad,awParkedEpisode;
function awDisposeEpisodePlayer(state){
  const {node,observer,hls,controls,startTimer}=state;
  observer.disconnect();controls?.abort();hls?.destroy();clearTimeout(startTimer);
  node.onerror=null;node.oncanplay=null;node.onloadedmetadata=null;node.onwaiting=null;node.onseeking=null;node.onplaying=null;node.removeAttribute('src');node.load();
}
function awStopEpisodePlayer(){
  if(!awEpisodePlayer)return;
  const state=awEpisodePlayer;
  awEpisodePlayer=null;
  awDisposeEpisodePlayer(state);
}
function awClearParkedEpisode(){
  if(!awParkedEpisode)return;
  const {state}=awParkedEpisode;
  awParkedEpisode=null;
  awDisposeEpisodePlayer(state);
  state.node.remove();
}
function awParkWatchPlayer(){
  const state=awEpisodePlayer;
  if(!state?.smartWatch)return;
  awRememberWatchPosition(state);
  if(!state.ready&&state.node.readyState<2){awStopEpisodePlayer();return}
  awClearParkedEpisode();
  const video=state.node;
  const paused=video.paused;
  awParkedEpisode={state,paused,owner:state.owner};
  awEpisodePlayer=null;
  state.controls?.abort();
  video.pause();
  video.hidden=true;
  video.removeAttribute('id');
  document.body.append(video);
}
function awLoadHls(){
  if(window.Hls)return Promise.resolve(window.Hls);
  return awHlsLoad??=new Promise(resolve=>{
    const script=document.createElement('script');
    script.src='https://cdn.jsdelivr.net/npm/hls.js@1.5.15/dist/hls.min.js';
    script.onload=script.onerror=()=>{if(!window.Hls)awHlsLoad=null;resolve(window.Hls)};
    document.head.append(script);
  });
}
