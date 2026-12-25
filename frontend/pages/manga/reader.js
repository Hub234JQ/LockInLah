function mgClearOtherReaderImages(){
  const reader=MG.reader;
  reader?.privateImageController?.abort();
  for(const url of reader?.privateImageUrls||[])URL.revokeObjectURL(url);
}
function mgOtherReaderImage(reader,index){
  reader.privateImageController??=new AbortController();
  reader.privateImageUrls??=new Set();
  reader.privateImageJobs??=new Map();
  if(reader.privateImageJobs.has(index))return reader.privateImageJobs.get(index);
  const ch=reader.ch;
  const job=mgOtherFetch(mgOtherConfig(ch.owner),{
    op:'image',format:ch.format,title:ch.titleSlug,chapter:ch.slug,image:reader.pages[index]
  },reader.privateImageController.signal).then(blob=>{
    if(MG.reader!==reader||!mgOtherItemAllowed(ch))return '';
    const url=URL.createObjectURL(blob);
    reader.privateImageUrls.add(url);
    reader.pages[index]=url;
    return url;
  }).finally(()=>reader.privateImageJobs.delete(index));
  reader.privateImageJobs.set(index,job);
  return job;
}
function mgCloseReader(fromPop){
  if(!fromPop&&history.state?.mg==='reader'){
    history.back();
    return;
  }
  mgVoiceStop();
  app.inert=false;
  if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
  document.body.classList.remove('mg-lock');
  const el=document.getElementById('mg-reader');if(el)el.remove();
  if(MG.reader?.local||MG.reader?.offline||MG.reader?.continuous)mgClearBlobs();
  mgClearOtherReaderImages();
  MG.reader=null;MG.setOpen=false;MG.chOpen=false;
  if(VIEW==='manga')mangaPage();
}
function mgStepPage(delta){
  const r=MG.reader;if(!r||!r.pages.length)return;
  const next=r.page+delta;
  if(next<0){if(r.chIdx>=0)mgStepChapter(-1);return}
  if(next>=r.pages.length){if(r.chIdx>=0)mgStepChapter(1);return}
  r.page=next;
  mgMarkRead(r.manga?.id,r.ch?.id,r.page,r.pages.length,r.manga);
  mgRenderReader();
}
function mgStepChapter(dir,resume=true){
  /* dir: +1 = next chapter in reading order, -1 = previous */
  const r=MG.reader;if(!r||r.local||r.chIdx<0)return;
  const delta=MG.sort==='desc'?-dir:dir;
  const ni=r.chIdx+delta;
  if(ni>=0&&ni<MG.chapters.length)mgOpenChapter(ni,resume);
}
function mgContinuousPages(chapter){
  return chapter.pages.map((url,i)=>`<img src="${esc(mgSafeUrl(url))}" alt="Page ${i+1}" loading="${i===0?'eager':'lazy'}" decoding="async" referrerpolicy="no-referrer" data-mg-adj-p="${i}" data-mg-alt="${esc(mgSafeUrl(chapter.altPages?.[i]||''))}">`).join('');
}
function mgBindAdjacentImgs(container,reader,chapter){
  if(!container)return;
  container.querySelectorAll('img[data-mg-adj-p]').forEach(im=>{
    im.onerror=async()=>{
      const alt=im.dataset.mgAlt;
      if(alt&&im.dataset.mgTried!=='1'){im.dataset.mgTried='1';im.src=alt;return}
      const page=Number(im.dataset.mgAdjP);
      if(chapter?.src==='other'&&['primary','serial'].includes(chapter.format)&&!im.src.startsWith('blob:')&&im.dataset.mgTried!=='2'){
        im.dataset.mgTried='2';
        try{
          const adjPages=reader.continuous?.get(MG.chapters.indexOf(chapter));
          const url=await mgOtherReaderImage({...reader,ch:chapter,pages:adjPages?.pages||[]},page);
          if(url&&MG.reader===reader&&im.isConnected){im.src=url;return}
        }catch{}
      }
    };
  });
}
async function mgPrepareContinuous(reader,chapter){
  const key=mgDlKey(reader.manga.id,chapter.id);
  const saved=await mgDlGet(key);
  if(MG.reader!==reader||!mgOtherItemAllowed(reader.manga))return null;
  if(saved?.blobs?.length){
    const pages=saved.blobs.map(blob=>{const url=URL.createObjectURL(blob);MG.blobs.push(url);return url});
    return {pages,altPages:[],offline:true};
  }
  return mgFetchChPages(chapter);
}
function mgRenderReader(){
  let el=document.getElementById('mg-reader');
  if(!MG.reader){document.body.classList.remove('mg-lock');app.inert=false;if(el)el.remove();return}
  const opening=!el;
  app.inert=true;
  document.body.classList.add('mg-lock');
  if(!el){el=document.createElement('div');el.id='mg-reader';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Manga reader');document.body.appendChild(el)}
  const r=MG.reader,cfg=mgCfg(),tot=r.pages.length;
  const privateTitle=r.ch?.src==='other';
  if(privateTitle&&!mgOtherItemAllowed(r.ch)){mgCloseReader(true);return}
  const chLabel=mgChLabel(r.ch);
  const prevIdx=r.local?-1:(MG.sort==='desc'?r.chIdx+1:r.chIdx-1);
  const nextIdx=r.local?-1:(MG.sort==='desc'?r.chIdx-1:r.chIdx+1);
  const hasPrev=!r.local&&prevIdx>=0&&prevIdx<MG.chapters.length;
  const hasNext=!r.local&&nextIdx>=0&&nextIdx<MG.chapters.length;
  const nextChapter=hasNext?MG.chapters[nextIdx]:null;
  const scrollNext=nextChapter&&(!nextChapter.ext||nextChapter.pages);
  const previous=r.continuous?.get(prevIdx);
  const following=r.continuous?.get(nextIdx);
  el.className=`mg-reader bg-${cfg.bg}${MG.uiHide?' ui-hide':''}${MG_VO.on?' vo-lock':''}`;
  let body='';
  if(r.loading)body=`<div class="mg-r-paged"><p>Loading chapter pages…</p></div>`;
  else if(r.err)body=`<div class="mg-r-paged"><div style="text-align:center;padding:24px;max-width:420px;display:flex;flex-direction:column;gap:12px;align-items:center"><p style="margin:0;line-height:1.5">${esc(r.err)}</p><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">${hasPrev?`<button class="mg-r-btn" data-mg-r="prev-ch">${ic('chevl')} Prev chapter</button>`:''}${hasNext?`<button class="mg-r-btn" data-mg-r="next-ch">Next chapter ${ic('chevr')}</button>`:''}<button class="mg-r-btn" data-mg-r="close">Back to chapters</button></div></div></div>`;
  else if(cfg.mode==='webtoon'){
    body=`<div class="mg-r-strip fit-${cfg.fit}" data-mg-r="tap-strip">${previous?`<section class="mg-r-adjacent" data-mg-adjacent="previous"><h3>${esc(mgChLabel(MG.chapters[prevIdx]))}</h3>${mgContinuousPages(previous)}</section>`:''}<span data-mg-ch-start></span>${r.pages.map((u,i)=>{
      const eager=i>=Math.max(0,r.page-1)&&i<=r.page+4;
      return `<img src="${esc(mgSafeUrl(u))}" alt="Page ${i+1}" loading="${eager?'eager':'lazy'}"${i===r.page?' fetchpriority="high"':''} decoding="async" referrerpolicy="no-referrer" data-mg-p="${i}" data-mg-alt="${esc(mgSafeUrl(r.altPages?.[i]||''))}">`;
    }).join('')}
      <div class="mg-r-end">${hasPrev?`<button class="mg-r-btn" data-mg-r="prev-ch">${ic('chevl')} Previous chapter</button>`:''}${hasNext?`<button class="mg-r-btn" data-mg-r="next-ch">Next chapter ${ic('chevr')}</button>`:''}<button class="mg-r-btn" data-mg-r="close">Done reading</button>${scrollNext?'<p class="mg-r-continue">Keep scrolling for the next chapter</p>':''}</div><section class="mg-r-adjacent" data-mg-adjacent="next" hidden></section></div>`;
  }else{
    const curUrl=r.pages[r.page]||'';
    body=`<div class="mg-r-paged fit-${cfg.fit}" data-mg-r="tap-paged"><img src="${esc(mgSafeUrl(curUrl))}" alt="Page ${r.page+1} of ${tot}" referrerpolicy="no-referrer" data-mg-p="${r.page}" data-mg-alt="${esc(mgSafeUrl(r.altPages?.[r.page]||''))}"></div>`;
  }
  const opt=(k,vals)=>vals.map(([v,l])=>`<button type="button" class="${cfg[k]===v?'on':''}" data-mg-opt="${k}" data-v="${v}">${l}</button>`).join('');
  el.innerHTML=`
    <div class="mg-r-top">
      <button type="button" class="mg-r-btn" data-mg-r="close" aria-label="Exit reader">${ic('chevl')}</button>
      ${!r.local&&MG.chapters.length?'<button type="button" class="mg-r-btn" data-mg-r="chapters" aria-label="Chapters">☰</button>':''}
      <div class="mg-r-title"><b>${esc(r.manga?.title||'Manga')}</b><small>${esc(chLabel)}</small></div>
      ${privateTitle?'':`<button type="button" class="mg-r-btn${MG_VO.on?' vo-on':''}" data-mg-r="voice" aria-label="Voice-over" title="Expressive Voice-Over">${MG_VO_SVG(MG_VO.on)}</button>`}
      <button type="button" class="mg-r-btn" data-mg-r="settings" aria-label="Reader settings">⚙</button>
      <button type="button" class="mg-r-btn" data-mg-r="fs" aria-label="Fullscreen">⛶</button>
    </div>
    <div class="mg-r-body" id="mg-r-body">${body}</div>
    ${r.loading?mediaLoadingBadge('Loading chapter pages…'):''}
    <span class="mg-r-pill" id="mg-r-pill">${tot?`${r.page+1} / ${tot}`:''}</span>
    <div class="mg-r-bot">
      <button type="button" class="mg-r-btn" data-mg-r="prev-ch" ${hasPrev?'':'disabled'} title="Previous chapter">⏮</button>
      <input type="range" class="mg-r-slider" id="mg-r-slider" min="0" max="${Math.max(0,tot-1)}" value="${r.page}" ${tot>1?'':'disabled'} aria-label="Page">
      <span class="mg-r-pg" id="mg-r-pg">${tot?`${r.page+1} / ${tot}`:'—'}</span>
      <button type="button" class="mg-r-btn" data-mg-r="next-ch" ${hasNext?'':'disabled'} title="Next chapter">⏭</button>
    </div>
    ${MG.chOpen&&!r.local?`<div class="mg-r-drawer" id="mg-r-drawer" role="dialog" aria-label="Chapters">${MG.chapters.map((c,i)=>`<button type="button" class="${i===r.chIdx?'on':''}" data-mg-jump="${i}">${esc(mgChLabel(c))}</button>`).join('')}</div>`:''}
    ${MG.setOpen?`<div class="mg-r-set" role="dialog" aria-label="Reader settings">
      <div><h4>Reading mode</h4><div class="mg-r-opts">${opt('mode',[['webtoon','Vertical scroll'],['rtl','RTL Manga'],['ltr','LTR']])}</div></div>
      <div><h4>Page fit</h4><div class="mg-r-opts">${opt('fit',[['width','Fit width'],['height','Fit height'],['orig','Original']])}</div></div>
      <div><h4>Background</h4><div class="mg-r-opts">${opt('bg',[['black','Black'],['dark','Dark'],['white','White']])}</div></div>
      ${privateTitle?'':`<div><h4>Voice speed</h4><div class="mg-r-opts" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px">${[[0.85,'0.85×'],[1,'1×'],[1.15,'1.15×'],[1.3,'1.3×']].map(([v,l])=>`<button type="button" class="${cfg.rate===v?'on':''}" data-mg-opt="rate" data-v="${v}" style="padding:8px 4px;min-width:0">${l}</button>`).join('')}</div></div>
      ${mgVoiceAI()==='gemini'?`<div><h4>Voice quota</h4><div class="mg-r-opts" style="display:grid;grid-template-columns:repeat(2,1fr)">${opt('voMode',[['hd','Gemini HD'],['lite','Save quota (1 call/pg)']])}</div></div>`:''}
      <div><h4>Anime BGM</h4><div class="mg-r-opts" style="display:grid;grid-template-columns:repeat(3,1fr)">${opt('bgm',[['off','Off'],['chill','Chill'],['dramatic','Dramatic']])}</div></div>`}
      ${r.local||privateTitle||r.ch?.src==='weebcentral'?'':`<div><h4>Image quality</h4><div class="mg-r-opts">${opt('qual',[['saver','Data saver'],['data','Original']])}</div></div>`}
    </div>`:''}`;
  if(opening)el.querySelector('[data-mg-r=close]')?.focus({preventScroll:true});
  const sc=el.querySelector('#mg-r-body'),sl=el.querySelector('#mg-r-slider'),pgLbl=el.querySelector('#mg-r-pg'),pill=el.querySelector('#mg-r-pill');
  const drw=el.querySelector('#mg-r-drawer');
  if(drw){const on=drw.querySelector('button.on');if(on)on.scrollIntoView({block:'center'})}
  el.querySelectorAll('img[data-mg-p]').forEach(im=>{
    im.onerror=async()=>{
      const page=Number(im.dataset.mgP);
      const alt=im.dataset.mgAlt;
      if(alt&&im.dataset.mgTried!=='1'){im.dataset.mgTried='1';im.src=alt;return}
      let message='';
      if(privateTitle&&['primary','serial'].includes(r.ch.format)&&!im.src.startsWith('blob:')&&im.dataset.mgTried!=='1'){
        im.dataset.mgTried='1';
        try{
          const url=await mgOtherReaderImage(r,page);
          if(url&&MG.reader===r&&im.isConnected){im.src=url;return}
        }catch(error){message=error.message}
      }
      if(MG.reader!==r||!im.isConnected)return;
      const box=document.createElement('div');
      box.style.cssText='padding:28px 16px;text-align:center;color:rgba(255,255,255,.7);font-size:13px;border-bottom:1px solid rgba(255,255,255,.08);width:100%';
      box.textContent=`Page ${page+1} could not be loaded.${message?' '+message:''}`;
      if(privateTitle){
        const retry=document.createElement('button');
        retry.type='button';retry.className='mg-r-btn';retry.textContent='Retry page';
        retry.onclick=()=>{
          if(MG.reader!==r||!box.isConnected)return;
          im.dataset.mgTried='';box.replaceWith(im);im.src=r.pages[page];
        };
        box.append(' ',retry);
      }
      im.replaceWith(box);
    };
  });
  if(sl){sl.addEventListener('input',()=>{
    const p=+sl.value;r.page=p;const txt=`${p+1} / ${tot}`;if(pgLbl)pgLbl.textContent=txt;if(pill)pill.textContent=txt;
    if(cfg.mode==='webtoon'){el.querySelector(`[data-mg-p="${p}"]`)?.scrollIntoView({behavior:'smooth',block:'start'})}
    else{mgMarkRead(r.manga?.id,r.ch?.id,p,tot,r.manga,chLabel,0);mgRenderReader()}
  })}
  if(cfg.mode==='webtoon'&&sc&&tot){
    /* Restore exact saved page & scroll offset when opening where you stopped */
    if(!r.restored&&r.restorePage>0){
      const jumpSaved=()=>{
        const target=sc.querySelector(`[data-mg-p="${r.restorePage}"]`);
        if(target){sc.scrollTop=target.offsetTop+(target.offsetHeight*(r.restoreFrac||0))}
      };
      requestAnimationFrame(jumpSaved);
      sc.querySelectorAll('img[data-mg-p]').forEach(im=>{if(+im.dataset.mgP<=r.restorePage)im.addEventListener('load',()=>{if(!r.userScrolled)jumpSaved()},{once:true})});
      r.restored=true;
    }
    /* Smooth desktop wheel inertia (Mihon-like silky scroll, respects reduced motion) */
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      let vy=0,raf=0;
      sc.addEventListener('wheel',e=>{
        if(e.ctrlKey||e.metaKey)return;
        e.preventDefault();r.userScrolled=true;
        vy+=e.deltaY*0.42;
        if(!raf){const step=()=>{sc.scrollTop+=vy;vy*=0.82;if(Math.abs(vy)>0.6)raf=requestAnimationFrame(step);else{vy=0;raf=0}};raf=requestAnimationFrame(step)}
      },{passive:false});
    }
    const start=sc.querySelector('[data-mg-ch-start]'),tail=sc.querySelector('[data-mg-adjacent="next"]');
    const prevSec=sc.querySelector('[data-mg-adjacent="previous"]');
    if(prevSec&&previous)mgBindAdjacentImgs(prevSec,r,MG.chapters[prevIdx]);
    const fillNext=pages=>{
      if(!pages?.pages?.length||!tail?.isConnected)return;
      tail.innerHTML=`<h3>${esc(mgChLabel(nextChapter))}</h3>${mgContinuousPages(pages)}`;
      tail.hidden=false;
      mgBindAdjacentImgs(tail,r,nextChapter);
    };
    r.fillNext=fillNext;
    if(following)fillNext(following);
    if(r.continuousOffset!=null){
      const nextPage=tail?.querySelector('img');
      const anchor=r.continuousBack&&nextPage?tail.offsetTop+nextPage.offsetTop:start.offsetTop;
      const target=Math.max(0,anchor+r.continuousOffset,previous&&!r.continuousBack?start.offsetTop-56:0);
      const strip=start.parentElement;
      const extra=target+sc.clientHeight-sc.scrollHeight;
      if(extra>0){strip.dataset.mgShort='';strip.style.setProperty('--mg-continuous-padding',`${80+extra}px`)}
      sc.scrollTop=target;
      r.continuousOffset=null;
    }else if(previous&&r.page===0)sc.scrollTop=Math.max(0,start.offsetTop-56);
    const prepare=()=>{
      if(!scrollNext||following||r.continuousJob)return;
      r.continuousJob=mgPrepareContinuous(r,nextChapter).then(pages=>{
        if(MG.reader!==r||!pages?.pages?.length)return;
        (r.continuous??=new Map()).set(nextIdx,pages);
        r.fillNext?.(pages);
      }).catch(()=>{
        if(tail?.isConnected)tail.previousElementSibling.querySelector('.mg-r-continue')?.remove();
      });
    };
    const switchChapter=(idx,boundary,down)=>{
      const pages=r.continuous?.get(idx);
      if(!pages)return false;
      const offset=sc.scrollTop-boundary;
      if(down)mgMarkRead(r.manga?.id,r.ch?.id,tot-1,tot,r.manga,chLabel,0);
      r.continuous.set(r.chIdx,{pages:r.pages,altPages:r.altPages,offline:r.offline});
      r.privateImageController?.abort();
      MG.reader={manga:r.manga,chIdx:idx,ch:MG.chapters[idx],...pages,page:0,restored:true,
        privateImageUrls:r.privateImageUrls,continuous:r.continuous,continuousOffset:offset,continuousBack:!down};
      mgRenderReader();
      return true;
    };
    let saveT=0,lastTop=sc.scrollTop;
    sc.addEventListener('scroll',()=>{
      if(MG.reader!==r||!sc.isConnected)return;
      const movingDown=sc.scrollTop>lastTop,movingUp=sc.scrollTop<lastTop;
      lastTop=sc.scrollTop;
      r.userScrolled=true;
      const imgs=sc.querySelectorAll('[data-mg-p]'),mid=sc.scrollTop+sc.clientHeight*0.35;
      const nextStart=tail?.querySelector('img');
      if(!MG.setOpen&&!MG.chOpen){
        if(movingDown&&nextStart?.naturalWidth&&(sc.scrollTop+56>=nextStart.offsetTop+tail.offsetTop||
           sc.scrollHeight-sc.clientHeight-sc.scrollTop<=2)&&
           switchChapter(nextIdx,nextStart.offsetTop+tail.offsetTop,true))return;
        if(movingUp&&previous&&sc.scrollTop+56<start.offsetTop&&switchChapter(prevIdx,start.offsetTop,false))return;
      }
      let cur=0,curEl=imgs[0];
      for(const im of imgs){if(im.offsetTop<=mid){cur=+im.dataset.mgP;curEl=im}else break}
      const frac=curEl&&curEl.offsetHeight>0?Math.max(0,Math.min(0.95,(sc.scrollTop-curEl.offsetTop)/curEl.offsetHeight)):0;
      const txt=`${cur+1} / ${tot}`;
      if(cur!==r.page){r.page=cur;if(sl)sl.value=cur;if(pgLbl)pgLbl.textContent=txt;if(pill)pill.textContent=txt}
      if(cur>=Math.floor(tot*0.65))prepare();
      const now=Date.now();
      if(now-saveT>450){saveT=now;mgMarkRead(r.manga?.id,r.ch?.id,cur,tot,r.manga,chLabel,frac)}
    },{passive:true});
    if(tot===1)prepare();
  }
  if(cfg.mode!=='webtoon'&&sc){
    let sx=0,sy=0;
    sc.ontouchstart=e=>{if(sc.querySelector('.mg-r-zoomed'))return;if(e.touches.length===1){sx=e.touches[0].clientX;sy=e.touches[0].clientY}};
    sc.ontouchend=e=>{if(!sx)return;const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;sx=0;if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.3){mgStepPage((dx<0?1:-1)*(cfg.mode==='rtl'?-1:1))}};
  }
  let pendingTap;
  function togglePageZoom(img,event){
    const before=img.getBoundingClientRect();
    if(!before.width||!before.height||!img.naturalWidth)return;
    const x=(event.clientX-before.left)/before.width,y=(event.clientY-before.top)/before.height;
    const zooming=!img.classList.contains('mg-r-zoomed');
    const old=sc.querySelector('.mg-r-zoomed');
    old?.classList.remove('mg-r-zoomed');
    old?.style.removeProperty('--mg-zoom-width');
    if(zooming){
      img.style.setProperty('--mg-zoom-width',`${img.getBoundingClientRect().width*2}px`);
      img.classList.add('mg-r-zoomed');
    }
    const after=img.getBoundingClientRect();
    sc.scrollBy({left:after.left+after.width*x-event.clientX,top:after.top+after.height*y-event.clientY,behavior:'instant'});
  }
  el.onclick=e=>{
    const jmp=e.target.closest('[data-mg-jump]');
    if(jmp){MG.chOpen=false;mgOpenChapter(+jmp.dataset.mgJump);return}
    const o=e.target.closest('[data-mg-opt]');
    if(o){const c=mgCfg(),k=o.dataset.mgOpt,v=k==='rate'?+o.dataset.v:o.dataset.v;c[k]=v;mgSaveCfg(c);if(k==='rate'&&MG_VO.audio)MG_VO.audio.playbackRate=v;if(k==='bgm'&&MG_VO.on)mgBgmStart(v);if(k==='qual'&&!r.local&&r.chIdx>=0){mgOpenChapter(r.chIdx)}else mgRenderReader();return}
    const b=e.target.closest('[data-mg-r]');if(!b)return;
    const act=b.dataset.mgR;
    if(act==='close')mgCloseReader();
    else if(act==='voice'&&r.ch?.src!=='other'){if(MG_VO.on)mgVoiceStop();else mgVoiceLoop(r.page||0)}
    else if(act==='chapters'){MG.chOpen=!MG.chOpen;MG.setOpen=false;mgRenderReader()}
    else if(act==='settings'){MG.setOpen=!MG.setOpen;MG.chOpen=false;mgRenderReader()}
    else if(act==='fs'){if(document.fullscreenElement)document.exitFullscreen?.();else el.requestFullscreen?.().catch(()=>{})}
    else if(act==='prev-ch')mgStepChapter(-1);
    else if(act==='next-ch')mgStepChapter(1);
    else if(act==='tap-strip'||act==='tap-paged'){
      const singleTap=()=>{
        if(MG.reader!==r||!sc.isConnected)return;
        if(MG.setOpen||MG.chOpen){MG.setOpen=false;MG.chOpen=false;mgRenderReader();return}
        if(act==='tap-paged'&&!sc.querySelector('.mg-r-zoomed')){
          if(e.clientX<innerWidth*0.3){mgStepPage(cfg.mode==='rtl'?1:-1);return}
          if(e.clientX>innerWidth*0.7){mgStepPage(cfg.mode==='rtl'?-1:1);return}
        }
        MG.uiHide=!MG.uiHide;el.classList.toggle('ui-hide',MG.uiHide);
      };
      const img=e.target.closest('img');
      if(e.pointerType!=='touch'||!img||MG.setOpen||MG.chOpen){singleTap();return}
      if(pendingTap){
        clearTimeout(pendingTap.timer);
        const close=pendingTap.img===img&&Math.hypot(e.clientX-pendingTap.x,e.clientY-pendingTap.y)<=32;
        if(close){pendingTap=null;togglePageZoom(img,e);return}
        pendingTap.run();
        if(!sc.isConnected)return;
      }
      const timer=setTimeout(()=>{pendingTap=null;singleTap()},280);
      pendingTap={img,x:e.clientX,y:e.clientY,timer,run:singleTap};
    }
  };
}
document.addEventListener('keydown',e=>{
  if(!MG.reader)return;
  const cfg=mgCfg();
  if(e.key==='Escape'){e.preventDefault();if(MG.setOpen){MG.setOpen=false;mgRenderReader()}else mgCloseReader()}
  else if(e.key==='h'||e.key==='H'){MG.uiHide=!MG.uiHide;document.getElementById('mg-reader')?.classList.toggle('ui-hide',MG.uiHide)}
  else if(e.key==='f'||e.key==='F'){const el=document.getElementById('mg-reader');if(document.fullscreenElement)document.exitFullscreen?.();else el?.requestFullscreen?.().catch(()=>{})}
  else if(cfg.mode!=='webtoon'){
    if(e.key==='ArrowLeft'){e.preventDefault();mgStepPage(cfg.mode==='rtl'?1:-1)}
    else if(e.key==='ArrowRight'){e.preventDefault();mgStepPage(cfg.mode==='rtl'?-1:1)}
    else if(e.key===' '){e.preventDefault();mgStepPage(1)}
  }
});
