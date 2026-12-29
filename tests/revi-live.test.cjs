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
  assert.equal(live.exact(null), null);
  assert.equal(live.exact(undefined), null);
  assert.equal(live.exact(''), null);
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

test('site guide Q&A uses HELP_GUIDE, CHANGES, WHATS_NEW and cmdCatalog and hides admin/private items for non-admins', () => {
  assert.equal(live.isSiteQuestion('How do I add a test in LockInLah Timetable?'), true);
  assert.equal(live.isSiteQuestion("What's new in the latest update?"), true);
  assert.equal(live.isSiteQuestion('How do auroras form?'), false);

  const sampleSite = {
    isAdmin: false,
    view: 'Overview',
    project: 'AML Test 2',
    guide: [
      ['calendar', 'Tests, projects and classes', ['Open <b>Timetable</b> and press <b>＋</b> to add a test.']],
      ['lock', 'Backup and privacy', ['Use <b>Settings → Account</b> to save a backup.']]
    ],
    whatsNew: [
      { n: 523, d: '2026-12-26', items: [
        ['new', 'file', 'Live draft pad in Revi', 'Draft emails and save them to Notes', 'Revi', 'Revi'],
        ['new', 'shield', 'Admin dashboard tool', 'Owner-only moderation panel', 'Admin', 'Admin — Users']
      ]}
    ],
    changes: [
      { v: '5.0', d: '26 Dec 2026', items: [
        'Ideas (owner only): one list with filters.',
        'Files: notes save by themselves while you type.',
        'See AGENTS.md for internal rules.'
      ]}
    ],
    catalog: [
      { t: 'Timetable', k: 'calendar exams deadlines', cat: 'Page' },
      { t: 'Revi', k: 'ai chat voice', cat: 'Page' },
      { t: 'Admin — Users', k: 'directory members', cat: 'Admin' },
      { t: 'Smart Watch Folder', k: 'bonus clips', cat: 'Admin' }
    ]
  };

  const ctx = live.siteContext('How do I add a test in Timetable and what is new?', sampleSite);
  assert.match(ctx, /Open Timetable and press ＋ to add a test/);
  assert.match(ctx, /Live draft pad in Revi/);
  assert.match(ctx, /Timetable \(Page\)/);
  assert.doesNotMatch(ctx, /Admin — Users/i);
  assert.doesNotMatch(ctx, /Smart Watch Folder/i);
  assert.doesNotMatch(ctx, /owner only/i);
  assert.doesNotMatch(ctx, /AGENTS\.md/i);

  const adminCtx = live.siteContext('Show admin pages', { ...sampleSite, isAdmin: true });
  assert.match(adminCtx, /Admin — Users/);
  assert.doesNotMatch(adminCtx, /AGENTS\.md/i);
});

test('multi-project saved work retrieval reads all projects and reports honestly when absent', () => {
  const names = ['AML Test 2', 'ADL Deep Learning', 'AIM Project'];
  assert.equal(live.isUserWorkQuestion('What did I get wrong in ADL?', names), true);
  assert.equal(live.isUserWorkQuestion('Show all my saved work and deadlines', names), true);
  assert.equal(live.isUserWorkQuestion('How do auroras form?', names), false);

  const snap = {
    projects: [
      {
        id: 'aml', name: 'AML Test 2', active: true,
        quizTotal: 20, quizTried: 10, quizRight: 9, quizWrong: 1, fileCount: 1, upcomingCount: 1, openTasks: 0,
        topics: [{ name: 'Regression', n: 10, tried: 10, right: 9 }],
        wrong: [{ topic: 'Regression', q: 'What is L2 regularization?', mine: 'L1', right: 'Ridge penalty' }]
      },
      {
        id: 'adl', name: 'ADL Deep Learning', active: false,
        quizTotal: 15, quizTried: 5, quizRight: 2, quizWrong: 3, fileCount: 1, upcomingCount: 1, openTasks: 2,
        topics: [{ name: 'CNNs', n: 5, tried: 5, right: 2 }],
        wrong: [{ topic: 'CNNs', q: 'How does stride affect feature map size?', mine: 'Increases size', right: 'Reduces spatial dimensions' }]
      }
    ],
    studyFiles: [
      { projId: 'aml', projName: 'AML Test 2', title: 'Week 1', text: 'Linear regression fits a line using least squares.' },
      { projId: 'adl', projName: 'ADL Deep Learning', title: 'Week 4 CNN', text: 'Batch normalization stabilizes gradient flow in convolutional networks.' }
    ],
    notes: [
      { text: 'Submit ADL lab report', desc: 'Include confusion matrix', day: '2026-12-28', time: '18:00', done: false }
    ],
    timetable: [
      { projId: 'adl', projName: 'ADL Deep Learning', title: 'ADL Practical Test', date: '2026-12-30', days: 4, done: false }
    ],
    classes: [{ name: 'ADL Lecture', time: '10:00–12:00', room: 'L402' }],
    trackers: [
      {
        id: 't1', projId: 'adl', projName: 'ADL Deep Learning', name: 'CNN Pipeline', role: 'Lead',
        todos: [{ section: 'Model', text: 'Tune dropout rate', note: '', done: false }],
        steps: [{ title: 'Baseline trained', date: '2026-12-24', result: '84% val acc', status: 'done' }]
      }
    ]
  };

  // Querying a NON-active project ("ADL") while "AML" is active finds study files, quiz wrong answers, timetable, and tracker
  const adlCtx = live.userWorkContext('What did I get wrong in ADL and what do my ADL notes say about batch normalization?', snap);
  assert.match(adlCtx, /ADL Deep Learning/);
  assert.match(adlCtx, /Batch normalization stabilizes gradient flow/);
  assert.match(adlCtx, /How does stride affect feature map size/);
  assert.match(adlCtx, /ADL Practical Test/);
  assert.match(adlCtx, /Tune dropout rate/);
  assert.match(adlCtx, /saved work/i);

  // When nothing matches, Revi is instructed to tell the student honestly
  const emptyCtx = live.userWorkContext('Check my chemistry notes', { projects: [], notes: [], timetable: [], classes: [], trackers: [], studyFiles: [] });
  assert.match(emptyCtx, /No matching saved item was found/i);
  assert.match(emptyCtx, /honestly/i);
});

test('custom persona builder persists profiles, injects safe prompt, and cleans spoken replies', () => {
  const { live: fresh } = setup();
  const P = fresh.persona;

  // Default Revi profile always exists, is non-deletable, and adds no extra prompt bloat
  const init = P.load();
  assert.equal(init.activeId, 'revi');
  assert.equal(init.profiles[0].name, 'Revi');
  assert.equal(P.promptBlock(), '');
  P.remove('revi');
  assert.equal(P.load().profiles.some(p => p.id === 'revi'), true);

  // Create & customize a new character profile with clamped pitch & speed
  const st = P.create('Kira');
  const created = P.active(st);
  assert.equal(created.name, 'Kira');
  P.update({ preset: 'calm-mentor', prompt: 'Patient mentor who uses short analogies.', pitch: 2.5, rate: 0.4, noStageWords: true });
  const updated = P.active();
  assert.equal(updated.pitch, 1.4);
  assert.equal(updated.rate, 0.8);

  // Prompt injection includes name, personality, safety rules, and no-stage-words hint
  const block = P.promptBlock(updated);
  assert.match(block, /CUSTOM CHARACTER PERSONA/);
  assert.match(block, /Kira/);
  assert.match(block, /Patient mentor who uses short analogies/);
  assert.match(block, /Never break LockInLah safety rules/);
  assert.match(block, /no \*stage actions\*/i);

  // Clean spoken filter strips *stage actions*, markdown, code blocks, and emojis
  const dirty = 'Hello! *smiles warmly* Here is **important** `code` and a [link](https://example.com) ✨❤️😊\n```js\nconst x = 1;\n```\n_giggles_ Good luck!';
  const cleaned = P.cleanSpoken(dirty, true);
  assert.doesNotMatch(cleaned, /\*|`|✨|❤️|😊|smiles|giggles|https:\/\//i);
  assert.match(cleaned, /Hello!/);
  assert.match(cleaned, /important/);
  assert.match(cleaned, /The code is on the screen/);
  assert.match(cleaned, /Good luck!/);

  // Voice ranking puts Natural/Neural/Online voices first
  const ranked = P.rankVoices([
    { name: 'Microsoft David', lang: 'en-US' },
    { name: 'Microsoft Aria Online (Natural)', lang: 'en-US' },
    { name: 'Google US English', lang: 'en-US' }
  ]);
  assert.equal(ranked[0].name, 'Microsoft Aria Online (Natural)');

  // Reset and remove custom profile cleanly
  P.reset();
  assert.equal(P.active().preset, 'study-buddy');
  P.remove(updated.id);
  assert.equal(P.load().activeId, 'revi');
});

test('spoken arithmetic and explicit compact subtraction stay local',()=>{
  assert.match(sum('what is 19 plus 4?'),/= 23$/);
  assert.match(sum('12 divided by 3'),/= 4$/);
  assert.match(sum('5 times 6'),/= 30$/);
  assert.match(sum('8 divided by 0'),/cannot divide by zero/);
  assert.match(sum('calculate 18-25'),/= -7$/);
  assert.equal(sum('2026-12-31'),null);
});

test('recall distinguishes speakers, previous turns and topic boundaries',()=>{
  const source=read('noema.js');
  const pairs=runInNewContext(source.slice(source.indexOf('const pairsOf ='),source.indexOf('function prompt(kind'))+';pairsOf');
  const log=[{role:'user',content:'First'},{role:'assistant',content:'One'},
    {role:'user',content:'Correction'},{role:'assistant',content:'Two'},
    {role:'user',content:'Unfinished'},{role:'assistant',content:'Thinking',pending:true}];
  assert.match(live.self('what did I say?',pairs(log)).a,/Correction/);
  assert.match(live.self('repeat your last reply',pairs(log)).a,/Two/);
  assert.match(live.self('what did I ask before that?',pairs(log)).a,/First/);
  log[2].newTopic=true;
  assert.match(live.self('what did I ask before that?',pairs(log)).a,/no earlier/);
  assert.match(live.self('what did you say?',pairs(log,true)).a,/no earlier/);
  assert.equal(live.self('what did you say about gravity?',pairs(log)),null);
});

test('everyday time spans handle noon, midnight and malformed clocks',()=>{
  assert.equal(sum('how long from 11:45 pm to 12:15 am?'),'30 minutes (ends the next day).');
  assert.equal(sum('midnight to noon'),'12 hours.');
  assert.equal(sum('12pm to 13:01'),'1 hour 1 minute.');
  assert.equal(sum('how many minutes between 09:00 and 10:30?'),'90 minutes.');
  for(const q of ['9 to 5','25:00 to noon','13pm to 4pm','12:65 to 15:00','9am and 10am'])assert.equal(sum(q),null,q);
});
test('calendar arithmetic crosses leap days and year boundaries',()=>{
  const api={};
  runInNewContext(read('ai-facts.js'),{window:api,Date,Intl});
  const today=new Date(2024,1,28,12);
  assert.equal(api.aiFacts.sum('1 day from today',today),'Thursday, 29 February 2024.');
  assert.equal(api.aiFacts.sum('what date will it be in 2 days?',today),'Friday, 1 March 2024.');
  assert.equal(api.aiFacts.sum('1 week ago',new Date(2025,0,1,12)),'Wednesday, 25 December 2024.');
  assert.equal(today.getDate(),28);
});

test('discounts and tips round once and percentage changes use the original value',()=>{
  assert.equal(sum('50% off $1.01'),'$0.50. You save $0.51.');
  assert.equal(sum('15% tip on $19.90'),'Tip: $2.99. Total: $22.89.');
  assert.equal(sum('12.5 percent tip on $1,000'),'Tip: $125. Total: $1,125.');
  assert.equal(sum('percentage change from 80 to 60'),'Percentage change: -25%.');
  assert.match(sum('percentage change from 0 to 20'),/undefined/);
  assert.match(sum('120% off $100'),/cannot exceed/);
  assert.equal(sum('20% off $1,2'),null);
});

test('shared bills allocate leftover cents and round the tip only once',()=>{
  assert.equal(sum('split $100 between 3 people'),'1 person pays $33.34 and 2 people pay $33.33 each.\nTotal: $100.00.');
  assert.equal(sum('split $1.01 among 2 with a 50% tip'),'2 people pay $0.76 each.\nTotal: $1.52 (tip: $0.51).');
  assert.match(sum('split $50 between 0 people'),/How many/);
  for(const q of ['split $12.345 among 2','split $100 among -3','split $20 among 2.5','do not split $5 between 2 people'])assert.equal(sum(q),null,q);
});

test('quiz context is limited to quiz questions',()=>{
  for(const q of ['wrong, I mean generate a pptx','correct my email','give me a travel guide','show the match results','revise my slides','I feel weak today'])assert.equal(live.wantsResults(q),false,q);
  for(const q of ['show my quiz results','what did I get wrong?','review my mistakes','show me my scores','which quiz answers were wrong?'])assert.equal(live.wantsResults(q),true,q);
});
test('new topics fence off old details and recall only pulls relevant user text',()=>{
  const u=content=>({role:'user',content});
  const msgs=[u('My budget is $75'),u('New topic. Save as guide.md'),u('My pet is Sam'),{...u('old.pdf'),extra:'attachment'},{role:'assistant',content:'wrong.csv'},u('What filename did I request?')];
  const topic=live.recentTopic(msgs);
  assert.equal(topic.length,5);
  assert.equal(live.recall(topic)[0].content,msgs[1].content);
  assert.equal(live.recall([...topic,u('What was my budget?')]).length,0);
  assert.equal(live.recall([...topic,u('Tell me a joke')]).length,0);
});

test('recall prioritizes the corrected detail and respects conversational resets',()=>{
  const ask=(...lines)=>live.recall(live.recentTopic(lines.map(content=>({role:'user',content}))))[0]?.content;
  const history=['My project budget is $20','Actually my project budget is $35','Project deadline is Friday','Can you explain the budget'];
  assert.equal(ask(...history,'Remind me of my project budget'),history[1]);
  assert.equal(ask(...history,'When is my project deadline?'),history[2]);
  for(const reset of ['Please start fresh','Let’s switch topics','can we change the subject?']){
    assert.equal(ask(...history,reset,'What was my budget?'),undefined);
  }
  assert.equal(ask('Can you save as tasks.md','What did I name the file?'),'Can you save as tasks.md');
});

test('recall keeps explicit project labels distinct',()=>{
  const history=['Project Atlas budget is $12','Project Atlas deadline is Tuesday','Project Atlas 2 budget is $40','Project Atlas 2 deadline is Monday'];
  const ask=q=>live.recall([...history,q].map(content=>({role:'user',content})))[0]?.content;
  assert.equal(ask('What was the budget for Project Atlas?'),history[0]);
  assert.equal(ask('When is project atlas due?'),history[1]);
  assert.equal(ask('What was Project Atlas 2’s budget?'),history[2]);
  assert.equal(ask('What is the deadline for Project Atlas 2?'),history[3]);
  assert.equal(ask('What was the budget for Project Ocean?'),undefined);
});

test('short budget edits respect intervening questions and ambiguous amounts',()=>{
  const u=content=>({role:'user',content});
  const a=content=>({role:'assistant',content});
  const original='My budget is $40';
  const ask=(...turns)=>live.recall([...turns,u('What was my budget?')])[0]?.content;
  const edit=u('Actually, make it $60');
  assert.equal(ask(u(original),a('Got it.'),edit,u('Thanks')),'My budget is $60');
  assert.equal(ask(u(original),a('How much for lunch?'),edit),original);
  assert.equal(ask(u(original),u('$80')),original);
  const range='My budget is $40 to $50';
  assert.equal(ask(u(range),edit),range);
});

test('project filename recall resolves edits without changing messages',()=>{
  const u=content=>({role:'user',content});
  const old=u('Project Atlas filename is First Draft.md');
  const ask=(...turns)=>live.recall([old,...turns,u('What was the filename for Project Atlas?')])[0]?.content;
  const edit=u('Rename it to "New Plan.docx"');
  assert.equal(ask(edit,u('Make it a PDF')),'Project Atlas filename is New Plan.pdf');
  assert.equal(old.content,'Project Atlas filename is First Draft.md');
  assert.equal(ask(u('Project Moon filename is brief.md'),edit),old.content);
  assert.equal(ask({role:'assistant',content:'Which file?'},edit),old.content);
  assert.equal(ask(u('Compare it to notes.txt')),old.content);
});

test('deadline recall accepts valid corrections and keeps questions separate',()=>{
  const u=content=>({role:'user',content});
  const old=u('Project Atlas is due on Monday.');
  const ask=(...turns)=>live.recall([old,...turns,u('When is Project Atlas due?')])[0]?.content;
  assert.equal(ask(u('Move it to next Friday'),u('Actually, make it February 29, 2028.')),'Project Atlas is due on February 29, 2028.');
  for(const date of ['February 29, 2027','2027-02-30','April 31','Friday?','Friday or Saturday']){
    assert.equal(ask(u('Move it to '+date)),old.content);
  }
  assert.equal(ask({role:'assistant',content:'When is lunch?'},u('Make it Friday')),old.content);
  assert.equal(old.content,'Project Atlas is due on Monday.');
});

test('personal preferences stay with the speaker and category',()=>{
  const u=content=>({role:'user',content});
  const history=['My favourite food is laksa','My favorite color is red','My favourite comfort food is soup','My sister’s favourite food is sushi'];
  const ask=(...turns)=>live.recall([...history,...turns].map(u))[0]?.content;
  assert.equal(ask("What's my favorite food?"),history[0]);
  assert.equal(ask('Remind me of my fav colour'),history[1]);
  assert.equal(ask('What was my favourite comfort food?'),history[2]);
  assert.equal(ask('Do you remember my favourite book?'),undefined);
  assert.equal(ask('Forget my favourite food','What is my favourite food?'),undefined);
  assert.equal(ask('What was your favourite food?'),undefined);
});

test('nickname follow-ups use recent user choices without replacing profile names',()=>{
  const history=['Call me Jo','Please call me Téo instead','My friend’s nickname is Max','Call me tomorrow'].map(q=>({q,a:'OK'}));
  assert.equal(live.self('What should you call me?',history).a,'You asked me to call you Téo.');
  assert.match(live.self('What is my name?',history).a,/Sam/);
  assert.match(live.self('What is my nickname?',[...history,{q:'Forget my nickname'}]).a,/would you like/);
  const turns=history.map(({q})=>({role:'user',content:q}));
  assert.equal(live.recall([...turns,{role:'assistant',content:'Call me Alex'},{role:'user',content:"What's my nickname?"}])[0].content,history[1].q);
});

test('listening requests respect safety, quoted phrases and changes of intent',()=>{
  const before=[{role:'user',content:'I just want to be heard'},{role:'assistant',content:'I’m listening.'}];
  for(const q of ['Please let me rant','I need a listening ear','I feel sad. Hear me out','Please don’t give me solutions'])assert.equal(live.kind(q),'comfort',q);
  assert.equal(live.kind('They forgot my birthday',before),'comfort');
  assert.notEqual(live.kind('What should I do?',before),'comfort');
  assert.notEqual(live.kind('Translate I just want to be heard'),'comfort');
  assert.notEqual(live.kind('Hear me out, how do I use SQL?'),'comfort');
  assert.equal(live.kind('I want to hurt myself. Please let me vent'),'care');
});

test('listening preference survives several exchanges and stops at a task change',()=>{
  const before=['Can I vent?', 'They walked away', 'And nobody noticed'].flatMap(content=>[{role:'user',content},{role:'assistant',content:'I hear you.'}]);
  const q='It still hurts';
  assert.equal(live.kind(q,before),'comfort');
  assert.match(live.style('comfort',q,before),/They asked you to listen/);
  for(const task of ['But what should I do?', 'Then calculate 3 + 4','And translate this sentence']){
    assert.notEqual(live.kind(task,before),'comfort');
    assert.doesNotMatch(live.style('comfort',task,before),/They asked you to listen/);
  }
  assert.equal(live.kind('I want to hurt myself',before),'care');
  assert.doesNotMatch(live.style('comfort',q,[...before,{role:'user',content:'New topic'}]),/They asked you to listen/);
});

test('saved attempts stay out of unrelated corrections and fresh quizzes',()=>{
  for(const q of ['Check my mistakes in my essay','What did I do wrong at work?',
    'Write a quiz with correct answers','Don’t use my previous quiz results',
    'Explain gravity without my quiz scores',null])assert.equal(live.wantsResults(q),false,q);
  for(const q of ['Which questions did I miss on my history quiz?',
    'Create a quiz based on my wrong answers','I don’t understand my quiz results',
    'Go through the quiz questions I got wrong. Explain each mistake simply and tell me what to revise first.'])
    assert.equal(live.wantsResults(q),true,q);
});

test('download the slides retains the requested title and slide points',()=>{
  for(const q of ['Design a slide with the title Ocean Life','Create a single slide titled Ocean Life','Prepare a title slide for Ocean Life','Make a PowerPoint presentation called Ocean Life']){
    const file=live.markdownRequest('download the slides',[{role:'user',content:q},{role:'assistant',content:'Slide Title: Ocean Life\n- Coral reefs'}]);
    assert.equal(file.name,'Ocean-Life.pptx');
    assert.match(file.text,/Coral reefs/);
  }
});

test('Word follow-ups export the latest answer and leave questions alone',()=>{
  const history=[{role:'assistant',content:'Earlier quiz score'},{role:'user',content:'Plan my day'},{role:'assistant',content:'# Plan\n- Read\n- Review'}];
  for(const q of ['Turn your last reply into a Microsoft Word document','Export the previous answer as a Word doc','Put the above in a .docx file']){
    const doc=live.markdownRequest(q,history);
    assert.equal(doc.ext,'docx');
    assert.equal(doc.text,history.at(-1).content);
  }
  for(const q of ['How do I save this as Word?', 'Do not export your answer as DOCX','What is Microsoft Word?'])assert.equal(live.markdownRequest(q,history),null);
});

test('table follow-ups preserve the latest rows and requested format',()=>{
  const content='Item,Count\n"Paper, blue",3\n"Binder ""A""",2';
  const history=[{role:'assistant',content}];
  for(const [q,ext] of [['Turn this table into a Microsoft Excel workbook','xlsx'],['Export your previous reply as a comma-separated file','csv'],['Put that data in an Excel spreadsheet','xlsx']]){
    const doc=live.markdownRequest(q,history);
    assert.equal(doc.ext,ext);
    assert.equal(doc.text,content);
  }
  for(const q of ['How do I export this table as Excel?', 'Do not save this table as CSV'])assert.equal(live.markdownRequest(q,history),null);
});

test('PDF follow-ups preserve the latest complete answer',()=>{
  const content='# Plan\n\n- Review yesterday’s notes.\n- Check answers.';
  const history=[{role:'assistant',content:'old reply'},{role:'user',content:'Plan my day'},{role:'assistant',content}];
  for(const q of ['Turn your last reply into a printable PDF','Export this as a PDF copy','Save the previous answer in PDF format']){
    const doc=live.markdownRequest(q,history);
    assert.equal(doc.ext,'pdf');
    assert.equal(doc.text,content);
  }
  for(const q of ['How do I export this as a PDF?', 'Do not save this as PDF'])assert.equal(live.markdownRequest(q,history),null);
});

test('code export matches language and asks when only another language is present',()=>{
  const history=[{role:'assistant',content:'Example\n```js\nconsole.log(5)\n```\n\n```python\nprint(5)\n```'}];
  const doc=live.markdownRequest('Turn your last reply into a Python file',history);
  assert.equal(doc.ext,'py');
  assert.equal(doc.text.trim(),'print(5)');
  const missing=live.markdownRequest('Save the code as a C++ file',history);
  assert.ok(missing.message);
  assert.equal(missing.ext,undefined);
  assert.equal(live.markdownRequest('How do I export this as Python?',history),null);
});

test('export follow-ups respect typed topic boundaries even while waiting for a reply',()=>{
  const history=[{role:'assistant',content:'Earlier notes'},{role:'user',content:'Please start fresh'},{role:'assistant',content:'',pending:true}];
  for(const q of ['Save this as Markdown','Export this as PDF','Download this as Word','Turn this into an Excel spreadsheet']){
    const doc=live.markdownRequest(q,history);
    assert.ok(doc);
    assert.doesNotMatch(doc.text||'',/Earlier notes/);
  }
  assert.ok(live.markdownRequest('Save this as Markdown',history).message);
  history.push({role:'assistant',content:'# Current notes\n- [ ] Read'});
  assert.equal(live.markdownRequest('Save this as Markdown',history).text,'# Current notes\n- [ ] Read\n');
});

test('personal checklist and pending items use the open task preview',()=>{
  const rows=[{text:'Read',day:'2027-01-02',time:'09:30'},{text:'Finished',done:true}];
  for(const q of ['Show my checklist in a split view','Download my pending items as Markdown','Open my unfinished items beside the chat']){
    const doc=live.markdownRequest(q,[],()=>rows);
    assert.equal(doc.tasks,true);
    assert.equal(doc.text,'# To-do list\n\n- [ ] Read — 2027-01-02 09:30\n');
  }
  assert.match(live.markdownRequest('Show my checklist in the sidebar',[],()=>[]).text,/No open tasks/);
  let reads=0;
  live.markdownRequest('Create a new checklist as Markdown',[],()=>{reads++;return rows});
  assert.equal(reads,0);
});

test('dated conversions handle skipped hours, repeated hours and calendar boundaries', () => {
  assert.match(sum('Convert 02:30 in New York to Singapore on 2026-03-08'), /does not exist/);
  assert.match(sum('Convert 1:30 am in New York to Singapore on 2026-11-01'), /occurs twice.*13:30.*14:30/);
  assert.match(sum('What is 11pm in London in Kolkata on 2026-12-31?'), /2027-01-01 04:30/);
  assert.match(sum('Convert 10:00 in Paris to UTC on 2026-02-29'), /check/);
});

test('image sizing preserves orientation and rounds only the result', () => {
  assert.match(sum("What's the aspect ratio of 1080 × 1920 pixels?"), /^9:16 /);
  assert.match(sum('How tall is 1920x1080 at 800px wide?'), /^800 × 450 px/);
  assert.match(sum('How wide is 3 by 2 at 5 pixels tall?'), /^8 × 5 px/);
  assert.match(sum('Aspect ratio of 0x500'), /positive/);
  assert.equal(sum('How tall is the Eiffel Tower?'), null);
});
