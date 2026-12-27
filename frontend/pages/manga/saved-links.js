function mgOpenSavedLink(item,owner=''){
  const url=mgLinkUrl(item.url);
  if(!url||owner&&owner!==mgOtherOwner())return;
  mgClearLinkCatalog();
  MG.linked={item,url,key:mgLinkKey(),owner,preview:true};
  mgPush('linked');mangaPage();window.scrollTo(0,0);
}
function mgPrivateLinksHTML(){
  const links=mgPrivateSourceLinks();
  if(!links.length)return '';
  return `<section class="card mg-private-links">
    <h3>Saved sources</h3>
    ${links.map(item=>`<div class="row">
      <button type="button" class="chip" data-a="mg-open-private-link" data-v="${esc(item.id)}">${esc(item.name)}</button>
      <button type="button" class="chip" data-a="mg-remove-private-link" data-v="${esc(item.id)}" aria-label="Remove ${esc(item.name)}">${ic('trash')}</button>
    </div>`).join('')}
  </section>`;
}
function mgRenderLinkedManga({item,url},nav){
  const websiteOnly=MG_RETIRED_SOURCE_HOSTS.has(url.hostname);
  const address=esc(url.href);
  const image=/\.(?:png|jpe?g|webp|avif|gif)$/i.test(url.pathname);
  const secure=url.protocol==='https:';
  app.innerHTML=`<section class="mg-link-view">
    <header class="mg-head">
      <button type="button" class="chip" data-a="mg-close-link">${ic('chevl')}<span>Catalog</span></button>
      <h2>${esc(item.name)}</h2>
      <a class="btn alt" href="${address}" target="_blank" rel="noopener noreferrer">Open original ↗</a>
    </header>
    ${websiteOnly?'':!secure?'<p class="mut">Open HTTP links on their original site.</p>':image?`<img src="${address}" alt="${esc(item.name)}" referrerpolicy="no-referrer">`
      :MG.linked.preview?`<p class="mut">If the preview is blank or stops at a verification screen, open the original.</p><iframe src="${address}" title="${esc(item.name)}" sandbox="allow-scripts" referrerpolicy="no-referrer"></iframe>`
      :'<div class="row mg-link-actions"><button type="button" class="chip" data-a="mg-preview-link">Preview here</button></div><p class="mut">Use Open original if the site requires sign-in or verification.</p>'}
  </section>${nav}`;
}
async function mgCheckSourceLink(url,signal){
  if(!url||mgRetiredSourceHome(url))return {error:'Paste a public HTTPS manga title or chapter link.'};
  const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal});
  const type=response.headers.get('content-type')||'';
  const framePolicy=response.headers.get('content-security-policy')||'';
  if(!response.ok||/^(?:deny|sameorigin)$/i.test(response.headers.get('x-frame-options')||'')||
    /(?:^|;)\s*frame-ancestors\s+'(?:none|self)'\s*(?:;|$)/i.test(framePolicy)){
    await response.body?.cancel();
    return {error:'The site did not allow an in-site preview. Use Open link to review it on the original site.'};
  }
  if(/^image\//i.test(type)&&/\.(?:png|jpe?g|webp|avif|gif)$/i.test(url.pathname)){
    await response.body?.cancel();return {category:mgLinkCategory(url)};
  }
  if(!/^text\/html\b/i.test(type)){
    await response.body?.cancel();return {error:'The link did not return a manga page or supported image.'};
  }
  const page=await awReadBrowserPage(response);
  const title=page.querySelector('title')?.textContent||'';
  if(!page.querySelector('.chapter-content img,.reading-content img,#reader img,.chapter-reader img,[data-chapter-pages] img')&&
    !/\b(?:manga|manhwa|manhua|chapter|comic)\b/i.test(title+' '+url.pathname)){
    return {error:'No manga title or chapter preview was detected. Try the direct chapter URL.'};
  }
  const rating=page.querySelector('meta[name=rating],meta[property="og:rating"]')?.content||'';
  return {title,category:mgLinkCategory(url,title+' '+rating)};
}

function mgClearLinkCatalog(){
  MG.linkCatalog?.request?.abort();
  MG.linkCatalog=null;
}
const mgLinkHost=url=>url.hostname.replace(/^www\./i,'');
function mgCatalogItems(catalog){
  const host=mgLinkHost(catalog.url);
  const saved=mgCustomSources().filter(item=>{
    const url=mgLinkUrl(item.url);
    return !item.feed&&url&&mgLinkHost(url)===host&&(url.pathname!=='/'||url.search||url.hash)&&!mgDisabled().includes(item.id);
  });
  const seen=new Set();
  return [...saved.reverse(),...catalog.items].filter(item=>{
    if(seen.has(item.url))return false;
    seen.add(item.url);return true;
  });
}
function mgFeedUrl(value,base){
  if(typeof value!=='string'||!value)return null;
  try{
    const url=mgLinkUrl(new URL(value,base).href);
    return url?.protocol==='https:'?url:null;
  }catch{return null}
}
async function mgLoadLinkFeed(catalog,url){
  const request=catalog.request=new AbortController();
  catalog.busy=true;catalog.error='';catalog.failedUrl=null;mangaPage();
  let failure='Could not reach the OPDS 2 feed. Use its direct feed URL and check that it allows browser access.';
  try{
    const response=await fetch(url,{signal:request.signal,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',headers:{Accept:'application/opds+json, application/json'}});
    if(!response.ok){
      failure=`The feed returned HTTP ${response.status}. Check the direct feed URL or try again.`;
      throw new Error(failure);
    }
    failure='This URL did not return an OPDS 2 catalog with a publication list.';
    const data=await response.json();
    const groups=Array.isArray(data?.groups)?data.groups:[];
    const publications=[...(Array.isArray(data?.publications)?data.publications:[]),...groups.flatMap(group=>Array.isArray(group?.publications)?group.publications:[])];
    if(!Array.isArray(data?.publications)&&!groups.some(group=>Array.isArray(group?.publications)))throw new Error(failure);
    for(const publication of publications){
      const title=publication?.metadata?.title;
      if(typeof title!=='string'||!title.trim())continue;
      const links=Array.isArray(publication.links)?publication.links:[];
      const page=links.find(link=>{
        if(!link?.href)return false;
        return !link.type?[link.rel].flat().some(rel=>rel==='alternate'||rel==='canonical'):/^(?:text\/html|image\/)/i.test(link.type);
      });
      const target=mgFeedUrl(page?.href,url);
      if(!target)continue;
      const image=Array.isArray(publication.images)?publication.images[0]:null;
      const cover=mgFeedUrl(image?.href,url)?.href||'';
      const added=Date.parse(publication.metadata.published||publication.metadata.modified||'')||0;
      catalog.items.push({name:title,url:target.href,cover,added});
    }
    const next=Array.isArray(data.links)?data.links.find(link=>[link?.rel].flat().includes('next')):null;
    const nextUrl=mgFeedUrl(next?.href,url);
    (catalog.visited??=new Set()).add(url.href);
    catalog.next=!catalog.visited.has(nextUrl?.href)&&nextUrl?.origin===catalog.url.origin&&nextUrl.href!==url.href?nextUrl:null;
  }catch{
    if(!request.signal.aborted){catalog.error=failure;catalog.failedUrl=url}
  }finally{
    if(MG.linkCatalog===catalog){catalog.busy=false;mangaPage()}
  }
}
function mgRenderLinkCatalog(nav){
  const catalog=MG.linkCatalog;
  const titles=mgCatalogItems(catalog);
  const items=catalog.visible=titles.filter(item=>item.name.toLowerCase().includes(catalog.query.toLowerCase()));
  if(catalog.sort==='latest')items.sort((a,b)=>(b.added||0)-(a.added||0));
  app.innerHTML=`<div class="mg-link-view">
    <header class="mg-head"><button type="button" class="backbtn" data-a="mg-close-catalog" aria-label="Back to Sources">${ic('chevl')}</button><h2>${esc(catalog.item.name)}</h2>
      <a class="chip" href="${esc(catalog.url.href)}" target="_blank" rel="noopener noreferrer">Open original ↗</a></header>
    ${titles.length?`<form class="mg-search" id="mg-link-search"><input type="search" name="q" value="${esc(catalog.query)}" placeholder="${catalog.item.feed?'Search catalog titles…':'Search saved titles…'}" aria-label="Search saved catalog"><button type="submit" class="btn">Search</button></form>`:''}
    <div class="mg-src-row">
      ${titles.length>1?`<div class="chips">${[['catalog',catalog.item.feed?'Catalog':'Saved titles'],['latest',catalog.item.feed?'Latest':'Recently saved']].map(([key,label])=>`<button type="button" class="chip${catalog.sort===key?' on':''}" data-a="mg-link-sort" data-v="${key}" aria-pressed="${catalog.sort===key}">${label}</button>`).join('')}</div>`:''}
      <button type="button" class="chip" data-a="mg-catalog-add">Add title link</button>
    </div>
    ${catalog.busy&&!titles.length?pageLoader('Loading catalog…'):catalog.error?`<section class="zone mg-link-actions">
      <h3>Catalog unavailable</h3>
      <p class="mut" role="status">${esc(catalog.error)}</p>
      <div class="row"><button type="button" class="btn alt" data-a="mg-link-website">Use as website link</button>
        <button type="button" class="chip" data-a="mg-link-retry">Retry feed</button></div>
    </section>`
      :!titles.length&&!catalog.item.feed?`<section class="zone"><h3>No titles saved from this website</h3><p class="mut">Add a manga or chapter link to build your list.</p></section>`
      :!items.length?`<p class="mut">${titles.length?'No matching titles.':'This catalog has no readable titles.'}</p>`:''}
    <div class="mg-grid" aria-label="Catalog titles">${items.map((item,i)=>{
      const cover=mgFeedUrl(item.cover||item.url,item.url);
      const showCover=cover&&(item.cover||/\.(?:png|jpe?g|webp|avif|gif)$/i.test(cover.pathname));
      return `<article class="mg-card"><button type="button" class="mg-cov-btn" data-a="mg-link-title" data-v="${i}">
        <div class="mg-cov-ph" aria-hidden="true">${ic('book')}</div>
        ${showCover?`<img class="mg-cov mg-link-cover" src="${esc(cover.href)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}
        <div class="mg-card-grad"><h3 class="mg-card-title">${esc(item.name)}</h3></div>
      </button></article>`;
    }).join('')}</div>
    ${catalog.busy&&titles.length?pageLoader('Loading more…'):catalog.next&&!catalog.error?`<div class="gap"></div><button type="button" class="chip" data-a="mg-link-more" ${catalog.busy?'disabled':''}>Load more</button>`:''}
  </div>${nav}`;
  loadWhenNear(app.querySelector('[data-a="mg-link-more"]'),()=>{
    if(MG.linkCatalog===catalog&&catalog.next&&!catalog.busy)mgLoadLinkFeed(catalog,catalog.next);
  });
  const search=document.getElementById('mg-link-search');
  if(search)search.onsubmit=event=>{
    event.preventDefault();
    catalog.query=String(new FormData(event.currentTarget).get('q')||'').trim();
    mangaPage();
  };
  app.querySelectorAll('.mg-link-cover').forEach(img=>img.addEventListener('error',()=>img.remove(),{once:true}));
}

function mgHistoryEntry(id,progress=null,library=null){
  if(!id.startsWith('other:'))return mgProg()[id];
  const entry=(progress||mgOtherProgress())[id];
  const title=entry?.manga||(library||mgOtherLib()).find(item=>item.id===id);
  if(entry?.last&&title&&mgOtherItemAllowed(title))return {...entry,manga:title};
}
function mgDeleteHistory(id){
  const owner=mgOtherOwner(),privateView=id?id.startsWith('other:'):!!owner&&MG.historyScope==='other';
  if(privateView&&!owner)return;
  const all=privateView?mgOtherProgress(owner):mgProg();
  for(const key of id?[id]:Object.keys(all)){
    if(!all[key])continue;
    delete all[key].last;
    if(!Object.keys(all[key].read||{}).length)delete all[key];
  }
  if(privateView)ls.set(mgOtherDataKey(owner,'progress'),all);
  else mgSaveProg(all);
  mangaPage();
}
function mgActivityGroups(rows){
  const groups=[];
  for(const row of rows){
    if(groups.at(-1)?.key!==row.bucket.k)groups.push({key:row.bucket.k,label:row.bucket.label,rows:[]});
    groups.at(-1).rows.push(row);
  }
  return groups;
}
function mgActivityHistory(){
  const privateView=mgOtherOwner()&&MG.historyScope==='other';
  const progress=privateView?mgOtherProgress():mgProg(),library=privateView?mgOtherLib():null;
  const history=(privateView?Object.keys(progress).map(id=>mgHistoryEntry(id,progress,library)):Object.values(progress))
    .filter(entry=>entry?.manga&&entry?.last).sort((a,b)=>(b.last.at||0)-(a.last.at||0));

  return `<section class="mg-activity-history" aria-labelledby="mg-history-title">
    <div class="mg-activity-head">
      <div><h3 id="mg-history-title">Reading history</h3></div>
      <div class="mg-activity-tools">
        ${mgOtherOwner()?`<div class="mg-worker-options" role="group" aria-label="History source">
          ${[['regular','Manga'],['other','Other']].map(([id,label])=>`<button type="button" class="chip${(MG.historyScope||'regular')===id?' on':''}" data-a="mg-history-scope" data-v="${id}" aria-pressed="${(MG.historyScope||'regular')===id}">${label}</button>`).join('')}
        </div>`:''}
        ${history.length?`<button type="button" class="chip mg-icon-action" data-a="mg-hist-clear" aria-label="Clear history" title="Clear history">${ic('trash')}</button>`:''}
      </div>
    </div>
    ${history.length?mgActivityGroups(history.map(entry=>({...entry,bucket:mgDateBucket(entry.last.at||0)}))).map(group=>`<h4 class="mg-upd-grp">${esc(group.label)}</h4>
      <div class="mg-hist">${group.rows.map(({manga,last})=>`<div class="mg-upd-card"><div class="mg-upd-main">
        <button type="button" class="mg-upd-tap" data-a="mg-open-hist" data-v="${esc(manga.id)}" title="Resume reading">
          <span class="mg-hcov" aria-hidden="true">${mgCoverHTML(manga)}</span>
          <span class="mg-hinfo"><b>${esc(manga.title)}</b><small>${esc([last.chLabel||'Chapter',last.total?`Page ${last.page+1}/${last.total}`:last.from?'From '+last.from:''].filter(Boolean).join(' · '))}</small></span>
        </button>
        <div class="mg-upd-acts">
          <button type="button" class="chip mg-icon-action" data-a="mg-open-hist" data-v="${esc(manga.id)}" title="Resume reading" aria-label="Resume ${esc(manga.title)}">${ic('play')}</button>
          <button type="button" class="chip mg-icon-action" data-a="mg-hist-del" data-v="${esc(manga.id)}" title="Remove from history" aria-label="Remove ${esc(manga.title)} from history">${ic('trash')}</button>
        </div>
      </div></div>`).join('')}</div>`).join(''):`<div class="zone mg-activity-empty"><p class="mut">No reading history yet.</p></div>`}
  </section>`;
}
function mgActivityUpdates(lib){
  const cache=mgUpdCache(),progress=mgProg();
  if(lib.length&&!MG.updBusy&&(!cache.at||Date.now()-cache.at>1800000)){
    setTimeout(()=>{if(mgUpdatesVisible()&&!MG.updBusy&&Date.now()-(mgUpdCache().at||0)>1800000)mgCheckLibUpdates()},30);
  }
  const rows=lib.flatMap((m,i)=>{
    const update=cache.items?.[m.id],chapters=update?.chs||[],latest=chapters[0];
    const read=progress[m.id]?.read||{};
    if(!latest)return [];
    const ts=latest.ts||update.latestAt||0;
    return [{m,i,chapters,latest,read,ts,bucket:mgDateBucket(ts)}];
  }).sort((a,b)=>a.bucket.ord-b.bucket.ord||b.ts-a.ts);
  const groups=mgActivityGroups(rows);
  const status=MG.updBusy?`Checking chapters (${MG.updProg})…`:cache.at?`Last checked ${mgRelTime(cache.at).toLowerCase()}${cache.failures?` · ${cache.failures} unavailable`:''}`:'Ready to check for new chapters';
  const empty=!lib.length?'Add manga to your Library to check for new chapters.':MG.updBusy?'Looking for recent chapters…':'No recent chapters found.';
  return `<section class="mg-activity-updates" aria-labelledby="mg-updates-title">
    <div class="mg-activity-head">
      <div><h3 id="mg-updates-title">Chapter updates</h3>
        ${lib.length?`<p class="mut" id="mg-upd-status" role="status">${esc(status)}</p>`:''}
      </div>
      ${lib.length?`<button type="button" class="chip mg-icon-action" data-a="mg-upd-check" aria-label="Refresh chapter updates" title="Refresh chapter updates" ${MG.updBusy?'disabled':''}>${ic('refresh')}</button>`:''}
    </div>
    ${groups.length?groups.map(group=>`<h4 class="mg-upd-grp">${esc(group.label)}</h4>
      <div class="mg-hist">${group.rows.map(({m,i,chapters,latest,read})=>{
        const expanded=!!MG.updExp?.[m.id],extra=chapters.slice(1);
        return `<div class="mg-upd-card">
          <div class="mg-upd-main">
            <button type="button" class="mg-upd-tap" data-a="mg-open" data-v="lib:${i}">
              <span class="mg-hcov" aria-hidden="true">${mgCoverHTML(m)}</span>
              <span class="mg-hinfo"><b>${esc(m.title)}</b><span class="mg-upd-sub">${read[latest.id]?'':'<i class="mg-dot" aria-label="Unread"></i>'}<span>${esc(latest.title)}</span></span></span>
            </button>
            <div class="mg-upd-acts">
              ${extra.length?`<button type="button" class="mg-upd-exp${expanded?' on':''}" data-a="mg-upd-exp" data-v="${esc(m.id)}" aria-expanded="${expanded}" aria-label="${expanded?'Hide':'Show'} recent chapters for ${esc(m.title)}">${expanded?'▴':`+${extra.length} ▾`}</button>`:''}
              <button type="button" class="chip mg-icon-action" data-a="mg-upd-read" data-m="${esc(m.id)}" data-c="${esc(latest.id)}" aria-label="Read ${esc(latest.title)} of ${esc(m.title)}" title="Read chapter">${ic('play')}</button>
            </div>
          </div>
          ${expanded?`<div class="mg-upd-more">${extra.map(c=>`<div class="mg-upd-subrow">
            <div>${read[c.id]?'':'<i class="mg-dot" aria-label="Unread"></i>'}<span>${esc(c.title)}</span>${c.date?`<small>${esc(c.date)}</small>`:''}</div>
            <button type="button" class="chip mg-icon-action" data-a="mg-upd-read" data-m="${esc(m.id)}" data-c="${esc(c.id)}" aria-label="Read ${esc(c.title)} of ${esc(m.title)}" title="Read chapter">${ic('play')}</button>
          </div>`).join('')}</div>`:''}
        </div>`;
      }).join('')}</div>`).join(''):`<div class="zone mg-activity-empty"><p class="mut">${empty}</p>${lib.length?'':'<button type="button" class="btn" data-a="mg-tab" data-v="browse">Browse sources</button>'}</div>`}
  </section>`;
}
const MEDIA_DIRECTORY={
  anime:{title:'Anime streaming sites',path:'anime'},
  hentai:{title:'Other streaming sites',path:'hentai'},
  reading:{title:'Other reading sites',path:'hentairead'},
  stores:{title:'Official stores'},
};
const mediaDirectoryKey=owner=>'rq-private-media-directory:'+owner;
function readMediaDirectory(owner){
  try{return JSON.parse(localStorage.getItem(mediaDirectoryKey(owner)))||{}}
  catch{return {}}
}
function mediaDirectoryHTML(kind){
  const owner=bonusQuizOwner(),category=MEDIA_DIRECTORY[kind];
  if(!owner||!category)return '';
  const rows=readMediaDirectory(owner)[kind];
  const links=(Array.isArray(rows)?rows:[]).flatMap(row=>{
    const url=awWebUrl(row?.url);
    return url?.protocol==='https:'&&typeof row.name==='string'?[{name:row.name,url,description:typeof row.description==='string'?row.description:''}]:[];
  });
  if(kind==='stores'&&!links.length)return '';
  const cards=`<div class="media-directory-grid">${links.map(({name,url,description})=>`<a href="${esc(url.href)}" target="_blank" rel="noopener noreferrer" class="media-directory-link"><b>${esc(name)} ↗</b><small>${esc(description||url.hostname)}</small></a>`).join('')}</div>`;
  return `<section class="zone media-directory" ${kind==='stores'?'':'data-media-directory'} data-directory-kind="${kind}" aria-labelledby="media-directory-title-${kind}">
    <div class="row media-directory-heading"><h3 id="media-directory-title-${kind}">${category.title}</h3></div>
    ${kind==='stores'?`${cards}<div class="row"><button type="button" class="chip" data-a="mg-open-local">Open a local chapter</button></div>`:`<div class="row">
      <button type="button" class="chip" data-media-choose>Import EverythingMoe workbook</button><input data-media-file type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden>
      <a class="chip" href="https://everythingmoe.com/section/${category.path}" target="_blank" rel="noopener noreferrer">Open EverythingMoe ↗</a>
      ${kind==='reading'?'<button type="button" class="chip" data-a="mg-open-local">Open a local chapter</button>':''}
    </div>
    <p class="mut" data-media-status role="status">${links.length?`${links.length} saved in this browser. Sites open in a new tab.`:'Import your workbook to browse its links here.'}</p>
    ${links.length?`<input type="search" data-media-filter aria-label="Find a site" placeholder="Find a site">
      ${cards}
      <p class="mut" data-media-empty hidden>No sites match.</p>`:''}`}
  </section>`;
}
function bindMediaDirectory(){
  const panel=app.querySelector('[data-media-directory]');
  if(!panel)return;
  const owner=bonusQuizOwner();
  const fileInput=panel.querySelector('[data-media-file]');
  const choose=panel.querySelector('[data-media-choose]');
  choose.onclick=()=>fileInput.click();
  const status=panel.querySelector('[data-media-status]');
  const filter=panel.querySelector('[data-media-filter]');
  if(filter)filter.oninput=()=>{
    const search=filter.value.trim().toLowerCase();
    const links=[...panel.querySelectorAll('.media-directory-link')];
    links.forEach(link=>{link.hidden=!link.textContent.toLowerCase().includes(search)});
    panel.querySelector('[data-media-empty]').hidden=links.some(link=>!link.hidden);
  };
  fileInput.onchange=async()=>{
    const file=fileInput.files?.[0];
    if(!file||!owner)return;
    const view=VIEW;
    choose.disabled=true;status.textContent='Reading your workbook…';
    try{
      if(!JSZIP)JSZIP=(await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm')).default;
      const {readMediaDirectoryWorkbook}=await import('./frontend/js/media-directory-workbook.js');
      const sections=await readMediaDirectoryWorkbook(file,JSZIP);
      if(owner!==bonusQuizOwner())return;
      localStorage.setItem(mediaDirectoryKey(owner),JSON.stringify({...readMediaDirectory(owner),...sections}));
      if(panel.isConnected&&VIEW===view){
        if(view==='manga')mangaPage();else animeWatchPage();
      }
    }catch(error){
      if(panel.isConnected)status.textContent=error?.message||'Could not import this workbook.';
    }finally{fileInput.value='';choose.disabled=false}
  };
}
function mgBrowseTabs(inToolbar=false){
  return `<div class="${inToolbar?'set-tabs aw-tabs':'mg-subtabs'}" role="group" aria-label="Browse manga">
    ${[['sources','Sources'],['search','Search'],['local','Local']].map(([id,label])=>`<button type="button" class="${inToolbar?'chip ':''}${MG.browseTab===id?'on':''}" data-a="mg-btab" data-v="${id}" aria-pressed="${MG.browseTab===id}">${label}</button>`).join('')}
  </div>`;
}
function mgSearchScopes(other){
  if(!mgOtherOwner())return '';
  return `<div class="mg-worker-options mg-search-scopes" role="group" aria-label="Search collection">
    <button type="button" class="chip${other?'':' on'}" data-a="mg-search-scope" data-v="regular" aria-pressed="${!other}">Manga</button>
    <button type="button" class="chip${other?' on':''}" data-a="mg-search-scope" data-v="other" aria-pressed="${other}">Other manga</button>
  </div>`;
}
function mgSearchFormHTML(placeholder,aria='Search manga',compact=false){
  return `<form class="mg-search${compact?' aw-tabs-search':''}" id="mg-search-form">
    <div class="mg-search-wrap"><input type="search" id="mg-q" value="${esc(MG.q)}" placeholder="${esc(placeholder)}" aria-label="${esc(aria)}">${MG.q?'<button type="button" class="mg-search-clr" data-a="mg-q-clr" aria-label="Clear search">✕</button>':''}</div>
    <button type="submit" class="btn" ${MG.busy?'disabled':''}>${MG.busy?'Searching…':'Search'}</button>
  </form>`;
}
function mgBrowseSearchBar(placeholder,aria='Search manga'){
  return `<div class="aw-tabs-bar mg-search-toolbar">${mgBrowseTabs(true)}${mgSearchFormHTML(placeholder,aria,true)}</div>`;
}
function mgBrowseFiltersHTML(){
  const genres=MG_GENRES.map(genre=>[genre,genre]);
  const select=(id,label,all,values,current)=>`<select id="${id}" aria-label="${label}">
    <option value="">${all}</option>${values.map(([id,text])=>`<option value="${esc(id)}"${current===id?' selected':''}>${esc(text)}</option>`).join('')}
    </select>`;
  const partial=MG.genre&&MG.source==='all'&&mgRegularSources().some(source=>source.id==='mangapill');
  return `<div class="mg-browse-filters">${select('mg-manga-genre','Genre','All genres',genres,MG.genre)}
    ${select('mg-manga-type','Type','All types',MG_PUBLICATION_TYPES,MG.publicationType)}
    ${partial?'<small class="mut">MangaPill does not provide genre results.</small>':''}</div>`;
}
function mgSearchSourcesHTML(sources,active,action){
  return `<div class="mg-src-row"><div class="mg-src-seg" role="group" aria-label="Search in">
    ${[{id:'all',name:'All'},...sources].map(({id,name})=>`<button type="button" class="chip${id===active?' on':''}" data-a="${action}" data-v="${esc(id)}" aria-pressed="${id===active}">${esc(name)}</button>`).join('')}
  </div></div>`;
}
function mgSearchSuggestionsHTML(recents,popular=[]){
  if(!recents.length&&!popular.length)return '';
  const terms=(label,list,icon,clear)=>list.length?`<div class="mg-q-head"><span>${label}</span>${clear?'<button type="button" class="mg-q-clear" data-a="mg-rec-clr">Clear</button>':''}</div>
    <div class="mg-q-list">${list.map(term=>`<button type="button" class="mg-q-item" data-a="mg-q-pick" data-v="${esc(term)}"><span aria-hidden="true">${icon}</span>${esc(term)}</button>`).join('')}</div>`:'';
  return `<div class="mg-q-panel">${terms('Recent',recents,'↺',true)}${terms('Popular',popular,'↗',false)}</div>`;
}
function mgOtherSearchHTML(formats){
  const source=MG.otherSearchSource||'all';
  const recents=mgOtherSearchRecents(mgOtherOwner());
  const lookup=mgBrowseSearchBar('Search Other manga…','Search Other manga')+`<section class="card mg-search-layout">${mgSearchScopes(true)}
    ${mgSearchSourcesHTML(formats.map(([id,origin])=>({id,name:mgOtherSourceName(origin)})),source,'mg-other-search-source')}</section>`;
  const failure=MG.otherSearchNotice;
  const notice=`${failure?`<div class="card mg-source-warning" role="status"><span>${esc(failure)}</span>
      <button type="button" class="chip" data-a="mg-retry">Try again</button></div>`:''}
    ${MG.err&&MG.err!==failure?`<p class="mut" role="status">${esc(MG.err)}</p>`:''}`;
  return lookup+mgPrivateLinksHTML()+notice+(MG.results.length?mgBrowseHTML({name:'Other manga'}):
    MG.busy?`<div class="mg-grid">${mgSkelCards(12)}</div>`:
    !MG.q?mgSearchSuggestionsHTML(recents):'');
}
