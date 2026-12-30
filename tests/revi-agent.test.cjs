// Revi as an agent: which app action a chat message asks for, and when Revi must ask Yes / No first.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const read = f => readFileSync(join(__dirname, '../frontend/js/', f), 'utf8');
function setup(bridge = {}) {
  const store = new Map(), localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
  const saved = [];
  const crud = {
    notes: { list: () => [{ id: 'n1', title: 'buy milk', text: 'buy milk' }], add: d => (saved.push(['note', d]), { ok: true, id: 'n2', label: d.title, snapshot: [] }), remove: id => ({ ok: true, id, label: 'buy milk', snapshot: [] }) },
    timetable: { list: () => [], addEvent: d => (saved.push(['event', d]), { ok: true, id: 'e1', label: d.title, snapshot: {} }) },
    tracker: { list: () => [] },
  };
  const window = { aiBridge: { crud, today: () => ({ topics: [{ name: 'Networking', n: 10, tried: 8, right: 3 }, { name: 'Databases', n: 10, tried: 5, right: 5 }, { name: 'Security', n: 6, tried: 0, right: 0 }], next: [{ title: 'Networking test', days: 4 }] }), pages: () => [['home', 'Quiz'], ['weather', 'Weather']], ...bridge } };
  const env = { window, localStorage, AbortSignal, Date, console, setTimeout, clearTimeout, JSON, structuredClone };
  runInNewContext(read('revi-actions.js'), env); runInNewContext(read('revi-agent.js'), env);
  return { agent: window.reviAgent, saved, window };
}
const { agent } = setup();
const tool = q => agent.route(q)?.tool || null;

test('clear asks are read without AI', () => {
  for (const [q, want] of [
    ['open the weather page', 'open_page'], ['go to my quiz', 'open_page'], ['Hey Revi, take me to settings please', 'open_page'],
    ['start a quiz on networking', 'start_quiz'], ['quiz me on Databases', 'start_quiz'], ['start a networking quiz', 'start_quiz'], ['quiz me', 'start_quiz'],
    ['resume my last quiz', 'resume_quiz'], ['continue the quiz', 'resume_quiz'], ['go back to my quiz', 'resume_quiz'],
    ['make quiz questions from the open project', 'make_questions'], ['generate 10 questions on security', 'make_questions'],
    ['what should I revise?', 'what_to_revise'], ['what are my weakest topics', 'what_to_revise'], ['where am i weak', 'what_to_revise'],
    ['my networking test is on 12 Jan', 'add_event'], ['I have a chemistry exam on 3 Feb', 'add_event'],
    ['message Sam that I am running late', 'message_friend'], ['tell Alex that the lab is cancelled', 'message_friend'],
    ['start the daily quiz', 'open_page'],
  ]) assert.equal(tool(q), want, q);
});

test('questions and chat are not actions', () => {
  for (const q of ['what is a quiz?', 'how do I revise better', 'explain TCP handshake', 'tell me about photosynthesis', 'message me later', 'tell me that again', 'i love this app', 'when is my networking test?'])
    assert.equal(tool(q), null, q);
});

test('what the rules take from a message', () => {
  assert.equal(agent.route('start a quiz on the networking topic').args.topic, 'networking');
  assert.equal(agent.route('quiz me').args.topic, '');
  const m = agent.route('Message Sam that I am running late!').args;
  assert.equal(m.name, 'Sam'); assert.equal(m.text, 'I am running late');
  const e = agent.route('my networking test is on 12 Jan').args;
  assert.equal(e.title, 'Networking test'); assert.equal(e.kind, 'test'); assert.equal(e.when, '12 jan');
});

test('only action-sounding messages go to the AI', () => {
  for (const q of ['can you put my bio test into the calendar', 'get rid of the milk thing', 'I want to practise the stuff I got wrong']) assert.equal(agent.maybeAction(q), true, q);
  for (const q of ['what is dropout', 'hello', 'explain how to add fractions', 'why is the sky blue']) assert.equal(agent.maybeAction(q), false, q);
});

test('the AI answer is checked before anything runs', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(agent.parsePick('Sure! {"tool":"start_quiz","args":{"topic":"Networking"}}'))), { tool: 'start_quiz', args: { topic: 'Networking' }, byAI: true });
  assert.equal(agent.parsePick('{"tool":"format_disk","args":{}}'), null);
  assert.equal(agent.parsePick('{"tool":"none","args":{}}'), null);
  assert.equal(agent.parsePick('not json'), null);
  assert.equal(agent.parsePick('{"tool":"add_event","args":{"title":"Bio test","date":"next week"}}'), null, 'a date must be YYYY-MM-DD');
  assert.equal(agent.parsePick('{"tool":"message_friend","args":{"name":"me","text":"hi"}}'), null);
  assert.equal(agent.parsePick('{"tool":"add_reminder","args":{"text":"call mum","date":"2027-01-02","time":"25:00"}}').args.time, '', 'a bad time is dropped');
});

test('sending a message asks Yes / No first and does nothing yet', async () => {
  const r = await agent.handle('message Sam that I am running late');
  assert.equal(r.status, 'confirm'); assert.match(r.message, /Send “I am running late” to Sam\?/);
  const html = agent.cardHTML(r);
  assert.match(html, /data-rv-agent="yes"[^>]*>Yes, send</); assert.match(html, /data-rv-agent="no"[^>]*>No</);
});

test('notes, tasks and timeline changes go to the existing actions; a delete asks Yes / No', async () => {
  const { agent: a, saved } = setup();
  const add = await a.handle('remind me to buy milk tomorrow at 3pm');
  assert.equal(add.status, 'done'); assert.equal(saved[0][0], 'note'); assert.equal(saved[0][1].time, '15:00');
  const del = await a.handle('delete note buy milk');
  assert.equal(del.status, 'confirm'); assert.equal(del.message, 'Delete “buy milk”?');
  assert.match(a.cardHTML(del), />Yes, delete</); assert.match(a.cardHTML(del), />No</);
  const ev = await a.handle('my networking test is on 12 Jan');
  assert.equal(ev.status, 'done'); assert.equal(saved[1][0], 'event'); assert.match(saved[1][1].date, /^\d{4}-01-12$/);
});

test('what to revise comes from progress, with a button to start that quiz', async () => {
  const r = await agent.handle('what should I revise?');
  assert.equal(r.status, 'info');
  assert.match(r.message, /Weakest: Networking, 3 of 8 right/); assert.match(r.message, /Not tried yet: Security/); assert.match(r.message, /Networking test is in 4 days/);
  assert.match(agent.cardHTML(r), />Quiz me on Networking</);
});

test('an unclear ask goes to the AI once; an AI-picked change asks Yes / No', async () => {
  const asked = [];
  const { agent: a, saved } = setup({ ready: () => true, ask: async m => (asked.push(m), { text: '{"tool":"add_event","args":{"title":"Bio test","date":"2027-01-20","kind":"test"}}' }) });
  const r = await a.handle('can you put my bio test on the 20th into the calendar');
  assert.equal(asked.length, 1); assert.match(asked[0][0].content, /Reply with JSON only/);
  assert.equal(r.status, 'confirm'); assert.match(r.message, /Add “Bio test” on Wednesday,? 20 January to your timeline/);
  assert.equal(saved.length, 0, 'nothing is saved before Yes');
  assert.equal(await a.handle('why is the sky blue'), null, 'a question never reaches the AI picker');
  assert.equal(asked.length, 1);
});

test('when the AI is off or says none, normal chat answers', async () => {
  const { agent: off } = setup({ ready: () => false, ask: async () => { throw Error('should not ask'); } });
  assert.equal(await off.handle('put my stuff somewhere'), null);
  const { agent: none } = setup({ ready: () => true, ask: async () => ({ text: '{"tool":"none","args":{}}' }) });
  assert.equal(await none.handle('can you add some colour to my life'), null);
});
