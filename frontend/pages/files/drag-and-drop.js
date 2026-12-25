/* Drag & drop (internal move with auto-expand & drop-to-root + external OS file drop) */
let fxHoverTimer=0;
function fxBindTreeDrag(){
  const side=document.getElementById('fx-side'),tree=side?.querySelector('.fx-tree'),rootPill=document.querySelector('.fx-head-l .fx-src-pill');
  if(!side||FX.src?.kind!=='handle')return;
  const clearAll=()=>{clearTimeout(fxHoverTimer);document.querySelectorAll('.fx-side .drag-over,.fx-head-l .drag-over,.fx-item.dragging').forEach(x=>x.classList.remove('drag-over','dragging'))};
  const moveTo=async targetDir=>{
    const src=FX.dragPath,isDir=FX.dragDir;
    FX.dragPath='';clearAll();
    if(!src||src===targetDir||(isDir&&targetDir&&(targetDir===src||targetDir.startsWith(src+'/'))))return;
    const dest=targetDir?targetDir+'/'+fxBase(src):fxBase(src);
    if(dest!==src)await fxDoRename(src,dest,isDir);
  };
  side.querySelectorAll('.fx-item[draggable]').forEach(el=>{
    el.addEventListener('dragstart',e=>{
      FX.dragPath=el.dataset.fxPath||'';FX.dragDir=el.dataset.fxDir==='1';
      el.classList.add('dragging');
      if(e.dataTransfer){e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',FX.dragPath)}
    });
    el.addEventListener('dragend',()=>{FX.dragPath='';clearAll()});
    if(el.dataset.fxDir==='1'){
      const targetDir=el.dataset.fxPath||'';
      el.addEventListener('dragover',e=>{
        if(FX.dragPath&&(FX.dragPath===targetDir||(FX.dragDir&&targetDir.startsWith(FX.dragPath+'/'))))return;
        e.preventDefault();e.stopPropagation();
        if(e.dataTransfer)e.dataTransfer.dropEffect=FX.dragPath?'move':'copy';
        el.classList.add('drag-over');
        if(FX.dragPath&&!FX.open.has(targetDir)){
          clearTimeout(fxHoverTimer);
          fxHoverTimer=setTimeout(async()=>{if(FX.dragPath){FX.open.add(targetDir);await fxKids(targetDir);fxRefreshTree()}},600);
        }
      });
      el.addEventListener('dragleave',()=>{clearTimeout(fxHoverTimer);el.classList.remove('drag-over')});
      el.addEventListener('drop',async e=>{
        e.preventDefault();e.stopPropagation();el.classList.remove('drag-over');
        if(e.dataTransfer?.files?.length&&!FX.dragPath){await fxUploadFiles([...e.dataTransfer.files],targetDir);return}
        await moveTo(targetDir);
      });
    }
  });
  /* Drop onto root badge or empty tree space to move out to root */
  if(rootPill){
    rootPill.ondragover=e=>{if(!FX.dragPath)return;e.preventDefault();e.dataTransfer.dropEffect='move';rootPill.classList.add('drag-over')};
    rootPill.ondragleave=()=>rootPill.classList.remove('drag-over');
    rootPill.ondrop=async e=>{if(!FX.dragPath)return;e.preventDefault();await moveTo('')};
  }
  if(tree){
    tree.ondragover=e=>{
      if(e.target!==tree)return;
      if(FX.dragPath||e.dataTransfer?.types?.includes('Files')){e.preventDefault();tree.classList.add('drag-over')}
    };
    tree.ondragleave=()=>tree.classList.remove('drag-over');
    tree.ondrop=async e=>{
      if(e.target!==tree)return;
      e.preventDefault();tree.classList.remove('drag-over');
      if(FX.dragPath){await moveTo('');return}
      if(e.dataTransfer?.files?.length)await fxUploadFiles([...e.dataTransfer.files],'');
    };
  }
  side.ondragover=e=>{if(!FX.dragPath&&e.dataTransfer?.types?.includes('Files')){e.preventDefault();side.classList.add('drag-over')}};
  side.ondragleave=()=>side.classList.remove('drag-over');
  side.ondrop=async e=>{
    side.classList.remove('drag-over');
    if(!FX.dragPath&&e.dataTransfer?.files?.length){e.preventDefault();await fxUploadFiles([...e.dataTransfer.files],fxParent(FX.sel))}
  };
}

async function fxPick(){
  if(typeof window.showDirectoryPicker!=='function'){document.getElementById('fx-in')?.click();return}
  try{
    const dir=await window.showDirectoryPicker({mode:'readwrite',id:'lockinlah-files-root'});
    await lfSaveHandle('files-root',dir).catch(()=>{});
    FX.src=fxHandleSrc(dir);FX.mode='local';FX.name=dir.name;FX.need=false;
    FX.kids.clear();FX.allItems=[];FX.open=new Set(['']);FX.sel='';FX.draft=null;FX.msg='';
    await fxKids('');fxBuildIndex().then(()=>{if(VIEW==='files')fxRefreshTree();fxSaveCloudFileIndex()});
    fxDraw();
  }catch(e){if(e?.name!=='AbortError'){FX.msg='Could not open folder: '+(e?.message||e);fxDraw()}}
}

/* Open & Render File (Reader + Editors) */
function fxCrumbHTML(path){
  const parts=String(path||'').split('/').filter(Boolean);
  const fname=parts.pop()||'';
  let acc='';
  const segs=parts.map(seg=>{acc=acc?acc+'/'+seg:seg;return `<button type="button" data-a="fx-crumb" data-v="${esc(acc)}">${esc(seg)}</button><span>/</span>`}).join('');
  return `<div class="fx-crumb"><button type="button" data-a="fx-crumb" data-v="">${esc(FX.name||'Root')}</button><span>/</span>${segs}<b>${esc(fname)}</b></div>`;
}

async function fxShow(path,scroll=true){
  const box=document.getElementById('fx-view');if(!box)return;
  if(FX.url){URL.revokeObjectURL(FX.url);FX.url=null}
  for(const u of FX.officeUrls||[])URL.revokeObjectURL(u);FX.officeUrls=[];
  FX.sel=path;
  /* the list shows where the open file is: its folders open and its row is marked */
  if(document.querySelector('.fx-tree .fx-item.on .fx-row')?.dataset.v!==path){
    (async()=>{let acc='';for(const seg of fxParent(path).split('/').filter(Boolean)){acc=acc?acc+'/'+seg:seg;FX.open.add(acc);await fxKids(acc)}if(FX.sel===path&&VIEW==='files')fxRefreshTree()})().catch(()=>{});
  }
  if(!FX.tabs.includes(path))FX.tabs.push(path);
  FX.recent=[path,...FX.recent.filter(x=>x!==path)].slice(0,12);
  fxSavePrefs();
  const tabsEl=document.querySelector('.fx-tabs');
  if(tabsEl)tabsEl.outerHTML=fxTabsHTML();
  else{const main=document.querySelector('.fx-main');if(main&&FX.tabs.length)main.insertAdjacentHTML('afterbegin',fxTabsHTML())}
  const name=fxBase(path),isMd=fxIsMd(name),canEditText=fxIsEditable(name)&&(FX.src?.kind==='handle'||(FX.src?.kind==='cloud'&&isMd));
  const canEditOffice=/\.(pptx|docx)$/i.test(name)&&FX.src?.kind==='handle'&&!!window.OFFICE,isStar=FX.stars.has(path),isPin=FX.pins.has(path);
  const vbar=(sizeText='',fileBytes=0)=>{
    const dirty=FX.draft?.path===path&&FX.draft?.dirty;
    const modeSeg=(canEditText&&!isMd)||canEditOffice?`<div class="tt-seg" role="group" aria-label="Editor mode">
      <button type="button" class="${FX.editMode==='view'?'on':''}" data-fxm="view">Read</button>
      <button type="button" class="${FX.editMode==='edit'?'on':''}" data-fxm="edit">Edit</button>
    </div>`:(isMd&&FX.editMode!=='view'?`<button type="button" class="fx-vbtn" data-fxm="view">Done</button>`:'');
    const obsUri=isMd?`obsidian://open?vault=${encodeURIComponent(FX.name||'Obsidian Note Taker (NYP Edition)')}&file=${encodeURIComponent(path.replace(/\.md$/i,''))}`:'';
    const canPin=FX.src?.kind==='handle'&&!isMd&&obsCloudReady()&&(isPin||(fileBytes>0&&fileBytes<=FX_PIN_MAX_BYTES));
    const canMutate=FX.src?.kind==='handle'||(FX.src?.kind==='cloud'&&isMd);
    return `<div class="fx-vbar">
      <div class="fx-vbar-l">${fxCrumbHTML(path)}${sizeText?`<span class="mut" style="font-size:12px">· ${esc(sizeText)}</span>`:''}</div>
      <div class="fx-vbar-r">
        ${modeSeg}
        ${(canEditText||canEditOffice)&&FX.editMode!=='view'?`<button type="button" class="fx-vbtn${dirty?' pri':''}" id="fx-save" title="Save (Ctrl+S)">${dirty?'Save •':'Saved'}</button>`:''}
        ${canPin?`<button type="button" class="fx-vbtn${isPin?' on':''}" data-a="fx-pin" data-v="${esc(path)}" title="${isPin?'Unpin from mobile':'Save copy for mobile'}">${isPin?'📌 Pinned':'📌 Mobile'}</button>`:''}
        <button type="button" class="fx-vbtn ico fx-desk-only" id="fx-fs" title="Full screen">⛶</button>
        ${/\.pdf$/i.test(name)||FX_IMG.test(name)?`<button type="button" class="fx-vbtn ico fx-desk-only" id="fx-newtab" title="Open in new tab">${ic('link')}</button>`:''}
        <div class="fx-menu-wrap">
          <button type="button" class="fx-vbtn ico" id="fx-more-btn" aria-label="More actions" title="More actions">⋯</button>
          <div class="fx-menu" id="fx-more-menu" hidden>
            <button type="button" data-a="fx-find-open">${ic('search')}<span>Find in file (Ctrl+F)</span></button>
            ${canEditText&&fxCanUndo(path)?`<button type="button" data-a="fx-undo">${ic('undo')}<span>Undo (Ctrl+Z)</span></button>`:''}
            ${canEditText&&fxCanRevert(path)?`<button type="button" data-a="fx-revert">${ic('reset')}<span>Revert to original</span></button>`:''}
            ${FX.officeOrig?.has(path)?`<button type="button" data-a="fx-office-revert" data-v="${esc(path)}">${ic('reset')}<span>Revert to original</span></button>`:''}
            ${isMd&&canEditText?`<button type="button" data-fxm="${FX.editMode==='view'?'edit':'view'}">${ic('code')}<span>${FX.editMode==='view'?'Edit whole note':'Done editing'}</span></button>`:''}
            <button type="button" data-a="fx-star" data-v="${esc(path)}">${ic('star')}<span>${isStar?'Unstar':'Star file'}</span></button>
            ${isMd?`<a href="${obsUri}">${ic('obsidian')}<span>Open in Obsidian</span></a>
            <button type="button" data-a="fx-quiz" data-v="${esc(path)}">${ic('book')}<span>Make quiz</span></button>`:''}
            ${canMutate?`<button type="button" data-a="fx-ren-file" data-v="${esc(path)}">${ic('pencil')}<span>Rename</span></button>`:''}
            ${FX.src?.kind==='handle'?`<button type="button" data-a="fx-move-file" data-v="${esc(path)}">⇄ <span>Move to folder</span></button>`:''}
            <button type="button" id="fx-dl">${ic('update')}<span>Download</span></button>
            <button type="button" id="fx-fs-m" class="fx-mob-only">⛶ <span>Full screen</span></button>
            ${canMutate?`<button type="button" class="del" data-a="fx-del-file" data-v="${esc(path)}">${ic('trash')}<span>Delete</span></button>`:''}
          </div>
        </div>
      </div>
    </div>`;
  };
  box.innerHTML=vbar()+'<p class="mut">Opening…</p>';
  if(scroll&&innerWidth<760){FX.mobHide=true;fxDraw();return}
  let f;
  try{f=await FX.src.file(path)}catch(e){
    if(e?.code==='desktop-only'){
      const meta=FX.cloudFiles.find(x=>x.p===path);
      box.innerHTML=vbar(meta?.s?fxFmtBytes(meta.s):'')+`<div class="fx-desk-card">
        <div style="font-size:32px">${fxIcon(name,false)}</div>
        <b>${esc(name)}</b>
        <p class="mut" style="margin:0;max-width:400px;font-size:13px">This file stays on your computer to save mobile storage. To open it on your phone, click <b>📌 Mobile</b> on desktop (for files ≤ 700 KB) or convert key notes to Markdown (<code>.md</code>).</p>
      </div>`;
      return;
    }
    box.innerHTML=vbar()+`<p class="mut">Could not open this file: ${esc(e?.message||String(e))}</p>`;return;
  }
  if(FX.sel!==path)return;
  FX.lastFile=f;
  FX.url=URL.createObjectURL(f);
  const size=fxFmtBytes(f.size);
  if(!canEditText&&(!canEditOffice||FX.editMode!=='edit')&&FX.editMode!=='view')FX.editMode='view';
  if(canEditOffice)FX.draft={path,office:FX.editMode==='edit'?{at:f.lastModified}:null,dirty:false};
  let body='',rawText=null;
  try{
    if(canEditText){
      /* always the file as it is now: it may have been changed in Obsidian since it was last open here */
      const now=await f.text(),d=FX.draft?.path===path?FX.draft:null;
      if(d&&!d.dirty&&d.orig!==now){fxPushHist(path,now);d.text=d.orig=now}
      if(!d)FX.draft={path,text:now,orig:now,dirty:false};
      rawText=FX.draft.text;
      fxInitHist(path,rawText);
    }
    if(isMd&&FX.editMode!=='view'){
      const wc=rawText.trim()?rawText.trim().split(/\s+/).length:0;
      const tb=`<div class="fx-tb" id="fx-tb">
        <button type="button" data-fmt="h2" title="Heading 2">H2</button>
        <button type="button" data-fmt="h3" title="Heading 3">H3</button>
        <span class="fx-tb-sep" aria-hidden="true"></span>
        <button type="button" data-fmt="bold" title="Bold (Ctrl+B)"><b>B</b></button>
        <button type="button" data-fmt="italic" title="Italic (Ctrl+I)"><i>I</i></button>
        <button type="button" data-fmt="strike" title="Strikethrough"><s>S</s></button>
        <button type="button" data-fmt="highlight" title="Highlight"><mark style="padding:0 2px">H</mark></button>
        <span class="fx-tb-sep" aria-hidden="true"></span>
        <button type="button" data-fmt="bullet" title="Bullet list">• —</button>
        <button type="button" data-fmt="number" title="Numbered list">1.</button>
        <button type="button" data-fmt="task" title="Checklist">☑</button>
        <span class="fx-tb-sep" aria-hidden="true"></span>
        <button type="button" data-fmt="code" title="Inline code">&lt;/&gt;</button>
        <button type="button" data-fmt="codeblock" title="Code block">{ }</button>
        <button type="button" data-fmt="quote" title="Quote">❝</button>
        <button type="button" data-fmt="table" title="Insert table">▦</button>
        <button type="button" data-fmt="hr" title="Divider line">―</button>
        <button type="button" data-fmt="link" title="Wiki link">[[ ]]</button>
        <span class="fx-tb-stat" id="fx-stat">${wc} words · ${rawText.length} chars</span>
      </div>`;
      if(FX.editMode==='visual'){
        body=`<div class="obs-ed-grid" style="margin-top:0">${obsVisualEditorHTML(rawText)}</div>`;
      }else if(FX.editMode==='split'){
        body=tb+`<div class="fx-split"><textarea class="fx-ta" id="fx-ta" spellcheck="true" placeholder="Write Markdown…">${esc(rawText)}</textarea><div class="fx-split-pv obs-md" id="fx-pv">${obsMd(rawText)}</div></div>`;
      }else{
        body=tb+`<textarea class="fx-ta" id="fx-ta" spellcheck="true" placeholder="Write Markdown…">${esc(rawText)}</textarea>`;
      }
    }else if(canEditText&&FX.editMode==='edit'){
      const lines=rawText.split('\n').length;
      body=`<div class="fx-tb"><button type="button" id="fx-copy-txt">${ic('copy')} Copy</button><span class="fx-tb-stat" id="fx-stat">${lines} lines · ${rawText.length} chars</span></div>
        <textarea class="fx-ta" id="fx-ta" spellcheck="false">${esc(rawText)}</textarea>`;
    }else if(/\.pdf$/i.test(name)){
      body=`<iframe class="fx-frame" src="${FX.url}#navpanes=0&view=FitH" title="${esc(name)}"></iframe>`;
    }else if(FX_IMG.test(name)){
      body=`<img class="fx-img" src="${FX.url}" alt="${esc(name)}">`;
    }else if(FX_VID.test(name)){
      body=`<video class="fx-img" src="${FX.url}" controls></video>`;
    }else if(FX_AUD.test(name)){
      body=`<audio src="${FX.url}" controls style="width:100%"></audio>`;
    }else if(/\.(pptx|docx|xlsx)$/i.test(name)){
      body=await fxOffice(f,name);
    }else if(/\.ipynb$/i.test(name)){
      const nb=JSON.parse(await f.text());
      body='<div class="fx-nb">'+(nb.cells||[]).map(c=>{const t=[].concat(c.source||[]).join('');return c.cell_type==='markdown'?`<div class="obs-md">${obsMd(t)}</div>`:`<pre class="fx-code">${fxCode(t)}</pre>${(c.outputs||[]).map(fxNbOut).join('')}`}).join('')+'</div>';
    }else if(/\.(html?)$/i.test(name)){
      const t=rawText??await f.text();
      body=`<iframe class="fx-frame" sandbox="allow-scripts allow-forms allow-modals" srcdoc="${esc(t)}" title="Preview"></iframe>`;
    }else if(isMd){
      body=`<div class="obs-md" id="fx-md-view">${obsMd(rawText)}</div>
        <form class="obs-qadd" id="fx-qadd" style="margin-top:8px">
          <input id="fx-qadd-in" type="text" placeholder="Quick add task or line to bottom…" autocomplete="off">
          <button type="submit" class="chip nt-pre">＋ Task</button>
          <button type="button" class="chip nt-pre" id="fx-qadd-line">＋ Line</button>
          <button type="button" class="chip nt-pre" id="fx-qadd-img" title="Add image to note">${ic('image')}</button>
          <input id="fx-qadd-file" type="file" accept="image/*" hidden>
        </form>`;
    }else if(FX_CODE.test(name)||f.type.startsWith('text/')||(f.size<200000&&!/[\x00-\x08\x0e-\x1f]/.test(await f.slice(0,4000).text()))){
      if(f.size>3000000)body=`<p class="mut">This file is too large to display inline (${size}).</p>`;
      else{const t=rawText??await f.text();body=`<div class="row" style="justify-content:flex-end"><button type="button" class="fx-sbtn" id="fx-copy-txt">${ic('copy')} Copy</button></div><pre class="fx-code">${fxCode(t)}</pre>`}
    }else{
      body=`<div class="fx-desk-card"><div style="font-size:32px">${fxIcon(name,false)}</div><b>${esc(name)}</b><p class="mut" style="margin:0">Preview isn't supported for <b>.${esc(name.split('.').pop()||'')}</b> files yet. Use Download to open it in its app.</p></div>`;
    }
  }catch(e){body=`<p class="mut">Could not display this file: ${esc(e?.message||String(e))}</p>`}
  if(FX.sel!==path)return;
  box.innerHTML=vbar(size,f.size)+(FX.find.open?fxFindBarHTML():'')+body;
  if(FX.find.open)fxBindFindBar();
  /* Wire viewer controls */
  box.querySelectorAll('[data-fxm]').forEach(b=>b.onclick=async()=>{
    if(FX.draft?.office&&FX.draft.dirty&&!await fxSaveOffice(true))return; // Read saves first, so typed words are never lost
    if(FX.draft?.dirty&&!('office' in FX.draft)&&!await fxSaveActive(true))return;
    FX.editMode=b.dataset.fxm;fxShow(path,false)});
  if(canEditOffice&&FX.draft?.office)await fxStartOffice(path,name,f);
  const toggleFs=()=>{
    FX.expanded=!FX.expanded;
    document.body.classList.toggle('fx-focus',FX.expanded);
    const fb=document.getElementById('fx-fs');
    if(fb){fb.classList.toggle('on',FX.expanded);fb.title=FX.expanded?'Exit fullscreen (Esc)':'Full screen'}
  };
  document.getElementById('fx-fs')?.classList.toggle('on',!!FX.expanded);
  document.getElementById('fx-fs')?.addEventListener('click',toggleFs);
  document.getElementById('fx-fs-m')?.addEventListener('click',toggleFs);
  document.getElementById('fx-newtab')?.addEventListener('click',()=>{if(FX.url)window.open(FX.url,'_blank','noopener')});
  const mb=document.getElementById('fx-more-btn'),mm=document.getElementById('fx-more-menu');
  if(mb&&mm)mb.onclick=ev=>{ev.stopPropagation();mm.hidden=!mm.hidden};
  document.getElementById('fx-dl')?.addEventListener('click',()=>{if(!FX.url)return;const a=document.createElement('a');a.href=FX.url;a.download=name;a.click()});
  document.getElementById('fx-save')?.addEventListener('click',()=>fxSaveActive());
  document.getElementById('fx-copy-txt')?.addEventListener('click',async ev=>{
    const txt=document.getElementById('fx-ta')?.value??rawText??'';
    try{await navigator.clipboard.writeText(txt);ev.currentTarget.textContent='Copied!';setTimeout(()=>{if(ev.currentTarget)ev.currentTarget.innerHTML=ic('copy')+' Copy'},1200)}catch{}
  });
  box.querySelectorAll('[data-fxt]').forEach(b=>b.onclick=()=>{const src=b.dataset.fxt==='src';box.querySelectorAll('[data-fxt]').forEach(x=>x.classList.toggle('on',x===b));box.querySelector('.fx-frame').hidden=src;box.querySelector('.fx-code').hidden=!src});
  box.querySelectorAll('[data-fx-sh]').forEach(b=>b.onclick=()=>{FX.xlsxSheet=+b.dataset.fxSh;fxShow(path,false)});
  /* Wire Markdown live inline editor (click any line, heading, task, or table cell to edit & auto-save) */
  const mdEl=document.getElementById('fx-md-view')||document.getElementById('fx-pv');
  if(mdEl){
    fxHydrateMdImages(mdEl);
    if(FX.draft?.path===path&&FX.editMode==='view'&&typeof obsBindMdInteractions==='function'){
      const fxObsState={
        owner:obsidianOwner(),
        note:FX.draft,
        editor:null,
        folder:{name:FX.name,notes:FX.allItems.filter(it=>!it.dir&&fxIsMd(it.name)).map(it=>({path:it.path}))},
        onQuickSave:async(relPath,nextText)=>{
          if(FX.draft?.path===relPath){FX.draft.text=nextText;FX.draft.dirty=true;await fxSaveActive(true)}
        }
      };
      obsBindMdInteractions(mdEl,fxObsState);
    }
    mdEl.addEventListener('click',ev=>{
      const wl=ev.target.closest('[data-obs-wiki],.obs-wl,.fx-wl');
      if(wl){
        const target=(wl.dataset?.obsWiki||wl.textContent||'').trim().toLowerCase().replace(/\.md$/,'');
        const found=FX.allItems.find(it=>!it.dir&&(it.name.replace(/\.md$/i,'').toLowerCase()===target||it.path.replace(/\.md$/i,'').toLowerCase()===target));
        if(found){ev.preventDefault();ev.stopPropagation();FX.editMode='view';fxShow(found.path)}
        else if(FX.src?.kind==='handle'&&wl.matches('[data-obs-wiki]')){
          /* a link to a note that is not there yet: offer to make it, as Obsidian does */
          ev.preventDefault();ev.stopPropagation();
          const nm=(wl.dataset.obsWiki||'').trim().replace(/\.md$/i,'').replace(/[\\:*?"<>|]/g,'').replace(/^\/+|\.\.+/g,''),to=nm.includes('/')?nm+'.md':[fxParent(path),nm+'.md'].filter(Boolean).join('/');
          if(nm)showModal('No note with this name',`Make a new note called “${esc(fxBase(nm))}” here?`,'Make note',async()=>{
            const init=`# ${fxBase(nm)}\n\n`;
            try{if(FX.draft?.dirty&&!await fxSaveActive(true))return;await FX.src.write(to,init);FX.kids.delete(fxParent(to));await fxBuildIndex();FX.draft={path:to,text:init,orig:init,dirty:false};FX.editMode='edit';fxRefreshTree();fxShow(to)}catch(e){tellUser('Could not make the note',e?.message||'Please try again.')}
          });
        }
      }
    },true);
  }
  const qf=document.getElementById('fx-qadd');
  if(qf&&FX.draft?.path===path){
    const addLine=async asTask=>{
      const inp=document.getElementById('fx-qadd-in'),txt=(inp?.value||'').trim();if(!txt)return;
      const line=(asTask?'- [ ] ':'')+txt,cur=String(FX.draft.text||'');
      FX.draft.text=cur?(cur.endsWith('\n')?cur+line:cur+'\n'+line):line;
      FX.draft.dirty=true;inp.value='';
      await fxSaveActive(true);fxShow(path,false);
    };
    qf.addEventListener('submit',ev=>{ev.preventDefault();addLine(true)});
    document.getElementById('fx-qadd-line')?.addEventListener('click',()=>addLine(false));
    document.getElementById('fx-qadd-img')?.addEventListener('click',()=>document.getElementById('fx-qadd-file')?.click());
    document.getElementById('fx-qadd-file')?.addEventListener('change',async ev=>{
      const file=ev.target.files?.[0];ev.target.value='';
      if(!file||!FX.draft||FX.draft.path!==path)return;
      const ext=(file.name.split('.').pop()||'webp').toLowerCase().replace(/[^a-z0-9]/g,'')||'webp';
      const imgName=`photo-${Date.now()}.${ext}`;
      try{
        if(FX.src?.kind==='handle'){
          const dir=fxParent(path);
          await FX.src.write(dir?dir+'/'+imgName:imgName,file);
        }
        if(typeof obsCompressImageFile==='function'&&typeof obsSaveImgCache==='function'){
          const dataUrl=await obsCompressImageFile(file);
          const owner=obsidianOwner();
          if(dataUrl&&owner)await obsSaveImgCache({owner},imgName.toLowerCase(),dataUrl);
        }
        const cur=String(FX.draft.text||'');
        const tag=`![[${imgName}]]`;
        FX.draft.text=cur?(cur.endsWith('\n')?cur+tag:cur+'\n'+tag):tag;
        FX.draft.dirty=true;
        await fxSaveActive(true);
        await fxBuildIndex();
        fxShow(path,false);
      }catch(e){FX.msg='Could not attach image: '+(e?.message||e);fxDraw()}
    });
  }
  /* Wire Visual Editor */
  if(isMd&&FX.editMode==='visual'){
    const ved=box.querySelector('#obs-ved');
    if(ved){
      const rows=obsParseVisualLines(FX.draft.text||'');
      const syncV=()=>{FX.draft.text=obsSerializeVisualLines(rows);FX.draft.dirty=FX.draft.text!==FX.draft.orig;const sb=document.getElementById('fx-save');if(sb){sb.textContent=FX.draft.dirty?'Save •':'Saved';sb.classList.toggle('pri',FX.draft.dirty)}};
      ved.addEventListener('input',ev=>{const inp=ev.target.closest('[data-vin]');if(!inp)return;const i=+inp.dataset.vin;if(rows[i]){rows[i].text=inp.value;rows[i].dirty=true;syncV()}});
      ved.addEventListener('change',ev=>{const cb=ev.target.closest('[data-vcb]');if(!cb)return;const i=+cb.dataset.vcb;if(rows[i]){rows[i].done=cb.checked;rows[i].dirty=true;cb.closest('.obs-vrow')?.classList.toggle('is-done',cb.checked);syncV()}});
      ved.parentElement?.addEventListener('click',ev=>{
        const b=ev.target.closest('[data-va]');if(!b)return;
        const act=b.dataset.va,i=b.dataset.vi!==undefined?+b.dataset.vi:-1;
        if(act==='out'&&rows[i]){rows[i].depth=Math.max(0,(rows[i].depth||0)-1);rows[i].dirty=true;rows[i].indentDirty=true;syncV();fxShow(path,false)}
        else if(act==='ind'&&rows[i]){rows[i].depth=Math.min(6,(rows[i].depth||0)+1);if(rows[i].kind==='text'){rows[i].kind='list';rows[i].prefix='-'}rows[i].dirty=true;rows[i].indentDirty=true;syncV();fxShow(path,false)}
        else if(act==='task'&&rows[i]){rows[i].kind=rows[i].kind==='task'?'text':'task';if(rows[i].kind==='task'&&!rows[i].prefix)rows[i].prefix='-';rows[i].dirty=true;syncV();fxShow(path,false)}
        else if(act==='del'&&rows[i]){rows.splice(i,1);syncV();fxShow(path,false)}
        else if(act==='add-task'){rows.push({kind:'task',depth:0,prefix:'-',done:false,text:'',dirty:true});syncV();fxShow(path,false)}
        else if(act==='add-head'){rows.push({kind:'head',depth:0,prefix:'##',done:false,text:'',dirty:true});syncV();fxShow(path,false)}
        else if(act==='add-text'){rows.push({kind:'text',depth:0,prefix:'',done:false,text:'',dirty:true});syncV();fxShow(path,false)}
      });
    }
  }
  /* Wire Raw Markdown / Code Textarea + Toolbar */
  const ta=document.getElementById('fx-ta');
  if(ta){
    const updateDirty=()=>{
      if(!FX.draft)return;
      /* a box always gives plain line ends; a file made on Windows keeps its own */
      FX.draft.text=/\r\n/.test(FX.draft.orig)?ta.value.replace(/\n/g,'\r\n'):ta.value;FX.draft.dirty=FX.draft.text!==FX.draft.orig;
      const sb=document.getElementById('fx-save');
      if(sb){sb.textContent=FX.draft.dirty?'Save •':'Saved';sb.classList.toggle('pri',FX.draft.dirty)}
      const pv=document.getElementById('fx-pv');
      if(pv){pv.innerHTML=obsMd(ta.value);fxHydrateMdImages(pv)}
      const st=document.getElementById('fx-stat');
      if(st){
        if(isMd){const wc=ta.value.trim()?ta.value.trim().split(/\s+/).length:0;st.textContent=`${wc} words · ${ta.value.length} chars`}
        else st.textContent=`${ta.value.split('\n').length} lines · ${ta.value.length} chars`;
      }
    };
    ta.addEventListener('input',()=>{updateDirty();fxAutoSave()});
    ta.addEventListener('keydown',ev=>{
      if(ev.key==='Tab'){ev.preventDefault();const s=ta.selectionStart,e=ta.selectionEnd;ta.value=ta.value.slice(0,s)+'  '+ta.value.slice(e);ta.selectionStart=ta.selectionEnd=s+2;updateDirty();return}
      // Ctrl/Cmd+B bold, Ctrl/Cmd+I italic — like Obsidian
      if((ev.ctrlKey||ev.metaKey)&&!ev.altKey&&['b','i'].includes(ev.key.toLowerCase())){
        ev.preventDefault();
        const s=ta.selectionStart,e=ta.selectionEnd,sel=ta.value.slice(s,e)||(ev.key.toLowerCase()==='b'?'bold text':'italic');
        const m=ev.key.toLowerCase()==='b'?'**':'*';
        ta.value=ta.value.slice(0,s)+m+sel+m+ta.value.slice(e);ta.selectionStart=s+m.length;ta.selectionEnd=s+m.length+sel.length;updateDirty();
      }
    });
    document.getElementById('fx-tb')?.addEventListener('click',ev=>{
      const b=ev.target.closest('[data-fmt]');if(!b)return;fxAutoSave();
      const s=ta.selectionStart,e=ta.selectionEnd,sel=ta.value.slice(s,e);
      const wrap=(a,z,ph)=>{const v=sel||ph;ta.value=ta.value.slice(0,s)+a+v+z+ta.value.slice(e);ta.focus();ta.selectionStart=s+a.length;ta.selectionEnd=s+a.length+v.length;updateDirty()};
      // Add a prefix to the start of every selected line (for lists, quotes, headings)
      const linePrefix=(mk,ph)=>{
        const body=sel||ph;
        const out=body.split('\n').map((ln,i)=>(typeof mk==='function'?mk(i):mk)+ln).join('\n');
        ta.value=ta.value.slice(0,s)+out+ta.value.slice(e);ta.focus();ta.selectionStart=s;ta.selectionEnd=s+out.length;updateDirty();
      };
      // Insert a block of text on its own lines
      const block=(txt)=>{const pad=(s>0&&ta.value[s-1]!=='\n')?'\n':'';ta.value=ta.value.slice(0,s)+pad+txt+ta.value.slice(e);ta.focus();const p=s+pad.length;ta.selectionStart=p;ta.selectionEnd=p+txt.length;updateDirty()};
      const fmt=b.dataset.fmt;
      if(fmt==='h2')linePrefix('## ','Heading');
      else if(fmt==='h3')linePrefix('### ','Heading');
      else if(fmt==='bold')wrap('**','**','bold text');
      else if(fmt==='italic')wrap('*','*','italic');
      else if(fmt==='strike')wrap('~~','~~','struck out');
      else if(fmt==='highlight')wrap('==','==','highlight');
      else if(fmt==='bullet')linePrefix('- ','List item');
      else if(fmt==='number')linePrefix(i=>(i+1)+'. ','List item');
      else if(fmt==='task')linePrefix('- [ ] ','Task item');
      else if(fmt==='code')wrap('`','`','code');
      else if(fmt==='codeblock')block('```\n'+(sel||'code')+'\n```');
      else if(fmt==='quote')linePrefix('> ','Quote');
      else if(fmt==='table')block('| Column 1 | Column 2 |\n| --- | --- |\n| Cell | Cell |');
      else if(fmt==='hr')block('---');
      else if(fmt==='link')wrap('[[',']]','Note name');
    });
  }
}

/* what a notebook cell printed or drew. Tables come as plain text: a page inside a page could run code */
function fxNbOut(o){
  const s=x=>[].concat(x??[]).join(''),d=o.data||{},img=['image/png','image/jpeg'].find(k=>d[k]);
  if(img)return `<img class="fx-nbimg" src="data:${img};base64,${esc(s(d[img]).replace(/\s+/g,''))}" alt="Chart from this cell">`;
  const t=o.output_type==='error'?s([o.ename,': ',o.evalue]):s(o.text??d['text/plain']);
  return t.trim()?`<pre class="fx-nbout">${esc(t.replace(/\x1b\[[0-9;]*m/g,'').slice(0,20000))}</pre>`:'';
}
async function fxHydrateMdImages(root){
  if(!root)return;
  const imgs=[...root.querySelectorAll('img.obs-img[data-obs-img]')];
  for(const img of imgs){
    const raw=img.dataset.obsImg||'';const base=raw.split('/').pop().toLowerCase();
    if(FX.src?.kind==='handle'){
      const found=FX.allItems.find(it=>!it.dir&&it.name.toLowerCase()===base);
      if(found){
        try{
          let u=FX.localImgUrls.get(found.path);
          if(!u){u=URL.createObjectURL(await FX.src.file(found.path));FX.localImgUrls.set(found.path,u)}
          img.src=u;img.removeAttribute('data-obs-img');continue;
        }catch{}
      }
    }
  }
  const owner=obsidianOwner();
  if(typeof obsHydrateImages==='function'&&owner)obsHydrateImages(root,{owner});
}

/* Typing saves itself after a short rest, when the page is left, and when the window is put away */
let fxAutoT=0;
function fxAutoSave(now=false){
  clearTimeout(fxAutoT);
  const go=async()=>{
    const d=FX.draft;if(!d?.dirty||'office' in d||!FX.src?.write||FX.asking)return;
    /* no question about folder access out of the blue: that waits for the Save button */
    if(FX.src.kind==='handle'&&await FX.src.root.queryPermission?.({mode:'readwrite'}).catch(()=>'prompt')!=='granted')return;
    await fxSaveActive('auto');
  };
  if(now===true)return go();
  fxAutoT=setTimeout(go,obsCloudReady()?5000:2500);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)fxAutoSave(true)});
addEventListener('pagehide',()=>fxAutoSave(true));
/* true = saved (or nothing to save) */
async function fxSaveActive(quiet=false,skipHist=false,over=false){
  if(!FX.draft||!FX.src?.write)return true;
  if('office' in FX.draft)return fxSaveOffice(quiet);
  const draft=FX.draft,{path,text}=draft;
  clearTimeout(fxAutoT);
  if(FX.src.kind==='handle'){
    const there=await FX.src.file(path).then(f=>f.text()).catch(()=>null);
    if(there!==null&&there!==draft.orig&&there!==text){
      if(!over){
        /* a change in another app, such as Obsidian: never write over it without asking */
        if(FX.asking)return false;FX.asking=true;
        const end=()=>{FX.asking=false};
        showModal('Changed in another app',`“${esc(fxBase(path))}” was changed in another app, such as Obsidian, after you opened it here. Which one do you want to keep? You can still get the other one back with Undo.`,'Keep mine',async()=>{end();if(FX.draft===draft){await fxSaveActive(true,false,true);if(FX.sel===path&&VIEW==='files')fxShow(path,false)}},false,
          {label:'Keep the other one',run:()=>{end();if(FX.draft!==draft)return;fxPushHist(path,draft.text);fxPushHist(path,there);draft.text=draft.orig=there;draft.dirty=false;if(FX.sel===path&&VIEW==='files')fxShow(path,false)}});
        const m=MODAL,w=setInterval(()=>{if(MODAL!==m){clearInterval(w);end()}},400);
        return false;
      }
      fxPushHist(path,there);
    }
  }
  if(!skipHist)fxPushHist(path,text);
  try{
    const f=await FX.src.write(path,text);
    draft.orig=text;draft.dirty=draft.text!==text; // words typed while it was saving are still to save
    if(draft.dirty)fxAutoSave();
    if(fxIsMd(path)&&obsCloudReady()&&FX.src.kind==='handle'&&text.length<=250000){
      FX.cloudNotes.set(path,{path,modified:f.lastModified||Date.now(),size:f.size||text.length,pending:false});
      fxPushObsidianDelta([{path,text,modified:f.lastModified||Date.now(),size:f.size||text.length,pending:false}],[]).catch(()=>{});
    }
    const sb=document.getElementById('fx-save');
    if(sb&&FX.draft===draft&&!draft.dirty){sb.textContent='Saved';sb.classList.remove('pri')}
    const tabsEl=document.querySelector('.fx-tabs');if(tabsEl)tabsEl.outerHTML=fxTabsHTML();
    if(!quiet){FX.msg=`Saved "${fxBase(path)}"${fxIsMd(path)&&obsCloudReady()?' & synced to cloud':''}.`;const st=document.querySelector('[role="status"]');if(st)st.textContent=FX.msg}
    return true;
  }catch(e){
    FX.msg='Could not save: '+(e?.message||e);
    if(quiet==='auto'){const st=document.querySelector('.fx-sub');if(st)st.textContent=FX.msg}else fxDraw();
    return false;
  }
}

