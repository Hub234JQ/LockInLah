function projectQuizzes(key,pid){
  const base={id:'',name:mainQuizName(key,pid==='aml'),schedule:ls.get(key+':test-date',null)};
  const today=ovIso(new Date()),tests=quizTimetableTests(pid);
  return [base,...quizSets(key)].map(set=>{
    const value=set.schedule?.eventId?tests.find(e=>e.id===set.schedule.eventId)?.date:set.schedule?.date;
    const date=ovValidDate(value)?value:'';
    return {...set,date,past:!!date&&date<today};
  });
}
const quizDateLabel=date=>ovDay(date).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const nextDatedQuiz=quizzes=>quizzes.filter(quiz=>quiz.date&&!quiz.past).sort((a,b)=>a.date.localeCompare(b.date))[0];
function openScheduledQuiz(preferNext=false){
  if(EMPTY)return home();
  const quizzes=projectQuizzes(KEY,tkPid()),selected=quizzes.find(quiz=>quiz.id===quizSetId);
  if(preferNext||selected?.past){
    const usable=quizzes.filter(quiz=>quiz.id||quiz.date||!PROJ||PROJ.qs.length);
    const active=usable.filter(quiz=>!quiz.past);
    const next=nextDatedQuiz(active)||active.find(quiz=>quiz.id===quizSetId)||active[0]
      ||(selected?.past?selected:usable.filter(quiz=>quiz.past).sort((a,b)=>b.date.localeCompare(a.date))[0]);
    if(next&&next.id!==quizSetId)useQuizSet(next.id);
  }
  home();
}
/* the quiz name is the menu: every quiz of this project, past ones and New quiz */
/* one tab for each quiz in this project: next tests first, then past ones, then New quiz */
function quizTabsHTML(quizzes){
  if(ls.get(KEY+':main-hidden',false))quizzes=quizzes.filter(quiz=>quiz.id);
  const upcoming=quizzes.filter(quiz=>!quiz.past).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'));
  const past=quizzes.filter(quiz=>quiz.past).sort((a,b)=>b.date.localeCompare(a.date));
  return `<div class="ov-sw-bar project-strip quiz-tabs" role="group" aria-label="Quizzes in ${esc(PNAME)}">${[...upcoming,...past].map(({id,name,date,past})=>`<button type="button" class="chip${id===quizSetId?' on':''}${past?' past':''}" aria-pressed="${id===quizSetId}" data-a="quiz-set-select" data-v="${esc(id)}"${date?` title="${past?'Past quiz':'Test'} ${esc(quizDateLabel(date))}"`:''}>${esc(name)}</button>`).join('')}<button type="button" class="chip quiz-new" data-a="quiz-set-add">${ic('plus')}New quiz</button></div>`;
}
/* everything that is not needed to start a quiz */
function quizMoreHTML(quizzes,all){
  return `<details class="xio"><summary class="btn alt ov-hico" title="More" aria-label="More quiz options">⋯</summary><div class="pf-menu" role="menu">
    ${FEAT.games?`<button role="menuitem" data-a="live-game" title="Host or join a live quiz">${ic('radio')}Live</button>`:''}
    ${SAMPLE&&LABS.length?`<button role="menuitem" data-a="quiz-gen" ${GENNING||!CFG.labs.length?'disabled':''} title="Generate new questions with AI">${ic('sparkle')}AI questions</button>`:''}
    ${all.w&&FEAT.ai&&SAMPLE?'<button role="menuitem" data-a="ai-mistakes" title="Revi looks at your wrong answers and explains them">💡 Ask AI about my mistakes</button>':''}
    <button role="menuitem" data-a="ai-export" title="Copy or download your progress to paste into any AI">📤 Export for AI</button>
    ${separateQuiz?'':'<button role="menuitem" data-a="imp" title="Import a project file, notes or slides">📥 Import file</button>'}
    <button role="menuitem" data-a="projects" title="See, add or switch projects">📁 Projects</button></div></details>`;
}
/* daily quiz: it lives in Alerts. The number of minutes, or 0 for off */
const DQ_MIN_KEY='amlq-dq-min',DQ_MINS=[[0,'Off'],[3,'3 min'],[5,'5 min'],[10,'10 min'],[15,'15 min']];
const dqMin=()=>{const v=Number(ls.get(DQ_MIN_KEY,5));return DQ_MINS.some(([m])=>m===v)?v:5};
window.dailyQuizMinutes=()=>dqMin()||5;
let QUIZ_FILTER_OPEN=false;
document.addEventListener('toggle',e=>{if(e.target?.matches?.('.quiz-filter'))QUIZ_FILTER_OPEN=e.target.open},true);
function useQuizSet(id){
  if(id&&!quizSets().some(set=>set.id===id))return false;
  if(quizSetId!==id){
    cancelGeneration();
    TRK='lab';TRK_RUN=null;TRK_OPEN=false;GENDEL=false;GENMSG='';RVLIST=null;
  }
  quizSetId=id;
  ls.set(activeQuizKey(),id);
  loadQuizBank();
  return true;
}
function selectQuizSet(id,addQuestions=false){
  if(!useQuizSet(id))return;
  STARTMSG='';
  if(addQuestions)quizFolderShow();else home();
  app.querySelector('.quiz-tabs .on')?.focus({preventScroll:true});
}
/* Link a typed quiz test date to a Timetable test event so Timetable, Overview, Alerts and Revi all see it. */
function syncQuizDateToTimetable(pid,quizName,date,prevEventId){
  if(!pid)return date?{date}:null;
  const list=ovLoadProj(pid);
  if(!date){
    if(prevEventId&&list.some(e=>e.id===prevEventId&&e.fromQuiz)){
      ovSaveProj(pid,list.filter(e=>e.id!==prevEventId));
    }
    return null;
  }
  const title=String(quizName||'Test').trim().slice(0,120)||'Test';
  const own=prevEventId?list.find(e=>e.id===prevEventId&&e.fromQuiz):null;
  if(own){
    ovSaveProj(pid,list.map(e=>e.id===own.id?{...e,title,date}:e));
    return {eventId:own.id};
  }
  const match=list.find(e=>(e.kind==='test'||e.kind==='lab')&&e.date===date&&e.title.toLowerCase()===title.toLowerCase());
  if(match)return {eventId:match.id};
  const evId='qz-'+Math.random().toString(36).slice(2,10);
  ovSaveProj(pid,[...list,{id:evId,title,date,kind:'test',fromQuiz:true}]);
  return {eventId:evId};
}
function editQuizSet(set,base=false){
  closeModal();
  const dialog=document.createElement('dialog');
  dialog.className='start-dialog';
  dialog.setAttribute('aria-labelledby','quiz-set-title');
  const legacy=!!set&&!set.separate;
  const schedule=base?ls.get(KEY+':test-date',null):set?.schedule;
  const testEvents=quizTimetableTests(tkPid());
  const linked=!!schedule?.eventId&&testEvents.some(event=>event.id===schedule.eventId);
  dialog.innerHTML=`<form class="quiz-set-form">
    <h3 id="quiz-set-title">${base||set?'Edit quiz':'New quiz'}</h3>
    <label>Quiz name<input name="name" type="text" maxlength="60" required placeholder="e.g. Test 3" value="${esc(base?baseQuizName():set?.name||'')}" autofocus></label>
    ${testEvents.length?`<div class="quiz-date-field"><label for="quiz-timetable-test">Timetable test</label><select id="quiz-timetable-test" name="testEvent">
      <option value="">Enter a date or leave blank</option>
      ${testEvents.map(event=>`<option value="${esc(event.id)}"${event.id===schedule?.eventId?' selected':''}>${esc(event.title)} · ${esc(quizDateLabel(event.date))}</option>`).join('')}
    </select></div>`:''}
    <div class="quiz-date-field"${linked?' hidden':''}>
      <label id="quiz-test-date-label" for="quiz-test-date">Test date (optional)</label>
      <div class="quiz-date-controls">
        <button id="quiz-test-date" type="button" class="cal-trig quiz-date-picker" aria-haspopup="dialog" aria-labelledby="quiz-test-date-label quiz-test-date-value"><span id="quiz-test-date-value"></span>${ic('calendar')}</button>
        <button type="button" class="chip" data-quiz-date-clear aria-label="Clear test date" hidden>Clear</button>
      </div>
      <input type="hidden" name="testDate" value="${esc(ovValidDate(schedule?.date)?schedule.date:'')}"${linked?' disabled':''}>
    </div>
    <p class="quiz-date-note">${schedule?.eventId&&!linked?'The linked timetable test was removed. ':''}After the test day, this quiz moves to Past quizzes.</p>
    ${legacy?`<fieldset class="quiz-set-topics"><legend>Include topics</legend>
      ${LABS.map(([code,title])=>`<label><input type="checkbox" name="topic" value="${esc(code)}"${set?.topics.includes(code)?' checked':''}><span>${esc(code===title?title:code+' · '+title)}</span></label>`).join('')}
    </fieldset>`:''}
    <p class="mut" role="status" hidden></p>
    <div class="row">${base?`<button type="button" class="chip" data-quiz-main-hide>Remove ${esc(baseQuizName())}</button>`:''}${set?'<button type="button" class="chip" data-quiz-set-remove>Remove quiz</button>':''}<button type="button" class="chip" data-quiz-set-cancel>Cancel</button><button type="submit" class="btn">${base||set?'Save changes':'Create quiz'}</button></div>
  </form>`;
  MODAL=dialog;
  const projectKey=KEY,form=dialog.querySelector('form'),status=form.querySelector('[role=status]');
  const showError=message=>{status.hidden=false;status.textContent=message};
  const dateInput=form.elements.testDate,datePicker=form.querySelector('#quiz-test-date');
  const dateValue=form.querySelector('#quiz-test-date-value'),clearDate=form.querySelector('[data-quiz-date-clear]');
  const setDate=value=>{
    dateInput.value=value;
    dateValue.textContent=value?quizDateLabel(value):'Choose a date';
    clearDate.hidden=!value;
  };
  setDate(dateInput.value);
  datePicker.addEventListener('click',()=>calPick(dateInput.value,setDate));
  clearDate.addEventListener('click',()=>{setDate('');datePicker.focus()});
  form.elements.testEvent?.addEventListener('change',()=>{
    dateInput.disabled=!!form.elements.testEvent.value;
    datePicker.closest('.quiz-date-field').hidden=dateInput.disabled;
  });
  form.addEventListener('submit',e=>{
    e.preventDefault();
    if(KEY!==projectKey){closeModal();return}
    const data=new FormData(form),eventId=data.get('testEvent'),date=data.get('testDate');
    if(eventId&&!quizTimetableTests(tkPid()).some(event=>event.id===eventId)){showError('Choose a test that is still on the timetable.');return}
    if(date&&!ovValidDate(date)){showError('Enter a valid test date.');return}
    const quizTitle=String(data.get('name')||'').trim()||(base?baseQuizName():set?.name||'Test');
    const nextSchedule=eventId?{eventId}:syncQuizDateToTimetable(tkPid(),quizTitle,date,schedule?.eventId);
    if(base){
      const name=String(data.get('name')).trim();
      if(!name){showError('Enter a quiz name.');return}
      if(quizSets().some(item=>item.name.toLowerCase()===name.toLowerCase())){showError('A quiz already has that name.');return}
      if(name!==baseQuizName()){ls.set(KEY+':main-name',name);if(baseQuizName()!==name){showError('Could not save the name in this browser.');return}}
      if(nextSchedule)ls.set(KEY+':test-date',nextSchedule);else ls.del(KEY+':test-date');
      if(JSON.stringify(ls.get(KEY+':test-date',null))!==JSON.stringify(nextSchedule)){showError('Could not save the test date in this browser.');return}
      closeModal();selectQuizSet('');return;
    }
    const name=String(data.get('name')).trim(),topics=data.getAll('topic');
    if(!name||legacy&&!topics.length){showError(legacy?'Enter a name and choose at least one topic.':'Enter a quiz name.');return}
    const sets=quizSets();
    if((name.toLowerCase()===baseQuizName().toLowerCase()&&name!==set?.name)||sets.some(item=>item.id!==set?.id&&item.name.toLowerCase()===name.toLowerCase())){showError('A quiz already has that name.');return}
    const id=set?.id||crypto.randomUUID(),entry=legacy?{id,name,topics}:{id,name,separate:true};
    if(nextSchedule)entry.schedule=nextSchedule;
    ls.set(KEY+':quiz-sets',set?sets.map(item=>item.id===id?entry:item):[...sets,entry]);
    if(!quizSets().some(item=>item.id===id&&JSON.stringify(item)===JSON.stringify(entry))){showError('Could not save the quiz in this browser.');return}
    if(legacy){
      const key=quizSetKey(KEY,id),cfg=ls.get(key+':cfg',null);
      if(Array.isArray(cfg?.labs))ls.set(key+':cfg',{...cfg,labs:[...new Set([...cfg.labs.filter(code=>topics.includes(code)),...topics.filter(code=>!set.topics.includes(code))])]});
    }
    closeModal();selectQuizSet(id,!set);
  });
  form.querySelector('[data-quiz-set-cancel]').onclick=closeModal;
  form.querySelector('[data-quiz-main-hide]')?.addEventListener('click',()=>{
    closeModal();
    showModal('Remove '+baseQuizName()+'?','It will be removed from the quiz list. Other quizzes that use its questions keep working.','Remove',()=>{ls.set(KEY+':main-hidden',true);selectQuizSet(quizSets()[0]?.id||'')},true);
  });
  form.querySelector('[data-quiz-main-show]')?.addEventListener('click',()=>{closeModal();ls.del(KEY+':main-hidden');selectQuizSet('')});
  form.querySelector('[data-quiz-set-remove]')?.addEventListener('click',()=>{
    closeModal();
    const detail=set.separate?`Remove ${esc(set.name)} with its questions, answers, and saved runs?`:`Remove ${esc(set.name)} and its saved runs?`;
    showModal('Remove quiz?',detail,'Remove quiz',()=>{
      if(KEY!==projectKey)return;
      ls.set(KEY+':quiz-sets',quizSets().filter(item=>item.id!==set.id));
      if(quizSets().some(item=>item.id===set.id)){fileResult('Quiz set','Could not remove the quiz set.');return}
      const key=quizSetKey(KEY,set.id);
      for(const suffix of [':cfg',':s',':saved',':bank',':p',':gen',':timer',':folder-imports'])ls.del(key+suffix);
      selectQuizSet('');
    },true);
  });
  dialog.addEventListener('close',()=>{if(MODAL===dialog)MODAL=null;dialog.remove()},{once:true});
  document.body.append(dialog);dialog.showModal();
}

function home(){if(PENDING_VIEW&&tkViewOpen())return;if(takePendingJoin())return;if(signedUser()&&PENDING_CHESS){const c=PENDING_CHESS;PENDING_CHESS=null;chOnlineJoin(c);return}if(signedUser()&&PENDING_TCG&&typeof window.tcgOnlineJoin==='function'){const c=PENDING_TCG;PENDING_TCG=null;window.tcgOnlineJoin(c);return}if(signedUser()&&PENDING_FRIEND){FR.rows=null;FR.msg='';friendsPage();return}if(spotOpen){spotOpen=false;setTimeout(openMusic)}RV=null;VIEW='home';profileDraft=null;
  if(quizSetId&&!currentQuizSet())useQuizSet('');
  if(S?.mode){
    const regular=ls.get(quizKey()+':s',null);
    S=Array.isArray(regular?.ids)&&regular.ids.every(id=>BY[id])?regular:null;
  }
  const liveButton=FEAT.games?`<button type="button" class="chip" data-a="live-game" title="Host or join a live quiz">${ic('radio')}Live</button>`:'';
  if(EMPTY){app.innerHTML=`<div class="dashboard-head"><h2>Quiz</h2>${NEW_DESIGN?'':liveButton}</div><section class="zone" style="text-align:center;padding:36px 18px"><h2 style="font-size:24px;margin-bottom:8px">Make your first quiz</h2><p class="mut" style="margin:0 auto 18px;max-width:460px">Upload notes, slides or lab files to make quiz questions, or import a project someone shared.</p><div class="row" style="justify-content:center"><button class="btn" data-a="npnew">+ New project</button><button class="btn alt" data-a="projects">Import or shared projects</button>${NEW_DESIGN&&FEAT.games?`<button type="button" class="btn alt" data-a="live-game">Join a live quiz</button>`:''}</div></section>`;return}
  const topics=quizTopics(),codes=new Set(topics.map(([code])=>code));
  const all=count(B.filter(q=>!q.g&&codes.has(q.l)).map(q=>q.id));
  if(!quizSetId&&ls.get(KEY+':main-hidden',false)&&quizSets().length)useQuizSet(quizSets()[0].id);
  const quizzes=projectQuizzes(KEY,tkPid()),selected=quizzes.find(quiz=>quiz.id===quizSetId);
  const title=quizSetId?selected.name:PROJ?PNAME:baseQuizName();
  const dateLine=selected.date?` · <time datetime="${selected.date}">${selected.past?'Past quiz':'Test'} ${esc(quizDateLabel(selected.date))}</time>`:'';
  /* same header as the Project page: project name, one line below it, then tabs */
  let h=`<div class="dashboard-head ov-head-row"><div class="ov-title-wrap"><button type="button" class="backbtn" data-a="overview" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="ov-title-col"><div class="quiz-name"><h2>${esc(PNAME)}</h2>${!quizSetId&&ls.get(KEY+':main-hidden',false)?'':'<button type="button" class="ov-ren" data-a="quiz-set-edit" title="Edit quiz name and test date" aria-label="Edit quiz name and test date">✏️</button>'}</div><p class="mut">${esc(title===PNAME?baseQuizName():title)} · ${all.c+all.w} of ${all.t} tried${dateLine}</p></div></div><div class="row quiz-top">${quizFolderAllowed()?`<button type="button" class="btn alt" data-a="quiz-bank-add" title="Add files or questions" aria-label="Add questions">${ic('plus')}</button>`:''}<button type="button" class="btn alt" data-a="start-setup" title="Settings: limit, order, timer, daily quiz" aria-label="Quiz settings">${ic('gear')}</button>${quizMoreHTML(quizzes,all)}</div><input type="file" id="impfile" accept=".json,.pdf,.docx,.pptx,.html,.htm,.ipynb,.txt,.md,.py,.csv,.doc,.ppt" hidden></div>`;
  h+=quizTabsHTML(quizzes);
  h+=quizFolderHTML();
  if(!quizSetId&&ls.get(KEY+':main-hidden',false)){app.innerHTML=h+`<section class="card"><h3>No quizzes</h3><p class="mut">Press New quiz above to make one.</p></section>`;return}
  if(separateQuiz&&!LABS.length||!B.length){
    app.innerHTML=h+`<section class="card"><h3>No questions yet</h3><p class="mut">Add notes or slides to make questions, or a LockInLah question file.</p>${QF.open?'':'<button type="button" class="btn" data-a="quiz-bank-add" style="margin-top:12px">＋ Add files</button>'}</section>`;
    return;
  }
  const resumeItems=continueItems();
  const cfgAt=h.length;
  h+=`<section class="card study-config"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px"><p class="lbl" style="margin:0">${UNIT}</p>${topics.length>1?`<button type="button" class="chip${CFG.labs.length===topics.length?' on':''}" data-a="labs-all" style="min-height:28px;padding:3px 10px;font-size:12px">${CFG.labs.length===topics.length?'Untick all':'Tick all'}</button>`:''}</div><div class="labs">`+topics.map(([k,name])=>{const x=count(B.filter(q=>q.l===k&&!q.g&&typeMatch(q)).map(q=>q.id));return`<button class="lab${separateQuiz?' topic-name':''} ${CFG.labs.includes(k)?'on':''}" title="${esc(name)}" data-lab="${k}" aria-pressed="${CFG.labs.includes(k)}"><span class="t"><span class="k">${esc(separateQuiz?name:k)}</span><span class="mut">${x.t}</span></span>${bar(x)}</button>`}).join('')+`</div>`;
  const ch=(g,v,t)=>`<button class="chip ${CFG[g]===v?'on':''}" aria-pressed="${CFG[g]===v}" data-g="${g}" data-v="${v}">${t}</button>`;
  const picked=[{m:'Single answer',x:'Multiple answers',s:'SAQ'}[CFG.type],CFG.pool==='wrong'?'only my wrong ones':CFG.pool==='right'?'only my correct ones':''].filter(Boolean).join(' · ')||'All';
  const canGo=resumeItems.length||resumeAny();
  h+=`<details class="quiz-filter"${QUIZ_FILTER_OPEN?' open':''}><summary><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><b>Type</b><span class="mut">${esc(picked)}</span></summary>
  <div class="chips">${ch('type','mix','All')}${ch('type','m','Single answer')}${ch('type','x','Multiple answers')}${ch('type','s','SAQ (write it)')}</div>
  <div class="chips">${ch('pool','wrong','Only my wrong ones')}${ch('pool','right','Only my correct ones')}</div></details>
  <p class="mut set-sum">${CFG.labs.length?esc(quizSetSummary()):topics.length?'Pick a topic above to start.':'Edit this quiz set to add topics.'}</p><div class="row quiz-go">
    ${canGo?`<button class="btn qg-btn" data-a="resume-any" title="Resume where you stopped" aria-label="Resume"${resumeItems.length>1?' aria-expanded="false" aria-controls="quiz-resume-list"':''}>${ic('resume')}<span>Resume</span></button>`:''}
    <button class="btn${canGo?' alt':''} qg-btn" data-a="quiz-start" ${CFG.labs.length?'':'disabled'} title="Start a new quiz" aria-label="${canGo?'Start new':'Start'}">${ic('play')}<span>${canGo?'Start new':'Start'}</span></button>
    <button class="btn alt qg-btn" data-a="quiz-unlimited" ${CFG.labs.length?'':'disabled'} title="Endless quiz stream with streak multiplier and coins" aria-label="Unlimited quiz"><span>∞ Unlimited</span></button>
  </div>${resumeItems.length>1?`<div id="quiz-resume-list" hidden>${continueRows(resumeItems)}</div>`:''}${genBox()}${STARTMSG?`<p class="mut" role="status" style="margin:10px 0 0">${esc(STARTMSG)}</p>`:''}`;STARTMSG='';
  h+='</section>';
  /* a project made without files: its Study part is empty until files are added */
  if(PROJ&&!LABS.length)h=h.slice(0,cfgAt)+`<section class="card"><h3 style="margin:0 0 6px">📚 No study files yet</h3><p class="mut" style="margin:0 0 12px">Add notes, slides or PDFs and the AI writes quiz questions from them.</p><div class="row"><button class="btn" data-addto="${esc(PROJ.id)}">＋ Add files</button></div></section>`;
  h+=status();
  app.innerHTML=h;
}

