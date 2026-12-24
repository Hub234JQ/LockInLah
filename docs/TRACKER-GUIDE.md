# Tracker guide

How the Tracker page works. The app's chat AI reads this file to answer "how do I…" questions, so keep it short and accurate.

## What it is

- A tracker is a list of **steps** (what was done, with date, files, commits and code) and a **to-do list**.
- Only signed-in accounts can use it. Trackers sync to your account.
- Each Study project has a **main tracker** (named after the project). People's trackers sit **under** it, one per team member.

## Pages

- **What I've done**: the steps, grouped by week. Open a step to see why, what was done, files, commits and code.
- **To do**: the to-do list, by section.
- **Project map**: every file named in the steps, as a chart or a list. Colours show who created a file and who changed it. Click a file to see each step that touched it.
- **Code**: the real code of the linked repository, read only, with colours for names, text, numbers and comments. Wide diagrams scroll sideways. Pick a file, then press a question button or type your own. Drag over lines (or tap two line numbers) to ask about just that part. While a file is open, the chat sees that code. Needs the repository link; a private repo also needs the token on this device. Data folders, `.env` files and notebook outputs are never shown.
- **⇄ Switch tracker**: list of trackers. People are shown as cards under their main tracker. **Hide people** folds them.
- **＋ Add**: make a new tracker or import Markdown notes and exported chats. Files are read on this device by default. Optional AI reading can run for up to 30 seconds per import. Use **Finish on this device** to continue immediately with the local reader.
- **⋯** on a tracker: Edit, Download (.md), Delete.

## Assignment checklists

In **To do**, open **Checklist settings** to set an assignment deadline, section targets, and relative effort weights. Sections with zero weight still count toward the number of finished tasks. Use **Add instructions** when adding a task to give it expandable steps.

To bring a standalone checklist into a project, open that project’s Tracker and select **＋ Add → Import HTML checklist**. Choose the supported standalone HTML file, then confirm. Reimport a newer copy of the same checklist to refresh its tasks and default ticks. Ticks you changed inside LockInLah and tasks you added there are kept. The importer reads the file’s embedded checklist data and defaults.

## Prepare Markdown for import

Select the **?** beside the Tracker title to open **Prepare Markdown for Tracker**. You can copy an example or a prompt for any AI tool.

1. Start with a single `# Project name` heading. Use a specific `## Step title` for each piece of work, with short bullets and a `Result:` if you know the outcome.
2. Add `Date: YYYY-MM-DD` and `Status: Done`, `Doing` or `In review` when known. `Who:`, `Files:` and `Commit:` are optional. Keep titles and dates consistent when importing updates to the same work.
3. Under `## To do`, use `- [ ]` for pending items and `- [x]` for completed checklist items. Treat lab instructions as plans until you have done the work.
4. Save plain text as `.md` or use **Or paste text**. Choose a destination under **Save to**, then use **Review first** before saving. The default on-device reader understands this format.

## Ask AI

- **💬 Ask AI** (next to the tabs) opens the chat bubble with a thread for the open tracker.
- The buttons under a step ask about that step.
- The AI sees a short summary: recent steps, open to-dos and, on a main tracker, each person's latest work. Without an AI connected, the button copies the question to paste into any AI.

## Link GitHub or GitLab

Brings commits and open pull or merge requests in as steps.

1. Open the tracker, then **⋯ → Edit → 🔗 Link GitHub or GitLab**.
2. **Repository link**: paste the repo address, e.g. `https://gitlab.com/group/project`. People's trackers use the main tracker's link when theirs is empty, so set it once on the main tracker.
3. **Whose work**: the person's username or the name on their commits. Put several with commas, e.g. `Hub234JQ, Kok Jun Qi`. Merge requests need the username (no spaces).
4. **Access token**: only for a **private** repo. A public repo needs none.
   - GitLab: avatar → Preferences → Access tokens → Add new token. Tick only **read_api**, set an expiry, create, copy.
   - GitHub: Settings → Developer settings → Fine-grained tokens. Pick only that repository, give **Contents** and **Pull requests** read-only.
   - Paste it in **Access token** and Save. It stays on that device only and is sent only to GitHub or GitLab. Add it again on another device.
5. Press **🔄 Get new work** on the tracker. On a main tracker it fills each linked person's own tracker. With nobody linked, everyone's work goes into the main tracker, tagged with who did it.

### When it goes wrong

- **"Can't see this repository"**: the repo is private (add a token) or the link is wrong.
- **"Limiting requests"**: without a token you get about 60 requests an hour. Wait, or add a token.
- **Nothing new**: everything up to now is already in. Old commits come in 20 at a time; press again for more.
