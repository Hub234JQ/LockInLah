/* ---------- Anime Watch (Stream-first AniList Browser, 2-Way Sync & In-Site Player) ---------- */
const AW_LIB_KEY='amlq-aw-lib',AW_LIB_FOLDERS_KEY='amlq-aw-lib-folders',AW_API_KEY='amlq-aw-api';
const AW={tab:'catalog',faView:'all',cat:'TRENDING_DESC',q:'',items:[],loaded:false,browseRequest:0,busy:false,err:'',sel:null,eps:[],epBusy:false,epErr:'',curEp:null,streamUrl:'',streamMode:'trailer',subDub:'sub',themes:[],alBusy:false,alMsg:'',ytId:'',ytList:'',apiTest:'',episodeRequest:0,playRequest:0,playErr:'',sources:[],licensed:[],videoInput:'',localUrl:''};
const awLib=()=>ls.get(AW_LIB_KEY,{});
const awSaveLib=o=>ls.set(AW_LIB_KEY,o);
function awWebUrl(value){
  try{
    const url=new URL(value);
    return !url.username&&!url.password&&(url.protocol==='https:'||
      (url.protocol==='http:'&&(location.protocol==='http:'||['localhost','127.0.0.1','[::1]'].includes(url.hostname))))?url:null;
  }catch{return null}
}
function awApiUrl(value){
  const url=awWebUrl(value);
  return url&&!url.search&&!url.hash?url.href.replace(/\/+$/,''):'';
}
const awPrivateStreamKey=()=>SY.user&&!SY.user.isAnonymous?'lil-anime-stream:'+SY.user.uid:'';
const awPrivateStream=()=>{const key=awPrivateStreamKey();return key?ls.get(key,null):null};
const awApi=()=>awPrivateStream()?.url||awApiUrl(ls.get(AW_API_KEY,''));
async function awStreamRequest(url,path,token='',seconds=12000){
  const options={credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(seconds)};
  if(token){options.headers={Authorization:'Bearer '+token};options.redirect='error';options.cache='no-store'}
  const response=await fetch(url+path,options);
  if(!response.ok)throw new Error(response.status===403&&token?'Check the private stream access key.':'HTTP '+response.status);
  return response.json();
}
async function awLoadPrivateCatalog(){
  const config=awPrivateStream();
  if(!config)return;
  const request=AW.privateRequest={key:awPrivateStreamKey(),url:config.url,items:[],busy:true};
  try{
    const data=await awStreamRequest(config.url,'/catalog',config.token);
    if(!Array.isArray(data?.titles))throw new Error('The server did not return its catalog.');
    request.items=data.titles.filter(item=>/^[1-9]\d{0,8}$/.test(item?.id)&&typeof item.title==='string');
  }catch(error){request.error=error.message}
  finally{
    request.busy=false;
    if(VIEW==='anime-watch'&&AW.tab==='private'&&AW.privateRequest===request&&awPrivateStreamKey()===request.key)animeWatchPage();
  }
}
function awOpenPrivateTitle(item){
  awResetPlayback();
  AW.sel={...item,privateOwner:awPrivateStreamKey()};
  AW.subDub=item.dubOnly?'dub':'sub';
  AW.streamMode='episode';AW.eps=[];
  awFetchEpisodes(AW.sel);
  window.scrollTo(0,0);
}
function awYouTube(value){
  const url=awWebUrl(value);
  if(!url)return null;
  const home=['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','www.youtube-nocookie.com'].includes(url.hostname);
  if(!home&&url.hostname!=='youtu.be')return null;
  const parts=url.pathname.split('/');
  const video=url.hostname==='youtu.be'?parts[1]:url.searchParams.get('v')||(['embed','shorts','live'].includes(parts[1])?parts[2]:'');
  const list=url.searchParams.get('list');
  const id=/^[\w-]{11}$/.test(video||'')?video:'';
  const playlist=/^[\w-]{10,100}$/.test(list||'')?list:'';
  return id||playlist?{id,playlist}:null;
}
async function awGql(query,variables){
  const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query,variables}),signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw new Error('AniList HTTP '+r.status);
  const j=await r.json();
  if(j.errors?.length)throw new Error(j.errors[0].message||'AniList error');
  return j.data;
}
async function awLoadBrowse(){
  const request=++AW.browseRequest;
  AW.loaded=true;AW.busy=true;AW.err='';if(VIEW==='anime-watch')animeWatchPage();
  try{
    const q=AW.q.trim();
    const isAir=AW.cat==='AIRING';
    const gql=`query($s:String,$sort:[MediaSort],$st:MediaStatus){Page(perPage:24){media(type:ANIME,isAdult:false,search:$s,sort:$sort,status:$st){id title{english romaji native} coverImage{large} bannerImage averageScore episodes status genres description(asHtml:false) trailer{id site} nextAiringEpisode{episode timeUntilAiring}}}}`;
    const vars=q?{s:q,sort:['POPULARITY_DESC']}:isAir?{sort:['TRENDING_DESC'],st:'RELEASING'}:{sort:[AW.cat||'TRENDING_DESC']};
    const d=await awGql(gql,vars);
    if(request!==AW.browseRequest)return;
    AW.items=(d?.Page?.media||[]).map(m=>({
      id:m.id,title:m.title?.english||m.title?.romaji||'Anime',romaji:m.title?.romaji||'',
      cover:m.coverImage?.large||'',banner:m.bannerImage||'',score:m.averageScore||0,
      episodes:m.episodes||0,status:m.status||'',genres:(m.genres||[]).slice(0,4),
      desc:stripHtml(m.description),
      trailer:m.trailer?.site==='youtube'?m.trailer.id:'',
      nextEp:m.nextAiringEpisode||null
    }));
  }catch(e){if(request!==AW.browseRequest)return;AW.err=e?.message||'Could not load anime list.'}
  AW.busy=false;
  if(VIEW==='anime-watch'&&AW.tab==='browse'&&!AW.sel)animeWatchPage();
}
async function awSyncAniList(){
  const user=String(ls.get(MG_AL_KEY,'')||'').trim();
  if(!user){AW.alMsg='Enter your AniList username in Streams / Sync first.';if(VIEW==='anime-watch')animeWatchPage();return}
  AW.alBusy=true;AW.alMsg='Syncing from AniList…';if(VIEW==='anime-watch')animeWatchPage();
  try{
    const gql=`query($u:String){MediaListCollection(userName:$u,type:ANIME){lists{status entries{progress status media{id title{english romaji} coverImage{large} episodes averageScore status genres description(asHtml:false) trailer{id site} nextAiringEpisode{episode timeUntilAiring}}}}}}`;
    const d=await awGql(gql,{u:user});
    const lib=awLib();let n=0;
    for(const lst of (d?.MediaListCollection?.lists||[])){
      for(const en of (lst.entries||[])){
        const m=en.media;if(!m)continue;
        lib[m.id]={id:m.id,title:m.title?.english||m.title?.romaji||'Anime',romaji:m.title?.romaji||'',cover:m.coverImage?.large||'',episodes:m.episodes||0,score:m.averageScore||0,status:en.status||'WATCHING',progress:en.progress||0,genres:(m.genres||[]).slice(0,4),desc:stripHtml(m.description),trailer:m.trailer?.site==='youtube'?m.trailer.id:'',nextEp:m.nextAiringEpisode||null,folder:lib[m.id]?.folder||''};
        n++;
      }
    }
    awSaveLib(lib);
    AW.alMsg=`Synced ${n} anime from ${user}.`;
  }catch(e){AW.alMsg='Sync failed: '+(e?.message||e)}
  AW.alBusy=false;
  if(VIEW==='anime-watch')animeWatchPage();
}
async function awPushAniList(mediaId,progress,status){
  const tok=String(ls.get(MG_AL_TOK_KEY,'')||'').trim();
  if(!tok||!mediaId)return;
  try{
    await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({query:`mutation($m:Int,$p:Int,$s:MediaListStatus){SaveMediaListEntry(mediaId:$m,progress:$p,status:$s){id progress}}`,variables:{m:Number(mediaId),p:Number(progress),s:status||'CURRENT'}})});
  }catch{}
}
function awResetPlayback(){
  ++AW.playRequest;
  AW.streamUrl='';AW.sources=[];AW.playErr='';AW.playRetry=false;AW.browseSwitching=false;AW.watchResume=null;AW.failedWatchPosition=null;AW.reconnectTried=false;AW.curEp=null;AW.providerWatch='';
  if(AW.localUrl){URL.revokeObjectURL(AW.localUrl);AW.localUrl=''}
}
async function awLicensedEpisodes(item){
  try{
    const data=await awGql('query($id:Int){Media(id:$id,type:ANIME){streamingEpisodes{title url site}}}',{id:Number(item.id)});
    if(AW.sel!==item)return;
    AW.licensed=(data?.Media?.streamingEpisodes||[]).flatMap(episode=>{
      const url=awWebUrl(episode?.url);
      return url&&episode.title?[{url:url.href,title:String(episode.title),site:String(episode.site||url.hostname)}]:[];
    });
    if(VIEW==='anime-watch')animeWatchPage();
  }catch{}
}
