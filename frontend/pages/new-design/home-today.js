/* ---------- Home: greeting, "done" ring and today's cards (owner liked these from the old Bloom try, 28 Dec 2026) ----------
   startPage() (areas.js) calls homeToday(name). Cards come from today's classes (Timetable), to-dos in Notes due today or late, and the daily quiz.
   Tick a to-do card to mark it done; tap a card to open its page. Styles: frontend/css/new-design/home-today.css */
if(ls.get(DESIGN_KEY,'')==='bloom')ls.set(DESIGN_KEY,'new');if(ls.get(LOOK_KEY,'')==='bloom')ls.set(LOOK_KEY,'system'); // Bloom was removed
let HT_TAB='all';
function homeTodayCards(){
  const t=window.aiBridge?.today?.()||{},now=new Date(),min=now.getHours()*60+now.getMinutes(),day=ndTry(()=>ntTodayIso())||'';
  const cards=[];
  for(const c of t.classes||[])cards.push({kind:'class',t:c.name,s:[c.time,c.room].filter(Boolean).join(' · '),done:c.e!=null&&c.e<=min,a:'nav:timetable'});
  for(const n of ndTry(()=>ntLoad())||[])if(n&&(!n.done&&(!n.day||n.day<=day)||n.done&&n.day===day))cards.push({kind:'note',id:n.id,t:String(n.text||'To do').split('\n')[0].slice(0,60),s:n.time?`at ${n.time}`:n.day&&n.day<day?'Late':'Today',done:!!n.done,a:'nav:note'});
  if(t.daily?.total)cards.push({kind:'quiz',t:'Daily quiz',s:`${t.daily.total-t.daily.remaining} of ${t.daily.total} questions`,done:!t.daily.remaining,a:'nav:home'});
  return {cards:cards.slice(0,12),next:(t.next||[])[0]};
}
function homeTodayCardsHTML(cards){
  const show=cards.filter(c=>HT_TAB==='all'||(HT_TAB==='done')===c.done);
  if(!show.length)return `<p class="ht-empty">${HT_TAB==='done'?'Nothing ticked off yet.':HT_TAB==='todo'&&cards.length?'All done. Nice one.':'Nothing planned today. Add a to-do in Notes, or a class in Timetable.'}</p>`;
  const icon={class:'calendar',note:'check',quiz:'book'};
  return show.map(c=>`<div class="ht-card${c.done?' done':''}" style="--hue:${['#f6b2a8','#f6d77a','#a8dcb0','#a9cdf2','#cdb8f0'][cards.indexOf(c)%5]}">
    <button type="button" class="ht-open" data-a="${c.a}"><span class="ht-ic">${ic(icon[c.kind])}</span><b>${esc(c.t)}</b><small>${esc(c.s)}</small></button>
    ${c.kind==='note'?`<button type="button" class="ht-tick" data-ht-tick="${esc(String(c.id))}" aria-pressed="${c.done}" aria-label="${c.done?'Not done':'Mark done'}: ${esc(c.t)}">${c.done?'✓':''}</button>`:`<span class="ht-tick still" aria-hidden="true">${c.done?'✓':''}</span>`}</div>`).join('');
}
function homeToday(name){
  const head=app.querySelector('.dashboard-head');if(!head)return;
  const now=new Date(),h=now.getHours(),hi=h<5?'Good night':h<12?'Good morning':h<17?'Good afternoon':h<21?'Good evening':'Good night';
  const {cards,next}=homeTodayCards(),done=cards.filter(c=>c.done).length,pct=cards.length?done/cards.length:0,c=coins();
  const date=now.toLocaleDateString('en-SG',{weekday:'long',day:'numeric',month:'long'})+'  |  '+now.toLocaleTimeString('en-SG',{hour:'2-digit',minute:'2-digit',hour12:false}),sc=scenePick();
  const hero=document.createElement('section');hero.className='ht-hero';hero.setAttribute('aria-label','Today');
  hero.innerHTML=`<div class="ht-hero-l"><p class="ht-date">${esc(date)}</p><h2>${hi}${name?`,<br>${esc(name)}`:''}</h2><p class="ht-word">One small step at a time. <i>Lock in.</i></p></div>
    <div class="ht-hero-r"><div class="ht-pills">${next?`<button type="button" class="ht-pill" data-a="nav:overview">${ic('calendar')}${esc(next.title.slice(0,24))} · ${next.days?`${next.days} day${next.days>1?'s':''}`:'today'}</button>`:''}${c?`<button type="button" class="ht-pill" data-a="nav:games"><span class="ht-coin" aria-hidden="true"></span>${c.toLocaleString()} coins</button>`:''}</div>
    <div class="ht-bar"><span class="ht-ring" style="--p:${pct}" aria-hidden="true"><b>${done}</b></span><span class="ht-of">${done} of ${cards.length} done</span>
      <span class="ht-sc" role="group" aria-label="Scene">${SCENES.map(([k,t])=>`<button type="button" class="${k===sc?'on':''}" data-scene-pick="${k}" aria-pressed="${k===sc}" title="${k==='off'?'No scene':t+' scene'}" aria-label="${k==='off'?'No scene':t+' scene'}">${sceneIco(k)}</button>`).join('')}</span></div></div>`;
  const today=document.createElement('section');today.className='ht-today';today.setAttribute('aria-label',"Today's plan");
  today.innerHTML=`<div class="ht-head"><h3>Today</h3><div class="ht-tabs" role="group" aria-label="Show">${[['all','All'],['todo','To do'],['done','Done']].map(([k,t])=>`<button type="button" class="${k===HT_TAB?'on':''}" data-ht-tab="${k}" aria-pressed="${k===HT_TAB}">${t}</button>`).join('')}</div><span class="ht-say">${cards.length?`${done} of ${cards.length} done`:''}</span><button type="button" class="chip ht-add" data-a="nav:note">${ic('plus')}To-do</button></div><div class="ht-cards">${homeTodayCardsHTML(cards)}</div>`;
  head.replaceWith(hero);hero.after(today);
}
document.addEventListener('click',e=>{
  if(!NEW_DESIGN)return;
  const t=e.target.closest?.('[data-ht-tab]');if(t){HT_TAB=t.dataset.htTab;if(VIEW==='start')startPage();app.querySelector(`[data-ht-tab="${HT_TAB}"]`)?.focus();return}
  const k=e.target.closest?.('[data-ht-tick]');if(k){const id=k.dataset.htTick;ntSave(ntLoad().map(n=>String(n.id)===id?{...n,done:!n.done,day:n.day||ntTodayIso()}:n));if(VIEW==='start')startPage();app.querySelector(`[data-ht-tick="${CSS.escape(id)}"]`)?.focus()}
});
