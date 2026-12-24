/* Linked Markdown files and their browser copies are scoped to the current account. */
let obsidianState,obsidianDatabase;
const OBS_DEF_PATH='%USERPROFILE%\\OneDrive\\Desktop\\My Work\\#Poly - New Laptop\\Obsidian Note Taker (NYP Edition)';
const obsidianOwner=()=>SY.user&&!SY.user.isAnonymous?'user:'+SY.user.uid:!GATE?'local':null;
const obsCloudReady=()=>!!(SY.user&&!SY.user.isAnonymous&&SY.fs&&SY.db);
function obsNoteId(path){
  let h1=2166136261,h2=0x9e3779b9;
  const s=String(path||'');
  for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h1=Math.imul(h1^c,16777619);h2=Math.imul(h2^c,2246822519)}
  return 'obsn-'+(h1>>>0).toString(36)+'_'+(h2>>>0).toString(36);
}
function obsCleanPath(folder,name){
  const dir=String(folder||'').replace(/\\/g,'/').replace(/^\/+|\/+$/g,'').replace(/\.\.+/g,'').trim();
  let fn=String(name||'').replace(/[<>:"|?*\\]/g,'').replace(/^\/+|\/+$/g,'').trim();
  if(!fn)return '';
  if(!/\.md$/i.test(fn))fn+='.md';
  return dir?dir+'/'+fn:fn;
}
function obsTemplateText(kind,title){
  const today=new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'short',year:'numeric'});
  const t=title||'Untitled Note';
  if(kind==='reminder')return `# ${t}\n\n> Created: ${today}\n\n## Reminders\n- [ ] \n- [ ] \n\n## Deadlines & Notes\n- \n`;
  if(kind==='guide')return `# ${t}\n\n> Updated: ${today}\n\n## Key Concepts\n- \n\n## Step-by-Step Guide\n1. \n2. \n\n## Quick Self-Check\n- [ ] Can explain the main idea without notes\n- [ ] Practised sample questions\n`;
  if(kind==='instruction')return `# ${t}\n\n> Created: ${today}\n\n## Goal\n\n\n## Instructions\n1. \n2. \n3. \n\n## Notes / Pitfalls\n- \n`;
  return `# ${t}\n\n`;
}
function obsidianDB(){
  if(!obsidianDatabase)obsidianDatabase=new Promise((resolve,reject)=>{
    const request=indexedDB.open('revision-quiz-obsidian',1);
    request.onupgradeneeded=()=>{
      request.result.createObjectStore('folders',{keyPath:'owner'});
      request.result.createObjectStore('notes',{keyPath:['owner','path']});
    };
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  }).catch(error=>{obsidianDatabase=null;throw error});
  return obsidianDatabase;
}
async function obsidianGet(store,key){
  const db=await obsidianDB();
  return new Promise((resolve,reject)=>{
    const request=db.transaction(store).objectStore(store).get(key);
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
async function obsidianSave(state,folder,writes,removed){
  const db=await obsidianDB();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(['folders','notes'],'readwrite'),folders=tx.objectStore('folders'),notes=tx.objectStore('notes');
    const current=folders.get(state.owner);
    let stale=false;
    current.onsuccess=()=>{
      if(current.result?.revision!==state.folder?.revision||state.owner!==obsidianOwner()){
        stale=true;tx.abort();return;
      }
      for(const note of writes)notes.put(note);
      for(const path of removed)notes.delete([state.owner,path]);
      if(folder)folders.put(folder);
      else folders.delete(state.owner);
    };
    tx.oncomplete=resolve;
    tx.onabort=()=>reject(stale?new Error('stale'):tx.error);
  });
}
async function obsidianWriteLocalFile(dirHandle,relPath,text){
  if(!dirHandle)return null;
  let perm=await dirHandle.queryPermission({mode:'readwrite'}).catch(()=>'prompt');
  if(perm!=='granted')perm=await dirHandle.requestPermission({mode:'readwrite'}).catch(()=>'denied');
  if(perm!=='granted')throw new Error('no-write-perm');
  const parts=relPath.split('/').filter(Boolean);
  const fileName=parts.pop();
  let cur=dirHandle;
  for(const seg of parts)cur=await cur.getDirectoryHandle(seg,{create:true});
  let eol='\n';
  try{
    const existingFh=await cur.getFileHandle(fileName);
    const existingText=await (await existingFh.getFile()).text();
    if(existingText.includes('\r\n'))eol='\r\n';
    const normalizedNew=String(text||'').replace(/\r\n?/g,'\n');
    const normalizedOld=existingText.replace(/\r\n?/g,'\n');
    if(normalizedNew===normalizedOld){
      const f0=await existingFh.getFile();
      return {modified:f0.lastModified,size:f0.size};
    }
  }catch{}
  const outText=eol==='\r\n'?String(text||'').replace(/\r\n?/g,'\n').replace(/\n/g,'\r\n'):String(text||'').replace(/\r\n?/g,'\n');
  const fh=await cur.getFileHandle(fileName,{create:true});
  const w=await fh.createWritable();
  await w.write(outText);
  await w.close();
  const f=await fh.getFile();
  return {modified:f.lastModified,size:f.size};
}
async function obsidianCloudPush(state,writes,removed){
  if(!obsCloudReady()||!state.folder)return;
  try{
    const F=SY.fs,uid=SY.user.uid;
    const ref=id=>F.doc(SY.db,'users',uid,'kv',id);
    const ops=[];
    for(const w of writes||[]){
      if(typeof w.text!=='string'||w.text.length>250000)continue;
      ops.push({t:'set',id:obsNoteId(w.path),v:{path:w.path,text:w.text,modified:w.modified||Date.now(),pending:!!w.pending}});
    }
    for(const p of removed||[])ops.push({t:'del',id:obsNoteId(p)});
    const metaNotes=(state.folder.notes||[]).slice(0,800).map(n=>({path:n.path,modified:n.modified||0,size:n.size||0,...(n.pending?{pending:true}:{})}));
    ops.push({t:'set',id:'obs-index',v:{name:state.folder.name||'Obsidian Vault',updatedAt:Date.now(),notes:metaNotes}});
    for(let i=0;i<ops.length;i+=350){
      const batch=F.writeBatch(SY.db);
      for(const op of ops.slice(i,i+350)){
        if(op.t==='del')batch.delete(ref(op.id));
        else batch.set(ref(op.id),{v:JSON.stringify(op.v),t:Date.now()});
      }
      await batch.commit();
    }
    state.cloudSynced=Date.now();
  }catch(e){}
}
async function obsidianCloudGetNote(path){
  if(!obsCloudReady())return null;
  try{
    const snap=await SY.fs.getDoc(SY.fs.doc(SY.db,'users',SY.user.uid,'kv',obsNoteId(path)));
    if(!snap.exists())return null;
    const raw=snap.data()?.v;
    return typeof raw==='string'?JSON.parse(raw):raw;
  }catch(e){return null}
}
async function obsidianCloudPull(state,{quiet=false}={}){
  if(!obsCloudReady()||state.owner!==obsidianOwner())return {ok:false,count:0,pending:0};
  try{
    const snap=await SY.fs.getDoc(SY.fs.doc(SY.db,'users',SY.user.uid,'kv','obs-index'));
    if(!snap.exists())return {ok:false,count:0,pending:0};
    const raw=snap.data()?.v;
    const idx=typeof raw==='string'?JSON.parse(raw):raw;
    if(!idx||!Array.isArray(idx.notes))return {ok:false,count:0,pending:0};
    const localNotes=new Map((state.folder?.notes||[]).map(n=>[n.path,n]));
    let changed=false;
    for(const cn of idx.notes){
      const ln=localNotes.get(cn.path);
      if(!ln||(cn.modified||0)>(ln.modified||0)||cn.pending){
        localNotes.set(cn.path,{path:cn.path,modified:cn.modified||0,size:cn.size||0,pending:!!cn.pending,cloud:true});
        changed=true;
      }
    }
    if(changed||!state.folder){
      const folder={owner:state.owner,handle:state.folder?.handle||null,name:state.folder?.name||idx.name||'Obsidian Vault',notes:[...localNotes.values()].sort((a,b)=>a.path.localeCompare(b.path)),revision:crypto.randomUUID(),updatedAt:Math.max(state.folder?.updatedAt||0,idx.updatedAt||0)};
      await obsidianSave(state,folder,[],[]);
      state.folder=folder;
      state.cloudSynced=idx.updatedAt||Date.now();
    }
    return {ok:true,count:idx.notes.length,pending:idx.notes.filter(n=>n.pending).length};
  }catch(e){return {ok:false,count:0,pending:0}}
}
async function* obsidianFiles(dir,prefix=''){
  for await(const entry of dir.values()){
    if(entry.name.startsWith('.'))continue;
    const path=prefix+entry.name;
    if(entry.kind==='directory')yield* obsidianFiles(entry,path+'/');
    else if(/\.md$/i.test(path))yield [path,()=>entry.getFile()];
  }
}
