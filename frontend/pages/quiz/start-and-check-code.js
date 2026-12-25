function quizStart(){
  if(!CFG.labs.length)return;
  const counts=CFG.mix&&mixTotal(CFG.mix)?CFG.mix:null,allQuestions=!['wrong','right'].includes(CFG.pool);
  const reset=allQuestions&&!quizSetId&&!projectQuizzes(KEY,tkPid())[0].past;
  const available=pool(counts?'mix':CFG.type,allQuestions?'all':CFG.pool);
  const ordered=CFG.order==='lab'?sortLabQuestions(available):shuffle(available);
  let questions;
  if(counts){
    const remaining={...counts};
    questions=ordered.filter(q=>{const type=questionType(q);if(!remaining[type])return false;remaining[type]--;return true});
    if(mixTotal(remaining)){STARTMSG='Some question types have fewer questions than set in Settings. Lower the counts or pick more '+UNIT.toLowerCase()+'.';return home()}
  }else questions=ordered.slice(0,CFG.n==='all'?undefined:CFG.n);
  if(!questions.length){STARTMSG='No questions match. Change the filters or pick more '+UNIT.toLowerCase()+'.';return home()}
  const begin=()=>{
    if(reset){ls.del(bankKey()+':undo');B.forEach(q=>{if(CFG.labs.includes(q.l)&&!q.g)delete P[q.id]})}
    start(questions.map(q=>q.id));window.scrollTo(0,0);
  };
  const hasSaved=reset&&B.some(q=>CFG.labs.includes(q.l)&&!q.g&&P[q.id]);
  if(!hasSaved){begin();return}
  showModal('Start a new quiz?',`${questions.length} question${questions.length===1?'':'s'} · ${esc(quizSetSummary().replace(/^(?:\d+|All) questions? · /,''))}. Your old answers in these topics will be cleared.`,'Start quiz',begin);
}
function startSetup(){
  closeModal();
  const dialog=document.createElement('dialog');
  MODAL=dialog;dialog.className='start-dialog';dialog.setAttribute('aria-labelledby','start-title');
  const chip=(k,v,l,on)=>`<button class="chip ${on?'on':''}" aria-pressed="${on}" data-set="${k}" data-v="${v}">${l}</button>`;
  const d={n:CFG.n||20,order:CFG.order||'shuffle',reset:!!CFG.reset,timer:quizSeconds(),dq:dqMin()};
  dialog.innerHTML=`<h2 id="start-title" tabindex="-1" autofocus>Quiz settings</h2>
    <p class="mut">Saved for next time. Press Start on the Quiz page to begin.</p>
    <div class="start-timer"><b>🔢 Question limit</b><div class="chips">${[10,20,30,'all'].map(v=>chip('n',v,v==='all'?'All':v,d.n===v)).join('')}</div></div>
    <details class="set-more" ${CFG.mix&&mixTotal(CFG.mix)?'open':''}><summary>Or set counts by type</summary><p class="mut" style="margin:6px 0">Leave blank to use the limit above.</p>${mixFields('start',CFG.mix||{})}</details>
    <div class="start-timer"><b>🔀 Order</b><div class="chips">${chip('order','shuffle','Shuffled',d.order!=='lab')}${chip('order','lab','In lab order',d.order==='lab')}</div></div>
    <div class="start-timer"><b>⏱️ Timer per question</b><div class="chips">${[[0,'Off'],[15,'15 s'],[30,'30 s'],[60,'1 min'],[120,'2 min']].map(([v,l])=>chip('timer',v,l,d.timer===v)).join('')}</div></div>
    <div class="start-timer"><b>🔥 Daily quiz reminder</b><p class="mut" style="margin:2px 0 6px">Shows in Alerts (the bell) once a day.</p><div class="chips">${DQ_MINS.map(([v,l])=>chip('dq',v,l,d.dq===v)).join('')}</div></div>
    <p class="mut" role="status"></p>
    <div class="row start-actions">
      <button class="btn" data-start-choice="save">Save</button>
      <button class="chip" data-start-choice="cancel">Cancel</button>
    </div>
`;
  dialog.addEventListener('cancel',e=>{e.preventDefault();closeModal()});
  dialog.addEventListener('click',e=>{
    const choice=e.target.closest('[data-start-choice]')?.dataset.startChoice;
    if(e.target===dialog||choice==='cancel'){closeModal();return}
    const sb=e.target.closest('[data-set]');
    if(sb){const k=sb.dataset.set,v=sb.dataset.v;d[k]=k==='n'?(v==='all'?'all':+v):k==='reset'?v==='1':k==='timer'||k==='dq'?+v:v;dialog.querySelectorAll(`[data-set="${k}"]`).forEach(x=>{const on=x===sb;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});return}
    if(!choice)return;
    const inputs=[...dialog.querySelectorAll('[data-mix=start]')];
    const status=dialog.querySelector('[role=status]');
    const hasCounts=inputs.some(input=>input.value!=='');
    if(inputs.some(input=>!input.validity.valid)){status.textContent='Enter whole numbers from 0 to 30.';return}
    const counts=Object.fromEntries(inputs.map(input=>[input.dataset.mixType,Number(input.value)]));
    if(hasCounts&&!mixTotal(counts)){status.textContent='Choose at least one question, or clear the counts.';return}
    CFG.n=d.n;CFG.order=d.order;delete CFG.reset;CFG.mix=hasCounts?counts:null;ls.set(quizTimerKey(),d.timer||0);ls.set(DQ_MIN_KEY,d.dq);
    save();closeModal();if(VIEW==='home')home();
  });
  document.body.append(dialog);dialog.showModal();
}
function sortLabQuestions(questions){
  const labOrder=LABS.map(([lab])=>lab);
  return questions.sort((a,b)=>labOrder.indexOf(a.l)-labOrder.indexOf(b.l));
}
function openPractice(mode){
  if(separateQuiz)useQuizSet('');
  if(EMPTY)return home(); /* AML Test 2 is only for accounts that already use it */
  const run=loadMode(mode);
  if(run){S=run;quiz()}else start(buildMode(mode),mode);
  window.scrollTo(0,0);
}
function selOpt(pp){const q=BY[S.ids[S.i]];if(q&&MULTI(q)){const a=Array.isArray(S.sel)?S.sel.slice():[];const j=a.indexOf(pp);j<0?a.push(pp):a.splice(j,1);S.sel=a}else S.sel=pp;save();quiz()}
function goQ(i){if(!S||S.mode==='sprint'||i<0||i>=S.ids.length)return;S.i=i;S.sel=null;S.shown=!!S.res[S.ids[i]];S.draft='';save();quiz();window.scrollTo(0,0)}
const ordr=ids=>shuffle(ids);
const qsig=()=>[CFG.labs.slice().sort().join(','),CFG.pool||'all',CFG.type||'mix'].join('|');
function canResume(){return !!(S&&!S.done&&(S.sig?S.sig===qsig():(CFG.type||'mix')==='mix'&&!['wrong','right'].includes(CFG.pool))&&S.ids.some(id=>!S.res[id])&&S.ids.every(id=>BY[id]&&(BY[id].g||CFG.labs.includes(BY[id].l))))}
function resumeQuestionIndex(){
  if(!canResume())return -1;
  const next=S.ids.findIndex((id,i)=>i>=S.i&&!S.res[id]);
  return next>=0?next:S.ids.findIndex(id=>!S.res[id]);
}
function build(){const pl=pool(),p=shuffle(pl.filter(q=>!P[q.id])).concat(shuffle(pl.filter(q=>P[q.id]&&P[q.id].r!=='c')),shuffle(pl.filter(q=>P[q.id]&&P[q.id].r==='c')));return CFG.n==='all'?p.map(q=>q.id):p.slice(0,CFG.n).map(q=>q.id)}

function loadMode(mode){
  const run=ls.get(MODE_KEYS[mode],null);
  return run?.mode===mode&&!run.done&&Array.isArray(run.ids)&&run.ids.length&&run.ids.every(id=>BY[id])?run:null;
}

function buildMode(mode){
  if(mode==='test2')return buildTest2();
  if(mode==='code')return shuffle(CODE_QUESTIONS);
  if(mode==='sprint')return shuffle(AML_B.filter(q=>q.t==='m'&&!MULTI(q))).slice(0,10).map(q=>q.id);
  return build();
}

function sprintScore(run){
  let points=0,streak=0,longest=0;
  for(const id of run.ids){
    if(!run.res[id])break;
    if(run.res[id]==='w'){streak=0;continue}
    points+=100+25*streak;
    streak++;
    longest=Math.max(longest,streak);
  }
  return{points,streak,longest};
}

const normalizeCode=code=>code.replace(/\r\n?/g,'\n').replace(/[ \t]+$/gm,'').replace(/^\n+|\n+$/g,'');
/* compare typed code with the model answer line by line: right, almost (with what was expected), wrong, missing */
function looksLikeCode(t){return /[=()\[\]]/.test(t||'')}
function lineIsCode(l){return looksLikeCode(l)&&!/[A-Za-z]+(\s+[A-Za-z,']+){4,}/.test(l.replace(/(["']).*?\1/g,''))}
function hasProse(t){return String(t||'').split(/\r?\n/).some(l=>l.trim()&&!l.trim().startsWith('#')&&!lineIsCode(l))}
function looseCode(l){return l.replace(/\s+/g,'').replace(/'/g,'"')}
function simRatio(a,b){
  if(a===b)return 1;const m=a.length,n=b.length;if(!m||!n)return 0;
  let prev=Array.from({length:n+1},(_,j)=>j);
  for(let i=1;i<=m;i++){const cur=[i];for(let j=1;j<=n;j++)cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=cur}
  return 1-prev[n]/Math.max(m,n);
}
function compareCode(user,model){
  const lines=t=>String(t||'').replace(/\r\n?/g,'\n').split('\n').map(l=>l.replace(/\s+#.*$/,'').trimEnd()).filter(l=>l.trim()&&!l.trim().startsWith('#')&&lineIsCode(l));
  const U=lines(user),M=lines(model),used=new Set();
  const rows=U.map(u=>{let best=-1,score=0;M.forEach((m,i)=>{if(used.has(i))return;const r=simRatio(looseCode(u),looseCode(m));if(r>score){score=r;best=i}});
    const kind=score>=.999?'ok':score>=.6?'near':'bad';if(kind!=='bad')used.add(best);return {u,m:best>=0?M[best]:'',kind,score}});
  const missing=M.filter((_,i)=>!used.has(i));
  const pts=rows.reduce((t,r)=>t+(r.kind==='ok'?1:r.kind==='near'?r.score*.5:0),0);
  return {rows,missing,exact:U.length>0&&U.length===M.length&&rows.every(r=>r.kind==='ok'),pct:Math.round(Math.min(1,pts/(M.length||1))*100)};
}
function codeCompareHTML(user,model){
  const c=compareCode(user,model);if(!c.rows.length)return '';
  const mark={ok:'✓',near:'≈',bad:'✗'},say={ok:'right',near:'almost',bad:'not in the answer'};
  return `<div class="cmp"><b>Your code vs the model answer: ${c.exact?'code matches exactly':c.pct+'% of the code correct'}</b>
    <ul>${c.rows.map(r=>`<li class="cmp-${r.kind}"><span class="cmp-m" aria-label="${say[r.kind]}">${mark[r.kind]}</span><div><code>${esc(r.u)}</code>${r.kind==='near'?`<div class="mut">Expected: <code>${esc(r.m)}</code></div>`:''}</div></li>`).join('')}
    ${c.missing.map(m=>`<li class="cmp-miss"><span class="cmp-m" aria-label="missing">+</span><div><span class="mut">Missing:</span> <code>${esc(m)}</code></div></li>`).join('')}</ul>
    <p class="mut" style="margin:4px 0 0">✓ right · ≈ almost (small difference) · ✗ wrong · + a line you left out. Spaces and ' vs " are ignored.</p></div>`;
}

function buildTest2(){
  const analysisByLab=[
    ['1a07','1a10','1a12','1a15'], ['1b05','1b09','1b10','1b11'],
    ['3-04','3-11','3-14'], ['4-01','4-02','4-10','4-19'],
    ['5-02','5-12','5-21'], ['6-04','6-08','6-13','6-14'],
    ['7-03','7-08','7-12','7-14']
  ];
  const perLab=analysisByLab.map(ids=>shuffle(ids));
  const analysis=perLab.map(ids=>ids[0]).concat(shuffle(perLab.flatMap(ids=>ids.slice(1))).slice(0,2));
  /* only labs still shown (Concepts, RL and the wine extra were taken out): fill up with single-answer questions from P1–P7 */
  const have=new Set(B.map(q=>q.id)),picked=analysis.filter(id=>have.has(id));
  const fill=shuffle(B.filter(q=>q.t==='m'&&!MULTI(q)&&!picked.includes(q.id))).slice(0,20-picked.length).map(q=>q.id);
  const multipleChoice=shuffle([...picked,...fill]);
  const short=['test2-p1-map','test2-p5-pipeline','6-22','7-24','6-23','7-26'].filter(id=>have.has(id));
  return [...multipleChoice,...shuffle(short)];
}

