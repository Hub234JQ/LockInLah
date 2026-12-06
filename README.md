# Revision Quiz

A one-page quiz for polytechnic students revising. Open the built-in **AML Test 2** practice or make quizzes from your own notes.

Live site: https://hub234jq.github.io/Revision-Quiz/

## Use it
- Pick labs, then **Continue** (keeps your right/wrong) or **Start fresh** (clears it for those labs). Quizzes are shuffled.
- Tap any numbered square to review your answer.
- Progress is saved in your browser (localStorage), per browser and device.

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

You can also open `index.html` directly for local practice without a Google account. Use the live site when you want to sync across devices.

## AI
AI can write questions from your notes, generate new quizzes and help you understand questions through **Ask**.

- **On the website**, go to **Settings → AI** and choose a provider. Follow the link to create an API key, paste it into the app and press **Save key**. To switch to a provider with a saved key, press **Select** next to its name. Use **Test it** to check the key.
- **Provider options** include Gemini, OpenRouter and Mistral (free), Cerebras (free with a card required at sign-up), and Claude and ChatGPT (pay per use).
- **On claude.ai**, the artifact uses Claude without a separate API key.
- The **GPT ↗** icon on a quiz question opens a prompt for that question in a new ChatGPT tab without an API key.

## Future plans

- **Code quiz questions** — Type the exact code a question asks for and get feedback on whether it matches the expected answer.
- **Game mode** — Add a game mode for revision practice.
- **User profiles** — Add a profile page for each user.
