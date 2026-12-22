import { test } from 'node:test';
import assert from 'node:assert/strict';
import R from '../js/tcg-rules.js';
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
