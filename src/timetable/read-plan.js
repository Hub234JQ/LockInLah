/* ----- lesson plan / timetable PDF: read where each piece of text sits, find the Week column, then the tests and deadlines in each week ----- */
const OV_KEY=/\b(tests?\s*\d*|quiz(?:zes)?|exam|mcq|assignments?|assn\s*\d*|proj\s*\d|project|presentation|interview|practical\s*\d|submission|deadline|due|pitch)\b/i;
const OV_STRONG=/%|\bdue\b|deadline|submi|\btest\s*\d|\bquiz\s*\d|exam|mcq|interview|presentation|releas/i;
const OV_SKIP=/revision|consult|tutorial ?\/|e-?learning|show combined|please do|preparation|discussion|please indicate|weightage|assessment type|^assessment|^remarks/i;
const OV_OCR_ROOT='https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist';
let ovOcrLibrary;
function ovCreateOcr(logger){
  if(!ovOcrLibrary)ovOcrLibrary=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=OV_OCR_ROOT+'/tesseract.min.js';
    script.onload=()=>window.Tesseract?resolve(window.Tesseract):reject(new Error('Text recognition could not start.'));
    script.onerror=()=>{script.remove();reject(new Error('Text recognition failed to load. Check your connection and try again.'))};
    document.head.append(script);
  }).catch(error=>{ovOcrLibrary=null;throw error});
  return ovOcrLibrary.then(engine=>engine.createWorker('eng',engine.OEM.LSTM_ONLY,{workerPath:OV_OCR_ROOT+'/worker.min.js',logger}));
}
function ovOcrCells(tsv,width,page,xOffset=0,yOffset=0){
  const scale=612/width,lines=[];
  const words=String(tsv||'').split(/\r?\n/).flatMap(line=>{
    const [level,,,,,,left,top,w,h,score,...parts]=line.split('\t');
    const s=parts.join(' ').trim();
    if(level!=='5'||!s||Number(score)<0)return [];
    return [{x:(Number(left)+xOffset)*scale,y:(Number(top)+yOffset+Number(h)*.8)*scale,w:Number(w)*scale,h:Number(h)*scale,s}];
  }).sort((a,b)=>a.y-b.y||a.x-b.x);
  for(const word of words){
    let row=lines.findLast(row=>Math.abs(row.y-word.y)<=3);
    if(!row){row={y:word.y,words:[]};lines.push(row)}
    row.words.push(word);
  }
  return lines.flatMap(row=>{
    const cells=[];
    let end=-Infinity;
    for(const word of row.words.sort((a,b)=>a.x-b.x)){
      const divider=word.s.startsWith('|')||word.s.startsWith('│');
      const text=word.s.replace(/^[|│]+|[|│]+$/g,'');
      if(!text){end=-Infinity;continue}
      if(!divider&&word.x-end<=Math.max(5,word.h*.85))cells.at(-1).s+=' '+text;
      else cells.push({p:page,x:word.x,y:-row.y,s:text});
      end=word.s.endsWith('|')?-Infinity:word.x+word.w;
    }
    return cells;
  });
}
async function ovImageRows(file,recognize,tidy){
  const bitmap=await createImageBitmap(file).catch(()=>{throw new Error('Could not open this image. Use PNG, JPEG or WebP.')});
  const canvas=document.createElement('canvas');
  try{
    const scale=Math.min(2800/Math.max(bitmap.width,bitmap.height),2100/bitmap.width,2);
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));
    canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    if(!tidy)return await recognize(canvas,1);
    /* class timetables: read a cleaned copy first, and note the box around each text so long classes keep their full time */
    const image=ctx.getImageData(0,0,canvas.width,canvas.height),plain=ctx.getImageData(0,0,canvas.width,canvas.height),boxAt=window.STUDY.cleanTable(image.data,canvas.width,canvas.height);
    const box=rows=>{const z=canvas.width/612,seen=new Map();for(const c of rows){const r=boxAt(c.x*z+10,-c.y*z-4);if(r&&!seen.has(r))seen.set(r,{x0:r.x0/z,x1:r.x1/z,y0:-r.y0/z,y1:-r.y1/z});if(r)c.box=seen.get(r)}return rows};
    ctx.putImageData(image,0,0);
    const first=box(await recognize(canvas,1)),found=window.STUDY.readClasses(first).length;
    if(found>=8)return first;
    ctx.putImageData(plain,0,0);
    const second=box(await recognize(canvas,1));
    return window.STUDY.readClasses(second).length>found?second:first;
  }finally{bitmap.close();canvas.width=canvas.height=0}
}
async function ovPdfRows(file,recognize){
  if(!PDFJS){PDFJS=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs');PDFJS.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs'}
  const doc=await PDFJS.getDocument({data:await file.arrayBuffer()}).promise,items=[];
  let scanned=false;
  try{
    for(let p=1;p<=Math.min(doc.numPages,12);p++){
      const pg=await doc.getPage(p),tc=await pg.getTextContent();
      const text=tc.items.flatMap(it=>{
        const s=String(it.str||'').replace(/\s+/g,' ').trim();
        return s?[{p,x:it.transform[4],y:it.transform[5],s}]:[];
      });
      if(text.map(it=>it.s).join('').length>=40){items.push(...text);continue}
      scanned=true;
      const base=pg.getViewport({scale:1}),viewport=pg.getViewport({scale:Math.min(2800/Math.max(base.width,base.height),2100/base.width)});
      const canvas=document.createElement('canvas');
      canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
      try{
        await pg.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
        const rows=await recognize(canvas,p);
        for(const row of rows){
          row.x*=base.width/612;
          row.y=row.y*base.width/612+base.height;
          items.push(row);
        }
      }finally{canvas.width=canvas.height=0}
    }
    return {items,scanned,truncated:doc.numPages>12};
  }finally{await doc.destroy()}
}
function ovDateIn(text,short=false){
  const re=/\b(20\d{2}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[\/-]\d{1,2}[\/.-](?:20\d{2}|\d{2})(?!\d)|\d{1,2}[.]\d{1,2}[.](?:20\d{2}|\d{2})(?!\d)|\d{1,2}(?:st|nd|rd|th)?[ .\/-]*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(?:[ ,\/.-]*(?:20\d{2}|\d{2})(?![\d%]))?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(?:[ ,]+20\d{2})?|\d{1,2}\/\d{1,2}(?![\d\/]))\b/gi;
  const due=text.search(/\bdue\b|deadline|submi/i);
  const all=[...text.matchAll(re)].flatMap(m=>{
    const bare=/^\d{1,2}\/\d{1,2}$/.test(m[1]);
    if(bare&&!short&&(due<0||m.index<due))return [];
    const d=ovParseDate(m[1].replace(/([a-z])\s*\/\s*(?=\d)|(?<=\d)\s*\/\s*(?=[a-z])/gi,'$1 '));
    return d?[{d,i:m.index}]:[];
  });
  return (due>=0&&all.find(x=>x.i>due)||all[0])?.d||'';
}
function ovPlanParse(items,name,w1Hint=''){
  const out={w1:'',items:[]};
  const sorted=items.slice().sort((a,b)=>a.p-b.p||b.y-a.y||a.x-b.x);
  const year=/\b20\d{2}\b/.exec(name+' '+sorted.slice(0,25).map(i=>i.s).join(' '))?.[0]||new Date().getFullYear();
  const weekHeaders=sorted.filter(i=>/^(?:teaching |academic )?(?:week|wk)(?:\s*(?:no\.?|number|\/\s*date))?$/i.test(i.s));
  const dateHeaders=sorted.filter(i=>/^(?:week commencing|(?:start |lesson |week )?dates?|period)$/i.test(i.s));
  const isColumn=(headers,item,tolerance)=>headers.some(h=>h.p<=item.p&&(h.p<item.p||h.y>item.y)&&Math.abs(h.x-item.x)<=tolerance);
  const ints=sorted.flatMap(i=>{
    const match=/^(?:(?:week|wk)\s*[:.]?\s*)?(\d{1,2})(?:\s*[&–-]\s*\d{1,2})?$/i.exec(i.s);
    const n=Number(match?.[1]);
    return n>=1&&n<=30?[{...i,n}]:[];
  });
  let weeks=[],bestScore=0;
  for(const col of ints){
    const seq=ints.filter(i=>Math.abs(i.x-col.x)<=10);
    const run=seq.slice(1).filter((i,k)=>i.n>seq[k].n&&i.n<=seq[k].n+3).length;
    const labelled=seq.some(i=>/^(week|wk)/i.test(i.s)||isColumn(weekHeaders,i,20));
    if(!labelled&&run<2)continue;
    const score=run+(labelled?ints.length+1:0);
    if(score>bestScore){bestScore=score;weeks=seq.filter((i,k)=>!k||i.n>seq[k-1].n)}
  }
  const wx=weeks.length?Math.max(...weeks.map(w=>w.x)):0;
  const cells=[];
  OV_NEAR=w1Hint||year+'-07-01';
  for(let idx=0;idx<sorted.length;idx++){
    const i=sorted[idx],next=sorted[idx+1];
    const glued=/^(\d{1,2}\/\d{1,2}\/\d{2})(\d{1,2})$/.exec(i.s);
    if(glued&&!/\/20\d{2}$/.test(i.s)&&+glued[2]>=1&&+glued[2]<=30){
      const d=ovParseDate(glued[1]);
      if(d){const n=+glued[2],week=weeks.find(w=>w.p===i.p&&w.n===n);if(week)week.d=d;else weeks.push({...i,n,d});continue}
    }
    if(!/^[\s(]*(?:(?:sun|mon|tue|wed|thu|fri|sat)[a-z]*[,.]?\s+)?(?:\d|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(i.s)||OV_KEY.test(i.s)||/%/.test(i.s))continue;
    const inDateColumn=isColumn(dateHeaders,i,35);
    const rangeEnd=/\b(?:to|until)\b|\s[-–—]\s/.test(i.s);
    const split=next&&next.p===i.p&&Math.abs(next.y-i.y)<3&&next.x>i.x&&next.x-i.x<46;
    const joined=split?i.s+' '+next.s:i.s;
    const compactRange=/^(\d{1,2})\s*[-–—]\s*\d{1,2}(\s+[a-z].*)$/i.exec(i.s);
    const raw=compactRange?compactRange[1]+compactRange[2]:rangeEnd?i.s.split(/\b(?:to|until)\b|\s*[-–—]\s+(?=\d)/i)[0]:i.s;
    const clean=value=>value.trim().replace(/\s*([/])\s*/g,'$1').replace(/^\(|\)$/g,'').replace(/^(sun|mon|tue|wed|thu|fri|sat)[a-z]*[,.]?\s+/i,'');
    const d=(split&&ovParseDate(clean(joined)))||ovParseDate(clean(raw))||(inDateColumn?ovDateIn(i.s,true):'');
    if(d){
      cells.push({...i,d,inDateColumn});
      if(inDateColumn||Math.abs(i.x-wx)<=115)OV_NEAR=d;
    }
  }
  weeks.sort((a,b)=>a.p-b.p||b.y-a.y);
  for(const cell of cells){
    if(!cell.inDateColumn&&Math.abs(cell.x-wx)>115)continue;
    const samePage=weeks.filter(w=>w.p===cell.p);
    const week=samePage.find(w=>Math.abs(w.y-cell.y)<=5)||samePage.findLast(w=>w.y>=cell.y&&w.y-cell.y<=45);
    if(week&&!week.d)week.d=cell.d;
  }
  const votes={};
  for(const w of weeks){if(!w.d||!/^\d{4}/.test(w.d))continue;const x=ovDay(w.d);x.setDate(x.getDate()-(x.getDay()+6)%7-7*(w.n-1));const k=ovIso(x);votes[k]=(votes[k]||0)+1}
  out.w1=Object.entries(votes).sort((a,b)=>b[1]-a[1])[0]?.[0]||'';
  const w1=out.w1||w1Hint;
  OV_NEAR=w1?ovIso(new Date(+ovDay(w1)+90*864e5)):cells[0]?.d||year+'-07-01';
  /* the Activities column: what happens in class, not the assessment list */
  const hdr=items.filter(i=>/^(sub-?tasks|topics|tutorial via)/i.test(i.s)).sort((a,b)=>a.x-b.x)[0];
  const hdrs=hdr?items.filter(i=>i.p===hdr.p&&Math.abs(i.y-hdr.y)<16&&i.x>hdr.x+40).map(i=>i.x).sort((a,b)=>a-b):[];
  const actL=hdr?Math.max(wx+12,hdr.x-80):-1,actR=hdr?(hdrs[0]||hdr.x+150)-4:-1;
  /* text blocks: lines in the same column that sit close together */
  const blocks=[];
  for(const i of sorted){const b=blocks.find(b=>b.p===i.p&&Math.abs(b.x-i.x)<8&&b.y-i.y>0&&b.y-i.y<=14&&!(OV_KEY.test(b.s)&&OV_KEY.test(i.s)&&!/^\(?\s*(?:due|deadline|wk|week)\b/i.test(i.s)));if(b){b.s+=' '+i.s;b.y=i.y;b.ys.push(i.y)}else blocks.push({p:i.p,x:i.x,y:i.y,ys:[i.y],s:i.s})}
  /* a lone "30%" printed beside its title joins it */
  for(const b of blocks.filter(b=>/^\(?\d{1,3}%\)?[;,.]?$/.test(b.s))){const t=blocks.filter(o=>o!==b&&o.p===b.p&&Math.abs(o.x-b.x)<70&&o.y-Math.max(...b.ys)>=-2&&o.y-Math.max(...b.ys)<=16&&!/%/.test(o.s)).sort((a,c)=>Math.abs(a.x-b.x)-Math.abs(c.x-b.x))[0];if(t){t.s+=' '+b.s;b.s=''}}
  /* "(Due Week 3, Sunday)" or "Due: Sun 31 May" printed under its title joins it */
  for(const b of blocks.filter(b=>/^\(?\s*(?:due|deadline)\b/i.test(b.s))){const t=blocks.filter(o=>o!==b&&o.s&&o.p===b.p&&Math.abs(o.x-b.x)<40&&o.y>b.y&&o.y-Math.max(...b.ys)<=30).sort((a,c)=>(/%|submi/i.test(c.s)-/%|submi/i.test(a.s))||a.y-c.y)[0];if(t){t.s+=' '+b.s;t.ys.push(...b.ys);b.s=''}}
  const top=weeks[0];
  const center=w=>w.y;
  const wkOf=b=>{const cy=(Math.max(...b.ys)+Math.min(...b.ys))/2;let best=null,bd=1e9;for(const w of weeks){if(w.p!==b.p)continue;const d=Math.abs(center(w)-cy);if(d<bd){bd=d;best=w}}return bd<=90?best:null};
  const code=String(name||'').replace(/\.(?:pdf|png|jpe?g|webp)$/i,'').replace(/\s*(lesson|unit learning|learning|module weekly)?\s*plan.*$/i,'').trim().slice(0,16);
  const seen=new Map();
  for(const b of blocks){
    const T=b.s.replace(/\s+/g,' ').trim();
    if(top?.n===1&&b.p===top.p&&Math.min(...b.ys)>top.y+45)continue;
    if(T.length<4||T.length>260||!OV_KEY.test(T)||!OV_STRONG.test(T)||(OV_SKIP.test(T)&&!/%/.test(T)))continue;
    if(/^(sun|mon|tue|wed|thu|fri|sat)[a-z]*,|make up ph|\bph\b:?|public holiday|replacement class|term break/i.test(T))continue;
    if(hdr&&b.p>=1&&b.x>=actL&&b.x<actR&&!/%|\btest\s*\d|\bquiz\s*\d|\bexam\b|\bmcq\b/i.test(T))continue;
    const release=/releas|instructions for|\bstarts?\b/i.test(T)&&!/\bdue\b|submi/i.test(T);
    const explicitWeek=T.match(/\b(?:week|wk)\s*[.:]?\s*(\d{1,2})\b(?!\s*(?:,|&|[-–]|to\b|and\b)\s*\d)(?:[,\s]*(sun|mon|tue|wed|thu|fri|sat)[a-z]*)?/i);
    const weekdayFirst=T.match(/\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*\s+of\s+(?:week|wk)\s*(\d{1,2})\b/i);
    const weekday=weekdayFirst?.[1]||explicitWeek?.[2]||T.match(/\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i)?.[1];
    const day=weekday?OV_WD.indexOf(weekday.slice(0,3).toLowerCase()):-1;
    const rowWeek=wkOf(b),wk=Number(weekdayFirst?.[2]||explicitWeek?.[1]||rowWeek?.n||0);
    const sameRow=cells.filter(c=>c.p===b.p&&b.ys.some(y=>Math.abs(y-c.y)<=5)&&(c.inDateColumn||c.x<b.x));
    const rowDate=sameRow.length===1?sameRow[0].d:'';
    let date=ovDateIn(T),source=date?'Written in the PDF':'';
    const writtenDate=!!date;
    if(!date){
      const anchor=weeks.find(w=>w.n===wk&&w.d);
      if(rowDate&&!weekdayFirst&&!explicitWeek&&day<0){date=rowDate;source='Timetable row'}
      else if(anchor&&(day>=0||!rowDate||weekdayFirst||explicitWeek)){
        const d=ovDay(anchor.d);
        if(day>=0)d.setDate(d.getDate()-(d.getDay()+6)%7+(day+6)%7);
        date=ovIso(d);source='Week '+wk+' in timetable';
      }
    }
    const sent=T.split(/(?<=[.;])\s+/).find(x=>OV_KEY.test(x)&&OV_STRONG.test(x))||T;
    let title=sent.split(/\s*(?:,?\s*\bdue\b|\(due|\(wk|\bwk\s*\d|\bdeadline\b|coverage|covers\b|\d{4}\s*hrs|\(\s*sun|[-–]?\s*non[- ]?proctored|[-–]?\s*closed book|\d+(?:\.\d+)?\s*hrs?\b|;\s*project submission|individual assignment)/i)[0].replace(/[\s,;:(\-–]+$/,'').trim();
    if(title.length<3)title=sent.slice(0,60);
    if(release&&!/releas|\bstarts?\b/i.test(title))title=title.replace(/^instructions for\s*/i,'')+' released';
    title=(code?code+' · ':'')+title.slice(0,80);
    const kind=release?'other':/test|quiz|exam|mcq/i.test(T)&&!/assignment|proj/i.test(T.slice(0,20))?'test':/practical\s*\d/i.test(T)?'lab':'deadline';
    const km=T.match(/\b(test|quiz|assignment|assn|proj|practical|mcq|exam|project|ica)\s*#?\s*(\d+[ab]?)?/i);
    const key=(km?km[1].toLowerCase().replace('assignment','assn')+(km[2]||''):T.slice(0,20).toLowerCase())+(release?':r':'')+(/interview/i.test(T)?':i':/review/i.test(T)?':v':/update/i.test(T)?':u':/submi|\bdue\b/i.test(T)&&!km?.[2]?':s':'');
    const it={on:!release,title,date,wk,day,kind,src:T,source,writtenDate};
    const preceding=out.items.at(-1);
    if(date&&/^Individual Assignment\s+Due\b/i.test(T)&&preceding?.wk===wk&&/\bsubmission of ICA\b/i.test(preceding.src)&&preceding.source!=='Written in the PDF'){
      Object.assign(preceding,{date,source,writtenDate});
      continue;
    }
    const prev=seen.get(key);
    if(prev){if(!prev.date&&date||(!prev.date||date)&&/%/.test(T)&&!/%/.test(prev.src))Object.assign(prev,it);continue}
    seen.set(key,it);out.items.push(it);
  }
  OV_NEAR=null;
  return out;
}
const ovNice=d=>d?ovDay(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'';
function ovHint(){
  const i=document.getElementById('ov-date'),h=document.getElementById('ov-dhint');if(!i||!h)return;
  const v=i.value.trim(),d=ovParseDate(v);
  i.setAttribute('aria-invalid',String(!!v&&!d));
  h.className='ov-dhint'+(v&&!d?' bad':'');
  h.textContent=!v?'Type it any way: 23/11, 23 Nov, next Fri, in 3 days'+(ovW1()?', week 6 Sun':''):d?'✓ '+ovDay(d).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+' · '+ovWhen(ovIn(d)):/\b(week|wk)\b/i.test(v)&&!ovW1()?'Set "Week 1 starts on" first (import a timetable), or type the date.':'Can’t read this date. Try 23/11/2026 or 23 Nov.';
}
