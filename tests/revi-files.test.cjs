// Reading a request about a file, and changing Word, PowerPoint, Excel, CSV and text without losing the rest.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const O = require('../frontend/js/revi-office.js'), E = require('../frontend/js/revi-edit.js'), P = require('../frontend/js/revi-plan.js');

const pack = parts => O.pack(new Map(Object.entries(parts)));
const wrap = (d, kind) => ({ kind, ext: kind, d, blocks: () => kind === 'xlsx' ? [] : d.blocks(), title: n => d.title?.(n), names: () => d.names?.() || [], rows: n => d.rows(n).map(r => r.map(c => c.v)), slides: () => d.slides?.() || 0, text: () => kind === 'xlsx' ? d.names().map(n => d.rows(n).map(r => r.map(c => c.v).join(', ')).join('\n')).join('\n') : d.blocks().map(b => b.text).join('\n') });
const MD = '# Photosynthesis Report\n\nPlants make **glucose** from light. It hapens in the leaf.\n\n## Results\n\n- Oxygen is released\n- Water is used\n\n| Name | Score |\n|---|---|\n| Ali | 78 |\n| Mei | 91 |\n';
const docx = () => { const p = pack(E.docxParts(E.blocksOf(MD), 'x')); return [wrap(O.word(p), 'docx'), p]; };
const pptx = () => { const p = pack(E.pptxParts(E.blocksOf('# Cells\n\nA talk\n\n## One\n\n- a\n- b\n\n## Two\n\n- c\n\n## Three\n\n- d\n'), 'x')); return [wrap(O.deck(p), 'pptx'), p]; };
const xlsx = () => { const p = pack(E.xlsxParts([{ name: 'Marks', rows: [['Name', 'Test 1', 'Test 2', 'Total'], ['Ali', 40, 55, '=B2+C2'], ['Mei', 88, 91, '=B3+C3'], ['Raj', 62, 47, '=B4+C4']] }, { name: 'Info', rows: [['Best'], ['=MAX(Marks!D2:D4)']] }])); return [wrap(O.book(p), 'xlsx'), p]; };
const image = { kind: 'image', ext: 'jpg', size: () => ({ w: 1200, h: 800 }), blocks: () => [], text: () => '' };
const pdf = (n = 5, fields = []) => ({ kind: 'pdf', ext: 'pdf', pages: () => n, fields: () => fields, blocks: () => [], text: () => '', title: () => null });
const csv = () => E.csvDoc('Name,Age,City\r\nAli,17,Tampines\r\nMei,18,"Ang Mo Kio, North"\r\n', 'csv');
const ops = (t, d, s) => P.read(t, d, s).ops, q = (t, d, s) => P.read(t, d, s).ask;

test('XML comes out exactly as it went in', () => {
  for (const s of ['<?xml version="1.0"?>\n<a x="1" y=\'2\'><!-- c --><b/>t &amp; u<c z="a>b"></c></a>', '<w:t xml:space="preserve"> hi </w:t>']) assert.equal(O.xml(O.parse(s)), s);
  assert.throws(() => O.parse('<a><b></a>'));
});
test('Word: a change keeps the bold of the words around it', () => {
  const [d, p] = docx(), b = d.blocks().find(x => /glucose/.test(x.text)); d.d.set(b.id, 'Green plants make glucose from light. It happens in the leaf.');
  const x = p.raw('word/document.xml'); assert.match(x, /<w:b\/><\/w:rPr><w:t xml:space="preserve">glucose<\/w:t>/); assert.match(x, /happens/); assert.deepEqual(p.changed(), ['word/document.xml']);
});
test('Word: add, remove, format and table rows', () => {
  const [d] = docx(), w = d.d; assert.equal(w.swap('oxygen', 'O2'), 1); w.refresh(); assert.equal(w.insert(w.blocks().find(b => /O2/.test(b.text)).id, 'New point'), 1); w.refresh();
  const list = w.blocks().map(b => b.text), i = list.indexOf('New point'); assert.match(list[i - 1], /O2/); assert.equal(w.blocks()[i].role, 'bullet');
  assert.ok(w.addRow(1, ['Raj', '66'])); w.refresh(); assert.deepEqual(w.tables()[0].at(-1), ['Raj', '66']); assert.ok(w.remove(w.blocks().find(b => /Water/.test(b.text)).id)); w.refresh(); assert.ok(!w.blocks().some(b => /Water/.test(b.text)));
  assert.equal(w.format('all', { find: 'leaf', bold: true, highlight: 'yellow' }), 1);
});
test('PowerPoint: slides move, go, and are added', () => {
  const [d, p] = pptx(), k = d.d, titles = () => { k.refresh(); return Array.from({ length: k.slides() }, (_, i) => k.title(i + 1)?.text); };
  assert.deepEqual(titles(), ['Cells', 'One', 'Two', 'Three']); k.moveSlide(4, 2); assert.deepEqual(titles(), ['Cells', 'Three', 'One', 'Two']); k.dropSlide(3); assert.deepEqual(titles(), ['Cells', 'Three', 'Two']); k.addSlide(1, 'New', ['x', 'y']); assert.deepEqual(titles(), ['Cells', 'New', 'Three', 'Two']); k.copySlide(2); assert.deepEqual(titles(), ['Cells', 'New', 'New', 'Three', 'Two']);
  assert.ok(!p.names().includes('ppt/slides/slide2.xml') || p.raw('ppt/_rels/presentation.xml.rels').includes('slide2.xml')); O.check(pack(E.pptxParts(E.blocksOf('# a'), 'x')), p);
});
test('Excel: formulas follow rows, columns and sheet names', () => {
  const [d] = xlsx(), b = d.d, f = r => b.formula('Marks', r); assert.ok(b.set('Marks', 'B2', '60')); b.finish(); assert.equal(b.value('Marks', 'D2'), 115); assert.equal(b.value('Info', 'A2'), 179);
  assert.equal(b.addRow('Marks', ['Zed', 1, 2]), 5); b.finish(); assert.equal(f('D5'), 'B5+C5'); assert.equal(b.value('Marks', 'D5'), 3); assert.equal(b.formula('Info', 'A2'), 'MAX(Marks!D2:D5)');
  assert.ok(b.dropRow('Marks', 3)); assert.equal(f('D3'), 'B3+C3'); assert.equal(b.formula('Info', 'A2'), 'MAX(Marks!D2:D4)'); assert.ok(b.rename('Marks', 'My marks')); assert.equal(b.formula('Info', 'A2'), "MAX('My marks'!D2:D4)");
  assert.equal(b.sort('My marks', 'Total', true), true); b.finish(); assert.deepEqual(b.rows('My marks').slice(1).map(r => r[3].v), [115, 109, 3]); assert.ok(b.dropColumn('My marks', 'Test 1')); assert.equal(b.formula('My marks', 'C2'), '#REF!+B2');
});
test('Excel: sums that Excel would give', () => {
  const V = { A1: 1, A2: 2, A3: 3, B1: 'x', B2: '' }, cell = (n, r) => V[r.replace(/\$/g, '')] ?? '', range = (n, a, b) => { const p = O.refOf(a), s = O.refOf(b), o = []; for (let r = p.r; r <= s.r; r++) for (let c = p.c; c <= s.c; c++) o.push(cell(n, O.colName(c) + r)); return o; }, c = f => O.calc(f, cell, range, 'S');
  for (const [f, v] of [['SUM(A1:A3)', 6], ['AVERAGE(A1:A3)*2', 4], ['IF(A1>=1,"Yes","No")', 'Yes'], ['-A2^2', 4], ['ROUND(10/3,2)', 3.33], ['COUNTIF(A1:A3,">1")', 2], ['B1&"-"&A1', 'x-1'], ['10%*A2', .2], ['IFERROR(1/0,"none")', 'none'], ['MAX(A1:A3)-MIN(A1:A3)', 2]]) assert.equal(c(f), v, f);
  for (const f of ['VLOOKUP(1,A1:B2,2)', 'SUM(A1', 'A1 A2', '1/0']) assert.throws(() => c(f), undefined, f);
  assert.equal(O.shift('A1+$B$2+SUM(C$1:C3)', 1, 1), 'B2+$B$2+SUM(D$1:D4)'); assert.equal(O.moved('A5+"A5"+Other!A5', 'S', 'S', 'r', 2, 1), 'A6+"A5"+Other!A5');
});
test('CSV and text: only the lines that change are written again', async () => {
  const c = csv(); assert.ok(c.apply({ op: 'cell', cell: 'B2', value: '20' }).ok); assert.ok(c.apply({ op: 'addColumn', title: 'Next', formula: '=B2+1' }).ok); assert.equal(await c.save().text(), 'Name,Age,City,Next\r\nAli,20,Tampines,21\r\nMei,18,"Ang Mo Kio, North",19\r\n');
  const t = E.textDoc('a\r\n  b\r\nc\r\n', 'txt'); assert.ok(t.apply({ op: 'set', id: 'L2', text: '  z' }).ok); assert.ok(t.apply({ op: 'insert', after: 'end', text: 'd' }).ok); assert.equal(await t.save().text(), 'a\r\n  z\r\nc\r\nd\r\n'); assert.ok(!t.apply({ op: 'replace', find: 'nothere', with: 'x' }).ok);
  const j = E.textDoc('{"a": 1}', 'json'); j.apply({ op: 'replace', find: '1', with: '1,,' }); assert.ok(j.valid());
});
test('file types: what can be opened and what cannot', () => {
  for (const [n, k] of [['a.docx', 'docx'], ['b.PPTX', 'pptx'], ['c.xlsx', 'xlsx'], ['d.pdf', 'pdf'], ['e.jpeg', 'image'], ['f.csv', 'csv'], ['g.py', 'text'], ['h.ipynb', 'ipynb'], ['i.zip', 'zip'], ['j.json', 'text']]) assert.equal(E.kindOf(n).kind, k, n);
  for (const n of ['a.doc', 'b.gif', 'c.mp4', 'd.exe', 'e.xlsm', 'f.heic']) assert.ok(E.kindOf(n).why, n);
});
test('clear requests are done without a question or an AI', () => {
  const [d] = docx(), [s] = pptx(), [x] = xlsx(), title = d.title().id;
  assert.deepEqual(ops('pls change the title to My Report', d), [{ op: 'set', id: title, text: 'My Report' }]); assert.deepEqual(ops('Can you replace "glucose" with "sugar"?'.replace('?', ''), d), [{ op: 'replace', find: 'glucose', with: 'sugar' }]); assert.deepEqual(ops('change Ali to Alicia', d), [{ op: 'replace', find: 'Ali', with: 'Alicia' }]); assert.deepEqual(ops('make the title red and bold', d)[0], { op: 'format', id: title, bold: true, color: 'red' }); assert.deepEqual(ops('highlight oxygen', d), [{ op: 'format', find: 'oxygen', highlight: 'yellow' }]);
  assert.deepEqual(ops('delete slide 2 and 3', s).map(o => o.slide), [3, 2]); assert.deepEqual(ops('remove the last slide', s), [{ op: 'deleteSlide', slide: 4 }]); assert.deepEqual(ops('move slide 4 to the start', s), [{ op: 'moveSlide', from: 4, to: 1 }]); assert.deepEqual(ops('change slide 2 title to Hello', s), [{ op: 'set', id: 's2.1', text: 'Hello' }]);
  assert.deepEqual(ops('set B2 to 50', x), [{ op: 'cell', cell: 'B2', value: '50' }]); assert.deepEqual(ops('sort by total highest first', x), [{ op: 'sort', column: 'total', down: true }]); assert.deepEqual(ops('add a total row', x), [{ op: 'total', fn: 'SUM' }]); assert.deepEqual(ops('highlight test 1 below 50 in red', x)[0].where, { column: 'test 1', test: '<', value: '50' }); assert.deepEqual(ops('remove Mei', x), [{ op: 'deleteRow', row: 3 }]);
  assert.deepEqual(ops('delete pages 2-3', pdf()), [{ op: 'deletePages', pages: [2, 3] }]); assert.deepEqual(ops('rotate page 1 left', pdf())[0].by, 270); assert.deepEqual(ops('split into single pages', pdf()), [{ op: 'split', every: 1 }]); assert.deepEqual(ops('watermark DRAFT', pdf()), [{ op: 'watermark', text: 'DRAFT' }]); assert.deepEqual(ops('add "Ali Tan" at the top right of page 2', pdf())[0], { op: 'addText', text: 'Ali Tan', pages: [2], where: 'top right' }); assert.deepEqual(ops('fill in name: Ali, class is AA1', pdf(1, [{ name: 'Name', type: 'text' }, { name: 'Class', type: 'text' }])), [{ op: 'fill', fields: { Name: 'Ali', Class: 'AA1' } }]);
  assert.deepEqual(ops('crop to a square and make it brighter', image).map(o => o.op), ['crop', 'brightness']); assert.deepEqual(ops('resize to 800x600', image), [{ op: 'resize', width: 800, height: 600 }]); assert.deepEqual(ops('add text "Hello and bye" at the top', image), [{ op: 'text', text: 'Hello and bye', where: 'top' }]); assert.deepEqual(ops('make it under 200kb', image), [{ op: 'compress', kb: 200 }]); assert.equal(ops('convert to png', image)[0].to, 'png'); assert.deepEqual(ops('blur the top left corner', image), [{ op: 'blur', box: 'top left' }]);
  assert.equal(P.read('convert to pdf', d).convert, 'pdf'); assert.equal(P.read('save as word', pdf()).convert, 'docx');
});
test('unclear requests get one short question with answers', () => {
  const [d] = docx(), [s] = pptx(), [x] = xlsx();
  for (const [t, f] of [['', d], ['fix it', d], ['make it better', s], ['edit this file', x], ['change the title', d], ['resize it', image], ['blur the face', image], ['crop it', image], ['rotate', image], ['remove a page', pdf()], ['change the word NYP to SP', pdf()], ['sort it', x], ['delete slide 9', s], ['split it', pdf()]]) { const a = q(t, f); assert.ok(a, t); assert.ok(a.q.length < 260, t); assert.ok(a.options.length <= 4, t); }
  assert.match(q('change happens to occurs', d).q, /Did you mean “hapens”/); assert.equal(q('blur the face', image).type, 'area'); assert.ok(P.read('remove the background', image).no); assert.ok(P.read('translate it to Malay', d).ai); assert.equal(P.read('change the word NYP to SP', pdf(), { how: 'A Word file' }).as, 'docx');
});
test('a file job, a new file, or just a question', () => {
  const f = [{ name: 'a.docx' }], w = (t, o) => P.wants(t, o);
  for (const t of ['', 'fix the spelling', 'change A to B', 'chapter 3', 'turn this into slides']) assert.equal(w(t, { files: f }), 'work', t); for (const t of ['what is this about?', 'explain page 2', 'summarise this', 'how many words are there?']) assert.equal(w(t, { files: f }), null, t);
  for (const t of ['make me a word document about cells', 'create a powerpoint on World War 2', 'make an excel sheet for my budget', 'generate a pdf about sleep']) assert.equal(w(t), 'work', t); for (const t of ['make me a quiz', 'write a poem', 'what is a pdf', 'change my theme', 'make a plan for today', 'delete slide 2', 'how do i make a powerpoint?', 'write an essay about sleep']) assert.equal(w(t), null, t);
  for (const t of ['now make the title shorter', 'delete slide 2', 'undo', 'change "a" to "b"']) assert.ok(w(t, { now: {} }), t); for (const t of ['what is photosynthesis?', 'add a reminder for tomorrow', 'thanks', 'make me a quiz']) assert.equal(w(t, { now: {} }), null, t);
  assert.deepEqual(P.creates('make me a 5 slide powerpoint about cells'), { what: 'pptx', topic: 'cells', count: 5, explicit: true }); assert.equal(P.creates('make a word document').topic, ''); assert.equal(P.creates('make a file about cells').what, '');
});
test("the AI's plan is checked against the file", () => {
  const [d] = docx(), id = d.title().id, c = (edits, goal) => P.check({ edits }, d, goal);
  assert.equal(c([{ op: 'set', id: `[${id}]`, text: 'Short' }], 'make the title shorter').ops[0].id, id); assert.equal(c([{ op: 'delete', id }], 'fix the spelling').ops.length, 0); assert.equal(c([{ op: 'delete', id }], 'remove the title').ops.length, 1);
  for (const e of [{ op: 'eval', code: 'x' }, { op: 'set', id: 'p99', text: 'x' }, { op: 'replace', find: 'not there', with: 'x' }, { op: 'set', id, text: '[new title here]' }, null]) assert.equal(c([e], 'x').ops.length, 0);
  const B = [{ id: 'p1', text: 'It hapens in 2024.' }], k = (text, g = 'fix the spelling') => P.checkChunk({ changes: [{ id: 'p1', text }] }, B, g); assert.equal(k('It happens in 2024.').length, 1); assert.equal(k('It happens in 2025.').length, 0); assert.equal(k('Completely different words about something else entirely.').length, 0); assert.equal(k('Ia berlaku pada 2024.', 'translate to Malay').length, 1);
});
