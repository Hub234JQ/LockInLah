/* LockInLah — 4D Multiverse & Time-Travel Chess (100% Offline + Mobile & Desktop) */
(function () {
  const GLYPH = {
    wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
    bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟'
  };
  const VAL = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 100 };

  function initialBoard() {
    return [
      ['bR', 'bN', 'bB', 'bQ', 'bK'],
      ['bP', 'bP', 'bP', 'bP', 'bP'],
      [null, null, null, null, null],
      ['wP', 'wP', 'wP', 'wP', 'wP'],
      ['wR', 'wN', 'wB', 'wQ', 'wK']
    ];
  }

  function cloneBoard(b) { return b.map(r => r.slice()); }

  let audioCtx = null;
  function sfx(type) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const tone = (f, d, dur, w, v) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = w || 'triangle'; o.frequency.setValueAtTime(f, now + d);
        g.gain.setValueAtTime(0.0001, now + d);
        g.gain.linearRampToValueAtTime(v || 0.13, now + d + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0008, now + d + dur);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(now + d); o.stop(now + d + dur + 0.02);
      };
      if (type === 'move') { tone(360, 0, 0.08, 'triangle', 0.12); }
      else if (type === 'cap') { tone(240, 0, 0.12, 'sawtooth', 0.14); tone(170, 0.05, 0.12, 'triangle', 0.12); }
      else if (type === 'warp') { [330, 495, 660, 990].forEach((f, i) => tone(f, i * 0.055, 0.22, 'sine', 0.12)); }
      else if (type === 'win') { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.26, 'triangle', 0.15)); }
    } catch {}
  }

  function legalMoves(board, r, c) {
    const p = board[r][c];
    if (!p) return [];
    const col = p[0], kind = p[1], out = [];
    const inB = (nr, nc) => nr >= 0 && nr < 5 && nc >= 0 && nc < 5;
    const add = (nr, nc) => {
      if (!inB(nr, nc)) return false;
      const t = board[nr][nc];
      if (!t) { out.push([nr, nc]); return true; }
      if (t[0] !== col) out.push([nr, nc]);
      return false;
    };
    if (kind === 'P') {
      const dir = col === 'w' ? -1 : 1;
      if (inB(r + dir, c) && !board[r + dir][c]) out.push([r + dir, c]);
      for (const dc of [-1, 1]) {
        if (inB(r + dir, c + dc) && board[r + dir][c + dc] && board[r + dir][c + dc][0] !== col) out.push([r + dir, c + dc]);
      }
    } else if (kind === 'N') {
      for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) add(r + dr, c + dc);
    } else if (kind === 'K') {
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (dr || dc) add(r + dr, c + dc);
    } else {
      const dirs = kind === 'R' ? [[1, 0], [-1, 0], [0, 1], [0, -1]]
        : kind === 'B' ? [[1, 1], [1, -1], [-1, 1], [-1, -1]]
        : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        while (add(nr, nc)) { nr += dr; nc += dc; }
      }
    }
    return out;
  }

  function ensureStyle() {
    if (document.getElementById('chess-4d-css')) return;
    const st = document.createElement('style');
    st.id = 'chess-4d-css';
    st.textContent = `
      .c4-strip{display:flex;gap:12px;overflow-x:auto;padding:6px 2px 10px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch}
      .c4-node{flex:0 0 auto;border-radius:14px;padding:10px;border:1.5px solid var(--line);background:var(--bg);scroll-snap-align:start;transition:border-color .18s ease,box-shadow .18s ease}
      .c4-node.present{border-color:var(--co);box-shadow:0 0 0 2px color-mix(in srgb,var(--co) 25%,transparent)}
      .c4-board{display:grid;grid-template-columns:repeat(5,44px);grid-template-rows:repeat(5,44px);border-radius:9px;overflow:hidden;border:1px solid var(--line);user-select:none}
      .c4-sq{display:flex;align-items:center;justify-content:center;font-size:24px;line-height:1;cursor:pointer;position:relative;border:0;padding:0;transition:filter .12s ease}
      .c4-sq.lt{background:#d8cbe8;color:#1e1428}
      .c4-sq.dk{background:#7d6699;color:#1e1428}
      .c4-sq.wpc{text-shadow:0 1px 3px rgba(0,0,0,.45);color:#fff}
      .c4-sq.bpc{text-shadow:0 1px 2px rgba(255,255,255,.35);color:#120d1a}
      .c4-sq.sel{outline:3px solid #f472b6;outline-offset:-3px;z-index:2}
      .c4-sq.mv::after{content:'';position:absolute;width:13px;height:13px;border-radius:50%;background:rgba(244,114,182,.82);box-shadow:0 0 8px rgba(244,114,182,.7)}
      .c4-sq.warp{box-shadow:inset 0 0 0 3px #38bdf8,0 0 12px rgba(56,189,248,.6);animation:c4Pulse 1.4s ease-in-out infinite}
      .c4-sq.past{opacity:.82}
      @keyframes c4Pulse{0%,100%{filter:brightness(1)}50%{filter:brightness(1.22)}}
      @media(max-width:520px){.c4-board{--c:clamp(38px,calc((100vw - 96px)/5),54px);grid-template-columns:repeat(5,var(--c));grid-template-rows:repeat(5,var(--c))}.c4-sq{font-size:24px}}
    `;
    document.head.appendChild(st);
  }

  let G = null;
  function newGame(vsAI = true) {
    G = {
      vsAI,
      turn: 'w',
      winner: null,
      sel: null, // { tl, bi, r, c }
      log: 'White to move. Select a piece on a Present board — move normally or jump back to a glowing cyan past turn to branch a new timeline!',
      history: [],
      timelines: [
        { id: 0, label: 'Timeline A', parentInfo: 'Prime', boards: [{ t: 1, b: initialBoard() }] }
      ]
    };
  }
  newGame(true);

  function saveSnapshot() {
    G.history.push(JSON.stringify({ turn: G.turn, winner: G.winner, log: G.log, timelines: G.timelines }));
    if (G.history.length > 25) G.history.shift();
  }

  let MOUNT_EL = null;
  function rerender4d() {
    if (MOUNT_EL && document.body.contains(MOUNT_EL)) window.chess4dMount(MOUNT_EL);
    else window.chess4dPage();
  }
  function undoMove() {
    if (!G.history.length) return;
    const snap = JSON.parse(G.history.pop());
    G.turn = snap.turn; G.winner = snap.winner; G.log = snap.log; G.timelines = snap.timelines; G.sel = null;
    rerender4d();
  }

  function getWarpTargets(sel) {
    if (!sel) return [];
    const tl = G.timelines[sel.tl];
    if (!tl || sel.bi !== tl.boards.length - 1) return [];
    const piece = tl.boards[sel.bi].b[sel.r][sel.c];
    if (!piece || piece[1] === 'K') return []; // Kings cannot abandon their timeline
    const targets = [];
    for (let bi = Math.max(0, tl.boards.length - 3); bi < tl.boards.length - 1; bi++) {
      const occ = tl.boards[bi].b[sel.r][sel.c];
      if (!occ || occ[0] !== piece[0]) targets.push({ tl: sel.tl, bi, r: sel.r, c: sel.c });
    }
    return targets;
  }

  function executeMove(tlIdx, bi, r1, c1, r2, c2) {
    saveSnapshot();
    const tl = G.timelines[tlIdx];
    const cur = tl.boards[bi];
    const nextB = cloneBoard(cur.b);
    const piece = nextB[r1][c1];
    const target = nextB[r2][c2];
    nextB[r2][c2] = (piece[1] === 'P' && (r2 === 0 || r2 === 4)) ? piece[0] + 'Q' : piece;
    nextB[r1][c1] = null;
    tl.boards.push({ t: cur.t + 1, b: nextB });
    G.sel = null;

    if (target && target[1] === 'K') {
      G.winner = G.turn === 'w' ? 'White' : 'Black';
      G.log = `${G.winner} captured the enemy King in ${tl.label} and conquered the Multiverse!`;
      sfx('win');
      rerender4d();
      return;
    }
    sfx(target ? 'cap' : 'move');
    G.turn = G.turn === 'w' ? 'b' : 'w';
    G.log = `${piece[0] === 'w' ? 'White' : 'Black'} moved in ${tl.label} (T${cur.t + 1}). ${G.turn === 'w' ? 'White' : 'Black'} to move.`;
    rerender4d();
    if (G.vsAI && G.turn === 'b' && !G.winner) setTimeout(runAIMove, 420);
  }

  function executeTimeJump(srcSel, destBi) {
    saveSnapshot();
    const tl = G.timelines[srcSel.tl];
    const srcBoardObj = tl.boards[srcSel.bi];
    const pastBoardObj = tl.boards[destBi];
    const piece = srcBoardObj.b[srcSel.r][srcSel.c];

    // Present board loses the jumping piece
    const presentAfter = cloneBoard(srcBoardObj.b);
    presentAfter[srcSel.r][srcSel.c] = null;
    tl.boards.push({ t: srcBoardObj.t + 1, b: presentAfter });

    // New branching timeline spawns from past turn with the time-traveler!
    const branchBoard = cloneBoard(pastBoardObj.b);
    const target = branchBoard[srcSel.r][srcSel.c];
    branchBoard[srcSel.r][srcSel.c] = piece;
    const nextChar = String.fromCharCode(65 + G.timelines.length);
    const newLabel = `Timeline ${nextChar}`;
    G.timelines.push({
      id: G.timelines.length,
      label: newLabel,
      parentInfo: `Branched from ${tl.label} T${pastBoardObj.t}`,
      boards: [{ t: pastBoardObj.t, b: branchBoard }]
    });
    G.sel = null;

    if (target && target[1] === 'K') {
      G.winner = G.turn === 'w' ? 'White' : 'Black';
      G.log = `Time-Jump Checkmate! ${G.winner} warped into ${newLabel} and captured the King!`;
      sfx('win');
      rerender4d();
      return;
    }
    sfx('warp');
    G.turn = G.turn === 'w' ? 'b' : 'w';
    G.log = `Time Warp! ${newLabel} branched from ${tl.label} T${pastBoardObj.t}. ${G.turn === 'w' ? 'White' : 'Black'} to move.`;
    rerender4d();
    if (G.vsAI && G.turn === 'b' && !G.winner) setTimeout(runAIMove, 480);
  }

  function runAIMove() {
    if (!G || G.winner || G.turn !== 'b') return;
    const candidates = [];
    G.timelines.forEach((tl, tlIdx) => {
      const bi = tl.boards.length - 1;
      const b = tl.boards[bi].b;
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          if (b[r][c] && b[r][c][0] === 'b') {
            legalMoves(b, r, c).forEach(([nr, nc]) => {
              const tgt = b[nr][nc];
              const score = (tgt ? VAL[tgt[1]] * 10 : 0) + (nr - r) * 0.5 + Math.random() * 1.5;
              candidates.push({ type: 'move', tlIdx, bi, r, c, nr, nc, score });
            });
            // Occasional AI time jump if fewer than 4 timelines
            if (G.timelines.length < 4 && b[r][c][1] !== 'K' && tl.boards.length >= 2) {
              const destBi = tl.boards.length - 2;
              const occ = tl.boards[destBi].b[r][c];
              if (occ && occ[0] === 'w') {
                candidates.push({ type: 'warp', sel: { tl: tlIdx, bi, r, c }, destBi, score: VAL[occ[1]] * 12 });
              }
            }
          }
        }
      }
    });
    if (!candidates.length) {
      G.winner = 'White';
      G.log = 'Black has no legal moves — White wins!';
      rerender4d();
      return;
    }
    candidates.sort((a, b) => b.score - a.score);
    const pick = candidates[0];
    if (pick.type === 'warp') executeTimeJump(pick.sel, pick.destBi);
    else executeMove(pick.tlIdx, pick.bi, pick.r, pick.c, pick.nr, pick.nc);
  }

  function render4dBody(root, embedded) {
    ensureStyle();
    const selMoves = G.sel ? legalMoves(G.timelines[G.sel.tl].boards[G.sel.bi].b, G.sel.r, G.sel.c) : [];
    const warps = getWarpTargets(G.sel);
    const controls = `<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
      <button type="button" class="chip${G.vsAI ? ' on' : ''}" id="c4-mode-ai">vs AI</button>
      <button type="button" class="chip${!G.vsAI ? ' on' : ''}" id="c4-mode-2p">2P Local</button>
      <button type="button" class="btn alt" id="c4-undo" style="min-height:32px;padding:4px 11px;font-size:12.5px"${G.history.length ? '' : ' disabled'}>Undo</button>
      <button type="button" class="btn" id="c4-new" style="min-height:32px;padding:4px 11px;font-size:12.5px">New Match</button>
    </div>`;

    root.innerHTML = `<div style="display:grid;gap:12px">
      ${embedded ? `<div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <p class="mut" style="margin:0;font-size:12.5px">Click a piece on <b>PRESENT</b>: pink dots move normally, glowing blue squares jump back in time to branch a new timeline.</p>
        ${controls}
      </div>` : `<header class="dashboard-head gm-head">
        <div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap">
          <button type="button" class="backbtn" data-a="games" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <div>
            <h2 style="margin:0">4D Multiverse Chess</h2>
            <p class="mut" style="margin:0;font-size:12.5px">Move across the present or jump pieces back to past turns to spawn branching timelines</p>
          </div>
        </div>
        ${controls}
      </header>`}

      <div class="card" style="padding:11px 13px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <span style="font-size:13px;font-weight:600">${G.log}</span>
        <span class="chip" style="pointer-events:none;font-size:12px">${G.winner ? `🏆 ${G.winner} Wins` : (G.turn === 'w' ? '♔ White Turn' : '♚ Black Turn')} · ${G.timelines.length} Timeline${G.timelines.length > 1 ? 's' : ''}</span>
      </div>

      ${G.timelines.map((tl, tlIdx) => {
        const startIdx = Math.max(0, tl.boards.length - 4);
        const visible = tl.boards.slice(startIdx);
        return `
          <section class="card" style="padding:12px;display:grid;gap:8px">
            <div class="row" style="justify-content:space-between;align-items:center">
              <b style="font-size:14px">${tl.label}</b>
              <span class="mut" style="font-size:12px">${tl.parentInfo} · ${tl.boards.length} turn${tl.boards.length > 1 ? 's' : ''}</span>
            </div>
            <div class="c4-strip">
              ${visible.map((bObj, vIdx) => {
                const bi = startIdx + vIdx;
                const isPresent = bi === tl.boards.length - 1;
                return `
                  <div class="c4-node${isPresent ? ' present' : ''}">
                    <div class="row" style="justify-content:space-between;font-size:11.5px;margin-bottom:6px">
                      <b>T${bObj.t}</b>
                      <span style="color:${isPresent ? 'var(--co)' : 'var(--mut)'};font-weight:700">${isPresent ? 'PRESENT' : 'PAST'}</span>
                    </div>
                    <div class="c4-board">
                      ${bObj.b.map((row, r) => row.map((cell, c) => {
                        const isSel = G.sel && G.sel.tl === tlIdx && G.sel.bi === bi && G.sel.r === r && G.sel.c === c;
                        const isMv = isPresent && G.sel && G.sel.tl === tlIdx && G.sel.bi === bi && selMoves.some(([mr, mc]) => mr === r && mc === c);
                        const isWarp = !isPresent && warps.some(w => w.tl === tlIdx && w.bi === bi && w.r === r && w.c === c);
                        const cls = ['c4-sq', (r + c) % 2 === 0 ? 'lt' : 'dk', cell ? (cell[0] === 'w' ? 'wpc' : 'bpc') : '', isSel ? 'sel' : '', isMv ? 'mv' : '', isWarp ? 'warp' : '', !isPresent && !isWarp ? 'past' : ''].filter(Boolean).join(' ');
                        return `<button type="button" class="${cls}" data-c4="${tlIdx},${bi},${r},${c}" ${isWarp ? 'title="Time-Jump here to branch timeline!" ' : ''}aria-label="${'abcdefgh'[c]}${bObj.b.length - r}${cell ? ', ' + (cell[0] === 'w' ? 'white ' : 'black ') + ({ K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' }[cell[1].toUpperCase()] || 'piece') : ', empty'}${isSel ? ', picked' : isMv ? ', can move here' : isWarp ? ', time jump' : ''}">${cell ? window.chFlat?.(cell) || GLYPH[cell] : ''}</button>`;
                      }).join('')).join('')}
                    </div>
                  </div>`;
              }).join('')}
            </div>
          </section>`;
      }).join('')}
    </div>`;

    root.querySelector('#c4-mode-ai')?.addEventListener('click', () => { newGame(true); rerender4d(); });
    root.querySelector('#c4-mode-2p')?.addEventListener('click', () => { newGame(false); rerender4d(); });
    root.querySelector('#c4-undo')?.addEventListener('click', undoMove);
    root.querySelector('#c4-new')?.addEventListener('click', () => { newGame(G.vsAI); rerender4d(); });

    root.querySelectorAll('[data-c4]').forEach(btn => btn.addEventListener('click', () => {
      if (G.winner || (G.vsAI && G.turn === 'b')) return;
      const [tlIdx, bi, r, c] = btn.dataset.c4.split(',').map(Number);
      const tl = G.timelines[tlIdx];
      const isPresent = bi === tl.boards.length - 1;
      if (!isPresent && G.sel) {
        const hitWarp = warps.find(w => w.tl === tlIdx && w.bi === bi && w.r === r && w.c === c);
        if (hitWarp) { executeTimeJump(G.sel, bi); return; }
      }
      if (!isPresent) return;
      if (G.sel && G.sel.tl === tlIdx && G.sel.bi === bi) {
        if (selMoves.some(([mr, mc]) => mr === r && mc === c)) {
          executeMove(tlIdx, bi, G.sel.r, G.sel.c, r, c);
          return;
        }
      }
      const p = tl.boards[bi].b[r][c];
      G.sel = (p && p[0] === G.turn) ? { tl: tlIdx, bi, r, c } : null;
      rerender4d();
    }));
  }

  window.chess4dMount = function chess4dMount(el) {
    MOUNT_EL = el;
    if (el) render4dBody(el, true);
  };

  window.chess4dPage = function chess4dPage() {
    MOUNT_EL = null;
    if (typeof setAppView === 'function') setAppView('chess4d'); else if (typeof VIEW !== 'undefined') VIEW = 'chess4d';
    const root = document.getElementById('app');
    if (!root) return;
    const wrap = document.createElement('div');
    wrap.className = 'gm-page';
    wrap.style.cssText = 'max-width:1040px;margin:0 auto';
    root.innerHTML = '';
    root.appendChild(wrap);
    render4dBody(wrap, false);
  };
})();
