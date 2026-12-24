/* ---------- Projects page: switch, create from uploaded files, add files, delete ---------- */
/* ----- Project overview (landing page): quiz progress, pending to-do items from the Tracker, and a timeline of tests and deadlines ----- */
/* ---------- Linked Folders Manager (Projects, Timetable, Tracker) ---------- */
const LF_DEF_PROJ_PATH='%USERPROFILE%\\OneDrive\\Desktop\\My Work\\#Poly - New Laptop\\Obsidian Note Taker (NYP Edition)\\N_Year 2 Sem 2';
const LF_DEF_TT_PATH='%USERPROFILE%\\OneDrive\\Desktop\\My Work\\#Poly - New Laptop\\Obsidian Note Taker (NYP Edition)\\N_Year 2 Sem 2\\!Timetable';
/* The owner's own folder is only shown to the owner. */
const lfDefault=(path,act)=>accountRole()==='superadmin'?{tx:`<span class="lf-path" title="${esc(path)}">Default: ${esc(lfShortPath(path))}</span>`,bt:`<button type="button" class="chip ov-ic" data-a="${act}" title="Copy default folder path" aria-label="Copy default folder path">${ic('copy')}</button>`}:{tx:'',bt:''};
function lfShortPath(p){
  const parts=String(p||'').split(/[\\/]+/).filter(Boolean);
  if(parts.length<=3)return p;
  const mw=parts.findIndex(x=>/^my work$/i.test(x));
  const head=mw>=0?parts[mw]:parts[Math.min(2,parts.length-3)];
  const tail=parts[parts.length-1].startsWith('!')?parts.slice(-2).join('\\'):parts[parts.length-1];
  return `\\${head}\\...\\${tail}`;
}
const LF_DOC_EXT=/\.(pdf|docx|doc|md|txt)$/i;
const LF_TT_EXT=/\.(pdf|csv|png|jpe?g|webp)$/i;
let LF_DB=null;
const LF={
  projDir:null,projName:ls.get('amlq-lf-proj-name',''),projSubs:[],projPanel:false,
  ttDir:null,ttName:ls.get('amlq-lf-tt-name',''),ttFiles:[],ttPanel:false,
  tkName:'',tkFiles:[],tkPanel:false,tkBusy:'',tkMsg:'',tkScope:'',tkPick:null,tkFallback:false,tkBuildAI:null,
  msg:''
};
function lfDB(){
  if(!LF_DB)LF_DB=new Promise((res,rej)=>{
    const r=indexedDB.open('lockinlah-folders',1);
    r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('handles'))r.result.createObjectStore('handles')};
    r.onsuccess=()=>res(r.result);
    r.onerror=()=>rej(r.error);
  }).catch(()=>{LF_DB=null;return null});
  return LF_DB;
}
async function lfSaveHandle(key,handle){
  const db=await lfDB();if(!db)return false;
  return new Promise(res=>{
    try{
      const tx=db.transaction('handles','readwrite');
      if(handle)tx.objectStore('handles').put(handle,key);
      else tx.objectStore('handles').delete(key);
      tx.oncomplete=()=>res(true);tx.onerror=tx.onabort=()=>res(false);
    }catch{res(false)}
  });
}
async function lfGetHandle(key){
  const db=await lfDB();if(!db)return null;
  return new Promise(res=>{
    const tx=db.transaction('handles','readonly');
    const req=tx.objectStore('handles').get(key);
    req.onsuccess=()=>res(req.result||null);req.onerror=()=>res(null);
  });
}
async function lfEnsurePerm(handle){
  if(!handle)return false;
  try{
    if((await handle.queryPermission({mode:'read'}))==='granted')return true;
    return (await handle.requestPermission({mode:'read'}))==='granted';
  }catch{return false}
}
async function lfCollectFiles(dir,extRe,prefix='',depth=0,out=[],strictRoot=false){
  if(!dir||depth>3||out.length>=120)return out;
  try{
    for await(const [name,entry] of dir.entries()){
      if(name.startsWith('.'))continue;
      const rel=prefix?prefix+'/'+name:name;
      if(entry.kind==='file'&&extRe.test(name))out.push({name,rel,handle:entry});
      else if(entry.kind==='directory'&&depth<3)await lfCollectFiles(entry,extRe,rel,depth+1,out);
      if(out.length>=120)break;
    }
  }catch(error){if(!depth&&strictRoot)throw error}
  return out;
}
async function lfReadDoc(file){
  const n=(file.name||'').toLowerCase();
  if(n.endsWith('.pdf'))return await readPdf(file);
  if(n.endsWith('.docx'))return await readOffice(file);
  if(n.endsWith('.md')||n.endsWith('.txt'))return await file.text();
  if(n.endsWith('.doc')){
    /* Legacy binary .doc fallback: extract readable UTF-16LE / ASCII text runs */
    const buf=new Uint8Array(await file.arrayBuffer());
    let ascii='',u16='';
    for(let i=0;i<buf.length;i++){
      const c=buf[i];
      ascii+=(c>=32&&c<=126)||c===9||c===10||c===13?String.fromCharCode(c):' ';
    }
    const u16arr=new Uint16Array(buf.buffer,buf.byteOffset,Math.floor(buf.byteLength/2));
    for(let i=0;i<u16arr.length;i++){
      const c=u16arr[i];
      u16+=(c>=32&&c<=126)||c===9||c===10||c===13?String.fromCharCode(c):' ';
    }
    const clean=s=>s.replace(/[^\x09\x0a\x0d\x20-\x7e]+/g,' ').replace(/[ \t]{2,}/g,' ').replace(/\n{3,}/g,'\n\n').trim();
    const a=clean(ascii),b=clean(u16);
    const best=(b.match(/[A-Za-z]{4,}/g)||[]).length>(a.match(/[A-Za-z]{4,}/g)||[]).length?b:a;
    return best.slice(0,25000);
  }
  return await file.text();
}
async function lfPickProjectsFolder(){
  if(typeof window.showDirectoryPicker!=='function'){
    document.getElementById('lf-proj-fallback')?.click();return;
  }
  try{
    const dir=await window.showDirectoryPicker({mode:'read',id:'lockinlah-projects-root'});
    await lfSaveHandle('projects-root',dir);
    LF.projDir=dir;LF.projName=dir.name;ls.set('amlq-lf-proj-name',dir.name);
    await lfScanProjectsDir(dir);
    /* Auto-link !Timetable inside the semester folder if present and no custom timetable dir is set */
    try{
      const ttSub=await dir.getDirectoryHandle('!Timetable');
      if(ttSub&&!(await lfGetHandle('timetable-dir'))){
        await lfSaveHandle('timetable-dir',ttSub);
        LF.ttDir=ttSub;LF.ttName=dir.name+'\\!Timetable';ls.set('amlq-lf-tt-name',LF.ttName);
      }
    }catch{}
    LF.projPanel=true;
    LF.msg=`Linked Project folder “${dir.name}” (${LF.projSubs.length} project folder${LF.projSubs.length===1?'':'s'} found).`;
    if(VIEW==='proj')projects();
  }catch(e){if(e?.name!=='AbortError'){LF.msg='Could not open folder: '+(e?.message||e);if(VIEW==='proj')projects()}}
}
async function lfScanProjectsDir(dir){
  const subs=[];
  for await(const [name,entry] of dir.entries()){
    if(entry.kind!=='directory'||name.startsWith('.')||/^!timetable$/i.test(name))continue;
    subs.push({name,handle:entry});
  }
  subs.sort((a,b)=>a.name.localeCompare(b.name));
  LF.projSubs=subs;
}
async function lfReopenProjectsFolder(){
  const dir=LF.projDir||await lfGetHandle('projects-root');
  if(!dir)return lfPickProjectsFolder();
  if(!(await lfEnsurePerm(dir)))return lfPickProjectsFolder();
  LF.projDir=dir;LF.projName=dir.name;
  await lfScanProjectsDir(dir);
  LF.projPanel=true;
  if(VIEW==='proj')projects();
}
async function lfCreateProjectsFromFolder(one){
  if(one)LF.projSubs=[{name:LF.projName,handle:LF.projDir}];
  const checks=one?[LF.projName]:[...document.querySelectorAll('[data-lf-sub]:checked')].map(el=>el.dataset.lfSub);
  if(!checks.length){LF.msg='Select at least one folder to create Projects.';return projects()}
  let created=0,linked=0;
  for(const name of checks){
    const sub=LF.projSubs.find(s=>s.name===name);
    const existing=PROJS.find(p=>p.name.toLowerCase()===name.toLowerCase())||(name.toUpperCase()==='AML'&&AMLON?{id:'aml',name:'AML'}:null);
    let pid=existing?.id||'';
    if(!existing){
      pid='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,4)+created;
      PROJS.push({id:pid,name:name.slice(0,60),labs:[],qs:[],files:{},folderName:name});
      created++;
    }else linked++;
    if(sub?.handle&&pid)await lfSaveHandle('proj:'+pid,sub.handle);
  }
  saveProjs();
  LF.projPanel=false;
  LF.msg=[created?`Created ${created} Project${created===1?'':'s'}`:'',linked?`Linked ${linked} existing Project${linked===1?'':'s'}`:''].filter(Boolean).join(' · ')+'.';
  projects();
}
async function lfLinkSingleProject(pid){
  if(typeof window.showDirectoryPicker!=='function'){LF.msg='Folder linking requires Chrome or Edge on desktop.';return projects()}
  try{
    const dir=await window.showDirectoryPicker({mode:'read',id:'lockinlah-proj-'+pid});
    await lfSaveHandle('proj:'+pid,dir);
    const p=PROJS.find(x=>x.id===pid);
    if(p){p.folderName=dir.name;saveProjs()}
    LF.msg=`Linked folder “${dir.name}” to Project “${p?p.name:(pid==='aml'?AML_NAME():pid)}”.`;
    if(VIEW==='proj')projects();else if(VIEW==='tracker')trackerPage();
  }catch(e){if(e?.name!=='AbortError'){LF.msg='Could not link folder.';if(VIEW==='proj')projects()}}
}
async function lfPickTimetableFolder(){
  if(typeof window.showDirectoryPicker!=='function'){document.getElementById('tt-imp-file')?.click();return}
  try{
    const dir=await window.showDirectoryPicker({mode:'read',id:'lockinlah-timetable-dir'});
    await lfSaveHandle('timetable-dir',dir);
    LF.ttDir=dir;LF.ttName=dir.name;ls.set('amlq-lf-tt-name',dir.name);
    LF.ttFiles=await lfCollectFiles(dir,LF_TT_EXT);
    LF.ttPanel=true;
    TT.msg=`Linked Timetable folder “${dir.name}” (${LF.ttFiles.length} file${LF.ttFiles.length===1?'':'s'} found).`;
    if(VIEW==='timetable')timetablePage();
  }catch(e){if(e?.name!=='AbortError'){TT.msg='Could not open Timetable folder.';if(VIEW==='timetable')timetablePage()}}
}
async function lfScanTimetableFolder(){
  let dir=LF.ttDir||await lfGetHandle('timetable-dir');
  if(!dir){
    const root=LF.projDir||await lfGetHandle('projects-root');
    if(root&&await lfEnsurePerm(root)){try{dir=await root.getDirectoryHandle('!Timetable')}catch{}}
  }
  if(!dir)return lfPickTimetableFolder();
  if(!(await lfEnsurePerm(dir)))return lfPickTimetableFolder();
  LF.ttDir=dir;LF.ttName=dir.name;ls.set('amlq-lf-tt-name',dir.name);
  LF.ttFiles=await lfCollectFiles(dir,LF_TT_EXT);
  LF.ttPanel=true;
  if(VIEW==='timetable')timetablePage();
}
async function lfImportTimetableFiles(indices){
  const picked=(indices?indices.map(i=>LF.ttFiles[i]):LF.ttFiles).filter(Boolean).slice(0,12);
  if(!picked.length)return;
  const files=[];
  for(const f of picked){try{files.push(await f.handle.getFile())}catch{}}
  if(files.length)TT.view==='classes'?ovImportWeeklyClasses(files):ovImport(files);
}
async function lfResolveProjectDir(pid){
  let dir=await lfGetHandle('proj:'+pid);
  if(dir&&await lfEnsurePerm(dir))return dir;
  const root=LF.projDir||await lfGetHandle('projects-root');
  if(root&&await lfEnsurePerm(root)){
    const proj=PROJS.find(x=>x.id===pid);
    const want=(proj?.folderName||proj?.name||(pid==='aml'?'AML':'')).toLowerCase();
    for await(const [name,entry] of root.entries()){
      if(entry.kind==='directory'&&(name.toLowerCase()===want||name.toLowerCase().includes(want))){
        await lfSaveHandle('proj:'+pid,entry);
        return entry;
      }
    }
  }
  return null;
}
const lfTrackerScope=()=>JSON.stringify([trackerUser(),tkPid()]);
function lfPreviewTrackerFolder(name,files){
  Object.assign(LF,{tkName:name,tkFiles:files,tkPanel:true,tkFallback:false});
  LF.tkMsg=files.length?`Found ${files.length} supported files in “${name}”.`:`No PDF, DOC, DOCX, MD or TXT files found in “${name}”.`;
}
function lfChooseTrackerFolder(){
  const input=app.querySelector('#lf-tk-folder');
  if(input&&'webkitdirectory' in input){input.click();return}
  LF.tkMsg='Folder selection is unavailable in this browser. Use the file button to select documents.';
  trackerPage();
}
function lfPreviewTrackerUpload(input){
  const selected=[...(input.files||[])];
  input.value='';
  if(!selected.length||VIEW!=='tracker'||LF.tkBusy)return;
  const first=selected[0].webkitRelativePath;
  const name=first?.split('/')[0]||'Selected folder';
  const files=selected.filter(file=>LF_DOC_EXT.test(file.name))
    .map(file=>({name:file.name,rel:file.webkitRelativePath.split('/').slice(1).join('/')||file.name,file}))
    .filter(item=>!item.rel.split('/').some(part=>part.startsWith('.'))).slice(0,120);
  lfPreviewTrackerFolder(name,files);trackerPage();
}
async function lfOpenTrackerFromFolder(pickNew){
  if(LF.tkPick||LF.tkBusy)return;
  if(typeof window.showDirectoryPicker!=='function'){lfChooseTrackerFolder();return}
  const pid=tkPid()||'aml',scope=lfTrackerScope(),pick={scope};
  const current=()=>LF.tkPick===pick&&VIEW==='tracker'&&lfTrackerScope()===scope;
  LF.tkPick=pick;
  try{
    let dir=pickNew?null:await lfResolveProjectDir(pid);
    if(!current())return;
    if(!dir)dir=await window.showDirectoryPicker({mode:'read',id:'lockinlah-tracker'});
    if(!current())return;
    LF.tkMsg=`Reading “${dir.name}”…`;trackerPage();
    const files=await lfCollectFiles(dir,LF_DOC_EXT,'',0,[],true);
    if(!current())return;
    lfPreviewTrackerFolder(dir.name,files);
    // The preview remains usable even if the browser cannot remember the handle.
    void lfSaveHandle('proj:'+pid,dir);
  }catch(error){
    if(current()){
      LF.tkMsg=error?.name==='AbortError'?'Folder selection didn’t finish. You can try again or use Select folder instead.':'The browser could not open that folder. Try Select folder instead, or choose individual files.';
      LF.tkFallback=true;
    }
  }finally{
    if(LF.tkPick===pick){
      const redraw=current();
      LF.tkPick=null;
      if(redraw){trackerPage();app.querySelector(LF.tkPanel?'[data-a="lf-tk-pick"]':'.tk-addm summary')?.focus({preventScroll:true})}
    }
  }
}
async function lfBuildTrackerPreview(){
  if(LF.tkPick||LF.tkBusy)return;
  const scope=lfTrackerScope(),picked=[...app.querySelectorAll('[data-lf-tkf]:checked')].slice(0,25).map(el=>LF.tkFiles[Number(el.dataset.lfTkf)]);
  if(!picked.length){LF.tkMsg='Select at least one file to create a Tracker.';return trackerPage()}
  const name=LF.tkName||PNAME||'Project';
  LF.tkBusy='Opening selected files…';trackerPage();
  const result=await Promise.allSettled(picked.map(async item=>item.file||await item.handle.getFile()));
  LF.tkBusy='';
  if(VIEW!=='tracker')return;
  if(lfTrackerScope()!==scope)return trackerPage();
  const files=result.filter(r=>r.status==='fulfilled').map(r=>r.value);
  if(files.length!==picked.length){
    LF.tkMsg='Some selected files could not be opened. Choose the folder again or uncheck those files.';
    return trackerPage();
  }
  await lfBuildTrackerFromFiles(files,name);
}
async function lfBuildTrackerFromFiles(files,sourceName){
  if(LF.tkBusy||LF.tkPick)return;
  const owner=trackerUser(),pid=tkPid(),scope=lfTrackerScope();
  const valid=[...files||[]].filter(f=>LF_DOC_EXT.test(f.name)).slice(0,25);
  if(!valid.length){LF.tkMsg='Select at least one PDF, DOC, DOCX, or MD file.';return trackerPage()}
  LF.tkBusy=`Reading ${valid.length} file${valid.length===1?'':'s'}…`;
  trackerPage();
  const docs=[];
  for(const f of valid){
    try{
      LF.tkBusy=`Reading ${f.name}…`;
      const el=document.getElementById('lf-tk-busy');if(el)el.textContent='⏳ '+LF.tkBusy;
      const text=(await lfReadDoc(f)||'').trim();
      docs.push({name:f.name,text:text.slice(0,12000)});
    }catch{docs.push({name:f.name,text:''})}
  }
  const steps=[],todos=[];
  const today=ovIso(new Date());
  const model=FEAT.ai&&SAMPLE&&docs.some(d=>d.text.length>30)?SAMPLE:null;
  if(model&&owner===trackerUser()){
    const request=new AbortController();
    const timer=setTimeout(()=>request.abort(),30000);
    const stopped=new Promise(resolve=>request.signal.addEventListener('abort',()=>resolve(null),{once:true}));
    LF.tkBuildAI=request;
    LF.tkBusy='Building Tracker steps & to-dos with AI…';
    if(VIEW==='tracker')trackerPage();
    try{
      const joined=docs.map(d=>`=== FILE: ${d.name} ===\n${d.text.slice(0,3000)}`).join('\n\n').slice(0,18000);
      const res=await Promise.race([askJson(`Turn these project/lab files into a concise study/project Tracker.
Return ONLY JSON: {"name":"short tracker name","steps":[{"title":"step or lab title","why":"1-sentence goal","did":["key topic or subtask"],"files":["filename"]}],"todo":["actionable to-do item"]}
Keep up to 12 steps and 12 to-do items.
---
${joined}`,model,{signal:request.signal}),stopped]);
      if(Array.isArray(res?.steps)){
        for(const s of res.steps.slice(0,20)){
          if(!s?.title)continue;
          steps.push({id:tkId(),title:String(s.title).slice(0,100),date:today,status:'todo',why:String(s.why||'').slice(0,240),did:Array.isArray(s.did)?s.did.slice(0,8).map(x=>String(x).slice(0,160)):[],result:'',files:Array.isArray(s.files)?s.files.map(String):[]});
        }
      }
      if(Array.isArray(res?.todo)){
        for(const t of res.todo.slice(0,25)){
          const txt=String(t||'').trim().slice(0,160);
          if(txt)todos.push({id:tkId(),text:txt,done:false,section:sourceName||'Files'});
        }
      }
      if(res?.name)sourceName=String(res.name).slice(0,60);
    }catch{}finally{
      clearTimeout(timer);
      LF.tkBuildAI=null;
    }
  }
  const basic=!steps.length;
  if(basic){
    for(const doc of docs){
      const lines=doc.text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
      const headings=lines.filter(l=>/^#{1,3}\s+/.test(l)||/^(lab|week|task|part|exercise|assignment|section)\s*\d+/i.test(l)).slice(0,6).map(l=>l.replace(/^#+\s*/,''));
      const checks=lines.filter(l=>/^[-*]\s*\[[ xX]\]\s+/.test(l)).slice(0,8);
      steps.push({id:tkId(),title:doc.name.replace(/\.[^.]+$/,'').slice(0,100),date:today,status:'todo',why:headings[0]||lines[0]?.slice(0,140)||'Imported from linked file',did:headings.slice(0,5),result:'',files:[doc.name]});
      for(const c of checks)todos.push({id:tkId(),text:c.replace(/^[-*]\s*\[[ xX]\]\s+/,'').slice(0,160),done:/\[[xX]\]/.test(c),section:doc.name});
      if(!checks.length)todos.push({id:tkId(),text:'Review '+doc.name.replace(/\.[^.]+$/,''),done:false,section:sourceName||'Lab files'});
    }
  }
  LF.tkBusy='';
  if(!owner||owner!==trackerUser())return;
  const d=tkLoad();
  const tracker={id:tkId(),name:(sourceName||(PNAME||'Project')+' Tracker').slice(0,60),role:'From linked files',...(pid?{proj:pid}:{}),steps,todo:todos,todo0:todos.map(t=>({...t}))};
  d.people.push(tracker);
  if(lfTrackerScope()===scope)d.cur=tracker.id;
  let saved=false;
  try{saved=tkSave(d,tracker.id)}
  catch{TK.msg='Tracker could not be saved. Check your browser storage and try again.'}
  if(VIEW!=='tracker')return;
  if(lfTrackerScope()!==scope||!saved)return trackerPage();
  LF.tkPanel=false;LF.tkMsg='';
  TK.tab='done';TK.list=false;TK.msg=`Created Tracker “${tracker.name}” from ${valid.length} file${valid.length===1?'':'s'} (${steps.length} steps · ${todos.length} to-dos).${model&&basic?' Built from the files without AI.':''}`;
  trackerPage();
}
function lfCopyPath(path,where){
  navigator.clipboard?.writeText(path).catch(()=>{});
  if(where==='tt'){TT.msg='Copied default Timetable folder path — paste it in the folder picker address bar.';timetablePage()}
  else{LF.msg='Copied default Project folder path — paste it in the folder picker address bar.';projects()}
}
