/* ---------- Scene: a picture behind every page (Settings > Look > Scene, and the buttons on Home). Off by default ----------
   Two choices: the picture (drawn mountain, anime town, cherry blossom path) and the time of day (Auto, Dawn, Day, Dusk, Night).
   start.html reads amlq-bloom-scene (time, or 'off') and amlq-scene-pic, and sets <html data-scene data-pic> before drawing.
   Night turns dark; the other times are light. Styles: css/new-design/scene.css */
const SCENE_KEY='amlq-bloom-scene',SCENE_PIC_KEY='amlq-scene-pic';
const SCENES=[['auto','Auto'],['dawn','Dawn'],['day','Day'],['dusk','Dusk'],['night','Night']],SCENE_PICS=[['off','Off'],['aurora','Aurora'],['hanabi','Hanabi'],['tide','Sea'],['city','City']];
{const v=ls.get(SCENE_KEY,'off');if(v==='town'||v==='sakura'){ls.set(SCENE_PIC_KEY,v);ls.set(SCENE_KEY,'auto')}} // v622 kept town and sakura as times
const SCENE_ICON={
  dawn:'<path d="M4 18h16M7 14a5 5 0 0 1 10 0M12 4v3M5 9l1.5 1.5M19 9l-1.5 1.5"/>',
  day:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  dusk:'<path d="M4 18h16M7 14a5 5 0 0 1 10 0M12 10V6M10 8l2 2 2-2"/>',
  night:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  off:'<path d="M5 5l14 14M4 12a8 8 0 0 1 13-6.2M20 12a8 8 0 0 1-13 6.2"/>',
  town:'<path d="M3 20h18M5 20v-7l4-3 4 3v7M13 20v-9l3-2 3 2v9M8 15h2M15 13h2"/>',
  sakura:'<circle cx="12" cy="12" r="1.6"/><path d="M12 10.4C10 7 11 4.5 12 4c1 .5 2 3 0 6.4ZM13.5 11.5c3.6-1 5.8.6 6 1.7-.4 1-3 1.9-6-.2ZM13 13.5c2.2 3 1.7 5.7.9 6.4-1.1.1-3-1.9-1.8-5.6ZM11 13.5c-1.2 3.7-3.4 4.6-4.5 4.4-.6-.9.1-3.6 3.8-5ZM10.5 11.5C7.3 9.6 6.8 7 7.3 6c1.1-.2 3.2 1.6 3.4 5.4Z"/>',
  mtn:'<path d="M3 19l6-9 4 5 3-4 5 8Z"/><circle cx="17" cy="6" r="1.6"/>',
  hills:'<path d="M2 18c4-6 7-6 10-2s6-4 10-1v4H2Z"/><circle cx="16" cy="7" r="2"/>',
  sea:'<path d="M3 15c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M3 19c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/><circle cx="12" cy="8" r="3"/>',
  neon:'<path d="M4 21V9h5v12M9 21V4h6v17M15 21v-9h5v9M3 21h18M11.5 7h1M11.5 10h1M6 12h1M17 15h1"/>',
  tide:'<path d="M3 16c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M3 20c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/><path d="M17 4.5a4 4 0 1 0 2.5 6.5 4.5 4.5 0 0 1-2.5-6.5z"/>',
  city:'<path d="M3 21h18M5 21V11h4v10M9 21V5h5v16M14 21v-8h5v8M11 8h1M11 11h1M11 14h1M16 16h1M7 14h0"/><path d="M11.5 5V2.5"/>',
  aurora:'<path d="M3 20h18M4 20l5-6 3 3 3-5 5 8M5 11c2-5 4-7 7-7M9 11c1.5-4 3.5-5.5 6-5.5M13 11c1-3 3-4 5-4"/>',
  hanabi:'<path d="M12 21v-7M12 10V8M12 4V3M8.5 6.5 7.8 5.8M15.5 6.5l.7-.7M7 10H6M18 10h-1M9 13l-.7.7M15 13l.7.7"/><circle cx="12" cy="10" r="1.2"/>',
  peek:'<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  auto:'<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>'};
const sceneIco=k=>`<svg class="svi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SCENE_ICON[k]||''}</svg>`;
const scenePick=()=>{const v=ls.get(SCENE_KEY,'off');return SCENES.some(([k])=>k===v)?v:'off'};
const SCENE_OLD={sea:'tide',neon:'city',town:'city'}; // v766: only moving scenes are left, old picks go to the nearest one
const scenePic=()=>{let v=ls.get(SCENE_PIC_KEY,'aurora');v=SCENE_OLD[v]||v;return SCENE_PICS.some(([k])=>k===v)&&v!=='off'?v:'aurora'};
const scenePicNow=()=>scenePick()==='off'?'off':scenePic();
function sceneAuto(){const h=new Date().getHours();return h>=5&&h<8?'dawn':h>=8&&h<17?'day':h>=17&&h<19?'dusk':'night'}
/* Two separate choices (owner, 30 Dec 2026): Look (Light, Dark, Glass) decides the colour of the boxes on every page (<html data-tone>),
   the time of day decides only the picture (<html data-scene>). Aurora is always a night sky */
function sceneNow(){const v=scenePick();if(v==='off')return '';return 'night'} // every scene left is a night scene
function sceneApply(){const r=document.documentElement,s=sceneNow();if(s){r.dataset.scene=s;r.dataset.pic=scenePic()}else{delete r.dataset.scene;delete r.dataset.pic}applyTheme();auroraLoad()}
/* the Aurora picture moves, so it is drawn by frontend/js/aurora-scene.js, loaded only when picked */
function auroraLoad(){const r=document.documentElement;if(!r.dataset.scene||window.auroraScene||document.getElementById('aurora-js'))return;const s=document.createElement('script');s.id='aurora-js';s.src='./frontend/js/aurora-scene.js?v=8';s.defer=true;document.head.appendChild(s)}
if(NEW_DESIGN)auroraLoad();
/* the small switch on Home: pictures only; the time of day follows the clock (owner, 30 Dec 2026). Settings > Look still lets you fix a time */
function sceneBarHTML(){
  const p=scenePicNow(),t=scenePick(),b=(attr,k,label,on)=>`<button type="button" class="${on?'on':''}" ${attr}="${k}" aria-pressed="${on}" title="${label}" aria-label="${label}">${sceneIco(k==='auto'||attr==='data-scene-pick'?k:k)}</button>`;
  return `<span class="ht-sc" role="group" aria-label="Scene">${SCENE_PICS.map(([k,n])=>b('data-scene-pic',k,k==='off'?'No scene':n,k===p).replace('</button>',`<em>${k==='off'?'None':n}</em></button>`)).join('')}</span>${p==='off'?'':`<button type="button" class="ht-peek" data-scene-peek title="Show only the scene" aria-label="Show only the scene">${sceneIco('peek')}</button>`}`;
}
function sceneHTML(){
  const p=scenePicNow(),t=scenePick();
  return `<section class="lk-s"><h3>Scene</h3><p class="mut" style="margin:-4px 0 10px">A picture behind every page. Each one moves. Light, Dark and Glass above set the colour of the boxes.</p>
    <div class="sc-tiles" role="group" aria-label="Picture">${SCENE_PICS.map(([k,n])=>`<button type="button" class="sc-tile${k===p?' on':''}" data-scene-pic="${k}" aria-pressed="${k===p}"><i data-scene-art="${k}"${SCENE_DRAWN.includes(k)?` style="background:${sceneArt(k)} center bottom/cover"`:''}></i><b>${sceneIco(k)}${n}</b></button>`).join('')}</div>
    ${p==='off'?'':`<h4 class="sc-sub">Time of day</h4><p class="mut sc-note">Auto follows the clock. Pick one to try it.</p><div class="sc-times" role="group" aria-label="Time of day">${[['auto','Auto'],['morning','Morning'],['afternoon','Afternoon'],['evening','Evening'],['night','Night']].map(([k,n])=>{const on=(localStorage.getItem('rq-scene-time')||'auto')===k;return `<button type="button" class="sc-time${on?' on':''}" data-scene-time="${k}" aria-pressed="${on}"><i data-t="${k}" aria-hidden="true"></i>${n}</button>`}).join('')}</div>`}
    ${true?'':`<h4 class="sc-sub">Time of day</h4><div class="sc-tiles" role="group" aria-label="Time of day">${SCENES.map(([k,n])=>`<button type="button" class="sc-tile${k===t?' on':''}" data-scene-pick="${k}" aria-pressed="${k===t}"><i data-scene-art="${k==='auto'?sceneAuto():k}" data-pic="${p}"${SCENE_DRAWN.includes(p)?` style="--bl-mtn:${sceneArt(p)}"`:''}></i><b>${sceneIco(k)}${n}</b></button>`).join('')}</div>`}</section>`;
}
function sceneRedraw(sel){if(VIEW==='start'){startPage();app.querySelector(sel)?.focus({preventScroll:true})}else lookRedraw(sel)}
document.addEventListener('click',e=>{
  if(!NEW_DESIGN)return;
  const tm=e.target.closest?.('[data-scene-time]');if(tm){const k=tm.dataset.sceneTime;if(k==='auto')localStorage.removeItem('rq-scene-time');else localStorage.setItem('rq-scene-time',k);sceneRedraw(`[data-scene-time="${k}"]`);if(e.detail)document.activeElement?.blur();return}
  const s=e.target.closest?.('[data-scene-pick]');if(s){ls.set(SCENE_KEY,s.dataset.scenePick);sceneApply();sceneRedraw(`[data-scene-pick="${s.dataset.scenePick}"]`);if(e.detail)document.activeElement?.blur();return}
  const p=e.target.closest?.('[data-scene-pic]');if(p){const k=p.dataset.scenePic;if(k==='off')ls.set(SCENE_KEY,'off');else{ls.set(SCENE_PIC_KEY,k);if(scenePick()==='off'||p.closest('.ht-sc'))ls.set(SCENE_KEY,'auto')}sceneApply();sceneRedraw(`[data-scene-pic="${k}"]`);if(e.detail)document.activeElement?.blur();return}
  if(e.target.closest?.('[data-nd-look-pick]')&&scenePick()!=='off')setTimeout(sceneApply,0); // the scene follows the new Look
},true);
if(NEW_DESIGN)setInterval(()=>{if(scenePick()==='auto'&&document.documentElement.dataset.scene!==sceneNow())sceneApply()},60000);

/* Phones: the Home scene switch is a strip you swipe, or drag with a mouse. The scene nearest the middle grows; letting go snaps to it and picks it */
function sceneStrip(st){
  if(st.dataset.strip)return;st.dataset.strip='1';
  const btns=[...st.querySelectorAll('button')],mid=()=>st.scrollLeft+st.clientWidth/2;
  const near=()=>btns.reduce((a,b)=>Math.abs(b.offsetLeft+b.offsetWidth/2-mid())<Math.abs(a.offsetLeft+a.offsetWidth/2-mid())?b:a);
  const look=()=>{for(const b of btns){const d=Math.abs(b.offsetLeft+b.offsetWidth/2-mid());b.style.setProperty('--s',(1.15-Math.min(1,d/130)*.4).toFixed(3));b.style.setProperty('--o',(1-Math.min(1,d/150)*.55).toFixed(3))}};
  const on=st.querySelector('button.on')||btns[0];st.scrollLeft=on.offsetLeft+on.offsetWidth/2-st.clientWidth/2;look();
  let raf=0,settle=0,down=null,moved=false;
  const pick=()=>{if(down)return;const b=near();if(!b.classList.contains('on'))b.click()};
  st.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;look()});clearTimeout(settle);settle=setTimeout(pick,220)},{passive:true});
  st.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;down={x:e.clientX,l:st.scrollLeft};moved=false;st.classList.add('drag');st.setPointerCapture(e.pointerId)});
  st.addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-down.x;if(Math.abs(dx)>4)moved=true;st.scrollLeft=down.l-dx});
  const up=()=>{if(!down)return;down=null;st.classList.remove('drag');const b=near();st.scrollTo({left:b.offsetLeft+b.offsetWidth/2-st.clientWidth/2,behavior:'smooth'});clearTimeout(settle);settle=setTimeout(pick,320)};
  st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
  st.addEventListener('click',e=>{if(moved){e.stopPropagation();e.preventDefault();moved=false}},true);
}
if(NEW_DESIGN&&typeof app!=='undefined')new MutationObserver(()=>{if(innerWidth>600)return;const st=app.querySelector('.ht-sc:not([data-strip])');if(st)sceneStrip(st)}).observe(app,{childList:true,subtree:true});

/* Show only the scene (owner, 30 Dec 2026): everything on the page fades away; a tap, click or any key brings it back */
function scenePeek(on){
  const r=document.documentElement;if(on===r.classList.contains('scene-only'))return;
  r.classList.toggle('scene-only',on);r.classList.add('scene-back');clearTimeout(scenePeek.t);scenePeek.t=setTimeout(()=>r.classList.remove('scene-back'),600);
  if(on){const h=document.createElement('div');h.className='scene-peek-hint';h.textContent=matchMedia('(hover:hover)').matches?'Click anywhere to come back':'Tap anywhere to come back';document.documentElement.append(h);setTimeout(()=>h.remove(),2600)}
}
document.addEventListener('click',e=>{if(e.target.closest?.('[data-scene-peek]')){e.preventDefault();e.stopPropagation();scenePeek(true)}},true);
for(const ev of ['pointerdown','keydown'])addEventListener(ev,e=>{if(!document.documentElement.classList.contains('scene-only')||e.target.closest?.('[data-scene-peek]'))return;e.preventDefault();e.stopPropagation();setTimeout(()=>scenePeek(false),0);if(ev==='pointerdown')addEventListener('click',x=>{x.preventDefault();x.stopPropagation()},{capture:true,once:true})},true);
