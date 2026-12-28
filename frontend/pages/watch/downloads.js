function awWhen(sec){
  if(!sec||sec<=0)return 'Airing now';
  const d=Math.floor(sec/86400),h=Math.floor((sec%86400)/3600);
  return d>0?`in ${d}d ${h}h`:`in ${h}h ${Math.floor((sec%3600)/60)}m`;
}
function awDownloadUrl(raw){
  const url=awWebUrl(raw);
  return url&&(url.protocol==='https:'||['localhost','127.0.0.1','[::1]'].includes(url.hostname))?url.href:'';
}
function awDownloadSource(){
  if(AW.streamMode==='yt'&&AW.ytId)return 'https://www.youtube.com/watch?v='+AW.ytId;
  if(AW.streamMode==='yt'&&AW.ytList)return 'https://www.youtube.com/playlist?list='+AW.ytList;
  if(AW.streamMode==='clip'||(AW.streamMode==='episode'&&!AW.playErr))return awDownloadUrl(AW.streamUrl);
  return AW.sel?.trailer?'https://www.youtube.com/watch?v='+AW.sel.trailer:'';
}
const AW_VIDEO_EXTENSIONS={'video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov','video/x-matroska':'mkv','video/ogg':'ogv'};
const AW_BROWSER_SAVE_LIMIT=64*1024*1024;
const awResponseType=response=>(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
function readVideoMetadata(url,signal,crossOrigin=true){
  if(signal.aborted)return Promise.reject(signal.reason);
  return new Promise((resolve,reject)=>{
    const media=document.createElement('video');
    const timeout=setTimeout(()=>finish(new Error('Could not read this video.')),5000);
    const abort=()=>finish(signal.reason);
    function finish(error){
      clearTimeout(timeout);
      signal.removeEventListener('abort',abort);
      const width=media.videoWidth,height=media.videoHeight;
      const duration=Number.isFinite(media.duration)?media.duration:0;
      media.onloadedmetadata=media.onerror=null;
      media.removeAttribute('src');
      media.load();
      if(error)reject(error);else resolve(width>0?{width,height,duration}:null);
    }
    signal.addEventListener('abort',abort,{once:true});
    media.onloadedmetadata=()=>finish();
    media.onerror=()=>finish(new Error('This video format could not be played in this browser.'));
    if(crossOrigin)media.crossOrigin='anonymous';
    media.preload='metadata';
    media.src=url;
  });
}
function awBrowserVideo(response,url){
  const mediaUrl=awDownloadUrl(response.url||url);
  if(!mediaUrl)return null;
  const address=new URL(mediaUrl);
  const type=awResponseType(response);
  let filename=address.pathname.split('/').pop()||'video';
  try{filename=decodeURIComponent(filename)}catch{}
  const knownExtension=/\.(mp4|webm|mov|mkv|ogv|m4v)$/i.test(filename);
  const extension=Object.hasOwn(AW_VIDEO_EXTENSIONS,type)?AW_VIDEO_EXTENSIONS[type]:'';
  if(!extension&&!(type==='application/octet-stream'&&knownExtension))return null;
  filename=filename.replace(/[^\p{L}\p{N}._() -]/gu,'_').replace(/^\.+/,'').slice(-120)||'video';
  if(!knownExtension)filename+='.'+extension;
  return {url:mediaUrl,filename,type:extension?type:'application/octet-stream',size:Number(response.headers.get('content-length'))||0};
}
async function awBrowserResponse(url,signal){
  let response;
  try{response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal})}
  catch(e){
    if(e.name==='AbortError'||e.name==='TimeoutError')throw e;
    throw new Error('LockInLah could not read this link in the browser. Try a direct video file URL.');
  }
  if(!response.ok){
    await response.body?.cancel();
    throw new Error('The source returned HTTP '+response.status+'.');
  }
  return response;
}
async function awReadLimited(response,limit,message,onProgress){
  const reader=response.body?.getReader();
  if(!reader)throw new Error('The response did not include a file.');
  const chunks=[];
  let size=0;
  try{
    if(Number(response.headers.get('content-length'))>limit)throw new Error(message);
    while(true){
      const {value,done}=await reader.read();
      if(done)return chunks;
      size+=value.byteLength;
      if(size>limit)throw new Error(message);
      chunks.push(value);
      onProgress?.(size);
    }
  }catch(e){
    await reader.cancel().catch(()=>{});
    throw e;
  }finally{reader.releaseLock()}
}
async function awFindBrowserVideos(url,signal){
  const response=await awBrowserResponse(url,signal);
  const direct=awBrowserVideo(response,url);
  if(direct){await response.body?.cancel();return {title:'',files:[direct]}}
  if(awResponseType(response)!=='text/html'){await response.body?.cancel();return {title:'',files:[]}}
  const page=await awReadBrowserPage(response);
  const title=(page.querySelector('meta[property="og:title"]')?.content||page.querySelector('title')?.textContent||'').replace(/\s+/g,' ').trim().slice(0,240);
  const links=new Set();
  for(const node of page.querySelectorAll('video[src],video source[src],meta[property="og:video:url"],meta[property="og:video:secure_url"],meta[itemprop="contentUrl"]')){
    const value=node.getAttribute('src')||node.getAttribute('content');
    if(!value)continue;
    try{
      const link=awDownloadUrl(new URL(value,response.url||url).href);
      if(link)links.add(link);
    }catch{}
    if(links.size>=4)break;
  }
  const results=await Promise.allSettled([...links].map(async link=>{
    const file=await awBrowserResponse(link,signal);
    const metadata=awBrowserVideo(file,link);
    await file.body?.cancel();
    return metadata;
  }));
  signal.throwIfAborted();
  const files=new Map();
  for(const result of results){
    if(result.status==='fulfilled'&&result.value)files.set(result.value.url,result.value);
  }
  return {title,files:[...files.values()]};
}
const awVideoPixels=file=>(file.width||file.height*16/9||0)*(file.height||0);
function awVideoQuality(file){
  if(!file.height)return 'Source quality';
  return file.width&&file.width<file.height?`${file.width} × ${file.height}`:`${file.height}p`;
}
async function awReadBrowserPage(response){
  const chunks=await awReadLimited(response,2*1024*1024,'This page is too large to check in the browser.');
  return awParsePage(await new Blob(chunks).text());
}
function awParsePage(html){
  const page=document.createElement('template');
  page.innerHTML=html;
  return page.content;
}
const awSiteHost=url=>new URL(url).hostname.replace(/^www\./i,'');
function awSiteUrl(value,base){
  try{
    const url=awDownloadUrl(new URL(value,base).href);
    return url&&awSiteHost(url)===awSiteHost(base)?url:'';
  }catch{return ''}
}
function awHentaiCityMediaUrl(value,base){
  if(typeof value!=='string'||!value.trim())return null;
  try{
    const url=new URL(value,base);
    return url.origin==='https://hls.hentaicity.com'&&!url.username&&!url.password?url:null;
  }catch{return null}
}
async function awReadHentaiCityPlaylist(url,signal){
  const response=await fetch(url,{credentials:'omit',redirect:'error',signal});
  if(!response.ok)throw new Error('The provider playlist is unavailable. Reopen the video to refresh it.');
  const text=await new Blob(await awReadLimited(response,1024*1024,'The provider playlist is too large.')).text();
  if(!text.startsWith('#EXTM3U'))throw new Error('The provider did not return a playable playlist.');
  return text.split(/\r?\n/).map(line=>line.trim());
}
async function awFindHentaiCityDownloads(url,signal){
  const playlist=await awReadHentaiCityPlaylist(url,signal);
  return playlist.flatMap((line,index)=>{
    if(!line.startsWith('#EXT-X-STREAM-INF:')||/[,\s]AUDIO=/.test(line))return [];
    const quality=line.match(/\bRESOLUTION=(\d+)x(\d+)/i);
    const variant=awHentaiCityMediaUrl(playlist[index+1],url);
    if(!quality||!variant?.pathname.endsWith('.m3u8'))return [];
    const height=Number(quality[2]);
    return [{url:variant.href,width:Number(quality[1]),height,hls:true,filename:`ggg1-${height}p.mp4`}];
  });
}
let awMuxLoad;
function awLoadMp4Muxer(){
  if(window.muxjs?.mp4?.Transmuxer)return Promise.resolve(window.muxjs.mp4.Transmuxer);
  return awMuxLoad??=new Promise(resolve=>{
    const script=document.createElement('script');
    script.src='https://cdn.jsdelivr.net/npm/mux.js@7.1.0/dist/mux.min.js';
    script.integrity='sha384-ARvQ0P/9T29n3yLW5vHBn+tP8VWunFII2YrYYoc0gq20czwJY1BO2nOq0lDLuXSj';
    script.crossOrigin='anonymous';
    script.onload=script.onerror=()=>{
      const muxer=window.muxjs?.mp4?.Transmuxer;
      if(!muxer)awMuxLoad=null;
      resolve(muxer);
    };
    document.head.append(script);
  });
}
function awHentaiCitySegments(playlist,url){
  const unsupported=playlist.some(line=>/^#EXT-X-(?:KEY|MAP|BYTERANGE|DISCONTINUITY)(?::|$)/.test(line));
  const segments=playlist.filter(line=>line&&!line.startsWith('#')).map(line=>awHentaiCityMediaUrl(line,url));
  if(unsupported||!playlist.includes('#EXT-X-ENDLIST')||!segments.length||segments.some(segment=>!segment?.pathname.endsWith('.ts')))
    throw new Error('This stream cannot be saved as a video file.');
  return segments;
}
async function awHentaiCityDownloadSegments(url,signal){
  return awHentaiCitySegments(await awReadHentaiCityPlaylist(url,signal),url);
}
async function awFetchHentaiCitySegment(url,signal){
  const response=await fetch(url,{credentials:'omit',redirect:'error',signal});
  if(!response.ok||!response.body){
    await response.body?.cancel();
    const denied=[401,403,451,472].includes(response.status);
    const error=new Error(denied?'The video server denied access to the download.'
      :`The video server could not send a segment (HTTP ${response.status}).`);
    error.status=response.status;
    throw error;
  }
  return response;
}
function awDownloadSegmentError(error,position){
  if(error.name==='TimeoutError')return new Error(`The video server took too long to send ${position}.`);
  if(error instanceof TypeError)return new Error(`The browser could not read ${position}. The video server may be blocking access.`);
  return error;
}
async function awSaveHentaiCityStream(file,show,signal){
  let handle;
  if(typeof window.showSaveFilePicker==='function'&&window.top===window){
    try{handle=await window.showSaveFilePicker({suggestedName:file.filename})}
    catch(error){if(error.name!=='SecurityError')throw error}
  }
  signal?.throwIfAborted();
  show('Preparing the MP4 export…');
  const playlistSignal=signal?AbortSignal.any([signal,AbortSignal.timeout(20000)]):AbortSignal.timeout(20000);
  const [segments,Muxer]=await Promise.all([
    awHentaiCityDownloadSegments(file.url,playlistSignal).catch(error=>{
      throw awDownloadSegmentError(error,'the video playlist');
    }),
    awLoadMp4Muxer()
  ]);
  signal?.throwIfAborted();
  if(!Muxer)throw new Error('Could not load the MP4 converter. Try again.');
  const muxer=new Muxer({remux:true});
  const writer=handle?await handle.createWritable():null;
  const chunks=[];
  let size=0,started=false,output=[];
  muxer.on('data',segment=>{
    if(!started){output.push(segment.initSegment);started=true}
    output.push(segment.data);
  });
  const download=new AbortController();
  const pending=new Map();
  async function fetchSegment(index){
    for(let attempt=0;attempt<2;attempt++){
      try{
        const segmentSignal=AbortSignal.any([download.signal,AbortSignal.timeout(25000),...(signal?[signal]:[])]);
        const response=await awFetchHentaiCitySegment(segments[index],segmentSignal);
        return {parts:await awReadLimited(response,AW_BROWSER_SAVE_LIMIT,'The video segment is too large.')};
      }catch(error){
        const temporary=error.name==='TimeoutError'||error instanceof TypeError||error.status===429||error.status>=500;
        if(attempt===0&&temporary&&!download.signal.aborted&&!signal?.aborted)continue;
        return {error:awDownloadSegmentError(error,`segment ${index+1} of ${segments.length}`)};
      }
    }
  }
  function prefetch(index){
    if(index<segments.length)pending.set(index,fetchSegment(index));
  }
  try{
    prefetch(0);
    for(let index=0;index<segments.length;index++){
      show(index===0?`Fetching the first video segment… 0 of ${segments.length}`:
        `Preparing MP4… ${Math.floor(index/segments.length*100)}% (${index} of ${segments.length} segments)`);
      const {parts,error}=await pending.get(index);
      signal?.throwIfAborted();
      if(error)throw error;
      pending.delete(index);
      if(index===0){prefetch(1);prefetch(2)}
      prefetch(index+3);
      for(const part of parts)muxer.push(part);
      muxer.flush();
      for(const part of output){
        if(writer)await writer.write(part);
        else{
          size+=part.byteLength;
          if(size>AW_BROWSER_SAVE_LIMIT)throw new Error('This MP4 needs Chrome or Edge’s Save As dialog.');
          chunks.push(part);
        }
      }
      output=[];
    }
    if(!started)throw new Error('The stream could not be converted to MP4.');
    if(writer)await writer.close();
    else saveFile(file.filename,new Blob(chunks,{type:'video/mp4'}),'video/mp4','');
    return writer?'MP4 saved.':'MP4 download started. Check your browser downloads.';
  }catch(error){
    if(writer)await writer.abort().catch(()=>{});
    throw error;
  }finally{download.abort();muxer.dispose()}
}

async function awStartNativeVideoDownload(file){
  const worker=navigator.serviceWorker?.controller;
  const url=awWebUrl(file.url);
  const eporner=url?.protocol==='https:'&&!url.port&&
    (url.hostname==='eporner.com'||url.hostname.endsWith('.eporner.com'))&&/\.mp4$/i.test(url.pathname);
  if(!worker||(!eporner&&!awCloudMediaUrl(file.url)))return false;
  const id=crypto.randomUUID(),channel=new MessageChannel();
  const ready=await new Promise(resolve=>{
    const timer=setTimeout(()=>resolve(false),1000);
    channel.port1.onmessage=event=>{
      clearTimeout(timer);
      resolve(event.data===true);
    };
    worker.postMessage({type:'watch-download',id,url:file.url,filename:file.filename},[channel.port2]);
  });
  channel.port1.close();
  if(!ready||!bonusQuizOwner())return false;
  const frame=document.createElement('iframe');
  frame.hidden=true;
  frame.title='Video download';
  frame.referrerPolicy='no-referrer';
  frame.src=new URL('watch-download/'+id,location.href).href;
  document.body.appendChild(frame);
  setTimeout(()=>frame.remove(),600000);
  return true;
}

async function awSaveBrowserVideo(file,show,signal){
  signal?.throwIfAborted();
  if(awLinkPageActive()&&bonusQuizOwner()&&await awStartNativeVideoDownload(file))
    return 'Download requested. You can keep using LockInLah. Check your browser downloads for progress.';
  if(new URL(file.url).origin===location.origin){
    const link=document.createElement('a');
    link.href=file.url;
    link.download=file.filename;
    document.body.appendChild(link);link.click();link.remove();
    return 'Download started. Check your browser downloads.';
  }
  let handle;
  if(typeof window.showSaveFilePicker==='function'&&window.top===window){
    try{handle=await window.showSaveFilePicker({suggestedName:file.filename})}
    catch(e){if(e.name!=='SecurityError')throw e}
  }
  const largeMessage='This file needs Chrome or Edge’s Save As dialog. Open LockInLah in its own browser tab and try again.';
  if(!handle&&file.size>AW_BROWSER_SAVE_LIMIT)throw new Error(largeMessage);
  show('Downloading video…');
  const response=await awBrowserResponse(file.url,signal);
  const checked=awBrowserVideo(response,file.url);
  if(!checked||!response.body){
    await response.body?.cancel();
    throw new Error('The video link no longer returns a video file. Check the page again.');
  }
  let lastProgress=0,received=0;
  const progress=bytes=>{
    const now=performance.now();
    if(now-lastProgress<250)return;
    lastProgress=now;
    const total=checked.size;
    show(total>0?`Downloading video… ${Math.min(100,Math.floor(bytes/total*100))}% · ${npSize(bytes)} of ${npSize(total)}`:
      `Downloading video… ${npSize(bytes)}`);
  };
  if(handle){
    const counter=new TransformStream({transform(chunk,controller){
      received+=chunk.byteLength;progress(received);controller.enqueue(chunk);
    }});
    try{
      const writer=await handle.createWritable();
      await response.body.pipeThrough(counter).pipeTo(writer,{signal});
    }
    catch(e){await response.body.cancel().catch(()=>{});throw e}
    return 'Video saved.';
  }
  const chunks=await awReadLimited(response,AW_BROWSER_SAVE_LIMIT,largeMessage,progress);
  signal?.throwIfAborted();
  saveFile(file.filename,new Blob(chunks,{type:checked.type}),checked.type,'');
  return 'Download started. Check your browser downloads.';
}
const awHostKey=(owner=SY.user?.uid||'device')=>'lil-video-host:'+owner;
let awHostSync;
function awHostedConfig(){
  return ls.get(awHostKey(),null);
}
function awValidateHostedConfig(source){
  const value=awDownloadUrl(source?.endpoint);
  const address=value?new URL(value):null;
  const local=location.hostname==='localhost'&&address?.hostname==='localhost';
  if(!address||(!local&&address.protocol!=='https:')||address.hash||address.search)
    throw new Error('Enter the hosted downloader’s HTTPS address.');
  if(!/^[A-Za-z0-9._~+\/-]{32,}={0,2}$/.test(source?.token||''))
    throw new Error('Enter the private access key.');
  return {endpoint:address.href.replace(/\/+$/,''),token:source.token};
}
function awHostedAccountRef(){
  const user=SY.user;
  return ANIME_MANAGER&&user&&!user.isAnonymous&&SY.db&&SY.fs?.doc&&SY.fs.onSnapshot?
    SY.fs.doc(SY.db,'users',user.uid,'privateSettings','hostedDownloader'):null;
}
function awStopHostedSync(){
  awHostSync?.stop?.();
  awHostSync=null;
}
function awWatchHostedSync(){
  const ref=awHostedAccountRef();
  const owner=SY.user?.uid;
  if(!ref)return;
  if(awHostSync?.owner===owner&&!awHostSync.failed)return awHostSync;
  awStopHostedSync();
  let ready;
  const watch=awHostSync={owner,loading:true,ready:new Promise(resolve=>{ready=resolve})};
  const current=()=>watch===awHostSync&&SY.user?.uid===owner;
  const done=()=>{
    if(!current())return;
    watch.loading=false;
    ready();
    const form=document.getElementById('aw-host-form');
    if(form&&(form.elements.endpoint.readOnly||!form.matches(':focus-within')))form.dispatchEvent(new Event('aw-host-sync'));
  };
  watch.stop=SY.fs.onSnapshot(ref,{includeMetadataChanges:true},async snapshot=>{
    if(!current()||snapshot.metadata?.fromCache)return;
    try{
      if(snapshot.exists()){
        const data=snapshot.data();
        if(data?.version!==1)return;
        if(data.config===null)ls.del(awHostKey(owner));
        else ls.set(awHostKey(owner),awValidateHostedConfig(data.config));
      }else if(!watch.seeding){
        const local=awHostedConfig();
        if(local){
          const config=awValidateHostedConfig(local);
          watch.seeding=true;
          try{
            await SY.fs.runTransaction(SY.db,async tx=>{
              if(!(await tx.get(ref)).exists()&&current())tx.set(ref,{version:1,config});
            });
          }finally{watch.seeding=false}
        }
      }
    }catch{watch.failed=true}
    finally{done()}
  },()=>{watch.failed=true;done()});
  return watch;
}
async function awHostedConfigReady(){
  const watch=awWatchHostedSync();
  if(watch?.loading&&!awHostedConfig()){
    let timeout;
    await Promise.race([watch.ready,new Promise(resolve=>{timeout=setTimeout(resolve,5000)})]);
    clearTimeout(timeout);
  }
  return awHostedConfig();
}
function awBindHostedSettings(section){
  const form=section.querySelector('#aw-host-form');
  const endpoint=form.elements.endpoint,token=form.elements.token;
  const note=section.querySelector('[role="status"]'),card=section.querySelector('.aw-host-card');
  const cancel=form.querySelector('button[type="button"]');let open=false;
  const submit=form.querySelector('button[type="submit"]');
  function refresh(){
    const config=awHostedConfig();
    const waiting=!config&&awHostSync?.loading;
    endpoint.value=config?.endpoint||'';
    endpoint.readOnly=!!config||!!waiting;
    token.closest('label').hidden=!!config||!!waiting;
    token.disabled=!!config||!!waiting;
    submit.hidden=!!config||!!waiting;
    token.value='';if(config)open=false;
    card.innerHTML=awDownloaderCard();card.hidden=open;card.style.display=open?'none':'grid';form.hidden=!open;
    note.textContent=awHostSync?.loading?'Checking saved connection…':
      config&&(!awHostedAccountRef()||awHostSync?.failed)?'Saved in this browser only.':'';
  }
  async function save(config){
    const owner=SY.user?.uid,ref=awHostedAccountRef();
    submit.disabled=cancel.disabled=true;
    try{
      if(ref)await SY.fs.setDoc(ref,{version:1,config});
      if(SY.user?.uid!==owner)return;
      if(config)localStorage.setItem(awHostKey(),JSON.stringify(config));
      else localStorage.removeItem(awHostKey());
      refresh();
      if(!config)note.textContent=ref?'Connection cleared from your account.':'Connection cleared from this browser.';
    }catch{note.textContent='Could not update the hosted downloader connection. Check your connection and try again.'}
    finally{submit.disabled=cancel.disabled=false}
  }
  awWatchHostedSync();
  refresh();
  form.addEventListener('aw-host-sync',refresh);
  form.onsubmit=event=>{
    event.preventDefault();
    if(awHostedConfig())return;
    try{void save(awValidateHostedConfig({endpoint:endpoint.value.trim(),token:token.value.trim()}))}
    catch(error){note.textContent=error.message}
  };
  card.onclick=event=>{
    const act=event.target.closest('[data-host]')?.dataset.host;
    if(act==='add'){open=true;note.textContent='';refresh();if(!endpoint.readOnly)endpoint.focus()}
    else if(act==='clear')showModal('Clear the downloader connection?','You will need its address and access key to connect again.','Clear',()=>void save(null),true);
  };
  cancel.onclick=()=>{open=false;refresh()};
}
async function awHostedRequest(config,path,body,signal){
  let response;
  try{
    response=await fetch(config.endpoint+path,{
      method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+config.token},
      body:JSON.stringify(body),credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal
    });
  }catch(error){
    if(signal.aborted)throw signal.reason;
    throw Object.assign(new Error('Could not reach the hosted downloader. Check Settings → Connections.'),{offline:true});
  }
  const result=await response.json().catch(()=>null);
  if(!response.ok){
    const error=new Error(typeof result?.error==='string'?result.error.slice(0,300):'The hosted downloader could not check this link.');
    error.status=response.status;
    throw error;
  }
  return result;
}
async function awFindHostedVideos(url,config,signal){
  let result;
  try{result=await awHostedRequest(config,'/probe',{url},signal)}
  catch(error){
    if(!error.offline||signal.aborted)throw error;
    // A sleeping host may need to wake before it can accept a probe.
    const health=await fetch(config.endpoint+'/health',{signal:AbortSignal.any([signal,AbortSignal.timeout(8000)]),
      credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store'}).catch(()=>null);
    signal.throwIfAborted();
    if(!health?.ok||!(await health.json().catch(()=>null))?.ready)
      throw new Error('Downloader unreachable from this browser. Check the server address and allowed site in Settings → Connections.');
    try{result=await awHostedRequest(config,'/probe',{url},signal)}
    catch(retry){
      if(!retry.offline)throw retry;
      throw new Error('Downloader is online but the video check failed. Verify that this site is allowed to send requests.');
    }
  }
  const files=(Array.isArray(result?.files)?result.files:[]).slice(0,12).flatMap(file=>{
    if(typeof file?.filename!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(file.ticket||''))return [];
    return [{...file,duration:result.duration,hosted:config.endpoint+'/download/'+file.ticket}];
  });
  return {title:typeof result?.title==='string'?result.title.slice(0,240):'',files};
}
function awPlayerDownloads(cloud){
  const title=awBrowseSelection()?.title||'video';
  const filename=(title.replace(/[^\p{L}\p{N}._() -]/gu,'_').slice(0,110)||'video')+'.mp4';
  const files=new Map();
  for(const source of AW.sources||[]){
    const url=cloud?awCloudMediaUrl(source.url):awDownloadUrl(source.url);
    if(!url||(!cloud&&!/\.mp4$/i.test(source.filename)))continue;
    files.set(url,{url,filename,height:source.height,width:source.width,size:source.size});
  }
  if(cloud){
    const url=awCloudMediaUrl(AW.streamUrl);
    if(url&&!files.has(url))files.set(url,{url,filename});
  }
  return files.size?{title,files:[...files.values()]}:null;
}
function awBindDownloadForm(form,{signal:lifetime,allowed,hosted=true,currentStream=true,resolveStream,trigger,playerFiles}={}){
  const field=form.querySelector('#aw-download-url');
  const status=form.querySelector('#aw-download-status');
  const result=form.querySelector('#aw-browser-result');
  const title=form.querySelector('#aw-browser-title');
  const details=form.querySelector('#aw-browser-details');
  const options=form.querySelector('#aw-browser-video');
  const find=form.querySelector('button[type="submit"]');
  const save=form.querySelector('#aw-browser-save');
  let files=[],pageTitle='',check,availabilityCheck;
  if(trigger){
    const panel=form.parentElement;
    find.hidden=true;
    trigger.onclick=()=>{
      if(find.disabled)return;
      const open=panel.hidden||result.hidden;
      panel.hidden=!open;
      trigger.setAttribute('aria-expanded',String(open));
      if(open&&result.hidden)form.requestSubmit();
      if(open)panel.scrollIntoView({block:'nearest'});
    };
  }
  lifetime?.addEventListener('abort',()=>{check?.abort();availabilityCheck?.abort()},{once:true});
  function show(message){status.textContent=message;status.hidden=!message}
  function showSelection(){
    const file=files[Number(options.value)];
    if(!file)return;
    save.disabled=options.disabled||!!file.used||(file.hls&&file.available!==true);
    title.textContent=pageTitle||file.filename;
    details.textContent=[file.width&&file.height?`${file.width} × ${file.height}`:'',file.duration>0?musicTime(file.duration):'',file.size>0?npSize(file.size):''].filter(Boolean).join(' · ');
    details.hidden=!details.textContent;
  }
  function showOptions(selected=0){
    const qualities=files.map(file=>file.checkingQuality?'Checking resolution…':awVideoQuality(file));
    options.replaceChildren(...files.map((file,index)=>{
      const quality=qualities[index];
      const label=qualities.indexOf(quality)===qualities.lastIndexOf(quality)?quality:`${quality} · ${file.filename}`;
      return new Option(label,index);
    }));
    options.selectedIndex=selected;
    showSelection();
  }
  async function checkQuality(file,request,config){
    if(!file||file.height||file.checkedQuality||file.hosted&&!file.detailsAvailable)return;
    file.checkedQuality=file.checkingQuality=true;
    showOptions(options.selectedIndex);
    try{
      const data=file.hosted?await awHostedRequest(config,'/details',{ticket:file.ticket},
        AbortSignal.any([request.signal,AbortSignal.timeout(26000)])):await readVideoMetadata(file.url,request.signal);
      for(const key of ['width','height','duration']){
        if(Number.isFinite(data?.[key])&&data[key]>0)file[key]=data[key];
      }
    }catch{}
    finally{
      file.checkingQuality=false;
      if(check===request&&!request.signal.aborted&&form.isConnected&&!result.hidden)showOptions(options.selectedIndex);
    }
  }
  async function checkAvailability(file){
    availabilityCheck?.abort();
    if(!file?.hls)return;
    if(file.available===true){show('');return}
    const request=availabilityCheck=new AbortController();
    const signal=AbortSignal.any([request.signal,AbortSignal.timeout(10000)]);
    const selected=()=>!request.signal.aborted&&form.isConnected&&files[Number(options.value)]===file;
    show('Checking whether this quality can download…');
    try{
      const [first]=await awHentaiCityDownloadSegments(file.url,signal);
      const reader=(await awFetchHentaiCitySegment(first,signal)).body.getReader();
      try{
        const {value}=await reader.read();
        if(!value?.byteLength)throw new Error('The video server sent an empty segment.');
      }finally{void reader.cancel().catch(()=>{})}
      if(selected()){file.available=true;showSelection();show('')}
    }catch(error){
      if(selected())show(awDownloadSegmentError(error,'the first video segment').message);
    }
  }
  function reset(){
    check?.abort();availabilityCheck?.abort();result.hidden=true;files=[];show('');
    find.disabled=false;
  }
  function getUrl(){
    const url=awDownloadUrl(field.value.trim());
    if(!url)show('Select a video before checking download options.');
    return url;
  }
  field.addEventListener('input',reset);
  field.addEventListener('focus',()=>{
    const config=hosted?awHostedConfig():null;
    if(config)fetch(config.endpoint+'/health',{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(90000)})
      .catch(()=>{});
  },{once:true});
  options.addEventListener('change',()=>{
    showSelection();show('');
    if(check)checkQuality(files[Number(options.value)],check,awHostedConfig());
    void checkAvailability(files[Number(options.value)]);
  });
  form.onsubmit=async event=>{
    event.preventDefault();
    if(lifetime?.aborted)return;
    reset();
    const url=getUrl();
    if(!url)return;
    const request=check=new AbortController();
    find.disabled=true;
    show('Checking the link…');
    let waiting;
    try{
      if(allowed&&!await allowed()){show('Could not verify media access.');return}
      if(request.signal.aborted||!form.isConnected)return;
      let found=playerFiles?.(),config=null;
      if(!found){
        config=hosted?await awHostedConfigReady():null;
        const quickFallback=config&&currentStream&&new URL(url).origin!==location.origin;
        const providerStream=resolveStream?await resolveStream().catch(()=>null):currentStream?AW.streamUrl:null;
        if(request.signal.aborted||!form.isConnected)return;
        const browserSignal=AbortSignal.any([request.signal,AbortSignal.timeout(quickFallback?3000:15000)]);
        const stream=providerStream?awHentaiCityMediaUrl(providerStream):null;
        found=stream?.pathname.endsWith('.m3u8')
          ?{title:'Provider stream · MP4',files:await awFindHentaiCityDownloads(stream.href,browserSignal).catch(()=>[])}
          :{title:'',files:[]};
        if(!found.files.length)found=await awFindBrowserVideos(url,browserSignal).catch(error=>{
          if(request.signal.aborted||!config)throw error;
          return {title:'',files:[]};
        });
      }
      if(request.signal.aborted||!form.isConnected)return;
      found.files=found.files.filter(file=>file.hls||/\.mp4$/i.test(file.filename));
      if(!found.files.length&&config){
        show('Checking with your hosted downloader…');
        waiting=setTimeout(()=>{
          if(check===request&&!request.signal.aborted)show('Still waiting for the hosted downloader…');
        },8000);
        found=await awFindHostedVideos(url,config,AbortSignal.any([request.signal,AbortSignal.timeout(65000)]));
      }
      if(request.signal.aborted||!form.isConnected)return;
      found.files=found.files.filter(file=>file.hls||/\.mp4$/i.test(file.filename));
      if(!found.files.length){show('This source did not offer an MP4 download.');return}
      pageTitle=found.title;
      files=found.files.sort((a,b)=>awVideoPixels(b)-awVideoPixels(a));
      showOptions();
      result.hidden=false;
      if(trigger){options.focus({preventScroll:true});result.scrollIntoView({block:'nearest'})}
      show('');
      files.filter((file,index)=>!file.hosted||index===0).forEach(file=>checkQuality(file,request,config));
      void checkAvailability(files[Number(options.value)]);
    }catch(e){
      if(!request.signal.aborted)show(e.name==='TimeoutError'?'The source took too long to respond.':e.message);
    }finally{clearTimeout(waiting);if(check===request)find.disabled=false}
  };
  save.onclick=async()=>{
    const file=files[Number(options.value)];
    if(trigger&&(!awLinkPageActive()||!bonusQuizOwner()||!form.isConnected||!allowed?.()))return;
    if(lifetime?.aborted||!file||file.used||(file.hls&&file.available!==true))return;
    if(file.hosted){
      const frame=document.createElement('iframe');
      frame.setAttribute('sandbox','allow-downloads');
      frame.referrerPolicy='no-referrer';frame.hidden=true;
      frame.src=file.hosted;document.body.appendChild(frame);
      setTimeout(()=>frame.remove(),600000);
      file.used=true;save.disabled=true;
      result.hidden=true;
      show(file.merged?'Download requested. The server joins the video and audio before sending the file.':'Download requested. Check your browser’s downloads.');
      return;
    }
    const request=check;
    save.disabled=field.disabled=find.disabled=options.disabled=true;
    try{
      const saveVideo=file.hls?awSaveHentaiCityStream:awSaveBrowserVideo;
      const message=await saveVideo(file,text=>{if(check===request)show(text)},lifetime);
      if(check===request){result.hidden=true;show(message)}
    }catch(e){if(check===request)show(e.name==='AbortError'?'Save cancelled.':e.message||'The download failed.')}
    finally{field.disabled=options.disabled=false;if(check===request)save.disabled=find.disabled=false}
  };
}
function awDownloadFormHTML(source){
  return `      <form id="aw-download-form">
        <input id="aw-download-url" type="hidden" value="${esc(source)}">
        <button type="submit" class="btn">Check download qualities</button>
        <div id="aw-browser-result" hidden>
          <div class="aw-download-summary" aria-live="polite">
            <strong id="aw-browser-title"></strong>
            <p id="aw-browser-details" class="mut" hidden></p>
          </div>
          <div class="aw-download-choice">
            <label for="aw-browser-video">Download quality</label>
            <select id="aw-browser-video"></select>
            <button id="aw-browser-save" type="button" class="btn">Download video</button>
          </div>
        </div>
        <p id="aw-download-status" class="mut" role="status" hidden></p>
      </form>
  `;
}
function awDownloaderCard(){
  const config=awHostedConfig(),icon=(a,i,t)=>`<button type="button" class="chip nt-ic" data-host="${a}" title="${t}" aria-label="${t}" style="width:36px!important;height:36px!important;min-width:36px!important;min-height:36px!important;padding:0!important;display:inline-flex;align-items:center;justify-content:center;flex:none">${ic(i)}</button>`;
  return connectionServiceCard('film','Hosted Downloader','Video downloads','Saves videos through your own server.',config?.endpoint||'',config?icon('clear','trash','Clear connection'):icon('add','plus','Connect a downloader'));
}
function awDownloaderSettingsHTML(){
  return `<div id="aw-downloader-settings" style="display:grid;min-width:0"><div class="aw-host-card" style="display:grid;min-width:0">${awDownloaderCard()}</div>
        <form id="aw-host-form" class="feat-card" hidden>
          <div class="aw-settings-fields">
            <label class="aw-host-address">Downloader address<input name="endpoint" type="url" placeholder="https://downloads.example.com" required readonly></label>
            <label class="aw-host-address">Access key<input name="token" type="password" autocomplete="off" required></label>
          </div>
          <div class="row"><button type="submit" class="btn">Save</button><button type="button" class="chip">Cancel</button></div>
        </form>
        <p class="mut aw-host-status" role="status" style="margin:6px 2px 0;font-size:12px"></p>
  </div>`;
}
