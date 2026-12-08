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

self.onmessage = async ({ data }) => {
  try {
    const reader = await japaneseReader();
    const readings = [];
    for (const line of data.lines) {
      const words = [];
      for (const token of reader.tokenize(line)) {
        const particle = token.pos === '助詞' && ({ は: 'wa', へ: 'e', を: 'wo' })[token.surface_form];
        const word = particle || self.wanakana.toRomaji(token.reading || token.surface_form);
        if (words.length && (token.pos_detail_1 === '接尾' || token.pos === '助動詞')) words[words.length - 1] += word;
        else words.push(word);
      }
      const roman = words.join(' ').replace(/\s+([,.;!?、。])/g, '$1').trim();
      if (roman && !/[\u3040-\u30ff㐀-鿿]/.test(roman)) readings.push([line, roman]);
    }
    self.postMessage({ id: data.id, readings });
  } catch {
    self.postMessage({ id: data.id, failed: true });
  }
};
