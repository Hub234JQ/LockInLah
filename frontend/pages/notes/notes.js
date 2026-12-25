/* ---------- Today/Tomorrow Notes, To-Dos & Reminder Notifications (NT) ---------- */
/* a long note keeps a short title; the whole text goes into its details, so no word is lost */
const ntTitleFit=t=>{if(t.length<=160)return [t,''];const c=t.slice(0,150),i=c.lastIndexOf(' ');return [c.slice(0,i>90?i:150)+'…',t]};
const NT_KEY='amlq-daily-notes',NT_LOG_KEY='amlq-notif-log',NT_TT_LINK_KEY='amlq-nt-tt-link',NT_TT_SEEN_KEY='amlq-nt-tt-seen';
const ntTodayIso=()=>ovIso(new Date());
const ntTmrIso=()=>{const d=new Date();d.setDate(d.getDate()+1);return ovIso(d)};
const ntLoad=()=>{const a=ls.get(NT_KEY,[]);return Array.isArray(a)?a:[]};
let NT_AI_DIR=null,NT_AI_DIR_NAME='';
function ntAiDirDB(){return new Promise((res,rej)=>{const r=indexedDB.open('lockinlah-note-sync-dir',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('h'))r.result.createObjectStore('h')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function ntLoadAiDir(){try{const db=await ntAiDirDB();const h=await new Promise((res,rej)=>{const tx=db.transaction('h','readonly');const req=tx.objectStore('h').get('dir');req.onsuccess=()=>res(req.result||null);req.onerror=()=>rej(req.error)});if(h){NT_AI_DIR=h;NT_AI_DIR_NAME=h.name||'docs'}}catch{}}
async function ntPickAiDir(){
  if(!window.showDirectoryPicker){tellUser('Not in this browser','Saving notes to a folder needs Chrome or Edge on a laptop.');return}
  try{
    const h=await window.showDirectoryPicker({mode:'readwrite'});
    NT_AI_DIR=h;NT_AI_DIR_NAME=h.name||'docs';
    const db=await ntAiDirDB();
    await new Promise((res,rej)=>{const tx=db.transaction('h','readwrite');tx.objectStore('h').put(h,'dir');tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});
    await ntWriteAiNotesFile(true);
    if(VIEW==='settings')settings();
    else if(VIEW==='note')notePage();
  }catch{}
}
async function ntWriteAiNotesFile(promptPerm=false){
  if(!NT_AI_DIR)return false;
  try{
    let perm=await NT_AI_DIR.queryPermission({mode:'readwrite'});
    if(perm!=='granted'&&promptPerm)perm=await NT_AI_DIR.requestPermission({mode:'readwrite'});
    if(perm!=='granted')return false;
    const list=ntLoad();
    const pend=list.filter(x=>!x.done),done=list.filter(x=>x.done);
    const fmt=n=>`### ${n.text}${n.day?` (${n.day}${n.time?' '+n.time:''})`:''}\n${n.desc?n.desc.trim()+'\n':''}`;
    const md=`# LockInLah My Notes\n_Auto-synced from LockInLah · Updated ${new Date().toLocaleString()}_\n\n## Pending (${pend.length})\n\n${pend.length?pend.map(fmt).join('\n'):'_No pending notes._\n'}\n## Completed (${done.length})\n\n${done.length?done.map(fmt).join('\n'):'_No completed notes._\n'}`;
    const fh=await NT_AI_DIR.getFileHandle('MY_NOTES.md',{create:true});
    const w=await fh.createWritable();await w.write(md);await w.close();
    return true;
  }catch{return false}
}
void ntLoadAiDir();
const NT_IMAGE_TYPES=['image/png','image/jpeg','image/webp','image/gif','image/avif'];
const NT_IMAGE_MAX=6,NT_IMAGE_BYTES=10*1024*1024;
const ntImageRefs=note=>Array.isArray(note?.images)?note.images.filter(item=>typeof item?.id==='string'&&typeof item.name==='string'):[];
async function ntImageStore(mode,run){
  const db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('lockinlah-note-images',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('images');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('images',mode);
      tx.oncomplete=resolve;
      tx.onabort=()=>reject(tx.error);
      run(tx.objectStore('images'));
    });
  }finally{db.close()}
}
async function ntReadImages(refs){
  const blobs=new Map();
  if(refs.length)await ntImageStore('readonly',store=>{
    for(const {id} of refs){
      const req=store.get(id);
      req.onsuccess=()=>{
        if(req.result instanceof Blob&&NT_IMAGE_TYPES.includes(req.result.type))blobs.set(id,req.result);
      };
    }
  });
  return blobs;
}
function ntDeleteImages(ids){
  if(ids.length)void ntImageStore('readwrite',store=>ids.forEach(id=>store.delete(id))).catch(()=>{});
}
/* Undo for notes: every saved change to a note's words, date or done mark can be stepped back. Kept until the page is closed. */
const NT_HIST=new Map(),NT_KEEP=['text','desc','day','time','done'];let ntStepping=false;
const ntSnap=it=>Object.fromEntries(NT_KEEP.map(k=>[k,it[k]??'']));
function ntTrack(next){
  if(ntStepping||!Array.isArray(next))return;
  const now=new Map(next.map(x=>[x.id,x]));
  for(const old of ntLoad()){
    const it=now.get(old.id);if(!it||JSON.stringify(ntSnap(it))===JSON.stringify(ntSnap(old)))continue;
    const h=NT_HIST.get(old.id)||{back:[],fwd:[]};h.back=[...h.back,ntSnap(old)].slice(-50);h.fwd=[];NT_HIST.set(old.id,h);
  }
}
function ntStep(id,redo){
  const h=NT_HIST.get(id),it=ntLoad().find(x=>x.id===id),from=redo?h?.fwd:h?.back;if(!it||!from?.length)return false;
  const snap=from.pop();(redo?h.back:h.fwd).push(ntSnap(it));
  ntStepping=true;try{ntSave(ntLoad().map(x=>x.id===id?{...x,...snap}:x))}finally{ntStepping=false}
  return true;
}
const ntKeysHTML=()=>`<div class="nt-keys" role="toolbar" aria-label="Note tools"><div class="nt-find" hidden><input type="search" placeholder="Find in this note" aria-label="Find in this note"><span role="status"></span><button type="button" class="chip" data-nk="prev" aria-label="Previous match">↑</button><button type="button" class="chip" data-nk="next" aria-label="Next match">↓</button><button type="button" class="chip" data-nk="nofind" aria-label="Close find">✕</button></div></div>`;
/* Buttons and keyboard shortcuts for the open note. do: {undo, redo, all, find(text, step) -> [current, total], can(redo)} */
function ntBindKeys(bd,signal,on){
  const bar=()=>bd.querySelector('.nt-find'),paint=()=>{for(const k of ['undo','redo']){const b=bd.querySelector(`[data-nk=${k}]`);if(b)b.disabled=!on.can(k==='redo')}};
  const look=step=>{const box=bar(),q=box.querySelector('input').value,[n,total]=on.find(q,step);box.querySelector('span').textContent=q?total?`${n} of ${total}`:'No match':''};
  const run=k=>{
    if(k==='find'){bar().hidden=false;bar().querySelector('input').select();return}
    if(k==='nofind'){bar().hidden=true;on.find('',0);return}
    if(k==='prev'||k==='next')return look(k==='next'?1:-1);
    on[k]();paint();
  };
  bd.addEventListener('click',e=>{const b=e.target.closest('[data-nk]');if(b){e.stopPropagation();run(b.dataset.nk)}},{signal});
  bd.addEventListener('input',e=>{if(e.target.closest('.nt-find'))look(0);else paint()},{signal});
  window.addEventListener('keydown',e=>{
    if(document.body.lastElementChild!==bd)return;
    const finding=e.target.closest?.('.nt-find');
    if(finding&&e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();return look(e.shiftKey?-1:1)}
    if(e.key==='Escape'&&bar()&&!bar().hidden){e.preventDefault();e.stopImmediatePropagation();return run('nofind')}
    if(!(e.ctrlKey||e.metaKey)||e.altKey)return;
    const k=e.key.toLowerCase(),cmd=k==='f'?'find':finding?'':k==='z'?(e.shiftKey?'redo':'undo'):k==='y'?'redo':k==='a'?'all':'';
    if(k==='s'&&on.save){e.preventDefault();e.stopImmediatePropagation();return on.save()}
    if(!cmd)return;
    e.preventDefault();e.stopImmediatePropagation();run(cmd);
  },{signal,capture:true});
  paint();
}
const ntSave=a=>{
  ntTrack(a);
  const next=a.slice(0,200);
  const oldImages=ntLoad().flatMap(ntImageRefs);
  try{localStorage.setItem(NT_KEY,JSON.stringify(next))}catch{return false}
  if(oldImages.length){
    const kept=new Set(next.flatMap(ntImageRefs).map(image=>image.id));
    ntDeleteImages(oldImages.map(image=>image.id).filter(id=>!kept.has(id)));
  }
  if(typeof ntQueuePushSync==='function')ntQueuePushSync();
  void ntWriteAiNotesFile(false);
  return true;
};
const ntLogLoad=()=>{const a=ls.get(NT_LOG_KEY,[]);return Array.isArray(a)?a:[]};
const ntLinkTT=()=>true;
function ntTimetableForDay(iso){
  try{
    if(typeof ovLoadAll!=='function')return [];
    return ovLoadAll().filter(e=>e&&e.date===iso&&e.kind!=='hbl');
  }catch{return []}
}
function ntPushLog(title,body,src='Reminder'){
  const log=ntLogLoad();
  log.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),title,body,src,at:Date.now(),read:false});
  ls.set(NT_LOG_KEY,log.slice(0,50));
}
const NT_DAYS_KEY='amlq-nt-days',NT_BRK_KEY='amlq-nt-pause-break';
const ntPopDays=()=>{const v=+ls.get(NT_DAYS_KEY,14);return [3,7,14,30,365].includes(v)?v:14};
const ntPauseBreak=()=>!!ls.get(NT_BRK_KEY,false);
function ntIsSemBreakToday(){
  try{const wk=ovWeekNum(ntTodayIso());return wk>0&&!!ovWeekOffLabel(wk)}catch{return false}
}
function ntUpcomingTimetable(maxDays){
  try{
    if(ntPauseBreak()&&ntIsSemBreakToday())return [];
    if(typeof ovLoadAll!=='function')return [];
    const lim=typeof maxDays==='number'?maxDays:ntPopDays();
    return ovLoadAll().filter(e=>e&&e.kind!=='hbl'&&!ovIsDone(e)&&ovIn(e.date)>=0&&ovIn(e.date)<=lim);
  }catch{return []}
}
function ntUpcomingNotes(){
  const tod=ntTodayIso();
  return ntLoad().filter(x=>!x.done&&x.day).sort((a,b)=>(a.day||'').localeCompare(b.day||'')||(a.time||'99:99').localeCompare(b.time||'99:99'));
}
