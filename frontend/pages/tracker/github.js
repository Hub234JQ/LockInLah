/* ---------- GitHub / GitLab link: read commits and open pull or merge requests into the tracker (read only, nothing is written to the repo) ----------
   The repo link sits on the main tracker (people under it share it); each tracker can have its own username, so only that person's work comes in.
   A token for a private repo stays on this device only (key not starting with amlq-, so it is never synced). */
/* how the tracker works, for the tracker chat (docs/TRACKER-GUIDE.md, loaded once) */
let TK_GUIDE_TXT='',TK_GUIDE_ASKED=false;
function tkGuideLoad(){if(TK_GUIDE_ASKED)return;TK_GUIDE_ASKED=true;try{fetch('docs/TRACKER-GUIDE.md',{cache:'no-cache'}).then(r=>r.ok?r.text():'').then(t=>{TK_GUIDE_TXT=String(t||'').slice(0,6000)}).catch(()=>{})}catch(e){}}
const tkTokUrl=g=>g.gh?'https://github.com/settings/personal-access-tokens/new':'https://'+(g.host||'gitlab.com')+'/-/user_settings/personal_access_tokens?name=LockInLah%20tracker&scopes=read_api';
/* why Get new work failed, and what to do (shown under the tracker card) */
function tkGitHelpHTML(d,p){
  const x=TK.gitHelp;if(!x||x.pid!==p.id)return '';const g=tkGitInfo(tkRepo(d,p));if(!g)return '';
  const tok=`<a class="chip" href="${esc(tkTokUrl(g))}" target="_blank" rel="noopener noreferrer">🔑 Make a ${g.label} token ↗</a>`;
  if(x.kind==='limit')return `<section class="zone tk-githelp" role="alert"><h3>⏳ ${g.label} is limiting requests</h3><p class="mut">Without a token you get about 60 requests an hour. Wait an hour, or add a read-only token so the limit is much higher.</p><div class="row">${tok}<button class="chip" data-tk="edit">✏️ Add it in Edit</button><button class="chip" data-tk="githelp-x">Close</button></div></section>`;
  return `<section class="zone tk-githelp" role="alert"><h3>🔒 ${g.label} can’t see this repository</h3><p class="mut">It is private (or the link is wrong). A read-only token lets this tracker read it. You only do this once per device.</p>
    <ol class="tk-how"><li>${tok} ${g.gh?'Choose <b>only this repository</b>, give <b>Contents</b> and <b>Pull requests</b> read-only access':'Keep the name, tick only <b>read_api</b>, pick an expiry date'}, then create it and copy the token.</li><li><button class="chip" data-tk="edit">✏️ Open Edit</button> paste it into <b>Access token</b>, then Save.</li><li>Press <b>🔄 Get new work</b> again.</li></ol>
    <p class="mut tk-small">The token is kept only on this device and sent only to ${g.label}. A public repository needs no token. <button class="linkbtn" data-tk="githelp-x">Close</button></p></section>`;
}
const TK_GIT={busy:''};
function tkGitInfo(url){
  const m=/^https:\/\/([^/]+)\/(.+?)\/?$/.exec(url||'');if(!m)return null;
  const host=m[1].toLowerCase(),path=m[2].replace(/\.git$/,'').replace(/\/-\/.*$/,''),gh=/(^|\.)github\.com$/.test(host);
  if(gh){const [o,r]=path.split('/');if(!o||!r)return null;return {gh:true,host,path:o+'/'+r,api:'https://api.github.com/repos/'+o+'/'+r,label:'GitHub'}}
  return {gh:false,host,path,api:'https://'+host+'/api/v4/projects/'+encodeURIComponent(path),label:'GitLab'};
}
const tkGitTokKey=g=>'rq-gittoken:'+g.host;
const tkGitTok=g=>{try{return localStorage.getItem(tkGitTokKey(g))||''}catch(e){return ''}};
/* 👁 view-only share link: the main tracker and its people go to Firestore sharedTrackers/{12-char id} (rules: anyone with the id may read it, only the owner writes).
   Anyone with ?view=<id> sees a read-only copy, no account needed. It updates a few seconds after each change. Code snippets, tokens, chats and AI keys are never shared. */
const TKV={id:'',data:null,err:'',unsub:null,sel:'',tab:'done'};
const tkShareUrl=id=>location.origin+location.pathname+'?view='+id;
const tkCanShare=()=>{try{return !!(SY.user&&!SY.user.isAnonymous&&SY.fs&&SY.db)}catch(e){return false}};
function tkSharePack(d,top){
  const one=x=>({id:x.id,name:tkCut(x.name,80),role:tkCut(x.role,60),
    steps:x.steps.map(s=>({id:String(s.id||'').slice(0,40),title:s.title,date:s.date||'',why:s.why||'',...(s.key!==undefined?{key:!!s.key}:{}),...(s.fromGit?{fromGit:1}:{}),did:tkArr(s.did).slice(0,20),result:s.result||'',status:tkSt(s.status),...(s.who?{who:s.who}:{}),
      ...(s.does?{does:s.does}:{}),...(s.affects?{affects:s.affects}:{}),...(s.fixes?{fixes:s.fixes}:{}),...(tkArr(s.files).length?{files:s.files.slice(0,20)}:{}),
      ...(tkArr(s.commits).length?{commits:s.commits.slice(0,10).map(c=>({hash:String(c.hash).slice(0,12),msg:tkCut(c.msg,120)}))}:{})})),
    ...(x.checklist?{checklist:{deadline:x.checklist.deadline||'',summary:x.checklist.summary||'',sections:tkArr(x.checklist.sections)}}:{}),
    todo:x.todo.map(t=>({section:t.section||'To do',text:t.text,note:t.note||'',done:!!t.done,...(t.instructions?.length?{instructions:t.instructions}:{})}))});
  /* the Project map needs no token on the guest side: send the repo link (without any token) and the Owner lines already read */
  const own0=ls.get('amlq-tk-own7-'+top.id,null)?.files||null,own=own0&&Object.values(own0).some(v=>v&&!v.gone)?own0:null,repo=[top,...tkKids(d,top)].map(x=>tkRepo(d,x)).find(Boolean)||'';
  return {owner:SY.user.uid,name:tkCut(top.name,80),at:SY.fs.serverTimestamp(),...(repo?{repo}:{}),...(own?{own}:{}),proj:tkPname(top.proj)||'',people:[top,...tkKids(d,top)].slice(0,12).map(one)};
}
async function tkSharePush(topId){
  if(!tkCanShare())return 'Sign in with Google to share.';
  const d=tkLoad(),top=d.people.find(x=>x.id===topId);if(!top?.share?.id)return '';
  const pack=tkSharePack(d,top);if(JSON.stringify(pack).length>900000)return 'Too big to share (over 900 KB).';
  /* a device without Owner data (no token) must not wipe what another device shared: merge keeps the existing own/repo */
  await SY.fs.setDoc(SY.fs.doc(SY.db,'sharedTrackers',top.share.id),pack,pack.own?undefined:{merge:true});return '';
}
let tkShareTimer=null;const tkShareDirty=new Set();
function tkShareSoon(d,touch){
  try{const p=touch&&d.people.find(x=>x.id===touch),top=p&&tkTopOf(d,p);if(!top?.share?.id||!tkCanShare())return;
    tkShareDirty.add(top.id);clearTimeout(tkShareTimer);tkShareTimer=setTimeout(()=>{for(const id of tkShareDirty)tkSharePush(id).then(m=>{if(m){TK.shareErr=m}else TK.shareErr=''}).catch(e=>{TK.shareErr=/permission/i.test(String(e?.code||e?.message))?'The view-only link could not be updated: the Firestore rules for sharedTrackers need publishing again.':'The view-only link could not be updated ('+errMsg(e)+').';if(VIEW==='tracker'&&!TK.msg){TK.msg=TK.shareErr;trackerPage()}});tkShareDirty.clear()},4000)}catch(e){}
}
async function tkShareStart(pid){
  const d=tkLoad(),p=d.people.find(x=>x.id===pid),top=p&&tkTopOf(d,p);if(!top)return;
  if(!tkCanShare()){TK.msg='Sign in with Google to share a view-only link.';return trackerPage()}
  const had=top.share?.id;if(!had){top.share={id:Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>'abcdefghijklmnopqrstuvwxyz0123456789'[b%36]).join('')};tkSave(d,null)}
  TK.msg='Sharing…';trackerPage();
  try{const m=await tkSharePush(top.id);if(m)throw new Error(m);
    /* copying can wait for ever when the tab is not in front, so give up after 1.5 s and show the link instead */
    const url=tkShareUrl(top.share.id),cp=await Promise.race([navigator.clipboard?.writeText(url).then(()=>true,()=>false)??false,new Promise(r=>setTimeout(()=>r(false),1500))]);
    TK.msg=`${cp?'View-only link copied ✓':'View-only link ready: '+url+' ·'} Anyone with it can see “${top.name}” and its people (no account needed). It updates when you change the tracker.`}
  catch(e){if(!had){const d2=tkLoad(),t2=d2.people.find(x=>x.id===top.id);if(t2){delete t2.share;tkSave(d2,null)}}
    TK.msg=/permission/i.test(String(e?.code||e?.message))?'Sharing is not switched on yet: the Firestore rules for sharedTrackers need publishing.':'Could not share ('+errMsg(e)+').'}
  trackerPage();
}
async function tkShareStop(pid){
  const d=tkLoad(),p=d.people.find(x=>x.id===pid),top=p&&tkTopOf(d,p);if(!top?.share?.id)return;
  try{await SY.fs.deleteDoc(SY.fs.doc(SY.db,'sharedTrackers',top.share.id))}catch(e){TK.msg='Could not stop sharing ('+errMsg(e)+').';return trackerPage()}
  delete top.share;tkSave(d,null);TK.msg='Stopped sharing. The old link no longer works.';trackerPage();
}
function tkShareLine(d,p){
  const top=tkTopOf(d,p);if(!top?.share?.id)return '';
  if(!TK.sharedOnce){TK.sharedOnce=true;tkShareSoon(d,top.id)}
  return `<p class="tk-git">👁 <span>View-only link is on${top!==p?' for '+esc(top.name):''}</span> <button type="button" class="chip" data-tk="share-copy" data-tv="${esc(p.id)}">📋 Copy link</button> <button type="button" class="chip" data-tk="share-stop" data-tv="${esc(p.id)}">Stop sharing</button></p>`;
}
/* the guest page */
function tkViewOpen(){
  if(!PENDING_VIEW)return false;
  if(TKV.id!==PENDING_VIEW){TKV.unsub?.();Object.assign(TKV,{id:PENDING_VIEW,data:null,err:'',unsub:null,sel:'',tab:'done'})}
  tkViewPage();
  if(!TKV.unsub&&!TKV.err)syncLoad().then(()=>{
    if(!SY.fs||TKV.unsub||TKV.id!==PENDING_VIEW){if(!SY.fs){TKV.err='Could not connect. Check your internet.';tkViewPage()}return}
    TKV.unsub=SY.fs.onSnapshot(SY.fs.doc(SY.db,'sharedTrackers',TKV.id),s=>{TKV.data=s.exists()?s.data():null;TKV.err=s.exists()?'':'This link is not shared any more, or it is wrong.';if(VIEW==='tkview')tkViewPage()},
      e=>{TKV.err='Could not open this link ('+(e?.code||'error')+').';if(VIEW==='tkview')tkViewPage()});
  });
  return true;
}
function tkViewClose(){
  TKV.unsub?.();TKV.unsub=null;PENDING_VIEW=null;
  try{const u=new URL(location.href);u.searchParams.delete('view');history.replaceState(history.state,'',u.pathname+u.search+u.hash)}catch(e){}
  try{if(signedUser())return home()}catch(e){}gate();
}
function tkViewPage(){
  VIEW='tkview';RV=null;try{applyTheme()}catch(e){}
  const D=TKV.data,ppl=tkArr(D?.people);
  let h=`<div class="dashboard-head"><div class="row" style="align-items:center;gap:12px;justify-content:space-between"><h2>📋 ${esc(D?.name||'Tracker')}</h2><button class="chip" data-tkv="close">${(()=>{try{return signedUser()?ic('chevl')+'<span>Back to my site</span>':'LockInLah home'}catch(e){return 'Close'}})()}</button></div><p class="mut" style="margin-top:6px">👁 View only · shared from LockInLah${D?.at?.toDate?' · updated '+esc(tkWhen(D.at.toDate().getTime())):''}</p></div>`;
  if(!D){app.innerHTML=h+`<div class="gap"></div><section class="zone">${TKV.err?`<p class="mut" role="status">${esc(TKV.err)}</p>`:pageLoader()}</section>`;return}
  if(!ppl.some(x=>x.id===TKV.sel))TKV.sel=ppl[0]?.id||'';
  const p=ppl.find(x=>x.id===TKV.sel);if(!p){app.innerHTML=h;return}
  if(ppl.length>1)h+=`<div class="gap"></div><div class="tk-chips" role="tablist" aria-label="Whose tracker">${ppl.map((x,i)=>`<button class="chip${x.id===p.id?' on':''}" role="tab" aria-selected="${x.id===p.id}" data-tkv="sel" data-v="${esc(x.id)}">${i?'👤 '+esc(tkShort(x.name)):'📁 '+esc(x.name)}</button>`).join('')}</div>`;
  const grpV=ppl.length>1&&p===ppl[0],mem=grpV?ppl:[p];
  const steps=mem.flatMap(m=>tkArr(m.steps).map(s=>({...s,...(grpV&&!s.who&&m!==p?{who:tkShort(m.name)}:{})}))).map((s,i)=>({...s,id:'v'+i,did:tkArr(s.did)})),
    todo=mem.flatMap(m=>tkArr(m.todo).map(t=>grpV&&m!==p?{...t,section:tkShort(m.name)+' · '+(t.section||'To do')}:t)),open=todo.filter(t=>!t.done).length,cnt=k=>steps.filter(s=>tkSt(s.status)===k).length;
  h+=`<div class="gap"></div><section class="zone tk-top"><div class="tk-id"><div class="tk-name"><h3>${esc(p.name)}</h3>${p.role?`<span class="tk-role">${esc(p.role)}</span>`:''}</div><p class="mut" style="margin:4px 0 0">${todo.length?`${open}/${todo.length} to-do left · `:''}${tkPlural(steps.length,'step')} (${cnt('done')} done)${D.repo?` · ${/github\./i.test(D.repo)?'GitHub':'GitLab'} · ${esc(D.repo.split('/').pop())}`:''}</p></div></section>
    <div class="tk-tabrow"><div class="set-tabs" role="tablist">${[['done',ppl.length>1&&p===ppl[0]?"✅ What we've done":"✅ What I've done"],['todo',`📝 To do <span class="tk-badge">${open}</span>`],['map','🗺 Project map']].map(([v,l])=>`<button class="chip${TKV.tab===v?' on':''}" role="tab" aria-selected="${TKV.tab===v}" data-tkv="tab" data-v="${v}">${l}</button>`).join('')}</div></div>`;
  if(TKV.tab==='map'){
    /* the same map as the owner's page, built from the shared copy; read only */
    const top=ppl[0],vd={people:ppl.map((x,i)=>({...x,proj:'v',...(i?{parent:top.id}:{repo:D.repo||''}),steps:tkArr(x.steps).map((s,j)=>({...s,id:s.id||x.id+'-'+j,did:tkArr(s.did)}))}))},vp=vd.people.find(x=>x.id===p.id);
    try{h+=tkMapHTML(vd,vp,false)}catch(e){h+='<p class="mut">Could not draw the map.</p>'}
  }else if(TKV.tab==='todo'){
    if(!todo.length)h+='<p class="mut">No to-do items.</p>';
    const pv=grpV?{...p,todo,checklist:null}:p,groups=tkChecklistGroups(pv);
    if(todo.length||pv.checklist)h+=tkChecklistProgress(pv,groups);
    for(const g of groups)h+=`<h3 class="tk-week">${esc(g.name)} <small class="mut">${tkChecklistGroupLabel(g)}</small></h3><ul class="tk-todo">${g.items.map(t=>`<li><div class="tk-todo-entry"><span>${t.done?'☑️':'⬜'} ${t.done?'<s>':''}${esc(t.text)}${t.done?'</s>':''}</span>${t.note?`<small class="mut">${esc(t.note)}</small>`:''}${tkTodoInstructions(t)}</div></li>`).join('')}</ul>`;
  }else{
    h+=`<div class="tk-kpis"><div class="tk-kpi"><b>${steps.length}</b><span>Steps</span></div><div class="tk-kpi"><b>${cnt('done')}</b><span>Done</span></div><div class="tk-kpi"><b>${cnt('doing')}</b><span>Pending</span></div><div class="tk-kpi"><b>${open}</b><span>To do left</span></div></div>`;
    if(!steps.length)h+='<p class="mut">No steps yet.</p>';
    let n=0;
    for(const g of tkWeeks(steps)){
      h+=`<h3 class="tk-week">${esc(g.label)}${g.range?` <span class="mut">${esc(g.range)}</span>`:''}</h3><ol class="tk-steps">`;
      for(const s of g.items){const st=tkSt(s.status),fs=tkArr(s.files);n++;
        h+=`<li class="tk-step"><span class="tk-num${st==='done'?'':' '+st}" aria-hidden="true">${n}</span><details><summary><span class="tk-sum"><b>${esc(tkTitle(s))}</b><span class="mut">${s.who?'👤 '+esc(s.who)+' · ':''}${esc(tkFmt(s.date)||'No date')}${st==='review'?' · In review':''}</span></span>${s.why?`<span class="tk-why">${esc(s.why)}</span>`:''}</summary>
          <div class="tk-body">${s.why?`<h4>Why</h4><p>${esc(s.why)}</p>`:''}${s.did.length?`<h4>What was done</h4><ul>${s.did.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${s.result?`<h4>Result</h4><p>${esc(s.result)}</p>`:''}
          ${[['does','What it does'],['affects','What it affects'],['fixes','What it fixes']].map(([k,l])=>s[k]?`<h4>${l}</h4><p>${esc(s[k])}</p>`:'').join('')}
          ${tkArr(s.commits).length?`<h4>Commits</h4><ul>${s.commits.map(c=>`<li><code>${esc(String(c.hash).slice(0,7))}</code> ${esc(c.msg||'')}</li>`).join('')}</ul>`:''}
          ${fs.length?`<h4>Files</h4><ul>${fs.map(f=>`<li>📄 ${esc(f)}</li>`).join('')}</ul>`:''}
          <div class="tk-tags"><span class="tk-st ${st}">${TK_STL[st]}</span></div></div></details></li>`}
      h+='</ol>';
    }
  }
  app.innerHTML=h;
  if(TKV.tab==='map'){app.querySelectorAll('.tk-map [data-tk^="ask-"],.tk-map .tk-fnote,.tk-map [data-tk="map-step"]').forEach(x=>(x.closest('.row')||x).remove());tkPlacePop()}
}
app.addEventListener('click',e=>{if(VIEW!=='tkview')return;
  const m=e.target.closest?.('[data-tk^="map-"]');if(m&&app.contains(m)){e.preventDefault();const a=m.dataset.tk,v=m.dataset.tv||'';
    if(a==='map-view')TK.mapView=v==='chart'?'chart':'list';else if(a==='map-only'){TK.mapOnly=v==='all'||v==='co'?v:'';TK.mapSel=''}
    else if(a==='map-zoom'){TK.mapZoom=v==='0'?1:Math.min(1.5,Math.max(.5,Math.round((TK.mapZoom+(v==='+'?.1:-.1))*10)/10))}
    else if(a==='map-dir'){TK.mapDir=TK.mapDir===v?'':v;TK.mapSel=''}else if(a==='map-who'){TK.mapStep=v;TK.mapSel='';TK.mapPath='';TK.mapDir=''}
    else if(a==='map-fold2')TK.mapFold=!TK.mapFold;else if(a==='map-qclear')TK.mapQ='';else if(a==='map-clear'){TK.mapStep='';TK.mapSel=''}
    else if(a==='map-file')TK.mapSel=v;else if(a==='map-cd'){TK.mapPath=v;TK.mapDir=v;TK.mapSel=''}else if(a==='map-fold'){app.querySelectorAll('.tk-tree details').forEach(x=>x.open=v==='open');return}else return;
    return tkKeepView(tkViewPage)}
  const b=e.target.closest?.('[data-tkv]');if(!b)return;const a=b.dataset.tkv,v=b.dataset.v;
  if(a==='close')return tkViewClose();if(a==='sel'){TKV.sel=v;TKV.tab='done';TK.mapStep='';TK.mapSel='';TK.mapDir='';TK.mapPath=''}if(a==='tab')TKV.tab=v;tkViewPage()});
app.addEventListener('change',e=>{if(VIEW!=='tkview'||e.target.id!=='tk-mapstep')return;TK.mapStep=e.target.value;TK.mapSel='';TK.mapPath='';tkViewPage()});
/* 🔄 keep a tracker in step with a .md file on this computer (for example one a script rewrites every few hours).
   Chrome and Edge keep the file handle in IndexedDB on this device, so the file is read again when the tracker opens, on focus and every 5 minutes.
   Other browsers pick the file each time. Steps match by title + date, to-do items by text. Ticks stay.
   Steps and open to-do items that came from the file and are gone from it are removed; steps from GitHub/GitLab or typed in stay. */
const TK_FS={busy:false,need:'',chk:{}};
