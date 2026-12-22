# Willy's Daily Improvement Log

One real improvement a day for LockInLah. Newest entry on top.
Each entry: date, what changed and why, files touched, the PR link, and how to verify.

---

## 2026-12-22 PM (Asia/Singapore) — Shipped the deferred font preconnect to fonts.gstatic.com

**What changed and why.** index.html was clean in the working tree today (no teammate
uncommitted edits), so I applied the font preconnect I held back yesterday. The `<head>`
already preconnects to `https://fonts.googleapis.com` (the font CSS) but not to
`https://fonts.gstatic.com`, where the actual woff2 font files download. Without it the
browser only opens the gstatic connection after it parses the font CSS, which delays first
text paint. I added one line, right after the existing googleapis preconnect and before the
font stylesheet `<link>`:

```html
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
```

Purely additive, head-only, behaviour-preserving (the Google-documented pairing). It does not
change byte weight (~60 bytes); it speeds up *when* the fonts arrive so text paints sooner.

**Files:** `index.html` (one line added in `<head>`), `docs/WILLY-LOG.md` (this entry).

**Branch / compare URL:** `crew/mate/LockInLah` —
https://github.com/Hub234JQ/LockInLah/compare/main...crew/mate/LockInLah

**How to verify.**
1. The `<head>` now has both preconnects: googleapis, then gstatic with `crossorigin`.
2. DevTools → Network: the `fonts.gstatic.com` connection now opens alongside the googleapis
   one (earlier font arrival). No visual or behaviour change.

---

## 2026-12-22 (Asia/Singapore) — Found the safe homepage-speed win, but index.html was busy (held it, nothing shipped to it)

**Milestone:** Homepage weight over the wire (gzipped) ≤ 500 KB. Live now: **~886 KB**
(`Content-Length` of `https://hub234jq.github.io/LockInLah/` with gzip). Almost all of
it is the one ~3.1 MB `index.html` (gzips to ~879 KB on its own).

**What I picked and why.** The one safe, high-value win today is a font preconnect.
The page preconnects to `https://fonts.googleapis.com` (the CSS) but **not** to
`https://fonts.gstatic.com`, where the actual woff2 font files are served from. So
the browser only opens the gstatic connection *after* it parses the font CSS, which
delays first text paint. Adding one head line fixes it:

```html
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
```

Place it right after line 36 (`<link rel="preconnect" href="https://fonts.googleapis.com">`),
before the font stylesheet `<link>`. This is purely additive, head-only, behaviour-preserving,
and the Google-documented pairing. It does **not** reduce byte weight (adds ~60 bytes);
it speeds up *when* the fonts arrive. (A separate future win: the Firebase SDK loads from
`https://www.gstatic.com/firebasejs/…`; a preconnect to `https://www.gstatic.com` would
help too, but one change per quiet pass.)

**Why nothing shipped to index.html today.** When I branched off the latest
`origin/main` and prepared the change, `git diff index.html` showed an **uncommitted
edit by another assistant** sitting in the shared working tree — a rewrite of the
`rhBuildGrid(...)` rhythm-game function (switching from a `bpm=140` grid to a
per-difficulty `gap={easy:0.60,normal:0.42,hard:0.30}` spacing with a 4s intro). That is
not my work, it is not on `origin/main`, and the owner's HARD RULE 1 says: if index.html
has someone else's uncommitted changes in the working tree, **do not touch it**. So I
reverted my own one-line edit, left the teammate's work exactly as I found it, and
shipped only this log entry.

**Files:** `docs/WILLY-LOG.md` (this entry only). `index.html` was **not** committed.

**How to verify (when index.html is quiet).**
1. `git fetch origin && git status` — confirm `index.html` has no uncommitted changes.
2. Branch off latest `origin/main`, add the one `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>` line after line 36.
3. Sanity-read the `<head>`; DevTools → Network: `fonts.gstatic.com` connection now opens
   alongside the googleapis one (earlier font arrival). No visual or behaviour change.

---

## 2026-12-21 (Asia/Singapore) — First automated tests + CI (K-Sing analyzer logic)

**What changed and why.** The site had no automated tests. This adds the first
ones, plus a GitHub Actions workflow to run them on every push and pull request,
so future changes that quietly break these helpers get caught before they reach
the live site. It is additive only: no app behaviour changed, the tests only
read the logic.

**What is tested.** The pure (no browser, no network) helpers of the K-Sing
Live Compatibility Analyzer:

- `norm` — song title/artist normalizer: lowercases, strips spaces, punctuation
  and symbols, and keeps Japanese / Chinese / Korean characters (so a song with
  a native-script title still matches and de-dupes correctly).
- `parseLen` — turns a `m:ss` or `h:mm:ss` duration into seconds, and returns 0
  for missing or unparseable input.
- `offsetHint` — the timing-drift nudge **direction**: a video **longer** than
  the lyric track nudges the lyrics **later (+)**, a **shorter** video nudges
  them **earlier (−)**, and an unknown direction keeps the neutral wording.
  Nine tests, 9 passing locally.

**How it is wired (and a limit).** `js/ksing-analyzer.js` is a browser IIFE that
exports nothing, so the three helpers are **copied verbatim** into
`tests/ksing-helpers.js` (with a comment at the top saying so) rather than
imported — a small refactor to export them would have been riskier while other
agents edit that same file live. **Limit:** if anyone changes `norm`,
`parseLen` or `offsetHint` in `js/ksing-analyzer.js`, they must mirror the change
in `tests/ksing-helpers.js` or the test stops guarding the real code. Noted in
the test file too.

**Files.**
- `tests/ksing-helpers.js` — the copied pure helpers (new).
- `tests/ksing-helpers.test.js` — the tests, `node:test` + `node:assert` (new).
- `tests/package.json` — tiny, `"type": "module"` so `node --test` loads the ESM
  imports; no runtime dependency for the site (new).
- `.github/workflows/test.yml` — runs `node --check js/ksing-analyzer.js` and
  `node --test` (in `tests/`) on push / PR; standard checkout + setup-node, no
  secrets (new).

**How to verify.**
- Locally: `cd tests && node --test` → 9 passing; `node --check js/ksing-analyzer.js` → no output, exit 0.
- CI: the **Tests** workflow runs green on the pull request.

**Compare URL:** https://github.com/Hub234JQ/LockInLah/compare/main...willy/ksing-analyzer-tests-2026-12-21

---

## 2026-12-21 (Asia/Singapore) — Mobile UI/UX polish (sheets, menu, profile)

**What changed and why.** The owner asked, over a working session, to fix several
mobile things that felt off. All shipped to `main` and live.

1. **Phone folder menus (Project, Fun) → native-style bottom sheet.** The old
   2-column grid left a lone item on an uneven last row. It is now a slide-up
   sheet with a grab handle, swipe-down-to-close, and even list rows that never
   look lopsided no matter how many pages a group has. Items are
   **drag-to-reorder** (grab the handle; pointer events, so it works on iOS &
   Android), and the order is saved per menu in `amlq-mfs-order:<page>`.
   *Files:* `index.html` (`mobFolderOpen`, new `mfsWireDrag` / `mfsWireGrabClose`,
   `.mfs-*` CSS). *Commit:* `a2dc090`.
2. **Removed the accidental pull-down-to-search gesture.** Swiping down near the
   top of a page was opening the "Jump to any page" palette by accident. The
   touch gesture is gone; the palette still opens from the 🔍 button and Ctrl/Cmd+F.
   *Files:* `index.html` (the `CMD_PULL` touch handlers). *Commit:* `88cddeb`.
3. **Profile page cleaned up on phones.** The header no longer overlaps/crowds;
   it flows avatar+coins → PROFILE → name → action buttons in a tidy row. Stat
   cards show **2 per row** (1 on very small phones) instead of 3 squeezed
   columns. *Files:* `index.html` (`.pf-*` mobile media queries). *Commit:* `2a9129a`.
4. **Floating ✦ menu — smoother, SAO-inspired, and two layout fixes.**
   - Shortcuts **bloom outward one-by-one** with a springy pop (staggered by
     distance from centre), a soft glow on the active tool, and a gentle pulse
     on the open button. Respects reduced-motion.
   - **Even arc spacing** (the old fan had a visible gap); radius derived from
     the angular step so neighbours stay evenly spaced.
   - **Corner-aware fan:** tight ~90° quarter when the bubble is tucked in a
     corner (items half-shown by the edge), opening to ~170° out in the open.
   - **Cleaner highlight:** the heavy fuzzy double-halo on the active item is
     now a single thin ring.
   *Files:* `index.html` (`placeFabMenu`, `toggleFabMenu`, `FAB_OPENING`,
   `.fm-*` / `#menufab` CSS). *Commits:* `1c1378f`…`ac59cc5`.

**Why it is safe.** All changes are self-contained to the mobile nav sheet, the
profile CSS, and the floating-menu code. No question bank, quiz flow, AI or
Firebase code was touched. `APP_VER` bumped 4.5 → 4.6 with matching CHANGES
entries so the in-app update popup fires.

**How to verify.**
1. Extract `<script>` and `node --check` — passes (done before each push).
2. On a phone (or 390px width): tap **Project**/**Fun** → bottom sheet slides up,
   drag a row by its ⠿ handle to reorder, swipe the grab bar down to close.
3. Swipe down at the top of a page → it just scrolls (no palette).
4. Open **Profile** → tidy header, 2 stat cards per row.
5. Tap the **✦** button → shortcuts bloom out evenly; drag the bubble to a corner
   (tight quarter) vs the open middle (wider fan).

---

## 2026-12-21 (Asia/Singapore) — Directional auto-offset hint for K-Sing "Timing drift" Partials

**What changed and why.**
In the K-Sing scanner, a song comes back **Partial** with the reason
`Timing drift (37s diff — tap line to snap)` when the synced lyrics were found
but the chosen YouTube video is a different length from the lyric track (usually
a music video with a long intro or outro). The old label told you *how far* off
it was but not *which way* to fix it, so every drift looked equally broken and
you had to guess.

I made the scanner keep the **signed** drift (`signedDelta` = YouTube length −
lyric-track length) alongside the existing absolute `delta`, and turned it into
a plain-language **auto-offset hint**:

- Video **longer** than the lyric track → the vocals start late in the video
  (MV intro), so the lyrics should start **later**: e.g.
  `Timing drift (37s — nudge lyrics later (+37s), or tap a line to snap)`.
- Video **shorter** → lyrics should start **earlier** (`−18s`).
- If the direction can't be known (one duration missing), the label falls back
  to the **exact original wording**, so nothing regresses there.

The same signed hint is appended to the `TIMING_DRIFT` row of the CSV export
(`AI Fix Instruction` column), so the AI-handoff CSV now says, for example,
`Auto-offset hint: nudge lyrics +37s (video is longer than the lyric track).`
That tells the owner or a fixer AI a Partial song often just needs an N-second
nudge, not a different video.

**Why it is safe (additive only).**
- `delta` (the absolute value used everywhere else — the Ready/Partial decision,
  the better-video swap, all comparisons) is **unchanged**. `signedDelta` is a
  new field used only for the direction of the hint.
- **No thresholds changed.** Ready still needs synced + `delta <= 22s`
  (exact `<= 4s`); the Partial timing-drift case is still exactly the same set
  of songs — only its label text is richer.
- A Partial with unknown direction renders the byte-for-byte original label.
- No new external dependency, no network changes: this only reuses two durations
  the scanner already fetched.

**Risk.** Low. Only the *text* of an already-Partial song changes; no song moves
between Ready / Partial / Issue because the status logic and every threshold are
untouched. Worst case is a less-useful hint if LRCLIB's stored duration is itself
wrong, in which case the "tap a line to snap" manual fix (already there) still
applies.

**Files touched.** `js/ksing-analyzer.js` only — `probeSong()` (signed drift +
new `offsetHint()` helper), and the `TIMING_DRIFT` branch of `diagnoseForAI()`.

**Compare URL (owner opens + merges).**
https://github.com/Hub234JQ/LockInLah/compare/main...willy/ksing-timing-offset-hint

**How to verify.**
1. `node --check js/ksing-analyzer.js` — passes (syntax).
2. Open the site's Analytics → Music (K-Sing) scanner and run a fresh scan.
   A song flagged **Partial** for timing drift should now read e.g.
   "Timing drift (37s — nudge lyrics later (+37s)…)" instead of just
   "Timing drift (37s diff…)". Songs that were Ready stay Ready; the Ready /
   Partial / Issue counts do not change. (A live scan makes YouTube + LRCLIB
   calls in the browser, so it was not run from this machine.)
3. Export the scan to CSV (⋯ → Export All as CSV). A timing-drift row's
   "AI Fix Instruction" column now ends with the "Auto-offset hint: nudge
   lyrics …" sentence.

---

## 2026-12-21 (Asia/Singapore) — Wider LRCLIB title matching for K-Sing

**What changed and why.**
The K-Sing scanner finds lyrics on LRCLIB. The songs still flagged **Issue**
were nearly all "no lyrics on LRCLIB" misses — usually because LRCLIB stores
the track under a slightly different title than the one we search with.

I added more title variants to the *existing* lyric-fallback block in
`probeSong()`. The block only runs after the normal title+artist and
title-only searches both miss, and it stops at the first hit. The new variants:

1. **Title with featured-artist noise removed.** The old code stripped
   `feat.` / `ft.` only from the *artist*, never the *title*. Now a title like
   `Song (feat. X)` or `Song ft Y` is also tried as just `Song`, which is how
   LRCLIB usually indexes it.
2. **The original full title** (before bracketed parts were stripped), tried
   with the artist. Some official uploads are indexed with their complete title.
3. **More split points for the "barer title".** The old split cut on
   `- : ( （`. It now also cuts on full-width `【`, and on `~` / `～`, which
   J-Pop titles use a lot (e.g. `Title ~Subtitle~`).

Each variant is de-duplicated against queries already tried, so no extra
network calls are wasted, and the loop breaks on the first match.

**Why it is safe (additive only).**
- A song that already finds lyrics in the first two searches never enters this
  block — its path is byte-for-byte unchanged.
- No scoring thresholds changed: synced requirement and `delta <= 22s`
  (exact `<= 4s`) are exactly as before.
- Matches are still chosen by the same `pickFromArr` helper, so a found row is
  validated and sorted the same way as every other LRCLIB result.
- No new external dependency: this uses the LRCLIB search API already in use.

**Risk.** Low. A song that currently resolves cannot change. The only possible
change is that a song currently flagged **Issue** ("no lyrics") now finds a
lyric row and becomes **Ready**/**Partial**. A wrong-title match is possible in
theory but is filtered by `pickFromArr` (artist match + synced-first +
duration-closest) exactly like today's results.

**Files touched.** `js/ksing-analyzer.js` (the lyric-fallback block inside
`probeSong()` only).

**Landed on `main`** directly (no separate PR). Commit on `origin/main`.

**How to verify.**
1. `node --check js/ksing-analyzer.js` — passes (syntax).
2. Open the site's Analytics / K-Sing scanner and run a fresh scan. The
   "no lyrics on LRCLIB" Issue count should drop; any song that was already
   Ready stays Ready. (A live scan runs YouTube + LRCLIB calls in the browser,
   so it was not run from this machine.)

---

## 2026-12-20 (Asia/Singapore) — K-Sing lyric & embed fix (PR #1)

**What changed and why.**
The K-Sing compatibility scanner was flagging too many songs as **Issue**. The
7 songs flagged fully broken were all "no lyrics on LRCLIB" false misses, plus
some videos marked broken only because they were embed-restricted (still
playable by opening on YouTube).

Two additive fixes in `js/ksing-analyzer.js` (`probeSong()`):

1. **LRCLIB alt-title lyric fallback.** When the title+artist and title-only
   searches both miss, retry with a barer title, the barer title alone, and an
   artist+title swap — stopping at the first hit. Helps J-Pop/K-Pop tracks
   stored under native-script titles or alternate spellings. The pick logic was
   extracted into a `pickFromArr` helper with identical sort/filter.
2. **Embed-restricted grace.** When a real video exists but embedding is
   restricted, the song is marked **Partial** (playable via "Open on YouTube")
   instead of **Issue**, matching the existing pattern where a noembed timeout
   is already treated as playable.

Thresholds were unchanged. Any song that already passed took the exact same
path.

**Files touched.** `js/ksing-analyzer.js`.

**PR.** https://github.com/Hub234JQ/LockInLah/pull/1 — merged
(merge commit `1abb4d67f04372404a3dfa5e52243071fbe05259`,
merged 2026-12-20 18:00 UTC).

**How to verify.**
1. `node --check js/ksing-analyzer.js` — passes.
2. On `origin/main`, `js/ksing-analyzer.js` contains the `pickFromArr` helper
   and the embed-grace status branch.
3. Re-scan in the browser: fewer Issue songs than before.
