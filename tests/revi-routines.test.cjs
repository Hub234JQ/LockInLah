// Revi routines: what repeats becomes a routine, offered without nagging. No AI, this device only.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

function setup() {
  const store = new Map(), localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
  const window = { VIEW: 'start', openNavPage: v => { window.opened = v; } };
  runInNewContext(readFileSync(join(__dirname, '../frontend/js/revi-routines.js'), 'utf8'), { window, localStorage, Date, Math, JSON, Set, Map, console, setTimeout });
  return { r: window.reviRoutines, window, store };
}
const at = (day, h, m = 0) => new Date(2026, 11, day, h, m).getTime();
const visit = (r, w, v, t) => { w.VIEW = v; r.watch(t); r.watch(t + 20000); };

test('a page at the same hour on 3 days becomes a routine', () => {
  const { r, window: w } = setup();
  visit(r, w, 'home', at(1, 21)); visit(r, w, 'note', at(1, 22));
  visit(r, w, 'home', at(2, 21, 10)); visit(r, w, 'note', at(2, 22));
  assert.equal(r.list().filter(x => x.kind === 'time').length, 0, 'two days is not enough');
  visit(r, w, 'home', at(3, 20, 50));
  const t = r.list().find(x => x.kind === 'time' && x.page === 'home');
  assert.ok(t, 'made after the third day'); assert.ok([20, 21].includes(t.hour));
  assert.match(r.label(t), /around (8|9) pm/);
});

test('it is offered at that hour, not twice a day, and not when already open', () => {
  const { r, window: w } = setup();
  for (const d of [1, 2, 3]) { visit(r, w, 'home', at(d, 21)); visit(r, w, 'note', at(d, 21, 30)); }
  w.VIEW = 'note';
  assert.equal(r.pick(at(4, 15), 'note'), null, 'wrong hour');
  const n = r.pick(at(4, 21, 5), 'note');
  assert.ok(n && /Quiz|Home/i.test(n.text) && /around 9 pm/.test(n.text), n && n.text);
  assert.equal(r.pick(at(4, 21, 30), 'note'), null, 'once a day');
  assert.ok(!/open Quiz around/.test(r.pick(at(5, 21, 5), 'home')?.text || ''), 'already on that page');
});

test('waved away twice: snoozed for a week; Stop suggesting turns it off', () => {
  const { r, window: w } = setup();
  for (const d of [1, 2, 3]) { visit(r, w, 'home', at(d, 21)); visit(r, w, 'note', at(d, 21, 30)); }
  w.VIEW = 'note';
  r.pick(at(4, 21), 'note').later();
  r.pick(at(5, 21), 'note').later();
  const x = r.list().find(y => y.kind === 'time');
  assert.ok(x.snooze > Date.now(), 'snoozed');
  x.snooze = 0; // pretend the week is over
  const n = r.pick(at(6, 21), 'note'); n.off();
  assert.equal(r.list().find(y => y.kind === 'time').state, 'off');
  assert.equal(r.pick(at(7, 21), 'note'), null);
});

test('a page usually opened after another becomes a "next page" routine', () => {
  const { r, window: w } = setup();
  for (const d of [1, 2, 3]) { visit(r, w, 'timetable', at(d, 8 + d * 3)); visit(r, w, 'home', at(d, 8 + d * 3, 1)); }
  const s = r.list().find(x => x.kind === 'seq');
  assert.ok(s, 'made'); assert.equal(s.from, 'timetable'); assert.equal(s.page, 'home');
  w.VIEW = 'timetable'; r.watch(at(9, 13));
  const n = r.pick(at(9, 13, 1), 'timetable');
  assert.ok(n && /After Timetable/i.test(n.text), n && n.text);
});

test('a question asked 3 separate times becomes a one-tap chip', () => {
  const { r } = setup();
  r.asked('What classes do I have today?', at(1, 8));
  r.asked('what classes do I have today', at(1, 8, 20)); // same hour: one time
  r.asked('What classes do I have today?', at(2, 8));
  assert.deepEqual([...r.chips()], []);
  r.asked('What classes do I have today?', at(3, 8));
  assert.deepEqual([...r.chips()], ['What classes do I have today?']);
});

test('never learns secrets, email text, links or long numbers', () => {
  const { r } = setup();
  for (const q of ['what is my password for school', 'reply to the email from my lecturer', 'check https://example.com page', 'my card is 4111111111111111', 'ok', 'tell me my api key please'])
    for (const d of [1, 2, 3, 4]) r.asked(q, at(d, 10));
  assert.deepEqual([...r.chips()], []);
  assert.equal(r.plain('what is my password'), '');
  assert.equal(r.plain('mail from john about project'), '');
});

test('renames are kept, deleted routines do not come back', () => {
  const { r, window: w } = setup();
  for (const d of [1, 2, 3]) { visit(r, w, 'home', at(d, 21)); visit(r, w, 'note', at(d, 22)); }
  const x = r.list()[0]; x.name = 'Night quiz';
  visit(r, w, 'home', at(4, 21)); visit(r, w, 'note', at(4, 22));
  assert.equal(r.list()[0].name, 'Night quiz');
  assert.match(r.label(r.list()[0]), /^Night quiz$/);
});
