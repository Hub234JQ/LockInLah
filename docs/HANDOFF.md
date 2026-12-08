# LockInLah development handoff

Codex and Claude use this file to coordinate changes on the shared GitHub repository. Before starting, fetch `origin/main`, check the recent commits and compare the handoff with the current code. Update this file in the same commit as each completed fix or feature. Record the user-visible behavior, what was verified, and any remaining checks. Keep account details, keys and private notes in local files only.

## Current checkpoint

- GitHub Pages deployed the new `/LockInLah/` address, public privacy policy and icon-only link preview. Indexing and share-card refresh are controlled by the receiving services.
- The owner added the new Search Console property and submitted the sitemap. Google's live test could fetch it. The sitemap report still showed **Couldn't fetch** at the last check. The owner showed an indexing request was accepted, but the screenshot did not show the requested URL. Check the homepage under **URL Inspection → Google Index** and the sitemap row under **Sitemaps**.
- The Google OAuth consent screen should list both `hub234jq.github.io` and `revision-quiz-aab03.firebaseapp.com`. Google Branding verification, Firebase display-name changes and live Google sign-in remain unconfirmed. Do not replace the Firebase project ID to change the visible name.
- **In progress**. The Windows helper now loads the LockInLah icon from the repo or bundled assets. The source and simulated bundled tray checks passed. The Windows build workflow packages the icon and WinRT bindings. Its artifact still needs verification and publication before the website download switches. The existing installation and startup registry paths allow upgrades from the previous executable.
- Physical iOS/Android/Windows installation checks, real Spotify playback, and a production Firebase host/guest game still need an authorized account or device. Existing browser fixture checks are listed below.

## 9 December 2026

- **Link preview**. Open Graph and X use the LockInLah title and a new 1200 × 630 image of the centered app icon with no screenshot or text. The new image has a distinct URL for preview caches.

- **Public privacy policy and Pages migration**. The GitHub repository is now `Hub234JQ/LockInLah` and Pages uses `/LockInLah/`. Updated canonical URLs, share metadata, sitemap, robots, downloads, invite URLs and repository links. The public policy at `https://hub234jq.github.io/LockInLah/privacy.html` is linked from sign-in, Help and Account settings.

- **Smart Watch Folder**. Moved to the sidebar with a Games shortcut on mobile. Full video plays a playlist with autoplay, previous and next video, and a direct selector. Removed the short-clip quiz mode. The compilation now uses total minutes, validates the maximum against the selected files and trims, and keeps one message by the total field. **New video** creates another compilation. Player controls sit below the picture. Arrow keys seek by ten seconds.
- **Faster download**. The worker loads a pinned FFmpeg core for local MP4 export at 960 × 540 with audio. The existing real-time export remains available if the worker fails. A local eight-second test with three sources, including a silent clip, exported in about three seconds in Chromium. Large exports depend on the device and source files.
- **Generate quiz**. Type an anime title and select matching title suggestions by keyboard or pointer. Removed the extra external link below embedded YouTube trailers.
- **Desktop tools and Music**. Pin and reorder Music, Timer, Calculator and Revi. Mobile keeps unpinned Timer, Calculator and Revi. Song search queues the remaining results and advances automatically. Search uses Apple Music previews unless the user supplies a YouTube Data API key. Embeddable YouTube Music playlists and local audio can play inside the Music panel. Spotify activity remains available through the connected sources.
- **Timetable reminders**. First timetable dates prompt once per signed-in account on each browser, with **Turn on** and **Later**. The toggle is in **Profile → Settings → Notifications**. The browser controls notification permissions.
- **Installed app icons**. The Windows app has refreshed install icon URLs and a multi-size ICO. Android has a dedicated maskable launcher image. Both use the purple LockInLah mark. Browser assets are covered by the offline cache. Verify existing Windows pins and Android home screen shortcuts on physical devices.
- **Browser checks**. At 375 and 1440 px, checked Smart Watch Folder, typed answers, the tool dock, branding and reminders. Music search used simulated provider responses and actual short audio fixtures to verify automatic advancement. Tested the YouTube Music playlist controls with a simulated embedded player.

## 8 December 2026

- **Logo assets**. Used the supplied purple bulb and graduation cap as the reference for a cleaned-up mark. The exported icons, sign-in header, desktop navigation, share card and structured logo metadata use the new artwork. Verified the manifest, favicon and cached logo after an offline reload in Chromium at 375 and 1440 px.
- **Compilation export and timing**. Folder Quiz lets users set clip length and total duration, and skip the first 15 and final 60 seconds by default. The intro and outro exclusions are time ranges, with adjustable values. The last clip can be shorter to reach the requested total. Keyboard arrows skip 10 seconds. Download encodes one local video with audio as MP4 or WebM according to browser support. At 375 and 1440 px, tested a three-source 8-second export, correct clip order, audio/video tracks, trimmed ranges, keyboard controls and cancellation.
- **LockInLah branding**. The site, manifest, share image, export labels and Windows helper source display LockInLah. Keep browser data keys, export format identifiers and the Firebase project ID `revision-quiz-aab03` for existing users. GitHub rejected the repository rename with HTTP 403 for this integration. Keep the working Pages URL until an administrator can rename the repository and migrate Pages links. The Google consoles could not be reached from Cloud, leaving the Firebase project display name, Google OAuth app name and Search Console URL property pending. The shipped Windows executable still contains its old name.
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


## Owner console updates

1. In **Firebase → Project settings → General**, set the project display name and public-facing name to **LockInLah** where available. The project ID is still `revision-quiz-aab03`.
2. In **Google Auth Platform → Branding**, set the app name to **LockInLah**. Upload `icons/icon-512.png` if the OAuth logo needs to match the website. Google may ask to review changes to the consent screen.
3. In **Google Auth Platform → Branding**, use the new Pages home and privacy-policy URLs and keep `hub234jq.github.io` in Authorised domains. If a Spotify client is configured for this site, add the new Pages URL to that client’s allowed redirect URLs.
4. Once Pages serves the new location, add that URL-prefix property in **Search Console**, verify ownership and submit its sitemap. Keep the old property for its existing history.
