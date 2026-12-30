import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createRequire} from 'node:module';

const read = file => readFileSync(new URL('../'+file,import.meta.url),'utf8');
const window = {};
runInNewContext(read('frontend/js/revi-models.js'),{window});
const {task,candidates} = window.reviModels;
const small = 'google/gemma-3-4b', large = 'google/gemma-3-12b-qat';

test('the bigger model answers, except small language jobs without an attachment',()=>{
  assert.equal(task('Hello'),4);
  assert.equal(task('Translate good morning to Malay'),4);
  assert.equal(task('What is gravity?'),12);
  assert.equal(task('Translate this page', true),12);
  assert.equal(task('Debug my code'),12);
  assert.equal(task('Why?'),12);
});
test('respect model availability, custom selections and manual mode',()=>{
  assert.deepEqual([...candidates(small,[small,large],12)],[large,small]);
  assert.deepEqual([...candidates(large,[small,large],4)],[small,large]);
  assert.deepEqual([...candidates(small,[small],12)],[small]);
  assert.deepEqual([...candidates('other',[large,small],12)],['other']);
  assert.deepEqual([...candidates(large,[small,large],0)],[large]);
});

const html = createRequire(import.meta.url)('./whole-page.cjs')(); // the page's code, with pages that load later put back
function setup({offline=false,fail=false,partial=false,enabled=true,backup=true}={}){
  const calls=[];
  const env={window:{...window,addEventListener(){}},AbortSignal,PROVS:{lmstudio:{name:'LM Studio',mkey:'model'},openrouter:{name:'OpenRouter'}},
    ls:{get:k=>k==='model'?small:enabled},provChain:()=>backup?['openrouter']:[],
    requestSignal:t=>t,lapOn:()=>false,lmsModels:async()=>({ok:!offline,json:async()=>({data:[{id:small},{id:large}]})}),
    makeLMStudio:id=>async(x,o)=>{
      calls.push(id);
      if(partial)o.onText({text:'first'});
      if(offline||partial||fail&&id===large)throw Error('unavailable');
      return {text:'ok'};
    },
    makeAuto:()=>Object.assign(async()=>{calls.push('online');return {text:'ok'}},{prov:'openrouter'})
  };
  runInNewContext(html.slice(html.indexOf('let recentDiscovery='),html.indexOf('function setAI()')),env);
  return {calls,make:env.makeLocalFirst};
}
test('retry a second local model before cloud and never replay partial output',async()=>{
  const a=setup({fail:true});
  assert.equal((await a.make()([],{reviSize:12})).reviModel,small);
  assert.deepEqual(a.calls,[large,small]);
  const b=setup({partial:true});
  await assert.rejects(b.make()([],{reviSize:12,onText(){}}));
  assert.deepEqual(b.calls,[large]);
});
test('offline server uses backup only for eligible requests',async()=>{
  const a=setup({offline:true});
  assert.equal((await a.make()([],{reviSize:4})).reviModel,'OpenRouter');
  assert.deepEqual(a.calls,['online']);
  const b=setup({offline:true});
  await assert.rejects(b.make(true)([],{reviSize:12}));
  assert.deepEqual(b.calls,[small]);
});
test('switching needs no cloud key and leaves unrelated requests alone',async()=>{
  const a=setup({backup:false});
  await a.make()([],{reviSize:12});await a.make()([]);
  assert.deepEqual(a.calls,[large,small]);
  const b=setup({enabled:false});
  await b.make()([],{reviSize:12});
  assert.deepEqual(b.calls,[small]);
});

test('a greeting alone is quick, a question after it is routed by its content',()=>{
  for(const q of ['Hi Revi!', 'hello there', 'Thank you so much'])assert.equal(task(q),4);
  for(const q of ['Hi, why GDP?', 'Hey debug SQL', 'OK prove it', 'Hi, solve x'])assert.equal(task(q),12);
});
