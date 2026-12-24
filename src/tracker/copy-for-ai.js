/* ---------- copy a question for any AI; if the clipboard is blocked, show the text in a box to copy by hand ---------- */
function tkCopy(text,wrap,message='Copied ✓ Paste it into Claude, ChatGPT or Gemini.'){
  const st=wrap?.querySelector('.tk-copied'),fb=wrap?.querySelector('.tk-fb');
  const show=()=>{if(!fb)return;fb.hidden=false;const ta=fb.querySelector('textarea');ta.value=text;ta.focus();ta.select();if(st)st.textContent='Copy was blocked. Select the text in the box and copy it (Ctrl+C).'};
  const ok=()=>{if(fb)fb.hidden=true;if(st)st.textContent=message};
  try{if(!navigator.clipboard?.writeText)return show();navigator.clipboard.writeText(text).then(ok,show)}catch(e){show()}
}
const tkFbBox='<p class="mut tk-copied" role="status" style="margin:6px 0 0"></p><div class="tk-fb" hidden><textarea readonly aria-label="Text to copy"></textarea></div>';
function tkAskText(p,q){
  const steps=tkWeeks(p.steps).flatMap(g=>g.items).slice(-10),open=p.todo.filter(t=>!t.done).slice(0,15);
  return `I'm keeping a tracker for "${p.name}"${p.role?' ('+p.role+')':''}.\n\nDone so far:\n${steps.map(s=>`- ${s.date?s.date+': ':''}${s.title}${s.result?' → '+s.result:''}`).join('\n')||'- (nothing yet)'}\n\nStill to do:\n${open.map(t=>'- '+t.text).join('\n')||'- (nothing open)'}\n\nMy question: ${q||'What should I do next?'}`;
}
/* what the chat AI sees about a tracker: its steps and to-dos, and on a main tracker each person's latest work */
function tkChatCtx(pid){
  const d=tkLoad(),p=d.people.find(x=>x.id===pid);if(!p)return '(tracker not found)';
  let t=tkAskText(p,'').replace(/\n\nMy question:[\s\S]*$/,'');
  const kids=tkTopOf(d,p)===p?tkKids(d,p):[];
  if(kids.length)t+='\n\nPeople under this tracker:\n'+kids.map(k=>{const last=tkWeeks(k.steps).flatMap(g=>g.items).slice(-3),open=k.todo.filter(x=>!x.done);
    return `- ${tkShort(k.name)}${k.role?' ('+k.role+')':''}: ${tkPlural(k.steps.length,'step')}, ${open.length} to-do left${last.length?'. Latest: '+last.map(s=>(s.date?s.date+' ':'')+s.title).join('; '):''}${open.length?'. Next: '+open.slice(0,3).map(x=>x.text).join('; '):''}`}).join('\n');
  return t.slice(0,8000);
}
/* send a tracker question to the chat bubble (extra = the step or file it is about) */
function tkToChat(q,extra){
  const d=tkLoad(),p=tkCur(d);if(!p||!tkAI()||ASKING)return;
  if(PHONE()){closeCalculator();document.getElementById('chatpanel')?.classList.remove('big')}
  if(!CHATOPEN){CHATOPEN=true;try{history.pushState({rqchat:1},'')}catch(e){}}
  CHAT_VIEW=tkThread(p.id);chatOffset=null;fillAsk();
  const t=document.getElementById('askin');if(!t)return;
  if(!q){if(!PHONE())t.focus();return}
  t.value=q;CHAT_EXTRA=extra||'';ask();
}
const tkStepText=(p,s,q)=>{const fs=tkStepFiles(s);return `I'm working on "${p.name}". Help me understand this step from my tracker.\n\nStep: ${s.title}${s.date?' ('+tkFmt(s.date)+')':''}${s.who?'\nWho: '+s.who:''}\nWhy: ${s.why||'-'}\nWhat I did:\n${s.did.map(x=>'- '+x).join('\n')||'- -'}\nResult: ${s.result||'-'}\n${s.does?'What it does: '+s.does+'\n':''}${s.affects?'What it affects: '+s.affects+'\n':''}${s.fixes?'What it fixes: '+s.fixes+'\n':''}${fs.length?'Files: '+fs.join(', ')+'\n':''}${s.commits?.length?'Commits: '+s.commits.map(c=>c.hash.slice(0,7)+(c.msg?' '+c.msg:'')).join('; ')+'\n':''}${s.task?'Task: '+s.task+'\n':''}Status: ${TK_STL[tkSt(s.status)]}\n${s.code?.text?'Code'+(s.code.file?' ('+s.code.file+')':'')+':\n'+TK_F3+'\n'+s.code.text+'\n'+TK_F3+'\n':''}\nMy question: ${q||''}`};
/* the files on the project map: which steps named a file */
function tkFileText(p,f,ss){
  const code=ss.map(s=>s.code?.file===f?s.code.text:'').filter(Boolean)[0]||'';
  return `I'm working on "${p.name}". My tracker names the file "${f}" in these steps:\n${ss.map(s=>`- ${s.title}${s.who?' ('+s.who+')':''}: ${[s.why,...s.did,s.does].filter(Boolean).join(' ').slice(0,300)}`).join('\n')}\n${code?'\nCode from it:\n'+TK_F3+'\n'+code+'\n'+TK_F3+'\n':''}\nMy question: What does this file do in the project, in simple words? If the tracker does not make it clear, say so.`;
}

