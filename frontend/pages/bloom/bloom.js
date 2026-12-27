/* ---------- BLOOM: the third design (Settings → Look → Design). A soft planner: mountain scene, serif greeting, today's cards ----------
   Bloom runs on top of the New design (NEW_DESIGN is true too), so every page keeps working. start.html puts data-bloom and data-scene on <html>.
   This file only adds: the scene (dawn, day, dusk, night), Home's top part, and the date over page titles. New and Classic never run it. */
if(BLOOM&&!ls.get(DESIGN_KEY,''))ls.set(DESIGN_KEY,'bloom'); // people who used the old Bloom look keep Bloom
if(!BLOOM&&ls.get(LOOK_KEY,'')==='bloom')ls.set(LOOK_KEY,'light');
const BLOOM_SCENE_KEY='amlq-bloom-scene',BLOOM_SCENES=[['auto','Auto'],['dawn','Dawn'],['day','Day'],['dusk','Dusk'],['night','Night']];
const BLOOM_SCENE_ICON={
  dawn:'<path d="M4 18h16M7 14a5 5 0 0 1 10 0M12 4v3M5 9l1.5 1.5M19 9l-1.5 1.5"/>',
  day:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  dusk:'<path d="M4 18h16M7 14a5 5 0 0 1 10 0M12 10V6M10 8l2 2 2-2"/>',
  night:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  auto:'<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>'};
const bloomIco=k=>`<svg class="bl-i" viewBox="0 0 24 24" aria-hidden="true">${BLOOM_SCENE_ICON[k]||''}</svg>`;
const bloomPick=()=>{const v=ls.get(BLOOM_SCENE_KEY,'auto');return BLOOM_SCENES.some(([k])=>k===v)?v:'auto'};
function bloomAutoScene(){const h=new Date().getHours();return h>=5&&h<8?'dawn':h>=8&&h<17?'day':h>=17&&h<19?'dusk':'night'}
function bloomScene(){const v=bloomPick();return v==='auto'?bloomAutoScene():v}
function bloomSetScene(v){
  ls.set(BLOOM_SCENE_KEY,v);const root=document.documentElement;root.dataset.scene=bloomScene();applyTheme();
  if(VIEW==='start')startPage();else lookRedraw(`[data-bloom-scene="${v}"]`);
}
/* Settings → Look in Bloom: the scene takes the place of the Looks */
/* Settings > Look in Bloom: the three designs as picture tiles at the top, the same style as Scene (owner asked, 28 Dec 2026) */
function bloomDesignHTML(){
  const on=designNow();
  return `<section class="lk-s"><h3>Design</h3><p class="mut" style="margin:-4px 0 10px">How the whole app looks. The page reloads.</p><div class="bl-scenes" role="group" aria-label="Design">${[['new','New'],['v1','Classic'],['bloom','Bloom']].map(([k,t])=>`<button type="button" class="bl-scene-tile${k===on?' on':''}" data-design-pick="${k}" aria-pressed="${k===on}"><i data-design-art="${k}"><s></s><s></s><s></s></i><b>${t}</b></button>`).join('')}</div></section>`;
}
function bloomSceneHTML(){
  const on=bloomPick();
  return `<section class="lk-s"><h3>Scene</h3><p class="mut" style="margin:-4px 0 10px">The mountain picture behind every page. Auto follows the time of day.</p><div class="bl-scenes" role="group" aria-label="Scene">${BLOOM_SCENES.map(([k,t])=>`<button type="button" class="bl-scene-tile${k===on?' on':''}" data-bloom-scene="${k}" aria-pressed="${k===on}"><i data-scene-art="${k==='auto'?bloomAutoScene():k}"></i><b>${bloomIco(k)}${t}</b></button>`).join('')}</div></section>`;
}

/* Home: date, greeting, coins and the next test, the scene buttons, and today's cards */
let BLOOM_TAB='all';
function bloomToday(){
  const t=window.aiBridge?.today?.()||{},now=new Date(),min=now.getHours()*60+now.getMinutes(),day=ndTry(()=>ntTodayIso())||'';
  const cards=[];
  for(const c of t.classes||[])cards.push({kind:'class',t:c.name,s:[c.time,c.room].filter(Boolean).join(' · '),done:c.e!=null&&c.e<=min,a:'nav:timetable'});
  const notes=ndTry(()=>ntLoad())||[];
  for(const n of notes)if(n&&(!n.done&&(!n.day||n.day<=day)||n.done&&n.day===day))cards.push({kind:'note',id:n.id,t:String(n.text||'To do').split('\n')[0].slice(0,60),s:n.time?`at ${n.time}`:n.day&&n.day<day?'Late':'Today',done:!!n.done,a:'nav:note'});
  if(t.daily?.total)cards.push({kind:'quiz',t:'Daily quiz',s:`${t.daily.total-t.daily.remaining} of ${t.daily.total} questions`,done:!t.daily.remaining,a:'nav:home'});
  return {cards:cards.slice(0,12),next:(t.next||[])[0]};
}
function bloomCardsHTML(cards){
  const show=cards.filter(c=>BLOOM_TAB==='all'||(BLOOM_TAB==='done')===c.done);
  if(!show.length)return `<p class="bl-empty">${BLOOM_TAB==='done'?'Nothing ticked off yet.':BLOOM_TAB==='todo'&&cards.length?'All done. Nice one.':'Nothing planned today. Add a to-do in Notes, or a class in Timetable.'}</p>`;
  const icon={class:'calendar',note:'check',quiz:'book'};
  return show.map((c,i)=>`<div class="bl-habit${c.done?' done':''}" style="--hue:${['#f6b2a8','#f6d77a','#a8dcb0','#a9cdf2','#cdb8f0'][cards.indexOf(c)%5]}">
    <button type="button" class="bl-h-open" data-a="${c.a}"><span class="bl-h-ic">${ic(icon[c.kind])}</span><b>${esc(c.t)}</b><small>${esc(c.s)}</small></button>
    ${c.kind==='note'?`<button type="button" class="bl-tick" data-bloom-tick="${esc(String(c.id))}" aria-pressed="${c.done}" aria-label="${c.done?'Not done':'Mark done'}: ${esc(c.t)}">${c.done?'✓':''}</button>`:`<span class="bl-tick still" aria-hidden="true">${c.done?'✓':''}</span>`}</div>`).join('');
}
function bloomHome(name){
  const head=app.querySelector('.dashboard-head');if(!head)return;
  const now=new Date(),h=now.getHours(),hi=h<5?'Good night':h<12?'Good morning':h<17?'Good afternoon':h<21?'Good evening':'Good night';
  const {cards,next}=bloomToday(),done=cards.filter(c=>c.done).length,pct=cards.length?done/cards.length:0,scene=bloomPick(),c=coins();
  const date=now.toLocaleDateString('en-SG',{weekday:'long',day:'numeric',month:'long'})+'  |  '+now.toLocaleTimeString('en-SG',{hour:'2-digit',minute:'2-digit',hour12:false});
  const hero=document.createElement('section');hero.className='bl-hero';hero.setAttribute('aria-label','Today');
  hero.innerHTML=`<div class="bl-hero-l"><p class="bl-date">${esc(date)}</p><h2>${hi}${name?`,<br>${esc(name)}`:''}</h2><p class="bl-word">One small step at a time. <i>Lock in.</i></p></div>
    <div class="bl-hero-r"><div class="bl-pills">${next?`<button type="button" class="bl-pill" data-a="nav:overview">${ic('calendar')}${esc(next.title.slice(0,24))} · ${next.days?`${next.days} day${next.days>1?'s':''}`:'today'}</button>`:''}${c?`<button type="button" class="bl-pill" data-a="nav:games"><span class="bl-coin" aria-hidden="true"></span>${c.toLocaleString()} coins</button>`:''}</div>
    <div class="bl-bar"><span class="bl-ring" style="--p:${pct}" aria-hidden="true"><b>${done}</b></span><span class="bl-of">${done} of ${cards.length} done</span>
      <span class="bl-sc" role="group" aria-label="Scene">${BLOOM_SCENES.map(([k,t])=>`<button type="button" class="${k===scene?'on':''}" data-bloom-scene="${k}" aria-pressed="${k===scene}" title="${t}" aria-label="${t} scene">${bloomIco(k)}</button>`).join('')}</span></div></div>`;
  const today=document.createElement('section');today.className='bl-today';today.setAttribute('aria-label',"Today's plan");
  today.innerHTML=`<div class="bl-t-head"><h3>Today</h3><div class="bl-tabs" role="group" aria-label="Show">${[['all','All'],['todo','To do'],['done','Done']].map(([k,t])=>`<button type="button" class="${k===BLOOM_TAB?'on':''}" data-bloom-tab="${k}" aria-pressed="${k===BLOOM_TAB}">${t}</button>`).join('')}</div><span class="bl-t-say">${cards.length?`${done} of ${cards.length} done`:''}</span><button type="button" class="chip" data-a="nav:note">${ic('plus')}To-do</button></div><div class="bl-habits">${bloomCardsHTML(cards)}</div>`;
  head.replaceWith(hero);hero.after(today);
  const pick=app.querySelector('.ar-pick');if(pick&&!pick.previousElementSibling?.matches?.('.bl-sec'))pick.insertAdjacentHTML('beforebegin','<h3 class="bl-sec">Your parts</h3>');
}
document.addEventListener('click',e=>{
  if(!BLOOM)return;
  const s=e.target.closest?.('[data-bloom-scene]');if(s){bloomSetScene(s.dataset.bloomScene);return}
  const t=e.target.closest?.('[data-bloom-tab]');if(t){BLOOM_TAB=t.dataset.bloomTab;if(VIEW==='start')startPage();app.querySelector(`[data-bloom-tab="${BLOOM_TAB}"]`)?.focus();return}
  const k=e.target.closest?.('[data-bloom-tick]');if(k){const id=k.dataset.bloomTick;ntSave(ntLoad().map(n=>String(n.id)===id?{...n,done:!n.done,day:n.day||ntTodayIso()}:n));if(VIEW==='start')startPage();app.querySelector(`[data-bloom-tick="${CSS.escape(id)}"]`)?.focus()}
});

/* The date in small capitals over every page title; Auto moves the scene on as the day goes */
if(BLOOM){
  const root=document.documentElement,stamp=()=>root.style.setProperty('--bl-date',JSON.stringify(new Date().toLocaleDateString('en-SG',{weekday:'long',day:'numeric',month:'long'}).toUpperCase()));
  stamp();setInterval(()=>{stamp();if(bloomPick()==='auto'&&root.dataset.scene!==bloomAutoScene()){root.dataset.scene=bloomAutoScene();applyTheme()}},60000);

}
