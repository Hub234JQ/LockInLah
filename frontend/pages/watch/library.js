function awLibraryTabs(action,active,label){
  const current=active==='history'?'history':'library';
  return `<div class="set-tabs" role="tablist" aria-label="${esc(label)}">${[['library','Library'],['history','History']].map(([key,text])=>
    `<button type="button" class="chip${current===key?' on':''}" role="tab" aria-selected="${current===key}" data-a="${action}" data-v="${key}">${text}</button>`).join('')}</div>`;
}
const awWatchHistoryKey=owner=>'rq-browse-watch-history:'+owner;
const awWatchHistoryCloudKey=owner=>awWatchHistoryKey(owner)+':cloud';
let awHistorySync;
function awMergeWatchHistory(...lists){
  const latest=new Map();
  for(const list of lists){
    for(const row of awFavoriteRows(list)){
      if(Number.isFinite(row.at)&&row.at>0&&row.at>(latest.get(row.url)?.at||0))latest.set(row.url,row);
    }
  }
  return [...latest.values()].sort((a,b)=>b.at-a.at||(a.url<b.url?-1:1)).slice(0,100);
}
function awWatchHistory(owner=bonusQuizOwner()){
  return owner?awMergeWatchHistory(ls.get(awWatchHistoryCloudKey(owner),[]),ls.get(awWatchHistoryKey(owner),[])):[];
}
function awRefreshWatchHistory(){
  if(VIEW==='bonus-quiz'&&SWF_TAB==='library'&&AW.smartLibraryTab==='history')awRefreshFavorites();
}
function awStopWatchHistorySync(){
  awHistorySync?.stop?.();
  awHistorySync=null;
}
function awFlushWatchHistory(sync){
  if(awHistorySync!==sync||sync.writing)return;
  const {owner,ref}=sync;
  const key=awWatchHistoryKey(owner);
  const pending=awMergeWatchHistory(ls.get(key,[]));
  if(!pending.length)return;
  sync.writing=true;
  void SY.fs.runTransaction(SY.db,async tx=>{
    const snapshot=await tx.get(ref);
    const previous=awMergeWatchHistory(snapshot.data()?.rows);
    const rows=awMergeWatchHistory(previous,pending);
    if(JSON.stringify(previous)!==JSON.stringify(rows))tx.set(ref,{rows});
    return rows;
  }).then(rows=>{
    if(awHistorySync!==sync)return;
    ls.set(awWatchHistoryCloudKey(owner),awMergeWatchHistory(ls.get(awWatchHistoryCloudKey(owner),[]),rows));
    const sent=new Map(pending.map(row=>[row.url,row.at]));
    ls.set(key,awMergeWatchHistory(ls.get(key,[])).filter(row=>row.at>(sent.get(row.url)||0)));
    sync.failed=false;
  }).catch(()=>{sync.failed=true}).finally(()=>{
    sync.writing=false;
    if(awHistorySync!==sync)return;
    awRefreshWatchHistory();
    if(!sync.failed)awFlushWatchHistory(sync);
  });
}
function awWatchHistorySync(owner){
  if(awHistorySync?.owner===owner){awFlushWatchHistory(awHistorySync);return awHistorySync}
  awStopWatchHistorySync();
  if(!owner||SY.user?.uid!==owner||SY.user.isAnonymous||!SY.db||!SY.fs?.doc||
    !SY.fs.onSnapshot||!SY.fs.runTransaction)return;
  const ref=SY.fs.doc(SY.db,'users',owner,'privateSettings','watchHistory');
  const sync=awHistorySync={owner,ref,loading:true};
  sync.stop=SY.fs.onSnapshot(ref,{includeMetadataChanges:true},snapshot=>{
    if(awHistorySync!==sync||snapshot.metadata?.fromCache||snapshot.metadata?.hasPendingWrites)return;
    const key=awWatchHistoryCloudKey(owner);
    const cached=ls.get(key,[]);
    const rows=awMergeWatchHistory(snapshot.data()?.rows);
    const changed=JSON.stringify(cached)!==JSON.stringify(rows);
    const refresh=changed||sync.loading||sync.failed;
    if(changed)ls.set(key,rows);
    sync.loading=false;
    sync.failed=false;
    if(refresh)awRefreshWatchHistory();
    awFlushWatchHistory(sync);
  },()=>{
    if(awHistorySync!==sync)return;
    sync.loading=false;
    sync.failed=true;
    awRefreshWatchHistory();
  });
  awFlushWatchHistory(sync);
  return sync;
}
window.addEventListener('online',()=>{if(awHistorySync)awFlushWatchHistory(awHistorySync)});
function awRecordWatchHistory(state){
  if(!state.smartWatch||state.historyRecorded||!awLinkPageActive()||awEpisodePlayer!==state)return;
  const item=awBrowseSelection();
  if(!item||!state.owner)return;
  state.historyRecorded=true;
  awStoreWatchHistory(item,state.owner);
}
function awStoreWatchHistory(item,owner){
  const key=awWatchHistoryKey(owner);
  const row={...awFavoriteRecord(item),at:Date.now()};
  ls.set(key,awMergeWatchHistory([row],ls.get(key,[])));
  awWatchHistorySync(owner);
  awRefreshWatchHistory();
}
const awFavoriteKey=owner=>'rq-watch-favorites:'+owner;
const awLibraryOwner=()=>bonusQuizOwner()||SY.user?.uid||'';
const awLibraryFolderCache=owner=>ls.get(awFavoriteKey(owner)+':cloud',{});
let awFavoriteSync;
const awFavoriteImages=new Map();
function awFavoriteRows(rows){
  if(!Array.isArray(rows))return [];
  return rows.filter(row=>{
    if(typeof row?.title!=='string'||typeof row.url!=='string'||!row.url)return false;
    if(awCloudVideoUrl(row.url)===row.url)return true;
    const embed=awOfficialEmbed(awWebUrl(row.url));
    return embed?.src===row.url&&(!!embed.source||row.url.startsWith(AW_HENTAICITY_HOME+'embed/')||row.url.startsWith(AW_EPORNER+'embed/'));
  });
}
function awFavoriteImage(value){
  const frame=awFrameImage(value);
  if(frame)return frame;
  const url=awWebUrl(value);
  return url?.protocol==='https:'&&!url.port&&/^cdn\d+\.images\.hentaicity\.com$/.test(url.hostname)?url.href:awEpornerImage(value);
}
function awFavoriteSource(item){
  const frame=awOfficialEmbed(awWebUrl(item.url))?.source;
  if(frame)return frame;
  if(awCloudVideoUrl(item.url))return 'cloud';
  if(item.url.startsWith(AW_EPORNER))return item.source==='jav'?'jav':'eporner';
  return 'hentaicity';
}
function awFavoriteRecord(item){
  const original=item.page&&awFrameLink(awWebUrl(item.page));
  return {...(original?.src===item.url&&original?{page:original.watch}:{}),url:item.url,source:awFavoriteSource(item),title:item.title.slice(0,160),duration:item.duration||'',
    ...(typeof item.seriesEpisode==='boolean'?{seriesEpisode:item.seriesEpisode}:{}),
    image:awFavoriteImage(item.image),uploaded:item.uploaded||'',folder:typeof item.folder==='string'?item.folder.slice(0,60):''};
}
function awFavorites(owner=bonusQuizOwner()){
  if(!owner)return [];
  const local=awFavoriteRows(ls.get(awFavoriteKey(owner),[]));
  const cloud=ls.get(awFavoriteKey(owner)+':cloud',{});
  const rows=awFavoriteRows(cloud.rows);
  const removed=new Set(Array.isArray(cloud.removed)?cloud.removed:[]);
  const favorites=[...rows,...local.filter(item=>!removed.has(item.url)&&!rows.some(row=>row.url===item.url))];
  const moves=awFavoriteSync?.owner===owner?awFavoriteSync.moves:null;
  return moves?.size?awApplyPendingFolderMoves(favorites,moves):favorites;
}
function awApplyPendingFolderMoves(rows,moves){
  return rows.map(row=>{
    const move=moves.get(row?.url);
    return move?{...row,folder:move.folder}:row;
  });
}
function awStopFavoriteSync(){
  awFavoriteSync?.stop?.();
  awFavoriteSync=null;
}
function awRefreshFavorites(){
  if(VIEW==='anime-watch'){
    const library=document.getElementById('aw-anime-library');
    if(!library)return;
    const active=document.activeElement;
    const search=active?.id==='aw-lib-q';
    const draft=active?.matches('#aw-anime-library [name="folder"]');
    const start=search?active.selectionStart:null,end=search?active.selectionEnd:null;
    animeWatchPage();
    if(search){
      const input=document.getElementById('aw-lib-q');
      input?.focus({preventScroll:true});
      if(start!==null)input?.setSelectionRange(start,end);
    }else if(draft)document.querySelector('#aw-anime-library [name="folder"]')?.focus({preventScroll:true});
    return;
  }
  if(VIEW!=='bonus-quiz')return;
  const library=document.getElementById('aw-favorites');
  if(library){
    if(document.activeElement?.matches(".aw-groups input"))return;
    const focused=document.activeElement?.id==='aw-library-search';
    const start=focused?document.activeElement.selectionStart:null;
    const end=focused?document.activeElement.selectionEnd:null;
    library.outerHTML=awFavoriteLibraryHTML(awFavorites());
    awBindFavoriteLibrary();
    if(focused){
      const input=document.getElementById('aw-library-search');
      input?.focus({preventScroll:true});
      if(start!==null)input?.setSelectionRange(start,end);
    }
    if(AW.smartLibraryTab!=='history')void awFillFavoriteImages();
  }
  const button=app.querySelector('[data-a="aw-favorite"]');
  if(button){
    const saved=awFavorites().some(item=>item.url===AW.videoInput);
    button.textContent=saved?'Remove from Library':'Add to Library';
    button.setAttribute('aria-pressed',String(saved));
  }
  if(awBrowsePageActive()){
    const saved=new Set(awFavorites().map(row=>row.url));
    for(const button of app.querySelectorAll('[data-a="aw-catalog-save"]')){
      const hasVideo=saved.has(button.dataset.v);
      button.disabled=hasVideo||button.dataset.saving==='true';
      button.textContent=hasVideo?'Saved':'Save';
      button.setAttribute('aria-label',(hasVideo?'Saved to Library: ':'Save to Library: ')+button.dataset.awTitle);
    }
  }
}
function awWatchFavoriteSync(owner){
  if(awFavoriteSync?.owner===owner)return awFavoriteSync;
  awStopFavoriteSync();
  if(SY.user?.uid!==owner||SY.user.isAnonymous||!SY.db||!SY.fs?.runTransaction||!SY.fs.onSnapshot)return;
  const ref=SY.fs.doc(SY.db,'users',owner,'privateSettings','watchFavorites');
  const sync=awFavoriteSync={owner,ref,loading:true,moves:new Map(),moveQueue:Promise.resolve()};
  function sameVisibleCache(data){
    const visible=value=>sync.moves.size&&Array.isArray(value.rows)?
      {...value,rows:awApplyPendingFolderMoves(value.rows,sync.moves)}:value;
    return JSON.stringify(visible(data))===JSON.stringify(visible(awLibraryFolderCache(owner)));
  }
  const cache=data=>{
    awAnimeLibraryTree();
    ls.set(awFavoriteKey(owner)+':cloud',data);
    awAnimeLibraryTree();
  };
  sync.update=change=>{
    return SY.fs.runTransaction(SY.db,async tx=>{
      const snapshot=await tx.get(ref);
      const data=snapshot.data()||{};
      const stored=awFavoriteRows(data.rows);
      const removed=new Set(Array.isArray(data.removed)?data.removed:[]);
      const local=awFavoriteRows(ls.get(awFavoriteKey(owner),[]));
      const rows=new Map(stored.map(item=>[item.url,awFavoriteRecord(item)]));
      for(const item of local)if(!removed.has(item.url)&&!rows.has(item.url))rows.set(item.url,awFavoriteRecord(item));
      const deleted=new Set(Array.isArray(data.deletedFolders)?data.deletedFolders:[]);
      const folders=awLibraryFolders(data.folders,[...rows.values()].map(row=>row.folder),deleted);
      const removedFolder=awApplyFolderChange(folders,change);
      if(removedFolder){
        deleted.add(removedFolder.id);
        for(const item of rows.values())if(item.folder===removedFolder.id)item.folder=removedFolder.parent||'';
      }
      if(change?.moveItems){
        if(change.folder&&!folders.has(change.folder))throw new Error('The destination folder is unavailable.');
        for(const url of change.moveItems){
          const item=rows.get(url);
          if(item)rows.set(item.url,{...item,folder:change.folder||''});
        }
      }else if(change?.move){
        const item=rows.get(change.item.url);
        if(!item||(change.folder&&!folders.has(change.folder)))throw new Error('The video or folder is unavailable.');
        rows.set(item.url,{...item,folder:change.folder});
      }else if(change?.remove){rows.delete(change.item.url);removed.add(change.item.url)}
      else if(change?.item&&(!change.addOnly||!rows.has(change.item.url))){
        removed.delete(change.item.url);rows.set(change.item.url,awFavoriteRecord(change.item));
      }
      const list=[...rows.values()];
      const next={rows:change?.item&&!change.remove&&!change.move&&!change.moveItems?
        [rows.get(change.item.url),...list.filter(item=>item.url!==change.item.url)]:list,removed:[...removed],
        folders:[...folders.values()],deletedFolders:[...deleted]};
      if(change||local.length)tx.set(ref,next);
      return next;
    }).then(data=>{
      if(awFavoriteSync!==sync)return;
      const changed=!sameVisibleCache(data);
      const wasLoading=sync.loading||sync.failed;
      cache(data);
      ls.del(awFavoriteKey(owner));
      sync.loading=false;sync.failed=false;
      if(changed||wasLoading)awRefreshFavorites();
    });
  };
  sync.stop=SY.fs.onSnapshot(ref,{includeMetadataChanges:true},snapshot=>{
    if(awFavoriteSync!==sync||snapshot.metadata?.fromCache||snapshot.metadata?.hasPendingWrites)return;
    const data=snapshot.data()||{};
    const changed=!sameVisibleCache(data);
    const wasLoading=sync.loading||sync.failed;
    cache(data);
    sync.loading=false;sync.failed=false;
    if(changed||wasLoading)awRefreshFavorites();
  },()=>{
    if(awFavoriteSync!==sync)return;
    sync.loading=false;sync.failed=true;awRefreshFavorites();
  });
  if(awFavoriteRows(ls.get(awFavoriteKey(owner),[])).length)
    void sync.update().catch(()=>{if(awFavoriteSync===sync){sync.failed=true;sync.loading=false;awRefreshFavorites()}});
  return sync;
}
function awVisibleLibraryRows(favorites,folder=awLibraryTree().get(AW.smartLibraryFolder)?.id||'',scope=null){
  const history=AW.smartLibraryTab==='history';
  const query=(AW.smartLibraryQuery||'').trim().toLowerCase();
  const source=history?awWatchHistory():favorites;
  const provider=AW.smartLibrarySource||'all';
  const rows=source.filter(row=>(provider==='all'||(row.url.startsWith(AW_EPORNER)?'eporner':awFavoriteSource(row))===provider)&&
    (!query||row.title.toLowerCase().includes(query))&&
    (history||(scope?scope.has(row.folder||''):(folder?row.folder===folder:query||!row.folder))));
  if(!history&&AW.smartLibrarySort==='title')rows.sort((a,b)=>a.title.localeCompare(b.title));
  return rows;
}
function awLibraryFolders(entries,legacyNames=[],deleted=new Set()){
  const folders=new Map();
  for(const entry of Array.isArray(entries)?entries:[]){
    const folder=typeof entry==='string'?{id:entry,name:entry,parent:''}:entry;
    if(typeof folder?.id==='string'&&folder.id&&typeof folder.name==='string'&&folder.name&&!deleted.has(folder.id)){
      folders.set(folder.id,{id:folder.id,name:folder.name,parent:typeof folder.parent==='string'?folder.parent:''});
    }
  }
  for(const name of legacyNames){
    if(typeof name==='string'&&name&&!folders.has(name)&&!deleted.has(name))folders.set(name,{id:name,name,parent:''});
  }
  for(const folder of folders.values())if(!folders.has(folder.parent))folder.parent='';
  return folders;
}
function awLibraryTree(){
  const owner=awLibraryOwner(),cache=awLibraryFolderCache(owner);
  const deleted=new Set(Array.isArray(cache.deletedFolders)?cache.deletedFolders:[]);
  return awLibraryFolders(cache.folders,awFavorites(owner).map(row=>row.folder),deleted);
}
function awFolderDescendants(folders,rootId){
  const out=new Set();
  if(!rootId||!folders.has(rootId))return out;
  const stack=[rootId];
  while(stack.length){
    const cur=stack.pop();
    if(out.has(cur))continue;
    out.add(cur);
    for(const f of folders.values())if(f.parent===cur&&!out.has(f.id))stack.push(f.id);
  }
  return out;
}
function awFolderTreeList(folders,excludeSet=new Set()){
  const byParent=new Map();
  for(const f of folders.values()){
    if(excludeSet.has(f.id))continue;
    const p=f.parent&&folders.has(f.parent)&&!excludeSet.has(f.parent)?f.parent:'';
    if(!byParent.has(p))byParent.set(p,[]);
    byParent.get(p).push(f);
  }
  for(const list of byParent.values())list.sort((a,b)=>a.name.localeCompare(b.name));
  const out=[];
  const walk=(parent,depth,trail)=>{
    for(const f of byParent.get(parent)||[]){
      const nextTrail=[...trail,f.name];
      out.push({folder:f,depth,path:nextTrail.join(' › ')});
      walk(f.id,depth+1,nextTrail);
    }
  };
  walk('',0,[]);
  return out;
}
function awApplyFolderChange(folders,change){
  if(change?.newFolder){
    const name=String(change.newFolder.name||'').trim().slice(0,60);
    const parent=String(change.newFolder.parent||'');
    const id=String(change.newFolder.id||'');
    const dup=[...folders.values()].some(f=>f.parent===parent&&f.name.toLowerCase()===name.toLowerCase());
    if(id&&name&&name!==':'&&(!parent||folders.has(parent))&&!dup){
      folders.set(id,{id,name,parent});
    }
  }
  if(change?.renameFolder){
    const folder=folders.get(change.renameFolder.id);
    const name=String(change.renameFolder.name||'').trim().slice(0,60);
    if(folder&&name&&name!==':'){
      const dup=[...folders.values()].some(f=>f.id!==folder.id&&f.parent===folder.parent&&f.name.toLowerCase()===name.toLowerCase());
      if(!dup)folders.set(folder.id,{...folder,name});
    }
  }
  if(change?.moveFolder){
    const folder=folders.get(change.moveFolder.id);
    const parent=String(change.moveFolder.parent||'');
    if(folder&&(!parent||folders.has(parent))&&!awFolderDescendants(folders,folder.id).has(parent)){
      const dup=[...folders.values()].some(f=>f.id!==folder.id&&f.parent===parent&&f.name.toLowerCase()===folder.name.toLowerCase());
      if(!dup)folders.set(folder.id,{...folder,parent});
    }
  }
  const folder=folders.get(change?.deleteFolder);
  if(!folder)return null;
  folders.delete(folder.id);
  for(const child of folders.values())if(child.parent===folder.id)child.parent=folder.parent;
  return {id:folder.id,parent:folder.parent};
}
function awAnimeLibraryTree(){
  const folders=awLibraryFolders(ls.get(AW_LIB_FOLDERS_KEY,[]));
  const missing=Object.values(awLib()).filter(item=>item.folder&&!folders.has(item.folder));
  if(!missing.length)return folders;
  const shared=awLibraryTree();
  const before=folders.size;
  for(const item of missing){
    for(const folder of awLibraryFolderTrail(shared,item.folder)){
      if(!folders.has(folder.id))folders.set(folder.id,folder);
    }
  }
  if(folders.size!==before)ls.set(AW_LIB_FOLDERS_KEY,[...folders.values()]);
  return folders;
}
