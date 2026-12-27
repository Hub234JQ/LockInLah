/* ---------- NEW DESIGN: edit the menu on the left ----------
   Editing shows the menu you were looking at, every row in the same place. A row only gets a bin and a grip on its right side.
   Home, Study, Games, Cool stuff and Entertainment each keep their own menu in NAV_PARTS. 'default' = the menu the site comes with.
   navRender() in frontend/pages/shared/sidebar.js draws it, phone-menu.js handles the clicks. */
const NAV_PARTS='amlq-nav-parts';
function navParts(){
  const parts=ls.get(NAV_PARTS,{});
  if(!parts||typeof parts!=='object'||Array.isArray(parts))return {};
  // Update the former default name without replacing personal labels.
  for(const list of Object.values(parts)){
    if(!Array.isArray(list))continue;
    for(const it of list.flatMap(x=>[x,...(x.items||[])])){
      if(it.page==='read'&&it.label==='Daily Read')it.label='Bible';
    }
  }
  // Replace old shortcuts in customised Cool stuff menus, keeping their first position.
  if(Array.isArray(parts.cool)&&!parts.musicGrouped){
    let placed=parts.cool.some(x=>x.page==='fun-folder:music'||x.items?.some(it=>it.page==='fun-folder:music'));
    const group=items=>items.flatMap(it=>{
      if(it.type==='section')return [{...it,items:group(it.items||[])}];
      if(!MUSIC_PAGES.includes(it.page))return [it];
      if(placed)return [];
      placed=true;
      return [{id:'ar-fun-folder:music',type:'page',page:'fun-folder:music',label:'Music',icon:'music'}];
    });
    parts.cool=group(parts.cool);
    parts.musicGrouped=true;
  }
  // Offer the new tool once on existing Home layouts. Respect later moves and removals.
  if(Array.isArray(parts.home)&&parts.home.length&&!parts.shrinkOffered&&bonusQuizOwner()){
    const present=Object.values(parts).some(list=>Array.isArray(list)&&list.some(x=>x.page==='video-shrink'||x.items?.some(it=>it.page==='video-shrink')));
    if(!present)parts.home.push({id:'ar-video-shrink',type:'page',page:'video-shrink',label:'Make smaller',icon:'film'});
    parts.shrinkOffered=true;
  }
  // Anime Quiz, Anime Cam and Fog Mirror only live inside the one Anime folder, at the first one's place (owner, 28 Dec 2026: every time, not once)
  {
    let placed=false;
    const group=items=>items.flatMap(it=>{
      if(it.type==='section')return [{...it,items:group(it.items||[])}];
      if(!ANIME_PAGES.includes(it.page))return [it];
      if(placed)return [];
      placed=true;
      return [{id:'ar-fun-folder:anime',type:'page',page:'fun-folder:anime',label:'Anime',icon:'sparkles'}];
    });
    for(const k of Object.keys(parts))if(Array.isArray(parts[k])){const l=parts[k];placed=l.some(x=>x.page==='fun-folder:anime'||x.items?.some(it=>it.page==='fun-folder:anime'));parts[k]=group(l)}
    parts.animeGrouped=true;
  }
  return parts;
}
/* pages that are gone, switched off or not for this person stay saved but are not drawn */
const navPartFit=list=>list.map(it=>it.type==='section'?{...it,items:navPartFit(it.items||[])}:it.url||areaItem(it.page)?it:null).filter(Boolean);
const ndEditLocked=it=>!!it&&({home:['start','all','profile'],study:['overview'],games:['games'],cool:['cool'],ent:['ent']}[NAV_ED.part]||['overview','fun','profile']).includes(it.page);
const ndEditShown=it=>it.page==='overview'&&it.label==='Project'?'Overview':it.page==='note'&&it.label==='Note'?'Notes':it.label;
const ndEditIcon=it=>{const d=!it.url&&ND_NAV_ICON[it.page];return d?`<span class="nav-ic" aria-hidden="true"><svg class="svi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${d}</svg></span>`:navIcoHTML(it.icon||'file')};
const ndEditName=it=>`<button type="button" class="ne-name" data-nav-ren="${esc(it.id)}" title="Rename ${esc(ndEditShown(it))}" aria-label="Rename ${esc(ndEditShown(it))}">${ndEditIcon(it)}<span>${esc(ndEditShown(it))}</span></button>`;
const ndEditLabel=it=>NAV_ED.renId===it.id?`<span class="ne-name">${ndEditIcon(it)}<input class="nav-ren-in" id="nav-ren-in" type="text" aria-label="Name for ${esc(ndEditShown(it))}" maxlength="24" value="${esc(ndEditShown(it))}" data-ren-id="${esc(it.id)}"></span>`:ndEditName(it);
const ndEditBin=(it,kind)=>ndEditLocked(it)?'':`<button type="button" class="ne-x" data-nav-del="${esc(it.id)}" title="Remove this ${kind}" aria-label="Remove ${esc(ndEditShown(it))}">${EDIT_BIN}</button>`;
const ND_GRIP='<span class="ne-grip" aria-hidden="true"></span>';
function ndEditRows(items){
  const row=it=>`<div class="nav-item-row ne-row" data-nav-id="${esc(it.id)}" data-drop-id="${esc(it.id)}">${ndEditLabel(it)}${ndEditBin(it,'page')}${ND_GRIP}</div>`;
  const add=(act,on,t)=>`<button type="button" class="ne-name ne-add" data-nav-ed="${act}" aria-expanded="${on}"><span class="nav-ic" aria-hidden="true"><svg class="svi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span><span>${t}</span></button>`;
  const me=items.find(x=>x.page==='profile'),name=(profileDetails().name||firstName(SY.user?.displayName)||'').trim();
  return items.filter(x=>x!==me).map(it=>{
    if(it.type!=='section')return row(it);
    const study=it.page==='overview',kids=(it.items||[]).filter(ch=>ch.url||fabPageAvailable(ch.page));
    return `<div class="nav-sec-wrap" data-nav-id="${esc(it.id)}" data-nav-sec="${esc(it.id)}">${study?`<div class="nav-item-row ne-row ne-fix">${ndEditLabel(it)}</div>`:''}<div class="nav-item-row ne-row ne-h" data-drop-id="${esc(it.id)}" data-drop-sec="${esc(it.id)}">${study?'<span class="ne-name">Study</span>':ndEditLabel(it)+ndEditBin(it,'folder')}${ND_GRIP}</div><div class="nav-sub">${kids.map(row).join('')||'<p class="ne-empty">Drop pages here</p>'}</div></div>`;
  }).join('')+`<div class="ne-new">${add('add-pg',NAV_ED.addMode==='page','Add a page')}${add('add-sec',NAV_ED.addMode==='sec','New folder')}</div>`+(me?`<span class="d2-gap"></span><div class="ne-row ne-fix"><span class="ne-name">${name?`<span class="d2-face">${esc([...name][0].toUpperCase())}</span>`:ndEditIcon(me)}<span>${esc(name||'Profile')}</span></span></div>`:'');
}
const ndEditFoot=()=>`<div class="ne-foot" role="group" aria-label="Edit menu" tabindex="-1"><p>Drag to move. Click a name to rename it.</p><p class="nav-edit-status" role="status" hidden></p><button type="button" class="ne-reset" data-nav-ed="reset">${ic('reset')} Restore defaults</button><button type="button" class="btn alt" data-nav-ed="cancel">Cancel</button><button type="button" class="btn" data-nav-ed="save">Save</button></div>`;
const navEditHas=page=>NAV_ED.draft.some(x=>x.page===page||(x.items||[]).some(c=>c.page===page));
/* what the pencil opens, and what Save and Restore defaults do */
function navEditStart(){
  NAV_ED.part=NEW_DESIGN&&areasOn()?VIEW==='start'?'home':AREA_LISTS[VIEW]||AREA||'home':'';
  const saved=NAV_ED.part==='home'&&navParts().home;
  const menu=Array.isArray(saved)&&saved.length?saved:NAV_ED.part&&areaNav(false,false,NAV_ED.part==='home'?'':NAV_ED.part);
  const lay=NAV_ED.part?JSON.parse(JSON.stringify(menu)):navGetLayout();
  NAV_ED.first=JSON.stringify(lay);return lay;
}
const navEditFresh=()=>NAV_ED.part?JSON.parse(JSON.stringify(areaNav(false,true,NAV_ED.part==='home'?'':NAV_ED.part))):navPutAdmin(navDefaultLayout());
function navEditSave(){
  if(!NAV_ED.part){
    const hasAdm=NAV_ED.draft.some(x=>x.page==='admin'||(x.items||[]).some(c=>c.page==='admin'));ls.set('amlq-nav-admin-hidden',!hasAdm);ls.set(NAV_LAYOUT_KEY,NAV_ED.draft);return;
  }
  ls.set(NAV_PARTS,{...navParts(),...(NAV_ED.part==='home'&&bonusQuizOwner()?{shrinkOffered:true}:{}),...(NAV_ED.part==='cool'?{musicGrouped:true}:{}),[NAV_ED.part]:JSON.stringify(NAV_ED.draft)===JSON.stringify(navEditFresh())?'default':NAV_ED.draft});
}
/* open or close a folder of a menu the student changed. false: that menu was never changed */
function navPartToggle(id){
  if(!areasOn())return false;
  const all=navParts(),kept=all[AREA||'home'];
  if(kept==='default'&&id==='sec-project'){ls.set('amlq-nav-sub',!ls.get('amlq-nav-sub',true));return true}
  const sec=Array.isArray(kept)&&navFindSec(kept,id);if(!sec)return false;
  sec.open=sec.open===false;ls.set(NAV_PARTS,all);return true;
}
