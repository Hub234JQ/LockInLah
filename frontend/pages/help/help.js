/* ----- Help: a short user guide and "What's new" (the version history). A dot on Help shows until you open What's new. ----- */
const APP_VER='5.0';
const CHANGES=[
  {v:'5.0',d:'25 Dec 2026',items:[
    'New design: flat, calmer pages with bigger text and a colour for each module. Prefer the old one? Settings → Look → Design → Classic (v1)',
    ['Revi now opens beside your page and answers with cards: next test, notes, classes, quiz results. Ask "what is due this week" or "brief me"','revi'],
    ['The tools circle is back on the round button. Hold it to ask Revi, or swap the two in Settings → Look → Circle shortcuts','circle'],
    'Talk to Revi in the small chat: press the microphone, speak, and it answers there',
    ['New: Photo Booth in Games. Take a photo strip, add frames, stickers and drawings, and let friends scan a code for their own copy','booth'],
    'Ideas (owner only): one list with filters. New things from the internet sit beside the picked ones, each with pictures, a video and steps',
    'New: Daily Read in Offline Tools. Five minutes of the Bible a day, the day’s Singapore news, and one new thing to learn. Your place and streak are kept',
    'New: Dance in Games, also in the Music window. Copy the moves in front of the camera and it scores you. The camera picture never leaves your device',
    'New: My Anime List. Bring your list over from Kitsu, AniList or a MyAnimeList file, and press +1 after each episode',
    'K Sing: Music only takes the singer out, or finds a karaoke version, so you sing it yourself',
    'Ask Revi “any bad news today” for what went wrong in Singapore. It is also in the morning greeting',
    'Help and What’s new show short clips, so you can see how each part works',
    'Revi can draw pictures on your own laptop with ComfyUI. Say “draw a city at night”. It shows the time, and Stop cancels it',
    'The menu shows your profile picture',
    'The shortcut circles are solid, so they stay readable over any page',
    'Anime Cam follows fast hands and works in dim light. Fog needs an open mouth, and Anime Face is now flat 2D',
    'New sounds for Anime Jutsu and Revi',
    'LM Studio is now the only AI that runs on your laptop. Ollama is gone from Settings',
    'Phone Mic no longer drops when the phone screen turns off or you open another tab. It joins again by itself, even after a refresh',
    'Phone Mic gets ready by itself when you open K Sing, and its window looks right again',
    'The music bar shows the song you are singing in K Sing',
    'Turning a feature on or off asks you to Save or Cancel first',
    ['New: pick a colour for the whole app, or make your own. Settings → Look → Colour','look'],
    'Editing the menu and Games has its own look now, with Cancel, Save and arrows to move things on a phone',
    'Say “open music” or the name of any page to Revi and it really opens',
    'Revi’s settings are shorter: six choices, and the rest under More',
    'New models you add in LM Studio show up in Revi by themselves',
    'Revi has a new Anime look with three characters to pick. Open Revi, then its Settings → Look',
    ['Notes understand dates: type "revise CNN tomorrow 8pm" and the day and time are filled in','notes'],
    'Anime Cam: Anime Jutsu, Fog Mirror and Anime Face are now one page with three tabs, with smoother video',
    'K Sing: full screen shows the video with big lyrics',
    'The site opens faster, mostly on phones',
    'Search finds every page by its menu name, and can pass your question to Revi',
    'Files: the details at the top of a note (tags, dates) fold into one line',
    'Sudoku keeps your puzzle when you close the page, and the clock waits for you',
    'Pocket TCG packs show up on your first visit',
    'The guitar tuner turns the microphone off when you leave the page',
    'Help is shorter, and this list has its own tab'
  ]},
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
  ['search','Find your way',['Press <b>Ctrl K</b> on a laptop, or the search icon at the top on a phone, and type where you want to go: "timetable", "music", "sudoku".','<b>Overview</b> shows all your modules, with the next test first. Press one to open it. (In the Classic design it is called Project.)','On a phone, the buttons at the bottom can be changed in <b>Settings → Look → Start page & Mobile</b>.','Sign in with Google to keep your progress on every device. <b>Settings</b> is under your name.']],
  ['book','Do a quiz',['Open <b>Quiz</b>, tick the topics and press <b>Start</b>. <b>Unlimited</b> keeps going until you stop.','The small squares show how you did: green is right, red is wrong. Open <b>Wrong questions</b> to practise only those.','<b>Options</b> has the number of questions, the order and the timer.','Press <b>＋</b> to add questions from your notes or slides, or <b>New quiz</b> to start another one for the same module.','A short daily quiz is in the bell. Choose 3, 5, 10 or 15 minutes, or Off, from the gear on the Quiz page.']],
  ['calendar','Tests, projects and classes',['Open <b>Timetable</b> and press <b>＋</b>. Dates can be typed your way: 23/11, next Fri, or week 6 Sun.','You can also bring in a lesson plan as a PDF, picture or CSV. Check the rows before you save.','If a plan only says "Week 8", set the day Week 1 starts and the dates fill in.','<b>Classes</b> shows your weekly lessons. For reminders on your device, turn on notifications in <b>Settings → Features</b>.']],
  ['file','Notes and reminders',['Open <b>Notes</b>, type one line and press Enter. "Finish MLO lab friday 6pm" gets its day and time by itself.','Tick the circle when it is done. Finished notes stay under <b>Done</b> until you clear them.','The number on the bell counts what is due.']],
  ['folder','Your files',['On a laptop, open <b>Files</b> and link your study folder to read notes, slides, PDFs and Excel sheets here.','Click inside a Markdown note to edit it. <b>Ctrl Z</b> undoes, <b>Ctrl F</b> finds.','Your files stay on your device unless you sync or pin them.']],
  ['clipboard','Track a project',['Open <b>Tracker</b> and press <b>Add tracker</b> to keep the steps and to-do list of a project.','Link a project folder and it can fill in the steps for you.']],
  ['users','Friends',['Open <b>Friends</b> from your profile to add someone with a code or link, chat, and play together.','A <b>Nudge</b> reminds a friend who has been away.']],
  ['star','Revi, the AI guide',['Open <b>Revi</b> in the menu, or pick <b>Open Revi’s page</b> under ⋯ in the small Revi chat. In the small chat, press the microphone at the top and speak: Revi answers there, on screen and out loud. Press it again to stop. The first time each day it reads out your classes, notes, deadlines and quiz scores.','Say or type "open timetable", "brief me", "start a quiz" or "remind me to submit the report tomorrow at 3pm". These do not use any AI.','Ask for a picture any time: "show me a picture of an orchid" or "what does a volcano look like". Only the topic is sent, to Wikipedia.','Revi works out sums and dates itself, and checks your project notes or Wikipedia before answering questions about facts. The source is shown under the answer.','Type a question on any topic, or press the microphone and speak. After you wake it, it says hello and then listens. It answers on screen and out loud.','Press Back (top left) to return to your page with the small chat open.','Open its Settings (top right) to see this chat again, or change the look, voice, speed, sounds, or turn on hands-free.','Using LM Studio on a Windows laptop? Press the power button at the top to start or stop its server. The first time, it shows one command to run.','It uses the AI you chose in Settings → AI. Chats stay on this device.']],
  ['music','Sing, dance and read',['In <b>K Sing</b>, press <b>Music only</b> while a song plays to take the singer out. For a YouTube song it looks for a karaoke version instead.','<b>Dance</b> is in Games and in the Music window. Stand back so your whole body is in the picture, then copy the moves.','<b>Daily Read</b> has a five-minute Bible reading for each day, the Singapore news and one thing to learn.','<b>My Anime List</b> keeps track of what you watch. Press <b>Bring my list</b> to copy it from Kitsu, AniList or MyAnimeList.']],
  ['lock','Backup and privacy',['<b>Settings → Account</b> can save a backup file, bring one back, or remove your account.','Found a bug or have an idea? Use the <b>Feedback</b> tab here. You can see its status below the form.']]
];
/* Short silent clips of the app with made-up data. They load only when a section is open and on screen.
   Files: assets/help/<name>-light and -dark, .mp4 with a .webp still. Recorded from the app itself. */
const HELP_CLIPS={
  search:'Search opens a page by its name',quiz:'Pick topics, start, and check an answer',timetable:'Add a test and see it in its week',
  notes:'A note gets its day and time from your words',tracker:'Add a project and tick off its steps',games:'Playing chess against the computer',
  booth:'Photo Booth: a strip with a frame and stickers',revi:'Revi answers with cards',circle:'The round button opens your shortcuts',look:'Pick a colour for the whole app'
};
const HELP_SEE={'Find your way':'search','Do a quiz':'quiz','Tests, projects and classes':'timetable','Notes and reminders':'notes','Track a project':'tracker','Games and tools':'games','Revi, the AI guide':'revi'};
function helpClip(name){
  if(!HELP_CLIPS[name])return '';
  const ink=getComputedStyle(document.body).color.match(/[\d.]+/g)||[0,0,0],dark=ink[0]*1+ink[1]*1+ink[2]*1>384,file='assets/help/'+name+(dark?'-dark':'-light');
  return `<figure class="help-clip"><video muted loop playsinline preload="none" poster="${file}.webp" data-src="${file}.mp4" width="860" height="560" aria-label="${esc(HELP_CLIPS[name])}"></video><button type="button" class="help-clip-b" data-help-clip aria-label="Play">${HELP_PLAY}</button><figcaption>${esc(HELP_CLIPS[name])}</figcaption></figure>`;
}
const HELP_PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',HELP_PAUSE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5.5h3.5v13H7zM13.5 5.5H17v13h-3.5z" fill="currentColor"/></svg>';
function helpClipsStart(){
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.connection?.saveData;
  const play=(v,on)=>{
    if(on&&!v.src)v.src=v.dataset.src;
    if(on)v.play().catch(()=>{});else v.pause();
  };
  const look='IntersectionObserver' in window&&!calm?new IntersectionObserver(list=>list.forEach(e=>{if(!e.target.dataset.held)play(e.target,e.isIntersecting)}),{threshold:.6}):null;
  app.querySelectorAll('.help-clip').forEach(box=>{
    const v=box.querySelector('video'),b=box.querySelector('button');
    const show=()=>{b.innerHTML=v.paused?HELP_PLAY:HELP_PAUSE;b.setAttribute('aria-label',v.paused?'Play':'Pause');box.classList.toggle('on',!v.paused)};
    v.addEventListener('play',show);v.addEventListener('pause',show);
    const flip=()=>{const on=v.paused;v.dataset.held=on?'':'1';play(v,on)};
    b.addEventListener('click',flip);v.addEventListener('click',flip);
    v.addEventListener('error',()=>{box.hidden=true});
    look?.observe(v);
  });
}
/* the games in the guide follow what is switched on */
function helpGuide(admin){
  const list=[...HELP_GUIDE];
  if(FEAT.games)list.splice(5,0,['gamepad','Games and tools',[...GAMES.map(g=>`<b>${esc(g.name)}</b>: ${esc(g.desc)}`),'<b>Fun</b> also has the direction map, language lessons, guitar chords and more. <b>Surprise me</b> picks one for you.']]);
  if(!FEAT.ai)list.splice(list.findIndex(x=>x[0]==='star'),1);
  if(admin)list.push(['shield','For admins',['<b>Admin</b> has accounts and roles, visits, feedback and what each kind of account can open.','<b>Analytics</b> checks songs, videos and storage, has ideas for the site, and Hacker checks tries 14 common attacks on it.','<b>Smart Watch Folder</b> plays your own videos, joins clips and makes videos smaller.'],true]);
  return list;
}
const helpSeen=()=>ls.get('amlq-seen-ver','')===APP_VER;
function helpDot(){const b=document.querySelector('#app-nav [data-page="help"]');if(b)b.classList.toggle('dot',!helpSeen())}
let HELP_TAB='guide',HELP_VER_PAGE=0;
function helpPage(tab){
  if(VIEW!=='help')FB.from=VIEW;
  if(tab)HELP_TAB=tab;
  if(HELP_TAB==='feedback')HELP_TAB='fb';
  if(!['guide','new','fb'].includes(HELP_TAB))HELP_TAB='guide';
  VIEW='help';RV=null;
  if(HELP_TAB==='new')ls.set('amlq-seen-ver',APP_VER);
  const isAdm=!!(ISADMIN||(typeof bonusQuizOwner==='function'&&bonusQuizOwner()));
  const perPage=5,totalPages=Math.max(1,Math.ceil(CHANGES.length/perPage));
  HELP_VER_PAGE=Math.max(0,Math.min(HELP_VER_PAGE,totalPages-1));
  const pageStart=HELP_VER_PAGE*perPage,pageEnd=pageStart+perPage;
  const tabs=[['guide','Guide'],['new',`What’s new${helpSeen()?'':' <span class="help-new">new</span>'}`],['fb','Feedback']];
  const verCard=(c,i,hidden)=>`<details class="zone help-sec help-ver" data-vidx="${i}"${i===pageStart?' open':''}${hidden?' hidden':''}><summary class="help-vh"><b>Version ${esc(c.v)}</b>${i===0?'<span class="help-new">latest</span>':''}<span class="mut">${esc(c.d)}</span></summary><ul>${c.items.map(x=>Array.isArray(x)?`<li>${esc(x[0])}${helpClip(x[1])}</li>`:`<li>${esc(x)}</li>`).join('')}</ul></details>`;
  const find=(what,label)=>`<input id="help-q" class="help-q" type="search" placeholder="${what}" aria-label="${label}" autocomplete="off"><p id="help-none" class="mut" hidden>Nothing found. Try another word, or send it as Feedback.</p>`;
  const body=HELP_TAB==='fb'?fbHTML():HELP_TAB==='guide'
    ?`${find('Search the guide','Search the guide')}<div class="help-list">${helpGuide(isAdm).map(([icon,title,steps,admin],i)=>`<details class="zone help-sec"${i===0?' open':''}><summary><span class="help-ic" aria-hidden="true">${ic(icon)}</span>${esc(title)}${admin?' <span class="help-new">Admin</span>':''}</summary>${helpClip(HELP_SEE[title])}<ul>${steps.map(x=>`<li>${x}</li>`).join('')}</ul></details>`).join('')}</div>`
    :`${find('Search every version','Search what is new')}<div class="help-list" id="help-ver-list">${CHANGES.map((c,i)=>verCard(c,i,i<pageStart||i>=pageEnd)).join('')}</div>
      <div class="help-pager" id="help-ver-pager">
        <button type="button" class="chip" data-hvp="${HELP_VER_PAGE-1}" ${HELP_VER_PAGE<=0?'disabled':''}>Newer</button>
        <span class="mut">${pageStart+1} to ${Math.min(pageEnd,CHANGES.length)} of ${CHANGES.length}</span>
        <button type="button" class="chip" data-hvp="${HELP_VER_PAGE+1}" ${HELP_VER_PAGE>=totalPages-1?'disabled':''}>Older</button>
      </div>`;
  app.innerHTML=`<div class="dashboard-head"><div><h2>Help</h2><p class="mut">Version ${APP_VER}</p></div>${signedOutVisitor()?'':`<button type="button" class="btn" data-a="guide-start">${ic('star')} Guide me</button>`}</div>
  <div class="help-tabs" role="tablist">${tabs.map(([k,l])=>`<button role="tab" class="chip${HELP_TAB===k?' on':''}" aria-selected="${HELP_TAB===k}" data-a="help-tab" data-v="${k}">${l}</button>`).join('')}</div>
  ${body}`;
  helpDot();
  helpClipsStart();
  app.querySelectorAll('[data-hvp]').forEach(btn=>btn.addEventListener('click',()=>{
    HELP_VER_PAGE=Number(btn.dataset.hvp)||0;helpPage();window.scrollTo(0,0);
  }));
  const hq=document.getElementById('help-q');
  if(hq)hq.addEventListener('input',()=>{
    const q=hq.value.trim().toLowerCase();let n=0;
    const pager=document.getElementById('help-ver-pager');
    if(pager)pager.hidden=!!q;
    app.querySelectorAll('.help-sec').forEach((d,i)=>{
      const isVer=d.classList.contains('help-ver');
      const vIdx=Number(d.dataset.vidx);
      const inPage=!isVer||(vIdx>=pageStart&&vIdx<pageEnd);
      const hit=q?d.textContent.toLowerCase().includes(q):inPage;
      d.hidden=!hit;
      if(hit)n++;
      d.open=q?hit:(i===(isVer?pageStart:0));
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
