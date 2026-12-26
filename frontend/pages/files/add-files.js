/* add picked or dropped files; folders keep only supported files, sorted by path */
function npAdd(list,fromDir){
  let fs_=[...list];
  if(fromDir)fs_=fs_.filter(f=>NPEXT.test(f.name)&&!/(^|\/)\./.test(f.webkitRelativePath||f.name)&&!/(^|\/)(\.ipynb_checkpoints|__pycache__|node_modules)\//.test(f.webkitRelativePath||'')).sort((x,y)=>(x.webkitRelativePath||x.name).localeCompare(y.webkitRelativePath||y.name,undefined,{numeric:true}));
  const bad=fs_.filter(f=>!NPEXT.test(f.name));fs_=fs_.filter(f=>NPEXT.test(f.name));
  for(const f of fs_)if(!NPSEL.some(x=>x.name===f.name&&x.size===f.size))NPSEL.push(f);
  fileResult('Project import','File added. Review your project settings to continue.');
  npCount();setMsg(bad.length?'Skipped '+bad.map(f=>f.name).join(', ')+' (not a supported type).':fromDir&&!fs_.length?'That folder has no supported files.':'');
}
const npSize=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
function npListHTML(){
  if(!NPSEL.length)return '<p class="mut" style="margin:6px 0 0;font-size:13px;text-align:center">No files yet.</p>';
  return NPSEL.map((f,i)=>{const [k,t]=npMode(f);return `<div class="np-file"><span title="${esc(f.webkitRelativePath||f.name)}">${IMGEXT.test(f.name)?'🖼️':'📄'} ${esc(f.webkitRelativePath||f.name)}</span><small class="np-mode ${k}">${esc(t)}</small><small>${npSize(f.size)}</small><button class="np-x" data-a="np-rm" data-v="${i}" aria-label="Remove ${esc(f.name)}" title="Remove">✕</button></div>`}).join('')
    +(NPSEL.length>1?'<p style="margin:2px 0 0;text-align:right"><button class="chip" data-a="np-clear" style="min-height:28px;padding:2px 10px;font-size:12px">Remove all</button></p>':'');
}
function npCount(){const el=document.getElementById('npcnt');if(!el)return;el.innerHTML=npListHTML();const go=document.querySelector('[data-a=npgo]');if(go&&!go.disabled&&!NPRETRY)go.textContent=projectSubmitLabel(NPT);const mn=document.getElementById('np-method-note');if(mn)mn.textContent=projectMethodNote();return;const f=npPicked(),dn=0;el.textContent=f.length?f.length+' file'+(f.length>1?'s':'')+' chosen: '+f.slice(0,6).map(x=>x.webkitRelativePath||x.name).join(', ')+(f.length>6?' …':''):dn?'That folder has no supported files (PDF, Word, PowerPoint, HTML, .ipynb, .txt, .md, .py, .csv).':'No files chosen.'}
let projectImportNotice;
const setMsg=t=>{NPMSG=t;projectImportNotice?.update(t.split('\n')[0]);const el=document.getElementById('npmsg');if(el)el.textContent=t};
let PDFJS=null;
/* Gemini takes PDFs up to ~20 MB per request; base64 adds a third, so keep the file itself under 14 MB */
const PDF_MAX=14*1024*1024,MEDIA_MAX=Math.ceil(PDF_MAX*4/3);
const fileB64=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=()=>no(r.error);r.readAsDataURL(f)});
const IMGEXT=/\.(jpe?g|png|webp|heic|heif)$/i;
const imgMime=n=>/\.png$/i.test(n)?'image/png':/\.webp$/i.test(n)?'image/webp':/\.heic$/i.test(n)?'image/heic':/\.heif$/i.test(n)?'image/heif':'image/jpeg';
/* how much of a long file one AI call reads: Gemini reads very long text, the other free AIs less */
const TEXT_PART=40000,GEM_TEXT=300000,TEXT_PARTS=4;
/* split long notes at page/slide breaks so the AI reads all of it, not just the start */
function splitText(t,size,max){
  const parts=[];let rest=t;
  while(rest.length>size&&parts.length<max-1){
    let cut=rest.lastIndexOf('\n[page ',size);if(cut<size/2)cut=rest.lastIndexOf('\n[slide ',size);if(cut<size/2)cut=rest.lastIndexOf('\n',size);if(cut<size/2)cut=size;
    parts.push(rest.slice(0,cut));rest=rest.slice(cut);
  }
  parts.push(rest.slice(0,size));return {parts,cut:rest.length>size};
}
/* share the question counts across the parts of a long file */
function splitMix(mix,k){const out=Array.from({length:k},()=>({}));let i=0;for(const [t,n] of Object.entries(mix))for(let j=0;j<n;j++){out[i%k][t]=(out[i%k][t]||0)+1;i++}return out}
/* pictures inside Word / PowerPoint files (diagrams, screenshots); tiny ones are icons and logos */
async function officeMedia(f){
  if(!JSZIP)JSZIP=(await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm')).default;
  const zip=await JSZIP.loadAsync(await f.arrayBuffer());
  const ks=Object.keys(zip.files).filter(k=>/^(ppt|word)\/media\/[^/]+\.(png|jpe?g|webp)$/i.test(k)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  const out=[];let size=0;
  for(const k of ks){if(out.length>=40)break;const b=await zip.file(k).async('base64');if(b.length<20000)continue;if(size+b.length>MEDIA_MAX*0.9)break;size+=b.length;out.push({mime:imgMime(k),data:b})}
  return out;
}
/* what will happen to each picked file, shown in the file list */
function npMode(f){
  const gem=projectMethod()==='built-in'&&!!SAMPLE?.gemini,n=f.name;
  if(/\.json$/i.test(n))return ['','Saved project'];
  if(IMGEXT.test(n))return gem?(f.size<=PDF_MAX?['ok','✓ Photo']:['warn','⚠ Too big']):['warn','⚠ Photos need Gemini'];
  if(/\.pdf$/i.test(n))return gem?(f.size<=PDF_MAX?['ok','✓ Whole PDF, diagrams too']:['warn','⚠ Too big: text only']):['','Text only'];
  if(/\.(pptx|docx)$/i.test(n))return gem?['ok','✓ Text + pictures']:['','Text only'];
  return ['','Text'];
}
async function readPdf(f){
  if(!PDFJS){PDFJS=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs');PDFJS.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs'}
  const doc=await PDFJS.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise;let out='';
  for(let i=1;i<=doc.numPages;i++){const pg=await doc.getPage(i);const tc=await pg.getTextContent();out+='\n[page '+i+']\n'+tc.items.map(x=>x.str).join(' ')}
  return out;
}
let JSZIP=null;
/* .docx and .pptx are zip files of XML: pull out the paragraph text */
async function readOffice(f){
  if(!JSZIP)JSZIP=(await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm')).default;
  const zip=await JSZIP.loadAsync(await f.arrayBuffer()),n=f.name.toLowerCase();
  const paras=(xml,p,t)=>{const d=new DOMParser().parseFromString(xml,'application/xml');return [...d.getElementsByTagName(p)].map(x=>[...x.getElementsByTagName(t)].map(y=>y.textContent).join('')).filter(Boolean).join('\n')};
  if(n.endsWith('.docx')){const doc=zip.file('word/document.xml');if(!doc)throw new Error('bad docx');return paras(await doc.async('string'),'w:p','w:t')}
  const slides=Object.keys(zip.files).filter(k=>/^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a,b)=>parseInt(a.match(/\d+/))-parseInt(b.match(/\d+/)));
  let out='';for(const [i,k] of slides.entries())out+=`\n[slide ${i+1}]\n`+paras(await zip.file(k).async('string'),'a:p','a:t');
  return out;
}
async function readFile(f){
  const n=f.name.toLowerCase();
  if(n.endsWith('.pdf'))return await readPdf(f);
  if(n.endsWith('.docx')||n.endsWith('.pptx'))return await readOffice(f);
  const t=await f.text();
  if(n.endsWith('.html')||n.endsWith('.htm')){const d=new DOMParser().parseFromString(t,'text/html');d.querySelectorAll('script,style,noscript').forEach(x=>x.remove());return (d.body?d.body.textContent:'').replace(/[ \t]+/g,' ').replace(/\n\s*\n+/g,'\n\n')}
  if(n.endsWith('.ipynb')){try{const j=JSON.parse(t);return (j.cells||[]).map(c=>[].concat(c.source||[]).join('')+'\n'+(c.outputs||[]).map(o=>[].concat(o.text||(o.data&&o.data['text/plain'])||[]).join('')).join('\n')).join('\n\n')}catch(e){return t}}
  return t;
}
function saveProjs(){try{localStorage.setItem(PKEY,JSON.stringify(PROJS));return true}catch(e){return false}}
/* send project changes to the account BEFORE reloading: otherwise the reload cancels the delayed sync and the old cloud copy comes back */
/* msg is shown again after the reload, so the student sees that it worked */
const RELOAD_MSG='lil-after-reload';
async function reloadAfterSync(ms,msg){
  let saved=true;
  if(SY.user||CDB.on){SY.queue.add(PKEY);clearTimeout(SY.timer);try{await syncPush()}catch(e){saved=false}}
  if(msg)try{sessionStorage.setItem(RELOAD_MSG,msg+(saved?'':'\nCould not reach your account just now. It will try again when you are online.'))}catch(e){}
  setTimeout(()=>location.reload(),ms);
}
window.addEventListener('load',()=>setTimeout(()=>{let m=null;try{m=sessionStorage.getItem(RELOAD_MSG);sessionStorage.removeItem(RELOAD_MSG)}catch(e){}if(m)fileResult('Project import',m)},800));
const projectMethod=()=>!SAMPLE||NP_METHOD==='manual'?'manual':'built-in';
const projectMethodNote=()=>projectMethod()==='manual'?(NPSEL.length?'No AI is set up here yet. Next, you can copy ready-made text into free ChatGPT, Gemini or Claude and paste the answer back, or connect an AI in Settings.':'No AI needed to start: type a name and press Create project. If you add notes, you can paste a ready-made prompt into free ChatGPT, Gemini or Claude, or connect an AI in Settings.'):`${AINAME} reads your files and writes the quiz questions for you.`;
/* "Ask your AI for a whole project file": for AIs that can read many files at once (Claude Code, ChatGPT/Claude with uploads) */
const PF_PROMPT=[
'Make a LockInLah quiz project file from my course materials (attached, or in the folder I point you to).',
'Read ALL of them first: lecture notes, slides, practical/lab guides, lab code, tutorial questions and answers.',
'',
'Output ONE JSON file named <Course>-<Test>.json, e.g. MLO-Test1-Lab1-8.json, in exactly this format:',
'{"format":"revision-quiz-project","version":1,"name":"MLO Test 1 (Lab 1-8)",',
' "labs":[["L1","Lab 1 · Topic name"],["L2","Lab 2 · Topic name"]],',
' "qs":[ ...questions... ],',
' "files":{"L1":"short revision notes for this topic (max 30000 characters)"}}',
'',
'Naming: one topic per lab/week. Code = L1, L2... (max 12 characters). Label = "Lab N · Topic" (max 80 characters).',
'Keep the SAME codes and labels every time you make a file for this course, so a new file merges into my existing project instead of making duplicate topics.',
'',
'Question formats:',
'- Single-answer MCQ: {"l":"L1","t":"m","q":"question","o":["A","B","C","D"],"a":2,"e":"why the answer is right and the others are wrong"}',
'- Multi-select MCQ: same, but "a" is an array of 2 or 3 indexes, e.g. "a":[0,3], and say "(choose 2)" in the question',
'- Code question: add "c":"the code block" (plain text, keep line breaks) and ask what it does / outputs / which option is the best code / what the bug is',
'- Every [Read code] question MUST have "c". Never put the code only in "q".',
'- Every MCQ MUST also have "ex" (a tiny real example in simple words) and "w" (4 strings, one per option: why that option is wrong; use "" for the correct one). The app shows these after answering, so no AI is needed.',
'- Short answer: {"l":"L1","t":"s","q":"question","a":"model answer","k":["key point 1","key point 2"],"e":"what the marker looks for"} (k has at most 8 points)',
'',
'Rules:',
'- Every question\'s "l" must be one of the codes in "labs". "o" has exactly 4 non-empty options. "a" indexes start at 0.',
'- Write questions like the real test: concepts, why each step exists, reading and choosing code, spotting mistakes. Use the tutorial and practice questions as style examples and include them with model answers.',
'- '+FAIR_OPTIONS,
'- Base everything on my materials. Do not invent facts. Use simple English.',
'- About 15-30 questions per topic, mostly MCQs plus a few short answers.',
'- Before giving me the file, check that it is valid JSON and every rule above holds. Then give me the file to download (or the full JSON in one code block).'
].join('\n');
function pfGuide(tgt){
  const tip=tgt?`Here, press <b>＋ Add files</b> and pick the .json. Its questions merge into <b>${esc(tgt.name)}</b> (same topic names join up, questions already here are skipped).`:'Press <b>＋ Add files</b> below, pick the .json and press the button. It becomes a project straight away (no AI needed here).';
  return `<details class="np-guide"><summary>Have many files? Make one project file with free ChatGPT, Claude or Gemini</summary>
  <p class="mut" style="margin:8px 0 4px">Optional. Useful if you have many lecture slides or lab files and want all topics and questions in one file.</p>
  <ol>
    <li>Press <b>Copy prompt</b>.<div class="row" style="margin-top:6px"><button class="chip" data-a="pfcopy">Copy prompt</button><span class="mut" id="pfcopied"></span></div></li>
    <li>Open your AI, paste the prompt and attach your notes, slides, lab guides and tutorial answers.<span class="np-ex">e.g. Lecture 1.pdf, Lab 3 practical.docx, Lab 3 answers.docx</span></li>
    <li>Save its reply as a <b>.json</b> file.<span class="np-ex">e.g. MLO-Test1-Lab1-8.json</span></li>
    <li>${tip}</li>
    <li>Later, ask the same AI for more questions or new labs with the <b>same topic codes and names</b>, and add that file the same way.</li>
  </ol>
  <details style="margin-top:6px"><summary class="mut" style="cursor:pointer">See the prompt</summary><textarea id="pfprompt" readonly style="min-height:160px;margin-top:8px">${esc(PF_PROMPT)}</textarea></details></details>`;
}
const projectSubmitLabel=tgt=>!tgt&&!NPSEL.length?'Create project':projectMethod()==='manual'?'Next: make the prompt':tgt?'Add and make questions':'Create project';
async function createProj(){
  if(NPBUSY||projectImportNotice)return;
  const files=npPicked();
  if(!files.length)return createProjFromFiles(files);
  const notice=projectImportNotice=fileNotice(studyTarget(NPT)?.quizId?'Quiz import':'Project import');
  notice.update('Preparing your files…');
  try{
    await createProjFromFiles(files);
    notice.finish(NPMSG?.split('\n')[0]||(MAN?'Files ready. Review your AI prompt.':IMPMSG||'Check the project form for details.'));
  }catch(error){
    notice.finish('Could not finish the import.');
    throw error;
  }finally{projectImportNotice=null}
}
async function createProjFromFiles(files){
  const tgt=studyTarget(NPT);
  if(NPT&&!tgt){setMsg('This quiz or project is no longer available.');return}
  const name=tgt?tgt.name:((document.getElementById('npname')||{}).value||'').trim();
  const model=projectMethod()==='built-in'?SAMPLE:null,focus=((document.getElementById('npfocus')||{}).value||'').trim().slice(0,400);
  if(!name){setMsg('Give the project a name first.');return}
  if(!files.length){
    if(tgt){setMsg('Add at least one file first.');return}
    const proj={id:'p'+Date.now().toString(36),name:name.slice(0,60),labs:[],qs:[],files:{}};PROJS.push(proj);
    if(!saveProjs()){PROJS.pop();setMsg('Browser storage is full. Delete an old project and try again.');return}
    npMakeTracker(proj.id,proj.name);try{localStorage.setItem(AKEY,JSON.stringify(proj.id))}catch(e){}
    setMsg('Project made'+(trackerUser()?' with its tracker':'')+'. Opening it…');reloadAfterSync(600,'Project "'+proj.name+'" made ✓');return}
  if(!tgt){const got=[];
    for(const f of files.filter(f=>/\.json$/i.test(f.name))){let o=null;try{o=JSON.parse(await f.text())}catch(e){}const pp=cleanProj(o);if(pp)got.push([f,pp])}
    if(got.length){
      if(got.length===1&&name)got[0][1].name=name;
      const rest=files.length-got.length;
      got.forEach(([f,pp])=>{PROJS.push(pp)});
      NPFORM=false;NPMSG='';
      if(!saveProjs()){got.forEach(()=>PROJS.pop());IMPMSG='Browser storage is full. Delete an old project and try again.';return projects()}
      IMPMSG=(got.length===1?'That was a saved project file, so it was imported as "'+got[0][1].name+'" ('+got[0][1].qs.length+' questions) instead of writing new questions.':'Imported '+got.length+' saved project files.')+' Press Open to use it.'+(rest?' Your other files were not used: add them with Edit → + Add files.':'');
      return projects();
    }
  }
  /* adding to an existing project: a saved project file is merged in (its topics and questions), not sent to the AI */
  if(tgt){const got=[];
    for(const f of files.filter(f=>/\.json$/i.test(f.name))){let o=null;try{o=JSON.parse(await f.text())}catch(e){}const pp=cleanProj(o);if(pp)got.push([f,pp])}
    if(got.length){
      const before=JSON.stringify({labs:tgt.labs,qs:tgt.qs,files:tgt.files||{}});
      tgt.files=tgt.files||{};
      const stamp=Date.now().toString(36);let added=0,skipped=0,topics=0,updated=0;
      got.forEach(([f,pp],fi)=>{
        const map={};
        pp.labs.forEach(([code,label])=>{
          const same=tgt.labs.find(l=>l[1]===label);
          if(same){map[code]=same[0];return}
          let c=code,n=2;const used=new Set(tgt.labs.map(l=>l[0]));
          while(used.has(c))c=(code.slice(0,9)+'-'+n++).slice(0,12);
          tgt.labs.push([c,label]);map[code]=c;topics++;
          if(pp.files[code]&&!tgt.files[c])tgt.files[c]=pp.files[code];
        });
        const seen=new Map(tgt.qs.map(q=>[q.l+'\u0000'+q.q,q]));
        pp.qs.forEach((q,i)=>{
          const l=map[q.l],key=l+'\u0000'+q.q;
          /* same question already there: fill in what the old copy is missing (code, example, why-wrong notes, explanation) */
          if(seen.has(key)){const old=seen.get(key);let up=false;for(const f of ['c','ex','w','e'])if(q[f]&&(!old[f]||f!=='e'&&JSON.stringify(old[f])!==JSON.stringify(q[f]))){old[f]=q[f];up=true}up?updated++:skipped++;return}
          seen.set(key,q);tgt.qs.push(Object.assign(q,{l,id:l+'-'+stamp+fi+'-'+i}));added++;
        });
      });
      if(!saveStudyTarget(tgt)){const b=JSON.parse(before);tgt.labs=b.labs;tgt.qs=b.qs;tgt.files=b.files;setMsg(tgt.saveError||'Browser storage is full. Delete an old project and try again.');return}
      quizFolderRemember(tgt,got.map(([file])=>file));
      const msg=(tgt.quizId?'Added '+added+' questions':'Saved project file merged: '+added+' questions added')+(topics?' in '+topics+' new topic'+(topics>1?'s':''):'')+(updated?', '+updated+' existing questions updated with code or notes':'')+(skipped?', '+skipped+' already here were skipped':'')+'.';
      files=files.filter(f=>!got.some(([g])=>g===f));
      if(!files.length){
        NPRETRY=false;NPSEL=[];
        if(quizFolderFromQuiz(tgt)){finishQuizUpload(tgt,msg);return}
        try{localStorage.setItem(AKEY,JSON.stringify(tgt.id))}catch(e){}
        setMsg(msg+'\nSaving to your account…');await reloadAfterSync(900,msg.replace('Saved project file merged:','Done ✓')+' Total now: '+tgt.qs.length+' questions.');return;
      }
      NPSEL=files;setMsg(msg+'\nNow writing questions for your other files…');
    }
  }
  const mix=selectedMix('notes');
  if(!mix){setMsg('Choose a total of 1–30 questions per source.');return}
  const total=mixTotal(mix);
  NPBUSY=true;const btn=document.querySelector('[data-a=npgo]');if(btn){btn.disabled=true;btn.textContent='Working…'}
  const warn=[],srcs=[];
  NPNAME=tgt?'':name;NPFOCUS=focus;
  /* Gemini can read a whole PDF or photo (diagrams, tables, scanned pages), so send the file itself when it is small enough */
  const gem=!!(model&&model.gemini);
  const pdfOk=f=>gem&&/\.pdf$/i.test(f.name)&&f.size<=PDF_MAX;
  let photos=null;
  for(const f of files){
    const nm=f.name.replace(/\.[^.]+$/,'');
    if(IMGEXT.test(f.name)){
      if(!gem){warn.push(f.name+': photos need Built-in AI with Gemini (Settings → AI). Skipped.');continue}
      const sz=Math.ceil(f.size*4/3);
      if(f.size>PDF_MAX){warn.push(f.name+': photo is over 14 MB. Skipped.');continue}
      /* photos taken together are one topic, e.g. several pages of the same chapter */
      if(!photos||photos.bytes+sz>MEDIA_MAX){photos={name:nm,text:'',lazy:[],files:[],bytes:0};srcs.push(photos)}
      photos.lazy.push(f);photos.files.push(f);photos.bytes+=sz;continue;
    }
    setMsg('Reading '+f.name+'…');
    let t='';
    try{t=(await readFile(f)).trim()}catch(e){if(!pdfOk(f)){warn.push(f.name+': could not read it'+(f.name.toLowerCase().endsWith('.pdf')?' (PDF reader failed to load). Try saving it as text and uploading that.':'.'));continue}}
    if(pdfOk(f)){srcs.push({name:nm,text:t,lazy:[f],files:[f]});continue}
    let media=[];
    if(gem&&/\.(pptx|docx)$/i.test(f.name)){setMsg('Reading pictures in '+f.name+'…');try{media=await officeMedia(f)}catch(e){}}
    if(t.length<200&&!media.length)warn.push(f.name+': almost no text found (scanned slides?). Skipped.'+(/\.pdf$/i.test(f.name)&&!gem?' Gemini can read scanned PDFs: pick it in Settings → AI.':''));else srcs.push({name:nm,text:t,media,files:[f]});
  }
  srcs.forEach(s=>{if(s.lazy&&s.lazy.length>1&&IMGEXT.test(s.lazy[0].name))s.name='Photos: '+s.name+' + '+(s.lazy.length-1)+' more'});
  if(!model){
    NPBUSY=false;
    if(!srcs.length){setMsg('No text could be read.'+(warn.length?'\n'+warn.join('\n'):''));const b3=document.querySelector('[data-a=npgo]');if(b3){b3.disabled=false;b3.textContent='Next: make the prompt'}return}
    /* one short prompt per part, so it fits in free Claude / ChatGPT / Gemini chats; long files become several parts */
    const parts=[];
    srcs.forEach(s=>{const {parts:ps,cut}=splitText(s.text,MAN_PART_CHARS,6);if(cut)warn.push(s.name+': very long, so only the first '+ps.length+' parts were used.');const group={files:s.files,left:ps.length,skipped:cut};ps.forEach((p,k)=>parts.push({name:ps.length>1?s.name+' (part '+(k+1)+' of '+ps.length+')':s.name,text:p,group}))});
    srcs.splice(0,srcs.length,...parts);
    MAN={name,tgt:tgt?tgt.id:null,srcs,warn,mix,focus,part:0,added:0,skipped:[]};MAN.prompt=manPartPrompt();NPMSG='';projects();window.scrollTo(0,document.body.scrollHeight);return;
  }
  const proj=tgt||{id:'p'+Date.now().toString(36),name,labs:[],qs:[],files:{}};
  let added=0,limitHit=false;const failed=[];
  for(let i=0;i<srcs.length;i++){
    const s=srcs[i],code=nextTopicCode(proj.labs);
    setMsg('Writing questions for "'+s.name+'" ('+(i+1)+' of '+srcs.length+')…');
    const rules=' Use only facts from the source for "'+proj.name+'". Spread the questions across the whole source, from start to end. '+STYLE+CTXRULE+(focus?'\nThe student wants the questions to focus mostly on: '+focus+' (still only use facts from the source).':'');
    const avoid=avoidQuestions(proj.qs);
    const {parts,cut}=splitText(s.text,gem?GEM_TEXT:TEXT_PART,gem?1:TEXT_PARTS);
    let qs=[];const wt=waitStart('genq',estGet('genq',2.5)*total+5,180,curModel);const slot=document.getElementById('npwait');if(slot)slot.innerHTML=waitHTML();drawWait();
    try{
      let raw=null;
      if(s.lazy||s.media&&s.media.length){
        try{
          const media=s.lazy?await Promise.all(s.lazy.map(async f=>({mime:/\.pdf$/i.test(f.name)?'application/pdf':imgMime(f.name),data:await fileB64(f)}))):s.media;
          const what=s.lazy&&/\.pdf$/i.test(s.lazy[0].name)?'the attached PDF. Read every page, including diagrams, tables, charts, code and images, not just the text.'
            :s.lazy?'the attached photo'+(s.lazy.length>1?'s':'')+' of notes. Read all the writing, diagrams and tables in them. If something is too blurry to read, leave it out.'
            :'the text below and the attached pictures from the same file (diagrams, charts, screenshots).\n'+parts[0];
          raw=parseQs(await askJson(questionMixPrompt(mix)+rules+'\n\nSOURCE '+s.name+': '+what+avoid,model,{media,best:1}));
        }catch(e){if(e&&(e.code==='rate_limited'||e.code==='bad_key')||s.text.length<200)throw e} /* other errors: fall back to the text */
      }
      if(!raw){
        if(s.text.length<200)throw Object.assign(new Error('no text'),{code:'notext'});
        if(cut)warn.push(s.name+': very long, so only the first '+(gem?'part':parts.length+' parts')+' was read.');
        /* long notes: one call per part, questions shared across the parts */
        const pm=splitMix(mix,parts.length);raw=[];
        for(let p=0;p<parts.length;p++){
          if(!mixTotal(pm[p]))continue;
          if(parts.length>1)setMsg('Writing questions for "'+s.name+'" ('+(i+1)+' of '+srcs.length+', part '+(p+1)+' of '+parts.length+')…');
          raw.push(...parseQs(await askJson(questionMixPrompt(pm[p])+rules+'\n\nSOURCE '+s.name+(parts.length>1?' (part '+(p+1)+' of '+parts.length+')':'')+':\n'+parts[p]+avoid,model)));
        }
      }
      qs=mixQuestions(raw,mix,proj.quizId?proj.qs:[...B,...proj.qs]);waitEnd(wt,'genq',total)
    }catch(e){waitEnd(wt);
      if(e&&e.code==='notext'){warn.push(s.name+': almost no text found (scanned slides?). Skipped.');continue}
      if(e&&e.code==='rate_limited')limitHit=true;
      warn.push(s.name+': '+errMsg(e));failed.push(...s.files);if(e&&e.code==='not_granted')break;continue}
    if(!qs.length){warn.push(s.name+': no usable questions came back.');failed.push(...s.files);continue}
    proj.labs.push([code,s.name.slice(0,60)]);proj.files[code]=s.text.slice(0,30000);
    const stamp=Date.now().toString(36);
    qs.forEach((q,j)=>{delete q.l;proj.qs.push(Object.assign(q,{id:code+'-'+stamp+j,l:code,generated:true}))});
    const newProject=!tgt&&!PROJS.includes(proj);
    if(newProject)PROJS.push(proj);
    if(!saveStudyTarget(proj)){
      proj.labs.pop();proj.qs.splice(-qs.length);delete proj.files[code];
      if(newProject)PROJS.pop();
      warn.push(proj.saveError||'Browser storage is full. Delete an old project and try again.');break;
    }
    if(newProject)npMakeTracker(proj.id,proj.name);
    quizFolderRemember(proj,s.files);
    added+=qs.length;
  }
  NPBUSY=false;
  if(failed.length&&!proj.saveError&&!warn.some(w=>/storage is full/.test(w))){
    /* keep what worked, and let the student retry just the files that failed */
    if(added&&!proj.quizId)try{localStorage.setItem(AKEY,JSON.stringify(proj.id))}catch(e){}
    NPSEL=[...new Set(failed)];NPRETRY=true;NPFORM=true;if(PROJS.includes(proj))NPT=proj.id;
    NPMSG=(added?'Added '+added+' questions. ':'')+NPSEL.length+' file'+(NPSEL.length>1?'s':'')+' did not work yet:\n'+warn.join('\n')+'\nPress "Retry failed files" '+(limitHit?'later (the free limit resets daily) or pick another model in Settings → AI.':'to try them again.');
    projects();return;
  }
  NPRETRY=false;
  if(added){
    if(quizFolderFromQuiz(proj)){finishQuizUpload(proj,'Added '+added+' questions.'+(warn.length?' '+warn.join(' '):''));return}
    try{localStorage.setItem(AKEY,JSON.stringify(proj.id))}catch(e){}
    setMsg('Added '+added+' questions.'+(warn.length?'\n'+warn.join('\n'):'')+'\nOpening the project…');
    reloadAfterSync(warn.length?2500:600,'Done ✓ Added '+added+' questions.'+(warn.length?'\n'+warn.join('\n'):''));
  }else{setMsg('No questions were made.'+(warn.length?'\n'+warn.join('\n'):''));const b2=document.querySelector('[data-a=npgo]');if(b2){b2.disabled=false;b2.textContent=tgt?'Add and make questions':'Create project'}}
}
const MAN_PART_CHARS=24000;
function manPartPrompt(){
  const s=MAN.srcs[MAN.part];if(!s)return '';
  return questionMixPrompt(MAN.mix)+' Use only facts from the source and mark every item with "l" set to "S1". '+STYLE+CTXRULE+(MAN.focus?'\nThe student wants the questions to focus mostly on: '+MAN.focus+' (still only use facts from the source).':'')+'\n\n[S1] '+s.name+'\n'+s.text+avoidQuestions(studyTarget(MAN.tgt)?.qs||[])+'\n\nReply with the JSON array only, inside one ```json code block. No other text.';
}
function manNext(msg){
  MAN.part++;
  if(MAN.part>=MAN.srcs.length){
    if(!MAN.added){MAN.part=MAN.srcs.length-1;setMsg('No questions were added yet. Paste a reply, or go Back.');return}
    const id=MAN.tgt,target=studyTarget(id);MAN=null;
    if(quizFolderFromQuiz(target)){finishQuizUpload(target,msg||'Questions added.');return}
    try{localStorage.setItem(AKEY,JSON.stringify(id))}catch(e){}
    app.innerHTML=`<section class="zone" style="text-align:center"><h3>All parts done</h3><p class="mut" role="status">${esc((msg?msg+' ':'')+'Opening the project…')}</p></section>`;reloadAfterSync(900,'Done ✓ '+(msg||'All parts added.'));return;
  }
  MAN.prompt=manPartPrompt();NPMSG=msg||'';projects();
  document.querySelector('#app .zone')?.scrollIntoView({block:'start'});
}
function manAdd(){
  if(!MAN)return;
  let raw=((document.getElementById('manreply')||{}).value||'').trim();
  if(!raw){setMsg('Paste the reply first.');return}
  let read;
  try{read=window.STUDY?STUDY.readReply(raw):{items:JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1))}}catch(e){read={}}
  if(!read.items){setMsg('No questions found in that text. Press the copy button on the AI\'s code block and paste it again. If it still fails, ask the AI: "Send it again as one JSON code block."');return}
  const qs=parseQs(read.items);
  if(!qs.length){setMsg('No usable questions found in that reply.');return}
  const isNew=!MAN.tgt,proj=isNew?{id:'p'+Date.now().toString(36),name:MAN.name,labs:[],qs:[],files:{}}:studyTarget(MAN.tgt);
  if(!proj){setMsg('That project no longer exists.');return}
  const s=MAN.srcs[MAN.part],stamp=Date.now().toString(36);
  const mine=mixQuestions(qs,MAN.mix,proj.quizId?proj.qs:[...B,...proj.qs]);
  if(!mine.length){setMsg('No usable questions found in that reply.');return}
  const code=nextTopicCode(proj.labs);
  proj.labs.push([code,s.name.slice(0,60)]);proj.files[code]=s.text.slice(0,30000);
  mine.forEach((q,j)=>{delete q.l;proj.qs.push(Object.assign(q,{id:code+'-'+stamp+j,l:code,generated:true}))});
  if(isNew)PROJS.push(proj);
  if(!saveStudyTarget(proj)){
    proj.labs.pop();proj.qs.splice(-mine.length);delete proj.files[code];
    if(isNew)PROJS.pop();
    setMsg(proj.saveError||'Browser storage is full. Delete an old project and try again.');return;
  }
  if(isNew)npMakeTracker(proj.id,proj.name);
  if(s.group&&--s.group.left===0&&!s.group.skipped)quizFolderRemember(proj,s.group.files);
  MAN.tgt=proj.id;MAN.added+=mine.length;
  manNext('Added '+mine.length+' questions from "'+s.name+'".');
}
async function gtest(pv=SAMPLE?.prov){
  if(!pv)return;
  try{const r=await (PROVS[pv]?.local?SAMPLE:makeProv(pv))('Reply with just the word OK.');GMSG='Working ('+(MNAME[GTRY]||GTRY||AINAME)+' replied "'+String(r.text).trim().slice(0,20)+'").'}
  catch(e){GMSG=errMsg(e)}
  if(VIEW==='settings')settings();
}
