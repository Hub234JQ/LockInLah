const NT_PAGE={noDate:true,date:'',time:'',inHrs:0,showDesc:false,pendingOnly:false,showHistory:false,draftText:'',draftDesc:''};
function notePage(){
  VIEW='note';
  const tod=ntTodayIso();
  if(!NT_PAGE.date||!ovValidDate(NT_PAGE.date))NT_PAGE.date=tod;
  const sel=NT_PAGE.date,all=ntLoad();
  const activeNotes=all.filter(x=>!x.done).sort((a,b)=>(a.day||'').localeCompare(b.day||'')||(a.time||'99:99').localeCompare(b.time||'99:99'));
  const noteList=NT_PAGE.pendingOnly?activeNotes:all.filter(x=>!x.done||(x.doneAt||0)>Date.now()-864e5).sort((a,b)=>(a.done?1:0)-(b.done?1:0)||(a.day||'').localeCompare(b.day||'')||(a.time||'99:99').localeCompare(b.time||'99:99'));
  const historyList=all.filter(x=>x.done).sort((a,b)=>(b.day||'').localeCompare(a.day||'')||(b.createdAt||0)-(a.createdAt||0));
  const upTT=ntUpcomingTimetable();
  const fmtDay=iso=>{try{return new Date(iso+'T00:00:00').toLocaleDateString([],{weekday:'short',day:'numeric',month:'short',year:'numeric'})}catch{return iso}};
  const fmtShort=iso=>{try{return new Date(iso+'T00:00:00').toLocaleDateString([],{weekday:'short',day:'numeric',month:'short'})}catch{return iso}};
  const shiftDay=(iso,delta)=>{const d=new Date(iso+'T00:00:00');d.setDate(d.getDate()+delta);return ovIso(d)};
  const noteRowHTML=(it,showDate=true)=>{
    const pc=!it.done&&it.day?ntPrioCls(it.day):'';
    const count=ntImageRefs(it).length;
    return `<li class="nt-row${it.done?' done':''}${pc}">
    <input type="checkbox" class="ov-done-cb" data-np-chk="${esc(it.id)}"${it.done?' checked':''} aria-label="Mark done">
    <div class="nt-row-b nt-click" data-np="view" data-v="${esc(it.id)}" role="button" tabindex="0" title="View details">
      <b>${esc(it.text)}</b>
      ${it.desc?`<span class="nt-row-desc">${esc(it.desc)}</span>`:''}
      <small>${count?`<span>${count} image${count===1?'':'s'}</span>`:''}${showDate&&it.day?`<span class="nt-tag${pc}">${esc(it.day===tod?'Today':fmtShort(it.day))}${!it.done&&it.day<tod?' · tick when done':''}</span>`:''}${it.time?`<span>🔔 ${esc(it.time==='23:59'?'23:59':ntFmtTime12(it.time)||it.time)}</span>`:''}${it.notified&&!it.done?'<span>· Reminded</span>':''}</small>
    </div>
    <div class="nt-acts">
      <button type="button" class="btn alt nt-ic" style="${it.done?'background:var(--okz);border-color:var(--ok);color:var(--ok)':''}" data-np="toggle" data-v="${esc(it.id)}" title="${it.done?'Mark pending':'Mark done'}" aria-label="${it.done?'Mark pending':'Mark done'}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/></svg></button>
      <button type="button" class="btn alt nt-ic" data-np="edit" data-v="${esc(it.id)}" title="Edit note" aria-label="Edit note">${ic('pencil')}</button>
      <button type="button" class="btn alt nt-ic" style="color:var(--no)" data-np="del" data-v="${esc(it.id)}" title="Delete" aria-label="Delete">${ic('trash')}</button>
    </div>
  </li>`;
  };
  app.innerHTML=`<div class="dashboard-head nt-page-head">
    <div class="nt-page-title"><h2>${ic('file')} Note</h2><p class="mut">Notes, reminders and deadlines</p></div>
    <div class="project-strip compact-view-switch nt-page-views" role="group" aria-label="Note view">
      <button type="button" class="chip${NT_PAGE.showHistory?'':' on'}" aria-pressed="${!NT_PAGE.showHistory}" data-np="tab-cur">Current</button>
      <button type="button" class="chip${NT_PAGE.showHistory?' on':''}" aria-pressed="${NT_PAGE.showHistory}" data-np="tab-hist">History <span class="project-count">${historyList.length}</span></button>
    </div>
    ${ntBellBtnHTML(ic('bell'))}
  </div>
  ${NT_PAGE.showHistory?'':`<form class="nt-add" id="np-form" style="margin-bottom:14px;background:var(--zone)">
    <div class="nt-add-row">
      <input id="np-text" type="text" aria-label="New note" maxlength="160" value="${esc(NT_PAGE.draftText||'')}" placeholder="${NT_PAGE.noDate?'Add a note…':'Add a note for '+(sel===tod?'Today ('+fmtShort(sel)+')':fmtShort(sel))+'…'}" required>
      <button type="submit" class="btn" style="min-height:38px;padding:0 16px;font-size:13px;border-radius:10px;white-space:nowrap">＋ Add</button>
    </div>
    ${NT_PAGE.showDesc?`<div class="nt-detail-field"><textarea id="np-desc" class="nt-det-ta" aria-label="Details" maxlength="1500" placeholder="${NT_DETAILS_HINT}">${esc(NT_PAGE.draftDesc||'')}</textarea></div>`:''}
    <div class="nt-add-meta">
      <div class="nt-grp">
        ${NT_PAGE.noDate?`<button type="button" class="chip nt-pre on" data-np="nodate" aria-pressed="true" title="Stays until you tick it done">No date</button><button type="button" class="chip nt-pre" data-np="nodate" title="Add a date">${ic('calendar')} Add date</button>`:`<button type="button" class="chip nt-pre" data-np="nodate" title="Remove the date">✕ Date</button>
        <button type="button" class="chip nt-pre" data-np="prev" title="Previous day" aria-label="Previous day">‹</button>
        <button type="button" class="chip nt-pre on" data-np="pick-date" title="Choose date">${ic('calendar')} <span>${esc(sel===tod?'Today · '+fmtShort(sel):fmtShort(sel))}</span></button>
        <button type="button" class="chip nt-pre" data-np="next" title="Next day" aria-label="Next day">›</button>
        ${sel!==tod?'<button type="button" class="chip nt-pre" data-np="today">Today</button>':''}`}
      </div>
      <span class="nt-vsep" aria-hidden="true"></span>
      <div class="nt-grp">
        <button type="button" class="chip nt-pre${NT_PAGE.time?' on':''}" data-np="pick-time" title="Pick reminder time">🕐 ${NT_PAGE.time?esc(NT_PAGE.time==='23:59'?'23:59':ntFmtTime12(NT_PAGE.time)):'Time'}</button>
        <button type="button" class="chip nt-pre${NT_PAGE.time==='23:59'?' on':''}" data-np="tpre" data-v="23:59">23:59</button>
        <button type="button" class="chip nt-pre${NT_PAGE.inHrs?' on':''}" data-np="pick-in" title="Remind in 1 to 12 hours">⏱ ${NT_PAGE.inHrs?`In ${NT_PAGE.inHrs} hr${NT_PAGE.inHrs>1?'s':''}`:'In 1 hr ▾'}</button>
        <button type="button" class="chip nt-pre${NT_PAGE.showDesc?' on':''}" data-np="toggle-desc" title="Add extra details">+ Details</button>
      </div>
    </div>
  </form>`}
  ${NT_PAGE.showHistory?`<section class="nt-day-card">
    <div class="nt-day-head">
      <h3>History <span class="nt-tag">${historyList.length}</span></h3>
      <div class="row" style="gap:6px;align-items:center">
        ${historyList.length?'<button type="button" class="chip nt-pre" style="color:var(--no)" data-np="clear-hist">Clear history</button>':''}
      </div>
    </div>
    ${historyList.length?`<ul class="nt-list nt-2x2">${historyList.map(it=>noteRowHTML(it,true)).join('')}</ul>`:'<div class="nt-empty"><span>🕒 No note history yet</span><small>Completed and past notes will be saved here until you clear them.</small></div>'}
  </section>`:`<div class="nt-page-grid">
    <section class="nt-day-card">
      <div class="nt-day-head">
        <h3>Note <span class="nt-tag">${activeNotes.length}</span></h3>
        <div class="row" style="gap:6px;align-items:center">
          <button type="button" class="chip nt-pre${NT_PAGE.pendingOnly?' on':''}" data-np="pending">Pending</button>
        </div>
      </div>
      <div class="nt-card-body">
        ${noteList.length?`<ul class="nt-list" style="max-height:none;overflow:visible">${noteList.map(it=>noteRowHTML(it,true)).join('')}</ul>`:'<div class="nt-empty"><span>✨ No active notes</span><small>Add a note above or restore one from History.</small></div>'}
      </div>
    </section>
    <section class="nt-day-card">
      <div class="nt-day-head"><h3>Upcoming <span class="nt-tag">${upTT.length}</span></h3><div class="row" style="gap:6px;align-items:center"><small>${ntPopDays()===365?'All semester':'Next '+ntPopDays()+' days'}</small><button type="button" class="chip nt-pre" data-a="timetable-open">Timetable ↗</button></div></div>
      <div class="nt-card-body">
        ${upTT.length?`<ul class="nt-list" style="max-height:none;overflow:visible">${upTT.map(e=>{const pc=ntPrioCls(e.date);return `<li class="nt-row tt${pc}">
          
          <div class="nt-row-b nt-click" data-np="open-ev" data-v="${esc((e._pid||'')+'|'+(e.id||''))}" role="button" tabindex="0"><b>${esc(e.title)}</b><small><span class="nt-tag${pc}">${esc(e.date===tod?'Today':fmtShort(e.date))}</span>${e._pname?`<span>${esc(e._pname)}</span>`:''}<span>· ${esc(OV_KINDS[e.kind]||'Event')}</span></small></div>
        </li>`}).join('')}</ul>`:'<div class="nt-empty"><span>✨ Nothing upcoming</span><small>Upcoming Timetable tests and project deadlines will appear here.</small></div>'}
      </div>
    </section>
  </div>`}`;
  const openPasteEditor=(images=[])=>ntOpenEditModal(null,NT_PAGE.draftText,{
    focusDetails:true,images,
    day:NT_PAGE.noDate&&!NT_PAGE.time?'':NT_PAGE.date,time:NT_PAGE.time,desc:NT_PAGE.draftDesc,
    onSave(){
      Object.assign(NT_PAGE,{time:'',inHrs:0,showDesc:false,draftText:'',draftDesc:''});
      notePage();
    }
  });
  app.querySelector('#np-form')?.addEventListener('paste',ev=>{
    const images=ntClipboardImages(ev.clipboardData);
    if(!images.length)return;
    ev.preventDefault();
    openPasteEditor(images);
  });
  app.querySelector('#np-form')?.addEventListener('submit',ev=>{
    ev.preventDefault();
    const [txt,long]=ntTitleFit((document.getElementById('np-text')?.value||'').trim());if(!txt)return;
    const desc=[long,(document.getElementById('np-desc')?.value||'').trim()].filter(Boolean).join('\n\n').slice(0,1500);
    const list=ntLoad();
    list.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),text:txt,desc,day:NT_PAGE.noDate&&!NT_PAGE.time?'':NT_PAGE.date,time:NT_PAGE.time||'',kind:'todo',done:false,notified:false,createdAt:Date.now()});
    ntSave(list);
    NT_PAGE.time='';NT_PAGE.inHrs=0;NT_PAGE.showDesc=false;NT_PAGE.draftText='';NT_PAGE.draftDesc='';
    notePage();
  });
  app.querySelector('#np-text')?.addEventListener('input',ev=>{NT_PAGE.draftText=ev.target.value});
  ntBindFormatting(app,'np-desc');
  app.querySelector('#np-desc')?.addEventListener('input',ev=>{NT_PAGE.draftDesc=ev.target.value});
  app.querySelectorAll('[data-np]').forEach(b=>b.addEventListener('click',ev=>{
    ev.stopPropagation();
    const act=b.dataset.np,v=b.dataset.v||'';
    if(act==='prev'){NT_PAGE.date=shiftDay(NT_PAGE.date,-1);notePage();return}
    if(act==='next'){NT_PAGE.date=shiftDay(NT_PAGE.date,1);notePage();return}
    if(act==='today'){NT_PAGE.date=tod;notePage();return}
    if(act==='nodate'){NT_PAGE.noDate=!NT_PAGE.noDate;if(!NT_PAGE.noDate)NT_PAGE.date=tod;notePage();return}
    if(act==='goto'&&v){NT_PAGE.date=v;NT_PAGE.showHistory=false;notePage();return}
    if(act==='pending'){NT_PAGE.pendingOnly=!NT_PAGE.pendingOnly;notePage();return}
    if(act==='tab-cur'||act==='tab-hist'){
      NT_PAGE.showHistory=act==='tab-hist';
      notePage();
      app.querySelector('.nt-page-views [aria-pressed="true"]')?.focus({preventScroll:true});
      return;
    }
    if(act==='open-ev'&&v){const [pid,eid]=v.split('|');if(eid&&typeof ovDetailPage==='function')ovDetailPage(eid,pid||'',VIEW);return}
    if(act==='history'){NT_PAGE.showHistory=!NT_PAGE.showHistory;notePage();return}
    if(act==='clear-hist'){
      showModal('Clear finished notes?','All finished notes are deleted. This cannot be undone.','Clear all',()=>{ntSave(ntLoad().filter(x=>!x.done));notePage()},true);
      return;
    }
    if(act==='toggle-desc'){NT_PAGE.showDesc=!NT_PAGE.showDesc;notePage();return}
    if(act==='view'&&v){ntOpenDetailModal(v);return}
    if(act==='edit'&&v){ntOpenEditModal(v);return}
    if(act==='pick-date'){calPick(NT_PAGE.date,iso=>{NT_PAGE.date=iso;notePage()});return}
    if(act==='pick-time'){ntTimePick(NT_PAGE.time,tm=>{NT_PAGE.time=tm;NT_PAGE.inHrs=0;notePage()});return}
    if(act==='pick-in'){ntInHrsPick(NT_PAGE.inHrs||1,hrs=>{
      NT_PAGE.inHrs=hrs;
      const d=new Date(Date.now()+hrs*3600000);
      NT_PAGE.date=ovIso(d);
      NT_PAGE.time=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
      notePage();
    });return}
    if(act==='tpre'){
      NT_PAGE.time=v;NT_PAGE.inHrs=0;
      notePage();return;
    }
    if(act==='del'){ntConfirmDel(v);return}
    if(act==='toggle'){ntConfirmToggle(v,null);return}
    if(act==='ai-sync'){void ntPickAiDir()}
  }));
  app.querySelectorAll('[data-np-chk]').forEach(cb=>cb.addEventListener('change',()=>{
    const want=cb.checked;
    cb.checked=!want;
    ntConfirmToggle(cb.dataset.npChk,want);
  }));
  app.querySelectorAll('[data-np-tt]').forEach(cb=>cb.addEventListener('change',()=>{
    const [pid,eid]=cb.dataset.npTt.split('|');
    if(pid&&eid){
      const cur=ovLoadProj(pid).map(x=>x.id===eid?{...x,done:cb.checked}:x);
      ovSaveProj(pid,cur);
    }
    notePage();
  }));
  updateAppView();
}

