/* LockInLah — Analytics > Ideas (owner only). Loaded the first time the tab opens.
   Picked: researched ideas with steps, sources and a video. Fresh: new items from free public lists.
   My links: links you paste. Marks and links are kept under `amlq-ideas`, so they sync like other settings. */
(function () {
  const KEY = 'amlq-ideas';
  const KINDS = ['Study', 'AI', 'Design', 'Coding'];
  const MARKS = [['want', 'Want it'], ['later', 'Later'], ['no', 'No thanks']];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const read = () => { let d; try { d = typeof ls !== 'undefined' ? ls.get(KEY, null) : JSON.parse(localStorage.getItem(KEY)); } catch {} return { m: d?.m || {}, l: Array.isArray(d?.l) ? d.l : [] }; };
  const write = d => { try { typeof ls !== 'undefined' ? ls.set(KEY, d) : localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };

  /* small flat pictures of how each idea would look in the app */
  const T = (x, y, s, size = 11, fill = '#171717', w = 500) => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${w}" font-family="Inter,system-ui,sans-serif">${s}</text>`;
  const R = (x, y, w, h, fill, r = 6, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
  const pic = (bg, body) => `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="180" fill="${bg}"/>${body}</svg>`;
  const PIC = {
    fsrs: pic('#2f6f52', R(40, 30, 240, 120, '#fff', 8) + T(56, 56, 'What does dropout do?', 13, '#171717', 700) + ['Again', 'Hard', 'Good', 'Easy'].map((t, i) => R(56 + i * 53, 104, 47, 28, ['#fbe9e5', '#f7edd0', '#e4f2e8', '#dfeaf8'][i], 6) + T(63 + i * 53, 116, t, 10, '#171717', 700) + T(63 + i * 53, 127, ['1 min', '2 days', '5 days', '12 days'][i], 8, '#555')).join('')),
    mindmap: pic('#233a5e', `<g stroke="#8fb4e8" stroke-width="2" fill="none"><path d="M120 90C150 90 150 40 190 40M120 90C150 90 150 90 190 90M120 90C150 90 150 140 190 140"/></g>` + R(40, 72, 84, 36, '#fff', 18) + T(56, 94, 'XGBoost', 13, '#171717', 700) + [['Trees', 27], ['Learning rate', 77], ['Overfitting', 127]].map(([t, y]) => R(190, y, 98, 26, '#dfeaf8', 13) + T(203, y + 17, t)).join('')),
    pip: pic('#d8d3c8', R(24, 22, 272, 136, '#fff', 8) + [0, 1, 2, 3, 4].map(i => R(40, 42 + i * 20, 150 - i * 14, 8, '#e4e2dc', 4)).join('') + R(196, 88, 108, 72, '#171717', 10) + T(212, 122, '24:36', 25, '#fff', 700) + T(212, 144, 'Focus · AML', 10, '#b9b9b4')),
    chromeai: pic('#e0ac24', R(44, 26, 232, 128, '#fff', 10) + R(44, 26, 232, 24, '#efece4', 10) + [0, 1, 2].map(i => `<circle cx="${60 + i * 14}" cy="38" r="4" fill="${['#d8543f', '#e0ac24', '#3f9a5f'][i]}"/>`).join('') + T(60, 76, 'Short version', 12, '#171717', 700) + [0, 1, 2].map(i => `<circle cx="65" cy="${93 + i * 18}" r="2.5" fill="#171717"/>` + R(74, 89 + i * 18, 170 - i * 28, 7, '#dcd9d0', 3)).join('')),
    meaning: pic('#5b2f4d', R(34, 28, 252, 32, '#fff', 8) + T(48, 49, 'why does my model memorise', 12) + [['Overfitting', 'AML · Lab 4', 74], ['Dropout layers', 'ADL · Week 6', 114]].map(([a, b, y]) => R(34, y, 252, 34, '#f4e7ef', 8) + T(48, y + 15, a, 12, '#171717', 700) + T(48, y + 27, b, 9, '#6d5b66')).join('')),
    podcast: pic('#1f4f4a', R(40, 34, 240, 112, '#fff', 10) + T(58, 60, 'Revise CNN · 6 min', 13, '#171717', 700) + Array.from({ length: 26 }, (_, i) => R(58 + i * 8, 92 - [6, 12, 20, 9, 16, 24, 11, 7, 18][i % 9] / 2, 4, [6, 12, 20, 9, 16, 24, 11, 7, 18][i % 9], i < 11 ? '#1f7a70' : '#cfdedb', 2)).join('') + `<circle cx="70" cy="126" r="9" fill="#171717"/><path d="M67.500 121.500v9l7-4.500z" fill="#fff"/>` + T(88, 130, 'Two voices · works offline', 10, '#555')),
    photo: pic('#c9552f', `<g transform="rotate(-6 100 90)">${R(44, 34, 104, 116, '#fdfbf2', 4)}${[0, 1, 2, 3, 4].map(i => `<path d="M56 ${56 + i * 18}q8 -7 16 0t16 0t16 0t16 0" stroke="#3d4f9a" stroke-width="2" fill="none"/>`).join('')}</g>` + `<path d="M160 90h20m-7-7l7 7-7 7" stroke="#fff" stroke-width="3" fill="none"/>` + R(192, 40, 96, 100, '#fff', 8) + T(204, 62, 'Gradient', 11, '#171717', 700) + [0, 1, 2, 3].map(i => R(204, 74 + i * 14, 72 - i * 9, 6, '#dcd9d0', 3)).join('')),
    voice: pic('#33333a', R(60, 118, 200, 30, '#fff', 15) + T(78, 137, 'explain gradient boosting', 11) + `<rect x="148" y="28" width="24" height="42" rx="12" fill="#f1f1ee"/><path d="M138 56a22 22 0 0 0 44 0M160 78v14" stroke="#f1f1ee" stroke-width="4" fill="none" stroke-linecap="round"/>`),
    smooth: pic('#3b5d8f', [0, 1, 2, 3].map(i => R(46 + i * 34, 60 - i * 8, 74 + i * 14, 60 + i * 16, '#ffffff', 8, `opacity="${.18 + i * .24}"`)).join('') + T(166, 68, 'Quiz', 13, '#171717', 700) + R(166, 80, 74, 7, '#dcd9d0', 3) + R(166, 94, 54, 7, '#dcd9d0', 3)),
    draft: pic('#efe9da', R(36, 38, 248, 44, '#fff', 8) + T(50, 64, 'Small model guesses', 12, '#171717', 700) + [0, 1, 2, 3].map(i => R(186 + i * 23, 52, 18, 16, '#cfe3d6', 4)).join('') + R(36, 96, 248, 44, '#171717', 8) + T(50, 122, 'Big model checks', 12, '#fff', 700) + [0, 1, 2].map(i => `<path d="M${190 + i * 23} 118l4 4 7-8" stroke="#7bd097" stroke-width="3" fill="none"/>`).join('')),
    webmcp: pic('#46366e', R(30, 50, 104, 80, '#fff', 8) + T(44, 76, 'AI helper', 12, '#171717', 700) + T(44, 94, '“Add my lab', 10, '#555') + T(44, 107, 'test on Friday”', 10, '#555') + `<path d="M140 90h34m-8-8l8 8-8 8" stroke="#fff" stroke-width="3" fill="none"/>` + R(182, 36, 108, 108, '#fff', 8) + ['Add a test', 'Start a quiz', 'Read a note'].map((t, i) => R(192, 48 + i * 30, 88, 22, i ? '#eeeaf6' : '#d9cff0', 5) + T(200, 63 + i * 30, t, 10)).join('')),
    agents: pic('#171717', T(34, 50, '$ opencode', 13, '#7bd097', 600) + T(34, 74, '› Fix the button on phones', 12, '#f1f1ee') + T(34, 96, '  Reading frontend/pages/shared/navigation.js', 11, '#a9a9a4') + T(34, 116, '  Changed 1 file', 11, '#a9a9a4') + T(34, 140, '  Model: your laptop (LM Studio)', 11, '#e0ac24'))
  };

  const IDEAS = [
    { id: 'fsrs', kind: 'Study', size: 'Medium', name: 'Review dates that fit your memory', line: 'After each quiz answer, the app works out the best day to ask you again.',
      what: 'FSRS is the free memory formula inside Anki, the flashcard app many students use. It guesses how likely you are to forget each question, and asks again just before that happens. Anki’s own guide says it needs fewer reviews for the same result. RemNote puts it at about 20 to 30% fewer.',
      see: 'After an answer you tap Again, Hard, Good or Easy. Overview then shows “12 to review today”, and the list stays short because easy questions move weeks away.',
      steps: ['Add the free ts-fsrs file (MIT licence) and save one small memory record beside each question’s result.', 'Add the four buttons after an answer, and a “Review today” quiz made from what is due.', 'Show the number due on Overview and in the bell.'],
      care: 'It only helps if you open the app most days. Test dates should still win: questions for a test this week come first.',
      video: 'VV0uti-b4VY', by: 'Efficient NLP', links: [['ts-fsrs on GitHub', 'https://github.com/open-spaced-repetition/ts-fsrs'], ['Anki: which formula it uses', 'https://docs.ankiweb.net/faqs/what-spaced-repetition-algorithm']] },
    { id: 'mindmap', kind: 'Study', size: 'Small', name: 'See any note as a mind map', line: 'One button turns a note’s headings into a map you can open and close.',
      what: 'Markmap is a free tool that reads the headings and bullets in a note and draws them as a mind map. Your notes are already written that way, so it needs no AI and works offline.',
      see: 'A “Map” button beside a file in Files. Tap a branch to fold it, pinch to zoom, or save it as a picture for your slides.',
      steps: ['Load Markmap only when the button is pressed, so the app stays quick.', 'Feed it the note text that the file viewer already has.', 'Add zoom buttons, and Save as picture.'],
      care: 'A note without headings gives a flat map. Revi could add headings first, in a copy, never in your file.',
      links: [['Markmap on GitHub', 'https://github.com/markmap/markmap']] },
    { id: 'pip', kind: 'Study', size: 'Small', name: 'Study timer that floats over everything', line: 'The timer stays on top while you work in Word, VS Code or a PDF.',
      what: 'Chrome and Edge can open a small window that stays above other programs. Until lately this was only for videos. Now any part of a page can go in it, so a timer, a to-do list or karaoke lyrics can float too.',
      see: 'A “Float” button on the study timer. A small box shows the time left with Pause and Skip, even when the browser is hidden.',
      steps: ['Add the button only in browsers that support it.', 'Move the timer into the small window, and back when it closes.', 'Later: do the same for karaoke lyrics.'],
      care: 'Laptop only, in Chrome or Edge. Safari, Firefox and phones keep the normal timer.',
      video: 'JHwWUsMKYdk', by: 'Chrome for Developers', links: [['MDN: Document Picture-in-Picture', 'https://developer.mozilla.org/en-US/docs/Web/API/Document_Picture-in-Picture_API']] },
    { id: 'chromeai', kind: 'AI', size: 'Medium', name: 'AI for friends with no key and no set-up', line: 'Newer Chrome has its own small AI. LockInLah can use it for free.',
      what: 'Chrome on a laptop can download a small Google model once and then run it on the laptop itself. Pages can ask it to shorten text, translate, or answer a question. Nothing is sent out, and there is no key or limit.',
      see: 'A friend without LM Studio opens a note and taps “Shorten” or “Translate”, and it just works. Revi can also use it when no other AI is set up.',
      steps: ['Check if the browser has it. If not, change nothing.', 'Add Shorten and Translate to the file viewer first, because they are the safest.', 'Then add “Chrome’s own AI” to the AI list in Settings as a last choice.'],
      care: 'Shorten and Translate need Chrome 138 or newer. Free questions need Chrome 148. The first use downloads a big file, so the app must ask first. It is weaker than your Gemma 12B.',
      video: 'a08hMKfVG5s', by: 'Noor Mohammad', links: [['Chrome: built-in AI', 'https://developer.chrome.com/docs/ai/built-in-apis']] },
    { id: 'meaning', kind: 'AI', size: 'Big', name: 'Search notes by meaning', line: 'Type “why does my model memorise” and find your notes on overfitting.',
      what: 'Normal search needs the same words. A small model can turn each paragraph into numbers that describe its meaning, so close meanings sit near each other. Transformers.js runs that model inside the browser, so your notes stay on your device.',
      see: 'Ctrl K shows “Close matches” under the normal results. Revi also answers better, because it gets the right paragraph instead of the first one with the same word.',
      steps: ['Read the notes in the background once and keep the numbers on the device.', 'Update only files that changed.', 'Add the matches to Ctrl K, then to what Revi reads.'],
      care: 'The first run takes a few minutes and a download. Phones may be slow, so start with the laptop.',
      video: 'AvJGFsYpQdI', by: 'Supabase', links: [['Transformers.js v4', 'https://huggingface.co/blog/transformersjs-v4']] },
    { id: 'podcast', kind: 'AI', size: 'Big', name: 'Listen to your notes', line: 'Two voices talk through a note, like a short podcast for the bus.',
      what: 'Google’s NotebookLM made this popular. You can build it for free: Revi writes a short talk between two people from your note, and Kokoro, a small free voice model, reads it out inside the browser.',
      see: 'A “Listen” button on a note. It makes a 5-minute talk that you can play in the music bar, with the screen off.',
      steps: ['Ask Revi for a script, using only what is in the note.', 'Read each line with one of two voices, a piece at a time, so it starts quickly.', 'Save the sound on the device for later.'],
      care: 'The voices sound good but not perfect, and Singapore names may come out wrong. Make it on the laptop, then play it on the phone.',
      video: 'uT945Rh5sl8', by: 'Supabase', links: [['Try the Kokoro voice in your browser', 'https://huggingface.co/spaces/webml-community/kokoro-webgpu']] },
    { id: 'photo', kind: 'Study', size: 'Medium', name: 'Photo of a slide into a note', line: 'Snap a slide or the whiteboard and get text you can search and quiz.',
      what: 'You already read photos for the timetable. PaddleOCR, a newer free reader, also has a version that runs in the browser. It is made for messy photos, so it should cope better with slides.',
      see: 'Tap the camera in Notes, crop the photo, check the text, then Save. “Make a quiz from this” is one more tap.',
      steps: ['Try it on 10 real photos of your slides and compare it with the reader you have now.', 'If it is better, load it only when the camera is used.', 'Always show the text to check before saving.'],
      care: 'Printed text works well. Handwriting is still weak in every free reader I found, so don’t promise it.',
      links: [['PaddleOCR in the browser', 'https://www.paddleocr.ai/v3.6.0/en/version3.x/inference_deployment/cross_platform/browser.html']] },
    { id: 'voice', kind: 'AI', size: 'Medium', name: 'Talk to Revi without sending your voice out', line: 'Whisper turns speech into text on your own laptop.',
      what: 'The mic uses the browser’s own speech service today, and Chrome normally sends the sound to Google. Whisper is a free speech model that can run inside the page with Transformers.js, so the sound stays with you. It also handles accents and mixed languages better than many older tools.',
      see: 'The same mic button. Settings gets one choice: “Fast (browser)” or “Private (on this laptop)”.',
      steps: ['Load the small Whisper model only when Private is chosen.', 'Record until you stop talking, then turn it into text.', 'Fall back to the browser’s way if the laptop has no graphics support.'],
      care: 'It uses the graphics chip that Gemma also needs, so answers may start later while both run.',
      video: 'KnhppkY4gHs', by: 'Hugging Face', links: [['Whisper in the browser', 'https://github.com/xenova/whisper-web'], ['Transformers.js v4', 'https://huggingface.co/blog/transformersjs-v4']] },
    { id: 'smooth', kind: 'Design', size: 'Small', name: 'Pages that glide instead of jump', line: 'A quiz cover grows into the quiz page, like a phone app.',
      what: 'Browsers can now animate from one screen to the next by themselves. You name the part that should move, and the browser does the rest. It needs only a few lines and no library.',
      see: 'Tap a quiz cover and it slides into the quiz header. Back plays it in reverse. Anyone who turned animations off sees no change.',
      steps: ['Wrap the page change in one call.', 'Name the quiz cover, the note card and the game picture.', 'Keep it under a quarter of a second, and skip it for reduced motion.'],
      care: 'Keep it for two or three places. Moving everything is what makes a site feel like a template.',
      video: 'prAHP9miQDY', by: 'Builder', links: [['Chrome: smooth page changes', 'https://developer.chrome.com/docs/web-platform/view-transitions']] },
    { id: 'draft', kind: 'Coding', size: 'Small', name: 'Faster answers from your laptop AI', line: 'A tiny model guesses ahead and the big one only checks.',
      what: 'LM Studio calls this speculative decoding. A very small model writes the next few words, and the main model accepts or fixes them. The answer is the same as before, only quicker. Guides report about 20 to 50% faster, most of all for code.',
      see: 'Nothing new on screen. Revi just finishes long answers and code sooner.',
      steps: ['Download a tiny Gemma 3 model that fits your main one in LM Studio.', 'Pick it as the draft model and time ten questions with and without it.', 'If it wins, the app can ask for it in each request.'],
      care: 'It needs a little more memory, and your laptop has about 7 GB free while the 4B model runs. If the guesses are bad, it can be slower, so measure first.',
      video: 'XBUl6APOVy8', by: 'Auto Commit (which local models to run)', links: [['LM Studio: speculative decoding', 'https://lmstudio.ai/docs/app/advanced/speculative-decoding']] },
    { id: 'webmcp', kind: 'Coding', size: 'Medium', name: 'Let AI helpers use your site properly', line: 'Tell a browser AI: “Add my lab test on Friday”, and it does.',
      what: 'WebMCP is a new way for a page to list the things an AI helper may do on it. The helper then calls “add a test” directly, instead of guessing where to click. Chrome is trying it out now.',
      see: 'A helper in the browser can add a test, start a quiz or find a note for you. You still say yes before anything is saved.',
      steps: ['Pick three safe actions: add a test, start a quiz, find a note.', 'List them only when the browser supports it.', 'Ask before every change, and never offer delete.'],
      care: 'It is early and the names may still change. Good for learning and for a portfolio, but few friends could use it today.',
      links: [['Chrome: WebMCP', 'https://developer.chrome.com/docs/ai/webmcp'], ['The proposal on GitHub', 'https://github.com/webmachinelearning/webmcp']] },
    { id: 'agents', kind: 'Coding', size: 'Small', name: 'A free coding helper that uses your own model', line: 'OpenCode can edit the site using LM Studio, with no usage limit.',
      what: 'Free coding helpers such as OpenCode work in the terminal like Claude Code does. They can use the model already on your laptop, so small jobs do not use up a limit.',
      see: 'You keep Claude or ChatGPT for big changes, and use the free one for small text fixes and tidy-ups.',
      steps: ['Start the LM Studio server.', 'Point the helper at it, and open the LockInLah folder.', 'Give it one small job, then run the tests before you push.'],
      care: 'A 4B or 12B model makes more mistakes than Claude. Let it work on a copy, and always run the tests.',
      video: 'e2JqtCQZt-k', by: 'AI Coding Tools with G Channel', links: [['Video: LM Studio as a coding helper', 'https://www.youtube.com/watch?v=zAYQGSAn1a8']] }
  ];

  /* newer finds: `day` is the day the article or tool came out. The ones above were all checked on 25 Dec 2026. */
  IDEAS.push(
    { id: 'weight', day: '2026-12-24', kind: 'Coding', size: 'Small', name: 'A size limit for every page', line: 'A test that fails when the site gets too heavy for a phone.',
      what: 'Leo Wong measured every site they run against one rule: everything the browser loads must stay under 1 MB. One of their home pages was 6.1 MB without anyone noticing. A limit stops slow growth like that.',
      see: 'Nothing on the page. The checks on GitHub turn red when a change makes LockInLah much bigger, and name the file.',
      steps: ['Add up the size of index.html and each file it loads.', 'Write today’s sizes in a small list.', 'Fail the test when a file grows by more than 10%.'],
      care: 'LockInLah is a big app, so start from today’s size and not from 1 MB. The useful part is noticing when it grows.',
      links: [['Leo Wong: what a 1 MB budget forced me to change', 'https://dev.to/leo_wong_12555ba8c901c8ce/what-a-1-mb-page-weight-budget-actually-forced-me-to-change-55nk']] },
    { id: 'walkcards', day: '2026-12-24', kind: 'Study', size: 'Big', name: 'Find study cards on the way to school', line: 'Walk past a place and open a card pack hidden there.',
      what: 'Wikimile is a new walking game: Wikipedia articles are hidden at real places as cards, and you collect them by walking up to them. LockInLah already has a map and card packs, so a study version could join the two.',
      see: 'A few pins near you on the Direction Map. Get close, answer one question, and open a free pack.',
      steps: ['Pick a few places near the student each day, on the phone only.', 'Check the distance when they press “I am here”.', 'Give one quiz question, then one pack.'],
      care: 'It needs your location, so it must ask first and never save where you were. Keep it off roads and MRT tracks.',
      links: [['Wikimile', 'https://wikimile.com/']] },
    { id: 'datepick', day: '2026-12-23', kind: 'Design', size: 'Small', name: 'A date box that matches the app', line: 'Your own button, with the phone’s normal calendar behind it.',
      what: 'Date boxes look different in every browser and are hard to restyle. Browsers have a small command, showPicker(), that opens the normal calendar from any button you design.',
      see: 'In notes and tests, “Pick a date” is a clean LockInLah button that shows “Fri 16 Jan”. Pressing it opens the calendar you already know.',
      steps: ['Hide the plain date box but keep it for keyboards and screen readers.', 'Add a button that shows the date in words.', 'Call showPicker() when it is pressed.'],
      care: 'It only works from a real press, and very old browsers do not have it, so the plain box must still be there for them.',
      links: [['Parsa J: showPicker() replaced my date picker CSS', 'https://dev.to/parsajiravand/i-stopped-writing-custom-date-picker-css-showpicker-replaced-it-9p5'], ['How showPicker works (MDN)', 'https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/showPicker']] },
    { id: 'tinyvoice', day: '2026-12-22', kind: 'AI', size: 'Medium', name: 'A tiny voice for Revi', line: 'A clear voice in under 1 MB that runs in the browser.',
      what: 'MesmerTools shared a free voice made by shrinking Kokoro. Its main voice is one 930 kB file, and nine more, American and British, are about 5 MB each. It reads on your own device.',
      see: 'In Revi’s settings, “Which voice” has one more choice that sounds the same on your laptop, tablet and phone.',
      steps: ['Listen to it on their page and check its licence.', 'Load the voice only when it is picked, and keep it on the device.', 'Send Revi’s sentences to it, and use the old voice if it fails.'],
      care: 'English only. Test it on your phone first, because a slow phone may pause between sentences.',
      links: [['Try the voices', 'https://mesmer.tools/free-tools/tts-generator']] },
    { id: 'readalong', day: '2026-12-22', kind: 'Study', size: 'Medium', name: 'Notes that play like a film', line: 'Each sentence shows as a subtitle while it is read aloud.',
      what: 'Andrzej Stacherski added a “listen” player to a website with the voice already in the browser, then a full-screen mode where the sentence being read appears like a subtitle. It is two small scripts and nothing leaves the device.',
      see: 'A play button on a note, with speed and 15 seconds back. Full screen shows one big sentence at a time.',
      steps: ['Split the note into sentences and skip code.', 'Read them one by one, because Chrome cuts off long speech.', 'Show the sentence being read, big and centred.'],
      care: 'Phones stop the browser’s voice when the screen locks, so this is for reading along and not for a pocket.',
      links: [['Andrzej Stacherski: a read-aloud player with a cinema mode', 'https://dev.to/andrzej_stacherski/a-read-aloud-player-with-a-cinema-mode-in-two-small-scripts-and-no-library-g78']] },
    { id: 'icons', day: '2026-12-21', kind: 'Design', size: 'Small', name: 'Icons that move when you point at them', line: 'The bell rings and the timer ticks, only on hover.',
      what: 'Sway is a free set of 633 line icons by Suparva Baranwal. Each has its own short movement made with plain CSS, and it always ends where it started. The icons use the MIT licence, so you may use them.',
      see: 'Point at Reminders and the bell swings once. Everything stays still until you do.',
      steps: ['Choose five or six icons where movement helps, like the bell.', 'Copy only those, not the whole set.', 'Turn them off for people who asked for less motion.'],
      care: 'Phones have no hover, so it changes nothing there. Too many moving icons get annoying fast. Your purple Files icon stays as it is.',
      links: [['Suparva Baranwal: how I made 633 icons that animate', 'https://dev.to/suparva/how-i-made-633-icons-that-animate-on-hover-with-plain-css-434e']] },
    { id: 'worksheet', day: '2026-12-20', kind: 'Study', size: 'Small', name: 'Print a quiz as a worksheet', line: 'Questions on the first pages, answers on the last.',
      what: 'Miro, who makes a daily word puzzle, found that a child and some teachers liked paper more. The browser can print a clean sheet by itself, so no PDF tool is needed.',
      see: 'In a quiz, the menu has “Print”. You get 10 or 20 questions with space to write, and an answer page at the end.',
      steps: ['Make a plain page with the picked questions.', 'Add print rules so a question never splits across two pages.', 'Put the answers on their own last page.'],
      care: 'Check that code and pictures fit on A4 before sharing it.',
      links: [['Miro: printing a daily puzzle without leaking answers', 'https://dev.to/lengxuehx/printing-a-daily-puzzle-without-leaking-tomorrows-answers-2f51']] },
    { id: 'swipe', day: '2026-12-17', kind: 'Design', size: 'Small', name: 'Swipe through questions with your thumb', line: 'Left for next, right for back, and the page still scrolls.',
      what: 'BZDev wrote about cards you can swipe without breaking normal scrolling. The trick is one CSS line, touch-action: pan-y, which leaves up and down to the browser and gives sideways to the page.',
      see: 'On your phone, swipe left after answering to get the next question. The buttons stay for people who like them.',
      steps: ['Set touch-action: pan-y on the question card.', 'Wait until the finger clearly moves sideways before moving the card.', 'Do nothing when the finger starts on a button or on code that scrolls.'],
      care: 'Phones use a swipe from the screen edge for “back”, so ignore swipes that start there.',
      links: [['BZDev: swipeable cards without hijacking page scroll', 'https://dev.to/bzdevelopments/how-i-built-swipeable-cards-in-react-without-hijacking-page-scroll-3olo']] },
    { id: 'sky', day: '2026-12-16', kind: 'Design', size: 'Big', name: 'A calm live sky for the focus timer', line: 'Slow 3D clouds behind the countdown.',
      what: 'Cloud Lab draws soft 3D clouds in the browser as you watch, with your own light, wind and time of day. It uses WebGL 2, which most laptops and phones have.',
      see: 'Start a 25-minute timer in full screen and the sky slowly goes from morning to evening as the time runs out.',
      steps: ['Start with a simple sky picture that changes colour with the timer.', 'Add moving clouds only on laptops that are fast enough.', 'Stop drawing when the tab is hidden.'],
      care: 'Drawing clouds all the time drains the battery, so it must be a choice and never the default. Ask the maker before using any of their code.',
      links: [['Cloud Lab', 'https://cloud-lab-lovis.vercel.app']] }
  );
  Object.assign(PIC, {
    weight: pic('#e8e4da', T(40, 46, 'Page size', 13, '#171717', 700) + [['index.html', 200, '#2f6f52'], ['noema.js', 120, '#2f6f52'], ['new picture', 236, '#c0452c']].map(([t, w, c], i) => T(40, 76 + i * 34, t, 10) + R(40, 82 + i * 34, w, 10, c, 3)).join('') + `<path d="M252 60V164" stroke="#171717" stroke-width="2" stroke-dasharray="5 4"/>` + T(214, 52, 'Limit', 10, '#171717', 700)),
    walkcards: pic('#cfe0cf', `<path d="M-10 130C70 110 90 60 170 74S270 60 330 24" fill="none" stroke="#fff" stroke-width="16"/><path d="M96 -10V190M226 -10V190" stroke="#fff" stroke-width="8"/>` + [[70, 96, '#2d5fa8'], [170, 58, '#a14410'], [262, 34, '#6a3fb5']].map(([x, y, c]) => R(x - 14, y - 34, 28, 38, c, 4) + R(x - 9, y - 28, 18, 14, '#fff', 2) + `<path d="M${x - 5} ${y + 4}h10l-5 8z" fill="${c}"/>`).join('') + `<circle cx="130" cy="112" r="9" fill="#171717" stroke="#fff" stroke-width="3"/>`),
    datepick: pic('#d8d2ea', R(40, 24, 150, 36, '#fff', 8) + T(56, 47, 'Fri 16 Jan', 13, '#171717', 700) + R(40, 68, 190, 96, '#fff', 8) + Array.from({ length: 21 }, (_, i) => { const x = 54 + i % 7 * 25, y = 90 + (i / 7 | 0) * 26, on = i === 11; return (on ? R(x - 6, y - 15, 24, 22, '#6a3fb5', 5) : '') + T(x, y, i + 5, 11, on ? '#fff' : '#171717', on ? 700 : 500); }).join('')),
    tinyvoice: pic('#171717', Array.from({ length: 27 }, (_, i) => { const h = 14 + Math.abs(Math.sin(i * .9) * 62 * Math.sin(i / 27 * Math.PI)); return R(40 + i * 9, 84 - h / 2, 5, h.toFixed(1), i % 4 ? '#7fd8cf' : '#fff', 2.5); }).join('') + T(40, 152, 'Heart · 930 kB', 13, '#fff', 700)),
    readalong: pic('#26323f', `<circle cx="244" cy="54" r="24" fill="#f3d9a0"/><path d="M0 132L70 84l60 40 70-54 120 70v40H0z" fill="#3e5166"/>` + R(0, 128, 320, 52, '#0009', 0) + T(38, 158, 'Dropout switches off random neurons.', 13, '#fff', 700)),
    icons: pic('#f0e2c8', [80, 160, 240].map((x, i) => `<g transform="translate(${x} 88) rotate(${[-16, 0, 14][i]})" fill="none" stroke="#171717" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M-20 14h40c-6-6-7-12-7-20a13 13 0 0 0-26 0c0 8-1 14-7 20zM-5 22a5 5 0 0 0 10 0"/></g>`).join('')),
    worksheet: pic('#9db7c9', `<g transform="rotate(-4 120 90)">` + R(60, 16, 116, 156, '#fff', 3) + T(72, 40, 'EGX quiz', 12, '#171717', 700) + [58, 92, 126].map((y, i) => T(72, y, i + 1 + '.', 10) + R(86, y - 7, 76, 5, '#c9c9c4', 2) + R(86, y + 6, 76, 1.5, '#171717', 0)).join('') + `</g><g transform="rotate(5 230 100)">` + R(180, 36, 96, 124, '#fff', 3) + T(192, 58, 'Answers', 11, '#171717', 700) + T(192, 80, '1. B', 10) + T(192, 98, '2. D', 10) + T(192, 116, '3. A', 10) + '</g>'),
    swipe: pic('#d7e6f3', R(24, 34, 84, 112, '#b4cbe0', 10) + R(190, 34, 110, 112, '#fff', 10) + `<g transform="rotate(-6 130 90)">` + R(72, 24, 120, 132, '#fff', 12) + T(88, 54, 'What is recall?', 12, '#171717', 700) + [70, 94, 118].map((y, i) => R(88, y, 88, 18, i === 1 ? '#cfe6d6' : '#efefec', 5)).join('') + `</g><path d="M236 92h-44m12-12l-12 12 12 12" fill="none" stroke="#2d5fa8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`),
    sky: pic('#7fa3c7', `<g fill="#fff" opacity=".9"><circle cx="70" cy="140" r="38"/><circle cx="118" cy="150" r="46"/><circle cx="170" cy="146" r="34"/></g><g fill="#e8eef5"><circle cx="230" cy="154" r="40"/><circle cx="280" cy="144" r="46"/></g><circle cx="256" cy="44" r="18" fill="#ffe3a3"/>` + T(98, 84, '24:36', 42, '#fff', 700))
  });

  const ST = { part: 'picked', kind: 'All', open: '', topic: 'AI', y: 0, days: 4 };
  let root = null, run = 0;

  const css = `.idx{display:grid;gap:16px;min-width:0}.idx p{margin:0}.idx-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .idx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr));gap:24px 20px}.idx-day{display:grid;gap:10px;min-width:0}.idx-day h4{margin:8px 0 0;font-size:17px}#idx-fresh{display:grid;gap:18px}
  .idx-card{display:grid;gap:4px;align-content:start;text-align:left;background:none;border:0;padding:0;color:inherit;font:inherit;cursor:pointer;min-width:0}
  .idx-pic{display:block;border-radius:8px;overflow:hidden;aspect-ratio:16/9;margin-bottom:6px;background:var(--zone,#8882)}.idx-pic svg,.idx-pic img,.idx-pic iframe{display:block;width:100%;height:100%;border:0;object-fit:cover}
  .idx-card b{font-size:16px;line-height:1.3}.idx-card:hover b{text-decoration:underline;text-underline-offset:3px}.idx-card:focus-visible{outline:2px solid currentColor;outline-offset:4px;border-radius:8px}
  .idx-sub{color:var(--mut);font-size:14px;line-height:1.45}.idx-meta{color:var(--mut);font-size:13px}.idx-meta i{font-style:normal;color:var(--ink);font-weight:600}
  .idx-one{display:grid;gap:22px;max-width:720px}.idx-one h3{margin:0;font-size:25px;line-height:1.2;overflow-wrap:anywhere}.idx-one h4{margin:0 0 4px;font-size:15px}.idx-one ol{margin:0;padding-left:20px;display:grid;gap:5px}.idx-one .idx-pic{max-width:560px;margin:0}
  .idx-vid{position:relative;border:0;padding:0;cursor:pointer;width:100%}.idx-vid::after{content:'';position:absolute;inset:0;margin:auto;width:58px;height:58px;border-radius:50%;background:#171717 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='white'%3E%3Cpath d='M9 7v10l8-5z'/%3E%3C/svg%3E") center/30px no-repeat}
  .idx-list{display:grid}.idx-item{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 14px;padding:14px 0;border-top:1px solid var(--line);align-items:center}.idx-item:first-child{border-top:0}.idx-item a{color:inherit;font-weight:600;overflow-wrap:anywhere}.idx-item .idx-pic{grid-column:1/-1;max-width:420px;margin:4px 0 0}.idx-item .idx-tall{aspect-ratio:auto;height:560px;max-width:400px}
  .idx .btn,.idx .chip{min-height:44px}.idx-form{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}.idx-form input{min-width:0;width:100%;min-height:44px}
  @media(max-width:600px){.idx-item{grid-template-columns:minmax(0,1fr)}.idx-one h3{font-size:22px}.idx-form{grid-template-columns:1fr}}`;

  const btn = (act, label, more = '', cls = 'btn alt') => `<button type="button" class="${cls}" data-idx="${act}" ${more}>${label}</button>`;
  const chips = (act, list, on) => `<div class="idx-row" role="group">${list.map(x => `<button type="button" class="chip${x === on ? ' on' : ''}" aria-pressed="${x === on}" data-idx="${act}" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
  const vidBox = (id, title) => `<button type="button" class="idx-pic idx-vid" data-idx="play" data-v="${esc(id)}" aria-label="Play video: ${esc(title)}"><img src="https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer"></button>`;
  const out = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
  /* days: things are grouped under Today, Yesterday, then the date */
  const CHECKED = '2026-12-25', dayOf = d => { const x = d instanceof Date ? d : /^\d{4}-\d\d-\d\d$/.test(d) ? new Date(d + 'T00:00') : new Date(d); return isNaN(x) ? 0 : new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); };
  const dayName = t => { const n = Math.round((dayOf(new Date()) - t) / 864e5); return n === 0 ? 'Today' : n === 1 ? 'Yesterday' : new Date(t).toLocaleDateString('en-SG', { weekday: 'long', day: 'numeric', month: 'long' }); };
  const byDay = (list, day) => { const m = new Map(); list.forEach(x => { const t = dayOf(day(x)); if (t) m.set(t, [...(m.get(t) || []), x]); }); return [...m].sort((a, b) => b[0] - a[0]); };
  const say = t => { const s = root?.querySelector('#idx-say'); if (s) s.textContent = t; };

  function draw(focus) {
    if (!root) return;
    const d = read();
    const one = ST.part === 'picked' && IDEAS.find(x => x.id === ST.open);
    root.innerHTML = `<style>${css}</style><div class="idx">
      ${one ? '' : `<div class="project-strip analytics-nav" role="group" aria-label="Ideas">${[['picked', 'Picked for you'], ['fresh', 'Fresh'], ['links', 'My links' + (d.l.length ? ` ${d.l.length}` : '')]].map(([k, t]) => `<button type="button" class="chip${ST.part === k ? ' on' : ''}" aria-pressed="${ST.part === k}" data-idx="part" data-v="${k}">${t}</button>`).join('')}</div>`}
      <div id="idx-body">${one ? drawOne(one, d) : ST.part === 'picked' ? drawPicked(d) : ST.part === 'fresh' ? drawFresh() : drawLinks(d)}</div>
      <p id="idx-say" class="idx-meta" role="status" aria-live="polite"></p></div>`;
    if (ST.part === 'fresh') loadFresh();
    if (focus) root.querySelector(focus)?.focus({ preventScroll: true });
    document.querySelector('[data-ana-tab=ideas]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function drawPicked(d) {
    const marked = IDEAS.filter(x => d.m[x.id] === 'want').length;
    const kinds = ['All', ...KINDS, ...(marked ? ['Wanted'] : [])];
    if (!kinds.includes(ST.kind)) ST.kind = 'All';
    const order = { want: 0, undefined: 1, later: 2, no: 3 };
    const list = IDEAS.filter(x => ST.kind === 'All' || (ST.kind === 'Wanted' ? d.m[x.id] === 'want' : x.kind === ST.kind)).sort((a, b) => order[d.m[a.id]] - order[d.m[b.id]]);
    return `<div class="idx"><p class="idx-sub">Free tools and tricks that would suit LockInLah, newest first. Open one to see how it works and how it would be built. For new things every day, open Fresh.</p>
      ${chips('kind', kinds, ST.kind)}
      ${byDay(list, x => x.day || CHECKED).map(([t, l]) => `<section class="idx-day"><h4>${dayName(t)}</h4><div class="idx-grid">${l.map(x => `<button type="button" class="idx-card" data-idx="open" data-v="${x.id}"><span class="idx-pic">${PIC[x.id]}</span><b>${esc(x.name)}</b><span class="idx-sub">${esc(x.line)}</span><span class="idx-meta">${x.kind} · ${x.size} job${d.m[x.id] ? ` · <i>${MARKS.find(m => m[0] === d.m[x.id])?.[1] || ''}</i>` : ''}</span></button>`).join('')}</div></section>`).join('')}</div>`;
  }

  function drawOne(x, d) {
    return `<article class="idx-one">
      <div>${btn('back', '‹ All ideas')}</div>
      <div><h3 tabindex="-1">${esc(x.name)}</h3><p class="idx-sub" style="margin-top:6px">${esc(x.line)}</p><p class="idx-meta" style="margin-top:6px">${x.kind} · ${x.size} job · free · ${x.day ? 'came out ' + dayName(dayOf(x.day)).replace(/^(?:To|Ye)/, c => c.toLowerCase()) : 'checked on 25 Dec 2026'}</p></div>
      <div class="idx-pic">${PIC[x.id]}</div>
      <section><h4>What it is</h4><p>${esc(x.what)}</p></section>
      <section><h4>What you would see</h4><p>${esc(x.see)}</p></section>
      <section><h4>How it would be built</h4><ol>${x.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></section>
      <section><h4>Good to know</h4><p>${esc(x.care)}</p></section>
      ${x.video ? `<section><h4>Video</h4>${vidBox(x.video, x.name)}<p class="idx-meta" style="margin-top:6px">By ${esc(x.by)}. It loads from YouTube when you press play.</p></section>` : `<section><h4>Video</h4><p>${out('https://www.youtube.com/results?search_query=' + encodeURIComponent(x.name + ' web app'), 'Look for one on YouTube')}</p></section>`}
      <section><h4>Read more</h4><p class="idx-row" style="gap:8px 18px">${x.links.map(([t, u]) => out(u, t)).join('')}</p></section>
      <div class="idx-row" role="group" aria-label="What do you think?">${MARKS.map(([k, t]) => `<button type="button" class="chip${d.m[x.id] === k ? ' on' : ''}" aria-pressed="${d.m[x.id] === k}" data-idx="mark" data-v="${k}">${t}</button>`).join('')}</div>
      <div class="idx-row">${btn('ask', 'Ask Revi about it', '', 'btn')}${btn('copy', 'Copy as a request')}</div></article>`;
  }

  /* Fresh: three free public lists that need no key, the last two weeks sorted into days. Kept for an hour so the lists are not asked again and again. */
  const TOPICS = { AI: ['AI', 'ai', 'topic:llm', 100], Coding: ['Show HN', 'javascript', 'language:javascript', 60], Design: ['design', 'css', 'topic:css', 15], Study: ['learning', 'learning', 'topic:education', 15] };
  const TAGS = { AI: 'aitools', Coding: 'webdeveloper', Design: 'webdesign', Study: 'studytips' };
  const drawFresh = () => `<div class="idx"><p class="idx-sub">The last two weeks from Hacker News, DEV and GitHub, day by day. Instagram does not let websites search it, so use the button to look there and paste what you like in My links.</p>
      ${chips('topic', Object.keys(TOPICS), ST.topic)}
      <div class="idx-row" style="gap:6px 18px">${out(`https://www.youtube.com/results?search_query=${encodeURIComponent('new ' + ST.topic + ' tools for websites 2026')}`, 'Look on YouTube')}${out(`https://www.instagram.com/explore/tags/${TAGS[ST.topic]}/`, 'Look on Instagram')}${out(`https://news.google.com/search?q=${encodeURIComponent(ST.topic === 'AI' ? 'new AI tools' : ST.topic + ' web tools')}`, 'Look in the news')}</div>
      <div id="idx-fresh"><p class="idx-meta">Loading…</p></div></div>`;

  async function getJSON(url) {
    const stop = AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined;
    const r = await fetch(url, { signal: stop, referrerPolicy: 'no-referrer' });
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  }
  async function fresh(topic) {
    const k = 'idx-days-' + topic;
    try { const c = JSON.parse(sessionStorage.getItem(k)); if (c && Date.now() - c.at < 36e5) return c.v; } catch {}
    const [hn, dev, gh, min] = TOPICS[topic], from = Math.floor(Date.now() / 1000) - 14 * 86400, day = new Date(from * 1000).toISOString().slice(0, 10);
    const got = await Promise.allSettled([
      getJSON(`https://hn.algolia.com/api/v1/search_by_date?tags=story&hitsPerPage=80&restrictSearchableAttributes=title&typoTolerance=false&query=${encodeURIComponent(hn)}&numericFilters=${encodeURIComponent(`created_at_i>${from},points>${min}`)}`).then(j => j.hits.map(h => ({ t: h.title, u: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`, s: 'Hacker News', n: `${h.points} points`, r: h.points, d: h.created_at }))),
      getJSON(`https://dev.to/api/articles?tag=${dev}&top=14&per_page=60`).then(j => j.map(a => ({ t: a.title, x: a.description, u: a.url, s: 'DEV', n: `${a.positive_reactions_count} likes`, r: a.positive_reactions_count, d: a.published_at }))),
      getJSON(`https://api.github.com/search/repositories?q=${encodeURIComponent(`${gh} created:>${day}`)}&sort=stars&per_page=40`).then(j => j.items.map(g => ({ t: g.name, x: g.description, u: g.html_url, s: 'GitHub', n: `${g.stargazers_count} stars`, r: g.stargazers_count, d: g.created_at })))
    ]);
    const lists = got.map(g => g.status === 'fulfilled' ? g.value.filter(i => i.t && /^https:\/\//.test(i.u || '')) : []);
    const v = { items: [], missing: ['Hacker News', 'DEV', 'GitHub'].filter((_, i) => got[i].status !== 'fulfilled') };
    /* each day: the best of each list in turn, eight at most */
    const days = lists.map(l => new Map(byDay(l, x => x.d)));
    for (const t of [...new Set(days.flatMap(m => [...m.keys()]))].sort((a, b) => b - a)) {
      const each = days.map(m => (m.get(t) || []).sort((a, b) => b.r - a.r)), pick = [];
      for (let i = 0; i < 8; i++) for (const l of each) if (l[i] && pick.length < 8 && !pick.some(p => p.u === l[i].u)) pick.push(l[i]);
      v.items.push(...pick);
    }
    if (v.items.length && !v.missing.length) try { sessionStorage.setItem(k, JSON.stringify({ at: Date.now(), v })); } catch {}
    return v;
  }
  const ago = d => { const n = Math.floor((Date.now() - new Date(d)) / 864e5); return !(n >= 0) ? '' : n === 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`; };
  const short = (s, n = 160) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s; };
  let FRESH = [];
  async function loadFresh() {
    const id = ++run, topic = ST.topic, v = await fresh(topic).catch(() => ({ items: [], missing: ['all three lists'] }));
    const box = root?.querySelector('#idx-fresh');
    if (id !== run || !box || ST.part !== 'fresh') return;
    FRESH = v.items;
    const days = byDay(v.items, x => x.d), have = new Set(read().l.map(x => x.u));
    box.innerHTML = (v.missing.length ? `<p class="idx-meta">Could not reach ${esc(v.missing.join(' and '))}. ${btn('again', 'Try again')}</p>` : '')
      + (v.items.length ? days.slice(0, ST.days).map(([t, l]) => `<section class="idx-day"><h4>${dayName(t)}</h4><div class="idx-list">${l.map(x => { const i = v.items.indexOf(x); return `<div class="idx-item"><div>${out(x.u, short(x.t, 120))}${x.x ? `<p class="idx-sub">${esc(short(x.x))}</p>` : ''}<p class="idx-meta">${esc([x.s, x.n].filter(Boolean).join(' · '))}</p></div><div class="idx-row">${btn('keep', have.has(x.u) ? 'Saved' : 'Save', `data-v="${i}" ${have.has(x.u) ? 'disabled' : ''}`)}${btn('askfresh', 'Ask Revi', `data-v="${i}"`)}</div></div>`; }).join('')}</div></section>`).join('') + (days.length > ST.days ? `<div>${btn('older', 'Show earlier days')}</div>` : '') : v.missing.length ? '' : '<p class="idx-meta">Nothing new in the last two weeks.</p>');
  }

  /* My links */
  const ytId = u => { try { const x = new URL(u), h = x.hostname.replace(/^(www|m|music)\./, ''); const id = h === 'youtu.be' ? x.pathname.slice(1) : h === 'youtube.com' ? (x.searchParams.get('v') || (x.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/) || [])[1]) : ''; return /^[\w-]{11}$/.test(id || '') ? id : ''; } catch { return ''; } };
  const igPath = u => { try { const x = new URL(u); return /(^|\.)instagram\.com$/.test(x.hostname) ? (x.pathname.match(/\/(p|reel|reels|tv)\/([\w-]+)/) || []).slice(1, 3).join('/').replace(/^reels/, 'reel') : ''; } catch { return ''; } };
  const site = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  const drawLinks = d => `<div class="idx"><p class="idx-sub">Saw something good on Instagram, YouTube or a website? Paste the link here to keep it. Links sync to your other devices.</p>
      <form class="idx-form" data-idx-form><input type="url" id="idx-url" inputmode="url" placeholder="Paste a link" aria-label="Link" autocomplete="off" required>${`<button type="submit" class="btn">Save link</button>`}</form>
      <div class="idx-list">${d.l.length ? d.l.map((x, i) => `<div class="idx-item"><div>${out(x.u, x.t || site(x.u))}<p class="idx-meta">${esc([site(x.u), ago(x.at)].filter(Boolean).join(' · '))}</p></div><div class="idx-row">${igPath(x.u) ? btn('post', 'Show post', `data-v="${i}"`) : ''}${btn('asklink', 'Ask Revi', `data-v="${i}"`)}${btn('drop', 'Remove', `data-v="${i}"`)}</div>${ytId(x.u) ? vidBox(ytId(x.u), x.t || 'video') : ''}</div>`).join('') : '<p class="idx-meta">No links yet.</p>'}</div></div>`;
  async function addLink(raw, title) {
    let u; try { u = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : 'https://' + raw.trim()); } catch {}
    if (!u || !/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) return say('That is not a link. Copy it from the address bar and try again.');
    u.protocol = 'https:'; u.username = u.password = '';
    ['igsh', 'igshid', 'si', 'fbclid', 'utm_source', 'utm_medium', 'utm_campaign'].forEach(k => u.searchParams.delete(k));
    const d = read(), url = u.href;
    if (d.l.some(x => x.u === url)) return say('You already saved that one.');
    d.l.unshift({ u: url, t: short(title || '', 120), at: Date.now() }); d.l = d.l.slice(0, 100); write(d);
    if (ST.part === 'links') draw('#idx-url'); say('Saved.');
    if (title || !ytId(url)) return;
    try { const j = await getJSON('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + ytId(url))); const n = read(), row = n.l.find(x => x.u === url); if (row && !row.t && j.title) { row.t = short(j.title, 120); write(n); if (ST.part === 'links' && !root?.querySelector('iframe') && !root?.querySelector('#idx-url')?.value) draw(); } } catch {}
  }

  /* puts the question in Revi's box; you press Send yourself */
  function askRevi(text) {
    const pan = document.getElementById('chatpanel');
    if (!pan || pan.hidden) document.getElementById('chatfab')?.click();
    const box = document.getElementById('askin');
    if (!box || document.getElementById('chatpanel')?.hidden) return say('Open Revi first, then try again.');
    box.value = text; box.dispatchEvent(new Event('input', { bubbles: true })); box.focus({ preventScroll: true });
    say('Your question is in Revi’s box. Press Send when you are ready.');
  }
  const request = x => `Please add this to LockInLah: ${x.name}.\n\nWhat I want to see: ${x.see}\n\nSteps:\n${x.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\nBe careful: ${x.care}\n\nSources: ${x.links.map(l => l[1]).join(' , ')}\n\nUse free tools only. Test it on a laptop and a phone before you push.`;

  function frame(el, src, title, tall) {
    const box = document.createElement('div'); box.className = 'idx-pic' + (tall ? ' idx-tall' : '');
    const f = document.createElement('iframe'); f.src = src; f.title = title; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    box.append(f); return box;
  }
  function click(e) {
    const b = e.target.closest('[data-idx]'); if (!b || !root.contains(b)) return;
    const v = b.dataset.v, act = b.dataset.idx;
    if (act === 'part') { ST.part = v; ST.open = ''; run++; draw(`[data-idx=part][data-v=${v}]`); }
    else if (act === 'kind') { ST.kind = v; draw(`[data-idx=kind][data-v=${v}]`); }
    else if (act === 'older') { ST.days += 4; const y = scrollY; loadFresh().then(() => scrollTo(0, y)); }
    else if (act === 'topic') { ST.topic = v; ST.days = 4; draw(`[data-idx=topic][data-v=${v}]`); }
    else if (act === 'open') { ST.y = scrollY; ST.open = v; draw('.idx-one h3'); scrollTo(0, 0); }
    else if (act === 'back') { const o = ST.open; ST.open = ''; draw(`[data-idx=open][data-v=${o}]`); scrollTo(0, ST.y); }
    else if (act === 'mark') { const d = read(); if (d.m[ST.open] === v) delete d.m[ST.open]; else d.m[ST.open] = v; write(d); const y = scrollY; draw(`[data-idx=mark][data-v=${v}]`); scrollTo(0, y); }
    else if (act === 'play') b.replaceWith(frame(b, `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}?autoplay=1&rel=0`, 'Video'));
    else if (act === 'ask') { const x = IDEAS.find(i => i.id === ST.open); askRevi(`Explain this idea simply and tell me if it is worth adding to my study site: ${x.name}. ${x.what}`); }
    else if (act === 'copy') navigator.clipboard?.writeText(request(IDEAS.find(i => i.id === ST.open))).then(() => { b.textContent = 'Copied'; setTimeout(() => { if (b.isConnected) b.textContent = 'Copy as a request'; }, 1800); say('Copied. Paste it to Claude or ChatGPT.'); }, () => say('Your browser blocked copying.'));
    else if (act === 'again') { b.disabled = true; loadFresh(); }
    else if (act === 'keep') { addLink(FRESH[v].u, FRESH[v].t); b.textContent = 'Saved'; b.disabled = true; const t = root.querySelector('[data-idx=part][data-v=links]'); if (t) t.textContent = `My links ${read().l.length}`; }
    else if (act === 'askfresh') { const x = FRESH[v]; askRevi(`What could this do for my study site LockInLah, and is it worth it? "${x.t}"${x.x ? ': ' + short(x.x, 300) : ''} (${x.u})`); }
    else if (act === 'asklink') { const x = read().l[v]; askRevi(`What could this do for my study site LockInLah? ${x.t ? `"${x.t}" ` : ''}${x.u}`); }
    else if (act === 'post') b.closest('.idx-item').append(frame(b, `https://www.instagram.com/${igPath(read().l[v].u)}/embed`, 'Instagram post', true)), b.disabled = true;
    else if (act === 'drop') { const d = read(), [gone] = d.l.splice(v, 1); write(d); draw('#idx-url'); const s = root.querySelector('#idx-say'); s.innerHTML = `Removed. ${btn('undo', 'Undo')}`; ST.gone = [gone, +v]; }
    else if (act === 'undo' && ST.gone) { const d = read(); d.l.splice(ST.gone[1], 0, ST.gone[0]); ST.gone = null; write(d); draw('#idx-url'); say('Back again.'); }
  }

  window.ideasMount = function (el) {
    root = el;
    if (!el.dataset.idx0) { el.dataset.idx0 = '1'; el.addEventListener('error', e => { if (e.target.matches?.('.idx-vid img')) e.target.remove(); }, true); el.addEventListener('click', click); el.addEventListener('submit', e => { if (!e.target.matches('[data-idx-form]')) return; e.preventDefault(); addLink(el.querySelector('#idx-url').value); }); }
    draw();
  };
})();
