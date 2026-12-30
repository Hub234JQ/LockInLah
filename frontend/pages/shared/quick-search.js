/* ---------- Global Quick-Search Spotlight (Ctrl+F on laptop / pull-down at top on mobile) ---------- */
const CMD={open:false,q:'',idx:0,items:[],pick:null};
function cmdCatalog(){
  const list=[
    ...(areasOn()?[{t:'Home',k:'start study games cool stuff choose menu',cat:'Page',ic:'home',v:'start'},{t:'All pages',k:'list everything menu more',cat:'Page',ic:'list',v:'all'},{t:'Cool stuff',k:'fun camera sing dance guitar',cat:'Page',ic:'star',v:'cool'},...(entOn()?[{t:'Entertainment',k:'manga anime watch list film',cat:'Page',ic:'film',v:'ent'}]:[])]:[]),
    {t:'Overview',k:'project home dashboard timeline today next',cat:'Page',ic:'home',v:'overview',go:()=>overviewPage()},
    {t:'Quiz',k:'study practice questions labs revise',cat:'Page',ic:'book',v:'home',go:()=>openScheduledQuiz()},
    {t:'Projects',k:'switch new import notes module subject',cat:'Page',ic:'folder',go:()=>{EDP=null;EDDEL=null;NPT=null;NPFORM=false;MAN=null;NPMSG='';DELP=null;projects()}},
    {t:'Files',k:'markdown obsidian vault notes pdf',cat:'Page',ic:'folder',v:'files',go:()=>filesPage()},
    {t:'Tracker',k:'todo tasks steps progress',cat:'Page',ic:'clipboard',v:'tracker',go:()=>trackerPage()},
    {t:'Timetable',k:'calendar semester schedule exams hbl y2s2 all projects class',cat:'Page',ic:'calendar',v:'timetable',go:()=>timetablePage()},
    {t:'Notes',k:'today tomorrow todo tasks reminders daily note',cat:'Page',ic:'file',v:'note',go:()=>notePage()},
    {t:'Revi',k:'ai chat voice talk assistant ask noema',cat:'Page',ic:'sparkles',v:'noema'},
    {t:'Games',k:'fun arcade hub',cat:'Fun',ic:'gamepad',v:'games'},
    {t:'Pocket TCG',k:'pokemon cards packs battle deck',cat:'Game',ic:'star',v:'tcg'},
    {t:'Anime Cam',k:'camera jutsu hand signs fog mirror face filter',cat:'Game',ic:'zap',v:'jutsu'},
    {t:'Photo Booth',k:'photobooth camera picture strip selfie frame',cat:'Game',ic:'film',v:'booth'},
    ...funLoadFolders().filter(f=>f.id==='music').map(f=>({t:f.name,k:'music guitar dance piano',cat:'Folder',ic:'music',v:'fun-folder:music'})),
    {t:'Dance',k:'dance tracker moves camera body pose music exercise',cat:'Game',ic:'music',v:'dance'},
    {t:'Sports',k:'sport bowling pool billiards snooker table tennis ping pong soccer football foosball table football air hockey 3d',cat:'Game',ic:'zap',v:'sports'},
    {t:'Board Games',k:'connect 4 four tic tac toe noughts crosses colour color clash card game poker texas holdem island tycoon property mystery manor murder detective whodunnit 2 3 4 players party computer',cat:'Game',ic:'users',v:'board-games'},
    {t:'Ice Breaker',k:'group game questions would you rather two truths bingo teams random name class party',cat:'Game',ic:'users',v:'ice-breaker'},
    ...(fabPageAvailable('story')?[{t:'AI Story',k:'write make anime comic manga story novel character lm studio comfyui ai book',cat:'Game',ic:'book',v:'story'}]:[]),
    {t:'Weather',k:'weather rain forecast singapore map 3d temperature thunder storm disaster meteor tornado tsunami earthquake volcano',cat:'Tool',ic:'map',v:'weather'},
    {t:'SG Drive',k:'car drive singapore wallpaper city 3d tour marina bay orchard rainy night',cat:'Tool',ic:'map',v:'sg-drive'},
    {t:'Cooking Guide',k:'cook cooking recipe food video youtube ingredients steps kitchen meal timer',cat:'Tool',ic:'list',v:'cooking'},
    {t:'Court Finder',k:'badminton court activesg book booking hall sport tennis basketball pickleball squash volleyball table tennis',cat:'Tool',ic:'map',v:'courts'},
    {t:'Bible',k:'daily read bible verse devotion 5 minutes reading plan',cat:'Tool',ic:'book',v:'read'},
    {t:'News',k:'singapore news bad news headlines today',cat:'Tool',ic:'list',v:'news'},
    {t:'My List (anime and manga)',k:'my anime list manga tracker kitsu myanimelist mal anilist watching reading chapters episodes track import',cat:'Tool',ic:'list',v:'anime-list'},
    {t:'Direction Map',k:'mrt bus train walk route singapore',cat:'Tool',ic:'map',v:'mrt'},
    {t:'Languages',k:'language learning japanese korean spanish words lesson',cat:'Tool',ic:'book',v:'lang'},
    {t:'Piano',k:'keyboard keys play song learn record music notes',cat:'Tool',ic:'music',v:'piano'},
    {t:'Learn Something New',k:'daily fact topic general knowledge random did you know',cat:'Tool',ic:'sparkles',v:'learn'},
    {t:'Guitar',k:'chords tuner fretboard progression',cat:'Tool',ic:'music',v:'guitar'},
    {t:'Analytics',k:'scan ideas videos music storage songs safety hacker health errors demos',cat:'Tool',ic:'search',v:'analytics'},
    ...(canMediaAdmin()?[
      {t:'Manga',k:'mihon reader chapters library',cat:'Fun',ic:'book',go:()=>mangaPage()},
      {t:'Anime Watch',k:'stream episodes airing anilist',cat:'Fun',ic:'tv',go:()=>animeWatchPage()}
    ]:[]),
    {t:'Anime Quiz',k:'scene opening character guess',cat:'Game',ic:'tv',go:()=>guessAction('guess-mode',{dataset:{v:'scene'}})},
    {t:'Anime Rhythm',k:'beat tapper music game',cat:'Game',ic:'zap',go:()=>arcOpen('rhythm')},
    {t:'K Sing',k:'karaoke sing lyrics english romaji pitch mic',cat:'Game',ic:'music',go:()=>arcOpen('karaoke')},
    {t:'Chess',k:'board solo online',cat:'Game',ic:'trophy',go:()=>{chessPage();chAiTurn()}},
    {t:'Sudoku',k:'puzzles numbers grid',cat:'Game',ic:'pencil',go:()=>arcOpen('sudoku')},
    {t:'Mines',k:'puzzles minesweeper flags',cat:'Game',ic:'flag',go:()=>arcOpen('mines')},
    {t:'Block Drop',k:'puzzles tetris blocks',cat:'Game',ic:'gamepad',go:()=>arcOpen('blocks')},
    {t:'Profile',k:'account stats coins',cat:'Page',ic:'user',go:()=>profile()},
    {t:'Friends',k:'chat invite code',cat:'Page',ic:'users',go:()=>{FR.rows=null;FR.msg='';FR.chat=null;friendsPage()}},
    {t:'Leaderboard',k:'ranks scores coins',cat:'Page',ic:'trophy',go:()=>leaderboard()},
    {t:'Music panel',k:'player spotify laptop songs',cat:'Tool',ic:'music',go:()=>openMusic()},
    {t:'Settings — Look',k:'theme color dark light start page',cat:'Settings',ic:'palette',go:()=>{SETTAB='look';settings()}},
    {t:'Settings — Features',k:'toggle ai games manga music helper',cat:'Settings',ic:'gear',go:()=>{SETTAB='features';settings()}},
    {t:'Settings — AI',k:'openrouter gemini key model voice',cat:'Settings',ic:'zap',go:()=>{SETTAB='ai';settings()}},
    {t:'Settings — Connections',k:'relay server worker phone mic push manga',cat:'Settings',ic:'link',go:()=>{SETTAB='connections';settings()}},
    {t:'Settings — Account',k:'backup restore privacy delete',cat:'Settings',ic:'user',go:()=>{SETTAB='account';settings()}},
    {t:'Guide me',k:'tutorial tour new user tasks how to start',cat:'Help',ic:'star',go:()=>window.startGuide?.()},
    {t:'Help — Guide',k:'how to use docs',cat:'Help',ic:'help',go:()=>{HELP_TAB='guide';helpPage()}},
    ...(ISADMIN?[{t:'Help — What’s new',k:'changelog updates version',cat:'Help',ic:'star',go:()=>{HELP_TAB='new';helpPage()}}]:[]),
    {t:'Help — Feedback',k:'bug report idea',cat:'Help',ic:'chat',go:()=>{HELP_TAB='feedback';helpPage()}}
  ];
  if(bonusQuizOwner())list.push({t:'Smart Watch Folder',k:'video clips compilation anime bonus',cat:'Admin',ic:'film',go:()=>openUnlimitedQuiz(true)});
  if(ISADMIN){
    list.push(
      {t:'Admin — Online',k:'dashboard live active users',cat:'Admin',ic:'shield',go:()=>{ADM.tab='online';adminPage()}},
      {t:'Admin — Users',k:'directory members accounts',cat:'Admin',ic:'users',go:()=>{ADM.tab='users';adminPage()}},
      {t:'Admin — Admins',k:'roles permissions superadmin',cat:'Admin',ic:'shield',go:()=>{ADM.tab='admins';adminPage()}},
      {t:'Admin — Features',k:'flags toggles access',cat:'Admin',ic:'gear',go:()=>{ADM.tab='features';adminPage()}},
      {t:'Admin — Feedback',k:'bug reports inbox',cat:'Admin',ic:'chat',go:()=>{ADM.tab='feedback';adminPage()}},
      {t:'Admin — Bonus Videos',k:'watch folder manage',cat:'Admin',ic:'film',go:()=>{ADM.tab='bonus-videos';adminPage();}}
    );
  }
  return list.filter(x=>!x.v||typeof window.canAccessView!=='function'||window.canAccessView(x.v)).map(x=>x.go?x:{...x,go:()=>openNavPage(x.v)});
}
// All pages and Quick Search share the visible navigation, including saved row order.
const pageLocationId=id=>({ksing:'karaoke',rhythm:'karaoke',sudoku:'puzzles',mines:'puzzles',blocks:'puzzles'}[id]||id);
function savedPageGroups(){
  const groups=[],placed=new Set(),folders=new Map(funLoadFolders().map(f=>['fun-folder:'+f.id,f]));
  const parts=homeParts(),areas=new Set(parts.order.filter(a=>!parts.off.includes(a)));
  function group(label){
    const g={label,rows:[]};
    groups.push(g);
    return g;
  }
  function visit(rows,g,skip,inside=false){
    for(const row of rows){
      const id=pageLocationId(row.page);
      if(row.type==='section'&&id!=='overview'){
        visit(row.items||[],group(row.label||g.label),skip,inside);
        continue;
      }
      if(id&&!row.url&&!skip.has(id)){
        g.rows.push({...row,page:id});
        placed.add(id);
        if(parts.order.includes(id))areas.add(id);
        const folder=folders.get(id);
        if(folder&&!inside)visit(folderRows(folder),group(row.label||folder.name),new Set(),true);
      }
      if(row.type==='section')visit(row.items||[],g,skip,inside);
    }
  }
  const links=[];
  for(const [key,,,enabled] of fabItems()){
    if(!enabled)continue;
    const id=key.startsWith('page:')?key.slice(5):({note:'note',timetable:'timetable',karaoke:'karaoke',music:'music',obsidian:'files',games:'games'})[key];
    if(parts.order.includes(id))areas.add(id);
    if(id)links.push(pageLocationId(id));
  }
  const home=group('Home');
  visit(areaNav(false,false,''),home,homeExcludedPages());
  // A hidden Home tile can still have a link from another visible part.
  for(const area of areas)visit(areaNav(false,false,area),group(AREA_NAME[area]),new Set([area]));
  const fallback=(g,id)=>{
    if(placed.has(id))return;
    g.rows.push({page:id});placed.add(id);
  };
  // Persistent sidebar controls and links inside Profile remain reachable.
  for(const id of ['profile','settings','help','admin'])fallback(home,id);
  const profile=group('Profile');
  for(const id of ['friends','leaderboard'])fallback(profile,id);
  const shortcuts=group('Shortcuts');
  for(const id of links){
    if(!placed.has(id))visit([{page:id}],shortcuts,new Set());
  }
  // Fog Mirror is also a tab inside Anime Cam.
  if(!placed.has('fog'))for(const g of groups){
    if(g.rows.some(row=>row.page==='jutsu'))g.rows.push({page:'fog'});
  }
  return groups.filter(g=>g.rows.length);
}
function cmdLocations(){
  const places=new Map();
  for(const {label,rows} of savedPageGroups())for(const {page} of rows){
    if(!places.has(page))places.set(page,new Set());
    places.get(page).add(label);
  }
  return item=>{
    const id=pageLocationId(item.v||ALL_CMD_ID[item.t]);
    if(!id||['start','all','cool','games','ent','study'].includes(id))return item;
    const cat=places.has(id)?[...places.get(id)].join(' · '):'Not in a folder';
    return {...item,cat,k:[item.k,item.cat].filter(Boolean).join(' ')};
  };
}
function cmdClose(){
  const opener=CMD.pick?.returnFocus;
  CMD.open=false;CMD.pick=null;CMD.locate=null;
  document.getElementById('cmd-bd')?.remove();
  document.getElementById('cmd-pop')?.remove();
  opener?.focus({preventScroll:true});
}
function cmdRenderList(){
  const box=document.getElementById('cmd-list');if(!box)return;
  const q=CMD.q.trim().toLowerCase();
  const source=CMD.pick?CMD.pick.items:cmdCatalog();
  const all=CMD.locate?source.map(CMD.locate):source;
  /* names that start with the words come first, then names that hold them, then the hidden key words */
  const rank=x=>{const t=x.t.toLowerCase();return t.startsWith(q)?0:t.includes(q)?1:(t+' '+(x.k||'')+' '+(x.cat||'')).toLowerCase().includes(q)?2:9};
  /* pages that are not in any folder yet come first */
  const loose=x=>x.cat==='Not in a folder'?0:1;
  CMD.items=q?all.filter(x=>rank(x)<9).sort((a,b)=>rank(a)-rank(b)||loose(a)-loose(b)):all.slice().sort((a,b)=>loose(a)-loose(b));
  if(q&&!CMD.pick&&SAMPLE&&(!CMD.items.length||/\s/.test(q))){const text=CMD.q.trim();CMD.items.push({t:'Ask Revi: '+text,cat:'AI',ic:'sparkles',go:()=>questionToChat(text)})}
  if(CMD.idx>=CMD.items.length)CMD.idx=0;
  box.innerHTML=CMD.items.length
    ?CMD.items.map((x,i)=>`<button type="button" class="cmd-item${i===CMD.idx?' on':''}" data-cmd-i="${i}">${ic(x.ic)}<b>${esc(x.t)}</b><span class="cmd-cat">${esc(x.cat||'')}</span></button>`).join('')
    :`<div class="mut" role="status" style="padding:14px;text-align:center;font-size:13.5px">${esc(CMD.pick?.emptyMessage||'No matching page')}</div>`;
  box.querySelector('.cmd-item.on')?.scrollIntoView({block:'nearest'});
}
function cmdRun(i){
  const it=CMD.items[i];if(!it)return;
  const pick=CMD.pick;
  cmdClose();
  if(pick&&typeof pick.onPick==='function'){try{pick.onPick(it)}catch(e){}return}
  try{it.go();window.scrollTo(0,0)}catch(e){}
}
function cmdOpen(pickOpts){
  if(VIEW==='gate')return;
  if(CMD.open){cmdClose();if(!pickOpts)return}
  CMD.open=true;CMD.q='';CMD.idx=0;CMD.pick=pickOpts||null;
  CMD.locate=areasOn()&&(!pickOpts||pickOpts.pageLocations)?cmdLocations():null;
  const ph=pickOpts?.placeholder||(SAMPLE?'Find a page or ask Revi':'Find a page');
  const foot=pickOpts?.title||'';
  const bd=document.createElement('div');bd.id='cmd-bd';bd.className='cmd-bd';bd.onclick=cmdClose;
  const pop=document.createElement('div');pop.id='cmd-pop';pop.className='cmd-pop';pop.setAttribute('role','dialog');pop.setAttribute('aria-label',pickOpts?.title||'Quick page search');
  pop.innerHTML=`<div class="cmd-top">${ic('search')}<input id="cmd-in" type="search" aria-label="${esc(ph)}" placeholder="${esc(ph)}" autocomplete="off"><kbd class="has-keys">Esc</kbd></div><div class="cmd-list" id="cmd-list"></div><div class="cmd-foot has-keys"><span>${esc(foot)}</span><span>↑↓ move · Enter ${pickOpts?'select':'open'}</span></div>`;
  document.body.append(bd,pop);
  cmdRenderList();
  const inp=document.getElementById('cmd-in');
  inp.focus();
  inp.oninput=()=>{CMD.q=inp.value;CMD.idx=0;cmdRenderList()};
  inp.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();cmdClose()}
    else if(e.key==='ArrowDown'){e.preventDefault();if(CMD.items.length){CMD.idx=(CMD.idx+1)%CMD.items.length;cmdRenderList()}}
    else if(e.key==='ArrowUp'){e.preventDefault();if(CMD.items.length){CMD.idx=(CMD.idx-1+CMD.items.length)%CMD.items.length;cmdRenderList()}}
    else if(e.key==='Enter'){e.preventDefault();cmdRun(CMD.idx)}
  };
  document.getElementById('cmd-list').onclick=e=>{
    const b=e.target.closest('[data-cmd-i]');if(b)cmdRun(+b.dataset.cmdI);
  };
}
const cmdPick=opts=>cmdOpen(opts);
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='f'){
    if(VIEW==='gate'||signedOutVisitor()||(VIEW==='manga'&&MG.reader))return;
    e.preventDefault();
    cmdOpen();
  }else if(e.key==='Escape'&&CMD.open){e.preventDefault();cmdClose()}
});
document.addEventListener('click',e=>{document.querySelectorAll('.sem-filter[open]').forEach(d=>{if(!d.contains(e.target))d.open=false})});
// Pull-down-to-open-search gesture removed (too easy to trigger by accident).
// The command palette still opens from the search button and Ctrl/Cmd+K.
function animateTabsAndPage(){
  ensureMobileBackGuard();
  if(VIEW!==LAST_VIEW_ANIM){
    const had=!!LAST_VIEW_ANIM;
    LAST_VIEW_ANIM=VIEW;
    if(had&&VIEW!=='gate'&&app.firstElementChild){
      app.classList.remove('page-enter');
      void app.offsetWidth;
      app.classList.add('page-enter');
    }
  }
  /* on a narrow phone the open tab slides into view, once */
  app.querySelectorAll('.set-tabs,.help-tabs,.mg-subtabs,.analytics-nav,.ana-sub').forEach(bar=>{
    const on=bar.querySelector('.chip.on,button.on');if(!on||bar._on===on)return;
    bar._on=on;
    const show=()=>{const a=bar.getBoundingClientRect(),b=on.getBoundingClientRect();if(b.right>a.right+1||b.left<a.left-1)bar.scrollLeft+=b.left-a.left-24};
    show();setTimeout(show,120); /* again once the page has settled */
  });
  app.querySelectorAll('.set-tabs,.help-tabs,.mg-subtabs').forEach((bar,idx)=>{
    const on=bar.querySelector('.chip.on,button.on');
    if(!on)return;
    const key=VIEW+':'+(bar.getAttribute('aria-label')||bar.className.split(' ')[0]||idx);
    const isLine=bar.classList.contains('mg-subtabs');
    const to=isLine
      ?{x:Math.round(on.offsetLeft+on.offsetWidth*0.22),y:0,w:Math.round(on.offsetWidth*0.56),h:3}
      :{x:on.offsetLeft,y:on.offsetTop,w:on.offsetWidth,h:on.offsetHeight};
    if(!to.w||!to.h)return;
    let pill=bar.querySelector(':scope > .tab-pill');
    if(!pill){pill=document.createElement('span');pill.className='tab-pill';pill.setAttribute('aria-hidden','true');bar.prepend(pill)}
    if(!isLine)pill.style.borderRadius=getComputedStyle(on).borderRadius||'10px';
    bar.classList.add('has-pill');
    const prev=TAB_PREV.get(key);
    const apply=r=>{pill.style.width=r.w+'px';pill.style.height=r.h+'px';pill.style.transform=`translate3d(${r.x}px,${r.y}px,0)`};
    if(prev&&(prev.x!==to.x||prev.y!==to.y||prev.w!==to.w)){
      pill.style.transition='none';
      apply(prev);
      void pill.offsetWidth;
      pill.style.transition='';
      apply(to);
    }else{
      pill.style.transition='none';
      apply(to);
      void pill.offsetWidth;
      pill.style.transition='';
    }
    TAB_PREV.set(key,to);
  });
}
function markNavCenter(nav){
  const all=[...nav.querySelectorAll('.nav-destinations button[data-page]')];
  all.forEach(b=>b.classList.remove('nav-center'));
  if(!mobileNav.matches)return;
  const vis=all.filter(b=>!b.closest('.nav-sub')&&b.dataset.page!=='help'&&!b.hidden&&getComputedStyle(b).display!=='none');
  if(vis.length>=3&&vis.length%2===1)vis[(vis.length-1)>>1].classList.add('nav-center');
}
function updateNavigation(){
  if(NEW_DESIGN)ndFace();
  const nav=document.getElementById('app-nav');
  nav.hidden=VIEW==='gate'||VIEW==='mic-remote'||!app.firstElementChild;
  if(typeof navEnsureRendered==='function')navEnsureRendered();
  const wf=nav.querySelector('[data-page="watch-folder"]');if(wf)wf.hidden=!bonusQuizOwner()||mobileNav.matches;
  const tk=nav.querySelector('[data-page="tracker"]');if(tk)tk.hidden=!trackerUser();
  if(typeof window.canAccessView==='function'){nav.querySelectorAll('[data-page]').forEach(el=>{if(!window.canAccessView(el.dataset.page))el.hidden=true});queueMicrotask(()=>window.enforceCurrentViewPerm?.());}
  /* signed out: only Games/Fun and a Sign in button */
  const out=signedOutVisitor();
  const guestChanged=document.body.classList.contains('is-guest')!==out;
  document.body.classList.toggle('is-guest',out);
  if(guestChanged)navRender();
  nav.querySelectorAll('[data-page="home"],[data-page="profile"],[data-page="overview"],[data-page="timetable"],[data-page="note"],[data-page="settings"],[data-page="friends"],[data-page="leaderboard"],[data-page="manga"],[data-page="anime-watch"]').forEach(b=>{b.hidden=out});
  const eb=document.getElementById('nav-edit-bar');if(eb)eb.hidden=out||mobileNav.matches||!NAV_ED.on;const et=document.getElementById('nav-edit-top');if(et)et.hidden=out||NEW_DESIGN||mobileNav.matches||!NAV_ED.on;
  const eico=document.getElementById('nav-edit-ico');if(eico)eico.hidden=out||mobileNav.matches;
  const si=nav.querySelector('[data-page="signin"]');if(si)si.hidden=!out;
  const adminButton=nav.querySelector('.nav-destinations [data-page="admin"]');
  if(adminButton)adminButton.hidden=!navIsAdmin();
  else if(!areasOn()&&navIsAdmin()&&!ls.get('amlq-nav-admin-hidden',false)&&!out&&!mobileNav.matches&&!NAV_ED.on){navRender();return}
  const hasNav=k=>!!k&&!!nav.querySelector(`.nav-destinations [data-page="${k}"]:not([hidden])`);
  const subGame=['chess','chess3d'].includes(VIEW)?'chess':['tcg','jutsu','booth','dance','courts','weather','sg-drive','cooking','ice-breaker','board-games','sports','read','news','learn','piano','anime-list'].includes(VIEW)?VIEW:VIEW==='fog'?'jutsu':['guess','webquiz','restricted-anime'].includes(VIEW)?'anime-play':VIEW==='arcade'?(ARC.game==='karaoke'?'karaoke':ARC.game==='rhythm'?(hasNav('rhythm')?'rhythm':'karaoke'):'puzzles'):'';
  const subProf=['settings','friends','leaderboard','help'].includes(VIEW)?VIEW:'';
  const funFolderKey=VIEW==='entertainment'?(typeof FUN_CUR_FOLDER==='string'&&FUN_CUR_FOLDER&&FUN_CUR_FOLDER!=='entertainment'?'fun-folder:'+FUN_CUR_FOLDER:'entertainment'):'';
  const entViews=['manga','anime-watch','bonus-quiz'];
  const funToolViews=['fun','mrt','guitar','lang','analytics'];
  const page=funFolderKey?(hasNav(funFolderKey)?funFolderKey:(hasNav('fun')?'fun':funFolderKey))
    :hasNav(VIEW)?VIEW
    :VIEW==='bonus-quiz'?(hasNav('watch-folder')?'watch-folder':(hasNav('entertainment')?'entertainment':'fun'))
    :entViews.includes(VIEW)?(hasNav(VIEW)?VIEW:(hasNav('entertainment')?'entertainment':'fun'))
    :['tracker','tracker-locked'].includes(VIEW)?(hasNav('tracker')?'tracker':hasNav('study')||areasOn()?'study':'overview')
    :VIEW==='timetable'||VIEW==='ov-detail'?(hasNav('timetable')?'timetable':hasNav('study')?'study':'overview')
    :VIEW==='note'?(hasNav('note')?'note':hasNav('study')||areasOn()?'study':'overview')
    :VIEW==='files'?(hasNav('files')?'files':hasNav('study')||areasOn()?'study':'overview')
    :['overview','proj','obsidian'].includes(VIEW)?(VIEW!=='overview'&&areasOn()&&mobileNav.matches?'study':'overview')
    :subProf?(hasNav(subProf)?subProf:'profile')
    :['music','profile'].includes(VIEW)?VIEW
    :VIEW==='admin'?'profile'
    :subGame?(hasNav(subGame)?subGame:(hasNav('games')?'games':'fun'))
    :VIEW==='games'?(hasNav('games')?'games':'fun')
    :funToolViews.includes(VIEW)?(hasNav(VIEW)?VIEW:'fun')
    :['home','quiz','result','review','daily-quiz','live','edit'].includes(VIEW)?'home'
    :'';
  let active=page;
  if(mobileNav.matches&&!hasNav(page)){ // a page with its own button keeps it; the rest light up the button they belong to
    if(page==='home'||page==='study'||page==='tracker'||page==='timetable'||page==='note'||page==='files')active=areasOn()&&page!=='home'?'':'overview'; // Notes is not the Overview page
    if(['help','settings','friends','leaderboard'].includes(page))active=out?'signin':'profile';
    if(page.startsWith('fun-folder:')||['fun','entertainment','games','watch-folder','manga','anime-watch','chess','chess3d','tcg','jutsu','fog','booth','dance','courts','weather','sg-drive','cooking','ice-breaker','board-games','sports','read','news','learn','piano','anime-list','anime-play','karaoke','rhythm','puzzles','mrt','guitar','lang','analytics'].includes(page))active=hasNav('fun')?'fun':'games';
  }
  if(areasOn()&&!hasNav(active)){const a=areaOf(currentTrailKey());if(a)active=a==='study'&&mobileNav.matches?'study':AREA_HOME[a]}
  nav.querySelectorAll('.nav-destinations [data-page]').forEach(button=>{
    if(button.dataset.page===active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
  });
  markNavCenter(nav);
  nav.querySelectorAll('.nav-sec-wrap').forEach(wrap=>{
    const grpBtn=wrap.querySelector('.nav-grp>button[data-page]');
    const subHas=!!wrap.querySelector('.nav-sub [aria-current="page"]');
    if(grpBtn)grpBtn.classList.toggle('in',!mobileNav.matches&&subHas);
  });
  helpDot();
  updateMusicControls();
}
