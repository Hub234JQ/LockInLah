/* LockInLah — Pocket TCG: Authentic TCG Pack Opener, Evolution & Trainer Battle (Mobile & Desktop) */
(function () {
  const STORE_KEY = 'amlq-tcg-v2';
  const PACK_COST = 100; // coins to open one booster pack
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
  const MON_CARDS = CARDS.filter(c => c.type !== 'Trainer');
  const TRAINERS = CARDS.filter(c => c.type === 'Trainer');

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
        ? raw.deck.filter(id => CARD_BY_ID[id]).slice(0, 12)
        : DEFAULT_DECK.slice();
      const decks = Array.isArray(raw.decks) && raw.decks.length
        ? raw.decks.map(d => ({ id: d.id || ('d-' + Math.random().toString(36).slice(2, 6)), name: String(d.name || 'Deck').slice(0, 28), cards: Array.isArray(d.cards) ? d.cards.filter(id => CARD_BY_ID[id]).slice(0, 12) : [] }))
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
        wins: Number(raw.wins) || 0,
        packs: Number(raw.packs) || 0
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
      .ptcg-deck{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:8px}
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
      .ptcg-noart{display:grid;place-items:center;width:100%;height:100%;padding:4px;text-align:center;font-size:11px;font-weight:700;color:#e2e8f0;box-sizing:border-box}
      .ptcg-packs{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px}
      .ptcg-packs .ptcg-pack{min-height:0;height:228px;padding:14px 10px 12px;gap:4px;justify-content:flex-end;font-family:inherit}
      .ptcg-pack-logo{height:40px;max-width:88%;object-fit:contain;filter:drop-shadow(0 3px 6px rgba(0,0,0,.6));flex:none}
      .ptcg-pack-art{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center}
      .ptcg-pack-art img{height:100%;max-height:124px;max-width:90%;object-fit:contain;filter:drop-shadow(0 8px 14px rgba(0,0,0,.55))}
      .ptcg-pack>b{font-size:14.5px;line-height:1.2;text-align:center;text-shadow:0 1px 3px rgba(0,0,0,.5)}
      .ptcg-pack>small{font-size:12px;font-weight:600;text-shadow:0 1px 3px rgba(0,0,0,.6)}
      .ptcg-page .ptcg-more{justify-self:center}
      .ptcg-rates summary{cursor:pointer;font-size:13px;color:var(--mut)}.ptcg-rates p{margin:6px 0 0;font-size:13px}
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
        .ptcg-deck{grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}.ptcg-thumb i{opacity:1}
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
  function cardPics(c, big) {
    const live = big ? [c.imgHi, c.imgLo] : [c.imgLo, c.imgHi];
    const scans = c.ptcg ? [`https://images.pokemontcg.io/${c.ptcg}.png`, tcgdexPic(c.ptcg, big ? 'high' : 'low')] : [];
    return [...new Set([...live, ...scans].filter(Boolean))];
  }
  function picHTML(c, big = false, art = true) {
    const list = cardPics(c, big);
    if (art && c.dex) list.push(ART_URL(c.dex));
    if (!list.length) return `<span class="ptcg-noart">${esc(c.name)}</span>`;
    return `<img src="${esc(list[0])}" data-tcg-alts="${esc(list.slice(1).join(' '))}" alt="${esc(c.name)}" loading="lazy" draggable="false">`;
  }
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
    flt: { mon: '', rar: '', set: '', stage: '', range: '', dup: false }, sort: 'new', fltOpen: false,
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
      if (!Object.keys(SAVE.owned).length) SAVE.owned = Object.fromEntries(DEFAULT_DECK.map(id => [id, 2]));
    }
    // Decks and binders can only hold cards that are still owned.
    SAVE.decks.forEach(d => { const used = {}; d.cards = d.cards.filter(id => { used[id] = (used[id] || 0) + 1; return used[id] <= (SAVE.owned[id] || 0); }); });
    SAVE.binders.forEach(b => { b.cards = b.cards.filter(id => SAVE.owned[id]); });
    STATE.undo = { save, msg: `Deleted ${n} card${n === 1 ? '' : 's'}.` };
    STATE.picked.clear(); STATE.ask = '';
    persist();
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
  // The saved list shows at once; a fresh one is fetched in the background every hour, so new packs appear by themselves.
  const LIVE_REFRESH_MS = 3600000, NEW_PACK_MS = 14 * 86400000;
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
    if (STATE.liveSets && (Date.now() - liveAt < LIVE_REFRESH_MS || Date.now() - liveTried < 300000)) return;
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
      if (changed && typeof VIEW !== 'undefined' && VIEW === 'tcg' && STATE.tab === 'packs' && !STATE.ripping && !STATE.stagePack && !STATE.opened && document.activeElement?.id !== 'tcg-live-q') window.tcgPage();
    }
  }
  setInterval(() => { if (typeof VIEW !== 'undefined' && VIEW === 'tcg' && !document.hidden) void loadLiveSets(); }, 600000);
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
      const rollHitSlot = (hPool, ePool, cFallback) => {
        const roll = Math.random();
        if (roll < 0.0185 && goldPool.length) return pickUnique(goldPool);
        if (roll < 0.0185 + 0.031 && secretPool.length) return pickUnique(secretPool);
        if (roll < 0.0185 + 0.031 + 0.135 && ePool.length) return pickUnique(ePool);
        return pickUnique(hPool.length ? hPool : cFallback);
      };

      const is30thMain = String(setId).toLowerCase() === '30th';
      const pikaSet = is30thMain
        ? new Set(regularPool.filter(c => /^pikachu$/i.test(c.name || '') || (numOf(c) >= 23 && numOf(c) <= 52)).map(c => c.id))
        : new Set();
      const pikaPool = is30thMain ? regularPool.filter(c => pikaSet.has(c.id)) : [];
      const isGodPack = Math.random() < 0.0005 && secretPool.length >= 3;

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
          pickedBrief.push(Math.random() < 0.08 && secretPool.length ? pickUnique(secretPool) : pickUnique(nonPikaCommon));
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
        pickedBrief.push(Math.random() < 0.04 && secretPool.length ? pickUnique(secretPool) : pickUnique(commonPool));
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
        if (card.imgHi) { const im = new Image(); im.src = card.imgHi; }
        SAVE.liveCards[card.id] = card;
        CARD_BY_ID[card.id] = card;
        return card;
      });

      const pull = rawPull.map(card => {
        const isNew = !SAVE.owned[card.id];
        SAVE.owned[card.id] = (SAVE.owned[card.id] || 0) + 1;
        return { card, isNew };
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
          const parseDmg = v => parseInt(String(v || '0').replace(/\D+/g, ''), 10) || 40;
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
      })).then(() => { persist(); if (typeof VIEW !== 'undefined' && VIEW === 'tcg' && STATE.opened?.some(x => !x.card.imgHi)) window.tcgPage(); }).catch(() => {});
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
      const r = Math.random();
      if (r < 0.0185) return pick(crownPool.length ? crownPool : (sirPool.length ? sirPool : fallbackSir));
      if (r < 0.0495) return pick(sirPool.length ? sirPool : fallbackSir);
      if (r < 0.1845) return pick(exPool.length ? exPool : fallbackEx);
      if (r < 0.4045) return pick(holoPool);
      return pick(sharedRares);
    };

    let rawPull = [];
    // 0.05% God Pack (1 in 2,000 packs!)
    if (Math.random() < 0.0005) {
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
    window.tcgPage();
  }

  function mkUnit(card) {
    if (!card) return null;   // guard: never crash the battle on a missing card
    return { card, hp: card.hp, energy: 0, status: '', playedTurn: 0 };
  }

  // A guaranteed Basic Pokémon to fall back on, so a battle can always start.
  function anyBasic() {
    return MON_CARDS.find(c => c.stage === 'Basic') || CARDS.find(c => c.type !== 'Trainer' && c.stage === 'Basic') || CARDS[0];
  }

  function buildPlayableDeck(ids) {
    let list = ids.map(id => CARD_BY_ID[id]).filter(Boolean);
    // Ensure at least 3 Basics so the opening hand always works, even for a small deck.
    const starters = ['c01', 'c06', 'c11', 'c16'];
    while (list.filter(c => c.type !== 'Trainer' && c.stage === 'Basic').length < 3) {
      const add = starters.shift();
      if (!add) break;
      if (CARD_BY_ID[add]) list.push(CARD_BY_ID[add]);
    }
    if (!list.length) list = [anyBasic()];
    return shuffle(list);
  }

  function drawOpening(deck) {
    const bIdx = deck.findIndex(c => c.type !== 'Trainer' && c.stage === 'Basic');
    const firstBasic = bIdx >= 0 ? deck.splice(bIdx, 1)[0] : anyBasic();
    const hand = deck.splice(0, 4);
    return { active: mkUnit(firstBasic), bench: [], hand, deck };
  }

  function startBattle() {
    const ownCards = (getActiveDeck()?.cards || SAVE.deck || []);
    const usingOwnDeck = ownCards.length >= 1;
    const pDeck = buildPlayableDeck(usingOwnDeck ? ownCards : DEFAULT_DECK);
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
      log: usingOwnDeck
        ? 'Battle start! Tap a card in your hand to play it, or drag it onto your side.'
        : 'Using a starter deck — build your own 12-card deck in the Binder tab first! Drag a hand card onto the field to play it.',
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
      window.addCoins?.(65);
      persist();
      sfx('win');
      return ` ${koName} KO'd (+${pts} pt)! You win +65 Coins!`;
    }
    if (B.aiPrizes >= 3 || !B.p.active) {
      B.winner = 'ai';
      window.addCoins?.(20);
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
    B.hitTarget = isPlayer ? 'ai' : 'player';   // which side was hit
    B.attacker = isPlayer ? 'player' : 'ai';    // which side lunged
    B.lastDmg = dmg;                            // for the floating number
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
    if (STATE.online) {
      if (!tcgIsMyTurn(B)) return;
      B.log = 'Turn ended.';
      void tcgOnlinePush(true);
      window.tcgPage();
      return;
    }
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
    setTimeout(() => { if (STATE.battle === B) { B.hitTarget = null; B.attacker = null; B.lastDmg = 0; } }, 1050);
  }

  function playHandCard(idx) {
    const B = STATE.battle;
    if (!B || B.winner || !tcgIsMyTurn(B)) return;
    const mySide = tcgMyBattleSide(B), oppSide = tcgOppBattleSide(B);
    if (!mySide) return;
    const c = (mySide.hand || [])[idx];
    if (!c) return;
    if (c.type === 'Trainer') {
      if (c.stage === 'Supporter') {
        if (B.supporterUsed) { B.log = 'Only 1 Supporter Trainer allowed per turn.'; tcgPage(); return; }
        if (oppSide?.active?.card.name === 'Gengar ex') { B.log = 'Gengar ex Shadowy Spellbind blocks Supporters!'; tcgPage(); return; }
        B.supporterUsed = true;
      }
      (mySide?.hand || []).splice(idx, 1);
      if (c.trFx === 'draw2') {
        for (let i = 0; i < 2; i++) if (mySide.deck.length) (mySide?.hand || []).push(mySide.deck.shift());
        B.log = "Professor's Research: Drew 2 cards!";
      } else if (c.trFx === 'heal30' && mySide.active) {
        mySide.active.hp = Math.min(mySide.active.card.hp, mySide.active.hp + 30);
        B.log = `Potion healed ${mySide.active.card.name} for +30 HP!`;
      } else if (c.trFx === 'pokeball') {
        const bi = mySide.deck.findIndex(x => x.type !== 'Trainer' && x.stage === 'Basic');
        if (bi >= 0) { const found = mySide.deck.splice(bi, 1)[0]; (mySide?.hand || []).push(found); B.log = `Poké Ball found ${found.name}!`; }
        else B.log = 'Poké Ball: No Basic cards left in deck.';
      } else if (c.trFx === 'dmg20') {
        B.dmgBonus += 20;
        B.log = 'Giovanni: +20 damage to your attack this turn!';
      } else if (c.trFx === 'sabrina') {
        if ((oppSide?.bench || []).length) {
          const old = oppSide?.active;
          oppSide.active = (oppSide?.bench || []).shift();
          (oppSide?.bench || []).push(old);
          B.log = `Sabrina forced opponent to switch to ${oppSide?.active.card.name}!`;
        } else B.log = 'Sabrina: Opponent has no Bench to switch.';
      }
      sfx('energy');
      if (STATE.online) void tcgOnlinePush(false);
      tcgPage();
      return;
    }

    // Basic -> Bench
    if (c.stage === 'Basic') {
      if ((mySide?.bench || []).length >= 3) { B.log = 'Bench is full (max 3).'; tcgPage(); return; }
      const u = mkUnit((mySide?.hand || []).splice(idx, 1)[0]);
      u.playedTurn = B.turnNum;
      (mySide?.bench || []).push(u);
      B.log = `Played ${c.name} onto your Bench!`;
      sfx('energy');
      if (STATE.online) void tcgOnlinePush(false);
      tcgPage();
      return;
    }

    // Evolution -> Active or matching Bench
    const targets = [mySide.active, ...(mySide?.bench || [])].filter(u => u && u.card.name === c.from);
    if (!targets.length) {
      B.log = `Need ${c.from} in play to evolve into ${c.name}.`;
      tcgPage();
      return;
    }
    const tgt = targets[0];
    const dmgTaken = tgt.card.hp - tgt.hp;
    tgt.card = (mySide?.hand || []).splice(idx, 1)[0];
    tgt.hp = Math.max(10, tgt.card.hp - dmgTaken);
    tgt.status = '';
    B.log = `Evolved ${c.from} into ${tgt.card.name}!`;
    sfx('evolve');
    if (STATE.online) void tcgOnlinePush(false);
    tcgPage();
  }

  // Drag a hand card onto your play field to play it (touch + mouse). A tap still works.
  function wireHandDrag(card, root) {
    card.addEventListener('pointerdown', e => {
      if (e.button != null && e.button !== 0) return;
      const B = STATE.battle;
      if (!B || B.winner || !tcgIsMyTurn(B)) return;
      const idx = Number(card.dataset.tcgHand);
      const startX = e.clientX, startY = e.clientY;
      let ghost = null, dragging = false;
      const zones = [...root.querySelectorAll('.ptcg-drop')];
      const move = ev => {
        const dx = ev.clientX - startX, dy = ev.clientY - startY;
        if (!dragging && Math.hypot(dx, dy) < 8) return;
        if (!dragging) {
          dragging = true;
          card.setPointerCapture?.(ev.pointerId);
          ghost = card.cloneNode(true);
          Object.assign(ghost.style, { position: 'fixed', left: '0', top: '0', width: card.offsetWidth + 'px', pointerEvents: 'none', zIndex: 9999, opacity: '.92', transform: 'rotate(-3deg) scale(1.05)', transition: 'none' });
          ghost.classList.add('ptcg-drag-ghost');
          document.body.appendChild(ghost);
          card.style.opacity = '.3';
          zones.forEach(z => z.classList.add('ptcg-drop-armed'));
        }
        ghost.style.transform = `translate(${ev.clientX - card.offsetWidth / 2}px, ${ev.clientY - 60}px) rotate(-3deg) scale(1.05)`;
        const over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.ptcg-drop');
        zones.forEach(z => z.classList.toggle('ptcg-drop-over', z === over));
      };
      const up = ev => {
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerup', up);
        document.removeEventListener('pointercancel', up);
        zones.forEach(z => z.classList.remove('ptcg-drop-armed', 'ptcg-drop-over'));
        if (ghost) ghost.remove();
        card.style.opacity = '';
        if (!dragging || ev.type === 'pointercancel') return;   // a tap (the click handler takes it) or a scroll
        const over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.ptcg-drop');
        if (over) playHandCard(idx);           // dropped on the field: play it (type decides Active/Bench)
      };
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', up);
      document.addEventListener('pointercancel', up);
    });
  }

  /* ---------- Real-time Online Vs Friend Battle (Firestore tcgGames/{id}) ---------- */
  function tcgRoomId() {
    const a = 'abcdefghijkmnpqrstuvwxyz23456789';
    return Array.from(crypto.getRandomValues(new Uint8Array(10)), n => a[n % 32]).join('');
  }
  function tcgOnlineStop() {
    try { STATE.online?.unsub?.(); } catch {}
    STATE.online = null;
  }
  function tcgStripCard(c) {
    if (!c) return null;
    return {
      id: c.id, dex: c.dex || 25, name: c.name, type: c.type, stage: c.stage, from: c.from || '',
      hp: c.hp || 90, ret: c.ret || 1, rar: c.rar || 'Common', ptcg: c.ptcg || '',
      imgHi: c.imgHi || '', imgLo: c.imgLo || '', tx: c.tx || '', trFx: c.trFx || '',
      ability: c.ability || null, m1: c.m1 || { n: 'Tackle', c: 1, d: 40 }, m2: c.m2 || null
    };
  }
  function tcgSerializeSide(side) {
    if (!side) return null;
    const su = u => u ? { card: tcgStripCard(u.card), hp: u.hp, energy: u.energy || 0, status: u.status || '', playedTurn: u.playedTurn || 0 } : null;
    return {
      active: su(side.active),
      bench: (side.bench || []).map(su).filter(Boolean),
      hand: (side.hand || []).map(tcgStripCard).filter(Boolean),
      deck: (side.deck || []).map(tcgStripCard).filter(Boolean)
    };
  }
  function tcgMyBattleSide(B) {
    if (!STATE.online) return B.p;
    return STATE.online.role === 'p1' ? B.p : B.ai;
  }
  function tcgOppBattleSide(B) {
    if (!STATE.online) return B.ai;
    return STATE.online.role === 'p1' ? B.ai : B.p;
  }
  function tcgIsMyTurn(B) {
    if (!B || B.winner) return false;
    if (!STATE.online) return B.turn === 'player';
    return STATE.online.status === 'playing' && B.turn === STATE.online.role;
  }
  function tcgSerializeBattle(B) {
    return JSON.stringify({
      turnNum: B.turnNum,
      p: tcgSerializeSide(B.p),
      ai: tcgSerializeSide(B.ai),
      pPrizes: B.pPrizes || 0,
      aiPrizes: B.aiPrizes || 0,
      energyLeft: B.energyLeft ?? 1,
      supporterUsed: !!B.supporterUsed,
      psyUsed: !!B.psyUsed,
      dmgBonus: B.dmgBonus || 0,
      lastDmg: B.lastDmg || 0,
      hitTarget: B.hitTarget || null,
      attacker: B.attacker || null
    });
  }
  async function tcgOnlinePush(endTurn = false) {
    const on = STATE.online, B = STATE.battle;
    if (!on || !B || !window.SY || !window.SY.db || !window.SY.fs) return;
    if (endTurn) {
      const oppRole = on.role === 'p1' ? 'p2' : 'p1';
      B.turn = oppRole;
      B.turnNum++;
      B.energyLeft = 1;
      B.supporterUsed = false;
      B.psyUsed = false;
      B.dmgBonus = 0;
      const nextSide = oppRole === 'p1' ? B.p : B.ai;
      if (nextSide && nextSide.deck?.length) nextSide.hand.push(nextSide.deck.shift());
    }
    const winCode = B.winner ? ((on ? B.winner === on.role : B.winner === 'player') ? 'p1' : B.winner === 'ai' ? 'p2' : B.winner) : '';
    const nextMoves = (on.moves || 0) + 1;
    on.moves = nextMoves;
    try {
      await window.SY.fs.updateDoc(window.SY.fs.doc(window.SY.db, 'tcgGames', on.id), {
        turn: B.turn,
        status: winCode ? 'done' : 'playing',
        winner: winCode,
        log: String(B.log || '').slice(0, 290),
        state: tcgSerializeBattle(B),
        moves: nextMoves
      });
    } catch (e) {
      on.err = e?.code === 'permission-denied'
        ? 'Publish firestore/firestore.rules in Firebase Console to enable Online TCG Battles.'
        : (e?.message || 'Sync error');
      window.tcgPage();
    }
  }
  function tcgOnlineSubscribe(id, role) {
    if (!window.SY || !window.SY.db || !window.SY.fs) return;
    const ref = window.SY.fs.doc(window.SY.db, 'tcgGames', id);
    const unsub = window.SY.fs.onSnapshot(ref, snap => {
      if (!snap.exists()) {
        if (STATE.online && STATE.online.id === id) {
          STATE.online.err = 'Match room closed.';
          window.tcgPage();
        }
        return;
      }
      const d = snap.data();
      if (!STATE.online || STATE.online.id !== id) return;
      STATE.online.status = d.status || 'waiting';
      STATE.online.moves = Number(d.moves) || 0;
      STATE.online.oppName = role === 'p1' ? (d.p2Name || 'Friend') : (d.p1Name || 'Host');
      try {
        const parsed = JSON.parse(d.state || '{}');
        if (parsed && parsed.p) {
          STATE.battle = {
            ...parsed,
            turn: d.turn || 'p1',
            winner: d.winner || null,
            log: d.log || ''
          };
        }
      } catch {}
      if (typeof VIEW !== 'undefined' && VIEW === 'tcg') window.tcgPage();
    }, err => {
      if (STATE.online && STATE.online.id === id) {
        STATE.online.err = err?.code || 'Disconnected';
        window.tcgPage();
      }
    });
    if (STATE.online) STATE.online.unsub = unsub;
  }

  window.tcgOnlineCreate = async function tcgOnlineCreate(inviteUid = '', inviteName = '', hostNick = '') {
    if (typeof signedUser === 'function' && !signedUser()) {
      alert('Sign in with Google to battle a friend online.');
      return;
    }
    if (!window.SY || !window.SY.db || !window.SY.fs || !window.SY.user) {
      alert('Cloud sync is not ready yet. Please try again in a moment.');
      return;
    }
    tcgOnlineStop();
    const ad = getActiveDeck();
    const myDeck = buildPlayableDeck(ad.cards.length >= 6 ? ad.cards : DEFAULT_DECK);
    const p1Side = drawOpening(myDeck);
    const id = tcgRoomId();
    const myName = (hostNick || (typeof myNick === 'function' ? myNick() : '') || window.SY.user.displayName || 'Player 1').slice(0, 24);
    const initB = {
      turnNum: 1, turn: 'p1', p: p1Side, ai: null, pPrizes: 0, aiPrizes: 0,
      energyLeft: 1, supporterUsed: false, psyUsed: false, dmgBonus: 0,
      log: inviteName ? `Waiting for ${inviteName} to join…` : 'Waiting for friend to join…',
      hitTarget: null, winner: null
    };
    STATE.tab = 'battle';
    STATE.battle = initB;
    STATE.online = { id, role: 'p1', oppName: inviteName || 'Friend', status: 'waiting', unsub: null, err: '', moves: 0 };
    try {
      await window.SY.fs.setDoc(window.SY.fs.doc(window.SY.db, 'tcgGames', id), {
        p1: window.SY.user.uid,
        p2: '',
        p1Name: String(myName).slice(0, 24),
        p2Name: '',
        invite: String(inviteUid || ''),
        turn: 'p1',
        status: 'waiting',
        winner: '',
        log: initB.log,
        state: tcgSerializeBattle(initB),
        moves: 0,
        expiresAt: window.SY.fs.Timestamp.fromMillis(Date.now() + 24 * 3600000)
      });
      tcgOnlineSubscribe(id, 'p1');
    } catch (e) {
      STATE.online.err = e?.code === 'permission-denied'
        ? 'Publish firestore/firestore.rules in Firebase Console to enable Online TCG Battles.'
        : (e?.message || 'Could not create battle room.');
    }
    window.tcgPage();
  };

  window.tcgOnlineJoin = async function tcgOnlineJoin(roomId) {
    const id = String(roomId || '').trim().toLowerCase();
    if (!/^[a-z0-9]{10}$/.test(id)) {
      alert('Enter a valid 10-character TCG room code.');
      return;
    }
    if (typeof signedUser === 'function' && !signedUser()) {
      alert('Sign in with Google to join an online TCG battle.');
      return;
    }
    if (!window.SY || !window.SY.db || !window.SY.fs || !window.SY.user) return;
    tcgOnlineStop();
    STATE.tab = 'battle';
    try {
      const ref = window.SY.fs.doc(window.SY.db, 'tcgGames', id);
      const snap = await window.SY.fs.getDoc(ref);
      if (!snap.exists()) { alert('TCG battle room not found or expired.'); return; }
      const d = snap.data();
      const me = window.SY.user.uid;
      if (d.p1 === me) {
        STATE.online = { id, role: 'p1', oppName: d.p2Name || 'Friend', status: d.status, unsub: null, err: '', moves: Number(d.moves) || 0 };
        tcgOnlineSubscribe(id, 'p1');
        window.tcgPage();
        return;
      }
      if (d.p2 && d.p2 !== me) { alert('This battle room is already full.'); return; }
      const parsed = JSON.parse(d.state || '{}');
      const myName = typeof myNick === 'function' ? myNick() : (window.SY.user.displayName || 'Player 2').slice(0, 24);
      if (!d.p2) {
        const ad = getActiveDeck();
        const myDeck = buildPlayableDeck(ad.cards.length >= 6 ? ad.cards : DEFAULT_DECK);
        const p2Side = drawOpening(myDeck);
        parsed.ai = tcgSerializeSide(p2Side);
        const newLog = `${myName} joined! ${d.p1Name || 'Host'} goes first.`;
        await window.SY.fs.updateDoc(ref, {
          p2: me,
          p2Name: String(myName).slice(0, 24),
          status: 'playing',
          state: JSON.stringify(parsed),
          log: newLog
        });
      }
      if (parsed && parsed.p) STATE.battle = { ...parsed, turn: d.turn || 'p1', winner: d.winner || null, log: d.log || 'Joining match…' };
      STATE.online = { id, role: 'p2', oppName: d.p1Name || 'Host', status: 'playing', unsub: null, err: '', moves: Number(d.moves) || 0 };
      tcgOnlineSubscribe(id, 'p2');
      window.tcgPage();
    } catch (e) {
      alert(e?.code === 'permission-denied' ? 'Publish firestore/firestore.rules in Firebase Console first.' : ('Could not join room: ' + (e?.message || e)));
    }
  };

  window.tcgPage = function tcgPage() {
    ensureStyle();
    if (typeof setAppView === 'function') setAppView('tcg'); else if (typeof VIEW !== 'undefined') VIEW = 'tcg';
    void loadLiveSets();
    const root = document.getElementById('app');
    if (!root) return;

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
              <button type="button" class="btn" id="tcg-rip-btn"${STATE.liveRippingBusy || wallet() < PACK_COST ? ' disabled' : ''}>${STATE.liveRippingBusy ? 'Loading 10 Official Cards…' : wallet() < PACK_COST ? `🪙 Need ${PACK_COST} coins` : `✦ Rip Pack · 🪙 ${PACK_COST}`}</button>
              <button type="button" class="btn alt" id="tcg-stage-back">Change Set</button>
            </div>
            <p class="mut" style="font-size:12px;margin:0;text-align:center">${wallet() < PACK_COST ? `You have 🪙 ${wallet().toLocaleString()}. Win battles to earn more coins.` : `Opening a pack costs 🪙 ${PACK_COST}. You have 🪙 ${wallet().toLocaleString()}.`}</p>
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
                <p class="mut" style="margin:2px 0 0;font-size:12.5px">All ${STATE.opened.length} cards added to your collection · Scroll horizontally to view →</p>
              </div>
              <div class="row" style="gap:8px;flex-wrap:wrap">
                <button type="button" class="btn" id="tcg-rip-again">Open Another</button>
                <button type="button" class="btn alt" id="tcg-pick-pack">Change Set</button>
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
                    <b>${esc(p.name)}</b><small>${p.cards || 10} cards · ${PACK_COST} coins</small>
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
                      <b>${esc(st.name)}</b><small>${livePackSize(st.id, st.cardCount?.total)} cards · ${PACK_COST} coins</small>
                    </button>`).join('')}
                </div>
                ${matchLive.length > visLive.length ? `<button type="button" class="chip ptcg-more" id="tcg-live-more">Show more (${matchLive.length - visLive.length})</button>` : ''}`;
            })()}
            <details class="ptcg-rates"><summary>Pull rates</summary><p class="mut">ex 13.5% (1 in 7) · SIR 3.1% (1 in 32) · Gold 1.85% (1 in 54) · God Pack 0.05%. You have opened ${SAVE.packs} packs.</p></details>
          </section>`;
      }
    } else if (STATE.tab === 'binder') {
      const seenIds = new Set();
      const allOwnedPool = [...Object.values(SAVE.liveCards || {}), ...CARDS].filter(c => {
        if (!c || !SAVE.owned[c.id] || seenIds.has(c.id)) return false;
        seenIds.add(c.id);
        return true;
      });
      const q = STATE.ownedQ.trim().toLowerCase();
      const F = STATE.flt, numOf = c => parseInt(String(c.num || '').replace(/^\D+/, ''), 10) || 0;
      const RARITY = ['Common', 'Rare', 'Holo', 'EX', 'SIR', 'Crown'], RAR_NAME = { Common: 'Common', Rare: 'Uncommon', Holo: 'Rare', EX: 'ex', SIR: 'Illustration', Crown: 'Gold' };
      const isMon = c => c.type !== 'Trainer';
      const setName = code => (STATE.liveSets || []).find(x => x.id.toUpperCase() === code)?.name || code;
      const [lo, hi] = F.range ? F.range.split('-').map(Number) : [0, 0];
      const filteredOwned = allOwnedPool.filter(c =>
        (STATE.filterType === 'All' || c.type === STATE.filterType) &&
        (!F.mon || c.name === F.mon) && (!F.rar || c.rar === F.rar) && (!F.set || (c.setCode || 'Starter') === F.set) &&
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
        qty: ['Most copies', (a, b) => SAVE.owned[b.id] - SAVE.owned[a.id] || byName(a, b)]
      };
      filteredOwned.sort(SORTS[STATE.sort][1]);
      const tally = f => { const m = new Map(); allOwnedPool.forEach(c => { const k = f(c); if (k) m.set(k, (m.get(k) || 0) + 1); }); return m; };
      const pick = (key, label, any, m, now, name = k => k, order = (a, b) => String(a).localeCompare(String(b))) => `<label>${label}<select data-tcg-sel="${key}"><option value="">${any}</option>${[...m.keys()].sort(order).map(k => `<option value="${esc(k)}"${now === String(k) ? ' selected' : ''}>${esc(name(k))} (${m.get(k)})</option>`).join('')}</select></label>`;
      const ranges = tally(c => { const n = numOf(c); if (!n) return ''; const a = Math.floor((n - 1) / 50) * 50 + 1; return `${a}-${a + 49}`; });
      const fltOn = [STATE.filterType !== 'All', F.mon, F.rar, F.set, F.stage, F.range, F.dup].filter(Boolean).length;
      const canManage = isAdmin();
      if (!canManage) STATE.manage = false;
      const spare = allOwnedPool.reduce((n, c) => n + Math.max(0, SAVE.owned[c.id] - 1), 0);
      const ASK = {
        picked: `Delete ${STATE.picked.size} selected card${STATE.picked.size === 1 ? '' : 's'}, with every copy?`,
        dup: `Delete ${spare} extra cop${spare === 1 ? 'y' : 'ies'} and keep one of each card?`,
        all: 'Delete every card you have? You get the 12 starter cards back.'
      };
      const manageHTML = STATE.manage ? `<div class="ptcg-manage">
          ${STATE.ask ? `<b>${ASK[STATE.ask]}</b><button type="button" class="btn ptcg-danger" id="tcg-del-yes">Delete</button><button type="button" class="chip" id="tcg-del-no">Cancel</button>`
          : `<b>${STATE.picked.size} selected</b><button type="button" class="chip" id="tcg-pick-all">Select all shown</button><button type="button" class="chip" data-tcg-ask="picked"${STATE.picked.size ? '' : ' disabled'}>Delete selected</button><button type="button" class="chip" data-tcg-ask="dup"${spare ? '' : ' disabled'}>Delete extra copies</button><button type="button" class="chip" data-tcg-ask="all">Delete all</button>`}
        </div>` : '';
      const undoHTML = STATE.undo ? `<div class="ptcg-manage" role="status"><span>${esc(STATE.undo.msg)}</span><button type="button" class="chip" id="tcg-undo">Undo</button></div>` : '';
      const curDeck = getActiveDeck();
      const curBinder = getActiveBinder();
      const deckCounts = {};
      curDeck.cards.forEach(id => { deckCounts[id] = (deckCounts[id] || 0) + 1; });
      const uniqueDeckIds = Object.keys(deckCounts);

      const deckStepper = c => {
        const inD = deckCounts[c.id] || 0;
        const maxC = Math.min(4, SAVE.owned[c.id] || 1);
        const canAdd = curDeck.cards.length < 12 && inD < maxC;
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
                  ${SAVE.decks.map(d => `<button type="button" class="chip${d.id === curDeck.id ? ' on' : ''}" data-tcg-deck-sel="${esc(d.id)}">${esc(d.name)} <span class="project-count">${d.cards.length}/12</span></button>`).join('')}
                  <button type="button" class="chip" id="tcg-deck-new">+ New</button>
                </div>
                <div class="ptcg-acts">
                  <button type="button" class="chip" id="tcg-deck-ren" title="Rename deck" aria-label="Rename deck">${icon('pen')}</button>
                  ${SAVE.decks.length > 1 ? `<button type="button" class="chip" id="tcg-deck-del" title="Delete deck" aria-label="Delete deck">${icon('bin')}</button>` : ''}
                  <button type="button" class="btn" id="tcg-go-battle">Battle</button>
                </div>
              </div>
              <div class="ptcg-deck">
                ${uniqueDeckIds.map(id => {
                  const c = CARD_BY_ID[id];
                  return c ? `<button type="button" class="ptcg-thumb" data-tcg-deck-sub="${esc(id)}" title="Remove ${esc(c.name)}" aria-label="Remove one ${esc(c.name)}">${picHTML(c)}${deckCounts[id] > 1 ? `<b>×${deckCounts[id]}</b>` : ''}<i aria-hidden="true">✕</i></button>` : '';
                }).join('')}
                ${'<span class="ptcg-thumb ptcg-gap"></span>'.repeat(Math.max(0, 12 - curDeck.cards.length))}
              </div>
              <p class="mut">${curDeck.cards.length >= 12 ? 'Deck full. Tap a card above to remove it.' : `Add ${12 - curDeck.cards.length} more from your cards below. Up to 4 copies of each.`}</p>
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
              ${canManage ? `<button type="button" class="chip${STATE.manage ? ' on' : ''}" id="tcg-manage" aria-pressed="${STATE.manage}">${STATE.manage ? 'Done' : 'Manage'}</button>` : ''}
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
          <p class="mut" style="margin:0;font-size:13px">${filteredOwned.length === allOwnedPool.length ? `${allOwnedPool.length} cards` : `${filteredOwned.length} of ${allOwnedPool.length} cards`}</p>

          <div class="ptcg-cards">
            ${filteredOwned.map(c => cardHTML(c, { count: SAVE.owned[c.id], footer: STATE.manage ? `<button type="button" class="chip ptcg-foot${STATE.picked.has(c.id) ? ' on' : ''}" data-tcg-pick="${esc(c.id)}" aria-pressed="${STATE.picked.has(c.id)}">${STATE.picked.has(c.id) ? 'Selected' : 'Select'}</button>` : STATE.deckSubTab === 'decks' ? deckStepper(c) : STATE.deckSubTab === 'binders' ? binderToggle(c) : '' })).join('') || '<p class="mut ptcg-empty">No cards match.</p>'}
          </div>
        </section>`;
    } else {
      if (!STATE.battle) {
        if (!STATE.online) { startBattle(); return; }
        STATE.battle = { turnNum: 1, turn: 'p1', p: null, ai: null, pPrizes: 0, aiPrizes: 0, energyLeft: 1, supporterUsed: false, psyUsed: false, dmgBonus: 0, log: 'Connecting to match…', hitTarget: null, winner: null };
      }
      const on = STATE.online;
      const B = STATE.battle;
      const mySide = on ? (on.role === 'p1' ? B.p : B.ai) : B.p;
      const oppSide = on ? (on.role === 'p1' ? B.ai : B.p) : B.ai;
      const myPrizes = on ? (on.role === 'p1' ? B.pPrizes : B.aiPrizes) : B.pPrizes;
      const oppPrizes = on ? (on.role === 'p1' ? B.aiPrizes : B.pPrizes) : B.aiPrizes;
      const myTurn = tcgIsMyTurn(B);
      const pl = mySide?.active, ai = oppSide?.active;
      const canM1 = myTurn && pl && pl.energy >= pl.card.m1.c;
      const canM2 = myTurn && pl && pl.card.m2 && pl.energy >= pl.card.m2.c;
      const hasGardevoir = mySide ? [mySide.active, ...(mySide.bench || [])].some(u => u && u.card.name === 'Gardevoir') : false;
      const orbs = (n, col) => `<span style="color:${col}">${[0, 1, 2].map(i => `<i class="ptcg-orb${i < n ? ' on' : ''}"></i>`).join('')}</span>`;
      const handAction = c => {
        if (!myTurn || !mySide) return '';
        if (c.type === 'Trainer') {
          if (c.stage === 'Supporter' && (B.supporterUsed || oppSide?.active?.card.name === 'Gengar ex')) return '';
          return 'Use';
        }
        if (c.stage === 'Basic') return (mySide.bench || []).length < 3 ? 'Play' : '';
        return [mySide.active, ...(mySide.bench || [])].some(u => u && u.card.name === c.from) ? 'Evolve!' : '';
      };
      const activeTile = (u, side) => {
        if (!u) return `<div class="ptcg-active-card ptcg-ko">KO'd</div>`;
        const dmg = Math.max(0, u.card.hp - u.hp);
        const wasHit = B.hitTarget === side;
        const isAttacker = B.attacker === side;
        const lungeCls = isAttacker ? (side === 'ai' ? ' ptcg-lunge-ai' : ' ptcg-lunge-pl') : '';
        const hitCls = wasHit ? ' ptcg-hit' : '';
        const faintCls = u.hp <= 0 ? ' ptcg-faint' : '';
        return `<div class="ptcg-active-card ${side === 'ai' ? 'ai' : 'pl'}${hitCls}${lungeCls}${faintCls}">
          ${picHTML(u.card, true)}
          <span class="ptcg-hp-pill">${u.hp}/${u.card.hp}</span>
          ${dmg > 0 ? `<span class="ptcg-dmg-badge">-${dmg}</span>` : ''}
          ${u.energy > 0 ? `<span class="ptcg-en-badge">⚡${u.energy}</span>` : ''}
          ${u.status ? `<span style="position:absolute;bottom:6px;right:6px;padding:1px 6px;border-radius:999px;background:#f97316;color:#fff;font-size:9.5px;font-weight:900">${esc(u.status)}</span>` : ''}
          ${wasHit && B.lastDmg > 0 ? `<span class="ptcg-dmg-float">-${B.lastDmg}</span>` : ''}
        </div>`;
      };
      const oppName = on ? esc(on.oppName || 'Friend') : 'AI';
      const benchTile = (u, i, mine) => {
        if (!u) return '<div class="ptcg-slot"></div>';
        const inner = `${picHTML(u.card)}<span class="ptcg-bcard-hud"><span>${u.hp}</span><span>⚡${u.energy}</span></span>`;
        return mine ? `<button type="button" class="ptcg-bcard" data-tcg-bench="${i}" title="${esc(u.card.name)}: tap to add energy, or to swap in">${inner}</button>`
          : `<div class="ptcg-bcard" title="${esc(u.card.name)}">${inner}</div>`;
      };
      const benchRow = (side, name, prizes, col, mine) => `
          <div class="ptcg-side ${mine ? 'pl ptcg-drop' : 'ai'}">
            <div class="ptcg-who"><b>${name}</b><span title="Prizes won">${orbs(prizes, col)}</span><small>Deck ${(side?.deck || []).length}</small></div>
            <div class="ptcg-bench-row" aria-label="${name} bench">${[0, 1, 2].map(i => benchTile((side?.bench || [])[i], i, mine)).join('')}</div>
          </div>`;
      const attack = (mv, n, can) => `<button type="button" class="btn" id="tcg-atk-${n}"${can ? '' : ' disabled'}><span>${esc(mv.n)} <b>${mv.d}</b></span><small>⚡${mv.c}</small></button>`;
      const turnText = B.winner ? 'Match over' : on?.status === 'waiting' ? 'Waiting for friend…' : myTurn ? 'Your turn' : `${oppName}'s turn`;
      bodyHTML = `
        <section class="ptcg-mat">
          <div class="ptcg-bar">
            <div class="ptcg-turn"><b class="${myTurn && !B.winner ? 'on' : ''}">${turnText}</b><span>Turn ${B.turnNum}</span></div>
            <div class="ptcg-acts">
              ${on ? `<button type="button" class="chip" id="tcg-copy-room">Copy invite</button>
                <button type="button" class="chip" id="tcg-leave-online">Leave</button>`
                : `<button type="button" class="chip" id="tcg-vs-friend">Play a friend</button>
                <button type="button" class="chip" id="tcg-join-room">Join</button>
                ${B.winner ? '' : '<button type="button" class="chip" id="tcg-new-battle">Restart</button>'}`}
            </div>
          </div>
          ${on?.err ? `<div class="ptcg-err">${esc(on.err)}</div>` : ''}
          <div class="ptcg-log ptcg-pop" role="status">${esc(B.log)}</div>
          ${benchRow(oppSide, oppName, oppPrizes, '#f87171', false)}
          <div class="ptcg-duel">
            <div class="ptcg-fighter ptcg-drop">
              ${activeTile(pl, 'player')}
              <b>${pl ? esc(pl.card.name) : ''}</b>
            </div>
            <span class="ptcg-vs" aria-hidden="true">VS</span>
            <div class="ptcg-fighter">
              ${activeTile(ai, 'ai')}
              <b>${ai ? esc(ai.card.name) : ''}</b>
            </div>
            <div class="ptcg-moves">
              ${B.winner ? '<button type="button" class="btn" id="tcg-new-battle">Play again</button>' : `
                <button type="button" class="btn alt" id="tcg-attach"${B.energyLeft <= 0 || !myTurn ? ' disabled' : ''}>⚡ ${B.energyLeft > 0 ? 'Add energy' : 'Energy used'}</button>
                ${hasGardevoir ? `<button type="button" class="btn alt" id="tcg-psy"${B.psyUsed || !myTurn ? ' disabled' : ''}>Psy Shadow +1⚡</button>` : ''}
                ${pl ? attack(pl.card.m1, 1, canM1) : ''}
                ${pl && pl.card.m2 ? attack(pl.card.m2, 2, canM2) : ''}
                <button type="button" class="btn alt" id="tcg-end-turn"${!myTurn ? ' disabled' : ''}>End turn</button>`}
            </div>
            ${ai ? `<div class="ptcg-foe"><small>${oppName}'s attacks</small>${[ai.card.m1, ai.card.m2].filter(Boolean).map(mv => `<span>${esc(mv.n)} <b>${mv.d}</b></span>`).join('')}</div>` : ''}
          </div>
          ${benchRow(mySide, 'You', myPrizes, '#4ade80', true)}
          ${!B.winner ? `<div class="ptcg-hand-fan" aria-label="Your hand">
              ${(mySide?.hand || []).map((c, idx) => {
                const act = myTurn ? handAction(c) : '';
                return `<button type="button" class="ptcg-hcard${act ? ' playable' : ''}" data-tcg-hand="${idx}" title="${esc(c.name)}">
                  ${picHTML(c)}
                  ${act ? `<span class="ptcg-hcard-tag">${act}</span>` : ''}
                </button>`;
              }).join('') || '<span class="mut">No cards in hand</span>'}
          </div>` : ''}
        </section>`;
    }

    const tab = (id, label, count = '') => `<button type="button" class="chip${STATE.tab === id ? ' on' : ''}" role="tab" aria-selected="${STATE.tab === id}" data-tcg-tab="${id}">${label}${count ? ` <span class="project-count">${count}</span>` : ''}</button>`;
    root.innerHTML = `<div class="gm-page ptcg-page">
      <header class="dashboard-head ptcg-top">
        <button type="button" class="backbtn" data-a="games" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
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
      if (STATE.tab === 'battle' && !STATE.battle) { startBattle(); return; }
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
      if (wallet() < PACK_COST) { STATE.liveErr = `Not enough coins — a pack costs ${PACK_COST}. Win battles to earn more.`; tcgPage(); return; }
      if (!window.spendCoins?.(PACK_COST)) return;   // charge for the pack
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
    const pullStrip = root.querySelector('#tcg-pull-strip');
    if (pullStrip) {
      pullStrip.addEventListener('wheel', e => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.preventDefault();
          pullStrip.scrollLeft += e.deltaY;
        }
      }, { passive: false });
    }
    root.querySelector('#tcg-pick-pack')?.addEventListener('click', () => { STATE.opened = null; STATE.stagePack = null; tcgPage(); });
    root.querySelector('#tcg-go-battle')?.addEventListener('click', () => { STATE.tab = 'battle'; startBattle(); });

    root.querySelectorAll('[data-tcg-sel]').forEach(b => b.addEventListener('change', () => {
      if (b.dataset.tcgSel === 'type') STATE.filterType = b.value || 'All'; else STATE.flt[b.dataset.tcgSel] = b.value;
      tcgPage(); document.querySelector(`[data-tcg-sel="${b.dataset.tcgSel}"]`)?.focus({ preventScroll: true });
    }));
    root.querySelector('[data-tcg-sort]')?.addEventListener('change', e => { STATE.sort = e.target.value; tcgPage(); });
    const on = (id, fn) => root.querySelector(id)?.addEventListener('click', () => { fn(); tcgPage(); });
    on('#tcg-flt-open', () => { STATE.fltOpen = !STATE.fltOpen; });
    on('#tcg-flt-dup', () => { STATE.flt.dup = !STATE.flt.dup; });
    on('#tcg-flt-clear', () => { STATE.filterType = 'All'; STATE.flt = { mon: '', rar: '', set: '', stage: '', range: '', dup: false }; });
    on('#tcg-manage', () => { STATE.manage = !STATE.manage; STATE.picked.clear(); STATE.ask = ''; });
    on('#tcg-pick-all', () => root.querySelectorAll('[data-tcg-pick]').forEach(b => STATE.picked.add(b.dataset.tcgPick)));
    on('#tcg-del-no', () => { STATE.ask = ''; });
    on('#tcg-del-yes', () => deleteCards(STATE.ask));
    on('#tcg-undo', () => { if (STATE.undo) { SAVE = JSON.parse(STATE.undo.save); Object.values(SAVE.liveCards || {}).forEach(c => { CARD_BY_ID[c.id] = c; }); STATE.undo = null; persist(); } });
    root.querySelectorAll('[data-tcg-ask]').forEach(b => b.addEventListener('click', () => { STATE.ask = b.dataset.tcgAsk; tcgPage(); }));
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
      const name = prompt('New Deck name:', 'Deck ' + (SAVE.decks.length + 1));
      if (!name || !name.trim()) return;
      const id = 'deck-' + Date.now();
      SAVE.decks.push({ id, name: name.trim().slice(0, 28), cards: [] });
      SAVE.activeDeckId = id;
      persist();
      tcgPage();
    });
    root.querySelector('#tcg-deck-ren')?.addEventListener('click', () => {
      const d = getActiveDeck();
      const name = prompt('Rename Deck:', d.name);
      if (!name || !name.trim()) return;
      d.name = name.trim().slice(0, 28);
      persist();
      tcgPage();
    });
    root.querySelector('#tcg-deck-del')?.addEventListener('click', () => {
      if (SAVE.decks.length <= 1) return;
      const d = getActiveDeck();
      if (!confirm('Delete deck "' + d.name + '"?')) return;
      SAVE.decks = SAVE.decks.filter(x => x.id !== d.id);
      SAVE.activeDeckId = SAVE.decks[0].id;
      persist();
      tcgPage();
    });
    root.querySelectorAll('[data-tcg-deck-add]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.tcgDeckAdd;
      const d = getActiveDeck();
      const cur = d.cards.filter(x => x === id).length;
      const maxC = Math.min(4, SAVE.owned[id] || 1);
      if (d.cards.length < 12 && cur < maxC) {
        d.cards.push(id);
        persist();
        tcgPage();
      }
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
      const name = prompt('New Binder name:', 'Binder ' + (SAVE.binders.length + 1));
      if (!name || !name.trim()) return;
      const id = 'binder-' + Date.now();
      SAVE.binders.push({ id, name: name.trim().slice(0, 28), cards: [] });
      SAVE.activeBinderId = id;
      persist();
      tcgPage();
    });
    root.querySelector('#tcg-binder-ren')?.addEventListener('click', () => {
      const bn = getActiveBinder();
      const name = prompt('Rename Binder:', bn.name);
      if (!name || !name.trim()) return;
      bn.name = name.trim().slice(0, 28);
      persist();
      tcgPage();
    });
    root.querySelector('#tcg-binder-del')?.addEventListener('click', () => {
      if (SAVE.binders.length <= 1) return;
      const bn = getActiveBinder();
      if (!confirm('Delete binder "' + bn.name + '"?')) return;
      SAVE.binders = SAVE.binders.filter(x => x.id !== bn.id);
      SAVE.activeBinderId = SAVE.binders[0].id;
      persist();
      tcgPage();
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

    root.querySelectorAll('#tcg-new-battle').forEach(b => b.addEventListener('click', () => { tcgOnlineStop(); startBattle(); }));
    root.querySelector('#tcg-vs-friend')?.addEventListener('click', () => { void window.tcgOnlineCreate(); });
    root.querySelector('#tcg-join-room')?.addEventListener('click', () => {
      const code = prompt('Enter 10-character TCG Battle room code:');
      if (code && code.trim()) void window.tcgOnlineJoin(code.trim());
    });
    root.querySelector('#tcg-copy-room')?.addEventListener('click', async e => {
      if (!STATE.online?.id) return;
      const url = location.origin + location.pathname + '?tcg=' + STATE.online.id;
      try { await navigator.clipboard.writeText(url); e.currentTarget.textContent = '✓ Invite Link Copied!'; }
      catch { prompt('Copy invite link:', url); }
    });
    root.querySelector('#tcg-leave-online')?.addEventListener('click', () => { tcgOnlineStop(); startBattle(); });
    if (STATE.battle && !STATE.battle.winner) {
      const B = STATE.battle;
      const mySide = tcgMyBattleSide(B);
      const isP1 = STATE.online ? STATE.online.role === 'p1' : true;
      root.querySelector('#tcg-attach')?.addEventListener('click', () => {
        if (B.energyLeft <= 0 || !tcgIsMyTurn(B) || !mySide?.active) return;
        mySide.active.energy++;
        B.energyLeft--;
        B.log = `Attached ⚡ Energy to ${mySide.active.card.name}.`;
        sfx('energy');
        if (STATE.online) void tcgOnlinePush(false);
        tcgPage();
      });
      root.querySelector('#tcg-psy')?.addEventListener('click', () => {
        if (B.psyUsed || !tcgIsMyTurn(B) || !mySide?.active) return;
        mySide.active.energy++;
        B.psyUsed = true;
        B.log = `Gardevoir Psy Shadow attached +1 ⚡ to ${mySide.active.card.name}!`;
        sfx('energy');
        if (STATE.online) void tcgOnlinePush(false);
        tcgPage();
      });
      root.querySelector('#tcg-atk-1')?.addEventListener('click', () => {
        if (!tcgIsMyTurn(B) || !mySide?.active || mySide.active.energy < mySide.active.card.m1.c) return;
        executeAttack(isP1, 1);
        if (!B.winner) endPlayerTurn(); else { if (STATE.online) void tcgOnlinePush(false); tcgPage(); }
      });
      root.querySelector('#tcg-atk-2')?.addEventListener('click', () => {
        if (!tcgIsMyTurn(B) || !mySide?.active || !mySide.active.card.m2 || mySide.active.energy < mySide.active.card.m2.c) return;
        executeAttack(isP1, 2);
        if (!B.winner) endPlayerTurn(); else { if (STATE.online) void tcgOnlinePush(false); tcgPage(); }
      });
      root.querySelector('#tcg-end-turn')?.addEventListener('click', endPlayerTurn);
      root.querySelectorAll('[data-tcg-hand]').forEach(b => {
        b.addEventListener('click', () => playHandCard(Number(b.dataset.tcgHand)));
        wireHandDrag(b, root);   // drag the card onto the play field to play it (touch + mouse)
      });
      root.querySelectorAll('[data-tcg-bench]').forEach(b => b.addEventListener('click', () => {
        if (!tcgIsMyTurn(B) || !mySide) return;
        const i = Number(b.dataset.tcgBench);
        const u = (mySide.bench || [])[i];
        if (!u) return;
        if (B.energyLeft > 0) {
          u.energy++;
          B.energyLeft--;
          B.log = `Attached ⚡ Energy to benched ${u.card.name}. (Tap again to Retreat Active)`;
          sfx('energy');
          if (STATE.online) void tcgOnlinePush(false);
          tcgPage();
          return;
        }
        if (mySide.active && mySide.active.energy >= mySide.active.card.ret) {
          mySide.active.energy -= mySide.active.card.ret;
          const old = mySide.active;
          mySide.active = mySide.bench.splice(i, 1)[0];
          mySide.bench.push(old);
          B.log = `Retreated ${old.card.name} (cost ${old.card.ret}⚡) → ${mySide.active.card.name} is now Active!`;
          sfx('energy');
          if (STATE.online) void tcgOnlinePush(false);
          tcgPage();
        } else if (mySide.active) {
          B.log = `Need ${mySide.active.card.ret}⚡ on ${mySide.active.card.name} to Retreat.`;
          tcgPage();
        }
      }));
    }
  };
})();
