/* LockInLah — Pocket TCG: Authentic TCG Pack Opener, Evolution & Trainer Battle (Mobile & Desktop) */
(function () {
  const STORE_KEY = 'amlq-tcg-v2';
  const ART_URL = dex => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${dex}.png`;

  const TYPES = {
    Fire:     { c: '#f97316', bg: 'linear-gradient(145deg,#7c2d12,#ea580c,#fb923c)', weak: 'Water',    sym: '🔥' },
    Water:    { c: '#38bdf8', bg: 'linear-gradient(145deg,#0c4a6e,#0284c7,#38bdf8)', weak: 'Electric', sym: '💧' },
    Grass:    { c: '#22c55e', bg: 'linear-gradient(145deg,#14532d,#16a34a,#4ade80)', weak: 'Fire',     sym: '🍃' },
    Electric: { c: '#facc15', bg: 'linear-gradient(145deg,#713f12,#ca8a04,#fde047)', weak: 'Dragon',   sym: '⚡' },
    Psychic:  { c: '#c084fc', bg: 'linear-gradient(145deg,#581c87,#9333ea,#d8b4fe)', weak: 'Psychic',  sym: '🔮' },
    Dragon:   { c: '#6366f1', bg: 'linear-gradient(145deg,#1e1b4b,#4f46e5,#818cf8)', weak: 'Dragon',   sym: '🐉' },
    Trainer:  { c: '#ec4899', bg: 'linear-gradient(145deg,#4c1d95,#9d174d,#f472b6)', weak: '',         sym: '🎴' }
  };

  /* Real character roster with authentic TCG moves, stages, evolutions, retreat costs, and effects */
  const CARDS = [
    // Fire line
    { id: 'c01', dex: 4,   name: 'Charmander',   type: 'Fire',     stage: 'Basic',   hp: 60,  ret: 1, rar: 'Common', pack: 'flame',
      m1: { n: 'Ember', c: 1, d: 30, fx: 'discard1', tx: 'Discard 1 Energy from this card.' } },
    { id: 'c02', dex: 5,   name: 'Charmeleon',   type: 'Fire',     stage: 'Stage 1', from: 'Charmander', hp: 90, ret: 2, rar: 'Rare', pack: 'flame',
      m1: { n: 'Fire Claws', c: 2, d: 60 } },
    { id: 'c03', dex: 6,   name: 'Charizard ex', type: 'Fire',     stage: 'Stage 2', from: 'Charmeleon', hp: 180, ret: 2, rar: 'EX', pack: 'flame',
      m1: { n: 'Slash', c: 2, d: 60 },
      m2: { n: 'Crimson Storm', c: 4, d: 170, fx: 'discard2', tx: 'Discard 2 Energy from this card.' } },
    { id: 'c04', dex: 37,  name: 'Vulpix',       type: 'Fire',     stage: 'Basic',   hp: 60,  ret: 1, rar: 'Common', pack: 'flame',
      m1: { n: 'Tail Whip', c: 1, d: 20, fx: 'burn', tx: 'Flip coin: Heads Burns opponent (20 dmg/turn).' } },
    { id: 'c05', dex: 59,  name: 'Arcanine ex',  type: 'Fire',     stage: 'Basic',   hp: 150, ret: 2, rar: 'EX', pack: 'flame',
      m1: { n: 'Inferno Onrush', c: 3, d: 120, fx: 'recoil20', tx: 'This card takes 20 recoil damage.' } },

    // Water line
    { id: 'c06', dex: 7,   name: 'Squirtle',     type: 'Water',    stage: 'Basic',   hp: 60,  ret: 1, rar: 'Common', pack: 'tide',
      m1: { n: 'Water Gun', c: 1, d: 20 } },
    { id: 'c07', dex: 8,   name: 'Wartortle',    type: 'Water',    stage: 'Stage 1', from: 'Squirtle', hp: 90, ret: 1, rar: 'Rare', pack: 'tide',
      m1: { n: 'Wave Splash', c: 2, d: 50 } },
    { id: 'c08', dex: 9,   name: 'Blastoise ex', type: 'Water',    stage: 'Stage 2', from: 'Wartortle', hp: 180, ret: 3, rar: 'EX', pack: 'tide',
      m1: { n: 'Surf', c: 2, d: 60 },
      m2: { n: 'Hydro Bazooka', c: 3, d: 100, fx: 'extra50', tx: 'If 5+ Energy attached, +60 more damage.' } },
    { id: 'c09', dex: 131, name: 'Lapras',       type: 'Water',    stage: 'Basic',   hp: 110, ret: 2, rar: 'Rare', pack: 'tide',
      m1: { n: 'Bubble Drain', c: 2, d: 50, fx: 'heal20', tx: 'Heal 20 HP from this card.' } },
    { id: 'c10', dex: 658, name: 'Greninja ex',  type: 'Water',    stage: 'Basic',   hp: 150, ret: 1, rar: 'EX', pack: 'tide',
      ability: { n: 'Water Shuriken', tx: 'Deals +20 bonus snipe damage on attack.' },
      m1: { n: 'Mist Slash', c: 2, d: 70, fx: 'snipe20', tx: 'Also deals 20 damage to a Benched foe.' } },

    // Grass line
    { id: 'c11', dex: 1,   name: 'Bulbasaur',    type: 'Grass',    stage: 'Basic',   hp: 70,  ret: 1, rar: 'Common', pack: 'flame',
      m1: { n: 'Vine Whip', c: 1, d: 20 },
      m2: { n: 'Razor Leaf', c: 2, d: 40 } },
    { id: 'c12', dex: 2,   name: 'Ivysaur',      type: 'Grass',    stage: 'Stage 1', from: 'Bulbasaur', hp: 90, ret: 2, rar: 'Rare', pack: 'flame',
      m1: { n: 'Leech Seed', c: 2, d: 50, fx: 'heal20', tx: 'Heal 20 HP from this card.' } },
    { id: 'c13', dex: 3,   name: 'Venusaur ex',  type: 'Grass',    stage: 'Stage 2', from: 'Ivysaur', hp: 190, ret: 3, rar: 'EX', pack: 'flame',
      m1: { n: 'Razor Leaf', c: 3, d: 60 },
      m2: { n: 'Giant Bloom', c: 4, d: 100, fx: 'heal30', tx: 'Heal 30 HP from this card.' } },
    { id: 'c14', dex: 470, name: 'Leafeon',      type: 'Grass',    stage: 'Stage 1', from: 'Eevee', hp: 100, ret: 1, rar: 'Holo', pack: 'tide',
      m1: { n: 'Solar Beam', c: 2, d: 80 } },

    // Electric line
    { id: 'c15', dex: 25,  name: 'Pikachu ex',   type: 'Electric', stage: 'Basic',   hp: 120, ret: 1, rar: 'EX', pack: 'storm',
      m1: { n: 'Circle Circuit', c: 2, d: 30, fx: 'bench30', tx: 'Deals 30 × each of your Benched cards!' } },
    { id: 'c16', dex: 25,  name: 'Pikachu',      type: 'Electric', stage: 'Basic',   hp: 60,  ret: 1, rar: 'Common', pack: 'storm',
      m1: { n: 'Gnaw', c: 1, d: 20 },
      m2: { n: 'Thunder Jolt', c: 2, d: 40, fx: 'para', tx: 'Flip coin: Heads Paralyzes opponent.' } },
    { id: 'c17', dex: 26,  name: 'Raichu',       type: 'Electric', stage: 'Stage 1', from: 'Pikachu', hp: 110, ret: 1, rar: 'Holo', pack: 'storm',
      m1: { n: 'Thunderbolt', c: 3, d: 130, fx: 'discardAll', tx: 'Discard all Energy from this card.' } },
    { id: 'c18', dex: 145, name: 'Zapdos ex',    type: 'Electric', stage: 'Basic',   hp: 130, ret: 1, rar: 'EX', pack: 'storm',
      m1: { n: 'Peck', c: 1, d: 20 },
      m2: { n: 'Thundering Hurricane', c: 3, d: 50, fx: 'flip4x50', tx: 'Flip 4 coins: 50 dmg per Heads!' } },
    { id: 'c19', dex: 135, name: 'Jolteon',      type: 'Electric', stage: 'Stage 1', from: 'Eevee', hp: 90, ret: 1, rar: 'Rare', pack: 'storm',
      m1: { n: 'Pin Missile', c: 2, d: 40, fx: 'flip4x40', tx: 'Flip 4 coins: 40 dmg per Heads!' } },

    // Psychic line
    { id: 'c20', dex: 133, name: 'Eevee',        type: 'Psychic',  stage: 'Basic',   hp: 60,  ret: 1, rar: 'Common', pack: 'tide',
      m1: { n: 'Continuous Steps', c: 1, d: 20, fx: 'flipStreak', tx: 'Flip until Tails: 20 dmg per Heads!' } },
    { id: 'c21', dex: 92,  name: 'Gastly',       type: 'Psychic',  stage: 'Basic',   hp: 60,  ret: 1, rar: 'Common', pack: 'tide',
      m1: { n: 'Suffocating Gas', c: 1, d: 20 } },
    { id: 'c22', dex: 94,  name: 'Gengar ex',    type: 'Psychic',  stage: 'Stage 1', from: 'Gastly', hp: 170, ret: 2, rar: 'EX', pack: 'tide',
      ability: { n: 'Shadowy Spellbind', tx: 'Opponent cannot play Supporter Trainers.' },
      m1: { n: 'Spooky Shot', c: 3, d: 100 } },
    { id: 'c23', dex: 282, name: 'Gardevoir',    type: 'Psychic',  stage: 'Basic',   hp: 110, ret: 2, rar: 'Holo', pack: 'storm',
      ability: { n: 'Psy Shadow', tx: 'Once/turn: Attach +1 bonus Energy to Active.' },
      m1: { n: 'Psyshot', c: 3, d: 60 } },
    { id: 'c24', dex: 150, name: 'Mewtwo ex',    type: 'Psychic',  stage: 'Basic',   hp: 150, ret: 2, rar: 'EX', pack: 'storm',
      m1: { n: 'Psychic Sphere', c: 2, d: 50 },
      m2: { n: 'Psydrive', c: 4, d: 150, fx: 'discard2', tx: 'Discard 2 Energy from this card.' } },

    // Dragon line
    { id: 'c25', dex: 147, name: 'Dratini',      type: 'Dragon',   stage: 'Basic',   hp: 70,  ret: 1, rar: 'Common', pack: 'storm',
      m1: { n: 'Ram', c: 1, d: 30 } },
    { id: 'c26', dex: 149, name: 'Dragonite',    type: 'Dragon',   stage: 'Stage 1', from: 'Dratini', hp: 160, ret: 3, rar: 'Holo', pack: 'storm',
      m1: { n: 'Draco Meteor', c: 4, d: 140, fx: 'snipe40', tx: 'Also hits a random Benched foe for 40!' } },
    { id: 'c27', dex: 445, name: 'Garchomp ex',  type: 'Dragon',   stage: 'Basic',   hp: 160, ret: 1, rar: 'EX', pack: 'flame',
      m1: { n: 'Linear Attack', c: 1, d: 40 },
      m2: { n: 'Dragon Claw', c: 3, d: 110 } },
    { id: 'c28', dex: 384, name: 'Rayquaza ex',  type: 'Dragon',   stage: 'Basic',   hp: 170, ret: 2, rar: 'EX', pack: 'storm',
      m1: { n: 'Sky Slash', c: 2, d: 60 },
      m2: { n: 'Dragon Ascent', c: 4, d: 150, fx: 'discard2', tx: 'Discard 2 Energy from this card.' } },

    // Trainer Cards (Items & Supporters)
    { id: 't01', name: "Professor's Research", type: 'Trainer', stage: 'Supporter', rar: 'Common', pack: 'all',
      tx: 'Draw 2 cards from your deck.', trFx: 'draw2' },
    { id: 't02', name: 'Potion',               type: 'Trainer', stage: 'Item',      rar: 'Common', pack: 'all',
      tx: 'Heal 30 HP from your Active card.', trFx: 'heal30' },
    { id: 't03', name: 'Poké Ball',            type: 'Trainer', stage: 'Item',      rar: 'Common', pack: 'all',
      tx: 'Search your deck for a Basic card & add to Hand.', trFx: 'pokeball' },
    { id: 't04', name: 'Giovanni',             type: 'Trainer', stage: 'Supporter', rar: 'Rare',   pack: 'all',
      tx: 'Your Active card deals +20 more damage this turn.', trFx: 'dmg20' },
    { id: 't05', name: 'Sabrina',              type: 'Trainer', stage: 'Supporter', rar: 'Rare',   pack: 'all',
      tx: 'Force your opponent to switch their Active card.', trFx: 'sabrina' }
  ];

  const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));
  const MON_CARDS = CARDS.filter(c => c.type !== 'Trainer');
  const TRAINERS = CARDS.filter(c => c.type === 'Trainer');

  const PACKS = [
    { id: 'flame', name: 'Crimson Flame', sub: 'Charizard ex · Venusaur ex · Garchomp ex', grad: 'linear-gradient(155deg,#7c2d12,#dc2626,#f97316)', dex: 6 },
    { id: 'tide',  name: 'Mystic Tide',   sub: 'Blastoise ex · Greninja ex · Gengar ex',   grad: 'linear-gradient(155deg,#0c4a6e,#2563eb,#7c3aed)', dex: 658 },
    { id: 'storm', name: 'Storm Legends', sub: 'Pikachu ex · Mewtwo ex · Rayquaza ex',     grad: 'linear-gradient(155deg,#312e81,#7c3aed,#eab308)', dex: 150 }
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
  function sfx(type) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const tone = (f, d, dur, w, v) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = w || 'triangle'; o.frequency.setValueAtTime(f, now + d);
        g.gain.setValueAtTime(0.0001, now + d);
        g.gain.linearRampToValueAtTime(v || 0.14, now + d + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0008, now + d + dur);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(now + d); o.stop(now + d + dur + 0.02);
      };
      if (type === 'rip') { tone(240, 0, 0.1, 'sawtooth', 0.1); tone(520, 0.06, 0.16, 'triangle', 0.14); }
      else if (type === 'rare') { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.07, 0.24, 'triangle', 0.14)); }
      else if (type === 'hit') { tone(165, 0, 0.12, 'sawtooth', 0.16); tone(95, 0.05, 0.14, 'square', 0.11); }
      else if (type === 'energy') { tone(660, 0, 0.09, 'sine', 0.12); tone(920, 0.06, 0.14, 'sine', 0.12); }
      else if (type === 'evolve') { [440, 554, 659, 880].forEach((f, i) => tone(f, i * 0.06, 0.18, 'triangle', 0.13)); }
      else if (type === 'win') { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.28, 'triangle', 0.16)); }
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
      .ptcg-card{position:relative;border-radius:16px;padding:10px;color:#fff;border:2px solid rgba(255,255,255,.28);box-shadow:0 10px 24px rgba(0,0,0,.35);display:flex;flex-direction:column;gap:6px;height:100%;box-sizing:border-box;overflow:hidden;transition:transform .16s ease,box-shadow .16s ease}
      .ptcg-card:hover{transform:translateY(-2px)}
      .ptcg-card.holo::after,.ptcg-card.ex::after{content:'';position:absolute;inset:-45%;background:linear-gradient(125deg,transparent 30%,rgba(255,255,255,.32) 48%,rgba(253,224,71,.28) 54%,transparent 70%);animation:ptcgShimmer 3.2s linear infinite;pointer-events:none}
      .ptcg-card.ex{border-color:#fde047;box-shadow:0 0 0 1px rgba(253,224,71,.5),0 12px 28px rgba(0,0,0,.42)}
      .ptcg-head{display:flex;justify-content:space-between;align-items:flex-start;gap:6px;flex-wrap:nowrap;min-height:34px}
      .ptcg-art{height:96px;flex:0 0 96px;border-radius:11px;background:radial-gradient(circle at 50% 45%,rgba(255,255,255,.26),rgba(0,0,0,.28));border:1px solid rgba(255,255,255,.22);display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden}
      .ptcg-art img{max-height:90px;max-width:92%;object-fit:contain;filter:drop-shadow(0 6px 10px rgba(0,0,0,.45));pointer-events:none}
      .ptcg-mvs{display:flex;flex-direction:column;gap:5px;flex:1 1 auto}
      .ptcg-mv{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 7px;border-radius:8px;background:rgba(0,0,0,.28);font-size:11.5px;line-height:1.25}
      .ptcg-meta{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:nowrap;font-size:10.5px;opacity:.92;white-space:nowrap;margin-top:auto;padding-top:2px}
      .ptcg-pack{border-radius:18px;padding:14px 12px;border:2px solid rgba(255,255,255,.35);box-shadow:0 14px 30px rgba(0,0,0,.42);display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:8px;color:#fff;cursor:pointer;position:relative;overflow:hidden;min-height:240px;transition:transform .16s ease}
      .ptcg-pack:hover{transform:translateY(-4px) scale(1.02)}
      .ptcg-pack::before{content:'';position:absolute;inset:0;background:linear-gradient(120deg,transparent 25%,rgba(255,255,255,.24) 50%,transparent 75%);animation:ptcgShimmer 3s linear infinite;pointer-events:none}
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

  function cardHTML(card, opts = {}) {
    const t = TYPES[card.type] || TYPES.Fire;
    const rarCls = card.rar === 'EX' ? ' ex' : card.rar === 'Holo' ? ' holo' : '';
    const isTr = card.type === 'Trainer';
    const hpCur = opts.hp != null ? opts.hp : card.hp;
    const hpPct = isTr ? 100 : Math.max(0, Math.min(100, Math.round((hpCur / card.hp) * 100)));
    const en = opts.energy || 0;
    const statusBadge = opts.status ? `<span style="position:absolute;top:5px;left:6px;font-size:10px;font-weight:800;padding:2px 6px;border-radius:999px;background:#ef4444;color:#fff">${esc(opts.status)}</span>` : '';
    return `
      <div class="ptcg-card${rarCls}${opts.hit ? ' ptcg-hit' : ''}" style="background:${t.bg}">
        <div class="ptcg-head">
          <div style="min-width:0;flex:1">
            <span style="font-size:9px;opacity:.85;text-transform:uppercase;letter-spacing:.04em;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(card.stage)}${card.from ? ` · ${esc(card.from)}` : ''}</span>
            <b style="font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block">${esc(card.name)}</b>
          </div>
          ${isTr ? `<span style="flex:0 0 auto;font-size:10.5px;font-weight:800;padding:2px 7px;border-radius:999px;background:rgba(0,0,0,.35)">${esc(card.stage)}</span>`
            : `<span style="flex:0 0 auto;font-size:12px;font-weight:800;white-space:nowrap">${hpCur}<small style="opacity:.8">/${card.hp}</small> HP</span>`}
        </div>
        ${!isTr && opts.hp != null ? `<div class="ptcg-hp"><i style="width:${hpPct}%;background:${hpPct < 30 ? '#ef4444' : hpPct < 60 ? '#facc15' : '#4ade80'}"></i></div>` : ''}
        <div class="ptcg-art">
          ${cardImg(card, t.sym)}
          ${statusBadge}
          <span style="position:absolute;top:5px;right:6px;font-size:9.5px;font-weight:800;padding:2px 6px;border-radius:999px;background:rgba(0,0,0,.5)">${esc(card.rar)}</span>
          ${en > 0 ? `<span style="position:absolute;bottom:5px;left:6px;font-size:11px;font-weight:800;padding:2px 7px;border-radius:999px;background:rgba(0,0,0,.6)">${energyPips(card, en)} (${en})</span>` : ''}
          ${opts.count ? `<span style="position:absolute;bottom:5px;right:6px;font-size:10.5px;font-weight:800;padding:2px 6px;border-radius:999px;background:rgba(0,0,0,.6)">×${opts.count}</span>` : ''}
        </div>
        <div class="ptcg-mvs">
          ${card.ability ? `<div class="ptcg-mv" style="background:rgba(253,224,71,.18);border:1px solid rgba(253,224,71,.35)"><span><b>★ ${esc(card.ability.n)}:</b> ${esc(card.ability.tx)}</span></div>` : ''}
          ${isTr ? `<div class="ptcg-mv"><span>${esc(card.tx)}</span></div>` : `
            <div class="ptcg-mv">
              <span style="min-width:0"><b>${esc(card.m1.n)}</b> <small style="opacity:.85">(${energyPips(card, card.m1.c)})</small>${card.m1.tx ? `<small style="display:block;opacity:.82;font-size:10px">${esc(card.m1.tx)}</small>` : ''}</span>
              <b style="flex:0 0 auto">${card.m1.d}</b>
            </div>
            ${card.m2 ? `<div class="ptcg-mv">
              <span style="min-width:0"><b>${esc(card.m2.n)}</b> <small style="opacity:.85">(${energyPips(card, card.m2.c)})</small>${card.m2.tx ? `<small style="display:block;opacity:.82;font-size:10px">${esc(card.m2.tx)}</small>` : ''}</span>
              <b style="flex:0 0 auto">${card.m2.d}</b>
            </div>` : ''}
          `}
        </div>
        ${!isTr ? `<div class="ptcg-meta">
          <span>${t.sym} ${esc(card.type)}</span>
          <span>Weak ${esc(t.weak)} +20 · ↺${card.ret}</span>
        </div>` : ''}
        ${opts.footer || ''}
      </div>`;
  }

  const STATE = {
    tab: 'packs', // packs | binder | battle
    filterType: 'All',
    opened: null,
    openedPack: null,
    battle: null
  };

  function rollPack(packId) {
    const packPool = CARDS.filter(c => c.pack === packId || c.pack === 'all');
    const commons = packPool.filter(c => c.rar === 'Common');
    const rares = packPool.filter(c => c.rar === 'Rare' || c.rar === 'Holo');
    const exs = CARDS.filter(c => c.rar === 'EX' && (c.pack === packId || Math.random() < 0.25));
    const pick = arr => arr[Math.floor(Math.random() * arr.length)] || CARDS[0];
    const pull = [pick(commons), pick(commons), pick(commons), pick(rares)];
    pull.push(Math.random() < 0.34 ? pick(exs) : pick(rares));
    pull.forEach(c => { SAVE.owned[c.id] = (SAVE.owned[c.id] || 0) + 1; });
    SAVE.packs++;
    persist();
    STATE.opened = pull;
    STATE.openedPack = packId;
    sfx(pull.some(c => c.rar === 'EX' || c.rar === 'Holo') ? 'rare' : 'rip');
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
      bodyHTML = `
        <section class="card" style="padding:18px;text-align:center;display:grid;gap:14px">
          <div>
            <h3 style="margin:0 0 4px">Booster Pack Shop</h3>
            <p class="mut" style="margin:0;font-size:13px">Choose a themed 5-card booster pack · Every pack guarantees a Rare, Holo, or ex card.</p>
          </div>
          ${!STATE.opened ? `
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px">
              ${PACKS.map(p => `
                <button type="button" class="ptcg-pack" data-tcg-pack="${p.id}" style="background:${p.grad}">
                  <span style="font-size:11px;font-weight:800;letter-spacing:.08em;opacity:.9">POCKET TCG</span>
                  <img src="${ART_URL(p.dex)}" alt="${esc(p.name)}" style="height:108px;object-fit:contain;filter:drop-shadow(0 8px 14px rgba(0,0,0,.45))">
                  <div>
                    <div style="font-size:16px;font-weight:900">${esc(p.name)}</div>
                    <div style="font-size:11px;opacity:.88;margin-top:2px">${esc(p.sub)}</div>
                  </div>
                  <span style="padding:5px 12px;border-radius:999px;background:rgba(0,0,0,.42);font-size:12px;font-weight:700">${SAVE.coins >= 40 ? 'Rip Pack (40 Coins)' : 'Free Daily Pack'}</span>
                </button>
              `).join('')}
            </div>
          ` : `
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(185px,1fr));gap:10px;text-align:left">
              ${STATE.opened.map(c => cardHTML(c)).join('')}
            </div>
            <div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn" id="tcg-rip-again">${SAVE.coins >= 40 ? 'Open Another (40 Coins)' : 'Claim Free Pack'}</button>
              <button type="button" class="btn alt" id="tcg-pick-pack">Choose Another Pack</button>
              <button type="button" class="btn alt" id="tcg-go-battle">Battle Arena</button>
            </div>
          `}
        </section>`;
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
          <span class="chip" style="pointer-events:none">🪙 ${SAVE.coins} Coins</span>
          <span class="chip" style="pointer-events:none">🃏 ${ownedCount}/${CARDS.length}</span>
          <span class="chip" style="pointer-events:none">🏆 ${SAVE.wins} Wins</span>
        </div>
      </header>

      <div class="chips">
        <button type="button" class="chip${STATE.tab === 'packs' ? ' on' : ''}" data-tcg-tab="packs">Booster Packs</button>
        <button type="button" class="chip${STATE.tab === 'binder' ? ' on' : ''}" data-tcg-tab="binder">Binder &amp; Deck (${ownedCount})</button>
        <button type="button" class="chip${STATE.tab === 'battle' ? ' on' : ''}" data-tcg-tab="battle">Battle Arena</button>
      </div>

      ${bodyHTML}
    </div>`;

    root.querySelectorAll('[data-tcg-tab]').forEach(b => b.addEventListener('click', () => {
      STATE.tab = b.dataset.tcgTab;
      if (STATE.tab === 'battle' && !STATE.battle) { startBattle(); return; }
      tcgPage();
    }));

    root.querySelectorAll('[data-tcg-pack]').forEach(b => b.addEventListener('click', () => {
      if (SAVE.coins >= 40) SAVE.coins -= 40;
      rollPack(b.dataset.tcgPack);
    }));
    root.querySelector('#tcg-rip-again')?.addEventListener('click', () => {
      if (SAVE.coins >= 40) SAVE.coins -= 40;
      rollPack(STATE.openedPack || 'flame');
    });
    root.querySelector('#tcg-pick-pack')?.addEventListener('click', () => { STATE.opened = null; tcgPage(); });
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
