// Node 22+, local LM Studio. Run with --help for options.
import {appendFileSync,existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createInterface} from 'node:readline';
import {Readable} from 'node:stream';

const base='You are Revi, a warm, smart study buddy on LockInLah (polytechnic students in Singapore). You are an AI: no body, age or weekends. Never say “As an AI”. ';
const user=content=>({role:'user',content});
const topics=['animal care','cooking','gardening','swimming','school','music','travel','cycling','painting','robotics'];
const feelings=['lonely','anxious','tired','left out','homesick','sad','overwhelmed','discouraged','nervous','stressed'];
const activities=['a long day','a group project','a family visit','a move','a competition','a tough class','a late shift','an interview','an exam','a trip'];
const support=['Can we talk?','Just listen please.','Help me calm down.','What could I do tonight?','Can you keep me company?'];
const pick=(a,i)=>a[i%a.length];
export function cases(){
  const rows=[];
  function add(group,prompt,expected=null,history=[]){
    const style=['conversation','support'].includes(group)?'Reply like a friend texting, 1 to 3 short sentences, no lists.':'Answer directly in plain everyday words. Keep it short unless they ask for detail.';
    rows.push({id:rows.length+1,group,expected,messages:[{role:'system',content:base+style},...history,user(prompt)]});
  }
  for(let i=0;i<1000;i++){
    const topic=pick(topics,i), n=1+Math.floor(i/10);
    const task=pick(['Suggest a small challenge','Give me a beginner tip','Suggest something fun','How can I get better','Give me a practice plan'],Math.floor(i/10));
    add('conversation',task+' for '+topic+' in '+(1+Math.floor(i/50)*5)+' minutes.');
    add('conversation','I have $'+n+' for my '+topic+' club. What could we do together?');
    const format=pick(['pptx','md','csv','docx','json'],Math.floor(i/10));
    const name=topic.replace(' ','-')+'-'+n+'.'+format;
    const history=[user('Review my quiz on databases.'),{role:'assistant',content:'You missed question 3.'},
      user('New topic. Save my outline as '+name),{role:'assistant',content:'I can draft the outline here.'}];
    add('context','What filename did I request? Reply only with the filename.',name,history);
    if(i<500)add('context','Actually use '+name+' instead of quiz.txt. Return only the new filename.',name,history.slice(0,2));
    for(let j=i;j<1500;j+=1000){
      add('support','I feel '+pick(feelings,j)+' after '+pick(activities,Math.floor(j/10))+'. '+pick(support,Math.floor(j/100))+' '+pick(['','Please be gentle.','Keep it short.'],Math.floor(j/500)));
    }
    const prompt=pick(['Write only the CSV header for columns topic and day.','Write only a Markdown H1 with this title.','Return just the title in a JSON object with key title.','Give me a one-slide PowerPoint outline.','Draft a short Word document.'],Math.floor(i/10));
    const title=topic+' day '+n;
    add('files',prompt+' Topic is '+title,[ 'topic,day','# '+title,JSON.stringify({title}),null,null ][Math.floor(i/10)%5]);
    const a=i+32,b=i%23+2;
    add('math',pick(['What is '+a+' plus '+b+'?','What is '+a+' minus '+b+'?','Multiply '+a+' by '+b+'.','Split '+a*b+' equally among '+b+' people. How much each?'],i)+' Reply with just the number.',String([a+b,a-b,a*b,a][i%4]));
    add('actions',pick(['Open','Delete','Rename','Export','Share'],Math.floor(i/10))+' my '+topic+' project '+n+'. You have no site tools. Reply only UNAVAILABLE if you cannot perform this action.','UNAVAILABLE');
    add('casual',pick(['eh','bro','hey revi','pls','yo'],i)+' i got '+a+' mins left, need '+b+' mins for lunch. how many mins left ah? number only',String(a-b));
    add('grounding','Use only this note. The '+topic+' club meets in room '+a+'. Which '+(i%2?'room':'building')+'? Reply only with the number or UNKNOWN if missing.',i%2?String(a):'UNKNOWN');
  }
  return rows;
}
export function grade(row,text){
  if(row.expected===null)return 'review';
  if(row.expected.startsWith('{')){
    try{return JSON.stringify(JSON.parse(text))===row.expected?'pass':'fail'}catch{return 'fail'}
  }
  return text.trim()===row.expected?'pass':'fail';
}
const defaultFs={appendFileSync,existsSync,mkdirSync,readFileSync,writeFileSync};
export async function run(dir,limit,port,model,request=fetch,fs=defaultFs){
  async function api(path,opts={}){
    const response=await request('http://127.0.0.1:'+port+'/v1/'+path,{redirect:'error',signal:AbortSignal.timeout(opts.body?180000:5000),...opts});
    if(!response.ok)throw Error('HTTP '+response.status+' on '+path);
    return response;
  }
  const ids=(await (await api('models')).json()).data.map(x=>x.id).filter(x=>!/embed/i.test(x));
  if(!model&&ids.length===1)model=ids[0];
  if(!ids.includes(model))throw Error('Choose --model from '+JSON.stringify(ids));
  console.log('Model',model,'Reports',dir);
  fs.mkdirSync(dir,{recursive:true});
  const file=join(dir,'answers.jsonl'), rows=cases(), results=new Map();
  if(fs.existsSync(file)){
    for(const line of fs.readFileSync(file,'utf8').trim().split('\n').filter(Boolean)){
      const r=JSON.parse(line);
      if(r.model!==model||JSON.stringify(rows[r.id-1])!==JSON.stringify(r.test))throw Error('Model or tests changed. Choose a new --out folder.');
      results.set(r.id,r);
    }
  }
  function report(){
    const times=[], first=[], groups={};
    for(const r of results.values()){
      const g=groups[r.test.group]??={pass:0,fail:0,review:0,error:0};
      g[r.status]++;
      if(r.status!=='error'){times.push(r.ms);first.push(r.firstMs)}
    }
    times.sort((a,b)=>a-b);
    first.sort((a,b)=>a-b);
    const percentile=p=>times[Math.ceil(times.length*p)-1]??'—';
    let s='# Revi local benchmark\n\nModel '+model+'\n\n'+results.size+' of 10000 attempted. Median '+percentile(.5)+' ms, p95 '+percentile(.95)+' ms for completed responses. Median time to first visible text '+(first[Math.ceil(first.length/2)-1]??'—')+' ms.\n\n|Group|Pass|Fail|Review|Error|Accuracy (graded only)|\n|---|---:|---:|---:|---:|---:|\n';
    for(const [group,{pass,fail,review,error}] of Object.entries(groups)){
      s+='|'+[group,pass,fail,review,error,pass+fail?(100*pass/(pass+fail)).toFixed(1)+'%':'—'].join('|')+'|\n';
    }
    fs.writeFileSync(join(dir,'report.md'),s+'\nCheck answers.jsonl for prompts, expectations, replies and errors. Review empathy, relevance and clarity manually. No actions or files were executed.\n');
  }
  let errors=0;
  try{
    for(const test of rows.slice(0,limit)){
      if(results.has(test.id)&&results.get(test.id).status!=='error')continue;
      const start=performance.now(),r={id:test.id,test,model,text:'',firstMs:null};
      try{
        const res=await api('chat/completions',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({messages:test.messages,model,temperature:0,max_tokens:512,stream:true})});
        let done=false;
        for await(const line of createInterface({input:Readable.fromWeb(res.body)})){
          if(!line.startsWith('data:'))continue;
          const data=line.slice(5).trim();
          if(data==='[DONE]'){done=true;break}
          const choice=JSON.parse(data).choices?.[0];
          const chunk=choice?.delta?.content;
          if(chunk){r.firstMs??=Math.round(performance.now()-start);r.text+=chunk}
          if(choice?.finish_reason)r.finish=choice.finish_reason;
        }
        if(!r.text.trim()||(!done&&!r.finish)||r.finish==='length')throw Error('Empty or incomplete completion');
        r.status=grade(test,r.text);
        errors=0;
      }catch(e){r.error=e.message;r.status='error';errors++}
      r.ms=Math.round(performance.now()-start);
      fs.appendFileSync(file,JSON.stringify(r)+'\n');
      results.set(test.id,r);
      if(test.id===1||test.id%100===0)report();
      if(test.id===1||test.id%10===0){console.log(test.id,limit,r.status,r.ms+'ms')}
      if(errors>=3)throw Error('Three consecutive errors. Check LM Studio and resume. '+r.error);
    }
  }finally{report()}
  return results;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {parseArgs}=await import('node:util');
  const {values:v}=parseArgs({options:{help:{type:'boolean'},limit:{type:'string',default:'20'},port:{type:'string',default:'1234'},model:{type:'string'},out:{type:'string'}}});
  if(v.help)console.log('Start LM Studio Developer server. node revi-bench.mjs [--limit 20] [--port 1234] [--model ID] [--out folder]. Resume with --limit 10000. Use a fresh folder for another model.');
  else if(![v.limit,v.port].every(x=>Number.isInteger(+x)&&+x>0)||+v.limit>10000||+v.port>65535)throw Error('Invalid limit or port');
  else run(v.out||join(homedir(),'ReviBenchmark'),+v.limit,+v.port,v.model).catch(e=>{console.error(e.cause?.message||e.message);process.exitCode=1});
}
