# Revision Quiz

A one-page quiz for polytechnic students revising. Open the built-in **AML Test 2** practice or make quizzes from your own notes.

Live site: https://hub234jq.github.io/Revision-Quiz/

## Use it
- Pick labs, then **Continue** (keeps your right/wrong) or **Start fresh** (clears it for those labs). Quizzes are shuffled.
- Tap any numbered square to review your answer.
- Progress is saved in your browser (localStorage), per browser and device.

## Study tools

- **Study** opens the dashboard. Use **Continue** to resume a saved quiz.
- **Music** lets you add audio files or paste a YouTube video link, reorder the queue, and see the current and next track. Local audio keeps playing during a quiz and files stay in this browser. YouTube videos play inside the Music screen and pause when you leave it. Some videos cannot be embedded and can be opened on YouTube instead. Playback in a separate tab does not appear in Revision Quiz.
- **Calculator** opens from any study screen. It handles arithmetic, parentheses, powers and percentages. Use **Back to study** to return to the question you were on.
- **Settings → Theme** includes System, White, Grey, Brown, Purple, Orange, Teal and Midnight.

## Test 2 practice

Choose **Start Test 2 practice** in the built-in AML quiz. Each set has 20 multiple-choice questions followed by 6 short answers. Read code, predict or interpret output, and explain concepts in words. Check the model answers and key points after each short answer. Your Test 2 run is saved separately from your regular quiz.

For timed practice, give yourself 90 minutes and use the practicals under **POLITEMall → Material** as your reference.

## Projects (your own modules)
Open **Project**:
- **+ New project**: name it, upload PDFs, HTML, .ipynb, .txt or .md files (or paste notes). Each file becomes one topic.
  - With AI set up (see below), the app writes the questions for you.
  - You can also copy a prompt into Claude, ChatGPT or Gemini and paste the reply back.
- **Download**: saves a project as a `.json` file you can send to friends.
- **Import file**: loads a project file someone sent you.
- **Shared projects**: ready-made projects anyone can add. See [projects/README.md](projects/README.md) to publish one.

Files are read inside the browser and never uploaded to this site. Projects are saved in your own browser only.

## Sign in (required on the website)
The website asks every user to **Sign in with Google** first. Each Google account has its own private projects, notes, progress, quiz position, Ask chats and saved AI keys, synced across that person's devices through Firebase (Firestore, Singapore). Other users cannot see them; the Firebase project owner can. Signing out clears that person's data from the device (it stays in their account). The claude.ai artifact version does not need sign-in.

## AI
AI can write questions from your notes, generate new quizzes and help you understand questions through **Ask**.

- The tutor answers briefly by default. Ask for a line-by-line walkthrough when you want more detail. Use **Aa** to save optional instructions. The tutor gives hints until you check your answer.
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
- **Profile → Leaderboard** shows the top 20 shared Sprint scores. Sign in with Google and choose a nickname to share your best score. You can remove your entry at any time. The board is for casual practice because scores are calculated in the browser.
- **Profile** shows your Google name and photo by default, your latest results by project, and your Quiz Sprint best score. Use **Edit profile** to choose a display name and upload a JPG, PNG or WebP photo. Profile changes sync privately with your account. The leaderboard uses the nickname you share there.

Before releasing the leaderboard, merge [the leaderboard rules](firestore/leaderboard.rules) into the existing Firestore rules inside `match /databases/{database}/documents`. The fragment adds access for the new collection and should be deployed alongside the existing rules for private quiz data.
