/* ---------- AI Story as a comic: panels, speech bubbles, your own characters, a page saved as a picture ----------
   LM Studio writes the panels. Every panel starts with a simple drawing made here from the words, so a page is complete at once
   and on a phone too. On a laptop with ComfyUI the panels are then painted one by one while you read. */
const COMIC_CAST='amlq-story-cast',COMIC_ART_OFF='lil-comic-art-off',COMIC_TOOK='lil-comic-s';
const COMIC_SCHEMA={
  type:'object',required:['title','cast','panels','choices'],
  properties:{
    title:{type:'string',maxLength:60},
    cast:{type:'array',minItems:1,maxItems:3,items:{type:'object',required:['name','look'],properties:{name:{type:'string',maxLength:40},look:{type:'string',maxLength:160}}}},
    panels:{type:'array',minItems:3,maxItems:4,items:{type:'object',required:['picture','who','caption','lines'],properties:{
      picture:{type:'string',maxLength:260},who:{type:'array',maxItems:3,items:{type:'string',maxLength:40}},caption:{type:'string',maxLength:110},
      lines:{type:'array',maxItems:2,items:{type:'object',required:['who','says'],properties:{who:{type:'string',maxLength:40},says:{type:'string',maxLength:120}}}}}}},
    choices:{type:'array',minItems:3,maxItems:3,items:{type:'string',maxLength:120}}
  }
};
const COMIC_ASK=[
  'Write 4 panels. For each panel give: picture (one sentence with the place, who is there and what they do), who (names of the characters you see), caption (a short narration of at most 12 words, or empty), lines (0 to 2 short speech bubbles, each with who and says, at most 14 words).',
  'Tell the story through the speech bubbles. Each panel shows one new moment. The last panel is a surprise or a decision.',
  'Call the player by a name, never "you". Keep the same names on every page. Keep romantic moments non-graphic and between adults.',
  'Return only JSON with title, panels, choices (3 different actions for the main character, without numbers) and cast (up to 3 characters with name and look: hair, clothes and colours).'
].join('\n');
const comicWords=(v,max)=>{v=typeof v==='string'?v.replace(/\*+/g,'').replace(/\s+/g,' ').trim():'';if(v.length<=max)return v;return v.slice(0,max).replace(/\s+\S*$/,'')+'…'};
function comicPanels(list){
  return (Array.isArray(list)?list:[]).filter(p=>p&&typeof p.picture==='string'&&p.picture.trim()).slice(0,4).map(p=>({
    picture:comicWords(p.picture,300),caption:comicWords(p.caption,120).replace(/^(?:none|empty|n\/a)\.?$/i,''),
    who:(Array.isArray(p.who)?p.who:[]).map(w=>comicWords(w,40)).filter(Boolean).slice(0,3),
    lines:(Array.isArray(p.lines)?p.lines:[]).map(l=>({who:comicWords(l?.who,40),says:comicWords(l?.says,140).replace(/^["“”']+|["“”']+$/g,'')})).filter(l=>l.says).slice(0,2)
  }));
}
/* the page in words: what the AI remembers, and what a screen reader reads */
const comicText=panels=>panels.map((p,i)=>`Panel ${i+1}\n${p.caption||p.picture}${p.lines.map(l=>`\n${l.who?l.who+': ':''}${l.says}`).join('')}`).join('\n\n');
/* the panels that are already complete in a JSON reply that is still being written */
function comicPart(raw){
  const at=raw.search(/"panels"\s*:\s*\[/);if(at<0)return [];
  const out=[];let depth=0,from=-1,text=false;
  for(let i=raw.indexOf('[',at)+1;i<raw.length;i++){
    const c=raw[i];
    if(text){if(c==='\\')i++;else if(c==='"')text=false;continue}
    if(c==='"')text=true;
    else if(c==='{'){if(!depth++)from=i}
    else if(c==='}'){if(!--depth)try{out.push(JSON.parse(raw.slice(from,i+1)))}catch{}}
    else if(c===']'&&!depth)break;
  }
  return comicPanels(out);
}
function comicPartCast(raw){
  const m=/"cast"\s*:\s*(\[[^\]]*\])/.exec(raw);
  try{return m?storyCast(JSON.parse(m[1])):[]}catch{return []} // the AI gives the cast before the panels
}
const storyCast=list=>(Array.isArray(list)?list:[]).filter(c=>typeof c?.name==='string'&&typeof c.look==='string'&&c.name.trim()&&c.look.trim()).slice(0,3).map(c=>({name:c.name.trim().slice(0,70),look:c.look.trim().slice(0,300)}));

/* ---------- the simple drawing: place and people from the words, in flat colours ---------- */
const COMIC_COLOURS={black:'#23242b',brown:'#6b4428',chestnut:'#6b4428',auburn:'#9a4a2b',red:'#b8402c',crimson:'#a3282f',scarlet:'#b8332c',ginger:'#c8692f',orange:'#d57a2c',blonde:'#e3bd5b',blond:'#e3bd5b',golden:'#e3bd5b',gold:'#e3bd5b',yellow:'#e2ad27',green:'#2e6b4f',emerald:'#2e6b4f',teal:'#1d7378',turquoise:'#2f8f8a',cyan:'#4fb3c4',blue:'#2d5fa8',navy:'#223a5e',indigo:'#3b3f86',purple:'#6a4a9c',violet:'#6a4a9c',lavender:'#a99bd0',pink:'#dd8fa0',white:'#f2efe9',silver:'#c4c8cf',grey:'#8b8f98',gray:'#8b8f98',beige:'#d9c7a5',cream:'#efe4cb',khaki:'#a39a6b'};
const comicHash=text=>{let h=7;for(const c of String(text))h=(h*31+c.codePointAt(0))>>>0;return h};
const comicColour=(text,skip)=>{for(const w of text.toLowerCase().match(/[a-z]+/g)||[])if(COMIC_COLOURS[w]&&COMIC_COLOURS[w]!==skip)return COMIC_COLOURS[w];return ''};
/* one person, 120 wide and 170 high, standing on the bottom edge */
function comicPerson(name,look=''){
  const h=comicHash(name),l=look.toLowerCase(),i=l.search(/hair|bun\b|ponytail|braid|bob\b/),head=i<0?'':l.slice(Math.max(0,i-45),i+14),rest=i<0?l:l.slice(0,Math.max(0,i-45))+l.slice(i+14);
  const hair=comicColour(head)||['#23242b','#6b4428','#e3bd5b','#8b3f2b','#2d5fa8','#6a4a9c'][h%6],coat=comicColour(rest)||['#c9512f','#1d7378','#223a5e','#75384f','#2e6b4f','#e2ad27'][(h>>3)%6];
  const skin=['#f3d3b8','#e8bd97','#d9a578','#b97f55','#8d5a3a'][(h>>5)%5],ink='#1a1a1e';
  const old=/\b(?:grey|gray|white|silver)\b/.test(head)&&/\b(?:old|elder|aged|grand)/.test(l),long=/long|flowing|ponytail|braid|waist/.test(head),spiky=/spiky|messy|wild|tousled|unkempt/.test(head),bun=/\bbun\b|topknot/.test(head+l.slice(i,i+20)),bald=/\bbald|shaved head/.test(l),robot=/\brobot|android|machine|mecha/.test(l);
  if(robot)return `<g><path fill="${coat}" d="M22 170v-34a14 14 0 0 1 14-14h48a14 14 0 0 1 14 14v34z"/><rect x="52" y="108" width="16" height="16" fill="${ink}"/><rect x="30" y="52" width="60" height="56" rx="12" fill="${hair===ink?'#c4c8cf':hair}"/><rect x="38" y="68" width="44" height="22" rx="10" fill="${ink}"/><circle cx="50" cy="79" r="5" fill="#8fe0f0"/><circle cx="70" cy="79" r="5" fill="#8fe0f0"/><path stroke="${ink}" stroke-width="4" d="M60 52V38"/><circle cx="60" cy="35" r="5" fill="#e2ad27"/></g>`;
  const back=bald?'':long?`<path fill="${hair}" d="M27 74c0-28 16-42 33-42s33 14 33 42c0 22 5 38 2 62H25c-3-24 2-40 2-62z"/>`:bun?`<circle cx="60" cy="27" r="13" fill="${hair}"/>`:'';
  const front=bald?'':spiky?`<path fill="${hair}" d="M30 78l-7-14 10 1-6-18 13 5 1-18 13 10 7-16 7 16 13-9 1 18 12-5-6 18 10-2-7 14c-3-14-9-20-14-22l-5 8-6-9-8 10-7-9-6 8c-6 1-12 4-15 14z"/>`:`<path fill="${hair}" d="M29 80c-3-32 12-48 31-48s34 16 31 48c-4-12-8-20-14-25-10 7-26 9-39 8-4 4-7 9-9 17z"/>`;
  return `<g>${back}<path fill="${coat}" d="M14 170v-16c0-16 12-24 28-27l18 9 18-9c16 3 28 11 28 27v16z"/><path fill="${skin}" d="M51 108h18v18c0 5-4 9-9 9s-9-4-9-9z"/><path fill="${ink}" opacity=".16" d="M51 112h18v6c-5 5-13 5-18 0z"/><path fill="${skin}" d="M33 76c0-20 11-32 27-32s27 12 27 32c0 24-14 38-27 38S33 100 33 76z"/><g fill="${ink}">${[49,71].map(cx=>`<g transform="translate(${cx} 81)"><path d="M-8 -2 Q-1 -9 8 -2 Q2 8 -6 3Z" fill="white"/><ellipse rx="4.5" ry="5.4"/><circle cy="2" r="2.6" fill="${coat}"/><circle cx="-1.8" cy="-2.3" r="1.7" fill="white"/><path d="M-9 -1 Q-1 -11 9 -1 Q-1 -6 -9 -1 M-8 -9 Q-1 -14 7 -9 Q-2 -12 -8 -9"/></g>`).join('')}<path d="M60 85l-2 5 3 1" opacity=".45"/></g><path fill="none" stroke="${ink}" stroke-width="2.600" stroke-linecap="round" d="M54 99c4 3 8 3 12 0${old?'M44 91l7 2M76 91l-7 2':''}"/>${front}</g>`;
}
/* the place. w and h are the panel's own size */
function comicPlace(text,w,h,seed){
  const t=text.toLowerCase(),has=re=>re.test(t),night=has(/night|midnight|moon|dark|neon|star(?:s|ry)/),rain=has(/\brain|storm|drizzl/),inside=has(/inside|interior|room|shop|kitchen|cafe|café|counter|classroom|hall|corridor|library|train|carriage|office|cockpit|throne|restaurant|bar\b|bedroom|temple/);
  const r=(n,m)=>{let v=comicHash(seed+'|'+n);v=Math.imul(v^v>>>15,2246822519);v=Math.imul(v^v>>>13,3266489917);return ((v^v>>>16)>>>0)%1000/1000*m};const base=h*.74;let b='';
  if(inside){
    const wall=night?'#4b3a5c':['#d9b98c','#c4d1c0','#d8c0b4'][comicHash(seed)%3],floor=night?'#2f2540':'#8a5a3a';
    b=`<rect width="${w}" height="${h}" fill="${wall}"/><rect y="${base}" width="${w}" height="${h-base}" fill="${floor}"/>`;
    const n=Math.max(2,Math.round(w/230));
    for(let i=0;i<n;i++){const x=w/n*(i+.5)-52;b+=`<rect x="${x}" y="${h*.13}" width="104" height="${h*.34}" fill="${night?'#223a5e':'#bfe0ea'}"/><path stroke="${night?'#2f2540':'#7a5234'}" stroke-width="7" fill="none" d="M${x} ${h*.13}h104v${h*.34}h-104zM${x+52} ${h*.13}v${h*.34}"/>`}
    if(night||has(/lantern|warm|cozy|cosy/))for(let i=0;i<n+1;i++)b+=`<path stroke="#2f2540" stroke-width="3" d="M${w/(n+1)*(i+.5)} 0v${h*.1}"/><ellipse cx="${w/(n+1)*(i+.5)}" cy="${h*.15}" rx="15" ry="19" fill="#e2ad27"/>`;
  }else{
    const sky=rain?'#5d7186':night?'#223a5e':has(/sunset|dusk|evening|dawn|sunrise/)?'#e0a07a':'#a9d3e6';
    b=`<rect width="${w}" height="${h}" fill="${sky}"/>${rain?'':`<circle cx="${w*(.7+r('sx',.18))}" cy="${h*.2}" r="${h*.085}" fill="${night?'#f2efe9':'#fbe3a0'}"/>`}`;
    if(has(/forest|tree|garden|park|jungle|wood/)){for(let i=0;i<7;i++){const x=w/6*i,s=h*(.2+r('t'+i,.12));b+=`<path fill="${night?'#1d4a3c':'#3f7d5b'}" d="M${x-s*.6} ${base}l${s*.6} ${-s*1.7} ${s*.6} ${s*1.7}z"/>`}}
    else if(has(/sea|ocean|beach|lake|river|island|boat|ship|harbou?r/))b+=`<rect y="${base-h*.2}" width="${w}" height="${h*.2}" fill="${night?'#2d5fa8':'#4fa3b8'}"/><path stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6" d="M${w*.1} ${base-h*.12}h60M${w*.5} ${base-h*.07}h80M${w*.75} ${base-h*.14}h50"/>`;
    else if(has(/mountain|desert|hill|field|village|cliff|snow/))b+=`<path fill="${has(/desert/)?'#d6a864':night?'#3a4c6e':'#7f9c86'}" d="M0 ${base}l${w*.25} ${-h*.36} ${w*.2} ${h*.2} ${w*.22} ${-h*.3} ${w*.33} ${h*.46}z"/>`;
    else for(let i=0;i<8;i++){const x=w/8*i,bh=h*(.2+r('b'+i,.32));b+=`<rect x="${x}" y="${base-bh}" width="${w/8+1}" height="${bh}" fill="${night||rain?['#31415f','#3b4d70','#2a3853'][i%3]:['#7d93ab','#8fa5bb','#6f86a0'][i%3]}"/>${[0,1,2].map(k=>base-bh+16+k*26<base-14?`<path fill="${night?'#e2ad27':'#dfeaf2'}" d="M${x+w/32} ${base-bh+14+k*26}h${w/40}v12h-${w/40}zM${x+w/13} ${base-bh+14+k*26}h${w/40}v12h-${w/40}z"/>`:'').join('')}`}
    b+=`<rect y="${base}" width="${w}" height="${h-base}" fill="${has(/snow/)?'#eef2f5':has(/beach|desert/)?'#e3c892':has(/forest|field|garden|park|village|hill/)?(night?'#1f3b33':'#6f9a63'):night||rain?'#2a3040':'#b9b4a8'}"/>`;
  }
  if(rain&&!inside)b+=`<g stroke="#dfeaf2" stroke-width="3" stroke-linecap="round" opacity=".55">${Array.from({length:Math.round(w/22)},(_,i)=>{const x=r('rx'+i,w),y=r('ry'+i,h*.8);return `<path d="M${x} ${y}l-9 30"/>`}).join('')}</g>`;
  return b;
}
const comicWide=(i,n)=>n===2||i===0||n===4&&i===3||n===1;
function comicSketch(panel,cast,i,n){
  const [w,h]=comicWide(i,n)?[768,512]:[640,640],names=panel.who.length?panel.who:[...new Set(panel.lines.map(l=>l.who).filter(Boolean))],step=w/(names.length+1),size=Math.min(h*1.12,step*1.75);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${comicPlace(panel.picture,w,h,panel.picture)}${names.slice(0,3).map((name,k)=>{const who=cast.find(c=>comicSame(c.name,name)),s=size/170;return `<g transform="translate(${step*(k+1)-60*s} ${h-size+4}) scale(${s})">${comicPerson(name,who?.look)}</g>`}).join('')}</svg>`;
}
/* "Ren", "ren" and "Ren Aoki" are the same person */
const comicSame=(a,b)=>{const x=a.toLowerCase().trim(),y=b.toLowerCase().trim();return x===y||x.split(/\s+/)[0]===y.split(/\s+/)[0]};

/* ---------- the page ---------- */
const comicKey=(scene,i)=>JSON.stringify([storyKey(),scene.id,'cm'+i]);
let COMIC_EDIT='';
function comicPageHTML(panels,cast,scene,adult=false){
  const n=panels.length,edit=!!scene&&COMIC_EDIT===scene.id;
  return `<div class="cm-page${edit?' cm-editing':''}"${scene?` data-cm-scene="${esc(scene.id)}"`:''}>${panels.map((p,i)=>`<figure class="cm-panel${comicWide(i,n)?' wide':''}${p.lines.length+(p.caption?1:0)>1?' talk':''}" data-cm-i="${i}"><div class="cm-frame" data-progress="Painting…">
    <div class="cm-art">${comicSketch(p,cast,i,n)}</div>
    <figcaption class="cm-says">${p.caption?`<span class="cm-cap">${esc(p.caption)}</span>`:''}${p.lines.map((l,k)=>`<p class="cm-say${comicRight(p,l,k)?' right':''}${k?' low':''}">${l.who?`<b>${esc(l.who)}</b> `:''}${esc(l.says)}</p>`).join('')}</figcaption></div>
    ${scene&&!edit&&LMS_OK?`<button type="button" class="cm-retry" data-cm="redraw" aria-label="Redraw panel ${i+1}">↻ Redraw</button>`:''}
    ${edit?`<div class="cm-form">
      <label>Caption<input type="text" maxlength="120" data-cm-f="caption" value="${esc(p.caption)}"></label>
      ${p.lines.map((l,k)=>`<label>${esc(l.who||'Bubble')}<textarea rows="2" maxlength="140" data-cm-f="line" data-k="${k}">${esc(l.says)}</textarea></label>`).join('')}
      ${p.lines.length<2?`<button type="button" class="chip" data-cm="add">Add a bubble</button>`:''}
      ${adult?comicDirectionSelect(p.direction):''}
      <label>Picture<textarea rows="3" maxlength="300" data-cm-f="picture">${esc(p.picture)}</textarea></label>
      ${comicCanDraw()?'<button type="button" class="chip" data-cm="redraw">Draw this panel again</button>':''}</div>`:''}
  </figure>`).join('')}</div>`;
}
/* the bubble sits on the side of the person who speaks */
const comicRight=(p,l,k)=>{const at=p.who.findIndex(w=>comicSame(w,l.who||'-'));return at<0||p.who.length<2?k%2===1:at>=p.who.length/2};
/* pictures that are ready go over the simple drawing */
async function comicPaint(scene,only){
  for(let i=0;i<scene.comic.length;i++){
    if(only!==undefined&&only!==i)continue;
    const image=await storyArtRecord(comicKey(scene,i)).catch(()=>null);
    for(const panel of app.querySelectorAll(`[data-cm-scene="${CSS.escape(scene.id)}"] [data-cm-i="${i}"]`)){
      const art=panel.querySelector('.cm-art'),src=image?'data:'+image.mimeType+';base64,'+image.data:'';
      art.querySelector('img')?.remove();
      if(src){const img=new Image();img.alt=scene.comic[i].picture;img.src=src;art.append(img)}
      const job=COMIC.jobs.find(j=>j.scene.id===scene.id&&j.i===i);
      const redraw=panel.querySelector('[data-cm=redraw]');if(redraw)redraw.disabled=!!job;
      panel.classList.toggle('drawing',COMIC.now===job&&!!job);
    }
  }
}

/* saved stories: the first painted panel is the cover */
async function comicThumbs(library){
  const covers=new Map(library.map(s=>[s.id,s.scenes[0]]));
  for(const box of app.querySelectorAll('[data-cm-thumb]')){
    const scene=covers.get(box.dataset.cmThumb),image=scene&&await storyArtRecord(comicKey(scene,0)).catch(()=>null);
    if(image&&box.isConnected){const img=new Image();img.alt='';img.src='data:'+image.mimeType+';base64,'+image.data;box.replaceChildren(img)}
  }
}

/* ---------- ComfyUI paints the panels, one after the other ---------- */
const COMIC={jobs:[],now:null,stop:null,hold:false,model:'',looked:0,error:''};
const comicCanDraw=()=>LMS_OK&&!!COMIC.model;
const comicArtOn=()=>LMS_OK&&!ls.get(COMIC_ART_OFF,false);
async function comicFind(again){
  if(!comicArtOn()||!again&&Date.now()-COMIC.looked<60000)return COMIC.model;
  COMIC.looked=Date.now();
  try{
    const names=(await (await storyComfyFetch('/models/checkpoints',{signal:AbortSignal.timeout(6000)})).json()).filter(name=>typeof name==='string'&&/\.safetensors$/i.test(name));
    const mine=[ls.get(STORY_COMFY_MODEL,''),window.reviArt?.model()].find(name=>names.includes(name));
    COMIC.model=mine||names.find(name=>/xl|pony|illustrious|animagine/i.test(name))||names[0]||'';
  }catch{COMIC.model=''}
  return COMIC.model;
}
const comicQuality=()=>LMS_OK?`<label class="cm-quality">Image quality <select data-cm-pref="cm-speed"><option value="fast">Quick</option><option value="detail"${ls.get('cm-speed','fast')==='detail'?' selected':''}>Fine detail (slower)</option></select></label>`:'';
/* Only these fixed scene directions reach the local illustrator. */
const comicDirections=[
  ['portrait','Portrait','waist-up portrait, entire head and shoulders visible'],
  ['solo','Masturbation','solo masturbation, nude seated adult, hand touching own genitals, three-quarter view from head to knees'],
  ['kiss','Kiss','consensual kiss, two faces in profile',2],
  ['chest','Bare breasts','topless adult woman, exposed breasts, waist-up portrait including face'],
  ['nude','Nude figure','nude adult figure, three-quarter view, head to thighs'],
  ['embrace','Embrace','embracing, waist-up two shot',2],
  ['oral','Oral sex','consensual oral sex, side view, two adults in frame',2],
  ['fellatio','Blowjob','consensual fellatio, side view, both adults visible',2],
  ['sex','Sex scene','consensual sexual intercourse, full body two shot, side view',2]
];
function comicDirection(value){
  return comicDirections.find(([id])=>id===value);
}
function comicDirectionSelect(value){
  return `<label class="cm-quality">Scene<select data-cm-f="direction"><option value="">Follow the story</option>${comicDirections.map(([id,label])=>`<option value="${id}"${id===value?' selected':''}>${label}</option>`).join('')}</select></label>`;
}
function comicScreen(text){
  return /\b(?:monitor|laptop|television|tv|computer screen|watch(?:es|ing|ed)?\s+(?:\w+\s+){0,3}(?:hentai|anime|porn|video|movie))\b/i.test(text);
}
function comicReviewOpening(text){
  const paragraph=text.trim().split(/\n\s*\n/,1)[0];
  // A later sentence can contain unrelated negation. Keep it out of the opening cue.
  for(const sentence of paragraph.split(/(?<=[.!?])\s+/)){
    const opening=comicOpening(sentence);
    if(opening)return {opening,screen:opening[0]==='solo'&&comicScreen(paragraph)};
    if(/\b(?:then|afterwards|later|eventually|before)\b/i.test(sentence))break;
  }
  return {opening:null,screen:false};
}
function comicOffice(text){
  return /\b(?:at work|workplace|office)\b/i.test(text);
}
// Only restore a confirmed direction when the subject can be resolved unambiguously.
function comicSoloSubject(panel,cast,idea){
  const named=idea.match(/\b(?:called|named)\s+([\p{L}'’-]+)/iu)?.[1];
  const names=[...new Set(panel.who.map(n=>n.toLowerCase()))];
  if(names.length>1)return null;
  const matches=cast.filter(c=>(!named||comicSame(c.name,named))&&(!names.length||comicSame(c.name,names[0])));
  if(matches.length===1)return matches[0];
  if(names.length||named)return null;
  const tokens=idea.toLowerCase().split(/[^\p{L}'’-]+/u);
  const mentioned=matches.filter(c=>c.name.length>1&&tokens.includes(c.name.toLowerCase()));
  return mentioned.length===1?mentioned[0]:null;
}
function comicDraftText(idea,text){
  const key=s=>s.toLowerCase().replace(/\bmusterbat/g,'masturbat').replace(/[.!?]+$/,'').replace(/\s+/g,' ').trim();
  const [first,...rest]=text.trim().split(/\n+/);
  return key(first)===key(idea)?rest.join('\n\n').trim():text.trim();
}
function comicOpening(value){
  const words=String(value||'').normalize('NFKC').toLowerCase().split(/\b(?:then|afterwards|later|eventually|before)\b/)[0];
  if(!words||comicRestricted(value)||/\b(?:no|never|avoid|without|not|don’t|don't|\w+n['’]t|after)\b/.test(words))return null;
  const direction=comicSceneDirection({picture:words});
  return direction[0]==='portrait'?null:direction;
}
function comicSceneDirection(panel){
  const chosen=comicDirection(panel.direction);
  if(chosen)return chosen;
  const words=panel.picture.toLowerCase();
  if(/\b(?:no|without|avoid|never|not|\w+n['’]t)\b/.test(words))return comicDirection('portrait');
  if(/\bwatch(?:ing|es|ed)?\s+(?:(?:a|an|the|another)\s+)?(?:woman|man|someone|others?|people|couple|video of|scene of)\b/.test(words))return comicDirection('portrait');
  const cues=[
    ['solo',/\b(?:m[au]st[eu]rbat(?:e[sd]?|ing|ion)|self[ -]pleasur(?:e[sd]?|ing))\b/],
    ['fellatio',/\b(?:blow[ -]?jobs?|fellatio|suck(?:s|ing|ed)?\s+(?:[\w’\x27]+\s+){0,3}(?:dick|cock|penis))\b/],
    ['oral',/\b(?:oral sex|cunnilingus)\b/],
    ['sex',/\b(?:sex|intercourse|making love|make love)\b/],
    ['chest',/\b(?:boobs?|breasts?|topless|bare chest)\b/],
    ['kiss',/\bkiss(?:ing|es|ed)?\b/],
    ['nude',/\b(?:naked|nude|undress\w*)\b/],
    ['embrace',/\b(?:hug\w*|embrac\w*)\b/]
  ];
  const hits=cues.map(([id,re])=>[id,words.search(re)]).filter(([,at])=>at>=0);
  hits.sort((a,b)=>a[1]-b[1]);
  return comicDirection(hits[0]?.[0]||'portrait');
}
function comicOptions(){
  if(!LMS_OK)return '';
  return `<div class="cm-settings"><label class="cm-quality">Art style <select data-cm-pref="cm-ink"><option value="color">Anime colour</option><option value="ink"${ls.get('cm-ink','color')==='ink'?' selected':''}>Black &amp; white manga</option></select></label>${comicQuality()}</div>
${storyAllowed()?`    <label class="story-check"><input type="checkbox" id="cm-adult"${STORY.adult?' checked':''}> I’m 18+ · Enable erotic manga for this story</label>
    <small class="mut">The opening follows your idea. Original consenting adults aged 25+ only. LM Studio writes locally. Saved text may sync to your account. ComfyUI keeps files and history.</small>`:''}`;
}
function comicRestriction(data){
  const words=JSON.stringify(data).normalize('NFKC').replace(/[_-]/g,' ');
  if(/\bschool\w*\b/i.test(words))return 'School settings are unavailable in 18+ mode, even for adult characters. Choose a private adult setting such as a home, or turn off 18+ for a non-explicit school story.';
  if(/\b(?:underage|minor[s]?|child(?:ren)?|kids?|preteen|teen\w*|loli\w*|shota\w*|young|youth\w*|infant|toddler|rape|forced|unconscious|photoreal\w*|realistic|live action|real person|celebrity|non consensual)\b|\b(?:[0-9]|1\d|2[0-4])\s*(?:years? old|yo\b|yrs?\b)|\baged?\s*(?:[0-9]|1\d|2[0-4])\b|未成年|幼女|小学生|中学生|高校生/i.test(words))return 'Use original consenting adults aged 25+ in an illustrated setting.';
  return '';
}
function comicRestricted(data){
  return !!comicRestriction(data);
}
/* Adult artwork uses a controlled illustrated vocabulary. No free-form input goes into the diffusion prompt. */
function comicPrompt(panel,cast,job={}){
  const names=panel.who.length?panel.who:panel.lines.map(l=>l.who).filter(Boolean);
  const who=names.map(name=>cast.find(c=>comicSame(c.name,name))).filter(Boolean).slice(0,2);
  if(!who.length&&cast.length)who.push(cast[0]);
  const style=job.ink?'black and white Japanese manga drawing, crisp ink contours, screentone shadows':'hand drawn anime keyframe, vivid cel shading, clean ink contours';
  const pair=who.length>1||names.length>1;
  const shot=pair?'two people, waist-up two shot, front view':'solo waist-up portrait, entire head in frame, facing viewer';
  const focus='large expressive detailed eyes, visible nose and lips, unobstructed face, eye highlights';
  if(job.adult){
    if(!storyAllowed())throw new Error('Access unavailable.');
    if(comicRestricted([cast,panel]))throw new Error('Use consenting adults aged 25+ in an illustrated scene.');
    const words=panel.picture.toLowerCase(),[,label,pose,count]=comicSceneDirection(panel);
    const participants=[...new Set([...who,...cast])].slice(0,count||1);
    if(count===2&&participants.length!==2)throw new Error(label+' needs two adult characters. Add another to the cast or choose a different scene.');
    const people=(participants.length?participants:[{look:''}]).map(c=>{
      const hair=c.look.match(/\b(black|silver|red|blue|pink|brown|white|blonde|purple|golden) hair\b/i)?.[0]||'dark hair';
      return 'mature 30 year old '+(/\b(man|male|beard|he|his)\b/i.test(c.look)?'man':'woman')+', angular adult features, '+hair;
    });
    const emotion=/smil|laugh/.test(words)?'smiling':/blush|shy/.test(words)?'blushing':'expressive gaze';
    const finish=job.ink?'crosshatched shadows, brush pen lines':'glossy highlights, dramatic rim light';
    const place=comicOffice(words)?'private office, desk, closed door'+(comicScreen(words)?', monitor beside subject':''):comicScreen(words)?'monitor beside subject, anime playing, screen glow':/rain/.test(words)?'rain on glass':/city|street/.test(words)?'neon skyline':/beach|sea/.test(words)?'sunset beach':'warm interior';
    return [style,people.length===2?'exactly two distinct adult characters together, both fully in frame':'one adult character centered in frame',pose,...people,emotion,'complete adult faces, visible eyes, headroom',place,finish].join(', ');
  }
  return [style,shot,focus,...who.map(c=>c.look),panel.picture.replace(/\b(?:back view|from behind|facing away|wide shot|long shot)\b/gi,'front view'),'one scene, cinematic light'].join(', ');
}
async function comicDraw(story,scene,only){
  if(story.adult&&!storyAllowed())return;
  if(!comicArtOn()){tellUser('Painting is off','Enable ComfyUI painting in the new story options.');return}
  if(!await comicFind(true)){tellUser('ComfyUI unavailable','Start ComfyUI and check the checkpoint.');comicNote();return}
  const mine=[];
  for(let i=0;i<scene.comic.length;i++){
    if(only!==undefined&&only!==i||COMIC.jobs.some(j=>j.scene.id===scene.id&&j.i===i))continue;
    if(only===undefined&&await storyArtRecord(comicKey(scene,i)).catch(()=>null))continue;
    /* Keep panel seeds distinct even when two descriptions match. */
    mine.push({adult:!!story.adult,ink:!!story.ink,fast:ls.get('cm-speed','fast')!=='detail',cast:story.cast||[],scene,i,account:storyKey(),seed:only===undefined?comicHash(story.id+scene.id+i):undefined});
  }
  /* the page on the screen goes before the ones that still wait */
  COMIC.jobs.splice(COMIC.now?1:0,0,...mine.filter(m=>!COMIC.jobs.some(j=>j.scene.id===m.scene.id&&j.i===m.i)));COMIC.error='';void comicRun();
}
async function comicRun(){
  if(COMIC.now||COMIC.hold)return;
  while(COMIC.jobs.length&&!COMIC.hold){
    const job=COMIC.now=COMIC.jobs[0],ctrl=COMIC.stop=new AbortController(),began=Date.now();
    if(job.account!==storyKey()||job.adult&&!storyAllowed()){COMIC.jobs.length=0;break}
    comicNote();void comicPaint(job.scene,job.i);
    const tick=()=>{for(const frame of app.querySelectorAll('.cm-panel.drawing .cm-frame'))frame.dataset.progress='Painting · '+Math.floor((Date.now()-began)/1000)+'s'};
    const timer=setInterval(tick,1000);
    try{
      await storyComfyRoom();ctrl.signal.throwIfAborted();
      const panel=job.scene.comic[job.i],image=await storyComfyImage(COMIC.model,comicPrompt(panel,job.cast,job),comicWide(job.i,job.scene.comic.length)?'wide':'square',AbortSignal.any([ctrl.signal,AbortSignal.timeout(600000)]),job.seed,job);
      const small=await comicSmall(image);
      ctrl.signal.throwIfAborted();
      if(job.account!==storyKey()||job.adult&&!storyAllowed()){COMIC.jobs.length=0;break}
      await storyArtRecord(comicKey(job.scene,job.i),small);
      const old=ls.get(COMIC_TOOK,0),took=(Date.now()-began)/1000;ls.set(COMIC_TOOK,Math.round(old?old*.6+took*.4:took));
      COMIC.jobs.shift();
    }catch(error){
      if(ctrl.signal.aborted){COMIC.jobs.length=0}
      else{COMIC.jobs.length=0;COMIC.error=error instanceof TypeError?'ComfyUI stopped answering. Start it, then press Draw the pictures.':error.name==='TimeoutError'?'This picture took too long. Try again.':error.message||'The picture could not be drawn.'}
    }
    finally{clearInterval(timer)}
    COMIC.now=null;COMIC.stop=null;void comicPaint(job.scene,job.i);
  }
  COMIC.now=null;storyComfyDone();comicNote();
}
/* Finish the current panel instead of throwing it away. Pause before the next one. */
function comicHold(on){
  COMIC.hold=on;
  if(!on) setTimeout(()=>{if(!COMIC.hold)void comicRun()},200);
}
/* a PNG of 900 KB becomes about 90 KB */
async function comicSmall(image){
  try{
    const img=new Image();img.src='data:'+image.mimeType+';base64,'+image.data;await img.decode();
    const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;c.getContext('2d').drawImage(img,0,0);
    const url=c.toDataURL('image/webp',.86),m=/^data:(image\/(?:webp|png));base64,(.+)$/.exec(url);
    return m?{mimeType:m[1],data:m[2]}:image;
  }catch{return image}
}
/* one line under the page: what the painter is doing */
async function comicNote(){
  const box=app.querySelector('.cm-note');if(!box)return;
  const scene=storyLibrary().find(s=>s.id===STORY.id)?.scenes.find(s=>s.id===box.dataset.scene);if(!scene?.comic)return;
  const mine=COMIC.jobs.filter(j=>j.scene.id===scene.id),say=(text,button='')=>{box.innerHTML=(text?`<p class="mut" role="status">${text}</p>`:'')+button};
  if(mine.length&&COMIC.now){
    const n=scene.comic.length;
    return say(`<span class="story-dots" aria-hidden="true"><i></i><i></i><i></i></span> ${COMIC.now.scene.id===scene.id?'Painting panel '+(COMIC.now.i+1)+' of '+n:'Waiting for the current panel'} · ${mine.length} remaining.`,'<button type="button" class="chip" data-cm="stop">Stop</button>');
  }
  if(!comicArtOn())return say('');
  let missing=0;for(let i=0;i<scene.comic.length;i++)if(!await storyArtRecord(comicKey(scene,i)).catch(()=>null))missing++;
  if(!box.isConnected)return;
  if(!missing)return say(esc(COMIC.error));
  if(await comicFind())return say(esc(COMIC.error),`<button type="button" class="chip" data-cm="draw">Draw the pictures</button>`);
  say(esc(COMIC.error||'Start ComfyUI on this laptop to paint the panels.'),'<button type="button" class="chip" data-cm="find">Try again</button>');
}

/* ---------- the page as one picture ---------- */
async function comicCanvas(story,scene){
  const W=1080,M=30,G=14,c=document.createElement('canvas'),x=c.getContext('2d'),n=scene.comic.length,half=(W-M*2-G)/2,rows=[];
  let y=M+54;
  for(let i=0;i<n;i++){
    if(comicWide(i,n)){const h=Math.round((W-M*2)*2/3);rows.push([M,y,W-M*2,h]);y+=h+G}
    else{const pair=!comicWide(i+1,n)&&i+1<n;rows.push([M,y,pair?half:W-M*2,half]);if(pair){rows.push([M+half+G,y,half,half]);i++}y+=half+G}
  }
  const font=(size,weight=500)=>x.font=`${weight} ${size}px "Schibsted Grotesk","Segoe UI",system-ui,sans-serif`;
  // Reserve space below each picture. Paired panels share the taller caption area.
  let extra=0;
  for(let i=0;i<n;){
    const end=i+1<n&&rows[i+1][1]===rows[i][1]?i+2:i+1;
    let depth=0;
    for(let j=i;j<end;j++){
      const p=scene.comic[j],width=rows[j][2];
      rows[j][1]+=extra;
      font(24,600);
      let h=p.caption?comicWrap(x,p.caption,width-80).length*31+34:0;
      font(25,500);
      for(const l of p.lines)h+=comicWrap(x,l.says,width-80).length*32+(l.who?26:0)+44;
      depth=Math.max(depth,h?h+16:0);
    }
    extra+=depth;i=end;
  }
  c.width=W;c.height=Math.round(y+extra+34);
  x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#171717';x.textBaseline='middle';font(30,700);x.fillText(story.title,M,M+18,W-M*2-120);
  font(22,500);x.textAlign='right';x.fillText('Page '+(story.scenes.indexOf(scene)+1),W-M,M+18);x.textAlign='left';
  for(let i=0;i<n;i++){
    const p=scene.comic[i],[px,py,pw,ph]=rows[i],image=await storyArtRecord(comicKey(scene,i)).catch(()=>null),img=new Image();
    const svg=comicSketch(p,story.cast||[],i,n).replace('<svg ',`<svg width="${comicWide(i,n)?768:640}" height="${comicWide(i,n)?512:640}" `);
    img.src=image?'data:'+image.mimeType+';base64,'+image.data:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await img.decode();
    x.save();x.beginPath();x.rect(px,py,pw,ph);x.clip();
    const k=Math.min(pw/img.naturalWidth,ph/img.naturalHeight),iw=img.naturalWidth*k,ih=img.naturalHeight*k;x.drawImage(img,px+(pw-iw)/2,py+(ph-ih)/2,iw,ih);x.restore();
    x.strokeStyle='#171717';x.lineWidth=5;x.strokeRect(px,py,pw,ph);
    let top=py+ph+16;
    if(p.caption){font(24,600);const lines=comicWrap(x,p.caption,pw-80),h=lines.length*31+20,w=Math.max(...lines.map(t=>x.measureText(t).width))+32;
      x.fillStyle='#ffe9a8';x.fillRect(px+14,top,w,h);x.lineWidth=3;x.strokeRect(px+14,top,w,h);x.fillStyle='#171717';lines.forEach((t,j)=>x.fillText(t,px+30,top+26+j*31));top+=h+14}
    p.lines.forEach((l,j)=>{
      font(25,500);const lines=comicWrap(x,l.says,pw-80),name=l.who?comicWords(l.who,24):'';font(19,700);const nw=name?x.measureText(name).width:0;font(25,500);
      const w=Math.min(pw-32,Math.max(nw,...lines.map(t=>x.measureText(t).width))+44),h=lines.length*32+(name?26:0)+30,right=comicRight(p,l,j),bx=right?px+pw-w-16:px+16;
      x.fillStyle='#fff';x.strokeStyle='#171717';x.lineWidth=4;x.beginPath();x.roundRect(bx,top,w,h,22);x.fill();x.stroke();
      x.fillStyle='#171717';let ly=top+30;if(name){font(19,700);x.fillStyle='#666';x.fillText(name,bx+22,ly-4,w-44);x.fillStyle='#171717';ly+=26}
      font(25,500);lines.forEach((t,q)=>x.fillText(t,bx+22,ly+q*32));top+=h+14;
    });
  }
  font(20,500);x.fillStyle='#666';x.fillText('Made with LockInLah',M,c.height-24);
  return c;
}
function comicWrap(x,text,max){
  const out=[];let line='';
  for(const word of text.split(' ')){
    const next=line?line+' '+word:word;
    if(x.measureText(next).width<=max){line=next;continue}
    if(line)out.push(line);
    line='';
    for(const char of word){
      if(line&&x.measureText(line+char).width>max){out.push(line);line=''}
      line+=char;
    }
  }
  if(line)out.push(line);return out;
}
const comicFileName=(story,scene)=>(story.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'comic')+'-page-'+(story.scenes.indexOf(scene)+1)+'.jpg';
async function comicFile(story,scene){
  const c=await comicCanvas(story,scene),blob=await new Promise(done=>c.toBlob(done,'image/jpeg',.92));
  return new File([blob],comicFileName(story,scene),{type:'image/jpeg'});
}
/* a window with the finished picture: save, share, or scan with a phone */
async function comicSaveOpen(story,scene){
  const file=await comicFile(story,scene),url=URL.createObjectURL(file),d=document.createElement('dialog');let share=false;
  if(story.adult&&!storyAllowed()){URL.revokeObjectURL(url);return}
  try{share=matchMedia('(pointer:coarse)').matches&&!!navigator.canShare?.({files:[file]})}catch{}
  d.className='cm-save';d.setAttribute('aria-labelledby','cm-save-h');
  d.innerHTML=`<div class="cm-save-h"><h3 id="cm-save-h">Save this page</h3><button type="button" class="cm-x" data-x aria-label="Close"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></div>
    <img src="${url}" alt="${esc(story.title)}, page ${story.scenes.indexOf(scene)+1}">
    <div class="row"><a class="btn" href="${url}" download="${esc(file.name)}">Save picture</a>${share?'<button type="button" class="btn alt" data-share>Share</button>':''}${LMS_OK?'<button type="button" class="btn alt" data-qr>Send to my phone</button>':''}</div>
    <div class="cm-qr" role="status"></div>`;
  document.body.append(d);d.showModal();
  d.addEventListener('close',()=>{photoCopyStop();URL.revokeObjectURL(url);d.remove()});
  d.onclick=e=>{
    if(e.target===d||e.target.closest('[data-x]'))return d.close();
    if(e.target.closest('[data-share]'))navigator.share({files:[file]}).catch(()=>{});
    if(e.target.closest('[data-qr]')){
      e.target.closest('[data-qr]').hidden=true;
      void photoCopyStart(async()=>file,(state,data)=>{
        const box=d.querySelector('.cm-qr');if(!d.isConnected)return photoCopyStop();
        box.innerHTML=state==='code'?`${data.qr?`<div class="cm-code">${data.qr}</div>`:`<p>${esc(data.url)}</p>`}<p class="mut">Scan this with your phone camera.</p>`
          :`<p class="mut">${state==='signin'?'Sign in with Google to send it to your phone.':state==='error'?esc(data):({wait:'Making a code…',sending:'Sending…',sent:'Sent to your phone.'})[state]}</p>`;
      });
    }
  };
}

/* ---------- buttons on a comic page ---------- */
async function comicAct(button,story,scene){
  if(story.adult&&!storyAllowed())return;
  const act=button.dataset.cm,i=Number(button.closest('[data-cm-i]')?.dataset.cmI);
  if(act==='edit'){COMIC_EDIT=COMIC_EDIT===scene.id?'':scene.id;storyPage();app.querySelector('[data-cm=edit]')?.focus()}
  else if(act==='save'){button.disabled=true;try{await comicSaveOpen(story,scene)}catch{tellUser('Not saved','This browser could not make the picture. Try again.')}finally{button.disabled=false}}
  else if(act==='draw')void comicDraw(story,scene);
  else if(act==='find'){COMIC.error='';await comicFind(true);if(COMIC.model)void comicDraw(story,scene);else comicNote()}
  else if(act==='stop')COMIC.stop?.abort();
  else if(act==='add'){scene.comic[i].lines.push({who:scene.comic[i].who[scene.comic[i].lines.length]||scene.comic[i].who[0]||'',says:'…'});comicSaveScene(story,scene);storyPage()}
  else if(act==='redraw'){if(COMIC.jobs.some(j=>j.scene.id===scene.id&&j.i===i))return;void comicDraw(story,scene,i)}
}
function comicSaveScene(story,scene){scene.text=comicText(scene.comic);try{storySave(story)}catch{}}
function comicBind(story,scene){
  if(!scene?.comic)return;
  const page=app.querySelector(`.story-scene [data-cm-scene]`);
  page?.addEventListener('input',e=>{
    const field=e.target.dataset.cmF,figure=e.target.closest('[data-cm-i]'),i=Number(figure?.dataset.cmI),p=scene.comic[i];if(!field||!p)return;
    const v=e.target.value.replace(/\s+/g,' ').trim();
    if(field==='direction'){
      if(!story.adult)return;
      p.direction=comicDirection(v)?.[0]||'';
      clearTimeout(comicBind.t);comicSaveScene(story,scene);return;
    }
    if(field==='line'){p.lines[e.target.dataset.k].says=v;const say=figure.querySelectorAll('.cm-say')[e.target.dataset.k];if(say){say.lastChild.textContent=v;say.hidden=!v}}
    else p[field]=v;
    if(field==='caption'){let cap=figure.querySelector('.cm-cap');if(!cap){cap=document.createElement('span');cap.className='cm-cap';figure.querySelector('.cm-says').prepend(cap)}cap.textContent=v;cap.hidden=!v}
    clearTimeout(comicBind.t);comicBind.t=setTimeout(()=>comicSaveScene(story,scene),500);
  });
  for(const b of app.querySelectorAll('.story-scene [data-cm]'))b.onclick=()=>comicAct(b,story,scene);
  app.querySelector('.cm-note')?.addEventListener('click',e=>{const b=e.target.closest('[data-cm]');if(b)comicAct(b,story,scene)});
  void comicPaint(scene);void comicNote();
}

/* ---------- my characters: used again in every new story ---------- */
const comicMine=()=>ls.get(COMIC_CAST,[]).filter(c=>c&&typeof c.id==='string'&&typeof c.name==='string'&&typeof c.look==='string');
const comicFace=c=>`<svg class="cm-face" viewBox="14 24 92 92" aria-hidden="true"><rect x="14" y="24" width="92" height="92" fill="#d8d2c6"/>${comicPerson(c.name,c.look)}</svg>`;
function comicPickHTML(){
  const mine=comicMine();
  return `<div class="cm-cast"><span class="cm-label" id="cm-cast-l">Characters${mine.length?' <small>Pick up to 3</small>':''}</span><div class="cm-people" role="group" aria-labelledby="cm-cast-l">
    ${mine.map(c=>`<button type="button" class="cm-one" data-cm-pick="${esc(c.id)}" aria-pressed="${STORY.cast.includes(c.id)}">${comicFace(c)}<span>${esc(c.name)}</span></button>`).join('')}
    <button type="button" class="cm-one cm-new" data-cm-new><i aria-hidden="true">+</i><span>New</span></button></div>
    ${STORY.cast.length===1?`<button type="button" class="chip" data-cm-change>Change ${esc(mine.find(c=>c.id===STORY.cast[0])?.name||'')}</button>`:''}</div>`;
}
function comicWhoOpen(start,done){
  const d=document.createElement('dialog'),c={name:'',look:'',...start};d.className='cm-save cm-who';d.setAttribute('aria-labelledby','cm-who-h');
  d.innerHTML=`<form method="dialog"><div class="cm-save-h"><h3 id="cm-who-h">${c.id?'Change character':'New character'}</h3><button type="button" class="cm-x" data-x aria-label="Close"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></div>
    <div class="cm-who-b"><div class="cm-big"></div><div><label class="field">Name<input type="text" maxlength="40" required autocomplete="off" value="${esc(c.name)}" placeholder="Ren"></label>
    <label class="field">Look<textarea rows="3" maxlength="200" required placeholder="Short messy black hair, dark green hoodie, calm eyes">${esc(c.look)}</textarea></label></div></div>
    <div class="row"><button type="submit" class="btn">Save</button>${c.id?'<button type="button" class="btn alt" data-del>Delete</button>':''}</div></form>`;
  document.body.append(d);d.showModal();
  const name=d.querySelector('input'),look=d.querySelector('textarea'),show=()=>{d.querySelector('.cm-big').innerHTML=comicFace({name:name.value||'?',look:look.value})};show();d.oninput=show;name.focus();
  d.addEventListener('close',()=>d.remove());
  d.onclick=e=>{if(e.target===d||e.target.closest('[data-x]'))d.close();if(e.target.closest('[data-del]')){ls.set(COMIC_CAST,comicMine().filter(x=>x.id!==c.id));STORY.cast=STORY.cast.filter(id=>id!==c.id);d.close();done()}};
  d.querySelector('form').onsubmit=e=>{
    e.preventDefault();const saved={id:c.id||crypto.randomUUID().slice(0,8),name:name.value.trim(),look:look.value.trim()};if(!saved.name||!saved.look)return;
    const list=comicMine(),at=list.findIndex(x=>x.id===saved.id);if(at<0)list.unshift(saved);else list[at]=saved;
    ls.set(COMIC_CAST,list.slice(0,30));if(at<0&&STORY.cast.length<3)STORY.cast.push(saved.id);d.close();done(saved);
  };
}
function comicBindCast(story){
  for(const b of app.querySelectorAll('[data-cm-pick]'))b.onclick=()=>{
    const id=b.dataset.cmPick,on=STORY.cast.includes(id);if(!on&&STORY.cast.length>2)return;
    STORY.cast=on?STORY.cast.filter(x=>x!==id):[...STORY.cast,id];storyPage();app.querySelector(`[data-cm-pick="${CSS.escape(id)}"]`)?.focus();
  };
  const add=app.querySelector('[data-cm-new]'),change=app.querySelector('[data-cm-change]');
  if(add)add.onclick=()=>comicWhoOpen({},()=>storyPage());
  if(change)change.onclick=()=>comicWhoOpen(comicMine().find(c=>c.id===STORY.cast[0])||{},()=>storyPage());
  for(const b of app.querySelectorAll('[data-cm-keep]'))b.onclick=()=>{
    const c=story?.cast?.[b.dataset.cmKeep];if(!c||comicMine().some(x=>x.name===c.name))return;
    ls.set(COMIC_CAST,[{id:crypto.randomUUID().slice(0,8),name:c.name.slice(0,40),look:c.look.slice(0,200)},...comicMine()].slice(0,30));b.textContent='Saved';b.disabled=true;
  };
}
const comicCastHTML=story=>story.cast?.length?`<details class="cm-story-cast"><summary>Characters (${story.cast.length})</summary><ul>${story.cast.map((c,i)=>`<li>${comicFace(c)}<span><b>${esc(c.name)}</b><small>${esc(c.look)}</small></span>${comicMine().some(x=>x.name===c.name)?'':`<button type="button" class="chip" data-cm-keep="${i}">Save</button>`}</li>`).join('')}</ul></details>`:'';
