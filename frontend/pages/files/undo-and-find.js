/* History (Undo / Redo / Revert) + Find in File (Ctrl+F) + Select All (Ctrl+A) */
function fxInitHist(path,text){
  if(!FX.hist.has(path))FX.hist.set(path,{stack:[text],idx:0,baseline:text});
}
function fxPushHist(path,text){
  fxInitHist(path,text);
  const h=FX.hist.get(path);
  if(h.stack[h.idx]===text)return;
  h.stack=h.stack.slice(0,h.idx+1);
  h.stack.push(text);
  if(h.stack.length>40){h.stack.shift()}
  h.idx=h.stack.length-1;
}
const fxCanUndo=p=>{const h=FX.hist.get(p);return !!(h&&h.idx>0)};
const fxCanRedo=p=>{const h=FX.hist.get(p);return !!(h&&h.idx<h.stack.length-1)};
const fxCanRevert=p=>{const h=FX.hist.get(p);return !!(h&&FX.draft?.path===p&&FX.draft.text!==h.baseline)};
async function fxStepHist(delta){
  const p=FX.sel,h=FX.hist.get(p);
  if(!h||!FX.draft||FX.draft.path!==p)return;
  const ni=h.idx+delta;
  if(ni<0||ni>=h.stack.length)return;
  h.idx=ni;
  FX.draft.text=h.stack[ni];FX.draft.dirty=true;
  await fxSaveActive(true,true);
  FX.msg=delta<0?'Undid last change.':'Redid change.';
  fxShow(p,false);
}
function fxRevertFile(){
  const p=FX.sel,h=FX.hist.get(p);
  if(!h||!FX.draft||FX.draft.path!==p||FX.draft.text===h.baseline)return;
  showModal('Revert file to original?',`Discard all edits made to "${fxBase(p)}" in this session?`,'Revert',async()=>{
    fxPushHist(p,h.baseline);
    FX.draft.text=h.baseline;FX.draft.dirty=true;
    await fxSaveActive(true,true);
    FX.msg=`Reverted "${fxBase(p)}" to original.`;
    fxShow(p,false);
  },true);
}
function fxFindBarHTML(){
  return `<div class="fx-find" id="fx-find-bar">
    <input id="fx-find-in" type="search" placeholder="Find in file…" value="${esc(FX.find.q)}" autocomplete="off">
    <span class="fx-find-cnt" id="fx-find-cnt"></span>
    <button type="button" class="fx-sbtn ico" id="fx-find-prev" title="Previous (Shift+Enter)">↑</button>
    <button type="button" class="fx-sbtn ico" id="fx-find-next" title="Next (Enter)">↓</button>
    <button type="button" class="fx-sbtn ico" id="fx-find-close" title="Close (Esc)">✕</button>
  </div>`;
}
function fxClearMarks(){
  const view=document.getElementById('fx-view');
  if(!view)return;
  view.querySelectorAll('mark.fx-mark').forEach(m=>{m.replaceWith(document.createTextNode(m.textContent||''))});
  view.normalize();
  FX.find.marks=[];
}
function fxRunFind(q){
  FX.find.q=q;
  fxClearMarks();
  const cnt=document.getElementById('fx-find-cnt');
  const term=q.trim();
  if(!term){if(cnt)cnt.textContent='';return}
  const view=document.getElementById('fx-view');if(!view)return;
  const targets=view.querySelectorAll('#fx-md-view, .fx-md, .fx-code, .ofv-c, .wd-page, .fx-tbl');
  const roots=targets.length?[...targets]:[view];
  const low=term.toLowerCase(),marks=[];
  for(const root of roots){
    const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    const nodes=[];let n;
    while((n=w.nextNode())){
      if(n.parentElement?.closest('.fx-vbar,.fx-find,.fx-tb,script,style'))continue;
      if(n.nodeValue&&n.nodeValue.toLowerCase().includes(low))nodes.push(n);
    }
    for(const tn of nodes){
      const val=tn.nodeValue,vLow=val.toLowerCase();
      const frag=document.createDocumentFragment();
      let pos=0,hit;
      while((hit=vLow.indexOf(low,pos))!==-1&&marks.length<400){
        if(hit>pos)frag.append(val.slice(pos,hit));
        const mk=document.createElement('mark');mk.className='fx-mark';mk.textContent=val.slice(hit,hit+term.length);
        frag.append(mk);marks.push(mk);
        pos=hit+term.length;
      }
      if(pos<val.length)frag.append(val.slice(pos));
      tn.replaceWith(frag);
    }
  }
  FX.find.marks=marks;FX.find.idx=0;
  fxJumpFind(0);
}
function fxJumpFind(delta){
  const ms=FX.find.marks,cnt=document.getElementById('fx-find-cnt');
  if(!ms.length){if(cnt)cnt.textContent=FX.find.q.trim()?'0 / 0':'';return}
  ms[FX.find.idx]?.classList.remove('on');
  FX.find.idx=(FX.find.idx+delta+ms.length)%ms.length;
  const cur=ms[FX.find.idx];
  cur.classList.add('on');
  let p=cur.parentElement;
  while(p){if(p.classList?.contains('folded'))p.classList.remove('folded');p=p.parentElement}
  cur.scrollIntoView({block:'center',behavior:'smooth'});
  if(cnt)cnt.textContent=`${FX.find.idx+1} / ${ms.length}`;
}
function fxBindFindBar(){
  const inp=document.getElementById('fx-find-in');if(!inp)return;
  inp.oninput=()=>fxRunFind(inp.value);
  inp.onkeydown=ev=>{
    if(ev.key==='Enter'){ev.preventDefault();fxJumpFind(ev.shiftKey?-1:1)}
    else if(ev.key==='Escape'){ev.preventDefault();fxCloseFind()}
  };
  document.getElementById('fx-find-prev')?.addEventListener('click',()=>fxJumpFind(-1));
  document.getElementById('fx-find-next')?.addEventListener('click',()=>fxJumpFind(1));
  document.getElementById('fx-find-close')?.addEventListener('click',fxCloseFind);
  inp.focus();inp.select();
  if(FX.find.q)fxRunFind(FX.find.q);
}
function fxOpenFind(){
  if(!FX.sel)return;
  FX.find.open=true;
  if(!document.getElementById('fx-find-bar')){
    const vb=document.querySelector('#fx-view .fx-vbar');
    if(vb)vb.insertAdjacentHTML('afterend',fxFindBarHTML());
  }
  fxBindFindBar();
}
function fxCloseFind(){
  FX.find.open=false;fxClearMarks();
  document.getElementById('fx-find-bar')?.remove();
}
document.addEventListener('click',()=>{const mm=document.getElementById('fx-more-menu');if(mm&&!mm.hidden)mm.hidden=true});
document.addEventListener('keydown',e=>{
  if(VIEW!=='files')return;
  const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
  const inField=!!e.target?.closest?.('input,textarea,[contenteditable="true"]');
  if(e.key==='Escape'&&FX.find.open){e.preventDefault();fxCloseFind();return}
  if(e.key==='Escape'&&FX.expanded){FX.expanded=false;document.body.classList.remove('fx-focus');document.getElementById('fx-fs')?.classList.remove('on');return}
  if(mod&&k==='s'&&FX.draft&&FX.editMode!=='view'){e.preventDefault();fxSaveActive();return}
  if(mod&&k==='f'&&FX.sel){e.preventDefault();fxOpenFind();return}
  if(mod&&k==='z'&&!inField&&FX.sel){e.preventDefault();fxStepHist(e.shiftKey?1:-1);return}
  if(mod&&k==='y'&&!inField&&FX.sel){e.preventDefault();fxStepHist(1);return}
  if(mod&&k==='a'&&!inField&&FX.sel){
    const target=document.getElementById('fx-md-view')||document.querySelector('#fx-view .fx-code,#fx-view .fx-md');
    if(target){
      e.preventDefault();
      const rng=document.createRange();rng.selectNodeContents(target);
      const sel=window.getSelection();sel.removeAllRanges();sel.addRange(rng);
    }
  }
});
document.addEventListener('change',async e=>{
  if(e.target.id==='fx-up-in'&&e.target.files?.length){
    const fs=[...e.target.files];e.target.value='';
    await fxUploadFiles(fs,fxParent(FX.sel));return;
  }
  if(e.target.id!=='fx-in'||!e.target.files?.length)return;
  const fs=[...e.target.files];FX.src=fxFilesSrc(fs);FX.mode='files';FX.name=(fs[0].webkitRelativePath||'').split('/')[0]||'Folder';
  FX.kids.clear();FX.allItems=[];FX.open=new Set(['']);FX.sel='';FX.draft=null;FX.msg='Opened for this visit (read-only).';
  await fxKids('');await fxBuildIndex();fxDraw();
});
async function obsidianOpen(){
  if(!FEAT.obsidian){VIEW='obsidian';app.innerHTML=featOffHTML('Obsidian notes');return}
  return filesPage({filter:'all'});
}
function obsidianAutoSync(){
  if(!FEAT.obsidian||!folderSyncOn())return;
  const state=obsidianState;
  if(VIEW==='obsidian'&&state?.folder?.handle&&document.visibilityState==='visible'&&
      !state.busy&&(Date.now()-(state.checked||0)>=folderSyncMs()||!state.sesDone)){state.sesDone=true;obsidianSync(state,{quiet:true})}   /* also once each time the site is opened */
}
async function obsidianAction(action,path){
  const state=obsidianState;
  if(!state||state.owner!==obsidianOwner())return;
  if(action==='obs-copy-path'){
    try{await navigator.clipboard.writeText(OBS_DEF_PATH);state.message='Copied default Obsidian vault path.';fileResult('Obsidian notes','Copied default Obsidian vault path.')}
    catch{state.message=OBS_DEF_PATH}
    obsidianDraw(state);return;
  }
  if(action==='obs-link'&&!state.busy){
    if(!state.uploadOnly&&typeof window.showDirectoryPicker==='function')return obsidianSync(state,{pick:true});
    return document.getElementById('obs-folder')?.click();
  }
  if(action==='obs-exp-all'&&state.folder){
    const dirs=new Set();
    for(const n of state.folder.notes||[]){
      const parts=n.path.split('/').filter(Boolean);parts.pop();
      let acc='';for(const seg of parts){acc=acc?acc+'/'+seg:seg;dirs.add(acc)}
    }
    obsSaveDirs(dirs);obsidianRows(state);return;
  }
  if(action==='obs-col-all'){obsSaveDirs(new Set());obsidianRows(state);return}
  if(action==='obs-sync')return obsidianSync(state);
  if(action==='obs-new'){
    state.editor={isNew:true,folder:'',name:'',text:'',tab:'visual'};
    state.message='';obsidianDraw(state);
    document.getElementById('obs-ed-name')?.focus();
    return;
  }
  if(action==='obs-edit'&&state.note){
    state.editor={isNew:false,origPath:state.note.path,text:state.note.text||'',tab:'visual'};
    state.message='';obsidianDraw(state);
    return;
  }
  if(action==='obs-ed-cancel'){state.editor=null;obsidianDraw(state);return}
  if(action==='obs-ed-tab'&&state.editor){
    const ta=document.getElementById('obs-ed-text');if(ta)state.editor.text=ta.value;
    const nm=document.getElementById('obs-ed-name');if(nm)state.editor.name=nm.value;
    const fl=document.getElementById('obs-ed-folder');if(fl)state.editor.folder=fl.value==='__custom__'?(document.getElementById('obs-ed-custom')?.value||'__custom__'):fl.value;
    state.editor.tab=['visual','write','preview'].includes(path)?path:'visual';
    obsidianDraw(state);return;
  }
  if(action==='obs-ed-tpl'&&state.editor){
    const nm=document.getElementById('obs-ed-name')?.value||state.editor.name||'';
    state.editor.name=nm;
    state.editor.text=obsTemplateText(path,nm);
    state.editor.tab='visual';
    obsidianDraw(state);
    return;
  }
  if(action==='obs-ed-save'&&state.editor){
    const ta=document.getElementById('obs-ed-text');if(ta)state.editor.text=ta.value;
    return obsidianSaveNote(state);
  }
  if(action==='obs-list'||action==='obs-close'){state.openPath=null;state.note=null;state.editor=null;obsidianDraw(state)}
  if(action==='obs-more'){state.limit+=40;obsidianRows(state)}
  if(action==='obs-note'){
    state.openPath=path;state.editor=null;
    try{
      let note=await obsidianGet('notes',[state.owner,path]);
      const meta=(state.folder?.notes||[]).find(n=>n.path===path);
      if((!note||(meta&&meta.cloud&&(meta.modified||0)>(note.modified||0)))&&obsCloudReady()){
        const cn=await obsidianCloudGetNote(path);
        if(cn&&typeof cn.text==='string'){
          note={owner:state.owner,path,text:cn.text,modified:cn.modified||Date.now(),pending:!!cn.pending};
          await obsidianSave(state,state.folder,[note],[]).catch(()=>{});
        }
      }
      if(state.openPath!==path)return;
      state.note=note||null;
      if(!note)state.message='This note is not downloaded yet. Tap Sync on your laptop to back it up to cloud.';
    }catch{state.message='Could not open this note.'}
    obsidianDraw(state);
  }
  if(action==='obs-unlink'&&!state.busy&&state.folder)showModal('Unlink Obsidian folder?',
    'The browser copies will be removed. Your Obsidian files will stay in the folder.','Unlink',async()=>{
      if(state.busy)return;
      state.busy=true;
      try{
        await obsidianSave(state,null,[],state.folder.notes.map(note=>note.path));
        state.folder=null;state.note=null;state.editor=null;state.openPath=null;state.query='';state.message='Folder unlinked.';
      }catch{state.message='Could not unlink the folder. Refresh the library and try again.'}
      finally{state.busy=false;obsidianDraw(state)}
    },true);
  if(action==='obs-quiz'&&state.note){
    const noteSnap={path:state.note.path,text:state.note.text};
    const file=noteSnap.path.split('/').pop();
    const targetName=PROJ?`"${PROJ.name}"`:'a new project';
    showModal(
      'Make a quiz from this note?',
      `This will leave Obsidian and open the quiz builder using "${esc(file)}" in ${esc(targetName)}.`,
      'Make quiz',
      ()=>{
        document.querySelectorAll('.obs-pop-bd').forEach(el=>el.remove());
        state.openPath=null;state.note=null;state.editor=null;
        NPT=PROJ?PROJ.id:null;NPFORM=!PROJ;MAN=null;EDP=null;NPSEL=[new File([noteSnap.text],file,{type:'text/markdown'})];
        NPMSG=PROJ?'':'The built-in quiz cannot take new notes, so this makes a new project. To keep it together, open Projects → Edit → make an editable copy first.';
        NP_METHOD='';NPNAME=file.replace(/\.md$/i,'');NPFOCUS='';NPRETRY=false;
        projects();window.scrollTo(0,0);
      },
      false,undefined,'Cancel'
    );
  }
}
app.addEventListener('input',e=>{
  if(VIEW!=='obsidian')return;
  if(e.target.id==='obs-query'&&obsidianState?.folder){
    obsidianState.query=e.target.value;obsidianState.limit=40;obsidianRows(obsidianState);
  }else if(obsidianState?.editor){
    if(e.target.id==='obs-ed-text')obsidianState.editor.text=e.target.value;
    else if(e.target.id==='obs-ed-name')obsidianState.editor.name=e.target.value;
  }
});
app.addEventListener('change',e=>{
  if(VIEW!=='obsidian')return;
  if(e.target.id==='obs-folder'&&e.target.files.length)obsidianSync(obsidianState,{files:[...e.target.files]});
  else if(e.target.id==='obs-ed-folder'&&obsidianState?.editor){
    obsidianState.editor.folder=e.target.value;
    const cw=document.getElementById('obs-ed-cwrap');
    if(cw)cw.hidden=e.target.value!=='__custom__';
  }
});
document.addEventListener('visibilitychange',()=>{obsidianAutoSync();fxAutoSync()});
window.addEventListener('focus',()=>{obsidianAutoSync();fxAutoSync()});
setInterval(()=>{obsidianAutoSync();fxAutoSync()},60000);

function studyTarget(id){
  if(typeof id!=='string'||!id)return null;
  const prefix=quizSetKey(KEY,''),set=id.startsWith(prefix)?quizSets().find(item=>item.separate&&item.id===id.slice(prefix.length)):null;
  if(!set)return PROJS.find(p=>p.id===id)||null;
  return {id,name:set.name,quizId:set.id,projectKey:KEY,owner:SY.user?.uid,version:localStorage.getItem(id+':bank'),...quizMaterials(id)};
}
function saveStudyTarget(target){
  if(!target.quizId)return saveProjs();
  if(target.owner!==SY.user?.uid||!quizSets(target.projectKey).some(set=>set.separate&&set.id===target.quizId)){
    target.saveError='This quiz is no longer available.';return false;
  }
  const key=target.id+':bank';
  if(localStorage.getItem(key)!==target.version){
    target.saveError='This quiz changed in another tab or device. Retry the import to use the latest questions.';return false;
  }
  const {labs,qs,files}=target,value=JSON.stringify({labs,qs,files});
  if(new Blob([value]).size>900000){
    target.saveError='This quiz is too large to sync. Try adding fewer or shorter files.';return false;
  }
  try{localStorage.setItem(key,value);target.version=value;return true}catch{
    target.saveError='Browser storage is full. Free some space and try again.';return false;
  }
}
function nextTopicCode(labs){
  const used=new Set(labs.map(([code])=>code));
  let n=labs.length+1;
  while(used.has('T'+n))n++;
  return 'T'+n;
}
const QF={scope:'',open:false,scanned:false,files:[],name:'',temporary:false,fallback:false,busy:null,msg:''};
let NPQUIZ=null;
const quizFolderSources=new WeakMap();
const quizFolderAllowed=()=>separateQuiz||!quizSetId&&!!PROJ;
const quizFolderScope=()=>JSON.stringify([SY.user?.uid||'local',quizKey()]);
const quizFolderHandleKey=()=>JSON.stringify(['quiz-folder',SY.user?.uid||'local',KEY]);
const quizFolderNameKey=()=> 'rq-quiz-folder-name:'+quizFolderHandleKey();
function quizFolderRecords(key){
  const records=ls.get(key+':folder-imports',[]);
  return Array.isArray(records)?records.filter(r=>typeof r?.path==='string'&&typeof r.version==='string'):[];
}
const quizFolderTargetKey=target=>target.quizId?target.id:'amlq-p-'+target.id;
const quizFolderFromQuiz=target=>!!target&&(!!target.quizId||NPQUIZ?.id===target.id&&NPQUIZ.scope===quizFolderScope());
function quizFolderRemember(target,files){
  const selected=files.map(file=>quizFolderSources.get(file)).filter(Boolean);
  if(!selected.length)return;
  const key=quizFolderTargetKey(target),records=new Map(quizFolderRecords(key).map(item=>[item.path,item]));
  for(const item of selected)records.set(item.path,item);
  ls.set(key+':folder-imports',[...records.values()].slice(-500));
}
function quizFolderShow(){
  if(!quizFolderAllowed()||NPBUSY)return;
  const scope=quizFolderScope();
  if(QF.scope!==scope)Object.assign(QF,{scope,open:false,scanned:false,files:[],name:'',temporary:false,fallback:false,busy:null,msg:''});
  QF.open=true;home();
}
function quizFolderHTML(){
  if(!quizFolderAllowed()||!QF.open||QF.scope!==quizFolderScope())return '';
  const name=QF.name||ls.get(quizFolderNameKey(),'')||PROJ?.folderName||'';
  const records=new Map(quizFolderRecords(quizKey()).map(record=>[record.path,record]));
  const disabled=QF.busy?' disabled':'';
  return `<section class="quiz-folder lf-panel" aria-label="Add questions from a folder">
    <input id="quiz-source-dir" type="file" webkitdirectory multiple hidden>
    <div class="row quiz-folder-head">
      <div style="min-width:0;flex:1">
        <b>${QF.scanned?`Import from ${esc(QF.name||'folder')} (${QF.files.length})`:'Import questions'}</b>
        <span class="mut" style="display:block;font-size:12px">${esc(currentQuizSet()?.name||baseQuizName())}${name?` · ${QF.temporary?'Folder: ':'Linked: '}${esc(name)}`:''}</span>
      </div>
      <button type="button" class="chip ov-ic" data-a="quiz-folder-close" aria-label="Close" title="Close"${disabled}>✕</button>
    </div>
    <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
      ${onTablet()?'':`<button type="button" class="btn alt" data-a="${name?'quiz-folder-scan':'quiz-folder-pick'}"${disabled} style="min-height:34px;padding:5px 12px;font-size:13px">${ic(name?'refresh':'folder')} ${name?'Scan folder':'Link folder'}</button>`}
      <button type="button" class="chip" data-a="quiz-upload-form"${disabled} style="min-height:34px;padding:5px 12px;font-size:13px">Upload files</button>
      ${name&&!onTablet()?`<button type="button" class="chip" data-a="quiz-folder-pick"${disabled} title="Change linked folder" style="min-height:34px;padding:5px 10px;font-size:12.5px;border-color:transparent;background:transparent;color:var(--mut)">Change folder</button>`:''}
      ${QF.files.length?`<button type="button" class="btn" data-a="quiz-folder-use"${disabled} style="min-height:34px;padding:5px 13px;font-size:13px;margin-left:auto">Import selected</button>`:''}
    </div>
    ${QF.msg?`<p class="mut" role="status">${esc(QF.msg)}</p>`:''}
    ${QF.fallback?'<label class="chip" for="quiz-source-dir">Select folder instead</label>':''}
    ${QF.files.length?`<div class="lf-checklist">${QF.files.map((f,i)=>{
      const record=records.get(f.source.path),same=record&&record.version===f.source.version;
      const match=LABS.some(([,label])=>label.toLowerCase()===f.file.name.replace(/\.[^.]+$/,'').slice(0,60).toLowerCase());
      const status=same?'imported':record?'updated':match?'topic exists':'new';
      const selected=f.checked??(!same&&(!match||!!record));
      return `<label class="lf-chk"><input type="checkbox" data-quiz-folder-file="${i}"${selected?' checked':''}${disabled}><span title="${esc(f.rel)}">${esc(f.rel)}</span><small>${status}</small></label>`;
    }).join('')}</div>`:!QF.msg?`<p class="mut" style="font-size:12.5px">${QF.scanned?'This folder has no supported files.':onTablet()?'Upload notes or slides to make questions.':'Scan your linked folder or upload notes/slides to generate questions.'}</p>`:''}
  </section>`;
}
function quizFolderList(name,entries){
  const files=entries.filter(({file,rel})=>NPEXT.test(file.name)&&!/(^|\/)(\.[^/]+|__pycache__|node_modules)(\/|$)/.test(rel))
    .sort((a,b)=>a.rel.localeCompare(b.rel,undefined,{numeric:true})).slice(0,120);
  return files.map(({file,rel})=>({file,rel,source:{path:name+'/'+rel,version:file.size+':'+file.lastModified}}));
}
function quizFolderUseInput(input){
  const files=[...(input.files||[])];input.value='';
  if(!files.length||VIEW!=='home'||!QF.open||QF.scope!==quizFolderScope())return;
  const name=files[0].webkitRelativePath.split('/')[0]||'Selected folder';
  Object.assign(QF,{name,temporary:true,fallback:false,scanned:true,files:quizFolderList(name,files.map(file=>({file,rel:file.webkitRelativePath.split('/').slice(1).join('/')||file.name}))),msg:'Folder available in this tab.'});
  home();
}
async function quizFolderPick(pick){
  if(!QF.open||QF.busy||QF.scope!==quizFolderScope())return;
  const input=app.querySelector('#quiz-source-dir');
  if(typeof window.showDirectoryPicker!=='function'){input?.click();return}
  const scope=QF.scope,job={},handleKey=quizFolderHandleKey(),nameKey=quizFolderNameKey();
  const current=()=>QF.busy===job&&QF.scope===scope&&quizFolderScope()===scope&&VIEW==='home';
  QF.busy=job;
  try{
    let dir=pick?await window.showDirectoryPicker({mode:'read',id:'lockinlah-quiz-folder'}):await lfGetHandle(handleKey);
    if(!pick&&!dir)dir=await lfResolveProjectDir(tkPid());
    if(!current())return;
    if(!dir||!pick&&!await lfEnsurePerm(dir)){
      QF.msg='Use the folder button to choose a quiz folder and grant access.';return;
    }
    if(!current())return;
    QF.msg=`Reading “${dir.name}”…`;home();
    const entries=await lfCollectFiles(dir,NPEXT,'',0,[],true);
    const read=await Promise.allSettled(entries.map(async entry=>({rel:entry.rel,file:await entry.handle.getFile()})));
    if(!current())return;
    Object.assign(QF,{name:dir.name,temporary:false,fallback:false,scanned:true,files:quizFolderList(dir.name,read.filter(item=>item.status==='fulfilled').map(item=>item.value)),
      msg:read.some(item=>item.status==='rejected')?'Some files could not be opened.':''});
    ls.set(nameKey,dir.name);void lfSaveHandle(handleKey,dir);
  }catch(error){
    if(current()&&error?.name!=='AbortError'){QF.msg='Could not open the linked folder. Try Select folder instead or choose individual files.';QF.fallback=!!input&&'webkitdirectory' in input}
  }finally{
    if(QF.busy===job){const redraw=current();QF.busy=null;if(redraw)home()}
  }
}
function quizFolderImport(){
  if(QF.busy||!QF.open||QF.scope!==quizFolderScope())return;
  const selected=[...app.querySelectorAll('[data-quiz-folder-file]:checked')].map(input=>QF.files[Number(input.dataset.quizFolderFile)]);
  if(!selected.length){QF.msg='Select at least one file to import.';home();return}
  for(const entry of selected){quizFolderSources.set(entry.file,entry.source);delete entry.checked}
  openQuizUpload(selected.map(entry=>entry.file));
}
function openQuizUpload(files=[]){
  if(!quizFolderAllowed()||NPBUSY)return;
  NPT=separateQuiz?quizKey():PROJ.id;NPQUIZ={id:NPT,scope:quizFolderScope()};
  NPFORM=false;MAN=null;EDP=null;NPMSG='';NPSEL=files;NPFOCUS='';NPRETRY=false;
  projects();window.scrollTo(0,0);
}
function finishQuizUpload(target,message){
  NPMSG=message;
  if(VIEW!=='proj'||NPT!==target.id||!quizFolderFromQuiz(target)||target.quizId&&KEY!==target.projectKey)return;
  NPT=null;NPQUIZ=null;NPFORM=false;MAN=null;NPSEL=[];NPRETRY=false;
  if(!useQuizSet(target.quizId||''))return home();
  STARTMSG=message;
  home();window.scrollTo(0,0);
}
function projects(){
  VIEW='proj';RV=null;
  const tgt=studyTarget(NPT);
  /* each project card says plainly what it has: Quiz, Tracker and the next date on its Timeline */
  let TKD=null;if(trackerUser()){try{TKD=tkLoad()}catch(e){}}
  const parts=id=>{
    const trk=TKD?TKD.people.filter(x=>x.proj===id):null,left=trk?trk.reduce((n,x)=>n+x.todo.filter(t=>!t.done).length,0):0;
    const ev=(a=>Array.isArray(a)?a:[])(ls.get('amlq-timeline:'+id,[])).filter(e=>e&&ovValidDate(e.date)&&ovIn(e.date)>=0).sort((a,b)=>a.date.localeCompare(b.date))[0];
    const row=(on,ico,t)=>`<div class="pj-row${on?'':' off'}">${ic(ico)}<span title="${esc(t)}">${esc(t)}</span></div>`;
    const quiz=ovQuizSummary([{id}]);
    const qTxt=quiz.next?`${quiz.next.name} · ${quizDateLabel(quiz.next.date)}`
      :quiz.t?`${quiz.t} questions`
      :quiz.active?'Quiz ready to set up':quiz.past?`Past quizzes (${quiz.past})`:'No quiz';
    const tTxt=trk==null?'':trk.length?(left?`${left} to do`:'All done'):'No tracker';
    const eTxt=ev?`${ev.title} · ${ovWhen(ovIn(ev.date)).toLowerCase()}`:'No upcoming';
    return `<div class="pj-meta">${row(!!quiz.active,'book',qTxt)}${trk?row(trk.length,'clipboard',tTxt):''}${row(!!ev,'calendar',eTxt)}</div>`};
  const card=(id,name,custom)=>{const cur=(PROJ?PROJ.id:'aml')===id;return `<div class="card pj-card${cur?' cur':''}"${NEW_DESIGN?` style="${ndBook(id,name)}"`:''}><div class="pj-head"><b title="${esc(name)}">${esc(name)}${NEW_DESIGN&&cur?' <span class="tag">Open now</span>':''}</b><details class="xio"><summary class="chip" aria-label="More for ${esc(name)}">⋯</summary><div class="pf-menu" role="menu"><button role="menuitem" data-edit="${id}">✏️ Edit</button><button role="menuitem" data-a="lf-link-one" data-v="${esc(id)}">📁 Link folder</button><button role="menuitem" data-dl="${id}">📤 Download</button>${custom?`<button role="menuitem" data-del="${id}">🗑️ Delete</button>`:''}</div></details></div>${!NEW_DESIGN&&cur?'<div style="margin:-4px 0 4px"><span class="tag">Open now</span></div>':''}${parts(id)}${custom&&DELP===id?`<div class="row" style="gap:4px"><button class="chip" data-delyes="${id}">Delete</button><button class="chip" data-a="delno">Cancel</button></div>`:cur?`<button class="btn alt pj-open" data-a="overview">Open</button>`:`<button class="btn alt pj-open" data-open="${id}">Open</button>`}</div>`};
  let h;
  if(EDP&&!(NPFORM||tgt||MAN)){
    const p=edProj(EDP),built=EDP==='aml';
    if(p){
      const topic=([c,n])=>{const k=p.qs.filter(q=>q.l===c).length;return `<div class="ed-topic"><b>${esc(c)}</b><input type="text" data-tn="${esc(c)}" maxlength="80" value="${esc(n)}" aria-label="Topic ${esc(c)} name"><span class="mut">${k} question${k===1?'':'s'}</span>${built?'':EDDEL===c?`<span class="ed-sure"><button class="chip" data-tdy="${esc(c)}">Yes, delete topic</button><button class="chip" data-a="tdn">Cancel</button></span>`:`<button class="chip ed-del" data-td="${esc(c)}" title="Delete topic" aria-label="Delete ${esc(n)}">${ic('trash')}</button>`}</div>`};
      /* trackers that belong to this project (signed-in only); editing opens the Tracker page's own edit form */
      let trks=null;if(trackerUser()){try{trks=tkLoad().people.filter(x=>x.proj===p.id)}catch(e){trks=[]}}
      const isOpen=(PROJ?PROJ.id:'aml')===p.id;
      const trkHTML=trks==null?'<p class="mut">Sign in to use the Tracker.</p>'
        :trks.length?`<ul class="ed-trk">${trks.map(x=>{const left=(x.todo||[]).filter(t=>!t.done).length,steps=(x.steps||[]).length;return `<li><div><b>${esc(x.name)}</b><span class="mut">${steps} step${steps===1?'':'s'} · ${left} to do${x.repo?' · 🔗 '+esc(x.repo):''}</span></div>${isOpen?`<button class="chip" data-a="ed-tk" data-v="${esc(x.id)}">✏️ Edit</button>`:''}</li>`}).join('')}</ul>${isOpen?'':'<p class="mut">Open this project to edit its tracker.</p>'}`
        :`<p class="mut">No tracker yet.</p>${isOpen?'<button class="chip" data-a="tracker-open">Open Tracker</button>':''}`;
      h=`<div class="top" style="justify-content:flex-start;gap:10px;flex-wrap:nowrap"><button class="backbtn" data-a="edback" title="Back to Projects" aria-label="Back to Projects">${ic('chevl')}</button><h2 style="margin:0">Edit project</h2></div><div class="gap"></div>
      <section class="zone">
      <label class="lbl" for="edname" style="display:block;margin-top:0">Project name</label><div class="ed-name"><input type="text" id="edname" maxlength="60" value="${esc(p.name)}"><button class="btn" data-a="edsave">Save name</button></div><p class="mut" id="edmsg" role="status">${esc(EDMSG)}</p></section>
      <div class="gap"></div>
      <details class="zone ed-sec" open><summary><h3>Quiz</h3><span class="mut">${p.labs.length} topic${p.labs.length===1?'':'s'} · ${p.qs.length} questions</span></summary>
      ${p.labs.map(topic).join('')}
      ${built?`<p class="mut" style="margin-top:6px">This is the built-in quiz: you can rename its topics. To delete topics or add files, <button class="linkbtn" data-a="edcopy">make an editable copy</button>.</p>`:`<div class="row" style="margin-top:6px"><button class="chip" data-addto="${p.id}">+ Add files (new topics)</button></div>`}
      <div class="gap"></div><div class="row"><button class="btn" data-a="edsave-quiz">Save topics</button></div><p class="mut" role="status">${esc(EDQMSG)}</p></details>
      <div class="gap"></div>
      <details class="zone ed-sec" open><summary><h3>Tracker</h3><span class="mut">${trks==null?'sign in':trks.length?trks.length+' tracker'+(trks.length===1?'':'s'):'none yet'}</span></summary>${trkHTML}</details>`;
      app.innerHTML=h;return;
    }
    EDP=null;
  }
  if(!(NPFORM||tgt||MAN)){
    const lfSubHTML=LF.projPanel?`<div class="lf-panel"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${LF.projSubs.length?`Choose folders from ${esc(LF.projName||'linked folder')} (${LF.projSubs.length})`:`${esc(LF.projName||'This folder')} has no folders inside`}</b><div class="row" style="gap:6px">${LF.projSubs.length?'<button type="button" class="btn" style="min-height:32px;padding:4px 12px;font-size:12.5px" data-a="lf-create-projs">Create selected</button>':''}<button type="button" class="chip" data-a="lf-proj-close">Close</button></div></div>${LF.projSubs.length?`<div class="lf-checklist">${LF.projSubs.map(s=>{const has=PROJS.some(p=>p.name.toLowerCase()===s.name.toLowerCase())||(s.name.toUpperCase()==='AML'&&AMLON);return `<label class="lf-chk"><input type="checkbox" data-lf-sub="${esc(s.name)}"${has?'':' checked'}><span title="${esc(s.name)}">${esc(s.name)}</span><small>${has?'exists':'new'}</small></label>`}).join('')}</div>`:`<p class="mut" style="margin:0;font-size:12.5px">Each folder inside becomes one project. Pick the folder one level up, or use this folder as a single project.</p>${LF.projDir?`<div><button type="button" class="btn alt" style="min-height:34px;padding:4px 12px;font-size:12.5px" data-a="lf-one-proj">Make one project from “${esc(LF.projName)}”</button></div>`:''}`}</div>`:'';
    h=`<div class="top"><button class="backbtn" data-a="overview" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2 style="margin:0">${rvOn()?'Projects':'📁 '+esc(uiLbl('project'))}</h2><div class="row" style="margin-left:auto"><button class="btn alt ov-hico" data-a="obs-open" title="Obsidian notes" aria-label="Obsidian notes">${ic('obsidian')}</button><button class="btn ov-hico" data-a="npnew" title="New project" aria-label="New project">＋</button></div></div><input type="file" id="lf-proj-fallback" webkitdirectory multiple hidden><p class="mut" id="impmsg" style="margin:8px 0 0">${esc(IMPMSG||LF.msg)}</p><div class="gap"></div>
    ${onTablet()?'':`<div class="lf-bar"><div class="lf-bar-info"><b>${LF.projName?`Linked Project folder: ${esc(LF.projName)}`:'Project folder'}</b>${lfDefault(LF_DEF_PROJ_PATH,'lf-copy-proj').tx||(LF.projName?'':'<span class="mut" style="font-size:13px">Pick a folder with one subfolder for each module.</span>')}</div><div class="lf-bar-acts">${lfDefault(LF_DEF_PROJ_PATH,'lf-copy-proj').bt}${LF.projName?`<button type="button" class="chip ov-ic" data-a="lf-reopen-projs" title="Sync project subfolders" aria-label="Sync project subfolders">${ic('refresh')}</button>`:''}<button type="button" class="btn alt ov-hico" data-a="lf-pick-projs" title="${LF.projName?'Change Project folder':'Link Project folder'}" aria-label="${LF.projName?'Change Project folder':'Link Project folder'}">${ic('folder')}</button></div></div>`}
    ${lfSubHTML}<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px"><h2 style="font-size:22px;margin:0">My projects</h2><button type="button" class="chip ov-ic" data-a="ov-order" title="Change display order" aria-label="Change display order">${ic('sort')}</button></div><div class="pj-grid">`;LF.msg='';
    const orderedCards=ovSortProjects([...(AMLON?[{id:'aml',name:AML_NAME(),custom:false}]:[]),...PROJS.map(p=>({id:p.id,name:p.name,custom:true}))]);
    orderedCards.forEach(c=>{h+=card(c.id,c.name,c.custom)});
    if(!PROJS.length)h+=NEW_DESIGN?`<div class="d2-none"><h3>No projects of your own yet</h3><p class="mut">Make one from your notes or slides, or load one a friend sent you.</p><div class="row"><button type="button" class="btn" data-a="npnew">New project</button><button type="button" class="btn alt" data-a="imp">Import file</button></div><input type="file" id="impfile" accept=".json,.pdf,.docx,.pptx,.html,.htm,.ipynb,.txt,.md,.py,.csv,.doc,.ppt" hidden></div>`:`<p class="mut">No projects of your own yet. Press <b>+ New project</b> to make one from your notes or slides, or <b>Import file</b> on the Quiz page to load one a friend sent you.</p>`;
    h+=`</div>`;
    if(SHARED&&SHARED.length){
      h+=`<div class="gap"></div><h2 style="font-size:22px;margin-bottom:4px">Shared projects</h2><p class="mut" style="margin:0 0 12px">Ready-made projects anyone can add.</p><div class="plist">`;
      SHARED.forEach(s=>{const have=PROJS.find(p=>p.shared===s.file);h+=`<div class="card"><div class="top"><div><b>${esc(s.name||s.file)}</b><div class="mut">${esc(s.description||'')}</div></div><div class="row">${have?((PROJ&&PROJ.id===have.id)?'<span class="tag">Open now</span>':`<button class="btn" data-open="${have.id}">Open</button>`):`<button class="btn" data-shadd="${esc(s.file)}">Add</button>`}</div></div></div>`});
      h+=`</div>`;
    }
    app.innerHTML=h;return;
  }
  const npBack=quizFolderFromQuiz(tgt)?'Back to Quiz':'Back to Projects';
  h=`<div class="top" style="justify-content:flex-start;gap:10px;flex-wrap:nowrap"><button class="backbtn" data-a="${MAN?'manback':'npcancel'}" title="${MAN?'Back to step 1':npBack}" aria-label="${MAN?'Back to step 1':npBack}">${ic('chevl')}</button><h2 style="margin:0">${tgt?'Add files':'New project'}</h2></div><div class="gap"></div><section class="zone">${tgt?.quizId?`<p class="quiz-set-context">${esc(PNAME)}</p>`:''}${tgt?`<h3 style="margin-bottom:6px">To ${esc(tgt.name)}</h3>`:''}`;
  if(MAN){
    const last=MAN.part>=MAN.srcs.length-1;
    h+=`<p style="margin:0 0 4px"><b>Step 2 of 2: get the questions from your AI</b></p><p class="mut" style="margin:0 0 12px">${MAN.srcs.length>1?`File ${MAN.part+1} of ${MAN.srcs.length}: `:'File: '}<b>${esc(MAN.srcs[MAN.part].name)}</b>${MAN.warn.length?'<br>'+esc(MAN.warn.join(' ')):''}</p>
    ${MAN.srcs.length>1?`<div class="man-steps" aria-hidden="true">${MAN.srcs.map((_,i)=>`<i class="${i<MAN.part?'done':i===MAN.part?'now':''}"></i>`).join('')}</div>`:''}
    <ol class="man-do">
      <li><b>Copy the prompt</b><p class="mut">It holds your notes and what to ask for.</p><div class="row"><button class="btn" data-a="mancopy">Copy prompt</button><span class="mut" id="mancopied" role="status"></span></div>
        <details><summary class="mut">See the prompt (${Math.round(MAN.prompt.length/1000)}k characters)</summary><textarea id="manprompt" readonly style="min-height:140px;margin-top:8px">${esc(MAN.prompt)}</textarea></details></li>
      <li><b>Paste it into an AI and send</b><p class="mut">Any of these works. It opens in a new tab.</p><div class="row"><a class="chip" href="https://claude.ai/new" target="_blank" rel="noopener">Claude</a><a class="chip" href="https://chatgpt.com/" target="_blank" rel="noopener">ChatGPT</a><a class="chip" href="https://gemini.google.com/app" target="_blank" rel="noopener">Gemini</a></div></li>
      <li><label for="manreply"><b>Paste the reply here</b></label><p class="mut">Wait for the AI to finish, then press the copy button on its code block.</p><textarea id="manreply" spellcheck="false" placeholder="Paste the whole reply"></textarea>
        <div class="row" style="margin-top:10px"><button class="btn" data-a="manadd">${last?'Add questions and finish':'Add questions, then next file'}</button>${MAN.srcs.length>1?'<button class="chip" data-a="manskip">Skip this file</button>':''}${MAN.added?'<button class="chip" data-a="manback">Stop here</button>':''}</div></li>
    </ol>
    <p class="mut" id="npmsg" style="white-space:pre-line">${esc(NPMSG)}</p><div id="npwait">${waitHTML()}</div></section>`;
    app.innerHTML=h;return;
  }
  if(!tgt&&!NPSEL.length){
    h+=`<label class="lbl" for="npname" style="display:block;margin-top:0">Project name</label><input type="text" id="npname" placeholder="e.g. Data Structures Test 1" maxlength="60" value="${esc(NPNAME)}" autofocus><div class="gap"></div><div class="row"><button type="button" class="btn" data-a="npgo" ${NPBUSY?'disabled':''}>${NPBUSY?'Working…':'Create project'}</button><button type="button" class="btn alt" data-a="npcancel">Cancel</button></div><p class="mut" id="npmsg" style="white-space:pre-line">${esc(NPMSG)}</p></section>`;
    app.innerHTML=h;
    app.querySelector('#npname')?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();createProj()}});
    return;
  }
  const method=projectMethod();
  if(!tgt)h+=`<label class="lbl" for="npname" style="display:block;margin-top:0">Project name</label><input type="text" id="npname" placeholder="e.g. Data Structures Test 1" maxlength="60" value="${esc(NPNAME)}">`;
  h+=`<label class="lbl" style="display:block">Notes or slides ${tgt?'':'<span class="mut" style="font-weight:400">(you can add them later)</span>'}</label><div class="drop" id="npdrop"><div class="row" style="justify-content:center;gap:8px"><label class="btn alt" for="npfiles" style="cursor:pointer">＋ Add files</label><label class="btn alt" for="npdir" style="cursor:pointer">＋ Add a folder</label></div>
    <p class="mut" style="margin:8px 0 0;font-size:12.5px">or drop files here · PDF, Word, PowerPoint, photos, text or code</p>
    <input type="file" id="npfiles" multiple accept=".pdf,.docx,.pptx,.html,.htm,.ipynb,.txt,.md,.py,.csv,.json,.jpg,.jpeg,.png,.webp,.heic,.heif" hidden><input type="file" id="npdir" webkitdirectory multiple hidden>
    <div class="np-files" id="npcnt">${npListHTML()}</div></div>
  <p class="mut" id="np-method-note" style="margin:8px 0 0">${projectMethodNote()}</p>
  <p class="mut" id="np-privacy" style="margin:6px 0 12px;font-size:12.5px">🔒 ${npPrivacy()}</p>
  ${pfGuide(tgt)}
  <div class="gap"></div><div class="row"><button class="btn" data-a="npgo" ${NPBUSY?'disabled':''}>${NPBUSY?'Working…':NPRETRY&&NPSEL.length?'Retry failed files':projectSubmitLabel(tgt)}</button>${NPRETRY&&method==='built-in'?'<button class="btn alt" data-a="np-method" data-v="manual">Use your own AI instead</button>':''}${NPRETRY&&tgt&&!tgt.quizId?`<button class="btn alt" data-open="${esc(tgt.id)}">Open project</button>`:''}${tgt?'<button class="btn alt" data-a="npcancel">Cancel</button>':''}</div>
  <p class="mut" id="npmsg" style="white-space:pre-line">${esc(NPMSG)}</p><div id="npwait">${waitHTML()}</div></section>`;
  app.innerHTML=h;
}
const NPEXT=/\.(pdf|docx|pptx|html?|ipynb|txt|md|py|csv|json|jpe?g|png|webp|heic|heif)$/i;
let NPNAME='',NPFOCUS='',NPRETRY=false;
const npPrivacy=()=>projectMethod()==='manual'?'Your files are read in this browser. Nothing is sent anywhere until you paste the prompt into your AI yourself.':`Your files are read in this browser and sent only to ${AINAME}${SAMPLE?.prov?' with your own key':''}${provNow()==='lmstudio'&&provChain()[0]?' (or to '+PROVS[provChain()[0]].name+' when LM Studio is off)':''} to write questions. Other students can't see your projects.`;
function npPicked(){return NPSEL.slice()}
