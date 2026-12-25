function awLibraryFolderTrail(folders,id){
  const trail=[],visited=new Set();
  while(folders.has(id)&&!visited.has(id)){
    visited.add(id);
    const folder=folders.get(id);
    trail.unshift(folder);
    id=folder.parent;
  }
  return trail;
}
const AW_IC_PLUS='<svg class="svi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const AW_IC_MOVE='<svg class="svi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';
function awLibraryFolderPath(folders,folder,action){
  if(!folder)return '';
  const current=folders.get(folder);
  if(!current)return '';
  const trail=awLibraryFolderTrail(folders,folder);
  return `<nav class="aw-library-path" aria-label="Folder path">
    <button type="button" class="chip" data-a="${action}" data-v="" data-aw-library-drop="">Main library</button>
    ${trail.map(item=>`<span aria-hidden="true">›</span>${item.id===folder?`<b aria-current="page">${esc(item.name)}</b>`:
      `<button type="button" class="chip" data-a="${action}" data-v="${esc(item.id)}" data-aw-library-drop="${esc(item.id)}">${esc(item.name)}</button>`}`).join('')}
    <span class="aw-library-path-acts">
      <button type="button" class="aw-folder-act" data-aw-folder-act="rename" data-aw-fid="${esc(folder)}" title="Edit folder" aria-label="Edit folder">${ic('pencil')}</button>
      <button type="button" class="aw-folder-act" data-aw-folder-act="move" data-aw-fid="${esc(folder)}" title="Move folder" aria-label="Move folder">${AW_IC_MOVE}</button>
    </span>
  </nav>`;
}
function awLibraryFolderTiles(folders,folder,action,countLabel){
  const targets=[...folders.values()].filter(item=>item.id!==folder)
    .sort((a,b)=>Number(b.parent===folder)-Number(a.parent===folder)||a.name.localeCompare(b.name));
  return folders.size?`<div class="aw-library-folders" aria-label="Folders">
    ${targets.map(item=>{
      const child=item.parent===folder;
      const label=child?item.name:awLibraryFolderTrail(folders,item.id).map(ancestor=>ancestor.name).join(' › ');
      const children=[...folders.values()].filter(other=>other.parent===item.id).length;
      const count=countLabel(item.id)+(children?` · ${children} subfolder${children===1?'':'s'}`:'');
      if(!child){
        return `<button type="button" class="chip aw-library-folder aw-library-move-only" data-aw-library-drop="${esc(item.id)}" data-a="${action}" data-v="${esc(item.id)}">
          ${ic('folder')}<span><b>${esc(label)}</b><small class="mut">${esc(count)}</small></span>
        </button>`;
      }
      return `<div class="aw-folder-card" data-aw-library-drop="${esc(item.id)}">
        <button type="button" class="aw-folder-main" data-a="${action}" data-v="${esc(item.id)}" title="${esc(label)}">
          ${ic('folder')}<span><b>${esc(label)}</b><small class="mut">${esc(count)}</small></span>
        </button>
        <div class="aw-folder-acts">
          <button type="button" class="aw-folder-act" data-aw-folder-act="rename" data-aw-fid="${esc(item.id)}" title="Edit ${esc(item.name)}" aria-label="Edit ${esc(item.name)}">${ic('pencil')}</button>
          <button type="button" class="aw-folder-act" data-aw-folder-act="move" data-aw-fid="${esc(item.id)}" title="Move ${esc(item.name)}" aria-label="Move ${esc(item.name)}">${AW_IC_MOVE}</button>
        </div>
      </div>`;
    }).join('')}</div>`:'';
}
const awLibraryDragAttributes=id=>`draggable="true" data-aw-drag-video="${esc(id)}" aria-keyshortcuts="M"`;
function awLibraryToolbarHTML(folder,hasItems,selMode,selCount,totalCount,extra=''){
  if(selMode){
    const allSelected=totalCount>0&&selCount>=totalCount;
    return `<div class="aw-lib-selbar" role="region" aria-label="Selection actions">
      <b>${selCount} selected</b>
      <button type="button" class="chip" data-aw-sel-all>${allSelected?'Clear all':'Select all'}</button>
      <button type="button" class="btn" data-aw-sel-move${selCount?'':' disabled'}>${ic('folder')} Move to folder…</button>
      ${extra}
      <button type="button" class="chip" data-aw-sel-toggle>Done</button>
    </div>`;
  }
  return `<div class="aw-lib-toolbar">
    <button type="button" class="chip" data-aw-folder-new>${AW_IC_PLUS} ${folder?'New subfolder':'New folder'}</button>
    ${hasItems?`<button type="button" class="chip" data-aw-sel-toggle>${ic('check')} Select</button>`:''}
    ${extra}
  </div>`;
}
function awOpenFolderFormModal({mode,folders,currentFolder='',targetFolder=null,onSave,onDelete}){
  closeModal();
  MODAL=document.createElement('div');
  MODAL.className='modal';
  MODAL.setAttribute('role','dialog');
  MODAL.setAttribute('aria-modal','true');
  if(mode==='move'&&targetFolder){
    const exclude=awFolderDescendants(folders,targetFolder.id);
    const list=awFolderTreeList(folders,exclude);
    const curParent=targetFolder.parent||'';
    MODAL.innerHTML=`<div class="card">
      <h3 style="margin-bottom:6px">Move “${esc(targetFolder.name)}”</h3>
      <p class="mut" style="margin:0 0 12px;font-size:13px">Choose where to place this folder.</p>
      <div class="aw-fm-tree">
        <button type="button" class="aw-fm-row${curParent===''?' is-cur':''}" data-fm-dest="">
          ${ic('folder')}<b>Main library (Root)</b>${curParent===''?'<small>Current</small>':''}
        </button>
        ${list.map(({folder:f,depth})=>`<button type="button" class="aw-fm-row${curParent===f.id?' is-cur':''}" data-fm-dest="${esc(f.id)}" style="padding-left:${12+depth*18}px">
          ${ic('folder')}<b>${esc(f.name)}</b>${curParent===f.id?'<small>Current</small>':''}
        </button>`).join('')}
      </div>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn alt" data-m="no">Cancel</button></div>
    </div>`;
    MODAL.addEventListener('click',e=>{
      if(e.target===MODAL||e.target.closest('[data-m="no"]'))return closeModal();
      const row=e.target.closest('[data-fm-dest]');
      if(!row)return;
      const dest=row.dataset.fmDest||'';
      closeModal();
      if(dest!==curParent)onSave({moveFolder:{id:targetFolder.id,parent:dest}});
    });
    document.body.appendChild(MODAL);
    MODAL.querySelector('.aw-fm-row')?.focus();
    return;
  }
  const isRename=mode==='rename'&&targetFolder;
  const defaultParent=isRename?targetFolder.parent:(targetFolder?targetFolder.id:currentFolder||'');
  const tree=awFolderTreeList(folders);
  const title=isRename?'Edit folder':(defaultParent?`New subfolder in “${folders.get(defaultParent)?.name||'Folder'}”`:'New folder');
  MODAL.innerHTML=`<div class="card">
    <h3 style="margin-bottom:12px">${esc(title)}</h3>
    <form data-aw-fm-form>
      <div class="aw-fm-field">
        <label for="aw-fm-name">Folder name</label>
        <input id="aw-fm-name" name="name" maxlength="60" placeholder="e.g. Favorites, Watch later" value="${esc(isRename?targetFolder.name:'')}" required>
      </div>
      ${isRename?'':`<div class="aw-fm-field">
        <label for="aw-fm-parent">Location</label>
        <select id="aw-fm-parent" name="parent">
          <option value=""${defaultParent===''?' selected':''}>Main library (Root)</option>
          ${tree.map(({folder:f,depth})=>`<option value="${esc(f.id)}"${defaultParent===f.id?' selected':''}>${'— '.repeat(depth)}${esc(f.name)}</option>`).join('')}
        </select>
      </div>`}
      <p class="mut" data-aw-fm-err style="margin:0 0 10px;color:var(--bad,#e5534b);font-size:13px" hidden></p>
      <div class="row" style="justify-content:flex-end;gap:8px">
        ${isRename&&onDelete?'<button type="button" class="btn bad" data-aw-fm-del style="margin-inline-end:auto">Delete</button>':''}
        <button type="button" class="btn alt" data-m="no">Cancel</button>
        <button type="submit" class="btn">${isRename?'Save':'Create'}</button>
      </div>
    </form>
  </div>`;
  MODAL.addEventListener('click',e=>{
    if(e.target===MODAL||e.target.closest('[data-m="no"]'))return closeModal();
    if(isRename&&onDelete&&e.target.closest('[data-aw-fm-del]')){closeModal();onDelete()}
  });
  const form=MODAL.querySelector('[data-aw-fm-form]');
  const err=MODAL.querySelector('[data-aw-fm-err]');
  form.onsubmit=e=>{
    e.preventDefault();
    const name=form.elements.name.value.trim().slice(0,60);
    if(!name||name===':'){err.textContent='Please enter a valid folder name.';err.hidden=false;return}
    const parent=isRename?targetFolder.parent:(form.elements.parent?.value||'');
    const dup=[...folders.values()].some(f=>(!isRename||f.id!==targetFolder.id)&&f.parent===parent&&f.name.toLowerCase()===name.toLowerCase());
    if(dup){err.textContent='A folder with that name already exists in this location.';err.hidden=false;return}
    closeModal();
    if(isRename)onSave({renameFolder:{id:targetFolder.id,name}});
    else onSave({newFolder:{id:crypto.randomUUID(),name,parent}});
  };
  document.body.appendChild(MODAL);
  const inp=form.elements.name;
  inp.focus();
  if(isRename)inp.select();
}
function awOpenMoveItemsModal({folders,countLabel,title,currentFolder='',onMove,onCreateAndMove}){
  closeModal();
  MODAL=document.createElement('div');
  MODAL.className='modal';
  MODAL.setAttribute('role','dialog');
  MODAL.setAttribute('aria-modal','true');
  const tree=awFolderTreeList(folders);
  const cur=currentFolder||'';
  MODAL.innerHTML=`<div class="card">
    <h3 style="margin-bottom:6px">${esc(title)}</h3>
    <p class="mut" style="margin:0 0 12px;font-size:13px">Tap a folder or subfolder to move immediately.</p>
    <div class="aw-fm-tree">
      <button type="button" class="aw-fm-row${cur===''?' is-cur':''}" data-fm-dest="">
        ${ic('folder')}<b>Main library</b><small>${cur===''?'Current':''}</small>
      </button>
      ${tree.map(({folder:f,depth})=>{
        const cnt=countLabel?countLabel(f.id):'';
        return `<button type="button" class="aw-fm-row${cur===f.id?' is-cur':''}" data-fm-dest="${esc(f.id)}" style="padding-left:${12+depth*18}px">
          ${ic('folder')}<b>${esc(f.name)}</b><small>${cur===f.id?'Current':esc(cnt)}</small>
        </button>`;
      }).join('')}
    </div>
    <form class="aw-fm-quick" data-aw-fm-quick>
      <input name="name" maxlength="60" placeholder="${cur&&folders.has(cur)?`New subfolder in ${esc(folders.get(cur).name)}…`:'New folder name…'}" aria-label="Create new folder and move here">
      <button type="submit" class="chip">＋ Create &amp; move</button>
    </form>
    <div class="row" style="justify-content:flex-end"><button type="button" class="btn alt" data-m="no">Cancel</button></div>
  </div>`;
  MODAL.addEventListener('click',e=>{
    if(e.target===MODAL||e.target.closest('[data-m="no"]'))return closeModal();
    const row=e.target.closest('[data-fm-dest]');
    if(!row)return;
    const dest=row.dataset.fmDest||'';
    closeModal();
    onMove(dest);
  });
  MODAL.querySelector('[data-aw-fm-quick]').onsubmit=e=>{
    e.preventDefault();
    const name=e.target.elements.name.value.trim().slice(0,60);
    if(!name||name===':')return;
    const parent=cur&&folders.has(cur)?cur:'';
    const existing=[...folders.values()].find(f=>f.parent===parent&&f.name.toLowerCase()===name.toLowerCase());
    closeModal();
    if(existing){onMove(existing.id);return}
    const newId=crypto.randomUUID();
    onCreateAndMove({id:newId,name,parent});
  };
  document.body.appendChild(MODAL);
  MODAL.querySelector('.aw-fm-row')?.focus();
}
function awConfirmDeleteFolder(folder,folders,itemCount,unit,onConfirm){
  const parentName=folder.parent&&folders.has(folder.parent)?`“${esc(folders.get(folder.parent).name)}”`:'Main library';
  const subCount=[...folders.values()].filter(f=>f.parent===folder.id).length;
  const parts=[];
  if(itemCount)parts.push(`${itemCount} ${itemCount===1?unit:unit+(unit==='anime'?'':'s')} will move to ${parentName}`);
  if(subCount)parts.push(`${subCount} subfolder${subCount===1?'':'s'} will move up one level`);
  const body=parts.length?parts.join(', and ')+'.':'This empty folder will be removed.';
  showModal(`Delete “${folder.name}”?`,body,'Delete folder',onConfirm,true);
}
async function awUpdateLibraryFolder(change){
  try{
    const sync=awWatchFavoriteSync(awLibraryOwner());
    if(!sync)throw new Error();
    await sync.update(change);
  }catch{
    const status=document.querySelector('.aw-folder-library [role="status"]');
    if(status)status.textContent='Could not sync this folder change. Try again.';
  }
}
function awMoveFavorite(url,folder){
  return awMoveFavoritesBatch([url],folder);
}
function awMoveFavoritesBatch(urls,folder){
  const sync=awWatchFavoriteSync(awLibraryOwner());
  if(!sync){
    const status=document.getElementById('aw-favorite-status');
    if(status)status.textContent='Could not sync this folder change. Try again.';
    return;
  }
  const favs=awFavorites(sync.owner);
  const toMove=urls.filter(url=>{
    const row=favs.find(item=>item.url===url);
    return row&&(row.folder||'')!==folder;
  });
  if(!toMove.length)return;
  const move={folder};
  for(const url of toMove)sync.moves.set(url,move);
  sync.moveQueue=sync.moveQueue.then(async()=>{
    if(awFavoriteSync!==sync)return;
    try{
      if(toMove.length===1)await sync.update({move:true,item:{url:toMove[0]},folder});
      else await sync.update({moveItems:toMove,folder});
      for(const url of toMove)if(sync.moves.get(url)===move)sync.moves.delete(url);
    }catch{
      if(awFavoriteSync!==sync)return;
      for(const url of toMove)if(sync.moves.get(url)===move)sync.moves.delete(url);
      awRefreshFavorites();
      const status=document.getElementById('aw-favorite-status');
      if(status)status.textContent='Could not save this move. Try again.';
    }
  });
  awRefreshFavorites();
}
function awBindLibraryFolderUI(panel,opts){
  const {folders,current,unit,countItems,countLabel,onFolderChange,onMoveItems,onCreateAndMove,getSelectedSet,toggleSelectMode,toggleSelectAll,refresh}=opts;
  panel.querySelector('[data-aw-folder-new]')?.addEventListener('click',()=>{
    awOpenFolderFormModal({mode:'create',folders,currentFolder:current?.id||'',onSave:onFolderChange});
  });
  for(const btn of panel.querySelectorAll('[data-aw-folder-act]')){
    btn.addEventListener('click',e=>{
      e.stopPropagation();
      const act=btn.dataset.awFolderAct,fid=btn.dataset.awFid,target=folders.get(fid);
      if(!target)return;
      if(act==='rename')awOpenFolderFormModal({mode:'rename',folders,targetFolder:target,onSave:onFolderChange,onDelete:()=>awConfirmDeleteFolder(target,folders,countItems(target.id),unit,()=>onFolderChange({deleteFolder:target.id}))});
      else if(act==='move')awOpenFolderFormModal({mode:'move',folders,targetFolder:target,onSave:onFolderChange});
    });
  }
  for(const btn of panel.querySelectorAll('[data-aw-item-move]')){
    btn.addEventListener('click',e=>{
      e.stopPropagation();
      const id=btn.dataset.awItemMove,itemFolder=btn.dataset.awItemFolder||'';
      const label=btn.dataset.awItemTitle||'item';
      awOpenMoveItemsModal({
        folders,countLabel,title:`Move “${label.slice(0,48)}”`,currentFolder:itemFolder,
        onMove:dest=>onMoveItems([id],dest),
        onCreateAndMove:nf=>onCreateAndMove(nf,[id])
      });
    });
  }
  panel.querySelector('[data-aw-sel-toggle]')?.addEventListener('click',()=>toggleSelectMode());
  panel.querySelector('[data-aw-sel-all]')?.addEventListener('click',()=>toggleSelectAll());
  panel.querySelector('[data-aw-sel-move]')?.addEventListener('click',()=>{
    const ids=[...getSelectedSet()];
    if(!ids.length)return;
    awOpenMoveItemsModal({
      folders,countLabel,title:`Move ${ids.length} selected ${ids.length===1?unit:unit+(unit==='anime'?'':'s')}`,currentFolder:current?.id||'',
      onMove:dest=>{toggleSelectMode(false);onMoveItems(ids,dest)},
      onCreateAndMove:nf=>{toggleSelectMode(false);onCreateAndMove(nf,ids)}
    });
  });
  for(const card of panel.querySelectorAll('[data-aw-sel-id]')){
    card.addEventListener('click',e=>{
      e.preventDefault();
      e.stopPropagation();
      const id=card.dataset.awSelId,set=getSelectedSet();
      if(set.has(id))set.delete(id);else set.add(id);
      refresh();
    });
  }
}
