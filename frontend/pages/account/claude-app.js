/* ---------- claude.ai version: progress saved in the viewer's own claude.ai account ---------- */
const cenc=k=>k.replace(/[^A-Za-z0-9-]/g,c=>'_'+c.charCodeAt(0).toString(16)+'_'),cdec=k=>k.replace(/_([0-9a-f]+)_/g,(m,h)=>String.fromCharCode(parseInt(h,16)));
function cdocs(snap){const a=Array.isArray(snap)?snap:(snap&&(snap.docs||snap.rows||snap.items||snap.data))||[];
  return (Array.isArray(a)?a:[]).map(d=>{const id=d.id||d.key||(d.ref&&d.ref.id)||String(d.path||'').split('/').pop();let v=typeof d.data==='function'?d.data():(d.data!==undefined?d.data:(d.value!==undefined?d.value:d));return {id:cdec(String(id||'')),v}}).filter(x=>x.id&&x.v&&typeof x.v==='object')}
async function cdbPush(){
  if(!CDB.on||CDB.busy)return;CDB.busy=true;const keys=[...SY.queue];SY.queue.clear();const t=Date.now();let n=0,bad=0;
  const put=async(id,obj)=>{try{await CDB.col.doc(cenc(id)).set(obj);n++;return true}catch(e){bad++;return false}};
  for(const k of keys){
    if(!syncable(k))continue;
    if(k===PKEY){const arr=lsr(PKEY,[]),seen=new Set();
      for(const p of arr){if(!p||!p.id)continue;seen.add(p.id);let j=JSON.stringify(p);if(j.length>400000)j=JSON.stringify(Object.assign({},p,{files:{}}));
        if(SY.pushed['proj~'+p.id]===j)continue;if(await put('proj~'+p.id,{v:j,t,dev:SDEV})){SY.pushed['proj~'+p.id]=j;finishProjectRestore(p.id)}}
      for(const x of Object.keys(SY.pushed).filter(x=>x.startsWith('proj~')&&!seen.has(x.slice(5)))){if(await put(x,{del:true,t,dev:SDEV}))delete SY.pushed[x]}
      continue}
    const v=localStorage.getItem(k);if(SY.pushed[k]===v)continue;
    if(await put(k,v==null?{del:true,t,dev:SDEV}:{v,t,dev:SDEV})){SY.pushed[k]=v;syncSent(k,v)}else SY.queue.add(k);
  }
  CDB.busy=false;
  if(bad){syncStatus('Could not save to your claude.ai account. Will retry.');clearTimeout(SY.timer);SY.timer=setTimeout(syncPush,15000)}
  else if(n)syncStatus('Saved to your claude.ai account ✓ '+new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}));
  if(SY.queue.size){clearTimeout(SY.timer);SY.timer=setTimeout(syncPush,2500)}
}
async function cdbStart(){
  if(!(window.claude&&window.claude.use))return;
  let db=null,user=null;try{[db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')])}catch(e){}
  if(!db||!user){syncStatus('Open this page signed in to claude.ai to keep your progress on every device.');return}
  let uid='';try{uid=await user.id()}catch(e){}
  if(!uid){syncStatus('Could not tell who is signed in, so progress stays on this device.');return}
  CDB.col=db.collection('data/users/'+uid);syncStatus('Loading your saved progress…');
  const first=async list=>{
    const remote={},ch=[];list.forEach(d=>{remote[d.id]=d.v});
    for(const id in remote){const r=syncApply(id,remote[id]);if(r)ch.push(r)}
  if(ovRecoverOrphanProjects())ch.push('proj');
    CDB.on=true;const m=lsr(SMETA,{});
    for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!syncable(k))continue;if(k===PKEY){SY.queue.add(k);continue}const r=remote[k];if(!r||(m[k]||0)>(r.t||0))SY.queue.add(k)}
    SY.queue.add(PKEY);await cdbPush();
    if(ch.includes(AKEY)&&(lsr(AKEY,'aml')!==(PROJ?PROJ.id:'aml'))){location.reload();return}
    syncRefresh(ch);if(/Loading/.test(SY.status))syncStatus('Saved to your claude.ai account ✓');
    if(VIEW==='settings')settings();
  };
  const onSnap=snap=>{const list=cdocs(snap);
    if(CDB.first){CDB.first=false;clearTimeout(CDB.tm);first(list);return}
    const c=[];list.forEach(d=>{if(d.v.dev===SDEV)return;const r=syncApply(d.id,d.v);if(r)c.push(r)});
    if(c.length){syncRefresh(c);syncStatus('Updated from your other device ✓')}};
  CDB.tm=setTimeout(()=>{if(CDB.first)syncStatus('Saving to your claude.ai account is slow right now. Your progress is kept on this device.')},10000);
  try{CDB.unsub=CDB.col.onSnapshot(onSnap,e=>syncStatus('Could not load saved progress ('+((e&&e.message)||'error')+').'))}
  catch(e){try{onSnap(await CDB.col.get())}catch(x){syncStatus('Could not load saved progress.')}}
}
function syncStop(){syncKnownNew={};if(SY.unsub)SY.unsub();SY.unsub=null;SY.queue.clear();SY.pushed={};SY.projectDeletes.clear()}
function syncLoad(){
  if(SY.ready||!FIREBASE)return Promise.resolve();
  return syncLoad.pending??=(loadSync().finally(()=>{syncLoad.pending=null}));
}
async function loadSync(){
  SY.loading=true;
  try{
    const [a,au,fs]=await Promise.all(['firebase-app.js','firebase-auth.js','firebase-firestore.js'].map(f=>import(SYNC_SDK+f)));
    const fapp=a.initializeApp(FIREBASE);SY.au=au;SY.fs=fs;SY.db=fs.getFirestore(fapp);
    // One fixed storage place. getAuth() first moved the sign-in to another store and back on every load, which showed the sign-in page in other open tabs.
    try{SY.auth=au.initializeAuth(fapp,{persistence:[au.browserLocalPersistence,au.indexedDBLocalPersistence,au.browserSessionPersistence],popupRedirectResolver:au.browserPopupRedirectResolver})}
    catch{SY.auth=au.getAuth(fapp)}
    SY.ready=true;
    au.onAuthStateChanged(SY.auth,handleGoogleSession);
    au.getRedirectResult(SY.auth).catch(e=>syncStatus('Sign-in failed ('+(e.code||'error')+').'));
  }catch(e){syncStatus('Could not reach your account. Check your internet.')}
  SY.loading=false;if(VIEW==='settings')settings();
}
