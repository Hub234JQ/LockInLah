/* LockInLah — Duolingo-style Language Learning (100% Offline + Mobile & Desktop) */
(function () {
  const STORE_KEY = 'amlq-lang-v1';

  const DECKS = {
    ja: {
      id: 'ja', name: 'Japanese', sub: 'JLPT N5 Basics', locale: 'ja-JP', badge: 'JA',
      words: [
        { w: 'こんにちは', r: 'Konnichiwa', m: 'Hello / Good afternoon', ex: 'こんにちは、元気ですか？', cat: 'Greetings' },
        { w: 'ありがとう', r: 'Arigatou', m: 'Thank you', ex: '手伝ってくれてありがとう。', cat: 'Greetings' },
        { w: 'すみません', r: 'Sumimasen', m: 'Excuse me / Sorry', ex: 'すみません、駅はどこですか？', cat: 'Greetings' },
        { w: 'おはよう', r: 'Ohayou', m: 'Good morning', ex: 'おはよう！よく眠れた？', cat: 'Greetings' },
        { w: 'さようなら', r: 'Sayounara', m: 'Goodbye', ex: 'また明日、さようなら。', cat: 'Greetings' },
        { w: 'お願いします', r: 'Onegaishimasu', m: 'Please', ex: '水を一つお願いします。', cat: 'Greetings' },
        { w: '水', r: 'Mizu', m: 'Water', ex: '冷たい水が飲みたいです。', cat: 'Food' },
        { w: 'ご飯', r: 'Gohan', m: 'Rice / Meal', ex: '朝ご飯を食べました。', cat: 'Food' },
        { w: 'おいしい', r: 'Oishii', m: 'Delicious', ex: 'このラーメンはおいしい！', cat: 'Food' },
        { w: 'お茶', r: 'Ocha', m: 'Tea', ex: '温かいお茶を飲みます。', cat: 'Food' },
        { w: 'パン', r: 'Pan', m: 'Bread', ex: 'パン屋でパンを買った。', cat: 'Food' },
        { w: 'りんご', r: 'Ringo', m: 'Apple', ex: '赤いりんごが好きです。', cat: 'Food' },
        { w: '駅', r: 'Eki', m: 'Train station', ex: '次の駅で降ります。', cat: 'Travel' },
        { w: '電車', r: 'Densha', m: 'Train', ex: '電車が来ました。', cat: 'Travel' },
        { w: '右', r: 'Migi', m: 'Right', ex: '次の角を右に曲がってください。', cat: 'Travel' },
        { w: '左', r: 'Hidari', m: 'Left', ex: '左側にコンビニがあります。', cat: 'Travel' },
        { w: 'いくら', r: 'Ikura', m: 'How much?', ex: 'これはいくらですか？', cat: 'Travel' },
        { w: '空港', r: 'Kuukou', m: 'Airport', ex: 'バスで空港へ行きます。', cat: 'Travel' },
        { w: '食べる', r: 'Taberu', m: 'To eat', ex: '一緒にお昼を食べる？', cat: 'Daily' },
        { w: '飲む', r: 'Nomu', m: 'To drink', ex: 'コーヒーを飲みます。', cat: 'Daily' },
        { w: '行く', r: 'Iku', m: 'To go', ex: '明日、学校へ行きます。', cat: 'Daily' },
        { w: '見る', r: 'Miru', m: 'To see / watch', ex: 'アニメを見るのが好きです。', cat: 'Daily' },
        { w: '友達', r: 'Tomodachi', m: 'Friend', ex: '友達と遊びます。', cat: 'Daily' },
        { w: '勉強', r: 'Benkyou', m: 'Study', ex: '毎日日本語を勉強しています。', cat: 'Daily' }
      ]
    },
    ko: {
      id: 'ko', name: 'Korean', sub: 'TOPIK 1 Basics', locale: 'ko-KR', badge: 'KO',
      words: [
        { w: '안녕하세요', r: 'Annyeonghaseyo', m: 'Hello', ex: '안녕하세요, 반갑습니다!', cat: 'Greetings' },
        { w: '감사합니다', r: 'Gamsahamnida', m: 'Thank you', ex: '도와주셔서 감사합니다.', cat: 'Greetings' },
        { w: '죄송합니다', r: 'Joesonghamnida', m: 'I am sorry', ex: '늦어서 죄송합니다.', cat: 'Greetings' },
        { w: '네 / 아니요', r: 'Ne / Aniyo', m: 'Yes / No', ex: '네, 알겠습니다.', cat: 'Greetings' },
        { w: '잘 가요', r: 'Jal gayo', m: 'Goodbye', ex: '조심해서 잘 가요!', cat: 'Greetings' },
        { w: '주세요', r: 'Juseyo', m: 'Please give me', ex: '물 한 잔 주세요.', cat: 'Greetings' },
        { w: '물', r: 'Mul', m: 'Water', ex: '시원한 물 마실래요?', cat: 'Food' },
        { w: '밥', r: 'Bap', m: 'Rice / Meal', ex: '밥 먹었어요?', cat: 'Food' },
        { w: '맛있어요', r: 'Masisseoyo', m: 'It is delicious', ex: '김치찌개가 정말 맛있어요.', cat: 'Food' },
        { w: '커피', r: 'Keopi', m: 'Coffee', ex: '아이스 커피 한 잔 주세요.', cat: 'Food' },
        { w: '빵', r: 'Ppang', m: 'Bread', ex: '아침에 빵을 먹어요.', cat: 'Food' },
        { w: '과일', r: 'Gwail', m: 'Fruit', ex: '신선한 과일을 좋아해요.', cat: 'Food' },
        { w: '지하철', r: 'Jihacheol', m: 'Subway / MRT', ex: '지하철을 타고 가요.', cat: 'Travel' },
        { w: '어디', r: 'Eodi', m: 'Where', ex: '화장실이 어디예요?', cat: 'Travel' },
        { w: '얼마예요', r: 'Eolmayeyo', m: 'How much is it?', ex: '이거 얼마예요?', cat: 'Travel' },
        { w: '오른쪽', r: 'Oreunjjok', m: 'Right', ex: '오른쪽으로 가세요.', cat: 'Travel' },
        { w: '왼쪽', r: 'Oenjjok', m: 'Left', ex: '왼쪽에 카페가 있어요.', cat: 'Travel' },
        { w: '공항', r: 'Gonghang', m: 'Airport', ex: '공항까지 얼마나 걸려요?', cat: 'Travel' },
        { w: '먹다', r: 'Meokda', m: 'To eat', ex: '점심을 같이 먹어요.', cat: 'Daily' },
        { w: '가다', r: 'Gada', m: 'To go', ex: '집에 가고 싶어요.', cat: 'Daily' },
        { w: '보다', r: 'Boda', m: 'To watch / see', ex: '영화를 봐요.', cat: 'Daily' },
        { w: '친구', r: 'Chingu', m: 'Friend', ex: '친구랑 만날 거예요.', cat: 'Daily' },
        { w: '공부', r: 'Gongbu', m: 'Study', ex: '한국어 공부가 재미있어요.', cat: 'Daily' },
        { w: '사랑해요', r: 'Saranghaeyo', m: 'I love you', ex: '가족을 사랑해요.', cat: 'Daily' }
      ]
    },
    es: {
      id: 'es', name: 'Spanish', sub: 'A1 Everyday', locale: 'es-ES', badge: 'ES',
      words: [
        { w: 'Hola', r: 'OH-lah', m: 'Hello', ex: '¡Hola! ¿Cómo estás?', cat: 'Greetings' },
        { w: 'Gracias', r: 'GRAH-syahs', m: 'Thank you', ex: 'Muchas gracias por tu ayuda.', cat: 'Greetings' },
        { w: 'Por favor', r: 'por fah-VOR', m: 'Please', ex: 'Un café, por favor.', cat: 'Greetings' },
        { w: 'Lo siento', r: 'loh SYEN-toh', m: 'I am sorry', ex: 'Lo siento, llegué tarde.', cat: 'Greetings' },
        { w: 'Buenos días', r: 'BWEH-nohs DEE-ahs', m: 'Good morning', ex: '¡Buenos días a todos!', cat: 'Greetings' },
        { w: 'Hasta luego', r: 'AHS-tah LWEH-goh', m: 'See you later', ex: 'Nos vemos mañana, hasta luego.', cat: 'Greetings' },
        { w: 'Agua', r: 'AH-gwah', m: 'Water', ex: 'Quiero un vaso de agua.', cat: 'Food' },
        { w: 'Comida', r: 'koh-MEE-dah', m: 'Food / Meal', ex: 'La comida está lista.', cat: 'Food' },
        { w: 'Delicioso', r: 'deh-lee-SYOH-soh', m: 'Delicious', ex: 'Este plato está delicioso.', cat: 'Food' },
        { w: 'Pan', r: 'pahn', m: 'Bread', ex: 'Compré pan fresco hoy.', cat: 'Food' },
        { w: 'Café', r: 'kah-FEH', m: 'Coffee', ex: 'Tomo café por la mañana.', cat: 'Food' },
        { w: 'Manzana', r: 'mahn-SAH-nah', m: 'Apple', ex: 'Una manzana roja.', cat: 'Food' },
        { w: 'Estación', r: 'ehs-tah-SYOHN', m: 'Station', ex: 'La estación está cerca.', cat: 'Travel' },
        { w: 'Tren', r: 'trehn', m: 'Train', ex: 'El tren sale a las ocho.', cat: 'Travel' },
        { w: '¿Dónde?', r: 'DOHN-deh', m: 'Where?', ex: '¿Dónde está el baño?', cat: 'Travel' },
        { w: '¿Cuánto cuesta?', r: 'KWAHN-toh KWEHS-tah', m: 'How much does it cost?', ex: '¿Cuánto cuesta esto?', cat: 'Travel' },
        { w: 'Derecha', r: 'deh-REH-chah', m: 'Right', ex: 'Gira a la derecha.', cat: 'Travel' },
        { w: 'Izquierda', r: 'ees-KYEHR-dah', m: 'Left', ex: 'Está a la izquierda.', cat: 'Travel' },
        { w: 'Comer', r: 'koh-MEHR', m: 'To eat', ex: 'Vamos a comer juntos.', cat: 'Daily' },
        { w: 'Beber', r: 'beh-BEHR', m: 'To drink', ex: 'Necesito beber agua.', cat: 'Daily' },
        { w: 'Amigo', r: 'ah-MEE-goh', m: 'Friend', ex: 'Él es mi mejor amigo.', cat: 'Daily' },
        { w: 'Estudiar', r: 'ehs-too-DYAHR', m: 'To study', ex: 'Me gusta estudiar idiomas.', cat: 'Daily' },
        { w: 'Música', r: 'MOO-see-kah', m: 'Music', ex: 'Escucho música cada día.', cat: 'Daily' },
        { w: 'Tiempo', r: 'TYEHM-poh', m: 'Time / Weather', ex: 'Hace buen tiempo hoy.', cat: 'Daily' }
      ]
    }
  };

  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function loadSave() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      return {
        lang: raw.lang && DECKS[raw.lang] ? raw.lang : 'ja',
        xp: Number(raw.xp) || 0,
        streak: Number(raw.streak) || 0,
        lastDay: raw.lastDay || '',
        mastered: raw.mastered && typeof raw.mastered === 'object' ? raw.mastered : {},
        custom: raw.custom && typeof raw.custom === 'object' ? raw.custom : {},
        missed: raw.missed && typeof raw.missed === 'object' ? raw.missed : {}
      };
    } catch {
      return { lang: 'ja', xp: 0, streak: 0, lastDay: '', mastered: {}, custom: {}, missed: {} };
    }
  }

  let SAVE = loadSave();
  function persist() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(SAVE)); } catch {}
  }

  function awardXP(amount) {
    SAVE.xp += amount;
    const today = todayKey();
    if (SAVE.lastDay !== today) {
      const y = new Date(); y.setDate(y.getDate() - 1);
      const yKey = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
      SAVE.streak = SAVE.lastDay === yKey ? SAVE.streak + 1 : 1;
      SAVE.lastDay = today;
    }
    persist();
  }

  /* a streak only counts while the last lesson was today or yesterday */
  function streakNow() {
    const y = new Date(); y.setDate(y.getDate() - 1);
    const yKey = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
    return SAVE.lastDay === todayKey() || SAVE.lastDay === yKey ? SAVE.streak : 0;
  }

  function getWords(langId) {
    const base = DECKS[langId]?.words || [];
    const extra = Array.isArray(SAVE.custom[langId]) ? SAVE.custom[langId] : [];
    return [...base, ...extra];
  }

  function markMastered(langId, wordText) {
    const key = langId + ':' + wordText;
    SAVE.mastered[key] = (SAVE.mastered[key] || 0) + 1;
    delete SAVE.missed[key];
    persist();
  }

  function markMissed(langId, wordText) {
    SAVE.missed[langId + ':' + wordText] = 1;
    persist();
  }

  /* lesson order: words you got wrong, then words you have not learned, then the rest */
  function lessonOrder(list) {
    const rank = w => SAVE.missed[SAVE.lang + ':' + w.w] ? 0 : isMastered(SAVE.lang, w.w) ? 2 : 1;
    return shuffle(list).sort((a, b) => rank(a) - rank(b));
  }

  function isMastered(langId, wordText) {
    return (SAVE.mastered[langId + ':' + wordText] || 0) >= 2;
  }

  let audioCtx = null;
  function sfx(type) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const playTone = (freq, start, dur, wave, vol) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = wave || 'sine'; o.frequency.setValueAtTime(freq, now + start);
        g.gain.setValueAtTime(0.0001, now + start);
        g.gain.linearRampToValueAtTime(vol || 0.14, now + start + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0008, now + start + dur);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(now + start); o.stop(now + start + dur + 0.02);
      };
      if (type === 'ok') { playTone(523.25, 0, 0.14, 'triangle', 0.14); playTone(659.25, 0.08, 0.18, 'triangle', 0.15); }
      else if (type === 'bad') { playTone(210, 0, 0.14, 'sawtooth', 0.09); playTone(165, 0.09, 0.18, 'sawtooth', 0.08); }
      else if (type === 'win') { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, i * 0.09, 0.24, 'triangle', 0.15)); }
    } catch {}
  }

  function speak(text, locale, slow) {
    try {
      if (!('speechSynthesis' in window)) return false;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = locale || 'ja-JP';
      u.rate = slow ? 0.68 : 0.96;
      const voices = window.speechSynthesis.getVoices();
      const match = voices.find(v => v.lang && v.lang.toLowerCase().startsWith(u.lang.slice(0, 2).toLowerCase()));
      if (match) u.voice = match;
      window.speechSynthesis.speak(u);
      return true;
    } catch { return false; }
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  const STATE = {
    tab: 'lesson', // lesson | match | speak | deck
    cat: 'All',
    lesson: null,
    match: null,
    speakIdx: 0,
    speakMsg: '',
    listening: false,
    showAdd: false
  };

  function ensureStyle() {
    if (document.getElementById('lang-learn-css')) return;
    const st = document.createElement('style');
    st.id = 'lang-learn-css';
    st.textContent = `
      #ll-next-q{scroll-margin-bottom:90px}
      .ll-foot{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;padding-top:10px;border-top:1px solid var(--line)}
      @media(max-width:560px){.ll-foot{flex-direction:column;align-items:flex-start}} /* the round button sits on the right */
      @media(max-width:600px){.ll-topics{flex-wrap:nowrap!important;overflow-x:auto;scrollbar-width:none;justify-content:flex-start}.ll-topics::-webkit-scrollbar{display:none}.ll-topics .chip{flex:none}}
      .ll-prog{height:10px;border-radius:999px;background:color-mix(in srgb,var(--line) 65%,transparent);overflow:hidden}
      .ll-prog>i{display:block;height:100%;background:var(--ok);border-radius:999px;transition:width .3s ease}
      .ll-opt{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;text-align:left;padding:13px 15px;border-radius:14px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);font-size:15px;font-weight:600;cursor:pointer;transition:transform .12s ease,border-color .16s ease,background .16s ease}
      .ll-opt:hover:not(:disabled){border-color:var(--co);transform:translateY(-1px)}
      .ll-opt.ok{border-color:var(--ok);background:color-mix(in srgb,var(--ok) 18%,var(--bg));animation:llPop .24s ease}
      .ll-opt.bad{border-color:var(--no);background:color-mix(in srgb,var(--no) 18%,var(--bg));animation:llShake .26s ease}
      .ll-match-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
      .ll-tile{padding:14px 12px;border-radius:14px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);font-size:14.5px;font-weight:700;cursor:pointer;text-align:center;min-height:54px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;transition:all .15s ease}
      .ll-tile.sel{border-color:var(--co);background:color-mix(in srgb,var(--co) 16%,var(--bg));box-shadow:0 0 0 2px color-mix(in srgb,var(--co) 30%,transparent)}
      .ll-tile.done{opacity:.38;border-color:var(--ok);pointer-events:none;transform:scale(.96)}
      .ll-tile.err{border-color:var(--no);background:color-mix(in srgb,var(--no) 18%,var(--bg));animation:llShake .26s ease}
      @keyframes llPop{0%{transform:scale(.97)}55%{transform:scale(1.02)}100%{transform:scale(1)}}
      @keyframes llShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
      @media(max-width:560px){.ll-opt{padding:12px 13px;font-size:14px}.ll-tile{padding:11px 8px;font-size:13.5px}}
    `;
    document.head.appendChild(st);
  }

  function startLesson(only) {
    const words = getWords(SAVE.lang);
    const pool = STATE.cat === 'All' ? words : words.filter(w => w.cat === STATE.cat);
    const picked = Array.isArray(only) && only.length ? shuffle(only) : shuffle(lessonOrder(pool.length >= 4 ? pool : words).slice(0, 6));
    const qs = picked.map((item, idx) => {
      const mode = idx % 3 === 1 ? 'listen' : (idx % 3 === 2 ? 'reverse' : 'mcq');
      const distractors = shuffle(words.filter(x => x.w !== item.w)).slice(0, 3);
      const opts = shuffle([item, ...distractors]);
      return { item, mode, opts };
    });
    STATE.lesson = { qs, i: 0, hearts: 5, score: 0, picked: null, done: false, wrong: [] };
    window.langPage();
    if (qs[0]?.mode === 'listen') speak(qs[0].item.w, DECKS[SAVE.lang].locale, false);
  }

  function startMatch() {
    const words = getWords(SAVE.lang);
    const pool = STATE.cat === 'All' ? words : words.filter(w => w.cat === STATE.cat);
    const picked = shuffle(pool.length >= 4 ? pool : words).slice(0, 5);
    STATE.match = {
      left: shuffle(picked.map((p, idx) => ({ id: idx, text: p.w, sub: p.r }))),
      right: shuffle(picked.map((p, idx) => ({ id: idx, text: p.m }))),
      selL: null,
      selR: null,
      matched: new Set(),
      errPair: null,
      mistakes: 0,
      done: false
    };
    window.langPage();
  }

  function startVoiceCheck(targetWord) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      STATE.speakMsg = 'Speech recognition is not supported on this browser — use the speaker button to shadow out loud.';
      window.langPage();
      return;
    }
    try {
      const rec = new SR();
      rec.lang = DECKS[SAVE.lang].locale;
      rec.interimResults = false;
      rec.maxAlternatives = 3;
      STATE.listening = true;
      STATE.speakMsg = 'Listening... speak now!';
      window.langPage();
      rec.onresult = ev => {
        STATE.listening = false;
        const transcripts = [];
        for (let i = 0; i < ev.results[0].length; i++) transcripts.push(ev.results[0][i].transcript.trim());
        const heard = transcripts[0] || '';
        const norm = s => s.toLowerCase().replace(/[\s?!.,¡¿]/g, '');
        const ok = transcripts.some(t => norm(t) === norm(targetWord.w) || norm(t) === norm(targetWord.r) || norm(t).includes(norm(targetWord.w)));
        if (ok) {
          sfx('ok');
          awardXP(10);
          markMastered(SAVE.lang, targetWord.w);
          STATE.speakMsg = `Great pronunciation! Heard: "${heard}" (+10 XP)`;
        } else {
          sfx('bad');
          STATE.speakMsg = `Heard: "${heard || '—'}" · Try listening once more and repeat.`;
        }
        window.langPage();
      };
      rec.onerror = () => {
        STATE.listening = false;
        STATE.speakMsg = 'Could not hear clearly — check mic permission and try again.';
        window.langPage();
      };
      rec.onend = () => {
        if (STATE.listening) { STATE.listening = false; window.langPage(); }
      };
      rec.start();
    } catch {
      STATE.listening = false;
      STATE.speakMsg = 'Mic unavailable right now.';
      window.langPage();
    }
  }

  window.langPage = function langPage() {
    ensureStyle();
    if (typeof setAppView === 'function') setAppView('lang'); else if (typeof VIEW !== 'undefined') VIEW = 'lang';
    const root = document.getElementById('app');
    if (!root) return;

    const deck = DECKS[SAVE.lang];
    const words = getWords(SAVE.lang);
    const masteredCount = words.filter(w => isMastered(SAVE.lang, w.w)).length;
    const pct = words.length ? Math.round((masteredCount / words.length) * 100) : 0;
    const level = Math.floor(SAVE.xp / 100) + 1;
    const cats = ['All', ...Array.from(new Set(words.map(w => w.cat || 'Custom')))];

    /* the same topic choice for Lesson, Match and Speak */
    const topicHTML = `<div class="chips ll-topics" role="group" aria-label="Topic">
              ${cats.map(c => `<button type="button" class="chip${STATE.cat === c ? ' on' : ''}" data-ll-cat="${esc(c)}" aria-pressed="${STATE.cat === c}">${esc(c)}</button>`).join('')}
            </div>`;
    const talk = STATE.cat === 'All' ? words : words.filter(w => (w.cat || 'Custom') === STATE.cat);

    let bodyHTML = '';

    if (STATE.tab === 'lesson') {
      if (!STATE.lesson) {
        bodyHTML = `
          <section class="card" style="padding:20px;display:grid;gap:14px">
            <div>
              <h3 style="margin:0 0 4px">${esc(deck.name)} lesson</h3>
              <p class="mut" style="margin:0;font-size:14px">6 questions. Words you got wrong come back first.</p>
            </div>
            ${topicHTML}
            <button type="button" class="btn" id="ll-start-lesson" style="justify-self:start;min-height:44px;padding:8px 22px">Start</button>
            <div>
              <div class="row" style="justify-content:space-between;font-size:12.5px;margin-bottom:6px">
                <span class="mut">${masteredCount} of ${words.length} words learned</span>
                <b>${pct}%</b>
              </div>
              <div class="ll-prog"><i style="width:${pct}%"></i></div>
            </div>
          </section>`;
      } else if (STATE.lesson.done) {
        const L = STATE.lesson;
        const perfect = L.score === L.qs.length;
        bodyHTML = `
          <section class="card" style="padding:24px;text-align:center;display:grid;gap:12px;justify-items:center">
            <div style="font-size:42px;line-height:1">${L.hearts > 0 ? (perfect ? '🏆' : '✨') : '💪'}</div>
            <h3 style="margin:0">${L.hearts > 0 ? (perfect ? 'All correct!' : 'Lesson done') : 'Out of hearts, good try'}</h3>
            <p class="mut" style="margin:0"><b>${L.score} of ${L.i + 1}</b> right · ${SAVE.xp} XP · ${streakNow()} day streak</p>
            ${L.wrong.length ? `<div style="width:100%;text-align:left"><p class="mut" style="margin:0 0 4px;font-size:14px">Look at these again</p>${L.wrong.map((w, i) => `<button type="button" class="ll-opt" data-ll-again="${i}" style="margin-top:6px"><span><b>${esc(w.w)}</b> <span class="mut" style="font-weight:500">${esc(w.r)}</span><span style="display:block;font-size:14px;font-weight:500">${esc(w.m)}</span></span><span aria-hidden="true">🔊</span></button>`).join('')}</div>` : ''}
            <div class="row" style="gap:8px;flex-wrap:wrap;justify-content:center;margin-top:4px">
              ${L.wrong.length ? '<button type="button" class="btn" id="ll-redo">Practise these</button>' : ''}
              <button type="button" class="btn${L.wrong.length ? ' alt' : ''}" id="ll-start-lesson">New lesson</button>
              <button type="button" class="btn alt" id="ll-exit-lesson">Back</button>
            </div>
          </section>`;
      } else {
        const L = STATE.lesson;
        const q = L.qs[L.i];
        const progPct = Math.round(((L.i + (L.picked !== null ? 1 : 0)) / L.qs.length) * 100);
        const promptTitle = q.mode === 'listen'
          ? 'Listen and choose the meaning'
          : q.mode === 'reverse'
            ? `How do you say "${q.item.m}"?`
            : 'Choose the correct meaning';
        bodyHTML = `
          <section class="card" style="padding:18px;display:grid;gap:14px">
            <div class="row" style="align-items:center;gap:10px">
              <button type="button" class="btn alt" id="ll-exit-lesson" style="min-height:34px;padding:4px 10px">✕</button>
              <div class="ll-prog" style="flex:1"><i style="width:${progPct}%"></i></div>
              <span style="font-size:13px;font-weight:700;color:var(--no)">${'♥'.repeat(L.hearts)}${'♡'.repeat(Math.max(0, 5 - L.hearts))}</span>
            </div>
            <p class="mut" style="margin:0;font-size:12.5px;text-transform:uppercase;letter-spacing:.04em">${esc(promptTitle)}</p>
            ${q.mode === 'listen' ? `
              <div class="row" style="gap:10px;align-items:center;justify-content:center;padding:12px 0">
                <button type="button" class="btn" id="ll-play-q" style="min-height:48px;padding:10px 20px;font-size:15px">🔊 Listen</button>
                <button type="button" class="btn alt" id="ll-play-slow" style="min-height:48px;padding:10px 14px">🐢 Slow</button>
              </div>
            ` : q.mode === 'mcq' ? `
              <div style="padding:14px;border-radius:14px;background:color-mix(in srgb,var(--co) 10%,var(--bg));border:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:12px">
                <div>
                  <div style="font-size:26px;font-weight:800;line-height:1.2">${esc(q.item.w)}</div>
                  <div class="mut" style="font-size:13px;margin-top:2px">${esc(q.item.r)}</div>
                </div>
                <button type="button" class="btn alt" id="ll-play-q" style="min-height:40px;padding:6px 12px" title="Listen">🔊</button>
              </div>
            ` : `
              <div style="padding:14px;border-radius:14px;background:color-mix(in srgb,var(--co) 10%,var(--bg));border:1px solid var(--line)">
                <div style="font-size:22px;font-weight:800">${esc(q.item.m)}</div>
                <div class="mut" style="font-size:12.5px;margin-top:2px">${esc(q.item.cat)}</div>
              </div>
            `}
            <div style="display:grid;gap:9px">
              ${q.opts.map((opt, idx) => {
                const isCorrect = opt.w === q.item.w;
                let cls = 'll-opt';
                if (L.picked !== null) {
                  if (isCorrect) cls += ' ok';
                  else if (L.picked === idx) cls += ' bad';
                }
                const mainLabel = q.mode === 'reverse' ? opt.w : opt.m;
                const subLabel = q.mode === 'reverse' ? opt.r : '';
                return `<button type="button" class="${cls}" data-ll-opt="${idx}"${L.picked !== null ? ' disabled' : ''}>
                  <span>${esc(mainLabel)}${subLabel ? `<span class="mut" style="display:block;font-size:12px;font-weight:500">${esc(subLabel)}</span>` : ''}</span>
                  <span class="mut" style="font-size:12px">${idx + 1}</span>
                </button>`;
              }).join('')}
            </div>
            ${L.picked !== null ? `
              <div class="ll-foot">
                <div style="font-size:15px">
                  <b>${esc(q.item.w)}</b> (${esc(q.item.r)}) — ${esc(q.item.m)}
                  ${q.item.ex ? `<div class="mut" style="font-size:14px;margin-top:2px">${esc(q.item.ex)}</div>` : ''}
                </div>
                <button type="button" class="btn" id="ll-next-q">${L.i + 1 >= L.qs.length || L.hearts <= 0 ? 'Finish' : 'Continue'}</button>
              </div>
            ` : ''}
          </section>`;
      }
    } else if (STATE.tab === 'match') {
      if (!STATE.match) {
        startMatch();
        return;
      }
      const M = STATE.match;
      bodyHTML = `
        <section class="card" style="padding:18px;display:grid;gap:14px">
          <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <div>
              <h3 style="margin:0">Match the pairs</h3>
              <p class="mut" style="margin:0;font-size:12.5px">Tap a word, then its meaning.</p>
            </div>
            <button type="button" class="btn alt" id="ll-new-match" style="min-height:36px;padding:6px 12px">New set</button>
          </div>
          ${topicHTML}
          ${M.done ? `
            <div style="text-align:center;padding:18px 8px;display:grid;gap:10px;justify-items:center">
              <div style="font-size:36px">🎉</div>
              <h3 style="margin:0">All matched</h3>
              <p class="mut" style="margin:0">${M.mistakes} mistake${M.mistakes === 1 ? '' : 's'} · +15 XP</p>
              <button type="button" class="btn" id="ll-new-match">New set</button>
            </div>
          ` : `
            <div class="ll-match-grid">
              <div style="display:grid;gap:9px">
                ${M.left.map((it, idx) => {
                  const done = M.matched.has(it.id);
                  const sel = M.selL === idx;
                  const err = M.errPair && M.errPair[0] === idx;
                  return `<button type="button" class="ll-tile${done ? ' done' : ''}${sel ? ' sel' : ''}${err ? ' err' : ''}" data-ll-ml="${idx}">
                    <span>${esc(it.text)}</span>
                    <span class="mut" style="font-size:11.5px;font-weight:500">${esc(it.sub)}</span>
                  </button>`;
                }).join('')}
              </div>
              <div style="display:grid;gap:9px">
                ${M.right.map((it, idx) => {
                  const done = M.matched.has(it.id);
                  const sel = M.selR === idx;
                  const err = M.errPair && M.errPair[1] === idx;
                  return `<button type="button" class="ll-tile${done ? ' done' : ''}${sel ? ' sel' : ''}${err ? ' err' : ''}" data-ll-mr="${idx}">
                    <span>${esc(it.text)}</span>
                  </button>`;
                }).join('')}
              </div>
            </div>
          `}
        </section>`;
    } else if (STATE.tab === 'speak') {
      const idx = ((STATE.speakIdx % talk.length) + talk.length) % talk.length;
      const w = talk[idx];
      bodyHTML = `
        <section class="card" style="padding:20px;display:grid;gap:14px;text-align:center">
          ${topicHTML}
          <div class="row" style="justify-content:space-between;align-items:center">
            <span class="mut" style="font-size:12.5px">Word ${idx + 1} of ${talk.length}</span>
            <span class="mut" style="font-size:12.5px">${isMastered(SAVE.lang, w.w) ? '✓ Learned' : 'Still learning'}</span>
          </div>
          <div style="padding:18px 12px;border-radius:16px;background:color-mix(in srgb,var(--co) 10%,var(--bg));border:1px solid var(--line)">
            <div style="font-size:32px;font-weight:800;line-height:1.25">${esc(w.w)}</div>
            <div style="font-size:15px;color:var(--co);font-weight:600;margin-top:4px">${esc(w.r)}</div>
            <div style="font-size:16px;font-weight:600;margin-top:8px">${esc(w.m)}</div>
            ${w.ex ? `<div class="mut" style="font-size:13px;margin-top:8px">${esc(w.ex)}</div>` : ''}
          </div>
          <div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn alt" id="ll-sp-listen">🔊 Listen</button>
            <button type="button" class="btn alt" id="ll-sp-slow">🐢 Slow</button>
            <button type="button" class="btn" id="ll-sp-mic"${STATE.listening ? ' disabled' : ''}>${STATE.listening ? '🎙 Listening...' : '🎙 Speak'}</button>
          </div>
          ${STATE.speakMsg ? `<p style="margin:0;font-size:13px;font-weight:600;color:var(--co)">${esc(STATE.speakMsg)}</p>` : ''}
          <div class="row" style="justify-content:space-between;margin-top:4px">
            <button type="button" class="btn alt" id="ll-sp-prev">Previous</button>
            <button type="button" class="btn alt" id="ll-sp-next">Next</button>
          </div>
        </section>`;
    } else {
      bodyHTML = `
        <section class="card" style="padding:16px;display:grid;gap:12px">
          <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <div>
              <h3 style="margin:0">${words.length} ${esc(deck.name)} words</h3>
              <p class="mut" style="margin:0;font-size:12.5px">Tap a word to hear it.</p>
            </div>
            <button type="button" class="btn" id="ll-toggle-add" style="min-height:36px;padding:6px 12px">${STATE.showAdd ? 'Close' : '+ Add word'}</button>
          </div>
          ${STATE.showAdd ? `
            <form id="ll-add-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--bg)">
              <input name="w" required placeholder="Word / Phrase" style="min-height:38px;padding:6px 10px;border-radius:9px;border:1px solid var(--line);background:var(--card);color:var(--ink)">
              <input name="r" placeholder="Romanization / Hint" style="min-height:38px;padding:6px 10px;border-radius:9px;border:1px solid var(--line);background:var(--card);color:var(--ink)">
              <input name="m" required placeholder="English meaning" style="min-height:38px;padding:6px 10px;border-radius:9px;border:1px solid var(--line);background:var(--card);color:var(--ink)">
              <button type="submit" class="btn" style="min-height:38px">Save</button>
            </form>
          ` : ''}
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:9px">
            ${words.map((w, idx) => `
              <button type="button" class="ll-opt" data-ll-say="${idx}" style="padding:11px 12px;align-items:flex-start">
                <div>
                  <div style="font-size:16px;font-weight:800">${esc(w.w)}</div>
                  <div class="mut" style="font-size:11.5px;font-weight:500">${esc(w.r)}</div>
                  <div style="font-size:13px;margin-top:3px">${esc(w.m)}</div>
                </div>
                <span style="font-size:12px;color:${isMastered(SAVE.lang, w.w) ? 'var(--ok)' : 'var(--mut)'}">${isMastered(SAVE.lang, w.w) ? '✓' : '🔊'}</span>
              </button>
            `).join('')}
          </div>
        </section>`;
    }

    root.innerHTML = `<div class="gm-page" style="max-width:920px;margin:0 auto;display:grid;gap:14px">
      <header class="dashboard-head gm-head">
        <div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap">
          <button type="button" class="backbtn" data-a="fun-overview" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <div>
            <h2 style="margin:0">Languages</h2>
            <p class="mut" style="margin:0;font-size:12.5px">Japanese, Korean and Spanish. Works offline.</p>
          </div>
        </div>
      </header>

      <div class="set-tabs" style="margin-bottom:0">
          ${Object.values(DECKS).map(d => `<button type="button" class="chip${SAVE.lang === d.id ? ' on' : ''}" data-ll-lang="${d.id}">${esc(d.name)}</button>`).join('')}
      </div>
      <div class="row" style="justify-content:space-between;align-items:center;gap:8px 16px;flex-wrap:wrap">
        <div class="chips">
          <button type="button" class="chip${STATE.tab === 'lesson' ? ' on' : ''}" data-ll-tab="lesson">Lesson</button>
          <button type="button" class="chip${STATE.tab === 'match' ? ' on' : ''}" data-ll-tab="match">Match</button>
          <button type="button" class="chip${STATE.tab === 'speak' ? ' on' : ''}" data-ll-tab="speak">Speak</button>
          <button type="button" class="chip${STATE.tab === 'deck' ? ' on' : ''}" data-ll-tab="deck">Words</button>
        </div>
        <span class="mut" style="font-size:14px">${streakNow()} day streak · ${SAVE.xp} XP · Level ${level}</span>
      </div>

      ${bodyHTML}
    </div>`;

    const tOn = root.querySelector('.ll-topics .on'); /* keep the chosen topic in view */
    if (tOn) { const row = tOn.parentElement, a = tOn.getBoundingClientRect(), r = row.getBoundingClientRect(); if (a.right > r.right || a.left < r.left) row.scrollLeft += a.right - r.right; }

    root.querySelectorAll('[data-ll-lang]').forEach(b => b.addEventListener('click', () => {
      SAVE.lang = b.dataset.llLang;
      persist();
      STATE.lesson = null; STATE.match = null; STATE.cat = 'All'; STATE.speakIdx = 0; STATE.speakMsg = '';
      langPage();
    }));

    root.querySelectorAll('[data-ll-tab]').forEach(b => b.addEventListener('click', () => {
      STATE.tab = b.dataset.llTab;
      if (STATE.tab === 'match' && !STATE.match) { startMatch(); return; }
      langPage();
    }));

    root.querySelectorAll('[data-ll-cat]').forEach(b => b.addEventListener('click', () => {
      STATE.cat = b.dataset.llCat;
      STATE.speakIdx = 0; STATE.speakMsg = ''; STATE.match = null;
      if (STATE.tab === 'match') { startMatch(); return; }
      langPage();
    }));

    root.querySelector('#ll-start-lesson')?.addEventListener('click', () => startLesson());
    root.querySelector('#ll-redo')?.addEventListener('click', () => startLesson(STATE.lesson.wrong));
    root.querySelectorAll('[data-ll-again]').forEach(b => b.addEventListener('click', () => speak(STATE.lesson.wrong[Number(b.dataset.llAgain)].w, deck.locale, false)));
    root.querySelector('#ll-exit-lesson')?.addEventListener('click', () => { STATE.lesson = null; langPage(); });

    if (STATE.lesson && !STATE.lesson.done) {
      const L = STATE.lesson, q = L.qs[L.i];
      root.querySelector('#ll-play-q')?.addEventListener('click', () => speak(q.item.w, deck.locale, false));
      root.querySelector('#ll-play-slow')?.addEventListener('click', () => speak(q.item.w, deck.locale, true));
      root.querySelectorAll('[data-ll-opt]').forEach(b => b.addEventListener('click', () => {
        if (L.picked !== null) return;
        const idx = Number(b.dataset.llOpt);
        L.picked = idx;
        if (q.opts[idx].w === q.item.w) {
          L.score++;
          sfx('ok');
          markMastered(SAVE.lang, q.item.w);
        } else {
          L.hearts = Math.max(0, L.hearts - 1);
          if (!L.wrong.includes(q.item)) L.wrong.push(q.item);
          markMissed(SAVE.lang, q.item.w);
          sfx('bad');
        }
        speak(q.item.w, deck.locale, false);
        langPage();
      }));
      root.querySelector('#ll-next-q')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    root.querySelector('#ll-next-q')?.addEventListener('click', () => {
        if (L.i + 1 >= L.qs.length || L.hearts <= 0) {
          L.done = true;
          if (L.hearts > 0) { awardXP(15 + L.score * 2); sfx('win'); }
          langPage();
        } else {
          L.i++; L.picked = null;
          langPage();
          if (L.qs[L.i].mode === 'listen') speak(L.qs[L.i].item.w, deck.locale, false);
        }
      });
    }

    root.querySelector('#ll-new-match')?.addEventListener('click', startMatch);
    if (STATE.match && !STATE.match.done) {
      const M = STATE.match;
      const checkPair = () => {
        if (M.selL === null || M.selR === null) return;
        const lItem = M.left[M.selL], rItem = M.right[M.selR];
        if (lItem.id === rItem.id) {
          M.matched.add(lItem.id);
          sfx('ok');
          speak(lItem.text, deck.locale, false);
          markMastered(SAVE.lang, lItem.text);
          M.selL = null; M.selR = null; M.errPair = null;
          if (M.matched.size >= M.left.length) {
            M.done = true;
            awardXP(15);
            sfx('win');
          }
          langPage();
        } else {
          M.mistakes++;
          M.errPair = [M.selL, M.selR];
          sfx('bad');
          langPage();
          setTimeout(() => {
            if (STATE.match === M) { M.selL = null; M.selR = null; M.errPair = null; langPage(); }
          }, 420);
        }
      };
      root.querySelectorAll('[data-ll-ml]').forEach(b => b.addEventListener('click', () => {
        M.selL = Number(b.dataset.llMl);
        speak(M.left[M.selL].text, deck.locale, false);
        checkPair();
        if (M.selR === null) langPage();
      }));
      root.querySelectorAll('[data-ll-mr]').forEach(b => b.addEventListener('click', () => {
        M.selR = Number(b.dataset.llMr);
        checkPair();
        if (M.selL === null) langPage();
      }));
    }

    if (STATE.tab === 'speak') {
      const idx = ((STATE.speakIdx % talk.length) + talk.length) % talk.length;
      const w = talk[idx];
      root.querySelector('#ll-sp-listen')?.addEventListener('click', () => speak(w.w, deck.locale, false));
      root.querySelector('#ll-sp-slow')?.addEventListener('click', () => speak(w.w, deck.locale, true));
      root.querySelector('#ll-sp-mic')?.addEventListener('click', () => startVoiceCheck(w));
      root.querySelector('#ll-sp-prev')?.addEventListener('click', () => { STATE.speakIdx = (idx - 1 + talk.length) % talk.length; STATE.speakMsg = ''; langPage(); });
      root.querySelector('#ll-sp-next')?.addEventListener('click', () => { STATE.speakIdx = (idx + 1) % talk.length; STATE.speakMsg = ''; langPage(); });
    }

    root.querySelector('#ll-toggle-add')?.addEventListener('click', () => { STATE.showAdd = !STATE.showAdd; langPage(); });
    root.querySelector('#ll-add-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const w = String(fd.get('w') || '').trim();
      const r = String(fd.get('r') || '').trim();
      const m = String(fd.get('m') || '').trim();
      if (!w || !m) return;
      if (!Array.isArray(SAVE.custom[SAVE.lang])) SAVE.custom[SAVE.lang] = [];
      SAVE.custom[SAVE.lang].unshift({ w, r, m, ex: '', cat: 'Custom' });
      persist();
      STATE.showAdd = false;
      langPage();
    });
    root.querySelectorAll('[data-ll-say]').forEach(b => b.addEventListener('click', () => {
      const w = words[Number(b.dataset.llSay)];
      if (w) speak(w.w, deck.locale, false);
    }));
  };
  /* changed on your other device or in another tab: read it again, so this page never saves an old copy over it */
  addEventListener('lil-sync', e => { if (e.detail.includes(STORE_KEY)) SAVE = loadSave(); });
  addEventListener('lil-sync-draw', e => { if (e.detail.view === 'lang' && e.detail.keys.includes(STORE_KEY)) window.langPage(); });
})();
