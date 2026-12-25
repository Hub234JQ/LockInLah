/* Modals: Create Note/File/Folder, Rename, Move, Delete, Upload */
function fxClosePop(){document.getElementById('fx-pop-bd')?.remove()}
function fxOpenCreateModal(kind='note',defaultDir=''){
  fxClosePop();
  const isLocal=FX.src?.kind==='handle';
  let curKind=isLocal?kind:'note';
  const dirs=['',...FX.allItems.filter(it=>it.dir).map(it=>it.path)].slice(0,200);
  const bd=document.createElement('div');bd.id='fx-pop-bd';bd.className='ov-mbd';
  let tpl='blank';
  const render=()=>{
    const title=curKind==='dir'?'New Folder':curKind==='file'?'New File':'New Markdown Note';
    bd.innerHTML=`<div class="ov-mcard" role="dialog" aria-modal="true" style="max-width:440px">
      <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0">${title}</h3><button type="button" class="ov-mx" id="fx-pop-x" aria-label="Close">✕</button></div>
      ${isLocal?`<div class="tt-seg" style="margin-bottom:10px" role="group">
        <button type="button" class="${curKind==='note'?'on':''}" data-fxck="note">Note (.md)</button>
        <button type="button" class="${curKind==='file'?'on':''}" data-fxck="file">Any file</button>
        <button type="button" class="${curKind==='dir'?'on':''}" data-fxck="dir">Folder</button>
      </div>`:''}
      <div style="display:grid;gap:10px">
        <label class="field">Location<select id="fx-c-dir">${dirs.map(d=>`<option value="${esc(d)}"${d===defaultDir?' selected':''}>${esc(d||'Root ('+(FX.name||'Folder')+')')}</option>`).join('')}</select></label>
        <label class="field">${curKind==='dir'?'Folder name':'File name'}<input id="fx-c-name" type="text" placeholder="${curKind==='dir'?'e.g. Week 9':curKind==='file'?'e.g. script.py, notes.txt, data.json':'e.g. Lecture 5 Notes'}" autocomplete="off"></label>
        ${curKind==='note'?`<div class="row" style="gap:6px;flex-wrap:wrap"><span class="mut" style="font-size:12px">Template:</span>
          <button type="button" class="chip${tpl==='blank'?' on':''}" data-fxtpl="blank">Blank</button>
          <button type="button" class="chip${tpl==='guide'?' on':''}" data-fxtpl="guide">Study Guide</button>
          <button type="button" class="chip${tpl==='reminder'?' on':''}" data-fxtpl="reminder">Reminder</button>
        </div>`:''}
      </div>
      <div class="row" style="justify-content:flex-end;gap:8px;margin-top:14px"><button type="button" class="btn alt" id="fx-pop-c">Cancel</button><button type="button" class="btn" id="fx-pop-ok">Create</button></div>
    </div>`;
    bd.querySelectorAll('[data-fxck]').forEach(b=>b.onclick=()=>{curKind=b.dataset.fxck;render()});
    bd.querySelectorAll('[data-fxtpl]').forEach(b=>b.onclick=()=>{tpl=b.dataset.fxtpl;bd.querySelectorAll('[data-fxtpl]').forEach(x=>x.classList.toggle('on',x===b))});
    bd.querySelector('#fx-pop-x').onclick=()=>bd.remove();
    bd.querySelector('#fx-pop-c').onclick=()=>bd.remove();
    const run=async()=>{
      const dir=bd.querySelector('#fx-c-dir').value,raw=fxCleanSeg(bd.querySelector('#fx-c-name').value);
      if(!raw)return;
      const nm=curKind==='note'&&!/\.(md|markdown)$/i.test(raw)?raw+'.md':raw;
      const full=dir?dir+'/'+nm:nm;
      bd.remove();
      try{
        if(curKind==='dir'){
          await FX.src.mkdir(full);
          FX.open.add(dir);FX.open.add(full);FX.kids.delete(dir);FX.kids.delete(full);
          await fxBuildIndex();FX.msg=`Created folder "${full}".`;fxDraw();
        }else{
          const init=curKind==='note'?obsTemplateText(tpl,nm.replace(/\.md$/i,'')):'';
          await FX.src.write(full,init);
          if(fxIsMd(full)&&obsCloudReady()&&FX.src.kind==='handle'){
            FX.cloudNotes.set(full,{path:full,modified:Date.now(),size:init.length,pending:false});
            fxPushObsidianDelta([{path:full,text:init,modified:Date.now(),size:init.length,pending:false}],[]).catch(()=>{});
          }
          FX.open.add(dir);FX.kids.delete(dir);await fxBuildIndex();
          FX.sel=full;FX.editMode='edit';FX.draft={path:full,text:init,orig:init,dirty:false};
          FX.msg=`Created "${nm}".`;fxDraw();
        }
      }catch(e){FX.msg='Could not create: '+(e?.message||e);fxDraw()}
    };
    bd.querySelector('#fx-pop-ok').onclick=run;
    const inp=bd.querySelector('#fx-c-name');inp.focus();inp.onkeydown=e=>{if(e.key==='Enter')run()};
  };
  bd.onclick=e=>{if(e.target===bd)bd.remove()};
  document.body.append(bd);
  render();
}

function fxOpenRenameModal(path,isDir){
  fxClosePop();
  const oldName=fxBase(path),dir=fxParent(path);
  const bd=document.createElement('div');bd.id='fx-pop-bd';bd.className='ov-mbd';
  bd.innerHTML=`<div class="ov-mcard" role="dialog" aria-modal="true" style="max-width:420px">
    <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0">Rename ${isDir?'folder':'file'}</h3><button type="button" class="ov-mx" id="fx-pop-x">✕</button></div>
    <label class="field">New name<input id="fx-r-name" type="text" value="${esc(oldName)}" autocomplete="off"></label>
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:14px"><button type="button" class="btn alt" id="fx-pop-c">Cancel</button><button type="button" class="btn" id="fx-pop-ok">Rename</button></div>
  </div>`;
  document.body.append(bd);
  const close=()=>bd.remove();bd.onclick=e=>{if(e.target===bd)close()};bd.querySelector('#fx-pop-x').onclick=close;bd.querySelector('#fx-pop-c').onclick=close;
  const run=async()=>{
    const nm=fxCleanSeg(bd.querySelector('#fx-r-name').value);
    if(!nm||nm===oldName){close();return}
    close();
    await fxDoRename(path,dir?dir+'/'+nm:nm,isDir);
  };
  bd.querySelector('#fx-pop-ok').onclick=run;
  const inp=bd.querySelector('#fx-r-name');inp.focus();inp.select();inp.onkeydown=e=>{if(e.key==='Enter')run()};
}

function fxOpenMoveModal(path,isDir){
  fxClosePop();
  const curDir=fxParent(path);
  const dirs=['',...FX.allItems.filter(it=>it.dir&&it.path!==path&&!it.path.startsWith(path+'/')).map(it=>it.path)];
  const bd=document.createElement('div');bd.id='fx-pop-bd';bd.className='ov-mbd';
  bd.innerHTML=`<div class="ov-mcard" role="dialog" aria-modal="true" style="max-width:420px">
    <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0">Move "${esc(fxBase(path))}"</h3><button type="button" class="ov-mx" id="fx-pop-x">✕</button></div>
    <label class="field">Destination folder<select id="fx-m-dir">${dirs.map(d=>`<option value="${esc(d)}"${d===curDir?' selected':''}>${esc(d||'Root ('+(FX.name||'Folder')+')')}</option>`).join('')}</select></label>
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:14px"><button type="button" class="btn alt" id="fx-pop-c">Cancel</button><button type="button" class="btn" id="fx-pop-ok">Move</button></div>
  </div>`;
  document.body.append(bd);
  const close=()=>bd.remove();bd.onclick=e=>{if(e.target===bd)close()};bd.querySelector('#fx-pop-x').onclick=close;bd.querySelector('#fx-pop-c').onclick=close;
  bd.querySelector('#fx-pop-ok').onclick=async()=>{
    const destDir=bd.querySelector('#fx-m-dir').value;close();
    const next=destDir?destDir+'/'+fxBase(path):fxBase(path);
    if(next!==path)await fxDoRename(path,next,isDir);
  };
}

async function fxDoRename(oldPath,newPath,isDir){
  try{
    await FX.src.rename(oldPath,newPath,isDir);
    if(!isDir){
      if(FX.sel===oldPath)FX.sel=newPath;
      if(FX.draft?.path===oldPath)FX.draft.path=newPath;
      FX.tabs=FX.tabs.map(x=>x===oldPath?newPath:x);
      FX.recent=FX.recent.map(x=>x===oldPath?newPath:x);
      if(FX.stars.has(oldPath)){FX.stars.delete(oldPath);FX.stars.add(newPath)}
      if(fxIsMd(oldPath)&&obsCloudReady()&&FX.src.kind==='handle'){
        try{const f=await FX.src.file(newPath),t=await f.text();FX.cloudNotes.delete(oldPath);FX.cloudNotes.set(newPath,{path:newPath,modified:f.lastModified,size:f.size,pending:false});await fxPushObsidianDelta([{path:newPath,text:t,modified:f.lastModified,size:f.size,pending:false}],[oldPath])}catch{}
      }
    }
    fxSavePrefs();FX.kids.clear();await fxBuildIndex();
    FX.msg=`Renamed to "${newPath}".`;fxDraw();
  }catch(e){FX.msg='Could not rename/move: '+(e?.message||e);fxDraw()}
}

function fxConfirmDelete(path,isDir){
  showModal(`Delete ${isDir?'folder':'file'}?`,`"${esc(path)}" will be permanently deleted${isDir?' along with all files inside it':''}.`,'Delete',async()=>{
    try{
      await FX.src.remove(path,isDir);
      if(FX.sel===path||(isDir&&FX.sel.startsWith(path+'/'))){FX.sel='';FX.draft=null}
      FX.tabs=FX.tabs.filter(x=>x!==path&&!(isDir&&x.startsWith(path+'/')));
      FX.recent=FX.recent.filter(x=>x!==path&&!(isDir&&x.startsWith(path+'/')));
      FX.stars.delete(path);
      if(fxIsMd(path)&&obsCloudReady()&&FX.src.kind==='handle'){FX.cloudNotes.delete(path);await fxPushObsidianDelta([],[path]).catch(()=>{})}
      fxSavePrefs();FX.kids.clear();await fxBuildIndex();
      FX.msg=`Deleted "${fxBase(path)}".`;fxDraw();
    }catch(e){FX.msg='Could not delete: '+(e?.message||e);fxDraw()}
  },true);
}

async function fxUploadFiles(fileList,targetDir=''){
  if(FX.src?.kind!=='handle'){FX.msg='Link a local folder on desktop to upload files.';fxDraw();return}
  let count=0;
  try{
    for(const f of fileList){
      const dest=targetDir?targetDir+'/'+f.name:f.name;
      await FX.src.write(dest,f);
      if(fxIsMd(f.name)&&obsCloudReady()&&f.size<=250000){
        const text=await f.text();
        FX.cloudNotes.set(dest,{path:dest,modified:Date.now(),size:f.size,pending:false});
        await fxPushObsidianDelta([{path:dest,text,modified:Date.now(),size:f.size,pending:false}],[]).catch(()=>{});
      }
      count++;
    }
    FX.open.add(targetDir);FX.kids.delete(targetDir);await fxBuildIndex();
    FX.msg=`Added ${count} file${count===1?'':'s'} to ${targetDir||'root'}.`;fxDraw();
  }catch(e){FX.msg='Upload failed: '+(e?.message||e);fxDraw()}
}

const fxCode=t=>String(t).replace(/\r\n?/g,'\n').split('\n').map((l,i)=>`<span class="fx-ln"><i>${i+1}</i>${typeof hlLine==='function'?hlLine(l):esc(l)}</span>`).join('');
/* editing PowerPoint and Word files: only the words change, everything else in the file stays as it was */
const fxOfficeKind=name=>/\.pptx$/i.test(name)?'pptx':'docx',fxOfficeZip=async f=>{if(!JSZIP)JSZIP=(await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm')).default;return JSZIP.loadAsync(f)};
async function fxStartOffice(path,name,f){
  const el=document.querySelector('#fx-view .ofv-deck,#fx-view .wd-page'),draft=FX.draft;if(!el)return;
  const kind=fxOfficeKind(name),docs=await OFFICE.readParts(el,kind,await fxOfficeZip(f));if(FX.draft!==draft||!el.isConnected)return;
  const n=OFFICE.startEdit(el,kind,docs,()=>{draft.dirty=true;const sb=document.getElementById('fx-save');if(sb){sb.textContent='Save •';sb.classList.add('pri')}});
  document.querySelector('#fx-view .fx-vbar')?.insertAdjacentHTML('afterend',`<p class="ofv-tip">${n?'Click any text to change it. <b>Save</b> writes to the file on your computer.':'No text to edit in this file.'}</p>`);
}
async function fxSaveOffice(quiet=false){
  const d=FX.draft,el=document.querySelector('#fx-view .ofv-deck,#fx-view .wd-page');if(!d?.office||!d.dirty||!el)return true;
  if(d.saving)return false;d.saving=true;
  const sb=document.getElementById('fx-save');if(sb)sb.textContent='Saving…';
  try{
    const f=await FX.src.file(d.path);
    if(f.lastModified!==d.office.at)throw new Error('this file was changed in another app after you opened it. Copy your new text, then open the file again.');
    const before=await f.arrayBuffer(),out=await OFFICE.saveEdit(el,fxOfficeKind(d.path),await fxOfficeZip(before));
    if(out.changes){FX.officeOrig??=new Map();if(!FX.officeOrig.has(d.path))FX.officeOrig.set(d.path,before);await FX.src.write(d.path,out.blob)}
    d.dirty=false;
    if(!quiet&&FX.sel===d.path){
      const scr=[...document.querySelectorAll('#fx-view,.fx-main')].map(x=>[x,x.scrollTop]),y=scrollY;await fxShow(d.path,false);for(const [x,t] of scr)x.scrollTop=t;scrollTo(0,y);
      const b=document.getElementById('fx-save');if(b){b.textContent='Saved ✓'}
    }
    return true;
  }catch(e){
    const open=/NoModificationAllowed|InvalidState|NotReadable/.test(e?.name||'');if(sb)sb.textContent='Save •';
    showModal('Not saved',open?'The file is open in another app. Close it in PowerPoint or Word, then press Save again. Your text is still here.':'Could not save: '+(e?.message||e),'OK',()=>{});
    return false;
  }finally{d.saving=false}
}
async function fxRevertOffice(path){
  const was=FX.officeOrig?.get(path);if(!was)return;
  try{await FX.src.write(path,new Blob([was]));FX.officeOrig.delete(path);FX.draft=null;fxShow(path,false)}catch(e){showModal('Not reverted','Close the file in PowerPoint or Word, then try again. '+(e?.message||''),'OK',()=>{})}
}
addEventListener('beforeunload',e=>{if(FX.draft?.dirty){fxAutoSave(true);e.preventDefault()}});
async function fxOffice(f,name){
  if(!JSZIP)JSZIP=(await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm')).default;
  const zip=await JSZIP.loadAsync(f),xml=async p=>{const e=zip.file(p);return e?new DOMParser().parseFromString(await e.async('text'),'application/xml'):null};
  const txt=(doc,tag)=>[...doc.getElementsByTagName(tag)].map(n=>n.textContent).join('');
  if(/\.pptx$/i.test(name)){const w=await OFFICE.slidesHTML(zip);FX.officeUrls=w.urls;return w.html}
  if(/\.docx$/i.test(name)&&window.STUDY){
    const w=await STUDY.wordHTML(zip);FX.officeUrls=w.urls;
    return `<div class="wd-wrap">${w.html}</div>`;
  }
  if(/\.docx$/i.test(name)){const d=await xml('word/document.xml');const ps=[...d.getElementsByTagName('w:p')].map(p=>txt(p,'w:t'));return `<div class="fx-md">${ps.map(p=>p.trim()?`<p>${esc(p)}</p>`:'').join('')||'<p class="mut">(no text)</p>'}</div>`}
  /* Multi-sheet Excel (.xlsx) */
  const wb=await xml('xl/workbook.xml'),ss=await xml('xl/sharedStrings.xml');
  const strs=ss?[...ss.getElementsByTagName('si')].map(s=>txt(s,'t')):[];
  const sheetNames=wb?[...wb.getElementsByTagName('sheet')].map(s=>s.getAttribute('name')||'Sheet'):['Sheet 1'];
  const sheetFiles=Object.keys(zip.files).filter(k=>/^xl\/worksheets\/sheet\d+\.xml$/i.test(k)).sort((a,b)=>+a.match(/\d+/)[0]-+b.match(/\d+/)[0]);
  if(!sheetFiles.length)return '<p class="mut">No sheet found.</p>';
  const idx=Math.min(FX.xlsxSheet||0,sheetFiles.length-1);
  const sh=await xml(sheetFiles[idx]);
  const rows=[...sh.getElementsByTagName('row')].slice(0,300).map(r=>[...r.getElementsByTagName('c')].map(c=>{const v=c.getElementsByTagName('v')[0]?.textContent??txt(c,'t');return c.getAttribute('t')==='s'?strs[+v]??'':v}));
  const tabs=sheetFiles.length>1?`<div class="fx-sheets">${sheetFiles.map((_,i)=>`<button type="button" class="fx-chip${i===idx?' on':''}" data-fx-sh="${i}">${esc(sheetNames[i]||('Sheet '+(i+1)))}</button>`).join('')}</div>`:'';
  return tabs+`<p class="mut" style="margin:0 0 8px">${esc(sheetNames[idx]||'Sheet 1')}${rows.length>=300?' (first 300 rows)':''}</p><div style="overflow:auto"><table class="fx-tbl">${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
}

async function fxAction(a,b){
  if(a==='fx-office-revert')return showModal('Revert to original?','This puts the file back to how it was before your first edit here.','Revert',()=>fxRevertOffice(b.dataset.v));
  if(FX.draft?.office&&FX.draft.dirty&&/^fx-(tab|file|crumb|close|tab-x|ren-file|move-file|cloud|pick)/.test(a)&&!await fxSaveOffice(true))return;
  if(a==='fx-pick')return fxPick();
  if(a==='fx-regrant'){
    const h=FX.need;
    try{
      const p=await h.requestPermission({mode:'readwrite'}).catch(()=>h.requestPermission({mode:'read'}));
      if(p==='granted'){FX.src=fxHandleSrc(h);FX.mode='local';FX.need=false;FX.kids.clear();await fxKids('');fxBuildIndex().then(()=>{if(VIEW==='files')fxRefreshTree()})}
    }catch{}
    return fxDraw();
  }
  if(a==='fx-switch-cloud'){
    await fxLoadCloudMeta();
    FX.src=fxCloudSrc();FX.mode='cloud';FX.need=false;FX.kids.clear();FX.allItems=[];FX.sel='';FX.draft=null;
    if(!FX.name)FX.name='Cloud Vault';
    await fxKids('');await fxBuildIndex();FX.msg='Switched to Cloud & Mobile view.';return fxDraw();
  }
  if(a==='fx-sync')return fxSyncToCloud();
  if(a==='fx-refresh'){FX.kids.clear();await fxKids('');for(const p of FX.open)if(p)await fxKids(p);await fxBuildIndex();return fxDraw()}
  if(a==='fx-col-all'){FX.open=new Set(['']);return fxRefreshTree()}
  if(a==='fx-toggle-side'){FX.sideOff=!FX.sideOff;return fxDraw()}
  if(a==='fx-toggle-mob'){FX.mobHide=!FX.mobHide;return fxDraw()}
  if(a==='fx-new-note')return fxOpenCreateModal('note',fxParent(FX.sel));
  if(a==='fx-new-dir')return fxOpenCreateModal('dir',fxParent(FX.sel));
  if(a==='fx-upload')return document.getElementById('fx-up-in')?.click();
  const p=b?.dataset?.v??'';
  if(a==='fx-find-open'){fxOpenFind();return}
  if(a==='fx-undo'){return fxStepHist(-1)}
  if(a==='fx-revert'){return fxRevertFile()}
  if(a==='fx-flt'){FX.filter=p||'all';document.querySelectorAll('.fx-chip[data-a="fx-flt"]').forEach(x=>x.classList.toggle('on',x.dataset.v===FX.filter));return fxRefreshTree()}
  if(a==='fx-new-in')return fxOpenCreateModal('note',p);
  if(a==='fx-ren-dir')return fxOpenRenameModal(p,true);
  if(a==='fx-ren-file')return fxOpenRenameModal(p,false);
  if(a==='fx-move-file')return fxOpenMoveModal(p,false);
  if(a==='fx-del-dir')return fxConfirmDelete(p,true);
  if(a==='fx-del-file')return fxConfirmDelete(p,false);
  if(a==='fx-pin'){return FX.pins.has(p)?fxUnpinFile(p):fxPinFile(p)}
  if(a==='fx-star'){if(FX.stars.has(p))FX.stars.delete(p);else FX.stars.add(p);fxSavePrefs();fxRefreshTree();if(FX.sel===p)fxShow(p,false);return}
  if(a==='fx-crumb'){
    if(p){FX.open.add(p);let acc='';for(const seg of p.split('/')){acc=acc?acc+'/'+seg:seg;FX.open.add(acc);await fxKids(acc)}}
    FX.sideOff=false;FX.mobHide=false;fxDraw();return;
  }
  if(a==='fx-tab'){if(FX.draft?.dirty&&FX.draft.path!==p&&!await fxSaveActive(true))return;FX.editMode='view';FX.xlsxSheet=0;return fxShow(p)}
  if(a==='fx-tab-close'){
    if(FX.draft?.dirty&&FX.draft.path===p&&!await fxSaveActive(true))return;
    FX.tabs=FX.tabs.filter(x=>x!==p);
    if(FX.sel===p){FX.sel=FX.tabs[FX.tabs.length-1]||'';FX.draft=null;FX.editMode='view'}
    fxSavePrefs();return fxDraw();
  }
  if(a==='fx-quiz'){
    try{
      const f=await FX.src.file(p),text=await f.text(),file=fxBase(p);
      showModal('Make a quiz from this note?',`Create quiz questions from "${esc(file)}" in ${PROJ?`"${esc(PROJ.name)}"`:'a new project'}.`,'Make quiz',()=>{
        NPT=PROJ?PROJ.id:null;NPFORM=!PROJ;MAN=null;EDP=null;NPSEL=[new File([text],file,{type:'text/markdown'})];
        NPMSG='';NP_METHOD='';NPNAME=file.replace(/\.md$/i,'');NPFOCUS='';NPRETRY=false;
        projects();window.scrollTo(0,0);
      });
    }catch{}
    return;
  }
  if(a==='fx-dir'){if(FX.open.has(p))FX.open.delete(p);else{FX.open.add(p);await fxKids(p)}return fxRefreshTree()}
  if(a==='fx-file'){if(FX.draft?.dirty&&FX.draft.path!==p&&!await fxSaveActive(true))return;FX.sel=p;FX.editMode='view';FX.xlsxSheet=0;document.querySelectorAll('.fx-item.on').forEach(x=>x.classList.remove('on'));b.closest('.fx-item')?.classList.add('on');return fxShow(p)}
}

async function fxGetChatContext(){
  if(VIEW!=='files'||!FX.sel)return '';
  const path=FX.sel,name=fxBase(path);
  let text='';
  if(FX.draft?.path===path&&typeof FX.draft.text==='string'){
    text=FX.draft.text;
  }else if(/\.pdf$/i.test(name)&&FX.lastFile){
    FX.pdfTextCache??=new Map();
    if(FX.pdfTextCache.has(path))text=FX.pdfTextCache.get(path);
    else{
      try{
        if(!PDFJS){PDFJS=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs');PDFJS.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs'}
        const doc=await PDFJS.getDocument({data:new Uint8Array(await FX.lastFile.arrayBuffer()),isEvalSupported:false}).promise;
        const maxP=Math.min(doc.numPages,25),parts=[];
        for(let p=1;p<=maxP;p++){
          const pg=await doc.getPage(p),tc=await pg.getTextContent();
          const line=tc.items.map(it=>it.str||'').join(' ').replace(/\s+/g,' ').trim();
          if(line)parts.push(`[Page ${p}] ${line}`);
          if(parts.join('\n').length>12000)break;
        }
        text=parts.join('\n');
        FX.pdfTextCache.set(path,text);
      }catch{}
    }
  }else{
    const view=document.getElementById('fx-view');
    if(view)text=(view.innerText||'').replace(/\s+/g,' ').trim();
  }
  if(!text)return `Open file in Files: ${path}`;
  return `Currently open file in Files (${path}):\n${text.slice(0,12000)}`;
}
