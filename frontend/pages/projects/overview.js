const ovKey=()=>'amlq-timeline:'+(tkPid()||'aml');
const ovLoadProj=pid=>{const a=ls.get('amlq-timeline:'+pid,[]);return (Array.isArray(a)?a:[]).filter(e=>e&&typeof e.title==='string'&&ovValidDate(e.date)).sort((x,y)=>x.date.localeCompare(y.date))};
function ovSaveProj(pid,a){ls.set('amlq-timeline:'+pid,a.slice(0,200));checkTimelineReminders()}
function ovSortProjects(list){
  const sortMode=ls.get('amlq-proj-sort','default')||'default';
  const pins=new Set(Array.isArray(ls.get('amlq-proj-pins',[]))?ls.get('amlq-proj-pins',[]):[]);
  const nextDate=id=>{
    const evs=ovLoadProj(id).filter(e=>!ovIsDone(e)&&ovIn(e.date)>=0);
    return evs.length?evs[0].date:'9999-12-31';
  };
  const pendCount=id=>ovLoadProj(id).filter(e=>!ovIsDone(e)).length;
  return list.slice().sort((a,b)=>{
    const pa=pins.has(a.id)?0:1,pb=pins.has(b.id)?0:1;
    if(pa!==pb)return pa-pb;
    if(sortMode==='az')return a.name.localeCompare(b.name);
    if(sortMode==='za')return b.name.localeCompare(a.name);
    if(sortMode==='soonest')return nextDate(a.id).localeCompare(nextDate(b.id))||a.name.localeCompare(b.name);
    if(sortMode==='pending')return (pendCount(b.id)-pendCount(a.id))||a.name.localeCompare(b.name);
    return 0;
  });
}
function ovInferProjName(pid,evs,trackerNames=[],quizNames=[]){
  try{
    const tks=ls.get('amlq-trackers',[]);
    if(Array.isArray(tks)){
      const hit=tks.find(t=>t&&(t.pid===pid||t.projId===pid)&&t.projName);
      if(hit)return hit.projName;
    }
  }catch{}
  const mods=Object.keys(ovGetModDay());
  /* First prioritize the leading module token at the start of each event title (e.g. "AIM Assign 2...") */
  const leadCounts={};
  for(const e of evs||[]){
    const t=String(e?.title||'').trim();if(!t)continue;
    const tok=(t.split(/[\s·–\-:]+/)[0]||'').toUpperCase();
    if(tok&&mods.includes(tok))leadCounts[tok]=(leadCounts[tok]||0)+1;
  }
  const topLead=Object.entries(leadCounts).sort((a,b)=>b[1]-a[1])[0];
  if(topLead)return topLead[0];
  const namedModules=[...new Set([...trackerNames,...quizNames].flatMap(name=>{
    const moduleName=name.split(/[\s·–:/-]+/)[0].toUpperCase();
    return mods.includes(moduleName)?[moduleName]:[];
  }))];
  if(namedModules.length===1)return namedModules[0];
  const counts={};
  for(const e of evs||[]){
    const t=String(e?.title||'').trim();if(!t)continue;
    for(const m of mods){
      if(new RegExp('\\b'+m+'\\b','i').test(t)){counts[m]=(counts[m]||0)+1;break}
    }
  }
  const top=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0];
  if(top)return top[0];
  const first=String(evs?.[0]?.title||'').trim();
  const pm=/^([A-Za-z0-9]{2,14})\s*(?:·|–|-|:|\s+(?:Test|Assign|ICA|Pract|Project|Lab))/i.exec(first);
  return pm?pm[1].toUpperCase():trackerNames.length===1?trackerNames[0]:pid.toUpperCase();
}
const ovDeletedProjectIds=()=>new Set([...lsr(DEADKEY,[]),...SY.projectDeletes]);
function ovRecoverOrphanProjects(){
  const dead=ovDeletedProjectIds(),candidates=new Map(),known=new Map(PROJS.map(p=>[p.id,p]));
  const namesLower=new Set(PROJS.map(p=>String(p.name||'').toLowerCase()));
  const candidate=pid=>{
    if(!pid||pid==='aml'||dead.has(pid)||known.has(pid)&&!known.get(pid).recovered)return null;
    if(!candidates.has(pid))candidates.set(pid,{events:[],trackerNames:new Set(),quizNames:[]});
    return candidates.get(pid);
  };
  for(const tracker of tkLoad().people){
    if(tracker.parent||typeof tracker.proj!=='string')continue;
    const source=candidate(tracker.proj),name=tkCut(tracker.name,60).trim();
    if(source&&name)source.trackerNames.add(name);
  }
  try{
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(key?.startsWith('amlq-timeline:')){
        const events=ls.get(key,[]);
        if(!Array.isArray(events)||!events.length)continue;
        const source=candidate(key.slice('amlq-timeline:'.length));
        if(source)source.events=events;
      }else if(key?.startsWith('amlq-p-')&&key.endsWith(':quiz-sets')){
        const sets=quizSets(key.slice(0,-':quiz-sets'.length));
        if(!sets.length)continue;
        const source=candidate(key.slice('amlq-p-'.length,-':quiz-sets'.length));
        if(source)source.quizNames=sets.map(set=>set.name.trim());
      }
    }
  }catch{}
  let changed=0;
  for(const [pid,source] of candidates){
    const name=ovInferProjName(pid,source.events,[...source.trackerNames],source.quizNames),lower=name.toLowerCase();
    const existing=known.get(pid);
    if(existing){
      const oldName=String(existing.name||'').toLowerCase();
      if(oldName===lower||namesLower.has(lower)||name===pid.toUpperCase())continue;
      namesLower.delete(oldName);existing.name=name;
    }else PROJS.push({id:pid,name,labs:[],qs:[],files:{},recovered:true});
    namesLower.add(lower);changed++;
  }
  if(changed)ls.set(PKEY,PROJS);
  return changed;
}
function ovAllProjects(){
  const map=new Map(),dead=ovDeletedProjectIds();
  const baseName=(typeof PROJ!=='undefined'&&!PROJ&&typeof PNAME==='string'&&PNAME)?PNAME:'AML';
  map.set('aml',baseName);
  if(Array.isArray(PROJS))for(const p of PROJS)if(p&&p.id)map.set(p.id,p.name||p.id);
  try{
    for(let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);
      if(k&&k.startsWith('amlq-timeline:')){const id=k.slice(14);if(id&&!dead.has(id)&&!map.has(id))map.set(id,id.toUpperCase())}
    }
  }catch{}
  return ovSortProjects([...map.entries()].map(([id,name])=>({id,name})));
}
function ovBelongsToProject(e,projName){
  const mods=Object.keys(ovGetModDay());
  const pUp=String(projName||'').toUpperCase();
  const pMod=mods.find(m=>new RegExp('\\b'+m.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b').test(pUp)||pUp.includes('('+m+')'));
  if(!pMod)return true;
  const tUp=String(e?.title||'').toUpperCase();
  const firstTok=(tUp.split(/[\s·\-:]+/)[0]||'');
  if(!firstTok||!mods.includes(firstTok))return true;
  return firstTok===pMod;
}
function ovOpenOrderModal(){
  document.getElementById('ord-bd')?.remove();
  const bd=document.createElement('div');
  bd.id='ord-bd';bd.className='ov-mbd';
  const sorts=[
    ['default','Default'],
    ['soonest','Soonest'],
    ['pending','Most pending'],
    ['az','A → Z'],
    ['za','Z → A']
  ];
  const refresh=()=>{if(VIEW==='timetable')timetablePage();else if(VIEW==='proj')projects();else if(VIEW==='overview')overviewPage()};
  const render=()=>{
    const curSort=ls.get('amlq-proj-sort','default')||'default';
    const pins=new Set(Array.isArray(ls.get('amlq-proj-pins',[]))?ls.get('amlq-proj-pins',[]):[]);
    const list=ovAllProjects();
    bd.innerHTML=`<div class="ov-mcard" id="ord-modal" role="dialog" aria-modal="true" aria-label="Sort and pin projects">
      <div class="ov-mhead"><h3>Sort &amp; Pin</h3><button type="button" class="ov-mx" data-ord="close" aria-label="Close">✕</button></div>
      <div class="ov-mpills">
        <div class="ov-mprow"><span>Sort by</span><div class="ov-mpgrp">${sorts.map(([k,l])=>`<button type="button" class="chip${curSort===k?' on':''}" data-ord="sort" data-v="${k}">${l}</button>`).join('')}</div></div>
        <div class="ov-mprow"><span>Pin to top (tap to toggle)</span><div class="ov-mpgrp">${list.map(p=>`<button type="button" class="chip${pins.has(p.id)?' on':''}" data-ord="pin" data-v="${esc(p.id)}">${pins.has(p.id)?'📌 ':''}${esc(p.name)}</button>`).join('')}</div></div>
      </div>
      <div class="ov-mfoot"><button type="button" class="btn alt" data-ord="reset">Reset</button><div class="ov-mfoot-r"><button type="button" class="btn" data-ord="close">Done</button></div></div>
    </div>`;
  };
  render();document.body.append(bd);
  bd.addEventListener('click',ev=>{
    if(ev.target===bd){bd.remove();return}
    const b=ev.target.closest('[data-ord]');if(!b)return;
    const act=b.dataset.ord,val=b.dataset.v||'';
    if(act==='close'){bd.remove();return}
    if(act==='conn'){bd.remove();SETTAB='connections';ls.set('amlq-settab','connections');settings();window.scrollTo(0,0);return}
    if(act==='reset'){
      ls.set('amlq-nav-admin-hidden',false);ls.set('amlq-proj-sort','default');ls.set('amlq-proj-pins',[]);refresh();render();return}
    if(act==='sort'){ls.set('amlq-proj-sort',val||'default');refresh();render();return}
    if(act==='pin'&&val){
      const pins=new Set(Array.isArray(ls.get('amlq-proj-pins',[]))?ls.get('amlq-proj-pins',[]):[]);
      if(pins.has(val))pins.delete(val);else pins.add(val);
      ls.set('amlq-proj-pins',[...pins]);
      refresh();render();
    }
  });
  const onKey=ev=>{if(ev.key==='Escape'){bd.remove();document.removeEventListener('keydown',onKey)}};
  document.addEventListener('keydown',onKey);
}
function ovNamedProject(text,projects){
  const code=String(text||'').trim().toUpperCase().match(/^[A-Z][A-Z0-9]*(?=\s|[·:–—-]|$)/)?.[0];
  if(!code)return null;
  const isModule=Object.hasOwn(ovGetModDay(),code);
  if(!isModule&&!/^[A-Z0-9]+\s*[·:]/i.test(String(text).trim()))return null;
  const matches=projects.filter(p=>p.name.toUpperCase()===code||
    (isModule&&p.name.toUpperCase().match(/[A-Z0-9]+/g)?.includes(code)));
  return matches.length===1?matches[0]:null;
}
function ovRelinkMenuItem(events){
  const count=events.filter(e=>e._pid!==e._projectId).length;
  return count?`<button role="menuitem" data-a="tt-relink">🔗 Link ${count} project date${count===1?'':'s'}</button>`:'';
}
function ovRelinkControl(events){return ''}
function ovRelinkReview(){
  const scope=VIEW==='timetable'?TT.proj:OV.allProjs?'all':(tkPid()||'aml');
  const matches=ovLoadAll().filter(e=>e._pid!==e._projectId&&(scope==='all'||e._projectId===scope));
  if(!matches.length)return;
  const names=new Map(ovAllProjects().map(project=>[project.id,project.name]));
  const groups=new Map();
  matches.forEach((e,index)=>{
    if(!groups.has(e._projectId))groups.set(e._projectId,[]);
    groups.get(e._projectId).push({e,index});
  });
  const dialog=document.createElement('dialog');
  dialog.className='tt-link-review';
  dialog.setAttribute('aria-labelledby','tt-link-title');
  dialog.innerHTML=`<form>
    <header><h3 id="tt-link-title">Move timetable dates</h3><p>Choose which dates to move. Their dates and reminders stay the same.</p></header>
    <div class="tt-link-list">${[...groups.entries()].map(([id,rows])=>`<details${groups.size===1?' open':''}>
      <summary><b>${esc(names.get(id)||id)}</b><span>${rows.length} date${rows.length===1?'':'s'}</span></summary>
      <ul>${rows.map(({e,index})=>`<li><label><input type="checkbox" value="${index}" checked><span><b>${esc(e.title)}</b><small>${esc(ovNice(e.date))} · From ${esc(names.get(e._pid)||e._pid)}</small></span></label></li>`).join('')}</ul>
    </details>`).join('')}</div>
    <footer><button type="button" class="btn alt" autofocus>Cancel</button><button type="submit" class="btn">Move ${matches.length} dates</button></footer>
  </form>`;
  const form=dialog.querySelector('form'),submit=form.querySelector('[type=submit]');
  const chosen=()=>[...form.querySelectorAll('input:checked')].map(input=>matches[Number(input.value)]);
  const update=()=>{
    const count=chosen().length;
    submit.disabled=!count;
    submit.textContent=`Move ${count} date${count===1?'':'s'}`;
  };
  form.onchange=update;update();
  form.querySelector('[autofocus]').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  form.onsubmit=event=>{
    event.preventDefault();
    const selected=chosen();
    if(!selected.length)return;
    dialog.close();

    let moved=0;
    try{
      for(const e of selected){
        const source=ovLoadProj(e._pid),original=source.find(item=>item.id===e.id);
        if(!original||original.projectPinned||ovNamedProject(original.title,ovAllProjects())?.id!==e._projectId)continue;
        const target=ovLoadProj(e._projectId);
        const same=target.some(item=>item.id===original.id&&item.title===original.title&&item.date===original.date);
        if(!same){
          if(target.length>=200)continue;
          const id=target.some(item=>item.id===original.id)?crypto.randomUUID():original.id;
          ovSaveProj(e._projectId,[...target,{...original,id,projectPinned:true}]);
        }
        ovSaveProj(e._pid,source.filter(item=>item.id!==e.id));
        moved++;
      }
    }catch{}
    const msg=moved===selected.length?`Moved ${moved} date${moved===1?'':'s'}.`:`Moved ${moved} of ${selected.length} dates. Review the remaining dates to try again.`;
    if(VIEW==='timetable'){TT.msg=msg;timetablePage()}else{OV.msg=msg;overviewPage()}
  };
  document.body.append(dialog);
  dialog.showModal();
}
function ovLoadAll(projects=ovAllProjects()){
  const out=[];
  for(const p of projects){
    for(const e of ovLoadProj(p.id)){
      const destination=e.projectPinned?null:ovNamedProject(e.title,projects);
      out.push({...e,_pid:p.id,_projectId:destination?.id||p.id,_pname:destination?.name||p.name});
    }
  }
  return out.sort((x,y)=>x.date.localeCompare(y.date));
}
function ovAdlAssessmentDate(event){
  const {mod,assess,pct}=ovSig(event);
  if(mod!=='adl'||pct!=='35')return '';
  if(assess==='test 2'&&event.kind==='test'&&['2027-01-18','2027-01-19'].includes(event.date))return '2027-01-18';
  if(assess==='assign 2'&&event.kind==='deadline'&&['2027-02-08','2027-02-14'].includes(event.date))return '2027-02-14';
  return '';
}
function ovVisibleAssessments(events){
  const preferred=new Map(),duplicates=new Set();
  for(const event of events){
    const date=ovAdlAssessmentDate(event);
    if(!date||event.date!==date)continue;
    if(preferred.has(date))duplicates.add(event);
    else preferred.set(date,event);
  }
  return events.filter(event=>{
    if(duplicates.has(event))return false;
    if(event.kind==='other'&&event.date==='2027-01-11'&&
      /^ADL[ ·]+Assign(?:ment)? 2 \(35%\)[ ,]+released\b/i.test(event.title))return false;
    const date=ovAdlAssessmentDate(event);
    return !preferred.has(date)||preferred.get(date)===event;
  });
}
const UI_LBL_DEF={sem:'Test/Project',classes:'Classes',list:'List',project:'Project'};
function uiLbls(){const s=ls.get('amlq-ui-lbls',null);return {...UI_LBL_DEF,...(s&&typeof s==='object'?s:{})}}
const uiLbl=k=>uiLbls()[k]||UI_LBL_DEF[k]||k;
const TT={view:ls.get('amlq-tt-view','sem')==='classes'?'classes':'sem',mode:ls.get('amlq-tt-mode','weeks')==='list'?'list':'weeks',kind:['all','tests','projects'].includes(ls.get('amlq-tt-kind','all'))?ls.get('amlq-tt-kind','all'):'all',clsMode:ls.get('amlq-cls-mode','day')==='week'?'week':'day',selDate:'',proj:'all',form:false,edit:null,editPid:'',prefillDate:'',msg:'',use24:!!ls.get('amlq-cls-24h',false),autoDone:ls.get('amlq-tt-autodone',true)!==false};
function ovMatchesKind(e,kf){
  if(kf==='tests')return e.kind==='test'||e.kind==='lab';
  if(kf==='projects')return e.kind==='deadline'||e.kind==='presentation';
  return true;
}
function ovIsDone(e){
  if(!e)return false;
  if(e.done===true)return true;
  if(!TT.autoDone)return false;
  const n=ovIn(e.date);
  let passed=false,endMs=0;
  if(n<0){
    passed=true;
    const d=ovDay(e.date);d.setHours(23,59,59,999);endMs=d.getTime();
  }else if(n===0){
    const isOnline=e.tProctor==='non-proctored'||/\b(non[-\s]?proctor(?:ed)?|online\s+(?:test|quiz|exam))\b/i.test(String(e.title||'')+' '+String(e.desc||''));
    const looksTest=/\b(re-?test|test|quiz|exam)\b/i.test(String(e.title||''));
    const isF2F=((e.kind==='test'||looksTest)&&!isOnline)||e.kind==='presentation'||e.kind==='lab';
    if(isF2F){
      const now=new Date(),nowMins=now.getHours()*60+now.getMinutes();
      let endMins=18*60;
      try{
        const cls=typeof ovMatchClass==='function'?ovMatchClass(e):null;
        const span=cls&&typeof ovParseMins==='function'?ovParseMins(cls.time):null;
        if(span&&Number.isFinite(span.e))endMins=span.e;
      }catch{}
      if(nowMins>=endMins){
        passed=true;
        const d=ovDay(e.date);d.setHours(Math.floor(endMins/60),endMins%60,0,0);endMs=d.getTime();
      }
    }
  }
  if(!passed)return false;
  if(e.done===false&&e.reopenedAt&&e.reopenedAt>=endMs)return false;
  return true;
}
const OV_KINDS={test:'Test',deadline:'Project deadline',presentation:'Presentation / Project',lab:'Lab / practical',hbl:'HBL (no class)',other:'Other'};
const OV_TEST_PROCTOR={'':'— Any',proctored:'Proctored (F2F)','non-proctored':'Non-proctored (Online)'};
const OV_TEST_BOOK={'':'— Any',open:'Open book',closed:'Closed book'};
const OV_TEST_FMT={'':'— Any','mcq-saq':'MCQ + SAQ',practical:'Practical',both:'Practical + MCQ/SAQ'};
const OV_Y2S2_START='2026-10-19';
const OV_Y2S2_WEEKS=18;
const OV_Y2S2_BREAKS=[10,11];
const OV_OFF_WKS_KEY='amlq-off-weeks-v1';
function ovOffWeeks(){
  const saved=ls.get(OV_OFF_WKS_KEY,null);
  if(saved&&typeof saved==='object'&&!Array.isArray(saved))return saved;
  return {10:'Term Break',11:'Term Break',12:'Open House'};
}
function ovWeekOffLabel(w){
  if(!w||w<=0)return '';
  const m=ovOffWeeks();
  return Object.prototype.hasOwnProperty.call(m,String(w))?String(m[String(w)]||'Off Week'):'';
}
function ovToggleOffWeek(w){
  const k=String(w),save=label=>{
    const m={...ovOffWeeks()};if(label)m[k]=label;else delete m[k];
    ls.set(OV_OFF_WKS_KEY,m);
    if(VIEW==='timetable')timetablePage();
    else if(VIEW==='overview')overviewPage();
  };
  if(Object.prototype.hasOwnProperty.call(ovOffWeeks(),k))return save('');
  askText(`No school in week ${w}?`,'Why (for example Open House, HBL, Term Break)',w===12?'Open House':'Off Week','Mark as off',save,'Off Week');
}
const OV_MOD_DAY={AML:0,ADL:0,DAAPEM:0,AIM:1,PCS2:1,EGX:1,DBBD:2,RR:2,MLO:3};
const OV_CLASSES=[
  {day:1,label:'Monday',items:[
    {time:'09:00 – 11:50',mod:'AML',kind:'Lab (IT2222 LAB03)',loc:'L.535 SIT · CL9',lec:'BRANDONO',wks:'Wk 1–17'},
    {time:'12:00 – 12:50',mod:'DAAPEM',kind:'PEM (IT-DAA PEM22)',loc:'L.506 SIT',lec:'STEVENNG',wks:'Wk 1–17'},
    {time:'14:00 – 16:50',mod:'ADL',kind:'Lab (IT2221 LAB03)',loc:'L.539 SIT · CL11',lec:'KEELR',wks:'Wk 1–17'}
  ]},
  {day:2,label:'Tuesday',items:[
    {time:'08:00 – 08:50',mod:'AIM',kind:'Lecture (IT2225 LEC01)',loc:'E-Learning SIT',lec:'VINCENTMAC',wks:'Wk 1–17',elearn:true},
    {time:'09:00 – 11:50',mod:'AIM',kind:'Lab (IT2225 LAB03)',loc:'L.638 SIT · CL21',lec:'VINCENTMAC',wks:'Wk 1–17'},
    {time:'12:00 – 12:50',mod:'PCS2',kind:'Tutorial (ITX298 TUT10)',loc:'L.520 SIT',lec:'STEVENNG',wks:'Wk 2–16'},
    {time:'14:00 – 14:50',mod:'EGX',kind:'Tutorial (EGX212 TUT11)',loc:'LTN-6 SEG · N4-LT6',lec:'LEONGWS',wks:'Wk 2–16'}
  ]},
  {day:3,label:'Wednesday',items:[
    {time:'12:00 – 14:50',mod:'DBBD',kind:'Lab (IT2224 LAB03)',loc:'L.539 SIT · CL11',lec:'KEELR',wks:'Wk 1–17'},
    {time:'16:00 – 16:50',mod:'RR',kind:'Tutorial (ITX296 TUT11)',loc:'L.506 SIT · TR6',lec:'SHARONTA',wks:'Wk 2–16'}
  ]},
  {day:4,label:'Thursday',items:[
    {time:'09:00 – 11:50',mod:'MLO',kind:'Lab (IT2223 LAB03)',loc:'L.637 SIT · CL20',lec:'1ANDYLEE',wks:'Wk 1–17'}
  ]},
  {day:5,label:'Friday',items:[
    {time:'08:00 – 08:50',mod:'AML',kind:'Lecture (IT2222 LEC01)',loc:'E-Learning SIT',lec:'BRANDONO',wks:'Wk 1–17',elearn:true},
    {time:'12:00 – 12:50',mod:'DBBD',kind:'Lecture (IT2224 LEC01)',loc:'E-Learning SIT',lec:'HENGRUUIE',wks:'Wk 1–17',elearn:true},
    {time:'14:00 – 14:50',mod:'ADL',kind:'Lecture (IT2221 LEC01)',loc:'E-Learning SIT',lec:'LEONGSIANG',wks:'Wk 1–17',elearn:true},
    {time:'16:00 – 16:50',mod:'MLO',kind:'Lecture (IT2223 LEC01)',loc:'E-Learning SIT',lec:'CHOWKIMFOO',wks:'Wk 1–17',elearn:true}
  ]}
];
