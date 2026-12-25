/* ---------- AI question writing (shared) ---------- */
function parseQs(out){
  if(out&&!Array.isArray(out)&&Array.isArray(out.questions))out=out.questions;
  return (Array.isArray(out)?out:[]).flatMap(x=>{
    if(x&&typeof x.q!=='string'){const t=[x.question,x.text,x.prompt].find(v=>typeof v==='string'&&v.trim());if(t)x={...x,q:t}}
    if(!x||typeof x.q!=='string'||!x.q.trim())return [];
    /* code can come as c, code, snippet, codeSnippet, or a ``` block inside the question */
    let qt=x.q,code=[x.c,x.code,x.snippet,x.codeSnippet,x.code_snippet].find(v=>typeof v==='string'&&v.trim());
    if(!code){const m=qt.match(/```[\w+-]*\r?\n?([\s\S]*?)```/);if(m&&m[1].trim()){code=m[1].replace(/\s+$/,'');qt=qt.replace(m[0],' ').replace(/[ \t]{2,}/g,' ').trim()}}
    const q={q:qt,e:typeof x.e==='string'?x.e:typeof x.explanation==='string'?x.explanation:''};
    if(code)q.c=code;
    if(typeof x.l==='string')q.l=x.l;
    {const ex=[x.ex,x.example,x.simple].find(v=>typeof v==='string'&&v.trim());if(ex)q.ex=ex.trim()}
    if(!Array.isArray(x.w)){const w=[x.why_wrong,x.whyWrong,x.wrong].find(Array.isArray);if(w&&w.length===4&&w.every(v=>typeof v==='string'))x={...x,w}}
    if(x.t==='s'&&typeof x.a==='string'&&x.a.trim())return [{...q,t:'s',a:x.a,k:Array.isArray(x.k)?x.k.filter(k=>typeof k==='string'&&k.trim()).slice(0,8):[]}];
    const correctIndex=v=>Number.isInteger(v)&&v>=0&&v<4;
    const valid=correctIndex(x.a)||(Array.isArray(x.a)&&x.a.length>=2&&x.a.length<4&&x.a.every(correctIndex)&&new Set(x.a).size===x.a.length);
    if(Array.isArray(x.w)&&x.w.length===4&&x.w.some(w=>typeof w==='string'&&w.trim()))q.w=x.w.map(w=>typeof w==='string'?w.trim():'');
    return valid&&Array.isArray(x.o)&&x.o.length===4&&x.o.every(o=>typeof o==='string'&&o.trim())?[{...q,t:'m',o:x.o,a:x.a}]:[];
  });
}
const MIX_TYPES={single:'Single-answer MCQ',multi:'Multi-select',short:'Short answer'};
const mixes={labs:{single:6,multi:2,short:2},notes:{single:6,multi:2,short:2},web:{single:6,multi:2,short:0}};
const mixTotal=mix=>Object.values(mix).reduce((sum,n)=>sum+n,0);
function mixFields(group,mix=mixes[group]){
  return `<div class="count-fields">${Object.entries(MIX_TYPES).map(([type,label])=>`<label class="field">${label}<input type="number" inputmode="numeric" min="0" max="30" step="1" data-mix="${group}" data-mix-type="${type}" value="${esc(mix[type]??'')}"></label>`).join('')}</div>`;
}
function selectedMix(group){
  const values=Object.values(mixes[group]);
  return values.every(n=>Number.isInteger(n)&&n>=0&&n<=30)&&mixTotal(mixes[group])>=1&&mixTotal(mixes[group])<=30?{...mixes[group]}:null;
}
function questionMixPrompt(mix){
  return `Write exactly ${mix.single} single-answer MCQs, ${mix.multi} multi-select questions and ${mix.short} short-answer questions. Return one JSON array. For single-answer MCQs use {"t":"m","q":"question","o":["A","B","C","D"],"a":0,"e":"1-2 short plain-English sentences explaining why the right answer works","ex":"1 tiny concrete example showing it in action","w":["","1 short sentence why option 1 is wrong","1 short sentence why option 2 is wrong","1 short sentence why option 3 is wrong"]} where "w" has 4 strings aligned with "o" (empty string "" for correct options). For multi-select use the same format with 2 or 3 different correct option indexes in "a". For short answer use {"t":"s","q":"question","a":"model answer","k":["key point"],"e":"plain-English explanation","ex":"1 tiny concrete example"}. For every item include "c" if it needs code or data to answer. ${FAIR_OPTIONS}`;
}
/* also used in the "make a project file" prompt */
const FAIR_OPTIONS='Make all 4 options about the same length and equally detailed: the right answer must not be the longest, and must not be the only one with a reason, a number or a bracket. Wrong options must be believable mistakes a student would make, never one-word or joke answers. Put reasons in "e", not in an option. Spread the right answers evenly over positions 0, 1, 2 and 3.';
const questionType=q=>q.t==='s'?'short':MULTI(q)?'multi':'single';
const questionWords=text=>String(text||'').normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}_]+/gu)||[];
const questionKey=text=>questionWords(text).join(' ');
const questionCode=q=>String(q.c||'').normalize('NFKC').replace(/\r\n/g,'\n').trim();
const QUESTION_FILLER=new Set('a an are can could define describe do does explain following for how in is of on the to using was what when where which who will with would you'.split(' '));
const questionFocus=text=>new Set(questionWords(text).filter(word=>!QUESTION_FILLER.has(word)));
function duplicateQuestion(candidate,existing){
  const key=questionKey(candidate.q),code=questionCode(candidate),words=questionFocus(candidate.q);
  return existing.some(q=>{
    const otherKey=questionKey(q.q),otherCode=questionCode(q);
    if(key===otherKey)return code===otherCode||!code||!otherCode;
    if(code!==otherCode||!words.size)return false;
    const otherWords=questionFocus(q.q);
    const overlap=[...words].filter(word=>otherWords.has(word)).length;
    const count=Math.max(words.size,otherWords.size);
    return overlap===count||(count>=6&&overlap/count>=0.85);
  });
}
function avoidQuestions(existing){
  if(!existing.length)return '';
  return '\nWrite meaningfully different questions from these existing ones (listed as data): '+JSON.stringify(existing.slice(-200).map(q=>q.q.slice(0,240)));
}
function mixQuestions(questions,mix,existing=[]){
  const remaining={...mix},seen=existing.slice();
  return questions.filter(q=>{
    const type=questionType(q);
    if(!remaining[type]||duplicateQuestion(q,seen))return false;
    seen.push(q);remaining[type]--;return true;
  });
}

const webQuiz={topic:'',images:true,busy:false,message:'',project:null,newProj:false};
