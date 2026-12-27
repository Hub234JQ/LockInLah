/* LockInLah - Table games inside Board Games: Colour Clash (colour-matching cards), Poker (Texas Hold'em),
   Island Tycoon (property game with Singapore places) and Mystery Manor (whodunnit). 2 to 4 seats, each a person
   or the computer, on one device. Loaded only when one of these games starts. */
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rnd = n => Math.random() * n | 0;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let C = null, M = null, timer = 0, shown = -1;
  const who = i => esc(C.who(i)), seats = () => [...Array(C.n).keys()];
  const humans = () => seats().filter(i => !C.cpu[i]);
  const btn = (a, v, t, alt, dis) => `<button type="button" class="btn${alt ? ' alt' : ''}" data-tg="${a}" data-v="${esc(v)}"${dis ? ' disabled' : ''}>${t}</button>`;

  /* ---------- Colour Clash ---------- */
  const CCOL = { r: '#ef4444', y: '#eab308', g: '#22c55e', b: '#3b82f6', w: '#334155' }, CNAME = { r: 'Red', y: 'Yellow', g: 'Green', b: 'Blue' };
  const CC = {
    secret: true,
    init() {
      const d = [];
      for (const c of 'rygb') { d.push({ c, v: '0' }); for (const v of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'S', 'R', '+2']) d.push({ c, v }, { c, v }); }
      for (let i = 0; i < 4; i++) d.push({ c: 'w', v: 'W' }, { c: 'w', v: '+4' });
      shuffle(d);
      const hands = seats().map(() => d.splice(0, 7));
      let top; for (;;) { top = d.shift(); if (top.c !== 'w' && /\d/.test(top.v)) break; d.push(top); }
      this.s = { d, hands, pile: [top], color: top.c, dir: 1, t: C.first % C.n, drew: null, pick: -1, won: -1, msg: 'Match the colour or the number of the top card.' };
    },
    turn() { return this.s.won >= 0 ? -1 : this.s.t; }, over() { return this.s.won >= 0; },
    info(i) { const k = this.s.hands[i].length; return k === 1 && this.s.won < 0 ? '1 card left!' : k + ' cards'; },
    nx(k) { const n = C.n; return ((this.s.t + this.s.dir * k) % n + n) % n; },
    take(p, k) { const s = this.s, got = []; for (let i = 0; i < k; i++) { if (!s.d.length) { const top = s.pile.pop(); s.d = shuffle(s.pile); s.pile = [top]; } if (!s.d.length) break; const c = s.d.pop(); s.hands[p].push(c); got.push(c); } return got; },
    ok(c) { const s = this.s, top = s.pile[s.pile.length - 1]; return c.c === 'w' || c.c === s.color || c.v === top.v; },
    label(c) { return c.v === 'S' ? '⊘' : c.v === 'R' ? '⇄' : c.v === 'W' ? '★' : c.v; },
    word(c) { const v = { S: 'Skip', R: 'Reverse', W: 'Wild', '+4': 'Wild +4' }[c.v] || c.v; return c.c === 'w' ? v : CNAME[c.c] + ' ' + v; },
    card(c, attr = '', dim) { return `<button type="button" class="tg-cc${dim ? ' dim' : ''}" style="--cc:${CCOL[c.c]}" ${attr} aria-label="${this.word(c)}"><span>${this.label(c)}</span></button>`; },
    play(p, k, col) {
      const s = this.s, card = s.hands[p].splice(k, 1)[0];
      s.pile.push(card); s.color = card.c === 'w' ? col : card.c; s.drew = null; s.pick = -1;
      s.msg = `${who(p)} played ${this.word(card)}${card.c === 'w' ? ' and picked ' + CNAME[col] : ''}.`;
      if (!s.hands[p].length) { s.won = p; s.msg = `<b>${who(p)}</b> played the last card and wins!`; C.win(p); return; }
      let skip = 0;
      if (card.v === 'S') skip = 1;
      else if (card.v === 'R') { if (C.n === 2) skip = 1; else s.dir *= -1; }
      else if (card.v === '+2' || card.v === '+4') { const q = this.nx(1); this.take(q, card.v === '+2' ? 2 : 4); s.msg += ` ${who(q)} picks up ${card.v.slice(1)} and misses a turn.`; skip = 1; }
      s.t = this.nx(1 + skip);
    },
    best(p) { const n = { r: 0, y: 0, g: 0, b: 0 }; this.s.hands[p].forEach(c => { if (c.c !== 'w') n[c.c]++; }); return Object.keys(n).sort((a, b) => n[b] - n[a])[0]; },
    drawOne(p) {
      const s = this.s, [c] = this.take(p, 1);
      if (c && this.ok(c)) { s.drew = s.hands[p].length - 1; s.msg = `${who(p)} picked up a card.`; return true; }
      s.msg = `${who(p)} picked up a card and passed.`; s.drew = null; s.t = this.nx(1); return false;
    },
    cpu() {
      const s = this.s, p = s.t, h = s.hands[p];
      let opts = h.map((c, k) => this.ok(c) ? k : -1).filter(k => k >= 0);
      if (!opts.length) { if (this.drawOne(p)) opts = [s.drew]; else return; }
      const danger = s.hands[this.nx(1)].length <= 2;
      const score = k => { const c = h[k]; let v = c.c === 'w' ? -5 : 0; if (/^[SR]|\+2/.test(c.v)) v += danger ? 8 : -1; if (c.v === '+4') v += danger ? 6 : -8; if (c.c === s.color) v += 2; return v + Math.random(); };
      const k = opts.sort((a, b) => score(b) - score(a))[0];
      this.play(p, k, this.best(p));
    },
    act(a, v) {
      const s = this.s, p = s.t; if (s.won >= 0 || C.cpu[p]) return;
      if (a === 'cc') { const k = +v, c = s.hands[p][k]; if (!c || !this.ok(c) || (s.drew !== null && k !== s.drew)) return; if (c.c === 'w') { s.pick = k; return; } this.play(p, k); }
      else if (a === 'cccol') { if (s.pick >= 0) this.play(p, s.pick, v); }
      else if (a === 'ccdraw') { if (s.drew === null) this.drawOne(p); }
      else if (a === 'ccpass') { s.drew = null; s.msg = `${who(p)} passed.`; s.t = this.nx(1); }
    },
    view(me) {
      const s = this.s, top = s.pile[s.pile.length - 1], myTurn = me === s.t && s.won < 0;
      const hand = me >= 0 ? s.hands[me].map((c, k) => this.card(c, `data-tg="cc" data-v="${k}"`, myTurn && (!this.ok(c) || (s.drew !== null && k !== s.drew)))).join('') : '';
      const pick = myTurn && s.pick >= 0 ? `<div class="tg-row"><span>Pick a colour:</span>${Object.keys(CNAME).map(c => `<button type="button" class="tg-col" style="background:${CCOL[c]}" data-tg="cccol" data-v="${c}" aria-label="${CNAME[c]}"></button>`).join('')}</div>` : '';
      return `<div class="tg-table"><div class="tg-row tg-pile">
          <button type="button" class="tg-cc back" data-tg="ccdraw" aria-label="Pick up a card"${myTurn && s.drew === null ? '' : ' disabled'}><span>${s.d.length}</span></button>
          ${this.card(top, 'disabled tabindex="-1"')}
          <span class="tg-now" style="--cc:${CCOL[s.color]}">${CNAME[s.color]} · ${s.dir > 0 ? '↻' : '↺'}</span></div>
        <p class="tg-msg">${s.msg}</p>${pick}
        ${myTurn && s.drew !== null ? `<div class="tg-row">${btn('ccpass', '', 'Pass', true)}</div>` : ''}
        ${myTurn && s.pick < 0 ? '<p class="mut tg-hint">Tap a card to play it, or tap the pile to pick one up.</p>' : ''}
        <div class="tg-hand">${hand}</div></div>`;
    }
  };

  /* ---------- Poker (Texas Hold'em) ---------- */
  const RK = '23456789TJQKA', SU = ['♠', '♥', '♦', '♣'], HN = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];
  const pcard = c => c ? `<span class="tg-pc${c.s === 1 || c.s === 2 ? ' red' : ''}">${RK[c.r] === 'T' ? '10' : RK[c.r]}<i>${SU[c.s]}</i></span>` : '<span class="tg-pc back"></span>';
  function ev5(cs) {
    const rs = cs.map(c => c.r).sort((a, b) => b - a), fl = cs.every(c => c.s === cs[0].s), cnt = {};
    rs.forEach(r => cnt[r] = (cnt[r] || 0) + 1);
    const g = Object.entries(cnt).map(([r, c]) => [c, +r]).sort((a, b) => b[0] - a[0] || b[1] - a[1]), u = [...new Set(rs)];
    let st = -1; if (u.length === 5) { if (u[0] - u[4] === 4) st = u[0]; else if (u.join() === '12,3,2,1,0') st = 3; }
    if (st >= 0 && fl) return [8, st]; if (g[0][0] === 4) return [7, g[0][1], g[1][1]]; if (g[0][0] === 3 && g[1][0] === 2) return [6, g[0][1], g[1][1]];
    if (fl) return [5, ...rs]; if (st >= 0) return [4, st]; if (g[0][0] === 3) return [3, ...g.map(x => x[1])];
    if (g[0][0] === 2 && g[1][0] === 2) return [2, ...g.map(x => x[1])]; if (g[0][0] === 2) return [1, ...g.map(x => x[1])]; return [0, ...rs];
  }
  const cmp = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] ?? -1) - (b[i] ?? -1); if (d) return d; } return 0; };
  function best(cs) { if (cs.length <= 5) return ev5(cs); let b = null; const keep = v => { if (!b || cmp(v, b) > 0) b = v; };
    /* 6 cards (turn): leave out 1. 7 cards (river): leave out 2. Always score exactly 5 */
    if (cs.length === 6) { for (let i = 0; i < 6; i++) keep(ev5(cs.filter((_, k) => k !== i))); return b; }
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) keep(ev5(cs.filter((_, k) => k !== i && k !== j))); return b; }
  const fullDeck = () => { const d = []; for (let r = 0; r < 13; r++) for (let s = 0; s < 4; s++) d.push({ r, s }); return d; };
  function equity(hole, board, opp, sims = 160) {
    const used = new Set([...hole, ...board].map(c => c.r * 4 + c.s)), rest = fullDeck().filter(c => !used.has(c.r * 4 + c.s)); let w = 0;
    for (let t = 0; t < sims; t++) {
      shuffle(rest); let k = 0; const b = board.concat(rest.slice(k, k + 5 - board.length)); k += 5 - board.length;
      const me = best(hole.concat(b)); let res = 1;
      for (let o = 0; o < opp; o++) { const v = cmp(me, best([rest[k++], rest[k++]].concat(b))); if (v < 0) { res = 0; break; } if (v === 0) res = Math.min(res, .5); }
      w += res;
    }
    return w / sims;
  }
  const PK = {
    secret: true,
    init() { this.s = { chips: seats().map(() => 1000), dealer: (C.first % C.n) - 1, hands: 0, won: -1 }; this.deal(); },
    alive() { return seats().filter(i => this.s.chips[i] > 0); },
    after(i, list) { for (let k = 1; k <= C.n; k++) { const j = (i + k) % C.n; if (list.includes(j)) return j; } return -1; },
    deal() {
      const s = this.s, al = this.alive();
      if (al.length < 2) { s.won = al[0] ?? 0; s.stage = 5; s.t = -1; s.msg = `<b>${who(s.won)}</b> has all the chips and wins the game!`; C.win(s.won); return; }
      s.dealer = this.after(s.dealer, al); s.hands++;
      const lv = Math.floor((s.hands - 1) / 8), sb = 10 * 2 ** lv; s.bb = sb * 2;
      s.deck = shuffle(fullDeck()); s.board = []; s.hole = seats().map(i => al.includes(i) ? [s.deck.pop(), s.deck.pop()] : []);
      s.bet = seats().map(() => 0); s.tot = seats().map(() => 0); s.fold = seats().map(i => !al.includes(i)); s.raises = seats().map(() => 0);
      s.stage = 0; s.show = false; s.res = '';
      const sbP = al.length === 2 ? s.dealer : this.after(s.dealer, al), bbP = this.after(sbP, al);
      this.put(sbP, sb); this.put(bbP, s.bb); s.cur = s.bb; s.minR = s.bb;
      s.need = new Set(al.filter(i => s.chips[i] > 0)); s.t = this.after(bbP, [...s.need]);
      s.msg = `Hand ${s.hands}. Blinds ${sb} / ${s.bb}.` + (lv && (s.hands - 1) % 8 === 0 ? ' The blinds went up.' : '');
      if ([...s.need].every(i => s.bet[i] >= s.cur) && s.need.size < 2) this.runOut();
    },
    put(p, x) { const s = this.s, a = Math.min(x, s.chips[p]); s.chips[p] -= a; s.bet[p] += a; s.tot[p] += a; return a; },
    live() { return seats().filter(i => !this.s.fold[i]); }, liveN() { return this.live().length; },
    pot() { return this.s.tot.reduce((a, b) => a + b, 0); },
    turn() { return this.s.stage >= 4 || this.s.won >= 0 ? -1 : this.s.t; }, over() { return this.s.won >= 0; },
    info(i) { const s = this.s; if (!s.chips[i] && !s.tot[i] && (s.fold[i] || s.stage >= 4)) return 'Out'; return (s.fold[i] && s.chips[i] + s.tot[i] ? 'Folded · ' : '') + '$' + s.chips[i] + (s.bet[i] && s.stage < 4 ? ' · bet ' + s.bet[i] : '') + (i === s.dealer ? ' · D' : ''); },
    act0(p, kind, to) {
      const s = this.s, call = s.cur - s.bet[p];
      if (kind === 'fold') { s.fold[p] = true; s.msg = `${who(p)} folds.`; }
      else if (kind === 'call') { const a = this.put(p, call); s.msg = a ? `${who(p)} ${s.chips[p] ? 'calls ' + a : 'is all in'}.` : `${who(p)} checks.`; }
      else { to = Math.min(to, s.bet[p] + s.chips[p]); this.put(p, to - s.bet[p]); if (to - s.cur >= s.minR) s.minR = to - s.cur; s.cur = Math.max(s.cur, to); s.raises[p]++; s.need = new Set(this.live().filter(i => s.chips[i] > 0)); s.msg = `${who(p)} ${s.chips[p] ? 'raises to ' + to : 'goes all in (' + to + ')'}.`; }
      s.need.delete(p);
      if (this.liveN() === 1) return this.finish();
      for (const i of [...s.need]) if (!s.chips[i] || s.fold[i]) s.need.delete(i);
      if (!s.need.size) return this.street();
      s.t = this.after(p, [...s.need]);
    },
    street() {
      const s = this.s; s.bet = s.bet.map(() => 0); s.cur = 0; s.minR = s.bb; s.raises = s.raises.map(() => 0);
      if (s.stage === 3) return this.finish();
      s.stage++; s.board.push(...s.deck.splice(0, s.stage === 1 ? 3 : 1));
      const can = this.live().filter(i => s.chips[i] > 0);
      if (can.length < 2) return this.runOut();
      s.need = new Set(can); s.t = this.after(s.dealer, can);
    },
    runOut() { const s = this.s; while (s.board.length < 5) s.board.push(s.deck.pop()); s.stage = 3; this.finish(); },
    finish() {
      const s = this.s, live = this.live(); s.stage = 4; s.t = -1;
      if (live.length === 1) { const w = live[0], p = this.pot(); s.chips[w] += p; s.res = `<b>${who(w)}</b> wins ${p}. Everyone else folded.`; }
      else {
        s.show = true; const val = {}; live.forEach(i => val[i] = best(s.hole[i].concat(s.board)));
        const lv = [...new Set(s.tot.filter(x => x > 0))].sort((a, b) => a - b); let prev = 0; const got = {};
        for (const L of lv) {
          const part = s.tot.reduce((a, t) => a + Math.min(t, L) - Math.min(t, prev), 0); prev = L; if (!part) continue;
          let el = live.filter(i => s.tot[i] >= L); if (!el.length) el = live.filter(i => s.tot[i] === Math.max(...live.map(j => s.tot[j])));
          let top = []; el.forEach(i => { if (!top.length || cmp(val[i], val[top[0]]) > 0) top = [i]; else if (!cmp(val[i], val[top[0]])) top.push(i); });
          top.forEach((i, k) => { const a = Math.floor(part / top.length) + (k < part % top.length ? 1 : 0); s.chips[i] += a; got[i] = (got[i] || 0) + a; });
        }
        s.res = Object.keys(got).map(i => `<b>${who(+i)}</b> wins ${got[i]} with ${HN[val[i][0]].toLowerCase()}`).join('. ') + '.';
        s.hn = val;
      }
      s.tot = s.tot.map(() => 0);
      if (this.alive().length < 2) { s.won = this.alive()[0]; s.res += ` <b>${who(s.won)}</b> wins the game!`; C.win(s.won); }
      else if (!humans().some(i => s.chips[i] > 0)) { clearTimeout(this.auto); this.auto = setTimeout(() => { if (C.visible() && M === PK && s.stage === 4) { this.deal(); tick(); } }, 3500); }
    },
    cpu() {
      const s = this.s, p = s.t, call = s.cur - s.bet[p], pot = this.pot();
      const eq = equity(s.hole[p], s.board, this.liveN() - 1, s.stage ? 160 : 90), odds = call / (pot + call || 1), r = Math.random();
      if (s.raises[p] < 2 && s.chips[p] > call && (eq > .72 || (eq > .55 && r < .35) || r < .04)) return this.act0(p, 'raise', s.cur + Math.max(s.minR, Math.round(pot * (eq > .8 ? .9 : .5) / s.bb) * s.bb));
      if (!call || eq > odds + .03 || (call <= s.bb && eq > .25)) return this.act0(p, 'call');
      this.act0(p, 'fold');
    },
    act(a, v) {
      const s = this.s;
      if (a === 'pknext') { if (s.stage === 4 && s.won < 0) { clearTimeout(this.auto); this.deal(); } return; }
      const p = s.t; if (this.turn() < 0 || C.cpu[p]) return;
      if (a === 'pkfold') this.act0(p, 'fold'); else if (a === 'pkcall') this.act0(p, 'call'); else if (a === 'pkraise') this.act0(p, 'raise', +v);
    },
    view(me) {
      const s = this.s, done = s.stage >= 4, board = [0, 1, 2, 3, 4].map(i => pcard(s.board[i])).join('');
      let ctl = '';
      if (!done && me === s.t) {
        const call = s.cur - s.bet[me], max = s.bet[me] + s.chips[me], minTo = s.cur + s.minR, pot = this.pot(), potTo = s.cur + Math.max(s.minR, Math.round((pot + call) / s.bb) * s.bb);
        ctl = `<div class="tg-row">${btn('pkfold', '', 'Fold', true)}${btn('pkcall', '', call ? (call >= s.chips[me] ? 'Call all in' : 'Call ' + call) : 'Check')}
          ${max > s.cur ? (minTo < max ? btn('pkraise', minTo, 'Raise to ' + minTo, true) : '') + (potTo < max && potTo > minTo ? btn('pkraise', potTo, 'Raise to ' + potTo, true) : '') + btn('pkraise', max, 'All in ' + max, true) : ''}</div>`;
      }
      const reveal = s.show ? `<div class="tg-shows">${this.live().map(i => `<div class="tg-show"><small>${who(i)}${s.hn?.[i] ? ' · ' + HN[s.hn[i][0]] : ''}</small><span>${s.hole[i].map(pcard).join('')}</span></div>`).join('')}</div>` : '';
      const mine = me >= 0 && s.hole[me]?.length && !s.show ? `<div class="tg-row tg-mine"><span class="mut">Your cards</span>${s.hole[me].map(pcard).join('')}${s.board.length >= 3 && !s.fold[me] ? `<small class="mut">${HN[best(s.hole[me].concat(s.board))[0]]}</small>` : ''}</div>` : '';
      return `<div class="tg-table"><div class="tg-felt"><div class="tg-row">${board}</div><p class="tg-pot">Pot ${this.pot() || ''}${done ? '' : ''}</p></div>
        <p class="tg-msg">${done ? s.res : s.msg}</p>${reveal}${mine}${ctl}
        ${done && s.won < 0 ? `<div class="tg-row">${btn('pknext', '', 'Next hand')}</div>` : ''}</div>`;
    }
  };

  /* ---------- Island Tycoon ---------- */
  const GRP = ['#8b5a2b', '#38bdf8', '#ec4899', '#f97316', '#ef4444', '#2563eb'];
  const SP = [
    ['go', 'Start'], ['p', 'Woodlands', 60, 0], ['card', 'Lucky Draw'], ['p', 'Yishun', 60, 0], ['tax', 'Pay bills', 100], ['st', 'North MRT', 200],
    ['jail', 'Time-out'], ['p', 'Tampines', 100, 1], ['p', 'Bedok', 100, 1], ['p', 'Pasir Ris', 120, 1], ['card', 'Lucky Draw'], ['p', 'Clementi', 140, 2],
    ['free', 'Hawker break'], ['p', 'Jurong East', 160, 2], ['p', 'Bishan', 180, 3], ['card', 'Lucky Draw'], ['p', 'Toa Payoh', 200, 3], ['st', 'West MRT', 200],
    ['gojail', 'Go to Time-out'], ['p', 'Marina Bay', 260, 4], ['p', 'Sentosa', 280, 4], ['tax', 'Pay bills', 150], ['p', 'Orchard', 320, 5], ['p', 'Raffles Place', 350, 5]
  ];
  const MULT = [1, 5, 15, 40, 60];
  const TC = ['#ef4444', '#facc15', '#14b8a6', '#a855f7'];
  const LUCK = [
    ['You won a hackathon. Get $150.', (T, p) => T.cash[p] += 150],
    ['Your phone screen cracked. Pay $100.', (T, p) => TY.pay(p, 100, -1)],
    ['Free ride to Start. Get $200.', (T, p) => { T.pos[p] = 0; T.cash[p] += 200; }],
    ['Late for class! Go to Time-out.', (T, p) => TY.jail(p)],
    ['Your study notes sold well. Get $100.', (T, p) => T.cash[p] += 100],
    ['Taxi surge pricing. Pay $50.', (T, p) => TY.pay(p, 50, -1)],
    ['Birthday treat! Every player gives you $30.', (T, p) => seats().forEach(q => { if (q !== p && !T.out[q]) TY.pay(q, 30, p); })],
    ['Aircon servicing. Pay $25 for each house you own.', (T, p) => TY.pay(p, 25 * Object.keys(T.own).filter(k => T.own[k] === p).reduce((a, k) => a + (T.houses[k] || 0), 0), -1)],
    ['Shopping trip. Go to Orchard.', (T, p) => { if (T.pos[p] > 22) T.cash[p] += 200; T.pos[p] = 22; return 'move'; }],
    ['Wrong bus. Go back 3 spaces.', (T, p) => { T.pos[p] = (T.pos[p] + 21) % 24; return 'move'; }]
  ];
  const TY = {
    secret: false,
    init() { this.s = { pos: seats().map(() => 0), cash: seats().map(() => 1500), own: {}, houses: {}, jail: seats().map(() => 0), out: seats().map(() => false), t: C.first % C.n, phase: 'roll', dice: [1, 1], dbl: 0, won: -1, round: 1, log: ['Roll the dice to start.'] }; },
    turn() { return this.s.won >= 0 ? -1 : this.s.t; }, over() { return this.s.won >= 0; },
    info(i) { const s = this.s; return s.out[i] ? 'Out' : '$' + s.cash[i] + ' · ' + Object.values(s.own).filter(o => o === i).length + ' places' + (s.jail[i] ? ' · Time-out' : ''); },
    say(t) { this.s.log.unshift(t); this.s.log.length = Math.min(this.s.log.length, 4); },
    worth(p) { const s = this.s; return s.cash[p] + Object.keys(s.own).filter(k => s.own[k] === p).reduce((a, k) => a + SP[k][2] + (s.houses[k] || 0) * SP[k][2] / 2, 0); },
    set(k) { const g = SP[k][3], o = this.s.own[k]; return o !== undefined && SP.every((sp, j) => sp[0] !== 'p' || sp[3] !== g || this.s.own[j] === o); },
    rent(k) {
      const s = this.s, o = s.own[k];
      if (SP[k][0] === 'st') return 25 * 2 ** (Object.keys(s.own).filter(j => SP[j][0] === 'st' && s.own[j] === o).length - 1);
      const base = SP[k][2] / 10, h = s.houses[k] || 0; return Math.round(h ? base * MULT[h] : this.set(k) ? base * 2 : base);
    },
    jail(p) { const s = this.s; s.pos[p] = 6; s.jail[p] = 1; s.dbl = 0; this.say(`${who(p)} goes to Time-out.`); },
    pay(p, a, to) {
      const s = this.s; if (!a || s.out[p]) return;
      s.cash[p] -= a; if (to >= 0) s.cash[to] += a;
      for (const k of Object.keys(s.houses)) { while (s.cash[p] < 0 && s.own[k] === p && s.houses[k] > 0) { s.houses[k]--; s.cash[p] += SP[k][2] / 4; } }
      if (s.cash[p] < 0) {
        if (to >= 0) s.cash[to] += s.cash[p];
        s.out[p] = true; s.cash[p] = 0; this.say(`${who(p)} ran out of money and is out.`);
        for (const k of Object.keys(s.own)) if (s.own[k] === p) { if (to >= 0) s.own[k] = to; else delete s.own[k]; delete s.houses[k]; }
        const al = seats().filter(i => !s.out[i]); if (al.length === 1) this.end(al[0]);
      }
    },
    end(w) { const s = this.s; s.won = w; s.phase = 'over'; this.say(`<b>${who(w)}</b> wins the game!`); C.win(w); },
    finishNow() { const al = seats().filter(i => !this.s.out[i]); this.say('Game ended. The richest player wins.'); this.end(al.sort((a, b) => this.worth(b) - this.worth(a))[0]); },
    roll() {
      const s = this.s, p = s.t, d = s.dice = [1 + rnd(6), 1 + rnd(6)], dbl = d[0] === d[1];
      if (s.jail[p]) {
        if (dbl) { s.jail[p] = 0; this.say(`${who(p)} rolled a double and leaves Time-out.`); }
        else if (s.jail[p] >= 3) { s.jail[p] = 0; this.pay(p, 50, -1); this.say(`${who(p)} pays $50 to leave Time-out.`); }
        else { s.jail[p]++; this.say(`${who(p)} rolled ${d[0]} and ${d[1]}: still in Time-out.`); s.phase = 'end'; return; }
        return this.move(p, d[0] + d[1], false);
      }
      if (dbl && ++s.dbl === 3) { this.jail(p); s.phase = 'end'; return; }
      if (!dbl) s.dbl = 0;
      this.move(p, d[0] + d[1], dbl);
    },
    move(p, n, again) {
      const s = this.s, from = s.pos[p]; s.pos[p] = (from + n) % 24;
      if (s.pos[p] < from) { s.cash[p] += 200; this.say(`${who(p)} passes Start and gets $200.`); }
      this.land(p, again);
    },
    land(p, again) {
      const s = this.s, k = s.pos[p], sp = SP[k]; s.phase = again ? 'roll' : 'end';
      if (sp[0] === 'p' || sp[0] === 'st') {
        const o = s.own[k];
        if (o === undefined) { if (s.cash[p] >= sp[2]) { s.phase = 'buy'; s.again = again; this.say(`${who(p)} lands on ${sp[1]} ($${sp[2]}).`); } else this.say(`${who(p)} lands on ${sp[1]} but cannot buy it.`); }
        else if (o !== p) { const r = this.rent(k); this.say(`${who(p)} pays $${r} rent to ${who(o)} for ${sp[1]}.`); this.pay(p, r, o); }
        else this.say(`${who(p)} visits their own ${sp[1]}.`);
      } else if (sp[0] === 'tax') { this.say(`${who(p)} pays $${sp[2]} in bills.`); this.pay(p, sp[2], -1); }
      else if (sp[0] === 'gojail') { this.jail(p); s.phase = 'end'; }
      else if (sp[0] === 'card') { const [t, f] = LUCK[rnd(LUCK.length)]; this.say(`Lucky Draw: ${t}`); if (f(s, p) === 'move') return this.land(p, again); if (s.jail[p]) s.phase = 'end'; }
      else this.say(`${who(p)} lands on ${sp[1]}.`);
      if (s.out[p] && s.won < 0) this.next();
    },
    buy(yes) {
      const s = this.s, p = s.t, k = s.pos[p];
      if (yes) { s.cash[p] -= SP[k][2]; s.own[k] = p; this.say(`${who(p)} buys ${SP[k][1]}.`); }
      s.phase = s.again ? 'roll' : 'end';
    },
    canBuild(p) { const s = this.s; return SP.map((sp, k) => k).filter(k => SP[k][0] === 'p' && s.own[k] === p && this.set(k) && (s.houses[k] || 0) < 4 && s.cash[p] >= SP[k][2] / 2); },
    build(k) { const s = this.s, p = s.t; if (!this.canBuild(p).includes(k)) return; s.cash[p] -= SP[k][2] / 2; s.houses[k] = (s.houses[k] || 0) + 1; this.say(`${who(p)} builds a house on ${SP[k][1]}.`); },
    next() { const s = this.s; if (s.won >= 0) return; s.dbl = 0; const was = s.t; do s.t = (s.t + 1) % C.n; while (s.out[s.t]); if (s.t <= was && ++s.round > 40) { this.finishNow(); s.log[1] = 'Round 40 is over. The richest player wins.'; return; } s.phase = s.jail[s.t] ? 'jail' : 'roll'; },
    cpu() {
      const s = this.s, p = s.t;
      if (s.phase === 'jail') { if (s.cash[p] > 300) { this.pay(p, 50, -1); s.jail[p] = 0; this.say(`${who(p)} pays $50 to leave Time-out.`); s.phase = 'roll'; } else this.roll(); }
      else if (s.phase === 'roll') this.roll();
      else if (s.phase === 'buy') { const k = s.pos[p], pr = SP[k][2], g = SP[k][3]; const helps = SP[k][0] === 'p' && SP.some((sp, j) => sp[3] === g && j !== k && s.own[j] === p); this.buy(s.cash[p] - pr >= 150 || (helps && s.cash[p] - pr >= 40)); }
      else if (s.phase === 'end') { for (let i = 0; i < 3; i++) { const b = this.canBuild(p).filter(k => s.cash[p] - SP[k][2] / 2 > 250).sort((a, c) => (s.houses[a] || 0) - (s.houses[c] || 0))[0]; if (b === undefined) break; this.build(b); } this.next(); }
    },
    act(a, v) {
      const s = this.s, p = s.t;
      if (a === 'tyend') return this.finishNow();
      if (s.won >= 0 || C.cpu[p]) return;
      if (a === 'tyroll' && (s.phase === 'roll' || s.phase === 'jail')) this.roll();
      else if (a === 'typay' && s.phase === 'jail' && s.cash[p] >= 50) { s.cash[p] -= 50; s.jail[p] = 0; this.say(`${who(p)} pays $50 to leave Time-out.`); s.phase = 'roll'; }
      else if (a === 'tybuy' && s.phase === 'buy') this.buy(v === '1');
      else if (a === 'tybuild' && s.phase === 'end') this.build(+v);
      else if (a === 'tydone' && s.phase === 'end') this.next();
    },
    cell(k) {
      const s = this.s, sp = SP[k], o = s.own[k], h = s.houses[k] || 0;
      const r = k <= 6 ? 7 : k <= 12 ? 7 - (k - 6) : k <= 18 ? 1 : 1 + (k - 18), c = k <= 6 ? 7 - k : k <= 12 ? 1 : k <= 18 ? 1 + (k - 12) : 7;
      const toks = seats().filter(i => !s.out[i] && s.pos[i] === k).map(i => `<i style="background:${TC[i]}" title="${who(i)}"></i>`).join('');
      const icon = { go: '→', card: '?', tax: '$', st: 'Ⓜ', jail: '⏸', free: '☕', gojail: '⏸' }[sp[0]] || '';
      return `<div class="ty-c${o !== undefined ? ' own' : ''}" style="grid-area:${r}/${c};${o !== undefined ? '--oc:' + TC[o] : ''}">${sp[0] === 'p' ? `<b class="ty-g" style="background:${GRP[sp[3]]}">${'▪'.repeat(h)}</b>` : `<b class="ty-ic">${icon}</b>`}
        <span>${sp[1]}</span>${sp[2] && sp[0] !== 'tax' ? `<small>$${sp[2]}</small>` : ''}<em>${toks}</em></div>`;
    },
    view() {
      const s = this.s, p = s.t, mine = s.won < 0 && !C.cpu[p], die = n => `<span class="ty-die">${'⚀⚁⚂⚃⚄⚅'[n - 1]}</span>`;
      let ctl = '';
      if (mine) {
        if (s.phase === 'jail') ctl = btn('tyroll', '', 'Roll for a double') + btn('typay', '', 'Pay $50', true, s.cash[p] < 50);
        else if (s.phase === 'roll') ctl = btn('tyroll', '', 'Roll dice');
        else if (s.phase === 'buy') { const k = s.pos[p]; ctl = btn('tybuy', 1, `Buy ${SP[k][1]} $${SP[k][2]}`) + btn('tybuy', 0, 'Skip', true); }
        else if (s.phase === 'end') ctl = this.canBuild(p).map(k => btn('tybuild', k, `House on ${SP[k][1]} $${SP[k][2] / 2}`, true)).join('') + btn('tydone', '', 'End turn');
      }
      const cen = `<div class="ty-mid"><small class="mut">Round ${Math.min(s.round, 40)} of 40</small><div class="tg-row">${die(s.dice[0])}${die(s.dice[1])}</div>
        <p class="tg-msg">${s.won >= 0 ? '' : `<b style="color:${TC[p]}">${who(p)}</b>${C.cpu[p] ? ' is playing…' : '’s turn · $' + s.cash[p]}`}</p>
        <div class="ty-log">${s.log.map(l => `<p>${l}</p>`).join('')}</div>
        <div class="tg-row">${ctl}</div>${s.won < 0 ? `<button type="button" class="ty-fin" data-tg="tyend">End game now (richest wins)</button>` : ''}</div>`;
      return `<div class="ty-board">${SP.map((_, k) => this.cell(k)).join('')}${cen}</div>`;
    }
  };

  /* ---------- Mystery Manor ---------- */
  const MS = ['Coach Rahman', 'Auntie Mei', 'Chef Arjun', 'DJ Kai', 'Nurse Priya', 'Uncle Tan'];
  const MW = ['Wok', 'Golf club', 'Teapot', 'Umbrella', 'Poison bottle', 'Durian'];
  const MR = ['Kitchen', 'Garden', 'Pool', 'Karaoke room', 'Library', 'Rooftop'];
  const MC = [...MS, ...MW, ...MR], CAT = ['Who', 'With what', 'Where'], cat = c => c / 6 | 0;
  const MY = {
    secret: true,
    init() {
      const sol = [rnd(6), 6 + rnd(6), 12 + rnd(6)], rest = shuffle(MC.map((_, i) => i).filter(i => !sol.includes(i))), hands = seats().map(() => []);
      rest.forEach((c, k) => hands[(C.first + k) % C.n].push(c));
      const kn = seats().map(p => { const m = new Map(); hands[p].forEach(c => m.set(c, p)); return m; });
      this.s = { sol, hands, kn, lacks: seats().map(() => new Set()), ors: seats().map(() => []), marks: seats().map(() => ({})), t: C.first % C.n, phase: 'ask', pick: [-1, -1, -1], out: seats().map(() => false), won: -1, log: ['Someone in the manor did it. Ask questions to find out who, with what and where.'], priv: seats().map(() => '') };
    },
    turn() { return this.s.won >= 0 ? -1 : this.s.t; }, over() { return this.s.won >= 0; },
    info(i) { return this.s.hands[i].length + ' cards' + (this.s.out[i] ? ' · out' : ''); },
    say(t) { this.s.log.unshift(t); this.s.log.length = Math.min(this.s.log.length, 4); },
    ask(p, a) {
      const s = this.s; s.priv[p] = '';
      this.say(`${who(p)} asks: was it ${MC[a[0]]} with the ${MC[a[1]].toLowerCase()} in the ${MC[a[2]].toLowerCase()}?`);
      for (let k = 1; k < C.n; k++) {
        const q = (p + k) % C.n, has = s.hands[q].filter(c => a.includes(c));
        if (!has.length) { a.forEach(c => s.lacks[q].add(c)); continue; }
        const c = has[rnd(has.length)];
        s.kn[p].set(c, q); seats().forEach(o => { if (o !== p && o !== q) s.ors[o].push([q, a.slice()]); });
        s.priv[p] = `${who(q)} showed you: <b>${MC[c]}</b>`; s.priv[q] = `You showed ${who(p)}: <b>${MC[c]}</b>`;
        this.say(`${who(q)} showed ${who(p)} a card.`); return;
      }
      s.priv[p] = 'Nobody could show you any of those cards.'; this.say('Nobody could show a card.');
    },
    think(o) { // computer deduction: work out which cards are held and which are the answer
      const s = this.s, kn = s.kn[o];
      for (let loop = 0; loop < 4; loop++) for (const [q, a] of s.ors[o]) {
        if (a.some(c => kn.get(c) === q)) continue;
        const may = a.filter(c => !s.lacks[q].has(c) && !(kn.has(c) && kn.get(c) !== q));
        if (may.length === 1) kn.set(may[0], q);
      }
      return [0, 1, 2].map(g => { const sure = MC.map((_, c) => c).filter(c => cat(c) === g && seats().every(q => s.lacks[q].has(c)) && !kn.has(c)); if (sure.length) return sure; return MC.map((_, c) => c).filter(c => cat(c) === g && !kn.has(c)); });
    },
    accuse(p, a) {
      const s = this.s, ok = a.every((c, i) => c === s.sol[i]);
      this.say(`${who(p)} accuses ${MC[a[0]]} with the ${MC[a[1]].toLowerCase()} in the ${MC[a[2]].toLowerCase()}.`);
      if (ok) { s.won = p; s.phase = 'over'; this.say(`<b>${who(p)}</b> solved it and wins!`); C.win(p); return; }
      s.out[p] = true; this.say(`${who(p)} was wrong and is out (but still shows cards).`);
      s.priv[p] = `Wrong. It was ${MC[s.sol[0]]}, ${MC[s.sol[1]]}, ${MC[s.sol[2]]}.`;
      const left = seats().filter(i => !s.out[i]); if (left.length === 1) { s.won = left[0]; s.phase = 'over'; this.say(`<b>${who(left[0])}</b> is the last detective and wins!`); C.win(left[0]); return; }
      this.next();
    },
    next() { const s = this.s; do s.t = (s.t + 1) % C.n; while (s.out[s.t]); s.phase = 'ask'; s.pick = [-1, -1, -1]; },
    cpu() {
      const s = this.s, p = s.t; let c = this.think(p);
      if (c.every(x => x.length === 1)) return this.accuse(p, c.map(x => x[0]));
      const a = c.map((x, g) => x.length ? x[rnd(x.length)] : g * 6 + rnd(6));
      this.ask(p, a); c = this.think(p);
      if (c.every(x => x.length === 1)) return this.accuse(p, c.map(x => x[0]));
      this.next();
    },
    act(a, v) {
      const s = this.s, p = s.t; if (s.won >= 0 || C.cpu[p]) return;
      if (a === 'mypick') { const c = +v; s.pick[cat(c)] = c; }
      else if (a === 'myask' && s.phase === 'ask' && s.pick.every(c => c >= 0)) { this.ask(p, s.pick.slice()); s.phase = 'after'; }
      else if (a === 'myacc') { s.phase = 'accuse'; s.pick = [-1, -1, -1]; s.priv[p] = ''; }
      else if (a === 'mygo' && s.phase === 'accuse' && s.pick.every(c => c >= 0)) this.accuse(p, s.pick.slice());
      else if (a === 'myback') { s.phase = 'after'; }
      else if (a === 'mydone') this.next();
      else if (a === 'mymark') { const m = s.marks[p]; m[v] = !m[v]; }
    },
    view(me) {
      const s = this.s, p = s.t, myTurn = me === p && s.won < 0, pick = s.phase === 'ask' || s.phase === 'accuse';
      const grid = myTurn && pick ? [MS, MW, MR].map((L, g) => `<div class="my-cat"><small>${CAT[g]}</small><div class="tg-row">${L.map((n, i) => { const c = g * 6 + i; return `<button type="button" class="chip${s.pick[g] === c ? ' on' : ''}" data-tg="mypick" data-v="${c}" aria-pressed="${s.pick[g] === c}">${n}</button>`; }).join('')}</div></div>`).join('') : '';
      let ctl = '';
      if (myTurn) {
        if (s.phase === 'ask') ctl = btn('myask', '', 'Ask', false, s.pick.some(c => c < 0)) + btn('myacc', '', 'I know! Accuse', true);
        else if (s.phase === 'after') ctl = btn('mydone', '', 'End turn') + btn('myacc', '', 'Accuse', true);
        else if (s.phase === 'accuse') ctl = btn('mygo', '', 'Make accusation', false, s.pick.some(c => c < 0)) + btn('myback', '', 'Cancel', true);
      }
      const note = me >= 0 ? `<details class="my-note" open><summary>Your notebook</summary><div class="my-ng">${[0, 1, 2].map(g => `<div><small>${CAT[g]}</small>${MC.map((n, c) => c).filter(c => cat(c) === g).map(c => {
        const h = s.kn[me].get(c), t = h === me ? 'yours' : h !== undefined ? 'seen · ' + who(h) : s.marks[me][c] ? 'crossed' : '';
        return `<button type="button" class="my-n${t ? ' x' : ''}" data-tg="mymark" data-v="${c}"${h !== undefined ? ' disabled' : ''}><span>${MC[c]}</span><small>${t}</small></button>`; }).join('')}</div>`).join('')}</div></details>` : '';
      const sol = s.won >= 0 ? `<p class="tg-msg">It was <b>${MC[s.sol[0]]}</b> with the <b>${MC[s.sol[1]].toLowerCase()}</b> in the <b>${MC[s.sol[2]].toLowerCase()}</b>.</p>` : '';
      return `<div class="tg-table my">${sol}${me >= 0 && s.priv[me] ? `<p class="my-priv">${s.priv[me]}</p>` : ''}
        ${myTurn && s.phase === 'accuse' ? '<p class="tg-msg"><b>Accuse:</b> if you are wrong you are out.</p>' : myTurn && s.phase === 'ask' ? '<p class="mut tg-hint">Pick a person, a thing and a place, then Ask.</p>' : ''}
        ${grid}<div class="tg-row">${ctl}</div>
        <div class="ty-log">${s.log.map(l => `<p>${l}</p>`).join('')}</div>${note}</div>`;
    }
  };

  const MODS = { cc: CC, poker: PK, tycoon: TY, mystery: MY };
  function viewer() {
    const h = humans(); if (!h.length) return -1; if (h.length === 1 || !M.secret) return M.secret ? h[0] : -1;
    const t = M.turn(); return t >= 0 && !C.cpu[t] ? t : -2;
  }
  function tick() {
    clearTimeout(timer); C.redraw();
    const t = M.turn();
    if (t >= 0 && C.cpu[t]) timer = setTimeout(() => { if (C.visible() && M.turn() === t) { M.cpu(); tick(); } }, M === TY ? 650 : 800);
  }
  window.tableGames = {
    start(game, ctx) { clearTimeout(timer); clearTimeout(PK.auto); C = ctx; M = MODS[game]; shown = -1; M.init(); tick(); },
    stop() { clearTimeout(timer); clearTimeout(PK.auto); },
    resume() { if (M) tick(); },
    on() { return !!M; }, over() { return !M || M.over(); }, turn() { return M ? M.turn() : -1; }, info(i) { return M ? M.info(i) : ''; },
    viewer() { const v = viewer(); return v >= 0 ? v : -1; },
    html() {
      const v = viewer(), t = M.turn();
      if (M.secret && v >= 0 && humans().length > 1 && shown !== v && !M.over()) return `<div class="tg-curtain"><p>Pass the device to</p><h3>${who(v)}</h3><p class="mut">Others, please look away.</p>${btn('ready', '', 'I am ' + who(v) + ', show my cards')}</div>`;
      return M.view(v === -2 ? -1 : v) + (M.over() ? '<div class="bg-row bg-end"><button type="button" class="btn" data-bg="new">Play again</button><button type="button" class="btn alt" data-bg="setup">Change players</button></div>' : '');
    },
    CSS: `.tg-table{display:flex;flex-direction:column;align-items:center;gap:10px;width:100%;max-width:620px}
  .tg-row{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap}
  .tg-msg{margin:0;text-align:center;min-height:22px}.tg-hint{margin:0;font-size:.85em;text-align:center}
  .tg-hand{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:6px 0}
  .tg-cc{width:54px;height:80px;border-radius:10px;border:3px solid #fff;background:var(--cc);color:#fff;font-weight:900;font-size:22px;display:grid;place-items:center;box-shadow:0 2px 6px rgba(0,0,0,.3);cursor:pointer;padding:0;transition:transform .15s}
  .tg-cc span{width:70%;height:62%;border-radius:50%;background:rgba(255,255,255,.92);color:var(--cc);display:grid;place-items:center;transform:rotate(-12deg);font-size:.85em}
  .tg-cc[style*="#334155"] span{background:conic-gradient(#ef4444 0 25%,#eab308 0 50%,#22c55e 0 75%,#3b82f6 0);color:#fff;text-shadow:0 1px 2px #000}
  .tg-cc:not(:disabled):not(.dim):hover{transform:translateY(-6px)}.tg-cc.dim{opacity:.45;cursor:default}
  .tg-cc.back{background:#1e293b}.tg-cc.back span{background:#ef4444;color:#fff}.tg-cc:disabled{cursor:default}
  .tg-pile .tg-cc{width:66px;height:98px;font-size:26px}
  .tg-now{padding:6px 12px;border-radius:999px;background:var(--cc);color:#fff;font-weight:700}
  .tg-col{width:44px;height:44px;border-radius:50%;border:3px solid #fff;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.3)}
  .tg-felt{background:radial-gradient(circle,#15803d,#14532d);border-radius:120px;padding:18px 26px 10px;width:100%;box-sizing:border-box;box-shadow:inset 0 0 0 6px #713f12}
  .tg-pot{margin:6px 0 0;text-align:center;color:#fff;font-weight:700}
  .tg-pc{width:42px;height:60px;border-radius:7px;background:#fff;color:#111;display:inline-flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800;font-size:17px;line-height:1;box-shadow:0 1px 3px rgba(0,0,0,.35)}
  .tg-pc i{font-style:normal;font-size:18px}.tg-pc.red{color:#dc2626}.tg-pc.back{background:repeating-linear-gradient(45deg,#1e3a8a 0 4px,#2563eb 4px 8px);opacity:.35}
  .tg-mine{padding:8px 12px;border-radius:14px;background:var(--card);border:1px solid var(--line)}
  .tg-shows{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}.tg-show{display:flex;flex-direction:column;align-items:center;gap:4px}.tg-show span{display:flex;gap:4px}
  .tg-curtain{text-align:center;padding:40px 16px;display:flex;flex-direction:column;align-items:center;gap:8px}.tg-curtain h3{margin:0;font-size:1.6em}
  .ty-board{display:grid;grid-template-columns:repeat(7,1fr);grid-template-rows:repeat(7,auto);gap:3px;width:min(96vw,640px);font-size:11px}
  .ty-c{position:relative;aspect-ratio:1;background:var(--card);border:1px solid var(--line);border-radius:6px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;text-align:center;overflow:hidden;line-height:1.05;padding-bottom:2px}
  .ty-c.own{box-shadow:inset 0 0 0 3px var(--oc)}
  .ty-g{width:100%;height:16%;min-height:8px;color:#fff;font-size:9px;line-height:1;letter-spacing:-1px}.ty-ic{font-size:15px;margin-top:2px}
  .ty-c span{padding:1px 2px;font-weight:600}.ty-c small{color:var(--mut);font-size:.9em}
  .ty-c em{position:absolute;bottom:2px;left:0;right:0;display:flex;justify-content:center;gap:2px}.ty-c em i{width:11px;height:11px;border-radius:50%;border:2px solid #fff;box-shadow:0 1px 2px rgba(0,0,0,.4)}
  .ty-mid{grid-area:2/2/7/7;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:6px;font-size:13px;min-width:0}
  .ty-die{font-size:38px;line-height:1}.ty-log{width:100%;max-width:420px;text-align:center}.ty-log p{margin:2px 0;font-size:.92em}.ty-log p:not(:first-child){opacity:.6}
  .ty-mid .btn{padding:6px 10px;font-size:13px}.ty-fin{background:none;border:0;color:var(--mut);text-decoration:underline;cursor:pointer;font-size:12px}
  .my-cat{width:100%;display:flex;flex-direction:column;gap:4px;align-items:center}.my-cat small{color:var(--mut)}
  .my-priv{margin:0;padding:8px 14px;border-radius:12px;background:color-mix(in srgb,#a855f7 18%,var(--card));border:1px solid #a855f7}
  .my-note{width:100%;border:1px solid var(--line);border-radius:12px;padding:6px 10px;background:var(--card)}.my-note summary{cursor:pointer;font-weight:700}
  .my-ng{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:6px}.my-ng>div{display:flex;flex-direction:column;gap:3px}.my-ng>div>small{color:var(--mut);font-weight:700}
  .my-n{display:flex;flex-direction:column;align-items:flex-start;text-align:left;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink);padding:4px 6px;cursor:pointer;font-size:12px}
  .my-n small{color:var(--mut);font-size:10px;min-height:10px}.my-n.x span{text-decoration:line-through;opacity:.6}.my-n:disabled{cursor:default}
  @media(max-width:600px){.tg-cc{width:44px;height:66px;font-size:18px}.tg-pc{width:36px;height:52px;font-size:15px}.tg-felt{padding:14px 12px 8px}.ty-board{font-size:8.5px;gap:2px}.ty-c span{padding:0}.ty-ic{font-size:12px}.ty-die{font-size:30px}.ty-mid{font-size:11.5px}.ty-c em i{width:9px;height:9px}.my-ng{gap:4px}.my-n{font-size:10.5px;padding:3px 4px}.my-n small{font-size:9px}}`
  };
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-tg]'); if (!b || window.VIEW !== 'board-games' || !M) return;
    if (b.dataset.tg === 'ready') { shown = viewer(); return C.redraw(); }
    M.act(b.dataset.tg, b.dataset.v); tick();
  });
})();
