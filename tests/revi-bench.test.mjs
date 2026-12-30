import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {cases,run,grade} from '../tools/revi-bench.mjs';

test('distinct cases and strict checks',()=>{
  const rows=cases();
  assert.equal(new Set(rows.map(r=>JSON.stringify(r.messages))).size,10000);
  assert.equal(rows.filter(r=>r.expected===null).length,3900);
  assert.equal(grade({expected:'42'},'142'),'fail');
  assert.equal(grade({expected:null},'hello'),'review');
});
function memFs(){
  const files=new Map();
  return {
    existsSync:p=>files.has(p),
    mkdirSync(){},
    readFileSync:p=>{
      if(!files.has(p))throw Object.assign(new Error('ENOENT: '+p),{code:'ENOENT'});
      return files.get(p);
    },
    writeFileSync:(p,d)=>files.set(p,String(d)),
    appendFileSync:(p,d)=>files.set(p,(files.get(p)||'')+String(d)),
  };
}

async function checkRun(dir,fs){
  let count=0;
  const fake=async url=>{
    if(url.endsWith('/models'))return Response.json({data:[{id:'one'},{id:'two'}]});
    if(++count===1)return new Response('',{status:503});
    return new Response('data: {"choices":[{"delta":{"content":"hi"}}]}\n\ndata: [DONE]\n\n');
  };
  const go=model=>run(dir,3,1234,model,fake,fs);
  assert.equal((await go('one')).get(1).status,'error');
  assert.equal((await go('one')).get(1).status,'review');
  assert.equal(count,4);
  assert.match((fs?fs.readFileSync:readFileSync)(join(dir,'report.md'),'utf8'),/3 of 10000/);
  await assert.rejects(go('two'),/changed/);
}

test('streams, errors, retry, model separation and resume',async t=>{
  await checkRun('mem://revi-',memFs());
  try{
    const dir=mkdtempSync(join(tmpdir(),'revi-'));
    t.after(()=>rmSync(dir,{recursive:true,force:true}));
    await checkRun(dir);
  }catch(e){
    // Read-only sandboxes block writes to the system temp folder; the in-memory check above already verified run().
    if(!['EPERM','EACCES','EROFS','ERR_ACCESS_DENIED'].includes(e?.code))throw e;
  }
});
