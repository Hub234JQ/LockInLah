/* A phone and a laptop for tests: the real saving code (live-sync, merge-changes, sign-in) runs in its own small page, on a made-up browser store and a made-up database. Nothing real is touched. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'../frontend/pages',f),'utf8');
const part=(f,from,to)=>{const s=read(f),a=s.indexOf(from),b=s.indexOf(to,a);if(a<0||b<0)throw Error('not found in '+f+': '+from);return s.slice(a,b)};
const copy=x=>JSON.parse(JSON.stringify(x));
const tick=(ms=0)=>new Promise(r=>ms?setTimeout(r,ms):setImmediate(r)); // setImmediate: a 0 ms timer waits about 15 ms on Windows

/* The database: one list of documents all devices share */
function cloud(){
  const docs=new Map(),watchers=new Set();let writes=0;
  const tell=()=>watchers.forEach(w=>w());
  return {docs,watchers,tell,get writes(){return writes},put(p,v){writes++;if(v==null)docs.delete(p);else docs.set(p,copy(v))},
    kv:(uid,id)=>docs.get(`users/${uid}/kv/${id}`)};
}
/* What the page calls: the same names as Firestore. net.on=false is "no internet" */
function firestore(db,net){
  const offline=()=>Object.assign(Error('offline'),{code:'unavailable'}),up=()=>{if(!net.on)throw offline();if(net.fail)throw Object.assign(Error(net.fail),{code:net.fail})};
  const snap=(p,cache)=>({id:p.split('/').pop(),ref:{path:p},exists:()=>db.docs.has(p),data:()=>db.docs.has(p)?copy(db.docs.get(p)):undefined,metadata:{fromCache:!!cache,hasPendingWrites:false}});
  const list=(q,cache)=>{
    if(cache)return {docs:[],empty:true,forEach:()=>{},metadata:{fromCache:true}};
    const rows=[...db.docs.keys()].filter(p=>p.startsWith(q.path+'/')&&!p.slice(q.path.length+1).includes('/')&&q.where.every(([f,op,v])=>op==='>'?db.docs.get(p)[f]>v:db.docs.get(p)[f]===v));
    const docs=rows.slice(0,q.max||1e9).map(p=>snap(p));return {docs,empty:!docs.length,forEach:f=>docs.forEach(f),metadata:{fromCache:false}};
  };
  const F={doc:(_,...p)=>({path:p.join('/')}),collection:(_,...p)=>({path:p.join('/'),where:[]}),where:(...w)=>({w}),limit:n=>({n}),
    query:(c,...x)=>({path:c.path,where:[...c.where,...x.filter(y=>y.w).map(y=>y.w)],max:x.find(y=>y.n)?.n}),serverTimestamp:()=>Date.now(),
    getDoc:async r=>{await tick();up();return snap(r.path,net.fromCache)},getDocFromServer:async r=>{await tick();up();return snap(r.path)},getDocs:async q=>{await tick();if(net.fromCache)return list(q,true);up();return list(q,false)},
    setDoc:async(r,v)=>{await tick();up();db.put(r.path,v);db.tell()},deleteDoc:async r=>{await tick();up();db.put(r.path,null);db.tell()},
    writeBatch:()=>{const w=[];return {set:(r,v)=>w.push([r.path,v]),delete:r=>w.push([r.path,null]),commit:async()=>{await tick();up();w.forEach(([p,v])=>db.put(p,v));db.tell()}}},
    runTransaction:async(_,f)=>{await tick();up();const w=[],out=await f({get:async r=>snap(r.path),set:(r,v)=>w.push([r.path,v])});w.forEach(([p,v])=>db.put(p,v));db.tell();return out},
    onSnapshot:(q,a,b,c)=>{const f=typeof a==='function'?a:b,onErr=typeof a==='function'?b:c;if(!q.where){return ()=>{}}
      const seen=new Map(),run=()=>{if(net.snapErr){const err=Object.assign(Error(net.snapErr),{code:net.snapErr});net.snapErr='';db.watchers.delete(later);onErr?.(err);return}if(!net.on)return;const s=list(q,false),ch=s.docs.filter(d=>seen.get(d.id)!==JSON.stringify(d.data())).map(doc=>({type:'modified',doc}));
        s.docs.forEach(d=>seen.set(d.id,JSON.stringify(d.data())));if(ch.length)f({...s,docChanges:()=>ch})};
      const later=()=>setImmediate(run);db.watchers.add(later);later();return ()=>db.watchers.delete(later)}};
  return F;
}
class Storage{#m=new Map();quotaFull=false;get length(){return this.#m.size}key(i){return [...this.#m.keys()][i]??null}getItem(k){return this.#m.has(k)?this.#m.get(k):null}setItem(k,v){if(this.quotaFull){const e=new Error('QuotaExceededError');e.name='QuotaExceededError';e.code=22;throw e}this.#m.set(String(k),String(v))}removeItem(k){this.#m.delete(k)}}

/* One open page. store: pass the same one again for "the page was opened again" */
function device(db,{store,name='tab'}={}){
  class PageStorage extends Storage{}
  const localStorage=new PageStorage(),events={},page={reloads:0,modals:[],status:[],tells:[]},net={on:true,fail:'',fromCache:false,snapErr:''};
  if(store)for(const [k,v] of Object.entries(store))localStorage.setItem(k,v);
  const nothing=()=>{},g={console,setTimeout:(f,ms,...a)=>{const t=setTimeout(f,ms,...a);t.unref?.();return t},clearTimeout,setInterval:()=>0,queueMicrotask,structuredClone,JSON,Math,Date,Promise,Object,TextEncoder,CustomEvent:class{constructor(t,o){this.type=t;this.detail=o?.detail}},
    Storage:PageStorage,localStorage,sessionStorage:new Storage(),navigator:{get onLine(){return net.on}},location:{reload(){page.reloads++}},
    document:{hidden:false,activeElement:null,addEventListener:nothing,getElementById:()=>null,querySelector:()=>null},
    addEventListener:(t,f)=>(events[t]??=[]).push(f),dispatchEvent:nothing,scrollTo:nothing,scrollY:0,app:{contains:()=>false,querySelector:()=>null}};
  g.window=g;
  for(const n of ['applyTheme','setAI','navRender','ntRefreshBell','home','projects','settings','profile','overviewPage','timetablePage','notePage','startPage','trackerPage','mangaPage','gate','enterApp','closeModal','chatUI','updateNavigation','adminLoad','boardsPush','lapStart','autoJoinLiveInvite','checkTimelineReminders','watchAnimeAccess','ytmDisconnect','chForgetRoom','chOnlineStop','storyEndAccess','storyClearRestricted','awStopHostedSync','awStopFavoriteSync','awStopWatchHistorySync','stopWatchSavedSync','awClearParkedEpisode','mgStopOtherSync','watchLiveClose','memberPing','lapAdopt','expireChatHistory','ndNavCount','closeLiveGame','loadQuizBank','useQuizSet'])g[n]=nothing;
  Object.assign(g,{adminCheck:async()=>{},canRestoreTab:()=>false,ovRecoverOrphanProjects:()=>0,signedOutVisitor:()=>false,guestMayOpen:()=>false,mgOtherAccountDataKey:()=>false,mgOtherDataKey:(u,p)=>'amlq-manga-private:'+u+':'+p,mgOtherKey:(u,p)=>'rq-x:'+u+p,
    maskEmail:()=>'',firstName:n=>n||'',esc:s=>String(s),tellUser:(title,text)=>page.tells.push({title,text}),usageDelete:async()=>{},storyEraseArt:async()=>{},storyKey:u=>'amlq-story:'+u,showModal:(title,body,ok,run)=>page.modals.push({title,body,ok,run})});
  const ctx=vm.createContext(g);
  vm.runInContext(`var VIEW='start',PROJ=null,PROJS=[],P={},S=null,CFG={},B=[],BY={},LN={},PROVS={},GATE=true,GUEST=false,ENTERED=false,CHATOPEN=false,NAV_ED={on:false},NEW_DESIGN=false,NPFORM=null,EDP=null,NPT=null,MAN=null,TK={},TT={},OV={},MG={},MODAL=null,AMLON=false,quizSetId='',separateQuiz=false,RV='',
    awHostSync=null,awFavoriteSync=null,awHistorySync=null,watchSavedSync=null,awParkedEpisode=null,mgOtherCloud=null,liveGame=null,PENDING_JOIN=null,registrationName='',tabView=null,ISADMIN=false,MEDIA_VIEWER=false,pendingSmartWatchRestore=false,watchSceneJob=null;
    const TAB_VIEW_KEY='rq-tab-view',KEY='amlq-lab-v1',AMLK='amlq-aml',AMLOFF='amlq-aml-off',MG_OTHER_DATA_PREFIX='amlq-manga-private:',TK_KEY='amlq-tracker',NT_KEY='amlq-daily-notes',OV_CLASSES_KEY='amlq-weekly-classes',OV_OFF_WKS_KEY='amlq-off-weeks-v1',NAV_PARTS='amlq-nav-parts',LAP_LINK='amlq-ai-link',AIKEY='amlq-ai',THEME_KEY='amlq-theme',THEME_MODE='amlq-theme-mode',CHAT_RETENTION='amlq-chat-retention-days',MG_LIB_KEY='amlq-manga-lib',MG_PROG_KEY='amlq-manga-prog',GUESS_BEST='amlq-guess-best';
    const bankKey=()=>KEY,quizKey=()=>KEY,currentQuizSet=()=>null,usableGenerated=()=>true,fairOptions=q=>q;`,ctx);
  const run=(code,file)=>vm.runInContext(code,ctx,{filename:file});
  run(part('shared/basics.js','const lsr=','\n')+'\nconst PKEY=\'amlq-projects\',AKEY=\'amlq-active\';\n'+part('shared/basics.js','const ls={','\n')+'\n'+part('shared/update-notice.js','const pageHash=','\n'),'basics');
  run(read('account/merge-changes.js'),'merge-changes.js');run(read('account/live-sync.js'),'live-sync.js');
  run(part('account/claude-app.js','function syncStop()','\nfunction'),'claude-app.js');
  run(part('quiz/progress-and-coins.js','const COINS=','/* only a real, sensible number'),'coins');run(part('quiz/progress-and-coins.js','const COIN_BASE=','const coinTag'),'coins');
  run(read('account/sign-in.js'),'sign-in.js');
  run(`PROJS=lsr(PKEY,[]);this.api={SY,PROJS,ls,lsr,syncPush,syncStart,syncSignOut,wipeLocal,session:handleGoogleSession,saveProjects(){ls.set(PKEY,PROJS)}}`,'page');
  const F=firestore(db,net),SY=ctx.api.SY;
  Object.assign(SY,{fs:F,db:{},ready:true,auth:{},au:{signOut:async()=>{await ctx.api.session(null)}}});
  const d={name,page,net,SY,F,store:localStorage,...ctx.api,run:c=>run(c,'test'),keys:()=>Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)),
    get:k=>JSON.parse(localStorage.getItem(k)??'null'),set:(k,v)=>ctx.api.ls.set(k,v),all:()=>Object.fromEntries(d.keys().map(k=>[k,localStorage.getItem(k)])),
    async signIn(uid){db.docs.get('members/'+uid)||db.docs.set('members/'+uid,{name:uid});const user={uid,displayName:uid,email:uid+'@example.com'};ctx.api.session(user);await d.settle();return user},
    async push(){clearTimeout(SY.timer);await ctx.api.syncPush();await d.settle()},async settle(){for(let i=0;i<12;i++)await tick()},
    storageEvent:(key,newValue)=>(events.storage||[]).forEach(f=>f({storageArea:localStorage,key,newValue})),fire:t=>(events[t]||[]).forEach(f=>f({})),
    close(){clearTimeout(SY.timer);clearTimeout(SY.retryTimer);ctx.api.SY.unsub?.();ctx.api.SY.unsub=null},reopen:()=>{d.close();return device(db,{store:d.all(),name})}};
  return d;
}
module.exports={cloud,device,tick};
