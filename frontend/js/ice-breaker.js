/* LockInLah - Ice Breaker. Seven small games for a new class or project group, played on one phone or laptop.
   Names, scores and the bingo card stay on this device. Loaded only when the page opens. */
(function () {
  const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'rq-ice', L = s => s.split('|');
  const GAMES = {
    online: ['Play online', 'Everyone on their own phone, 2 to 20 people', '#151b2e', '#fff'],
    ask: ['Questions', 'Take turns to answer one', '#2d5fa8', '#fff'], rather: ['Would you rather', 'Pick a side, then say why', '#c9512f', '#fff'],
    lies: ['Two truths and a lie', 'Write three, the group finds the lie', '#75384f', '#fff', '2 truths, 1 lie'], likely: ['Most likely to', 'Count to three and point', '#1d7378', '#fff'],
    quick: ['Name three', 'Five seconds on the clock', '#e2ad27', '#171717'], bingo: ['People bingo', 'Find someone who fits each box', '#2f6b4f', '#fff'],
    never: ['Never have I ever', 'Put a finger down if you have. Last one left wins', '#7b3fa8', '#fff'],
    teams: ['Pick and split', 'Who goes first, and random groups', '#26395f', '#fff']
  };
  const NEVER = L('missed a bus stop because I was on my phone|eaten a whole pizza alone|fallen asleep in class|sent a message to the wrong chat|forgotten my own password twice in one day|sung loudly in the shower|cried at a movie|been on TV|stayed up all night to finish homework|lost my phone in my own room|pretended to know a song|laughed so hard I cried|cut my own hair|walked into a glass door|forgotten a friend\'s name right after meeting them|said "you too" when it made no sense|been to another country alone|cooked something that set off the alarm|won a prize in a lucky draw|waved back at someone who was waving at someone else|binge-watched a whole series in one weekend|eaten durian|run for a bus and still missed it|called a teacher "Mum" or "Dad"|broken a bone|been stuck in a lift');
  const ASK = {
    easy: ['Easy', L('What is your go-to order at the canteen?|What song have you played most this week?|What do you do on the train or bus?|Morning person or night owl?|What is the last show you finished?|Which app do you open first every day?|What is your comfort food?|If today was a free day, what would you do?|What is a small thing that always makes you happy?|What hobby would you like to start?|Which place in Singapore do you like most?|What was your favourite game as a child?|Bubble tea: what do you order, and how sweet?|What was the best thing about your week?')],
    school: ['School', L('Why did you pick this course?|Which module are you most curious about?|What is one thing you do well in group work?|What is one thing you want help with in group work?|How do you like to get messages: chat, call or face to face?|What time of day do you study best?|What was your best project so far, and why?|What is your trick for a deadline?|Which skill do you want to have by graduation?|What makes a good teammate?|What is the most useful tip a senior gave you?|If you could add one module to the course, what would it be?')],
    silly: ['Silly', L('Which cartoon character would be the best class rep?|You get one superpower, but only on Mondays. Which one?|What would your autobiography be called?|Your pet can talk for one minute. What does it say?|What is the strangest food mix you enjoy?|You must wear one colour forever. Which one?|What is the worst name for a study group?|If you were a kitchen tool, which one would you be?|You are now a teacher. What is your first rule?|What would you do with 500 rubber ducks?|Which emoji sums up your week?|What is your most useless talent?')],
    deep: ['Get to know', L('Who has helped you most, and how?|What is something you are proud of?|What is a mistake that taught you a lot?|What do people often get wrong about you?|What would you tell yourself from three years ago?|What does a good friend do?|What are you looking forward to?|What is something new you tried this year?|What do you do to calm down on a hard day?|If money did not matter, what would you work as?|What is a habit you are trying to build?|What is the kindest thing someone did for you?')]
  };
  const RATHER = [['Always be 10 minutes early', 'Always be 10 minutes late'], ['Never use social media again', 'Never watch a show again'], ['Study alone in silence', 'Study with friends and music'], ['Present first', 'Present last'], ['Have free food forever', 'Have free travel forever'], ['Speak every language', 'Play every instrument'], ['Only eat spicy food', 'Never eat spicy food'], ['One long exam', 'Five short tests'], ['Live by the beach', 'Live in the city centre'], ['Read minds', 'Be invisible'], ['Do all the slides', 'Do all the talking'], ['Give up rice', 'Give up noodles'], ['Fly', 'Stop time'], ['Have a robot that cleans', 'Have a robot that cooks'], ['Wake up at 5 am every day', 'Sleep at 3 am every day'], ['Go back to primary school for a week', 'Skip ahead ten years for a week'], ['Only text', 'Only call'], ['Win a gold medal', 'Win a cooking show'], ['Always have full phone battery', 'Always have fast internet'], ['Online lessons', 'Lessons in class'], ['Be the funniest person in class', 'Be the smartest person in class'], ['Lose your wallet', 'Lose your phone'], ['Camp in the rain', 'Walk home in the sun'], ['Have a week with no homework', 'Have a month with no group projects'], ['Know how every film ends', 'Never see the ending'], ['Eat dessert first', 'Never eat dessert'], ['Be a famous singer', 'Be a famous inventor'], ['Take the stairs for a year', 'Take cold showers for a year']];
  const LIKELY = L('finish the project first|fall asleep in a lecture|become famous|forget a deadline|start a business|win a cooking show|bring snacks for everyone|laugh at the wrong time|run a marathon|know every answer in a quiz|get lost in their own school|have a secret talent|reply after three days|send the longest voice message|stay calm in a crisis|make friends with a stranger|buy something they do not need|sing in public|survive a week without a phone|become a teacher|be early for everything|have 100 tabs open|adopt five cats|travel to the most countries|fix a computer by hitting it|write a book|remember every birthday|make the best slides');
  const QUICK = L('bubble tea shops|things in your bag|MRT stations on the red line|Singapore dishes|cartoon characters|apps with a blue icon|words that start with Z|sports with a ball|things you do before bed|countries in Asia|ice cream flavours|things in a classroom|animals with stripes|films with a number in the name|excuses for being late|board games|fruits with a big seed|things that are round|songs from this year|jobs with a uniform|things you can fold|languages|things colder than you|school subjects|superheroes|things at a hawker centre|ways to say hello|breakfast foods|musical instruments|things you charge');
  const BINGO = L('Has a pet|Speaks three languages|Plays an instrument|Has the same birthday month as you|Takes more than an hour to get here|Likes durian|Has never broken a bone|Can cook a full meal|Has a part-time job|Woke up before 6 am today|Has more than two siblings|Watches anime|Plays a sport every week|Has been to Japan|Is left-handed|Does not drink coffee|Can swim|Has read a book this month|Is wearing black|Knows how to code|Has a plant at home|Likes the same music as you|Has met a famous person|Can whistle loudly|Prefers tea|Has over 50 unread chats');
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, S = Object.assign({ names: [], topic: 'easy', secs: 5, card: null, size: 3 }, read());
  if (!Array.isArray(S.names)) S.names = []; if (!ASK[S.topic]) S.topic = 'easy'; if (!Array.isArray(S.card?.b) || S.card.b.length !== 16) S.card = null;
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  let fingers = {}, game = '', turn = 0, card = null, votes = [0, 0], score = {}, lie = null, clock = null, left = 0, groups = null, picked = '', people = false;
  const mix = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* ---------- endless cards ----------
     New cards come from a free question site (truthordarebot.xyz, family-friendly ones only), mixed with the lists above.
     Cards already shown are remembered on this device, so the same one does not come back soon. */
  const API = { ask: 'truth', rather: 'wyr', likely: 'paranoia', never: 'nhie' }, SEEN = 'rq-ice-seen';
  const NOPE = /\b(sex|sexy|naked|nude|drunk|alcohol|beer|vodka|wine|drugs?|weed|kiss(ed)?|boyfriend|girlfriend|crush|dating|date|hook ?up|porn|strip|cheat(ed)?|virgin|vomit|poop\w*|pee\w*|snort\w*|toilet|underwear|bra|ex|religion|politics?|die|death|kill)\b/i;
  const seen = new Set((() => { try { return JSON.parse(localStorage.getItem(SEEN)) || []; } catch { return []; } })());
  const keyOf = c => (Array.isArray(c) ? c.join(' / ') : String(c)).toLowerCase();
  const saw = c => { seen.add(keyOf(c)); while (seen.size > 3000) seen.delete(seen.values().next().value); clearTimeout(saw.t); saw.t = setTimeout(() => { try { localStorage.setItem(SEEN, JSON.stringify([...seen])); } catch {} }, 400); };
  const fresh = {}, filling = {}; let netDown = 0;
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  function shape(kind, q) {
    q = String(q || '').replace(/\s+/g, ' ').trim(); if (!q || q.length > 130 || NOPE.test(q)) return null;
    if (kind === 'rather') { const m = q.match(/^(?:wyr|would you rather)\s+(.+?)\s+or\s+(.+?)[?.!]*$/i); return m && m[1].length < 70 && m[2].length < 70 ? [cap(m[1]), cap(m[2])] : null; }
    if (kind === 'likely') { const m = q.match(/most likely to\s+(.+?)[?.!]*$/i); return m ? m[1] : null; }
    if (kind === 'never') { const t = q.replace(/^never have i ever\s*/i, '').replace(/[.?!]+$/, ''); return t && t !== q ? t : null; }
    return /\?$/.test(q) ? q : null;
  }
  async function fill(kind) {
    if (!API[kind] || filling[kind] || Date.now() < netDown) return; filling[kind] = true;
    const got = await Promise.all(Array.from({ length: 8 }, () => fetch(`https://api.truthordarebot.xyz/v1/${API[kind]}?rating=pg`, { credentials: 'omit', signal: AbortSignal.timeout(8000) }).then(r => r.ok ? r.json() : null).catch(() => null)));
    filling[kind] = false; const l = fresh[kind] ||= [];
    if (got.every(x => !x)) { netDown = Date.now() + 60000; return; } // the site is busy or offline: use the built-in cards for a minute
    for (const g of got) { const c = shape(kind, g?.question); if (c && !seen.has(keyOf(c)) && !l.some(x => keyOf(x) === keyOf(c))) l.push(c); }
  }
  const decks = {}, deal = (name, all, kind) => {
    const net = fresh[kind] || []; if (kind && net.length < 5) void fill(kind);
    decks[name] = (decks[name] || []).filter(x => !seen.has(keyOf(x))); if (!decks[name].length) decks[name] = mix(all).filter(x => !seen.has(keyOf(x)));
    let c;
    if (net.length && (!decks[name].length || Math.random() < .65)) c = net.shift();
    else if (decks[name].length) c = decks[name].pop();
    else { all.forEach(x => seen.delete(keyOf(x))); decks[name] = mix(all).filter(x => keyOf(x) !== keyOf(card ?? '')); c = decks[name].pop() ?? all[0]; } // every built-in card was used: start the list again
    saw(c); return c;
  };
  const who = () => S.names.length ? S.names[turn % S.names.length] : '', stop = () => { clearInterval(clock); clock = null; };
  const beep = (f, ms) => { try { const c = beep.c ||= new AudioContext(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.12, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + ms / 1000); o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + ms / 1000); } catch {} };
  const btn = (a, t, alt, v) => `<button type="button" class="btn${alt ? ' alt' : ''}" data-ib="${a}"${v == null ? '' : ` data-v="${esc(v)}"`}>${t}</button>`;
  const big = (t, top, g = game) => `<div class="ib-card" style="background:${GAMES[g][2]};color:${GAMES[g][3]}">${top ? `<small>${esc(top)}</small>` : ''}<p>${esc(t)}</p></div>`;
  const chips = (a, on, l) => `<div class="project-strip" role="group">${l.map(([v, t]) => `<button type="button" class="chip${String(v) === String(on) ? ' on' : ''}" data-ib="${a}" data-v="${v}" aria-pressed="${String(v) === String(on)}">${t}</button>`).join('')}</div>`;
  const tally = () => { const l = Object.entries(score).filter(([n, k]) => k && S.names.includes(n)).sort((a, b) => b[1] - a[1]); return l.length ? `<p class="ib-tally">${l.map(([n, k]) => `<span><b>${esc(n)}</b> ${k}</span>`).join('')}</p>` : ''; };

  /* ---------- the names ---------- */
  function namesBox() {
    if (!people && S.names.length) return `<div class="ib-names"><span><b>${S.names.length} player${S.names.length > 1 ? 's' : ''}</b> ${S.names.map(esc).join(', ')}</span>${btn('people', 'Change', 1)}</div>`;
    return `<form class="ib-people" id="ib-people"><label for="ib-name">Who is playing? <small>Optional. It keeps turns and scores.</small></label><div class="row"><input id="ib-name" maxlength="200" autocomplete="off" placeholder="Type a name, or a few with commas"><button type="submit" class="btn">Add</button></div>
      ${S.names.length ? `<div class="ib-chips">${S.names.map((n, i) => `<button type="button" class="chip" data-ib="drop" data-v="${i}" aria-label="Remove ${esc(n)}">${esc(n)} <span aria-hidden="true">×</span></button>`).join('')}</div>${btn('people', 'Done', 1)}` : ''}</form>`;
  }
  function addNames(t) {
    const seen = new Set(S.names.map(n => n.toLowerCase()));
    for (const x of t.split(/[,\n;]+/)) { const n = x.trim().replace(/\s+/g, ' ').slice(0, 20); if (n && !seen.has(n.toLowerCase()) && S.names.length < 40) { seen.add(n.toLowerCase()); S.names.push(n); } }
    groups = null; keep(); people = true; draw(); $('ib-name')?.focus();
  }

  /* ---------- the games ---------- */
  const VIEW = {
    ask: () => { card ??= deal('ask-' + S.topic, ASK[S.topic][1], S.topic === 'school' ? '' : 'ask'); return chips('topic', S.topic, Object.entries(ASK).map(([k, v]) => [k, v[0]])) + big(card, who() && who() + ', your turn') + `<div class="ib-go">${btn('next', S.names.length ? 'Next person' : 'Next question')}${btn('skip', S.names.length ? 'Swap question' : 'Skip', 1)}</div>`; },
    rather: () => {
      card ??= deal('rather', RATHER, 'rather'); const n = votes[0] + votes[1], pc = i => n ? Math.round(votes[i] / n * 100) : 0;
      return `<p class="ib-hint">Would you rather… Each person taps one.</p><div class="ib-two">${card.map((t, i) => `<button type="button" data-ib="vote" data-v="${i}" style="background:${i ? '#26395f' : '#c9512f'}"><b>${esc(t)}</b><span>${n ? `${votes[i]} vote${votes[i] === 1 ? '' : 's'}, ${pc(i)}%` : 'Tap to vote'}</span><i style="width:${pc(i)}%"></i></button>`).join('')}</div><div class="ib-go">${btn('next', 'Next one')}${n ? btn('clear', 'Clear votes', 1) : ''}</div>`;
    },
    lies: () => {
      const name = who();
      if (!lie) return `<form id="ib-lies" class="ib-form"><p class="ib-hint">${name ? `Pass it to <b>${esc(name)}</b>. ` : ''}Write three things about you. Mark the one that is a lie, and do not let anyone see.</p>${[0, 1, 2].map(i => `<div class="ib-lie"><input id="ib-l${i}" maxlength="90" autocomplete="off" placeholder="${['I have been on TV', 'I can juggle', 'I have never eaten sushi'][i]}" aria-label="Thing ${i + 1}"><label><input type="radio" name="ib-lie" value="${i}"> Lie</label></div>`).join('')}<p class="ib-err" id="ib-err" role="alert"></p><div class="ib-go"><button type="submit" class="btn">Hide it and start</button></div></form>`;
      return `<p class="ib-hint">${name ? `One of these about <b>${esc(name)}</b> is a lie. ` : 'One of these is a lie. '}Talk about it, then tap your answer.</p><div class="ib-three">${lie.l.map((x, i) => `<button type="button" data-ib="guess" data-v="${i}" ${lie.g == null ? '' : 'disabled'} class="${lie.g == null ? '' : x.lie ? 'lie' : 'true'}${lie.g === i ? ' mine' : ''}"><b>${esc(x.t)}</b>${lie.g == null ? '' : `<span>${x.lie ? 'The lie' : 'True'}</span>`}</button>`).join('')}</div>${lie.g == null ? '' : `<p class="ib-say" role="status">${lie.l[lie.g].lie ? 'You found the lie.' : 'Fooled! It was the other one.'}</p><div class="ib-go">${btn('next', 'Next person')}</div>`}`;
    },
    likely: () => { card ??= deal('likely', LIKELY, 'likely'); return big('Who is most likely to ' + card + '?', 'Count to three, then everyone points') + (S.names.length ? `<p class="ib-hint">Who got the most fingers?</p><div class="ib-chips">${S.names.map(n => `<button type="button" class="chip" data-ib="crown" data-v="${esc(n)}">${esc(n)}</button>`).join('')}</div>${tally()}` : '') + `<div class="ib-go">${btn('next', S.names.length ? 'Skip' : 'Next one', S.names.length)}</div>`; },
    quick: () => {
      card ??= deal('quick', QUICK);
      return chips('secs', S.secs, [[5, '5 seconds'], [8, '8 seconds'], [12, '12 seconds']]) + (clock ? big('Name three ' + card, who()) : left < 0 ? big('Time is up: three ' + card, who()) : big(who() ? who() + ', get ready' : 'Get ready', 'The topic shows when you press Start')) +
        (clock ? `<div class="ib-time" role="timer"><b id="ib-left">${left}</b><i id="ib-bar"></i></div>` : '') + `<div class="ib-go">${clock || left < 0 ? btn('got', 'Got three') + btn('slow', 'Too slow', 1) : btn('start', 'Start')}</div>${tally()}`;
    },
    bingo: () => {
      if (!S.card) { S.card = { b: mix(BINGO).slice(0, 16).map(t => [t, '']) }; keep(); }
      const b = S.card.b, L4 = [0, 1, 2, 3], lines = [...L4.map(r => L4.map(c => r * 4 + c)), ...L4.map(c => L4.map(r => r * 4 + c)), [0, 5, 10, 15], [3, 6, 9, 12]].filter(l => l.every(i => b[i][1])), won = new Set(lines.flat()), n = b.filter(x => x[1]).length;
      return `<p class="ib-hint">Walk around and ask. Tap a box to write who it is. Four in a line wins.</p>${lines.length ? `<p class="ib-win" role="status">Bingo! ${lines.length > 1 ? lines.length + ' lines' : ''}</p>` : ''}<div class="ib-bingo">${b.map(([t, w], i) => `<button type="button" data-ib="box" data-v="${i}" class="${w ? 'on' : ''}${won.has(i) ? ' won' : ''}"><span>${esc(t)}</span>${w ? `<b>${esc(w)}</b>` : ''}</button>`).join('')}</div><div class="ib-go"><span class="ib-hint">${n} of 16 found</span>${btn('newcard', 'New card', 1)}</div>`;
    },
    never: () => {
      card ??= deal('never', NEVER, 'never'); const f = n => fingers[n] ?? 5, alive = S.names.filter(n => f(n) > 0), won = S.names.length > 1 && alive.length === 1 ? alive[0] : '';
      if (won && !never.done) { never.done = true; setTimeout(confetti, 50); }
      return big('Never have I ever ' + card, 'Put a finger down if you have') + (won ? `<p class="ib-win" role="status">${esc(won)} wins!</p>` : '') + (S.names.length ? `<p class="ib-hint">Tap everyone who has done it. Five fingers each.</p><div class="ib-chips ib-fingers">${S.names.map(n => `<button type="button" class="chip${f(n) ? '' : ' out'}" data-ib="finger" data-v="${esc(n)}"${f(n) && !won ? '' : ' disabled'}>${esc(n)} <i aria-label="${f(n)} fingers left">${'●'.repeat(f(n))}${'○'.repeat(5 - f(n))}</i></button>`).join('')}</div>` : '<p class="ib-hint">Add names above to keep count of fingers.</p>')
        + `<div class="ib-go">${won ? btn('fingers', 'Play again') : btn('next', 'Next one')}${!won && Object.keys(fingers).length ? btn('fingers', 'Reset fingers', 1) : ''}</div>`;
    },
    online: () => onlineView(),
    teams: () => {
      if (S.names.length < 2) return '<p class="ib-hint">Add at least two names above, then you can pick a person or split everyone into groups.</p>';
      const sizes = [2, 3, 4, 5, 6].filter(n => n < S.names.length); if (!sizes.includes(S.size)) S.size = sizes.at(-1) || 2;
      return `<section><div class="ib-card ib-pick" style="background:${GAMES.teams[2]};color:#fff"><small>First up</small><p id="ib-picked">${esc(picked || 'Press the button')}</p></div><div class="ib-go">${btn('pick', picked ? 'Pick again' : 'Pick a person')}</div></section>
        ${sizes.length ? `<section><h3>Groups of</h3>${chips('size', S.size, sizes.map(n => [n, n]))}<div class="ib-go">${btn('split', groups ? 'Mix again' : 'Make groups', !groups ? 0 : 1)}${groups ? btn('copy', 'Copy', 1) : ''}</div>${groups ? `<div class="ib-groups">${groups.map((g, i) => `<div style="background:${['#2d5fa8', '#c9512f', '#2f6b4f', '#75384f', '#1d7378', '#26395f', '#8a5a2b', '#5b4a8c'][i % 8]}"><small>Group ${i + 1}</small><b>${g.map(esc).join('<br>')}</b></div>`).join('')}</div>` : ''}<p id="ib-said" class="ib-hint" role="status"></p></section>` : ''}`;
    }
  };
  function draw() {
    const root = $('app'); if (!root) return;
    const head = game ? `<button type="button" class="backbtn" data-ib="home" title="All games" aria-label="Back to all Ice Breaker games"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>${GAMES[game][4] || GAMES[game][0]}</h2>` : '<h2>Ice Breaker</h2>';
    root.innerHTML = `<div class="gm-page ib-page" id="ice-breaker"><header class="dashboard-head gm-head">${head}</header>${game === 'online' || game === 'bingo' || (game && game !== 'teams' && game !== 'never' && !S.names.length) ? '' : namesBox()}
      ${game ? `<div class="ib-play">${VIEW[game]()}</div>` : `<p class="ib-hint">For a new class or project group. Play on this one screen, or online with each person on their own phone. New cards keep coming from the internet.</p><div class="ib-games">${Object.entries(GAMES).map(([k, [n, d, c, ink]]) => `<button type="button" data-ib="open" data-v="${k}" style="background:${c};color:${ink}"><b>${n}</b><span>${d}</span></button>`).join('')}</div>`}</div>`;
    const p = $('ice-breaker'); p.addEventListener('click', tap); p.addEventListener('submit', send);
    if (clock) bar();
  }
  const bar = () => { const b = $('ib-bar'); if (b) { b.style.animation = `ib-run ${left}s linear forwards`; } };
  const next = moved => { stop(); left = 0; card = null; votes = [0, 0]; lie = null; if (moved) turn++; draw(); };
  function start() {
    left = S.secs; beep(660, 120); clock = setInterval(() => {
      if (!$('ice-breaker') || game !== 'quick') return stop();
      left--; const x = $('ib-left'); if (left > 0) { if (x) x.textContent = left; beep(520, 70); return; }
      stop(); left = -1; beep(220, 500); try { navigator.vibrate?.(300); } catch {} draw();
    }, 1000); draw();
  }
  function send(e) {
    e.preventDefault();
    if (e.target.id === 'ib-join') return void join($('ib-code').value, $('ib-me').value);
    if (e.target.id === 'ib-people') { const v = $('ib-name').value; if (v.trim()) addNames(v); return; }
    const t = [0, 1, 2].map(i => $('ib-l' + i).value.trim()), r = e.target.querySelector('[name=ib-lie]:checked');
    if (t.some(x => !x)) return void ($('ib-err').textContent = 'Write all three first.'); if (!r) return void ($('ib-err').textContent = 'Mark which one is the lie.');
    lie = { l: mix(t.map((x, i) => ({ t: x, lie: i === +r.value }))), g: null }; draw();
  }
  function tap(e) {
    const b = e.target.closest('[data-ib]'); if (!b) return; const a = b.dataset.ib, v = b.dataset.v;
    if (a === 'open') { game = v; people = false; next(); window.scrollTo(0, 0); }
    else if (a === 'home') { e.preventDefault(); e.stopPropagation(); stop(); if (ON.code) leaveRoom(true); game = ''; people = false; draw(); window.scrollTo(0, 0); }
    else if (a === 'finger') { fingers[v] = Math.max(0, (fingers[v] ?? 5) - 1); beep(fingers[v] ? 440 : 200, 120); draw(); }
    else if (a === 'fingers') { fingers = {}; never.done = false; next(); }
    else if (a === 'ogame') { ON.pickGame = v; draw(); }
    else if (a === 'host') void host();
    else if (a === 'ostart' || a === 'onext') hostNext();
    else if (a === 'oreveal') reveal();
    else if (a === 'opick') pickOnline(ON.room?.game === 'likely' ? v : +v);
    else if (a === 'react') react(v);
    else if (a === 'share') share();
    else if (a === 'leave') { leaveRoom(true); game = 'online'; draw(); }
    else if (a === 'people') { people = !people; draw(); if (people) $('ib-name')?.focus(); }
    else if (a === 'drop') { S.names.splice(+v, 1); groups = null; keep(); draw(); }
    else if (a === 'topic') { S.topic = v; keep(); next(); }
    else if (a === 'secs') { S.secs = +v; keep(); next(); }
    else if (a === 'next') next(true); else if (a === 'skip') next();
    else if (a === 'vote') { votes[+v]++; draw(); } else if (a === 'clear') { votes = [0, 0]; draw(); }
    else if (a === 'guess') { lie.g = +v; draw(); }
    else if (a === 'crown') { score[v] = (score[v] || 0) + 1; next(); }
    else if (a === 'start') start();
    else if (a === 'got') { if (who()) score[who()] = (score[who()] || 0) + 1; next(true); } else if (a === 'slow') next(true);
    else if (a === 'box') { const x = S.card.b[+v]; window.askText(x[0], 'Who is it? Leave it empty to clear the box.', x[1], 'Save', n => { x[1] = String(n || '').trim().slice(0, 20); keep(); if ($('ice-breaker')) draw(); }, true, 20); }
    else if (a === 'newcard') { const go = () => { S.card = null; keep(); draw(); }; if (S.card.b.some(x => x[1])) window.showModal('Start a new card?', '<p>The names on this card will be cleared.</p>', 'New card', go); else go(); }
    else if (a === 'size') { S.size = +v; groups = null; keep(); draw(); }
    else if (a === 'pick') { let i = 0; const l = mix(S.names), end = l.find(n => n !== picked) || l[0], t = $('ib-picked'); b.disabled = true; const run = setInterval(() => { if (!t.isConnected) return clearInterval(run); if (i++ < 12) t.textContent = l[i % l.length]; else { clearInterval(run); picked = end; draw(); } }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 70); }
    else if (a === 'split') { const l = mix(S.names), n = Math.max(1, Math.round(l.length / S.size)); groups = Array.from({ length: n }, () => []); l.forEach((x, i) => groups[i % n].push(x)); draw(); }
    else if (a === 'copy') { const t = groups.map((g, i) => `Group ${i + 1}: ${g.join(', ')}`).join('\n'); navigator.clipboard?.writeText(t).then(() => { $('ib-said').textContent = 'Copied.'; }, () => window.tellUser?.('Copy this', t)); }
  }
  /* ---------- fun bits ---------- */
  const never = { done: false };
  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = document.createElement('div'); box.className = 'ib-confetti'; box.setAttribute('aria-hidden', 'true');
    const cols = ['#e5484d', '#f5b82e', '#2d5fa8', '#22c55e', '#a855f7', '#ec4899'];
    for (let i = 0; i < 70; i++) { const s = document.createElement('i'); s.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % cols.length]};animation-delay:${Math.random() * .5}s;animation-duration:${1.6 + Math.random() * 1.4}s;transform:rotate(${Math.random() * 360}deg)`; box.appendChild(s); }
    document.body.appendChild(box); setTimeout(() => box.remove(), 3600);
  }
  function floatEmoji(e) {
    const s = document.createElement('span'); s.className = 'ib-float'; s.textContent = e; s.setAttribute('aria-hidden', 'true');
    s.style.left = 10 + Math.random() * 80 + '%'; document.body.appendChild(s); setTimeout(() => s.remove(), 2600);
  }

  /* ---------- online: everyone on their own phone ----------
     iceRooms/{CODE} holds the card, the round and the scores; only the host changes it.
     iceRooms/{CODE}/players/{uid} holds each person's name, answer and last reaction; only that person changes it. */
  const ON = { code: '', host: false, room: null, players: {}, stop: [], err: '', busy: false, name: '', pickGame: 'rather', shown: {} };
  const ONLINE_GAMES = ['rather', 'likely', 'never', 'ask'];
  const fx = () => window.SY?.fs && window.SY?.db ? window.SY : null, me = () => window.SY?.user || null, canHost = () => !!(fx() && me() && !me().isAnonymous);
  const myName = () => ON.name || String(me()?.displayName || '').split(' ')[0].slice(0, 20) || S.names[0] || '';
  const roomRef = c => fx().fs.doc(fx().db, 'iceRooms', c), playerRef = (c, u) => fx().fs.doc(fx().db, 'iceRooms', c, 'players', u);
  const plist = () => Object.entries(ON.players).sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
  const redraw = () => { if ($('ice-breaker') && game === 'online' && !document.activeElement?.matches?.('#ice-breaker input')) draw(); };
  const denied = e => e?.code === 'permission-denied' ? 'Online games are not switched on yet: the site owner needs to publish the new database rules.' : '';
  function leaveRoom(drop) {
    ON.stop.forEach(f => { try { f(); } catch {} }); ON.stop = []; const c = ON.code, u = me()?.uid;
    if (drop && c && u && fx()) { if (ON.host) fx().fs.updateDoc(roomRef(c), { phase: 'end' }).catch(() => {}); else fx().fs.deleteDoc(playerRef(c, u)).catch(() => {}); }
    Object.assign(ON, { code: '', host: false, room: null, players: {}, err: '', shown: {} });
  }
  function listen(c) {
    const { fs, db } = fx();
    ON.stop.push(fs.onSnapshot(roomRef(c), s => { if (!s.exists()) { leaveRoom(); ON.err = 'That game has ended.'; return redraw(); } const was = ON.room?.phase; ON.room = s.data(); if (ON.room.phase === 'show' && was === 'pick') beep(660, 150); hostTick(); redraw(); }, () => { ON.err = 'Lost the connection to the game.'; redraw(); }));
    ON.stop.push(fs.onSnapshot(fs.collection(db, 'iceRooms', c, 'players'), q => {
      const old = ON.players; ON.players = {}; q.forEach(d => { ON.players[d.id] = d.data(); });
      for (const [u, p] of Object.entries(ON.players)) if (p.react?.at && p.react.at !== old[u]?.react?.at && Date.now() - p.react.at < 8000) floatEmoji(p.react.e);
      hostTick(); redraw();
    }));
  }
  async function host() {
    if (!canHost()) { ON.err = 'Sign in with Google to host a game.'; return draw(); }
    const { fs } = fx(), A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', c = Array.from({ length: 5 }, () => A[Math.floor(Math.random() * A.length)]).join('');
    ON.busy = true; draw();
    try {
      await fs.setDoc(roomRef(c), { host: me().uid, hostName: myName() || 'Host', game: ON.pickGame, phase: 'lobby', round: 0, card: '', turn: '', score: {}, expiresAt: fs.Timestamp.fromMillis(Date.now() + 20 * 3600e3) });
      await fs.setDoc(playerRef(c, me().uid), { name: myName() || 'Host', pick: null, round: 0, react: null, at: Date.now() });
      ON.code = c; ON.host = true; ON.err = ''; listen(c);
    } catch (e) { ON.err = denied(e) || 'Could not make a game. Check your connection.'; }
    ON.busy = false; draw();
  }
  async function join(code, name) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); name = String(name || '').trim().replace(/\s+/g, ' ').slice(0, 20);
    if (!fx() || !me()) { ON.err = 'Sign in first to play online.'; return draw(); }
    if (code.length !== 5) { ON.err = 'The game code has 5 letters.'; return draw(); } if (!name) { ON.err = 'Type your name.'; return draw(); }
    ON.busy = true; draw();
    try {
      const s = await fx().fs.getDoc(roomRef(code)); if (!s.exists() || s.data().phase === 'end') throw { mine: 'No game with that code. Check it with the host.' };
      ON.name = name; await fx().fs.setDoc(playerRef(code, me().uid), { name, pick: null, round: 0, react: null, at: Date.now() });
      ON.code = code; ON.host = s.data().host === me().uid; ON.err = ''; listen(code);
    } catch (e) { ON.err = e?.mine || denied(e) || 'Could not join. Check the code and your connection.'; }
    ON.busy = false; draw();
  }
  const hostSet = patch => fx().fs.updateDoc(roomRef(ON.code), patch).catch(e => { ON.err = denied(e) || 'Could not update the game.'; redraw(); });
  const onlineCard = g => g === 'rather' ? deal('rather', RATHER, 'rather') : g === 'likely' ? deal('likely', LIKELY, 'likely') : g === 'never' ? deal('never', NEVER, 'never') : deal('ask-online', [...ASK.easy[1], ...ASK.silly[1], ...ASK.deep[1]], 'ask');
  function hostNext() {
    const r = ON.room; if (!ON.host || !r) return; const l = plist(), round = r.round + 1, score = { ...(r.score || {}) };
    if (r.game === 'never') l.forEach(([u]) => { if (score[u] == null) score[u] = 5; });
    card = onlineCard(r.game); hostSet({ round, card, phase: 'pick', turn: r.game === 'ask' && l.length ? l[(round - 1) % l.length][0] : '', score });
  }
  function hostTick() {
    const r = ON.room; if (!ON.host || !r || r.phase !== 'pick' || r.game === 'ask' || ON.shown[r.round]) return;
    const l = plist().filter(([u]) => r.game !== 'never' || (r.score?.[u] ?? 5) > 0); if (l.length > 1 && l.every(([, p]) => p.round === r.round && p.pick != null)) reveal();
  }
  function reveal() {
    const r = ON.room; if (!ON.host || !r || ON.shown[r.round]) return; ON.shown[r.round] = 1;
    const l = plist().filter(([, p]) => p.round === r.round && p.pick != null), score = { ...(r.score || {}) };
    if (r.game === 'rather') { const n = [0, 0]; l.forEach(([, p]) => n[p.pick]++); if (n[0] !== n[1]) { const w = n[0] > n[1] ? 0 : 1; l.forEach(([u, p]) => { if (p.pick === w) score[u] = (score[u] || 0) + 1; }); } }
    else if (r.game === 'likely') { const n = {}; l.forEach(([, p]) => { n[p.pick] = (n[p.pick] || 0) + 1; }); const top = Math.max(0, ...Object.values(n)); Object.entries(n).forEach(([u, k]) => { if (k === top && ON.players[u]) score[u] = (score[u] || 0) + 1; }); }
    else if (r.game === 'never') l.forEach(([u, p]) => { if (p.pick === 1) score[u] = Math.max(0, (score[u] ?? 5) - 1); });
    hostSet({ phase: 'show', score });
  }
  function pickOnline(v) { const r = ON.room; if (!r || r.phase !== 'pick') return; ON.players[me().uid] = { ...ON.players[me().uid], pick: v, round: r.round }; draw(); fx().fs.updateDoc(playerRef(ON.code, me().uid), { pick: v, round: r.round }).catch(() => { ON.err = 'Could not send your answer.'; redraw(); }); }
  function react(e) { if (!ON.code) return; floatEmoji(e); fx().fs.updateDoc(playerRef(ON.code, me().uid), { react: { e, at: Date.now() } }).catch(() => {}); }
  function share() {
    const t = `Join my Ice Breaker game on LockInLah: ${location.origin + location.pathname} → Games → Ice Breaker → Play online. Code: ${ON.code}`;
    if (navigator.share) navigator.share({ text: t }).catch(() => {}); else navigator.clipboard?.writeText(t).then(() => window.tellUser?.('Copied', 'Send it to your friends.'), () => window.tellUser?.('Send this', t));
  }
  function onlineView() {
    const err = ON.err ? `<p class="ib-err" role="alert">${esc(ON.err)}</p>` : '';
    if (!ON.code) return `${err}<div class="ib-on-grid">
      <section class="card ib-on-box"><h3>Host a game</h3><p class="ib-hint">You get a code. Friends type it on their own phone.</p>${chips('ogame', ON.pickGame, ONLINE_GAMES.map(k => [k, GAMES[k][0]]))}<div class="ib-go">${canHost() ? btn('host', ON.busy ? 'Making…' : 'Make a game') : '<span class="ib-hint">Sign in with Google to host.</span>'}</div></section>
      <form class="card ib-on-box" id="ib-join"><h3>Join a game</h3><input id="ib-code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Game code" aria-label="Game code"><input id="ib-me" maxlength="20" autocomplete="off" placeholder="Your name" aria-label="Your name" value="${esc(myName())}"><div class="ib-go"><button type="submit" class="btn"${ON.busy ? ' disabled' : ''}>Join</button></div></form></div>`;
    const r = ON.room; if (!r) return '<p class="ib-hint">Connecting…</p>';
    const l = plist(), mine = ON.players[me()?.uid], show = r.phase === 'show', picked = mine && mine.round === r.round ? mine.pick : null;
    const lives = u => r.score?.[u] ?? 5, outNow = r.game === 'never' && r.round && lives(me()?.uid) <= 0;
    const top = `<div class="ib-on-code"><span>Game code</span><b>${esc(ON.code)}</b>${ON.host ? btn('share', 'Invite', 1) : ''}${btn('leave', ON.host ? 'End game' : 'Leave', 1)}</div>`;
    const board = `<div class="ib-on-board">${l.map(([u, p]) => `<span class="${r.phase === 'pick' && p.round === r.round && p.pick != null ? 'in' : ''}${u === me()?.uid ? ' me' : ''}"><b>${esc(p.name)}</b>${r.round ? `<i>${r.game === 'never' ? '●'.repeat(lives(u)) || 'out' : (r.score?.[u] || 0)}</i>` : ''}</span>`).join('')}</div>`;
    const reacts = `<div class="ib-react" role="group" aria-label="Send a reaction">${['😂', '😮', '🔥', '👏', '💀', '🥹'].map(e => `<button type="button" data-ib="react" data-v="${e}" aria-label="Send ${e}">${e}</button>`).join('')}</div>`;
    if (r.phase === 'end') { const best = l.filter(([u]) => r.score?.[u] != null).sort((a, b) => (r.score[b[0]] || 0) - (r.score[a[0]] || 0)); return `<p class="ib-hint">The game has ended.</p>${best.length ? `<p class="ib-win">${esc(best[0][1].name)} wins!</p>` : ''}${board}<div class="ib-go">${btn('leave', 'Back')}</div>`; }
    if (r.phase === 'lobby') return `${top}${err}<p class="ib-hint">${l.length} in the game. ${ON.host ? 'Start when everyone is in.' : 'Waiting for the host to start…'}</p>${board}${ON.host ? `<div class="ib-go">${l.length >= 2 ? btn('ostart', 'Start') : '<span class="ib-hint">Waiting for at least one more person.</span>'}</div>` : ''}${reacts}`;
    const who = v => l.filter(([, p]) => p.round === r.round && p.pick === v).map(([, p]) => esc(p.name)), done = l.filter(([, p]) => p.round === r.round && p.pick != null).length;
    let body = '';
    if (r.game === 'rather') body = `<p class="ib-hint">Would you rather…${show ? ' The bigger side gets a point.' : ''}</p><div class="ib-two">${(r.card || []).map((t, i) => `<button type="button" data-ib="opick" data-v="${i}" class="${picked === i ? 'me' : ''}" style="background:${i ? '#26395f' : '#c9512f'}"${show ? ' disabled' : ''}><b>${esc(t)}</b><span>${show ? who(i).join(', ') || 'Nobody' : picked === i ? 'Your pick' : 'Tap to pick'}</span></button>`).join('')}</div>`;
    else if (r.game === 'likely') body = big('Who is most likely to ' + r.card + '?', show ? 'Most votes gets a point' : 'Vote on your phone', 'likely') + `<div class="ib-chips ib-vote">${l.map(([u, p]) => `<button type="button" class="chip${picked === u ? ' on' : ''}" data-ib="opick" data-v="${esc(u)}"${show ? ' disabled' : ''}>${esc(p.name)}${show ? ` <i>${who(u).length}</i>` : ''}</button>`).join('')}</div>`;
    else if (r.game === 'never') body = big('Never have I ever ' + r.card, show ? 'Who has done it' : outNow ? 'You are out. Watch the rest!' : 'Be honest', 'never') + (show ? `<p class="ib-hint"><b>Have:</b> ${who(1).join(', ') || 'Nobody'}<br><b>Never:</b> ${who(0).join(', ') || 'Nobody'}</p>` : outNow ? '' : `<div class="ib-two">${[[1, 'I have', '#c9512f'], [0, 'Never', '#26395f']].map(([v, t, c]) => `<button type="button" data-ib="opick" data-v="${v}" class="${picked === v ? 'me' : ''}" style="background:${c}"><b>${t}</b><span>${picked === v ? 'Sent' : 'Tap'}</span></button>`).join('')}</div>`);
    else body = big(r.card, (ON.players[r.turn]?.name || 'Someone') + (r.turn === me()?.uid ? ', it is you! Answer out loud' : ' answers out loud'), 'ask');
    const foot = ON.host ? (show || r.game === 'ask' ? btn('onext', 'Next card') : `${btn('oreveal', 'Show results', 1)}<span class="ib-hint">${done} of ${l.length} answered</span>`) : `<span class="ib-hint">${show ? 'Waiting for the host…' : picked != null ? 'Waiting for the others…' : r.game === 'ask' ? 'Listen, then react!' : ''}</span>`;
    return `${top}${err}<p class="ib-round">Card ${r.round}</p>${body}<div class="ib-go">${foot}</div>${reacts}${board}`;
  }

  window.iceBreakerMount = () => { stop(); if (ON.code) leaveRoom(true); game = ''; people = false; draw(); ['rather', 'likely', 'ask', 'never'].forEach((k, i) => setTimeout(() => fill(k), i * 400)); };
})();
