/* The same list changed on two devices before they were in step: both changes must stay. */
const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const code=fs.readFileSync(path.join(__dirname,'../frontend/pages/account/merge-changes.js'),'utf8');
const ctx=vm.createContext({});vm.runInContext(code+';this.mix=syncMix;this.rx=SYNC_MIX;',ctx);
const mix=(b,m,t,mine=true)=>JSON.parse(JSON.stringify(ctx.mix(b,m,t,mine)));
const n=(id,x={})=>({id,text:id,done:false,...x});

test('a new item on each device: both stay',()=>{
  const b=[n('a'),n('b')];
  assert.deepEqual(mix(b,[n('c'),...b],[n('d'),...b]).map(x=>x.id).sort(),['a','b','c','d']);
});
test('ticked here, renamed there: one item with both',()=>{
  assert.deepEqual(mix([n('a')],[n('a',{done:true})],[n('a',{text:'new'})]),[{id:'a',text:'new',done:true}]);
});
test('deleted on one device stays deleted',()=>{
  const b=[n('a'),n('b')];
  assert.deepEqual(mix(b,[n('b'),n('c')],b.concat(n('d'))).map(x=>x.id).sort(),['b','c','d']);
  assert.deepEqual(mix(b,b.concat(n('c')),[n('a')]).map(x=>x.id).sort(),['a','c']);
});
test('deleted there but changed here: the change stays',()=>{
  assert.deepEqual(mix([n('a'),n('b')],[n('a',{done:true}),n('b')],[n('b')]).map(x=>x.id).sort(),['a','b']);
});
test('the newer device wins when both changed the same thing',()=>{
  const b=[n('a')],m=[n('a',{text:'here'})],t=[n('a',{text:'there'})];
  assert.equal(mix(b,m,t,true)[0].text,'here');assert.equal(mix(b,m,t,false)[0].text,'there');
});
test('no known start: nothing is deleted',()=>{
  assert.deepEqual(mix(undefined,[n('a')],[n('b')]).map(x=>x.id).sort(),['a','b']);
});
test('quiz answers from two devices',()=>{
  const b={q1:{r:'c',n:1}};
  assert.deepEqual(mix(b,{...b,q2:{r:'w',n:1}},{...b,q3:{r:'c',n:1}}),{q1:{r:'c',n:1},q3:{r:'c',n:1},q2:{r:'w',n:1}});
});
test('steps inside a tracker, topics as pairs, plain lists',()=>{
  const b={cur:'p',people:[{id:'p',steps:[n('s1')],todo:[]}]},m=structuredClone(b),t=structuredClone(b);
  m.people[0].steps.push(n('s2'));t.people[0].todo.push(n('t1'));
  const r=mix(b,m,t);assert.equal(r.people[0].steps.length,2);assert.equal(r.people[0].todo.length,1);
  assert.deepEqual(mix([['L1','A']],[['L1','A'],['L2','B']],[['L1','A2']]),[['L1','A2'],['L2','B']]);
  assert.deepEqual(mix(['x','y'],['y','z'],['x','y','w']).sort(),['w','y','z']);
});
test('a list whose items cannot be told apart is not mixed',()=>{
  assert.deepEqual(mix([1,1],[1,1,2],[1,1,3],true),[1,1,2]);
  assert.deepEqual(mix([{a:1}],[{a:1},{a:2}],[{a:3}],false),[{a:3}]);
});
test('order: the newer device decides, the other items stay beside their neighbours',()=>{
  const b=['a','b','c'];
  assert.deepEqual(mix(b,['c','b','a'],['a','n','b','c'],true),['c','b','a','n']);
});
test('the ideas forum: posts, replies and kept links from two devices',()=>{
  const p=(id,t)=>({id,t,b:'',k:'Study',at:1}),r=(id,t)=>({id,by:'me',t,at:1}),b={m:{a:'want'},l:[{u:'https://x.dev',t:'x',at:1}],p:[p('p1','one')],r:{a:[r('1','hi')]}},m=structuredClone(b),t=structuredClone(b);
  m.p.unshift(p('p2','phone'));t.p.unshift(p('p3','laptop'));m.r.a.push(r('2','from phone'));t.r.a.push(r('3','from laptop'));t.r['https://x.dev']=[r('4','new')];m.l=[];t.l.unshift({u:'https://y.dev',t:'y',at:2});delete t.m.a;m.m.b='later';
  const o=mix(b,m,t,true);
  assert.deepEqual(o.p.map(x=>x.id).sort(),['p1','p2','p3']);assert.deepEqual(o.r.a.map(x=>x.id).sort(),['1','2','3']);assert.equal(o.r['https://x.dev'].length,1);
  assert.deepEqual(o.l.map(x=>x.u),['https://y.dev']);assert.deepEqual(o.m,{b:'later'});
});
test('only lists and records are mixed, never a game or a setting',()=>{
  for(const k of ['amlq-ideas','amlq-daily-notes','amlq-p-egx:p','amlq-timeline:aml','amlq-tracker','amlq-courts','amlq-p-egx:quiz-sets','amlq-fr-blocked','amlq-tcg-v2','amlq-aw-history','amlq-learn','amlq-piano','amlq-dance','amlq-daily-quiz-v1','amlq-p-egx:saved','amlq-guess-best','amlq-sprint-best','amlq-arcade-best','amlq-unlim-best'])assert.ok(ctx.rx.test(k),k);
  for(const k of ['amlq-look','amlq-p-egx:s','amlq-p-egx:cfg','amlq-coins','amlq-projects','amlq-ai'])assert.ok(!ctx.rx.test(k),k);
});
