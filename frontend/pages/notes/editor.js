function ntFmtTime12(hm){
  if(!hm||!/^\d{2}:\d{2}$/.test(hm))return '';
  const [h,m]=hm.split(':').map(Number);
  const ap=h>=12?'PM':'AM';
  const h12=h%12||12;
  return `${h12}:${String(m).padStart(2,'0')} ${ap}`;
}
function ntTimePick(initialHM,onSelect){
  document.getElementById('nt-tp-bd')?.remove();
  const bd=document.createElement('div');bd.id='nt-tp-bd';bd.className='ov-mbd';
  const now=new Date();
  let h24=initialHM&&/^\d{2}:\d{2}$/.test(initialHM)?+initialHM.slice(0,2):now.getHours();
  let mins=initialHM&&/^\d{2}:\d{2}$/.test(initialHM)?+initialHM.slice(3,5):now.getMinutes();
  let ap=h24>=12?'PM':'AM';
  let h12=h24%12||12;
  const ITEM_H=38;
  const toHM=()=>{
    let hh=h12%12;if(ap==='PM')hh+=12;
    return String(hh).padStart(2,'0')+':'+String(mins).padStart(2,'0');
  };
  const hours=[1,2,3,4,5,6,7,8,9,10,11,12];
  const minutes=Array.from({length:60},(_,i)=>i);
  bd.innerHTML=`<div class="ov-mcard nt-tp-card" role="dialog" aria-modal="true" aria-label="Pick reminder time">
    <div class="ov-mhead"><h3>🕐 Reminder time</h3><button type="button" class="ov-mx" data-tp="close" aria-label="Close">✕</button></div>
    <div class="nt-tp-spin">
      <div class="nt-tp-band" aria-hidden="true"></div>
      <div class="nt-tp-wheel" id="nt-tp-hw" aria-label="Hour">
        <div class="nt-tp-pad"></div>
        ${hours.map(h=>`<div class="nt-tp-item${h===h12?' on':''}" data-hw="${h}">${String(h).padStart(2,'0')}</div>`).join('')}
        <div class="nt-tp-pad"></div>
      </div>
      <span class="nt-tp-sep">:</span>
      <div class="nt-tp-wheel" id="nt-tp-mw" aria-label="Minute">
        <div class="nt-tp-pad"></div>
        ${minutes.map(m=>`<div class="nt-tp-item${m===mins?' on':''}" data-mw="${m}">${String(m).padStart(2,'0')}</div>`).join('')}
        <div class="nt-tp-pad"></div>
      </div>
      <div class="nt-tp-ap">
        <button type="button" class="${ap==='AM'?'on':''}" data-tp="ap" data-v="AM">AM</button>
        <button type="button" class="${ap==='PM'?'on':''}" data-tp="ap" data-v="PM">PM</button>
      </div>
    </div>
    <div class="nt-tp-pre" style="grid-template-columns:repeat(3,1fr)">
      <button type="button" data-tp="pre" data-v="09:00">9 AM</button>
      <button type="button" data-tp="pre" data-v="20:00">8 PM</button>
      <button type="button" data-tp="pre" data-v="23:59">23:59</button>
    </div>
    <div class="ov-mfoot">
      <button type="button" class="chip" data-tp="clear">No time</button>
      <div class="ov-mfoot-r"><button type="button" class="btn" data-tp="ok">Set time</button></div>
    </div>
  </div>`;
  document.body.append(bd);
  const hw=bd.querySelector('#nt-tp-hw'),mw=bd.querySelector('#nt-tp-mw');
  const markActive=(wheel,attr,val)=>{
    wheel.querySelectorAll('.nt-tp-item').forEach(el=>el.classList.toggle('on',+el.dataset[attr]===val));
  };
  const syncScroll=(wheel,idx,smooth=false)=>{
    wheel.scrollTo({top:idx*ITEM_H,behavior:smooth?'smooth':'instant'});
  };
  syncScroll(hw,h12-1,false);
  syncScroll(mw,mins,false);
  let hT=null,mT=null;
  hw.addEventListener('scroll',()=>{
    const idx=Math.max(0,Math.min(11,Math.round(hw.scrollTop/ITEM_H)));
    h12=hours[idx];markActive(hw,'hw',h12);
    clearTimeout(hT);hT=setTimeout(()=>syncScroll(hw,idx,true),120);
  },{passive:true});
  mw.addEventListener('scroll',()=>{
    const idx=Math.max(0,Math.min(59,Math.round(mw.scrollTop/ITEM_H)));
    mins=minutes[idx];markActive(mw,'mw',mins);
    clearTimeout(mT);mT=setTimeout(()=>syncScroll(mw,idx,true),120);
  },{passive:true});
  bd.addEventListener('click',ev=>{
    if(ev.target===bd){bd.remove();return}
    const hi=ev.target.closest('[data-hw]');
    if(hi){h12=+hi.dataset.hw;markActive(hw,'hw',h12);syncScroll(hw,h12-1,true);return}
    const mi=ev.target.closest('[data-mw]');
    if(mi){mins=+mi.dataset.mw;markActive(mw,'mw',mins);syncScroll(mw,mins,true);return}
    const b=ev.target.closest('[data-tp]');if(!b)return;
    const act=b.dataset.tp,v=b.dataset.v||'';
    if(act==='close'){bd.remove();return}
    if(act==='conn'){bd.remove();SETTAB='connections';ls.set('amlq-settab','connections');settings();window.scrollTo(0,0);return}
    if(act==='ap'){
      ap=v;
      bd.querySelectorAll('[data-tp="ap"]').forEach(btn=>btn.classList.toggle('on',btn.dataset.v===ap));
      return;
    }
    if(act==='pre'){bd.remove();onSelect(v);return}
    if(act==='clear'){bd.remove();onSelect('');return}
    if(act==='ok'){bd.remove();onSelect(toHM())}
  });
  const onKey=ev=>{if(ev.key==='Escape'){bd.remove();document.removeEventListener('keydown',onKey)}};
  document.addEventListener('keydown',onKey);
}
function ntInHrsPick(curHrs,onSelect){
  document.getElementById('nt-inh-bd')?.remove();
  const bd=document.createElement('div');bd.id='nt-inh-bd';bd.className='ov-mbd';
  bd.innerHTML=`<div class="ov-mcard nt-tp-card" role="dialog" aria-modal="true" aria-label="Remind in hours">
    <div class="ov-mhead"><h3>⏱ Remind in…</h3><button type="button" class="ov-mx" data-ih="close" aria-label="Close">✕</button></div>
    <div class="nt-in-grid">${[1,2,3,4,5,6,7,8,9,10,11,12].map(h=>`<button type="button" class="${curHrs===h?'on':''}" data-ih="pick" data-v="${h}">${h} hr${h>1?'s':''}</button>`).join('')}</div>
  </div>`;
  document.body.append(bd);
  bd.addEventListener('click',ev=>{
    if(ev.target===bd){bd.remove();return}
    const b=ev.target.closest('[data-ih]');if(!b)return;
    const act=b.dataset.ih;
    if(act==='close'){bd.remove();return}
    if(act==='conn'){bd.remove();SETTAB='connections';ls.set('amlq-settab','connections');settings();window.scrollTo(0,0);return}
    if(act==='pick'){bd.remove();onSelect(+b.dataset.v||1)}
  });
  const onKey=ev=>{if(ev.key==='Escape'){bd.remove();document.removeEventListener('keydown',onKey)}};
  document.addEventListener('keydown',onKey);
}
function ntBindFormatting(root,id){
  const field=root.querySelector('#'+id);
  field?.addEventListener('keydown',event=>{
    if(event.key!=='Enter'||event.isComposing||event.shiftKey||event.ctrlKey||event.altKey||event.metaKey)return;
    const {value,selectionStart:start,selectionEnd:end,maxLength}=field;
    if(start!==end||start<value.length&&value[start]!=='\n')return;
    const lineStart=start===0?0:value.lastIndexOf('\n',start-1)+1;
    const item=value.slice(lineStart,start).match(/^(\s*)([-*•]|(\d{1,6})([.)]))([ \t]+)(?:\[([ xX])\](?:[ \t]+|$))?(.*)$/);
    if(!item)return;
    const [,indent,marker,num,delimiter,,checked,body]=item;
    if(!body.trim()){
      event.preventDefault();
      field.setRangeText('',lineStart,start,'end');
    }else{
      const next=num?(Number(num)+1)+delimiter:marker;
      const insert='\n'+indent+next+(checked!==undefined?' [ ] ':' ');
      if(value.length+insert.length>maxLength)return;
      event.preventDefault();
      field.setRangeText(insert,start,end,'end');
    }
    field.dispatchEvent(new Event('input',{bubbles:true}));
  });
}
const NT_DETAILS_HINT='Add details, or paste a link or image';
function ntDetailsHTML(text){
  const inline=line=>{
    const links=/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"']+)/gi;
    let html='',offset=0;
    for(const m of line.matchAll(links)){
      const url=m[2]||m[3].replace(/[.,;!?\])]+$/,'');
      html+=esc(line.slice(offset,m.index));
      try{
        const target=new URL(url);
        if(target.username||target.password)throw new Error();
        html+=`<a href="${esc(target.href)}" target="_blank" rel="noopener noreferrer">${esc(m[1]||url)}</a>`;
        if(m[3])html+=esc(m[3].slice(url.length));
      }catch{html+=esc(m[0])}
      offset=m.index+m[0].length;
    }
    return html+esc(line.slice(offset));
  };
  let list='',html='';
  for(const line of text.split(/\r?\n/)){
    const item=line.match(/^\s*(?:([-*•])|(\d+)[.)])\s+(.+)$/);
    const next=item?(item[1]?'ul':'ol'):'';
    if(next!==list){
      if(list)html+=`</${list}>`;
      if(next)html+=next==='ol'?`<ol start="${Math.min(Number(item[2]),999999)}">`:'<ul>';
      list=next;
    }
    if(item){
      const check=item[3].match(/^\[([ xX])\]\s+(.*)$/);
      html+=check?`<li><span aria-label="${check[1]===' '?'Unchecked':'Checked'}">${check[1]===' '?'☐':'☑'}</span> ${inline(check[2])}</li>`:`<li>${inline(item[3])}</li>`;
    }else html+=line.trim()?`<div>${inline(line)}</div>`:'<br>';
  }
  return html+(list?`</${list}>`:'');
}
/* a note can be opened from any page, so draw the page you are on again, never jump to Notes */
function ntRedraw(){
  const y=scrollY;
  if(VIEW==='note')notePage();else if(VIEW==='overview')overviewPage();else if(VIEW==='timetable')timetablePage();
  ntRefreshBell();if(typeof rvRefresh==='function')rvRefresh();scrollTo(0,y);
}
function ntConfirmDel(id,onDone){
  const it=ntLoad().find(x=>x.id===id);if(!it)return;
  showModal('Delete note?',`Delete "${esc(it.text)}"? This cannot be undone.`,'Delete',()=>{
    ntSave(ntLoad().filter(x=>x.id!==id));
    if(onDone)onDone();
    ntRedraw();
  },true);
}
function ntConfirmToggle(id,nextDone,onDone){
  const it=ntLoad().find(x=>x.id===id);if(!it)return;
  const markDone=nextDone==null?!it.done:!!nextDone;
  showModal(
    markDone?'Mark note as done?':'Restore note to pending?',
    markDone?`Mark "${esc(it.text)}" as done? It will move to ${NEW_DESIGN?'Done':'History'}.`:`Move "${esc(it.text)}" back to active notes?`,
    markDone?'Mark done':'Restore',
    ()=>{
      ntSave(ntLoad().map(x=>x.id===id?{...x,done:markDone,doneAt:markDone?Date.now():0}:x));
      if(onDone)onDone();
      ntRedraw();
    }
  );
}
function ntClipboardImages(data){
  const files=Array.from(data?.files||[]).filter(file=>file.type.startsWith('image/'));
  if(files.length)return files;
  return Array.from(data?.items||[])
    .filter(item=>item.kind==='file'&&item.type.startsWith('image/'))
    .map(item=>item.getAsFile()).filter(Boolean);
}
function ntImageGallery(refs,blobs,urls,editable=false){
  return refs.map(({id,name})=>{
    const blob=blobs.get(id);
    if(blob&&!urls.has(id))urls.set(id,URL.createObjectURL(blob));
    const url=urls.get(id);
    return `<figure class="nt-image">
      ${url?`<button type="button" class="nt-image-open" aria-label="Expand ${esc(name)}" aria-haspopup="dialog"><img src="${esc(url)}" alt="${esc(name)}" decoding="async"></button>`:'<span class="mut">Image unavailable</span>'}
      ${editable?`<button type="button" class="nt-image-x" data-ne="remove-image" data-image-id="${esc(id)}" aria-label="Remove ${esc(name)}" title="Remove image">✕</button>`:''}
    </figure>`;
  }).join('');
}
function ntBindImageViewer(root){
  root.addEventListener('click',event=>{
    const opener=event.target.closest('.nt-image-open');
    if(!opener)return;
    const thumbnail=opener.querySelector('img');
    const viewer=document.createElement('dialog');
    viewer.className='nt-image-viewer';
    viewer.setAttribute('aria-label','Image preview');
    viewer.innerHTML=`<div class="nt-image-viewer-panel">
      <div class="nt-image-viewer-bar">
        <button type="button" class="chip" data-image-zoom>Zoom in</button>
        <button type="button" class="ov-mx" aria-label="Close image preview" autofocus>✕</button>
      </div>
      <div class="nt-image-viewer-scroll" role="region" aria-label="Image" tabindex="0"><img alt=""></div>
    </div>`;
    const scroll=viewer.querySelector('.nt-image-viewer-scroll');
    const image=scroll.querySelector('img');
    image.src=thumbnail.currentSrc||thumbnail.src;
    image.alt=thumbnail.alt;
    const zoom=viewer.querySelector('[data-image-zoom]');
    zoom.addEventListener('click',()=>{
      const expanded=scroll.classList.toggle('zoomed');
      zoom.textContent=expanded?'Zoom out':'Zoom in';
      if(!expanded)scroll.scrollTo(0,0);
    });
    viewer.querySelector('.ov-mx').addEventListener('click',()=>viewer.close());
    viewer.addEventListener('click',ev=>{if(ev.target===viewer)viewer.close()});
    viewer.addEventListener('close',()=>{
      viewer.remove();
      if(opener.isConnected)opener.focus({preventScroll:true});
    },{once:true});
    document.body.append(viewer);
    viewer.showModal();
  });
}
