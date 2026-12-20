# Willy's Daily Improvement Log

One real improvement a day for LockInLah. Newest entry on top.
Each entry: date, what changed and why, files touched, the PR link, and how to verify.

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
