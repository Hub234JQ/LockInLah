# Revision Quiz development handoff

Codex and Claude use this file to coordinate changes on the shared GitHub repository. Before starting, fetch `origin/main`, check the recent commits and compare the handoff with the current code. Update this file in the same commit as each completed fix or feature. Record the user-visible behavior, what was verified, and any remaining checks. Keep account details, keys and private notes in local files only.

## 8 December 2026

- **Compilation controls**. One video surface with an overlay for the full five-minute timeline. Seeking, 10-second skips and clip jumps preserve play/pause and mute across clip boundaries. Playback can restart from the end. The source files are read locally.
- **Music player**. **Pin player** keeps a compact controller across in-app navigation and reloads. Desktop layouts reserve room beside the page where space allows. **Auto-play muted** starts a linked YouTube video or tries a title-and-artist match. Known YouTube Music sessions enable this by default. Generic browser sessions can opt in from the Music panel. If lookup fails, paste a direct video link.
- **Tracker help**. The **?** next to Tracker opens an accessible dialog with the guide, its example and copy actions. The guide stacks on narrow screens. Checked at 375 and 1440 px, including clip transitions, paused scrubbing, replay, pin persistence, simulated autoplay and link fallback, and the guide’s copy and import flow.
- **Tracker Markdown guide**. The Markdown guide documents the recommended structure and optional fields and offers a copyable example and a prompt for any external AI tool. At 375 and 1440 px, verified copy and clipboard fallback, review and save with the displayed example, including its date, status, contributor, path and both checklist states.
- **Music sources**. Spotify uses ListenBrainz for track information. A recent listen appears as history, and the Music panel omits controls for this read-only source. Real playback from the Windows helper takes precedence. For a browser session reported by the helper, open **YouTube Music video** to look up a matching recording or paste the exact video link. **Show video** opens an independent in-panel YouTube player. The Windows media session provides playback controls and artwork where available. The embedded video uses its own playback controls.
- **Anime Quiz**. Scene & Opening has a 30-second countdown by default, with Off, 15, 30, 45 and 60-second options. It starts when the clue is ready, pauses when the game is out of view, and reveals the answer if time runs out.
- **Folder Quiz**. Compilation plays ten 30-second excerpts from ten different selected videos on this device. It reports how many usable videos were found if fewer than ten qualify. The game has separate playback modes for quizzes. Compilation uses the same account access and linked MP4/WebM sources as Folder Quiz.
- **Mobile layout**. Games is the prominent bottom-nav destination. Game descriptions are fully visible, Settings tabs stay on one row, and Folder Quiz source actions fit inside the panel.
- **Earlier work**. UltraStar moved under Karaoke → How it works. The latest upstream handoff added ListenBrainz, moved the anime search next to the quiz heading and renamed the AI chat to Revi. The Claude artifact and GitHub Pages deploy separately.

- **Tracker imports**. Markdown notes and exported chats are read on-device by default. Optional AI processing has a 30-second total budget and supports **Finish on this device** or **Cancel**. Repeated nested headings keep their parent context when imported into an existing tracker.
- **Browser checks**. At 375 and 1440 px, verified Tracker imports, Anime Quiz timeout and next-round reset, 10-clip playback with local media fixtures, Settings and Games navigation, and Music source selection using simulated provider and helper responses.

## Verification still needed on a real account

- Confirm live Spotify scrobbling with a connected ListenBrainz account and Windows helper playback with a real YouTube Music session. Windows usually exposes the title and artwork through its media session. Use the exact YouTube Music link when the catalog lookup has no matching link.
- Prior pending checks include PWA installation on a physical iPhone or iPad and online play against production Firebase.
