// Run with Node 22+. Default mode exercises the site's local answers.
// --lm tests only a loaded LM Studio model on this computer, with synthetic prompts.
import {readFileSync,writeFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {performance} from 'node:perf_hooks';
const lm=process.argv.includes('--lm'),cases=[];
for(let i=1;i<=50;i++){
  const add=(group,q,expected)=>cases.push({group,q,expected});
  add('addition','What is '+(3*i)+' plus '+(i+4)+'?',4*i+4);
  add('subtraction','Calculate '+(5*i+31)+'-'+i,4*i+31);
  add('multiplication',i+' times '+(i+3),i*(i+3));
  add('division',(i*7)+' divided by 7',i);
  add('undefined',i+' divided by 0','undefined');
  add('precedence',i+' + 4 * '+(i+1),5*i+4);
  add('percentage',i+'% of '+(100*i),i*i);
  add('conversion',i+' km to m',1000*i);
  add('root','Square root of '+i*i,i);
  add('average','What is the average of '+i+', '+(i+3)+', '+(i+6)+'?',i+3);
}
const window={},env={window,Intl,Date,console};
const api='http://127.0.0.1:1234/v1/';
async function request(path,body){
  const r=await fetch(api+path,{redirect:'error',signal:AbortSignal.timeout(60000),...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
  if(!r.ok)throw Error('LM Studio returned '+r.status);
  return r.json();
}
let model='Revi local';
if(lm){
  const models=(await request('models')).data;
  model=process.env.REVI_MODEL||models.find(x=>!x.id.includes('embed'))?.id;
  if(!model)throw Error('Load a chat model in LM Studio.');
  console.log('Testing',model);
}else{
  for(const file of ['ai-facts','revi-live'])runInNewContext(readFileSync(new URL('../frontend/js/'+file+'.js',import.meta.url),'utf8'),env);
}
const results=[];
for(const {group,q,expected} of cases){
  const start=performance.now();
  const answer=lm?(await request('chat/completions',{model,temperature:0,max_tokens:64,messages:[{role:'system',content:'Answer in one short line. End with the numeric result or undefined. Use metres for conversions.'},{role:'user',content:q}]})).choices[0].message.content:window.aiFacts.sum(q);
  const ms=performance.now()-start;
  const line=(answer||'').split('\n')[0].replace(/,/g,'').replace(/−/g,'-');
  const number=line.match(/-?\d+(?:\.\d+)?(?=\s*(?:m|metres|meters)?\.?$)/i);
  const correct=expected==='undefined'?/undefined|cannot divide by zero|division by zero/i.test(line):!!number&&Number(number[0])===expected;
  const concise=!!line.trim()&&answer.length<200&&!/NaN|Infinity/.test(answer);
  results.push({group,q,expected,answer,correct,concise,ms});
  if(lm&&results.length%10===0)console.log(results.length,'of 500');
}
const times=results.map(r=>r.ms).sort((a,b)=>a-b);
const summary={model,total:results.length,correct:results.filter(x=>x.correct).length,concise:results.filter(x=>x.concise).length,medianMs:times[249],p95Ms:times[474]};
console.log(summary);
for(const group of new Set(results.map(x=>x.group)))console.log(group,results.filter(x=>x.group===group&&x.correct).length,'/ 50');
const out=process.argv.find(a=>a.startsWith('--out='))?.slice(6);
if(out)writeFileSync(out,JSON.stringify({summary,results},null,2));
if(summary.correct!==500||summary.concise!==500)process.exitCode=1;
