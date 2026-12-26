/* LockInLah — Languages page: a path of short lessons, practice, your words and your progress. Works offline. */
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
  /* more words and short sentences: word/reading/meaning, and tokens|split by bars/reading/meaning */
  const MORE = {
    ja: {
      Numbers: '一/Ichi/One;二/Ni/Two;三/San/Three;四/Yon/Four;五/Go/Five;十/Juu/Ten',
      People: '母/Haha/My mother;父/Chichi/My father;兄/Ani/My older brother;妹/Imouto/My younger sister;先生/Sensei/Teacher;学生/Gakusei/Student',
      Time: '今日/Kyou/Today;明日/Ashita/Tomorrow;昨日/Kinou/Yesterday;今/Ima/Now;朝/Asa/Morning;夜/Yoru/Night',
      Feelings: '大きい/Ookii/Big;小さい/Chiisai/Small;暑い/Atsui/Hot weather;寒い/Samui/Cold weather;楽しい/Tanoshii/Fun;疲れた/Tsukareta/Tired'
    },
    ko: {
      Numbers: '하나/Hana/One;둘/Dul/Two;셋/Set/Three;넷/Net/Four;다섯/Daseot/Five;열/Yeol/Ten',
      People: '어머니/Eomeoni/Mother;아버지/Abeoji/Father;동생/Dongsaeng/Younger brother or sister;가족/Gajok/Family;선생님/Seonsaengnim/Teacher;학생/Haksaeng/Student',
      Time: '오늘/Oneul/Today;내일/Naeil/Tomorrow;어제/Eoje/Yesterday;지금/Jigeum/Now;아침/Achim/Morning;밤/Bam/Night',
      Feelings: '커요/Keoyo/It is big;작아요/Jagayo/It is small;더워요/Deowoyo/It is hot;추워요/Chuwoyo/It is cold;재미있어요/Jaemiisseoyo/It is fun;피곤해요/Pigonhaeyo/I am tired'
    },
    es: {
      Numbers: 'Uno/OO-noh/One;Dos/dohs/Two;Tres/trehs/Three;Cuatro/KWAH-troh/Four;Cinco/SEEN-koh/Five;Diez/dyehs/Ten',
      People: 'Madre/MAH-dreh/Mother;Padre/PAH-dreh/Father;Hermano/ehr-MAH-noh/Brother;Hermana/ehr-MAH-nah/Sister;Profesor/proh-feh-SOHR/Teacher;Estudiante/ehs-too-DYAHN-teh/Student',
      Time: 'Hoy/oy/Today;Mañana/mah-NYAH-nah/Tomorrow;Ayer/ah-YEHR/Yesterday;Ahora/ah-OH-rah/Now;Semana/seh-MAH-nah/Week;Noche/NOH-cheh/Night',
      Feelings: 'Grande/GRAHN-deh/Big;Pequeño/peh-KEH-nyoh/Small;Caliente/kah-LYEHN-teh/Hot;Frío/FREE-oh/Cold;Feliz/feh-LEES/Happy;Cansado/kahn-SAH-doh/Tired'
    }
  };
  const SAYS = {
    ja: {
      Greetings: 'みなさん|こんにちは/Minasan konnichiwa/Hello, everyone;どうも|ありがとう/Doumo arigatou/Thank you very much;水|を|お願いします/Mizu o onegaishimasu/Water, please;また|明日/Mata ashita/See you tomorrow',
      Food: '水|を|飲みます/Mizu o nomimasu/I drink water;パン|を|食べます/Pan o tabemasu/I eat bread;この|りんご|は|おいしい|です/Kono ringo wa oishii desu/This apple is delicious;お茶|が|好き|です/Ocha ga suki desu/I like tea',
      Numbers: 'りんご|を|三つ|ください/Ringo o mittsu kudasai/Three apples, please;コーヒー|を|二つ|ください/Koohii o futatsu kudasai/Two coffees, please;今|五時|です/Ima goji desu/It is five o’clock now;学生|が|十人|います/Gakusei ga juunin imasu/There are ten students',
      Travel: '駅|は|どこ|です|か/Eki wa doko desu ka/Where is the station?;空港|へ|行きます/Kuukou e ikimasu/I am going to the airport;これ|は|いくら|です|か/Kore wa ikura desu ka/How much is this?;右|に|曲がって|ください/Migi ni magatte kudasai/Please turn right',
      People: '私|は|学生|です/Watashi wa gakusei desu/I am a student;母|は|先生|です/Haha wa sensei desu/My mother is a teacher;妹|が|います/Imouto ga imasu/I have a younger sister;父|は|会社|に|います/Chichi wa kaisha ni imasu/My father is at the office',
      Daily: '友達|と|映画|を|見ます/Tomodachi to eiga o mimasu/I watch a movie with a friend;学校|へ|行きます/Gakkou e ikimasu/I go to school;毎日|日本語|を|勉強します/Mainichi nihongo o benkyou shimasu/I study Japanese every day;コーヒー|を|飲みたい|です/Koohii o nomitai desu/I want to drink coffee',
      Time: '明日|行きます/Ashita ikimasu/I will go tomorrow;昨日|は|寒かった|です/Kinou wa samukatta desu/Yesterday was cold;今|何時|です|か/Ima nanji desu ka/What time is it now?;朝|コーヒー|を|飲みます/Asa koohii o nomimasu/I drink coffee in the morning',
      Feelings: '今日|は|暑い|です/Kyou wa atsui desu/It is hot today;とても|楽しい|です/Totemo tanoshii desu/It is very fun;少し|疲れました/Sukoshi tsukaremashita/I am a little tired;この|犬|は|小さい|です/Kono inu wa chiisai desu/This dog is small'
    },
    ko: {
      Greetings: '여러분|안녕하세요/Yeoreobun annyeonghaseyo/Hello, everyone;정말|감사합니다/Jeongmal gamsahamnida/Thank you very much;물|주세요/Mul juseyo/Water, please;내일|봐요/Naeil bwayo/See you tomorrow',
      Food: '물을|마셔요/Mureul masyeoyo/I drink water;빵을|먹어요/Ppangeul meogeoyo/I eat bread;이|커피|정말|맛있어요/I keopi jeongmal masisseoyo/This coffee is really delicious;과일을|좋아해요/Gwaireul joahaeyo/I like fruit',
      Numbers: '커피|두|잔|주세요/Keopi du jan juseyo/Two coffees, please;사과|세|개|주세요/Sagwa se gae juseyo/Three apples, please;지금|다섯|시예요/Jigeum daseot siyeyo/It is five o’clock now;학생이|열|명|있어요/Haksaengi yeol myeong isseoyo/There are ten students',
      Travel: '지하철역이|어디예요/Jihacheollyeogi eodiyeyo/Where is the subway station?;공항에|가요/Gonghange gayo/I am going to the airport;이거|얼마예요/Igeo eolmayeyo/How much is this?;오른쪽으로|가세요/Oreunjjogeuro gaseyo/Please go right',
      People: '저는|학생이에요/Jeoneun haksaengieyo/I am a student;어머니는|선생님이에요/Eomeonineun seonsaengnimieyo/My mother is a teacher;동생이|있어요/Dongsaengi isseoyo/I have a younger brother or sister;우리|가족이에요/Uri gajogieyo/This is my family',
      Daily: '친구하고|영화를|봐요/Chinguhago yeonghwareul bwayo/I watch a movie with a friend;학교에|가요/Hakgyoe gayo/I go to school;매일|한국어를|공부해요/Maeil hangugeoreul gongbuhaeyo/I study Korean every day;커피를|마시고|싶어요/Keopireul masigo sipeoyo/I want to drink coffee',
      Time: '내일|갈|거예요/Naeil gal geoyeyo/I will go tomorrow;어제는|추웠어요/Eojeneun chuwosseoyo/Yesterday was cold;지금|몇|시예요/Jigeum myeot siyeyo/What time is it now?;아침에|커피를|마셔요/Achime keopireul masyeoyo/I drink coffee in the morning',
      Feelings: '오늘|너무|더워요/Oneul neomu deowoyo/It is too hot today;정말|재미있어요/Jeongmal jaemiisseoyo/It is really fun;조금|피곤해요/Jogeum pigonhaeyo/I am a little tired;이|가방은|작아요/I gabangeun jagayo/This bag is small'
    },
    es: {
      Greetings: 'Hola,|buenos|días//Hello, good morning;Muchas|gracias//Thank you very much;Agua,|por|favor//Water, please;Hasta|mañana//See you tomorrow',
      Food: 'Yo|bebo|agua//I drink water;Yo|como|pan//I eat bread;Esta|manzana|es|deliciosa//This apple is delicious;Me|gusta|el|café//I like coffee',
      Numbers: 'Tres|manzanas,|por|favor//Three apples, please;Dos|cafés,|por|favor//Two coffees, please;Son|las|cinco//It is five o’clock;Hay|diez|estudiantes//There are ten students',
      Travel: '¿Dónde|está|la|estación?//Where is the station?;Voy|al|aeropuerto//I am going to the airport;¿Cuánto|cuesta|esto?//How much does this cost?;Gira|a|la|derecha//Turn right',
      People: 'Yo|soy|estudiante//I am a student;Mi|madre|es|profesora//My mother is a teacher;Tengo|una|hermana//I have a sister;Mi|padre|está|en|casa//My father is at home',
      Daily: 'Veo|una|película|con|mi|amigo//I watch a movie with my friend;Voy|a|la|escuela//I go to school;Estudio|español|cada|día//I study Spanish every day;Quiero|beber|café//I want to drink coffee',
      Time: 'Voy|mañana//I am going tomorrow;Ayer|hizo|frío//Yesterday was cold;¿Qué|hora|es|ahora?//What time is it now?;Bebo|café|por|la|mañana//I drink coffee in the morning',
      Feelings: 'Hoy|hace|calor//It is hot today;Estoy|muy|feliz//I am very happy;Estoy|un|poco|cansado//I am a little tired;Este|perro|es|pequeño//This dog is small'
    }
  };
  for (const [l, u] of Object.entries(MORE)) for (const [cat, s] of Object.entries(u)) DECKS[l].words.push(...s.split(';').map(x => { const [w, r, m] = x.split('/'); return { w, r, m, ex: '', cat }; }));
  const sayings = (l, cat) => SAYS[l][cat].split(';').map(x => { const [t, r, m] = x.split('/'); return { t: t.split('|'), w: t.split('|').join(l === 'ja' ? '' : ' '), r, m, cat }; });

  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /* from before there was a path: a group of words you already knew counts as done */
  function oldDone(m) {
    const out = {}; if (!m || typeof m !== 'object') return out;
    for (const d of Object.values(DECKS)) for (const c of ['Greetings', 'Food', 'Travel', 'Daily']) if (d.words.filter(w => w.cat === c).every(w => m[d.id + ':' + w.w])) for (let n = 0; n < 5; n++) (out[d.id] ||= {})[c + n] = 1;
    return out;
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
        missed: raw.missed && typeof raw.missed === 'object' ? raw.missed : {},
        done: raw.done && typeof raw.done === 'object' ? raw.done : oldDone(raw.mastered),
        goal: [20, 40, 60].includes(raw.goal) ? raw.goal : 20,
        day: raw.day && typeof raw.day === 'object' ? { d: String(raw.day.d || ''), xp: Number(raw.day.xp) || 0 } : { d: '', xp: 0 },
        days: Array.isArray(raw.days) ? raw.days : raw.lastDay ? [raw.lastDay] : []
      };
    } catch {
      return { lang: 'ja', xp: 0, streak: 0, lastDay: '', mastered: {}, custom: {}, missed: {}, done: {}, goal: 20, day: { d: '', xp: 0 }, days: [] };
    }
  }

  let SAVE = loadSave();
  function persist() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(SAVE)); } catch {}
  }

  function awardXP(amount) {
    SAVE.xp += amount;
    const today = todayKey(); SAVE.day = { d: today, xp: (SAVE.day?.d === today ? SAVE.day.xp : 0) + amount }; if (!SAVE.days.includes(today)) SAVE.days = [...SAVE.days, today].slice(-60);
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

  /* ---------- the path: 8 units, 5 lessons in each ---------- */
  const UNITS = [['Greetings', 'Say hello', '#2d5fa8'], ['Food', 'Food and drinks', '#b8441f'], ['Numbers', 'Count things', '#256b3a'], ['Travel', 'Get around', '#1d7378'], ['People', 'Family and school', '#75384f'], ['Daily', 'Every day', '#4a3f86'], ['Time', 'Day and time', '#223a5e'], ['Feelings', 'How it feels', '#75502f']];
  const NODES = [['words', 'New words', 'star'], ['words', 'More words', 'star'], ['listen', 'Listen and match', 'ear'], ['say', 'Make sentences', 'talk'], ['check', 'Unit check', 'cup']];
  const TABS = { learn: 'Learn', drill: 'Practise', words: 'Words', me: 'Progress' };
  const svg = (d, n = 22) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    learn: '<path d="M7 20c-4-5 8-6 4-11S15 4 17 4"/><circle cx="17" cy="4" r="2"/><circle cx="7" cy="20" r="2"/>', drill: '<path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10"/>', words: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3ZM5 17a3 3 0 0 1 3-3h11"/>', me: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
    star: '<path d="m12 4 2.500 5 5.500.8-4 3.900.9 5.500-4.900-2.600-4.900 2.600.9-5.500-4-3.900 5.500-.8Z"/>', ear: '<path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H5a1 1 0 0 1-1-1ZM20 14h-3v6h2a1 1 0 0 0 1-1Z"/>', talk: '<path d="M4 5h16v11H11l-4 4v-4H4ZM8 9h8M8 12h5"/>', cup: '<path d="M8 4h8v6a4 4 0 0 1-8 0ZM8 6H4c0 3 1.500 5 4 5M16 6h4c0 3-1.500 5-4 5M12 14v3M8 20h8"/>',
    lock: '<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', down: '<path d="m6 9 6 6 6-6"/>', next: '<path d="m9 5 7 7-7 7"/>', back: '<path d="m15 5-7 7 7 7"/>', heart: '<path fill="currentColor" d="M12 20C5 15 3 12 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 12 19 15 12 20Z"/>',
    fire: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2-4.500.5 1.500 1.500 2 2 2C10 8 11 6 12 3Z"/>', say: '<path d="M5 10v4h3l5 4V6L8 10ZM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>', mic: '<rect x="9" y="4" width="6" height="10" rx="3"/><path d="M6 12a6 6 0 0 0 12 0M12 18v3"/>', redo: '<path d="M4 12a8 8 0 1 0 3-6.200M4 4v4h4"/>', mix: '<path d="M4 7h4l8 10h4M4 17h4l2-2.500M14 9.500 16 7h4M18 5l2 2-2 2M18 15l2 2-2 2"/>', pairs: '<rect x="4" y="5" width="7" height="6" rx="1"/><rect x="13" y="5" width="7" height="6" rx="1"/><rect x="4" y="13" width="7" height="6" rx="1"/><rect x="13" y="13" width="7" height="6" rx="1"/>', plus: '<path d="M12 5v14M5 12h14"/>'
  };
  const ic = (k, n) => svg(I[k], n), $ = id => document.getElementById(id);
  let tab = 'learn', L = null, find = '', seen_ = false;
  const deck = () => DECKS[SAVE.lang], key = (u, n) => UNITS[u][0] + n;
  const nodeDone = (u, n) => !!SAVE.done[SAVE.lang]?.[key(u, n)];
  const here = () => { for (let u = 0; u < UNITS.length; u++) for (let n = 0; n < NODES.length; n++) if (!nodeDone(u, n)) return [u, n]; return null; };
  const unitWords = u => deck().words.filter(w => w.cat === UNITS[u][0]);
  const strong = w => Math.min(3, SAVE.mastered[SAVE.lang + ':' + w.w] || 0);
  const missed = () => getWords(SAVE.lang).filter(w => SAVE.missed[SAVE.lang + ':' + w.w]);
  const seenWords = () => { const l = getWords(SAVE.lang).filter(w => strong(w)); return l.length >= 4 ? l : unitWords(0); };
  const dayXP = () => SAVE.day?.d === todayKey() ? SAVE.day.xp : 0;
  /* this device may have no voice for a language; then listening questions become reading questions */
  const hears = () => { try { const v = speechSynthesis.getVoices(); return v.some(x => x.lang?.toLowerCase().startsWith(SAVE.lang)); } catch { return false; } };
  const talkBtn = (w, big) => `<button type="button" class="ll-say${big ? ' big' : ''}" data-ll="say" data-v="${esc(w)}" aria-label="Hear it">${ic('say', big ? 44 : 22)}</button>`;

  function shell(body) {
    const bar = own => Object.entries(TABS).map(([k, t]) => `<button type="button" role="tab" class="${own ? '' : 'chip '}${k === tab ? 'on' : ''}" aria-selected="${k === tab}" data-ll="tab" data-v="${k}">${own ? ic(k) : ''}<span>${t}</span></button>`).join('');
    return `<div class="gm-page own-page ll-page" id="ll-page"><header class="dashboard-head gm-head"><button type="button" class="backbtn" data-a="games" title="Back" aria-label="Back">${ic('back', 20)}</button><h2>Languages</h2></header>
      <div class="project-strip own-tabs" role="tablist" aria-label="Languages">${bar(false)}</div><div id="ll-body">${body}</div><div class="own-bar" role="tablist" aria-label="Languages">${bar(true)}</div></div>`;
  }
  const stats = () => { const x = dayXP(), g = SAVE.goal; return `<div class="ll-top"><button type="button" class="dr-pick" data-ll="langs">${esc(deck().name)}${ic('down', 16)}</button><span></span><span class="ll-st${SAVE.lastDay === todayKey() ? ' on' : ''}" title="Days in a row">${ic('fire', 20)}<b>${streakNow()}</b></span><span class="ll-st" title="Points today">${ic('star', 20)}<b>${x}/${g}</b></span></div>`; };

  /* ---------- Learn ---------- */
  function learn() {
    const now = here(), wave = [0, -46, -70, -46, 0], left = now ? NODES.length * UNITS.length - Object.keys(SAVE.done[SAVE.lang] || {}).length : 0, bad = missed().length, pc = Math.min(100, dayXP() / SAVE.goal * 100);
    const unit = ([cat, name, c], u) => {
      const ahead = now && u > now[0] && !nodeDone(u, 0);
      return `<section class="ll-unit" style="--u:${c}" aria-label="Unit ${u + 1}, ${name}"><header><div><small>Unit ${u + 1}</small><h3>${name}</h3></div>${ahead ? `<button type="button" class="btn alt" data-ll="jump" data-v="${u}">Jump here</button>` : `<button type="button" class="btn alt" data-ll="list" data-v="${u}">Words</button>`}</header>
        <ol>${NODES.map(([, t, i], n) => { const d = nodeDone(u, n), at = now && now[0] === u && now[1] === n; return `<li style="--x:${wave[n] * (u % 2 ? -1 : 1)}px">${at ? '<span class="ll-go">Start</span>' : ''}<button type="button" class="ll-node${d ? ' done' : at ? ' now' : ''}" data-ll="node" data-v="${u} ${n}" aria-label="${t}, ${d ? 'done' : at ? 'next lesson' : 'locked'}">${ic(d ? 'check' : at ? i : 'lock', 28)}</button></li>`; }).join('')}</ol></section>`;
    };
    return `<div class="ll-cols"><div>${stats()}<div class="ll-path">${UNITS.map(unit).join('')}<p class="mut ll-end">${now ? 'More units open as you finish each lesson.' : `You finished every unit in ${esc(deck().name)}. Keep it fresh in Practise.`}</p></div></div>
      <aside class="ll-side"><section><b>Today</b><span class="dr-bar"><i style="width:${pc}%"></i></span><small>${dayXP() >= SAVE.goal ? 'Goal done. See you tomorrow.' : `${dayXP()} of ${SAVE.goal} points`}</small></section>
        <section><b>${streakNow() ? `${streakNow()} day${streakNow() > 1 ? 's' : ''} in a row` : 'Start a streak today'}</b>${weekDots()}</section>
        <section><b>${bad ? `${bad} word${bad > 1 ? 's' : ''} to fix` : 'Nothing to fix'}</b>${bad ? '<button type="button" class="btn alt" data-ll="drill" data-v="fix">Practise them</button>' : `<small>${left} lessons left</small>`}</section></aside></div>`;
  }
  const weekDots = () => `<div class="dr-week" aria-label="The last seven days">${Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); const k = d.toLocaleDateString('en-CA'); return `<i class="${SAVE.days.includes(k) ? 'on' : ''}${i === 6 ? ' now' : ''}" title="${d.toLocaleDateString('en-SG', { weekday: 'long' })}">${d.toLocaleDateString('en-SG', { weekday: 'narrow' })}</i>`; }).join('')}</div>`;

  /* ---------- Practise ---------- */
  function drill() {
    const n = missed().length, own = (SAVE.custom[SAVE.lang] || []).length, row = (k, i, t, s, off) => `<button type="button" class="dr-row" data-ll="drill" data-v="${k}"${off ? ' disabled' : ''}>${ic(i)}<span><b>${t}</b><small>${s}</small></span>${ic('next', 18)}</button>`;
    return `${stats()}<div class="dr-rows">${row('fix', 'redo', 'Fix my mistakes', n ? `${n} word${n > 1 ? 's' : ''} you got wrong` : 'Nothing to fix now', !n)}${row('mix', 'mix', 'Quick mix', '10 questions from what you know')}${row('pairs', 'pairs', 'Match pairs', 'Find the word and its meaning')}${row('hear', 'ear', 'Listening', hears() ? 'Hear it, then pick it' : `This device has no ${esc(deck().name)} voice`, !hears())}${row('speak', 'mic', 'Speaking', window.SpeechRecognition || window.webkitSpeechRecognition ? 'Say the word out loud' : 'This browser cannot listen', !(window.SpeechRecognition || window.webkitSpeechRecognition))}${own ? row('own', 'plus', 'My own words', `${own} word${own > 1 ? 's' : ''} you added`) : ''}</div>`;
  }

  /* ---------- Words ---------- */
  const wordRow = w => `<li><button type="button" class="ll-say" data-ll="say" data-v="${esc(w.w)}" aria-label="Hear ${esc(w.w)}">${ic('say', 20)}</button><span><b lang="${SAVE.lang}">${esc(w.w)}</b><small>${esc(w.r)}</small></span><span class="ll-m">${esc(w.m)}</span><span class="ll-dots" role="img" aria-label="${strong(w)} of 3">${[1, 2, 3].map(i => `<i class="${strong(w) >= i ? 'on' : ''}"></i>`).join('')}</span>${w.cat === 'Custom' ? `<button type="button" class="dr-ib" data-ll="drop" data-v="${esc(w.w)}" aria-label="Remove ${esc(w.w)}">${ic('x', 18)}</button>` : ''}</li>`;
  function wordGroups() {
    const q = find.trim().toLowerCase(), hit = w => !q || [w.w, w.r, w.m].some(x => String(x).toLowerCase().includes(q)), all = getWords(SAVE.lang);
    const g = [['Custom', 'My own words'], ...UNITS].map(([c, n]) => [n, all.filter(w => w.cat === c && hit(w))]).filter(x => x[1].length);
    return g.map(([n, l]) => `<h3 class="dr-h">${n}</h3><ul class="ll-list">${l.map(wordRow).join('')}</ul>`).join('') || '<p class="mut">No word like that. Press Add word to keep your own.</p>';
  }
  const words = () => `<div class="ll-find"><input type="search" id="ll-find" placeholder="Find a word" aria-label="Find a word" autocomplete="off" value="${esc(find)}"><button type="button" class="btn" data-ll="add">${ic('plus', 18)} Add word</button></div><div id="ll-list">${wordGroups()}</div>`;

  /* ---------- Progress ---------- */
  function me() {
    const know = l => getWords(l).filter(w => (SAVE.mastered[l + ':' + w.w] || 0) >= 2).length;
    return `<div class="ll-nums"><span><b>${streakNow()}</b><small>Days in a row</small></span><span><b>${SAVE.xp}</b><small>Points</small></span><span><b>${know(SAVE.lang)}</b><small>Words known</small></span></div>${weekDots()}
      <h3 class="dr-h">Daily goal</h3><div class="chips" role="group" aria-label="Daily goal">${[[20, 'Easy'], [40, 'Normal'], [60, 'Serious']].map(([n, t]) => `<button type="button" class="chip${SAVE.goal === n ? ' on' : ''}" aria-pressed="${SAVE.goal === n}" data-ll="goal" data-v="${n}">${t}, ${n}</button>`).join('')}</div>
      <h3 class="dr-h">My languages</h3><ul class="dr-pls">${Object.values(DECKS).map(d => { const n = Object.keys(SAVE.done[d.id] || {}).length, all = UNITS.length * NODES.length; return `<li class="dr-pl"><div><b>${d.name}</b><small>${n} of ${all} lessons · ${know(d.id)} words known</small><span class="dr-bar"><i style="width:${n / all * 100}%"></i></span></div><button type="button" class="btn${d.id === SAVE.lang ? '' : ' alt'}" data-ll="lang" data-v="${d.id}">${d.id === SAVE.lang ? 'Continue' : 'Switch'}</button></li>`; }).join('')}</ul>`;
  }

  /* ---------- small box: from the bottom on a phone ---------- */
  function sheet(title, html) { shut(); const d = document.createElement('dialog'); d.id = 'll-sheet'; d.className = 'dr-sheet'; d.setAttribute('aria-label', title); d.innerHTML = `<header><h3>${title}</h3><button type="button" class="dr-ib" data-ll="shut" aria-label="Close">${ic('x')}</button></header><div class="dr-sheet-b">${html}</div>`; $('ll-page').append(d); d.addEventListener('click', e => { if (e.target === d) shut(); }); d.showModal(); }
  function shut() { const d = $('ll-sheet'); if (d) { try { d.close(); } catch {} d.remove(); } }
  function openNode(u, n) {
    const now = here(), d = nodeDone(u, n), ok = d || now && now[0] === u && now[1] === n, [, t] = NODES[n];
    sheet(t, `<p class="mut ll-p">${esc(UNITS[u][1])}, lesson ${n + 1} of ${NODES.length}. ${ok ? d ? 'You finished this one. Do it again to remember better.' : 'About 2 minutes.' : 'Finish the lessons above to open it.'}</p>${ok ? `<button type="button" class="btn ll-wide" data-ll="start" data-v="${u} ${n}">${d ? 'Practise again' : 'Start'}</button>` : '<button type="button" class="btn alt ll-wide" data-ll="shut">OK</button>'}`);
  }

  /* ---------- making a lesson ---------- */
  const others = (w, k = 3) => { const seen = new Set([w.m, w.w]), out = []; for (const x of shuffle(getWords(SAVE.lang))) { if (seen.has(x.m) || seen.has(x.w)) continue; seen.add(x.m); seen.add(x.w); out.push(x); if (out.length === k) break; } return out; };
  const pickQ = (w, k) => ({ k: k === 'hear' && !hears() ? 'word' : k, it: w, opts: shuffle([w, ...others(w)]) });
  const pairQ = l => { const p = shuffle(l).slice(0, 4), a = shuffle(p), b = shuffle(p); return { k: 'pairs', it: p[0], a, b, hit: new Set() }; };
  const clean = s => s.replace(/[.,?!]/g, '').split(' ');
  function buildQ(s, back) { const cat = sayings(SAVE.lang, s.cat), ans = back ? clean(s.m) : s.t, extra = shuffle(cat.filter(x => x.w !== s.w).flatMap(x => back ? clean(x.m) : x.t).filter(x => !ans.includes(x))); return { k: back ? 'back' : 'build', it: s, ans, bank: shuffle([...ans, ...new Set(extra)].slice(0, ans.length + 3)), put: [] }; }
  function lessonFor(u, n) {
    const w = unitWords(u), s = sayings(SAVE.lang, UNITS[u][0]), kind = NODES[n][0];
    if (kind === 'words') { const p = w.slice(n * 3, n * 3 + 3); return [...p.flatMap(x => [{ k: 'new', it: x }, pickQ(x, 'mean')]), ...shuffle(p).map(x => pickQ(x, 'word')), ...shuffle(p).slice(0, 2).map(x => pickQ(x, 'hear')), pairQ([...p, ...others(p[0], 5).filter(x => !p.includes(x))].slice(0, 4))]; }
    if (kind === 'listen') return [...shuffle(w).slice(0, 5).map(x => pickQ(x, 'hear')), pairQ(w), ...shuffle(w).slice(0, 3).map(x => pickQ(x, 'mean'))];
    if (kind === 'say') return [...s.map(x => buildQ(x, true)), ...shuffle(s).map(x => buildQ(x, false))];
    return shuffle([...shuffle(w).slice(0, 2).map(x => pickQ(x, 'mean')), ...shuffle(w).slice(0, 3).map(x => pickQ(x, 'word')), ...shuffle(w).slice(0, 2).map(x => pickQ(x, 'hear')), ...shuffle(s).slice(0, 2).map(x => buildQ(x, false)), pairQ(w)]);
  }
  function drillFor(k) {
    const l = shuffle(k === 'fix' ? missed() : k === 'own' ? SAVE.custom[SAVE.lang] || [] : seenWords()), kinds = ['mean', 'word', 'hear'];
    if (k === 'pairs') return [0, 1, 2].map(() => pairQ(shuffle(seenWords()).concat(others(l[0], 6)).filter((x, i, a) => a.findIndex(y => y.w === x.w) === i).slice(0, 4)));
    if (k === 'hear') return l.slice(0, 8).map(x => pickQ(x, 'hear')); if (k === 'speak') return l.slice(0, 6).map(x => ({ k: 'speak', it: x }));
    return Array.from({ length: Math.min(10, Math.max(4, l.length * 2)) }, (_, i) => pickQ(l[i % l.length], kinds[(i + Math.floor(i / l.length)) % 3]));
  }
  function start(qs, info) {
    shut(); if (!qs.length) return; L = { qs, i: 0, all: qs.length, ok: 0, slips: 0, lives: 5, sel: -1, res: '', wrong: new Map(), right: new Map(), info, note: '' };
    const d = document.createElement('dialog'); d.id = 'll-play'; d.className = 'll-play'; d.setAttribute('aria-label', 'Lesson'); $('ll-page').append(d); d.addEventListener('cancel', e => { e.preventDefault(); ask(); }); d.addEventListener('keydown', keys); d.showModal(); play(true);
  }
  const FACE = { new: 'New word', mean: 'What does it mean?', word: 'Pick the right word', hear: 'What do you hear?', pairs: 'Match the pairs', build: 'Say this in ', back: 'What does it say?', speak: 'Say it out loud' };
  function play(fresh) {
    const d = $('ll-play'); if (!d || !L) return; const q = L.qs[L.i], w = q.it, jp = `lang="${SAVE.lang}"`; let mid = '', ready = L.sel >= 0;
    const head = w ? `<div class="ll-word"><b ${jp}>${esc(w.w)}</b><small>${esc(w.r)}</small></div>` : '';
    const opt = (o, i, t, sub) => `<button type="button" class="ll-opt${L.sel === i ? ' sel' : ''}${L.res && o.w === w.w ? ' ok' : L.res && L.sel === i ? ' bad' : ''}" data-ll="pick" data-v="${i}"${L.res ? ' disabled' : ''} aria-pressed="${L.sel === i}"><i>${i + 1}</i><span${sub == null ? '' : ' ' + jp}>${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}</span></button>`;
    if (q.k === 'new') { ready = true; mid = `<div class="ll-new">${talkBtn(w.w, true)}<b ${jp}>${esc(w.w)}</b><small>${esc(w.r)}</small><p>${esc(w.m)}</p>${w.ex ? `<p class="mut" ${jp}>${esc(w.ex)}</p>` : ''}</div>`; }
    else if (q.k === 'mean') mid = `<div class="ll-ask">${talkBtn(w.w)}${head}</div><div class="ll-opts">${q.opts.map((o, i) => opt(o, i, o.m)).join('')}</div>`;
    else if (q.k === 'word') mid = `<div class="ll-ask"><div class="ll-word"><b>${esc(w.m)}</b></div></div><div class="ll-opts">${q.opts.map((o, i) => opt(o, i, o.w, o.r)).join('')}</div>`;
    else if (q.k === 'hear') mid = `<div class="ll-ask big">${talkBtn(w.w, true)}<button type="button" class="btn alt" data-ll="slow" data-v="${esc(w.w)}">Slower</button></div><div class="ll-opts">${q.opts.map((o, i) => opt(o, i, o.w, o.r)).join('')}</div>`;
    else if (q.k === 'pairs') { const cell = (o, s) => { const n = s + o.w, gone = q.hit.has(o.w); return `<button type="button" class="ll-opt ll-pair${q.on === n ? ' sel' : ''}${q.no?.includes(n) ? ' bad' : ''}${gone ? ' gone' : ''}" data-ll="pair" data-v="${esc(n)}"${gone ? ' disabled' : ''}><span${s === 'a' ? ' ' + jp : ''}>${esc(s === 'a' ? o.w : o.m)}${s === 'a' ? `<small>${esc(o.r)}</small>` : ''}</span></button>`; }; mid = `<div class="ll-pairs">${q.a.map((o, i) => cell(o, 'a') + cell(q.b[i], 'b')).join('')}</div>`; }
    else if (q.k === 'build' || q.k === 'back') { const back = q.k === 'back', tok = (t, i, from) => `<button type="button" class="ll-tok" data-ll="${from}" data-v="${i}"${L.res ? ' disabled' : ''}${back ? '' : ' ' + jp}>${esc(t)}</button>`; ready = q.put.length > 0; mid = `<div class="ll-ask">${back ? talkBtn(w.w) + `<div class="ll-word"><b ${jp}>${esc(w.w)}</b><small>${esc(w.r)}</small></div>` : `<div class="ll-word"><b>${esc(w.m)}</b></div>`}</div><div class="ll-line" aria-label="Your answer">${q.put.map((b, i) => tok(q.bank[b], i, 'off')).join('') || '<span class="mut">Tap the words in order</span>'}</div><div class="ll-bank">${q.bank.map((t, i) => q.put.includes(i) ? `<span class="ll-tok ghost" aria-hidden="true">${esc(t)}</span>` : tok(t, i, 'on')).join('')}</div>`; }
    else { ready = true; mid = `<div class="ll-new">${talkBtn(w.w, true)}<b ${jp}>${esc(w.w)}</b><small>${esc(w.r)}</small><p>${esc(w.m)}</p><p class="mut" role="status">${esc(L.note)}</p></div>`; }
    const said = q.k === 'speak' && !L.res, answer = q.k === 'back' ? w.m : q.k === 'mean' ? w.m : q.k === 'build' ? `${w.w}${w.r ? ` (${w.r})` : ''}` : `${w.w} (${w.r}), ${w.m}`;
    d.innerHTML = `<header class="ll-bar"><button type="button" class="dr-ib" data-ll="quit" aria-label="Leave the lesson">${ic('x')}</button><span class="ll-prog" role="progressbar" aria-label="Lesson" aria-valuemin="0" aria-valuemax="${L.all}" aria-valuenow="${L.ok}"><i style="width:${L.ok / L.all * 100}%"></i></span><span class="ll-lives" aria-label="${L.lives} hearts left">${ic('heart', 20)}<b>${L.lives}</b></span></header>
      <main class="ll-mid"><h3>${FACE[q.k]}${q.k === 'build' ? deck().name : ''}</h3>${mid}</main>
      <footer class="ll-foot ${L.res}"><div>${L.res ? `<div class="ll-tell" role="status"><b>${L.res === 'good' ? ['Correct', 'Nice', 'Well done'][L.i % 3] : 'The answer is'}</b>${L.res === 'good' ? '' : `<span>${esc(answer)}</span>`}</div>` : ''}${said ? `<button type="button" class="btn alt" data-ll="skip">Skip</button><button type="button" class="btn" data-ll="mic">${ic('mic', 18)} Speak</button>` : `<button type="button" class="btn ll-main" data-ll="main"${ready || L.res ? '' : ' disabled'}>${L.res || q.k === 'new' ? 'Continue' : 'Check'}</button>`}</div></footer>`;
    if (fresh) { (d.querySelector('.ll-main:not(:disabled)') || d.querySelector('.ll-opt,.ll-tok,.ll-say') || d).focus({ preventScroll: true }); if (['new', 'mean', 'hear', 'back', 'speak'].includes(q.k) && hears()) speak(w.w, deck().locale, false); }
    else if (L.res) d.querySelector('.ll-main')?.focus({ preventScroll: true });
  }
  function judge(good) {
    const q = L.qs[L.i], n = q.it.w; L.res = good ? 'good' : 'bad'; sfx(good ? 'ok' : 'bad');
    if (good) { L.ok++; if (!q.t && q.it.cat && !q.ans) L.right.set(n, 1); } else { L.lives--; L.slips++; if (!q.ans) L.wrong.set(n, q.it); L.qs.push(q.ans ? { ...q, put: [], bank: shuffle(q.bank) } : q.k === 'speak' ? { ...q } : { ...q, opts: shuffle(q.opts) }); }
    if (good && q.k !== 'mean' && hears() && !['pairs', 'speak', 'back'].includes(q.k)) speak(q.it.w, deck().locale, false); play();
  }
  function main() {
    const q = L.qs[L.i]; if (!q) return;
    if (q.k === 'new') { L.ok++; return step(); } if (L.res) return step();
    if (q.ans) { if (q.put.length) judge(q.put.map(i => q.bank[i]).join(' ') === q.ans.join(' ')); } else if (L.sel >= 0) judge(q.opts[L.sel].w === q.it.w);
  }
  function step() { if (L.lives < 1) return over(); L.i++; L.sel = -1; L.res = ''; L.note = ''; if (L.i >= L.qs.length) return finish(); play(true); }
  function pair(v) {
    const q = L.qs[L.i]; if (L.res) return; q.no = null; const s = v[0], w = v.slice(1); if (s === 'a' && hears()) speak(w, deck().locale, false);
    if (!q.on || q.on[0] === s) q.on = q.on === v ? '' : v;
    else if (q.on.slice(1) === w) { q.hit.add(w); q.on = ''; sfx('ok'); if (q.hit.size === q.a.length) return judge(true); }
    else { q.no = [q.on, v]; q.on = ''; L.slips++; sfx('bad'); }
    play();
  }
  /* what was learned is saved once, when the lesson ends or is left */
  function bank() { const l = SAVE.lang + ':'; L.right.forEach((_, w) => { if (!L.wrong.has(w)) { SAVE.mastered[l + w] = (SAVE.mastered[l + w] || 0) + 1; delete SAVE.missed[l + w]; } }); L.wrong.forEach((_, w) => { SAVE.missed[l + w] = 1; }); }
  const ART = '<svg class="ll-art" viewBox="0 0 150 110" aria-hidden="true"><rect width="150" height="110" rx="12" fill="#2d5fa8"/><path fill="#e2ad27" d="M52 22h46v26a23 23 0 0 1-46 0z"/><path fill="none" stroke="#e2ad27" stroke-width="7" d="M54 30H36c0 16 8 24 20 25M96 30h18c0 16-8 24-20 25"/><path fill="#fff" d="M70 70h10v12H70zM58 82h34v9H58z"/><path fill="#2d5fa8" d="m75 31 4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z"/></svg>';
  const done_ = (title, html, btns) => { const d = $('ll-play'); d.innerHTML = `<main class="ll-mid ll-done">${/done/.test(title) ? ART : ''}<h3>${title}</h3>${html}</main><footer class="ll-foot"><div>${btns}</div></footer>`; d.querySelector('.ll-foot .btn:last-child')?.focus(); };
  function finish() {
    const before = here(), { u, n } = L.info, xp = u == null ? 10 : n === 4 ? 30 : L.slips ? 15 : 20; bank();
    if (u != null) { const m = SAVE.done[SAVE.lang] ||= {}; m[key(u, n)] = 1; if (L.info.jump) for (let a = 0; a <= u; a++) for (let b = 0; b < NODES.length; b++) if (a < u || L.info.jump) m[key(a, b)] ||= 1; }
    awardXP(xp); sfx('win'); const total = L.ok + L.slips, wrong = [...L.wrong.values()], cup = u != null && n === 4 && before && before[0] === u;
    done_(cup ? `Unit ${u + 1} done` : 'Lesson done', `<div class="ll-nums"><span><b>+${xp}</b><small>Points</small></span><span><b>${Math.round(L.ok / Math.max(1, total) * 100)}%</b><small>Right</small></span><span><b>${streakNow()}</b><small>Days in a row</small></span></div>${wrong.length ? `<h4>Look at these again</h4><ul class="ll-list">${wrong.map(w => `<li>${talkBtn(w.w)}<span><b lang="${SAVE.lang}">${esc(w.w)}</b><small>${esc(w.r)}</small></span><span class="ll-m">${esc(w.m)}</span></li>`).join('')}</ul>` : ''}`, '<button type="button" class="btn" data-ll="leave">Continue</button>');
  }
  function over() { bank(); persist(); const again = L.info; done_('No hearts left', `<p>Look at these words, then try again.</p><ul class="ll-list">${[...L.wrong.values()].map(w => `<li>${talkBtn(w.w)}<span><b lang="${SAVE.lang}">${esc(w.w)}</b><small>${esc(w.r)}</small></span><span class="ll-m">${esc(w.m)}</span></li>`).join('')}</ul>`, `<button type="button" class="btn alt" data-ll="leave">Leave</button><button type="button" class="btn" data-ll="again">Try again</button>`); L.again = again; }
  function ask() { if (!L || $('ll-ask')) return; if (!L.i && !L.res || L.i >= L.qs.length || L.lives < 1) return leave(); const b = document.createElement('div'); b.id = 'll-ask'; b.className = 'll-quit'; b.innerHTML = '<div role="alertdialog" aria-label="Leave the lesson?"><b>Leave this lesson?</b><p class="mut">It starts from the beginning next time.</p><div><button type="button" class="btn alt" data-ll="leave">Leave</button><button type="button" class="btn" data-ll="stay">Keep going</button></div></div>'; $('ll-play').append(b); b.querySelector('.btn:last-child').focus(); }
  function leave() { if (L && L.i < L.qs.length && L.lives > 0) { bank(); if (L.wrong.size || L.right.size) persist(); } hush(); const d = $('ll-play'); L = null; if (d) { try { d.close(); } catch {} d.remove(); } window.langPage(); if (tab === 'learn') document.querySelector('.ll-node.now')?.scrollIntoView({ block: 'center' }); }
  const hush = () => { try { speechSynthesis.cancel(); } catch {} };
  function run(info) { info.drill ? start(drillFor(info.drill), info) : start(lessonFor(info.u, info.n), info); }
  function keys(e) {
    if (!L || $('ll-ask') || e.ctrlKey || e.metaKey || e.altKey) return; const q = L.qs[L.i]; if (!q) return;
    if (/^[1-9]$/.test(e.key)) { const n = +e.key - 1; if (q.opts && !L.res && n < q.opts.length) { L.sel = n; play(); } }
    else if (e.key === 'Enter' && !e.target.closest('[data-ll=main],[data-ll=quit],[data-ll=say]')) { const b = document.querySelector('#ll-play .ll-main:not(:disabled)'); if (b && (q.opts || L.res)) { e.preventDefault(); main(); } }
  }
  function mic() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, me = L, q = L.qs[L.i]; if (!SR) { L.note = 'This browser cannot listen. Say it, then press Skip.'; return play(); }
    try {
      const r = new SR(); r.lang = deck().locale; r.maxAlternatives = 3; L.note = 'Listening…'; play();
      const norm = s => String(s).toLowerCase().replace(/[\s?!.,¡¿・]/g, '');
      r.onresult = ev => { if (L !== me || L.qs[L.i] !== q) return; const l = [...ev.results[0]].map(x => x.transcript.trim()), hit = l.some(t => norm(t).includes(norm(q.it.w)) || norm(t) === norm(q.it.r)); if (hit) { L.note = ''; judge(true); } else { L.note = `I heard “${l[0] || '…'}”. Listen once more and try again.`; sfx('bad'); play(); } };
      r.onerror = ev => { if (L === me) { L.note = ev.error === 'not-allowed' ? 'Allow the microphone for this site, then try again.' : 'I did not hear anything. Try again.'; play(); } }; r.start();
    } catch { L.note = 'The microphone is busy. Try again.'; play(); }
  }

  /* ---------- the page ---------- */
  window.langPage = function langPage() {
    if (typeof setAppView === 'function') { if (typeof window.VIEW === 'undefined' || window.VIEW !== 'lang' || !$('ll-page')) seen_ = false; setAppView('lang'); } const root = $('app'); if (!root) return; if ($('ll-play')) return;
    root.innerHTML = shell({ learn, drill, words, me }[tab]()); const p = $('ll-page'); p.addEventListener('click', tap); p.addEventListener('input', e => { if (e.target.id === 'll-find') { find = e.target.value; $('ll-list').innerHTML = wordGroups(); } });
    p.addEventListener('submit', e => { e.preventDefault(); add(e.target); });
    if (tab === 'learn' && !seen_) { seen_ = true; const at = document.querySelector('.ll-node.now'); if (at && at.getBoundingClientRect().bottom > innerHeight - 90) setTimeout(() => at.isConnected && at.scrollIntoView({ block: 'center' }), 60); }
  };
  function add(f) { const v = n => f.elements[n].value.trim().slice(0, 60), w = v('w'), m = v('m'); if (!w || !m) return; const l = SAVE.custom[SAVE.lang] ||= []; if (getWords(SAVE.lang).some(x => x.w === w)) { f.querySelector('[role=status]').textContent = 'You already have that word.'; return; } l.unshift({ id: w, w, r: v('r') || w, m, ex: '', cat: 'Custom' }); persist(); shut(); find = ''; window.langPage(); }
  function tap(e) {
    const b = e.target.closest('[data-ll]'); if (!b) return; const k = b.dataset.ll, v = b.dataset.v, nums = () => v.split(' ').map(Number);
    if (k === 'tab') { hush(); tab = v; window.langPage(); scrollTo(0, 0); if (v === 'learn') document.querySelector('.ll-node.now')?.scrollIntoView({ block: 'center' }); }
    else if (k === 'say') speak(v, deck().locale, false); else if (k === 'slow') speak(v, deck().locale, true); else if (k === 'shut') shut();
    else if (k === 'node') openNode(...nums()); else if (k === 'start') { const [u, n] = nums(); run({ u, n }); } else if (k === 'drill') run({ drill: v });
    else if (k === 'jump') sheet('Jump to unit ' + (+v + 1), `<p class="mut ll-p">Pass one check on ${esc(UNITS[v][1].toLowerCase())} and everything before it is marked as done.</p><button type="button" class="btn ll-wide" data-ll="jumpgo" data-v="${v}">Start the check</button>`);
    else if (k === 'jumpgo') run({ u: +v, n: 4, jump: true });
    else if (k === 'list') sheet(UNITS[v][1], `<ul class="ll-list">${unitWords(+v).map(wordRow).join('')}</ul><h4>Sentences</h4><ul class="ll-list">${sayings(SAVE.lang, UNITS[v][0]).map(s => `<li>${talkBtn(s.w)}<span><b lang="${SAVE.lang}">${esc(s.w)}</b><small>${esc(s.r)}</small></span><span class="ll-m">${esc(s.m)}</span></li>`).join('')}</ul>`);
    else if (k === 'langs') sheet('Language', Object.values(DECKS).map(d => `<button type="button" class="dr-opt${d.id === SAVE.lang ? ' on' : ''}" data-ll="lang" data-v="${d.id}">${d.name}</button>`).join(''));
    else if (k === 'lang') { const same = v === SAVE.lang; SAVE.lang = v; persist(); shut(); find = ''; if (tab === 'me') tab = 'learn'; window.langPage(); if (!same) scrollTo(0, 0); }
    else if (k === 'goal') { SAVE.goal = +v; persist(); window.langPage(); }
    else if (k === 'add') { sheet('Add a word', '<form class="ll-add"><label>Word<input name="w" required maxlength="60" autocomplete="off"></label><label>How to read it<input name="r" maxlength="60" autocomplete="off"></label><label>Meaning<input name="m" required maxlength="60" autocomplete="off"></label><p class="mut" role="status"></p><button type="submit" class="btn ll-wide">Save word</button></form>'); document.querySelector('.ll-add input').focus(); }
    else if (k === 'drop') { SAVE.custom[SAVE.lang] = (SAVE.custom[SAVE.lang] || []).filter(w => w.w !== v); persist(); window.langPage(); }
    else if (!L) return; else if (k === 'pick') { if (!L.res) { L.sel = +v; play(); } } else if (k === 'main') main(); else if (k === 'pair') pair(v);
    else if (k === 'on') { L.qs[L.i].put.push(+v); play(); } else if (k === 'off') { L.qs[L.i].put.splice(+v, 1); play(); }
    else if (k === 'quit') ask(); else if (k === 'stay') $('ll-ask')?.remove(); else if (k === 'leave') leave(); else if (k === 'mic') mic(); else if (k === 'skip') { L.ok++; L.res = ''; step(); }
    else if (k === 'again') { const i = L.info, d = $('ll-play'); L = null; try { d.close(); } catch {} d.remove(); run(i); }
  }
  addEventListener('pagehide', hush); try { speechSynthesis.getVoices(); } catch {}
  /* changed on your other device or in another tab: read it again, so this page never saves an old copy over it */
  addEventListener('lil-sync', e => { if (e.detail.includes(STORE_KEY)) SAVE = loadSave(); });
  addEventListener('lil-sync-draw', e => { if (e.detail.view === 'lang' && e.detail.keys.includes(STORE_KEY) && !L && !$('ll-sheet')) window.langPage(); });
})();
