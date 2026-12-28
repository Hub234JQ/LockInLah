// Only the catalog is read here. The provider player loads on an explicit selection.
const awFrameSources={
  openVideo:{host:'video.blender.org',images:'video.blender.org',api:true,label:'Blender'},
  openFr:{host:'framatube.org',images:'framatube.org',api:true,label:'FramaTube'},
  openIt:{host:'video.linux.it',images:'video.linux.it',api:true,label:'Linux Italia'},
  openMap:{host:'peertube.openstreetmap.fr',images:'peertube.openstreetmap.fr',api:true,label:'OpenStreetMap France'},
  p4:{host:'www.youjizz.com',images:'cdne-pics.youjizz.com'},
  p2:{host:'www.whoreshub.com',images:'wh.cdntrex.com',path:'videos'},
  p3:{host:'www.porntrex.com',images:'ptx.cdntrex.com',path:'video'}
};
function awFrameLink(url){
  if(!url||url.protocol!=='https:'||url.port||url.username||url.password)return null;
  for(const [key,source] of Object.entries(awFrameSources)){
    if(url.hostname!==source.host)continue;
    if(key==='p4'){
      if(!/^\/videos\/[\w%-]+-\d+\.html$/.test(url.pathname))return null;
      const src=url.origin+url.pathname;
      return {src,watch:src,source:key};
    }
    if(source.api){
      const id=url.pathname.match(/^\/videos\/(?:embed|watch)\/([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})\/?$/i)?.[1];
      if(!id)return null;
      return {src:url.origin+'/videos/embed/'+id,watch:url.origin+'/videos/watch/'+id,source:'openVideo'};
    }
    const match=url.pathname.match(/^\/(embed|videos?)\/([1-9]\d{0,11})(?:\/([^/]+))?\/?$/);
    if(!match||!(match[1]===source.path||match[1]==='embed'&&!match[3]))return null;
    const src=url.origin+'/embed/'+match[2];
    return {src,watch:url.href,source:key};
  }
  return null;
}
function awFrameImage(value,key){
  const url=awWebUrl(value);
  if(!url||url.protocol!=='https:'||url.port||!url.pathname.match(/\.(jpe?g|webp|png)$/i))return '';
  return Object.entries(awFrameSources).some(([id,source])=>(!key||id===key)&&url.hostname===source.images)?url.href:'';
}
function awFrameItems(page,key){
  const spec=awFrameSources[key],items=new Map();
  const thumbnails=new Map();
  if(key==='p4'){
    for(const img of page.querySelectorAll('a[href] img[data-original]')){
      thumbnails.set(img.closest('a').getAttribute('href'),img.getAttribute('data-original'));
    }
  }
  for(const link of page.querySelectorAll('a[href]')){
    let address;
    try{address=new URL(link.getAttribute('href'),'https://'+spec.host)}catch{continue}
    const embed=awFrameLink(address);
    if(embed?.source!==key||items.has(embed.src))continue;
    const img=link.querySelector('img');
    const title=(link.title||img?.alt||link.textContent||'').replace(/\s+/g,' ').trim();
    if(!title)continue;
    const raw=thumbnails.get(link.getAttribute('href'))||img?.getAttribute('data-src')||img?.getAttribute('src')||'';
    items.set(embed.src,{url:embed.src,source:key,title:title.slice(0,160),
      image:awFrameImage(raw.startsWith('//')?'https:'+raw:raw,key),page:address.origin+address.pathname});
    if(items.size===100)break;
  }
  return [...items.values()];
}
function awP4Path(query,page=1){
  const slug=query.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'');
  if(query&&!slug)throw Error();
  return slug?'/search/'+encodeURIComponent(slug)+'-'+page+'.html':page===1?'/':'/most-popular/'+page+'.html';
}
function awP4Catalog(){
  let owner,task,rows=[],query='',error='',page=0,more=true;
  const form='aw-p4-search';
  const active=()=>awBrowsePageActive()&&AW.browseSource==='p4'&&owner===bonusQuizOwner();
  function reset(value){
    task?.abort();task=null;owner=bonusQuizOwner();query=value;rows=[];error='';page=0;more=true;
  }
  function render(){
    if(owner!==bonusQuizOwner())reset('');
    return awProviderCatalogHTML({form,id:'aw-frame-list',query,cards:rows,busy:!!task,error,
      count:task?'Loading…':awCatalogCount(rows.length),
      shuffle:'<button type="button" class="chip" data-refresh-list>Refresh</button>',
      more:task&&page?'Loading more…':!task&&more&&(page||error)?'<button class="chip" data-next-page>'+(error?'Retry':'Load more')+'</button>':''});
  }
  function paint(){
    const panel=document.getElementById('aw-browse-panel');
    if(active()&&panel){panel.innerHTML=render();bind()}
  }
  async function load(){
    if(!active()||!owner||task||!more)return;
    const request=task=new AbortController();
    error='';paint();
    try{
      const response=await fetch('https://'+awFrameSources.p4.host+awP4Path(query,page+1),{
        signal:AbortSignal.any([request.signal,AbortSignal.timeout(12000)]),
        credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'
      });
      if(!response.ok||!/^text\/html\b/i.test(response.headers.get('content-type')||''))throw Error();
      const doc=await awReadBrowserPage(response),items=awFrameItems(doc,'p4');
      if(task!==request||owner!==bonusQuizOwner())return;
      const seen=new Set(rows.map(row=>row.url));
      rows.push(...items.filter(row=>!seen.has(row.url)));
      page++;
      const nextPath=awP4Path(query,page+1);
      more=rows.length>seen.size&&Array.from(doc.querySelectorAll('a[href]')).some(
        link=>link.getAttribute('href').split('?')[0]===nextPath);
    }catch{
      if(task===request)error='Could not load videos. Please retry.';
    }finally{
      if(task===request){task=null;paint()}
    }
  }
  function bind(){
    document.getElementById(form).onsubmit=event=>{
      event.preventDefault();reset(event.currentTarget.elements.query.value.trim());void load();
    };
    document.querySelector('#aw-frame-list [data-refresh-list]').onclick=()=>{reset(query);void load()};
    const next=document.querySelector('#aw-frame-list [data-next-page]');
    if(next){
      next.onclick=load;
      if(!error)loadWhenNear(next,load);
    }
  }
  return {label:'p4',form,render,bind,items:()=>rows,queue:()=>rows,card:i=>rows[i],
    query:()=>owner===bonusQuizOwner()?query:'',load:()=>{if(!page&&!error)void load()}};
}
function awFrameCatalog(key){
  let owner,request,rows=[],query='',error='';
  const visible=()=>query?rows.filter(item=>item.title.toLowerCase().includes(query.toLowerCase())):rows;
  const form='aw-'+key+'-search';
  const active=()=>awBrowsePageActive()&&AW.browseSource===key&&owner===bonusQuizOwner();
  function render(){
    if(owner!==bonusQuizOwner()){
      request?.abort();request=null;rows=[];query=error='';owner=bonusQuizOwner();
    }
    const cards=visible();
    return awProviderCatalogHTML({
      id:'aw-frame-list',form,query,cards,busy:!!request,error,
      count:rows.length?awCatalogCount(cards.length):'',
      empty:'No matches in the current list.',
      shuffle:`<button type="button" class="chip" data-refresh-list${request?' disabled':''}>${error?'Retry':'Refresh'}</button>`,
      note:'Search this list. Videos open in the provider’s player.'
    });
  }
  function paint(){
    if(!active())return;
    const panel=document.getElementById('aw-browse-panel');
    if(panel){panel.innerHTML=render();bind()}
  }
  async function refresh(){
    if(!active()||!owner||request)return;
    const task=request=new AbortController();
    error='';paint();
    try{
      const response=await fetch('https://'+awFrameSources[key].host+'/',{
        signal:AbortSignal.any([task.signal,AbortSignal.timeout(12000)]),
        credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'
      });
      if(!response.ok||!/^text\/html\b/i.test(response.headers.get('content-type')||'')){
        await response.body?.cancel();throw Error();
      }
      const result=awFrameItems(await awReadBrowserPage(response),key);
      if(!result.length)throw Error();
      if(request===task&&owner===bonusQuizOwner())rows=result;
    }catch{
      if(request===task)error=rows.length?'Could not refresh. Showing the previous list.':'Could not load this source. Retry or choose another source.';
    }finally{
      if(request===task){request=null;paint()}
    }
  }
  function bind(){
    document.getElementById(form).onsubmit=event=>{
      event.preventDefault();query=event.currentTarget.elements.query.value.trim();paint();
    };
    document.querySelector('#aw-frame-list [data-refresh-list]').onclick=refresh;
  }
  return {label:key,form,render,bind,items:visible,queue:visible,card:index=>visible()[index],
    query:()=>owner===bonusQuizOwner()?query:'',load:()=>{if(!rows.length&&!error)void refresh()}};
}
async function awCombinedRows(key,q,signal){
  const matches=item=>String(item.title||'').toLowerCase().includes(q.toLowerCase());
  if(key==='imported')return awImportedWatchRows(false).filter(row=>matches(row)||row.url.toLowerCase().includes(q.toLowerCase()));
  if(key==='cloud')return awCloudItems(await awReadCloudPage(awCloudCatalogURL(q,1).href,signal));
  const options={credentials:'omit',signal,referrerPolicy:'no-referrer',redirect:'error'};
  if(key==='eporner'){
    const url=new URL('api/v2/video/search/',AW_EPORNER);
    url.search=new URLSearchParams({query:q||'all',page:1,per_page:50,order:'latest',format:'json'});
    const r=await fetch(url,options);
    if(!r.ok)throw Error();
    const data=await r.json();
    return data.videos.filter(v=>/^[a-z0-9]{5,32}$/i.test(v.id)&&typeof v.title==='string'&&v.title.trim())
      .map(v=>({source:key,url:AW_EPORNER+'embed/'+v.id+'/',title:v.title.trim().slice(0,160),
        image:awEpornerImage(v.default_thumb?.src),duration:v.length_sec>0?awFmt(v.length_sec):''}));
  }
  const slug=q.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'');
  const path=key==='p4'?awP4Path(q):slug?'/search/'+encodeURIComponent(slug)+'/':'/';
  const r=await fetch('https://'+awFrameSources[key].host+path,options);
  if(!r.ok)throw Error();
  const items=awFrameItems(await awReadBrowserPage(r),key);
  if(!items.length)throw Error();
  return slug?items:items.filter(matches);
}
function awCombinedCatalog(){
  let owner,task,rows=[],query='',failed=[],started=false;
  const form='aw-all-search';
  const active=()=>awBrowsePageActive()&&AW.browseSource==='combined'&&owner===bonusQuizOwner();
  function render(){
    if(owner!==bonusQuizOwner()){
      task?.abort();task=null;owner=bonusQuizOwner();rows=[];query='';failed=[];started=false;
    }
    return awProviderCatalogHTML({form,id:'aw-all-results',cards:rows,query,busy:!!task,
      count:awCatalogCount(rows.length),error:failed.length?'Unavailable · '+failed.join(', '):'',
      note:'Search all sources and your added links.',
      shuffle:'<button type="button" class="chip" data-all-refresh>'+(failed.length?'Retry':'Refresh')+'</button>'});
  }
  function paint(){
    const panel=document.getElementById('aw-browse-panel');
    if(active()&&panel){panel.innerHTML=render();bind()}
  }
  async function search(value){
    if(!active()||!owner)return;
    task?.abort();
    const request=task=new AbortController(),seen=new Set();
    query=value;started=true;failed=[];rows=[];paint();
    await Promise.all(AW_BROWSE_SOURCES.filter(([key])=>key!=='combined').map(async([key,label])=>{
      try{
        const items=await awCombinedRows(key,value,AbortSignal.any([request.signal,AbortSignal.timeout(12000)]));
        if(task!==request||owner!==bonusQuizOwner())return;
        for(const item of items)if(!seen.has(item.url)){seen.add(item.url);rows.push({...item,catalogLabel:sourceDisplayLabel('watch',owner,key,label)})}
      }catch{if(task===request)failed.push(sourceDisplayLabel('watch',owner,key,label))}
      if(task===request)paint();
    }));
    if(task===request){task=null;paint()}
  }
  function bind(){
    document.getElementById(form).onsubmit=e=>{e.preventDefault();void search(e.currentTarget.elements.query.value.trim())};
    document.querySelector('[data-all-refresh]').onclick=()=>search(query);
  }
  return {label:'All',form,render,bind,query:()=>owner===bonusQuizOwner()?query:'',items:()=>rows,queue:()=>rows,
    card:i=>rows[i],load:()=>{if(!started)void search('')}};
}
function awOfficialEmbed(url){
  const frame=awFrameLink(url);
  if(frame)return frame;
  if(url?.protocol!=='https:'||url.port||url.username||url.password)return null;
  if(['hentaicity.com','www.hentaicity.com'].includes(url.hostname)){
    const id=url.pathname.match(/^\/embed\/([a-z0-9]{5,64})\/?$/i)?.[1];
    if(!id)return null;
    const src='https://www.hentaicity.com/embed/'+id;
    return {src,watch:src};
  }
  if(['eporner.com','www.eporner.com'].includes(url.hostname)){
    const id=url.pathname.match(/^\/embed\/([a-z0-9]{5,32})\/?$/i)?.[1];
    if(!id)return null;
    const src=AW_EPORNER+'embed/'+id+'/';
    return {src,watch:AW_EPORNER+'video-'+id+'/'};
  }
  if(!['pornhub.com','www.pornhub.com'].includes(url.hostname))return null;
  const id=url.pathname==='/view_video.php'?url.searchParams.get('viewkey'):
    url.pathname.match(/^\/embed\/([a-z0-9]+)\/?$/i)?.[1];
  if(!id||!/^[a-z0-9]{5,64}$/i.test(id))return null;
  const origin='https://www.pornhub.com';
  return {src:origin+'/embed/'+id,watch:origin+'/view_video.php?viewkey='+id};
}
const AW_EPORNER='https://www.eporner.com/';
const AW_WATCH_PROVIDERS={
  eporner:{
    label:'p1',form:'aw-eporner-search',query:()=>awEpornerCatalogs.eporner.query,
    render:awEpornerCatalogHTML,bind:awBindEpornerCatalog,
    items:()=>awEpornerCatalogs.eporner.items,
    card:index=>{const card=awP1CatalogCards(awEpornerCatalogs.eporner)[index];return card?.seriesEpisodes?.[0]||card},
    queue:()=>awSortCatalog(awEpornerCatalogs.eporner.items,awCatalogSort('eporner')),
    load:()=>{const state=awEpornerCatalogs.eporner;if(!state.page&&!state.loading&&!state.error)void awLoadEpornerCatalog('eporner')}
  },
  hentaicity:{
    label:'ggg1',form:'aw-hc-search',query:()=>AW.hentaiCityQuery,
    render:awHentaiCityHTML,bind:awBindHentaiCityCatalog,
    items:()=>AW.hentaiCity?.items,
    card:index=>AW.hentaiCity?.items[index],
    queue:()=>awSortCatalog(AW.hentaiCity?.items||[],awCatalogSort('hentaicity')),
    load:()=>{if(!AW.hentaiCity)void awLoadHentaiCity()}
  },
  cloud:{
    label:'ggg4',form:'aw-cloud-search',query:()=>awCloudCatalog.query,
    render:awCloudCatalogHTML,bind:awBindCloudCatalog,
    items:awCloudVisibleItems,queue:awCloudVisibleItems,card:index=>awCloudVisibleItems()[index],
    load:()=>{if(awCloudCatalog.items===null&&!awCloudCatalog.error&&!awCloudCatalog.request)void awLoadCloudCatalog()}
  },
  p4:awP4Catalog(),
  p2:awFrameCatalog('p2'),
  p3:awFrameCatalog('p3'),
  combined:awCombinedCatalog(),
  imported:{
    label:'Added links',form:'aw-imported-search',query:()=>AW.importedSearch||'',
    render:awImportedWatchHTML,bind:awBindImportedWatch,
    items:awImportedWatchRows,queue:awImportedWatchRows,card:index=>awImportedWatchRows()[index],
    load:()=>{}
  }
};
const AW_ALL_SOURCES=Object.entries(AW_WATCH_PROVIDERS).filter(([key])=>key!=='combined').map(([key,{label}])=>[key,label]);
const AW_BROWSE_SOURCES=[['combined','All'],...AW_ALL_SOURCES.filter(([key])=>!['hentaicity','p2','p3'].includes(key))];
const AW_LIBRARY_SOURCES=AW_ALL_SOURCES.filter(([key])=>key!=='imported');
const AW_EPORNER_BATCH=100;
const AW_EPORNER_CATEGORIES=[
  ['all','All categories',''],['hentai','ggg-h','hentai'],['race','Race','']
];
const AW_P1_RACES=[
  ['latina','Latina',['latina','latinas','latin','latin american','latino','latinos']],
  ['chinese','Chinese',['chinese','china']],
  ['american','American',['american','usa','united states']],
  ['korean','Korean',['korean','korea','south korean','south korea']],
  ['japanese','Japanese',['japanese','japan','jav']]
];
const awP1Race=value=>AW_P1_RACES.find(([key])=>key===value);
const AW_P1_TAGS=[
  ['','All tags'],['anime-fanservice','Anime fanservice'],['compilation','Compilations'],
  ['episode','Episodes'],['theme','Hypnosis theme']
];
const AW_P1_TAG_SEARCHES={
  'anime-fanservice':['fanservice','fan service','ecchi compilation','hentai version'],
  compilation:['hentai compilation','anime compilation','all sexs scenes'],
  episode:['hentai episode','anime full episode'],
  theme:['hentai saimin']
};
function awP1RestoreTag(value){
  if(value==='collection')return 'compilation';
  if(value==='full-episode'||value==='full')return 'episode';
  return AW_P1_TAGS.some(([key])=>key===value)?value:'';
}
const AW_P1_COMPILATION=/\b(?:compilations?|super[ -]?cuts?|montages?|scene collections?|collections? of scenes|all (?:the )?(?:(?:sexs?|fan[ -]?service|ecchi|best) )?scenes)\b/i;
const AW_P1_EPISODE_TITLE=/\b(?:full episodes?|(?:episodes?|ep\.?)[\s.#-]*\d+|s\d{1,2}[\s.-]*e\d{1,3})\b/i;
const AW_P1_MIXED_FORMAT=/\b(?:3[ -]?d|cgi|blender|sfm|source filmmaker|mmd|mikumikudance|vrchat|unreal engine|ai[ -](?:generated|video|animation|content)|cosplay(?:er|ing)?|live[ -]action|real[ -]life|real people|webcam|onlyfans|jav)\b/i;
const awP1AnimeFanservice=state=>state.category==='hentai'&&state.tag==='anime-fanservice';
const awP1HasMore=state=>Boolean(state.pending?.length||state.searches?.length);
function awP1FanserviceMatch(title,keywords){
  const normalize=text=>text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  title=normalize(title);
  const tags=normalize(keywords);
  if(AW_P1_MIXED_FORMAT.test(title+' '+tags)||
    /\b(?:fan[ -]?(?:made )?animation|fan[ -]made (?:parody|remake)|original animation|motion comic|video game|gameplay|western cartoon|doujin|rule 34)\b/.test(title+' '+tags))return false;
  const fanservice=/\bfan\s*service\b/;
  const collection=/\b(?:compilations?|collections?|clips?|scenes?|supercuts?|highlights?|montage)\b/;
  const editedVersion=/\b(?:hentai|ecchi) version\b/;
  const anime=/\b(?:anime|ecchi)\b/.test(title+' '+tags);
  const subject=title.split(/\b(?:fan\s*service|(?:hentai|ecchi) version)\b/,1)[0]
    .replace(/\b(?:all|anime|animated|hentai|ecchi|cartoon|best|top|only|uncensored)\b/g,'');
  return (fanservice.test(title)&&/[\p{L}]/u.test(subject)&&(anime||collection.test(title)))||
    (anime&&collection.test(title)&&fanservice.test(tags))||
    (anime&&editedVersion.test(title)&&/[\p{L}]/u.test(subject)&&
      (/\buncensored\b/.test(title)||fanservice.test(tags)));
}
const awEpornerCatalogs={eporner:{query:'',items:[],page:0}};
const AW_CATALOG_SORTS=[['','Sort by'],['newest','Newest first'],['oldest','Oldest first'],
  ['longest','Longest first'],['shortest','Shortest first'],['title','Title A–Z']];
const awCatalogSorts={...ls.get('amlq-watch-catalog-sorts',{})};
const awCatalogSort=source=>AW_CATALOG_SORTS.some(([key])=>key===awCatalogSorts[source])?awCatalogSorts[source]:'';
function awSetCatalogSort(source,sort){
  awCatalogSorts[source]=sort;
  ls.set('amlq-watch-catalog-sorts',awCatalogSorts);
}
const awCatalogOrderDays=sort=>sort==='newest'||sort==='oldest';
const awP1ApiOrder=sort=>sort==='longest'||sort==='shortest'?sort:'latest';
function awCatalogSortHTML(source){
  const sort=awCatalogSort(source);
  return `<select name="sort" aria-label="Sort videos">${AW_CATALOG_SORTS.map(([key,label])=>
    `<option value="${key}"${key===sort?' selected':''}>${label}</option>`).join('')}</select>`;
}
function awSortCatalog(items,sort){
  if(!sort)return items;
  if(sort==='title')return items.slice().sort((a,b)=>a.title.localeCompare(b.title,undefined,{sensitivity:'base',numeric:true}));
  const value=awCatalogOrderDays(sort)?item=>Date.parse(item.uploaded)||0:item=>awSecs(item.duration);
  const direction=sort==='oldest'||sort==='shortest'?1:-1;
  return items.map(item=>({item,value:value(item)})).sort((a,b)=>{
    if(!a.value||!b.value)return Number(!a.value)-Number(!b.value);
    return direction*(a.value-b.value);
  }).map(({item})=>item);
}
const awP1CatalogCards=state=>awSortCatalog(
  awP1AnimeFanservice(state)||state.tag==='compilation'?state.items:awP1SeriesItems(state.items),awCatalogSort('eporner'));
function awEpornerImage(value){
  const url=awWebUrl(value);
  return url?.protocol==='https:'&&!url.port&&/^static(?:-[a-z0-9]+)*\.eporner\.com$/.test(url.hostname)?url.href:'';
}
function awCatalogSaveHTML(item,saved){
  return `<button type="button" class="chip aw-catalog-save" data-a="aw-catalog-save" data-v="${esc(item.url)}"
    data-aw-title="${esc(item.title)}" aria-label="${saved?'Saved to Library: ':'Save to Library: '}${esc(item.title)}"${saved?' disabled':''}>${saved?'Saved':'Save'}</button>`;
}
function awCatalogFeaturedHTML(item,action,disabled=false){
  if(!item)return '';
  return `<section class="mg-spot aw-catalog-spot">
    ${item.image?`<img class="aw-spot-image" src="${esc(item.image)}" alt="" referrerpolicy="no-referrer">`:''}
    <div class="mg-spot-txt"><span class="mg-eyebrow">Featured</span><h3>${esc(item.title)}</h3>
    <button type="button" class="btn" ${action}${disabled?' disabled':''}>Watch now</button>
    ${awCatalogSaveHTML(item,awFavorites().some(row=>row.url===item.url))}</div>
  </section>`;
}
function awCatalogCardsHTML(items,selected,action,disabled=false){
  if(!items?.length)return '';
  const saved=new Set(awFavorites().map(row=>row.url));
  return `<div class="aw-hc-grid">${items.map((item,index)=>`<div class="aw-favorite-card aw-catalog-card"><button type="button" class="aw-fa-card aw-hc-card" ${action(index)}${disabled?' disabled':''}
      aria-pressed="${item.url===selected}" aria-label="${esc(item.title)}"${item.duration?' aria-describedby="aw-hc-duration-'+index+'"':''} title="${esc(item.title)}">
    <span class="aw-fa-th aw-hc-thumb">${item.image?`<img src="${esc(item.image)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">`:'<span aria-hidden="true">▶</span>'}
      ${item.duration?`<span class="aw-fa-len" id="aw-hc-duration-${index}">${esc(item.duration)}</span>`:''}</span>
    ${item.catalogLabel?`<small class="mut">${esc(item.catalogLabel)}</small>`: ''}<b>${esc(item.title)}</b><time class="mut" data-upload-date${item.uploaded?` datetime="${esc(item.uploaded)}">${esc(awCatalogUploadDate(item.uploaded))}`:' hidden>'}</time></button>
    ${item.catalogLabel&&!awFavoriteRows([item]).length?'':`<div class="aw-card-actions">${awCatalogSaveHTML(item,saved.has(item.url))}</div>`}</div>`).join('')}</div>`;
}
function awShuffleCatalog(items){
  const first=items[0];
  for(let index=items.length-1;index>0;index--){
    const other=Math.floor(Math.random()*(index+1));
    [items[index],items[other]]=[items[other],items[index]];
  }
  if(items[0]===first)items.push(items.shift());
}
function awP1Episode(title){
  const text=String(title||'').normalize('NFKC').replace(/^watch\s+/i,'').trim();
  const explicit=text.match(/^(.*?)[\s._([–—-]+(?:episode|epis[oó]dio|cap[ií]tulo|ep\.?)[\s.#-]*(\d{1,3})(?!\d)(?!\s*(?:[-–/&+]|and\b|to\b)\s*\d)/i);
  return explicit?awSeriesEpisode(explicit[1].trim()+' ep '+explicit[2]):null;
}
function awP1EpisodeEligible(title,keywords=''){
  const tags=title+' '+keywords;
  return !!awP1Episode(title)&&/\b(?:hentai|anime)\b/i.test(tags)&&!awEpisodeExcluded(tags);
}
function awEpisodeExcluded(text){
  return AW_P1_MIXED_FORMAT.test(text)||AW_P1_COMPILATION.test(text)||
    /\b(?:fan[ -]?service|trailers?|previews?|highlights?|clips?|livestreams?|webcam|stripchat|fan[ -]made|parod(?:y|ies))\b/i.test(text);
}
function awWatchEpisode(item){
  if(!item)return null;
  if(item.url.startsWith(AW_EPORNER)){
    if(item.source!=='jav'&&(item.seriesEpisode??awP1EpisodeEligible(item.title)))return awP1Episode(item.title);
  }else if(item.url.startsWith(AW_HENTAICITY_HOME)&&!awEpisodeExcluded(item.title)){
    return awSeriesEpisode(item.title);
  }
  return null;
}
function awP1SeriesItems(items){
  const groups=new Map();
  const cards=[];
  for(const item of items){
    const episode=awWatchEpisode(item);
    if(!episode){cards.push(item);continue}
    let group=groups.get(episode.key);
    if(!group){
      group={name:episode.name,episodes:new Map()};
      groups.set(episode.key,group);
      cards.push(group);
    }
    const uploads=group.episodes.get(episode.number)||[];
    uploads.push(item);
    group.episodes.set(episode.number,uploads);
  }
  return cards.map(card=>{
    if(!card.episodes)return card;
    const episodes=[...card.episodes].sort(([a],[b])=>a-b)
      .map(([number,uploads])=>{
        uploads.sort((a,b)=>awSecs(b.duration)-awSecs(a.duration));
        return {...uploads[0],number,alternates:uploads.slice(1)};
      });
    return {...episodes[0],title:episodes.length>1?card.name:episodes[0].title,seriesEpisodes:episodes};
  });
}
function awProviderCatalogHTML({id,form,query,filters='',shuffle='',note='',cards,position=index=>index,featured,
  count='',busy=false,error='',empty='No videos found.',more='',disabled=false}){
  const action=index=>`data-a="aw-browse-play" data-v="${position(index)}"`;
  return `<section id="${id}" class="zone aw-source-catalog" aria-busy="${busy}">
    <div class="aw-source-tools"${filters||shuffle?'':' hidden'}>
      <form id="${form}" class="aw-source-filters"${filters?'':' hidden'}>${filters}</form>
      ${shuffle}
    </div>
    ${note?`<p class="mut aw-source-note">${esc(note)}</p>`:''}
    ${awCatalogFeaturedHTML(featured,action(0),disabled)}
    <div class="mg-sec-h aw-source-results">
      <h3>${query?`Results for “${esc(query)}”`:'Videos'}</h3>
      ${query?'<button type="button" class="chip" data-clear-query>Clear search</button>':''}
      <span class="mut" role="status">${esc(count)}</span>
    </div>
    <div id="aw-catalog-save-status" class="mut" role="status"></div>
    ${awCatalogCardsHTML(cards,AW.videoInput,action,disabled)}
    ${error||(!cards.length&&!busy)?`<p class="mut" role="status">${esc(error||empty)}</p>`:''}
    ${more?`<div class="aw-source-more">${more}</div>`:''}
    ${busy?pageLoader(cards.length?'Loading more…':query?'Searching videos…':'Loading videos…'):''}
  </section>`;
}
function awEpornerCatalogHTML(){
  const state=awEpornerCatalogs[AW.browseSource],category=state.category||'all';
  const sort=awCatalogSort(AW.browseSource),cards=awP1CatalogCards(state);
  return awProviderCatalogHTML({
    id:'aw-eporner-catalog',form:AW_WATCH_PROVIDERS.eporner.form,query:state.query,cards,busy:!!state.loading,
    filters:`<select name="category" aria-label="p1 category">${AW_EPORNER_CATEGORIES.map(([key,label])=>
      `<option value="${key}"${category===key?' selected':''}>${label}</option>`).join('')}</select>
      ${category==='hentai'?`<select name="tag" aria-label="ggg-h tag" title="Filter by tag">${AW_P1_TAGS.map(([key,label])=>
        `<option value="${key}"${(state.tag||'')===key?' selected':''}>${label}</option>`).join('')}</select>`:''}
      ${category==='race'?`<select name="race" aria-label="Race"><option value="">Choose a race</option>${AW_P1_RACES.map(([key,label])=>
        `<option value="${key}"${state.race===key?' selected':''}>${label}</option>`).join('')}</select>`:''}
      ${awCatalogSortHTML(AW.browseSource)}`,
    note:sort==='oldest'?'Oldest among loaded videos.':'',
    shuffle:!sort&&state.items.length>1?'<button type="button" class="chip" data-eporner-shuffle>Shuffle results</button>':'',
    featured:!sort&&!state.query&&cards[0],
    count:state.items.length?(cards.length===state.items.length?awCatalogCount(cards.length):cards.length+' results · '+state.items.length+' uploads'):'',
    error:state.error?'Could not load videos from this source.':'',
    empty:category==='race'&&!awP1Race(state.race)?'Choose a race to see matching videos.':awP1HasMore(state)?'No matches on the pages checked.':'No videos found.',
    more:!state.loading&&(state.error||awP1HasMore(state))?`<button type="button" class="chip" data-eporner-more>${state.error?'Retry':'Load more'}</button>`:''
  });
}
function awCatalogCount(count){
  return `${count} ${count===1?'video':'videos'} loaded`;
}
let awEpornerObserver;
function awBindEpornerCatalog(){
  awEpornerObserver?.disconnect();
  const section=document.getElementById('aw-eporner-catalog');
  const source=AW.browseSource,state=awEpornerCatalogs[source];
  const form=section.querySelector('form');
  const categoryControl=form.elements.category;
  const search=()=>{
    const query=form.elements.query.value.trim();
    const category=categoryControl.value;
    const tag=category==='hentai'?form.elements.tag?.value||'':'';
    const race=category==='race'?form.elements.race?.value||'':'';
    awEpornerCatalogs[source]={query,category,tag,race,items:[],page:0};
    if(category==='race'&&!awP1Race(race)){
      section.outerHTML=awEpornerCatalogHTML();
      awBindEpornerCatalog();
      document.querySelector('#aw-eporner-catalog [name="race"]')?.focus({preventScroll:true});
      return;
    }
    void awLoadEpornerCatalog(source);
  };
  form.onsubmit=event=>{event.preventDefault();search()};
  categoryControl.addEventListener('change',search);
  form.elements.tag?.addEventListener('change',search);
  form.elements.race?.addEventListener('change',search);
  form.elements.sort.onchange=()=>{
    const sort=form.elements.sort.value,previous=awCatalogSort(source);
    awSetCatalogSort(source,sort);
    if(awP1ApiOrder(previous)!==awP1ApiOrder(sort)){search();return}
    section.outerHTML=awEpornerCatalogHTML();
    awBindEpornerCatalog();
    document.querySelector('#aw-eporner-catalog [name="sort"]')?.focus({preventScroll:true});
  };
  section.querySelector('[data-eporner-shuffle]')?.addEventListener('click',()=>{
    awShuffleCatalog(state.items);
    section.outerHTML=awEpornerCatalogHTML();
    awBindEpornerCatalog();
    document.querySelector('[data-eporner-shuffle]')?.focus({preventScroll:true});
  });
  const more=section.querySelector('[data-eporner-more]');
  if(more){
    more.addEventListener('click',()=>void awLoadEpornerCatalog(source));
    if('IntersectionObserver' in window&&!state.error&&!state.manualMore){
      const observer=new IntersectionObserver(entries=>{
        if(observer!==awEpornerObserver||!more.isConnected||!awBrowsePageActive()||
           AW.browseSource!==source||awEpornerCatalogs[source]!==state||
           !entries.some(entry=>entry.isIntersecting))return;
        observer.disconnect();
        void awLoadEpornerCatalog(source);
      },{rootMargin:'0px 0px 220px'});
      awEpornerObserver=observer;
      observer.observe(more);
    }
  }
}
async function awLoadEpornerCatalog(source){
  const state=awEpornerCatalogs[source];
  const race=state.category==='race'?awP1Race(state.race):null;
  if(state.loading||(state.category==='race'&&!race))return;
  const order=awP1ApiOrder(awCatalogSort(source));
  function redraw(){
    const section=document.getElementById('aw-eporner-catalog');
    if(!section||AW.browseSource!==source||awEpornerCatalogs[source]!==state)return;
    const focused=section.contains(document.activeElement)?document.activeElement.name:'';
    section.outerHTML=awEpornerCatalogHTML();
    awBindEpornerCatalog();
    if(['category','tag','race','sort'].includes(focused))
      document.querySelector('#aw-eporner-catalog').querySelector('form').elements[focused]?.focus({preventScroll:true});
  }
  state.loading=true;
  state.error=false;
  redraw();
  try{
    const url=new URL('api/v2/video/search/',AW_EPORNER);
    const term=race?.[0]||AW_EPORNER_CATEGORIES.find(([key])=>key===state.category)?.[2];
    const tag=state.category==='hentai'?awP1RestoreTag(state.tag):'';
    const fanservice=awP1AnimeFanservice(state);
    const narrowed=tag==='anime-fanservice'||tag==='compilation'||tag==='episode';
    const queries=narrowed&&state.query?[state.query]:
      tag==='theme'&&state.query?['hentai saimin '+state.query]:
      AW_P1_TAG_SEARCHES[tag]||[[term,state.query].filter(Boolean).join(' ')||'all'];
    const searches=state.searches??=queries.map(query=>({query,page:1}));
    const before=state.items.length;
    const pending=state.pending??=[];
    const seen=new Set([...state.items,...pending].map(item=>item.url));
    // Sparse categories can need several provider pages for a single batch.
    for(let requests=0;;requests++){
      const remaining=AW_EPORNER_BATCH-(state.items.length-before);
      const batch=pending.splice(0,remaining);
      if(batch.length){
        state.items.push(...batch);
        redraw();
      }
      if(batch.length===remaining||requests>=4||!searches.length)break;
      const search=searches[0];
      url.search=new URLSearchParams({query:search.query,page:search.page,per_page:AW_EPORNER_BATCH,order,format:'json'});
      const response=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(12000)});
      if(!response.ok)throw new Error('Eporner search failed');
      const data=await response.json();
      if(awEpornerCatalogs[source]!==state)return;
      for(const video of data.videos){
        if(typeof video.id!=='string'||!/^[a-z0-9]{5,32}$/i.test(video.id)||typeof video.title!=='string'||!video.title.trim())continue;
        const keywords=typeof video.keywords==='string'?video.keywords:'';
        const keywordTags=keywords.toLowerCase().split(',').map(value=>value.trim());
        if(race&&!race[2].some(value=>keywordTags.includes(value)))continue;
        const tags=video.title+' '+keywords;
        const compilation=tag==='compilation'||tag==='episode'?AW_P1_COMPILATION.test(tags):false;
        if(tag==='compilation'&&!compilation)continue;
        if(tag==='episode'&&(compilation||!AW_P1_EPISODE_TITLE.test(video.title)&&
          !keywords.split(',').some(value=>/^\s*(?:full )?episode\s*$/i.test(value))))continue;
        if(fanservice){
          if(!awP1FanserviceMatch(video.title,keywords))continue;
        }else if(state.category==='hentai'){
          // The generic hentai tag often appears on mixed-format uploads.
          const anime=/\b(?:hentai|anime)\b/i.test(tags);
          const animation=/\b(?:2[ -]?d|anime|hand[ -]drawn|animated|animation|cartoons?)\b/i.test(tags);
          const taggedHentai=keywordTags.includes('hentai');
          if(AW_P1_MIXED_FORMAT.test(tags))continue;
          if((!anime||(!animation&&!((state.query||tag)&&taggedHentai)))&&
            !(tag==='compilation'&&awP1FanserviceMatch(video.title,keywords)))continue;
        }
        const url=AW_EPORNER+'embed/'+video.id+'/';
        if(seen.has(url))continue;
        seen.add(url);
        const date=typeof video.added==='string'?video.added.replace(' ','T'):'';
        const uploaded=/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(date)&&Number.isFinite(Date.parse(date))?date:'';
        const seriesEpisode=!race&&!fanservice&&tag!=='compilation'&&awP1EpisodeEligible(video.title,keywords);
        pending.push({source:race?.[0]==='japanese'?'jav':source,seriesEpisode,uploaded,title:video.title.trim().slice(0,160),url,image:awEpornerImage(video.default_thumb?.src),
          duration:Number.isFinite(video.length_sec)&&video.length_sec>0?awFmt(video.length_sec):''});
      }
      searches.shift();
      if(search.page<Number(data.total_pages))searches.push({...search,page:search.page+1});
      state.page++;
    }
    state.manualMore=state.items.length===before;
  }catch{state.error=true}
  finally{state.loading=false;redraw()}
}

const AW_HENTAICITY_HOME='https://www.hentaicity.com/';
const AW_HENTAICITY_BATCH=25;
const AW_HENTAICITY_GENRES={all:'All genres','3d':'3D',cartoon:'Cartoon',comics:'Comics',hentai:'ggg2',mature:'Mature',monster:'Monster'};
const AW_HENTAICITY_RECENT=AW_HENTAICITY_HOME+'videos/straight/all-recent.html';
const awLinkPageActive=()=>VIEW==='bonus-quiz'&&SWF_TAB==='watch';
const awBrowsePageActive=()=>VIEW==='bonus-quiz'&&SWF_TAB==='link';
function awRedrawPlayback(){
  if(awLinkPageActive())smartWatchPage();
  else animeWatchPage();
}
function awHentaiCityItems(page){
  const items=new Map();
  for(const anchor of page.querySelectorAll('a[href]')){
    const url=awWebUrl(awSiteUrl(anchor.getAttribute('href'),AW_HENTAICITY_HOME));
    const id=url?.pathname.match(/^\/click\/video\/([a-z0-9]{5,64})\//i)?.[1]||
      url?.pathname.match(/^(?:\/click\/\d+-\d+)?\/video\/[^/]+-([a-z0-9]{5,64})\.html$/i)?.[1];
    if(!id)continue;
    const item=items.get(id)||{title:'',image:'',url:AW_HENTAICITY_HOME+'embed/'+id};
    if(!item.detail||url.pathname.startsWith('/video/'))item.detail=url.href;
    const title=anchor.getAttribute('title')?.trim();
    if(title&&!item.title){
      const [name,suffix='']=title.split(' - ');
      item.title=(/^(?:episode|ep\.?|part|pt\.?)\s*#?\d+$/i.test(suffix)?name+' '+suffix:name).slice(0,160);
    }
    const card=anchor.closest('.item');
    const duration=card?.querySelector('.thumb-ratio .time')?.textContent.trim();
    if(duration&&/^\d{1,3}(?::[0-5]\d){1,2}$/.test(duration))item.duration=duration;
    const uploaded=card?.querySelector('[itemprop="uploadDate"],time[datetime]');
    const date=uploaded?.getAttribute('datetime')||uploaded?.getAttribute('content')||uploaded?.textContent.trim();
    if(date&&/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(date)&&Number.isFinite(Date.parse(date)))item.uploaded=date;
    const img=anchor.querySelector('img');
    const image=awWebUrl(img?.getAttribute('data-src')||img?.getAttribute('src'));
    if(image?.protocol==='https:'&&!image.port&&/^cdn\d+\.images\.hentaicity\.com$/.test(image.hostname)&&
       /^\/videos\/[^?#]+\.(?:jpg|jpeg|png|webp)$/i.test(image.pathname))item.image=image.href;
    items.set(id,item);
  }
  return [...items.values()].filter(item=>item.title);
}
async function awLoadHentaiCity(more=false){
  const previous=AW.hentaiCity;
  if(previous?.loading||(more&&!previous?.next&&!previous?.pending.length))return;
  const genre=AW.hentaiCityGenre||'all',query=AW.hentaiCityQuery||'';
  const search=new URL('customsearch.php',AW_HENTAICITY_HOME);
  search.search=new URLSearchParams({view:'search',search_type:'video',search:query,main_cat:'0'});
  const initial=query?search.href:genre==='all'?AW_HENTAICITY_HOME:
    AW_HENTAICITY_HOME+'videos/straight/'+genre+'-popular.html';
  const state=AW.hentaiCity=more?{...previous,loading:true,error:''}:
    {loading:true,items:[],pending:[],next:initial,error:'',empty:false};
  awUpdateHentaiCityCatalog();
  try{
    const readCatalog=url=>awReadProviderPage(url,20000,async response=>{
      if(!awSiteUrl(response.url||url,AW_HENTAICITY_HOME))throw new Error('Invalid catalog page.');
      const page=await awReadBrowserPage(response);
      const items=awHentaiCityItems(page);
      if(!items.length)throw new Error('No listings found in the browser response.');
      return {page,items};
    },html=>{
      const page=awParsePage(html);
      return {page,items:awHentaiCityItems(page)};
    });
    const known=state.seen??=new Set();
    const visited=new Set();
    let remaining=AW_HENTAICITY_BATCH;
    while(remaining>0){
      const batch=state.pending.splice(0,remaining);
      state.items.push(...batch);
      remaining-=batch.length;
      if(batch.length&&awBrowsePageActive())awUpdateHentaiCityCatalog();
      if(!state.next||remaining===0)break;
      const url=state.next;
      if(visited.has(url)){state.next='';break}
      if(visited.size>=4)throw new Error('Several catalog pages had too few new titles. Retry to keep looking.');
      visited.add(url);
      const {page,items}=await readCatalog(url);
      if(AW.hentaiCity!==state)return;
      for(const item of items){
        if(known.has(item.url))continue;
        known.add(item.url);
        state.pending.push(item);
      }
      const next=[...page.querySelectorAll('a#nextpage[href],a[rel="next"][href],a.next[href]')]
        .map(anchor=>awSiteUrl(anchor.getAttribute('href'),url))
        .find(link=>{
          if(!link||link===url)return false;
          const path=new URL(link).pathname;
          return query?/^\/search\/video\/[^/]+\/\d+\/$/.test(path):
            path.startsWith('/videos/straight/'+genre+'-')&&/-(?:recent|popular)-\d+\.html$/.test(path);
        });
      state.next=url===AW_HENTAICITY_HOME?AW_HENTAICITY_RECENT:next||'';
    }
    state.empty=!state.items.length&&!state.pending.length&&!state.next;

  }catch(error){
    state.error=error.message==='The hosted downloader is unavailable for this source.'
      ?'Allow this source in your hosted downloader, then retry.':error.message||'Could not load the catalog.';
  }finally{
    state.loading=false;
    if(AW.hentaiCity===state){
      if(awBrowsePageActive())awUpdateHentaiCityCatalog();
      if(awLinkPageActive())awUpdateWatchQueueButtons();
    }
  }
}
function awHentaiCityHTML(){
  const state=AW.hentaiCity,genre=AW.hentaiCityGenre||'all',query=AW.hentaiCityQuery||'';
  const sort=awCatalogSort('hentaicity'),items=state?.items||[];
  const indexes=new Map(items.map((item,index)=>[item,index])),cards=awSortCatalog(items,sort);
  // The cards and upload-date observer both use the original catalog indexes.
  const more=state?.next||state?.pending.length;
  return awProviderCatalogHTML({
    id:'aw-hc-catalog',form:AW_WATCH_PROVIDERS.hentaicity.form,query,cards,busy:!state||state.loading,
    filters:`<select id="aw-hc-genre" aria-label="Genre">${Object.entries(AW_HENTAICITY_GENRES).map(([key,label])=>
      `<option value="${key}"${key===genre?' selected':''}>${esc(label)}</option>`).join('')}</select>
      ${awCatalogSortHTML('hentaicity')}`,
    note:sort?'Sorted among loaded videos.':'',
    shuffle:!sort&&items.length>1?'<button type="button" class="chip" data-a="aw-hc-shuffle">Shuffle results</button>':'',
    featured:!sort&&!query&&cards[0],position:index=>indexes.get(cards[index]),
    disabled:AW.browseSwitching,count:items.length?awCatalogCount(items.length):'',error:state?.error,
    more:!state?.loading&&(more||state?.error)?`<button type="button" class="chip" data-a="${more?'aw-hc-more':'aw-hc-recheck'}" id="aw-hc-sentinel">${state.error?'Retry':'Load more'}</button>`:''
  });
}
let awHentaiCityObserver;
let awUploadDateObserver,awUploadDateActive=0;
const awUploadDateQueue=new Map();
function awRefreshHentaiCityDateOrder(){
  const sort=awCatalogSort('hentaicity'),items=AW.hentaiCity?.items;
  const grid=document.querySelector('#aw-hc-catalog .aw-hc-grid');
  if(!grid||!items||!awCatalogOrderDays(sort))return;
  const cards=new Map(Array.from(grid.children,card=>[items[Number(card.firstElementChild.dataset.v)],card]));
  const position=awSortCatalog(items,sort).map(item=>cards.get(item)).filter(Boolean);
  position.forEach((card,index)=>{
    if(grid.children[index]!==card)grid.insertBefore(card,grid.children[index]);
  });
}
function awCatalogUploadDate(date){
  return new Date(date.slice(0,10)+'T00:00:00Z').toLocaleDateString(undefined,{dateStyle:'medium',timeZone:'UTC'});
}
function awDrainUploadDates(){
  while(!AW.hentaiCity?.loading&&!awUploadDateActive&&!awNextStream?.pending&&awUploadDateQueue.size){
    const [item,card]=awUploadDateQueue.entries().next().value;
    awUploadDateQueue.delete(item);
    if(!card.isConnected||item.uploadDateChecked)continue;
    item.uploadDateChecked=true;
    awUploadDateActive++;
    const parse=html=>html.match(/"uploadDate"\s*:\s*"(\d{4}-\d{2}-\d{2})(?:T[^"]*)?"/)?.[1];
    void awReadProviderPage(item.detail,8000,async response=>{
      const bytes=await awReadLimited(response,2*1024*1024,'The video page was too large.');
      return parse(await new Blob(bytes).text());
    },parse,{background:true}).then(date=>{
      if(!date||!Number.isFinite(Date.parse(date)))return;
      item.uploaded=date;
      if(!awBrowsePageActive()||!AW.hentaiCity)return;
      const index=AW.hentaiCity.items.indexOf(item);
      const label=document.querySelector(`.aw-hc-card[data-v="${index}"] [data-upload-date]`);
      if(label){label.dateTime=date;label.textContent=awCatalogUploadDate(date);label.hidden=false}
      awRefreshHentaiCityDateOrder();
    }).catch(()=>{}).finally(()=>{awUploadDateActive--;awDrainUploadDates()});
  }
}
function awBindHentaiCityCatalog(){
  awHentaiCityObserver?.disconnect();
  awUploadDateObserver?.disconnect();
  awUploadDateQueue.clear();
  awUploadDateObserver=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting||!target.isConnected||!awBrowsePageActive())continue;
      awUploadDateObserver.unobserve(target);
      const item=AW.hentaiCity?.items[Number(target.dataset.v)];
      if(item?.detail&&!item.uploaded&&!item.uploadDateChecked)awUploadDateQueue.set(item,target);
    }
    awDrainUploadDates();
  });
  for(const card of document.querySelectorAll('#aw-hc-catalog .aw-hc-card')){
    const item=AW.hentaiCity?.items[Number(card.dataset.v)];
    if(!item?.detail||item.uploaded||item.uploadDateChecked)continue;
    if(awCatalogOrderDays(awCatalogSort('hentaicity')))awUploadDateQueue.set(item,card);
    else awUploadDateObserver.observe(card);
  }
  awDrainUploadDates();
  const search=document.getElementById('aw-hc-search');
  if(search){
    const start=(query,genre)=>{
      AW.hentaiCityQuery=query;AW.hentaiCityGenre=genre;AW.hentaiCity=null;
      if(search.elements.query)search.elements.query.value=query;
      void awLoadHentaiCity();
    };
    search.onsubmit=event=>{event.preventDefault();start(search.elements.query.value.trim(),'all')};
    document.getElementById('aw-hc-genre').onchange=event=>start('',event.target.value);
    search.elements.sort.onchange=()=>{
      awSetCatalogSort('hentaicity',search.elements.sort.value);
      awUpdateHentaiCityCatalog();
      document.querySelector('#aw-hc-catalog [name="sort"]')?.focus({preventScroll:true});
    };
  }
  const sentinel=document.getElementById('aw-hc-sentinel');
  if(!sentinel||AW.hentaiCity?.error)return;
  awHentaiCityObserver=new IntersectionObserver(entries=>{
    if(sentinel.isConnected&&awBrowsePageActive()&&entries.some(entry=>entry.isIntersecting)){
      awHentaiCityObserver.disconnect();
      void awLoadHentaiCity(true);
    }
  },{rootMargin:'0px 0px 300px 0px'});
  awHentaiCityObserver.observe(sentinel);
}
function awUpdateHentaiCityCatalog(){
  const catalog=document.getElementById('aw-hc-catalog');
  if(!catalog)return;
  catalog.outerHTML=awHentaiCityHTML();
  awBindHentaiCityCatalog();
}
const AW_CLOUD_ORIGIN='https://www.hentaicloud.com';
let awCloudCatalog={query:'',items:null,next:1,error:''};
function awCloudVideoUrl(value){
  const url=awWebUrl(value);
  return url?.origin===AW_CLOUD_ORIGIN&&/^\/video\/\d+\/[^/]+(?:\/[^/]+)*\/?$/.test(url.pathname)?url.origin+url.pathname:'';
}
function awCloudMediaUrl(value,base){
  try{
    const url=new URL(value,base);
    return url.origin===AW_CLOUD_ORIGIN&&!url.username&&!url.password&&/^\/media\/.+\.mp4$/i.test(url.pathname)?url.href:'';
  }catch{return ''}
}
async function awReadCloudPage(url,signal){
  const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal});
  if(!response.ok||awResponseType(response)!=='text/html'){
    await response.body?.cancel();
    throw new Error('Could not read the provider page.');
  }
  return awReadBrowserPage(response);
}
async function awReadCloudSources(url,signal){
  if(!awCloudVideoUrl(url))throw new Error('Invalid video page.');
  const page=await awReadCloudPage(url,signal);
  const sources=new Map();
  for(const node of page.querySelectorAll('video source[src],video[src]')){
    if(node.closest('[data-hc-ad]'))continue;
    const media=awCloudMediaUrl(node.getAttribute('src'),url);
    if(media&&!sources.has(media))sources.set(media,{
      url:media,preferred:node.hasAttribute('default'),height:Number(node.getAttribute('res'))||0
    });
  }
  if(!sources.size)throw new Error('This page did not offer a direct MP4.');
  return [...sources.values()].sort((a,b)=>Number(b.preferred)-Number(a.preferred)||b.height-a.height);
}
const awReadCloudVideo=async(url,signal)=>(await awReadCloudSources(url,signal))[0].url;
function awCloudItems(page){
  const items=new Map();
  for(const link of page.querySelectorAll('a[href^="/video/"]')){
    const url=awCloudVideoUrl(AW_CLOUD_ORIGIN+link.getAttribute('href'));
    if(!url||items.has(url))continue;
    const image=link.querySelector('img'),slug=new URL(url).pathname.split('/')[3];
    const title=(link.title||image?.alt||link.textContent.trim()||slug.replace(/[-_]/g,' ')).trim();
    let thumbnail='';
    try{
      const candidate=new URL(image?.getAttribute('src')||'',AW_CLOUD_ORIGIN);
      if(candidate.origin===AW_CLOUD_ORIGIN&&/\.(?:jpe?g|png|webp|avif)$/i.test(candidate.pathname))thumbnail=candidate.href;
    }catch{}
    items.set(url,{title:title.slice(0,160),url,image:thumbnail,source:'cloud'});
  }
  return [...items.values()];
}
function awCloudVisibleItems(){
  return awCloudCatalog.items||[];
}
function awCloudCatalogURL(query,number){
  const url=new URL(query?'/search':'/videos',AW_CLOUD_ORIGIN);
  if(query){
    url.searchParams.set('search_type','videos');
    url.searchParams.set('search_query',query);
  }
  if(number>1)url.searchParams.set('page',String(number));
  return url;
}
function awCloudNextPage(page,url,number){
  for(const link of page.querySelectorAll('[rel~="next"][href],a.page-link[href]')){
    try{
      const next=new URL(link.getAttribute('href'),url);
      if(next.origin===AW_CLOUD_ORIGIN&&next.pathname===url.pathname&&
        next.searchParams.get('page')===String(number+1))return number+1;
    }catch{}
  }
  return null;
}
function awCloudCatalogHTML(){
  const {items,next,error,request,query}=awCloudCatalog,cards=items||[];
  return awProviderCatalogHTML({
    id:'aw-cloud-catalog',form:AW_WATCH_PROVIDERS.cloud.form,query,cards,busy:!!request||items===null&&!error,
    shuffle:!query&&cards.length>1?'<button type="button" class="chip" id="aw-cloud-shuffle">Shuffle results</button>':'',
    featured:!query&&cards[0],count:cards.length?awCatalogCount(cards.length)+(next?'':'. End of results.'):'',error,
    more:error||(next&&items!==null)?`<button type="button" class="chip" id="aw-cloud-more"${request?' disabled':''}>${error?'Retry':'Load more'}</button>`:''
  });
}
function awUpdateCloudCatalog(){
  const panel=document.getElementById('aw-cloud-catalog');
  if(!panel||!awBrowsePageActive()||!bonusQuizOwner())return;
  panel.outerHTML=awCloudCatalogHTML();
  awBindCloudCatalog();
}
function awBindCloudCatalog(){
  const panel=document.getElementById('aw-cloud-catalog');
  if(!panel)return;
  panel.querySelector('form').onsubmit=event=>{
    event.preventDefault();
    awCloudCatalog.request?.abort();
    awCloudCatalog={query:event.currentTarget.elements.query.value.trim(),items:null,next:1,error:''};
    void awLoadCloudCatalog();
  };
  const more=panel.querySelector('#aw-cloud-more');
  if(more)more.onclick=()=>{void awLoadCloudCatalog(true)};
  if(!awCloudCatalog.error&&!awCloudCatalog.manualMore)loadWhenNear(more,()=>awLoadCloudCatalog());
  const shuffle=panel.querySelector('#aw-cloud-shuffle');
  if(shuffle)shuffle.onclick=()=>{
    awShuffleCatalog(awCloudCatalog.items);
    awUpdateCloudCatalog();
    document.getElementById('aw-cloud-shuffle')?.focus({preventScroll:true});
  };
}
async function awLoadCloudCatalog(focusResults=false){
  const state=awCloudCatalog, owner=bonusQuizOwner(), number=state.next;
  if(state.request||!number||!owner)return;
  const request=state.request=new AbortController();
  const url=awCloudCatalogURL(state.query,number), previous=state.items?.length||0;
  const current=()=>awCloudCatalog===state&&bonusQuizOwner()===owner;
  state.error='';
  awUpdateCloudCatalog();
  try{
    const signal=AbortSignal.any([request.signal,AbortSignal.timeout(10000)]);
    const page=await awReadCloudPage(url.href,signal);
    if(!current())return;
    const items=new Map((state.items||[]).map(item=>[item.url,item]));
    for(const item of awCloudItems(page))if(!items.has(item.url))items.set(item.url,item);
    state.items=[...items.values()];
    state.manualMore=state.items.length===previous;
    state.next=awCloudNextPage(page,url,number);
  }catch{
    if(current()&&!request.signal.aborted)state.error=previous
      ?'Could not load more videos. You can retry.':'Could not load the catalog. You can retry.';
  }finally{
    state.request=null;
    if(current()){
      awUpdateCloudCatalog();
      if(focusResults){
        const panel=document.getElementById('aw-cloud-catalog');
        const first=state.items?.length>previous?panel?.querySelector(`[data-a="aw-browse-play"][data-v="${previous}"]`):null;
        (first||panel?.querySelector('#aw-cloud-more'))?.focus();
      }
    }
  }
}
async function awPlayCloudVideo(url,resume){
  const request=AW.playRequest,owner=bonusQuizOwner();
  const current=()=>AW.playRequest===request&&VIEW==='bonus-quiz'&&bonusQuizOwner()===owner;
  AW.streamMode='episode';
  AW.playErr='Loading video…';
  awRedrawPlayback();
  try{
    const sources=await awReadCloudSources(url,AbortSignal.timeout(12000));
    if(!current())return;
    AW.sources=sources;
    AW.streamUrl=sources[0].url;
    if(resume)AW.watchResume={...resume,key:AW.streamUrl};
    AW.playErr='';
  }catch(error){
    if(!current())return;
    AW.playErr=error.name==='TimeoutError'?'The video page took too long to respond.':error.message;
    AW.playRetry=true;
  }
  if(current()&&awLinkPageActive())awRedrawPlayback();
}
function awProviderPage(url){
  if(url?.protocol!=='https:'||url.port)return null;
  if(['dlsite.com','www.dlsite.com','play.dlsite.com','play.dlsite.fun'].includes(url.hostname))
    return {name:'DLsite',url:url.href,message:'DLsite opens its player on its own site.'};
  if(['dmm.co.jp','www.dmm.co.jp','video.dmm.co.jp','fanza.jp','www.fanza.jp'].includes(url.hostname))
    return {name:'FANZA',url:url.href,message:'FANZA playback uses its own player and depends on regional availability.'};
  return null;
}
async function awReadProviderPage(url,hostTimeout,readBrowser,readHosted,{background=false}={}){
  const saved=awHostedConfig();
  const readDirect=async cancel=>readBrowser(await awBrowserResponse(url,AbortSignal.any([cancel,AbortSignal.timeout(4000)])));
  const readHost=async (config,cancel)=>{
    const signal=AbortSignal.any([cancel,AbortSignal.timeout(hostTimeout)]);
    let result;
    for(let attempt=0;;attempt++){
      try{
        result=await awHostedRequest(config,'/site-page',{url},signal);
        break;
      }catch(error){
        if(background||error.status!==429||attempt>=2||signal.aborted)throw error;
        await new Promise(resolve=>setTimeout(resolve,500*(attempt+1)));
      }
    }
    if(typeof result?.html!=='string'||!awSiteUrl(result.url,url))throw new Error('The hosted downloader returned an invalid provider page.');
    return readHosted(result.html);
  };
  const cancel=new AbortController(),signal=cancel.signal;
  if(saved?.endpoint&&saved.token){
    if(!background){
      try{return await Promise.any([readHost(saved,signal),readDirect(signal)])}
      catch(error){throw error.errors[0]}
      finally{cancel.abort()}
    }
    try{return await readHost(saved,signal)}
    catch(hostError){
      try{return await readDirect(signal)}catch{throw hostError}
    }
  }
  const ready=awHostedConfigReady();
  try{return await readDirect(signal)}catch{}
  const config=await ready;
  if(!config?.endpoint||!config.token)throw new Error('Connect the hosted downloader in Settings → Connections to load this source.');
  return readHost(config,signal);
}
