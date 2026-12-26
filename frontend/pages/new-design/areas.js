/* ---------- NEW DESIGN: Home with a choice for each part (Study, Games, Cool stuff, Entertainment) ----------
   A student picks one and the menu then only shows the pages of that part. Search still finds every page: opening one from
   another part moves the menu there. Pages for you (Profile, Settings, Friends, Revi) leave the menu as it is.
   Settings → Features turns this off, then the menu shows everything again. Classic (v1) never uses it. */
const AREA_KEY='rq-area',AREA_HOME={study:'overview',games:'games',cool:'cool',ent:'ent'},AREA_NAME={study:'Study',games:'Games',cool:'Cool stuff',ent:'Entertainment'};
let AREA=(a=>Object.hasOwn(AREA_HOME,a)?a:'')(ls.get(AREA_KEY,''));
const AREA_VIEWS={
  study:['study','overview','home','quiz','result','review','edit','proj','tracker','tracker-locked','timetable','ov-detail','note','files','obsidian','daily-quiz','lang','read','news','learn','mrt'],
  games:['games','chess','chess3d','puzzles','tcg','restricted-anime','anime-play','guess','webquiz','story','ice-breaker'],
  cool:['cool','jutsu','fog','booth','dance','karaoke','ksing','rhythm','guitar','piano','courts','fun'],
  ent:['ent','manga','anime-watch','anime-list','watch-folder','bonus-quiz','entertainment','fun-folder:entertainment']
};
const areasOn=()=>NEW_DESIGN&&FEAT.areas&&FEAT.games&&!signedOutVisitor();
/* the part a page belongs to, or '' for pages that belong to every part */
const areaOf=page=>{const a=Object.keys(AREA_VIEWS).find(a=>AREA_VIEWS[a].includes(page))||(String(page||'').startsWith('fun-folder:')?'cool':'');return a==='ent'&&!entOn()?'cool':a};
/* Entertainment is only there for people who can open Manga or Anime. For everybody else My List stays in Cool stuff */
const entOn=()=>{try{return ['manga','anime-watch'].some(p=>fabPageAvailable(p)&&window.canAccessView?.(p)!==false)}catch{return false}}; // the menu is drawn once before the admin check is ready
const areaList=()=>['study','games','cool',...(entOn()?['ent']:[])];
/* the page the app opens with. "Overview" was the old default, so only another choice counts as the student's own */
const startPref=()=>{const v=ls.get('amlq-start-v2','');if(v)return v;const old=ls.get('amlq-start-page','overview');return old&&old!=='overview'?old:NEW_DESIGN?'start':'overview'};
function areaFollow(){
  if(!areasOn())return;
  if(['boot','gate','signin','mic-remote'].includes(VIEW))return;
  const page=currentTrailKey(),a=areaOf(page);
  ndTry(()=>seenPage(page));
  if(!page||a===AREA||AREA&&areaKeeps(AREA,page))return;
  AREA=a;ls.set(AREA_KEY,a);if(!NAV_ED.on)navRender();
}

/* ---------- the menu ---------- */
const AREA_OWN={proj:['Projects','folder'],fog:['Fog Mirror','sparkles'],'daily-quiz':['Daily Quiz','zap'],'fun-folder:tools':['Offline Tools','map'],start:['Home','home'],all:['All pages','list'],overview:['Overview','book'],study:['All study pages','list'],games:['All games','gamepad'],cool:['All cool stuff','star'],ent:['All entertainment','film'],note:['Notes','file'],'anime-list':['My List','list'],lang:['Languages','book'],learn:['Learn Something New','sparkles'],piano:['Piano','music'],read:['Daily Read','book'],mrt:['Direction Map','map'],guitar:['Guitar','music'],analytics:['Analytics','search']};
function areaItem(page,label){
  const m=AREA_OWN[page]||navAddablePages().find(x=>x[0]===page)?.slice(1);
  return m&&fabPageAvailable(page)&&window.canAccessView?.(page)!==false?{id:'ar-'+page,type:'page',page,label:label||m[0],icon:m[1]}:null;
}
/* the pages each part comes with, in the order of their cards */
function areaPages(area){
  if(area==='games')return ['anime-play','chess','tcg','puzzles','ice-breaker','story'];
  if(area==='ent')return ['manga','anime-watch','anime-list','watch-folder'];
  const folders=funLoadFolders().filter(f=>f?.id&&!['games','entertainment'].includes(f.id)&&f.items?.length).sort((a,b)=>(b.id==='tools')-(a.id==='tools')).map(f=>'fun-folder:'+f.id);
  return ['jutsu',...(window.canAccessView?.('jutsu')===false?['fog']:[]),'booth','dance','karaoke','piano','guitar','courts',...(entOn()?[]:['anime-list']),...folders];
}
function areaNav(phone,fresh,area=AREA){
  const kept=fresh?null:navParts()[area||'home'],own=Array.isArray(kept)&&kept.length?navPartFit(kept):null; // changed with the pencil (edit-menu.js) or on the page itself (edit-list.js)
  if(own&&!phone)return own;
  /* The menu follows what was pressed. Home, Profile, Settings and the like: Home, All, Analytics and Profile.
     Inside a part: only the pages of that part (the back arrow on its first page goes Home) */
  if(!area)return [areaItem('start'),areaItem('all',phone?'All':''),phone?null:areaItem('analytics'),areaItem('profile')||{id:'p-profile',type:'page',page:'profile',label:'Profile',icon:'user'}].filter(Boolean);
  if(phone){
    /* the owner's choice (26 Dec 2026): three for Study, the first four cards for the others */
    const mine=own?listFlat(own,area).filter(x=>!x.url).map(x=>x.page):[],list=mine.length?area==='study'?mine.filter(p=>p!=='study').slice(0,3):mine.slice(0,4):{study:['overview','home','timetable'],games:['anime-play','chess','tcg','puzzles'],cool:['jutsu','booth','dance','karaoke'],ent:['manga','anime-watch','anime-list','watch-folder']}[area];
    const bar=list.map(p=>areaItem(p,({booth:'Booth'})[p])).filter(Boolean);
    return bar.length?bar:areaNav(phone,fresh,''); // a guest has none of these: Home, All and Profile instead
  }
  /* laptop: the student's own menu, without what belongs to the other parts */
  const lay=fresh||kept==='default'?navDefaultLayout():navGetLayout(),mine=['profile','settings','admin','analytics'],flat=lay.flatMap(x=>[...(x.type==='section'?[]:[x]),...(x.items||[])]);
  if(area!=='study'){
    const extra=flat.map(x=>x.page).filter(p=>p&&p!=='url'&&areaOf(p)===area&&!['fun','entertainment','rhythm','fog'].includes(p));
    return [...new Set([area,...areaPages(area),...extra])].map(p=>areaItem(p)).filter(Boolean);
  }
  const fits=x=>x.url||!['games','cool','ent'].includes(areaOf(x.page))&&!mine.includes(x.page)&&x.page!=='start';
  const study=lay.map(x=>{
    if(x.type!=='section')return fits(x)?x:null;
    const items=(x.items||[]).filter(fits);
    return areaOf(x.page)==='study'||items.length?{...x,items}:null;
  }).filter(Boolean),has=new Set(study.flatMap(x=>[x.page,...(x.items||[]).map(i=>i.page)]));
  const pj=!has.has('proj')&&areaItem('proj');if(pj)(study.find(x=>x.type==='section'&&x.page==='overview')?.items||study).push(pj);
  const tools=['learn','lang','read','news','mrt'].filter(p=>!has.has(p)).map(p=>areaItem(p)).filter(Boolean);
  return [...study,tools.length?{id:'sec-area-tools',type:'section',label:'Tools',page:'study',icon:'list',open:ls.get('amlq-nav-tools',true),items:tools}:null].filter(Boolean);
}
/* Back on the first page of each part goes Home */
function areaBack(){
  if(!areasOn()||!['overview','games','cool','ent','study','all'].includes(VIEW))return false;
  const head=app.querySelector('.dashboard-head');if(!head)return true;
  let b=head.querySelector('.backbtn');
  if(!b){b=document.createElement('button');b.type='button';b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';head.prepend(b)}
  if(!b.classList.contains('ar-back')){b.className='backbtn ar-back';b.dataset.a='nav:start';b.title='Back to Home';b.setAttribute('aria-label','Back to Home')}
  return true;
}

/* ---------- Home ---------- */
/* 320 x 240. Everything that matters sits in the middle square (x 40 to 280), because a phone shows these as squares */
const AREA_BOOKS=`<svg viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="240" fill="#efe7d8"/><circle cx="236" cy="66" r="25" fill="#fff"/><circle cx="236" cy="66" r="25" fill="none" stroke="#c9512f" stroke-width="7"/><path d="M236 52v15l10 7" fill="none" stroke="#2b2320" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><rect y="200" width="320" height="40" fill="#a57b51"/><rect y="200" width="320" height="7" fill="#8a6440"/>${[[60,34,128,'#2f6b4f'],[96,30,106,'#c9512f'],[128,38,138,'#2d5fa8']].map(([x,w,h,c])=>`<rect x="${x}" y="${200-h}" width="${w}" height="${h}" rx="4" fill="${c}"/><rect x="${x+7}" y="${200-h+17}" width="${w-14}" height="30" rx="2" fill="#fff"/><path d="M${x} ${200-20}h${w}M${x} ${200-28}h${w}" stroke="#00000030" stroke-width="3"/>`).join('')}<rect x="176" y="174" width="96" height="26" rx="4" fill="#e2ad27"/><path d="M190 174v26M198 174v26" stroke="#00000030" stroke-width="3"/><rect x="186" y="150" width="80" height="24" rx="4" fill="#75384f"/><path d="M252 150v24M244 150v24" stroke="#ffffff55" stroke-width="3"/><g transform="translate(190 139)"><rect width="66" height="11" rx="2" fill="#1d7378"/><path d="M66 0l15 5.500-15 5.500z" fill="#f0c8a4"/><path d="M75.500 3.400l5.500 2.100-5.500 2.100z" fill="#2b2320"/><rect x="-9" width="11" height="11" rx="3" fill="#e58a8a"/></g></svg>`;
const AREA_COOL=`<svg viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="240" fill="#26395f"/><g transform="translate(-5 0) rotate(9 226 120)"><rect x="188" y="26" width="76" height="196" rx="3" fill="#fff"/>${[['#e2ad27','#7b3f98'],['#8fc6e8','#c9512f'],['#e58a8a','#1d7378']].map(([b,c],i)=>`<g transform="translate(196 ${34+i*58})"><rect width="60" height="50" fill="${b}"/><path d="M12 50c0-12 8-17 18-17s18 5 18 17z" fill="${c}"/><circle cx="30" cy="22" r="12" fill="#f0c8a4"/><path d="M18 21c0-9 5-14 12-14s12 5 12 14c-6-1-9-3-11-6-3 4-7 6-13 6z" fill="#2b2320"/><path d="M26 26.500q4 3.500 8 0" fill="none" stroke="#2b2320" stroke-width="1.800" stroke-linecap="round"/></g>`).join('')}</g><g transform="rotate(-32 116 124)"><path d="M96 104h40l-6 112a8 8 0 0 1-8 8h-12a8 8 0 0 1-8-8z" fill="#17181c"/><rect x="109" y="134" width="14" height="24" rx="7" fill="#7fd4ff"/><rect x="88" y="90" width="56" height="16" rx="6" fill="#c9512f"/><path d="M84 92V62a32 32 0 0 1 64 0v30z" fill="#d9dce3"/><path d="M84 62h64M84 77h64M100 34v58M116 30v62M132 34v58M88 47h56" stroke="#8d93a3" stroke-width="3.500"/></g><g fill="none" stroke="#7fd4ff" stroke-width="6" stroke-linecap="round"><path d="M66 128c-9-6-15-14-18-24"/><path d="M132 40c-6-7-13-11-21-14"/></g></svg>`;
/* a television with a little scene, two books and a box of popcorn */
const AREA_ENT=`<svg viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="240" fill="#e2ad27"/><rect y="204" width="320" height="36" fill="#75384f"/><path d="M134 44 110 14M150 44l22-32" stroke="#2b2320" stroke-width="5" stroke-linecap="round"/><circle cx="109" cy="13" r="5" fill="#2b2320"/><circle cx="173" cy="11" r="5" fill="#2b2320"/><rect x="50" y="42" width="184" height="126" rx="12" fill="#2b2320"/><rect x="62" y="54" width="160" height="102" rx="5" fill="#8fc6e8"/><circle cx="190" cy="82" r="14" fill="#fff4d6"/><path d="M62 156v-30l34-30 26 24 22-18 78 48v6z" fill="#2f6b4f"/><path d="M62 156v-12c40-12 90-12 160 0v12z" fill="#e58a8a"/><circle cx="142" cy="105" r="24" fill="#fff"/><path d="M135 92.500v25l21-12.500z" fill="#c9512f"/><path d="M86 168h16v14H86zM182 168h16v14h-16z" fill="#2b2320"/><g><rect x="46" y="182" width="112" height="22" rx="3" fill="#2d5fa8"/><path d="M60 182v22M66 182v22" stroke="#ffffff66" stroke-width="3"/><rect x="82" y="188" width="60" height="10" rx="2" fill="#fff"/></g><g><path d="M206 128h66l-9 80h-48z" fill="#fff"/><path d="M217 128h12l2 80h-9zM241 128h12l-3 80h-8zM264 128h8l-9 80h-5z" fill="#c9512f"/><g fill="#fff4d6" stroke="#d9b45a" stroke-width="2"><circle cx="212" cy="122" r="11"/><circle cx="230" cy="112" r="13"/><circle cx="250" cy="113" r="12"/><circle cx="266" cy="123" r="10"/><circle cx="239" cy="124" r="11"/></g></g></svg>`;
/* a page of bars under a magnifier with a play sign in it */
const AREA_SCAN=`<svg viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="240" fill="#1d7378"/><rect y="204" width="320" height="36" fill="#14565a"/><rect x="54" y="30" width="172" height="174" rx="8" fill="#fff"/><path d="M74 54h70M74 70h44" stroke="#cfd4d6" stroke-width="8" stroke-linecap="round"/>${[[76,46,'#2d5fa8'],[106,74,'#c9512f'],[136,56,'#e2ad27'],[166,98,'#2f6b4f'],[196,66,'#75384f']].map(([x,h,c])=>`<rect x="${x}" y="${186-h}" width="20" height="${h}" rx="3" fill="${c}"/>`).join('')}<path d="M70 187h146" stroke="#2b2320" stroke-width="4" stroke-linecap="round"/><path d="M243 161l34 36" stroke="#2b2320" stroke-width="20" stroke-linecap="round"/><path d="M253 172l22 23" stroke="#e2ad27" stroke-width="10" stroke-linecap="round"/><circle cx="212" cy="124" r="45" fill="#d6ecf5"/><circle cx="212" cy="124" r="45" fill="none" stroke="#2b2320" stroke-width="10"/><path d="M198 101v46l38-23z" fill="#c9512f" stroke="#c9512f" stroke-width="4" stroke-linejoin="round"/></svg>`;
const homeArt=a=>({study:AREA_BOOKS,games:ndPicture('chess'),cool:AREA_COOL,ent:AREA_ENT})[a];
const HOME_FB_PAL=['#2d5fa8','#2f6b4f','#75384f','#1d7378','#4a3f86','#8a5a2b','#c9512f'];
function homeFallbackPic(x){
  const key=String(x.id||x.name||''),h=[...key].reduce((s,c)=>(s*31+c.charCodeAt(0))>>>0,0);
  const bg=(typeof LIST_TINT==='object'&&LIST_TINT[x.id])||HOME_FB_PAL[h%HOME_FB_PAL.length];
  return `<span class="ar-fb" style="--fb:${bg}"><span>${areaIcon({...x,ic:x.ic||(x.url?'link':'file')})||ic('folder')}</span></span>`;
}
function homeCardPic(x){
  const id=x.page||x.id;
  if(id==='analytics')return AREA_SCAN;
  return homeArt(id)||ndPicture(x.a)||ndPicture(id)||homeFallbackPic(x);
}
function areaNext(){
  try{
    const all=ovAllProjects().filter(p=>p.id!=='aml'||AMLON||ovLoadProj('aml').length),e=ovVisibleAssessments(ovLoadAll(all)).filter(x=>x.kind!=='hbl'&&!ovIsDone(x)&&ovIn(x.date)>=0).sort((a,b)=>a.date.localeCompare(b.date))[0];
    if(!e)return '';
    const n=ovIn(e.date);return `Next: ${ndShort(e._pname)} ${ndTitle(e)} ${n===0?'today':n===1?'tomorrow':`in ${n} days`}`;
  }catch{return ''}
}
// Keep each folder and hidden page in place while sorting visible shortcuts.
function reorderHomePages(list,ids,from,to){
  if(from===to||!ids[from]||!ids[to])return false;
  const slots=new Map();
  function collect(rows){
    rows.forEach((x,i)=>{
      if(x.type==='section')collect(x.items||[]);
      else slots.set(x.id,{rows,i});
    });
  }
  collect(list);
  const positions=ids.map(id=>slots.get(id));
  if(positions.some(x=>!x))return false;
  const source=positions[from],target=positions[to];
  // Crossing a folder boundary moves only the dragged page into its new group.
  if(positions.slice(Math.min(from,to),Math.max(from,to)+1).some(p=>p.rows!==source.rows)){
    const [page]=source.rows.splice(source.i,1);
    target.rows.splice(target.i+(from<to&&source.rows!==target.rows?1:0),0,page);
    return true;
  }
  const pages=positions.slice(Math.min(from,to),Math.max(from,to)+1);
  const ordered=pages.map(({rows,i})=>rows[i]);
  ordered.splice(pages.indexOf(target),0,ordered.splice(pages.indexOf(source),1)[0]);
  pages.forEach(({rows,i},n)=>rows[i]=ordered[n]);
  return true;
}
// Group loose shortcuts for display only. Saved custom folders remain independent.
function homeAddonMenu(items){
  const loose=it=>it.type!=='section'&&!['start','all','profile','settings','admin'].includes(it.page);
  const pages=items.filter(loose);
  if(!pages.length)return items;
  const folder={id:'sec-home-addons',type:'section',page:'sec',label:'Add-ons',icon:'folder',open:ls.get('amlq-home-addons-open',true),items:pages};
  return items.flatMap(it=>it===pages[0]?[folder]:loose(it)?[]:[it]);
}
function startPage(){
  if(!areasOn())return overviewPage();
  VIEW='start';RV=null;profileDraft=null;
  const name=String((ndTry(()=>profileDetails().name)||ndTry(()=>firstName(SY.user?.displayName))||'')).trim().split(/\s+/)[0].slice(0,18);
  const card=(area,pic,line,note)=>`<button type="button" class="ar-card" data-a="nav:${AREA_HOME[area]}"><span class="ar-pic">${pic}</span><span class="ar-t"><b>${esc(AREA_NAME[area])}</b><span>${line}</span>${note?`<small>${esc(note)}</small>`:''}</span></button>`;
  const parts=homeParts(),show=parts.order.filter(a=>!parts.off.includes(a)),line={study:['Quiz, notes, timetable and files',areaNext()],games:['Chess, puzzles, cards and group games',coins()?`${coins().toLocaleString()} coins`:''],cool:['Camera fun, singing, dance and piano',''],ent:['Manga, anime and My List','']};
  const extra=homeMore().filter(x=>!show.includes(x.id));
  const extraCard=x=>{
    const inner=`<span class="ar-pic">${homeCardPic(x)}</span><span class="ar-t"><b>${esc(x.name)}</b>${x.desc?`<span>${esc(x.desc)}</span>`:''}</span>`;
    return x.url?`<a class="ar-card" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${inner}</a>`:`<button type="button" class="ar-card" data-a="${esc(x.a)}">${inner}</button>`;
  };
  const pickCls=show.length===1?' one':show.length===2?' two':show.length===4?' four':'';
  app.innerHTML=`<div class="dashboard-head"><h2>${name?`Hi ${esc(name)}, what now?`:'What now?'}</h2></div>
    <section class="ar-pick${pickCls}" aria-label="Pick one">${show.map(a=>card(a,homeArt(a),...line[a])).join('')}</section>
    <section class="ar-addons" aria-labelledby="ar-addons-title">
      <div class="ar-addon-head"><h3 id="ar-addons-title">Add-ons</h3>
        ${extra.length?'<button type="button" class="ar-manage" aria-pressed="false">Edit</button>':''}
        <button type="button" class="chip ar-add">+ Add page</button>
      </div>
      <div class="ar-pick four ar-links">${extra.map((x,i)=>`<div class="ar-link">
        ${extraCard(x)}
        <div class="ar-tools" hidden>
          <button type="button" class="chip" data-shift="-1" aria-label="Move ${esc(x.name)} earlier" title="Move earlier" ${i===0?'disabled':''}>←</button>
          <button type="button" class="chip" data-shift="1" aria-label="Move ${esc(x.name)} later" title="Move later" ${i===extra.length-1?'disabled':''}>→</button>
          <button type="button" class="chip ar-remove" aria-label="Remove ${esc(x.name)} from Home">Remove</button>
        </div>
      </div>`).join('')}</div>
      <div class="ar-feedback" role="status"></div>
    </section>`;
  const section=app.querySelector('.ar-addons'),edit=section.querySelector('.ar-manage');
  const feedback=t=>{section.querySelector('.ar-feedback').textContent=t};
  const editing=()=>{
    if(!NAV_ED.on)return false;
    feedback('Finish editing the sidebar first.');return true;
  };
  // Keep hidden pages and folder structure when changing the shared Home menu.
  function change(update,focusIndex){
    if(VIEW!=='start'||!section.isConnected||editing())return;
    const parts=navParts(),items=Array.isArray(parts.home)&&parts.home.length?parts.home:areaNav(false,false,'');
    if(!update(items))return;
    ls.set(NAV_PARTS,{...parts,home:items});
    navRender();startPage();
    if(Number.isInteger(focusIndex)&&app.querySelector('.ar-manage')){
      app.querySelector('.ar-manage').click();
      const cards=app.querySelectorAll('.ar-link');
      const card=cards[Math.min(cards.length-1,focusIndex)];
      card?.querySelector('.ar-card')?.focus();
    }else app.querySelector('.ar-add')?.focus({preventScroll:true});
  }
  section.querySelector('.ar-add').onclick=()=>{
    if(editing())return;
    const used=new Set([...show,...extra.map(x=>x.id),'all','profile','admin','settings']);
    const items=listPool('start').filter(([v])=>!used.has(v)).map(([v,t,ic])=>({v,t,ic,cat:AREA_NAME[areaOf(v)]||'You',k:v+' '+(ALL_WORDS[v]||'')}));
    if(!items.length)return feedback('All available pages are already here.');
    cmdPick({returnFocus:section.querySelector('.ar-add'),title:'Add a page to Add-ons',placeholder:'Search pages',items,onPick:({v})=>change(list=>{
      const page=areaItem(v);
      if(!page||homeMore().some(x=>x.id===v))return false;
      list.push(page);return true;
    })});
  };
  if(edit)edit.onclick=()=>{
    const on=edit.getAttribute('aria-pressed')!=='true';
    edit.setAttribute('aria-pressed',String(on));edit.textContent=on?'Done':'Edit';
    section.querySelectorAll('.ar-tools').forEach(b=>b.hidden=!on);
    section.querySelectorAll('.ar-card').forEach(b=>b.draggable=on);
    feedback(on?'Drag a card or use the arrows to reorder. The Home sidebar follows this order.':'');
  };
  const move=(from,to)=>change(list=>reorderHomePages(list,extra.map(x=>x.it.id),from,to),to);
  let dragging=null;
  section.querySelectorAll('.ar-link').forEach((tile,i)=>{
    tile.querySelector('.ar-remove').onclick=()=>change(list=>navFindAndRemove(list,extra[i].it.id),i);
    tile.querySelectorAll('[data-shift]').forEach(b=>b.onclick=()=>move(i,i+Number(b.dataset.shift)));
    tile.ondragstart=e=>{
      if(edit.getAttribute('aria-pressed')!=='true')return;
      dragging=i;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',extra[i].name);
    };
    tile.ondragover=e=>{if(dragging!==null){e.preventDefault();tile.classList.toggle('ar-target',dragging!==i)}};
    tile.ondragleave=e=>{if(!tile.contains(e.relatedTarget))tile.classList.remove('ar-target')};
    tile.ondrop=e=>{if(dragging!==null){e.preventDefault();move(dragging,i);dragging=null}};
    tile.ondragend=()=>{dragging=null;section.querySelectorAll('.ar-target').forEach(el=>el.classList.remove('ar-target'))};
  });
}
/* every other page in the Home menu, such as Analytics */
function homeMore(){
  const cards=listCards();return areaNav(false,false,'').flatMap(x=>x.type==='section'?x.items||[]:[x]).filter(x=>!['start','all','profile','settings','admin'].includes(x.page)).map(cards).filter(Boolean);
}
const ndTry=fn=>{try{return fn()}catch{return ''}};

/* the admin check ends after the first page is drawn, so Entertainment is added then */
let AREA_WANT='';
function areaRights(){
  if(!areasOn())return;
  if(VIEW==='start')startPage();
  else if(VIEW==='all'){if(document.activeElement?.id!=='ap-q')allPage()}
  else if(VIEW==='cool'||VIEW==='ent'){if(!LIST_ON)areaPage(AREA_WANT||VIEW)}
  areaFollow();if(!NAV_ED.on)navRender();
}

/* ---------- every page of one part, for All pages ---------- */
function areaTiles(area){
  const all=new Map(funAllCatalog().map(x=>[x.id,x]));
  const ids=area==='games'?['anime-play','chess','tcg','puzzles','ice-breaker','story']:area==='study'?['overview','home','proj','tracker','timetable','note','files','noema','learn','lang','read','news','mrt']:area==='ent'?['manga','anime-watch','anime-list','watch-folder']:['jutsu','fog','booth','dance','ksing','piano','guitar','courts',...(entOn()?[]:['anime-list'])];
  return ids.map(id=>all.get(id)).filter(x=>x&&(x.id!=='noema'||FEAT.ai)&&(x.id!=='tracker'||trackerUser())&&(!['manga','anime-watch'].includes(x.id)||fabPageAvailable(x.id)));
}
function areaPage(area){
  if(!areasOn())return area==='study'||area==='all'?overviewPage():funOverviewPage();
  AREA_WANT=area==='ent'&&!entOn()?'ent':'';if(AREA_WANT)area='cool';
  VIEW=area;
  if(area==='all')return allPage();
  if(NAV_ED.on&&NAV_ED.part===area)listDraw();else app.innerHTML=listHTML(area); // edit-list.js
}
const AREA_SAY={'fun-folder:tools':'Map, languages, Daily Read and more',games:'Chess, puzzles, cards and group games',cool:'Camera fun, singing, dance and piano',ent:'Manga, anime and My List','daily-quiz':'A few new questions every day','anime-play':'Name the anime, character or song',chess:'Play the computer or a friend',tcg:'Open packs, build a deck, battle',puzzles:'Sudoku, Mines and Block Drop',overview:'What is next and your to-do list',home:'Practise questions from your notes',proj:'One for each module',tracker:'Steps and to-do for each project',timetable:'Tests, deadlines and classes',note:'Quick notes and reminders',files:'Your notes, PDFs and slides',noema:'Ask your AI helper',lang:'Japanese, Korean and Spanish',read:'Five minutes of the Bible a day',news:'The day’s Singapore news',learn:'One new thing a day, not for school',piano:'Play with your keyboard and learn songs',mrt:'Bus, MRT and walking directions',
  jutsu:'Hand signs, fog mirror and anime face',booth:'Take a photo strip and save it',dance:'Copy the moves and get a score',ksing:'Sing along, or tap the rhythm',manga:'Read manga','anime-watch':'Find and watch anime','anime-list':'What you watch and read',guitar:'Chords and a tuner',analytics:'Scan videos and songs','watch-folder':'Your own videos, with a scene quiz',courts:'Free ActiveSG courts and your bookings','ice-breaker':'Quick games for a new class or group'};
