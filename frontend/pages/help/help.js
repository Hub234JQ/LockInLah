/* ----- Help: a short user guide and "What's new" (the version history). A dot on Help shows until you open What's new. ----- */
const APP_VER='4.6';
const CHANGES=[
  {v:'4.6',d:'21 Dec 2026',items:[
    'Smoother, SAO-style floating menu: shortcuts now bloom outward one-by-one with a springy pop, a soft glow ring on the active tool, and a gentle pulse on the open button (respects reduced-motion)',
    'Cleaner Profile page on phones: tidy top-to-bottom header (no cramped overlap), stats shown 2-per-row instead of 3 squeezed columns, and account buttons wrap neatly',
    'Phone folder menus (Project, Fun) redesigned as a native-style bottom sheet: slide-up panel with a grab handle, swipe-down to close, list rows that never look uneven, and drag-to-reorder your pages (saved per menu, works on iOS & Android)',
    'Dedicated Analytics page: live Music & Video compatibility scanners, custom Year/Range & Count filters, Saved Scans history, and CSV export',
    'Pocket TCG overhaul: 13 expansions (Mega Evolution, Scarlet & Violet, Pokémon 151), real 10-card/4-card packs & official hit rates, swipe-to-rip VFX & foil sound, official card scans, and Pokémon TCG Live vertical battle playmat',
    'Duolingo-style Daily 5-Min Quiz per module (MCQ, Code, SAQ & Explain in Your Own Words) with streak tracking and Alerts reminders',
    'Configurable Automatic Backups (2×/day, daily, 2×/wk, weekly + custom auto-delete days), MY_NOTES.md local AI sync in Settings → AI, and polished Alerts & Note modals'
  ]},
  {v:'4.5',d:'18 Dec 2026',items:[
    'Upgraded Puzzles (Block Drop, Sudoku & Mines): added Hold piece, 3D beveled blocks, line-clear particle explosions, combo callouts, Web Audio SFX, and mobile touch swipe/tap controls',
    'New Language Learning (Duolingo-style): offline Japanese, Korean & Spanish starter decks with quick lessons, pair matching, TTS listening, speech checking, XP, streaks, and custom wordbook',
    'New Pocket TCG: 3 themed booster packs with real character artwork, holo/ex cards, Basic→Stage 1→Stage 2 evolutions, Trainer cards (Professor\'s Research, Potion, Poké Ball, Giovanni, Sabrina), Abilities, status effects, and Active + 3-Bench battles',
    'New 4D Multiverse Chess: move normally or jump pieces back to past turns to spawn branching timelines (vs AI or 2P Local, mobile & desktop)'
  ]},
  {v:'4.4',d:'18 Dec 2026',items:[
    'Real 3D Chess: sculpted 3D Staunton chess meshes with lighting, cast shadows, thick 3D board slab, 360° drag-to-orbit camera, and exact 3D click-to-move picking (100% offline)',
    'Fun Hub & Folder Pages Edit mode: drag-and-drop cards and folders to reorder or move across folders, click titles to rename, and add any app page/game with its icon via the Search Picker'
  ]},
  {v:'4.3',d:'18 Dec 2026',items:[
    'Merged Chess & 3D Chess into one Chess page with true 3D perspective board, upright standing 3D pieces, Tilt/Rotate controls, and 2D toggle (works across AI, 2P, and Online)',
    'Customizable Fun Hub folders: create new folders, open any folder as its own page, reorder/move items between folders, rename or delete folders, and reset anytime',
    'Removed duplicate Help tab (merged into Guide & Features + Feedback) and cleaned up K Sing title'
  ]},
  {v:'4.2',d:'18 Dec 2026',items:[
    'New Fun Overview page (click Fun in the sidebar): live count of available Games, Entertainment & Offline Tools plus an interactive "Surprise Me!" random activity spinner',
    'Merged Entertainment folder (Manga, Anime & Smart Watch Folder) inside Fun Overview while keeping your sidebar layout intact',
    'Help → App features now dynamically reflects your live Games list and enabled Settings → Features toggles'
  ]},
  {v:'4.1',d:'18 Dec 2026',items:[
    'SG MRT Map upgraded to spacious LTA-style layout with live SGT time, next-train countdown, first/last train schedules, mobile pinch-to-zoom, and a 1-tap Android home-screen shortcut',
    'All textareas now auto-grow with text length without draggable resize handles',
    'Markdown notes now keep the main H1 title open while folding H2+ sections by default',
    'Single global Back-to-Top button across all long pages and consistent chevron back buttons everywhere',
    'Guest Games view simplified to Anime quiz, Chess, and Puzzles only',
    'Multi-update notification counter inside 🔔 Alerts (works on hard refresh too)'
  ]},
  {v:'4.0',d:'18 Dec 2026',items:[
    'Unified Files & Obsidian workspace: browse, create, rename, drag-and-drop move, delete, and live-edit Markdown notes right in Read view with Undo/Redo, Find (Ctrl+F), mobile cloud sync, and Excel/PDF/HTML viewers',
    'New offline tools in Games: Singapore MRT Map & Route Finder (6 lines), Guitar & Chords (fretboard synth, progression trainer & mic tuner), and 3D Chess (3-level vertical 5×5×3 & 3D camera 8×8)',
    'Unlimited Quiz mode with live streak multiplier, coin rewards, and personal best tracking',
    'Friends Nudge: send playful Duolingo-style streak reminders with cooldown and mute controls',
    'Side-by-side Music Player on desktop, custom theme color palette with auto-contrast, hidden scrollbars with top scroll progress bar, and media-safe auto-updates with plain-English update notifications',
    'Compact icon-only sidebar rail in half-screen mode, folder-linking onboarding wizard, and mobile quick-capture image upload'
  ]},
  {v:'3.9',d:'9 Dec 2026',items:['Games → Manga: Mihon-style manga reader with Library, Browse search (AniList + MangaDex via free Cloudflare Worker) and Local CBZ/ZIP/image reader','Reader modes: Webtoon long strip, Right-to-Left manga and Left-to-Right, with page slider, fit options, quality switch and saved chapter progress']},
  {v:'3.8',d:'9 Dec 2026',items:['Chat with your friends from the Friends page or the menu bubble','Revi can see the page you are on','Attach pictures, screenshots, PDFs, Word, PowerPoint and code files in Revi','Download quality options for compilations','Settings is now the gear on your Profile']},
  {v:'3.7',d:'8 Dec 2026',items:['Install LockInLah from the login page or Profile','Review saved questions offline and sync when you reconnect','Enable notifications for upcoming dates from the Timeline','Karaoke opens at song search and Play as guest opens the game library','Profile fits better on phones: name no longer hides behind coins, stats in one row','Games page: coins at the top, coloured game cards and a Last played tag','Quiz page: a bigger Start button, and Resume and Settings keep their names on phones','Help: search the guide, and the tabs fit in one row on phones','Project page: Review wrong answers in one tap, Sign in buttons for the Tracker, smaller stats on phones','Music: show what you play in Spotify through ListenBrainz (free, no download)','Study chat: tidier messages with model, time and Copy on one small line','AI model names are short and readable, with the maker shown in the menu','Study chat: one chat per project. Quiz, Tracker and your own questions share it, and each project keeps its own history','Study chat: the AI can now answer questions about any page and feature of the website','Music: one tidy Connect your music box for this laptop and ListenBrainz','The AI chat is now called Revi','Calculator: recent answers sit above the display; tap one to use it again','Music: full songs from search, icon buttons, tidier panel and pinned player; the side strip is gone','Pinned tools: tidy icon title bars, drag a title bar to move it up or down, Unpin all in the ✦ menu','Settings: the Quiz tab (chat history) is now part of the AI tab','Help: Privacy Policy link sits beside the tabs','Settings: new Features tab to turn AI, Games and Obsidian notes on or off (notifications moved here)','Music: the laptop music helper download is now the LockInLah version','Music: the ListenBrainz card turns amber and says how to fix it when no new songs are arriving','Obsidian notes: Make quiz in this project adds the note to the project you have open instead of making a new one']},
  {v:'3.6',d:'8 Dec 2026',items:['Account types: Super admin, Admin, User and Guest; your type shows on your Profile','Admin: Feedback list loads for admins','Fixed: adding a date by hand on the Timeline works again']},
  {v:'3.5',d:'8 Dec 2026',items:['Feedback: report a bug or share an idea from Help → Feedback, and see its status','Edit project: name, Quiz topics and Tracker in separate sections','Rename a project from the ✏️ beside its title','Timeline: dates imported from a PDF with only week numbers no longer vanish (set Week 1 first)','Anime quiz: the anime name box sits beside the title and works for Opening too']},
  {v:'3.4',d:'8 Dec 2026',items:['Easier to find on Google: clearer page title and description','A picture preview when you share the link in chats','What\'s new lists every version from 1.0; tap a version to open or close it']},
  {v:'3.3',d:'8 Dec 2026',items:['New Help page: a user guide and this list of what changed','Timeline: type a date any way (23/11, 23 Nov, next Fri, week 6 Sun) or pick it on a calendar','Timeline: import tests and deadlines from a lesson plan or timetable PDF, then tick and fix them before adding','Quiz: Start, Resume, Settings and AI as small icon buttons; old answers reset by themselves when you start']},
  {v:'3.2',d:'8 Dec 2026',items:['Karaoke: search by anime, even short names like AOT or JJK, and pick an opening or ending','Karaoke: English meaning under each lyric line','Quiz: Settings holds the question limit, order and timer; Resume carries on where you stopped','Review: the number strip shows only the questions in your filter']},
  {v:'3.1',d:'8 Dec 2026',items:['Project overview page: progress, your next to-do and a timeline of tests and deadlines','Quiz and Tracker now sit under Project in the menu (tap the arrow to hide them)','Projects list shows what each project has (Quiz, Tracker, next date)','New project: a 10-step guide for each way of making one']},
  {v:'3.0',d:'8 Dec 2026',items:['Games: Karaoke, Sudoku, Mines and Block Drop','Anime quiz: All first, anime name box, picture rounds, tidier options','Tracker: one tracker per project, steps, to-do, links to GitHub or GitLab','A reload button appears beside the title when a new version is out']},
  {v:'2.4',d:'8 Dec 2026',items:['Anime quiz: Scene, Opening and Character rounds with a difficulty for each','Generate quiz: endless anime title rounds','Chess: a much stronger computer to play','Icons tidied across the app']},
  {v:'2.3',d:'7 Dec 2026',items:['Profile redesign: tap your photo to change it, edit your name in place','Import Word, PowerPoint or PDF notes to make a project','Tracker: keep steps and a to-do list for a project','Refreshing the page keeps you where you were']},
  {v:'2.2',d:'7 Dec 2026',items:['Chess: play the computer or a friend, online too, with board themes and move history','Games get their own tab','Sidebar menu on laptops and tablets','Live game: friends join from the QR link with just a nickname']},
  {v:'2.1',d:'7 Dec 2026',items:['Coins from games and leaderboards with a top-3 podium','Friends page with your code and an invite link','Settings in tabs (Look, Quiz, AI, Account)','Privacy: your email stays hidden; you can delete your account']},
  {v:'2.0',d:'7 Dec 2026',items:['One floating menu bubble for AI chat, calculator, music and timer','Short answers and code: your code is checked line by line','Anime quiz: guess the character, the scene or the opening','Keyboard keys: 1-9 or A-H to pick, Enter to check and go next']},
  {v:'1.3',d:'6 Dec 2026',items:['Code practice and Quiz Sprint','Profile page','Study music, themes and a calculator','Live quiz game: friends join with a QR code']},
  {v:'1.2',d:'6 Dec 2026',items:['Multiple-answer and short-answer (SAQ) questions','Filters: question type, only wrong or only correct','In lab order: follow the practicals in order','Every question shows the setup code and outputs it needs']},
  {v:'1.1',d:'6 Dec 2026',items:['Ask AI about any question in a chat window','Choose an AI: Gemini, free ones like OpenRouter and Mistral, or Claude and ChatGPT','Sign in with Google so your progress follows you to other devices','Settings page and a device backup']},
  {v:'1.0',d:'6 Dec 2026',items:['First version: lab questions with simple explanations','New project: turn your own notes into a quiz','Download and import projects','Question tracker to jump to any question']}
];
const HELP_GUIDE=[
  ['✨','Revi page (AI guide)',['Open <b>Revi</b> in the menu, or press the microphone at the top of the Revi chat to open it and start talking. Then tap the crystal to wake it. The first time each day it reads out your classes, notes, deadlines and quiz scores.','Say or type "open timetable", "brief me", "start a quiz" or "remind me to submit the report tomorrow at 3pm". These do not use any AI.','Ask for a picture any time: "show me a picture of an orchid" or "what does a volcano look like". Only the topic is sent, to Wikipedia.','Revi works out sums and dates itself, and checks your project notes or Wikipedia before answering questions about facts. The source is shown under the answer.','Type a question on any topic, or press the microphone and speak. After you wake it, it says hello and then listens. It answers on screen and out loud.','Press Back (top left) to return to your page with the small chat open.','Open its Settings (top right) to see this chat again, or change the look, voice, speed, sounds, or turn on hands-free.','Using LM Studio on a Windows laptop? Press the power button at the top to start or stop its server. The first time, it shows one command to run.','It uses the AI you chose in Settings → AI. Chats stay on this device.']],
  ['🚀','Getting started',['Sign in with Google so your progress, themes, and notes sync across devices.','Link your local study folders during the welcome setup (or anytime from <b>Settings → Features → Link local folders</b>) to open notes, PDFs, and timetables right away.','Pick a project from <b>Project → Switch project</b>, or make a new one with <b>＋ New project</b> and upload your notes, slides, or lab files.','The <b>Project</b> page shows your progress, next to-do, and upcoming timeline.']],
  ['📚','Doing a quiz & Unlimited mode',['Open <b>Quiz</b>, pick the topics you want, and choose Single answer, Multiple answers, or SAQ.','<b>▶ Start</b> begins a fresh set. <b>∞ Unlimited</b> launches an endless streak mode with score multipliers and coin rewards. <b>⏯ Resume</b> continues where you left off.','Use the tabs under the title to change quiz, or press <b>New quiz</b>. Tap <b>＋</b> to upload files into a quiz. <b>Settings</b> has the question limit, order and timer.','To practise mistakes, open <b>Type</b> and choose <b>Only my wrong ones</b>.','The short <b>Daily Quiz</b> is in <b>Alerts</b> (the bell). Choose 3, 5, 10 or 15 minutes, or Off, in <b>Settings</b> on the Quiz page.','After answering, read the explanation or tap a question number in the tracker to jump back anytime.']],
  ['💎','Files & Obsidian workspace',['Open <b>Files</b> in the sidebar to browse your local project folders, PDFs, Word docs, Excel sheets, HTML previews, and Obsidian Markdown notes in one place.','Click directly inside any Markdown note to edit inline (headings, checklists, tables, and text) with <b>Ctrl+Z</b> Undo, <b>Ctrl+F</b> Find, and Revert.','Drag and drop files onto folders to move them, or use the toolbar to create new notes, folders, or upload images from mobile.','On laptop, sync Markdown notes and embedded images to the cloud so they automatically appear on your phone (you can also pin small PDFs/docs for mobile).']],
  ['🗓','Timeline (tests and deadlines)',['On the Project or Timetable page, add any test or deadline with natural dates like <i>23/11</i>, <i>23 Nov 2026</i>, <i>next Fri</i>, or <i>week 6 Sun</i>.','<b>Import timetable</b> reads semester lesson plan PDFs, screenshots, photos, and CSV spreadsheets, then lets you tick and edit rows before saving.','If a plan only lists "Week 8", set <b>Week 1 starts on</b> and all dates fill in automatically. Turn on notifications in <b>Settings → Features</b> for reminders.']],
  ['📋','Tracker & Friends',['Use <b>Tracker</b> to keep a to-do list and project steps, or scan a linked project folder to auto-build tasks.','Open <b>Friends</b> to add friends by code/link, chat, compare leaderboards, and send a playful <b>🔔 Nudge</b> when a friend has been inactive.']],
  ['🎮','Games & Offline Tools',['<b>Anime</b>: Anime Quiz (scenes, openings, characters), <b>K Sing</b> karaoke with live lyrics & Phone Mic, and 4-lane Anime Rhythm.','<b>Chess & 3D Chess</b>: Classic Chess (solo, local, or online) plus <b>3D Chess</b> with 3-level vertical Raumschach (5×5×3) and 3D-camera 8×8 modes.','<b>Guitar & Chords</b>: Interactive fretboard chord library with Web Audio strum/arpeggio playback, progression trainer, and live mic guitar tuner (100% offline).','<b>Direction Map</b>: Bus, MRT and walking directions with live bus times, plus a Singapore MRT map (NSL, EWL, NEL, CCL, DTL, TEL) with station search and shortest-route transfer finder.','<b>Manga</b> & <b>Puzzles</b>: Mihon-style Manga reader (Library, Browse, Local CBZ/ZIP) plus Sudoku, Mines, and Block Drop.']],
  ['🎵','Music, Themes & AI (Revi)',['Open the floating <b>Music</b> player to search YouTube Music, browse playlists side-by-side on desktop, or connect Spotify/ListenBrainz. Auto-updates pause automatically while music or video is playing.','Customize your look in <b>Profile → Settings → Look</b>, including your own <b>Custom Palette</b> with automatic readable text contrast.','Configure <b>Revi AI</b> in <b>Settings → AI</b> to ask questions about any page, PDF, or file you are viewing, or generate new quiz questions from your notes.']],
  ['💬','Feedback & Data',['Found a bug or have an idea? Open <b>Help → Feedback</b> and track its status below the form.','Your local files stay on your device unless you sync or pin them. Use <b>Export / Import</b> on Quiz or <b>Settings → Account</b> to back up or switch accounts safely.']]
];
function buildLiveAppFeatures(isAdm){
  const liveGames=GAMES.map(g=>`${g.name}: ${g.desc}`);
  const feats=[
    {ic:'📚',title:'Study, Quizzes & Unlimited Mode',items:['Project overview dashboard with progress rings, deadlines, and next to-do','Custom quizzes (Single choice, Multi-select, SAQ & code check) generated from your notes, PDFs, slides, or AI','∞ Unlimited Quiz mode with streak multipliers, coin rewards, and personal best','Compact folder/file question importer and CSV/AI progress export']},
    {ic:'💎',title:'Unified Files & Obsidian Workspace',items:['Full local folder explorer for Markdown, PDFs, Word, PowerPoint, multi-sheet Excel, images, and interactive HTML','Borderless live inline Markdown editing with Undo/Redo, Revert, Find (Ctrl+F), and [[Wiki-links]]','Drag-and-drop file moving, quick folder/note creation, and mobile quick-capture image uploads','Cloud sync for Obsidian Markdown notes + embedded images + optional mobile file pinning']},
    {ic:'🗓',title:'Timetable, Tracker & Reminders',items:['Semester Calendar & List views with natural-language dates and week-number auto-mapping','Lesson plan PDF, image, and CSV timetable importer with duplicate detection','Project Tracker with step checklists, to-do lists, and GitHub/GitLab repo links','Browser notifications & 🔔 Alerts with unread update tracking']}
  ];
  if(FEAT.games){
    feats.push({ic:'✨',title:`Fun Hub, Entertainment & Games (${GAMES.length+2} available)`,items:[
      'Fun Overview with live activity counts, merged Entertainment folder (Manga & Anime), and "🎲 Surprise Me!" spinner',
      ...liveGames,
      'Puzzles: Sudoku, Mines, and Block Drop'
    ]});
  }
  feats.push({ic:'🎵',title:'Music Player, Friends & Customization',items:['Side-by-side YouTube Music search/playlists on desktop, transparency controls, and Spotify/ListenBrainz sync','Friends chat, invite links, coin leaderboards, and Duolingo-style inactivity nudges','Custom color palette theme builder with auto-contrast, collapsible sidebar, and half-screen icon rail','PWA offline support, media-safe auto-updates, and 1-tap Android home-screen shortcut']});
  if(FEAT.ai){
    feats.push({ic:'🤖',title:'Revi AI Assistant',items:['Context-aware study chat that reads the active page, open file, or PDF','Attach screenshots, PDFs, Office docs, or links (public pages via Jina Reader)',`Supports free & paid providers (Gemini, OpenRouter, Mistral, Claude, ChatGPT)${FEAT.story?' · AI Story mode enabled':''}`]});
  }
  if(isAdm){
    feats.push({ic:'🛡️',title:'Admin & Owner Tools',adminOnly:true,items:['Admin Dashboard: user directory, account roles (Super admin, Admin, User, Guest), and feature flag controls','Feedback Moderation: filter, reply, update status (New / In progress / Fixed), and copy open reports','Smart Watch Folder: local anime library indexing, scene/character quiz generator, and clip compilation exporter','Restricted owner tools and advanced live-watch host controls']});
  }
  return feats;
}
const helpSeen=()=>ls.get('amlq-seen-ver','')===APP_VER;
function helpDot(){const b=document.querySelector('#app-nav [data-page="help"]');if(b)b.classList.toggle('dot',!helpSeen())}
let HELP_TAB='guide',HELP_VER_PAGE=0,HELP_SEC_OPEN={feat:true,ver:true};
function helpPage(tab){
  if(VIEW!=='help')FB.from=VIEW;
  if(tab)HELP_TAB=tab==='new'?'guide':tab;
  if(HELP_TAB==='new')HELP_TAB='guide';
  VIEW='help';RV=null;
  if(HELP_TAB==='guide'){ls.set('amlq-seen-ver',APP_VER)}
  const isAdm=!!(ISADMIN||(typeof bonusQuizOwner==='function'&&bonusQuizOwner()));
  const visFeats=buildLiveAppFeatures(isAdm);
  const perPage=5,totalPages=Math.max(1,Math.ceil(CHANGES.length/perPage));
  HELP_VER_PAGE=Math.max(0,Math.min(HELP_VER_PAGE,totalPages-1));
  const pageStart=HELP_VER_PAGE*perPage,pageEnd=pageStart+perPage;
  const tabs=[['guide',`📖 Guide & Features${helpSeen()?'':' <span class="help-new">new</span>'}`],['fb','💬 Feedback']];
  const verCard=(c,i,hidden)=>`<details class="zone help-sec help-ver" data-vidx="${i}"${i===0?' open':''}${hidden?' hidden':''}><summary class="help-vh"><b>Version ${esc(c.v)}</b>${i===0?'<span class="help-new">latest</span>':''}<span class="mut">${esc(c.d)}</span></summary><ul>${c.items.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>`;
  app.innerHTML=`<div class="dashboard-head"><div><h2>Help</h2><p class="mut">Version ${APP_VER} · guide, available features and what changed</p></div>${signedOutVisitor()?'':`<button type="button" class="btn" data-a="guide-start">${ic('star')} Guide me</button>`}</div>
  <div class="help-tabs" role="tablist">${tabs.map(([k,l])=>`<button role="tab" class="chip${HELP_TAB===k?' on':''}" aria-selected="${HELP_TAB===k}" data-a="help-tab" data-v="${k}">${l}</button>`).join('')}</div>
  ${HELP_TAB==='fb'?fbHTML():`<input id="help-q" class="help-q" type="search" placeholder="Search guide, features, or any version…" aria-label="Search guide and features" autocomplete="off"><p id="help-none" class="mut" hidden>Nothing found. Try another word, or send it as Feedback.</p>
  <section class="help-grp${HELP_SEC_OPEN.feat?'':' collapsed'}" data-hgrp="feat">
    <div class="help-grp-hd" data-htog="feat">
      <b><span class="help-grp-chev">▾</span> Guide &amp; Available Features <span class="tag">${visFeats.length}</span>${isAdm?' <span class="help-new">Admin view</span>':''}</b>
      <div class="help-acts" style="margin:0" onclick="event.stopPropagation()"><button class="chip" data-a="help-all" data-v="1" style="min-height:28px;padding:2px 10px;font-size:12px">Open all</button><button class="chip" data-a="help-all" data-v="0" style="min-height:28px;padding:2px 10px;font-size:12px">Close all</button></div>
    </div>
    <div class="help-grp-body">
      <div class="help-list">${visFeats.map((f,i)=>`<details class="zone help-sec"${i===0?' open':''}><summary><span class="help-ic" aria-hidden="true">${f.ic}</span>${esc(f.title)}${f.adminOnly?' <span class="help-new" style="margin-left:6px">Admin</span>':''}</summary><ul>${f.items.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>`).join('')}</div>
    </div>
  </section>
  <section class="help-grp${HELP_SEC_OPEN.ver?'':' collapsed'}" data-hgrp="ver">
    <div class="help-grp-hd" data-htog="ver">
      <b><span class="help-grp-chev">▾</span> Recent updates &amp; version history <span class="tag">${CHANGES.length}</span></b>
      <span class="mut" style="font-size:12px">Showing ${pageStart+1}–${Math.min(pageEnd,CHANGES.length)} of ${CHANGES.length}</span>
    </div>
    <div class="help-grp-body">
      <div class="help-list" id="help-ver-list">${CHANGES.map((c,i)=>verCard(c,i,i<pageStart||i>=pageEnd)).join('')}</div>
      <div class="help-pager" id="help-ver-pager">
        <button type="button" class="chip" data-hvp="${HELP_VER_PAGE-1}" ${HELP_VER_PAGE<=0?'disabled':''} style="min-height:30px;padding:3px 11px;font-size:12px">‹ Prev 5</button>
        <div class="row" style="gap:4px;flex-wrap:wrap;justify-content:center">${Array.from({length:totalPages},(_,p)=>`<button type="button" class="chip${p===HELP_VER_PAGE?' on':''}" data-hvp="${p}" style="min-height:30px;min-width:30px;padding:2px 8px;font-size:12px">${p+1}</button>`).join('')}</div>
        <button type="button" class="chip" data-hvp="${HELP_VER_PAGE+1}" ${HELP_VER_PAGE>=totalPages-1?'disabled':''} style="min-height:30px;padding:3px 11px;font-size:12px">Next 5 ›</button>
      </div>
    </div>
  </section>`}`;
  helpDot();
  app.querySelectorAll('[data-htog]').forEach(hd=>hd.addEventListener('click',()=>{
    const k=hd.dataset.htog;HELP_SEC_OPEN[k]=!HELP_SEC_OPEN[k];
    hd.closest('.help-grp')?.classList.toggle('collapsed',!HELP_SEC_OPEN[k]);
  }));
  app.querySelectorAll('[data-hvp]').forEach(btn=>btn.addEventListener('click',()=>{
    HELP_VER_PAGE=Number(btn.dataset.hvp)||0;helpPage();
  }));
  const hq=document.getElementById('help-q');
  if(hq)hq.addEventListener('input',()=>{
    const q=hq.value.trim().toLowerCase();let n=0;
    const pager=document.getElementById('help-ver-pager');
    if(pager)pager.hidden=!!q;
    if(q)app.querySelectorAll('.help-grp').forEach(g=>g.classList.remove('collapsed'));
    else app.querySelectorAll('.help-grp').forEach(g=>g.classList.toggle('collapsed',!HELP_SEC_OPEN[g.dataset.hgrp]));
    app.querySelectorAll('.help-sec').forEach((d,i)=>{
      const isVer=d.classList.contains('help-ver');
      const vIdx=Number(d.dataset.vidx);
      const inPage=!isVer||(vIdx>=pageStart&&vIdx<pageEnd);
      const hit=q?d.textContent.toLowerCase().includes(q):inPage;
      d.hidden=!hit;
      if(hit)n++;
      d.open=q?hit:(i===0);
    });
    document.getElementById('help-none').hidden=n>0;
  });
}
/* Feedback and bug reports: saved to Firestore feedback/{id}; the sender sees their own, admins see all and set a status */
const FB_KINDS={bug:'🐞 Bug',idea:'💡 Idea',other:'💬 Other'};
const FB_STATUS={new:'New',doing:'In progress',fixed:'Fixed',wont:'Won’t fix'};
const FB={kind:'bug',text:'',msg:'',busy:false,mine:null,from:'',last:0};
const FBA={rows:null,busy:false,filter:'open',kind:'all',msg:''};
const fbOpen=r=>r.status==='new'||r.status==='doing';
const fbWhen=t=>{const ms=t?.toMillis?.();return ms?new Date(ms).toLocaleString([], {dateStyle:'medium',timeStyle:'short'}):'just now'};
function fbBrowser(){const u=navigator.userAgent;const b=/Edg\//.test(u)?'Edge':/OPR\//.test(u)?'Opera':/Chrome\//.test(u)?'Chrome':/Firefox\//.test(u)?'Firefox':/Safari\//.test(u)?'Safari':'Browser';const o=/Android/.test(u)?'Android':/iPhone|iPad/.test(u)?'iOS':/Windows/.test(u)?'Windows':/Mac OS/.test(u)?'Mac':/Linux/.test(u)?'Linux':'';return (b+(o?' · '+o:'')+' · '+innerWidth+'px').slice(0,60)}
const fbUser=()=>!!(SY.user&&!SY.user.isAnonymous&&SY.fs&&SY.db);
async function fbLoadMine(){
  if(!fbUser())return;const fs=SY.fs;
  try{const q=await fs.getDocs(fs.query(fs.collection(SY.db,'feedback'),fs.where('uid','==',SY.user.uid)));FB.mine=q.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.at?.toMillis?.()||0)-(a.at?.toMillis?.()||0))}
  catch(e){FB.mine=[]}
  if(VIEW==='help'&&HELP_TAB==='fb')helpPage();
}
function fbHTML(){
  if(!fbUser())return `<section class="zone"><h3>Send feedback</h3><p class="mut">Sign in to report a bug or share an idea, so we can tell you when it is fixed.</p></section>`;
  if(FB.mine==null)fbLoadMine();
  const kinds=Object.entries(FB_KINDS).map(([k,l])=>`<button class="chip${FB.kind===k?' on':''}" aria-pressed="${FB.kind===k}" data-a="fb-kind" data-v="${k}">${l}</button>`).join('');
  const ph=FB.kind==='bug'?'What happened? What did you expect? Steps to make it happen again help a lot.':FB.kind==='idea'?'What would make the app better for you?':'Tell us anything.';
  const mine=(FB.mine||[]).map(r=>`<li><div class="fb-top"><span class="fb-k">${FB_KINDS[r.kind]||''}</span><span class="fb-st st-${esc(r.status)}">${esc(FB_STATUS[r.status]||r.status)}</span><span class="mut">${esc(fbWhen(r.at))}</span></div><p>${esc(r.text)}</p>${r.note?`<p class="mut fb-note">Reply: ${esc(r.note)}</p>`:''}</li>`).join('');
  return `<section class="zone fb-form"><h3>Send feedback</h3><p class="mut">Found a problem or have an idea? Tell us here. The page you were on, the app version and your browser are added for you.</p>
    <div class="row fb-kinds" role="group" aria-label="Type">${kinds}</div>
    <label class="field">Details<textarea id="fb-text" maxlength="2000" rows="2" placeholder="${esc(ph)}">${esc(FB.text)}</textarea></label>
    <p class="mut fb-meta">From: ${esc(FB.from||'Help')} · version ${APP_VER} · ${esc(fbBrowser())}</p>
    <div class="row"><button class="btn" data-a="fb-send" ${FB.busy?'disabled':''}>${FB.busy?'Sending…':'Send'}</button><span class="mut" role="status">${esc(FB.msg)}</span></div></section>
    ${FB.mine&&FB.mine.length?`<section class="zone"><h3>Your reports (${FB.mine.length})</h3><ul class="fb-list">${mine}</ul></section>`:''}`;
}
async function fbSend(){
  const ta=document.getElementById('fb-text'),text=(ta?.value||'').trim();FB.text=ta?.value||'';
  if(text.length<5){FB.msg='Please write a little more.';return helpPage()}
  if(Date.now()-FB.last<30000){FB.msg='Please wait a few seconds before sending another.';return helpPage()}
  if(!fbUser()||FB.busy)return;
  FB.busy=true;FB.msg='';helpPage();
  const fs=SY.fs;
  try{
    await fs.addDoc(fs.collection(SY.db,'feedback'),{uid:SY.user.uid,name:myNick(),kind:FB.kind,text:text.slice(0,2000),page:String(FB.from||'help').slice(0,40),ver:APP_VER,ua:fbBrowser(),status:'new',at:fs.serverTimestamp()});
    FB.text='';FB.msg='Thanks! Sent ✓';FB.last=Date.now();FB.mine=null;
  }catch(e){FB.msg='Could not send: '+(/permission/i.test(e?.message||'')?'feedback is not switched on yet.':e?.message||'try again.')}
  FB.busy=false;helpPage();
}
async function fbAdminLoad(){
  if(!ISADMIN||!SY.fs)return;FBA.busy=true;if(VIEW==='admin')adminPage();
  const fs=SY.fs;
  try{const q=await fs.getDocs(fs.query(fs.collection(SY.db,'feedback'),fs.orderBy('at','desc'),fs.limit(500)));FBA.rows=q.docs.map(d=>({id:d.id,...d.data()}));FBA.msg=''}
  catch(e){FBA.rows=[];FBA.msg='Could not load feedback: '+(e?.message||e)}
  FBA.busy=false;if(VIEW==='admin')adminPage();
}
function fbAdminPanel(){
  if(FBA.rows==null&&!FBA.busy){fbAdminLoad();return '<p class="mut">Loading feedback…</p>'}
  if(FBA.busy)return '<p class="mut">Loading feedback…</p>';
  const R=FBA.rows||[],openB=R.filter(r=>r.kind==='bug'&&fbOpen(r)).length,openI=R.filter(r=>r.kind!=='bug'&&fbOpen(r)).length,fixed=R.filter(r=>r.status==='fixed').length,doing=R.filter(r=>r.status==='doing').length;
  const rows=R.filter(r=>(FBA.filter==='all'||(FBA.filter==='open'?fbOpen(r):r.status===FBA.filter))&&(FBA.kind==='all'||(FBA.kind==='bug'?r.kind==='bug':r.kind!=='bug')));
  const chip=(a,v,cur,l)=>`<button class="chip${cur===v?' on':''}" aria-pressed="${cur===v}" data-a="${a}" data-v="${v}">${l}</button>`;
  const item=r=>`<li class="fb-item"><div class="fb-top"><span class="fb-k">${FB_KINDS[r.kind]||esc(r.kind)}</span><span class="fb-st st-${esc(r.status)}">${esc(FB_STATUS[r.status]||r.status)}</span><b>${esc(r.name||'?')}</b><span class="mut">${esc(fbWhen(r.at))} · ${esc(r.page||'')} · v${esc(r.ver||'')} · ${esc(r.ua||'')}</span></div>
    <p>${esc(r.text)}</p>${r.note?`<p class="mut fb-note">Reply: ${esc(r.note)}</p>`:''}
    <div class="row fb-acts">${Object.entries(FB_STATUS).map(([k,l])=>`<button class="chip${r.status===k?' on':''}" data-a="fb-status" data-id="${esc(r.id)}" data-v="${k}">${l}</button>`).join('')}<button class="chip" data-a="fb-note" data-id="${esc(r.id)}">Reply</button><button class="chip" data-a="fb-del" data-id="${esc(r.id)}">Delete</button></div></li>`;
  return `<div class="adm-directory-head"><div><h3>Feedback</h3><p class="mut">Bugs and ideas sent from Help → Feedback.</p></div><div class="row"><button class="chip" data-a="fb-copy" title="Copy open items as a list you can paste to Claude">📋 Copy open for Claude</button><button class="chip" data-a="fb-reload">↻ Refresh</button></div></div>
    <div class="adm-stats fb-stats"><div class="adm-stat"><span class="adm-ic">🐞</span><div><b>${openB}</b><span>Bugs to fix</span></div></div><div class="adm-stat"><span class="adm-ic">💡</span><div><b>${openI}</b><span>Ideas and other</span></div></div><div class="adm-stat"><span class="adm-ic">🔧</span><div><b>${doing}</b><span>In progress</span></div></div><div class="adm-stat"><span class="adm-ic">✅</span><div><b>${fixed}</b><span>Fixed</span></div></div></div>
    <div class="row fb-filters">${chip('fb-filter','open',FBA.filter,'Open')}${chip('fb-filter','fixed',FBA.filter,'Fixed')}${chip('fb-filter','wont',FBA.filter,'Won’t fix')}${chip('fb-filter','all',FBA.filter,'All')}<span class="mut">·</span>${chip('fb-kindf','all',FBA.kind,'Any type')}${chip('fb-kindf','bug',FBA.kind,'Bugs')}${chip('fb-kindf','idea',FBA.kind,'Ideas / other')}</div>
    ${FBA.msg?`<p class="mut" role="status">${esc(FBA.msg)}</p>`:''}
    ${rows.length?`<ul class="fb-list">${rows.map(item).join('')}</ul>`:'<p class="mut adm-none">Nothing here.</p>'}`;
}
async function fbUpdate(id,data){
  const fs=SY.fs;
  try{await fs.updateDoc(fs.doc(SY.db,'feedback',id),data);const r=(FBA.rows||[]).find(x=>x.id===id);if(r)Object.assign(r,data);FBA.msg=''}
  catch(e){FBA.msg='Could not save: '+(e?.message||e)}
  adminPage();
}
async function fbDelete(id){
  const fs=SY.fs;
  try{await fs.deleteDoc(fs.doc(SY.db,'feedback',id));FBA.rows=(FBA.rows||[]).filter(r=>r.id!==id)}catch(e){FBA.msg='Could not delete: '+(e?.message||e)}
  adminPage();
}
function fbCopy(){
  const open=(FBA.rows||[]).filter(fbOpen);
  const md='Open feedback for LockInLah ('+open.length+')\n\n'+open.map((r,i)=>`${i+1}. [${r.kind}${r.status==='doing'?', in progress':''}] ${String(r.text).replace(/\s+/g,' ')}\n   (id ${r.id} · page ${r.page||'?'} · v${r.ver||'?'} · ${r.ua||''} · ${fbWhen(r.at)})`).join('\n');
  navigator.clipboard?.writeText(md).then(()=>{FBA.msg='Copied '+open.length+' open item'+(open.length===1?'':'s')+'. Paste them to Claude to fix.';adminPage()},()=>{FBA.msg='Could not copy.';adminPage()});
}
const OPEN_VIEWS=['fun','games','chess','guess','arcade','help'];
