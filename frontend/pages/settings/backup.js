/* Export for AI: progress + wrong answers as Markdown, ready to paste into ChatGPT, Claude, Gemini… */
function aiExportText(){
  const L=String.fromCharCode,lines=[],date=new Date().toISOString().slice(0,10);
  const optTxt=(q,i)=>L(65+i)+'. '+String(q.o?.[i]??'');
  lines.push(`# My revision progress: ${PNAME} · ${currentQuizSet()?.name||baseQuizName()}`,`Exported ${date} from LockInLah.`,'',
    '**Please act as my study coach.** Look at my results below, tell me which topics I am weakest in, explain my mistakes in simple words, and give me a short revision plan (what to study first and how).','',
    '## Progress by topic','','| Topic | Name | Questions | Tried | Right | Wrong |','|---|---|---|---|---|---|');
  let T={n:0,t:0,c:0,w:0};
  for(const [k,name] of LABS){const qs=B.filter(q=>q.l===k);if(!qs.length)continue;
    const t=qs.filter(q=>P[q.id]?.r).length,c=qs.filter(q=>P[q.id]?.r==='c').length,w=qs.filter(q=>P[q.id]?.r==='w').length;
    T.n+=qs.length;T.t+=t;T.c+=c;T.w+=w;lines.push(`| ${k} | ${String(name).replace(/\|/g,'/')} | ${qs.length} | ${t} | ${c} | ${w} |`)}
  lines.push(`| **All** | | ${T.n} | ${T.t} | ${T.c} | ${T.w} |`,'');
  const wrong=B.filter(q=>P[q.id]?.r==='w');
  lines.push(`## Questions I got wrong on my latest try (${wrong.length})`,'');
  if(!wrong.length)lines.push('None yet.','');
  wrong.slice(0,80).forEach((q,n)=>{
    const r=P[q.id];lines.push(`### ${n+1}. [${q.l}${LN[q.l]?' · '+LN[q.l]:''}] ${String(q.q).trim()}`);
    if(q.c)lines.push('```python',String(q.c).replace(/```/g,"'''").slice(0,3000),'```');
    if(q.t==='m'&&Array.isArray(q.o)){
      lines.push(...q.o.map((_,i)=>'- '+optTxt(q,i)));
      const mine=Array.isArray(r.ans)?r.ans:(Number.isInteger(r.ans)?[r.ans]:[]),right=MULTI(q)?q.a:[q.a];
      lines.push(`- **My answer:** ${mine.length?mine.map(i=>optTxt(q,i)).join('; '):'(not saved)'}`,`- **Correct answer:** ${right.map(i=>optTxt(q,i)).join('; ')}`);
    }else{
      lines.push(`- **My answer:** ${String(r.ans||'(not saved)').slice(0,1500)}`);
      if(q.k)lines.push(`- **Key points:** ${[].concat(q.k).join('; ')}`);
    }
    if(q.e)lines.push(`- **Explanation from the quiz:** ${String(q.e).slice(0,1500)}`);
    lines.push(`- Tried ${r.n||1} time(s), right ${r.ok||0} time(s).`,'');
  });
  if(wrong.length>80)lines.push(`(${wrong.length-80} more wrong questions not shown.)`,'');
  return lines.join('\n');
}
function aiExport(){
  const name=currentQuizSet()?.name||PNAME||'revision';
  const text=aiExportText(),fname=String(name).replace(/[^\w-]+/g,'-').toLowerCase()+'-progress-for-ai.md';
  const wrongN=B.filter(q=>P[q.id]?.r==='w').length;
  showModal('Export for AI',`Your progress for each topic and the ${wrongN} question${wrongN===1?'':'s'} you got wrong, with your answers. Paste it into any AI (ChatGPT, Claude, Gemini…) and it will tell you what to revise. No names or emails are included.`,'Copy text',()=>{
    const download=()=>saveFile(fname,text,'text/markdown;charset=utf-8','AI progress export');
    if(!navigator.clipboard?.writeText)return download();
    navigator.clipboard.writeText(text).then(()=>{
      IMPMSG='';fileResult('AI progress export','Copied. Paste it into your AI chat.');
    },download);
  },false,{label:'Download .md',run:()=>saveFile(fname,text,'text/markdown;charset=utf-8','AI progress export')});
}
function saveFile(fname,data,type='application/json',title='File export'){
  const notice=title?fileNotice(title):null;
  if(window.claude&&claude.use){
    notice?.update('Preparing download…');
    claude.use('downloads').then(d=>{
      if(!d)throw new Error('Download is not available here.');
      return d.save({filename:fname,data});
    }).then(()=>notice?.finish('Download requested.'),()=>notice?.finish('Download could not be completed.'));
    return;
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=fname;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  notice?.finish('Download started. Check your downloads.');
}
const BKFMT='revision-quiz-backup',BKSKIP=[AKEY,'amlq-est','amlq-usage','amlq-sync-deleted','amlq-sync-project-restore'];
const backupKey=k=>/^amlq-[\w:.\-]+$/.test(k)&&!k.startsWith('amlq-sync-')&&!BKSKIP.includes(k)&&!k.startsWith(MG_OTHER_DATA_PREFIX);
let AUTO_BAK_LIST=[];
const AUTO_BAK_CFG_KEY='amlq-auto-bak-cfg';
function autoBakCfg(){
  const raw=ls.get(AUTO_BAK_CFG_KEY,null)||{};
  const freq=['off','2daily','daily','2weekly','weekly'].includes(raw.freq)?raw.freq:'daily';
  const keepDays=Math.max(1,Math.min(365,Math.round(Number(raw.keepDays)||30)));
  return {freq,keepDays};
}
function saveAutoBakCfg(patch){
  const next={...autoBakCfg(),...patch};
  ls.set(AUTO_BAK_CFG_KEY,next);
  void runDailyAutoBackup(false,true);
}
function autoBakIntervalMs(freq){
  if(freq==='2daily')return 12*36e5;
  if(freq==='daily')return 24*36e5;
  if(freq==='2weekly')return 84*36e5;
  if(freq==='weekly')return 168*36e5;
  return Infinity;
}
function autoBakDB(){
  return new Promise((res,rej)=>{
    const r=indexedDB.open('lockinlah-daily-backups',1);
    r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('snaps'))r.result.createObjectStore('snaps',{keyPath:'ymd'})};
    r.onsuccess=()=>res(r.result);
    r.onerror=()=>rej(r.error);
  });
}
function buildBackupPayload(){
  const data={};
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!backupKey(k))continue;if(Object.values(PROVS).some(v=>v.key===k))continue;data[k]=localStorage.getItem(k)}
  return {format:BKFMT,version:1,made:new Date().toISOString(),owner:SY.user&&!SY.user.isAnonymous?SY.user.uid:null,data};
}
/* the backups on this computer can be from more than one person: only your own are shown, saved or restored */
const autoBakMine=x=>!x?.payload?.owner||x.payload.owner===(SY.user&&!SY.user.isAnonymous?SY.user.uid:'');
async function refreshAutoBakList(){
  try{
    const db=await autoBakDB();
    const all=await new Promise((res,rej)=>{const tx=db.transaction('snaps','readonly');const req=tx.objectStore('snaps').getAll();req.onsuccess=()=>res(req.result||[]);req.onerror=()=>rej(req.error)});
    AUTO_BAK_LIST=all.filter(autoBakMine).map(x=>({ymd:x.ymd,at:x.at||0})).sort((a,b)=>(b.at||0)-(a.at||0));
  }catch{AUTO_BAK_LIST=[]}
}
async function runDailyAutoBackup(force=false,pruneOnly=false){
  if(GATE&&!trackerUser())return;
  try{
    const cfg=autoBakCfg();
    const db=await autoBakDB();
    const d=new Date(),ymd=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    const slotKey=cfg.freq==='2daily'?`${ymd}-${d.getHours()<12?'am':'pm'}`:ymd;
    const cutoff=Date.now()-cfg.keepDays*864e5;
    const all=await new Promise((res,rej)=>{const tx=db.transaction('snaps','readonly');const req=tx.objectStore('snaps').getAll();req.onsuccess=()=>res(req.result||[]);req.onerror=()=>rej(req.error)});
    const latestAt=all.reduce((m,x)=>Math.max(m,Number(x.at)||0),0);
    const due=!pruneOnly&&cfg.freq!=='off'&&(!latestAt||Date.now()-latestAt>=autoBakIntervalMs(cfg.freq)||!all.some(x=>x.ymd===slotKey&&Date.now()-(x.at||0)<autoBakIntervalMs(cfg.freq)));
    const expired=all.filter(x=>!x.at||x.at<cutoff);
    if(due||force||expired.length){
      const tx=db.transaction('snaps','readwrite'),st=tx.objectStore('snaps');
      expired.forEach(x=>st.delete(x.ymd));
      if(due||force)st.put({ymd:force?`${ymd}-${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}`:slotKey,at:Date.now(),payload:buildBackupPayload()});
      await new Promise((res,rej)=>{tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});
    }
    await refreshAutoBakList();
    if((force||pruneOnly)&&VIEW==='settings'){if(force)SETMSG='Backup saved.';settings()}
  }catch{}
}
async function autoBakAction(ymd,mode){
  try{
    const db=await autoBakDB();
    if(mode==='del'){
      const tx=db.transaction('snaps','readwrite');tx.objectStore('snaps').delete(ymd);
      await new Promise((res,rej)=>{tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});
      await refreshAutoBakList();if(VIEW==='settings')settings();return;
    }
    const rec=await new Promise((res,rej)=>{const tx=db.transaction('snaps','readonly');const req=tx.objectStore('snaps').get(ymd);req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error)});
    if(!rec||!rec.payload||!autoBakMine(rec))return;
    if(mode==='dl'){saveFile('lockinlah-backup-'+ymd+'.json',JSON.stringify(rec.payload),'application/json','Backup export');return}
    if(mode==='rest')showModal('Restore this backup?','Your data from '+esc(ymd)+' replaces what is on this device now.','Restore',()=>restore(rec.payload),true);
  }catch{}
}
setTimeout(()=>{void runDailyAutoBackup(false)},5500);
function backup(){
  if(GATE&&!trackerUser())return;
  const withKey=!!(document.getElementById('bkkey')||{}).checked,data={};
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!backupKey(k))continue;if(Object.values(PROVS).some(v=>v.key===k)&&!withKey)continue;data[k]=localStorage.getItem(k)}
  const d=new Date(),ymd=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  saveFile('lockinlah-backup-'+ymd+'.json',JSON.stringify({format:BKFMT,version:1,made:d.toISOString(),owner:SY.user&&!SY.user.isAnonymous?SY.user.uid:null,data}),'application/json','Backup export');
  SETMSG='Backup downloaded'+(withKey?' (with your AI keys, keep it private)':'')+'. On the other device open this site → Settings → Account → Restore backup.';settings();
}
function restore(o){
  if(GATE&&!trackerUser())return;
  const current=SY.user?.isAnonymous?null:SY.user?.uid;
  if(current&&o?.owner&&o.owner!==current){
    fileResult('Backup restore','This backup belongs to a different account.');
    return;
  }
  const data=o&&o.data&&typeof o.data==='object'?o.data:{};
  const keys=Object.keys(data).filter(k=>backupKey(k)&&typeof data[k]==='string');
  let bp=[];try{bp=data[PKEY]?JSON.parse(data[PKEY]):[]}catch(e){}
  bp=Array.isArray(bp)?bp.filter(p=>p&&typeof p.id==='string'&&typeof p.name==='string'):[];
  let restoredTracker;
  if(keys.includes(TK_KEY)){
    try{restoredTracker=JSON.parse(data[TK_KEY])}catch{}
    if(!Array.isArray(restoredTracker?.people)){
      fileResult('Backup restore','This backup has unreadable tracker data.');
      return;
    }
    if(current&&restoredTracker.owner&&restoredTracker.owner!==current){
      fileResult('Backup restore','This backup contains tracker data from a different account.');
      return;
    }
  }
  const hasKey=Object.values(PROVS).some(v=>keys.includes(v.key));
  if(!keys.length){IMPMSG='That backup is empty.';fileResult('Backup restore',IMPMSG);return projects()}
  showModal('Restore this backup?',`It has <b>${bp.length}</b> project${bp.length===1?'':'s'} of your own${hasKey?' and your AI keys':''}. Projects with matching IDs are replaced. This backup can also replace saved tracker entries and quiz progress.`,'Restore',()=>{
    try{
      const mine=PROJS.slice(),ids=new Set(bp.map(p=>p.id));
      const merged=mine.filter(p=>!ids.has(p.id)).concat(bp);
      keys.forEach(k=>{
        if(k===PKEY)return;
        const value=k===TK_KEY&&current?JSON.stringify({...restoredTracker,owner:current}):data[k];
        localStorage.setItem(k,value);
      });
      localStorage.setItem(PKEY,JSON.stringify(merged));
      rawSet(DEADKEY,JSON.stringify(lsr(DEADKEY,[]).filter(id=>!ids.has(id))));
      ids.forEach(id=>SY.projectDeletes.delete(id));
      rawSet(RESTORE_PROJECTS,JSON.stringify([...new Set([...lsr(RESTORE_PROJECTS,[]),...ids])]));
      sessionStorage.setItem('amlq-flash','Backup restored: '+bp.length+' project'+(bp.length===1?'':'s')+(hasKey?' and your AI keys':'')+'.');
      location.reload();
    }catch(e){IMPMSG='Could not restore: browser storage is full. Delete an old project and try again.';fileResult('Backup restore',IMPMSG);projects()}
  });
}
function dlProj(id){
  const p=id==='aml'?{name:AML_NAME(),labs:AML_LABS,qs:AML_B,files:{}}:PROJS.find(x=>x.id===id);if(!p)return;
  const data={format:PFMT,version:1,name:p.name,labs:p.labs,qs:p.qs.filter(q=>!q.g).map(q=>{const o=q.t==='s'?{l:q.l,t:'s',q:q.q,a:q.a,k:q.k}:{l:q.l,q:q.q,o:q.o,a:q.a,e:q.e};if(q.c)o.c=q.c;if(q.generated)o.generated=true;if(q.web)o.web=q.web;return o}),files:p.files||{}};
  const json=JSON.stringify(data,null,1),fname=(p.name.replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-')||'project')+'.json';
  saveFile(fname,json,'application/json','Project export');
}
function addProj(p,msg){
  PROJS.push(p);
  if(!saveProjs()){p.files={};if(!saveProjs()){PROJS.pop();IMPMSG='Browser storage is full. Delete an old project and try again.';return projects()}}
  IMPMSG=msg;projects();
}
async function impFile(f){
  const n=f.name.toLowerCase();
  if(/\.(doc|ppt)$/.test(n)){IMPMSG='Old .doc / .ppt files can\'t be read. Open it in Word or PowerPoint, save as .docx / .pptx (or PDF), then import again.';return projects()}
  if(!n.endsWith('.json'))return impNotes(f);
  const notice=fileNotice('Project or backup import');
  notice.update('Reading file…');
  let o=null;try{o=JSON.parse(await f.text())}catch(e){}
  if(o&&o.format===BKFMT){notice.element.remove();return restore(o)}
  const p=cleanProj(o);
  if(!p){IMPMSG='That JSON file is not a LockInLah project.';notice.finish(IMPMSG);return projects()}
  PROJS.push(p);
  if(!saveProjs()){p.files={};if(!saveProjs()){PROJS.pop();IMPMSG='Browser storage is full. Delete an old project and try again.';notice.finish(IMPMSG);return projects()}}
  notice.finish('Project imported.');openProj(p.id);
}
/* notes or slides: open New project with the file already chosen and a name filled in */
function impNotes(f){
  NPFORM=true;NPT=null;MAN=null;NPMSG='';NPSEL=[f];
  if(!NPEXT.test(f.name)){IMPMSG='That file type isn\'t supported. Use PDF, Word (.docx), PowerPoint (.pptx), HTML, .ipynb, .txt, .md, .py or .csv.';NPFORM=false;return projects()}
  projects();window.scrollTo(0,0);
  const nm=document.getElementById('npname');if(nm&&!nm.value)nm.value=f.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').slice(0,60);
  npCount();setMsg('"'+f.name+'" is added. Press '+(SAMPLE?'Create project':'Next: make the prompt')+' when ready.');
}
let SHARED=null,IMPMSG='';
fetch('projects/index.json',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).then(j=>{SHARED=Array.isArray(j)?j.filter(s=>s&&typeof s.file==='string'&&/^[\w\-. ]+\.json$/.test(s.file)):[];if(VIEW==='proj'&&!NPFORM&&!EDP&&!NPT&&!MAN)projects()}).catch(()=>{SHARED=[]});
async function addShared(file){
  const s=(SHARED||[]).find(x=>x.file===file);if(!s)return;
  IMPMSG='Adding "'+(s.name||file)+'"…';projects();
  const notice=fileNotice('Project import');notice.update('Downloading shared project…');
  let o=null;try{const r=await fetch('projects/'+encodeURIComponent(file),{cache:'no-cache'});o=await r.json()}catch(e){}
  const p=cleanProj(o);
  if(!p){IMPMSG='Could not load that shared project.';notice.finish(IMPMSG);return projects()}
  p.shared=file;addProj(p,'Added "'+p.name+'". Press Open to use it.');notice.finish(IMPMSG);
}
function ovRename(){
  const h=document.getElementById('ov-head');if(!h||h.querySelector('input'))return;
  const id=PROJ?PROJ.id:'aml';
  h.innerHTML=`📁 <input id="ov-name" type="text" maxlength="60" value="${esc(PNAME)}" aria-label="Project name"><button class="btn" id="ov-name-ok">Save</button><button class="btn alt" id="ov-name-no">Cancel</button>`;
  const i=h.querySelector('input');i.focus();i.select();
  const done=ok=>{if(ok&&i.value.trim()&&i.value.trim()!==PNAME){if(renameProj(id,i.value))return location.reload()}overviewPage()};
  i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();done(true)}else if(e.key==='Escape')done(false)});
  h.querySelector('#ov-name-ok').onclick=()=>done(true);h.querySelector('#ov-name-no').onclick=()=>done(false);
}
