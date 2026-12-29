/* ---------- NEW DESIGN: the picture behind Glass ----------
   Seven to choose from: six drawn here (nothing is downloaded) and the student's own picture. The choice and the picture stay on this device.
   A website cannot see the desktop. With the same picture as the wallpaper, "Line up with my screen" puts it where the real one is, so the window looks see-through. */
const WALL_KEY='rq-wall',WALLS={city:'City · Auto',plain:'Plain'};
/* City follows the clock: morning, evening, night (owner, 28 Dec 2026). Hills, Sea and Neon moved to Scene (scene.js) */
const wallCity=()=>{const h=new Date().getHours();return h>=6&&h<17?'morning':h>=17&&h<19?'evening':'night'};
const wallK=k=>k==='city'?wallCity():k;
/* the dark tone for bars and windows, so they match the picture */
const WALL_TINT={morning:'#1f2a36',evening:'#2b2223',night:'#1b2136',sea:'#17292f',hills:'#1b2a22',neon:'#271a35'};
const ndWallSet=()=>{const w=ls.get(WALL_KEY,null)||{};return {k:w.k==='own'&&w.has||Object.hasOwn(WALLS,w.k)?w.k:'city',blur:Number.isFinite(w.blur)?Math.min(40,Math.max(0,w.blur)):20,line:w.line!==false,has:!!w.has,t:w.t||''}};
const wallKeep=o=>{const w={...ndWallSet(),...o};w.t=wallTint(w);ls.set(WALL_KEY,w)};
const wallRgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),wallHex=c=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join(''),wallMix=(a,b,p)=>wallHex(wallRgb(a).map((v,i)=>v*p+wallRgb(b)[i]*(1-p)));
const wallPlain=()=>{const s=ndScheme(),c=s==='own'?ndTones(ndOwn())[1]:SCHEMES[s][2];return s==='mono'?'#262422':wallMix(c,'#1b1b1b',.17)};
const wallTint=w=>w.k==='plain'?wallMix(wallPlain(),'#101010',.8):w.k==='own'?w.t||'#242424':WALL_TINT[wallK(w.k)];
function wallScene(k){
  const win=(x,y,w,h,lit,off,n)=>{let s='',i=n;for(let r=0;r<(h-20)/34;r++)for(let c=0;c<(w-18)/26;c++){i++;s+=`<rect x="${x+12+c*26}" y="${y+16+r*34}" width="13" height="15" fill="${(r*7+c*5+i%3)%4?off:lit}"/>`}return s};
  const town=(H,C,floor,lit,off)=>{let s='',x=0,i=0;while(x<1200){const h=H[i%H.length],w=120+i%3*30;s+=`<rect x="${x}" y="${floor-h}" width="${w}" height="${h}" fill="${C[i%C.length]}"/>`+win(x,floor-h,w,h,lit,off,i);x+=w+14;i++}return s};
  const wave=(y,h,c,d=0)=>`<path fill="${c}" d="M-60 ${y}${Array.from({length:12},(_,i)=>`q${27.5} ${(i+d)%2?h:-h} 55 0t55 0`).join('')}V840H-60z"/>`;
  return {
    morning:()=>'<rect width="1200" height="800" fill="#cfe6f2"/><linearGradient id="sk1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ec5e6"/><stop offset=".6" stop-color="#8ec5e6"/><stop offset="1" stop-color="#8ec5e6" stop-opacity="0"/></linearGradient><rect width="1200" height="390" fill="url(#sk1)"/><circle cx="300" cy="200" r="70" fill="#fff4c9"/><g fill="#fff"><ellipse cx="820" cy="150" rx="140" ry="30"/><ellipse cx="900" cy="124" rx="80" ry="32"/></g>'+town([260,330,210,370,290,240,350,280],['#7d93ad','#6c829e','#8aa0b8','#5f7591'],680,'#dcebf5','#4f6580')+'<rect y="610" width="1200" height="16" fill="#46505c"/><rect x="180" y="574" width="470" height="36" rx="7" fill="#f4f2ee"/><rect x="180" y="596" width="470" height="6" fill="#c9302c"/>'+Array.from({length:14},(_,c)=>`<circle cx="${c*95}" cy="${735+c%3*14}" r="82" fill="${c%2?'#3f7a52':'#356b47'}"/>`).join(''),
    evening:()=>'<rect width="1200" height="800" fill="#e98f5e"/><linearGradient id="sk2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d6f93"/><stop offset=".6" stop-color="#5d6f93"/><stop offset="1" stop-color="#5d6f93" stop-opacity="0"/></linearGradient><rect width="1200" height="375" fill="url(#sk2)"/><linearGradient id="sk3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b97f7d" stop-opacity="0"/><stop offset=".45" stop-color="#b97f7d"/><stop offset="1" stop-color="#b97f7d"/></linearGradient><rect y="178" width="1200" height="192" fill="url(#sk3)"/><circle cx="860" cy="420" r="80" fill="#ffd9a0"/>'+town([260,330,210,370,290,240,350,280],['#8d4f49','#7c4450','#955a4a','#6e3f4c'],680,'#ffd58a','#5a3340')+'<rect y="610" width="1200" height="16" fill="#3f2f38"/><rect x="180" y="574" width="470" height="36" rx="7" fill="#e8e4de"/><rect x="180" y="596" width="470" height="6" fill="#c9302c"/>'+Array.from({length:14},(_,c)=>`<circle cx="${c*95}" cy="${735+c%3*14}" r="82" fill="${c%2?'#2f4a3c':'#263d33'}"/>`).join(''),
    night:()=>'<rect width="1200" height="800" fill="#1a2750"/><linearGradient id="sk4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f3f78" stop-opacity="0"/><stop offset=".45" stop-color="#2f3f78"/><stop offset="1" stop-color="#2f3f78"/></linearGradient><rect y="100" width="1200" height="480" fill="url(#sk4)"/><circle cx="910" cy="170" r="74" fill="#f6ecc9"/><circle cx="884" cy="158" r="14" fill="#e3d6a8"/><circle cx="930" cy="196" r="20" fill="#e3d6a8"/>'+[[120,90],[260,170],[430,70],[600,190],[720,90],[1080,260],[1120,80],[330,260]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="#fff"/>`).join('')+town([300,220,380,260,340,200,410,280],['#141c40','#1b2550','#10173a','#202c5e'],640,'#ffd98f','#2b3870')+'<rect y="640" width="1200" height="160" fill="#1c2f66"/>'+[90,300,470,690,905,1080].map((x,i)=>`<rect x="${x}" y="650" width="34" height="${90+i%3*24}" fill="${i%2?'#e9b765':'#7f95dd'}"/>`).join(''),
    sea:()=>'<rect width="1200" height="800" fill="#7fc0d8"/><linearGradient id="sk5" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f5cfa4" stop-opacity="0"/><stop offset=".45" stop-color="#f5cfa4"/><stop offset="1" stop-color="#f5cfa4"/></linearGradient><rect y="92" width="1200" height="368" fill="url(#sk5)"/><circle cx="380" cy="380" r="86" fill="#fff3cf"/><g fill="#fff"><ellipse cx="820" cy="140" rx="150" ry="34"/><ellipse cx="900" cy="112" rx="90" ry="36"/><ellipse cx="150" cy="190" rx="110" ry="24"/></g><path fill="#4f8f88" d="M760 460c60-70 130-90 210-60 60-50 130-40 230 20v40z"/><rect y="452" width="1200" height="348" fill="#1f7f95"/>'+wave(520,12,'#2a93a6')+wave(590,16,'#1a7389',1)+wave(660,18,'#125c72')+'<path fill="#e6c592" d="M0 730c300-50 760 20 1200-40v110H0z"/><path fill="#fff" d="M560 400v96h-70z"/><path fill="#c9472b" d="M470 504h130l-22 26h-84z"/>',
    hills:()=>'<rect width="1200" height="800" fill="#9fd0e4"/><linearGradient id="sk6" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1e2ae" stop-opacity="0"/><stop offset=".45" stop-color="#f1e2ae"/><stop offset="1" stop-color="#f1e2ae"/></linearGradient><rect y="140" width="1200" height="320" fill="url(#sk6)"/><circle cx="840" cy="300" r="70" fill="#fff6d2"/><path fill="#8bbd8b" d="M0 430c200-120 330-90 520-10s420 20 680-90v470H0z"/><path fill="#5d9c68" d="M0 540c260-130 460-60 640-10s330 0 560-90v360H0z"/><path fill="#3b7d50" d="M0 650c200-70 420-90 640-20s360 40 560-40v210H0z"/>'+[[90,560],[170,590],[1040,540],[960,580],[1120,570],[420,600]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="44" fill="#256b3a"/><rect x="${x-6}" y="${y+30}" width="12" height="50" fill="#5b4028"/>`).join('')+'<path fill="#1f5232" d="M0 740c300-60 700-10 1200-50v110H0z"/>',
    neon:()=>'<rect width="1200" height="800" fill="#34175c"/><linearGradient id="sk7" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#241046"/><stop offset=".6" stop-color="#241046"/><stop offset="1" stop-color="#241046" stop-opacity="0"/></linearGradient><rect width="1200" height="360" fill="url(#sk7)"/>'+town([420,520,360,560,460,400],['#1b0c38','#25124a','#160930'],700,'#ff9bd0','#41246f')+[[70,250,36,210,'#ff4f9a'],[250,330,130,48,'#4fd8ff'],[470,210,40,250,'#ffc94f'],[640,360,150,54,'#a56bff'],[880,260,38,220,'#4fffc4'],[1010,340,130,46,'#ff6b5a']].map(([x,y,w,h,c])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${c}"/>`).join('')+'<rect y="700" width="1200" height="100" fill="#1a0b33"/>'+[[60,'#ff4f9a'],[270,'#4fd8ff'],[480,'#ffc94f'],[690,'#a56bff'],[890,'#4fffc4']].map(([x,c])=>`<rect x="${x}" y="712" width="60" height="70" fill="${c}"/>`).join('')
  }[wallK(k)]();
}
/* Hills, Sea and Neon as a Scene picture: drawn here, no blur or darkening */
const SCENE_DRAWN=['hills','sea','neon'];
const sceneArt=k=>`url('data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice">${wallScene(k)}</svg>`).replace(/'/g,'%27')}')`;
function sceneArtApply(root){const p=root.dataset.pic;if(SCENE_DRAWN.includes(p))root.style.setProperty('--bl-art',sceneArt(p));else root.style.removeProperty('--bl-art')}
/* a drawn scene as a background picture. dim = how dark, so white words stay easy to read */
const WALL_DIM={morning:.5,evening:.5,night:.3,sea:.56,hills:.58,neon:.42};
function ndWall(k='evening',blur=20,dim){
  if(k==='plain')return `linear-gradient(${wallPlain()},${wallPlain()})`;
  const d=(dim??WALL_DIM[wallK(k)])+(dim===undefined&&blur<8?.08:0);
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice"><filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${blur}"/></filter><g${blur?' filter="url(#b)"':''}>${wallScene(k)}</g><rect width="1200" height="800" fill="#120d0f" opacity="${d}"/></svg>`)}")`;
}
/* ---------- the student's own picture: kept in this browser, softened once and then shown as it is, so it costs nothing while you use the page ---------- */
let WALL_DB=null,WALL_PIC=null,WALL_URL='',WALL_BUSY=0,WALL_SIZE=null,WALL_AT='';
const wallDb=()=>WALL_DB??=new Promise((ok,no)=>{const r=indexedDB.open('lockinlah-wall',1);r.onupgradeneeded=()=>r.result.createObjectStore('p');r.onsuccess=()=>ok(r.result);r.onerror=()=>{WALL_DB=null;no(r.error)}});
const wallStore=async(mode,fn)=>{const db=await wallDb();return new Promise((ok,no)=>{const t=db.transaction('p',mode),q=fn(t.objectStore('p'));t.oncomplete=()=>ok(q.result);t.onerror=()=>no(t.error)})};
async function wallOwn(root,quick){
  const job=++WALL_BUSY,s=ndWallSet(),blur=quick??s.blur;
  try{
    if(!WALL_PIC){const b=await wallStore('readonly',o=>o.get('own'));if(!b)throw Error('gone');WALL_PIC=await createImageBitmap(b)}
    const p=WALL_PIC,k=Math.min(1,(quick===undefined?1600:900)/Math.max(p.width,p.height)),w=Math.round(p.width*k),h=Math.round(p.height*k),c=document.createElement('canvas'),x=c.getContext('2d'),b=blur*w/1200;
    c.width=w;c.height=h;
    if(b>=1&&'filter' in x)x.filter=`blur(${b}px)`;
    if(b>=1&&!('filter' in x)){const f=Math.max(1,b/2),t=document.createElement('canvas');t.width=Math.max(8,w/f);t.height=Math.max(8,h/f);t.getContext('2d').drawImage(p,0,0,t.width,t.height);x.drawImage(t,0,0,w,h)}
    else x.drawImage(p,-2*b,-2*b,w+4*b,h+4*b);
    x.filter='none';
    /* how bright it is decides how much it is darkened */
    const t=document.createElement('canvas');t.width=t.height=12;const tx=t.getContext('2d',{willReadFrequently:true});tx.drawImage(c,0,0,12,12);const d=tx.getImageData(0,0,12,12).data;let r=0,g=0,bl=0;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];bl+=d[i+2]}r/=144;g/=144;bl/=144;
    const lum=(.2126*r+.7152*g+.0722*bl)/255;x.fillStyle=`rgba(14,12,13,${Math.min(.74,Math.max(.3,1-.3/Math.max(.05,lum))+(blur<8?.06:0)).toFixed(2)})`;x.fillRect(0,0,w,h);
    const file=await new Promise(ok=>c.toBlob(ok,'image/webp',.88));if(job!==WALL_BUSY||!file||ndLook()!=='glass'||ndWallSet().k!=='own')return;
    const url=URL.createObjectURL(file),old=WALL_URL;WALL_URL=url;WALL_SIZE=[p.width,p.height];tickCheck();
    const pre=new Image();pre.src=url;await pre.decode().catch(()=>{});if(job!==WALL_BUSY){URL.revokeObjectURL(url);return}
    root.style.setProperty('--wall',`url("${url}")`);if(old)setTimeout(()=>URL.revokeObjectURL(old),500);
    const tint=wallMix(wallHex([r,g,bl]),'#141414',.16);root.style.setProperty('--wt',tint);if(quick===undefined&&tint!==s.t)ls.set(WALL_KEY,{...s,t:tint});
    WALL_AT='';wallLine();document.querySelectorAll('[data-wall-own]').forEach(e=>{e.style.backgroundImage=`url("${url}")`});
  }catch(e){if(job===WALL_BUSY&&e.message==='gone'){wallKeep({k:'city',has:false});ndApplyLook(root);if(VIEW==='settings')settings()}}
}
/* the picture sits where the same wallpaper sits on the screen, and stays there when the window moves */
const wallCanLine=()=>matchMedia('(hover:hover) and (pointer:fine)').matches;
function wallLine(){
  const root=document.documentElement,s=ndWallSet(),on=root.dataset.look==='glass'&&s.k==='own'&&s.line&&WALL_SIZE&&wallCanLine();
  if(!on){if(WALL_AT){WALL_AT='';root.style.removeProperty('--wallp');root.style.removeProperty('--walls')}return}
  const edge=Math.max(0,(outerWidth-innerWidth)/2),left=window.screenX-(screen.availLeft||0)+(edge<20?edge:0),top=window.screenY-(screen.availTop||0)+Math.max(0,outerHeight-innerHeight-(edge<20?edge:0)),k=Math.max(screen.width/WALL_SIZE[0],screen.height/WALL_SIZE[1]),w=WALL_SIZE[0]*k,h=WALL_SIZE[1]*k;
  const at=`${Math.round((screen.width-w)/2-left)}px ${Math.round((screen.height-h)/2-top)}px`,size=`${Math.round(w)}px ${Math.round(h)}px`;
  if(at+size===WALL_AT)return;WALL_AT=at+size;root.style.setProperty('--wallp',at);root.style.setProperty('--walls',size);
}
tickWhile(wallLine,250,()=>!!WALL_SIZE);addEventListener('resize',()=>WALL_SIZE&&wallLine());
function wallApply(root,look){
  sceneArtApply(root);
  if(look!=='glass'){for(const k of ['--wall','--wt','--wallp','--walls'])root.style.removeProperty(k);WALL_AT='';return}
  const s=ndWallSet();root.style.setProperty('--wt',wallTint(s));
  if(s.k==='own'){if(WALL_URL)root.style.setProperty('--wall',`url("${WALL_URL}")`);else root.style.removeProperty('--wall');void wallOwn(root)}
  else{WALL_BUSY++;root.style.setProperty('--wall',ndWall(s.k,s.blur));WALL_CITY=wallK(s.k);wallLine()}
}
let WALL_CITY='';setInterval(()=>{if(NEW_DESIGN&&document.documentElement.dataset.look==='glass'&&ndWallSet().k==='city'&&wallCity()!==WALL_CITY)applyTheme()},60000);
async function wallTake(file){
  const say=t=>{const e=document.getElementById('wl-say');if(e)e.textContent=t};
  if(!file)return;if(!file.type.startsWith('image/'))return say('That is not a picture.');
  try{
    say('Opening your picture…');
    const p=await createImageBitmap(file),k=Math.min(1,2560/Math.max(p.width,p.height)),c=document.createElement('canvas');c.width=Math.round(p.width*k);c.height=Math.round(p.height*k);c.getContext('2d').drawImage(p,0,0,c.width,c.height);
    const b=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.92));await wallStore('readwrite',o=>o.put(b,'own'));WALL_PIC=await createImageBitmap(b);
    ls.set(WALL_KEY,{...ndWallSet(),k:'own',has:true,t:''});if(typeof wallOverScene==='function')wallOverScene();applyTheme();lookRedraw('[data-wall-pick="own"]');
  }catch{say('That picture could not be opened. Try a JPG or PNG.')}
}
