import { test } from 'node:test';
import assert from 'node:assert/strict';
import S from '../frontend/js/study-helpers.js';

const good = '[\n  {\n    "t": "s",\n    "q": "Write SQL for product_code",\n    "c": "# table\\n# code | price",\n    "a": "SELECT product_code",\n    "k": [\n      "WHERE selling_price > 15"\n    ],\n    "l": "S1"\n  }\n]';
test('a clean reply, a fenced reply and an object with questions are all read', () => {
  assert.equal(S.readReply(good).items.length, 1);
  assert.equal(S.readReply('Here you go:\n```json\n' + good + '\n```\nDone!').items.length, 1);
  assert.equal(S.readReply('{"questions":' + good + '}').items.length, 1);
});
test('a reply copied with &#x20; and \\ at line ends is read', () => {
  const messy = good.split('\n').map(l => l.replace(/^ +/, m => '&#x20;' + m.slice(1)).replace(/_/g, '\\_') + '\\').join('\n').replace(/\\$/, '');
  const r = S.readReply(messy);
  assert.equal(r.items[0].q, 'Write SQL for product_code');
  assert.equal(r.items[0].c, '# table\n# code | price');
});
test('trailing commas, real line breaks and a cut-off reply', () => {
  assert.equal(S.readReply('[{"q":"a\nb","a":1,},]').items[0].q, 'a\nb');
  const cut = S.readReply('[{"q":"one"},{"q":"two"},{"q":"thr');
  assert.equal(cut.items.length, 2); assert.ok(cut.cut);
  assert.equal(S.readReply('Sorry, I cannot do that.').items, null);
});
const isnull = { question: 'Explain the difference between IS NULL and IS NOT NULL.', points: ['IS NULL checks for the absence of a value.', 'IS NOT NULL checks for the presence of a value.', 'IS NULL selects RQ8996 and RQ7601.', 'IS NOT NULL selects HG4953 and DT4732.'] };
test('a right answer in other words passes', () => {
  const r = S.gradeShort(isnull, 'IS NULL finds rows with no value, which are RQ8996 and RQ7601, while IS NOT NULL finds rows where a value is present: HG4953 and DT4732');
  assert.ok(r.correct, JSON.stringify(r)); assert.equal(r.tip, '');
  assert.ok(S.gradeShort({ question: 'What is overfitting?', points: ['The model memorises the training data', 'It performs poorly on new unseen data'] }, 'the model memorizes training data and performs badly on unseen data').correct);
});
test('same-meaning words count, opposite meaning does not', () => {
  const over = { points: ['Learns noise in training data', 'Does badly on new data'] };
  assert.ok(S.gradeShort(over, 'The model memorises noise from the training set so it performs poorly on unseen data.').correct);
  assert.equal(S.gradeShort(over, 'It works well on the exam.').correct, false);
});
test('wrong, empty and half answers do not pass', () => {
  assert.ok(!S.gradeShort(isnull, 'It is about databases').correct);
  assert.ok(!S.gradeShort(isnull, '').correct);
  const half = S.gradeShort(isnull, 'IS NULL selects RQ8996 and RQ7601');
  assert.ok(!half.correct); assert.equal(half.points[2].s, 2); assert.match(half.tip, /while/);
  assert.ok(!S.gradeShort({ points: ['WHERE selling_price > 15'] }, 'WHERE selling_price < 15').correct);
  assert.ok(!S.gradeShort({ points: ['The variable cannot be changed'] }, 'The variable can be changed').correct);
});
test('negated wrong answers fail polarity check and out-of-bounds MCQs are dropped', () => {
  const drop = S.gradeShort({ points: ['Dropout prevents overfitting', 'reduces variance'] }, 'Dropout does not prevent overfitting and increases variance.');
  assert.equal(drop.correct, false);
  assert.equal(drop.points[0].s, 0);

  const unsup = S.gradeShort({ points: ['It is unsupervised learning'] }, 'It is never unsupervised learning.');
  assert.equal(unsup.correct, false);
  assert.equal(unsup.points[0].s, 0);

  const relu = S.gradeShort({ points: ['ReLU outputs zero for negative inputs', 'linear for positive values'] }, 'ReLU does not output zero for negative inputs and is not linear for positive values.');
  assert.equal(relu.correct, false);
  assert.equal(relu.points[0].s, 0);
  assert.equal(relu.points[1].s, 0);

  const reply = S.readReply(JSON.stringify([
    { t: 'm', q: 'Valid?', o: ['A', 'B', 'C', 'D'], a: 2 },
    { t: 'm', q: 'Too high?', o: ['A', 'B', 'C', 'D'], a: 4 },
    { t: 'm', q: 'Negative?', o: ['A', 'B'], a: -1 },
    { t: 'm', q: 'Non-int?', o: ['A', 'B'], a: 0.5 },
    { t: 'm', q: 'Multi OOB?', o: ['A', 'B'], a: [0, 3] }
  ]));
  assert.equal(reply.items.length, 1);
  assert.equal(reply.items[0].q, 'Valid?');
});
test('class timetable with days across the top', () => {
  const it = (x, y, s) => ({ p: 1, x, y: -y, s });
  const r = S.readClasses([it(100, 20, 'Monday'), it(200, 20, 'Tuesday'), it(300, 20, 'Wednesday'), it(10, 50, '0900'), it(10, 80, '1000'), it(10, 110, '1100'),
    it(100, 48, 'ST0502'), it(100, 56, 'T2032'), it(100, 78, 'ST0502'), it(100, 86, 'T2032'), it(300, 110, 'ST0503 LAB')]);
  assert.deepEqual(r.map(c => [c.day, c.s, c.e, c.mod, c.loc]), [[1, 540, 660, 'ST0502', 'T2032'], [3, 660, 720, 'ST0503 LAB', '']]);
});
test('class timetable with days down the side and times inside', () => {
  const it = (x, y, s) => ({ p: 1, x, y: -y, s });
  const r = S.readClasses([it(10, 50, 'MON'), it(10, 100, 'TUE'), it(80, 46, '09:00 - 11:00'), it(80, 54, 'ST1501'), it(200, 46, '1pm'), it(80, 100, '2:00pm - 4:00pm'), it(80, 108, 'ST1502')]);
  assert.deepEqual(r.map(c => [c.day, c.s, c.e, c.mod]), [[1, 540, 660, 'ST1501'], [2, 840, 960, 'ST1502']]);
});
test('text with no days gives no classes', () => { assert.deepEqual(S.readClasses([{ p: 1, x: 1, y: 1, s: 'hello' }]), []); });
test('class timetable shown as a phone list', () => {
  const it = (x, y, s) => ({ p: 1, x, y: -y, s });
  const r = S.readClasses([it(20, 20, 'Monday'), it(20, 50, '09:00'), it(90, 50, '- 11:00'), it(20, 70, 'ST0502 LAB'), it(20, 90, 'T2031'), it(20, 130, 'Tuesday'), it(20, 160, '14:00 16:00'), it(80, 163, '-'), it(20, 180, 'LC0851'), it(20, 200, 'ONLINE')]);
  assert.deepEqual(r, [{ day: 1, s: 540, e: 660, mod: 'ST0502 LAB', kind: '', loc: 'T2031' }, { day: 2, s: 840, e: 960, mod: 'LC0851', kind: '', loc: 'ONLINE' }]);
});
test('a tall box lasts until its bottom edge, and a missing time label is filled in', () => {
  const it = (x, y, s, box) => ({ p: 1, x, y: -y, s, box }), tall = { x0: 90, x1: 185, y0: -40, y1: -160 };
  const r = S.readClasses([it(100, 20, 'Mon'), it(200, 20, 'Tue'), it(300, 20, 'Wed'), it(10, 90, '1000'), it(10, 130, '1100'), it(10, 170, '1200'), it(10, 210, '1300'), it(100, 50, 'ST0502', tall), it(100, 62, 'T2031', tall)]);
  assert.deepEqual(r.map(c => [c.day, c.s, c.e, c.mod, c.loc]), [[1, 540, 720, 'ST0502', 'T2031']]);
});
test('table picture clean-up: white text on a colour becomes dark on white, lines go', () => {
  const w = 400, h = 200, d = new Uint8ClampedArray(w * h * 4).fill(255), put = (x, y, c) => d.set([...c, 255], (y * w + x) * 4);
  for (let y = 40; y < 160; y++) for (let x = 50; x < 350; x++) put(x, y, [30, 100, 200]);
  for (let x = 0; x < w; x++) { put(x, 20, [90, 90, 90]); put(x, 21, [90, 90, 90]); }
  for (let y = 90; y < 104; y++) for (let x = 100; x < 104; x++) put(x, y, [255, 255, 255]);
  const boxAt = S.cleanTable(d, w, h), v = (x, y) => d[(y * w + x) * 4];
  assert.ok(v(101, 95) < 60); assert.equal(v(200, 95), 255); assert.equal(v(200, 20), 255);
  const b = boxAt(110, 95); assert.deepEqual([b.x0, b.x1, b.y0, b.y1], [50, 349, 40, 159]);
});

test('module codes read with a dollar sign still count', () => {
  const cells = '109,-23 Mon ; 215,-23 Tue ; 319,-23 Wed ; 426,-23 Thu ; 531,-23 Fri ; 10,-49 08:00 ; 288,-49 S$T2413 ; 287,-65 T2134 ; 10,-96 09:00 ; 77,-96 S$T0502 ; 498,-96 ST2413 ; 76,-113 T2031 ; 498,-113 T2132 ; 11,-144 10:00 ; 182,-144 LC0851 ; 182,-160 LT19A ; 11,-192 11:00 ; 393,-192 $T0510 ; 392,-208 T1631 ; 11,-239 12:00 ; 11,-287 13:00 ; 11,-334 14:00 ; 11,-382 15:00'.split(' ; ').map(c => { const [, x, y, s] = /^(\d+),(-\d+) (.*)$/.exec(c); return { p: 1, x: +x, y: +y, s }; });
  assert.deepEqual([...STUDY.readClasses(cells)].map(c => c.day + ' ' + c.mod), ['1 ST0502', '2 LC0851', '3 ST2413', '4 ST0510', '5 ST2413']);
});
