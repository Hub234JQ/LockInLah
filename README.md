# Revision Quiz

A one-page quiz for polytechnic students revising. Open the built-in **AML Test 2** practice or make quizzes from your own notes.

Live site: https://hub234jq.github.io/Revision-Quiz/

## Use it
- Pick labs, then **Continue** (keeps your right/wrong) or **Start fresh** (clears it for those labs). Quizzes are shuffled.
- Tap any numbered square to review your answer.
- Progress is saved in your browser (localStorage), per browser and device.

## Study tools

- **Study** opens the dashboard. Use **Continue** to resume a saved quiz.
- The **✦ menu bubble** (bottom right, drag to move) opens **Ask AI**, **Calculator**, **Timer** (study countdown shown on the bubble) and **Music** from anywhere.
- **Music** lets you add audio files, reorder the queue, and see the current and next track. Connect Spotify to show and control what plays in Spotify on any device. The optional Windows music helper shows and controls songs playing in other apps and browser tabs on the laptop (for example YouTube Music).
- **Calc** sits beside the floating **AI** button on a question and opens in a popup. It handles arithmetic, parentheses, powers and percentages. Close it with **×** or Escape to continue on the same question.
- **Settings → Theme** lets you choose Light, Dark, or System separately from the color palette. Palettes include White, Grey, Purple, Rose, Forest, Orange and more.
- **Settings → Quiz timer** lets you pick the number of seconds per question in new quizzes. Use `0` to turn it off. When time runs out, a selected choice is checked and an unanswered question is marked wrong.

### Detect music playing on Windows

1. On the Windows laptop playing your music, download [RevisionQuiz-Music.exe](https://hub234jq.github.io/Revision-Quiz/tools/RevisionQuiz-Music.exe) and open it once. If Windows says it protected your PC, click **More info**, then **Run anyway** (the file is not code-signed). It installs itself to `%LOCALAPPDATA%\RevisionQuiz` and asks whether to start with Windows.
2. It runs hidden as a ♪ icon near the clock (right-click it to turn **Start with Windows** on or off, or **Quit**).
3. In Revision Quiz, tap the ✦ menu bubble, choose **Music**, then **Connect song**. If your browser asks to look for devices on your network, click **Allow**.

To update it, right-click the ♪ icon, choose **Quit**, then open the new file.

SHA-256 of the current `RevisionQuiz-Music.exe`: `6c8f7b6632339a0d63e1d3bce1c2000bd3f989a01fb833ca18939ff26c2cbe79`. It is built with PyInstaller from `tools/windows-now-playing.py`; if you prefer, run that script with `tools/start-windows-now-playing.cmd` instead (needs Python 3.11 or newer).

**Security:** the helper only listens on `127.0.0.1` (this laptop), only answers requests from the Revision Quiz site (checked by `Origin` and `Host`, which also blocks DNS rebinding), takes the port exclusively so no other program can share it, and only allows play/pause, next, previous and seeking. It shares the current song's title, artist, app and position and nothing else. Windows generally does not give it the next track in another app's queue.

## Test 2 practice

Choose **Start Test 2 practice** in the built-in AML quiz. If the dashboard is showing a lab, open the **Start** popup. Each set has 20 multiple-choice questions followed by 6 short answers. Read code, predict or interpret output, and explain concepts in words. Check the model answers and key points after each short answer. Your Test 2 run is saved separately from your regular quiz.

The dashboard shows the active lab when you select one or continue a quiz. Choose **Start** below the quiz filters. Enter counts for single-answer MCQs, multi-select and short answers, or leave them blank to use the Study filters. **Start fresh** shuffles and asks before clearing saved answers. **In lab order** keeps saved progress.

For timed practice, give yourself 90 minutes and use the practicals under **POLITEMall → Material** as your reference.

## Projects (your own modules)
Open **Project**:
- **+ New project**: name it, upload PDFs, HTML, .ipynb, .txt or .md files (or paste notes). Each file becomes one topic.
  - With AI set up (see below), the app writes the questions for you.
  - You can also copy a prompt into Claude, ChatGPT or Gemini and paste the reply back.
- **Download**: saves a project as a `.json` file you can send to friends.
- **Import file**: loads a project file someone sent you.
- **Shared projects**: ready-made projects anyone can add. See [projects/README.md](projects/README.md) to publish one.
- **Web quiz**: enter a topic and choose how many single-answer MCQs, multi-select questions and short answers to make. The generator uses Wikipedia articles and can add freely available reference images with a credit link above the answer choices. An image may be unavailable for a topic.

Set the same question-type counts when adding files. The counts apply per file or pasted topic. **More quiz options → Generate questions** instead applies the counts to the selected labs together.

Files are read inside the browser and never uploaded to this site. Projects are saved in your own browser only.

## Sign in (required on the website)
The website asks every user to **Sign in with Google** first. Each Google account has its own private projects, notes, progress, quiz position, Ask chats and saved AI keys, synced across that person's devices through Firebase (Firestore, Singapore). Other users cannot see them; the Firebase project owner can. Signing out clears that person's data from the device (it stays in their account). The claude.ai artifact version does not need sign-in. Friends who scan a **Live game** QR code can join that game with just a nickname, no Google account needed.

**Settings** has four tabs: **Look** (theme), **Quiz** (timer, chat history), **AI** (pick your AI and key) and **Account** (sign-in, sync, backup, delete account).

## AI
AI can write questions from your notes, generate new quizzes and help you understand questions through **Ask**.

- The tutor answers briefly by default. Ask for a line-by-line walkthrough when you want more detail. Use **Aa** to save optional instructions. The tutor gives hints until you check your answer.
- Drag the floating chat by its header to move it. Drag any edge or corner to resize it. On a wide screen, use **Split screen** in the chat header to put the question and tutor side by side. Chat preserves your scroll position as replies arrive. **Jump to latest** appears when there are messages below your current view.
- Use the conversation picker to see **All chats**, open a single lab’s history, or switch to a separate conversation you started with **New chat**.
- The chat bubble is available throughout the app and shows earlier messages in one timeline. Inside a quiz the tutor and its suggested prompts use the current question. New messages show the date and time and remain linked to their original question or project for deletion. To automatically delete dated messages, choose 1, 7 or 30 days under **Settings → Chat history**. Expiration is checked while the app is open.
- **On the website**, go to **Settings → AI** and choose a provider. Follow the link to create an API key, paste it into the app and press **Save key**. To switch to a provider with a saved key, press **Select** next to its name. Use **Test it** to check the key.
- **Provider options** include Gemini, OpenRouter and Mistral (free), Cerebras (free with a card required at sign-up), and Claude and ChatGPT (pay per use).
- **On claude.ai**, the artifact uses Claude without a separate API key.

### Ollama on your computer

Install [Ollama](https://ollama.com/download) and download a model, for example with `ollama pull qwen2.5-coder:3b`. Keep Ollama running. In the downloaded project folder, run `python -m http.server 8765 --bind 127.0.0.1`, then open `http://localhost:8765/?nogate`. Go to **Settings → Ollama on this device → Find models**, choose an installed model and select **Use Ollama**. All requests for that provider go to the local Ollama service at `http://localhost:11434`.

Ollama needs no API key and can work offline after downloading a local model. Speed and answer quality depend on your model and hardware. Gemini can be easier to set up and may be stronger than a small local model for harder questions.

## More practice and progress

Open **AML Test 2** from the **Project** menu. Look under **Type** for Code practice and Quiz Sprint.

- **Code practice** gives you six lab exercises. Type the solution and press **Check code** to compare it with the lab answer. The app checks the text without running it. Indentation and spacing within a line count. Blank lines at the start and end and trailing spaces are ignored.
- **Quiz Sprint** is a round of ten multiple-choice questions. A correct answer earns 100 points plus 25 points for each consecutive correct answer immediately before it. A wrong answer ends the streak. The game saves your best completed score.
- **Export for AI** (top of the Study page) copies or downloads your progress and the questions you got wrong as a text file. Paste it into any AI (ChatGPT, Claude, Gemini…) and ask it what to revise.
- **Anime games** (Study → Play and create): Guess the anime from a zoomed-in screenshot, Guess the character from a zoomed-in part of their picture, or make a quiz on any topic.
- **Profile → Leaderboard** has a tab for each game (Quiz Sprint, Guess the anime) and shows the top 20 shared scores. Sign in with Google and choose a nickname to share your best score. You can remove your entry at any time. The board is for casual practice because scores are calculated in the browser.
- **Profile** shows your Google name and photo by default, your latest results by project, and your Quiz Sprint best score. Use **Edit profile** to choose a display name and upload a JPG, PNG or WebP photo. Profile changes sync privately with your account. The leaderboard uses the nickname you share there.

## Live game

With Google sign-in, use **Study → Live game** to host up to 20 single-answer questions from the current quiz settings. Players scan the QR code (or enter the six-character code) and type a nickname. They do not need a Google account. The host starts each round and reveals the answers after players lock in a choice. Each correct answer earns one point. Rooms expire after about four hours.

The full Firestore rules are in [firestore/firestore.rules](firestore/firestore.rules). Paste that whole file into Firebase console → Firestore → Rules and publish. Guests need **Anonymous** sign-in turned on under Authentication → Sign-in method. For long-term use, add a cleanup process for expired rooms and their subcollections.
