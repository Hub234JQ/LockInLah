const OV_CLASSES_KEY='amlq-weekly-classes';
const OV_CLASS_OPTIONS={
  details:{label:'Show class details'},
  'hide-el':{label:'Hide E-learning',initial:true},
  'hide-pem':{label:'Hide PEM class'},
  'hide-empty':{label:'Hide days with no lessons'}
};
const ovClassOption=id=>ls.get('amlq-cls-'+id,!!OV_CLASS_OPTIONS[id].initial);
function ovShowClass(c){
  if(ovClassOption('hide-el')&&c.elearn)return false;
  return !ovClassOption('hide-pem')||!/\b(?:DAAPEM|PEM(?:\d+)?)\b/i.test(c.mod+' '+c.kind);
}
function ovGetClasses(){
  const saved=ls.get(OV_CLASSES_KEY,null);
  if(Array.isArray(saved)&&saved.length===5&&saved.every(d=>d&&Array.isArray(d.items)))return saved;
  return ovOwnClasses()?OV_CLASSES:OV_NO_CLASSES;
}
/* the built-in NYP Year 2 Sem 2 classes are the owner's own; everyone else starts empty and adds theirs */
function ovOwnClasses(){try{return accountRole()==='superadmin'}catch(e){return false}}
const OV_NO_CLASSES=['Monday','Tuesday','Wednesday','Thursday','Friday'].map((label,i)=>({day:i+1,label,items:[]}));
function ovGetModDay(){
  const map=ovGetClasses()===OV_CLASSES?{...OV_MOD_DAY}:{};
  for(const d of ovGetClasses()){
    const off=d.day-1;
    if(off<0||off>4)continue;
    for(const c of d.items){
      const code=String(c.mod||'').trim().toUpperCase().split(/\s+/)[0];
      if(!code)continue;
      if(!c.elearn||map[code]===undefined)map[code]=off;
    }
  }
  return map;
}
function ovShiftToClassDay(iso,hint,kind,tProctor){
  if(!ovValidDate(iso))return iso;
  const d=ovDay(iso);
  if(d.getDay()!==1)return iso;
  const isNonProctor=tProctor==='non-proctored'||/\b(non[-\s]?proctor(?:ed)?|online\s+(?:test|quiz|exam)|async(?:hronous)?\s+(?:test|quiz))\b/i.test(String(hint||''));
  const isF2FReview=/\b(presentation|interview|role[-\s]?play|pitch|demo|viva|oral|face[-\s]?to[-\s]?face)\b/i.test(String(hint||''));
  if((kind==='deadline'&&!isF2FReview)||(kind==='test'&&isNonProctor)){
    const sun=new Date(d);sun.setDate(sun.getDate()+6);
    return ovIso(sun);
  }
  if(!hint)return iso;
  const up=String(hint).toUpperCase(),modMap=ovGetModDay();
  for(const [mod,off] of Object.entries(modMap)){
    if(off>0&&new RegExp('\\b'+mod.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b').test(up)){
      const s=new Date(d);s.setDate(s.getDate()+off);
      return ovIso(s);
    }
  }
  return iso;
}
const OV_Y2S2_PRESET=[
  {title:'DBBD Test 1 (15%)',date:'2026-11-04',kind:'test',tBook:'open',tFmt:'mcq-saq',desc:'Open-book test (15%)'},
  {title:'EGX HBL Week',date:'2026-11-03',kind:'hbl',desc:'Home-Based Learning — no need to attend class'},
  {title:'AML Test 1 (10%)',date:'2026-11-09',kind:'test',tBook:'open',desc:'Open-book test (10%)'},
  {title:'RR HBL Week',date:'2026-11-11',kind:'hbl',desc:'Home-Based Learning — no need to attend class'},
  {title:'RR ICA 1 Presentation (40%)',date:'2026-11-25',kind:'presentation',desc:'ICA 1 Presentation (40%)'},
  {title:'PCS2 Assign 1 Role Play (40%)',date:'2026-11-24',kind:'presentation',desc:'Assignment 1 Role Play (40%)'},
  {title:'ADL Test 1 (10%)',date:'2026-11-23',kind:'test',tBook:'open',desc:'Open-book test (10%)'},
  {title:'AIM Assign 1 Proposal Pitch (10%)',date:'2026-12-01',kind:'presentation',desc:'Proposal Pitch (10%)'},
  {title:'AML Test 2 (25%)',date:'2026-12-07',kind:'test',desc:'25% weighted test'},
  {title:'DBBD Practical Test 1 — AWS (30%)',date:'2026-12-09',kind:'test',tFmt:'practical',desc:'AWS practical test (30%)'},
  {title:'ADL Assign 1 Project (44%)',date:'2026-12-13',kind:'deadline',desc:'Project submission (44%) · Due Sun 23:59 (refer to PDF)'},
  {title:'EGX Test 1 (40%)',date:'2026-12-08',kind:'test',desc:'40% weighted test'},
  {title:'AIM · PROJ1 Proposal Presentation + Mockup (30%)',date:'2026-12-15',kind:'presentation',desc:'Proposal Presentation + Mockup (30%)'},
  {title:'MLO Test 1 (40%)',date:'2026-12-17',kind:'test',tFmt:'mcq-saq',desc:'20 MCQs + 8 SAQs · Topics covered: Week 1–8'},
  {title:'RR ICA 2 (60%)',date:'2027-01-20',kind:'test',tFmt:'mcq-saq',desc:'ICA 2 — MCQ + SAQ (60%)'},
  {title:'AIM Assign 3 (20%)',date:'2027-01-24',kind:'deadline',desc:'Assignment 3 submission (20%) · Due Sun 23:59 (refer to PDF)'},
  {title:'ADL Test 2 (35%)',date:'2027-01-18',kind:'test',desc:'35% weighted test'},
  {title:'MLO Test 2 (15%)',date:'2027-02-14',kind:'test',tProctor:'non-proctored',tBook:'open',tFmt:'mcq-saq',desc:'Non-proctored online test · 15 MCQs · Due Sun 23:59 (refer to PDF)'},
  {title:'PCS2 Assign 2 (50% + FL 10%)',date:'2027-02-07',kind:'deadline',desc:'Assignment 2 (50%) + FL MCQ (10%) · Due Sun 23:59 (refer to PDF)'},
  {title:'AML Test 3 (25%)',date:'2027-02-01',kind:'test',desc:'25% weighted test'},
  {title:'DBBD Practical Test 2 — Snowflake (25%)',date:'2027-02-03',kind:'test',tFmt:'practical',tBook:'closed',desc:'Closed Book · Coverage: Week 9 to 14 (Snowflake)'},
  {title:'EGX Test 2 (60%)',date:'2027-02-02',kind:'test',desc:'60% weighted test'},
  {title:'AML Assignment (40%)',date:'2027-02-14',kind:'deadline',desc:'Project assignment submission (40%) · Due Sun 23:59 (refer to PDF)'},
  {title:'ADL Assign 2 (35%)',date:'2027-02-14',kind:'deadline',desc:'Assignment 2 submission (35%) · Due Sun 23:59 (refer to PDF)'},
  {title:'AIM Assign 4 (40%)',date:'2027-02-21',kind:'deadline',desc:'Final assignment submission (40%) · Due Sun 23:59 (refer to PDF)'},
  {title:'DBBD Assignment — Snowflake (30%)',date:'2027-02-21',kind:'deadline',desc:'Snowflake assignment submission (30%) · Due Sun 23:59 (refer to PDF)'},
  {title:'MLO Assignment (45%)',date:'2027-02-21',kind:'deadline',desc:'Assignment submission (45%) · Due Sun 23:59 (refer to PDF)'}
];
function ovFmtTimeRange(str,use24){
  const text=String(str??'');
  if(use24)return text;
  return text.replace(/\b(\d{1,2}):(\d{2})(?:\s*(am|pm))?\b/gi,(_,h,m,ap)=>{
    const n=Number(h);
    if(ap){
      const norm=ap.toUpperCase();
      const h12=n>=1&&n<=12?n:(n%12||12);
      return `${h12}:${m} ${norm}`;
    }
    const suf=n>=12?'PM':'AM',h12=n%12||12;
    return `${h12}:${m} ${suf}`;
  });
}
function ovParseMins(str){
  const m=String(str||'').match(/(\d{1,2}):(\d{2})(?:\s*(am|pm))?\s*[–-]\s*(\d{1,2}):(\d{2})(?:\s*(am|pm))?/i);
  if(!m)return null;
  const toMin=(hs,ms,ap)=>{
    const h=Number(hs),min=Number(ms);
    if(min<0||min>59)return null;
    if(ap){
      if(h<1||h>12)return null;
      return ((h%12)+(ap.toLowerCase()==='pm'?12:0))*60+min;
    }
    if(h<0||h>23)return null;
    return h*60+min;
  };
  const s=toMin(m[1],m[2],m[3]),e=toMin(m[4],m[5],m[6]);
  if(s===null||e===null)return null;
  return {s,e};
}
function ovFmtMin(min,use24){
  const h=Math.floor(min/60),m=String(min%60).padStart(2,'0');
  if(use24)return `${String(h).padStart(2,'0')}:${m}`;
  const ap=h>=12?'PM':'AM',h12=h%12||12;
  return `${h12}:${m} ${ap}`;
}
function ovDayScheduleData(iso,allEvRaw=ovLoadAll()){
  const d=ovValidDate(iso)?ovDay(iso):new Date();
  const dow=d.getDay();
  const wk=ovWeekNum(ovIso(d));
  const offLabel=ovWeekOffLabel(wk);
  const isBreak=!!offLabel;
  const classes=ovGetClasses();
  const dayObj=classes.find(x=>x.day===dow);
  const allEv=OV.pending?allEvRaw.filter(e=>!ovIsDone(e)):allEvRaw;
  const ws=wk?new Date(ovDay(ovW1()||OV_Y2S2_START).getTime()+(wk-1)*7*864e5):null;
  const we=ws?new Date(ws.getTime()+6*864e5):null;
  const hblMods=new Set();
  for(const e of allEvRaw){
    const isHblEv=e.kind==='hbl'||/\b(hbl|home[\s-]*based(?:\s+learning)?)\b/i.test(`${e.title||''} ${e.desc||''}`);
    if(!isHblEv)continue;
    const ed=ovDay(e.date);
    const sameDay=e.date===ovIso(d),sameWk=ws&&ed>=ws&&ed<=we;
    if(sameDay||sameWk){
      const txt=`${e.title||''} ${e._pname||''}`.toUpperCase();
      for(const tok of txt.split(/[\s·\-:(),/]+/).filter(Boolean)){
        if(/^[A-Z0-9]{2,8}$/.test(tok))hblMods.add(tok);
      }
      if(/\b(all|school|full)\b/i.test(e.title||''))hblMods.add('*');
    }
  }
  const dayEvs=allEv.filter(e=>e.date===ovIso(d)&&e.kind!=='hbl');
  const rawItems=isBreak||!dayObj?[]:dayObj.items.filter(ovShowClass).map(c=>{
    const modUp=String(c.mod||'').toUpperCase();
    const modToks=modUp.split(/[\s·\-:(),/]+/).filter(Boolean);
    const isHbl=hblMods.has('*')||hblMods.has(modUp)||modToks.some(t=>hblMods.has(t));
    return {...c,isHbl,span:ovParseMins(c.time)};
  });
  const byStart=(a,b)=>(a.span?.s??1441)-(b.span?.s??1441);
  rawItems.sort(byStart);
  const lessons=rawItems.filter(c=>!c.isHbl);
  const firstClass=lessons.find(c=>!c.elearn)||lessons[0]||null;
  const timeline=rawItems.map(c=>({...c,type:c.isHbl?'hbl':c.elearn?'elearn':'cls'}));
  let end=null;
  for(const {span} of lessons){
    if(!span||span.e<=span.s)continue;
    if(end!==null){
      // Periods ending at :50 reserve the last ten minutes for changeover.
      const start=end%60===50?end+10:end,gap=span.s-start;
      if(gap>=30){
        const sub=[Math.floor(gap/60),gap%60].map((value,i)=>value?value+(i?' min':' hr'):'').filter(Boolean).join(' ');
        timeline.push({type:'brk',span:{s:start,e:span.s},time:`${ovFmtMin(start,TT.use24)} – ${ovFmtMin(span.s,TT.use24)}`,title:'Recess',sub});
      }
    }
    end=Math.max(end??0,span.e);
  }
  timeline.sort(byStart);
  return {d,iso:ovIso(d),dow,wk,isBreak,hblMods,dayEvs,timeline,firstClass};
}
function calPick(initialIso,onSelect){
  document.getElementById('cal-bd')?.remove();
  const todayIso=ovIso(new Date());
  const selIso=ovValidDate(initialIso)?initialIso:todayIso;
  const viewed=ovDay(selIso);
  viewed.setDate(1);
  const evDates=new Set(ovLoadAll().map(e=>e.date));
  const dayLabel=new Intl.DateTimeFormat(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const bd=document.createElement('dialog');
  bd.id='cal-bd';
  bd.className='cal-bd';
  bd.setAttribute('aria-label','Choose date');
  bd.addEventListener('close',()=>bd.remove(),{once:true});
  bd.addEventListener('keydown',ev=>{if(ev.key==='Escape')ev.stopPropagation()});
  const render=()=>{
    const yr=viewed.getFullYear(),mo=viewed.getMonth(),pad=(viewed.getDay()+6)%7;
    const monthName=viewed.toLocaleDateString(undefined,{month:'long',year:'numeric'});
    const start=new Date(yr,mo,1-pad);
    const cells=[];
    for(let i=0;i<42;i++){
      const d=new Date(start);d.setDate(start.getDate()+i);
      const iso=ovIso(d),out=d.getMonth()!==mo,isSel=iso===selIso,isTod=iso===todayIso,has=evDates.has(iso);
      cells.push(`<button type="button" class="cal-d${out?' out':''}${isTod?' tod':''}${isSel?' sel':''}${has?' has':''}" data-cal-iso="${iso}" aria-label="${esc(dayLabel.format(d))}"${isTod?' aria-current="date"':''}${isSel?' aria-pressed="true" autofocus':''}${ovValidDate(iso)?'':' disabled'}>${d.getDate()}</button>`);
    }
    const wk=ovWeekNum(selIso);
    bd.innerHTML=`<div class="cal-pop" id="cal-pop">
      <div class="cal-hd"><b aria-live="polite">${esc(monthName)}</b><div class="cal-nav"><button type="button" data-cal-m="-1" aria-label="Previous month"${yr===2000&&mo===0?' disabled':''}>${ic('chevl')}</button><button type="button" data-cal-m="1" aria-label="Next month"${yr===2099&&mo===11?' disabled':''}>${ic('chevr')}</button></div></div>
      <div class="cal-wds" aria-hidden="true"><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span><span>Su</span></div>
      <div class="cal-days">${cells.join('')}</div>
      <div class="cal-ft"><small>${wk?'Y2S2 · Week '+wk:'Select a date'}</small><div class="row"><button type="button" class="chip" data-cal-iso="${todayIso}">Today</button><button type="button" class="chip" data-cal-close="1">Close</button></div></div>
    </div>`;
  };
  render();
  document.body.append(bd);
  bd.showModal();
  bd.addEventListener('click',ev=>{
    if(ev.target===bd||ev.target.closest('[data-cal-close]')){bd.close();return}
    const mv=ev.target.closest('[data-cal-m]');
    if(mv){
      viewed.setMonth(viewed.getMonth()+Number(mv.dataset.calM));
      render();
      (bd.querySelector(`[data-cal-m="${mv.dataset.calM}"]:enabled`)||bd.querySelector('.cal-nav button:enabled'))?.focus();
      return;
    }
    const pick=ev.target.closest('[data-cal-iso]');
    if(pick&&ovValidDate(pick.dataset.calIso)){bd.close();onSelect(pick.dataset.calIso)}
  });
}
function ovClassRoom(c){
  return String(c.loc||'').split('·')[0].trim();
}
function ovClassDetails(c){
  const detailed=ovClassOption('details');
  const location=(detailed?[c.kind,c.loc,c.lec]:[ovClassRoom(c)]).filter(Boolean).join(' · ');
  const status=c.isHbl?'HBL · No class':c.elearn?'E-learning':detailed?'In-person':'';
  return {
    room:location?`<small>${esc(location)}</small>`:'',
    pill:status?`<span class="cls-pill">${esc(status+(detailed&&c.wks?' · '+c.wks:''))}</span>`:''
  };
}
function ovClassRows(info,projectCode=''){
  const eventRows=info.dayEvs.map(e=>`<div class="cls-slot ev"><span class="cls-slot-t">${esc(OV_KINDS[e.kind]||'Event')}</span><div class="cls-slot-b"><b>${esc(e.title)}</b><small>${esc(e._pname||'')}${e.desc?' · '+esc(e.desc):''}</small></div><button type="button" class="sem-ebtn" data-a="ov-open-det" data-v="${esc(e.id)}" data-pid="${esc(e._pid||'')}" title="View details">${ic('eye')}</button></div>`);
  const rows=info.timeline.map(c=>{
    if(c.type==='brk')return `<div class="cls-slot brk"><span class="cls-slot-t">${esc(c.time)}</span><div class="cls-slot-b"><b>${esc(c.title)}</b><small>${esc(c.sub)}</small></div></div>`;
    const details=ovClassDetails(c);
    const highlight=projectCode&&String(c.mod||'').toUpperCase()===projectCode;
    return `<div class="cls-slot ${c.type}"${highlight?' style="border-color:var(--co)"':''}><span class="cls-slot-t">${esc(ovFmtTimeRange(c.time,TT.use24))}</span><div class="cls-slot-b"><b>${esc(c.mod)}</b>${details.room}</div>${details.pill}</div>`;
  });
  return rows.length||eventRows.length?`<div class="cls-timeline">${eventRows.concat(rows).join('')}</div>`:'';
}
function ovWeeklyClassesHTML(date){
  const today=ovIso(new Date()),mon=new Date(date);
  mon.setDate(mon.getDate()-((mon.getDay()+6)%7));
  const allEv=ovLoadAll(),hideEmpty=ovClassOption('hide-empty');
  const days=ovGetClasses().map(day=>{
    const date=new Date(mon);date.setDate(date.getDate()+day.day-1);
    return {label:day.label,info:ovDayScheduleData(ovIso(date),allEv)};
  }).filter(({info})=>!hideEmpty||info.timeline.some(item=>!item.isHbl&&item.type!=='brk'));
  if(!days.length)return '<p class="cls-free">No lessons this week.</p>';
  return `<div class="cls-grid" style="--class-days:${days.length}">${days.map(({label,info})=>`
    <div class="cls-day${info.iso===today?' today':''}">
      <div class="cls-dh"><button type="button" class="linkbtn" style="text-decoration:none;color:inherit;font-weight:700" data-a="tt-open-day" data-v="${esc(info.iso)}" title="View full ${esc(label)} schedule">${esc(label)}</button>${info.iso===today?'<span class="sem-now">TODAY</span>':''}</div>
      ${info.timeline.length?info.timeline.map(c=>{
        if(c.type==='brk')return `<div class="cls-item brk"><span class="cls-t">${esc(c.time)}</span><strong>${esc(c.title)}</strong></div>`;
        const details=ovClassDetails(c);
        return `<div class="cls-item ${c.type}"><span class="cls-t">${esc(ovFmtTimeRange(c.time,TT.use24))}</span><strong>${esc(c.mod)}</strong>${details.room}${details.pill}</div>`;
      }).join(''):'<div class="cls-free">No lessons</div>'}
    </div>`).join('')}</div>`;
}
function ovTodayClassesHTML(projName){
  const todayIso=ovIso(new Date());
  const info=ovDayScheduleData(todayIso);
  const dayLabel=info.d.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'short'});
  const pCode=String(projName||'').trim().toUpperCase().split(/\s+/)[0]||'';
  const modClasses=info.timeline.filter(s=>s.type!=='brk'&&pCode&&(String(s.mod||'').toUpperCase()===pCode||String(s.mod||'').toUpperCase().includes(pCode)));
  const hasAny=!!info.firstClass;
  const title=info.isBreak?`${ovWeekOffLabel(info.wk)||'Off Week'} (Week ${info.wk}) — No school today`
    :info.dow===0||info.dow===6?`${dayLabel} — Weekend (No classes)`
    :modClasses.length?`${pCode} class today · ${ovFmtTimeRange(modClasses[0].time,TT.use24)}`
    :hasAny?`${pCode?'No '+pCode+' class today · ':''}First class ${ovFmtTimeRange(info.firstClass.time,TT.use24).split(/[–-]/)[0].trim()} (${info.firstClass.mod})`
    :`No in-person classes today (${dayLabel})`;
  const sub=info.isBreak?'Recharge — no scheduled lessons today'
    :modClasses.length?`${ovClassRoom(modClasses[0])}${info.hblMods.size?' · HBL active: '+[...info.hblMods].join(', '):''}`
    :hasAny?`Showing full schedule for ${dayLabel}${info.wk?' · Week '+info.wk:''}`
    :info.hblMods.size?'HBL day — no need to attend class':'Free day or E-Learning only';
  return `<div class="cls-day-bar" style="margin-top:12px;flex-wrap:nowrap;align-items:center">
    <div class="cls-first"><span class="cls-first-ic">${ic('clock')}</span><div><b>${esc(title)}</b><small>${esc(sub)}</small></div></div>
    <button type="button" class="tt-sq" data-a="timetable-open" title="Open full Classes timetable" aria-label="Open full Classes timetable">${ic('calendar')}</button>
  </div>
  ${ovClassRows(info,pCode)}`;
}
function ovClassesHTML(){
  const todayIso=ovIso(new Date()),isCustom=!!ls.get(OV_CLASSES_KEY,null),none=!ovGetClasses().some(d=>d.items.length);
  const info=ovDayScheduleData(TT.selDate||todayIso);
  const dayLabel=info.d.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'short'});
  const firstTitle=info.isBreak?`${ovWeekOffLabel(info.wk)||'Off Week'} (Week ${info.wk}) — No classes`
    :info.dow===0||info.dow===6?`${dayLabel} — Weekend (No classes)`
    :info.firstClass?`First class: ${ovFmtTimeRange(info.firstClass.time,TT.use24).split(/[–-]/)[0].trim()} · ${info.firstClass.mod}`
    :`No in-person classes on ${dayLabel}`;
  const firstSub=info.isBreak?'Recharge — no scheduled lessons'
    :info.firstClass?`${ovClassRoom(info.firstClass)}${info.hblMods.size?' · HBL active: '+[...info.hblMods].join(', '):''}`
    :info.hblMods.size?'HBL day — no need to attend class':'Free day or E-Learning only';
  const wkDays=[[1,'Mon'],[2,'Tue'],[3,'Wed'],[4,'Thu'],[5,'Fri']];
  const monOfSel=new Date(info.d);monOfSel.setDate(monOfSel.getDate()-((info.dow+6)%7));
  const dayBar=`<div class="cls-day-bar">
    <div class="cls-first"><span class="cls-first-ic">${ic('clock')}</span><div><b>${esc(firstTitle)}</b><small>${esc(dayLabel)}${info.wk?' · Week '+info.wk:''} · ${esc(firstSub)}</small></div></div>
    <div class="cls-day-picks">
      ${wkDays.map(([dw,lb])=>{const dd=new Date(monOfSel);dd.setDate(dd.getDate()+(dw-1));const is=ovIso(dd);return `<button type="button" class="chip${info.iso===is?' on':''}" data-a="tt-sel-day" data-v="${is}">${lb}</button>`}).join('')}
      <button type="button" class="chip${info.iso===todayIso?' on':''}" data-a="tt-sel-day" data-v="${todayIso}">Today</button>
      <button type="button" class="cal-trig" id="tt-day-pick" data-a="tt-cal-pick" data-v="${esc(info.iso)}" title="Choose date">${ic('calendar')}<span>${esc(info.d.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}))}</span></button>
    </div>
  </div>`;
  return `<div class="sem-bar"><div><b>${esc(uiLbl('classes'))} (Mon – Fri)</b><p class="mut">${isCustom?'Your weekly classes':ovOwnClasses()?'NYP Year 2 Semester 2':'No classes added yet'}</p></div><div class="sem-bar-acts"><div class="tt-seg" role="group" aria-label="Classes view"><button type="button" class="${TT.clsMode==='day'?'on':''}" data-a="tt-cls-mode" data-v="day">Day view</button><button type="button" class="${TT.clsMode==='week'?'on':''}" data-a="tt-cls-mode" data-v="week">Week</button></div>${none?'':'<button type="button" class="chip" data-a="tt-cls-edit">Edit classes</button>'}<button type="button" class="chip" data-a="tt-settings">Display options</button></div></div>
  ${TT.clsBusy?`<p class="mut ov-msg" id="tt-cls-prog" role="status">⏳ ${esc(TT.clsBusy)}</p>`:''}
  ${none?(TT.clsBusy?'':`<section class="zone tt-none"><h3>Add your class timetable</h3><p class="mut">Use a clear picture or PDF of your weekly timetable from any poly. You check the classes before they are saved.</p>
    <div class="row"><button type="button" class="btn" data-a="tt-cls-import">Upload picture or PDF</button><button type="button" class="btn alt" data-a="tt-cls-edit">Type it in</button></div>
    <button type="button" class="linkbtn" data-a="tt-cls-nyp">I am in NYP Year 2 Semester 2. Use that timetable.</button></section>`):`${dayBar}
  ${TT.clsMode==='day'?ovClassRows(info):ovWeeklyClassesHTML(info.d)}`}`;
}
async function ovImportWeeklyClasses(files){
  const supported=[...files||[]].filter(f=>/\.pdf$/i.test(f.name)||f.type==='application/pdf'||ovIsImage(f)).slice(0,6);
  if(!supported.length){TT.msg='Pick a PNG, JPG, WebP or PDF timetable file.';return timetablePage()}
  TT.clsBusy='Reading '+supported.length+' timetable file'+(supported.length>1?'s':'')+'…';
  timetablePage();
  const setProg=m=>{TT.clsBusy=m;const el=document.getElementById('tt-cls-prog');if(el)el.textContent='⏳ '+m};
  let worker,review=null,note='';
  const chunks=[],grid=[];
  try{
    const recognize=async(canvas,p)=>{
      setProg('Scanning text (page '+p+')…');
      if(!worker){worker=await ovCreateOcr(()=>{});await worker.setParameters({tessedit_pageseg_mode:'11'})}
      const {data}=await worker.recognize(canvas,{},{tsv:true});
      return ovOcrCells(data.tsv,canvas.width,p);
    };
    for(const f of supported){
      setProg('Reading '+f.name+'…');
      const res=/\.pdf$/i.test(f.name)||f.type==='application/pdf'?await ovPdfRows(f,recognize):{items:await ovImageRows(f,recognize,!!window.STUDY?.cleanTable)}; // pictures come back as a plain list
      const raw=ovImpRaw(res.items).slice(0,14000);
      if(raw)chunks.push(`FILE: ${f.name}\n${raw}`);
      try{for(const c of window.STUDY?.readClasses(res.items)||[])grid.push(c)}catch(e){}
    }
    /* the table is read on this device first; AI is only used when that finds too little */
    if(grid.length>=4||(grid.length&&!(FEAT.ai&&SAMPLE))){review=grid.map(c=>({...c,time:ovFmtMin(c.s,true)+' – '+ovFmtMin(c.e,true)}));note=`Found ${grid.length} classes. Check the times and names, then save.`;return}
    if(!FEAT.ai||!SAMPLE){review=[];note='The picture could not be read well enough. Add your classes here, or try a sharper picture that shows the days and times.';return}
    if(!chunks.length)throw new Error('Could not read text from the selected file(s).');
    setProg('Extracting Mon–Fri class schedule…');
    const prompt=`Extract the weekly school class timetable (Monday to Friday) from the OCR/PDF table text below.
Merge consecutive 1-hour slots of the same module & room on the same day into one block (e.g. 09:00-09:50, 10:00-10:50, 11:00-11:50 -> "09:00 – 11:50").
Return ONLY a JSON array of objects:
[{"day":1,"time":"09:00 – 11:50","mod":"AML","kind":"Lab (IT2222 LAB03)","loc":"L.535 SIT · CL9","lec":"BRANDONO","wks":"Wk 1–17","elearn":false}]
Rules: day is 1=Monday, 2=Tuesday, 3=Wednesday, 4=Thursday, 5=Friday. Use 24-hour "HH:MM – HH:MM" format for time. Set elearn=true if location or text mentions ELEARNING / E-Learning / Online.
---
${chunks.join('\n\n')}`;
    const arr=await askJson(prompt);
    if(!Array.isArray(arr)||!arr.length)throw new Error('No classes found in the uploaded timetable.');
    const labels=['Monday','Tuesday','Wednesday','Thursday','Friday'];
    const days=labels.map((label,i)=>({day:i+1,label,items:[]}));
    let total=0;
    for(const x of arr){
      const d=Number(x?.day);if(!(d>=1&&d<=5)||!x?.mod)continue;
      days[d-1].items.push({
        time:String(x.time||'').trim()||'TBA',
        mod:String(x.mod||'').trim().slice(0,32),
        kind:String(x.kind||'').trim().slice(0,60),
        loc:String(x.loc||'').trim().slice(0,60),
        lec:String(x.lec||'').trim().slice(0,32),
        wks:String(x.wks||'').trim().slice(0,24),
        elearn:!!x.elearn||/e-?learning|online/i.test(String(x.loc||'')+' '+String(x.kind||''))
      });
      total++;
    }
    if(!total)throw new Error('No valid Monday–Friday classes found.');
    review=days.flatMap(d=>d.items.map(c=>({...c,day:d.day})));
    note=`Found ${total} class${total===1?'':'es'}. Check the times and names, then save.`;
  }catch(e){
    TT.msg=e?.code?errMsg(e):(e?.message||'Could not import weekly timetable.');
  }finally{
    if(worker)await worker.terminate().catch(()=>{});
    TT.clsBusy='';
    if(VIEW==='timetable'){timetablePage();if(review)ttEditClasses(review,note)}
  }
}
/* add or change classes by hand; also used to check what an upload found before it is saved */
function ttEditClasses(list,note=''){
  document.getElementById('tt-edit-bd')?.remove();
  const rows=(list||ovGetClasses().flatMap(d=>d.items.map(c=>({...c,day:d.day})))).map(c=>{const t=ovParseMins(c.time);return {...c,a:t?ovFmtMin(t.s,true):'',b:t?ovFmtMin(t.e,true):''}});
  if(!rows.length)rows.push({day:1,a:'09:00',b:'10:00',mod:'',kind:'',loc:''});
  const bd=document.createElement('div');bd.id='tt-edit-bd';bd.className='ov-mbd';let msg='',dirty=!!list?.length;
  const D=['Monday','Tuesday','Wednesday','Thursday','Friday'];
  const row=(c,i)=>`<div class="tt-erow" data-i="${i}"><select data-k="day" aria-label="Day">${D.map((d,k)=>`<option value="${k+1}"${c.day===k+1?' selected':''}>${d}</option>`).join('')}</select><input type="time" data-k="a" value="${esc(c.a)}" aria-label="Start time"><input type="time" data-k="b" value="${esc(c.b)}" aria-label="End time"><input type="text" data-k="mod" maxlength="32" value="${esc(c.mod||'')}" placeholder="Module, e.g. ST0502" aria-label="Module"><input type="text" data-k="loc" maxlength="60" value="${esc(c.loc||'')}" placeholder="Room" aria-label="Room"><input type="text" data-k="kind" maxlength="60" value="${esc(c.kind||'')}" placeholder="Type, e.g. Lab" aria-label="Type"><button type="button" class="ov-ic chip" data-e="del" aria-label="Remove this class" title="Remove">✕</button></div>`;
  const draw=()=>{bd.innerHTML=`<div class="ov-mcard tt-ecard" role="dialog" aria-modal="true" aria-label="Your classes"><div class="ov-mhead"><h3>Your classes</h3><button type="button" class="ov-mx" data-e="close" aria-label="Close">✕</button></div>${note?`<p class="mut" style="margin:0">${esc(note)}</p>`:''}<div class="tt-erows">${rows.map(row).join('')}</div><div><button type="button" class="chip" data-e="add">＋ Add class</button></div><p class="mut" role="alert" style="margin:0"${msg?'':' hidden'}>${esc(msg)}</p><div class="ov-mfoot"><span></span><div class="ov-mfoot-r"><button type="button" class="btn alt" data-e="close">Cancel</button><button type="button" class="btn" data-e="save">Save classes</button></div></div></div>`};
  const close=()=>{bd.remove();document.removeEventListener('keydown',key)},ask=()=>{if(!dirty)close();else showModal('Close without saving?','The changes to your classes will be lost.','Close',close,true,null,'Keep editing')},key=e=>{if(e.key==='Escape'&&!MODAL)ask()};
  bd.addEventListener('input',e=>{const r=e.target.closest('[data-i]'),k=e.target.dataset.k;if(!r||!k)return;dirty=true;rows[+r.dataset.i][k]=k==='day'?+e.target.value:e.target.value});
  bd.addEventListener('click',e=>{
    if(e.target===bd)return ask();
    const b=e.target.closest('[data-e]');if(!b)return;const a=b.dataset.e;
    if(a==='close')return ask();
    if(a==='del'){dirty=true;rows.splice(+b.closest('[data-i]').dataset.i,1);return draw()}
    if(a==='add'){const l=rows.at(-1);dirty=true;rows.push({day:l?.day||1,a:l?.b||'09:00',b:'',mod:'',kind:'',loc:''});draw();[...bd.querySelectorAll('[data-k=mod]')].pop()?.focus();return}
    const keep=rows.filter(c=>c.mod?.trim()||c.loc?.trim()),bad=keep.find(c=>!c.mod?.trim()||!c.a||!c.b||c.b<=c.a);
    if(bad){msg=`Check ${D[bad.day-1]}${bad.mod?' · '+bad.mod:''}: it needs a module, a start time and a later end time.`;return draw()}
    const days=D.map((label,i)=>({day:i+1,label,items:keep.filter(c=>c.day===i+1).sort((x,y)=>x.a.localeCompare(y.a)).map(c=>({time:c.a+' – '+c.b,mod:c.mod.trim(),kind:(c.kind||'').trim(),loc:(c.loc||'').trim(),lec:c.lec||'',wks:c.wks||'',elearn:!!c.elearn||/e-?learning|online/i.test((c.loc||'')+' '+(c.kind||''))}))}));
    ls.set(OV_CLASSES_KEY,keep.length?days:null);TT.msg=keep.length?`Saved ${keep.length} class${keep.length===1?'':'es'}.`:'Classes cleared.';close();timetablePage();
  });
  document.addEventListener('keydown',key);draw();document.body.append(bd);
}
function ttOpenSettings(){
  document.getElementById('tt-set-bd')?.remove();
  const bd=document.createElement('div');
  bd.id='tt-set-bd';bd.className='ov-mbd';
  let advanced=false;
  const render=()=>{
    const L=uiLbls();
    bd.innerHTML=`<div class="ov-mcard" id="tt-set-modal" role="dialog" aria-modal="true" aria-label="Timetable settings">
      <div class="ov-mhead"><h3>Timetable settings</h3><button type="button" class="ov-mx" data-tts="close" aria-label="Close">✕</button></div>
      <div>
        ${Object.entries(OV_CLASS_OPTIONS).map(([id,{label}])=>{
          const on=ovClassOption(id);
          return `<div class="tt-srow"><div><b>${esc(label)}</b></div><button type="button" class="chip${on?' on':''}" data-tts="${id}" aria-label="${esc(label)}" aria-pressed="${on}">${on?'On':'Off'}</button></div>`;
        }).join('')}
        <div class="tt-srow"><div><b>Time format</b></div><div class="row" style="gap:4px;flex:none;flex-wrap:nowrap"><button type="button" class="chip${!TT.use24?' on':''}" data-tts="12h">12-hr</button><button type="button" class="chip${TT.use24?' on':''}" data-tts="24h">24-hr</button></div></div>
        <details class="tt-advanced"${advanced?" open":""}><summary>More settings</summary>
        <div class="tt-srow"><div><b>Detailed timetable cards</b><small>Show descriptions, full dates, and countdowns.</small></div><button type="button" class="chip${OV.detail?' on':''}" data-tts="detail" aria-pressed="${OV.detail}">${OV.detail?'On':'Off'}</button></div>
        <div class="tt-srow"><div><b>Auto-mark past events done</b><small>Automatically tick tests &amp; submissions done after their date.</small></div><button type="button" class="chip${TT.autoDone?' on':''}" data-tts="auto-done" aria-pressed="${TT.autoDone}">${TT.autoDone?'On':'Off'}</button></div>
        ${(()=>{const dN=ovCountDups();return `<div class="tt-srow"><div><b>Clean duplicate events</b><small>${dN?`${dN} duplicate${dN===1?'':'s'} found across your timetables (same module &amp; week).`:'No duplicate events found.'}</small></div><button type="button" class="btn alt" style="min-height:34px;padding:4px 12px;font-size:12.5px" data-tts="dedupe"${dN?'':' disabled'}>${dN?`Clean (${dN})`:'Clean'}</button></div>`})()}
        ${ls.get(OV_CLASSES_KEY,null)?`<div class="tt-srow"><div><b>Your weekly classes</b><small>${ovOwnClasses()?'Go back to the NYP Y2S2 class timetable.':'Remove all saved classes.'}</small></div><button type="button" class="btn alt" style="min-height:32px;padding:4px 10px;font-size:12px" data-tts="reset-cls">${ovOwnClasses()?'Restore default':'Clear classes'}</button></div>`:''}
        <div class="tt-srow" style="display:block">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><b>Display names</b><button type="button" class="linkbtn" style="font-size:12px" data-tts="reset-lbls">Reset names</button></div>
          <div class="tt-lbl-grid">
            <label class="field">Test/Project tab<input type="text" maxlength="24" data-tt-lbl="sem" value="${esc(L.sem)}"></label>
            <label class="field">Classes tab<input type="text" maxlength="24" data-tt-lbl="classes" value="${esc(L.classes)}"></label>
            <label class="field">List view<input type="text" maxlength="24" data-tt-lbl="list" value="${esc(L.list)}"></label>
            <label class="field">Project heading<input type="text" maxlength="24" data-tt-lbl="project" value="${esc(L.project)}"></label>
          </div>
        </div>
        </details>
      </div>
      <div class="ov-mfoot"><span></span><div class="ov-mfoot-r"><button type="button" class="btn" data-tts="save-lbls">Done</button></div></div>
    </div>`;
  };
  render();
  document.body.append(bd);
  const saveLbls=()=>{
    const next={};
    bd.querySelectorAll('[data-tt-lbl]').forEach(inp=>{const v=inp.value.trim();if(v)next[inp.dataset.ttLbl]=v.slice(0,24)});
    ls.set('amlq-ui-lbls',next);
    if(VIEW==='timetable')timetablePage();else if(VIEW==='overview')overviewPage();else if(VIEW==='proj')projects();
  };
  bd.addEventListener('click',ev=>{
    if(ev.target===bd){close();return}
    const b=ev.target.closest('[data-tts]');if(!b)return;
    const act=b.dataset.tts;
    if(act==='close'||act==='save-lbls'){close();return}
    if(Object.hasOwn(OV_CLASS_OPTIONS,act))ls.set('amlq-cls-'+act,!ovClassOption(act));
    else if(act==='12h'){TT.use24=false;ls.set('amlq-cls-24h',false)}
    else if(act==='24h'){TT.use24=true;ls.set('amlq-cls-24h',true)}
    else if(act==='detail'){OV.detail=!OV.detail;ls.set('amlq-ov-detail',OV.detail)}
    else if(act==='auto-done'){TT.autoDone=!TT.autoDone;ls.set('amlq-tt-autodone',TT.autoDone)}
    else if(act==='dedupe'){const n=ovDedupeAll();const m=n?`Merged ${n} duplicate event${n===1?'':'s'}.`:'No duplicates found.';TT.msg=m;OV.msg=m;fileResult('Timetable cleanup',m)}
    else if(act==='reset-cls'){ls.set(OV_CLASSES_KEY,null);TT.msg=ovOwnClasses()?'Restored default Y2S2 weekly classes.':'Classes cleared.'}
    else if(act==='reset-lbls'){ls.set('amlq-ui-lbls',null)}
    advanced=bd.querySelector('.tt-advanced').open;
    const scroll=bd.querySelector('.ov-mcard').scrollTop;
    render();
    bd.querySelector('.ov-mcard').scrollTop=scroll;
    bd.querySelector(`[data-tts="${act}"]`)?.focus({preventScroll:true});
    if(VIEW==='timetable')timetablePage();else if(VIEW==='overview')overviewPage();else if(VIEW==='proj')projects();
  });
  const close=()=>{saveLbls();bd.remove();document.removeEventListener('keydown',onKey)};
  const onKey=ev=>{if(ev.key==='Escape'&&bd.isConnected)close()};
  document.addEventListener('keydown',onKey);
}
function ovCenterTodayClass(){
  requestAnimationFrame(()=>{
    const grid=document.querySelector('.cls-grid'),tod=grid?.querySelector('.cls-day.today');
    if(grid&&tod&&grid.scrollWidth>grid.clientWidth){grid.scrollLeft=Math.max(0,tod.offsetLeft-(grid.clientWidth-tod.offsetWidth)/2)}
  });
}
function ovCenterNowWeek(){
  requestAnimationFrame(()=>{
    const strip=document.querySelector('.sem-strip'),now=strip?.querySelector('.sem-wk.now');
    if(strip&&now){strip.scrollLeft=Math.max(0,now.offsetLeft-(strip.clientWidth-now.offsetWidth)/2)}
  });
}
function ovCleanTitle(title,pname){
  const raw=String(title||'').trim();
  if(!pname)return raw;
  const escP=String(pname).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const stripped=raw.replace(new RegExp('^'+escP+'(?:\\s*[·–\\-:]\\s*|\\s+)(?=.+)','i'),'').trim();
  return stripped||raw;
}
function ovItemTags(e,compact,opts={}){
  const k=OV_KINDS[e.kind]?e.kind:'other';
  const tags=[];
  const titleLow=String(e.title||'').toLowerCase();
  if(!opts.skipProj&&e._pname)tags.push(`<span class="ov-tag proj">${esc(e._pname)}</span>`);
  const skipKind=(k==='test'&&/\b(test|quiz|exam)\b/.test(titleLow))
    ||(k==='deadline'&&/\b(assign(?:ment)?|submission|project|deadline)\b/.test(titleLow))
    ||(k==='hbl'&&/\bhbl\b|home[-\s]?based/.test(titleLow));
  if(!skipKind){
    const kindLbl=k==='deadline'?'Submission':OV_KINDS[k];
    tags.push(`<span class="ov-tag k-${k}">${esc(kindLbl)}</span>`);
  }
  if(k==='test'){
    if(e.tProctor&&OV_TEST_PROCTOR[e.tProctor]){
      const pLbl=e.tProctor==='non-proctored'?'Online':'In person';
      if(e.tProctor==='non-proctored'||!opts.hideDefaultProctor)tags.push(`<span class="ov-tag sub">${esc(pLbl)}</span>`);
    }
    if(e.tBook&&OV_TEST_BOOK[e.tBook]&&e.tProctor!=='non-proctored')tags.push(`<span class="ov-tag sub">${esc(OV_TEST_BOOK[e.tBook])}</span>`);
    if(e.tFmt&&OV_TEST_FMT[e.tFmt]&&e.tProctor!=='non-proctored'){
      const skipFmt=(e.tFmt==='practical'&&/\bpractical\b/.test(titleLow))||(e.tFmt==='mcq-saq'&&/\bmcq\b/.test(titleLow));
      if(!skipFmt)tags.push(`<span class="ov-tag sub">${esc(OV_TEST_FMT[e.tFmt])}</span>`);
    }
  }
  if(!tags.length)return '';
  return compact?tags.join(''):`<span class="ov-tags">${tags.join('')}</span>`;
}
function ovSemesterHTML(items,timetable){
  const startIso=ovW1()||OV_Y2S2_START;
  const start=ovDay(startIso);
  const today=new Date();today.setHours(0,0,0,0);
  const end=new Date(start);end.setDate(end.getDate()+OV_Y2S2_WEEKS*7-1);
  const fmtShort=d=>d.toLocaleDateString(undefined,{day:'numeric',month:'short'});
  const addAct=timetable?'tt-add-wk':'ov-add-wk';
  const editAct=timetable?'tt-edit':'ov-edit';
  const loadAct=timetable||OV.allProjs?'tt-load-y2s2':'ov-load-y2s2';
  const det=!!OV.detail;
  const weeks=[];
  for(let w=1;w<=OV_Y2S2_WEEKS;w++){
    const ws=new Date(start);ws.setDate(ws.getDate()+(w-1)*7);
    const we=new Date(ws);we.setDate(we.getDate()+6);
    const isNow=today>=ws&&today<=we;
    const isPast=today>we;
    const offLbl=ovWeekOffLabel(w);
    const isBrk=!!offLbl;
    const evs=items.filter(e=>{const d=ovDay(e.date);return d>=ws&&d<=we});
    const testN=evs.filter(e=>e.kind==='test'||e.kind==='lab').length;
    const projN=evs.filter(e=>e.kind==='deadline'||e.kind==='presentation').length;
    const statRow=isBrk?'':`<div class="sem-wstat"><span class="sem-stat ${testN?'has-t':'none'}">${testN?`Test (${testN})`:'No test'}</span><span class="sem-stat ${projN?'has-p':'none'}">${projN?`Project (${projN})`:'No project'}</span></div>`;
    const exp=OV.wkExp&&OV.wkExp.has(w);
    const shown=evs.length>4&&!exp?evs.slice(0,4):evs;
    const moreBtn=evs.length>4?`<button type="button" class="sem-more" data-a="sem-wk-exp" data-v="${w}">${exp?'Collapse':`Expand (+${evs.length-4} more)`}</button>`:'';
    weeks.push(`<div class="sem-wk${isNow?' now':''}${isPast?' past':''}${isBrk?' brk':''}">
      <div class="sem-wkh">
        <div><b>Week ${w}</b>${isNow?'<span class="sem-now">NOW</span>':''}<div><small style="white-space:nowrap">${esc(fmtShort(ws))} – ${esc(fmtShort(we))}</small></div></div>
        <div class="row" style="gap:6px;align-items:center;flex-wrap:nowrap;flex:none"><button type="button" class="sem-add" data-a="sem-toggle-off" data-v="${w}" title="${isBrk?'Remove term break from Week '+w:'Mark Week '+w+' as term break (no school)'}" aria-label="${isBrk?'Remove term break from Week '+w:'Mark Week '+w+' as term break'}" style="font-size:11px;width:auto;padding:0 7px;${isBrk?'border-color:var(--co);color:var(--co)':''}">${isBrk?'Break ✓':'Break'}</button><button type="button" class="sem-add" data-a="${addAct}" data-v="${esc(ovIso(ws))}" title="Add event to Week ${w}" aria-label="Add event to Week ${w}">＋</button></div>
      </div>
      ${statRow}
      ${evs.length?`<div class="sem-evs">${shown.map(e=>{const k=OV_KINDS[e.kind]?e.kind:'other',ed=ovDay(e.date),n=ovIn(e.date),dn=ovIsDone(e),wd=ed.toLocaleDateString(undefined,det?{weekday:'short',day:'numeric',month:'short',year:'numeric'}:{weekday:'short',day:'numeric',month:'short'}),showMod=!!(timetable||OV.allProjs),cleanT=ovCleanTitle(e.title,e._pname||PNAME),semTitle=showMod&&e._pname?`${e._pname} ${cleanT}`:cleanT,tagsH=ovItemTags(e,!det,{skipProj:true,hideDefaultProctor:true});return `<div class="sem-ev k-${k}${dn?' done':''}"><div class="sem-ev-top"><button type="button" class="sem-ev-open" data-a="ov-open-det" data-v="${esc(e.id)}"${e._pid?` data-pid="${esc(e._pid)}"`:''}><strong>${esc(semTitle)}</strong><span class="sem-evd">${esc(wd)}${det?' · '+esc(ovWhen(n)):''}</span></button><div class="sem-ev-acts"><button type="button" class="sem-ebtn${dn?' on':''}" data-a="ov-quick-done" data-v="${esc(e.id)}"${e._pid?` data-pid="${esc(e._pid)}"`:''} title="${dn?'Mark not done':'Mark as complete'}" aria-pressed="${dn}" aria-label="${dn?'Mark not done':'Mark as complete'}: ${esc(e.title)}">${dn?'↺':ic('check')}</button><button type="button" class="sem-ebtn" data-a="${editAct}" data-v="${esc(e.id)}"${e._pid?` data-pid="${esc(e._pid)}"`:''} title="Edit" aria-label="Edit ${esc(e.title)}">${ic('pencil')}</button></div></div>${tagsH?`<div class="sem-evm">${tagsH}</div>`:''}${det&&e.desc?`<div class="sem-evdesc">${esc(e.desc)}</div>`:''}</div>`}).join('')}${moreBtn}</div>`:`<p class="sem-empty">${isBrk?esc(offLbl)+' — no school':'No events'}</p>`}
    </div>`);
  }
  const curMode=timetable?TT.mode:OV.mode;
  const modeAct=timetable?'tt-mode':'ov-mode';
  const endIso=ovIso(end);
  const outside=curMode==='weeks'?items.filter(e=>e.date<startIso||e.date>endIso).length:0;
  const pend=!!OV.pending;
  const modeToggle=`<div class="project-strip compact-view-switch" role="group" aria-label="Display mode"><button type="button" class="chip${curMode==='weeks'?' on':''}" aria-pressed="${curMode==='weeks'}" data-a="${modeAct}" data-v="weeks">Calendar</button><button type="button" class="chip${curMode==='list'?' on':''}" aria-pressed="${curMode==='list'}" data-a="${modeAct}" data-v="list">${esc(uiLbl('list'))}</button></div>`;
  return `<div class="sem-bar"><div><b>${esc(uiLbl('sem'))} · Y2S2</b><p class="mut">${esc(fmtShort(start))} – ${esc(fmtShort(end))} · ${OV_Y2S2_WEEKS} weeks</p></div><div class="sem-bar-acts sem-view-acts">${modeToggle}<details class="sem-filter"><summary class="tt-sq${pend||det||timetable&&TT.kind!=='all'?' on':''}" aria-label="Filter timeline">${timetable&&NEW_DESIGN&&TT.kind!=='all'?TT.kind==='tests'?'Tests':'Projects':'Filter'}</summary><div>${timetable&&NEW_DESIGN?`<span class="sem-kinds">${[['all','Tests and projects'],['tests','Tests only'],['projects','Projects only']].map(([k,t])=>`<button type="button" data-a="tt-kind" data-v="${k}" aria-pressed="${TT.kind===k}">${t}</button>`).join('')}<button type="button" data-a="ov-order">Change module order</button></span>`:''}<button type="button" data-a="ov-pending" aria-pressed="${pend}">Pending only</button><button type="button" data-a="ov-detail" aria-pressed="${det}">Show details</button></div></details>${curMode==='weeks'?`<div class="sem-nav"><button type="button" class="tt-sq" data-a="sem-scroll" data-v="-1" aria-label="Previous weeks">${ic('chevl')}</button><button type="button" class="tt-sq" data-a="sem-scroll" data-v="0">Now</button><button type="button" class="tt-sq" data-a="sem-scroll" data-v="1" aria-label="Next weeks">${ic('chevr')}</button></div>`:''}<button type="button" class="tt-sq sem-reload" data-a="${loadAct}" title="Reload Y2S2 schedule" aria-label="Reload Y2S2 schedule">${ic('refresh')}<span>Load Y2S2</span></button></div></div>
  ${curMode==='weeks'?`<div class="sem-strip" id="sem-strip">${weeks.join('')}</div>`:''}
  ${outside?`<p class="ov-outside-term">${outside} event${outside===1?'':'s'} outside these weeks <button type="button" class="tt-sq" data-a="${modeAct}" data-v="list">View in list</button></p>`:''}`;
}
function ovLoad(){const a=ls.get(ovKey(),[]);return (Array.isArray(a)?a:[]).filter(e=>e&&typeof e.title==='string'&&ovValidDate(e.date)).sort((x,y)=>x.date.localeCompare(y.date))}
function ovSave(a){ls.set(ovKey(),a.slice(0,200));checkTimelineReminders()}
const ovDay=d=>{const [y,m,dd]=d.split('-').map(Number);return new Date(y,m-1,dd)};
const ovIn=d=>{const t=new Date();t.setHours(0,0,0,0);return Math.round((ovDay(d)-t)/864e5)};
const ovWhen=n=>n===0?'Today':n===1?'Tomorrow':n===-1?'Yesterday':n>0?`In ${n} days`:`${-n} days ago`;
const OV={form:false,edit:null,imp:null,msg:'',view:ls.get('amlq-ov-view','sem')==='today'?'today':'sem',mode:ls.get('amlq-ov-mode','weeks')==='list'?'list':'weeks',prefillDate:'',detail:!!ls.get('amlq-ov-detail',false),pending:!!ls.get('amlq-ov-pending',false),wkExp:new Set()};
const ovMon=d=>d.toLocaleDateString(undefined,{month:'short'});
