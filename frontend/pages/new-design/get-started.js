/* Get started: five first steps on Home for a new student. Each one ticks itself when the student has done it.
   New and Bloom designs only (Classic has no Home page). Hide keeps it away on every device ('amlq-' keys sync). */
const GS_KEY='amlq-get-started';
const gsKeys=re=>{const out=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&re.test(k))out.push(k)}return out};
const gsAnswered=()=>gsKeys(/^amlq-.*:p$/).reduce((n,k)=>{const p=ls.get(k,{});return n+(p&&typeof p==='object'?Object.keys(p).length:0)},0);
const GS_STEPS=[
  {id:'quiz',t:'Make a quiz from your notes',d:'Upload slides or notes and the AI writes the questions.',
    done:()=>PROJS.length>0,go:()=>{EDP=null;EDDEL=null;NPT=null;NPFORM=true;MAN=null;NPMSG='';DELP=null;projects()}},
  {id:'date',t:'Set your test date',d:'You get a countdown and a short quiz each day until then.',
    done:()=>gsKeys(/:test-date$/).some(k=>ls.get(k,null)?.date),go:()=>openNavPage('home')},
  {id:'try',t:'Answer 5 questions',d:'The ones you get wrong come back for review.',
    done:()=>gsAnswered()>=5,go:()=>openNavPage('home')},
  {id:'class',t:'Add your class timetable',d:'Snap a picture of it and get a reminder before each class.',
    done:()=>(ls.get('amlq-weekly-classes',[])||[]).length>0,go:()=>openNavPage('timetable')},
  {id:'revi',t:'Ask Revi about a question',d:'Revi explains it in simple words, with hints first.',
    done:()=>(ls.get('rq-revi-asked',[])||[]).length>0||gsKeys(/:chat-log:/).length>0,go:()=>openNavPage('noema')}
];
function getStartedHTML(){
  const s=ls.get(GS_KEY,{})||{};
  if(s.off||GUEST||!SY?.user)return '';
  const done=GS_STEPS.map(x=>{try{return !!x.done()}catch{return false}}),n=done.filter(Boolean).length;
  if(n===GS_STEPS.length){
    // all done: say so for the rest of the day, then go
    const today=new Date().toDateString();
    if(!s.allAt)ls.set(GS_KEY,{...s,allAt:today});else if(s.allAt!==today)return '';
    return `<section class="gs-card gs-all" aria-label="Get started"><div class="gs-head"><h3>${ic('check')} You're all set</h3><button type="button" class="chip" data-gs-off>Hide</button></div>
      <p>Come back tomorrow: your daily quiz will be ready, with the questions you got wrong today.</p></section>`;
  }
  const next=done.indexOf(false);
  return `<section class="gs-card" aria-label="Get started"><div class="gs-head"><h3>Get started <small>${n} of ${GS_STEPS.length} done</small></h3><button type="button" class="chip" data-gs-off>Hide</button></div>
    <div class="gs-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${GS_STEPS.length}" aria-valuenow="${n}"><i style="width:${n/GS_STEPS.length*100}%"></i></div>
    <ol class="gs-list">${GS_STEPS.map((x,i)=>`<li class="${done[i]?'on':''}${i===next?' next':''}"><button type="button" data-gs="${x.id}"${done[i]?' aria-label="'+esc(x.t)+', done"':''}><span class="gs-dot" aria-hidden="true">${done[i]?ic('check'):i+1}</span><span class="gs-t"><b>${esc(x.t)}</b>${done[i]?'':`<span>${esc(x.d)}</span>`}</span></button></li>`).join('')}</ol></section>`;
}
function drawGetStarted(){
  const at=app.querySelector('.dashboard-head');if(!at)return;
  app.querySelector('.gs-card')?.remove();
  const html=getStartedHTML();if(!html)return;
  at.insertAdjacentHTML('afterend',html);
  const card=app.querySelector('.gs-card');
  card.querySelector('[data-gs-off]').onclick=()=>{ls.set(GS_KEY,{...(ls.get(GS_KEY,{})||{}),off:true});card.remove()};
  card.querySelectorAll('[data-gs]').forEach(b=>b.onclick=()=>{GS_STEPS.find(x=>x.id===b.dataset.gs)?.go();window.scrollTo(0,0)});
}
