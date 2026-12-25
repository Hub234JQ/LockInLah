const OBS_IMG_EXT=/\.(png|jpe?g|webp|gif|svg|avif|bmp)$/i;
const OBS_IMG_CACHE=new Map();
function obsImgDocId(name){return 'obs-img-'+obsNoteId(String(name||'').split('/').pop().toLowerCase()).replace(/^obs-n-/,'')}
async function* obsidianImageFiles(dir,prefix=''){
  for await(const [name,entry] of dir.entries()){
    if(name.startsWith('.'))continue;
    const path=prefix?`${prefix}/${name}`:name;
    if(entry.kind==='directory')yield* obsidianImageFiles(entry,path);
    else if(entry.kind==='file'&&OBS_IMG_EXT.test(name))yield [path,()=>entry.getFile()];
  }
}
function obsCompressImageFile(file){
  return new Promise(resolve=>{
    if(!file)return resolve(null);
    if(/\.(svg|gif)$/i.test(file.name)&&file.size<=220000){
      const fr=new FileReader();fr.onload=()=>resolve(String(fr.result||''));fr.onerror=()=>resolve(null);fr.readAsDataURL(file);return;
    }
    const url=URL.createObjectURL(file);
    const img=new Image();
    img.onload=()=>{
      try{
        const maxD=1400;
        let w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
        if(w>maxD||h>maxD){const sc=maxD/Math.max(w,h);w=Math.max(1,Math.round(w*sc));h=Math.max(1,Math.round(h*sc))}
        const cv=document.createElement('canvas');cv.width=w;cv.height=h;
        cv.getContext('2d').drawImage(img,0,0,w,h);
        let out=cv.toDataURL('image/webp',0.82);
        if(!out.startsWith('data:image/webp')||out.length>260000)out=cv.toDataURL('image/jpeg',0.78);
        if(out.length>280000)out=cv.toDataURL('image/jpeg',0.62);
        URL.revokeObjectURL(url);
        resolve(out.length<=320000?out:null);
      }catch{URL.revokeObjectURL(url);resolve(null)}
    };
    img.onerror=()=>{URL.revokeObjectURL(url);resolve(null)};
    img.src=url;
  });
}
function obsExtractImageRefs(texts){
  const refs=new Set();
  for(const t of texts||[]){
    const s=String(t||'');
    for(const m of s.matchAll(/!\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]/g)){
      const fn=m[1].trim().split('/').pop().toLowerCase();
      if(OBS_IMG_EXT.test(fn))refs.add(fn);
    }
    for(const m of s.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)){
      if(!/^https?:\/\//i.test(m[1])){
        try{const fn=decodeURIComponent(m[1]).split('/').pop().toLowerCase();if(OBS_IMG_EXT.test(fn))refs.add(fn)}catch{}
      }
    }
  }
  return refs;
}
async function obsSaveImgCache(state,baseLower,dataUrl){
  if(!baseLower||!dataUrl)return;
  OBS_IMG_CACHE.set(baseLower,dataUrl);
  try{
    const db=await obsidianDB();
    await new Promise(res=>{
      const tx=db.transaction('notes','readwrite');
      tx.objectStore('notes').put({owner:state.owner,path:'__img__/'+baseLower,text:dataUrl,modified:Date.now()});
      tx.oncomplete=res;tx.onerror=res;
    });
  }catch{}
  if(obsCloudReady()){
    try{
      const F=SY.fs;
      await F.setDoc(F.doc(SY.db,'users',SY.user.uid,'kv',obsImgDocId(baseLower)),{v:JSON.stringify({name:baseLower,data:dataUrl}),t:Date.now()});
    }catch{}
  }
}
async function obsSyncImages(state,handle,files,allNoteTexts,notice){
  const refs=obsExtractImageRefs(allNoteTexts);
  if(!refs.size)return;
  const imgEntries=[];
  if(files){
    for(const file of files){
      const p=file.webkitRelativePath?.split('/').slice(1)||[];
      if(p.length&&OBS_IMG_EXT.test(file.name)&&p.every(x=>!x.startsWith('.'))){
        const bl=file.name.toLowerCase();
        if(refs.has(bl))imgEntries.push([bl,()=>file]);
      }
    }
  }else if(handle){
    for await(const [p,read] of obsidianImageFiles(handle)){
      const bl=p.split('/').pop().toLowerCase();
      if(refs.has(bl))imgEntries.push([bl,read]);
    }
  }
  let uploaded=0;
  for(const [bl,read] of imgEntries.slice(0,80)){
    try{
      const existing=OBS_IMG_CACHE.get(bl)||(await obsidianGet('notes',[state.owner,'__img__/'+bl]).catch(()=>null))?.text;
      if(existing){
        OBS_IMG_CACHE.set(bl,existing);
        if(obsCloudReady()){
          const docRef=SY.fs.doc(SY.db,'users',SY.user.uid,'kv',obsImgDocId(bl));
          const snap=await SY.fs.getDoc(docRef).catch(()=>null);
          if(!snap?.exists())await SY.fs.setDoc(docRef,{v:JSON.stringify({name:bl,data:existing}),t:Date.now()}).catch(()=>{});
        }
        continue;
      }
      notice?.update(`Syncing Obsidian images (${++uploaded}/${imgEntries.length})…`);
      const f=await read();
      const dataUrl=await obsCompressImageFile(f);
      if(dataUrl)await obsSaveImgCache(state,bl,dataUrl);
    }catch{}
  }
}
async function obsResolveImage(state,target){
  const bl=String(target||'').trim().split('/').pop().toLowerCase();
  if(!bl)return null;
  if(OBS_IMG_CACHE.has(bl))return OBS_IMG_CACHE.get(bl);
  const local=await obsidianGet('notes',[state.owner,'__img__/'+bl]).catch(()=>null);
  if(local?.text){OBS_IMG_CACHE.set(bl,local.text);return local.text}
  if(obsCloudReady()){
    try{
      const snap=await SY.fs.getDoc(SY.fs.doc(SY.db,'users',SY.user.uid,'kv',obsImgDocId(bl)));
      if(snap.exists()){
        const raw=snap.data()?.v;const parsed=typeof raw==='string'?JSON.parse(raw):raw;
        if(parsed?.data){
          OBS_IMG_CACHE.set(bl,parsed.data);
          try{const db=await obsidianDB();const tx=db.transaction('notes','readwrite');tx.objectStore('notes').put({owner:state.owner,path:'__img__/'+bl,text:parsed.data,modified:Date.now()})}catch{}
          return parsed.data;
        }
      }
    }catch{}
  }
  if(state.folder?.handle){
    try{
      for await(const [p,read] of obsidianImageFiles(state.folder.handle)){
        if(p.split('/').pop().toLowerCase()===bl){
          const dataUrl=await obsCompressImageFile(await read());
          if(dataUrl){await obsSaveImgCache(state,bl,dataUrl);return dataUrl}
          break;
        }
      }
    }catch{}
  }
  return null;
}
function obsHydrateImages(root,state){
  if(!root||!state)return;
  root.querySelectorAll('img[data-obs-img]').forEach(async img=>{
    const tgt=img.dataset.obsImg;
    const src=await obsResolveImage(state,tgt);
    if(src){img.src=src;img.classList.add('loaded')}
    else{
      const pill=document.createElement('span');
      pill.className='obs-img-miss';
      pill.textContent=`🖼️ ${tgt.split('/').pop()} (Tap Sync on laptop to load image)`;
      img.replaceWith(pill);
    }
  });
}
async function obsidianSync(state,{pick=false,files,quiet=false}={}){
  if(state.busy||state.owner!==obsidianOwner())return;
  state.busy=true;state.checked=Date.now();
  const previousMessage=state.message,previousFolder=state.folder;
  const notice=quiet?null:fileNotice('Obsidian notes');
  let synced=false,cancelled=false,flushed=0;
  notice?.update('Syncing Obsidian notes…');
  if(!quiet){state.message='Syncing Obsidian notes…';obsidianDraw(state)}
  try{
    let handle=null,name='',entries;
    if(files){
      const first=files[0]?.webkitRelativePath;
      if(!first)return;
      name=first.split('/')[0];
      entries=files.flatMap(file=>{
        const path=file.webkitRelativePath.split('/').slice(1);
        return path.length&&/\.md$/i.test(file.name)&&path.every(part=>!part.startsWith('.'))?[[path.join('/'),()=>file]]:[];
      });
    }else{
      handle=pick?await window.showDirectoryPicker({mode:'readwrite',id:'obsidian-notes'}):state.folder?.handle;
      if(!handle){
        if(obsCloudReady()){
          const pulled=await obsidianCloudPull(state,{quiet});
          synced=true;
          state.message=pulled.count?`Synced ${pulled.count} note${pulled.count===1?'':'s'} from LockInLah cloud backup.`:'No cloud backup yet — open Obsidian on your laptop and tap 🔄 Sync once to upload your notes for phone access.';
        }else{
          state.message='Sign in with Google to sync your Obsidian notes from cloud backup.';
        }
        return;
      }
      if(!pick&&await handle.queryPermission({mode:'read'})!=='granted'&&
          (quiet||await handle.requestPermission({mode:'readwrite'})!=='granted')){
        state.message='Select Sync now to restore folder access.';
        return;
      }
      name=handle.name;
      /* Push any pending notes created/edited on phone straight into the local Obsidian vault! */
      if(obsCloudReady())await obsidianCloudPull(state,{quiet:true});
      const pendingList=(state.folder?.notes||[]).filter(n=>n.pending);
      if(pendingList.length){
        notice?.update(`Writing ${pendingList.length} note${pendingList.length===1?'':'s'} to Obsidian…`);
        for(const pn of pendingList){
          try{
            const localRec=await obsidianGet('notes',[state.owner,pn.path]);
            const cloudRec=await obsidianCloudGetNote(pn.path);
            const txt=(cloudRec&&(!localRec||(cloudRec.modified||0)>=(localRec.modified||0)))?cloudRec.text:localRec?.text;
            if(typeof txt==='string'){
              await obsidianWriteLocalFile(handle,pn.path,txt);
              flushed++;
            }
          }catch(e){}
        }
      }
      entries=obsidianFiles(handle);
    }
    const prior=new Map((state.folder?.notes||[]).map(note=>[note.path,note]));
    const same=!!(handle&&state.folder?.handle)&&(!pick||await handle.isSameEntry(state.folder.handle));
    const next=new Map(),writes=[];
    let skipped=0;
    for await(const [path,read] of entries){
      const old=prior.get(path);
      try{
        const file=await read();
        const modified=file.lastModified,size=file.size;
        if(!same||old?.modified!==modified||old?.size!==size||old?.pending){
          writes.push({owner:state.owner,path,text:await file.text(),modified,pending:false});
        }
        next.set(path,{path,modified,size,pending:false});
      }catch{
        skipped++;
        if((same||files&&name===state.folder?.name)&&old)next.set(path,old);
      }
    }
    const removed=[...prior.keys()].filter(path=>!next.has(path));
    const folder={owner:state.owner,handle,name,notes:[...next.values()].sort((a,b)=>a.path.localeCompare(b.path)),revision:crypto.randomUUID(),updatedAt:Date.now()};
    let cloudNeeded=false;
    if(obsCloudReady()&&!quiet){
      try{
        const idxSnap=await SY.fs.getDoc(SY.fs.doc(SY.db,'users',SY.user.uid,'kv','obs-index'));
        const idxRaw=idxSnap.exists()?idxSnap.data()?.v:null;
        const idxObj=typeof idxRaw==='string'?JSON.parse(idxRaw):idxRaw;
        if(!idxObj||!Array.isArray(idxObj.notes)||idxObj.notes.length<Math.min(folder.notes.length,800))cloudNeeded=true;
      }catch{}
    }
    if(!same||writes.length||removed.length||flushed||cloudNeeded){
      await obsidianSave(state,folder,writes,removed);
      state.folder=folder;
      if(state.note){
        const updated=writes.find(note=>note.path===state.note.path);
        state.note=updated||(removed.includes(state.note.path)?null:state.note);
      }
      if(obsCloudReady()){
        let pushWrites=writes;
        if(cloudNeeded&&writes.length<folder.notes.length){
          notice?.update(`Uploading ${folder.notes.length} notes to cloud for phone access…`);
          const full=[];
          for(const n of folder.notes.slice(0,800)){
            const rec=writes.find(w=>w.path===n.path)||await obsidianGet('notes',[state.owner,n.path]).catch(()=>null);
            if(rec&&typeof rec.text==='string')full.push(rec);
          }
          pushWrites=full;
        }else{
          notice?.update('Backing up to cloud for phone access…');
        }
        await obsidianCloudPush(state,pushWrites,removed);
      }
    }
    if(handle||files){
      const allTexts=[];
      for(const n of folder.notes.slice(0,400)){
        const rec=writes.find(w=>w.path===n.path)||await obsidianGet('notes',[state.owner,n.path]).catch(()=>null);
        if(rec?.text)allTexts.push(rec.text);
      }
      await obsSyncImages(state,handle,files,allTexts,notice);
    }
    synced=true;
    const parts=[];
    if(flushed)parts.push(`Wrote ${flushed} queued note${flushed===1?'':'s'} to Obsidian`);
    if(skipped)parts.push(`${skipped} note${skipped===1?'':'s'} could not be read`);
    state.message=parts.join(' · ');
  }catch(error){
    if(error?.name==='AbortError'){state.message='';cancelled=true}
    else if(pick&&error?.name==='SecurityError'){
      state.uploadOnly=true;state.message='Select Choose folder to upload a local copy of your notes.';
    }else if(error?.message==='stale'){
      state.folder=await obsidianGet('folders',state.owner).catch(()=>state.folder);
      state.note=null;state.message='The library changed in another tab. Select Sync now to refresh it.';
    }else state.message='Could not read or save the folder. Check folder access and try again.';
  }finally{
    state.busy=false;
    if(cancelled||!synced&&!state.message)notice?.element.remove();
    else notice?.finish(state.message||(state.folder?.notes?.length?`${state.folder.notes.length} note${state.folder.notes.length===1?'':'s'} ready${obsCloudReady()?' & backed up to cloud':''}.`:'No Markdown notes found.'));
    if(!quiet||previousFolder!==state.folder||previousMessage!==state.message)obsidianDraw(state);
  }
}
