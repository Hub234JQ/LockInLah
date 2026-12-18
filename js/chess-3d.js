/* LockInLah — 3D Chess (3-Level Vertical 5x5x3 Raumschach + 3D Camera 8x8) — 100% Offline */
(function(){
  const GLYPH = {
    wK:'♔',wQ:'♕',wR:'♖',wB:'♗',wN:'♘',wP:'♙',
    bK:'♚',bQ:'♛',bR:'♜',bB:'♝',bN:'♞',bP:'♟'
  };
  const VAL = { P:1, N:3, B:3, R:5, Q:9, K:100 };

  const S = {
    mode: 'vertical', // 'vertical' (5x5x3) | 'camera' (8x8)
    ai: true,
    tilt: 46,
    rot: -18,
    turn: 'w',
    board: null, // board[z][y][x]
    sel: null,
    moves: [],
    history: [],
    winner: '',
    lastMove: null
  };

  function makeBoard(mode) {
    if (mode === 'vertical') {
      const b = Array.from({ length: 3 }, () => Array.from({ length: 5 }, () => Array(5).fill('')));
      // Level 0 (Bottom): White back row + pawns
      b[0][4] = ['wR','wN','wK','wN','wR'];
      b[0][3] = ['wP','wP','wP','wP','wP'];
      // Level 1 (Middle): White Q/B on bottom edge, Black Q/B on top edge
      b[1][4] = ['wB','wP','wQ','wP','wB'];
      b[1][0] = ['bB','bP','bQ','bP','bB'];
      // Level 2 (Top): Black back row + pawns
      b[2][0] = ['bR','bN','bK','bN','bR'];
      b[2][1] = ['bP','bP','bP','bP','bP'];
      return b;
    } else {
      const b = [Array.from({ length: 8 }, () => Array(8).fill(''))];
      b[0][0] = ['bR','bN','bB','bQ','bK','bB','bN','bR'];
      b[0][1] = Array(8).fill('bP');
      b[0][6] = Array(8).fill('wP');
      b[0][7] = ['wR','wN','wB','wQ','wK','wB','wN','wR'];
      return b;
    }
  }

  function resetGame(mode = S.mode) {
    S.mode = mode;
    S.board = makeBoard(mode);
    S.turn = 'w';
    S.sel = null;
    S.moves = [];
    S.history = [];
    S.winner = '';
    S.lastMove = null;
    if (mode === 'camera') { S.tilt = 42; S.rot = 0; }
    else { S.tilt = 48; S.rot = -18; }
  }
  resetGame('vertical');

  function dims() { return S.mode === 'vertical' ? { Z: 3, N: 5 } : { Z: 1, N: 8 }; }
  function inBounds(z, y, x) { const { Z, N } = dims(); return z >= 0 && z < Z && y >= 0 && y < N && x >= 0 && x < N; }

  function genMoves(board, z, y, x) {
    const p = board[z][y][x];
    if (!p) return [];
    const col = p[0], type = p[1], enemy = col === 'w' ? 'b' : 'w';
    const { Z, N } = dims();
    const out = [];
    const addRay = dirs => {
      for (const [dz, dy, dx] of dirs) {
        let nz = z + dz, ny = y + dy, nx = x + dx;
        while (inBounds(nz, ny, nx)) {
          const t = board[nz][ny][nx];
          if (!t) out.push([nz, ny, nx]);
          else { if (t[0] === enemy) out.push([nz, ny, nx]); break; }
          nz += dz; ny += dy; nx += dx;
        }
      }
    };

    if (type === 'P') {
      const dy = col === 'w' ? -1 : 1;
      const dz = Z > 1 ? (col === 'w' ? 1 : -1) : 0;
      // Forward on same level
      if (inBounds(z, y + dy, x) && !board[z][y + dy][x]) {
        out.push([z, y + dy, x]);
        if (Z === 1 && ((col === 'w' && y === 6) || (col === 'b' && y === 1)) && !board[z][y + dy * 2][x]) {
          out.push([z, y + dy * 2, x]);
        }
      }
      // Vertical step toward opponent level in 3D
      if (Z > 1 && inBounds(z + dz, y, x) && !board[z + dz][y][x]) out.push([z + dz, y, x]);
      // Captures
      for (const dx of [-1, 1]) {
        if (inBounds(z, y + dy, x + dx) && board[z][y + dy][x + dx][0] === enemy) out.push([z, y + dy, x + dx]);
        if (Z > 1 && inBounds(z + dz, y + dy, x + dx) && board[z + dz][y + dy][x + dx][0] === enemy) out.push([z + dz, y + dy, x + dx]);
      }
      if (Z > 1 && inBounds(z + dz, y + dy, x) && board[z + dz][y + dy][x][0] === enemy) out.push([z + dz, y + dy, x]);
    } else if (type === 'R') {
      const dirs = [[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
      if (Z > 1) dirs.push([1,0,0],[-1,0,0]);
      addRay(dirs);
    } else if (type === 'B') {
      const dirs = [[0,1,1],[0,1,-1],[0,-1,1],[0,-1,-1]];
      if (Z > 1) {
        dirs.push([1,1,0],[1,-1,0],[1,0,1],[1,0,-1],[-1,1,0],[-1,-1,0],[-1,0,1],[-1,0,-1],
                  [1,1,1],[1,1,-1],[1,-1,1],[1,-1,-1],[-1,1,1],[-1,1,-1],[-1,-1,1],[-1,-1,-1]);
      }
      addRay(dirs);
    } else if (type === 'Q') {
      const dirs = [];
      for (let dz = Z > 1 ? -1 : 0; dz <= (Z > 1 ? 1 : 0); dz++)
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++)
            if (dz || dy || dx) dirs.push([dz, dy, dx]);
      addRay(dirs);
    } else if (type === 'K') {
      for (let dz = Z > 1 ? -1 : 0; dz <= (Z > 1 ? 1 : 0); dz++)
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            if (!dz && !dy && !dx) continue;
            const nz = z + dz, ny = y + dy, nx = x + dx;
            if (inBounds(nz, ny, nx) && board[nz][ny][nx][0] !== col) out.push([nz, ny, nx]);
          }
    } else if (type === 'N') {
      const deltas = [
        [0,2,1],[0,2,-1],[0,-2,1],[0,-2,-1],[0,1,2],[0,1,-2],[0,-1,2],[0,-1,-2]
      ];
      if (Z > 1) {
        deltas.push([1,2,0],[1,-2,0],[1,0,2],[1,0,-2],[-1,2,0],[-1,-2,0],[-1,0,2],[-1,0,-2],
                    [2,1,0],[2,-1,0],[2,0,1],[2,0,-1],[-2,1,0],[-2,-1,0],[-2,0,1],[-2,0,-1]);
      }
      for (const [dz, dy, dx] of deltas) {
        const nz = z + dz, ny = y + dy, nx = x + dx;
        if (inBounds(nz, ny, nx) && board[nz][ny][nx][0] !== col) out.push([nz, ny, nx]);
      }
    }
    return out;
  }

  function applyMove(from, to) {
    const [fz, fy, fx] = from, [tz, ty, tx] = to;
    const piece = S.board[fz][fy][fx];
    const cap = S.board[tz][ty][tx];
    S.history.push({ from, to, piece, cap, turn: S.turn });
    let nextP = piece;
    const { Z, N } = dims();
    if (piece[1] === 'P') {
      if (piece[0] === 'w' && ty === 0 && (Z === 1 || tz === Z - 1)) nextP = 'wQ';
      if (piece[0] === 'b' && ty === N - 1 && (Z === 1 || tz === 0)) nextP = 'bQ';
    }
    S.board[tz][ty][tx] = nextP;
    S.board[fz][fy][fx] = '';
    S.lastMove = { from, to };
    S.sel = null; S.moves = [];
    if (cap && cap[1] === 'K') {
      S.winner = S.turn === 'w' ? 'White wins!' : 'Black wins!';
      return;
    }
    S.turn = S.turn === 'w' ? 'b' : 'w';
  }

  function undoMove() {
    const popOne = () => {
      const h = S.history.pop(); if (!h) return false;
      S.board[h.from[0]][h.from[1]][h.from[2]] = h.piece;
      S.board[h.to[0]][h.to[1]][h.to[2]] = h.cap;
      S.turn = h.turn; S.winner = ''; S.sel = null; S.moves = [];
      S.lastMove = S.history.length ? { from: S.history[S.history.length - 1].from, to: S.history[S.history.length - 1].to } : null;
      return true;
    };
    popOne();
    if (S.ai && S.turn === 'b') popOne();
  }

  function aiMove() {
    if (!S.ai || S.turn !== 'b' || S.winner) return;
    const { Z, N } = dims();
    const candidates = [];
    for (let z = 0; z < Z; z++)
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const p = S.board[z][y][x];
          if (!p || p[0] !== 'b') continue;
          for (const to of genMoves(S.board, z, y, x)) {
            const target = S.board[to[0]][to[1]][to[2]];
            let score = (target ? (VAL[target[1]] || 1) * 10 : 0) + Math.random() * 1.2;
            const center = (N - 1) / 2;
            score += (center - Math.abs(to[1] - center) - Math.abs(to[2] - center)) * 0.35;
            if (p[1] === 'P') score += 0.4;
            candidates.push({ from: [z, y, x], to, score });
          }
        }
    if (!candidates.length) { S.winner = 'White wins (Stalemate)!'; chess3dPage(); return; }
    candidates.sort((a, b) => b.score - a.score);
    const pick = candidates[0];
    applyMove(pick.from, pick.to);
    chess3dPage();
  }

  window.chess3dPage = function chess3dPage() {
    if (typeof VIEW !== 'undefined') window.VIEW = 'chess3d';
    const root = document.getElementById('app');
    if (!root) return;
    const { Z, N } = dims();
    const moveSet = new Set(S.moves.map(m => m.join(',')));

    const levelsHTML = [];
    for (let z = Z - 1; z >= 0; z--) {
      const label = Z > 1 ? `Level ${z + 1} · ${z === 2 ? 'Top' : z === 1 ? 'Middle' : 'Base'}` : '3D Board (8×8)';
      let cells = '';
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const p = S.board[z][y][x];
          const light = (x + y + z) % 2 === 0;
          const isSel = S.sel && S.sel[0] === z && S.sel[1] === y && S.sel[2] === x;
          const isMove = moveSet.has(`${z},${y},${x}`);
          const isLast = S.lastMove && ((S.lastMove.from[0] === z && S.lastMove.from[1] === y && S.lastMove.from[2] === x) || (S.lastMove.to[0] === z && S.lastMove.to[1] === y && S.lastMove.to[2] === x));
          const bg = isSel ? 'color-mix(in srgb,var(--co) 55%,transparent)'
            : isLast ? 'color-mix(in srgb,#fbbf24 34%,transparent)'
            : light ? 'color-mix(in srgb,var(--ink) 12%,var(--bg))' : 'color-mix(in srgb,var(--co) 12%,var(--zone))';
          cells += `<button type="button" class="c3d-sq" data-z="${z}" data-y="${y}" data-x="${x}" style="position:relative;aspect-ratio:1;border:1px solid color-mix(in srgb,var(--line) 65%,transparent);background:${bg};display:grid;place-items:center;padding:0;cursor:pointer;font-size:${Z > 1 ? 'clamp(20px,4vw,30px)' : 'clamp(20px,3.8vw,34px)'};line-height:1">
            ${isMove && !p ? '<span style="width:30%;height:30%;border-radius:99px;background:var(--co);opacity:.85;pointer-events:none"></span>' : ''}
            ${isMove && p ? '<span style="position:absolute;inset:3px;border-radius:6px;border:2.5px solid #ef4444;pointer-events:none"></span>' : ''}
            ${p ? `<span style="display:inline-block;transform:translateZ(10px) rotateX(${-Math.round(S.tilt * 0.45)}deg);filter:drop-shadow(0 5px 4px rgba(0,0,0,.55));color:${p[0] === 'w' ? '#fff7ed' : '#1e1b4b'};text-shadow:${p[0] === 'w' ? '0 1px 2px #000' : '0 0 2px #f8fafc'}">${GLYPH[p]}</span>` : ''}
          </button>`;
        }
      }
      levelsHTML.push(`<div class="c3d-lvl" style="display:grid;gap:6px;justify-items:center">
        <div class="mut" style="font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase">${label}</div>
        <div style="perspective:1000px;width:min(${Z > 1 ? '280px' : '460px'},calc(100vw - 44px))">
          <div style="display:grid;grid-template-columns:repeat(${N},minmax(0,1fr));border:2px solid color-mix(in srgb,var(--co) 45%,var(--line));border-radius:10px;overflow:hidden;box-shadow:0 18px 34px rgba(0,0,0,.38);transform:rotateX(${S.tilt}deg) rotateZ(${S.rot}deg);transform-style:preserve-3d;transition:transform .16s ease">
            ${cells}
          </div>
        </div>
      </div>`);
    }

    root.innerHTML = `<div class="gm-page" style="max-width:1040px;margin:0 auto">
      <header class="dashboard-head gm-head">
        <div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap">
          <button type="button" class="backbtn" data-a="games" title="Back to Games" aria-label="Back to Games"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <div><h2 style="margin:0">3D Chess</h2><p class="mut" style="margin:0;font-size:12.5px">3-Level Vertical Raumschach (5×5×3) &amp; 3D-Camera Standard Chess (8×8)</p></div>
        </div>
        <div class="row" style="gap:6px">
          <button type="button" class="chip" id="c3d-undo" ${S.history.length ? '' : 'disabled'}>↶ Undo</button>
          <button type="button" class="btn alt" id="c3d-reset">New Game</button>
        </div>
      </header>

      <div class="card" style="padding:12px;margin-bottom:14px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between">
        <div class="chips">
          <button type="button" class="chip${S.mode === 'vertical' ? ' on' : ''}" data-c3d-mode="vertical">3-Level Vertical (5×5×3)</button>
          <button type="button" class="chip${S.mode === 'camera' ? ' on' : ''}" data-c3d-mode="camera">3D Camera (8×8)</button>
          <button type="button" class="chip${S.ai ? ' on' : ''}" id="c3d-ai">${S.ai ? 'vs AI' : '2P Local'}</button>
        </div>
        <div class="row" style="gap:10px;align-items:center;flex-wrap:wrap">
          <label class="mut" style="font-size:12px;display:flex;align-items:center;gap:6px">Tilt <input id="c3d-tilt" type="range" min="0" max="62" value="${S.tilt}" style="width:82px"></label>
          <label class="mut" style="font-size:12px;display:flex;align-items:center;gap:6px">Rotate <input id="c3d-rot" type="range" min="-45" max="45" value="${S.rot}" style="width:82px"></label>
        </div>
      </div>

      <div class="card" style="padding:16px;text-align:center">
        <div style="margin-bottom:12px;font-weight:700;font-size:15px;color:${S.winner ? 'var(--ok,#22c55e)' : 'var(--ink)'}">
          ${S.winner || `${S.turn === 'w' ? '♔ White' : '♚ Black'} to move${S.ai && S.turn === 'b' ? ' (AI thinking…)' : ''}`}
        </div>
        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:${Z > 1 ? '18px 24px' : '12px'};align-items:center;padding:8px 0 18px">
          ${levelsHTML.join('')}
        </div>
        <p class="mut" style="font-size:12px;margin:4px 0 0">${Z > 1 ? 'Pieces move across X, Y, and vertically between all 3 levels. Capture the opponent’s King to win!' : 'Use Tilt and Rotate sliders to orbit the 3D chessboard.'}</p>
      </div>
    </div>`;

    root.querySelectorAll('[data-c3d-mode]').forEach(b => b.addEventListener('click', () => { resetGame(b.dataset.c3dMode); chess3dPage(); }));
    root.querySelector('#c3d-ai')?.addEventListener('click', () => { S.ai = !S.ai; chess3dPage(); if (S.ai && S.turn === 'b') setTimeout(aiMove, 260); });
    root.querySelector('#c3d-reset')?.addEventListener('click', () => { resetGame(S.mode); chess3dPage(); });
    root.querySelector('#c3d-undo')?.addEventListener('click', () => { undoMove(); chess3dPage(); });
    root.querySelector('#c3d-tilt')?.addEventListener('input', e => { S.tilt = Number(e.target.value); chess3dPage(); });
    root.querySelector('#c3d-rot')?.addEventListener('input', e => { S.rot = Number(e.target.value); chess3dPage(); });

    root.querySelectorAll('.c3d-sq').forEach(sq => sq.addEventListener('click', () => {
      if (S.winner || (S.ai && S.turn === 'b')) return;
      const z = Number(sq.dataset.z), y = Number(sq.dataset.y), x = Number(sq.dataset.x);
      if (S.sel && moveSet.has(`${z},${y},${x}`)) {
        applyMove(S.sel, [z, y, x]);
        chess3dPage();
        if (S.ai && S.turn === 'b' && !S.winner) setTimeout(aiMove, 280);
        return;
      }
      const p = S.board[z][y][x];
      if (p && p[0] === S.turn) {
        S.sel = [z, y, x];
        S.moves = genMoves(S.board, z, y, x);
      } else {
        S.sel = null; S.moves = [];
      }
      chess3dPage();
    }));
  };
})();
