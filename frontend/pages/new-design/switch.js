/* ---------- NEW DESIGN: the switch between New and Classic (v1), and the Light / Dark / Glass look ----------
   frontend/pages/whole-page/start.html puts data-design on <html> before anything is drawn. Changing it reloads the page, so Classic never runs any new-design code. */
const DESIGN_KEY='amlq-design',LOOK_KEY='amlq-look',LOOKS=[['system','Same as device'],['light','Light'],['dark','Dark'],['glass','Glass'],['bloom','Bloom']];
/* Colour: [name, colour on light pages, colour on dark pages]. The page, lines and buttons are all mixed from it in look.css. 'own' is the student's pick. */
const SCHEME_KEY='amlq-scheme',SCHEME_OWN='amlq-scheme-own',SCHEMES={mono:['Black & white','#171717','#f1f1ee'],blue:['Blue','#1f55c4','#a9c6ff'],teal:['Teal','#0b6a66','#7fd8cf'],green:['Green','#256b3a','#9ad9a8'],purple:['Purple','#6a3fb5','#d0b8ff'],pink:['Pink','#a5316b','#ffb0d0'],orange:['Orange','#a14410','#ffb98a'],brown:['Brown','#75502f','#e0bd98']};
const ndScheme=()=>{const k=ls.get(SCHEME_KEY,'mono');return k==='own'||Object.hasOwn(SCHEMES,k)?k:'mono'};
const ndOwn=()=>{const c=ls.get(SCHEME_OWN,null)?.c;return /^#[0-9a-f]{6}$/i.test(c||'')?c:'#1f55c4'};
/* any colour, made darker for light pages and lighter for dark pages until words on it are easy to read */
function ndTones(hex){
  const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),lum=c=>{const f=c.map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*f[0]+.7152*f[1]+.0722*f[2]};
  const to=(end,ok)=>{for(let k=0;k<=1;k+=.04){const c=rgb.map(v=>Math.round(v+(end-v)*k));if(ok(lum(c)))return '#'+c.map(v=>v.toString(16).padStart(2,'0')).join('')}return end?'#ffffff':'#000000'};
  return [to(0,l=>1.05/(l+.05)>=5.6),to(255,l=>(l+.05)/.058>=8)];
}
const NEW_DESIGN=document.documentElement.dataset.design==='new';
/* Bloom: a look of New with its own layer (frontend/pages/bloom/): scene, frosted cards, Home greeting. start.html sets data-bloom */
const BLOOM=NEW_DESIGN&&'bloom' in document.documentElement.dataset;
const designNow=()=>NEW_DESIGN?'new':'v1';
/* the two designs as picture tiles: Settings > Look, the sidebar palette button and Classic's settings (Bloom is a Look inside New) */
const DESIGN_TILES=[['new','New'],['v1','Classic']];
const designTile=designNow;
const designArt=k=>`<i class="lk-dart" data-design-art="${k}" aria-hidden="true"><s></s><s></s><s></s></i>`;
function designTilesHTML(){const on=designTile();return `<section class="lk-s"><h3>Design</h3><p class="mut lk-dsay">How the whole app looks. The page reloads.</p><div class="lk-designs" role="group" aria-label="Design">${DESIGN_TILES.map(([k,t])=>`<button type="button" class="lk-design${k===on?' on':''}" data-design-tile="${k}" aria-pressed="${k===on}">${designArt(k)}<b>${t}</b></button>`).join('')}</div></section>`}
function designGo(k){
  if(k===designTile())return;
  ls.set(DESIGN_KEY,k==='v1'?'v1':'new');
  location.reload();
}
const ndLook=()=>{if(BLOOM)return 'bloom';const v=ls.get(LOOK_KEY,'');if(LOOKS.some(([k])=>k===v))return v;const m=ls.get(THEME_MODE,'system');return ['light','dark'].includes(m)?m:'system'};
/* called by applyTheme() when the new design is on */
function ndApplyLook(root){
  const look=ndLook();
  root.dataset.look=look;root.dataset.theme='new';root.dataset.themeMode=look==='glass'||BLOOM&&root.dataset.scene==='night'?'dark':look==='bloom'?'light':look;
  for(const k of ['--co','--coi','--bg','--zone','--line','--ink','--mut','color-scheme'])root.style.removeProperty(k);
  const scheme=ndScheme();
  if(scheme==='mono')delete root.dataset.scheme;else root.dataset.scheme=scheme;
  if(scheme==='own'){const [l,d]=ndTones(ndOwn());root.style.setProperty('--tl',l);root.style.setProperty('--td',d);if(ls.get(SCHEME_OWN,null)?.l!==l)ls.set(SCHEME_OWN,{c:ndOwn(),l,d})}
  else{root.style.removeProperty('--tl');root.style.removeProperty('--td')}
  wallApply(root,look); // wall.js
}
/* Settings, Look in Classic: the way to the new design. The new design has its own page (look-settings.js) */
function designSettingsHTML(){
  return `<section class="zone nd-set"><div class="theme-hd"><h3>Design</h3><div class="theme-seg" role="group" aria-label="Design">${[['new','New'],['v1','Classic (v1)']].map(([k,t])=>`<button type="button" class="chip${k==='v1'?' on':''}" data-design-tile="${k}" aria-pressed="${k==='v1'}">${t}</button>`).join('')}</div></div><p class="mut" style="margin:8px 0 0">Classic keeps the colours below. New is cleaner: one colour for each module. Bloom is a soft planner with a mountain scene.</p></section>`;
}
document.addEventListener('input',e=>{ // the page changes while you drag; it is saved when you let go
  if(e.target.id!=='nd-own')return;
  const root=document.documentElement,[l,d]=ndTones(e.target.value);root.dataset.scheme='own';root.style.setProperty('--tl',l);root.style.setProperty('--td',d);
});
document.addEventListener('change',e=>{
  if(e.target.id!=='nd-own')return;
  const [l,d]=ndTones(e.target.value);ls.set(SCHEME_OWN,{c:e.target.value,l,d});ls.set(SCHEME_KEY,'own');applyTheme();lookRedraw('#nd-own');
});
document.addEventListener('click',e=>{
  const c=e.target.closest?.('[data-nd-scheme]');
  if(c){ls.set(SCHEME_KEY,c.dataset.ndScheme);applyTheme();lookRedraw(`[data-nd-scheme="${c.dataset.ndScheme}"]`);return}
  const dt=e.target.closest?.('[data-design-tile]');if(dt){designGo(dt.dataset.designTile);return}
  const b=e.target.closest?.('[data-design-pick],[data-nd-look-pick]');if(!b)return;
  if(b.dataset.ndLookPick&&(b.dataset.ndLookPick==='bloom')!==BLOOM){ls.set(LOOK_KEY,b.dataset.ndLookPick);location.reload();return} // Bloom adds its own layer, so going in or out of it reloads
  if(b.dataset.ndLookPick){ls.set(LOOK_KEY,b.dataset.ndLookPick);applyTheme();lookRedraw(`[data-nd-look-pick="${b.dataset.ndLookPick}"]`);return}
  if(b.dataset.designPick===designNow())return;
  ls.set(DESIGN_KEY,b.dataset.designPick);location.reload();
});
