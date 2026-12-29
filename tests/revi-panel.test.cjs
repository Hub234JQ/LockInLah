const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const window={aiFacts:{sum:()=>null}};
runInNewContext(readFileSync(require('node:path').join(__dirname,'../frontend/js/revi-live.js'),'utf8'),{window});
const {analyse,analysisRequest,markdownRequest}=window.reviLive;

test('Markdown export uses the last answer, preserving line breaks',()=>{
  const history=[{role:'assistant',content:'# Title\n\nBody'},{role:'user',content:'next'}];
  assert.equal(markdownRequest('log down in md file and give me',history).text,'# Title\n\nBody\n');
  assert.equal(markdownRequest('save as .md: Check 10:30',history).text,'Check 10:30\n');
  assert.ok(markdownRequest('log down in md file and give me').message);
  for(const q of ['What is markdown?', 'write a Markdown tutorial','show my tasks','add a task'])assert.equal(markdownRequest(q),null);
});
test('side list exports only open items, including dates',()=>{
  const rows=[{text:'Study',day:'2026-12-31',time:'16:00'},{text:'Done',done:true}];
  for(const q of ['show in beside view my task to do list','Export my tasks as Markdown','show my to-do list beside chat']){
    const r=markdownRequest(q,[],()=>rows);
    assert.equal(r.name,'to-do.md');
    assert.equal(r.text,'# To-do list\n\n- [ ] Study — 2026-12-31 16:00\n');
  }
  assert.ok(markdownRequest('export my tasks as Markdown',[],()=>{throw Error()}).message);
});
test('trend and regression use the specified data',()=>{
  assert.match(analyse('prediction','2\n4\n6',''),/— 8\n/);
  const result=analyse('regression','x,y\n1,3\n2,5\n3,7','4');
  for(const part of ['— 9','slope 2','Intercept 1','R² 1','RMSE 0','outside'])assert.ok(result.includes(part));
  assert.match(analyse('regression','1,2\n2,2\n3,2','2'),/undefined/);
});
test('classification counts boundary ties and abstains on tied votes',()=>{
  assert.match(analyse('classification','1,A\n2,A\n4,B','2'),/— A/);
  assert.match(analyse('classification','1,A\n2,A\n3,B\n4,B','2.5'),/Undecided/);
});
test('invalid inputs never yield invented estimates',()=>{
  for(const data of ['1,2','1,1\n2,\n3,4','1,1\n1,3\n1,5','1,2\n2,3\n3,Infinity'])assert.throws(()=>analyse('regression',data,'2'));
  assert.throws(()=>analyse('classification','1,A\n2,A\n3,A','2'));
  assert.equal(analysisRequest('explain regression'),null);
  assert.equal(analysisRequest('please run linear regression').analysis,'regression');
});

test('plain download requests open an editable Markdown file locally',()=>{
  for(const q of ['create a markdown for me to download','Can you make me a downloadable Markdown file?', 'give me a .md to download','create a markdown']){
    assert.equal(markdownRequest(q).name,'notes.md');
    assert.equal(markdownRequest(q,[{role:'assistant',content:'Plan'}]).text,'Plan\n');
  }
  assert.equal(markdownRequest('create a blank markdown file',[{role:'assistant',content:'Plan'}]).text,'');
  assert.equal(markdownRequest('create a markdown: Outline').text,'Outline\n');
  assert.equal(markdownRequest('create a markdown tutorial'),null);
});

test('plain file downloads reuse the answer without intercepting requests for new content',()=>{
  const messages=[{role:'assistant',content:'Summary'}];
  for(const [type,ext] of Object.entries({slide:'pptx',slides:'pptx','PowerPoint':'pptx',csv:'csv',Excel:'xlsx',doc:'docx',Word:'docx',pdf:'pdf',text:'txt',Python:'py',JavaScript:'js',HTML:'html','C++':'cpp'})){
    const doc=markdownRequest('create a '+type+' for me to download',messages);
    assert.equal(doc.ext,ext,type);
    assert.equal(doc.text,'Summary');
  }
  assert.equal(markdownRequest('create slides about clouds',messages),null);
  assert.equal(markdownRequest('write python code to sort a list',messages),null);
  assert.equal(markdownRequest('save this as a CSV: a,b\n1,2').text,'a,b\n1,2');
});

test('code downloads strip fences and infer the language',()=>{
  const doc=markdownRequest('create a code file for me to download',[{role:'assistant',content:'Here it is\n```python\nprint(2)\n```'}]);
  assert.equal(doc.ext,'py');
  assert.equal(doc.text,'print(2)\n');
});

test('titled slides and corrections stay on the requested presentation',()=>{
  const history=[{role:'assistant',content:'Welcome back'}];
  const prompts=['create a slide for me. title ocean life','no actual pptx','give me download option','wrong, i mean the ocean life generate me a pptx slide and download it'];
  for(const q of prompts){
    const doc=markdownRequest(q,history);
    assert.equal(doc.ext,'pptx');
    assert.equal(doc.name,'Ocean-Life.pptx');
    assert.equal(doc.text,'# Ocean Life\n');
    history.push({role:'user',content:q},{role:'assistant',content:'Unrelated notes'});
  }
  history.push({role:'user',content:'Tell me a joke'},{role:'assistant',content:'Another topic'});
  assert.ok(markdownRequest('give me download option',history).message);
  for(const q of ['What did I get wrong?','no pptx','explain how to make slides','wrong, I mean the quiz'])assert.equal(markdownRequest(q,history),null);
});
test('recover a matching outline without including later answers',()=>{
  const history=[{role:'user',content:'Create a slide titled Ocean Life'},{role:'assistant',content:'Slide Title: Ocean Life\nText:\n* Coral reefs\n* Sea grass'},{role:'user',content:'no actual pptx'},{role:'assistant',content:'Other answer'}];
  assert.equal(markdownRequest('give me download option',history).text,'# Ocean Life\n- Coral reefs\n- Sea grass\n');
  assert.equal(markdownRequest('wrong, I mean the forest life generate me a pptx slide and download it',history).text,'# Forest Life\n');
});

test('polite export follow-ups preserve the original content and respect topic changes',()=>{
  const messages=[{role:'assistant',content:'First draft'},{role:'user',content:'Hey Revi, save this as Word'},{role:'assistant',content:'Preview ready.'}];
  const doc=markdownRequest('Can I download it?',messages);
  assert.equal(doc.ext,'docx');
  assert.equal(doc.text,'First draft');
  messages.push({role:'user',content:'Start over',newTopic:true});
  assert.ok(markdownRequest('send me the file',messages).message);
  assert.equal(markdownRequest('Make a slide. Title:My Science Fair').text,'# My Science Fair\n');
  assert.equal(analysisRequest('Hi Revi, open the classification panel').analysis,'classification');
  assert.equal(markdownRequest('do not download it',messages),null);
});

test('new topics isolate previous exports and explicit download retries keep their format',()=>{
  const first=[{role:'assistant',content:'Private draft'},{role:'user',content:'save this as Word'},{role:'assistant',content:'Preview ready.'}];
  assert.equal(markdownRequest('download it again',first).ext,'docx');
  const fresh=[...first,{role:'user',newTopic:true,content:'save this as Word'}];
  assert.equal(markdownRequest('download it again',fresh).text,'');
  assert.equal(markdownRequest('export this as CSV',fresh).text.includes('Private draft'),false);
  assert.equal(markdownRequest('do not download it again',first),null);
});

test('format changes keep local edits through thanks and stop at topic changes',()=>{
  const field={addEventListener(type,fn){this[type]=fn}};
  const panel={setAttribute(){},append(){},showModal(){},querySelector:s=>s==='textarea'?field:{}};
  const document={createElement:()=>panel,body:panel};
  const window={aiFacts:{sum:()=>null}};
  runInNewContext(readFileSync(require('node:path').join(__dirname,'../frontend/js/revi-live.js'),'utf8'),{window,document});
  const {markdownPanel,markdownRequest}=window.reviLive;
  const reply={role:'assistant',content:'Preview ready'};
  markdownPanel({name:'notes.md',text:'Draft'},null,reply);
  field.value='Revised';
  field.input();
  const ack={role:'user',content:'thanks!'};
  const history=[reply,ack,{role:'assistant',content:'Welcome'}];
  const request=()=>markdownRequest('give me a PDF version',history);
  assert.equal(request().ext,'pdf');
  assert.equal(request().text,'Revised');
  for(const q of ['No, I meant PDF','Wrong, make it a PDF','Actually, give me a PDF instead',
    'Turn this into a PDF','Please send it as a PDF','Can I have a downloadable PDF file?']){
    const converted=markdownRequest(q,history);
    assert.equal(converted.ext,'pdf',q);
    assert.equal(converted.text,'Revised',q);
  }
  for(const q of ['no PDF','turn Java','send text','wrong, explain PDF']){
    assert.notEqual(markdownRequest(q,history)?.text,'Revised',q);
  }
  ack.newTopic=true;
  assert.notEqual(request()?.text,'Revised');
  ack.newTopic=false;
  ack.content='Tell me about trees';
  assert.notEqual(request()?.text,'Revised');
});

test('questions and cancellations do not become slide titles or markdown downloads',()=>{
  for(const q of ["don't make a PowerPoint",'never generate a pptx','do not create a PPT',
    'how do I make a PowerPoint?', 'tell me how to generate a PPTX','can I create a ppt?',
    'give me tips on Markdown files','show me how to save this as Markdown','give me a definition of Markdown']){
    assert.equal(markdownRequest(q),null,q);
  }
  assert.equal(markdownRequest('plz create a slide titled Never Stop').ext,'pptx');
  assert.equal(markdownRequest('gimme a PDF file').ext,'pdf');
});

test('spreadsheet input preserves empty edge cells and supports a trend header',()=>{
  assert.match(analyse('prediction','Value\r\n1\r\n2\r\n3',''),/— 4\n/);
  for(const data of ['\t1\n2\n3','1\n2\n3\t','1\n\t\n2\n3','x,y\n1\n2\n3']){
    assert.throws(()=>analyse('prediction',data,''));
  }
  assert.throws(()=>analyse('regression','1,2\n2,3\n3,4\t',4));
});
test('decimal neighbours tied at the cutoff all vote',()=>{
  const data='0.1,A\n0.2,A\n0.4,B\n0.5,B';
  assert.match(analyse('classification',data,0.3),/Undecided/);
  assert.match(analyse('classification',data,0.300001),/— B/);
});

test('analysis shortcuts handle casual commands and leave questions in chat',()=>{
  for(const [q,expected] of [
    ['Revi, I want to run regression analysis please!','regression'],
    ['can u perform classification for me pls?','classification'],
    ['plz open the trend prediction tool','prediction'],
    ['launch   a linear regression panel','regression']
  ])assert.equal(analysisRequest(q)?.analysis,expected,q);
  for(const q of ['do not run regression','stop prediction','explain classification',
    'what is regression analysis?','run logistic regression','linear classification','predict the weather']){
    assert.equal(analysisRequest(q),null,q);
  }
});

test('company requests use listening guidance while immediate safety comes first',()=>{
  const {kind,style}=window.reviLive;
  for(const q of ['I feel lonely','Waifu, can I vent?','just listen','keep me company tonight']){
    assert.equal(kind(q),'comfort');
  }
  assert.match(style('comfort'),/without advice/);
  assert.equal(kind('I feel alone and I want to die'),'care');
  assert.notEqual(kind('translate keep me company'),'comfort');
});

test('listening continues briefly across disclosures and respects topic boundaries',()=>{
  const {kind}=window.reviLive;
  const before=[{role:'user',content:'just listen'},{role:'assistant',content:'I hear you.'}];
  assert.equal(kind('they ignored me',before),'comfort');
  assert.equal(kind('I want to die',before),'care');
  assert.notEqual(kind('what should I do?',before),'comfort');
  assert.notEqual(kind('they ignored me',[...before,{role:'user',content:'new topic',newTopic:true}]),'comfort');
});

test('everyday messages distinguish a check-in, a follow-up and a new question',()=>{
  const {kind}=window.reviLive;
  const history=[{role:'assistant',content:'A fraction represents part of a whole.'}];
  for(const q of ['can we talk?', 'hey can i ask you something','how was your day?'])assert.equal(kind(q,history),'chat',q);
  for(const q of ['tell me more','could you break it down?', 'in plain English please'])assert.equal(kind(q,history),'follow',q);
  assert.notEqual(kind('tell me more',[]),'follow');
  assert.equal(kind('Hi Revi, what is gravity?',history),'know');
  assert.equal(kind('tell me more about baking',history),'know');
  assert.equal(kind('I’m not okay right now'),'comfort');
  assert.equal(kind('I’m not okay, I want to die'),'care');
});

test('polite lead-ins keep the actual question or correction in focus',()=>{
  const {kind}=window.reviLive;
  const h=[{role:'assistant',content:'You could take the bus or walk.'}];
  for(const q of ['thanks, what is gravity?','okay how does rain form','no, explain photosynthesis']){
    assert.equal(kind(q,h),'know',q);
  }
  for(const q of ['no, I meant the second one','sorry, I meant the other option','okay tell me more']){
    assert.equal(kind(q,h),'follow',q);
  }
  assert.notEqual(kind('I meant the second one',[]),'follow');
  assert.equal(kind('no advice please',h),'comfort');
  assert.equal(kind('thanks, can we chat?',h),'chat');
});

test('nearby timestamps preserve regression slope, prediction and visible range',()=>{
  const result=analyse('regression','1000000000000000,0\n1000000000000001,3\n1000000000000003,9','1000000000000004');
  assert.match(result,/observed range 1000000000000000 to 1000000000000003/);
  assert.match(result,/Predicted y\*\* — 12\n/);
  assert.match(result,/slope 3\n/);
  assert.match(result,/Training RMSE 0\n/);
});
