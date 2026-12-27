/* ---------- NEW DESIGN: Settings, Look ----------
   Pictures of each look, what is behind Glass, the colour, the first page, the round button and its shortcuts, and New or Classic. Every choice is saved at once. Classic keeps its own page (switch.js, basics.js, bubble-menu.js). */
const lookArt=k=>{
  const page=(bg,side,ink,soft,cards)=>`<rect width="200" height="125" fill="${bg}"/><rect width="46" height="125" fill="${side}"/><rect x="9" y="12" width="26" height="6" rx="3" fill="${ink}"/>${[34,48,62].map((y,i)=>`<rect x="9" y="${y}" width="${[22,28,18][i]}" height="5" rx="2.500" fill="${soft}"/>`).join('')}<rect x="60" y="14" width="62" height="9" rx="4" fill="${ink}"/>${cards.map((c,i)=>`<rect x="${60+i*43}" y="38" width="36" height="48" rx="5" fill="${c}"/>`).join('')}<rect x="60" y="98" width="110" height="5" rx="2.500" fill="${soft}"/><rect x="60" y="110" width="74" height="5" rx="2.500" fill="${soft}"/>`;
  const C=['#256b3a','#e2ad27','#75384f'],light=page('#fff','#f1f1ee','#171717','#d5d5d0',C),dark=page('#181818','#101010','#f1f1ee','#454542',C),svg=d=>`<svg viewBox="0 0 200 125" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${d}</svg>`;
  if(k==='bloom')return svg(`<defs><linearGradient id="lk-bl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe3ec"/><stop offset=".5" stop-color="#eadff8"/><stop offset="1" stop-color="#d7e9f6"/></linearGradient></defs><rect width="200" height="125" fill="url(#lk-bl)"/><path d="M40 80l22-26 14 12 22-28 22 30 16-14 22 26 42-12v57H40z" fill="#c6b9e8"/><path d="M40 100q60-12 160-4v29H40z" fill="#b9dcae"/>`+page('#fff0','#ffffff99','#2b2540','#2b254033',['#f5a3a3cc','#f6d36bcc','#9ed6a8cc']).replace('<rect width="200" height="125" fill="#fff0"/>',''));
  if(k==='light')return svg(light);if(k==='dark')return svg(dark);
  if(k==='system')return svg(light+`<clipPath id="lk-half"><path d="M200 0v125H62L138 0z"/></clipPath><g clip-path="url(#lk-half)">${dark}</g>`);
  return svg(page('#fff0','#0000004d','#fff','#ffffff66',['#ffffff47','#ffffff47','#ffffff47']));
};
const lookBg=url=>`style="background-image:${esc(url)}"`;
const lookSeg=(name,list,on,attr)=>`<div class="lk-seg" role="group" aria-label="${name}">${list.map(([v,t])=>`<button type="button"${String(v)===String(on)?' class="on"':''} ${attr}="${v}" aria-pressed="${String(v)===String(on)}">${t}</button>`).join('')}</div>`;
const lookRow=(icon,name,what,ctl)=>`<div class="lk-row"><div><h4>${ic(icon)}${name}</h4>${what?`<p>${what}</p>`:''}</div>${ctl}</div>`;
function wallHTML(){
  const s=ndWallSet(),own=s.k==='own';
  return `<section class="lk-s"><h3>Behind the glass</h3><div class="lk-walls" role="group" aria-label="Behind the glass">${Object.entries(WALLS).map(([k,t])=>`<button type="button" class="lk-wall${s.k===k?' on':''}" data-wall-pick="${k}" aria-pressed="${s.k===k}"><i ${lookBg(ndWall(k,3,.12))}></i><b>${t}</b></button>`).join('')}
    ${s.has?`<button type="button" class="lk-wall${own?' on':''}" data-wall-pick="own" aria-pressed="${own}"><i data-wall-own${WALL_URL?` ${lookBg(`url("${WALL_URL}")`)}`:''}></i><b>My picture</b></button>`:`<label class="lk-wall"><i class="lk-add">${ic('plus')}</i><b>My picture</b><input type="file" accept="image/*" data-wall-file aria-label="Use my own picture"></label>`}</div>
    <div class="lk-rows">${s.k==='plain'?'':`<div class="lk-row"><div><h4>${ic('eye')}Blur</h4></div><label class="lk-blur"><span>Clear</span><input type="range" id="wl-blur" min="0" max="40" step="2" value="${s.blur}" aria-label="Blur"><span>Soft</span></label></div>`}
    ${own?(wallCanLine()?lookRow('link','Line up with my screen','Use the same picture as your wallpaper and the window looks see-through. A website cannot see your desktop.',`<button type="button" class="lk-sw${s.line?' on':''}" role="switch" aria-checked="${s.line}" data-wall-line aria-label="Line up with my screen"></button>`):'')+lookRow('film','My picture','Stays on this device.',`<span class="lk-two"><label class="btn alt">Change<input type="file" accept="image/*" data-wall-file aria-label="Change my picture"></label><button type="button" class="btn alt" data-wall-off>Remove</button></span>`):''}</div><p class="lk-say" id="wl-say" role="status"></p></section>`;
}
/* the round button in the corner with the shortcuts around it, as they open */
function lookDial(list){
  const n=list.length;
  return `<div class="lk-dial" aria-hidden="true"><span class="lk-hub">${fabTapRevi()&&rvOn()?ic('chat'):'✦'}</span>${list.map((x,i)=>{const a=(n>1?i/(n-1):.5)*Math.PI/2;return `<span class="lk-dot" style="--x:${(-Math.cos(a)).toFixed(3)};--y:${(-Math.sin(a)).toFixed(3)}">${x.icon}</span>`}).join('')}</div>`;
}
function lookShortcuts(){
  const cat=new Map(fabCatalog().map(x=>[x[0],x])),main=fabMainCount(),all=fabShortcuts().map(e=>{
    const id=e?.id||e,c=typeof e==='string'?cat.get(id):null,[wi,wn,why]=FAB_WAIT[id]||[];if(!id)return null;
    return {id,icon:c?c[1]:ic(wi||'link'),name:c?c[2]:e?.label||wn||'Page you cannot open',note:id==='music'&&UTILITY_MOBILE.matches?'laptop only':!c&&typeof e==='string'?why||'':''};
  }).filter(Boolean);
  const item=(x,i)=>`<li class="lk-it${i<main?' first':''}" data-di="${esc(x.id)}" tabindex="0" aria-label="${esc(x.name)}, place ${i+1} of ${all.length}. Use the arrow keys to move it"><span class="lk-grip" aria-hidden="true">${LIST_GRIP}</span><span class="lk-ico" aria-hidden="true">${x.icon}</span><span class="lk-n">${esc(x.name)}${x.note?`<small>${x.note}</small>`:''}</span><button type="button" class="lk-x" data-a="fab-remove" data-v="${esc(x.id)}" aria-label="Remove ${esc(x.name)}" title="Remove">✕</button></li>`;
  return `<section class="lk-s"><h3>Round button</h3><div class="lk-round">${lookDial(all.slice(0,main))}<div class="lk-rows">
      ${rvOn()?lookRow('zap','Tap it to open','Hold it for the other one.',lookSeg('Tap it to open',[['tools','Shortcuts'],['revi','Revi chat']],fabTapRevi()?'revi':'tools','data-lk-tap')):''}
      ${lookRow('star','Shown around it','Scroll or swipe the circle for the rest.',lookSeg('Shown around it',FAB_MAIN_OPTS.map(v=>[v,v]),main,'data-lk-main'))}</div></div>
    <div class="lk-h"><h4>Shortcuts</h4><p>Drag to change the order.</p><button type="button" class="lk-link" data-a="fab-reset">Restore defaults</button></div>
    <ol class="lk-list" data-drag="fab">${all.map((x,i)=>(i===main?'<li class="lk-cut" aria-hidden="true"><span>Scroll or swipe to see</span></li>':'')+item(x,i)).join('')}<li class="lk-new"><button type="button" data-a="fab-add">${ic('plus')}Add shortcut</button></li></ol></section>`;
}
function lookSettingsHTML(){
  const look=ndLook(),scheme=ndScheme(),own=ndTones(ndOwn()),d=mobGetDraft(),opts=MOB_START_OPTS(),name=k=>opts.find(x=>x[0]===k)||MOB_FIRST,desk=name(d.deskSp),mob=d.mobSp?name(d.mobSp):null;
  const dot=(l,k)=>`<i style="--a:${l};--b:${k}"></i>`,pick=(a,x)=>`<button type="button" class="lk-pick" data-a="${a}">${ic(x[2])}<span>${esc(x[1])}</span>${ic('down')}</button>`;
  return `<div class="lk"><section class="lk-s"><h3>Look</h3><div class="lk-looks" role="group" aria-label="Look">${LOOKS.map(([k,t])=>`<button type="button" class="lk-look${k===look?' on':''}" data-nd-look-pick="${k}" aria-pressed="${k===look}"><i${k==='glass'?` data-look-glass ${ndWallSet().k==='own'&&WALL_URL?lookBg(`url("${WALL_URL}")`):lookBg(ndWall(ndWallSet().k==='own'?'evening':ndWallSet().k,14,.3))}`:''}>${lookArt(k)}</i><b>${t}</b></button>`).join('')}</div></section>
    ${BLOOM?bloomSceneHTML():''}
    ${look==='glass'?wallHTML():''}
    <section class="lk-s"><h3>Colour</h3><div class="lk-cols" role="group" aria-label="Colour">${Object.entries(SCHEMES).map(([k,[t,l,n]])=>`<button type="button" class="lk-col${k===scheme?' on':''}" data-nd-scheme="${k}" aria-pressed="${k===scheme}">${dot(l,n)}<b>${t}</b></button>`).join('')}<label class="lk-col${scheme==='own'?' on':''}">${dot(...own)}<b>My own</b><input type="color" id="nd-own" value="${ndOwn()}" aria-label="Pick my own colour"></label></div></section>
    ${areasOn()?`<section class="lk-s"><h3>First page</h3><div class="lk-rows two">${lookRow('home','On a laptop','What opens first',pick('mob-pick-desk',desk))}${lookRow('phone','On a phone','What opens first',pick('mob-pick-mob',mob||['','Same as laptop','link']))}</div></section>`:appearance()}
    ${lookShortcuts()}
    <section class="lk-s"><h3>Design</h3><div class="lk-rows">${lookRow('palette','Design','Classic (v1) is the old design. The page reloads.',lookSeg('Design',[['new','New'],['v1','Classic']],designNow(),'data-design-pick'))}</div></section></div>`;
}
/* draw Settings again at the same place, and keep the keyboard where it was */
function lookRedraw(focus){if(VIEW!=='settings')return;const y=scrollY;settings();scrollTo(0,y);focus&&app.querySelector(focus)?.focus({preventScroll:true})}
/* the first page is saved as soon as it is picked */
function mobPicked(){
  if(!NEW_DESIGN||!areasOn())return settings();
  const d=mobGetDraft();ls.set('amlq-start-v2',d.deskSp||'start');ls.set('amlq-mobile-start-page',d.mobSp||'');MOB_DRAFT=null;navRender();lookRedraw();
}
document.addEventListener('click',e=>{
  const t=e.target.closest?.('[data-wall-pick],[data-wall-line],[data-wall-off],[data-lk-tap],[data-lk-main]');if(!t)return;
  if(t.dataset.wallPick){wallKeep({k:t.dataset.wallPick});applyTheme();lookRedraw(`[data-wall-pick="${t.dataset.wallPick}"]`)}
  else if('wallLine' in t.dataset){const on=!ndWallSet().line;wallKeep({line:on});wallLine();lookRedraw('[data-wall-line]')}
  else if('wallOff' in t.dataset){void wallStore('readwrite',o=>o.delete('own')).catch(()=>{});WALL_PIC=null;WALL_SIZE=null;if(WALL_URL)URL.revokeObjectURL(WALL_URL);WALL_URL='';wallKeep({k:'evening',has:false});applyTheme();lookRedraw('[data-wall-pick="evening"]')}
  else if(t.dataset.lkTap){ls.set(FAB_TAP_KEY,t.dataset.lkTap);toggleFabMenu(false);const fab=document.getElementById('menufab');if(fab)rvBubble(fab);lookRedraw(`[data-lk-tap="${t.dataset.lkTap}"]`)}
  else{ls.set(FAB_MAIN_KEY,Number(t.dataset.lkMain));FAB_DIAL.idx=0;toggleFabMenu(false);lookRedraw(`[data-lk-main="${t.dataset.lkMain}"]`)}
});
document.addEventListener('change',e=>{if(e.target.matches?.('[data-wall-file]')){const f=e.target.files?.[0];e.target.value='';void wallTake(f)}else if(e.target.id==='wl-blur'){wallKeep({blur:+e.target.value});applyTheme()}});
document.addEventListener('input',e=>{
  if(e.target.id!=='wl-blur')return;
  const root=document.documentElement,s=ndWallSet();if(s.k==='own')void wallOwn(root,+e.target.value);else root.style.setProperty('--wall',ndWall(s.k,+e.target.value));
});

/* ---------- drag to change an order. <ol data-drag="name"> with items [data-di]; DRAG_DONE[name](ids) is called at the end. Mouse: anywhere on the item. Touch: the dots. Keyboard: arrow keys ---------- */
const DRAG_DONE={fab:(ids,id)=>{const all=fabShortcuts(),by=new Map(all.map(x=>[x?.id||x,x]));saveFabShortcuts(ids.map(i=>by.get(i)).filter(Boolean),`[data-di="${CSS.escape(id)}"]`)}};
let DRAG=null;
const dragIds=box=>[...box.querySelectorAll('[data-di]')].map(x=>x.dataset.di);
document.addEventListener('pointerdown',e=>{
  const el=e.target.closest?.('[data-drag] [data-di]');if(!el||DRAG||e.button>0||e.target.closest('button,input,a')||e.pointerType!=='mouse'&&!e.target.closest('.lk-grip'))return;
  DRAG={el,box:el.closest('[data-drag]'),id:e.pointerId,x:e.clientX,y:e.clientY,on:false,wait:0,was:dragIds(el.closest('[data-drag]')).join()};
});
function dragFollow(p,x,y){p.el.style.transform='none';const r=p.el.getBoundingClientRect();p.el.style.transform=`translate(${x-p.gx-r.left}px,${y-p.gy-r.top}px)`}
addEventListener('pointermove',e=>{
  const p=DRAG;if(!p||e.pointerId!==p.id)return;
  if(!p.on){if(Math.hypot(e.clientX-p.x,e.clientY-p.y)<5)return;const r=p.el.getBoundingClientRect();p.gx=p.x-r.left;p.gy=p.y-r.top;p.on=true;p.el.classList.add('lk-lift');document.body.classList.add('el-drag')}
  e.preventDefault();
  if(performance.now()>p.wait){
    const hit=document.elementsFromPoint(e.clientX,e.clientY).map(n=>n.closest?.('[data-di]')).find(n=>n&&n!==p.el&&p.box.contains(n));
    if(hit){
      const all=[...p.box.children],was=all.map(n=>n===p.el?null:n.getBoundingClientRect());p.el.compareDocumentPosition(hit)&4?hit.after(p.el):hit.before(p.el);p.wait=performance.now()+140;
      if(!listStill())all.forEach((n,i)=>{if(!was[i])return;const r=n.getBoundingClientRect(),x=was[i].left-r.left,y=was[i].top-r.top;if(x||y)n.animate([{transform:`translate(${x}px,${y}px)`},{transform:'none'}],{duration:140,easing:'ease-out'})});
    }
  }
  dragFollow(p,e.clientX,e.clientY);
},{passive:false});
function dragEnd(e){
  const p=DRAG;if(!p||e&&e.pointerId!==p.id)return;DRAG=null;if(!p.on)return;
  p.el.classList.remove('lk-lift');p.el.style.transform='';document.body.classList.remove('el-drag');
  const stop=c=>{c.preventDefault();c.stopPropagation()};document.addEventListener('click',stop,{capture:true,once:true});setTimeout(()=>document.removeEventListener('click',stop,{capture:true}),60);
  const ids=dragIds(p.box);if(ids.join()!==p.was)DRAG_DONE[p.box.dataset.drag]?.(ids,p.el.dataset.di);
}
addEventListener('pointerup',dragEnd);addEventListener('pointercancel',dragEnd);
document.addEventListener('keydown',e=>{
  const el=e.target.matches?.('[data-drag] [data-di]')?e.target:null,d={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];if(!el||!d)return;
  e.preventDefault();e.stopPropagation();const box=el.closest('[data-drag]'),ids=dragIds(box),i=ids.indexOf(el.dataset.di),j=i+d;if(j<0||j>=ids.length)return;
  [ids[i],ids[j]]=[ids[j],ids[i]];const all=new Map([...box.querySelectorAll('[data-di]')].map(x=>[x.dataset.di,x]));if(box.dataset.drag!=='fab'){d>0?all.get(ids[i]).after(el):all.get(ids[i]).before(el);el.focus()}
  DRAG_DONE[box.dataset.drag]?.(ids,el.dataset.di);
});

/* ---------- Settings, Features, Home with parts: what Home shows. Order, names, which ones, and a way to each part's pages ---------- */
const HOME_KEY='amlq-home-parts',HOME_WAS={...AREA_NAME};
const homeParts=()=>{const s=ls.get(HOME_KEY,null)||{},all=areaList(),order=[...(Array.isArray(s.order)?s.order:[]).filter(a=>all.includes(a)),...all.filter(a=>!(s.order||[]).includes(a))],off=(Array.isArray(s.off)?s.off:[]).filter(a=>all.includes(a));return {order,off:off.length<all.length?off:[],name:s.name&&typeof s.name==='object'?s.name:{}}};
function homeNames(){const n=ls.get(HOME_KEY,null)?.name||{};for(const a of Object.keys(HOME_WAS)){const v=typeof n[a]==='string'?n[a].trim().slice(0,20):'';AREA_NAME[a]=v||HOME_WAS[a]}}
homeNames();addEventListener('lil-sync',e=>{if(e.detail?.includes?.(HOME_KEY)){homeNames();if(VIEW==='start')startPage()}});
let HOME_ED=null;
function homeEdit(){
  HOME_ED=structuredClone(homeParts());closeModal();MODAL=document.createElement('div');MODAL.className='modal';MODAL.setAttribute('role','dialog');MODAL.setAttribute('aria-modal','true');MODAL.setAttribute('aria-labelledby','hp-t');
  const draw=()=>{const s=HOME_ED;MODAL.innerHTML=`<div class="card hp"><h3 id="hp-t">Home</h3><p class="mut">Drag to change the order. Turn a part off to hide it from Home.</p>
    <ol class="hp-list" data-drag="home">${s.order.map(a=>{const on=!s.off.includes(a),n=areaTiles(a).length;return `<li class="hp-it${on?'':' off'}" data-di="${a}" tabindex="0" aria-label="${esc(s.name[a]||HOME_WAS[a])}. Use the arrow keys to move it"><span class="lk-grip" aria-hidden="true">${LIST_GRIP}</span><span class="hp-pic" aria-hidden="true">${homeArt(a)}</span><span class="hp-n"><input type="text" maxlength="20" data-hp-name="${a}" value="${esc(s.name[a]||HOME_WAS[a])}" placeholder="${HOME_WAS[a]}" aria-label="Name for ${HOME_WAS[a]}"><button type="button" class="lk-link" data-hp-pages="${a}">Edit its ${n} pages</button></span><button type="button" class="lk-sw${on?' on':''}" role="switch" aria-checked="${on}" data-hp-on="${a}" aria-label="Show ${esc(s.name[a]||HOME_WAS[a])} on Home"></button></li>`}).join('')}</ol>
    <p class="lk-say" id="hp-say" role="status"></p><div class="row"><button type="button" class="lk-link" data-hp="reset">Restore defaults</button><span style="flex:1"></span><button type="button" class="btn alt" data-m="no">Cancel</button><button type="button" class="btn" data-hp="save">Save</button></div></div>`};
  DRAG_DONE.home=ids=>{HOME_ED.order=ids};
  const save=()=>{const s=HOME_ED,name={};for(const a of Object.keys(s.name)){const v=String(s.name[a]||'').trim();if(v&&v!==HOME_WAS[a])name[a]=v}ls.set(HOME_KEY,{order:s.order,off:s.off,name});homeNames()};
  MODAL.addEventListener('input',e=>{const a=e.target.dataset.hpName;if(a)HOME_ED.name[a]=e.target.value});
  MODAL.addEventListener('click',e=>{
    const t=e.target.closest('[data-m],[data-hp],[data-hp-on],[data-hp-pages]');if(e.target===MODAL||t?.dataset.m)return closeModal();if(!t)return;
    const s=HOME_ED,a=t.dataset.hpOn;
    if(a){if(!s.off.includes(a)&&s.off.length>=s.order.length-1){MODAL.querySelector('#hp-say').textContent='Keep at least one part on Home.';return}s.off=s.off.includes(a)?s.off.filter(x=>x!==a):[...s.off,a];draw();MODAL.querySelector(`[data-hp-on="${a}"]`).focus()}
    else if(t.dataset.hpPages){save();const p=t.dataset.hpPages;closeModal();openNavPage(p==='study'?'study':AREA_HOME[p]);setTimeout(()=>app.querySelector('[data-a="lst-edit"]')?.click(),60)}
    else if(t.dataset.hp==='reset'){HOME_ED={order:areaList(),off:[],name:{}};draw()}
    else if(t.dataset.hp==='save'){save();closeModal();if(VIEW==='settings')settings();else if(VIEW==='start')startPage();navRender()}
  });
  draw();document.body.append(MODAL);MODAL.querySelector('input').focus({preventScroll:true});
}
