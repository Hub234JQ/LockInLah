const awEpisodeSearches=new Map();
function awSeriesEpisode(title){
  const text=String(title||'').trim();
  const match=text.match(/^(.*?)[\s._([–—-]+(?:episode|ep\.?)(?:-|[\s._#]*(?:-\s+)?)(\d{1,3})\s*[)\]]?$/i);
  if(!match||!match[1].trim()||Number(match[2])<1)return null;
  const name=match[1].trim();
  return {name,key:name.normalize('NFKC').toLowerCase().replace(/[\s._-]+/g,' '),number:Number(match[2])};
}
function awWatchEpisodes(){
  const selected=awBrowseSelection(),series=awWatchEpisode(selected);
  if(!series)return [];
  if(AW.videoInput?.startsWith(AW_EPORNER)){
    const byUrl=new Map();
    for(const item of [...(awEpornerCatalogs.eporner.items||[]),...(AW.browseSelection?.catalog||[]),
      ...(awP1EpisodeSearches.get(series.key)?.items||[]),selected]){
      if(item.url.startsWith(AW_EPORNER)&&awWatchEpisode(item)?.key===series.key)byUrl.set(item.url,item);
    }
    return awP1SeriesItems([...byUrl.values()])[0]?.seriesEpisodes||[];
  }
  const found=new Map();
  for(const item of [...(AW.hentaiCity?.items||[]),...(awEpisodeSearches.get(series.key)?.items||[]),selected]){
    const episode=awWatchEpisode(item);
    if(episode?.key!==series.key)continue;
    if(!found.has(episode.number)||item.url===selected.url)found.set(episode.number,{...item,number:episode.number});
  }
  return [...found.values()].sort((a,b)=>a.number-b.number);
}
function awSortedBrowseItems(source){
  return (AW_WATCH_PROVIDERS[source]||AW_WATCH_PROVIDERS.hentaicity).queue();
}
function awWatchCatalog(){
  const selection=AW.browseSelection;
  if(selection?.source==='library')return selection.catalog;
  const source=selection?.source;
  if(Object.hasOwn(AW_WATCH_PROVIDERS,source))return awSortedBrowseItems(source);
  if(AW.videoInput?.startsWith(AW_EPORNER))return [];
  return awSortedBrowseItems('hentaicity');
}
function awWatchNeighbor(offset){
  const episodes=awWatchEpisodes(),catalog=awWatchCatalog();
  const episodeIndex=episodes.findIndex(item=>item.url===AW.videoInput||item.alternates?.some(alt=>alt.url===AW.videoInput));
  const episode=episodeIndex<0?null:episodes[episodeIndex+offset];
  if(episode)return episode;
  const index=catalog.findIndex(item=>item.url===AW.videoInput);
  if(index>=0){
    const series=awWatchEpisode(awBrowseSelection());
    return catalog.slice(offset<0?0:index+1,offset<0?index:undefined)
      .filter(item=>{
        if(!series)return true;
        const candidate=awWatchEpisode(item);
        return candidate?.key!==series.key||(candidate.number-series.number)*offset>0;
      })
      .at(offset<0?-1:0);
  }
  const prior=AW.browseSelection?.catalog||[];
  const oldIndex=prior.findIndex(item=>item.url===AW.videoInput);
  if(oldIndex<0)return;
  const remaining=new Set(catalog.map(item=>item.url));
  return prior.slice(offset<0?0:oldIndex+1,offset<0?oldIndex:undefined)
    .filter(item=>remaining.has(item.url)).at(offset<0?-1:0);
}
function awWatchEpisodesHTML(){
  const p1=AW.videoInput?.startsWith(AW_EPORNER);
  const series=awWatchEpisode(awBrowseSelection());
  if(!series)return '';
  const episodes=awWatchEpisodes();
  const current=episodes.find(item=>item.number===series?.number);
  if(episodes.length<2&&series.number<2&&!current?.alternates?.length)return '';
  const missing=Array.from({length:Math.min(12,series.number-1)},(_,index)=>index+1)
    .filter(number=>!episodes.some(item=>item.number===number));
  const lookup=(p1?awP1EpisodeSearches:awEpisodeSearches).get(series.key);
  return `<section class="zone" style="margin-top:12px">
    <div class="mg-sec-h"><h3>Episodes</h3><span class="mut">${episodes.length} found</span></div>
    <div class="row">${episodes.map(item=>`<button type="button" class="chip${item.number===series.number?' on':''}" data-a="aw-watch-episode" data-v="${esc(item.url)}" aria-label="Episode ${item.number}" aria-pressed="${item.number===series.number}">${item.number}</button>`).join('')}</div>
    ${current?.alternates?.length?`<label class="row">Other uploads for episode ${current.number}
      <select id="aw-watch-alternates">
        ${[current,...current.alternates].map((item,index)=>`<option value="${esc(item.url)}"${item.url===AW.videoInput?' selected':''}>${index===0?'Longest · ':''}${esc(item.title)}${item.duration?' · '+esc(item.duration):''}</option>`).join('')}
      </select></label>`:''}
    ${missing.length?`<p class="mut">${lookup?.done?`Unavailable in checked results: ${missing.join(', ')}`:'Checking for earlier episodes…'}</p>`:''}
  </section>`;
}
const awP1EpisodeSearches=new Map();
async function awFindP1Episodes(){
  const selected=awBrowseSelection(),series=awWatchEpisode(selected);
  if(!series||awP1EpisodeSearches.has(series.key))return;
  const entry={items:[],done:false};
  awP1EpisodeSearches.set(series.key,entry);
  try{
    const url=new URL('api/v2/video/search/',AW_EPORNER);
    url.search=new URLSearchParams({query:series.name,per_page:100,page:1,order:'latest',format:'json'});
    const response=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw new Error('Episode search failed');
    const {videos}=await response.json();
    for(const video of videos){
      const keywords=typeof video.keywords==='string'?video.keywords:'';
      if(typeof video.id!=='string'||!/^[a-z0-9]{5,32}$/i.test(video.id)||typeof video.title!=='string'||
        !awP1EpisodeEligible(video.title,keywords)||awP1Episode(video.title)?.key!==series.key)continue;
      entry.items.push({source:selected.source,seriesEpisode:true,title:video.title.slice(0,160),url:AW_EPORNER+'embed/'+video.id+'/',
        image:awEpornerImage(video.default_thumb?.src),duration:Number.isFinite(video.length_sec)&&video.length_sec>0?awFmt(video.length_sec):''});
    }
  }catch{entry.items=[];awP1EpisodeSearches.delete(series.key)}
  finally{
    entry.done=true;
    if(awLinkPageActive()&&AW.videoInput?.startsWith(AW_EPORNER)&&awWatchEpisode(awBrowseSelection())?.key===series.key){
      const panel=document.getElementById('aw-watch-episodes');
      if(panel)panel.innerHTML=awWatchEpisodesHTML();
      awUpdateWatchQueueButtons();
    }
  }
}
app.addEventListener('change',event=>{
  if(event.target.id!=='aw-watch-alternates'||!awLinkPageActive())return;
  for(const episode of awWatchEpisodes()){
    const item=[episode,...(episode.alternates||[])].find(item=>item.url===event.target.value);
    if(item){awOpenWatchVideo(item);break}
  }
});
async function awFindWatchEpisodes(){
  const series=awWatchEpisode(awBrowseSelection());
  if(!series)return;
  if(AW.videoInput?.startsWith(AW_EPORNER))return awFindP1Episodes();
  if(!AW.streamUrl||awEpisodeSearches.has(series.key))return;
  const entry={items:[],done:false};
  awEpisodeSearches.set(series.key,entry);
  const active=()=>awLinkPageActive()&&awWatchEpisode(awBrowseSelection())?.key===series.key;
  const tried=new Set();
  const parse=page=>awHentaiCityItems(page).filter(item=>awWatchEpisode(item)?.key===series.key);
  async function find(query){
    if(!active())return;
    const search=new URL('customsearch.php',AW_HENTAICITY_HOME);
    search.search=new URLSearchParams({view:'search',search_type:'video',search:query,main_cat:'0'});
    const found=await awReadProviderPage(search.href,8000,async response=>parse(await awReadBrowserPage(response)),
      html=>parse(awParsePage(html)),{background:true}).catch(()=>[]);
    for(const item of found){
      if(!active())break;
      if(tried.has(item.url))continue;
      tried.add(item.url);
      if(await awCheckHentaiCityEpisode(item.url))entry.items.push(item);
    }
  }
  try{
    await find(series.name);
    for(const number of [1,2]){
      if(number<series.number&&!awWatchEpisodes().some(item=>item.number===number))await find(series.name+' ep'+number);
    }
  }finally{
    if(!active())awEpisodeSearches.delete(series.key);
    else{
      entry.done=true;
      const panel=document.getElementById('aw-watch-episodes');
      if(panel)panel.innerHTML=awWatchEpisodesHTML();
      if(awEpisodePlayer)awUpdateWatchQueueButtons();
    }
  }

}
function awUpdateWatchQueueButtons(){
  for(const [id,offset] of [['previous',-1],['next',1]]){
    const button=document.getElementById('aw-watch-'+id);
    if(!button)continue;
    const item=awWatchNeighbor(offset);
    button.dataset.v=String(offset);
    button.disabled=!item;
  }
}
let awWatchSession,awSmartContext=false;
function awRememberWatch(){
  if(!awLinkPageActive()||!AW.videoInput)return;
  const resume=AW.watchResume||awWatchSession?.resume;
  awWatchSession={owner:bonusQuizOwner(),videoInput:AW.videoInput,streamUrl:AW.streamUrl,streamMode:AW.streamMode,
    sources:AW.sources,providerWatch:AW.providerWatch,browseSelection:AW.browseSelection,playErr:AW.playErr,playRetry:AW.playRetry,failedWatchPosition:AW.failedWatchPosition,reconnectTried:AW.reconnectTried,
    resume:resume?.key===AW.streamUrl?resume:null};
}
function awRememberWatchPosition(state){
  if(!state.smartWatch||state.seekTarget||awWatchSession?.streamUrl!==state.key)return;
  const video=state.node;
  if(video.readyState||video.currentTime>0)awWatchSession.resume={key:state.key,time:video.currentTime,paused:video.paused};
}
function awOpenWatchVideo(item){
  if(!item)return;
  const fromBrowse=awBrowsePageActive();
  const fromLibrary=VIEW==='bonus-quiz'&&SWF_TAB==='library';
  const source=fromBrowse?AW.browseSource:fromLibrary?'library':AW.browseSelection?.source;
  const catalog=fromBrowse?awSortedBrowseItems(source):
    fromLibrary?awVisibleLibraryRows(awFavorites()):awWatchCatalog();
  if(fromBrowse)awRememberBrowsePosition();
  if(awLinkPageActive()&&AW.videoInput===item.url&&!AW.playRetry)return;
  SWF_TAB='watch';
  AW.browseSelection={owner:bonusQuizOwner(),item,source,catalog:catalog?.slice()};
  awPlayVideoInput(item.url);
  const owner=bonusQuizOwner();
  if(owner&&(item.url.startsWith(AW_EPORNER)||awFrameLink(awWebUrl(item.url))))awStoreWatchHistory(item,owner);
  window.scrollTo(0,0);
}
let awNextStream;
function awWarmNextStream(){
  if(!awLinkPageActive()||AW.browseSwitching||AW.hentaiCity?.loading||awUploadDateActive||awNextStream?.pending)return;
  const url=awWatchNeighbor(1)?.url;
  if(!url?.startsWith(AW_HENTAICITY_HOME))return;
  if(awNextStream?.url===url&&Date.now()-awNextStream.at<30000)return;
  const entry=awNextStream={url,at:Date.now(),pending:true,ready:awReadHentaiCityPlayer(url,true).catch(()=>null)};
  void entry.ready.then(result=>{
    entry.pending=false;
    entry.result=result;
    if(!result&&awNextStream===entry)awNextStream=null;
    awDrainUploadDates();
  });
}
function awReadHentaiCityPlayer(url,background=false){
  function parsePlayer(html){
    const match=html.match(/\bfile:\s*("(?:[^"\\]|\\.)*")/);
    const stream=match&&awHentaiCityMediaUrl(JSON.parse(match[1]));
    if(!stream?.pathname.endsWith('.m3u8'))throw new Error('No supported playlist was published.');
    return {html,stream};
  }
  return awReadProviderPage(url,background?8000:15000,async response=>{
    const bytes=await awReadLimited(response,2*1024*1024,'The player page was too large.');
    return parsePlayer(await new Blob(bytes).text());
  },parsePlayer,{background});
}
const awCheckedHentaiCity=new Map();
let awCatalogPlayerLookup=Promise.resolve();
async function awProbeHentaiCityVariants(player,variants,signal){
  for(const variant of variants){
    try{
      const probeSignal=AbortSignal.any([signal,AbortSignal.timeout(2500)]);
      const lines=await awReadHentaiCityPlaylist(variant.url,probeSignal);
      const first=lines.find(line=>line&&!line.startsWith('#'));
      const segment=first&&awHentaiCityMediaUrl(first,variant.url);
      if(!segment)continue;
      const response=await awFetchHentaiCitySegment(segment,probeSignal);
      const reader=response.body.getReader();
      try{
        if(/^(?:text\/html|application\/json)\b/i.test(response.headers.get('content-type')||''))continue;
        const {value}=await reader.read();
        if(value?.byteLength)return {...player,variant};
      }finally{void reader.cancel().catch(()=>{})}
    }catch{if(signal.aborted)break}
  }
  return null;
}
function awCheckHentaiCityEpisode(url){
  const cached=awCheckedHentaiCity.get(url);
  if(cached&&(cached.pending||Date.now()-cached.at<180000))return cached.result;
  const entry={at:Date.now(),pending:true};
  awCheckedHentaiCity.set(url,entry);
  while(awCheckedHentaiCity.size>400)awCheckedHentaiCity.delete(awCheckedHentaiCity.keys().next().value);
  const request=awCatalogPlayerLookup.then(()=>awReadHentaiCityPlayer(url,true));
  awCatalogPlayerLookup=request.catch(()=>{});
  entry.result=(async()=>{
    const player=await request;
    const signal=AbortSignal.timeout(9000);
    const variants=(await awFindHentaiCityDownloads(player.stream.href,signal)).sort((a,b)=>a.height-b.height);
    return awProbeHentaiCityVariants(player,variants.length?variants:[{url:player.stream.href}],signal);
  })().catch(()=>null).finally(()=>{entry.pending=false;entry.at=Date.now()});
  return entry.result;
}
async function awPlayHentaiCity(embed,resume=null){
  const request=AW.playRequest;
  const inSmartWatch=awLinkPageActive();
  const current=()=>request===AW.playRequest&&(inSmartWatch?VIEW==='bonus-quiz':VIEW==='anime-watch');
  AW.browseSwitching=inSmartWatch;
  AW.streamMode='episode';
  AW.playRetry=false;
  AW.playErr=resume?.seek?'Reconnecting at the requested position…'
    :resume?'Reconnecting at the last position…':'Loading the provider stream…';
  awRedrawPlayback();
  if(!document.createElement('video').canPlayType('application/vnd.apple.mpegurl'))void awLoadHls();
  try{
    const warm=awNextStream?.url===embed.src&&Date.now()-awNextStream.at<30000?awNextStream:null;
    const prepared=warm?.result;
    if(warm&&awNextStream===warm)awNextStream=null;
    if(!current())return;
    const {html,stream}=prepared||await awReadHentaiCityPlayer(embed.src);
    if(!current())return;
    AW.streamUrl=stream.href;
    if(resume)AW.watchResume={...resume,key:stream.href};
    const watch=awWebUrl(html.match(/\blink:\s*"(https:\/\/www\.hentaicity\.com\/video\/[^"\s]+)"/)?.[1]);
    AW.providerWatch=watch?.pathname.endsWith('-'+new URL(embed.src).pathname.split('/').at(-1)+'.html')?watch.href:embed.watch;
    AW.playErr='';
  }catch{
    if(!current())return;
    AW.streamMode='embed';
    AW.streamUrl=embed.src;
    AW.playErr='Direct playback was unavailable. Try the provider player below.';
    AW.playRetry=inSmartWatch;
  }
  AW.browseSwitching=false;
  if(!inSmartWatch||awLinkPageActive())awRedrawPlayback();
  else if(awBrowsePageActive())awUpdateHentaiCityCatalog();
}
function awUseEpornerEmbed(embed){
  AW.streamMode='embed';
  AW.streamUrl=embed.src;
  AW.sources=[];
  AW.playErr='';
  AW.playRetry=false;
}
async function awPlayEpornerVideo(embed){
  const request=AW.playRequest,owner=bonusQuizOwner();
  AW.streamMode='episode';
  AW.playErr='Loading video…';
  awRedrawPlayback();
  try{
    const {files}=await awFindBrowserVideos(embed.watch,AbortSignal.timeout(3500));
    if(AW.playRequest!==request||bonusQuizOwner()!==owner)return;
    AW.sources=files.filter(file=>/^https:\/\//i.test(file.url)&&/\.(mp4|webm)$/i.test(file.filename));
    if(AW.sources.length){
      AW.streamUrl=AW.sources[0].url;
      AW.playErr='';
    }else awUseEpornerEmbed(embed);
  }catch{
    if(AW.playRequest!==request||bonusQuizOwner()!==owner)return;
    awUseEpornerEmbed(embed);
  }
  if(awLinkPageActive())awRedrawPlayback();
}
function awDeclaredSources(html,origin){
  const files=new Map();
  for(const match of html.matchAll(/\b(video_(?:alt_)?url\d*)\s*:\s*['"]([^'"]+)['"]/gi)){
    const url=awWebUrl(match[2]);
    if(!url||url.origin!==origin||url.username||url.password||!url.pathname.startsWith('/get_file/'))continue;
    const label=new RegExp('\\b'+match[1]+'_text\\s*:\\s*[\'"](\\d{3,4})p','i').exec(html);
    files.set(url.href,{url:url.href,height:Number(label?.[1])||0});
    if(files.size===5)break;
  }
  return [...files.values()].sort((a,b)=>b.height-a.height);
}
function awP4Sources(html){
  const data=html.match(/\[\s*\{\s*"quality"\s*:\s*"\d+"\s*,\s*"filename"[^\]]+\]/);
  const files=new Map();
  if(!data)return [];
  let entries;
  try{entries=JSON.parse(data[0])}catch{return []}
  for(const entry of entries){
    if(!/^\d{2,4}$/.test(entry?.quality)||typeof entry.filename!=='string')continue;
    let url;
    try{url=new URL(entry.filename,'https://www.youjizz.com')}catch{continue}
    if(url.protocol!=='https:'||url.hostname!=='cdne-mobile.youjizz.com'||url.port||
      url.username||url.password||!/^\/videos\/[\w./-]+\.mp4$/i.test(url.pathname))continue;
    files.set(url.href,{url:url.href,height:Number(entry.quality)});
  }
  return [...files.values()].sort((a,b)=>b.height-a.height);
}
async function awPlayCatalogVideo(embed){
  const request=AW.playRequest,owner=bonusQuizOwner();
  AW.streamMode='episode';AW.playErr='Loading video…';awRedrawPlayback();
  let files=[];
  try{
    const response=await fetch(embed.src,{signal:AbortSignal.timeout(6000),referrerPolicy:'no-referrer',credentials:'omit',redirect:'error'});
    if(response.ok&&/^text\/html/i.test(response.headers.get('content-type')||'')){
      const html=await new Blob(await awReadLimited(response,512*1024,'Player page too large')).text();
      files=embed.source==='p4'?awP4Sources(html):awDeclaredSources(html,new URL(embed.src).origin);
    }
  }catch{/* The provider player can still work when metadata is unavailable. */}
  if(AW.playRequest!==request||owner!==bonusQuizOwner())return;
  if(files.length){AW.sources=files;AW.streamUrl=files[0].url;AW.playErr=''}
  else if(embed.source==='p4'){AW.playErr='Video unavailable. Retry or choose another video.';AW.playRetry=true}
  else awUseEpornerEmbed(embed);
  if(awLinkPageActive())awRedrawPlayback();
}
function awPlayVideoInput(value,resume=null){
  if(awLinkPageActive()){
    awClearParkedEpisode();
    const item=awBrowseSelection(value);
    AW.browseSelection=item?{...AW.browseSelection,owner:bonusQuizOwner(),item}:null;
  }
  AW.videoInput=value;
  const yt=awYouTube(value);
  const url=awWebUrl(value);
  const embed=awOfficialEmbed(url);
  awResetPlayback();
  AW.failedWatchPosition=resume;
  AW.ytId='';AW.ytList='';
  if(awLinkPageActive()&&bonusQuizOwner()&&awCloudVideoUrl(value))return void awPlayCloudVideo(awCloudVideoUrl(value),resume);
  if(embed?.src.startsWith(AW_HENTAICITY_HOME+'embed/')){
    if(awLinkPageActive()&&bonusQuizOwner())return void awPlayHentaiCity(embed,resume);
    AW.playErr='Open this video from your signed-in player.';
    return awRedrawPlayback();
  }
  if(awLinkPageActive()&&bonusQuizOwner()&&embed?.src.startsWith(AW_EPORNER+'embed/'))return void awPlayEpornerVideo(embed);
  if(awLinkPageActive()&&bonusQuizOwner()&&['p2','p3','p4'].includes(embed?.source))return void awPlayCatalogVideo(embed);
  if(yt){
    AW.ytId=yt.id;AW.ytList=yt.playlist;AW.streamMode='yt';
  }else if(embed){
    AW.streamMode='embed';AW.streamUrl=embed.src;
  }else if(url&&/\.(?:mp4|webm|m3u8)$/i.test(url.pathname)){
    AW.streamMode='episode';AW.streamUrl=url.href;
  }else if(awProviderPage(url)){
    AW.streamMode='provider-page';AW.streamUrl=url.href;
  }else{
    AW.streamMode='episode';AW.playErr='Enter a YouTube, Pornhub, FANZA or DLsite link, a ggg1 embed link, or a direct MP4, WebM or HLS link.';
  }
  awRedrawPlayback();
}
