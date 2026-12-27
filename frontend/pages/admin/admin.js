/* ---------- Admin: roles live in Firestore (admins/{uid}); the rules in backend/database/admin.rules enforce them ---------- */
/* Four account types. Super admin = the owner UID set by hand in Firebase (restrictedAnimeControl/manager); admin = admins/{uid};
   user = any signed-in Google account; guest = signed out or a live-game nickname (anonymous). */
const ROLE_LABEL={superadmin:'Super admin',admin:'Admin',user:'User',guest:'Guest'};
function accountRole(){try{if(!SY.user||SY.user.isAnonymous)return 'guest';if(ISADMIN&&ANIME_MANAGER)return 'superadmin';return ISADMIN?'admin':'user'}catch(e){return 'guest'}}
/* Private owner links live in Firestore (ownerConfig/links), locked to superadmin in firestore.rules.
   No private URLs are stored in index.html or GitHub. Optionally links local docs/owner-links-backup.json for auto-sync. */
let OWNER_LINKS=[];
const OWNL={q:'',cat:'all',shut:new Set(ls.get('amlq-ownl-shut',[])),loaded:false,loading:false,syncing:false,err:'',msg:'',fileName:ls.get('amlq-ownl-file','')};
const ownHost=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return ''}};
function ownNormalizeGroups(arr){
  if(!Array.isArray(arr))return [];
  return arr.slice(0,20).map(g=>({
    k:String(g?.k||'other').slice(0,24),
    ic:String(g?.ic||'🔗').slice(0,8),
    t:String(g?.t||'Links').slice(0,60),
    items:(Array.isArray(g?.items)?g.items:[]).map(it=>Array.isArray(it)
      ?{l:String(it[0]||''),u:String(it[1]||''),d:String(it[2]||'')}
      :{l:String(it?.l||''),u:String(it?.u||''),d:String(it?.d||'')}).filter(it=>it.l&&/^https?:\/\//i.test(it.u))
  })).filter(g=>g.items.length);
}
async function ownerLinksSave(groups){
  if(accountRole()!=='superadmin'||!SY.db||!SY.fs)return false;
  const clean=ownNormalizeGroups(groups);
  await SY.fs.setDoc(SY.fs.doc(SY.db,'ownerConfig','links'),{groups:clean,updatedAt:SY.fs.serverTimestamp()});
  OWNER_LINKS=clean;OWNL.loaded=true;OWNL.err='';
  return true;
}
async function ownerLinksSyncFile(quiet=false){
  if(OWNL.syncing||typeof lfGetHandle!=='function')return false;
  const h=await lfGetHandle('owner-links-file').catch(()=>null);
  if(!h)return false;
  OWNL.syncing=true;
  try{
    let perm=await h.queryPermission?.({mode:'read'}).catch(()=>'prompt');
    if(perm!=='granted'&&!quiet)perm=await h.requestPermission?.({mode:'read'}).catch(()=>'denied');
    if(perm!=='granted'){OWNL.syncing=false;return false}
    OWNL.fileName=h.name||'owner-links-backup.json';ls.set('amlq-ownl-file',OWNL.fileName);
    const f=await h.getFile();
    const parsed=JSON.parse(await f.text());
    const arr=ownNormalizeGroups(Array.isArray(parsed)?parsed:(Array.isArray(parsed?.groups)?parsed.groups:[]));
    if(arr.length&&JSON.stringify(arr)!==JSON.stringify(OWNER_LINKS)){
      await ownerLinksSave(arr);
      OWNL.msg=`Auto-synced ${arr.reduce((n,g)=>n+g.items.length,0)} links from ${OWNL.fileName} ✓`;
    }else if(!quiet){
      OWNL.msg=`Up to date with ${OWNL.fileName} ✓`;
    }
    return true;
  }catch(e){
    if(!quiet)OWNL.err=e?.message||'Could not read linked JSON file.';
    return false;
  }finally{
    OWNL.syncing=false;
    if(VIEW==='admin'&&ADM.tab==='links'&&typeof adminPage==='function')adminPage();
  }
}
async function ownerLinksPickFile(){
  if(typeof window.showOpenFilePicker==='function'){
    try{
      const [h]=await window.showOpenFilePicker({multiple:false,types:[{description:'JSON',accept:{'application/json':['.json']}}]});
      if(!h)return;
      if(typeof lfSaveHandle==='function')await lfSaveHandle('owner-links-file',h);
      OWNL.fileName=h.name||'owner-links-backup.json';ls.set('amlq-ownl-file',OWNL.fileName);
      await ownerLinksSyncFile(false);
    }catch(e){if(e?.name!=='AbortError'){OWNL.err=e?.message||'Could not link file.';if(typeof adminPage==='function')adminPage()}}
    return;
  }
  document.getElementById('own-import-file')?.click();
}
async function ownerLinksUnlinkFile(){
  if(typeof lfDelHandle==='function')await lfDelHandle('owner-links-file').catch(()=>{});
  OWNL.fileName='';ls.del('amlq-ownl-file');OWNL.msg='Unlinked local JSON file.';
  if(typeof adminPage==='function')adminPage();
}
async function ownerLinksLoad(force=false){
  if(OWNL.loading||(OWNL.loaded&&!force))return;
  if(accountRole()!=='superadmin'||!SY.db||!SY.fs)return;
  OWNL.loading=true;OWNL.err='';
  try{
    const snap=await SY.fs.getDoc(SY.fs.doc(SY.db,'ownerConfig','links'));
    OWNER_LINKS=snap.exists()?ownNormalizeGroups(snap.data()?.groups):[];
    OWNL.loaded=true;
    // Silently auto-sync from linked local JSON file if permission is already granted
    void ownerLinksSyncFile(true);
  }catch(e){
    OWNL.err=e?.code==='permission-denied'
      ?'Firestore rules for ownerConfig/links are not published yet. Paste backend/database/firestore.rules into Firebase Console → Firestore → Rules and click Publish.'
      :(e?.message||'Could not load private Owner links.');
  }finally{
    OWNL.loading=false;
    if(VIEW==='admin'&&ADM.tab==='links'&&typeof adminPage==='function')adminPage();
  }
}
function ownerLinksPanel(){
  const total=OWNER_LINKS.reduce((n,g)=>n+g.items.length,0);
  const chip=(k,l,n)=>`<button class="chip${OWNL.cat===k?' on':''}" aria-pressed="${OWNL.cat===k}" data-a="ownl-cat" data-v="${k}">${l} <span class="own-n">${n}</span></button>`;
  const row=it=>`<li class="own-row" data-k="${esc((it.l+' '+it.d+' '+ownHost(it.u)).toLowerCase())}"><a href="${esc(it.u)}" target="_blank" rel="noopener noreferrer"><span class="own-badge" aria-hidden="true">${esc(ownHost(it.u).charAt(0).toUpperCase())}</span><span class="own-txt"><b>${esc(it.l)}</b><span class="mut">${esc(it.d)}</span><small>${esc(ownHost(it.u))}</small></span><span class="own-go" aria-hidden="true">↗</span></a><button class="own-copy" data-a="ownl-copy" data-v="${esc(it.u)}" title="Copy link" aria-label="Copy link for ${esc(it.l)}">⧉</button></li>`;
  const groups=OWNER_LINKS.filter(g=>OWNL.cat==='all'||OWNL.cat===g.k).map(g=>`<details class="own-grp" data-g="${esc(g.k)}"${OWNL.shut.has(g.k)&&!OWNL.q?'':' open'}><summary><span>${esc(g.ic)} ${esc(g.t)}</span><span class="own-n">${g.items.length}</span></summary><ul>${g.items.map(row).join('')}</ul></details>`).join('');
  const canLink=typeof window.showOpenFilePicker==='function';
  const syncBar=canLink?`<div class="lf-bar" style="margin-bottom:12px">
    <div style="min-width:0;flex:1">
      <b style="font-size:13.5px">${OWNL.fileName?`Linked links file: ${esc(OWNL.fileName)}`:'Link local JSON for auto-update'}</b>
      <div class="lf-path">${OWNL.fileName?'Auto-syncs changes to Firestore whenever you open this tab':'Default: LockInLah/docs/owner-links-backup.json'}</div>
    </div>
    <div class="lf-bar-acts">
      ${OWNL.fileName?`<button type="button" class="btn alt ov-hico" id="own-sync-btn" title="Sync now" aria-label="Sync now"${OWNL.syncing?' disabled':''}>${ic('refresh')}</button>`:''}
      <button type="button" class="btn alt ov-hico" id="own-link-btn" title="${OWNL.fileName?'Change linked JSON file':'Link local JSON file'}" aria-label="Link local JSON file">${ic('folder')}</button>
      ${OWNL.fileName?`<button type="button" class="btn alt ov-hico" id="own-unlink-btn" title="Unlink JSON file" aria-label="Unlink JSON file">✕</button>`:''}
    </div>
  </div>`:'';
  return `<div class="adm-directory-head"><div><h3>🔐 Owner links</h3><p class="mut">Stored privately in Firestore (super admin only) · ${total} link${total===1?'':'s'} in ${OWNER_LINKS.length} group${OWNER_LINKS.length===1?'':'s'}</p></div>
      <input class="adm-q" id="own-q" type="search" placeholder="Search links" aria-label="Search links" value="${esc(OWNL.q)}">
      <input type="file" id="own-import-file" accept=".json,application/json" hidden>
    </div>
    ${syncBar}
    ${OWNL.loading?'<p class="mut" style="padding:12px 0">Loading private links from Firestore…</p>':OWNL.err?`<div class="card" style="padding:12px 14px;border-color:rgba(239,68,68,.45);margin-bottom:10px"><b style="color:#f87171">Could not read Firestore</b><p class="mut" style="margin:4px 0 0;font-size:12.5px">${esc(OWNL.err)}</p></div>`:''}
    ${OWNER_LINKS.length?`<div class="row own-cats" role="group" aria-label="Filter by group">${chip('all','All',total)}${OWNER_LINKS.map(g=>chip(g.k,esc(g.ic)+' '+esc(g.t),g.items.length)).join('')}</div>
    <div class="own-grid" id="own-grid">${groups}</div>`:(!OWNL.loading&&!OWNL.err?'<div class="card" style="padding:16px;text-align:center"><p class="mut" style="margin:0">No private links stored in Firestore yet. Click the folder icon above to link <code>docs/owner-links-backup.json</code>.</p></div>':'')}
    <p class="mut own-none" id="own-none" hidden>No links match.</p><p class="mut" role="status" id="own-msg">${esc(OWNL.msg)}</p>`;
}
function ownerLinksMount(){
  if(!OWNL.loaded&&!OWNL.loading)void ownerLinksLoad();
  else if(OWNL.loaded&&OWNL.fileName&&!OWNL.syncing)void ownerLinksSyncFile(true);
  document.getElementById('own-sync-btn')?.addEventListener('click',()=>void ownerLinksSyncFile(false));
  document.getElementById('own-link-btn')?.addEventListener('click',()=>void ownerLinksPickFile());
  document.getElementById('own-unlink-btn')?.addEventListener('click',()=>void ownerLinksUnlinkFile());
  const impFile=document.getElementById('own-import-file');
  if(impFile){
    impFile.onchange=async()=>{
      const f=impFile.files?.[0];if(!f)return;
      try{
        const parsed=JSON.parse(await f.text());
        const arr=Array.isArray(parsed)?parsed:(Array.isArray(parsed?.groups)?parsed.groups:[]);
        const ok=await ownerLinksSave(arr);
        OWNL.msg=ok?`Saved ${OWNER_LINKS.reduce((n,g)=>n+g.items.length,0)} links privately to Firestore!`:'Import failed.';
      }catch(e){OWNL.err=e?.message||'Invalid JSON file.'}
      if(typeof adminPage==='function')adminPage();
    };
  }
  const q=document.getElementById('own-q'),grid=document.getElementById('own-grid');if(!q||!grid)return;
  const apply=()=>{const t=OWNL.q.trim().toLowerCase();let any=0;grid.querySelectorAll('.own-grp').forEach(g=>{let n=0;g.querySelectorAll('.own-row').forEach(r=>{const ok=!t||r.dataset.k.includes(t);r.hidden=!ok;if(ok)n++});g.hidden=!n;if(t&&n)g.open=true;any+=n});const none=document.getElementById('own-none');if(none)none.hidden=!!any||!OWNER_LINKS.length};
  q.addEventListener('input',()=>{OWNL.q=q.value;apply()});
  grid.querySelectorAll('.own-grp').forEach(g=>g.addEventListener('toggle',()=>{if(OWNL.q)return;g.open?OWNL.shut.delete(g.dataset.g):OWNL.shut.add(g.dataset.g);ls.set('amlq-ownl-shut',[...OWNL.shut])}));
  apply();
}
/* ISADMIN and ADM are declared at the top of the page script (whole-page/body.html), so start-up code can read them safely */
ISADMIN=false;ADM={busy:false,rows:null,admins:new Set(),msg:'',show:false};
function mediaDeniedHTML(name){
  const u=SY.user,em=String(u?.email||''),m=em?em[0]+'•••'+em.slice(em.indexOf('@')):'';
  return `<section class="zone feat-off"><h2>Admin only</h2><p class="mut">${esc(name)} is only for admins and people an admin allows.</p>
    <p class="mut" style="font-size:13px">${u&&!u.isAnonymous?'Signed in as <b>'+esc(m||'this account')+'</b>. If an admin added you, check this is the same Google account.':'You are not signed in. Sign in with the account an admin added.'}</p>
    <div class="row" style="justify-content:center;gap:8px"><button class="btn" data-a="media-recheck">Check again</button><button class="btn alt" data-a="overview">Back to Project</button></div></section>`;
}
async function adminCheck(){
  ISADMIN=false;ANIME_MANAGER=false;MEDIA_VIEWER=false;
  document.body.classList.remove('is-admin','can-media');
  const {user,fs,db}=SY;if(!user||!fs)return;
  for(let t=0;t<3;t++){try{ISADMIN=(await fs.getDoc(fs.doc(db,'admins',user.uid))).exists();break}catch{await new Promise(r=>setTimeout(r,1500*(t+1)))}}
  if(!ISADMIN){try{MEDIA_VIEWER=(await fs.getDoc(fs.doc(db,'mediaViewers',user.uid))).exists()}catch{}
    if(MEDIA_VIEWER){updateNavigation();if(VIEW==='games')gamesPage()}}
  document.body.classList.toggle('is-admin',!!ISADMIN);document.body.classList.toggle('can-media',canMediaAdmin());
  if(canMediaAdmin())areaRights();
  if(ISADMIN){
    lapStart?.();
    updateNavigation();
    if(VIEW==='games')gamesPage();
    else if(VIEW==='manga')mangaPage();
    else if(VIEW==='anime-watch')animeWatchPage();
    try{
      const manager=(await fs.getDocFromServer(fs.doc(db,'restrictedAnimeControl','manager'))).data();
      ANIME_MANAGER=SY.user===user&&manager?.uid===user.uid;
    }catch{}
  }
  if(VIEW==='settings')settings();
  if(ANIME_MANAGER){
    awWatchHostedSync();
    mgWatchOtherSync();
    updateNavigation();areaRights();
    if(VIEW==='games')gamesPage();
    checkDailyFolderSync();
    const resume=mobileNav.matches&&watchResumeState(user.uid);
    if(resume&&!watchLive&&!document.hidden)watchLiveJoin('',true,resume);
    if(VIEW==='admin'){
      adminPage();
    }else if(VIEW==='manga')mangaPage();
    else if(!restoreUnlimitedQuiz())redrawAnimeTabs();
  }
}
async function memberPing(){
  const user=SY.user;
  if(!user||!SY.fs||user.isAnonymous)return;
  memberPing.at=Date.now();
  try{await SY.fs.setDoc(memberRef(user.uid),{email:maskEmail(user.email),lastSeen:SY.fs.serverTimestamp()},{merge:true})}
  catch{}
}
