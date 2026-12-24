import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read = file => readFileSync(new URL('../'+file,import.meta.url),'utf8');
const window = {};
for (const file of ['js/revi-models.js','js/revi-session.js']) runInNewContext(read(file),{window});
const {plan,explicit} = window.reviSession;

test('temporary requests leave ordinary arithmetic alone',()=>{
  assert.ok(explicit.test('18+'));
  assert.ok(explicit.test('18 plus'));
  assert.ok(!explicit.test('Calculate 18 + 20'));
  assert.ok(!explicit.test('18 plus 20'));
});
test('general temporary questions stay away from the catalogue',()=>{
  const request=plan('Which weekly picks do you recommend?',null,'',false);
  assert.equal(request.rank,'');
  assert.equal(request.size,12);
  assert.equal(request.useModel,true);
  assert.equal(plan('Hi',null,'',false).size,4);
});
test('chart and explanation routes preserve follow-up context',()=>{
  const previous={kind:'general'};
  const weekly=plan('Weekly picks',previous,'',true);
  assert.equal(weekly.kind,'general-weekly');
  const next=plan('Show the second',previous,'',true);
  assert.equal(next.rank,'previous');
  assert.equal(next.position,1);
  assert.equal(next.useModel,false);
  const request=plan('Recommend the top 5 animated titles with images',previous,'',true);
  assert.equal(request.position,null);
  assert.equal(request.kind,'videos');
  assert.equal(request.size,12);
  assert.equal(request.useModel,true);
});
test('temporary bridge requires local-only routing even if cloud is selected',async()=>{
  const html=read('index.html');
  const factory=html.slice(html.indexOf('function reviSessionProvider('),html.indexOf('window.aiBridge='));
  const provider=runInNewContext(factory+';reviSessionProvider()',{
    FEAT:{ai:true},provNow:()=> 'openrouter',
    makeLocalFirst:localOnly=>{
      assert.equal(localOnly,true);
      return async (_,o)=>{assert.equal(o.cache,false);assert.equal(o.reviSize,12);throw Error('offline')};
    }
  });
  await assert.rejects(provider.ask([],null,12),/offline/);
});
