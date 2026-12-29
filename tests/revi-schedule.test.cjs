/* Revi's own routines: reading "every morning at 8, summarise my inbox", and offering each one once on its day and time */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function load() {
  const store = new Map();
  const localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  const ctx = { localStorage, console, Date, JSON, Math, Set, Map, Object, Array, String, Number, RegExp };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'frontend/js/revi-schedule.js'), 'utf8'), ctx);
  return ctx.reviSchedule;
}
const ALL = [0, 1, 2, 3, 4, 5, 6];
const plain = x => JSON.parse(JSON.stringify(x));

test('reads when and what, in either order', () => {
  const R = load();
  const cases = [
    ['every morning at 8, summarise my inbox', { task: 'summarise my inbox', days: ALL, at: '08:00' }],
    ["every Friday, quiz me on this week's topics", { task: "quiz me on this week's topics", days: [5], at: '09:00' }],
    ["quiz me on this week's topics every Friday at 9 pm", { task: "quiz me on this week's topics", days: [5], at: '21:00' }],
    ['every weekday at 7pm brief me', { task: 'brief me', days: [1, 2, 3, 4, 5], at: '19:00' }],
    ['remind me to drink water every day at 3', { task: 'drink water', days: ALL, at: '15:00' }],
    ['every monday and thursday evening at 6:30, open my timetable', { task: 'open my timetable', days: [1, 4], at: '18:30' }],
    ['summarise my inbox daily at 8am', { task: 'summarise my inbox', days: ALL, at: '08:00' }],
    ['at 9 every night quiz me', { task: 'quiz me', days: ALL, at: '21:00' }],
    ['quiz me on chapter 5 every day', { task: 'quiz me on chapter 5', days: ALL, at: '09:00' }],
    ['Every Sunday at noon: plan my week', { task: 'plan my week', days: [0], at: '12:00' }],
  ];
  for (const [q, want] of cases) assert.deepEqual(plain(R.parse(q)), want, q);
  for (const q of ['what is a routine', 'what should I do every morning', 'tell me about the weather', 'every']) assert.equal(R.parse(q), null, q);
  assert.equal(R.when({ days: [1, 2, 3, 4, 5], at: '19:00' }), 'Weekdays at 7 pm');
  assert.equal(R.when({ days: [5], at: '08:30' }), 'Every Friday at 8:30 am');
});

test('a routine is due once on its day, from its time up to 3 hours late', () => {
  const R = load();
  const r = R.add({ task: 'summarise my inbox', days: [3], at: '08:00' }); // Wednesday
  const wed = (h, m = 0) => new Date(2027, 0, 6, h, m).getTime(); // 6 Jan 2027 is a Wednesday (not today, so adding it today cannot mark it as run)
  assert.equal(R.due(wed(7, 59)).length, 0, 'not before its time');
  assert.equal(R.due(wed(8, 0)).length, 1);
  assert.equal(R.due(wed(11, 30)).length, 0, 'too late after 3 hours');
  assert.equal(R.due(new Date(2027, 0, 7, 8).getTime()).length, 0, 'not on Thursday');
  R.mark(r, wed(8, 1));
  assert.equal(R.due(wed(9)).length, 0, 'only once a day');
  R.toggle(r.id);
  assert.equal(R.list()[0].on, false);
  R.remove(r.id);
  assert.equal(R.list().length, 0);
});

test('the same routine is not added twice', () => {
  const R = load();
  const a = R.add({ task: 'Brief me', days: ALL, at: '07:00' }), b = R.add({ task: 'brief me', days: ALL, at: '07:00' });
  assert.equal(a.id, b.id);
  assert.equal(R.list().length, 1);
  assert.equal(R.last().id, a.id);
});

test('each job knows how it can run by itself', () => {
  const R = load();
  assert.equal(R.kindOf('summarise my inbox'), 'mail');
  assert.equal(R.kindOf('brief me'), 'brief');
  assert.equal(R.kindOf('open my timetable'), 'page');
  assert.equal(R.kindOf("quiz me on this week's topics"), 'ask');
});
