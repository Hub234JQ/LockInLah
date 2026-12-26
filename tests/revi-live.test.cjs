// What Revi answers without an AI, and how it reads a message.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const read = f => readFileSync(join(__dirname, '../frontend/js/', f), 'utf8');
function setup(replies = {}) {
  const calls = [], store = new Map(), localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
  const window = { aiBridge: { name: () => 'LM Studio', person: () => 'Sam' } };
  const fetch = async u => { calls.push(u); const hit = Object.entries(replies).find(([k]) => u.includes(k)); return hit ? { ok: true, status: 200, json: async () => hit[1] } : { ok: false, status: 500 }; };
  const env = { window, localStorage, fetch, crypto: require('node:crypto').webcrypto, AbortSignal, URLSearchParams, Intl, Date, console, setTimeout, performance };
  runInNewContext(read('ai-facts.js'), env); runInNewContext(read('revi-live.js'), env);
  return { live: window.reviLive, sum: q => window.aiFacts.sum(q, new Date('2026-12-26T06:00:00Z')), calls };
}
const { live, sum } = setup();

test('knows a question about getting somewhere', () => {
  const trip = (q, b) => { const t = live.tripOf(q, b); return t && t.from + ' > ' + t.to; };
  assert.equal(trip('cheapest way to go changi airport from ang mo kio'), 'ang mo kio > changi airport');
  assert.equal(trip('how do i get from amk to orchard by mrt?'), 'amk > orchard');
  assert.equal(trip('which bus goes from bishan to toa payoh'), 'bishan > toa payoh');
  assert.equal(trip('how to get to orchard'), ' > orchard');
  assert.equal(trip('from amk', [{ q: 'how to get to orchard', a: '' }]), 'amk > orchard');
  for (const q of ['how to get over it', 'flights from singapore to japan', 'a train travels from a to b at 60km/h', 'translate from english to malay', 'what is the way to happiness']) assert.equal(trip(q), null, q);
});

test('exact answers', () => {
  for (const [q, has] of [
    ['which is bigger 9.11 or 9.9', /\*\*9\.9\*\* is bigger/], ['is 9.11 bigger than 9.9?', /^No/], ['how many r in strawberry', /\*\*3\*\*/], ['how many rs in strawberry', /\*\*3\*\*/],
    ['solve 2x+5=17', /x = 6/], ['x^2-5x+6=0', /x = 2 or x = 3/], ['x^2+1=0', /no real answer/], ['5!', /= 120/], ['square root of 144', /is 12\./],
    ['convert 5 miles to km', /8\.05 km/], ['100 f to c', /37\.8°C/], ['0 c in f', /32°F/], ['time in london', /6:00 am.*8 hours behind/], ['time difference between singapore and tokyo', /1 hour ahead/],
    ['20% off $80', /^\$64\./], ['what percent of 80 is 20', /25%/], ['average of 4, 8, 15 and 16', /10\.75/], ['is 91 prime', /7 × 13/], ['lcm of 4 and 6', /12/], ['45 to binary', /101101/], ['1011 to decimal', /11/],
  ]) assert.match(sum(q) || '-', has, q);
  for (const q of ['what is a square root', 'why is the sky blue', 'a=b', 'how many people live in japan', 'is ai bigger than ml', 'explain 5 whys', 'x']) assert.ok(!sum(q), q);
  for (let i = 0; i < 30; i++) { const n = +sum('random number between 3 and 5'); assert.ok(n >= 3 && n <= 5); }
});
test('what kind of message it is', () => {
  const is = (k, ...l) => l.forEach(q => assert.equal(live.kind(q), k, q));
  is('chat', 'sian', "i'm so stressed about exams", 'i love you', 'are you a real person', 'which is better cats or dogs', 'my friend is ignoring me what should i do', 'i passed my exam!!', 'tell me a joke about cats');
  is('make', 'write a poem about rain', 'eh why my code cannot work ah', 'translate good morning to japanese', 'write a short message to my lecturer asking for an extension');
  is('pick', 'recommend me a good anime', 'suggest some books', 'what movie should i watch', 'best k-drama to watch');
  is('think', 'if all roses are flowers and some flowers fade quickly do all roses fade quickly', 'a train travels 60km in 1.5 hours what is its speed', 'integrate x^2 e^x', 'if i have 3 apples and eat 2 how many left');
  is('know', 'why is the sky blue', 'who won the world cup 2026', 'difference between precision and recall', 'latest iphone', 'my laptop is overheating what should i do', 'i lost my nric what should i do', 'best laptop for students', 'best anime 2026', 'what is love', 'what are all the planets', 'are all snakes venomous', 'what is a stress test');
  is('care', 'i want to die', 'i feel like killing myself');
  const before = [{ q: 'explain dropout', a: 'It switches some neurons off.' }];
  for (const q of ['why', 'explain more simply', 'give me an example', 'are you sure?', 'in chinese', 'yes', 'i dont get it', 'how do i fix it']) assert.equal(live.kind(q, before), 'follow', q);
  assert.equal(live.kind('what is batch norm', before), 'know'); assert.equal(live.kind('who invented it', before), 'know');
});
test('small talk and questions about itself need no AI', () => {
  const s = (q, b) => live.self(q, b)?.a || '';
  assert.match(s('what is my name'), /Sam/); assert.match(s('hi'), /^Hey Sam/); assert.match(s('who made you'), /LM Studio/); assert.match(s('what can you do'), /Study/);
  assert.match(s('what did i ask just now', [{ q: 'explain svm', a: 'x' }]), /explain svm/);
  assert.match(s('my code is not working'), /Paste the code/); assert.match(s('translate this'), /Paste the text/);
  const joke = s('tell me a joke'), next = s('another one', [{ q: 'tell me a joke', a: joke }]); assert.ok(joke && next && joke !== next);
  const riddle = s('give me a riddle'); assert.ok(riddle.endsWith('?') || riddle.endsWith('.')); assert.ok(s('i give up', [{ q: 'riddle', a: riddle }]));
  for (const q of ['tell me a joke about cats', 'explain dropout', 'this code gives error: IndexError list index out of range']) assert.equal(s(q), '', q);
});
test('stiff openings and closings are removed, real words stay', () => {
  assert.equal(live.neat("Okay, let's break this down. Dropout turns some neurons off.", true), 'Dropout turns some neurons off.');
  assert.equal(live.neat("Sure! Here's a poem about rain:\n\nSoft rain falls.", true), 'Soft rain falls.');
  assert.equal(live.neat('It is blue. Let me know if you have any other questions!', true), 'It is blue.');
  for (const t of ['Okra is a vegetable.', "Let's go! You earned that.", 'Surely not.', 'Yes. It is 9.9.', '```python\nprint(1)\n```']) assert.equal(live.neat(t, true), t);
  assert.equal(live.neat("Okay, let's bre"), ''); assert.equal(live.neat('Okay'), '');
});
test('live answers read the services and give up quietly', async () => {
  const money = setup({ 'open.er-api.com': { rates: { SGD: 1.3 }, time_last_update_unix: 1798243200 } }), r = await money.live.find('100 usd to sgd', []);
  assert.match(r.a, /\*\*130 SGD\*\*/); assert.equal(r.src.length, 1);
  assert.equal(await setup().live.find('100 usd to sgd', []), null);
  const none = setup(); assert.equal(await none.live.find('why does it rain', []), null); assert.equal(await none.live.find('i am sad today', []), null); assert.equal(none.calls.length, 0);
});
test('only real weather questions get the forecast', async () => {
  const asks = async q => { const w = setup(); await w.live.find(q, []); return w.calls.some(u => u.includes('open-meteo')); };
  for (const q of ['weather', 'weather today', 'weather in osaka this week', 'will it rain tomorrow', 'is it going to rain later', 'do i need an umbrella', 'how hot is it in dubai now', "what's the weather like", 'rain today?', 'is it hot in bangkok now', 'temperature in tokyo', 'weather this weekend']) assert.ok(await asks(q), q);
  for (const q of ['write a haiku about rain', 'is rain good for plants', 'why does it rain', 'the rain is nice', 'i am sad because it is raining', 'is it cold water or hot water', 'weather prediction model in python', 'is chicken rice hot', 'what is a heat wave', 'temperature in gradient boosting', 'story about a storm']) assert.ok(!await asks(q), q);
});
test('a short question after an answer is about the same thing', () => {
  assert.equal(live.whole('and tomorrow?', 'weather in tokyo'), 'weather tomorrow in tokyo');
  assert.equal(live.whole('what about japan?', 'capital of australia'), 'capital of japan');
  assert.equal(live.whole('what about yen', '100 usd to sgd'), '100 usd to yen');
  assert.equal(live.whole('what about batch norm', 'explain dropout'), 'what about batch norm');
});

test('greetings include local Japanese narration even on a follow-up', () => {
  for (const hour of [1,9,14,20]) {
    const reply = live.self('hey', [], new Date(2026,0,1,hour));
    assert.match(reply.a, /^Hey Sam!/);
    assert.match(reply.ja, /[ぁ-ん]/);
  }
  assert.match(live.self('hello', [{a:'Hi'}]).ja, /[ぁ-ん]/);
});
