/* ---------- Files: Obsidian-grade unified File Explorer, Editor & Mobile Cloud Bridge ---------- */
const FX_RECENT_KEY='amlq-fx-recent',FX_STARS_KEY='amlq-fx-stars',FX_TABS_KEY='amlq-fx-tabs';
const FX_PIN_MAX_BYTES=700*1024,FX_PIN_MAX_COUNT=20;
const FX={
  src:null,mode:'',name:'',kids:new Map(),allItems:[],open:new Set(['']),
  sel:'',tabs:(a=>Array.isArray(a)?a.slice(0,12):[])(ls.get(FX_TABS_KEY,[])),
  recent:(a=>Array.isArray(a)?a.slice(0,12):[])(ls.get(FX_RECENT_KEY,[])),
  stars:new Set((a=>Array.isArray(a)?a:[])(ls.get(FX_STARS_KEY,[]))),
  filter:'all',q:'',msg:'',need:false,url:null,busy:false,
  sideOff:false,mobHide:false,editMode:'view',draft:null,
  pins:new Map(),cloudNotes:new Map(),cloudFiles:[],cloudSynced:0,
  dragPath:'',dragDir:false,xlsxSheet:0,lastFile:null,localImgUrls:new Map(),
  hist:new Map(),find:{open:false,q:'',idx:0,marks:[]}
};
const FX_CODE=/\.(py|js|mjs|cjs|ts|tsx|jsx|java|c|h|cpp|hpp|cs|go|rs|rb|php|kt|swift|sql|r|m|sh|bat|ps1|yml|yaml|toml|ini|cfg|env|json|xml|css|scss|txt|log|csv|tsv|gitignore|dockerfile|ipynb|md|markdown|html|htm)$/i;
const FX_EDITABLE=/\.(md|markdown|txt|log|csv|tsv|json|xml|yml|yaml|toml|ini|cfg|env|py|js|mjs|cjs|ts|tsx|jsx|java|c|h|cpp|hpp|cs|go|rs|rb|php|kt|swift|sql|r|m|sh|bat|ps1|css|scss|html|htm|gitignore)$/i;
const FX_IMG=/\.(png|jpe?g|gif|webp|svg|bmp|ico|avif)$/i,FX_VID=/\.(mp4|webm|mov|m4v|ogv)$/i,FX_AUD=/\.(mp3|wav|ogg|m4a|flac|aac|opus)$/i;
const FX_DOCS=/\.(pptx?|docx?|xlsx?|rtf|odt|ods|key)$/i;
const fxIsMd=n=>/\.(md|markdown)$/i.test(String(n||''));
const fxIsEditable=n=>FX_EDITABLE.test(String(n||''));
const fxTypeOf=n=>fxIsMd(n)?'md':/\.pdf$/i.test(n)?'pdf':FX_DOCS.test(n)?'docs':(FX_IMG.test(n)||FX_VID.test(n)||FX_AUD.test(n))?'media':FX_CODE.test(n)?'code':'other';
const fxIcon=(n,dir)=>{
  if(dir)return `<span class="fx-ic dir" aria-hidden="true">${ic('folder')}</span>`;
  if(fxIsMd(n))return `<span class="fx-ic md" aria-hidden="true">${ic('note')}</span>`;
  if(/\.pdf$/i.test(n))return `<span class="fx-ic pdf" aria-hidden="true">${ic('file')}</span>`;
  if(/\.(xlsx?|csv|ods)$/i.test(n))return `<span class="fx-ic xls" aria-hidden="true">${ic('file')}</span>`;
  if(/\.(pptx?|docx?|rtf|odt|key)$/i.test(n))return `<span class="fx-ic doc" aria-hidden="true">${ic('file')}</span>`;
  if(FX_IMG.test(n)||FX_VID.test(n)||FX_AUD.test(n))return `<span class="fx-ic med" aria-hidden="true">${ic(FX_IMG.test(n)?'image':FX_AUD.test(n)?'music':'film')}</span>`;
  if(FX_CODE.test(n))return `<span class="fx-ic code" aria-hidden="true">${ic('code')}</span>`;
  return `<span class="fx-ic" aria-hidden="true">${ic('file')}</span>`;
};
const fxFmtBytes=b=>b>=1048576?(b/1048576).toFixed(1)+' MB':b>=1024?Math.max(1,Math.round(b/1024))+' KB':(b||0)+' B';
const fxParent=p=>{const i=String(p||'').lastIndexOf('/');return i<0?'':p.slice(0,i)};
const fxBase=p=>String(p||'').split('/').pop()||'';
const fxCleanSeg=s=>String(s||'').trim().replace(/[\\:*?"<>|]/g,'').replace(/^\/+|\/+$/g,'');
const fxSavePrefs=()=>{ls.set(FX_TABS_KEY,FX.tabs.slice(0,12));ls.set(FX_RECENT_KEY,FX.recent.slice(0,12));ls.set(FX_STARS_KEY,[...FX.stars].slice(0,60))};
const fxPinId=p=>'fx-pin-'+obsNoteId(String(p||'')).replace(/^obs-note-/,'');
const fxSort=a=>a.filter(x=>!x.name.startsWith('.')).sort((x,y)=>(y.dir-x.dir)||x.name.localeCompare(y.name,undefined,{numeric:true,sensitivity:'base'}));

/* Read/Write Local Folder Source */
function fxHandleSrc(root){
  const dirOf=async(p,create=false)=>{let d=root;for(const part of String(p||'').split('/').filter(Boolean))d=await d.getDirectoryHandle(part,{create});return d};
  const copyDirRec=async(srcDir,dstDir)=>{
    for await(const [name,h] of srcDir.entries()){
      if(h.kind==='directory'){const nd=await dstDir.getDirectoryHandle(name,{create:true});await copyDirRec(h,nd)}
      else{const f=await h.getFile(),nf=await dstDir.getFileHandle(name,{create:true}),w=await nf.createWritable();await w.write(f);await w.close()}
    }
  };
  return {kind:'handle',root,
    async ensureWrite(){
      let perm=await root.queryPermission?.({mode:'readwrite'}).catch(()=>'prompt');
      if(perm!=='granted')perm=await root.requestPermission?.({mode:'readwrite'}).catch(()=>'denied');
      return perm==='granted';
    },
    async list(p){
      const d=await dirOf(p),out=[];
      for await(const [name,h] of d.entries())out.push({name,dir:h.kind==='directory',size:0,h});
      /* sizes are read together: one by one made big folders look empty for a long time */
      await Promise.all(out.map(async x=>{if(!x.dir)try{x.size=(await x.h.getFile()).size}catch{}delete x.h}));
      return out;
    },
    async file(p){const d=await dirOf(fxParent(p));return (await d.getFileHandle(fxBase(p))).getFile()},
    async write(p,content){
      if(!await this.ensureWrite())throw new Error('Write permission denied.');
      const d=await dirOf(fxParent(p),true);
      const fh=await d.getFileHandle(fxBase(p),{create:true});
      const w=await fh.createWritable();await w.write(content);await w.close();
      return fh.getFile();
    },
    async mkdir(p){if(!await this.ensureWrite())throw new Error('Write permission denied.');return dirOf(p,true)},
    async remove(p,isDir){
      if(!await this.ensureWrite())throw new Error('Write permission denied.');
      const d=await dirOf(fxParent(p));
      await d.removeEntry(fxBase(p),{recursive:!!isDir});
    },
    async rename(oldPath,newPath,isDir){
      if(oldPath===newPath)return;
      if(!await this.ensureWrite())throw new Error('Write permission denied.');
      const oldDir=await dirOf(fxParent(oldPath)),newDir=await dirOf(fxParent(newPath),true);
      const oldName=fxBase(oldPath),newName=fxBase(newPath);
      if(!isDir){
        const fh=await oldDir.getFileHandle(oldName);
        if(typeof fh.move==='function'){try{await fh.move(newDir,newName);return}catch{}}
        const f=await fh.getFile();
        const nfh=await newDir.getFileHandle(newName,{create:true});
        const w=await nfh.createWritable();await w.write(f);await w.close();
        await oldDir.removeEntry(oldName);
      }else{
        const dh=await oldDir.getDirectoryHandle(oldName);
        if(typeof dh.move==='function'){try{await dh.move(newDir,newName);return}catch{}}
        const ndh=await newDir.getDirectoryHandle(newName,{create:true});
        await copyDirRec(dh,ndh);
        await oldDir.removeEntry(oldName,{recursive:true});
      }
    }
  };
}

/* One-time folder upload fallback */
function fxFilesSrc(files){
  const map=new Map();for(const f of files){const parts=(f.webkitRelativePath||f.name).split('/');parts.shift();map.set(parts.join('/'),f)}
  return {kind:'files',
    async list(p){const pre=p?p+'/':'',seen=new Map();for(const [k,f] of map.entries()){if(!k.startsWith(pre))continue;const rest=k.slice(pre.length),i=rest.indexOf('/');const name=i<0?rest:rest.slice(0,i);if(name&&!seen.has(name))seen.set(name,{name,dir:i>=0,size:i<0?f.size:0})}return [...seen.values()]},
    async file(p){return map.get(p)}};
}

/* Unified Cloud & Mobile Source (Obsidian .md notes + Pinned mobile files + Desktop file index) */
function fxCloudSrc(){
  const buildMap=()=>{
    const entries=new Map();
    for(const item of FX.cloudFiles||[]){
      if(!item?.p)continue;
      entries.set(item.p,{path:item.p,dir:!!item.d,size:item.s||0,deskOnly:!item.d});
    }
    for(const [p,n] of FX.cloudNotes.entries()){
      entries.set(p,{path:p,dir:false,size:n.size||0,cloud:true,pending:!!n.pending,deskOnly:false});
    }
    for(const [p,pin] of FX.pins.entries()){
      entries.set(p,{path:p,dir:false,size:pin.size||0,pin:true,deskOnly:false});
    }
    return entries;
  };
  return {kind:'cloud',
    async list(p){
      const entries=buildMap(),pre=p?p+'/':'',seen=new Map();
      for(const [k,meta] of entries.entries()){
        if(!k.startsWith(pre))continue;
        const rest=k.slice(pre.length);if(!rest)continue;
        const i=rest.indexOf('/');
        if(i>=0){
          const nm=rest.slice(0,i);
          if(nm&&!seen.has(nm))seen.set(nm,{name:nm,dir:true,size:0});
        }else{
          seen.set(rest,{name:rest,dir:!!meta.dir,size:meta.size||0,cloud:!!meta.cloud,pin:!!meta.pin,pending:!!meta.pending,deskOnly:!!meta.deskOnly});
        }
      }
      return [...seen.values()];
    },
    async file(p){
      if(FX.cloudNotes.has(p)||fxIsMd(p)){
        const cn=await obsidianCloudGetNote(p);
        if(cn&&typeof cn.text==='string')return new File([cn.text],fxBase(p),{type:'text/markdown',lastModified:cn.modified||Date.now()});
      }
      if(FX.pins.has(p)&&obsCloudReady()){
        const snap=await SY.fs.getDoc(SY.fs.doc(SY.db,'users',SY.user.uid,'kv',fxPinId(p)));
        if(snap.exists()){
          const raw=snap.data()?.v,obj=typeof raw==='string'?JSON.parse(raw):raw;
          if(obj?.b64){
            const bin=atob(obj.b64),u8=new Uint8Array(bin.length);
            for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
            return new File([u8],obj.name||fxBase(p),{type:obj.type||'application/octet-stream',lastModified:obj.updatedAt||Date.now()});
          }
        }
      }
      const err=new Error('desktop-only');err.code='desktop-only';throw err;
    },
    async write(p,content){
      if(!obsCloudReady())throw new Error('Sign in to save notes to cloud.');
      const text=typeof content==='string'?content:await content.text();
      if(text.length>250000)throw new Error('Note exceeds 250 KB cloud limit.');
      const now=Date.now(),size=new Blob([text]).size;
      const rec={path:p,text,modified:now,size,pending:true};
      FX.cloudNotes.set(p,{path:p,modified:now,size,pending:true});
      await fxPushObsidianDelta([rec],[]);
      return new File([text],fxBase(p),{type:'text/markdown',lastModified:now});
    },
    async remove(p,isDir){
      if(!obsCloudReady())throw new Error('Sign in to delete cloud notes.');
      const removed=[];
      if(isDir){
        const pre=p+'/';
        for(const k of [...FX.cloudNotes.keys()])if(k.startsWith(pre)){FX.cloudNotes.delete(k);removed.push(k)}
      }else{
        if(FX.cloudNotes.has(p)){FX.cloudNotes.delete(p);removed.push(p)}
        if(FX.pins.has(p))await fxUnpinFile(p);
      }
      if(removed.length)await fxPushObsidianDelta([],removed);
    },
    async rename(oldPath,newPath,isDir){
      if(isDir||!obsCloudReady())throw new Error('Renaming folders is available on desktop.');
      const cn=await obsidianCloudGetNote(oldPath);
      if(!cn||typeof cn.text!=='string')throw new Error('Only synced notes can be renamed on mobile.');
      const now=Date.now(),size=new Blob([cn.text]).size;
      FX.cloudNotes.delete(oldPath);
      FX.cloudNotes.set(newPath,{path:newPath,modified:now,size,pending:true});
      await fxPushObsidianDelta([{path:newPath,text:cn.text,modified:now,size,pending:true}],[oldPath]);
    }
  };
}

/* Cloud Helpers (shared with Obsidian Vault) */
async function fxLoadCloudMeta(){
  if(!obsCloudReady())return;
  const F=SY.fs,uid=SY.user.uid;
  const readKv=async id=>{try{const s=await F.getDoc(F.doc(SY.db,'users',uid,'kv',id));if(!s.exists())return null;const v=s.data()?.v;return typeof v==='string'?JSON.parse(v):v}catch{return null}};
  const [obsIdx,pinIdx,fileIdx]=await Promise.all([readKv('obs-index'),readKv('fx-pin-index'),readKv('fx-cloud-index')]);
  FX.cloudNotes.clear();
  if(obsIdx?.notes)for(const n of obsIdx.notes)if(n?.path)FX.cloudNotes.set(n.path,n);
  if(obsIdx?.updatedAt)FX.cloudSynced=obsIdx.updatedAt;
  FX.pins.clear();
  if(Array.isArray(pinIdx?.items))for(const it of pinIdx.items)if(it?.path)FX.pins.set(it.path,it);
  FX.cloudFiles=Array.isArray(fileIdx?.items)?fileIdx.items:[];
  if(!FX.name&&fileIdx?.name)FX.name=fileIdx.name;
  else if(!FX.name&&obsIdx?.name)FX.name=obsIdx.name;
}
async function fxPushObsidianDelta(writes,removed){
  if(!obsCloudReady())return;
  const F=SY.fs,uid=SY.user.uid,ref=id=>F.doc(SY.db,'users',uid,'kv',id);
  const ops=[];
  for(const w of writes||[]){
    if(typeof w.text!=='string'||w.text.length>250000)continue;
    ops.push({t:'set',id:obsNoteId(w.path),v:{path:w.path,text:w.text,modified:w.modified||Date.now(),pending:!!w.pending}});
  }
  for(const p of removed||[])ops.push({t:'del',id:obsNoteId(p)});
  const metaNotes=[...FX.cloudNotes.values()].slice(0,800).map(n=>({path:n.path,modified:n.modified||0,size:n.size||0,...(n.pending?{pending:true}:{})})).sort((a,b)=>a.path.localeCompare(b.path));
  ops.push({t:'set',id:'obs-index',v:{name:FX.name||'Obsidian Vault',updatedAt:Date.now(),notes:metaNotes}});
  for(let i=0;i<ops.length;i+=350){
    const batch=F.writeBatch(SY.db);
    for(const op of ops.slice(i,i+350)){
      if(op.t==='del')batch.delete(ref(op.id));
      else batch.set(ref(op.id),{v:JSON.stringify(op.v),t:Date.now()});
    }
    await batch.commit();
  }
  FX.cloudSynced=Date.now();
}
async function fxSaveCloudFileIndex(){
  if(!obsCloudReady()||FX.src?.kind!=='handle')return;
  try{
    const items=FX.allItems.slice(0,1500).map(it=>({p:it.path,d:it.dir?1:0,s:it.size||0}));
    await SY.fs.setDoc(SY.fs.doc(SY.db,'users',SY.user.uid,'kv','fx-cloud-index'),{v:JSON.stringify({name:FX.name,updatedAt:Date.now(),items}),t:Date.now()});
  }catch{}
}
async function fxPinFile(path){
  if(!obsCloudReady()){FX.msg='Sign in to pin files for mobile.';fxDraw();return}
  if(FX.src?.kind!=='handle'){FX.msg='Pin files from your computer so you can open them on mobile.';fxDraw();return}
  if(FX.pins.size>=FX_PIN_MAX_COUNT&&!FX.pins.has(path)){FX.msg=`Max ${FX_PIN_MAX_COUNT} pinned files reached. Unpin one first.`;fxDraw();return}
  try{
    const f=await FX.src.file(path);
    if(f.size>FX_PIN_MAX_BYTES){FX.msg=`"${fxBase(path)}" is ${fxFmtBytes(f.size)} (max ${fxFmtBytes(FX_PIN_MAX_BYTES)} for mobile pin).`;fxDraw();return}
    const buf=new Uint8Array(await f.arrayBuffer());
    let bin='';const chunk=0x8000;
    for(let i=0;i<buf.length;i+=chunk)bin+=String.fromCharCode.apply(null,buf.subarray(i,i+chunk));
    const b64=btoa(bin),now=Date.now();
    const F=SY.fs,uid=SY.user.uid;
    await F.setDoc(F.doc(SY.db,'users',uid,'kv',fxPinId(path)),{v:JSON.stringify({path,name:fxBase(path),type:f.type||'',size:f.size,updatedAt:now,b64}),t:now});
    FX.pins.set(path,{path,name:fxBase(path),type:f.type||'',size:f.size,updatedAt:now});
    await F.setDoc(F.doc(SY.db,'users',uid,'kv','fx-pin-index'),{v:JSON.stringify({updatedAt:now,items:[...FX.pins.values()]}),t:now});
    FX.msg=`Pinned "${fxBase(path)}" for mobile access.`;
    fxDraw();
  }catch(e){FX.msg='Could not pin file: '+(e?.message||e);fxDraw()}
}
async function fxUnpinFile(path){
  if(!obsCloudReady())return;
  try{
    const F=SY.fs,uid=SY.user.uid;
    await F.deleteDoc(F.doc(SY.db,'users',uid,'kv',fxPinId(path))).catch(()=>{});
    FX.pins.delete(path);
    await F.setDoc(F.doc(SY.db,'users',uid,'kv','fx-pin-index'),{v:JSON.stringify({updatedAt:Date.now(),items:[...FX.pins.values()]}),t:Date.now()});
    FX.msg=`Unpinned "${fxBase(path)}" from mobile.`;
    if(VIEW==='files')fxDraw();
  }catch{}
}
async function fxSyncToCloud({quiet=false}={}){
  if(!obsCloudReady()){if(!quiet){FX.msg='Sign in with Google to sync notes & mobile index.';fxDraw()}return}
  if(FX.src?.kind!=='handle'){await fxLoadCloudMeta();FX.kids.clear();await fxBuildIndex();fxDraw();return}
  if(FX.busy)return;
  FX.busy=true;if(!quiet){FX.msg='Syncing notes & folder index to cloud…';fxDraw()}
  try{
    await fxLoadCloudMeta();
    let pulled=0,pushed=0;
    /* 1. Pull pending mobile edits back to local disk */
    const canWrite=await FX.src.ensureWrite().catch(()=>false);
    if(canWrite){
      for(const [p,meta] of FX.cloudNotes.entries()){
        if(!meta.pending)continue;
        const cn=await obsidianCloudGetNote(p);
        if(cn&&typeof cn.text==='string'){
          try{
            const f=await FX.src.write(p,cn.text);
            FX.cloudNotes.set(p,{path:p,modified:f.lastModified,size:f.size,pending:false});
            await fxPushObsidianDelta([{path:p,text:cn.text,modified:f.lastModified,size:f.size,pending:false}],[]);
            pulled++;
          }catch{}
        }
      }
    }
    /* 2. Walk local folder & push new/updated .md notes + embedded images + save lightweight file index */
    await fxBuildIndex();
    const writes=[],allMdTexts=[];
    for(const it of FX.allItems){
      if(it.dir||!fxIsMd(it.name)||it.size>250000)continue;
      const prev=FX.cloudNotes.get(it.path);
      try{
        const f=await FX.src.file(it.path);
        const text=await f.text();
        allMdTexts.push(text);
        if(!prev||f.lastModified>(prev.modified||0)+1500||prev.size!==f.size){
          if(text.length<=250000){
            writes.push({path:it.path,text,modified:f.lastModified,size:f.size,pending:false});
            FX.cloudNotes.set(it.path,{path:it.path,modified:f.lastModified,size:f.size,pending:false});
            pushed++;
          }
        }
      }catch{}
    }
    if(writes.length)await fxPushObsidianDelta(writes,[]);
    if(allMdTexts.length&&typeof obsSyncImages==='function'){
      const owner=obsidianOwner();
      if(owner)await obsSyncImages({owner},FX.src.root,null,allMdTexts,null).catch(()=>{});
    }
    await fxSaveCloudFileIndex();
    FX.checked=Date.now();
    FX.msg=pushed||pulled?`Synced (${pushed} up${pulled?`, ${pulled} down`:''})`:`Up to date`;
  }catch(e){if(!quiet)FX.msg='Sync failed: '+(e?.message||e)}
  finally{FX.busy=false;if(VIEW==='files')fxDraw()}
}

