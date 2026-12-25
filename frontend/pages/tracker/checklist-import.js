async function tkImportChecklist(file){
  const scope=lfTrackerScope(),proj=tkPid();
  if(!file||!trackerUser())return;
  let imported;
  try{
    if(file.size>1000000)throw new Error('Choose a checklist HTML file under 1 MB.');
    imported=tkReadChecklistHTML(await file.text());
  }catch(error){
    if(VIEW==='tracker'&&scope===lfTrackerScope()){
      TK.msg=error instanceof SyntaxError?'The checklist data could not be read. Choose the original HTML file.':error.message;
      trackerPage();
    }
    return;
  }
  if(VIEW!=='tracker'||scope!==lfTrackerScope()||!trackerUser())return;
  const locate=d=>d.people.find(p=>p.checklist?.source===imported.checklist.source&&(p.proj||'')===proj);
  const previous=locate(tkLoad());
  showModal(previous?'Refresh checklist?':'Import checklist?',
    `<b>${esc(imported.name)}</b> · ${imported.todo.length} tasks<br>${previous?'Refresh the imported tasks and keep any ticks you changed here.':'Create a new Tracker in the current project with the file’s default ticks.'}`,
    previous?'Refresh checklist':'Import checklist',()=>{
      if(scope!==lfTrackerScope()||!trackerUser())return;
      const d=tkLoad(),p=locate(d);
      const incoming=imported.todo;
      let tracker=p;
      if(p){
        const old=new Map(p.todo.map(t=>[t.id,t])),base=new Map(tkArr(p.todo0).map(t=>[t.id,t]));
        const ids=new Set(incoming.map(t=>t.id));
        const retained=p.todo.filter(t=>!ids.has(t.id));
        const sections=new Map(tkArr(p.checklist.sections).map(g=>[g.name,g]));
        for(const section of imported.checklist.sections)sections.set(section.name,section);
        p.checklist={...imported.checklist,sections:[...sections.values()]};
        p.todo=incoming.map(t=>{
          const before=old.get(t.id),initial=base.get(t.id);
          return before&&(!initial||before.done!==initial.done)?{...t,done:before.done}:{...t};
        }).concat(retained);
        p.todo0=incoming.map(t=>({...t})).concat(tkArr(p.todo0).filter(t=>!ids.has(t.id)));
      }else{
        tracker={id:tkId(),name:imported.name,role:'',...(proj?{proj}:{}),steps:[],checklist:imported.checklist,
          todo:incoming.map(t=>({...t})),todo0:incoming.map(t=>({...t}))};
        d.people.push(tracker);
      }
      d.cur=tracker.id;
      if(tkSave(d,tracker.id)){
        TK.tab='todo';TK.list=false;TK.form=null;TK.imp=false;
        TK.msg=previous?'Checklist refreshed.':'Checklist imported.';
      }
      trackerPage();
    });
}
function tkTodoHTML(p){
  const total=p.todo.length,doneN=p.todo.filter(t=>t.done).length,groups=tkChecklistGroups(p);
  const hideDone=!!TK.hideDone&&doneN>0;
  const opts=groups.map(g=>`<option value="${esc(g.name)}">${esc(g.name)}</option>`).join('');
  const actions=doneN?`<button type="button" class="chip${hideDone?' on':''}" data-tk="todo-hide-done">${hideDone?`Show done (${doneN})`:'Hide done'}</button>`:'';
  let h=tkChecklistProgress(p,groups,actions)+tkChecklistSettings(p,groups);
  for(const g of groups){
    const visible=hideDone?g.items.filter(t=>!t.done):g.items;
    if(!visible.length)continue;
    h+=`<div class="gap"></div><section class="zone"><h3>${esc(g.name)} <small class="mut">${tkChecklistGroupLabel(g)}</small></h3><ul class="tk-todo">${visible.map(t=>`<li class="${t.done?'done':''}"><div class="tk-todo-entry"><label><input type="checkbox" data-tkid="${esc(t.id)}"${t.done?' checked':''}><span><span class="tk-txt">${esc(t.text)}</span>${t.note?`<small class="mut">${esc(t.note)}</small>`:''}</span></label>${tkTodoInstructions(t)}</div><button type="button" class="tk-x" data-tk="todo-del" data-tv="${esc(t.id)}" aria-label="Remove ${esc(t.text)}" title="Remove">×</button></li>`).join('')}</ul></section>`;
  }
  if(!total)h+='<p class="mut">No tasks yet.</p>';
  if(hideDone&&doneN===total)h+='<p class="mut">All items are done. Select <b>Show done</b> above to view them.</p>';
  h+=`<div class="gap"></div><form class="zone tk-add" id="tk-add"><h3>Add item</h3><div class="row" style="margin-top:10px"><input id="tk-new-text" type="text" required maxlength="300" placeholder="What needs doing?" aria-label="New item"><input id="tk-new-note" type="text" maxlength="500" placeholder="Note (optional)" aria-label="Note"><select id="tk-new-sec" aria-label="Section">${opts}<option value="__new">＋ New section…</option></select><input id="tk-new-secname" type="text" maxlength="60" placeholder="New section name" aria-label="New section name"${groups.length?' hidden':''}></div><details><summary>Add instructions</summary><label class="field">One step per line<textarea id="tk-new-instructions" rows="4" maxlength="4000"></textarea></label></details><button class="btn">Add</button></form>`;
  h+=tkSuggHTML(p);
  if(total)h+=`<div class="row" style="margin-top:14px"><button class="btn alt${TK.resetArm?' tk-arm':''}" data-tk="reset">${TK.resetArm?'Click again to reset':p.checklist?'Reset ticks':'Reset list'}</button><span class="mut">${p.checklist?'Restores the original ticks and keeps your tasks.':'Puts the list back to how it was when it was imported or made.'}</span></div>`;
  return h;
}
const TK_MD_EXAMPLE=`# Web Development Lab

## Tested the login form
Date: 2026-12-08
Status: Done
Who: Sam
Why: Check that incomplete forms cannot be submitted.
- Tested the form with the email or password left blank.
Result: The form showed a message beside each missing field.
Files: src/login.js

## To do
- [ ] Test the same form on a phone.
- [x] Check the error messages on desktop.`;
const TK_MD_PROMPT=`Turn the notes or chat below into Markdown for LockInLah Tracker.

Return only the Markdown. Start with one # heading for the project, then use one ## heading per real piece of work. Give each step a short, specific, unique title. Use short bullets for actions actually taken and Result: for what was observed. Include Why: if the reason is known. Use Date: YYYY-MM-DD only if the date is known. Set Status: Done, Doing, or In review only when the source supports it. If a lab guide describes what to do, put those instructions in the to-do list unless my notes say I worked on them.

Put tasks under ## To do. Start pending tasks with - [ ] and completed checklist items with - [x]. Include Who:, Files:, or Commit: fields only when a contributor, relevant path, or real commit hash is given. Omit empty fields, repeated chat, private details, passwords and keys. Keep the final Markdown outside any code fence.

Here is a formatting example. Use facts from my source below, and replace the example content.

${TK_MD_EXAMPLE}

My notes or chat:
[Paste your notes or chat here]`;
function tkMarkdownGuide(){
  return `<dialog id="tk-md-guide" class="tk-md-guide" aria-labelledby="tk-md-title">
    <div class="tk-guide-head"><h3 id="tk-md-title">Prepare Markdown for Tracker</h3><button type="button" class="chip" aria-label="Close Markdown help" data-tk="md-close">✕</button></div>
    <div class="tk-guide-body">
      <div class="tk-guide-fields">
        <section><h4>Project and steps</h4><p>Use <code># Project name</code> and one specific <code>##</code> title per step. Add short bullets about what you did and a <code>Result:</code> when you know it. Keep titles consistent for future imports.</p></section>
        <section><h4>Progress and to-dos</h4><p>Use <code>Status: Done</code>, <code>Doing</code> or <code>In review</code>. Under <code>## To do</code>, use <code>- [ ]</code> for plans and <code>- [x]</code> for finished checklist items. Keep lab instructions as plans until you’ve done them.</p></section>
      </div>
      <ol>
        <li><b>Add details you know.</b> Use <code>Date: YYYY-MM-DD</code> to group work by week and <code>Who:</code> for team work. Add <code>Files:</code> for Project map or <code>Commit:</code> for a real Git hash. Leave out private details and keys.</li>
        <li><b>Write it yourself or use any AI.</b> Paste the prompt into your AI tool, replace its last line with your notes, and check the result against your work. Save as plain-text <code>.md</code> or use <b>Or paste text</b>.</li>
        <li><b>Import and review.</b> Open <b>＋ Add → Import a chat or notes</b>, choose <b>Save to</b>, then use <b>Review first</b>. The on-device reader understands this format.</li>
      </ol>
      <div class="tk-guide-actions"><button type="button" class="btn" data-tk="md-copy" data-tv="prompt">Copy prompt for any AI</button><button type="button" class="btn alt" data-tk="md-copy" data-tv="example">Copy example Markdown</button></div>
      ${tkFbBox}
      <details class="tk-guide-example"><summary>See example Markdown</summary><pre><code>${esc(TK_MD_EXAMPLE)}</code></pre></details>
    </div>
  </dialog>`;
}
function tkImportHTML(){
  const D=TK.draft,ai=tkAI();
  if(!D||TK.aiBusy){
    const busy=TK.aiBusy,dis=busy?' disabled':'',n=TK.files.length;
    return `<div class="gap"></div><section class="zone"><div class="row" style="justify-content:space-between"><h3>📥 Import Markdown</h3><button class="chip" data-tk="imp-close">✕ Cancel</button></div>
    <p class="mut" style="margin:6px 0 12px">Add Markdown notes or exported chats. Tracker reads them on this device by default.</p>
    <label class="tk-drop"><input type="file" id="tk-file" multiple accept=".md,.markdown,.txt,text/markdown,text/plain"${dis}><span class="tk-drop-ic" aria-hidden="true">📄</span><b>Drop .md files here</b><span class="mut">or click to choose</span></label>
    ${n?`<ul class="tk-files" aria-label="Files to import">${TK.files.map((f,i)=>`<li><span>📄 ${esc(f.name)}</span><small class="mut">${Math.max(1,Math.round(f.size/1024))} KB</small><button type="button" class="tk-x" data-tk="imp-rmfile" data-tv="${i}" aria-label="Remove ${esc(f.name)}" title="Remove"${dis}>×</button></li>`).join('')}</ul>`:''}
    <details class="tk-pastebox"${TK.pasted.trim()?' open':''}><summary>Or paste text</summary><textarea id="tk-paste" placeholder="User: …&#10;Assistant: …" aria-label="Paste a conversation"${busy?' readonly':''}>${esc(TK.pasted)}</textarea></details>
    ${ai?`<label class="tk-aiopt"><input type="checkbox" id="tk-useai"${TK.useAI?' checked':''}${dis}><span><b>✨ Read with ${esc(AINAME)}</b><small class="mut">Optional. Sends the text to ${esc(AINAME)} for up to 30 seconds, then reads any remaining files on this device.</small></span></label>`:'<p class="mut" style="margin:12px 0 0">🔒 Read on this device only. Nothing is uploaded.</p>'}
    ${tkTargetHTML(dis)}
    <div class="row" style="margin-top:14px"><button class="btn" data-tk="imp-go" data-tv="all"${dis}>${n>1?'Import all '+n:'Import'}</button><button class="btn alt" data-tk="imp-go" data-tv="review"${dis}>Review first</button><span class="mut" role="status" id="tk-impstatus">${busy?esc(TK.busyMsg):esc(TK.impMsg)}</span>${busy&&TK.useAI?'<button class="chip" data-tk="imp-local">Finish on this device</button>':''}</div></section>`;
  }
  const field=(label,f,v,extra='')=>`<label class="field">${label}<input type="text" data-f="${f}" value="${esc(v||'')}" ${extra}></label>`;
  return `<div class="gap"></div><section class="zone"><div class="row" style="justify-content:space-between"><h3>Check before saving</h3><button class="chip" data-tk="imp-close">✕ Cancel</button></div><p class="mut" role="status" style="margin:8px 0 0">${esc(D.msg)}</p>${ai&&D.src!=='ai'&&tkSources().length?`<div class="row" style="margin-top:10px"><button class="btn alt" data-tk="imp-ai">✨ Read again with ${esc(AINAME)}</button><span class="mut">Sends the text to ${esc(AINAME)} for a smarter read.</span></div>`:''}
    ${D.people.map((p,i)=>`<fieldset class="tk-pv" data-pi="${i}"><legend>Tracker ${D.people.length>1?i+1:''}</legend><div class="row field-row">${field('Project name','name',p.name,'maxlength="80"')}${field('Label','role',p.role,'maxlength="60"')}</div>
      <h4 class="tk-pvh">Steps (${p.steps.length})</h4>${p.steps.map((s,j)=>`<div class="card tk-pvstep" data-si="${j}"><div class="row field-row">${field('Title','title',s.title,'maxlength="90"')}<label class="field">Date<input type="date" data-f="date" value="${esc(s.date||'')}"></label><label class="field">Status<select data-f="status">${['done','doing','review'].map(k=>`<option value="${k}"${tkSt(s.status)===k?' selected':''}>${TK_STL[k]}</option>`).join('')}</select></label>${field('Task','task',s.task,'maxlength="40" placeholder="e.g. Task 3"')}${field('Who','who',s.who,'maxlength="40" placeholder="optional"')}<button type="button" class="tk-x" data-tk="pv-del-step" data-tv="${i}:${j}" aria-label="Remove step" title="Remove step">×</button></div>
        ${field('Why','why',s.why,'maxlength="300"')}<label class="field">What I did (one per line)<textarea data-f="did" rows="3">${esc(s.did.join('\n'))}</textarea></label>${field('Result','result',s.result,'maxlength="300"')}
        <details class="tk-more"><summary>More: what it does, files, commits, code${[s.files?.length&&tkPlural(s.files.length,'file'),s.commits?.length&&tkPlural(s.commits.length,'commit'),s.code?.text&&'code'].filter(Boolean).map(x=>' · '+x).join('')}</summary>
        ${field('What it does','does',s.does,'maxlength="300"')}${field('What it affects','affects',s.affects,'maxlength="300"')}${field('What it fixes','fixes',s.fixes,'maxlength="300"')}
        <label class="field">Files (one per line)<textarea data-f="files" rows="2" spellcheck="false">${esc((s.files||[]).join('\n'))}</textarea></label>
        <label class="field">Commits (one per line: hash message)<textarea data-f="commits" rows="2" spellcheck="false">${esc((s.commits||[]).map(c=>c.hash+(c.msg?' '+c.msg:'')).join('\n'))}</textarea></label>
        ${field('Code file','codefile',s.code?.file,'maxlength="120"')}<label class="field">Code snippet (max 40 lines)<textarea data-f="code" rows="4" spellcheck="false" class="tk-codein">${esc(s.code?.text||'')}</textarea></label>
        ${field('Merge or pull request link','link',s.link,'maxlength="300" placeholder="https://…"')}</details></div>`).join('')}
      <h4 class="tk-pvh">To do (${p.todo.length})</h4>${p.todo.length?'':'<p class="mut">None found.</p>'}${p.todo.map((t,k)=>`<div class="row tk-pvtodo" data-ti="${k}"><input type="checkbox" data-f="done"${t.done?' checked':''} aria-label="Done"><input type="text" data-f="section" value="${esc(t.section)}" aria-label="Section" maxlength="60" class="tk-pvsec"><input type="text" data-f="text" value="${esc(t.text)}" aria-label="Item" maxlength="300"><input type="text" data-f="note" value="${esc(t.note)}" aria-label="Note" placeholder="Note" maxlength="300" class="tk-pvsec"><button type="button" class="tk-x" data-tk="pv-del-todo" data-tv="${i}:${k}" aria-label="Remove item" title="Remove item">×</button></div>`).join('')}</fieldset>`).join('')}
    ${tkTargetHTML()}<div class="row" style="margin-top:14px"><button class="btn" data-tk="pv-save">${TK.target?'Add to tracker':D.people.length>1?'Save all '+D.people.length+' trackers':'Save tracker'}</button><button class="btn alt" data-tk="pv-back">${ic('chevl')}<span>Back</span></button></div></section>`;
}
/* import into: a new tracker per file, or add to one you already have */
function tkTargetHTML(dis=''){
  const d=tkLoad(),mine=tkMine(d);if(!mine.length)return '';
  if(TK.target&&!mine.some(p=>p.id===TK.target))TK.target='';
  return `<label class="field tk-target">Save to<select id="tk-target"${dis}><option value="">New tracker for each file</option>${mine.map(p=>`<option value="${esc(p.id)}"${p.id===TK.target?' selected':''}>Add to “${esc(p.name)}”</option>`).join('')}</select></label>`;
}
/* copy what the user typed in the preview back into TK.draft */
function tkCollect(){
  if(!TK.draft)return;
  app.querySelectorAll('.tk-pv').forEach(fs=>{const p=TK.draft.people[+fs.dataset.pi];if(!p)return;
    const g=(el,f)=>{const x=el.querySelector(`[data-f="${f}"]`);return x?(x.type==='checkbox'?x.checked:x.value):''};
    p.name=g(fs,'name');p.role=g(fs,'role');
    fs.querySelectorAll('.tk-pvstep').forEach(el=>{const s=p.steps[+el.dataset.si];if(!s)return;
      Object.assign(s,{title:g(el,'title'),date:/^\d{4}-\d{2}-\d{2}$/.test(g(el,'date'))?g(el,'date'):'',status:tkSt(g(el,'status')),task:g(el,'task'),who:g(el,'who'),why:g(el,'why'),result:g(el,'result'),did:String(g(el,'did')).split('\n').map(x=>x.trim()).filter(Boolean)});
      const ct=String(g(el,'code'));
      Object.assign(s,{does:g(el,'does'),affects:g(el,'affects'),fixes:g(el,'fixes'),files:String(g(el,'files')).split('\n').map(x=>x.trim()).filter(Boolean),
        commits:String(g(el,'commits')).split('\n').map(x=>/^\s*([0-9a-f]{7,40})\b\s*(.*)$/i.exec(x)).filter(Boolean).map(m=>({hash:m[1].toLowerCase(),msg:m[2].trim()})),
        code:ct.trim()?{file:g(el,'codefile'),lang:s.code?.lang||'',text:ct}:null,link:String(g(el,'link')).trim()});tkClip(s)});
    fs.querySelectorAll('.tk-pvtodo').forEach(el=>{const t=p.todo[+el.dataset.ti];if(!t)return;Object.assign(t,{done:!!g(el,'done'),section:g(el,'section'),text:g(el,'text'),note:g(el,'note')})});
  });
}
function trackerAction(a,v,b){
  if(a==='signin'){if(typeof syncSignIn==='function')syncSignIn();return}
  if(!trackerUser())return trackerPage();
  if(a==='checklist-import'){app.querySelector('#tk-checklist-html')?.click();return}
  if(a==='md-help'){app.querySelector('#tk-md-guide').showModal();return}
  if(a==='md-close'){b.closest('dialog').close();return}
  if(a==='md-copy'){
    const prompt=v==='prompt';
    tkCopy(prompt?TK_MD_PROMPT:TK_MD_EXAMPLE,b.closest('.tk-md-guide'),
      prompt?'Prompt copied. Paste it into your AI tool.':'Example copied. Replace it with your own project details.');
    return;
  }
  const d=tkLoad(),p=tkCur(d),redraw=()=>trackerPage();
  if(a!=='reset')TK.resetArm=false;if(a!=='del-person')TK.delArm=false;if(a!=='list-del')TK.listDel='';
  if(a==='share'){tkShareStart(v);return}
  if(a==='share-stop'){tkShareStop(v);return}
  if(a==='share-copy'){const t=tkTopOf(d,d.people.find(y=>y.id===v));if(t?.share?.id){const u=tkShareUrl(t.share.id);navigator.clipboard?.writeText(u).then(()=>{TK.msg='View-only link copied ✓';redraw()},()=>{TK.msg='Link: '+u;redraw()})}return}
  if(a==='import-files'){document.getElementById('lf-tk-files')?.click();return}
  if(a==='dir-link'){if(!TK_DIR.busy)tkDirLink();return}
  if(a==='dir-sync'){tkDirSync(true,false);return}
  if(a==='dir-unlink'){if(!TK_DIR.busy)tkDirUnlink();return}
  if(a==='fs-link'){tkFsLink(v);return}
  if(a==='fs-now'){if(p){TK_FS.chk[p.id]=Date.now();tkFsSync(p.id,true,false)}return}
  if(a==='fs-unlink'){const x=d.people.find(y=>y.id===v);if(x){delete x.fsync;tkSave(d,null);tkFsH(v,null).catch(()=>{});TK.msg=`Stopped syncing “${x.name}” with a file. Its steps and to-do items stay.`}return redraw()}
  if(a==='list'){TK.list=true;TK.form=null;TK.imp=false;TK.msg='';return redraw()}
  if(a==='move-project'){
    const selected=d.people.find(tracker=>tracker.id===v);
    if(!selected)return;
    const top=tkTopOf(d,selected),original=top.proj;
    const targets=ovAllProjects().filter(project=>project.id!==original&&tkPname(project.id));
    const preferred=targets.find(project=>project.name.toUpperCase()==='AIM'&&/\bAIM\b/i.test(top.name));
    if(!targets.length){TK.msg='Create the destination project first, then return here.';return redraw()}
    showModal('Move tracker',`Move <b>${esc(top.name)}</b> and its team trackers to <select id="tk-move-project" aria-label="Destination project">${targets.map(project=>`<option value="${esc(project.id)}"${preferred?.id===project.id?' selected':''}>${esc(project.name)}</option>`).join('')}</select>.`,'Move',()=>{
      const destination=picker.value,fresh=tkLoad();
      const tracker=fresh.people.find(item=>item.id===top.id&&item.proj===original);
      if(!tracker||!tkPname(destination))return;
      const group=[tracker,...tkKids(fresh,tracker)];
      for(const item of group)item.proj=destination;
      fresh.cur=tracker.id;
      try{if(!tkSave(fresh,tracker.id))return redraw()}catch{TK.msg='Could not save the move. Try again.';return redraw()}
      TK.list=false;TK.open.clear();TK.who='';TK.form=null;
      TK.msg=`Moved “${tracker.name}” to ${tkPname(destination)}.`;
      switchOverviewProject(destination,trackerPage);
    });
    const picker=MODAL.querySelector('#tk-move-project');
    picker.focus();
    return;
  }
  if(a==='link'){const x=d.people.find(y=>y.id===v);if(x&&tkPid()){x.proj=tkPid();d.cur=x.id;tkSave(d,x.id);TK.msg=`Moved “${x.name}” into ${tkPname(tkPid())}.`}return redraw()}
  if(a==='list-back'||a==='list-nodel'){if(a==='list-back'){TK.list=false;TK.form=null;TK.msg=''}return redraw()}
  if(a==='git-sync'){tkGitSync();return}
  if(a==='dl'){const x=d.people.find(y=>y.id===v);if(x){tkDownload(x);TK.msg=`Downloaded “${x.name}” as a .md file. Import it again any time.`}return redraw()}
  if(a==='open'||a==='rename'){if(d.people.some(x=>x.id===v)){if(d.cur!==v){TK.mapSel='';TK.mapStep='';TK.mapPath='';TK.who='';TKC.f='';TKC.q=''}d.cur=v;tkSave(d,null)}TK.list=a==='rename';TK.open.clear();TK.msg='';TK.form=a==='rename'?'edit':null;redraw();if(a==='rename')document.getElementById('tk-fname')?.focus();window.scrollTo(0,0);return}
  if(a==='list-del'){const x=d.people.find(y=>y.id===v);if(!x)return redraw();
    if(TK.listDel!==v){TK.listDel=v;return redraw()}
    TK.listDel='';d.people=d.people.filter(y=>y.id!==v);if(d.cur===v)d.cur=tkMine(d)[0]?.id||'';tkSave(d,null);TK.msg=`Deleted “${x.name}”.`;TK.list=true;return redraw()}
  if(!['ask','ask-step','ask-ai','ask-step-ai','ask-file','ask-file-ai','ask-follow'].includes(a))TK.msg='';
  if(a==='ai-settings'){SETTAB='ai';ls.set('amlq-settab','ai');settings();window.scrollTo(0,0);return}
  if(a==='imp-local'&&TK.importRead){TK.importRead.controller.abort();return}
  if(a==='imp-close'&&TK.importRead){
    TK.importRead.cancelled=true;TK.importRead.controller.abort();
    TK.importRead=null;TK.aiBusy=false;
  }
  if(TK.aiBusy&&a.startsWith('imp'))return;
  if(a==='imp-ai'){TK.useAI=true;TK.draft=null;tkImportGo('review');return}
  if(a==='imp-go'){tkImportGo(v==='all'?'all':'review');return}
  if(a==='imp-rmfile'){const ta=document.getElementById('tk-paste');if(ta)TK.pasted=ta.value;TK.files.splice(+v,1);TK.impMsg='';return redraw()}
  if(a==='key-only'){TK.keyOnly=!TK.keyOnly;ls.set('amlq-tk-keyonly',TK.keyOnly);redraw();app.querySelector('[data-tk="key-only"]')?.focus();return}
  if(a==='tab'){TK.fromMap='';TK.tab=['todo','map','code'].includes(v)?v:'done';redraw();app.querySelector('.set-tabs .chip.on')?.focus();return}
  if(a==='imp-open'){TK.useAI=false;TK.imp=true;TK.list=false;TK.draft=null;TK.impMsg='';TK.form=null;redraw();document.getElementById('tk-file')?.focus();return}
  if(a==='imp-close'){TK.imp=false;TK.draft=null;TK.pasted='';TK.files=[];TK.impMsg='';return redraw()}
  if(a==='pv-back'){tkCollect();TK.draft=null;return redraw()}
  if(a==='pv-del-step'||a==='pv-del-todo'){tkCollect();const [i,j]=v.split(':').map(Number),q=TK.draft?.people[i];if(q)(a==='pv-del-step'?q.steps:q.todo).splice(j,1);return redraw()}
  if(a==='pv-save'){
    tkCollect();if(!TK.draft)return;
    const r=tkSaveDraft(TK.draft,TK.target);if(!Array.isArray(r)){TK.draft.msg=r;return redraw()}
    tkImpDone(r);fileResult('Tracker import','Tracker data saved.');redraw();window.scrollTo(0,0);return}
  if(a==='new'||a==='edit'){TK.form=a==='edit'&&p?'edit':'new';TK.imp=false;if(a==='edit')TK.list=false;redraw();document.getElementById('tk-fname')?.focus();return}
  if(a==='form-cancel'){TK.form=null;return redraw()}
  if(a==='del-person'&&p){
    if(!TK.delArm){TK.delArm=true;return redraw()}
    TK.delArm=false;d.people=d.people.filter(x=>x.id!==p.id);d.cur=tkMine(d)[0]?.id||'';tkSave(d,null);TK.msg=`Deleted “${p.name}”.`;TK.list=tkMine(d).length>0||tkLoose(d).length>0;return redraw()}
  if(!p)return;
  if(a.startsWith('code-'))return tkCodeAction(a,v,b);
  if(a==='map-view'){TK.mapView=v==='chart'?'chart':'list';return redraw()}
  if(a==='map-fold'){app.querySelectorAll('.tk-tree details').forEach(x=>x.open=v==='open');return}
  if(a==='list-fold'){const f=new Set(tkArr(ls.get('amlq-tracker-fold',[])));f.has(v)?f.delete(v):f.add(v);ls.set('amlq-tracker-fold',[...f]);redraw();app.querySelector(`[data-tk="list-fold"][data-tv="${CSS.escape(v)}"]`)?.focus();return}
  if(a==='map-only'){TK.mapOnly=v==='all'||v==='co'?v:'';TK.mapSel='';redraw();app.querySelector(`[data-tk="map-only"][data-tv="${CSS.escape(v)}"]`)?.focus();return}
  if(a==='ask-clear'){if(TK.replies[v]?.busy)return;delete TK.replies[v];tkReplyDraw(v);return}
  if(a==='map-zoom'){TK.mapZoom=v==='0'?1:Math.min(1.5,Math.max(.5,Math.round((TK.mapZoom+(v==='+'?.1:-.1))*10)/10));ls.set('amlq-tk-mapzoom',TK.mapZoom);return redraw()}
  if(a==='map-dir'){TK.mapDir=TK.mapDir===v?'':v;TK.mapSel='';tkKeepView(redraw);return}
  if(a==='ask-dir'||a==='ask-dir-ai'){const fs=[...tkMapData(d,p).files.keys()].filter(f=>f.startsWith(v+'/')),note=tkDirNote(v),t=`In my project, what is the folder "${v}/" for? Explain in simple words, for someone who is not technical.\nFiles in it: ${fs.slice(0,40).join(', ')}${fs.length>40?' …':''}${note?'\nMy guess: '+note:''}`;
    if(a==='ask-dir')return tkCopy(t,b.closest('.tk-askwrap'));return tkToChat('What is the '+v+'/ folder for?',t)}
  if(a==='map-who'){TK.mapStep=v;TK.mapSel='';TK.mapPath='';TK.mapDir='';return redraw()}
  if(a==='map-fold2'){TK.mapFold=!TK.mapFold;return redraw()}
  if(a==='map-qclear'){TK.mapQ='';return redraw()}
  if(a==='map-clear'){TK.mapStep='';TK.mapSel='';return redraw()}
  if(a==='map-file'){TK.tab='map';TK.mapSel=v;if(v&&!b.closest('.tk-map'))TK.mapPath=v.split('/').slice(0,-2).join('/');if(b.closest('.tk-chart'))tkKeepView(redraw);else{redraw();(app.querySelector('.tk-finfo')||app.querySelector('.set-tabs'))?.scrollIntoView({block:'nearest'})}return}
  if(a==='map-cd'){TK.mapPath=v;TK.mapDir=v;TK.mapSel='';tkKeepView(redraw,false);return}
  if(a==='map-step'){const [tid,sid]=v.includes('|')?v.split('|'):[p?.id,v];if(tid&&tid!==p?.id&&d.people.some(x=>x.id===tid)){d.cur=tid;tkSave(d,null)}v=sid;TK.tab='done';TK.who='';TK.fromMap=v;TK.open.add(v);redraw();
    requestAnimationFrame(()=>{const el=app.querySelector(`[data-sid="${CSS.escape(v)}"]`);if(!el)return;el.open=true;el.scrollIntoView({block:'start',behavior:'smooth'});el.querySelector('summary')?.focus({preventScroll:true})});return}
  if(a==='back-map'){TK.tab='map';TK.fromMap='';redraw();requestAnimationFrame(()=>app.querySelector('.tk-finfo')?.scrollIntoView({block:'nearest'}));return}
  if(a==='ask-file'||a==='ask-file-ai'){const ss=(tkMapData(d,p).files.get(v)?.steps||[]).map(o=>({...o.s,who:o.s.who||(o.m!==p?tkShort(o.m.name):'')}));if(!ss.length)return;const t=tkFileText(p,v,ss);
    if(a==='ask-file')return tkCopy(t,b.closest('.tk-askwrap'));return tkToChat('What does '+v+' do?',t.replace(/\nMy question:[\s\S]*$/,''))}
  if(a==='ask-follow'){if(!TK.replies[v]?.turns?.length)return;const q=b.dataset.q||app.querySelector(`[data-followq="${CSS.escape(v)}"]`)?.value.trim()||'';if(!q)return;return tkAskAI(v,'',q,true)}
  if(a==='ask'){tkCopy(tkAskText(p,b.dataset.q||document.getElementById('tk-ask')?.value.trim()),b.closest('.tk-askwrap'));return}
  if(a==='ask-step'||a==='ask-step-ai'){const s=p.steps.find(x=>x.id===v);if(!s)return;const q=b.dataset.q||app.querySelector(`[data-stepq="${CSS.escape(v)}"]`)?.value.trim()||'';
    if(a==='ask-step')return tkCopy(tkStepText(p,s,q),b.closest('.tk-askwrap'));
    return tkToChat((q||'Explain this step simply')+' (step: '+tkCut(tkTitle(s),60)+')',tkStepText(p,s,'').replace(/\nMy question:[\s\S]*$/,''))}
  if(a==='ask-ai'){const q=b.dataset.q||'';return tkToChat(q)}
  if(a==='ask-copy'){const t=tkAskText(p,'What should I do next?'),done=()=>{TK.msg='Copied a question about this tracker ✓ Paste it into Claude, ChatGPT or Gemini.';redraw()};try{navigator.clipboard.writeText(t).then(done,()=>{TK.msg='Copy was blocked by the browser. Connect an AI in Settings to ask here.';redraw()})}catch(e){}return}
  if(a==='githelp-x'){TK.gitHelp=null;return redraw()}
  if(a==='sugg')return tkSuggest(p);
  if(a==='sugg-close'){TK.sugg=null;return redraw()}
  if(a==='sugg-add'&&TK.sugg?.pid===p.id){const pick=TK.sugg.items.filter(x=>x.on);
    p.todo.push(...pick.map(x=>({id:tkId(),section:x.section,text:x.text,note:x.note,done:false})));TK.sugg=null;tkSave(d);TK.msg=pick.length?`Added ${pick.length} item${pick.length===1?'':'s'} ✓`:'Nothing was selected.';return redraw()}
  if(a==='todo-del'){p.todo=p.todo.filter(t=>t.id!==v);tkSave(d);return redraw()}
  if(a==='todo-hide-done'){TK.hideDone=!TK.hideDone;return redraw()}
  if(a==='reset'){
    if(!TK.resetArm){TK.resetArm=true;redraw();app.querySelector('[data-tk="reset"]')?.focus();return}
    TK.resetArm=false;
    if(p.checklist){
      const initial=new Map(tkArr(p.todo0).map(t=>[t.id,t.done]));
      for(const item of p.todo)item.done=initial.get(item.id)??false;
    }else p.todo=tkArr(p.todo0).map(t=>({...t}));
    tkSave(d);TK.msg=p.checklist?'Checklist ticks reset.':'To-do list reset.';return redraw()}
}
app.addEventListener('click',e=>{
  if(VIEW!=='tracker'&&VIEW!=='tracker-locked')return;
  const b=e.target.closest('[data-tk]');if(!b||!app.contains(b))return;
  e.preventDefault();trackerAction(b.dataset.tk,b.dataset.tv||'',b);
});
app.addEventListener('toggle',e=>{const el=e.target;if(VIEW==='tracker'&&el.matches?.('.tk-step details'))el.open?TK.open.add(el.dataset.sid):TK.open.delete(el.dataset.sid)},true);
app.addEventListener('change',e=>{
  if(VIEW!=='tracker')return;const el=e.target;
  if(el.id==='tk-checklist-html'){const file=el.files[0];el.value='';void tkImportChecklist(file);return}

  if(el.id==='tk-whof'){TK.who=el.value;trackerPage();document.getElementById('tk-whof')?.focus();return}
  if(el.id==='tk-mapstep'){TK.mapStep=el.value;TK.mapSel='';TK.mapPath='';if(el.value.startsWith('s:')){const d=tkLoad(),st=tkCur(d)?.steps.find(s=>s.id===el.value.slice(2)),ds=st?tkStepFiles(st).map(f=>f.split('/').slice(0,-1)):[];let c=ds[0]||[];for(const x of ds){let i=0;while(i<c.length&&c[i]===x[i])i++;c=c.slice(0,i)}TK.mapPath=c.slice(0,-1).join('/')}trackerPage();document.getElementById('tk-mapstep')?.focus();return}
  if(el.dataset.sug!==undefined){const x=TK.sugg?.items[+el.dataset.sug];if(x)x.on=el.checked;return}
  if(el.id==='tk-new-sec'){const n=document.getElementById('tk-new-secname');if(n){n.hidden=el.value!=='__new';if(!n.hidden)n.focus()}return}
  if(el.dataset.tkid){const d=tkLoad(),p=tkCur(d),t=p?.todo.find(x=>x.id===el.dataset.tkid);if(!t)return;t.done=el.checked;tkSave(d);TK.resetArm=false;trackerPage();app.querySelector(`[data-tkid="${CSS.escape(t.id)}"]`)?.focus();return}
  if(el.id==='tk-target'){if(TK.draft)tkCollect();TK.target=el.value;if(TK.draft)trackerPage();return}
  if(el.id==='tk-useai'){TK.useAI=el.checked;return}
  if(el.id==='tk-fsin'){const f=el.files?.[0];el.value='';if(f)tkFsFile(f);return}
  if(el.id==='tk-file'){const files=[...(el.files||[])];el.value='';tkAddFiles(files)}
});
/* drag .md files onto the import box */
/* Project map: the folder or file details open as a popup beside the box that was clicked (wide screens); on narrow screens they stay below */
function tkPlacePop(){const g=app.querySelector('.tk-mapgrid'),pop=g?.querySelector('.tk-finfo.tk-askwrap');if(!g)return;
  g.classList.remove('popping');g.style.minHeight='';if(!pop)return;pop.classList.remove('tk-pop');pop.style.left=pop.style.top=pop.style.width=pop.style.visibility='';
  const chart=TK.mapView==='chart',dir=TK.mapDir;
  const an=TK.mapSel?g.querySelector(chart?'.tk-oc.on':'.tk-orow.on'):dir?(chart?(TK.mapPath===dir?g.querySelector('.tk-ob.root'):g.querySelector(`.tk-ob.head[data-tv="${CSS.escape(dir)}"]`)):g.querySelector('.tk-odir.on')):null;
  if(!an||innerWidth<760)return;
  const gr=g.getBoundingClientRect(),ar=an.getBoundingClientRect();let left,top=ar.top-gr.top-6,w;
  if(chart){const rs=gr.right-ar.right-24,lsp=ar.left-gr.left-24;w=Math.min(380,Math.max(rs,lsp));if(w<260)return;
    left=rs>=w||rs>=lsp?ar.right-gr.left+12:ar.left-gr.left-12-w;g.classList.add('popping')}
  else{const col=g.firstElementChild.getBoundingClientRect();w=gr.right-col.right-12;if(w<260)return;left=col.right-gr.left+12}
  pop.classList.add('tk-pop');pop.style.width=w+'px';pop.style.left=left+'px';pop.style.top=Math.max(0,top)+'px';
  pop.style.visibility=ar.right>gr.left&&ar.left<gr.right?'':'hidden';
  g.style.minHeight=Math.max(0,top)+pop.offsetHeight+12+'px'}
app.addEventListener('scroll',e=>{if((VIEW==='tracker'&&TK.tab==='map'||VIEW==='tkview'&&TKV.tab==='map')&&e.target.classList?.contains('tk-chart'))tkPlacePop()},true);
addEventListener('resize',()=>{if(VIEW==='tracker'&&TK.tab==='map'||VIEW==='tkview'&&TKV.tab==='map')tkPlacePop()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&VIEW==='tracker'&&TK.tab==='map'&&(TK.mapSel||TK.mapDir)&&app.querySelector('.tk-pop')){TK.mapSel='';TK.mapDir='';trackerPage()}});
/* Project map: the mouse wheel moves the chart left and right; Shift + wheel zooms the list or chart */
let tkZoomT=0;
app.addEventListener('input',e=>{const el=e.target;if(VIEW!=='tracker'&&VIEW!=='tkview'||el.id!=='tk-mapq')return;TK.mapQ=el.value;TK.mapSel='';TK.mapDir='';const pos=el.selectionStart;VIEW==='tkview'?tkViewPage():trackerPage();const n=document.getElementById('tk-mapq');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(x){}}});
app.addEventListener('wheel',e=>{if(!(VIEW==='tracker'&&TK.tab==='map'||VIEW==='tkview'&&TKV.tab==='map')||e.ctrlKey)return;const zw=e.target.closest?.('.tk-zoomed');if(!zw)return;
  const dy=e.deltaY||e.deltaX;if(!dy)return;
  if(e.shiftKey){e.preventDefault();const z=Math.min(1.5,Math.max(.5,Math.round((TK.mapZoom+(dy<0?.1:-.1))*10)/10));if(z===TK.mapZoom)return;TK.mapZoom=z;zw.style.zoom=z;
    const lab=app.querySelector('[data-tk="map-zoom"][data-tv="0"]');if(lab)lab.textContent=Math.round(z*100)+'%';
    app.querySelector('[data-tk="map-zoom"][data-tv="-"]')?.toggleAttribute('disabled',z<=.51);app.querySelector('[data-tk="map-zoom"][data-tv="+"]')?.toggleAttribute('disabled',z>=1.49);
    tkPlacePop();clearTimeout(tkZoomT);tkZoomT=setTimeout(()=>ls.set('amlq-tk-mapzoom',TK.mapZoom),300);return}
  /* plain wheel: the page scrolls up and down as normal; left/right is by dragging (below) */
},{passive:false});
/* Project map chart: hold the mouse wheel (middle button), or hold the left button on an empty spot, and drag to move it in any direction */
let tkPan=null;
app.addEventListener('mousedown',e=>{const sc=e.target.closest?.('.tk-chart');if(!sc||!(VIEW==='tracker'||VIEW==='tkview'))return;
  if(e.button===1||e.button===0&&!e.target.closest('button,a,input,select,textarea,summary,details')){e.preventDefault();   /* stops the browser's own middle-click auto-scroll */
    tkPan={sc,x:e.clientX,y:e.clientY,l:sc.scrollLeft,t:scrollY,moved:false};sc.classList.add('tk-panning')}});
addEventListener('mousemove',e=>{if(!tkPan)return;const dx=e.clientX-tkPan.x,dy=e.clientY-tkPan.y;if(Math.abs(dx)+Math.abs(dy)>3)tkPan.moved=true;
  tkPan.sc.scrollLeft=tkPan.l-dx;scrollTo(scrollX,tkPan.t-dy)});
addEventListener('mouseup',()=>{if(!tkPan)return;tkPan.sc.classList.remove('tk-panning');tkPan=null});
app.addEventListener('auxclick',e=>{if(e.button===1&&e.target.closest?.('.tk-chart'))e.preventDefault()});
app.addEventListener('click',e=>{const z=VIEW==='tracker'&&e.target.closest?.('.tk-drop');if(!z||!tkFsOk()||TK.aiBusy||z.querySelector('input')?.disabled)return;e.preventDefault();
  tkPick('',true).then(async hs=>{const fl=[];for(const h of hs)try{fl.push(await h.getFile())}catch(e){}if(fl.length)tkAddFiles(fl)})});
app.addEventListener('dragover',e=>{const z=VIEW==='tracker'&&e.target.closest?.('.tk-drop');if(!z||TK.aiBusy)return;e.preventDefault();z.classList.add('over')});
app.addEventListener('dragleave',e=>{e.target.closest?.('.tk-drop')?.classList.remove('over')});
app.addEventListener('drop',e=>{const z=VIEW==='tracker'&&e.target.closest?.('.tk-drop');if(!z)return;e.preventDefault();z.classList.remove('over');if(!TK.aiBusy)tkAddFiles(e.dataTransfer?.files)});
app.addEventListener('submit',e=>{
  if(VIEW!=='tracker')return;const f=e.target;
  if(f.classList.contains('tk-askrow')){e.preventDefault();const btn=e.submitter||f.querySelector('button[data-tk]:not([type=button])');if(btn&&!btn.disabled)trackerAction(btn.dataset.tk,btn.dataset.tv||'',btn);return}
  if(f.id==='tk-check-config'){
    e.preventDefault();
    const d=tkLoad(),p=tkCur(d);if(!p)return;
    const form=new FormData(f),sections=tkChecklistGroups(p).map((g,i)=>{
      const due=String(form.get('due-'+i)||'').trim(),weight=form.get('weight-'+i);
      return {name:g.name,due,...(weight!==''&&weight!==null?{weight:Number(weight)}:{})};
    });
    p.checklist={...p.checklist,deadline:tkChecklistDeadline(form.get('deadline')),sections};
    if(tkSave(d))TK.msg='Checklist settings saved.';
    trackerPage();return;
  }
  if(f.id==='tk-add'){e.preventDefault();const d=tkLoad(),p=tkCur(d);if(!p)return;
    const text=document.getElementById('tk-new-text').value.trim(),note=document.getElementById('tk-new-note').value.trim(),sel=document.getElementById('tk-new-sec').value;
    const section=sel==='__new'?(document.getElementById('tk-new-secname').value.trim()||'To do'):sel;
    if(!text)return;
    const instructions=(document.getElementById('tk-new-instructions')?.value||'').split(/\r?\n/).map(line=>line.trim()).filter(Boolean).slice(0,24).map(line=>tkCut(line,600));
    p.todo.push({id:tkId(),section:tkCut(section,60),text:tkCut(text,300),note:tkCut(note,500),instructions,done:false});TK.resetArm=false;TK.msg='';
    tkSave(d);trackerPage();document.getElementById('tk-new-text')?.focus();return}
  if(f.id==='tk-pform'){e.preventDefault();const d=tkLoad(),name=tkCut(document.getElementById('tk-fname').value,80),role=tkCut(document.getElementById('tk-frole').value,60);if(!name)return;
    const par=document.getElementById('tk-fpar');
    const repo=(document.getElementById('tk-frepo')?.value||'').trim().replace(/\/+$/,'');if(repo&&!TK_REPO.test(repo)){TK.msg='The repository link must be a https:// GitLab or GitHub address.';return trackerPage()}
    const gituser=tkCut((document.getElementById('tk-fgituser')?.value||'').split(',').map(x=>x.trim().replace(/^@/,'')).filter(Boolean).join(', '),120),tokIn=document.getElementById('tk-ftoken')?.value;
    if(tokIn){const rp=repo||tkRepo(d,tkCur(d)),gi=rp&&tkGitInfo(rp);if(gi){try{tokIn.trim()?localStorage.setItem(tkGitTokKey(gi),tokIn.trim()):localStorage.removeItem(tkGitTokKey(gi))}catch(e){}}}
    if(TK.form==='edit'){const p=tkCur(d),pj=document.getElementById('tk-fproj')?.value;if(p){p.name=name;p.role=role;if(repo)p.repo=repo;else delete p.repo;if(gituser)p.gituser=gituser;else delete p.gituser;if(par){if(par.value&&par.value!==p.id)p.parent=par.value;else delete p.parent}p.team=tkTeam(document.getElementById('tk-fteam')?.value);if(!p.team.length)delete p.team;if(pj&&pj!==p.proj){p.proj=pj;delete p.parent;if(pj!==tkPid()){TK.msg=`Moved “${name}” to ${tkPname(pj)}. Open that project to see it.`;d.cur=tkMine(d).find(x=>x.id!==p.id)?.id||''}}}}
    else{const team=tkTeam(document.getElementById('tk-fteam')?.value),p={id:tkId(),name,role,...(repo?{repo}:{}),...(gituser?{gituser}:{}),...(team.length?{team}:{}),...(tkPid()?{proj:tkPid()}:{}),...(par?.value?{parent:par.value}:{}),steps:[],todo:[],todo0:[]};d.people.push(p);d.cur=p.id;TK.tab='done';TK.list=false}
    TK.form=null;tkSave(d);trackerPage()}
});
/* #tracker in the address bar opens the Tracker (after sign-in); people without an account get the sign-in message */
addEventListener('hashchange',()=>{if(location.hash!=='#tracker')return;try{history.replaceState(history.state,'',location.pathname+location.search)}catch(e){}
  if(ENTERED&&VIEW!=='gate'){closeModal();trackerPage();window.scrollTo(0,0)}else PENDING_TRACKER=true});

const inQuiz=()=>!!(S&&!S.done&&S.ids.length&&S.ids.every(id=>BY[id]&&(S.mode||BY[id].g||CFG.labs.includes(BY[id].l))));
function toWhere(){stopSongPreview();if(typeof GATE!=='undefined'&&GATE&&(!SY.user||SY.user.isAnonymous))return;closeModal();RV=null;EDP=null;EDDEL=null;NPFORM=false;
  if(inQuiz()){if(S.i<0||S.i>=S.ids.length)S.i=0;quiz()}else landing();window.scrollTo(0,0)}
/* Games are open to everyone: a visitor who is not signed in sees Sign in and the Games pages only */
