const test = require('node:test'), assert = require('node:assert/strict');
global.window = globalThis; require('../frontend/js/ai-facts.js');
const now = new Date(2026, 11, 24, 13, 40), sum = q => aiFacts.sum(q, now);
test('dates are exact', () => {
  assert.match(sum('how many days until 14 feb'), /^52 days until Sunday,? 14 February 2027\. That is 7 weeks and 3 days\.$/);
  assert.match(sum('days until christmas?'), /^1 day until Friday/);
  assert.match(sum('how many days to feb 14 2027 ah'), /^52 days/);
  assert.match(sum('how many days between 1 jan and 1 feb'), /^31 days/);
  assert.match(sum('what day is 9 aug 2027'), /Monday/);
  assert.match(sum('what day is tomorrow'), /25 December 2026 is a Friday/);
  assert.match(sum('days since 1 dec'), /^23 days/);
  assert.match(sum('whats the date today'), /24 December 2026/);
  assert.equal(sum('how many days until my aml test'), null);
  assert.equal(sum('how many days until 31 feb'), null);
});
test('sums are exact', () => {
  assert.match(sum('what is 17% of 260'), /is 44\.2\./);
  assert.match(sum('15 percent of $1,200'), /is \$180\./);
  assert.equal(sum('12 x 7'), '12 x 7 = 84');
  assert.match(sum('what is (3+4)*2^3?'), /= 56$/);
  assert.match(sum('0.1+0.2'), /= 0\.3$/);
  assert.match(sum('100/8'), /= 12\.5$/);
  assert.match(sum('5/0'), /divide by zero/);
  for (const q of ['what is 5', 'what is python 3', '2026-12-24', 'what is overfitting', '1-2-', 'c++']) assert.equal(sum(q), null, q);
});
test('notes are found by their rare words', () => {
  const files = { 'L03 Trees': '# Trees\n\nA decision tree splits data by questions.\n\n# Pruning\n\nPruning cuts branches so the tree does not overfit.', 'L05 CNN': 'Max pooling keeps the largest value in each window of the feature map.' };
  assert.equal(aiFacts.notes('what is max pooling', files).title, 'L05 CNN');
  assert.equal(aiFacts.notes('explain pruning simply', files).title, 'L03 Trees');
  assert.equal(aiFacts.notes('who is the king of france', files), null);
  assert.equal(aiFacts.notes('hello', {}), null);
});
test('only questions about the outside world go to Wikipedia', () => {
  for (const q of ['who won the world cup 2026', 'when was singapore founded', 'what is the capital of mongolia', 'who is lee kuan yew', 'what is the tallest building', 'how tall is mount everest']) assert.equal(aiFacts.worldly(q), true, q);
  for (const q of ['what is dropout', 'What are pandas?', 'what does a volcano look like', 'what is the difference between l1 and l2', 'why', 'what is my next class', 'write python to split data', 'how do i fix this error', 'what should we study next', 'hello there revi', 'what can you do']) assert.equal(aiFacts.worldly(q), false, q);
});
test('the source is the page the answer came from', () => {
  const f = { from: 'wiki', pages: [{ title: 'Capital punishment in Mongolia', text: 'Abolished since 2016.', url: 'a' }, { title: 'Ulaanbaatar', text: 'Ulaanbaatar is the capital and largest city of Mongolia.', url: 'b' }] };
  assert.equal(aiFacts.source(f, 'Ulaanbaatar is the capital of Mongolia.\n\n- It is cold.').url, 'b');
  assert.equal(aiFacts.source(f, 'I am not sure.'), null);
  assert.equal(aiFacts.source({ from: 'none' }, 'x'), null);
  assert.match(aiFacts.tell({ from: 'none' }), /could not be looked up/);
  assert.equal(aiFacts.tell(null), '');
});
