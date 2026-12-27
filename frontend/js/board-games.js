/* LockInLah - Board Games: Connect 4 and Tic-tac-toe for 2 to 4 players on one device.
   Each seat is a person or the computer. Names and wins stay on this device. Loaded only when the page opens. */
(function () {
  const KEY = 'rq-board-games', esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const COL = ['#ef4444', '#facc15', '#14b8a6', '#a855f7'], MARK = ['✕', '◯', '△', '□'], DEF = ['Red', 'Yellow', 'Teal', 'Purple'];
  /* board size and how many in a row win, by game and number of players */
  const SIZE = { c4: { 2: [7, 6, 4], 3: [9, 7, 4], 4: [10, 8, 4] }, ttt: { 2: [3, 3, 3], 3: [5, 5, 3], 4: [6, 6, 3] } };
  const NAME = { c4: 'Connect 4', ttt: 'Tic-tac-toe', cc: 'Colour Clash', poker: 'Poker', tycoon: 'Island Tycoon', mystery: 'Mystery Manor', bowling: 'Bowling', pool: 'Pool', tt: 'Table Tennis', soccer: 'Table Soccer', hockey: 'Air Hockey' };
  const GROUPS = [['Board', ['c4', 'ttt', 'tycoon', 'mystery']], ['Cards', ['cc', 'poker']], ['Sports', ['bowling', 'pool', 'tt', 'soccer', 'hockey']]];
  const TGS = ['cc', 'poker', 'tycoon', 'mystery', 'bowling', 'pool', 'tt', 'soccer', 'hockey'], isTG = g => TGS.includes(g);
  const RULE = {
    cc: 'Match the top card by colour or number. Skip, Reverse and +2 change the turn, Wild cards pick a new colour. First to play all their cards wins.',
    poker: "Texas Hold'em. Everyone starts with 1000 chips. Make the best 5-card hand from your 2 cards and the 5 shared cards. Blinds go up every 8 hands. The last player with chips wins.",
    tycoon: 'Roll, move round Singapore, buy places and collect rent. Own every place of one colour to build houses. The last player with money wins, or end early and the richest wins.',
    mystery: 'Someone did it, with something, somewhere. On your turn ask about a person, a thing and a place, and another player secretly shows you one card. Accuse when you are sure: a wrong guess puts you out.',
    bowling: 'Ten frames each. Press on the lane where you want the ball, then swipe up. Strikes and spares score bonus points.',
    pool: '8-ball for 2 players. Pull back from the white ball and let go. Pot all your solids or stripes, then the black 8. Potting the white gives the other player the ball.',
    tt: 'For 2 players. Move your bat left and right (drag, or the arrow keys; the top player uses A and D). First to 11, win by 2.',
    soccer: 'Table football for 2. Drag left and right to slide your rods, tap (or Up / W) to swing them and kick. Bottom player uses the arrow keys, top player A D W. First to 5 goals.',
    hockey: 'Air hockey for 2. Move your mallet in your half to hit the puck into the other goal (drag, or the arrow keys; the top player uses W A S D). First to 5 goals.'
  };
  const SPORT = ['bowling', 'pool', 'tt', 'soccer', 'hockey'], TWO = ['pool', 'tt', 'soccer', 'hockey'];
  const modOf = g => SPORT.includes(g) ? 'sportGames' : 'tableGames', TGo = () => window[G?.mod || modOf(S.game)], N = () => TWO.includes(S.game) ? 2 : S.n;
  const tgLoad = {};
  const loadTG = m => tgLoad[m] || (tgLoad[m] = new Promise((ok, no) => { if (window[m]) return ok(); const s = document.createElement('script'); s.src = `./frontend/js/${m === 'sportGames' ? 'sport-games.js?v=2' : 'table-games.js?v=2'}`; s.onload = ok; s.onerror = () => { delete tgLoad[m]; no(); }; document.head.appendChild(s); }));
  const onView = () => ['board-games', 'sports'].includes(window.VIEW), sportsMode = () => window.VIEW === 'sports';
  const tgStop = () => { window.tableGames?.stop(); window.sportGames?.stop(); };
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const S = Object.assign({ game: 'c4', n: 2, cpu: [false, true, true, true], names: ['', '', '', ''], wins: {} }, read());
  if (!SIZE[S.game] && !isTG(S.game)) S.game = 'c4'; if (![2, 3, 4].includes(S.n)) S.n = 2;
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  let G = null, timer = 0, root = null, setup = true, hover = -1;
  const who = i => S.names[i]?.trim() || (S.cpu[i] ? 'Computer ' + (i + 1) : DEF[i]);

  function start() {
    if (isTG(S.game)) {
      clearTimeout(timer); tgStop(); const first = (G?.first ?? -1) + 1;
      const mod = modOf(S.game);
      return loadTG(mod).then(() => {
        G = { tg: true, mod, hist: [], won: -1, full: false, first, cells: [] };
        window[mod].start(S.game, { n: N(), cpu: S.cpu.slice(0, N()), first, who, redraw: draw, visible: () => onView() && !setup, win: i => { const id = who(i); S.wins[id] = (S.wins[id] || 0) + 1; keep(); } });
      }).catch(() => { setup = true; draw(); });
    }
    const [w, h, k] = SIZE[S.game][S.n];
    clearTimeout(timer);
    G = { w, h, k, cells: Array(w * h).fill(-1), turn: 0, last: -1, won: -1, line: [], full: false, hist: [], first: (G?.first ?? -1) + 1 };
    G.turn = G.first % S.n; draw(); next();
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= G.w || y >= G.h) ? -2 : G.cells[y * G.w + x];
  /* the cell a move lands in: Connect 4 drops to the lowest empty row */
  const land = m => { if (S.game === 'ttt') return G.cells[m] === -1 ? m : -1; for (let y = G.h - 1; y >= 0; y--) if (G.cells[y * G.w + m] === -1) return y * G.w + m; return -1; };
  const moves = () => S.game === 'ttt' ? G.cells.map((c, i) => c === -1 ? i : -1).filter(i => i >= 0) : [...Array(G.w).keys()].filter(x => G.cells[x] === -1);
  const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
  function lineAt(i, p) {
    const x = i % G.w, y = (i / G.w) | 0;
    for (const [dx, dy] of DIRS) {
      const l = [i];
      for (const s of [1, -1]) for (let t = 1; at(x + dx * t * s, y + dy * t * s) === p; t++) l.push((y + dy * t * s) * G.w + x + dx * t * s);
      if (l.length >= G.k) return l;
    }
    return null;
  }
  /* would player p win by taking cell i? */
  const wins = (i, p) => { G.cells[i] = p; const l = lineAt(i, p); G.cells[i] = -1; return l; };
  /* score a cell for player p: open lines that pass through it, own lines count more than blocking */
  function worth(i, p) {
    const x = i % G.w, y = (i / G.w) | 0; let s = 0;
    for (const [dx, dy] of DIRS) for (let o = -(G.k - 1); o <= 0; o++) {
      let mine = 0, them = -1, bad = false;
      for (let t = 0; t < G.k && !bad; t++) {
        const c = at(x + dx * (o + t), y + dy * (o + t));
        if (c === -2) bad = true; else if (c === p) mine++; else if (c >= 0) { if (them === -1 || them === c) them = c; else bad = true; }
      }
      if (bad) continue;
      if (them === -1) s += 4 ** mine;
    }
    s += 3 - (Math.abs(x - (G.w - 1) / 2) + Math.abs(y - (G.h - 1) / 2)) / 2;
    return s;
  }
  function blockWorth(i, p) { // how much taking i spoils the other players' open lines
    const x = i % G.w, y = (i / G.w) | 0; let s = 0;
    for (const [dx, dy] of DIRS) for (let o = -(G.k - 1); o <= 0; o++) {
      let n = 0, them = -1, bad = false;
      for (let t = 0; t < G.k && !bad; t++) {
        const c = at(x + dx * (o + t), y + dy * (o + t));
        if (c === -2 || c === p) bad = true; else if (c >= 0) { if (them === -1 || them === c) { them = c; n++; } else bad = true; }
      }
      if (!bad && them >= 0) s += 0.8 * 4 ** n;
    }
    return s;
  }
  function cpuMove() {
    const p = G.turn, list = moves(), cells = list.map(land);
    const nextP = (p + 1) % S.n, others = [...Array(S.n).keys()].filter(q => q !== p);
    let k = cells.findIndex(c => wins(c, p)); if (k >= 0) return list[k];
    k = cells.findIndex(c => wins(c, nextP)); if (k >= 0) return list[k];
    k = cells.findIndex(c => others.some(q => wins(c, q))); if (k >= 0) return list[k];
    let best = -1e9, pick = list[0];
    list.forEach((m, j) => {
      const c = cells[j]; let s = worth(c, p) + blockWorth(c, p) + Math.random();
      if (S.game === 'c4' && c >= G.w) { // do not give the next player the square above
        G.cells[c] = p; const up = c - G.w; if (others.some(q => wins(up, q))) s -= 500; G.cells[c] = -1;
      }
      if (s > best) { best = s; pick = m; }
    });
    return pick;
  }
  function play(m) {
    if (!G || G.won >= 0 || G.full) return;
    const c = land(m); if (c < 0) return;
    G.hist.push([c, G.turn]); G.cells[c] = G.turn; G.last = c;
    const l = lineAt(c, G.turn);
    if (l) { G.won = G.turn; G.line = l; const id = who(G.turn); S.wins[id] = (S.wins[id] || 0) + 1; keep(); }
    else if (!G.cells.includes(-1)) G.full = true;
    else G.turn = (G.turn + 1) % S.n;
    draw(); next();
  }
  function undo() {
    if (!G?.hist.length) return; clearTimeout(timer);
    if (G.won >= 0) { const id = who(G.won); if (S.wins[id]) S.wins[id]--; keep(); }
    G.won = -1; G.line = []; G.full = false;
    do { const [c, p] = G.hist.pop(); G.cells[c] = -1; G.turn = p; } while (G.hist.length && S.cpu[G.turn]);
    G.last = G.hist.length ? G.hist[G.hist.length - 1][0] : -1; draw(); next();
  }
  function next() {
    clearTimeout(timer);
    if (G && G.won < 0 && !G.full && S.cpu[G.turn]) timer = setTimeout(() => { if (onView() && G) play(cpuMove()); }, 450);
  }

  const chip = (a, v, on, t) => `<button type="button" class="chip${on ? ' on' : ''}" data-bg="${a}" data-v="${v}" aria-pressed="${on}">${t}</button>`;
  const piece = p => S.game === 'c4' ? `<i class="bg-disc" style="--pc:${COL[p]}"></i>` : `<b class="bg-mark" style="color:${COL[p]}">${MARK[p]}</b>`;
  function boardHTML() {
    const cells = G.cells.map((c, i) => {
      const win = G.line.includes(i), x = i % G.w;
      const label = S.game === 'c4' ? `Column ${x + 1}` : `Row ${((i / G.w) | 0) + 1}, column ${x + 1}${c >= 0 ? ', ' + who(c) : ''}`;
      return `<button type="button" class="bg-cell${win ? ' win' : ''}${i === G.last ? ' last' : ''}" data-bg="move" data-v="${S.game === 'c4' ? x : i}" aria-label="${label}"${c >= 0 && S.game === 'ttt' ? ' disabled' : ''}>${c >= 0 ? piece(c) : ''}</button>`;
    }).join('');
    return `<div class="bg-board ${S.game}" style="--w:${G.w};--h:${G.h}" role="grid" aria-label="${NAME[S.game]} board">${cells}</div>`;
  }
  const ICON = {
    gear: '<path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>', x: '<path d="M18 6L6 18M6 6l12 12"/>', back: '<path d="M15 5l-7 7 7 7"/>'
  };
  const svg = n => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</svg>`;
  const face = i => S.cpu[i] ? '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M10 16h4"/></svg>' : esc(who(i).slice(0, 1).toUpperCase());
  const seat = (i, done) => `<div class="bg-pl${!done && G.turn === i ? ' now' : ''}${G.won === i ? ' won' : ''}" style="--pc:${COL[i]}"><span class="bg-av">${face(i)}<i>${S.game === 'c4' ? '' : MARK[i]}</i></span><span class="bg-pn"><b>${esc(who(i))}</b><small>${S.wins[who(i)] || 0} won</small></span></div>`;
  function setupHTML() {
    const seats = [...Array(N()).keys()].map(i => `<div class="bg-seat" style="--pc:${COL[i]}"><span class="bg-dot">${S.game === 'ttt' ? MARK[i] : ''}</span>
      <input maxlength="16" value="${esc(S.names[i])}" placeholder="${esc(S.cpu[i] ? 'Computer ' + (i + 1) : DEF[i])}" data-bg="name" data-v="${i}" aria-label="Player ${i + 1} name">
      <button type="button" class="chip${S.cpu[i] ? ' on' : ''}" data-bg="cpu" data-v="${i}" aria-pressed="${S.cpu[i]}">${S.cpu[i] ? 'Computer' : 'Person'}</button></div>`).join('');
    const [w, h, k] = SIZE[S.game]?.[S.n] || [];
    const live = G?.tg ? !TGo()?.over() : G?.hist.length && G.won < 0 && !G.full;
    return `<header class="dashboard-head gm-head"><button type="button" class="backbtn" data-bg="close" title="Back to Games" aria-label="Back to Games">${svg('back')}</button><h2>${sportsMode() ? 'Sports' : 'Board Games'}</h2></header>
      <div class="bg-setup">${GROUPS.filter(([l]) => (l === 'Sports') === sportsMode()).map(([l, gs]) => `<div class="bg-grp"><span class="mut">${l}</span><div class="set-tabs" role="group" aria-label="${l} games">${gs.map(g => chip('game', g, S.game === g, NAME[g])).join('')}</div></div>`).join('')}
      <div class="bg-row"><span class="mut">Players</span>${TWO.includes(S.game) ? '<b>2</b>' : `<div class="set-tabs" role="group" aria-label="Number of players">${[2, 3, 4].map(n => chip('n', n, S.n === n, n)).join('')}</div>`}</div>
      <div class="bg-seats">${seats}</div>
      <p class="mut bg-rule">${isTG(S.game) ? RULE[S.game] : `${k} in a row wins on a ${w} × ${h} board.`} Tap the button on a seat to switch between a person and the computer.${isTG(S.game) && !SPORT.includes(S.game) && S.cpu.slice(0, S.n).filter(c => !c).length > 1 ? ' With 2 or more people, pass the device when the game asks.' : ''}</p>
      <div class="bg-row"><button type="button" class="btn" data-bg="play">${live ? 'Back to game' : 'Start game'}</button>${G?.hist.length || G?.tg ? '<button type="button" class="btn alt" data-bg="new">New game</button>' : ''}${Object.keys(S.wins).length ? '<button type="button" class="btn alt" data-bg="reset">Clear wins</button>' : ''}</div></div>`;
  }
  function tgPlayHTML() {
    const T = TGo(), n = T.count ? T.count() : S.n, t = T.turn(); let mine = T.viewer();
    if (mine < 0) { const h = S.cpu.slice(0, n).indexOf(false); mine = h < 0 ? 0 : h; }
    const ts = i => `<div class="bg-pl${t === i ? ' now' : ''}" style="--pc:${COL[i]}"><span class="bg-av">${face(i)}<i></i></span><span class="bg-pn"><b>${esc(who(i))}</b><small>${esc(T.info(i))}</small></span></div>`;
    return `<div class="bg-top"><div class="bg-pls">${[...Array(n).keys()].filter(i => i !== mine).map(ts).join('')}</div>
        <div class="bg-tools"><button type="button" class="bg-ib" data-bg="setup" title="Game settings" aria-label="Game settings">${svg('gear')}</button><button type="button" class="bg-ib x" data-bg="close" title="Close" aria-label="Close and go back to Games">${svg('x')}</button></div></div>
      <div class="bg-mid">${T.html()}</div><div class="bg-bot">${ts(mine)}</div>`;
  }
  function playHTML() {
    if (G.tg) return tgPlayHTML();
    const done = G.won >= 0 || G.full, me = S.cpu.slice(0, S.n).indexOf(false), mine = me < 0 ? 0 : me;
    const top = [...Array(S.n).keys()].filter(i => i !== mine);
    const msg = G.won >= 0 ? `<b style="color:${COL[G.won]}">${esc(who(G.won))}</b> wins!` : G.full ? 'Draw. The board is full.' : `<b>${esc(who(G.turn))}</b>${S.cpu[G.turn] ? ' is thinking…' : '’s turn'}`;
    const hx = S.game === 'c4' && !done ? (hover >= 0 && !S.cpu[G.turn] ? hover : (G.w - 1) / 2) : -1;
    return `<div class="bg-top"><div class="bg-pls">${top.map(i => seat(i, done)).join('')}</div>
        <div class="bg-tools"><button type="button" class="bg-ib" data-bg="setup" title="Game settings" aria-label="Game settings">${svg('gear')}</button><button type="button" class="bg-ib" data-bg="undo" title="Undo" aria-label="Undo"${G.hist.length ? '' : ' disabled'}>${svg('undo')}</button><button type="button" class="bg-ib x" data-bg="close" title="Close" aria-label="Close and go back to Games">${svg('x')}</button></div></div>
      <div class="bg-mid"><p class="bg-status" role="status" aria-live="polite">${msg}</p>
        ${S.game === 'c4' ? `<div class="bg-hover" style="--w:${G.w};--h:${G.h}">${hx >= 0 ? `<i class="bg-disc" style="--pc:${COL[G.turn]};left:calc((${hx} + .5) * 100% / ${G.w})"></i>` : ''}</div>` : ''}
        ${boardHTML()}
        ${done ? '<div class="bg-row bg-end"><button type="button" class="btn" data-bg="new">Play again</button><button type="button" class="btn alt" data-bg="setup">Change players</button></div>' : ''}</div>
      <div class="bg-bot">${seat(mine, done)}</div>`;
  }
  function draw() {
    root = document.getElementById('app'); if (!root || !onView()) return;
    root.innerHTML = `<div class="gm-page bg-page${setup ? '' : ' playing'}" id="board-games"><style>${CSS}${G?.tg && TGo() ? TGo().CSS : ''}</style>${setup || !G ? setupHTML() : playHTML()}</div>`;
  }
  const CSS = `.bg-setup{display:flex;flex-direction:column;gap:12px;max-width:520px}.bg-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .bg-seats{display:flex;flex-direction:column;gap:6px}
  .bg-seat{display:grid;grid-template-columns:22px 1fr auto;gap:8px;align-items:center;padding:6px 8px;border:1px solid var(--line);border-radius:12px;background:var(--card)}
  .bg-seat input{min-width:0;padding:6px 8px}
  .bg-dot{width:20px;height:20px;border-radius:50%;background:var(--pc);display:grid;place-items:center;font-size:12px;color:#111;font-weight:700}
  .bg-rule{margin:0;font-size:.9em}.bg-setup .set-tabs{flex-wrap:wrap}.bg-grp{display:flex;flex-direction:column;gap:4px}.bg-grp>.mut{font-size:.8em;font-weight:700;text-transform:uppercase;letter-spacing:.04em}
  .bg-page.playing{display:flex;flex-direction:column;min-height:calc(100dvh - 120px);max-width:640px;margin:0 auto}
  .bg-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:10px 12px;border-radius:0 0 22px 22px;background:var(--card);border:1px solid var(--line);border-top:0}
  .bg-pls{display:flex;flex-wrap:wrap;gap:8px 14px;min-width:0}
  .bg-tools{display:flex;gap:8px;flex:none}
  .bg-ib{width:40px;height:40px;border-radius:50%;border:1px solid var(--line);background:var(--bg);color:var(--ink);display:grid;place-items:center;cursor:pointer;padding:0}
  .bg-ib:disabled{opacity:.4;cursor:default}.bg-ib.x{background:#ef4444;border-color:#ef4444;color:#fff}
  .bg-pl{display:flex;align-items:center;gap:8px;opacity:.7;transition:opacity .2s}.bg-pl.now,.bg-pl.won{opacity:1}
  .bg-av{position:relative;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:20px;background:color-mix(in srgb,var(--pc) 22%,var(--bg));color:var(--ink);border:3px solid var(--line);flex:none}
  .bg-pl.now .bg-av{border-color:var(--pc);box-shadow:0 0 0 4px color-mix(in srgb,var(--pc) 30%,transparent)}
  .bg-av i{position:absolute;right:-4px;bottom:-4px;width:20px;height:20px;border-radius:50%;background:var(--pc);border:2px solid var(--card);font-style:normal;font-size:11px;color:#111;display:grid;place-items:center}
  .bg-pn{display:flex;flex-direction:column;line-height:1.15;min-width:0}.bg-pn b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:120px}.bg-pn small{color:var(--mut)}
  .bg-mid{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px 0}
  .bg-bot{padding:8px 12px}
  .bg-status{margin:0 0 6px;font-size:1.05em;min-height:26px;text-align:center}
  .bg-hover{position:relative;height:calc(min(92vw,50dvh * var(--w) / var(--h),600px) / var(--w));width:min(92vw,calc(50dvh * var(--w) / var(--h)),600px)}
  .bg-hover .bg-disc{position:absolute;top:0;width:calc(100% / var(--w) * .72);height:auto;aspect-ratio:1;transform:translateX(-50%);transition:left .12s}
  .bg-board{display:grid;grid-template-columns:repeat(var(--w),1fr);gap:5px;width:min(92vw,calc(50dvh * var(--w) / var(--h)),600px);padding:8px;border-radius:16px;box-sizing:border-box}
  .bg-board.c4{background:#2f5bd8;box-shadow:inset 0 -4px 0 rgba(0,0,0,.25)}
  .bg-board.ttt{background:var(--line);gap:3px;padding:3px}
  .bg-cell{aspect-ratio:1;border:0;padding:0;display:grid;place-items:center;cursor:pointer;min-width:0;color:inherit}
  .c4 .bg-cell{border-radius:50%;background:var(--bg);box-shadow:inset 0 3px 4px rgba(0,0,0,.35)}
  .ttt .bg-cell{background:var(--card);border-radius:6px;font-size:clamp(18px,calc(38dvh / var(--h)),64px)}
  .ttt .bg-cell:disabled{cursor:default;opacity:1}
  .bg-disc{display:block;width:86%;height:86%;border-radius:50%;background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--pc) 55%,#fff),var(--pc) 62%);box-shadow:inset 0 -3px 0 rgba(0,0,0,.25),0 2px 4px rgba(0,0,0,.25)}
  .c4 .last .bg-disc{animation:bg-drop .35s cubic-bezier(.3,1.4,.6,1)}
  @keyframes bg-drop{from{transform:translateY(-300%)}}
  .ttt .last .bg-mark{animation:bg-pop .25s}@keyframes bg-pop{from{transform:scale(.3)}}
  .bg-cell.win{box-shadow:0 0 0 3px #fff,0 0 14px #fff}.ttt .bg-cell.win{background:color-mix(in srgb,var(--card) 70%,#facc15)}
  .bg-end{margin-top:12px;justify-content:center}
  @media(max-width:600px){.bg-av{width:40px;height:40px;font-size:17px}.bg-ib{width:36px;height:36px}.bg-top{flex-direction:column-reverse;align-items:stretch}.bg-tools{justify-content:flex-end}.bg-pls{flex-wrap:nowrap;justify-content:space-around}.bg-pls .bg-pl{flex-direction:column;gap:4px;text-align:center}.bg-pls .bg-pn{align-items:center}.bg-pls .bg-pn b{max-width:92px;font-size:.9em}}
  @media(prefers-reduced-motion:reduce){.bg-disc,.bg-mark{animation:none!important}}`;

  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-bg]'); if (!b || !onView()) return;
    const a = b.dataset.bg, v = b.dataset.v;
    if (a === 'close') { clearTimeout(timer); tgStop(); return window.openNavPage ? openNavPage('games') : document.querySelector('[data-page="games"]')?.click(); }
    if (a === 'setup') { clearTimeout(timer); tgStop(); setup = true; return draw(); }
    if (a === 'play' && G?.tg) { setup = false; if (TGo().over()) return start(); draw(); return TGo().resume(); }
    if (a === 'play') { setup = false; if (!G || G.won >= 0 || G.full || !G.hist.length) return start(); draw(); return next(); }
    if (a === 'undo') return undo();
    if (a === 'move') { if (G && !G.tg && !S.cpu[G.turn]) play(+v); return; }
    if (a === 'game') { S.game = v; S[SPORT.includes(v) ? 'lastSport' : 'lastBoard'] = v; keep(); tgStop(); G = null; return draw0(); }
    if (a === 'n') { S.n = +v; keep(); tgStop(); G = null; return draw0(); }
    if (a === 'cpu') { const i = +v; S.cpu[i] = !S.cpu[i]; keep(); return draw(); }
    if (a === 'new') { setup = false; return start(); }
    if (a === 'reset') { S.wins = {}; keep(); draw(); }
  });
  document.addEventListener('change', e => {
    const b = e.target.closest?.('[data-bg="name"]'); if (!b) return;
    S.names[+b.dataset.v] = b.value.trim().slice(0, 16); keep(); draw();
  });
  document.addEventListener('pointermove', e => {
    if (!onView() || setup || S.game !== 'c4' || !G || G.tg) return;
    const c = e.target.closest?.('.bg-cell'), x = c ? +c.dataset.v : -1;
    if (x !== hover) { hover = x; const d = document.querySelector('.bg-hover .bg-disc'); if (d && x >= 0 && !S.cpu[G.turn]) d.style.left = `calc((${x} + .5) * 100% / ${G.w})`; }
  });
  const draw0 = () => { G = null; draw(); };
  window.boardGamesMount = () => {
    clearTimeout(timer); tgStop(); setup = true; hover = -1;
    const sp = sportsMode(); // Sports and Board Games share this file; each keeps its own last game
    if (sp !== SPORT.includes(S.game)) { S.game = sp ? (S.lastSport || 'bowling') : (S.lastBoard || 'c4'); G = null; }
    draw();
  };
})();
