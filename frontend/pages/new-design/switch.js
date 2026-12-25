/* ---------- NEW DESIGN: the switch between New and Classic (v1), and the Light / Dark / Glass look ----------
   frontend/pages/whole-page/start.html puts data-design on <html> before anything is drawn. Changing it reloads the page, so Classic never runs any new-design code. */
const DESIGN_KEY='amlq-design',LOOK_KEY='amlq-look',LOOKS=[['system','Same as device'],['light','Light'],['dark','Dark'],['glass','Glass']];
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
  const scheme=ndScheme();
  if(scheme==='mono')delete root.dataset.scheme;else root.dataset.scheme=scheme;
  if(scheme==='own'){const [l,d]=ndTones(ndOwn());root.style.setProperty('--tl',l);root.style.setProperty('--td',d);if(ls.get(SCHEME_OWN,null)?.l!==l)ls.set(SCHEME_OWN,{c:ndOwn(),l,d})}
  else{root.style.removeProperty('--tl');root.style.removeProperty('--td')}
  if(look==='glass')root.style.setProperty('--wall',ndWall());else root.style.removeProperty('--wall');
}
function schemeHTML(){
  const on=ndScheme(),dot=(l,d)=>`<span class="nd-dot" style="--a:${l};--b:${d}" aria-hidden="true"></span>`,own=ndTones(ndOwn());
  return `<div class="theme-hd nd-scheme-hd"><h3>Colour</h3><div class="nd-schemes" role="group" aria-label="Colour">${Object.entries(SCHEMES).map(([k,[t,l,d]])=>`<button type="button" class="nd-scheme${k===on?' on':''}" data-nd-scheme="${k}" aria-pressed="${k===on}">${dot(l,d)}<span>${t}</span></button>`).join('')}<label class="nd-scheme${on==='own'?' on':''}">${dot(...own)}<span>My own</span><input type="color" id="nd-own" value="${ndOwn()}" aria-label="Pick my own colour"></label></div></div>`;
}
/* Settings, Look: the first thing on the page in both designs */
function designSettingsHTML(){
  const seg=(name,list,on)=>`<div class="theme-seg" role="group" aria-label="${name}">${list.map(([k,t])=>`<button type="button" class="chip${k===on?' on':''}" data-${name==='Design'?'design':'nd-look'}-pick="${k}" aria-pressed="${k===on}">${t}</button>`).join('')}</div>`;
  return `<section class="zone nd-set"><div class="theme-hd"><h3>Design</h3>${seg('Design',[['new','New'],['v1','Classic (v1)']],NEW_DESIGN?'new':'v1')}</div>
    ${NEW_DESIGN?`<div class="theme-hd" style="margin-top:14px"><h3>Look</h3>${seg('Look',LOOKS,ndLook())}</div>${schemeHTML()}`:'<p class="mut" style="margin:8px 0 0">Classic keeps the colours below. New is cleaner: one colour for each module.</p>'}</section>`;
}
document.addEventListener('input',e=>{ // the page changes while you drag; it is saved when you let go
  if(e.target.id!=='nd-own')return;
  const root=document.documentElement,[l,d]=ndTones(e.target.value);root.dataset.scheme='own';root.style.setProperty('--tl',l);root.style.setProperty('--td',d);
});
document.addEventListener('change',e=>{
  if(e.target.id!=='nd-own')return;
  const [l,d]=ndTones(e.target.value);ls.set(SCHEME_OWN,{c:e.target.value,l,d});ls.set(SCHEME_KEY,'own');applyTheme();settings();document.getElementById('nd-own')?.focus({preventScroll:true});
});
document.addEventListener('click',e=>{
  const c=e.target.closest?.('[data-nd-scheme]');
  if(c){ls.set(SCHEME_KEY,c.dataset.ndScheme);applyTheme();settings();app.querySelector(`[data-nd-scheme="${c.dataset.ndScheme}"]`)?.focus({preventScroll:true});return}
  const b=e.target.closest?.('[data-design-pick],[data-nd-look-pick]');if(!b)return;
  if(b.dataset.ndLookPick){ls.set(LOOK_KEY,b.dataset.ndLookPick);applyTheme();settings();app.querySelector(`[data-nd-look-pick="${b.dataset.ndLookPick}"]`)?.focus({preventScroll:true});return}
  if((b.dataset.designPick==='new')===NEW_DESIGN)return;
  ls.set(DESIGN_KEY,b.dataset.designPick);location.reload();
});
