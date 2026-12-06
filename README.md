# Revision Quiz

A one-page quiz for polytechnic students revising. New users start with an empty page and make quizzes from their own notes. The built-in **AML Test 2** quiz (labs P1 to P7, RL tutorial, lecture concepts) shows only for accounts that already used it, and on the claude.ai version.

Live site: https://hub234jq.github.io/Revision-Quiz/

## Use it
- Pick labs, then **Continue** (keeps your right/wrong) or **Start fresh** (clears it for those labs). Quizzes are shuffled.
- Tap any numbered square to review your answer.
- Progress is saved in your browser (localStorage), per browser and device.

## Projects (your own modules)
Open **Project**:
- **+ New project**: name it, upload PDFs, HTML, .ipynb, .txt or .md files (or paste notes). Each file becomes one topic.
  - With a Gemini key saved (see below), the questions are written for you.
  - Without one, the site gives you a prompt to paste into Claude, ChatGPT or Gemini; paste the reply back.
- **Download**: saves a project as a `.json` file you can send to friends.
- **Import file**: loads a project file someone sent you.
- **Shared projects**: ready-made projects anyone can add. See [projects/README.md](projects/README.md) to publish one.

Files are read inside the browser and never uploaded to this site. Projects are saved in your own browser only.

## Sign in (required on the website)
The website asks every user to **Sign in with Google** first. Each Google account has its own private projects, notes, progress, quiz position, Ask chats and Gemini key, synced across that person's devices through Firebase (Firestore, Singapore). Other users cannot see them; the Firebase project owner can. Signing out clears that person's data from the device (it stays in their account). The claude.ai artifact version does not need sign-in.

## Move to another device (phone, another laptop)
In **Settings**, press **Download backup** (tick the box to include your Gemini key). Send the file to the other device, open the site there, then **Settings → Restore backup**. It adds your projects and copies your progress and key. Only send a backup with your key to yourself.

## AI
- **Google Gemini (free key):** in **Settings**, paste a key from https://aistudio.google.com/apikey. Turns on question writing, Generate new quiz and Ask. The key is stored only in that browser.
- **On claude.ai** (artifact version) the same features use Claude instead.
