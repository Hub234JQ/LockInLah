/* ---------- NEW DESIGN: puts the parts of each page in the new order ----------
   Both designs use the same page functions. When one has drawn its page, the matching nd…() below moves the parts around,
   so every button keeps the handler it already has. Classic (v1) skips all of this. */
const ND_COLORS=[['#2f6b4f'],['#c9512f'],['#2d5fa8'],['#e2ad27',1],['#75384f'],['#1d7378'],['#dd9aa6',1],['#66655f']],ND_KNOWN={EGX:0,ADL:1,AML:2,PCS:3,PCS2:3,DBBD:4,MLO:5,AIM:6,RR:7};
const ndIcon=(d,c='')=>`<svg class="d2-i ${c}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ND_I={go:ndIcon('<path d="m9 6 6 6-6 6"/>'),pen:ndIcon('<path d="M4 20l1-4.5L16 4.5l3.500 3.500L8.500 19z"/>','pen'),tick:ndIcon('<path d="m5 12.500 4.500 4.500L19 7.500"/>'),find:ndIcon('<circle cx="11" cy="11" r="6"/><path d="m15.500 15.500 4.500 4.500"/>'),bell:ndIcon('<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4"/>'),plus:ndIcon('<path d="M12 5v14M5 12h14"/>'),x:ndIcon('<path d="m6.500 6.500 11 11M17.500 6.500l-11 11"/>')};
const ndEl=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
/* each module has one flat colour, the same on its book, quiz, classes and notes */
const ndFirst=name=>String(name||'').trim().split(/[\s·:()\-]+/)[0].toUpperCase();
/* a renamed module keeps its colour */
function ndKeepColor(id,was){const n=ND_KNOWN[ndFirst(was)],saved=ls.get('amlq-book-colors',{})||{};if(n!=null&&saved[id]==null)ls.set('amlq-book-colors',{...saved,[id]:n})}
function ndBook(id,name){
  let n=ND_KNOWN[ndFirst(name||id)];
  if(n==null){
    const saved=ls.get('amlq-book-colors',{})||{};n=saved[id];
    if(n==null){const used=new Set([...Object.values(saved),...(PROJS||[]).map(p=>ND_KNOWN[ndFirst(p.name)])]);n=ND_COLORS.findIndex((_,i)=>!used.has(i));if(n<0)n=Object.keys(saved).length%ND_COLORS.length;ls.set('amlq-book-colors',{...saved,[id]:n})}
  }
  const [c,dark]=ND_COLORS[n]||ND_COLORS[7];return `--c:${c};--t:${dark?'#171717':'#fff'}`;
}
/* the module a line of text belongs to, or '' */
function ndModule(text){
  const w=String(text||'').toUpperCase().match(/[A-Z0-9]+/g)||[],k=w.find(x=>ND_KNOWN[x]!=null);if(k)return ndBook(k,k);
  const p=(PROJS||[]).find(p=>p.name&&w.includes(String(p.name).trim().split(/\s+/)[0].toUpperCase()));return p?ndBook(p.id,p.name):'';
}
/* "AML Test 2" is AML on its book, unless two modules would then share a name */
const ndShort=name=>{const n=String(name||'').trim(),w=n.split(/[\s·:(\-]+/)[0];return n.length>6&&/^[A-Z0-9]{2,6}$/.test(w)&&ovAllProjects().filter(p=>String(p.name).toUpperCase().startsWith(w)).length<2?w:n};
const ndTitle=e=>ovCleanTitle(ovCleanTitle(e.title,e._pname),ndShort(e._pname)).replace(/\s*\(\s*\d{1,3}\s*%\s*\)/,'');
const ndTag=style=>style?`<span class="d2-tag" style="${style}"></span>`:'';
const ndDay=iso=>ovDay(iso).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
const ndWhen=(iso,time)=>{if(!iso)return time?ntFmtTime12(time)||time:'';const n=ovIn(iso),d=n===0?'Today':n===1?'Tomorrow':n===-1?'Yesterday':ovDay(iso).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});return d+(time?', '+(ntFmtTime12(time)||time).toLowerCase().replace(':00',''):'')};
/* a row that opens. Which ones are open is remembered until the tab is closed */
let ND_OPEN={};try{ND_OPEN=JSON.parse(sessionStorage.getItem('nd-open'))||{}}catch{}
document.addEventListener('toggle',e=>{const k=e.target.dataset?.fold;if(!k)return;ND_OPEN[k]=e.target.open;try{sessionStorage.setItem('nd-open',JSON.stringify(ND_OPEN))}catch{}},true);
function ndFold(key,title,note,content,open){
  const d=ndEl('details','d2-fold',`<summary>${ND_I.go}<b>${title}</b><span>${note||''}</span></summary>`),box=ndEl('div');
  d.dataset.fold=key;if(open||ND_OPEN[key])d.open=true;
  if(typeof content==='string')box.innerHTML=content;else box.append(...[content].flat().filter(Boolean));
  d.append(box);return d;
}
const ndLink=(title,note,attrs)=>`<button type="button" class="d2-fold d2-link" ${attrs}>${ND_I.go}<b>${title}</b><span>${note||''}</span></button>`;
const ndSquares=ids=>`<span class="d2-sq" aria-hidden="true">${ids.map(id=>`<i class="${P[id]?.r||''}"></i>`).join('')}</span>`;
/* main button: point at it and it says what you win */
const ndCta=(say,win,attrs)=>`<button type="button" class="btn d2-cta" ${attrs}>${ND_I.pen}<span class="t"><span class="a">${say}</span><span class="b" aria-hidden="true">${win}</span></span></button>`;

/* ---------- top of a page: title, search, bell ---------- */
function ndTop(){
  const head=app.querySelector('.dashboard-head')||app.querySelector('.mg-head,.fx-head,.dm-head')||(VIEW==='proj'?app.querySelector(':scope>.top:has(>h2)'):null);if(!head||head.querySelector('.d2-find')||VIEW==='gate')return;
  if(head.matches('.fx-head')&&typeof FX==='object'&&FX.src&&FX.mobHide&&mobileNav.matches)return; // an open file on a phone needs the room
  if(head.closest('.d2-cover')||head.classList.contains('d2-cover'))return;
  const own=[...head.children].filter(x=>!x.matches('.backbtn,h1,h2,p,.project-strip,.set-tabs')&&!x.querySelector('h1,h2')).pop(),bell=head.querySelector('[data-a=nt-open]'),row=ndEl('div','d2-top');
  head.classList.add('d2-head');
  bell?.remove();if(own){own.classList.add('d2-own');/* one small icon stays beside the title */const one=own.querySelectorAll('button,summary,a,select,input');if(one.length===1&&!own.textContent.trim()||head.matches('.top')||own.querySelector('.tk-addm'))own.classList.add('d2-one');if(!own.textContent.trim()&&!own.querySelector('button,summary,a,select,input:not([hidden]),svg'))own.hidden=true}
  /* tabs get a line of their own under the title */
  const tabs=[...head.children].find(x=>x.matches('.project-strip,.set-tabs'));if(tabs)head.after(tabs);
  if(signedOutVisitor())return;
  head.append(row);
  row.insertAdjacentHTML('beforeend',`<button type="button" class="d2-find" data-nd="find" aria-label="Search">${ND_I.find}<span>Search</span><kbd>Ctrl K</kbd></button>`);
  if(bell){row.append(bell)}else row.insertAdjacentHTML('beforeend',ntBellBtnHTML());
  const b=row.querySelector('[data-a=nt-open]'),dot=b.querySelector('.nt-dot');b.className='d2-ib';b.innerHTML=ND_I.bell;if(dot)b.append(dot);
}

/* The book in the middle comes forward while the shelf slides. With a mouse, the book under the pointer does.
   The spot moves from the left edge to the right edge as you slide, so the first and the last book get their turn too */
let ND_SHELF_AT=null;
function ndShelfMove(shelf){
  if(!shelf.isConnected||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const books=[...shelf.querySelectorAll('.d2-book:not(.add)')],mid=b=>b.offsetLeft+b.offsetWidth/2-shelf.offsetLeft;if(books.length<2)return;
  const max=()=>shelf.scrollWidth-shelf.clientWidth,slides=()=>max()>8,to=b=>Math.min(max(),Math.max(0,mid(b)/(1+shelf.clientWidth/max())));
  let mouse=null,due=0,calm=0,held=false;
  const draw=()=>{
    due=0;const x=mouse??(slides()?shelf.scrollLeft+shelf.clientWidth*shelf.scrollLeft/max():null);
    for(const b of books){const d=x==null?1:Math.min(1,Math.abs(mid(b)-x)/125);b.style.setProperty('--up',((1+Math.cos(Math.PI*d))/2).toFixed(3))}
  };
  const soon=()=>{due||=requestAnimationFrame(draw)};
  /* let go between two books: slide the nearest one into place */
  const settle=()=>{clearTimeout(calm);calm=setTimeout(()=>{
    if(held||!slides()||!shelf.isConnected||mouse!=null)return;const x=shelf.scrollLeft+shelf.clientWidth*shelf.scrollLeft/max(),b=books.reduce((p,c)=>Math.abs(mid(c)-x)<Math.abs(mid(p)-x)?c:p);
    if(max()-shelf.scrollLeft>30&&Math.abs(to(b)-shelf.scrollLeft)>4)shelf.scrollTo({left:to(b),behavior:'smooth'});
  },170)};
  shelf.classList.add('wave');
  const on=books.find(b=>b.getAttribute('aria-pressed')==='true')||books[0];
  if(slides()){const goal=to(on);if(ND_SHELF_AT==null)shelf.scrollLeft=goal;else{shelf.scrollLeft=ND_SHELF_AT;if(Math.abs(goal-ND_SHELF_AT)>4)shelf.scrollTo({left:goal,behavior:'smooth'})}}
  shelf.addEventListener('scroll',()=>{ND_SHELF_AT=shelf.scrollLeft;soon();settle()},{passive:true});
  shelf.addEventListener('touchstart',()=>{held=true},{passive:true});for(const e of ['touchend','touchcancel'])shelf.addEventListener(e,()=>{held=false;settle()},{passive:true});
  shelf.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mouse=e.clientX-shelf.getBoundingClientRect().left+shelf.scrollLeft;soon()}});
  shelf.addEventListener('pointerleave',()=>{mouse=null;soon()});
  draw();
}

/* ---------- Overview ---------- */
let ND_ALL=false;
function ndOverview(){
  const head=app.querySelector('.ov-head-row'),tl=app.querySelector('#ov-tl'),form=app.querySelector('#ov-note-quick');if(!head||!tl||!form)return;
  const allP=ovAllProjects().filter(p=>p.id!=='aml'||AMLON||ovLoadProj('aml').length),combined=!!OV.allProjs,cur=PROJ?PROJ.id:'aml',tod=ntTodayIso();
  const evs=ovVisibleAssessments(ovLoadAll(allP)).filter(e=>e.kind!=='hbl'&&!ovIsDone(e)&&ovIn(e.date)>=0),sums=new Map(allP.map(p=>[p.id,ovQuizSummary([p])]));
  const kind={test:'Test',lab:'Lab test',deadline:'Due',presentation:'Present'};
  const extra=[head.querySelector('#ov-link-folders'),head.querySelector('[data-a=obs-open]')].filter(Boolean),time=head.querySelector('[data-a=timetable-open]');
  head.querySelector('.ov-title-wrap').replaceChildren(ndEl('h2','','Overview'));head.querySelector('h2').id='ov-head';

  /* Shelf order: the user's own order, or the nearest test or due date first */
  const near=ls.get('amlq-ov-shelf-order','mine')==='near',dayOf=id=>{const x=evs.find(v=>v._projectId===id);return x?ovIn(x.date):1e9};
  const shelfP=near?[...allP].sort((a,b)=>dayOf(a.id)-dayOf(b.id)):allP;
  const order=allP.length>1?ndEl('div','set-tabs d2-order',[['mine','Your order'],['near','Nearest date']].map(([k,t])=>`<button type="button" class="chip${(k==='near')===near?' on':''}" data-nd="shelf-order" data-v="${k}" aria-pressed="${(k==='near')===near}">${t}</button>`).join('')):'';
  if(order){order.setAttribute('role','group');order.setAttribute('aria-label','Order of the projects');}
  const shelf=ndEl('div','d2-shelf',(allP.length>1?`<button type="button" class="d2-book all" data-a="ov-all-toggle" aria-pressed="${combined}" title="See every module together"><span class="p">All</span></button>`:'')
    +shelfP.map(p=>{const e=evs.find(x=>x._projectId===p.id),s=sums.get(p.id),name=ndShort(p.name);
      return `<button type="button" class="d2-book" style="${ndBook(p.id,name)}" data-a="ov-switch" data-v="${esc(p.id)}" aria-pressed="${!combined&&p.id===cur}" title="${esc(p.name)}"><span class="lb"><b class="${name.length>5?'long':''}">${esc(name)}</b>${e?`${kind[e.kind]||'On'} ${ndDay(e.date)}`:'No date yet'}</span><span class="p">${s.t?`${s.c+s.w} of ${s.t}`:'No quiz yet'}</span></button>`}).join('')
    +`<button type="button" class="d2-book add" data-a="projects" title="Add or change projects" aria-label="Add or change projects">${ND_I.plus}</button>`);
  requestAnimationFrame(()=>ndShelfMove(shelf));
  shelf.setAttribute('role','group');shelf.setAttribute('aria-label','Your projects');

  const e=combined?evs[0]:evs.find(x=>x._projectId===cur),pid=combined&&e?e._projectId:cur,p=allP.find(x=>x.id===pid)||{id:cur,name:PNAME},s=sums.get(pid)||{c:0,w:0,t:0},tried=s.c+s.w,acc=tried?Math.round(s.c/tried*100):0;
  const n=e?ovIn(e.date):0,pct=e&&/(\d{1,3})\s*%/.exec(e.title+' '+(e.desc||''))?.[1],due=e?.kind==='deadline'?'due ':'';
  /* a new student: no module of their own, no questions and no dates yet */
  const fresh=!PROJS.length&&!allP.length&&!s.t&&!e;
  const title=fresh?'Make your first project':e?`${esc(ndShort(p.name))} ${esc(ndTitle(e))} is ${due}${n===0?'today':n===1?'tomorrow':`in ${n} days`}`:`${esc(ndShort(p.name))} has no test date yet`;
  const sub=fresh?'Pick your notes or slides and get a quiz from them. Your test dates show up here too.':[pct&&`It counts for ${pct}%.`,tried?`You got ${s.c} of ${tried} right so far.`:'',s.t?(s.t>tried?`${s.t-tried} question${s.t-tried===1?'':'s'} left to try.`:'Every question tried.'):'Add your notes to make questions.',!e&&'Add a date and it shows up here.'].filter(Boolean).join(' ');
  const cont=pid===tkPid()&&resumeAny(),left=cont?.cur?S.ids.filter(id=>!S.res[id]).length:0;
  const next=ndEl('section','d2-next',`<div><h3>${title}</h3><p class="mut">${sub}</p></div><div class="btns">${e?'':'<button type="button" class="btn alt" data-a="ov-new">Add a date</button>'}${fresh?'<button type="button" class="btn" data-a="npnew">New project</button>':!s.t?`<button type="button" class="btn" data-a="ov-open-quiz">Make a quiz</button>`:left?ndCta('Continue your quiz',`${left} more to go`,'data-a="resume-any"'):ndCta(`Practise ${Math.min(10,s.t)} questions`,acc?acc===100?'Keep your 100%':`Beat your ${acc}%`:'Get your first one right',`data-nd="practise" data-v="${esc(pid)}"`)}</div>`);

  /* to do: notes, tests in the next 30 days and tracker items in one list, nearest first */
  const rows=[...ntLoad().filter(x=>!x.done).map(x=>({t:x.text,day:x.day||'',time:x.time||'',tag:ndModule(x.text),tick:`data-nd="tick" data-v="${esc(x.id)}"`,open:`data-nd="note" data-v="${esc(x.id)}"`})),
    ...evs.filter(x=>(combined||x._projectId===cur)&&ovIn(x.date)<=30).map(x=>({t:`${ndShort(x._pname)} ${ndTitle(x)}`,day:x.date,time:'',tag:ndBook(x._projectId,x._pname),tick:`data-a="ov-quick-done" data-v="${esc(x.id)}" data-pid="${esc(x._pid)}"`,open:`data-a="ov-open-det" data-v="${esc(x.id)}" data-pid="${esc(x._pid)}"`}))]
    .sort((a,b)=>(a.day||'9999').localeCompare(b.day||'9999')||(a.time||'99').localeCompare(b.time||'99'));
  let tracker='';
  if(trackerUser()){
    const d=tkLoad(),ids=new Set(allP.map(x=>x.id)),ppl=combined?d.people.filter(x=>ids.has(x.proj)):tkMine(d),todo=ppl.flatMap(x=>x.todo),open=todo.filter(t=>!t.done);
    if(todo.length)tracker=ndLink('Tracker',open.length?`${open.length} left, next: ${esc(open[0].text)}`:'All done',`data-a="${combined?'ov-pick-tracker':'tracker-open'}"`);
  }
  const show=ND_ALL?rows:rows.slice(0,5);
  const todo=ndEl('section','d2-sect',`<h3>To do <span>${rows.length?rows.length+' left':'nothing left'}</span></h3><ul>${show.map(r=>`<li class="d2-row${r.day&&r.day<tod?' late':''}"><button type="button" class="d2-tick" ${r.tick} aria-label="Mark done: ${esc(r.t)}">${ND_I.tick}</button><button type="button" class="g" ${r.open}>${esc(r.t)}</button>${ndTag(r.tag)}<span class="w">${esc(ndWhen(r.day,r.time))}</span></li>`).join('')}</ul>`);
  form.className='d2-quick';form.querySelector('.btn').innerHTML='Add';form.querySelector('[data-a=notes-open]')?.remove();form.insertAdjacentHTML('afterbegin',ND_I.plus);
  const inp=form.querySelector('input');inp.placeholder=mobileNav.matches?'Add a note':'Add a note, like: revise CNN tomorrow 8pm';
  form.onsubmit=ev=>{ev.preventDefault();const txt=inp.value.trim();if(!txt)return;const w=ndNoteWhen(txt);ndNoteAdd(w);overviewPage();const st=app.querySelector('#ov-note-status');if(st)st.textContent=`Added${w.day?' for '+ndWhen(w.day,w.time):''}`;app.querySelector('#ov-note-title')?.focus({preventScroll:true})};
  todo.append(form);
  if(rows.length>5)todo.insertAdjacentHTML('beforeend',`<button type="button" class="d2-more" data-nd="all">${ND_ALL?'Show less':`Show all ${rows.length}`}</button>`);

  const folds=ndEl('div','d2-folds'),wk=ovWeekNum(tod),off=ovWeekOffLabel(wk);
  if(time){time.className='btn alt';time.innerHTML='Open the timetable'}
  folds.append(ndFold('tl','Timeline',wk?`Week ${wk} of ${OV_Y2S2_WEEKS}${off?', '+esc(off.toLowerCase()):''}`:`${evs.length} coming up`,[tl,time],!!(OV.imp||OV.msg)));
  if(!combined&&!EMPTY){
    const weak=quizTopics().map(([k,name])=>{const ids=B.filter(q=>q.l===k&&!q.g).map(q=>q.id);return {k,name,ids,x:count(ids)}}).filter(t=>t.x.w).sort((a,b)=>b.x.w/(b.x.c+b.x.w)-a.x.w/(a.x.c+a.x.w)).slice(0,5);
    if(weak.length)folds.append(ndFold('weak','Topics to fix',weak.slice(0,3).map(t=>esc(t.name)).join(', '),weak.map(t=>`<div class="d2-row"><span class="g">${esc(t.name)}</span>${ndSquares(t.ids.slice(0,40))}<button type="button" class="chip" data-nd="fix" data-v="${esc(t.k)}">Fix ${t.x.w} wrong</button></div>`).join('')));
  }
  if(tracker)folds.insertAdjacentHTML('beforeend',tracker);
  const last=ls.get(FX_RECENT_KEY,[])?.[0];
  const fr=ndEl('div','row','<button type="button" class="btn alt" data-nd="page" data-v="files">Open files</button>');
  for(const b of extra){if(b.dataset.a==='obs-open'){b.className='btn alt';b.insertAdjacentText('beforeend','Obsidian notes')}else{b.className='btn alt';b.removeAttribute('style')}fr.append(b)}
  folds.append(ndFold('files','Files',last?'Last opened: '+esc(String(last).split('/').pop()):'Your notes and class files',fr));
  app.replaceChildren(head,...(order?[order]:[]),shelf,next,folds); // To do list left the Project page: Home's Today cards show it (owner asked, 28 Dec 2026)
  shelf.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'center'});
}
/* "revise CNN tomorrow 8pm" becomes the note "revise CNN" on that day at 20:00 */
function ndNoteWhen(text){
  let t=' '+text+' ',day='',time='';const now=new Date(),take=(re,fn)=>{const m=re.exec(t);if(!m)return;const ok=fn(m);if(ok!==false)t=t.replace(m[0],' ')},plus=n=>{const d=new Date(now);d.setDate(d.getDate()+n);return ovIso(d)};
  const hm=(h,m,ap)=>{h=+h;m=+(m||0);if(ap){if(h<1||h>12)return false;h=h%12+(/^p/i.test(ap)?12:0)}if(h>23||m>59)return false;time=String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')};
  take(/\s(?:at\s+)?(\d{1,2})(?:[:.](\d{2}))?\s*([ap]m)(?=[\s,.])/i,m=>hm(m[1],m[2],m[3]));
  if(!time)take(/\s(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)(?=[\s,.])/,m=>hm(m[1],m[2]));
  take(/\s(?:on\s+)?(day after tomorrow|tomorrow|tmrw?|tml|today|tonight)(?=[\s,.])/i,m=>{const w=m[1].toLowerCase();day=plus(w==='day after tomorrow'?2:/^t(om|m)/.test(w)?1:0);if(w==='tonight'&&!time)time='20:00'});
  if(!day)take(/\s(?:in\s+)(\d{1,2})\s+(day|week)s?(?=[\s,.])/i,m=>{day=plus(m[1]*(/^w/i.test(m[2])?7:1))});
  if(!day)take(/\s(?:on\s+|by\s+)?(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?=[\s,.])/i,m=>{const mo='janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[2].toLowerCase())/3,d=new Date(now.getFullYear(),mo,+m[1]);if(d.getDate()!==+m[1])return false;if(ovIso(d)<ovIso(now))d.setFullYear(d.getFullYear()+1);day=ovIso(d)});
  if(!day)take(/\s(?:on\s+|by\s+|this\s+|next\s+)?(mon|tue|wed|thu|fri|sat|sun)(?:day|sday|nesday|rsday|urday)?(?=[\s,.])/i,m=>{const k=['sun','mon','tue','wed','thu','fri','sat'].indexOf(m[1].toLowerCase());day=plus((k-now.getDay()+7)%7||7)});
  if(time&&!day)day=time>String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0')?plus(0):plus(1);
  t=t.replace(/\s+/g,' ').trim().replace(/[\s,]+$/,'');return {text:t||text,day,time};
}
function ndNoteAdd({text,day,time,desc=''}){const list=ntLoad(),long=ntTitleFit(text);text=long[0];desc=desc||long[1].slice(0,1500);list.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),text,desc,day,time,kind:'todo',done:false,notified:false,createdAt:Date.now()});ntSave(list)}

/* ---------- Quiz ---------- */
const ndQuestions=()=>{const codes=new Set(quizTopics().map(([c])=>c));return B.filter(q=>!q.g&&codes.has(q.l))};
/* short practice: not tried first, then wrong ones, then the rest. Nothing is cleared */
function ndPractise(list,n=10){const g=r=>shuffle(list.filter(q=>(P[q.id]?.r||'')===r));const ids=[...g(''),...g('w'),...g('c')].slice(0,n).map(q=>q.id);if(!ids.length)return;start(ids);scrollTo(0,0)}
function ndQuizHome(){
  const head=app.querySelector('.dashboard-head.ov-head-row'),cfg=app.querySelector('.study-config');if(!head)return;
  const pid=PROJ?PROJ.id:'aml',name=/quiz$/i.test(PNAME)?PNAME:PNAME+' quiz',ev=ovVisibleAssessments(ovLoadAll()).find(e=>e._projectId===pid&&e.kind!=='hbl'&&!ovIsDone(e)&&ovIn(e.date)>=0);
  head.classList.add('d2-cover');head.style.cssText=ndBook(pid,PNAME);head.querySelector('h2').textContent=name;
  if(ev){const n=ovIn(ev.date),p=head.querySelector('p.mut');p.innerHTML=`${esc(ndTitle(ev))} is ${n===0?'today':n===1?'tomorrow':`in ${n} days`} · `+p.innerHTML.split(' · ').slice(1).join(' · ')}
  if(!cfg)return;
  const go=cfg.querySelector('.quiz-go'),resume=cfg.querySelector('#quiz-resume-list');if(go)head.append(go);
  const all=cfg.querySelector('[data-a=labs-all]'),topics=quizTopics();
  const sect=ndEl('section','d2-sect',`<h3>${esc(UNIT)} <span>green is right, red is wrong</span></h3>`);
  if(all){all.className='d2-more';sect.firstChild.append(all)}
  sect.insertAdjacentHTML('beforeend',topics.map(([k,t])=>{const ids=B.filter(q=>q.l===k&&!q.g&&typeMatch(q)).map(q=>q.id),x=count(ids);
    return `<div class="d2-topic"><button type="button" class="d2-pick" data-nd="topic" data-v="${esc(k)}" aria-pressed="${CFG.labs.includes(k)}"><span class="d2-box">${ND_I.tick}</span><b>${esc(t||k)}</b></button><div class="cells d2-sq">${ids.map((id,i)=>`<button type="button" class="${P[id]?.r||''}" data-rev="${id}" title="Question ${i+1}" aria-label="${esc(t||k)} question ${i+1}, ${P[id]?.r==='c'?'right':P[id]?.r==='w'?'wrong':'not tried'}"></button>`).join('')}</div><span class="w">${x.c+x.w} of ${x.t}</span></div>`}).join(''));
  const folds=ndEl('div','d2-folds'),filt=cfg.querySelector('.quiz-filter'),wrong=ndQuestions().filter(q=>P[q.id]?.r==='w').sort((a,b)=>(P[b.id].t||0)-(P[a.id].t||0));
  if(filt){const box=[...filt.querySelectorAll('.chips')],set=ndEl('div','row','<button type="button" class="btn alt" data-a="start-setup">Order, timer and number of questions</button>');folds.append(ndFold('opt','Options',esc([filt.querySelector('summary .mut')?.textContent.replace(/^All$/,''),quizSetSummary()].filter(Boolean).join(' · ')),[...box,set]))}
  if(wrong.length)folds.append(ndFold('wrong','Wrong questions',`${wrong.length} to redo`,`<div class="row" style="margin-bottom:6px"><button type="button" class="btn alt" data-nd="redo">Practise ${wrong.length===1?'it':'these'} again</button></div><div class="cells d2-list">${wrong.slice(0,60).map(q=>`<button type="button" class="d2-row" data-rev="${q.id}"><span class="g">${esc(String(q.q).replace(/[`*_#]/g,'').slice(0,140))}</span><span class="w">${esc(LN[q.l]||q.l)}</span></button>`).join('')}</div>`));
  const trk=app.querySelector('.question-tracker');if(trk){trk.className='question-tracker d2-fold';const sm=trk.querySelector('summary');sm.firstElementChild.outerHTML='<b>Question tracker</b>';sm.insertAdjacentHTML('afterbegin',ND_I.go);const box=ndEl('div');box.append(...[...trk.children].slice(1));trk.append(box);folds.append(trk)}
  const msg=[...cfg.children].filter(x=>x.matches('p[role=status],.gen-box,#gen-box,.gb')||x.querySelector?.('[data-a^=gen]'));
  cfg.replaceWith(...[resume,...msg,sect,folds].filter(Boolean));
}
function ndQuestion(){
  const id=S?.ids?.[S.i],q=BY[id];if(!q)return;
  app.classList.add('d2-ask');
  const check=app.querySelector('[data-a=check],[data-a=checkCode],[data-a=grade-answer],[data-a=show],[data-a=next]');
  if(check){const row=check.parentElement.matches('.row')?check.parentElement:null,bar=row||ndEl('div','row');if(!row){check.before(bar);bar.append(check)}bar.classList.add('d2-bar')}
  const top=app.querySelector('.zone>.row'),card=app.querySelector('#app>.card'),b=top?.querySelector('b');if(!top||!card)return;
  if(b&&b.closest('span')?.querySelector('.backbtn')&&!q.g)b.insertAdjacentHTML('beforebegin',ndTag(ndBook(PROJ?PROJ.id:'aml',PNAME)));
  const at=[...card.children].find(x=>x.matches('.tag')&&/^Question \d/.test(x.textContent));
  if(at){const right=top.lastElementChild,all=right.querySelector('.mut');at.className='d2-at';at.textContent=at.textContent.replace('Question ','');if(all)all.replaceWith(at);else top.append(at)}
  card.classList.add('d2-q');
}

/* ---------- Notes ---------- */
function ndNotes(){
  const h=app.querySelector('.nt-page-title h2');if(h)h.textContent='Notes';
  if(NT_PAGE.showHistory)return;
  app.querySelector('.nt-page-views')?.remove();app.querySelector('.nt-page-title p')?.remove();
  const grid=app.querySelector('.nt-page-grid'),form=app.querySelector('#np-form');if(!grid)return;
  const inp=form?.querySelector('#np-text');if(inp&&NT_PAGE.noDate)inp.placeholder='Add a note, like: revise CNN tomorrow 8pm';
  if(form){form.classList.toggle('more',!!(NT_PAGE.draftText||NT_PAGE.showDesc||!NT_PAGE.noDate||NT_PAGE.time));form.addEventListener('focusin',()=>form.classList.add('more'));form.querySelector('.nt-add-row').insertAdjacentHTML('afterbegin',ND_I.plus);form.querySelector('[type=submit]').textContent='Add'}
  const notes=new Map(ntLoad().map(x=>[x.id,x])),tod=ntTodayIso(),G={Late:[],Today:[],'Coming up':[],'No date':[]},up=ntUpcomingTimetable();
  for(const li of grid.querySelectorAll('.nt-row')){
    const x=notes.get(li.querySelector('[data-np-chk]')?.dataset.npChk);
    if(x?.done)continue;
    const ref=li.querySelector('[data-np=open-ev]')?.dataset.v,e=ref&&up.find(v=>(v._pid||'')+'|'+(v.id||'')===ref),day=x?x.day:e?.date||'';
    const g=!day?'No date':day<tod?'Late':day===tod?'Today':'Coming up';
    li.classList.toggle('late',g==='Late');
    if(!x)li.insertAdjacentHTML('afterbegin',`<span class="d2-cal" title="From your timetable">${ic('calendar')}</span>`);
    const tag=x?ndModule(x.text):e?ndBook(e._projectId||e._pid,e._pname):'',b=li.querySelector('.nt-row-b'),sm=b.querySelector('small'),n=x?ntImageRefs(x).length:0;
    if(sm)sm.textContent=[n&&`${n} picture${n===1?'':'s'}`,ndWhen(day,x?.time)].filter(Boolean).join(' · ');if(tag)sm?.insertAdjacentHTML('beforebegin',ndTag(tag));
    G[g].push([day+(x?.time||''),li]);
  }
  const done=[...notes.values()].filter(x=>x.done).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
  const out=Object.entries(G).filter(([,l])=>l.length).map(([t,l])=>{const s=ndEl('section','d2-sect',`<h3>${t} <span>${l.length}</span></h3>`),ul=ndEl('ul');ul.append(...l.sort((a,b)=>a[0].localeCompare(b[0])).map(([,li])=>li));s.append(ul);return s});
  if(!out.length)out.push(ndEl('p','mut','Nothing here yet. Add a note above.'));
  const folds=ndEl('div','d2-folds');
  folds.append(ndFold('done','Done',done.length?`${done.length} finished`:'None yet',done.length?`<ul>${done.slice(0,40).map(x=>`<li class="d2-row done"><button type="button" class="d2-tick" data-nd="undo" data-v="${esc(x.id)}" aria-label="Put back: ${esc(x.text)}" title="Put back">${ND_I.tick}</button><button type="button" class="g" data-nd="note" data-v="${esc(x.id)}">${esc(x.text)}</button><span class="w">${esc(ndWhen(x.day,''))}</span></li>`).join('')}</ul><button type="button" class="d2-more" data-nd="clear">Clear all</button>`:'<p class="mut">Finished notes stay here until you clear them.</p>'));
  grid.replaceWith(...out,folds);
}
document.addEventListener('submit',e=>{
  if(!NEW_DESIGN||e.target.id!=='np-form'||!NT_PAGE.noDate||NT_PAGE.time)return;
  const i=e.target.querySelector('#np-text'),w=ndNoteWhen(i.value.trim());if(!w.day)return;
  i.value=w.text;NT_PAGE.date=w.day;NT_PAGE.time=w.time;NT_PAGE.noDate=false;setTimeout(()=>{NT_PAGE.noDate=true;NT_PAGE.date='';if(VIEW==='note')notePage()});
},true);

/* ---------- Timetable: each class in the colour of its module ---------- */
function ndTimetable(){
  const head=app.querySelector('.dashboard-head'),tabs=app.querySelector('.set-tabs'),sem=tabs?.querySelector('[data-v=sem]');
  if(sem)sem.textContent='Tests and projects';
  const t=app.querySelector('.sem-bar b');if(t)t.textContent=t.textContent.replace(/^Test\/Project · /,'');
  if(tabs&&head?.contains(tabs)){
    const bar=ndEl('div','d2-tabrow'),add=head.querySelector('[data-a=tt-new]'),more=head.querySelector('details.xio');
    head.after(bar);bar.append(tabs);if(mobileNav.matches)bar.append(...[add,more].filter(Boolean));
  }
  const cb=app.querySelector('.sem-bar:not(:has(.sem-view-acts))');if(cb){if(app.querySelector('.tt-none'))cb.remove();else{cb.classList.add('d2-clsbar');cb.querySelector('[data-a=tt-settings]')?.remove()}}
  for(const li of app.querySelectorAll('.ov-list>li')){const m=ndModule(li.querySelector('.ov-title-tx')?.textContent);if(m)li.style.cssText+=';'+m}
  const lf=app.querySelector('.lf-bar'),panel=app.querySelector('.lf-panel');
  if(lf){const f=ndEl('div','d2-folds');f.append(ndFold('ttf','Timetable folder',LF.ttName?esc(LF.ttName):'Not linked',[lf,panel],!!panel));app.append(f)}
  ndClasses(app);
}
function ndClasses(root){
  for(const e of root.querySelectorAll('.sem-ev')){const m=ndModule(e.querySelector('strong')?.textContent);if(m){e.style.cssText+=';'+m;e.classList.add('d2-cls')}}
  for(const c of root.querySelectorAll('.cls-item:not(.brk),.cls-slot:not(.brk)')){const m=ndModule(c.querySelector('strong,b')?.textContent);if(m){c.style.cssText+=';'+m;c.classList.add('d2-cls')}}}

/* ---------- Games and other folders: a drawing for each, the first two big ---------- */
function ndTiles(){
  for(const g of app.querySelectorAll('.gm-grid')){
    const t=[...g.querySelectorAll('.gm-tile[data-gk]')];if(!t.length)continue;g.classList.add('d2-games');
    t.forEach((b,i)=>{const pic=ndPicture(b.dataset.gk),top=b.querySelector('.gm-tile-top');if(!pic||!top)return;top.className='d2-pic';top.innerHTML=pic;b.classList.toggle('big',t.length>4&&i<2)});
  }
  const p=app.querySelector('.gm-head p.mut');if(p&&/in this folder|activities ready/.test(p.textContent))p.remove();
  /* the Fun page: folders of pictures, and one button for something random */
  if(VIEW!=='fun'||FUN_EDIT)return;
  app.querySelector('.ov-sum3')?.remove();const h=app.querySelector('.gm-head h2'),own=[...app.querySelector('.gm-head').children].find(x=>x.matches('.row')&&!x.querySelector('h2'));if(h)h.textContent='Fun';
  if(app.querySelectorAll('.gm-tile[data-a]').length>2)own?.insertAdjacentHTML('afterbegin','<button type="button" class="chip" data-nd="surprise">Surprise me</button>');
  for(const s of app.querySelectorAll('.fun-folder-sec')){s.className='fun-folder-sec d2-sect';s.removeAttribute('style');const t=s.querySelector('h3');t.innerHTML=esc(t.textContent.trim()).replace(/ \((\d+)\)$/,' <span>$1</span>')}
}

/* ---------- Profile ---------- */
/* you, four numbers in the site's colours, Friends and Leaderboard, then the rest. On a laptop Settings, Help and Admin are beside your name in the menu, so they are only listed here on a phone */
const PF_ART={friends:'<svg viewBox="0 0 320 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#1d7378" d="M0 0h320v130H0z"/><path fill="#155a5e" d="M0 108h320v22H0z"/><g><path fill="#e2ad27" d="M66 130c0-34 18-48 44-48s44 14 44 48z"/><circle cx="110" cy="58" r="22" fill="#f0c8a4"/><path fill="#2b2320" d="M88 58c-2-20 8-30 22-30s24 10 22 28c-10-1-16-4-20-10-6 7-14 11-24 12z"/></g><g><path fill="#c9472b" d="M166 130c0-34 18-48 44-48s44 14 44 48z"/><circle cx="210" cy="58" r="22" fill="#d9a27c"/><path fill="#171f3a" d="M187 74V54c0-18 10-27 23-27s23 9 23 27v20h-8V54c-10 0-18-3-22-8-2 5-5 8-8 9v19z"/></g><path fill="#fff" d="M136 12h50a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8h-20l-10 9v-9h-20a8 8 0 0 1-8-8V20a8 8 0 0 1 8-8z"/><g fill="#1d7378"><circle cx="148" cy="28" r="3.500"/><circle cx="161" cy="28" r="3.500"/><circle cx="174" cy="28" r="3.500"/></g></svg>',
  leaderboard:'<svg viewBox="0 0 320 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#4a3f86" d="M0 0h320v130H0z"/><path fill="#dd9aa6" d="M76 82h54v48H76z"/><path fill="#e2ad27" d="M130 62h60v68h-60z"/><path fill="#f3efe6" d="M190 96h54v34h-54z"/><g font-family="Arial,sans-serif" font-weight="700" text-anchor="middle"><text x="103" y="114" font-size="24" fill="#75384f">2</text><text x="160" y="104" font-size="30" fill="#6b4c05">1</text><text x="217" y="121" font-size="20" fill="#4a3f86">3</text></g><path fill="#fff" d="M142 12h36v14c0 12-7 19-14 21v5h9v6h-26v-6h9v-5c-7-2-14-9-14-21z"/><path fill="none" stroke="#fff" stroke-width="4" d="M142 17h-10c0 12 4 17 12 18M178 17h10c0 12-4 17-12 18"/><g fill="#e2ad27"><path d="m50 34 4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1zM268 26l3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z"/></g></svg>'};
function ndProfile(){
  const links=app.querySelector('.pf-links');if(!links)return;
  const old=app.querySelector('.pf-acct'),has=a=>old?.querySelector(`[data-a="${a}"]`),svg=d=>`<svg class="svi" viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`,down=svg('M12 4v11M7 10l5 5 5-5M5 20h14'),out=svg('M10 4H5v16h5M14 8l4 4-4 4M18 12H9');
  const row=(i,t,note,a)=>`<button type="button" class="d2-fold d2-link pf-row" data-a="${a}"><i class="pf-ri">${i}</i><b>${t}</b><span>${note||''}</span>${ND_I.go}</button>`;
  /* the numbers open the page they are about */
  const n=[...app.querySelectorAll('.pf-stat')].map(x=>[x.querySelector('b').textContent,x.querySelector('span').textContent]),tile=([b,t],a)=>{const [name,more]=t.split(' · ');return `<button type="button" class="pf-t" data-a="${a}"><b>${esc(b)}</b><span>${esc(name)}</span><small>${esc(more||'')}</small></button>`};
  const stats=ndEl('div','pf-ts',tile(n[0],'nav:proj')+tile([n[1][0],n[1][1].replace('Accuracy','Quiz accuracy')],'nav:home')+(FEAT.games?tile(n[2],'nav:anime-play')+`<button type="button" class="pf-t" data-a="leaderboard" data-v="coins"><b>${coins().toLocaleString()}</b><span>Coins</span><small>From all games</small></button>`:''));
  app.querySelector('.pf-stats').replaceWith(stats);if(FEAT.games)app.querySelector('.pf-coins')?.remove();
  const card=(a,t,x)=>`<button type="button" class="pf-c" data-a="${a}"><i>${PF_ART[a]}</i><b>${t}</b><span>${x}</span></button>`;
  const rows=row(ic('gear'),'Settings','Look, AI and account','settings')+row(ic('help'),'Help','Guide and what is new','help-open')+(has('admin')?row(ic('shield'),'Admin','','admin'):'');
  const f=ndEl('div','pf-groups',`<div class="pf-cs">${card('friends','Friends','Chat, share and play together')}${card('leaderboard','Leaderboard','Coins and scores')}</div><div class="d2-folds pf-rows pf-side">${rows}</div>`);
  const acts=(has('syncout')?`<button type="button" class="btn alt" data-a="syncin-switch">${ic('users')}Switch account</button>`:'')+(has('install-app')?`<button type="button" class="btn alt" data-a="install-app">${down}Install app</button>`:'')+(has('syncout')?`<button type="button" class="btn alt pf-out" data-a="syncout">${out}Sign out</button>`:'');
  if(acts)f.append(ndEl('div','pf-acts',acts));
  app.querySelector('.pf-progress')?.remove();old?.remove();links.replaceWith(f);
}

/* ---------- which page needs what ---------- */
const ND_PAGES={overview:ndOverview,home:ndQuizHome,quiz:ndQuestion,note:ndNotes,timetable:ndTimetable,games:ndTiles,entertainment:ndTiles,fun:ndTiles,profile:ndProfile};
let ndDone=null;
function ndArrange(){
  const first=app.firstElementChild;if(!first||first===ndDone||first.dataset?.nd==='done')return;
  app.classList.remove('d2-ask');
  try{ND_PAGES[VIEW]?.()}catch(e){console.error('New design:',e)} // the page still works in its usual order
  try{ndTop()}catch(e){console.error(e)}
  document.body.dataset.view=VIEW;
  ndDone=app.firstElementChild;ndDone.dataset.nd='done';
}
document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-nd]');if(!NEW_DESIGN||!b||b.dataset.nd==='done')return;
  const a=b.dataset.nd,v=b.dataset.v;
  if(a==='find')cmdOpen();
  else if(a==='surprise'){const t=[...app.querySelectorAll('.gm-tile[data-a]:not([data-a=restricted-anime-bonus-tab])')];t[Math.floor(Math.random()*t.length)]?.click()}
  else if(a==='page')openNavPage(v);
  else if(a==='set'){SETTAB=v;settings();scrollTo(0,0)}
  else if(a==='all'){ND_ALL=!ND_ALL;overviewPage()}
  else if(a==='shelf-order'){ls.set('amlq-ov-shelf-order',v==='near'?'near':'mine');ND_SHELF_AT=null;overviewPage()}
  else if(a==='practise'){const go=()=>{openScheduledQuiz(true);ndPractise(ndQuestions())};if(v&&v!==tkPid())switchOverviewProject(v,go);else{OV.allProjs=false;go()}}
  else if(a==='fix')ndPractise(B.filter(q=>q.l===v&&!q.g&&P[q.id]?.r==='w'),30);
  else if(a==='redo')ndPractise(ndQuestions().filter(q=>P[q.id]?.r==='w'),60);
  else if(a==='topic'){CFG.labs=CFG.labs.includes(v)?CFG.labs.filter(k=>k!==v):[...CFG.labs,v];save();home();app.querySelector(`[data-nd=topic][data-v="${CSS.escape(v)}"]`)?.focus({preventScroll:true})}
  else if(a==='note')ntOpenDetailModal(v);
  else if(a==='tick'||a==='undo'){
    const it=ntLoad().find(x=>x.id===v),done=a==='tick',redraw=()=>{if(VIEW==='note')notePage();else if(VIEW==='overview')overviewPage();rvRefresh()};if(!it)return;
    const save=()=>{ntSave(ntLoad().map(x=>x.id===v?{...x,done,doneAt:done?Date.now():0}:x));redraw()};
    showModal(done?'Mark as done?':'Put it back?',esc(it.text),done?'Mark done':'Put back',save);
  }
  else if(a==='clear')showModal('Clear finished notes?','They cannot be brought back.','Clear all',()=>{ntSave(ntLoad().filter(x=>!x.done));notePage()},true);
});
document.addEventListener('keydown',e=>{if(NEW_DESIGN&&(e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='k'&&VIEW!=='gate'&&!signedOutVisitor()&&!e.target.closest?.('.fx-main,[contenteditable]')){e.preventDefault();cmdOpen()}});
if(NEW_DESIGN){new MutationObserver(ndArrange).observe(app,{childList:true});ndArrange()}
