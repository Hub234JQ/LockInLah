/* ----- Help: a short user guide and "What's new" (the version history). A dot on Help shows until you open What's new. ----- */
const APP_VER='5.0';
/* The old long list. New changes go into WHATS_NEW below, one short line each (that is the list people see, and Revi reads) */
const CHANGES=[
  {v:'5.0',d:'26 Dec 2026',items:[
    ['Revi can now do things for you: say "quiz me on statistics", "resume my quiz", "remind me to pack my PE kit at 7am", "my bio test is on 12 Jan", "what should I revise?" or "open weather". It asks Yes or No before deleting or sending anything','revi'],
    ['LockInLah starts faster on phones: each page’s code now loads the first time you open that page','app'],
    ['Weather: 3D roads, parks, canals, tropical trees, brighter buildings and sharper aerial satellite ground across Singapore','weather'],
    ['New: AI Story in Games makes a comic from your idea. Choose what happens on the next page, use your own characters, change the words and save a page as a picture','aistory'],
    ['Languages is new: a path of short lessons with hearts, sentences to build, your words and a daily goal. Your old progress and own words are kept','lang'],
    ['Bible has four tabs: Today, Bible, Plans and Saved. Tap a verse to colour it, save it or make a picture, and swipe to turn the page','daily'],
    ['Dance: search any dance video and follow it next to your camera. On a laptop you get a score. Left and right are now compared the right way round','dance'],
    'The first guide opens each page for you, has one Skip button, and its boxes are solid in Glass',
    'Offline Tools is in Cool stuff too, and Court Finder says plainly that free courts open on ActiveSG',
    ['Revi now searches the web first and answers with numbered sources. Tap a number to see where it comes from, then ask a follow-up','ask'],
    'Revi: pick where it looks (web, my notes, papers, forums, news), press Deep for a longer answer, and find old questions in Library. The talking page is under Voice',
    ['Alerts looks like Notes now: plain rows, the module colour, and how soon on the right','notes'],
    ['Rows on every page have space at both ends when you point at them','overview'],
    ['K Sing: new songs today show in about 3 seconds, and the Revi button no longer covers the words on a phone','ksing'],
    ['Friends: the chat fits a phone with the message box always in view, links can be tapped, and a message that fails to send is kept. Search now works','friends'],
    ['Profile is one simple list: Friends, Leaderboard, Settings, Help and Sign out','profile'],
    ['Chess: clearer pieces, a game that is not finished stays when you leave or reload, and more kinds of draw','chess'],
    ['Mines: Medium and Hard fit a phone. Hold a square to put one flag','mines'],
    ['Anime quiz: the picture, the four answers and Next fit on one phone screen','animequiz'],
    ['Files: notes save by themselves while you type, and a note you changed in Obsidian is never written over without asking','files'],
    ['Files: formulas such as $x^2$ are drawn, notebooks show their results, and code has a copy button','files'],
    'Changes made on your phone and laptop at the same time are now both kept',
    'Back after a quiz or Retry missed now takes one press',
    ['New: Weather in Cool stuff. A 3D map of Singapore with the live 2-hour forecast for each area, the sky follows the time of day, and pretend disasters to play with','weather'],
    ['New: Court Finder in Cool stuff. Pick a sport and a day to see every free ActiveSG court, find halls near you, and keep your bookings with a reminder','courts'],
    ['New: Ice Breaker in Games. Seven quick games for a new class or group, and it can pick a person or make groups','icebreaker'],
    ['All pages has a search box, your five most used pages and the pages you opened last','all'],
    ['Photo Booth: ten layouts, more frames and photo styles, and a Library that keeps every picture you save','booth'],
    'Bus times: the minutes count down steadily, and the buses stay in number order',
    'Overview: slide the books and the middle one comes forward',
    'Home has new pictures, and every page has a Back arrow, on a laptop too',
    'Phone Mic: phones can join again. They stopped at “Could not connect”',
    'Quiz: the longest answer is no longer the giveaway. 141 questions have new wrong answers, and quizzes made by AI follow the same rule',
    'Daily 5-Min Quiz: the answers come in a new order each time, and Continue is no longer under the Revi button',
    'Revi: the page fits a phone without sliding, and the round arrow sits in the middle above the questions',
    'K Sing and Rhythm have a Back arrow while a song is playing',
    'Phone and laptop: a change on one device shows on the other by itself, and an open game no longer saves an old copy over the new one',
    'Notes: a long note keeps every word, and the note window has clear Done and Edit buttons',
    'Timetable: easier to read on a phone, and deleting a test or project now asks first',
    'Questions like Delete or Rename now open in our own box everywhere, not a grey browser box',
    'Pocket TCG fits a phone better: decks, deck checks and Battle are easier to read',
    'Projects has search and alerts at the top',
    'Starting a quiz no longer says the number of questions twice',
    'Languages: pick a topic for Match and Speak too, not only lessons',
    'Chess: Start game is near the top on a phone, and the look of the board is one line',
    'Languages: words you got wrong come back first, and you can practise just those',
    'Anime quiz: Start is near the top, and the other choices are inside Options',
    'The phone menu follows what you press. Study, Games and Cool stuff show only their own main pages. The home page shows Home, All and Profile',
    'All lists every page in one place. Study has it too, for Notes, Files and Tracker',
    'New here? Overview, Quiz and Projects now show what to press first',
    'Photo Booth: the photo strip no longer covers the buttons and QR code',
    'Files and Anime Watch have a back button, and Files has search and alerts at the top',
    'Timetable, Daily Quiz and Tracker are less crowded on a phone. Timetable: tests or projects only is now inside Filter',
    'Analytics is tidier: pick what to check at the top, and one line tells you what it finds',
    'New design: flat, calmer pages with bigger text and a colour for each module. Prefer the old one? Settings → Look → Design → Classic (v1)',
    ['Revi now opens beside your page and answers with cards: next test, notes, classes, quiz results. Ask "what is due this week" or "brief me"','revi'],
    ['The tools circle is back on the round button. Hold it to ask Revi, or swap the two in Settings → Look → Round button','circle'],
    'Talk to Revi in the small chat: press the microphone, speak, and it answers there',
    ['New: Photo Booth in Games. Take a photo strip, add frames, stickers and drawings, and let friends scan a code for their own copy','booth'],
    'Ideas (owner only): one list with filters. New things from the internet sit beside the picked ones, each with pictures, a video and steps',
    'New: Bible in Offline Tools. Five minutes of the Bible a day, the day’s Singapore news, and Learn Something New: one topic a day that is not for school. Your place and streak are kept',
    'New: Dance in Games, also in the Music window. Copy the moves in front of the camera and it scores you. The camera picture never leaves your device',
    'New: My List for anime and manga. Bring your list over from Kitsu, AniList or a MyAnimeList file, and press +1 after each episode or chapter',
    'My List stays in step with Kitsu and AniList. Read a chapter in Mihon with the same account, and it shows up here with the chapter you are at',
    'Anime Cam: Anime Character puts a real drawn anime head on you, over your own camera picture. It turns left, right, up and down, blinks, smiles and talks with you. Use Head size to fit your face. A friend beside you gets one too',
    'Files: code is easy to read again in light mode',
    'New Home: pick a part. The menu then only shows those pages. Press back or Home to pick again. Search still finds everything. Turn it off in Settings, Features',
    'Help: a guide with a clip for every page. Press a row to open it, or pick a group',
    'K Sing: Music only takes the singer out, or finds a karaoke version, so you sing it yourself',
    'Ask Revi “any bad news today” for what went wrong in Singapore. It is also in the morning greeting',
    'Help and What’s new show a short clip and where to go, with no long text','Alerts: the tab names and numbers no longer overlap on a phone','Projects is now a list with the colour of each book, and Edit project fits on one screen','Sudoku and Mines: every button fits beside the round button on a phone','Settings: Features is a list of switches, and the open tab is always in view on a phone','Chess, Languages and Guitar have the same tabs as the other pages, with shorter names',
    'Revi can draw pictures on your own laptop with ComfyUI. Say “draw a city at night”. It shows the time, and Stop cancels it',
    'The menu shows your profile picture',
    'The shortcut circles are solid, so they stay readable over any page',
    'Anime Cam follows fast hands and works in dim light. Fog needs an open mouth',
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
    'Anime Cam: Anime Jutsu, Fog Mirror and Anime Character are now one page with three tabs, with smoother video',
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
  ['file','Notes and reminders',['Open <b>Notes</b>, type one line and press Enter. "Finish MLO lab friday 6pm" gets its day and time by itself.','Tick the circle when it is done. Finished notes stay under <b>Done</b> until you clear them.','The number on the bell counts what is due.','<b>Alerts → Routines</b>: Revi does something by itself at a set time, like a Morning brief every day or This week every Sunday night. They run while LockInLah is open, or the next time you open it that day. Admins can also add My email after connecting Gmail.']],
  ['folder','Your files',['On a laptop, open <b>Files</b> and link your study folder to read notes, slides, PDFs and Excel sheets here.','Click inside a Markdown note to edit it. <b>Ctrl Z</b> undoes, <b>Ctrl F</b> finds.','Your files stay on your device unless you sync or pin them.']],
  ['clipboard','Track a project',['Open <b>Tracker</b> and press <b>Add tracker</b> to keep the steps and to-do list of a project.','Link a project folder and it can fill in the steps for you.']],
  ['users','Friends',['Open <b>Friends</b> from your profile to add someone with a code or link, chat, and play together.','A <b>Nudge</b> reminds a friend who has been away.']],
  ['star','Revi, the AI guide',['Open <b>Revi</b> in the menu and type a question. Revi searches the web, reads the best pages and writes a short answer with small numbers. Tap a number to open that page.','<b>Links</b> lists every source, <b>Pictures</b> and <b>Videos</b> show more. Type under the answer to ask a follow-up: Revi remembers what you are talking about.','You can just talk to it: a bad day, an opinion, a joke or a riddle. Ask “will it rain tomorrow”, “100 usd to sgd”, “how do I get to Orchard from Bishan”, “who is the CEO of Apple” or “solve 2x + 5 = 17” and it answers at once, without an AI.','Revi picks where to look by itself: the web, or your notes when you ask about your notes or a file. <b>Deep</b> looks in more places and writes a longer answer, so it takes longer.','The paper clip takes a picture, a file or a whole <b>Folder</b>. You can also attach a Word, PowerPoint, Excel, PDF, CSV, picture, text or zip file and ask Revi to edit, convert, merge or create a new file. Revi asks up to 5 short questions when something is unclear, keeps the original for <b>Undo</b>, shows a before-and-after <b>Preview</b>, and keeps your files on this device only.','The ring at the top is <b>Revi’s memory</b>: how much of a long chat fits, the facts it knows about you, and every chat you kept. Say "remember that my exam is on Friday" to add a fact.','<b>Library</b> keeps your questions on all your devices. Delete one with its bin, or set how long they stay in Settings → AI → Chat history.','Without an AI you still get the best links and what they say. With one, Revi writes the answer. Always check important facts by opening the source.','Press <b>Voice</b> for the talking page: press the microphone and speak, and it answers on screen and out loud. It also reads out your day, and draws pictures. The magnifier there brings you back.','Say or type "open timetable", "brief me", "start a quiz" or "remind me to submit the report tomorrow at 3pm". These do not use any AI.','Chats stay where they are after a refresh. <b>Private chat</b> (Voice → Settings) stays on this device and is never saved to your account.','Using LM Studio on a laptop? Turn on <b>Use on my phone</b> in Settings → AI → LM Studio. The phone must be signed in to the same Google account, and the laptop must be on with this site open.','It uses the AI you chose in Settings → AI.']],
  ['music','Sing, dance and read',['In <b>K Sing</b>, press <b>Music only</b> while a song plays to take the singer out. For a YouTube song it looks for a karaoke version instead.','<b>Dance</b> is in Games and in the Music window. Stand back so your whole body is in the picture, then copy the moves.','<b>Bible</b> has a five-minute Bible reading for each day, and News has the Singapore news.','<b>Learn Something New</b> (Study) shows one new topic a day that has nothing to do with school, with one quick question. No topic comes back.','<b>Piano</b> (Cool stuff) plays with the laptop keys, the mouse or your fingers. Pick a song and press Learn it, or record your own.','<b>My List</b> keeps track of the anime you watch and the manga you read. Press <b>Link my accounts</b> to copy your list from Kitsu, AniList or MyAnimeList.','Reading in Mihon? Link Kitsu or AniList there (<b>Settings → Tracking</b>) and the same account in My List. Chapters you read on the phone show up here.','<b>Anime Cam → Anime Character</b> turns your face into an anime character that copies you. Pick <b>Hand frame</b> to show it only between your fingers.']],
  ['lock','Backup and privacy',['<b>Settings → Account</b> can save a backup file, bring one back, or remove your account.','Found a bug or have an idea? Use the <b>Feedback</b> tab here. You can see its status below the form.']]
];
/* What people see on Help: a name, where to go, and a short silent clip with made-up data. No other text.
   [clip, name, where to go, the page's name in quick search, new in this version]. A page you cannot open is left out.
   A clip loads and plays only when you press it. Files: assets/help/<clip>-light and -dark, .mp4 with a .webp still. Recorded from the app itself. */
/* one guide for every page: [clip, name, where to go, page, new, group]. The clips are in assets/help (light and dark) */
const HELP_GROUPS=[['study','Study'],['fun','Games'],['anime','Cool stuff'],['media','Entertainment'],['app','You and settings']];
const HELP_CARDS=[
  ['home','Home: pick a part','Home in the menu','Home',1,'study'],
  ['all','All pages in one list','All in the menu, on Home','All pages',1,'study'],
  ['overview','Overview','Press a book to see its test','Overview',0,'study'],
  ['quiz','Quiz','Quiz → pick topics → Start','Quiz',0,'study'],
  ['projects','Projects','Overview → Projects → ＋','Projects',0,'study'],
  ['timetable','Timetable: add a test','Timetable → ＋','Timetable',0,'study'],
  ['classes','Timetable: your classes','Timetable → Classes','Timetable',0,'study'],
  ['notes','Notes','Notes → type it → Enter','Notes',0,'study'],
  ['files','Files','Files → Link folder → pick a file','Files',0,'study'],
  ['tracker','Tracker','Tracker → Add tracker','Tracker',0,'study'],
  ['ask','Revi: ask with sources','Revi → type a question → Enter','Revi',2,'study'],
  ['revi','Revi: small chat','Hold the round button','Revi',1,'study'],
  ['lang','Languages','Study → Languages → press the round lesson','Languages',1,'study'],
  ['map','Direction Map','Study → Direction Map → type a place','Direction Map',0,'study'],
  ['daily','Bible','All pages → Bible → Bible tab → tap a verse','Bible',1,'study'],
  ['learn','Learn Something New','Study → Learn Something New. One new topic each day','Learn Something New',1,'study'],
  ['news','News','Study → News','News',1,'study'],
  ['games','All games','Games → pick one','Games',0,'fun'],
  ['tcg','Pocket TCG','Games → Pocket TCG → open a pack','Pocket TCG',0,'fun'],
  ['animequiz','Anime Quiz','Games → Anime Quiz → Start','Anime Quiz',0,'fun'],
  ['chess','Chess','Games → Chess → Start game','Chess',0,'fun'],
  ['aistory','AI Story: make a comic','Games → AI Story → type an idea → Start','AI Story',1,'fun'],
  ['boardgames','Board Games','Games → Board Games → pick a board or card game','Board Games',1,'fun'],
  ['sports','Sports','Games → Sports → pick Bowling, Pool, Table Tennis or Soccer','Sports',1,'fun'],
  ['icebreaker','Ice Breaker','Games → Ice Breaker → pick a game','Ice Breaker',1,'fun'],
  ['sudoku','Sudoku','Games → Puzzles → Sudoku','Sudoku',0,'fun'],
  ['mines','Mines','Games → Puzzles → Mines','Mines',0,'fun'],
  ['blocks','Block Drop','Games → Puzzles → Block Drop','Block Drop',0,'fun'],
  ['jutsu','Anime Jutsu','Cool stuff → Anime Cam → make the hand sign','Anime Cam',0,'anime'],
  ['fog','Fog Mirror','Cool stuff → Anime Cam → Fog Mirror','Anime Cam',0,'anime'],
  ['character','Anime Character','Cool stuff → Anime Cam → Anime Character','Anime Cam',1,'anime'],
  ['booth','Photo Booth','Cool stuff → Photo Booth','Photo Booth',1,'anime'],
  ['dance','Dance','Cool stuff → Dance → Copy a video → search','Dance',1,'anime'],
  ['courts','Court Finder','Cool stuff → Court Finder → pick a day','Court Finder',1,'anime'],
  ['weather','Weather','Cool stuff → Weather → switch between 3D Map and SG Drive wallpaper','Weather',1,'anime'],
  ['cooking','Cooking Guide','Cool stuff → Cooking Guide → paste a video link','Cooking Guide',1,'anime'],
  ['ksing','K Sing','Cool stuff → K Sing → search a song','K Sing',0,'anime'],
  ['rhythm','Rhythm','Cool stuff → K Sing → Rhythm','Anime Rhythm',0,'anime'],
  ['music','Music panel','Round button → Music','Music panel',0,'anime'],
  ['piano','Piano','Cool stuff → Piano → pick a song → Learn it','Piano',1,'anime'],
  ['guitar','Guitar','Cool stuff → Guitar','Guitar',0,'anime'],
  ['ent','Entertainment','Home → Entertainment','Entertainment',2,'media'],
  ['watch','Anime Watch','Entertainment → Anime → search → press a picture','Anime Watch',0,'media'],
  ['manga','Manga','Entertainment → Manga → Browse → pick one','Manga',0,'media'],
  ['mylist','My List','Entertainment → My List','My List (anime and manga)',1,'media'],
  ['search','Find any page','Search icon at the top, or Ctrl K','',0,'app'],
  ['circle','Your shortcuts','Press the round button','',1,'app'],
  ['profile','Profile','Profile in the menu','Profile',0,'app'],
  ['friends','Friends','Profile → Friends → Chat','Friends',2,'app'],
  ['leaders','Leaderboard','Profile → Leaderboard','Leaderboard',0,'app'],
  ['look','Settings: colours and design','Settings → Look','Settings — Look',1,'app'],
  ['features','Settings: turn pages on or off','Settings → Features','Settings — Features',0,'app'],
  ['ai','Settings: pick the AI','Settings → AI','Settings — AI',0,'app'],
  ['connections','Settings: connections','Settings → Connections','Settings — Connections',0,'app'],
  ['account','Settings: backups','Settings → Account','Settings — Account',0,'app']
];
/* pages with no recorded clip yet: show the page's picture instead of a broken image */
const HELP_NO_CLIP={boardgames:'board-games',sports:'sports',weather:'weather',cooking:'cooking'};
const helpThumb=(clip,end)=>Object.hasOwn(HELP_NO_CLIP,clip)?`<span class="help-art" aria-hidden="true">${typeof ndPicture==='function'&&ndPicture(HELP_NO_CLIP[clip])||''}</span>`:`<img src="assets/help/${clip}${end}" alt="" width="86" height="56" loading="lazy" decoding="async">`;
function helpClip(name,label){
  if(Object.hasOwn(HELP_NO_CLIP,name))return '';
  const file='assets/help/'+name+(helpDark()?'-dark':'-light');
  return `<figure class="help-clip"><video muted loop playsinline preload="none" poster="${file}.webp" data-src="${file}.mp4" width="860" height="560" aria-label="${esc(label)}"></video><button type="button" class="help-clip-b" data-help-clip aria-label="Play">${HELP_PLAY}</button></figure>`;
}
const HELP_PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',HELP_PAUSE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5.5h3.5v13H7zM13.5 5.5H17v13h-3.5z" fill="currentColor"/></svg>';
function helpClipsStart(){
  /* nothing plays by itself: press a clip (or open a row in the guide). One at a time, and it stops when you scroll past it */
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.connection?.saveData;
  const play=(v,on)=>{
    if(on&&!v.src)v.src=v.dataset.src;
    if(on)app.querySelectorAll('.help-clip video').forEach(o=>{if(o!==v)o.pause()});
    if(on)v.play().catch(()=>{});else v.pause();
  };
  const look='IntersectionObserver' in window?new IntersectionObserver(list=>list.forEach(e=>{if(!e.isIntersecting)e.target.pause()})):null;
  app.querySelectorAll('.help-clip').forEach(box=>{
    const v=box.querySelector('video'),b=box.querySelector('button');
    const show=()=>{b.innerHTML=v.paused?HELP_PLAY:HELP_PAUSE;b.setAttribute('aria-label',v.paused?'Play':'Pause');box.classList.toggle('on',!v.paused)};
    v.addEventListener('play',show);v.addEventListener('pause',show);
    const flip=()=>play(v,v.paused),row=box.closest('details');
    row?.addEventListener('toggle',()=>play(v,row.open&&!calm));
    b.addEventListener('click',flip);v.addEventListener('click',flip);
    v.addEventListener('error',()=>{box.hidden=true});
    look?.observe(v);
  });
}
const helpDark=()=>{const ink=getComputedStyle(document.body).color.match(/[\d.]+/g)||[0,0,0];return ink[0]*1+ink[1]*1+ink[2]*1>384};
/* Classic, and Home turned off, have no Study and Cool stuff */
const helpWhere=(path,page)=>{const where=!areasOn()?path.replace(/^(?:Study|Cool stuff|Entertainment) → /,'Games → '):entOn()?path:path.replace('Entertainment → ','Cool stuff → ');return page?`<button type="button" class="help-go" data-help-go="${esc(page)}">${esc(where)}</button>`:`<p class="help-go">${esc(where)}</p>`};
/* a guest (not signed in) only sees help for what a guest can open */
const HELP_GUEST={games:'games',tcg:'tcg',animequiz:'animequiz',chess:'chess',icebreaker:'icebreaker',boardgames:'puzzles',sports:'puzzles',sudoku:'puzzles',mines:'puzzles',blocks:'puzzles',jutsu:'jutsu',fog:'fog',character:'jutsu',booth:'booth',dance:'dance',courts:'courts',weather:'weather',ksing:'ksing',rhythm:'rhythm',piano:'piano',guitar:'guitar',lang:'lang',map:'map',daily:'read',learn:'learn',news:'news'};
const helpOpenTo=()=>{const pages=new Map(cmdCatalog().map(x=>[x.t,x])),guest=signedOutVisitor();return HELP_CARDS.filter(c=>guest?HELP_GUEST[c[0]]&&window.hasPerm?.(HELP_GUEST[c[0]])!==false:!c[3]||pages.has(c[3])).map(c=>c[5]==='media'&&!entOn()?[...c.slice(0,5),'anime']:c)};
/* What's new: a list by update, newest first. One line says what changed; press it for the clip and the way there.
   [new|better|fixed, icon, what it is, what changed, where to go, page, clip]. Update numbers are the app shell numbers */
const WHATS_NEW=[
{n:799,d:'2027-01-01',items:[['fix','spark','Search & Phone Menu','Mobile folder pop-ups now scroll smoothly by touch, and keyboard focus outlines show clearly on Quick Search and folder menu items','Search','','']]},
{n:798,d:'2026-12-31',items:[['fix','spark','Weather','3D Map: the car now starts on open ground (not inside a building) and is bigger on the photo-real city; phone layout keeps the arrows clear of the menu button','Weather','','']]},
{n:797,d:'2026-12-31',items:[['fix','spark','Weather','3D Map: the car no longer gets stuck on the bumpy photo-real ground, the camera follows from a little higher so the city looks sharper, and explosions show in front of buildings','Weather','','']]},
{n:796,d:'2026-12-31',items:[['new','spark','Weather','3D Map: drive a car through the real city (arrow keys or on-screen arrows), Where am I shows a pin at your spot, sharper photo-real buildings, rain as streaks, disasters fixed on the photo-real city','Weather','','']]},
{n:795,d:'2026-12-31',items:[['fix','spark','Weather','3D Map and Real 3D are now one tab: it opens on the real city with live weather (rain, clouds, lightning, time of day, lit windows at night). Whole island shows the island map','Weather','','']]},
{n:794,d:'2026-12-31',items:[['new','spark','Weather','New Real 3D tab: Singapore from real data (satellite ground and real building shapes, or the photo-real city with your own free Cesium ion key). Pick Meteor, Tornado, Flood, Lightning, Earthquake or Tsunami and tap the city','Weather','','']]},
{n:793,d:'2026-12-31',items:[['new','spark','Weather','SG Drive looks more real: street lamps and headlights glow, buildings have smaller windows lit in different colours, and the red tail-light smear is softer','Weather','','']]},
{n:792,d:'2026-12-31',items:[['fix','bolt','Weather','The 3D map and SG Drive run smoother: they lower detail by themselves when the computer is slow, and the moving background pauses on 3D pages','Weather',''],['fix','spark','Look','Time of day buttons now show a small sky for each time, and the City keeps the same buildings at every time','Settings','','']]},
{n:791,d:'2026-12-31',items:[['better','map','Weather','Merged SG Drive into Weather: switch between the 3D Map and SG Drive live wallpaper, with real-time Singapore weather, rain, lightning and Drive nearby buttons','Cool stuff → Weather','Weather','']]},
{n:790,d:'2026-12-31',items:[['new','spark','Look','Settings > Look > Scene has Time of day buttons (Auto, Morning, Afternoon, Evening, Night) to try each sky','Settings','','']]},
{n:788,d:'2026-12-31',items:[['new','spark','Look','Every scene now follows the clock: morning, afternoon, evening and night skies','Settings',''],['fix','bolt','Look','The moving scene pauses while the AI is answering and moves slower away from Home, so the site and AI run faster','Settings','','']]},
{n:787,d:'2026-12-31',items:[['new','map','SG Drive','New 3D live wallpaper: watch a car drive through 10 areas of Singapore (Marina Bay, Orchard, Chinatown, Sentosa, Punggol and more) with wet streets, city lights, traffic and a full-screen Wallpaper mode','Cool stuff → Weather','Weather','']]},
{n:786,d:'2026-12-31',items:[['new','spark','Weather','When it rains, the 3D map\'s roads turn dark and shiny, street lights glow on them at night, and the city fills with mist','Weather','','']]},
{n:785,d:'2026-12-31',items:[['fix','spark','Revi','Revi\'s anime character window now only sends her picture to LockInLah itself','Revi','','']]},
{n:784,d:'2026-12-31',items:[['fix','spark','Revi','LockInLah starts lighter: Revi\'s big page now loads the first time you open Revi or the chat, not at every start','Revi','','']]},
{n:783,d:'2026-12-30',items:[['new','spark','Anime Cam','New Sword Rain tab: hundreds of flying swords follow your hand. Open palm makes a shield, point to lead them, fist to gather, rock sign to make them rain','Anime Cam','','']]},{n:777,d:'2026-12-30',items:[['fix','file','Notes','Long note details now scroll smoothly so you can keep typing more','Notes','','']]},{n:773,d:'2026-12-30',items:[['better','spark','Revi','Every Revi mode has the same top bar: mode menu and Chat menu. Typing bar buttons all look the same','Revi','','noema']]},{n:772,d:'2026-12-30',items:[['better','spark','Revi','Phones use the same layout as laptops: Vision, Pilot and Flow sit in the typing bar. Private chat looks the same as a normal chat','Revi','','noema']]},
{n:771,d:'2026-12-30',items:[['new','home','Home','New eye button beside the scenes: it hides everything so you see only the moving scene. Tap, click or press any key to bring it back','Home','','']]},{n:770,d:'2026-12-30',items:[['fix','spark','Revi','Asking Revi what she looks like no longer searches the web for a picture and hides her','Revi','','noema']]},{n:769,d:'2026-12-30',items:[['better','spark','Revi','Tidier top bar: one Voice menu (mode, HUD or Waifu) and one Chat menu (new, private, transcript, memory); full screen removed','Revi','','noema'],['new','spark','Revi','Waifu moves when asked: wave, nod, dance, bow, spin and more. She knows how she looks, and you can talk over her to stop her (Settings > Voice)','Revi','','noema']]},
{n:768,d:'2026-12-30',items:[['better','home','Home','More realistic moving scenes (Aurora, Hanabi, Sea and City): smoother lights, natural clouds and coastlines, soft water reflections, tiny scale details and no oval moon on phones','Home','','']]},
{n:766,d:'2026-12-30',items:[['new','home','Home','New moving scenes: a moonlit Sea with a lighthouse and sailboat, and a night City with windows, searchlights, a plane and a train. The flat pictures are gone','Home','','']]},
{n:765,d:'2026-12-30',items:[['fix','file','Notes','The date on each note sits in the middle of the row, in line with edit and delete','Notes','','']]},
{n:764,d:'2026-12-30',items:[['fix','home','Home','No more hard line across the sky in the Hills, Sea, Neon and wall pictures, and to-do cards fill the row','Home','','']]},
{n:763,d:'2026-12-30',items:[['better','bell','Alerts','Alert settings is cleaner: a back arrow, each setting in its own panel, one row of options and on/off switches','Alerts','','']]},
{n:761,d:'2026-12-30',items:[['fix','file','Notes','Note rows are calmer: no second tick, and edit and delete only show when you point at a note','Notes','','']]},{n:760,d:'2026-12-30',items:[['better','bell','Alerts','Routines tab is tidier: Gmail shows only important emails (3 at a time, Show more), hides codes, receipts and newsletters, and old error cards go away','Alerts','','']]},{n:759,d:'2026-12-30',items:[['fix','spark','Revi','Routine cards come back if the page updates itself, and after Connect Gmail the inbox summary starts by itself','Revi','','noema']]},
{n:758,d:'2026-12-30',items:[['fix','file','Notes','Edit and delete on a note sit neatly at the end of the row instead of a dark box over the text','Notes','','']]},
{n:757,d:'2026-12-30',items:[['better','settings','Updates','The update countdown ring now drains smoothly, and the arrow spins while it updates','Home','','']]},{n:755,d:'2026-12-30',items:[['better','spark','Revi','Routines now run by themselves: at the time, a card shows the answer, briefing or inbox summary on any page, no tap needed','Revi','','noema']]},{n:753,d:'2026-12-30',items:[['new','spark','Revi','Your own routines: tell Revi "every morning at 8, summarise my inbox" and it offers to do it at that time while LockInLah is open. Settings > My routines lists them','Revi','','noema']]},
{n:752,d:'2026-12-30',items:[['better','settings','Updates','The update popup is cleaner: a countdown ring, a quiet Later and a round Update button. On phones it shows at the top so it no longer covers your to-dos','Home','','']]},
{n:749,d:'2026-12-30',items:[['better','home','Home','On phones, swipe or drag the scene strip: the scene in the middle grows and letting go picks it','Home','','']]},
{n:748,d:'2026-12-30',items:[['better','home','Home','The scene switch on Home shows pictures only; the time of day now follows the clock by itself','Home','','']]},
{n:747,d:'2026-12-30',items:[['better','home','Home','On phones the top of Home is tidier: buttons on one row, scenes on their own row you can swipe, and To-do stays beside the tabs','Home','','']]},
{n:745,d:'2026-12-30',items:[['fix','sparkle','Look','Behind the glass works with a Scene on: picking City, Plain or My picture turns the Scene off so you can see it','Settings','','']]},
{n:742,d:'2026-12-30',items:[['new','sparkle','Look','Hanabi scene: Japanese fireworks over glowing mountains, a pagoda and a lake. Settings › Look › Scene','Settings','','']]},{n:741,d:'2026-12-30',items:[['new','spark','Revi','Revi improves itself: once a day it reviews its own answers with the laptop AI and suggests lessons you approve. Settings > Self-improvement shows them, tests them and charts your progress','Revi','','noema']]},
{n:739,d:'2026-12-30',items:[['better','sparkle','Look','Every Scene picture now moves: clouds and birds, stars at night, falling petals on Sakura, sparkles on the Sea, rain on Neon','Settings','',''],['better','sparkle','Look','Light, Dark and Glass now always set the colour of the boxes; the time of day only changes the Scene picture','Settings','','']]},{n:738,d:'2026-12-30',items:[['better','spark','Revi','No dark band behind the text and no arrow before your question','Revi','','noema']]},{n:736,d:'2026-12-30',items:[['fix','spark','Revi','Flow steps now show beside the reply and on phones (as a slim row), and the core has no box around it','Revi','','noema']]},
{n:735,d:'2026-12-30',items:[['new','sparkle','Look','Aurora scene: moving northern lights over snowy mountains and a lake, with shooting stars. Settings › Look › Scene','Settings','','']]},
{n:716,d:'2026-12-29',items:[['new','spark','Revi','Thumbs up or down under each reply; Settings › Self-check and feedback runs a check of everyday questions and copies bad answers for the AI team','Revi','','noema']]},
{n:715,d:'2026-12-29',items:[['better','spark','Revi','Your message above the reply is bigger, long replies sit lower beside the core, and *words* in stars show in italics','Revi','','noema']]},
{n:714,d:'2026-12-29',items:[['better','spark','Revi','No scan box around the core while Revi thinks','Revi','','noema']]},
{n:711,d:'2026-12-29',items:[['better','spark','Revi','Flow is back, only as the ring of steps around the core','Revi','','noema']]},
{n:708,d:'2026-12-29',items:[['better','spark','Revi','New chat button in the top bar; long replies beside the core are shown in full; the step card under the core is gone','Revi','','noema']]},
{n:706,d:'2026-12-29',items:[['better','spark','Revi','The chat button in the top bar says Public or Private, and tapping it switches between them','Revi','','noema']]},
{n:704,d:'2026-12-29',items:[['better','spark','Revi','Coming back to Revi shows your last message and the reply','Revi','','noema'],['better','spark','Revi','Private chat is a button in the top bar and looks like a normal chat','Revi','','noema'],['better','spark','Revi','Rings stay warm while Revi thinks and speaks; Flow steps follow the core when a side panel opens','Revi','','noema']]},
{n:701,d:'2026-12-29',items:[['better','spark','Revi','Lists, long answers and pictures show beside the core on wide screens; short replies stay centred at the bottom','Revi','','noema'],['better','spark','Revi','The Flow steps around the core are joined by lines with arrows that light up as Revi works','Revi','','noema']]},
{n:697,d:'2026-12-29',items:[['better','spark','Revi','Revi\'s page runs smoothly again: the rings were drawing about 8 times slower than needed','Revi','','noema']]},
{n:696,d:'2026-12-29',items:[['new','spark','Revi','Revi answers Singapore questions straight away without AI: GST and ++ sums, poly GPA, kopi and teh orders, public holidays, MRT lines and postal districts','Revi','','noema']]},

{n:693,d:'2026-12-29',items:[['better','spark','Revi','Replies float over the screen with no box, so Revi\'s core keeps its size when you ask more','Revi','','noema']]},
{n:689,d:'2026-12-29',items:[['better','spark','Revi','The HUD rings are back, with the particle cloud as their heart and particles across the screen','Revi','','noema'],['better','spark','Revi','One mic: tap to talk, hold it to turn hands-free on or off','Revi','','noema'],['better','spark','Revi','Vision has an eye icon and a small menu above it; Pilot has its own icon','Revi','','noema']]},
{n:686,d:'2026-12-29',items:[['better','spark','Revi','The whole Revi screen is now warm moving particles, with no rings or frames','Revi','','noema'],['better','spark','Revi','Revi\'s words show while it talks, then fade away like a conversation','Revi','','noema'],['better','spark','Revi','Hands-free, Vision, Pilot and Flow sit inside the message box on wide screens','Revi','','noema'],['better','spark','Revi','Attached pictures and a linked folder show as separate chips; the folder chip says Open','Revi','','noema'],['better','spark','Revi','Answers from the laptop AI are short by default, so they arrive much sooner; ask for steps or detail to get more','Revi','','noema'],['new','spark','Revi','Revi\'s memory has Delete all chats (tap twice to confirm)','Revi','','noema']]},
{n:681,d:'2026-12-29',items:[['better','spark','Revi','The HUD core is now a cloud of moving particles instead of a solid gem','Revi','','noema'],['better','spark','Revi','The steps (Understood, AI thinking, Reply) sit around the core on wide screens and show at the character\'s feet in Waifu view','Revi','','noema'],['better','spark','Revi','Answers show short first; tap the answer or More to see all of it','Revi','','noema'],['better','spark','Revi','The mic hands over to Revi sooner after you stop talking','Revi','','noema']]},
{n:679,d:'2026-12-29',items:[['fix','spark','Profile','Your name now lines up under the role badge','Profile','','profile']]},
{n:678,d:'2026-12-29',items:[['fix','spark','Profile','The pencil beside your name is smaller and lines up with it, with no big circle when you point at it','Profile','','profile']]},
{n:677,d:'2026-12-29',items:[['better','spark','Revi','Cleaner replies: one panel, list points as simple rows, smaller Copy button; Hands-free, Vision, Pilot and Flow sit in one slim bar','Revi','','noema'],['better','spark','Revi','Flow is a clear step list in the right corner on a laptop; elsewhere it folds to a slim bar once the answer is in, so the reply has room','Revi','','noema'],['new','spark','Revi','Tap your 3D character: pat her head, poke her cheek, wave at her hand and she reacts with a face and a line','Revi','','noema']]},
{n:676,d:'2026-12-28',items:[['better','spark','Revi','New HUD look: warm Ultron red core and colours, round glass message box. On a phone: a huge core, the reply as one big line and small round buttons','Revi','','noema'],['better','spark','Revi','Flow shows the whole live chart under the core (tap its top line to make it a slim bar)','Revi','','noema'],['fixed','spark','Revi','"What is due today?" is answered at once from your notes and timetable, with no AI','Revi','','noema'],['fixed','spark','Revi','On a phone, if your laptop\'s AI does not answer within 8 seconds, Revi stops waiting and skips it for 2 minutes (it used to wait about 45 seconds)','Revi','','noema'],['better','spark','Revi','Flow moves smoothly: each line draws itself to the next step, dots flow along the path and the current step pulses','Revi','','noema']]},
{n:675,d:'2026-12-28',items:[['better','spark','Revi','The big core is back in the middle of the HUD, larger, with an outer ring that races round while Revi listens or thinks. The earlier page look is back too','Revi','','noema'],['better','spark','Revi','Flow is now a small bar at the top showing the step and time. Tap it to see every step','Revi','','noema']]},
{n:674,d:'2026-12-28',items:[['new','spark','Revi','New HUD look: a glowing ring replaces Crystal and Cinematic (Anime was removed; Waifu stays as the companion look). It spins faster while listening and turns sideways while thinking','Revi','','noema'],['new','spark','Revi','Flow button: a live chart of each step Revi takes (mic, heard, understood, on device / web / AI / picture / research, reply, voice) with how long each took','Revi','','noema'],['new','spark','Revi','Say or type "research" and a topic: cards fill the screen with an overview, Wikipedia summaries and pictures, key numbers, charts of how much people read about it, and videos. Tidy and Clear view at the top','Revi','','noema'],['better','spark','Revi','Short spoken commands like "open timetable" now run while you finish speaking, without waiting for the pause','Revi','','noema']]},
{n:664,d:'2026-12-28',items:[['better','spark','Revi','A small ring in Revi\'s top bar shows how much of the AI\'s memory is used. Tap it to see the details and Revi\'s memory settings','Revi','','noema']]},
{n:662,d:'2026-12-28',items:[['better','spark','Revi','Simpler Revi settings: Microphone and sounds, the AI box and Read this chat are gone. Revi listens again by itself after you speak (not after you type), Hands-free is the button under Revi, and the top bar shows which AI answers','Revi','','noema']]},
{n:659,d:'2026-12-28',items:[['better','spark','Revi','The chat transcript is tidier: the title stays at the top while you scroll, messages no longer sit under the close button, a smaller Copy button, and Start a new chat sits apart at the end. Pilot no longer skips tasks that mention buying or texting','Revi','','noema']]},
{n:657,d:'2026-12-28',items:[['new','spark','Revi','Three buttons under Revi: Hands-free (say Revi, no tapping), Vision (share your screen or take a camera picture for the next question) and Pilot (do a few steps in a row, like add a task then open Quiz; never deletes, sends or posts). A status line shows which AI answers, the mic and how fast the first word came. Errors show why, with Try again and Copy details. Transcript button at the top, Space starts listening','Revi','','noema']]},
{n:656,d:'2026-12-28',items:[['better','spark','Revi','Stands more naturally: arms hang close to her sides, weight rests on one leg with the other knee relaxed, feet a little apart','Revi','','noema']]},
{n:655,d:'2026-12-28',items:[['new','spark','Revi','Routines: when you open the same page at about the same time, go from one page to the same next page, or ask the same question on 3 different days, Revi offers it as a nudge or a one-tap chip. Learnt on this device only. Rename, turn off or delete them in Revi settings, Extras. Waved away twice, it waits a week','Revi settings → Extras → Routines','','noema']]},
{n:654,d:'2026-12-28',items:[['fix','spark','Update','The Update button works even while the 5-second auto-update is counting, and if the page reloads still on the old version it clears the saved copy and tries once more','Update','','']]},
{n:653,d:'2026-12-28',items:[['fix','spark','Revi','Elbows no longer bend backwards on VRoid 0.x models such as Rinna and Seele','Revi','','noema']]},
{n:652,d:'2026-12-28',items:[['better','spark','Revi','Her walk is calmer: slower, longer steps, softer arm swing, hips and chest twist, and she speeds up and slows down smoothly. Fewer odd arm poses','Revi','','noema']]},
{n:651,d:'2026-12-28',items:[['better','spark','Revi','Simpler Waifu card: tap a model to swap, small x to remove, background as colour pills; pose, blur and reset are under More','Revi > Model','','noema'],['fix','spark','Storage','The ... menu no longer hides behind the next card','Storage','','storage-analyzer']]},
{n:648,d:'2026-12-28',items:[['fix','spark','Revi','The top bar and Today cards show again when a Scene is picked','Revi','','noema']]},
{n:646,d:'2026-12-28',items:[['new','spark','Revi','Add many Waifu models or a whole folder at once and swap between them. Models in your account show on every device','Revi > Waifu','','noema'],['fix','spark','Revi','Scene now changes the picture behind her; Side by side is the only layout on a laptop','Revi > Waifu','','noema'],['better','spark','Revi','The memory meter sits at the top of Settings and shows what your last question really used','Revi > Settings','','noema']]},
  {n:673,d:'2026-12-28',items:[
    ['better','sparkle','Look','Behind the glass has one City picture that follows the clock (morning, evening, night); Hills, Sea and Neon are now Scene pictures','Settings','','']
  ]},
  {n:672,d:'2026-12-28',items:[
    ['fix','home','Home','Scenes follow your Look: Dark and Glass show the night picture, Light shows the day one, Same as device follows the time','Home','','']
  ]},
  {n:668,d:'2026-12-28',items:[
    ['fix','home','Home','With Scene off, the Home card follows your Look (Light, Dark, Glass) and Colour instead of its own purple picture','Home','','']
  ]},
  {n:666,d:'2026-12-28',items:[
    ['better','home','Home','The card on Home has tabs for Today, Tests & projects and Notes coming up, plus Search and the alerts bell at the top','Home','',''],
    ['better','map','MRT Map','A station shows one button: Go from here first, then Go here','Direction Map','','']
  ]},
  {n:661,d:'2026-12-28',items:[
    ['better','map','MRT Map','Classic and LTA style now share the same layout (search, zoom, Go to and the station panel); only the map drawing changes','Direction Map','',''],
    ['fix','palette','Settings','Every on/off switch uses the colour you picked in Look, Colour','Settings','','']
  ]},
  {n:658,d:'2026-12-28',items:[
    ['fix','home','Home','In a dark look the Home card is a clear night blue instead of grey-purple, so its text is easy to read','Home','',''],
    ['fix','home','Menu','The back-to-top arrow sits just above the round menu button instead of behind it','Every long page','','']
  ]},
  {n:642,d:'2026-12-28',items:[['better','spark','Revi','Voice preset and Expression are now one list, Voice style. Each style picks its own expression of your speaker.','Revi settings','','noema']]},
  {n:636,d:'2026-12-28',items:[
    ['better','spark','Waifu','No bar over her any more. Tap her and a small pill with Size, Talk, Roam and close pops up over her head, then fades','Quick Chat','',''],
    ['better','spark','Quick Chat','Revi always answers short. Say “step by step” or “explain more” in your message when you want more; the Short / Step by step / Full choice is gone','Quick Chat','','']
  ]},
  {n:635,d:'2026-12-28',items:[
    ['fix','sparkles','Games','The Anime tile opens its own Anime page with the Games sidebar, not Cool stuff','Games','Games','games']
  ]},
  {n:634,d:'2026-12-28',items:[
    ['better','spark','Quick Chat','One button beside Revi’s name turns her avatar and reading aloud on or off together. Clear chats moved to the bottom of the ⋯ menu','Quick Chat','',''],
    ['better','spark','Quick Chat','How Revi answers now also has Read this chat, Memory and Private chat','Quick Chat','',''],
    ['better','spark','Revi','Look up facts searches Google first when you have a Web Search key (Settings > Connections), then Wikipedia. Side panels, briefing and nudges are now under Extras','Revi','','noema']
  ]},
  {n:633,d:'2026-12-28',items:[
    ['fix','sparkles','Games','Anime Quiz and Anime Cam always sit inside the one Anime tile on Games','Games','Games','games']
  ]},
  {n:632,d:'2026-12-28',items:[
    ['better','book','Manga','Saving a chapter for offline downloads 4 pages at a time, and a stuck page gives up after 15 seconds instead of hanging','Manga → Downloads','Manga','manga'],
    ['fix','check','Tracker','Reading a linked GitHub or GitLab folder gives up after 15 seconds instead of waiting forever','Projects → Tracker','Tracker',''],
    ['better','users','Keyboard','Piano, Quick search and Court Finder show where the keyboard is; Sudoku and Mines animations stop when Reduce motion is on','Settings','Settings',''],
  ]},
  {n:631,d:'2026-12-28',items:[
    ['fix','list','Menu','Pages in your Home menu (like News or Analytics) keep the Home sidebar when you open them','Sidebar','Home','start']
  ]},
  {n:630,d:'2026-12-28',items:[
    ['better','spark','Revi','Chats back to "eh bro sian lah so tired", "eh coffee or tea better ah" and "讲个笑话给我听" instead of looking them up','Revi','Home','noema'],
    ['better','spark','Revi','"delete task lab 4", "delete event gym" and "rename project ML to AI" now work, and "any test coming up?" checks your own timetable','Revi','Home','noema'],
    ['fix','spark','Revi','Solves "solve x + 2 = 5" and "x/2 = 3" itself, and web search keeps "postgres" whole','Revi','Home','noema'],
  ]},
  {n:629,d:'2026-12-28',items:[
    ['better','spark','Quick Chat','Faster answers from the laptop AI: everyday questions and small talk now start answering in under a second (about 4 times sooner). Study, quiz and file questions are unchanged','Quick Chat','','']
  ]},
  {n:628,d:'2026-12-28',items:[
    ['better','palette','Scene','Pick the picture first (Mountain, Town or Sakura), then the time of day (Auto, Dawn, Day, Dusk, Night). Every picture works at every time; Night turns dark','Settings','','']
  ]},
  {n:627,d:'2026-12-28',items:[
    ['fix','palette','Scenes','With a Dawn, Day, Dusk or Night scene, the picture behind pages is softer, so card names and lines like on the Games page are easy to read','Settings','','']
  ]},
  {n:626,d:'2026-12-28',items:[
    ['better','spark','Quick Chat','No more Reading the answer bar while Revi speaks (tap the mic to stop her). After a typed question the mic no longer turns on by itself; it only keeps listening when you asked by voice','Quick Chat','',''],
    ['fix','spark','Waifu','She no longer walks behind the open chat window, and steps out if it covers her','Quick Chat','','']
  ]},
  {n:625,d:'2026-12-28',items:[
    ['fix','palette','Anime scenes','With the Town or Sakura scene, pages below the Home card have a soft background so text is easy to read, and the scene pictures in Settings show the right scene','Settings','','']
  ]},
  {n:624,d:'2026-12-28',items:[
    ['better','zap','Faster start','The page shows up sooner: Revi\'s file, plan, voice and picture helpers now load just after the page appears, or as soon as you open Revi','Help','Home',''],
  ]},
  {n:623,d:'2026-12-28',items:[
    ['better','palette','Settings','The First page choice left Settings > Look; Home is where the app opens','Settings','','']
  ]},
  {n:622,d:'2026-12-28',items:[
    ['new','palette','Anime scenes','Two new scenes: an anime town at sunset and a cherry blossom path. Pick them on Home or in Settings > Look > Scene','Settings','','']
  ]},
  {n:621,d:'2026-12-28',items:[
    ['new','spark','Waifu','She walks around the page by herself: she turns, steps with her legs and swings her arms, then stands a while. She stops while you point at her or drag her, and while Revi is thinking or talking. Press Stay on her bar to keep her still','Quick Chat','','']
  ]},
  {n:620,d:'2026-12-28',items:[
    ['better','palette','Home today','The top of Home is one big picture card: a status pill, one big number (time to your next class, or days to your next test) and today\'s cards floating on frosted glass. The glow follows the time of day','Home','','']
  ]},
  {n:619,d:'2026-12-28',items:[
    ['better','spark','Revi','Reads venting ("had a bad day", "left me on read"), short follow-ups ("wdym", "bullet points pls") and Chinese "write a poem" asks the right way','Revi','Home','noema'],
    ['better','spark','Revi','Web search ignores filler words and keeps names like pandas and kubernetes whole; "sketch" and "illustrate" make pictures; tiny sums use the quick laptop model','Revi','Home','noema'],
    ['fix','users','Poker','On the turn, hands are now scored from the best 5 of 6 cards, so no more false flushes','Games → Board Games','Board Games',''],
    ['fix','book','Daily Read','The read-aloud check stops when reading stops, instead of running all the time','Daily Read','Home','dailyReadPage'],
  ]},
  {n:618,d:'2026-12-28',items:[
    ['better','spark','Revi Waifu','No more classroom behind her: she stands on a soft glow with small see-through cards. On a laptop, the Side by side button puts her on the left and the chat on the right (Centre puts her back)','Revi → Waifu','Home','noema']
  ]},
  {n:616,d:'2026-12-28',items:[
    ['better','spark','Revi','Understands casual texting like "wat time rn", "any test tmr anot" and "200 + 10%", and works out more sums itself','Revi','Home','noema'],
    ['better','spark','Revi','"Remind me to …", "tick off buy milk", "delete note …" and "rename reminder … to …" now work, with or without quotes','Revi','Home','noema'],
    ['fix','spark','Revi','Coding and AI questions like "train a model" or "route traffic to node" no longer turn into bus and train directions','Revi','Home','noema'],
  ]},
  {n:615,d:'2026-12-28',items:[
    ['better','check','Project page','The To do list left the Project page; your to-dos are on Home in the Today cards','Project','',''],
    ['better','palette','Home today','On a dark device the top card of Home is a night sky, and the scene buttons are a neat switch like the Today tabs','Home','','']
  ]},
  {n:614,d:'2026-12-28',items:[
    ['fix','link','Settings','The web search key is back inside Connected services: press the key button on the Web Search card','Connections','Settings','settings']
  ]},
  {n:613,d:'2026-12-28',items:[
    ['better','palette','Change look','The palette button at the bottom of the sidebar now picks the look: Same as device, Light, Dark or Glass. Design (New or Classic) stays in Settings > Look','Settings','','']
  ]},
  {n:612,d:'2026-12-28',items:[
    ['fix','spark','Revi','Revi no longer remembers passwords, keys, one-time codes, PINs, NRIC or card numbers when you ask it to remember something','Revi','Home','noema'],
    ['better','spark','Revi','Replies sound more like a friend: no "As an AI" or "Great question", answers any topic, keeps code blocks with a custom character, and gives full answers when you ask for detail or a plan','Revi','Home','noema'],
    ['fix','spark','Revi','Reads worrying messages better ("ending my life") and no longer worries about "cut myself a slice of cake"','Revi','Home','noema'],
  ]},
  {n:611,d:'2026-12-28',items:[
    ['better','spark','Waifu','Grab her body to move her anywhere on the screen, even partly off the edge. The empty space around her still lets you click the page. A quick tap makes her smile','Quick Chat','',''],
    ['fix','spark','Quick Chat','You can send a message while Revi is still answering. It is sent as soon as she finishes','Quick Chat','','']
  ]},
  {n:610,d:'2026-12-28',items:[
    ['better','palette','Home today','The top of Home is a big rounded card with the mountain picture, the time, your next test, coins, how much is done and quick scene buttons','Home','','']
  ]},
  {n:609,d:'2026-12-28',items:[
    ['better','palette','Curved boxes','Every page section sits in one rounded box, and the laptop sidebar floats with round corners','Settings','',''],
    ['new','palette','Home today','Home starts with a greeting, how many of today\'s things are done, and coloured cards for today\'s classes and to-dos. Tick a card to mark it done','Home','',''],
    ['new','palette','Scene','Settings > Look > Scene puts a mountain picture behind every page: dawn, day, dusk, night, or Auto by the time of day. Off by default','Settings','',''],
    ['better','palette','Bloom removed','The Bloom look is gone; its best parts are now in the normal design','Settings','','']
  ]},
  {n:608,d:'2026-12-28',items:[
    ['better','palette','Design tiles','Settings > Look starts with New and Classic as picture tiles; the sidebar palette button shows the same pictures','Settings','','']
  ]},
  {n:607,d:'2026-12-28',items:[
    ['better','set','Revi','Crystal and Cinematic are one look now. The ⇄ button next to it swaps between them, and Revi remembers your pick (Cinematic first)','Revi → look menu','Home','noema']
  ]},
  {n:606,d:'2026-12-28',items:[
    ['better','palette','Bloom is a look again','Bloom is back under Settings > Look next to Light, Dark and Glass, with its scene, greeting and Today cards. Design is New or Classic','Settings','',''],
    ['new','palette','Switch design','A palette button next to Settings at the bottom of the sidebar switches between New and Classic','Settings','','']
  ]},
  {n:605,d:'2026-12-28',items:[
    ['better','spark','Waifu','She moves like a person: shifts her weight, breathes, arms hang relaxed with soft elbows, looks around, tilts her head, touches her hair, stretches, and uses her hands and nods while she talks','Quick Chat','','']
  ]},
  {n:604,d:'2026-12-28',items:[
    ['new','check','Home','Get started card for new students: make a quiz from your notes, set your test date, answer 5 questions, add your timetable and ask Revi. Each step ticks itself; Hide removes it','Home','Home','start'],
  ]},
  {n:603,d:'2026-12-28',items:[
    ['better','palette','Bloom pages','Every page in Bloom now uses the same frosted cards with round corners, so no words sit straight on the mountain picture. Buttons no longer show a square box when you point at them','Settings','',''],
    ['better','palette','Design picker','Settings > Look in Bloom shows New, Classic and Bloom as picture tiles at the top, next to Scene','Settings','','']
  ]},
  {n:602,d:'2026-12-28',items:[
    ['better','spark','Waifu window','No box any more: just her, head to toe, on top of the page (clicks go through around her). Size: small, tall or full screen height. The bar shows when you point at her','Quick Chat','','']
  ]},
  {n:601,d:'2026-12-28',items:[
    ['better','spark','Whole app','Opens faster: Analytics, the video scanner and the PowerPoint viewer now load only when you use them, and installing the app downloads about 2 MB less','Home','',''],
  ]},
  {n:600,d:'2026-12-28',items:[
    ['better','spark','Waifu window','Your .vrm is now live in 3D: she reads answers out loud, her mouth follows the real sound, she smiles, looks sad or surprised at Revi\'s answers, waves hello and her eyes follow your mouse. Talk / Quiet on the window','Quick Chat','',''],
    ['new','spark','Revi voice','Cute anime pitch for Kokoro voices (on by default). For an anime girl voice choose Voice engine: Kokoro, then Heart or Bella','Revi → Settings → Voice','Home','noema'],
    ['fix','spark','Revi voice','Speech no longer stops or skips part of an answer: the next two sentences are made while one plays, and a sentence that fails is tried again','Revi','Home','noema'],
    ['better','spark','Revi voice','Kokoro uses your laptop graphics card when it has one, many times faster (downloads about 310 MB once)','Revi → Settings → Voice','Home','noema']
  ]},
  {n:599,d:'2026-12-28',items:[
    ['new','palette','Settings','Bloom is now a design of its own, next to New and Classic: a soft planner with a mountain scene, a big greeting on Home and today\'s to-dos as coloured cards you can tick','Settings → Look → Design','Home','settings'],
    ['new','palette','Settings','Bloom scenes: Dawn, Day, Dusk and Night, or Auto to follow the time of day','Settings → Look → Scene, or the buttons on Home','Home','settings']]},
  {n:598,d:'2026-12-28',items:[
    ['new','spark','Revi','Revi nudges you now and then while you study: a break after 50 minutes, a test today or tomorrow, a late to-do. Turn it off in Revi settings → On the page','Any page','Home','noema'],
    ['new','spark','Revi','Look at my screen: share a window once and Revi gets one picture of it to help you (attach menu, or Alt+S)','Revi → attach','Home','noema'],
    ['new','spark','Revi','Keys: Alt+R opens or closes Revi, Alt+V opens Revi and listens','Any page','Home','noema'],
    ['better','spark','Waifu window','She reacts to what Revi says: happy, sad, surprised, or waves hello','Quick Chat','','']
  ]},
  {n:597,d:'2026-12-28',items:[
    ['fix','user','Menu','Your profile stays at the bottom of the sidebar in Games, Cool stuff and Entertainment too','Sidebar','Home','start']
  ]},
  {n:596,d:'2026-12-28',items:[
    ['better','set','Revi','Revi settings fold into sections (Voice, Microphone, Character, AI, Chats, On the page). Voice preset shows only for Japanese, where it changes the voice','Revi → Settings','Home','noema'],
    ['better','set','Revi','The ⇄ button opens the Waifu settings (add .vrm, 2D/3D, scene, blur, saved models)','Revi → ⇄','Home','noema'],
    ['fix','set','Update','After Update, the app waits for the new version instead of sometimes showing the old one until you refresh','Update popup','Home','start'],
    ['fix','coin','Games','Coin count is centred in its box','Games','Games','games']
  ]},
  {n:593,d:'2026-12-28',items:[
    ['fix','mic','Revi','Opening Revi from the round menu no longer starts listening. Tap the microphone in the chat when you want to speak','Round menu → Revi','Home','chat']
  ]},
  {n:592,d:'2026-12-28',items:[
    ['new','map','Court Finder','Badminton and Table tennis also link to community club courts on OnePA','Court Finder','Cool stuff','courts']
  ]},
  {n:590,d:'2026-12-28',items:[
    ['fix','menu','Menu','Back on Ice Breaker, Weather, Court Finder and similar pages goes to their section (like Games) instead of Home','Back button','Games','games']
  ]},
  {n:589,d:'2026-12-28',items:[
    ['fix','menu','Menu','Back from the Music folder goes to Games when you opened it from Games (it always went to Cool stuff)','Games → Music → Back','Games','games']
  ]},
  {n:588,d:'2026-12-28',items:[
    ['fix','menu','Menu','Back from a page you added to another menu (like Music in Games) now goes back to that menu, not to the page\'s usual section','Back button','Home','start']
  ]},
  {n:587,d:'2026-12-28',items:[
    ['fix','menu','Menu','Opening Settings, Profile, Revi or Help from the Games, Cool stuff or Study menu keeps that menu instead of jumping to Home','Sidebar','Home','start']
  ]},
  {n:586,d:'2026-12-28',items:[
    ['new','mic','Revi','VOICEVOX speakers are grouped into Recommended, Girl voices, Boy voices and Other voices','Revi → Settings → Speaker','Revi','noema']
  ]},
  {n:585,d:'2026-12-28',items:[
    ['fix','settings','Revi','Revi settings are simpler: one Character section (name, personality, look and anime character), one voice picker, one Speed and one Test voice','Revi → Settings','Revi','noema']
  ]},
  {n:583,d:'2026-12-28',items:[
    ['new','zap','Sports','Bowling, Table Tennis and Soccer are now 3D. Soccer is real table football with rods you slide and swing','Games → Sports','Sports','sports'],
    ['new','zap','Sports','New game: Air Hockey (the old soccer game, now with mallets and a puck in 3D)','Games → Sports → Air Hockey','Sports','sports']
  ]},
  {n:580,d:'2026-12-28',items:[
    ['new','sparkles','Settings','New look: Bloom. A soft pastel sky with mountains behind the page, frosted panels and serif headings','Settings → Look → Bloom','Settings','settings']
  ]},
  {n:579,d:'2026-12-28',items:[
    ['better','book','Quiz','The quiz page header is plain again, without the coloured band','Study → Quiz','Quiz','home'],
    ['better','book','Manga','The page header with Back, Search and alerts stays at the top while you scroll Browse','Manga → Browse','Manga','manga']
  ]},
  {n:577,d:'2026-12-28',items:[
    ['fixed','music','Analytics','K Sing scan: a big scan (like 200) now finds enough new songs by searching iTunes after the charts run out, and only adds songs that match your genre and year filters','Analytics → Music & videos → K Sing','Analytics','analytics']
  ]},
  {n:576,d:'2026-12-28',items:[
    ['new','users','Ice Breaker','Play online: host a game, friends join with a 5-letter code on their own phone, vote, score and send reactions','Games → Ice Breaker → Play online','Ice Breaker','ice-breaker'],
    ['better','users','Ice Breaker','Cards no longer repeat: new ones keep coming from the internet, and cards you have seen are remembered','Games → Ice Breaker','Ice Breaker','ice-breaker'],
    ['new','users','Ice Breaker','New game: Never have I ever, with five fingers each and a winner','Games → Ice Breaker','Ice Breaker','ice-breaker']
  ]},
  {n:574,d:'2026-12-28',items:[
    ['new','camera','Photo Booth','New Collage layout: two tilted photo strips on red fabric with a gold frame and sweets, sized for a phone story','Cool stuff → Photo Booth → Layout','Photo Booth','booth'],
    ['new','shield','Permissions','Admins can hide single tabs inside a page for guests, users or one person','Settings → Admin → Permissions','Permissions','admin']
  ]},
  {n:573,d:'2026-12-28',items:[
    ['new','film','Dance','Copy a video now shows rows of dance videos straight away: K-pop, TikTok, beginner and anime','Cool stuff → Dance → Copy a video','Dance','dance'],
    ['new','film','Cooking Guide','Rows of cooking videos to pick from, and LM Studio can now make a guide from a video link','Cool stuff → Cooking Guide','Cooking Guide','cooking'],
    ['fixed','help','Help','Board Games, Sports, Weather and Cooking no longer show a broken picture','Help','Help','help']
  ]},
  {n:571,d:'2026-12-28',items:[
    ['better','sparkles','Anime','Anime Quiz and Anime Cam are now together in one Anime folder in Games','Games → Anime','Anime','fun-folder:anime'],
    ['new','search','Admin','Search box on the Permissions page','Admin → Permissions','Admin','admin']
  ]},
  {n:570,d:'2026-12-28',items:[
    ['fixed','refresh','Start-up','Fixed the app getting stuck on Loading after the last update','Every page','Start','start'],
    ['better','sparkles','Revi','The suggestions under Revi now follow what you ask most and what is due','Revi','Revi','noema'],
    ['new','book','Overview','Sort the module shelf by your own order or by the nearest test date','Study → Overview','Overview','overview'],
    ['better','search','Search','Adding a page now lists pages that are not in a folder first','Edit menu → Add a page','Search','all'],
    ['fixed','home','Menu','The back-to-top arrow now sits right above the round menu button','Every long page','Menu','start']
  ]},
  {n:567,d:'2026-12-27',items:[
    ['fixed','mic','K Sing','Songs no longer get the words of a different song with a similar name','Cool stuff → K Sing','K Sing','ksing'],
    ['better','mic','K Sing','The video can no longer be tapped, YouTube\'s own title and buttons stay hidden, and full screen shows one line of words at a time','Cool stuff → K Sing','K Sing','ksing'],
    ['fixed','refresh','Start-up','If the app takes too long to start, it now says so with a Reload button instead of showing Loading… for ever','','','']
  ]},
  {n:566,d:'2026-12-27',items:[
    ['better','zap','Dance','Dance starts faster: the body-tracking files load while you choose a song and stay on your device','Cool stuff → Dance','Dance','dance'],
    ['better','mic','K Sing','Lyrics of songs you have sung before show straight away','Cool stuff → K Sing','K Sing','ksing']
  ]},
  {n:565,d:'2026-12-27',items:[
    ['better','mic','K Sing','K Sing opens faster: your song lists show straight away and new songs load quietly behind them','Cool stuff → K Sing','K Sing','ksing']
  ]},
  {n:564,d:'2026-12-27',items:[
    ['new','zap','Sports','Bowling, Pool, Table Tennis and Soccer now have their own Sports tile in Games','Games → Sports','Sports','']
  ]},
  {n:563,d:'2026-12-27',items:[
    ['new','users','Board Games','Card games: Colour Clash (match colours and numbers) and Texas Hold\'em Poker with chips and blinds','Games → Board Games','Board Games',''],
    ['new','users','Board Games','Island Tycoon (buy Singapore places, collect rent, build houses) and Mystery Manor (find who did it, with what and where)','Games → Board Games','Board Games',''],
    ['new','users','Board Games','Sports: Bowling for up to 4 players, 8-ball Pool, Table Tennis and Soccer against the computer or a friend','Games → Board Games','Board Games',''],
    ['new','list','Cooking Guide','Paste a cooking video link to get the ingredients to prepare and the steps, each with a tick box and a timer','Cool stuff → Cooking Guide','Cooking Guide','']
  ]},
  {n:562,d:'2026-12-27',items:[
    ['new','users','Board Games','Connect 4 and Tic-tac-toe for 2, 3 or 4 players on one phone or laptop. Each seat can be a person or the computer, and Undo takes back your last move','Games → Board Games','Board Games','']
  ]},
  {n:561,d:'2026-12-27',items:[
    ['better','map','MRT Map','The Classic MRT map works like a phone train app: press Go to, pick stations from a list with Nearby and A to Z, see the route with its arrival time, then press GO for each step and which way to board','Direction Map → MRT Map','Direction Map','']
  ]},
  {n:560,d:'2026-12-27',items:[
    ['fixed','star','Weather map','If 3D graphics are off on your device, the map now says so instead of staying blank','Cool stuff → Weather','Weather',''],
    ['better','star','Weather buttons','The disaster buttons sit above the map, every disaster says what it does, and Clouds and Sound are under Map options','Cool stuff → Weather','Weather',''],
    ['better','star','Where am I','If Location is off or blocked, it tells you how to turn it on, after 10 seconds at most','Cool stuff → Weather','Weather',''],
    ['fixed','gamepad','Guest games','The game list no longer swaps one game for another a second after it opens','Games','Chess','']
  ]},
  {n:559,d:'2026-12-27',items:[
    ['new','star','Real buildings','Zoom in on Weather to see the real buildings from OpenStreetMap. Tap one for its name and height','Cool stuff → Weather','Weather',''],
    ['new','star','Where am I','Shows you on the Weather map with the forecast and rain near you. Your location stays on this device','Cool stuff → Weather','Weather',''],
    ['better','star','Live weather','Rain gauges, lightning and wind come live from NEA. The sky follows the time in Singapore, so the Morning to Night buttons are gone','Cool stuff → Weather','Weather','']
  ]},
  {n:557,d:'2026-12-27',items:[
    ['new','star','Weather','A 3D map of Singapore with the live 2-hour forecast and temperature for each area, with rain, clouds and thunder','Cool stuff → Weather','Weather',''],
    ['new','star','Pretend disasters','Try a meteor, tornado, lightning storm, giant wave, earthquake or volcano. Press Rebuild to fix the city','Cool stuff → Weather','Weather','']
  ]},
  {n:554,d:'2026-12-27',items:[
    ['fixed','gamepad','Guest games','Back stays in Games instead of the sign-in page, and a reload keeps you playing as a guest','Games','Chess',''],
    ['fixed','star','Anime Cam','A camera error in one mode (like Fog Mirror) no longer shows in another','Cool stuff → Anime Cam','Anime Cam',''],
    ['better','star','Ice Breaker, Photo Booth and Dance','They now look like the other pages, with clearer button names','Cool stuff','Photo Booth','']
  ]},
  {n:552,d:'2026-12-27',items:[
    ['better','back','Back follows Home','Back now goes from a page to its part (Study, Games, Cool stuff, Entertainment) and then Home. Add-ons pages go back Home','All pages','',''],
    ['fixed','spark','Waifu window','The ✕ now closes it, you can drag it by its top bar, and she reacts while Revi thinks, talks and answers','Quick Chat','','']
  ]},
  {n:550,d:'2026-12-27',items:[
    ['new','image','Pictures in Quick Chat','Ask Revi to draw something and the picture shows right in the chat. Tap it to see it big, Hide it, Download it, or say “make it brighter” to change it. Pictures stay when you come back','Quick Chat','',''],
    ['better','mic','Voice keeps going','After Revi answers out loud, it listens again so you can keep talking. Stay quiet or tap Stop to end','Quick Chat','',''],
    ['better','news','News opens here','Tap a story to read it inside LockInLah, with a link to the news site. Straits Times stories now have their pictures','News','','']
  ]},
  {n:549,d:'2026-12-27',items:[
    ['new','bell','Routines','Revi does things by itself at a set time: a Morning brief every day, This week every Sunday, or your own question','Alerts → Routines','',''],
    ['better','zap','Faster start','Direction Map, Pocket TCG, Anime Cam, Analytics and the 3D chess board now load when you open them, and timers stop when nothing needs them','All pages','','']
  ]},
  {n:547,d:'2026-12-27',items:[
    ['better','spark','Cleaner Quick Chat header','Moved the Side avatar toggle into Quick Chat’s ⋯ menu right beside Read replies aloud so the header stays uncluttered','Revi','Revi','revi']
  ]},
  {n:546,d:'2026-12-27',items:[
    ['fixed','spark','Cleaner Quick Chat Avatar button, sideview auto-hide, greeting prompt, and saved image cards','Fixed the Avatar button width, auto-refreshed and auto-hid the Waifu sideview when leaving Quick Chat, asked before showing briefing cards on “hi”, and kept image thumbnails visible across redraws','Revi','Revi','revi']
  ]},
  {n:545,d:'2026-12-27',items:[
    ['fixed','spark','Full-head Waifu 2D framing, one-tap Text only mute, and Quick Chat Avatar sideview','Waifu 2D mode now frames cleanly from above the head and ears down to mid-thigh; the speaker button toggles Sound & Mic vs Text only; Quick Chat adds a Waifu Avatar sideview button and character-first anime image search','Revi','Revi','revi']
  ]},
  {n:544,d:'2026-12-27',items:[
    ['fixed','spark','Cleaner Revi Voice visuals menu','The Crystal / Cinematic / Anime / Waifu dropdown now matches the flat dark and glass popover style','Revi','Revi','revi']
  ]},
  {n:543,d:'2026-12-27',items:[
    ['fixed','spark','Real image results in Quick Chat and cleaner replies','Asking Revi to show an image (or following up with “I mean …”) now fetches real pictures right in Quick Chat, and stray AI control tags are always stripped','Revi','Revi','revi']
  ]},
  {n:542,d:'2026-12-27',items:[
    ['better','spark','Waifu multi-VRM, half-body 2D mode, smoother speech and simpler New project','Switch between multiple saved .vrm avatars with compact 2D/3D and Swap buttons beside Waifu, enjoy a clean half-body 2D portrait with smoother sentence speech, and create a new project with just a name','Revi','Revi','revi']
  ]},
  {n:541,d:'2026-12-27',items:[
    ['new','spark','Revi can create, edit and delete your study items','Ask Revi to add or update notes, timetable events, tracker tasks, project topics or manga chapters with one-click Undo, and safe confirmation before any delete','Revi','Revi','ask']
  ]},
  {n:540,d:'2026-12-27',items:[
    ['better','spark','Smarter Revi answers: better Singlish, maths, notes search and zero false hijacks','Revi now handles casual student queries, implicit multiplication and linear equations, plural/shorthand note search, and general questions without wrongly opening Help, image generation or MRT routes','Revi','Revi','ask']
  ]},
  {n:539,d:'2026-12-27',items:[
    ['fixed','check','More accurate quiz grading, Timetable AM/PM and offline polish','Short-answer grading now catches negated wrong answers, Timetable handles 12-hour AM/PM ranges cleanly, Calculator accepts commas and 2(3+4), Tracker uses local dates, and offline caching covers all video tools','Quiz','Quiz','all']
  ]},
  {n:538,d:'2026-12-27',items:[
    ['new','image','Anime scene backgrounds and blur for 3D VRM','Pick Studio, Classroom, Sunset or Night study with an optional soft blur behind your 3D VRM or 2D portrait avatar in Revi','Revi','Revi','revi']
  ]},
  {n:527,d:'2026-12-26',items:[
    ['new','palette','Custom character builder in Revi','Create and switch custom AI study companions in Revi Voice Settings with custom names, personality presets, voice pitch and speed sliders, 2D or 3D VRM avatars, and clean spoken replies','Revi','Revi','revi']
  ]},
  {n:524,d:'2026-12-26',items:[
    ['better','cloud','Safer cloud sync and quiz dates on Timetable','Cloud sync retries automatically on drops, merges lists and best scores across devices, and puts quiz test dates straight on your Timetable','Timetable','Timetable','all'],
    ['better','spark','Revi knows all your projects and replies faster','Ask Revi about any saved project, note, deadline or how the site works, with faster Voice replies and cleaner screen fit','Revi','Revi','ask'],
    ['better','video','Updated Help clips','Help guide previews for AI settings, Look, Round button, All pages and Revi now match the latest screens','Help','Help','ai']
  ]},
  {n:523,d:'2026-12-26',items:[
    ['new','file','Live draft pad in Revi','Ask Revi to draft an email, message or note, revise it by voice or text, then copy or save it straight to Notes','Revi','Revi','ask'],
    ['new','palette','Optional 3D VRM avatar in Revi','Switch Revi Voice visuals to 3D VRM to load your own local .vrm character on this device with blinking, breathing and lip-sync','Revi','Revi','revi'],
    ['better','mic','Faster Revi voice and instant interrupt','Revi starts speaking sooner as replies stream in, and tapping the mic, orb or Space interrupts immediately','Revi','Revi','revi']
  ]},
  {n:522,d:'2026-12-26',items:[
    ['better','list','Picture cards for added pages','Pages you add to Home now show as picture cards like the rest','Home','Home','all'],
    ['better','palette','Aligned Revi quick chat box','The paperclip, text box, mic and send button now line up neatly','Revi','Revi','look']
  ]},
  {n:504,d:'2026-12-26',items:[
    ['better','list','All pages finds everything','Every page, puzzle and tool appears in All pages, and searching any keyword finds it right away','All pages','All pages','all'],
    ['better','palette','Clearer buttons and switches','Buttons, switches and pop-ups across light, dark and glass themes have crisper borders and easier-to-read labels','Settings → Look','Settings — Look','look']
  ]},
  {n:502,d:'2026-12-26',items:[
    ['new','file','Revi works on files','Attach a Word, PowerPoint, Excel, PDF, picture, CSV or zip file and ask Revi to edit, convert, merge or make one. It asks up to 5 short questions when unclear and gives Preview, Download and Undo','Revi','Revi','ask']
  ]},
  {n:501,d:'2026-12-26',items:[
    ['better','home','Pages say where you are','Every page has one name and one title size, and the phone bar only lights up the page you are on','All pages','All pages'],
    ['better','users','Safer sign-out and guest pages','Signing out saves your last changes and clears this device; pages that need an account now say so with a Back button','Home','Home'],
    ['fixed','book','Cleaner Timetable, Tracker and Direction Map','Past tests are easier to read in dark mode, Break and Load Y2S2 buttons are labelled, Direction Map has Try again, and the Revi button leaves room at the bottom','Study → Timetable','Timetable'],
  ]},
  {n:498,d:'2026-12-26',items:[
    ['new','music','Piano','Play with your keyboard, learn 12 songs note by note, or record your own','Cool stuff → Piano','Piano','piano'],
    ['new','sparkles','Learn Something New','A new topic every day that is not for school, with one quick question','Study → Learn Something New','Learn Something New','learn'],
    ['better','list','What’s new is one list','Changes are grouped by topic, and the number shows the update they came with','Help → What’s new','',''],
    ['better','home','Analytics on Home','It has its own card beside the other parts','Home','Home','home']
  ]},
  {n:497,d:'2026-12-26',items:[
    ['new','map','Ask Revi the way','“How do I get from Ang Mo Kio to Changi Airport” gives the MRT and bus steps','Revi','Revi','ask']
  ]},
  {n:496,d:'2026-12-26',items:[
    ['new','chat','Revi talks like a person','Tell it about your day, ask for an opinion or a joke','Revi','Revi','ask'],
    ['new','globe','Weather, money and facts at once','Try “will it rain tomorrow” or “100 usd to sgd”','Revi','Revi','ask'],
    ['better','target','Exact maths','Equations, units, percentages and times in other cities','Revi','Revi','ask']
  ]},
  {n:493,d:'2026-12-26',items:[
    ['better','pawn','Chess is simpler','Two boards to pick from: 3D or 2D','Games → Chess','Chess','chess']
  ]},
  {n:492,d:'2026-12-26',items:[
    ['new','brain','Revi remembers you','Say “remember that my exam is on Friday”. It is still there next week','Revi → the ring at the top','Revi','ask'],
    ['new','phone','Your laptop’s AI on your phone','LM Studio on the laptop answers on the phone, while the laptop is on','Settings → AI → LM Studio → Use on my phone','Settings — AI','ai'],
    ['new','star','Pocket TCG: pick your luck','Lucky and Super lucky packs cost more coins and give good cards more often','Pocket TCG → open a pack','Pocket TCG','tcg'],
    ['new','image','Pick what is behind Glass','Six pictures, or your own. Slide to blur it','Settings → Look → Glass','Settings — Look','look'],
    ['new','list','News is its own page','Singapore news and one new thing to learn, out of Bible','Study → News','News','news'],
    ['new','home','Change the parts on Home','Move, rename or hide Study, Games, Cool stuff and Entertainment','Settings → Features → Home with parts','Settings — Features','features'],
    ['new','pencil','Change any list of pages','Move, hide or add pages in the menu and on Study, Games, Cool stuff and Entertainment','The pencil at the top of the menu, or Edit on a list','All pages','all'],
    ['new','folder','Give Revi a folder','It reads the files in it and says how big it is','Revi → the paper clip → Folder','Revi','revi'],
    ['better','book','Bible','A picture for each plan, four short plans, and the text beside the books on a laptop','All pages → Bible','Bible','daily'],
    ['better','search','Revi picks where to look','No list to choose from any more. It searches the web or your notes by itself','Revi → type a question → Enter','Revi','ask'],
    ['better','tv','Anime Quiz is one page','The title quiz is now a question type called Clues','Games → Anime Quiz','Anime Quiz','animequiz'],
    ['better','user','Profile','Four big numbers. On a laptop, Settings and Help are beside your name in the menu','Profile in the menu','Profile','profile'],
    ['better','palette','Settings → Look','Each look is a picture, and the round button shows your shortcuts as you move them','Settings → Look','Settings — Look','look'],
    ['better','help','Help','Clips play only when you press them, and this list says what changed','Help → What’s new','','' ],
    ['better','book','AI Story','Read and change the draft before it is drawn, and pick how each panel looks','Games → AI Story','AI Story','aistory'],
    ['better','phone','Study on a phone','The bar at the bottom shows only Overview, Quiz and Timetable','Study','',''],
    ['fixed','music','Music','Every song plays when you press it, and the video no longer covers the search. K Sing is a tab, and the small bar has its round cover again','Round button → Music','',''],
    ['fixed','image','Close the menu and the page fills the space','Every page moves to the middle and gets wider','The button at the top of the menu','',''],
    ['fixed','chat','Chats stay after a refresh','The small chat, the Revi page and the talking page all open where you left them','Revi','Revi','revi'],
    ['fixed','mic','Hi Revi','It listens again, after you allow the microphone once','Revi → Voice','Revi',''],
    ['fixed','coin','No grey box behind round buttons','Pointing at a shortcut only changes its own circle','Round button','','circle']
  ]},
  {n:481,d:'2026-12-26',items:[
    ['new','book','AI Story: make a comic','Type an idea, choose what happens next, and use your own characters','Games → AI Story → Start','AI Story','aistory']
  ]},
  {n:480,d:'2026-12-25',items:[
    ['new','flag','Languages','A path of short lessons with hearts and a daily goal','Study → Languages','Languages','lang'],
    ['better','book','Bible reading and highlights','Tap a verse to colour it, save it or make a picture','All pages → Bible → Bible tab','Bible','daily'],
    ['better','play','Dance: follow any video','Search a dance and follow it next to your camera','Cool stuff → Dance → Copy a video','Dance','dance']
  ]},
  {n:478,d:'2026-12-25',items:[
    ['better','bell','Alerts','Plain rows with the module colour and how soon it is','The bell at the top','',''],
    ['fixed','mic','K Sing','Today’s new songs show in about 3 seconds, and nothing covers the words','Cool stuff → K Sing','K Sing','ksing']
  ]},
  {n:477,d:'2026-12-25',items:[
    ['better','users','Friends','The chat fits a phone, links can be tapped, and a message that fails to send is kept','Profile → Friends','Friends','friends'],
    ['new','search','Revi answers with sources','Tap a number to see where it comes from, then ask more','Revi → type a question → Enter','Revi','ask']
  ]},
  {n:475,d:'2026-12-25',items:[
    ['better','pawn','Chess','Clearer pieces, and a game you leave is still there later','Games → Chess','Chess','chess'],
    ['fixed','puzzle','Mines and Anime Quiz fit a phone','No more scrolling to find a button','Games → Puzzles → Mines','Mines','mines'],
    ['better','file','Files','Formulas are drawn, notebooks show their results, and notes save while you type','Files → pick a file','Files','files'],
    ['fixed','refresh','Two devices at once','Changes made on your phone and laptop at the same time are both kept','','','']
  ]},
  {n:473,d:'2026-12-25',items:[
    ['new','map','Court Finder','See every free ActiveSG court for a sport and a day','Cool stuff → Court Finder','Court Finder','courts'],
    ['new','users','Ice Breaker','Seven quick games for a new class or group','Games → Ice Breaker','Ice Breaker','icebreaker'],
    ['new','film','Entertainment','Manga, anime and My List have their own part','Home → Entertainment','Entertainment','ent'],
    ['better','camera','Photo Booth','Ten layouts, more frames, and a Library that keeps your pictures','Cool stuff → Photo Booth → Library','Photo Booth','booth'],
    ['fixed','check','Fair quiz answers','The longest answer is no longer the right one. 141 questions changed','Study → Quiz','Quiz','quiz']
  ]},
  {n:460,d:'2026-12-25',items:[
    ['new','home','Home in parts','Pick a part and the menu shows only its pages','Home in the menu','Home','home'],
    ['new','sparkles','Anime Character','A drawn anime head that moves with your face','Cool stuff → Anime Cam','Anime Cam','character'],
    ['new','play','My List','Your anime and manga, in step with Kitsu and AniList','Entertainment → My List','My List (anime and manga)','mylist']
  ]}
];
const NEW_KIND={new:'New',better:'Better',fixed:'Fixed'};
const newSeen=()=>Number(ls.get('amlq-new-seen',WHATS_NEW[0].n-1))||0;
let NEW_FROM=null;
/* pages that are switched off are left out */
const helpNewList=()=>{const on=new Set(cmdCatalog().map(x=>x.t));return WHATS_NEW.map(u=>({...u,items:u.items.filter(x=>!x[5]||on.has(x[5]))})).filter(u=>u.items.length)};
function newDay(d){const [y,m,a]=d.split('-').map(Number),t=new Date(),n=Math.round((new Date(t.getFullYear(),t.getMonth(),t.getDate())-new Date(y,m-1,a))/864e5);return n<=0?'Today':n===1?'Yesterday':new Date(y,m-1,a).toLocaleDateString('en-SG',{day:'numeric',month:'short',...(y!==t.getFullYear()?{year:'numeric'}:{})})}
/* What's new is one list for each topic, so everything about the AI sits together. The number is the update it came with */
const NEW_TOPIC=[['ai','Revi and AI','chat'],['study','Study','book'],['games','Games','gamepad'],['cool','Cool stuff','star'],['ent','Entertainment','film'],['site','Look and menu','palette']];
const NEW_PAGES={ai:['Revi','Settings — AI'],study:['Quiz','Daily Quiz','Bible','News','Languages','Files','Piano','Learn something new'],games:['Sports','Board Games','Chess','Pocket TCG','Anime Quiz','AI Story','Mines','Ice Breaker','Puzzles'],cool:['Cooking Guide','Weather','Direction Map','Dance','K Sing','Photo Booth','Court Finder','Anime Cam'],ent:['Entertainment','My List (anime and manga)','Manga']};
const newTopic=x=>/^(?:Revi|Settings → AI)/.test(x[4])?'ai':Object.keys(NEW_PAGES).find(k=>NEW_PAGES[k].includes(x[5]))||(/^Study/.test(x[4])?'study':x[2]==='Music'?'cool':'site');
let NEW_OPEN=new Set();
function helpNews(){
  const all=helpNewList().flatMap(u=>u.items.map(x=>({x,n:u.n,d:u.d,fresh:u.n>NEW_FROM}))),n=all.filter(r=>r.fresh).length;
  const row=({x:[k,,name,what,where,page,clip],n,d,fresh})=>`<details class="help-row hn-row${fresh?' fresh':''}" name="help-row"><summary><span class="hn-v" title="Update ${n}, ${newDay(d)}"><b aria-label="Update ${n}">${n}</b><small>${newDay(d)}</small></span><span class="hn-t"><b>${esc(name)}</b><span>${esc(what)}</span></span><em class="${k}">${NEW_KIND[k]}</em></summary><div class="hn-more">${where?helpWhere(where,page):''}${clip?helpClip(clip,name):''}</div></details>`;
  return `<p class="hn-sum">${n?`<b>${n} ${n===1?'thing is':'things are'} new</b> since you last looked, with a yellow number.`:'You have seen all of these.'} The number is the update it came with. You have update ${WHATS_NEW[0].n}.</p>
  ${NEW_TOPIC.map(([k,name,i])=>{const l=all.filter(r=>newTopic(r.x)===k);if(!l.length)return '';const max=NEW_OPEN.has(k)?l.length:Math.max(4,l.filter(r=>r.fresh).length),more=l.length-max;
    return `<section class="hn-up" data-topic="${k}"><h3>${ic(i)}${name}<span>${l.length} ${l.length===1?'change':'changes'}</span></h3><div class="hn-list">${l.slice(0,max).map(row).join('')}</div>${more>0?`<button type="button" class="hn-all" data-help-older="${k}">Show ${more} more</button>`:''}</section>`}).join('')}`;
}
let HELP_GROUP='all';
function helpRows(){
  const list=helpOpenTo(),end=helpDark()?'-dark.webp':'-light.webp';
  return `<div class="help-find"><input id="help-q" class="help-q" type="search" placeholder="Search" aria-label="Search the guide" autocomplete="off">
    <select id="help-group" aria-label="Show"><option value="all">All pages</option>${HELP_GROUPS.map(([k,l])=>{const n=list.filter(c=>c[5]===k).length;return n?`<option value="${k}"${HELP_GROUP===k?' selected':''}>${l}</option>`:''}).join('')}</select></div>
    <p id="help-none" class="mut" hidden>Nothing found. Try another word.</p>
    ${HELP_GROUPS.filter(([k])=>list.some(c=>c[5]===k)).map(([k,l])=>`<section class="help-group" data-group="${k}"><h3>${l}</h3><div class="help-rows">${list.filter(c=>c[5]===k).map(([clip,name,where,page])=>`<details class="help-row" name="help-row"><summary>${helpThumb(clip,end)}<b>${esc(name)}</b></summary>${helpWhere(where,page)}${helpClip(clip,name)}</details>`).join('')}</div></section>`).join('')}`;
}
const helpSeen=()=>newSeen()>=WHATS_NEW[0].n;
function helpDot(){const b=document.querySelector('#app-nav [data-page="help"]');if(b)b.classList.toggle('dot',!!(typeof ISADMIN!=='undefined'&&ISADMIN)&&!helpSeen())}
let HELP_TAB='guide';
function helpPage(tab){
  if(VIEW!=='help')FB.from=VIEW;
  if(tab)HELP_TAB=tab;
  if(HELP_TAB==='feedback')HELP_TAB='fb';
  if(!['guide','new','fb'].includes(HELP_TAB)||(!ISADMIN&&HELP_TAB==='new'))HELP_TAB='guide';
  VIEW='help';RV=null;
  if(HELP_TAB==='new'){if(NEW_FROM===null||newSeen()>NEW_FROM&&newSeen()<WHATS_NEW[0].n)NEW_FROM=newSeen();ls.set('amlq-seen-ver',APP_VER);if(!helpSeen())ls.set('amlq-new-seen',WHATS_NEW[0].n)}
  const tabs=[['guide','Guide'],...(ISADMIN?[['new',`What’s new${helpSeen()?'':' <span class="help-new">new</span>'}`]]:[]),['fb','Feedback']];
  const body=HELP_TAB==='fb'?fbHTML():HELP_TAB==='guide'
    ?helpRows():helpNews();
  app.innerHTML=`<div class="dashboard-head"><div><h2>Help</h2><p class="mut">Version ${APP_VER} · update ${WHATS_NEW[0].n}</p></div>${signedOutVisitor()?'':`<button type="button" class="btn" data-a="guide-start">${ic('star')} Guide me</button>`}</div>
  <div class="help-tabs" role="tablist">${tabs.map(([k,l])=>`<button role="tab" class="chip${HELP_TAB===k?' on':''}" aria-selected="${HELP_TAB===k}" data-a="help-tab" data-v="${k}">${l}</button>`).join('')}</div>
  ${body}`;
  helpDot();
  helpClipsStart();
  app.querySelectorAll('[data-help-go]').forEach(b=>b.addEventListener('click',()=>{cmdCatalog().find(x=>x.t===b.dataset.helpGo)?.go();window.scrollTo(0,0)}));
  /* opening one row closes the last one: keep the new row in view */
  app.querySelectorAll('.help-row').forEach(d=>d.addEventListener('toggle',()=>{if(!d.open)return;const r=d.getBoundingClientRect(),end=innerHeight-(innerWidth<760?90:20);if(r.top<70||r.bottom>end)window.scrollBy({top:r.height>end-80||r.top<70?r.top-80:r.bottom-end,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}));
  app.querySelectorAll('[data-help-older]').forEach(b=>b.addEventListener('click',()=>{const t=b.dataset.helpOlder,y=scrollY,k=b.parentElement.querySelectorAll('.hn-row').length;NEW_OPEN.add(t);helpPage();scrollTo(0,y);app.querySelectorAll(`[data-topic=${t}] .hn-row`)[k]?.querySelector('summary')?.focus({preventScroll:true})}));
  const hq=document.getElementById('help-q'),hg=document.getElementById('help-group');
  if(hq){
    const show=()=>{
      const q=hq.value.trim().toLowerCase();let n=0;HELP_GROUP=hg.value;
      app.querySelectorAll('.help-group').forEach(g=>{
        let any=0;g.querySelectorAll('.help-row').forEach(d=>{d.hidden=HELP_GROUP!=='all'&&g.dataset.group!==HELP_GROUP||!d.textContent.toLowerCase().includes(q);if(d.hidden)d.open=false;else any++});
        g.hidden=!any;n+=any;
      });
      document.getElementById('help-none').hidden=n>0;
    };
    hq.addEventListener('input',show);hg.addEventListener('change',show);show();
  }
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
  if(!fbUser())return signInBox('Send feedback','Sign in to report a bug or share an idea, so we can tell you what happens with it.');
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
  if(FBA.rows==null&&!FBA.busy){fbAdminLoad();return pageLoader('Loading feedback…')}
  if(FBA.busy)return pageLoader('Loading feedback…');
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
