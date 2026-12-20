/* LockInLah — Pocket TCG: Authentic TCG Pack Opener, Evolution & Trainer Battle (Mobile & Desktop) */
(function () {
  const STORE_KEY = 'amlq-tcg-v2';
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
  const MON_CARDS = CARDS.filter(c => c.type !== 'Trainer');
  const TRAINERS = CARDS.filter(c => c.type === 'Trainer');

  const PACKS = [
    // Mega Evolution Era (Recent & Upcoming)
    { id: 'flowing-fists',  era: 'mega', date: 'Feb 2027',  code: 'ME05',  logo: 'xy3',    name: 'Flowing Fists',        sub: 'Mega Lucario ex · Mega Gallade ex',   grad: 'linear-gradient(155deg,#1e3a8a,#2563eb,#f59e0b)', dex: 10059 },
    { id: 'delta-reign',    era: 'mega', date: 'Nov 2026',  code: 'ME04',  logo: 'xy6',    name: 'Delta Reign',          sub: 'Mega Rayquaza ex · Mega Garchomp ex', grad: 'linear-gradient(155deg,#064e3b,#059669,#eab308)', dex: 10079 },
    { id: 'celebration-30', era: 'mega', date: 'Sept 2026', code: 'ME30',  logo: 'cel25',  name: '30th Celebration',     sub: 'Mega Charizard X ex · Lugia ex',      grad: 'linear-gradient(155deg,#78350f,#dc2626,#facc15)', dex: 10034 },
    { id: 'pitch-black',    era: 'mega', date: 'July 2026', code: 'ME03',  logo: 'xy4',    name: 'Pitch Black',          sub: 'Mega Gengar ex · Mega Tyranitar ex',  grad: 'linear-gradient(155deg,#0f172a,#4c1d95,#9333ea)', dex: 10038 },
    // Scarlet & Violet Era
    { id: 'black-bolt',     era: 'sv',   date: '2025',      code: 'SV10B', logo: 'bw1',    name: 'Black Bolt',           sub: 'Zekrom ex · Reshiram ex · Kyurem ex', grad: 'linear-gradient(155deg,#09090b,#1d4ed8,#38bdf8)', dex: 644 },
    { id: 'prismatic-evo',  era: 'sv',   date: 'Jan 2025',  code: 'SV8.5', logo: 'sv8pt5', name: 'Prismatic Evolutions', sub: 'Umbreon ex SIR · Sylveon ex · Eevee', grad: 'linear-gradient(155deg,#4c1d95,#ec4899,#38bdf8)', dex: 197 },
    { id: 'surging-sparks', era: 'sv',   date: 'Nov 2024',  code: 'SV08',  logo: 'sv8',    name: 'Surging Sparks',       sub: 'Pikachu ex Tera · Latias ex',         grad: 'linear-gradient(155deg,#713f12,#eab308,#f97316)', dex: 25 }
  ];

  const DEFAULT_DECK = ['c01', 'c02', 'c06', 'c11', 'c16', 'c20', 'c21', 'c25', 't01', 't02', 't03', 't04'];

  function loadSave() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      const owned = raw.owned && typeof raw.owned === 'object' && Object.keys(raw.owned).length
        ? raw.owned
        : Object.fromEntries(DEFAULT_DECK.map(id => [id, 2]));
      const deck = Array.isArray(raw.deck) && raw.deck.length >= 6
        ? raw.deck.filter(id => CARD_BY_ID[id]).slice(0, 12)
        : DEFAULT_DECK.slice();
      return {
        coins: Number.isFinite(raw.coins) ? raw.coins : 160,
        owned,
        deck,
        wins: Number(raw.wins) || 0,
        packs: Number(raw.packs) || 0
      };
    } catch {
      return { coins: 160, owned: Object.fromEntries(DEFAULT_DECK.map(id => [id, 2])), deck: DEFAULT_DECK.slice(), wins: 0, packs: 0 };
    }
  }

  let SAVE = loadSave();
  function persist() {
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
        // Tactile foil tear swoosh + soft sparkle pop
        swoosh(0.24, 900, 4200, 0.16);
        bell(880, 0.14, 0.22, 0.06);
        bell(1318.5, 0.19, 0.28, 0.05);
      } else if (type === 'rare') {
        // Warm shimmering crystal harp arpeggio (Cmaj9)
        [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => bell(f, i * 0.055, 0.42, 0.075));
      } else if (type === 'energy') {
        // Silky soft card flip brush + gentle chime
        swoosh(0.08, 1800, 3200, 0.06);
        bell(659.25, 0.02, 0.14, 0.055);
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

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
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
      .ptcg-stage-box{position:relative;min-height:430px;border-radius:20px;background:radial-gradient(circle at 50% 35%,color-mix(in srgb,var(--co) 22%,#1e1b4b),#090910 78%);border:1px solid var(--line);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px 16px;overflow:hidden;user-select:none;touch-action:none}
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
      .ptcg-hand-card img{height:52px;margin:0 auto;object-fit:contain}
      .ptcg-orb{display:inline-block;width:11px;height:11px;border-radius:50%;border:1.5px solid currentColor;margin-right:3px;vertical-align:middle}
      .ptcg-orb.on{background:currentColor;box-shadow:0 0 7px currentColor}
      .ptcg-hit{animation:ptcgShake .32s ease}
      .ptcg-pop{animation:ptcgPop .3s ease}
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
    if (card.ptcg && opts.hp == null) {
      const scanHi = `https://images.pokemontcg.io/${card.ptcg}_hires.png`;
      const scanStd = `https://images.pokemontcg.io/${card.ptcg}.png`;
      return `<div style="display:flex;flex-direction:column;gap:6px;height:100%">
        <div class="ptcg-real-wrap${rarCls}" data-tcg-inspect="${esc(card.id)}">
          ${newBadge}
          ${opts.count ? `<span style="position:absolute;bottom:8px;right:8px;z-index:6;font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;background:rgba(0,0,0,.72);color:#fff">×${opts.count}</span>` : ''}
          <img src="${scanHi}" data-std="${scanStd}" alt="${esc(card.name)}" loading="lazy">
        </div>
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
    stagePack: null, // selected pack ready to rip
    ripping: false,
    opened: null, // array of { card, isNew }
    revealIdx: 0, // 0..4 (1-by-1), 5 = summary grid
    openedPack: null,
    battle: null
  };

  function rollPack(packId) {
    const setCards = CARDS.filter(c => c.pack === packId);
    const sharedCommons = CARDS.filter(c => c.pack === 'all' && c.rar === 'Common');
    const sharedRares = CARDS.filter(c => c.pack === 'all' && (c.rar === 'Rare' || c.rar === 'Holo'));
    const highPool = setCards.filter(c => ['EX', 'SIR', 'Crown'].includes(c.rar));
    const midPool = [...setCards.filter(c => ['Holo', 'Rare'].includes(c.rar)), ...sharedRares];
    const pick = arr => arr[Math.floor(Math.random() * arr.length)] || CARDS[0];
    const rawPull = [
      pick(sharedCommons),
      pick(sharedCommons),
      pick(sharedCommons),
      pick(midPool.length ? midPool : sharedCommons),
      Math.random() < 0.62 && highPool.length ? pick(highPool) : pick(setCards.length ? setCards : midPool)
    ];
    const pull = rawPull.map(card => {
      const isNew = !SAVE.owned[card.id];
      SAVE.owned[card.id] = (SAVE.owned[card.id] || 0) + 1;
      return { card, isNew };
    });
    SAVE.packs++;
    persist();
    STATE.opened = pull;
    STATE.openedPack = packId;
    STATE.stagePack = null;
    STATE.ripping = false;
    STATE.revealIdx = 0;
    sfx('rip');
    window.tcgPage();
  }

  function mkUnit(card) {
    return { card, hp: card.hp, energy: 0, status: '', playedTurn: 0 };
  }

  function buildPlayableDeck(ids) {
    let list = ids.map(id => CARD_BY_ID[id]).filter(Boolean);
    // Ensure at least 4 Basics so opening hand always works smoothly
    const basics = list.filter(c => c.type !== 'Trainer' && c.stage === 'Basic');
    if (basics.length < 3) {
      ['c01', 'c06', 'c11', 'c16'].forEach(id => { if (list.length < 12) list.push(CARD_BY_ID[id]); });
    }
    return shuffle(list);
  }

  function drawOpening(deck) {
    const bIdx = deck.findIndex(c => c.type !== 'Trainer' && c.stage === 'Basic');
    const firstBasic = bIdx >= 0 ? deck.splice(bIdx, 1)[0] : MON_CARDS.find(c => c.stage === 'Basic');
    const hand = deck.splice(0, 4);
    return { active: mkUnit(firstBasic), bench: [], hand, deck };
  }

  function startBattle() {
    const pDeck = buildPlayableDeck(SAVE.deck.length >= 6 ? SAVE.deck : DEFAULT_DECK);
    const aiDeck = buildPlayableDeck(shuffle(CARDS.map(c => c.id)).slice(0, 12));
    const pSide = drawOpening(pDeck);
    const aiSide = drawOpening(aiDeck);
    // Give AI 1 bench basic if available in hand
    const aiBenchIdx = aiSide.hand.findIndex(c => c.type !== 'Trainer' && c.stage === 'Basic');
    if (aiBenchIdx >= 0) aiSide.bench.push(mkUnit(aiSide.hand.splice(aiBenchIdx, 1)[0]));

    STATE.battle = {
      turnNum: 1,
      turn: 'player',
      p: pSide,
      ai: aiSide,
      pPrizes: 0,
      aiPrizes: 0,
      energyLeft: 1,
      supporterUsed: false,
      psyUsed: false,
      dmgBonus: 0,
      log: 'Battle start! Attach Energy, play Basics/Trainers from your Hand, Evolve, or Attack!',
      hitTarget: null,
      winner: null
    };
    window.tcgPage();
  }

  function calcMoveDamage(attacker, defender, mv, benchCount, bonus) {
    let dmg = mv.d + (bonus || 0);
    let note = '';
    if (mv.fx === 'bench30') {
      dmg = Math.max(30, benchCount * 30) + (bonus || 0);
    } else if (mv.fx === 'extra50' && attacker.energy >= 5) {
      dmg += 60; note += ' (+60 surge!)';
    } else if (mv.fx === 'flip4x50' || mv.fx === 'flip4x40') {
      const per = mv.fx === 'flip4x50' ? 50 : 40;
      let heads = 0; for (let i = 0; i < 4; i++) if (Math.random() < 0.5) heads++;
      dmg = heads * per + (heads > 0 ? (bonus || 0) : 0);
      note += ` (${heads}/4 Heads)`;
    } else if (mv.fx === 'flipStreak') {
      let heads = 0; while (Math.random() < 0.5 && heads < 6) heads++;
      dmg = heads * 20 + (heads > 0 ? (bonus || 0) : 0);
      note += ` (${heads} Heads)`;
    }
    if (dmg > 0 && TYPES[defender.card.type]?.weak === attacker.card.type) {
      dmg += 20; note += ' (Weakness +20!)';
    }
    return { dmg, note };
  }

  function applyBetweenTurnStatus(side, label) {
    if (!side.active || !side.active.status) return '';
    if (side.active.status === 'Burned') {
      side.active.hp = Math.max(0, side.active.hp - 20);
      const cured = Math.random() < 0.5;
      if (cured) side.active.status = '';
      return ` ${label} took 20 Burn dmg${cured ? ' (cured!)' : ''}.`;
    }
    if (side.active.status === 'Paralyzed') {
      side.active.status = '';
    }
    return '';
  }

  function handleKO(isPlayerAttack) {
    const B = STATE.battle;
    const defSide = isPlayerAttack ? B.ai : B.p;
    if (!defSide.active || defSide.active.hp > 0) return '';
    const pts = defSide.active.card.rar === 'EX' ? 2 : 1;
    const koName = defSide.active.card.name;
    if (isPlayerAttack) B.pPrizes += pts; else B.aiPrizes += pts;
    if (defSide.bench.length > 0) {
      defSide.active = defSide.bench.shift();
    } else {
      defSide.active = null;
    }
    if (B.pPrizes >= 3 || !B.ai.active) {
      B.winner = 'player';
      SAVE.wins++;
      SAVE.coins += 65;
      persist();
      sfx('win');
      return ` ${koName} KO'd (+${pts} pt)! You win +65 Coins!`;
    }
    if (B.aiPrizes >= 3 || !B.p.active) {
      B.winner = 'ai';
      SAVE.coins += 20;
      persist();
      return ` ${koName} KO'd! Opponent wins (+20 Coins).`;
    }
    return ` ${koName} KO'd (+${pts} Prize pt)!`;
  }

  function executeAttack(isPlayer, mvNum) {
    const B = STATE.battle;
    const atkSide = isPlayer ? B.p : B.ai;
    const defSide = isPlayer ? B.ai : B.p;
    const atk = atkSide.active, def = defSide.active;
    if (!atk || !def) return;
    if (atk.status === 'Paralyzed') {
      B.log = `${atk.card.name} is Paralyzed and can't attack!`;
      atk.status = '';
      return;
    }
    const mv = mvNum === 2 && atk.card.m2 ? atk.card.m2 : atk.card.m1;
    const { dmg, note } = calcMoveDamage(atk, def, mv, atkSide.bench.length, isPlayer ? B.dmgBonus : 0);
    def.hp = Math.max(0, def.hp - dmg);
    B.hitTarget = isPlayer ? 'ai' : 'player';
    sfx('hit');

    let msg = `${atk.card.name} used ${mv.n} for ${dmg} dmg${note}!`;
    if (mv.fx === 'discard1') atk.energy = Math.max(0, atk.energy - 1);
    else if (mv.fx === 'discard2') atk.energy = Math.max(0, atk.energy - 2);
    else if (mv.fx === 'discardAll') atk.energy = 0;
    else if (mv.fx === 'heal20') { atk.hp = Math.min(atk.card.hp, atk.hp + 20); msg += ' Healed 20 HP.'; }
    else if (mv.fx === 'heal30') { atk.hp = Math.min(atk.card.hp, atk.hp + 30); msg += ' Healed 30 HP.'; }
    else if (mv.fx === 'recoil20') { atk.hp = Math.max(10, atk.hp - 20); msg += ' Took 20 recoil.'; }
    else if (mv.fx === 'burn' && Math.random() < 0.5) { def.status = 'Burned'; msg += ' Opponent Burned!'; }
    else if (mv.fx === 'para' && Math.random() < 0.5) { def.status = 'Paralyzed'; msg += ' Opponent Paralyzed!'; }
    else if ((mv.fx === 'snipe20' || mv.fx === 'snipe40') && defSide.bench.length) {
      const sn = mv.fx === 'snipe40' ? 40 : 20;
      const bTarget = defSide.bench[0];
      bTarget.hp = Math.max(0, bTarget.hp - sn);
      msg += ` Sniped ${bTarget.card.name} on bench for ${sn}!`;
      if (bTarget.hp <= 0) {
        defSide.bench.shift();
        if (isPlayer) B.pPrizes += bTarget.card.rar === 'EX' ? 2 : 1;
        else B.aiPrizes += bTarget.card.rar === 'EX' ? 2 : 1;
        msg += ` Bench ${bTarget.card.name} KO'd!`;
      }
    }

    msg += handleKO(isPlayer);
    B.log = msg;
  }

  function endPlayerTurn() {
    const B = STATE.battle;
    if (!B || B.winner) return;
    B.turn = 'ai';
    B.dmgBonus = 0;
    window.tcgPage();
    setTimeout(runAITurn, 650);
  }

  function runAITurn() {
    const B = STATE.battle;
    if (!B || B.winner) return;
    // Draw 1
    if (B.ai.deck.length) B.ai.hand.push(B.ai.deck.shift());
    // Play a Basic to bench if space
    if (B.ai.bench.length < 3) {
      const bi = B.ai.hand.findIndex(c => c.type !== 'Trainer' && c.stage === 'Basic');
      if (bi >= 0) B.ai.bench.push(mkUnit(B.ai.hand.splice(bi, 1)[0]));
    }
    // Evolve active if possible
    const evoIdx = B.ai.hand.findIndex(c => c.from && B.ai.active && c.from === B.ai.active.card.name);
    if (evoIdx >= 0) {
      const evo = B.ai.hand.splice(evoIdx, 1)[0];
      const dmgTaken = B.ai.active.card.hp - B.ai.active.hp;
      B.ai.active.card = evo;
      B.ai.active.hp = Math.max(10, evo.hp - dmgTaken);
      sfx('evolve');
    }
    // Attach 1 energy to AI active
    if (B.ai.active) B.ai.active.energy++;
    // Attack with strongest affordable move
    if (B.ai.active) {
      const can2 = B.ai.active.card.m2 && B.ai.active.energy >= B.ai.active.card.m2.c;
      const can1 = B.ai.active.energy >= B.ai.active.card.m1.c;
      if (can2) executeAttack(false, 2);
      else if (can1) executeAttack(false, 1);
      else B.log = `Opponent attached Energy to ${B.ai.active.card.name}.`;
    }
    if (!B.winner) {
      B.log += applyBetweenTurnStatus(B.p, 'Your Active');
      if (B.p.active && B.p.active.hp <= 0) B.log += handleKO(false);
    }
    if (!B.winner) {
      B.turnNum++;
      B.turn = 'player';
      B.energyLeft = 1;
      B.supporterUsed = false;
      B.psyUsed = false;
      if (B.p.deck.length) B.p.hand.push(B.p.deck.shift());
    }
    window.tcgPage();
    setTimeout(() => { if (STATE.battle === B) B.hitTarget = null; }, 380);
  }

  function playHandCard(idx) {
    const B = STATE.battle;
    if (!B || B.winner || B.turn !== 'player') return;
    const c = B.p.hand[idx];
    if (!c) return;
    if (c.type === 'Trainer') {
      if (c.stage === 'Supporter') {
        if (B.supporterUsed) { B.log = 'Only 1 Supporter Trainer allowed per turn.'; tcgPage(); return; }
        if (B.ai.active?.card.name === 'Gengar ex') { B.log = 'Gengar ex Shadowy Spellbind blocks Supporters!'; tcgPage(); return; }
        B.supporterUsed = true;
      }
      B.p.hand.splice(idx, 1);
      if (c.trFx === 'draw2') {
        for (let i = 0; i < 2; i++) if (B.p.deck.length) B.p.hand.push(B.p.deck.shift());
        B.log = "Professor's Research: Drew 2 cards!";
      } else if (c.trFx === 'heal30' && B.p.active) {
        B.p.active.hp = Math.min(B.p.active.card.hp, B.p.active.hp + 30);
        B.log = `Potion healed ${B.p.active.card.name} for +30 HP!`;
      } else if (c.trFx === 'pokeball') {
        const bi = B.p.deck.findIndex(x => x.type !== 'Trainer' && x.stage === 'Basic');
        if (bi >= 0) { const found = B.p.deck.splice(bi, 1)[0]; B.p.hand.push(found); B.log = `Poké Ball found ${found.name}!`; }
        else B.log = 'Poké Ball: No Basic cards left in deck.';
      } else if (c.trFx === 'dmg20') {
        B.dmgBonus += 20;
        B.log = 'Giovanni: +20 damage to your attack this turn!';
      } else if (c.trFx === 'sabrina') {
        if (B.ai.bench.length) {
          const old = B.ai.active;
          B.ai.active = B.ai.bench.shift();
          B.ai.bench.push(old);
          B.log = `Sabrina forced opponent to switch to ${B.ai.active.card.name}!`;
        } else B.log = 'Sabrina: Opponent has no Bench to switch.';
      }
      sfx('energy');
      tcgPage();
      return;
    }

    // Basic -> Bench
    if (c.stage === 'Basic') {
      if (B.p.bench.length >= 3) { B.log = 'Bench is full (max 3).'; tcgPage(); return; }
      const u = mkUnit(B.p.hand.splice(idx, 1)[0]);
      u.playedTurn = B.turnNum;
      B.p.bench.push(u);
      B.log = `Played ${c.name} onto your Bench!`;
      sfx('energy');
      tcgPage();
      return;
    }

    // Evolution -> Active or matching Bench
    const targets = [B.p.active, ...B.p.bench].filter(u => u && u.card.name === c.from);
    if (!targets.length) {
      B.log = `Need ${c.from} in play to evolve into ${c.name}.`;
      tcgPage();
      return;
    }
    const tgt = targets[0];
    const dmgTaken = tgt.card.hp - tgt.hp;
    tgt.card = B.p.hand.splice(idx, 1)[0];
    tgt.hp = Math.max(10, tgt.card.hp - dmgTaken);
    tgt.status = '';
    B.log = `Evolved ${c.from} into ${tgt.card.name}!`;
    sfx('evolve');
    tcgPage();
  }

  window.tcgPage = function tcgPage() {
    ensureStyle();
    if (typeof setAppView === 'function') setAppView('tcg'); else if (typeof VIEW !== 'undefined') VIEW = 'tcg';
    const root = document.getElementById('app');
    if (!root) return;

    const ownedCount = Object.keys(SAVE.owned).length;
    let bodyHTML = '';

    if (STATE.tab === 'packs') {
      const shownPacks = PACKS.filter(p => STATE.era === 'all' || p.era === STATE.era);
      if (STATE.stagePack) {
        const pk = PACKS.find(p => p.id === STATE.stagePack) || PACKS[0];
        bodyHTML = `
          <section class="ptcg-stage-box" id="tcg-rip-stage">
            <div class="ptcg-flash" id="tcg-flash"></div>
            <div style="text-align:center">
              <span class="tag" style="font-size:11px;margin-bottom:4px">${pk.era === 'mega' ? 'Mega Evolution Era' : 'Scarlet & Violet Era'} · ${esc(pk.date)}</span>
              <h3 style="margin:2px 0 0;font-size:20px">${esc(pk.name)}</h3>
            </div>
            <div class="ptcg-big-pack" id="tcg-big-pack" style="background:${pk.grad}">
              <div class="ptcg-pack-cap" id="tcg-cap">✂ SLIDE ACROSS TO RIP</div>
              <div class="ptcg-slice-bar" id="tcg-slice"></div>
              <img src="https://images.pokemontcg.io/${pk.logo}/logo.png" alt="${esc(pk.name)}" style="max-height:54px;max-width:86%;object-fit:contain;filter:drop-shadow(0 4px 8px rgba(0,0,0,.6));pointer-events:none" onerror="this.style.display='none'">
              <img src="${ART_URL(pk.dex)}" alt="${esc(pk.name)}" style="height:132px;object-fit:contain;filter:drop-shadow(0 12px 18px rgba(0,0,0,.55));pointer-events:none">
              <div style="text-align:center">
                <div style="font-size:15px;font-weight:900;line-height:1.15">${esc(pk.name)}</div>
                <div style="font-size:10px;opacity:.9;margin-top:2px">${esc(pk.code)} · 5 CARDS</div>
              </div>
            </div>
            <div class="row" style="gap:8px;flex-wrap:wrap;justify-content:center">
              <button type="button" class="btn" id="tcg-rip-btn">✦ Rip Pack</button>
              <button type="button" class="btn alt" id="tcg-stage-back">Change Set</button>
            </div>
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
              <button type="button" class="btn" id="tcg-next-btn">${STATE.revealIdx + 1 < STATE.opened.length ? 'Next Card' : 'See All 5 Pulls'}</button>
              <button type="button" class="btn alt" id="tcg-skip-all">Reveal All</button>
            </div>
          </section>`;
      } else if (STATE.opened) {
        const pk = PACKS.find(p => p.id === STATE.openedPack) || PACKS[0];
        bodyHTML = `
          <section class="card" style="padding:16px;display:grid;gap:14px">
            <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
              <div>
                <h3 style="margin:0">${esc(pk.name)} — Pack Results</h3>
                <p class="mut" style="margin:2px 0 0;font-size:12.5px">All 5 cards added to your Binder!</p>
              </div>
              <div class="row" style="gap:8px;flex-wrap:wrap">
                <button type="button" class="btn" id="tcg-rip-again">Open Another</button>
                <button type="button" class="btn alt" id="tcg-pick-pack">Change Set</button>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:10px">
              ${STATE.opened.map(x => cardHTML(x.card, { isNew: x.isNew, inspect: true })).join('')}
            </div>
          </section>`;
      } else {
        bodyHTML = `
          <section class="card" style="padding:16px;display:grid;gap:14px">
            <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
              <div>
                <h3 style="margin:0">Choose an Expansion Pack</h3>
                <p class="mut" style="margin:2px 0 0;font-size:12.5px">Swipe to rip open 5-card booster packs · Mega Evolution &amp; Scarlet &amp; Violet eras</p>
              </div>
              <div class="project-strip" role="tablist" aria-label="Expansion era" style="width:fit-content">
                <button type="button" class="chip${STATE.era === 'all' ? ' on' : ''}" data-tcg-era="all">All <span class="project-count">${PACKS.length}</span></button>
                <button type="button" class="chip${STATE.era === 'mega' ? ' on' : ''}" data-tcg-era="mega">Mega Evolution</button>
                <button type="button" class="chip${STATE.era === 'sv' ? ' on' : ''}" data-tcg-era="sv">Scarlet &amp; Violet</button>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:12px">
              ${shownPacks.map(p => `
                <button type="button" class="ptcg-pack" data-tcg-pack="${p.id}" style="background:${p.grad}">
                  <div class="row" style="width:100%;justify-content:space-between;align-items:center;font-size:10px;font-weight:800;letter-spacing:.06em;opacity:.92">
                    <span>${esc(p.code)}</span>
                    <span>${esc(p.date)}</span>
                  </div>
                  <img src="https://images.pokemontcg.io/${p.logo}/logo.png" alt="${esc(p.name)}" style="max-height:44px;max-width:88%;object-fit:contain;filter:drop-shadow(0 3px 6px rgba(0,0,0,.6))" onerror="this.style.display='none'">
                  <img src="${ART_URL(p.dex)}" alt="${esc(p.name)}" style="height:102px;object-fit:contain;filter:drop-shadow(0 10px 16px rgba(0,0,0,.5))">
                  <div style="text-align:center">
                    <div style="font-size:14.5px;font-weight:900;line-height:1.2">${esc(p.name)}</div>
                    <div style="font-size:10.5px;opacity:.88;margin-top:2px">${esc(p.sub)}</div>
                  </div>
                  <span style="padding:5px 13px;border-radius:999px;background:rgba(0,0,0,.44);font-size:11.5px;font-weight:800">Open Pack</span>
                </button>
              `).join('')}
            </div>
          </section>`;
      }
    } else if (STATE.tab === 'binder') {
      const types = ['All', ...Object.keys(TYPES)];
      const ownedCards = CARDS.filter(c => SAVE.owned[c.id] && (STATE.filterType === 'All' || c.type === STATE.filterType));
      bodyHTML = `
        <section class="card" style="padding:16px;display:grid;gap:12px">
          <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <div>
              <h3 style="margin:0">Card Binder &amp; 12-Card Deck</h3>
              <p class="mut" style="margin:0;font-size:12.5px">Collected ${ownedCount}/${CARDS.length} cards · Active Deck: <b>${SAVE.deck.length}/12</b> (include Basics, Evolutions &amp; Trainers)</p>
            </div>
            <div class="chips">
              ${types.map(t => `<button type="button" class="chip${STATE.filterType === t ? ' on' : ''}" data-tcg-flt="${t}">${t}</button>`).join('')}
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(185px,1fr));gap:10px">
            ${ownedCards.map(c => {
              const inDeck = SAVE.deck.includes(c.id);
              const footer = `<button type="button" class="btn" data-tcg-deck="${c.id}" style="min-height:30px;padding:4px 8px;font-size:11.5px;background:${inDeck ? 'rgba(0,0,0,.58)' : 'rgba(255,255,255,.22)'};color:#fff;border:1px solid rgba(255,255,255,.35)">${inDeck ? '✓ In Deck' : '+ Add to Deck'}</button>`;
              return cardHTML(c, { count: SAVE.owned[c.id], footer });
            }).join('')}
          </div>
        </section>`;
    } else {
      if (!STATE.battle) {
        startBattle();
        return;
      }
      const B = STATE.battle;
      const pl = B.p.active, ai = B.ai.active;
      const canM1 = !B.winner && B.turn === 'player' && pl && pl.energy >= pl.card.m1.c;
      const canM2 = !B.winner && B.turn === 'player' && pl && pl.card.m2 && pl.energy >= pl.card.m2.c;
      const hasGardevoir = [B.p.active, ...B.p.bench].some(u => u && u.card.name === 'Gardevoir');
      const orbs = (n, col) => `<span style="color:${col}">${[0, 1, 2].map(i => `<i class="ptcg-orb${i < n ? ' on' : ''}"></i>`).join('')}</span>`;
      const handAction = c => {
        if (c.type === 'Trainer') {
          if (c.stage === 'Supporter' && (B.supporterUsed || B.ai.active?.card.name === 'Gengar ex')) return '';
          return 'Use';
        }
        if (c.stage === 'Basic') return B.p.bench.length < 3 ? 'Play' : '';
        return [B.p.active, ...B.p.bench].some(u => u && u.card.name === c.from) ? 'Evolve!' : '';
      };
      bodyHTML = `
        <section class="card" style="padding:14px;display:grid;gap:12px">
          <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <div class="row" style="gap:12px;align-items:center;font-size:12.5px;font-weight:700;flex-wrap:wrap">
              <span>Turn ${B.turnNum}</span>
              <span>You ${orbs(B.pPrizes, '#4ade80')}</span>
              <span>AI ${orbs(B.aiPrizes, '#f87171')}</span>
              <span class="mut">Deck: ${B.p.deck.length}</span>
            </div>
            <button type="button" class="btn alt" id="tcg-new-battle" style="min-height:30px;padding:3px 11px;font-size:12px">New Match</button>
          </div>
          <div class="ptcg-pop" style="padding:9px 12px;border-radius:11px;background:color-mix(in srgb,var(--co) 13%,var(--bg));border:1px solid color-mix(in srgb,var(--co) 38%,var(--line));font-size:13px;font-weight:600">${esc(B.log)}</div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px;align-items:stretch">
            <div style="display:flex;flex-direction:column;gap:8px">
              <p class="lbl" style="margin:0">Your Active</p>
              <div style="flex:1">${pl ? cardHTML(pl.card, { hp: pl.hp, energy: pl.energy, status: pl.status, hit: B.hitTarget === 'player' }) : '<div class="mut">No Active card</div>'}</div>
              <p class="mut" style="margin:2px 0 0;font-size:11.5px">Your Bench (${B.p.bench.length}/3 · tap to ${B.energyLeft > 0 ? 'attach ⚡' : 'retreat'}):</p>
              <div class="ptcg-bench">
                ${[0, 1, 2].map(i => {
                  const u = B.p.bench[i];
                  if (!u) return `<div style="border:1px dashed var(--line);border-radius:12px;min-height:78px;display:flex;align-items:center;justify-content:center;font-size:11px;color:var(--mut)">Empty</div>`;
                  const t = TYPES[u.card.type] || TYPES.Fire;
                  return `<button type="button" class="ptcg-mini" data-tcg-bench="${i}" style="background:${t.bg}" title="Tap to attach energy or retreat into Active">
                    ${cardImg(u.card, t.sym)}
                    <b style="width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(u.card.name)}</b>
                    <span>${u.hp}HP · ⚡${u.energy}</span>
                  </button>`;
                }).join('')}
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:8px">
              <p class="lbl" style="margin:0">Opponent Active</p>
              <div style="flex:1">${ai ? cardHTML(ai.card, { hp: ai.hp, energy: ai.energy, status: ai.status, hit: B.hitTarget === 'ai' }) : '<div class="mut">Knocked Out!</div>'}</div>
              <p class="mut" style="margin:2px 0 0;font-size:11.5px">Opponent Bench (${B.ai.bench.length}/3):</p>
              <div class="ptcg-bench">
                ${[0, 1, 2].map(i => {
                  const u = B.ai.bench[i];
                  if (!u) return `<div style="border:1px dashed var(--line);border-radius:12px;min-height:78px;display:flex;align-items:center;justify-content:center;font-size:11px;color:var(--mut)">Empty</div>`;
                  const t = TYPES[u.card.type] || TYPES.Fire;
                  return `<div class="ptcg-mini" style="background:${t.bg};cursor:default">
                    ${cardImg(u.card, t.sym)}
                    <b style="width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(u.card.name)}</b>
                    <span>${u.hp}HP · ⚡${u.energy}</span>
                  </div>`;
                }).join('')}
              </div>
            </div>
          </div>

          ${B.winner ? `
            <div style="text-align:center;padding:8px">
              <button type="button" class="btn" id="tcg-new-battle">Play Again</button>
            </div>
          ` : `
            <div style="display:grid;gap:10px;padding-top:8px;border-top:1px solid var(--line)">
              <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
                <button type="button" class="btn alt" id="tcg-attach"${B.energyLeft <= 0 || B.turn !== 'player' ? ' disabled' : ''}>⚡ Attach Energy (${B.energyLeft})</button>
                ${hasGardevoir ? `<button type="button" class="btn alt" id="tcg-psy"${B.psyUsed || B.turn !== 'player' ? ' disabled' : ''}>🔮 Psy Shadow (+1⚡)</button>` : ''}
                ${pl ? `<button type="button" class="btn" id="tcg-atk-1"${canM1 ? '' : ' disabled'}>${esc(pl.card.m1.n)} · ${pl.card.m1.d}${pl.card.m1.fx ? '*' : ''} (${pl.card.m1.c}⚡)</button>` : ''}
                ${pl && pl.card.m2 ? `<button type="button" class="btn" id="tcg-atk-2"${canM2 ? '' : ' disabled'}>${esc(pl.card.m2.n)} · ${pl.card.m2.d}${pl.card.m2.fx ? '*' : ''} (${pl.card.m2.c}⚡)</button>` : ''}
                <button type="button" class="btn alt" id="tcg-end-turn" style="margin-left:auto"${B.turn !== 'player' ? ' disabled' : ''}>End Turn</button>
              </div>
              <div>
                <p class="mut" style="margin:0 0 6px;font-size:12px">Your Hand (${B.p.hand.length}) — glowing gold cards are ready to play:</p>
                <div class="ptcg-hand">
                  ${B.p.hand.length ? B.p.hand.map((c, idx) => {
                    const t = TYPES[c.type] || TYPES.Trainer;
                    const act = B.turn === 'player' ? handAction(c) : '';
                    return `<button type="button" class="ptcg-hand-card${act ? ' playable' : ''}" data-tcg-hand="${idx}" style="background:${t.bg}">
                      <div class="row" style="justify-content:space-between;align-items:center;gap:4px;flex-wrap:nowrap">
                        <span style="font-size:9px;opacity:.88;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.stage)}</span>
                        ${act ? `<span style="font-size:9px;font-weight:800;padding:1px 6px;border-radius:999px;background:#fde047;color:#1e1428">${act}</span>` : ''}
                      </div>
                      ${cardImg(c, t.sym)}
                      <b style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.name)}</b>
                      <span style="font-size:10px;opacity:.9;margin-top:auto">${c.type === 'Trainer' ? esc(c.tx) : `${c.hp} HP · ${c.m1.d} dmg`}</span>
                    </button>`;
                  }).join('') : '<span class="mut" style="font-size:12px">Hand empty</span>'}
                </div>
              </div>
            </div>
          `}
        </section>`;
    }

    root.innerHTML = `<div class="gm-page" style="max-width:1020px;margin:0 auto;display:grid;gap:14px">
      <header class="dashboard-head gm-head">
        <div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap">
          <button type="button" class="backbtn" data-a="games" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <div>
            <h2 style="margin:0">Pocket TCG</h2>
            <p class="mut" style="margin:0;font-size:12.5px">Open themed booster packs · Collect ex cards · Evolve, play Trainers &amp; battle</p>
          </div>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button type="button" class="chip" id="tcg-mute" title="${SFX_MUTED ? 'Unmute sound' : 'Mute sound'}">${SFX_MUTED ? '🔇 Muted' : '🔊 Sound'}</button>
          <span class="chip" style="pointer-events:none">🃏 ${ownedCount}/${CARDS.length}</span>
          <span class="chip" style="pointer-events:none">🏆 ${SAVE.wins} Wins</span>
        </div>
      </header>

      <div class="project-strip" role="tablist" aria-label="Pocket TCG sections" style="width:fit-content">
        <button type="button" class="chip${STATE.tab === 'packs' ? ' on' : ''}" role="tab" aria-selected="${STATE.tab === 'packs'}" data-tcg-tab="packs">Open Packs</button>
        <button type="button" class="chip${STATE.tab === 'binder' ? ' on' : ''}" role="tab" aria-selected="${STATE.tab === 'binder'}" data-tcg-tab="binder">Binder <span class="project-count">${ownedCount}</span></button>
        <button type="button" class="chip${STATE.tab === 'battle' ? ' on' : ''}" role="tab" aria-selected="${STATE.tab === 'battle'}" data-tcg-tab="battle">Battle</button>
      </div>

      ${bodyHTML}
    </div>`;

    // Try standard-res official scan first if _hires fails, then fallback to authentic card frame
    root.querySelectorAll('.ptcg-real-wrap img').forEach(img => {
      img.addEventListener('error', () => {
        if (img.dataset.std && !img.dataset.triedStd) {
          img.dataset.triedStd = '1';
          img.src = img.dataset.std;
          return;
        }
        const wrap = img.closest('.ptcg-real-wrap');
        const cid = wrap?.dataset.tcgInspect;
        const c = CARD_BY_ID[cid];
        if (wrap && c) {
          const clone = { ...c, ptcg: '' };
          wrap.outerHTML = cardHTML(clone, { count: STATE.tab === 'binder' ? SAVE.owned[c.id] : 0 });
        }
      });
    });

    root.querySelector('#tcg-mute')?.addEventListener('click', () => {
      SFX_MUTED = !SFX_MUTED;
      try { localStorage.setItem('amlq-tcg-mute', SFX_MUTED ? '1' : '0'); } catch {}
      tcgPage();
    });

    root.querySelectorAll('[data-tcg-tab]').forEach(b => b.addEventListener('click', () => {
      STATE.tab = b.dataset.tcgTab;
      if (STATE.tab === 'battle' && !STATE.battle) { startBattle(); return; }
      tcgPage();
    }));

    root.querySelectorAll('[data-tcg-era]').forEach(b => b.addEventListener('click', () => { STATE.era = b.dataset.tcgEra; tcgPage(); }));

    root.querySelectorAll('[data-tcg-pack]').forEach(b => b.addEventListener('click', () => {
      STATE.stagePack = b.dataset.tcgPack;
      STATE.opened = null;
      tcgPage();
    }));

    const triggerRip = () => {
      if (STATE.ripping || !STATE.stagePack) return;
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
      setTimeout(() => rollPack(pid), 460);
    };

    root.querySelector('#tcg-rip-btn')?.addEventListener('click', triggerRip);
    root.querySelector('#tcg-stage-back')?.addEventListener('click', () => { STATE.stagePack = null; tcgPage(); });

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
    root.querySelector('#tcg-pick-pack')?.addEventListener('click', () => { STATE.opened = null; STATE.stagePack = null; tcgPage(); });
    root.querySelector('#tcg-go-battle')?.addEventListener('click', () => { STATE.tab = 'battle'; startBattle(); });

    root.querySelectorAll('[data-tcg-flt]').forEach(b => b.addEventListener('click', () => { STATE.filterType = b.dataset.tcgFlt; tcgPage(); }));
    root.querySelectorAll('[data-tcg-deck]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.tcgDeck;
      const idx = SAVE.deck.indexOf(id);
      if (idx >= 0) { if (SAVE.deck.length > 6) SAVE.deck.splice(idx, 1); }
      else { if (SAVE.deck.length >= 12) SAVE.deck.shift(); SAVE.deck.push(id); }
      persist();
      tcgPage();
    }));

    root.querySelectorAll('#tcg-new-battle').forEach(b => b.addEventListener('click', startBattle));
    if (STATE.battle && !STATE.battle.winner) {
      const B = STATE.battle;
      root.querySelector('#tcg-attach')?.addEventListener('click', () => {
        if (B.energyLeft <= 0 || B.turn !== 'player' || !B.p.active) return;
        B.p.active.energy++;
        B.energyLeft--;
        B.log = `Attached ⚡ Energy to ${B.p.active.card.name}.`;
        sfx('energy');
        tcgPage();
      });
      root.querySelector('#tcg-psy')?.addEventListener('click', () => {
        if (B.psyUsed || B.turn !== 'player' || !B.p.active) return;
        B.p.active.energy++;
        B.psyUsed = true;
        B.log = `Gardevoir Psy Shadow attached +1 ⚡ to ${B.p.active.card.name}!`;
        sfx('energy');
        tcgPage();
      });
      root.querySelector('#tcg-atk-1')?.addEventListener('click', () => {
        if (B.turn !== 'player' || !B.p.active || B.p.active.energy < B.p.active.card.m1.c) return;
        executeAttack(true, 1);
        if (!B.winner) endPlayerTurn(); else tcgPage();
      });
      root.querySelector('#tcg-atk-2')?.addEventListener('click', () => {
        if (B.turn !== 'player' || !B.p.active || !B.p.active.card.m2 || B.p.active.energy < B.p.active.card.m2.c) return;
        executeAttack(true, 2);
        if (!B.winner) endPlayerTurn(); else tcgPage();
      });
      root.querySelector('#tcg-end-turn')?.addEventListener('click', endPlayerTurn);
      root.querySelectorAll('[data-tcg-hand]').forEach(b => b.addEventListener('click', () => playHandCard(Number(b.dataset.tcgHand))));
      root.querySelectorAll('[data-tcg-bench]').forEach(b => b.addEventListener('click', () => {
        if (B.turn !== 'player') return;
        const i = Number(b.dataset.tcgBench);
        const u = B.p.bench[i];
        if (!u) return;
        if (B.energyLeft > 0) {
          u.energy++;
          B.energyLeft--;
          B.log = `Attached ⚡ Energy to benched ${u.card.name}. (Tap again to Retreat Active)`;
          sfx('energy');
          tcgPage();
          return;
        }
        if (B.p.active && B.p.active.energy >= B.p.active.card.ret) {
          B.p.active.energy -= B.p.active.card.ret;
          const old = B.p.active;
          B.p.active = B.p.bench.splice(i, 1)[0];
          B.p.bench.push(old);
          B.log = `Retreated ${old.card.name} (cost ${old.card.ret}⚡) → ${B.p.active.card.name} is now Active!`;
          sfx('energy');
          tcgPage();
        } else if (B.p.active) {
          B.log = `Need ${B.p.active.card.ret}⚡ on ${B.p.active.card.name} to Retreat.`;
          tcgPage();
        }
      }));
    }
  };
})();
