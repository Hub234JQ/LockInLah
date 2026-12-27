/* Google Gemini (your own free API key, saved only in this browser) */
const GKEY='amlq-gemini-key',GMODELS=['gemini-3.5-flash','gemini-3.5-flash-lite','gemini-flash-lite-latest','gemini-3.1-flash-lite'];
let GMODEL=null,GTRY='',AINAME='Claude';const GPKEY='amlq-gemini-model';
/* usage counter: Google's free limits reset at midnight Pacific time */
const UKEY='amlq-usage';
const ptDay=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles'}).format(new Date());
function usage(){const u=ls.get(UKEY,null);return u&&u.day===ptDay()?u:{day:ptDay(),m:{}}}
function useCount(m,limited){const u=usage();const e=u.m[m]||(u.m[m]={n:0});if(limited)e.lim=Date.now();else e.n++;ls.set(UKEY,u);if(!limited&&provOf(m)!=='openrouter')pBump(provOf(m))}
/* per-AI counts for "AI today". OpenRouter's free daily limit resets at midnight UTC, Google's at midnight Pacific time */
const PUKEY='amlq-usage-p',OR_FREE_DAY=50;
const utcDay=()=>new Date().toISOString().slice(0,10);
const provOf=m=>GMODELS.includes(m)?'gemini':/^claude-/.test(m)?'claude':String(m).includes('/')?'openrouter':'openai';
const pDay=p=>p==='openrouter'?utcDay():ptDay();
function pUse(p){const a=ls.get(PUKEY,{})[p];return a&&a.day===pDay(p)?a:{day:pDay(p),n:0}}
function pBump(p,lim,rem){const all=ls.get(PUKEY,{}),a=pUse(p);if(lim)a.lim=Date.now();else a.n++;if(rem!=null&&rem>=0){a.n=Math.max(a.n,OR_FREE_DAY-rem);if(rem===0)a.lim=Date.now()}all[p]=a;ls.set(PUKEY,all);setTimeout(aiRingsRefresh,0)}
function aiRingsRefresh(){try{const t=document.createElement('div');t.innerHTML=aiTodayHTML(true);const ring=t.querySelector('.ai-today-ring'),st=t.querySelector('#ai-today-title + p');document.querySelectorAll('.ai-today-ring').forEach(r=>r.style.setProperty('--ai-fill',ring?.style.getPropertyValue('--ai-fill')||'0%'));document.querySelectorAll('#ai-today-title + p').forEach(p=>{if(st)p.innerHTML=st.innerHTML})}catch{}}
function resetIn(){const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'America/Los_Angeles',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).formatToParts(new Date()).map(x=>[x.type,x.value]));
  const left=(86400-((+p.hour%24)*3600+(+p.minute)*60+(+p.second)))*1000,at=new Date(Date.now()+left);
  return {at:at.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}),h:Math.floor(left/3600000),m:Math.floor(left%3600000/60000)}}
function usageHTML(){const u=usage(),r=resetIn(),rows=GMODELS.map(m=>{const e=u.m[m]||{n:0};return `<tr><td style="padding:2px 12px 2px 0">${esc(MNAME[m]||m)}</td><td style="padding:2px 12px 2px 0"><b>${e.n}</b></td><td class="mut">${e.lim?'<span style="color:var(--no)">limit reached</span>':''}</td></tr>`}).join('');
  return `<div class="gap"></div><b>Used today</b><table style="font-size:14px;margin:6px 0">${rows}</table><p class="mut" style="margin:0;font-size:13px">Counts this device only. Google resets the free daily limit at ${r.at} your time (in ${r.h}h ${r.m}m). Your exact limits per model are on <a href="https://aistudio.google.com/rate-limit" target="_blank" rel="noopener">AI Studio → Rate limit</a>. If one model says "limit reached", pick another model: each has its own limit.</p>`}
function aiHeaderBtnHTML(){
  if(!FEAT.ai)return '';
  const provider=provNow();
  if(!provider)return '';
  let fill=0,status;
  if(provider==='openrouter'){
    const used=pUse(provider);
    const left=used.lim?0:Math.max(0,OR_FREE_DAY-used.n);
    fill=left/OR_FREE_DAY*100;
    status=left?`About ${left} free ${left===1?'request':'requests'} left`:'Daily limit reached';
  }else if(provider==='gemini'){
    const {m}=usage();
    const left=GMODELS.filter(model=>!m[model]?.lim).length;
    fill=left/GMODELS.length*100;
    status=left?`${left} of ${GMODELS.length} free models available`:'Daily limit reached';
  }else{
    const used=pUse(provider).n;
    fill=PROVS[provider]?.local?100:0;
    status=PROVS[provider]?.local?lapPal()?'Runs on '+esc(lapWho()):LMS_OK?'Runs on this device':'Runs on your laptop':`${used} ${used===1?'request':'requests'} used today`;
  }
  const tip=`AI settings · ${PROVS[provider]?.name||provider}: ${status}`;
  return `<button class="btn alt ov-hico" data-a="ai-settings" title="${esc(tip)}" aria-label="${esc(tip)}"><span class="ai-today-ring ai-hdr-ring" style="--ai-fill:${fill}%" aria-hidden="true">${ic('sparkle')}</span></button>`;
}
function aiTodayHTML(inSettings=false){
  if(!FEAT.ai)return '';
  const provider=provNow();
  if(!provider)return '';
  let fill=0,status;
  if(provider==='openrouter'){
    const used=pUse(provider);
    const left=used.lim?0:Math.max(0,OR_FREE_DAY-used.n);
    fill=left/OR_FREE_DAY*100;
    status=left?`About ${left} free ${left===1?'request':'requests'} left`:'Daily limit reached';
  }else if(provider==='gemini'){
    const {m}=usage();
    const left=GMODELS.filter(model=>!m[model]?.lim).length;
    fill=left/GMODELS.length*100;
    status=left?`${left} of ${GMODELS.length} free models available`:'Daily limit reached';
  }else{
    const used=pUse(provider).n;
    status=PROVS[provider]?.local?lapPal()?'Runs on '+esc(lapWho()):LMS_OK?'Runs on this device':'Runs on your laptop':`${used} ${used===1?'request':'requests'} used today`;
  }
  return `<section class="zone ai-today ${inSettings?'in-set':'ov-card ai-today-home'}" aria-labelledby="ai-today-title">
    <div class="ai-today-summary">
      <span class="ai-today-ring" style="--ai-fill:${fill}%" aria-hidden="true">${ic('sparkle')}</span>
      <div><h3 id="ai-today-title">AI today</h3><p><b>${esc(PROVS[provider].name)}</b> <span class="mut">· ${esc(status)}</span></p></div>
    </div>
    ${inSettings?'':'<button class="chip" type="button" data-a="ai-settings">AI settings</button>'}
  </section>`;
}
const aiTodayLine=()=>{const t=document.createElement('div');t.innerHTML=aiTodayHTML(true);return t.querySelector('#ai-today-title + p')?.innerHTML||'Off. Pick one below.'};
const requestSignal=(timeout,signal)=>signal?(AbortSignal.any?.([timeout,signal])||signal):timeout;
/* answer without long thinking. Gemini 3 takes a level (3.5 Flash-Lite refuses a budget of 0 with error 400); 2.5 takes a budget */
const gemQuick=m=>/2\.5/.test(m)?{thinkingBudget:0}:/3\.|latest/.test(m)?{thinkingLevel:'minimal'}:null;
function makeGemini(key){
  async function call(contents,json,first,signal){
    /* first: a model to try before the saved pick (making projects uses the smartest one); routine chat prefers high-quota lite models when unpinned */
    const savedPick=ls.get(GPKEY,'');
    const liteFirst=!json&&!first&&!savedPick?GMODELS.find(x=>/lite/i.test(x)):null;
    const pick=first||savedPick||liteFirst||GMODEL;const list=pick?[pick,...GMODELS.filter(x=>x!==pick)]:GMODELS;let last=null,busy=false;
    for(const m of list){
      let r;GTRY=m;
      /* chat: if a model is slow or the connection drops, move on to the next (faster) model instead of failing */
      const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),json?180000:(m===list[0]?30000:25000));
      const gCfg=json?{responseMimeType:'application/json'}:{maxOutputTokens:900,temperature:0.4};
      if(gemQuick(m)&&(!json||!first))gCfg.thinkingConfig=gemQuick(m);
      try{r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+m+':generateContent',{method:'POST',signal:requestSignal(ac.signal,signal),headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents,generationConfig:gCfg,...(aiUnfiltered()?{safetySettings:GEM_SAFETY_OFF}:{})})})}
      catch(e){clearTimeout(tm);signal?.throwIfAborted();const code=e&&e.name==='AbortError'?'timeout':'network';
        if(!json&&m!==list[list.length-1]){last={status:code};if(code==='timeout')busy=true;continue}
        const er=new Error('network');er.code=code;throw er}
      clearTimeout(tm);
      if(r.status===404){last=r;continue}
      if(r.status===400&&gCfg.thinkingConfig&&m!==list[list.length-1]&&!/api key/i.test(await r.clone().text())){last=r;continue} // this model refused a setting: the next one may not
      if(r.status===429)useCount(m,true);
      if(r.status===503||r.status===500||r.status===429&&(!json||first)){last=r;busy=true;continue}
      if(!r.ok){let msg='';try{msg=(await r.json()).error.message||''}catch(e){}const er=new Error('gemini '+r.status);er.code=r.status===429?'rate_limited':(/api key/i.test(msg)||r.status===401||r.status===403?'bad_key':'error');er.detail='Gemini error '+r.status+(msg?': '+msg.slice(0,160):'');throw er}
      GMODEL=m;useCount(m);const d=await r.json();
      const t=((d.candidates||[])[0]?.content?.parts||[]).map(p=>p.text||'').join('');
      if(!t){const er=new Error('empty');er.code='error';const why=d.promptFeedback?.blockReason||d.candidates?.[0]?.finishReason;if(/SAFETY|BLOCK|PROHIBITED/.test(why||''))er.detail='Google blocked this answer ('+why+'). Some limits cannot be turned off.';throw er}
      return t;
    }
    const er=new Error('no model '+(last&&last.status));er.code=busy?(last&&last.status===429?'rate_limited':'busy'):'error';throw er;
  }
  /* a media item is a file sent with the question, or {uri} for a public YouTube video that Gemini watches itself */
  const gemPart=m=>m.uri?{file_data:{file_uri:m.uri}}:{inline_data:{mime_type:m.mime,data:m.data}};
  const toContents=x=>typeof x==='string'?[{role:'user',parts:[{text:x}]}]:x.map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:String(m.content)}]}));
  const s=async(x,o={})=>{const c=toContents(x);if(o.media?.length)c[c.length-1].parts.unshift(...o.media.map(gemPart));const text=await call(c,false);if(o.onText)o.onText({text});return{text}};
  /* o.media: [{mime,data(base64)}] PDFs or pictures, so Gemini reads the pages themselves (diagrams, tables, scans, photos), not just the text */
  s.json=async(x,o={})=>{const c=toContents(x);if(o.media&&o.media.length&&typeof x==='string')c[0].parts.unshift(...o.media.map(gemPart));
    const t=await call(c,true,o.best?GMODELS[0]:'',o.signal);try{return JSON.parse(t)}catch(e){return JSON.parse(t.slice(t.indexOf('['),t.lastIndexOf(']')+1))}};
  s.gemini=true;return s;
}
/* Google Search inside Gemini, for Revi's search page. Only this one model searches free of charge (500 a day), and Google gives it only to keys that used Gemini 2.5 before.
   Any refusal: not asked again today, and Revi uses the free web sources instead. Gives { text with [1] numbers, src, queries, chips } or null */
const GSEARCH='gemini-2.5-flash-lite',GNO='rq-gemini-search-off';
async function geminiSearch(prompt,signal){
  const key=ls.get(GKEY,'');if(!key||ls.get(GNO,'')===ptDay())return null;
  let r;try{r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+GSEARCH+':generateContent',{method:'POST',signal:requestSignal(AbortSignal.timeout(25000),signal),headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt}]}],tools:[{google_search:{}}],generationConfig:{maxOutputTokens:1600,temperature:.3}})})}catch(e){signal?.throwIfAborted();return null}
  if(!r.ok){if(r.status<500)ls.set(GNO,ptDay());return null}
  useCount(GSEARCH);const c=(await r.json()).candidates?.[0],g=c?.groundingMetadata||{},text=(c?.content?.parts||[]).map(p=>p.text||'').join('');if(!text)return null;
  /* Google says which piece of the answer (counted in bytes) came from which page */
  const src=[],num=(g.groundingChunks||[]).map(k=>{const u=/^https:\/\//.test(k.web?.uri||'')?k.web.uri:'',t=k.web?.title||'';if(!u)return 0;let i=src.findIndex(s=>s.t===t);if(i<0)i=src.push({t,u,s:t,k:'web',x:'',at:0})-1;return i+1});
  let bytes=new TextEncoder().encode(text);const cuts=(g.groundingSupports||[]).map(s=>({at:s.segment?.endIndex||0,say:s.segment?.text||'',n:[...new Set((s.groundingChunkIndices||[]).map(i=>num[i]).filter(Boolean))].slice(0,3)})).filter(s=>s.at&&s.n.length).sort((a,b)=>b.at-a.at),out=[];let end=bytes.length;const dec=new TextDecoder();
  for(const s of cuts){for(const n of s.n)src[n-1].x=src[n-1].x||s.say.replace(/[*_#]/g,'').slice(0,220);if(s.at>end)continue;out.unshift(s.n.map(n=>'['+n+']').join(''),dec.decode(bytes.slice(s.at,end)));end=s.at}
  out.unshift(dec.decode(bytes.slice(0,end)));return{text:out.join(''),src,queries:(g.webSearchQueries||[]).slice(0,4),chips:String(g.searchEntryPoint?.renderedContent||'')};
}
/* Claude (Anthropic API, the student's own key, called straight from the browser) */
function makeClaude(key){
  async function call(messages,json,signal){
    const pick=ls.get(PROVS.claude.mkey,'');const L=PROVS.claude.models,list=pick?[pick,...L.filter(x=>x!==pick)]:L;let last=null,busy=false;
    for(const m of list){
      GTRY=m;let fb=m!=='claude-haiku-5-5';
      for(let tries=0;tries<2;tries++){
        const body={model:m,max_tokens:json?16000:4000,messages,output_config:{effort:json?'medium':'low'}};
        const hd={'content-type':'application/json','x-api-key':key,'anthropic-version':'2026-10-21','anthropic-dangerous-direct-browser-access':'true'};
        if(fb){hd['anthropic-beta']='server-side-fallback-2026-07-01';body.fallbacks='default'}
        const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),json?240000:(m===list[0]?40000:30000));let r;
        try{r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal:requestSignal(ac.signal,signal),headers:hd,body:JSON.stringify(body)})}
        catch(e){clearTimeout(tm);signal?.throwIfAborted();const code=e&&e.name==='AbortError'?'timeout':'network';if(!json&&m!==list[list.length-1]){last={status:code};if(code==='timeout')busy=true;break}const er=new Error(code);er.code=code;throw er}
        clearTimeout(tm);
        if(r.status===404||r.status===529||r.status===500||r.status===503){last=r;busy=r.status!==404;break}
        if(!r.ok){let msg='';try{msg=(await r.json()).error.message||''}catch(e){}
          if(r.status===400&&fb&&/fallback|beta/i.test(msg)){fb=false;continue}
          const er=new Error('claude '+r.status);er.code=r.status===429?'rate_limited':(r.status===401||r.status===403?'bad_key':'error');er.detail='Claude error '+r.status+(msg?': '+msg.slice(0,160):'');throw er}
        const d=await r.json();useCount(m);
        if(d.stop_reason==='refusal'){const er=new Error('refusal');er.code='error';er.detail='Claude would not answer this one. Try asking in a different way.';throw er}
        const t=(d.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('');
        if(!t){const er=new Error('empty');er.code='error';throw er}
        return t;
      }
    }
    const er=new Error('no model');er.code=busy?'busy':'error';if(!busy)er.detail='None of the Claude models answered. Check the model in Settings.';throw er;
  }
  const toM=x=>typeof x==='string'?[{role:'user',content:x}]:x.map(m=>({role:m.role==='assistant'?'assistant':'user',content:String(m.content)}));
  const s=async(x,o={})=>{const ms=toM(x);if(o.media?.length){const u=ms[ms.length-1];u.content=[...o.media.map(m=>({type:'image',source:{type:'base64',media_type:m.mime,data:m.data}})),{type:'text',text:u.content}]}const text=await call(ms,false);if(o.onText)o.onText({text});return{text}};
  s.json=async(x,o={})=>{const t=await call(toM(x),true,o.signal);try{return JSON.parse(t)}catch(e){return JSON.parse(t.slice(t.indexOf('['),t.lastIndexOf(']')+1))}};
  return s;
}
/* ChatGPT (OpenAI API, the student's own key) */
function makeOpenAI(key,pv='openai'){
  const PV=PROVS[pv],NM=PV.name,FREE=!!PV.free;
  async function call(messages,json,signal){
    if(PV.auto)await discover(pv,key);
    const pick=ls.get(PV.mkey,'');const L=PV.models;let list=pick?[pick,...L.filter(x=>x!==pick)]:L,last=null,busy=false;
    /* pictures: only models that can see them; the student's pick first if it can */
    if(messages.some(m=>Array.isArray(m.content))&&pv!=='openai'&&!PV.local){list=list.filter(m=>VISION_RE.test(m));if(!list.length){const er=new Error('no vision');er.code='error';er.detail=NM+' has no free model here that can read pictures. Switch to Gemini in Profile → Settings → AI, or remove the picture and describe it.';throw er}}
    const headers={'Content-Type':'application/json'};
    if(key)headers.Authorization='Bearer '+key;
    for(const m of list){
      GTRY=m;const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),json?240000:PV.local?180000:(m===list[0]?40000:30000));let r;
      try{r=await fetch(PV.url+'/chat/completions',{method:'POST',signal:requestSignal(ac.signal,signal),headers,body:JSON.stringify(Object.assign({model:m,messages},!json?{max_tokens:900,temperature:0.4}:{},pv==='openai'&&/^(gpt-5|o\d)/.test(m)?{reasoning_effort:json?'medium':'low'}:{}))})}
      catch(e){clearTimeout(tm);signal?.throwIfAborted();const code=e&&e.name==='AbortError'?'timeout':'network';if(!json&&m!==list[list.length-1]){last={status:code};if(code==='timeout')busy=true;continue}const er=new Error(code);er.code=code;throw er}
      clearTimeout(tm);
      let msg='';if(!r.ok){try{msg=(await r.json()).error.message||''}catch(e){}}
      if(pv==='openrouter'&&/:free$/.test(m)){const h=r.headers.get('x-ratelimit-remaining'),lim=r.headers.get('x-ratelimit-limit');pBump('openrouter',false,h!=null&&(+lim||0)>=OR_FREE_DAY/2?+h:null)}
      if(r.status===429&&pv==='openrouter'&&/per-day|per day|daily/i.test(msg))pBump('openrouter',true);
      if(r.status===404||(r.status===400&&(/model|provider|not supported|context/i.test(msg)||(pv==='openrouter'&&m!==list[list.length-1])))||r.status>=500||(FREE&&r.status===429&&m!==list[list.length-1])){last=r;busy=r.status>=500||r.status===429;continue}
      if(!r.ok){const er=new Error('openai '+r.status);er.code=r.status===429?(/quota|billing/i.test(msg)?'error':'rate_limited'):(r.status===401||r.status===403?'bad_key':'error');er.detail=NM+' error '+r.status+(msg?': '+msg.slice(0,160):'');throw er}
      const d=await r.json();useCount(m);
      const t=((d.choices||[])[0]?.message?.content)||'';
      if(!t){const er=new Error('empty');er.code='error';throw er}
      return t;
    }
    const er=new Error('no model');er.code=busy?'busy':'error';if(!busy)er.detail='None of the '+NM+' models answered. Check the model in Settings.';throw er;
  }
  const toM=x=>typeof x==='string'?[{role:'user',content:x}]:x.map(m=>({role:m.role==='assistant'?'assistant':'user',content:String(m.content)}));
  const s=async(x,o={})=>{const ms=toM(x);if(o.media?.length){const u=ms[ms.length-1];u.content=[{type:'text',text:u.content},...o.media.map(m=>({type:'image_url',image_url:{url:'data:'+m.mime+';base64,'+m.data}}))]}const text=await call(ms,false);if(o.onText)o.onText({text});return{text}};
  s.json=async(x,o={})=>{const t=await call(toM(x),true,o.signal);try{return JSON.parse(t)}catch(e){return JSON.parse(t.slice(t.indexOf('['),t.lastIndexOf(']')+1))}};
  return s;
}
const AIKEY='amlq-ai';
/* admin only: Gemini's adjustable safety filters set to off (Google's own fixed limits still apply) */
const AI_UNF='rq-ai-unfiltered';
const aiUnfiltered=()=>typeof ISADMIN!=='undefined'&&ISADMIN&&ls.get(AI_UNF,true);
const GEM_SAFETY_OFF=['HARASSMENT','HATE_SPEECH','SEXUALLY_EXPLICIT','DANGEROUS_CONTENT'].map(c=>({category:'HARM_CATEGORY_'+c,threshold:'OFF'}));
/* Revi reads public web pages through the free Jina Reader (r.jina.ai), which returns the page as plain text */
async function readLink(u){
  try{const r=await fetch('https://r.jina.ai/'+u,{signal:AbortSignal.timeout(20000),credentials:'omit'});if(!r.ok)return null;
    const t=(await r.text()).replace(/\n{3,}/g,'\n\n').trim();return t.length>40?t.slice(0,8000)+(t.length>8000?'\n[page cut at 8,000 characters]':''):null}
  catch(e){return null}
}
const VISION_RE=/-vl\b|vl-|vision|gemma-?[34]|llama-4|pixtral|mistral-(medium|small)|gpt-4o|gpt-4\.1|gpt-5/i;
/* the site opened from this computer itself (docs/local-setup.html) */
const ON_LOCALHOST=location.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname);
/* LM Studio runs on this computer. Its server can allow websites (CORS), so it works on the live site too, on laptops only. */
const LMS_URL='http://localhost:1234/v1',LMS_USE='rq-lmstudio-selected';
const LMS_OK=ON_LOCALHOST||!matchMedia('(pointer:coarse)').matches;
