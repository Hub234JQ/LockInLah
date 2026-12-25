let LMS_BUSY=false,LMS_MSG='';
const PROVS={
  openrouter:{name:'OpenRouter',free:true,key:'amlq-openrouter-key',mkey:'amlq-openrouter-model',url:'https://openrouter.ai/api/v1',auto:1,only:/:free$/,models:['meta/muse-ember-1.1:free','recursive/flint-v1.1:free','google/gemma-4-31b-it:free','z-ai/glm-5.3:free'],pref:[/deepseek/,/gemma-4-31b/,/nemotron-3-ultra/,/qwen3/,/llama-3\.3-70b/,/gpt-oss/,/nemotron-3\.5-super/,/mistral/,/gemma/],skip:/^~|toolcall|lfm|1\.7b|nano/i,get:'https://openrouter.ai/settings/keys',where:'OpenRouter → Keys',cost:'Free: only uses the free models (names end in "free"). No card needed; a small daily limit.'},
  gemini:{name:'Gemini',free:true,key:GKEY,mkey:GPKEY,models:GMODELS,get:'https://aistudio.google.com/apikey',where:'Google AI Studio → API keys',cost:'Free. Google gives a free daily limit, no card needed.'},
  mistral:{name:'Mistral',hidden:true,free:true,key:'amlq-mistral-key',mkey:'amlq-mistral-model',url:'https://api.mistral.ai/v1',auto:1,only:/^(mistral-(medium|small|large)-latest|magistral-(small|medium)-latest)$/,models:['mistral-medium-latest','mistral-small-latest'],pref:[/^mistral-medium/,/^mistral-small/,/^mistral-large/,/^magistral-small/,/^magistral-medium/],get:'https://console.mistral.ai/api-keys',where:'Mistral Console → API Keys',cost:'Free "Experiment" plan: verify a phone number, no card. Slower limits.'},
  cerebras:{name:'Cerebras',hidden:true,free:'card',key:'amlq-cerebras-key',mkey:'amlq-cerebras-model',url:'https://api.cerebras.ai/v1',auto:1,models:['gpt-oss-120b','llama-3.3-70b','llama3.1-8b'],pref:[/gpt-oss-120b/,/qwen-3-235b/,/llama-3\.3-70b/,/llama-4/,/qwen/,/llama3\.1-8b/],get:'https://cloud.cerebras.ai/',where:'Cerebras Cloud → API Keys',cost:'Free to use, but sign-up asks for a card. A daily limit. Very fast answers.'},
  claudeai:{name:'Claude',hidden:true,key:'amlq-claudeai-none',mkey:'amlq-claudeai-model',models:['claude-opus-5-5','claude-sonnet-5-5','claude-haiku-5-5']},
  claude:{name:'Claude',key:'amlq-claude-key',mkey:'amlq-claude-model',models:['claude-opus-5-5','claude-sonnet-5-5','claude-haiku-5-5'],get:'https://console.anthropic.com/settings/keys',where:'Claude Console → API keys',cost:'Pay per use: add credits in the Claude Console. This is separate from a Claude Pro or Max subscription.'},
  openai:{name:'ChatGPT',key:'amlq-openai-key',mkey:'amlq-openai-model',url:'https://api.openai.com/v1',models:['gpt-5-mini','gpt-5','gpt-4.1-mini'],get:'https://platform.openai.com/api-keys',where:'OpenAI Platform → API keys',cost:'Pay per use: add credits on the OpenAI Platform. This is separate from a ChatGPT Plus subscription.'},
  ollama:{name:'Ollama',hidden:true,local:true,mkey:'rq-ollama-model',url:OLLAMA_URL+'/v1',models:[]},
  lmstudio:{name:'LM Studio',hidden:true,local:true,mkey:'rq-lmstudio-model',url:LMS_URL,models:[]}};
/* free providers change their model list often: ask once per visit which ones exist */
const DISC={};
function discover(pv,key){const P_=PROVS[pv];if(DISC[pv])return DISC[pv];
  DISC[pv]=(async()=>{try{const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),8000);
    const r=await fetch(P_.url+'/models',{signal:ac.signal,headers:{Authorization:'Bearer '+key}});clearTimeout(tm);if(!r.ok)return;
    const d=await r.json();let ids=(d.data||[]).map(x=>x.id).filter(Boolean);
    if(P_.only)ids=ids.filter(x=>P_.only.test(x));if(P_.skip)ids=ids.filter(x=>!P_.skip.test(x));
    const rank=x=>{const i=P_.pref.findIndex(re=>re.test(x));return i<0?99:i};
    ids=ids.filter(x=>rank(x)<99||ids.length<4).sort((a,b)=>rank(a)-rank(b)).slice(0,5);
    if(ids.length){P_.models=ids;updAIsel()}}catch(e){}})();
  return DISC[pv]}
function updAIsel(){document.querySelectorAll('select[data-gm]').forEach(el=>{const pv=el.dataset.gm,P_=PROVS[pv];if(!P_)return;const cur=ls.get(P_.mkey,'');el.innerHTML=mOpts(P_,cur)})}
/* short, readable model names: nvidia/nemotron-3-ultra-550b-a55b:free → Nemotron 3 Ultra 550B, with the maker in the menu */
const MMAKER={gemma:'Google',gemini:'Google',nemotron:'NVIDIA',llama:'Meta',qwen:'Alibaba',deepseek:'DeepSeek',mistral:'Mistral',phi:'Microsoft',gpt:'OpenAI',kimi:'Moonshot',glm:'Zhipu'};
const mShort=m=>{const id=String(m).replace(/:free$/,'').split('/').pop();let size=false;
  return id.split('-').filter(w=>{if(/^(it|instruct|chat|preview|latest|a\d+(\.\d+)?b)$/i.test(w))return false;if(/^\d+(\.\d+)?b$/i.test(w)){if(size)return false;size=true}return true})
    .map(w=>/^\d+(\.\d+)?b$/i.test(w)?w.toUpperCase():/^(vl|ai|gpt|qat)$/i.test(w)?w.toUpperCase():w.charAt(0).toUpperCase()+w.slice(1)).join(' ')||id};
const mName=m=>{if(MOPT[m])return MOPT[m];const id=String(m).toLowerCase(),fam=Object.keys(MMAKER).find(k=>id.includes(k));return mShort(m)+(fam?' · '+MMAKER[fam]:'')+(/-vl\b|vision/.test(id)?' · reads images':'')};
/* two Gemma 3 sizes on the laptop: Revi can choose one for each question, or you pick one and it stays */
const lmsAuto=()=>new Set(PROVS.lmstudio.models.map(m=>window.reviModels?.size(m)).filter(Boolean)).size>1;
const mOpts=(P_,cur)=>P_===PROVS.lmstudio&&lmsAuto()&&window.reviModels.size(cur)?`<option value="@auto"${ls.get('rq-revi-auto',true)?' selected':''}>Auto, 4B or 12B</option>`+mOptsOf(P_,ls.get('rq-revi-auto',true)?'':cur):mOptsOf(P_,cur);
const mOptsOf=(P_,cur)=>[...(P_.local?[]:['']),...P_.models,...(cur&&!P_.models.includes(cur)?[cur]:[])].map(m=>`<option value="${esc(m)}"${cur===m?' selected':''}>${esc(mName(m))}</option>`).join('');
/* the provider in use: the one picked in Settings if it has a key, else any provider with a key */
const provNow=()=>{
  if(OLLAMA_LOCAL&&ls.get(OLLAMA_USE,false)&&ls.get(PROVS.ollama.mkey,''))return 'ollama';
  if(LMS_OK&&ls.get(LMS_USE,false)&&ls.get(PROVS.lmstudio.mkey,''))return 'lmstudio';
  const p=ls.get(AIKEY,'');
  /* hidden providers (removed from Settings) are never used, even if a key was saved */
  if(PROVS[p]?.key&&!PROVS[p].hidden&&ls.get(PROVS[p].key,''))return p;
  return provChain()[0]||'';
};
/* every provider with a saved key, best first (Settings order): used to switch AI by itself when one runs out */
const provChain=()=>Object.keys(PROVS).filter(k=>PROVS[k].key&&!PROVS[k].hidden&&ls.get(PROVS[k].key,''));
const makeProv=p=>{const k=ls.get(PROVS[p].key,'');const f=p==='gemini'?makeGemini(k):p==='claude'?makeClaude(k):makeOpenAI(k,p);f.prov=p;return f};
/* the picked AI first; if it fails (limit reached, busy, offline, bad key) try the next AI that has a key */
function makeAuto(first){
  const order=[first,...provChain().filter(k=>k!==first)],made={};
  const get=p=>made[p]||(made[p]=makeProv(p));
  const run=async(how,x,o={})=>{let err=null;w.prov=first;w.gemini=first==='gemini';w.switched='';w.why='';AINAME=PROVS[first].name;
    for(const p of order){const f=get(p);
      try{const r=await (how?f.json(x,o):f(x,o));w.prov=p;w.gemini=!!f.gemini;w.switched=p!==first?PROVS[p].name:'';AINAME=PROVS[p].name;return r}
      catch(e){if(o.signal?.aborted||e?.name==='AbortError'&&!e.code)throw e;if(!err)w.why=PROVS[p].name+(e.code==='rate_limited'?(/per-day|per day|daily|quota/i.test(e.detail||'')?' used up its free limit for today':' got too many questions a minute'):e.code==='busy'||e.code==='timeout'?' was busy':e.code==='network'?" couldn't be reached":e.code==='bad_key'?"'s key didn't work":e.code==='error'&&/picture/.test(e.detail||'')?" can't read pictures":' had an error');err=err||e}}
    throw err};
  const w=(x,o)=>run(false,x,o);w.json=(x,o)=>run(true,x,o);w.prov=first;w.gemini=first==='gemini';w.switched='';return w}
function makeOllama(){
  async function call(input,opts,json){
    const model=ls.get(PROVS.ollama.mkey,'');
    if(!model)throw {detail:'Select an Ollama model in AI settings.'};
    GTRY=model;
    const messages=typeof input==='string'?[{role:'user',content:input}]:input.map(m=>({role:m.role,content:String(m.content)}));
    if(opts.media?.length)messages.at(-1).images=opts.media.map(m=>m.data);
    const max=opts.max_tokens??(json?null:900);
    const timeout=AbortSignal.timeout(opts.schema?150000:json?240000:180000);
    let response,data;
    try{
      response=await fetch(OLLAMA_URL+'/api/chat',{
        method:'POST',signal:requestSignal(timeout,opts.signal),headers:{'Content-Type':'application/json'},
        body:JSON.stringify({model,messages,stream:false,think:false,
          ...(opts.schema?{format:opts.schema}:{}),
          ...(max?{options:{num_predict:max}}:{})})
      });
      data=await response.json().catch(()=>null);
    }catch{
      opts.signal?.throwIfAborted();
      if(timeout.aborted)throw {detail:'Ollama took too long. Check that the model responds in PowerShell, then try again.'};
      throw {detail:'The browser could not connect to Ollama at localhost:11434. Keep Ollama open and use the local LockInLah address.'};
    }
    opts.signal?.throwIfAborted();
    if(timeout.aborted)throw {detail:'Ollama timed out while returning the reply. Try a shorter prompt or a faster model.'};
    if(response.status===404)throw {detail:`Ollama could not find “${model}”. Select an installed model in AI settings.`};
    if(!response.ok){
      const detail=typeof data?.error==='string'?data.error.slice(0,180):`HTTP ${response.status}`;
      throw {detail:`Ollama returned ${detail}`};
    }
    if(!data)throw {detail:'Ollama returned an unreadable reply. Check that Ollama is running and up to date.'};
    const text=typeof data.message?.content==='string'?data.message.content.trim():'';
    if(!text)throw {detail:'Ollama returned an empty response. Try a short prompt or select another model.'};
    if(!json){opts.onText?.({text});return {text}}
    try{return JSON.parse(text.replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/gi,''))}
    catch{
      throw {detail:data.done_reason==='length'?'Ollama reached the scene length limit. Try a shorter premise or action.':'Ollama returned an invalid scene response. Try again or select another model.'};
    }
  }
  const model=(input,opts={})=>call(input,opts,false);
  model.json=(input,opts={})=>call(input,opts,true);
  model.prov='ollama';
  return model;
}
/* Why LM Studio did not answer, in words that say what to do. */
const lmsBase=()=>window.aiServer?.base||LMS_URL;
const lmsModels=signal=>window.aiServer?.models(signal)??fetch(LMS_URL+'/models',{signal,cache:'no-store'});
window.addEventListener('ai-checking',()=>{
  LMS_MSG='';
  const msg=document.querySelector('#lms-zone .ai-msg');if(msg)msg.textContent='';
});
async function lmsWhy(){
  for(const name of ['loopback-network','local-network-access'])try{if((await navigator.permissions.query({name})).state==='denied')return 'Your browser is blocking this site from LM Studio. Click the icon beside the web address, allow local network access, then try again.'}catch{}
  for(const base of [LMS_URL,'http://127.0.0.1:1234/v1'])try{await fetch(base+'/models',{mode:'no-cors',signal:AbortSignal.timeout(4000)});return 'LM Studio is on, but it is blocking this site. In LM Studio open Developer → Server Settings and turn on Enable CORS.'}catch{}
  return 'No response on port 1234. In LM Studio → Developer, start the server on port 1234, then click Check connection.';
}
/* read a reply while the model is still writing it, so the first words show in about a second */
async function lmsStream(response,onText){
  const reader=response.body.getReader(),dec=new TextDecoder();let rest='',text='',finish=null,error=null;
  for(;;){
    const {done,value}=await reader.read();rest+=done?dec.decode():dec.decode(value,{stream:true});
    const lines=rest.split('\n');rest=done?'':lines.pop();
    for(const line of lines){
      const m=/^data:\s*(\{.*)$/.exec(line.trim());if(!m)continue;
      let part;try{part=JSON.parse(m[1])}catch{continue}
      if(part.error){error=part.error;continue}
      const c=part.choices?.[0];finish=c?.finish_reason||finish;
      if(c?.delta?.content){text+=c.delta.content;const shown=text.replace(/<think>[\s\S]*?(<\/think>|$)/gi,'').trim();if(shown)onText({text:shown})}
    }
    if(done)return error&&!text?{error}:{choices:[{message:{content:text},finish_reason:finish}]};
  }
}
/* load the model before the first question; it unloads by itself after an hour without use */
let LMS_WARM=0;
async function lmsWarm(){
  const model=ls.get(PROVS.lmstudio.mkey,'');if(!FEAT.ai||provNow()!=='lmstudio'||!model||Date.now()-LMS_WARM<600000)return;
  LMS_WARM=Date.now();
  if(window.reviModels?.size(model)&&ls.get('rq-revi-auto',true)&&(await lmsReady(AbortSignal.timeout(3000))).some(id=>reviModels.size(id)))return;
  fetch(lmsBase()+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(90000),body:JSON.stringify({model,max_tokens:1,messages:[{role:'user',content:'Hi'}]})}).then(r=>{if(!r.ok)LMS_WARM=0},()=>{LMS_WARM=0});
}
window.addEventListener('ai-server',e=>{if(!e.detail.on)LMS_WARM=0});
/* while you are still typing: let the loaded model read the file or question on screen, so only your own words are left to read */
let LMS_PRE=null,LMS_READ='';
async function lmsPreRead(text){
  const model=ls.get(PROVS.lmstudio.mkey,'');if(!FEAT.ai||ASKING||provNow()!=='lmstudio'||!model||text.length<1200||text===LMS_READ)return;
  LMS_READ=text;const stop=LMS_PRE=new AbortController(),ready=await lmsReady(AbortSignal.timeout(3000)),auto=ls.get('rq-revi-auto',true)&&window.reviModels?.size(model);
  const use=ready.includes(model)?model:auto?ready.find(id=>reviModels.size(id)):'';if(!use||stop.signal.aborted)return;
  fetch(lmsBase()+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json'},signal:stop.signal,body:JSON.stringify({model:use,max_tokens:1,messages:[{role:'user',content:text}]})}).catch(()=>{});
}
function makeLMStudio(localModel){
  async function call(input,opts,json){
    const model=localModel||ls.get(PROVS.lmstudio.mkey,'');
    if(!model)throw {detail:'Select an LM Studio model in AI settings.'};
    GTRY=model;
    /* Gemma only takes question, answer, question, answer: join two in a row (one is left over when an answer failed) */
    const messages=[];
    for(const m of typeof input==='string'?[{role:'user',content:input}]:input){const last=messages.at(-1),content=String(m.content);if(last?.role===m.role)last.content+='\n\n'+content;else if(last||m.role!=='assistant')messages.push({role:m.role,content})}
    LMS_PRE?.abort();LMS_PRE=null;
    if(opts.media?.length){const last=messages.at(-1);last.content=[{type:'text',text:last.content},...opts.media.map(m=>({type:'image_url',image_url:{url:'data:'+m.mime+';base64,'+m.data}}))]}
    const heat=opts.temperature,max=opts.max_tokens??(json?null:2000),timeout=AbortSignal.timeout(json?240000:180000);
    const live=!json&&!!opts.onText;
    const send=schema=>fetch(lmsBase()+'/chat/completions',{method:'POST',signal:requestSignal(timeout,opts.signal),headers:{'Content-Type':'application/json'},
      body:JSON.stringify({model,messages,stream:live,...(max?{max_tokens:max}:{}),...(heat==null?{}:{temperature:heat}),...(schema?{response_format:{type:'json_schema',json_schema:{name:'reply',strict:true,schema}}}:{})})});
    let response,data;
    try{
      response=await send(opts.schema);
      if(response.status===400&&opts.schema)response=await send(null); /* some models can't follow a fixed format */
      data=live&&response.ok&&/event-stream/.test(response.headers.get('content-type')||'')?await lmsStream(response,opts.onText):await response.json().catch(()=>null);
    }catch{
      opts.signal?.throwIfAborted();
      throw {detail:timeout.aborted?'LM Studio took too long. Try a shorter question or a smaller model.':await lmsWhy()};
    }
    opts.signal?.throwIfAborted();
    LMS_WARM=Date.now();
    if(!response.ok||data?.error){
      const why=String(data?.error?.message||data?.error||'HTTP '+response.status).slice(0,180);
      throw {request:response.status===400&&!/load|memory|resource/i.test(why),detail:response.status===401?'LM Studio is asking for a key. Turn off Require Authentication in its Server Settings.':/context|n_ctx|tokens to keep/i.test(why)?'This is too long for the loaded model. In LM Studio, load it with a bigger Context Length.':/not found|no model/i.test(why)?`LM Studio could not load “${model}”. Pick another model in AI settings.`:'LM Studio: '+why};
    }
    const choice=data?.choices?.[0],text=String(choice?.message?.content||'').replace(/<think>[\s\S]*?(<\/think>|$)/gi,'').trim();
    if(!text)throw {detail:choice?.finish_reason==='length'?'The model ran out of room while thinking. Try a shorter question or another model.':'LM Studio returned an empty reply. Try again or pick another model.'};
    if(!json){opts.onText?.({text});return {text}}
    const raw=text.replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/gi,'');
    try{return JSON.parse(raw)}catch{}
    const from=raw.search(/[[{]/),to=Math.max(raw.lastIndexOf(']'),raw.lastIndexOf('}'));
    try{return JSON.parse(raw.slice(from,to+1))}catch{throw {detail:choice?.finish_reason==='length'?'LM Studio reached its length limit. Ask for less at one time.':'LM Studio returned a reply this page could not read. Try again or pick another model.'}}
  }
  const model=(input,opts={})=>call(input,opts,false);
  model.json=(input,opts={})=>call(input,opts,true);
  model.prov='lmstudio';
  return model;
}
/* LM Studio first on this laptop; when it is off or fails, the online AI you have a key for answers instead */
function makeLocalFirst(localOnly=false){
  let other=null,otherId='';
  const run=async(how,x,o={})=>{
    const selected=ls.get(PROVS.lmstudio.mkey,''),router=window.reviModels;
    const target=o.reviSize&&router?.size(selected)&&ls.get('rq-revi-auto',true)?o.reviSize:0;
    const id=localOnly?'':provChain()[0];
    let streamed=false,ready=[];
    const opts=o.onText?{...o,onText:r=>{if(r.text)streamed=true;o.onText(r)}}:o;
    const call=m=>how?m.json(x,opts):m(x,opts);
    w.prov='lmstudio';w.gemini=false;w.switched='';w.why='';w.loading='';if(!localOnly)AINAME=PROVS.lmstudio.name;
    let online=true,ids=[];
    if(id||target){
      try{
        const signal=requestSignal(AbortSignal.timeout(3000),o.signal),[r,up]=await Promise.all([lmsModels(signal),lmsReady(signal)]);ready=up;
        online=r.ok;
        if(online&&target)ids=(await r.json()).data?.map(m=>m.id)||[];
      }catch{online=false}
      o.signal?.throwIfAborted();
    }
    if(online||!id){
      const models=target?router.candidates(selected,ids,target,o.reviForce?[]:ready):[selected];
      if((id||target)&&!ready.includes(models[0]))w.loading=models[0];
      for(const model of models){
        try{
          const result=await call(makeLMStudio(model));
          if(o.reviSize&&!how)result.reviModel=model;
          if(target===12&&router.size(model)===4&&ids.some(i=>router.size(i)===12))result.reviBigger=true;
          return result;
        }catch(e){
          if(streamed||o.signal?.aborted||e?.name==='AbortError'&&!e.code)throw e;
          if((e.request||model===models.at(-1))&&!id)throw e;
          w.why='LM Studio had a problem';w.loading='';
          if(e.request)break; /* the other model would refuse it too, after half a minute of loading */
        }
      }
    }else w.why='LM Studio is off';
    if(otherId!==id){otherId=id;other=makeAuto(id)}
    const r=await call(other);w.prov=other.prov;w.gemini=other.gemini;w.switched=PROVS[other.prov].name;
    if(o.reviSize&&!how)r.reviModel=w.switched;
    return r;
  };
  const w=(x,o)=>run(false,x,o);w.json=(x,o)=>run(true,x,o);w.prov='lmstudio';w.gemini=false;w.switched='';return w;
}
/* the models in memory now */
async function lmsReady(signal){
  try{const r=await fetch(lmsBase().replace(/\/v1$/,'/api/v0')+'/models',{signal,cache:'no-store'});return (await r.json()).data.filter(m=>m.state==='loaded').map(m=>m.id)}catch{return []}
}
function setAI(){
  if(!FEAT.ai){SAMPLE=null;AINAME='AI';return}
  if(window.claude&&window.claude.use)return;
  const p=provNow(),k=PROVS[p]?.key?ls.get(PROVS[p].key,''):'';GMODEL=null;
  SAMPLE=p?(p==='ollama'?makeOllama():p==='lmstudio'?makeLocalFirst():makeAuto(p)):null;
  if(SAMPLE)SAMPLE.prov=p;AINAME=p?PROVS[p].name:'AI';
  if(p&&PROVS[p].auto)discover(p,k);
}
function ollamaSettings(){
  const saved=ls.get(PROVS.ollama.mkey,''),using=provNow()==='ollama';
  const models=[...new Set([...PROVS.ollama.models,...(saved?[saved]:[])])];
  return `<div class="gap"></div><section class="zone"><h3>Ollama on this device</h3>
    <p class="mut">Open Ollama and download a model, then find it here. The quiz sends requests to <code>localhost:11434</code>.</p>
    <div class="row"><button class="btn alt" data-a="ollama-find" ${OLLAMA_BUSY?'disabled':''}>${OLLAMA_BUSY?'Looking for models…':'Find models'}</button>
    ${models.length?`<select id="ollama-model" aria-label="Ollama model">${models.map(m=>`<option value="${esc(m)}" ${saved===m?'selected':''}>${esc(m)}</option>`).join('')}</select>
    <button class="btn" data-a="ollama-use">Use Ollama</button>`:''}
    ${using?'<button class="chip" data-a="ollama-stop">Stop using Ollama</button>':''}</div>
    <p class="mut" role="status" style="margin-bottom:0">${esc(OLLAMA_MSG||(using?'Using Ollama.':''))}</p></section>`;
}
function lmStudioSettings(){
  const P_=PROVS.lmstudio,saved=ls.get(P_.mkey,''),using=provNow()==='lmstudio',models=[...new Set([...P_.models,...(saved?[saved]:[])])];
  const backup=provChain()[0],find=`<button type="button" class="chip" data-a="lms-find" ${LMS_BUSY?'disabled':''}>${LMS_BUSY?'Looking…':using?'Refresh list':'Find models'}</button>`;
  if(using)setTimeout(lmsList);
  return `<div id="lms-zone" class="ai-lms"><p class="mut ai-cost">Runs on this laptop. No key and no daily limit.${using?backup?` When it is off, Revi uses <b>${esc(PROVS[backup].name)}</b>.`:' Save a free Gemini or OpenRouter key too, so Revi still works when this laptop is off.':''}</p>
    ${using?'':`<ol class="mut ai-steps"><li>Install <a href="https://lmstudio.ai" target="_blank" rel="noopener">LM Studio</a> and download a model.</li><li>Start its server: press <b>Start AI</b> below on Windows, or turn it on in LM Studio with <b>Enable CORS</b>.</li><li>Press Find models. If the browser asks to reach apps on this device, choose Allow.</li></ol>`}
    <div class="lms-controls">
      ${window.aiServer?.slot('status')||''}
      ${using?'<button type="button" class="chip" data-a="lms-test">Test</button>':''}
      <details><summary class="chip">More</summary>
        <div class="chips">${window.aiServer?.slot('tools')||''}${using?find+'<button type="button" class="chip" data-a="lms-stop">Stop using</button>':''}</div>
        <label class="lms-auto"><input type="checkbox" id="revi-auto" ${ls.get('rq-revi-auto',true)?'checked':''}> Pick the Gemma 3 model for each question <span class="mut">(the one already loaded answers first, because swapping takes about 30 seconds)</span></label>
        <small>With Gemma 3 selected, use 4B for quick replies and 12B for complex questions and images when available.</small>
        ${window.aiServer?.guide()||''}
      </details>
    </div>
    <div class="ai-pick">${models.length?`<label class="field">Model<select id="lms-model"${using?' data-lms-now':''}>${lmsPicks(P_.models)}</select></label>`:''}${using?'':find}${models.length&&!using?'<button type="button" class="btn" data-a="lms-use">Use LM Studio</button>':''}</div>
    <p class="mut ai-msg" role="status">${esc(LMS_MSG)}</p></div>`;
}
const lmsIds=j=>[...new Set((j?.data||[]).map(m=>m?.id).filter(id=>typeof id==='string'&&id&&!/embed/i.test(id)))];
/* models added in LM Studio show up by themselves: asked again when the chat or the AI settings open */
let LMS_SEEN=0;
async function lmsList(){
  if(provNow()!=='lmstudio'||Date.now()-LMS_SEEN<15000)return;
  LMS_SEEN=Date.now();
  try{
    const r=await lmsModels(AbortSignal.timeout(6000)),list=r.ok?lmsIds(await r.json()):[];
    if(!list.length||list.join()===PROVS.lmstudio.models.join())return;
    PROVS.lmstudio.models=list;updAIsel();
    const pick=document.getElementById('lms-model');if(pick)pick.innerHTML=lmsPicks(list);
  }catch{LMS_SEEN=0}
}
const lmsPicks=models=>{const saved=ls.get(PROVS.lmstudio.mkey,'');return [...new Set([...models,...(saved?[saved]:[])])].map(m=>`<option value="${esc(m)}"${saved===m?' selected':''}>${esc(mName(m))}</option>`).join('')};
async function findLMStudioModels(){
  if(!LMS_OK||LMS_BUSY)return;
  LMS_BUSY=true;LMS_MSG='';settings();
  try{
    /* the first try can wait on the browser's Allow question */
    const response=await lmsModels(AbortSignal.timeout(30000));
    if(response.status===401)throw {detail:'LM Studio is asking for a key. Turn off Require Authentication in its Server Settings.'};
    if(!response.ok)throw 0;
    const list=PROVS.lmstudio.models=lmsIds(await response.json());window.aiServer?.connected();
    LMS_MSG=list.length?provNow()==='lmstudio'?'':'Choose a model, then press Use LM Studio.':'No models found. Download one in LM Studio first.';
  }catch(e){LMS_MSG=e?.detail||await lmsWhy()}
  finally{LMS_BUSY=false;if(VIEW==='settings')settings()}
}
async function testLMStudio(){
  LMS_MSG='Testing… the first reply is slow while the model loads.';settings();
  try{
    const response=await lmsModels(AbortSignal.timeout(5000)).catch(()=>null);
    if(!response)throw {detail:await lmsWhy()};
    if(!response.ok)throw {detail:'LM Studio returned HTTP '+response.status+'. Check the server settings.'};
    window.aiServer?.connected();
    const r=await makeLMStudio()('Reply with just the word OK.');LMS_MSG='Working. It replied “'+r.text.slice(0,40)+'”.'}catch(e){LMS_MSG=errMsg(e)}
  if(VIEW==='settings')settings();
}
async function findOllamaModels(){
  if(!OLLAMA_LOCAL||OLLAMA_BUSY)return;
  OLLAMA_BUSY=true;OLLAMA_MSG='';settings();
  try{
    const response=await fetch(OLLAMA_URL+'/api/tags',{signal:AbortSignal.timeout(5000)});
    if(!response.ok)throw new Error('Could not reach Ollama');
    const {models}=await response.json();
    PROVS.ollama.models=[...new Set((models||[]).map(model=>model.name).filter(name=>typeof name==='string'&&name))];
    OLLAMA_MSG=PROVS.ollama.models.length?'Choose a model, then select Use Ollama.':'No models found. Download one in Ollama first.';
  }catch{OLLAMA_MSG='Could not connect. Make sure Ollama is running on this device, then try again.'}
  finally{OLLAMA_BUSY=false;if(VIEW==='settings')settings()}
}
/* ask in your own Claude / ChatGPT app (uses your subscription, no key) */
function subPrompt(){if(!ASKQ)return '';const {q,reveal}=ASKQ,t=(document.getElementById('askin')?.value||'').trim();
  const intro='I am a polytechnic student revising '+(PROJ?'"'+PROJ.name+'"':'Applied Machine Learning (Python, pandas, scikit-learn)')+'.\n'+ansFmt(reveal);
  const context=q?'\n\n'+askQuestionContext(ASKQ):'';
  const question='\n\nMy question: '+(t||(q?'Explain this question to me.':'Help me with revision.')).slice(0,2000);
  return intro+context.slice(0,Math.max(0,6000-intro.length-question.length))+question}
function openSub(w){const u=(w==='claude'?'https://claude.ai/new?q=':'https://chatgpt.com/?q=')+encodeURIComponent(subPrompt());window.open(u,'_blank','noopener')}
/* visual wait timer with a learned time estimate */
let WAIT=null;
