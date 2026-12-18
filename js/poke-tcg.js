/* LockInLah — Pokémon TCG: Booster Pack Opener, Collection & Turn-Based Battle (100% Offline + Mobile & Desktop) */
(function () {
  const STORE_KEY = 'amlq-tcg-v1';

  const TYPES = {
    Fire:     { c: '#f97316', bg: 'linear-gradient(145deg,#7c2d12,#ea580c,#fb923c)', weak: 'Water',    sym: '🔥' },
    Water:    { c: '#38bdf8', bg: 'linear-gradient(145deg,#0c4a6e,#0284c7,#38bdf8)', weak: 'Electric', sym: '💧' },
    Grass:    { c: '#22c55e', bg: 'linear-gradient(145deg,#14532d,#16a34a,#4ade80)', weak: 'Fire',     sym: '🍃' },
    Electric: { c: '#facc15', bg: 'linear-gradient(145deg,#713f12,#ca8a04,#fde047)', weak: 'Dragon',   sym: '⚡' },
    Psychic:  { c: '#c084fc', bg: 'linear-gradient(145deg,#581c87,#9333ea,#d8b4fe)', weak: 'Psychic',  sym: '🔮' },
    Dragon:   { c: '#6366f1', bg: 'linear-gradient(145deg,#1e1b4b,#4f46e5,#818cf8)', weak: 'Dragon',   sym: '🐉' }
  };

  const CARDS = [
    { id: 'c01', name: 'Charmander', type: 'Fire',     hp: 70,  rar: 'Common', m1: ['Ember', 1, 20],       m2: ['Flame Tail', 2, 40] },
    { id: 'c02', name: 'Vulpix',     type: 'Fire',     hp: 60,  rar: 'Common', m1: ['Quick Singe', 1, 20], m2: ['Will-O-Wisp', 2, 35] },
    { id: 'c03', name: 'Arcanine',   type: 'Fire',     hp: 120, rar: 'Rare',   m1: ['Flame Cloak', 1, 30], m2: ['Heat Tackle', 3, 75] },
    { id: 'c04', name: 'Charizard EX', type: 'Fire',   hp: 180, rar: 'EX',     m1: ['Slash', 2, 55],       m2: ['Crimson Storm', 3, 110] },
    { id: 'c05', name: 'Squirtle',   type: 'Water',    hp: 70,  rar: 'Common', m1: ['Water Gun', 1, 20],   m2: ['Shell Bash', 2, 40] },
    { id: 'c06', name: 'Psyduck',    type: 'Water',    hp: 70,  rar: 'Common', m1: ['Splash', 1, 20],      m2: ['Aqua Pulse', 2, 35] },
    { id: 'c07', name: 'Lapras',     type: 'Water',    hp: 120, rar: 'Rare',   m1: ['Ice Beam', 2, 45],    m2: ['Hydro Pump', 3, 75] },
    { id: 'c08', name: 'Greninja EX',type: 'Water',    hp: 170, rar: 'EX',     m1: ['Water Shuriken', 1, 45], m2: ['Mirage Barrage', 3, 100] },
    { id: 'c09', name: 'Bulbasaur',  type: 'Grass',    hp: 70,  rar: 'Common', m1: ['Vine Whip', 1, 20],   m2: ['Razor Leaf', 2, 40] },
    { id: 'c10', name: 'Rowlet',     type: 'Grass',    hp: 60,  rar: 'Common', m1: ['Leafage', 1, 20],     m2: ['Feather Shot', 2, 35] },
    { id: 'c11', name: 'Leafeon',    type: 'Grass',    hp: 110, rar: 'Holo',   m1: ['Solar Cut', 1, 35],   m2: ['Leaf Storm', 3, 80] },
    { id: 'c12', name: 'Venusaur EX',type: 'Grass',    hp: 190, rar: 'EX',     m1: ['Pollen Gust', 2, 50], m2: ['Giant Bloom', 3, 105] },
    { id: 'c13', name: 'Pikachu',    type: 'Electric', hp: 70,  rar: 'Common', m1: ['Thunder Shock', 1, 25], m2: ['Electro Ball', 2, 45] },
    { id: 'c14', name: 'Jolteon',    type: 'Electric', hp: 100, rar: 'Rare',   m1: ['Pin Spark', 1, 30],   m2: ['Thunderbolt', 2, 65] },
    { id: 'c15', name: 'Raichu',     type: 'Electric', hp: 120, rar: 'Holo',   m1: ['Volt Rush', 1, 40],   m2: ['Spark Nova', 3, 85] },
    { id: 'c16', name: 'Zapdos EX',  type: 'Electric', hp: 165, rar: 'EX',     m1: ['Lightning Wing', 2, 55], m2: ['Hurricane Bolt', 3, 100] },
    { id: 'c17', name: 'Eevee',      type: 'Psychic',  hp: 65,  rar: 'Common', m1: ['Swift', 1, 20],       m2: ['Starlight', 2, 35] },
    { id: 'c18', name: 'Gengar',     type: 'Psychic',  hp: 125, rar: 'Holo',   m1: ['Shadow Sneak', 1, 40],m2: ['Phantom Pulse', 3, 85] },
    { id: 'c19', name: 'Gardevoir',  type: 'Psychic',  hp: 130, rar: 'Rare',   m1: ['Psywave', 1, 35],     m2: ['Moonblast', 3, 80] },
    { id: 'c20', name: 'Mewtwo EX',  type: 'Psychic',  hp: 180, rar: 'EX',     m1: ['Psystrike', 2, 60],   m2: ['Supernova', 3, 115] },
    { id: 'c21', name: 'Dratini',    type: 'Dragon',   hp: 70,  rar: 'Common', m1: ['Wrap', 1, 20],        m2: ['Dragon Tail', 2, 40] },
    { id: 'c22', name: 'Garchomp',   type: 'Dragon',   hp: 140, rar: 'Holo',   m1: ['Dragon Claw', 2, 50], m2: ['Draco Dive', 3, 90] },
    { id: 'c23', name: 'Dragonite',  type: 'Dragon',   hp: 145, rar: 'Rare',   m1: ['Wing Beat', 2, 45],   m2: ['Hyper Comet', 3, 90] },
    { id: 'c24', name: 'Rayquaza EX',type: 'Dragon',   hp: 185, rar: 'EX',     m1: ['Sky Slash', 2, 60],   m2: ['Dragon Ascent', 3, 115] }
  ];

  const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));

  function loadSave() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      const owned = raw.owned && typeof raw.owned === 'object' && Object.keys(raw.owned).length
        ? raw.owned
        : { c01: 1, c05: 1, c09: 1, c13: 1, c17: 1 };
      const deck = Array.isArray(raw.deck) && raw.deck.length >= 3
        ? raw.deck.filter(id => CARD_BY_ID[id]).slice(0, 5)
        : ['c01', 'c05', 'c09', 'c13', 'c17'];
      return {
        coins: Number.isFinite(raw.coins) ? raw.coins : 150,
        owned,
        deck,
        wins: Number(raw.wins) || 0,
        packs: Number(raw.packs) || 0
      };
    } catch {
      return { coins: 150, owned: { c01: 1, c05: 1, c09: 1, c13: 1, c17: 1 }, deck: ['c01', 'c05', 'c09', 'c13', 'c17'], wins: 0, packs: 0 };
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
      else if (type === 'hit') { tone(160, 0, 0.12, 'sawtooth', 0.16); tone(95, 0.05, 0.14, 'square', 0.11); }
      else if (type === 'energy') { tone(660, 0, 0.1, 'sine', 0.12); tone(880, 0.06, 0.14, 'sine', 0.12); }
      else if (type === 'win') { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.28, 'triangle', 0.16)); }
    } catch {}
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function ensureStyle() {
    if (document.getElementById('poke-tcg-css')) return;
    const st = document.createElement('style');
    st.id = 'poke-tcg-css';
    st.textContent = `
      .tcg-card{position:relative;border-radius:16px;padding:11px;color:#fff;border:2px solid rgba(255,255,255,.26);box-shadow:0 10px 24px rgba(0,0,0,.32);display:grid;gap:7px;overflow:hidden;transition:transform .18s ease,box-shadow .18s ease}
      .tcg-card:hover{transform:translateY(-3px)}
      .tcg-card.holo::after,.tcg-card.ex::after{content:'';position:absolute;inset:-40%;background:linear-gradient(125deg,transparent 30%,rgba(255,255,255,.32) 48%,rgba(253,224,71,.28) 54%,transparent 70%);animation:tcgShimmer 3.2s linear infinite;pointer-events:none}
      .tcg-card.ex{border-color:#fde047;box-shadow:0 0 0 1px rgba(253,224,71,.45),0 12px 28px rgba(0,0,0,.4)}
      .tcg-art{height:76px;border-radius:11px;background:rgba(0,0,0,.22);border:1px solid rgba(255,255,255,.18);display:flex;align-items:center;justify-content:center;font-size:36px;position:relative;overflow:hidden}
      .tcg-mv{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 8px;border-radius:9px;background:rgba(0,0,0,.24);font-size:12px}
      .tcg-pack{width:190px;height:265px;margin:8px auto;border-radius:18px;background:linear-gradient(155deg,#1e1b4b,#7c3aed,#ec4899);border:2px solid rgba(255,255,255,.35);box-shadow:0 16px 36px rgba(0,0,0,.45);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#fff;cursor:pointer;position:relative;overflow:hidden;transition:transform .16s ease}
      .tcg-pack:hover{transform:scale(1.03) rotate(-1deg)}
      .tcg-pack:active{transform:scale(.97)}
      .tcg-pack::before{content:'';position:absolute;inset:0;background:linear-gradient(120deg,transparent 25%,rgba(255,255,255,.28) 50%,transparent 75%);animation:tcgShimmer 2.8s linear infinite}
      .tcg-hp{height:8px;border-radius:999px;background:rgba(0,0,0,.35);overflow:hidden}
      .tcg-hp>i{display:block;height:100%;background:linear-gradient(90deg,#22c55e,#86efac);transition:width .3s ease}
      .tcg-hit{animation:tcgShake .32s ease}
      @keyframes tcgShimmer{0%{transform:translateX(-70%)}100%{transform:translateX(70%)}}
      @keyframes tcgShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
    `;
    document.head.appendChild(st);
  }

  function cardHTML(card, opts = {}) {
    const t = TYPES[card.type] || TYPES.Fire;
    const rarCls = card.rar === 'EX' ? ' ex' : card.rar === 'Holo' ? ' holo' : '';
    const hpCur = opts.hp != null ? opts.hp : card.hp;
    const hpPct = Math.max(0, Math.min(100, Math.round((hpCur / card.hp) * 100)));
    const en = opts.energy || 0;
    return `
      <div class="tcg-card${rarCls}${opts.hit ? ' tcg-hit' : ''}" style="background:${t.bg}">
        <div class="row" style="justify-content:space-between;align-items:center;gap:6px">
          <b style="font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(card.name)}</b>
          <span style="font-size:12px;font-weight:800;white-space:nowrap">${hpCur}/${card.hp} HP</span>
        </div>
        ${opts.hp != null ? `<div class="tcg-hp"><i style="width:${hpPct}%;background:${hpPct < 30 ? '#ef4444' : hpPct < 60 ? '#facc15' : '#4ade80'}"></i></div>` : ''}
        <div class="tcg-art">
          <span>${t.sym}</span>
          <span style="position:absolute;top:5px;right:7px;font-size:10px;font-weight:800;padding:2px 6px;border-radius:999px;background:rgba(0,0,0,.45)">${esc(card.rar)}</span>
          ${en > 0 ? `<span style="position:absolute;bottom:5px;left:7px;font-size:11px;font-weight:800;padding:2px 6px;border-radius:999px;background:rgba(0,0,0,.55)">⚡×${en}</span>` : ''}
          ${opts.count ? `<span style="position:absolute;bottom:5px;right:7px;font-size:11px;font-weight:800;padding:2px 6px;border-radius:999px;background:rgba(0,0,0,.55)">×${opts.count}</span>` : ''}
        </div>
        <div class="tcg-mv"><span><b>${esc(card.m1[0])}</b> <small style="opacity:.8">(${card.m1[1]}⚡)</small></span><b>${card.m1[2]}</b></div>
        <div class="tcg-mv"><span><b>${esc(card.m2[0])}</b> <small style="opacity:.8">(${card.m2[1]}⚡)</small></span><b>${card.m2[2]}</b></div>
        <div class="row" style="justify-content:space-between;font-size:10.5px;opacity:.9">
          <span>${esc(card.type)}</span>
          <span>Weak: ${esc(t.weak)} ×2</span>
        </div>
        ${opts.footer || ''}
      </div>`;
  }

  const STATE = {
    tab: 'packs', // packs | binder | battle
    filterType: 'All',
    opened: null,
    battle: null
  };

  function rollPack() {
    const commons = CARDS.filter(c => c.rar === 'Common');
    const rares = CARDS.filter(c => c.rar === 'Rare');
    const holos = CARDS.filter(c => c.rar === 'Holo');
    const exs = CARDS.filter(c => c.rar === 'EX');
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const pull = [pick(commons), pick(commons), pick(commons), Math.random() < 0.35 ? pick(holos) : pick(rares)];
    const r = Math.random();
    pull.push(r < 0.24 ? pick(exs) : r < 0.62 ? pick(holos) : pick(rares));
    pull.forEach(c => { SAVE.owned[c.id] = (SAVE.owned[c.id] || 0) + 1; });
    SAVE.packs++;
    persist();
    STATE.opened = pull;
    sfx(pull.some(c => c.rar === 'EX' || c.rar === 'Holo') ? 'rare' : 'rip');
    window.tcgPage();
  }

  function startBattle() {
    const mkMon = id => {
      const c = CARD_BY_ID[id] || CARDS[0];
      return { id: c.id, card: c, hp: c.hp, energy: 1 };
    };
    const pDeck = (SAVE.deck.length >= 3 ? SAVE.deck : ['c01', 'c05', 'c09', 'c13', 'c17']).map(mkMon);
    const aiPool = CARDS.slice().sort(() => Math.random() - 0.5).slice(0, 5).map(c => mkMon(c.id));
    STATE.battle = {
      pTeam: pDeck,
      pActive: 0,
      aiTeam: aiPool,
      aiActive: 0,
      pPrizes: 0,
      aiPrizes: 0,
      energyAttached: false,
      turn: 'player',
      log: 'Battle started! Attach Energy or use an Attack.',
      hitTarget: null,
      winner: null
    };
    window.tcgPage();
  }

  function nextAlive(team, skipIdx) {
    return team.findIndex((m, i) => i !== skipIdx && m.hp > 0);
  }

  function resolveAttack(attacker, defender, moveIdx, isPlayer) {
    const B = STATE.battle;
    const mv = moveIdx === 1 ? attacker.card.m1 : attacker.card.m2;
    const weak = TYPES[defender.card.type]?.weak === attacker.card.type;
    const dmg = mv[2] * (weak ? 2 : 1);
    defender.hp = Math.max(0, defender.hp - dmg);
    B.hitTarget = isPlayer ? 'ai' : 'player';
    sfx('hit');
    let msg = `${attacker.card.name} used ${mv[0]} for ${dmg} dmg${weak ? ' (Weakness ×2!)' : ''}!`;
    if (defender.hp <= 0) {
      const pts = defender.card.rar === 'EX' ? 2 : 1;
      if (isPlayer) {
        B.pPrizes += pts;
        msg += ` ${defender.card.name} knocked out (+${pts} Prize)!`;
        const nxt = nextAlive(B.aiTeam, B.aiActive);
        if (B.pPrizes >= 3 || nxt < 0) {
          B.winner = 'player';
          SAVE.wins++;
          SAVE.coins += 60;
          persist();
          sfx('win');
          msg += ' You won +60 Coins!';
        } else {
          B.aiActive = nxt;
        }
      } else {
        B.aiPrizes += pts;
        msg += ` Your ${defender.card.name} fainted!`;
        const nxt = nextAlive(B.pTeam, B.pActive);
        if (B.aiPrizes >= 3 || nxt < 0) {
          B.winner = 'ai';
          SAVE.coins += 15;
          persist();
          msg += ' AI wins (+15 Coins for trying).';
        } else {
          B.pActive = nxt;
        }
      }
    }
    B.log = msg;
  }

  function runAITurn() {
    const B = STATE.battle;
    if (!B || B.winner) return;
    const ai = B.aiTeam[B.aiActive];
    const pl = B.pTeam[B.pActive];
    ai.energy++;
    const canM2 = ai.energy >= ai.card.m2[1];
    const canM1 = ai.energy >= ai.card.m1[1];
    if (canM2) resolveAttack(ai, pl, 2, false);
    else if (canM1) resolveAttack(ai, pl, 1, false);
    else B.log = `AI attached Energy to ${ai.card.name}.`;
    B.turn = 'player';
    B.energyAttached = false;
    window.tcgPage();
    setTimeout(() => { if (STATE.battle === B) { B.hitTarget = null; } }, 360);
  }

  window.tcgPage = function tcgPage() {
    ensureStyle();
    if (typeof VIEW !== 'undefined') window.VIEW = 'tcg';
    const root = document.getElementById('app');
    if (!root) return;

    const ownedCount = Object.keys(SAVE.owned).length;
    let bodyHTML = '';

    if (STATE.tab === 'packs') {
      bodyHTML = `
        <section class="card" style="padding:18px;text-align:center;display:grid;gap:14px">
          <div>
            <h3 style="margin:0 0 4px">Booster Pack Opener</h3>
            <p class="mut" style="margin:0;font-size:13px">5 cards per pack · Guaranteed Rare, Holo, or Ultra Rare EX in every pack.</p>
          </div>
          ${!STATE.opened ? `
            <button type="button" class="tcg-pack" id="tcg-open-pack">
              <div style="font-size:44px">✨</div>
              <div style="font-size:18px;font-weight:900;letter-spacing:.04em">LOCKIN TCG</div>
              <div style="font-size:12px;opacity:.85">5-Card Booster Pack</div>
              <span style="margin-top:8px;padding:6px 14px;border-radius:999px;background:rgba(0,0,0,.38);font-size:12.5px;font-weight:700">${SAVE.coins >= 40 ? 'Tap to Rip (40 Coins)' : 'Tap for Free Pack'}</span>
            </button>
          ` : `
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px;text-align:left">
              ${STATE.opened.map(c => cardHTML(c)).join('')}
            </div>
            <div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn" id="tcg-open-pack">${SAVE.coins >= 40 ? 'Open Another (40 Coins)' : 'Claim Free Pack'}</button>
              <button type="button" class="btn alt" id="tcg-go-battle">Battle with Deck</button>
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
              <h3 style="margin:0">Collection &amp; Battle Squad</h3>
              <p class="mut" style="margin:0;font-size:12.5px">Collected ${ownedCount}/${CARDS.length} unique cards · Active Battle Squad: <b>${SAVE.deck.length}/5</b></p>
            </div>
            <div class="chips">
              ${types.map(t => `<button type="button" class="chip${STATE.filterType === t ? ' on' : ''}" data-tcg-flt="${t}">${t}</button>`).join('')}
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:10px">
            ${ownedCards.map(c => {
              const inDeck = SAVE.deck.includes(c.id);
              const footer = `<button type="button" class="btn" data-tcg-deck="${c.id}" style="min-height:32px;padding:4px 8px;font-size:11.5px;background:${inDeck ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.22)'};color:#fff;border:1px solid rgba(255,255,255,.35)">${inDeck ? '✓ In Squad' : '+ Add to Squad'}</button>`;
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
      const pl = B.pTeam[B.pActive];
      const ai = B.aiTeam[B.aiActive];
      const canM1 = !B.winner && B.turn === 'player' && pl.energy >= pl.card.m1[1];
      const canM2 = !B.winner && B.turn === 'player' && pl.energy >= pl.card.m2[1];
      bodyHTML = `
        <section class="card" style="padding:16px;display:grid;gap:14px">
          <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <div style="font-size:13px;font-weight:700">Your Prizes: <span style="color:var(--ok)">${B.pPrizes}/3</span> · AI Prizes: <span style="color:var(--no)">${B.aiPrizes}/3</span></div>
            <button type="button" class="btn alt" id="tcg-new-battle" style="min-height:34px;padding:5px 12px">New Battle</button>
          </div>
          <div style="padding:10px 12px;border-radius:11px;background:color-mix(in srgb,var(--co) 12%,var(--bg));border:1px solid var(--line);font-size:13px;font-weight:600">${esc(B.log)}</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px;align-items:start">
            <div>
              <p class="lbl" style="margin:0 0 6px">Your Active Pokémon</p>
              ${cardHTML(pl.card, { hp: pl.hp, energy: pl.energy, hit: B.hitTarget === 'player' })}
            </div>
            <div>
              <p class="lbl" style="margin:0 0 6px">AI Opponent</p>
              ${cardHTML(ai.card, { hp: ai.hp, energy: ai.energy, hit: B.hitTarget === 'ai' })}
            </div>
          </div>
          ${B.winner ? `
            <div style="text-align:center;padding:8px">
              <button type="button" class="btn" id="tcg-new-battle">Play Again</button>
            </div>
          ` : `
            <div style="display:grid;gap:10px">
              <div class="row" style="gap:8px;flex-wrap:wrap">
                <button type="button" class="btn alt" id="tcg-attach"${B.energyAttached || B.turn !== 'player' ? ' disabled' : ''}>⚡ Attach Energy${B.energyAttached ? ' (Done)' : ''}</button>
                <button type="button" class="btn" id="tcg-atk-1"${canM1 ? '' : ' disabled'}>${esc(pl.card.m1[0])} (${pl.card.m1[2]} dmg · ${pl.card.m1[1]}⚡)</button>
                <button type="button" class="btn" id="tcg-atk-2"${canM2 ? '' : ' disabled'}>${esc(pl.card.m2[0])} (${pl.card.m2[2]} dmg · ${pl.card.m2[1]}⚡)</button>
              </div>
              <div>
                <p class="mut" style="margin:0 0 6px;font-size:12px">Switch Bench Pokémon:</p>
                <div class="chips">
                  ${B.pTeam.map((m, idx) => `<button type="button" class="chip${idx === B.pActive ? ' on' : ''}" data-tcg-sw="${idx}"${m.hp <= 0 || idx === B.pActive ? ' disabled' : ''}>${TYPES[m.card.type].sym} ${esc(m.card.name)} (${m.hp}HP)</button>`).join('')}
                </div>
              </div>
            </div>
          `}
        </section>`;
    }

    root.innerHTML = `<div class="gm-page" style="max-width:960px;margin:0 auto;display:grid;gap:14px">
      <header class="dashboard-head gm-head">
        <div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap">
          <button type="button" class="backbtn" data-a="games" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <div>
            <h2 style="margin:0">Pokémon TCG</h2>
            <p class="mut" style="margin:0;font-size:12.5px">Open holo booster packs · Build a 5-card squad · Turn-based elemental battles</p>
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
        <button type="button" class="chip${STATE.tab === 'binder' ? ' on' : ''}" data-tcg-tab="binder">Collection (${ownedCount})</button>
        <button type="button" class="chip${STATE.tab === 'battle' ? ' on' : ''}" data-tcg-tab="battle">Battle Arena</button>
      </div>

      ${bodyHTML}
    </div>`;

    root.querySelectorAll('[data-tcg-tab]').forEach(b => b.addEventListener('click', () => {
      STATE.tab = b.dataset.tcgTab;
      if (STATE.tab === 'battle' && !STATE.battle) { startBattle(); return; }
      tcgPage();
    }));

    root.querySelector('#tcg-open-pack')?.addEventListener('click', () => {
      if (SAVE.coins >= 40) SAVE.coins -= 40;
      rollPack();
    });
    root.querySelector('#tcg-go-battle')?.addEventListener('click', () => {
      STATE.tab = 'battle';
      startBattle();
    });

    root.querySelectorAll('[data-tcg-flt]').forEach(b => b.addEventListener('click', () => {
      STATE.filterType = b.dataset.tcgFlt;
      tcgPage();
    }));
    root.querySelectorAll('[data-tcg-deck]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.tcgDeck;
      const idx = SAVE.deck.indexOf(id);
      if (idx >= 0) {
        if (SAVE.deck.length > 3) SAVE.deck.splice(idx, 1);
      } else {
        if (SAVE.deck.length >= 5) SAVE.deck.shift();
        SAVE.deck.push(id);
      }
      persist();
      tcgPage();
    }));

    root.querySelectorAll('#tcg-new-battle').forEach(b => b.addEventListener('click', startBattle));
    if (STATE.battle && !STATE.battle.winner) {
      const B = STATE.battle;
      root.querySelector('#tcg-attach')?.addEventListener('click', () => {
        if (B.energyAttached || B.turn !== 'player') return;
        B.pTeam[B.pActive].energy++;
        B.energyAttached = true;
        B.log = `Attached ⚡ Energy to ${B.pTeam[B.pActive].card.name}.`;
        sfx('energy');
        tcgPage();
      });
      const doAtk = num => {
        const pl = B.pTeam[B.pActive], ai = B.aiTeam[B.aiActive];
        const cost = num === 1 ? pl.card.m1[1] : pl.card.m2[1];
        if (B.turn !== 'player' || pl.energy < cost) return;
        resolveAttack(pl, ai, num, true);
        if (!B.winner) {
          B.turn = 'ai';
          tcgPage();
          setTimeout(runAITurn, 620);
        } else {
          tcgPage();
        }
      };
      root.querySelector('#tcg-atk-1')?.addEventListener('click', () => doAtk(1));
      root.querySelector('#tcg-atk-2')?.addEventListener('click', () => doAtk(2));
      root.querySelectorAll('[data-tcg-sw]').forEach(b => b.addEventListener('click', () => {
        const idx = Number(b.dataset.tcgSw);
        if (B.turn !== 'player' || !B.pTeam[idx] || B.pTeam[idx].hp <= 0) return;
        B.pActive = idx;
        B.log = `Switched to ${B.pTeam[idx].card.name}!`;
        tcgPage();
      }));
    }
  };
})();
