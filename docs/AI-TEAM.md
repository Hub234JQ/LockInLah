# LockInLah AI team

Several AIs work on this repo at the same time: Claude Code, ChatGPT/Codex, Antigravity, Gemini CLI, Kiro, and others. They all push to `main`. This page is the one rulebook for all of them. Each tool's own instruction file (`CLAUDE.md`, `GEMINI.md` for Gemini CLI and Antigravity, `.kiro/steering/`, `.cursor/rules/` and the rest) only points here.

The goal: nobody overwrites, reverts or breaks what another AI built.

## Every task, in this order

1. **Start.** Run `node tools/team.mjs start`. It installs the push guard if this laptop doesn't have it yet. It shows how far behind `origin/main` you are, which AI is working on what, and the version your push must use.
2. **Use your own desk.** Run `node tools/team.mjs desk "<task>" --by <your AI name>`. It makes a folder of its own (a git worktree of the newest `origin/main`, under `../.worktrees/`) just for this task. Two AIs can then work on two tasks at the same time without touching each other's files. If you must work in the main folder, first run `git fetch origin && git merge origin/main`. Never start from an old copy.
3. **Claim your area.** Run `node tools/team.mjs claim "<what you will change>" --by <your AI name> --files <files or folders/>`.
   - If another AI holds that area, pick other work or ask the owner. Don't edit their claimed files.
   - A claim ends after 4 hours (`--hours` up to 12). It lives in `.git/lil-team/claims` on this laptop, so every worktree sees it straight away and nothing is committed.
4. **Edit only what the task needs.** Never delete or rewrite another AI's feature unless the owner asked for exactly that. If something of theirs looks wrong, leave it and tell the owner.
5. **Before pushing:**
   - Run `node tools/site.mjs sync`.
   - Raise `APP_SHELL_VERSION` in `frontend/pages/shared/update-notice.js` and `app-shell-vNNN` in `sw.js` to **exactly origin/main + 1**.
   - Run `node tools/team.mjs check`.
   - Then `git fetch origin && git merge origin/main` one more time and push. Push once per request, not once per fix.
6. **After the push,** run `node tools/team.mjs done "<area>" --by <your AI name>`.
7. **Is it live?** Run `node tools/team.mjs live`. It compares GitHub `main` with the live site in about a second. Never wait on GitHub build jobs to answer this.
8. **Show the owner what changed.** Keep the text to a few short lines. Add a screenshot of each changed screen (laptop, and phone width if it looks different), or a short video or GIF when something moves. Pictures over long text. Save them outside the repo (never commit them).

## The team page (for the owner)

Run `node tools/team-site.mjs`, or double-click `tools/ai-team.cmd` (or `.git/lil-team/AI Team.cmd`, which works even in an old checkout). It opens http://127.0.0.1:4317 in its own app window, on this laptop only. It runs with no console window and uses about 60 MB. Clicking it again just reopens the window. It stops by itself 30 minutes after you close the window, or straight away with **Stop**. On the page you can:

- **Give a task:** type it, pick the AI and optionally the files. The page makes the AI's own folder and claim, then gives a prompt to paste into that AI.
- **Working now:** see every claim and how long it has left. End a claim early.
- **AI folders:** see each folder's state (behind GitHub, unsaved, not pushed). Open it, run the push checks, or remove it once its work is on GitHub.
- **Recent pushes:** the latest pushes, grouped by AI. Name an unknown commit author once, and the page remembers.

The `commit-msg` hook adds an `AI: <name>` line to each commit when it can tell which tool made it, so the page can group pushes. If your tool isn't detected, set `LIL_AGENT=<name>` in its terminal, or add the `AI:` line yourself.

## What the push guard checks (automatic)

`node tools/team.mjs install` puts a `pre-push` hook (and the `commit-msg` hook above) in `.git/hooks`. It covers every worktree and every AI on this laptop. A push to `main` is stopped when:

- you are behind `origin/main` (someone pushed first: merge, raise the version again, push)
- the version is not exactly origin + 1 when site files changed (`index.html`, `sw.js`, `frontend/`, `assets/`, `icons/`, `projects/`, `manifest.webmanifest`, `privacy.html`), or `update-notice.js` and `sw.js` disagree
- `index.html` and `frontend/` are out of step (`node tools/site.mjs check`)
- a file has merge conflict markers, or `index.html` is committed with CRLF line ends
- `tests/check-index-html.mjs` or any test in `tests/` fails, unless the test was already failing on `origin/main`
- it removes more than 25 lines that other pushes added in the last 4 days. This is the "bad merge undid someone's work" case. If the owner asked for the removal, add a line `Removes: <what and why>` to your commit message.
- it touches files another AI has claimed
- it adds a private file (see below) or something that looks like an API key

**Never** use `git push --no-verify`, force push, or edit the hook to get past it. Fix the cause. If a check is wrong, tell the owner.

## Owner rules that have a guard test

Each rule below has a test in `tests/`. If your change makes one fail, you undid the owner's decision: put it back. When the owner gives a new lasting rule, add a test for it (copy `tests/owner-rules.test.cjs`) and a line here.

| Rule | Test |
|---|---|
| The Serper key box stays inside Settings > Connections > Connected services | `serper-key-place.test.cjs` |
| No text cursor on text that can't be edited (global `caret-color` rule) | `owner-rules.test.cjs` |
| Private notes are never committed | `owner-rules.test.cjs` |
| `index.html` is committed with LF line ends, the page appears once, and the versions match | `owner-rules.test.cjs`, `check-index-html.mjs` |
| `APP_SHELL_VERSION` and `sw.js` versions match | `owner-rules.test.cjs` |
| Every AI tool's instruction file points to this page | `ai-team.test.cjs` |

## Always

- Never commit API keys, emails or personal data. AI keys are typed in by users and stay in their browser.
- Never commit these private files: `AGENTS.md`, `TRACKER-NOTES.md`, `docs/handover/`, `.claude/launch.json`, `local-stores.patch`.
- Free tools and services only.
- Commit `index.html` with LF only.
- When you share a folder with other sessions: never stash, reset or switch branches there, and commit only the files you changed.
- Edit the small files in `frontend/`, then run `node tools/site.mjs sync`. Don't create `src/`, `js/`, `css/` or `workers/` again.
- Pages listed in `frontend/lazy.txt` load their code when first opened. Edit their files in `frontend/pages/` as usual and run sync; never edit `frontend/parts/`. See `frontend/README.md`.
- After a change users can see, add a plain line to `CHANGES` in `frontend/pages/help/help.js`.
- Write for the owner in short, plain words. They often read on a phone.
- If this laptop has `AGENTS.md` (private, not on GitHub), read it too. It holds more owner notes.

## Adding a new AI tool to the team

1. Find the file that tool reads by itself. Examples: `.windsurf/rules/*.md`, `.clinerules`, `.github/copilot-instructions.md`.
2. Copy one of the existing pointer files there. It only needs to say: read `docs/AI-TEAM.md` first and follow it.
3. Add the path to `POINTERS` in `tests/ai-team.test.cjs`.
4. Pick the name it will use with `--by`. If `tools/team.mjs` cannot tell which tool is running, set `LIL_AGENT=<name>` in that tool's terminal.
5. On a new laptop or clone, run `node tools/team.mjs install` once.
