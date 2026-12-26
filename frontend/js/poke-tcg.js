/* LockInLah — Pocket TCG: Authentic TCG Pack Opener, Evolution & Trainer Battle (Mobile & Desktop) */
(function () {
  const STORE_KEY = 'amlq-tcg-v2';
  /* How lucky a pack is. Normal has the odds of a real booster pack; the others cost more and give better cards more often.
     "better" is how many times more often the bonus slot is a secret card. Admins open packs for free. */
  const LUCK_KEY = 'amlq-tcg-luck';
  const LUCK = [
    { name: 'Normal', cost: 100, ex: 0.135, sir: 0.031, gold: 0.0185, better: 1, god: 0.0005 },
    { name: 'Lucky', cost: 250, ex: 0.38, sir: 0.09, gold: 0.05, better: 2.5, god: 0.002 },
    { name: 'Super lucky', cost: 500, ex: 0.6, sir: 0.25, gold: 0.15, better: 5, god: 0.01 }
  ];
  const luckNo = () => { let v = 0; try { v = +JSON.parse(localStorage.getItem(LUCK_KEY)); } catch {} return LUCK[v] ? v : 0; };
  const luck = () => LUCK[luckNo()];
  const pct = n => +(n * 100).toFixed(2) + '%', oneIn = n => n >= 0.995 ? 'every pack' : '1 in ' + Math.round(1 / n);
  const hitChance = l => Math.min(1, l.ex + l.sir + l.gold);
  /* what the last card of a pack is */
  const hitKind = (l, roll = Math.random()) => roll < l.gold ? 'gold' : roll < l.gold + l.sir ? 'sir' : roll < l.gold + l.sir + l.ex || hitChance(l) >= 0.995 ? 'ex' : 'rest';
  const ART_URL = dex => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${dex}.png`;

  const TYPES = {
    Fire:     { c: '#f97316', bg: 'linear-gradient(155deg,#7c2d12,#dc2626,#fb923c)', frame: '#f97316', weak: 'Water',    sym: '🔥' },
    Water:    { c: '#38bdf8', bg: 'linear-gradient(155deg,#0c4a6e,#0284c7,#38bdf8)', frame: '#38bdf8', weak: 'Electric', sym: '💧' },
    Grass:    { c: '#22c55e', bg: 'linear-gradient(155deg,#14532d,#16a34a,#4ade80)', frame: '#22c55e', weak: 'Fire',     sym: '🍃' },
    Electric: { c: '#facc15', bg: 'linear-gradient(155deg,#713f12,#ca8a04,#fde047)', frame: '#eab308', weak: 'Fighting', sym: '⚡' },
    Psychic:  { c: '#c084fc', bg: 'linear-gradient(155deg,#581c87,#9333ea,#d8b4fe)', frame: '#a855f7', weak: 'Dark',     sym: '🔮' },
    Fighting: { c: '#d97706', bg: 'linear-gradient(155deg,#451a03,#b45309,#f59e0b)', frame: '#d97706', weak: 'Psychic',  sym: '👊' },
    Dark:     { c: '#64748b', bg: 'linear-gradient(155deg,#09090b,#1e293b,#475569)', frame: '#475569', weak: 'Fighting', sym: '🌙' },
    Dragon:   { c: '#6366f1', bg: 'linear-gradient(155deg,#1e1b4b,#4f46e5,#818cf8)', frame: '#6366f1', weak: 'Dragon',   sym: '🐉' },
    Trainer:  { c: '#ec4899', bg: 'linear-gradient(155deg,#4c1d95,#9d174d,#f472b6)', frame: '#ec4899', weak: '',         sym: '🎴' }
  };

  /* Real character roster + Mega Evolution Era (2026-2027) & Scarlet & Violet Era (2024-2025) official cards */
  const CARDS = [
    // --- White Flare (July 2025 · SV10W) ---
    { id: 'sv10w-reshiram', dex: 643, name: 'Reshiram ex (White Flare)', type: 'Fire', stage: 'Basic', hp: 230, ret: 2, rar: 'SIR', pack: 'white-flare', setCode: 'SV10W', num: '173/162', ptcg: 'bw1/113',
      m1: { n: 'Turboblaze', c: 2, d: 100 },
      m2: { n: 'White Flare', c: 3, d: 240, fx: 'discard2', tx: 'Discard 2 Energy from this card.' } },
    { id: 'sv10w-victini', dex: 494, name: 'Victini ex', type: 'Fire', stage: 'Basic', hp: 190, ret: 1, rar: 'EX', pack: 'white-flare', setCode: 'SV10W', num: '015/162', ptcg: 'bw1/15',
      m1: { n: 'V-Flame', c: 2, d: 130 } },

    // --- Destined Rivals (May 2025 · SV10) ---
    { id: 'sv10-mewtwo', dex: 150, name: "Team Rocket's Mewtwo ex", type: 'Psychic', stage: 'Basic', hp: 280, ret: 2, rar: 'SIR', pack: 'destined-rivals', setCode: 'SV10', num: '081/182', ptcg: 'sv10/81',
      m1: { n: 'Power Saver', c: 2, d: 120 },
      m2: { n: 'Erasure Ball', c: 3, d: 240, fx: 'discard2', tx: 'Discard 2 Energy from this card.' } },
    { id: 'sv10-garchomp', dex: 445, name: "Cynthia's Garchomp ex", type: 'Fighting', stage: 'Basic', hp: 330, ret: 1, rar: 'EX', pack: 'destined-rivals', setCode: 'SV10', num: '104/182', ptcg: 'sv10/104',
      m1: { n: 'Corkscrew Dive', c: 2, d: 130 },
      m2: { n: 'Draconic Buster', c: 3, d: 260, fx: 'discard2', tx: 'Discard 2 Energy from this card.' } },
    { id: 'sv10-hooh', dex: 250, name: "Ethan's Ho-Oh ex", type: 'Fire', stage: 'Basic', hp: 230, ret: 2, rar: 'EX', pack: 'destined-rivals', setCode: 'SV10', num: '039/182', ptcg: 'sv10/39',
      m1: { n: 'Shining Feather', c: 3, d: 180, fx: 'heal30', tx: 'Heal 30 HP from this card.' } },

    // --- Journey Together (Mar 2025 · SV09) ---
    { id: 'sv9-clefairy', dex: 35, name: "Lillie's Clefairy ex", type: 'Psychic', stage: 'Basic', hp: 190, ret: 1, rar: 'SIR', pack: 'journey-together', setCode: 'SV09', num: '056/159', ptcg: 'sv9/56',
      ability: { n: 'Fairy Zone', tx: 'Dragon Pokémon take +30 extra damage.' },
      m1: { n: 'Full Moon Rondo', c: 2, d: 140 } },
    { id: 'sv9-zoroark', dex: 571, name: "N's Zoroark ex", type: 'Dark', stage: 'Basic', hp: 280, ret: 2, rar: 'EX', pack: 'journey-together', setCode: 'SV09', num: '098/159', ptcg: 'sv9/98',
      m1: { n: 'Night Joker', c: 2, d: 180 } },
    { id: 'sv9-bellibolt', dex: 939, name: "Iono's Bellibolt ex", type: 'Electric', stage: 'Basic', hp: 280, ret: 2, rar: 'EX', pack: 'journey-together', setCode: 'SV09', num: '053/159', ptcg: 'sv9/53',
      m1: { n: 'Thunderous Bolt', c: 3, d: 230 } },

    // --- Stellar Crown (Sept 2024 · SV07) ---
    { id: 'sv7-terapagos', dex: 1024, name: 'Terapagos ex', type: 'Dragon', stage: 'Basic', hp: 230, ret: 2, rar: 'SIR', pack: 'stellar-crown', setCode: 'SV07', num: '170/142', ptcg: 'sv7/170',
      m1: { n: 'Unified Beatdown', c: 2, d: 150 },
      m2: { n: 'Crown Opal', c: 3, d: 200 } },
    { id: 'sv7-cinderace', dex: 815, name: 'Cinderace ex', type: 'Fire', stage: 'Basic', hp: 320, ret: 1, rar: 'EX', pack: 'stellar-crown', setCode: 'SV07', num: '028/142', ptcg: 'sv7/28',
      m1: { n: 'Flare Strike', c: 3, d: 280, fx: 'discard2', tx: 'Discard 2 Energy.' } },
    { id: 'sv7-lapras', dex: 131, name: 'Lapras ex', type: 'Water', stage: 'Basic', hp: 220, ret: 2, rar: 'EX', pack: 'stellar-crown', setCode: 'SV07', num: '032/142', ptcg: 'sv7/32',
      m1: { n: 'Power Splash', c: 2, d: 120 },
      m2: { n: 'Larimar Rain', c: 3, d: 170, fx: 'heal20', tx: 'Heal 20 HP.' } },

    // --- Twilight Masquerade (May 2024 · SV06) ---
    { id: 'sv6-greninja', dex: 658, name: 'Greninja ex', type: 'Fighting', stage: 'Basic', hp: 310, ret: 1, rar: 'SIR', pack: 'twilight-masq', setCode: 'SV06', num: '214/167', ptcg: 'sv6/214',
      m1: { n: 'Shinobi Blade', c: 1, d: 170 },
      m2: { n: 'Mirage Barrage', c: 3, d: 120, fx: 'snipe40', tx: 'Also hits Benched foes for 40 dmg.' } },
    { id: 'sv6-dragapult', dex: 887, name: 'Dragapult ex', type: 'Dragon', stage: 'Basic', hp: 320, ret: 1, rar: 'EX', pack: 'twilight-masq', setCode: 'SV06', num: '130/167', ptcg: 'sv6/130',
      m1: { n: 'Jet Headbutt', c: 1, d: 70 },
      m2: { n: 'Phantom Dive', c: 2, d: 200, fx: 'snipe40', tx: 'Also deals 40 dmg to a Benched foe.' } },
    { id: 'sv6-ogerpon', dex: 1017, name: 'Teal Mask Ogerpon ex', type: 'Grass', stage: 'Basic', hp: 210, ret: 1, rar: 'EX', pack: 'twilight-masq', setCode: 'SV06', num: '025/167', ptcg: 'sv6/25',
      m1: { n: 'Myriad Leaf Shower', c: 3, d: 150 } },

    // --- Surging Sparks (Nov 2024 · SV08) ---
    { id: 'sv8-pikachu', dex: 25, name: 'Pikachu ex', type: 'Electric', stage: 'Basic', hp: 200, ret: 1, rar: 'SIR', pack: 'surging-sparks', setCode: 'SV08', num: '238/191', ptcg: 'sv8/238',
      ability: { n: 'Resolute Heart', tx: 'If at full HP and would be KO\'d, survives with 10 HP.' },
      m1: { n: 'Topaz Bolt', c: 3, d: 300, fx: 'discard2', tx: 'Discard 3 Energy from this Pokémon.' } },
    { id: 'sv8-latias', dex: 380, name: 'Latias ex', type: 'Psychic', stage: 'Basic', hp: 210, ret: 2, rar: 'EX', pack: 'surging-sparks', setCode: 'SV08', num: '076/191', ptcg: 'sv8/76',
      ability: { n: 'Skyliner', tx: 'Your Basic Pokémon have no Retreat Cost.' },
      m1: { n: 'Eon Blade', c: 3, d: 200 } },
    { id: 'sv8-ceruledge', dex: 937, name: 'Ceruledge ex', type: 'Fire', stage: 'Stage 1', from: 'Charmander', hp: 270, ret: 2, rar: 'EX', pack: 'surging-sparks', setCode: 'SV08', num: '036/191', ptcg: 'sv8/36',
      m1: { n: 'Abyssal Flames', c: 1, d: 80 },
      m2: { n: 'Amethyst Rage', c: 3, d: 180, fx: 'discard2', tx: 'Discard 2 Energy from this card.' } },
    { id: 'sv8-exeggutor', dex: 10114, name: 'Alolan Exeggutor ex', type: 'Dragon', stage: 'Stage 1', from: 'Bulbasaur', hp: 300, ret: 3, rar: 'EX', pack: 'surging-sparks', setCode: 'SV08', num: '133/191', ptcg: 'sv8/133',
      m1: { n: 'Tropical Fever', c: 2, d: 150 },
      m2: { n: 'Swinging Sphene', c: 3, d: 180, fx: 'flip4x50', tx: 'Flip coin: Heads KO\'s a Basic foe.' } },
    { id: 'sv8-archaludon', dex: 1018, name: 'Archaludon ex', type: 'Dragon', stage: 'Basic', hp: 300, ret: 2, rar: 'Holo', pack: 'surging-sparks', setCode: 'SV08', num: '130/191', ptcg: 'sv8/130',
      m1: { n: 'Metal Defender', c: 3, d: 220 } },

    // --- Prismatic Evolutions (Jan 2025 · SV8.5) ---
    { id: 'sv85-umbreon', dex: 197, name: 'Umbreon ex', type: 'Dark', stage: 'Stage 1', from: 'Eevee', hp: 280, ret: 2, rar: 'SIR', pack: 'prismatic-evo', setCode: 'SV8.5', num: '161/131', ptcg: 'sv8pt5/161',
      m1: { n: 'Moon Mirage', c: 3, d: 160 },
      m2: { n: 'Onyx', c: 3, d: 190, fx: 'discard2', tx: 'Take a Prize card on KO.' } },
    { id: 'sv85-sylveon', dex: 700, name: 'Sylveon ex', type: 'Psychic', stage: 'Stage 1', from: 'Eevee', hp: 270, ret: 1, rar: 'EX', pack: 'prismatic-evo', setCode: 'SV8.5', num: '041/131', ptcg: 'sv8pt5/41',
      m1: { n: 'Magical Charm', c: 3, d: 160 },
      m2: { n: 'Angelite', c: 3, d: 120, fx: 'snipe20', tx: 'Shuffle 2 opponent Benched Pokémon.' } },
    { id: 'sv85-espeon', dex: 196, name: 'Espeon ex', type: 'Psychic', stage: 'Stage 1', from: 'Eevee', hp: 270, ret: 1, rar: 'EX', pack: 'prismatic-evo', setCode: 'SV8.5', num: '034/131', ptcg: 'sv8pt5/34',
      m1: { n: 'Psych Out', c: 3, d: 160 },
      m2: { n: 'Amazez', c: 3, d: 140 } },
    { id: 'sv85-glaceon', dex: 471, name: 'Glaceon ex', type: 'Water', stage: 'Stage 1', from: 'Eevee', hp: 270, ret: 1, rar: 'EX', pack: 'prismatic-evo', setCode: 'SV8.5', num: '026/131', ptcg: 'sv8pt5/26',
      m1: { n: 'Frost Bullet', c: 2, d: 110, fx: 'snipe20', tx: 'Also deals 30 dmg to a Benched foe.' },
      m2: { n: 'Euclase', c: 3, d: 170 } },
    { id: 'sv85-eevee', dex: 133, name: 'Eevee ex', type: 'Psychic', stage: 'Basic', hp: 200, ret: 1, rar: 'Holo', pack: 'prismatic-evo', setCode: 'SV8.5', num: '075/131', ptcg: 'sv8pt5/75',
      ability: { n: 'Rainbow DNA', tx: 'Can evolve into any Eeveelution ex.' },
      m1: { n: 'Coruscating Quartz', c: 3, d: 200 } },

    // --- Black Bolt (2025 · SV10B) ---
    { id: 'sv10b-zekrom', dex: 644, name: 'Zekrom ex', type: 'Electric', stage: 'Basic', hp: 230, ret: 2, rar: 'SIR', pack: 'black-bolt', setCode: 'SV10B', num: '174/162', ptcg: 'bw1/114',
      m1: { n: 'Slash', c: 2, d: 50 },
      m2: { n: 'Voltage Burst', c: 3, d: 230, fx: 'recoil20', tx: 'Deals +50 more for each Prize opponent took.' } },
    { id: 'sv10b-reshiram', dex: 643, name: 'Reshiram ex', type: 'Fire', stage: 'Basic', hp: 230, ret: 2, rar: 'EX', pack: 'black-bolt', setCode: 'SV10B', num: '028/162', ptcg: 'bw1/113',
      m1: { n: 'Blaze Burst', c: 3, d: 220, fx: 'discard2', tx: 'Discard 2 Energy from this card.' } },
    { id: 'sv10b-kyurem', dex: 646, name: 'Kyurem ex', type: 'Water', stage: 'Basic', hp: 230, ret: 2, rar: 'EX', pack: 'black-bolt', setCode: 'SV10B', num: '044/162', ptcg: 'bw3/34',
      m1: { n: 'Blizzard Burst', c: 3, d: 130, fx: 'snipe40', tx: 'Hits Benched foes for 40 splash dmg.' } },
    { id: 'sv10b-hydreigon', dex: 635, name: 'Hydreigon ex', type: 'Dark', stage: 'Basic', hp: 330, ret: 3, rar: 'EX', pack: 'black-bolt', setCode: 'SV10B', num: '119/162', ptcg: 'sv8/119',
      m1: { n: 'Crashing Headbutt', c: 2, d: 200 },
      m2: { n: 'Obsidian', c: 4, d: 130, fx: 'snipe40', tx: 'Also deals 130 dmg to 2 Benched foes.' } },
    { id: 'sv10b-miraidon', dex: 1008, name: 'Miraidon ex', type: 'Electric', stage: 'Basic', hp: 220, ret: 1, rar: 'Holo', pack: 'black-bolt', setCode: 'SV10B', num: '081/162', ptcg: 'sv1/81',
      ability: { n: 'Tandem Unit', tx: 'Search deck for 2 Basic Electric Pokémon.' },
      m1: { n: 'Photon Blaster', c: 3, d: 220 } },

    // --- Pitch Black (July 2026 · Mega Evolution Era · ME03) ---
    { id: 'me03-mgengar', dex: 10038, name: 'Mega Gengar ex', type: 'Dark', stage: 'MEGA', from: 'Gastly', hp: 330, ret: 2, rar: 'SIR', pack: 'pitch-black', setCode: 'ME03', num: '192/175', ptcg: 'xy4/35',
      ability: { n: 'Phantom Void', tx: 'Opponent cannot play Supporter Trainers.' },
      m1: { n: 'Hollow Eclipse', c: 3, d: 240, fx: 'snipe40', tx: 'Deals 40 dmg to a Benched Pokémon.' } },
    { id: 'me03-mtyranitar', dex: 10049, name: 'Mega Tyranitar ex', type: 'Dark', stage: 'MEGA', hp: 340, ret: 3, rar: 'EX', pack: 'pitch-black', setCode: 'ME03', num: '114/175', ptcg: 'xy7/43',
      m1: { n: 'Destroyer King', c: 4, d: 260 } },
    { id: 'me03-mabsol', dex: 10057, name: 'Mega Absol ex', type: 'Dark', stage: 'MEGA', hp: 290, ret: 1, rar: 'EX', pack: 'pitch-black', setCode: 'ME03', num: '098/175', ptcg: 'xyp/XY63',
      m1: { n: 'Disaster Wing', c: 2, d: 170 } },
    { id: 'me03-darkrai', dex: 491, name: 'Darkrai ex', type: 'Dark', stage: 'Basic', hp: 220, ret: 2, rar: 'Holo', pack: 'pitch-black', setCode: 'ME03', num: '088/175', ptcg: 'xy9/74',
      m1: { n: 'Dark Pulse', c: 2, d: 140 } },

    // --- 30th Celebration (Sept 2026 · Mega Evolution Era · ME30) ---
    { id: 'me30-mcharizard', dex: 10034, name: 'Mega Charizard X ex', type: 'Fire', stage: 'MEGA', from: 'Charmeleon', hp: 340, ret: 2, rar: 'Crown', pack: 'celebration-30', setCode: 'ME30', num: '030/030', ptcg: 'xy2/69',
      m1: { n: 'Blue Flare', c: 2, d: 120 },
      m2: { n: 'Wild Blaze', c: 4, d: 300, fx: 'discard2', tx: 'Discard 2 Energy from this Pokémon.' } },
    { id: 'me30-lugia', dex: 249, name: 'Lugia ex', type: 'Water', stage: 'Basic', hp: 240, ret: 2, rar: 'SIR', pack: 'celebration-30', setCode: 'ME30', num: '024/030', ptcg: 'swsh12/139',
      m1: { n: 'Aeroblast 30th', c: 3, d: 210 } },
    { id: 'me30-mmewtwo', dex: 10044, name: 'Mega Mewtwo Y ex', type: 'Psychic', stage: 'MEGA', hp: 320, ret: 2, rar: 'EX', pack: 'celebration-30', setCode: 'ME30', num: '018/030', ptcg: 'xy8/64',
      m1: { n: 'Psychic Infinity', c: 3, d: 240 } },
    { id: 'me30-mgardevoir', dex: 10051, name: 'Mega Gardevoir ex', type: 'Psychic', stage: 'MEGA', hp: 310, ret: 2, rar: 'EX', pack: 'celebration-30', setCode: 'ME30', num: '015/030', ptcg: 'xy5/106',
      ability: { n: 'Psy Shadow', tx: 'Once/turn: Attach +1 bonus Energy to Active.' },
      m1: { n: 'Brilliant Arrow', c: 3, d: 190 } },

    // --- Delta Reign (Nov 2026 · Mega Evolution Era · ME04) ---
    { id: 'me04-mrayquaza', dex: 10079, name: 'Mega Rayquaza ex', type: 'Dragon', stage: 'MEGA', hp: 350, ret: 2, rar: 'Crown', pack: 'delta-reign', setCode: 'ME04', num: '210/188', ptcg: 'xy6/76',
      m1: { n: 'Emerald Break', c: 3, d: 240 },
      m2: { n: 'Delta Ascent', c: 4, d: 310, fx: 'discard2', tx: 'Discard 2 Energy from this card.' } },
    { id: 'me04-msalamence', dex: 10089, name: 'Mega Salamence ex', type: 'Dragon', stage: 'MEGA', hp: 330, ret: 2, rar: 'EX', pack: 'delta-reign', setCode: 'ME04', num: '142/188', ptcg: 'xy10/55',
      m1: { n: 'Savage Wing', c: 3, d: 230 } },
    { id: 'me04-mgarchomp', dex: 10058, name: 'Mega Garchomp ex', type: 'Dragon', stage: 'MEGA', hp: 340, ret: 1, rar: 'SIR', pack: 'delta-reign', setCode: 'ME04', num: '181/188', ptcg: 'xyp/XY168',
      m1: { n: 'Crimson Dive', c: 3, d: 250 } },
    { id: 'me04-mlatios', dex: 10063, name: 'Mega Latios ex', type: 'Dragon', stage: 'MEGA', hp: 310, ret: 1, rar: 'EX', pack: 'delta-reign', setCode: 'ME04', num: '128/188', ptcg: 'xy6/59',
      m1: { n: 'Sonic Ace', c: 3, d: 200, fx: 'snipe40', tx: 'Also deals 40 dmg to a Benched foe.' } },

    // --- Flowing Fists (Feb 2027 · Mega Evolution Era · ME05) ---
    { id: 'me05-mlucario', dex: 10059, name: 'Mega Lucario ex', type: 'Fighting', stage: 'MEGA', hp: 320, ret: 2, rar: 'SIR', pack: 'flowing-fists', setCode: 'ME05', num: '198/180', ptcg: 'xy3/55',
      m1: { n: 'Rising Fist', c: 2, d: 150 },
      m2: { n: 'Aura Tempest', c: 3, d: 270 } },
    { id: 'me05-mgallade', dex: 10068, name: 'Mega Gallade ex', type: 'Fighting', stage: 'MEGA', hp: 310, ret: 2, rar: 'EX', pack: 'flowing-fists', setCode: 'ME05', num: '121/180', ptcg: 'xy6/35',
      m1: { n: 'Unwavering Blade', c: 3, d: 210, fx: 'snipe40', tx: 'Hits Benched foes for 40 dmg.' } },
    { id: 'me05-mmedicham', dex: 10054, name: 'Mega Medicham ex', type: 'Fighting', stage: 'MEGA', hp: 300, ret: 1, rar: 'EX', pack: 'flowing-fists', setCode: 'ME05', num: '095/180', ptcg: 'xy3/46',
      m1: { n: 'Yoga Barrage', c: 2, d: 180 } },
    { id: 'me05-urshifu', dex: 892, name: 'Urshifu ex', type: 'Fighting', stage: 'Basic', hp: 230, ret: 2, rar: 'Holo', pack: 'flowing-fists', setCode: 'ME05', num: '084/180', ptcg: 'swsh5/88',
      m1: { n: 'G-Max Rapid Flow', c: 3, d: 160, fx: 'snipe40', tx: 'Hits a Benched foe for 40 dmg.' } },

    // --- Core Commons, Uncommons & Classic Starters (shared across packs) ---
    { id: 'c01', dex: 4,   name: 'Charmander',   type: 'Fire',     stage: 'Basic',   hp: 60,  ret: 1, rar: 'Common', pack: 'all', setCode: 'SV08', num: '018/191', ptcg: 'sv3pt5/4',
      m1: { n: 'Ember', c: 1, d: 30, fx: 'discard1', tx: 'Discard 1 Energy from this card.' } },
    { id: 'c02', dex: 5,   name: 'Charmeleon',   type: 'Fire',     stage: 'Stage 1', from: 'Charmander', hp: 90, ret: 2, rar: 'Rare', pack: 'all', setCode: 'ME30', num: '005/030', ptcg: 'sv3pt5/5',
      m1: { n: 'Fire Claws', c: 2, d: 60 } },
    { id: 'c03', dex: 6,   name: 'Charizard ex', type: 'Fire',     stage: 'Stage 2', from: 'Charmeleon', hp: 330, ret: 2, rar: 'EX', pack: 'celebration-30', setCode: 'ME30', num: '006/030', ptcg: 'sv3pt5/6',
      m1: { n: 'Slash', c: 2, d: 60 },
      m2: { n: 'Burning Darkness', c: 3, d: 180, fx: 'discard2', tx: 'Discard 2 Energy from this card.' } },
    { id: 'c04', dex: 37,  name: 'Vulpix',       type: 'Fire',     stage: 'Basic',   hp: 60,  ret: 1, rar: 'Common', pack: 'all', setCode: 'SV08', num: '024/191', ptcg: 'sv3pt5/37',
      m1: { n: 'Tail Whip', c: 1, d: 20, fx: 'burn', tx: 'Flip coin: Heads Burns opponent (20 dmg/turn).' } },
    { id: 'c06', dex: 7,   name: 'Squirtle',     type: 'Water',    stage: 'Basic',   hp: 60,  ret: 1, rar: 'Common', pack: 'all', setCode: 'ME30', num: '007/030', ptcg: 'sv3pt5/7',
      m1: { n: 'Water Gun', c: 1, d: 20 } },
    { id: 'c07', dex: 8,   name: 'Wartortle',    type: 'Water',    stage: 'Stage 1', from: 'Squirtle', hp: 90, ret: 1, rar: 'Rare', pack: 'all', setCode: 'ME30', num: '008/030', ptcg: 'sv3pt5/8',
      m1: { n: 'Wave Splash', c: 2, d: 50 } },
    { id: 'c08', dex: 9,   name: 'Blastoise ex', type: 'Water',    stage: 'Stage 2', from: 'Wartortle', hp: 330, ret: 3, rar: 'EX', pack: 'celebration-30', setCode: 'ME30', num: '009/030', ptcg: 'sv3pt5/9',
      m1: { n: 'Surf', c: 2, d: 60 },
      m2: { n: 'Twin Cannons', c: 3, d: 140, fx: 'extra50', tx: 'If 5+ Energy attached, +60 more damage.' } },
    { id: 'c11', dex: 1,   name: 'Bulbasaur',    type: 'Grass',    stage: 'Basic',   hp: 70,  ret: 1, rar: 'Common', pack: 'all', setCode: 'ME30', num: '001/030', ptcg: 'sv3pt5/1',
      m1: { n: 'Vine Whip', c: 1, d: 20 },
      m2: { n: 'Razor Leaf', c: 2, d: 40 } },
    { id: 'c12', dex: 2,   name: 'Ivysaur',      type: 'Grass',    stage: 'Stage 1', from: 'Bulbasaur', hp: 100, ret: 2, rar: 'Rare', pack: 'all', setCode: 'ME30', num: '002/030', ptcg: 'sv3pt5/2',
      m1: { n: 'Leech Seed', c: 2, d: 50, fx: 'heal20', tx: 'Heal 20 HP from this card.' } },
    { id: 'c14', dex: 470, name: 'Leafeon ex',   type: 'Grass',    stage: 'Stage 1', from: 'Eevee', hp: 270, ret: 1, rar: 'Holo', pack: 'prismatic-evo', setCode: 'SV8.5', num: '006/131', ptcg: 'sv8pt5/6',
      m1: { n: 'Verdant Storm', c: 2, d: 120 } },
    { id: 'c16', dex: 25,  name: 'Pikachu',      type: 'Electric', stage: 'Basic',   hp: 60,  ret: 1, rar: 'Common', pack: 'all', setCode: 'SV08', num: '056/191', ptcg: 'sv3pt5/25',
      m1: { n: 'Gnaw', c: 1, d: 20 },
      m2: { n: 'Thunder Jolt', c: 2, d: 40, fx: 'para', tx: 'Flip coin: Heads Paralyzes opponent.' } },
    { id: 'c17', dex: 26,  name: 'Raichu',       type: 'Electric', stage: 'Stage 1', from: 'Pikachu', hp: 120, ret: 1, rar: 'Holo', pack: 'surging-sparks', setCode: 'SV08', num: '058/191', ptcg: 'sv3pt5/26',
      m1: { n: 'Thunderbolt', c: 3, d: 130, fx: 'discardAll', tx: 'Discard all Energy from this card.' } },
    { id: 'c20', dex: 133, name: 'Eevee',        type: 'Psychic',  stage: 'Basic',   hp: 60,  ret: 1, rar: 'Common', pack: 'all', setCode: 'SV8.5', num: '074/131', ptcg: 'sv8pt5/74',
      m1: { n: 'Continuous Steps', c: 1, d: 20, fx: 'flipStreak', tx: 'Flip until Tails: 20 dmg per Heads!' } },
    { id: 'c21', dex: 92,  name: 'Gastly',       type: 'Dark',     stage: 'Basic',   hp: 60,  ret: 1, rar: 'Common', pack: 'all', setCode: 'ME03', num: '041/175', ptcg: 'sv3pt5/92',
      m1: { n: 'Suffocating Gas', c: 1, d: 20 } },
    { id: 'c23', dex: 447, name: 'Riolu',        type: 'Fighting', stage: 'Basic',   hp: 70,  ret: 1, rar: 'Common', pack: 'all', setCode: 'ME05', num: '064/180', ptcg: 'sv1/113',
      m1: { n: 'Jab', c: 1, d: 30 } },
    { id: 'c25', dex: 147, name: 'Dratini',      type: 'Dragon',   stage: 'Basic',   hp: 70,  ret: 1, rar: 'Common', pack: 'all', setCode: 'ME04', num: '072/188', ptcg: 'sv3pt5/147',
      m1: { n: 'Ram', c: 1, d: 30 } },
    { id: 'c26', dex: 149, name: 'Dragonite',    type: 'Dragon',   stage: 'Stage 1', from: 'Dratini', hp: 170, ret: 3, rar: 'Holo', pack: 'delta-reign', setCode: 'ME04', num: '074/188', ptcg: 'sv3pt5/149',
      m1: { n: 'Draco Meteor', c: 4, d: 140, fx: 'snipe40', tx: 'Also hits a random Benched foe for 40!' } },
    { id: 'c29', dex: 68,  name: 'Machamp',      type: 'Fighting', stage: 'Basic',   hp: 150, ret: 2, rar: 'Rare', pack: 'flowing-fists', setCode: 'ME05', num: '052/180', ptcg: 'sv3pt5/68',
      m1: { n: 'Dynamic Punch', c: 2, d: 90 } },

    // Trainer Cards (Items & Supporters)
    { id: 't01', name: "Professor's Research", type: 'Trainer', stage: 'Supporter', rar: 'Common', pack: 'all', setCode: 'SV08', num: '175/191', ptcg: 'sv1/189',
      tx: 'Draw 2 cards from your deck.', trFx: 'draw2' },
    { id: 't02', name: 'Potion',               type: 'Trainer', stage: 'Item',      rar: 'Common', pack: 'all', setCode: 'SV08', num: '176/191', ptcg: 'sv1/188',
      tx: 'Heal 30 HP from your Active card.', trFx: 'heal30' },
    { id: 't03', name: 'Poké Ball',            type: 'Trainer', stage: 'Item',      rar: 'Common', pack: 'all', setCode: 'SV8.5', num: '115/131', ptcg: 'sv1/185',
      tx: 'Search your deck for a Basic card & add to Hand.', trFx: 'pokeball' },
    { id: 't04', name: 'Giovanni',             type: 'Trainer', stage: 'Supporter', rar: 'Rare',   pack: 'all', setCode: 'ME30', num: '028/030', ptcg: 'sv3pt5/197',
      tx: 'Your Active card deals +20 more damage this turn.', trFx: 'dmg20' },
    { id: 't05', name: 'Sabrina',              type: 'Trainer', stage: 'Supporter', rar: 'Rare',   pack: 'all', setCode: 'ME03', num: '162/175', ptcg: 'sm9/181',
      tx: 'Force your opponent to switch their Active card.', trFx: 'sabrina' }
  ];

  const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));
  const RULES = window.TCG_RULES;
  RULES.cards.forEach(c => { CARD_BY_ID[c.id] ||= c; });
  // The game's own version of a card wins: it carries the effect the rules use.
  const playCard = id => RULES.BY[id] || CARD_BY_ID[id];
  const MON_CARDS = CARDS.filter(c => c.type !== 'Trainer');

  const PACKS = [
    // Mega Evolution Era (Recent & Upcoming)
    { id: 'flowing-fists',    era: 'mega',    date: 'Feb 2027',  code: 'ME05',  cards: 10, logo: 'xy3',    name: 'Flowing Fists',        sub: 'Mega Lucario ex · Mega Gallade ex',     grad: 'linear-gradient(155deg,#1e3a8a,#2563eb,#f59e0b)', dex: 10059 },
    { id: 'delta-reign',      era: 'mega',    date: 'Nov 2026',  code: 'ME04',  cards: 10, logo: 'xy6',    name: 'Delta Reign',          sub: 'Mega Rayquaza ex · Mega Garchomp ex',   grad: 'linear-gradient(155deg,#064e3b,#059669,#eab308)', dex: 10079 },
    { id: 'celebration-30',   era: 'mega',    date: 'Sept 2026', code: 'ME30',  cards: 4,  logo: 'cel25',  name: '30th Celebration',     sub: '4-Card All-Holo · Mega Charizard X ex', grad: 'linear-gradient(155deg,#78350f,#dc2626,#facc15)', dex: 10034 },
    { id: 'pitch-black',      era: 'mega',    date: 'July 2026', code: 'ME03',  cards: 10, logo: 'xy4',    name: 'Pitch Black',          sub: 'Mega Gengar ex · Mega Tyranitar ex',    grad: 'linear-gradient(155deg,#0f172a,#4c1d95,#9333ea)', dex: 10038 },
    // Scarlet & Violet Era (2024-2025)
    { id: 'white-flare',      era: 'sv',      date: 'July 2025', code: 'SV10W', cards: 10, logo: 'bw2',    name: 'White Flare',          sub: 'Reshiram ex · Victini ex',              grad: 'linear-gradient(155deg,#475569,#f97316,#fef08a)', dex: 643 },
    { id: 'black-bolt',       era: 'sv',      date: 'July 2025', code: 'SV10B', cards: 10, logo: 'bw1',    name: 'Black Bolt',           sub: 'Zekrom ex · Kyurem ex · Hydreigon ex',  grad: 'linear-gradient(155deg,#09090b,#1d4ed8,#38bdf8)', dex: 644 },
    { id: 'destined-rivals',  era: 'sv',      date: 'May 2025',  code: 'SV10',  cards: 10, logo: 'sv10',   name: 'Destined Rivals',      sub: "Rocket's Mewtwo ex · Cynthia's Garchomp", grad: 'linear-gradient(155deg,#18181b,#991b1b,#dc2626)', dex: 150 },
    { id: 'journey-together', era: 'sv',      date: 'Mar 2025',  code: 'SV09',  cards: 10, logo: 'sv9',    name: 'Journey Together',     sub: "Lillie's Clefairy ex · N's Zoroark ex", grad: 'linear-gradient(155deg,#1e3a8a,#ec4899,#fde047)', dex: 571 },
    { id: 'prismatic-evo',    era: 'sv',      date: 'Jan 2025',  code: 'SV8.5', cards: 10, logo: 'sv8pt5', name: 'Prismatic Evolutions', sub: 'Umbreon ex SIR · Sylveon ex · Eevee',   grad: 'linear-gradient(155deg,#4c1d95,#ec4899,#38bdf8)', dex: 197 },
    { id: 'surging-sparks',   era: 'sv',      date: 'Nov 2024',  code: 'SV08',  cards: 10, logo: 'sv8',    name: 'Surging Sparks',       sub: 'Pikachu ex Tera · Latias ex',           grad: 'linear-gradient(155deg,#713f12,#eab308,#f97316)', dex: 25 },
    { id: 'stellar-crown',    era: 'sv',      date: 'Sept 2024', code: 'SV07',  cards: 10, logo: 'sv7',    name: 'Stellar Crown',        sub: 'Terapagos ex · Cinderace ex · Lapras',  grad: 'linear-gradient(155deg,#0f172a,#0284c7,#38bdf8)', dex: 1024 },
    { id: 'twilight-masq',    era: 'sv',      date: 'May 2024',  code: 'SV06',  cards: 10, logo: 'sv6',    name: 'Twilight Masquerade',  sub: 'Greninja ex SIR · Dragapult ex',        grad: 'linear-gradient(155deg,#14532d,#0d9488,#a855f7)', dex: 658 },
    // Classic Era
    { id: 'sv-151',           era: 'classic', date: 'Sept 2023', code: 'SV3.5', cards: 10, logo: 'sv3pt5', name: 'Pokémon 151',          sub: 'Charizard ex · Blastoise ex · Mew',     grad: 'linear-gradient(155deg,#991b1b,#2563eb,#16a34a)', dex: 6 }
  ];

  const DEFAULT_DECK = ['c01', 'c02', 'c06', 'c11', 'c16', 'c20', 'c21', 'c25', 't01', 't02', 't03', 't04'];

  function loadSave() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      const liveCards = raw.liveCards && typeof raw.liveCards === 'object' ? raw.liveCards : {};
      Object.values(liveCards).forEach(c => { if (c && c.id && !CARD_BY_ID[c.id]) CARD_BY_ID[c.id] = c; });
      const owned = raw.owned && typeof raw.owned === 'object' && Object.keys(raw.owned).length
        ? raw.owned
        : Object.fromEntries(DEFAULT_DECK.map(id => [id, 2]));
      const baseDeck = Array.isArray(raw.deck) && raw.deck.length
        ? raw.deck.filter(id => CARD_BY_ID[id]).slice(0, 60)
        : DEFAULT_DECK.slice();
      const decks = Array.isArray(raw.decks) && raw.decks.length
        ? raw.decks.map(d => ({ id: d.id || ('d-' + Math.random().toString(36).slice(2, 6)), name: String(d.name || 'Deck').slice(0, 28), cards: Array.isArray(d.cards) ? d.cards.filter(id => CARD_BY_ID[id]).slice(0, 60) : [] }))
        : [{ id: 'deck-main', name: 'Main Deck', cards: baseDeck }];
      const activeDeckId = decks.some(d => d.id === raw.activeDeckId) ? raw.activeDeckId : decks[0].id;
      const binders = Array.isArray(raw.binders) && raw.binders.length
        ? raw.binders.map(b => ({ id: b.id || ('b-' + Math.random().toString(36).slice(2, 6)), name: String(b.name || 'Binder').slice(0, 28), cards: Array.isArray(b.cards) ? [...new Set(b.cards.filter(id => CARD_BY_ID[id]))] : [] }))
        : [{ id: 'binder-fav', name: 'Favorites', cards: [] }, { id: 'binder-anniv', name: '30th Anniversary', cards: [] }];
      const activeBinderId = binders.some(b => b.id === raw.activeBinderId) ? raw.activeBinderId : binders[0].id;
      const activeDeck = decks.find(d => d.id === activeDeckId) || decks[0];
      return {
        owned,
        liveCards,
        decks,
        activeDeckId,
        deck: activeDeck.cards.slice(),
        binders,
        activeBinderId,
        starter: Number(raw.starter) || 0,
        wins: Number(raw.wins) || 0,
        packs: Number(raw.packs) || 0,
        gift: raw.gift && typeof raw.gift === 'object' ? raw.gift : {}
      };
    } catch {
      const def = DEFAULT_DECK.slice();
      return {
        owned: Object.fromEntries(DEFAULT_DECK.map(id => [id, 2])),
        liveCards: {},
        decks: [{ id: 'deck-main', name: 'Main Deck', cards: def }],
        activeDeckId: 'deck-main',
        deck: def.slice(),
        binders: [{ id: 'binder-fav', name: 'Favorites', cards: [] }, { id: 'binder-anniv', name: '30th Anniversary', cards: [] }],
        activeBinderId: 'binder-fav',
        wins: 0,
        packs: 0
      };
    }
  }

  let SAVE = loadSave();
  /* Everyone owns the cards of the seven starter decks, one deck for each element. */
  function giveStarters(save) {
    RULES.STARTERS.forEach(d => {
      const n = {};
      d.cards.forEach(id => { if (!RULES.isEnergy(RULES.BY[id])) n[id] = (n[id] || 0) + 1; });
      Object.entries(n).forEach(([id, k]) => { save.owned[id] = Math.max(save.owned[id] || 0, k); });
    });
  }
  if (!SAVE.starter) {
    giveStarters(SAVE);
    // The old 12-card starter deck goes away if it was never changed; decks the player built stay.
    const old = DEFAULT_DECK.slice().sort().join();
    SAVE.decks = [...RULES.STARTERS.map(d => ({ id: d.id, name: d.name, cards: d.cards.slice() })), ...SAVE.decks.filter(d => d.cards.slice().sort().join() !== old)];
    SAVE.activeDeckId = 'starter-fire';
    SAVE.starter = 1;
  }
  // One wallet for the whole site: the same coins as every other game.
  const wallet = () => (typeof window.coins === 'function' ? window.coins() : 0);
  if (!SAVE.liveCards || typeof SAVE.liveCards !== 'object') SAVE.liveCards = {};
  Object.values(SAVE.liveCards).forEach(c => { if (c && c.id && !CARD_BY_ID[c.id]) CARD_BY_ID[c.id] = c; });
  function getActiveDeck() {
    if (!Array.isArray(SAVE.decks) || !SAVE.decks.length) {
      SAVE.decks = [{ id: 'd-main', name: 'My Deck', cards: Array.isArray(SAVE.deck) ? SAVE.deck.slice() : [] }];
      SAVE.activeDeckId = 'd-main';
    }
    let d = SAVE.decks.find(x => x.id === SAVE.activeDeckId);
    if (!d) { d = SAVE.decks[0]; SAVE.activeDeckId = d.id; }
    return d;
  }
  function getActiveBinder() {
    let b = SAVE.binders.find(x => x.id === SAVE.activeBinderId);
    if (!b) { b = SAVE.binders[0]; SAVE.activeBinderId = b.id; }
    return b;
  }
  function persist() {
    const ad = getActiveDeck();
    SAVE.deck = ad ? ad.cards.slice() : [];
    try { localStorage.setItem(STORE_KEY, JSON.stringify(SAVE)); } catch {}
  }

  let audioCtx = null;
  let SFX_MUTED = localStorage.getItem('amlq-tcg-mute') === '1';
  function sfx(type) {
    if (SFX_MUTED) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const bell = (f, d, dur, v) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f, now + d);
        g.gain.setValueAtTime(0.0001, now + d);
        g.gain.linearRampToValueAtTime(v || 0.08, now + d + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0005, now + d + dur);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(now + d); o.stop(now + d + dur + 0.03);
      };
      const swoosh = (dur, fStart, fEnd, v) => {
        const len = Math.floor(audioCtx.sampleRate * dur);
        const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
        const src = audioCtx.createBufferSource(); src.buffer = buf;
        const flt = audioCtx.createBiquadFilter(); flt.type = 'bandpass'; flt.Q.value = 1.6;
        flt.frequency.setValueAtTime(fStart, now);
        flt.frequency.exponentialRampToValueAtTime(fEnd, now + dur);
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(v || 0.14, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(flt); flt.connect(g); g.connect(audioCtx.destination);
        src.start(now);
      };
      if (type === 'rip') {
        // Realistic foil booster pack crinkle + serrated tear sound
        const len = Math.floor(audioCtx.sampleRate * 0.36);
        const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const t = i / len;
          const crinkle = (Math.sin(i * 0.045) * 0.5 + 0.5) * (Math.random() > 0.35 ? 1 : 0.25);
          const env = t < 0.12 ? t / 0.12 : Math.pow(1 - (t - 0.12) / 0.88, 1.3);
          data[i] = (Math.random() * 2 - 1) * crinkle * env;
        }
        const src = audioCtx.createBufferSource(); src.buffer = buf;
        const hp = audioCtx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
        const bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.1;
        bp.frequency.setValueAtTime(2400, now); bp.frequency.exponentialRampToValueAtTime(5200, now + 0.34);
        const g = audioCtx.createGain(); g.gain.setValueAtTime(0.24, now); g.gain.exponentialRampToValueAtTime(0.002, now + 0.36);
        src.connect(hp); hp.connect(bp); bp.connect(g); g.connect(audioCtx.destination);
        src.start(now);
      } else if (type === 'rare') {
        // Warm shimmering crystal harp arpeggio (Cmaj9) for EX / SIR / Crown hits
        [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => bell(f, i * 0.055, 0.42, 0.075));
      } else if (type === 'energy') {
        // Crisp real card slide brush (paper snap, no beep)
        swoosh(0.09, 1400, 3600, 0.11);
      } else if (type === 'hit') {
        // Soft low thump
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(140, now); o.frequency.exponentialRampToValueAtTime(48, now + 0.14);
        g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        o.connect(g); g.connect(audioCtx.destination); o.start(now); o.stop(now + 0.16);
      } else if (type === 'evolve') {
        [440, 554.37, 659.25, 880].forEach((f, i) => bell(f, i * 0.05, 0.26, 0.07));
      } else if (type === 'win') {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, i * 0.08, 0.36, 0.085));
      }
    } catch {}
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function ensureStyle() {
    if (document.getElementById('pocket-tcg-css')) return;
    const st = document.createElement('style');
    st.id = 'pocket-tcg-css';
    st.textContent = `
      .ptcg-card{position:relative;border-radius:15px;padding:9px;color:#fff;border:3px solid #cbd5e1;box-shadow:0 10px 24px rgba(0,0,0,.42),inset 0 0 0 1px rgba(255,255,255,.35);display:flex;flex-direction:column;gap:5px;height:100%;box-sizing:border-box;overflow:hidden;transition:transform .18s ease,box-shadow .18s ease}
      .ptcg-card:hover{transform:translateY(-3px)}
      .ptcg-card.holo::after,.ptcg-card.ex::after,.ptcg-card.sir::after,.ptcg-card.crown::after{content:'';position:absolute;inset:-45%;background:linear-gradient(125deg,transparent 28%,rgba(255,255,255,.36) 46%,rgba(253,224,71,.34) 52%,rgba(236,72,153,.28) 58%,transparent 72%);animation:ptcgShimmer 2.8s linear infinite;pointer-events:none;z-index:3}
      .ptcg-card.ex{border-color:#93c5fd;box-shadow:0 0 0 1px rgba(147,197,253,.55),0 12px 28px rgba(0,0,0,.45)}
      .ptcg-card.sir{border-color:#f472b6;box-shadow:0 0 16px rgba(244,114,182,.45),0 12px 30px rgba(0,0,0,.5)}
      .ptcg-card.crown{border-color:#fde047;box-shadow:0 0 22px rgba(250,204,21,.6),0 14px 32px rgba(0,0,0,.55)}
      .ptcg-real-wrap{position:relative;border-radius:14px;overflow:hidden;aspect-ratio:63/88;background:#111827;box-shadow:0 12px 28px rgba(0,0,0,.5);transition:transform .2s ease}
      .ptcg-real-wrap:hover{transform:translateY(-4px) scale(1.02)}
      .ptcg-real-wrap img{width:100%;height:100%;object-fit:cover;display:block}
      .ptcg-real-wrap.holo::after,.ptcg-real-wrap.ex::after,.ptcg-real-wrap.sir::after,.ptcg-real-wrap.crown::after{content:'';position:absolute;inset:-45%;background:linear-gradient(125deg,transparent 30%,rgba(255,255,255,.28) 48%,rgba(253,224,71,.24) 55%,transparent 70%);animation:ptcgShimmer 3s linear infinite;pointer-events:none}
      .ptcg-head{display:flex;justify-content:space-between;align-items:center;gap:5px;flex-wrap:nowrap;min-height:28px}
      .ptcg-stage{font-size:8.5px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;padding:2px 6px;border-radius:999px;background:linear-gradient(90deg,#e2e8f0,#94a3b8);color:#0f172a;display:inline-block;margin-bottom:2px}
      .ptcg-stage.mega{background:linear-gradient(90deg,#fde047,#f97316,#ec4899);color:#0f172a}
      .ptcg-art{height:108px;flex:0 0 108px;border-radius:10px;background:radial-gradient(circle at 50% 42%,rgba(255,255,255,.32),rgba(0,0,0,.32));border:2px solid rgba(255,255,255,.45);box-shadow:inset 0 2px 8px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden}
      .ptcg-art img{max-height:100px;max-width:94%;object-fit:contain;filter:drop-shadow(0 8px 12px rgba(0,0,0,.5));pointer-events:none}
      .ptcg-mvs{display:flex;flex-direction:column;gap:4px;flex:1 1 auto}
      .ptcg-mv{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 7px;border-radius:8px;background:rgba(0,0,0,.32);font-size:11px;line-height:1.25}
      .ptcg-meta{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:nowrap;font-size:9.5px;opacity:.92;white-space:nowrap;margin-top:auto;padding-top:3px;border-top:1px solid rgba(255,255,255,.18)}
      .ptcg-pack{border-radius:18px;padding:14px 12px 12px;border:2px solid rgba(255,255,255,.38);box-shadow:0 14px 30px rgba(0,0,0,.45),inset 0 10px 0 -6px rgba(255,255,255,.25),inset 0 -10px 0 -6px rgba(0,0,0,.35);display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:8px;color:#fff;cursor:pointer;position:relative;overflow:hidden;min-height:252px;transition:transform .18s ease,box-shadow .18s ease}
      .ptcg-pack:hover{transform:translateY(-5px) scale(1.02);box-shadow:0 20px 38px rgba(0,0,0,.55)}
      .ptcg-pack::before{content:'';position:absolute;inset:0;background:linear-gradient(120deg,transparent 25%,rgba(255,255,255,.26) 50%,transparent 75%);animation:ptcgShimmer 3s linear infinite;pointer-events:none}
      .ptcg-stage-box{position:relative;min-height:430px;border-radius:20px;background:radial-gradient(circle at 50% 35%,color-mix(in srgb,var(--co) 22%,#1e1b4b),#090910 78%);border:1px solid var(--line);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px 16px;overflow:hidden;user-select:none;touch-action:none;color:#fff}
      .ptcg-stage-box h3{color:#fff!important}.ptcg-stage-box p.mut{color:#cdd2e8!important}.ptcg-stage-box .tag{color:#e2e5f5!important;border:1px solid #ffffff4d!important;background:#ffffff14!important}
      .ptcg-stage-box .btn{background:#fff!important;color:#14141c!important;border-color:#fff!important}.ptcg-stage-box .btn.alt{background:transparent!important;color:#fff!important;border-color:#ffffff66!important}.ptcg-stage-box .btn:disabled{background:#ffffff1f!important;color:#e2e5f5!important;border-color:transparent!important;opacity:1}
      .ptcg-big-pack{position:relative;width:215px;height:310px;border-radius:20px;border:2.5px solid rgba(255,255,255,.45);box-shadow:0 24px 50px rgba(0,0,0,.65);display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:44px 14px 18px;color:#fff;overflow:hidden;transition:transform .25s ease}
      .ptcg-pack-cap{position:absolute;top:0;left:0;right:0;height:38px;background:repeating-linear-gradient(90deg,rgba(255,255,255,.22) 0 4px,rgba(0,0,0,.18) 4px 8px);border-bottom:2px dashed rgba(255,255,255,.8);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;letter-spacing:.08em;z-index:4;transition:transform .42s cubic-bezier(.2,.8,.2,1),opacity .42s ease;cursor:ew-resize}
      .ptcg-big-pack.ripping .ptcg-pack-cap{transform:translate(36px,-75px) rotate(14deg);opacity:0}
      .ptcg-big-pack.ripping{animation:ptcgPackPop .45s ease forwards}
      .ptcg-slice-bar{position:absolute;top:36px;left:0;height:4px;background:linear-gradient(90deg,#fde047,#fff,#f472b6);box-shadow:0 0 14px #fde047;z-index:5;width:0;pointer-events:none;transition:width .05s linear}
      .ptcg-flash{position:absolute;inset:0;background:radial-gradient(circle,#fff 0%,#fde047 38%,transparent 72%);opacity:0;pointer-events:none;z-index:8}
      .ptcg-flash.go{animation:ptcgFlash .65s ease-out forwards}
      .ptcg-pt{position:absolute;width:8px;height:8px;border-radius:50%;pointer-events:none;z-index:7;animation:ptcgBurst .85s cubic-bezier(.1,.8,.2,1) forwards}
      .ptcg-rev-card{width:min(260px,78vw);cursor:pointer;animation:ptcgCardIn .38s cubic-bezier(.2,.9,.25,1) forwards}
      .ptcg-rev-card.big-hit{filter:drop-shadow(0 0 28px rgba(250,204,21,.75))}
      .ptcg-new-pill{position:absolute;top:8px;left:8px;z-index:6;padding:2px 8px;border-radius:999px;background:linear-gradient(90deg,#fde047,#f97316);color:#0f172a;font-size:10px;font-weight:900;letter-spacing:.06em;box-shadow:0 3px 10px rgba(0,0,0,.45)}
      .ptcg-mat{position:relative;border-radius:18px;padding:12px;background:radial-gradient(ellipse at 50% 50%,#1b2845 0%,#0d1426 62%,#090c17 100%);border:2px solid #263554;box-shadow:0 16px 38px rgba(0,0,0,.55),inset 0 0 60px rgba(56,189,248,.12);display:grid;gap:10px;overflow:hidden}
      .ptcg-mat::before{content:'';position:absolute;left:50%;top:50%;width:240px;height:240px;transform:translate(-50%,-50%);border-radius:50%;border:2px solid rgba(148,163,184,.14);box-shadow:0 0 40px rgba(56,189,248,.1);pointer-events:none}
      .ptcg-side-row{display:grid;grid-template-columns:68px minmax(0,1fr) 68px;gap:8px;align-items:center}
      .ptcg-pile{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:10.5px;font-weight:800;color:#cbd5e1}
      .ptcg-back{width:52px;height:72px;border-radius:7px;background:linear-gradient(145deg,#1d4ed8,#1e3a8a 55%,#0f172a);border:2px solid #facc15;box-shadow:3px 3px 0 rgba(0,0,0,.45),0 6px 12px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;font-size:18px;position:relative}
      .ptcg-back.red{background:linear-gradient(145deg,#b91c1c,#7f1d1d 55%,#1f0909)}
      .ptcg-bench-strip{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:7px 9px;border-radius:12px;background:rgba(0,0,0,.32);border:1.5px solid rgba(148,163,184,.22)}
      .ptcg-bench-strip.ai{border-color:rgba(248,113,113,.38)}
      .ptcg-bench-strip.pl{border-color:rgba(56,189,248,.42)}
      .ptcg-slot{min-height:88px;border-radius:9px;border:1.5px dashed rgba(148,163,184,.28);display:flex;align-items:center;justify-content:center;font-size:10.5px;color:rgba(148,163,184,.55)}
      .ptcg-bcard{position:relative;border-radius:9px;overflow:hidden;border:1.5px solid rgba(255,255,255,.32);background:#0f172a;cursor:pointer;padding:0;transition:transform .14s,border-color .14s;aspect-ratio:63/88;max-height:106px;margin:0 auto}
      .ptcg-bcard:hover{transform:translateY(-3px);border-color:#fde047}
      .ptcg-bcard img{width:100%;height:100%;object-fit:cover;display:block}
      .ptcg-bcard-hud{position:absolute;left:0;right:0;bottom:0;padding:2px 4px;background:rgba(0,0,0,.78);color:#fff;font-size:9.5px;font-weight:800;display:flex;justify-content:space-between;align-items:center}
      .ptcg-center-arena{display:flex;flex-direction:column;align-items:center;gap:10px;padding:6px 0;position:relative;z-index:1}
      .ptcg-active-wrap{display:flex;align-items:center;gap:12px;justify-content:center;flex-wrap:wrap}
      .ptcg-active-card{position:relative;width:136px;aspect-ratio:63/88;border-radius:11px;overflow:hidden;border:2px solid rgba(255,255,255,.45);box-shadow:0 12px 26px rgba(0,0,0,.6);background:#0f172a;flex:none}
      .ptcg-active-card.ai{border-color:rgba(248,113,113,.75);box-shadow:0 0 22px rgba(239,68,68,.28),0 10px 24px rgba(0,0,0,.6)}
      .ptcg-active-card.pl{border-color:rgba(56,189,248,.85);box-shadow:0 0 24px rgba(56,189,248,.32),0 10px 24px rgba(0,0,0,.6)}
      .ptcg-active-card img{width:100%;height:100%;object-fit:cover;display:block}
      .ptcg-dmg-badge{position:absolute;top:6px;right:6px;padding:2px 7px;border-radius:999px;background:#ef4444;color:#fff;font-size:11px;font-weight:900;box-shadow:0 2px 8px rgba(0,0,0,.6)}
      .ptcg-en-badge{position:absolute;bottom:6px;left:6px;padding:2px 7px;border-radius:999px;background:rgba(0,0,0,.8);border:1px solid #fde047;color:#fde047;font-size:11px;font-weight:900}
      .ptcg-hp-pill{position:absolute;top:6px;left:6px;padding:2px 7px;border-radius:999px;background:rgba(0,0,0,.82);color:#4ade80;font-size:10.5px;font-weight:900}
      .ptcg-hand-fan{display:flex;gap:8px;overflow-x:auto;padding:8px 4px 4px;justify-content:safe center;-webkit-overflow-scrolling:touch}
      .ptcg-hcard{position:relative;flex:0 0 96px;aspect-ratio:63/88;border-radius:10px;overflow:hidden;border:2px solid rgba(255,255,255,.25);padding:0;background:#0f172a;cursor:pointer;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}
      .ptcg-hcard.playable{border-color:#fde047;box-shadow:0 0 14px rgba(253,224,71,.45);transform:translateY(-4px)}
      .ptcg-hcard:hover{transform:translateY(-10px) scale(1.06);z-index:4}
      .ptcg-hcard img{width:100%;height:100%;object-fit:cover;display:block}
      .ptcg-hcard-tag{position:absolute;top:4px;right:4px;padding:1px 6px;border-radius:999px;background:#fde047;color:#0f172a;font-size:9px;font-weight:900;box-shadow:0 2px 6px rgba(0,0,0,.5)}
      @media(max-width:560px){.ptcg-side-row{grid-template-columns:50px minmax(0,1fr) 50px;gap:5px}.ptcg-back{width:42px;height:58px;font-size:14px}.ptcg-active-card{width:112px}.ptcg-hcard{flex:0 0 82px}}
      .ptcg-page{max-width:1080px;margin:0 auto;display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}
      .dashboard-head.ptcg-top{margin:0;display:flex;flex-wrap:nowrap;align-items:center;justify-content:flex-start;gap:12px}
      .ptcg-top h2{margin:0;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .ptcg-stats{display:flex;align-items:center;gap:14px;font-size:14px;font-weight:700;color:var(--ink)}
      .ptcg-stats>*{display:inline-flex;align-items:center;gap:6px}
      .ptcg-coins{color:#facc15}
      .ptcg-new{position:absolute;top:10px;right:10px;z-index:2;padding:3px 9px;border-radius:999px;background:#facc15;color:#1c1917;font-size:11.5px;font-weight:800}
      .ptcg-stats svg,.ptcg-acts svg{display:block;margin:0}
      .ptcg-stats button{width:40px;height:40px;justify-content:center;border:0;border-radius:50%;background:none;color:inherit;cursor:pointer}
      .ptcg-stats button:hover{background:color-mix(in srgb,var(--co) 16%,transparent)}
      .ptcg-tabs{width:fit-content}
      .card.ptcg-panel{padding:14px;display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}
      .ptcg-tools{display:flex;align-items:center;gap:10px;min-width:0}
      .ptcg-tools input{flex:1 1 180px;min-width:0;width:auto;margin:0;min-height:42px;padding:6px 12px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font-size:14px}
      .ptcg-tools>div{flex:0 1 auto;min-width:0}
      .ptcg-pickers{display:flex;gap:8px}.ptcg-page .ptcg-pickers :is(select,.chip){min-height:42px;margin:0;width:auto;white-space:nowrap}
      .ptcg-filters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;padding:14px;border:1px solid var(--line);border-radius:14px;background:var(--bg)}.ptcg-filters label{display:grid;gap:5px;margin:0;font-size:13px;color:var(--mut)}.ptcg-page .ptcg-filters select{width:100%;min-height:42px;margin:0}.ptcg-fltend{grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap}
      .ptcg-manage{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 14px;border:1px solid var(--line);border-radius:14px;background:var(--bg)}.ptcg-page .ptcg-manage :is(.chip,.btn){min-height:40px;margin:0}.ptcg-manage>:first-child{margin-right:auto}.ptcg-page .ptcg-danger{background:#dc2626;border-color:#dc2626;color:#fff}
      .ptcg-scroll{display:flex;gap:6px;min-width:0;overflow-x:auto;scrollbar-width:none}
      .ptcg-scroll::-webkit-scrollbar{display:none}
      .ptcg-page .ptcg-scroll .chip,.ptcg-page .ptcg-acts :is(.chip,.btn){flex:none;margin:0;min-height:38px;padding:4px 12px;font-size:13px;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;gap:5px}
      .ptcg-page .ptcg-acts{display:flex;gap:6px;flex:none}
      .ptcg-box{display:grid;gap:12px;padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--bg);grid-template-columns:minmax(0,1fr)}
      .ptcg-box p{margin:0;font-size:13px}
      .ptcg-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:0}
      .ptcg-deck{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:8px}
      html:has(.tb){overflow:hidden}
      .ptcg-price{display:block;text-align:center;font-size:14px;font-weight:700;color:#facc15;min-height:20px}
      :root[data-theme=light] .ptcg-price{color:#92600a}
      .ptcg-rev-card .ptcg-price{font-size:20px;margin-top:4px}
      .ptcg-box h4{margin:0 0 8px;font-size:15px}
      .ptcg-plan{display:grid;gap:10px}.ptcg-plan-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.ptcg-plan-top b{font-size:17px}.ptcg-plan-top span{color:var(--mut)}.ptcg-plan-top .btn{margin:0 0 0 auto}.ptcg-plan ul{margin:0;padding-left:20px;font-size:14px;display:grid;gap:4px}
      .ptcg-todos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.ptcg-todo{display:grid;grid-template-columns:1fr auto;gap:6px 10px;margin:0;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--zone);color:var(--ink);font:inherit;text-align:left;cursor:pointer}.ptcg-todo small{color:var(--mut);font-size:13px}.ptcg-todo>small,.ptcg-todo>i{grid-column:1/-1}.ptcg-todo>i{height:6px;border-radius:3px;background:var(--line);overflow:hidden}.ptcg-todo u{display:block;height:100%;background:#facc15}.ptcg-todo.ok u{background:#4ade80}
      .ptcg-energy{display:grid;grid-template-columns:repeat(auto-fill,minmax(214px,1fr));gap:8px}.ptcg-en{display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid var(--line);border-radius:12px}.ptcg-en>span{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--c);color:#10141f}.ptcg-en svg{width:18px;height:18px}.ptcg-en b{flex:1;font-size:14px}.ptcg-en strong{min-width:20px;text-align:center}.ptcg-page .ptcg-en .chip{margin:0;width:40px;min-height:40px;padding:0;justify-content:center;font-size:18px}
      .ptcg-thumb{position:relative;aspect-ratio:63/88;padding:0;border:0;border-radius:7px;overflow:hidden;background:#111827;cursor:pointer}
      .ptcg-thumb img{width:100%;height:100%;object-fit:cover;display:block}
      .ptcg-thumb b,.ptcg-thumb i{position:absolute;padding:1px 5px;border-radius:999px;background:rgba(0,0,0,.8);color:#fff;font:700 11px/1.4 Inter,sans-serif}
      .ptcg-thumb b{left:3px;bottom:3px}.ptcg-thumb i{right:3px;top:3px;opacity:0}
      .ptcg-thumb:is(:hover,:focus-visible) i{opacity:1}
      .ptcg-gap{border:1.5px dashed var(--line);background:none;cursor:default}
      .ptcg-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:14px 12px}
      .ptcg-page .ptcg-foot{width:100%;justify-content:center;min-height:38px;margin:0;font-size:13px}
      .ptcg-step{display:flex;align-items:center;gap:4px}
      .ptcg-step b{flex:1;text-align:center;font-size:12.5px;white-space:nowrap}
      .ptcg-page .ptcg-step .chip{width:40px;min-height:38px;padding:0;margin:0;justify-content:center;font-size:17px}
      .ptcg-empty{grid-column:1/-1;margin:0;padding:24px;text-align:center}
      img[data-tcg-alts]:not([data-ok]){object-position:-9999px 0;background:linear-gradient(100deg,#1e293b 35%,#334155 50%,#1e293b 65%) 0 0/220% 100%;animation:ptcgWait 1.3s linear infinite}
      @keyframes ptcgWait{from{background-position:180% 0}to{background-position:-40% 0}}
      @media(prefers-reduced-motion:reduce){img[data-tcg-alts]:not([data-ok]){animation:none}}
      .ptcg-noart{display:grid;place-items:center;width:100%;height:100%;padding:4px;text-align:center;font-size:11px;font-weight:700;color:#e2e8f0;box-sizing:border-box}
      .ptcg-packs{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px}
      .ptcg-packs .ptcg-pack{min-height:0;height:228px;padding:14px 10px 12px;gap:4px;justify-content:flex-end;font-family:inherit}
      .ptcg-pack-logo{height:40px;max-width:88%;object-fit:contain;filter:drop-shadow(0 3px 6px rgba(0,0,0,.6));flex:none}
      .ptcg-pack-art{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center}
      .ptcg-pack-art img{height:100%;max-height:124px;max-width:90%;object-fit:contain;filter:drop-shadow(0 8px 14px rgba(0,0,0,.55))}
      .ptcg-pack>b{font-size:14.5px;line-height:1.2;text-align:center;text-shadow:0 1px 3px rgba(0,0,0,.5)}
      .ptcg-pack>small{font-size:12px;font-weight:600;text-shadow:0 1px 3px rgba(0,0,0,.6)}
      .ptcg-page .ptcg-more{justify-self:center}
      .ptcg-rates summary{cursor:pointer;font-size:15px;font-weight:600;padding:12px 0}.ptcg-rates p{margin:10px 0 0;font-size:14px}
      .ptcg-odds{width:100%;max-width:640px;border-collapse:collapse;font-size:15px}.ptcg-odds th,.ptcg-odds td{padding:9px 8px;border-bottom:1px solid var(--line);text-align:right;font-weight:500;vertical-align:top}.ptcg-odds tbody th,.ptcg-odds thead th:first-child{text-align:left;padding-left:0}.ptcg-odds thead th{font-weight:700}.ptcg-odds small{display:block;color:var(--mut);font-size:13px}.ptcg-odds .on{background:var(--zone)}
      .ptcg-luck{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:100%;max-width:560px}.ptcg-luck .chip{display:grid;gap:1px;justify-items:center;align-content:start;min-height:78px;padding:10px 6px;border-radius:10px;white-space:normal;text-align:center;line-height:1.25}.ptcg-luck b{font-size:15px}.ptcg-luck small{font-size:13px;opacity:.85}.ptcg-luck span{margin-top:3px;font-size:14px;font-weight:600}
      .ptcg-page .ptcg-luck .chip{border:1px solid #ffffff59!important;background:none!important;color:#fff!important}.ptcg-page .ptcg-luck .chip:hover{border-color:#fff!important}.ptcg-page .ptcg-luck .chip.on{background:#fff!important;color:#171717!important;border-color:#fff!important}.ptcg-stage-box>.mut{color:#d6d6d6}
      .ptcg-mat{grid-template-columns:minmax(0,1fr)}
      .ptcg-turn{display:flex;align-items:baseline;gap:8px;font-size:12.5px;color:#cbd5e1;white-space:nowrap}
      .ptcg-turn b{font-size:15px;color:#f1f5f9}.ptcg-turn b.on{color:#4ade80}
      .ptcg-mat .ptcg-acts .chip{background:rgba(15,23,42,.7);color:#e2e8f0;border-color:rgba(148,163,184,.35)}
      .ptcg-log{padding:8px 12px;border-radius:10px;background:rgba(15,23,42,.82);color:#f1f5f9;font-size:13.5px;font-weight:600;text-align:center}
      .ptcg-err{padding:8px 12px;border-radius:10px;background:rgba(239,68,68,.2);border:1px solid #ef4444;color:#fecaca;font-size:13px}
      .ptcg-side{position:relative;display:grid;grid-template-columns:96px minmax(0,1fr) 96px;align-items:center;padding:7px 12px;border-radius:12px;background:rgba(0,0,0,.28)}
      .ptcg-who{display:grid;gap:3px;font-size:13px;color:#e2e8f0;min-width:0}.ptcg-who b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ptcg-who small{font-size:12px;color:#cbd5e1}
      .ptcg-bench-row{display:flex;justify-content:center;gap:10px}
      .ptcg-bench-row .ptcg-slot,.ptcg-bench-row .ptcg-bcard{width:62px;height:86px;min-height:0;max-height:none;aspect-ratio:auto;margin:0;box-sizing:border-box;flex:none}
      .ptcg-side.ai .ptcg-bcard{cursor:default}
      .ptcg-bcard-hud{font-size:11px}
      .ptcg-duel{position:relative;z-index:1;display:grid;grid-template-columns:minmax(150px,210px) auto 28px auto minmax(150px,210px);grid-template-areas:"moves me vs foe info";justify-content:center;align-items:center;gap:16px;padding:4px 0}
      .ptcg-fighter{display:grid;justify-items:center;gap:5px;font-size:13.5px;color:#f1f5f9;text-align:center;grid-area:foe}
      .ptcg-fighter.ptcg-drop{grid-area:me}
      .ptcg-fighter .ptcg-active-card{width:148px}
      .ptcg-ko{display:grid;place-items:center;color:#94a3b8;font-weight:700}
      .ptcg-hp-pill,.ptcg-dmg-badge,.ptcg-en-badge{font-size:12px}
      .ptcg-vs{grid-area:vs;font-weight:900;color:#94a3b8;text-align:center}
      .ptcg-moves{grid-area:moves;display:grid;gap:7px}
      .ptcg-page .ptcg-moves .btn{margin:0;width:100%;min-height:40px;padding:5px 12px;font-size:13.5px;display:flex;align-items:center;justify-content:center;gap:8px;line-height:1.2}
      .ptcg-moves .btn small{font-size:12px;opacity:.85;white-space:nowrap}
      .ptcg-foe{grid-area:info;display:grid;gap:4px;font-size:13px;color:#e2e8f0}.ptcg-foe small{font-size:12px;color:#fca5a5}
      .ptcg-hcard{touch-action:pan-x}.ptcg-hcard-tag{font-size:11px}
      @media(max-width:700px){
        .ptcg-page{gap:10px}.ptcg-top h2{font-size:22px!important}.ptcg-stats{gap:10px}
        .ptcg-tabs{width:100%}.ptcg-page .ptcg-tabs .chip{flex:1 1 auto;justify-content:center;min-height:42px;padding:5px 8px}
        .card.ptcg-panel{padding:10px;gap:12px}
        .ptcg-filters{grid-template-columns:repeat(2,minmax(0,1fr))}.ptcg-pickers select{flex:1;min-width:0}.ptcg-page .ptcg-pickers :is(select,.chip),.ptcg-page .ptcg-filters select{min-height:44px;font-size:16px}
        .ptcg-tools{flex-direction:column;align-items:stretch}.ptcg-tools input{flex:none;min-height:44px;font-size:16px}
        .ptcg-page .ptcg-scroll .chip,.ptcg-page .ptcg-acts :is(.chip,.btn),.ptcg-page .ptcg-foot,.ptcg-page .ptcg-step .chip{min-height:42px}
        .ptcg-box{padding:10px}.ptcg-box .ptcg-bar{flex-direction:column;align-items:stretch}.ptcg-box .ptcg-acts .btn{flex:1}
        .ptcg-deck{grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.ptcg-todos{grid-template-columns:1fr}.ptcg-thumb i{opacity:1}
        .ptcg-cards,.ptcg-packs{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.ptcg-packs .ptcg-pack{height:204px}
        .ptcg-mat{padding:9px;gap:8px}.ptcg-mat .ptcg-acts .chip{padding:4px 9px!important}
        .ptcg-turn{display:grid;gap:0}
        .ptcg-side{grid-template-columns:68px minmax(0,1fr);padding:6px 8px}
        .ptcg-bench-row{gap:7px;justify-content:flex-end}.ptcg-bench-row .ptcg-slot,.ptcg-bench-row .ptcg-bcard{width:52px;height:72px}
        .ptcg-duel{grid-template-columns:1fr 22px 1fr;grid-template-areas:"me vs foe" "moves moves moves";gap:8px}.ptcg-foe{display:none}
        .ptcg-fighter .ptcg-active-card{width:112px}
        .ptcg-moves{grid-template-columns:1fr 1fr}.ptcg-page .ptcg-moves .btn{min-height:44px}.ptcg-moves .btn:only-child{grid-column:1/-1}
      }
      .ptcg-hp{height:7px;flex:0 0 7px;border-radius:999px;background:rgba(0,0,0,.4);overflow:hidden}
      .ptcg-hp>i{display:block;height:100%;transition:width .28s ease}
      .ptcg-bench{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
      .ptcg-mini{border-radius:12px;padding:7px 6px;color:#fff;border:1.5px solid rgba(255,255,255,.25);display:flex;flex-direction:column;align-items:center;gap:3px;font-size:11px;text-align:center;cursor:pointer;position:relative;transition:transform .14s ease,border-color .14s ease}
      .ptcg-mini:hover{transform:translateY(-2px);border-color:#fde047}
      .ptcg-mini img{height:46px;object-fit:contain;filter:drop-shadow(0 3px 6px rgba(0,0,0,.4))}
      .ptcg-hand{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 8px;-webkit-overflow-scrolling:touch}
      .ptcg-hand-card{flex:0 0 134px;border-radius:13px;padding:8px;color:#fff;border:1.5px solid rgba(255,255,255,.26);display:flex;flex-direction:column;gap:4px;font-size:11.5px;text-align:left;cursor:pointer;position:relative;transition:transform .14s ease,box-shadow .14s ease}
      .ptcg-hand-card.playable{border-color:#fde047;box-shadow:0 0 0 1px rgba(253,224,71,.45),0 6px 16px rgba(0,0,0,.35)}
      .ptcg-hand-card:hover{transform:translateY(-3px)}
      .ptcg-hand-card{touch-action:none}
      .ptcg-drag-ghost{border-radius:13px;box-shadow:0 18px 40px rgba(0,0,0,.6)}
      /* Drop zones light up while you drag a card */
      .ptcg-drop-armed{outline:2px dashed rgba(56,189,248,.5);outline-offset:3px;border-radius:12px;transition:outline-color .15s,background .15s}
      .ptcg-drop-over{outline:2px solid #38bdf8;outline-offset:3px;background:rgba(56,189,248,.12)}
      .ptcg-hand-card img{height:52px;margin:0 auto;object-fit:contain}
      .ptcg-orb{display:inline-block;width:11px;height:11px;border-radius:50%;border:1.5px solid currentColor;margin-right:3px;vertical-align:middle}
      .ptcg-orb.on{background:currentColor;box-shadow:0 0 7px currentColor}
      .ptcg-hit{animation:ptcgShake .4s ease}
      .ptcg-hit::after{content:"";position:absolute;inset:0;border-radius:inherit;background:radial-gradient(circle at 50% 45%,rgba(255,255,255,.95),rgba(255,120,120,.5) 55%,transparent 72%);mix-blend-mode:screen;animation:ptcgFlash .4s ease;pointer-events:none;z-index:4}
      .ptcg-pop{animation:ptcgPop .3s ease}
      .ptcg-lunge-pl{animation:ptcgLungeUp .34s cubic-bezier(.3,1.4,.5,1)}
      .ptcg-lunge-ai{animation:ptcgLungeDown .34s cubic-bezier(.3,1.4,.5,1)}
      @keyframes ptcgLungeUp{0%{transform:translateY(0)}40%{transform:translateY(-16px) scale(1.04)}100%{transform:translateY(0)}}
      @keyframes ptcgLungeDown{0%{transform:translateY(0)}40%{transform:translateY(16px) scale(1.04)}100%{transform:translateY(0)}}
      /* Floating damage number that rises and fades */
      .ptcg-dmg-float{position:absolute;top:34%;left:50%;transform:translateX(-50%);font:900 30px 'Space Grotesk',Inter,sans-serif;color:#ff5a5a;text-shadow:0 2px 0 #7a0000,0 0 14px rgba(255,60,60,.8);z-index:6;pointer-events:none;animation:ptcgDmgRise 1s cubic-bezier(.2,.8,.3,1) forwards}
      .ptcg-dmg-float.heal{color:#5aff9a;text-shadow:0 2px 0 #006b2f,0 0 14px rgba(60,255,140,.8)}
      @keyframes ptcgDmgRise{0%{opacity:0;transform:translateX(-50%) translateY(10px) scale(.6)}20%{opacity:1;transform:translateX(-50%) translateY(-4px) scale(1.15)}45%{transform:translateX(-50%) translateY(-14px) scale(1)}100%{opacity:0;transform:translateX(-50%) translateY(-42px) scale(.95)}}
      /* Knock-out faint */
      .ptcg-faint{animation:ptcgFaint .6s ease forwards}
      @keyframes ptcgFaint{0%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(.7) rotate(6deg)}}
      @media(prefers-reduced-motion:reduce){.ptcg-hit,.ptcg-hit::after,.ptcg-lunge-pl,.ptcg-lunge-ai,.ptcg-dmg-float,.ptcg-faint{animation-duration:.01ms!important}}
      @keyframes ptcgShimmer{0%{transform:translateX(-70%)}100%{transform:translateX(70%)}}
      @keyframes ptcgShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
      @keyframes ptcgPop{0%{transform:scale(.94)}60%{transform:scale(1.03)}100%{transform:scale(1)}}
      @keyframes ptcgPackPop{0%{transform:scale(1)}45%{transform:scale(1.08)}100%{transform:scale(.85);opacity:0}}
      @keyframes ptcgFlash{0%{opacity:0}25%{opacity:.92}100%{opacity:0}}
      @keyframes ptcgBurst{0%{transform:translate(0,0) scale(1);opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(.2);opacity:0}}
      @keyframes ptcgCardIn{0%{transform:translateY(28px) scale(.86) rotateY(32deg);opacity:0}100%{transform:translateY(0) scale(1) rotateY(0);opacity:1}}
    `;
    document.head.appendChild(st);
  }

  const ICON = {
    cards: '<rect x="8" y="3" width="12" height="16" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h9"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9 9.500h4.500a2 2 0 0 1 0 4H10"/>',
    cup: '<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 15v5M8.500 20h7"/>',
    sound: '<path d="M4 9.500v5h3.500L12 18V6L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
    muted: '<path d="M4 9.500v5h3.500L12 18V6L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>',
    pen: '<path d="M4 20l1-4L16.500 4.500l3 3L8 19z"/>',
    bin: '<path d="M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13"/>'
  };
  const icon = name => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;

  /* Card pictures come from two sites. If one is down or slow to answer, the next address is tried. */
  function tcgdexPic(ptcg, quality) {
    const [, series, num, part, no] = /^([a-z]+)(\d*)(?:pt(\d))?\/(.+)$/i.exec(ptcg || '') || [];
    if (!series) return '';
    const padded = series === 'sv' || series === 'swsh';
    const set = series + (series === 'sv' ? num.padStart(2, '0') : num) + (part ? '.' + part : '');
    return `https://assets.tcgdex.net/en/${series === 'xyp' ? 'xy' : series}/${set}/${padded ? no.padStart(3, '0') : no}/${quality}.webp`;
  }
  /* the same card's address on the other site: .../sv/sv03.5/007 is sv3pt5/7 */
  function ptcgId(url) {
    const m = /\/en\/(?:sv|swsh|sm|xy|bw|me)\/([a-z]+)(\d+)(?:\.(\d))?\/([^/]+)\//.exec(url || '');
    return m ? `${m[1]}${Number(m[2])}${m[3] ? 'pt' + m[3] : ''}/${m[4].replace(/^0+(?=\d)/, '')}` : '';
  }
  const SHARP = /\/high\.webp$/, SHARP_ASKED = new Set();
  /* pokemontcg.io answers an unknown card with a plain card back of this size */
  const notFound = img => img.naturalWidth === 640 && img.naturalHeight === 892 && /pokemontcg/.test(img.src);
  const PIC_OK = new Set(); // addresses that have loaded on this visit
  function cardPics(c, big) {
    const live = big ? [c.imgHi, c.imgLo] : [c.imgLo, c.imgHi];
    const id = c.ptcg || ptcgId(c.imgHi || c.imgLo);
    const scans = id ? [`https://images.pokemontcg.io/${id}.png`] : []; // the quicker of the two sites
    if (c.ptcg) live.push(tcgdexPic(c.ptcg, big ? 'high' : 'low'));
    const list = [...new Set([...scans, ...live].filter(Boolean))];
    const rank = u => PIC_OK.has(u) ? (SHARP.test(u) ? 2 : 1) : 0;
    return list.sort((a, b) => rank(b) - rank(a));
  }
  function picHTML(c, big = false, art = true) {
    const list = cardPics(c, big).filter(u => big || !SHARP.test(u) || PIC_OK.has(u));
    if (art && c.dex) list.push(ART_URL(c.dex));
    if (!list.length) return `<span class="ptcg-noart">${esc(c.name)}</span>`;
    return `<img src="${esc(list[0])}" data-tcg-alts="${esc(list.slice(1).join(' '))}" alt="${esc(c.name)}"${PIC_OK.has(list[0]) ? ' data-ok' : ''} loading="lazy" draggable="false">`;
  }
  document.addEventListener('load', e => {
    const img = e.target;
    if (!img?.matches?.('img[data-tcg-alts]')) return;
    if (notFound(img)) { img.dispatchEvent(new Event('error')); return; }
    PIC_OK.add(img.src); img.dataset.ok = '';
    /* the quick picture is small: swap in the sharp one once it has arrived */
    const sharp = img.dataset.tcgAlts.split(' ').find(u => SHARP.test(u));
    if (!sharp || SHARP.test(img.src) || SHARP_ASKED.has(sharp)) return;
    SHARP_ASKED.add(sharp);
    const big = new Image();
    big.onload = () => {
      PIC_OK.add(sharp);
      document.querySelectorAll('img[data-tcg-alts]').forEach(x => { if (x.dataset.tcgAlts.split(' ').includes(sharp)) x.src = sharp; });
    };
    big.src = sharp;
  }, true);
  /* A picture still not finished after 4 seconds: fetch the backup beside it and show whichever is ready first. */
  setInterval(() => {
    if (document.hidden) return;
    for (const img of document.querySelectorAll('img[data-tcg-alts]:not([data-ok])')) {
      const box = img.getBoundingClientRect();
      if (img.complete || !box.width || box.bottom < 0 || box.top > innerHeight) continue;
      const waited = Number(img.dataset.wait || 0) + 1;
      img.dataset.wait = waited;
      if (waited % 4) continue;
      const next = img.dataset.tcgAlts.split(' ').filter(u => /tcgdex|pokemontcg/.test(u))[waited / 4 - 1];
      if (!next) continue;
      const spare = new Image();
      spare.onload = () => { if (!notFound(spare) && img.isConnected && !('ok' in img.dataset)) img.src = next; };
      spare.src = next;
    }
  }, 1000);
  document.addEventListener('error', e => {
    const img = e.target;
    if (!img?.matches?.('img[data-tcg-alts]')) return;
    const [next, ...rest] = img.dataset.tcgAlts.split(' ').filter(Boolean);
    if (next) { img.dataset.tcgAlts = rest.join(' '); img.src = next; return; }
    const wrap = img.closest('.ptcg-real-wrap'), c = wrap && CARD_BY_ID[wrap.dataset.tcgInspect];
    if (c) {
      wrap.outerHTML = cardHTML({ ...c, ptcg: '', imgHi: '', imgLo: '' }, { count: STATE.tab === 'binder' ? SAVE.owned[c.id] : 0 });
      return;
    }
    const name = document.createElement('span');
    name.className = 'ptcg-noart'; name.textContent = img.alt;
    img.replaceWith(name);
  }, true);

  function cardImg(card, fallbackSym) {
    if (!card.dex) return `<span style="font-size:38px">${fallbackSym || '🎴'}</span>`;
    return `<img src="${ART_URL(card.dex)}" alt="${esc(card.name)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='block'"><span style="display:none;font-size:36px">${fallbackSym || '✨'}</span>`;
  }

  function energyPips(card, count) {
    const sym = TYPES[card.type]?.sym || '⚡';
    return sym.repeat(Math.min(5, count)) + (count > 5 ? `+${count - 5}` : '');
  }

  function rarSymbol(rar) {
    if (rar === 'Crown') return '👑';
    if (rar === 'SIR') return '★★★';
    if (rar === 'EX') return '★★';
    if (rar === 'Holo') return '★';
    if (rar === 'Rare') return '◆';
    return '●';
  }

  function cardHTML(card, opts = {}) {
    const t = TYPES[card.type] || TYPES.Fire;
    const rarCls = card.rar === 'Crown' ? ' crown' : card.rar === 'SIR' ? ' sir' : card.rar === 'EX' ? ' ex' : card.rar === 'Holo' ? ' holo' : '';
    const isTr = card.type === 'Trainer';
    const newBadge = opts.isNew ? '<span class="ptcg-new-pill">NEW</span>' : '';

    // Show exact original official Pokémon TCG card scan in Packs & Binder!
    if ((card.ptcg || card.imgHi) && opts.hp == null) {
      return `<div style="display:flex;flex-direction:column;gap:6px;height:100%">
        <div class="ptcg-real-wrap${rarCls}" data-tcg-inspect="${esc(card.id)}">
          ${newBadge}
          ${opts.count ? `<span style="position:absolute;bottom:8px;right:8px;z-index:6;font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;background:rgba(0,0,0,.72);color:#fff">×${opts.count}</span>` : ''}
          ${picHTML(card, true, false)}
        </div>
        ${opts.price === false ? '' : priceHTML(card)}
        ${opts.footer || ''}
      </div>`;
    }

    const hpCur = opts.hp != null ? opts.hp : card.hp;
    const hpPct = isTr ? 100 : Math.max(0, Math.min(100, Math.round((hpCur / card.hp) * 100)));
    const en = opts.energy || 0;
    const statusBadge = opts.status ? `<span style="position:absolute;top:5px;left:6px;font-size:10px;font-weight:800;padding:2px 6px;border-radius:999px;background:#ef4444;color:#fff">${esc(opts.status)}</span>` : '';
    return `
      <div class="ptcg-card${rarCls}${opts.hit ? ' ptcg-hit' : ''}" style="background:${t.bg}" ${opts.inspect ? `data-tcg-inspect="${esc(card.id)}"` : ''}>
        ${newBadge}
        <div class="ptcg-head">
          <div style="min-width:0;flex:1">
            <span class="ptcg-stage${card.stage === 'MEGA' ? ' mega' : ''}">${esc(card.stage)}${card.from ? ` · ${esc(card.from)}` : ''}</span>
            <b style="font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block">${esc(card.name)}</b>
          </div>
          ${isTr ? `<span style="flex:0 0 auto;font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;background:rgba(0,0,0,.35)">${esc(card.stage)}</span>`
            : `<span style="flex:0 0 auto;font-size:12.5px;font-weight:900;white-space:nowrap"><small style="font-size:9px;opacity:.85">HP</small> ${hpCur} ${t.sym}</span>`}
        </div>
        ${!isTr && opts.hp != null ? `<div class="ptcg-hp"><i style="width:${hpPct}%;background:${hpPct < 30 ? '#ef4444' : hpPct < 60 ? '#facc15' : '#4ade80'}"></i></div>` : ''}
        <div class="ptcg-art">
          ${cardImg(card, t.sym)}
          ${statusBadge}
          ${en > 0 ? `<span style="position:absolute;bottom:5px;left:6px;font-size:11px;font-weight:800;padding:2px 7px;border-radius:999px;background:rgba(0,0,0,.6)">${energyPips(card, en)} (${en})</span>` : ''}
          ${opts.count ? `<span style="position:absolute;bottom:5px;right:6px;font-size:10.5px;font-weight:800;padding:2px 6px;border-radius:999px;background:rgba(0,0,0,.65)">×${opts.count}</span>` : ''}
        </div>
        <div class="ptcg-mvs">
          ${card.ability ? `<div class="ptcg-mv" style="background:rgba(253,224,71,.2);border:1px solid rgba(253,224,71,.42)"><span><b>★ ${esc(card.ability.n)}:</b> ${esc(card.ability.tx)}</span></div>` : ''}
          ${isTr ? `<div class="ptcg-mv"><span>${esc(card.tx)}</span></div>` : `
            <div class="ptcg-mv">
              <span style="min-width:0"><b>${esc(card.m1.n)}</b> <small style="opacity:.85">${energyPips(card, card.m1.c)}</small>${card.m1.tx ? `<small style="display:block;opacity:.82;font-size:9.5px">${esc(card.m1.tx)}</small>` : ''}</span>
              <b style="flex:0 0 auto;font-size:13px">${card.m1.d}</b>
            </div>
            ${card.m2 ? `<div class="ptcg-mv">
              <span style="min-width:0"><b>${esc(card.m2.n)}</b> <small style="opacity:.85">${energyPips(card, card.m2.c)}</small>${card.m2.tx ? `<small style="display:block;opacity:.82;font-size:9.5px">${esc(card.m2.tx)}</small>` : ''}</span>
              <b style="flex:0 0 auto;font-size:13px">${card.m2.d}</b>
            </div>` : ''}
          `}
        </div>
        <div class="ptcg-meta">
          <span>${isTr ? 'TRAINER' : `Weak ${esc(t.weak)} ×2 · ↺${card.ret}`}</span>
          <span>${esc(card.setCode || 'PTCG')} ${esc(card.num || '')} <b>${rarSymbol(card.rar)}</b></span>
        </div>
        ${opts.footer || ''}
      </div>`;
  }

  const STATE = {
    tab: 'packs', // packs | binder | battle
    era: 'all', // all | mega | sv
    filterType: 'All',
    flt: { kind: '', mon: '', rar: '', set: '', stage: '', range: '', dup: false }, sort: 'new', fltOpen: false,
    manage: false, picked: new Set(), ask: '', undo: null,
    deckSubTab: 'decks', // decks | binders | owned
    ownedQ: '',
    stagePack: null, // selected pack ready to rip
    ripping: false,
    opened: null, // array of { card, isNew }
    revealIdx: 0, // 0..4 (1-by-1), 5 = summary grid
    openedPack: null,
    liveSets: null,
    liveLoading: false,
    liveErr: '',
    liveQ: '',
    liveShown: 24,
    liveSetCache: {},
    liveRippingBusy: false,
    online: null,        // { id, role:'p1'|'p2', oppName, status:'waiting'|'playing'|'done', unsub, err, moves }
    joinCode: '',
    battle: null
  };

  const isAdmin = () => { try { return ['admin', 'superadmin'].includes(accountRole()); } catch { return false; } };
  /* Admins open packs for free. Those cards can't be sold, so free packs never turn into coins on the leaderboard. */
  const packCost = () => isAdmin() ? 0 : luck().cost;
  const costText = () => isAdmin() ? 'Free' : packCost() + ' coins';
  function keepPull(id) {
    const isNew = !SAVE.owned[id];
    SAVE.owned[id] = (SAVE.owned[id] || 0) + 1;
    if (STATE.freePack) { SAVE.gift = SAVE.gift && typeof SAVE.gift === 'object' ? SAVE.gift : {}; SAVE.gift[id] = (SAVE.gift[id] || 0) + 1; }
    return isNew;
  }
  const oddsHTML = () => `<details class="ptcg-rates"><summary>Chances</summary><table class="ptcg-odds"><thead><tr><th></th>${LUCK.map((l, i) => `<th${i === luckNo() ? ' class="on"' : ''}>${l.name}</th>`).join('')}</tr></thead><tbody>
    ${[['A good card (ex or better)', hitChance], ['ex', l => l.ex], ['Illustration', l => l.sir], ['Gold', l => l.gold], ['All cards secret', l => l.god]].map(([n, f]) => `<tr><th>${n}</th>${LUCK.map((l, i) => `<td${i === luckNo() ? ' class="on"' : ''}>${pct(f(l))}<small>${oneIn(f(l))}</small></td>`).join('')}</tr>`).join('')}
    <tr><th>Coins</th>${LUCK.map((l, i) => `<td${i === luckNo() ? ' class="on"' : ''}>${isAdmin() ? 'Free' : l.cost}</td>`).join('')}</tr></tbody></table><p class="mut">Normal is the same as a real pack. Old sets without ex cards give a holo instead. You have opened ${SAVE.packs} packs.</p></details>`;
  const luckHTML = () => `<div class="ptcg-luck" role="group" aria-label="Luck">${LUCK.map((l, i) => `<button type="button" class="chip${i === luckNo() ? ' on' : ''}" aria-pressed="${i === luckNo()}" data-tcg-luck="${i}"><b>${l.name}</b><small>Good card ${oneIn(hitChance(l))}</small><span>${isAdmin() ? 'Free' : l.cost + ' coins'}</span></button>`).join('')}</div>`;
  /* Settings shows the same choice */
  window.tcgLuck = { list: () => LUCK.map((l, i) => [String(i), `${l.name} · ${isAdmin() ? 'free' : l.cost + ' coins'}`]), get: () => String(luckNo()), set(v) { v = +v; if (LUCK[v]) { if (typeof ls === 'object' && ls.set) ls.set(LUCK_KEY, v); else localStorage.setItem(LUCK_KEY, JSON.stringify(v)); } } };
  /* Admins only, and only their own cards. Undo stays until another delete or until the page is closed. */
  function deleteCards(what) {
    if (!isAdmin()) return;
    const save = JSON.stringify(SAVE);
    let n = 0;
    if (what === 'dup') {
      Object.keys(SAVE.owned).forEach(id => { if (SAVE.owned[id] > 1) { n += SAVE.owned[id] - 1; SAVE.owned[id] = 1; } });
    } else {
      const ids = what === 'all' ? Object.keys(SAVE.owned) : [...STATE.picked];
      ids.forEach(id => { if (SAVE.owned[id]) n += SAVE.owned[id]; delete SAVE.owned[id]; delete SAVE.liveCards[id]; });
      if (what === 'all') giveStarters(SAVE);
    }
    trimDecks();
    STATE.undo = { save, msg: `Deleted ${n} card${n === 1 ? '' : 's'}.` };
    STATE.picked.clear(); STATE.ask = '';
    persist();
  }
  // Decks and binders can only hold cards that are still owned.
  function trimDecks() {
    if (SAVE.gift) Object.keys(SAVE.gift).forEach(id => { const n = Math.min(SAVE.gift[id], SAVE.owned[id] || 0); if (n) SAVE.gift[id] = n; else delete SAVE.gift[id]; });
    SAVE.decks.forEach(d => { const used = {}; d.cards = d.cards.filter(id => { if (RULES.isEnergy(CARD_BY_ID[id])) return true; used[id] = (used[id] || 0) + 1; return used[id] <= (SAVE.owned[id] || 0); }); });
    SAVE.binders.forEach(b => { b.cards = b.cards.filter(id => SAVE.owned[id]); });
  }

  /* Selling cards for coins: S$1 of market price = 10 coins, at least 1. Each rarity has a top price, so opening packs and selling them can't make free coins.
     The free starter deck copies can't be sold. */
  const SELL_TOP = { Common: 5, Rare: 8, Holo: 20, EX: 40, SIR: 120, Crown: 200 }, SELL_NO_PRICE = { Common: 1, Rare: 2, Holo: 4, EX: 10, SIR: 30, Crown: 50 };
  const STARTER_COPIES = (() => { const x = { owned: {} }; giveStarters(x); return x.owned; })();
  const spareOf = id => Math.max(0, (SAVE.owned[id] || 0) - (STARTER_COPIES[id] || 0) - (SAVE.gift?.[id] || 0));
  function sellPrice(c) {
    const p = PRICES.get(priceId(c)), v = p ? p.n * (rate || { USD: 1.3, EUR: 1.5 })[p.cur] : 0;
    return v > 0 ? Math.max(1, Math.min(SELL_TOP[c.rar] || 5, Math.round(v * 10))) : SELL_NO_PRICE[c.rar] || 1;
  }
  function sellList(what) { // [card, copies to sell]
    const ids = what === 'picked' ? [...STATE.picked] : Object.keys(SAVE.owned);
    return ids.map(id => [CARD_BY_ID[id], what === 'dup' ? Math.min(spareOf(id), Math.max(0, (SAVE.owned[id] || 0) - 1)) : spareOf(id)]).filter(([c, n]) => c && n > 0);
  }
  function sellSum(what) {
    const list = sellList(what), wait = list.filter(([c]) => { const id = priceId(c); return id && !PRICES.has(id); }).length;
    return { list, wait, n: list.reduce((t, x) => t + x[1], 0), coins: list.reduce((t, [c, n]) => t + sellPrice(c) * n, 0) };
  }
  const sellText = q => q.wait ? `Checking prices… ${q.list.length - q.wait} of ${q.list.length}` : `Sell ${q.n} card${q.n === 1 ? '' : 's'} for ${q.coins.toLocaleString()} coin${q.coins === 1 ? '' : 's'}?`;
  function sellCards(what) {
    const q = sellSum(what); if (q.wait || !q.n || typeof window.addCoins !== 'function') return;
    const save = JSON.stringify(SAVE);
    q.list.forEach(([c, n]) => { SAVE.owned[c.id] -= n; if (SAVE.owned[c.id] <= 0) { delete SAVE.owned[c.id]; delete SAVE.liveCards[c.id]; } });
    trimDecks(); persist(); window.addCoins(q.coins);
    STATE.undo = { save, coins: q.coins, msg: `Sold ${q.n} card${q.n === 1 ? '' : 's'} for ${q.coins.toLocaleString()} coins.` };
    STATE.picked.clear(); STATE.ask = '';
  }

  const TCGDEX_TYPE_MAP = {
    Fire: 'Fire', Water: 'Water', Grass: 'Grass', Lightning: 'Electric',
    Psychic: 'Psychic', Fighting: 'Fighting', Darkness: 'Dark', Dark: 'Dark',
    Dragon: 'Dragon', Metal: 'Dark', Fairy: 'Psychic', Colorless: 'Electric'
  };
  function mapTcgdexRarity(r, isSecret) {
    const t = String(r || '').toLowerCase();
    if (/hyper|gold|crown|ace/.test(t)) return 'Crown';
    if (/special illustration|illustration|secret|alt|shiny/.test(t) || isSecret) return 'SIR';
    if (/double rare|ultra|ex|gx|v\b|vmax|vstar|mega/.test(t)) return 'EX';
    if (/holo|rare/.test(t)) return 'Holo';
    if (/uncommon/.test(t)) return 'Rare';
    return 'Common';
  }
  const LIVE_SETS_CACHE_KEY = 'amlq-tcgdex-sets-v1';
  function livePackSize(setId, total) {
    const id = String(setId || '').toLowerCase();
    if (id === 'cel25' || id === 'cel25c') return Math.min(4, total || 4);
    if (id.startsWith('30th') || /^[ab]\d[a-z]?$/i.test(id)) return Math.min(5, total || 5);
    return Math.min(10, total || 10);
  }
  function isAnniversarySet(st) {
    const id = String(st?.id || st || '').toLowerCase();
    const nm = String(st?.name || '').toLowerCase();
    return /^(30th|cel25|g1$|sv03\.5$)/.test(id) || /30th|25th|celebrat|anniversary|classic collection|151/.test(nm);
  }
  function liveSetEra(setId) {
    const id = String(setId || '').toLowerCase();
    if (/^(me\d|30th)/.test(id)) return 'mega';
    if (/^sv/.test(id)) return 'sv';
    if (/^(swsh|cel25)/.test(id)) return 'swsh';
    if (/^(base|neo|gym|ecard|ex\d|dp|pl|hgss|bw|xy|sm)/.test(id)) return 'classic';
    return 'other';
  }
  const SET_MASCOT_DEX = {
    me06: 384, '30th': 25, '30th-c': 6, me05: 94, me04: 282, me03: 718, 'me02.5': 448, me02: 6, me01: 150,
    b2a: 1007, b2: 1008, b1a: 643, b1: 644, a3: 791, a2b: 25, a2a: 493, a2: 483, a1a: 151, a1: 6,
    sv10w: 643, sv10b: 644, sv10: 150, sv09: 35, 'sv08.5': 197, sv08: 25, sv07: 1024, sv06: 658,
    sv05: 1009, 'sv04.5': 6, sv04: 1006, 'sv03.5': 151, sv03: 6, sv02: 1002, sv01: 1007,
    cel25: 25, cel25c: 6, swsh12pt5: 448, swsh7: 384, base1: 6, base2: 143, base3: 149
  };
  const FALLBACK_MASCOTS = [6, 25, 94, 130, 149, 150, 151, 197, 249, 250, 282, 384, 445, 448, 483, 493, 643, 644, 658, 700, 718, 778, 887, 1007, 1008];
  function setMascotDex(setId) {
    const id = String(setId || '').toLowerCase();
    if (SET_MASCOT_DEX[id]) return SET_MASCOT_DEX[id];
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    return FALLBACK_MASCOTS[h % FALLBACK_MASCOTS.length];
  }
  function packEmblemHTML(name, code, big = false) {
    return `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:6px 10px;border-radius:10px;background:rgba(0,0,0,.32);border:1px solid rgba(255,255,255,.22);max-width:92%;text-align:center">
      <span style="font-size:${big ? '18px' : '13px'};font-weight:900;letter-spacing:.04em;text-transform:uppercase;line-height:1.15;background:linear-gradient(180deg,#fff,#fde68a);-webkit-background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 2px 4px rgba(0,0,0,.6))">${esc(name)}</span>
      <span style="font-size:9.5px;font-weight:800;letter-spacing:.12em;opacity:.82">${esc(String(code || '').toUpperCase())}</span>
    </div>`;
  }
  // The saved list shows at once. A fresh one is fetched each time the page is opened, so new packs appear by themselves.
  const LIVE_REFRESH_MS = 60000, NEW_PACK_MS = 14 * 86400000;
  let liveAt = 0, liveSeen = {}, liveTried = 0;
  const isNewPack = id => Date.now() - (liveSeen[id] || 0) < NEW_PACK_MS;
  function getCachedLiveSets() {
    try {
      const c = JSON.parse(localStorage.getItem(LIVE_SETS_CACHE_KEY) || 'null');
      if (c && Array.isArray(c.sets) && c.sets.length) { liveAt = c.at || 0; liveSeen = c.seen || {}; return c.sets; }
    } catch {}
    return null;
  }
  async function loadLiveSets() {
    if (STATE.liveLoading) return;
    if (!STATE.liveSets) STATE.liveSets = getCachedLiveSets();
    if (STATE.liveSets && (Date.now() - liveAt < LIVE_REFRESH_MS)) return;
    if (!STATE.liveSets && Date.now() - liveTried < 20000) return; // it just failed: show the built-in packs, do not ask again at once
    liveTried = Date.now();
    const before = STATE.liveSets;
    STATE.liveLoading = true;
    STATE.liveErr = '';
    try {
      const r = await fetch('https://api.tcgdex.net/v2/en/sets', { signal: AbortSignal.timeout(9000), cache: 'no-cache' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const arr = await r.json();
      if (!Array.isArray(arr)) throw new Error('Invalid set list');
      STATE.liveSets = arr.filter(x => x && x.id && x.name && (x.cardCount?.total || 0) >= 5).reverse();
      if (before) { const old = new Set(before.map(x => x.id)); STATE.liveSets.forEach(x => { if (!old.has(x.id)) liveSeen[x.id] = Date.now(); }); }
      liveAt = Date.now();
      try { localStorage.setItem(LIVE_SETS_CACHE_KEY, JSON.stringify({ at: liveAt, sets: STATE.liveSets, seen: liveSeen })); } catch {}
    } catch (e) {
      if (!before) STATE.liveErr = 'Could not load official sets (' + (e.message || 'offline') + ').';
    } finally {
      STATE.liveLoading = false;
      // Redraw only if the list changed, and never while a pack is being opened or a search is being typed.
      const changed = !before || before.map(x => x.id).join() !== (STATE.liveSets || []).map(x => x.id).join();
      if (changed && typeof window.VIEW !== 'undefined' && window.VIEW === 'tcg' && STATE.tab === 'packs' && !STATE.ripping && !STATE.stagePack && !STATE.opened && document.activeElement?.id !== 'tcg-live-q') window.tcgPage();
    }
  }
  async function prefetchLiveSet(setId) {
    if (!setId || STATE.liveSetCache[setId]) return STATE.liveSetCache[setId] || null;
    try {
      const r = await fetch('https://api.tcgdex.net/v2/en/sets/' + encodeURIComponent(setId), { signal: AbortSignal.timeout(8000) });
      if (!r.ok) return null;
      const setObj = await r.json();
      STATE.liveSetCache[setId] = setObj;
      return setObj;
    } catch { return null; }
  }
  async function rollLivePack(setId) {
    if (STATE.liveRippingBusy) return;
    STATE.liveRippingBusy = true;
    try {
      let setObj = STATE.liveSetCache[setId] || await prefetchLiveSet(setId);
      if (!setObj) throw new Error('Could not load set cards');
      const allCards = (setObj.cards || []).filter(c => c && c.id);
      if (!allCards.length) throw new Error('No cards found in this set');
      const officialCount = setObj.cardCount?.official || allCards.length;
      const packSize = livePackSize(setId, allCards.length);
      const numOf = c => parseInt(String(c.localId || '0').replace(/\D+/g, ''), 10) || 0;
      const isExName = c => /\b(?:ex|gx|v|vmax|vstar)\b|^m\s/i.test(c.name || '');

      // Separate regular cards from real hits so secret rares NEVER leak into common slots
      const secretPool = allCards.filter(c => numOf(c) > officialCount);
      const goldPool = secretPool.length >= 4 ? secretPool.slice(-Math.max(2, Math.ceil(secretPool.length * 0.22))) : secretPool;
      const regularPool = allCards.filter(c => numOf(c) <= officialCount);
      const exPool = regularPool.filter(isExName);
      const commonPool = regularPool.filter(c => !isExName(c));
      const holoPool = commonPool.slice(Math.floor(commonPool.length * 0.55));

      const pickedBrief = [];
      const used = new Set();
      const pickUnique = pool => {
        const src = pool.length ? pool : (regularPool.length ? regularPool : allCards);
        for (let tries = 0; tries < 25; tries++) {
          const c = src[Math.floor(Math.random() * src.length)];
          if (!used.has(c.id)) { used.add(c.id); return c; }
        }
        return src[Math.floor(Math.random() * src.length)];
      };

      // Helper for the real Scarlet & Violet / Mega Evolution hit slot:
      // Gold 1.85% (1/54) · SIR 3.1% (1/32) · ex 13.5% (1/7) · Normal Holo Rare 81.5%
      // Those are the Normal odds; the other two are in LUCK. A set without ex cards gives a secret card or a holo instead.
      const L = luck();
      const rollHitSlot = (hPool, ePool, cFallback) => {
        const kind = hitKind(L);
        if (kind === 'gold' && goldPool.length) return pickUnique(goldPool);
        if ((kind === 'gold' || kind === 'sir') && secretPool.length) return pickUnique(secretPool);
        if (kind !== 'rest' && ePool.length) return pickUnique(ePool);
        return pickUnique(hPool.length ? hPool : cFallback);
      };

      const is30thMain = String(setId).toLowerCase() === '30th';
      const pikaSet = is30thMain
        ? new Set(regularPool.filter(c => /^pikachu$/i.test(c.name || '') || (numOf(c) >= 23 && numOf(c) <= 52)).map(c => c.id))
        : new Set();
      const pikaPool = is30thMain ? regularPool.filter(c => pikaSet.has(c.id)) : [];
      const isGodPack = Math.random() < L.god && secretPool.length >= 3;

      if (is30thMain && pikaPool.length) {
        // Real 30th Celebration pack order:
        // Slot 1–2: Common · Slot 3: Common / IR · Slot 4: Rare / ex / SIR / Gold Hit · Slot 5 (ALWAYS LAST): Guaranteed 30th Pikachu!
        const nonPikaCommon = commonPool.filter(c => !pikaSet.has(c.id));
        const nonPikaEx = exPool.filter(c => !pikaSet.has(c.id));
        const nonPikaHolo = nonPikaCommon.slice(Math.floor(nonPikaCommon.length * 0.55));
        if (isGodPack) {
          for (let i = 0; i < packSize - 1; i++) pickedBrief.push(pickUnique(secretPool));
          pickedBrief.push(pickUnique(pikaPool));
        } else {
          pickedBrief.push(pickUnique(nonPikaCommon));
          pickedBrief.push(pickUnique(nonPikaCommon));
          pickedBrief.push(Math.random() < 0.08 * L.better && secretPool.length ? pickUnique(secretPool) : pickUnique(nonPikaCommon));
          pickedBrief.push(rollHitSlot(nonPikaHolo, nonPikaEx, nonPikaCommon));
          pickedBrief.push(pickUnique(pikaPool));
        }
      } else if (isGodPack) {
        for (let i = 0; i < packSize; i++) pickedBrief.push(pickUnique(secretPool));
      } else if (packSize === 10) {
        // Real 10-card English booster pack order:
        // Slots 1–4: Commons · Slots 5–7: Uncommons/Trainers · Slot 8: Reverse Holo 1 · Slot 9: Reverse Holo 2 (4% IR bonus) · Slot 10: Guaranteed Hit/Rare
        const lowerPool = commonPool.slice(0, Math.max(4, Math.ceil(commonPool.length * 0.6)));
        const upperPool = commonPool.slice(Math.floor(commonPool.length * 0.4));
        for (let i = 0; i < 4; i++) pickedBrief.push(pickUnique(lowerPool));
        for (let i = 0; i < 3; i++) pickedBrief.push(pickUnique(upperPool.length ? upperPool : commonPool));
        pickedBrief.push(pickUnique(commonPool));
        pickedBrief.push(Math.random() < 0.04 * L.better && secretPool.length ? pickUnique(secretPool) : pickUnique(commonPool));
        pickedBrief.push(rollHitSlot(holoPool, exPool, commonPool));
      } else {
        for (let i = 0; i < packSize - 1; i++) pickedBrief.push(pickUnique(commonPool));
        pickedBrief.push(rollHitSlot(holoPool, exPool, commonPool));
      }

      // Build cards INSTANTLY from setObj.cards (0ms wait!) and preload images immediately
      const rawPull = pickedBrief.map((d, idx) => {
        const isSecret = parseInt(d.localId, 10) > officialCount;
        const rar = isSecret ? (goldPool.some(g => g.id === d.id) ? 'Crown' : 'SIR') : (isExName(d) ? 'EX' : (idx === packSize - 1 ? 'Holo' : (idx >= packSize - 3 ? 'Rare' : 'Common')));
        const existing = SAVE.liveCards['live:' + d.id];
        const card = existing || {
          id: 'live:' + d.id,
          name: d.name || 'Pokémon Card',
          type: 'Electric',
          stage: 'Basic',
          from: '',
          hp: 100,
          ret: 1,
          rar,
          setCode: String(setObj.id || setId).toUpperCase(),
          num: `${d.localId || '?'}/${officialCount}`,
          dex: setMascotDex(setId),
          imgHi: d.image ? d.image + '/high.webp' : '',
          imgLo: d.image ? d.image + '/low.webp' : '',
          tx: '',
          trFx: '',
          ability: null,
          m1: { n: 'Quick Attack', c: 1, d: 40 },
          m2: null
        };
        // Preload card scan immediately in browser cache
        if (card.imgHi) { const im = new Image(); im.src = cardPics(card, true)[0]; }
        SAVE.liveCards[card.id] = card;
        CARD_BY_ID[card.id] = card;
        return card;
      });

      const pull = rawPull.map(card => {
        return { card, isNew: keepPull(card.id) };
      });
      SAVE.packs++;
      persist();
      STATE.opened = pull;
      STATE.openedPack = 'live:' + setId;
      STATE.stagePack = null;
      STATE.ripping = false;
      STATE.revealIdx = 0;
      STATE.liveRippingBusy = false;
      window.tcgPage();
      // Scroll up so the opened cards are in view (the reveal renders at the top of the page).
      try { (document.getElementById('app') || document.scrollingElement)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); window.scrollTo({ top: 0, behavior: 'smooth' }); } catch {}

      // Hydrate exact 1:1 official HP/attacks/rarity silently in the background for Binder & Battle
      Promise.all(pickedBrief.map(async b => {
        try {
          const cr = await fetch('https://api.tcgdex.net/v2/en/cards/' + encodeURIComponent(b.id), { signal: AbortSignal.timeout(6500) });
          if (!cr.ok) return;
          const d = await cr.json();
          const card = SAVE.liveCards['live:' + b.id];
          if (!card) return;
          const isTr = d.category === 'Trainer' || d.category === 'Energy';
          const atk0 = d.attacks?.[0], atk1 = d.attacks?.[1];
          const parseDmg = v => parseInt(String(v || '0').replace(/\D+/g, ''), 10) || 0;
          const isSecret = parseInt(d.localId, 10) > officialCount;
          card.type = isTr ? 'Trainer' : (TCGDEX_TYPE_MAP[d.types?.[0]] || 'Electric');
          card.stage = isTr ? (d.trainerType || 'Trainer') : (d.stage || 'Basic');
          card.from = d.evolveFrom || '';
          if (Array.isArray(d.dexId) && d.dexId[0]) card.dex = Number(d.dexId[0]);
          if (d.image && !card.imgHi) { card.imgHi = d.image + '/high.webp'; card.imgLo = d.image + '/low.webp'; }
          card.hp = isTr ? 0 : (Number(d.hp) || 90);
          card.ret = Number(d.retreat) || 1;
          card.rar = mapTcgdexRarity(d.rarity, isSecret);
          card.tx = d.effect || (isTr ? 'Official Trainer card.' : '');
          card.trFx = isTr ? 'draw2' : '';
          card.ability = d.abilities?.[0] ? { n: d.abilities[0].name, tx: d.abilities[0].effect || '' } : null;
          card.m1 = atk0 ? { n: atk0.name, c: Math.max(1, (atk0.cost || []).length), d: parseDmg(atk0.damage), tx: atk0.effect || '' } : card.m1;
          card.m2 = atk1 ? { n: atk1.name, c: Math.max(1, (atk1.cost || []).length), d: parseDmg(atk1.damage), tx: atk1.effect || '' } : null;
          CARD_BY_ID[card.id] = card;
        } catch {}
      })).then(() => { persist(); if (typeof window.VIEW !== 'undefined' && window.VIEW === 'tcg' && STATE.opened?.some(x => !x.card.imgHi)) window.tcgPage(); }).catch(() => {});
      return;
    } catch (e) {
      STATE.liveErr = 'Failed to open set pack: ' + (e.message || 'network error');
      STATE.ripping = false;
      STATE.liveRippingBusy = false;
      window.tcgPage();
    }
  }

  function rollPack(packId) {
    const pkMeta = PACKS.find(p => p.id === packId) || PACKS[0];
    const packSize = pkMeta.cards || 10;
    const setCards = packId === 'sv-151'
      ? CARDS.filter(c => String(c.ptcg || '').startsWith('sv3pt5/'))
      : CARDS.filter(c => c.pack === packId);
    const sharedCommons = CARDS.filter(c => c.rar === 'Common');
    const sharedRares = CARDS.filter(c => c.rar === 'Rare');
    const holoPool = [...setCards.filter(c => c.rar === 'Holo'), ...CARDS.filter(c => c.rar === 'Holo')];
    const exPool = setCards.filter(c => c.rar === 'EX');
    const sirPool = setCards.filter(c => c.rar === 'SIR');
    const crownPool = setCards.filter(c => c.rar === 'Crown');
    const fallbackEx = CARDS.filter(c => c.rar === 'EX');
    const fallbackSir = CARDS.filter(c => c.rar === 'SIR' || c.rar === 'Crown');
    const pick = arr => arr[Math.floor(Math.random() * arr.length)] || CARDS[0];

    const rollHitSlot = () => {
      // Real Scarlet & Violet official booster hit rates:
      // Crown/Hyper Gold: 1.85% (~1/54) | SIR: 3.1% (~1/32) | EX: 13.5% (~1/7.4) | Holo: 22% | Standard Rare: 59.55%
      const kind = hitKind(luck());
      if (kind === 'gold') return pick(crownPool.length ? crownPool : (sirPool.length ? sirPool : fallbackSir));
      if (kind === 'sir') return pick(sirPool.length ? sirPool : fallbackSir);
      if (kind === 'ex') return pick(exPool.length ? exPool : fallbackEx);
      if (Math.random() < 0.27) return pick(holoPool);
      return pick(sharedRares);
    };

    let rawPull = [];
    // God Pack: 1 in 2,000 normal packs
    if (Math.random() < luck().god) {
      const godPool = [...crownPool, ...sirPool, ...exPool, ...fallbackSir];
      for (let i = 0; i < packSize; i++) rawPull.push(pick(godPool));
    } else if (packSize === 4) {
      // 4-Card Celebration Pack (all holo/rare+ slots)
      rawPull = [pick(holoPool), pick(holoPool), Math.random() < 0.25 ? pick(exPool.length ? exPool : fallbackEx) : pick(holoPool), rollHitSlot()];
    } else {
      // Standard 10-Card English Pokémon TCG Booster Pack:
      // 4 Commons + 3 Uncommons/Trainers + 2 Reverse/Holo slots + 1 Guaranteed Rare/Hit slot
      for (let i = 0; i < 4; i++) rawPull.push(pick(sharedCommons));
      for (let i = 0; i < 3; i++) rawPull.push(Math.random() < 0.45 ? pick(sharedRares) : pick(sharedCommons));
      for (let i = 0; i < 2; i++) rawPull.push(Math.random() < 0.18 ? pick(holoPool) : pick([...sharedCommons, ...sharedRares]));
      rawPull.push(rollHitSlot());
    }

    const pull = rawPull.map(card => {
      return { card, isNew: keepPull(card.id) };
    });
    SAVE.packs++;
    persist();
    STATE.opened = pull;
    STATE.openedPack = packId;
    STATE.stagePack = null;
    STATE.ripping = false;
    STATE.revealIdx = 0;
    window.tcgPage();
  }

  /* ---------- Market prices ----------
     Asked for again on every visit, straight from TCGdex (TCGplayer and Cardmarket prices, updated each day). */
  const PRICES = new Map();          // card id -> { sgd, src, at } or null when nobody sells it
  let rate = null, rateAsked = 0, priceQueue = [], priceBusy = 0;
  async function loadRate() {
    if (Date.now() - rateAsked < 3600000) return; rateAsked = Date.now();
    try {
      const d = await (await fetch('https://api.frankfurter.dev/v1/latest?base=SGD&symbols=USD,EUR', { signal: AbortSignal.timeout(8000) })).json();
      rate = { USD: 1 / d.rates.USD, EUR: 1 / d.rates.EUR };
    } catch { rateAsked = 0; }
    paintPrices();
  }
  function priceId(c) {
    if (String(c.id).startsWith('live:')) return c.id.slice(5);
    const m = /\/en\/[^/]+\/([^/]+)\/([^/]+)\/low\.webp$/.exec(tcgdexPic(c.ptcg, 'low'));
    return m ? `${m[1]}-${m[2]}` : '';
  }
  function readPrice(d) {
    const tp = d.pricing?.tcgplayer, cm = d.pricing?.cardmarket;
    const kinds = tp ? ['normal', 'holofoil', 'unlimited', 'unlimited-holofoil', 'reverse-holofoil', ...Object.keys(tp)] : [];
    const kind = kinds.find(k => tp[k]?.marketPrice > 0);
    if (kind) return { n: tp[kind].marketPrice, cur: 'USD', src: 'TCGplayer market price', at: tp.updated };
    const n = cm && (cm.trend || cm.avg7 || cm.avg || cm['trend-holo'] || cm['avg-holo']);
    return n > 0 ? { n, cur: 'EUR', src: 'Cardmarket trend price', at: cm.updated } : null;
  }
  const inSGD = p => p && rate ? p.n * rate[p.cur] : null;
  const money = p => { const v = inSGD(p); return v != null ? 'S$' + v.toFixed(2) : (p.cur === 'USD' ? 'US$' : '€') + p.n.toFixed(2); };
  const priceText = id => !PRICES.has(id) ? 'Checking price…' : PRICES.get(id) === undefined ? 'Price not available' : PRICES.get(id) ? money(PRICES.get(id)) : 'No market price';
  const priceTip = id => { const p = PRICES.get(id); return p ? `${p.src}: ${p.cur === 'USD' ? 'US$' : '€'}${p.n.toFixed(2)}${p.at ? ', updated ' + new Date(p.at).toLocaleDateString([], { day: 'numeric', month: 'short' }) : ''}` : ''; };
  const priceHTML = c => { const id = priceId(c); return id ? `<span class="ptcg-price" data-tcg-price="${esc(id)}" title="${esc(priceTip(id))}">${priceText(id)}</span>` : ''; };
  function paintPrices() {
    document.querySelectorAll('[data-tcg-price]').forEach(el => { const id = el.dataset.tcgPrice; el.textContent = priceText(id); el.title = priceTip(id); });
    const sell = document.querySelector('[data-tcg-sell]');
    if (sell) { const q = sellSum(sell.dataset.tcgSell); sell.textContent = sellText(q); const b = document.getElementById('tcg-sell-yes'); if (b) b.disabled = !!q.wait || !q.n; }
    const sum = document.querySelector('[data-tcg-worth]');
    if (sum) sum.textContent = worthText(sum.dataset.tcgWorth === 'pack' ? (STATE.opened || []).map(x => [x.card, 1]) : ownedCards().map(c => [c, SAVE.owned[c.id]]));
  }
  function worthText(list) {
    let total = 0, known = 0, asked = 0;
    list.forEach(([c, n]) => { const id = priceId(c); if (!id) return; asked++; if (PRICES.has(id)) known++; const v = inSGD(PRICES.get(id)); if (v) total += v * n; });
    const sum = 'S$' + total.toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return !rate || !asked ? '' : known < asked ? `${sum} so far (${known} of ${asked} checked)` : `Worth ${sum}`;
  }
  let paintSoon = 0;
  function askPrice(id) { if (!id || PRICES.has(id) || priceQueue.includes(id)) return; priceQueue.push(id); pumpPrices(); }
  function pumpPrices() {
    while (priceBusy < 6 && priceQueue.length) {
      const id = priceQueue.shift(); priceBusy++;
      fetch('https://api.tcgdex.net/v2/en/cards/' + encodeURIComponent(id), { signal: AbortSignal.timeout(9000), cache: 'no-cache' })
        .then(x => { if (!x.ok) throw 0; return x.json(); }).then(d => PRICES.set(id, readPrice(d))).catch(() => PRICES.set(id, undefined))
        .finally(() => { priceBusy--; clearTimeout(paintSoon); paintSoon = setTimeout(() => { paintPrices(); if (STATE.sort === 'price' && !priceBusy && !priceQueue.length && document.querySelector('.ptcg-cards')) window.tcgPage(); }, 120); pumpPrices(); });
    }
  }
  // Only cards on the screen are looked up, unless the list is sorted by price or the total is wanted.
  const priceEye = 'IntersectionObserver' in window ? new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { priceEye.unobserve(e.target); askPrice(e.target.dataset.tcgPrice); } }), { rootMargin: '200px' }) : null;
  const ownedCards = () => { const seen = new Set(); return [...Object.values(SAVE.liveCards || {}), ...CARDS, ...RULES.cards].filter(c => c && SAVE.owned[c.id] && !seen.has(c.id) && seen.add(c.id)); };

  /* ---------- Matches: frontend/js/tcg-battle.js ---------- */
  const BT = window.TCG_BATTLE({
    esc, picHTML, sfx, redraw: () => { if (typeof window.VIEW === 'undefined' || window.VIEW === 'tcg') window.tcgPage(); }, get: playCard,
    decks: () => SAVE.decks, activeDeck: getActiveDeck,
    setDeck: id => { SAVE.activeDeckId = id; persist(); },
    openDeck: () => { STATE.tab = 'binder'; STATE.deckSubTab = 'decks'; window.tcgPage(); },
    won: () => { SAVE.wins++; persist(); },
    showBattle: () => { STATE.tab = 'battle'; window.tcgPage(); }
  });
  window.tcgOnlineCreate = (uid = '', name = '') => BT.create(uid, name);
  window.tcgOnlineJoin = (id, guestName = '') => BT.join(id, guestName);
  window.tcgInMatch = () => BT.playing();

  window.tcgPage = function tcgPage() {
    ensureStyle();
    if (typeof setAppView === 'function') setAppView('tcg'); else if (typeof window.VIEW !== 'undefined') window.VIEW = 'tcg';
    const root = document.getElementById('app');
    if (!root) return;
    if (!root.querySelector('.ptcg-page')) PRICES.clear();
    if (!STATE.liveSets || !root.querySelector('.ptcg-page')) { void loadLiveSets(); void loadRate(); }

    const ownedCount = Object.keys(SAVE.owned).length;
    let bodyHTML = '';

    if (STATE.tab === 'packs') {
      const shownPacks = PACKS.filter(p => STATE.era === 'all' || p.era === STATE.era);
      if (STATE.stagePack) {
        const liveId = String(STATE.stagePack || '').startsWith('live:') ? STATE.stagePack.slice(5) : '';
        const liveMeta = liveId && STATE.liveSets ? STATE.liveSets.find(x => x.id === liveId) : null;
        const pk = liveMeta
          ? { id: STATE.stagePack, name: liveMeta.name, code: liveMeta.id.toUpperCase(), date: (liveMeta.cardCount?.total || '?') + ' cards', era: 'live', cards: livePackSize(liveMeta.id, liveMeta.cardCount?.total), grad: 'linear-gradient(155deg,#1e1b4b,#4338ca,#ec4899)', liveLogo: liveMeta.logo ? liveMeta.logo + '.webp' : '', liveSym: liveMeta.symbol ? liveMeta.symbol + '.webp' : '' }
          : (PACKS.find(p => p.id === STATE.stagePack) || PACKS[0]);
        bodyHTML = `
          <section class="ptcg-stage-box" id="tcg-rip-stage">
            <div class="ptcg-flash" id="tcg-flash"></div>
            <div style="text-align:center">
              <span class="tag" style="font-size:11px;margin-bottom:4px">${pk.era === 'live' ? 'Official TCGdex Expansion' : pk.era === 'mega' ? 'Mega Evolution Era' : 'Scarlet & Violet Era'} · ${esc(pk.date)}</span>
              <h3 style="margin:2px 0 0;font-size:20px">${esc(pk.name)}</h3>
            </div>
            ${luckHTML()}
            <div class="ptcg-big-pack" id="tcg-big-pack" style="background:${pk.grad}">
              <div class="ptcg-pack-cap" id="tcg-cap">✂ SLIDE ACROSS TO RIP</div>
              <div class="ptcg-slice-bar" id="tcg-slice"></div>
              ${pk.era === 'live'
                ? (pk.liveLogo ? `<img src="${pk.liveLogo}" alt="${esc(pk.name)}" style="max-height:54px;max-width:86%;object-fit:contain;filter:drop-shadow(0 4px 8px rgba(0,0,0,.6));pointer-events:none" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><div style="display:none;width:100%;justify-content:center">${packEmblemHTML(pk.name, pk.code, true)}</div>` : packEmblemHTML(pk.name, pk.code, true)) + `<img src="${ART_URL(setMascotDex(liveId))}" alt="" style="height:126px;object-fit:contain;filter:drop-shadow(0 12px 18px rgba(0,0,0,.55));pointer-events:none">`
                : `<img src="https://images.pokemontcg.io/${pk.logo}/logo.png" alt="${esc(pk.name)}" style="max-height:54px;max-width:86%;object-fit:contain;filter:drop-shadow(0 4px 8px rgba(0,0,0,.6));pointer-events:none" onerror="this.style.display='none'">
              <img src="${ART_URL(pk.dex)}" alt="${esc(pk.name)}" style="height:132px;object-fit:contain;filter:drop-shadow(0 12px 18px rgba(0,0,0,.55));pointer-events:none">`}
              <div style="text-align:center">
                <div style="font-size:15px;font-weight:900;line-height:1.15">${esc(pk.name)}</div>
                <div style="font-size:10px;opacity:.9;margin-top:2px">${esc(pk.code)} · ${pk.cards || 10} CARDS</div>
              </div>
            </div>
            <div class="row" style="gap:8px;flex-wrap:wrap;justify-content:center">
              <button type="button" class="btn" id="tcg-rip-btn"${STATE.liveRippingBusy || wallet() < packCost() ? ' disabled' : ''}>${STATE.liveRippingBusy ? 'Loading the cards…' : wallet() < packCost() ? `Need ${packCost()} coins` : `Open pack · ${costText()}`}</button>
            </div>
            <p class="mut" style="font-size:14px;margin:0;text-align:center">${isAdmin() ? 'Free for admins. Cards from free packs cannot be sold.' : `You have ${wallet().toLocaleString()} coins.${wallet() < packCost() ? ' Win battles to earn more.' : ''}`}</p>
            ${STATE.liveErr ? `<p style="color:#f87171;font-size:12.5px;margin:0;text-align:center">${esc(STATE.liveErr)}</p>` : ''}
          </section>`;
      } else if (STATE.opened && STATE.revealIdx < STATE.opened.length) {
        const cur = STATE.opened[STATE.revealIdx];
        const isHit = ['EX', 'SIR', 'Crown', 'Holo'].includes(cur.card.rar);
        bodyHTML = `
          <section class="ptcg-stage-box" id="tcg-rev-stage">
            <div class="ptcg-flash${isHit ? ' go' : ''}"></div>
            <div style="text-align:center">
              <span class="tag" style="font-size:11px">Card ${STATE.revealIdx + 1} of ${STATE.opened.length} · ${esc(cur.card.rar)} ${rarSymbol(cur.card.rar)}</span>
              <p class="mut" style="margin:4px 0 0;font-size:12px">Tap card to reveal next</p>
            </div>
            <div class="ptcg-rev-card${isHit ? ' big-hit' : ''}" id="tcg-next-card">
              ${cardHTML(cur.card, { isNew: cur.isNew })}
            </div>
            <div class="row" style="gap:8px;flex-wrap:wrap;justify-content:center">
              <button type="button" class="btn" id="tcg-next-btn">${STATE.revealIdx + 1 < STATE.opened.length ? 'Next Card' : `See All ${STATE.opened.length} Pulls`}</button>
              <button type="button" class="btn alt" id="tcg-skip-all">Reveal All</button>
            </div>
          </section>`;
      } else if (STATE.opened) {
        const liveOpenId = String(STATE.openedPack || '').startsWith('live:') ? STATE.openedPack.slice(5) : '';
        const liveOpenMeta = liveOpenId && STATE.liveSets ? STATE.liveSets.find(x => x.id === liveOpenId) : null;
        const pk = liveOpenMeta ? { name: liveOpenMeta.name } : (PACKS.find(p => p.id === STATE.openedPack) || PACKS[0]);
        bodyHTML = `
          <section class="card" style="padding:16px;display:grid;gap:14px">
            <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
              <div>
                <h3 style="margin:0">${esc(pk.name)} — Pack Results</h3>
                <p class="mut" style="margin:2px 0 0;font-size:12.5px">All ${STATE.opened.length} cards are in your collection. <b data-tcg-worth="pack"></b></p>
              </div>
              <div class="row" style="gap:8px;flex-wrap:wrap">
                <button type="button" class="btn" id="tcg-rip-again">Open another · ${costText()}</button>
              </div>
            </div>
            <div id="tcg-pull-strip" style="display:flex;gap:12px;overflow-x:auto;padding:6px 2px 12px;scroll-snap-type:x proximity;scrollbar-width:thin;-webkit-overflow-scrolling:touch">
              ${STATE.opened.map(x => `<div style="flex:0 0 185px;scroll-snap-align:start">${cardHTML(x.card, { isNew: x.isNew, inspect: true })}</div>`).join('')}
            </div>
          </section>`;
      } else {
        bodyHTML = `
          <section class="card ptcg-panel">
            <div class="ptcg-tools">
              <input type="search" id="tcg-live-q" value="${esc(STATE.liveQ)}" placeholder="Search packs" aria-label="Search packs">
              <div class="project-strip" role="tablist" aria-label="Series">
                ${[['all', 'All'], ['anniv', 'Anniversary'], ['mega', 'Mega'], ['sv', 'Scarlet &amp; Violet'], ['swsh', 'Sword &amp; Shield'], ['classic', 'Classic']].map(([id, name]) => `<button type="button" class="chip${STATE.era === id ? ' on' : ''}" data-tcg-era="${id}">${name}</button>`).join('')}
              </div>
            </div>
            ${(() => {
              const allLive = STATE.liveSets || [];
              if (!allLive.length && STATE.liveLoading) {
                return '<p class="mut" style="text-align:center;padding:24px">Loading official Pokémon TCG sets…</p>';
              }
              if (!allLive.length) {
                // Offline fallback to built-in sets
                const off = PACKS.filter(p => STATE.era === 'all' || p.era === STATE.era);
                return `<div class="ptcg-packs">${off.map(p => `
                  <button type="button" class="ptcg-pack" data-tcg-pack="${p.id}" style="background:${p.grad}">
                    <span class="ptcg-pack-art"><img src="${ART_URL(p.dex)}" alt="" loading="lazy"></span>
                    <b>${esc(p.name)}</b><small>${p.cards || 10} cards · ${costText()}</small>
                  </button>`).join('')}</div>`;
              }
              const q = STATE.liveQ.trim().toLowerCase();
              const byEra = STATE.era === 'all' ? allLive : (STATE.era === 'anniv' ? allLive.filter(isAnniversarySet) : allLive.filter(x => liveSetEra(x.id) === STATE.era));
              const matchLive = q ? byEra.filter(x => x.name.toLowerCase().includes(q) || x.id.toLowerCase().includes(q)) : byEra;
              const visLive = matchLive.slice(0, STATE.liveShown);
              const eraGrad = id => {
                const er = liveSetEra(id);
                if (isAnniversarySet({ id })) return 'linear-gradient(155deg,#3b0764,#9333ea,#f59e0b)';
                if (er === 'mega') return 'linear-gradient(155deg,#1e1b4b,#581c87,#ec4899)';
                if (er === 'sv') return 'linear-gradient(155deg,#0f172a,#1d4ed8,#38bdf8)';
                if (er === 'swsh') return 'linear-gradient(155deg,#14532d,#0f766e,#2dd4bf)';
                return 'linear-gradient(155deg,#451a03,#b45309,#f59e0b)';
              };
              if (!matchLive.length) return '<p class="mut ptcg-empty">No packs found.</p>';
              return `<div class="ptcg-packs">
                  ${visLive.map(st => `<button type="button" class="ptcg-pack" data-tcg-pack="live:${esc(st.id)}" style="background:${eraGrad(st.id)}" title="${esc(st.name)} · ${st.cardCount?.total || '?'} cards in the set">
                      ${isNewPack(st.id) ? '<span class="ptcg-new">New</span>' : ''}
                      ${st.logo ? `<img class="ptcg-pack-logo" src="${esc(st.logo)}.webp" alt="" loading="lazy" onerror="this.remove()">` : ''}
                      <span class="ptcg-pack-art"><img src="${ART_URL(setMascotDex(st.id))}" alt="" loading="lazy"></span>
                      <b>${esc(st.name)}</b><small>${livePackSize(st.id, st.cardCount?.total)} cards · ${costText()}</small>
                    </button>`).join('')}
                </div>
                ${matchLive.length > visLive.length ? `<button type="button" class="chip ptcg-more" id="tcg-live-more">Show more (${matchLive.length - visLive.length})</button>` : ''}`;
            })()}
            ${oddsHTML()}
          </section>`;
      }
    } else if (STATE.tab === 'binder') {
      const allOwnedPool = ownedCards();
      const q = STATE.ownedQ.trim().toLowerCase();
      const F = STATE.flt, numOf = c => parseInt(String(c.num || '').replace(/^\D+/, ''), 10) || 0;
      const RARITY = ['Common', 'Rare', 'Holo', 'EX', 'SIR', 'Crown'], RAR_NAME = { Common: 'Common', Rare: 'Uncommon', Holo: 'Rare', EX: 'ex', SIR: 'Illustration', Crown: 'Gold' };
      const isMon = c => c.type !== 'Trainer';
      const setName = code => (STATE.liveSets || []).find(x => x.id.toUpperCase() === code)?.name || code;
      const [lo, hi] = F.range ? F.range.split('-').map(Number) : [0, 0];
      const filteredOwned = allOwnedPool.filter(c =>
        (STATE.filterType === 'All' || c.type === STATE.filterType) &&
        (!F.kind || isMon(c)) && (!F.mon || c.name === F.mon) && (!F.rar || c.rar === F.rar) && (!F.set || (c.setCode || 'Starter') === F.set) &&
        (!F.stage || (isMon(c) && c.stage === F.stage)) && (!F.range || (numOf(c) >= lo && numOf(c) <= hi)) && (!F.dup || SAVE.owned[c.id] > 1) &&
        (!q || c.name.toLowerCase().includes(q) || String(c.setCode || '').toLowerCase().includes(q) || setName(c.setCode).toLowerCase().includes(q))
      );
      const age = new Map(Object.keys(SAVE.liveCards || {}).map((id, n) => [id, n + 1]));
      const byName = (a, b) => a.name.localeCompare(b.name) || numOf(a) - numOf(b);
      const SORTS = {
        new: ['Newest first', (a, b) => (age.get(b.id) || 0) - (age.get(a.id) || 0)],
        num: ['Card number', (a, b) => String(a.setCode || '').localeCompare(String(b.setCode || '')) || numOf(a) - numOf(b)],
        dex: ['Pokédex number', (a, b) => isMon(b) - isMon(a) || (a.dex || 9999) - (b.dex || 9999) || byName(a, b)],
        name: ['Name A to Z', byName],
        rar: ['Rarest first', (a, b) => RARITY.indexOf(b.rar) - RARITY.indexOf(a.rar) || byName(a, b)],
        price: ['Highest price', (a, b) => (inSGD(PRICES.get(priceId(b))) || 0) - (inSGD(PRICES.get(priceId(a))) || 0) || byName(a, b)],
        qty: ['Most copies', (a, b) => SAVE.owned[b.id] - SAVE.owned[a.id] || byName(a, b)]
      };
      filteredOwned.sort(SORTS[STATE.sort][1]);
      const tally = f => { const m = new Map(); allOwnedPool.forEach(c => { const k = f(c); if (k) m.set(k, (m.get(k) || 0) + 1); }); return m; };
      const pick = (key, label, any, m, now, name = k => k, order = (a, b) => String(a).localeCompare(String(b))) => `<label>${label}<select data-tcg-sel="${key}"><option value="">${any}</option>${[...m.keys()].sort(order).map(k => `<option value="${esc(k)}"${now === String(k) ? ' selected' : ''}>${esc(name(k))} (${m.get(k)})</option>`).join('')}</select></label>`;
      const ranges = tally(c => { const n = numOf(c); if (!n) return ''; const a = Math.floor((n - 1) / 50) * 50 + 1; return `${a}-${a + 49}`; });
      const fltOn = [STATE.filterType !== 'All', F.kind, F.mon, F.rar, F.set, F.stage, F.range, F.dup].filter(Boolean).length;
      const canDelete = isAdmin(), spareSell = { picked: sellSum('picked').n, dup: sellSum('dup').n, all: sellSum('all').n };
      const spare = allOwnedPool.reduce((n, c) => n + Math.max(0, SAVE.owned[c.id] - 1), 0);
      const ASK = {
        picked: `Delete ${STATE.picked.size} selected card${STATE.picked.size === 1 ? '' : 's'}, with every copy?`,
        dup: `Delete ${spare} extra cop${spare === 1 ? 'y' : 'ies'} and keep one of each card?`,
        all: 'Delete every card you have? You keep the starter deck cards.'
      };
      const sellBtn = (k, label) => `<button type="button" class="chip" data-tcg-ask="sell-${k}"${spareSell[k] ? '' : ' disabled'}>${label}</button>`;
      const manageHTML = STATE.manage ? `<div class="ptcg-manage">
          ${STATE.ask.startsWith('sell-') ? `<span><b data-tcg-sell="${STATE.ask.slice(5)}">${sellText(sellSum(STATE.ask.slice(5)))}</b><br><small class="mut">${STATE.ask === 'sell-dup' ? 'You keep one of each card.' : 'Sold cards also leave your decks and binders. Starter deck cards stay.'}</small></span><button type="button" class="btn" id="tcg-sell-yes"${sellSum(STATE.ask.slice(5)).wait ? ' disabled' : ''}>Sell</button><button type="button" class="chip" id="tcg-del-no">Cancel</button>`
          : STATE.ask ? `<b>${ASK[STATE.ask]}</b><button type="button" class="btn ptcg-danger" id="tcg-del-yes">Delete</button><button type="button" class="chip" id="tcg-del-no">Cancel</button>`
          : `<b>${STATE.picked.size} selected</b><button type="button" class="chip" id="tcg-pick-all">Select all shown</button>${sellBtn('picked', 'Sell selected')}${sellBtn('dup', 'Sell extra copies')}${sellBtn('all', 'Sell all')}${canDelete ? `<button type="button" class="chip" data-tcg-ask="picked"${STATE.picked.size ? '' : ' disabled'}>Delete selected</button><button type="button" class="chip" data-tcg-ask="dup"${spare ? '' : ' disabled'}>Delete extra copies</button><button type="button" class="chip" data-tcg-ask="all">Delete all</button>` : ''}`}
        </div>` : '';
      const undoHTML = STATE.undo ? `<div class="ptcg-manage" role="status"><span>${esc(STATE.undo.msg)}</span><button type="button" class="chip" id="tcg-undo">Undo</button></div>` : '';
      const curDeck = getActiveDeck();
      const curBinder = getActiveBinder();
      const deckCounts = {};
      curDeck.cards.forEach(id => { deckCounts[id] = (deckCounts[id] || 0) + 1; });
      const copies = c => curDeck.cards.filter(id => CARD_BY_ID[id]?.name === c.name).length;
      const check = RULES.checkDeck(curDeck.cards, playCard), starter = RULES.STARTERS.find(d => d.id === curDeck.id);
      const group = kind => Object.keys(deckCounts).filter(id => CARD_BY_ID[id] && RULES.kindOf(playCard(id)) === kind);
      const todo = (kind, name, [lo, hi], words) => {
        const n = check.n[kind], ok = n >= lo && n <= hi, say = n < lo ? `Add ${lo - n} more` : n > hi ? `${n - hi} more than needed` : 'Good';
        return `<button type="button" class="ptcg-todo${ok ? ' ok' : ''}" data-tcg-want="${kind}"><b>${name}</b><span>${n} <small>of ${lo}–${hi}</small></span><i><u style="width:${Math.min(100, n / lo * 100)}%"></u></i><small>${say}${ok ? '' : `. ${words}`}</small></button>`;
      };
      const thumbs = kind => group(kind).map(id => { const c = CARD_BY_ID[id]; return `<button type="button" class="ptcg-thumb" data-tcg-deck-sub="${esc(id)}" title="Remove one ${esc(c.name)}" aria-label="Remove one ${esc(c.name)}, ${deckCounts[id]} in deck">${BT.face(c)}<b>×${deckCounts[id]}</b><i aria-hidden="true">−</i></button>`; }).join('');

      const deckStepper = c => {
        const inD = deckCounts[c.id] || 0;
        const maxC = Math.min(4, SAVE.owned[c.id] || 1);
        const canAdd = curDeck.cards.length < 60 && inD < maxC && copies(c) < 4;
        if (!inD) return `<button type="button" class="chip ptcg-foot" data-tcg-deck-add="${esc(c.id)}"${canAdd ? '' : ' disabled'}>Add to deck</button>`;
        return `<div class="ptcg-step">
          <button type="button" class="chip" data-tcg-deck-sub="${esc(c.id)}" aria-label="Remove one ${esc(c.name)}">−</button>
          <b>${inD} in deck</b>
          <button type="button" class="chip" data-tcg-deck-add="${esc(c.id)}" aria-label="Add one ${esc(c.name)}"${canAdd ? '' : ' disabled'}>+</button>
        </div>`;
      };

      const binderToggle = c => {
        const inB = curBinder.cards.includes(c.id);
        return `<button type="button" class="chip ptcg-foot${inB ? ' on' : ''}" data-tcg-binder-tog="${esc(c.id)}" aria-pressed="${inB}">${inB ? 'In binder' : 'Add to binder'}</button>`;
      };

      bodyHTML = `
        <section class="card ptcg-panel">
          <div class="project-strip ptcg-tabs" role="tablist" aria-label="Card views">
            ${[['decks', 'Decks', SAVE.decks.length], ['binders', 'Binders', SAVE.binders.length], ['owned', 'All cards', allOwnedPool.length]].map(([id, name, n]) => `<button type="button" class="chip${STATE.deckSubTab === id ? ' on' : ''}" role="tab" aria-selected="${STATE.deckSubTab === id}" data-tcg-dsub="${id}">${name} <span class="project-count">${n}</span></button>`).join('')}
          </div>

          ${STATE.deckSubTab === 'decks' ? `
            <div class="ptcg-box">
              <div class="ptcg-bar">
                <div class="ptcg-scroll">
                  ${SAVE.decks.map(d => `<button type="button" class="chip${d.id === curDeck.id ? ' on' : ''}" data-tcg-deck-sel="${esc(d.id)}">${esc(d.name)} <span class="project-count">${d.cards.length}</span></button>`).join('')}
                  <button type="button" class="chip" id="tcg-deck-new">+ New</button>
                </div>
                <div class="ptcg-acts">
                  <button type="button" class="chip" id="tcg-deck-ren" title="Rename deck" aria-label="Rename deck">${icon('pen')}</button>
                  ${starter ? (curDeck.cards.slice().sort().join() === starter.cards.slice().sort().join() ? '' : '<button type="button" class="chip" id="tcg-deck-reset">Reset</button>') : `<button type="button" class="chip" id="tcg-deck-del" title="Delete deck" aria-label="Delete deck">${icon('bin')}</button>`}
                  <button type="button" class="btn" id="tcg-go-battle">Battle</button>
                </div>
              </div>
              <div class="ptcg-plan">
                <div class="ptcg-plan-top"><b>${check.ok ? 'Ready to battle' : 'What to put in'}</b><span>${check.total} of 60 cards</span>${check.ok ? '' : '<button type="button" class="btn" id="tcg-deck-fill">Fill for me</button>'}</div>
                ${check.ok ? '' : `<ul>${check.problems.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`}
                <div class="ptcg-todos">${todo('mon', 'Pokémon', RULES.ADVICE.mon, 'Start with Basics, then what they evolve into.')}${todo('tr', 'Trainers', RULES.ADVICE.tr, 'They draw cards, heal and find Pokémon.')}${todo('en', 'Energy', RULES.ADVICE.en, 'Pokémon need it to attack.')}</div>
              </div>
              ${[['mon', 'Pokémon'], ['tr', 'Trainers']].map(([k, name]) => check.n[k] ? `<div><h4>${name} <span class="mut">${check.n[k]}</span></h4><div class="ptcg-deck">${thumbs(k)}</div></div>` : '').join('')}
              <div><h4>Energy <span class="mut">${check.n.en}</span></h4><div class="ptcg-energy">${RULES.ELEMENTS.map(el => { const id = 'en-' + el.toLowerCase(), n = deckCounts[id] || 0; return `<div class="ptcg-en" style="--c:${BT.COLOR[el]}"><span>${BT.glyph(el)}</span><b>${el}</b><button type="button" class="chip" data-tcg-en-sub="${id}" aria-label="Remove ${el} Energy"${n ? '' : ' disabled'}>−</button><strong>${n}</strong><button type="button" class="chip" data-tcg-en-add="${id}" aria-label="Add ${el} Energy"${check.total < 60 ? '' : ' disabled'}>+</button></div>`; }).join('')}</div></div>
              <p class="mut">Tap a card to take one out. Up to 4 copies of a card. Energy has no limit.</p>
            </div>
          ` : STATE.deckSubTab === 'binders' ? `
            <div class="ptcg-box">
              <div class="ptcg-bar">
                <div class="ptcg-scroll">
                  ${SAVE.binders.map(b => `<button type="button" class="chip${b.id === curBinder.id ? ' on' : ''}" data-tcg-binder-sel="${esc(b.id)}">${esc(b.name)} <span class="project-count">${b.cards.length}</span></button>`).join('')}
                  <button type="button" class="chip" id="tcg-binder-new">+ New</button>
                </div>
                <div class="ptcg-acts">
                  <button type="button" class="chip" id="tcg-binder-ren" title="Rename binder" aria-label="Rename binder">${icon('pen')}</button>
                  ${SAVE.binders.length > 1 ? `<button type="button" class="chip" id="tcg-binder-del" title="Delete binder" aria-label="Delete binder">${icon('bin')}</button>` : ''}
                </div>
              </div>
              ${curBinder.cards.length ? `<div class="ptcg-deck">
                ${curBinder.cards.map(id => CARD_BY_ID[id]).filter(Boolean).map(c => `<button type="button" class="ptcg-thumb" data-tcg-binder-tog="${esc(c.id)}" title="Remove ${esc(c.name)}" aria-label="Remove ${esc(c.name)} from binder">${picHTML(c)}<i aria-hidden="true">✕</i></button>`).join('')}
              </div>` : '<p class="mut">This binder is empty. Add cards from below.</p>'}
            </div>
          ` : ''}

          <div class="ptcg-tools">
            <input type="search" id="tcg-owned-q" value="${esc(STATE.ownedQ)}" placeholder="Search your cards" aria-label="Search your cards">
            <div class="ptcg-pickers">
              <select data-tcg-sort aria-label="Sort cards">${Object.entries(SORTS).map(([id, [name]]) => `<option value="${id}"${STATE.sort === id ? ' selected' : ''}>${name}</option>`).join('')}</select>
              <button type="button" class="chip${fltOn ? ' on' : ''}" id="tcg-flt-open" aria-expanded="${STATE.fltOpen}">Filters${fltOn ? ` <span class="project-count">${fltOn}</span>` : ''}</button>
              <button type="button" class="chip${STATE.manage ? ' on' : ''}" id="tcg-manage" aria-pressed="${STATE.manage}">${STATE.manage ? 'Done' : canDelete ? 'Sell or delete' : 'Sell cards'}</button>
            </div>
          </div>
          ${STATE.fltOpen ? `<div class="ptcg-filters">
            ${pick('mon', 'Pokémon', 'Any Pokémon', tally(c => isMon(c) && c.name), F.mon)}
            ${pick('type', 'Type', 'Any type', tally(c => c.type), STATE.filterType)}
            ${pick('range', 'Card number', 'Any number', ranges, F.range, k => k.replace('-', ' to '), (a, b) => parseInt(a, 10) - parseInt(b, 10))}
            ${pick('set', 'Pack', 'Any pack', tally(c => c.setCode || 'Starter'), F.set, setName, (a, b) => setName(a).localeCompare(setName(b)))}
            ${pick('rar', 'Rarity', 'Any rarity', tally(c => c.rar), F.rar, k => RAR_NAME[k] || k, (a, b) => RARITY.indexOf(a) - RARITY.indexOf(b))}
            ${pick('stage', 'Stage', 'Any stage', tally(c => isMon(c) && c.stage), F.stage)}
            <div class="ptcg-fltend"><button type="button" class="chip${F.dup ? ' on' : ''}" id="tcg-flt-dup" aria-pressed="${F.dup}">More than one copy</button>${fltOn ? '<button type="button" class="chip" id="tcg-flt-clear">Clear filters</button>' : ''}</div>
          </div>` : ''}
          ${manageHTML}${undoHTML}
          <p class="mut" style="margin:0;font-size:13px">${filteredOwned.length === allOwnedPool.length ? `${allOwnedPool.length} cards` : `${filteredOwned.length} of ${allOwnedPool.length} cards`} · <span data-tcg-worth="all"></span></p>

          <div class="ptcg-cards">
            ${filteredOwned.map(c => cardHTML(c, { count: SAVE.owned[c.id], footer: STATE.manage ? `<button type="button" class="chip ptcg-foot${STATE.picked.has(c.id) ? ' on' : ''}" data-tcg-pick="${esc(c.id)}" aria-pressed="${STATE.picked.has(c.id)}">${STATE.picked.has(c.id) ? 'Selected' : 'Select'}</button>` : STATE.deckSubTab === 'decks' ? deckStepper(c) : STATE.deckSubTab === 'binders' ? binderToggle(c) : '' })).join('') || '<p class="mut ptcg-empty">No cards match.</p>'}
          </div>
        </section>`;
    } else bodyHTML = BT.html();

    const tab = (id, label, count = '') => `<button type="button" class="chip${STATE.tab === id ? ' on' : ''}" role="tab" aria-selected="${STATE.tab === id}" data-tcg-tab="${id}">${label}${count ? ` <span class="project-count">${count}</span>` : ''}</button>`;
    root.innerHTML = `<div class="gm-page ptcg-page">
      <header class="dashboard-head ptcg-top">
        <button type="button" class="backbtn" ${STATE.tab === 'packs' && (STATE.stagePack || STATE.opened) ? 'id="tcg-back-packs" title="Back to packs" aria-label="Back to packs"' : 'data-a="games" title="Back to Games" aria-label="Back to Games"'}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <h2>Pocket TCG</h2>
        <div class="ptcg-stats">
          <span class="ptcg-coins" title="Your coins">${icon('coin')}${wallet().toLocaleString()}</span>
          <span title="Battles won">${icon('cup')}${SAVE.wins}</span>
          <button type="button" id="tcg-mute" title="${SFX_MUTED ? 'Turn sound on' : 'Turn sound off'}" aria-label="${SFX_MUTED ? 'Turn sound on' : 'Turn sound off'}">${icon(SFX_MUTED ? 'muted' : 'sound')}</button>
        </div>
      </header>

      <div class="project-strip ptcg-tabs" role="tablist" aria-label="Pocket TCG sections">
        ${tab('packs', 'Packs')}${tab('binder', 'Cards', String(ownedCount))}${tab('battle', 'Battle')}
      </div>

      ${bodyHTML}
    </div>`;

    root.querySelector('#tcg-mute')?.addEventListener('click', () => {
      SFX_MUTED = !SFX_MUTED;
      try { localStorage.setItem('amlq-tcg-mute', SFX_MUTED ? '1' : '0'); } catch {}
      tcgPage();
    });

    root.querySelectorAll('[data-tcg-tab]').forEach(b => b.addEventListener('click', () => {
      STATE.tab = b.dataset.tcgTab;
      tcgPage();
    }));

    root.querySelectorAll('[data-tcg-era]').forEach(b => b.addEventListener('click', () => {
      STATE.era = b.dataset.tcgEra;
      STATE.liveShown = 24;
      tcgPage();
    }));
    root.querySelector('#tcg-live-q')?.addEventListener('input', e => {
      STATE.liveQ = e.target.value;
      STATE.liveShown = 24;
      tcgPage();
      const inp = document.getElementById('tcg-live-q');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
    root.querySelector('#tcg-live-more')?.addEventListener('click', () => { STATE.liveShown += 24; tcgPage(); });

    root.querySelectorAll('[data-tcg-pack]').forEach(b => b.addEventListener('click', () => {
      STATE.stagePack = b.dataset.tcgPack;
      STATE.opened = null;
      STATE.liveErr = '';
      if (String(STATE.stagePack).startsWith('live:')) void prefetchLiveSet(STATE.stagePack.slice(5));
      tcgPage();
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch {}
    }));

    const triggerRip = () => {
      if (STATE.ripping || !STATE.stagePack || STATE.liveRippingBusy) return;
      const cost = packCost();
      if (wallet() < cost) { STATE.liveErr = `Not enough coins. This pack costs ${cost}. Win battles to earn more.`; tcgPage(); return; }
      if (cost && !window.spendCoins?.(cost)) return;   // charge for the pack
      STATE.freePack = !cost;
      STATE.undo = null; // an undo now would take the new cards away
      persist();
      STATE.ripping = true;
      const pkEl = root.querySelector('#tcg-big-pack');
      const flEl = root.querySelector('#tcg-flash');
      const stEl = root.querySelector('#tcg-rip-stage');
      if (pkEl) pkEl.classList.add('ripping');
      if (flEl) flEl.classList.add('go');
      if (stEl) {
        const cols = ['#fde047', '#f472b6', '#38bdf8', '#4ade80', '#ffffff', '#f97316'];
        for (let i = 0; i < 24; i++) {
          const p = document.createElement('span');
          p.className = 'ptcg-pt';
          const ang = (Math.PI * 2 * i) / 24 + (Math.random() * 0.25);
          const dist = 70 + Math.random() * 130;
          p.style.left = '50%'; p.style.top = '46%';
          p.style.background = cols[i % cols.length];
          p.style.setProperty('--dx', Math.round(Math.cos(ang) * dist) + 'px');
          p.style.setProperty('--dy', Math.round(Math.sin(ang) * dist) + 'px');
          stEl.appendChild(p);
        }
      }
      sfx('rip');
      const pid = STATE.stagePack;
      setTimeout(() => { if (String(pid).startsWith('live:')) rollLivePack(pid.slice(5)); else rollPack(pid); }, 460);
    };

    root.querySelector('#tcg-rip-btn')?.addEventListener('click', triggerRip);
    root.querySelectorAll('[data-tcg-luck]').forEach(b => b.addEventListener('click', () => { if (STATE.ripping || STATE.liveRippingBusy) return; window.tcgLuck.set(b.dataset.tcgLuck); STATE.liveErr = ''; tcgPage(); root.querySelector(`[data-tcg-luck="${luckNo()}"]`)?.focus({ preventScroll: true }); }));

    // Interactive swipe-to-rip across the top seal (mobile & desktop)
    const capEl = root.querySelector('#tcg-cap');
    const sliceEl = root.querySelector('#tcg-slice');
    if (capEl) {
      let sx = null;
      capEl.addEventListener('pointerdown', e => { sx = e.clientX; capEl.setPointerCapture(e.pointerId); });
      capEl.addEventListener('pointermove', e => {
        if (sx == null || STATE.ripping) return;
        const pct = Math.max(0, Math.min(100, ((e.clientX - sx) / 140) * 100));
        if (sliceEl) sliceEl.style.width = pct + '%';
        if (pct >= 72) { sx = null; triggerRip(); }
      });
      capEl.addEventListener('pointerup', () => { sx = null; if (sliceEl && !STATE.ripping) sliceEl.style.width = '0%'; });
    }

    const advanceCard = () => {
      if (!STATE.opened) return;
      STATE.revealIdx++;
      const nxt = STATE.opened[STATE.revealIdx];
      if (nxt && ['EX', 'SIR', 'Crown', 'Holo'].includes(nxt.card.rar)) sfx('rare');
      else sfx('energy');
      tcgPage();
    };
    root.querySelector('#tcg-next-card')?.addEventListener('click', advanceCard);
    root.querySelector('#tcg-next-btn')?.addEventListener('click', advanceCard);
    root.querySelector('#tcg-skip-all')?.addEventListener('click', () => {
      if (!STATE.opened) return;
      STATE.revealIdx = STATE.opened.length;
      if (STATE.opened.some(x => ['EX', 'SIR', 'Crown'].includes(x.card.rar))) sfx('rare');
      tcgPage();
    });

    root.querySelector('#tcg-rip-again')?.addEventListener('click', () => {
      STATE.stagePack = STATE.openedPack || PACKS[0].id;
      STATE.opened = null;
      tcgPage();
    });
    const pullStrip = root.querySelector('#tcg-pull-strip');
    if (pullStrip) {
      pullStrip.addEventListener('wheel', e => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.preventDefault();
          pullStrip.scrollLeft += e.deltaY;
        }
      }, { passive: false });
    }
    root.querySelector('#tcg-back-packs')?.addEventListener('click', () => { if (STATE.ripping) return; STATE.opened = null; STATE.stagePack = null; tcgPage(); window.scrollTo(0, 0); });
    root.querySelector('#tcg-go-battle')?.addEventListener('click', () => { STATE.tab = 'battle'; tcgPage(); });

    root.querySelectorAll('[data-tcg-sel]').forEach(b => b.addEventListener('change', () => {
      if (b.dataset.tcgSel === 'type') STATE.filterType = b.value || 'All'; else STATE.flt[b.dataset.tcgSel] = b.value;
      tcgPage(); document.querySelector(`[data-tcg-sel="${b.dataset.tcgSel}"]`)?.focus({ preventScroll: true });
    }));
    root.querySelector('[data-tcg-sort]')?.addEventListener('change', e => { STATE.sort = e.target.value; tcgPage(); });
    const on = (id, fn) => root.querySelector(id)?.addEventListener('click', () => { fn(); tcgPage(); });
    on('#tcg-flt-open', () => { STATE.fltOpen = !STATE.fltOpen; });
    on('#tcg-flt-dup', () => { STATE.flt.dup = !STATE.flt.dup; });
    on('#tcg-flt-clear', () => { STATE.filterType = 'All'; STATE.flt = { kind: '', mon: '', rar: '', set: '', stage: '', range: '', dup: false }; });
    on('#tcg-manage', () => { STATE.manage = !STATE.manage; STATE.picked.clear(); STATE.ask = ''; });
    on('#tcg-pick-all', () => root.querySelectorAll('[data-tcg-pick]').forEach(b => STATE.picked.add(b.dataset.tcgPick)));
    on('#tcg-del-no', () => { STATE.ask = ''; });
    on('#tcg-del-yes', () => deleteCards(STATE.ask));
    on('#tcg-sell-yes', () => sellCards(STATE.ask.slice(5)));
    on('#tcg-undo', () => { if (STATE.undo?.coins && !window.spendCoins?.(STATE.undo.coins)) { STATE.undo.msg = `You need ${STATE.undo.coins.toLocaleString()} coins to undo the sale.`; return; } if (STATE.undo) { SAVE = JSON.parse(STATE.undo.save); Object.values(SAVE.liveCards || {}).forEach(c => { CARD_BY_ID[c.id] = c; }); STATE.undo = null; persist(); } });
    root.querySelectorAll('[data-tcg-ask]').forEach(b => b.addEventListener('click', () => { STATE.ask = b.dataset.tcgAsk; if (STATE.ask.startsWith('sell-')) { loadRate(); sellList(STATE.ask.slice(5)).forEach(([c]) => askPrice(priceId(c))); } tcgPage(); }));
    root.querySelectorAll('[data-tcg-pick]').forEach(b => b.addEventListener('click', () => { const id = b.dataset.tcgPick; if (!STATE.picked.delete(id)) STATE.picked.add(id); tcgPage(); }));
    root.querySelectorAll('[data-tcg-dsub]').forEach(b => b.addEventListener('click', () => { STATE.deckSubTab = b.dataset.tcgDsub; tcgPage(); }));
    root.querySelector('#tcg-owned-q')?.addEventListener('input', e => {
      STATE.ownedQ = e.target.value;
      tcgPage();
      const inp = document.getElementById('tcg-owned-q');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
    root.querySelectorAll('[data-tcg-deck-sel]').forEach(b => b.addEventListener('click', () => {
      SAVE.activeDeckId = b.dataset.tcgDeckSel;
      persist();
      tcgPage();
    }));
    root.querySelector('#tcg-deck-new')?.addEventListener('click', () => {
      window.askText('New deck', 'Name', 'Deck ' + (SAVE.decks.length + 1), 'Add deck', name => {
        const id = 'deck-' + Date.now();
        SAVE.decks.push({ id, name, cards: [] });
        SAVE.activeDeckId = id;
        persist();
        tcgPage();
      }, null, 28);
    });
    root.querySelector('#tcg-deck-ren')?.addEventListener('click', () => {
      const d = getActiveDeck();
      window.askText('Rename deck', 'Name', d.name, 'Rename', name => { d.name = name; persist(); tcgPage(); }, null, 28);
    });
    root.querySelector('#tcg-deck-del')?.addEventListener('click', () => {
      if (SAVE.decks.length <= 1) return;
      const d = getActiveDeck();
      window.showModal('Delete this deck?', '"' + esc(d.name) + '" is removed. Your cards stay in your collection.', 'Delete', () => {
        SAVE.decks = SAVE.decks.filter(x => x.id !== d.id);
        SAVE.activeDeckId = SAVE.decks[0].id;
        persist();
        tcgPage();
      }, true);
    });
    root.querySelectorAll('[data-tcg-deck-add]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.tcgDeckAdd;
      const d = getActiveDeck();
      const cur = d.cards.filter(x => x === id).length;
      const maxC = Math.min(4, SAVE.owned[id] || 1);
      if (d.cards.length < 60 && cur < maxC && d.cards.filter(x => CARD_BY_ID[x]?.name === CARD_BY_ID[id].name).length < 4) {
        d.cards.push(id);
        persist();
        tcgPage();
      }
    }));
    const editDeck = fn => { const y = window.scrollY; fn(getActiveDeck()); persist(); tcgPage(); window.scrollTo(0, y); };
    root.querySelector('#tcg-deck-fill')?.addEventListener('click', () => editDeck(d => { d.cards = RULES.fillDeck(d.cards, SAVE.owned, playCard); }));
    root.querySelector('#tcg-deck-reset')?.addEventListener('click', () => editDeck(d => { d.cards = RULES.STARTERS.find(x => x.id === d.id).cards.slice(); }));
    root.querySelectorAll('[data-tcg-en-add]').forEach(b => b.addEventListener('click', () => editDeck(d => { if (d.cards.length < 60) d.cards.push(b.dataset.tcgEnAdd); })));
    root.querySelectorAll('[data-tcg-en-sub]').forEach(b => b.addEventListener('click', () => editDeck(d => { const i = d.cards.lastIndexOf(b.dataset.tcgEnSub); if (i >= 0) d.cards.splice(i, 1); })));
    root.querySelectorAll('[data-tcg-want]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.tcgWant;
      if (k === 'en') { document.querySelector('.ptcg-energy')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      STATE.filterType = k === 'tr' ? 'Trainer' : 'All'; STATE.flt = { kind: k === 'mon' ? 'mon' : '', mon: '', rar: '', set: '', stage: '', range: '', dup: false };
      tcgPage(); document.querySelector('.ptcg-cards')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }));
    root.querySelectorAll('[data-tcg-deck-sub]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.tcgDeckSub;
      const d = getActiveDeck();
      const idx = d.cards.lastIndexOf(id);
      if (idx >= 0) {
        d.cards.splice(idx, 1);
        persist();
        tcgPage();
      }
    }));
    root.querySelectorAll('[data-tcg-binder-sel]').forEach(b => b.addEventListener('click', () => {
      SAVE.activeBinderId = b.dataset.tcgBinderSel;
      persist();
      tcgPage();
    }));
    root.querySelector('#tcg-binder-new')?.addEventListener('click', () => {
      window.askText('New binder', 'Name', 'Binder ' + (SAVE.binders.length + 1), 'Add binder', name => {
        const id = 'binder-' + Date.now();
        SAVE.binders.push({ id, name, cards: [] });
        SAVE.activeBinderId = id;
        persist();
        tcgPage();
      }, null, 28);
    });
    root.querySelector('#tcg-binder-ren')?.addEventListener('click', () => {
      const bn = getActiveBinder();
      window.askText('Rename binder', 'Name', bn.name, 'Rename', name => { bn.name = name; persist(); tcgPage(); }, null, 28);
    });
    root.querySelector('#tcg-binder-del')?.addEventListener('click', () => {
      if (SAVE.binders.length <= 1) return;
      const bn = getActiveBinder();
      window.showModal('Delete this binder?', '"' + esc(bn.name) + '" is removed. Your cards stay in your collection.', 'Delete', () => {
        SAVE.binders = SAVE.binders.filter(x => x.id !== bn.id);
        SAVE.activeBinderId = SAVE.binders[0].id;
        persist();
        tcgPage();
      }, true);
    });
    root.querySelectorAll('[data-tcg-binder-tog]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.tcgBinderTog;
      const bn = getActiveBinder();
      const idx = bn.cards.indexOf(id);
      if (idx >= 0) bn.cards.splice(idx, 1);
      else bn.cards.unshift(id);
      persist();
      tcgPage();
    }));

    if (STATE.tab === 'battle') BT.wire(root);
    // Prices: what is on the screen first; everything when a total or a price order is shown.
    root.querySelectorAll('[data-tcg-price]').forEach(el => { if (!PRICES.has(el.dataset.tcgPrice)) priceEye ? priceEye.observe(el) : askPrice(el.dataset.tcgPrice); });
    if (STATE.tab === 'binder' && STATE.deckSubTab === 'owned' || STATE.sort === 'price' && STATE.tab === 'binder') ownedCards().forEach(c => askPrice(priceId(c)));
    paintPrices();
  };
  /* changed on your other device or in another tab: read it again, so this page never saves an old copy over it */
  addEventListener('lil-sync', e => { if (e.detail.includes(STORE_KEY)) SAVE = loadSave(); });
  addEventListener('lil-sync-draw', e => { if (e.detail.view === 'tcg' && e.detail.keys.includes(STORE_KEY) && !STATE.stagePack && !STATE.opened && STATE.tab !== 'battle' && !document.querySelector('dialog[open]')) window.tcgPage(); });
})();
