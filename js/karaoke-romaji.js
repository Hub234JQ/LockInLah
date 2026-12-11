/* The Japanese dictionary is decompressed off the page's interaction thread. */
const root = 'https://cdn.jsdelivr.net/npm/';
const dictionaryPath = 'kuromoji@0.1.2/dict/';
const dictionaryMarker = 'karaoke-dictionary/';
const BrowserRequest = self.XMLHttpRequest;

// Kuromoji joins paths as filesystem paths, which strips a slash from HTTPS URLs.
self.XMLHttpRequest = class extends BrowserRequest {
  open(method, url, ...options) {
    if (url.startsWith(dictionaryMarker)) {
      url = root + dictionaryPath + url.slice(dictionaryMarker.length);
    }
    return super.open(method, url, ...options);
  }
};
let dictionary;

/* High-frequency anime lyric & compound readings that IPADic/Kuromoji commonly splits or misreads */
const LYRIC_FIXES = [
  ['前前前世', 'zenzenzense'], ['君の名は', 'kimi no na wa'], ['片割れ時', 'katawaredoki'],
  ['夢灯籠', 'yume tourou'], ['紅蓮華', 'gurenge'], ['廻廻奇譚', 'kaikai kitan'],
  ['青のすみか', 'ao no sumika'], ['新時代', 'shin jidai'], ['逆夢', 'sakayume'],
  ['二人の間', 'futari no aida'], ['君の間', 'kimi no aida'], ['僕の間', 'boku no aida'],
  ['の間', 'no aida'], ['この間', 'kono aida'], ['その間', 'sono aida'],
  ['二人で', 'futari de'], ['二人の', 'futari no'], ['二人', 'futari'],
  ['一人で', 'hitori de'], ['一人の', 'hitori no'], ['一人', 'hitori'],
  ['三人', 'sannin'], ['大人', 'otona'], ['恋人', 'koibito'], ['旅人', 'tabibito'],
  ['何処から', 'doko kara'], ['何処まで', 'doko made'], ['何処へ', 'doko e'],
  ['何処に', 'doko ni'], ['何処で', 'doko de'], ['何処か', 'doko ka'], ['何処', 'doko'],
  ['何時までも', 'itsu made mo'], ['何時まで', 'itsu made'], ['何時も', 'itsumo'],
  ['何時か', 'itsuka'], ['何時', 'itsu'], ['何故', 'naze'],
  ['誰か', 'dareka'], ['誰も', 'daremo'], ['誰の', 'dare no'], ['誰に', 'dare ni'], ['誰を', 'dare o'],
  ['何も', 'nanimo'], ['何か', 'nanika'], ['何度でも', 'nando demo'], ['何度も', 'nando mo'], ['何度', 'nando'],
  ['何千回', 'nanzenkai'], ['何万回', 'nanmankai'], ['何百回', 'nanbyakkai'],
  ['今日', 'kyou'], ['明日', 'ashita'], ['昨日', 'kinou'], ['今夜', 'konya'], ['今朝', 'kesa'],
  ['本当', 'hontou'], ['大丈夫', 'daijoubu'], ['一緒', 'issho'], ['一番', 'ichiban'],
  ['一生', 'isshou'], ['一瞬', 'isshun'], ['一歩', 'ippo'], ['一秒', 'ichibyou'],
  ['もう一度', 'mou ichido'], ['全て', 'subete'], ['全部', 'zenbu'], ['少し', 'sukoshi'],
  ['笑顔', 'egao'], ['涙', 'namida'], ['瞳', 'hitomi'], ['鼓動', 'kodou'], ['言葉', 'kotoba'],
  ['気持ち', 'kimochi'], ['名前', 'namae'], ['背中', 'senaka'], ['指先', 'yubisaki'],
  ['両手', 'ryoute'], ['右手', 'migite'], ['左手', 'hidarite'], ['足音', 'ashioto'],
  ['傷跡', 'kizuato'], ['痛み', 'itami'], ['翼', 'tsubasa'], ['扉', 'tobira'],
  ['運命', 'unmei'], ['奇跡', 'kiseki'], ['記憶', 'kioku'], ['約束', 'yakusoku'],
  ['永遠', 'eien'], ['瞬間', 'shunkan'], ['季節', 'kisetsu'], ['時間', 'jikan'],
  ['空間', 'kuukan'], ['人間', 'ningen'], ['仲間', 'nakama'], ['隙間', 'sukima'],
  ['世界', 'sekai'], ['未来', 'mirai'], ['過去', 'kako'], ['時代', 'jidai'],
  ['希望', 'kibou'], ['絶望', 'zetsubou'], ['孤独', 'kodoku'], ['秘密', 'himitsu'],
  ['真実', 'shinjitsu'], ['正解', 'seikai'], ['答え', 'kotae'], ['理由', 'riyuu'],
  ['太陽', 'taiyou'], ['星空', 'hoshizora'], ['夜空', 'yozora'], ['青空', 'aozora'],
  ['夕暮れ', 'yuugure'], ['朝焼け', 'asayake'], ['夕焼け', 'yuuyake'],
  ['愛してる', 'aishiteru'], ['大好き', 'daisuki'], ['好き', 'suki'],
  ['寂しい', 'sabishii'], ['切ない', 'setsunai'], ['眩しい', 'mabushii'],
  ['優しい', 'yasashii'], ['嬉しい', 'ureshii'], ['悲しい', 'kanashii'],
  ['僕ら', 'bokura'], ['君ら', 'kimira'], ['俺ら', 'orera'], ['私達', 'watashitachi'], ['僕達', 'bokutachi']
];

function kanaToRomaji(kana) {
  const s = String(kana || '')
    .replace(/ディ/g, 'di').replace(/ティ/g, 'ti').replace(/デュ/g, 'dyu').replace(/トゥ/g, 'tu')
    .replace(/フィ/g, 'fi').replace(/ファ/g, 'fa').replace(/フェ/g, 'fe').replace(/フォ/g, 'fo')
    .replace(/ヴァ/g, 'va').replace(/ヴィ/g, 'vi').replace(/ヴェ/g, 've').replace(/ヴォ/g, 'vo')
    .replace(/ウィ/g, 'wi').replace(/ウェ/g, 'we').replace(/ウォ/g, 'wo')
    .replace(/チェ/g, 'che').replace(/シェ/g, 'she').replace(/ジェ/g, 'je');
  return self.wanakana.toRomaji(s);
}

function japaneseReader() {
  if (!dictionary) {
    dictionary = Promise.resolve().then(() => {
      if (!self.kuromoji) importScripts(root + 'kuromoji@0.1.2/build/kuromoji.js');
      if (!self.wanakana) importScripts(root + 'wanakana@5.3.1/wanakana.min.js');
      return new Promise((resolve, reject) => {
        self.kuromoji.builder({ dicPath: dictionaryMarker }).build((error, reader) => {
          if (error) reject(error);
          else resolve(reader);
        });
      });
    }).catch(error => { dictionary = null; throw error; });
  }
  return dictionary;
}

function romanizeSegment(reader, seg) {
  if (!seg || !seg.trim()) return '';
  const tokens = reader.tokenize(seg);
  const chunks = [];
  for (const token of tokens) {
    const surf = token.surface_form || '';
    const isParticle = token.pos === '助詞' && token.pos_detail_1 !== '接続助詞';
    const particle = isParticle && ({ は: 'wa', へ: 'e', を: 'o' })[surf];
    const kana = token.reading && token.reading !== '*' ? token.reading : surf;
    const attach = chunks.length && (
      token.pos_detail_1 === '接尾' ||
      token.pos_detail_1 === '接続助詞' ||
      token.pos === '助動詞' ||
      surf === 'っ' || surf === 'ッ' || surf === 'ー' ||
      /^[ぁぃぅぇぉゃゅょァィゥェォャュョー]$/.test(surf)
    );
    if (attach && !particle) {
      const prev = chunks[chunks.length - 1];
      if (!prev.particle) {
        prev.kana += kana;
        continue;
      }
    }
    chunks.push({ kana: particle || kana, particle: !!particle });
  }
  return chunks.map(c => c.particle ? c.kana : kanaToRomaji(c.kana)).join(' ');
}

function romanizeLine(reader, line) {
  let parts = [{ text: String(line || ''), fixed: false }];
  for (const [k, v] of LYRIC_FIXES) {
    const next = [];
    for (const p of parts) {
      if (p.fixed || !p.text.includes(k)) { next.push(p); continue; }
      const segs = p.text.split(k);
      for (let i = 0; i < segs.length; i++) {
        if (segs[i]) next.push({ text: segs[i], fixed: false });
        if (i < segs.length - 1) next.push({ text: v, fixed: true });
      }
    }
    parts = next;
  }
  return parts
    .map(p => p.fixed ? p.text : romanizeSegment(reader, p.text))
    .filter(Boolean)
    .join(' ')
    .replace(/\s+([,.;!?、。」』）\)\]])/g, '$1')
    .replace(/([「『（\(\[])\s+/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

self.onmessage = async (event) => {
  if (event.origin && event.origin !== self.location.origin) return;
  const { data } = event;
  try {
    const reader = await japaneseReader();
    const readings = [];
    for (const line of data.lines) {
      const roman = romanizeLine(reader, line);
      if (roman && !/[\u3040-\u30ff㐀-鿿]/.test(roman)) readings.push([line, roman]);
    }
    self.postMessage({ id: data.id, readings });
  } catch {
    self.postMessage({ id: data.id, failed: true });
  }
};
