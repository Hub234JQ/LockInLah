function ttProjectFilters(projects,events){
  const counts=new Map();
  for(const e of events)counts.set(e._projectId,(counts.get(e._projectId)||0)+1);
  return [{id:'all',name:'All projects',count:events.length},
    ...projects.map(p=>({...p,count:counts.get(p.id)||0}))];
}
/* Surface any legacy quiz test dates (saved without a timetable eventId) directly in Timetable without duplicating existing events. */
function ttQuizDateEvents(projects,existing){
  const out=[],seen=new Set(existing.map(e=>`${e._projectId}|${e.date}|${String(e.title||'').toLowerCase()}`));
  for(const p of projects){
    if(!p?.id)continue;
    const key=p.id==='aml'?'amlq-lab-v1':'amlq-p-'+p.id;
    const baseSched=ls.get(key+':test-date',null);
    const items=[{id:'main',name:mainQuizName(key,p.id==='aml'),schedule:baseSched},...quizSets(key)];
    for(const q of items){
      if(!q?.schedule||q.schedule.eventId||!ovValidDate(q.schedule.date))continue;
      const title=String(q.name||'Test').trim()||'Test';
      const sig=`${p.id}|${q.schedule.date}|${title.toLowerCase()}`;
      if(seen.has(sig))continue;
      seen.add(sig);
      out.push({id:'quizdate-'+p.id+'-'+q.id,title,date:q.schedule.date,kind:'test',_pid:p.id,_projectId:p.id,_pname:p.name||p.id,fromQuizDate:true});
    }
  }
  return out;
}
function showSelectedProject(strip){
  const active=strip?.querySelector('[aria-pressed="true"]');
  if(!active)return;
  const edge=strip.getBoundingClientRect(),tab=active.getBoundingClientRect();
  if(tab.right>edge.right)strip.scrollLeft+=tab.right-edge.right+4;
  else if(tab.left<edge.left)strip.scrollLeft-=edge.left-tab.left+4;
}
function timetablePage(){
  if(signedOutVisitor())return home();
  ovAutoDedupeOnce();
  VIEW='timetable';RV=null;profileDraft=null;
  const projs=ovAllProjects();
  const baseEv=ovVisibleAssessments(ovLoadAll());
  const allEvRaw=[...baseEv,...ttQuizDateEvents(projs,baseEv)].sort((a,b)=>a.date.localeCompare(b.date));
  const allEv=OV.pending?allEvRaw.filter(e=>!ovIsDone(e)):allEvRaw;
  if(TT.proj!=='all'&&!projs.some(p=>p.id===TT.proj))TT.proj='all';
  const projEv=TT.proj==='all'?allEv:allEv.filter(e=>e._projectId===TT.proj);
  const ev=projEv.filter(e=>ovMatchesKind(e,TT.kind));
  const up=ev.filter(e=>ovIn(e.date)>=0),past=ev.filter(e=>ovIn(e.date)<0).reverse();
  const filters=ttProjectFilters(projs,allEv),selected=filters.find(p=>p.id===TT.proj);
  const testCnt=projEv.filter(e=>ovMatchesKind(e,'tests')).length;
  const projCnt=projEv.filter(e=>ovMatchesKind(e,'projects')).length;
  const det=!!OV.detail;
  const item=e=>{
    const n=ovIn(e.date),d=ovDay(e.date),k=OV_KINDS[e.kind]?e.kind:'other',dn=ovIsDone(e);
    const dispTitle=ovCleanTitle(e.title,e._pname);
    const wdShort=d.toLocaleDateString(undefined,{weekday:'short'});
    const cdCls=!dn&&n>=0&&n<=1?'ov-when-urg':!dn&&n>=0&&n<=7?'soon':'';
    const fullTitle=e._pname?`${e._pname} ${ovCleanTitle(e.title,e._pname)}`:e.title;
    return `<li class="k-${k}${n<0?' past':''}${dn?' done':''}"><div class="ov-date" aria-hidden="true"><b>${d.getDate()}</b><span>${esc(ovMon(d))}</span></div><button type="button" class="ov-body-btn" data-a="ov-open-det" data-v="${esc(e.id)}" data-pid="${esc(e._pid)}"><div class="ov-body"><div class="ov-row-top"><span class="ov-title-tx">${esc(fullTitle)}</span>${ovItemTags(e,false,{skipProj:true,hideDefaultProctor:true})}</div><div class="when">${esc(wdShort)} · <span class="${cdCls}">${dn?'✓ Done':ovWhen(n)}</span></div>${det&&e.desc?`<div class="ov-desc">${esc(e.desc)}</div>`:''}</div></button><div class="ov-acts"><span class="ov-acts-extra"><button class="chip ov-ic" data-a="tt-edit" data-v="${esc(e.id)}" data-pid="${esc(e._pid)}" title="Edit" aria-label="Edit ${esc(e.title)}">${ic('pencil')}</button><button class="chip ov-ic" data-a="tt-del" data-v="${esc(e.id)}" data-pid="${esc(e._pid)}" title="Delete" aria-label="Delete ${esc(e.title)}">🗑️</button></span><button class="chip ov-ic" data-a="ov-quick-done" data-v="${esc(e.id)}" data-pid="${esc(e._pid)}" title="${dn?'Mark not done':'Mark as complete'}" aria-label="${dn?'Mark not done':'Mark as complete'}: ${esc(e.title)}">${dn?'↺':ic('check')}</button></div></li>`;
  };
  const L=uiLbls();
  app.innerHTML=`<div class="dashboard-head"><div class="row" style="align-items:center;gap:12px;flex-wrap:nowrap"><button type="button" class="backbtn" data-a="overview" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div><h2>🗓 Timetable</h2><p class="mut">${up.length} coming up${past.length?' · '+past.length+' past':''} across ${projs.length} project${projs.length===1?'':'s'}</p></div></div>
    <div class="row"><div class="set-tabs" style="margin:0" role="tablist" aria-label="Timetable view"><button type="button" role="tab" aria-selected="${TT.view==='sem'}" class="chip${TT.view==='sem'?' on':''}" data-a="tt-view" data-v="sem">${esc(L.sem)}</button><button type="button" role="tab" aria-selected="${TT.view==='classes'}" class="chip${TT.view==='classes'?' on':''}" data-a="tt-view" data-v="classes">${esc(L.classes)}</button></div><input type="file" id="tt-imp-file" accept=".pdf,application/pdf,.csv,text/csv,.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" multiple hidden><button class="btn ov-hico" data-a="tt-new" title="Add date" aria-label="Add date">＋</button><details class="xio"><summary class="chip ov-ic" aria-label="More timetable options" title="More">⋯</summary><div class="pf-menu" role="menu"><label role="menuitem" for="tt-imp-file" style="cursor:pointer;display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;font-size:13px">${ic('file')}<span>${TT.view==='classes'?'Import class timetable':'Import timetable (PDF/CSV)'}</span></label>${ovRelinkMenuItem(allEvRaw.filter(e=>TT.proj==='all'||e._projectId===TT.proj))}<button role="menuitem" data-a="tt-settings">⚙️ Display settings</button></div></details></div></div>
  ${onTablet()&&!LF.ttName?'':`<div class="lf-bar"><div class="lf-bar-info"><b>${LF.ttName?`Linked Timetable folder: ${esc(LF.ttName)}`:'Timetable folder'}</b>${lfDefault(LF_DEF_TT_PATH,'lf-copy-tt').tx||(LF.ttName?'':'<span class="lf-path">Pick the folder that holds your timetable files.</span>')}</div><div class="lf-bar-acts">${lfDefault(LF_DEF_TT_PATH,'lf-copy-tt').bt}${LF.ttName?`<button type="button" class="chip ov-ic" data-a="lf-tt-open" title="Browse files in Timetable folder" aria-label="Browse files in Timetable folder">${ic('refresh')}</button>`:''}<button type="button" class="btn alt ov-hico" data-a="lf-tt-pick" title="${LF.ttName?'Change Timetable folder':'Link Timetable folder'}" aria-label="${LF.ttName?'Change Timetable folder':'Link Timetable folder'}">${ic('folder')}</button>${LF.ttName?'<button type="button" class="chip ov-ic" data-a="lf-tt-unlink" title="Unlink timetable folder" aria-label="Unlink timetable folder">✕</button>':''}</div></div>`}
  ${LF.ttPanel?(()=>{const prev=new Set((ls.get('amlq-tt-imp-files',[])||[]).map(x=>String(x||'').toLowerCase()));return `<div class="lf-panel"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>Import from ${esc(LF.ttName||'Timetable folder')} (${LF.ttFiles.length})</b><div class="row" style="gap:6px">${LF.ttFiles.length?'<button type="button" class="btn" style="min-height:32px;padding:4px 12px;font-size:12.5px" data-a="lf-tt-impsel">Import selected</button>':''}<button type="button" class="chip" data-a="lf-tt-close">Close</button></div></div>${LF.ttFiles.length?`<div class="lf-checklist">${LF.ttFiles.map((f,i)=>{const done=prev.has(f.name.toLowerCase());return `<label class="lf-chk"><input type="checkbox" data-lf-ttf="${i}"${done?'':' checked'}><span title="${esc(f.rel)}">${esc(f.name)}</span><small>${done?'imported':'new'}</small></label>`}).join('')}</div>`:'<p class="mut" style="margin:0;font-size:12.5px">No PDF, CSV, or image files found in this folder.</p>'}</div>`})():''}
  <section class="zone ov-tlz" id="tt-tl">
    ${TT.view==='classes'?'':`<div class="tt-fbar">
      <div class="tt-fgrp"><button type="button" class="chip tt-project-search" data-a="tt-pick-proj" title="Search projects" aria-haspopup="dialog" aria-label="Search projects, current filter ${esc(selected.name)}">${ic('search')}<span>${esc(selected.name)} (${selected.count})</span></button><button type="button" class="tt-sq" data-a="ov-order" title="Sort projects" aria-label="Sort projects">${ic('sort')}</button></div>
      <div class="tt-seg" role="group" aria-label="Filter by type">
        <button type="button" class="${TT.kind==='all'?'on':''}" data-a="tt-kind" data-v="all">All (${projEv.length})</button>
        <button type="button" class="${TT.kind==='tests'?'on':''}" data-a="tt-kind" data-v="tests">Tests (${testCnt})</button>
        <button type="button" class="${TT.kind==='projects'?'on':''}" data-a="tt-kind" data-v="projects">Projects (${projCnt})</button>
      </div>
      <div class="tt-project-tabs project-strip" role="group" aria-label="Filter timetable by project">
        ${filters.map(p=>`<button type="button" class="chip${TT.proj===p.id?' on':''}" aria-pressed="${TT.proj===p.id}" data-a="tt-project" data-v="${esc(p.id)}">${p.id==='all'?'All':esc(p.name)} <span class="project-count">${p.count}</span></button>`).join('')}
      </div>
    </div>`}
    ${TT.msg?`<p class="mut ov-msg" role="status">${esc(TT.msg)}</p>`:''}
    ${OV.imp?ovImpHTML():''}
    ${TT.view==='classes'?ovClassesHTML():`${ovSemesterHTML(ev,true)}${TT.mode==='list'?`${up.length?`<ul class="ov-list">${up.map(item).join('')}</ul>`:ev.length?'<p class="mut" style="margin:14px 0 0">Nothing coming up.</p>':'<p class="mut" style="margin:14px 0 0">No dates yet. Click <b>＋</b>, <b>Import</b>, or load the Y2S2 schedule.</p>'}${past.length?`<details class="ov-past"><summary class="mut">Past (${past.length})</summary><ul class="ov-list">${past.map(item).join('')}</ul></details>`:''}`:''}`}
  </section>`;
  showSelectedProject(app.querySelector('.tt-project-tabs'));
  TT.msg='';ovUpdateImport();if(TT.view==='sem'&&TT.mode==='weeks')ovCenterNowWeek();if(TT.view==='classes'&&TT.clsMode==='week')ovCenterTodayClass();
}
function landing(){
  if(signedOutVisitor()||EMPTY&&!areasOn())return home();
  const mobSp=mobileNav.matches?(ls.get('amlq-mobile-start-page','')||''):'';
  const sp=mobSp||startPref();
  if(sp==='start'&&areasOn())return startPage();
  if(EMPTY)return home();
  if(sp==='home')return openScheduledQuiz();
  if(sp==='tracker'&&trackerUser())return trackerPage();
  if(sp==='timetable')return timetablePage();
  if(sp==='note')return notePage();
  if(sp==='games'&&FEAT.games)return gamesPage();
  if(sp==='manga'&&canMediaAdmin()&&FEAT.games&&FEAT.manga)return mangaPage();
  if(sp==='anime-watch'&&canMediaAdmin())return animeWatchPage();
  if(sp==='profile')return profile();
  overviewPage();
}
function ovQuizSummary(projects){
  const total={c:0,w:0,t:0,past:0,active:0,next:null};
  for(const {id,name} of projects){
    if(!id)continue;
    const key=id==='aml'?'amlq-lab-v1':'amlq-p-'+id;
    const base=id==='aml'?(AMLON?AML_B:[]):PROJS.find(p=>p.id===id)?.qs||[];
    const quizzes=projectQuizzes(key,id).filter(quiz=>quiz.id||quiz.date||base.length);
    const active=quizzes.filter(quiz=>!quiz.past);
    total.past+=quizzes.length-active.length;
    total.active+=active.length;
    const next=nextDatedQuiz(active);
    if(next&&(!total.next||next.date<total.next.date))total.next={...next,project:name};
    const topics=new Set(active.filter(quiz=>!quiz.separate).flatMap(quiz=>quiz.topics||[]));
    const shared=active.some(quiz=>!quiz.id)?base:base.filter(q=>topics.has(q.l));
    const banks=[[key,shared],...active.filter(quiz=>quiz.separate).map(quiz=>{
      const scope=quizSetKey(key,quiz.id);
      return [scope,quizMaterials(scope).qs];
    })];
    for(const [scope,questions] of banks){
      const stats=count(questions.filter(q=>!q.g).map(q=>q.id),scope===bankKey()?P:ls.get(scope+':p',{})||{});
      total.c+=stats.c;total.w+=stats.w;total.t+=stats.t;
    }
  }
  return total;
}
function ovChooseProject(destination){
  const title=destination==='quiz'?'Open Quiz for a project':'Open Tracker for a project';
  const items=ovAllProjects().filter(({id})=>id==='aml'?AMLON:PROJS.some(p=>p.id===id))
    .map(({id,name})=>({v:id,t:name,ic:'folder',cat:id===tkPid()?'Active':'Project'}));
  cmdPick({title,placeholder:'Search projects…',items,onPick:it=>{
    switchOverviewProject(it.v,destination==='quiz'?()=>openScheduledQuiz(true):trackerPage);
    window.scrollTo(0,0);
  }});
}
function overviewPage(){
  if(signedOutVisitor())return home();
  ovRecoverOrphanProjects();
  ovAutoDedupeOnce();
  VIEW='overview';RV=null;profileDraft=null;
  const allP=ovAllProjects().filter(p=>p.id!=='aml'||AMLON||ovLoadProj('aml').length);
  const combined=!!OV.allProjs&&allP.length>1;
  OV.allProjs=combined;
  const all=ovQuizSummary(combined?allP:[{id:tkPid()}]);
  const tried=all.c+all.w,pct=all.t?Math.round(tried/all.t*100):0,acc=tried?Math.round(all.c/tried*100):0;
  const pastOnly=!!all.past&&!all.active;
  const nextQuiz=all.next;
  const tu=trackerUser(),tasks=[];let doneN=0;
  if(tu){
    const tracker=tkLoad(),projectIds=new Set(allP.map(p=>p.id));
    const people=combined?tracker.people.filter(p=>projectIds.has(p.proj)):tkMine(tracker);
    for(const p of people)for(const task of p.todo){if(task.done)doneN++;else tasks.push(task)}
  }
  const allDates=ovVisibleAssessments(ovLoadAll(allP));
  const evAll=combined?allDates:allDates.filter(e=>e._projectId===(tkPid()||'aml'));
  const ev=OV.pending?evAll.filter(e=>!ovIsDone(e)):evAll;
  const up=ev.filter(e=>ovIn(e.date)>=0),past=ev.filter(e=>ovIn(e.date)<0).reverse();
  const next=up.find(e=>e.kind!=='hbl'&&!ovIsDone(e)),nIn=next?ovIn(next.date):null;
  const det=!!OV.detail;
  const item=e=>{
    const n=ovIn(e.date),d=ovDay(e.date),k=OV_KINDS[e.kind]?e.kind:'other',dn=ovIsDone(e);
    const source=e._pid?` data-pid="${esc(e._pid)}"`:'';
    const dispTitle=ovCleanTitle(e.title,e._pname||PNAME);
    const wdShort=d.toLocaleDateString(undefined,{weekday:'short'});
    const cdCls=!dn&&n>=0&&n<=1?'ov-when-urg':!dn&&n>=0&&n<=7?'soon':'';
    const fullTitle=combined&&e._pname?`${e._pname} ${ovCleanTitle(e.title,e._pname)}`:dispTitle;
    return `<li class="k-${k}${n<0?' past':''}${dn?' done':''}"><div class="ov-date" aria-hidden="true"><b>${d.getDate()}</b><span>${esc(ovMon(d))}</span></div><button type="button" class="ov-body-btn" data-a="ov-open-det" data-v="${esc(e.id)}"${source}><div class="ov-body"><div class="ov-row-top"><span class="ov-title-tx">${esc(fullTitle)}</span>${ovItemTags(e,false,{skipProj:true,hideDefaultProctor:true})}</div><div class="when">${esc(wdShort)} · <span class="${cdCls}">${dn?'✓ Done':ovWhen(n)}</span></div>${det&&e.desc?`<div class="ov-desc">${esc(e.desc)}</div>`:''}</div></button><div class="ov-acts"><span class="ov-acts-extra"><button class="chip ov-ic" data-a="ov-edit" data-v="${esc(e.id)}"${source} title="Edit" aria-label="Edit ${esc(e.title)}">${ic('pencil')}</button><button class="chip ov-ic" data-a="ov-del" data-v="${esc(e.id)}"${source} title="Delete" aria-label="Delete ${esc(e.title)}">🗑️</button></span><button class="chip ov-ic" data-a="ov-quick-done" data-v="${esc(e.id)}"${source} title="${dn?'Mark not done':'Mark as complete'}" aria-label="${dn?'Mark not done':'Mark as complete'}: ${esc(e.title)}">${dn?'↺':ic('check')}</button></div></li>`};
  const ring=(progress,label)=>`<i class="ov-kic ov-ring" role="img" aria-label="${esc(progress+'% '+label)}" title="${esc(progress+'% '+label)}"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.5"/><circle cx="18" cy="18" r="15.5" pathLength="100" stroke-dasharray="${progress} 100"${progress===0?' hidden':''}/></svg><em aria-hidden="true">${progress}%</em></i>`;
  const taskTotal=doneN+tasks.length,taskPct=taskTotal?Math.round(doneN/taskTotal*100):0;
  const deadlinePct=next?Math.round(Math.max(0,7-nIn)/7*100):0;
  const nextDate=next?ovDay(next.date).toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'}):'';
  const nextTask=tasks[0];
  const aiBtn=aiHeaderBtnHTML();
  const ntBtn=ntBellBtnHTML();
  const curPid=PROJ?PROJ.id:'aml';
  const switcherHTML=allP.length>1?`<div class="ov-sw-bar project-strip" role="group" aria-label="Project overview scope">
    <button type="button" class="chip${OV.allProjs?' on':''}" aria-pressed="${!!OV.allProjs}" data-a="ov-all-toggle">All <span class="project-count">${allP.length}</span></button>
    ${allP.map(p=>`<button type="button" class="chip${!OV.allProjs&&p.id===curPid?' on':''}" aria-pressed="${!OV.allProjs&&p.id===curPid}" data-a="ov-switch" data-v="${esc(p.id)}">${esc(p.name)}</button>`).join('')}
  </div>`:'';
  const sum3HTML=`<div class="ov-sum3">
    <button type="button" class="ov-scard sc-quiz" data-a="${combined?'ov-pick-quiz':'ov-open-quiz'}">
      <div class="ov-scard-top"><h3><i class="ov-kic" aria-hidden="true">${ic('book')}</i>Quiz</h3>${pastOnly?'':ring(pct,'of questions tried')}</div>
      ${pastOnly?`<div class="ov-scard-val">Past quizzes</div><p class="ov-scard-sub">${all.past} available for practice</p>`:`
      <div class="ov-scard-val">${tried}<i>/${all.t}</i></div>
      ${nextQuiz?`<p class="ov-scard-sub"><b>${esc(nextQuiz.project?nextQuiz.project+' · '+nextQuiz.name:nextQuiz.name)}</b> · <time datetime="${nextQuiz.date}">${esc(quizDateLabel(nextQuiz.date))}</time></p>`:''}
      <p class="ov-scard-sub">${tried?`${acc}% right · ${all.w?all.w+' wrong to review':'no wrong answers 🎉'}`:all.t?'Tap to start practising':'Upload notes to make questions'}</p>
      <div class="ov-bar" role="progressbar" aria-label="Questions tried" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>`}
      <div class="ov-scard-foot"><span>${pastOnly?'Review past quizzes':'Open Quiz'}</span></div>
    </button>
    <button type="button" class="ov-scard sc-tk" data-a="${tu?(combined?'ov-pick-tracker':'tracker-open'):'see-login'}">
      <div class="ov-scard-top"><h3><i class="ov-kic" aria-hidden="true">${ic('clipboard')}</i>Tracker</h3>${tu?ring(taskPct,'of to-dos complete'):''}</div>
      <div class="ov-scard-val">${tu?(tasks.length?`${tasks.length} ${tasks.length===1?'to-do':'to-dos'}`:'All clear'):'–'}</div>
      <p class="ov-scard-sub">${tu?(nextTask?'Next: '+esc(nextTask.text)+(tasks.length>1?` (+${tasks.length-1} more)`:''):(doneN?doneN+' of '+taskTotal+' done':'No to-do items yet.')):'Sign in to track tasks'}</p>
      <div class="ov-scard-foot"><span>${tu?'Open Tracker':'Sign in'}</span></div>
    </button>
    <button type="button" class="ov-scard sc-dl${next&&nIn<=7?' soon':''}" data-a="ov-jump">
      <div class="ov-scard-top"><h3><i class="ov-kic" aria-hidden="true">${ic('calendar')}</i>Next deadline</h3>${next?ring(deadlinePct,'of the final week elapsed'):''}</div>
      <div class="ov-scard-val">${next?esc(ovWhen(nIn)):'None'}</div>
      <p class="ov-scard-sub">${next?._pname?`<span class="ov-tag proj">${esc(next._pname)}</span> `:''}${next?esc(next.title):'Add a date or import a timetable'}</p>
      ${next?`<p class="ov-scard-sub"><time datetime="${esc(next.date)}">${esc(nextDate)}</time> · Final-week countdown</p>`:''}
      <div class="ov-scard-foot"><span>View Timeline</span></div>
    </button>
  </div>`;
  const timelineView=combined&&ls.get('amlq-ov-class-week',false)?'week':OV.view;
  app.innerHTML=`<div class="dashboard-head ov-head-row"><div class="ov-title-wrap"><button type="button" class="btn alt ov-hico" data-a="projects" title="Manage projects" aria-label="Manage projects">${ic('folder')}</button><div class="ov-title-col"><h2 id="ov-head"><span>${OV.allProjs?'All Projects':esc(PNAME)}</span>${EMPTY||OV.allProjs?'':'<button class="ov-ren" data-a="ov-rename" title="Rename project" aria-label="Rename project">✏️</button>'}</h2><p class="mut">${OV.allProjs?`${allP.length} projects`:'Project overview'}</p></div></div><div class="row"><button type="button" class="chip" id="ov-link-folders" data-a="open-onboard" hidden style="min-height:40px;height:40px;padding:0 12px;border-radius:10px;gap:6px;font-size:13px;white-space:nowrap" title="Link your local folders">${ic('folder')}<span>Link folders</span></button>${ntBtn}<button class="btn alt ov-hico" data-a="timetable-open" title="Timetable" aria-label="Timetable">${ic('calendar')}</button><button class="btn alt ov-hico" data-a="obs-open" title="Obsidian notes" aria-label="Obsidian notes">${ic('obsidian')}</button></div></div>
  ${switcherHTML}
  <form class="zone ov-note-quick" id="ov-note-quick" aria-label="Quick note"><input id="ov-note-title" type="text" maxlength="160" aria-label="Note title" placeholder="Quick note…"><button type="submit" class="btn">${ic('plus')} Add</button><button type="button" class="chip" data-a="notes-open">Notes</button><p class="mut" id="ov-note-status" role="status"></p></form>
  ${sum3HTML}
  <div class="gap"></div>
  <section class="zone ov-tlz" id="ov-tl"><div class="ov-tlhead"><div><h3>🗓 ${combined?'All projects timeline':'Timeline'}</h3><p class="mut">${ev.length?`${up.length} coming up${past.length?' · '+past.length+' past':''} · saved on this device`:'Tests, project deadlines, presentations and HBL weeks. Saved on this device.'}</p></div>
    <div class="row"><div class="set-tabs" style="margin:0" role="tablist" aria-label="Timeline view"><button type="button" role="tab" aria-selected="${timelineView==='sem'}" class="chip${timelineView==='sem'?' on':''}" data-a="ov-view" data-v="sem">${esc(uiLbl('sem'))}</button><button type="button" role="tab" aria-selected="${timelineView==='today'}" class="chip${timelineView==='today'?' on':''}" data-a="ov-view" data-v="today">Today’s Classes</button>${combined?`<button type="button" role="tab" aria-selected="${timelineView==='week'}" class="chip${timelineView==='week'?' on':''}" data-a="ov-view" data-v="week">Weekly Classes</button>`:''}</div>${timelineView==='week'?'<button type="button" class="chip" data-a="tt-settings">Display options</button>':''}${!OV.imp?'<button class="btn ov-hico" data-a="ov-new" title="Add date" aria-label="Add date">＋</button>':''}${OV.imp?'':`<input type="file" id="ov-pdf" accept=".pdf,application/pdf,.csv,text/csv,.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" multiple hidden>`}<details class="xio"><summary class="chip ov-ic" aria-label="More timeline options" title="More">⋯</summary><div class="pf-menu" role="menu">${OV.imp?'':`<label role="menuitem" for="ov-pdf" style="cursor:pointer;display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;font-size:13px">${ic('file')}<span>Import timetable (PDF/CSV)</span></label>`}${timelineView==='sem'?ovRelinkMenuItem(evAll):''}${ev.length?`<button role="menuitem" data-a="ov-export-csv">Export timeline CSV</button>${combined?'':`<button role="menuitem" data-a="ov-clearpast"${past.length?'':' disabled'}>Clear past dates</button><button role="menuitem" data-a="ov-clearall">🗑️ Delete all</button>`}`:''}</div></details></div></div>
    ${OV.msg?`<p class="mut ov-msg" role="status">${esc(OV.msg)}</p>`:''}
    ${OV.imp?ovImpHTML():''}
    ${timelineView==='week'?ovWeeklyClassesHTML(new Date()):timelineView==='today'?ovTodayClassesHTML(combined?'':PNAME):`${ovSemesterHTML(ev,false)}${OV.mode==='list'?`${up.length?`<ul class="ov-list">${up.map(item).join('')}</ul>`:ev.length?'<p class="mut" style="margin:14px 0 0">Nothing coming up.</p>':'<p class="mut" style="margin:14px 0 0">No dates yet. Click <b>＋</b> or import a timetable.</p>'}${past.length?`<details class="ov-past"><summary class="mut">Past (${past.length})</summary><ul class="ov-list">${past.map(item).join('')}</ul></details>`:''}`:''}`}
  </section>`;
  const quickNote=app.querySelector('#ov-note-quick');
  quickNote.onsubmit=ev=>{ev.preventDefault();ntOpenEditModal(null,quickNote.querySelector('input').value.trim())};
  quickNote.addEventListener('paste',ev=>{
    const images=ntClipboardImages(ev.clipboardData);
    if(!images.length)return;
    ev.preventDefault();
    ntOpenEditModal(null,quickNote.querySelector('input').value.trim(),{focusDetails:true,images});
  });
  showSelectedProject(app.querySelector('.ov-sw-bar'));
  OV.msg='';ovHint();ovUpdateImport();if(typeof ovSyncLinkFoldersBtn==='function')void ovSyncLinkFoldersBtn();if(timelineView==='sem'&&OV.mode==='weeks')ovCenterNowWeek();if(timelineView==='week')ovCenterTodayClass();
}
app.addEventListener('keydown',e=>{if((VIEW==='overview'||VIEW==='timetable')&&e.key==='Enter'&&(e.target.id==='ov-title'||e.target.id==='ov-date')){e.preventDefault();ovSaveForm(VIEW==='timetable')}});
