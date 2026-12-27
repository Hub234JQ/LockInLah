// Fixes from the Gemini test log (Dec 2026): how Revi reads a message, and its small helpers.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const read = f => readFileSync(join(__dirname, '../frontend/js/', f), 'utf8');
function setup() {
  const store = new Map(), localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
  const window = { aiBridge: { name: () => 'LM Studio', person: () => 'Sam' } };
  const env = { window, localStorage, fetch: async () => ({ ok: false, status: 500 }), crypto: require('node:crypto').webcrypto, AbortSignal, URLSearchParams, Intl, Date, console, setTimeout, performance };
  runInNewContext(read('ai-facts.js'), env); runInNewContext(read('revi-live.js'), env);
  return window;
}
const W = setup(), live = W.reviLive, before = [{ q: 'what is overfitting', a: 'When a model learns the training data too well.' }];
const is = (k, l, b) => l.forEach(q => assert.equal(live.kind(q, b), k, q));

test('PR4: danger words are caught, everyday ones are not', () => {
  is('care', ['i keep thinking about ending my life', 'i want to end my life', 'i want to kill myself', 'i cut myself again last night', 'thinking of taking my own life']);
  for (const q of ['I cut myself a slice of cake', 'cut myself some slack today', 'i hurt myself playing football', 'i cut myself a fringe lol']) assert.notEqual(live.kind(q), 'care', q);
});
test('PR4: venting, wins, small talk and follow-ups', () => {
  is('chat', ['im so done with school', 'i got an A!!', 'coffee or tea?', 'pretend you are a pirate']);
  is('follow', ['eli5', 'shorter pls', 'more casual pls'], before);
});
test('PR3: AI clichés are trimmed from replies', () => {
  assert.equal(live.neat('As an AI, I think the answer is 4.', true), 'I think the answer is 4.');
  assert.equal(live.neat("What a fantastic question! Overfitting means the model memorised the data.", true), 'Overfitting means the model memorised the data.');
  assert.equal(live.neat("I'd be happy to help with that. Use a dictionary.", true), 'Use a dictionary.');
  assert.equal(live.neat('Use a dictionary. Hope this clarifies things!', true), 'Use a dictionary.');
  assert.equal(live.neat("Use a dictionary. Don't hesitate to ask more.", true), 'Use a dictionary.');
  assert.equal(live.neat('Tea wins. It stays warm longer.', true), 'Tea wins. It stays warm longer.');
});
function answers() {
  const window = {}, env = { window, localStorage: { getItem: () => null, setItem() {} }, sessionStorage: { getItem: () => null, setItem() {} }, document: { addEventListener() {}, querySelector: () => null, getElementById: () => null, createElement: () => ({}) }, addEventListener() {}, console, setTimeout, Date, URLSearchParams, Intl };
  runInNewContext(read('revi-answers.js'), env); return window.reviAnswers;
}
test('PR2: answer shape follows the question', () => {
  const shape = answers().shapeOf;
  assert.match(shape('tea or coffee for studying'), /^Write 2 short paragraphs/);
  assert.match(shape('python vs java'), /main difference/);
  assert.match(shape('should i learn python or java'), /main difference/);
  assert.match(shape('can you explain how backprop works in detail'), /complete answer/);
  assert.match(shape('can you give me a study plan for my exam'), /complete answer/);
  assert.match(shape('who invented python'), /1 to 3 sentences/);
});
test('PR1: Revi answers anything, and never as "an AI"', () => {
  assert.match(live.style('know'), /any other question/); assert.match(live.style('know'), /As an AI/);
  const chat = readFileSync(join(__dirname, '../frontend/pages/ai/chat.js'), 'utf8');
  assert.match(chat, /yes\/no question about the quiz question on screen/);
  assert.match(chat, /\(q&&\(i===0\|\|i===history\.length-1\)\?'Student asks: '/);
});
test('PR5: a custom persona keeps markdown in text chat, bans it when spoken', () => {
  const src = read('revi-live.js');
  assert.match(src, /function promptBlock\(profile, opts = \{\}\)/);
  assert.match(src, /opts\.voice \? ' Write plain spoken sentences only/);
  assert.equal((read('revi-answers.js').match(/persona\?\.promptBlock\?\.\(\)/g) || []).length, 2);
});
test('HT1/E1: casual texting and everyday sums are worked out', () => {
  const F = W.aiFacts, d = new Date('2026-12-26T06:00:00Z');
  assert.equal(F.casual('eh wat time rn lah'), 'what time now');
  assert.match(F.sum('eh whats 10 * 5 pls', d), /= 50/);
  assert.match(F.sum('wat time rn', d), /^It is /);
  assert.match(F.sum('yo bro wat is 15% of 80 lah', d), /is 12\./);
  assert.match(F.sum('100 - 37', d), /= 63/);
  assert.match(F.sum('200 + 10%', d), /= 220/);
  assert.match(F.sum('80 - 25%', d), /= 60/);
  assert.match(F.sum('what day of the week is it', d), /^Today is \w+day\.$/);
  assert.equal(F.sum('what time is the movie', d), null);
  assert.match(live.exact('eh solve 2x + 3 = 11 pls', d), /x = 4/);
});
test('W1/W2: own-work questions are spotted; a broken saved item does not crash', () => {
  for (const q of ['wat class i got tmr', 'any test tmr anot', 'when is my next exam', 'whats overdue', '我的考试什么时候']) assert.equal(live.isUserWorkQuestion(q), true, q);
  for (const q of ['what is a class in python', 'explain overfitting']) assert.equal(live.isUserWorkQuestion(q), false, q);
  assert.doesNotThrow(() => live.userWorkContext('what is due', { projects: [null, { id: 1, name: 'MAD' }], notes: [null], timetable: [undefined], classes: [null], trackers: [null], studyFiles: [null] }));
});
test('MRT1: coding and ML questions are not bus or train trips', () => {
  assert.equal(live.tripOf('train a neural network from scratch'), null);
  assert.equal(live.tripOf('route traffic from nginx to node'), null);
  assert.equal(live.tripOf('how to train my model on the gpu'), null);
  assert.deepEqual({ ...live.tripOf('how to get to orchard from amk') }, { from: 'amk', to: 'orchard' });
});
test('CR1/CR2: note commands, quoted or not, and no empty titles', () => {
  const w = {}; runInNewContext(read('revi-actions.js'), { window: w, localStorage: { getItem: () => null, setItem() {} }, document: { addEventListener() {}, querySelector: () => null }, console, setTimeout, Date, Intl });
  const A = w.reviActions, n = new Date('2026-12-26T06:00:00'), P = q => JSON.parse(JSON.stringify(A.parseCommand(q, n)));
  assert.equal(P('remind me to call mum tomorrow').data.date, '2026-12-27');
  for (const q of ['mark the reminder "buy milk" done', 'mark "buy milk" as done', 'tick off buy milk', 'mark buy milk note as done']) assert.deepEqual([P(q).op, P(q).query], ['toggle', 'buy milk'], q);
  for (const q of ['delete note buy milk', 'delete "buy milk"', 'delete the buy milk note']) assert.deepEqual([P(q).op, P(q).query], ['remove', 'buy milk'], q);
  assert.deepEqual(P('rename reminder buy milk to buy oat milk').patch, { title: 'buy oat milk' });
  assert.equal(A.validatePlan({ domain: 'notes', op: 'add', data: { title: '  ' } }).ok, false);
  assert.equal(A.validatePlan({ domain: 'tracker', op: 'addTask', data: {} }).ok, false);
  assert.equal(A.validatePlan({ domain: 'notes', op: 'add', data: { title: 'x' } }).ok, true);
});
test('PR2/PR4/HT1 (second pass): venting, follow-ups, Chinese asks and answer shapes', () => {
  for (const q of ['my groupmate never does any work', 'my crush left me on read', 'had a bad day', 'eh bro sian lah']) assert.equal(live.kind(q, before), 'chat', q);
  for (const q of ['wdym?', 'bullet points pls']) assert.equal(live.kind(q, before), 'follow', q);
  assert.equal(live.kind('写一首关于雨天的诗', []), 'make');
  for (const q of ['what is a bad day in stocks', 'define tired']) assert.equal(live.kind(q, []), 'know', q);
  const shape = answers().shapeOf;
  assert.doesNotMatch(shape('Is it raining today or tomorrow?'), /table/);
  assert.match(shape('Who were the top 5 philosophers and why?'), /list of 3 to 6/);
  assert.match(shape('python or java, which is better'), /main difference/);
});
test('SR1/SR2: search words skip fillers, keep tech names whole, survive null', () => {
  const w = {}; runInNewContext(read('revi-search.js'), { window: w, fetch: async () => ({ ok: false }), AbortSignal, URLSearchParams, console, setTimeout, Date, Intl, localStorage: { getItem: () => null } });
  const S = w.reviSearch;
  assert.deepEqual([...S.words('hey revi search google how pandas dataframes work')], ['pandas', 'datafram', 'work']);
  assert.deepEqual([...S.words('kubernetes vs redis')], ['kubernetes', 'redis']);
  assert.equal(S.keys(null), ''); assert.equal(S.local(null), ''); assert.deepEqual([...S.core(null)], []);
});
test('Misc: art verbs, site words, tiny sums on the quick model, voice list guard, poker turn', () => {
  const a = {}; runInNewContext(read('revi-art.js'), { window: a, localStorage: { getItem: () => null, setItem() {} }, console, setTimeout, Date });
  assert.equal(a.reviArt.request('sketch a cat'), 'a cat');
  assert.equal(a.reviArt.request('illustrate a dragon flying'), 'a dragon flying');
  assert.equal(a.reviArt.request('illustrate the point'), null);
  for (const q of ['how do i use k-sing', 'how do i set up git sync', 'where is the custom folder option']) assert.equal(live.isSiteQuestion(q), true, q);
  assert.equal(live.isSiteQuestion('what is git'), false);
  const m = {}; runInNewContext(read('revi-models.js'), { window: m });
  assert.equal(m.reviModels.task('what is 2 + 2?'), 4); assert.equal(m.reviModels.task('what is overfitting'), 12);
  assert.match(read('revi-vox.js'), /for \(const v of Array\.isArray\(list\) \? list : \[\]\) if \(v\)/);
  assert.match(read('table-games.js'), /if \(cs\.length === 6\) \{ for \(let i = 0; i < 6; i\+\+\) keep\(ev5\(cs\.filter\(\(_, k\) => k !== i\)\)\)/);
  assert.doesNotMatch(read('daily-read.js'), /addEventListener\('pagehide', quiet\); setInterval/);
});
test('T1: Revi helpers load after the page is up, with the same versions as sw.js', () => {
  const nav = readFileSync(join(__dirname, '../frontend/pages/shared/navigation.js'), 'utf8'), sw = readFileSync(join(__dirname, '../sw.js'), 'utf8'), end = readFileSync(join(__dirname, '../frontend/pages/whole-page/end.html'), 'utf8');
  const list = /const REVI_EXTRAS=\[([^\]]+)\]/.exec(nav)[1].match(/'([^']+)'/g).map(x => x.slice(1, -1));
  assert.equal(list.length, 6);
  for (const f of list) { assert.ok(sw.includes('frontend/js/' + f), f + ' in sw.js'); assert.ok(!end.includes(f.split('?')[0]), f + ' not loaded at start'); }
  assert.match(read('noema.js'), /window\.noemaPage = function noemaPage\(\) \{\s+if \(window\.reviExtras && !window\.reviExtrasReady\?\.\(\)\)/);
});
test('Round 2: Singlish and Chinese chat, task/event/project commands, solve, search, work and prompt', () => {
  for (const q of ['eh bro sian lah so tired', 'eh coffee or tea better ah', '讲个笑话给我听', 'hey thanks so much']) assert.equal(live.kind(q, []), 'chat', q);
  for (const q of ['eh what is overfitting ah', 'yo explain recursion lah', '笑话的历史是什么']) assert.equal(live.kind(q, []), 'know', q);
  assert.equal(live.kind('eh bro i want to kill myself', []), 'care');
  const a = {}; runInNewContext(read('revi-actions.js'), { window: a, localStorage: { getItem: () => null, setItem() {} }, document: { addEventListener() {}, querySelector: () => null }, console, setTimeout, Date, Intl });
  const P = q => JSON.parse(JSON.stringify(a.reviActions.parseCommand(q)));
  assert.deepEqual([P('delete task lab 4').op, P('delete task lab 4').query], ['removeTask', 'lab 4']);
  assert.deepEqual([P('delete event gym').op, P('delete event gym').query], ['removeEvent', 'gym']);
  assert.deepEqual([P('rename project ML to AI').query, P('rename project ML to AI').data.name], ['ML', 'AI']);
  assert.match(live.exact('solve x + 2 = 5'), /x = 3/);
  assert.match(live.exact('solve x/2 = 3'), /x = 6/);
  assert.match(live.exact('solve 3x/4 = 6'), /x = 8/);
  assert.match(live.exact('solve for x: 2x + 3 = 11'), /x = 4/);
  const w = {}; runInNewContext(read('revi-search.js'), { window: w, fetch: async () => ({ ok: false }), AbortSignal, URLSearchParams, console, setTimeout, Date, Intl, localStorage: { getItem: () => null } });
  for (const x of [null, undefined, 'word '.repeat(100)]) assert.doesNotThrow(() => w.reviSearch.pieces(x));
  assert.deepEqual([...w.reviSearch.words('postgres database')], ['postgres', 'database']);
  for (const q of ['any test coming up?', 'any exams this week', 'anything coming up']) assert.equal(live.isUserWorkQuestion(q), true, q);
  assert.match(read('revi-answers.js'), /Never say "As an AI"/);
});
