/* ---------- NEW DESIGN: what Revi knows by itself, and the cards that pop up ----------
   rvKnow()  answers from the student's own classes, tests, notes and results at once, without AI (also when no AI is connected).
   rvHints() picks the cards that go with a question the AI answers.
   RV_CARDS  draws each card. To add one: write it here, then name it in rvKnow() or rvHints(). */
const rvTry=(f,d)=>{try{return f()}catch(e){console.error('Revi:',e);return d}};
const rvIso=n=>{const d=new Date();d.setDate(d.getDate()+n);return ovIso(d)};
const rvIn=n=>n<=0?'today':n===1?'tomorrow':'in '+n+' days';
const rvDate=(n,long)=>n===0?'today':n===1?'tomorrow':(long?'on ':'')+new Date(ovDay(rvIso(n))).toLocaleDateString('en-GB',n<7&&long?{weekday:'long'}:{weekday:'short',day:'numeric',month:'short'}).replace(',','');
const rvAt=m=>m==null?'':ovFmtMin(m,TT.use24).toLowerCase().replace(':00 ',' ');
const rvNow=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
const rvMod=c=>String(c.mod||c.title||'Class');
const rvPlain=t=>String(t).toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9%+*/.: -]/g,' ').replace(/\s+/g,' ').trim().replace(/[.: ]+$/,'').replace(/^(?:(?:hey|hi|ok|okay) revi|revi|please|pls|can you|could you|tell me|so|and)\s+/,'').replace(/ (?:please|pls|ah|lah|leh|bro|sia|thanks)$/,'');

/* ---------- the student's own data ---------- */
const rvTests=()=>rvTry(()=>ovVisibleAssessments(ovLoadAll()).filter(e=>e&&e.kind!=='hbl'&&ovValidDate(e.date)&&!ovIsDone(e)&&ovIn(e.date)>=0).sort((a,b)=>a.date.localeCompare(b.date)),[]);
const rvTestName=e=>{const m=ndShort(e._pname||''),t=ndTitle(e);return m&&!t.toUpperCase().startsWith(m.toUpperCase())?m+' '+t:t};
const rvClasses=(n,all)=>rvTry(()=>ovDayScheduleData(rvIso(n),all||ovLoadAll()).timeline.filter(c=>c.type!=='brk'),[]);
function rvNextDay(from=1){const all=rvTry(ovLoadAll,[]);for(let n=from;n<60;n++){const l=rvClasses(n,all);if(l.length)return {n,l}}return null}
const rvHasTimetable=()=>rvTry(()=>ovGetClasses().some(d=>d.items?.length),false);
function rvOpenNotes(){
  const t=ntTodayIso(),rank=n=>!n.day?3:n.day<t?0:n.day===t?1:2;
  return ntLoad().filter(n=>!n.done).sort((a,b)=>rank(a)-rank(b)||(a.day||'').localeCompare(b.day||'')||(a.time||'99').localeCompare(b.time||'99'));
}
function rvScore(){
  const qs=rvTry(ndQuestions,[]),r=q=>P[q.id]?.r,tried=qs.filter(r);
  const topics=quizTopics().map(([k,t])=>{const l=qs.filter(q=>q.l===k);return {k,name:t||k,ids:l.map(q=>q.id),tried:l.filter(r).length,wrong:l.filter(q=>r(q)==='w').length}}).filter(t=>t.ids.length);
  return {all:qs.length,tried:tried.length,right:tried.filter(q=>r(q)==='c').length,topics,weak:topics.filter(t=>t.wrong).sort((a,b)=>b.wrong/b.tried-a.wrong/a.tried||b.wrong-a.wrong)};
}
/* one short question that can be answered inside a card: wrong ones and weak topics first */
function rvQuestion(about){
  const now=S&&VIEW==='quiz'?S.ids[S.i]:'',ok=q=>q.t==='m'&&!MULTI(q)&&!isCodeQ(q)&&!questionImage(q)&&String(q.q).length<260&&String(q.c||'').split('\n').length<9&&q.o.every(o=>String(o).length<130)&&q.id!==now&&q.id!==RVC.last1;
  let l=ndQuestions().filter(ok);
  if(about){const w=rvPlain(about).split(' ').filter(x=>x.length>1),has=t=>w.length&&w.every(x=>rvPlain(t).includes(x)),hit=l.filter(q=>has(LN[q.l]||q.l));l=hit.length?hit:l.filter(q=>has(q.q));}
  const pick=r=>{const x=l.filter(q=>(P[q.id]?.r||'')===r);return x[Math.floor(Math.random()*x.length)]};
  return pick('w')||pick('')||pick('c')||null;
}

/* ---------- the cards ---------- */
const rvLi=(style,text,right,attrs)=>`<${attrs?'button type="button"':'div'} class="rv-li" ${attrs||''}>${style?ndTag(style):''}<span>${text}</span><i>${right||''}</i></${attrs?'button':'div'}>`;
const rvBtn=(label,does,v='',main)=>`<button type="button" class="btn ${main?'':'alt'}" data-rv="${does}" data-v="${esc(v)}">${label}</button>`;
const RV_CARDS={
  next(){const l=rvTests();return l.length&&{t:'Coming up',b:l.slice(0,4).map(e=>rvLi(ndBook(e._projectId,e._pname),esc(rvTestName(e)),rvIn(ovIn(e.date)).replace(/^in /,''),`data-a="ov-open-det" data-v="${esc(e.id)}" data-pid="${esc(e._pid||'')}"`)).join(''),go:rvBtn('Open timetable','go','timetable')}},
  day(n=0){const l=rvClasses(n),m=rvNow();return l.length&&{t:rvDate(n).replace(/^./,c=>c.toUpperCase()),b:l.map(c=>rvLi(ndModule(rvMod(c)),`${esc(rvMod(c))}${c.type==='hbl'?' <small>at home</small>':c.elearn?' <small>online</small>':ovClassRoom(c)?` <small>${esc(ovClassRoom(c))}</small>`:''}`,n===0&&c.span&&c.span.e<=m?'done':n===0&&c.span&&c.span.s<=m?'now':rvAt(c.span?.s))).join(''),go:rvBtn('Open timetable','go','timetable')}},
  week(){
    const all=rvTry(ovLoadAll,[]),first=rvNextDay(0);if(!first)return null;const days=[];
    for(let n=first.n;n<first.n+7&&days.length<5;n++){const l=rvClasses(n,all);if(l.length)days.push(rvLi(ndModule(rvMod(l[0])),new Date(ovDay(rvIso(n))).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}).replace(',','')+` <small>${esc([...new Set(l.map(rvMod))].join(', '))}</small>`,rvAt(l[0].span?.s)))}
    return {t:first.n>6?'Your next week of classes':'Your week',b:days.join(''),go:rvBtn('Open timetable','go','timetable')};
  },
  todo(){const l=rvOpenNotes(),t=ntTodayIso();return l.length&&{t:'To do',b:l.slice(0,4).map(n=>`<div class="rv-li"><button type="button" class="d2-tick" data-nd="tick" data-v="${esc(n.id)}" aria-label="Done: ${esc(n.text)}" title="Mark as done">${ND_I.tick}</button><button type="button" class="rv-t" data-nd="note" data-v="${esc(n.id)}">${esc(n.text)}</button><i${n.day&&n.day<t?' class="late"':''}>${n.day?esc(n.day<t?'Late':ndWhen(n.day,'')):''}</i></div>`).join(''),go:rvBtn(l.length>4?`See all ${l.length}`:'Open notes','go','note')}},
  score(){const s=rvScore();if(!s.all)return null;return {t:esc(/quiz$/i.test(PNAME)?PNAME:PNAME+' quiz'),b:(s.tried?`<b class="rv-big">${Math.round(s.right/s.tried*100)}%</b><p class="mut">${s.right} of ${s.tried} right${s.tried<s.all?`, ${s.all-s.tried} not tried`:''}</p>`:`<p class="mut">${s.all} questions, none tried yet</p>`)+(s.weak.length?s.weak:s.topics).slice(0,3).map(t=>`<div class="rv-li"><span>${esc(t.name)}</span>${ndSquares(t.ids.slice(0,12))}</div>`).join(''),go:s.weak.length?rvBtn('Practise the weak ones','weak'):rvBtn('Practise 10','practise')}},
  ask(){
    const q=RVC.q&&BY[RVC.q.id];if(!q)return null;const p=RVC.q.pick;
    return {t:esc(LN[q.l]||'Quick question'),b:`<div class="rv-q">${fmt(q.q)}</div>${q.c?`<pre class="lil-code">${codeHTML(q.c)}</pre>`:''}<div class="rv-opts">${RVC.q.ord.map(i=>`<button type="button" data-rv="pick" data-v="${i}" ${p!=null?'disabled':''} class="${p==null?'':i===q.a?'c':i===p?'w':''}">${fmt(String(q.o[i]))}</button>`).join('')}</div>${p==null?'':`<p class="rv-say">${p===q.a?'<b class="ok">Right.</b>':'<b class="no">Not quite.</b>'} ${fmt(String(q.e||'').slice(0,260))}</p>`}`,go:p==null?'':rvBtn('Another one','another','',1)+(SAMPLE&&p!==q.a?rvBtn('Explain it','explain'):'')};
  },
  note(f){return f&&{t:'From your notes',b:`<b>${esc(f.title)}</b><p class="mut rv-quote">${esc(f.text.replace(/[#*_`>|]/g,'').replace(/\s+/g,' ').trim().slice(0,RVC.long?900:230))}${f.text.length>230&&!RVC.long?'…':''}</p>`,go:f.text.length>230&&!RVC.long?rvBtn('Read more','long'):''}},
  pic(topic){return {t:esc(topic.replace(/^./,c=>c.toUpperCase())),b:`<div class="rv-pic" data-rv-pic="${esc(topic)}"><span class="mut">Looking for a picture…</span></div>`}},
  timer(){return {t:'Timer',b:`<b class="rv-big" data-rv-time>${timer.done?'Time’s up':fmtT(timerLeft())}</b>`,go:rvBtn(timer.run?'Pause':'Start','timer','',1)+rvBtn('Reset','timer0')}},
  play(){const l=rvTry(funAllCatalog,[]).filter(x=>x.cat==='Game'&&ndPicture(x.id==='ksing'?'arc-karaoke':x.id));if(!l.length)return null;return {t:'Take a break',b:`<div class="rv-games">${shuffle(l).slice(0,2).map(x=>`<button type="button" data-rv="play" data-v="${esc(x.a)}">${ndPicture(x.id==='ksing'?'arc-karaoke':x.id)}<b>${esc(x.name)}</b></button>`).join('')}</div>`,go:rvBtn('See all games','go','fun')}},
  daily(){const d=rvTry(()=>dqMin()?dailyQuizStatus():null,null);return d?.total?{t:'Daily quiz',b:`<b class="rv-big">${d.total-d.remaining}/${d.total}</b><p class="mut">${d.remaining?'done today':'All done for today'}</p>`,go:d.remaining?rvBtn('Start','go','daily-quiz',1):''}:null},
  news(){return {t:'Singapore news',b:'<div data-rv-news><p class="mut">Getting the news…</p></div>',go:rvBtn('See all news','news')}},
  mail(){return {t:'Your Gmail',b:'<div data-rv-mail></div>'}},
  /* these need the full Revi page. Nothing jumps there by itself: you press the button */
  draw(v){return {t:'Draw a picture',b:'<p class="mut">Revi draws on its full page.</p>',go:rvBtn('Draw it','page',v,1)}},
  setup(){return {t:'Connect an AI',b:'<p class="mut">Then I can explain topics, look at your code and answer anything else. There are free ones to pick from.</p>',go:rvBtn('Choose one','ai','',1)}}
};

/* ---------- putting them on the screen ---------- */
RVC.cards=[];RVC.shown=null;
const rvShow=(...cards)=>{RVC.cards=cards.filter(Boolean).map(c=>Array.isArray(c)?c:[c]);RVC.shown=null;RVC.long=false;rvPlace()};
function rvPlace(redraw){
  const pan=document.getElementById('chatpanel');let box=document.getElementById('rv-pops');
  if(!rvOn()||!pan||pan.hidden||ASKING||!RVC.cards.length){box?.remove();return}
  if(!box){box=ndEl('div','rv-pops');box.id='rv-pops';box.setAttribute('role','group');box.setAttribute('aria-label','Cards from Revi')}
  if(redraw||RVC.shown!==RVC.cards||!box.childElementCount){
    const html=RVC.cards.map(([id,v],n)=>{const c=rvTry(()=>RV_CARDS[id](v),null);return c?`<section class="rv-pop" data-n="${n}"><header><b>${c.t}</b><button type="button" data-rv="x" aria-label="Close ${c.t}">${ND_I.x}</button></header>${c.b}${c.go?`<div class="rv-go">${c.go}</div>`:''}</section>`:''}).join('');
    box.classList.toggle('still',!!redraw);box.innerHTML=html;RVC.shown=RVC.cards;if(!html){box.remove();return}
    box.querySelectorAll('[data-rv-pic]').forEach(rvPicture);
    box.querySelectorAll('[data-rv-news]').forEach(rvNews);
    box.querySelectorAll('[data-rv-mail]').forEach(el=>window.gmailBox.mount(el));
  }
  /* beside the chat when there is room, otherwise in the chat under the answer */
  const r=pan.getBoundingClientRect(),free=!PHONE()&&!pan.classList.contains('docked'),left=free&&r.left>=330,right=free&&!left&&innerWidth-r.right>=330;
  box.classList.toggle('inside',!left&&!right);
  if(!left&&!right){const log=document.getElementById('chatbody');box.removeAttribute('style');if(log&&(box.parentElement!==log||log.lastElementChild!==box))log.append(box);return}
  if(box.parentElement!==document.body)document.body.append(box);
  Object.assign(box.style,{left:right?r.right+18+'px':'auto',right:left?innerWidth-r.left+18+'px':'auto',bottom:Math.max(12,innerHeight-r.bottom)+'px'});
  while(box.childElementCount>1&&box.offsetHeight>innerHeight-24)box.lastElementChild.remove();
}
const rvRefresh=()=>{if(document.getElementById('rv-pops'))rvPlace(true)};
async function rvPicture(el){
  const topic=el.dataset.rvPic,p=window.aiFacts&&!aiFacts.online()?null:await wikiImage('s:'+topic);
  if(!el.isConnected)return;
  if(!p){el.innerHTML=`<span class="mut">${window.aiFacts&&!aiFacts.online()?'Looking things up is turned off in Revi’s settings.':'No picture found. Try another word.'}</span>`;return}
  el.innerHTML=`<img src="${esc(p.image)}" alt="${esc(topic)}" referrerpolicy="no-referrer"><a href="${esc(p.credit)}" target="_blank" rel="noopener noreferrer">Picture from Wikipedia</a>`;
}
async function rvNews(el){
  let l;try{l=await sgNews.get()}catch{if(el.isConnected)el.innerHTML='<p class="mut">The news did not answer. Check your internet and ask again.</p>';return}
  if(!el.isConnected)return;const [b]=sgNews.pick(l);
  el.innerHTML=b.length?b.slice(0,5).map(x=>`<a class="rv-news" href="${esc(x.u)}" target="_blank" rel="noopener noreferrer"><span>${esc(x.t)}</span><small class="mut">${esc(x.k)} · ${esc(x.from)}</small></a>`).join(''):'<p class="mut">Nothing bad in the headlines.</p>';rvPlace();
}
addEventListener('resize',()=>requestAnimationFrame(()=>rvPlace()));
tickWhile(()=>{const t=document.querySelector('[data-rv-time]');if(!t)return;const s=timer.done?'Time’s up':fmtT(timerLeft());if(t.textContent!==s)t.textContent=s},500,()=>timer.run||timer.done&&document.querySelector('[data-rv-time]')?.textContent!=='Time’s up');

/* ---------- pressing something on a card ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest?.('.rv-pops [data-rv],.rv-after [data-rv]');if(!b)return;const a=b.dataset.rv,v=b.dataset.v;
  if(a==='x'){const n=+b.closest('.rv-pop').dataset.n;RVC.cards=RVC.cards.filter((_,i)=>i!==n);RVC.shown=RVC.cards;b.closest('.rv-pop').remove();document.querySelectorAll('.rv-pop').forEach((p,i)=>p.dataset.n=i);if(!RVC.cards.length)document.getElementById('rv-pops')?.remove()}
  else if(a==='go')rvAway(()=>openNavPage(v));
  else if(a==='news')rvAway(()=>{ls.set('rq-news-tab','news');openNavPage('news')});
  else if(a==='play')rvAway(()=>{const t=ndEl('button');t.dataset.a=v;t.hidden=true;app.append(t);t.click();t.remove()});
  else if(a==='page'){const t=document.getElementById('askin');if(t){t.value='';t.style.height=''}RVC.cards=[];rvPlace();openReviPage(false,v)}
  else if(a==='ai')rvAway(()=>{SETTAB='ai';settings();scrollTo(0,0)});
  else if(a==='practise')rvAway(()=>ndPractise(ndQuestions()));
  else if(a==='weak'){const k=new Set(rvScore().weak.slice(0,3).map(t=>t.k));rvAway(()=>{const l=ndQuestions().filter(q=>k.has(q.l));ndPractise([...l.filter(q=>P[q.id]?.r==='w'),...l.filter(q=>!P[q.id]?.r)],10)})}
  else if(a==='pick'){
    const q=BY[RVC.q?.id];if(!q||RVC.q.pick!=null)return;RVC.q.pick=+v;const ok=+v===q.a,o=P[q.id]||{n:0,ok:0};o.n++;if(ok)o.ok++;o.r=ok?'c':'w';o.ans=+v;P[q.id]=o;save();if(VIEW==='home')home();rvRefresh();
  }
  else if(a==='another'){const q=rvQuestion(RVC.q.about);if(q){rvUse(q,RVC.q.about);rvRefresh()}}
  else if(a==='explain'){const q=BY[RVC.q.id],t=document.getElementById('askin');t.value=`Why is “${String(q.o[q.a]).slice(0,120)}” the right answer to this, and not “${String(q.o[RVC.q.pick]).slice(0,120)}”? ${String(q.q).slice(0,300)}`;ask()}
  else if(a==='long'){RVC.long=true;rvRefresh()}
  else if(a==='timer'){timerToggle();rvRefresh()}
  else if(a==='timer0'){timer.done=false;timerSet(timer.len);rvRefresh()}
  else if(a==='undo'){ntSave(ntLoad().filter(n=>n.id!==v));if(VIEW==='note')notePage();else if(VIEW==='overview')overviewPage();RVC.after='';b.parentElement.remove();rvShow('todo')}
});
function rvUse(q,about){RVC.last1=q.id;RVC.q={id:q.id,ord:shuffle(q.o.map((_,i)=>i)),pick:null,about}}

/* ---------- answers it can give by itself ---------- */
const RV_DAYS=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
/* the pages by name, so "open timetable" works */
const RV_ALSO={'daily fact':'learn','learn something':'learn','something new':'learn',keyboard:'piano',quizzes:'home',calendar:'timetable',schedule:'timetable',classes:'timetable',reminders:'note',notes:'note','to do list':'note',dashboard:'overview',home:'overview',projects:'overview',map:'mrt',bus:'mrt',pokemon:'tcg','daily quiz':'daily-quiz',camera:'jutsu',photobooth:'booth',dance:'dance',badminton:'courts',court:'courts',courts:'courts',activesg:'courts','ai story':'story',story:'story',stories:'story','ice breaker':'ice-breaker',icebreaker:'ice-breaker','dance tracker':'dance',bible:'read','bible reading':'read',devotion:'read','daily read':'read','singapore news':'news',headlines:'news','anime list':'anime-list',myanimelist:'anime-list',kitsu:'anime-list',karaoke:'karaoke',games:'fun',vault:'files'};
function rvPage(want){
  const w=want.replace(/^(?:the|my) /,'').replace(/ (?:page|tab|screen)$/,''),all=navAddablePages();
  if(RV_ALSO[w])return [RV_ALSO[w],all.find(p=>p[0]===RV_ALSO[w])?.[1]||w];
  return w.length<3?null:all.find(p=>rvPlain(p[1])===w||p[0]===w)||all.find(p=>rvPlain(p[1])===w.replace(/s$/,''))||null;
}
/* anything the app can open by its name: pages first, then the panels, games and settings that Search knows. Revi's own page uses it too (aiBridge.find). */
function rvOpen(want){
  const w=rvPlain(want).replace(/^(?:the|my|some) /,'').replace(/ (?:page|tab|screen|app|please|now|for me)$/,'');
  if(/^(?:music|songs?|spotify|(?:music )?(?:player|panel))$/.test(w))return {name:'Music',go:()=>openMusic()};
  const p=rvPage(w);if(p)return {name:p[1],go:()=>openNavPage(p[0])};
  if(w.length<3)return null;
  const l=cmdCatalog(),n=x=>rvPlain(x.t),hit=l.find(x=>n(x)===w)||l.find(x=>n(x).startsWith(w))||l.find(x=>(' '+n(x)).includes(' '+w))||l.find(x=>String(x.k||'').split(' ').includes(w));
  return hit?{name:hit.t.replace(' — ',', '),go:hit.go}:null;
}
function rvDaySay(n){
  const l=rvClasses(n),name=c=>`${rvMod(c)}${c.span?' at '+rvAt(c.span.s):''}${c.type==='hbl'?' at home':ovClassRoom(c)&&!c.elearn?' in '+ovClassRoom(c):''}`,m=rvNow();
  const nx=()=>{const x=rvNextDay(Math.max(1,n+1));return x?` Next is ${name(x.l[0])} ${rvDate(x.n,1)}.`:''};
  if(!l.length)return `**No classes ${rvDate(n,1)}.**`+nx();
  if(n)return `**${l.length===1?'One class':l.length+' classes'} ${rvDate(n,1)}.** ${l.slice(0,3).map(name).join(', then ')}.`;
  const on=l.find(c=>c.span&&c.span.s<=m&&c.span.e>m),left=l.filter(c=>c.span&&c.span.s>m);
  if(!on&&!left.length)return '**Your classes are done for today.**'+nx();
  return (on?`**You are in ${rvMod(on)} now**, until ${rvAt(on.span.e)}.`:`**${left.length===1?'One class':left.length+' classes'} left today.**`)+(left.length?` Next is ${name(left[0])}.`:'');
}
function rvTestSay(l,none){
  if(!l.length)return none;
  const [a,...rest]=l,n=ovIn(a.date),soon=rest.filter(e=>ovIn(e.date)<=n+14).length;
  return `**${rvTestName(a)} is ${n<2?rvIn(n):'first, '+rvIn(n)}.**`+(soon?` Then ${soon===1?'one more':soon+' more'} within two weeks${soon>1?', so start early':''}.`:rest[0]?` After that, ${rvTestName(rest[0])} ${rvIn(ovIn(rest[0].date))}.`:'');
}
/* the bad news Revi already has saved, for today */
const rvBadNews=()=>{const b=rvTry(()=>sgNews.today(sgNews.bad(sgNews.saved())),[]);return b.length?` In the news: ${b[0].t.replace(/[.\s]+$/,'')}.`:''};
const rvNewsSay=()=>{const b=rvTry(()=>sgNews.today(sgNews.bad(sgNews.saved())),[]);return b.length?`**${b.length===1?'One piece':b.length+' pieces'} of bad news in Singapore today.** The latest: ${b[0].t.replace(/[.\s]+$/,'')}.`:'Here is the latest bad news in Singapore.'};
function rvKnow(typed){
  const help=window.reviLive?.capabilities?.(typed);
  if(help)return {say:help.a,from:"Revi help"};
  const t=rvPlain(typed),onQ=!!ASKQ?.q,mine='From your timetable';let m;
  if(!t||typed.length>160)return null;
  const kept=window.reviMemory?.told(typed);if(kept)return {say:kept.replace('Press the ring at the top to delete one.','You can delete one on Revi’s page: press the ring at the top.')};
  /* timer */
  if((m=t.match(/^(?:(?:start|set|begin|run|make|give me) )?(?:an? |the |my )?(?:(\d{1,3}) ?(?:min|mins|minute|minutes|m) )?(?:study |focus |countdown )?timer(?: (?:for |to |of )?(\d{1,3}) ?(min|mins|minute|minutes|m|hour|hours|hr|h)?)?$/))&&(m[1]||m[2]||/^(start|set|begin|timer|run)/.test(t))){
    const n=+(m[1]||m[2]||0)*(/^h/.test(m[3]||'')?60:1);if(n>360)return {say:'The timer goes up to 6 hours.',cards:['timer']};
    timer.done=false;if(n)timerSet(n*60);if(!timer.run)timerToggle();return {say:`**Timer started, ${Math.round(timerLeft()/60)} minutes.** It keeps counting when you close this.`,cards:['timer']};
  }
  if(/^(?:stop|pause|cancel|end) (?:the |my )?timer$/.test(t)){if(timer.run)timerToggle();return {say:'Timer paused.',cards:['timer']}}
  if(/^(?:open |use |show )?(?:the |a )?calculator$/.test(t))return {say:'Here is the calculator.',go:()=>rvAway(()=>calculator())};
  /* notes: "remind me to submit the report tomorrow 3pm" */
  if(m=typed.trim().match(/^(?:please |can you |could you |pls )?(?:remind me (?:to |about |that )?|(?:add|make|create|write|take|new) (?:an? )?(?:new )?(?:note|reminder|task|to-?do)(?: (?:to|that|for|about))?[:,]? |(?:note|reminder|to-?do)[:,] ?)(\S.*)$/i)){
    const n=ndNoteWhen(m[1].trim());ndNoteAdd(n);const it=ntLoad()[0];if(VIEW==='note')notePage();else if(VIEW==='overview')overviewPage();
    return {say:`**Added “${it.text}”**${it.day?' for '+ndWhen(it.day,it.time).replace(/^T(?=o)/,'t'):''}.`,cards:['todo'],undo:it.id};
  }
  if(m=t.match(/^(?:(?:please|pls|can you|could you) )?(?:(?:open|launch|go to|take me to|bring me to|bring up) (.+)|play (?:some |my |the )?(music|songs?))$/)){
    const want=m[1]||m[2],p=rvOpen(want);
    if(p)return {say:`Opening ${p.name}.`,go:()=>setTimeout(()=>rvAway(()=>p.go()),350)};
    /* never leave this to the AI: it would say "opening it now" and nothing would happen */
    if(!onQ&&want.split(' ').length<4&&!/\bsource\b/.test(want))return {say:`I cannot find “${want}” in LockInLah. Try Search at the top, or say “open games” or “open music”.`};
  }
  if(!onQ&&window.gmailBox?.asks(typed))return {say:'Here is your inbox. It is only read on this laptop.',cards:['mail']};
  if(!onQ&&window.sgNews?.asks(typed))return {say:rvNewsSay(),cards:['news'],from:'From CNA and The Straits Times'};
  const sum=window.aiFacts?.sum(typed);if(sum)return {say:sum,from:'Worked out by the app'};
  if(onQ)return null; /* on a quiz question, everything else is about the question */

  const has=r=>r.test(t),short=t.split(' ').length<=12,other=has(/\b(why|explain|difference|code|python|function|mean|means|meaning|define|definition|write|example|formula|algorithm|between|essay|email)\b/),day=RV_DAYS.findIndex(d=>has(new RegExp('\\b'+d.slice(0,3)+(d==='sunday'||d==='monday'||d==='friday'?'(?:day)?':'[a-z]*')+'\\b'))),ahead=day<0?null:(day-new Date().getDay()+7)%7;
  if(has(/^(?:hi+|hello+|hey+|yo+|hi revi|hey revi|good (?:morning|afternoon|evening))$/)){
    const h=new Date().getHours();
    return {say:`Good ${h<12?'morning':h<18?'afternoon':'evening'}! Want me to show your upcoming tests and to-do list?`,go2:'<button type="button" class="chip" data-rv-brief>Show my briefing</button>'};
  }
  const askedBrief=/Want me to show your upcoming tests and to-do list\?/i.test(CHAT.m.at(-1)?.content||'');
  if(has(/^(?:brief me|briefing|my day|today|what(?:s| is) (?:on )?(?:today|up)|what do i have (?:today|now)|status)$/)||(askedBrief&&has(/^(?:yes|yeah|yup|sure|ok(?:ay)?|show it|show them|show me|please)$/))){
    const tests=rvTests(),late=rvOpenNotes().filter(n=>n.day&&n.day<ntTodayIso()),h=new Date().getHours();
    return {say:`Good ${h<12?'morning':h<18?'afternoon':'evening'}. ${rvHasTimetable()?rvDaySay(0):''}${tests[0]?` ${rvTestName(tests[0])} is ${rvIn(ovIn(tests[0].date))}.`:''}${late.length?` ${late.length===1?'One note is':late.length+' notes are'} late.`:''}${rvBadNews()}`,cards:[rvClasses(0).length&&['day',0],'next','todo'],from:'From your timetable and notes'};
  }
  if(has(/^(?:help|what can (?:you|u) do|what do you know|how does this work|commands)$/))return {say:'I know your **classes**, **tests**, **notes** and **quiz results**, so I answer those at once. I can also **quiz you**, start a **timer** and **add notes**, like “remind me to submit the report tomorrow 3pm”.'+(SAMPLE?' Anything else goes to your AI.':''),cards:SAMPLE?[]:['setup']};
  if(short&&!other){
    /* tests and deadlines */
    if(has(/\b(?:due|deadlines?|coming up|upcoming)\b/)||has(/\b(?:my|next|any|have|got|when|how (?:long|many days|many weeks))\b.*\b(?:tests?|exams?|assessments?|assignments?|projects?|submissions?|ica)\b/)&&!has(/\b(?:set|sets|split|data|accuracy|score|size)\b/)){
      let l=rvTests(),none='**Nothing is coming up.** Add a test or project in Timetable and I will count down to it.';
      const w=t.split(' ').filter(x=>x.length>1),named=l.filter(e=>{const n=rvPlain(rvTestName(e)+' '+(e._pname||'')).split(' ');return w.some(x=>x.length>2&&!/^(?:test|tests|exam|exams|project|projects|assignment|assignments|the|next|when|how|long|days|until|due|any|have|got|what|for|are|ica|coming)$/.test(x)&&n.includes(x))});
      if(named.length){const num=w.find(x=>/^\d$/.test(x)),e=named.find(e=>!num||rvTestName(e).includes(num))||named[0];return {say:`**${rvTestName(e)} is ${rvIn(ovIn(e.date))}**, ${rvDate(ovIn(e.date),1)}.`.replace(/, (?:today|tomorrow)\.$/,'.'),cards:['next'],from:mine}}
      const till=has(/\bthis week\b/)?(7-new Date().getDay())%7:has(/\bnext week\b/)?(7-new Date().getDay())%7+7:has(/\btoday\b/)?0:has(/\btomorrow|tmr\b/)?1:has(/\bthis month\b/)?new Date(new Date().getFullYear(),new Date().getMonth()+1,0).getDate()-new Date().getDate():null;
      if(till!=null){const near=l.filter(e=>ovIn(e.date)<=till);if(!near.length)return {say:`**Nothing is due ${has(/this week/)?'this week':has(/next week/)?'by the end of next week':has(/today/)?'today':has(/month/)?'this month':'tomorrow'}.**`+(l[0]?` ${rvTestName(l[0])} is next, ${rvIn(ovIn(l[0].date))}.`:''),cards:['next'],from:mine};l=near}
      return {say:rvTestSay(l,none),cards:['next',has(/\bdue|deadline/)&&'todo'],from:mine};
    }
    /* classes */
    if(has(/\b(?:class|classes|lessons?|timetable|lectures?|school)\b/)&&(ahead!=null||has(/\b(?:i|my|me|today|tonight|tomorrow|tmr|tmrw|week|now|next|later|left)\b/))){
      if(!rvHasTimetable())return {say:'I cannot see a timetable yet. Import yours on the Timetable page, then ask me again.',go2:rvBtn('Open timetable','go','timetable')};
      if(has(/\bweek\b/)){const f=rvNextDay(0);return {say:!f?'**No classes in the next two months.**':f.n>6?`**No classes this week.** School starts again ${rvDate(f.n,1)} with ${rvMod(f.l[0])} at ${rvAt(f.l[0].span?.s)}.`:'Here is your week.',cards:['week'],from:mine}}
      const n=ahead!=null?ahead:has(/\b(?:tomorrow|tmr|tmrw)\b/)?1:0;let show=n;
      if(!rvClasses(n).length){const x=rvNextDay(n+1);show=x?.n}
      return {say:rvDaySay(n),cards:[show!=null&&(show>6?'week':['day',show])],from:mine};
    }
    /* how the quiz is going */
    if(has(/\b(?:how am i doing|hows my (?:quiz|progress|study)|my (?:score|scores|progress|results?|marks?)|weak(?:est)? (?:topics?|areas?|points?|spots?)|what am i (?:weak|bad) (?:at|in)|what should i (?:revise|study|practi[sc]e|learn|do)|am i ready)\b/)){
      const s=rvScore(),e=rvTests()[0],n=e?ovIn(e.date):99;
      if(!s.all)return {say:`**${PNAME} has no questions yet.** Make a quiz from your notes and I will track how you do.`,go2:rvBtn('Open quiz','go','home')};
      if(!s.tried)return {say:`**You have not tried any ${PNAME} questions yet.** Ten is a good start.`,cards:['score',n<15&&'next'],from:'From your quiz'};
      const w=s.weak[0],lead=has(/should i|ready/)&&w?`**Start with ${w.name}.** You got ${w.wrong} wrong out of ${w.tried}.`:`**You got ${s.right} of ${s.tried} right in ${PNAME}.**${w?` ${w.name} is the weak one, ${w.wrong} wrong out of ${w.tried}.`:' Nothing wrong so far.'}`;
      return {say:lead+(n<15?` ${rvTestName(e)} is ${rvIn(n)}.`:''),cards:['score',n<15&&'next'],from:'From your quiz results'};
    }
    /* notes to do */
    if(has(/\b(?:to do|to dos|todo|todos|tasks?|reminders?|open notes?|my notes)\b(?: (?:today|now|left|list|for today|do i have|are left))?$/)){
      const l=rvOpenNotes(),late=l.filter(n=>n.day&&n.day<ntTodayIso());
      return {say:l.length?`**${l.length===1?'One open note':l.length+' open notes'}.** ${late.length?`${late.length===1?'One is':late.length+' are'} late: ${late[0].text.slice(0,70)}.`:'None are late.'}`:'**Your to-do list is clear.** Say “remind me to …” to add something.',cards:['todo'],from:'From your notes'};
    }
  }
  if((m=t.match(/^(?:quiz|test|ask) me(?: (?:with )?(?:an?|one|another)? ?(?:quick )?question)?(?: (?:on|about|in|from) (.+))?$/)||t.match(/^(?:give me )?(?:an?|one|another|next) (?:quiz |practice |quick )?question(?: (?:on|about|from) (.+))?$/))){
    const q=rvQuestion(m[1]);if(q){rvUse(q,m[1]);return {say:m[1]?`Here is one about ${m[1]}.`:P[q.id]?.r==='w'?'Here is one you got wrong before.':'Here is one for you.',cards:['ask']}}
    return {say:m[1]?`I could not find a question about ${m[1]} in ${PNAME}.`:`**${PNAME} has no short questions yet.** Make a quiz from your notes first.`,go2:rvBtn('Open quiz','go','home')};
  }
  if(has(/^(?:start |do |open )?(?:the |my |todays )?daily quiz$/))return {say:'Your daily quiz.',cards:['daily']};
  if(short&&has(/\b(?:bored|take a break|need a break|play (?:a )?game|play something|which game|what game)\b/))return {say:'Take five minutes, then come back.',cards:['play']};
  return null;
}
/* the cards that go with a question for the AI */
function rvHints(typed){
  if(ASKQ?.q)return [];
  const t=rvPlain(typed),has=r=>r.test(t),out=[],note=window.aiFacts?.notes(typed,aiBridge.notesText());
  if(has(/\b(?:plan|schedule|prepare|revise|revision|cram|exam|tests?|due|deadline)\b/)&&!has(/\btest set|unit test|t test\b/))out.push('next');
  if(has(/\b(?:revise|revision|weak|practi[sc]e|mistakes?|wrong)\b/))out.push('score');
  if(has(/\b(?:today|tomorrow|this week|busy|free time)\b/)&&rvClasses(0).length)out.push(['day',0]);
  if(note)out.unshift(['note',note]);
  return out.slice(0,2);
}
/* the same facts for the AI, only when the question needs them */
function rvContext(typed){
  if(ASKQ?.q||!/\b(?:class|classes|lessons?|timetable|today|tomorrow|week|plan|schedule|next|deadline|tests?|exams?|due|busy|free|revis\w*|prepare|study)\b/i.test(typed))return '';
  const l=rvTests().slice(0,6).map(e=>`${rvTestName(e)} ${rvIn(ovIn(e.date))}`).join('; '),c=rvClasses(0).map(c=>rvMod(c)+' '+rvAt(c.span?.s)).join('; '),n=rvOpenNotes().slice(0,6).map(n=>n.text.slice(0,80)+(n.day?` (${n.day})`:'')).join('; ');
  return `\n\nThe student's own plan (now ${new Date().toLocaleString('en-SG',{weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'numeric',minute:'2-digit'})}):\nClasses today: ${c||'none'}\nTests and projects: ${l||'none'}\nTo do: ${n||'none'}`;
}
/* ask() in frontend/pages/ai/chat.js calls this first. True means it is answered and the AI is not needed */
function rvAnswer(typed){
  let r=rvTry(()=>rvKnow(typed),null);
  if(!r){
    const hints=rvTry(()=>rvHints(typed),[]);
    if(SAMPLE){rvShow(...hints);return false}
    const n=window.aiFacts?.notes(typed,aiBridge.notesText());
    r=n?{say:`I found this in your notes on **${n.title}**.`,cards:[['note',n],'setup'],from:'From your notes'}:{say:'I need an AI for that one. Your classes, tests, notes, quiz and timer work without it.',cards:['setup']};
  }
  const {q,reveal,order,where}=ASKQ,same={hint:!reveal,choiceOrder:order?.join(','),questionId:q?.id,where},at=Date.now(),t=document.getElementById('askin');
  CHAT.m.push({role:'user',content:typed,time:at,...same},{role:'assistant',content:r.say,time:at+1,...(r.from?{foot:r.from}:{}),...same});
  chatSave(CHAT,KEY);if(t){t.value='';t.style.height=''}
  RVC.after=r.undo?rvBtn('Undo','undo',r.undo):r.go2||'';RVC.afterAt=at+1;
  rvShow(...(r.cards||[]));drawChat();rvToLast();r.go?.();
  return true;
}
/* your question at the top, the answer and cards under it */
function rvToLast(){
  const log=document.getElementById('chatbody'),l=log?.querySelectorAll('.msg.user'),u=l?.[l.length-1];if(!u)return;
  log.scrollTop+=u.getBoundingClientRect().top-log.getBoundingClientRect().top-10;
}
/* the questions to tap, from what this student really has */
function rvAsks(){
  const help=window.reviLive?.capabilities?.(CHAT.m.findLast?.(m=>m.role==='user')?.content);
  if(help)return help.next;
  const out=[],s=rvTry(rvScore,{all:0,weak:[]}),asked=rvPlain(CHAT.m.findLast?.(m=>m.role==='user')?.content||'');
  try{(window.reviRoutines?.chips?.(2)||[]).forEach(q=>out.push(q))}catch{}
  if(rvTests().length)out.push('What’s due soon?');
  if(rvHasTimetable())out.push(rvClasses(0).length?'What classes do I have today?':'What classes do I have this week?');
  if(s.all)out.push('How am I doing?','Quiz me');
  if(SAMPLE&&s.weak[0])out.push(`Explain ${s.weak[0].name} simply`);
  out.push('What can you do?', 'Start a 25 min timer','I need a break');
  return out.filter(x=>rvPlain(x)!==asked).slice(0,6);
}
/* ready: put it on what is already drawn */
window.rvReady=true;
if(NEW_DESIGN){const pan=document.getElementById('chatpanel');if(pan&&!pan.querySelector('.rv-core')){rvPanel(pan);if(ASKQ)chatUI()}menuFab()}
