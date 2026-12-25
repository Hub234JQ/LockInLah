/* ---------- NEW DESIGN: the switch between New and Classic (v1), and the Light / Dark / Glass look ----------
   frontend/pages/whole-page/start.html puts data-design on <html> before anything is drawn. Changing it reloads the page, so Classic never runs any new-design code. */
const DESIGN_KEY='amlq-design',LOOK_KEY='amlq-look',LOOKS=[['system','Same as device'],['light','Light'],['dark','Dark'],['glass','Glass']];
const NEW_DESIGN=document.documentElement.dataset.design==='new';
const ndLook=()=>{const v=ls.get(LOOK_KEY,'');if(LOOKS.some(([k])=>k===v))return v;const m=ls.get(THEME_MODE,'system');return ['light','dark'].includes(m)?m:'system'};
/* the evening picture behind Glass: flats, a train and trees, drawn here so nothing is downloaded */
function ndWall(){
  let s='<filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="20"/></filter><g filter="url(#b)"><rect width="1200" height="800" fill="#e98f5e"/><rect width="1200" height="250" fill="#5d6f93"/><rect y="250" width="1200" height="120" fill="#b97f7d"/><circle cx="860" cy="420" r="80" fill="#ffd9a0"/>',x=0,k=0;
  const H=[260,330,210,370,290,240,350,280],C=['#8d4f49','#7c4450','#955a4a','#6e3f4c'];
  while(x<1200){const h=H[k%8],w=120+k%3*30;s+=`<rect x="${x}" y="${680-h}" width="${w}" height="${h}" fill="${C[k%4]}"/>`;for(let r=0;r<h/34-1;r++)for(let c=0;c<w/26-1;c++)s+=`<rect x="${x+12+c*26}" y="${696-h+r*34}" width="13" height="15" fill="${(r*7+c*5+k*3)%4?'#5a3340':'#ffd58a'}"/>`;x+=w+14;k++}
  s+='<rect y="610" width="1200" height="16" fill="#3f2f38"/><rect x="180" y="574" width="470" height="36" rx="7" fill="#e8e4de"/><rect x="180" y="596" width="470" height="6" fill="#c9302c"/>';
  for(let c=0;c<14;c++)s+=`<circle cx="${c*95}" cy="${735+c%3*14}" r="82" fill="${c%2?'#2f4a3c':'#263d33'}"/>`;
  return `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">'+s+'</g><rect width="1200" height="800" fill="#1a1214" opacity=".5"/></svg>')}")`;
}
/* called by applyTheme() when the new design is on */
function ndApplyLook(root){
  const look=ndLook();
  root.dataset.look=look;root.dataset.theme='new';root.dataset.themeMode=look==='glass'?'dark':look;
  for(const k of ['--co','--coi','--bg','--zone','--line','--ink','--mut','color-scheme'])root.style.removeProperty(k);
  if(look==='glass')root.style.setProperty('--wall',ndWall());else root.style.removeProperty('--wall');
}
/* Settings, Look: the first thing on the page in both designs */
function designSettingsHTML(){
  const seg=(name,list,on)=>`<div class="theme-seg" role="group" aria-label="${name}">${list.map(([k,t])=>`<button type="button" class="chip${k===on?' on':''}" data-${name==='Design'?'design':'nd-look'}-pick="${k}" aria-pressed="${k===on}">${t}</button>`).join('')}</div>`;
  return `<section class="zone nd-set"><div class="theme-hd"><h3>Design</h3>${seg('Design',[['new','New'],['v1','Classic (v1)']],NEW_DESIGN?'new':'v1')}</div>
    ${NEW_DESIGN?`<div class="theme-hd" style="margin-top:14px"><h3>Look</h3>${seg('Look',LOOKS,ndLook())}</div>`:'<p class="mut" style="margin:8px 0 0">Classic keeps the colours below. New is cleaner: one colour for each module.</p>'}</section>`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-design-pick],[data-nd-look-pick]');if(!b)return;
  if(b.dataset.ndLookPick){ls.set(LOOK_KEY,b.dataset.ndLookPick);applyTheme();settings();app.querySelector(`[data-nd-look-pick="${b.dataset.ndLookPick}"]`)?.focus({preventScroll:true});return}
  if((b.dataset.designPick==='new')===NEW_DESIGN)return;
  ls.set(DESIGN_KEY,b.dataset.designPick);location.reload();
});
