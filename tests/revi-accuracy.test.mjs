// Round 2 accuracy & intent-first routing regression suite (G1–G5, R2–R9).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { webcrypto } from 'node:crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const readJs = f => readFileSync(join(ROOT, 'frontend/js', f), 'utf8');

function createEnv() {
  const store = new Map();
  const localStorage = {
    getItem: k => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k),
  };
  const sessionStorage = {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  };
  const noop = () => {};
  const window = {
    aiBridge: { name: () => 'LM Studio', person: () => 'Sam' },
    location: { origin: 'http://localhost', pathname: '/' },
    addEventListener: noop,
    removeEventListener: noop,
  };
  const document = {
    head: { appendChild: noop },
    body: { classList: { toggle: noop } },
    createElement: () => ({ setAttribute: noop, style: {}, classList: { add: noop, remove: noop } }),
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: noop,
  };
  const env = {
    window,
    self: window,
    document,
    localStorage,
    sessionStorage,
    addEventListener: noop,
    removeEventListener: noop,
    fetch: async () => ({ ok: false, status: 500, json: async () => ({}), text: async () => '' }),
    crypto: webcrypto,
    AbortSignal,
    URLSearchParams,
    URL,
    Intl,
    Date,
    console,
    setTimeout,
    clearTimeout,
    performance,
    ResizeObserver: class { observe() {} disconnect() {} },
    scrollY: 0,
    scrollTo: noop,
  };
  runInNewContext(readJs('ai-facts.js'), env);
  runInNewContext(readJs('revi-live.js'), env);
  runInNewContext(readJs('revi-art.js'), env);
  runInNewContext(readJs('revi-plan.js'), env);
  runInNewContext(readJs('revi-search.js'), env);
  runInNewContext(readJs('revi-answers.js'), env);
  return {
    facts: window.aiFacts,
    live: window.reviLive,
    art: window.reviArt,
    plan: window.reviPlan,
    search: window.reviSearch,
    answers: window.reviAnswers,
  };
}

const { facts, live, art, plan, search, answers } = createEnv();

test('G1: chat.js needGuide relies solely on tightened reviKnowledge.isSite without broad keyword regex', () => {
  const chatSrc = readFileSync(join(ROOT, 'frontend/pages/ai/chat.js'), 'utf8');
  assert.match(chatSrc, /const needGuide=!codeCtx&&!!window\.reviKnowledge\?\.isSite\?\.\(typed\);/);
  assert.doesNotMatch(chatSrc, /needGuide=.*\|manga\|game\|karaoke\|chess/);
  for (const q of [
    'how do I castle in chess',
    'best manga to read',
    'how to level up fast in Elden Ring',
    'how to sing high notes without straining in karaoke',
    'what is the Attack on Titan theme',
    'fix this python bug',
    'help me with my homework',
    'how to export video in Premiere Pro',
  ]) {
    assert.equal(live.isSiteQuestion(q), false, `should not trigger site guide: ${q}`);
  }
});

test('G2: isSiteQuestion rejects domain skill questions and keeps genuine LockInLah UI questions', () => {
  assert.equal(live.isSiteQuestion('how do I castle in chess'), false);
  assert.equal(live.isSiteQuestion('how to sing high notes without straining in karaoke'), false);
  assert.equal(live.isSiteQuestion('how to export video in Premiere Pro'), false);
  assert.equal(live.isSiteQuestion('how do I open karaoke'), true);
  assert.equal(live.isSiteQuestion('K Sing'), true);
  assert.equal(live.isSiteQuestion('play chess on LockInLah'), true);
  assert.equal(live.isSiteQuestion('mic not working in karaoke'), true);
});

test('G3: kind() routes creative writing to make and conceptual coding explanations to know', () => {
  assert.equal(live.kind('write a short anime battle scene between two rivals'), 'make');
  assert.equal(live.kind('write a birthday message for my best friend'), 'make');
  assert.equal(live.kind('explain async await in JavaScript'), 'know');
  assert.equal(live.kind('what is a closure in JavaScript'), 'know');
  assert.equal(live.kind('how does garbage collection work in Java'), 'know');
  assert.equal(live.kind('write a quicksort function in Python'), 'make');
});

test('G4: reviArt.request() rejects non-visual idioms and non-photo-of requests', () => {
  assert.equal(art.request('draw a conclusion from these results'), null);
  assert.equal(art.request('draw a card from the deck'), null);
  assert.equal(art.request('paint a picture of the economic situation in 2025'), null);
  assert.equal(art.request('make a photo album in my notes'), null);
  assert.equal(art.request('make a photo of a cat in space'), 'a cat in space');
  assert.equal(art.request('Generate an image of Tokyo at night'), 'Tokyo at night');
});

test('G5: tripOf() rejects gaming/progression from-to queries while keeping real SG routes', () => {
  assert.equal(live.tripOf('how to get from level 1 to level 50 fast in Elden Ring'), null);
  assert.equal(live.tripOf('how to go from bronze to diamond in Valorant'), null);
  assert.equal(live.tripOf('how to go from beginner to pro in chess'), null);
  const sg = live.tripOf('how do I get from Bishan to Orchard');
  assert.deepEqual({ ...sg }, { from: 'bishan', to: 'orchard' });
});

test('R2: reviAnswers.split() anchors NEXT: to final line and preserves mid-answer text and APA prose', () => {
  const midNext = 'Step 1: open the file.\nNext: handle StopIteration cleanly.\nStep 2: close the file.';
  const rMid = answers.split(midNext, true);
  assert.match(rMid.text, /Next: handle StopIteration cleanly/);
  assert.match(rMid.text, /Step 2: close the file/);
  assert.deepEqual([...rMid.next], []);

  const trailingNext = 'Python generators yield values lazily.\nNEXT: How does yield from work? | What is StopIteration?';
  const rTrail = answers.split(trailingNext, true);
  assert.equal(rTrail.text, 'Python generators yield values lazily.');
  assert.deepEqual([...rTrail.next], ['How does yield from work?', 'What is StopIteration?']);

  const apa = 'Use APA 7th edition like this:\n\nReferences:\nSmith, J. (2024). Study habits.\n\nNotice how the year follows the author name.';
  const rApa = answers.split(apa, true);
  assert.match(rApa.text, /Smith, J\. \(2024\)/);
  assert.match(rApa.text, /Notice how the year follows the author name/);

  const trailingSources = 'Water boils at 100 C at sea level.\n\nSources:\n- https://example.com/boiling\n- [1] Physics Reference';
  const rSrc = answers.split(trailingSources, true);
  assert.equal(rSrc.text, 'Water boils at 100 C at sea level.');
});

test('R3: aiFacts.notes() stems -ies/-y consistently and matches long technical stem prefixes', () => {
  const files = {
    'DB_Week2.md': '# Normalization\n3NF removes transitive dependencies from relational tables so non-key attributes depend only on the primary key.',
    'AML_Week4.md': '# Neural Networks\nBackpropagation computes gradients of the loss with respect to each weight via the chain rule.',
  };
  const dbHit = facts.notes('what is 3NF transitive dependency', files);
  assert.ok(dbHit, 'expected DB_Week2.md match');
  assert.equal(dbHit.title, 'DB_Week2.md');

  const amlHit = facts.notes('how does backprop compute gradient', files);
  assert.ok(amlHit, 'expected AML_Week4.md match');
  assert.equal(amlHit.title, 'AML_Week4.md');
});

test('R4: reviPlan.wants() returns null for app-item note/task commands even when a DOCX is open', () => {
  const now = { kind: 'docx', name: 'essay.docx' };
  assert.equal(plan.wants('add a note to finish AML Lab 5', { now }), null);
  assert.equal(plan.wants('add a todo to submit lab report', { now }), null);
  assert.equal(plan.wants('create a task for database project', { now }), null);
  assert.equal(plan.wants('make flashcards for biology', { now }), null);
  assert.equal(plan.wants('fix spelling in the document', { now }), 'work');
});

test('R5: hi revi / hey revi / yo revi trigger local greeting handler', async () => {
  for (const q of ['hi revi', 'hey revi', 'yo revi']) {
    const res = await live.find(q, []);
    assert.ok(res, `expected local greeting for "${q}"`);
    assert.equal(res.kind, 'chat');
    assert.ok(res.a && res.a.length > 0);
  }
});

test('R6: isUserWorkQuestion matches Singlish and casual student schedule/homework queries', () => {
  assert.equal(live.isUserWorkQuestion('wat time is my next class lah'), true);
  assert.equal(live.isUserWorkQuestion('got any homework due this week'), true);
});

test('R7: implicit multiplication, ISO dates, parenthesized & fractional equations, and negative roots', () => {
  const fixedNow = new Date('2026-12-26T06:00:00Z');
  assert.match(facts.sum('3(4 + 5)', fixedNow) || '', /= 27$/);
  assert.match(facts.sum('how many days until 2027-01-15', fixedNow) || '', /20 days until/i);
  assert.match(facts.sum('3(x + 2) = 15', fixedNow) || '', /\*\*x = 3\*\*/);
  assert.match(facts.sum('solve 1/2 x = 4', fixedNow) || '', /\*\*x = 8\*\*/);
  assert.match(facts.sum('cube root of -27', fixedNow) || '', /cube root of -27 is -3\./i);
  const negSqrt = facts.sum('square root of -9', fixedNow);
  assert.ok(negSqrt === null || !/NaN/i.test(negSqrt), `negative sqrt must not return NaN, got: ${negSqrt}`);
});

test('R8: reviSearch.rank() safely returns [] for non-array inputs', () => {
  assert.deepEqual([...search.rank(null, ['test'])], []);
  assert.deepEqual([...search.rank(undefined, ['test'])], []);
  assert.deepEqual([...search.rank('not-an-array', ['test'])], []);
});

test('R9: self() triggers code-paste prompt when language/adjective precedes code/program/script', async () => {
  const res = await live.find('my python script keeps crashing', []);
  assert.ok(res, 'expected local code-paste prompt');
  assert.match(res.a, /Paste the code here/i);
});

test('v543: neat() strips Gemma 3 / model control tokens everywhere', () => {
  assert.equal(live.neat('<start_of_image>Anime is under Entertainment.<end_of_image>', true), 'Anime is under Entertainment.');
  assert.equal(live.neat('<start_of_turn>Hello there<end_of_turn><eos>', true), 'Hello there');
  assert.equal(live.neat('<bos><image_soft_token>Clean text', false), 'Clean text');
});

test('v543: imageQuery detects image requests and follow-up corrections without site-help or art-gen hijacks', () => {
  assert.equal(live.imageQuery('show me image of kuroko', []), 'kuroko');
  assert.equal(live.imageQuery('can you show me image of tanjiro?', []), 'tanjiro');
  assert.equal(live.imageQuery('i mean kuroko no basket ball', [{ role: 'user', content: 'show me image of kuroko' }]), 'kuroko no basket ball');
  assert.equal(live.imageQuery('i mean from anime called demon slayer', [{ role: 'user', content: 'can you show me image of tanjiro?' }]), 'tanjiro demon slayer');
  assert.equal(live.imageQuery('i mean kuroko no basket ball', []), null);
  assert.equal(live.imageQuery('generate an image of kuroko', []), null);
  assert.equal(live.isSiteQuestion('show me image of kuroko'), false);
  assert.equal(live.isSiteQuestion('i mean kuroko no basket ball'), false);
  assert.equal(art.request('show me image of kuroko'), null);
});
