const GAMES=[{a:'anime-hub',icon:'tv',name:'Anime',desc:'Anime quiz, K Sing and watch.'},{a:'chess',icon:'chess',name:'Chess',desc:'3D & 2D · Solo, local or online.'},{a:'guitar',icon:'music',name:'Guitar',desc:'Chord diagrams, playback & mic tuner.'},{a:'mrt',icon:'map',name:'Direction Map',desc:'MRT map, route finder & live bus arrivals.'}];
const ANIME_GAME_KEYS=['anime-play','arc-karaoke','arc-rhythm'];
const GAME_LAST='amlq-last-game',GAME_TINT={'anime-hub':'#f472b6','anime-play':'#f472b6',chess:'#a78bfa',guitar:'#f59e0b',mrt:'#10b981',manga:'#38bdf8',puz:'#34d399','arc-karaoke':'#fbbf24','arc-rhythm':'#fb7185'};
function gameTileHTML(a,icon,name,desc,key=a,last=''){
  const recent=last===key||(key==='anime-hub'&&ANIME_GAME_KEYS.includes(last));
  return `<button type="button" class="gm-tile${recent?' gm-last':''}" data-a="${a}" data-gk="${key}" style="--tc:${GAME_TINT[key]||'var(--co)'}">
    <span class="gm-tile-top" aria-hidden="true"><span class="gm-ic">${ic(icon)}</span></span>
    <b>${esc(name)}</b><span class="gm-desc">${esc(desc)}</span>${recent?'<span class="gm-badge">Last played</span>':''}
  </button>`;
}
const FUN_FOLDERS_KEY='amlq-fun-folders-v1';
let FUN_EDIT=false,FUN_CUR_FOLDER='';
const GUEST_FUN=['anime-play','ksing','chess','puzzles','tcg','jutsu','fog','booth','dance','ice-breaker','board-games','sports','piano','courts','weather','read','news','learn','lang','guitar','mrt','analytics'];
GUEST_FUN.push('sg-drive');
function funAllCatalog(){
  const guest=signedOutVisitor(),may=x=>window.canAccessView?.(x.id)!==false;
  const list=[
    {id:'anime-play',a:'anime-play',ic:'tv',name:'Anime Quiz',desc:'Scenes, characters & openings',color:'#f472b6',cat:'Game'},
    {id:'chess',a:'chess',ic:'chess',name:'Chess',desc:'3D or 2D board · Solo, local or online',color:'#a78bfa',cat:'Game'},
    {id:'puzzles',a:'arc-'+arcPuzLast(),ic:'puzzle',name:'Puzzles',desc:'Sudoku, Mines & Block Drop',color:'#34d399',cat:'Game'}
  ];
  list.splice(1,0,{id:'ksing',a:'arc-karaoke',ic:'music',name:'K Sing',desc:'Lyrics, Phone Mic & 4-lane Rhythm',color:'#fbbf24',cat:'Game'});
  list.push(
    {id:'manga',a:'manga',ic:'book',name:'Manga',desc:'Mihon-style reader, Library, Browse & local CBZ/ZIP.',color:'#38bdf8',cat:'Entertainment'},
    {id:'anime-watch',a:'anime-watch',ic:'tv',name:'Anime',desc:'Catalog, trailers, episodes & watch history.',color:'#f472b6',cat:'Entertainment'},
    ...(bonusQuizOwner()?[{id:'watch-folder',a:'restricted-anime-bonus-tab',ic:'film',name:'Smart Watch Folder',desc:'Local anime folder, scene quiz & clip compiler.',color:'#a78bfa',cat:'Entertainment'}]:[]),
    {id:'tcg',a:'tcg',ic:'star',name:'Pocket TCG',desc:'Themed booster packs, evolutions, Trainers & battles',color:'#f97316',cat:'Game'},
    /* one page with three tabs. Fog Mirror only has its own card when the owner has turned the other two off */
    {id:'jutsu',a:'jutsu',ic:'zap',name:'Anime Cam',desc:'Anime Jutsu, Fog Mirror & Anime Character',color:'#a855f7',cat:'Game'},
    ...(window.canAccessView?.('jutsu')===false?[{id:'fog',a:'fog',ic:'sparkles',name:'Fog Mirror',desc:'Pinch to draw on steamy glass · Palm wipe · Breathe to fog',color:'#7dd3fc',cat:'Game'}]:[]),
    {id:'booth',a:'booth',ic:'film',name:'Photo Booth',desc:'Take a photo strip, add a frame & save it',color:'#f6c9d4',cat:'Game'},
    {id:'dance',a:'nav:dance',ic:'music',name:'Dance',desc:'Copy the moves and the camera scores you',color:'#b5a4e8',cat:'Game'},
    {id:'board-games',a:'nav:board-games',ic:'users',name:'Board Games',desc:'Connect 4, Tic-tac-toe, Colour Clash, Poker, Island Tycoon and Mystery Manor',color:'#2f5bd8',cat:'Game'},
    {id:'sports',a:'nav:sports',ic:'zap',name:'Sports',desc:'Bowling, Pool, Table Tennis and Soccer',color:'#16a34a',cat:'Game'},
    {id:'ice-breaker',a:'nav:ice-breaker',ic:'users',name:'Ice Breaker',desc:'Quick games for a new class or group',color:'#e2ad27',cat:'Game'},
    {id:'weather',a:'nav:weather',ic:'map',name:'Weather',desc:'3D Singapore map with live weather and pretend disasters',color:'#7cc4ff',cat:'Tool'},
    {id:'sg-drive',a:'nav:sg-drive',ic:'map',name:'SG Drive',desc:'Live 3D wallpaper of a car cruising across Singapore',color:'#38bdf8',cat:'Tool'},
    {id:'cooking',a:'nav:cooking',ic:'list',name:'Cooking Guide',desc:'Turn a cooking video into ingredients and steps to tick off',color:'#f59e0b',cat:'Tool'},
    {id:'courts',a:'nav:courts',ic:'map',name:'Court Finder',desc:'Free ActiveSG courts and your bookings',color:'#8fd6b1',cat:'Tool'},
    ...(FEAT.story&&FEAT.ai?[{id:'story',a:'story-open',ic:'book',name:'AI Story',desc:'Make your own comic. You choose what happens',color:'#f472b6',cat:'Game'}]:[]),
    {id:'read',a:'nav:read',ic:'book',name:'Bible',desc:'Five minutes of the Bible a day, with plans',color:'#8fb7a3',cat:'Tool'},
    {id:'news',a:'nav:news',ic:'list',name:'News',desc:'The day’s Singapore news, bad news first',color:'#c9707f',cat:'Tool'},
    {id:'learn',a:'nav:learn',ic:'sparkles',name:'Learn Something New',desc:'One new thing a day, not for school',color:'#e2ad27',cat:'Tool'},
    {id:'piano',a:'nav:piano',ic:'music',name:'Piano',desc:'Play with your keyboard and learn songs',color:'#8db4e8',cat:'Tool'},
    {id:'anime-list',a:'nav:anime-list',ic:'list',name:'My List',desc:'Track anime and manga with Kitsu, AniList or MyAnimeList',color:'#f0a8a0',cat:'Tool'},
    {id:'lang',a:'lang',ic:'book',name:'Languages',desc:'Japanese, Korean & Spanish lessons, match & speak',color:'#22c55e',cat:'Tool'},
    {id:'analytics',a:'analytics',ic:'search',name:'Analytics',desc:'Find songs and videos that do not play',color:'#38bdf8',cat:'Tool'},
    {id:'guitar',a:'guitar',ic:'music',name:'Guitar',desc:'Fretboard synth, progressions & mic tuner',color:'#f59e0b',cat:'Tool'},
    {id:'mrt',a:'mrt',ic:'map',name:'Direction Map',desc:'Bus, MRT and walking directions',color:'#10b981',cat:'Tool'},
    {id:'noema',a:'nav:noema',ic:'sparkles',name:'Revi',desc:'Talk to your AI guide, with voice and sound',color:'#ba78ff',cat:'Page'},
    {id:'overview',a:'nav:overview',ic:'folder',name:'Overview',desc:'Progress rings, deadlines & next to-do',color:'#60a5fa',cat:'Page'},
    {id:'home',a:'nav:home',ic:'book',name:'Quiz',desc:'Practice questions & Unlimited mode',color:'#818cf8',cat:'Page'},
    {id:'proj',a:'nav:proj',ic:'folder',name:'Projects',desc:'Manage all your study modules',color:'#38bdf8',cat:'Page'},
    {id:'files',a:'nav:files',ic:'obsidian',name:'Files',desc:'Local notes, PDFs, slides & mobile sync',color:'#a855f7',cat:'Page'},
    {id:'tracker',a:'nav:tracker',ic:'list',name:'Tracker',desc:'Project steps & to-do checklist',color:'#34d399',cat:'Page'},
    {id:'timetable',a:'nav:timetable',ic:'cal',name:'Timetable',desc:'Semester calendar & test deadlines',color:'#fb923c',cat:'Page'},
    {id:'note',a:'nav:note',ic:'file',name:'Note',desc:'Quick notes & reminder alerts',color:'#fbbf24',cat:'Page'},
    {id:'friends',a:'nav:friends',ic:'users',name:'Friends',desc:'Chat, invite links & streak nudges',color:'#f472b6',cat:'Page'},
    {id:'leaderboard',a:'nav:leaderboard',ic:'trophy',name:'Leaderboard',desc:'Top coins & study rankings',color:'#eab308',cat:'Page'},
    {id:'profile',a:'nav:profile',ic:'user',name:'Profile',desc:'Account, stats & preferences',color:'#94a3b8',cat:'Page'},
    {id:'settings',a:'nav:settings',ic:'gear',name:'Settings',desc:'Themes, AI models, features & backup',color:'#94a3b8',cat:'Page'},
    {id:'help',a:'nav:help',ic:'help',name:'Help',desc:'Guide, features, updates & feedback',color:'#94a3b8',cat:'Page'}
  );
  /* signed out: only what works without an account and the owner allows */
  return guest?list.filter(x=>GUEST_FUN.includes(x.id)&&may(x)):list.filter(may);
}
function funCatalog(){return funAllCatalog()}
const MUSIC_PAGES=['guitar','dance','piano'];
const musicFolder=()=>({id:'music',name:'Music',ic:'music',items:[...MUSIC_PAGES]});
/* Anime Quiz and Anime Cam (with Fog Mirror) share one Anime folder (owner asked, 28 Dec 2026) */
const ANIME_PAGES=['anime-play','jutsu','fog'];
const animeFolder=()=>({id:'anime',name:'Anime',ic:'sparkles',items:[...ANIME_PAGES]});
function funDefaultFolders(){
  return [
    animeFolder(),
    {id:'games',name:'Games',ic:'game',items:['ksing','chess','tcg','booth','puzzles','board-games','sports','ice-breaker','story']},
    {id:'entertainment',name:'Entertainment',ic:'film',items:['manga','anime-watch','anime-list','watch-folder']},
    musicFolder(),
    {id:'tools',name:'Offline Tools',ic:'map',items:['read','news','learn','lang','analytics','mrt','courts','weather','sg-drive','cooking']}
  ];
}
function funLoadFolders(){
  const saved=ls.get(FUN_FOLDERS_KEY,null);
  const list=Array.isArray(saved)&&saved.length?saved:funDefaultFolders();
  /* Enforce single-folder ownership so no item appears duplicated across two folders */
  const seen=new Set();
  for(const f of list){
    f.items=(f.items||[]).filter(id=>{if(seen.has(id))return false;seen.add(id);return true});
  }
  // Card layouts already include these defaults. Do not re-add pages the user removed.
  const legacy=saved&&!list.some(f=>Array.isArray(f.layout));
  if(legacy&&!ls.get('amlq-fun-seed-v45',false)){
    const g=list.find(f=>f.id==='games')||list[0];
    const t=list.find(f=>f.id==='tools')||list[list.length-1];
    if(g&&!seen.has('tcg')){g.items.push('tcg');seen.add('tcg')}
    if(t&&!seen.has('lang')){t.items.push('lang');seen.add('lang')}
    ls.set('amlq-fun-seed-v45',true);
    funSaveFolders(list);
  }
  if(legacy&&!ls.get('amlq-fun-seed-analytics',false)){
    const t=list.find(f=>f.id==='tools')||list[list.length-1];
    if(t&&!seen.has('analytics')){t.items.push('analytics');seen.add('analytics')}
    ls.set('amlq-fun-seed-analytics',true);
    funSaveFolders(list);
  }
  if(legacy&&!ls.get('amlq-fun-seed-jutsu',false)){
    const g=list.find(f=>f.id==='games')||list[0];
    if(g&&!seen.has('jutsu')){g.items.push('jutsu');seen.add('jutsu')}
    ls.set('amlq-fun-seed-jutsu',true);
    funSaveFolders(list);
  }
  if(legacy&&!ls.get('amlq-fun-seed-fog',false)){
    const g=list.find(f=>f.id==='games')||list[0];
    if(g&&!seen.has('fog')){g.items.push('fog');seen.add('fog')}
    ls.set('amlq-fun-seed-fog',true);
    funSaveFolders(list);
  }
  if(legacy&&!ls.get('amlq-fun-seed-booth',false)){
    const g=list.find(f=>f.id==='games')||list[0];
    if(g&&!seen.has('booth')){g.items.push('booth');seen.add('booth')}
    ls.set('amlq-fun-seed-booth',true);
    funSaveFolders(list);
  }
  if(legacy&&!ls.get('amlq-fun-seed-453',false)){
    for(const [folder,id] of [['games','dance'],['tools','read'],['entertainment','anime-list']]){
      const g=list.find(f=>f.id===folder)||list[0];
      if(g&&!seen.has(id)){g.items.push(id);seen.add(id)}
    }
    ls.set('amlq-fun-seed-453',true);
    funSaveFolders(list);
  }
  if(legacy&&!ls.get('amlq-fun-seed-473',false)){
    for(const [folder,id] of [['games','ice-breaker'],['tools','courts']]){
      const g=list.find(f=>f.id===folder)||list[0];
      if(g&&!seen.has(id)){g.items.push(id);seen.add(id)}
    }
    ls.set('amlq-fun-seed-473',true);
    funSaveFolders(list);
  }
  if(legacy&&FEAT.story&&!ls.get('amlq-fun-seed-story',false)){
    const g=list.find(f=>f.id==='games')||list[0];
    if(g&&!seen.has('story')){g.items.push('story');seen.add('story')}
    ls.set('amlq-fun-seed-story',true);
    funSaveFolders(list);
  }
  if(legacy&&!ls.get('amlq-fun-seed-482',false)){
    const g=list.find(f=>f.id==='tools')||list[0];
    if(g&&!seen.has('news')){g.items.push('news');seen.add('news')}
    ls.set('amlq-fun-seed-482',true);
    funSaveFolders(list);
  }
  if(legacy&&!ls.get('amlq-fun-seed-498',false)){
    const g=list.find(f=>f.id==='tools')||list[0];
    if(g)for(const id of ['learn','piano'])if(!seen.has(id)){g.items.push(id);seen.add(id)}
    ls.set('amlq-fun-seed-498',true);
    funSaveFolders(list);
  }
  // Move existing shortcuts once. Later changes made in the folder editor take priority.
  if(saved&&!list.some(f=>f.id==='music')&&!ls.get('amlq-fun-seed-music',false)){
    for(const f of list)f.items=f.items.filter(id=>!MUSIC_PAGES.includes(id));
    list.push(musicFolder());
    funSaveFolders(list);
  }
  if(NEW_DESIGN&&areasOn())for(const f of list)if(f.id==='tools')f.items=f.items.filter(id=>id!=='analytics'); // Analytics is on Home
  if(saved&&!list.some(f=>f.id==='anime')){ // Anime Quiz and Anime Cam always live in the one Anime folder (it was missing on a synced device: owner, 28 Dec 2026)
    for(const f of list)f.items=f.items.filter(id=>!ANIME_PAGES.includes(id));
    for(let i=list.length-1;i>=0;i--)if(list[i].id==='games'&&!list[i].items.length)list.splice(i,1); // the old Games folder held only these
    list.unshift(animeFolder());
    ls.set('amlq-fun-seed-anime',true);funSaveFolders(list);
  }
  if(saved&&!ls.get('amlq-fun-seed-sports',false)){ // add the new Sports tile next to Board Games once
    if(!seen.has('sports')){const f=list.find(x=>x.items.includes('board-games'))||list.find(x=>x.id==='games')||list[0];if(f){const i=f.items.indexOf('board-games');f.items.splice(i<0?f.items.length:i+1,0,'sports');seen.add('sports')}}
    ls.set('amlq-fun-seed-sports',true);funSaveFolders(list);
  }
  if(saved&&!ls.get('amlq-fun-seed-sg-drive',false)){
    if(!seen.has('sg-drive')){const f=list.find(x=>x.items.includes('weather'))||list.find(x=>x.id==='tools')||list[list.length-1];if(f){const i=f.items.indexOf('weather');f.items.splice(i<0?f.items.length:i+1,0,'sg-drive');seen.add('sg-drive')}}
    ls.set('amlq-fun-seed-sg-drive',true);funSaveFolders(list);
  }
  return list;
}
function funSaveFolders(list){
  if(list.some(f=>f.id==='music'))ls.set('amlq-fun-seed-music',true);
  ls.set(FUN_FOLDERS_KEY,list);
}
function openFunPagePicker(targetFolderId,onDone){
  document.getElementById('fun-pick-bd')?.remove();
  const all=funAllCatalog();
  const folders=funLoadFolders();
  let selFolder=targetFolderId||folders[0]?.id||'games';
  let q='',activeIdx=0;
  const bd=document.createElement('div');bd.id='fun-pick-bd';bd.className='ov-mbd';
  const render=()=>{
    const term=q.trim().toLowerCase();
    const list=all.filter(x=>!term||x.name.toLowerCase().includes(term)||x.cat.toLowerCase().includes(term)||x.desc.toLowerCase().includes(term));
    activeIdx=Math.max(0,Math.min(activeIdx,Math.max(0,list.length-1)));
    const curF=folders.find(f=>f.id===selFolder)||folders[0];
    const inCur=new Set(curF?.items||[]);
    const ownerOf=new Map();
    folders.forEach(f=>(f.items||[]).forEach(id=>{if(!ownerOf.has(id))ownerOf.set(id,f)}));
    bd.innerHTML=`<div class="ov-mcard" role="dialog" aria-modal="true" style="max-width:520px;padding:0;overflow:hidden">
      <div class="row" style="padding:10px 14px;border-bottom:1px solid var(--line);align-items:center;gap:8px;flex-wrap:nowrap">
        <span class="mut" style="display:inline-flex">${ic('search')}</span>
        <input id="fun-pick-q" type="search" value="${esc(q)}" placeholder="Search any page, game, or tool…" autocomplete="off" style="flex:1;border:0;background:transparent;color:var(--ink);font-size:14.5px;outline:none;min-height:32px">
        <button type="button" class="chip" id="fun-pick-esc" style="min-height:28px;padding:2px 9px;font-size:12px">Esc</button>
      </div>
      ${!targetFolderId&&folders.length>1?`<div class="row" style="padding:8px 14px;border-bottom:1px solid var(--line);gap:8px;align-items:center;font-size:12.5px"><span class="mut">Add to folder:</span><select id="fun-pick-dst" style="flex:1;min-height:32px;border-radius:8px;padding:4px 8px;background:var(--bg);color:var(--ink);border:1px solid var(--line)">${folders.map(f=>`<option value="${esc(f.id)}"${f.id===selFolder?' selected':''}>${esc(f.name)}</option>`).join('')}</select></div>`:''}
      <div style="max-height:min(54dvh,380px);overflow-y:auto;padding:6px">
        ${list.length?list.map((it,idx)=>{
          const existing=ownerOf.get(it.id);
          const badge=inCur.has(it.id)?'<span class="tag" style="font-size:11px">Added ✓</span>'
            :existing?`<span class="tag" style="font-size:11px;border-color:color-mix(in srgb,#fbbf24 55%,var(--line));color:#fbbf24">In ${esc(existing.name)}</span>`
            :`<span class="tag" style="font-size:11px">${esc(it.cat)}</span>`;
          return `<button type="button" data-fp-id="${esc(it.id)}" style="width:100%;display:flex;align-items:center;gap:10px;padding:9px 12px;border:0;border-radius:10px;background:${idx===activeIdx?'color-mix(in srgb,var(--co) 16%,transparent)':'transparent'};color:var(--ink);cursor:pointer;text-align:left">
          <span style="display:inline-flex;color:${it.color};flex:none">${ic(it.ic)}</span>
          <span style="flex:1;min-width:0"><b style="display:block;font-size:13.5px">${esc(it.name)}</b><span class="mut" style="font-size:11.5px">${esc(it.desc)}</span></span>
          ${badge}
        </button>`;
        }).join(''):'<p class="mut" style="padding:18px;text-align:center;margin:0">No matching page found.</p>'}
      </div>
      <div class="row" style="padding:8px 14px;border-top:1px solid var(--line);justify-content:space-between;font-size:11.5px"><span class="mut">Adding to <b>${esc(curF?.name||'Folder')}</b></span><span class="mut">Click or Enter to add</span></div>
    </div>`;
    const inp=bd.querySelector('#fun-pick-q');
    if(inp){inp.focus();inp.setSelectionRange(inp.value.length,inp.value.length);inp.addEventListener('input',()=>{q=inp.value;activeIdx=0;render()})}
    bd.querySelector('#fun-pick-esc')?.addEventListener('click',()=>bd.remove());
    bd.querySelector('#fun-pick-dst')?.addEventListener('change',e=>{selFolder=e.target.value;render()});
    const addItem=id=>{
      const fl=funLoadFolders(),dst=fl.find(f=>f.id===selFolder)||fl[0];
      if(!dst||dst.items.includes(id)){bd.remove();return}
      const prev=fl.find(f=>f.id!==dst.id&&(f.items||[]).includes(id));
      const meta=all.find(x=>x.id===id);
      const commit=()=>{
        const fl2=funLoadFolders(),dst2=fl2.find(f=>f.id===dst.id)||fl2[0];
        fl2.forEach(f=>{f.items=(f.items||[]).filter(x=>x!==id)});
        if(dst2&&!dst2.items.includes(id))dst2.items.push(id);
        funSaveFolders(fl2);bd.remove();if(typeof onDone==='function')onDone();
      };
      if(prev){
        bd.remove();
        showModal(`Move ${meta?.name||id}?`,`<p style="margin:0;line-height:1.45"><b>${esc(meta?.name||id)}</b> is already in <b>${esc(prev.name)}</b>.<br><br>Adding it to <b>${esc(dst.name)}</b> will remove it from <b>${esc(prev.name)}</b> so it doesn’t appear twice.</p>`,'Move here',commit);
        return;
      }
      commit();
    };
    bd.querySelectorAll('[data-fp-id]').forEach(b=>b.addEventListener('click',()=>addItem(b.dataset.fpId)));
    inp?.addEventListener('keydown',e=>{
      if(e.key==='Escape'){bd.remove()}
      else if(e.key==='ArrowDown'){e.preventDefault();activeIdx=Math.min(list.length-1,activeIdx+1);render()}
      else if(e.key==='ArrowUp'){e.preventDefault();activeIdx=Math.max(0,activeIdx-1);render()}
      else if(e.key==='Enter'&&list[activeIdx]){e.preventDefault();addItem(list[activeIdx].id)}
    });
  };
  bd.onclick=e=>{if(e.target===bd)bd.remove()};
  document.body.append(bd);render();
}
function bindFunDragDrop(root,onRedraw){
  let dragItem=null,dragFolder=null;
  root.querySelectorAll('[data-fun-drag-item]').forEach(el=>{
    el.addEventListener('dragstart',e=>{
      e.stopPropagation();
      const [fi,id]=el.dataset.funDragItem.split(':');
      dragItem={fi:Number(fi),id};dragFolder=null;
      el.classList.add('dragging');
      try{e.dataTransfer.setData('text/plain',el.dataset.funDragItem);e.dataTransfer.effectAllowed='move'}catch{}
    });
    el.addEventListener('dragend',()=>{el.classList.remove('dragging');root.querySelectorAll('.drop-over').forEach(x=>x.classList.remove('drop-over'));dragItem=null});
    el.addEventListener('dragover',e=>{if(!dragItem)return;e.preventDefault();e.stopPropagation();el.classList.add('drop-over')});
    el.addEventListener('dragleave',()=>el.classList.remove('drop-over'));
    el.addEventListener('drop',e=>{
      if(!dragItem)return;e.preventDefault();e.stopPropagation();el.classList.remove('drop-over');
      const [tfiStr,tid]=el.dataset.funDragItem.split(':'),tfi=Number(tfiStr);
      if(dragItem.fi===tfi&&dragItem.id===tid)return;
      const fl=funLoadFolders();
      if(!fl[dragItem.fi]||!fl[tfi])return;
      fl[dragItem.fi].items=(fl[dragItem.fi].items||[]).filter(x=>x!==dragItem.id);
      const arr=fl[tfi].items||[];
      const at=arr.indexOf(tid);
      if(at>=0)arr.splice(at,0,dragItem.id);else arr.push(dragItem.id);
      fl[tfi].items=arr;funSaveFolders(fl);dragItem=null;onRedraw();
    });
  });
  root.querySelector('[data-fun-cancel]')?.addEventListener('click',()=>{try{const old=JSON.parse(FUN_KEEP);if(Array.isArray(old))funSaveFolders(old)}catch{}FUN_EDIT=false;onRedraw()});
  root.querySelectorAll('[data-fi-mv]').forEach(b=>b.addEventListener('click',()=>{ // the arrows work on phones too, where dragging does not
    const [fi,id,to]=b.dataset.fiMv.split(':'),fl=funLoadFolders(),arr=fl[+fi]?.items||[],x=arr.indexOf(id),y=arr.indexOf(to);if(x<0||y<0)return;
    arr[x]=to;arr[y]=id;funSaveFolders(fl);onRedraw();
    const row=document.querySelector(`[data-fun-drag-item="${CSS.escape(fi+':'+id)}"]`);(row?.querySelector(`[data-dir=${b.dataset.dir}]:not(:disabled)`)||row?.querySelector('[data-fi-mv]:not(:disabled)'))?.focus();
  }));
  root.querySelectorAll('[data-fun-folder-idx]').forEach(sec=>{
    const fi=Number(sec.dataset.funFolderIdx);
    sec.addEventListener('dragstart',e=>{
      if(e.target.closest('[data-fun-drag-item]'))return;
      dragFolder=fi;dragItem=null;sec.style.opacity='.55';
      try{e.dataTransfer.setData('text/plain','folder:'+fi);e.dataTransfer.effectAllowed='move'}catch{}
    });
    sec.addEventListener('dragend',()=>{sec.style.opacity='';root.querySelectorAll('.drop-over').forEach(x=>x.classList.remove('drop-over'));dragFolder=null});
    sec.addEventListener('dragover',e=>{if(dragItem===null&&dragFolder===null)return;e.preventDefault();sec.classList.add('drop-over')});
    sec.addEventListener('dragleave',()=>sec.classList.remove('drop-over'));
    sec.addEventListener('drop',e=>{
      e.preventDefault();sec.classList.remove('drop-over');
      const fl=funLoadFolders();
      if(dragItem!==null){
        if(!fl[dragItem.fi]||!fl[fi])return;
        fl[dragItem.fi].items=(fl[dragItem.fi].items||[]).filter(x=>x!==dragItem.id);
        if(!fl[fi].items.includes(dragItem.id))fl[fi].items.push(dragItem.id);
        funSaveFolders(fl);dragItem=null;onRedraw();
      }else if(dragFolder!==null&&dragFolder!==fi){
        const [moved]=fl.splice(dragFolder,1);
        fl.splice(fi,0,moved);
        funSaveFolders(fl);dragFolder=null;onRedraw();
      }
    });
  });
}
/* Edit mode looks different from the normal page on purpose: a solid bar with Cancel and Save, then plain rows. The menu uses the same bar. */
let FUN_KEEP='';
function funEditToggle(){if(!FUN_EDIT)FUN_KEEP=JSON.stringify(funLoadFolders());FUN_EDIT=!FUN_EDIT}
const editBarHTML=(name,tip,cancel,save)=>`<div class="edit-bar" role="group" aria-label="Edit ${esc(name)}" tabindex="-1"><span><b>Editing ${esc(name)}</b><small>${tip}</small></span><button type="button" ${cancel}>Cancel</button><button type="button" class="go" ${save}>Save</button></div>`;
const EDIT_BIN='<svg class="svi" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function funEditRow(fi,it,up,down){
  const mv=(to,dir)=>`<button type="button" data-fi-mv="${fi}:${esc(it.id)}:${esc(to?.id||'')}" data-dir="${dir}" aria-label="Move ${esc(it.name)} ${dir}" title="Move ${dir}"${to?'':' disabled'}><svg class="svi" viewBox="0 0 24 24" aria-hidden="true"><path d="${dir==='up'?'M6 15l6-6 6 6':'M6 9l6 6 6-6'}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  return `<div class="ed-row fun-ed-card" draggable="true" data-fun-drag-item="${fi}:${esc(it.id)}"><span class="ed-grip" aria-hidden="true"></span><span class="ed-ic" aria-hidden="true">${ic(it.ic)}</span><span class="ed-tx"><b>${esc(it.name)}</b><small>${esc(it.desc)}</small></span>${mv(up,'up')}${mv(down,'down')}<button type="button" class="ed-x" data-fi-del="${fi}:${esc(it.id)}" aria-label="Remove ${esc(it.name)}" title="Remove">${EDIT_BIN}</button></div>`;
}
function funFolderPage(folderId){
  VIEW='entertainment';
  if(!FEAT.games){app.innerHTML=featOffHTML('Fun');return}
  FUN_CUR_FOLDER=folderId||FUN_CUR_FOLDER||'entertainment';
  const guest=signedOutVisitor();
  const catMap=new Map(funAllCatalog().map(x=>[x.id,x]));
  const folders=funLoadFolders();
  const fi=Math.max(0,folders.findIndex(f=>f.id===FUN_CUR_FOLDER));
  const folder=folders[fi]||folders[0];
  if(areasOn()&&folder&&!guest){
    FUN_CUR_FOLDER=folder.id;
    app.innerHTML=listHTML(VIEW,editingFolder()&&NAV_ED.folder.id===folder.id?NAV_ED.folder:folder);
    return;
  }
  const items=(folder?.items||[]).map(id=>catMap.get(id)).filter(Boolean);
  const last=ls.get(GAME_LAST,'');
  app.innerHTML=`<div class="gm-page" style="max-width:1080px;margin:0 auto">
    <header class="dashboard-head gm-head" style="gap:8px;flex-wrap:wrap">
      <div class="row" style="align-items:center;gap:12px;flex-wrap:nowrap">
        <button type="button" class="backbtn" data-a="fun-overview" title="Back to Fun" aria-label="Back to Fun"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <div><h2 style="margin:0;display:inline-flex;align-items:center;gap:8px;${FUN_EDIT?'cursor:pointer':''}" id="ff-title" title="${FUN_EDIT?'Click to rename':''}">${ic(folder?.ic||'folder')} ${esc(folder?.name||'Folder')}</h2><p class="mut" style="margin:0;font-size:12.5px">${items.length} item${items.length===1?'':'s'} in this folder</p></div>
      </div>
      ${guest?'':`<div class="row" style="gap:6px;align-items:center">
        ${FUN_EDIT?'':'<button type="button" class="chip" id="ff-ed-tog" title="Edit folder" style="min-height:34px;padding:4px 12px;font-size:12.5px">✏️ Edit</button>'}
      </div>`}
    </header>
    ${FUN_EDIT&&!guest?editBarHTML(folder?.name||'Folder','Drag a row or use the arrows. Click the title to rename.','data-fun-cancel','id="ff-ed-tog"'):''}
    ${items.length?`<section class="${FUN_EDIT&&!guest?'ed-list':'gm-grid'} fun-folder-sec" data-fun-folder-idx="${fi}">${items.map((it,i,all)=>FUN_EDIT&&!guest?funEditRow(fi,it,all[i-1],all[i+1]):`<button type="button" class="gm-tile${last===it.a?' gm-last':''}" data-a="${it.a}" data-gk="${it.a}" style="--tc:${it.color}"><span class="gm-tile-top" aria-hidden="true"><span class="gm-ic">${ic(it.ic)}</span></span><b>${esc(it.name)}</b><span class="gm-desc">${esc(it.desc)}</span></button>`).join('')}</section>`:'<section class="card"><p class="mut" style="margin:0">This folder is empty. Press Edit, then Add a page.</p></section>'}
    ${FUN_EDIT&&!guest?'<button type="button" class="ed-add" id="ff-add-pg">＋ Add a page</button>':''}
  </div>`;
  document.getElementById('ff-ed-tog')?.addEventListener('click',()=>{funEditToggle();funFolderPage(folder.id)});
  document.getElementById('ff-add-pg')?.addEventListener('click',()=>openFunPagePicker(folder.id,()=>funFolderPage(folder.id)));
  if(FUN_EDIT&&!guest){
    document.getElementById('ff-title')?.addEventListener('click',()=>{
      askText('Rename folder','Name',folder.name,'Rename',n=>{const fl=funLoadFolders();if(fl[fi]){fl[fi].name=n;funSaveFolders(fl);funFolderPage(folder.id)}});
    });
    app.querySelectorAll('[data-fi-del]').forEach(b=>b.addEventListener('click',e=>{
      e.stopPropagation();const [fStr,id]=b.dataset.fiDel.split(':'),fl=funLoadFolders();
      if(fl[Number(fStr)]){fl[Number(fStr)].items=(fl[Number(fStr)].items||[]).filter(x=>x!==id);funSaveFolders(fl);funFolderPage(folder.id)}
    }));
    bindFunDragDrop(app,()=>funFolderPage(folder.id));
  }
}
function entertainmentPage(){funFolderPage('entertainment')}
function funOverviewPage(){
  VIEW='fun';
  if(!FEAT.games){app.innerHTML=featOffHTML('Fun');return}
  const guest=signedOutVisitor(),last=ls.get(GAME_LAST,'');
  document.body.classList.toggle('is-guest',guest);
  const cat=funAllCatalog(),catMap=new Map(cat.map(x=>[x.id,x]));
  const guestTools=cat.filter(x=>x.cat==='Tool').map(x=>x.id);
  const folders=guest?[{id:'games',name:'Games',ic:'game',items:cat.filter(x=>x.cat==='Game').map(x=>x.id)},...(guestTools.length?[{id:'tools',name:'Tools',ic:'map',items:guestTools}]:[])]:funLoadFolders();
  const funPool=cat.filter(x=>x.cat!=='Page');
  const lastItem=funPool.find(x=>x.a===last)||funPool[0]||{a:'help',name:'Nothing here yet',desc:'No activities are turned on.'};
  const gameFolder=folders.find(f=>f.id==='games')||folders[0];
  const entFolder=folders.find(f=>f.id==='entertainment')||folders[1];
  const gameCount=(gameFolder?.items||[]).filter(id=>catMap.has(id)).length;
  const entCount=(entFolder?.items||[]).filter(id=>catMap.has(id)).length;

  app.innerHTML=`<div class="gm-page" style="max-width:1080px;margin:0 auto">
    <header class="dashboard-head gm-head" style="gap:8px;flex-wrap:wrap">
      <div><h2 style="margin:0;display:inline-flex;align-items:center;gap:8px">${ic('star')} Fun Hub</h2><p class="mut" style="margin:0;font-size:13px">${funPool.length} activities ready · organize your own folders</p></div>
      <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
        ${guest?'<button type="button" class="btn" data-a="see-login">Sign in to unlock all</button>':`
          ${FUN_EDIT?'':'<button type="button" class="chip" id="fun-edit-tog" style="min-height:34px;padding:4px 12px;font-size:12.5px">✏️ Edit</button>'}
          <button type="button" class="chip gm-coins" data-a="leaderboard" data-v="coins" aria-label="Coins leaderboard">${coinTag()}</button>`}
      </div>
    </header>

    ${FUN_EDIT&&!guest?editBarHTML('Fun','Drag rows or folders, or use the arrows. Click a folder name to rename it.','data-fun-cancel','id="fun-edit-tog"')+'<div class="ed-tools"><button type="button" class="ed-add" id="fun-add-page">＋ Add a page</button><button type="button" class="ed-add" id="fun-new-folder">＋ New folder</button><button type="button" class="nav-reset-lnk" id="fun-reset-lay">Restore defaults</button></div>':''}
    <div class="ov-sum3" style="margin-bottom:14px${FUN_EDIT&&!guest?';display:none':''}">
      <button type="button" class="ov-scard" data-a="games" style="text-align:left;cursor:pointer">
        <div class="ov-scard-top"><h3 style="display:inline-flex;align-items:center;gap:6px">${ic('game')} Games</h3><span class="tag">${gameCount}</span></div>
        <div class="ov-scard-val">${gameCount} Available</div>
        <p class="ov-scard-sub">${guest?esc((gameFolder?.items||[]).map(id=>catMap.get(id)?.name).filter(Boolean).join(', ')):'Anime, K Sing, 3D Chess & Puzzles'}</p>
        <div class="ov-scard-foot"><span>Open Games</span></div>
      </button>
      ${guest?`<button type="button" class="ov-scard" data-a="see-login" style="text-align:left;cursor:pointer">
        <div class="ov-scard-top"><h3 style="display:inline-flex;align-items:center;gap:6px">${ic('film')} Entertainment</h3><span class="tag">Sign in</span></div>
        <div class="ov-scard-val">Locked</div>
        <p class="ov-scard-sub">Sign in to unlock Manga, Anime, Guitar &amp; Direction Map.</p>
        <div class="ov-scard-foot"><span>Sign in</span></div>
      </button>`:`<button type="button" class="ov-scard" data-fun-open="${esc(entFolder?.id||'entertainment')}" style="text-align:left;cursor:pointer">
        <div class="ov-scard-top"><h3 style="display:inline-flex;align-items:center;gap:6px">${ic('film')} ${esc(entFolder?.name||'Entertainment')}</h3><span class="tag">${entCount}</span></div>
        <div class="ov-scard-val">${entCount} Items</div>
        <p class="ov-scard-sub">${(entFolder?.items||[]).map(id=>catMap.get(id)?.name).filter(Boolean).join(' · ')||'Empty folder'}</p>
        <div class="ov-scard-foot"><span>Open folder</span></div>
      </button>`}
      <div class="ov-scard sc-dl" style="display:flex;flex-direction:column;justify-content:space-between;gap:8px">
        <div class="ov-scard-top"><h3 style="display:inline-flex;align-items:center;gap:6px">${ic('dice')} Surprise Me!</h3><button type="button" class="chip" id="fun-spin-btn" style="min-height:28px;padding:2px 10px;font-size:12px">Spin</button></div>
        <div id="fun-spin-res" style="font-size:16px;font-weight:800;line-height:1.25">${esc(lastItem.name)}</div>
        <p id="fun-spin-sub" class="ov-scard-sub" style="margin:0">${esc(lastItem.desc)}</p>
        <div class="ov-scard-foot"><button type="button" class="btn" id="fun-spin-go" data-a="${lastItem.a}" style="min-height:32px;padding:4px 14px;font-size:12.5px">▶ Jump in</button></div>
      </div>
    </div>

    ${folders.map((f,fi)=>{
      const fItems=(f.items||[]).map(id=>catMap.get(id)).filter(Boolean);
      return `<section class="card fun-folder-sec" data-fun-folder-idx="${fi}" ${FUN_EDIT&&!guest?'draggable="true"':''} style="padding:14px;margin-bottom:14px">
        <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap">
          <h3 style="margin:0;font-size:15px;display:inline-flex;align-items:center;gap:7px;${FUN_EDIT&&!guest?'cursor:pointer':''}" ${FUN_EDIT&&!guest?`data-ff-ren="${fi}" title="Click to rename folder"`:''}>${FUN_EDIT&&!guest?'<span class="mut" style="letter-spacing:-1px;cursor:grab">⋮⋮</span>':''}${ic(f.ic||'folder')} ${esc(f.name)} (${fItems.length})</h3>
          <div class="row" style="gap:5px;align-items:center">
            ${FUN_EDIT&&!guest?`
              <button type="button" class="chip" data-ff-add="${esc(f.id)}" style="min-height:28px;padding:2px 10px;font-size:12px">＋ Add</button>
              ${folders.length>1?`<button type="button" class="chip" data-ff-del="${fi}" title="Delete folder" style="min-height:28px;padding:2px 8px;font-size:12px;color:var(--no,#ef4444)">✕</button>`:''}
            `:guest?'':`<button type="button" class="chip" data-fun-open="${esc(f.id)}" style="min-height:28px;padding:2px 10px;font-size:12px">Open folder</button>`}
          </div>
        </div>
        ${fItems.length?`<div class="${FUN_EDIT&&!guest?'ed-list':'gm-grid'}">${fItems.map((it,i,all)=>FUN_EDIT&&!guest?funEditRow(fi,it,all[i-1],all[i+1]):`<button type="button" class="gm-tile${last===it.a?' gm-last':''}" data-a="${it.a}" data-gk="${it.a}" style="--tc:${it.color}"><span class="gm-tile-top" aria-hidden="true"><span class="gm-ic">${ic(it.ic)}</span></span><b>${esc(it.name)}</b><span class="gm-desc">${esc(it.desc)}</span></button>`).join('')}</div>`:'<p class="mut" style="margin:0;font-size:12.5px">Empty folder. Drag a row here or press ＋ Add.</p>'}
      </section>`;
    }).join('')}
  </div>`;

  app.querySelectorAll('[data-fun-open]').forEach(b=>b.addEventListener('click',()=>{funFolderPage(b.dataset.funOpen);window.scrollTo(0,0)}));
  document.getElementById('fun-edit-tog')?.addEventListener('click',()=>{funEditToggle();funOverviewPage()});
  document.getElementById('fun-reset-lay')?.addEventListener('click',()=>{funSaveFolders(funDefaultFolders());funOverviewPage()});
  document.getElementById('fun-add-page')?.addEventListener('click',()=>openFunPagePicker('',()=>funOverviewPage()));
  document.getElementById('fun-new-folder')?.addEventListener('click',()=>{
    askText('New folder','Name','','Add folder',name=>{
      const list=funLoadFolders();
      list.push({id:'f-'+Date.now().toString(36),name,ic:'folder',items:[]});
      funSaveFolders(list);FUN_EDIT=true;funOverviewPage();
    });
  });
  if(FUN_EDIT&&!guest){
    app.querySelectorAll('[data-ff-add]').forEach(b=>b.addEventListener('click',()=>openFunPagePicker(b.dataset.ffAdd,()=>funOverviewPage())));
    app.querySelectorAll('[data-ff-ren]').forEach(h=>h.addEventListener('click',()=>{
      const i=Number(h.dataset.ffRen),list=funLoadFolders();
      if(list[i])askText('Rename folder','Name',list[i].name,'Rename',n=>{list[i].name=n;funSaveFolders(list);funOverviewPage()});
    }));
    app.querySelectorAll('[data-ff-del]').forEach(b=>b.addEventListener('click',()=>{
      const i=Number(b.dataset.ffDel),list=funLoadFolders();
      if(list.length>1&&list[i])showModal('Delete folder?',`"${esc(list[i].name)}" is removed from this page. Its games stay in the menu.`,'Delete',()=>{list.splice(i,1);funSaveFolders(list);funOverviewPage()},true);
    }));
    app.querySelectorAll('[data-fi-del]').forEach(b=>b.addEventListener('click',e=>{
      e.stopPropagation();const [fiStr,itemId]=b.dataset.fiDel.split(':'),fi=Number(fiStr),list=funLoadFolders();
      if(list[fi]){list[fi].items=(list[fi].items||[]).filter(x=>x!==itemId);funSaveFolders(list);funOverviewPage()}
    }));
    bindFunDragDrop(app,()=>funOverviewPage());
  }

  const spinBtn=document.getElementById('fun-spin-btn');
  if(spinBtn){
    spinBtn.addEventListener('click',()=>{
      let ticks=0;spinBtn.disabled=true;
      const res=document.getElementById('fun-spin-res'),sub=document.getElementById('fun-spin-sub'),go=document.getElementById('fun-spin-go');
      const iv=setInterval(()=>{
        const pick=funPool[Math.floor(Math.random()*funPool.length)]||lastItem;
        if(res)res.textContent=pick.name;
        if(sub)sub.textContent=pick.desc;
        if(go)go.dataset.a=pick.a;
        if(++ticks>=10){clearInterval(iv);spinBtn.disabled=false}
      },65);
    });
  }
}
function gamesPage(){
  VIEW='games';
  if(!FEAT.games){app.innerHTML=featOffHTML('Games');return}
  const guest=signedOutVisitor(),last=ls.get(GAME_LAST,'');
  document.body.classList.toggle('is-guest',guest);
  if(guest){
    if(window.guestPermsReady&&!guestPermsReady()){app.innerHTML=`<div class="gm-page"><header class="dashboard-head gm-head"><h2 style="margin:0">Games</h2></header>${pageLoader('Loading games…')}</div>`;return}
    const allGuest=funAllCatalog(),games=allGuest.filter(x=>x.cat==='Game'),tools=allGuest.filter(x=>x.cat==='Tool');
    const tiles=games.map(x=>gameTileHTML(x.a,x.ic,x.name,x.id==='chess'?'Solo or two on this device.':x.desc,x.id==='puzzles'?'puz':x.a,last)).join('');
    const toolTiles=tools.map(x=>gameTileHTML(x.a,x.ic,x.name,x.desc,x.a,last)).join('');
    app.innerHTML=`<div class="gm-page">
      <header class="dashboard-head gm-head"><div><h2 style="margin:0">Games</h2><p class="mut" style="margin:0;font-size:12.5px">${games.length+tools.length} item${games.length+tools.length===1?'':'s'} available</p></div></header>
      <section class="gm-grid" aria-label="Choose a game">${tiles}</section>
      ${toolTiles?`<h3 style="margin:18px 0 10px;font-size:16px">Tools</h3><section class="gm-grid" aria-label="Tools">${toolTiles}</section>`:''}
      <aside class="guest-games"><p class="mut">Sign in (in the menu) to unlock projects, quizzes, and host games.</p></aside>
    </div>`;
    app.querySelectorAll('.gm-tile').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.gk!=='anime-hub')ls.set(GAME_LAST,b.dataset.gk)}));
    return;
  }
  if(NEW_DESIGN&&areasOn())return areaPage('games');
  const catMap=new Map(funAllCatalog().map(x=>[x.id,x]));
  const folders=funLoadFolders();
  const fi=Math.max(0,folders.findIndex(f=>f.id==='games'));
  const folder=folders[fi]||folders[0];
  const items=(folder?.items||[]).map(id=>catMap.get(id)).filter(x=>x&&(FUN_EDIT||!areasOn()||!['cool','ent'].includes(areaOf(x.id)))); // these are under Cool stuff and Entertainment
  app.innerHTML=`<div class="gm-page">
    <header class="dashboard-head gm-head" style="gap:8px;flex-wrap:wrap">
      <div class="row" style="align-items:center;gap:12px;flex-wrap:nowrap">
        <button type="button" class="backbtn" data-a="fun-overview" title="Back to Fun" aria-label="Back to Fun"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <div><h2 style="margin:0">${esc(folder?.name||'Games')}</h2><p class="mut" style="margin:0;font-size:12.5px">${items.length} item${items.length===1?'':'s'} in this folder</p></div>
      </div>
      <div class="row" style="gap:6px;align-items:center">
        ${FUN_EDIT?'':'<button type="button" class="chip" id="gm-ed-tog" style="min-height:34px;padding:4px 12px;font-size:12.5px">✏️ Edit</button>'}
        <button type="button" class="chip gm-coins" data-a="leaderboard" data-v="coins" aria-label="Coins leaderboard, ${coins().toLocaleString()} coins">${coinTag()}</button>
      </div>
    </header>
    ${FUN_EDIT?editBarHTML(folder?.name||'Games','Drag a row or use the arrows.','data-fun-cancel','id="gm-ed-tog"'):''}
    ${items.length?`<section class="${FUN_EDIT?'ed-list':'gm-grid'} fun-folder-sec" data-fun-folder-idx="${fi}" aria-label="${FUN_EDIT?'Games in this folder':'Choose a game'}">${items.map((it,i,all)=>FUN_EDIT?funEditRow(fi,it,all[i-1],all[i+1]):`<button type="button" class="gm-tile${last===it.a?' gm-last':''}" data-a="${it.a}" data-gk="${it.a}" style="--tc:${it.color}"><span class="gm-tile-top" aria-hidden="true"><span class="gm-ic">${ic(it.ic)}</span></span><b>${esc(it.name)}</b><span class="gm-desc">${esc(it.desc)}</span></button>`).join('')}</section>`:'<section class="card"><p class="mut" style="margin:0">No games in this folder yet. Press Edit, then Add a page.</p></section>'}
    ${FUN_EDIT?'<button type="button" class="ed-add" id="gm-add-pg">＋ Add a page</button>':''}
  </div>`;
  document.getElementById('gm-ed-tog')?.addEventListener('click',()=>{funEditToggle();gamesPage()});
  document.getElementById('gm-add-pg')?.addEventListener('click',()=>openFunPagePicker(folder.id,()=>gamesPage()));
  if(FUN_EDIT){
    app.querySelectorAll('[data-fi-del]').forEach(b=>b.addEventListener('click',e=>{
      e.stopPropagation();const [fStr,id]=b.dataset.fiDel.split(':'),fl=funLoadFolders();
      if(fl[Number(fStr)]){fl[Number(fStr)].items=(fl[Number(fStr)].items||[]).filter(x=>x!==id);funSaveFolders(fl);gamesPage()}
    }));
    bindFunDragDrop(app,()=>gamesPage());
  }else{
    app.querySelectorAll('.gm-tile').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.gk!=='anime-hub')ls.set(GAME_LAST,b.dataset.gk)}));
  }
}
function animeHubPage(){gamesPage()}
