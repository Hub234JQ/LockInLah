# Willy's Daily Improvement Log

One real improvement a day for LockInLah. Newest entry on top.
Each entry: date, what changed and why, files touched, the PR link, and how to verify.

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

**PR.** https://github.com/Hub234JQ/LockInLah/pull/new/willy/daily-log-and-improvement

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
