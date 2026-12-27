/* ---------- Scene: a mountain picture behind every page (Settings > Look > Scene). Off by default ----------
   start.html reads amlq-bloom-scene and sets <html data-scene> before drawing. Auto follows the time of day. Styles: css/new-design/scene.css */
const SCENE_KEY='amlq-bloom-scene',SCENES=[['off','Off'],['auto','Auto'],['dawn','Dawn'],['day','Day'],['dusk','Dusk'],['night','Night'],['town','Town'],['sakura','Sakura']];
const SCENE_ICON={
  dawn:'<path d="M4 18h16M7 14a5 5 0 0 1 10 0M12 4v3M5 9l1.5 1.5M19 9l-1.5 1.5"/>',
  day:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  dusk:'<path d="M4 18h16M7 14a5 5 0 0 1 10 0M12 10V6M10 8l2 2 2-2"/>',
  night:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  off:'<path d="M5 5l14 14M4 12a8 8 0 0 1 13-6.2M20 12a8 8 0 0 1-13 6.2"/>',
  town:'<path d="M3 20h18M5 20v-7l4-3 4 3v7M13 20v-9l3-2 3 2v9M8 15h2M15 13h2"/>',
  sakura:'<circle cx="12" cy="12" r="1.6"/><path d="M12 10.4C10 7 11 4.5 12 4c1 .5 2 3 0 6.4ZM13.5 11.5c3.6-1 5.8.6 6 1.7-.4 1-3 1.9-6-.2ZM13 13.5c2.2 3 1.7 5.7.9 6.4-1.1.1-3-1.9-1.8-5.6ZM11 13.5c-1.2 3.7-3.4 4.6-4.5 4.4-.6-.9.1-3.6 3.8-5ZM10.5 11.5C7.3 9.6 6.8 7 7.3 6c1.1-.2 3.2 1.6 3.4 5.4Z"/>',
  auto:'<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>'};
const sceneIco=k=>`<svg class="svi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SCENE_ICON[k]||''}</svg>`;
const scenePick=()=>{const v=ls.get(SCENE_KEY,'off');return SCENES.some(([k])=>k===v)?v:'off'};
function sceneAuto(){const h=new Date().getHours();return h>=5&&h<8?'dawn':h>=8&&h<17?'day':h>=17&&h<19?'dusk':'night'}
function sceneNow(){const v=scenePick();return v==='off'?'':v==='auto'?sceneAuto():v}
function sceneApply(){const r=document.documentElement,s=sceneNow();if(s)r.dataset.scene=s;else delete r.dataset.scene;applyTheme()}
function sceneHTML(){
  const on=scenePick();
  return `<section class="lk-s"><h3>Scene</h3><p class="mut" style="margin:-4px 0 10px">A picture behind every page: a drawn mountain by time of day, or an anime town or cherry blossom path. Auto follows the time of day. A scene picks light or dark by itself.</p><div class="sc-tiles" role="group" aria-label="Scene">${SCENES.map(([k,t])=>`<button type="button" class="sc-tile${k===on?' on':''}" data-scene-pick="${k}" aria-pressed="${k===on}"><i data-scene-art="${k==='auto'?sceneAuto():k}"></i><b>${sceneIco(k)}${t}</b></button>`).join('')}</div></section>`;
}
document.addEventListener('click',e=>{
  if(!NEW_DESIGN)return;
  const s=e.target.closest?.('[data-scene-pick]');if(s){ls.set(SCENE_KEY,s.dataset.scenePick);sceneApply();if(VIEW==='start'){startPage();if(!e.detail)app.querySelector(`[data-scene-pick="${s.dataset.scenePick}"]`)?.focus()}else lookRedraw(`[data-scene-pick="${s.dataset.scenePick}"]`);return}
  if(e.target.closest?.('[data-nd-look-pick]')&&scenePick()!=='off'){ls.set(SCENE_KEY,'off');sceneApply()} // picking a Look turns the scene off
},true);
if(NEW_DESIGN)setInterval(()=>{if(scenePick()==='auto'&&document.documentElement.dataset.scene!==sceneAuto())sceneApply()},60000);
