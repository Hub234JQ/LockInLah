/* ---------- Manga (Mihon-inspired Library, Browse, Local CBZ/images & Reader) ---------- */
const MG_LIB_KEY='amlq-manga-lib',MG_PROG_KEY='amlq-manga-prog',MG_CFG_KEY='amlq-manga-cfg',MG_PROXY_KEY='amlq-manga-proxy',MG_AL_KEY='amlq-manga-al',MG_AL_TOK_KEY='amlq-manga-al-tok',MG_DEFAULT_PROXY='https://lockinlah-manga.qiqi-kjqkjq.workers.dev';
const MG_WORKER_CODE=`export default {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" } });
    }
    const u = new URL(request.url);
    const img = u.searchParams.get("img") || "";
    if (img) {
      let t;
      try { t = new URL(img); } catch { return new Response("Bad img", { status: 400 }); }
      const ok = /(^|\\.)(mangadex\\.org|mangadex\\.network|weebcentral\\.com|planeptune\\.us|lastation\\.us|leanbox\\.us|lowee\\.us|compsci88\\.com|readmanga\\.org)$/i.test(t.hostname) || /^https:$/.test(t.protocol) && !/^(localhost|127\\.|10\\.|192\\.168\\.|172\\.(1[6-9]|2\\d|3[01])\\.)/i.test(t.hostname);
      if (!ok) return new Response("Blocked host", { status: 403 });
      const ref = /mangadex/i.test(t.hostname) ? "https://mangadex.org/" : /mangapill|readdetectiveconan/i.test(t.hostname + t.pathname) ? "https://mangapill.com/" : "https://weebcentral.com/";
      const r = await fetch(t.toString(), { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0", "Referer": ref } });
      if (!(r.headers.get("content-type") || "").startsWith("image/")) return new Response("Not an image", { status: 403, headers: { "Access-Control-Allow-Origin": "*" } });
      const out = new Response(r.body, r);
      out.headers.set("Access-Control-Allow-Origin", "*");
      out.headers.set("Cache-Control", "public, max-age=86400");
      return out;
    }
    const wc = u.searchParams.get("wc") || "";
    if (wc) {
      if (!wc.startsWith("/")) return new Response("Bad wc", { status: 400 });
      const r = await fetch("https://weebcentral.com" + wc, { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0", "HX-Request": "true" } });
      const out = new Response(r.body, r);
      out.headers.set("Access-Control-Allow-Origin", "*");
      return out;
    }
    const yt = u.searchParams.get("yt") || "";
    if (yt) {
      const list = [];
      const walk = o => { if (!o || typeof o !== "object" || list.length > 60) return; if (o.videoRenderer) { const v = o.videoRenderer; list.push({ id: v.videoId, title: (v.title && v.title.runs || []).map(x => x.text).join(""), ch: (v.ownerText && v.ownerText.runs && v.ownerText.runs[0].text) || "", len: (v.lengthText && v.lengthText.simpleText) || "", ago: (v.publishedTimeText && v.publishedTimeText.simpleText) || "" }); return; } for (const k in o) walk(o[k]); };
      try {
        const r = await fetch("https://www.youtube.com/youtubei/v1/search?prettyPrint=false", { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0", "Cookie": "SOCS=CAI" }, body: JSON.stringify({ context: { client: { clientName: "WEB", clientVersion: "2.20241201.00.00", hl: "en", gl: "SG" } }, query: yt.slice(0, 120), params: u.searchParams.get("sort") === "date" ? "CAISAhAB" : "EgIQAQ==" }) });
        walk(await r.json());
      } catch (e) {}
      return new Response(JSON.stringify(list), { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=3600" } });
    }
    const mp = u.searchParams.get("mp") || "";
    if (mp) {
      if (!mp.startsWith("/")) return new Response("Bad mp", { status: 400 });
      const r = await fetch("https://mangapill.com" + mp, { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0", "Referer": "https://mangapill.com/" } });
      const out = new Response(r.body, r);
      out.headers.set("Access-Control-Allow-Origin", "*");
      return out;
    }
    const path = u.searchParams.get("path") || "";
    if (!path.startsWith("/")) return new Response(JSON.stringify({ error: "Missing path" }), { status: 400, headers: { "Access-Control-Allow-Origin": "*" } });
    const res = await fetch("https://api.mangadex.org" + path, { headers: { "User-Agent": "LockInLah-Manga/1.0" } });
    const out = new Response(res.body, res);
    out.headers.set("Access-Control-Allow-Origin", "*");
    return out;
  }
};`;
const MG={
  tab:'browse',activityView:'updates',browseTab:'sources',activeSrc:null,browseMode:'popular',q:'',source:'all',readableOnly:false,statusF:'',genre:'',publicationType:'',
  offset:0,hasMore:false,busy:false,moreBusy:false,err:'',results:[],
  cur:null,chapters:[],chBusy:false,chErr:'',lang:'en',sort:'desc',descOpen:false,
  workerPanel:'',setupMsg:'',addOpen:false,addMsg:'',linkCatalog:null,linked:null,lastLocal:'',cache:{},
  reader:null,uiHide:false,setOpen:false,chOpen:false,blobs:[]
};
const MG_PINS_KEY='amlq-manga-pins',MG_LASTSRC_KEY='amlq-manga-lastsrc',MG_DIS_KEY='amlq-manga-disabled',MG_CUST_KEY='amlq-manga-custom',MG_REC_KEY='amlq-manga-recents',MG_AI_KEY='amlq-manga-ai';
// Automatically use LM Studio when available, falling back to Gemini or OpenRouter if saved.
const mgVoiceAI=()=>((typeof lmsHere==='function'&&lmsHere())||provNow()==='lmstudio')?'lmstudio':ls.get(GKEY,'')?'gemini':ls.get(PROVS.openrouter.key,'')?'openrouter':'lmstudio';
const MG_VO={on:false,busy:false,run:0,audio:null,sub:'',who:''};
const MG_BUILTIN_SOURCES=[
  {id:'weebcentral',name:'WeebCentral',short:'WC',lang:'English · Mainstream catalog',color:'#38bdf8',svg:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'},
  {id:'mangapill',name:'MangaPill',short:'MP',lang:'English · Fast backup catalog',color:'#34d399',svg:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>'},
  {id:'auto',name:'MangaDex',short:'MD',lang:'English · Scanlations',color:'#fb923c',svg:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'},
  {id:'doujinshi',name:'Doujinshi',short:'DJ',lang:'Multi · Fan comics (safe)',color:'#c084fc',svg:'<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>'},
  {id:'kitsu',name:'Kitsu Catalog',short:'KT',lang:'English · Search & metadata',color:'#fb923c',svg:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/>'},
  {id:'anilist',name:'AniList Catalog',short:'AL',lang:'English · Search & metadata',color:'#60a5fa',svg:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/>'}
];
const mgLinkKey=()=>MG_CUST_KEY+':'+(SY.user&&!SY.user.isAnonymous?SY.user.uid:'guest');
const MG_COMBINED_SOURCE={...MG_BUILTIN_SOURCES[0],id:'combined',name:'All manga',lang:'Browse and search regular manga'};
function mgLinkUrl(value){
  try{
    const url=new URL(value);
    return ['https:','http:'].includes(url.protocol)&&!url.username&&!url.password?url:null;
  }catch{return null}
}
const MG_RETIRED_SOURCE_HOSTS=new Set(['www.mangahere.cc','mangahere.cc','mangaplus.shueisha.co.jp','comix.ws','www.comix.ws']);
const mgRetiredSourceHome=url=>url?.pathname==='/'&&!url.search&&MG_RETIRED_SOURCE_HOSTS.has(url.hostname);
const mgRegularSavedLinks=()=>[...ls.get(mgLinkKey(),[]),...ls.get(MG_CUST_KEY,[])];
function mgLinkCategory(url,text=''){
  if(!url)return '';
  const host=url.hostname.replace(/^www\./i,'');
  const privateHosts=Object.keys(MG_OTHER_SOURCE_LABELS);
  const config=mgOtherOwner()?mgOtherConfig():{};
  for(const value of [config.provider,config.additional,config.gallery,config.reader]){
    const domain=mgLinkUrl(value)?.hostname.replace(/^www\./i,'');
    if(domain)privateHosts.push(domain);
  }
  if(privateHosts.some(domain=>host===domain||host.endsWith('.'+domain))||
     /hentai|(?:^|[\W_])(?:porn(?:ographic)?|nsfw|adult|explicit|18\+)(?:$|[\W_])/i.test(host+' '+url.pathname+' '+text))return 'other';
  if(['mangadex.org','mangapill.com','weebcentral.com','anilist.co','mangaplus.shueisha.co.jp'].includes(host))return 'regular';
  return '';
}
const mgCustomSources=()=>mgRegularSavedLinks().filter(item=>mgLinkCategory(mgLinkUrl(item.url))!=='other');
function mgPrivateSourceLinks(owner=mgOtherOwner()){
  if(!owner||owner!==mgOtherOwner())return [];
  const links=ls.get(mgOtherDataKey(owner,'sources'),[]);
  const legacy=ls.get(mgLinkKey(),[]).filter(item=>mgLinkCategory(mgLinkUrl(item.url))==='other');
  return [...new Map([...legacy,...links].map(item=>[item.url,item])).values()];
}
function mgSaveSourceLink(value,title='',category=''){

  const url=mgLinkUrl(value);
  if(!url)return {message:'Enter a valid HTTP or HTTPS link without login credentials.'};
  if(mgRetiredSourceHome(url))return {message:'This website has no chapter integration. You can save an individual title or chapter URL.'};
  const detected=mgLinkCategory(url);
  category=detected==='other'?'other':category||detected;
  if(category!=='regular'&&category!=='other')return {message:'Choose Manga or Other manga for this link.'};
  const owner=mgOtherOwner();
  if(category==='other'&&!owner)return {message:'Other manga is unavailable for this account.'};
  if(category==='regular'&&mgPrivateSourceLinks(owner).some(item=>item.url===url.href))
    return {message:'This link is already saved in Other manga.'};
  const dest=category==='other'?'Other manga':'Manga';
  const existing=(category==='other'?mgPrivateSourceLinks(owner):mgCustomSources()).find(item=>mgLinkUrl(item.url)?.href===url.href);
  if(existing)return {item:existing,message:`This link is already saved in ${dest}.`};
  const name=title.trim().slice(0,80)||(url.pathname==='/'?url.hostname:url.pathname.split('/').filter(Boolean).slice(-2).join(' / ').replace(/[_-]/g,' ').slice(0,80));
  const key=category==='other'?mgOtherDataKey(owner,'sources'):mgLinkKey(),id='cust:'+crypto.randomUUID();
  const item={id,name,url:url.href,added:Date.now()};
  ls.set(key,[...ls.get(key,[]),item]);
  const saved=ls.get(key,[]).some(link=>link.id===id);
  if(saved&&category==='other')ls.set(mgLinkKey(),ls.get(mgLinkKey(),[]).filter(link=>link.url!==url.href));
  return saved?
    {ok:true,item,message:`Source added to ${dest}.`}:{message:'This browser could not save the link.'};

}
function mgAllSources(){
  const proxy=mgProxy();
  const saved=mgCustomSources().filter(source=>source.feed||!mgRetiredSourceHome(mgLinkUrl(source.url)));
  const builtin=proxy?MG_BUILTIN_SOURCES:MG_BUILTIN_SOURCES.filter(s=>s.id==='anilist'||s.id==='kitsu');
  return [...builtin,...(mgOtherOwner()?[MG_OTHER_SOURCE]:[]),...saved.map(s=>{
    const link={id:s.id,name:s.name,url:s.url,cover:s.cover,feed:s.feed,added:s.added};
    return {...link,short:'WEB',lang:'Custom · '+s.url.replace(/^https?:\/\//,'').split('/')[0],color:'#a78bfa',custom:true,
      svg:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'};
  })];
}
const MG_OTHER_SOURCE={id:'other',name:'Other',short:'OT',lang:'Private catalog',color:'#c084fc',svg:'<path d="M4 6h16v13H4zM8 3h8M8 10h8M8 14h5"/>'};
const mgOtherOwner=()=>canMediaAdmin()?bonusQuizOwner():'';
const mgOtherKey=(owner,part)=>'lil-private-manga:'+owner+':'+part;
const MG_OTHER_DATA_PREFIX='amlq-manga-private:';
const mgOtherDataKey=(owner,part)=>MG_OTHER_DATA_PREFIX+owner+':'+part;
const mgOtherAccountDataKey=(key,owner)=>key===mgOtherDataKey(owner,'library')||key===mgOtherDataKey(owner,'progress');
const MG_OTHER_KISU='https://hentaikisu.com',MG_OTHER_NINE='https://9hentai.so';
const mgOtherPreset=(value,origin)=>awWebUrl(value)?.hostname.replace(/^www\./,'')===new URL(origin).hostname;
const mgOtherRetired=url=>/^(?:www\.)?themanga\.net$/i.test(awWebUrl(url)?.hostname||'');
function mgOtherAvailableConfig(config){
  const hidePrimary=config.hidePrimary||mgOtherRetired(config.additional);
  return {...config,hidePrimary,
    provider:mgOtherRetired(config.provider)?'':config.provider,
    additional:mgOtherRetired(config.additional)?'':config.additional,
    reader:mgOtherRetired(config.reader)?'':config.reader};
}
let mgOtherCloud=null;
function mgOtherConfig(owner=mgOtherOwner()){
  if(mgOtherCloud?.owner===owner&&mgOtherCloud.config)return mgOtherCloud.config;
  return mgOtherLocalConfig(owner);
}
function mgOtherLocalConfig(owner){
  if(!owner)return {};
  const config=mgOtherAvailableConfig(ls.get(mgOtherKey(owner,'connection'),{}));
  const reading=readMediaDirectory(owner).reading;
  const imported=Array.isArray(reading)?reading.find(row=>/^hentai\s*kisu$/i.test(String(row?.name||'').trim()))?.url:'';
  const gallery=awWebUrl(ls.get(mgOtherKey(owner,'gallery'),imported||''));
  return {...config,gallery:gallery?.protocol==='https:'&&!gallery.port&&!mgOtherRetired(gallery.href)?gallery.origin:''};
}
const mgOtherFormats=config=>[
  ...(config.endpoint&&config.additional?[['serial',config.additional]]:[]),
  ...(config.endpoint&&config.provider&&(config.showFirst||(!config.additional&&!config.hidePrimary))?[['primary',config.provider]]:[]),
  ...(config.gallery?[['gallery',config.gallery]]:[]),
  ...(config.endpoint&&config.reader?[['reader',config.reader]]:[]),
  ...(config.endpoint&&config.fc?[['fc','https://hentaifc.com']]:[])
];
const mgOtherRecentReader=(config,format)=>format==='reader'&&/^https:\/\/(?:www\.)?9hentai\.so$/i.test(config.reader);
const mgOtherOrigin=(config,format)=>({primary:config.provider,serial:config.additional,gallery:config.gallery,reader:config.reader,fc:config.fc?'https://hentaifc.com':''})[format];
const MG_GALLERY_CATEGORIES=[['','All categories'],['yuri','Yuri'],['yaoi','Yaoi'],['furry','Furry']];
function mgOtherData(owner,part,fallback){
  if(!owner)return fallback;
  const key=mgOtherDataKey(owner,part);
  if(localStorage.getItem(key)!==null)return ls.get(key,fallback);
  return ls.get(mgOtherKey(owner,part),fallback);
}
const mgOtherLib=(owner=mgOtherOwner())=>mgOtherData(owner,'library',[]);
const mgOtherProgress=(owner=mgOtherOwner())=>mgOtherData(owner,'progress',{});
const mgOtherItemAllowed=item=>item?.src!=='other'||!!item.owner&&item.owner===mgOtherOwner();
const mgOtherModule=()=>import('./frontend/js/private-manga.js?v=8');
let mgOtherRequest=0;
function mgOtherReset(){
  if(MG.activeSrc!=='other'&&MG.cur?.src!=='other'&&MG.reader?.manga?.src!=='other')return;
  mgOtherRequest++;
  MG.activeSrc=null;MG.source='all';MG.q='';MG.err='';MG.results=[];MG.chapters=[];MG.cur=null;
  MG.otherGalleryResults=null;MG.otherSearchPages={};MG.otherSearchNotice='';MG.catalogStarted=false;
  MG.busy=false;MG.moreBusy=false;MG.chBusy=false;MG.hasMore=false;
  if(MG.workerPanel==='private')MG.workerPanel='';
  if(MG.reader?.manga?.src==='other')mgCloseReader(true);
}
async function mgOtherFetch(config,params,signal){
  const response=await fetch(config.endpoint,{
    method:'POST',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',
    headers:{Authorization:'Bearer '+config.token,'Content-Type':'application/json'},
    body:JSON.stringify(params),signal:requestSignal(AbortSignal.timeout(signal?27000:18000),signal)
  }).catch(()=>{throw new Error('Could not connect to the private Worker. Check the deployed URL and try again.')});
  if(response.status===401||response.status===403)throw new Error('The Worker rejected this connection. Deploy the code from this browser again.');
  if(params.op==='image'){
    if(response.status===400)throw new Error('Update the Other Worker from Manga → More to load this page.');
    if(!response.ok){
      const detail=response.headers.get('Content-Type')?.startsWith('text/plain')?await response.text():'';
      if(detail==='Image is missing from this chapter.')throw new Error('The Worker could not match the image to the chapter (404).');
      if(detail==='The image server did not return a readable page.')throw new Error('The image server rejected the Worker request or returned a non-image response (502).');
      if(detail==='The provider did not respond.')throw new Error('The Worker could not reach the provider or image server (502).');
      if(/^The provider returned HTTP \d{3}\.$/.test(detail))throw new Error(detail+' The Worker could not reload the chapter.');
      throw new Error(`The image request failed (Worker HTTP ${response.status}).`);
    }
    if(!/^image\//i.test(response.headers.get('Content-Type')||''))throw new Error('The Worker returned a response with an unexpected format.');
    return response.blob();
  }
  if(!response.ok){
    const detail=response.headers.get('Content-Type')?.startsWith('text/plain')?await response.text():'';
    if(detail==='The provider returned HTTP 403.')throw new Error('This catalog denied access from the Worker (HTTP 403).');
    throw new Error('The provider is temporarily unavailable. Try again shortly.');
  }
  if(!response.headers.get('Content-Type')?.startsWith('text/plain'))throw new Error('Deploy the private Worker code at this URL first.');
  return response.text();
}
async function mgGalleryFetch(origin,path,query=''){
  const url=new URL(path,origin);
  if(query)url.searchParams.set('s',query);
  const response=await fetch(url,{
    credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(15000)
  }).catch(error=>{throw new Error(error.name==='TimeoutError'?'The connection timed out.':'The browser could not connect to this catalog.')});
  if(!response.ok)throw new Error(`The gallery catalog returned HTTP ${response.status}.`);
  return response.text();
}
async function mgOtherCatalogPage(parse,config,format,origin,q,page,mode,category='',galleryItems=null){
  if(format==='gallery'){
    if(q){
      const items=galleryItems||parse.privateGalleryCatalog(await mgGalleryFetch(origin,'/search',q.slice(0,180)),origin);
      const end=60*page;
      return {entries:items.slice(end-60,end),nextPage:items.length>end,galleryItems:items};
    }
    const path=page===1?(category?'/latest-'+category:'/'):'/backend/infinite.index.php?p='+page;
    const html=await mgGalleryFetch(origin,path);
    return {entries:page===1?parse.privateGalleryCatalog(html,origin):parse.privateGalleryLatest(html),nextPage:!category&&page<10};
  }
  if(mgOtherRecentReader(config,format)&&q){
    const pages=await Promise.all([1,2,3,4,5].map(page=>
      mgOtherFetch(config,{op:'catalog',format,mode:'latest',page,q:''})));
    const query=q.toLocaleLowerCase();
    return {entries:pages.flatMap(html=>parse.privateReaderCatalog(html,origin).entries)
      .filter(item=>item.title.toLocaleLowerCase().includes(query)),nextPage:false};
  }
  const html=await mgOtherFetch(config,{op:'catalog',format,mode,page,q:q.slice(0,180)});
  return format==='fc'?parse.privateFcCatalog(html,origin,page):
    format==='reader'?parse.privateReaderCatalog(html,origin):parse.privateMangaCatalog(html,origin,page,format==='serial');
}
const MG_OTHER_SOURCE_LABELS={'hentaikisu.com':'ggg1','9hentai.so':'ggg2','hentaifc.com':'ggg3'};
const sourceLabelsKey=(area,owner)=>'rq-source-labels:'+area+':'+owner;
function sourceDisplayLabel(area,owner,key,fallback){
  return (owner&&ls.get(sourceLabelsKey(area,owner),{})?.[key])||fallback;
}
function sourceLabelSettingsHTML(area,owner,rows){
  return `<section class="zone mg-other-providers aw-source-labels">
    <details><summary>Rename sources</summary>
    <p class="mut">Names stay on this device. Leave a field blank to restore its original name.</p>
    <div class="aw-settings-fields">${rows.map(([key,label])=>`<label><span>${esc(label)}</span>
      <input type="text" maxlength="32" name="${esc(key)}" value="${esc(sourceDisplayLabel(area,owner,key,''))}" placeholder="Custom name"></label>`).join('')}</div>
    <div class="row"><button type="button" class="btn" data-a="${area==='manga'?'mg':'aw'}-source-labels">Save names</button>
    <p class="mut" role="status"></p></div></details>
  </section>`;
}
function saveSourceLabels(area,owner,button){
  if(!owner)return;
  const section=button.closest('section');
  const labels=Object.fromEntries([...section.querySelectorAll('input[name]')]
    .map(input=>[input.name,input.value.trim().slice(0,32)]).filter(([,value])=>value));
  ls.set(sourceLabelsKey(area,owner),labels);
  section.querySelector('[role="status"]').textContent='Labels saved on this device.';
}
const mgOtherSourceName=origin=>{
  const host=new URL(origin).hostname.replace(/^www\./,'');
  return sourceDisplayLabel('manga',mgOtherOwner(),host,MG_OTHER_SOURCE_LABELS[host]||host);
};
const mgOtherSearchRecents=owner=>owner?ls.get(mgOtherKey(owner,'search-recents'),[]):[];
async function mgSearchOtherTitles(q,append){
  const owner=mgOtherOwner(),config=mgOtherConfig(owner),request=++mgOtherRequest;
  const formats=mgOtherFormats(config);
  if(!formats.some(([id])=>id===MG.otherSearchSource))MG.otherSearchSource='all';
  const source=MG.otherSearchSource;
  if(!append){
    MG.q=q;MG.results=[];MG.otherSearchPages={};MG.hasMore=false;MG.otherSearchNotice='';
  }
  MG.err='';MG.busy=false;MG.moreBusy=false;
  if(!owner||!formats.length){mangaPage();return}
  MG.catalogStarted=true;
  if(q&&!append){
    const key=mgOtherKey(owner,'search-recents');
    ls.set(key,[q,...mgOtherSearchRecents(owner).filter(term=>term.toLowerCase()!==q.toLowerCase())].slice(0,8));
  }
  const jobs=formats.filter(([id])=>(source==='all'||source===id)&&(!append||MG.otherSearchPages[id]));
  const current=()=>request===mgOtherRequest&&owner===mgOtherOwner()&&VIEW==='manga'&&
    MG.tab==='browse'&&MG.activeSrc==='other'&&MG.browseTab==='search'&&!MG.cur;
  const cursors=MG.otherSearchPages;
  MG.busy=!append;MG.moreBusy=append;mangaPage();
  try{
    const parse=await mgOtherModule();
    if(!current())return;
    const results=await Promise.allSettled(jobs.map(([format,origin])=>{
      const {page=1,galleryItems}=cursors[format]||{};
      return mgOtherCatalogPage(parse,config,format,origin,q,page,'latest','',galleryItems);
    }));
    if(!current())return;
    const parts=[],next={},failed=[];
    for(const [i,result] of results.entries()){
      const [format,origin]=jobs[i];
      if(result.status==='rejected'){failed.push(mgOtherSourceName(origin)+' · '+(result.reason?.message||'The request failed.'));continue}
      const {entries,nextPage,galleryItems}=result.value,page=cursors[format]?.page||1;
      parts.push(entries.map(({slug,title,cover})=>({
        id:'other:'+format+':'+slug,src:'other',owner,format,origin,slug,title,cover,srcTag:mgOtherSourceName(origin)
      })));
      if(nextPage&&entries.length&&page<200)next[format]={page:page+1,galleryItems};
    }
    const byId=new Map(MG.results.map(item=>[item.id,item]));
    const count=Math.max(0,...parts.map(part=>part.length));
    for(let i=0;i<count;i++)for(const part of parts){
      const item=part[i];
      if(item&&!byId.has(item.id))byId.set(item.id,item);
    }
    MG.results=[...byId.values()];MG.otherSearchPages=next;MG.hasMore=Object.keys(next).length>0;
    MG.otherSearchNotice=failed.join(' ');
    if(!MG.results.length&&!parts.length&&failed.length)MG.err=MG.otherSearchNotice;
    else if(!MG.results.length)MG.err='No matching titles.';
  }catch(error){if(current())MG.err=error.message||'Search failed.'}
  finally{if(current()){MG.busy=false;MG.moreBusy=false;mangaPage()}}
}
async function mgOtherSearch(q,append){
  if(MG.browseTab==='search')return mgSearchOtherTitles(q,append);
  const owner=mgOtherOwner(),config=mgOtherConfig(owner),mode=MG.browseMode,request=++mgOtherRequest;
  const formats=mgOtherFormats(config);
  if(!owner||!formats.length){mangaPage();return}
  if(!append){MG.q=q;MG.results=[];MG.otherPage=1;MG.hasMore=false;MG.otherGalleryResults=null;if(q)MG.galleryCategory=''}
  const page=MG.otherPage||1,format=formats.some(([id])=>id===MG.otherFormat)?MG.otherFormat:formats[0][0];
  MG.otherFormat=format;
  const gallery=format==='gallery',origin=formats.find(([id])=>id===format)[1];
  const category=gallery?MG.galleryCategory||'':'';
  const recent=mgOtherRecentReader(config,format);
  if(gallery||recent||format==='fc')MG.browseMode='latest';
  MG.busy=!append;MG.moreBusy=append;MG.err='';mangaPage();
  const current=()=>request===mgOtherRequest&&owner===mgOtherOwner()&&VIEW==='manga'&&MG.activeSrc==='other';
  try{
    const parse=await mgOtherModule();
    const {entries,nextPage,galleryItems}=await mgOtherCatalogPage(parse,config,format,origin,q,page,mode,category,MG.otherGalleryResults);
    if(!current())return;
    MG.otherGalleryResults=galleryItems||null;
    const seen=new Set(MG.results.map(item=>item.id));
    for(const {slug,title,cover} of entries){
      const id='other:'+format+':'+slug;
      if(seen.has(id))continue;
      seen.add(id);
      MG.results.push({id,src:'other',owner,format,origin,slug,title,cover});
    }
    MG.otherPage=page+1;
    if(!q&&!category&&page===1)MG.otherLatestAt=Date.now();
    MG.hasMore=nextPage&&entries.length>0&&page<200;
    if(!MG.results.length)MG.err=q?(recent?'No matching titles in the five newest catalog pages.':'No titles matched your search.'):'No titles were returned. Try Latest or check the connection.';
  }catch(error){
    if(current()){MG.hasMore=append;MG.err=error.message}
  }finally{
    if(current()){MG.busy=false;MG.moreBusy=false;mangaPage()}
  }
}
const MG_OTHER_REFRESH_MS=5*60*1000;
let mgOtherRefreshing=false;
async function mgRefreshOtherLatest(){
  if(document.hidden||VIEW!=='manga'||MG.activeSrc!=='other'||MG.browseTab==='search'||MG.q||(MG.otherFormat==='gallery'&&MG.galleryCategory)||
     MG.cur||MG.reader||MG.busy||MG.moreBusy||mgOtherRefreshing||
     Date.now()-(MG.otherLatestAt||0)<MG_OTHER_REFRESH_MS)return;
  const owner=mgOtherOwner(),format=MG.otherFormat,config=mgOtherConfig(owner);
  const origin=mgOtherOrigin(config,format),request=mgOtherRequest;
  if(!owner||!origin||!(format==='gallery'||format==='fc'||mgOtherRecentReader(config,format)))return;
  mgOtherRefreshing=true;
  MG.otherLatestAt=Date.now();
  try{
    const parse=await mgOtherModule();
    const html=format==='gallery'?await mgGalleryFetch(origin,'/'):
      await mgOtherFetch(config,{op:'catalog',format,mode:'latest',page:1,q:''});
    const current=VIEW==='manga'&&!document.hidden&&MG.activeSrc==='other'&&owner===mgOtherOwner()&&
      MG.otherFormat===format&&mgOtherRequest===request&&!MG.cur&&!MG.reader&&!MG.q&&!(format==='gallery'&&MG.galleryCategory);
    if(!current||window.scrollY>160||app.contains(document.activeElement))return;
    const entries=format==='gallery'?parse.privateGalleryCatalog(html,origin):
      (format==='fc'?parse.privateFcCatalog(html,origin,1):parse.privateReaderCatalog(html,origin)).entries;
    const front=entries.map(({slug,title,cover})=>({id:'other:'+format+':'+slug,src:'other',owner,format,origin,slug,title,cover}));
    const top=new Set(front.map(item=>item.id));
    if(front.length&&front.some((item,i)=>item.id!==MG.results[i]?.id)){
      MG.results=[...front,...MG.results.filter(item=>!top.has(item.id))];
      MG.err='';mangaPage();
    }
  }catch{}finally{mgOtherRefreshing=false}
}
document.addEventListener('visibilitychange',mgRefreshOtherLatest);
setInterval(mgRefreshOtherLatest,MG_OTHER_REFRESH_MS);
async function mgLoadOtherChapters(){
  const item=MG.cur;
  if(!item||!mgOtherItemAllowed(item))return;
  const current=()=>MG.cur===item&&mgOtherItemAllowed(item)&&VIEW==='manga';
  MG.chBusy=true;MG.chErr='';mangaPage();window.scrollTo(0,0);
  try{
    const config=mgOtherConfig(item.owner),parse=await mgOtherModule();
    const serial=item.format==='serial',gallery=item.format==='gallery';
    const origin=mgOtherOrigin(config,item.format);
    if(!origin||(item.origin&&item.origin!==origin)||(!gallery&&!config.endpoint)){
      throw new Error('Reconnect this title’s catalog in Manga → More to read it.');
    }
    const html=gallery?await mgGalleryFetch(config.gallery,'/g/'+item.slug):
      await mgOtherFetch(config,{op:'detail',format:item.format,title:item.slug});
    if(!current())return;
    const rows=gallery?parse.privateGalleryChapters(html,config.gallery):
      item.format==='fc'?parse.privateFcChapters(html,origin,item.slug):
      item.format==='reader'?parse.privateReaderChapters(html,origin,item.slug):
      parse.privateMangaChapters(html,origin,item.slug,serial);
    item.desc=parse.privateMangaDescription(html,item.title)||item.desc;
    MG.chapters=rows.map(({slug,label})=>({id:item.id+':'+slug,src:'other',owner:item.owner,format:item.format,titleSlug:item.slug,slug,title:label}));
    if(MG.sort==='asc')MG.chapters.reverse();
    if(!MG.chapters.length)MG.chErr='No readable chapters were returned for this title.';
  }catch(error){if(current())MG.chErr=error.message}
  finally{if(current()){MG.chBusy=false;mangaPage()}}
}
function mgOtherSetupHTML(config){
  const reading=readMediaDirectory(mgOtherOwner()).reading;
  const providers=Array.isArray(reading)?reading.filter(row=>awWebUrl(row?.url)?.protocol==='https:'&&!mgOtherRetired(row?.url)):[];
  const draft=mgOtherAvailableConfig(ls.get(mgOtherKey(mgOtherOwner(),'draft'),{}));
  const hasCatalog=mgOtherFormats(config).length>0;
  const reader=draft.reader??config.reader??'';
  const nine=mgOtherPreset(reader,MG_OTHER_NINE),kisu=mgOtherPreset(config.gallery,MG_OTHER_KISU);
  return `<p class="mut">${hasCatalog?'Open the catalog to browse and read.':'Other connects automatically once it’s set up on a device signed in to your account.'}</p>
    <div class="mg-setup-row">
      <input type="url" id="mg-other-endpoint" aria-label="Private Worker URL" placeholder="https://your-worker.workers.dev" value="${esc(config.endpoint||'')}"${config.endpoint?' readonly disabled':''}>
      <button type="button" class="btn" data-a="mg-other-connect">Save</button>
      ${hasCatalog?'<button type="button" class="chip" data-a="mg-pick-src" data-v="other">Open catalog</button>':''}
    </div>
    <p class="mut" id="mg-other-status" role="status">${esc(MG.otherSetupMsg||(mgOtherCloud?.config?'Synced to your account':''))}</p>
    <details class="mg-worker-advanced"${config.endpoint?'':' open'}>
      <summary>Advanced settings</summary>
      <div class="mg-other-providers" role="group" aria-label="Catalog sources">
        <label><input type="checkbox" id="mg-other-kisu" ${kisu?'checked':''} style="width:auto;margin-right:6px">Enable ${esc(mgOtherSourceName(MG_OTHER_KISU))}</label>
        <label><input type="checkbox" id="mg-other-nine" ${nine?'checked':''} style="width:auto;margin-right:6px">Enable ${esc(mgOtherSourceName(MG_OTHER_NINE))}</label>
        <label><input type="checkbox" id="mg-other-fc" ${(draft.fc??config.fc)?'checked':''} style="width:auto;margin-right:6px">Enable ${esc(mgOtherSourceName("https://hentaifc.com"))}</label>
      </div>
      <details class="mg-other-providers"${config.provider||draft.provider||config.reader||draft.reader?'':' open'}>
        <summary>Catalog homepages</summary>
        <label for="mg-other-provider">First catalog homepage</label>
        <input type="url" id="mg-other-provider" list="mg-other-providers" placeholder="Paste the first provider’s HTTPS homepage" value="${esc(draft.provider||config.provider||'')}">
        <datalist id="mg-other-providers">${providers.map(row=>`<option value="${esc(row.url)}">${esc(row.name)}</option>`).join('')}</datalist>
        <label for="mg-other-additional">Second catalog homepage (optional)</label>
        <input type="url" id="mg-other-additional" list="mg-other-providers" placeholder="Paste the second provider’s HTTPS homepage" value="${esc(draft.additional??config.additional??'')}">
        <label><input type="checkbox" id="mg-other-show-first" ${config.showFirst?'checked':''} style="width:auto;margin-right:6px">Show first catalog alongside other sources</label>
      </details>
      <details class="mg-other-providers">
        <summary>Custom reader and gallery</summary>
        <label for="mg-other-reader">Custom reader homepage (optional)</label>
        <input type="url" id="mg-other-reader" list="mg-other-providers" placeholder="Reader catalog HTTPS homepage" value="${esc(nine?'':reader)}">
        <label for="mg-gallery-origin">Custom gallery homepage (optional)</label>
        <input type="url" id="mg-gallery-origin" list="mg-other-providers" placeholder="Gallery catalog HTTPS homepage" value="${esc(kisu?'':config.gallery||'')}">
      </details>
      <button type="button" class="chip" data-a="mg-other-copy">Copy Worker code</button>
      <button type="button" class="chip" data-a="mg-other-rotate">Copy with fresh key</button>
      <div class="row mg-transfer-connection">
        ${mgOtherFormats(config).length?'<button type="button" class="chip" data-a="mg-other-export">Export connection</button>':''}
        <button type="button" class="chip" data-a="mg-other-import">Import connection</button>
        <input type="file" id="mg-other-connection-file" accept=".json,application/json" hidden>
      </div>
      <p class="mut">The connection file includes your private access key. Transfer it only to your own devices.</p>
      <p class="mut">Deploy copied code in your <a href="https://dash.cloudflare.com/" target="_blank" rel="noopener noreferrer">Cloudflare Worker</a> when setting up a new connection or changing the Worker code.</p>
    </details>
    ${sourceLabelSettingsHTML('manga',mgOtherOwner(),Object.entries(MG_OTHER_SOURCE_LABELS))}`;
}
function mgWorkerSettingsHTML(online){
  const privateConfig=mgOtherOwner()?mgOtherConfig():null;
  const active=MG.workerPanel==='private'&&privateConfig?'private':MG.workerPanel?'online':'';
  const owner=accountRole()==='superadmin';
  // Only the owner sees the Worker address. Everyone else just sees that it works.
  const status=url=>url?'Connected'+(owner?' · '+esc(url.replace(/^https?:\/\//,'')):''):'Not configured';
  if(!owner)return `<section class="mg-more-row" id="mg-worker-settings" aria-labelledby="mg-workers-title"><div class="mg-more-top"><div><h3 id="mg-workers-title">Manga sources</h3><div class="mg-worker-statuses mut"><small>${online?'Connected and ready':'Not connected. Ask the site owner to turn them on.'}</small></div></div></div></section>`;
  return `<section class="mg-more-row" id="mg-worker-settings" aria-labelledby="mg-workers-title">
    <div class="mg-more-top">
      <div>
        <h3 id="mg-workers-title">Manga Workers</h3>
        <div class="mg-worker-statuses mut">
          <small>Online sources · ${status(online)}</small>
          ${privateConfig?`<small>Private catalog · ${privateConfig.gallery&&!privateConfig.endpoint?'Connected':status(privateConfig.endpoint)}</small>`:''}
        </div>
      </div>
      <div class="row" style="gap:6px;flex-wrap:wrap">
        <button type="button" class="chip" data-a="conn-settings">Connections</button>
        <button type="button" class="chip" data-a="mg-worker-configure" aria-controls="mg-worker-panel" aria-expanded="${!!active}">${active?'Close':'Details'}</button>
      </div>
    </div>
    <div class="${active?'mg-setup mg-worker-panel':''}" id="mg-worker-panel"${active?'':' hidden'}>
      ${active&&privateConfig?`<div class="mg-worker-options" role="group" aria-label="Worker connection">
        <button type="button" class="chip${active==='online'?' on':''}" data-a="mg-worker-select" data-v="online" aria-pressed="${active==='online'}">Online sources</button>
        <button type="button" class="chip${active==='private'?' on':''}" data-a="mg-worker-select" data-v="private" aria-pressed="${active==='private'}">Private catalog</button>
      </div>`:''}
      ${active==='private'?mgOtherSetupHTML(privateConfig):active==='online'?`
        <p class="mut">WeebCentral, MangaDex and MangaPill use this connection.</p>
        <div class="mg-setup-row">
          <input type="url" id="mg-proxy-in" aria-label="Online Worker URL" value="${esc(online)}"${online?' readonly disabled':''} placeholder="https://mangadex-proxy.yourname.workers.dev">
          <button type="button" class="btn" data-a="mg-proxy-save">Save</button>
          <button type="button" class="btn alt" data-a="mg-proxy-copy">Copy Worker code</button>
          ${online?'<button type="button" class="btn alt" data-a="mg-proxy-clear">Remove</button>':''}
        </div>
        <p class="mut" id="mg-online-worker-status" role="status">${esc(MG.setupMsg)}</p>`:''}
      ${active==='online'?'<p class="mut">Paste copied code into your <a href="https://dash.cloudflare.com/" target="_blank" rel="noopener noreferrer">Cloudflare Worker</a> and deploy before saving the URL.</p>':''}
    </div>
  </section>`;
}
async function mgVerifyOtherConnection(config,code,formats=mgOtherFormats(config)){
  if(!formats.length)throw new Error('Enable a catalog to connect.');
  await Promise.all(formats.map(async ([format,origin])=>{
    const serial=format==='serial';
    if(format==='gallery'){
      if(!code.privateGalleryCatalog(await mgGalleryFetch(origin,'/'),origin).length)throw new Error('The direct gallery returned no titles.');
      return;
    }
    const html=await mgOtherFetch(config,{op:'catalog',format,mode:'popular',page:1,q:''}).catch(error=>{
      throw new Error(mgOtherSourceName(origin)+' · '+error.message);
    });
    const catalog=format==='fc'?code.privateFcCatalog(html,origin,1):
      format==='reader'?code.privateReaderCatalog(html,origin):code.privateMangaCatalog(html,origin,1,serial);
    if(!catalog.entries.length){
      throw new Error(`${mgOtherSourceName(origin)} returned no titles. Check its homepage.`);
    }
  }));
}
function mgExportOtherConnection(){
  const owner=mgOtherOwner(),config=mgOtherConfig(owner);
  if(!owner||!mgOtherFormats(config).length)return;
  const file=new Blob([JSON.stringify({version:1,owner,config})],{type:'application/json'});
  const url=URL.createObjectURL(file),link=document.createElement('a');
  link.href=url;link.download='LockInLah-private-connection.json';
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function mgOtherSyncRef(owner){
  return owner&&SY.db&&SY.user?.uid===owner&&!SY.user.isAnonymous?
    SY.fs.doc(SY.db,'users',owner,'privateManga','connection'):null;
}
function mgStopOtherSync(){
  mgOtherCloud?.stop?.();
  mgOtherCloud=null;
}
function mgWatchOtherSync(){
  const owner=mgOtherOwner(),ref=mgOtherSyncRef(owner);
  if(mgOtherCloud?.owner===owner&&!mgOtherCloud.retry)return;
  mgStopOtherSync();
  if(!ref)return;
  const watch=mgOtherCloud={owner,config:null,loading:true,stop:null,revision:0};
  watch.stop=SY.fs.onSnapshot(ref,{includeMetadataChanges:true},async snap=>{
    const revision=++watch.revision;
    const current=()=>mgOtherCloud===watch&&owner===mgOtherOwner()&&watch.revision===revision;
    try{
      const data=snap.data();
      if(!data&&snap.metadata?.fromCache)return;
      const config=data?.version===1?mgValidateOtherConfig(data.config,await mgOtherModule()):null;
      if(!current())return;
      if(!data&&!snap.metadata?.fromCache&&!watch.seeding){
        const local=mgOtherLocalConfig(owner);
        if(mgOtherFormats(local).length){
          watch.seeding=true;
          try{await mgWriteOtherSync(owner,local,true)}
          catch(error){watch.retry=error?.code==='unavailable'||error?.code==='aborted'}
          finally{watch.seeding=false}
          if(!current())return;
        }
      }
      const previous=JSON.stringify(mgOtherConfig(owner));
      watch.config=config;
      watch.loading=false;
      if(VIEW!=='manga'||MG.cur||MG.reader)return;
      if(MG.activeSrc==='other'){
        if(config&&previous!==JSON.stringify(config)&&mgOtherFormats(config).length)mgOtherSearch(MG.q,false);
        else if(!mgOtherFormats(mgOtherConfig()).length)mangaPage();
      }else if(MG.tab==='more'&&MG.workerPanel==='private'&&!app.contains(document.activeElement))mangaPage();
    }catch{
      if(current()){watch.loading=false;if(VIEW==='manga'&&MG.activeSrc==='other'&&!mgOtherFormats(mgOtherConfig()).length)mangaPage()}
    }
  },()=>{
    if(mgOtherCloud===watch){watch.loading=false;if(VIEW==='manga'&&MG.activeSrc==='other'&&!mgOtherFormats(mgOtherConfig()).length)mangaPage()}
  });
}
async function mgWriteOtherSync(owner,source,onlyIfMissing=false){
  const ref=mgOtherSyncRef(owner);
  if(!ref)return;
  const config=mgValidateOtherConfig(source,await mgOtherModule());
  if(owner!==mgOtherOwner())return;
  const data={version:1,config};
  if(onlyIfMissing){
    await SY.fs.runTransaction(SY.db,async tx=>{
      if(!(await tx.get(ref)).exists()&&owner===mgOtherOwner())tx.set(ref,data);
    });
    return;
  }
  await SY.fs.setDoc(ref,data);
  if(mgOtherCloud?.owner===owner){mgOtherCloud.config=config;mgOtherCloud.loading=false}
}
function mgValidateOtherConfig(source,code){
  if(!source||typeof source!=='object')throw new Error('Invalid private catalog connection.');
  const config={};
  for(const field of ['endpoint','provider','additional','reader','gallery']){
    config[field]=code.privateMangaOrigin(source[field]||'');
    if(source[field]&&!config[field])throw new Error('The connection contains an invalid HTTPS address.');
    if(mgOtherRetired(config[field]))config[field]='';
  }
  config.showFirst=source.showFirst===true;
  config.fc=source.fc===true;
  config.hidePrimary=source.hidePrimary===true||mgOtherRetired(source.additional);
  if(config.endpoint){
    if(!new URL(config.endpoint).hostname.endsWith('.workers.dev')||!/^[a-f0-9]{64}$/.test(source.token||''))throw new Error('The connection has an invalid Worker URL or key.');
    config.token=source.token;
  }
  return config;
}

async function mgImportOtherConnection(file){
  const owner=mgOtherOwner(),status=document.getElementById('mg-other-status');
  if(!owner||!file||!status)return;
  if(file.size>8192){status.textContent='Choose a LockInLah connection file.';return}
  status.textContent='Checking the imported connection…';
  try{
    const {version,owner:from,config:source}=JSON.parse(await file.text());
    if(version!==1||from!==owner||!source||typeof source!=='object')throw new Error('Use a connection file exported with this same account.');
    const code=await mgOtherModule(),config=mgValidateOtherConfig(source,code);
    await mgVerifyOtherConnection(config,code);
    if(owner!==mgOtherOwner()||!status.isConnected)return;
    await mgWriteOtherSync(owner,config);
    if(owner!==mgOtherOwner())return;
    const {gallery,...connection}=config;
    ls.set(mgOtherKey(owner,'connection'),connection);
    ls.set(mgOtherKey(owner,'gallery'),gallery);
    ls.set(mgOtherKey(owner,'draft'),{});
    MG.otherFormat=mgOtherFormats(config)[0][0];MG.otherSetupMsg='Connection imported. Open the catalog to read.';
    mangaPage();
  }catch(error){if(status.isConnected)status.textContent=error.message}
}

async function mgOtherSetupAction(action,button){
  const owner=mgOtherOwner(),status=document.getElementById('mg-other-status');
  if(!owner||!status)return;
  const providerInput=document.getElementById('mg-other-provider').value;
  const additionalInput=document.getElementById('mg-other-additional').value.trim();
  const endpointInput=document.getElementById('mg-other-endpoint').value;
  const showFirst=document.getElementById('mg-other-show-first').checked;
  const key=mgOtherKey(owner,'connection'),draftKey=mgOtherKey(owner,'draft');
  const saved=mgOtherConfig(owner),draft=mgOtherAvailableConfig(ls.get(draftKey,{}));
  button.disabled=true;
  try{
    const code=await mgOtherModule();
    const provider=code.privateMangaOrigin(providerInput);
    const additional=additionalInput?code.privateMangaOrigin(additionalInput):'';
    const readerInput=document.getElementById('mg-other-nine').checked?MG_OTHER_NINE:document.getElementById('mg-other-reader').value.trim();
    const galleryInput=document.getElementById('mg-other-kisu').checked?MG_OTHER_KISU:document.getElementById('mg-gallery-origin').value.trim();
    const reader=code.privateMangaOrigin(readerInput),gallery=code.privateMangaOrigin(galleryInput);
    const fc=document.getElementById('mg-other-fc').checked;
    const origins=[provider,additional,reader].filter(Boolean);
    if(fc&&origins.some(origin=>new URL(origin).hostname==='hentaifc.com'))throw new Error('Enable ggg3 using its checkbox only.');
    if([...origins,gallery].some(mgOtherRetired))throw new Error('This source was removed from Other.');
    if((providerInput.trim()&&!provider)||(additionalInput&&!additional)||(readerInput&&!reader)||
       (galleryInput&&!gallery)||new Set(origins).size!==origins.length)throw new Error('Enter a different HTTPS homepage for each catalog.');
    if(owner!==mgOtherOwner()||!status.isConnected)return;
    const same=config=>config.provider===provider&&(config.additional||'')===additional;
    const token=(same(draft)&&draft.token)||(same(saved)&&saved.token);
    if(action==='mg-other-copy'||action==='mg-other-rotate'){
      if(!provider&&!additional&&!reader&&!fc)throw new Error('Enable a Worker catalog before copying code.');
      const workerToken=(action==='mg-other-copy'&&token)||Array.from(crypto.getRandomValues(new Uint8Array(32)),byte=>byte.toString(16).padStart(2,'0')).join('');
      await navigator.clipboard.writeText(code.privateMangaWorkerCode(provider,workerToken,location.origin,additional,reader,fc));
      if(owner!==mgOtherOwner())return;
      ls.set(draftKey,{provider,additional,reader,fc,token:workerToken});
      status.textContent='Copied. Paste the code into your private Worker and deploy.';
    }else{
      const endpoint=code.privateMangaOrigin(endpointInput);
      const hidePrimary=!!saved.hidePrimary&&saved.provider===provider;
      const usesWorker=!!(additional||reader||fc||(provider&&(showFirst||!hidePrimary)));
      if((endpointInput.trim()||usesWorker)&&(!endpoint||!new URL(endpoint).hostname.endsWith('.workers.dev')))throw new Error('Enter your HTTPS workers.dev address.');
      if(endpoint&&!token)throw new Error('Copy and deploy the Worker code first.');
      const connection={provider,additional,reader,fc,endpoint,token,showFirst,hidePrimary};
      const config={...connection,gallery};
      const formats=mgOtherFormats(config);
      const previouslyEnabled=new Map(mgOtherFormats(saved));
      const workerChanged=endpoint!==saved.endpoint||token!==saved.token;
      const changed=formats.filter(([format,origin])=>previouslyEnabled.get(format)!==origin||(format!=='gallery'&&workerChanged));
      status.textContent='Saving catalog settings…';
      if(changed.length)await mgVerifyOtherConnection(config,code,changed);
      if(owner!==mgOtherOwner()||!status.isConnected)return;
      await mgWriteOtherSync(owner,config);
      if(owner!==mgOtherOwner())return;
      ls.set(key,connection);ls.set(mgOtherKey(owner,'gallery'),gallery);ls.set(draftKey,{});
      MG.otherFormat=formats[0]?.[0]||'';MG.otherSetupMsg='Catalog settings saved.';
      mangaPage();
    }
  }catch(error){if(status.isConnected)status.textContent=error.message}
  finally{button.disabled=false}
}
const mgDisabled=()=>ls.get(MG_DIS_KEY,[]);
const mgSaveDisabled=d=>ls.set(MG_DIS_KEY,d);
const mgEnabledSources=()=>{const dis=new Set(mgDisabled());return mgAllSources().filter(s=>!dis.has(s.id))};
const mgRecents=()=>ls.get(MG_REC_KEY,[]);
const mgAddRecent=q=>{q=String(q||'').trim();if(!q)return;const r=[q,...mgRecents().filter(x=>x.toLowerCase()!==q.toLowerCase())].slice(0,8);ls.set(MG_REC_KEY,r)};
const MG_POPULAR_Q=['One Piece','Frieren','Blue Lock','Berserk','Solo Leveling','Chainsaw Man'];
const MG_PIN_SVG='<svg viewBox="0 0 24 24"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>';
const mgPins=()=>ls.get(MG_PINS_KEY,['weebcentral','auto']);
const mgSavePins=p=>ls.set(MG_PINS_KEY,p);
const mgPush=step=>{try{if(history.state?.mg!==step)history.pushState({mg:step},'')}catch(e){}};
window.addEventListener('popstate',()=>{
  if(VIEW!=='manga')return;
  if(MG.reader){mgCloseReader(true);return}
  if(MG.linked){MG.linked=null;mangaPage();return}
  if(MG.linkCatalog){mgClearLinkCatalog();mangaPage();return}
  if(MG.cur){mgBackFromDetail();return}
  if(MG.activeSrc){mgOtherReset();MG.activeSrc=null;MG.err='';mangaPage();return}
  document.body.classList.remove('mg-shell');gamesPage();
});
const mgLib=()=>ls.get(MG_LIB_KEY,[]);
const mgVisibleLib=()=>[...mgLib(),...mgOtherLib()];
const mgSaveLib=list=>ls.set(MG_LIB_KEY,list);
const mgShelves=()=>ls.get('amlq-manga-shelves',[]),mgShelfMap=()=>ls.get('amlq-manga-shelfmap',{});
function mgSetShelf(id,shelf){const m=mgShelfMap();if(shelf)m[id]=shelf;else delete m[id];ls.set('amlq-manga-shelfmap',m)}
function mgLibraryPicker(item){
  if(!mgOtherItemAllowed(item))return;
  const saved=mgInLib(item.id),shelves=mgShelves(),current=mgShelfMap()[item.id]||'';
  const trigger=document.activeElement;
  closeModal();
  const dialog=document.createElement('dialog');
  MODAL=dialog;
  dialog.className='mg-library-dialog';
  dialog.setAttribute('aria-labelledby','mg-library-dialog-title');
  dialog.innerHTML=`<form method="dialog">
    <h3 id="mg-library-dialog-title">${saved?'Library folder':'Add to library'}</h3>
    <p class="mut">${esc(item.title)}</p>
    <label>Folder<select name="shelf" autofocus><option value="">Folder 1</option>${shelves.map(folder=>`<option value="${esc(folder.id)}"${folder.id===current?' selected':''}>${esc(folder.name)}</option>`).join('')}</select></label>
    <div class="row">
      ${saved?'<button type="submit" class="chip" value="remove">Remove from library</button>':''}
      <button type="submit" class="chip" value="cancel">Cancel</button>
      <button type="submit" class="btn" value="save">${saved?'Save':'Add'}</button>
    </div>
  </form>`;
  dialog.addEventListener('close',()=>{
    if(MODAL!==dialog){dialog.remove();return}
    MODAL=null;
    const action=dialog.returnValue,shelf=dialog.querySelector('select').value;
    dialog.remove();
    if(VIEW==='manga'&&canMediaAdmin()&&mgOtherItemAllowed(item)&&['save','remove'].includes(action)){
      const privateTitle=item.src==='other',lib=privateTitle?mgOtherLib(item.owner):mgLib();
      const next=action==='remove'?lib.filter(m=>m.id!==item.id):lib.some(m=>m.id===item.id)?lib:[item,...lib];
      if(privateTitle)ls.set(mgOtherDataKey(item.owner,'library'),next);
      else mgSaveLib(next);
      mgSetShelf(item.id,action==='save'&&mgShelves().some(folder=>folder.id===shelf)?shelf:'');
      mangaPage();
    }
    if(VIEW==='manga'){
      if(trigger?.isConnected)trigger.focus({preventScroll:true});
      else app.querySelector('[data-a="mg-lib-cur"]')?.focus({preventScroll:true});
    }
  });
  document.body.append(dialog);
  dialog.showModal();
}
const mgProg=()=>ls.get(MG_PROG_KEY,{});
const mgSaveProg=p=>ls.set(MG_PROG_KEY,p);
const mgCfg=()=>Object.assign({mode:'webtoon',fit:'width',qual:'data',bg:'black',rate:1,voMode:'hd',bgm:'chill'},ls.get(MG_CFG_KEY,{}));
const mgSaveCfg=c=>ls.set(MG_CFG_KEY,c);
const mgProxy=()=>String(ls.get(MG_PROXY_KEY,'')||MG_DEFAULT_PROXY).trim().replace(/\/+$/,'');
const mgSafeUrl=u=>typeof u==='string'&&(/^(https?:\/\/|blob:)/i.test(u))?u:'';
const mgInLib=id=>(id.startsWith('other:')?mgOtherLib():mgLib()).some(m=>m.id===id);
const mgClearBlobs=()=>{for(const u of MG.blobs){try{URL.revokeObjectURL(u)}catch{}}MG.blobs=[]};

const mgImgProxy=u=>{const px=mgProxy();if(!px||!u)return u;const sep=px.includes('?')?'&':'?';return px+sep+'img='+encodeURIComponent(u)};
async function mgWcFetch(path){
  const px=mgProxy();
  if(!px)throw new Error('Connect your Cloudflare Worker in Source setup.');
  const sep=px.includes('?')?'&':'?';
  const r=await fetch(px+sep+'wc='+encodeURIComponent(path),{signal:AbortSignal.timeout(15000)});
  if(r.status===400)throw new Error('WORKER_V1');
  if(!r.ok)throw new Error('WeebCentral returned '+r.status);
  return await r.text();
}
const MG_GENRES=['Action','Adventure','Comedy','Drama','Fantasy','Horror','Mystery','Romance','Sci-Fi','Slice of Life','Sports','Supernatural','Thriller'];
const MG_PUBLICATION_TYPES=[['manga','Manga'],['manhwa','Manhwa'],['manhua','Manhua'],['doujinshi','Doujinshi'],['one-shot','One-shot']];
const MG_COUNTRY_BY_TYPE={manga:'JP',manhwa:'KR',manhua:'CN'};
const MG_MANGADEX_LANGUAGES={manga:['ja'],manhwa:['ko'],manhua:['zh','zh-hk']};
const mgPublicationLabel=type=>MG_PUBLICATION_TYPES.find(([id])=>id===type)?.[1]||'';
const mgCatalogFilters=()=>({genre:MG.genre,publicationType:MG.publicationType,readableOnly:MG.readableOnly,status:MG.statusF});
async function mgSearchWC(q,offset=0,mode='popular',filters={}){
  const sort=mode==='latest'?'Latest+Updates':'Popularity';
  if(filters.publicationType==='one-shot'||filters.genre==='Thriller')return [];
  const genre=filters.genre==='Sci-Fi'?'Sci-fi':filters.genre;
  const st=filters.status==='done'?'&included_status=Complete':filters.status==='ongoing'?'&included_status=Ongoing':'';
  const type=filters.publicationType;
  const category=(genre?'&included_tag='+encodeURIComponent(genre):'')+
    (type==='doujinshi'?'&included_tag=Doujinshi':type?'&included_type='+encodeURIComponent(mgPublicationLabel(type)):'');
  const path=(q?`/search/data?text=${encodeURIComponent(q)}&display_mode=Full+Display&limit=32&offset=${offset}`:`/search/data?sort=${sort}&order=Descending&display_mode=Full+Display&limit=32&offset=${offset}`)+st+category;
  const html=await mgWcFetch(path);
  const doc=new DOMParser().parseFromString(html,'text/html');
  const seen=new Set(),items=[];
  doc.querySelectorAll('article').forEach(art=>{
    const a=art.querySelector('a[href*="/series/"]');if(!a)return;
    const m=(a.getAttribute('href')||'').match(/\/series\/([A-Za-z0-9]+)\/([^/?#]+)/);if(!m||seen.has(m[1]))return;
    seen.add(m[1]);
    const img=art.querySelector('img');
    const title=(img?.alt||'').replace(/\s+cover$/i,'').trim()||decodeURIComponent(m[2]).replace(/-/g,' ');
    const rawCov=img?.getAttribute('src')||`https://temp.compsci88.com/cover/fallback/${m[1]}.jpg`;
    items.push({id:'wc:'+m[1],wcId:m[1],src:'weebcentral',title,cover:mgImgProxy(rawCov),status:'',year:'',tags:[],desc:''});
  });
  return items;
}
// A language change or a new title supersedes every pending chapter lookup.
let mgChapterRequest=0;
function mgBeginChapterRequest(item){
  const request=++mgChapterRequest;
  return ()=>request===mgChapterRequest&&MG.cur===item&&VIEW==='manga';
}
async function mgLoadWCChapters(){
  const m=MG.cur;if(!m||!m.wcId)return;
  const current=mgBeginChapterRequest(m);
  MG.chBusy=true;MG.chErr='';mangaPage();
  try{
    const html=await mgWcFetch(`/series/${m.wcId}/full-chapter-list`);
    if(!current())return;
    const doc=new DOMParser().parseFromString(html,'text/html');
    const list=[];
    doc.querySelectorAll('a[href*="/chapters/"]').forEach(a=>{
      const cm=(a.getAttribute('href')||'').match(/\/chapters\/([A-Za-z0-9]+)/);if(!cm)return;
      const tEl=a.querySelector('span.grow > span')||a.querySelector('span.grow');
      const raw=(tEl?.textContent||'').replace(/Last Read/gi,'').replace(/\s+/g,' ').trim()||'Chapter';
      const tm=a.querySelector('time')?.getAttribute('datetime')||'';
      list.push({id:cm[1],src:'weebcentral',vol:'',ch:'',title:raw,pages:0,lang:'en',group:'WeebCentral',date:tm.slice(0,10)});
    });
    MG.chapters=MG.sort==='asc'?list.reverse():list;
    if(!MG.chapters.length)MG.chErr='No chapters found.';
    else mgApplySyncedProg(m,MG.chapters);
  }catch(e){if(current())MG.chErr=e.message==='WORKER_V1'?'Update the Cloudflare Worker code in More → Configure to load WeebCentral chapters.':(e.message||'Could not load chapters.')}
  finally{if(current()){MG.chBusy=false;mangaPage()}}
}
async function mgMpFetch(path){
  const px=mgProxy();
  if(!px)throw new Error('Connect your Cloudflare Worker in Source setup.');
  const sep=px.includes('?')?'&':'?';
  const r=await fetch(px+sep+'mp='+encodeURIComponent(path),{signal:AbortSignal.timeout(15000)});
  if(r.status===400)throw new Error('WORKER_MP_V3');
  if(!r.ok)throw new Error('MangaPill returned '+r.status);
  return await r.text();
}
async function mgSearchMP(q,filters={}){
  if(filters.genre||filters.publicationType==='manhwa')return [];
  const type=filters.publicationType||'';
  const path=q||type?`/search?q=${encodeURIComponent(q)}&type=${encodeURIComponent(type)}&status=`:'/mangas/new';
  const html=await mgMpFetch(path);
  const doc=new DOMParser().parseFromString(html,'text/html');
  const seen=new Set(),items=[];
  doc.querySelectorAll('a[href^="/manga/"]').forEach(a=>{
    const href=a.getAttribute('href')||'';if(seen.has(href))return;
    const card=a.closest('div')||a.parentElement;
    const img=a.querySelector('img')||card?.querySelector('img');
    const titleEl=card?.querySelector('.font-black, .leading-tight, div.mt-3');
    const title=(titleEl?.textContent||img?.alt||href.split('/').pop().replace(/-/g,' ')).trim();
    if(!title)return;
    seen.add(href);
    const rawCov=img?.getAttribute('data-src')||img?.getAttribute('src')||'';
    items.push({id:'mp:'+href,mpPath:href,src:'mangapill',srcTag:'MP',title,cover:rawCov?mgImgProxy(rawCov):'',status:'',year:'',tags:[],desc:''});
  });
  return items;
}
async function mgLoadMPChapters(){
  const m=MG.cur;if(!m||!m.mpPath)return;
  const current=mgBeginChapterRequest(m);
  MG.chBusy=true;MG.chErr='';mangaPage();
  try{
    const html=await mgMpFetch(m.mpPath);
    if(!current())return;
    const doc=new DOMParser().parseFromString(html,'text/html');
    const list=[];
    doc.querySelectorAll('a[href^="/chapters/"]').forEach(a=>{
      const href=a.getAttribute('href')||'';
      const title=(a.textContent||'').replace(/\s+/g,' ').trim()||'Chapter';
      list.push({id:href,src:'mangapill',vol:'',ch:'',title,pages:0,lang:'en',group:'MangaPill',date:''});
    });
    MG.chapters=MG.sort==='asc'?list.reverse():list;
    if(!MG.chapters.length)MG.chErr='No chapters found.';
    else mgApplySyncedProg(m,MG.chapters);
  }catch(e){if(current())MG.chErr=e.message==='WORKER_MP_V3'?'Update your Cloudflare Worker code in More → Configure to unlock MangaPill.':(e.message||'Could not load chapters.')}
  finally{if(current()){MG.chBusy=false;mangaPage()}}
}
async function mgDexFetch(path){
  const px=mgProxy();
  if(!px)throw new Error('Add your free Cloudflare Worker URL in Source setup to read MangaDex chapters here.');
  const sep=px.includes('?')?'&':'?';
  const r=await fetch(px+sep+'path='+encodeURIComponent(path),{signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw new Error('MangaDex proxy returned '+r.status);
  return await r.json();
}
function mgDexTitle(attr){
  const t=attr?.title||{};
  if(t.en)return t.en;
  for(const a of attr?.altTitles||[]){if(a.en)return a.en}
  return Object.values(t)[0]||'Untitled';
}
function mgDexCover(m){
  const c=(m.relationships||[]).find(r=>r.type==='cover_art')?.attributes?.fileName;
  return c?`https://uploads.mangadex.org/covers/${m.id}/${c}.256.jpg`:'';
}
async function mgFillAniListCovers(items){
  const ids=[...new Set(items.map(m=>m.alId).filter(Boolean))];
  if(!ids.length)return;
  try{
    const q='query($ids:[Int]){Page(perPage:25){media(id_in:$ids,type:MANGA){id coverImage{large}}}}';
    const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({query:q,variables:{ids}})});
    if(!r.ok)return;
    const j=await r.json(),map={};
    for(const m of j.data?.Page?.media||[])if(m.coverImage?.large)map[m.id]=m.coverImage.large;
    for(const it of items)if(!it.cover&&it.alId&&map[it.alId])it.cover=map[it.alId];
  }catch(e){}
}
async function mgSearchKitsu(q,offset=0,mode='popular',filters={}){
  const params=new URLSearchParams({include:'categories','page[limit]':'18'});
  if(offset)params.set('page[offset]',offset);
  if(q)params.set('filter[text]',q);
  else params.set('sort',mode==='latest'?'-updatedAt':'-userCount');
  if(filters.genre)params.set('filter[categories]',filters.genre.toLowerCase().replace(/ /g,'-'));
  if(filters.publicationType)params.set('filter[subtype]',filters.publicationType.replace('one-shot','oneshot'));
  const response=await fetch('https://kitsu.app/api/edge/manga?'+params,{
    signal:AbortSignal.timeout(12000),credentials:'omit',referrerPolicy:'no-referrer'
  });
  if(!response.ok)throw Error('Kitsu search failed ('+response.status+'). Try another source or clear filters.');
  const page=await response.json();
  const categories=new Map((page.included||[]).filter(x=>x.type==='categories').map(x=>[x.id,x.attributes.title]));
  const items=[];
  for(const row of page.data){
    const a=row.attributes,tags=(row.relationships?.categories?.data||[]).map(x=>categories.get(x.id)).filter(Boolean);
    const title=a.titles?.en||a.canonicalTitle||a.titles?.en_jp;
    if(!title||!/^\d+$/.test(row.id)||a.nsfw||a.ageRating==='R18'||tags.some(t=>/^(adult|hentai|erotica|pornography)$/i.test(t)))continue;
    const image=a.posterImage?.small||'';
    items.push({id:'kt:'+row.id,src:'kitsu',srcTag:'KT',title,altTitle:a.titles?.en_jp||a.canonicalTitle||'',
      cover:image.startsWith('https://media.kitsu.app/manga/')?image:'',status:a.status||'',
      year:a.startDate?.slice(0,4)||'',score:a.averageRating?a.averageRating+'%':'',
      chaptersCount:a.chapterCount||null,tags:tags.slice(0,5),desc:stripHtml(a.synopsis||a.description||'')});
  }
  items.nextOffset=page.links?.next&&page.data.length?offset+page.data.length:null;
  return items;
}
async function mgSearchAniList(q,page=1,mode='popular',filters={}){
  const sort=q?'SEARCH_MATCH':mode==='latest'?'UPDATED_AT_DESC':'POPULARITY_DESC';
  if(filters.publicationType==='doujinshi')return [];
  const country=MG_COUNTRY_BY_TYPE[filters.publicationType]||null;
  const format=filters.publicationType==='one-shot'?'ONE_SHOT':country?'MANGA':null;
  const query=`query($s:String,$page:Int!,$genre:String,$country:CountryCode,$format:MediaFormat){Page(page:$page,perPage:18){media(search:$s,type:MANGA,isAdult:false,genre:$genre,countryOfOrigin:$country,format:$format,sort:${sort}){id title{english romaji native}coverImage{large}status chapters averageScore startDate{year}genres description(asHtml:false)}}}`;
  const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},
    body:JSON.stringify({query,variables:{page,s:q||undefined,genre:filters.genre||undefined,country:country||undefined,format:format||undefined}}),signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw new Error('AniList search failed ('+r.status+')');
  const j=await r.json();
  if(j.errors?.length&&!j.data?.Page)throw new Error('AniList search could not be completed.');
  return (j.data?.Page?.media||[]).map(m=>({
    id:'al:'+m.id,src:'anilist',title:m.title.english||m.title.romaji||m.title.native||'Untitled',
    altTitle:m.title.romaji||'',cover:m.coverImage?.large||'',status:m.status||'',
    year:m.startDate?.year||'',score:m.averageScore?m.averageScore+'%':'',
    chaptersCount:m.chapters||null,tags:(m.genres||[]).slice(0,5),
    desc:stripHtml(m.description)
  }));
}
const MG_DOUJIN_TAG='b13b2a48-c720-44a9-9c77-39c9979373fb';
let mgDexTagRequest;
async function mgDexTags(){
  mgDexTagRequest??=mgDexFetch('/manga/tag').then(result=>result.data||[]).catch(error=>{
    mgDexTagRequest=null;
    throw error;
  });
  return mgDexTagRequest;
}
async function mgSearchDex(q,opts={}){
  const off=opts.offset||0;
  const parts=['limit=24','offset='+off,'includes[]=cover_art','contentRating[]=safe','contentRating[]=suggestive'];
  const filters=opts.filters||{};
  if(filters.readableOnly){parts.push('hasAvailableChapters=true','availableTranslatedLanguage[]=en')}
  if(q)parts.push('title='+encodeURIComponent(q),'order[relevance]=desc');
  else parts.push(opts.mode==='latest'?'order[latestUploadedChapter]=desc':'order[followedCount]=desc');
  if(opts.doujin||filters.publicationType==='doujinshi')parts.push('includedTags[]='+MG_DOUJIN_TAG);
  for(const language of MG_MANGADEX_LANGUAGES[filters.publicationType]||[])parts.push('originalLanguage[]='+language);
  const tags=[filters.genre,filters.publicationType==='one-shot'?'Oneshot':''].filter(Boolean);
  if(tags.length){
    const available=await mgDexTags(),normalize=name=>String(name||'').toLowerCase().replace(/[^a-z0-9]/g,'');
    for(const name of tags){
      const tag=available.find(item=>normalize(item.attributes?.name?.en)===normalize(name));
      if(!tag)return [];
      parts.push('includedTags[]='+encodeURIComponent(tag.id));
    }
  }
  if(filters.status)parts.push('status[]='+(filters.status==='done'?'completed':'ongoing'));
  const j=await mgDexFetch('/manga?'+parts.join('&'));
  const items=(j.data||[]).map(m=>{
    const a=m.attributes||{},al=a.links?.al;
    return {
      id:'md:'+m.id,mdId:m.id,alId:al&&/^\d+$/.test(String(al))?+al:0,src:'mangadex',title:mgDexTitle(a),
      cover:'',dexCover:mgDexCover(m),status:a.status||'',year:a.year||'',
      tags:(a.tags||[]).map(t=>t.attributes?.name?.en).filter(Boolean),
      desc:(a.description?.en||Object.values(a.description||{})[0]||'').trim()
    };
  });
  await mgFillAniListCovers(items);
  for(const it of items){if(!it.cover)it.cover=it.dexCover||'';delete it.dexCover}
  return items;
}
const mgRegularSources=()=>mgEnabledSources().filter(source=>MG_BUILTIN_SOURCES.some(builtin=>builtin.id===source.id));
let mgSearchRequest=0;
async function mgCombinedBatch(q,mode,cursors,filters){
  const sources=new Set(mgRegularSources().map(source=>source.id));
  const plans=[
    ['weebcentral','WC',32,cursor=>mgSearchWC(q,cursor,mode,filters)],
    ['auto','MD',24,cursor=>mgSearchDex(q,{offset:cursor,mode,filters})],
    ['mangapill','MP',0,()=>mgSearchMP(q,filters)],
    ['doujinshi','DJ',24,cursor=>mgSearchDex(q,{doujin:true,offset:cursor,mode,filters})],
    ['kitsu','KT',0,cursor=>mgSearchKitsu(q,cursor,mode,filters)],
    ['anilist','AL',18,cursor=>mgSearchAniList(q,1+cursor/18,mode,filters)]
  ].filter(([id])=>sources.has(id)&&(!cursors||cursors[id]!==undefined));
  const results=await Promise.allSettled(plans.map(([id,,,load])=>load(cursors?.[id]||0)));
  const pages={},parts=[],unavailable=[];
  for(const [i,result] of results.entries()){
    if(result.status!=='fulfilled'){unavailable.push(plans[i][0]);continue}
    const [id,tag,limit]=plans[i],items=result.value;
    parts.push(items.map(item=>({...item,srcTag:tag})));
    if(items.nextOffset)pages[id]=items.nextOffset;
    if(limit&&items.length>=limit)pages[id]=(cursors?.[id]||0)+limit;
  }
  if(plans.length&&!parts.length)throw new Error('Could not reach any enabled manga source.');
  const items=[];
  const longest=Math.max(0,...parts.map(part=>part.length));
  for(let i=0;i<longest;i++)for(const part of parts)if(part[i])items.push(part[i]);
  return {items,pages,unavailable};
}
async function mgDoSearch(q,append=false){
  q=String(q||'').trim();
  if(MG.activeSrc==='other'){await mgOtherSearch(q,append);return}
  MG.catalogStarted=true;
  const request=++mgSearchRequest,source=MG.source,active=MG.activeSrc,mode=MG.browseMode,filters=mgCatalogFilters();
  const current=()=>request===mgSearchRequest&&VIEW==='manga'&&MG.activeSrc===active&&MG.source===source&&MG.tab==='browse'&&!MG.cur;
  if(!append){MG.manualMore=false;MG.q=q;MG.offset=0;MG.results=[];MG.hasMore=false;MG.combinedPages=null;if(q)mgAddRecent(q)}
  MG.err='';MG.busy=!append;MG.moreBusy=append;
  mangaPage();
  try{
    let batch=[],pages=null,unavailable=[];
    if(source==='all'){
      ({items:batch,pages,unavailable}=await mgCombinedBatch(q,mode,MG.combinedPages,filters));
    }else if(source==='weebcentral'){
      const parts=await Promise.all([0,32,64,96].map(d=>MG.offset+d).map((o,k)=>mgSearchWC(q,o,mode,filters).catch(e=>{if(k)return [];throw e})));
      batch=parts.flat().map(x=>({...x,srcTag:'WC'}));
    }else if(source==='mangapill')batch=await mgSearchMP(q,filters);
    else if(source==='kitsu')batch=await mgSearchKitsu(q,MG.offset,mode,filters);
    else if(source==='anilist'){
      if(!append)MG.anilistFallback=false;
      if(!MG.anilistFallback){
        try{
          batch=await mgSearchAniList(q,1+Math.floor(MG.offset/18),mode,filters);
          if(!append&&!q&&!filters.genre&&!filters.publicationType&&!batch.length)throw Error('AniList returned no titles.');
        }catch(e){
          if(!current())return;
          if(append||!mgRegularSources().some(s=>s.id==='kitsu'))throw e;
          MG.anilistFallback=true;
        }
      }
      if(current()&&MG.anilistFallback)batch=await mgSearchKitsu(q,MG.offset,mode,filters);
    }
    else batch=(await mgSearchDex(q,{doujin:source==='doujinshi',offset:MG.offset,mode,filters})).map(x=>({...x,srcTag:source==='doujinshi'?'DJ':'MD'}));
    if(!current())return;
    const byId=new Map(MG.results.map(item=>[item.id,item]));
    for(const item of batch)if(!byId.has(item.id))byId.set(item.id,item);
    MG.manualMore=append&&byId.size===MG.results.length;
    MG.results=[...byId.values()];
    MG.offset=batch.nextOffset??(MG.offset+batch.length);
    MG.combinedPages=pages;
    MG.hasMore=pages?Object.keys(pages).length>0:(source==='kitsu'||source==='anilist'&&MG.anilistFallback)?!!batch.nextOffset:source==='anilist'?batch.length>=18:source!=='mangapill'&&batch.length>=20;
    if(!MG.results.length)MG.err=source==='mangapill'&&filters.genre?'MangaPill does not offer genre search. Clear Genre or choose another source.':
      q?`No matching manga found for "${q}".`:'No matching titles found.';
    else if(unavailable.length){
      const names=mgRegularSources().filter(source=>unavailable.includes(source.id)).map(source=>source.name.replace(' Catalog',''));
      MG.err='Some sources could not load. '+names.join(', ')+'.';
    }
  }catch(e){
    if(!current())return;
    MG.err=e.message==='WORKER_V1'?'Update the Cloudflare Worker code in More → Configure to load WeebCentral.':
      e.message==='WORKER_MP_V3'?'Update your Cloudflare Worker code in More → Configure to unlock MangaPill.':
      e.message||'Search failed.';
  }finally{if(current()){MG.busy=false;MG.moreBusy=false;mangaPage()}}
}
let mgListingScroll=0;
function mgBackFromDetail(){
  const top=mgListingScroll;
  mgListingScroll=0;
  MG.cur=null;MG.chapters=[];MG.chErr='';MG.descOpen=false;
  mangaPage();
  window.scrollTo({top,behavior:'instant'});
}
async function mgOpenDetail(item){
  if(!mgOtherItemAllowed(item))return;
  mgListingScroll=MG.cur?mgListingScroll:window.scrollY;
  MG.cur=item;MG.chapters=[];MG.chErr='';MG.descOpen=false;
  mgPush('detail');
  if(item.src==='other'){await mgLoadOtherChapters()}
  else if(item.wcId){await mgLoadWCChapters()}
  else if(item.mpPath){await mgLoadMPChapters()}
  else if(item.src==='mangadex'||item.mdId){await mgLoadChapters()}
  else{await mgAutoMatchSource(item)}
}
function mgNormTitle(t){return String(t||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
function mgMatchingTitle(item,hits){
  const names=[item.title,item.altTitle].map(mgNormTitle).filter(Boolean);
  return hits.find(hit=>[hit.title,hit.altTitle].some(t=>names.includes(mgNormTitle(t))));
}
/* a source may call it "12.5", "Ch.12.5" or "Episode 12.5" */
function mgChNum(c){
  const n=parseFloat(c?.ch);if(!isNaN(n))return n;
  const t=[c?.ch,c?.title].filter(Boolean).join(' ').replace(/\b(?:vol(?:ume)?|season|s)\.?\s*\d+/ig,'').match(/\d+(?:\.\d+)?/);
  return t?Number(t[0]):0;
}
function mgApplySyncedProg(m,list){
  const cap=Number(m?.alProg||0);if(!cap||!m?.id||!list?.length)return;
  const all=mgProg(),e=all[m.id]||{read:{},last:null};
  if(!e.read)e.read={};
  let changed=false;
  for(const ch of list){
    const n=mgChNum(ch);
    if(n>0&&Math.floor(n)<=cap&&!e.read[ch.id]){e.read[ch.id]=1;changed=true}
  }
  if(changed){all[m.id]=e;mgSaveProg(all)}
}
function mgMergeLib(items){
  const lib=mgLib();let added=0,updated=0;
  for(const it of items){
    const nt=mgNormTitle(it.title);if(!nt)continue;
    let ex=lib.find(x=>(it.alId&&x.alId&&String(x.alId)===String(it.alId))||mgNormTitle(x.title)===nt);
    if(ex){
      if(it.alId&&!ex.alId)ex.alId=it.alId;
      if(it.cover&&!ex.cover)ex.cover=it.cover;
      if(it.desc&&!ex.desc)ex.desc=it.desc;
      if(it.alList)ex.alList=it.alList;
      if(Number(it.alProg||0)>Number(ex.alProg||0))ex.alProg=Number(it.alProg);
      updated++;
    }else{
      lib.unshift({
        id:it.id||('al:'+ (it.alId||nt.replace(/\s+/g,'-').slice(0,40))),
        src:it.src||'anilist',alId:it.alId||null,wcId:it.wcId||null,mdId:it.mdId||null,mpPath:it.mpPath||null,
        title:it.title,cover:it.cover||'',status:it.status||'',year:it.year||'',tags:it.tags||[],desc:it.desc||'',
        alList:it.alList||'',alProg:Number(it.alProg||0),addedAt:Date.now()
      });
      added++;
    }
  }
  mgSaveLib(lib);
  return {added,updated,total:items.length};
}
async function mgAutoMatchSource(item){
  if(!item||!item.title){mangaPage();return}
  MG.chBusy=true;MG.chErr='';mangaPage();window.scrollTo(0,0);
  const current=mgBeginChapterRequest(item);
  try{
    if(!mgProxy()){MG.chErr='Connect a Manga Worker to look up chapters.';return}
    for(const [search,key,src,load] of [[mgSearchWC,'wcId','weebcentral',mgLoadWCChapters],[mgSearchDex,'mdId','mangadex',mgLoadChapters]]){
      const hits=await search(item.title).catch(()=>[]);
      if(!current())return;
      const best=mgMatchingTitle(item,hits);
      if(!best?.[key])continue;
      item[key]=best[key];item.src=src;
      if(!item.cover&&best.cover)item.cover=best.cover;
      const lib=mgLib(),saved=lib.find(x=>x.id===item.id);
      if(saved){Object.assign(saved,{[key]:item[key],src,cover:item.cover});mgSaveLib(lib)}
      await load();return;
    }
    MG.chErr='No exact chapter match. Try searching this title in Browse.';
  }catch(e){if(current())MG.chErr=e.message||'Could not auto-match chapters.'}
  finally{if(current()){MG.chBusy=false;mangaPage()}}
}
/* My List hands over what it brought from Kitsu, AniList or MyAnimeList, and can open one of its titles here */
const mgListOK=()=>FEAT.manga&&canMediaAdmin();
Object.defineProperty(window,'mangaTake',{configurable:true,get:()=>mgListOK()?list=>{const was=mgLib();mgMergeLib(list.map(x=>({src:'anilist',alId:x.al||null,title:x.t,cover:x.img||'',alList:x.list||'',alProg:Number(x.p||0)})));return ()=>mgSaveLib(was)}:undefined});
/* chapters read in Mihon or another app, once they arrive from Kitsu or AniList: the shelf, the read marks and the history follow */
Object.defineProperty(window,'mangaPulled',{configurable:true,get:()=>mgListOK()?list=>{
  const find=(lib,x)=>{const nt=mgNormTitle(x.t);return lib.find(m=>(x.al&&String(m.alId)===String(x.al))||mgNormTitle(m.title)===nt)};
  const fresh=list.filter(x=>x.fresh&&!find(mgLib(),x));
  if(fresh.length)mgMergeLib(fresh.map(x=>({src:'anilist',alId:x.al||null,title:x.t,cover:x.img||'',alList:x.list||'',alProg:Number(x.p||0)})));
  const lib=mgLib(),all=mgProg();let cur=null;
  for(const x of list){
    const m=find(lib,x);if(!m||!x.p)continue;
    const e=all[m.id]||{read:{},last:null};
    if(x.p>mgNowCh({...m,alProg:fresh.includes(x)?0:m.alProg},e)&&(x.at||0)>(e.last?.at||0)){
      e.last={chId:'',page:0,total:0,frac:0,at:x.at,chLabel:'Ch.'+x.p,from:x.site};
      e.manga={id:m.id,mdId:m.mdId,wcId:m.wcId,mpPath:m.mpPath,alId:m.alId,src:m.src,title:m.title,cover:m.cover,status:m.status,year:m.year,tags:m.tags,desc:m.desc};
      all[m.id]=e;
    }
    m.alProg=Math.max(x.p,Number(m.alProg||0));m.alId=m.alId||x.al||null;
    if(MG.cur&&MG.cur.id===m.id)cur=m;
  }
  mgSaveLib(lib);mgSaveProg(all);
  if(cur){MG.cur.alProg=cur.alProg;mgApplySyncedProg(MG.cur,MG.chapters)}
}:undefined});
/* the chapter you are at, wherever you read it */
const mgNowCh=(m,pr)=>Math.max(Number(m?.alProg||0),mgExtractChNum(pr?.last?.chLabel));
let mgPullAt=0;
function mgPullLists(){
  if(document.hidden||VIEW!=='manga'||MG.reader||!mgListOK()||Date.now()-mgPullAt<6e5||!navigator.onLine||!(localStorage.getItem('rq-kitsu')||localStorage.getItem('amlq-manga-al-tok')))return;
  mgPullAt=Date.now();
  loadListCode().then(()=>window.mediaPull('manga')).then(r=>{
    if(!r?.n||VIEW!=='manga'||MG.reader||!MG.cur&&MG.tab!=='library'&&MG.tab!=='activity'||document.activeElement?.matches?.('input,select,textarea'))return;
    const y=scrollY;mangaPage();window.scrollTo(0,y);
  }).catch(()=>{});
}
document.addEventListener('visibilitychange',mgPullLists);
Object.defineProperty(window,'mangaOpenTracked',{configurable:true,get:()=>mgListOK()?async item=>{
  const nt=mgNormTitle(item.title),saved=mgLib().find(x=>(item.alId&&String(x.alId)===String(item.alId))||mgNormTitle(x.title)===nt);
  if(saved&&Number(item.alProg||0)>Number(saved.alProg||0))saved.alProg=item.alProg;
  MG.tab='library';await openNavPage('manga');if(VIEW==='manga')mgOpenDetail(saved||{id:'al:'+(item.alId||nt.replace(/\s+/g,'-').slice(0,40)),src:'anilist',...item});
}:undefined});
function mgProtoRead(u8){
  const out=[],dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
  let i=0,n=u8.length;
  const varint=()=>{let v=0,sh=0;while(i<n){const b=u8[i++];v+=(b&127)*Math.pow(2,sh);if(!(b&128))break;sh+=7}return v};
  while(i<n){
    const tag=varint(),fn=tag>>>3,wt=tag&7;
    if(!fn)break;
    if(wt===0)out.push({fn,wt,v:varint()});
    else if(wt===1){const v=dv.getFloat64(i,true);i+=8;out.push({fn,wt,v})}
    else if(wt===2){const len=varint();out.push({fn,wt,v:u8.subarray(i,i+len)});i+=len}
    else if(wt===5){const v=dv.getFloat32(i,true);i+=4;out.push({fn,wt,v})}
    else break;
  }
  return out;
}
function mgUpdCache(){try{return JSON.parse(localStorage.getItem('mg-upd-cache')||'null')||{at:0,items:{}}}catch{return{at:0,items:{}}}}
function mgSaveUpdCache(c){try{localStorage.setItem('mg-upd-cache',JSON.stringify(c))}catch{}}
function mgRelTime(ts){
  if(!ts)return 'Never';
  const s=Math.max(0,Math.floor((Date.now()-ts)/1000));
  if(s<45)return 'Just now';
  if(s<3600)return Math.floor(s/60)+'m ago';
  if(s<86400)return Math.floor(s/3600)+'h ago';
  return Math.floor(s/86400)+'d ago';
}
function mgDateBucket(ts){
  if(!ts)return {k:'z',label:'Recent chapters',ord:99999};
  const d=new Date(ts),now=new Date();
  const d0=new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime();
  const t0=new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime();
  const diff=Math.max(0,Math.round((d0-t0)/86400000));
  if(diff===0)return {k:'d0',label:'Today',ord:0};
  if(diff===1)return {k:'d1',label:'Yesterday',ord:1};
  if(diff<=6)return {k:'d'+diff,label:`${diff} days ago`,ord:diff};
  if(diff<=13)return {k:'w1',label:'Last week',ord:7};
  if(diff<=30)return {k:'m0',label:'This month',ord:30};
  return {k:'old',label:'Earlier',ord:99};
}
async function mgFetchLatestFor(m){
  let wcId=m.wcId,mdId=m.mdId,mpPath=m.mpPath;
  if(!wcId&&!mdId&&!mpPath&&mgProxy()&&m.title){
    try{
      const hits=await mgSearchWC(m.title);
      const best=mgMatchingTitle(m,hits);
      if(best){
        wcId=best.wcId;
        const lib=mgLib(),i=lib.findIndex(x=>x.id===m.id);
        if(i>=0){lib[i]=Object.assign({},lib[i],{wcId,src:'weebcentral',cover:lib[i].cover||best.cover});mgSaveLib(lib)}
      }
    }catch{}
    if(!wcId){
      try{
        const md=await mgSearchDex(m.title,false);
        const best=mgMatchingTitle(m,md);
        if(best){
          mdId=best.mdId;
          const lib=mgLib(),i=lib.findIndex(x=>x.id===m.id);
          if(i>=0){lib[i]=Object.assign({},lib[i],{mdId,src:'mangadex',cover:lib[i].cover||best.cover});mgSaveLib(lib)}
        }
      }catch{}
    }
  }
  const chs=[];
  if(wcId){
    const html=await mgWcFetch(`/series/${wcId}/full-chapter-list`);
    const doc=new DOMParser().parseFromString(html,'text/html');
    for(const a of doc.querySelectorAll('a[href*="/chapters/"]')){
      const cm=(a.getAttribute('href')||'').match(/\/chapters\/([A-Za-z0-9]+)/);if(!cm)continue;
      const tEl=a.querySelector('span.grow > span')||a.querySelector('span.grow');
      const raw=(tEl?.textContent||'').replace(/Last Read/gi,'').replace(/\s+/g,' ').trim()||'Chapter';
      const tm=a.querySelector('time')?.getAttribute('datetime')||'';
      const ts=tm?Date.parse(tm):0;
      const numM=raw.match(/(\d+(?:\.\d+)?)/);
      chs.push({id:cm[1],src:'weebcentral',ch:numM?numM[1]:'',title:raw,date:tm.slice(0,10),ts:isNaN(ts)?0:ts});
      if(chs.length>=8)break;
    }
  }else if(mdId){
    const langQ=MG.lang==='all'?'':`&translatedLanguage[]=${encodeURIComponent(MG.lang)}`;
    const j=await mgDexFetch(`/manga/${mdId}/feed?limit=12&order[chapter]=desc&order[publishAt]=desc&includeExternalUrl=0${langQ}&contentRating[]=safe&contentRating[]=suggestive&contentRating[]=erotica`);
    for(const c of (j.data||[])){
      const at=c.attributes||{};if(at.externalUrl)continue;
      const ts=at.publishAt?Date.parse(at.publishAt):0;
      const lbl=at.chapter?`Ch. ${at.chapter}${at.title?' · '+at.title:''}`:(at.title||'Chapter');
      chs.push({id:c.id,src:'mangadex',ch:at.chapter||'',title:lbl,date:(at.publishAt||'').slice(0,10),ts:isNaN(ts)?0:ts});
      if(chs.length>=8)break;
    }
  }else if(mpPath){
    const html=await mgMpFetch(mpPath);
    const doc=new DOMParser().parseFromString(html,'text/html');
    for(const a of doc.querySelectorAll('a[href*="/chapters/"]')){
      const href=a.getAttribute('href')||'';
      const raw=(a.textContent||'').replace(/\s+/g,' ').trim()||'Chapter';
      const numM=raw.match(/(\d+(?:\.\d+)?)/);
      chs.push({id:href,src:'mangapill',ch:numM?numM[1]:'',title:raw,date:'',ts:0});
      if(chs.length>=8)break;
    }
  }
  return {at:Date.now(),latestAt:chs[0]?.ts||0,chs};
}
function mgUpdatesVisible(){
  return VIEW==='manga'&&MG.tab==='activity'&&MG.activityView!=='history'&&!MG.cur&&!MG.reader;
}
async function mgCheckLibUpdates(){
  if(MG.updBusy)return;
  const lib=mgLib().slice(0,30);
  if(!lib.length)return;
  MG.updBusy=true;
  MG.updProg=`0 / ${lib.length}`;
  if(mgUpdatesVisible())mangaPage();
  const cache=mgUpdCache();
  if(!cache.items)cache.items={};
  let done=0,failures=0;
  for(let i=0;i<lib.length;i+=4){
    await Promise.all(lib.slice(i,i+4).map(async m=>{
      try{
        const res=await mgFetchLatestFor(m);
        if(res.chs.length){
          cache.items[m.id]=res;
          mgApplySyncedProg(m,res.chs);
        }
      }catch{failures++}
    }));
    done+=Math.min(4,lib.length-i);
    MG.updProg=`${done} / ${lib.length}`;
    const status=mgUpdatesVisible()&&document.getElementById('mg-upd-status');
    if(status)status.textContent=`Checking chapters (${MG.updProg})…`;
  }
  cache.at=Date.now();
  cache.failures=failures;
  mgSaveUpdCache(cache);
  MG.updBusy=false;
  MG.updProg='';
  if(mgUpdatesVisible())mangaPage();
}
async function mgActivityRead(manga,chId){
  const own=manga.src!=='other'&&mgLib().find(x=>x.id===manga.id);
  if(own)manga={...manga,alProg:own.alProg,alId:manga.alId||own.alId,wcId:manga.wcId||own.wcId,mpPath:manga.mpPath||own.mpPath,mdId:manga.mdId||own.mdId};
  await mgOpenDetail(manga);
  if(VIEW!=='manga'||MG.cur!==manga||MG.reader)return;
  let idx=MG.chapters.findIndex(c=>String(c.id)===String(chId));
  /* read on another app: go on with the first chapter after it */
  if(!chId){const done=mgProg()[manga.id]?.read||{},left=MG.chapters.map((c,i)=>[mgChNum(c),i,c.id]).filter(x=>!done[x[2]]).sort((a,b)=>a[0]-b[0]);idx=left.length?left[0][1]:-1}
  if(idx>=0)mgOpenChapter(idx);
}
async function mgImportTachibk(file){
  if(!file)return;
  MG.syncBusy=true;MG.syncMsg='Reading Mihon backup…';mangaPage();
  try{
    let ab;
    try{
      if(typeof DecompressionStream!=='undefined'){
        ab=await new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      }else{throw new Error('NO_DS')}
    }catch{
      ab=await file.arrayBuffer();
    }
    const dec=new TextDecoder('utf-8');
    const root=mgProtoRead(new Uint8Array(ab));
    const items=[];
    for(const f of root){
      if(f.fn!==1||f.wt!==2)continue;
      const mf=mgProtoRead(f.v);
      let title='',desc='',cover='',fav=true,maxCh=0;
      for(const p of mf){
        if(p.fn===3&&p.wt===2)title=dec.decode(p.v).trim();
        else if(p.fn===6&&p.wt===2)desc=dec.decode(p.v).trim();
        else if(p.fn===9&&p.wt===2)cover=dec.decode(p.v).trim();
        else if(p.fn===100&&p.wt===0)fav=!!p.v;
        else if(p.fn===16&&p.wt===2){
          const cf=mgProtoRead(p.v);
          let isRead=false,chNum=0;
          for(const cp of cf){
            if(cp.fn===4&&cp.wt===0)isRead=!!cp.v;
            else if(cp.fn===9&&cp.wt===5)chNum=cp.v;
          }
          if(isRead&&chNum>maxCh)maxCh=Math.floor(chNum*10)/10;
        }
      }
      if(!title||!fav)continue;
      items.push({
        src:'mihon',title,desc,
        cover:cover&&/^https?:\/\//i.test(cover)?mgImgProxy(cover):'',
        alList:'Mihon',alProg:maxCh
      });
    }
    if(!items.length)throw new Error('No manga found in this backup file.');
    const res=mgMergeLib(items);
    MG.syncMsg=`Imported ${items.length} manga from Mihon backup (${res.added} added, ${res.updated} updated).`;
  }catch(e){MG.syncMsg='Backup import failed: '+(e.message||e)}
  finally{MG.syncBusy=false;if(VIEW==='manga')mangaPage()}
}
async function mgLoadChapters(){
  const m=MG.cur;if(!m||!m.mdId)return;
  const current=mgBeginChapterRequest(m);
  MG.chBusy=true;MG.chErr='';mangaPage();
  try{
    const langQ=MG.lang==='all'?'':`&translatedLanguage[]=${encodeURIComponent(MG.lang)}`;
    const j=await mgDexFetch(`/manga/${m.mdId}/feed?limit=100&includeExternalUrl=0&order[chapter]=${MG.sort}&includes[]=scanlation_group&contentRating[]=safe&contentRating[]=suggestive${langQ}`);
    if(!current())return;
    MG.chapters=(j.data||[]).filter(c=>(c.attributes?.pages||0)>0).map(c=>{
      const a=c.attributes||{};
      const grp=(c.relationships||[]).find(r=>r.type==='scanlation_group')?.attributes?.name||'';
      return {id:c.id,vol:a.volume||'',ch:a.chapter||'',title:a.title||'',pages:a.pages||0,lang:a.translatedLanguage||'',group:grp,date:(a.publishAt||'').slice(0,10)};
    });
    if(!MG.chapters.length)MG.chErr='No chapters hosted directly here for this language. Try switching language, searching another edition (e.g. Colored), or opening a Local CBZ/folder.';
    else mgApplySyncedProg(m,MG.chapters);
  }catch(e){if(current())MG.chErr=e.message||'Could not load chapters.'}
  finally{if(current()){MG.chBusy=false;mangaPage()}}
}
async function mgMatchOnDex(){
  if(!MG.cur)return;
  if(!mgProxy()){MG.workerPanel='online';mangaPage();return}
  MG.chBusy=true;MG.chErr='';mangaPage();
  const item=MG.cur,current=mgBeginChapterRequest(item);
  try{
    const best=mgMatchingTitle(item,await mgSearchDex(item.title));
    if(!current())return;
    if(!best)throw Error('No exact title match on MangaDex.');
    item.mdId=best.mdId;item.src='mangadex';
    await mgLoadChapters();
  }catch(e){
    if(!current())return;
    MG.chErr=e.message||'MangaDex lookup failed.';MG.chBusy=false;mangaPage();
  }
}
/* "Vol.2 · Ch.12" is chapter 12, not 2 */
function mgExtractChNum(label){
  const t=String(label||''),m=t.match(/\bch(?:apter|ap)?\.?\s*(\d+)/i)||t.replace(/\b(?:vol(?:ume)?|season|s)\.?\s*\d+/ig,'').match(/(\d+)/);
  return m?parseInt(m[1],10):0;
}
/* a finished chapter goes to My List, which passes it on to Kitsu and AniList */
async function mgTrackRead(manga,chLabel){
  if(!manga?.title||manga.id==='local'||manga.src==='other')return;
  const num=mgExtractChNum(chLabel);if(!num)return;
  const x=await trackMedia('manga',{alId:manga.alId,title:manga.title,cover:manga.cover},num);if(!x)return;
  const lib=mgLib(),mine=lib.find(m=>m.id===manga.id);
  if(mine&&(num>Number(mine.alProg||0)||!mine.alId&&x.al)){mine.alProg=Math.max(num,Number(mine.alProg||0));mine.alId=mine.alId||x.al||null;mgSaveLib(lib)}
  manga.alId=manga.alId||x.al||null;
}
function mgExportBackupJson(){
  const payload={app:'LockInLah-Manga',v:1,at:Date.now(),lib:mgLib(),prog:mgProg(),cfg:mgCfg(),al:ls.get(MG_AL_KEY,null)};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='lockinlah-manga-backup-'+new Date().toISOString().slice(0,10)+'.json';
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  MG.syncMsg='Exported Manga backup (.json).';
  if(VIEW==='manga')mangaPage();
}
async function mgImportBackupJson(file){
  if(!file)return;
  try{
    const data=JSON.parse(await file.text());
    if(!data||!Array.isArray(data.lib))throw new Error('Invalid LockInLah backup file.');
    const res=mgMergeLib(data.lib);
    if(data.prog&&typeof data.prog==='object'){
      const cur=mgProg();
      for(const [k,v] of Object.entries(data.prog)){
        if(!v||typeof v!=='object')continue;
        const ex=cur[k]||{read:{},last:null};
        ex.read=Object.assign({},ex.read||{},v.read||{});
        if(v.last&&(!ex.last||(v.last.at||0)>(ex.last.at||0)))ex.last=v.last;
        if(v.manga&&!ex.manga)ex.manga=v.manga;
        cur[k]=ex;
      }
      mgSaveProg(cur);
    }
    MG.syncMsg=`Restored backup: ${res.added} added, ${res.updated} updated + read chapters merged.`;
  }catch(e){MG.syncMsg='JSON import failed: '+(e.message||e)}
  if(VIEW==='manga')mangaPage();
}
function mgMarkRead(mangaId,chId,page,total,mangaObj,chLabel,pageFrac){
  if(!mangaId||!chId)return;
  const privateTitle=mangaId.startsWith('other:');
  if(privateTitle&&(mangaObj?.src!=='other'||!mgOtherItemAllowed(mangaObj)))return;
  const all=(privateTitle?mgOtherProgress():mgProg()),e=all[mangaId]||{read:{},last:null};
  e.last={chId,page:page||0,total:total||0,frac:typeof pageFrac==='number'?pageFrac:(e.last?.chId===chId?(e.last?.frac||0):0),at:Date.now(),chLabel:chLabel||e.last?.chLabel||''};
  if(privateTitle){
    const {id,src,owner,format,origin,slug,title,cover}=mangaObj;
    e.manga={id,src,owner,format,origin,slug,title,cover};
  }else if(mangaObj&&mangaObj.id!=='local')e.manga={id:mangaObj.id,mdId:mangaObj.mdId,wcId:mangaObj.wcId,mpPath:mangaObj.mpPath,alId:mangaObj.alId,src:mangaObj.src,title:mangaObj.title,cover:mangaObj.cover,status:mangaObj.status,year:mangaObj.year,tags:mangaObj.tags,desc:mangaObj.desc};
  const finished=!!(total&&page>=total-1);
  if(finished){
    const wasRead=!!e.read[chId];
    e.read[chId]=1;
    if(!privateTitle&&!wasRead)mgTrackRead(mangaObj||e.manga,chLabel||e.last.chLabel);
  }
  all[mangaId]=e;
  if(privateTitle)ls.set(mgOtherDataKey(mangaObj.owner,'progress'),all);
  else mgSaveProg(all);
}
function mgChLabel(c){
  if(!c)return 'Chapter';
  return [c.vol?'Vol.'+c.vol:'',c.ch?'Ch.'+c.ch:'',c.title||(!c.ch?'Oneshot':'')].filter(Boolean).join(' · ');
}
async function mgFetchChPages(ch){
  if(ch.src==='other'){
    if(!mgOtherItemAllowed(ch))throw new Error('Sign in as the owner to read this chapter.');
    const config=mgOtherConfig(ch.owner),parse=await mgOtherModule();
    if(!mgOtherOrigin(config,ch.format))throw new Error('This catalog is no longer connected.');
    if(ch.format==='gallery'){
      const html=await mgGalleryFetch(config.gallery,'/read/'+ch.slug);
      const pages=parse.privateGalleryPages(html);
      if(!pages.length)throw new Error('The gallery did not return its page images.');
      return {pages,altPages:mgProxy()?pages.map(mgImgProxy):[]};
    }
    const serial=ch.format==='serial';
    const html=await mgOtherFetch(config,{op:'chapter',format:ch.format,title:ch.titleSlug,chapter:ch.slug});
    const pages=ch.format==='fc'?parse.privateFcPages(html):ch.format==='reader'?parse.privateReaderPages(html,config.reader,ch.titleSlug):parse.privateMangaPages(html,serial?config.additional:config.provider,serial);
    if(!pages.length)throw new Error('The provider returned no readable pages for this chapter.');
    return {pages,altPages:[]};
  }
  if(MG.cache[ch.id])return MG.cache[ch.id];
  let res;
  if(ch.src==='weebcentral'){
    const html=await mgWcFetch(`/chapters/${ch.id}/images?is_prev=False&current_page=1&reading_style=long_strip`);
    const doc=new DOMParser().parseFromString(html,'text/html');
    const raw=[...doc.querySelectorAll('img[src]')].map(i=>i.getAttribute('src')).filter(u=>u&&/^https?:\/\//i.test(u));
    if(!raw.length)throw new Error('No pages returned for this chapter.');
    res={pages:raw.map(u=>mgImgProxy(u)),altPages:raw};
  }else if(ch.src==='mangapill'){
    const html=await mgMpFetch(ch.id);
    const doc=new DOMParser().parseFromString(html,'text/html');
    const raw=[...doc.querySelectorAll('img[data-src], chapter-page img')].map(i=>i.getAttribute('data-src')||i.getAttribute('src')).filter(u=>u&&/^https?:\/\//i.test(u));
    if(!raw.length)throw new Error('No pages returned for this chapter.');
    res={pages:raw.map(u=>mgImgProxy(u)),altPages:raw};
  }else{
    const ah=await mgDexFetch(`/at-home/server/${ch.id}`);
    const base=ah.baseUrl,hash=ah.chapter?.hash;
    const cfg=mgCfg();
    const dataFiles=ah.chapter?.data||[],saverFiles=ah.chapter?.dataSaver||[];
    const useSaver=cfg.qual==='saver'&&saverFiles.length>0;
    const primary=(useSaver?saverFiles:dataFiles).map(f=>`${base}/${useSaver?'data-saver':'data'}/${hash}/${f}`);
    if(!base||!hash||!primary.length)throw new Error('No readable pages returned for this chapter.');
    res={pages:primary,altPages:primary.map(u=>mgImgProxy(u))};
  }
  MG.cache[ch.id]=res;
  return res;
}
function mgToggleRead(mangaId,chId){
  const privateTitle=mangaId.startsWith('other:');
  if(privateTitle&&(!MG.cur||!mgOtherItemAllowed(MG.cur)))return;
  const all=(privateTitle?mgOtherProgress():mgProg()),e=all[mangaId]||{read:{},last:null};
  const nowRead=!e.read[chId];
  if(nowRead)e.read[chId]=1;else delete e.read[chId];
  all[mangaId]=e;
  if(privateTitle)ls.set(mgOtherDataKey(MG.cur.owner,'progress'),all);
  else mgSaveProg(all);
  mangaPage();
  if(!privateTitle&&nowRead&&MG.cur&&MG.cur.id===mangaId){
    const ch=MG.chapters.find(c=>String(c.id)===String(chId));
    if(ch)mgTrackRead(MG.cur,mgChLabel(ch));
  }
}
