/* ---------- pictures Revi draws in Quick Chat ----------
   Drawn on this laptop with ComfyUI (window.reviArt + aiBridge.drawImage). The picture is kept in this
   browser (IndexedDB 'lil-pictures'), the chat only keeps its id, so it is still there when you come back.
   Tap to see it big, Hide folds it away, Download saves it. "Make it brighter" redraws the last picture. */
const CHPIC={db:null,urls:new Map(),stop:null};
function chpicDb(){return CHPIC.db||(CHPIC.db=new Promise((ok,no)=>{const r=indexedDB.open('lil-pictures',1);r.onupgradeneeded=()=>r.result.createObjectStore('p');r.onsuccess=()=>ok(r.result);r.onerror=()=>{CHPIC.db=null;no(r.error)}}))}
async function chpicPut(id,blob){const db=await chpicDb();return new Promise((ok,no)=>{const t=db.transaction('p','readwrite');t.objectStore('p').put(blob,id);t.oncomplete=()=>ok();t.onerror=()=>no(t.error)})}
async function chpicURL(id){
  if(CHPIC.urls.has(id))return CHPIC.urls.get(id);
  let b=null;try{const db=await chpicDb();b=await new Promise(ok=>{const q=db.transaction('p').objectStore('p').get(id);q.onsuccess=()=>ok(q.result||null);q.onerror=()=>ok(null)})}catch{}
  const u=b?URL.createObjectURL(b):'';if(u)CHPIC.urls.set(id,u);return u;
}
/* "make it brighter", "add a cat", "draw it again": change the last picture */
function chpicFollow(text,msgs){
  const last=[...msgs].reverse().find(m=>m.role==='assistant'&&m.pic);if(!last||msgs.at(-1)!==last)return null;
  const q=String(text).trim();
  if(/^(?:again|redo|try again|another one|one more|draw (?:it|that) again)\b/i.test(q))return last.pic.prompt;
  if(/^(?:(?:can you |please )?(?:make it|make the|change|add|remove|put|now|more|less|but|with|without|turn it|give it|in the style of|as an?)\b)/i.test(q)&&q.length<160)return last.pic.prompt+', '+q.replace(/^(?:can you |please )/i,'').replace(/\?$/,'');
  return null;
}
async function chatDraw(typed,prompt,voice,box,key){
  const chat=CHAT,took=+localStorage.getItem('rq-revi-draw-s')||0;
  const u={role:'user',content:typed,time:Date.now(),where:ASKQ.where},a={role:'assistant',content:'Drawing “'+prompt+'” on this laptop with ComfyUI. '+(took?'The last one took '+(took<100?took+' seconds':Math.round(took/60)+' minutes'):'This takes a minute or two')+'.',drawing:true,pending:true,time:Date.now(),where:ASKQ.where,sortTime:u.time};
  chat.m.push(u,a);chatSave(chat,key);if(box&&!voice){box.value='';box.style.height=''}
  ASKING=true;CHPIC.stop=new AbortController();drawChat();chatFollow();
  const began=Date.now(),B=window.aiBridge||{},signal=CHPIC.stop.signal;
  try{
    const model=await window.reviArt.find(B);
    if(!model)throw Object.assign(Error('model'),{say:'Choose an SDXL model in Revi settings (Revi page → Settings → Drawing with ComfyUI) first.'});
    const file=await B.drawImage(model,prompt,signal,false);
    const blob=await (await fetch('data:'+file.mimeType+';base64,'+file.data)).blob();
    const id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    await chpicPut(id,blob).catch(()=>{});CHPIC.urls.set(id,URL.createObjectURL(blob));
    localStorage.setItem('rq-revi-draw-s',Math.max(1,Math.round((Date.now()-began)/1000)));
    a.pic={id,prompt,type:file.mimeType};a.content='Here is your picture. Tap it to see it big, or ask me to change it, like “make it brighter”.';a.foot='ComfyUI on this laptop · '+Math.round((Date.now()-began)/1000)+'s';
  }catch(e){
    a.content=signal.aborted?'Drawing stopped.':e?.say||'Drawing failed. Check that ComfyUI is running on this laptop, then try again.';a.foot='';
  }
  a.pending=false;a.drawing=false;a.time=Date.now();ASKING=false;CHPIC.stop=null;
  chatSave(chat,key);drawChat();chatFollow();return a.content;
}
/* the picture card under Revi's message */
function chpicCard(m){
  const f=document.createElement('figure');f.className='chpic'+(m.picHidden?' off':'');
  if(m.drawing){f.innerHTML='<div class="chpic-wait"><i></i><span>Drawing…</span><button type="button" class="chip">Stop</button></div>';f.querySelector('button').onclick=e=>{e.stopPropagation();CHPIC.stop?.abort()};return f}
  const p=m.pic;f.innerHTML='<button type="button" class="chpic-img" aria-label="See the picture bigger"><img alt=""></button><figcaption><span></span><button type="button" class="chip" data-x="hide" aria-label="Hide picture" title="Hide picture"></button><a class="chip" data-x="dl">Download</a></figcaption>';
  const img=f.querySelector('img'),dl=f.querySelector('a');img.alt=p.prompt;f.querySelector('span').textContent=p.prompt;
  f.querySelector('[data-x=hide]').textContent=m.picHidden?'Show':'Hide';
  chpicURL(p.id).then(u=>{if(!u){f.classList.add('gone');f.querySelector('.chpic-img').replaceChildren(Object.assign(document.createElement('p'),{textContent:'This picture is kept on the device that drew it.'}));dl.remove();return}img.src=u;dl.href=u;dl.download='Revi-'+p.id+'.'+(p.type||'image/png').split('/')[1]});
  f.querySelector('.chpic-img').onclick=e=>{e.stopPropagation();if(img.src)chpicBig(img.src,p.prompt)};
  f.querySelector('[data-x=hide]').onclick=e=>{e.stopPropagation();m.picHidden=!m.picHidden;f.classList.toggle('off',m.picHidden);e.target.textContent=m.picHidden?'Show':'Hide';chatSave()};
  dl.onclick=e=>e.stopPropagation();
  return f;
}
function chpicBig(src,alt){
  const d=document.createElement('dialog');d.className='chpic-big';d.innerHTML='<img alt=""><button type="button" class="chip">Close</button>';
  d.querySelector('img').src=src;d.querySelector('img').alt=alt;document.body.append(d);
  const shut=()=>{d.close();d.remove()};d.onclick=e=>{if(e.target===d||e.target.tagName==='BUTTON')shut()};d.addEventListener('cancel',e=>{e.preventDefault();shut()});d.showModal();
}
