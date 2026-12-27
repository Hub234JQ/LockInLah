/* covers found on AniList for MangaDex titles: {key: address, or '' when there is none} */
const MG_COV_KEY='amlq-mg-covers';
const mgCovKey=m=>m.alId?'a'+m.alId:mgNormTitle(m.title||'').slice(0,80);
let mgCovSaved=null,mgCovTimer=0;const mgCovQueue=new Map();
function mgCovMap(){return mgCovSaved||(mgCovSaved=ls.get(MG_COV_KEY,{})||{})}
function mgCovAsk(key,m){
  if(mgCovQueue.has(key))return;
  mgCovQueue.set(key,{title:String(m.title||'').slice(0,120),alId:Number(m.alId)||0,busy:false});
  clearTimeout(mgCovTimer);mgCovTimer=setTimeout(mgCovRun,200);
}
async function mgCovRun(){
  const batch=[...mgCovQueue].filter(([,x])=>!x.busy).slice(0,10);
  if(!batch.length)return;
  batch.forEach(([,x])=>{x.busy=true});
  const vars={},defs=[],parts=[];
  batch.forEach(([,x],i)=>{
    defs.push(x.alId?`$v${i}:Int`:`$v${i}:String`);vars['v'+i]=x.alId||x.title;
    parts.push(`m${i}:Page(perPage:3){media(${x.alId?'id':'search'}:$v${i},type:MANGA${x.alId?'':',isAdult:false'}){title{romaji english native} synonyms coverImage{large}}}`);
  });
  try{
    const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},credentials:'omit',signal:AbortSignal.timeout(9000),body:JSON.stringify({query:`query(${defs.join()}){${parts.join(' ')}}`,variables:vars})});
    if(!r.ok)throw 0;
    const data=(await r.json()).data||{},map=mgCovMap();
    batch.forEach(([key,x],i)=>{
      const list=data['m'+i]?.media||[],want=mgNormTitle(x.title);
      const hit=x.alId?list[0]:list.find(a=>[a.title?.romaji,a.title?.english,a.title?.native,...(a.synonyms||[])].some(t=>t&&mgNormTitle(t)===want));
      map[key]=hit?.coverImage?.large||'';mgCovQueue.delete(key);
      if(map[key])document.querySelectorAll('[data-mg-find]').forEach(el=>{if(el.dataset.mgFind===key)el.outerHTML=mgCoverHTML({title:x.title,cover:map[key]})});
    });
    const keys=Object.keys(map);keys.slice(0,Math.max(0,keys.length-600)).forEach(k=>delete map[k]);
    ls.set(MG_COV_KEY,map);
    if([...mgCovQueue.values()].some(x=>!x.busy))mgCovTimer=setTimeout(mgCovRun,900);
  }catch{setTimeout(()=>batch.forEach(([key])=>mgCovQueue.delete(key)),60000)} // busy: ask again on a later view
}
function mgCoverHTML(m){
  const cov=mgSafeUrl(m.cover);
  const ph=`<span class="mg-cov-ph"><span>${esc(m.title)}</span></span>`;
  if(!cov)return ph;
  /* MangaDex no longer lets other sites show its covers, so the same title's AniList cover is used */
  if(mgHostIs(cov,'uploads.mangadex.org')){
    const key=mgCovKey(m),found=mgCovMap()[key];
    if(!found){if(found!==''&&key)mgCovAsk(key,m);return ph.replace('<span ',`<span data-mg-find="${esc(key)}" `)}
    return mgCoverHTML({...m,cover:found});
  }
  const url=cov;
  return `<img class="mg-cov" src="${esc(url)}" alt="${esc(m.title)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.outerHTML='<span class=mg-cov-ph><span>'+this.alt.replace(/</g,'&lt;')+'</span></span>'">`;
}
/* source browse: spotlight + Top 10 row for Popular, then the full grid that keeps loading as you scroll */
const MG_AUTO_MAX=240;
const mgAutoMore=()=>('IntersectionObserver' in window)&&
  (MG.activeSrc==='other'?!MG.err&&!MG.otherSearchNotice:MG.results.length<MG_AUTO_MAX);
const mgSkelCards=n=>'<div class="mg-card mg-skel" aria-hidden="true"></div>'.repeat(n);
function mgBrowseHTML(src){
  const mixed=MG.source==='all';
  const ranked=!MG.q&&!mixed&&MG.browseMode==='popular'&&!['anilist','kitsu','mangapill'].includes(MG.source)&&
    !(MG.activeSrc==='other'&&MG.browseTab==='search');
  const galleryLatest=!MG.q&&MG.browseTab!=='search'&&MG.activeSrc==='other'&&(MG.otherFormat==='gallery'||MG.otherFormat==='fc'||mgOtherRecentReader(mgOtherConfig(),MG.otherFormat));
  const list=MG.results,top=ranked||galleryLatest?list.slice(0,10):[],spot=ranked||galleryLatest?list[0]:null;
  const bg=spot&&spot.src!=='other'&&mgSafeUrl(spot.cover)?`style="background-image:url('${esc(mgSafeUrl(spot.cover))}')"`:'';
  return `${spot?`<section class="mg-spot">
      <div class="mg-spot-bg" ${bg} aria-hidden="true"></div>
      <button type="button" class="mg-spot-cov" data-a="mg-open" data-v="res:0" aria-label="Open ${esc(spot.title)}">${mgCoverHTML(spot)}</button>
      <div class="mg-spot-txt">
        <span class="mg-eyebrow">${galleryLatest?'Newest title':'#1 most popular on '+esc(src.name)}</span>
        <h3>${esc(spot.title)}</h3>
        ${mgInLib(spot.id)?'<span class="mg-pill">♥ In your library</span>':''}
        <button type="button" class="btn" data-a="mg-open" data-v="res:0">View chapters</button>
      </div>
    </section>`:''}
    ${top.length>=5?`<div class="mg-sec-h"><h3>${galleryLatest?'Top 10 newest':'Top 10'}</h3><span class="mg-top-nav"><button type="button" class="chip" data-top-step="-1" aria-label="Scroll Top 10 left">‹</button><button type="button" class="chip" data-top-step="1" aria-label="Scroll Top 10 right">›</button></span></div>
    <div class="mg-top10" role="list">${top.map((m,i)=>`<button type="button" role="listitem" class="mg-top" data-a="mg-open" data-v="res:${i}" aria-label="${i+1}. ${esc(m.title)}"><span class="mg-rank" aria-hidden="true">${i+1}</span><span class="mg-top-cov">${mgCoverHTML(m)}</span></button>`).join('')}</div>`:''}
    <div class="mg-sec-h"><h3> ${MG.q?'Results':mixed&&MG.browseMode==='popular'?'Popular manga':ranked?'All popular titles':'Latest updates'}</h3><span class="mut" role="status">${list.length} loaded${MG.hasMore?'':galleryLatest||(!MG.q&&MG.source==='mangapill')?' · search for more titles':' · end of list'}</span></div>
    <div class="mg-grid">${list.map((m,i)=>mangaCardHTML(m,i,false,ranked?i+1:0)).join('')}${MG.moreBusy?mgSkelCards(6):''}</div>
    ${MG.hasMore?`<div class="mg-more-foot"><div id="mg-sentinel" aria-hidden="true"></div>
      ${!mgAutoMore()?`<button type="button" class="btn alt" data-a="mg-more" ${MG.moreBusy?'disabled':''}>${MG.moreBusy?'Loading more…':'Load more manga'}</button>`:`<span class="mut">${MG.moreBusy?'Loading more…':'Scroll for more'}</span>`}</div>`:''}`;
}
/* Load the next page when the results footer approaches the viewport. */
var mgMoreObs=null;
document.addEventListener('click',e=>{const b=e.target.closest('[data-top-step]');if(!b)return;const row=document.querySelector('.mg-top10');row?.scrollBy({left:Number(b.dataset.topStep)*row.clientWidth*.8,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})});
function mgWatchMore(){
  mgMoreObs?.disconnect();mgMoreObs=null;
  const el=document.getElementById('mg-sentinel');
  if(!el||!MG.hasMore||!mgAutoMore())return;
  const observer=new IntersectionObserver(entries=>{
    if(observer!==mgMoreObs||!el.isConnected||VIEW!=='manga'||MG.cur||MG.reader||
       MG.moreBusy||MG.busy||!MG.hasMore||!mgAutoMore()||!entries.some(entry=>entry.isIntersecting))return;
    observer.disconnect();
    mgDoSearch(MG.q,true);
  },{rootMargin:MG.activeSrc==='other'?'0px 0px 240px':'900px 0px'});
  mgMoreObs=observer;
  observer.observe(el);
}
function mangaCardHTML(m,idx,fromLib,rank){
  const pr=fromLib?(m.src==='other'?mgOtherProgress(m.owner):mgProg())[m.id]:null;
  const readN=Object.keys(pr?.read||{}).length;
  const nowN=fromLib&&m.src!=='other'?mgNowCh(m,pr):0;
  const badge=fromLib?(nowN?`<span class="mg-badge" title="Read up to chapter ${nowN}">Ch. ${nowN}</span>`:readN?`<span class="mg-badge">${readN} read</span>`:''):(mgInLib(m.id)?'<span class="mg-badge lib">In library</span>':(m.srcTag&&(MG.source==='all'||MG.browseTab==='search'&&MG.activeSrc==='other'&&MG.otherSearchSource==='all')?`<span class="mg-badge">${esc(m.srcTag)}</span>`:''));
  return `<article class="mg-card"${fromLib?` data-library-title="${esc([m.title,m.altTitle].filter(Boolean).join(' '))}" data-library-source="${esc(m.src||'unknown')}"`: ''}>
    ${badge}${rank?`<span class="mg-rankb" aria-label="Rank ${rank}">#${rank}</span>`:''}
    <button type="button" class="mg-cov-btn" data-a="mg-open" data-v="${fromLib?'lib':'res'}:${idx}">
      ${mgCoverHTML(m)}
      <div class="mg-card-grad">
        <h3 class="mg-card-title">${esc(m.title)}</h3>
        ${m.year||m.status?`<div class="mg-card-meta">${esc([m.year,m.status].filter(Boolean).join(' · '))}</div>`:''}
      </div>
    </button>
  </article>`;
}
