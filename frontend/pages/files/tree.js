/* Tree & Deep Index */
async function fxKids(p){
  if(!FX.kids.has(p)){
    try{const all=await FX.src.list(p);FX.kids.set(p,fxSort(all));if(!p){FX.rootErr='';FX.hiddenN=all.length-FX.kids.get(p).length}}
    catch(e){FX.kids.set(p,[]);if(!p)FX.rootErr=String(e?.message||e);FX.msg='Could not read '+(p||FX.name)+': '+(e?.message||e)}
  }
  return FX.kids.get(p);
}
async function fxBuildIndex(){
  if(!FX.src)return;
  const out=[];
  const walk=async(p,depth)=>{
    if(out.length>2500||depth>8)return;
    const kids=await fxKids(p);
    for(const k of kids){
      const path=p?p+'/'+k.name:k.name;
      out.push({path,name:k.name,dir:k.dir,size:k.size||0,cloud:k.cloud||FX.cloudNotes.has(path),pin:k.pin||FX.pins.has(path),pending:!!k.pending,deskOnly:!!k.deskOnly});
      if(k.dir)await walk(path,depth+1);
    }
  };
  await walk('',0);
  FX.allItems=out;
}
function fxClearLocalImgUrls(){for(const u of FX.localImgUrls.values())URL.revokeObjectURL(u);FX.localImgUrls.clear()}

async function fxAutoExpandProject(){
  const rawName=String(PROJ?.name||'').trim();
  if(!rawName||!FX.src)return;
  const key=rawName.toLowerCase();
  if(FX.lastAutoProj===key)return;
  const rx=new RegExp('(^|[^a-z0-9])'+key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([^a-z0-9]|$)','i');
  const rootKids=await fxKids('');
  let match=rootKids.find(k=>k.dir&&k.name.toLowerCase()===key)||rootKids.find(k=>k.dir&&rx.test(k.name));
  let matchPath=match?match.name:'';
  if(!matchPath&&FX.allItems.length){
    const sub=FX.allItems.find(it=>it.dir&&it.name.toLowerCase()===key)||FX.allItems.find(it=>it.dir&&rx.test(it.name));
    if(sub)matchPath=sub.path;
  }
  if(!matchPath)return;
  FX.lastAutoProj=key;
  let acc='';
  for(const seg of matchPath.split('/')){acc=acc?acc+'/'+seg:seg;FX.open.add(acc);await fxKids(acc)}
  FX.scrollToDir=matchPath;
}
async function filesPage(opts={}){
  VIEW='files';RV=null;
  if(opts?.filter)FX.filter=opts.filter;
  if(obsCloudReady())await fxLoadCloudMeta();
  if(!FX.src){
    let h=typeof lfGetHandle==='function'?await lfGetHandle('files-root').catch(()=>null):null;
    if(!h&&typeof obsidianGet==='function'){
      const owner=obsidianOwner();
      if(owner){const obf=await obsidianGet('folders',owner).catch(()=>null);if(obf?.handle)h=obf.handle}
    }
    if(h){
      FX.name=h.name;
      const perm=await h.queryPermission?.({mode:'readwrite'}).catch(()=>null)||await h.queryPermission?.({mode:'read'}).catch(()=>'prompt');
      if(perm==='granted'){FX.src=fxHandleSrc(h);FX.mode='local'}
      else{FX.need=h}
    }
    if(!FX.src&&!FX.need&&obsCloudReady()&&(FX.cloudNotes.size||FX.pins.size||FX.cloudFiles.length)){
      FX.src=fxCloudSrc();FX.mode='cloud';if(!FX.name)FX.name='Cloud Vault';
    }
  }
  if(FX.src){
    await fxKids('');
    await fxAutoExpandProject();
    fxBuildIndex().then(async()=>{await fxAutoExpandProject();if(VIEW==='files')fxRefreshTree();fxAutoSync()});
  }
  fxDraw();
  if(FX.scrollToDir){
    const target=document.querySelector(`.fx-row[data-a="fx-dir"][data-v="${CSS.escape(FX.scrollToDir)}"]`);
    if(target)target.scrollIntoView({block:'nearest',behavior:'smooth'});
    FX.scrollToDir='';
  }
}
function fxAutoSync(){
  if(!obsCloudReady()||!folderSyncOn()||FX.src?.kind!=='handle')return;
  if(VIEW==='files'&&document.visibilityState==='visible'&&!FX.busy&&(Date.now()-(FX.checked||0)>=folderSyncMs()||!FX.sesDone)){
    FX.sesDone=true;fxSyncToCloud({quiet:true});
  }
}

function fxTreeRowHTML(path,name,dir,depth,meta={}){
  const open=dir&&FX.open.has(path);
  const on=FX.sel===path;
  const isCloud=meta.cloud||FX.cloudNotes.has(path),isPin=meta.pin||FX.pins.has(path),isPend=meta.pending||FX.cloudNotes.get(path)?.pending,isDesk=!!meta.deskOnly&&!isCloud&&!isPin;
  const dot=isPend?'<span class="fx-dot pend" title="Pending sync to laptop"></span>':isPin?'<span class="fx-dot pin" title="Pinned for mobile"></span>':isCloud?'<span class="fx-dot cloud" title="Synced to Obsidian cloud"></span>':isDesk?'<span class="fx-dot desk" title="Stored on laptop"></span>':'';
  const canEdit=FX.src?.kind==='handle'||(FX.src?.kind==='cloud'&&!dir&&isCloud);
  const acts=dir
    ?(FX.src?.kind==='handle'?`<div class="fx-iacts"><button type="button" class="fx-ia" data-a="fx-new-in" data-v="${esc(path)}" title="New note/folder here">＋</button><button type="button" class="fx-ia" data-a="fx-ren-dir" data-v="${esc(path)}" title="Rename folder">✎</button><button type="button" class="fx-ia del" data-a="fx-del-dir" data-v="${esc(path)}" title="Delete folder">✕</button></div>`:'')
    :(canEdit?`<div class="fx-iacts"><button type="button" class="fx-ia" data-a="fx-ren-file" data-v="${esc(path)}" title="Rename">✎</button><button type="button" class="fx-ia del" data-a="fx-del-file" data-v="${esc(path)}" title="Delete">✕</button></div>`:'');
  const sub=meta.showSub&&fxParent(path)?`<span class="fx-subp">${esc(fxParent(path))}</span>`:'';
  const dragAttr=FX.src?.kind==='handle'?` draggable="true" data-fx-path="${esc(path)}" data-fx-dir="${dir?'1':'0'}"`:'';
  return `<div class="fx-item${on?' on':''}"${dragAttr}>
    <button type="button" class="fx-row" style="--d:${depth}" data-a="fx-${dir?'dir':'file'}" data-v="${esc(path)}" title="${esc(path)}"${dir?` aria-expanded="${open}"`:''}>
      <span class="fx-car">${dir?(open?'▾':'▸'):''}</span>
      ${fxIcon(name,dir)}
      <span class="fx-nm">${esc(name)}${sub}</span>
      ${dot}
    </button>${acts}</div>`;
}

function fxDirMatchCount(dirPath,flt){
  const pre=dirPath?dirPath+'/':'';
  let n=0;
  for(const it of FX.allItems){
    if(it.dir)continue;
    if(pre&&!it.path.startsWith(pre))continue;
    if(flt==='all'||fxTypeOf(it.name)===flt)n++;
  }
  return n;
}
function fxTreeHTML(p,depth){
  const q=FX.q.trim().toLowerCase(),flt=FX.filter;
  /* Flat search results only when user types a search query */
  if(p===''&&q){
    const matches=FX.allItems.filter(it=>{
      if(it.dir)return flt==='all'&&it.path.toLowerCase().includes(q);
      if(flt!=='all'&&fxTypeOf(it.name)!==flt)return false;
      return it.path.toLowerCase().includes(q);
    }).slice(0,200);
    if(!matches.length)return '<p class="mut" style="padding:10px 8px;font-size:12.5px">No matching files found.</p>';
    return `<div class="fx-sec-lbl"><span>${matches.length}${matches.length>=200?'+':''} match${matches.length===1?'':'es'}</span></div>`+
      matches.map(it=>fxTreeRowHTML(it.path,it.name,it.dir,0,{...it,showSub:true})).join('');
  }
  let pre='';
  if(p===''&&flt==='all'&&FX.stars.size){
    const starItems=[...FX.stars].filter(sp=>FX.allItems.some(it=>it.path===sp)||FX.cloudNotes.has(sp)||FX.pins.has(sp));
    if(starItems.length){
      pre=`<div class="fx-sec-lbl"><span>★ Starred</span><span>${starItems.length}</span></div>`+
        starItems.map(sp=>fxTreeRowHTML(sp,fxBase(sp),false,0,{showSub:true})).join('')+
        `<div class="fx-sec-lbl" style="margin-top:4px"><span>Folders & Files</span></div>`;
    }
  }
  const kids=FX.kids.get(p);if(!kids)return pre;
  const rows=kids.filter(k=>{
    if(flt==='all')return true;
    const path=p?p+'/'+k.name:k.name;
    return k.dir?fxDirMatchCount(path,flt)>0:fxTypeOf(k.name)===flt;
  }).map(k=>{
    const path=p?p+'/'+k.name:k.name,open=FX.open.has(path);
    const cnt=k.dir&&flt!=='all'?fxDirMatchCount(path,flt):0;
    const label=cnt?`${k.name} (${cnt})`:k.name;
    return fxTreeRowHTML(path,label,k.dir,depth,k)+(k.dir&&open?fxTreeHTML(path,depth+1):'');
  }).join('');
  if(p===''&&!rows&&flt!=='all')return '<p class="mut" style="padding:10px 8px;font-size:12.5px">No matching files in this folder.</p>';
  return pre+rows;
}

/* say why the list is empty and what to press */
function fxEmptyHTML(){
  const kids=FX.kids.get(''),name=esc(FX.name||'This folder'),pick=t=>`<button type="button" class="btn alt" data-a="fx-pick">${t}</button>`;
  let h;
  if(!kids)h='<p>Reading the folder…</p>';
  else if(FX.rootErr)h=`<p><b>“${name}” could not be read.</b></p><p class="mut">${esc(FX.rootErr)}</p>${pick('Choose the folder again')}`;
  else if(kids.length)h='<p>Nothing matches your search or filter.</p><p class="mut">Clear the search box or press <b>All</b>.</p>';
  else h=`<p><b>“${name}” has nothing inside.</b></p><p class="mut">${FX.hiddenN?`It only has ${FX.hiddenN} hidden item${FX.hiddenN===1?'':'s'} (names that start with a dot). `:''}Windows shows only folders when you choose one, so it is easy to pick an empty folder by mistake. Choose the folder that holds your files.</p>${FX.src?.kind==='handle'?pick('Choose another folder'):''}`;
  return `<div class="fx-none">${h}</div>`;
}
function fxRefreshTree(){
  const t=document.querySelector('.fx-tree');
  if(t)t.innerHTML=fxTreeHTML('',0)||fxEmptyHTML();
  const n=FX.allItems.length,c=document.querySelector('.fx-count');if(c&&n)c.textContent=`${n} item${n===1?'':'s'}`;
  if(n&&!FX.sel){const home=document.querySelector('.fx-home');if(home)home.outerHTML=fxHomeHTML()}
  fxBindTreeDrag();
}

function fxTabsHTML(){
  if(!FX.tabs.length)return '';
  return `<div class="fx-tabs" role="tablist">
    ${FX.tabs.map(p=>{
      const on=FX.sel===p,dirty=FX.draft?.path===p&&FX.draft?.dirty;
      return `<div class="fx-tab${on?' on':''}" role="tab" aria-selected="${on}" title="${esc(p)}">
        <button type="button" class="fx-tab-btn" data-a="fx-tab" data-v="${esc(p)}">
          ${fxIcon(fxBase(p),false)}
          <span class="fx-tab-nm">${esc(fxBase(p))}</span>
          ${dirty?'<span class="fx-tab-dirty" title="Unsaved changes"></span>':''}
        </button>
        <button type="button" class="fx-tab-x" data-a="fx-tab-close" data-v="${esc(p)}" aria-label="Close tab">✕</button>
      </div>`;
    }).join('')}
    <button type="button" class="fx-tab" data-a="fx-new-note" title="New note" style="padding:0 10px">＋</button>
  </div>`;
}

function fxHomeHTML(){
  const isCloud=FX.src?.kind==='cloud';
  const recents=FX.recent.filter(p=>FX.allItems.some(it=>it.path===p)||FX.cloudNotes.has(p)||FX.pins.has(p)).slice(0,10);
  const total=FX.allItems.length||(FX.cloudNotes.size+FX.pins.size);
  const summary=`${total} item${total===1?'':'s'}${FX.cloudNotes.size?` · ${FX.cloudNotes.size} synced`:''}${FX.pins.size?` · ${FX.pins.size} pinned`:''}`;
  if(recents.length){
    return `<div class="fx-home has-rec">
      <h3>Recent</h3>
      <div class="fx-recents">${recents.map(p=>`<button type="button" class="fx-rrow" data-a="fx-file" data-v="${esc(p)}" title="${esc(p)}">${fxIcon(fxBase(p),false)}<span class="fx-nm">${esc(fxBase(p))}</span><small>${esc((fxParent(p)||'Main folder').replaceAll('/',' › '))}</small></button>`).join('')}</div>
    </div>`;
  }
  return `<div class="fx-home">
    <div class="fx-empty">
      <div class="fx-ic dir" style="width:28px;height:28px">${ic('folder')}</div>
      <b>${isCloud?'Cloud Vault':'Select a file to open'}</b>
      <p>${isCloud?'Read or edit your synced Markdown notes and pinned files from anywhere.':'Pick any note, PDF, slide, doc, spreadsheet, or code file on the left.'}</p>
      <small class="mut">${esc(summary)}</small>
    </div>
  </div>`;
}

function fxDraw(){
  if(VIEW!=='files')return;
  const can=typeof window.showDirectoryPicker==='function';
  const isLocal=FX.src?.kind==='handle',isCloud=FX.src?.kind==='cloud';
  const pill=FX.src?`<span class="fx-src-pill ${isLocal?'rw':isCloud?'cloud':''}">${esc(FX.name||(isCloud?'Cloud':'Folder'))}</span>`:'';
  const total=FX.allItems.length||(FX.cloudNotes.size+FX.pins.size);
  const sub=FX.src?[pill,`<span class="fx-count">${total} item${total===1?'':'s'}</span>`,FX.msg?esc(FX.msg):''].filter(Boolean).join('<i aria-hidden="true">·</i>'):'Your notes and class files in one place';
  const item=(a,icon,label,cls='')=>`<button type="button" role="menuitem" class="${cls}" data-a="${a}">${ic(icon)}${label}</button>`;
  const head=`<div class="fx-head">
    <div class="fx-head-l">
      ${NEW_DESIGN&&!(FX.src&&FX.mobHide&&mobileNav.matches)?`<button type="button" class="backbtn" style="flex:none" data-a="overview" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`:''}
      ${FX.src?`${FX.sideOff?`<button type="button" class="fx-hbtn ico fx-desk-only" data-a="fx-toggle-side" title="Show file list" aria-label="Show file list">${ic('panel')}</button>`:''}
      ${FX.mobHide?`<button type="button" class="fx-hbtn fx-mob-only" data-a="fx-toggle-mob" title="Back to files">${ic('chevl')}<span>Files</span></button>`:''}`:''}
      <span class="btn alt ov-hico fx-hico" aria-hidden="true">${ic('obsidian')}</span>
      <div class="ov-title-col"><h2>Files</h2><p class="mut fx-sub" role="status">${sub}</p></div>
    </div>
    <div class="fx-head-r">
      ${FX.src?`${obsCloudReady()?`<button type="button" class="fx-hbtn" data-a="fx-sync"${FX.busy?' disabled':''} title="Sync Markdown notes, images & mobile folder index">${ic('refresh')}<span class="fx-desk-only">${isLocal?'Sync':'Refresh'}</span></button>`:''}
      ${isLocal?`<details class="xio"><summary class="fx-hbtn pri" title="New note, folder or upload" aria-label="New">${ic('plus')}<span>New</span></summary><div class="pf-menu" role="menu">${item('fx-new-note','file','Note')}${item('fx-new-dir','folder','Folder')}${item('fx-upload','inbox','Upload files')}</div></details>`
      :`<button type="button" class="fx-hbtn pri" data-a="fx-new-note" title="New note">${ic('plus')}<span>New</span></button>`}
      <details class="xio"><summary class="fx-hbtn ico" title="More" aria-label="More file options">⋯</summary><div class="pf-menu" role="menu">${isLocal?item('fx-refresh','refresh','Reload list'):''}${item('fx-col-all','folder','Close all folders')}${can?item('fx-pick','folder',isLocal?'Change folder':'Link folder','fx-desk-only'):''}</div></details>`
      :can&&(!NEW_DESIGN||FX.need)?'<button type="button" class="fx-hbtn fx-desk-only" data-a="fx-pick">Link folder</button>':''}
    </div>
  </div>`;
  if(!FX.src){
    app.innerHTML=head+`<section class="zone" style="text-align:center;padding:30px 18px;display:grid;gap:12px;justify-items:center">
      ${FX.need?`<p style="margin:0">Your folder <b>${esc(FX.name)}</b> is linked. Click below to re-allow access.</p>
        <div class="row" style="gap:8px;justify-content:center"><button type="button" class="btn" data-a="fx-regrant">Open ${esc(FX.name)}</button>${obsCloudReady()?`<button type="button" class="btn alt" data-a="fx-switch-cloud">Open Cloud Vault</button>`:''}</div>`
      :`<p style="margin:0;max-width:440px">Link your Obsidian or semester folder. Then you can read and edit your notes, PDFs, slides and code here.</p>
        <div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap">
          <button type="button" class="btn" data-a="fx-pick">${can?'Link folder':'Open folder'}</button>
          ${obsCloudReady()?`<button type="button" class="btn alt" data-a="fx-switch-cloud">Open Cloud Vault</button>`:''}
        </div>`}
      <input id="fx-in" type="file" webkitdirectory multiple hidden></section>`;
    return;
  }
  const chips=[['all','All'],['md','Notes'],['pdf','PDF'],['docs','Docs'],['media','Media'],['code','Code']];
  app.innerHTML=head+`<div class="fx-wrap${FX.sideOff?' side-off':''}${FX.mobHide?' mob-hide':''}">
    <section class="zone fx-side" id="fx-side">
      <div class="fx-qrow"><div class="fx-qwrap">
        <span class="fx-qic">${ic('search')}</span>
        <input id="fx-q" type="search" placeholder="Search files & notes…" value="${esc(FX.q)}" aria-label="Search files and notes">
        ${FX.q?'<button type="button" class="fx-qclr" id="fx-qclr" aria-label="Clear search">✕</button>':''}
      </div><button type="button" class="fx-sbtn ico fx-desk-only" data-a="fx-toggle-side" title="Hide file list" aria-label="Hide file list">${ic('panel')}</button></div>
      <div class="fx-chips">${chips.map(([k,l])=>`<button type="button" class="fx-chip${FX.filter===k?' on':''}" data-a="fx-flt" data-v="${k}">${l}</button>`).join('')}</div>
      <div class="fx-tree" role="tree">${fxTreeHTML('',0)||fxEmptyHTML()}</div>
    </section>
    <section class="zone fx-main">
      ${fxTabsHTML()}
      <div class="fx-view" id="fx-view" aria-live="polite">${FX.sel?'<p class="mut">Opening…</p>':fxHomeHTML()}</div>
    </section>
  </div>
  <input id="fx-in" type="file" webkitdirectory multiple hidden>
  <input id="fx-up-in" type="file" multiple hidden>`;
  const qi=document.getElementById('fx-q');
  if(qi)qi.addEventListener('input',()=>{FX.q=qi.value;fxRefreshTree()});
  document.getElementById('fx-qclr')?.addEventListener('click',()=>{FX.q='';if(qi)qi.value='';fxRefreshTree()});
  fxBindTreeDrag();
  if(FX.sel)fxShow(FX.sel,false);
}

