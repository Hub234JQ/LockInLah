/* ---------- Interactive anime stories ---------- */
const STORY_STYLES=['School life','Action adventure','Fantasy','Mystery','Sports','Sci-fi','Romance'];
const STORY_ART_JOBS=new Map(),STORY_ART_ERRORS=new Map();
const storyImageKey=(story,kind,scene,index)=>JSON.stringify([storyKey(),kind==='panel'?(scene.id||story.id+':'+index):story.artId||story.id,kind]);
function storyArtDB(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('lockinlah-story-art',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('images');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
async function storyArtRecord(key,image){
  const db=await storyArtDB();
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('images',image?'readwrite':'readonly'),store=tx.objectStore('images');
      const request=image?store.put(image,key):store.get(key);
      tx.oncomplete=()=>resolve(request.result);
      tx.onabort=()=>reject(tx.error);
    });
  }finally{db.close()}
}
async function storyEraseArt(uid){
  const db=await storyArtDB();
  try{
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('images','readwrite'),store=tx.objectStore('images'),prefix=JSON.stringify([storyKey(uid)]).slice(0,-1)+',';
      const request=store.openKeyCursor(IDBKeyRange.bound(prefix,prefix+'\uffff'));
      request.onsuccess=()=>{const cursor=request.result;if(cursor){store.delete(cursor.primaryKey);cursor.continue()}};
      tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
    });
  }finally{db.close()}
}
const STORY_IMAGE_MODEL='google/gemini-2.5-flash-image';
const storyImageKeyFor=provider=>ls.get(PROVS[provider].key,'');
const storyImageType=mime=>/^image\/(png|jpeg|webp)$/.test(mime);
const STORY_COMFY_MODEL='lil-story-comfy-checkpoint';
const STORY_COMFY_URL=ON_LOCALHOST?'http://'+location.hostname+':8188':'http://127.0.0.1:8188';
const storyComfyModel=()=>ON_LOCALHOST?ls.get(STORY_COMFY_MODEL,''):'';
const storyImageName=provider=>provider==='comfy'?'ComfyUI':PROVS[provider]?.name||'the image service';
const storyImageLinks=()=>`<div class="row story-image-links" aria-label="Free image generators">
  <a class="chip" href="https://www.bing.com/images/create" target="_blank" rel="noopener noreferrer">Bing Image Creator ↗</a>
  <a class="chip" href="https://huggingface.co/spaces?search=text-to-image" target="_blank" rel="noopener noreferrer">Hugging Face Spaces ↗</a>
</div>`;
const storyComfySetup=()=>ON_LOCALHOST?`<details class="story-comfy"><summary>Set up ComfyUI</summary>
  <p class="mut">Start ComfyUI on this computer, then choose an SDXL checkpoint. <a href="docs/local-setup.html#comfyui" target="_blank" rel="noopener">Windows setup guide</a></p>
  <div class="row"><button type="button" class="chip" data-comfy-find>Find checkpoints</button>
    <label>SDXL checkpoint <select data-comfy-checkpoint><option value="">Choose a checkpoint</option>${storyComfyModel()?`<option selected value="${esc(storyComfyModel())}">${esc(storyComfyModel())}</option>`:''}</select></label></div>
  <p class="mut" role="status" data-comfy-status></p>
</details>`:'';
const storyAutoProvider=story=>story?.manga?(story.mangaProvider==='comfy'?'comfy':'gemini'):'';
function storyAutoArtSelect(story,disabled){
  const selected=story?storyAutoProvider(story):STORY.mangaProvider;
  if(!ON_LOCALHOST&&!storyImageKeyFor('gemini')&&!selected)return '';
  return `<label class="field story-auto-art">Draw each scene automatically
    <select id="story-manga"${disabled}>
      <option value="">Off</option>
      ${ON_LOCALHOST||selected==='comfy'?`<option value="comfy"${selected==='comfy'?' selected':''}${!storyComfyModel()?' disabled':''}>ComfyUI${!storyComfyModel()?' (setup required)':''}</option>`:''}
      ${storyImageKeyFor('gemini')||selected==='gemini'?`<option value="gemini"${selected==='gemini'?' selected':''}${!storyImageKeyFor('gemini')?' disabled':''}>Gemini</option>`:''}
    </select>
  </label>`;
}
async function storyComfyFetch(path,options){
  const response=await fetch(STORY_COMFY_URL+path,{...options,cache:'no-store',redirect:'error'});
  if(!response.ok)throw new Error('ComfyUI returned HTTP '+response.status+'. Check its window for details.');
  return response;
}
async function storyComfyImage(checkpoint,text,kind,signal=AbortSignal.timeout(480000),seed=crypto.getRandomValues(new Uint32Array(1))[0],art={}){
  const [width,height]={revi:[768,768],cast:[1024,768],wide:art.fast?[576,384]:[960,640],square:art.fast?[512,512]:[832,832]}[kind]||[768,1024],panel=kind==='wide'||kind==='square';
  const prompt={
    '1':{class_type:'CheckpointLoaderSimple',inputs:{ckpt_name:checkpoint}},
    '2':{class_type:'CLIPTextEncode',inputs:{clip:['1',1],text}},
    '3':{class_type:'CLIPTextEncode',inputs:{clip:['1',1],text:panel?'comic page, multiple panels, duplicate person, repeated figures, mirror image, empty background only, split screen, collage, border, frame, white lines, stripes, photo, realistic, 3d render, text, letters, speech bubble, watermark, signature, malformed hands, extra fingers, blurry, featureless face, missing eyes, hair over eyes, back view, silhouette, distant figure, cropped head, extreme close-up, macro, cut off face, isolated body part, photograph, photorealism, child, teenager, youthful proportions'+(art.adult?'':', nude, explicit'):'unreadable text, watermark, malformed hands, blurry, low contrast'}},
    '4':{class_type:'EmptyLatentImage',inputs:{width,height,batch_size:1}},
    '5':{class_type:'KSampler',inputs:{model:['1',0],positive:['2',0],negative:['3',0],latent_image:['4',0],seed,steps:panel?(art.fast?10:20):24,cfg:6,sampler_name:'dpmpp_2m',scheduler:'karras',denoise:1}},
    '6':{class_type:'VAEDecode',inputs:{samples:['5',0],vae:['1',2]}},
    '7':{class_type:'SaveImage',inputs:{images:['6',0],filename_prefix:'LockInLah'}}
  };
  const queued=await fetch(STORY_COMFY_URL+'/prompt',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt}),signal,redirect:'error'});
  if(queued.status===400)throw new Error('ComfyUI rejected the workflow. Choose an SDXL checkpoint under Set up ComfyUI and check the ComfyUI window.');
  if(!queued.ok)throw new Error('ComfyUI could not queue the image (HTTP '+queued.status+').');
  const {prompt_id:id}=await queued.json();
  if(typeof id!=='string'||!id||id.length>128)throw new Error('ComfyUI did not return an image job.');
  const cancel=()=>storyComfyCancel(id);
  if(kind==='revi'||panel)signal.addEventListener('abort',cancel,{once:true});
  try{
  while(!signal.aborted){
    const history=await (await storyComfyFetch('/history/'+encodeURIComponent(id),{signal})).json();
    const job=history[id];
    if(job){
      if(job.status?.status_str==='error')throw new Error('ComfyUI could not finish the image. Check its window for the model or memory error.');
      const image=job.outputs?.['7']?.images?.[0];
      if(!image||typeof image.filename!=='string'||image.type!=='output')throw new Error('ComfyUI finished without an image.');
      const query=new URLSearchParams({filename:image.filename,subfolder:image.subfolder||'',type:'output'});
      const response=await storyComfyFetch('/view?'+query,{signal});
      const file=await response.blob();
      if(!storyImageType(file.type)||!file.size||file.size>12e6)throw new Error('ComfyUI did not return a usable image under 12 MB.');
      return storyFileImage(file);
    }
    await new Promise(resolve=>setTimeout(resolve,1800));
  }
  signal.throwIfAborted();
  }finally{signal.removeEventListener('abort',cancel)}
}
/* Drawing and the talking model share the laptop's memory. Before a picture LM Studio puts its model down when memory is short
   (it picks it up again at the next question), and ComfyUI gives its memory back three minutes after the last picture. */
let STORY_COMFY_REST=0;
const storyLocalPost=(url,body,more)=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(15000),...more});
async function storyComfyRoom(){
  clearTimeout(STORY_COMFY_REST);STORY_COMFY_REST=0;
  try{
    const state=await (await storyComfyFetch('/system_stats',{signal:AbortSignal.timeout(6000)})).json();
    if(state.devices?.[0]?.torch_vram_total>4e9||state.system?.ram_free>7.5e9)return;
    const lm=LMS_URL.replace(/\/v1$/,'/api/v1/models');
    const {models}=await (await fetch(lm,{signal:AbortSignal.timeout(4000)})).json();
    for(const held of models.flatMap(model=>model.loaded_instances||[]))await storyLocalPost(lm+'/unload',{instance_id:held.id});
  }catch{}
}
function storyComfyDone(){
  clearTimeout(STORY_COMFY_REST);
  STORY_COMFY_REST=setTimeout(storyComfyFree,180000);
}
function storyComfyFree(){
  if(!STORY_COMFY_REST)return;
  clearTimeout(STORY_COMFY_REST);STORY_COMFY_REST=0;
  storyLocalPost(STORY_COMFY_URL+'/free',{unload_models:true,free_memory:true},{keepalive:true}).catch(()=>{});
}
/* Stop in Revi also stops the drawing itself */
const storyComfyCancel=id=>{
  storyLocalPost(STORY_COMFY_URL+'/queue',{delete:[id]}).catch(()=>{});
  storyLocalPost(STORY_COMFY_URL+'/interrupt',{prompt_id:id}).catch(()=>{});
};
async function storyFileImage(file){
  const url=await new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(file);
  });
  return storyCheckImage({mimeType:file.type,data:url.split(',')[1]});
}
addEventListener('pagehide',storyComfyFree);
function storyBindComfySetup(){
  const setup=app.querySelector('.story-comfy');
  if(!setup)return;
  const find=setup.querySelector('[data-comfy-find]'),select=setup.querySelector('[data-comfy-checkpoint]'),status=setup.querySelector('[data-comfy-status]');
  find.onclick=async()=>{
    find.disabled=true;
    status.textContent='Looking for SDXL checkpoints…';
    try{
      const models=await (await storyComfyFetch('/models/checkpoints',{signal:AbortSignal.timeout(6000)})).json();
      if(!Array.isArray(models))throw new Error();
      const names=[...new Set(models.filter(name=>typeof name==='string'&&/\.safetensors$/i.test(name)))];
      select.replaceChildren(new Option('Choose a checkpoint',''),...names.map(name=>new Option(name,name)));
      const current=storyComfyModel();
      select.value=names.includes(current)?current:'';
      status.textContent=names.length?'Choose your SDXL checkpoint.':'ComfyUI is connected. Add an SDXL .safetensors checkpoint, then find checkpoints again.';
    }catch{
      status.textContent='Could not reach ComfyUI. Check that it is running on port 8188 and allows this page’s origin.';
    }finally{find.disabled=false}
  };
  select.onchange=()=>{
    const model=select.value;
    if(model)ls.set(STORY_COMFY_MODEL,model);
    else ls.del(STORY_COMFY_MODEL);
    status.textContent=model?'ComfyUI is ready to draw.':'Choose an SDXL checkpoint to draw with ComfyUI.';
    const auto=app.querySelector('#story-manga option[value=comfy]');
    if(auto){
      auto.disabled=!model;
      auto.textContent=model?'ComfyUI':'ComfyUI (setup required)';
    }
    for(const button of app.querySelectorAll('[data-story-art-generate=comfy]'))button.hidden=!model;
  };
}
function storyArtSlot(key,alt,kind,variant='editor'){
  const editor=variant==='editor',tag=variant==='thumb'?'span':'div';
  const gemini=storyImageKeyFor('gemini'),router=storyImageKeyFor('openrouter');
  const action={cover:'Generate cover',cast:'Illustrate characters',panel:'Draw manga page'}[kind];
  return `<${tag} class="story-art story-art-${variant}"${editor?'':' hidden'} data-story-art-key="${esc(key)}" data-alt="${esc(alt)}" data-art-kind="${kind}"><span class="story-art-frame" hidden></span>${variant==='page'?'<p class="mut" role="status" hidden></p>':''}${!editor?'':`<div class="row story-art-actions">
      ${gemini?`<button type="button" class="chip" data-story-art-generate="gemini">${action}</button>`:''}
      ${router?`<button type="button" class="chip" data-story-art-generate="openrouter"${gemini?' hidden':''}>${gemini?'Use OpenRouter':action+' with OpenRouter'} (paid)</button>`:''}
      ${ON_LOCALHOST?`<button type="button" class="chip" data-story-art-generate="comfy"${storyComfyModel()?'':' hidden'}>${action} with ComfyUI</button>`:''}
      <button type="button" class="chip" data-story-art-upload>Upload image</button>
      <input type="file" hidden accept="image/png,image/jpeg,image/webp" aria-label="Select image for ${esc(alt)}">
      <button type="button" class="chip" data-story-art-connect hidden>Set up OpenRouter</button>
    </div><p class="mut story-art-status" role="status"></p>`}</${tag}>`;
}
async function storyPaintArt(key){
  const image=await storyArtRecord(key).catch(()=>null);
  for(const slot of app.querySelectorAll('[data-story-art-key]')){
    if(slot.dataset.storyArtKey!==key)continue;
    const frame=slot.querySelector('.story-art-frame'),status=slot.querySelector('.story-art-status');
    const busy=STORY_ART_JOBS.get(key),error=STORY_ART_ERRORS.get(key);
    frame.hidden=!image;
    if(image&&!frame.firstChild){
      const img=document.createElement('img');
      img.alt=slot.dataset.alt;img.loading='lazy';img.src='data:'+image.mimeType+';base64,'+image.data;
      frame.append(img);
    }
    if(status){
      slot.querySelector('.story-art-actions').hidden=!!image;
      const gemini=slot.querySelector('[data-story-art-generate=gemini]'),router=slot.querySelector('[data-story-art-generate=openrouter]');
      if(router)router.hidden=!!gemini&&!error?.gemini;
      slot.querySelector('[data-story-art-connect]').hidden=!!router||!error?.gemini;
      for(const button of slot.querySelectorAll('button'))button.disabled=!!busy;
      status.textContent=busy||(error?.message||'');
    }else slot.hidden=!image;
    if(slot.classList.contains('story-art-page')){
      const notice=slot.querySelector('[role=status]');
      notice.textContent=image?'':busy||error?.message||'';
      notice.hidden=!notice.textContent;
      slot.hidden=!image&&notice.hidden;
      const transcript=slot.nextElementSibling,summary=transcript.querySelector('summary');
      if(image&&summary.hidden)transcript.open=false;
      summary.hidden=!image;
    }
  }
}
function storyCheckImage(image){
  if(!image||!storyImageType(image.mimeType)||typeof image.data!=='string'||!image.data||image.data.length>16e6)throw new Error('No usable image came back. Try another provider or upload an image.');
  return {mimeType:image.mimeType,data:image.data};
}
async function storyRequestImage(apiKey,text,reference){
  const payload={contents:[{parts:[{text},...(reference?[{inlineData:reference}]:[])]}],generationConfig:{responseModalities:['TEXT','IMAGE']}};
  const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent',{
    method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':apiKey},
    body:JSON.stringify(payload),signal:AbortSignal.timeout(110000)
  });
  const data=await response.json().catch(()=>null);
  if(response.status===429){
    const detail=data?.error;
    const retry=detail?.details?.find(item=>item.retryDelay)?.retryDelay;
    const quotaZero=/limit:\s*0\b/i.test(detail?.message||'');
    if(quotaZero)throw new Error('This Gemini project has no quota for image generation.');
    const seconds=Math.ceil(parseFloat(retry||response.headers.get('Retry-After')));
    throw new Error(seconds>0&&seconds<=300?`Gemini is rate limited. Try again in about ${seconds} seconds.`:'Gemini’s image quota is exhausted. Try again after it resets.');
  }
  if([401,403,404].includes(response.status))throw new Error('This Gemini project needs access to image generation.');
  if(!response.ok)throw new Error('Gemini could not draw this page. Try again.');
  return storyCheckImage(data?.candidates?.[0]?.content?.parts?.find(p=>p.inlineData)?.inlineData);
}
async function storyOpenRouterImage(apiKey,text,reference){
  const content=[{type:'text',text}];
  if(reference)content.push({type:'image_url',image_url:{url:`data:${reference.mimeType};base64,${reference.data}`}});
  const response=await fetch(PROVS.openrouter.url+'/chat/completions',{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+apiKey},signal:AbortSignal.timeout(110000),
    body:JSON.stringify({model:STORY_IMAGE_MODEL,messages:[{role:'user',content}],modalities:['image','text'],stream:false})
  });
  if(response.status===402)throw new Error('OpenRouter needs credits to draw this image.');
  if([401,403].includes(response.status))throw new Error('Check your OpenRouter key and its permissions in AI settings.');
  if(response.status===429)throw new Error('OpenRouter is rate limited. Try again later or upload an image.');
  if(!response.ok)throw new Error('OpenRouter could not draw this image. Try again.');
  const data=await response.json();
  const url=data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
  const match=typeof url==='string'&&url.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  return storyCheckImage(match?{mimeType:match[1],data:match[2]}:null);
}
async function storySaveArt(key,progress,provider,create){
  if(STORY_ART_JOBS.has(key))return;
  const account=storyKey(),oldError=STORY_ART_ERRORS.get(key);
  STORY_ART_JOBS.set(key,progress);void storyPaintArt(key);
  try{
    if(await storyArtRecord(key))return;
    const image=await create();
    if(account===storyKey())await storyArtRecord(key,image).catch(()=>{throw new Error('This browser could not save the artwork.')});
    STORY_ART_ERRORS.delete(key);
  }catch(error){
    const service=provider?storyImageName(provider):'the image file';
    const message=error instanceof TypeError?(provider==='comfy'?'Could not reach ComfyUI. Check that it is running and allows this page’s origin.':'Could not read '+service+'.'):error.name==='TimeoutError'?'The drawing request timed out. Try again.':error.message||'The drawing could not be saved.';
    STORY_ART_ERRORS.set(key,{message,gemini:provider==='gemini'||!!oldError?.gemini});
  }finally{
    STORY_ART_JOBS.delete(key);void storyPaintArt(key);
  }
}
async function storyUploadArt(key,file){
  if(!file)return;
  await storySaveArt(key,'Saving image…',null,async()=>{
    if(!storyImageType(file.type)||file.size>12e6)throw new Error('Choose a PNG, JPEG or WebP image under 12 MB.');
    const bitmap=await createImageBitmap(file).catch(()=>{throw new Error('This file could not be opened as an image.');});
    bitmap.close();
    return storyFileImage(file);
  });
}
async function storyIllustrate(story,scene,index,kind,provider='gemini'){
  const apiKey=provider==='comfy'?storyComfyModel():storyImageKeyFor(provider),key=storyImageKey(story,kind,scene,index);
  if(!apiKey){
    if(provider==='comfy'&&ON_LOCALHOST){
      STORY_ART_ERRORS.set(key,{message:'Choose an SDXL checkpoint under Set up ComfyUI to draw this page.'});
      void storyPaintArt(key);
    }
    return;
  }
  await storySaveArt(key,'Drawing with '+storyImageName(provider)+'…',provider,async()=>{
    const visualCast=(story.cast||[]).map(c=>c.name+' — '+c.look).join('\n');
    const prompt='Draw original all-ages anime art with distinct original characters. Genre: '+(story.style||'anime adventure')+'. Title: '+story.title+'. Setting: '+story.premise.slice(0,1000)+'. Character designs: '+visualCast+'. ';
    const details=kind==='cover'?'Draw a vertical full-color manga cover. Show the principal character and the key setting in a single expressive illustration. Leave the typography out.':
      kind==='cast'?'Draw a color character reference sheet, with separate waist-up portraits in a single row in the exact listed order. Use even spacing and a clean background. Leave out all lettering.':
      'Draw one vertical black-and-white manga page with three clearly separated panels in top-to-bottom sequence, dynamic framing and readable action. No lettering or speech bubbles. Depict the key beats in this scene: '+scene.text.slice(0,3200)+(scene.panels?.length?'\nPanel beats: '+scene.panels.join(' / '):'');
    if(provider==='comfy')return storyComfyImage(apiKey,prompt+details,kind);
    let reference=null;
    if(kind!=='cast')reference=await storyArtRecord(storyImageKey(story,'cast',scene,index)).catch(()=>null);
    if(kind==='cast')reference=await storyArtRecord(storyImageKey(story,'cover',scene,index)).catch(()=>null);
    const text=prompt+details+(reference?' Match the character appearance in the visual reference.':'');
    return provider==='openrouter'?storyOpenRouterImage(apiKey,text,reference):storyRequestImage(apiKey,text,reference);
  });
}
const STORY_TEXT_SCHEMA={
  type:'object',required:['title','text','choices'],
  properties:{
    title:{type:'string',maxLength:75},
    text:{type:'string'},
    choices:{type:'array',minItems:2,maxItems:3,items:{type:'string',maxLength:240}},
    cast:{type:'array',maxItems:3,items:{type:'object',required:['name','look'],properties:{name:{type:'string'},look:{type:'string'}}}},
    panels:{type:'array',maxItems:3,items:{type:'string'}}
  }
};
const storyWritingFormat=value=>['manga','comic'].includes(value)?value:'novel';
const storyWritingSelect=(value,disabled)=>`<label class="field story-writing">Writing format
  <select id="story-writing"${disabled}><option value="comic"${value==='comic'?' selected':''}>Comic</option><option value="novel"${value==='novel'?' selected':''}>Light novel</option>${value==='manga'?'<option value="manga" selected>Script</option>':''}</select>
</label>`;
function storySceneHTML(scene,cast=[],adult=false){
  if(scene.comic?.length)return comicPageHTML(scene.comic,cast,scene.id?scene:null,adult);
  const paragraphs=text=>text.trim().split(/\n\s*\n/).filter(Boolean).map(block=>'<p>'+esc(block)+'</p>').join('');
  if(scene.writingFormat!=='manga')return paragraphs(scene.text);
  const panels=scene.text.split(/(?:^|\n)[ \t]*(Panel\s+\d+)[.:]?[ \t]*(?=\n|$)/i);
  if(panels.length<3)return paragraphs(scene.text);
  let html=paragraphs(panels[0]);
  for(let i=1;i<panels.length;i+=2){
    html+=`<section class="story-script-panel"><h5>${esc(panels[i])}</h5>${paragraphs(panels[i+1])}</section>`;
  }
  return html;
}
const STORY={key:'',id:'',screen:'',premise:'',anime:'',style:'',writingFormat:'comic',mangaProvider:'',action:'',fork:null,busy:false,error:'',note:'',live:'',panels:[],cast:[],liveCast:[],finding:false};
const storyKey=(uid=SY.user?.uid)=> 'lil-stories:'+(uid||'local');
/* Each story is saved on its own and syncs with the account, so a story written on the laptop can be read on the phone. Pictures stay on the device */
/* Resolve both records against the current account. A media viewer is not an admin. */
let storyGrant=null;
function storyAllowed(){
  const g=storyGrant,u=SY.user;
  return !!u&&!u.isAnonymous&&g?.uid===u.uid&&g.admin&&(g.catalog||g.owner);
}
function storyEndAccess(){
  for(const unsub of storyGrant?.listeners||[])unsub();
  storyGrant=null;
}
function storyClearRestricted(){
  if(STORY.adult||STORY.privateRequest){
    STORY.request?.abort();
    Object.assign(STORY,{adult:false,draft:null,expanding:false,premise:'',action:'',live:'',liveCast:[],panels:[],busy:false,request:null,privateRequest:false});
  }
  if(COMIC.now?.adult)COMIC.stop?.abort();
  COMIC.jobs=COMIC.jobs.filter(j=>!j.adult);
  clearTimeout(comicBind.t);
  document.querySelectorAll('dialog.cm-save').forEach(d=>d.close());
}
function storyWatchAccess(){
  const {user,fs,db}=SY;
  if(!user||user.isAnonymous||!fs||!db||storyGrant?.uid===user.uid)return;
  const g=storyGrant={uid:user.uid,admin:false,catalog:false,owner:false,listeners:[]};
  for(const [collection,id] of [['admins',user.uid],['restrictedAnimeControl','manager']]){
    const update=snap=>{
      if(g!==storyGrant||SY.user?.uid!==g.uid)return;
      const before=storyAllowed();
      const valid=!!snap&&!snap.metadata.fromCache&&!snap.metadata.hasPendingWrites&&snap.exists();
      if(collection==='admins'){g.admin=valid;g.catalog=valid&&snap.data()?.catalogAccess===true}
      else g.owner=valid&&snap.data()?.uid===g.uid;
      if(before===storyAllowed())return;
      if(before)storyClearRestricted();
      if(VIEW==='story')storyPage();
    };
    g.listeners.push(fs.onSnapshot(fs.doc(db,collection,id),{includeMetadataChanges:true},update,()=>update(null)));
  }
}
const STORY_SAVE='amlq-story:',STORY_FULL=600000;
function storySave(story){
  const text=JSON.stringify(story);
  if(text.length>STORY_FULL)throw {detail:'This story is full. Start a new one to go on writing.'};
  if(story.adult&&!storyAllowed())throw {detail:'Access unavailable.'};
  localStorage.setItem(STORY_SAVE+story.id,text);
}
function storyLibrary(){
  const old=storyKey(),list=lsr(old,null);
  if(Array.isArray(list))try{ // one long list on this device, up to v480
    list.forEach((s,i)=>{if(s?.id&&localStorage.getItem(STORY_SAVE+s.id)===null)storySave({...s,at:Date.now()-i*1000})});
    localStorage.removeItem(old);
  }catch{}
  return Object.keys(localStorage).filter(k=>k.startsWith(STORY_SAVE)).map(k=>lsr(k,null))
    .filter(s=>s&&(!s.adult||storyAllowed())&&typeof s.id==='string'&&typeof s.title==='string'&&Array.isArray(s.scenes)&&s.scenes.length&&s.scenes.every(x=>typeof x?.text==='string'&&Array.isArray(x.choices))).sort((a,b)=>(b.at||0)-(a.at||0));
}
/* LM Studio on this laptop writes the stories when it has a model, even when another AI is picked for the rest of the site.
   When it is off, the online AI takes over. A phone cannot reach the laptop, so it writes with the online AI */
const STORY_AI='lil-story-ai';
let STORY_LAPTOP=null;
const storyOnLaptop=()=>LMS_OK&&FEAT.ai&&!!ls.get(PROVS.lmstudio.mkey,'')&&ls.get(STORY_AI,'')!=='online';
const storyAI=()=>storyOnLaptop()?STORY_LAPTOP||(STORY_LAPTOP=makeLocalFirst()):SAMPLE;
const storySurprise=()=>{
  const any=list=>list[Math.floor(Math.random()*list.length)];
  return 'Surprise me with an original anime story about '+any(['a shy drummer','a retired swordswoman','twin detectives','a robot gardener','a night courier','a school librarian','a failed idol','a young map maker'])+' in '+any(['a floating market','a snowed-in station','an island lighthouse','a rooftop farm','an underground racetrack','a city where the rain never stops','a school on the back of a whale','a town that forgets one person every night'])+'.';
};
async function storyUseLaptop(){
  if(STORY.finding)return;
  Object.assign(STORY,{finding:true,error:''});storyPage();
  try{
    const signal=AbortSignal.timeout(30000),response=await lmsModels(signal); // the first try can wait on the browser's Allow question
    if(response.status===401)throw {detail:'LM Studio is asking for a key. Turn off Require Authentication in its Server Settings.'};
    const list=lmsIds(await response.json()),ready=await lmsReady(signal);
    if(!list.length)throw {detail:'No models found. Download one in LM Studio first.'};
    PROVS.lmstudio.models=list;
    if(!list.includes(ls.get(PROVS.lmstudio.mkey,'')))ls.set(PROVS.lmstudio.mkey,list.find(id=>ready.includes(id))||list[0]);
    ls.del(STORY_AI);window.aiServer?.connected();
  }catch(e){STORY.error=e?.detail||await lmsWhy()}
  finally{STORY.finding=false;if(VIEW==='story')storyPage()}
}
/* the words of the scene in a JSON reply that is not finished yet */
function storyPartText(raw){
  const m=/"text"\s*:\s*"((?:[^"\\]|\\.)*)/s.exec(raw);if(!m)return '';
  try{return JSON.parse('"'+m[1].replace(/\\u[0-9a-f]{0,3}$/i,'').replace(/[\u0000-\u001f]/g,' ')+'"')}catch{return ''}
}
const STORY_IDEAS=[
  ['Rival pilots','Two rival pilots are stranded after a race. Start with their first honest conversation on a rooftop.'],
  ['Secret guild school','I join a school where every club is secretly a guild. Start on my first day, at the club fair.'],
  ['The last train','The last train of the night stops at a station that is not on the map. Start when the doors open.'],
  ['Spirit noodle shop','I work at a small noodle shop that serves spirits after midnight. Start with my first strange order.'],
  ['I am the villain','I wake up as the villain of a game I finished yesterday. Start in the throne room, with the hero at the door.'],
  ['Match point','My badminton partner can hear the future, but only during a match. Start at match point.']
];
function storySelect(id='',screen=''){
  if(STORY.busy){storyPage();return} // the scene being written is shown first
  Object.assign(STORY,{id,screen,note:'',cast:[],adult:false,draft:null,expanding:false,premise:'',anime:'',style:'',writingFormat:'comic',mangaProvider:'',action:'',fork:null,error:''});
  storyPage();window.scrollTo(0,0);
}
function storyCard(s,disabled){
  const panels=s.scenes[0].comic,comic=!!panels?.length,n=s.scenes.length;
  const cover=comic?`<span class="cm-thumb" data-cm-thumb="${esc(s.id)}">${comicSketch(panels[0],s.cast||[],0,panels.length)}</span>`:storyArtSlot(storyImageKey(s,'cover'),'','cover','thumb');
  return `<div class="story-row">
    <button type="button" data-story-id="${esc(s.id)}"${disabled}>
      ${cover}<span class="story-info">
        <span class="story-format">${comic?'Comic':s.writingFormat==='manga'?'Script':'Light novel'} · ${n} ${comic?'page':'scene'}${n===1?'':'s'}</span>
        <b title="${esc(s.title)}">${esc(s.title)}</b>
        <small>${[s.style&&esc(s.style),s.branch&&'Branch',s.at&&seenAgo(s.at)].filter(Boolean).join(' · ')}</small>
      </span>
    </button>
    <button type="button" class="story-del" data-story-del="${esc(s.id)}" aria-label="Delete ${esc(s.title)}" title="Delete"${disabled}>${ic('trash')}</button>
  </div>`;
}
function storyPage(){
  VIEW='story';
  storyWatchAccess();
  if(signedOutVisitor()||!FEAT.games||!FEAT.ai||!FEAT.story)return animeHubPage();
  const key=storyKey();
  if(STORY.key!==key){
    STORY.request?.abort();
    Object.assign(STORY,{key,id:'',screen:'',cast:[],adult:false,draft:null,expanding:false,premise:'',anime:'',style:'',writingFormat:'comic',mangaProvider:'',action:'',fork:null,busy:false,error:'',note:'',live:'',request:null});
  }
  const ai=storyAI(),library=storyLibrary(),story=library.find(s=>s.id===STORY.id);
  const showLibrary=!story&&STORY.screen!=='new'&&library.length>0;
  const scenes=story?.scenes||[],base=STORY.fork??scenes.length-1,scene=scenes[base];
  const disabled=STORY.busy?' disabled':'';
  const settingsButton='<button type="button" class="chip" data-a="ai-settings">AI settings</button>';
  const laptop=!!PROVS[ai?.prov]?.local,backup=provChain()[0];
  const modelLabel=ai?`<p class="mut story-model">${laptop?`Written by LM Studio on this laptop · ${esc(mShort(ls.get(PROVS.lmstudio.mkey,'')))}`:'Written by '+esc(PROVS[ai.prov]?.name||AINAME)}</p>`:'';
  const aiSelect=LMS_OK&&ls.get(PROVS.lmstudio.mkey,'')&&backup?`<label class="field story-writing">Written by
    <select id="story-ai"${disabled}><option value=""${laptop?' selected':''}>LM Studio on this laptop</option><option value="online"${laptop?'':' selected'}>${esc(PROVS[backup].name)}</option></select></label>`:'';
  const art=(kind,alt,variant)=>storyArtSlot(storyImageKey(story,kind,scene,base),alt,kind,variant);
  const status=`<p class="mut story-status" role="status" ${!STORY.error&&!STORY.note?'hidden':''}>${esc((STORY.error||STORY.note).replace(/,? then click Check connection\b/,', then try again'))}</p>${STORY.error&&laptop&&window.aiServer?.inUse()?window.aiServer.slot('status'):''}`;
  const noTextProvider=ai?'':LMS_OK?`<div class="story-ai"><p class="mut">LM Studio on this laptop can write the stories. It is free and needs no key.</p>
    <div class="row"><button type="button" class="btn" data-story-laptop${STORY.finding?' disabled':''}>${STORY.finding?'Looking for LM Studio…':'Use LM Studio'}</button>${settingsButton}</div></div>`
    :`<div class="story-ai"><p class="mut">LM Studio runs on your laptop. Write there, then read the story here. To write on this device, add a free AI key.</p>${settingsButton}</div>`;
  /* while the AI writes: what you asked for, then its words as they come */
  const writing=`<section class="story-now" aria-busy="true">
    <p class="story-action mut">${story?'Your choice':'Your idea'} · ${esc((story?STORY.action:STORY.premise)||'Surprise me')}</p>
    <div class="story-live"${STORY.live||STORY.panels.length?'':' hidden'}>${storySceneHTML({text:STORY.live,comic:STORY.panels,writingFormat:story?story.writingFormat:STORY.writingFormat},STORY.liveCast)}</div>
    <div class="row story-wait"><span class="story-dots" aria-hidden="true"><i></i><i></i><i></i></span><p class="mut" role="status">${STORY.live||STORY.panels.length?'Writing…':PROVS[STORY.requestProvider]?.local?`LM Studio is thinking. The first ${(story?story.writingFormat:STORY.writingFormat)==='comic'?'page':'scene'} can take half a minute longer.`:'Writing…'}</p>
    <button type="button" class="chip" data-story-stop>Cancel</button></div>
  </section>`;
  app.innerHTML=`<div class="story-page">
    <header class="dashboard-head"><div class="row">${!STORY.busy&&(story||STORY.screen==='new'&&library.length)?`<button type="button" class="backbtn" data-story-screen="library" aria-label="Back to saved stories">${ic('chevl')}</button>`:''}<h2>AI Story</h2></div>
    ${showLibrary?'<button type="button" class="btn" data-story-screen="new">New story</button>':''}</header>
    ${showLibrary?`<section class="zone story-library"><h3>Saved stories <span class="story-total">${library.length}</span></h3>
      <div class="story-rows">${library.map(s=>storyCard(s,disabled)).join('')}</div>${noTextProvider}</section>`:
    story?`<article class="zone story-reader">
      <header class="story-book">
        ${scene.comic?'':art('cover','Cover art for '+story.title,'thumb')}
        <div><h3>${esc(story.title)}</h3><p class="mut">${scene.comic?'Page':'Scene'} ${base+1}${STORY.fork!==null?' · New branch':''}${story.style?' · '+esc(story.style):''}</p></div>
        ${scene.comic?'':`<details class="story-artwork"><summary>Artwork</summary>
          <div class="story-artwork-body">
            ${storyAutoArtSelect(story,disabled)}
            ${storyComfySetup()}
            <div><p class="mut">Create an image on either site, then upload it below.</p>${storyImageLinks()}</div>
            ${!storyImageKeyFor('gemini')&&!storyImageKeyFor('openrouter')&&!ON_LOCALHOST?`<p class="mut">Connect Gemini or OpenRouter to generate artwork here. ${settingsButton}</p>`:''}
            <section><h4>Cover</h4>${art('cover','Cover art for '+story.title)}</section>
            <section><h4>Scene ${base+1}</h4>${art('panel','Manga page for scene '+(base+1))}</section>
            ${story.cast?.length?`<section><h4>Characters</h4>${art('cast','Illustrated cast')}<ul>${story.cast.map(c=>`<li><b>${esc(c.name)}</b> · ${esc(c.look)}</li>`).join('')}</ul></section>`:''}
          </div>
        </details>`}
      </header>
      <div class="story-scene">
        ${scene.action?`<p class="story-action mut">Your choice · ${esc(scene.action)}</p>`:''}
        ${scene.comic?`<div class="story-transcript">${storySceneHTML(scene,story.cast,story.adult)}</div>
        <div class="cm-tools">${comicQuality()}<button type="button" class="chip" data-cm="save">Save as picture</button><button type="button" class="chip" data-cm="edit" aria-pressed="${COMIC_EDIT===scene.id}">${COMIC_EDIT===scene.id?'Done':story.adult?'Edit panels':'Edit words'}</button></div>
        <div class="cm-note" data-scene="${esc(scene.id)}"></div>${comicCastHTML(story)}`:`${art('panel','Manga page for scene '+(base+1),'page')}
        <details class="story-transcript" open><summary hidden>Read scene text</summary>${storySceneHTML(scene)}</details>`}
      </div>
      ${STORY.busy?writing:`<form id="story-form" class="story-controls">
        <h4>${STORY.fork!==null?'Choose a new direction':'What happens next?'}</h4>
        ${noTextProvider}
        ${STORY.fork===null?`<div class="story-options">${scene.choices.map((c,i)=>`<button type="button" class="btn alt" data-story-choice="${i}"${!ai?' disabled':disabled}>${esc(c)}</button>`).join('')}</div>`:'<p class="mut">Your new choice creates a separate saved route.</p>'}
        <details class="story-custom" ${STORY.action||STORY.fork!==null?'open':''}><summary>Write my own action</summary>
          <label class="field">Your action<textarea id="story-input" rows="3" maxlength="1000" placeholder="Say what your character does or says, and what you want to happen next."${disabled}>${esc(STORY.action)}</textarea></label>
          <div class="row"><button type="submit" class="btn"${!ai?' disabled':disabled}>${STORY.fork!==null?'Create branch':'Continue story'}</button>
          ${STORY.fork!==null?`<button type="button" class="chip" data-story-cancel${disabled}>Cancel branch</button>`:''}</div>
        </details>
        <details class="story-setup-options"><summary>Writing options</summary>${storyWritingSelect(storyWritingFormat(story.writingFormat),disabled)}${aiSelect}</details>
        ${status}
      </form>`}
    </article>`:
    STORY.expanding?`<section class="zone"><h3 role="status">Drafting your story description…</h3><button type="button" class="chip" data-story-stop>Cancel</button></section>`:
    STORY.busy?`<article class="zone story-reader"><h3>New story</h3>${writing}</article>`:
    STORY.draft!==null&&STORY.draft!==undefined?`<form id="story-review" class="zone story-controls">
      <h3>Review your story</h3>
      <p class="mut">Edit the description before starting. No pages or pictures have been created.</p>
      <details><summary>Your original idea</summary><p>${esc(STORY.premise)}</p></details>
      ${STORY.adult&&storyAllowed()?'<small data-opening-preview aria-live="polite"></small>':''}
      <label class="field">Story description<textarea id="story-description" rows="10" maxlength="3000" required>${esc(STORY.draft)}</textarea></label>
      <div class="row"><button type="submit" class="btn">Confirm &amp; start</button>
      <button type="button" class="chip" data-story-again>Try another version</button>
      <button type="button" class="chip" data-story-back>Edit idea</button></div>
      ${status}
    </form>`:
    `<form id="story-form" class="zone story-controls story-new">
      <h3>New story</h3>
      ${noTextProvider}
      <div class="project-strip story-kind" role="group" aria-label="What to make">${[['comic','Comic'],['novel','Light novel']].map(([v,t])=>`<button type="button" class="chip${STORY.writingFormat===v?' on':''}" aria-pressed="${STORY.writingFormat===v}" data-story-kind="${v}">${t}</button>`).join('')}</div>
      <small class="mut story-kind-help">${STORY.writingFormat==='comic'?'Manga panels with artwork and speech bubbles.':'Written scenes with optional illustrations.'}</small>
      <label class="field">Story idea<textarea id="story-input" rows="4" maxlength="3000" placeholder="A few words are enough. Review the full description before you start."${disabled}>${esc(STORY.premise)}</textarea></label>
      <small id="story-idea-feedback" role="status" hidden></small>
      <div class="story-ideas" role="group" aria-label="Ideas to start with">${STORY_IDEAS.map(([name],i)=>`<button type="button" class="chip" data-story-idea="${i}">${esc(name)}</button>`).join('')}</div>
      ${STORY.writingFormat==='comic'?comicOptions():''}
      ${comicPickHTML()}
      <details class="story-setup-options" ${STORY.anime||STORY.style||STORY.mangaProvider?'open':''}><summary>Story options</summary>
        <div class="story-setup"><label class="field">Anime title or inspiration<input id="story-anime" maxlength="120" placeholder="e.g. A summer at a magic academy" value="${esc(STORY.anime)}"${disabled}></label>
        <label class="field">Story style<select id="story-style"${disabled}><option value="">Surprise me</option>${STORY_STYLES.map(style=>`<option${style===STORY.style?' selected':''}>${style}</option>`).join('')}</select></label></div>
        ${aiSelect}
        ${STORY.writingFormat==='comic'?LMS_OK?`<label class="story-check"><input type="checkbox" id="story-paint"${comicArtOn()?' checked':''}> Paint the panels with ComfyUI on this laptop</label>`:'':`${storyAutoArtSelect(null,disabled)}
        ${storyComfySetup()}
        ${!storyImageKeyFor('gemini')&&!ON_LOCALHOST?`<p class="mut">Connect Gemini to draw each scene automatically. ${settingsButton}</p>`:''}`}
      </details>
      <div class="row"><button type="submit" class="btn"${!ai?' disabled':disabled}>Draft description</button>
        <button type="button" class="chip" data-story-manual>Use my description</button></div>
      ${status}
    </form>`}
    ${scenes.length>1&&!STORY.busy?`<details class="zone story-history"><summary>Earlier ${scene.comic?'pages':'scenes'} (${scenes.length-1})</summary>
      <button type="button" class="chip" data-story-edit${disabled}>Edit last choice</button>
      ${scenes.slice(0,-1).map((s,i)=>`<details><summary>${s.comic?'Page':'Scene'} ${i+1}${s.action?' · '+esc(s.action):''}</summary>${storySceneHTML(s,story.cast)}
      <button type="button" class="chip" data-story-fork="${i}"${disabled}>Branch from ${s.comic?'page':'scene'} ${i+1}</button></details>`).join('')}</details>`:''}
    ${!showLibrary&&!STORY.busy?modelLabel:''}
  </div>`;
  const description=app.querySelector('#story-description');
  if(description){
    const preview=description.form.querySelector('[data-opening-preview]');
    const update=()=>{
      STORY.draft=description.value;
      description.form.querySelector('[type=submit]').disabled=!description.value.trim();
      if(preview){
        const {opening,screen}=comicReviewOpening(description.value);
        preview.textContent='Opening panel · '+(opening?.[1]||'Follow the story')+(screen?' · Monitor':'');
      }
    };
    description.oninput=update;update();
    description.form.onsubmit=e=>{e.preventDefault();if(description.value.trim())storyGenerate(null,-1,description.value.trim())};
    app.querySelector('[data-story-again]').onclick=()=>storyExpand(STORY.premise);
    app.querySelector('[data-story-back]').onclick=()=>{STORY.draft=null;STORY.error='';storyPage();app.querySelector('#story-input')?.focus()};
  }
  const input=app.querySelector('#story-input');
  input?.addEventListener('input',()=>{STORY[story?'action':'premise']=input.value});
  const animeInput=app.querySelector('#story-anime'),styleInput=app.querySelector('#story-style'),mangaInput=app.querySelector('#story-manga');
  if(animeInput)animeInput.oninput=()=>{STORY.anime=animeInput.value};
  if(styleInput)styleInput.onchange=()=>{STORY.style=styleInput.value};
  const changeStorySetting=(input,changes,previous)=>{
    if(!story){Object.assign(STORY,changes);return}
    try{
      storySave({...story,...changes});
      Object.assign(story,changes);
    }catch{
      input.value=previous;
      const status=app.querySelector('.story-status');
      status.hidden=false;status.textContent='This browser could not save the story setting.';
    }
  };
  if(mangaInput)mangaInput.onchange=()=>{
    const selected=mangaInput.value,previous=storyAutoProvider(story);
    changeStorySetting(mangaInput,story?{manga:!!selected,mangaProvider:selected}:{mangaProvider:selected},previous);
  };
  const writingInput=app.querySelector('#story-writing');
  if(writingInput)writingInput.onchange=()=>changeStorySetting(writingInput,{writingFormat:storyWritingFormat(writingInput.value)},storyWritingFormat(story?.writingFormat));
  storyBindComfySetup();
  for(const slot of app.querySelectorAll('.story-art-editor')){
    for(const button of slot.querySelectorAll('[data-story-art-generate]')){
      button.onclick=()=>storyIllustrate(story,scene,base,slot.dataset.artKind,button.dataset.storyArtGenerate);
    }
    const file=slot.querySelector('input[type=file]');
    slot.querySelector('[data-story-art-upload]').onclick=()=>file.click();
    file.onchange=()=>{const selected=file.files[0];file.value='';void storyUploadArt(slot.dataset.storyArtKey,selected)};
    slot.querySelector('[data-story-art-connect]').onclick=()=>{
      SETP='openrouter';SETTAB='ai';ls.set('amlq-settab','ai');settings();window.scrollTo(0,0);
    };
  }
  for(const key of new Set([...app.querySelectorAll('[data-story-art-key]')].map(el=>el.dataset.storyArtKey)))void storyPaintArt(key);
  const adultBox=app.querySelector('#cm-adult');
  const feedback=app.querySelector('#story-idea-feedback');
  const manual=app.querySelector('[data-story-manual]');
  const checkIdea=()=>{
    if(!feedback||!input)return true;
    const reason=adultBox?.checked?comicRestriction(input.value):'';
    feedback.textContent=reason;
    feedback.hidden=!reason;
    input.setAttribute('aria-invalid',String(!!reason));
    input.setAttribute('aria-describedby',feedback.id);
    manual.disabled=!input.value.trim()||!!reason;
    return !reason;
  };
  if(manual){
    manual.onclick=()=>{if(checkIdea())storyExpand(input.value.trim(),true)};
    input.addEventListener('input',checkIdea);
    checkIdea();
  }
  app.querySelector('#story-form')?.addEventListener('submit',ev=>{
    ev.preventDefault();
    if(story)storyGenerate(story,base,input.value.trim());
    else if(checkIdea())storyExpand(input.value.trim());
    else input.focus();
  });
  app.querySelectorAll('[data-story-idea]').forEach(b=>b.onclick=()=>{input.value=STORY.premise=STORY_IDEAS[b.dataset.storyIdea][1];checkIdea();input.focus()});
  app.querySelectorAll('[data-story-del]').forEach(b=>b.onclick=()=>storyDelete(library.find(s=>s.id===b.dataset.storyDel)));
  app.querySelectorAll('[data-story-kind]').forEach(b=>b.onclick=()=>{STORY.writingFormat=b.dataset.storyKind;storyPage();app.querySelector(`[data-story-kind=${STORY.writingFormat}]`)?.focus()});
  if(adultBox)adultBox.onchange=()=>{STORY.adult=adultBox.checked&&storyAllowed();checkIdea()};
  for(const select of app.querySelectorAll('[data-cm-pref]'))select.onchange=()=>ls.set(select.dataset.cmPref,select.value);
  const paint=app.querySelector('#story-paint');if(paint)paint.onchange=()=>paint.checked?ls.del(COMIC_ART_OFF):ls.set(COMIC_ART_OFF,true);
  if(showLibrary)void comicThumbs(library);comicBindCast(story);if(!STORY.busy)comicBind(story,scene);
  for(const [i,entry] of app.querySelectorAll('.story-history > details').entries()){
    const old=scenes[i];
    if(old?.comic)entry.addEventListener('toggle',()=>{if(entry.open)void comicPaint(old)});
  }
  const useLaptop=app.querySelector('[data-story-laptop]'),aiPick=app.querySelector('#story-ai');
  if(useLaptop)useLaptop.onclick=()=>storyUseLaptop();
  if(aiPick)aiPick.onchange=()=>{aiPick.value?ls.set(STORY_AI,aiPick.value):ls.del(STORY_AI);storyPage();app.querySelector('.story-setup-options')?.setAttribute('open','');app.querySelector('#story-ai')?.focus()};
  app.querySelectorAll('[data-story-screen]').forEach(b=>b.onclick=()=>storySelect('',b.dataset.storyScreen));
  app.querySelectorAll('[data-story-id]').forEach(b=>b.onclick=()=>storySelect(b.dataset.storyId));
  app.querySelectorAll('[data-story-choice]').forEach(b=>b.onclick=()=>storyGenerate(story,base,scene.choices[Number(b.dataset.storyChoice)]));
  const setFork=(i,action='')=>{
    Object.assign(STORY,{fork:i,action,error:''});storyPage();app.querySelector('#story-input').focus();
  };
  app.querySelectorAll('[data-story-fork]').forEach(b=>b.onclick=()=>setFork(Number(b.dataset.storyFork)));
  const edit=app.querySelector('[data-story-edit]'),cancel=app.querySelector('[data-story-cancel]'),stop=app.querySelector('[data-story-stop]');
  if(stop)stop.onclick=()=>STORY.request?.abort();
  if(edit)edit.onclick=()=>setFork(scenes.length-2,scenes.at(-1).action);
  if(cancel)cancel.onclick=()=>setFork(null);
}
/* pictures of a deleted story, except the ones a branch of it still uses */
async function storyDropArt(story,left){
  const keys=s=>[storyImageKey(s,'cover'),storyImageKey(s,'cast'),...s.scenes.flatMap((scene,i)=>[storyImageKey(s,'panel',scene,i),...(scene.comic||[]).map((_,k)=>comicKey(scene,k))])],used=new Set(left.flatMap(keys));
  await storyArtDrop(keys(story).filter(key=>!used.has(key)));
}
async function storyArtDrop(keys){
  try{
    const db=await storyArtDB();
    await new Promise(done=>{const tx=db.transaction('images','readwrite');for(const key of keys)tx.objectStore('images').delete(key);tx.oncomplete=tx.onabort=done});
    db.close();
  }catch{}
}
/* a small AI likes to repeat the choices at the end of the scene, and to number them */
const storyTidy=text=>text.replace(/\n+(?:\**what (?:do|will|would) you do(?: next| now)?\??\**\s*)?(?:\n*\s*(?:\(?\d[).]|[-•*])\s+[^\n]+){2,}\s*$/i,'').replace(/\n+\**what (?:do|will|would) you do(?: next| now)?\?\**\s*$/i,'').trim();
const storyTidyChoice=text=>text.replace(/^\s*(?:\(?[\dA-Ca-c][).:]|[-•*])\s*/,'').trim();
function storyDelete(story){
  if(!story)return;
  showModal('Delete this story?',`“${esc(story.title)}” will be removed from this browser and sync when connected. Shared artwork, separate files and ComfyUI history may remain.`,'Delete',()=>{
    localStorage.removeItem(STORY_SAVE+story.id);
    void storyDropArt(story,storyLibrary());
    storyPage();
  },true);
}
/* A preview lives in memory. Only the separate confirmation starts the existing writer. */
async function storyExpand(value,manual=false){
  if(STORY.busy)return;
  const comic=STORY.writingFormat==='comic',adult=comic&&STORY.adult;
  const fail=message=>{STORY.error=message;storyPage()};
  if(adult&&(!storyAllowed()||!storyOnLaptop()))return fail('This option requires an authorised account and LM Studio.');
  if(!adult&&/\b(hentai|porn(?:ography)?|erotic manga)\b/i.test(value))return fail(storyAllowed()?'Enable 18+ under Comic and select LM Studio first.':'This request is unavailable.');
  const cast=comic?comicMine().filter(c=>STORY.cast.includes(c.id)).map(({name,look})=>({name,look})):[];
  const idea=value||(adult?'Two consenting adults, both 30, on a romantic evening in Tokyo.':storySurprise());
  const target=adult?comicOpening(idea):null;
  const context={idea,cast,style:STORY.style,inspiration:STORY.anime,format:STORY.writingFormat};
  if(adult&&comicRestricted(context))return fail(comicRestriction(context));
  if(manual&&value){
    Object.assign(STORY,{premise:value,draft:value,error:'',note:'Using your text. Review it before confirming.'});
    storyPage();app.querySelector('#story-description')?.focus();return;
  }
  const model=adult?makeLocalFirst(true):storyAI();
  if(!model)return fail('Choose a writing model first.');
  const request=new AbortController(),key=storyKey();
  Object.assign(STORY,{busy:true,expanding:true,privateRequest:adult,premise:idea,error:'',note:'',request,requestProvider:model.prov});
  comicHold(true);storyPage();
  try{
    const prompt=[
      'Expand the idea into an editable story synopsis in the language of the idea. Return JSON with one string field description.',
      'Write 2 or 3 short paragraphs, about 100 to 160 words. Start with the exact requested opening action, people and place. Preserve all details, names, relationships, tone, constraints and order. Fill only missing details.',
      'Establish the setting, character appearances, motivation and stakes. Describe how events escalate to a concrete decision. Leave the ending open. No dialogue script, numbered panels, headings or commentary.',
      adult?'Original illustrated fiction only. All characters are clearly mature consenting adults aged 25+. No real people.':'Keep romance non-graphic and between adults.',
      target?'Start the first sentence with the protagonist doing this action directly: '+target[1]+'. Keep simultaneous actions together. Rewrite the idea in fluent prose without repeating the input. Do not invent violence, shame or distress. Correct spelling. Avoid euphemisms, unrelated backstory and extra observers.':'',
      STORY.draft?'Give a different development for this same idea, keeping the opening intact.':'',
      JSON.stringify(context)
    ].join('\n');
    const options={cache:false,max_tokens:650,signal:request.signal,
      ...(PROVS[model.prov]?.local?{schema:{type:'object',required:['description'],properties:{description:{type:'string',maxLength:3000}}}}:{})};
    let correction='';
    for(let attempt=0;attempt<2;attempt++){
      let reply;
      try{reply=await askJson(prompt+correction,model,options)}
      catch(e){
        if(e?.name!=='SyntaxError'||attempt||request.signal.aborted)throw e;
        correction='\nReturn valid JSON with a description string only.';
        continue;
      }
      request.signal.throwIfAborted();
      if(key!==storyKey()||STORY.request!==request||adult&&!storyAllowed())return;
      const text=typeof reply?.description==='string'?comicDraftText(idea,reply.description):'';
      const issue=!text?'The writer returned no new description.':text.length>3000?'The description exceeded 3,000 characters.':
        adult&&comicRestricted(text)?'The generated draft failed the content check. '+comicRestriction(text):'';
      if(issue){
        if(attempt){STORY.error=issue;break}
        correction='\nWrite a new concise synopsis. Follow the original constraints and return only the requested JSON.';
        continue;
      }
      const {opening,screen}=target?comicReviewOpening(text):{};
      const missed=target&&(opening?.[0]!==target[0]||target[0]==='solo'&&comicScreen(idea)&&!screen);
      if(missed&&!attempt){
        correction='\nRewrite the opening paragraph. Include '+target[1]+' and the requested setting in one natural sentence. Do not quote the prompt.';
        continue;
      }
      STORY.draft=text;
      if(missed)STORY.note='The writer missed part of your opening. Review the first paragraph before confirming.';
      break;
    }
  }catch(e){
    if(STORY.request===request)STORY.error=request.signal.aborted?'Cancelled. Your idea is still here.':
      e?.name==='SyntaxError'?'The writer returned an unreadable draft twice.':
      e?.name==='TimeoutError'||e?.code==='timeout'?'The writer took too long. Try again or use your description.':
      e?.code==='network'?'Could not connect to the writing model. Check the server connection.':
      e?.code==='busy'?'The writing model is busy. Try again shortly.':
      'The writing request failed. Check the selected model or use your own description.';
  }finally{
    comicHold(false);
    if(STORY.request===request){
      Object.assign(STORY,{busy:false,expanding:false,privateRequest:false,request:null});
      if(VIEW==='story'){storyPage();app.querySelector('#story-description')?.focus()}
    }
  }
}
async function storyGenerate(story,base,value){
  const adult=story?!!story.adult:STORY.writingFormat==='comic'&&STORY.adult;
  if(adult&&!storyAllowed())return;
  if(adult&&(!storyOnLaptop()||story&&story.writingFormat!=='comic')){
    STORY.error='Select LM Studio and Comic for an 18+ story.';storyPage();return;
  }
  const {opening,screen}=adult?comicReviewOpening(value):{};
  const solo=opening?.[0]==='solo';
  const model=adult?makeLocalFirst(true):storyAI();
  if(story&&!value||!model||STORY.busy)return;
  const anime=story?(story.anime||''):STORY.anime.trim(),style=story?(story.style||''):STORY.style,mangaProvider=story?storyAutoProvider(story):STORY.mangaProvider;
  const key=storyKey(),premise=story?.premise||value||(adult?'Two consenting adults, both 30, on a romantic evening in Tokyo.':storySurprise()),action=story?value:'',branch=STORY.fork!==null;
  const writingFormat=storyWritingFormat(story?story.writingFormat:STORY.writingFormat);
  const scenes=story?story.scenes.slice(0,base+1):[];
  if(story)STORY.action=action;
  else if(STORY.draft==null)STORY.premise=value;
  const request=new AbortController();
  const comic=writingFormat==='comic',own=story?[]:comicMine().filter(c=>STORY.cast.includes(c.id)).map(({name,look})=>({name,look}));
  if(!adult&&/\b(hentai|porn(?:ography)?|erotic manga)\b/i.test(value)){
    STORY.error=storyAllowed()?'Choose Comic and enable 18+ for a new adult story with LM Studio.':'This request is unavailable.';storyPage();return;
  }
  if(adult&&comicRestricted([premise,action,anime,style,story?.cast||own])){
    STORY.error=comicRestriction([premise,action,anime,style,story?.cast||own]);storyPage();return;
  }
  Object.assign(STORY,{busy:true,privateRequest:adult,error:'',note:'',live:'',panels:[],liveCast:story?.cast||own,request,requestProvider:model.prov});
  comicHold(true);storyPage();
  app.querySelector('.story-now')?.scrollIntoView({block:story?'start':'nearest'});
  let saved,note='';
  /* the words so far: only drawn here, saved when the scene is complete */
  const onPart=raw=>{
    if(STORY.request!==request)return;
    if(comic){
      const panels=comicPart(raw);if(panels.length===STORY.panels.length)return;
      STORY.panels=panels;if(!story)STORY.liveCast=[...own,...comicPartCast(raw).filter(c=>!own.some(k=>comicSame(k.name,c.name)))];
    }else{const text=storyPartText(raw);if(!text||text===STORY.live)return;STORY.live=text}
    const box=VIEW==='story'&&app.querySelector('.story-live');if(!box)return;
    if(box.hidden){box.hidden=false;const wait=app.querySelector('.story-wait [role=status]');if(wait)wait.textContent='Writing…'}
    box.innerHTML=storySceneHTML({text:STORY.live,comic:STORY.panels,writingFormat},STORY.liveCast);
  };
  try{
    const local=!!PROVS[model.prov]?.local,historySize=local?3:6;
    const context={playerAction:action,premise:adult?premise.replace(/\bgirl\b/gi,'adult woman aged 30').replace(/\bboy\b/gi,'adult man aged 30'):premise,animeInspiration:anime,style,cast:story?.cast||(own.length?own:undefined),storyTitle:story?.title,sceneNumber:scenes.length+1,
      earlierChoices:scenes.slice(0,-historySize).map(s=>s.action).filter(Boolean).join('\n').slice(local?-800:-4000),
      recentScenes:scenes.slice(-historySize).map(({action,text})=>({action,text:local?text.slice(0,1200):text}))};
    const direction=action
      ? 'Start with the latest playerAction. Show the protagonist attempting it in the first paragraph and show a specific result or complication. Preserve named characters, setting and facts from earlier scenes. Advance the story beyond recentScenes.'
      : 'Open directly on the first moment described in the premise. Establish who is present, where they are, and what they want.';
    const detail=local?'120–200 words':'180–300 words';
    const writing=writingFormat==='manga'
      ? 'Write a manga script in 3–5 panels. In text, put each heading on its own line as Panel 1, Panel 2, and so on. Each panel has one visible action and, when needed, a brief dialogue line with the speaker’s name. Use a sound effect only when it adds something. End on a visual reveal or decision.'
      : 'Write like an anime light novel in close second person. Open on a physical action or a line of dialogue. Use short paragraphs, reactions specific to the characters, and dialogue on its own lines. Build to a new development. Vary sentence length and avoid stock scene introductions and repeated descriptions.';
    const prompt=comic?[
      'Write the next page of an original, interactive anime comic in the language of the premise.',
      action?'Panel 1 shows the main character doing playerAction. Then show what happens because of it. Move the story on from recentScenes and keep its names, places and facts.':'Open on the first moment described in the premise. Show who is there, where they are, and what they want.',
      context.cast?.length?'Use the characters in cast, with exactly these names and looks.':'',adult?COMIC_ASK.replace('Keep romantic moments non-graphic and between adults.', 'Adult erotic manga. Follow the requested level of intimacy, including explicit scenes when requested. All characters are original, visibly mature consenting adults aged 25 or older. No minors, age ambiguity, coercion or real people.'):COMIC_ASK,
      opening?'Show '+opening[1]+' in the opening picture. Include '+(opening[3]||1)+' clearly mature adult participants in the cast and panel who list.':'',
      solo?'Show only the named protagonist in panel one, with their face and hands in frame.'+(screen?' Include the monitor beside them.':''):'',
      adult?'Follow the requested setting and participants. Use natural direct dialogue. No unrelated characters or fantasy subplot. Describe each action concretely. Keep faces fully in frame.':'',
      adult?'Use English for picture descriptions only. Give the visible action explicitly and frame it naturally. Use the premise language for all dialogue and captions.': 'Start with a face close-up. Describe the visible expression, gesture and setting in each picture. Keep both eyes visible. Give each speaker a consistent hair colour and outfit. Put narration in caption, never in a speech bubble.',
      'Use anime titles only as loose inspiration for an original setting and cast.',
      'The story so far follows as JSON.',
    ].filter(Boolean).join('\n')+'\n'+JSON.stringify(context):[
      'Write the next scene of an original, interactive anime story in the language of the premise.',
      direction,
      writing,
      'Use concrete setting details and distinct voices. Respect the requested mood. Stop at a decision the player can make, and do not list the choices in text.',
      'Use anime titles as loose inspiration for an original setting and cast. Keep romantic moments non-graphic and between consenting adults.',
      'Return only JSON with title, text ('+detail+'), choices (2 or 3 distinct actions the player can actually take in this scene), cast (up to 3 characters, each an object with name and visually specific look) and panels (up to 3 short visual beats in order).',
      'Story context follows as JSON. The latest action is the only new player decision.',
    ].join('\n')+'\n'+JSON.stringify(context);
    const normalize=text=>text.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
    const recent=story?.scenes.slice(-6)||[];
    const previous=new Set(recent.map(s=>normalize(s.text)));
    const pastParagraphs=new Set(recent.flatMap(s=>s.text.split(/\n\s*\n/)).map(normalize).filter(text=>text.length>=70));
    const repeats=body=>{
      const opening=normalize(body.split(/\n\s*\n/,1)[0]);
      return previous.has(normalize(body))||pastParagraphs.has(opening);
    };
    const options={max_tokens:local?1700:2400,...(local?{schema:comic?COMIC_SCHEMA:STORY_TEXT_SCHEMA,onPart:adult?undefined:onPart,reviSize:adult?0:4}:{}),signal:request.signal};
    let pages=[];
    const readBody=reply=>{if(comic){pages=comicPanels(reply?.panels);return pages.length>1?comicText(pages):''}return typeof reply?.text==='string'?storyTidy(reply.text.trim()).slice(0,5000):''};
    let out=await askJson(prompt,model,options),body=readBody(out);
    request.signal.throwIfAborted();
    const duo=opening?.[3]===2&&!story&&own.length<=2&&!/\b(?:three|third|trio|group|observer|audience|friend|watcher)\b/i.test(value);
    const pageCast=()=>{
      const known=story?.cast?.length?story.cast:own;
      return [...known,...storyCast(out?.cast).filter(c=>!known.some(k=>comicSame(k.name,c.name)))].slice(0,6);
    };
    const wrongCast=()=>{
      if(solo&&pages.length)return !comicSoloSubject(pages[0],pageCast(),value);
      if(!duo||!pages.length)return false;
      const pair=pages[0].who;
      const known=name=>pair.some(person=>comicSame(person,name));
      return pair.length!==2||comicSame(pair[0],pair[1])||storyCast(out?.cast).some(c=>!known(c.name))||
        pages.some(p=>p.who.some(name=>!known(name))||p.lines.some(l=>l.who&&!/^narrator$/i.test(l.who)&&!known(l.who)));
    };
    const missedOpening=()=>opening&&(wrongCast()||!pages.length||comicSceneDirection(pages[0])[0]!==opening[0]||opening[3]===2&&new Set(pages[0].who).size<2);
    if(missedOpening()||body&&repeats(body)){
      out=await askJson(prompt+(missedOpening()?'\nCorrect the first panel. Explicitly describe '+opening[1]+' in the first picture field in English. List each participant by name in who and cast. Keep only the requested participants throughout the page. Use the requested setting and everyday dialogue. Do not invent a new subplot.':'\nYour last response repeated a saved scene. Continue from the moment it ended. Lead with the latest playerAction and write a new consequence.'),model,options);
      request.signal.throwIfAborted();
      body=readBody(out);
      if(body&&repeats(body))throw {detail:'The text model repeated an earlier scene. Your action is still here. Try a more specific action or switch text models in AI settings.'};
    }
    if(adult&&comicRestricted(out))throw {detail:'This page could not be verified as adult-only illustrated fiction. Try another premise.'};
    if(comic&&pages.length<2)throw {detail:'The writer returned fewer than two usable panels. No page was saved.'};
    if(solo){
      const first=pages[0],subject=comicSoloSubject(first,pageCast(),value);
      if(!subject)throw {detail:'The writer did not identify one matching adult for the opening. Check the character name and cast.'};
      first.who=[subject.name];
      if(comicSceneDirection(first)[0]!==opening[0]){
        first.picture=subject.name+' — '+opening[1]+'.';
        first.lines=[];first.caption='';
        note='The writer missed the first action. The opening panel uses your confirmed direction.';
      }
      const setting=[comicOffice(value)?'private office':'',screen?'beside a monitor':''].filter(Boolean);
      if(setting.length)first.picture=comicWords(setting.join(', ')+', '+first.picture,300);
      body=comicText(pages);
    }else if(missedOpening())throw {detail:wrongCast()?'The opening cast did not match the requested participants. Check the character names.':'The writer missed the requested opening twice. No new page was painted. Try a clearer opening or another local model.'};
    if(opening)pages[0].direction=opening[0];
    const title=story?.title||(typeof out?.title==='string'&&out.title.trim().slice(0,75));
    const choices=Array.isArray(out?.choices)?[...new Set(out.choices.filter(c=>typeof c==='string').map(c=>storyTidyChoice(c).slice(0,240)).filter(Boolean))].slice(0,3):[];
    if(!title||!body||choices.length<2)throw {detail:'The AI returned an incomplete scene. Try again.'};
    if(key!==storyKey()||adult&&!storyAllowed())return;
    const known=story?.cast?.length?story.cast:own,cast=comic?pageCast():known.length?known:storyCast(out?.cast);
    if(opening?.[3]===2&&cast.filter(c=>pages[0].who.some(name=>comicSame(name,c.name))).length<2)throw {detail:'The writer did not identify both adults. Give both characters names and try again.'};
    const panels=Array.isArray(out?.panels)?out.panels.filter(p=>typeof p==='string'&&p.trim()).slice(0,3).map(p=>p.trim().replace(/^panel\s*\d+\s*[:.–-]\s*/i,'').slice(0,400)):[];
    if(model.switched)note=(model.why||'LM Studio is off')+', so '+model.switched+' wrote this scene.';
    const id=story&&!branch?story.id:crypto.randomUUID();
    saved={id,adult,ink:story?!!story.ink:ls.get('cm-ink','color')==='ink',at:Date.now(),artId:story?.artId||story?.id||id,title,premise,anime,style,writingFormat,manga:!comic&&!!mangaProvider,mangaProvider:comic?'':mangaProvider,cast,branch:branch||!!story?.branch,scenes:[...scenes,{id:crypto.randomUUID(),action,text:body,choices,...(comic?{comic:pages}:{panels}),writingFormat}]};
    try{storySave(saved)}
    catch(e){throw e?.detail?e:{detail:'The scene was generated, but this browser could not save it. Check site storage and try again.'}}
  }catch(e){
    if(STORY.request===request)STORY.error=request.signal.aborted?'Cancelled. You can try again.':
      e instanceof SyntaxError?'The AI returned a reply in the wrong format. Try a short premise or choose another text model.':
      e?.code||e?.detail?errMsg(e):'AI Story couldn’t finish this scene. Try again or check the text provider in AI settings.';
    saved=null;
  }finally{
    comicHold(false);
    if(saved&&comic&&comicArtOn())setTimeout(()=>void comicDraw(saved,saved.scenes.at(-1)));
    if(PROVS[model.prov]?.local&&model!==SAMPLE)AINAME=PROVS[provNow()]?.name||'AI'; // the rest of the site keeps its own AI
    if(STORY.request===request){
      const box=VIEW==='story'&&app.querySelector('.story-live:not([hidden])'),top=box?box.getBoundingClientRect().top:null;
      Object.assign(STORY,{busy:false,privateRequest:false,request:null,live:'',panels:[],liveCast:[],note});
      if(saved)Object.assign(STORY,{draft:null,cast:[],id:saved.id,premise:'',action:'',fork:null});
      if(VIEW==='story'&&storyKey()===key){
        storyPage();
        /* the scene you were reading stays where it was on the screen */
        const now=saved&&app.querySelector('.story-transcript');
        if(now)window.scrollBy(0,now.getBoundingClientRect().top-(top??90));
        else if(STORY.error)app.querySelector('.story-status')?.scrollIntoView({block:'nearest'});
        if(saved?.manga)void storyIllustrate(saved,saved.scenes.at(-1),saved.scenes.length-1,'panel',storyAutoProvider(saved));
      }
    }
  }
}
/* a story changed on your other device */
addEventListener('lil-sync-draw',e=>{if(e.detail.view==='story'&&!STORY.busy&&!STORY.action&&!STORY.premise&&e.detail.keys.some(k=>k.startsWith(STORY_SAVE)))storyPage()});
