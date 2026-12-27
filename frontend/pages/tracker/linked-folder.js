const tkFsOk=()=>typeof window.showOpenFilePicker==='function'&&typeof indexedDB!=='undefined';
/* every tracker file picker shares one id, so Chrome opens the folder used last (not Downloads); the first time it starts next to the last file picked */
async function tkPick(pid,multiple){
  let at=null;try{at=(pid&&await tkFsH(pid))||await tkFsH('__last')}catch(e){}
  const o={id:'tracker-md',multiple:!!multiple,types:[{description:'Markdown',accept:{'text/markdown':['.md','.markdown','.txt']}}]};if(at)o.startIn=at;
  let hs;try{hs=await window.showOpenFilePicker(o)}catch(e){if(e?.name==='AbortError')return [];delete o.startIn;try{hs=await window.showOpenFilePicker(o)}catch(e2){return []}}
  try{if(hs[0])await tkFsH('__last',hs[0])}catch(e){}
  return hs;
}
function tkFsDB(){return new Promise((ok,no)=>{const r=indexedDB.open('revision-quiz-tkfiles',1);r.onupgradeneeded=()=>r.result.createObjectStore('h');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function tkFsH(pid,h){const db=await tkFsDB();return new Promise((ok,no)=>{const w=h!==undefined,st=db.transaction('h',w?'readwrite':'readonly').objectStore('h'),r=!w?st.get(pid):h===null?st.delete(pid):st.put(h,pid);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
const tkHash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return h.toString(36)+':'+s.length};
function tkFsApply(pid,text,fname){
  const d=tkLoad(),p=d.people.find(x=>x.id===pid);if(!p)return 'That tracker is gone.';
  const D=tkParse(text,fname),q=tkOneTracker(D.people,fname)[0];
  if(!q||D.fallback||(!q.steps.length&&!q.todo.length))return `No steps or to-do items found in ${fname}, so nothing was changed.`;
  const key=x=>String(x.title||'').trim().toLowerCase()+'|'+(x.date||''),tk=t=>String(t.text||'').trim().toLowerCase(),first=!p.fsync;
  const steps=q.steps.filter(s=>s.title.trim()||s.why.trim()||s.did.length||s.result.trim()).map(tkCleanStep),todo=q.todo.filter(t=>t.text.trim()).map(tkCleanTodo);
  const sIn=new Set(steps.map(key)),tIn=new Set(todo.map(tk)),imp0=new Set(tkArr(p.todo0).map(tk));let add=0,up=0,gone=0,tAdd=0,tGone=0;
  for(const x of steps){const old=p.steps.find(o=>key(o)===key(x));
    if(!old){x.fsrc=1;p.steps.push(x);add++;continue}
    old.fsrc=1;const before=JSON.stringify(old);
    for(const k of ['why','did','result','task','status'])old[k]=x[k];if(x.who)old.who=x.who;
    for(const k of TK_XK){if(x[k]===undefined)continue;
      if(k==='commits'){const c=[...x.commits];for(const o of tkArr(old.commits))if(!c.some(n=>n.hash.slice(0,7)===String(o.hash).slice(0,7)))c.push(o);old.commits=c.slice(0,20)}else old[k]=x[k]}
    if(JSON.stringify(old)!==before)up++}
  p.steps=p.steps.filter(o=>!o.fsrc||sIn.has(key(o))||(gone++,false));
  if(first)for(const t of p.todo)if(imp0.has(tk(t)))t.fsrc=1;
  for(const t of todo){const old=p.todo.find(o=>tk(o)===tk(t));
    if(old){old.section=t.section;old.note=t.note;old.fsrc=1;if(t.done)old.done=true;continue}
    t.fsrc=1;p.todo.push(t);tAdd++}
  p.todo=p.todo.filter(o=>!o.fsrc||o.done||tIn.has(tk(o))||(tGone++,false));
  p.todo0=todo.map(t=>({...t}));
  for(const m of tkTeamClean(q.team))if(!tkArr(p.team).some(x=>x.name===m.name))(p.team=tkArr(p.team)).push(m);
  p.fsync={name:tkCut(fname,120),at:Date.now(),hash:tkHash(text)};
  if(!tkSave(d,p.id))return TK.msg;
  const parts=[add&&tkPlural(add,'new step'),up&&tkPlural(up,'step')+' updated',gone&&tkPlural(gone,'old step')+' removed',tAdd&&tkPlural(tAdd,'new to-do item'),tGone&&tkPlural(tGone,'old to-do item')+' removed'].filter(Boolean);
  return `Updated from ${fname} ✓ ${parts.length?parts.join(', ')+'.':'Nothing changed.'} Your ticks were kept.`;
}
/* read the linked file: null = not linked on this device, 'ask' = the browser needs a click first */
async function tkFsRead(pid,ask){
  let h=null;try{h=await tkFsH(pid)}catch(e){}
  if(!h)return null;
  let perm=h.queryPermission?await h.queryPermission({mode:'read'}):'granted';
  if(perm!=='granted'){if(!ask)return 'ask';perm=await h.requestPermission({mode:'read'});if(perm!=='granted')return 'denied'}
  const f=await h.getFile();return {text:await f.text(),name:f.name};
}
async function tkFsSync(pid,ask,quiet){
  if(TK_FS.busy)return;TK_FS.busy=true;let show=!quiet;
  try{const r=await tkFsRead(pid,ask);
    if(r==='ask'){show=TK_FS.need!==pid;TK_FS.need=pid;return}
    TK_FS.need='';
    if(r==='denied'){TK.msg='The browser did not allow reading the file. Press Sync file now and choose Allow.';show=true;return}
    if(!r){if(!quiet){TK_FS.busy=false;if(tkFsOk())return tkFsLink(pid);TK.fsPick=pid;document.getElementById('tk-fsin')?.click()}return}
    const p=tkLoad().people.find(x=>x.id===pid);
    if(p?.fsync?.hash===tkHash(r.text)){if(!quiet)TK.msg=`Already up to date with ${r.name}.`;return}
    TK.msg=tkFsApply(pid,r.text,r.name);show=true;
  }catch(e){TK.msg=`Could not read the synced file (${errMsg(e)}). Use Change synced file in the sync bar to pick it again.`;show=true}
  finally{TK_FS.busy=false;const a=document.activeElement;if(show&&VIEW==='tracker'&&!TK.imp&&!TK.form&&!(a&&/^(INPUT|TEXTAREA)$/.test(a.tagName)&&a.type!=='checkbox'&&a.type!=='file'))trackerPage()}
}
async function tkFsLink(pid){
  if(!tkFsOk()){TK.fsPick=pid;document.getElementById('tk-fsin')?.click();return}
  const [h]=await tkPick(pid);if(!h)return;
  try{await tkFsH(pid,h)}catch(e){}
  TK_FS.chk[pid]=Date.now();TK_FS.need='';
  const d=tkLoad(),p=d.people.find(x=>x.id===pid);if(p?.fsync){delete p.fsync.hash;tkSave(d,null)}
  tkFsSync(pid,true,false);
}
async function tkFsFile(f){
  const pid=TK.fsPick||tkCur(tkLoad())?.id;TK.fsPick='';if(!pid||!f)return;
  const notice=fileNotice('Tracker import');notice.update('Reading linked Markdown…');
  try{TK.msg=tkFsApply(pid,await f.text(),f.name)}catch(e){TK.msg=`Could not read ${f.name}.`}
  notice.finish(TK.msg);trackerPage();
}
const TK_DIR={busy:false,need:'',chk:{}};
const tkDirKey=()=>'dir:'+(tkPid()||'aml');
const tkDirNameKey=()=>'amlq-tk-syncdir:'+(tkPid()||'aml');
const tkDirAtKey=()=>'amlq-tk-syncat:'+(tkPid()||'aml');
function tkDirBarHTML(p){
  const name=ls.get(tkDirNameKey(),'');
  if(!name)return tkFileBarHTML(p);
  const need=TK_DIR.need===tkDirKey();
  const sub=need?'Click sync to allow folder access':folderSyncOn()?`Auto-syncs every ${folderSyncLbl()} · tap ↻ anytime`:'Auto-sync off · tap ↻ anytime';
  return `<div class="lf-bar" style="margin-top:10px;margin-bottom:0"><div class="lf-bar-info"><b>Auto-sync folder: ${esc(name)}</b><span class="lf-path">${sub}</span></div><div class="lf-bar-acts"><button type="button" class="chip ov-ic" data-tk="dir-sync"${TK_DIR.busy?' disabled':''} title="${need?'Allow & sync now':'Sync folder now'}" aria-label="Sync folder now">${ic('refresh')}</button><button type="button" class="btn alt ov-hico" data-tk="dir-link" title="Change auto-sync folder" aria-label="Change auto-sync folder"${TK_DIR.busy?' disabled':''}>${ic('folder')}</button><button type="button" class="chip ov-ic" data-tk="dir-unlink" title="Unlink auto-sync folder" aria-label="Unlink auto-sync folder"${TK_DIR.busy?' disabled':''}>✕</button></div></div>`;
}
async function tkDirCollectMd(dir,prefix='',depth=0,out=[]){
  if(depth>2||out.length>=60)return out;
  for await(const entry of dir.values()){
    if(entry.name.startsWith('.'))continue;
    if(/\b(backup|archive|old|copy|export)\b/i.test(entry.name))continue;
    if(entry.kind==='directory')await tkDirCollectMd(entry,prefix+entry.name+'/',depth+1,out);
    else if(/\.md$/i.test(entry.name))out.push({name:entry.name,rel:prefix+entry.name,handle:entry});
    if(out.length>=60)break;
  }
  return out;
}
function tkDirMatchTarget(d,fname){
  const mine=tkMine(d);
  if(!mine.length)return null;
  const fLow=fname.toLowerCase();
  const byExact=mine.find(x=>x.fsync?.name&&x.fsync.name.toLowerCase()===fLow);
  if(byExact)return byExact;
  const kids=mine.filter(x=>x.parent);
  for(const k of kids){
    const sn=tkShort(k.name).trim().toLowerCase();
    if(sn.length>=2&&fLow.includes(sn))return k;
  }
  for(const m of mine){
    const mn=m.name.trim().toLowerCase();
    if(mn.length>=2&&fLow.includes(mn))return m;
  }
  return mine.length===1?mine[0]:null;
}
async function tkDirLink(){
  if(typeof window.showDirectoryPicker!=='function'){
    TK.msg='Folder auto-sync requires Chrome or Edge on desktop.';fileResult('Tracker auto-sync',TK.msg);trackerPage();return;
  }
  let dir;
  try{dir=await window.showDirectoryPicker({mode:'read',id:'tracker-sync-dir'})}
  catch(e){if(e?.name==='AbortError')return;TK.msg='Could not open folder.';trackerPage();return}
  const dk=tkDirKey();
  try{await tkFsH(dk,dir)}catch(e){}
  ls.set(tkDirNameKey(),dir.name||'Tracker folder');
  TK_DIR.need='';TK_DIR.chk[dk]=0;
  await tkDirSync(true,false);
}
async function tkDirUnlink(){
  const dk=tkDirKey();
  try{await tkFsH(dk,null)}catch(e){}
  ls.set(tkDirNameKey(),'');
  TK_DIR.need='';
  TK.msg='Unlinked tracker auto-sync folder.';
  fileResult('Tracker auto-sync',TK.msg);
  trackerPage();
}
async function tkDirSync(ask=false,quiet=false){
  const dk=tkDirKey();
  if(TK_DIR.busy||!ls.get(tkDirNameKey(),''))return;
  TK_DIR.busy=true;TK_DIR.chk[dk]=Date.now();ls.set(tkDirAtKey(),Date.now());
  const updated=[];
  let checked=0,ambiguous=0,rejected=0,redraw=false;
  try{
    let dir=null;try{dir=await tkFsH(dk)}catch(e){}
    if(!dir){if(!quiet){TK.msg='Folder access expired. Click 📁 to re-link the auto-sync folder.';fileResult('Tracker auto-sync',TK.msg);redraw=true}return}
    let perm=dir.queryPermission?await dir.queryPermission({mode:'read'}):'granted';
    if(perm!=='granted'){
      if(!ask){if(TK_DIR.need!==dk){TK_DIR.need=dk;redraw=true}return}
      perm=await dir.requestPermission({mode:'read'});
      if(perm!=='granted'){TK.msg='Folder read permission was not granted.';fileResult('Tracker auto-sync',TK.msg);redraw=true;return}
    }
    TK_DIR.need='';
    const files=await tkDirCollectMd(dir);
    if(dk!==tkDirKey())return;
    const d=tkLoad(),groups=new Map();
    for(const file of files){
      const target=tkDirMatchTarget(d,file.name);
      if(!target)continue;
      if(!groups.has(target.id))groups.set(target.id,{target,files:[]});
      groups.get(target.id).files.push(file);
    }
    for(const {target,files:candidates} of groups.values()){
      const matching=candidates.filter(f=>f.name.toLowerCase()===target.fsync?.name?.toLowerCase());
      const source=matching.length===1?matching[0]:candidates.length===1?candidates[0]:null;
      if(!source){ambiguous++;continue}
      try{
        const text=await (await source.handle.getFile()).text();
        if(dk!==tkDirKey())return;
        checked++;
        if(target.fsync?.hash===tkHash(text))continue;
        const msg=tkFsApply(target.id,text,source.name);
        if(msg.startsWith('Updated from'))updated.push(tkShort(target.name));
        else rejected++;
      }catch{rejected++}
    }
    if(updated.length||ambiguous||!quiet){
      const result=updated.length?`Auto-synced ${tkPlural(updated.length,'tracker')} (${updated.join(', ')}) ✓`:
        rejected?'No Tracker updates could be applied.':checked?`Already up to date (${tkPlural(checked,'Markdown file')} checked).`:
        files.length?'No matching Tracker source files were updated.':'No Markdown (.md) files found in the linked folder.';
      const m=result+(rejected?' Check that the source is a readable Tracker Markdown file.':'')+(ambiguous?' More than one file matched a tracker. Put the source Markdown in its own folder, then use Change auto-sync folder.':'');
      TK.msg=m;
      if(updated.length||!quiet)fileResult('Tracker auto-sync',m);
      redraw=true;
    }
  }catch(e){
    if(!quiet){TK.msg='Could not read auto-sync folder.';fileResult('Tracker auto-sync',TK.msg);redraw=true}
  }finally{
    TK_DIR.busy=false;
    if(redraw&&VIEW==='tracker')trackerPage();
    else if(VIEW==='tracker')app.querySelectorAll('.lf-bar [data-tk^="dir-"]').forEach(button=>button.disabled=false);
  }
}
function tkDirAuto(){
  if(!folderSyncOn())return;
  const dk=tkDirKey();
  const last=Number(ls.get(tkDirAtKey(),0))||TK_DIR.chk[dk]||0;
  /* also once each time the site is opened, not only after the interval */
  const ses=TK_DIR.ses||(TK_DIR.ses=new Set());
  if(!ls.get(tkDirNameKey(),'')||TK_DIR.busy||Date.now()-last<folderSyncMs()&&ses.has(dk))return;
  ses.add(dk);tkDirSync(false,true);
}
function tkFsAuto(p){
  if(ls.get(tkDirNameKey(),'')||!p?.fsync||!tkFsOk()||TK_FS.busy||Date.now()-(TK_FS.chk[p.id]||0)<20000)return;
  TK_FS.chk[p.id]=Date.now();tkFsSync(p.id,false,true);
}
function tkFileBarHTML(p){
  const inp='<input type="file" id="tk-fsin" accept=".md,.markdown,.txt" hidden>';
  const file=p?.fsync,need=p&&TK_FS.need===p.id,busy=TK_FS.busy?' disabled':'';
  if(!file&&onTablet())return inp;
  return `<div class="lf-bar" style="margin-top:10px;margin-bottom:0"><div class="lf-bar-info">
    <b>${file?'Synced file: '+esc(file.name):'Tracker auto-sync'}</b>
    <span class="lf-path">${file?(need?'Allow access to update this file':'Last change '+esc(tkWhen(file.at))):'Link a folder with Tracker Markdown files'}</span></div>
    <div class="lf-bar-acts">
      ${file&&tkFsOk()?`<button type="button" class="chip ov-ic" data-tk="fs-now" title="Sync file now" aria-label="Sync file now"${busy}>${ic('refresh')}</button>`:''}
      ${p?`<button type="button" class="chip ov-ic" data-tk="fs-link" data-tv="${esc(p.id)}" title="${file?'Change synced file':'Link a Markdown file'}" aria-label="${file?'Change synced file':'Link a Markdown file'}"${busy}>${ic('file')}</button>`:''}
      <button type="button" class="btn alt ov-hico" data-tk="dir-link" title="Link auto-sync folder" aria-label="Link auto-sync folder"${busy}>${ic('folder')}</button>
      ${file?`<button type="button" class="chip ov-ic" data-tk="fs-unlink" data-tv="${esc(p.id)}" title="Stop syncing the file" aria-label="Stop syncing the file"${busy}>✕</button>`:''}
    </div></div>${inp}`;
}
const tkShareMenu=(p,isShared)=>`<button role="menuitem" data-tk="move-project" data-tv="${esc(p.id)}">${ic('folder')}Move to project</button><button role="menuitem" data-tk="share" data-tv="${esc(p.id)}">${ic('eye')}${isShared?'View-only link (on)':'Share view-only link'}</button>${isShared?`<button role="menuitem" data-tk="share-stop" data-tv="${esc(p.id)}">${ic('eyeoff')}Stop sharing</button>`:''}`;
function tkGitAuto(p){
  if(!p||TK_GIT.busy)return;
  const d=tkLoad(),repo=tkRepo(d,p);if(!repo||!tkGitInfo(repo))return;
  if(Date.now()-(p.gitAt||0)<3600000)return;
  tkGitSync(true);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&VIEW==='tracker')try{const p=tkCur(tkLoad());tkFsAuto(p);tkDirAuto();tkGitAuto(p)}catch(e){}});
window.addEventListener('focus',()=>{if(VIEW==='tracker')try{const p=tkCur(tkLoad());tkFsAuto(p);tkDirAuto();tkGitAuto(p)}catch(e){}});
setInterval(()=>{if(!document.hidden&&VIEW==='tracker'){const p=(()=>{try{return tkCur(tkLoad())}catch(e){return null}})();tkDirAuto();if(p){TK_FS.chk[p.id]=0;tkFsAuto(p);tkGitAuto(p)}}},300000);
function tkGitLine(d,p){
  const repo=tkRepo(d,p),g=repo&&tkGitInfo(repo),top=tkTopOf(d,p),kids=top===p?tkKids(d,p):[];
  if(!g)return `<div class="tk-top-meta"><button type="button" class="tk-fold" data-tk="edit">🔗 Link GitHub / GitLab</button></div>`;
  const shortRepo=String(g.path||'').split('/').pop()||g.path;
  const users=[p.gituser,...kids.map(k=>k.gituser)].filter(Boolean);
  return `<div class="tk-top-meta"><a href="${esc(repo)}" target="_blank" rel="noopener noreferrer" title="${esc(g.label+' · '+g.path)}">🔗 ${esc(g.label)} · ${esc(shortRepo)}</a>${p.gituser?`<span>${esc(p.gituser.split(',')[0].trim())}</span>`:kids.length&&users.length?`<span>${tkPlural(users.length,'person','people')} linked</span>`:''}${p.gitAt?`<span>checked ${esc(tkWhen(p.gitAt))}</span>`:''}${tkGitTok(g)?'<span title="Access token saved on this device">🔑</span>':''}</div>`;
}
/* read the "Owner:" line of every file on the map from the linked repository (first 64 KB of each) */
function tkB64Text(b){try{const bin=atob(String(b).replace(/\s/g,'').slice(0,87380));return new TextDecoder().decode(Uint8Array.from(bin,c=>c.charCodeAt(0)))}catch(e){return ''}}
/* does this Owner line (or, with none, the file name) name this person? only the name part counts: "Nabil (… from Jun Qi's …)" is Nabil's */
const tkOwnHead=o=>String(o||'').split(/[(.;,]|\s[-–]\s|\s(?:with|from|based on)\s/i)[0].trim();
/* is this person named on the file's Co-owner: line? ("Lia (data quality) & Sabirah (ingestion), task 2.5") */
/* "Owner: Whole team" (or Team / Everyone): every member counts it as co-owned */
const tkTeamOwn=v=>/^(the\s+)?(whole\s+)?(team|everyone|all)\b/i.test(String(v?.o||'').trim());
function tkCoIs(v,nm){const me=String(nm||'').toLowerCase().trim();if(!me)return false;if(tkTeamOwn(v))return true;if(!v?.co)return false;
  return v.co.replace(/\([^()]*\)/g,'').split(/[,;]/)[0].split(/&|\band\b|\//).some(x=>x.toLowerCase().includes(me))}
function tkOwnIs(v,f,nm){const me=String(nm||'').toLowerCase().trim(),me2=me.replace(/\s+/g,'');if(!me)return false;
  if(v.o){const head=v.o.split(/[(.;,]|\s[-–]\s|\s(?:with|from|based on)\s/i)[0].toLowerCase();return head.includes(me)||head.replace(/\s+/g,'').includes(me2)}
  return f.toLowerCase().replace(/[^a-z0-9]/g,'').includes(me2)}
async function tkOwnerCheck(tid){if(TK.ownBusy)return;const d=tkLoad(),p=d.people.find(x=>x.id===tid);if(!p)return;
  const g=[p,...tkKids(d,p)].map(x=>tkGitInfo(tkRepo(d,x))).find(Boolean);if(!g)return;
  /* no token on this device (e.g. the phone; tokens never leave the device they were typed on): use the Owner lines
     the other device already read and put in the shared copy, if this tracker is shared */
  if(!g.gh&&!tkGitTok(g)&&p.share?.id&&tkCanShare()){try{const sd=await SY.fs.getDoc(SY.fs.doc(SY.db,'sharedTrackers',p.share.id)),own=sd.exists()?sd.data().own:null;
    if(own&&typeof own==='object'&&Object.values(own).some(v=>v&&!v.gone)){ls.set('amlq-tk-own7-'+tid,{day:ovIso(new Date()),files:own,from:'share'});if(VIEW==='tracker')trackerPage();return}}catch(e){}}
  const prev=ls.get('amlq-tk-own7-'+tid,null)?.files||{};
  let fl=[...tkMapData(d,p).files.keys()].slice(0,250);const out={};let done=0,fail=0,okN=0;
  TK.ownBusy=true;TK.ownMsg='Reading owner lines…';trackerPage();
  let ref='main';if(!g.gh){try{ref=(await tkGitGet(g,g.api)).default_branch||'main'}catch(e){}}
  /* one listing of the whole repo: every file's content id (sha). A file whose sha is unchanged since the last read is not read again */
  const extra=new Set(),sha=new Map();let treeOk=false;try{let tree=[];
    if(g.gh)tree=tkArr((await tkGitGet(g,g.api+'/git/trees/HEAD?recursive=1')).tree);
    else for(let pg=1;pg<=15;pg++){const r=tkArr(await tkGitGet(g,g.api+'/repository/tree?recursive=true&per_page=100&page='+pg+'&ref='+encodeURIComponent(ref)));tree.push(...r);if(r.length<100)break}
    for(const t of tree)if(t.type==='blob')sha.set(t.path,t.sha||t.id||'');treeOk=sha.size>0;
    const have=new Set(fl);for(const f of sha.keys()){if(have.has(f)||/^(data|landing|simulator\/feed|node_modules|\.git)\//.test(f)||/(^|\/)\.env(?!\.example$)/.test(f))continue;extra.add(f)}
    fl=[...fl,...[...extra].slice(0,Math.max(0,450-fl.length))]}catch(e){}
  const keep=(f,v)=>{out[f]=extra.has(f)?{...v,x:1}:v};   /* every repo file is listed, with or without an Owner line */
  const todo=[];for(const f of fl){
    if(treeOk&&!sha.has(f)){if(!extra.has(f))out[f]={gone:1};continue}           /* named in a step but not in the repo */
    const pv=prev[f],h=sha.get(f);if(h&&pv&&pv.h===h&&!pv.gone){const {x,...v}=pv;keep(f,v);continue}
    if(/\.(png|jpe?g|gif|svg|ico|pdf|zip|gz|parquet|csv|xlsx?|pkl|joblib|db|sqlite|lock|woff2?)$/i.test(f)){keep(f,{o:'',...(h?{h}:{})});continue}   /* images and other binary files: listed, not read */
    todo.push(f)}
  const total=todo.length;TK.ownMsg=total?`Reading owner lines: 0 of ${total}…`:'Reading owner lines…';
  const raw=async f=>{const tok=tkGitTok(g),hd={Accept:g.gh?'application/vnd.github.raw':'text/plain'};if(tok)hd[g.gh?'Authorization':'PRIVATE-TOKEN']=g.gh?'Bearer '+tok:tok;
    const r=await fetch(g.gh?g.api+'/contents/'+f.split('/').map(encodeURIComponent).join('/'):g.api+'/repository/files/'+encodeURIComponent(f)+'/raw?ref='+encodeURIComponent(ref),{headers:hd,signal:AbortSignal.timeout?.(15000)});
    if(r.status===401||r.status===404)throw {git:'nf'};if(!r.ok)throw {git:'http'};return (await r.text()).slice(0,8000)};
  const one=async f=>{try{const t=await raw(f),m=/(?:^[ \t]*"?[ \t]*(?:#|\/\/|--|>|\*|<!--)?|·)[ \t]*\**owner:?\**[ \t]*[:=]?[ \t]*(?<=[:=]|:\**[ \t]*)(.+)$/im.exec(t),o=m?m[1].replace(/\\n.*$|",?\s*$/,'').replace(/\*+|-->/g,'').trim():'';
      const cm=/^[ \t]*"?[ \t]*(?:#|\/\/|--|>|\*|<!--)?[ \t]*\**co-?owners?:?\**[ \t]*[:=]?[ \t]*(?<=[:=]|:\**[ \t]*)(.+)$/im.exec(t),co=cm?tkCut(cm[1].replace(/\\n.*$|",?\s*$/,'').replace(/\*+|-->/g,'').trim(),90):'';
      okN++;keep(f,{o:tkCut(o,90),...(co?{co}:{}),...(sha.get(f)?{h:sha.get(f)}:{})})}
    catch(e){if(e?.git==='nf'&&treeOk){if(!extra.has(f))out[f]={gone:1}}else fail++}
    done++;const el=app.querySelector('.tk-ownmsg');TK.ownMsg=`Reading owner lines: ${done} of ${total}…`;if(el)el.textContent=TK.ownMsg};
  /* 12 at a time; each next file starts as soon as one finishes */
  let i=0;await Promise.all(Array.from({length:Math.min(12,total)},async()=>{while(i<total)await one(todo[i++])}));
  TK.ownBusy=false;
  /* could not list the repo and could not read a single file (e.g. a private repo on a device without the token): keep what we had, save and share nothing */
  if(!treeOk&&!okN){const cur=ls.get('amlq-tk-own7-'+tid,null);if(cur&&!Object.values(cur.files||{}).some(v=>v&&!v.gone))ls.del('amlq-tk-own7-'+tid);   /* drop a broken all-"gone" result saved earlier */
    TK.ownMsg=tkGitTok(g)?'Could not read the repository. Check the link and token under Link GitHub / GitLab.':'This device has no GitLab token, so it shows the owners your other device shared. Open the tracker on the device with the token to refresh them.';if(VIEW==='tracker')trackerPage();return}
  if(!Object.keys(out).length&&fl.length)TK.ownMsg='Could not read the repository. Check the link and token under Link GitHub / GitLab.';
  else{ls.set('amlq-tk-own7-'+tid,{day:ovIso(new Date()),files:out});tkShareSoon(tkLoad(),tid);TK.ownMsg=fail?`${fail} files could not be read (rate limit); they'll be checked again automatically.`:''}
  if(VIEW==='tracker')trackerPage()}
async function tkGitGet(g,url){
  const tok=tkGitTok(g),h={Accept:g.gh?'application/vnd.github+json':'application/json'};if(tok)h[g.gh?'Authorization':'PRIVATE-TOKEN']=g.gh?'Bearer '+tok:tok;
  const r=await fetch(url,{headers:h,signal:AbortSignal.timeout?.(15000)});
  if(r.status===401||r.status===404)throw {git:'nf'};
  if(r.status===403||r.status===429)throw {git:'limit'};
  if(!r.ok)throw {git:'http',detail:r.status};
  return r.json();
}
/* one tracker: its new commits (grouped into one step per day) and its open pull / merge requests */
async function tkGitPull(g,p,user,all){
  const have=new Set(all.flatMap(x=>x.steps.flatMap(s=>tkArr(s.commits).map(c=>c.hash.slice(0,7))))),links=new Set(all.flatMap(x=>x.steps.map(s=>s.link).filter(Boolean)));
  /* a person may commit under several names ("Kok Jun Qi, Hub234JQ"): ask for each and put them together */
  const names=user?[...new Set(user.split(',').map(x=>x.trim()).filter(Boolean))].slice(0,4):[''],seen=new Set();let raw=[];
  if(g.gh){
    for(const n of names)raw.push(...tkArr(await tkGitGet(g,g.api+'/commits?per_page=50'+(n?'&author='+encodeURIComponent(n):''))));
  }else{
    /* GitLab /repository/commits ignores ?author= and defaults to default branch only: fetch all branches and filter client-side */
    const glAll=tkArr(await tkGitGet(g,g.api+'/repository/commits?all=true&per_page=100'));
    if(user){
      const nl=names.map(x=>x.toLowerCase().replace(/^@/,''));
      raw=glAll.filter(c=>{
        const hay=[c.author_name,c.author_email,c.committer_name].filter(Boolean).join(' ').toLowerCase();
        return nl.some(n=>hay.includes(n));
      });
    }else raw=glAll;
  }
  raw=raw.filter(c=>{const h=c.sha||c.id;if(!h||seen.has(h))return false;seen.add(h);return true}).sort((a,b)=>String(b.committed_date||b.commit?.author?.date||'').localeCompare(String(a.committed_date||a.commit?.author?.date||'')));
  const list=raw.map(c=>g.gh?{hash:c.sha,msg:c.commit?.message||'',date:(c.commit?.author?.date||'').slice(0,10),who:c.author?.login||c.commit?.author?.name||'',merge:tkArr(c.parents).length>1}:{hash:c.id,msg:c.message||c.title||'',date:(c.committed_date||c.created_at||'').slice(0,10),who:c.author_name||'',merge:tkArr(c.parent_ids).length>1})
    .filter(c=>/^[0-9a-f]{7,40}$/i.test(c.hash)&&!have.has(c.hash.slice(0,7).toLowerCase())&&!c.merge&&!/^merge\b/i.test(c.msg.replace(/^\s*AI[- ]assisted:\s*/i,'')));
  const fresh=list.slice(0,20);
  /* files and the change itself, for the newest commits */
  for(const c of fresh){try{
      if(g.gh){const x=await tkGitGet(g,g.api+'/commits/'+c.hash);c.files=tkArr(x.files).map(f=>({f:f.filename,patch:f.patch||''}))}
      else{const x=await tkGitGet(g,g.api+'/repository/commits/'+c.hash+'/diff?per_page=30');c.files=tkArr(x).map(f=>({f:f.new_path,patch:f.diff||''}))}
    }catch(e){if(e?.git==='limit')break;c.files=[]}}
  /* one step per person per day, at most 10 commits a step (a step keeps 10 commits) */
  const days=new Map();for(const c of fresh.slice().reverse()){const b=c.date+'|'+(user?'':c.who);let i=0;while((days.get(b+'|'+i)||[]).length>=10)i++;const k=b+'|'+i;if(!days.has(k))days.set(k,[]);days.get(k).push(c)}
  const steps=[...days.values()].map(cs=>{const first=l=>String(l).split('\n')[0].trim(),fl=[...new Set(cs.flatMap(c=>tkArr(c.files).map(f=>f.f)))].slice(0,20);
    const big=cs.flatMap(c=>tkArr(c.files)).filter(f=>f.patch).sort((a,b)=>b.patch.length-a.patch.length)[0];
    return {title:tkCut(first(cs[0].msg),90)+(cs.length>1?' (+'+(cs.length-1)+' more)':''),date:cs[0].date,why:'',did:cs.map(c=>tkCut(first(c.msg),300)),result:'',task:tkTask(cs.map(c=>c.msg).join(' ')),
      ...(!user&&cs[0].who?{who:cs[0].who}:{}),commits:cs.map(c=>({hash:c.hash,msg:first(c.msg)})),files:fl,...(big?{code:{file:big.f,lang:'diff',text:big.patch}}:{}),status:'done',fromGit:true}});
  /* open & recently merged pull / merge requests + reviewers & review feedback */
  let updR=0;
  try{
    if(g.gh){
      const prs=tkArr(await tkGitGet(g,g.api+'/pulls?state=open&per_page=30')).filter(x=>!user||names.some(n=>x.user?.login?.toLowerCase()===n.toLowerCase()));
      for(const x of prs){
        if(!x.html_url||links.has(x.html_url))continue;
        const revs=tkArr(x.requested_reviewers).map(r=>'@'+r.login);
        steps.push({title:tkCut(x.title,90),date:(x.created_at||'').slice(0,10),why:'',did:[],result:revs.length?'Reviewers: '+revs.join(', '):'',task:tkTask(x.title),...(!user&&x.user?.login?{who:x.user.login}:{}),link:x.html_url,status:'review'});
      }
    }else{
      const mrs=tkArr(await tkGitGet(g,g.api+'/merge_requests?state=all&order_by=updated_at&per_page=20'));
      const nl=user?names.map(x=>x.toLowerCase().replace(/^@/,'')):[];
      const mineMrs=user?mrs.filter(x=>{const hay=[x.author?.username,x.author?.name].filter(Boolean).join(' ').toLowerCase();return nl.some(n=>hay.includes(n))}):mrs;
      for(const x of mineMrs.slice(0,12)){
        if(!x.web_url)continue;
        const revs=[...new Set(tkArr(x.reviewers).map(r=>r.name||r.username).filter(Boolean))];
        let appr=[],notes=[];
        try{
          const ap=await tkGitGet(g,g.api+'/merge_requests/'+x.iid+'/approvals').catch(()=>null);
          if(ap&&Array.isArray(ap.approved_by))appr=ap.approved_by.map(a=>a.user?.name||a.user?.username).filter(Boolean);
        }catch(e){}
        try{
          const ns=tkArr(await tkGitGet(g,g.api+'/merge_requests/'+x.iid+'/notes?per_page=15').catch(()=>[]));
          notes=ns.filter(n=>!n.system&&n.body).slice(0,5).map(n=>`💬 ${n.author?.name||n.author?.username||'Reviewer'}: ${tkCut(String(n.body).replace(/\s+/g,' ').trim(),180)}`);
        }catch(e){}
        const revBits=[];
        if(appr.length)revBits.push('Approved by: '+appr.join(', '));
        if(revs.length)revBits.push('Reviewers: '+revs.join(', '));
        if(x.merged_by?.name)revBits.push('Merged by: '+x.merged_by.name);
        const resTxt=revBits.join(' · ');
        const st=x.state==='merged'?'done':'review';
        const existing=all.flatMap(a=>a.steps).find(s=>s.link===x.web_url);
        if(existing){
          if((resTxt&&existing.result!==resTxt)||(notes.length&&notes.length>(existing.did||[]).length)||existing.status!==st){
            if(resTxt)existing.result=resTxt;
            if(notes.length)existing.did=notes;
            existing.status=st;updR++;
          }
        }else if(x.state==='opened'||resTxt||notes.length){
          steps.push({title:tkCut('MR: '+x.title,90),date:(x.created_at||'').slice(0,10),why:'',did:notes,result:resTxt,task:tkTask(x.title),...(!user&&(x.author?.name||x.author?.username)?{who:x.author.name||x.author.username}:{}),link:x.web_url,status:st});
        }
      }
    }
  }catch(e){if(e?.git!=='nf')throw e}
  return {steps,n:fresh.length,updR,more:list.length>fresh.length};
}
async function tkGitSync(quiet=false){
  const d=tkLoad(),p=tkCur(d);if(!p||TK_GIT.busy)return;
  const repo=tkRepo(d,p),g=repo&&tkGitInfo(repo);if(!g)return;
  /* a main tracker gets the work of each linked person into their own tracker; with nobody linked it gets everyone's work, tagged by author */
  const top=tkTopOf(d,p),linked=top===p?[...(p.gituser?[p]:[]),...tkKids(d,p).filter(k=>k.gituser)]:[],targets=linked.length?linked:[p];
  TK_GIT.busy=p.id;if(!quiet){TK.msg='';TK.gitHelp=null;trackerPage()}
  const group=[top,...tkKids(d,top)];let addS=0,addC=0,updR=0,more=false,err='';
  for(const t of targets){
    try{const r=await tkGitPull(g,t,t.gituser||'',group);
      const steps=r.steps.map(x=>({id:tkId(),title:x.title||'Commit',date:/^\d{4}-\d{2}-\d{2}$/.test(x.date)?x.date:'',why:'',did:x.did.slice(0,20),result:tkCut(x.result||'',240),task:tkCut(x.task,40),...(x.who?{who:tkCut(x.who,40)}:{}),...tkExtra(x),status:tkSt(x.status)}));
      t.steps.push(...steps);t.gitAt=Date.now();addS+=steps.length;addC+=r.n;updR+=(r.updR||0);more=more||r.more}
    catch(e){if(e?.git==='nf'||e?.git==='limit'){if(!quiet)TK.gitHelp={pid:p.id,kind:e.git};err='Could not get new work: see the steps below.';break}err=e?.git==='nf'?`${g.label} said the repository was not found. If it is private, add a read-only access token under ⋯ → Edit.`:e?.git==='limit'?`${g.label} is limiting requests right now. Try again in an hour, or add an access token under ⋯ → Edit.`:'Could not reach '+g.label+' ('+(e?.detail||errMsg(e))+').';break}
  }
  p.gitAt=Date.now();TK_GIT.busy='';
  if(addS||updR||!err)tkSave(d,p.id);
  const summary=addS||updR?[addS?`Brought in ${tkPlural(addC,'new commit')} / MRs as ${tkPlural(addS,'step')}`:'',updR?`updated ${tkPlural(updR,'MR review')}`:''].filter(Boolean).join(' & ')+' ✓'+(more?' There are older ones too: press again to get more.':''):err?'':'Nothing new since last time.';
  if(!quiet||addS||updR){
    TK.msg=summary+(err?' '+err:'');
    fileResult('Tracker sync',TK.msg);
    if(VIEW==='tracker')trackerPage();
  }
}
/* ⋯ menu: Edit, Download, Delete (Delete asks first in a row under the card) */
const tkMoreMenu=(id,edit,del,more='')=>`<details class="xio tk-more"><summary class="chip" aria-label="More: edit, download or delete" title="More"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg></summary><div class="pf-menu" role="menu">${edit?`<button role="menuitem" data-tk="${edit}" data-tv="${esc(id)}">✏️ Edit</button>`:''}<button role="menuitem" data-tk="dl" data-tv="${esc(id)}">📥 Download (.md)</button>${more}<button role="menuitem" class="del" data-tk="${del}" data-tv="${esc(id)}">🗑 Delete</button></div></details>`;
const tkDelRow=(x,del,id)=>`<div class="tk-delrow" role="alert"><span>Delete “${esc(x.name)}” and its ${tkPlural(x.steps.length,'step')}? This cannot be undone. Download it first to keep a copy.</span><div class="row"><button class="chip tk-arm" data-tk="${del}" data-tv="${esc(id)}">Yes, delete</button><button class="chip" data-tk="list-nodel">Cancel</button></div></div>`;
/* "Project: X · Switch project" under the Tracker heading */
function tkProjLine(n){const pn=tkPname(tkPid());return pn?`Project: <b>${esc(pn)}</b> · its Quiz and Tracker go together. ${n?'':'<button class="chip" data-a="projects">📁 Switch project</button>'}`:'Keep track of what you did and what is left, step by step. Make a project on Project → Switch project to group trackers with their Study.'}
/* a tracker as Markdown in the same layout the importer reads, so a download can be imported again */
function tkToMd(p){
  const M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],day=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||'');return m?`${+m[3]} ${M[m[2]-1]} ${m[1]} – `:''};
  const one=s=>String(s||'').replace(/\s*\n\s*/g,' ').trim();
  let o=`# ${one(p.name)}\n${p.role?'Role: '+one(p.role)+'\n':''}${tkArr(p.team).length?'Team: '+p.team.map(m=>one(m.name)+(m.role?' – '+one(m.role):'')).join('; ')+'\n':''}\n`;
  for(const s of p.steps){o+=`## ${day(s.date)}${one(s.title)}\n`;if(s.who)o+=`Who: ${one(s.who)}\n`;if(s.why)o+=`Why: ${one(s.why)}\n`;for(const x of s.did)o+=`- ${one(x)}\n`;if(s.result)o+=`Result: ${one(s.result)}\n`;
    for(const [k,l] of [['does','What it does'],['affects','Affects'],['fixes','Fixes']])if(s[k])o+=`${l}: ${one(s[k])}\n`;
    if(s.files?.length)o+=`Files: ${s.files.join(', ')}\n`;for(const c of s.commits||[])o+=`Commit: ${c.hash}${c.msg?' '+one(c.msg):''}\n`;if(s.link)o+=`Link: ${s.link}\n`;
    if(s.task)o+=`Task: ${one(s.task).replace(/^Task\s*/i,'')}\n`;o+=`Status: ${TK_STL[tkSt(s.status)]}\n`;
    if(s.code?.text)o+=TK_F3+(s.code.file||s.code.lang||'')+'\n'+s.code.text.replace(/^(\s*)(```|~~~)/gm,'$1 $2')+'\n'+TK_F3+'\n';o+='\n'}
  for(const sec of [...new Set(p.todo.map(t=>t.section||'To do'))]){o+=`## To do: ${one(sec)}\n`;for(const t of p.todo.filter(t=>(t.section||'To do')===sec)){o+=`- [${t.done?'x':' '}] ${one(t.text)}\n`;if(t.note)o+=`  - ${one(t.note)}\n`}o+='\n'}
  return o;
}
function tkDownload(p){
  const filename=(p.name.replace(/[\\/:*?"<>|]+/g,' ').trim()||'tracker')+'.md';
  saveFile(filename,tkToMd(p),'text/markdown;charset=utf-8','Tracker export');
}
function tkFormHTML(p){
  const d=tkLoad(),own=p?.repo||'',inh=p&&!own?tkRepo(d,p):'',g=tkGitInfo(own||inh),hasTok=!!(g&&tkGitTok(g)),gitOpen=!!(own||inh||p?.gituser),team=tkArr(p?.team);
  const tokLinks=g?`<a href="${esc(tkTokUrl(g))}" target="_blank" rel="noopener noreferrer">Make a ${g.label} token ↗</a>`:`<a href="${esc(tkTokUrl({gh:true}))}" target="_blank" rel="noopener noreferrer">GitHub token ↗</a> · <a href="${esc(tkTokUrl({gh:false,host:'gitlab.com'}))}" target="_blank" rel="noopener noreferrer">GitLab token ↗</a>`;
  return `<div class="gap"></div><form class="zone tk-form" id="tk-pform"><h3>${p?'Edit tracker':'New tracker'}</h3><div class="row field-row" style="margin-top:10px"><label class="field">Name<input id="tk-fname" type="text" maxlength="80" required value="${esc(p?.name||'')}" placeholder="e.g. AIM ShopSphere"></label><label class="field">Label<input id="tk-frole" type="text" maxlength="60" value="${esc(p?.role||'')}" placeholder="Optional, e.g. Front end"></label>${p?tkProjSelect(p.proj):''}${tkParentSelect(p)}</div>
    <details class="tk-fsec"${gitOpen?' open':''}><summary>🔗 Link GitHub or GitLab <span class="mut">optional · brings in commits and merge requests</span></summary>
      <label class="field">Repository link<input id="tk-frepo" type="url" maxlength="220" value="${esc(own)}" placeholder="${inh?esc('Uses '+tkTopOf(d,p).name+'’s: '+inh.replace(/^https:\/\//,'')):'https://gitlab.com/group/project'}"></label>
      <div class="row field-row"><label class="field">Whose work<input id="tk-fgituser" type="text" maxlength="120" value="${esc(p?.gituser||'')}" placeholder="Username or commit name, e.g. jane123, Jane Tan" title="Several names: put commas between" autocomplete="off"></label>
      <label class="field">Access token<input id="tk-ftoken" type="password" maxlength="200" autocomplete="off" placeholder="${hasTok?'Saved on this device · type to replace, a space to remove':'Private repo only: paste a read-only token'}"></label></div>
      <ol class="tk-how"><li><b>Public repo:</b> paste the link. That’s all.</li><li><b>Private repo:</b> ${tokLinks}, tick <b>read_api</b> (GitLab) or <b>Contents + Pull requests: read</b> (GitHub), then paste it above. It stays on this device only.</li><li>Save, then press <b>🔄 Get new work</b> on the tracker.</li></ol>
    </details>
    <details class="tk-fsec"${team.length?' open':''}><summary>👥 Team list <span class="mut">optional · one per line: Name – Role</span></summary>
      <textarea id="tk-fteam" rows="3" maxlength="2000" aria-label="Team, one per line: Name – Role" placeholder="Alex – Frontend&#10;Sam – Backend">${esc(team.map(m=>m.name+(m.role?' – '+m.role:'')).join('\n'))}</textarea>
    </details>
    <div class="row" style="margin-top:14px"><button class="btn">${p?'Save':'Create'}</button><button type="button" class="btn alt" data-tk="form-cancel">Cancel</button></div></form>`;
}
/* Edit / New form: which main tracker this one sits under (new trackers go under the project's main tracker) */
function tkParentSelect(p){
  const d=tkLoad();if(p&&tkKids(d,p).length&&tkIsTop(d,p))return '';
  const tops=tkMine(d).filter(x=>tkIsTop(d,x)&&x.id!==p?.id);if(!tops.length)return '';
  const cur=p?(tkIsTop(d,p)?'':p.parent):tkMainOf(d)?.id||'';
  return `<label class="field">Part of<select id="tk-fpar"><option value="">Nothing (a main tracker)</option>${tops.map(x=>`<option value="${esc(x.id)}"${x.id===cur?' selected':''}>${esc(x.name)}</option>`).join('')}</select></label>`;
}
/* Edit form: which project the tracker belongs to */
function tkProjSelect(cur){
  let ids=[];try{ids=[...(AMLON?['aml']:[]),...PROJS.map(x=>x.id)]}catch(e){}
  if(!ids.length)return '';
  const has=cur&&ids.includes(cur);
  return `<label class="field">Project<select id="tk-fproj">${has?'':'<option value="" selected>Not in a project</option>'}${ids.map(id=>`<option value="${esc(id)}"${id===cur?' selected':''}>${esc(tkPname(id))}</option>`).join('')}</select></label>`;
}
function tkChecklistGroups(p){
  const metadata=new Map(tkArr(p.checklist?.sections).map(section=>[section.name,section]));
  const groups=new Map();
  for(const item of tkArr(p.todo)){
    const name=item.section||'To do';
    if(!groups.has(name)){
      const meta=metadata.get(name);
      groups.set(name,{name,due:meta?.due||'',weight:meta?.weight,items:[],done:0});
    }
    const group=groups.get(name);
    group.items.push(item);
    if(item.done)group.done++;
  }
  return [...groups.values()];
}
function tkChecklistDeadline(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))return '';
  return Number.isNaN(new Date(value).getTime())?'':value;
}
function tkChecklistProgress(p,groups,actions=''){
  const total=tkArr(p.todo).length,done=groups.reduce((n,g)=>n+g.done,0);
  const weights=groups.reduce((n,g)=>n+(Number.isFinite(g.weight)&&g.weight>0?g.weight:0),0);
  const progress=weights?groups.reduce((n,g)=>n+(g.weight>0?g.weight*g.done/g.items.length:0),0)/weights:total?done/total:0;
  const percent=Math.round(progress*100),deadline=tkChecklistDeadline(p.checklist?.deadline);
  let timing='';
  if(deadline){
    const due=new Date(deadline),ms=due-Date.now();
    const hours=Math.ceil(ms/3600000),days=Math.ceil(ms/86400000);
    const left=ms<0?'Deadline passed':hours<1?'Due now':hours<=24?`${hours} hr left`:`${days} days left`;
    timing=`<p class="mut tk-check-deadline">Due <time datetime="${esc(deadline)}">${esc(due.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}))}</time> · ${left}</p>`;
  }
  return `<section class="zone tk-check-progress"><div class="row"><b>${done} of ${total} done</b><span class="mut">${percent}%${weights?' · Effort-weighted':''}</span>${actions}</div>
    <div class="bar tk-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}" aria-label="${weights?'Effort-weighted checklist progress':'To-do progress'}"><i style="width:${percent}%"></i></div>
    ${timing}${p.checklist?.summary?`<p class="mut tk-check-deadline">${esc(p.checklist.summary)}</p>`:''}</section>`;
}
function tkChecklistGroupLabel(group){
  return esc([`${group.done} of ${group.items.length} done`,group.due,
    Number.isFinite(group.weight)?`Weight ${group.weight}`:''].filter(Boolean).join(' · '));
}
function tkTodoInstructions(item){
  const steps=tkArr(item.instructions);
  return steps.length?`<details class="tk-todo-steps"><summary>Show steps (${steps.length})</summary><ol>${steps.map(step=>`<li>${esc(step)}</li>`).join('')}</ol></details>`:'';
}
function tkChecklistSettings(p,groups){
  return `<details class="zone tk-check-config"><summary>Checklist settings</summary>
    <form id="tk-check-config">
      <label class="field">Assignment deadline<input type="datetime-local" name="deadline" value="${esc(tkChecklistDeadline(p.checklist?.deadline))}"></label>
      ${groups.length?'<p class="mut">Give sections relative effort weights. A weight of zero keeps a section out of the weighted total.</p>':''}
      ${groups.map((g,i)=>`<fieldset class="tk-check-fields"><legend>${esc(g.name)}</legend>
        <label class="field">Target<input name="due-${i}" maxlength="80" value="${esc(g.due)}" placeholder="e.g. 12 Dec"></label>
        <label class="field">Weight<input name="weight-${i}" type="number" min="0" max="1000" step="any" value="${Number.isFinite(g.weight)?g.weight:''}"></label>
      </fieldset>`).join('')}
      <div class="row"><button class="btn" type="submit">Save checklist settings</button></div>
    </form></details>`;
}
/* Import the standalone checklist's data literals. Never load its markup or run its script. */
function tkReadChecklistHTML(source){
  const raw=source.match(/\bvar\s+GROUPS\s*=\s*(\[[\s\S]*?\])\s*;\s*var\s+KEY\s*=\s*"([a-z0-9_-]{1,64})"\s*;/i);
  if(!raw)throw new Error('This file does not contain a supported HTML checklist.');
  const json=raw[1].replace(/"(?:\\.|[^"\\])*"|([a-zA-Z_][\w]*)\s*:/g,(part,key)=>key?JSON.stringify(key)+':':part);
  const groups=JSON.parse(json);
  if(!Array.isArray(groups)||!groups.length||groups.length>40)throw new Error('The checklist has no usable sections.');
  const ids=new Set(),sections=[],todo=[];
  for(const g of groups){
    if(typeof g?.name!=='string'||!g.name.trim()||!Array.isArray(g.items))continue;
    const name=tkCut(g.name.trim(),60);
    if(sections.some(section=>section.name===name))throw new Error('Use a different name for each checklist section.');
    sections.push({name,due:tkCut(typeof g.due==='string'?g.due.trim():'',80),
      ...(Number.isFinite(g.weight)&&g.weight>=0&&g.weight<=1000?{weight:g.weight}:{})});
    for(const item of g.items){
      if(typeof item?.id!=='string'||!/^[a-z0-9_-]{1,64}$/i.test(item.id)||typeof item.t!=='string'||!item.t.trim())continue;
      if(ids.has(item.id)||todo.length>=300)throw new Error('The checklist has duplicate IDs or over 300 tasks.');
      ids.add(item.id);
      todo.push({id:'checklist:'+item.id,text:tkCut(item.t.trim(),300),section:name,
        note:tkCut(typeof item.h==='string'?item.h.trim():'',500),
        instructions:tkArr(item.d).filter(step=>typeof step==='string'&&step.trim()).slice(0,24).map(step=>tkCut(step.trim(),600)),
        done:item.done===true});
    }
  }
  if(!todo.length)throw new Error('The checklist has no tasks that can be imported.');
  const text=(pattern,fallback='')=>tkCut((source.match(pattern)?.[1]||fallback).replace(/<[^>]*>/g,'').trim(),180);
  const due=source.match(/new Date\(\s*(\d{4}),\s*(\d{1,2}),\s*(\d{1,2}),\s*(\d{1,2}),\s*(\d{1,2})(?:,\s*\d{1,2})?\s*\)\s*-\s*new Date\(\)/);
  const pad=n=>String(n).padStart(2,'0');
  const deadline=due?tkChecklistDeadline(`${due[1]}-${pad(Number(due[2])+1)}-${pad(due[3])}T${pad(due[4])}:${pad(due[5])}`):'';
  return {name:tkCut(text(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i,'Imported checklist'),80),
    checklist:{source:raw[2],deadline,summary:text(/<p\s+class=["']sub["'][^>]*>([\s\S]*?)<\/p>/i),sections},todo};
}
