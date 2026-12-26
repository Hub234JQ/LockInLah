let OV_DET={id:'',pid:'',from:'overview'};
function ovMatchClass(e){
  const list=ovGetClasses();
  const findIn=text=>{
    const up=String(text||'').toUpperCase();
    for(const d of list)for(const c of d.items){
      const code=String(c.mod||'').trim().toUpperCase();
      if(code&&!c.elearn&&new RegExp('\\b'+code.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b').test(up))return {...c,dayLabel:d.label};
    }
    return null;
  };
  return findIn(e.title)||findIn(e._pname);
}
function ovWeekNum(iso){
  const s=ovDay(ovW1()||OV_Y2S2_START),d=ovDay(iso);
  const w=Math.floor((d-s)/(7*864e5))+1;
  return w>=1&&w<=OV_Y2S2_WEEKS?w:0;
}
function ovCloseDetailModal(){
  document.getElementById('ov-det-bd')?.remove();
}
function ovDetailPage(id,pid,from){
  if(signedOutVisitor())return home();
  const usePid=pid||OV_DET.pid||(tkPid()||'aml');
  const useId=id||OV_DET.id;
  if(from)OV_DET.from=from;
  OV_DET.id=useId;OV_DET.pid=usePid;
  const proj=ovAllProjects().find(p=>p.id===usePid)||{id:usePid,name:usePid.toUpperCase()};
  const ev=ovLoadProj(usePid).find(x=>x.id===useId);
  if(!ev){ovCloseDetailModal();return}
  document.getElementById('ov-det-bd')?.remove();
  const e={...ev,_pid:usePid,_pname:proj.name};
  const d=ovDay(e.date),n=ovIn(e.date),k=OV_KINDS[e.kind]?e.kind:'other',dn=ovIsDone(e);
  const wk=ovWeekNum(e.date),cls=ovMatchClass(e);
  const fullDate=d.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const cdCls=dn?' done':n<0?' past':n<=7?' soon':'';
  const cdTxt=dn?'✓ Done':ovWhen(n);
  const isSunDue=(k==='deadline'||(k==='test'&&e.tProctor==='non-proctored'))&&d.getDay()===0;
  const checks=Array.isArray(e.checks)?e.checks:[];
  const doneC=checks.filter(x=>x.done).length;
  const testBits=k==='test'?[
    e.tProctor&&OV_TEST_PROCTOR[e.tProctor]?OV_TEST_PROCTOR[e.tProctor]:'',
    e.tBook&&OV_TEST_BOOK[e.tBook]&&e.tProctor!=='non-proctored'?OV_TEST_BOOK[e.tBook]:'',
    e.tFmt&&OV_TEST_FMT[e.tFmt]&&e.tProctor!=='non-proctored'?OV_TEST_FMT[e.tFmt]:''
  ].filter(Boolean):[];
  const bd=document.createElement('div');
  bd.id='ov-det-bd';bd.className='ov-mbd';
  bd.innerHTML=`<div class="ov-mcard ov-det-modal" id="ov-det-modal" role="dialog" aria-modal="true" aria-label="Event details">
    <div class="ov-det-header">
      <div class="ov-det-heading"><h3>Event details</h3><small class="mut">${esc(proj.name)}${wk?' · Week '+wk:''}</small></div>
      <div class="ov-det-actions">
        <button type="button" class="chip${dn?' on':''}" data-ovd="done">${dn?'✓ Done':'Mark done'}</button>
        <button type="button" class="sem-ebtn" data-ovd="edit" title="Edit event" aria-label="Edit event">${ic('pencil')}</button>
        <button type="button" class="sem-ebtn" data-ovd="del" title="Delete event" aria-label="Delete event">${ic('trash')}</button>
      </div>
      <button type="button" class="sem-ebtn ov-det-close" data-ovd="close" aria-label="Close"><span aria-hidden="true">×</span></button>
    </div>
    <section class="ov-det-hero k-${k}" style="padding:16px 18px">
      <div class="ov-det-top"><div><h2 style="font-size:19px">${esc(e.title)}</h2><div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:5px">${ovItemTags(e,true)}</div></div><span class="ov-det-cd${cdCls}">${esc(cdTxt)}</span></div>
      <div class="ov-det-meta">
        <div class="ov-det-box"><small>Date</small><b>${esc(fullDate)}</b>${isSunDue?'<small>Due Sun 23:59 · refer to PDF</small>':''}</div>
        <div class="ov-det-box"><small>${k==='test'?'Test details':'Category'}</small><b>${esc(testBits.length?testBits.join(' · '):OV_KINDS[k])}</b></div>
        ${NEW_DESIGN&&!isSunDue&&!cls?'':`<div class="ov-det-box"><small>${isSunDue?'Submission / Online':'Class slot'}</small><b>${isSunDue?'Online · Sun 23:59':cls?`${esc(cls.dayLabel)} · ${esc(ovFmtTimeRange(cls.time,TT.use24))}`:'—'}</b>${!isSunDue&&cls?`<small>${esc(cls.loc)}${cls.lec?' · '+esc(cls.lec):''}</small>`:''}</div>`}
      </div>
    </section>
    <div class="ov-det-grid" style="margin-top:0">
      <div class="ov-det-box" style="padding:12px 14px"><div class="ov-det-section-heading"><small style="font-size:12px">Description &amp; Notes</small><button type="button" class="sem-ebtn" data-ovd="edit" title="Edit description" aria-label="Edit description">${ic('pencil')}</button></div>
        ${e.desc?`<p class="ov-det-desc" style="font-size:13px">${esc(e.desc)}</p>`:`<p class="mut" style="margin:6px 0 0;font-size:12.5px">No description yet.</p>`}
      </div>
      <div class="ov-det-box" style="padding:12px 14px"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><small style="font-size:12px">Afterthought</small><small id="ov-after-st" class="mut">${e.after?'Saved':'Optional'}</small></div>
        <textarea id="ov-after" class="nt-det-ta" maxlength="2000" placeholder="How did it go? What would you do differently next time?" aria-label="Afterthought" style="margin-top:8px">${esc(e.after||'')}</textarea>
        ${checks.length?`<ul class="ov-chk-list">${checks.map((c,i)=>`<li class="${c.done?'done':''}"><input type="checkbox" data-ov-chk="${i}" ${c.done?'checked':''} aria-label="${esc(c.text)}"><span>${esc(c.text)}</span><button type="button" class="ov-chk-del" data-ovd-del="${i}" title="Remove" aria-label="Remove">✕</button></li>`).join('')}</ul>`:''}
      </div>
    </div>
  </div>`;
  document.body.append(bd);
  {const ta=bd.querySelector('#ov-after'),st=bd.querySelector('#ov-after-st');let tm;
    ta?.addEventListener('input',()=>{st.textContent='Saving…';clearTimeout(tm);tm=setTimeout(()=>{const v=ta.value.slice(0,2000);ovSaveProj(usePid,ovLoadProj(usePid).map(x=>x.id===useId?{...x,after:v}:x));st.textContent=v?'Saved':'Optional'},500)})}
  const f=bd.querySelector('#ov-chk-form');
  if(f)f.onsubmit=ev2=>{
    ev2.preventDefault();
    const inp=bd.querySelector('#ov-chk-in'),txt=(inp?.value||'').trim().slice(0,120);
    if(!txt)return;
    const list=ovLoadProj(usePid);
    ovSaveProj(usePid,list.map(x=>x.id===useId?{...x,checks:[...(Array.isArray(x.checks)?x.checks:[]),{text:txt,done:false}]}:x));
    ovDetailPage(useId,usePid);
  };
  bd.querySelectorAll('[data-ov-chk]').forEach(cb=>{
    cb.onchange=()=>{
      const idx=Number(cb.dataset.ovChk),list=ovLoadProj(usePid);
      ovSaveProj(usePid,list.map(x=>{
        if(x.id!==useId)return x;
        const arr=(Array.isArray(x.checks)?x.checks:[]).map((c,i)=>i===idx?{...c,done:cb.checked}:c);
        return {...x,checks:arr};
      }));
      ovDetailPage(useId,usePid);
    };
  });
  bd.addEventListener('click',ev2=>{
    if(ev2.target===bd){ovCloseDetailModal();return}
    const delBtn=ev2.target.closest('[data-ovd-del]');
    if(delBtn){
      const idx=Number(delBtn.dataset.ovdDel),list=ovLoadProj(usePid);
      ovSaveProj(usePid,list.map(x=>x.id===useId?{...x,checks:(Array.isArray(x.checks)?x.checks:[]).filter((_,i)=>i!==idx)}:x));
      ovDetailPage(useId,usePid);return;
    }
    const btn=ev2.target.closest('[data-ovd]');if(!btn)return;
    const act=btn.dataset.ovd;
    if(act==='close')ovCloseDetailModal();
    else if(act==='done'){
      const nextDone=!ovIsDone(e);
      ovSaveProj(usePid,ovLoadProj(usePid).map(x=>x.id===useId?{...x,done:nextDone,reopenedAt:nextDone?0:Date.now()}:x));
      {const y=scrollY;if(VIEW==='timetable')timetablePage();else if(VIEW==='overview')overviewPage();scrollTo({top:y,behavior:'instant'})}
      ovDetailPage(useId,usePid);
    }
    else if(act==='edit'){
      ovCloseDetailModal();
      ovEditEvent(e,usePid,true);
    }else if(act==='del')showModal('Delete this date?',`${esc(e.title)} · ${esc(ovNice(e.date))}. This cannot be undone.`,'Delete',()=>{
      ovSaveProj(usePid,ovLoadProj(usePid).filter(x=>x.id!==useId));
      ovCloseDetailModal();
      if(VIEW==='timetable'){TT.msg='Deleted event.';timetablePage()}else{OV.msg='Deleted event.';overviewPage()}
    },true);
  });
  const onKey=ev2=>{if(ev2.key==='Escape'){ovCloseDetailModal();document.removeEventListener('keydown',onKey)}};
  document.addEventListener('keydown',onKey);
}
/* Ask before an editor pop-up closes with changes that are not saved. */
function askUnsaved(bd,onSave,onLeave){
  if(bd.querySelector('.unsaved-bd'))return;
  const back=document.activeElement,box=document.createElement('div');box.className='ov-mbd unsaved-bd';
  box.innerHTML=`<div class="ov-mcard unsaved-card" role="alertdialog" aria-modal="true" aria-labelledby="unsaved-t"><h3 id="unsaved-t">Save your changes?</h3><p class="mut">You edited this but haven’t saved it.</p>
    <div class="unsaved-acts"><button type="button" class="btn" data-un="save">Save</button><button type="button" class="btn alt" data-un="leave">Don’t save</button><button type="button" class="btn alt" data-un="stay">Keep editing</button></div></div>`;
  const stay=()=>{box.remove();if(back?.isConnected)back.focus()};
  box.addEventListener('click',ev=>{
    ev.stopPropagation();
    const act=ev.target===box?'stay':ev.target.closest('[data-un]')?.dataset.un;if(!act)return;
    if(act==='stay'){stay();return}
    box.remove();if(act==='save')onSave();else onLeave();
  });
  box.addEventListener('keydown',ev=>{ev.stopPropagation();if(ev.key==='Escape'){ev.preventDefault();stay()}
    if(ev.key==='Tab'){const all=[...box.querySelectorAll('button')],i=all.indexOf(document.activeElement);ev.preventDefault();all[(i+(ev.shiftKey?-1:1)+all.length)%all.length].focus()}});
  bd.append(box);box.querySelector('button').focus();
}
function ovCloseModal(){
  document.getElementById('ov-modal-bd')?.remove();
  OV.edit=null;OV.form=false;OV.prefillDate='';
  TT.edit=null;TT.editPid='';TT.form=false;TT.prefillDate='';
}
function ovEditEvent(event,pid,projectPicker){
  if(projectPicker){TT.edit=event.id;TT.editPid=pid}else{OV.edit=event.id}
  ovOpenModal(event,projectPicker);
}
function ovOpenModal(e,allMode){
  document.getElementById('ov-modal-bd')?.remove();
  const v=e?{...e,tProctor:e.kind==='test'&&!e.tProctor?'proctored':(e.tProctor||'')}:{title:'',date:(allMode?TT.prefillDate:OV.prefillDate)||'',kind:'test',tProctor:'proctored',tBook:'',tFmt:'',desc:''};
  const isTest=(v.kind||'test')==='test';
  const projs=allMode?ovAllProjects():[];
  const defPid=(e&&!e.projectPinned?ovNamedProject(e.title,projs)?.id:'')||
    e?._pid||(allMode&&TT.editPid)||(VIEW==='timetable'&&TT.proj!=='all'?TT.proj:(tkPid()||'aml'));
  const shortProctor={'proctored':'In person','non-proctored':'Online'};
  const shortBook={'open':'Open','closed':'Closed'};
  const shortFmt={'mcq-saq':'MCQ + SAQ','practical':'Practical','both':'Both'};
  const pillRow=(label,id,map,cur)=>`<div class="ov-mprow"><span>${label}</span><input type="hidden" id="${id}" value="${esc(cur||'')}"><div class="ov-mpgrp" data-mp="${id}">${Object.entries(map).filter(([k])=>k).map(([k,l])=>`<button type="button" class="chip${cur===k?' on':''}" data-mpv="${esc(k)}">${esc(l)}</button>`).join('')}</div></div>`;
  const bd=document.createElement('div');
  bd.id='ov-modal-bd';bd.className='ov-mbd';
  bd.innerHTML=`<div class="ov-mcard" id="ov-modal" role="dialog" aria-modal="true" aria-label="${e?'Edit event':'Add event'}">
    <div class="ov-mhead"><h3 style="display:flex;align-items:center;gap:8px">${ic('calendar')} ${e?'Edit event':'Add event'}</h3><button type="button" class="ov-mx" data-ovm="close" aria-label="Close">✕</button></div>
    <div class="ov-mfields">
      ${allMode?`<div class="ov-mrow-pt"><div class="field"><label for="ov-proj">Project</label><select id="ov-proj">${projs.map(p=>`<option value="${esc(p.id)}"${p.id===defPid?' selected':''}>${esc(p.name)}</option>`).join('')}</select></div><label class="field">Title<input id="ov-title" type="text" maxlength="100" placeholder="e.g. MLO · Test 1 (40%)" value="${esc(v.title)}" required></label></div>`
        :`<label class="field">Title<input id="ov-title" type="text" maxlength="100" placeholder="e.g. MLO · Test 1 (40%)" value="${esc(v.title)}" required></label>`}
      <div class="ov-mrow2">
        <label class="field">Date<span class="ov-dwrap"><input id="ov-date" type="text" autocomplete="off" maxlength="40" placeholder="e.g. 17 Dec" value="${esc(v.date?ovNice(v.date):'')}" required><button type="button" class="ov-cal" data-ovm="cal" title="Pick on a calendar" aria-label="Pick on a calendar">${ic('calendar')}</button><input type="date" id="ov-dpick" tabindex="-1" aria-hidden="true" value="${esc(v.date)}"></span></label>
        <label class="field">Type<select id="ov-kind">${Object.entries(OV_KINDS).map(([k,l])=>`<option value="${k}"${k===v.kind?' selected':''}>${l}</option>`).join('')}</select></label>
      </div>
      <p id="ov-dhint" class="ov-dhint" style="margin:-2px 0 0;font-size:12px" aria-live="polite"></p>
      <div id="ov-tmeta" class="ov-mpills"${isTest?'':' hidden'}>
        <div class="ov-mp2">
          ${pillRow('Where','ov-tproctor',shortProctor,v.tProctor)}
          <div id="ov-tbook-wrap"${v.tProctor==='non-proctored'?' hidden':''}>${pillRow('Book','ov-tbook',shortBook,v.tBook)}</div>
        </div>
        <div id="ov-tfmt-wrap"${v.tProctor==='non-proctored'?' hidden':''}>${pillRow('Format','ov-tfmt',shortFmt,v.tFmt)}</div>
      </div>
      <label class="field">Description<textarea id="ov-desc" rows="2" maxlength="400" placeholder="Topics covered, venue, or notes (optional)">${esc(v.desc||'')}</textarea></label>
    </div>
    <div class="ov-mfoot">
      ${e?`<button type="button" class="btn alt" data-ovm="del" style="color:#f39ca3">Delete</button>`:'<span></span>'}
      <div class="ov-mfoot-r"><button type="button" class="btn alt" data-ovm="close">Cancel</button><button type="button" class="btn" data-ovm="save">${e?'Save':'Add'}</button></div>
    </div>
  </div>`;
  document.body.append(bd);
  ovHint();
  const values=()=>JSON.stringify([...bd.querySelectorAll('input,select,textarea')].map(el=>el.value)),first=values();
  const leave=()=>{if(values()===first)ovCloseModal();else askUnsaved(bd,()=>bd.querySelector('[data-ovm="save"]').click(),ovCloseModal)};
  const titleEl=bd.querySelector('#ov-title'),dateEl=bd.querySelector('#ov-date'),kindEl=bd.querySelector('#ov-kind'),pickEl=bd.querySelector('#ov-dpick');
  titleEl?.focus();
  dateEl?.addEventListener('input',ovHint);
  titleEl?.addEventListener('input',()=>titleEl.setCustomValidity(''));
  kindEl?.addEventListener('change',()=>{const m=bd.querySelector('#ov-tmeta');if(m)m.hidden=kindEl.value!=='test'});
  pickEl?.addEventListener('change',()=>{if(dateEl&&pickEl.value){dateEl.value=ovNice(pickEl.value);ovHint()}});
  bd.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'){ev.preventDefault();leave()}
    else if(ev.key==='Enter'&&(ev.target.id==='ov-title'||ev.target.id==='ov-date')){ev.preventDefault();ovSaveForm(allMode)}
  });
  bd.addEventListener('click',ev=>{
    if(ev.target===bd){leave();return}
    const mpBtn=ev.target.closest('[data-mpv]');
    if(mpBtn){
      const grp=mpBtn.closest('[data-mp]'),hid=bd.querySelector('#'+grp.dataset.mp);
      const val=mpBtn.dataset.mpv,next=hid.value===val?'':val;
      hid.value=next;
      grp.querySelectorAll('[data-mpv]').forEach(x=>x.classList.toggle('on',x.dataset.mpv===next));
      if(grp.dataset.mp==='ov-tproctor'){
        const wrap=bd.querySelector('#ov-tbook-wrap');
        if(wrap)wrap.hidden=next==='non-proctored';
        const fwrap=bd.querySelector('#ov-tfmt-wrap');
        if(fwrap)fwrap.hidden=next==='non-proctored';
        if(next==='non-proctored'){
          const bh=bd.querySelector('#ov-tbook');if(bh)bh.value='';
          bd.querySelectorAll('[data-mp="ov-tbook"] [data-mpv]').forEach(x=>x.classList.remove('on'));
          const fh=bd.querySelector('#ov-tfmt');if(fh)fh.value='';
          bd.querySelectorAll('[data-mp="ov-tfmt"] [data-mpv]').forEach(x=>x.classList.remove('on'));
        }
      }
      return;
    }
    const btn=ev.target.closest('[data-ovm]');if(!btn)return;
    const act=btn.dataset.ovm;
    if(act==='close')leave();
    else if(act==='save')ovSaveForm(allMode);
    else if(act==='cal'){const cur=ovParseDate(dateEl?.value||'')||v.date||'';calPick(cur,iso=>{if(dateEl){dateEl.value=ovNice(iso);ovHint()}if(pickEl)pickEl.value=iso})}
    else if(act==='del'&&e){
      const pid=e._pid||(allMode?TT.editPid:(tkPid()||'aml'))||(tkPid()||'aml');
      ovSaveProj(pid,ovLoadProj(pid).filter(x=>x.id!==e.id));
      const wasDet=VIEW==='ov-detail';
      ovCloseModal();
      if(wasDet){if(OV_DET.from==='timetable')timetablePage();else overviewPage()}
      else if(VIEW==='timetable'){TT.msg='Deleted event.';timetablePage()}else{OV.msg='Deleted event.';overviewPage()}
    }
  });
}
function ovSaveForm(allMode){
  const t=document.getElementById('ov-title'),d=document.getElementById('ov-date'),k=document.getElementById('ov-kind');if(!t||!d)return;
  const title=t.value.trim().slice(0,100),kind=OV_KINDS[k?.value]?k.value:'test';
  const date=ovParseDate(d.value);
  if(!title){t.setCustomValidity('Enter a title.');t.focus();t.reportValidity();return}if(!date){d.focus();ovHint();d.setAttribute('aria-invalid','true');const h=document.getElementById('ov-dhint');if(h&&!d.value.trim()){h.className='ov-dhint bad';h.textContent='Type a date, e.g. 17/12 or 17 Dec.'}return}
  const tp=document.getElementById('ov-tproctor')?.value||'',tb=tp==='non-proctored'?'':(document.getElementById('ov-tbook')?.value||''),tf=tp==='non-proctored'?'':(document.getElementById('ov-tfmt')?.value||'');
  const desc=(document.getElementById('ov-desc')?.value||'').trim().slice(0,400);
  const meta={...(allMode?{projectPinned:true}:{}),...(kind==='test'?{tProctor:OV_TEST_PROCTOR[tp]?tp:'',tBook:OV_TEST_BOOK[tb]?tb:'',tFmt:OV_TEST_FMT[tf]?tf:''}:{tProctor:'',tBook:'',tFmt:''}),desc};
  if(allMode){
    const project=document.getElementById('ov-proj');
    const newPid=project?.value||(tkPid()||'aml');
    const oldPid=TT.editPid||newPid;
    const target=ovLoadProj(newPid);
    if((!TT.edit||oldPid!==newPid)&&target.length>=200){
      project?.setCustomValidity('This project already has 200 events. Choose a different project.');
      project?.reportValidity();
      project?.addEventListener('change',()=>project.setCustomValidity(''),{once:true});
      return;
    }
    let editId=TT.edit;
    if(TT.edit){
      if(oldPid!==newPid){
        const oldList=ovLoadProj(oldPid),orig=oldList.find(e=>e.id===TT.edit);
        if(!orig){ovCloseModal();return}
        if(target.some(e=>e.id===editId))editId=crypto.randomUUID();
        ovSaveProj(newPid,[...target,{...orig,id:editId,title,date,kind,...meta}]);
        if(!ovLoadProj(newPid).some(e=>e.id===editId)){fileResult('Timetable','Could not move the event.');return}
        ovSaveProj(oldPid,oldList.filter(e=>e.id!==TT.edit));
      }else{
        ovSaveProj(newPid,target.map(e=>e.id===TT.edit?{...e,title,date,kind,...meta}:e));
      }
    }else{
      ovSaveProj(newPid,[...target,{id:crypto.randomUUID(),title,date,kind,...meta}]);
    }
    const wasDet=VIEW==='ov-detail';
    ovCloseModal();
    if(wasDet&&editId)ovDetailPage(editId,newPid);
    else if(VIEW==='timetable')timetablePage();else overviewPage();
    return;
  }
  const list=ovLoad(),wasEdit=!!OV.edit,wasDet=VIEW==='ov-detail',editId=OV.edit;
  if(OV.edit&&list.some(e=>e.id===OV.edit))ovSave(list.map(e=>e.id===OV.edit?{...e,title,date,kind,...meta}:e));
  else ovSave([...list,{id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),title,date,kind,...meta}]);
  ovCloseModal();
  if(wasDet&&editId)ovDetailPage(editId,tkPid()||'aml');
  else overviewPage();
  if(!wasEdit){
    document.querySelector('[data-a="ov-new"]')?.focus({preventScroll:true});
    if(!list.length)offerTimelineReminders();
  }
}
