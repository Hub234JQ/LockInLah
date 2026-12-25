/* LockInLah — Pocket TCG: match lobby, battle board and online matches. Rules live in frontend/js/tcg-rules.js. */
(function () {
  'use strict';
  const R = window.TCG_RULES;
  if (!R) return;
  const MATCH_KEY = 'amlq-tcg-match', ROOM_KEY = 'amlq-tcg-room';
  const LEVELS = { easy: ['Easy', 30], normal: ['Normal', 65], hard: ['Hard', 100] };
  const COLOR = { Fire: '#f97316', Water: '#38bdf8', Grass: '#4ade80', Electric: '#facc15', Psychic: '#c084fc', Fighting: '#d9965b', Dark: '#94a3b8', Dragon: '#818cf8', Any: '#cbd5e1', Energy: '#cbd5e1', Trainer: '#f472b6' };
  const GLYPH = {
    Fire: '<path d="M12 3c1 4 5 5.500 5 10.500A5 5 0 0 1 7 13.500c0-2 1-3 2-4 .3 1.500 1 2 1.700 2C11 8.500 10.500 6 12 3z"/>', Water: '<path d="M12 3c3.500 4.500 5.500 7.300 5.500 10.300a5.500 5.500 0 0 1-11 0C6.500 10.300 8.500 7.500 12 3z"/>',
    Grass: '<path d="M5 19C4 10 9 5 19 5c0 10-5 15-12 12M5 19l7-7" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>', Electric: '<path d="M13.500 2.500 5.500 13.500h5l-1 8 8.500-11.500h-5z"/>',
    Psychic: '<path d="M2.500 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6z" fill="none" stroke="currentColor" stroke-width="2.200"/><circle cx="12" cy="12" r="3"/>', Fighting: '<path d="M6 9h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM6.500 5h2.500v3H6.500zM10 4h2.500v4H10zM13.500 4H16v4h-2.500z"/>',
    Dark: '<path d="M19.500 14.500A8 8 0 1 1 9.500 4.500a6.500 6.500 0 0 0 10 10z"/>', Any: '<path d="m12 3 2.600 6 6.400.600-4.900 4.200 1.500 6.300L12 16.700 6.400 20.100l1.500-6.300L3 9.600 9.400 9z"/>'
  };
  const glyph = el => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${GLYPH[el] || GLYPH.Any}</svg>`;

  window.TCG_BATTLE = ctx => {
    const { esc, picHTML, sfx, redraw } = ctx;
    const M = { B: null, me: 'p1', level: 'normal', prizes: 6, foeEl: '', pick: null, sheet: null, piles: null, seen: 0, timer: 0, paid: false, on: null, msg: '', deck: '' };
    try { const o = JSON.parse(localStorage.getItem('amlq-tcg-options') || '{}'); if (LEVELS[o.level]) M.level = o.level; if (o.prizes === 3) M.prizes = 3; } catch {}
    const get = ctx.get, foe = () => R.other(M.me);
    const pip = (el, big) => `<i class="tb-pip${big ? ' big' : ''}" style="--c:${COLOR[el] || COLOR.Any}" title="${esc(el)} Energy">${glyph(el)}</i>`;

    /* Energy has no scan to show, so it is drawn. Everything else uses the real card picture. */
    const face = (c, big) => R.isEnergy(c) ? `<span class="tb-en" style="--c:${COLOR[R.energyOf(c)] || COLOR.Any}"><b>${esc(R.energyOf(c))}</b>${glyph(R.energyOf(c))}</span>` : picHTML(c, big);

    const openRoom = () => { try { const r = JSON.parse(sessionStorage.getItem(ROOM_KEY) || 'null'); return r && r.until > Date.now() ? r.id : ''; } catch { return ''; } };
    /* ---------- Lobby ---------- */
    function lobby() {
      const decks = ctx.decks(), active = ctx.activeDeck();
      const tile = d => {
        const c = R.checkDeck(d.cards, get), list = d.cards.map(get).filter(x => R.isMon(x));
        const star = list.sort((a, b) => R.isEx(b) - R.isEx(a) || b.hp - a.hp)[0], el = star?.type || 'Any';
        return `<button type="button" class="tb-deck${d.id === active.id ? ' on' : ''}" style="--c:${COLOR[el] || COLOR.Any}" data-tb-deck="${esc(d.id)}" aria-pressed="${d.id === active.id}">${star ? picHTML(star) : ''}<span><b>${esc(d.name)}</b><small>${c.ok ? 'Ready' : `${c.total} of 60 cards`}</small></span></button>`;
      };
      const ready = R.checkDeck(active.cards, get), seg = (key, list, now) => `<div class="project-strip">${list.map(([v, name]) => `<button type="button" class="chip${String(now) === String(v) ? ' on' : ''}" aria-pressed="${String(now) === String(v)}" data-tb-${key}="${v}">${name}</button>`).join('')}</div>`;
      const saved = !M.B && sessionStorage.getItem(MATCH_KEY);
      return `<section class="card ptcg-panel tb-lobby">
        ${M.msg ? `<p class="tb-note" role="status">${esc(M.msg)}</p>` : ''}
        ${saved ? '<div class="tb-resume"><b>You have a match in progress.</b><button type="button" class="btn" id="tb-resume">Continue</button></div>' : ''}
        ${openRoom() ? '<div class="tb-resume"><b>You have an online match in progress.</b><button type="button" class="btn" id="tb-rejoin">Continue</button></div>' : ''}
        <h3>Pick your deck</h3>
        <div class="tb-decks">${decks.map(tile).join('')}</div>
        <div class="tb-opts"><div><b>Computer</b>${seg('level', Object.entries(LEVELS).map(([k, v]) => [k, v[0]]), M.level)}</div><div><b>Match</b>${seg('prizes', [[3, 'Quick'], [6, 'Full']], M.prizes)}</div></div>
        <div class="tb-go">${ready.ok ? '<button type="button" class="btn" id="tb-start">Battle the computer</button>' : '<button type="button" class="btn" id="tb-fix">Finish this deck</button>'}<button type="button" class="chip" id="tb-link"${ready.ok ? '' : ' disabled'}>Play a friend with a link</button><button type="button" class="chip" id="tb-code">Join with a code</button></div>
        <p class="mut tb-small">Win against the computer: ${M.prizes === 3 ? Math.round(LEVELS[M.level][1] / 2) : LEVELS[M.level][1]} coins. Friends: the winner gets 50 coins and the loser loses 50.</p>
        <details class="tb-how"><summary>How to play</summary><ol><li><b>Goal:</b> knock out Pokémon to take your ${M.prizes} prize cards. An ex Pokémon gives 2.</li><li><b>Each turn</b> you draw a card. Then play Basic Pokémon to your bench, evolve, use Trainers, and attach one Energy.</li><li><b>Attack</b> with the Pokémon in front. That ends your turn.</li><li><b>Weakness</b> doubles the damage. Fire is weak to Water, Water to Electric, Grass to Fire, and so on.</li><li><b>First turn:</b> whoever starts cannot attack or use a Supporter.</li><li>You also lose if you have no Pokémon left, or no cards to draw.</li></ol><p class="mut">Simpler than the real game: any Energy works for any attack.</p></details>
      </section>`;
    }

    /* ---------- Board ---------- */
    const mine = () => M.B?.[M.me], theirs = () => M.B?.[foe()];
    const myTurn = () => !!M.B && !M.B.winner && (M.B.phase === 'setup' ? !M.on : M.B.promote.length ? M.B.promote.includes(M.me) : M.B.turn === M.me) && (!M.on || M.on.status === 'playing');
    const foeName = () => M.on ? (M.on.name || 'Friend') : 'Computer';
    const targets = () => {
      const B = M.B; if (!myTurn()) return { side: '', list: [] };
      if (B.promote.includes(M.me)) return { side: M.me, list: mine().bench.map((_, i) => i) };
      if (M.pick?.retreat) return { side: M.me, list: mine().bench.map((_, i) => i) };
      if (M.pick?.h != null) { const u = R.handUse(B, M.me, M.pick.h); if (u.ok && u.targets) return { side: u.need === 'foe' ? foe() : M.me, list: u.targets }; }
      return { side: '', list: [] };
    };
    function unitHTML(s, to, T, fresh) {
      const S = M.B[s], u = to === 'a' ? S.active : S.bench[to], front = to === 'a';
      if (!u) return `<span class="tb-card tb-empty${front ? ' front' : ''}"></span>`;
      const hidden = M.B.phase === 'setup' && s !== M.me;
      if (hidden) return `<span class="tb-card tb-back${front ? ' front' : ''}"></span>`;
      const hp = R.hpLeft(u), pct = Math.round(100 * hp / u.card.hp), can = T.side === s && T.list.includes(to), fx = fresh && M.B.fx, by = fx && fx.by === s;
      const cls = [front ? 'front' : '', can ? 'can' : '', fx?.kind === 'attack' && front ? (by ? (s === M.me ? 'lunge' : 'lunge foe') : 'struck') : '', fx && by && fx.to === to && /energy|evolve/.test(fx.kind) ? 'glow' : ''].join(' ');
      return `<button type="button" class="tb-card ${cls}" style="--c:${COLOR[u.card.type] || COLOR.Any}" data-tb-unit="${s}:${to}" aria-label="${esc(u.card.name)}, ${hp} HP, ${u.en.length} Energy${can ? ', can be picked' : ''}">
        ${picHTML(u.card, front)}
        <span class="tb-hp"><b>${hp}</b><i style="width:${pct}%;background:${pct > 50 ? '#4ade80' : pct > 20 ? '#fbbf24' : '#f87171'}"></i></span>
        ${u.en.length ? `<span class="tb-ens">${u.en.slice(0, 6).map(e => pip(e)).join('')}${u.en.length > 6 ? `<b>+${u.en.length - 6}</b>` : ''}</span>` : ''}
        ${u.status ? `<span class="tb-status">${esc(u.status)}</span>` : ''}
        ${fx?.kind === 'attack' && front && !by && fx.dmg ? `<span class="tb-dmg">−${fx.dmg}</span>` : ''}
      </button>`;
    }
    const sideHTML = (s, T, fresh) => {
      const S = M.B[s], me = s === M.me;
      return `<div class="tb-side ${me ? 'me' : 'foe'}"${me ? ' data-tb-field' : ''}>
        <div class="tb-prizes" title="Prize cards left"><span class="tb-stack">${Array.from({ length: S.prizes.length }, () => '<i></i>').join('')}</span><small><b>${S.prizes.length}</b> prize${S.prizes.length === 1 ? '' : 's'}</small></div>
        <div class="tb-bench" aria-label="${me ? 'Your' : foeName() + '’s'} bench">${Array.from({ length: R.BENCH }, (_, i) => unitHTML(s, i, T, fresh)).join('')}</div>
        <div class="tb-piles"><span title="Cards left in deck"><i class="tb-pile"></i><small><b>${S.deck.length}</b> deck</small></span><button type="button" data-tb-pile="${s}" title="See the discard pile"><i class="tb-pile open">${S.discard.length ? face(S.discard.at(-1)) : ''}</i><small><b>${S.discard.length}</b> used</small></button></div>
      </div>`;
    };
    function movesHTML() {
      const B = M.B, S = mine(), u = S.active;
      if (B.phase === 'setup') return `<button type="button" class="btn" id="tb-ready"${u ? '' : ' disabled'}>Start</button>`;
      if (!u) return '';
      const row = n => {
        const m = n === 2 ? u.card.m2 : u.card.m1; if (!m || !m.n) return '';
        const use = R.attackUse(B, M.me, n), d = R.estimate(B, M.me, u, m, theirs().active), kill = use.ok && theirs().active && d >= R.hpLeft(theirs().active);
        return `<button type="button" class="tb-atk${use.ok ? ' ready' : ''}${kill ? ' kill' : ''}" data-tb-atk="${n}"${use.ok && myTurn() ? '' : ' disabled'} title="${esc(m.tx || '')}"><span class="tb-cost">${Array.from({ length: m.c }, (_, i) => `<i class="${i < u.en.length ? 'on' : ''}"></i>`).join('')}</span><b>${esc(m.n)}</b><strong>${d || ''}</strong><small>${use.ok || !myTurn() ? (kill ? 'Knocks it out!' : esc(m.tx || (m.d ? 'Attack' : ''))) : esc(use.why)}</small></button>`;
      };
      const rt = R.retreatUse(B, M.me), psy = [u, ...S.bench].some(x => x.card.name === 'Gardevoir') && !S.psyUsed && S.discard.some(R.isEnergy);
      return `${row(1)}${row(2)}<div class="tb-turnbtns">${psy ? '<button type="button" class="chip" id="tb-psy">Psy Shadow</button>' : ''}<button type="button" class="chip${M.pick?.retreat ? ' on' : ''}" id="tb-retreat"${rt.ok ? '' : ' disabled'} title="${esc(rt.why || 'Swap with a benched Pokémon')}">Retreat${rt.cost ? ` (${rt.cost})` : ''}</button><button type="button" class="chip" id="tb-end"${myTurn() && !B.promote.length ? '' : ' disabled'}>End turn</button></div>`;
    }
    function infoHTML() {
      const B = M.B;
      if (M.pick?.retreat) return `<span>Tap a Pokémon on your bench to swap in.</span><button type="button" class="chip" id="tb-unpick">Cancel</button>`;
      const c = M.pick?.h != null && mine().hand[M.pick.h];
      if (c) {
        const u = R.handUse(B, M.me, M.pick.h), words = R.isTrainer(c) ? R.trainerFx(c)[1] : R.isEnergy(c) ? 'Tap one of your Pokémon to attach it.' : u.need === 'mine' ? `Tap ${c.from} to evolve it.` : `${c.stage}, ${c.hp} HP.`;
        return `<span><b>${esc(c.name)}</b> ${esc(u.ok ? words : u.why)}</span>${u.ok && !u.targets ? `<button type="button" class="btn" id="tb-use">${u.need === 'deck' ? 'Choose' : u.label}</button>` : ''}<button type="button" class="chip" id="tb-look">Look</button>`;
      }
      return `<span>${esc(R.hint(B, M.me))}</span>`;
    }
    function boardHTML() {
      const B = M.B, fresh = B.fx && B.fx.id !== M.seen, T = targets();
      M.seen = B.fx?.id || 0;
      const last = B.log.at(-1) || (B.phase === 'setup' ? 'Choose who fights first.' : ''), mineNow = myTurn();
      const turn = B.winner ? 'Match over' : B.phase === 'setup' ? 'Get ready' : mineNow ? 'Your turn' : `${foeName()}’s turn`;
      const net = M.on && (M.on.err || (!navigator.onLine ? 'No connection. It continues when you are back online.' : M.on.slow ? 'Sending…' : ''));
      const A = mine()?.active, F = theirs()?.active;
      return `<section class="tb" style="--me:${COLOR[A?.card.type] || '#38bdf8'};--foe:${COLOR[F?.card.type] || '#f87171'}" aria-label="Battle">
        <header class="tb-top"><button type="button" class="chip" id="tb-exit">${M.on ? 'Leave' : 'Exit'}</button><div><b class="${mineNow ? 'on' : ''}">${esc(turn)}</b><small>${B.turnNum ? 'Turn ' + B.turnNum : ''}</small><span class="tb-say" role="status">${esc(net || last)}</span></div><button type="button" class="chip" id="tb-log">Log</button></header>
        <div class="tb-field">
          ${sideHTML(foe(), T, fresh)}
          <div class="tb-duel">
            <div class="tb-moves">${movesHTML()}</div>
            <div class="tb-ring" aria-hidden="true"></div>
            ${unitHTML(M.me, 'a', T, fresh)}
            <span class="tb-vs" aria-hidden="true">VS</span>
            ${unitHTML(foe(), 'a', T, fresh)}
            <div class="tb-foeinfo"><b>${esc(foeName())}</b><small>${theirs().hand.length} cards in hand</small>${F && B.phase !== 'setup' ? [F.card.m1, F.card.m2].filter(m => m && m.n).map(m => `<span>${esc(m.n)}<b>${m.d || ''}</b></span>`).join('') + `<small>Weak to ${esc(R.WEAK[F.card.type] || 'nothing')}</small>` : ''}</div>
            ${fresh && B.fx.kind === 'attack' ? `<div class="tb-shout" style="--c:${COLOR[B.fx.type] || '#fff'}">${esc(B.fx.name)}${B.fx.weak ? '<small>Weakness ×2</small>' : ''}</div>` : ''}
          </div>
          ${sideHTML(M.me, T, fresh)}
        </div>
        <div class="tb-info">${infoHTML()}</div>
        <div class="tb-cards">${orbsHTML()}<div class="tb-hand" aria-label="Your hand">${mine().hand.map((c, i) => { if (R.isEnergy(c)) return ''; const u = R.handUse(B, M.me, i), on = M.pick?.h === i; return `<button type="button" class="tb-hcard${u.ok && myTurn() ? ' ok' : ''}${on ? ' on' : ''}" data-tb-hand="${i}" aria-pressed="${on}" aria-label="${esc(c.name)}">${face(c)}</button>`; }).join('') || '<span class="mut">No cards in hand</span>'}</div></div>
        ${coinsHTML()}${sheetHTML()}${B.winner ? endHTML() : ''}
      </section>`;
    }
    // Energy in hand: one round token for each type with a number, kept apart from the cards.
    function orbsHTML() {
      const groups = new Map(); mine().hand.forEach((c, i) => { if (R.isEnergy(c)) groups.set(c.id, [...(groups.get(c.id) || []), i]); });
      return groups.size ? `<div class="tb-orbs" aria-label="Your Energy">${[...groups.values()].map(list => { const i = list.includes(M.pick?.h) ? M.pick.h : list[0], c = mine().hand[i], el = R.energyOf(c), on = M.pick?.h === i, ok = R.handUse(M.B, M.me, i).ok && myTurn(); return `<button type="button" class="tb-orb${ok ? ' ok' : ''}${on ? ' on' : ''}" style="--c:${COLOR[el] || COLOR.Any}" data-tb-hand="${i}" aria-pressed="${on}" aria-label="${esc(c.name)}, ${list.length} in hand" title="${esc(c.name)}">${glyph(el)}${list.length > 1 ? `<b>${list.length}</b>` : ''}</button>`; }).join('')}</div>` : '';
    }
    /* The coins of the last move: they spin, land on heads (Poké Ball side) or tails, then fade. */
    const FLIP_MS = 2600;
    function coinsHTML() {
      const B = M.B, list = (B.flips || []).slice(0, 10), t = Date.now() - (M.flipAt || 0);
      if (!list.length || M.flipSeen !== B.flipId || t > FLIP_MS) return '';
      const h = list.filter(Boolean).length, text = B.flipWhy === 'first' ? (B.first === M.me ? 'You go first' : `${foeName()} goes first`) : list.length === 1 ? (h ? 'Heads!' : 'Tails') : `${h} of ${list.length} heads`;
      return `<div class="tb-flip" role="status" style="--ago:${-t}ms"><div>${list.map((x, i) => `<span class="tb-coin ${x ? 'h' : 't'}" style="--i:${i}"><i class="a"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 0 1 18 0z" fill="#ef4444"/><path d="M3 12a9 9 0 0 0 18 0z" fill="#fff"/><path d="M3 12h18" stroke="#1f2937" stroke-width="1.6"/><circle cx="12" cy="12" r="9" fill="none" stroke="#1f2937" stroke-width="1.4"/><circle cx="12" cy="12" r="2.8" fill="#fff" stroke="#1f2937" stroke-width="1.4"/></svg></i><i class="b">T</i></span>`).join('')}</div><b>${esc(text)}</b></div>`;
    }
    function sheetHTML() {
      const s = M.sheet; if (!s) return '';
      const close = '<button type="button" class="chip" id="tb-close">Close</button>';
      if (s.kind === 'log') return `<div class="tb-sheet"><div><header><h3>What happened</h3>${close}</header><ol class="tb-loglist">${[...M.B.log].reverse().map(x => `<li>${esc(x)}</li>`).join('')}</ol></div></div>`;
      if (s.kind === 'leave') return `<div class="tb-sheet"><div class="small"><h3>Leave this match?</h3><p>${M.on?.friend ? 'Leaving counts as a loss, and you lose 50 coins.' : 'Leaving ends the match for both of you.'}</p><div class="tb-go"><button type="button" class="btn" id="tb-giveup">Leave</button><button type="button" class="chip" id="tb-close">Keep playing</button></div></div></div>`;
      if (s.kind === 'pile') return `<div class="tb-sheet"><div><header><h3>${s.s === M.me ? 'Your' : esc(foeName()) + '’s'} used cards</h3>${close}</header><div class="tb-grid">${[...M.B[s.s].discard].reverse().map((c, i) => `<button type="button" class="tb-hcard" data-tb-seen="${i}" aria-label="${esc(c.name)}, see details">${face(c)}</button>`).join('') || '<p class="mut">Nothing here yet.</p>'}</div></div></div>`;
      if (s.kind === 'deck') {
        const use = R.handUse(M.B, M.me, M.pick?.h ?? -1), seen = new Set(), S = mine(), list = !use.ok ? [] : S.deck.filter(c => use.pool(c) && !seen.has(c.id) && seen.add(c.id));
        const helps = c => c.from && [S.active, ...S.bench].some(u => u && u.card.name === c.from);
        return `<div class="tb-sheet"><div><header><h3>Choose a card from your deck</h3>${close}</header><div class="tb-grid">${list.sort((a, b) => helps(b) - helps(a) || R.isBasic(b) - R.isBasic(a) || a.name.localeCompare(b.name)).map(c => `<button type="button" class="tb-hcard${helps(c) ? ' ok' : ''}" data-tb-find="${esc(c.id)}" aria-label="${esc(c.name)}">${face(c)}</button>`).join('')}</div></div></div>`;
      }
      const c = s.card, u = s.unit, shut = s.back ? '<button type="button" class="chip" id="tb-back">‹ Used cards</button>' : close, line = m => m && m.n ? `<li><b>${esc(m.n)}</b> <span>${m.c} Energy${m.d ? `, ${m.d} damage` : ''}</span>${m.tx ? `<small>${esc(m.tx)}</small>${R.fxOf(m) === 'ok' ? '<small class="mut">Nothing to remove: this game has no Stadiums, Tools, Special Energy or Resistance.</small>' : R.fxOf(m) ? '' : '<small class="mut">This extra effect is not used in this game.</small>'}` : ''}</li>` : '';
      return `<div class="tb-sheet"><div class="look"><span class="tb-big">${face(c, true)}</span><div><header><h3>${esc(c.name)}</h3>${shut}</header>${R.isMon(c) ? `<p>${esc(c.stage)}${c.from ? ` from ${esc(c.from)}` : ''} · ${u ? `${R.hpLeft(u)} of ${c.hp}` : c.hp} HP · weak to ${esc(R.WEAK[c.type] || 'nothing')}</p><ul>${line(c.m1)}${line(c.m2)}</ul>` : `<p>${esc(R.isEnergy(c) ? 'Attach one each turn. Any Energy works for any attack.' : R.trainerFx(c)[1])}</p>`}<p class="mut">This game uses simpler words and rules than the printed card.</p></div></div></div>`;
    }
    function endHTML() {
      const B = M.B, won = B.winner === M.me;
      return `<div class="tb-sheet end ${won ? 'won' : ''}"><div class="small"><h2>${won ? 'You win!' : `${esc(foeName())} wins`}</h2><p>${esc(B.why)}</p>${M.prize != null && M.prize !== 0 ? `<p class="tb-coins">${M.prize > 0 ? '+' : '−'}${Math.abs(M.prize)} coins</p>` : ''}${M.score ? `<p>${esc(M.score)}</p>` : ''}<div class="tb-go">${M.on ? (M.on.friend ? '<button type="button" class="btn" id="tb-rematch">Play again</button>' : '') : '<button type="button" class="btn" id="tb-again">Play again</button>'}<button type="button" class="chip" id="tb-done">Done</button></div></div></div>`;
    }
    function waitHTML() {
      const url = roomLink(), err = M.on.err;
      return `<section class="card ptcg-panel tb-wait"><h3>${err ? 'Could not open the match' : M.on.name ? `Waiting for ${esc(M.on.name)}` : 'Send this link'}</h3>
        <p class="mut">${esc(err || (M.on.friend ? 'The invite is in your chat. The match starts by itself when they join.' : 'Anyone with the link can play. They do not need an account. The match starts by itself.'))}</p>
        ${err ? '' : `<input readonly value="${esc(url)}" aria-label="Match link" id="tb-url"><div class="tb-go"><button type="button" class="btn" id="tb-share">${navigator.share ? 'Share link' : 'Copy link'}</button>${navigator.share ? '<button type="button" class="chip" id="tb-copy">Copy link</button>' : ''}<button type="button" class="chip" id="tb-cancel">Cancel</button></div><p class="mut tb-small">Code: <b>${esc(M.on.id)}</b></p>`}
        ${err ? '<button type="button" class="chip" id="tb-cancel">Back</button>' : ''}</section>`;
    }
    const html = () => { style(); return M.on && (M.on.status === 'waiting' || !M.B?.p2) ? waitHTML() : M.B ? boardHTML() : lobby(); };

    /* ---------- Playing ---------- */
    const store = () => { if (M.on || !M.B) return; try { M.B.winner ? sessionStorage.removeItem(MATCH_KEY) : sessionStorage.setItem(MATCH_KEY, JSON.stringify({ b: R.pack(M.B), level: M.level, prizes: M.prizes })); } catch {} };
    function startBot() {
      const mineDeck = ctx.activeDeck(); if (!R.checkDeck(mineDeck.cards, get).ok) return;
      stop();
      const my = {}; mineDeck.cards.map(get).filter(R.isMon).forEach(c => { my[c.type] = (my[c.type] || 0) + 1; });
      const main = Object.entries(my).sort((a, b) => b[1] - a[1])[0]?.[0];
      const others = R.STARTERS.filter(d => d.el !== main && d.el !== M.foeEl), pick = others[Math.floor(Math.random() * others.length)];
      M.foeEl = pick.el; M.me = 'p1'; M.paid = false; M.prize = null; M.score = ''; M.pick = null; M.sheet = null;
      M.B = R.create({ deck1: mineDeck.cards.map(get), deck2: pick.cards.map(id => R.BY[id]), prizes: M.prizes, first: Math.random() < .5 ? 'p1' : 'p2' });
      M.seen = 0; after();
    }
    function resume() {
      try { const x = JSON.parse(sessionStorage.getItem(MATCH_KEY)); const B = R.unpack(x.b); if (!B) throw 0; M.B = B; M.level = x.level; M.prizes = x.prizes; M.me = 'p1'; M.paid = false; M.prize = null; M.seen = B.fx?.id || 0; after(); }
      catch { sessionStorage.removeItem(MATCH_KEY); redraw(); }
    }
    function stop() { clearTimeout(M.timer); M.B = null; M.pick = null; M.sheet = null; }
    function sound() { const f = M.B?.fx; if (!f || f.id === M.heard) return; M.heard = f.id; sfx(f.kind === 'attack' ? 'hit' : f.kind === 'evolve' ? 'evolve' : 'energy'); }
    function after() {
      if (M.B?.flips?.length && M.flipSeen !== M.B.flipId) { M.flipSeen = M.B.flipId; M.flipAt = Date.now(); sfx('energy'); }
      sound(); store();
      if (M.B?.winner) finish();
      redraw();
      clearTimeout(M.timer);
      if (!M.on && M.B && !M.B.winner && M.B.phase === 'play' && (M.B.promote.includes('p2') || (!M.B.promote.length && M.B.turn === 'p2'))) M.timer = setTimeout(botStep, Math.max(M.B.fx?.kind === 'attack' ? 1250 : 800, (M.flipAt || 0) + FLIP_MS - 300 - Date.now()));
    }
    function botStep() {
      const B = M.B; if (!B || B.winner || M.on) return;
      if (!document.querySelector('.tb')) { M.timer = setTimeout(botStep, 1000); return; } // wait while another page is open
      const err = R.act(B, 'p2', R.botMove(B, 'p2', M.level));
      if (err) R.act(B, 'p2', { t: 'end' });
      after();
    }
    function doIt(a) {
      const wasTurn = M.B.turn, err = R.act(M.B, M.me, a);
      if (err) { M.B.log.push(err); redraw(); return; }
      M.pick = null; M.sheet = null;
      if (M.on) push(M.B.turn !== wasTurn || !!M.B.winner);
      after();
    }
    function finish() {
      if (M.paid) return; M.paid = true;
      const won = M.B.winner === M.me;
      if (won) { sfx('win'); ctx.won(); }
      if (!M.on) { const base = won ? LEVELS[M.level][1] : 20; M.prize = M.prizes === 3 ? Math.round(base / 2) : base; window.addCoins?.(M.prize); }
      else void settleOnline(won);
    }
    async function settleOnline(won) {
      try { sessionStorage.removeItem(ROOM_KEY); } catch {}
      const r = await window.frRecordResult?.({ game: 'tcg', room: M.on.id, uid: M.on.uid, name: M.on.name, result: won ? 'w' : 'l' });
      if (r) { M.prize = r.coins; M.score = r.score; }
      redraw();
    }
    function tapUnit(key) {
      const [s, t] = key.split(':'), to = t === 'a' ? 'a' : Number(t), T = targets();
      if (T.side === s && T.list.includes(to)) {
        if (M.B.promote.includes(M.me)) return doIt({ t: 'promote', to });
        if (M.pick.retreat) return doIt({ t: 'retreat', to });
        return doIt({ t: 'hand', h: M.pick.h, to });
      }
      const u = to === 'a' ? M.B[s].active : M.B[s].bench[to];
      M.sheet = { kind: 'card', card: u.card, unit: u }; redraw();
    }
    function useHand(h, to) {
      const u = R.handUse(M.B, M.me, h);
      if (u.ok && u.need === 'deck') { M.pick = { h }; M.sheet = { kind: 'deck' }; return redraw(); }
      doIt({ t: 'hand', h, to });
    }
    // Drag a hand card onto a Pokémon, or anywhere on your side. A tap works too.
    function drag(card, root) {
      card.addEventListener('pointerdown', e => {
        if (e.button > 0 || !myTurn()) return;
        const h = Number(card.dataset.tbHand), u = R.handUse(M.B, M.me, h), sx = e.clientX, sy = e.clientY; let ghost = null;
        const under = ev => document.elementFromPoint(ev.clientX, ev.clientY);
        const move = ev => {
          if (!ghost) {
            const dx = ev.clientX - sx, dy = ev.clientY - sy;
            if (Math.hypot(dx, dy) < 9) return;
            if (!u.ok || (e.pointerType === 'touch' && Math.abs(dx) > Math.abs(dy))) return done(); // sideways swipe scrolls the hand
            ghost = card.cloneNode(true); ghost.className = (R.isEnergy(mine().hand[h]) ? 'tb-orb' : 'tb-hcard') + ' tb-ghost'; ghost.style.width = card.offsetWidth + 'px'; root.querySelector('.tb').append(ghost); card.style.opacity = '.25';
            if (u.targets) u.targets.forEach(t => root.querySelector(`[data-tb-unit="${u.need === 'foe' ? foe() : M.me}:${t}"]`)?.classList.add('can'));
          }
          ev.preventDefault(); ghost.style.transform = `translate(${ev.clientX - card.offsetWidth / 2}px,${ev.clientY - 70}px) rotate(-3deg)`;
        };
        const done = ev => {
          document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', done); document.removeEventListener('pointercancel', done);
          if (!ghost) return;
          ghost.remove(); card.style.opacity = ''; M.dragged = Date.now();
          const el = ev?.type === 'pointerup' && under(ev), unit = el?.closest?.('[data-tb-unit]')?.dataset.tbUnit;
          if (u.targets && unit) { const [s, t] = unit.split(':'), to = t === 'a' ? 'a' : Number(t); if (s === (u.need === 'foe' ? foe() : M.me) && u.targets.includes(to)) return doIt({ t: 'hand', h, to }); }
          else if (!u.targets && el && el.closest('.tb-field')) return useHand(h);
          redraw();
        };
        document.addEventListener('pointermove', move, { passive: false }); document.addEventListener('pointerup', done); document.addEventListener('pointercancel', done);
      });
    }

    function wire(root) {
      const on = (id, fn) => root.querySelector(id)?.addEventListener('click', fn);
      const each = (sel, fn) => root.querySelectorAll(sel).forEach(b => b.addEventListener('click', () => fn(b)));
      const opts = () => { try { localStorage.setItem('amlq-tcg-options', JSON.stringify({ level: M.level, prizes: M.prizes })); } catch {} redraw(); };
      each('[data-tb-deck]', b => { ctx.setDeck(b.dataset.tbDeck); redraw(); });
      each('[data-tb-level]', b => { M.level = b.dataset.tbLevel; opts(); });
      each('[data-tb-prizes]', b => { M.prizes = Number(b.dataset.tbPrizes); opts(); });
      on('#tb-start', startBot); on('#tb-resume', resume); on('#tb-rejoin', () => join(openRoom())); on('#tb-fix', ctx.openDeck);
      on('#tb-link', () => create());
      on('#tb-code', () => { window.askText('Join a match', 'Match code or link from your friend', '', 'Join', c => { const id = /([a-z0-9]{10})$/.exec(c.toLowerCase())?.[1]; if (id) join(id); else { M.msg = 'That code does not look right. It has 10 letters and numbers.'; redraw(); } }, null, 300); });
      on('#tb-ready', () => doIt({ t: 'ready' }));
      on('#tb-end', () => doIt({ t: 'end' })); on('#tb-psy', () => doIt({ t: 'psy' }));
      on('#tb-retreat', () => { M.pick = M.pick?.retreat ? null : { retreat: true }; redraw(); });
      on('#tb-unpick', () => { M.pick = null; redraw(); });
      on('#tb-use', () => useHand(M.pick.h));
      on('#tb-look', () => { M.sheet = { kind: 'card', card: mine().hand[M.pick.h] }; redraw(); });
      root.querySelectorAll('#tb-close').forEach(b => b.addEventListener('click', () => { M.sheet = null; redraw(); }));
      on('#tb-log', () => { M.sheet = { kind: 'log' }; redraw(); });
      on('#tb-exit', () => { if (M.on) { M.sheet = { kind: 'leave' }; return redraw(); } store(); stop(); redraw(); });
      on('#tb-giveup', giveUp);
      on('#tb-again', startBot);
      on('#tb-rematch', () => { const o = M.on; leave(); create(o.uid, o.name); });
      on('#tb-done', () => { const o = M.on; leave(); if (o) window.tcgMatchClosed?.(o.friend ? o.uid : ''); else redraw(); });
      on('#tb-cancel', cancel); on('#tb-copy', copy); on('#tb-share', () => navigator.share ? navigator.share({ title: 'Pocket TCG', text: 'Play a Pokémon card match with me. No account needed.', url: roomLink() }).catch(() => {}) : copy());
      each('[data-tb-atk]', b => doIt({ t: 'attack', n: Number(b.dataset.tbAtk) }));
      each('[data-tb-pile]', b => { M.sheet = { kind: 'pile', s: b.dataset.tbPile }; redraw(); });
      each('[data-tb-seen]', b => { const s = M.sheet; M.sheet = { kind: 'card', card: [...M.B[s.s].discard].reverse()[Number(b.dataset.tbSeen)], back: s }; if (M.sheet.card) redraw(); });
      on('#tb-back', () => { M.sheet = M.sheet.back; redraw(); });
      each('[data-tb-find]', b => doIt({ t: 'hand', h: M.pick.h, pick: b.dataset.tbFind }));
      each('[data-tb-unit]', b => tapUnit(b.dataset.tbUnit));
      root.querySelectorAll('[data-tb-hand]').forEach(b => {
        b.addEventListener('click', () => { if (Date.now() - (M.dragged || 0) < 300) return; const h = Number(b.dataset.tbHand); if (M.pick?.h === h) { const u = R.handUse(M.B, M.me, h); if (u.ok && !u.targets && myTurn()) return useHand(h); M.pick = null; } else M.pick = { h }; const x = root.querySelector('.tb-hand').scrollLeft; redraw(); const el = document.querySelector('.tb-hand'); if (el) el.scrollLeft = x; });
        drag(b, root);
      });
    }

    /* ---------- Online ----------
       Whoever has the turn writes the match. Moves are grouped into one short message, which keeps mobile data low.
       Firestore keeps unsent moves and sends them when the connection returns. */
    const SY = () => window.SY, ref = id => SY().fs.doc(SY().db, 'tcgGames', id);
    const roomLink = () => location.origin + location.pathname + '?tcg=' + (M.on?.id || '');
    const errText = e => e?.code === 'resource-exhausted' ? 'Online play is resting: today’s free limit is used up. It opens again at about 4 pm.' : e?.code === 'permission-denied' ? 'This match is not open to you, or it has ended.' : e?.code === 'unavailable' ? 'No connection. Check your internet and try again.' : (e?.message || 'Something went wrong.');
    function copy() { const b = document.getElementById('tb-copy') || document.getElementById('tb-share'); navigator.clipboard?.writeText(roomLink()).then(() => { if (b) b.textContent = 'Copied'; }).catch(() => document.getElementById('tb-url')?.select()); }
    function leave() { try { M.on?.unsub?.(); } catch {} clearTimeout(M.on?.send); clearTimeout(M.on?.late); M.on = null; stop(); try { sessionStorage.removeItem(ROOM_KEY); } catch {} }
    async function cancel() { const o = M.on; leave(); redraw(); if (o?.status === 'waiting' && o.me === 'p1') { try { await SY().fs.deleteDoc(ref(o.id)); } catch {} window.frForgetOpen?.(o.id); } if (o && !o.friend) window.tcgMatchClosed?.(''); }
    async function giveUp() { if (!M.B?.winner) { M.B.phase = 'over'; M.B.winner = foe(); M.B.why = 'The other player left.'; M.sheet = null; push(true); after(); } }
    function open(id, me, extra) {
      leave(); M.me = me; M.paid = false; M.prize = null; M.score = ''; M.seen = 0;
      M.on = { id, me, status: 'waiting', name: '', uid: '', friend: false, moves: -1, err: '', slow: false, ...extra };
      try { sessionStorage.setItem(ROOM_KEY, JSON.stringify({ id, until: Date.now() + 864e5 })); } catch {}
      ctx.showBattle();
    }
    function listen() {
      const o = M.on;
      o.unsub = SY().fs.onSnapshot(ref(o.id), { includeMetadataChanges: true }, snap => {
        if (M.on !== o) return;
        if (!snap.exists()) { if (snap.metadata.fromCache) return; o.err = 'This match was closed.'; o.status = 'waiting'; M.B = null; return redraw(); }
        const d = snap.data(), mineWrite = snap.metadata.hasPendingWrites, newer = d.moves > o.moves || d.status !== o.status;
        if (!mineWrite && o.slow) { o.slow = false; clearTimeout(o.late); redraw(); }
        if (mineWrite || !newer) return;
        o.status = d.status; o.moves = d.moves; o.err = '';
        o.name = (o.me === 'p1' ? d.p2Name : d.p1Name) || o.name; o.uid = (o.me === 'p1' ? d.p2 : d.p1) || o.uid;
        if (o.uid && !o.friend && !o.asked) { o.asked = true; window.frIsFriend?.(o.uid).then(yes => { if (yes) o.friend = true; }); }
        const B = R.unpack(d.state);
        if (!B) { o.err = 'One of you has an older version of the site. Both reload the page, then start a new match.'; o.status = 'waiting'; return redraw(); }
        if (d.status === 'done' && !B.winner) { B.winner = d.winner; B.why ||= 'The other player left.'; }
        if (B.p2) { const keep = M.pick; M.B = B; M.pick = B.turn === M.me ? keep : null; if (M.pick?.h >= mine().hand.length) M.pick = null; after(); } else redraw();
      }, e => { if (M.on === o) { o.err = errText(e); redraw(); } });
    }
    function push(now) {
      const o = M.on; if (!o) return; clearTimeout(o.send);
      const go = async () => {
        if (M.on !== o || !M.B) return;
        const B = M.B; o.moves++;
        clearTimeout(o.late); o.late = setTimeout(() => { if (M.on === o) { o.slow = true; redraw(); } }, 3500);
        try {
          await SY().fs.updateDoc(ref(o.id), { turn: B.turn, status: B.winner ? 'done' : 'playing', winner: B.winner || '', log: String(B.log.at(-1) || '').slice(0, 290), state: R.pack(B), moves: o.moves });
          clearTimeout(o.late); if (o.slow) { o.slow = false; if (M.on === o) redraw(); }
        } catch (e) {
          if (M.on !== o) return; clearTimeout(o.late); o.slow = false; o.err = errText(e);
          // Line up with the server again, then resend if it is still this player's move.
          try { const d = (await SY().fs.getDoc(ref(o.id))).data(); if (d && d.status === 'playing' && d.turn === M.me && (o.tries = (o.tries || 0) + 1) < 4) { o.moves = d.moves; setTimeout(go, 1500 * o.tries); } } catch {}
          redraw();
        }
      };
      if (now) go(); else o.send = setTimeout(go, 900);
    }
    async function user() {
      await window.syncLoad?.();
      const s = SY(); if (!s?.fs || !s.db) throw Error('Not connected yet. Try again in a moment.');
      if (!s.user) s.user = (await s.au.signInAnonymously(s.auth)).user;
      return s.user;
    }
    const nick = () => String(window.myNick ? window.myNick() : 'Player').slice(0, 24) || 'Player';
    const myDeck = () => { const d = ctx.activeDeck(); return (R.checkDeck(d.cards, get).ok ? d.cards.map(get) : R.STARTERS[0].cards.map(id => R.BY[id])); };
    async function create(uid = '', name = '') {
      M.msg = '';
      if (window.signedUser && !window.signedUser()) { M.msg = 'Sign in with Google to make a match. The person you invite does not need an account.'; ctx.showBattle(); return; }
      const a = 'abcdefghijkmnpqrstuvwxyz23456789', id = Array.from(crypto.getRandomValues(new Uint8Array(10)), n => a[n % 32]).join('');
      open(id, 'p1', { uid, name, friend: !!uid });
      const o = M.on;
      try {
        const u = await user(), B = R.create({ deck1: myDeck(), prizes: M.prizes, auto: true });
        await SY().fs.setDoc(ref(id), { p1: u.uid, p2: '', p1Name: nick(), p2Name: '', invite: uid, turn: 'p1', status: 'waiting', winner: '', log: 'Waiting…', state: R.pack(B), moves: 0, expiresAt: SY().fs.Timestamp.fromMillis(Date.now() + 864e5) });
        if (M.on !== o) return;
        listen(); if (uid) { window.frRememberOpen?.({ id, game: 'tcg', uid, name }); void window.frSendInvite?.(uid, 'tcg', roomLink()); }
      } catch (e) { if (M.on === o) { o.err = errText(e); redraw(); } }
    }
    async function join(id, guestName = '') {
      M.msg = '';
      try {
        const u = await user(), r = ref(id), d = (await SY().fs.getDoc(r)).data(), me = u.uid;
        if (!d || (d.expiresAt?.toMillis?.() || 0) < Date.now()) throw Error('This match was not found or has ended.');
        if (d.p1 !== me && d.p2 && d.p2 !== me) throw Error('This match already has two players.');
        if (d.invite && d.p1 !== me && d.invite !== me) throw Error('This match was made for someone else.');
        const role = d.p1 === me ? 'p1' : 'p2';
        if (role === 'p2' && !d.p2) {
          const B = R.unpack(d.state); if (!B) throw Error('The other player has an older version. Ask them to reload and send a new link.');
          B.p2 = R.newSide(myDeck(), B.need, Math.random); R.autoSetup(B, 'p2'); R.start(B, Math.random);
          await SY().fs.updateDoc(r, { p2: me, p2Name: (guestName || nick()).slice(0, 24), status: 'playing', state: R.pack(B), log: 'The match starts.' });
        }
        const other = role === 'p1' ? d.p2 : d.p1, name = role === 'p1' ? d.p2Name : d.p1Name;
        open(id, role, { uid: other, name, friend: !!d.invite });
        if (d.invite) window.frRememberOpen?.({ id, game: 'tcg', uid: other || d.invite, name });
        listen(); return true;
      } catch (e) {
        const text = e?.code ? errText(e) : e.message; try { sessionStorage.removeItem(ROOM_KEY); } catch {}
        if (guestName) throw Error(text);
        M.msg = text; ctx.showBattle();
      }
    }
    addEventListener('online', () => { if (M.on) redraw(); }); addEventListener('offline', () => { if (M.on) redraw(); });

    function style() {
      if (document.getElementById('tb-style')) return;
      const st = document.createElement('style'); st.id = 'tb-style';
      st.textContent = `
      .tb-lobby{gap:14px}.tb-lobby h3,.tb-wait h3{margin:0}.tb-small{margin:0;font-size:13px}.tb-note{margin:0;padding:10px 14px;border:1px solid var(--line);border-radius:12px;background:var(--bg)}
      .tb-decks{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px}
      .tb-deck{display:flex;align-items:center;gap:12px;margin:0;padding:8px;border:2px solid var(--line);border-radius:14px;background:linear-gradient(110deg,color-mix(in srgb,var(--c) 24%,var(--bg)),var(--bg) 70%);color:var(--ink);font:inherit;text-align:left;cursor:pointer}.tb-deck img{width:46px;aspect-ratio:63/88;object-fit:cover;border-radius:5px}.tb-deck span{display:grid;min-width:0}.tb-deck b{overflow:hidden;text-overflow:ellipsis}.tb-deck small{color:var(--mut);font-size:13px}.tb-deck.on{border-color:var(--c)}
      .tb-opts{display:flex;gap:14px 28px;flex-wrap:wrap}.tb-opts>div{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.tb-go{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.tb-go :is(.btn,.chip){margin:0;min-height:46px}
      .tb-resume{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;border:1px solid var(--co);border-radius:14px}.tb-resume .btn{margin:0}
      .tb-how summary{cursor:pointer}.tb-how ol{margin:8px 0;padding-left:20px;display:grid;gap:6px;font-size:14px;line-height:1.5}
      .tb-wait{gap:12px}.tb-wait p{margin:0}.tb-wait input{width:100%;margin:0;box-sizing:border-box}
      .tb{--aw:min(22vh,176px);--bw:min(8vh,78px);--hw:min(11.500vh,100px);position:fixed;inset:0;z-index:10040;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;gap:4px;padding:8px max(12px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));box-sizing:border-box;background:radial-gradient(ellipse at 50% 46%,#1d2b4a,#0c1222 62%,#070a13);color:#eef2f8;overflow:hidden;user-select:none;-webkit-user-select:none}
      .tb button{font-family:inherit}.tb .btn{white-space:nowrap}.tb .chip{margin:0;min-height:38px;background:rgba(15,23,42,.8);color:#eef2f8;border-color:rgba(148,163,184,.4)}.tb .chip.on{background:var(--me);color:#0b1020}.tb :disabled{cursor:default}
      .tb-top{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center}.tb-top{gap:10px}.tb-top>div{display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;gap:0 10px;min-width:0}.tb-top>div b{font-size:17px}.tb-top>div b.on{color:#4ade80}.tb-top small{color:#b6c2d6}.tb-top>:first-child{justify-self:start}.tb-top>:last-child{justify-self:end}
      .tb-field{display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:6px;width:min(1180px,100%);margin:0 auto;min-height:0}
      .tb-side{display:grid;grid-template-columns:120px minmax(0,1fr) 150px;align-items:center;gap:10px;padding:8px 12px 5px;border-radius:14px;border:1.500px solid}.tb-side.foe{border-color:rgba(248,113,113,.45);background:linear-gradient(180deg,rgba(127,29,29,.5),rgba(127,29,29,.14))}.tb-side.me{border-color:rgba(56,189,248,.45);background:linear-gradient(0deg,rgba(12,74,110,.55),rgba(12,74,110,.14))}
      .tb-side small{font-size:12.500px;color:#d5deec}.tb-prizes{display:grid;gap:6px;justify-items:start}.tb-stack{display:flex;padding-left:12px}.tb-stack i{width:20px;height:28px;margin-left:-8px;border-radius:3px;border:1px solid rgba(255,255,255,.55);background:linear-gradient(135deg,#1d4ed8,#312e81)}
      .tb-bench{display:flex;justify-content:center;gap:8px}.tb-piles{display:flex;gap:14px;justify-content:flex-end}.tb-piles>*{display:grid;justify-items:center;gap:4px;padding:0;border:0;background:none;color:inherit}.tb-piles button{cursor:pointer}.tb-pile{display:block;width:calc(var(--bw)*.55);aspect-ratio:63/88;border-radius:4px;overflow:hidden;border:1px solid rgba(255,255,255,.5);background:linear-gradient(135deg,#1d4ed8,#312e81);box-shadow:2px 2px 0 rgba(255,255,255,.18)}.tb-pile.open{background:rgba(0,0,0,.35);border-style:dashed;box-shadow:none}.tb-pile img{width:100%;height:100%;object-fit:cover}
      .tb-card{position:relative;flex:none;display:block;width:var(--bw);aspect-ratio:63/88;margin:0;padding:0;border:2px solid rgba(255,255,255,.35);border-radius:8px;background:#0f172a;overflow:visible;cursor:pointer;transition:transform .15s,box-shadow .15s}.tb-card>img{width:100%;height:100%;object-fit:cover;border-radius:6px;display:block}.tb-card.front{width:var(--aw);border-radius:12px;border-color:var(--c);box-shadow:0 0 26px color-mix(in srgb,var(--c) 45%,transparent),0 14px 30px rgba(0,0,0,.55)}.tb-card.front>img{border-radius:10px}
      .tb-empty{border:1.500px dashed rgba(255,255,255,.18);background:none;cursor:default;box-shadow:none!important}.tb-back{background:linear-gradient(135deg,#1d4ed8,#312e81);cursor:default}
      .tb-card.can{border-color:#fde047;box-shadow:0 0 0 3px rgba(253,224,71,.4),0 0 24px rgba(253,224,71,.6);animation:tbPulse 1.100s ease-in-out infinite}@keyframes tbPulse{50%{transform:translateY(-4px)}}
      .tb-hp{position:absolute;left:4px;right:4px;top:-7px;height:18px;border-radius:9px;overflow:hidden;background:#0b1020;border:1px solid rgba(255,255,255,.35);display:grid;place-items:center}.tb-hp i{position:absolute;left:0;top:0;bottom:0;opacity:.75;transition:width .4s}.tb-hp b{position:relative;z-index:1;font-size:12px;line-height:1;color:#fff;text-shadow:0 1px 2px #000,0 0 3px #000}.front .tb-hp{top:-11px;height:24px;border-radius:12px}.front .tb-hp b{font-size:15px}
      .tb-ens{position:absolute;left:3px;right:3px;bottom:3px;display:flex;flex-wrap:wrap;gap:2px;align-items:center}.tb-ens b{font-size:11px;background:#0b1020;border-radius:8px;padding:0 4px}.tb-pip{display:grid;place-items:center;width:15px;height:15px;border-radius:50%;background:var(--c);color:#10141f;border:1px solid rgba(0,0,0,.5)}.tb-pip svg{width:10px;height:10px}.front .tb-pip,.tb-pip.big{width:22px;height:22px}.front .tb-pip svg,.tb-pip.big svg{width:14px;height:14px}
      .tb-status{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);padding:2px 9px;border-radius:999px;background:#7c2d92;color:#fff;font-size:12px;font-weight:700}
      .tb-duel{position:relative;display:grid;grid-template-columns:minmax(200px,1fr) auto 40px auto minmax(170px,1fr);align-items:center;justify-items:center;gap:18px;min-height:0;padding-top:10px}.tb-ring{position:absolute;left:50%;top:50%;width:min(46vh,330px);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;border:3px solid rgba(255,255,255,.1);background:linear-gradient(90deg,color-mix(in srgb,var(--me) 16%,transparent) 50%,color-mix(in srgb,var(--foe) 16%,transparent) 50%);pointer-events:none}.tb-duel>*{position:relative}.tb-duel>.tb-ring,.tb-duel>.tb-shout{position:absolute}.tb-vs{font-weight:800;color:#b6c2d6}
      .tb-moves{justify-self:end;display:grid;gap:7px;width:min(290px,100%)}.tb-moves>.btn{margin:0;min-height:52px;font-size:17px}
      .tb-atk{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:1px 10px;margin:0;padding:6px 12px;border:1.500px solid rgba(148,163,184,.35);border-radius:12px;background:rgba(15,23,42,.75);color:#eef2f8;text-align:left;cursor:pointer}.tb-atk b{font-size:15px}.tb-atk strong{font-size:20px}.tb-atk small{grid-column:1/-1;font-size:12.500px;color:#cbd5e1;line-height:1.300}.tb-atk.ready{border-color:var(--me);background:color-mix(in srgb,var(--me) 30%,#0b1020)}.tb-atk.ready:hover{background:color-mix(in srgb,var(--me) 45%,#0b1020)}.tb-atk.kill{box-shadow:0 0 16px color-mix(in srgb,var(--me) 70%,transparent)}.tb-atk:disabled:not(.ready){opacity:.72}.tb-cost{display:flex;gap:3px}.tb-cost i{width:11px;height:11px;border-radius:50%;border:1.500px solid #cbd5e1}.tb-cost i.on{background:#fde047;border-color:#fde047}
      .tb-turnbtns{display:flex;gap:6px}.tb-turnbtns .chip{flex:1;justify-content:center}.tb-turnbtns .chip:disabled{opacity:.5}
      .tb-foeinfo{justify-self:start;display:grid;gap:4px;font-size:14px;min-width:0}.tb-foeinfo span{display:flex;gap:10px;color:#d5deec}.tb-foeinfo small{color:#d5deec;font-size:12.500px}
      .tb-shout{left:50%;top:50%;z-index:6;padding:8px 26px;border-radius:14px;background:rgba(5,8,16,.86);border:2px solid var(--c);font:800 26px 'Space Grotesk',Inter,sans-serif;white-space:nowrap;text-align:center;pointer-events:none;animation:tbShout 1.150s ease forwards}.tb-shout small{display:block;font:700 13px Inter,sans-serif;color:var(--c)}@keyframes tbShout{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}18%,70%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-70%) scale(1)}}
      .tb-card.lunge{animation:tbLunge .5s ease}.tb-card.lunge.foe{animation-name:tbLungeFoe}.tb-card.struck{animation:tbStruck .55s .2s ease}.tb-card.glow{animation:tbGlow .8s ease}@keyframes tbLunge{40%{transform:translateX(46px) rotate(5deg) scale(1.060)}}@keyframes tbLungeFoe{40%{transform:translateX(-46px) rotate(-5deg) scale(1.060)}}@keyframes tbStruck{20%,60%{transform:translateX(-9px);filter:brightness(1.900)}40%,80%{transform:translateX(9px)}}@keyframes tbGlow{40%{box-shadow:0 0 0 5px color-mix(in srgb,var(--c) 70%,transparent),0 0 40px var(--c);transform:scale(1.050)}}
      .tb-dmg{position:absolute;left:50%;top:30%;z-index:7;font:900 40px 'Space Grotesk',Inter,sans-serif;color:#ff6b6b;text-shadow:0 2px 0 #5f0000,0 0 16px #000;pointer-events:none;animation:tbDmg 1.200s ease forwards}@keyframes tbDmg{0%{opacity:0;transform:translate(-50%,16px) scale(.5)}25%{opacity:1;transform:translate(-50%,0) scale(1.200)}75%{opacity:1}100%{opacity:0;transform:translate(-50%,-46px)}}
      .tb-say{flex:1 1 100%;text-align:center;font-size:14px;color:#d5deec;min-height:20px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .tb-info{display:flex;align-items:center;justify-content:center;gap:10px;min-height:42px;font-size:15px;font-weight:600}.tb-info span{min-width:0}.tb-info :is(.btn,.chip){flex:none;width:auto;margin:0;min-height:40px;padding:6px 16px;white-space:nowrap}.tb-info span b{color:#fde047}
      .tb-flip{position:absolute;inset:0;z-index:15;display:grid;place-content:center;justify-items:center;gap:14px;pointer-events:none;animation:tbflipout 2.6s var(--ago) both}.tb-flip>div{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;max-width:min(92vw,560px);perspective:700px}.tb-flip>b{padding:7px 18px;border-radius:20px;background:rgba(8,12,28,.9);border:1px solid rgba(253,224,71,.6);color:#fde047;font-size:20px;animation:tbflipword 2.6s var(--ago) both}
      .tb-coin{position:relative;width:min(92px,17vw);aspect-ratio:1;transform-style:preserve-3d;animation:tbcoin 1.2s calc(var(--ago) + var(--i)*70ms) cubic-bezier(.3,.1,.3,1) both}.tb-coin.h{--end:1800deg}.tb-coin.t{--end:1980deg}.tb-coin i{position:absolute;inset:0;display:grid;place-items:center;border-radius:50%;backface-visibility:hidden;-webkit-backface-visibility:hidden;border:4px solid #b45309;background:radial-gradient(circle at 35% 30%,#fef3c7,#fbbf24 55%,#d97706);color:#78350f;font:800 34px system-ui;box-shadow:0 10px 26px rgba(0,0,0,.5)}.tb-coin svg{width:74%}.tb-coin .b{transform:rotateX(180deg)}
      @keyframes tbcoin{0%{transform:translateY(60px) rotateX(0)}45%{transform:translateY(-120px) rotateX(calc(var(--end)*.55))}100%{transform:none;transform:rotateX(var(--end))}}@keyframes tbflipout{0%,86%{opacity:1}100%{opacity:0;visibility:hidden}}@keyframes tbflipword{0%,46%{opacity:0;transform:scale(.7)}54%,100%{opacity:1;transform:none}}
      @media(prefers-reduced-motion:reduce){.tb-coin{animation-duration:1ms}}
      .tb-cards{display:flex;align-items:center;gap:10px;min-width:0}.tb-cards{justify-content:center}.tb-cards .tb-hand{flex:0 1 auto;min-width:0}.tb-orbs{flex:none;display:flex;flex-flow:column wrap;gap:8px;max-height:128px;padding:8px 2px 2px}
      .tb-orb{position:relative;display:grid;place-items:center;width:52px;height:52px;margin:0;padding:0;border:2px solid rgba(255,255,255,.35);border-radius:50%;background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--c) 70%,#fff),var(--c) 60%,color-mix(in srgb,var(--c) 70%,#000));color:#10141f;cursor:pointer;touch-action:none}.tb-orb svg{width:28px;height:28px}.tb-orb b{position:absolute;right:-5px;bottom:-4px;min-width:21px;padding:0 5px;border-radius:11px;background:#0b1020;color:#fff;border:1px solid rgba(255,255,255,.45);font-size:12.500px;line-height:19px;text-align:center}.tb-orb.ok{border-color:#fde047;box-shadow:0 0 12px rgba(253,224,71,.4)}.tb-orb.on{border-color:#fff;box-shadow:0 0 0 3px #fff}
      .tb-hcard:has(>.tb-en){display:grid;place-items:center;border-color:transparent;background:none;box-shadow:none}.tb-hcard>.tb-en,.tb-pile .tb-en,.tb-big .tb-en{border-radius:50%;height:auto;aspect-ratio:1}.tb-pile .tb-en b{display:none}.tb-big:has(.tb-en){display:grid;place-items:center}
      .tb-hand{display:flex;gap:8px;justify-content:safe center;overflow-x:auto;padding:8px 4px 2px;scrollbar-width:none}.tb-hand::-webkit-scrollbar{display:none}
      .tb-hcard{position:relative;flex:none;display:block;width:var(--hw,90px);aspect-ratio:63/88;margin:0;padding:0;border:2px solid rgba(255,255,255,.28);border-radius:9px;background:#0f172a;overflow:hidden;cursor:pointer;touch-action:pan-x;transition:transform .15s}.tb-hcard img{width:100%;height:100%;object-fit:cover;display:block}.tb-hcard.ok{border-color:#fde047;box-shadow:0 0 12px rgba(253,224,71,.35)}.tb-hcard.on{transform:translateY(-7px);border-color:#fff;box-shadow:0 0 0 2px #fff}.tb-ghost{position:fixed;left:0;top:0;z-index:20;pointer-events:none;box-shadow:0 18px 40px #000}
      .tb-en{display:grid;place-items:center;align-content:center;gap:4px;width:100%;height:100%;background:radial-gradient(circle at 50% 45%,color-mix(in srgb,var(--c) 80%,#fff),color-mix(in srgb,var(--c) 75%,#000));color:#10141f;font-size:12px}.tb-en svg{width:46%;height:auto}.tb-en small{font-weight:600}
      .tb-sheet{position:absolute;inset:0;z-index:30;display:grid;place-items:center;padding:14px;background:rgba(3,6,14,.74)}.tb-sheet>div{width:min(860px,100%);max-height:100%;overflow:auto;padding:18px;border-radius:18px;border:1px solid rgba(148,163,184,.35);background:#111a2e;box-sizing:border-box}.tb-sheet>.small{width:min(440px,100%);text-align:center}.tb-sheet header{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}.tb-sheet :is(h2,h3){margin:0;color:#fff}.tb-sheet .tb-go{justify-content:center;margin-top:12px}.tb-sheet .mut{color:#b6c2d6}
      .tb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:10px}.tb-grid .tb-hcard{width:100%}.tb-loglist{margin:0;padding-left:20px;display:grid;gap:6px;font-size:14.500px}.tb-sheet>.look{display:grid;grid-template-columns:min(260px,38vh) minmax(0,1fr);gap:18px;width:min(700px,100%)}.tb-big{display:block;aspect-ratio:63/88;border-radius:12px;overflow:hidden}.tb-big img{width:100%;height:100%;object-fit:cover}.look ul{padding:0;list-style:none;display:grid;gap:10px}.look small{display:block;color:#cbd5e1}
      .tb-sheet.end h2{font-size:34px}.tb-sheet.end.won h2{color:#fde047}.tb-coins{font-size:24px;font-weight:800;margin:6px 0;color:#fde047}
      @media(max-width:760px){.tb{--aw:min(34vw,19vh,150px);--bw:min(12.200vw,7vh,54px);--hw:min(17.500vw,10vh,72px);gap:4px;padding-inline:8px}
        .tb-side{grid-template-columns:auto minmax(0,1fr) auto;gap:6px;padding:9px 6px 5px}.tb-stack{display:none}.tb-prizes small,.tb-piles small{display:grid;text-align:center;font-size:11.500px;line-height:1.200}.tb-side small b{font-size:15px}.tb-piles{gap:6px}.tb-pile{display:none}.tb-bench{gap:3px}
        .tb-duel{grid-template-columns:1fr auto 24px auto 1fr;grid-template-areas:". me vs foe ." "moves moves moves moves moves";gap:8px;align-content:center}.tb-moves{grid-area:moves;width:100%;justify-self:stretch;gap:5px}.tb-duel>.tb-card:nth-of-type(1){grid-area:me}.tb-vs{grid-area:vs}.tb-vs+.tb-card{grid-area:foe}.tb-foeinfo{display:none}.tb-ring{top:34%;width:52vw}
        .tb-atk{padding:5px 10px;gap:0 8px}.tb-atk small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tb-atk strong{font-size:17px}.tb-turnbtns .chip,.tb-info :is(.btn,.chip){min-height:42px}.tb-info{font-size:14px;line-height:1.300}.tb-say{font-size:13px;white-space:normal;max-height:34px}.tb-shout{font-size:20px;top:34%}.tb-dmg{font-size:30px}
        .front .tb-hp{height:20px;top:-9px}.front .tb-hp b{font-size:13px}.tb-status{font-size:11px;padding:1px 7px}.tb-sheet>.look{grid-template-columns:1fr}.tb-big{width:min(190px,46vw);margin:0 auto}.tb-grid{grid-template-columns:repeat(auto-fill,minmax(78px,1fr))}.tb-decks{grid-template-columns:1fr 1fr}.tb-deck{padding:6px;gap:8px}.tb-deck img{width:38px}.tb-go>*{flex:1 1 100%;justify-content:center}}
      @media(prefers-reduced-motion:reduce){.tb *{animation-duration:.01ms!important;transition:none!important}.tb-shout{display:none}.tb .tb-flip,.tb .tb-flip>b{animation-duration:2.6s!important}}
      .tb:has(.tb-flip) :is(.tb-shout,.tb-dmg,.lunge,.struck){animation-delay:1.3s;animation-fill-mode:both}`;
      document.head.append(st);
    }
    return { html, wire, create, join, face, COLOR, glyph, playing: () => !!(M.B || M.on), inMatch: () => !!M.B && !!M.B.p2, exit: () => { if (M.on) { M.sheet = { kind: 'leave' }; redraw(); } else { store(); stop(); redraw(); } } };
  };
})();
