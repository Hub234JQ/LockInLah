function ntOpenDetailModal(id){
  const it=ntLoad().find(x=>x.id===id);if(!it)return;
  document.getElementById('nt-det-bd')?.dispatchEvent(new Event('nt-close'));
  const bd=document.createElement('div');bd.id='nt-det-bd';bd.className='ov-mbd';
  const refs=ntImageRefs(it),urls=new Map(),keys=new AbortController();
  const close=()=>{
    keys.abort();
    bd.remove();
    for(const url of urls.values())URL.revokeObjectURL(url);
  };
  bd.addEventListener('nt-close',close);
  const fmtDay=iso=>{try{return new Date(iso+'T00:00:00').toLocaleDateString([],{weekday:'short',day:'numeric',month:'short',year:'numeric'})}catch{return iso}};
  const noteSvg='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  const clkSvg='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  bd.innerHTML=`<div class="ov-mcard nt-modal" role="dialog" aria-modal="true" aria-label="Note details">
    <div class="ov-mhead">
      <h3 class="nt-head-t"><span class="nt-head-ic" aria-hidden="true">${noteSvg}</span><span>Note details</span></h3>
      <button type="button" class="ov-mx" data-nd="close" aria-label="Close">✕</button>
    </div>
    <div style="display:grid;gap:10px">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px">
        <b style="font-size:17px;line-height:1.35;overflow-wrap:anywhere">${esc(it.text)}</b>
        <span class="nt-tag" style="flex:none;${it.done?'background:var(--okz);color:var(--ok)':''}">${it.done?'✓ Done':'Pending'}</span>
      </div>
      ${it.day||it.time?`<div class="nt-det-meta">
        ${it.day?`<span>${ic('calendar')} ${esc(fmtDay(it.day))}</span>`:''}
        ${it.time?`<span>${clkSvg} ${esc(it.time==='23:59'?'23:59':ntFmtTime12(it.time)||it.time)}</span>`:''}
        ${it.notified&&!it.done?'<span>· Reminded</span>':''}
      </div>`:''}
    </div>
    ${ntKeysHTML()}
    ${it.desc?`<div class="nt-det-body" style="max-height:42dvh;overflow-y:auto">${ntDetailsHTML(it.desc)}</div>`:refs.length?'':'<p class="mut" style="margin:0;font-size:13px;padding:12px;border-radius:10px;border:1px dashed var(--line);text-align:center">No details yet.</p>'}
    ${refs.length?`<section aria-label="Images"><h4 class="nt-ed-lbl">Images</h4><div class="nt-images" aria-live="polite">Loading images…</div></section>`:''}
    <div class="ov-mfoot">
      <div class="row" style="gap:6px;align-items:center">
        <button type="button" class="btn alt nt-ic" style="color:var(--no)" data-nd="del" title="Delete note" aria-label="Delete note">${ic('trash')}</button>
      </div>
      <div class="ov-mfoot-r">
        <button type="button" class="btn alt nt-ic" style="${it.done?'background:var(--okz);border-color:var(--ok);color:var(--ok)':''}" data-nd="toggle" title="${it.done?'Mark pending':'Mark done'}" aria-label="${it.done?'Mark pending':'Mark done'}"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/></svg></button>
        <button type="button" class="btn nt-ic" data-nd="edit" title="Edit note" aria-label="Edit note">${ic('pencil')}</button>
      </div>
    </div>
  </div>`;
  ntBindImageViewer(bd);
  document.body.append(bd);
  if(refs.length){
    const gallery=bd.querySelector('.nt-images');
    ntReadImages(refs).then(blobs=>{
      if(bd.isConnected)gallery.innerHTML=ntImageGallery(refs,blobs,urls);
    },()=>{gallery.textContent='Could not load saved images.'});
  }
  bd.addEventListener('click',ev=>{
    if(ev.target===bd){close();return}
    const b=ev.target.closest('[data-nd]');if(!b)return;
    const act=b.dataset.nd;
    if(act==='close'){close();return}
    if(act==='conn'){close();SETTAB='connections';ls.set('amlq-settab','connections');settings();window.scrollTo(0,0);return}
    if(act==='del'){ntConfirmDel(id,close);return}
    if(act==='toggle'){ntConfirmToggle(id,null,close);return}
    if(act==='edit'){close();ntOpenEditModal(id)}
  });
  document.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'&&document.body.lastElementChild===bd)close();
  },{signal:keys.signal});
  const body=()=>bd.querySelector('.nt-det-body'),step=redo=>{if(!ntStep(id,redo))return;if(VIEW==='note')notePage();ntOpenDetailModal(id)};
  let at=0;
  ntBindKeys(bd,keys.signal,{
    can:redo=>!!(redo?NT_HIST.get(id)?.fwd:NT_HIST.get(id)?.back)?.length,undo:()=>step(false),redo:()=>step(true),
    all(){const el=body();if(!el)return;const range=document.createRange();range.selectNodeContents(el);const sel=getSelection();sel.removeAllRanges();sel.addRange(range)},
    find(q,move){
      const el=body();if(!el)return [0,0];
      el.querySelectorAll('mark.nt-hit').forEach(m=>m.replaceWith(...m.childNodes));el.normalize();
      if(!q)return [0,0];
      const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),nodes=[],low=q.toLowerCase();while(walk.nextNode())nodes.push(walk.currentNode);
      for(let node of nodes)for(let i;(i=node.data.toLowerCase().indexOf(low))>=0;){const hit=node.splitText(i),rest=hit.splitText(q.length),m=document.createElement('mark');m.className='nt-hit';hit.replaceWith(m);m.append(hit);node=rest}
      const hits=[...el.querySelectorAll('mark.nt-hit')];if(!hits.length)return [0,0];
      at=move?(at+move+hits.length)%hits.length:0;hits[at].classList.add('on');hits[at].scrollIntoView({block:'center'});
      return [at+1,hits.length];
    }
  });
}
function ntOpenEditModal(id,draftTitle='',draft=null){
  const orig=id?ntLoad().find(x=>x.id===id):null;if(id&&!orig)return;
  const heading=orig?'Edit note':'New note';
  const opener=document.activeElement;
  const previous=document.getElementById('nt-ed-bd');
  previous?.dispatchEvent(new Event('nt-close'));
  if(previous?.isConnected)return;
  const bd=document.createElement('div');bd.id='nt-ed-bd';bd.className='ov-mbd';
  ntBindImageViewer(bd);
  let edText=orig?.text||draftTitle,edDay=orig?.day??draft?.day??ntTodayIso();
  let edTime=orig?.time??draft?.time??'',edDesc=orig?.desc??draft?.desc??'';
  const noteId=id||crypto.randomUUID(),originalRefs=ntImageRefs(orig),urls=new Map();
  let refs=[...originalRefs],savedBlobs=new Map();
  const pendingBlobs=new Map();
  let loading=refs.length>0,reading=false,saving=false,message='';
  const keys=new AbortController();
  const close=()=>{
    if(saving)return;
    keys.abort();bd.remove();
    for(const url of urls.values())URL.revokeObjectURL(url);
    if(opener?.isConnected)opener.focus();
  };
  bd.addEventListener('nt-close',close);
  const values=()=>JSON.stringify([(bd.querySelector('#ne-title')?.value??edText).trim(),(bd.querySelector('#ne-desc')?.value??edDesc).trim(),edDay,edTime,refs.map(ref=>ref.id)]);
  let first='';
  const leave=()=>{if(saving)return;if(values()===first)close();else askUnsaved(bd,()=>bd.querySelector('#nt-ed-form').requestSubmit(),close)};
  const renderImages=()=>{
    bd.querySelector('.nt-images').innerHTML=ntImageGallery(refs,new Map([...savedBlobs,...pendingBlobs]),urls,true);
    bd.querySelector('.nt-image-status').textContent=message||(saving?'Saving note…':loading?'Loading images…':reading?'Checking images…':refs.length>=NT_IMAGE_MAX?'Image limit reached.':'');
    bd.querySelector('button[type="submit"]').disabled=reading||saving;
    bd.querySelectorAll('[data-ne="remove-image"],[data-ne="del"]').forEach(button=>{button.disabled=saving});
  };
  const fmtShort=iso=>{try{return new Date(iso+'T00:00:00').toLocaleDateString([],{weekday:'short',day:'numeric',month:'short',year:'numeric'})}catch{return iso}};
  const noteSvg='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  const clkSvg='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  const render=()=>{
    bd.innerHTML=`<form class="ov-mcard nt-modal" id="nt-ed-form" role="dialog" aria-modal="true" aria-label="${heading}">
      <div class="ov-mhead">
        <h3 class="nt-head-t"><span class="nt-head-ic" aria-hidden="true">${noteSvg}</span><span>${heading}</span></h3>
        <button type="button" class="ov-mx" data-ne="close" aria-label="Close">✕</button>
      </div>
      <div>
        <label class="nt-ed-lbl" for="ne-title"><span>Title</span></label>
        <input id="ne-title" class="nt-ed-title" type="text" maxlength="160" value="${esc(edText)}" placeholder="Note title…" required>
      </div>
      <div>
        <div class="nt-ed-lbl"><span>Schedule</span><span class="nt-ed-cnt">${edDay?'Shows in Alerts':'No reminder date'}</span></div>
        <div class="nt-ed-sched">
          <button type="button" class="chip${edDay?' on':''}" data-ne="date">${ic('calendar')}<span>${edDay?esc(fmtShort(edDay)):'Add date'}</span></button>
          ${edDay?'<button type="button" class="chip" data-ne="clear-date" title="Remove date" aria-label="Remove date" style="padding:4px 8px!important">✕</button>':''}
          <button type="button" class="chip${edTime?' on':''}" data-ne="time">${clkSvg}<span>${edTime?esc(edTime==='23:59'?'23:59':ntFmtTime12(edTime)):'No time'}</span></button>
          <button type="button" class="chip${edTime==='23:59'?' on':''}" data-ne="t2359">23:59</button>
        </div>
      </div>
      <div>
        <div class="nt-ed-lbl">
          <label for="ne-desc" style="cursor:pointer">Details</label>
          <div class="nt-ed-tools">
            <button type="button" class="nt-ed-tool" data-ne="ins-bullet" title="Add bullet point">• Bullet</button>
            <button type="button" class="nt-ed-tool" data-ne="ins-todo" title="Add checklist item">☐ Task</button>
            <span class="nt-ed-cnt" id="ne-cnt">${edDesc.length}/1500</span>
          </div>
        </div>
        ${ntKeysHTML()}
        <textarea id="ne-desc" class="nt-det-ta" maxlength="1500" placeholder="${NT_DETAILS_HINT}">${esc(edDesc)}</textarea>
      </div>
      <section aria-label="Pasted images">
        <div class="nt-images"></div>
        <p class="mut nt-image-status" role="status"></p>
      </section>
      <div class="ov-mfoot">
        ${orig?`<button type="button" class="btn alt nt-ic" style="color:var(--no)" data-ne="del" title="Delete note" aria-label="Delete note">${ic('trash')}</button>`:'<span></span>'}
        <div class="ov-mfoot-r"><button type="button" class="btn alt" data-ne="close">Cancel</button><button type="submit" class="btn">Save</button></div>
      </div>
    </form>`;
    const ta=bd.querySelector('#ne-desc'),cnt=bd.querySelector('#ne-cnt');
    ta?.addEventListener('input',()=>{if(cnt)cnt.textContent=`${ta.value.length}/1500`});
    ta?.addEventListener('keydown',ev=>{if((ev.ctrlKey||ev.metaKey)&&ev.key==='Enter'){ev.preventDefault();bd.querySelector('#nt-ed-form')?.requestSubmit()}});
    bd.querySelector('#nt-ed-form').addEventListener('submit',async ev=>{
      ev.preventDefault();
      if(reading||saving)return;
      const t=bd.querySelector('#ne-title').value.trim().slice(0,160);if(!t)return;
      const dsc=bd.querySelector('#ne-desc').value.trim().slice(0,1500);
      const fields={text:t,day:edDay,time:edTime,desc:dsc,images:refs};
      const added=[...pendingBlobs];
      let written=false;
      saving=true;message='';renderImages();
      try{
        if(added.length){
          await ntImageStore('readwrite',store=>added.forEach(([key,blob])=>store.put(blob,key)));
          written=true;
        }
        const list=ntLoad();
        const current=list.find(x=>x.id===id);
        if(orig&&(!current||JSON.stringify(ntImageRefs(current))!==JSON.stringify(originalRefs))){
          throw new Error('This note changed in another tab. Reopen it to edit its images.');
        }
        const changedTime=orig&&(edDay!==orig.day||edTime!==orig.time);
        const next=orig?list.map(x=>x.id===id?{...x,...fields,...(changedTime?{notified:false}:{})}:x):
          [{...fields,id:noteId,kind:'todo',done:false,notified:false,createdAt:Date.now()},...list];
        if(!ntSave(next))throw new Error('Could not save the note. Check your browser storage and try again.');
      }catch(error){
        if(written)ntDeleteImages(added.map(([key])=>key));
        message=written||!added.length?error.message:'Could not store the images. Check your browser storage and try again.';
        saving=false;renderImages();
        return;
      }
      saving=false;close();
      if(draft?.onSave)draft.onSave();
      else if(orig)notePage();
      else{
        const quickTitle=document.getElementById('ov-note-title'),status=document.getElementById('ov-note-status');
        if(quickTitle)quickTitle.value='';
        if(status)status.textContent='Note saved';
      }
    });
    renderImages();
    ntBindFormatting(bd,'ne-desc');
  };
  render();first=values();document.body.append(bd);bd.querySelector(draft?.focusDetails||draftTitle?'#ne-desc':'#ne-title').focus();
  if(loading)ntReadImages(originalRefs).then(blobs=>{savedBlobs=blobs},()=>{message='Could not load saved images.'}).finally(()=>{
    loading=false;
    if(bd.isConnected)renderImages();
  });
  const pasteImages=async files=>{
    if(!files.length||reading||saving)return;
    const issues=new Set();
    reading=true;message='';renderImages();
    for(const file of files){
      if(!bd.isConnected)return;
      if(refs.length>=NT_IMAGE_MAX){issues.add('A note can have up to 6 images.');break}
      if(!NT_IMAGE_TYPES.includes(file.type)){issues.add('Choose a PNG, JPEG, WebP, GIF, or AVIF image.');continue}
      if(file.size>NT_IMAGE_BYTES){issues.add('Each image must be 10 MB or smaller.');continue}
      const preview=new Image(),url=URL.createObjectURL(file);
      try{preview.src=url;await preview.decode()}
      catch{issues.add(`Could not read ${file.name} as an image.`);continue}
      finally{URL.revokeObjectURL(url)}
      if(!bd.isConnected)return;
      const id=crypto.randomUUID();
      pendingBlobs.set(id,file);
      refs.push({id,name:file.name&&file.name!=='image.png'?file.name:'Pasted image'});
    }
    reading=false;message=[...issues].join(' ')||'Image pasted. Save to keep it.';renderImages();
  };
  bd.addEventListener('paste',ev=>{
    const files=ntClipboardImages(ev.clipboardData);
    if(!files.length)return;
    ev.preventDefault();
    void pasteImages(files);
  });
  bd.addEventListener('click',ev=>{
    if(ev.target===bd){leave();return}
    const b=ev.target.closest('[data-ne]');if(!b)return;
    const act=b.dataset.ne;
    edText=bd.querySelector('#ne-title')?.value??edText;
    edDesc=bd.querySelector('#ne-desc')?.value??edDesc;
    if(act==='close'){leave();return}
    if(saving)return;
    if(act==='remove-image'){
      const key=b.dataset.imageId;
      refs=refs.filter(ref=>ref.id!==key);
      pendingBlobs.delete(key);
      if(urls.has(key)){URL.revokeObjectURL(urls.get(key));urls.delete(key)}
      message='';renderImages();
      bd.querySelector('#ne-desc').focus();
      return;
    }
    if(act==='del'){ntConfirmDel(id,close);return}
    if(act==='date'){calPick(edDay||ntTodayIso(),iso=>{edDay=iso;render()});return}
    if(act==='clear-date'){edDay='';edTime='';render();return}
    if(act==='time'){ntTimePick(edTime,tm=>{edTime=tm;render()});return}
    if(act==='t2359'){edTime=edTime==='23:59'?'':'23:59';render();return}
    if(act==='ins-bullet'||act==='ins-todo'){
      const ta=bd.querySelector('#ne-desc');if(!ta)return;
      const prefix=act==='ins-todo'?'- [ ] ':'- ';
      const pos=ta.selectionStart??ta.value.length;
      const before=ta.value.slice(0,pos),after=ta.value.slice(ta.selectionEnd??pos);
      const nl=before&&!before.endsWith('\n')?'\n':'';
      ta.value=before+nl+prefix+after;
      const np=pos+nl.length+prefix.length;
      ta.focus();ta.setSelectionRange(np,np);
      ta.dispatchEvent(new Event('input',{bubbles:true}));
    }
  });
  window.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!ev.defaultPrevented&&document.body.lastElementChild===bd)leave()},{signal:keys.signal});
  /* Undo in the editor covers typing, the Bullet and Task buttons, and the title. Quick typing counts as one step. */
  const field=k=>bd.querySelector(k==='t'?'#ne-title':'#ne-desc'),snap=k=>({t:field('t').value,d:field('d').value,k,c:field(k).selectionEnd});
  let past=[],future=[],last=snap('d'),typed=0,findAt=0;bd.addEventListener('click',ev=>{if(ev.target.closest('[data-ne^=ins]'))typed=0},{signal:keys.signal,capture:true});
  bd.addEventListener('input',ev=>{
    const k=ev.target===field('t')?'t':ev.target===field('d')?'d':'';if(!k)return;
    if(Date.now()-typed>600||k!==last.k)past.push(last);
    typed=Date.now();if(past.length>200)past.shift();future=[];last=snap(k);
  },{signal:keys.signal});
  const travel=(from,to)=>{if(!from.length)return;to.push(last);last=from.pop();field('t').value=last.t;field('d').value=last.d;const el=field(last.k);el.focus();el.setSelectionRange(last.c,last.c);typed=0;const n=bd.querySelector('#ne-cnt');if(n)n.textContent=`${last.d.length}/1500`};
  ntBindKeys(bd,keys.signal,{
    can:redo=>!!(redo?future:past).length,undo:()=>travel(past,future),redo:()=>travel(future,past),
    all(){const el=document.activeElement===field('t')?field('t'):field('d');el.focus();el.select()},
    save(){bd.querySelector('#nt-ed-form').requestSubmit()},
    find(q,move){
      const el=field('d'),low=el.value.toLowerCase(),hits=[];if(!q)return [0,0];
      for(let i=low.indexOf(q.toLowerCase());i>=0;i=low.indexOf(q.toLowerCase(),i+q.length))hits.push(i);
      if(!hits.length)return [0,0];
      findAt=move?(findAt+move+hits.length)%hits.length:0;
      const input=document.activeElement;el.focus();el.setSelectionRange(hits[findAt],hits[findAt]+q.length);input?.focus?.();
      return [findAt+1,hits.length];
    }
  });
  if(draft?.images)void pasteImages(draft.images);
}
