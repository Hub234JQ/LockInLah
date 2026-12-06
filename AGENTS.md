# AGENTS.md — notes for coding agents (Codex, Claude, etc.)

Read this first. It explains what this project is, how the code is laid out, and the rules the owner wants followed.

## What this is
- **Revision Quiz**: a one-page quiz website for polytechnic students revising for tests.
- Live site (GitHub Pages, served from `main`): https://hub234jq.github.io/Revision-Quiz/
- A copy also runs as a claude.ai artifact. Claude updates that copy after each change. Other agents only need to push to GitHub.
- Built-in quiz: **AML Test 2** (Applied Machine Learning, NYP).
  - Labs: P1a, P1b, P3, P4, P5, P6, P7, P7x, plus the RL tutorial.
  - Concept sets: C1, C2.
- Users can also make their own "projects": upload notes, and an AI writes questions from them.

## Files
- `index.html`: the whole app (HTML, CSS and JS in one file, ~2900 lines). There is no build step and no framework.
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
- `home()`, `quiz()`, `review()`, `settings()`, `projects()`: one function draws each screen.
- `document.addEventListener('click'…)` routes the `data-a="…"` actions (search `a==='start'`).
- `pool()` filters questions by selected labs, type and right/wrong.
  - `build()` shuffles them (new questions first).
  - `buildOrder()` keeps lab order (the "📖 In lab order" button).
  - `start(ids)` begins a quiz.
- `S` = current quiz state. `P` = right/wrong progress. `CFG` = home screen choices. Saved with `ls.get/ls.set` (localStorage wrapper).

**AI**
- `PROVS`: AI providers (Gemini, Mistral, OpenRouter, Cerebras, Claude, OpenAI…).
  - `free:true`, `'card'` or undefined (paid) sets which group it shows in.
- `SETP` = the provider being viewed in Settings. A provider is only used after its **Select** button is pressed (`setAI()`).
- `STYLE` and `CTXRULE`: prompt rules.
  - Explain in simple words for polytechnic students.
  - Every generated question must carry the full context (setup code, data, outputs) needed to answer it.
- `ask()`: the "Ask AI" tutor chat.
  - `ansFmt(reveal)` builds the answer style: step by step (default), normal or short, plus the user's own instructions.
  - Before the student answers, the tutor must give hints only and never reveal the answer.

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
- Ask AI: answer style picker (Aa button) and own instructions. New projects can be uploaded from a whole folder.
- "📖 In lab order" button: quiz in practical order, for studying alongside the labs.
- Groq removed. Choosing an AI chip only views it; the **Select** button switches to it. "Undo last fresh start" removed.
- Project button removed from Settings. Cerebras moved to a "card needed to sign up" group.
- 165 questions given full context from the practicals.
