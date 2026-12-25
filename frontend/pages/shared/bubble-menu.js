const FAB_CUSTOM_KEY='amlq-fab-shortcuts';
const FAB_DEF_IDS=['calc','ai','timer','search','reminders','note','chat','music'];
function fabShortcuts(){
  const saved=ls.get(FAB_CUSTOM_KEY,null);
  return Array.isArray(saved)?saved.filter(item=>item!=='voice'):FAB_DEF_IDS.slice();
}
function fabAllCatalog(){
  const chat=document.getElementById('chatfab'),calc=document.getElementById('calc-panel');
  const aiOK=!!(chat&&ASKQ&&VIEW!=='gate'&&app.firstElementChild);
  return [
    ['calc','＋−','Calculator',true,!!(calc&&!calc.hidden),'Quick calculator'],
    ['ai','AI','Revi AI',aiOK,CHATOPEN,aiOK?'Ask Revi AI':'Open a question or Study to ask'],
    ['timer','⏱','Timer',true,!!document.getElementById('timer-panel')&&!document.getElementById('timer-panel').hidden,timer.run||timerLeft()<timer.len?fmtT(timerLeft())+(timer.run?' left':' paused'):'Study countdown timer'],
    ['search',ic('search'),'Search',true,typeof CMD!=='undefined'&&CMD.open,'Find a page'],
    ['reminders',ic('bell'),'Alerts',true,!!document.getElementById('nt-bd'),ntUnreadAlertCount()?ntUnreadAlertCount()+' unread alerts':'Notifications & Timetable alerts'],
    ['note',ic('file'),'Note',true,VIEW==='note','Daily notes and to-dos'],
    ...(signedUser()?[['chat',ic('chat'),'Chat',true,VIEW==='friends'&&!!FR.chat,FR.unread?FR.unread+' unread':'Message your friends']]:[]),
    ['music','♪','Music',true,MUSICOPEN,musicTrack()&&musicPlaying()?'Playing: '+musicTrack().name:laptopMusic.track?.title?(laptopMusic.track.playing?'Playing: ':'Paused: ')+laptopMusic.track.title:'Study music player'],
    ['obsidian',ic('obsidian'),'Obsidian',!!FEAT.obsidian,VIEW==='obsidian','Open Obsidian vault notes'],
    ['timetable',ic('calendar'),'Timetable',true,VIEW==='timetable','All Timetables & Classes'],
    ['games',ic('gamepad'),'Games',!!FEAT.games,VIEW==='games','Anime Quiz, K Sing, Chess, Puzzles'],
    ['karaoke',ic('mic'),'K Sing',!!FEAT.games,VIEW==='arcade'&&ARC.game==='karaoke','Sing with English lyrics & Phone Mic'],
    ['settings',ic('gear'),'Settings',true,VIEW==='settings','App & AI settings']
  ];
}
function fabPageAvailable(page){
  if(page==='noema')return FEAT.ai;
  if(page==='story')return FEAT.ai&&FEAT.games&&FEAT.story;
  if(page==='anime-watch'&&canMediaAdmin())return true;
  if(['games','manga','anime-watch','anime-play','chess','puzzles','karaoke','rhythm','leaderboard'].includes(page)&&!FEAT.games)return false;
  if(page==='manga')return canMediaAdmin()&&FEAT.manga;
  if(page==='anime-watch')return canMediaAdmin();
  if(page==='watch-folder')return bonusQuizOwner();
  return true;
}
function fabCatalog(){
  const tools=fabAllCatalog(),ids=new Set(tools.map(([id])=>id));
  const pages=navAddablePages().filter(([page])=>!ids.has(page)&&fabPageAvailable(page))
    .map(([page,name,icon])=>['page:'+page,ic(icon),name,true,false,'','Page',icon]);
  return [...pages,...tools.map(tool=>[...tool,'Tool'])];
}
function fabLinkURL(value){
  try{
    const url=new URL(value);
    return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password?url:null;
  }catch{return null}
}
function fabItems(){
  const catalog=new Map(fabCatalog().map(item=>[item[0],item]));
  const list=fabShortcuts().flatMap(entry=>{
    if(typeof entry==='string')return catalog.has(entry)?[catalog.get(entry)]:[];
    const url=fabLinkURL(entry?.url);
    return url&&entry.id?[[entry.id,ic('link'),entry.label||url.hostname,true,false,url.hostname]]:[];
  }).filter(([id])=>(id!=='ai'||FEAT.ai)&&(id!=='music'||!UTILITY_MOBILE.matches));
  if(pinnedTools().length)list.push(['unpin','⤢','Unpin all',true,false,pinnedTools().length+' pinned to the side']);
  if(watchLive?.host&&watchLive.dialog.classList.contains('watch-live-minimized'))
    list.unshift(['live-watch-room',ic('film'),'Live Watch',true,false,watchLive.failed?'Watch ended':'Open sharing room']);
  return list;
}
/* how many shortcuts sit around the circle; the rest wait under "+N" until you scroll, swipe or tap it */
const FAB_MAIN_KEY='amlq-fab-main',FAB_MAIN_OPTS=[3,4,5];
const fabMainCount=()=>{const v=Number(ls.get(FAB_MAIN_KEY,5));return FAB_MAIN_OPTS.includes(v)?v:5};
/* what one tap on the round button opens. Hold it or right-click it for the other one */
const FAB_TAP_KEY='amlq-fab-tap',fabTapRevi=()=>ls.get(FAB_TAP_KEY,'tools')==='revi';
/* shortcuts that are kept but cannot show yet: say why */
const FAB_WAIT={chat:['chat','Chat','after you sign in']};
function fabSettingsHTML(){
  const catalog=new Map(fabCatalog().map(item=>[item[0],item]));
  const all=fabShortcuts(),main=fabMainCount();
  const row=(entry,i)=>{
    const id=entry?.id||entry,cat=typeof entry==='string'?catalog.get(id):null,label=cat?cat[2]:entry?.label;
    if(!id)return '';
    const [icoWait,nameWait,why]=FAB_WAIT[id]||[],icon=cat?cat[1]:ic(icoWait||'link'),name=esc(label||nameWait||'Page you cannot open'),note=id==='music'&&UTILITY_MOBILE.matches?'laptop only':!cat&&typeof entry==='string'?why||'':'';
    return `<li><span class="fs-ico" aria-hidden="true">${icon}</span><span class="fs-name">${name}${note?` <small class="mut">${note}</small>`:''}</span><span class="fs-acts">
      <button type="button" class="chip fs-btn" data-a="fab-move" data-v="${esc(id)}" data-d="-1" aria-label="Move ${name} up" title="Move up" ${i===0?'disabled':''}>${ic('chevron-up')||'↑'}</button>
      <button type="button" class="chip fs-btn" data-a="fab-move" data-v="${esc(id)}" data-d="1" aria-label="Move ${name} down" title="Move down" ${i===all.length-1?'disabled':''}>${ic('chevron-down')||'↓'}</button>
      <button type="button" class="chip fs-btn fs-rm" data-a="fab-remove" data-v="${esc(id)}" aria-label="Remove ${name}" title="Remove">✕</button></span></li>`;
  };
  const first=all.slice(0,main).map((e,i)=>row(e,i)).join(''),more=all.slice(main).map((e,i)=>row(e,i+main)).join('');
  return `<div class="gap"></div><section class="zone fab-settings" aria-labelledby="fab-settings-title">
    <div class="set-row"><div><h3 id="fab-settings-title">Circle shortcuts</h3><p class="mut fs-sub">${rvOn()&&fabTapRevi()?'Hold the Revi button, or right-click it, to open these. They are also in the chat under ⋯.':'Tap ✦ to open the circle.'} Use the arrows to change the order.</p></div><button type="button" class="chip" data-a="fab-add">${ic('plus')}Add shortcut</button></div>
    ${rvOn()?`<div class="fs-main"><label for="fab-tap">Tapping the round button opens</label><select id="fab-tap"><option value="tools"${fabTapRevi()?'':' selected'}>Tools circle</option><option value="revi"${fabTapRevi()?' selected':''}>Revi chat</option></select></div>`:''}
    <div class="fs-main"><label for="fab-main-count">Show around the circle</label><select id="fab-main-count">${FAB_MAIN_OPTS.map(v=>`<option value="${v}"${v===main?' selected':''}>First ${v}</option>`).join('')}</select></div>
    ${all.length?`<h4 class="fs-h">Shown first</h4><ol class="fs-list">${first}</ol>
    <h4 class="fs-h">More <span class="mut">· tap +${Math.max(0,all.length-main)} in the circle, scroll or swipe to see these</span></h4>${more?`<ol class="fs-list" start="${main+1}">${more}</ol>`:'<p class="mut fs-empty">Nothing here. Shortcuts after the first '+main+' go here.</p>'}`:'<p class="mut">No shortcuts added.</p>'}
    <button type="button" class="chip" data-a="fab-reset">Restore defaults</button>
  </section>`;
}
function saveFabShortcuts(items,focus){
  if(items===null)ls.del(FAB_CUSTOM_KEY);else ls.set(FAB_CUSTOM_KEY,items);
  const y=window.scrollY;
  FAB_DIAL.idx=0;toggleFabMenu(false);settings();window.scrollTo(0,y);
  (focus&&document.querySelector(focus)||document.querySelector('[data-a=fab-add]'))?.focus({preventScroll:true});
}
function fabMoveShortcut(id,d){
  const items=fabShortcuts(),i=items.findIndex(item=>(item?.id||item)===id),j=i+d;
  if(i<0||j<0||j>=items.length)return;
  [items[i],items[j]]=[items[j],items[i]];
  saveFabShortcuts(items,`[data-a="fab-move"][data-v="${CSS.escape(id)}"][data-d="${d}"]:not([disabled])`);
}
document.addEventListener('change',e=>{
  if(e.target.id==='fab-tap'){ls.set(FAB_TAP_KEY,e.target.value);toggleFabMenu(false);const fab=document.getElementById('menufab');if(fab)rvBubble(fab);const y=scrollY;settings();scrollTo(0,y);document.getElementById('fab-tap')?.focus({preventScroll:true});return}
  if(e.target.id!=='fab-main-count')return;
  ls.set(FAB_MAIN_KEY,Number(e.target.value));
  saveFabShortcuts(fabShortcuts(),'#fab-main-count');
});
function fabPickShortcut(){
  const enabled=new Set(fabShortcuts());
  const toolIcons={calc:'hash',ai:'bot',timer:'clock',search:'search',reminders:'bell',note:'file',chat:'chat',music:'music',obsidian:'book',timetable:'calendar',games:'gamepad',karaoke:'mic',settings:'gear'};
  const items=fabCatalog().map(([v,,t,,,,cat,icon])=>({v,t,ic:icon||toolIcons[v]||'star',cat:enabled.has(v)?'Added':cat,k:cat}));
  items.push({v:'custom-url',t:'Custom link',ic:'link',cat:'URL',k:'external website'});
  cmdPick({title:'Choose circle shortcut',placeholder:'Search pages or tools to add…',items,onPick:entry=>{
    if(entry.v==='custom-url'){fabAddLink();return}
    if(!enabled.has(entry.v))saveFabShortcuts([...fabShortcuts(),entry.v]);
    else document.querySelector('[data-a=fab-add]')?.focus({preventScroll:true});
  }});
}
function fabAddLink(){
  closeModal();
  const dialog=document.createElement('dialog');
  dialog.className='start-dialog';dialog.setAttribute('aria-labelledby','fab-link-title');
  dialog.innerHTML='<form class="quiz-set-form"><h3 id="fab-link-title">Add custom link</h3><label>Website URL<input type="url" name="url" required placeholder="https://…" autofocus></label><label>Shortcut name<input type="text" name="name" maxlength="60" placeholder="Optional"></label><div class="row"><button type="button" class="chip" data-fab-cancel>Cancel</button><button type="submit" class="btn">Add shortcut</button></div></form>';
  MODAL=dialog;
  const form=dialog.querySelector('form'),input=form.elements.url;
  input.addEventListener('input',()=>input.setCustomValidity(''));
  form.addEventListener('submit',e=>{
    e.preventDefault();
    const url=fabLinkURL(input.value.trim());
    if(!url){input.setCustomValidity('Enter an HTTP or HTTPS link without sign-in details.');input.reportValidity();return}
    const items=fabShortcuts();
    if(items.some(item=>item?.url===url.href)){input.setCustomValidity('This link is already in your shortcuts.');input.reportValidity();return}
    closeModal();saveFabShortcuts([...items,{id:'link:'+crypto.randomUUID(),label:form.elements.name.value.trim()||url.hostname,url:url.href}]);
  });
  form.querySelector('[data-fab-cancel]').onclick=closeModal;
  dialog.addEventListener('close',()=>{if(MODAL===dialog)MODAL=null;dialog.remove()},{once:true});
  document.body.append(dialog);dialog.showModal();
}
const pinnedTools=()=>[...(document.getElementById('utility-dock')?.children||[])].filter(p=>p.classList.contains('tool-pinned')&&!p.hidden);
/* Unpin all: every pinned tool goes back to a floating window */
function unpinAllTools(){
  for(const panel of pinnedTools()){
    ls.set(toolPinKey(panel.id),false);dockUtilityPanel(panel,false);panel._place?.();
  }
  if(CHATOPEN)chatPlace?.();
}
const FAB_DIAL={idx:0,scrolled:false};let FAB_OPENING=false;
function toggleFabMenu(open){
  const fab=document.getElementById('menufab'),menu=document.getElementById('fabmenu');if(!fab||!menu)return;
  open=open===undefined?menu.hidden:open;
  if(!open){menu.hidden=true;fab.classList.remove('open');fab.setAttribute('aria-expanded','false');return}
  const items=fabItems();
  if(!items.length)return;
  /* start with the first shortcuts in view; the rest come in when you scroll, swipe or tap +N */
  FAB_DIAL.idx=Math.floor((Math.min(fabMainCount(),items.length)-1)/2);
  FAB_DIAL.scrolled=false;
  menu.innerHTML='<span class="fm-ring" aria-hidden="true"></span>'+items.map(([id,icon,label,ok,on,sub],i)=>`<button type="button" role="menuitem" class="fm-item${on?' on':''}" data-fm="${id}" style="--i:${i}" ${ok?'':'disabled'}><span class="fm-ico">${icon}</span>${id==='ai'&&ok&&vcRecognition()?`<span class="fm-mic" title="Talk to Revi">${ic('mic')}</span>`:''}<span class="fm-lbl"><span>${esc(label)}${on?' <b>· open</b>':''}</span>${sub?`<small>${esc(sub)}</small>`:''}</span></button>`).join('')+(items.length>fabMainCount()?`<button type="button" class="fm-more" data-fm-more aria-label="Show ${items.length-fabMainCount()} more shortcuts" title="More shortcuts (or scroll / swipe)">+${items.length-fabMainCount()}</button>`:'');
  menu.hidden=false;fab.classList.add('open');fab.setAttribute('aria-expanded','true');
  // Start every item collapsed at the centre, then bloom out on the next frame (SAO-style)
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(!reduce){
    menu.querySelectorAll('.fm-item').forEach(b=>{b.style.transition='none';b.style.transform='translate(0,0) scale(.2)';b.style.opacity='0';});
    void menu.offsetWidth;                 // force the collapsed state to paint first
    menu.querySelectorAll('.fm-item').forEach(b=>{b.style.transition='';});
    FAB_OPENING=true;
  }
  placeFabMenu();
}
/* Circular radial dial around the bubble: scrolls smoothly with mouse wheel or finger swipe */
function placeFabMenu(){
  const fab=document.getElementById('menufab'),menu=document.getElementById('fabmenu');if(!fab||!menu||menu.hidden)return;
  const r=fab.getBoundingClientRect();
  const cx=r.left+r.width/2,cy=r.top+r.height/2;
  const up=cy>innerHeight/2,right=cx>innerWidth/2;
  menu.classList.toggle('down',!up);menu.classList.toggle('left',!right);
  Object.assign(menu.style,{left:cx+'px',top:cy+'px',right:'auto',bottom:'auto'});
  const btns=[...menu.querySelectorAll('.fm-item')],n=btns.length;
  if(!n)return;
  /* M shortcuts sit on an arc that points away from the nearest screen edges.
     Near a corner the fan stays a tight quarter (items half-shown, clipped by the edge);
     dragged out toward an edge midpoint or the centre, the fan opens wider into a fuller ring. */
  const M=Math.min(fabMainCount(),n);
  const centerDeg=up?(right?-135:-45):(right?135:45);
  // How far the bubble is from the nearest corner: 0 (tucked in a corner) .. 1 (out in the open).
  // Distance to the nearest corner, divided by how far a corner can be (half the screen diagonal).
  const corners=[[0,0],[innerWidth,0],[0,innerHeight],[innerWidth,innerHeight]];
  const distCorner=Math.min(...corners.map(([px,py])=>Math.hypot(cx-px,cy-py)));
  const maxCorner=Math.hypot(innerWidth,innerHeight)/2;
  const openness=maxCorner>0?Math.min(1,distCorner/maxCorner):0;
  // Total fan: ~90 degrees tucked in a corner, opening wider (up to ~170) out in the open
  const span=90+openness*80;
  const step=M>1?span/(M-1):0;
  // Radius grows with the fan so the circles stay evenly spaced (no gap, no overlap).
  // 56 = the spacing (px) we want between neighbouring 46px icons along the arc.
  const R=Math.min(170,Math.max(118,Math.round(step>0?56/(2*Math.sin((step*Math.PI/180)/2)):120)));
  const lo=-Math.floor((M-1)/2),hi=lo+M-1,mid=(lo+hi)/2;
  const more=menu.querySelector('.fm-more');
  if(more){const end=Math.floor((M-1)/2)+n-M,atEnd=FAB_DIAL.idx===end;more.textContent=atEnd?'↺':'+'+(n-M);more.setAttribute('aria-label',atEnd?'Back to first shortcuts':'Show '+(n-M)+' more shortcuts');const a=centerDeg*Math.PI/180;more.style.transform=`translate(${Math.round(Math.cos(a)*68)}px,${Math.round(Math.sin(a)*68)}px)`}
  for(let i=0;i<n;i++){
    let rel=i-FAB_DIAL.idx;
    if(rel>=n/2)rel-=n;
    if(rel<-n/2)rel+=n;
    const deg=centerDeg+(rel-mid)*step;
    const rad=deg*Math.PI/180;
    const x=Math.round(Math.cos(rad)*R);
    const y=Math.round(Math.sin(rad)*R);
    const visible=rel>=lo&&rel<=hi,peek=n>M&&(rel===lo-1||rel===hi+1);
    const isAct=FAB_DIAL.scrolled&&i===FAB_DIAL.idx;
    const btn=btns[i];
    btn.classList.toggle('fm-hide',!visible&&!peek);btn.classList.toggle('fm-peek',peek);
    btn.classList.toggle('fm-act',isAct);
    // SAO-style staggered bloom: items closer to centre spring out first (only while opening)
    const order=Math.abs(rel-mid);
    btn.style.setProperty('--d',(FAB_OPENING?(order*0.045).toFixed(3):'0')+'s');
    btn.style.transform=`translate(${x}px,${y}px) scale(${visible?(isAct?1.06:1):peek?0.72:0.65})`;
    btn.style.opacity=visible?'1':peek?'0.35':'0';
  }
  // the stagger only applies to the opening burst, not to scroll/resize re-layouts
  if(FAB_OPENING){FAB_OPENING=false;}
}
addEventListener('resize',placeFabMenu);
function fabPick(id){
  if(id==='live-watch-room'){if(watchLive?.host)watchLiveExpand(watchLive);return}
  const shortcut=fabShortcuts().find(item=>item?.id===id);
  if(shortcut){const url=fabLinkURL(shortcut.url);if(url)window.open(url.href,'_blank','noopener,noreferrer');return}
  if(id.startsWith('page:')){
    const page=id.slice(5);
    if(fabPageAvailable(page)&&navAddablePages().some(([key])=>key===page))openNavPage(page);
    return;
  }
  if(id==='obsidian'){if(typeof obsidianOpen==='function')obsidianOpen();return}
  if(id==='timetable'){timetablePage();window.scrollTo(0,0);return}
  if(id==='games'){gamesPage();window.scrollTo(0,0);return}
  if(id==='karaoke'){arcOpen('karaoke');return}
  if(id==='settings'){settings();window.scrollTo(0,0);return}
  if(id==='search'){cmdOpen();return}
  if(id==='reminders'){ntOpenModal();return}
  if(id==='note'){notePage();return}
  if(id==='unpin'){unpinAllTools();return}
  if(id==='chat'){FR.msg='';FR.chat=FR.rows?.length===1?FR.rows[0].uid:null;if(FR.rows==null&&!FR.busy)FR.chat='__first';friendsPage();window.scrollTo(0,0);return}
  if(id==='ai'){if(CHATOPEN){chatClose();return}document.getElementById('chatfab')?.click();return}
  if(id==='calc'){const panel=document.getElementById('calc-panel');if(panel&&!panel.hidden){closeCalculator();return}if(PHONE()){if(CHATOPEN)chatClose();if(!musicIsPinned())closeMusic()}calculator();document.getElementById(PHONE()?'calc-close':'calc-input')?.focus({preventScroll:true});return}
  if(id==='timer'){const t=document.getElementById('timer-panel');if(t&&!t.hidden){closeTimer();return}if(PHONE()){closeCalculator();if(!musicIsPinned())closeMusic();if(CHATOPEN)chatClose()}openTimer();return}
  if(id==='music'&&!UTILITY_MOBILE.matches)toggleMusicPanel();
}
