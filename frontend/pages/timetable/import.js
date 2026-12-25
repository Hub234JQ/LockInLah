/* ----- import a timetable / lesson plan PDF: read it, show what was found, you tick and fix, then add ----- */
function ovImpRaw(items){
  const rows=[];for(const i of items.slice().sort((a,b)=>a.p-b.p||b.y-a.y||a.x-b.x)){let r=rows.find(r=>r.p===i.p&&Math.abs(r.y-i.y)<3);if(!r){r={p:i.p,y:i.y,c:[]};rows.push(r)}r.c.push(i)}
  return rows.map(r=>r.c.sort((a,b)=>a.x-b.x).map(c=>c.s).join(' | ')).join('\n');
}
const OV_CSV_FIELDS=['title','date','type','week','weekday','include','id'];
function ovCsvRows(text){
  const rows=[],separator=text.split(/\r?\n/,1)[0].includes(';')?';':',';
  let row=[],value='',quoted=false,closed=false;
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(quoted){
      if(ch!=='"')value+=ch;
      else if(text[i+1]==='"'){value+='"';i++}
      else{quoted=false;closed=true}
    }else if(ch===separator||ch==='\r'||ch==='\n'){
      row.push(value);value='';closed=false;
      if(ch!==separator){
        if(ch==='\r'&&text[i+1]==='\n')i++;
        if(row.some(cell=>cell.trim()))rows.push(row);
        row=[];
      }
    }else if(ch==='"'&&!value&&!closed)quoted=true;
    else if(ch==='"'||closed)throw new Error('Invalid CSV quoting. Save the spreadsheet as a CSV and try again.');
    else value+=ch;
  }
  if(quoted)throw new Error('The CSV has an unclosed quoted field.');
  row.push(value);
  if(row.some(cell=>cell.trim()))rows.push(row);
  return rows;
}
function ovReadCsv(text,file){
  const [header,...rows]=ovCsvRows(text.replace(/^\uFEFF/,''));
  const columns=header?.map(value=>value.trim().toLowerCase())||[];
  if(!columns.includes('title')||!columns.includes('date'))throw new Error('The CSV needs title and date columns.');
  const max=columns.includes('project')?Math.max(1,ovAllProjects().length)*200:200;
  if(rows.length>max)throw new Error('This CSV exceeds the timetable capacity for your projects.');
  return rows.map(row=>{
    const read=key=>(row[columns.indexOf(key)]||'').trim().replace(/^'(?=\s*[=+@-])/,'');
    const title=read('title').slice(0,100),date=read('date'),type=read('type').toLowerCase();
    const week=Number(read('week')),day=OV_WD.indexOf(read('weekday').toLowerCase().slice(0,3));
    return {title,date:'',...(date?{dtxt:date}:{}),wk:Number.isInteger(week)&&week>=1&&week<=60?week:0,day,
      on:!/^(0|no|false)$/i.test(read('include')),updateId:read('id'),kind:Object.hasOwn(OV_KINDS,type)?type:'other',
      source:'Spreadsheet',project:read('project'),file};
  });
}
function ovCsvExport(preview=false){
  const combined=!preview&&VIEW==='overview'&&OV.allProjs;
  const entries=preview?OV.imp?.list:combined?ovLoadAll():ovLoad();
  if(!entries?.length)return;
  const csv=entries.map(it=>[
    it.title,preview?ovImpDate(it)||it.dtxt||'':it.date,it.kind,it.wk||'',
    it.day>=0?OV_WD[it.day]:'',it.on===false?'no':'yes',preview?it.updateId||'':it.id,
    ...(combined?[it._pname]:[])
  ]);
  const cell=value=>{
    const text=String(value??'');
    return '"'+(/^\s*[=+@-]/.test(text)?"'":'')+text.replace(/"/g,'""')+'"';
  };
  const fields=combined?[...OV_CSV_FIELDS,'project']:OV_CSV_FIELDS;
  saveFile(preview?'timetable-review.csv':combined?'all-projects-timeline.csv':'timeline.csv','\uFEFF'+[fields,...csv].map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n','text/csv;charset=utf-8','Timetable export');
}
function ovPrintMonday(items){
  const heading=items.find(it=>it.p===1&&/^week$/i.test(it.s));
  if(!heading)return '';
  for(const it of items){
    if(it.p!==1||it.y<=heading.y)continue;
    const time=/^(\d{1,2})\/(\d{1,2})\/(\d{2}|20\d{2}),?\s+\d{1,2}:\d{2}\s*[AP]M\b/i.exec(it.s);
    if(!time)continue;
    const year=Number(time[3]),date=ovMk(year<100?2000+year:year,Number(time[1]),Number(time[2]));
    if(date?.getDay()===1)return ovIso(date);
  }
  return '';
}
const ovIsImage=file=>/\.(png|jpe?g|webp)$/i.test(file.name)||/^image\/(png|jpeg|webp)$/i.test(file.type);
async function ovImport(files){
  const supported=[...files||[]].filter(f=>/\.(pdf|csv)$/i.test(f.name)||f.type==='application/pdf'||ovIsImage(f));
  files=supported.slice(0,12);
  const allProjects=VIEW==='timetable'||!!OV.allProjs;
  const redrawImp=()=>{if(VIEW==='timetable')timetablePage();else if(VIEW==='overview')overviewPage()};
  if(!files.length){OV.imp={list:[],msg:'Pick a PDF, PNG, JPEG, WebP or CSV file.'};return redrawImp()}
  const review={busy:true,list:[],msg:'Reading '+files.length+' file'+(files.length>1?'s':'')+'…',w1:ovW1(),raw:Object.create(null),forTT:allProjects};
  OV.imp=review;OV.form=false;OV.edit=null;redrawImp();
  const notice=fileNotice('Timetable import');
  review.notice=notice;
  const cancel=()=>{
    if(OV.imp!==review)return;
    OV.imp=null;notice.finish('Import cancelled.');
    redrawImp();
  };
  notice.update(review.msg,cancel);
  const list=[],bad=[],notes=[],plans=[];
  let w1=review.w1,worker,location='',weekColumn;
  const progress=msg=>{
    if(OV.imp!==review)return;
    review.msg=msg;notice.update(msg,cancel);
    const status=app.querySelector('#ov-import-progress');
    if(status&&(VIEW==='overview'||VIEW==='timetable')&&OV.imp===review)status.textContent=msg;
  };
  const recognize=async(canvas,page)=>{
    location='page '+page;
    progress('Reading image text on '+location+'…');
    if(!worker){
      worker=await ovCreateOcr(evt=>{
        if(evt.status==='recognizing text')progress('Reading image text on '+location+' · '+Math.round(evt.progress*100)+'%');
      });
      await worker.setParameters({tessedit_pageseg_mode:'11'});
    }
    const {data}=await worker.recognize(canvas,{}, {tsv:true});
    const cells=ovOcrCells(data.tsv,canvas.width,page);
    const header=cells.find(cell=>/^week(?:\s+no\.?)?$/i.test(cell.s));
    if(header){
      const next=cells.find(cell=>cell.x>header.x&&Math.abs(cell.y-header.y)<4);
      weekColumn={left:Math.max(0,header.x-9),right:Math.min(header.x+28,next?next.x-5:612)};
    }
    if(!weekColumn)return cells;
    const factor=canvas.width/612;
    const left=Math.floor(weekColumn.left*factor),top=Math.floor(header?Math.max(0,-header.y+7)*factor:0);
    const cropWidth=Math.round(weekColumn.right*factor)-left,cropHeight=Math.floor(canvas.height*.94)-top;
    if(cropWidth<10||cropHeight<10)return cells;
    const {data:pixels}=canvas.getContext('2d').getImageData(left,top,cropWidth,cropHeight);
    const bands=[];
    let start=-1;
    for(let y=0;y<=cropHeight;y++){
      let dark=0;
      if(y<cropHeight){
        for(let x=0;x<cropWidth;x++){
          const i=(y*cropWidth+x)*4;
          if(pixels[i]+pixels[i+1]+pixels[i+2]<420)dark++;
        }
      }
      // Week numbers are short ink bands. Full-width rules belong to the table.
      if(dark>=2&&dark<cropWidth*.55){if(start<0)start=y;continue}
      if(start>=0&&y-start>=factor*2&&y-start<=factor*16)bands.push({top:start,bottom:y});
      start=-1;
    }
    if(bands.length<2)return cells;
    const crop=document.createElement('canvas'),step=52;
    crop.width=108;crop.height=step*bands.length;
    const ctx=crop.getContext('2d');
    ctx.fillStyle='white';ctx.fillRect(0,0,crop.width,crop.height);
    for(const [i,band] of bands.entries()){
      const height=band.bottom-band.top;
      ctx.drawImage(canvas,left,top+band.top,cropWidth,height,5,i*step+12,98,29);
    }
    try{
      await worker.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:'0123456789'});
      const {data}=await worker.recognize(crop,{}, {tsv:true});
      const digits=ovOcrCells(data.tsv,612,page).flatMap(cell=>{
        const band=bands[Math.floor(-cell.y/step)];
        return band&&/^(?:[1-9]|[12][0-9]|30)$/.test(cell.s)
          ?[{...cell,x:weekColumn.left+14,y:-(top+band.bottom)/factor}]:[];
      });
      return cells.filter(cell=>!/^[\d'" ]+$/.test(cell.s)||!digits.some(d=>Math.abs(d.x-cell.x)<17&&Math.abs(d.y-cell.y)<5)).concat(digits);
    }finally{
      crop.width=crop.height=0;
      await worker.setParameters({tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});
    }
  };
  try{
    for(const [index,file] of files.entries()){
      if(OV.imp!==review)break;
      weekColumn=null;
      progress('Reading file '+(index+1)+' of '+files.length+'…');
      try{
        if(file.size>20e6)throw new Error('File exceeds 20 MB.');
        if(/\.csv$/i.test(file.name)){list.push(...ovReadCsv(await file.text(),file.name));continue}
        const result=ovIsImage(file)?{items:await ovImageRows(file,recognize),scanned:true}:await ovPdfRows(file,recognize);
        if(!result.items.length)throw new Error('No readable text was found.');
        if(result.truncated)notes.push(file.name+': read the first 12 pages.');
        const r=ovPlanParse(result.items,file.name,ovW1());
        if(!w1)w1=OV_Y2S2_START;
        const printed=!r.w1&&r.items.some(it=>!it.date&&it.wk)?ovPrintMonday(result.items):'';
        plans.push({file:file.name,weekOne:r.w1,printed});
        review.raw[file.name]=ovImpRaw(result.items).slice(0,14000);
        for(const it of r.items)list.push({...it,file:file.name,w1:r.w1||'',scanned:result.scanned});
        if(!r.items.length)notes.push(file.name+': no assessments were found.');
      }catch(e){bad.push(file.name+': '+e.message)}
    }
  }finally{if(worker)await worker.terminate().catch(()=>{})}
  if(OV.imp!==review){notice.finish('Import cancelled.');return}
  const starts=plans.filter(plan=>plan.weekOne).map(plan=>plan.weekOne);
  const suggestions=new Set();
  for(const plan of plans){
    if(!plan.printed)continue;
    if(starts.filter(day=>day===plan.printed).length>=2){
      for(const row of list.filter(row=>row.file===plan.file&&!row.date&&row.wk)){
        row.w1=plan.printed;
        row.estimatedFromPlans=true;
      }
    }else suggestions.add(plan.printed);
  }
  if(supported.length>files.length)notes.push('Only the first 12 files were read.');
  Object.assign(review,{busy:false,list,w1,suggested:suggestions.size===1?[...suggestions][0]:'',
    msg:[list.length?'':'No tests or deadlines were found.',...notes,bad.length?'Could not read '+bad.join(' · '):''].filter(Boolean).join(' ')});
  notice.finish(list.length?`${list.length} date${list.length===1?'':'s'} found. Review the timetable before saving.`:review.msg);
  if((VIEW==='overview'||VIEW==='timetable')&&OV.imp===review){if(VIEW==='timetable')timetablePage();else overviewPage()}
}
/* a real yyyy-mm-dd or '' (a week number with no Week 1 date gives '', so the row is reported as skipped, never saved as a bad date) */
function ovImpDate(it){
  if(it.dtxt!==undefined)return ovParseDate(it.dtxt,OV.imp?.w1);
  const hint=(it.title||'')+' '+(it.file||'');
  if(ovValidDate(it.date)){
    if(it.writtenDate||it.source==='Written in the PDF'||it.day>=0)return it.date;
    return ovShiftToClassDay(it.date,hint,it.kind);
  }
  if(it.scanned&&it.kind==='deadline'&&it.day<0&&/\bdue\b|deadline/i.test(it.src))return '';
  const week=it.wk?ovWeekDate(it.wk,it.day,OV.imp?.w1||it.w1):null;
  const iso=week&&ovValidDate(ovIso(week))?ovIso(week):'';
  return iso?(it.day>=0?iso:ovShiftToClassDay(iso,hint,it.kind)):'';
}
function ovImportConflict(it){
  if(it.dtxt!==undefined||!it.wk||!ovValidDate(it.date))return null;
  const start=OV.imp?.w1||ovW1()||OV_Y2S2_START;
  const week=ovWeekDate(it.wk,-1,start);
  if(!week)return null;
  const monday=ovIso(week),original=ovImpDate(it);
  if(monday===ovWeekMon(original))return null;
  const hint=[it.title,it.file].filter(Boolean).join(' ');
  // Explicit due dates retain their weekday. Inferred dates follow the module timetable.
  const day=it.day>=0?it.day:it.writtenDate?ovDay(it.date).getDay():-1;
  const candidate=ovIso(ovWeekDate(it.wk,day,start));
  const date=day>=0?candidate:ovShiftToClassDay(candidate,hint,it.kind);
  return {date,old:original};
}
function ovImportDateStatus(it,date){
  const conflict=ovImportConflict(it);
  if(conflict)return `Outside Week ${it.wk} of this semester. Suggested ${ovNice(conflict.date)}.`;
  if(!date){
    if(it.dtxt?.trim())return 'Enter a valid date, e.g. 23 Nov 2026.';
    if(it.scanned&&it.kind==='deadline'&&it.day<0&&/\bdue\b|deadline/i.test(it.src))return 'Due date unclear in the scan · enter it here.';
    return it.wk?'Week '+it.wk+' · Enter Week 1 or a date here.':'Enter a date here.';
  }
  if(it.dtxt!==undefined)return it.source==='Spreadsheet'?'Spreadsheet':'Entered manually';
  if(it.estimatedFromPlans)return 'Week '+it.wk+' · estimated from matching lesson plans';
  if(it.scanned)return it.wk&&!it.date?'Week '+it.wk+' from image · check the date':'Read from image · check the date';
  if(it.source)return it.source;
  return it.wk?'Week '+it.wk+' · '+(it.day<0?'Monday':OV_WD[it.day][0].toUpperCase()+OV_WD[it.day].slice(1)):'Date found';
}
function ovImportIssue(it){
  if(!ovImpDate(it))return 'date';
  if(ovImportConflict(it))return 'conflict';
  return it.title.trim()?'':'title';
}
function ovWeekMon(iso){
  if(!ovValidDate(iso))return '';
  const d=ovDay(iso),wd=(d.getDay()+6)%7;
  d.setDate(d.getDate()-wd);
  return ovIso(d);
}
function ovSig(e){
  const raw=String(e?.title||'').toLowerCase();
  const clean=raw.replace(/[·—–\-:,()[\]/]+/g,' ').replace(/\s+/g,' ').trim();
  const mod=(clean.match(/^([a-z]{2,6}\d?)\b/)||[])[1]||'';
  const pct=(raw.match(/(\d{1,3})\s*%/)||[])[1]||'';
  const isProj=e?.kind==='presentation'||e?.kind==='deadline'||/\b(proj(?:ect)?|assign(?:ment)?|proposal|mockup|presentation|review|ica)\b/.test(clean);
  let assess='';
  const m=clean.match(/\b(practical\s*test|practical|lab\s*test|test|quiz|exam|assign(?:ment)?|proj(?:ect)?|ica|ca|presentation|review|proposal)\s*(\d+[a-z]?)?\b/);
  if(m){
    let k=m[1].replace(/\s+/g,' ');
    if(k==='practical test'||k==='lab test'||k==='practical')k='test';
    else if(k.startsWith('assign'))k='assign';
    else if(k.startsWith('proj'))k='proj';
    assess=k+(m[2]?' '+m[2]:'');
  }
  return {clean,mod,pct,isProj,assess,wk:ovWeekMon(e?.date||'')};
}
function ovSameEvent(a,b){
  if(!a||!b)return false;
  const sa=ovSig(a),sb=ovSig(b);
  if(sa.clean&&sa.clean===sb.clean)return true;
  if(!sa.wk||sa.wk!==sb.wk)return false;
  if(!sa.mod||sa.mod!==sb.mod)return false;
  if(sa.assess&&sb.assess&&sa.assess===sb.assess)return true;
  if(sa.pct&&sb.pct&&sa.pct===sb.pct&&sa.isProj===sb.isProj)return true;
  return false;
}
function ovMergeEvents(a,b){
  const score=x=>(x.tProctor?3:0)+(x.tBook?3:0)+(x.tFmt?3:0)+(x.desc?2:0)+(x.kind==='test'?1:0)+(x.title&&!x.title.includes('·')?1:0)+(x.title?.length||0)*0.01;
  const [win,los]=score(b)>score(a)?[b,a]:[a,b];
  const merged={...los,...win};
  const adlDate=ovAdlAssessmentDate(a);
  if(adlDate&&adlDate===ovAdlAssessmentDate(b)&&(a.date===adlDate||b.date===adlDate))merged.date=adlDate;
  if(!merged.desc&&los.desc)merged.desc=los.desc;
  if(!merged.tProctor&&los.tProctor)merged.tProctor=los.tProctor;
  if(!merged.tBook&&los.tBook)merged.tBook=los.tBook;
  if(!merged.tFmt&&los.tFmt)merged.tFmt=los.tFmt;
  if(a.done||b.done)merged.done=true;
  const chks=[...(Array.isArray(win.checks)?win.checks:[]),...(Array.isArray(los.checks)?los.checks:[])];
  if(chks.length){const seen=new Set();merged.checks=chks.filter(c=>{const k=String(c?.t||'').toLowerCase();if(!k||seen.has(k))return false;seen.add(k);return true})}
  return merged;
}
function ovCountDups(){
  let n=0;
  for(const p of ovAllProjects()){
    const arr=ovLoadProj(p.id),kept=[];
    for(const e of arr){if(kept.some(k=>ovSameEvent(k,e)))n++;else kept.push(e)}
  }
  return n;
}
function ovDedupeAll(){
  let removed=0;
  for(const p of ovAllProjects()){
    const arr=ovLoadProj(p.id),kept=[];
    let changed=false;
    for(const e of arr){
      const idx=kept.findIndex(k=>ovSameEvent(k,e));
      if(idx>=0){kept[idx]=ovMergeEvents(kept[idx],e);removed++;changed=true}
      else kept.push(e);
    }
    if(changed)ovSaveProj(p.id,kept);
  }
  return removed;
}
function ovAutoDedupeOnce(){
  if(ls.get('amlq-tt-dedupe-v3',false))return;
  ovDedupeAll();
  ls.set('amlq-tt-dedupe-v3',true);
}
function ovImpCheckDups(I){
  if(!I||!Array.isArray(I.list))return {dups:0,sameFiles:[]};
  const all=I.forTT||VIEW==='timetable'?ovLoadAll():ovLoad();
  const norm=s=>String(s||'').trim().toLowerCase();
  const prevFiles=new Set((ls.get('amlq-tt-imp-files',[])||[]).map(norm));
  const files=[...new Set(I.list.map(x=>x.file).filter(Boolean))];
  const sameFiles=files.filter(f=>prevFiles.has(norm(f)));
  let dups=0;
  for(const it of I.list){
    if(!it.on)continue;
    const probe={title:it.title,date:ovImpDate(it),kind:it.kind};
    if(all.some(e=>ovSameEvent(e,probe)))dups++;
  }
  return {dups,sameFiles};
}
function ovUpdateImport(){
  const panel=app.querySelector('.ov-imp');
  if(!panel||!OV.imp)return;
  let count=0,issues=0;
  for(const [index,it] of OV.imp.list.entries()){
    const issue=ovImportIssue(it),date=ovImpDate(it);
    const input=panel.querySelector(`[data-ovi="${index}"][data-f="date"]`);
    if(!input)continue;
    input.closest('li').classList.toggle('off',!it.on);
    if(it.dtxt===undefined)input.value=date?ovNice(date):'';
    input.setAttribute('aria-invalid',String(it.on&&(issue==='date'||issue==='conflict')));
    const options=input.parentElement.querySelector('.ov-date-options');
    options.hidden=issue!=='conflict';
    if(issue==='conflict'){
      const change=ovImportConflict(it);
      const apply=options.querySelector('[data-a="ov-review-date"]');
      apply.textContent='Use '+ovNice(change.date);
      apply.setAttribute('aria-label',apply.textContent+' for '+it.title);
    }
    panel.querySelector(`[data-ovi="${index}"][data-f="title"]`).setAttribute('aria-invalid',String(it.on&&issue==='title'));
    input.nextElementSibling.textContent=ovImportDateStatus(it,date);
    input.nextElementSibling.className=date&&issue!=='conflict'?'mut':'bad';
    input.nextElementSibling.title=date?ovWhen(ovIn(date)):'';
    if(it.on){count++;if(issue)issues++}
  }
  const {dups}=ovImpCheckDups(OV.imp);
  const mode=OV.imp.dupMode||'overwrite';
  const add=panel.querySelector('[data-a="ov-imp-add"]');
  if(add){
    const suf=dups?(mode==='overwrite'?` (overwrite ${dups})`:mode==='skip'?` (skip ${dups} dup)`:` (keep all)`):'';
    add.textContent=`Confirm & Save ${count} date${count===1?'':'s'}${suf}`;
    add.disabled=!count||issues>0;
  }
  const status=panel.querySelector('#ov-import-validation');
  if(status)status.textContent=issues?`Fix ${issues} selected row${issues===1?'':'s'} or untick ${issues===1?'it':'them'} to continue.`:'';
}
async function ovImpAI(){
  const I=OV.imp;if(!I||!SAMPLE||I.busy)return;
  I.busy=true;I.msg='Asking '+(typeof AINAME!=='undefined'?AINAME:'the AI')+' to read the timetable…';if(VIEW==='timetable')timetablePage();else overviewPage();
  const notice=fileNotice('Timetable import');notice.update(I.msg);
  const out=[];
  try{
    for(const [name,raw] of Object.entries(I.raw||{})){
      const code=name.replace(/\.(?:pdf|png|jpe?g|webp)$/i,'').replace(/\s*(lesson|unit learning|learning|module weekly)?\s*plan.*$/i,'').trim().slice(0,16);
      const prompt=`Below is the text of a school lesson plan / timetable PDF ("${name}"), one table row per line, cells split by " | ". Week 1 starts on Monday ${I.w1||'(unknown: use the dates written in the file)'}; weeks run on without gaps unless the file says otherwise.
List every test, quiz, exam, assignment or project deadline, presentation, interview, and every release of an assignment or test. Use the exact date when the file gives one (a "due" date wins). If only a week is given, use the Monday of that week, or the named day of that week (for example "Sunday of Week 17"). Do not list public holidays, lessons or tutorials.
Return only a JSON array: [{"title":"short name with the weight, e.g. Test 2 (25%)","date":"YYYY-MM-DD","week":14,"kind":"test|deadline|presentation|lab|hbl|other","desc":"short topics covered or remarks from the row (optional)","release":true|false}]
---
${raw}`;
      const arr=await askJson(prompt);
      for(const x of Array.isArray(arr)?arr:[]){const d=ovParseDate(String(x?.date||''));if(!d||!x.title)continue;const t=(code?code+' · ':'')+String(x.title).slice(0,80);const desc=String(x?.desc||'').trim().slice(0,400);const kd=OV_KINDS[x.kind]?x.kind:x.release?'other':'deadline';out.push({on:!x.release,title:t,date:d,wk:Number.isInteger(x.week)&&x.week>=1&&x.week<=30?x.week:0,day:-1,writtenDate:true,source:'Read with AI · verify against the PDF',kind:kd,desc,file:name})}
    }
    I.list=out.length?out:I.list;I.msg=out.length?'✓ Read again by the AI. Still check each date before you add.':'The AI found nothing, so the first reading is kept.';
  }catch(e){I.msg=typeof errMsg==='function'?errMsg(e):'The AI could not read it.'}
  I.busy=false;notice.finish(I.msg);if((VIEW==='overview'||VIEW==='timetable')&&OV.imp===I){if(VIEW==='timetable')timetablePage();else overviewPage()}
}
function ovInferTestMeta(title,desc,kind){
  if(kind!=='test')return {};
  const txt=String((title||'')+' '+(desc||'')).toLowerCase();
  const isNonProctor=/\b(non[-\s]?proctor(?:ed)?|online\s+(?:test|quiz|exam)|async(?:hronous)?\s+(?:test|quiz))\b/.test(txt);
  const tProctor=isNonProctor?'non-proctored':'proctored';
  const tBook=isNonProctor?'':/\bopen[-\s]?book\b/.test(txt)?'open':/\bclosed?[-\s]?book\b/.test(txt)?'closed':'';
  const hasPract=/\bpractical\b/.test(txt),hasMcq=/\b(mcq|saq|multiple\s*choice|short\s*answer)\b/.test(txt);
  const tFmt=isNonProctor?'':hasPract&&hasMcq?'both':hasPract?'practical':hasMcq?'mcq-saq':'';
  return {tProctor,...(tBook?{tBook}:{}),...(tFmt?{tFmt}:{})};
}
function ovImpAdd(){
  const I=OV.imp;if(!I)return;
  const selected=I.list.filter(it=>it.on);
  if(!selected.length||selected.some(ovImportIssue))return ovUpdateImport();
  let added=0,updated=0,skipped=0;
  const dupMode=I.dupMode||'overwrite';
  const norm=s=>String(s||'').trim().toLowerCase();
  const files=[...new Set(selected.map(it=>it.file).filter(Boolean))];
  if(files.length){
    const prev=ls.get('amlq-tt-imp-files',[])||[];
    ls.set('amlq-tt-imp-files',[...new Set([...prev,...files])].slice(-60));
  }
  const projs=ovAllProjects();
  const assigned=it=>projs.find(p=>p.name===it.project)||ovNamedProject(it.title,projs)||ovNamedProject(it.file,projs);
  if(I.forTT||VIEW==='timetable'||selected.some(it=>assigned(it)?.id&&assigned(it).id!==(tkPid()||'aml'))){
    const timetable=VIEW==='timetable';
    const fallbackPid=timetable&&TT.proj!=='all'?TT.proj:(tkPid()||'aml');
    const byPid=new Map();
    for(const it of selected){
      const desc=String(it.desc||(it.src&&it.src.trim()!==it.title.trim()?it.src:'')||'').replace(/\s+/g,' ').trim().slice(0,400);
      const kd=Object.hasOwn(OV_KINDS,it.kind)?it.kind:'other';
      const record={title:it.title.trim().slice(0,100),date:ovImpDate(it),kind:kd,...ovInferTestMeta(it.title,desc,kd),...(desc?{desc}:{})};
      const existingProject=it.updateId&&projs.find(p=>ovLoadProj(p.id).some(e=>e.id===it.updateId));
      const pid=existingProject?.id||assigned(it)?.id||fallbackPid;
      if(it.project)record.projectPinned=true;
      if(!byPid.has(pid))byPid.set(pid,ovLoadProj(pid));
      const arr=byPid.get(pid);
      const existingId=it.updateId&&arr.findIndex(e=>e.id===it.updateId);
      if(Number.isInteger(existingId)&&existingId>=0){arr[existingId]={...arr[existingId],...record};updated++;continue}
      const dupIdx=arr.findIndex(e=>ovSameEvent(e,record));
      if(dupIdx>=0){
        if(dupMode==='overwrite'){arr[dupIdx]=ovMergeEvents(arr[dupIdx],{...arr[dupIdx],...record});updated++}
        else if(dupMode==='keep'){arr.push({id:crypto.randomUUID(),...record});added++}
        else skipped++;
      }else{arr.push({id:crypto.randomUUID(),...record});added++}
    }
    if([...byPid.values()].some(arr=>arr.length>200)){
      I.msg='A project timeline can hold 200 dates. Untick some new rows to continue.';
      if(timetable)timetablePage();else overviewPage();
      return;
    }
    for(const [pid,arr] of byPid.entries())ovSaveProj(pid,arr);
    if(I.w1)ls.set('amlq-sem-w1',I.w1);
    OV.imp=null;
    const scope=timetable?TT:OV;
    scope.msg=[added?`Added ${added} date${added===1?'':'s'}.`:'',updated?`Overwrote ${updated} existing date${updated===1?'':'s'}.`:'',skipped?`Skipped ${skipped} duplicate${skipped===1?'':'s'}.`:''].filter(Boolean).join(' ')||'Saved timetable changes.';
    fileResult('Timetable import',scope.msg);
    if(timetable)timetablePage();else overviewPage();
    if(added||updated)offerTimelineReminders();
    return;
  }
  const list=ovLoad(),byId=new Map(list.map(e=>[e.id,e]));
  const updatedIds=new Set();
  for(const it of selected){
    const desc=String(it.desc||(it.src&&it.src.trim()!==it.title.trim()?it.src:'')||'').replace(/\s+/g,' ').trim().slice(0,400);
    const kd=Object.hasOwn(OV_KINDS,it.kind)?it.kind:'other';
    const record={title:it.title.trim().slice(0,100),date:ovImpDate(it),kind:kd,...ovInferTestMeta(it.title,desc,kd),...(desc?{desc}:{})};
    const existing=byId.get(it.updateId);
    if(existing){
      if(updatedIds.has(existing.id)){skipped++;continue}
      updatedIds.add(existing.id);
      Object.assign(existing,record);updated++;
    }else{
      const dupIdx=list.findIndex(e=>ovSameEvent(e,record));
      if(dupIdx>=0){
        if(dupMode==='overwrite'){list[dupIdx]=ovMergeEvents(list[dupIdx],{...list[dupIdx],...record});updated++}
        else if(dupMode==='keep'){list.push({id:crypto.randomUUID(),...record});added++}
        else skipped++;
      }else{list.push({id:crypto.randomUUID(),...record});added++}
    }
  }
  if(list.length>200){I.msg='The timeline can hold 200 dates. Untick some new rows to continue.';return overviewPage()}
  if(I.w1)ls.set('amlq-sem-w1',I.w1);
  ovSave(list);OV.imp=null;
  OV.msg=[added?`Added ${added} date${added===1?'':'s'}.`:'',updated?`Overwrote ${updated} existing date${updated===1?'':'s'}.`:'',skipped?`Skipped ${skipped} duplicate${skipped===1?'':'s'}.`:''].filter(Boolean).join(' ')||'Saved timetable changes.';
  fileResult('Timetable import',OV.msg);
  overviewPage();
  if(added||updated)offerTimelineReminders();
}
function ovImpHTML(){
  const I=OV.imp;if(!I)return '';
  if(I.busy)return `<div class="ov-imp"><p class="mut" id="ov-import-progress" role="status">⏳ ${esc(I.msg||'Working…')}</p></div>`;
  const needW1=I.list.some(it=>it.wk&&it.source!=='Spreadsheet');
  const files=[...new Set(I.list.map(it=>it.file))],csv=files.some(file=>/\.csv$/i.test(file));
  const savedIds=new Set(ovLoad().map(e=>e.id));
  const {dups,sameFiles}=ovImpCheckDups(I);
  const dupMode=I.dupMode||'overwrite';
  const dupBanner=(dups||sameFiles.length)?`<div class="ov-imp-dup"><b>⚠️ ${sameFiles.length?`Already imported before (${esc(sameFiles.join(', '))})`:''}${sameFiles.length&&dups?' · ':''}${dups?`${dups} matching existing entry${dups===1?'':' entries'} found`:''}</b><div class="row"><button type="button" class="chip${dupMode==='overwrite'?' on':''}" data-a="ov-imp-dup" data-v="overwrite">Overwrite existing</button><button type="button" class="chip${dupMode==='skip'?' on':''}" data-a="ov-imp-dup" data-v="skip">Skip duplicates</button><button type="button" class="chip${dupMode==='keep'?' on':''}" data-a="ov-imp-dup" data-v="keep">Keep both</button></div></div>`:'';
  return `<div class="ov-imp"><div class="ov-imphead"><b>Review &amp; confirm timetable import</b><span class="mut">${I.list.length} found in ${files.length} file${files.length===1?'':'s'} · edit any row before saving</span></div>
    ${I.msg?`<p class="mut" role="status" style="margin:6px 0">${esc(I.msg)}</p>`:''}
    ${dupBanner}
    ${I.list.length?`<details class="ov-date-rules"><summary>How dates are chosen</summary><p class="mut">The importer checks the printed date against the teaching week. If they disagree, use the suggested date, keep the original, or enter a confirmed date.</p></details>`:''}
    ${csv?'<p class="mut">Rows with a matching ID can update saved dates. Unticked rows leave saved dates in place.</p>':''}
    ${needW1?`<label class="field ov-w1">Week 1 starts on <small class="mut">Enter the Monday of your first teaching week.</small><input id="ov-w1" type="text" aria-describedby="ov-w1-status" value="${esc(I.w1?ovNice(I.w1):'')}" placeholder="e.g. 19 Oct 2026"><small id="ov-w1-status" role="status"></small></label>${I.suggested&&!I.w1?`<div class="ov-date-rules"><button class="chip" data-a="ov-use-printed-date">Use ${esc(ovNice(I.suggested))} as Week 1</button></div>`:''}`:''}
    ${I.list.length?`<ul class="ov-implist">${I.list.map((it,i)=>`<li class="${it.on?'':'off'}"><input type="checkbox" data-ovi="${i}" data-f="on" ${it.on?'checked':''} aria-label="Include this date"><input type="text" class="ov-it" data-ovi="${i}" data-f="title" value="${esc(it.title)}" maxlength="100" aria-label="What"><span class="ov-id"><input type="text" data-ovi="${i}" data-f="date" value="${esc(it.dtxt??'')}" placeholder="e.g. 23 Nov" aria-label="Date" aria-describedby="ov-date-status-${i}"><small id="ov-date-status-${i}"></small><span class="ov-date-options" hidden><button type="button" class="chip" data-a="ov-review-date" data-v="${i}">Use suggested date</button><button type="button" class="chip" data-a="ov-review-date" data-v="${i}" data-keep="1">Keep original</button></span>${savedIds.has(it.updateId)?'<small class="mut">Updates an existing date</small>':''}</span><select data-ovi="${i}" data-f="kind" aria-label="Type">${Object.entries(OV_KINDS).map(([k,l])=>`<option value="${k}"${k===it.kind?' selected':''}>${l}</option>`).join('')}</select></li>`).join('')}</ul>`:''}
    <p class="mut" id="ov-import-validation" role="status"></p>
    <div class="row ov-impbtn">${I.list.length?`<button class="btn" data-a="ov-imp-add" disabled>Confirm &amp; Save</button><button class="btn alt" data-a="ov-imp-csv">Download CSV</button>`:''}${SAMPLE&&Object.keys(I.raw||{}).length?`<button class="btn alt" data-a="ov-imp-ai" title="Let the AI read the file again">✨ Read with AI</button>`:''}<button class="btn alt" data-a="ov-imp-cancel">Cancel</button></div></div>`;
}
app.addEventListener('input',e=>{
  if(VIEW!=='overview'&&VIEW!=='timetable')return;
  const t=e.target;
  if(t.id==='ov-date')return ovHint();
  if(t.id==='ov-title')t.setCustomValidity('');
  if(!OV.imp)return;
  if(t.id==='ov-w1'){
    const date=ovParseDate(t.value,''),valid=date&&ovDay(date).getDay()===1;
    OV.imp.w1=valid?date:'';
    const invalid=!!t.value.trim()&&!valid;
    t.setAttribute('aria-invalid',String(invalid));
    const status=app.querySelector('#ov-w1-status');
    status.className=invalid?'bad':'mut';
    status.textContent=invalid?'Enter a valid Monday, e.g. 19 Oct 2026.':date?ovNice(date):'';
    return ovUpdateImport();
  }
  const it=OV.imp.list[t.dataset?.ovi];
  if(!it)return;
  const field=t.dataset.f;
  if(field==='title')it.title=t.value;
  if(field==='date')it.dtxt=t.value;
  if(field==='on')it.on=t.checked;
  if(field==='kind'&&OV_KINDS[t.value])it.kind=t.value;
  ovUpdateImport();
});
app.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='lf-tk-folder')return lfPreviewTrackerUpload(t);
  if(VIEW==='tracker'&&t.dataset.lfTkf!==undefined){
    const file=LF.tkFiles[Number(t.dataset.lfTkf)];if(file)file.checked=t.checked;return;
  }
  if(t.id==='lf-tk-files'&&t.files?.length){const f=[...t.files];t.value='';return lfBuildTrackerFromFiles(f,(PNAME||'Project')+' Tracker')}
  if(t.id==='lf-proj-fallback'&&t.files?.length){
    const names=[...new Set([...t.files].map(f=>(f.webkitRelativePath||'').split('/')[1]).filter(n=>n&&!n.startsWith('.')&&!/^!timetable$/i.test(n)))].sort();
    LF.projSubs=names.map(name=>({name,handle:null}));LF.projName=(t.files[0]?.webkitRelativePath||'').split('/')[0]||'Selected folder';LF.projPanel=true;
    LF.msg=`Found ${names.length} Project folder${names.length===1?'':'s'}.`;projects();return;
  }
  if(VIEW!=='overview'&&VIEW!=='timetable')return;
  if(t.id==='ov-pdf'&&t.files?.length){const f=[...t.files];t.value='';return ovImport(f)}
  if(t.id==='tt-imp-file'&&t.files?.length){
    const f=[...t.files];t.value='';
    if(TT.view==='classes')return ovImportWeeklyClasses(f);
    return ovImport(f);
  }
  if(t.dataset?.ovi!==undefined&&OV.imp){
    const it=OV.imp.list[t.dataset.ovi];
    if(it){
      const field=t.dataset.f;
      if(field==='on')it.on=t.checked;
      if(field==='kind'&&OV_KINDS[t.value])it.kind=t.value;
      ovUpdateImport();
    }
    return;
  }
  if(t.dataset?.ovDone){
    const id=t.dataset.ovDone,pid=t.dataset.pid||(tkPid()||'aml');
    ovSaveProj(pid,ovLoadProj(pid).map(x=>x.id===id?{...x,done:t.checked}:x));
    {const y=scrollY;if(VIEW==='timetable')timetablePage();else overviewPage();scrollTo({top:y,behavior:'instant'})}
    return;
  }
  if(t.id==='ov-dpick'){const i=document.getElementById('ov-date');if(i&&t.value){i.value=ovNice(t.value);ovHint()}}
  if(t.id==='tt-day-pick'&&t.value){TT.selDate=t.value;TT.clsMode='day';ls.set('amlq-cls-mode','day');timetablePage();return}
  if(t.id==='ov-kind'){const m=document.getElementById('ov-tmeta');if(m)m.hidden=t.value!=='test'}
});
