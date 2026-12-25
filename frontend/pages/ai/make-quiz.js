const AI_JSON_CACHE=new Map(),AI_JSON_INFLIGHT=new Map();
async function askJson(prompt,model=SAMPLE,extra={}){
  const useCache=extra.cache===true;
  const key=useCache?String(prompt).slice(0,4000):'';
  if(useCache&&AI_JSON_CACHE.has(key))return AI_JSON_CACHE.get(key);
  if(useCache&&AI_JSON_INFLIGHT.has(key))return await AI_JSON_INFLIGHT.get(key);
  const run=(async()=>{
    let out;
    if(typeof model.json==='function')out=await model.json(prompt,{modelTier:'default',cache:false,...extra});
    else{
      const t=(await model(prompt,{modelTier:'default',cache:false,...extra})).text;
      const s=t.indexOf('{'),a=t.indexOf('['),i=s>=0&&(a<0||s<a)?s:a,e=i===s?t.lastIndexOf('}'):t.lastIndexOf(']');
      out=JSON.parse(t.slice(i,e+1));
    }
    if(useCache&&out){
      AI_JSON_CACHE.set(key,out);
      if(AI_JSON_CACHE.size>40)AI_JSON_CACHE.delete(AI_JSON_CACHE.keys().next().value);
    }
    return out;
  })();
  if(useCache)AI_JSON_INFLIGHT.set(key,run);
  try{return await run}finally{if(useCache)AI_JSON_INFLIGHT.delete(key)}
}
function errMsg(e){
  switch(e?.code){
    case 'rate_limited':return 'Too many requests. Try again in a minute.';
    case 'not_granted':return 'Claude is unavailable here. Open the Claude artifact to use it.';
    case 'bad_key':return `${AINAME} did not accept the connection. Check Settings.`;
    case 'network':return PROVS[SAMPLE?.prov]?.local?`Could not reach ${AINAME}. Make sure it is running on this computer.`:`Could not reach ${AINAME}. Check your connection.`;
    case 'busy':return `${AINAME} is busy. Try again in a minute.`;
    case 'timeout':return `${AINAME} took too long to reply. Try again.`;
    default:return e?.detail||'Something went wrong. Try again.';
  }
}

let genJob;
function genBox(){
  if(!GENMSG&&!genJob)return '';
  return `<section class="zone" id="genbox">${genJob?`<p class="mut" role="status" style="margin:0">Writing ${genJob.count} new questions…</p>${waitHTML()}<button class="chip gen-cancel" data-a="gen-cancel">Cancel generation</button>`:''}${GENMSG?`<p class="mut" role="status" style="margin:0">${esc(GENMSG)}</p>`:''}</section>`;
}
function confirmGeneration(){
  if(GENNING||!SAMPLE||!CFG.labs.length)return;
  const mix=CFG.mix&&mixTotal(CFG.mix)&&mixTotal(CFG.mix)<=30?{...CFG.mix}:selectedMix('labs');
  if(!mix){GENMSG='Choose a total of 1–30 questions.';return home()}
  showModal('Generate questions with AI?',`Create ${mixTotal(mix)} questions from the selected topics. This uses your configured AI connection.`,'Generate',()=>gen(mix));
}
function cancelGeneration(){
  if(!genJob)return;
  const job=genJob;
  genJob=null;GENNING=false;
  job.request.abort();
  waitEnd(job.wait);
  GENMSG='Generation cancelled.';
  if(VIEW==='home'){home();app.querySelector('[data-a="quiz-gen"]')?.focus({preventScroll:true})}
}
async function gen(mix){
  if(GENNING||!SAMPLE||!CFG.labs.length)return;
  if(!mix){GENMSG='Choose a total of 1–30 questions.';return home()}
  const n=mixTotal(mix),labs=CFG.labs.slice();
  const job={request:new AbortController(),count:n,key:bankKey(),quiz:quizKey(),user:SY.user?.uid,wait:waitStart('genq',estGet('genq',2.5)*n+5,180,curModel)};
  genJob=job;GENNING=true;GENMSG='';home();
  app.querySelector('#genbox')?.scrollIntoView({block:'nearest'});
  const src=Object.keys(studyFiles).length?labs.map(l=>'['+l+'] '+LN[l]+'\n'+(studyFiles[l]||'').slice(0,Math.floor(40000/labs.length))).join('\n\n')
    :labs.flatMap(lab=>shuffle(B.filter(q=>q.l===lab&&!q.g)).slice(0,Math.max(2,Math.floor(120/labs.length)))).map(q=>'['+q.l+'] Q: '+q.q+(q.c?' | Code: '+q.c:'')+' | Answer: '+(q.t==='m'?ansText(q):q.a)+' | Why: '+(q.e||(q.k||[]).join('; '))).join('\n');
  const prompt=questionMixPrompt(mix)+' Use only facts found in the SOURCE MATERIAL. Create new questions rather than copying examples. '+STYLE+CTXRULE+' Add an "l" property to each question with a lab code from '+labs.join(', ')+'.\n\nSOURCE MATERIAL:\n'+src;
  let out=null,ok=false;
  try{out=await askJson(prompt+avoidQuestions(B.filter(q=>labs.includes(q.l))),SAMPLE,{signal:job.request.signal});ok=true}
  catch(error){if(genJob===job)GENMSG=errMsg(error)}
  if(genJob!==job)return;
  genJob=null;GENNING=false;waitEnd(job.wait,ok?'genq':null,n);
  if(bankKey()!==job.key||SY.user?.uid!==job.user)return;
  const stamp=Date.now().toString(36);
  const good=mixQuestions(parseQs(out).map((x,i)=>{const l=labs.includes(x.l)?x.l:(labs.length===1?labs[0]:null);return l?Object.assign(x,{id:'G'+stamp+i,l,g:true}):null}).filter(Boolean),mix,B);
  if(!good.length){if(!GENMSG)GENMSG='No usable questions came back. Try again.';if(VIEW==='home')home();return}
  good.map(fairOptions).forEach(q=>{B.push(q);BY[q.id]=q});ls.set(bankKey()+':gen',B.filter(q=>q.g));
  GENMSG='Added '+good.length+' of '+n+' requested questions.';if(VIEW==='home'){if(quizKey()===job.quiz)start(good.map(q=>q.id));else home()}
}

