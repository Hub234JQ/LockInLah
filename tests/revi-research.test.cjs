const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), vm = require('vm'), path = require('path');
const load = f => { const window = { addEventListener() {} }; const ctx = { window, document: { querySelector: () => null, getElementById: () => null }, addEventListener() {}, AbortSignal, performance, requestAnimationFrame: () => 0, cancelAnimationFrame() {}, localStorage: { getItem: () => null, setItem() {} } }; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'frontend', 'js', f), 'utf8'), ctx); return window; };
test('research requests are recognised, ordinary questions are not', () => {
  const { reviResearch: R } = load('revi-research.js');
  assert.equal(R.wants('research virtual reality'), 'virtual reality');
  assert.equal(R.wants('Can you research the moon for me?'), 'moon');
  assert.equal(R.wants('deep dive into black holes'), 'black holes');
  assert.equal(R.wants('what is research'), null);
  assert.equal(R.wants('open timetable'), null);
});
test('flow marks each step once and ends with times', () => {
  const { reviFlow: F } = load('revi-flow.js');
  F.ask('text'); F.route('ai'); F.at('reply'); F.at('reply'); F.end();
  const s = F.state();
  assert.equal(s.route, 'ai'); assert.equal(s.run, false);
  for (const k of ['understood', 'ai', 'reply']) assert.ok(s.at[k]?.done, k);
  assert.ok(!s.at.mic);
});
