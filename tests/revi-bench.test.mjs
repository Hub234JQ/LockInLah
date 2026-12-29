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
test('streams, errors, retry, model separation and resume',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'revi-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  let count=0;
  const fake=async url=>{
    if(url.endsWith('/models'))return Response.json({data:[{id:'one'},{id:'two'}]});
    if(++count===1)return new Response('',{status:503});
    return new Response('data: {"choices":[{"delta":{"content":"hi"}}]}\n\ndata: [DONE]\n\n');
  };
  const go=model=>run(dir,3,1234,model,fake);
  assert.equal((await go('one')).get(1).status,'error');
  assert.equal((await go('one')).get(1).status,'review');
  assert.equal(count,4);
  assert.match(readFileSync(join(dir,'report.md'),'utf8'),/3 of 10000/);
  await assert.rejects(go('two'),/changed/);
});
