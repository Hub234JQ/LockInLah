/* ---------- Markdown chat import (local only) ---------- */
const TK_MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
const TK_MW='(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const TK_D1=new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+'+TK_MW+'\\.?,?(?:\\s+(20\\d\\d))?\\b','i'),TK_D2=new RegExp('\\b'+TK_MW+'\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b,?(?:\\s*(20\\d\\d))?','i');
/* find a date in text → 'YYYY-MM-DD' ('' if none). Day/month/year like Singapore; a missing year uses the last year seen */
function tkDate(s,yr){
  s=String(s||'');let m,y=0,mo=0,d=0;
  if((m=/\b(20\d\d)[-/.](\d{1,2})[-/.](\d{1,2})\b/.exec(s)))[y,mo,d]=[+m[1],+m[2],+m[3]];
  else if((m=TK_D1.exec(s)))[d,mo,y]=[+m[1],TK_MON[m[2].slice(0,3).toLowerCase()],+(m[3]||0)];
  else if((m=TK_D2.exec(s)))[mo,d,y]=[TK_MON[m[1].slice(0,3).toLowerCase()],+m[2],+(m[3]||0)];
  else if((m=/\b(\d{1,2})[/.](\d{1,2})[/.](20\d\d)\b/.exec(s))){[d,mo,y]=[+m[1],+m[2],+m[3]];if(mo>12&&d<=12)[d,mo]=[mo,d]}
  else return '';
  if(!y)y=yr||new Date().getFullYear();
  if(mo<1||mo>12||d<1||d>31)return '';
  return y+'-'+String(mo).padStart(2,'0')+'-'+String(d).padStart(2,'0');
}
const tkClean=s=>String(s??'').replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/\*\*|__|~~|`/g,'')
  .replace(/(^|\s)[*_](\S(?:[^*_]*\S)?)[*_](?=\s|$|[.,;:!?)])/g,'$1$2').replace(/^>\s?/,'').replace(/\s+/g,' ').trim();
/* "9 Dec 2026 — the form fails" → "the form fails" (the date is kept in the step's date) */
const tkNoLeadDate=s=>{const t=String(s);for(const re of [TK_D1,TK_D2,/\b20\d\d[-/.]\d{1,2}[-/.]\d{1,2}\b/,/\b\d{1,2}[/.]\d{1,2}[/.]20\d\d\b/]){const m=re.exec(t);if(m&&m.index<=12&&/^[\s\w,]*$/.test(t.slice(0,m.index)))return t.slice(m.index+m[0].length).replace(/^[\s,.:;–—|-]+/,'')||t}return t};
const tkSentences=s=>String(s).match(/[^.!?]+[.!?]*(?:\s|$)/g)?.map(x=>x.trim()).filter(Boolean)||[];
const TK_USER=/^(user|you|me|human|i|prompt|question|student)$/i,TK_AI=/^(assistant|claude|chatgpt|chat gpt|gpt[\w.-]*|gemini|bard|copilot|ai|model|bot|perplexity|deepseek|grok|llama|mistral|answer|response)$/i;
const TK_LOOSE=/^(i|prompt|question|student|model|answer|response)$/i; /* too common as "Word: text" to trust without heading/bold */
function tkWho(s,strict){
  /* "You said (3 Dec 2026):" → "You": drop the colon, a trailing (date), then "said" */
  s=String(s).replace(/[*_`#]/g,'').replace(/\s*:\s*$/,'').replace(/\s*[([].*?[)\]]\s*$/,'').replace(/\s+(said|says|wrote|replied)$/i,'').replace(/\s*[([].*?[)\]]\s*$/,'').trim();
  if(strict&&TK_LOOSE.test(s))return null;
  return TK_USER.test(s)?'user':TK_AI.test(s)?'ai':null;
}
/* is this line a speaker turn? "User:", "Assistant:", "**You**", "**ChatGPT said:**", "## Claude", "### Human (3 Dec 2026)" */
function tkSpeaker(line){
  const t=line.trim();let m;
  if((m=/^#{1,6}\s+(.{1,60}?)\s*$/.exec(t))){const w=tkWho(m[1]);if(w)return {who:w,rest:'',date:tkDate(m[1])}}
  if((m=/^\*\*([^*]{1,40}?)\*\*\s*:?\s*(.*)$/.exec(t))){const w=tkWho(m[1]);if(w)return {who:w,rest:m[2],date:tkDate(m[1])}}
  if((m=/^([A-Za-z][\w .-]{0,30}?)((?:\s*[([][^)\]]*[)\]])?)\s*:\s*(.*)$/.exec(t))){const w=tkWho(m[1],true);if(w)return {who:w,rest:m[3],date:tkDate(m[2])}}
  return null;
}
const TK_TODOHEAD=/^(to[- ]?do|todos?|next(\s+steps?)?|what'?s next|action items?|open items?|still to do|remaining( tasks)?|tasks left|backlog)\b/i;
const TK_TODOLABEL=/^(?:[-*+]\s+)?\**\s*(todo|to[- ]?do|next(?:\s+steps?)?|action items?|open items?|still to do|remaining)\s*\**\s*:\s*\**\s*(.*)$/i;
const TK_BULLET=/^(\s*)(?:[-*+•]|\d+[.)])\s+(.*)$/,TK_CHECK=/^(\s*)(?:[-*+]|\d+[.)])\s+\[( |x|X)\]\s+(.+)$/;
const TK_FIELD=/^(?:[-*+]\s+)?\**\s*(why|reason|what i did|did|result|outcome|output|task(?:\s*no\.?)?|status|date|role|person|project|name|owner|who|team|what it does|does|what it affects|affects|what it fixes|fixes|files?|commits?|link|pr|mr)\s*\**\s*:\s*\**\s*(.*)$/i;
const tkTask=s=>{const m=/\btask\s*(?:no\.?\s*|number\s*)?#?\s*(\d+[a-z]?)\b/i.exec(s||'');return m?'Task '+m[1]:''};
const tkStatus=s=>/\b(in review|awaiting review|waiting for (a )?review|under review|in mrs?|(mr|pr) (is )?(open|opened|raised))\b/i.test(s||'')?'review':/\b(in progress|doing|wip|not (yet )?(done|finished)|still (working|need)|half[- ]done|ongoing|blocked|pending)\b/i.test(s||'')?'doing':'done';
const tkSt=v=>v==='doing'||v==='review'?v:'done';
const TK_STL={done:'Done',doing:'Pending',review:'In review'};
const TK_F3='```';
/* richer steps (all optional, filled by the reader or the AI): what it does / affects / fixes, files, commits, one code snippet, a merge or pull request link */
const TK_XK=['does','affects','fixes','files','commits','code','link'];
const TK_LINK=/^https:\/\/[^\s"'<>`]{4,300}$/;
const TK_FRE=/(?:^|[\s`'"(\[,])((?:\.{1,2}\/)?(?:[\w@.-]+\/)*[\w@-][\w.@-]*\.(?:py|ipynb|js|mjs|cjs|ts|tsx|jsx|html?|css|scss|md|json|java|kt|cs|cpp|cc|c|h|hpp|go|rb|php|sql|ya?ml|toml|ini|cfg|sh|bat|ps1|r|swift|vue|svelte|csv|xlsx|txt|xml|gradle|dart|rs|lua))(?=$|[\s`'"),:;\]]|\.(?:\s|$))/gim;
const TK_NOTFILE=/^(node|next|vue|react|three|express|nuxt|d3|chart|p5|socket\.io|ember|backbone|angular|alpine|solid|deno|bun|ext)\.js$/i;
function tkFiles(t){const out=[];for(const m of String(t||'').matchAll(TK_FRE)){const f=m[1].replace(/^\.\//,'');if(!TK_NOTFILE.test(f)&&!out.includes(f))out.push(f);if(out.length>=20)break}return out}
function tkCommits(t){
  const out=[],seen=new Set(),add=(h,m)=>{h=h.toLowerCase();if(!/[a-f]/.test(h)||!/\d/.test(h)||seen.has(h.slice(0,7)))return;seen.add(h.slice(0,7));out.push({hash:h,msg:tkCut(tkClean(String(m||'').split(/(?<=[.!?])\s|\s+(?:PR|MR|Link)\s*:/i)[0].replace(/^[\s\-–—:("'`]+|[)"'`\s]+$/g,'')),120)})};
  for(const m of String(t||'').matchAll(/\bcommit(?:ted)?(?:\s+(?:hash|id))?\s*[:#]?\s*`?([0-9a-f]{7,40})\b`?([^\n]{0,140})/gi))add(m[1],m[2]);
  for(const m of String(t||'').matchAll(/^\s*(?:[-*+]\s+)?`?([0-9a-f]{7,40})`?\s+(?![0-9a-f]{7,40}\b)(\S.{2,140})$/gim))add(m[1],m[2]);
  return out.slice(0,10);
}
function tkCodeOf(blocks){const b=tkArr(blocks).find(c=>c.lines.some(l=>l.trim()));if(!b)return null;const info=b.info||'',file=tkFiles(' '+info.replace(/[:=,]/g,' ')+' ')[0]||'';return {file,lang:file?'':(/^[\w+#.-]{1,20}/.exec(info)?.[0]||''),text:b.lines.join('\n')}}
/* keep only well-formed, capped extras (keeps the 800 KB save limit in reach) */
function tkExtra(s){
  const o={};if(!s||typeof s!=='object')return o;
  for(const k of ['does','affects','fixes']){const v=tkCut(tkStr(s[k]),300);if(v)o[k]=v}
  const files=[...new Set(tkArr(s.files).map(x=>tkStr(x).trim().replace(/^\.\//,'')).filter(x=>x&&x.length<=160&&!/^[a-z]+:\/\//i.test(x)&&!/[<>"`]/.test(x)))].slice(0,20);if(files.length)o.files=files;
  const seen=new Set(),commits=tkArr(s.commits).map(c=>typeof c==='string'?{hash:c}:c).filter(c=>c&&/^[0-9a-f]{7,40}$/i.test(tkStr(c.hash)))
    .map(c=>({hash:tkStr(c.hash).toLowerCase(),msg:tkCut(tkStr(c.msg),120)})).filter(c=>!seen.has(c.hash.slice(0,7))&&seen.add(c.hash.slice(0,7))).slice(0,10);if(commits.length)o.commits=commits;
  const c=typeof s.code==='string'?{text:s.code}:s.code;
  if(c&&typeof c==='object'&&tkStr(c.text).trim())o.code={file:tkCut(tkStr(c.file),120),lang:tkCut(tkStr(c.lang),20),text:tkStr(c.text).replace(/\r\n?/g,'\n').split('\n').slice(0,40).join('\n').slice(0,1500)};
  const l=tkStr(s.link).trim();if(TK_LINK.test(l))o.link=l;
  return o;
}
function tkClip(s){const x=tkExtra(s);for(const k of TK_XK)delete s[k];return Object.assign(s,x)}
/* add files, commits, the first code block and a merge/pull request link found in the step's own text */
function tkEnrich(s,raw,blocks){
  const code=s.code||tkCodeOf(blocks);
  s.files=[...tkArr(s.files),...tkFiles(raw),...(code?.file?[code.file]:[])];s.commits=[...tkArr(s.commits),...tkCommits(raw)];if(code)s.code=code;
  if(!s.link){const u=/https:\/\/[^\s)<>"'`\]]*\/(?:-\/)?(?:merge_requests|pull)\/\d+/.exec(raw||'');if(u)s.link=u[0]}
  return tkClip(s);
}
const tkStepFiles=s=>[...new Set([...tkArr(s.files),...(s.code?.file?[s.code.file]:[])])].filter(f=>f&&!/\/$/.test(f));
/* the project's code repository (GitLab or GitHub), so commit hashes open the full change there */
const TK_REPO=/^https:\/\/(?:[\w-]+\.)*(?:gitlab|github)\.[a-z.]+\/[^\s"'<>`]{3,200}$/i;
const tkRepo=(d,p)=>{const t=tkTopOf(d,p);const r=(p?.repo||t?.repo||'').replace(/\/+$/,'').replace(/\.git$/,'');return TK_REPO.test(r)?r:''};
const tkCommitUrl=h=>TK.repo?TK.repo+(/github\./i.test(TK.repo)?'/commit/':'/-/commit/')+encodeURIComponent(h):'';
const tkCommitLi=c=>{const u=tkCommitUrl(c.hash),code=`<code title="${esc(c.hash)}">${esc(c.hash.slice(0,7))}</code>`;return `<li>${u?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" title="Open the full change">${code}</a>`:code}${c.msg?' '+esc(c.msg):''}</li>`};
/* team: "Alex – Frontend; Sam (Backend)" → [{name,role}] */
function tkTeam(v){return String(v||'').split(/[;\n]+/).map(x=>x.trim()).filter(Boolean).slice(0,20).map(x=>{const m=/^(.+?)\s*\(([^)]+)\)$/.exec(x)||/^(.+?)(?:\s[-–—]\s|\s*:\s*)(.+)$/.exec(x);return m?{name:tkCut(m[1],40),role:tkCut(m[2],60)}:{name:tkCut(x,40),role:''}})}
const tkTeamClean=a=>tkArr(a).filter(x=>x&&typeof x==='object'&&tkStr(x.name).trim()).map(x=>({name:tkCut(tkStr(x.name),40),role:tkCut(tkStr(x.role),60)})).slice(0,20);
function tkTeamOf(p){
  const m=new Map();for(const x of tkArr(p.team))if(x?.name)m.set(x.name,{name:x.name,role:x.role||'',steps:0,commits:0});
  for(const s of p.steps)if(s.who){const o=m.get(s.who)||{name:s.who,role:'',steps:0,commits:0};o.steps++;o.commits+=tkArr(s.commits).length;m.set(s.who,o)}
  return [...m.values()];
}

function tkParse(text,fname,qualifyHeadings=false){
  text=String(text||'').replace(/^﻿/,'').replace(/\r\n?/g,'\n');
  let lines=text.split('\n'),title='';
  if(lines[0]?.trim()==='---'){const end=lines.findIndex((l,i)=>i>0&&l.trim()==='---');
    if(end>0){for(const l of lines.slice(1,end)){const m=/^title\s*:\s*(.+)$/i.exec(l);if(m)title=tkClean(m[1].replace(/^["']|["']$/g,''))}lines=lines.slice(end+1)}}
  /* drop code blocks: they are code, not steps */
  /* code blocks are kept apart (not read as steps) and given to the step they sit in as its snippet */
  const L=[],CODE=[];let fence=false,buf=null;for(const l of lines){if(/^\s*(```|~~~)/.test(l)){if(!fence)buf={pos:L.length,info:l.trim().replace(/^(```|~~~)/,'').trim(),lines:[]};else{CODE.push(buf);buf=null}fence=!fence;continue}if(fence)buf.lines.push(l);else L.push(l)}
  const codeAt=i=>CODE.filter(c=>c.pos===i);
  /* pass 1: to-do items (checkboxes, "TODO:"/"Next:" lines, bullets under a "Next steps" heading or label) */
  const used=new Set(),todos=[],seen=new Set();let sec='',block='',last=null,lastIndent=0,yr=0;
  const addTodo=(txt,done,section,i)=>{txt=tkCut(tkClean(txt),300);used.add(i);if(!txt)return;const k=txt.toLowerCase();if(seen.has(k)){last=null;return}seen.add(k);
    last={section:tkCut(section||'To do',60),text:txt,note:'',done:!!done};todos.push(last)};
  for(let i=0;i<L.length;i++){
    const line=L[i],t=line.trim();let m;
    if(!t){if(block){const nx=L.slice(i+1).find(x=>x.trim());if(!nx||!TK_BULLET.test(nx))block=''}continue}
    if(tkSpeaker(line)){block='';last=null;continue}
    if((m=/^(#{1,6})\s+(.*)$/.exec(t))){const ht=tkClean(m[2]).replace(/:$/,'');last=null;block=TK_TODOHEAD.test(ht)?(ht.replace(/^to[\s-]?do\s*[:\-–]\s*/i,'')||ht):'';if(m[1].length>=2&&!block)sec=ht;continue}
    if((m=TK_CHECK.exec(line))){addTodo(m[3],m[2]!==' ',block||sec,i);lastIndent=m[1].length;continue}
    if((m=TK_TODOLABEL.exec(t))){
      if(m[2].trim()){addTodo(m[2],false,block||sec||'To do',i);lastIndent=(/^\s*/.exec(line)[0]).length}else{block=tkClean(m[1]).replace(/^./,c=>c.toUpperCase());used.add(i);last=null}
      continue}
    const bl=TK_BULLET.exec(line);
    if(bl&&last&&bl[1].length>lastIndent){last.note=tkCut((last.note?last.note+' · ':'')+tkClean(bl[2]),300);used.add(i);continue}
    if(bl&&block){addTodo(bl[2],false,block,i);lastIndent=bl[1].length;continue}
    if(!bl){block='';last=null}else last=null;
  }
  /* pass 2: steps */
  const turns=L.filter(l=>tkSpeaker(l)).length;
  const people=[];let person=null;const newPerson=name=>{person={name:tkCut(name,80),role:'',team:[],steps:[],todo:[]};people.push(person);return person};
  const fileName=String(fname||'').replace(/\.(md|markdown|txt)$/i,'').replace(/[_-]+/g,' ').trim();
  let lastDate='';
  const dateOnly=t=>{const d=tkDate(t,yr);if(!d)return '';const rest=tkClean(t).replace(TK_D1,'').replace(TK_D2,'').replace(/\b(20\d\d)[-/.]\d{1,2}[-/.]\d{1,2}\b|\b\d{1,2}[/.]\d{1,2}[/.]20\d\d\b/,'').replace(/\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b|\bweek\s*\d+\b|\bdate\b|\d{1,2}:\d{2}\s*(am|pm)?/gi,'').replace(/[\s,.:;–—|()-]+/g,'');return rest?'':d};
  const setYear=d=>{if(d)yr=+d.slice(0,4)};
  if(turns>=2){
    /* conversation: each message from you starts a step, the AI's reply fills in what was done */
    newPerson(title||fileName||'Imported conversation');
    const T=[];let cur=null;
    for(let i=0;i<L.length;i++){
      if(cur)(cur.code||=[]).push(...codeAt(i));
      if(used.has(i))continue;const line=L[i],t=line.trim(),sp=tkSpeaker(line);
      if(sp){cur={who:sp.who,date:sp.date||'',lines:sp.rest?[sp.rest]:[]};if(sp.date){setYear(sp.date);lastDate=sp.date}cur.at=lastDate;T.push(cur);continue}
      if(!cur){const m=/^#\s+(.*)$/.exec(t);if(m&&!title)person.name=tkCut(tkClean(m[1]),80);
        const f=TK_FIELD.exec(t);if(f&&/^(role)$/i.test(f[1]))person.role=tkCut(tkClean(f[2]),60);else if(f&&/^(person|project|name|owner)$/i.test(f[1]))person.name=tkCut(tkClean(f[2]),80);
        const d=dateOnly(t);if(d){lastDate=d;setYear(d)}continue}
      const d=dateOnly(t);if(d&&t.length<60){lastDate=d;setYear(d);continue}
      cur.lines.push(line);
    }
    if(cur)(cur.code||=[]).push(...codeAt(L.length));
    let step=null;
    const flush=()=>{if(!step)return;const u=step.u.join('\n'),a=step.a.join('\n');
      const uText=tkClean(step.u.filter(l=>l.trim()).join(' ')),first=tkSentences(uText)[0]||'';
      const aL=step.a.map(l=>l.replace(/^#{1,6}\s+/,'')),bullets=aL.filter(l=>{const b=TK_BULLET.exec(l);return b&&b[1].length<2}).map(l=>tkClean(TK_BULLET.exec(l)[2])).filter(x=>x.length>2);
      let result='';for(const l of aL){const m=/^\**\s*(result|outcome|in short|summary|tl;?dr|so)\s*\**\s*[:,]\s*(.+)$/i.exec(l.trim());if(m){result=tkClean(m[2]);break}}
      const paras=aL.filter(l=>l.trim()&&!TK_BULLET.test(l)).map(tkClean).filter(Boolean);
      if(!result&&paras.length){const s=tkSentences(paras[paras.length-1]);result=s[s.length-1]||''}
      const did=(bullets.length?bullets:tkSentences(paras.join(' ')).slice(0,2)).filter(x=>x!==result).slice(0,8).map(x=>tkCut(x,300));
      const titleSrc=first||tkSentences(paras.join(' '))[0]||'';
      person.steps.push(tkEnrich({title:tkCut(tkNoLeadDate(titleSrc).replace(/^./,c=>c.toUpperCase()).replace(/[?.!]+$/,''),90)||'Step '+(person.steps.length+1),date:tkDate(u,yr)||step.date||'',why:tkCut(uText,300),did,result:tkCut(result,300),task:tkTask(u)||tkTask(a),status:tkStatus(a.trim()?a:u)},u+'\n'+a,[...step.code,...step.uc])); /* status from the AI's reply: "I'm doing X" in the question is not "in progress" */
      step=null};
    for(const turn of T){
      if(turn.who==='user'){flush();step={u:turn.lines,a:[],date:turn.date||turn.at||'',code:[],uc:[...(turn.code||[])]}}
      else{if(!step)step={u:[],a:[],date:turn.date||turn.at||'',code:[],uc:[]};step.a.push(...turn.lines);step.code.push(...(turn.code||[]))}
    }
    flush();
  }else{
    /* notes / report: "# Name" is a person or project, "##"/"###" headings are steps with Why:/Result:/Task: lines and bullets */
    let st=null,skip=false;
    const hierarchy=[];
    const headingGroups=new Map();
    for(let i=0;i<L.length;i++){
      if(st)(st._blocks||=[]).push(...codeAt(i));
      if(used.has(i))continue;const t=L[i].trim();if(!t)continue;let m;
      if((m=/^(#{1,6})\s+(.*)$/.exec(t))){
        const ht=tkClean(m[2]).replace(/:$/,'');st=null;skip=false;
        const level=m[1].length-1;
        hierarchy.length=level;
        hierarchy[level]=ht;
        if(level===0){if(!person||person.steps.length||person.todo.length)newPerson(ht);else person.name=tkCut(ht,80);continue}
        if(TK_TODOHEAD.test(ht)){skip=true;continue}
        const d=tkDate(ht,yr);if(d)setYear(d);
        if(dateOnly(ht)){lastDate=dateOnly(ht);continue}
        if(!person)newPerson(title||fileName||'Imported notes');
        const name=d?ht.replace(TK_D1,'').replace(TK_D2,'').replace(/\b20\d\d[-/.]\d{1,2}[-/.]\d{1,2}\b/,'').replace(/\(\s*\)/g,'').replace(/^[\s,.:;–—|()-]+|[\s,.:;–—|(-]+$/g,'').trim():ht;
        st={title:tkCut(name||ht,90),date:d||lastDate,why:'',did:[],result:'',task:tkTask(ht),status:''};person.steps.push(st);
        if(qualifyHeadings){
          const key=st.title.toLowerCase();
          if(!headingGroups.has(key))headingGroups.set(key,[]);
          headingGroups.get(key).push({step:st,parent:hierarchy.slice(1,level).filter(Boolean).at(-1)});
        }
        continue}
      if(skip)continue;
      const f=TK_FIELD.exec(t);
      if(f){const k=f[1].toLowerCase(),v=tkClean(f[2]);
        if(!st){if(!person)newPerson(title||fileName||'Imported notes');if(k==='role')person.role=tkCut(v,60);else if(k==='team')person.team=tkTeam(v);else if(/^(person|project|name|owner)$/.test(k))person.name=tkCut(v,80);else if(k==='date'){lastDate=tkDate(v,yr)||lastDate;setYear(lastDate)}continue}
        if(k==='why'||k==='reason')st.why=tkCut(v,300);else if(/^(result|outcome|output)$/.test(k))st.result=tkCut(v,300);else if(k.startsWith('task'))st.task=v?tkCut(/^\d/.test(v)?'Task '+v:v,40):'';
        else if(k==='status')st.status=/review|\b[mp]r\b|merge request|pull request/i.test(v)?'review':/done|complete|finish|✅/i.test(v)?'done':'doing';else if(k==='date'){st.date=tkDate(v,yr)||st.date;setYear(st.date)}
        else if(k==='who')st.who=tkCut(v,40);else if(/does$/.test(k))st.does=tkCut(v,300);else if(/affects$/.test(k))st.affects=tkCut(v,300);else if(/fixes$/.test(k))st.fixes=tkCut(v,300);
        else if(/^files?$/.test(k))st.files=[...tkArr(st.files),...f[2].replace(/`/g,'').split(/[,;]\s*|\s+/).map(x=>x.trim().replace(/^\.\//,'')).filter(x=>/^[\w@.\/-]{1,160}$/.test(x)&&/[.\/]/.test(x))];
        else if(/^commits?$/.test(k)){const c=/^([0-9a-f]{7,40})\b\s*[-–—:]?\s*(.*)$/i.exec(v);if(c)(st.commits||=[]).push({hash:c[1].toLowerCase(),msg:tkCut(c[2],120)})}
        else if(/^(link|pr|mr)$/.test(k)){const u=/https:\/\/[^\s)<>"'`\]]+/.exec(f[2]);if(u)st.link=u[0]}
        else if(k==='team'){}else if(v)st.did.push(tkCut(v,300));
        continue}
      const b=TK_BULLET.exec(L[i]);
      if(st){const v=tkClean(b?b[2]:t);if(!v)continue;if(!b&&!st.why)st.why=tkCut(v,300);else if(st.did.length<12)st.did.push(tkCut(v,300));continue}
      const d=dateOnly(t);if(d){lastDate=d;setYear(d);continue}
      if(!person)newPerson(title||fileName||'Imported notes');
    }
    if(st)(st._blocks||=[]).push(...codeAt(L.length));
    for(const group of headingGroups.values()){
      if(group.length<2)continue;
      for(const {step,parent} of group)if(parent)step.title=tkCut(parent+' · '+step.title,90);
    }
    for(const p of people)for(const s of p.steps){if(!s.task)s.task=tkTask(s.title+' '+s.why+' '+s.did.join(' '));if(!s.status)s.status=tkStatus(s.title+' '+s.why+' '+s.did.join(' ')+' '+s.result);
      tkEnrich(s,[s.title,s.why,...s.did,s.result].join('\n'),s._blocks);delete s._blocks}
  }
  if(!people.length)newPerson(title||fileName||'Imported conversation');
  /* to-dos go to the first tracker (or to the person whose section they were in, when names match) */
  for(const t of todos){const owner=people.find(p=>p.name.toLowerCase()===t.section.toLowerCase())||people[0];owner.todo.push(t)}
  const steps=people.reduce((n,p)=>n+p.steps.length,0);let fallback=false;
  if(!steps){
    fallback=true;
    const notes=L.filter((l,i)=>!used.has(i)&&l.trim()&&!tkSpeaker(l)).map(l=>tkCut(tkClean(l.replace(/^\s*(#{1,6}|[-*+•]|\d+[.)])\s+/,'')),300)).filter(Boolean).slice(0,40);
    people[0].steps.push({title:'Notes from the conversation',date:lastDate||'',why:'',did:notes,result:'',task:'',status:'done'});
  }
  for(const p of people){p.steps=p.steps.slice(0,200);p.todo=p.todo.slice(0,300)}
  const keep=people.filter(p=>p.steps.length||p.todo.length);
  const out=keep.length?keep:[people[0]],nT=out.reduce((n,p)=>n+p.todo.length,0),nS=out.reduce((n,p)=>n+p.steps.length,0);
  const msg=fallback?`No clear steps found, so everything is put as notes under one step${nT?' (plus '+nT+' to-do item'+(nT===1?'':'s')+')':''}. Edit it below before saving.`
    :`Found ${out.length>1?out.length+' trackers, ':''}${nS} step${nS===1?'':'s'} and ${nT} to-do item${nT===1?'':'s'}${turns>=2?' from '+turns+' messages':''}. Check and edit below, then save.`;
  return {people:out,msg,fallback};
}

