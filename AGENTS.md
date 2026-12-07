# AGENTS.md — notes for coding agents (Codex, Claude, etc.)

Read this first. It explains what this project is, how the code is laid out, and the rules the owner wants followed.

**Keep this file current.** Whoever changes the app (Claude, Codex or any other AI) updates the "Current state" and "Recent changes" sections in the same commit, so the next AI can carry on without the old chat.

## Current state (updated 2026-12-07)
- **Live**: https://hub234jq.github.io/Revision-Quiz/ (GitHub Pages from `main`). Google sign-in is required, except guests joining a live game from its QR link.
- **Firebase project** `revision-quiz-aab03` (Spark plan). Auth providers: Google, and Anonymous (used only for live-game guests).
- **Firestore rules**: the full, published rules are in [`firestore/firestore.rules`](firestore/firestore.rules). If you change a rule, edit that file **and** paste the whole file into Firebase console → Firestore → Rules → Publish. The smaller `*.rules` files are older pieces kept for reference.
- **Collections**: `users/{uid}/kv` (private synced data), `coinsLeaderboard`, `sprintLeaderboard` and `animeLeaderboard` `/{uid}` (shared scores, `{name, points}`), `liveRooms/{code}` (+ `players`, `rounds/*/answers`), `admins/{uid}` (`role:"admin"` makes that account an admin), `members/{uid}` (first name, email, last seen; read by admins).
- **Admin**: the owner's account is the first admin. Admins see Settings → Account → **Admin** (user list, make/remove admins).
- **Ideas the owner asked for, not built yet**: making the whole experience more interactive and fun; online chess against a friend.


## What this is
- **Revision Quiz**: a one-page quiz website for polytechnic students revising for tests.
- Live site (GitHub Pages, served from `main`): https://hub234jq.github.io/Revision-Quiz/
- A copy also runs as a claude.ai artifact. Claude updates that copy after each change. Other agents only need to push to GitHub.
- Built-in quiz: **AML Test 2** (Applied Machine Learning, NYP).
  - Labs: P1a, P1b, P3, P4, P5, P6, P7, P7x, plus the RL tutorial.
  - Concept sets: C1, C2.
- Users can also make their own "projects": upload notes, and an AI writes questions from them.

## Claude artifact handoff

- Refresh the artifact from the complete [`index.html` on `main`](https://github.com/Hub234JQ/Revision-Quiz/blob/main/index.html). A GitHub Pages deployment does not replace an existing artifact. Use the repository file rather than the standalone review copy, which uses sample data and disables cloud services.
- Preserve the Claude host integrations for AI and saved progress. The website uses Google sign-in. The shared Sprint leaderboard requires Google and Firestore, so the artifact should direct users to the live website for shared rankings.
- Check a shuffled quiz question after grading it. Ask why the displayed correct letter is right, then ask for a line-by-line trace. Check the same question before grading to confirm the tutor gives hints.

## Files
- `index.html`: the whole app (HTML, CSS and JS in one file, ~5700 lines). There is no build step and no framework.
- `README.md`: the user-facing guide. Update it when features change.
- `projects/`: shared projects that anyone can add (`index.json` plus its README).

## Code map (search these names in index.html)
**Question bank**
- `LABS`: list of `[code, name]` in practical order.
- `B`: the question bank, `const B=[{id,l,t,q,c?,o,a,e}]`.
  - `l` = lab code. `t` = `'m'` (multiple choice) or `'s'` (written answer, with `k` = key points).
  - `q` = question. `c` = code/context block. `o` = 4 options. `a` = answer index (or array for multi-answer). `e` = explanation.
  - `c` is inside a JS template literal, so never put backticks or `${` in it.

**Quiz flow**
- `home()`, `quiz()`, `review()`, `settings()`, `projects()`, `profile()`, `leaderboard()`: screen entry points.
- `app.addEventListener('click'…)` routes the `data-a="…"` actions (search `a==='start'`).
- `pool()` filters questions by selected labs, type and right/wrong.
  - `build()` shuffles them (new questions first).
  - `startSetup()` applies the selected type counts and order, and `sortLabQuestions()` keeps lab order.
  - `start(ids)` begins a quiz.
- `S` = current quiz state. `P` = right/wrong progress. `CFG` = home screen choices. Saved with `ls.get/ls.set` (localStorage wrapper).

**AI**
- `PROVS`: AI providers (Gemini, Mistral, OpenRouter, Cerebras, Claude, OpenAI…).
  - `free:true`, `'card'` or undefined (paid) sets which group it shows in.
- `SETP` = the provider being viewed in Settings. A provider is only used after its **Select** button is pressed (`setAI()`).
- `STYLE` and `CTXRULE`: prompt rules.
  - Explain in simple words for polytechnic students.
  - Every generated question must carry the full context (setup code, data, outputs) needed to answer it.
- `ask()`: the "Ask AI" tutor chat. `fillAsk()` captures the question currently on screen. `askQuestionContext()` passes the displayed A–D labels using `S.ord[q.id]` during a quiz and the visible order during review. Do not use the raw `q.o` order in a shuffled run.
  - `ansFmt(reveal)` keeps answers short by default. A specific yes/no question gets just Yes or No unless a reason was requested or that would reveal an unanswered quiz answer.
  - For a code walkthrough, use action bullets and trace the actual values. For example, `a2[:3, ::2]` keeps rows 0–2 and columns 0 and 2. Show what each row becomes and then the final array if the answer has been checked. Skip basic terms that do not affect the result.
  - **Aa** has one optional instructions field. Before the student answers, keep to hints. When the choices reshuffle, exclude older chat turns tied to another order from the tutor request.

**Sign-in and new projects**
- `FIREBASE` / `GATE`: Google sign-in and Firestore sync on the live site.
  - Local testing: run `python -m http.server 8765` in the repo, then open `http://localhost:8765/?nogate` to skip sign-in.
- New project upload uses `npPicked()`, which combines files from the file picker and the folder picker (`#npfiles`, `#npdir`).

## Rules from the owner
1. **Users are polytechnic students.** Explanations follow the course PDFs and practicals exactly (same numbers, code and wording), but in simple, everyday words.
2. **Every question shows full context.** If a question uses a variable, table or output, the `c` block must show where it came from, taken from the teacher's practical. Never write "same as before".
3. **Keep the UI simple.** Remove clutter when asked; don't add features that weren't asked for.
4. **Do the quickest tasks first** when given several.
5. **After each change:**
   - check the script parses: extract the `<script>` blocks and run `node --check`
   - test in a browser, including phone width (375px)
   - commit and push to `main`
6. Never commit API keys or personal data. AI keys are entered by users and stay in their browser.

## Recent changes (newest first)
- 2026-12-07: **TODO (noted, not started): AI-generated quiz fixes.** (1) **Short-answer (SAQ) self-marking**: remove the "No, mark wrong / Yes, mark right" buttons for AI-generated questions. The app should mark the typed answer itself (e.g. ask the AI to grade it against the key points, or a keyword check as fallback) and show right/wrong with what was missing. (2) **No repeats**: generated questions must not duplicate questions already in the bank (`B`) or earlier generated ones. Pass existing question texts to the generator and filter near-duplicates (normalised text / key-term overlap) before adding.
- 2026-12-07: **TODO (noted, not investigated): progress mismatch after deleting a saved quiz.** The user pressed **Delete** on the "Continue Lab quiz" card (Lab P1a, "1 of 2 done"). Afterwards the **Labs** chip shows `P1a 27` with an empty progress bar, but the **Question tracker** for P1a still shows 2 right, 6 wrong, 19 not tried. Check what `resume-del` clears and what the Labs chip count/bar reads compared with the tracker, then make them agree. Decide whether deleting a saved quiz should keep past answers (likely yes) and have the chip reflect them.
- 2026-12-07: **TODO (noted, not started): anime-style chess pieces**, not just board colours. Pieces are still Unicode glyphs (`CH_GLYPH`). Plan: add a "Piece style" option with our own original chibi/anime-styled SVG pieces (no copyrighted characters or art), ideally matched to each anime board (e.g. Sakura, Neon). Keep the classic glyph set as the default.
- 2026-12-07: **TODO (noted, not started): more chess feedback from a friend.** "Bad UI": make it feel like Lichess (layout and controls only; build our own, no copied assets). Wanted: (1) **premove**: queue a move during the opponent's turn; (2) **right-click arrows/circles** to draw on the board; (3) **click the target square anywhere**: after selecting a piece, any click on a legal square moves (now you must aim at the piece/dot); also support drag-and-drop; (4) **move history you can step through** (◀ ▶ buttons / arrow keys, clickable move list) to look back at earlier positions without undoing; (5) **pawn promotion picker** (Queen/Rook/Bishop/Knight) instead of auto-queen. See also the Stockfish TODO below.
- 2026-12-07: **Anime chess boards**: `CH_THEMES` entries can have a 4th item (CSS vars for piece colours `--pw/--pws/--pwsh/--pb/--pbsh`) and a 5th (effect class `fx-<name>` on `.ch-board`, drawn with `::after`). Added 🌸 Sakura (falling petals), 🌃 Neon Tokyo (glow + scanlines), 🌅 Summer sunset, ☁️ Blue sky (drifting clouds). Motion is off with reduced-motion. Board setting shows the current theme name.
- 2026-12-07: **Chess**: your player card shows your profile picture/name (`profileDetails()`, else `accountPhoto()`/`myNick()`; "You" when signed out). **Timer** option (Off/3/5/10 min, `amlq-ch-clock`, not for online games): `CH.clock={w,b}` ms, a 250 ms ticker counts down the side to move only while the chess page is visible; at 0 → "X wins on time" (coins paid as usual). `chAiTurn` stops if the game ended meanwhile.
- 2026-12-07: **Resume hosting** only shows for a real, open game: the saved plan (`rq-live-plan`, sessionStorage) now has `kind` and `at`; `getLivePlan` drops it after 4 h, the page only offers it for the same kind (school/anime), and `clearLivePlan()` runs when the room finishes, the host ends it, or resume finds no room.
- 2026-12-07: **Anime live game moved into the Anime quiz** as a 🎉 Live tab (`webTabs` tab `live` → action `live-anime` → `openLiveGame('','anime')`). `liveGame.kind` is `school` or `anime`. Anime rounds (`liveGame.src`): scene (`liveSceneBank`), song (`liveSongBank`), char (`liveCharBank(series)`, zoomed 1.7x until reveal), mix (5 scenes + 5 songs). Room questions can carry `image`/`zoom`/`x`/`y`, drawn by `liveImage`. The Games tile "📚 Live game" is school revision only.
- 2026-12-07: **TODO (noted, not started): chess computer is weak**, even on Hard (friend feedback). Plan: replace the home-made AI with an existing engine, e.g. Stockfish compiled to WebAssembly (stockfish.js lite build, about 2 MB) in a Web Worker, difficulty via Skill Level / depth / movetime, loaded only when a computer game starts. Friend's extra ideas: the computer could get smarter each round/game (adaptive level that rises as you win), and the top level should be as strong as possible (full-strength Stockfish, no skill cap).
- 2026-12-07: **Coins fix**: best scores moved from device-only `rq-guess-best` to synced `amlq-guess-best` (old key merged on load). `coinsCatchUp(remote)` runs after the first sync: if the account has never had `amlq-coins` (locally or in the cloud) it credits the sum of saved best scores once (`amlq-coins-seeded`), because games played before coins existed never added any.
- 2026-12-07: **Anime quiz merged bar** (`webTabs`): one segmented mode switch (🎬 Scene / 🎵 Opening / 🧑 Character / ✍️ Make a quiz) plus 🏆 Leaderboard (for the current mode) and 🎉 Play live. **✕ Quit game** during Scene/Character (`guess-quit`) and Opening (`song-quit`) rounds. New leaderboards `song` (`songLeaderboard`, best in `rq-guess-best` key `song:Openings`) and `char` (`charLeaderboard`, best of any `char:*`), with rules. Character mode only uses well-known characters: MAIN role plus supporting with favourites ≥ max(50, 8% of top), up to 16. Start a quiz buttons are equal size; headings/`tabindex=-1` no longer show a focus box. Security: read-only probes (no sign-in and anonymous guest) were all blocked except the intended top-20 leaderboard read.
- 2026-12-07: **Emails are never shown or stored in full**: `members/{uid}.email` is saved masked (`maskEmail`, e.g. q•••@gmail.com); rules only accept the masked form; Admin has no "Show emails" button; when an admin opens Admin, old full emails are rewritten masked (rule lets admins change only `email`, only to a masked value).
- 2026-12-07: Admin → **⚙️ Features** tab: On/Off switches built from `ADMIN_FEATURES` (key, icon, name, desc, def); read with `feat(key)`, stored per account in `amlq-admin-feat-<key>`. First feature: `free-reveal` (admins reveal free in Anime quiz). To add a feature, add a row to `ADMIN_FEATURES` and check `feat(key)` where it applies.
- 2026-12-07: Sidebar nav now shows on every screen wider than 600px (170px wide at 601–899px, 210px above); phones (≤600px) keep the bottom bar. Games page has no back arrow (it is a main tab). Chess tile text mentions online play.
- 2026-12-07: **Friends + online chess** (needs the new `firestore/firestore.rules` published): Profile has 👥 Friends (`friendsPage`, VIEW `friends`). Each Google user gets a 6-char friend code (`friendCodes/{CODE}` = {uid,name}, kept in `amlq-friend-code`); invite link `?friend=CODE` adds both sides (`friends/{owner}/list/{fid}`). Chess opponent "🌐 Online": challenge a friend or "Create game link" (`?chess=<10-char id>`); games live in `chessGames/{id}` (w creates, b joins; moves validated client-side, rules check turn + move count; resign sets status over). Guests (no account) can open a chess link, pick a nickname and play (anonymous sign-in, `chGuestPage`), and reach nothing else. **Reveal more** in Anime quiz now costs coins (30/30/20, `spendCoins`) and is disabled without enough coins; admins reveal free when "Free Reveal more for admins" is On in Admin (`amlq-admin-free-reveal`). Coins leaderboard rule now allows coins to go down. **Sign out** moved to the Profile card.
- 2026-12-07: Navigation: on screens 1100px+ the nav is a fixed left sidebar (210px, brand + 📚 Study / 🎮 Games / 👤 Profile, music strip at the bottom); phones keep the bottom bar, tablets the top bar.
- 2026-12-07: Live game: host has "✕ End game" (`live-end`, sets phase finished for everyone); players have "Leave game" (`live-leave`). Anime quiz tabs include "🎉 Play live with friends" (`live-anime`, opens Live game with Anime openings picked).
- 2026-12-07: Chess: "✕ End game" button (`ch-setup`, asks first if moves were made) returns to the setup screen. "Friend" mode is still same-device only.
- 2026-12-07: **Sign-in lock**: `updateAppView` sends anyone not signed in (or signed in anonymously as a guest player) back to the sign-in page; only `gate` and `live` views are allowed, so guests can play a live game but reach nothing else. **Admin page reorganised for many accounts**: stat tiles, header Show emails + refresh icon, tabs 🟢 Online (Users / Admins columns) · 👥 Users (N) · 🛡️ Admins (N) (`ADM.tab`, `adm-tab`), avatar rows, search box when more than 6 (`#adm-q`, filters rows by `data-s`), scrolling lists.
- 2026-12-07: AI questions box (`genBox`) now shows whenever saved AI questions exist, even if no AI is connected at that moment (it used to hide when `SAMPLE` was null, so generated questions looked gone).
- 2026-12-07: **Start a quiz dialog**: ⏱️ timer chips (Off/15 s/30 s/1 min/2 min, `data-start-timer`, saves `TIMER_KEY`) now live here and were removed from Settings → Quiz. "Start/Continue Test 2 practice" button removed. "Generate questions" renamed "✨ Generate new questions with AI" and now scrolls to the progress box (`#genbox`) so you can see it working.
- 2026-12-07: **New project form simplified**: short intro; files kept in `NPSEL` and shown as a list with ✕ remove / Remove all (add files, add a folder, or drag-drop onto `#npdrop`; inputs are cleared after each pick). Pasted-notes box replaced by an optional **focus** box ("What should the questions focus on?") that is added to the AI prompt (`focus`, `MAN.focus`). Question count is preset chips 5/10/15/20 (`np-count`), with exact types under "Choose question types". **Admin**: stats are now "Users signed up" (admins excluded) and "Online now"; the page lists 🟢 Users online and 🛡️ Admins online, with "All accounts" folded away (Active today and Admin count removed).
- 2026-12-07: **Kahoot-style player screen** for live games (`kpPlayerHTML`): every non-host device gets a full-screen view with the app nav hidden (`body.kp-on`): Game PIN + nickname join card for guests, "You're in!" lobby, 2×2 coloured answer tiles (▲◆●■), "Answer sent" wait screen, green Correct / red Not this time result with the answer and your rank, and a final #rank + top-5 screen. **Signed-in players can join any game**, including one hosted by the same account on another device (`listenLive(..., asPlayer)` makes that device a player; the old "Use Resume hosting" block is gone).
- 2026-12-07: All "Back to …" buttons are now the square ‹ arrow `.backbtn` (title/aria-label keep the text), placed before the page title. "Next question →" uses a chevron SVG (`NEXT_ICON`).
- 2026-12-07: **Import file** now takes PDF, Word (.docx), PowerPoint (.pptx), HTML, .ipynb, .txt, .md, .py, .csv as well as project .json. Notes/slides open the New project form with the file already chosen and the name filled in (`impNotes`, via DataTransfer); a project .json is added and opened straight on Study (`openProj`). .docx/.pptx text comes from `readOffice` (JSZip 3.10.1 from jsDelivr, loaded on demand). Old .doc/.ppt get a "save as .docx/.pptx" message. **Live join**: joining your own hosted game (same account on phone) now explains why and suggests a private tab instead of the generic "Could not join".
- 2026-12-07: **Code practice merged into SAQ.** The 6 code SAQs (`CODE_QUESTIONS`) now show the code box + "Check code" exact-match compare inside any normal quiz (`isCodeQ(q)`), tagged "💻 Write the code". The separate Code practice tile and its Continue card are gone (old `code` mode still works if a saved run exists).
- 2026-12-07: **Leaderboard redesign** (`drawSprintBoard`): 🏆 header, segmented tabs (🪙 Coins / ⚡ Quiz Sprint / 🎬 Guess the anime), a "Your rank / Your score" card with Play button, 🥇🥈🥉 podium for the top 3, rows for 4–20 with your row highlighted (YOU tag), and a small "You appear as … · Hide me" footer.
- 2026-12-07: **Settings redesign**: segmented tab bar with icons (🎨 Look / 📝 Quiz / 🤖 AI / 👤 Account). Quiz timer is preset chips (Off/15 s/30 s/1 min/2 min) plus an "Other" box that saves on change (`quiz-timer-set`); chat history is chips (`chat-ret`). Account section is titled "Your account" with matching fold-out boxes. **🛡️ Admin** is now a tab next to Account, shown only when `ISADMIN` (the `admins/{uid}` doc exists; Firestore rules also block non-admins); the admin page says "Back to Settings".
- 2026-12-07: **Study page tidy**: 💻 Code practice moved out of the "Type" chips into the practice card as its own tile (card renamed "Practise and play"). Test 2 practice no longer shows a Continue card (it has had no start button). Removed dead `test2Card` and `extraPractice`.
- 2026-12-07: **Nav is now Study / Games / Profile.** Settings merged into Profile: a ⚙️ Settings chip in the Profile header opens the settings page (action `settings`), which has "Back to Profile"; the Profile tab stays highlighted on settings, admin and leaderboard.
- 2026-12-07: **Nav is now Study / Games / Profile / Settings.** 🎮 Games moved from a Play-card tile to its own tab (`data-page="games"` → `gamesPage`); the tab stays highlighted on games, chess, guess and webquiz views.
- 2026-12-07: Coin chip removed from the Games page and Chess header; the only coin chip is in the Profile header.
- 2026-12-07: **Nav is now Study / Profile / Settings.** The Projects tab is merged into Study: a 📁 Projects button sits in the Study header (action `projects`), and the Projects page has a title plus "Back to Study". The 🪙 coin chip moved from the Play card to the Profile header (opens the coins leaderboard); the old "Coins:" line is gone.
- 2026-12-07: "Anime games" renamed **🎌 Anime quiz** and moved into the 🎮 Games hub (first entry in `GAMES`); its tile is gone from the Play card and its pages say "Back to Games". Coins leaderboard "Play" now opens Games.
- 2026-12-07: **Games hub + chess UI**: the Play card tile is now 🎮 Games (`gamesPage`, list in `GAMES`; add a new game by adding an entry with its action). Chess opens on a **setup screen** (opponent, difficulty, side, board) with ▶ Start game (`CH.started`); the board is a faded preview until then. In a game: board on the left with player bars (name, level, captured pieces, material lead, turn highlight), right panel with status, Undo/New game/🔊, and a collapsed ⚙️ Game settings. Changing opponent/difficulty/side after a move asks "This will restart the game" first; board colour changes instantly. Night theme lightened. Chess move animation + Web Audio sounds (`chAnimate`, `chSound`).
- 2026-12-07: **Chess animation + sound**: moved piece slides from its old square (`chAnimate`, also the rook when castling), lands with a small pop, captured square flashes, king pulses red in check, board glows gold on a win. Sounds are synthesised with Web Audio (`chSound`: move, capture, castle, check, select, win, lose, draw), no audio files. 🔊/🔇 chip next to New game (`amlq-ch-sound`). The computer waits ~0.3 s so your slide finishes first. Respects prefers-reduced-motion.
- 2026-12-07: **Chess upgrades**: board themes (Wood/Green/Ocean/Purple/Night, `amlq-ch-theme`), play as White/Black/Random (`amlq-ch-side`, board flips for Black, computer moves first), and a 🧠 **Learning** level. After each vs-computer game, `chLearn` scores every position for the side that moved into it (+1 win, -1 loss, capped ±9, max 2500 positions) in `amlq-ch-brain` (synced like other `amlq-` keys). At the Learning level `chBest` adds 40 per point to each root move, so it repeats winning lines and avoids losing ones; thinking depth grows with games played (2 → 3 after 3 games → 4 after 10). Learning win pays 100 + 100×depth coins. "Reset memory" button clears it.
- 2026-12-07: Chess board rows are fixed at equal height (`grid-template-rows`), so empty rows no longer squash. Live music game tested with a host and a guest.
- **Chess** (Study → Play and create): vs Computer (Easy/Medium/Hard = search depth 1/2/4, alpha-beta, material + centre eval) or 2 players on one device. Full rules incl. castling, en passant, auto-queen promotion; move generator passes perft (20/400/8902, Kiwipete 48/2039/97862). Beating the computer pays 150/300/450 coins, a draw 50. Code: `chNew`, `chLegal`, `chBest`, `chessPage`, `chessAction` (actions `chess`, `ch-*`).
- **Guess the opening** (Anime games tab 🎵): 30-second previews from the iTunes Search API (CORS-friendly; AnimeThemes blocks browsers). Song list `ANIME_SONGS` = [anime, song, artist]; `songPreview()` matches by artist + title, `songPick(n)` fetches in parallel. Clip grows 3→6→12→30 s for 100→80→60→40 points (`SONG_CLIP`, `SONG_PTS`). Points become coins.
- **Live game → 🎵 Anime openings**: host picks the question type (`game.src`). `liveSongBank()` puts `audio` in each question; each phone plays it through one shared `Audio` (`liveAudioSync()`), so redraws don't restart it. 20 s per question.
- **Coins**: every game's points add to one total (`coins()`, `addCoins()`, key `amlq-coins`, synced). Sprint pays once per run (`S.coined`), Guess games pay at the end. Shown on the Play card and Profile.
- **Leaderboards are automatic**: tabs Coins / Quiz Sprint / Guess the anime (`BOARDS`). Signed-in users are posted under their Profile name (`boardName()`), and `boardsPush()` updates all boards on sign-in, after games and after a rename. "Hide me from the leaderboards" (`amlq-board-off`) removes the entries. New collection `coinsLeaderboard`. The old nickname box and `shareSprintScore()` are no longer used.
- **Guess the anime** shows the scene sharp under a 5x4 grid of covers (`SCENE_TILES`, `SCENE_SHOW`); "Reveal more" uncovers tiles instead of zooming (zoom was blurry).
- Settings → Account: removed **Sync now** (sync is automatic).
- Admin page shows stat tiles: Signed up, Online now, Active today, Admins. Signed-in users refresh `members/{uid}.lastSeen` every 2 minutes while the tab is visible (`memberPing()` heartbeat); "online" = seen in the last 5 minutes (`ONLINE_MS`). Mind the Spark quota (20k writes/day) if users grow.
- Settings → Account shows the signed-in email masked only (`maskEmail()`); the Show button was removed.
- **Export for AI** (Study page, next to **Import file**): copies or downloads a Markdown summary of progress per topic plus every wrong question with the user's answer, the correct answer and the explanation, with a "be my study coach" prompt at the top. No names or emails. Code: `aiExportText()`, `aiExport()`.
- **Leaderboards** have tabs (`BOARDS`): Quiz Sprint and Guess the anime (`animeLeaderboard`, max 1000, multiples of 10). Guests cannot post scores.
- **Anime games** moved from Projects to a **Study → Play and create** tile (`anime-play`). Tabs are Guess the anime / Guess the character / Make a quiz, each with numbered "How to play" steps. The Guess the anime finish screen links to its leaderboard.
- **Live game guests**: scanning the QR (`?join=CODE`) shows a join screen (`guestJoinHTML()`); a nickname is enough. The app signs them in anonymously (`guestJoin()`), and `GUEST` keeps them inside the live game: no sync, no hosting, no leaderboard, no other pages. Rules block anonymous users from `users`, leaderboards and creating rooms.
- **Settings** is split into tabs: Look, Quiz, AI, Account (`SETTAB`, saved per device). **Import file** moved from Projects to the Study page header.
- **Delete my account** (Settings → Account) needs the user's Gmail address typed in before the button enables (`delOk()`).
- **Admin page** (`adminPage()`), member list from `members/{uid}`, account ID shown in Settings → Account. Emails are masked by default (`maskEmail()`).
- Live game lobby shows a QR code (Kahoot-style) for the host. It links to `?join=CODE` on the live site (`liveJoinURL()`); on load the code is read, removed from the URL, and the join screen opens with it filled in after sign-in (`takePendingJoin()`). QR made with the `qrcode` package from jsDelivr.
- Question code uses `codeHTML()`: Python colours plus a yellow highlight on the line(s) being asked about (the block after the last blank line, or the last code line). Keep that layout in new `c` blocks: setup and printed output first, a blank line, then the line the question asks about.
- Desktop question pages fit one screen: short options sit in two columns (`.opts2`), spacing tightens on short screens, and `fitQuiz()` lets a long code box scroll instead of the page.
- The Calc and AI buttons and the calculator window can be dragged (`dragMove()`); positions are saved per device. Double-click the calculator title to reset it.
- Chat picker lists only labs that have chats (`chatLabs()`). General chat has its own starter prompts. The big-size chat no longer picks up the `.big` headline font.
- Leaderboard and Live game link to the live site when Firebase sign-in is not available (e.g. the claude.ai artifact).
- The **AI** button opens the tutor. Use the picker for the combined history, a single lab or a standalone chat created with **New chat**. Calc opens in a separate floating panel over the question.
- The Windows companion has a double-click launcher at `tools/start-windows-now-playing.cmd`. It installs the required modules in an isolated local Python environment.
- Forms share theme-aware styles for text fields, number inputs, text areas, file pickers and dropdowns. Question count fields use a responsive grid. The active lab card has one primary action when there is a saved quiz. The **Start** dialog combines optional counts by question type, **Start fresh**, **In lab order**, and access to Test 2 practice.
- Drag the floating chat header to move it. The four edges and four corners resize it, and the browser remembers its size and position.
- Study opens the dashboard and shows the active lab in the practice card. The dashboard action resumes the quiz. The Start dialog replaces the old options menu. Calc sits beside Ask. The optional quiz timer is configured under Settings. Projects uses the main Settings navigation instead of a duplicate button.
- Study chat opens throughout the app, shows one timeline, and labels messages by their question. On a question page the three suggested prompts stay available as questions change. Split screen puts the chat beside the quiz on a wide screen. Replies keep the current scroll position; **Jump to latest** scrolls on request.
- Dated chat messages are stored by quiz and question for deletion. They remain until cleared, deleted with the project, or expired by the optional retention setting. Retention runs while the app is open.
- Web quizzes use Wikipedia excerpts and optional Wikimedia images. Both uploaded notes and selected-lab generation let the user set counts for single-answer MCQs, multi-select and short-answer questions.
- The Windows companion exposes the active system media session on loopback only. Live games use Firebase join codes and need the [live-game rules](firestore/live-game.rules) merged into the existing rules before use on the live site.
- Light, Dark, and System modes are separate from the color palette. Existing palette settings still apply.
- The Music queue accepts YouTube video links through the IFrame Player API. The player is shown on the Music screen and pauses when you leave it. Local audio may continue across screens. The quiz cannot see playback in a separate browser tab.
- The shared navigation includes Music and Calculator. Audio files and playback state stay in this browser. Theme colors are under Settings and sync with the account. Ollama is only available for a locally served copy and connects on loopback without an API key.
- Firestore sync marks a write as saved only after the commit succeeds, so temporary failures can retry the same changes.
- Ask AI uses the current question and its displayed option letters. Brief replies, optional custom instructions and worked traces replace the fixed answer style choices.
- Code practice and Quiz Sprint are under **Type**. The profile uses the Google name and photo by default and lets users customize both. The Sprint leaderboard is under **Profile** and uses an opt-in nickname. Merge [`firestore/leaderboard.rules`](firestore/leaderboard.rules) into the existing Firebase rules before enabling shared rankings on the website.
- Test 2 practice keeps a separate run of 20 MCQs and 6 short answers focused on code reading and concepts. New projects can be uploaded from a whole folder.
- "📖 In lab order" button: quiz in practical order, for studying alongside the labs.
- Groq removed. Choosing an AI chip only views it; the **Select** button switches to it. "Undo last fresh start" removed.
- Project button removed from Settings. Cerebras moved to a "card needed to sign up" group.
- 165 questions given full context from the practicals.
