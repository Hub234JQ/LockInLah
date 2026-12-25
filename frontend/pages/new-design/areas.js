/* ---------- NEW DESIGN: Home with three choices (Study, Games, Cool stuff) ----------
   A student picks one and the menu then only shows the pages of that part. Search still finds every page: opening one from
   another part moves the menu there. Pages for you (Profile, Settings, Friends, Revi) leave the menu as it is.
   Settings → Features turns this off, then the menu shows everything again. Classic (v1) never uses it. */
const AREA_KEY='rq-area',AREA_HOME={study:'overview',games:'games',cool:'cool'},AREA_NAME={study:'Study',games:'Games',cool:'Cool stuff'};
let AREA=(a=>Object.hasOwn(AREA_HOME,a)?a:'')(ls.get(AREA_KEY,''));
const AREA_VIEWS={
  study:['study','overview','home','quiz','result','review','edit','proj','tracker','tracker-locked','timetable','ov-detail','note','files','obsidian','daily-quiz','lang','read','mrt'],
  games:['games','chess','chess3d','chess4d','puzzles','tcg','anime-play','guess','webquiz','story'],
  cool:['cool','jutsu','fog','booth','dance','karaoke','ksing','rhythm','manga','anime-watch','anime-list','guitar','analytics','watch-folder','bonus-quiz','restricted-anime','fun','entertainment']
};
/* pages for you that also sit in the menu of one part: pressed there, that menu stays */
const AREA_GUEST={noema:'study',leaderboard:'games'};
const areasOn=()=>NEW_DESIGN&&FEAT.areas&&FEAT.games&&!signedOutVisitor();
/* the part a page belongs to, or '' for pages that belong to every part */
const areaOf=page=>String(page||'').startsWith('fun-folder:')?'cool':Object.keys(AREA_VIEWS).find(a=>AREA_VIEWS[a].includes(page))||'';
/* the page the app opens with. "Overview" was the old default, so only another choice counts as the student's own */
const startPref=()=>{const v=ls.get('amlq-start-v2','');if(v)return v;const old=ls.get('amlq-start-page','overview');return old&&old!=='overview'?old:NEW_DESIGN?'start':'overview'};
function areaFollow(){
  if(!areasOn())return;
  if(['boot','gate','signin','mic-remote'].includes(VIEW))return;
  const page=currentTrailKey(),a=areaOf(page);
  if(!page||a===AREA||!a&&AREA&&AREA_GUEST[page]===AREA)return;
  AREA=a;ls.set(AREA_KEY,a);if(!NAV_ED.on)navRender();
}

/* ---------- the menu ---------- */
const AREA_OWN={start:['Home','home'],all:['All pages','list'],overview:['Overview','book'],study:['All study pages','list'],games:['All games','gamepad'],cool:['All cool stuff','star'],note:['Notes','file'],'anime-list':['My List','list'],lang:['Languages','book'],read:['Daily Read','book'],mrt:['Direction Map','map'],guitar:['Guitar','music'],analytics:['Analytics','search']};
function areaItem(page,label){
  const m=AREA_OWN[page]||navAddablePages().find(x=>x[0]===page)?.slice(1);
  return m&&fabPageAvailable(page)&&window.canAccessView?.(page)!==false?{id:'ar-'+page,type:'page',page,label:label||m[0],icon:m[1]}:null;
}
function areaNav(phone){
  /* The menu follows what was pressed. Home, Profile, Settings and the like: Home, All and Profile.
     Inside Study, Games or Cool stuff: only the pages of that part (the back arrow on its first page goes Home) */
  if(!AREA)return [areaItem('start'),areaItem('all',phone?'All':''),areaItem('profile')||{id:'p-profile',type:'page',page:'profile',label:'Profile',icon:'user'}].filter(Boolean);
  if(phone){
    /* the owner's choice (25 Dec 2026): three for Study and All for the rest, the first four tiles for Games and Cool stuff */
    const list={study:['overview','home','timetable','study'],games:['anime-play','chess','tcg','puzzles'],cool:['jutsu','booth','dance','karaoke']}[AREA];
    return list.map(p=>areaItem(p,({study:'All',tcg:'Cards',jutsu:'Anime Cam',booth:'Booth','anime-play':'Anime quiz'})[p])).filter(Boolean);
  }
  /* laptop: the student's own menu, without what belongs to the other two parts */
  const lay=navGetLayout(),mine=['profile','settings','admin'],flat=lay.flatMap(x=>[...(x.type==='section'?[]:[x]),...(x.items||[])]);
  if(AREA!=='study'){
    const base=AREA==='games'?['games','chess','puzzles','tcg','anime-play','leaderboard']:['cool','jutsu','booth','dance','karaoke','rhythm','guitar','manga','anime-watch','anime-list'],extra=flat.map(x=>x.page).filter(p=>p&&p!=='url'&&areaOf(p)===AREA&&!['fun','entertainment'].includes(p));
    return [...new Set([...base,...extra])].map(p=>areaItem(p)).filter(Boolean);
  }
  const fits=x=>x.url||!['games','cool'].includes(areaOf(x.page))&&!mine.includes(x.page)&&x.page!=='start';
  const own=lay.map(x=>{
    if(x.type!=='section')return fits(x)?x:null;
    const items=(x.items||[]).filter(fits);
    return areaOf(x.page)==='study'||items.length?{...x,items}:null;
  }).filter(Boolean),has=new Set(own.flatMap(x=>[x.page,...(x.items||[]).map(i=>i.page)]));
  const tools=['lang','read','mrt'].filter(p=>!has.has(p)).map(p=>areaItem(p)).filter(Boolean);
  return [...own,tools.length?{id:'sec-area-tools',type:'section',label:'Tools',page:'study',icon:'list',open:ls.get('amlq-nav-tools',true),items:tools}:null].filter(Boolean);
}
/* Back on the first page of each part goes Home */
function areaBack(){
  if(!areasOn()||!['overview','games','cool','study','all'].includes(VIEW))return false;
  const head=app.querySelector('.dashboard-head');if(!head)return true;
  let b=head.querySelector('.backbtn');
  if(!b){b=document.createElement('button');b.type='button';b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';head.prepend(b)}
  if(!b.classList.contains('ar-back')){b.className='backbtn ar-back';b.dataset.a='nav:start';b.title='Back to Home';b.setAttribute('aria-label','Back to Home')}
  return true;
}

/* ---------- Home ---------- */
const AREA_BOOKS=`<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="200" fill="#e9e2d3"/><rect y="168" width="320" height="32" fill="#8a6a48"/>${[[34,40,120,'#2f6b4f'],[78,34,138,'#c9512f'],[116,46,108,'#2d5fa8'],[166,30,128,'#e2ad27']].map(([x,w,h,c])=>`<rect x="${x}" y="${168-h}" width="${w}" height="${h}" rx="3" fill="${c}"/><rect x="${x+8}" y="${168-h+16}" width="${w-16}" height="22" rx="2" fill="#fff"/><rect x="${x}" y="152" width="${w}" height="5" fill="#00000026"/>`).join('')}<g transform="rotate(13 240 168)"><rect x="206" y="50" width="36" height="118" rx="3" fill="#75384f"/><rect x="214" y="66" width="20" height="22" rx="2" fill="#fff"/></g><path d="M262 168v-30h26v30z" fill="#1d7378"/><path d="M268 138V96M276 138v-50M283 138v-36" stroke="#171717" stroke-width="5" stroke-linecap="round"/></svg>`;
function areaNext(){
  try{
    const all=ovAllProjects().filter(p=>p.id!=='aml'||AMLON||ovLoadProj('aml').length),e=ovVisibleAssessments(ovLoadAll(all)).filter(x=>x.kind!=='hbl'&&!ovIsDone(x)&&ovIn(x.date)>=0).sort((a,b)=>a.date.localeCompare(b.date))[0];
    if(!e)return '';
    const n=ovIn(e.date);return `Next: ${ndShort(e._pname)} ${ndTitle(e)} ${n===0?'today':n===1?'tomorrow':`in ${n} days`}`;
  }catch{return ''}
}
function startPage(){
  if(!areasOn())return overviewPage();
  VIEW='start';RV=null;profileDraft=null;
  const name=String((ndTry(()=>profileDetails().name)||ndTry(()=>firstName(SY.user?.displayName))||'')).trim().split(/\s+/)[0].slice(0,18);
  const card=(area,pic,line,note)=>`<button type="button" class="ar-card" data-a="nav:${AREA_HOME[area]}"><span class="ar-pic">${pic}</span><span class="ar-t"><b>${AREA_NAME[area]}</b><span>${line}</span>${note?`<small>${esc(note)}</small>`:''}</span></button>`;
  app.innerHTML=`<div class="dashboard-head"><h2>${name?`Hi ${esc(name)}, what now?`:'What now?'}</h2></div>
    <section class="ar-pick" aria-label="Pick one">
      ${card('study',AREA_BOOKS,'Quiz, notes, timetable and files',areaNext())}
      ${card('games',ndPicture('chess'),'Chess, puzzles, cards and anime quiz',coins()?`${coins().toLocaleString()} coins`:'')}
      ${card('cool',ndPicture('jutsu'),canMediaAdmin()&&FEAT.manga?'Camera fun, singing, manga and anime':'Camera fun, singing, dance and guitar','')}
    </section>`;
}
const ndTry=fn=>{try{return fn()}catch{return ''}};

/* ---------- every page of one part ---------- */
function areaTiles(area){
  const all=new Map(funAllCatalog().map(x=>[x.id,x]));
  const ids=area==='games'?['anime-play','chess','tcg','puzzles']:area==='study'?['overview','home','proj','tracker','timetable','note','files','noema','lang','read','mrt']:['jutsu','fog','booth','dance','ksing','manga','anime-watch','anime-list','guitar','analytics','watch-folder'];
  return ids.map(id=>all.get(id)).filter(x=>x&&(x.id!=='noema'||FEAT.ai)&&(x.id!=='tracker'||trackerUser())&&(!['manga','anime-watch'].includes(x.id)||fabPageAvailable(x.id)));
}
function areaPage(area){
  if(!areasOn())return area==='study'||area==='all'?overviewPage():funOverviewPage();
  VIEW=area;
  const list=areaTiles(area);
  if(area==='study'||area==='all'){
    const icon={home:'home',note:'note',overview:'overview',timetable:'timetable',tracker:'tracker',noema:'noema','anime-list':'anime-list'};
    const rows=l=>`<div class="ar-rows">${l.map(x=>`<button type="button" class="ar-row" data-a="${x.a}"><span class="ar-ic" aria-hidden="true">${icon[x.id]?`<svg class="svi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ND_NAV_ICON[icon[x.id]]}</svg>`:ic(x.ic)}</span><span><b>${esc(x.id==='note'?'Notes':x.name)}</b><small>${esc(AREA_SAY[x.id]||x.desc)}</small></span></button>`).join('')}</div>`;
    /* All: every page, in the same three parts as Home */
    app.innerHTML=area==='all'?`<div class="dashboard-head"><h2>All pages</h2></div>${['study','games','cool'].map(a=>`<section class="ar-all" aria-labelledby="ar-all-${a}"><h3 id="ar-all-${a}">${AREA_NAME[a]}</h3>${rows(areaTiles(a))}</section>`).join('')}`:`<div class="dashboard-head"><h2>All study pages</h2></div>${rows(list)}`;
    return;
  }
  const own=funLoadFolders().filter(f=>f?.id&&!['games','entertainment','tools'].includes(f.id)&&f.items?.length);
  app.innerHTML=`<div class="gm-page"><div class="dashboard-head"><h2>Cool stuff</h2></div><section class="gm-grid d2-games" aria-label="Pick one">${list.map(x=>`<button type="button" class="gm-tile" data-a="${x.a}" data-gk="${x.a}"><span class="d2-pic">${ndPicture(x.a)}</span><b>${esc(x.name)}</b><span class="gm-desc">${esc(AREA_SAY[x.id]||x.desc)}</span></button>`).join('')}</section>
    ${own.length?`<div class="ar-rows">${own.map(f=>`<button type="button" class="ar-row" data-a="nav:fun-folder:${esc(f.id)}"><span class="ar-ic" aria-hidden="true">${ic('folder')}</span><span><b>${esc(f.name||'Folder')}</b><small>${f.items.length} item${f.items.length===1?'':'s'}</small></span></button>`).join('')}</div>`:''}</div>`;
}
const AREA_SAY={'anime-play':'Name the anime, character or song',chess:'Play the computer or a friend',tcg:'Open packs, build a deck, battle',puzzles:'Sudoku, Mines and Block Drop',overview:'What is next and your to-do list',home:'Practise questions from your notes',proj:'Add or change your modules',tracker:'Steps and to-do for each project',timetable:'Tests, deadlines and classes',note:'Quick notes and reminders',files:'Your notes, PDFs and slides',noema:'Ask your AI helper',lang:'Japanese, Korean and Spanish',read:'Five minutes of reading a day',mrt:'Bus, MRT and walking directions',
  jutsu:'Hand signs, fog mirror and anime face',booth:'Take a photo strip and save it',dance:'Copy the moves and get a score',ksing:'Sing along, or tap the rhythm',manga:'Read manga','anime-watch':'Find and watch anime','anime-list':'What you watch and read',guitar:'Chords and a tuner',analytics:'Scan videos and songs'};
