function mobFolderClose(){
  const sh=document.getElementById('mfs-sheet'),bd=document.getElementById('mfs-bd');
  if(!sh&&!bd)return;
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(sh&&!reduce){
    sh.classList.add('mfs-closing');bd&&(bd.style.opacity='0',bd.style.transition='opacity .18s ease');
    sh.addEventListener('animationend',()=>{sh.remove();bd?.remove()},{once:true});
    setTimeout(()=>{sh.remove();bd?.remove()},260); // safety if animationend doesn't fire
  }else{sh?.remove();bd?.remove()}
}
// Drag the grab bar / header down to dismiss the sheet (like a native bottom sheet).
function mfsWireGrabClose(sh){
  const grab=sh.querySelector('.mfs-grab');if(!grab)return;
  let pid=null,startY=0,dy=0;
  grab.addEventListener('pointerdown',e=>{pid=e.pointerId;startY=e.clientY;dy=0;grab.setPointerCapture?.(pid);sh.style.transition='none'});
  grab.addEventListener('pointermove',e=>{
    if(e.pointerId!==pid)return;
    dy=Math.max(0,e.clientY-startY);sh.style.transform='translateY('+dy+'px)';
  });
  const end=e=>{
    if(e&&e.pointerId!==pid)return;
    sh.style.transition='';sh.style.transform='';
    if(dy>90)mobFolderClose();
    pid=null;
  };
  grab.addEventListener('pointerup',end);
  grab.addEventListener('pointercancel',end);
}
function mobFolderOpen(sec){
  mobFolderClose();
  const kids=(sec.items||[]).filter(ch=>{
    if(ch.page==='watch-folder'&&!bonusQuizOwner())return false;
    if(ch.page==='tracker'&&!trackerUser())return false;
    if(ch.page==='manga'&&(!canMediaAdmin()||!FEAT.games||!FEAT.manga))return false;
    if(ch.page==='anime-watch'&&!canMediaAdmin())return false;
    return true;
  });
  const funExtra=[];
  if(sec.page==='fun'&&typeof funLoadFolders==='function'){
    const have=new Set(kids.map(k=>k.page));
    for(const f of funLoadFolders()){
      if(!f||!f.id)continue;
      const pk=f.id==='games'?'games':f.id==='entertainment'?'entertainment':'fun-folder:'+f.id;
      if(!have.has(pk)){have.add(pk);funExtra.push({page:pk,label:f.name||'Folder',icon:f.ic||'folder'})}
    }
  }
  const rows=sec.page==='overview'?[{page:'overview',label:'Overview',icon:'home'},...kids]
    :sec.page==='fun'?[{page:'fun',label:'Fun Hub',icon:'star'},...kids,...funExtra]
    :kids;
  if(!rows.length)return;
  const bd=document.createElement('div');bd.id='mfs-bd';bd.className='mfs-bd';bd.onclick=mobFolderClose;
  const sh=document.createElement('div');sh.id='mfs-sheet';sh.className='mfs-sheet';sh.setAttribute('role','dialog');sh.setAttribute('aria-label',sec.label+' folder');
  // Simple tappable rows — no drag handle, no reorder. Grab bar drags DOWN to close.
  sh.innerHTML=`<div class="mfs-grab" aria-hidden="true"></div><div class="mfs-head"><b>${ic(sec.icon||'folder')}<span>${esc(sec.label)}</span></b><button type="button" class="chip" id="mfs-x" style="min-height:28px;padding:2px 9px" aria-label="Close">✕</button></div><div class="mfs-grid" id="mfs-grid">${rows.map((r,i)=>`<button type="button" class="mfs-item" data-mfs-i="${i}" data-mfs-page="${esc(r.page)}">${ic(r.icon||'file')}<span>${esc(r.label)}</span></button>`).join('')}</div>`;
  document.body.append(bd,sh);
  document.getElementById('mfs-x').onclick=mobFolderClose;
  mfsWireGrabClose(sh);          // drag the grab bar down to dismiss
  sh.onclick=e=>{
    const btn=e.target.closest('[data-mfs-i]');if(!btn)return;
    const it=rows[+btn.dataset.mfsI];mobFolderClose();if(!it)return;
    if(it.url){window.open(it.url,'_blank','noopener,noreferrer');return}
    LAST_NAV_VIA_SIDEBAR=true;
    if(typeof PAGE_TRAIL!=='undefined')PAGE_TRAIL.length=0;
    openNavPage(it.page);
  };
}
document.getElementById('app-nav').addEventListener('click',e=>{
  const ren=e.target.closest('[data-nav-ren]');
  if(ren&&NAV_ED.on&&NAV_ED.draft){NAV_ED.renId=ren.dataset.navRen;navRender();return}
  const button=e.target.closest('button');if(!button||VIEW==='gate')return;
  if(button.dataset.a==='install-app'){installLockInLah();return}
  if(button.dataset.navEd){
    const act=button.dataset.navEd;
    if(act==='start'){
      if(VIEW==='folder-detail'&&!NAV_ED.on){listAction('lst-edit',button);return}
      if(NAV_ED.folder){app.querySelector('.edit-bar')?.focus();return}
      if(!NAV_ED.on){NAV_ED.on=true;NAV_ED.draft=navEditStart();NAV_ED.addMode='';navRender()}
      document.querySelector('#nav-edit-top .edit-bar,.ne-foot')?.focus({preventScroll:true});return;
    }
    if(act==='save'||act==='cancel'){
      if(NEW_DESIGN){navEditEnd(act==='save');document.getElementById('nav-edit-ico')?.focus();return}
      if(act==='save')navEditSave();
      NAV_ED.on=false;NAV_ED.draft=null;NAV_ED.addMode='';NAV_ED.renId=null;navRender();
      document.getElementById('nav-edit-ico')?.focus();return;
    }
    if(act==='reset'){
      NAV_ED.draft=navEditFresh();NAV_ED.addMode='';navRender();
      const status=document.querySelector('.nav-edit-status');
      status.hidden=false;status.textContent='Press Save to use the default menu.';
      document.querySelector('[data-nav-ed="reset"]')?.focus();return;
    }
    if(act==='pick-pg'){
      const items=[...navAddablePages().filter(([v])=>!navEditHas(v)).map(([v,l,ico])=>({v,t:l,ic:ico,cat:v===NAV_ED.newPg?'Selected':v.startsWith('fun-folder:')?'Fun folder':'Page',k:v})),{v:'custom-url',t:'Custom link',ic:'link',cat:NAV_ED.newPg==='custom-url'?'Selected':'URL',k:'url external website'}];
      cmdPick({title:'Choose sidebar page',placeholder:'Search page to add…',items,onPick:it=>{NAV_ED.newPg=it.v;navRender();document.getElementById(it.v==='custom-url'?'nav-new-url':'nav-new-pg-btn')?.focus()}});
      return;
    }
    if(act==='add-sec'||act==='add-pg'||act==='add-cancel'){
      const current=NAV_ED.addMode;
      const next=act==='add-sec'?'sec':act==='add-pg'?'page':'';
      if(next==='page'&&navEditHas(NAV_ED.newPg)){const free=navAddablePages().map(([v])=>v).filter(v=>!navEditHas(v));NAV_ED.newPg=free.find(v=>NAV_ED.part&&areaOf(v)===NAV_ED.part)||free[0]||'custom-url'}
      NAV_ED.addMode=next===current?'':next;navRender();
      const focus=next||current;
      if(NAV_ED.addMode)document.getElementById(focus==='sec'?'nav-new-sec':'nav-new-pg-btn')?.focus();
      else document.querySelector(`[data-nav-ed="${focus==='sec'?'add-sec':'add-pg'}"]`)?.focus();
      return;
    }
    return;
  }
  if(button.dataset.navDel){
    if(NAV_ED.on&&NAV_ED.draft){
      const t=navFindById(NAV_ED.draft,button.dataset.navDel);
      const locked=NEW_DESIGN?ndEditLocked(t):!!t&&(t.id==='sec-project'||t.id==='sec-fun'||t.id==='p-profile'||['overview','fun','profile'].includes(t.page));
      if(t&&!locked){navFindAndRemove(NAV_ED.draft,button.dataset.navDel);navRender()}
    }
    return;
  }
  if(NAV_ED.on&&!NAV_ED.folder&&!(NEW_DESIGN&&mobileNav.matches))return;
  if(button.matches('.nav-brand-id')){goToAppHome();return}
  if(button.closest('.nav-grp')?.parentElement.dataset.navId==='sec-home-addons'){
    ls.set('amlq-home-addons-open',!ls.get('amlq-home-addons-open',true));
    navRender();
    document.querySelector('[data-sec-toggle="sec-home-addons"]')?.focus({preventScroll:true});
    return;
  }
  if(button.dataset.secToggle){
    if(navPartToggle(button.dataset.secToggle)){navRender();return}
    const id=button.dataset.secToggle,lay=navGetLayout(),sec=navFindSec(lay,id);
    if(sec){sec.open=sec.open===false;ls.set(NAV_LAYOUT_KEY,lay);navRender()}
    return;
  }
  if(button.dataset.navUrl){window.open(button.dataset.navUrl,'_blank','noopener,noreferrer');return}
  if(button.dataset.navtoggle!==undefined){const sub=document.getElementById('nav-sub'),open=sub.classList.toggle('collapsed')===false;button.setAttribute('aria-expanded',open);ls.set('amlq-nav-sub',open);return}
  if(button.dataset.funtoggle!==undefined){const sub=document.getElementById('nav-fun-sub'),open=sub.classList.toggle('collapsed')===false;button.setAttribute('aria-expanded',open);ls.set('amlq-nav-fun',open);return}
  const page=button.dataset.page;
  if(button.dataset.music){musicAction(button.dataset.music);return}
  if(page==='sec'){
    const wrap=button.closest('.nav-sec-wrap'),id=wrap?.dataset?.navId;
    if(id){
      const lay=navGetLayout(),sec=navFindSec(lay,id);
      if(sec){
        if(mobileNav.matches){mobFolderOpen(sec);return}
        sec.open=sec.open===false;ls.set(NAV_LAYOUT_KEY,lay);navRender();
      }
    }
    return;
  }
  if(document.body.classList.contains('nav-rail')&&button.closest('.nav-grp')){
    const wrap=button.closest('.nav-sec-wrap'),id=wrap?.dataset?.navId;
    if(id){
      const lay=navGetLayout(),sec=navFindSec(lay,id);
      if(sec){
        const opening=sec.open===false;
        sec.open=opening;ls.set(NAV_LAYOUT_KEY,lay);navRender();updateNavigation();
        if(opening&&page==='overview'&&VIEW!=='overview'){LAST_NAV_VIA_SIDEBAR=true;if(typeof PAGE_TRAIL!=='undefined')PAGE_TRAIL.length=0;openNavPage(page)}
        return;
      }
    }
  }
  // On mobile, tapping Project or Fun navigates straight to the page (no pop-up sheet).
  LAST_NAV_VIA_SIDEBAR=true;
  if(typeof PAGE_TRAIL!=='undefined')PAGE_TRAIL.length=0;
  openNavPage(page);
});
