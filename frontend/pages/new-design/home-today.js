/* ---------- Home: greeting, "done" ring and today's cards (owner liked these from the old Bloom try, 28 Dec 2026) ----------
   startPage() (areas.js) calls homeToday(name). Cards come from today's classes (Timetable), to-dos in Notes due today or late, and the daily quiz.
   Tick a to-do card to mark it done; tap a card to open its page. Styles: frontend/css/new-design/home-today.css */
if(ls.get(DESIGN_KEY,'')==='bloom')ls.set(DESIGN_KEY,'new');if(ls.get(LOOK_KEY,'')==='bloom')ls.set(LOOK_KEY,'system'); // Bloom was removed
let HT_TAB='today'; // today | tt (tests and projects) | notes, the same lists as Alerts
function homeTodayCards(){
  const t=window.aiBridge?.today?.()||{},now=new Date(),min=now.getHours()*60+now.getMinutes(),day=ndTry(()=>ntTodayIso())||'';
  const cards=[];
  for(const c of t.classes||[])cards.push({kind:'class',t:c.name,s:[c.time,c.room].filter(Boolean).join(' · '),done:c.e!=null&&c.e<=min,a:'nav:timetable'});
  for(const n of ndTry(()=>ntLoad())||[])if(n&&(!n.done&&(!n.day||n.day<=day)||n.done&&n.day===day))cards.push({kind:'note',id:n.id,t:String(n.text||'To do').split('\n')[0].slice(0,60),s:n.time?`at ${n.time}`:n.day&&n.day<day?'Late':'Today',done:!!n.done,a:'nav:note'});
  if(t.daily?.total)cards.push({kind:'quiz',t:'Daily quiz',s:`${t.daily.total-t.daily.remaining} of ${t.daily.total} questions`,done:!t.daily.remaining,a:'nav:home'});
  return {cards:cards.slice(0,12),next:(t.next||[])[0]};
}
/* coming up: tests and projects from the Timetable/Overview, and to-dos in Notes with a date (same lists as Alerts) */
function homeUpcoming(){
  const when=iso=>{const d=ndTry(()=>ovIn(iso));return d===0?'Today':d===1?'Tomorrow':d>1?`In ${d} days`:d<0?`${-d}d late`:iso},short=iso=>{try{return new Date(iso+'T00:00:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})}catch{return iso}};
  const tt=(ndTry(()=>ntUpcomingTimetable(60))||[]).sort((a,b)=>String(a.date).localeCompare(b.date)).slice(0,12).map(e=>({kind:'test',t:e.title||'Test',s:[when(e.date)+' · '+short(e.date),e._pname].filter(Boolean).join(' · '),done:false,a:'nav:overview'}));
  const notes=(ndTry(()=>ntUpcomingNotes())||[]).slice(0,12).map(n=>({kind:'note',id:n.id,t:String(n.text||'To do').split('\n')[0].slice(0,60),s:when(n.day)+' · '+short(n.day)+(n.time?' · '+n.time:''),done:false,a:'nav:note'}));
  return {tt,notes};
}
function homeTodayCardsHTML(cards){
  const up=HT_TAB==='today'?null:homeUpcoming(),show=up?up[HT_TAB]:cards;
  if(!show.length)return `<p class="ht-empty">${HT_TAB==='tt'?'No tests or projects coming up. Add them on your Project page.':HT_TAB==='notes'?'No dated to-dos. Add one in Notes.':'Nothing planned today. Add a to-do in Notes, or a class in Timetable.'}</p>`;
  const icon={class:'calendar',note:'check',quiz:'book',test:'flag'};cards=show;
  return show.map(c=>`<div class="ht-card${c.done?' done':''}" style="--hue:${['#f6b2a8','#f6d77a','#a8dcb0','#a9cdf2','#cdb8f0'][cards.indexOf(c)%5]}">
    <button type="button" class="ht-open" data-a="${c.a}"><span class="ht-ic">${ic(icon[c.kind])}</span><b>${esc(c.t)}</b><small>${esc(c.s)}</small></button>
    ${c.kind==='note'?`<button type="button" class="ht-tick" data-ht-tick="${esc(String(c.id))}" aria-pressed="${c.done}" aria-label="${c.done?'Not done':'Mark done'}: ${esc(c.t)}">${c.done?'✓':''}</button>`:`<span class="ht-tick still" aria-hidden="true">${c.done?'✓':''}</span>`}</div>`).join('');
}
/* the one big number on Home: time to the next class today, time left in the class now, or days to the next test */
function homeTodayBig(){
  const t=window.aiBridge?.today?.()||{},now=new Date(),min=now.getHours()*60+now.getMinutes();
  const dur=m=>m>=60?[[Math.floor(m/60),'h'],[m%60,'m']]:[[m,'m']];
  const cls=(t.classes||[]).filter(c=>c.s!=null);
  const inC=cls.find(c=>c.s<=min&&c.e>min);if(inC)return {n:dur(inC.e-min),say:`left in ${inC.name}`,a:'nav:timetable'};
  const nx=cls.filter(c=>c.s>min).sort((x,y)=>x.s-y.s)[0];if(nx)return {n:dur(nx.s-min),say:`until ${nx.name}${nx.room?' · '+nx.room:''}`,a:'nav:timetable'};
  const e=(t.next||[])[0];if(e)return e.days?{n:[[e.days,e.days>1?' days':' day']],say:`until ${e.title}`,a:'nav:overview'}:{n:[['Today','']],say:e.title,a:'nav:overview'};
  return null;
}
function homeToday(name){
  const head=app.querySelector('.dashboard-head');if(!head)return;
  const now=new Date(),h=now.getHours(),hi=h<5?'Good night':h<12?'Good morning':h<17?'Good afternoon':h<21?'Good evening':'Good night';
  const {cards}=homeTodayCards(),done=cards.filter(c=>c.done).length,left=cards.length-done,late=cards.filter(c=>!c.done&&c.s==='Late').length,c=coins(),big=homeTodayBig();
  const date=now.toLocaleDateString('en-SG',{weekday:'long',day:'numeric',month:'long'}),glow=sceneNow()||(h>=5&&h<8?'dawn':h>=8&&h<17?'day':h>=17&&h<19?'dusk':'night');
  const st=late?['late',`${late} late`]:left?['due',`${left} to do today`]:cards.length?['ok','All done today']:['ok','On track'];
  const hero=document.createElement('section');hero.className='ht-hero';hero.dataset.glow=glow;hero.setAttribute('aria-label','Today');
  hero.innerHTML=`<div class="ht-top"><span class="ht-status ${st[0]}"><i aria-hidden="true"></i>${st[1]}</span>
      <div class="ht-top-r">${signedOutVisitor()?'':`<button type="button" class="ht-pill ht-find" data-nd="find" aria-label="Search">${ND_I.find}<span>Search</span><kbd>Ctrl K</kbd></button>${(n=>`<button type="button" class="ht-pill ht-bell" data-a="nt-open" aria-label="Alerts and notifications">${ND_I.bell}${n?`<span class="nt-dot">${n>99?'99+':n}</span>`:''}</button>`)(ndTry(()=>ntUnreadAlertCount())||0)}`}${c?`<button type="button" class="ht-pill" data-a="nav:games"><span class="ht-coin" aria-hidden="true"></span>${c.toLocaleString()}</button>`:''}
      ${sceneBarHTML()}</div></div>
    <div class="ht-mid"><p class="ht-date">${esc(date)}${big?` · ${hi}${name?`, ${esc(name)}`:''}`:''}</p>
      ${big?`<button type="button" class="ht-big" data-a="${big.a}"><span class="ht-num">${big.n.map(([v,u])=>`${esc(String(v))}<small>${esc(u)}</small>`).join(' ')}</span><span class="ht-say">${esc(big.say)}</span></button>`
        :`<h2 class="ht-big ht-hi">${hi}${name?`, ${esc(name)}`:''}</h2><p class="ht-say">One small step at a time. <i>Lock in.</i></p>`}</div>
    <div class="ht-glass"><div class="ht-head"><div class="ht-tabs" role="group" aria-label="Show">${[['today','Today'],['tt','Tests & projects'],['notes','Notes']].map(([k,t])=>`<button type="button" class="${k===HT_TAB?'on':''}" data-ht-tab="${k}" aria-pressed="${k===HT_TAB}">${t}</button>`).join('')}</div>
      <span class="ht-of">${HT_TAB==='today'&&cards.length?`${done} of ${cards.length} done`:''}</span><button type="button" class="ht-add" data-a="nav:note">${ic('plus')}To-do</button></div>
      <div class="ht-cards">${homeTodayCardsHTML(cards)}</div></div>`;
  head.replaceWith(hero);
}
document.addEventListener('click',e=>{
  if(!NEW_DESIGN)return;
  const t=e.target.closest?.('[data-ht-tab]');if(t){HT_TAB=t.dataset.htTab;if(VIEW==='start')startPage();if(!e.detail)app.querySelector(`[data-ht-tab="${HT_TAB}"]`)?.focus();return}
  const k=e.target.closest?.('[data-ht-tick]');if(k){const id=k.dataset.htTick;ntSave(ntLoad().map(n=>String(n.id)===id?{...n,done:!n.done,day:n.day||ntTodayIso()}:n));if(VIEW==='start')startPage();if(!e.detail)app.querySelector(`[data-ht-tick="${CSS.escape(id)}"]`)?.focus()}
});
