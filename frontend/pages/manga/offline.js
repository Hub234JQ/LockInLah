/* ---------- Offline Manga Downloads (IndexedDB) ---------- */
const MG_DL_IDX_KEY='mg-dl-idx';
const MG_DL_BUSY={};
const MG_DL_JOBS=new Map();
const mgDlKey=(mid,cid)=>mid.startsWith('other:')?`private:${encodeURIComponent(mgOtherOwner())}:${mid}::${cid}`:`${mid}::${cid}`;
const mgDlVisible=key=>!key.startsWith('private:')||!!mgOtherOwner()&&key.startsWith('private:'+encodeURIComponent(mgOtherOwner())+':');
function mgDlIdx(){try{return JSON.parse(localStorage.getItem(MG_DL_IDX_KEY)||'{}')||{}}catch{return{}}}
function mgSaveDlIdx(x){try{localStorage.setItem(MG_DL_IDX_KEY,JSON.stringify(x))}catch{}}
function mgDlDb(){
  return new Promise((res,rej)=>{
    const req=indexedDB.open('lockinlah-manga-dl',1);
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('chapters'))req.result.createObjectStore('chapters',{keyPath:'key'})};
    req.onsuccess=()=>res(req.result);
    req.onerror=()=>rej(req.error);
  });
}
async function mgDlPut(rec){
  const db=await mgDlDb();
  return new Promise((res,rej)=>{const tx=db.transaction('chapters','readwrite');tx.objectStore('chapters').put(rec);tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});
}
async function mgDlGet(key){
  if(!mgDlVisible(key))return null;
  try{
    const db=await mgDlDb();
    return await new Promise((res,rej)=>{const tx=db.transaction('chapters','readonly');const r=tx.objectStore('chapters').get(key);r.onsuccess=()=>res(r.result||null);r.onerror=()=>rej(r.error)});
  }catch{return null}
}
async function mgDlDel(key){
  if(!mgDlVisible(key))return;
  try{
    const db=await mgDlDb();
    await new Promise((res,rej)=>{const tx=db.transaction('chapters','readwrite');tx.objectStore('chapters').delete(key);tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});
  }catch{}
  const idx=mgDlIdx();delete idx[key];mgSaveDlIdx(idx);
}
function mgDlClearAll(){
  showModal('Delete every saved chapter?','All manga chapters saved on this device for offline reading are deleted.','Delete all',async()=>{
    await Promise.all(Object.keys(mgDlIdx()).filter(mgDlVisible).map(mgDlDel));
    if(VIEW==='manga')mangaPage();
  },true);
}
async function mgDownloadChapter(chIdx){
  const m=MG.cur,ch=MG.chapters[chIdx];if(!m||!ch||!mgOtherItemAllowed(m))return;
  const k=mgDlKey(m.id,ch.id);
  if(MG_DL_BUSY[k]||MG_DL_JOBS.get(mgDlKey(m.id,''))?.running)return;
  if(mgDlIdx()[k]){
    showModal('Remove the saved copy?','You can still read this chapter online.','Remove',async()=>{await mgDlDel(k);if(VIEW==='manga')mangaPage()},true);
    return;
  }
  try{await mgStoreChapter(m,ch)}
  catch(e){tellUser('Not saved','The chapter could not be saved: '+(e.message||e))}
}
async function mgDownloadManga(){
  const m=MG.cur;
  if(!m||!mgOtherItemAllowed(m)||!MG.chapters.length)return;
  const previous=MG_DL_JOBS.get(mgDlKey(m.id,''));
  if(previous?.running){previous.cancelled=true;mangaPage();return}
  const index=mgDlIdx();
  const chapters=MG.chapters.filter(ch=>!index[mgDlKey(m.id,ch.id)]);
  if(!chapters.length)return;
  const job={running:true,total:chapters.length,saved:0,failed:0,cancelled:false};
  MG_DL_JOBS.set(mgDlKey(m.id,''),job);
  if(VIEW==='manga')mangaPage();
  for(const ch of chapters){
    if(job.cancelled||!mgOtherItemAllowed(m))break;
    try{await mgStoreChapter(m,ch,true);job.saved++}catch{job.failed++}
    if(VIEW==='manga'&&MG.cur?.id===m.id&&!MG.reader)mangaPage();
  }
  job.running=false;
  if(VIEW==='manga'&&MG.cur?.id===m.id&&!MG.reader)mangaPage();
}
async function mgStoreChapter(m,ch,batch=false){
  const k=mgDlKey(m.id,ch.id);
  if(mgDlIdx()[k])return;
  if(MG_DL_BUSY[k])throw new Error('This chapter is already downloading.');
  const redraw=()=>{if(VIEW==='manga'&&MG.cur?.id===m.id&&!MG.reader&&!batch)mangaPage()};
  MG_DL_BUSY[k]='…';redraw();
  try{
    const {pages,altPages}=await mgFetchChPages(ch);
    if(!pages.length)throw new Error('No pages found.');
    /* 4 pages at a time, each with 15 seconds to arrive, so a stuck page cannot hang the whole chapter */
    const blobs=new Array(pages.length);let size=0,done=0,next=0,failed=false;
    const privateTitle=ch.src==='other';
    const fetchPage=url=>fetch(url,{...(privateTitle?{credentials:'omit',referrerPolicy:'no-referrer'}:{}),signal:AbortSignal.timeout?.(15000)}).catch(()=>null);
    const one=async i=>{
        if(!mgOtherItemAllowed(m))throw new Error('Sign in as the owner to download this chapter.');
        let r=await fetchPage(pages[i]);
        if(!privateTitle&&(!r||!r.ok)&&mgProxy()&&/^https?:\/\//i.test(pages[i])&&!pages[i].startsWith(mgProxy()))r=await fetchPage(mgImgProxy(pages[i]));
        if((!r||!r.ok)&&altPages?.[i])r=await fetchPage(altPages[i]);
        if(!privateTitle&&(!r||!r.ok)&&altPages?.[i]&&mgProxy()&&/^https?:\/\//i.test(altPages[i])&&!altPages[i].startsWith(mgProxy()))r=await fetchPage(mgImgProxy(altPages[i]));
        const b=r?.ok?await r.blob().catch(()=>null):privateTitle&&['primary','serial'].includes(ch.format)?
          await mgOtherFetch(mgOtherConfig(ch.owner),{op:'image',format:ch.format,title:ch.titleSlug,chapter:ch.slug,image:pages[i]}):null;
        if(!b?.size||privateTitle&&!b.type.startsWith('image/'))throw new Error(`Page ${i+1} failed to download.`);
        blobs[i]=b;size+=b.size;MG_DL_BUSY[k]=`${++done}/${pages.length}`;redraw();
    };
    const worker=async()=>{while(!failed&&next<pages.length){const i=next++;try{await one(i)}catch(e){failed=true;throw e}}};
    MG_DL_BUSY[k]=`0/${pages.length}`;redraw();
    await Promise.all(Array.from({length:Math.min(4,pages.length)},worker));
    const chLabel=ch.ch?`Ch. ${ch.ch}${ch.title?' · '+ch.title:''}`:(ch.title||'Chapter');
    if(!mgOtherItemAllowed(m))throw new Error('Sign in as the owner to download this chapter.');
    await mgDlPut({key:k,mangaId:m.id,chId:ch.id,manga:m.src==='other'?{...m}: {id:m.id,title:m.title,cover:m.cover||'',src:m.src||'',wcId:m.wcId||null,mdId:m.mdId||null,mpPath:m.mpPath||null},ch,blobs,pages:blobs.length,size,at:Date.now()});
    const nextIdx=mgDlIdx();
    nextIdx[k]={mangaId:m.id,chId:ch.id,mangaTitle:m.title,chTitle:chLabel,pages:blobs.length,size,at:Date.now()};
    mgSaveDlIdx(nextIdx);
  }finally{
    delete MG_DL_BUSY[k];redraw();
  }
}
async function mgOpenOfflineRec(key){
  const rec=await mgDlGet(key);if(!rec||!rec.blobs?.length||!mgOtherItemAllowed(rec.manga))return;
  MG.cur=rec.manga;MG.chapters=[rec.ch];
  mgPush('reader');
  mgClearBlobs();
  const urls=rec.blobs.map(b=>{const u=URL.createObjectURL(b);MG.blobs.push(u);return u});
  MG.reader={manga:rec.manga,chIdx:0,ch:rec.ch,pages:urls,altPages:[],page:0,restorePage:0,restoreFrac:0,restored:false,loading:false,err:'',offline:true};
  MG.uiHide=false;MG.setOpen=false;MG.chOpen=false;
  const saved=(rec.manga.src==='other'?mgOtherProgress(rec.manga.owner):mgProg())[rec.manga.id]?.last;
  if(saved&&saved.chId===rec.ch.id&&saved.page>0&&saved.page<urls.length){MG.reader.page=saved.page;MG.reader.restorePage=saved.page;MG.reader.restoreFrac=saved.frac||0}
  mgMarkRead(rec.manga.id,rec.ch.id,MG.reader.page,urls.length,rec.manga,rec.ch.title||'Chapter',MG.reader.restoreFrac);
  mgRenderReader();
}
async function mgOpenChapter(idx,resume=true){
  const ch=MG.chapters[idx],manga=MG.cur;if(!ch||!mgOtherItemAllowed(manga))return;
  if(ch.ext&&!ch.pages){window.open(ch.ext,'_blank','noopener,noreferrer');return}
  mgClearOtherReaderImages();
  if(MG.reader?.offline||MG.reader?.continuous)mgClearBlobs();
  mgPush('reader');
  const reader=MG.reader={manga,chIdx:idx,ch,pages:[],altPages:[],page:0,restorePage:0,restoreFrac:0,restored:false,loading:true,err:''};
  MG.uiHide=false;MG.setOpen=false;MG.chOpen=false;
  mgRenderReader();
  try{
    const off=manga?await mgDlGet(mgDlKey(manga.id,ch.id)):null;
    if(MG.reader!==reader)return;
    let pages,altPages=[];
    if(off&&off.blobs?.length){
      mgClearBlobs();
      pages=off.blobs.map(b=>{const u=URL.createObjectURL(b);MG.blobs.push(u);return u});
      reader.offline=true;
    }else{
      const res=await mgFetchChPages(ch);
      if(MG.reader!==reader)return;
      pages=res.pages;altPages=res.altPages;
    }
    reader.pages=pages;
    reader.altPages=altPages;
    reader.loading=false;
    const saved=(manga?.src==='other'?mgOtherProgress(manga.owner):mgProg())[manga?.id]?.last;
    if(resume&&saved&&saved.chId===ch.id&&saved.page>0&&saved.page<pages.length){
      reader.page=saved.page;
      reader.restorePage=saved.page;
      reader.restoreFrac=saved.frac||0;
    }
    mgMarkRead(manga?.id,ch.id,reader.page,pages.length,manga,mgChLabel(ch),reader.restoreFrac);
  }catch(e){
    const msg=String(e.message||'Failed to load chapter pages.');
    if(MG.reader!==reader)return;
    reader.loading=false;
    reader.err=msg;
  }
  mgRenderReader();
}
let mgLocalRequest=0;
async function mgLocalPdfPages(file,request,savePage){
  if(!PDFJS){
    PDFJS=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs');
    PDFJS.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs';
  }
  const task=PDFJS.getDocument({data:await file.arrayBuffer(),isEvalSupported:false});
  const canvas=document.createElement('canvas');
  try{
    const pdf=await task.promise;
    for(let index=1;index<=pdf.numPages;index++){
      if(request!==mgLocalRequest||VIEW!=='manga')return;
      const status=document.getElementById('mg-local-status');
      if(status)status.textContent=`Opening PDF · page ${index} of ${pdf.numPages}`;
      const page=await pdf.getPage(index);
      const base=page.getViewport({scale:1});
      const viewport=page.getViewport({scale:Math.min(2,1600/Math.max(base.width,base.height))});
      canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
      try{
        await page.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport}).promise;
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.88));
        if(!blob)throw new Error('Could not render a PDF page.');
        savePage(blob);
      }finally{page.cleanup()}
    }
  }finally{canvas.width=canvas.height=0;await task.destroy()}
}
async function mgOpenLocalFiles(fileList){
  const files=[...fileList||[]];if(!files.length)return;
  const request=++mgLocalRequest;
  mgClearBlobs();
  const nat=(a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:'base'});
  const imgs=[],zipFile=files.find(f=>/\.(cbz|zip)$/i.test(f.name)),pdfFile=files.find(f=>/\.pdf$/i.test(f.name));
  const savePage=blob=>imgs.push(URL.createObjectURL(blob));
  let title='Local chapter';
  try{
    if(pdfFile){
      title=pdfFile.name.replace(/\.pdf$/i,'');
      const status=document.getElementById('mg-local-status');
      if(status)status.textContent='Opening PDF…';
      await mgLocalPdfPages(pdfFile,request,savePage);
    }else if(zipFile){
      title=zipFile.name.replace(/\.(cbz|zip)$/i,'');
      if(!JSZIP)JSZIP=(await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm')).default;
      const zip=await JSZIP.loadAsync(await zipFile.arrayBuffer());
      const names=Object.keys(zip.files).filter(k=>!zip.files[k].dir&&/\.(jpe?g|png|webp|gif|avif)$/i.test(k)&&!k.startsWith('__MACOSX')).sort(nat);
      for(const n of names)savePage(await zip.files[n].async('blob'));
    }else{
      const imgFiles=files.filter(f=>/\.(jpe?g|png|webp|gif|avif)$/i.test(f.name)).sort((a,b)=>nat(a.webkitRelativePath||a.name,b.webkitRelativePath||b.name));
      if(imgFiles[0]?.webkitRelativePath)title=imgFiles[0].webkitRelativePath.split('/')[0]||title;
      for(const f of imgFiles)savePage(f);
    }
    if(request!==mgLocalRequest||VIEW!=='manga')return;
    if(!imgs.length)throw new Error('No readable pages were found.');
    MG.blobs=imgs.slice();
    MG.err='';MG.lastLocal=title;
    mgPush('reader');
    MG.reader={manga:{id:'local',title},chIdx:-1,ch:{id:'local',ch:'',title:imgs.length+' pages'},pages:imgs,page:0,loading:false,err:'',local:true};
    MG.uiHide=false;MG.setOpen=false;
    mgRenderReader();
  }catch(e){
    if(request===mgLocalRequest&&VIEW==='manga'){MG.err='Could not open local manga: '+(e.message||e);mangaPage()}
  }finally{if(MG.blobs[0]!==imgs[0])for(const url of imgs)URL.revokeObjectURL(url)}
}
