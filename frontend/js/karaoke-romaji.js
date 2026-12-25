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

/* These names and coined words have established readings outside the base dictionary. */
const LYRIC_FIXES = new Map([
  ['前前前世', 'zenzenzense'], ['片割れ時', 'katawaredoki'], ['夢灯籠', 'yume tourou'],
  ['紅蓮華', 'gurenge'], ['廻廻奇譚', 'kaikai kitan'], ['逆夢', 'sakayume'],
  ['二人', 'futari'], ['一人', 'hitori'], ['今日中', 'kyoujuu']
]);
const MAX_FIXED_LENGTH = Math.max(...Array.from(LYRIC_FIXES.keys(), text => text.length));

function kanaToRomaji(kana) {
  return self.wanakana.toRomaji(kana, {
    upcaseKatakana: false,
    customRomajiMapping: {
      でぃ:'di', てぃ:'ti', でゅ:'dyu', とぅ:'tu',
      ふぁ:'fa', ふぃ:'fi', ふぇ:'fe', ふぉ:'fo',
      ゔぁ:'va', ゔぃ:'vi', ゔぇ:'ve', ゔぉ:'vo',
      うぃ:'wi', うぇ:'we', うぉ:'wo',
      ちぇ:'che', しぇ:'she', じぇ:'je'
    }
  });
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

function romanizeLine(reader, seg) {
  if (!seg || !seg.trim()) return '';
  const tokens = reader.tokenize(seg.normalize('NFKC'));
  const chunks = [];
  for (let i = 0; i < tokens.length; i++) {
    let surface = '', fixed = '', last = i;
    for (let j = i; j < tokens.length && surface.length < MAX_FIXED_LENGTH; j++) {
      surface += tokens[j].surface_form;
      const reading = LYRIC_FIXES.get(surface);
      if (reading) {
        fixed = reading;
        last = j;
      }
    }
    if (fixed) {
      chunks.push({ kana: fixed, particle: false });
      i = last;
      continue;
    }
    const token = tokens[i];
    const surf = token.surface_form || '';
    const isParticle = token.pos === '助詞' && token.pos_detail_1 !== '接続助詞';
    const particle = isParticle && ({ は: 'wa', へ: 'e', を: 'o' })[surf];
    const kana = token.reading && token.reading !== '*' ? token.reading : surf;
    const prev = chunks[chunks.length - 1];
    const adjectivalNa = surf === 'な' && tokens[i - 1]?.pos_detail_1 === '形容動詞語幹';
    const attach = prev && !adjectivalNa && (
      /[っッ]$/.test(prev.kana) ||
      token.pos_detail_1 === '接尾' ||
      token.pos_detail_1 === '接続助詞' ||
      token.pos === '助動詞' ||
      surf === 'っ' || surf === 'ッ' || surf === 'ー' ||
      /^[ぁぃぅぇぉゃゅょァィゥェォャュョー]$/.test(surf)
    );
    if (attach && !particle) {
      if (!prev.particle) {
        prev.kana += kana;
        continue;
      }
    }
    chunks.push({ kana: particle || kana, particle: !!particle });
  }
  return chunks.map(c => c.particle ? c.kana : kanaToRomaji(c.kana)).join(' ')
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
