/* Revi's memory must never keep secrets: its facts sync to every device and go to the AI (M1). */
const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function load(){
  const store=new Map(),localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
  const g={localStorage,console,setTimeout,clearTimeout,Date,Math,JSON,Promise,Map,Set,indexedDB:undefined,document:{addEventListener(){}},addEventListener(){}};g.window=g;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../frontend/js/revi-memory.js'),'utf8'),g);
  return g.reviMemory;
}
test('secrets are never saved as facts',()=>{
  const m=load();
  for(const t of ['my password is hunter22','My Gmail password: Abc12345!','my api key is sk-proj-abcdefgh12345678','use AIzaSyA1b2C3d4E5f6G7h8 for gemini',
    'github token ghp_abcdefghijklmnop1234','Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.abc','my NRIC is S1234567D','S9876543Z is my IC','OTP 482913',
    'my one-time code is 123456','my bank PIN is 4821','pin 1234','card number 4111 1111 1111 1111','4111111111111111 is my visa','my CVV is 123'])
    assert.equal(m.learn(t),false,t);
  assert.equal(m.facts().length,0);
});
test('ordinary facts are still kept',()=>{
  const m=load();
  for(const t of ['I study at NYP, year 2','My test is on 5 Feb','I like pin badges','I prefer short answers','My favourite anime is Frieren'])
    assert.equal(m.learn(t),true,t);
  assert.equal(m.facts().length,5);
});
test('natural and Singlish remember/info-only phrasings work and still block secrets',()=>{
  const m=load();
  for(const q of ['can you remeber this for game dev: free tools only','fyi i prefer short answers','take note: next time keep it simple','not making it now, for info only: 3 levels'])
    assert.match(m.told(q),/Okay, I will remember this/,q);
  assert.match(m.told('fyi my password is hunter22'),/will not keep passwords/);
  assert.equal(m.facts().length,4);
});
test('natural corrections are logged automatically without manual thumbs-down',()=>{
  const store=new Map(),localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
  const g={localStorage,console,setTimeout,clearTimeout,Date,Math,JSON,Promise,Map,Set,indexedDB:undefined,document:{addEventListener(){}},addEventListener(){}};g.window=g;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../frontend/js/revi-memory.js'),'utf8'),g);
  assert.equal(g.reviMemory.noteCorrection('hello','hi','hey'),false);
  assert.equal(g.reviMemory.noteCorrection('no, I meant short answers only','explain PCA','long answer...'),true);
  const saved=JSON.parse(store.get('rq-revi-rate')||'[]');
  assert.equal(saved.length,1);
  assert.equal(saved[0].v,'down');
  assert.equal(saved[0].auto,1);
  assert.ok(g.reviMemory.facts().some(f=>/short answers/i.test(f.t)));
});
