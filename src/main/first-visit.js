/* ---------- Priority 1: Unlimited Quiz, Friend Nudge, Folder Onboarding & PWA Share Target ---------- */
function quizStartUnlimited(){
  const pool=B.filter(q=>!q.g&&CFG.labs.includes(q.l)&&typeMatch(q)).map(q=>q.id);
  if(!pool.length){STARTMSG='Pick at least one topic with questions first.';home();return}
  const first=shuffle(pool.slice()).slice(0,Math.min(10,pool.length));
  start(first);
  S.unlimited=true;S.uPool=pool;S.uStreak=0;S.uBest=0;S.uCoins=0;S.uTotal=0;S.uRight=0;
  save();quiz();
}
const FR_NUDGES=[
  '🦉 Your study streak misses you! Time to lock in lah!',
  '🔥 Quick 5-minute quiz check — don’t make me send the owl!',
  '📚 One small revision session today, future you will thank you!',
  '⚡ Lock in time! Beat my Unlimited Quiz streak if you can!'
];
function frOpenNudgeModal(uid,name){
  document.getElementById('fr-nudge-bd')?.remove();
  const cds=ls.get('amlq-nudge-cd',{}),last=cds[uid]||0,cdMs=6*3600000;
  const waitMins=Math.ceil((cdMs-(Date.now()-last))/60000);
  const bd=document.createElement('div');bd.id='fr-nudge-bd';bd.className='ov-mbd';
  bd.innerHTML=`<div class="ov-mcard" role="dialog" aria-modal="true" style="max-width:420px">
    <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:8px"><h3 style="margin:0">🔔 Nudge ${esc(name)}</h3><button type="button" class="ov-mx" id="fr-n-x">✕</button></div>
    ${waitMins>0?`<p class="mut" style="margin:0">You already nudged <b>${esc(name)}</b> recently. Try again in about ${waitMins>=60?Math.ceil(waitMins/60)+'h':waitMins+'m'}.</p>
    <div class="row" style="justify-content:flex-end;margin-top:14px"><button type="button" class="btn" id="fr-n-ok">Got it</button></div>`
    :`<p class="mut" style="margin:0 0 10px;font-size:13px">Pick a playful reminder to send to ${esc(name)}:</p>
    <div style="display:grid;gap:8px">${FR_NUDGES.map((m,i)=>`<button type="button" class="btn alt" data-nudge-i="${i}" style="text-align:left;justify-content:flex-start;height:auto;padding:10px 12px;line-height:1.35">${esc(m)}</button>`).join('')}</div>`}
  </div>`;
  document.body.append(bd);
  const close=()=>bd.remove();
  bd.onclick=e=>{if(e.target===bd)close()};
  bd.querySelector('#fr-n-x').onclick=close;
  bd.querySelector('#fr-n-ok')?.addEventListener('click',close);
  bd.querySelectorAll('[data-nudge-i]').forEach(btn=>btn.onclick=async()=>{
    const msg=FR_NUDGES[+btn.dataset.nudgeI]||FR_NUDGES[0];
    close();
    try{
      const fs=SY.fs;
      await fs.addDoc(fs.collection(SY.db,'chats',chatId(uid),'messages'),{from:SY.user.uid,text:'🔔 Nudge: '+msg,at:fs.serverTimestamp()});
      const nextCd=ls.get('amlq-nudge-cd',{});nextCd[uid]=Date.now();ls.set('amlq-nudge-cd',nextCd);
      FR.msg=`Sent a nudge to ${name}!`;friendsPage();
    }catch(e){FR.msg='Could not send nudge ('+(e?.code||'error')+').';friendsPage()}
  });
}
/* Folders are linked on a laptop. Android Chrome has the folder picker too, so check the device as well. */
/* Tablets often ask for the desktop site and then say they are Linux or a Mac, so a touch screen counts too. */
function onTablet(){const ua=navigator.userAgent;return /Android|iPhone|iPad/i.test(ua)||(navigator.maxTouchPoints>1&&/Linux|Macintosh/i.test(ua)&&!/CrOS/i.test(ua)&&!matchMedia('(hover:hover) and (pointer:fine)').matches)||(navigator.maxTouchPoints>1&&/Macintosh/i.test(ua))}
const canLinkFolders=()=>typeof window.showDirectoryPicker==='function'&&!onTablet();
async function ovSyncLinkFoldersBtn(){
  const btn=document.getElementById('ov-link-folders');
  if(!btn)return;
  if(!canLinkFolders()){btn.hidden=true;return}
  const getH=async k=>typeof lfGetHandle==='function'?await lfGetHandle(k).catch(()=>null):null;
  const [fH,pH,tH]=await Promise.all([getH('files-root'),getH('projects-root'),getH('timetable-dir')]);
  const hasAny=!!(FX.src?.kind==='handle'||LF.projDir||LF.ttDir||fH||pH||tH);
  btn.hidden=hasAny;
}
window.guideFinished=()=>ls.set('amlq-onboard-done',true);
function openFolderOnboarding(userName=''){
  document.getElementById('ob-onboard-bd')?.remove();
  const can=canLinkFolders();
  const bd=document.createElement('div');bd.id='ob-onboard-bd';bd.className='ov-mbd';
  const draw=async()=>{
    const pid=typeof tkPid==='function'?tkPid():'';
    const qKey=typeof quizFolderHandleKey==='function'?quizFolderHandleKey():'';
    const qNameKey=typeof quizFolderNameKey==='function'?quizFolderNameKey():'';
    const getH=async k=>k&&typeof lfGetHandle==='function'?await lfGetHandle(k).catch(()=>null):null;
    const swfOwner=typeof bonusVideoOwner==='function'?bonusVideoOwner():'';
    const [fHandle,pHandle,curPHandle,qHandle,tHandle,swfLib]=await Promise.all([
      getH('files-root'),getH('projects-root'),pid?getH('proj:'+pid):null,qKey?getH(qKey):null,getH('timetable-dir'),
      swfOwner&&typeof loadBonusFolders==='function'?loadBonusFolders(swfOwner).catch(()=>null):null
    ]);
    const hasFiles=!!(FX.src?.kind==='handle'||fHandle);
    const hasProj=!!(LF.projDir||pHandle);
    const hasCurP=!!curPHandle;
    const hasQuiz=!!qHandle;
    const hasTT=!!(LF.ttDir||tHandle);
    const hasAiNotes=!!(typeof NT_AI_DIR!=='undefined'&&NT_AI_DIR)||(typeof NT_AI_DIR_NAME!=='undefined'&&!!NT_AI_DIR_NAME);
    const swfEntries=swfLib?.entries?.filter(e=>e.kind==='directory')||[];
    const hasSwf=swfEntries.length>0;
    const fName=FX.src?.name||fHandle?.name||'';
    const pName=LF.projName||pHandle?.name||'';
    const curPName=curPHandle?.name||'';
    const qName=qHandle?.name||(qNameKey?ls.get(qNameKey,''):'');
    const tName=LF.ttName||tHandle?.name||'';
    const aiName=(typeof NT_AI_DIR_NAME!=='undefined'&&NT_AI_DIR_NAME)||'';
    const swfName=hasSwf?(swfEntries[0].name+(swfEntries.length>1?` (+${swfEntries.length-1})`:'')):'';
    // desc = what the link does (always shown). path = the linked folder name, or '' if not linked yet.
    const row=(id,title,desc,path,icon)=>{
      const linked=!!path;
      const pathRow=linked
        ?`<div class="lf-path" title="${esc(path)}"><span class="lf-folder" aria-hidden="true">📂</span><span>${esc(path)}</span></div>`
        :`<div class="lf-path lf-none">Not linked yet</div>`;
      return `<div class="lf-tile${linked?' on':''}"><div class="lf-top"><span class="lf-ic" aria-hidden="true">${icon||'📁'}</span>${linked?'<span class="lf-badge">Linked ✓</span>':'<span class="lf-badge off">Not linked</span>'}</div><b class="lf-ttl">${title}</b><div class="lf-desc mut">${desc}</div>${pathRow}<button type="button" class="chip${linked?' on':''} lf-btn" id="${id}">${linked?'Change folder':'Link folder'}</button></div>`;
    };
    bd.innerHTML=`<div class="ov-mcard" role="dialog" aria-modal="true" style="max-width:640px;max-height:90dvh;overflow-y:auto">
      <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:6px"><h3 style="margin:0">Link Local Folders${userName?' · '+esc(userName):''}</h3><button type="button" class="ov-mx" id="ob-x">✕</button></div>
      ${can?`<p class="mut" style="margin:0 0 14px;font-size:13.5px">Link your folders so LockInLah can open your notes, projects, quizzes, tracker, timetables, and local videos right away (everything stays on your device unless synced).</p>
      <div class="lf-grid">
        ${row('ob-link-files','Files, Obsidian &amp; Projects','Notes (.md), PDFs, slides &amp; semester module folders',(fName||pName)?esc(fName||pName):'','📁')}
        ${pid?row('ob-link-trk','Tracker','Scans project files into Tracker tasks &amp; progress',curPName?esc(curPName):'','📋'):''}
        ${qKey?row('ob-link-quiz','Quiz Folder','Notes &amp; slides used to generate quiz questions',qName?esc(qName):'','📖'):''}
        ${row('ob-link-tt','Timetable','Imports semester lesson-plan PDFs &amp; schedules',tName?esc(tName):'','📅')}
        ${row('ob-link-ainotes','AI Notes Sync','Auto-saves Notes locally for AI coding tools',aiName?esc(aiName)+'/MY_NOTES.md':'','🤖')}
        ${swfOwner?row('ob-link-swf','Smart Watch Folder','Local video folder for offline watching',swfName?esc(swfName):'','🎬'):''}
      </div>
      <div class="row" style="justify-content:flex-end;gap:8px;margin-top:14px"><button type="button" class="btn alt" id="ob-skip">Skip for now</button><button type="button" class="btn" id="ob-done">Done</button></div>`
      :`<p class="mut" style="margin:0 0 14px;font-size:13.5px">Link your study or Obsidian folders on your laptop anytime — your synced Markdown notes, timetables, and pinned files will automatically show up here on mobile.</p>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn" id="ob-done">Get started</button></div>`}
    </div>`;
    const finish=()=>{ls.set('amlq-onboard-done',true);bd.remove();void ovSyncLinkFoldersBtn()};
    bd.querySelector('#ob-x').onclick=finish;
    bd.querySelector('#ob-skip')?.addEventListener('click',finish);
    bd.querySelector('#ob-done').onclick=finish;
    bd.querySelector('#ob-link-files')?.addEventListener('click',async()=>{
      await fxPick();
      const dir=FX.src?.handle||(await getH('files-root'));
      if(dir&&typeof lfSaveHandle==='function'){
        try{
          await lfSaveHandle('projects-root',dir);
          LF.projDir=dir;LF.projName=dir.name;ls.set('amlq-lf-proj-name',dir.name);
          if(typeof lfScanProjectsDir==='function')await lfScanProjectsDir(dir);
        }catch{}
      }
      draw();
    });
    bd.querySelector('#ob-link-trk')?.addEventListener('click',async()=>{if(pid&&typeof lfLinkSingleProject==='function')await lfLinkSingleProject(pid);draw()});
    bd.querySelector('#ob-link-quiz')?.addEventListener('click',async()=>{
      try{
        const dir=await window.showDirectoryPicker({mode:'read',id:'lockinlah-quiz-folder'});
        if(dir&&qKey){await lfSaveHandle(qKey,dir);if(qNameKey)ls.set(qNameKey,dir.name)}
      }catch{}
      draw();
    });
    bd.querySelector('#ob-link-tt')?.addEventListener('click',async()=>{if(typeof lfPickTimetableFolder==='function')await lfPickTimetableFolder();draw()});
    bd.querySelector('#ob-link-ainotes')?.addEventListener('click',async()=>{if(typeof ntPickAiDir==='function')await ntPickAiDir();draw()});
    bd.querySelector('#ob-link-swf')?.addEventListener('click',async()=>{
      try{
        const dir=await window.showDirectoryPicker({mode:'read',id:'bonus-quiz-videos'});
        if(dir&&swfLib&&typeof linkBonusHandles==='function'){await linkBonusHandles(swfLib,'directory',[dir],()=>true)}
      }catch{}
      draw();
    });
  };
  bd.onclick=e=>{if(e.target===bd){ls.set('amlq-onboard-done',true);bd.remove();void ovSyncLinkFoldersBtn()}};
  document.body.append(bd);
  draw();
}
(function handleShareTarget(){
  try{
    const u=new URL(location.href),t=u.searchParams.get('share_title')||'',tx=u.searchParams.get('share_text')||'',l=u.searchParams.get('share_url')||'',pg=u.searchParams.get('page')||'';
    if(pg==='mrt'){
      u.searchParams.delete('page');
      history.replaceState(null,'',u.pathname+u.search+u.hash);
      setTimeout(()=>{if(typeof mrtPage==='function')mrtPage()},350);
    }
    const joined=[t,tx,l].map(s=>s.trim()).filter(Boolean).join('\n');
    if(!joined)return;
    u.searchParams.delete('share_title');u.searchParams.delete('share_text');u.searchParams.delete('share_url');
    history.replaceState(null,'',u.pathname+u.search+u.hash);
    setTimeout(()=>{
      if(typeof ntLoad==='function'&&typeof ntSave==='function'){
        const list=ntLoad();
        list.unshift({id:'nt-'+Date.now(),text:joined.slice(0,500),done:false,day:typeof ovIso==='function'?ovIso(new Date()):'',at:Date.now()});
        ntSave(list);
        if(typeof notePage==='function')notePage();
      }
    },500);
  }catch{}
})();
if(!GATE)enterApp();
