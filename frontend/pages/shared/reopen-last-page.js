function saveTabView(){
  if(VIEW==='gate'||!app.firstElementChild)return;
  const state={view:VIEW,project:KEY,quizSet:quizSetId,account:SY.user?.uid||null,scroll:window.scrollY};
  const code=app.querySelector('.lil-code');
  if(code)state.codeScroll=[code.scrollLeft,code.scrollTop];
  if(VIEW==='home')state.tracker=!!app.querySelector('.question-tracker[open]');
  if(VIEW==='quiz'||VIEW==='result')state.quizMode=S?.mode||'';
  if(VIEW==='review')state.question=RV;
  if(VIEW==='story'){state.storyId=STORY.id;state.storyScreen=STORY.screen}
  if(VIEW==='arcade'&&typeof ARC!=='undefined')state.arcGame=ARC.game||'';
  if(VIEW==='entertainment'&&typeof FUN_CUR_FOLDER==='string')state.funFolder=FUN_CUR_FOLDER;
  if(VIEW==='settings')state.settings={tab:SETTAB,provider:SETP};
  if(VIEW==='leaderboard')state.board=sprintBoard?.kind;
  if(VIEW==='admin')state.adminTab=ADM.tab;
  if(VIEW==='tracker')state.trackerTab=TK.tab;
  if(VIEW==='files')state.files={sel:FX.sel,filter:FX.filter,editMode:FX.editMode,sideOff:FX.sideOff,expanded:FX.expanded};
  if(VIEW==='bonus-quiz'&&bonusQuizOwner()){
    const source=AW.browseSource;
    const catalog=awEpornerCatalogs[source];
    state.smartWatch={tab:SWF_TAB,folderTab:awFolderTab,source,category:catalog?.category,tag:catalog?.tag,race:catalog?.race,query:catalog?.query};
  }
  if(VIEW==='proj')state.projects={edit:EDP,adding:NPT,newProject:NPFORM,method:NP_METHOD,manual:MAN,
    name:document.getElementById('npname')?.value,focus:document.getElementById('npfocus')?.value,
    reply:document.getElementById('manreply')?.value};
  if(VIEW==='chess'&&CH&&!CH.online)state.chess={...CH,anim:null,thinking:false,tickAt:0};
  state.guessRuns=Object.fromEntries(Object.entries(guessRuns).map(([mode,g])=>[mode,{...g,used:[...(g.used||[])],busy:false,loading:false,focus:false}]));
  if(VIEW==='guess')state.guessMode=guess.mode;
  if(VIEW==='webquiz')state.web={topic:webQuiz.topic,images:webQuiz.images,project:webQuiz.project,newProj:webQuiz.newProj,mix:mixes.web};
  if(VIEW==='live'&&liveGame)state.live={code:document.getElementById('live-code')?.value??liveGame.code,joinOnly:liveGame.joinOnly,kind:liveGame.kind,src:liveGame.src,series:liveGame.series,labs:liveGame.labs,
    name:document.getElementById('live-name')?.value??liveGame.nickname,active:!!liveGame.room,collection:liveGame.collection,player:!!liveGame.asPlayer||GUEST,round:liveGame.room?.round,choice:liveGame.choice,submitted:liveGame.submitted};
  if(CHATOPEN)state.chat={selected:CHAT_VIEW,value:document.getElementById('askin')?.value||'',scroll:document.getElementById('chatbody')?.scrollTop||0};
  if(document.querySelector('#calc-panel:not([hidden])'))state.calc=calcState;
  state.timer=!!document.querySelector('#timer-panel:not([hidden])');
  state.music=MUSICOPEN;
  try{sessionStorage.setItem(TAB_VIEW_KEY,JSON.stringify(state))}catch{}
}
addEventListener('pagehide',saveTabView);
addEventListener('beforeunload',saveTabView);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveTabView()});
function canRestoreTab(){
  return tabView?.project===KEY&&tabView.account===(SY.user?.uid||null);
}
function restoreTabLive(saved){
  if(!saved||(!liveAccess()&&(!saved.joinOnly||saved.active)))return false;
  if(SY.user?.isAnonymous)GUEST=true;
  const kind=liveKindFromCode(saved.code)||saved.kind||['school','anime'].find(type=>getLivePlan(type)?.code===saved.code)||'school';
  const savedPlan=getLivePlan(kind);
  openLiveGame(saved.code,kind,{joinOnly:saved.joinOnly||saved.player,nickname:saved.name});
  const game=liveGame;
  if(saved.src)game.src=saved.src;
  if(saved.series)game.series=saved.series;
  if(Array.isArray(saved.labs))game.labs=saved.labs.filter(l=>LN[l]);
  if(saved.name)game.nickname=saved.name;
  if(!saved.active||!/^[A-Z0-9]{6}$/.test(saved.code)){drawLiveGame();return true}
  const fs=SY.fs,uid=SY.user.uid;
  game.busy=true;game.status='Rejoining…';drawLiveGame();
  findLiveRoom(saved.code,saved.collection||(savedPlan?.code===saved.code?savedPlan.collection:null)).then(async ({ref,snapshot,collection})=>{
    const player=saved.player?await fs.getDocFromServer(fs.doc(ref,'players',uid)):null;
    if(liveGame!==game)return;
    const room=snapshot.data();
    if(!room||room.expiresAt?.toMillis?.()<=Date.now()||(saved.player?!player.exists():room.host!==uid))throw new Error('Game expired');
    listenLive(saved.code,!saved.player&&savedPlan?.code===saved.code?savedPlan.bank:null,room,saved.player,collection);
    liveGame.nickname=player?.data()?.name||saved.name;
    if(saved.round===liveGame.room.round&&saved.submitted){liveGame.choice=saved.choice;liveGame.submitted=true}
    drawLiveGame();
  }).catch(()=>{
    if(liveGame!==game)return;
    game.busy=false;game.status='Could not rejoin. Check the game code and try again.';drawLiveGame();
  });
  return true;
}
function restoreGuessRuns(state){
  for(const [mode,g] of Object.entries(guessRuns)){
    const saved=state.guessRuns?.[mode]||(state.guess?.mode===mode?state.guess:null);
    if(!saved)continue;
    const difficulty=Object.hasOwn(SCENE_LEVELS,saved.difficulty)?saved.difficulty:'normal';
    const mediaType=Object.hasOwn(ANIME_MEDIA_MODES,saved.mediaType)?saved.mediaType:'scene';
    const songMedia=Object.hasOwn(SONG_MEDIA,saved.songMedia)?saved.songMedia:'audio';
    const hide=Object.hasOwn(HIDE_STYLES,saved.hide)?saved.hide:mode==='scene'?'tiles':'zoom';
    Object.assign(g,saved,{mode,difficulty,mediaType,songMedia,hide,used:new Set(saved.used||[]),busy:false,loading:false,focus:false});
    if(g.round)g.round.ans=g.round.opts.find(option=>option.name===g.round.ans?.name)||g.round.ans;
  }
  if(state.song&&!state.guessRuns){
    const old=state.song,g=guessRuns.scene;
    g.mediaType='song';
    if(old.list?.length&&old.round&&old.catalogVersion===SONG_CATALOG_VERSION){
      const round={...guessOpeningRound(old.round),zoom:old.round.level,picked:old.round.picked};
      Object.assign(g,{plan:old.list,mediaCount:old.list.length,n:old.n,score:old.score,done:old.done,earned:old.earned,title:ANIME_MEDIA_TITLES.song,round});
    }
  }
}
let pendingSmartWatchRestore=false;
function restoreTabView(){
  if(!canRestoreTab())return false;
  const state=tabView;
  if((state.view==='quiz'||state.view==='result'||state.view==='review')&&(state.quizSet||'')!==quizSetId)return false;
  restoreGuessRuns(state);
  switch(state.view){
    case 'quiz': case 'result': {
      const modeKey=MODE_KEYS[state.quizMode],run=modeKey?ls.get(modeKey,null):S;
      if(!run||!Array.isArray(run.ids)||!run.ids.length||!run.ids.every(id=>BY[id]))return false;
      if(state.view==='quiz'&&run.done)return false;
      S=run;
      if(state.view==='result')result();
      else{if(!Number.isInteger(S.i)||S.i<0||S.i>=S.ids.length)S.i=0;quiz()}
      break;
    }
    case 'review':
      if(!Object.hasOwn(BY,state.question))return false;
      RV=state.question;review();break;
    case 'obsidian': obsidianOpen();break;
    case 'proj': {
      const saved=state.projects||{};
      EDP=PROJS.some(p=>p.id===saved.edit)?saved.edit:null;
      NPT=studyTarget(saved.adding)?saved.adding:null;
      NPFORM=!!saved.newProject;NP_METHOD=saved.method==='manual'?'manual':'';
      if(saved.manual&&(!saved.manual.tgt||studyTarget(saved.manual.tgt)))MAN=saved.manual;
      projects();
      for(const [id,value] of [['npname',saved.name],['npfocus',saved.focus],['manreply',saved.reply]]){
        const field=document.getElementById(id);if(field&&typeof value==='string')field.value=value;
      }
      break;
    }
    case 'settings':
      if(['look','study','ai','connections','account','features','notifications'].includes(state.settings?.tab))SETTAB=state.settings.tab;
      if(Object.hasOwn(PROVS,state.settings?.provider))SETP=state.settings.provider;
      settings();break;
    case 'admin':
      if(state.adminTab==='anime-access')ADM.tab='features';
      else if(['dash','online','users','admins','feedback','links','pages','features','bonus-videos','retention'].includes(state.adminTab))ADM.tab=state.adminTab;
      adminPage();break;
    case 'profile': profile();break;
    case 'help': helpPage();break;
    case 'leaderboard': leaderboard(state.board);break;
    case 'friends': friendsPage();break;
    case 'games': gamesPage();break;
    case 'manga': mangaPage();break;
    case 'note': notePage();break;
    case 'story': Object.assign(STORY,{key:storyKey(),id:typeof state.storyId==='string'?state.storyId:'',screen:state.storyScreen==='new'?'new':''});storyPage();break;
    case 'tracker': if(!trackerUser())return false;if(['done','todo'].includes(state.trackerTab))TK.tab=state.trackerTab;trackerPage();break;
    case 'restricted-anime':
      if(!canOpenUnlimitedQuiz())return false;
      openUnlimitedQuiz();break;
    case 'video-shrink':if(!bonusQuizOwner())return false;videoShrinkPage();break;
    case 'bonus-quiz': {
      if(!bonusQuizOwner()){pendingSmartWatchRestore=true;return false}
      const saved=state.smartWatch;
      if(saved?.tab==='shrink'){videoShrinkPage();break}
      SWF_TAB=['library','folder','downloads'].includes(saved?.tab)?saved.tab:'link';
      awFolderTab=saved?.folderTab==='saved'?'saved':'choose';
      if(AW_BROWSE_SOURCES.some(([key])=>key===saved?.source))AW.browseSource=saved.source;
      if(saved?.source==='eporner'){
        const category=saved.category==='jav'?'race':AW_EPORNER_CATEGORIES.some(([key])=>key===saved.category)?saved.category:'all';
        const query=typeof saved.query==='string'?saved.query.slice(0,100):'';
        const tag=category==='hentai'?awP1RestoreTag(saved.tag):'';
        const race=category==='race'?(saved.category==='jav'?'japanese':awP1Race(saved.race)?.[0]||''):'';
        awEpornerCatalogs.eporner={category,tag,race,query,items:[],page:0};
      }
      openUnlimitedQuiz(true);break;
    }
    case 'chess4d': case 'chess':
      if(state.chess&&['ai','2p','online'].includes(state.chess.mode)&&state.chess.b?.length===64){
        CH=state.chess;
      }
      chessPage();chAiTurn();break;
    case 'guess': {
      const mode=state.guessMode||(state.song?'scene':state.guess?.mode);
      guess=mode==='scene'?guessRuns.scene:guessRuns.char;
      resumeGuessPage();
      break;
    }
    case 'webquiz':
      if(state.web){
        const {mix,...values}=state.web;Object.assign(webQuiz,values);
        if(mix)mixes.web=mix;
      }
      webQuizPage();break;
    case 'live': if(!restoreTabLive(state.live))return false;break;
    case 'files': {
      const sf=state.files||{};
      if(typeof sf.sel==='string')FX.sel=sf.sel;
      if(typeof sf.filter==='string')FX.filter=sf.filter;
      if(typeof sf.editMode==='string')FX.editMode=sf.editMode;
      FX.sideOff=!!sf.sideOff;
      FX.expanded=!!sf.expanded;
      document.body.classList.toggle('fx-focus',FX.expanded);
      filesPage();break;
    }
    case 'timetable': timetablePage();break;
    case 'anime-watch': animeWatchPage();break;
    case 'fun': funOverviewPage();break;
    case 'entertainment': funFolderPage(state.funFolder||'entertainment');break;
    case 'arcade': {
      const ag=state.arcGame||'karaoke';
      if(ARC_GAMES[ag]){arcOpen(ag);break}
      return false;
    }
    case 'sg-drive':
    case 'mrt': case 'guitar': case 'lang': case 'analytics': case 'daily-quiz': case 'tcg': case 'jutsu': case 'fog': case 'booth': case 'dance': case 'courts': case 'weather': case 'cooking': case 'ice-breaker': case 'board-games': case 'sports': case 'read': case 'news': case 'learn': case 'piano': case 'anime-list': case 'noema': {
      const fnMap={mrt:'mrtPage',guitar:'guitarPage',lang:'langPage',analytics:'analyticsPage','daily-quiz':'dailyQuizPage',tcg:'tcgPage',jutsu:'jutsuPage',fog:'fogMirrorPage',booth:'photoBoothPage',dance:'dancePage',courts:'courtsPage',weather:'weatherPage','ice-breaker':'iceBreakerPage','board-games':'boardGamesPage',sports:'sportsPage',cooking:'cookingPage',read:'dailyReadPage',news:'newsPage',learn:'learnPage',piano:'pianoPage','anime-list':'animeListPage',noema:'noemaPage'};
      fnMap['sg-drive']='sgDrivePage';
      const fnName=fnMap[state.view];
      const runExt=()=>{if(typeof window[fnName]==='function'){VIEW=state.view;window[fnName]()}};
      if(typeof window[fnName]==='function'){runExt()}
      else{window.addEventListener('DOMContentLoaded',runExt,{once:true})}
      break;
    }
    case 'home': home();break;
    case 'overview': overviewPage();break;
    default: {
      if(state.view&&!['gate','boot','live','tkview','mic-remote'].includes(state.view)&&typeof openNavPage==='function'){
        const before=VIEW;openNavPage(state.view);
        if(VIEW!==before)break;
      }
      return false;
    }
  }
  if(state.tracker&&app.querySelector('.question-tracker'))app.querySelector('.question-tracker').open=true;
  if('scrollRestoration' in history)history.scrollRestoration='manual';
  const restored=VIEW;
  requestAnimationFrame(()=>{
    if(VIEW!==restored)return;
    if(state.calc){Object.assign(calcState,state.calc);calculator()}
    if(state.timer)openTimer();
    if(state.chat&&ASKQ){
      CHATOPEN=true;CHAT_VIEW=state.chat.selected||'';
      if(history.state?.rqchat){const {rqchat,...rest}=history.state;history.replaceState(rest,'')}
      fillAsk(CHAT_SCREEN.q,CHAT_SCREEN.reveal);
      document.getElementById('askin').value=state.chat.value||'';
      document.getElementById('chatbody').scrollTop=state.chat.scroll||0;
    }
    // Wait for the navigation resize observer and quiz fitting before applying scroll.
    requestAnimationFrame(()=>{
      if(VIEW!==restored)return;
      const code=app.querySelector('.lil-code');
      if(code&&state.codeScroll){[code.scrollLeft,code.scrollTop]=state.codeScroll}
      window.scrollTo(0,state.scroll||0);
    });
  });
  return true;
}
