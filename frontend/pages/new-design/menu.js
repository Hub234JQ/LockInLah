/* ---------- NEW DESIGN: sidebar in groups (Study, Fun), Settings and you at the bottom, names under the phone buttons ----------
   navRender() in frontend/pages/shared/sidebar.js still draws the list, so the student's own order, names and folders keep working. */
const ND_NAV_ICON={start:'<path d="M4 11.500 12 5l8 6.500M6 10v9h12v-9"/>',overview:'<path d="M4 5h4v14H4zM8 7h4v12H8zM13.200 7.200l3.700-1 3.300 12.400-3.700 1z"/>',study:'<path d="M5 6h.01M5 12h.01M5 18h.01M9.500 6H20M9.500 12H20M9.500 18H20"/>',ent:'<path d="M4 7h16v11H4zM9 21h6M9 3l3 4 3-4"/><path d="m10.500 10 4 2.500-4 2.500z"/>',cool:'<path d="m12 4 2.300 5 5.400.600-4 3.700 1.100 5.400-4.800-2.700-4.800 2.700 1.100-5.400-4-3.700 5.400-.600z"/>',home:'<path d="M5 4h11l3 3v13H5z"/><path d="m8.500 12.500 2.200 2.200 4.600-4.800"/>',note:'<path d="M5 4h14v11l-5 5H5z"/><path d="M14 20v-5h5M8.500 9h7M8.500 12.500h4"/>',timetable:'<path d="M4 6h16v14H4zM4 10.500h16M8.500 3.500V7M15.500 3.500V7"/>',
  games:'<path d="M7 8h10a4 4 0 0 1 4 4v1.500a3 3 0 0 1-5.400 1.800L15 14.500H9l-.6.8A3 3 0 0 1 3 13.500V12a4 4 0 0 1 4-4zM8 10v3M6.500 11.500h3M16 11.500h.01"/>',noema:'<path d="M12 4a7 7 0 0 1 7 7v9H5v-9a7 7 0 0 1 7-7z"/><path d="M9.500 11v1.500M14.500 11v1.500"/>',tracker:'<path d="M5 5h14v15H5zM9 3.500h6V7H9zM8.500 12h7M8.500 15.500h5"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M12 3.500v3M12 17.500v3M3.500 12h3M17.500 12h3M6 6l2.100 2.100M15.900 15.900 18 18M18 6l-2.100 2.100M8.100 15.900 6 18"/>',profile:'<circle cx="12" cy="8.500" r="3.800"/><path d="M4.500 20c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500"/>',friends:'<circle cx="9" cy="9" r="3.200"/><path d="M3.500 19c.6-3.200 2.700-4.500 5.500-4.500s4.900 1.300 5.500 4.500M15.500 6.200a3 3 0 0 1 0 5.600M17 14.800c2 .5 3.200 1.900 3.500 4.200"/>',leaderboard:'<path d="M7 4h10v5a5 5 0 0 1-10 0zM12 14v5M8.500 20h7M7 6H4c0 3 1 4.500 3.500 5M17 6h3c0 3-1 4.500-3.500 5"/>'};
ND_NAV_ICON.all=ND_NAV_ICON['anime-list']=ND_NAV_ICON.study;
const ndRename=(b,from,to)=>{const t=[...b.childNodes].find(n=>n.nodeType===3&&n.data.trim()===from);if(t){t.data=to;b.title=to}};
function ndNav(){
  const dest=document.querySelector('#app-nav .nav-destinations');if(!dest||NAV_ED.on)return;
  for(const b of dest.querySelectorAll('button[data-page]')){const d=ND_NAV_ICON[b.dataset.page],i=b.querySelector('.nav-ic');if(d&&i&&!b.dataset.navUrl)i.innerHTML=`<svg class="svi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`}
  for(const b of dest.querySelectorAll('[data-page=overview]'))ndRename(b,'Project','Overview');
  for(const b of dest.querySelectorAll('[data-page=note]'))ndRename(b,'Note','Notes');
  if(mobileNav.matches||signedOutVisitor())return;
  for(const w of dest.querySelectorAll('.nav-sec-wrap')){
    const g=w.querySelector('.nav-grp'),caret=g.querySelector('.nav-caret');
    if(g.querySelector('[data-page=overview]')){const h=ndEl('div','nav-grp d2-nh','<span>Study</span>');if(caret)h.append(caret);g.after(h)}
    else g.classList.add('d2-nh');
  }
  /* Settings, Admin and Profile sit at the bottom */
  const top=p=>[...dest.children].find(x=>x.dataset.page===p),me=top('profile');
  /* your name, with Settings, Help and Admin as small buttons beside it */
  for(const p of ['admin','settings','help'])top(p)?.remove();
  const tools=['settings','help','admin'].map(p=>{const b=ndEl('button','d2-tb',ic({settings:'gear',help:'help',admin:'shield'}[p])),t={settings:'Settings',help:'Help',admin:'Admin'}[p];b.type='button';b.dataset.page=p;b.title=t;b.setAttribute('aria-label',t);if(p==='admin')b.hidden=!navIsAdmin();return b}),foot=ndEl('div','d2-foot','');
  /* switch Look (Same as device / Light / Dark / Glass) from the sidebar: a palette button opens a small list (owner asked, 28 Dec 2026) */
  const sw=ndEl('button','d2-tb d2-sw',ic('palette')),pop=ndEl('div','d2-sw-pop','');
  const swDraw=()=>{const on=sceneNow()?'':ndLook(),w=ndWallSet();pop.innerHTML=`<b>Look</b>${LOOKS.map(([k,t])=>`<button type="button" role="menuitemradio" data-nd-look-pick="${k}" aria-checked="${k===on}"><i class="d2-sw-art"${k==='glass'?` data-look-glass ${w.k==='own'&&WALL_URL?lookBg(`url("${WALL_URL}")`):lookBg(ndWall(w.k==='own'?'evening':w.k,14,.3))}`:''}>${lookArt(k)}</i><span>${t}</span>${k===on?'<i class="d2-sw-on" aria-hidden="true"></i>':''}</button>`).join('')}`};
  sw.type='button';sw.title='Change look';sw.setAttribute('aria-label','Change look');sw.setAttribute('aria-haspopup','menu');sw.setAttribute('aria-expanded','false');pop.setAttribute('role','menu');pop.hidden=true;
  const swShow=on=>{pop.hidden=!on;sw.setAttribute('aria-expanded',String(on))};
  sw.addEventListener('click',e=>{e.stopPropagation();if(pop.hidden)swDraw();swShow(pop.hidden);if(!pop.hidden&&!e.detail)pop.querySelector('[aria-checked=true]')?.focus()});
  document.addEventListener('click',e=>{if(!pop.hidden&&!pop.contains(e.target))swShow(false)});
  pop.addEventListener('click',e=>{if(e.target.closest('[data-nd-look-pick]'))setTimeout(()=>{swShow(false);if(VIEW==='start')startPage()},0)});
  pop.addEventListener('keydown',e=>{if(e.key==='Escape'){swShow(false);sw.focus()}});
  tools.splice(1,0,sw);
  foot.append(...[me].filter(Boolean),...tools,pop);dest.append(ndEl('span','d2-gap'),foot);
  if(me){const n=(profileDetails().name||firstName(SY.user?.displayName)||'').trim();if(n){const t=[...me.childNodes].find(x=>x.nodeType===3);me.querySelector('.nav-ic').replaceWith(ndEl('span','d2-face',esc([...n][0].toUpperCase())));t?.replaceWith(ndEl('span','d2-me',esc(n)));me.setAttribute('aria-label','Profile, '+n);ndFace()}}
  ndNavCount();updateNavigation();
}
/* the small round picture next to your name: the same photo as on the Profile page, or your first letter */
function ndFace(){
  const face=document.querySelector('#app-nav .d2-face');if(!face)return;
  const url=profileDetails().photo||accountPhoto(),old=face.querySelector('img');if((old?.getAttribute('src')||'')===url)return;
  old?.remove();if(!url)return;
  const im=new Image();im.alt='';im.referrerPolicy='no-referrer';im.onerror=()=>im.remove();im.src=url;face.append(im);
}
/* how many notes are waiting, next to Notes */
function ndNavCount(){
  const b=document.querySelector('#app-nav .nav-destinations [data-page=note]');if(!b||mobileNav.matches)return;
  const n=ntPendingCount(),old=b.querySelector('.d2-n');if(+old?.textContent===n)return;
  old?.remove();if(n)b.append(ndEl('span','d2-n',n));
}
if(NEW_DESIGN){
  const dest=document.querySelector('#app-nav .nav-destinations'),mo=new MutationObserver(()=>{ndNav();mo.takeRecords()});
  mo.observe(dest,{childList:true});queueMicrotask(()=>{ndNav();mo.takeRecords()});
}
