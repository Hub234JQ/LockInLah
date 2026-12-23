/* LockInLah — Pocket TCG rules: 60-card decks, starter decks, turn rules and the computer player.
   No page code in here, so it can be tested on its own (tests/tcg-rules.test.js). */
(function (root) {
  'use strict';
  const ELEMENTS = ['Fire', 'Water', 'Grass', 'Electric', 'Psychic', 'Fighting', 'Dark'];
  const WEAK = { Fire: 'Water', Water: 'Electric', Grass: 'Fire', Electric: 'Fighting', Psychic: 'Dark', Fighting: 'Psychic', Dark: 'Fighting', Dragon: 'Dragon' };
  const DECK_SIZE = 60, BENCH = 5, HAND = 7, COPIES = 4;
  // What a good deck holds. Only the size, the 4-copy limit and one Basic are real rules; the rest is advice.
  const ADVICE = { mon: [15, 18], tr: [30, 33], en: [10, 15] };

  /* ---------- Cards ---------- */
  const energyCards = ELEMENTS.map(el => ({ id: 'en-' + el.toLowerCase(), name: el + ' Energy', type: 'Energy', el, stage: 'Basic Energy', rar: 'Common', setCode: 'Energy', num: '', tx: 'Attach one each turn. Attacks need Energy.' }));
  const pic = (set, no) => ({ imgHi: `https://assets.tcgdex.net/en/sv/${set}/${no}/high.webp`, imgLo: `https://assets.tcgdex.net/en/sv/${set}/${no}/low.webp` });
  // number, name, type, evolves from, HP, retreat, attack 1, attack 2 — attack: [name, energy, damage, effect, words]
  const MON = [
    [1, 'Bulbasaur', 'Grass', '', 70, 2, ['Leech Seed', 2, 20, 'heal20', 'Heal 20 from this Pokémon.']],
    [2, 'Ivysaur', 'Grass', 'Bulbasaur', 100, 3, ['Leech Seed', 2, 30, 'heal20', 'Heal 20 from this Pokémon.'], ['Vine Whip', 3, 80]],
    [3, 'Venusaur ex', 'Grass', 'Ivysaur', 340, 4, ['Dangerous Toxwhip', 3, 150, 'st.Confused;st.Poisoned', 'The other Pokémon is Confused and Poisoned.']],
    [43, 'Oddish', 'Grass', '', 60, 1, ['Razor Leaf', 2, 20]],
    [44, 'Gloom', 'Grass', 'Oddish', 70, 1, ['Drool', 2, 30]],
    [4, 'Charmander', 'Fire', '', 70, 1, ['Steady Firebreathing', 2, 30]],
    [5, 'Charmeleon', 'Fire', 'Charmander', 100, 2, ['Combustion', 1, 20], ['Fire Blast', 3, 90, 'discard1', 'Discard 1 Energy from this Pokémon.']],
    [6, 'Charizard ex', 'Fire', 'Charmeleon', 330, 2, ['Brave Wing', 1, 60, 'hurt100', '+100 if this Pokémon is damaged.'], ['Explosive Vortex', 4, 330, 'discard3', 'Discard 3 Energy from this Pokémon.']],
    [37, 'Vulpix', 'Fire', '', 70, 1, ['Super Singe', 2, 20, 'burn', 'Coin heads: the other Pokémon is Burned.']],
    [38, 'Ninetales ex', 'Fire', 'Vulpix', 260, 2, ['Heat Wave', 1, 30, 'burnSure', 'The other Pokémon is Burned.'], ['Mirrored Flames', 2, 80, 'if.sameHand+140', '+140 if both players hold the same number of cards.']],
    [45, 'Vileplume', 'Grass', 'Gloom', 140, 2, ['Solar Beam', 3, 90]],
    [58, 'Growlithe', 'Fire', '', 80, 2, ['Vaporize', 1, 10, 'zapWater', 'Discard a Water Energy from the other Pokémon.']],
    [59, 'Arcanine', 'Fire', 'Growlithe', 150, 4, ['Torrid Torrent', 1, 30, 'reviveFire2', 'Attach up to 2 Fire Energy from your discard pile to this Pokémon.'], ['Dynamite Fang', 4, 240, 'discard2', 'Discard 2 Energy from this Pokémon.']],
    [131, 'Lapras', 'Water', '', 110, 1, ['Hop on My Back', 1, 0, 'findmon2', 'Take 2 Pokémon from your deck.'], ['Aqua Edge', 3, 90]],
    [144, 'Articuno', 'Water', '', 120, 2, ['Blizzard', 3, 110, 'spread10', 'Also 10 to each Pokémon on the other bench.']],
    [145, 'Zapdos ex', 'Electric', '', 200, 2, ['Multishot Lightning', 3, 120, 'snipeHurt90', 'Also 90 to a damaged Pokémon on the other bench.']],
    [7, 'Squirtle', 'Water', '', 60, 1, ['Withdraw', 1, 0, 'guardFlip', 'Coin heads: take no damage next turn.'], ['Skull Bash', 2, 20]],
    [8, 'Wartortle', 'Water', 'Squirtle', 100, 2, ['Free Diving', 1, 0, 'salvage3', 'Take up to 3 Energy from your discard pile.'], ['Spinning Attack', 2, 50]],
    [9, 'Blastoise ex', 'Water', 'Wartortle', 330, 3, ['Twin Cannons', 2, 140, 'cannons', 'Discard up to 2 Energy from your hand: 140 for each.']],
    [60, 'Poliwag', 'Water', '', 60, 1, ['Bubble', 1, 10, 'para', 'Coin heads: the other Pokémon is Paralyzed.']],
    [61, 'Poliwhirl', 'Water', 'Poliwag', 90, 1, ['Wave Splash', 1, 20], ['Frog Hop', 2, 30, 'coin60', 'Coin heads: +60.']],
    [25, 'Pikachu', 'Electric', '', 60, 1, ['Charge', 1, 0, 'charge', 'Attach an Energy from your deck to this Pokémon.'], ['Pika Punch', 3, 50]],
    [26, 'Raichu', 'Electric', 'Pikachu', 120, 1, ['Thunder', 3, 180, 'recoil50', 'Also 50 to itself.']],
    [81, 'Magnemite', 'Electric', '', 60, 1, ['Tiny Charge', 1, 10], ['Big Explosion', 2, 60, 'recoil60', 'Also 60 to itself.']],
    [82, 'Magneton', 'Electric', 'Magnemite', 90, 2, ['Head Bolt', 3, 60]],
    [125, 'Electabuzz', 'Electric', '', 90, 2, ['Electro Combo', 1, 10, 'with40|Magmar', '+40 if Magmar is on your bench.'], ['Light Punch', 2, 30]],
    [63, 'Abra', 'Psychic', '', 50, 1, ['Psyshot', 1, 20]],
    [64, 'Kadabra', 'Psychic', 'Abra', 80, 1, ['Teleportation Attack', 1, 30, 'hop', 'Swap with a Pokémon on your bench.']],
    [65, 'Alakazam ex', 'Psychic', 'Kadabra', 310, 1, ['Mind Jack', 2, 90, 'foeBench30', '+30 for each Pokémon on the other bench.'], ['Dimensional Hand', 2, 120]],
    [96, 'Drowzee', 'Psychic', '', 80, 2, ['Zen Headbutt', 2, 30]],
    [97, 'Hypno', 'Psychic', 'Drowzee', 110, 2, ['Super Psy Bolt', 3, 110]],
    [66, 'Machop', 'Fighting', '', 70, 2, ['Mountain Mashing', 1, 0, 'mill1', 'Discard the top card of the other deck.'], ['Punch', 2, 30]],
    [67, 'Machoke', 'Fighting', 'Machop', 100, 2, ['Mountain Ramming', 2, 50, 'mill1', 'Discard the top card of the other deck.']],
    [68, 'Machamp', 'Fighting', 'Machoke', 180, 2, ['Mountain Chopping', 2, 100, 'mill2', 'Discard the top 2 cards of the other deck.']],
    [74, 'Geodude', 'Fighting', '', 80, 2, ['Stiffen', 1, 0, 'guard30', 'Take 30 less damage next turn.'], ['Knuckle Punch', 2, 20]],
    [75, 'Graveler', 'Fighting', 'Geodude', 110, 3, ['Rock Cannon', 1, 40, 'streak40', 'Flip until tails: 40 for each heads.'], ['Heavy Impact', 3, 60]],
    [23, 'Ekans', 'Dark', '', 70, 2, ['Acid Spray', 2, 30, 'zapFlip', 'Coin heads: discard an Energy from the other Pokémon.']],
    [24, 'Arbok ex', 'Dark', 'Ekans', 270, 2, ['Bind Down', 2, 70, 'trap', 'The other Pokémon can’t retreat next turn.'], ['Menacing Fangs', 3, 150, 'rip2', 'The other player discards 2 cards.']],
    [88, 'Grimer', 'Dark', '', 80, 2, ['Gummy Press', 1, 10, 'taxR1', 'The other Pokémon needs 1 more Energy to retreat next turn.']],
    [89, 'Muk', 'Dark', 'Grimer', 150, 4, ['Sticky Jail', 1, 30, 'taxR1;taxA1', 'Next turn the other Pokémon needs 1 more Energy to attack and to retreat.'], ['Sludge Bomb', 4, 180]],
    [41, 'Zubat', 'Dark', '', 40, 1, ['Bite', 1, 10]]
  ];
  const STAGE2 = new Set([3, 6, 9, 45, 65, 68]);
  const mv = a => a ? { n: a[0], c: a[1], d: a[2], fx: a[3] || '', tx: a[4] || '' } : null;
  const monCards = MON.map(([no, name, type, from, hp, ret, m1, m2]) => {
    const p = String(no).padStart(3, '0');
    return { id: 'live:sv03.5-' + p, dex: no, name, type, stage: !from ? 'Basic' : STAGE2.has(no) ? 'Stage 2' : 'Stage 1', from, hp, ret, rar: / ex$/.test(name) ? 'EX' : 'Common', setCode: 'SV03.5', num: `${p}/165`, ...pic('sv03.5', p), tx: '', ability: null, m1: mv(m1), m2: mv(m2) };
  });
  const TR = [
    ['sv01', '189', "Professor's Research", 'Supporter', 'draw7', 'Discard your hand, then draw 7 cards.'],
    ['sv01', '180', 'Nemona', 'Supporter', 'draw3', 'Draw 3 cards.'],
    ['sv01', '198', 'Youngster', 'Supporter', 'redraw5', 'Shuffle your hand into your deck, then draw 5 cards.'],
    ['sv02', '172', "Boss's Orders", 'Supporter', 'gust', 'Pick a Pokémon on the other bench. It must come out and fight.'],
    ['sv01', '181', 'Nest Ball', 'Item', 'nest', 'Put a Basic Pokémon from your deck onto your bench.'],
    ['sv01', '185', 'Poké Ball', 'Item', 'ball', 'Coin heads: take any Pokémon from your deck.'],
    ['sv01', '188', 'Potion', 'Item', 'heal30', 'Heal 30 from one of your Pokémon.'],
    ['sv01', '194', 'Switch', 'Item', 'switch', 'Swap your Active Pokémon with one on your bench.'],
    ['sv01', '172', 'Energy Search', 'Item', 'findEnergy', 'Take an Energy card from your deck.'],
    ['sv01', '171', 'Energy Retrieval', 'Item', 'salvage2', 'Take up to 2 Energy from your discard pile.']
  ];
  const trCards = TR.map(([set, no, name, stage, trFx, tx]) => ({ id: `live:${set}-${no}`, name, type: 'Trainer', stage, rar: 'Common', setCode: set.toUpperCase(), num: `${no}/198`, ...pic(set, no), hp: 0, ret: 0, tx, trFx, m1: { n: '', c: 1, d: 0 }, m2: null }));
  const cards = [...energyCards, ...monCards, ...trCards];
  const BY = Object.fromEntries(cards.map(c => [c.id, c]));

  const mon = no => 'live:sv03.5-' + String(no).padStart(3, '0');
  const many = o => Object.entries(o).flatMap(([id, n]) => Array(n).fill(id));
  const TRAINER_PLAN = { 'live:sv01-189': 4, 'live:sv01-180': 4, 'live:sv01-198': 2, 'live:sv02-172': 3, 'live:sv01-181': 4, 'live:sv01-185': 4, 'live:sv01-188': 3, 'live:sv01-194': 3, 'live:sv01-172': 2, 'live:sv01-171': 1 };
  const LINES = {
    Fire: { 4: 4, 5: 3, 6: 2, 58: 4, 59: 3 }, Water: { 7: 4, 8: 3, 9: 2, 131: 4, 144: 3 }, Grass: { 1: 4, 2: 4, 3: 3, 43: 2, 44: 2, 45: 1 },
    Electric: { 25: 4, 26: 4, 145: 3, 81: 3, 82: 2 }, Psychic: { 63: 4, 64: 3, 65: 2, 96: 4, 97: 3 },
    Fighting: { 66: 4, 67: 3, 68: 2, 74: 4, 75: 3 }, Dark: { 23: 4, 24: 2, 88: 4, 89: 3, 41: 3 }
  };
  const STARTERS = ELEMENTS.map(el => ({ id: 'starter-' + el.toLowerCase(), el, name: el + ' starter',
    cards: [...many(Object.fromEntries(Object.entries(LINES[el]).map(([no, n]) => [mon(no), n]))), ...many(TRAINER_PLAN), ...Array(14).fill('en-' + el.toLowerCase())] }));

  /* ---------- What a card is ---------- */
  const isEnergy = c => !!c && (c.type === 'Energy' || (c.type === 'Trainer' && / Energy$/.test(c.name)));
  const isMon = c => !!c && c.type !== 'Trainer' && c.type !== 'Energy';
  const isBasic = c => isMon(c) && (c.stage === 'Basic' || !c.from);
  const isTrainer = c => !!c && c.type === 'Trainer' && !isEnergy(c);
  const kindOf = c => isMon(c) ? 'mon' : isEnergy(c) ? 'en' : 'tr';
  const energyOf = c => c.el || (/Lightning/.test(c.name) ? 'Electric' : /Dark/.test(c.name) ? 'Dark' : ELEMENTS.find(e => c.name.includes(e)) || 'Any');
  const isEx = c => c.rar === 'EX' || / ex$/i.test(c.name);
  // Trainer cards from packs: known names keep their own effect; the others get a simple one by kind.
  const KNOWN = Object.fromEntries(trCards.map(c => [c.name, [c.trFx, c.tx]]));
  Object.assign(KNOWN, { Giovanni: ['dmg20', 'Your attack does 20 more damage this turn.'], "Giovanni's Charisma": ['dmg20', 'Your attack does 20 more damage this turn.'], Sabrina: KNOWN["Boss's Orders"], 'Great Ball': ['ballSure', 'Take a Pokémon from your deck.'], 'Ultra Ball': ['ballSure', 'Take a Pokémon from your deck.'], Judge: ['redraw5', KNOWN.Youngster[1]] });
  function trainerFx(c) {
    if (KNOWN[c.name]) return KNOWN[c.name];
    return c.stage === 'Supporter' ? ['draw3', 'Draw 3 cards.'] : c.stage === 'Tool' ? ['heal30', 'Heal 30 from one of your Pokémon.'] : ['draw1', 'Draw 1 card.'];
  }

  /* ---------- Attack words ----------
     Pack cards come with the printed words only. readText turns the words into short codes that attack() understands.
     A code can start with h: (coin is heads) or t: (coin is tails). Words it does not know are left out. */
  const NUMBER = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5 };
  const count = t => NUMBER[t] || parseInt(t, 10) || 1;
  const EACH = [
    [/energy attached to this pokemon/, 'myEn'], [/energy attached to your opponent's active/, 'foeEn'], [/energy attached to all of your pokemon/, 'allEn'], [/energy attached to all of your opponent's pokemon/, 'foeAllEn'], [/energy attached to both active/, 'bothEn'],
    [/of your opponent's benched pokemon|pokemon on your opponent's bench/, 'foeBench'], [/of your benched pokemon|pokemon on your bench/, 'bench'], [/^benched pokemon/, 'bothBench'], [/of your pokemon in play/, 'mine'],
    [/damage counter on this pokemon/, 'myHurt'], [/damage counter on your opponent's active/, 'foeHurt'],
    [/prize card (your opponent has|that your opponent has) taken/, 'lost'], [/prize card (you have|that you have) taken/, 'taken'],
    [/card in your opponent's hand/, 'foeHand'], [/card in your hand/, 'hand'], [/energy card in your discard/, 'binEn'], [/pokemon in your discard/, 'binMon'],
    [/in your opponent's active pokemon's retreat cost/, 'foeRet']
  ];
  const IFS = [
    [/this pokemon has any damage counters/, 'hurt'], [/this pokemon has no damage counters/, 'fresh'], [/opponent's active pokemon already has any damage counters/, 'foeHurt'],
    [/opponent's active pokemon is an? (pokemon ex|.*pokemon v|evolution pokemon|basic pokemon)/, m => /basic/.test(m[1]) ? 'foeBasic' : /evolution/.test(m[1]) ? 'foeEvo' : 'foeEx'],
    [/opponent's active pokemon is (now )?affected by a special condition/, 'foeSick'], [/opponent's active pokemon is (poisoned|burned|asleep|confused|paralyzed)/, m => 'foe' + m[1][0].toUpperCase() + m[1].slice(1)],
    [/same number of cards in your hand/, 'sameHand'], [/a stadium/, 'never'], [/evolved from .* during this turn/, 'justEvolved'], [/has any .*energy attached/, 'hasEn'], [/moved from your bench to the active spot this turn/, 'moved']
  ];
  // Printed sentences that need their own code. MORE_ALL looks at the whole text, MORE_LINE at one sentence.
  // ?cond:code runs a code only when the condition is true, ?!cond:code only when it is not. "ok" means the words are already true here:
  // this game has no Stadiums, Pokémon Tools, Special Energy or Resistance.
  const cap = w => w[0].toUpperCase() + w.slice(1), upto = w => count(String(w).replace('up to ', '')), typ = w => ({ lightning: 'Electric', darkness: 'Dark' })[w] || cap(w);
  const MORE_ALL = [
    [/^flip a coin\. if heads, knock out your opponent's active basic pokemon\. if tails, knock out 1 of your opponent's benched basic pokemon\.$/, () => ['h:?foeBasic:koFoe', 't:koBench']],
    [/^put (\d+) damage counters? on 1 of your opponent's pokemon for each basic (\w+) energy card in your discard pile\. then, shuffle/, m => [`binBlast${m[1] * 10}|${typ(m[2])}`]],
    [/^discard the top card of each player's deck\. this attack does (\d+) more damage for each energy card/, m => ['gamble' + m[1]]],
    [/^discard up to (\d+) (?:basic )?(\w+) energy cards from your (hand|pokemon)\. this attack does (\d+) damage for each card/, m => [`${m[3] === 'hand' ? 'cast' : 'burnTeam'}${m[1]}x${m[4]}|${typ(m[2])}`]],
    [/^put up to (\d+) damage counters on this pokemon\. this attack does (\d+) damage for each/, m => [`selfHurt${m[1]}x${m[2]}`]],
    [/^you may do (\d+) more damage\. if you do, shuffle this pokemon/, m => ['mayAway' + m[1]]],
    [/^look at the top (\d+) cards of your deck\. you may put any number of pokemon you find there onto your bench/, m => ['flood' + m[1]]],
    [/^you can use this attack only if you go second, and only during your first turn\. your opponent can't play any supporter/, () => ['opening', 'noSup']],
    [/^you can use this attack only if you go second, and only during your first turn\. shuffle 1 of your opponent's benched/, () => ['opening', 'awayFoe1']],
    [/^flip a coin until you get tails\. for each heads, draw a card/, () => ['luckyDraw']],
    [/^choose (a|\d+) random cards? from your opponent's hand\. .*shuffles? (it|those cards|them|that card)? ?.*into their deck/, m => ['tuck' + count(m[1])]],
    [/^your opponent reveals their hand\. discard a card you find there\.$/, () => ['peek', 'ripBest']],
    [/^your opponent reveals their hand\. discard all item cards/, () => ['peek', 'ripItems']],
    [/^your opponent reveals their hand\. choose a supporter card you find there and put it on the bottom/, () => ['peek', 'sinkSup']],
    [/^your opponent reveals their hand\. this attack does (\d+) damage for each trainer card/, m => ['each.foeTr*' + m[1], 'peek']],
    [/^your opponent reveals their hand\.$/, () => ['peek']],
    [/^before doing damage, discard all pokemon tools from your opponent's active pokemon\.$|^discard a stadium in play\.$|^discard all special energy from all of your opponent's pokemon\.$|^this attack's damage isn't affected by resistance\.$/, () => ['ok']]
  ];
  const cond = w => { let m; return (
    /^this pokemon isn't confused/.test(w) ? '!meConfused' : /^this pokemon evolved during this turn/.test(w) ? 'justEvolved' : (m = /^you don't have exactly (\d+) cards in your hand/.exec(w)) ? '!hand' + m[1] : (m = /^you don't have ([a-z' .-]+) and ([a-z' .-]+) on your bench/.exec(w)) ? `!benched_${m[1]}&${m[2]}` :
    /^you have more prize cards remaining than your opponent/.test(w) ? 'behind' : (m = /^your opponent has exactly (\d+) prize/.exec(w)) ? 'foePrize' + m[1] : (m = /^your opponent has (\d+) or fewer prize/.exec(w)) ? 'foePrizeMax' + m[1] : (m = /^your opponent has (\d+) or more benched/.exec(w)) ? 'foeBenchMin' + m[1] :
    /^you played a supporter card from your hand during this turn/.test(w) ? 'usedSup' : (m = /^you played ([a-z' .-]+) from your hand during this turn/.exec(w)) ? 'played_' + m[1] : /^you have no cards in your hand/.test(w) ? 'hand0' : (m = /^there are (\d+) or fewer cards in your deck/.exec(w)) ? 'deckMax' + m[1] :
    (m = /^your opponent's active pokemon is an? (grass|fire|water|lightning|psychic|fighting|darkness|dragon|metal|colorless) pokemon/.exec(w)) ? 'foeType_' + typ(m[1]) : (m = /^your opponent's active pokemon is a stage (\d) pokemon/.exec(w)) ? 'foeStage' + m[1] : /^your opponent's active pokemon is asleep/.test(w) ? 'foeAsleep' : /^your opponent's active pokemon is an evolved/.test(w) ? 'foeEvo' :
    /^your benched pokemon have any damage counters/.test(w) ? 'benchHurt' : /same type as any of your opponent's pokemon in play/.test(w) ? 'sameType' : /^this pokemon and your opponent's active pokemon have the same amount of energy/.test(w) ? 'sameEn' :
    (m = /^any of your (?:(\w+) )?pokemon were knocked out by damage from an attack during your opponent's last turn/.exec(w)) && !m[1] ? 'koLast' : m ? 'koLast_' + typ(m[1]) : /^the defending pokemon is a basic pokemon/.test(w) ? 'foeBasic' : ''); };
  const MORE_LINE = [
    [/^put (\d+) damage counters? on your opponent's active pokemon for each card in your hand/, m => [`dotHand${m[1] * 10}`]], [/^put (\d+) damage counters? on your opponent's active pokemon\.?$/, m => [`dot${m[1] * 10}`]],
    [/^move (\d+) energy from this pokemon to 1 of your benched/, m => ['moveEn' + m[1]]], [/^switch 1 of your opponent's benched pokemon with their active/, () => ['push']],
    [/^this pokemon recovers from all special conditions/, () => ['cureSelf']], [/^knock out your opponent's active|your opponent's active pokemon is knocked out/, () => ['koFoe']], [/^both active pokemon are knocked out/, () => ['koFoe', 'koMe']],
    [/^you may attach any number of basic energy cards from your hand/, () => ['giveAll']], [/^move all energy from this pokemon to (1 of )?your benched/, () => ['moveEn9']], [/^move an energy from this pokemon to/, () => ['moveEn1']],
    [/^(?:you may )?put (an|\d+) energy attached to your opponent's active (stage 2 )?pokemon into their hand/, m => [(m[2] ? '?foeStage2:' : '') + 'bounceEn' + count(m[1])]], [/^you may move an energy from your opponent's active pokemon to/, () => ['shiftEn1']], [/^put an energy attached to this pokemon into your hand/, () => ['takeEn1']],
    [/^you may put all energy attached to this pokemon into your hand to have this attack do (\d+) more/, m => ['mayPay' + m[1]]],
    [/^during your next turn, (?:attacks used by this pokemon|this pokemon's [a-z' -]+ attack) (?:do|does) (\d+) more damage/, m => ['boost' + m[1]]], [/^during your next turn, the defending pokemon takes (\d+) more damage/, m => ['soft' + m[1]]],
    [/^this attack's damage isn't affected by any effects on your opponent's active/, () => ['pierce']], [/^during your opponent's next turn, this pokemon has no weakness/, () => ['noWeak']],
    [/if the defending pokemon tries to (?:use an )?attack, your opponent flips (a coin|2 coins)/, m => ['daze' + (m[1][0] === '2' ? 2 : 1)]], [/^if (?:either of them is )?tails, that attack doesn't happen/, () => []],
    [/during your opponent's next turn, they can't play any item/, () => ['noItem']], [/^during your opponent's next turn, prevent all damage done to this pokemon by attacks from basic pokemon/, () => ['guardBasic']], [/whenever they flip a coin, treat it as tails/, () => ['jinx']],
    [/^during your opponent's next turn, attacks used by the defending pokemon do (\d+) less/, m => ['limp' + m[1]]], [/^during your opponent's next turn, pokemon that have (\d+) or less energy attached can't attack/, m => ['lowLock' + m[1]]],
    [/^during your opponent's next turn, if this pokemon is damaged by an attack.*put (?:(\d+) )?damage counters on the attacking pokemon/, m => ['thorn' + (m[1] ? m[1] * 10 : 9999)]], [/^at the end of your opponent's next turn, put (\d+) damage counters on the defending/, m => ['doom' + m[1] * 10]],
    [/^put (an|a|up to \d+|\d+) (pokemon|supporter|item|trainer)(?: cards?)? from your discard pile into your hand/, m => ['back' + cap(m[2]) + upto(m[1])]], [/^search your deck for a supporter card/, () => ['findSup1']], [/^search your deck for up to (\d) ([a-z'.-]+) and put them onto your bench/, m => [`nestName${m[1]}|${m[2]}`]],
    [/^put (\d+) damage counters on your opponent's benched pokemon in any way you like/, m => ['scatter' + m[1] * 10]], [/^put damage counters on each of your opponent's benched pokemon until its remaining hp is (\d+)/, m => ['benchTo' + m[1]]], [/^put damage counters on your opponent's active pokemon until its remaining hp is (\d+)/, m => ['foeTo' + m[1]]], [/^put (\d+) damage counters on each of your opponent's pokemon/, m => ['sweep' + m[1] * 10]],
    [/^this attack also does (\d+) damage to each benched pokemon/, m => ['spread' + m[1], 'mybench' + m[1]]], [/^(?:if your opponent's active pokemon is an evolved pokemon, )?devolve (it|1 of)/, () => ['devolve']],
    [/^shuffle 1 of your benched pokemon and all attached/, () => ['awayPal']], [/^you may shuffle this pokemon and all attached cards into your deck/, () => ['maySelf']], [/^put this pokemon and all attached cards into your hand/, () => ['homeSelf']], [/^the new active pokemon is now (\w+)/, m => ['newSt.' + cap(m[1])]],
    [/^choose 1 of your opponent's active pokemon's attacks and use it as this attack/, () => ['copy']], [/choose an attack from 1 of your opponent's pokemon in play and use it/, () => ['copy']], [/knocked out by damage from this attack, take 1 more prize/, () => ['prize1']],
    [/^this attack does (\d+) damage for each of your (stage 1|basic) pokemon in play/, m => [`each.my${m[2] === 'basic' ? 'Basic' : 'Stage1'}*${m[1]}`]], [/^this attack does (\d+) damage for each of your pokemon that has any damage/, m => ['each.myHurtMons*' + m[1]]], [/^this attack does (\d+) more damage for each damage counter on all of your opponent's/, m => ['each.foeAllHurt+' + m[1]]],
    [/^this attack does (\d+) damage for each ([a-z'.-]+) in your discard pile/, m => m[2] === 'pokemon' ? null : [`named${m[1]}|bin|${m[2]}`]], [/^this attack does (\d+) damage for each of your ([a-z'.-]+) in play/, m => m[2] === 'pokemon' ? null : [`named${m[1]}|play|${m[2]}`]]
  ];
  function moreLine(s) {
    let m = /^if (.+?), (.+)$/.exec(s), c = m && !/^(heads|tails|both|all of|either|you do$|you can't)/.test(m[1]) && cond(m[1]);
    if (c) {
      const no = c[0] === '!', p = `?${c}:`, w = m[2]; let k;
      if (/this attack does nothing/.test(w)) return [p + 'nothing'];
      const out = []; if ((k = /this attack does (\d+) more damage/.exec(w)) && !no) out.push(`${p}+${k[1]}`);
      if ((k = /(?:it|your opponent's active pokemon) is now ([a-z ]+)/.exec(w))) for (const x of k[1].match(/asleep|burned|confused|paralyzed|poisoned/g) || []) out.push(`${p}st.${cap(x)}`);
      if (/it is knocked out/.test(w)) out.push(p + 'koFoe'); if (/devolve it/.test(w)) out.push('devolve'); if (/it can't attack during/.test(w)) out.push(p + 'stun');
      if ((k = /also does (\d+) damage to (\d) of your opponent's benched/.exec(w))) out.push(`${p}snipe${k[2]}x${k[1]}`);
      return out.length ? out : null;
    }
    for (const [r, to] of MORE_LINE) if ((m = r.exec(s))) return to(m);
    return null;
  }
  const READ = new Map();
  function readText(text) {
    if (!text) return '';
    if (READ.has(text)) return READ.get(text);
    const raw = String(text).normalize('NFKC').replace(/[’‘]/g, "'").replace(/é/gi, 'e').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase().replace(/\bplace (?=(?:up to )?\d+ (?:more )?damage counters?)/g, 'put ');
    for (const [r, to] of MORE_ALL) { const m = r.exec(raw); if (m) { const code = to(m).join(';'); READ.set(text, code); return code; } }
    const lines = raw.split(/(?<=[.!])\s+/);
    const t = raw.replace(/\{\w\} ?|\b(grass|fire|water|lightning|psychic|fighting|darkness|metal|basic|colorless) (?=energy)/gi, ' ').replace(/\s+/g, ' ').toLowerCase();
    const out = []; let flips = 0;
    for (const [i, line] of t.split(/(?<=[.!])\s+/).entries()) {
      let s = line.trim(), pre = '', m; if (!s) continue;
      if ((m = /flip (a|\d+) coins?( until you get tails)?/.exec(s))) { flips = m[2] ? 99 : /for each/.test(s) ? 1 : count(m[1]); if (/^flip [^,.]*\.?$/.test(s)) continue; }
      if (/^if (heads|both of them are heads|all of them are heads|either)/.test(s)) pre = /both|all/.test(s) ? 'b:' : 'h:'; else if (/^if tails/.test(s)) pre = 't:';
      const add = c => out.push(pre + c), own = moreLine(pre ? (lines[i] || '').replace(/^if [^,]+, /, '') : lines[i] || '');
      if (own) { own.forEach(add); continue; }
      if ((m = /(\d+)( more)? damage for each heads/.exec(s))) { out.push(`${flips === 99 ? 'streak' : 'coins' + (flips || 1)}${m[2] ? '+' : '*'}${m[1]}`); continue; }
      if ((m = /(\d+) (more |less )?damage for each (.+)/.exec(s)) && !/benched pokemon.* also/.test(s)) { const e = EACH.find(([r]) => r.test(m[3])); if (e) add(`each.${e[1]}${/more/.test(m[2]) ? '+' : /less/.test(m[2]) ? '-' : '*'}${m[1]}`); continue; }
      if ((m = /does (\d+) more damage/.exec(s))) {
        if (pre) add('+' + m[1]);
        else { let w; const hit = IFS.find(([r]) => (w = r.exec(s))), name = /if (?:you have )?([a-z' .-]+?) (?:is )?on your bench/.exec(s); if (hit) add(`if.${typeof hit[1] === 'function' ? hit[1](w) : hit[1]}+${m[1]}`); else if (name) add(`with${m[1]}|${name[1].replace(/^you have /, '')}`); }
        continue;
      }
      if (/this attack does nothing/.test(s)) { if (pre) add('nothing'); continue; }
      if ((!pre && /^if (?!you do)/.test(s)) || /stadium/.test(s)) continue;
      if (/weakness/.test(s) && /isn't affected|not affected/.test(s) && !/bench/.test(s)) add('flat');
      if ((m = /(\d+) damage to (each|\d+|a) of (your opponent's|your) (benched )?pokemon/.exec(s))) add((m[3] === 'your' ? 'mybench' : m[2] === 'each' ? (m[4] ? 'spread' : 'sweep') : m[4] ? (count(m[2]) > 1 ? `snipe${count(m[2])}x` : 'snipe') : count(m[2]) > 1 ? `pick${count(m[2])}x` : 'pick') + m[1]);
      if ((m = /put (\d+) damage counters? on (?:1 of )?your opponent's pokemon/.exec(s)) && !/for each/.test(s)) add('pick' + m[1] * 10);
      if ((m = /(\d+) damage to itself/.exec(s))) add('recoil' + m[1]);
      for (const x of s.matchAll(/(opponent's active pokemon|this pokemon|both active pokemon|your active pokemon) (?:is|are) now ([a-z ,]+)/g)) for (const w of x[2].match(/asleep|burned|confused|paralyzed|poisoned/g) || []) { const S = w[0].toUpperCase() + w.slice(1); if (!/^(this|your)/.test(x[1])) add('st.' + S); if (!/^opp/.test(x[1])) add('me.' + S); }
      if ((m = /heal (\d+|all) damage from (this pokemon|each of your|1 of your)/.exec(s))) add((m[2][0] === 't' ? 'heal' : m[2][0] === 'e' ? 'cureAll' : 'cureOne') + (m[1] === 'all' ? 999 : m[1]));
      else if (/heal from this pokemon the same amount/.test(s)) add('drain');
      if (/energy/.test(s)) {
        if ((m = /discard (all|an|a|up to \d+|\d+) [^.]*energy from this pokemon/.exec(s)) || (/^discard all energy/.test(s) && !/opponent/.test(s) && (m = ['', 'all']))) add(m[1] === 'all' ? 'discardAll' : 'discard' + count(m[1].replace('up to ', '')));
        else if ((m = /discard (all|an|a|\d+) [^.]*energy from (your opponent's active|1 of your opponent's)/.exec(s))) add('zap' + (m[1] === 'all' ? 9 : count(m[1])));
        else if ((m = /attach (an|a|up to \d+|\d+) [^.]*energy cards? from your (discard pile|hand)/.exec(s))) add((m[2] === 'hand' ? 'give' : 'revive') + count(m[1].replace('up to ', '')));
        else if ((m = /search your deck for (an|a|up to \d+|\d+) [^.]*energy cards?[^.]*attach/.exec(s))) add('charge' + count(m[1].replace('up to ', '')));
        else if ((m = /search your deck for (an|a|up to \d+|\d+) [^.]*energy cards?/.exec(s))) add('findEn' + count(m[1].replace('up to ', '')));
        else if ((m = /put (an|a|up to \d+|\d+) [^.]*energy cards? from your discard pile into your hand/.exec(s))) add('salvage' + count(m[1].replace('up to ', '')));
      }
      if ((m = /search your deck for (an|a|up to \d+|\d+) [^.]*pokemon[^.]*(bench|hand)/.exec(s))) add((m[2] === 'bench' ? 'nest' : 'findmon') + count(m[1].replace('up to ', '')));
      else if ((m = /search your deck for (a|up to \d+|\d+) cards?/.exec(s))) add('seek' + count(m[1].replace('up to ', '')));
      if ((m = /draw cards until you have (\d+)/.exec(s))) add('drawTo' + m[1]); else if ((m = /^(?:if [a-z ]+, )?(?:you may )?draw (a|\d+) cards?/.exec(s))) add('draw' + count(m[1]));
      if (/(defending|opponent's active) pokemon can't retreat/.test(s)) add('trap');
      if (/(defending|opponent's active) pokemon can't (use attacks|attack)/.test(s)) add('stun');
      if (/this pokemon can't (attack|use attacks|use [a-z' -]+)\.?$/.test(s) && /next turn/.test(s)) add(/this pokemon can't use (?!attacks)/.test(s) ? 'restOne' : 'rest'); // "can't use Flare Strike" stops that attack only
      if ((m = /this pokemon takes (\d+) less damage/.exec(s)) || (m = /defending pokemon's attacks do (\d+) less damage/.exec(s))) add('guard' + m[1]); else if (/prevent all (damage|effects)/.test(s) && /this pokemon/.test(s) && !/from (basic|evolution|pokemon|stage)/.test(s)) add('guard9999');
      if ((m = /discard the top (?:(\d+) )?cards? of your opponent's deck/.exec(s))) add('mill' + count(m[1])); else if ((m = /discard the top (?:(\d+) )?cards? of your deck/.exec(s))) add('milk' + count(m[1]));
      if ((m = /discard (a|\d+) (?:random )?cards? from your opponent's hand/.exec(s)) || (m = /opponent discards (a|\d+) cards? from their hand/.exec(s))) add('rip' + count(m[1]));
      if (/switch this pokemon with/.test(s)) add('hop'); else if (/switch (out|in) [^.]*opponent|opponent switches/.test(s)) add('push');
      if (/attacks [^.]*cost [^.]*more/.test(s)) add('taxA1'); if (/retreat cost [^.]*more/.test(s)) add('taxR1');
    }
    const code = out.join(';'); READ.set(text, code); return code;
  }
  const fxOf = m => m ? m.fx || readText(m.tx) : '';

  /* ---------- Decks ---------- */
  function checkDeck(ids, get) {
    const list = ids.map(get).filter(Boolean), n = { mon: 0, tr: 0, en: 0 }, names = {};
    let basics = 0; const over = [];
    list.forEach(c => { n[kindOf(c)]++; if (isBasic(c)) basics++; if (!isEnergy(c)) names[c.name] = (names[c.name] || 0) + 1; });
    Object.entries(names).forEach(([k, v]) => { if (v > COPIES) over.push(k); });
    const total = list.length, problems = [];
    if (total < DECK_SIZE) problems.push(`Add ${DECK_SIZE - total} more card${DECK_SIZE - total === 1 ? '' : 's'}.`);
    if (total > DECK_SIZE) problems.push(`Remove ${total - DECK_SIZE} card${total - DECK_SIZE === 1 ? '' : 's'}.`);
    if (!basics) problems.push('Add at least one Basic Pokémon. You can’t start without one.');
    over.forEach(k => problems.push(`Only 4 copies of ${k} are allowed.`));
    return { ok: !problems.length, total, n, basics, problems };
  }
  /* Finish a deck from the cards a player owns: keep theirs, then add matching Pokémon, Trainers and Energy. */
  function fillDeck(ids, owned, get) {
    const deck = ids.filter(id => get(id)).slice(0, DECK_SIZE), names = {}, used = {};
    const count = k => deck.filter(id => kindOf(get(id)) === k).length;
    deck.forEach(id => { const c = get(id); used[id] = (used[id] || 0) + 1; if (!isEnergy(c)) names[c.name] = (names[c.name] || 0) + 1; });
    const room = c => deck.length < DECK_SIZE && (names[c.name] || 0) < COPIES && (used[c.id] || 0) < (owned[c.id] || 0);
    const add = c => { if (!c || !room(c)) return false; deck.push(c.id); used[c.id] = (used[c.id] || 0) + 1; names[c.name] = (names[c.name] || 0) + 1; return true; };
    const mine = Object.keys(owned).filter(id => owned[id] > 0).map(get).filter(Boolean), mons = mine.filter(isMon);
    const typeCount = {}; deck.map(get).filter(isMon).forEach(c => { typeCount[c.type] = (typeCount[c.type] || 0) + 1; });
    if (!Object.keys(typeCount).length) mons.forEach(c => { if (ELEMENTS.includes(c.type)) typeCount[c.type] = (typeCount[c.type] || 0) + Math.min(4, owned[c.id]); });
    const main = Object.entries(typeCount).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Fire';
    // Basics whose evolutions are owned come first, then the evolutions themselves.
    const same = mons.filter(c => c.type === main);
    const lineOf = c => 1 + same.filter(x => x.from === c.name).length * 2 + same.filter(x => same.some(y => y.from === c.name && x.from === y.name)).length;
    const basics = same.filter(isBasic).sort((a, b) => lineOf(b) - lineOf(a) || b.hp - a.hp);
    const target = 16;
    // evolutions already in the deck need their Basic
    [...deck].map(get).filter(c => isMon(c) && c.from).forEach(c => { let from = c.from; for (let i = 0; i < 2 && from; i++) { const b = mons.find(x => x.name === from); if (!b) break; if ((names[b.name] || 0) < 3 && count('mon') < 18) add(b); from = b.from; } });
    for (const b of basics) {
      if (count('mon') >= target) break;
      for (let i = 0; i < 4 && count('mon') < target; i++) add(b);
      const next = same.filter(x => x.from === b.name); next.forEach(x => { for (let i = 0; i < 3 && count('mon') < target; i++) add(x); });
      next.forEach(x => same.filter(y => y.from === x.name).forEach(y => { for (let i = 0; i < 2 && count('mon') < target; i++) add(y); }));
    }
    for (const c of mons.filter(isBasic)) for (let i = 0; i < 4 && count('mon') < target; i++) add(c);
    const trs = mine.filter(isTrainer), rank = c => { const i = TR.findIndex(t => t[2] === c.name); return i < 0 ? 50 : i; };
    for (let round = 0; round < 4; round++) for (const c of [...trs].sort((a, b) => rank(a) - rank(b))) if (count('tr') < 30) add(c);
    const els = [...new Set(deck.map(get).filter(isMon).map(c => c.type))].filter(t => ELEMENTS.includes(t)).sort((a, b) => (typeCount[b] || 0) - (typeCount[a] || 0)).slice(0, 2);
    if (!els.length) els.push('Fire');
    for (let i = 0; deck.length < DECK_SIZE; i++) deck.push('en-' + els[els.length > 1 && i % 3 === 2 ? 1 : 0].toLowerCase());
    return deck;
  }

  /* ---------- Match ---------- */
  const other = s => s === 'p1' ? 'p2' : 'p1';
  const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const unit = (card, turn) => ({ card, under: [], dmg: 0, en: [], status: '', since: turn, guard: 0, trap: 0, lock: 0, taxA: 0, taxR: 0 });
  // Effects with a turn number on them. They end when the Pokémon leaves the Active Spot or evolves.
  const CALM = { boostAt: 0, limpAt: 0, softAt: 0, noWeakAt: 0, guardBasicAt: 0, dazeAt: 0, thornAt: 0, doomAt: 0, lockOneAt: 0 };
  // A Pokémon can be Poisoned and Burned together, but only one of Asleep, Confused and Paralyzed. The newest wins.
  const TURNED = ['Asleep', 'Confused', 'Paralyzed'], sick = (u, x) => (u.status || '').split(' + ').includes(x), cure = (u, x) => { u.status = (u.status || '').split(' + ').filter(y => y && y !== x).join(' + '); };
  function hurtWith(u, x) { if (TURNED.includes(x)) TURNED.forEach(y => cure(u, y)); cure(u, x); u.status = [...(u.status ? [u.status] : []), x].join(' + '); }
  const hpLeft = u => Math.max(0, (u.card.hp || 60) - u.dmg);
  const all = S => [S.active, ...S.bench].filter(Boolean);
  const at = (S, to) => to === 'a' ? S.active : S.bench[to];

  function newSide(list, prizes, rnd) {
    const deck = shuffle([...list], rnd);
    let redraws = 0;
    if (!deck.some(isBasic)) deck.push(BY[mon(25)]);
    while (!deck.slice(0, HAND).some(isBasic)) { shuffle(deck, rnd); redraws++; }
    const hand = deck.splice(0, HAND);
    return { active: null, bench: [], hand, prizes: deck.splice(0, prizes), deck, discard: [], energyUsed: false, supporterUsed: false, retreated: false, psyUsed: false, bonus: 0, turns: 0, redraws };
  }
  function create({ deck1, deck2, prizes = 6, first = 'p1', rnd = Math.random, auto = false }) {
    const B = { v: 2, phase: 'setup', turn: first, first, turnNum: 0, need: prizes, winner: '', why: '', promote: [], p1: newSide(deck1, prizes, rnd), p2: deck2 ? newSide(deck2, prizes, rnd) : null, log: [], fx: null, fxId: 0, auto };
    if (auto) { autoSetup(B, 'p1'); if (B.p2) { autoSetup(B, 'p2'); start(B, rnd); } }
    return B;
  }
  // Every coin is written down, so the board can show it being flipped.
  const toss = (B, rnd, jinx) => { const h = rnd() < .5 && !jinx; (B.flips ||= []).push(h ? 1 : 0); return h; };
  const say = (B, text) => { B.log.push(text); if (B.log.length > 40) B.log.shift(); };
  const show = (B, fx) => { B.fx = { ...fx, id: ++B.fxId }; };
  const best = c => Math.max(c.m1?.d || 0, c.m2?.d || 0);
  function autoSetup(B, s) {
    const S = B[s];
    if (!S.active) {
      const list = S.hand.filter(isBasic).sort((a, b) => (S.hand.some(x => x.from === b.name) - S.hand.some(x => x.from === a.name)) * -1 || b.hp - a.hp);
      S.active = unit(S.hand.splice(S.hand.indexOf(list[0]), 1)[0], 0);
    }
    for (let i = S.hand.findIndex(isBasic); i >= 0 && S.bench.length < 3; i = S.hand.findIndex(isBasic)) S.bench.push(unit(S.hand.splice(i, 1)[0], 0));
  }
  function start(B, rnd) { B.phase = 'play'; B.flips = [B.first === 'p1' ? 1 : 0]; B.flipWhy = 'first'; begin(B, B.first, rnd); }
  function win(B, s, why) { if (B.winner) return; B.phase = 'over'; B.winner = s; B.why = why; }
  function draw(S, n) { let k = 0; while (k < n && S.deck.length) { S.hand.push(S.deck.shift()); k++; } return k; }
  function begin(B, s) {
    B.turn = s; B.turnNum++;
    const S = B[s];
    Object.assign(S, { energyUsed: false, supporterUsed: false, retreated: false, psyUsed: false, bonus: 0, supporterName: '' });
    S.turns++;
    if (!draw(S, 1)) win(B, other(s), 'The other deck ran out of cards.');
  }
  const canPay = (u, m) => !!m && u.en.length >= m.c + (u.taxA || 0);
  const has = (S, name) => all(S).some(u => u.card.name === name);
  const retreatCost = (S) => !S.active ? 0 : S.active.card.stage === 'Basic' && has(S, 'Latias ex') ? 0 : (S.active.card.ret ?? 1) + (S.active.taxR || 0);

  /* Damage an attack is expected to do. Used for the numbers on the buttons and by the computer. */
  function estimate(B, s, u, m, def) {
    if (!m || !def) return 0;
    const S = B[s], F = B[other(s)], src = fxOf(m) === 'copy' ? copied(def) || m : m, fx = fxOf(src);
    let d = src.d, p = 1;
    if (fx === 'bench30') d = Math.max(30, S.bench.length * 30);
    else if (fx === 'extra50') d += u.en.length >= 5 ? 60 : 0;
    else if (fx === 'flip4x50') d = 100; else if (fx === 'flip4x40') d = 80;
    else if (fx === 'flipStreak') d = 20; else if (fx === 'streak40') d = 40;
    else if (fx === 'coin60') d += 30;
    else if (fx === 'hurt100') d += u.dmg > 0 ? 100 : 0;
    else if (fx === 'foeBench30') d += F.bench.length * 30;
    else if (fx === 'cannons') d = 140 * Math.min(2, S.hand.filter(isEnergy).length);
    else for (const op of fx.split(';')) { const w = /^[ht]:/.test(op) ? .5 : /^b:/.test(op) ? .25 : 1, o = when(B, s, u, def, op.replace(/^[htb]:/, '')); if (!o) continue; if (o === 'nothing') p *= 1 - w; else { const x = power(B, s, u, def, o, d, null); d += (x - d) * w; } }
    if (sick(u, 'Confused')) p *= .5;
    return Math.round(hit(S, u, def, d, fx.includes('flat'), B.turn === s ? B.turnNum : B.turnNum + 1, fx.includes('pierce')) * p);
  }
  /* Conditions: ?name:code. Returns the code when it should run, else ''. */
  function when(B, s, u, def, op) {
    const m = /^\?(!?)([^:]+):(.+)$/.exec(op); if (!m) return op;
    const S = B[s], F = B[other(s)], [, no, key, code] = m, n = parseInt(/\d+$/.exec(key)?.[0], 10) || 0, arg = key.split('_')[1] || '', names = S.bench.map(x => x.card.name.toLowerCase());
    const k = arg ? key.split('_')[0] : key.replace(/\d+$/, '');
    const ok = { meConfused: () => sick(u, 'Confused'), justEvolved: () => u.under.length > 0 && u.since === B.turnNum, hand: () => S.hand.length === n, benched: () => arg.split('&').every(x => names.includes(x)), behind: () => S.prizes.length > F.prizes.length, foePrize: () => F.prizes.length === n, foePrizeMax: () => F.prizes.length <= n, foeBenchMin: () => F.bench.length >= n,
      usedSup: () => !!S.supporterUsed, played: () => (S.supporterName || '').toLowerCase() === arg, deckMax: () => S.deck.length <= n, foeType: () => def.card.type === arg, foeStage: () => def.card.stage === 'Stage ' + n, foeAsleep: () => sick(def, 'Asleep'), foeEvo: () => !isBasic(def.card), foeBasic: () => isBasic(def.card),
      benchHurt: () => S.bench.some(x => x.dmg > 0), sameType: () => all(S).some(x => all(F).some(y => y.card.type === x.card.type)), sameEn: () => u.en.length === def.en.length, koLast: () => S.koAt === B.turnNum - 1 && (!arg || (S.koTypes || []).includes(arg)) }[k]?.();
    return !!ok !== !!no ? code : '';
  }
  // The strongest attack of the other Pokémon, for attacks that copy one.
  const copied = def => [def.card.m1, def.card.m2].filter(m => m && m.n && !/copy|opening/.test(fxOf(m))).sort((a, b) => b.d - a.d)[0];
  const castable = (S, n, el) => S.hand.filter(c => isEnergy(c) && energyOf(c) === el).slice(0, n).length;
  const teamEn = (S, n, el) => Math.min(n, all(S).reduce((k, x) => k + x.en.filter(e => e === el).length, 0));
  /* Damage after one code. flip is null when guessing (the average is used), else a function that says heads or tails. */
  function power(B, s, u, def, op, d, flip, notes = []) {
    const S = B[s], F = B[other(s)]; let m;
    if ((m = /^(coins(\d+)|streak)([*+])(\d+)$/.exec(op))) {
      let h = 0; if (!flip) h = m[2] ? m[2] / 2 : 1; else if (m[2]) { for (let i = 0; i < m[2]; i++) if (flip()) h++; } else while (h < 10 && flip()) h++;
      if (flip) notes.push(`${h}${m[2] ? ' of ' + m[2] : ''} heads`);
      return (m[3] === '+' ? d : 0) + h * m[4];
    }
    if ((m = /^\+(\d+)$/.exec(op))) return d + +m[1];
    if ((m = /^with(\d+)\|(.+)$/.exec(op))) return d + (S.bench.some(x => x.card.name.toLowerCase() === m[2].toLowerCase()) ? +m[1] : 0);
    if ((m = /^pick(\d+)$/.exec(op))) return d;
    if ((m = /^cast(\d+)x(\d+)\|(\w+)$/.exec(op))) return castable(S, +m[1], m[3]) * m[2];
    if ((m = /^burnTeam(\d+)x(\d+)\|(\w+)$/.exec(op))) return teamEn(S, +m[1], m[3]) * m[2];
    if ((m = /^selfHurt(\d+)x(\d+)$/.exec(op))) return selfHurt(u, +m[1]) * m[2];
    if ((m = /^gamble(\d+)$/.exec(op))) return d + (flip ? [S, F].filter(x => isEnergy(x.deck[0])).length : .5) * m[1];
    if ((m = /^named(\d+)\|(\w+)\|(.+)$/.exec(op))) return m[1] * (m[2] === 'bin' ? S.discard : all(S).map(x => x.card)).filter(c => c.name.toLowerCase() === m[3]).length;
    if ((m = /^each\.(\w+)([*+-])(\d+)$/.exec(op))) {
      const n = { myEn: () => u.en.length, foeEn: () => def.en.length, allEn: () => all(S).reduce((a, x) => a + x.en.length, 0), foeAllEn: () => all(F).reduce((a, x) => a + x.en.length, 0), bothEn: () => u.en.length + def.en.length, foeBench: () => F.bench.length, bench: () => S.bench.length, bothBench: () => S.bench.length + F.bench.length, mine: () => all(S).length, myHurt: () => u.dmg / 10, foeHurt: () => def.dmg / 10, lost: () => B.need - F.prizes.length, taken: () => B.need - S.prizes.length, foeHand: () => F.hand.length, hand: () => S.hand.length, binEn: () => S.discard.filter(isEnergy).length, binMon: () => S.discard.filter(isMon).length, foeRet: () => def.card.ret ?? 1, foeTr: () => F.hand.filter(isTrainer).length, myBasic: () => all(S).filter(x => isBasic(x.card)).length, myStage1: () => all(S).filter(x => x.card.stage === 'Stage 1').length, myHurtMons: () => all(S).filter(x => x.dmg > 0).length, foeAllHurt: () => all(F).reduce((a, x) => a + x.dmg / 10, 0) }[m[1]]?.() || 0;
      return m[2] === '*' ? n * m[3] : Math.max(0, d + (m[2] === '-' ? -1 : 1) * n * m[3]);
    }
    if ((m = /^if\.(\w+)\+(\d+)$/.exec(op))) {
      const ok = { hurt: () => u.dmg > 0, fresh: () => !u.dmg, foeHurt: () => def.dmg > 0, foeEx: () => isEx(def.card), foeBasic: () => isBasic(def.card), foeEvo: () => !isBasic(def.card), foeSick: () => !!def.status, foePoisoned: () => sick(def, 'Poisoned'), foeBurned: () => sick(def, 'Burned'), foeAsleep: () => sick(def, 'Asleep'), foeConfused: () => sick(def, 'Confused'), foeParalyzed: () => sick(def, 'Paralyzed'), sameHand: () => S.hand.length === F.hand.length, justEvolved: () => u.under.length > 0 && u.since === B.turnNum, hasEn: () => u.en.length > 0, moved: () => u.movedAt === B.turnNum }[m[1]]?.();
      return ok ? d + +m[2] : d;
    }
    return d;
  }
  // As many counters as it can take and still stand.
  const selfHurt = (u, n) => Math.max(0, Math.min(n, Math.ceil(hpLeft(u) / 10) - 1));
  function hit(S, u, def, d, flat, t = 0, pierce = false) {
    if (d <= 0) return 0;
    d += (S.bonus || 0) + (u.boostAt === t ? u.boost : 0) - (u.limpAt === t ? u.limp : 0);
    if (d <= 0) return 0;
    if (!flat && def.noWeakAt !== t && WEAK[def.card.type] === u.card.type) d *= 2;
    if (def.card.type === 'Dragon' && has(S, "Lillie's Clefairy ex")) d += 30;
    if (def.softAt === t) d += def.soft;
    if (pierce) return d;
    if (def.guardBasicAt === t && isBasic(u.card)) return 0;
    return Math.max(0, d - (def.guard || 0));
  }

  /* What can be done with a hand card now: {ok, why, need:'none'|'mine'|'foe'|'deck', targets} */
  function handUse(B, s, i) {
    const S = B[s], F = B[other(s)], c = S?.hand[i], no = why => ({ ok: false, why });
    if (!c || B.winner) return no('');
    if (B.phase === 'setup') return isBasic(c) ? (!S.active || S.bench.length < BENCH ? { ok: true, need: 'none', label: S.active ? 'To bench' : 'Start with this' } : no('Your bench is full.')) : no('Pick a Basic Pokémon first.');
    if (B.turn !== s || B.promote.length) return no('Wait for your turn.');
    const mine = f => [...(S.active && f(S.active) ? ['a'] : []), ...S.bench.map((u, k) => f(u) ? k : -1).filter(k => k >= 0)];
    if (isEnergy(c)) return S.energyUsed ? no('You already attached an Energy this turn.') : { ok: true, need: 'mine', targets: mine(() => true), label: 'Attach' };
    if (isBasic(c)) return S.bench.length < BENCH ? { ok: true, need: 'none', label: 'To bench' } : no('Your bench is full (5).');
    if (isMon(c)) {
      const named = mine(u => u.card.name === c.from);
      if (!named.length) return no(`Needs ${c.from || 'its earlier form'} in play.`);
      if (S.turns < 2) return no('You can evolve from your second turn.');
      const t = named.filter(k => at(S, k).since < B.turnNum);
      return t.length ? { ok: true, need: 'mine', targets: t, label: 'Evolve' } : no(`${c.from} was just played. Evolve it next turn.`);
    }
    if (c.stage !== 'Supporter' && S.noItemAt === B.turnNum) return no('No Items this turn.');
    if (c.stage === 'Supporter') {
      if (S.noSupAt === B.turnNum) return no('No Supporters this turn.');
      if (S.supporterUsed) return no('Only one Supporter each turn.');
      if (B.turnNum === 1) return no('No Supporter on the very first turn.');
      if (F.active?.card.name === 'Gengar ex') return no('Gengar ex blocks Supporters.');
    }
    const [fx] = trainerFx(c), label = 'Use';
    if (fx === 'heal30') { const t = mine(u => u.dmg > 0); return t.length ? { ok: true, need: 'mine', targets: t, label } : no('None of your Pokémon are hurt.'); }
    if (fx === 'switch') return S.bench.length ? { ok: true, need: 'mine', targets: S.bench.map((_, k) => k), label } : no('Your bench is empty.');
    if (fx === 'gust') return F.bench.length ? { ok: true, need: 'foe', targets: F.bench.map((_, k) => k), label } : no('The other bench is empty.');
    if (fx === 'nest') return S.bench.length >= BENCH ? no('Your bench is full (5).') : S.deck.some(isBasic) ? { ok: true, need: 'deck', pool: isBasic, label } : no('No Basic Pokémon left in your deck.');
    if (fx === 'ballSure') return S.deck.some(isMon) ? { ok: true, need: 'deck', pool: isMon, label } : no('No Pokémon left in your deck.');
    if (fx === 'ball') return S.deck.some(isMon) ? { ok: true, need: 'none', label } : no('No Pokémon left in your deck.');
    if (fx === 'findEnergy') return S.deck.some(isEnergy) ? { ok: true, need: 'deck', pool: isEnergy, label } : no('No Energy left in your deck.');
    if (fx === 'salvage2') return S.discard.some(isEnergy) ? { ok: true, need: 'none', label } : no('No Energy in your discard pile.');
    if (/^(draw|redraw)/.test(fx) && !S.deck.length) return no('Your deck is empty.');
    return { ok: true, need: 'none', label };
  }
  function attackUse(B, s, n) {
    const S = B[s], u = S?.active, m = u && (n === 2 ? u.card.m2 : u.card.m1);
    if (!m || !m.n || B.phase !== 'play' || B.turn !== s || B.promote.length) return { ok: false, why: '' };
    if (B.turnNum === 1) return { ok: false, why: 'No attack on the very first turn' };
    for (const x of ['Paralyzed', 'Asleep']) if (sick(u, x)) return { ok: false, why: x };
    if (u.lock && u.lock >= B.turnNum) return { ok: false, why: 'Can’t attack this turn' };
    if (u.lockOneAt === B.turnNum && u.lockOne === n) return { ok: false, why: `Can’t use ${m.n} this turn` };
    if (S.lowLockAt === B.turnNum && u.en.length <= S.lowLock) return { ok: false, why: `Needs more than ${S.lowLock} Energy this turn` };
    if (/(^|;)opening/.test(fxOf(m)) && !(B.first !== s && S.turns === 1)) return { ok: false, why: 'Only on your first turn, when you go second' };
    if (!canPay(u, m)) { const k = m.c + (u.taxA || 0) - u.en.length; return { ok: false, why: `Needs ${k} more Energy` }; }
    return { ok: true };
  }
  function retreatUse(B, s) {
    const S = B[s];
    if (B.phase !== 'play' || B.turn !== s || !S.active || B.promote.length) return { ok: false, why: '' };
    const cost = retreatCost(S);
    if (!S.bench.length) return { ok: false, why: 'Nobody on your bench', cost };
    if (S.retreated) return { ok: false, why: 'Once each turn', cost };
    if (S.active.trap >= B.turnNum) return { ok: false, why: 'Can’t retreat this turn', cost };
    if (/Paralyzed|Asleep/.test(S.active.status)) return { ok: false, why: S.active.status, cost };
    return S.active.en.length >= cost ? { ok: true, cost } : { ok: false, why: `Needs ${cost} Energy`, cost };
  }

  function swapIn(S, k, turn) { const old = S.active; S.active = S.bench[k]; S.bench[k] = old; if (turn) S.active.movedAt = turn; if (old) Object.assign(old, { status: '', trap: 0, guard: 0, lock: 0, taxA: 0, taxR: 0, ...CALM }); }
  const dropUnit = (S, u) => { S.discard.push(u.card, ...u.under, ...u.en.map(e => BY['en-' + e.toLowerCase()] || BY['en-fire'])); };

  /* Knock-outs on both sides: discard, take prizes, then ask for a new Active Pokémon. */
  function settle(B, attacker) {
    for (const s of [other(attacker), attacker]) {
      const S = B[s], O = B[other(s)];
      const out = all(S).filter(u => hpLeft(u) <= 0);
      for (const u of out) {
        dropUnit(S, u);
        if (S.active === u) S.active = null; else S.bench.splice(S.bench.indexOf(u), 1);
        if (s !== attacker) { if (S.koAt !== B.turnNum) S.koTypes = []; S.koAt = B.turnNum; S.koTypes.push(u.card.type); }
        const k = Math.min((isEx(u.card) ? 2 : 1) + (u.prizeUp || 0), O.prizes.length);
        O.hand.push(...O.prizes.splice(0, k));
        say(B, `${u.card.name} is knocked out. ${k} prize${k === 1 ? '' : 's'} taken.`);
        (B.fx ||= {}).ko = s;
      }
    }
    for (const s of [attacker, other(attacker)]) if (!B[s].prizes.length) return win(B, s, 'All prize cards taken.');
    for (const s of [attacker, other(attacker)]) if (!all(B[other(s)]).length) return win(B, s, 'No Pokémon left on the other side.');
    B.promote = ['p1', 'p2'].filter(s => !B[s].active);
    if (B.auto) for (const s of [...B.promote]) promoteTo(B, s, strongest(B, s));
  }
  function promoteTo(B, s, k) { const S = B[s]; S.active = S.bench.splice(k, 1)[0]; B.promote = B.promote.filter(x => x !== s); say(B, `${S.active.card.name} comes out to fight.`); }
  function strongest(B, s) {
    const F = B[other(s)].active; let top = 0, score = -1e9;
    B[s].bench.forEach((u, k) => { const ready = [u.card.m1, u.card.m2].filter(m => canPay(u, m)).reduce((d, m) => Math.max(d, estimate(B, s, u, m, F || u)), 0); const v = ready * 2 + hpLeft(u) + u.en.length * 25 + best(u.card) * .3 - (F && WEAK[u.card.type] === F.card.type ? 60 : 0); if (v > score) { score = v; top = k; } });
    return top;
  }
  function checkup(B, rnd) {
    for (const s of ['p1', 'p2']) {
      const u = B[s].active; if (!u) continue;
      if (sick(u, 'Poisoned')) { u.dmg += 10; say(B, `${u.card.name} takes 10 from Poison.`); }
      if (sick(u, 'Burned')) { u.dmg += 20; const ok = toss(B, rnd); if (ok) cure(u, 'Burned'); say(B, `${u.card.name} takes 20 from Burn${ok ? ' and is cured' : ''}.`); }
      if (sick(u, 'Asleep')) { const ok = toss(B, rnd); if (ok) cure(u, 'Asleep'); say(B, `${u.card.name} ${ok ? 'woke up' : 'is still asleep'}.`); }
      if (sick(u, 'Paralyzed') && B.turn === s) cure(u, 'Paralyzed');
    }
  }
  // "At the end of your opponent's next turn, put damage counters on it."
  function settleDoom(B, s) { const u = B[s].active; if (B.winner || !u || u.doomAt !== B.turnNum) return; u.dmg += u.doom; say(B, `${u.card.name} takes ${u.doom}.`); const wait = [...B.promote]; settle(B, s); B.promote = [...new Set([...wait, ...B.promote])].filter(x => !B[x].active); }
  function endTurn(B, rnd) {
    const s = B.turn;
    checkup(B, rnd); settle(B, s); settleDoom(B, s);
    all(B[s]).forEach(u => { u.trap = 0; u.taxA = 0; u.taxR = 0; });
    // "Next turn" protection ends when the other player's turn is over.
    all(B[other(s)]).forEach(u => { u.guard = 0; });
    if (B.winner) return;
    if (B.promote.length) B.next = other(s); else begin(B, other(s));
  }

  function attack(B, s, n, rnd) {
    const S = B[s], F = B[other(s)], u = S.active, def = F.active; let m = n === 2 ? u.card.m2 : u.card.m1, fx = fxOf(m); const num = parseInt(fx.replace(/^\D+/, ''), 10) || 0;
    const coin = () => toss(B, rnd, S.jinxAt === B.turnNum);
    if (/(^|:)copy$/.test(fx)) { const x = copied(def), hit = fx === 'copy' || coin(); m = { n: m.n, c: m.c, d: hit && x ? x.d : 0 }; fx = hit && x ? fxOf(x) : ''; }
    let d = m.d, note = '', ops = [];
    if (sick(u, 'Confused') && !coin()) {
      u.dmg += 30; show(B, { kind: 'attack', by: s, name: 'Confused!', dmg: 0, weak: false, type: u.card.type });
      say(B, `${u.card.name} is Confused (tails): the attack failed and it took 30 itself.`); return finish(B, s, rnd);
    }
    if (u.dazeAt === B.turnNum) for (let i = 0; i < u.daze; i++) if (!coin()) { show(B, { kind: 'attack', by: s, name: 'Missed!', dmg: 0, weak: false, type: u.card.type }); say(B, `${u.card.name} flipped tails, so the attack didn’t happen.`); return finish(B, s, rnd); }
    if (fx === 'bench30') d = Math.max(30, S.bench.length * 30);
    else if (fx === 'extra50') d += u.en.length >= 5 ? 60 : 0;
    else if (/^flip4x/.test(fx)) { let h = 0; for (let i = 0; i < 4; i++) if (coin()) h++; d = h * (fx === 'flip4x50' ? 50 : 40); note = `${h} of 4 heads`; }
    else if (fx === 'flipStreak' || fx === 'streak40') { let h = 0; while (h < 6 && coin()) h++; d = h * (fx === 'streak40' ? 40 : 20); note = `${h} heads`; }
    else if (fx === 'coin60') { const h = coin(); d += h ? 60 : 0; note = h ? 'heads' : 'tails'; }
    else if (fx === 'hurt100') d += u.dmg > 0 ? 100 : 0;
    else if (fx === 'foeBench30') d += F.bench.length * 30;
    else if (fx === 'cannons') { let k = 0; for (let i = S.hand.length - 1; i >= 0 && k < 2; i--) if (isEnergy(S.hand[i])) { S.discard.push(S.hand.splice(i, 1)[0]); k++; } d = 140 * k; note = `${k} Energy discarded`; }
    else {
      const notes = []; let first = null, second = null;
      const flip = () => { if (first === null) { first = coin(); notes.push(first ? 'heads' : 'tails'); } return first; }, both = () => { if (second === null) { const a = coin(), b = coin(); second = a && b; notes.push(`${a + b} of 2 heads`); } return second; };
      for (const op of fx.split(';')) if (!op) continue; else if (op[1] !== ':' || (op[0] === 'h' ? flip() : op[0] === 't' ? !flip() : both())) ops.push(op.replace(/^[htb]:/, ''));
      ops = ops.map(op => when(B, s, u, def, op)).filter(Boolean);
      if (ops.includes('nothing')) { d = 0; ops = []; }
      for (const op of ops) d = power(B, s, u, def, op, d, coin, notes);
      const may = ops.map(o => /^may(Away|Pay)(\d+)$/.exec(o)).find(Boolean), T = B.turnNum, fl = ops.includes('flat');
      if (may && (may[1] === 'Pay' || S.bench.length) && hit(S, u, def, d, fl, T) < hpLeft(def) && hit(S, u, def, d + +may[2], fl, T) >= hpLeft(def)) { d += +may[2]; ops.push(may[1] === 'Pay' ? 'takeEn9' : 'awaySelf'); }
      note = notes.join(', ');
    }
    const flat = ops.includes('flat'), weak = d > 0 && !flat && def.noWeakAt !== B.turnNum && WEAK[def.card.type] === u.card.type;
    d = hit(S, u, def, d, flat, B.turnNum, ops.includes('pierce'));
    if (def.card.name === 'Pikachu ex' && def.dmg === 0 && d >= def.card.hp) d = def.card.hp - 10;
    def.dmg += d;
    const extra = [];
    if (d > 0 && def.thornAt === B.turnNum) { const n = Math.min(d, def.thorn); u.dmg += def.thorn > 999 ? n : def.thorn; extra.push(`took ${def.thorn > 999 ? n : def.thorn} back`); }
    const bin = (side, list) => { for (const e of list) side.discard.push(BY['en-' + e.toLowerCase()] || BY['en-fire']); return list.length; };
    const fall = x => { hurtWith(def, x); extra.push(`${def.card.name} is ${x}`); }, take = (n, pool) => { let k = 0; while (k < n) { const i = wanted(B, s, pool); if (i < 0) break; S.hand.push(S.deck.splice(i, 1)[0]); k++; } if (k) shuffle(S.deck, rnd); return k; };
    if (fx === 'burn' || fx === 'para' || fx === 'zapFlip' || fx === 'guardFlip') {
      const h = coin(); note = h ? 'heads' : 'tails'; ops = h ? [{ burn: 'st.Burned', para: 'st.Paralyzed', zapFlip: 'zap1', guardFlip: 'guard9999' }[fx]] : [];
    } else if (!ops.length && fx && !fx.includes(';') && !fx.includes(':')) ops = [fx];
    for (const op of ops) {
      const num = parseInt(/\d+/.exec(op)?.[0], 10) || 0; let x;
      if (op === 'burnSure') fall('Burned'); else if (op === 'poison') fall('Poisoned');
      else if (op.startsWith('st.')) fall(op.slice(3));
      else if (op.startsWith('me.')) { hurtWith(u, op.slice(3)); extra.push(`${u.card.name} is ${op.slice(3)}`); }
      else if (op === 'discardAll') bin(S, u.en.splice(0));
      else if (/^discard\d/.test(op)) bin(S, u.en.splice(-num));
      else if (op === 'zapWater') { const i = def.en.indexOf('Water'); if (i >= 0) { bin(F, def.en.splice(i, 1)); extra.push('1 Water Energy discarded'); } }
      else if (/^zap\d/.test(op)) { const n = bin(F, def.en.splice(-num)); if (n) extra.push(`${n} Energy discarded`); }
      else if (more(B, s, u, def, op, num, extra, rnd)) continue;
      else if (/^heal/.test(op)) { const n = Math.min(u.dmg, num); u.dmg -= n; extra.push(`healed ${n}`); }
      else if (op === 'drain') { const n = Math.min(u.dmg, d); u.dmg -= n; extra.push(`healed ${n}`); }
      else if (/^cureAll/.test(op)) { all(S).forEach(y => { y.dmg = Math.max(0, y.dmg - num); }); extra.push('healed its team'); }
      else if (/^cureOne/.test(op)) { const y = all(S).sort((a, b) => b.dmg - a.dmg)[0]; y.dmg = Math.max(0, y.dmg - num); extra.push(`healed ${y.card.name}`); }
      else if (/^recoil/.test(op)) { u.dmg += num; extra.push(`took ${num} itself`); }
      else if (/^guard/.test(op)) { u.guard = num; extra.push(num > 999 ? 'safe next turn' : `takes ${num} less next turn`); }
      else if (op === 'trap') { def.trap = B.turnNum + 1; extra.push(`${def.card.name} can’t retreat next turn`); }
      else if (op === 'stun') { def.lock = B.turnNum + 1; extra.push(`${def.card.name} can’t attack next turn`); }
      else if (op === 'restOne') { u.lockOne = n; u.lockOneAt = B.turnNum + 2; extra.push(`it can’t use ${m.n} next turn`); }
      else if (op === 'rest') { u.lock = B.turnNum + 2; extra.push('it must rest next turn'); }
      else if (op === 'taxA1') { def.taxA = 1; extra.push(`${def.card.name} needs 1 more Energy to attack`); }
      else if (op === 'taxR1') { def.taxR = 1; extra.push(`${def.card.name} needs 1 more Energy to retreat`); }
      else if (/^mill/.test(op)) F.discard.push(...F.deck.splice(0, num));
      else if (/^milk/.test(op)) S.discard.push(...S.deck.splice(0, num));
      else if (/^rip/.test(op)) for (let i = 0; i < num && F.hand.length; i++) F.discard.push(F.hand.splice(Math.floor(rnd() * F.hand.length), 1)[0]);
      else if (/^charge/.test(op)) { let n = 0; for (let k = 0; k < (num || 1); k++) { const i = S.deck.findIndex(isEnergy); if (i < 0) break; u.en.push(energyOf(S.deck.splice(i, 1)[0])); n++; } if (n) { shuffle(S.deck, rnd); extra.push(`gained ${n} Energy`); } }
      else if (/^revive/.test(op)) { let n = 0; const only = /^reviveFire/.test(op); for (let i = S.discard.length - 1; i >= 0 && n < num; i--) if (isEnergy(S.discard[i]) && (!only || energyOf(S.discard[i]) === 'Fire')) { u.en.push(energyOf(S.discard.splice(i, 1)[0])); n++; } extra.push(`gained ${n} Energy`); }
      else if (/^give/.test(op)) { let n = 0; for (let i = S.hand.length - 1; i >= 0 && n < num; i--) if (isEnergy(S.hand[i])) { u.en.push(energyOf(S.hand.splice(i, 1)[0])); n++; } extra.push(`gained ${n} Energy`); }
      else if (/^salvage/.test(op)) extra.push(`took back ${salvage(S, num)} Energy`);
      else if (/^findmon/.test(op)) extra.push(`took ${take(num, isMon)} Pokémon from the deck`);
      else if (/^findEn/.test(op)) extra.push(`took ${take(num, isEnergy)} Energy from the deck`);
      else if (/^seek/.test(op)) extra.push(`took ${take(num, () => true)} from the deck`);
      else if (/^nest/.test(op)) { let n = 0; while (n < num && S.bench.length < BENCH) { const i = wanted(B, s, isBasic); if (i < 0) break; S.bench.push(unit(S.deck.splice(i, 1)[0], B.turnNum)); n++; } shuffle(S.deck, rnd); extra.push(`${n} joined the bench`); }
      else if (/^drawTo/.test(op)) extra.push(`drew ${draw(S, Math.max(0, num - S.hand.length))}`);
      else if (/^draw/.test(op)) extra.push(`drew ${draw(S, num)}`);
      else if (/^spread/.test(op)) { F.bench.forEach(t => { t.dmg += num; }); if (F.bench.length) extra.push(`${num} to each on the bench`); }
      else if (/^sweep/.test(op)) all(F).forEach(t => { t.dmg += num; });
      else if (/^mybench/.test(op)) S.bench.forEach(t => { t.dmg += num; });
      else if (op === 'snipeHurt90') { const t = F.bench.filter(y => y.dmg > 0).sort((a, b) => hpLeft(a) - hpLeft(b))[0]; if (t) { t.dmg += 90; extra.push(`90 to ${t.card.name}`); } }
      else if ((x = /^snipe(?:(\d)x)?(\d+)$/.exec(op))) [...F.bench].sort((a, b) => hpLeft(a) - hpLeft(b)).slice(0, x[1] || 1).forEach(t => { t.dmg += +x[2]; extra.push(`${x[2]} to ${t.card.name}`); });
      else if ((x = /^pick(\d)x(\d+)$/.exec(op))) [def, ...[...F.bench].sort((a, b) => hpLeft(a) - hpLeft(b))].slice(0, x[1]).forEach(t => { t.dmg += +x[2]; extra.push(`${x[2]} to ${t.card.name}`); });
      else if (/^pick/.test(op)) { const list = all(F), t = list.filter(y => hpLeft(y) <= num).sort((a, b) => isEx(b.card) - isEx(a.card))[0] || def; t.dmg += num; extra.push(`${num} to ${t.card.name}`); }
      else if (op === 'hop' && S.bench.length && hpLeft(u) > 0) { swapIn(S, strongest(B, s), B.turnNum); extra.push(`${S.active.card.name} comes out`); }
      else if (op === 'push' && F.bench.length && hpLeft(def) > 0) { swapIn(F, strongest(B, other(s))); extra.push(`${F.active.card.name} comes out`); }
    }
    show(B, { kind: 'attack', by: s, name: m.n, dmg: d, weak, type: u.card.type });
    say(B, `${u.card.name} used ${m.n}${d ? ` for ${d}` : ''}${weak ? ' (weakness ×2)' : ''}${note ? ` (${note})` : ''}${extra.length ? ', ' + extra.join(', ') : ''}.`);
    finish(B, s, rnd);
  }
  /* Everything a Pokémon holds, for effects that move it whole. */
  const unpile = u => [u.card, ...u.under, ...u.en.map(e => BY['en-' + e.toLowerCase()] || BY['en-fire'])];
  function leave(S, u) { if (S.active === u) S.active = null; else S.bench.splice(S.bench.indexOf(u), 1); }
  const weakest = list => [...list].sort((a, b) => hpLeft(a) - hpLeft(b));
  /* Effects of the printed words above. Returns true when the code was one of these. */
  function more(B, s, u, def, op, num, extra, rnd) {
    const S = B[s], F = B[other(s)], T = B.turnNum, arg = op.split('|')[1] || '', key = op.replace(/[\d|].*$/, ''), card = e => BY['en-' + e.toLowerCase()] || BY['en-fire'];
    const pal = () => [...S.bench].sort((a, b) => best(b.card) - best(a.card))[0];
    const need = x => Math.max(0, ...[x.card.m1, x.card.m2].filter(Boolean).map(m => m.c)) - x.en.length;
    const grab = (from, n, ok) => { let k = 0; for (let i = from.length - 1; i >= 0 && k < n; i--) if (ok(from[i])) { S.hand.push(from.splice(i, 1)[0]); k++; } return k; };
    const item = c => isTrainer(c) && c.stage !== 'Supporter', sup = c => isTrainer(c) && c.stage === 'Supporter';
    const run = {
      dot() { def.dmg += num; extra.push(`${num} more on ${def.card.name}`); }, dotHand() { const n = num * S.hand.length; def.dmg += n; extra.push(`${n} on ${def.card.name}`); },
      ok() {}, pierce() {}, opening() {}, copy() {}, mayAway() {}, mayPay() {},
      cureSelf() { u.status = ''; }, koFoe() { def.dmg = Math.max(def.dmg, def.card.hp || 60); extra.push(`${def.card.name} is knocked out`); }, koMe() { u.dmg = Math.max(u.dmg, u.card.hp || 60); },
      koBench() { const x = F.bench.filter(y => isBasic(y.card)).sort((a, b) => isEx(b.card) - isEx(a.card) || hpLeft(b) - hpLeft(a))[0]; if (x) { x.dmg = Math.max(x.dmg, x.card.hp || 60); extra.push(`${x.card.name} is knocked out`); } },
      binBlast() { const hits = S.discard.filter(c => isEnergy(c) && energyOf(c) === arg); if (!hits.length) return; S.discard = S.discard.filter(c => !hits.includes(c)); S.deck.push(...hits); shuffle(S.deck, rnd); const n = num * hits.length, x = all(F).filter(y => hpLeft(y) <= n).sort((a, b) => isEx(b.card) - isEx(a.card))[0] || def; x.dmg += n; extra.push(`${n} to ${x.card.name}`); },
      gamble() { for (const x of [S, F]) x.discard.push(...x.deck.splice(0, 1)); },
      cast() { let k = 0; for (let i = S.hand.length - 1; i >= 0 && k < num; i--) if (isEnergy(S.hand[i]) && energyOf(S.hand[i]) === arg) { S.discard.push(S.hand.splice(i, 1)[0]); k++; } extra.push(`${k} Energy discarded`); },
      burnTeam() { let k = 0; for (const x of [...S.bench, u]) for (let i = x.en.length - 1; i >= 0 && k < num; i--) if (x.en[i] === arg) { S.discard.push(card(x.en.splice(i, 1)[0])); k++; } extra.push(`${k} Energy discarded`); },
      selfHurt() { const n = selfHurt(u, num) * 10; u.dmg += n; extra.push(`took ${n} itself`); },
      flood() { let k = 0; for (let i = Math.min(num, S.deck.length) - 1; i >= 0 && S.bench.length < BENCH; i--) if (isBasic(S.deck[i])) { S.bench.push(unit(S.deck.splice(i, 1)[0], T)); k++; } shuffle(S.deck, rnd); extra.push(`${k} joined the bench`); },
      nestName() { let k = 0; while (k < num && S.bench.length < BENCH) { const i = S.deck.findIndex(c => isBasic(c) && c.name.toLowerCase() === arg); if (i < 0) break; S.bench.push(unit(S.deck.splice(i, 1)[0], T)); k++; } shuffle(S.deck, rnd); extra.push(`${k} joined the bench`); },
      luckyDraw() { let k = 0; while (k < 10 && toss(B, rnd, S.jinxAt === T)) k++; extra.push(`drew ${draw(S, k)}`); },
      tuck() { for (let i = 0; i < num && F.hand.length; i++) F.deck.push(F.hand.splice(Math.floor(rnd() * F.hand.length), 1)[0]); shuffle(F.deck, rnd); extra.push('hand cards went back to the deck'); },
      peek() { extra.push(`their hand: ${F.hand.map(c => c.name).join(', ') || 'empty'}`); },
      ripBest() { const v = c => sup(c) ? 300 : isTrainer(c) ? 150 : isMon(c) ? best(c) : 5, x = [...F.hand].sort((a, b) => v(b) - v(a))[0]; if (x) { F.discard.push(F.hand.splice(F.hand.indexOf(x), 1)[0]); extra.push(`${x.name} discarded`); } },
      ripItems() { const x = F.hand.filter(item); F.hand = F.hand.filter(c => !item(c)); F.discard.push(...x); extra.push(`${x.length} discarded`); },
      sinkSup() { const i = F.hand.findIndex(sup); if (i >= 0) { const x = F.hand.splice(i, 1)[0]; F.deck.push(x); extra.push(`${x.name} went under the deck`); } },
      giveAll() { let k = 0; for (let i = S.hand.length - 1; i >= 0; i--) if (isEnergy(S.hand[i])) { const x = [u, ...S.bench].find(y => need(y) > 0) || u; x.en.push(energyOf(S.hand.splice(i, 1)[0])); k++; } extra.push(`attached ${k} Energy`); },
      moveEn() { const x = pal(); if (x) { const e = u.en.splice(-num); x.en.push(...e); extra.push(`moved ${e.length} Energy to ${x.card.name}`); } },
      shiftEn() { const x = weakest(F.bench)[0]; if (x && def.en.length) { x.en.push(def.en.pop()); extra.push(`moved 1 Energy to ${x.card.name}`); } },
      bounceEn() { const e = def.en.splice(-num); F.hand.push(...e.map(card)); if (e.length) extra.push(`${e.length} Energy went back to the hand`); },
      takeEn() { const e = u.en.splice(-num); S.hand.push(...e.map(card)); extra.push(`took back ${e.length} Energy`); },
      boost() { u.boost = num; u.boostAt = T + 2; extra.push(`+${num} damage next turn`); }, soft() { def.soft = num; def.softAt = T + 2; extra.push(`${def.card.name} takes ${num} more next turn`); },
      noWeak() { u.noWeakAt = T + 1; extra.push('no weakness next turn'); }, guardBasic() { u.guardBasicAt = T + 1; extra.push('safe from Basic Pokémon next turn'); },
      daze() { def.daze = num; def.dazeAt = T + 1; extra.push(`${def.card.name} must flip heads to attack`); }, limp() { def.limp = num; def.limpAt = T + 1; extra.push(`${def.card.name} does ${num} less next turn`); },
      thorn() { u.thorn = num; u.thornAt = T + 1; extra.push('hits back next turn'); }, doom() { def.doom = num; def.doomAt = T + 1; extra.push(`${def.card.name} takes ${num} after its next turn`); },
      noItem() { F.noItemAt = T + 1; extra.push('no Items next turn'); }, noSup() { F.noSupAt = T + 1; extra.push('no Supporters next turn'); }, jinx() { F.jinxAt = T + 1; extra.push('their coins are tails next turn'); }, lowLock() { F.lowLock = num; F.lowLockAt = T + 1; extra.push(`Pokémon with ${num} or less Energy can’t attack next turn`); },
      backPokemon() { extra.push(`took back ${grab(S.discard, num, isMon)} Pokémon`); }, backSupporter() { extra.push(`took back ${grab(S.discard, num, sup)} card`); }, backItem() { extra.push(`took back ${grab(S.discard, num, item)} Item`); }, backTrainer() { extra.push(`took back ${grab(S.discard, num, isTrainer)} card`); },
      findSup() { extra.push(`took ${grab(S.deck, 1, sup)} Supporter from the deck`); shuffle(S.deck, rnd); },
      scatter() { let left = num; for (const x of weakest(F.bench)) { const n = Math.min(left, Math.ceil(hpLeft(x) / 10) * 10); x.dmg += n; left -= n; } if (F.bench.length) extra.push(`${num - left} spread on the bench`); },
      benchTo() { F.bench.forEach(x => { x.dmg = Math.max(x.dmg, (x.card.hp || 60) - num); }); if (F.bench.length) extra.push(`bench down to ${num} HP`); }, foeTo() { def.dmg = Math.max(def.dmg, (def.card.hp || 60) - num); extra.push(`${def.card.name} is down to ${hpLeft(def)} HP`); },
      devolve() { const x = def.under.length && hpLeft(def) > 0 ? def : F.bench.find(y => y.under.length); if (!x) return; F.hand.push(x.card); const was = x.card.name; x.card = x.under.pop(); Object.assign(x, { status: '', since: T, ...CALM }); extra.push(`${was} went back to ${x.card.name}`); },
      awayPal() { const x = [...S.bench].sort((a, b) => b.dmg - a.dmg)[0]; if (x) { leave(S, x); S.deck.push(...unpile(x)); shuffle(S.deck, rnd); extra.push(`${x.card.name} went back to the deck`); } },
      awayFoe() { const x = [...F.bench].sort((a, b) => b.en.length - a.en.length || best(b.card) - best(a.card))[0]; if (x) { leave(F, x); F.deck.push(...unpile(x)); shuffle(F.deck, rnd); extra.push(`${x.card.name} went back to the deck`); } },
      maySelf() { if (S.bench.length && u.dmg * 2 >= (u.card.hp || 60)) run.awaySelf(); },
      awaySelf() { if (hpLeft(u) <= 0) return; leave(S, u); S.deck.push(...unpile(u)); shuffle(S.deck, rnd); extra.push('went back to the deck'); }, homeSelf() { if (hpLeft(u) <= 0) return; leave(S, u); S.hand.push(...unpile(u)); extra.push('went back to the hand'); },
      prize() { if (hpLeft(def) <= 0) { def.prizeUp = num; } }
    };
    if (op.startsWith('newSt.')) { const x = F.active; if (x && x !== def) { hurtWith(x, op.slice(6)); extra.push(`${x.card.name} is ${op.slice(6)}`); } return true; }
    if (!Object.hasOwn(run, key)) return false;
    run[key](); return true;
  }
  function finish(B, s, rnd) {
    const S = B[s], F = B[other(s)];
    settle(B, s);
    if (!B.winner) {
      // Poison and burn are counted after the attack, before the other player starts.
      const wait = [...B.promote]; checkup(B, rnd); const p = B.promote; settle(B, s); B.promote = [...new Set([...wait, ...p, ...B.promote])].filter(x => !B[x].active);
      settleDoom(B, s);
      all(S).forEach(x => { if (x.trap <= B.turnNum) x.trap = 0; x.taxA = 0; x.taxR = 0; }); all(F).forEach(x => { x.guard = 0; });
      if (!B.winner) { if (B.promote.length) B.next = other(s); else begin(B, other(s)); }
    }
  }
  function salvage(S, n) { let k = 0; for (let i = S.discard.length - 1; i >= 0 && k < n; i--) if (isEnergy(S.discard[i])) { S.hand.push(S.discard.splice(i, 1)[0]); k++; } return k; }

  /* Do one thing. Returns '' when done, or the reason it is not allowed. */
  function act(B, s, a, rnd = Math.random) {
    B.flips = []; B.flipWhy = '';
    const err = move(B, s, a, rnd);
    if (B.flips.length) B.flipId = (B.flipId || 0) + 1;
    return err;
  }
  function move(B, s, a, rnd) {
    const S = B[s], F = B[other(s)];
    if (B.winner) return 'The match is over.';
    if (a.t === 'promote') {
      if (!B.promote.includes(s) || !S.bench[a.to]) return 'Pick a Pokémon from your bench.';
      promoteTo(B, s, a.to);
      if (!B.promote.length && B.next) { const n = B.next; B.next = ''; begin(B, n); }
      return '';
    }
    if (B.promote.length) return 'Waiting for a new Active Pokémon.';
    if (a.t === 'ready') { if (B.phase !== 'setup' || !S.active) return 'Pick your Active Pokémon first.'; autoSetup(B, other(s)); start(B, rnd); return ''; }
    if (a.t === 'end') { if (B.turn !== s || B.phase !== 'play') return 'Not your turn.'; endTurn(B, rnd); return ''; }
    if (a.t === 'attack') { const u = attackUse(B, s, a.n); if (!u.ok) return u.why || 'Not now.'; attack(B, s, a.n, rnd); return ''; }
    if (a.t === 'retreat') {
      const u = retreatUse(B, s); if (!u.ok) return u.why || 'Not now.'; if (!S.bench[a.to]) return 'Pick a Pokémon from your bench.';
      const name = S.active.card.name; S.active.en.splice(-u.cost, u.cost).forEach(e => S.discard.push(BY['en-' + e.toLowerCase()] || BY['en-fire']));
      swapIn(S, a.to, B.turnNum); S.retreated = true; show(B, { kind: 'move', by: s }); say(B, `${name} went back. ${S.active.card.name} comes out.`); return '';
    }
    if (a.t === 'psy') { if (S.psyUsed || B.turn !== s || !has(S, 'Gardevoir')) return 'Not now.'; const i = S.discard.findIndex(isEnergy); if (i < 0) return 'No Energy in your discard pile.'; S.active.en.push(energyOf(S.discard.splice(i, 1)[0])); S.psyUsed = true; show(B, { kind: 'energy', by: s, to: 'a' }); say(B, `Gardevoir gave ${S.active.card.name} an Energy.`); return ''; }
    if (a.t !== 'hand') return 'Unknown move.';
    const use = handUse(B, s, a.h), c = S.hand[a.h];
    if (!use.ok) return use.why || 'Not now.';
    if ((use.need === 'mine' || use.need === 'foe') && !use.targets.includes(a.to)) return 'Pick a highlighted Pokémon.';
    const pickAt = use.need === 'deck' ? S.deck.findIndex(x => x.id === a.pick && use.pool(x)) : -1;
    if (use.need === 'deck' && pickAt < 0) return 'Pick a card.';
    S.hand.splice(a.h, 1);
    if (isEnergy(c)) { const u = at(S, a.to); u.en.push(energyOf(c)); S.energyUsed = true; show(B, { kind: 'energy', by: s, to: a.to }); say(B, `${c.name} attached to ${u.card.name}.`); return ''; }
    if (isBasic(c)) {
      const u = unit(c, B.turnNum);
      if (B.phase === 'setup' && !S.active) S.active = u; else S.bench.push(u);
      show(B, { kind: 'play', by: s }); if (B.phase !== 'setup') say(B, `${c.name} joins the bench.`); return '';
    }
    if (isMon(c)) { const u = at(S, a.to); say(B, `${u.card.name} evolved into ${c.name}!`); u.under.push(u.card); u.card = c; Object.assign(u, { since: B.turnNum, status: '', trap: 0, guard: 0, lock: 0, taxA: 0, taxR: 0, ...CALM }); show(B, { kind: 'evolve', by: s, to: a.to }); return ''; }
    if (c.stage === 'Supporter') { S.supporterUsed = true; S.supporterName = c.name; }
    const [fx] = trainerFx(c); let text = `${c.name}: `;
    if (fx === 'draw7') { S.discard.push(...S.hand.splice(0)); text += `drew ${draw(S, 7)} new cards.`; }
    else if (fx === 'redraw5') { S.deck.push(...S.hand.splice(0)); shuffle(S.deck, rnd); text += `drew ${draw(S, 5)} new cards.`; }
    else if (/^draw/.test(fx)) text += `drew ${draw(S, Number(fx.slice(4)))}.`;
    else if (fx === 'heal30') { const u = at(S, a.to); u.dmg = Math.max(0, u.dmg - 30); text += `healed ${u.card.name}.`; }
    else if (fx === 'switch') { swapIn(S, a.to, B.turnNum); text += `${S.active.card.name} comes out.`; }
    else if (fx === 'gust') { swapIn(F, a.to); text += `${F.active.card.name} has to fight.`; }
    else if (fx === 'nest') { const x = S.deck.splice(pickAt, 1)[0]; S.bench.push(unit(x, B.turnNum)); shuffle(S.deck, rnd); text += `${x.name} joins the bench.`; }
    else if (fx === 'ball' || fx === 'ballSure') {
      if (fx === 'ball' && !toss(B, rnd)) text += 'tails, nothing found.';
      else { let i = pickAt; if (i < 0) i = wanted(B, s, isMon); const x = S.deck.splice(i, 1)[0]; S.hand.push(x); shuffle(S.deck, rnd); text += `${fx === 'ball' ? 'heads! ' : ''}found ${x.name}.`; }
    } else if (fx === 'findEnergy') { S.hand.push(S.deck.splice(pickAt, 1)[0]); shuffle(S.deck, rnd); text += 'found an Energy.'; }
    else if (fx === 'salvage2') text += `took back ${salvage(S, 2)} Energy.`;
    else if (fx === 'dmg20') { S.bonus += 20; text += '+20 damage this turn.'; }
    S.discard.push(c);
    show(B, { kind: 'trainer', by: s, card: c.id }); say(B, text);
    return '';
  }
  // The most useful Pokémon in the deck: an evolution that fits something in play, else a Basic.
  function wanted(B, s, pool) {
    const S = B[s]; let top = -1, score = -1;
    S.deck.forEach((c, i) => { if (!pool(c)) return; const evo = c.from && all(S).some(u => u.card.name === c.from) && !S.hand.some(h => h.name === c.name); const v = (evo ? 1000 : isBasic(c) ? (S.bench.length < 3 ? 1200 : 300) : 10) + best(c); if (v > score) { score = v; top = i; } });
    return top;
  }

  /* ---------- Computer player ----------
     easy: plays cards but often misses the good move. normal: sensible. hard: also looks for knock-outs,
     drags weak Pokémon out, saves its own, and builds the next attacker. */
  function botMove(B, s, level = 'normal', rnd = Math.random) {
    const S = B[s], F = B[other(s)], hard = level === 'hard', easy = level === 'easy';
    if (B.promote.includes(s)) return { t: 'promote', to: easy ? 0 : strongest(B, s) };
    const u = S.active, foe = F.active, uses = S.hand.map((c, i) => ({ c, i, ...handUse(B, s, i) })).filter(x => x.ok);
    const by = fx => uses.find(x => isTrainer(x.c) && trainerFx(x.c)[0] === fx);
    const moves = [1, 2].filter(n => attackUse(B, s, n).ok).map(n => { const m = n === 2 ? u.card.m2 : u.card.m1; return { n, m, d: estimate(B, s, u, m, foe) }; });
    const cost = m => { const x = fxOf(m), r = /recoil(\d+)/.exec(x); return (/discard/.test(x) ? 25 : 0) + (r ? (hpLeft(u) <= +r[1] ? 200 : 20) : 0) + (/rest|me\./.test(x) ? 20 : 0); };
    const value = x => { const k = x.d >= hpLeft(foe); return (k ? 1000 : Math.min(x.d, hpLeft(foe))) - cost(x.m) + (/poison|burnSure|charge|salvage|guard|findmon|revive|st\.|trap|stun|seek|spread|snipe|koFoe|koBench|scatter|benchTo|foeTo|daze|noItem|noSup|back|doom|giveAll|flood|binBlast/.test(fxOf(x.m)) ? 15 : 0); };
    const top = moves.sort((a, b) => value(b) - value(a))[0];
    if (easy && rnd() < .28) return top ? { t: 'attack', n: moves[Math.floor(rnd() * moves.length)].n } : { t: 'end' };

    const basic = uses.find(x => isBasic(x.c));
    if (basic && S.bench.length < (hard ? 4 : 3)) return { t: 'hand', h: basic.i };
    const evo = uses.filter(x => isMon(x.c) && !isBasic(x.c)).sort((a, b) => b.targets.includes('a') - a.targets.includes('a') || best(b.c) - best(a.c))[0];
    if (evo) { const to = evo.targets.includes('a') ? 'a' : [...evo.targets].sort((a, b) => S.bench[b].en.length - S.bench[a].en.length)[0]; return { t: 'hand', h: evo.i, to }; }

    // How hard the other side can hit next turn, with one more Energy.
    const threat = Math.max(0, ...[foe.card.m1, foe.card.m2].filter(m => m && foe.en.length + 1 >= m.c).map(m => estimate(B, other(s), foe, m, u)));
    const doomed = threat >= hpLeft(u);
    const en = uses.find(x => isEnergy(x.c));
    if (en) {
      const gap = x => { const ms = [x.card.m1, x.card.m2].filter(m => m && (m.d > 0 || fxOf(m))); const big = Math.max(...ms.map(m => m.c)); return big - x.en.length; };
      let to = 'a';
      const needNow = moves.length === 0 || gap(u) > 0;
      if (S.bench.length && (!needNow || (hard && doomed && u.en.length + 1 < Math.min(...[u.card.m1, u.card.m2].filter(Boolean).map(m => m.c))))) {
        const k = S.bench.map((x, i) => [i, gap(x) > 0 ? best(x.card) + x.en.length * 40 + (S.hand.concat(S.deck).some(c => c.from === x.card.name) ? 60 : 0) : -1]).sort((a, b) => b[1] - a[1])[0];
        if (k[1] >= 0) to = k[0];
      }
      if (easy && rnd() < .4) to = 'a';
      return { t: 'hand', h: en.i, to };
    }
    const deckPick = x => { const i = wanted(B, s, x.pool); return { t: 'hand', h: x.i, pick: S.deck[i].id }; };
    if (by('nest') && S.bench.length < 3) return deckPick(by('nest'));
    if (by('ballSure')) return deckPick(by('ballSure'));
    if (by('ball')) return { t: 'hand', h: by('ball').i };
    if (by('findEnergy') && !S.hand.some(isEnergy)) return { t: 'hand', h: by('findEnergy').i, pick: S.deck.find(isEnergy).id };
    if (by('salvage2') && !S.hand.some(isEnergy)) return { t: 'hand', h: by('salvage2').i };

    const kill = top && top.d >= hpLeft(foe);
    if (!easy) {
      const boss = by('gust');
      if (boss && top && !kill) {
        const t = F.bench.map((x, i) => [i, estimate(B, s, u, top.m, x) >= hpLeft(x) ? (isEx(x.card) ? 500 : 100) + best(x.card) : 0]).sort((a, b) => b[1] - a[1])[0];
        if (t[1] > 0) return { t: 'hand', h: boss.i, to: t[0] };
      }
      const plus = by('dmg20');
      if (plus && top && !kill && top.d > 0 && top.d + 20 * (WEAK[foe.card.type] === u.card.type ? 2 : 1) >= hpLeft(foe)) return { t: 'hand', h: plus.i };
    }
    const kill2 = kill && !(hard && doomed);
    if (S.deck.length > 8) {
      if (by('draw7') && S.hand.length <= (hard ? 3 : 2)) return { t: 'hand', h: by('draw7').i };
      if (by('draw3') && S.hand.length <= 6) return { t: 'hand', h: by('draw3').i };
      if (by('redraw5') && S.hand.length <= 3) return { t: 'hand', h: by('redraw5').i };
      if (by('draw1')) return { t: 'hand', h: by('draw1').i };
    }
    const heal = by('heal30');
    if (heal) { const saves = heal.targets.includes('a') && u.dmg >= 30 && (!hard || threat < hpLeft(u) + 30); if (saves) return { t: 'hand', h: heal.i, to: 'a' }; }
    // Swap when the Active Pokémon is stuck, or about to be knocked out for nothing.
    if (!easy && S.bench.length) {
      const k = strongest(B, s), b = S.bench[k], bd = Math.max(0, ...[b.card.m1, b.card.m2].filter(m => canPay(b, m)).map(m => estimate(B, s, b, m, foe)));
      const better = (!top || top.d === 0) ? bd > 0 : hard && !kill && ((doomed && bd >= top.d && isEx(u.card)) || bd >= hpLeft(foe));
      if (better) {
        if (retreatUse(B, s).ok && retreatCost(S) <= (hard ? 1 : 2)) return { t: 'retreat', to: k };
        if (by('switch')) return { t: 'hand', h: by('switch').i, to: k };
      }
    }
    if (top && (value(top) > -50 || kill2)) return { t: 'attack', n: top.n };
    return { t: 'end' };
  }

  /* One short line for beginners: what to do next. */
  function hint(B, s) {
    const S = B[s];
    if (!S || B.winner) return '';
    if (B.phase === 'setup') return !S.active ? 'Tap a Basic Pokémon in your hand. It will fight first.' : S.hand.some(isBasic) && S.bench.length < BENCH ? 'Tap more Basic Pokémon to put them on your bench, then press Start.' : 'Press Start.';
    if (B.promote.includes(s)) return 'Your Pokémon was knocked out. Tap one on your bench to send it out.';
    if (B.promote.length) return 'The other player is choosing a new Pokémon.';
    if (B.turn !== s) return 'Watch what the other player does.';
    const uses = S.hand.map((c, i) => ({ c, ...handUse(B, s, i) })).filter(x => x.ok);
    if (uses.some(x => isEnergy(x.c))) return 'Attach an Energy: tap an Energy circle, then a Pokémon.';
    if (uses.some(x => isMon(x.c) && !isBasic(x.c))) return 'You can evolve: tap the glowing Pokémon in your hand.';
    if (uses.some(x => isBasic(x.c)) && S.bench.length < 2) return 'Put a Basic Pokémon on your bench so you always have a backup.';
    if ([1, 2].some(n => attackUse(B, s, n).ok)) return uses.some(x => isTrainer(x.c)) ? 'Use any Trainer cards you want, then attack. Attacking ends your turn.' : 'Attack! It ends your turn.';
    return uses.length ? 'Use your Trainer cards, then end your turn.' : 'Nothing more to do. End your turn.';
  }

  /* Online rooms have a size limit, so each card is stored once and the piles only hold ids. */
  function pack(B) {
    const dict = {};
    const id = c => { if (!BY[c.id]) dict[c.id] ||= { id: c.id, dex: c.dex, name: c.name, type: c.type, stage: c.stage, from: c.from || '', hp: c.hp, ret: c.ret, rar: c.rar, ptcg: c.ptcg || '', imgHi: c.imgHi || '', imgLo: c.imgLo || '', trFx: c.trFx || '', m1: c.m1 && { n: c.m1.n, c: c.m1.c, d: c.m1.d, fx: fxOf(c.m1) }, m2: c.m2 && { n: c.m2.n, c: c.m2.c, d: c.m2.d, fx: fxOf(c.m2) } }; return c.id; };
    const un = u => u && { ...u, card: id(u.card), under: u.under.map(id) };
    const side = S => S && { ...S, active: un(S.active), bench: S.bench.map(un), hand: S.hand.map(id), deck: S.deck.map(id), discard: S.discard.map(id), prizes: S.prizes.map(id) };
    const out = { ...B, p1: side(B.p1), p2: side(B.p2), log: B.log.slice(-8) };
    return JSON.stringify({ ...out, dict });
  }
  function unpack(text) {
    const B = JSON.parse(text || '{}'); if (B.v !== 2) return null;
    const get = id => BY[id] || B.dict[id] || BY['en-fire'], un = u => u && { ...u, card: get(u.card), under: u.under.map(get) };
    const side = S => S && { ...S, active: un(S.active), bench: S.bench.map(un), hand: S.hand.map(get), deck: S.deck.map(get), discard: S.discard.map(get), prizes: S.prizes.map(get) };
    const { dict, ...rest } = B; return { ...rest, p1: side(B.p1), p2: side(B.p2) };
  }

  const api = { ELEMENTS, WEAK, DECK_SIZE, BENCH, COPIES, ADVICE, cards, BY, STARTERS, isEnergy, isMon, isBasic, isTrainer, isEx, readText, fxOf, kindOf, energyOf, trainerFx, checkDeck, fillDeck, create, autoSetup, start, newSide, act, handUse, attackUse, retreatUse, estimate, hpLeft, botMove, hint, pack, unpack, other };
  root.TCG_RULES = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
