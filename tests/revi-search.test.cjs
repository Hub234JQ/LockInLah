/* Revi's search: choosing words, putting pages in order and picking the useful part of a page */
const test = require('node:test'), assert = require('node:assert/strict'), { readFileSync } = require('node:fs'), { resolve } = require('node:path'), vm = require('node:vm');
const window = {}; vm.runInNewContext(readFileSync(resolve(__dirname, '../frontend/js/revi-search.js'), 'utf8'), { window, URL, URLSearchParams, AbortSignal, console, setTimeout, setInterval, clearInterval, performance, fetch: () => Promise.reject(Error('no internet in tests')) });
const S = window.reviSearch, list = a => JSON.parse(JSON.stringify(a));

test('the asking words are dropped', () => {
  assert.equal(S.keys('What is the difference between bagging and boosting?'), 'bagging boosting');
  assert.deepEqual(list(S.core('latest news on MRT fare')), ['mrt', 'fare']);
});
test('school short names and local things are written out', () => {
  assert.equal(S.local('NYP courses'), 'Nanyang Polytechnic courses Singapore');
  assert.equal(S.local('is NYP better than TP?'), 'is Nanyang Polytechnic better than Temasek Polytechnic Singapore');
  assert.equal(S.local('MRT fare increase?'), 'MRT fare increase Singapore');
  assert.equal(S.local('SP 500 index'), 'SP 500 index');
});
test('a page about the question comes before a page that shares one word', () => {
  const r = list(S.rank([{ t: 'Sky Blue Media', u: 'https://skybluemedia.se/', s: 'skybluemedia.se', x: 'sky blue agency', k: 'web', n: 0 }, { t: 'Why is the sky blue?', u: 'https://a.org/why-sky-blue', s: 'a.org', x: 'light is scattered', k: 'web', n: 1 }, { t: 'Cooking rice', u: 'https://b.org/rice', s: 'b.org', x: 'rice', k: 'web', n: 2 }], S.words('why is the sky blue'), S.pairs('why is the sky blue'), 'why is the sky blue'));
  assert.equal(r[0].s, 'a.org'); assert.ok(!r.some(x => x.s === 'b.org'));
});
test('the same page is listed once and links must be web links', () => {
  const p = { t: 'Entropy', s: 'a.org', x: 'entropy', k: 'web' };
  assert.equal(S.rank([{ ...p, u: 'https://www.a.org/entropy?x=1' }, { ...p, u: 'http://a.org/entropy/' }, { ...p, u: 'javascript:alert(1)' }], ['entropy']).length, 1);
});
test('only the useful part of a page is kept', () => {
  const r = S.pieces('Sign in to read more of our pages about trees and forests today.\n\nA random forest is a group of decision trees that vote on the answer together.\n\nBananas are yellow and they grow in warm places near the sea.', ['random', 'forest'], 500);
  assert.match(r.text, /group of decision trees/); assert.doesNotMatch(r.text, /Bananas|Sign in/); assert.equal(r.has, 2);
});
