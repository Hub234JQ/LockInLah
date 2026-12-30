function openNavPage(page){
  if(!page)return; /* a sidebar button that is not a page, such as Hide sidebar */
  if(NEW_DESIGN&&page!==VIEW&&listLeave(()=>openNavPage(page)))return;
  if(page===(areasOn()?'start':'overview')){
    PAGE_TRAIL.length=0;
    LAST_NAV_VIA_SIDEBAR=page!==VIEW;
  }
  if(page===VIEW&&!(page==='entertainment'&&FUN_CUR_FOLDER!=='entertainment')&&!String(page).startsWith('fun-folder:')){if(page==='home'||page==='overview'||page==='start')window.scrollTo(0,0);return}
  if(page!=='files'&&FX?.expanded){FX.expanded=false;document.body.classList.remove('fx-focus')}
  profileDraft=null;closeModal();
  if(page==='home')openScheduledQuiz();
  else if(page==='overview')overviewPage();
  else if(page==='start')startPage();
  else if(['cool','ent','study','all'].includes(page)||page==='entertainment'&&areasOn()&&entOn())areaPage(page==='entertainment'?'ent':page);
  else if(page==='proj'){EDP=null;EDDEL=null;NPT=null;NPFORM=false;MAN=null;NPMSG='';DELP=null;projects()}
  else if(page==='fun'){funOverviewPage();window.scrollTo(0,0)}
  else if(page==='entertainment'){entertainmentPage();window.scrollTo(0,0)}
  else if(page.startsWith('fun-folder:')){funFolderPage(page.slice(11));window.scrollTo(0,0)}
  else if(page==='games'){gamesPage();window.scrollTo(0,0)}
  else if(page==='files'){filesPage();window.scrollTo(0,0)}
  else if(page==='manga'){mangaPage();window.scrollTo(0,0)}
  else if(page==='anime-watch'){animeWatchPage();window.scrollTo(0,0)}
  else if(page==='anime-play'){guessAction('guess-mode',{dataset:{v:'scene'}});window.scrollTo(0,0)}
  else if(page==='chess'||page==='chess4d'){chessPage();window.scrollTo(0,0);chAiTurn()}
  else if(page==='chess3d'&&typeof chess3dPage==='function'){VIEW='chess3d';chess3dPage();window.scrollTo(0,0)}
  else if(page==='tcg'&&typeof tcgPage==='function'){VIEW='tcg';tcgPage();window.scrollTo(0,0)}
  else if(page==='jutsu'&&typeof jutsuPage==='function'){VIEW='jutsu';jutsuPage();window.scrollTo(0,0)}
  else if(page==='noema'&&typeof noemaPage==='function'){window.setAppView('noema');noemaPage();window.scrollTo(0,0)}
  else if(page==='read')dailyReadPage();
  else if(page==='news')newsPage();
  else if(page==='piano')pianoPage();
  else if(page==='learn')learnPage();
  else if(page==='dance')dancePage();
  else if(page==='courts')courtsPage();
  else if(page==='weather')weatherPage();
  else if(page==='sg-drive')sgDrivePage();
  else if(page==='cooking')cookingPage();
  else if(page==='ice-breaker')iceBreakerPage();
  else if(page==='board-games')boardGamesPage();
  else if(page==='sports')sportsPage();
  else if(page==='story')storySelect();
  else if(page==='anime-list')animeListPage();
  else if(page==='booth'&&typeof photoBoothPage==='function'){VIEW='booth';photoBoothPage();window.scrollTo(0,0)}
  else if(page==='fog'&&typeof fogMirrorPage==='function'){VIEW='fog';fogMirrorPage();window.scrollTo(0,0)}
  else if(page==='lang'&&typeof langPage==='function'){VIEW='lang';langPage();window.scrollTo(0,0)}
  else if(page==='daily-quiz'&&typeof dailyQuizPage==='function'){VIEW='daily-quiz';dailyQuizPage();window.scrollTo(0,0)}
  else if(page==='analytics'&&typeof analyticsPage==='function'){VIEW='analytics';analyticsPage();window.scrollTo(0,0)}
  else if(page==='guitar'&&typeof guitarPage==='function'){VIEW='guitar';guitarPage();window.scrollTo(0,0)}
  else if(page==='mrt'&&typeof mrtPage==='function'){VIEW='mrt';mrtPage();window.scrollTo(0,0)}
  else if(page==='puzzles'){arcOpen(arcPuzLast())}
  else if(page==='karaoke'){arcOpen('karaoke')}
  else if(page==='rhythm'){arcOpen('rhythm')}
  else if(page==='friends'){FR.rows=null;FR.msg='';FR.chat=null;friendsPage();window.scrollTo(0,0)}
  else if(page==='leaderboard'){leaderboard();window.scrollTo(0,0)}
  else if(page==='video-shrink'){videoShrinkPage();window.scrollTo(0,0)}
  else if(page==='watch-folder'&&bonusQuizOwner()){openUnlimitedQuiz(true);window.scrollTo(0,0)}
  else if(page==='admin'&&ISADMIN){if(ADM.rows)adminPage();else void adminLoad();window.scrollTo(0,0)}
  else if(page==='settings')settings();
  else if(page==='profile')profile();
  else if(page==='help')helpPage();
  else if(page==='tracker')trackerPage();
  else if(page==='timetable')timetablePage();
  else if(page==='note')notePage();
  else if(page==='signin')return gate();
  else if(page==='music')return openMusic();
  window.scrollTo(0,0);
}
new MutationObserver(updateAppView).observe(app,{childList:true});updateAppView();
document.addEventListener('click',e=>{
  const b=e.target.closest?.('.backbtn');
  /* a guest (not signed in) goes back to Games, never out to the sign-in page */
  if(b&&signedOutVisitor()&&['page-home','nav:start','home','overview','games'].includes(b.dataset.a)){e.preventDefault();e.stopImmediatePropagation();if(VIEW==='games')gate();else gamesPage();window.scrollTo(0,0);return}
  if(b?.dataset.a==='page-home'){
    e.preventDefault();e.stopImmediatePropagation();
    /* a page inside Games, Cool stuff, Study or Entertainment goes back to that section (or the one whose menu it was opened from), not all the way Home */
    if(areasOn()){const cur=currentTrailKey(),own=areaOf(cur),kept=typeof AREA==='string'&&AREA&&AREA!==own&&areaKeeps(AREA,cur),part=kept?AREA:own,prev=PAGE_TRAIL[PAGE_TRAIL.length-1],to=part&&(kept||BACK_AREA===part||prev!=='start')&&AREA_HOME[part];if(to&&to!==cur&&!Object.values(AREA_HOME).includes(cur)){PAGE_TRAIL.length=0;openNavPage(to);window.scrollTo(0,0);return}}
    goToAppHome();return}
  /* Home → section → page: Back goes page → section → Home. Pages opened from Home (Add-ons) go back Home */
  if(b&&areasOn()&&['nav:start','home','games','anime-hub','overview','fun-overview','trail-back'].includes(b.dataset.a)){
    const cur=currentTrailKey(),own=areaOf(cur),kept=typeof AREA==='string'&&AREA&&AREA!==own&&areaKeeps(AREA,cur),part=kept?AREA:own,homes=Object.values(AREA_HOME),prev=PAGE_TRAIL[PAGE_TRAIL.length-1];
    const inner=TRAIL_STEPS.has(cur)&&prev&&prev!=='start'&&prev!==cur&&!homes.includes(prev); /* a step inside a page, like a quiz and its results */
    if(cur!=='start'&&!inner){
      const to=homes.includes(cur)?'start':kept&&AREA_HOME[part]?AREA_HOME[part]:part&&BACK_AREA===part?AREA_HOME[part]:prev==='start'||!part?'start':AREA_HOME[part];
      e.preventDefault();e.stopImmediatePropagation();PAGE_TRAIL.length=0;openNavPage(to);window.scrollTo(0,0);return;
    }
  }
  if(!b||!['home','games','anime-hub','profile','settings','overview','fun-overview','trail-back'].includes(b.dataset.a))return;
  if(pageTrailBack()){e.preventDefault();e.stopImmediatePropagation()}
  else{
    /* opened from the menu: up to the first page of its part. A page inside a page (a quiz, a profile page) goes to its own parent */
    if(!areasOn()||!['games','fun-overview','overview','trail-back'].includes(b.dataset.a))return;
    const part=areaOf(currentTrailKey());
    e.preventDefault();e.stopImmediatePropagation();openNavPage(AREA_HOME[part]||'start');window.scrollTo(0,0);
  }
},true);
function pageTrailBack(){
  let prev;while(PAGE_TRAIL.length&&(prev=PAGE_TRAIL.pop())===PAGE_CUR)prev=null;
  if(!prev)return false;
  PAGE_RESTORING=true;
  try{
    if(prev==='anime-watch'&&typeof AW!=='undefined'){AW.watch=null;AW.sel=null}
    if(prev==='obsidian')obsidianOpen();else openNavPage(TRAIL_PAGE[prev]||prev);
    PAGE_CUR=prev;
  }finally{PAGE_RESTORING=false}
  window.scrollTo(0,0);return true;
}
app.addEventListener('click',e=>{
  if(String(window.getSelection())&&!e.target.closest('[data-a]'))return;
  const b=e.target.closest('button,[data-o],[data-qi]');if(!b)return;
  if(b.dataset.themeChoice&&(b.dataset.themeChoice==='custom'||Object.hasOwn(THEMES,b.dataset.themeChoice))){
    ls.set(THEME_MODE,document.documentElement.dataset.themeMode);ls.set(THEME_KEY,b.dataset.themeChoice);applyTheme();
    app.querySelectorAll('[data-theme-choice]').forEach(button=>button.setAttribute('aria-pressed',button===b));
    const cbox=document.getElementById('theme-custom-box');if(cbox)cbox.hidden=b.dataset.themeChoice!=='custom';
    return;
  }
  if(THEME_MODES.includes(b.dataset.themeMode)){
    ls.set(THEME_MODE,b.dataset.themeMode);applyTheme();
    app.querySelectorAll('[data-theme-mode]').forEach(button=>{button.setAttribute('aria-pressed',button===b);button.classList.toggle('on',button===b)});
    return;
  }
  if(b.dataset.music){musicButton(b);return}
  if(false){
    const action=b.dataset.music,id=b.dataset.track;
    if(action==='import')document.getElementById('music-files')?.click();
    else if(action==='youtube')addYouTube();
    else if(action==='helper-connect')helperConnect(true);
else if(action==='helper-copy-cmd'){navigator.clipboard?.writeText(`"${MUSIC_HELPER_LOCAL}"`).then(()=>fileResult('Music helper','Copied! Press Win + R, paste, and press Enter.')).catch(()=>fileResult('Music helper',MUSIC_HELPER_LOCAL))}
    else if(action==='helper-off')helperConnect(false);
    else if(action==='spotify-connect')spotLogin();
    else if(action==='spotify-disconnect')spotDisconnect();
    else if(action==='spotify-client')spotSaveClient();
    else if(['up','down','remove'].includes(action))editMusic(action,id);
    else musicAction(action,id);
    return;
  }
  if(b.dataset.qi!==undefined){goQ(+b.dataset.qi);return}
  if(b.dataset.rev){const cells=b.closest('.cells');if(cells)RVLIST=[...cells.querySelectorAll('[data-rev]')].map(x=>x.dataset.rev).filter(Boolean);RV=b.dataset.rev;return review()}
  if(b.dataset.open){return openProj(b.dataset.open)}
  if(b.dataset.prov){SETP=b.dataset.prov;GMSG='';return settings()}
  if(b.dataset.settab){SETTAB=b.dataset.settab;ls.set('amlq-settab',SETTAB);return settings()}
  if(b.dataset.dl){return dlProj(b.dataset.dl)}
  if(b.dataset.shadd){return addShared(b.dataset.shadd)}
  if(b.dataset.edit){return editProj(b.dataset.edit)}
  if(b.dataset.td){EDDEL=b.dataset.td;return projects()}
  if(b.dataset.tdy){return edDelTopic(b.dataset.tdy)}
  if(b.dataset.addto){EDP=null;NPT=b.dataset.addto;NPMSG='';return projects()}
  if(b.dataset.del){DELP=b.dataset.del;return projects()}
  if(b.dataset.delyes){return delProj(b.dataset.delyes)}
  if(b.dataset.lab){const k=b.dataset.lab;CFG.labs=CFG.labs.length===1&&CFG.labs[0]===k?[]:[k];save();return home()}
  if(b.dataset.g==='pool'&&CFG.pool===b.dataset.v){CFG.pool='all';save();return home()}
  if(b.dataset.g){CFG[b.dataset.g]=b.dataset.g==='n'&&b.dataset.v!=='all'?+b.dataset.v:b.dataset.v;save();return home()}
  if(b.dataset.gn){CFG.gn=+b.dataset.gn;save();return home()}
  if(b.dataset.o!==undefined){if(!S||S.res[S.ids[S.i]])return;selOpt(+b.dataset.o);return}
  const a=b.dataset.a;
  if(!a)return;
  if(a.startsWith('lst-'))listAction(a,b);
  else if(a==='allLabs'){CFG.labs=quizTopics().map(([code])=>code);save();home()}
  else if(a==='noLabs'){CFG.labs=[];save();home()}
  else if(['test2','code','sprint'].includes(a)&&!PROJ)openPractice(a);
  else if(a==='start-setup')startSetup();
  else if(a==='quiz-start')quizStart();
  else if(a==='quiz-unlimited')quizStartUnlimited();
  else if(a==='quiz-unlim-end'){if(S?.unlimited&&!Object.keys(S.res||{}).length){const m=ls.get(quizKey()+':saved',{});delete m[S.sig];ls.set(quizKey()+':saved',m);S=null;save();home()}else if(S?.unlimited){S.ids=S.ids.slice(0,Math.max(1,S.i+(S.res[S.ids[S.i]]?1:0)));S.done=true;save();result()}}
  else if(a==='open-onboard')openFolderOnboarding();
  else if(a==='quiz-set-add')editQuizSet();
  else if(a==='quiz-set-select')selectQuizSet(b.dataset.v||'');
  else if(a==='quiz-bank-add')quizFolderShow();
  else if(a==='quiz-upload-form')openQuizUpload();
  else if(a==='quiz-folder-pick')quizFolderPick(true);
  else if(a==='quiz-folder-scan')quizFolderPick(false);
  else if(a==='quiz-folder-use')quizFolderImport();
  else if(a==='quiz-folder-close'){QF.open=false;home()}
  else if(a.startsWith('fx-'))fxAction(a,b);
  else if(a==='quiz-set-edit')editQuizSet(currentQuizSet(),!quizSetId);
  else if(a==='fab-add')fabPickShortcut();
  else if(a==='fab-remove')saveFabShortcuts(fabShortcuts().filter(item=>(item?.id||item)!==b.dataset.v));
  else if(a==='fab-move')fabMoveShortcut(b.dataset.v,Number(b.dataset.d));
  else if(a==='fab-reset')saveFabShortcuts(null);
  else if(a==='labs-all'){const topics=quizTopics();CFG.labs=CFG.labs.length===topics.length?[]:topics.map(([k])=>k);save();home()}
  else if(a==='start-page'){ls.set('amlq-start-v2',b.dataset.v||'overview');settings()}
  else if(a==='mob-start-page'){ls.set('amlq-mobile-start-page',b.dataset.v||'');settings()}
  else if(a==='mob-pick-desk'){
    const d=mobGetDraft();
    const items=MOB_START_OPTS().map(([v,l,ico])=>({v,t:l,ic:ico,cat:v===d.deskSp?'Current':'Page',k:v}));
    cmdPick({title:'First page on a laptop',placeholder:'Search pages',items,onPick:it=>{mobGetDraft().deskSp=it.v||'overview';mobPicked()}});
  }
  else if(a==='mob-pick-mob'){
    const d=mobGetDraft();
    const items=[{v:'',t:'Same as laptop',ic:'link',cat:!d.mobSp?'Current':'Default',k:'default follow desktop'},...MOB_START_OPTS().map(([v,l,ico])=>({v,t:l,ic:ico,cat:v===d.mobSp?'Current':'Page',k:v}))];
    cmdPick({title:'First page on a phone',placeholder:'Search pages',items,onPick:it=>{mobGetDraft().mobSp=it.v||'';mobPicked()}});
  }
  else if(a==='mob-pick-add'){
    const d=mobGetDraft();
    const items=MOB_NAV_POOL.filter(([k])=>!d.nav.includes(k)).map(([v,l,ico])=>({v,t:l,ic:ico,cat:'Tab',k:v}));
    cmdPick({title:'Add tab to mobile bar',placeholder:'Search tab to add…',items,onPick:it=>{const dr=mobGetDraft();if(!dr.nav.includes(it.v)&&dr.nav.length<5){dr.nav.push(it.v);settings()}}});
  }
  else if(a==='mob-nav-toggle'){
    const k=b.dataset.v;if(!k)return;
    const d=mobGetDraft();
    if(d.nav.includes(k)){if(d.nav.length>2)d.nav=d.nav.filter(x=>x!==k)}
    else if(d.nav.length<5)d.nav.push(k);
    settings();
  }
  else if(a==='mob-save'){
    const d=mobGetDraft();
    ls.set('amlq-start-v2',d.deskSp||'overview');
    ls.set('amlq-mobile-start-page',d.mobSp||'');
    ls.set('amlq-mobile-nav',d.nav.join(',')===MOB_DEF_NAV.join(',')?null:d.nav.slice());
    MOB_DRAFT=null;MOB_SAVED_MSG='Saved ✓';navRender();settings();
  }
  else if(a==='mob-default'){
    MOB_DRAFT={deskSp:NEW_DESIGN?'start':'overview',mobSp:'',nav:MOB_DEF_NAV.slice()};
    settings();
  }
  else if(a==='mob-nav-reset'){MOB_DRAFT=null;settings()}
  else if(a==='quiz-gen')confirmGeneration();
  else if(a==='gen-cancel')cancelGeneration();
  else if(a==='resume-any'){
    const list=app.querySelector('#quiz-resume-list');
    if(list){list.hidden=!list.hidden;b.setAttribute('aria-expanded',String(!list.hidden));return}
    const r=resumeAny();if(!r)return home();
    if(r.cur){try{ls.set(KEY+':last-mode','')}catch{}let i=S.ids.findIndex((id,k)=>k>=S.i&&!S.res[id]);if(i<0)i=S.ids.findIndex(id=>!S.res[id]);if(i>=0&&i!==S.i)goQ(i);else{quiz();window.scrollTo(0,0)}}
    else if(r.sig){const x=ls.get(quizKey()+':saved',{})[r.sig];if(!x)return home();S=x;try{ls.set(KEY+':last-mode','')}catch{}let i=S.ids.findIndex((id,k)=>k>=S.i&&!S.res[id]);if(i<0)i=S.ids.findIndex(id=>!S.res[id]);if(i>=0)goQ(i);else{save();quiz();window.scrollTo(0,0)}}
    else openPractice(r.a);
  }
  else if(a==='resume-study'){
    const index=resumeQuestionIndex();
    if(index<0)return startSetup();
    if(index!==S.i)goQ(index);
    else{quiz();window.scrollTo(0,0)}
  }
  else if(a==='resume-saved'){
    const r=ls.get(quizKey()+':saved',{})[b.dataset.sig]||(S?.sig===b.dataset.sig?S:null);if(!r)return home();
    S=r;let i=S.ids.findIndex((id,k)=>k>=S.i&&!S.res[id]);if(i<0)i=S.ids.findIndex(id=>!S.res[id]);
    try{ls.set(KEY+':last-mode','')}catch{}
    if(i>=0)goQ(i);else{save();quiz();window.scrollTo(0,0)}
  }
  else if(a==='resume-del'){
    const sig=b.dataset.sig,mode=b.dataset.mode;
    showModal('Delete this unfinished quiz?','Your progress in this set is removed, so you will need to start it again. Your past answers stay in your stats.','Delete',()=>{
      if(sig){const m=ls.get(quizKey()+':saved',{});delete m[sig];ls.set(quizKey()+':saved',m);if(S&&!S.mode&&S.sig===sig){S=null;ls.del(quizKey()+':s')}}
      else if(MODE_KEYS[mode]){ls.del(MODE_KEYS[mode]);if(S?.mode===mode)S=null}
      save();home();
    },true);
  }
  else if(a==='aml-remove'){
    showModal('Remove AML Test 2?','AML Test 2 will no longer show in this account. Your own projects stay.','Remove',async()=>{
      ls.set(AMLK,false);ls.set(AMLOFF,true);if(lsr(AKEY,'aml')==='aml')ls.set(AKEY,PROJS[0]?.id||'');
      try{if(typeof syncPush==='function')await syncPush()}catch{}
      location.reload();
    },true);
  }
  else if(a==='resume'){quiz()}
  else if(a==='drop'){if(S&&!S.mode&&S.sig){const m=ls.get(quizKey()+':saved',{});delete m[S.sig];ls.set(quizKey()+':saved',m)}S=null;save();home()}
  else if(a==='home'){home();window.scrollTo(0,0)}
  else if(a==='live-game')openLiveGame();
  else if(a==='song-tab')openGuessMode('scene','song');
  else if(a==='scene-tab')openGuessMode('scene','scene');
  else if(a==='friends'||a.startsWith('fr-')){friendsAction(a,b)}
  else if(a.startsWith('nav:')){openNavPage(a.slice(4))}
  else if(a==='fun-overview'){funOverviewPage();window.scrollTo(0,0)}
  else if(a==='entertainment'){entertainmentPage();window.scrollTo(0,0)}
  else if(a==='manga'){mangaPage();window.scrollTo(0,0)}
  else if(a==='anime-watch'){animeWatchPage();window.scrollTo(0,0)}
  else if(a==='mrt'){if(typeof mrtPage==='function'){VIEW='mrt';mrtPage();window.scrollTo(0,0)}}
  else if(a==='guitar'){if(typeof guitarPage==='function'){VIEW='guitar';guitarPage();window.scrollTo(0,0)}}
  else if(a==='lang'){if(typeof langPage==='function'){VIEW='lang';langPage();window.scrollTo(0,0)}}
  else if(a==='daily-quiz'){if(typeof dailyQuizPage==='function'){VIEW='daily-quiz';dailyQuizPage();window.scrollTo(0,0)}}
  else if(a==='analytics'){if(typeof analyticsPage==='function'){VIEW='analytics';analyticsPage();window.scrollTo(0,0)}}
  else if(a==='tcg'){if(typeof tcgPage==='function'){VIEW='tcg';tcgPage();window.scrollTo(0,0)}}
  else if(a==='jutsu'){if(typeof jutsuPage==='function'){VIEW='jutsu';jutsuPage();window.scrollTo(0,0)}}
  else if(a==='booth'){if(typeof photoBoothPage==='function'){VIEW='booth';photoBoothPage();window.scrollTo(0,0)}}
  else if(a==='fog'){if(typeof fogMirrorPage==='function'){VIEW='fog';fogMirrorPage();window.scrollTo(0,0)}}
  else if(a==='chess3d'){if(typeof chess3dPage==='function'){VIEW='chess3d';chess3dPage();window.scrollTo(0,0)}}
  else if(a==='games'||a==='chess'||a.startsWith('ch-')){chessAction(a,b)}
  else if(a==='tracker-open'){trackerPage();window.scrollTo(0,0)}
  else if(a==='timetable-open'){if(VIEW==='overview'&&OV.allProjs)TT.proj='all';timetablePage();window.scrollTo(0,0)}
  else if(a==='tt-view'){TT.view=b.dataset.v==='classes'?'classes':'sem';ls.set('amlq-tt-view',TT.view);timetablePage()}
  else if(a==='tt-mode'){TT.mode=b.dataset.v==='list'?'list':'weeks';ls.set('amlq-tt-mode',TT.mode);timetablePage();app.querySelector('.sem-view-acts [aria-pressed="true"]')?.focus({preventScroll:true})}
  else if(a==='tt-kind'){TT.kind=['all','tests','projects'].includes(b.dataset.v)?b.dataset.v:'all';ls.set('amlq-tt-kind',TT.kind);timetablePage()}
  else if(a==='sem-toggle-off'){ovToggleOffWeek(Number(b.dataset.v))}
  else if(a==='tt-relink')ovRelinkReview();
  else if(a==='tt-pick-proj'){
    const projs=ovAllProjects();
    const events=ovLoadAll(projs).filter(e=>!OV.pending||!ovIsDone(e));
    const items=ttProjectFilters(projs,events).map(p=>({
      v:p.id,t:`${p.name} (${p.count})`,ic:'folder',cat:p.id===TT.proj?'Current':'',k:p.name+' '+p.id
    }));
    cmdPick({title:'Filter Timetable by Project',placeholder:'Search project…',emptyMessage:'No matching projects',
      items,returnFocus:b,onPick:it=>{
        TT.proj=it.v;
        timetablePage();
        app.querySelector('[data-a="tt-pick-proj"]')?.focus({preventScroll:true});
      }});
  }
  else if(a==='tt-project'){
    const id=b.dataset.v;
    TT.proj=id||'all';
    timetablePage();
    [...app.querySelectorAll('[data-a="tt-project"]')].find(tab=>tab.dataset.v===id)?.focus({preventScroll:true});
  }
  else if(a==='tt-cls-mode'){TT.clsMode=b.dataset.v==='week'?'week':'day';ls.set('amlq-cls-mode',TT.clsMode);timetablePage()}
  else if(a==='tt-sel-day'){if(b.dataset.v){TT.selDate=b.dataset.v;timetablePage()}}
  else if(a==='tt-cal-pick'){calPick(b.dataset.v||TT.selDate,iso=>{TT.selDate=iso;TT.clsMode='day';ls.set('amlq-cls-mode','day');timetablePage()})}
  else if(a==='tt-open-day'){if(b.dataset.v){TT.selDate=b.dataset.v;TT.view='classes';TT.clsMode='day';ls.set('amlq-tt-view','classes');ls.set('amlq-cls-mode','day');timetablePage()}}
  else if(a==='ov-order')ovOpenOrderModal();
  else if(a==='ov-imp-dup'){if(OV.imp){OV.imp.dupMode=b.dataset.v||'overwrite';if(VIEW==='timetable')timetablePage();else overviewPage()}}
  else if(a==='sem-wk-exp'){
    const w=Number(b.dataset.v||0);if(!w)return;
    const strip=document.getElementById('sem-strip'),prevL=strip?strip.scrollLeft:0;
    if(OV.wkExp.has(w))OV.wkExp.delete(w);else OV.wkExp.add(w);
    if(VIEW==='timetable')timetablePage();else overviewPage();
    requestAnimationFrame(()=>{const s=document.getElementById('sem-strip');if(s)s.scrollLeft=prevL});
  }
  else if(a==='sem-scroll'){
    const strip=document.getElementById('sem-strip');if(!strip)return;
    const dir=Number(b.dataset.v||0);
    if(dir===0){const now=strip.querySelector('.sem-wk.now');if(now)strip.scrollTo({left:Math.max(0,now.offsetLeft-(strip.clientWidth-now.offsetWidth)/2),behavior:'smooth'})}
    else strip.scrollBy({left:dir*Math.max(280,strip.clientWidth*0.75),behavior:'smooth'});
  }
  else if(a==='tt-proj'){TT.proj=b.dataset.v||'all';timetablePage()}
  else if(a==='tt-settings')ttOpenSettings();
  else if(a==='tt-cls-edit')ttEditClasses();
  else if(a==='tt-cls-import')document.getElementById('tt-imp-file')?.click();
  else if(a==='tt-cls-nyp'){ls.set(OV_CLASSES_KEY,OV_CLASSES);TT.msg='Using the NYP Year 2 Semester 2 classes.';timetablePage()}
  else if(a==='ov-detail'){OV.detail=!OV.detail;ls.set('amlq-ov-detail',OV.detail);if(VIEW==='timetable')timetablePage();else overviewPage()}
  else if(a==='ov-pending'){OV.pending=!OV.pending;ls.set('amlq-ov-pending',OV.pending);if(VIEW==='timetable')timetablePage();else overviewPage()}
  else if(a==='ov-open-det'){ovDetailPage(b.dataset.v,b.dataset.pid||(tkPid()||'aml'),VIEW)}
  else if(a==='ov-quick-done'){const pid=b.dataset.pid||(tkPid()||'aml'),id=b.dataset.v,ev=ovLoadProj(pid).find(x=>x.id===id);if(!ev)return;const toDone=!ovIsDone(ev);
    const run=()=>{const y=scrollY;ovSaveProj(pid,ovLoadProj(pid).map(x=>x.id===id?{...x,done:toDone,reopenedAt:toDone?0:Date.now()}:x));if(VIEW==='timetable')timetablePage();else overviewPage();scrollTo({top:y,behavior:'instant'})};
    if(toDone)showModal('Mark as complete?',`“${esc(ev.title)}” will be marked done${OV.pending?' and hidden while Pending is on':''}. You can undo it later.`,'Mark complete',run);else run()}
  else if(a==='ov-det-back'){if(OV_DET.from==='timetable')timetablePage();else overviewPage();window.scrollTo(0,0)}
  else if(a==='ov-det-edit'){
    const isAll=OV_DET.from==='timetable';
    const obj=ovLoadProj(OV_DET.pid).find(x=>x.id===OV_DET.id);
    if(obj){
      if(isAll){TT.edit=obj.id;TT.editPid=OV_DET.pid}else{OV.edit=obj.id}
      ovOpenModal({...obj,_pid:OV_DET.pid},isAll);
    }
  }
  else if(a==='ov-det-del'){
    ovSaveProj(OV_DET.pid,ovLoadProj(OV_DET.pid).filter(x=>x.id!==OV_DET.id));
    if(OV_DET.from==='timetable'){TT.msg='Deleted event.';timetablePage()}else{OV.msg='Deleted event.';overviewPage()}
  }
  else if(a==='ov-chk-del'){
    const idx=Number(b.dataset.v),list=ovLoadProj(OV_DET.pid);
    ovSaveProj(OV_DET.pid,list.map(x=>x.id===OV_DET.id?{...x,checks:(Array.isArray(x.checks)?x.checks:[]).filter((_,i)=>i!==idx)}:x));
    ovDetailPage(OV_DET.id,OV_DET.pid);
  }
  else if(a==='tt-new'){TT.form=true;TT.edit=null;TT.editPid='';TT.prefillDate='';ovOpenModal(null,true)}
  else if(a==='tt-add-wk'){TT.form=true;TT.edit=null;TT.editPid='';TT.prefillDate=b.dataset.v||'';ovOpenModal(null,true)}
  else if(a==='tt-save')ovSaveForm(true);
  else if(a==='tt-cancel')ovCloseModal();
  else if(a==='tt-edit'){
    TT.edit=b.dataset.v;TT.editPid=b.dataset.pid||'';TT.form=false;TT.prefillDate='';
    const obj=ovLoadAll().find(e=>e.id===TT.edit&&(!TT.editPid||e._pid===TT.editPid));
    if(obj)ovOpenModal(obj,true);
  }
  else if(a==='tt-del'){
    const id=b.dataset.v,pid=b.dataset.pid||TT.editPid||(tkPid()||'aml');
    if(!id)return;
    const date=ovLoadProj(pid).find(e=>e.id===id);
    if(!date)return;
    showModal('Delete this date?',`${esc(date.title)} · ${esc(ovNice(date.date))}`,'Delete',()=>{
      ovSaveProj(pid,ovLoadProj(pid).filter(e=>e.id!==id));
      if(TT.edit===id){TT.edit=null;TT.editPid=''}
      TT.msg='Deleted date.';timetablePage();
    },true);
  }
  else if(a==='tt-load-y2s2'){
    const projs=ovAllProjects(),allCur=ovLoadAll();
    const onOverview=VIEW==='overview';
    const fallbackPid=!onOverview&&TT.proj!=='all'?TT.proj:(tkPid()||'aml');
    const byPid=new Map();
    let added=0;
    for(let i=0;i<OV_Y2S2_PRESET.length;i++){
      const p=OV_Y2S2_PRESET[i];
      if(allCur.some(e=>ovSameEvent(e,p)))continue;
      const code=(p.title.split(/\s+/)[0]||'').toLowerCase();
      const match=projs.find(pr=>pr.name.toLowerCase()===code||pr.id.toLowerCase()===code||pr.name.toLowerCase().startsWith(code+' ')||pr.name.toLowerCase().includes('('+code+')'));
      const pid=match?match.id:fallbackPid;
      if(!byPid.has(pid))byPid.set(pid,ovLoadProj(pid));
      byPid.get(pid).push({id:(Date.now()+i).toString(36)+Math.random().toString(36).slice(2,6),...p});
      added++;
    }
    for(const [pid,arr] of byPid.entries())ovSaveProj(pid,arr);
    if(!ovW1())ls.set('amlq-sem-w1',OV_Y2S2_START);
    const message=added?`Loaded ${added} Y2S2 Sem 4 schedule items across your projects.`:'All Y2S2 Sem 4 schedule items are already on your timetables.';
    if(onOverview){OV.msg=message;overviewPage()}else{TT.msg=message;timetablePage()}
  }
  else if(a==='overview'){overviewPage();window.scrollTo(0,0)}
  else if(a==='ov-todo'){if(trackerUser()){TK.tab='todo';trackerPage();window.scrollTo(0,0)}}
  else if(a==='ov-save')ovSaveForm();
  else if(a==='help-open'){helpPage('guide');window.scrollTo(0,0)}
  else if(a==='help-tab'){helpPage(['new','fb'].includes(b.dataset.v)?b.dataset.v:'guide');window.scrollTo(0,0)}
  else if(a==='ov-cal'){const pk=document.getElementById('ov-dpick');if(pk){const d=ovParseDate(document.getElementById('ov-date')?.value||'');if(d)pk.value=d;try{pk.showPicker()}catch(e){pk.focus();pk.click()}}}
  else if(a==='ov-review-date'){
    const it=OV.imp?.list[Number(b.dataset.v)],conflict=it&&ovImportConflict(it);
    if(!conflict)return;
    it.dtxt=ovNice(b.dataset.keep?conflict.old:conflict.date);
    const field=app.querySelector(`[data-ovi="${Number(b.dataset.v)}"][data-f="date"]`);
    field.value=it.dtxt;
    field.focus();
    ovUpdateImport();
  }
  else if(a==='ov-imp-add')ovImpAdd();
  else if(a==='ov-imp-csv')ovCsvExport(true);
  else if(a==='ov-export-csv')ovCsvExport();
  else if(a==='ov-use-printed-date'){
    const input=app.querySelector('#ov-w1');
    if(input&&OV.imp?.suggested){
      input.value=ovNice(OV.imp.suggested);
      input.dispatchEvent(new Event('input',{bubbles:true}));
      input.focus();
      b.parentElement.hidden=true;
    }
  }
  else if(a==='ov-imp-ai')ovImpAI();
  else if(a==='ov-imp-cancel'){OV.imp?.notice?.element.remove();OV.imp=null;if(VIEW==='timetable')timetablePage();else overviewPage()}
  else if(a==='lf-pick-projs')lfPickProjectsFolder();
  else if(a==='lf-reopen-projs')lfReopenProjectsFolder();
  else if(a==='lf-create-projs')lfCreateProjectsFromFolder();
  else if(a==='lf-proj-close'){LF.projPanel=false;projects()}
  else if(a==='lf-copy-proj')lfCopyPath(LF_DEF_PROJ_PATH,'proj');
  else if(a==='lf-link-one')lfLinkSingleProject(b.dataset.v);
  else if(a==='lf-tt-unlink'){
    showModal('Unlink timetable folder?','Previously imported dates will stay in your timetable.','Unlink',async()=>{
      const saved=await lfSaveHandle('timetable-dir',null);
      if(saved){
        Object.assign(LF,{ttDir:null,ttName:'',ttFiles:[],ttPanel:false});
        ls.del('amlq-lf-tt-name');
      }
      TT.msg=saved?'Timetable folder unlinked.':'Could not unlink the timetable folder.';
      if(VIEW==='timetable')timetablePage();
    });
  }
  else if(a==='lf-tt-pick')lfPickTimetableFolder();
  else if(a==='lf-tt-open')lfScanTimetableFolder();
  else if(a==='lf-tt-close'){LF.ttPanel=false;timetablePage()}
  else if(a==='lf-tt-impsel'){
    const idxs=[...document.querySelectorAll('[data-lf-ttf]:checked')].map(el=>Number(el.dataset.lfTtf));
    if(!idxs.length){TT.msg='Select at least one file to import.';timetablePage();return}
    lfImportTimetableFiles(idxs);
  }
  else if(a==='lf-tt-impall')lfImportTimetableFiles(null);
  else if(a==='lf-tt-impone')lfImportTimetableFiles([Number(b.dataset.v)]);
  else if(a==='lf-copy-tt')lfCopyPath(LF_DEF_TT_PATH,'tt');
  else if(a==='lf-tk-open')lfOpenTrackerFromFolder(false);
  else if(a==='lf-tk-pick')lfOpenTrackerFromFolder(true);
  else if(a==='lf-tk-fallback')lfChooseTrackerFolder();
  else if(a==='lf-tk-close'){LF.tkPanel=false;LF.tkMsg='';LF.tkFallback=false;trackerPage()}
  else if(a==='lf-tk-build')lfBuildTrackerPreview();
  else if(a==='lf-tk-skip-ai')LF.tkBuildAI?.abort();
  else if(a==='ov-new'||a==='ov-add-wk'){
    const scope=OV.allProjs?TT:OV;
    scope.edit=null;scope.prefillDate=b.dataset.v||'';
    if(OV.allProjs)TT.editPid='';
    ovOpenModal(null,!!OV.allProjs);
  }
  else if(a==='ov-view'){
    const v=b.dataset.v;
    if(OV.allProjs||v==='week')ls.set('amlq-ov-class-week',v==='week');
    if(v!=='week'){OV.view=v==='today'?'today':'sem';ls.set('amlq-ov-view',OV.view)}
    overviewPage();
  }
  else if(a==='ov-all-toggle'){OV.allProjs=!OV.allProjs;overviewPage();app.querySelector('[data-a=ov-all-toggle]')?.focus({preventScroll:true})}
  else if(a==='ov-switch')switchOverviewProject(b.dataset.v);
  else if(a==='ov-open-quiz'){openScheduledQuiz(true);window.scrollTo(0,0)}
  else if(a==='ov-pick-quiz'||a==='ov-pick-tracker')ovChooseProject(a==='ov-pick-quiz'?'quiz':'tracker');
  else if(a==='ov-mode'){OV.mode=b.dataset.v==='list'?'list':'weeks';ls.set('amlq-ov-mode',OV.mode);overviewPage();app.querySelector('.sem-view-acts [aria-pressed="true"]')?.focus({preventScroll:true})}
  else if(a==='ov-load-y2s2'){
    const cur=ovLoad(),owned=ovLoadAll().filter(e=>e._projectId===(tkPid()||'aml'));
    const filtered=OV_Y2S2_PRESET.filter(p=>ovBelongsToProject(p,PNAME));
    const add=filtered.filter(p=>!owned.some(e=>ovSameEvent(e,p))).map((p,i)=>({id:(Date.now()+i).toString(36)+Math.random().toString(36).slice(2,6),...p}));
    if(!ovW1())ls.set('amlq-sem-w1',OV_Y2S2_START);
    if(add.length){ovSave([...cur,...add]);OV.msg=`Loaded ${add.length} ${esc(PNAME)} schedule item${add.length===1?'':'s'}.`}
    else OV.msg=`All ${PNAME} schedule items are already on this timeline.`;
    overviewPage();
  }
  else if(a==='ov-cancel')ovCloseModal();
  else if(a==='ov-edit'){
    const pid=b.dataset.pid||(tkPid()||'aml');
    const obj=ovLoadProj(pid).find(e=>e.id===b.dataset.v);
    if(obj)ovEditEvent(obj,pid,true);
  }
  else if(a==='ov-del'||a==='ov-clearpast'||a==='ov-clearall'){
    const matches=e=>a==='ov-del'?e.id===b.dataset.v:a==='ov-clearall'||ovIn(e.date)<0;
    const pid=b.dataset.pid||(tkPid()||'aml');
    const dates=(a==='ov-del'?ovLoadProj(pid).map(e=>({...e,_pid:pid})):
      ovLoadAll().filter(e=>e._projectId===pid)).filter(matches);
    if(!dates.length)return;
    const title=a==='ov-del'?'Delete this date?':a==='ov-clearall'?'Delete all dates?':'Delete past dates?';
    const detail=a==='ov-del'?`${esc(dates[0].title)} · ${esc(ovNice(dates[0].date))}`:`${dates.length} date${dates.length===1?'':'s'} will be deleted.`;
    const bySource=new Map();
    for(const {id,_pid} of dates){
      if(!bySource.has(_pid))bySource.set(_pid,new Set());
      bySource.get(_pid).add(id);
    }
    showModal(title,detail,'Delete',()=>{
      for(const [source,ids] of bySource)ovSaveProj(source,ovLoadProj(source).filter(e=>!ids.has(e.id)));
      if(dates.some(e=>e.id===OV.edit))OV.edit=null;
      OV.msg=`Deleted ${dates.length} date${dates.length===1?'':'s'}.`;
      overviewPage();
    },true);
  }
  else if(a==='ov-jump'){
    if(OV.view!=='sem'||OV.allProjs&&ls.get('amlq-ov-class-week',false)){if(OV.allProjs)ls.set('amlq-ov-class-week',false);OV.view='sem';ls.set('amlq-ov-view','sem');overviewPage()}
    document.getElementById('ov-tl')?.scrollIntoView({behavior:'smooth',block:'start'});
  }
  else if(a==='story-open'){storySelect()}
  else if(a==='anime-hub'){gamesPage();window.scrollTo(0,0)}
  else if(a==='anime-play'){guessAction('guess-mode',{dataset:{v:'scene'}})}
  else if(a==='manga'){mangaPage();window.scrollTo(0,0)}
  else if(a==='upd-auto'){const next=!updAutoOn();ls.set(UPD_AUTO_KEY,next);if(next&&UPD.ready)startUpdateAuto();else{stopUpdateAuto();syncUpdatePop()}if(VIEW==='settings')settings()}
  else if(a.startsWith('mg-')){mangaAction(a,b)}
  else if(a==='swf-folder-tab'&&VIEW==='bonus-quiz'&&SWF_TAB==='folder'&&!bonusQuiz.run&&!bonusQuiz.pending){
    const next=b.dataset.v==='saved'?'saved':'choose';
    if(awFolderTab!==next){awFolderTab=next;bonusQuiz.error='';smartWatchPage()}
  }
  else if(a==='swf-tab'){
    const next=['downloads','link','library','watch'].includes(b.dataset.v)?b.dataset.v:'folder';
    if(next===SWF_TAB)return;
    const returningToBrowse=next==='link'&&awLinkPageActive();
    awRememberBrowsePosition();
    if(awLinkPageActive()&&awEpisodePlayer){
      const video=awEpisodePlayer.node;
      AW.watchResume={key:awEpisodePlayer.key,time:video.currentTime,paused:video.paused};
      awRememberWatch();
      awParkWatchPlayer();
    }
    SWF_TAB=next;
    bonusQuiz.error='';smartWatchPage();
    if(next!=='link')window.scrollTo(0,0);
    const source=AW_WATCH_PROVIDERS[AW.browseSource];
    const card=returningToBrowse&&source&&[...app.querySelectorAll('.aw-hc-card[data-a="aw-browse-play"]')]
      .find(button=>source.card(Number(button.dataset.v))?.url===AW.videoInput);
    (card||app.querySelector('[role="tab"][data-a="swf-tab"][aria-selected="true"]'))?.focus({preventScroll:true});
  }
  else if(a.startsWith('aw-')){awAction(a,b)}
  else if(a.startsWith('arc-')){arcOpen(a.slice(4))}
  else if(a==='char-play'){guessAction('guess-mode',{dataset:{v:'char'}})}
  else if(a==='live-copylink'&&liveGame){navigator.clipboard?.writeText(liveJoinURL(liveGame.code)).then(()=>{b.textContent='Link copied';setTimeout(()=>{if(b.isConnected)b.textContent='Copy join link'},1500)},()=>{})}
  else if(a.startsWith('restricted-anime'))restrictedAnimeAction(a,Number(b.dataset.v));
  else if(a==='web-quiz'){webQuizPage();window.scrollTo(0,0)}
  else if(a==='web-generate')generateWebQuiz();
  else if(a.startsWith('guess')){guess.focus=/^guess-(pick|zoom|next|again)$/.test(a);guessAction(a,b)}
  else if(a==='web-dest'){webQuiz.newProj=b.dataset.v==='new';webQuizPage()}
  else if(a==='live-song'&&liveGame?.room?.host===SY.user?.uid&&!liveGame.asPlayer){if(liveAudio){liveAudio.currentTime=0;liveAudio.play().catch(()=>{})}else liveAudioSync(liveGame?.room)}
  else if(a==='live-src'&&liveGame){liveGame.code=document.getElementById('live-code')?.value||liveGame.code;liveGame.nickname=document.getElementById('live-name')?.value??liveGame.nickname;const si=document.getElementById('live-series');if(si)liveGame.series=si.value;liveGame.src=['scene','song','char','mix'].includes(b.dataset.v)?b.dataset.v:'lab';liveGame.status='';drawLiveGame()}
  else if(a==='live-lab'&&liveGame){
    const v=b.dataset.v,L=liveGame.labs||[];
    liveGame.code=document.getElementById('live-code')?.value||liveGame.code;liveGame.nickname=document.getElementById('live-name')?.value??liveGame.nickname;
    liveGame.labs=!v?[]:L.includes(v)?L.filter(x=>x!==v):[...L,v];liveGame.status='';drawLiveGame();
  }
  else if(a==='live-host'||a==='live-resume')startLiveGame(a.slice(5));
  else if(a==='live-join')guestJoin();
  else if(a==='live-invite-cancel'){
    closeLiveGame();GUEST=false;
    if(signedUser())home();else gate();
  }
  else if(a==='live-next'||a==='live-answer'||a==='live-reveal')liveRoomAction(a.slice(5),Number(b.dataset.choice));
  else if(a==='live-end'&&liveGame?.room){showModal('End this game for everyone?','','End game',()=>liveRoomAction('end'),true)}
  else if(a==='live-leave'&&liveGame){showModal('Leave this game?','','Leave',()=>{const g=GUEST;closeLiveGame();if(g)guestStart('');else home()},true,null,'Stay')}
  else if(a==='live-anime'){stopSongPreview();openLiveGame('','anime')}
  else if(a==='live-copy'&&liveGame?.room){
    navigator.clipboard?.writeText(liveGame.code).then(()=>{if(liveGame?.room){liveGame.status='Join code copied.';drawLiveGame()}}).catch(()=>{});
  }
  

  else if(a==='projects'){EDP=null;EDDEL=null;NPT=null;NPFORM=false;MAN=null;NPMSG='';DELP=null;projects();window.scrollTo(0,0)}
  else if(a==='lms-find')findLMStudioModels();
  else if(a==='lms-use'&&LMS_OK){
    const model=document.getElementById('lms-model')?.value;
    if(model){ls.set(PROVS.lmstudio.mkey,model);ls.set(LMS_USE,true);ls.del(STORY_AI);LMS_MSG='Now using '+model+'.';setAI();refreshAI()}
  }
  else if(a==='lms-test')testLMStudio();
  else if(a==='lms-stop'){ls.del(LMS_USE);ls.set(STORY_AI,'online');LMS_MSG='LM Studio is off.';setAI();refreshAI()}
  else if(a==='gsave'){const pv=settingsProvider(),k=((document.getElementById('gkey')||{}).value||'').trim();if(!k){GMSG='Paste the key first.';return settings()}delete DISC[pv];const had=provNow();ls.set(PROVS[pv].key,k);if(!had||had===pv){ls.set(AIKEY,pv);GMSG='Saved. Now using '+PROVS[pv].name+'. Testing it…'}else GMSG='Saved. Choose Select '+PROVS[pv].name+' to use it.';SETP=pv;setAI();settings();if(provNow()===pv)gtest()}
  else if(a==='ai-unf'){ls.set(AI_UNF,!aiUnfiltered());settings()}
  else if(a==='guse'){const pv=settingsProvider();ls.del(LMS_USE);ls.set(AIKEY,pv);setAI();GMSG='Now using '+PROVS[pv].name+'.';refreshAI()}
  else if(a==='gtest'){GMSG='Testing…';settings();gtest(settingsProvider())}
  else if(a==='gdel'){const pv=settingsProvider();ls.del(PROVS[pv].key);setAI();GMSG='Key removed.'+(SAMPLE?' Now using '+AINAME+'.':'');refreshAI()}
  else if(a==='backup'){backup()}
  else if(a==='auto-bak-now'){void runDailyAutoBackup(true)}
  else if(a==='auto-bak-freq'){saveAutoBakCfg({freq:b.dataset.v});settings()}
  else if(a==='auto-bak-days'){saveAutoBakCfg({keepDays:Number(b.dataset.v)||30});settings()}
  else if(a==='auto-bak-dl'){void autoBakAction(b.dataset.v,'dl')}
  else if(a==='auto-bak-rest'){void autoBakAction(b.dataset.v,'rest')}
  else if(a==='auto-bak-del'){void autoBakAction(b.dataset.v,'del')}
  else if(a==='nt-ai-sync'){void ntPickAiDir()}
  else if(a==='install-app')installLockInLah();
  else if(a==='feat'){featPick(b.dataset.v)}
  else if(a==='feat-save'){Object.assign(FEAT,FEAT_WAIT);ls.set(FEATS,FEAT);ls.set('amlq-settab','features');location.reload()}
  else if(a==='feat-cancel'){FEAT_WAIT={};featDraw();document.getElementById('feat-search')?.focus({preventScroll:true})}
  else if(a==='feat-settings'){SETTAB='features';ls.set('amlq-settab','features');settings();window.scrollTo(0,0)}
  else if(a==='ai-settings'){SETTAB='ai';ls.set('amlq-settab','ai');settings();window.scrollTo(0,0)}
  else if(a==='conn-settings'){SETTAB='connections';ls.set('amlq-settab','connections');settings();window.scrollTo(0,0)}
  else if(a==='conn-copy'){const u=b.dataset.v||'';if(u){navigator.clipboard?.writeText(u).catch(()=>{});const prev=b.textContent;b.textContent='Copied ✓';setTimeout(()=>{if(b.isConnected)b.textContent=prev},1500)}}
  else if(a==='conn-search-key'){const s=document.getElementById('ggg-connection-settings');if(s){s.hidden=!s.hidden;const d=s.querySelector('details');if(d)d.open=true;if(!s.hidden)s.querySelector('input')?.focus();}}
  else if(a==='conn-push-sync'){if(typeof ntSyncBackgroundPush==='function'){ntSyncBackgroundPush(true).then(r=>fileResult('Background Push',r?.ok?`Connected! Synced ${r.count} reminder${r.count===1?'':'s'}.`:'Could not sync push right now.'))}}
  else if(a==='privacy-policy')openPrivacyPolicy();
  else if(a==='rules-open')openPrivacyPolicy('#privacy-rules');
  else if(a==='agree-young')underAge();
  else if(a==='usage-choice'){const on=!AGREE.usage();ls.set('amlq-usage-ok',on);b.setAttribute('aria-pressed',String(on));b.classList.toggle('on',on);b.textContent=on?'Usage counts: on':'Usage counts: off'}
  else if(a==='media-recheck'){b.disabled=true;b.textContent='Checking…';adminCheck().then(()=>{const v=VIEW;if(v==='anime-watch')animeWatchPage();else if(v==='manga')mangaPage()})}
  else if(a==='cls-notif')void clsNotifToggle();
  else if(a==='timeline-reminders')setTimelineReminders(!(ls.get(REMINDERS,false)&&Notification.permission==='granted'));
  else if(a==='see-login'){AUTH_SCREEN.mode='login';gate();window.scrollTo(0,0)}
  else if(a==='syncin'){
    if(VIEW!=='gate'&&signedOutVisitor()){sessionStorage.removeItem('rq-guest');gate();window.scrollTo(0,0);return} /* the sign-in page asks the age and rules question first */
    const box=document.querySelector('.auth-actions');
    if(box?.querySelector('[data-agree]')&&!agreeSave(box)){syncStatus('Tick the first box to continue.');box.querySelector('[data-agree]').focus();return}
    syncSignIn()}
  else if(a==='syncin-switch'){showModal('Switch Google account?','Switching accounts will sign you out of this session and replace local data with the other account.','Switch account',()=>syncSignIn({selectAccount:true}),true)}
  else if(a==='syncin-redir'){syncSignIn({useRedirect:true})}
  else if(a==='guest-join'){guestJoin()}
  else if(a==='guest-leave'){guestStart('')}
  else if(a==='syncout'){showModal('Sign out of LockInLah?','Your synced progress is saved to your Google account. You will need to sign in again on this device.','Sign out',()=>syncSignOut(),true)}
  else if(a==='auth-screen'){
    AUTH_SCREEN.mode=b.dataset.v==='register'?'register':'login';gate();
    app.querySelector('[data-a="auth-screen"][aria-pressed="true"]')?.focus({preventScroll:true});
  }
  else if(a==='auth-retry'&&AUTH_SCREEN.user)checkAppRegistration(AUTH_SCREEN.user)
  else if(a==='admin'||a==='adm-load'){if(a==='adm-load'){ADM_USE.rows=null;FBA.rows=null}adminLoad();if(a==='admin')window.scrollTo(0,0)}
  else if(a==='adm-feat'){
    const feature=ADMIN_FEATURES.find(f=>f.key===b.dataset.v);
    if(!ISADMIN||!feature||(feature.manager&&!ANIME_MANAGER))return;
    ls.set(featKey(feature.key),!feat(feature.key));
    adminPage();app.querySelector(`[data-a="adm-feat"][data-v="${feature.key}"]`)?.focus({preventScroll:true});
  }
  else if(a==='adm-copy-rules'){
    fetch('./backend/database/firestore.rules',{cache:'no-store'}).then(r=>r.ok?r.text():Promise.reject()).then(text=>navigator.clipboard.writeText(text)).then(()=>{b.textContent='Copied'},()=>{b.textContent='Could not copy'});
  }
  else if(a==='adm-open-page'){openNavPage(b.dataset.v)}
  else if(a==='adm-tab'){
    if(b.dataset.v==='bonus-videos'&&!bonusLibraryOwner())return;
    if(['links','retention'].includes(b.dataset.v)&&accountRole()!=='superadmin')return;
    if(ADM.tab!==b.dataset.v){ADM.accountPage=0;ADM.accountQuery=''}
    ADM.tab=b.dataset.v;adminPage();
  }
  else if(a==='uq-cover-save'||a==='uq-cover-reset')saveUnlimitedCover(a==='uq-cover-reset')
  else if(a==='adm-registration'){
    const name=b.closest('.adm-row')?.querySelector('b')?.textContent||'this user';
    showModal('Remove registration?',`Remove the site registration for ${esc(name)}? Their projects and progress stay saved and can be restored when they sign in with the same Google account.`,
      'Remove registration',()=>removeAppRegistration(b.dataset.uid),true);
  }
  else if(a==='adm-catalog-access'){openAdminCatalogAccess(b)}
  else if(a==='adm-media'){
    const uid=b.dataset.uid;if(!ISADMIN||!uid)return;const on=!ADM.viewers?.has(uid);const {fs,db}=SY;
    (async()=>{try{const ref=fs.doc(db,'mediaViewers',uid);if(on)await fs.setDoc(ref,{by:SY.user.uid});else await fs.deleteDoc(ref);ADM.viewers=ADM.viewers||new Set();on?ADM.viewers.add(uid):ADM.viewers.delete(uid);ADM.msg=on?'Media access turned on for this user.':'Media access turned off for this user.'}catch(e){ADM.msg='Could not change access: '+(e.code||e.message)}adminPage()})();
  }
  else if(a==='adm-set'){const on=b.dataset.v==='1',name=b.closest('.adm-row')?.querySelector('b')?.textContent||'this user';showModal(on?'Make admin?':'Remove admin?',on?esc(name)+' will be able to see every user and change admins.':esc(name)+' will become a normal user.',on?'Make admin':'Remove admin',()=>adminSet(b.dataset.uid,on),!on)}
  else if(a==='sync-delete'){if(!delOk())return;showModal('Delete your account?','All your projects, answers, settings and leaderboard score on this site will be deleted from the cloud and this device. <b>This can’t be undone.</b> Google will ask you to confirm.','Delete forever',()=>syncDeleteAccount(),true)}
  else if(a==='syncnow'){if(SY.user){syncStatus('Syncing…');syncStart()}}
  else if(a==='settings'){settings();window.scrollTo(0,0)}
  else if(a==='quiz-timer-set'){ls.set(TIMER_KEY,+b.dataset.v||0);settings();const st=document.getElementById('quiz-timer-status');if(st)st.textContent=+b.dataset.v?`Saved: ${b.dataset.v} seconds per question.`:'Timer off for new quizzes.'}
  else if(a==='nt-open'){ntOpenModal()}
  else if(a==='notes-open'){NT_PAGE.showHistory=false;notePage();window.scrollTo(0,0)}
  else if(a==='note-new'){ntOpenEditModal()}
  else if(a==='note-open'){notePage();window.scrollTo(0,0)}
  else if(a==='km-pair'){kmOpenPairModal()}
  else if(a==='km-pair-2'){kmSelected=1;kmOpenPairModal()}
  else if(a==='theme-custom-reset'){
    ls.set(THEME_CUSTOM_KEY,{accent:'#7c9cff',bg:'#0f1320',text:''});
    ls.set(THEME_KEY,'custom');applyTheme();settings();
  }
  else if(a==='feat-cfg'){openFeatureConfigModal(b.dataset.v)}
  else if(a==='fsync-on'){ls.set('amlq-folder-sync-on',b.dataset.v==='1');settings()}
  else if(a==='fsync-ms'){ls.set('amlq-folder-sync-ms',Number(b.dataset.v)||86400000);settings()}
  else if(a==='revi-mem')void window.reviMemory?.panel();
  else if(a==='chat-ret'){ls.set(CHAT_RETENTION,+b.dataset.v||0);expireChatHistory();settings()}
  else if(a==='quiz-timer-save'){
    const input=document.getElementById('quiz-timer-input'),status=document.getElementById('quiz-timer-status');
    const seconds=Number(input.value);
    if(!input.value||!Number.isInteger(seconds)||(seconds!==0&&(seconds<5||seconds>600))){status.textContent='Enter 0 or a whole number from 5 to 600.';return}
    ls.set(TIMER_KEY,seconds);status.textContent=seconds?`Saved: ${seconds} seconds per question.`:'Timer off for new quizzes.';
  }
  else if(a==='profile'){profile();window.scrollTo(0,0)}
  else if(a==='profile-edit'){profileDraft={name:profileDetails().name};PF.menu=false;PF.msg='';profile();const n=document.getElementById('profile-name');n?.focus();n?.select()}
  else if(a==='profile-cancel'){profileDraft=null;profile()}
  else if(a==='profile-save'&&profileDraft){
    const pd=profileDetails();saveProfileDetails(profileDraft.name.trim(),pd.photo,pd.noPhoto);
    profileDraft=null;PF.msg='';profile();
  }
  else if(a==='pf-photo'&&!PF.busy){PF.menu=!PF.menu;PF.msg='';profile();if(PF.menu)app.querySelector('.pf-menu [role=menuitem]')?.focus()}
  else if(a==='pf-view'){PF.menu=false;PF.view=true;profile()}
  else if(a==='pf-view-close'){PF.view=false;profile()}
  else if(a==='pf-remove'&&!PF.busy){PF.menu=false;saveProfileDetails(profileDetails().name,'',true);PF.msg='Photo removed.';profile()}
  else if(a==='pf-google'&&!PF.busy){PF.menu=false;saveProfileDetails(profileDetails().name,'',false);PF.msg='Using your Google photo.';profile()}
  else if(a==='leaderboard')leaderboard(b.dataset.v);
  else if(a==='board-share')shareSprintScore();
  else if(a==='board-show'&&sprintBoard&&!sprintBoard.busy){ls.del(BOARD_OFF);const board=sprintBoard;refreshSprintBoard(board,()=>boardsPush(true),'You are back on the leaderboards.')}
  else if(a==='board-remove'&&sprintBoard&&!sprintBoard.busy){
    const board=sprintBoard;ls.set(BOARD_OFF,true);
    refreshSprintBoard(board,()=>Promise.all(Object.keys(BOARDS).map(k=>sprintBoardApi(k)?.remove().catch(()=>{}))),'You are hidden from all leaderboards.');
  }
  else if(a==='bkimp'){const i=document.getElementById('bkfile');if(i)i.click()}
  else if(a==='ai-export'){aiExport()}
  else if(a==='ai-mistakes'){FEAT.ai&&SAMPLE?mistakesToChat():aiExport()}
  else if(a==='imp'){const i=document.getElementById('impfile');if(i)i.click()}
  else if(a==='edsave'){edSave()}
  else if(a==='ownl-cat'){OWNL.cat=b.dataset.v;adminPage()}
  else if(a==='ownl-copy'){const m=document.getElementById('own-msg');navigator.clipboard?.writeText(b.dataset.v).then(()=>{if(m)m.textContent='Link copied.';b.textContent='✓';setTimeout(()=>{b.textContent='⧉'},1200)},()=>{if(m)m.textContent='Could not copy.'})}
  else if(a==='edsave-quiz'){edSaveQuiz()}
  else if(a==='ed-tk'){const d=tkLoad();if(d.people.some(x=>x.id===b.dataset.v)){d.cur=b.dataset.v;tkSave(d,null)}EDP=null;TK.form='edit';TK.list=false;TK.imp=false;trackerPage();window.scrollTo(0,0)}
  else if(a==='fb-kind'){FB.kind=b.dataset.v;FB.text=document.getElementById('fb-text')?.value||FB.text;helpPage()}
  else if(a==='fb-send'){fbSend()}
  else if(a==='fb-status'){fbUpdate(b.dataset.id,{status:b.dataset.v})}
  else if(a==='fb-note'){const id=b.dataset.id,r=(FBA.rows||[]).find(x=>x.id===id);let v=r?.note||'';showModal('Reply to sender',`They see this under their report. Leave empty to clear.<textarea id="fb-note-in" maxlength="500" rows="4" style="width:100%;margin-top:10px;font:inherit">${esc(v)}</textarea>`,'Save',()=>fbUpdate(id,{note:v.trim().slice(0,500)}));const t=document.getElementById('fb-note-in');if(t){t.addEventListener('input',()=>v=t.value);t.focus()}}
  else if(a==='fb-del'){const id=b.dataset.id;showModal('Delete this feedback?','This cannot be undone.','Delete',()=>fbDelete(id),true)}
  else if(a==='fb-filter'){FBA.filter=b.dataset.v;adminPage()}
  else if(a==='fb-kindf'){FBA.kind=b.dataset.v;adminPage()}
  else if(a==='fb-reload'){FBA.rows=null;fbAdminLoad()}
  else if(a==='fb-copy'){fbCopy()}
  else if(a==='edcopy'){amlCopy()}
  else if(a==='ov-rename'){ovRename()}
  else if(a==='edback'){EDP=null;EDDEL=null;EDMSG='';projects();window.scrollTo(0,0)}
  else if(a==='tdn'){EDDEL=null;projects()}
  else if(a==='obs-open'){obsidianOpen();window.scrollTo(0,0)}
  else if(a?.startsWith('obs-'))obsidianAction(a,b.dataset.v);
  else if(a==='lf-one-proj')lfCreateProjectsFromFolder(true);
  else if(a==='npnew'){NPFORM=true;NPT=null;MAN=null;NPMSG='';NPSEL=[];NP_METHOD='';NPNAME='';NPFOCUS='';NPRETRY=false;projects();window.scrollTo(0,0)}
  else if(a==='npgo'){createProj()}
  else if(a==='np-rm'){NPSEL.splice(+b.dataset.v,1);npCount()}
  else if(a==='np-clear'){NPSEL=[];npCount()}
  else if(a==='np-method'&&!NPBUSY){
    NP_METHOD=b.dataset.v;
    app.querySelectorAll('[data-a=np-method]').forEach(button=>{
      const chosen=button.dataset.v===projectMethod();
      button.classList.toggle('on',chosen);button.setAttribute('aria-pressed',chosen);
    });
    document.getElementById('np-method-note').textContent=projectMethodNote();
    const pv=document.getElementById('np-privacy');if(pv)pv.textContent='🔒 '+npPrivacy();npCount();
    app.querySelector('[data-a=npgo]').textContent=projectSubmitLabel(NPT);
  }
  else if(a==='manadd'){manAdd()}
  else if(a==='manskip'&&MAN){const source=MAN.srcs[MAN.part];if(source.group)source.group.skipped=true;MAN.skipped.push(MAN.srcs[MAN.part].name);manNext('Skipped "'+MAN.srcs[MAN.part].name+'".')}
  else if(a==='manback'){if(MAN?.added){const id=MAN.tgt,target=studyTarget(id);MAN=null;if(quizFolderFromQuiz(target))return finishQuizUpload(target,'Questions added.');try{localStorage.setItem(AKEY,JSON.stringify(id))}catch(e){}location.reload();return}MAN=null;NPMSG='';projects()}
  else if(a==='pfcopy'){const done=()=>{const el=document.getElementById('pfcopied');if(el)el.textContent='Copied. Paste it into your AI with your files.'};const fb=()=>{const t=document.getElementById('pfprompt');if(t){t.closest('details').open=true;t.select();try{document.execCommand('copy');done()}catch(e){}}};if(navigator.clipboard)navigator.clipboard.writeText(PF_PROMPT).then(done,fb);else fb()}
  else if(a==='mancopy'){const done=()=>{const el=document.getElementById('mancopied');if(el)el.textContent='Copied ✓ Now do step 2.'};const fb=()=>{const t=document.getElementById('manprompt');if(t){t.closest('details').open=true;t.select();try{document.execCommand('copy');done()}catch(e){}}};if(navigator.clipboard)navigator.clipboard.writeText(MAN.prompt).then(done,fb);else fb()}
  else if(a==='npcancel'){const fromQuiz=quizFolderFromQuiz(studyTarget(NPT));NPT=null;NPQUIZ=null;NPFORM=false;MAN=null;NPMSG='';NPSEL=[];NPNAME='';NPFOCUS='';NPRETRY=false;if(fromQuiz)home();else projects();window.scrollTo(0,0)}
  else if(a==='delno'){DELP=null;projects()}
  else if(a==='check'){const q=BY[S.ids[S.i]];if(S.sel===null||(MULTI(q)&&!S.sel.length))return;record(checkSelected(q))}
  else if(a==='checkCode'&&S&&isCodeQ(BY[S.ids[S.i]])){
    const q=BY[S.ids[S.i]],code=document.getElementById('ta')?.value||'';
    if(!normalizeCode(code)||S.res[q.id])return;
    S.draft=code;
    (S.codeAnswers??={})[q.id]=code;
    record(normalizeCode(code)===normalizeCode(q.a));
  }
  else if(a==='next'){
    if(S.unlimited&&S.i+1>=S.ids.length){
      const pool=shuffle((S.uPool||[]).slice()).filter(id=>BY[id]);
      if(pool.length){
        const nextId=pool.find(id=>id!==S.ids[S.i])||pool[0];
        S.ids.push(nextId);
        const q=BY[nextId];if(q?.t==='m')S.ord[nextId]=shuffle(q.o.map((_,i)=>i));
        delete S.res[nextId];
      }
    }
    S.i++;S.sel=null;S.shown=false;S.draft='';save();quiz();window.scrollTo(0,0);
  }
  else if(a==='q-deep')qLoadDeep();
  else if(a==='grade-answer')gradeAnswer();
  else if(a==='show'){const t=document.getElementById('ta');S.draft=t?t.value:'';S.shown=true;save();const q=BY[S.ids[S.i]];if(!S.draft.trim())record(false);else if(looksLikeCode(q.a)&&!hasProse(q.a)&&compareCode(S.draft,q.a).exact)record(true);else quiz()}
  else if(a==='ask'){ask()}
  else if(a==='undo'){const u=ls.get(bankKey()+':undo',null);if(u){P=u;ls.del(bankKey()+':undo');save()}home()}
  else if(a==='qprev'){goQ(S.i-1)}
  else if(a==='qnext'){goQ(S.i+1)}
  else if(a==='genPlay'){start(ordr(aiIds()))}
  else if(a==='trk-tab'){TRK=b.dataset.v;app.querySelectorAll('[data-trk]').forEach(p=>p.hidden=p.dataset.trk!==TRK);app.querySelectorAll('[data-a=trk-tab]').forEach(c=>{const on=c.dataset.v===TRK;c.classList.toggle('on',on);c.setAttribute('aria-selected',on)})}
  else if(a==='genWrong'){const w=aiIds().filter(id=>P[id]&&P[id].r==='w');if(w.length)start(ordr(w))}
  else if(a==='genDel'){GENDEL=true;home()}
  else if(a==='genDelNo'){GENDEL=false;home()}
  else if(a==='genDelYes'){
    const ids=aiIds(),remove=new Set(ids);
    clearQuestionChats(KEY,ids);
    for(let i=B.length-1;i>=0;i--)if(remove.has(B[i].id)){delete BY[B[i].id];delete P[B[i].id];B.splice(i,1)}
    ls.set(bankKey()+':gen',B.filter(q=>q.g));
    if(S&&!S.ids.every(id=>BY[id]))S=null;
    GENDEL=false;GENMSG='';save();home();
  }
  else if(a==='grade-flip'){const id=S.ids[S.i],p=P[id],ok=S.res[id]!=='c';if(S.res[id]&&p){S.res[id]=p.r=ok?'c':'w';p.ok=Math.max(0,Math.min(p.n,p.ok+(ok?1:-1)));save();quiz()}}
  else if(a==='gc')record(true);else if(a==='gw')record(false);
  else if(a==='retryWrong'){start(ordr(S.ids.filter(id=>S.res[id]==='w')),S.mode)}
  else if(a==='retryAll'){start(S.mode==='test2'?S.ids:ordr(S.ids),S.mode)}
  else if(a==='newSet'){start(buildMode(S.mode),S.mode)}
});
document.addEventListener('dragover',e=>{const d=e.target.closest?.('#npdrop');if(d){e.preventDefault();d.classList.add('over')}});
document.addEventListener('dragleave',e=>{const d=e.target.closest?.('#npdrop');if(d&&!d.contains(e.relatedTarget))d.classList.remove('over')});
document.addEventListener('drop',e=>{const d=e.target.closest?.('#npdrop');if(!d)return;e.preventDefault();d.classList.remove('over');npAdd(e.dataTransfer.files,false)});
document.addEventListener('change',e=>{
  if(e.target.id==='revi-auto')ls.set('rq-revi-auto',e.target.checked);
});
document.addEventListener('change',e=>{if(e.target.dataset?.lmsNow!==undefined&&e.target.value){ls.set(PROVS.lmstudio.mkey,e.target.value);ls.set('rq-revi-auto',false);LMS_MSG='Now using '+mShort(e.target.value)+'.';LMS_WARM=0;setAI();lmsWarm();return refreshAI()}if(e.target.id==='quiz-source-dir')return quizFolderUseInput(e.target);if(e.target.dataset.quizFolderFile!==undefined&&QF.files[+e.target.dataset.quizFolderFile])QF.files[+e.target.dataset.quizFolderFile].checked=e.target.checked;if(e.target.id==='npfiles'||e.target.id==='npdir'){npAdd(e.target.files,e.target.id==='npdir');e.target.value=''}if(e.target.matches('[data-gm=lmstudio]')&&e.target.value){const v=e.target.value,auto=v==='@auto';ls.set('rq-revi-auto',auto);if(!auto)ls.set(PROVS.lmstudio.mkey,v);LMS_WARM=0;setAI();lmsWarm();updAIsel();return}if(e.target.matches('[data-gm]')){const v=e.target.value,mk=(PROVS[e.target.dataset.gm]||PROVS.gemini).mkey;v?ls.set(mk,v):ls.del(mk);GMODEL=null;document.querySelectorAll('[data-gm="'+e.target.dataset.gm+'"]').forEach(x=>{x.value=v});document.querySelectorAll('[data-gmd]').forEach(x=>{x.textContent=MDESC[v]||''});return}if((e.target.id==='impfile'||e.target.id==='bkfile')&&e.target.files[0]){const f=e.target.files[0];e.target.value='';impFile(f)}});
document.addEventListener('input',e=>{if(e.target.id==='askin'){const t=e.target;if(!t.value){t.style.height='';t.style.overflowY='hidden'}else{t.style.height='0px';const h=Math.min(120,Math.max(40,t.scrollHeight));t.style.height=h+'px';t.style.overflowY=t.scrollHeight>120?'auto':'hidden'}if(/https?:\/\/\S/.test(t.value)!==CH_LINK)chAttDraw()}});
app.addEventListener('input',e=>{
  if(e.target.dataset.mix&&mixes[e.target.dataset.mix]){mixes[e.target.dataset.mix][e.target.dataset.mixType]=e.target.value===''?null:Number(e.target.value);return}
  if(e.target.id==='web-topic'){webQuiz.topic=e.target.value;return}
  if(e.target.id==='web-images'){webQuiz.images=e.target.checked;return}
  if(false){
    const value=Number(e.target.value);
    if(laptopMode()){laptopMusic.dragging=true;const d=Number(e.target.max)||0;document.getElementById('music-time').textContent=`${musicTime(value)} / ${musicTime(d)}`;return}
    if(isMusicVideo(musicTrack())){if(youtube.session?.ready)youtube.session.player.seekTo(value,true)}
    else if(Number.isFinite(musicAudio.duration))musicAudio.currentTime=value;
    updateMusicTime();return;
  }
  if(e.target.id==='profile-name'&&profileDraft){profileDraft.name=e.target.value;return}
  if(e.target.id!=='ta'||!S)return;
  S.draft=e.target.value;
  const check=app.querySelector('[data-a="checkCode"]');
  if(check)check.disabled=!normalizeCode(S.draft);
  save();
});
app.addEventListener('change',e=>{
  if(e.target.id==='set-desk-sp'){mobGetDraft().deskSp=e.target.value||'overview';settings();return}
  if(e.target.id==='set-mob-sp'){mobGetDraft().mobSp=e.target.value||'';settings();return}
  if(e.target.id==='set-mob-add'&&e.target.value){
    const d=mobGetDraft();
    if(!d.nav.includes(e.target.value)&&d.nav.length<5){d.nav.push(e.target.value);settings()}
    return;
  }
  if(e.target.id==='chat-retention'){ls.set(CHAT_RETENTION,Number(e.target.value));expireChatHistory()}
  if(e.target.id==='ab-keep-in'){saveAutoBakCfg({keepDays:Math.max(1,Math.min(365,Math.round(Number(e.target.value)||30)))});settings();return}
  if(e.target.id==='quiz-timer-input'){const v=Number(e.target.value),st=document.getElementById('quiz-timer-status');
    if(!Number.isInteger(v)||(v!==0&&(v<5||v>600))){if(st)st.textContent='Enter 0 or a whole number from 5 to 600.';return}
    ls.set(TIMER_KEY,v);settings();const s2=document.getElementById('quiz-timer-status');if(s2)s2.textContent=v?`Saved: ${v} seconds per question.`:'Timer off for new quizzes.'}
  if(e.target.id==='profile-photo')chooseProfilePhoto(e.target.files[0]);
});
document.addEventListener('keydown',e=>{
  if(['music-youtube','music-youtube-name'].includes(e.target.id)&&e.key==='Enter'&&!e.isComposing){e.preventDefault();addYouTube();return}
  if(VIEW==='chess'&&!MODAL&&CH?.hist.length&&e.target.closest?.('.ch-board,.ch-history-list,[data-history-focus]')&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();
    const ply=(CH.viewPly??CH.hist.length)+(e.key==='ArrowLeft'?-1:1);
    chessAction('ch-history',{dataset:{v:ply,historyFocus:e.key==='ArrowLeft'?'prev':'next'}});return;
  }
  if(e.target.id==='calc-input'&&e.key==='Enter'&&!e.isComposing){e.preventDefault();calculatorInput('=');return}
  if(e.target.id==='web-topic'&&e.key==='Enter'&&!e.isComposing){e.preventDefault();webQuiz.topic=e.target.value;generateWebQuiz();return}
  if(e.target.id==='board-name'&&e.key==='Enter'&&!e.isComposing){e.preventDefault();shareSprintScore();return}
  if(e.target.id==='askin'&&e.key==='Enter'&&!e.shiftKey&&!PHONE()){e.preventDefault();ask();return}
  /* quiz keys: 1–9 or A–H pick an option, Enter checks or goes next */
  if(VIEW==='quiz'&&!MODAL&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)&&!e.target.isContentEditable){
    const opts=[...app.querySelectorAll('.opt[data-o]:not([aria-disabled="true"])')],k=e.key.toLowerCase();
    const i=/^[1-9]$/.test(k)?+k-1:/^[a-h]$/.test(k)?k.charCodeAt(0)-97:-1;
    if(i>=0&&opts[i]){e.preventDefault();opts[i].click();return}
    if(e.key==='Enter'&&(e.target===document.body||e.target===app)){const b=[...app.querySelectorAll('button')].find(b=>!b.disabled&&/^(Check answer|Check code|Next|See results|Finish)/.test(b.textContent.trim()));if(b){e.preventDefault();b.click();return}}
  }
  if(MODAL&&e.key==='Escape'){e.stopImmediatePropagation();closeModal();return}
  if(e.key==='Escape'&&document.querySelector('#calc-panel:not([hidden])')){closeCalculator(true);return}
  if(CHATOPEN&&e.key==='Escape'){chatClose();return}
  if(e.target.closest?.('#calc-panel,#chatpanel')||e.ctrlKey||e.metaKey||e.altKey||String(window.getSelection()))return;
  if(VIEW!=='quiz'||!S||S.done||['TEXTAREA','INPUT'].includes(e.target.tagName)||!document.querySelector('.opt,.ans,#ta'))return;
  const q=BY[S.ids[S.i]];if(!q||q.t!=='m')return;
  const k=e.key.toLowerCase(),m={'1':0,'2':1,'3':2,'4':3,a:0,b:1,c:2,d:3};
  if(!S.res[q.id]&&k in m&&m[k]<q.o.length){selOpt(m[k])}
  else if(k==='enter'){e.preventDefault();const btn=document.querySelector('[data-a=check],[data-a=next]');if(btn&&!btn.disabled)btn.click()}
});
