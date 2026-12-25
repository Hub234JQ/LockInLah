/* The right answer must not be easy to spot: it is not the longest choice more often than chance, and never stands out by its length. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', 'frontend', 'pages', 'quiz', file), 'utf8');
const B = new Function(read('aml-questions.js').replace(/^let .*$/gm, '') + ';return B')();
const one = B.filter(q => q.t === 'm' && typeof q.a === 'number');
const fairOptions = new Function(/function fairOptions\(q\)\{[\s\S]*?\n\}/.exec(read('question-bank.js'))[0] + ';return fairOptions')();

test('every question has 4 different choices and a right answer that exists', () => {
  for (const q of B.filter(q => q.t === 'm')) {
    assert.equal(new Set(q.o).size, 4, q.id);
    for (const a of [].concat(q.a)) assert.ok(q.o[a], q.id);
  }
});
test('the right answer does not stand out by its length', () => {
  const length = i => o => o.length + i, others = q => q.o.filter((_, i) => i !== q.a).map(length(0));
  const out = one.filter(q => q.o[q.a].length > Math.max(...others(q)) * 1.25 + 4).map(q => q.id);
  assert.deepEqual(out, []);
  const longest = one.filter(q => q.o[q.a].length > Math.max(...others(q))).length;
  assert.ok(longest / one.length < 0.33, `the right answer is the longest in ${longest} of ${one.length}`);
});
test('a long right answer written by an AI is cut to its first part and the rest goes to the explanation', () => {
  const q = { t: 'm', q: 'x', a: 1, e: 'Both scores are low.', o: ['Leakage', 'Underfitting: too strong a penalty removed almost every feature', 'Overfitting', 'A perfect fit'] };
  const r = fairOptions(q);
  assert.equal(r.o[1], 'Underfitting');
  assert.equal(r.e, 'Underfitting: too strong a penalty removed almost every feature. Both scores are low.');
  assert.ok(q.o[1].includes('penalty'), 'the saved question stays the same');
});
test('code, short choices, multi-answer and written questions are left alone', () => {
  for (const q of [
    { t: 'm', a: 0, o: ["df.drop(columns=['a', 'b', 'c'], inplace=False)", 'df.x', 'df.y', 'df.z'] },
    { t: 'm', a: 0, o: ['a: 1', 'b', 'c', 'd'] },
    { t: 'm', a: [0, 1], o: ['a long answer: with a reason that goes on and on', 'b', 'c', 'd'] },
    { t: 's', a: 'text' }]) assert.equal(fairOptions(q), q);
});
