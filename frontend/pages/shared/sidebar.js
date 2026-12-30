/* ---------- Customizable Sidebar (Sections, Pages, Drag & Drop, Save) ---------- */
const NAV_LAYOUT_KEY='amlq-nav-layout';
const NAV_ADDABLE_PAGES=[
  ['overview','Project','folder'],['home','Quiz','book'],['tracker','Tracker','clipboard'],['timetable','Timetable','calendar'],['note','Note','file'],['files','Files','obsidian'],
  ['fun','Fun Hub','star'],['games','Games','gamepad'],['entertainment','Entertainment','film'],['manga','Manga','book'],['anime-watch','Anime','tv'],['watch-folder','Smart Watch Folder','film'],['video-shrink','Make smaller','film'],
  ['anime-play','Anime Quiz','tv'],['chess','Chess','chess'],['tcg','Pocket TCG','star'],['jutsu','Anime Cam','zap'],['booth','Photo Booth','film'],['dance','Dance','music'],['ice-breaker','Ice Breaker','users'],['board-games','Board Games','users'],['sports','Sports','zap'],['story','AI Story','book'],['courts','Court Finder','map'],['weather','Weather','map'],['cooking','Cooking Guide','list'],['read','Bible','book'],['news','News','list'],['learn','Learn Something New','sparkles'],['anime-list','My List','list'],['puzzles','Puzzles','puzzle'],['karaoke','K Sing','music'],['rhythm','Rhythm','zap'],['lang','Languages','book'],['analytics','Analytics','search'],['guitar','Guitar','music'],['piano','Piano','music'],['mrt','Direction Map','map'],
  ['sg-drive','SG Drive','map'],
  ['noema','Revi (AI)','sparkles'],['profile','Profile','user'],['settings','Settings','gear'],['friends','Friends','users'],['leaderboard','Leaderboard','trophy'],['help','Help','help'],...(navIsAdmin()?[['admin','Admin','shield']]:[])
];
function navAddablePages(){
  const base=NAV_ADDABLE_PAGES.filter(([page])=>!['watch-folder','video-shrink'].includes(page)||bonusQuizOwner()).map(p=>NEW_DESIGN&&p[1]==='Project'?['overview','Overview','folder']:NEW_DESIGN&&p[1]==='Note'?['note','Notes','file']:p);
  if(areasOn()){ // the parts have pages of their own now, and Rhythm is a tab of K Sing
    for(const p of ['fun','rhythm'])base.splice(base.findIndex(x=>x[0]===p),1);
    base.push(['proj','Projects','folder'],['daily-quiz','Daily Quiz','zap'],['cool','Cool stuff','star'],['study','All study pages','list'],['all','All pages','list']);
    const e=base.find(x=>x[0]==='entertainment');base[base.indexOf(e)]=['ent','Entertainment','film'];if(!entOn())base.splice(base.findIndex(x=>x[0]==='ent'),1);
  }
  const seen=new Set(base.map(x=>x[0]));
  if(typeof funLoadFolders==='function'){
    for(const f of funLoadFolders()){
      if(!f||!f.id||f.id==='games'||f.id==='entertainment')continue;
      const key='fun-folder:'+f.id;
      if(!seen.has(key)){seen.add(key);base.push([key,f.name||'Folder',f.ic||'folder'])}
    }
  }
  return base;
}
const navDefaultLayout=()=>[
  {id:'sec-project',type:'section',label:'Project',page:'overview',icon:'folder',open:ls.get('amlq-nav-sub',true),items:[
    {id:'p-quiz',type:'page',page:'home',label:'Quiz',icon:'book'},
    {id:'p-tracker',type:'page',page:'tracker',label:'Tracker',icon:'clipboard'},
    {id:'p-timetable',type:'page',page:'timetable',label:'Timetable',icon:'calendar'},
    {id:'p-note',type:'page',page:'note',label:'Note',icon:'file'},
    {id:'p-files',type:'page',page:'files',label:'Files',icon:'obsidian'}
  ]},
  {id:'sec-fun',type:'section',label:'Fun',page:'fun',icon:'star',open:ls.get('amlq-nav-fun',true),items:[
    {id:'p-games',type:'page',page:'games',label:'Games',icon:'gamepad'},
    {id:'p-manga',type:'page',page:'manga',label:'Manga',icon:'book'},
    {id:'p-anime',type:'page',page:'anime-watch',label:'Anime',icon:'tv'},
    {id:'p-watch',type:'page',page:'watch-folder',label:'Smart Watch Folder',icon:'film'}
  ]},
  {id:'p-noema',type:'page',page:'noema',label:'Revi',icon:'sparkles'},
  {id:'p-profile',type:'page',page:'profile',label:'Profile',icon:'user'}
];
/* Admin sits in the saved sidebar order like any page, but only admins ever see it. */
function navIsAdmin(){try{return !!ISADMIN}catch{return false}} // not set yet while the page is starting
function navPutAdmin(lay){
  if(navIsAdmin()&&!ls.get('amlq-nav-admin-hidden',false)&&!lay.some(x=>x.page==='admin'||(x.items||[]).some(c=>c.page==='admin')))lay.push({id:'p-admin',type:'page',page:'admin',label:'Admin',icon:'shield'});
  return lay;
}
const navGetLayout=()=>navPutAdmin(navSavedLayout());
function navSavedLayout(){
  const saved=ls.get(NAV_LAYOUT_KEY,null);
  if(Array.isArray(saved)&&saved.length){
    const lay=JSON.parse(JSON.stringify(saved));
    for(const x of lay)for(const it of [x,...(x.items||[])])if(it.page==='noema'&&/^Noema\b/.test(it.label||''))it.label=it.label.replace('Noema','Revi'); // the page's old name
    if(!ls.get('amlq-nav-noema-added',false)){
      if(!JSON.stringify(lay).includes('"noema"')){const at=lay.findIndex(x=>x.page==='profile');lay.splice(at<0?lay.length:at,0,{id:'p-noema',type:'page',page:'noema',label:'Revi',icon:'sparkles'});ls.set(NAV_LAYOUT_KEY,lay)}
      ls.set('amlq-nav-noema-added',true);
    }
    if(!navFindById(lay,'p-note')&&!ls.get('amlq-nav-note-added',false)){
      const projSec=lay.find(x=>x.type==='section'&&(x.id==='sec-project'||x.page==='overview'));
      if(projSec&&Array.isArray(projSec.items)){projSec.items.push({id:'p-note',type:'page',page:'note',label:'Note',icon:'file'});ls.set(NAV_LAYOUT_KEY,lay)}
      ls.set('amlq-nav-note-added',true);
    }
    if(!navFindById(lay,'p-files')&&!JSON.stringify(lay).includes('"files"')){
      const projSec=lay.find(x=>x.type==='section'&&(x.id==='sec-project'||x.page==='overview'));
      if(projSec&&Array.isArray(projSec.items)){projSec.items.push({id:'p-files',type:'page',page:'files',label:'Files',icon:'obsidian'});ls.set(NAV_LAYOUT_KEY,lay)}
      ls.set('amlq-nav-files-added',true);
    }
    const fixFilesIco=list=>{let ch=false;for(const x of list||[]){if(x.page==='files'&&(!x.icon||x.icon==='folder')){x.icon='obsidian';ch=true}if(Array.isArray(x.items)&&fixFilesIco(x.items))ch=true}return ch};
    if(fixFilesIco(lay))ls.set(NAV_LAYOUT_KEY,lay);
    if(!ls.get('amlq-nav-help-moved',false)){
      const hItem=navFindById(lay,'p-help');
      if(hItem){navFindAndRemove(lay,'p-help');ls.set(NAV_LAYOUT_KEY,lay)}
      ls.set('amlq-nav-help-moved',true);
    }
    return lay;
  }
  return navDefaultLayout();
}
const NAV_ED={on:false,draft:null,part:'',addMode:'',newPg:'overview',drag:null,renId:null,rendered:false};
function navFindById(list,id){
  for(const x of list){
    if(x.id===id)return x;
    if(x.type==='section'&&Array.isArray(x.items)){const f=navFindById(x.items,id);if(f)return f}
  }
  return null;
}
const navIcoHTML=k=>`<span class="nav-ic" aria-hidden="true">${typeof ic==='function'&&ICONS[k]?ic(k):ic('folder')}</span>`;
const navRenameButton=it=>`<button type="button" class="nav-item-lbl" data-nav-ren="${esc(it.id)}" title="Rename ${esc(it.label)}" aria-label="Rename ${esc(it.label)}">${navIcoHTML(it.icon||'folder')}<span>${esc(it.label)}</span></button>`;
function navFindAndRemove(list,id){
  for(let i=0;i<list.length;i++){
    if(list[i].id===id)return list.splice(i,1)[0];
    if(list[i].type==='section'&&Array.isArray(list[i].items)){
      const found=navFindAndRemove(list[i].items,id);
      if(found)return found;
    }
  }
  return null;
}
function navInsertAfter(list,targetId,node){
  for(let i=0;i<list.length;i++){
    if(list[i].id===targetId){list.splice(i+1,0,node);return true}
    if(list[i].type==='section'&&Array.isArray(list[i].items)&&navInsertAfter(list[i].items,targetId,node))return true;
  }
  return false;
}
function navInsertBefore(list,targetId,node){
  for(let i=0;i<list.length;i++){
    if(list[i].id===targetId){list.splice(i,0,node);return true}
    if(list[i].type==='section'&&Array.isArray(list[i].items)){
      if(navInsertBefore(list[i].items,targetId,node))return true;
    }
  }
  return false;
}
function navFindSec(list,secId){return list.find(x=>x.type==='section'&&x.id===secId)||null}
function navRender(){
  const nav=document.getElementById('app-nav'),dest=nav?.querySelector('.nav-destinations');
  if(!nav||!dest)return;
  NAV_ED.rendered=true;
  const edit=NAV_ED.on&&!NAV_ED.folder&&!(NEW_DESIGN&&mobileNav.matches); // on a phone only the page itself is edited, the bar at the bottom stays
  nav.classList.toggle('nav-editing',edit&&!NEW_DESIGN);nav.classList.toggle('nav-ed2',edit&&NEW_DESIGN);
  nav.querySelector('#nav-edit-ico')?.setAttribute('aria-pressed',String(edit));
  const isGuestNav=signedOutVisitor();
  if(isGuestNav){
    NAV_ED.on=false;
    dest.innerHTML=`<button type="button" data-page="games">${navIcoHTML('gamepad')}Games</button>${window.hasPerm?.('analytics')?`<button type="button" data-page="analytics">${navIcoHTML('search')}Analytics</button>`:''}<button type="button" data-page="signin">${navIcoHTML('user')}Sign in</button>`;
    for(const id of ['nav-edit-bar','nav-edit-top']){const bar=document.getElementById(id);if(bar){bar.hidden=true;bar.innerHTML=''}}
    return;
  }
  const isMob=mobileNav.matches&&!edit;
  const mobSaved=isMob?ls.get('amlq-mobile-nav',null):null;
  const mobList=isMob?(Array.isArray(mobSaved)&&mobSaved.length?mobSaved:MOB_DEF_NAV):null;
  const shown=it=>it.type==='section'||(it.page==='admin'?navIsAdmin():fabPageAvailable(it.page));
  let items=edit?NAV_ED.draft.filter(shown):areasOn()?areaNav(isMob):(mobList?mobList.map(p=>{
    // The phone bar has its own list (Settings), so moving or renaming things in the laptop sidebar never changes it.
    const sec=navDefaultLayout().find(x=>x.type==='section'&&x.page===p)||navGetLayout().find(x=>x.type==='section'&&x.page===p);
    if(sec&&!NEW_DESIGN)return sec;
    const meta=navAddablePages().find(x=>x[0]===p)||(p==='fun'?['fun','Fun','star']:p==='overview'?['overview','Project','folder']:p==='profile'?['profile','Profile','user']:null);
    return meta?{id:'m-'+p,type:'page',page:meta[0],label:meta[1],icon:meta[2]}:null;
  }).filter(Boolean):navGetLayout());
  if(!edit&&!isMob&&NEW_DESIGN&&areasOn()&&!AREA)items=homeAddonMenu(items);
  /* Profile is always the last one */
  /* every part's laptop sidebar keeps your profile at the bottom, not only Home's */
  if(!edit&&areasOn()&&!isMob&&!JSON.stringify(items).includes('"page":"profile"'))items=[...items,{id:'p-profile',type:'page',page:'profile',label:'Profile',icon:'user'}];
  if(!edit&&!areasOn()){const me=items.find(x=>x.page==='profile')||(isMob?{id:'m-profile',type:'page',page:'profile',label:'Profile',icon:'user'}:null);if(me)items=[...items.filter(x=>x!==me),me]}
  const caretSvg='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  if(!edit){
    dest.innerHTML=items.map(it=>{
      if(it.type==='section'){
        const pg=it.page||it.items?.[0]?.page||'overview';
        const subId='nav-sub-'+it.id;
        return `<div class="nav-sec-wrap" data-nav-id="${esc(it.id)}"><div class="nav-grp"><button type="button" data-page="${esc(pg)}" title="${esc(it.label)}"${it.url?` data-nav-url="${esc(it.url)}"`:''}>${navIcoHTML(it.icon||'folder')}${esc(it.label)}</button><button type="button" class="nav-caret" data-sec-toggle="${esc(it.id)}" aria-expanded="${it.open!==false}" aria-controls="${esc(subId)}" title="Show or hide ${esc(it.label)}" aria-label="Show or hide ${esc(it.label)}">${caretSvg}</button></div><div class="nav-sub${it.open===false?' collapsed':''}" id="${esc(subId)}">${(it.items||[]).map(ch=>`<button type="button" data-page="${esc(ch.page||'url')}" title="${esc(ch.label)}"${ch.url?` data-nav-url="${esc(ch.url)}"`:''}>${navIcoHTML(ch.icon||'file')}${esc(ch.label)}</button>`).join('')}</div></div>`;
      }
      return `<button type="button" data-page="${esc(it.page||'url')}" title="${esc(it.label)}"${it.url?` data-nav-url="${esc(it.url)}"`:''}>${navIcoHTML(it.icon||'file')}${esc(it.label)}</button>`;
    }).join('')+`<button type="button" data-page="signin" hidden>${navIcoHTML('user')}Sign in</button>`;
  }else{
    const lblHTML=it=>NAV_ED.renId===it.id
      ?`<input class="nav-ren-in" id="nav-ren-in" type="text" aria-label="Name for ${esc(it.label)}" maxlength="24" value="${esc(it.label)}" data-ren-id="${esc(it.id)}">`
      :navRenameButton(it);
    const navLocked=it=>!!it&&(it.id==='sec-project'||it.id==='sec-fun'||it.id==='p-profile'||['overview','fun','profile'].includes(it.page));
    const delBtn=(it,kind)=>navLocked(it)?'':`<button type="button" class="nav-del" data-nav-del="${esc(it.id)}" title="Remove ${kind}" aria-label="Remove ${esc(it.label)}">${EDIT_BIN}</button>`;
    dest.innerHTML=NEW_DESIGN?ndEditRows(items):items.map(it=>{
      if(it.type==='section'){
        return `<div class="nav-sec-wrap" data-nav-id="${esc(it.id)}" data-nav-sec="${esc(it.id)}" draggable="false">
          <div class="nav-item-row" data-drop-id="${esc(it.id)}" data-drop-sec="${esc(it.id)}">${lblHTML(it)}${delBtn(it,'folder')}</div>
          <div class="nav-sub" data-drop-sec="${esc(it.id)}" style="padding-left:10px;min-height:14px">${(it.items||[]).filter(shown).map(ch=>`<div class="nav-item-row" data-nav-id="${esc(ch.id)}" data-drop-id="${esc(ch.id)}" draggable="false">${lblHTML(ch)}${delBtn(ch,'page')}</div>`).join('')||'<div class="mut" style="font-size:11.5px;padding:4px 8px">Drop pages into folder</div>'}</div>
        </div>`;
      }
      return `<div class="nav-item-row" data-nav-id="${esc(it.id)}" data-drop-id="${esc(it.id)}" draggable="false">${lblHTML(it)}${delBtn(it,'page')}</div>`;
    }).join('');
  }
  let top=document.getElementById('nav-edit-top');
  if(!top){top=document.createElement('div');top.id='nav-edit-top';dest.before(top)}
  top.hidden=!edit||NEW_DESIGN;top.innerHTML=edit&&!NEW_DESIGN?editBarHTML('menu','Drag to move. Click a name to rename it.','data-nav-ed="cancel"','data-nav-ed="save"'):'';
  let bar=document.getElementById('nav-edit-bar');
  if(!bar){bar=document.createElement('div');bar.id='nav-edit-bar';bar.className='nav-edit-bar';dest.after(bar)}
  if(!edit){
    bar.hidden=true;bar.innerHTML='';
  }else{
    bar.hidden=false;bar.style.borderTop='';bar.style.paddingTop='';
    const secs=items.filter(x=>x.type==='section');
    const addUI=NAV_ED.addMode==='sec'
      ?`<form class="nav-add-box" id="nav-add-box"><div class="nav-add-field"><label for="nav-new-sec">Folder name</label><input id="nav-new-sec" type="text" maxlength="24" required></div><div class="nav-eb-row"><button type="submit" class="nav-edit-btn">Add folder</button><button type="button" class="nav-edit-btn" data-nav-ed="add-cancel">Close</button></div></form>`
      :NAV_ED.addMode==='page'
      ?(()=>{const sel=navAddablePages().find(x=>x[0]===NAV_ED.newPg)||['custom-url','Custom link','link'];const isCust=sel[0]==='custom-url';return `<form class="nav-add-box" id="nav-add-box">
        <div class="nav-add-field"><label>Page</label><input type="hidden" id="nav-new-pg" value="${esc(sel[0])}"><button type="button" id="nav-new-pg-btn" class="mob-pick-btn" data-nav-ed="pick-pg"><span class="mp-l">${ic(sel[2]||'file')}<span>${esc(sel[1])}</span></span>${ic('search').replace('class="svi"','class="svi mp-s"')}</button></div>
        <div class="nav-add-field"${isCust?'':' hidden'}><label for="nav-new-lbl">Link name (optional)</label><input id="nav-new-lbl" type="text" maxlength="24"></div>
        <div class="nav-add-field"${isCust?'':' hidden'}><label for="nav-new-url">Link URL</label><input id="nav-new-url" type="url" placeholder="https://…"${isCust?' required':''}></div>
        <div class="nav-add-field"><label for="nav-new-parent">Location</label><select id="nav-new-parent"><option value="">Top level</option>${secs.map(s=>`<option value="${esc(s.id)}">${esc(s.label)}</option>`).join('')}</select></div>
        <div class="nav-eb-row"><button type="submit" class="nav-edit-btn">Add page</button><button type="button" class="nav-edit-btn" data-nav-ed="add-cancel">Close</button></div>
      </form>`})()
      :'';
    if(NEW_DESIGN){bar.innerHTML=ndEditFoot();dest.querySelector('.ne-new').insertAdjacentHTML('beforeend',addUI);dest.querySelector('#nav-add-box')?.scrollIntoView({block:'nearest'});ndFace()}
    else bar.innerHTML=`<button type="button" class="ed-add" data-nav-ed="add-pg" aria-expanded="${NAV_ED.addMode==='page'}">＋ Add a page</button><button type="button" class="ed-add" data-nav-ed="add-sec" aria-expanded="${NAV_ED.addMode==='sec'}">＋ New folder</button>
      ${addUI}<div class="nav-edit-footer">
        <button type="button" class="nav-reset-lnk" data-nav-ed="reset">${ic('reset')} Restore defaults</button>
        <p class="nav-edit-status" role="status" hidden></p>
      </div>`;
    const addForm=document.getElementById('nav-add-box');
    if(addForm){
      addForm.onsubmit=event=>{event.preventDefault();navAddDraftItem()};
      addForm.oninput=event=>event.target.setCustomValidity('');
    }
    const pgSel=document.getElementById('nav-new-pg');
    if(pgSel)pgSel.onchange=()=>{
      const custom=pgSel.value==='custom-url';
      const url=document.getElementById('nav-new-url');
      url.closest('.nav-add-field').hidden=document.getElementById('nav-new-lbl').closest('.nav-add-field').hidden=!custom;
      url.required=custom;
      url.setCustomValidity('');
    };
    const ri=document.getElementById('nav-ren-in');
    if(ri){
      ri.focus();ri.select();
      const finish=(save,focus)=>{
        if(NAV_ED.renId!==ri.dataset.renId)return;
        const item=navFindById(NAV_ED.draft,ri.dataset.renId);
        if(save&&ri.value.trim()&&!(NEW_DESIGN&&ri.value.trim()===ndEditShown(item)))item.label=ri.value.trim();
        NAV_ED.renId=null;
        const row=ri.closest('.nav-item-row');
        if(NEW_DESIGN)ri.closest('.ne-name').outerHTML=ndEditName(item);else ri.outerHTML=navRenameButton(item);
        row.querySelector('[data-nav-del]')?.setAttribute('aria-label','Remove '+item.label);
        navBindDrag(dest);if(NEW_DESIGN)listDraw();
        if(focus)row.querySelector('[data-nav-ren]').focus();
      };
      ri.onblur=()=>finish(true,false);
      ri.onkeydown=e=>{if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();finish(e.key==='Enter',true)}};
    }
    navBindDrag(dest);
  }
  updateNavigation();
  if(NEW_DESIGN)listDraw();
  animateTabsAndPage();
}
function navEnsureRendered(){if(!NAV_ED.rendered)navRender()}
function navAddDraftItem(){
  const section=NAV_ED.addMode==='sec';
  const id=Date.now().toString(36);
  if(section){
    const input=document.getElementById('nav-new-sec');
    const label=input.value.trim();
    if(!label){input.setCustomValidity('Enter a folder name.');input.reportValidity();return}
    const sec={id:'sec-'+id,type:'section',label,page:'sec',icon:'folder',open:true,items:[]};
    if(areasOn())sec.cover=true;
    NAV_ED.draft.push(sec);
  }else{
    const page=document.getElementById('nav-new-pg').value;
    const parent=navFindSec(NAV_ED.draft,document.getElementById('nav-new-parent').value);
    let item;
    if(page==='custom-url'){
      const input=document.getElementById('nav-new-url');
      const url=URL.canParse(input.value.trim())?new URL(input.value.trim()):null;
      if(!url||!['https:','http:'].includes(url.protocol)||url.username||url.password){
        input.setCustomValidity('Enter an HTTP or HTTPS link without sign-in details.');input.reportValidity();return;
      }
      const label=document.getElementById('nav-new-lbl').value.trim()||url.hostname;
      item={id:'p-'+id,type:'page',page:'url',url:url.href,label,icon:'link'};
    }else{
      const meta=navAddablePages().find(([key])=>key===page);
      if(!meta)return;
      item={id:'p-'+id,type:'page',page,label:meta[1],icon:meta[2]};
    }
    (parent?(parent.items??=[]):NAV_ED.draft).push(item);
  }
  NAV_ED.addMode='';navRender();
  if(section&&NAV_ED.draft.at(-1)?.cover)paintFolder(NAV_ED.draft.at(-1));
  document.querySelector(`[data-nav-ed="${section?'add-sec':'add-pg'}"]`)?.focus();
}
function navBindDrag(dest){
  const clearHi=()=>dest.querySelectorAll('.nav-drop-before,.nav-drop-after,.nav-drop-inside,.nav-dragging').forEach(x=>x.classList.remove('nav-drop-before','nav-drop-after','nav-drop-inside','nav-dragging'));
  /* Pointer-based drag & drop (works even when grabbing on <button> labels, on both mouse and touch) */
  let ptr=null;
  const finishDrop=(srcId,tgtRow,tgtSec,after,first)=>{
    clearHi();
    if(!srcId)return;
    const topObj=NAV_ED.draft.find(x=>x.id===srcId);
    if(tgtSec&&tgtSec!==srcId&&topObj?.type!=='section'){
      const node=navFindAndRemove(NAV_ED.draft,srcId);
      const sec=navFindSec(NAV_ED.draft,tgtSec);
      if(node&&sec){if(!sec.items)sec.items=[];if(first)sec.items.unshift(node);else sec.items.push(node)}
      else if(node)NAV_ED.draft.push(node);
      navRender();return;
    }
    if(tgtRow&&tgtRow!==srcId){
      const srcNode=navFindAndRemove(NAV_ED.draft,srcId);
      if(!srcNode)return;
      if(srcNode.type==='section'){
        const idx=NAV_ED.draft.findIndex(x=>x.id===tgtRow);
        if(idx>=0)NAV_ED.draft.splice(idx+(after?1:0),0,srcNode);else NAV_ED.draft.push(srcNode);
      }else{
        if(!(after?navInsertAfter:navInsertBefore)(NAV_ED.draft,tgtRow,srcNode))NAV_ED.draft.push(srcNode);
      }
      navRender();
    }
  };
  dest.ondragstart=e=>e.preventDefault();
  dest.onpointerdown=e=>{
    if(e.button>0||NAV_ED.renId||e.target.closest('[data-nav-del],input'))return;
    const itemEl=e.target.closest('[data-nav-id]');
    if(!itemEl)return;
    ptr={id:itemEl.dataset.navId,el:itemEl,x:e.clientX,y:e.clientY,active:false,tgtRow:null,tgtSec:null};
  };
  const onMove=e=>{
    if(!ptr)return;
    const dx=e.clientX-ptr.x,dy=e.clientY-ptr.y;
    if(!ptr.active){
      if(Math.hypot(dx,dy)<6)return;
      ptr.active=true;
      NAV_ED.drag=ptr.id;
      ptr.el.classList.add('nav-dragging');
    }
    e.preventDefault();
    dest.querySelectorAll('.nav-drop-before,.nav-drop-after,.nav-drop-inside').forEach(x=>x.classList.remove('nav-drop-before','nav-drop-after','nav-drop-inside'));
    let sc=dest;while(sc&&sc!==document.body&&!(sc.scrollHeight>sc.clientHeight+2&&/auto|scroll/.test(getComputedStyle(sc).overflowY)))sc=sc.parentElement;
    if(sc&&sc!==document.body){const b=sc.getBoundingClientRect();if(e.clientY<b.top+40)sc.scrollTop-=12;else if(e.clientY>b.bottom-40)sc.scrollTop+=12}
    const under=document.elementFromPoint(e.clientX,e.clientY);
    const row=under?.closest?.('[data-drop-id]'),wrap=under?.closest?.('[data-nav-sec]');
    ptr.tgtRow=null;ptr.tgtSec=null;ptr.after=ptr.first=false;
    const mark=(box,id)=>{const r=box.getBoundingClientRect();ptr.tgtRow=id;ptr.after=e.clientY>r.top+r.height/2;box.classList.add(ptr.after?'nav-drop-after':'nav-drop-before')};
    if(NAV_ED.draft.find(x=>x.id===ptr.id)?.type==='section'){ // a folder moves between the other folders and pages, never into one
      const box=wrap||row,id=wrap?wrap.dataset.navSec:row?.dataset.dropId;if(box&&id!==ptr.id)mark(box,id);return;
    }
    if(wrap&&(!row||row.dataset.dropSec)){ptr.tgtSec=wrap.dataset.navSec;ptr.first=!!row;wrap.classList.add('nav-drop-inside');return} // on its name: first in the folder. On its empty part: last
    if(row){if(row.dataset.dropId!==ptr.id)mark(row,row.dataset.dropId);return}
    const ends=[...dest.children].filter(x=>x.matches('[data-nav-id]')),end=ends.at(-1); // below the list: last of all
    if(end&&dest.contains(under)&&e.clientY>end.getBoundingClientRect().bottom&&end.dataset.navId!==ptr.id){ptr.tgtRow=end.dataset.navId;ptr.after=true;end.classList.add('nav-drop-after')}
  };
  const onUp=()=>{
    if(!ptr)return;
    const cur=ptr;ptr=null;
    if(cur.active){
      NAV_ED.drag=null;
      const swallow=ce=>{ce.preventDefault();ce.stopPropagation()};
      dest.addEventListener('click',swallow,{capture:true,once:true});
      setTimeout(()=>dest.removeEventListener('click',swallow,{capture:true}),60);
      finishDrop(cur.id,cur.tgtRow,cur.tgtSec,cur.after,cur.first);
    }
  };
  if(dest._navMove)window.removeEventListener('pointermove',dest._navMove);
  if(dest._navUp)window.removeEventListener('pointerup',dest._navUp);
  dest._navMove=onMove;dest._navUp=onUp;
  window.addEventListener('pointermove',onMove,{passive:false});
  window.addEventListener('pointerup',onUp);
  if(dest._navCancel)window.removeEventListener('pointercancel',dest._navCancel);
  dest._navCancel=()=>{if(ptr){ptr=null;NAV_ED.drag=null;clearHi()}};
  window.addEventListener('pointercancel',dest._navCancel);
}
{const nav=document.getElementById('app-nav');const setH=()=>document.body.style.setProperty('--navh',(nav.hidden?0:nav.offsetHeight)+'px');if('ResizeObserver' in window)new ResizeObserver(setH).observe(nav);addEventListener('resize',setH);setH()}
