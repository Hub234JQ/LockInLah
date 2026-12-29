const {test}=require('node:test');
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('../frontend/pages/ai/laptop-ai.js'),'utf8');
function setup(){
  const s={now:1000,selected:'a',requests:0,paired:false};
  const env={
    window:{addEventListener:(name,fn)=>s[name]=fn,reviModels:{size:()=>4,candidates:selected=>[selected]}},
    ls:{get:key=>key==='model'?s.selected:true},PROVS:{lmstudio:{mkey:'model'}},
    Date:{now:()=>s.now},AbortSignal:{timeout:()=>null},requestSignal:()=>null,lapOn:()=>s.paired,
    lmsModels:async()=>{s.requests++;return {ok:true,json:async()=>({data:[{id:s.selected}]})}},
    lmsReady:async()=>{s.requests++;return [s.selected]},
    makeLMStudio:model=>async text=>{if(s.fail)throw Error('offline');return {text,model}}
  };
  s.ask=require('node:vm').runInNewContext(source.slice(source.indexOf('/* LM Studio first'),source.indexOf('/* the models in memory now'))+';makeLocalFirst(true)',env);
  return s;
}
test('follow-ups retain the selected model and send every new prompt',async()=>{
  const s=setup();
  for(let i=0;i<10000;i++){
    s.now+=3000;
    const result=await s.ask('prompt '+i,{reviSize:4});
    assert.equal(result.text,'prompt '+i);
    assert.equal(result.model,'a');
  }
  assert.equal(s.requests,4000);
});
test('selection, refresh, paired devices, forced routing and errors bypass stale discovery',async()=>{
  const s=setup(),ask=()=>s.ask('test',{reviSize:4});
  await ask();
  s.selected='b';
  assert.equal((await ask()).model,'b');
  s['ai-checking']();
  await ask();
  s.paired=true;
  await ask();
  s.paired=false;
  await ask();
  await s.ask('force',{reviSize:4,reviForce:true});
  await ask();
  assert.equal(s.requests,14);
  s.fail=true;
  await assert.rejects(ask(),/offline/);
  s.fail=false;
  await ask();
  assert.equal(s.requests,16);
});
