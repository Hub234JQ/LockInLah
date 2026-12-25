import { test } from 'node:test';
import assert from 'node:assert/strict';
import R from '../frontend/js/tcg-rules.js';
const get = id => R.BY[id];
const seeded = n => () => { n = (n + 0x6d2b79f5) >>> 0; let t = Math.imul(n ^ n >>> 15, n | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const cardsOf = S => S.hand.length + S.deck.length + S.discard.length + S.prizes.length + [S.active, ...S.bench].filter(Boolean).reduce((n, u) => n + 1 + u.under.length + u.en.length, 0);

function play(seed, l1, l2, e1, e2, check) {
  const rnd = seeded(seed), deck = e => R.STARTERS[e].cards.map(get);
  const B = R.create({ deck1: deck(e1), deck2: deck(e2), first: seed % 2 ? 'p1' : 'p2', rnd });
  R.autoSetup(B, 'p1'); R.autoSetup(B, 'p2'); R.start(B, rnd);
  let steps = 0;
  while (!B.winner && steps++ < 4000) {
    const s = B.promote[0] || B.turn, a = R.botMove(B, s, s === 'p1' ? l1 : l2, rnd), err = R.act(B, s, a, rnd);
    assert.equal(err, '', `${JSON.stringify(a)} -> ${err}`);
    if (check) for (const p of ['p1', 'p2']) { assert.equal(cardsOf(B[p]), 60, B.log.at(-1)); assert.ok(B[p].bench.length <= 5); }
  }
  assert.ok(B.winner, 'match ended');
  return B;
}

test('every starter deck follows the deck rules and the suggested mix', () => {
  assert.equal(R.STARTERS.length, 7);
  for (const d of R.STARTERS) {
    const c = R.checkDeck(d.cards, get);
    assert.ok(c.ok, d.name + ' ' + c.problems);
    for (const k of ['mon', 'tr', 'en']) assert.ok(c.n[k] >= R.ADVICE[k][0] && c.n[k] <= R.ADVICE[k][1], `${d.name} ${k} ${c.n[k]}`);
  }
});
test('deck check finds each problem', () => {
  assert.match(R.checkDeck([], get).problems.join(), /Add 60 more.*Basic/);
  assert.match(R.checkDeck(Array(5).fill('live:sv03.5-004'), get).problems.join(), /Only 4 copies of Charmander/);
  assert.ok(!R.checkDeck(Array(60).fill('en-fire'), get).ok);
});
test('Fill for me always makes a legal deck', () => {
  const owned = {}; R.STARTERS.forEach(d => d.cards.forEach(id => { owned[id] = 4; }));
  assert.ok(R.checkDeck(R.fillDeck([], owned, get), get).ok);
  assert.ok(R.checkDeck(R.fillDeck(['live:sv03.5-006'], owned, get), get).ok);
  assert.ok(R.checkDeck(R.fillDeck(['live:sv03.5-025', 'live:sv01-188'], { 'live:sv03.5-025': 1, 'live:sv01-188': 1 }, get), get).ok);
});
test('computer matches end, and no card is lost or copied', () => { for (let i = 0; i < 70; i++) play(i, 'hard', 'normal', i % 7, (i * 3 + 1) % 7, true); });
test('harder levels win more often', () => {
  const rate = (a, b) => { let w = 0; for (let i = 0; i < 200; i++) { const x = play(1000 + i, i % 2 ? a : b, i % 2 ? b : a, i % 7, i % 7); if ((x.winner === 'p1') === (i % 2 === 1)) w++; } return w / 200; };
  const ne = rate('normal', 'easy'), hn = rate('hard', 'normal');
  console.log('normal beats easy', ne, '· hard beats normal', hn);
  assert.ok(ne > .6); assert.ok(hn > .5);
});
test('first turn: no attack, no Supporter; one Energy each turn', () => {
  const rnd = seeded(5), d = R.STARTERS[0].cards.map(get), B = R.create({ deck1: d, deck2: d, rnd });
  R.autoSetup(B, 'p1'); R.autoSetup(B, 'p2'); R.start(B, rnd);
  B.p1.hand = ['en-fire', 'en-fire', 'live:sv01-180'].map(get); B.p1.active.en = ['Fire', 'Fire', 'Fire'];
  assert.match(R.act(B, 'p1', { t: 'attack', n: 1 }, rnd), /first turn/);
  assert.match(R.act(B, 'p1', { t: 'hand', h: 2 }, rnd), /first turn/);
  assert.equal(R.act(B, 'p1', { t: 'hand', h: 0, to: 'a' }, rnd), '');
  assert.match(R.act(B, 'p1', { t: 'hand', h: 0, to: 'a' }, rnd), /already/);
});
test('knocking out an ex takes 2 prizes and the player picks the next Pokémon', () => {
  const rnd = () => .9, d = R.STARTERS[0].cards.map(get), B = R.create({ deck1: d, deck2: d, rnd: seeded(3) });
  R.autoSetup(B, 'p1'); R.autoSetup(B, 'p2'); R.start(B, rnd); B.turnNum = 3;
  B.p1.active.card = get('live:sv03.5-006'); B.p1.active.en = Array(4).fill('Fire');
  const spare = () => ({ card: get('live:sv03.5-004'), under: [], dmg: 0, en: [], status: '', since: 0, guard: 0, trap: 0 });
  B.p2.active.card = get('live:sv03.5-038'); B.p2.bench = [spare()];
  assert.equal(R.act(B, 'p1', { t: 'attack', n: 2 }, rnd), '');
  assert.equal(B.p1.prizes.length, 4); assert.deepEqual(B.promote, ['p2']); assert.equal(B.p1.active.en.length, 1);
  assert.equal(R.act(B, 'p2', { t: 'promote', to: 0 }, rnd), ''); assert.equal(B.turn, 'p2');
});
test('online state survives saving and fits the room limit', () => {
  const B = play(9, 'hard', 'hard', 1, 4); const t = R.pack(B);
  assert.ok(t.length < 20000, String(t.length)); assert.equal(R.pack(R.unpack(t)), t);
});

/* ---------- Attack words ---------- */
const board = (a, b = {}) => {
  const d = R.STARTERS[0].cards.map(get), B = R.create({ deck1: d, deck2: d, first: 'p1', rnd: seeded(3) }), mk = o => ({ card: { id: 'x', name: 'Test', type: 'Dragon', stage: 'Basic', from: '', hp: 200, ret: 1, m1: null, m2: null, ...o.card }, under: [], dmg: 0, en: ['Fire', 'Fire', 'Fire'], status: '', since: 0, guard: 0, trap: 0, lock: 0, taxA: 0, taxR: 0, ...o.u });
  R.autoSetup(B, 'p1'); R.autoSetup(B, 'p2'); R.start(B, seeded(3)); B.turnNum = 3; B.turn = 'p1';
  B.p1.active = mk({ card: { name: 'Hero', type: 'Fire', m1: a }, u: b.u }); B.p2.active = mk({ card: { name: 'Foe', m1: { n: 'Hit', c: 1, d: 20 } }, u: b.foe });
  B.p1.bench = (b.bench || []).map(card => mk({ card })); B.p2.bench = [mk({ card: { name: 'Bench' } }), mk({ card: { name: 'Bench2' } })]; return B;
};
const heads = () => .1, tails = () => .9;
test('printed attack words are turned into effects', () => {
  const eq = (tx, code) => assert.equal(R.readText(tx), code, tx);
  eq('Flip a coin. If heads, your opponent’s Active Pokémon is now Paralyzed.', 'h:st.Paralyzed');
  eq('Flip 2 coins. This attack does 30 damage for each heads.', 'coins2*30');
  eq('Flip a coin. If tails, this attack does nothing.', 't:nothing');
  eq('Your opponent’s Active Pokémon is now Burned and Confused.', 'st.Burned;st.Confused');
  eq('Discard 2 Energy from this Pokémon.', 'discard2');
  eq('This attack does 20 more damage for each Energy attached to your opponent’s Active Pokémon.', 'each.foeEn+20');
  eq('This attack also does 30 damage to 1 of your opponent’s Benched Pokémon.', 'snipe30');
  eq('If a Stadium is in play, this attack also does 30 damage to each of your opponent’s Benched Pokémon.', '');
  eq('Something nobody has seen before.', '');
});
test('conditions: poison and burn stack, asleep and confused replace each other', () => {
  const B = board({ n: 'Mix', c: 1, d: 10, tx: 'Your opponent’s Active Pokémon is now Asleep, Burned, and Poisoned.' });
  assert.equal(R.act(B, 'p1', { t: 'attack', n: 1 }, tails), '');
  assert.equal(B.p2.active.status, 'Asleep + Burned + Poisoned'); assert.equal(B.p2.active.dmg, 10 + 10 + 20);
  assert.match(R.act(B, 'p2', { t: 'attack', n: 1 }, tails), /Asleep/);
  assert.equal(R.retreatUse(B, 'p2').ok, false);
});
test('confused: tails hurts itself, heads attacks', () => {
  const m = { n: 'Hit', c: 1, d: 50 }; let B = board(m, { u: { status: 'Confused' } });
  R.act(B, 'p1', { t: 'attack', n: 1 }, tails); assert.equal(B.p1.active.dmg, 30); assert.equal(B.p2.active.dmg, 0); assert.equal(B.turn, 'p2');
  B = board(m, { u: { status: 'Confused' } }); R.act(B, 'p1', { t: 'attack', n: 1 }, heads); assert.equal(B.p1.active.dmg, 0); assert.equal(B.p2.active.dmg, 50);
});
test('coins, energy, bench and rest effects do what the card says', () => {
  const go = (tx, d, rnd, o) => { const B = board({ n: 'A', c: 1, d, tx }, o); assert.equal(R.act(B, 'p1', { t: 'attack', n: 1 }, rnd), ''); return B; };
  assert.equal(go('Flip a coin. If tails, this attack does nothing.', 90, tails).p2.active.dmg, 0);
  assert.equal(go('Flip 3 coins. This attack does 40 damage for each heads.', 40, heads).p2.active.dmg, 120);
  assert.equal(go('This attack does 20 more damage for each Energy attached to this Pokémon.', 10, tails).p2.active.dmg, 70);
  assert.equal(go('Discard 2 Energy from this Pokémon.', 10, tails).p1.active.en.length, 1);
  assert.deepEqual(go('This attack also does 30 damage to each of your opponent’s Benched Pokémon.', 10, tails).p2.bench.map(u => u.dmg), [30, 30]);
  assert.equal(go('Switch this Pokémon with 1 of your Benched Pokémon.', 10, tails, { bench: [{ name: 'Pal' }] }).p1.active.card.name, 'Pal');
  const B = go('During your next turn, this Pokémon can’t attack.', 10, tails);
  R.act(B, 'p2', { t: 'end' }, tails); assert.match(R.act(B, 'p1', { t: 'attack', n: 1 }, tails), /Can’t attack/);
  R.act(B, 'p1', { t: 'end' }, tails); R.act(B, 'p2', { t: 'end' }, tails); assert.equal(R.act(B, 'p1', { t: 'attack', n: 1 }, tails), '');
});
test('starter cards use their real effects', () => {
  let B = board({ ...get('live:sv03.5-089').m1 }); R.act(B, 'p1', { t: 'attack', n: 1 }, tails);
  B.p2.active.en = ['Fire']; assert.match(R.act(B, 'p2', { t: 'attack', n: 1 }, tails), /1 more Energy/); assert.equal(R.retreatUse(B, 'p2').cost, 2);
  B = board({ ...get('live:sv03.5-003').m1 }); R.act(B, 'p1', { t: 'attack', n: 1 }, tails); assert.match(B.p2.active.status, /Confused.*Poisoned/);
  B = board({ ...get('live:sv03.5-125').m1 }, { bench: [{ name: 'Magmar' }] }); R.act(B, 'p1', { t: 'attack', n: 1 }, tails); assert.equal(B.p2.active.dmg, 50);
});
test('more printed effects: conditions, knock-outs, next-turn effects, moving cards', () => {
  const go = (tx, d, rnd, o, set) => { const B = board({ n: 'A', c: 1, d, tx }, o); set?.(B); assert.equal(R.act(B, 'p1', { t: 'attack', n: 1 }, rnd), '', tx); return B; };
  const hurt = (...a) => go(...a).p2.active.dmg;
  // conditions
  const three = 'If you don’t have exactly 3 cards in your hand, this attack does nothing.';
  assert.equal(R.readText(three), '?!hand3:nothing');
  assert.equal(R.readText('If you don’t have Uxie and Azelf on your Bench, this attack does nothing.'), '?!benched_uxie&azelf:nothing');
  const cards = n => B => { B.p1.hand = [...Array(n)].map(() => get('en-water')); };
  assert.equal(hurt(three, 90, tails, {}, cards(3)), 90); assert.equal(hurt(three, 90, tails, {}, cards(2)), 0);
  const last = 'If any of your Pokémon were Knocked Out by damage from an attack during your opponent’s last turn, this attack does 90 more damage.';
  assert.equal(hurt(last, 10, tails), 10); assert.equal(hurt(last, 10, tails, {}, B => { B.p1.koAt = B.turnNum - 1; }), 100);
  // cards used up
  let B = go('Discard up to 2 Basic Water Energy cards from your hand. This attack does 140 damage for each card you discarded in this way.', 0, tails, {}, cards(1));
  assert.equal(B.p2.active.dmg, 140); assert.equal(B.p1.discard.length, 1); assert.equal(B.p1.hand.length, 0);
  // knock-outs and counters
  const prizes = go('Flip 2 coins. If both of them are heads, your opponent’s Active Pokémon is Knocked Out.', 0, heads);
  assert.equal(prizes.promote.includes('p2') || prizes.p2.bench.length < 2, true);
  assert.equal(hurt('Flip 2 coins. If both of them are heads, your opponent’s Active Pokémon is Knocked Out.', 0, tails), 0);
  // next turn
  B = go('During your opponent’s next turn, if the Defending Pokémon tries to attack, your opponent flips a coin. If tails, that attack doesn’t happen.', 10, tails);
  B.p2.active.card = { ...B.p2.active.card, m1: { n: 'Hit', c: 0, d: 20 } }; R.act(B, 'p2', { t: 'attack', n: 1 }, tails); assert.equal(B.p1.active.dmg, 0); assert.equal(B.turn, 'p1');
  R.act(B, 'p1', { t: 'end' }, tails); R.act(B, 'p2', { t: 'attack', n: 1 }, tails); assert.equal(B.p1.active.dmg, 20);
  B = go('During your opponent’s next turn, if this Pokémon is damaged by an attack (even if this Pokémon is Knocked Out), put 6 damage counters on the Attacking Pokémon.', 10, tails);
  B.p2.active.card = { ...B.p2.active.card, hp: 500, m1: { n: 'Hit', c: 0, d: 20 } }; R.act(B, 'p2', { t: 'attack', n: 1 }, tails); assert.equal(B.p2.active.dmg, 70);
  B = go('During your next turn, attacks used by this Pokémon do 120 more damage to your opponent’s Active Pokémon.', 10, tails); B.p2.active.card = { ...B.p2.active.card, hp: 900 };
  R.act(B, 'p2', { t: 'end' }, tails); R.act(B, 'p1', { t: 'attack', n: 1 }, tails); assert.equal(B.p2.active.dmg, 140);
  // moving
  B = go('Move all Energy from this Pokémon to 1 of your Benched Pokémon.', 10, tails, { bench: [{ name: 'Pal' }] }); assert.equal(B.p1.active.en.length, 0); assert.equal(B.p1.bench[0].en.length, 6);
  B = go('Put this Pokémon and all attached cards into your hand.', 10, tails, { bench: [{ name: 'Pal' }] }, B => { B.p1.hand = []; }); assert.equal(B.p1.hand.length, 4); assert.deepEqual(B.promote, ['p1']);
  assert.equal(R.readText('Discard a Stadium in play.'), 'ok');
});
