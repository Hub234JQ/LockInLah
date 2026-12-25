# LockInLah

A one-page quiz for polytechnic students revising. Open the built-in **AML Test 2** practice or make quizzes from your own notes.

Live site: https://hub234jq.github.io/LockInLah/

The link preview shows the [LockInLah icon on a wide background](https://hub234jq.github.io/LockInLah/assets/lockinlah-preview.png).

[LockInLah Privacy Policy](https://hub234jq.github.io/LockInLah/privacy.html)

For an optional Spotify developer client, use `https://hub234jq.github.io/LockInLah/` as the redirect URL.

## Stories, notes and anime quiz

- Open **Games → Anime → AI Story**. Name your characters and describe the opening moment in **Story idea**, or use **Story options** for genre and inspiration. Pick **Light novel** or **Manga script** as the writing format. Choose a suggested action or select **Write my own action**. **Earlier scenes → Edit last choice** lets you try a different direction in a saved branch. Open **Artwork** for covers, character art and manga pages. For local artwork, connect [ComfyUI on Windows](docs/local-setup.html#comfyui) and select it under **Draw each scene automatically**. **Artwork** also offers Gemini, OpenRouter, and upload shortcuts for Bing Image Creator and Hugging Face Spaces. Ollama is a local text provider in LockInLah. Stories and artwork stay in the current browser.
- On the **Project overview**, type a title and use **Add** to open the note editor. **Notes** opens your list. In **Details**, paste a URL to make it clickable or start lines with `-`, `1.`, or `- [ ]` to format a list.
- In **Tracker**, **Add tracker** groups the creation and import options. Use the sync bar to refresh, change or unlink the source. If several files look like sources for the same tracker, keep the source Markdown in its own folder.
- **Anime quiz → Scene & Opening → More options** offers **Both** under opening media and picture hiding. Opening questions use a random excerpt that can be replayed.
- **Anime quiz → Live** works on a signed-in host’s tablet or computer. Pick a round type and select **Host game**. Players open the QR code or room link and choose a nickname before the host starts. Opening clips play on the host’s device. Players answer on their own screens. Anime rounds reveal answers when everyone answers or time runs out, and the host advances to the next question.
- **K Sing** can play supported uploads when a song or its lyrics are missing from search. Select **Upload audio or video**, then open **Lyrics and timing** to paste lyrics or import an LRC or TXT file. During playback, **Timing and practice** contains sync, speed and loop controls. **Phone Mic** uses a pairing link and starts with voice monitoring muted.

During a song, open **Sync lyrics** for Earlier and Later controls or to match a specific line to playback. K Sing remembers the adjustment for that recording. A guest or signed-in phone can use **Exit** to stop sending audio. If the connection drops briefly, keep the Phone Mic screen open for recovery. If the connection ends, enter a fresh code from the host under **Use a new pairing code**.

If K Sing cannot find a full recording, paste an official YouTube link under **Choose a full recording** or select your own audio or video file. Availability depends on whether the provider allows playback in the site.

Open **Anime Music → Rhythm → Play practice beat** for an easy round, or search for a song clip and choose a difficulty. Tap as the notes reach the line or use **D F J K**. **Pause** keeps your place. **Sound and timing** lets you adjust the note timing and tap sound.
- **Admin → Users → Remove registration** preserves saved study data. Users can permanently delete their own account in Settings. The [inactivity job setup](backend/account-cleanup/README.md) covers audit, six-month reminders and one-year cleanup.

### Phone Mic setup for the site owner

The hosted site requires the `micRooms` block from the repository’s [Firestore rules](backend/database/firestore.rules). In the Firebase rules editor, add that block inside `match /databases/{database}/documents` and publish. The block uses the existing `googleAccount()` helper. [Firebase rules editor](https://console.firebase.google.com/project/revision-quiz-aab03/firestore/databases/-default-/security/rules)

Sign in on the host device. In **K Sing → Phone Mic**, open a pairing link or QR code on your phone, tap **Start Mic**, and allow microphone access. On the host, open **Pitch Match** after pairing. For a duet, select **Phone 1** and **Phone 2** in the host pairing window and give each singer their own QR code. Each phone keeps a separate input. The pitch meter and song score use the first input, and the second input shows its own detected note. Pair on the same Wi-Fi if the audio connection stalls.

## Folder layout

| Folder or file | What it is |
| --- | --- |
| `frontend/` | Everything people see. [How it is split](frontend/README.md) |
| `frontend/pages/` | What each page does, one folder for each feature |
| `frontend/css/` | How it looks, with the same folder names |
| `frontend/js/` | Bigger features in a file of their own |
| `backend/` | What runs away from the page. [What is in it](backend/README.md) |
| `backend/api/` | Cloudflare Workers for bus times and notifications |
| `backend/database/` | Firestore rules |
| `assets/`, `icons/` | Pictures, and the app icons |
| `tools/` | Programs for your own laptop, and scripts used when changing the site |
| `projects/` | Shared projects anyone can add |
| `docs/` | Guides |
| `tests/` | Automatic checks that run on every push |
| `index.html` | The site itself. Made from `frontend/` with `node tools/site.mjs sync` |
| `privacy.html`, `sw.js`, `manifest.webmanifest` | Privacy policy, offline use and the installed app. They must stay at the top. |

## Run locally

1. Clone this repository, or use **Code → Download ZIP** on GitHub and extract it.
2. Open a terminal in the folder containing `index.html`. With Python 3 installed, run the command for your OS:

   **Windows (PowerShell)**

   ```powershell
   py -m http.server 8000 --bind 127.0.0.1
   ```

   **macOS or Linux**

   ```bash
   python3 -m http.server 8000 --bind 127.0.0.1
   ```

3. Open [http://localhost:8000](http://localhost:8000) in your browser and sign in with Google. Keep the terminal open while you use the app.

If Firebase says the address is unauthorized, use `localhost` in the browser address bar. The Firebase project owner can check **Authentication → Settings → Authorized domains** and add `localhost` if it is missing. Enter the hostname without a scheme or port.

The repository's default Firebase configuration connects the local copy to the same project as the live site. For a local-only UI check, use [http://localhost:8000/?nogate](http://localhost:8000/?nogate). Use the regular URL to test Google sign-in, account sync and Admin.

## Use it
- Open **Study** to pick labs and filters, or use a **Continue** card to resume a saved quiz.
- Open the **Question tracker** and tap a numbered square to review your answer. Deleting a saved quiz keeps the answers already recorded in the lab’s progress.
- **Quiz** asks before starting a new set or generating questions with AI. The generation progress includes **Cancel generation**. **Resume** opens the saved sets inside quiz setup.
- **Profile** shows project count, study quiz accuracy and anime quiz accuracy. Anime accuracy counts correct answers in solo anime quiz modes from the time this feature is available. Open **Project accuracy** for a breakdown.
- **Karaoke** shows five popular anime shortcuts and one season at a time. Japanese lyrics display in romaji during playback when the dictionary has a reading. The automatic lookup waits up to three seconds. If a reading is missing, try **Retry romaji** or use **Use AI for romaji** after connecting a provider in Settings. The AI option sends the missing lines to that provider when you confirm. A progress panel shows actual elapsed time and lines ready. AI generation stops after 30 seconds or when you choose **Cancel**, and saves lines already returned. Use the same box to search by anime, song or artist, or paste an embeddable YouTube link for a full-song sing-along. You can also upload an MP4 or WebM file. Use **Preview 10s** to hear a short sample from the song card and **Stop preview** to end it early. Anime results show cover art and move songs with complete timed romaji higher as checks finish. Turn on **Karaoke-ready only** to prioritize anime clips that pass timing, romaji and pitch-guide checks. If no clip passes, the anime results stay available to play. Karaoke checks for TV-size lyrics when the full-song timings are too long for an anime clip. On an anime song card, **Start** plays the available opening or ending clip from AnimeThemes or an Apple Music sample and **YouTube** opens the exact recording when the song catalog has a linked video. When a link is missing, the button checks for a direct match. After adding a link or file, select **Play full video** on the song card. Karaoke looks up lyrics for the pasted YouTube video once the player identifies it. Timed lyrics follow the player clock. Karaoke displays Japanese lyrics in romaji, with word highlighting based on available timestamps or an indicated estimate. **Pitch Match** plots the microphone alongside estimated song notes when the source audio can be analyzed. The pitch graph opens when song notes are available. YouTube embeds support lyric playback. If YouTube stops an embed, **Open on YouTube** opens the same video. Turn on **Show English** to translate lyrics while you use the controls or sing. Song previews still support pitch scoring. Full videos use a compact player above the lyrics.
- In Karaoke, open **How it works** to find **UltraStar songs**, a catalog of Creative Commons songs with authored lyric timings and pitch charts. Choose a song, then **Start** and **Pitch Match**. **Import chart** accepts a single-singer, fixed-tempo UltraStar `.txt` with its matching audio or video file. Local imports play in the browser. The linked UltraStar Song Database offers more community charts.
- The phone navigation has **Project**, **Games** and **Profile**. Use the Quiz and Tracker cards in Project, and open Help from the question-mark icon in the Profile header.
- **Project → Timeline → Import timetable** accepts PDFs, PNG/JPEG/WebP screenshots or photos, and CSV. Scans and images use English text recognition in the browser. Review the dates before saving. Exact dates take precedence over week estimates, and plans with only week numbers may need the Monday of Week 1. To update existing entries in a spreadsheet, export the saved timeline CSV and keep its ID column when importing it again.
- Google sign-in syncs quiz progress and saved quizzes across devices. Refreshing in the same tab returns to the current page or question and restores your scroll position. If you refresh while creating a project, select any pending upload files again.

## Study tools

- **Study** opens the dashboard. Use **Continue** to resume a saved quiz.
- The **✦ menu** opens Revi, Calculator and the study Timer. On desktop it also opens Music. Pin any of these tools beside the page on desktop and use the header arrows to reorder pinned panels.
- **Music → Play here** searches by song or artist. Pick a result and the player queues the remaining results so playback continues. Search offers Apple Music previews by default. Save a YouTube Data API key under **YouTube search setup** to search embeddable music videos. You can also paste a YouTube Music playlist link or add local audio files. **Connect your music** can show Spotify activity through ListenBrainz or control a supported session through the Windows helper.
- **Calculator** opens from the ✦ menu in a floating panel. It handles arithmetic, powers, percentages, square roots and logarithms. Close it with **×** or Escape to keep working on the same question.
- **Profile → Settings → Look** lets you choose Light, Dark, or System separately from the color palette. Palettes include White, Grey, Purple, Rose, Forest, Orange and more.
- **Study → Start** offers a timer for each question, with **Off**, **15 s**, **30 s**, **1 min**, and **2 min** presets. When time runs out, a selected choice is checked and an unanswered question is marked wrong. The **Timer** in the ✦ menu is a separate study countdown.

### Detect music playing on Windows

1. On the Windows laptop playing your music, download [LockInLah-Music.exe](https://hub234jq.github.io/LockInLah/tools/LockInLah-Music.exe) and open it once. If Windows says it protected your PC, click **More info**, then **Run anyway** (the file is not code-signed). It installs itself to `%LOCALAPPDATA%\RevisionQuiz` and asks whether to start with Windows.
2. It runs hidden as a purple LockInLah icon near the clock (right-click it to turn **Start with Windows** on or off, or **Quit**).
3. In LockInLah, tap the ✦ menu bubble, choose **Music**, then **Connect** beside **This laptop**. If your browser asks to look for devices on your network, click **Allow**.

To update it, right-click the LockInLah icon, choose **Quit**, then open the new file. It upgrades the old RevisionQuiz helper in place (same install folder and startup entry).

SHA-256 of the current `LockInLah-Music.exe` (v5.1): `ad041006a0f35991b07a106ca04f17ee31cc759e8702c7f5589ccffd2fbfe81a`. The same build is on [GitHub Releases](https://github.com/Hub234JQ/LockInLah/releases/tag/windows-helper-v5.1). It is built with PyInstaller from `tools/windows-now-playing.py`; if you prefer, run that script with `tools/start-windows-now-playing.cmd` instead (needs Python 3.11 or newer).

**Security:** the helper only listens on `127.0.0.1` (this laptop), only answers requests from the LockInLah site (checked by `Origin` and `Host`, which also blocks DNS rebinding), takes the port exclusively so no other program can share it, and only allows play/pause, next, previous and seeking. It shares the current song's title, artist, app and position and nothing else. Windows generally does not give it the next track in another app's queue.

## Test 2 practice

Open the built-in **AML Test 2** project and choose **Start** below the quiz filters. Set counts for single-answer MCQs, multi-select and short answers, or leave the counts blank to use the Study filters. **Start fresh** shuffles and asks before clearing saved answers. **In lab order** keeps saved progress.

The course test has 20 MCQs and 6 short answers in 90 minutes. Use the labs to practise reading code, interpreting outputs and explaining concepts. The assessed test does not require writing code. Find the practicals under **POLITEMall → Material**.

## Projects (your own modules)
Open **Study → Projects**.

Open **Project → Obsidian notes → Link folder** and choose your school notes folder. The library reads Markdown in that folder and its subfolders. Open a note to read it or choose **Make quiz from note** to add it to a project draft. Linked folders refresh while the library is open in a browser with folder access. Use **Sync now** to refresh on demand. If your browser uses a folder upload, choose the folder again to refresh. The notes and folder link stay in this browser.

- **+ New project** accepts PDF, Word, PowerPoint, HTML, notebooks, text, Markdown, Python and CSV files. Add files or a folder, or drop files into the form. Each file becomes a topic. Set the question count per file, optionally choose the exact types, and add a focus if needed.
- Choose **Built-in AI** to use your configured provider, or **Use your own AI** to copy a prompt into Claude, ChatGPT or Gemini and paste the reply back. Both use the same files, focus, and question counts.
- **Ask your own AI for the whole project file**: in the New project or Add files form, open **🤖 Or: ask your own AI to make the whole project file**, press **Copy prompt**, and give it to an AI that can read all your notes, slides, lab guides and tutorial answers (Claude or ChatGPT with uploads, or Claude Code on your notes folder). Save its reply as a `.json` and add it with **＋ Add files**. In an existing project the file merges in: topics with the same name join up and repeated questions are skipped.
- **Download**: saves a project as a `.json` file you can send to friends.
- **Import file** on Study opens a shared project JSON or starts a new project from notes or slides.
- **Shared projects**: ready-made projects anyone can add. See [projects/README.md](projects/README.md) to publish one.
- **Games → Anime quiz → Make a quiz** generates questions from a topic you specify. Choose counts for single-answer MCQs, multi-select and short answers. The app can attach a reference image with a source credit when one is available, and can save the set to an existing or new project.

To make a separate test within a project, open **Quiz → New quiz** and give it a name. Select **Add questions** to use notes or slides, or to import a LockInLah question JSON file into that quiz. Each quiz has its own topics, settings, answer history, saved runs, and Question tracker. Use the tabs above the quiz to switch between them. The original AML question bank is under **Test 2**.

Pick a **Test date** from the calendar when creating or editing a quiz, or link it to a test in the project's timetable. Use **Set test date** on the original quiz tab. The quiz stays active through its test day, then moves to **Past quizzes** with practice and saved runs available. The Quiz card in **Project overview** shows the next dated quiz and counts active questions. When every quiz is past, the card opens past practice.

For the Main quiz in a custom project or a separate quiz, select **Add questions** to link or browse a source folder. Check the files you want and select **Import selected**. The quiz records files it successfully imports, so the next scan can identify new or updated material.

The tabs on **Project overview** switch projects in place. **All** uses the same Quiz, Tracker, and Next deadline cards to summarize your projects together. Select **Open Quiz** or **Open Tracker** from **All** to choose a project. The timeline shows events from every project with their project names. Use **Weeks** for the semester and **List** for dates outside it. When adding an event from **All**, select which project should own it.

To generate questions from selected labs, go to **Study → Start → Generate new questions with AI**. Those counts apply to the selected labs together. Generation checks for repeated questions and may return fewer new ones than requested.

Files are read in your browser. Question generation sends the relevant text to your selected AI provider. On the website, projects and notes sync to your account.

## Install LockInLah

Choose **Install app** from the login page or Profile. On iPhone or iPad, open the site in Safari and choose **Share → Add to Home Screen**. Android and desktop browsers that support installation can add it from the browser menu. The installed app uses the same website and Google account. If a Windows taskbar pin or Android home screen shortcut still shows the previous icon, remove that shortcut or pin and recreate it from the installed app.

Open the app and sign in online once before using it offline. Saved questions and progress are available when returning offline on that device. Progress syncs after reconnecting and checking your registration. Live games, AI, and streaming songs need a connection.

Open **Alerts → Alert Settings** to choose when reminders arrive. The default is one reminder, one hour before an event. Enable **Multiple reminders** to select several times. The same-day option fires at 9 AM local time or at the event if it starts earlier. On iPhone or iPad, add LockInLah to the Home Screen before enabling system notifications.

## Sign in or play as a guest
Use **Sign in with Google** for the main website. Firebase syncs your projects, progress, saved quizzes and Ask chats across your devices. AI key sync is optional. Choose **Play as guest** to open the Games grid. Sign in to save coins or host online games. Guests can join from a **Live game** QR code or online chess link with a nickname. The Claude artifact works without website sign-in.

First-time users open **Register**, choose their Google account, and select **Create account**. They can enter a username or keep their default name. Returning users use **Sign in**. The browser remembers the signed-in account. Use **Profile → Switch account** to choose a different Google account. An admin can remove a site registration under **Admin → Users**, which takes that user back to Register. The same Google account can recover its existing quiz progress after registering again.

Open **Profile → Settings** for **Look** (theme and shortcuts), **Features** (feature toggles and updates), **AI** (providers, keys, and chat history), and **Account** (sync, backup, account deletion).

With **Settings → Features → Auto-update** enabled, LockInLah reloads after five idle seconds when it finds a release. Background tabs can update while the browser lets them run. A closed app checks for the latest version the next time it opens online.

In **Settings → Account → Backup and restore**, download a copy of your projects, trackers and quiz progress. Use **Restore backup** to open a LockInLah backup. Restoring can replace tracker entries and progress. Download a current copy first.

Open **All → All projects timeline → Weekly Classes** to see the current week. In **Display options**, choose whether to show class details or hide PEM, E-learning and days without lessons. Recess appears between scheduled lessons. Tap a weekday to open its full schedule.

In Timetable, use the project tabs or open the searchable **All projects** picker to filter dates by module. **Review project links** groups older dates by destination. Expand a project, choose the dates you want to move, and confirm. To set the project manually, use **Edit → Project** on a date. Use the trash button to remove a date or **Unlink timetable folder** to stop using the linked folder. When a lesson plan date conflicts with its teaching week, the import review shows the original date and a week-based suggestion for you to confirm.

Use **Settings → Look → Circle shortcuts → Add shortcut** to search for a page or tool. Select **Custom link** to add an HTTP or HTTPS website. The same settings section lets you remove shortcuts and restore the defaults.

Open **Revi AI** and select the microphone in its header to speak in the current conversation. Allow microphone access in your browser. Revi shows the spoken question and its reply in the chat and reads the reply aloud when browser audio is available.

New versions show an **Update** button. Enable **Settings → Features → Auto-update** if you want LockInLah to reload after five seconds of inactivity when a new version is ready.

Open **Profile → Settings → Account → Privacy Policy** to read the policy inside LockInLah. You can also share the [public Privacy Policy](https://hub234jq.github.io/LockInLah/privacy.html).

## AI
AI can write questions from your notes, generate new quizzes and help you understand questions through **Ask**.

- The tutor answers briefly by default. Ask for a line-by-line walkthrough when you want more detail. Use **Aa** to save optional instructions. The tutor gives hints until you check your answer.
- Drag the floating chat by its header to move it, or drag any edge or corner to resize it. **Split screen** puts chat beside the question on desktop and below it on phones. Sending and receiving messages preserves your scroll position. Use **Jump to latest** when you want to see newer messages.
- Use the conversation picker to see **All chats**, open a single lab’s history, or switch to a separate conversation you started with **New chat**.
- **Ask AI** is available from the ✦ menu. In a quiz, the tutor and its suggested prompts use the current question. New messages show the date and time. Set automatic deletion under **Profile → Settings → Quiz → Chat history**, or choose **Keep**. Expiration is checked while the app is open.
- **On the website**, go to **Settings → AI** and choose a provider. Follow the link to create an API key, paste it into the app and press **Save key**. To switch to a provider with a saved key, press **Select** next to its name. Use **Test it** to check the key.
- **AI today** on the homepage and in **Settings → AI** shows your selected provider. A circular meter shows estimated free requests left for OpenRouter or available free models for Gemini.
- **Provider options** include Gemini, OpenRouter and Mistral (free), Cerebras (free with a card required at sign-up), and Claude and ChatGPT (pay per use).
- **On claude.ai**, the artifact uses Claude without a separate API key. To refresh the artifact, give Claude the current repository file. GitHub Pages updates separately. [Latest index.html](https://github.com/Hub234JQ/LockInLah/blob/main/index.html)

### Ollama on your computer

See the [Windows local setup guide](https://hub234jq.github.io/LockInLah/docs/local-setup.html) for first-time setup, updates, and troubleshooting.

Install [Ollama](https://ollama.com/download) and download a model, for example with `ollama pull qwen2.5-coder:3b`. Keep Ollama running. In the downloaded project folder, run `python -m http.server 8765 --bind 127.0.0.1`, then open `http://localhost:8765/?nogate`. Go to **Settings → Ollama on this device → Find models**, choose an installed model and select **Use Ollama**. All requests for that provider go to the local Ollama service at `http://localhost:11434`.

Ollama needs no API key and can work offline after downloading a local model. Speed and answer quality depend on your model and hardware. Gemini can be easier to set up and may be stronger than a small local model for harder questions.

## More practice and progress

Open **AML Test 2** from **Study → Projects**.

- **Code-writing questions** appear in regular quizzes under **SAQ (write it)**. Type the solution and press **Check code** to compare it with the lab answer. The app compares the text and highlights line differences. It does not run your code.
- **AI-generated short answers** are graded when you press **Check answer**. The app gives feedback against the model answer and uses a keyword check when it cannot reach your AI provider.
- With the AML project open, start **Quiz Sprint** from **Profile → Leaderboard → Quiz Sprint**. It is a round of ten multiple-choice questions. A correct answer earns 100 points plus 25 points for each consecutive correct answer immediately before it. A wrong answer ends the streak. The game saves your best completed score.
- **Export for AI** (top of the Study page) copies or downloads your progress and the questions you got wrong as a text file. Paste it into any AI (ChatGPT, Claude, Gemini…) and ask it what to revise.
- **Games → Anime quiz → Scene & Opening** lets you play scene questions, opening-song questions, or a mix. Choose 1–20 questions, with at least two for Mix. Scene difficulty changes how much of the screenshot is visible. Ten-question Opening and Normal Scene games count toward their leaderboards. Character rounds, quiz creation and live games have their own tabs.
- **Games → Chess** lets you play against the computer, share one device with a friend, or play online through a friend invite or game link. The setup card includes game options, appearance, and sound. On wide screens it sits beside the board preview. On phones it appears above the board. **End game** takes you back to setup. Click or drag to move, queue a premove while your opponent plays, right-drag to draw an arrow, and use **Move history** to revisit a position. Online move history is available to both players after reopening the game link or refreshing. For games started before this update, history begins with the first move saved by the updated app. The computer uses Stockfish 17.1 Lite when available. Learning gets stronger as you win. [Stockfish source and license](https://github.com/nmrugg/stockfish.js/tree/v17.1.0)
- **Games → Anime quiz → Generate quiz** can build a quiz from a genre preset or a supported public catalog URL.
- **Games → Manga → Activity** has two views. Choose **Updates** to find unread chapters or **History** to see recent reading. Select a history entry to reopen its saved chapter and page. Manga uses a sidebar on desktop and bottom navigation on phones.
- **Manga → More → Import Mihon backup** reads a Mihon `.tachibk` file and adds favorites with the highest read chapter per title. To bring in AniList progress, enable tracking for the titles in Mihon and use **Import list** under **AniList tracking** in LockInLah. The optional access token sends progress for matched titles to AniList. Mihon sends progress to AniList one way. [Mihon backups](https://mihon.app/docs/guides/backups/) · [Mihon tracking](https://mihon.app/docs/guides/tracking/)
- **Manga → Browse → Sources** has one searchable grid for sources. **Manage sources** reveals enable and remove controls and a single URL field for adding a link. Previously saved OPDS 2 feeds remain available.
- **Manga → Browse → Sources → WeebCentral** uses the configured Manga Worker to search titles and open chapters in LockInLah’s native reader. Update the Worker code from **Manga → More → Configure** if the source asks for an update. The manga detail page shows which site supplies the chapters.
- **Smart Watch Folder** in the desktop sidebar or under **Games** on mobile plays linked MP4 and WebM files from this device. Managers link sources under **Admin → Smart Watch Folder**.
- **Profile → Leaderboard** shows the top 20 for Coins, Quiz Sprint, Scene, Opening and Character. Scores appear under your profile name. Use **Hide me** to remove your entries.
- **Profile** shows your Google name and photo by default, progress by project, and your Quiz Sprint best score. Use the pencil by your name to edit it and the camera on your avatar to upload a JPG, PNG or WebP photo.

## Tracker (signed-in accounts only)

**📋 Tracker** in the sidebar keeps a diary of a project: what you did, week by week, and what is left to do. It only appears when you are signed in, and it is saved to your account.

Each project has its own **Study** (notes and quizzes) and its own **Tracker**. Every new project gets a tracker. Study files are optional when you make a project: add them later with **＋ Add files** on the Study page. The Tracker shows the trackers of the project that is open (**📋 Tracker** on the Study page or in the sidebar); switch project with **📁 Projects**. **All trackers** lists them like the Projects page (Open, Edit, Download as .md, Delete). Trackers that are not in a project yet are listed under **Not in a project** with **Move to** the open project; **Edit** can also move a tracker to another project.

To move a tracker and its team trackers, open the tracker’s **⋯** menu, select **Move to project**, and choose the destination.

Select the **?** beside **Tracker** for a copyable Markdown example and a prompt for any AI tool. The guide shows how to write steps and checklists that the on-device import reader understands.

- **What I've done**: counts, an **Ask AI** box, and a timeline of steps grouped by week. Tap a step to see why, what you did, the result, the task and Done/Doing. With an AI connected (**Settings → AI**, the same one the Ask tutor uses), **Ask** answers right in the Tracker, for the whole tracker or one step. **Copy** puts the question on the clipboard for any other AI. If copying is blocked, the text appears in a box to copy by hand.
- **To do**: tick items off, add your own, remove items, and **Reset list** (click twice) to go back to the imported list. **Suggest next steps** asks your AI for new items; tick the ones you want and press **Add selected**.
- **Code**: read the files of the linked GitHub or GitLab repository inside the Tracker and ask AI about them. It opens on your own files (by their `Owner:` line). The code is coloured by type, and headings and functions are highlighted. Select lines to ask about just that part. With LM Studio selected in **Settings → AI**, questions are answered on your laptop. If LM Studio is off and you saved a key for an online AI, that AI answers instead. Data folders, `.env` files and notebook outputs are never shown or sent.
- **📥 Import**: drop or choose one or more Markdown (.md) chat exports from Claude, ChatGPT, Gemini or another AI, or paste text. **Import all** reads every file and saves them straight away, one tracker each. **Review first** shows an editable preview before saving. The app picks out dates, steps (from your messages and the AI's replies, or from `##` headings) and to-do items (`- [ ]`, `TODO:`, `Next steps:`) on your device only. Tick **Smarter read with AI** to send the text to your connected AI instead; if that fails, the simple reader is used.

## Live game

With Google sign-in, choose **Live** at the top of the **Quiz** page to host up to 20 single-answer revision questions. Choose labs on the live game screen. Host anime rounds from **Games → Anime quiz → Live**. Players can open the QR link to join directly. Signed-in players use their display name, and guests enter a nickname. Players can also enter the six-character PIN manually. The host starts each round. Live anime rounds reveal automatically after everyone answers or time runs out. The host can also reveal early. Rooms expire after about four hours.

The full Firestore rules are in [backend/database/firestore.rules](backend/database/firestore.rules). Paste that whole file into Firebase console → Firestore → Rules and publish. Guests need **Anonymous** sign-in turned on under Authentication → Sign-in method. For long-term use, add a cleanup process for expired rooms and their subcollections.

## Import and export notices

A status card shows progress or the result for file imports, exports and backups. When a transfer supports cancellation, the card offers **Cancel**. Imports with a review or confirmation step still open that step before saving.

## Anime Quiz and Smart Watch Folder

**Scene & Opening** gives each question 30 seconds by default. Set **Time per question** to change the duration or turn it off. In **Generate quiz**, type the anime title or pick one of the matching suggestions, then check your answer.

**Smart Watch Folder → Full video** plays the selected files as a playlist. Use **Previous**, **Next** or the playlist selector to move between videos. The next file plays automatically.

In **Compilation**, set the clip length in seconds and the total in minutes. The maximum updates for your selection after checking the available durations. Each excerpt uses a different source, and the last clip can be shorter. **New video** creates another compilation with the same settings.

**Exclude intros and credits** skips the first 15 and last 60 seconds of each source by default. Change either range if a video has a longer opening or credits.

Use **Space** to play or pause and **←** or **→** to skip 10 seconds across clip boundaries. Click or tap the picture to play or pause. The volume slider remembers your last level. The controls sit below the picture so subtitles stay visible.

**Save compilation** records the clip choices immediately. Open **Saved** to rewatch while the source videos are available. **Download video** exports one video with audio on the device. **Clip length** accepts seconds or minutes. You can switch pages inside LockInLah while it works. Keep the browser tab open. Export progress and cancellation are available from other pages. **Back to setup** asks before closing the player, and a running export continues after you confirm. **Smaller file · source resolution** re-encodes at the largest selected source dimensions using a high-quality H.264 setting. It may reduce size while keeping the same resolution, but already-compressed videos can stay the same size or grow. **Full HD · 1080p** exports at 1920 × 1080 with 30 fps. Detail depends on the source. If the faster MP4 encoder is unavailable, choose **Export in real time** to use the browser’s encoder. **Fastest · source resolution** copies compatible video and matches the audio separately when needed. Choose **Fast · 360p** when a smaller file matters more than resolution.

### Watch a computer folder on your phone

On the laptop, select the folders or files in **Smart Watch Folder → Watch**, then choose **Watch on your phone → Start Live Watch**. On your phone, sign in to the same account and choose **Watch on your phone → Connect to laptop**. If several laptops are available, the last one used appears first. You can leave playback and reconnect while the laptop stays awake and its sharing tab stays open. A QR code and manual room code are also available.

One room opens **Full videos** and **Compilation**. Use **Browse videos** to open folders or search by name. Double-tap the sides of the player to jump 10 seconds.

The playback toolbar hides after three seconds of inactivity. Tap the picture once to show or hide it. Double-tap the left or right side to seek without opening the toolbar. Tick marks divide the compilation timeline, and a taller mark shows the next clip. In Live Watch, **New compilation** and **Save compilation** work inside the player, including in fullscreen. A phone save sends the clip list straight to **Saved** on the connected laptop. Older phone saves copy when you reconnect to a laptop sharing those source files. The transfer uses the private Live Watch connection. On the laptop, drag the minimized Live Watch pill to move it or use **Move to menu** to reopen it from the floating ✦ menu.

Use **Mark current moment** below a full video on the laptop, then enable **Prefer marked moments** when creating a compilation. The clip picker uses marks within the selected trim limits first and fills any remaining slots with other clips. Marks stay in the laptop’s browser.

Live Watch pauses when the phone screen locks or you switch apps. Return or reopen LockInLah on the same phone within five minutes to continue. If playback stalls, Live Watch tries the current video and can reconnect to the same laptop to restore your place. Keep the laptop awake with its sharing tab open. If a file will not decode on the phone, try an MP4 with H.264 video and AAC audio.

To watch files from a Samsung T9 or another external SSD, connect and unlock the drive on the laptop. In desktop Chrome or Edge, open **Smart Watch Folder → Settings → Link folder** and select a video folder on the drive. Return to **Watch** and use **Folders and videos** and its **Subfolders** section to choose what to play or share. If the drive was unplugged, reconnect and unlock it. LockInLah retries the saved folder link. Use **Sync** if the browser asks for access again.

In **Compilation**, set the total and clip lengths under **New compilation**. **Save compilation** keeps the exact order and cuts in your phone's browser so you can replay them from a room that shares the source videos. Use **Save video** in the laptop player to export a standalone file.

Use **Minimize** on the laptop to keep working. Keep the host tab open and the laptop awake. Live Watch sends selected MP4 or WebM files directly between the browsers, with up to 1,000 source videos per room. Firebase carries connection details. Video bytes stay out of cloud storage.

## Video downloads

Open **Smart Watch Folder → Downloads** from the sidebar or the Anime hub. Paste a direct video URL or a page that exposes an accessible video file and select **Find video**. Choose an available **Download quality** and select **Download video**. LockInLah shows the title, dimensions, runtime and file size when available. **Source quality** means the file’s resolution is unknown. Downloads use the source files as provided. For large external files, open LockInLah in its own Chrome or Edge tab to use the browser’s **Save As** dialog.

The Downloads tab can read sources that allow browser access from LockInLah. With a hosted downloader connected, LockInLah switches to it promptly when a browser lookup fails or is slow. It shows the download options as soon as it finds them and checks missing resolution details in the background. If the quality still shows **Source quality**, the resolution could not be determined. After selecting **Download video**, the options close and the browser handles the download.

The **Video download guide** shows where to copy an episode URL and links to a five-second Full HD test clip. Select **Use test URL** to fill the download field with that clip.

To keep a video website handy, paste one of its video page URLs and select **Save site**. In **Saved video sites**, choose the site and select **Search videos**. The hosted downloader can search allowed sites when the browser cannot read their results. Selecting a result checks its download link. If search is unavailable, use the external search links or enter the site’s search URL under **Search settings**, with `{query}` in place of the search term. Saved sites stay in the current browser.

### Private hosted downloader

The [hosted downloader](tools/hosted-video) handles supported video pages whose sources restrict browser access. It uses yt-dlp to find downloadable HTTPS files and supports direct downloads up to 1 GiB. When a source offers a higher-resolution H.264 MP4 video track and a compatible AAC audio track separately, the service can join them without re-encoding. The two tracks can be up to 400 MiB in total. If the source only offers a lower resolution, that is the quality available for download.

#### Set up on Render

1. Open the deploy link and sign in to your Render workspace. The Blueprint configures a Free Docker web service in Singapore using the `main` branch and `tools/hosted-video` as the root directory. [Deploy to Render](https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2FHub234JQ%2FLockInLah)
2. Enter the exact source and media hostnames in `LOCKINLAH_VIDEO_HOSTS`. Render generates `LOCKINLAH_VIDEO_TOKEN`, and the Blueprint sets `LOCKINLAH_VIDEO_ORIGIN` to `https://hub234jq.github.io`.
3. Wait for the service to show **Live**. Open the service’s HTTPS address with `/health` appended and check for `{"ready": true}`.
4. Copy the service’s base HTTPS address. In Render’s **Environment** tab, copy the generated `LOCKINLAH_VIDEO_TOKEN`. In LockInLah, open **Smart Watch Folder → Downloads → Hosted downloader**, enter both values and select **Save connection**.
5. Paste a watch-page URL from an allowed source, select **Find video**, and download an available quality. This checks the full path through the hosted service.

#### Admin links

- Manage the hosted downloader by signing into the Render Dashboard and selecting **lockinlah-hosted-video**. Open **Environment** for the host allowlist and access key, or **Events** to check the latest deploy. [Render Dashboard](https://dashboard.render.com/)
- Manage LockInLah by signing in with an admin account and opening **Profile → Settings → Admin**. [LockInLah](https://hub234jq.github.io/LockInLah/)

For another host, use the Docker setup below.

1. Build from `tools/hosted-video/Dockerfile` with `tools/hosted-video` as the build directory. Run the container on an HTTPS host that sends requests to port `8000`, or the port assigned in `PORT`. The health check is `GET /health`.
2. Set `LOCKINLAH_VIDEO_TOKEN` to a private access key generated with `python -c "import secrets; print(secrets.token_hex(32))"`. Set `LOCKINLAH_VIDEO_HOSTS` to a space-separated list of exact HTTPS source and media hostnames, such as `video.example.com media.example.com`. Use `LOCKINLAH_VIDEO_ORIGIN` to set the app origin if it differs from `https://hub234jq.github.io`.
3. In **Smart Watch Folder → Downloads → Hosted downloader**, enter the HTTPS service address and access key, then select **Save connection**. Both values stay in this browser. LockInLah checks links in the browser first and sends links it couldn’t read to the configured service. Use the same **Find video** and **Download video** controls for both.

On a Python host, install `tools/hosted-video/requirements.txt` and put FFmpeg on the host’s PATH to enable joining video and audio tracks. Run `python tools/hosted-video/server.py --bind 0.0.0.0` behind the host’s HTTPS proxy. The service issues single-use download links that expire after ten minutes.

### Local helper

The standalone helper handles supported watch pages, YouTube links and streams that need extraction. It saves files to `Downloads/LockInLah` by default.

1. On Windows, install Python 3.10 or later. Save [start-video-downloader.cmd](tools/start-video-downloader.cmd) and [video-downloader.py](tools/video-downloader.py) in the same folder, then run the launcher. It installs yt-dlp in an isolated environment on first run.
2. In the browser tab opened by the launcher, paste an individual episode or video URL and select **Find video**. Choose an available resolution and select **Download video**. A file with unknown resolution is listed as **Source quality**.

On macOS or Linux, install `yt-dlp[default]` in a Python virtual environment and run `python tools/video-downloader.py --open` with that environment active. For YouTube, install a supported JavaScript runtime such as Deno or Node.js. Add FFmpeg and ffprobe to your PATH to combine separate audio and video streams and show the saved file’s actual resolution, duration and audio status.

Use links you have permission to download. A playlist link checks and downloads its first item. Use the individual video URL to choose a different one.

### Chrome Video Finder

Use this when **Find video** can’t read a watch page. In Chrome, open `chrome://extensions`, turn on **Developer mode**, select **Load unpacked** and pick the [chrome-video-finder folder](tools/chrome-video-finder) from your extracted helper package or a local copy of this repository.

1. Start the local downloader helper, then open the video page in Chrome and press **Play**.
2. Click **LockInLah Video Finder** in Chrome’s Extensions menu. Choose a media link to send to the helper, then use **Find video** to check the available resolutions.

The extension scans the selected tab after you click it. It looks for direct HTTP(S) video links and HLS or DASH manifests. Embedded players may keep their stream links out of reach or require credentials. The helper checks each detected link independently.

## Development handoff

Codex and Claude record each completed change and its verification in the shared [development handoff](docs/HANDOFF.md).

After editing `privacy.html`, run `node tools/sync-privacy-policy.cjs` to copy the policy text into the app.
## Anime Watch private catalog

The existing hosted downloader can serve a private catalog alongside its download features. In Render, open the service's **Environment** settings and add a secret file named `anime-streams.json`. Set `LOCKINLAH_ANIME_CATALOG_FILE` to `/etc/secrets/anime-streams.json`, then redeploy the service. For a small catalog, you can instead put the JSON in the `LOCKINLAH_ANIME_CATALOG` environment variable.

List each series and its playable episode URLs. Use the numeric AniList ID for each series. An optional `cover` URL displays a cover. Each episode needs its number and a browser-playable HTTPS URL. The optional `title` labels the episode, and `audio` accepts `sub` or `dub`. For HLS endpoints with a path that lacks the `.m3u8` extension, set `"hls": true`.

```json
[
  {
    "anilistId": 123456,
    "title": "Example series",
    "episodes": [
      {"number": 1, "title": "Episode 1", "url": "https://media.example.com/episode-01.mp4"}
    ]
  }
]
```

Open **Anime Watch → Settings** and select **Use hosted downloader** if you already saved that connection in Smart Watch Folder. Alternatively, enter your hosted downloader URL followed by `/anime` and its access key, then select **Save**. **Test** reports the number of series. Open **Private catalog** to search your titles and pick an episode. The browser streams the episode from the configured media host, which must support playback. An HLS host must allow browser access from LockInLah. The catalog supports up to 250 series.
