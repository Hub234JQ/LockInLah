/* ---------- NEW DESIGN: All pages. A search box, the five pages you use most, the pages you opened last, then every page ----------
   What you open is counted on this device only and never sent anywhere. Restricted pages are not counted. */
const SEEN_KEY='rq-pages',SEEN_DAY=864e5,
  SEEN_SKIP=new Set(['watch-folder','bonus-quiz','admin','restricted-anime']),
  SEEN_AS={quiz:'home',result:'home',review:'home',edit:'home','tracker-locked':'tracker','ov-detail':'timetable',obsidian:'files',chess3d:'chess',chess4d:'chess',guess:'anime-play',webquiz:'anime-play',karaoke:'ksing'},
  SEEN_YOU=[['analytics','Analytics','Scan videos and songs','search'],['profile','Profile','Your stats and coins','user'],['friends','Friends','Chat, codes and shared files','users'],['leaderboard','Leaderboard','Scores and coins','trophy'],['settings','Settings','Look, features, AI and backups','gear'],['help','Help','Short clips for every page','help']],
  ALL_META_SKIP=new Set(['Home','All pages','Cool stuff','Entertainment','Games','Guide me']),
  ALL_CMD_ID={'Projects':'proj','Manga':'manga','Anime Watch':'anime-watch','Anime Quiz':'anime-play','Anime Rhythm':'rhythm','K Sing':'ksing','Chess':'chess','Sudoku':'sudoku','Mines':'mines','Block Drop':'blocks','Profile':'profile','Friends':'friends','Leaderboard':'leaderboard','Music panel':'music','Smart Watch Folder':'watch-folder'},
  ALL_CMD_ACTION={rhythm:'arc-rhythm',sudoku:'arc-sudoku',mines:'arc-mines',blocks:'arc-blocks',music:'nav:music','watch-folder':'restricted-anime-bonus-tab'},
  ALL_EXTRA_DESC={rhythm:'4-lane anime beat tapper',sudoku:'Number grid puzzle',mines:'Minesweeper puzzle with flags',blocks:'Falling block puzzle',fog:'Draw on steamy glass with your camera',music:'Study music player, Spotify and laptop helper',admin:'Dashboard, accounts, permissions and feedback'};
let SEEN_LAST='',SEEN_ALL=false,SEEN_Q='';
const seenRead=()=>{const v=ls.get(SEEN_KEY,{});return v&&typeof v==='object'&&!Array.isArray(v)?v:{}};
/* a visit counts half after two weeks, so the top five follows what you do now */
const seenScore=([n,t],now=Date.now())=>n*Math.pow(.5,Math.max(0,now-t)/(14*SEEN_DAY));
function seenPage(key){
  const page=SEEN_AS[key]||key;
  if(!page||page===SEEN_LAST||SEEN_SKIP.has(page))return;
  SEEN_LAST=page;
  if(!allPages().has(page))return;
  const all=seenRead(),now=Date.now(),old=Array.isArray(all[page])?all[page]:[0,now];
  all[page]=[Math.round((seenScore(old,now)+1)*100)/100,now];ls.set(SEEN_KEY,all);
}
function allPageAllowed(id){
  if(!id)return false;
  if(id==='admin')return !!ISADMIN;
  if(id==='watch-folder')return !!bonusQuizOwner();
  if(id==='noema')return !!FEAT.ai&&window.canAccessView?.('noema')!==false;
  if(id==='tracker')return !!trackerUser()&&window.canAccessView?.('tracker')!==false;
  if(id==='daily-quiz')return !signedOutVisitor()&&typeof dailyQuizPage==='function'&&window.canAccessView?.('daily-quiz')!==false;
  if(id==='fog')return typeof fogMirrorPage==='function'&&fabPageAvailable('fog')&&window.canAccessView?.('fog')!==false;
  if(id==='manga'||id==='anime-watch')return canMediaAdmin()&&fabPageAvailable(id)&&window.canAccessView?.(id)!==false;
  if(id==='sudoku'||id==='mines'||id==='blocks')return fabPageAvailable('puzzles')&&window.canAccessView?.('puzzles')!==false;
  if(id==='ksing')return fabPageAvailable('karaoke')&&window.canAccessView?.('ksing')!==false;
  if(id==='rhythm')return fabPageAvailable('rhythm')&&window.canAccessView?.('rhythm')!==false;
  if(id==='music')return true;
  return fabPageAvailable(id)&&window.canAccessView?.(id)!==false;
}
function allPageGroups(pages){
  const byLocation=new Map(),placed=new Set(),groups=[];
  for(const x of pages.values()){
    const id=pageLocationId(x.id);
    if(!byLocation.has(id))byLocation.set(id,[]);
    byLocation.get(id).push(x);
  }
  for(const {label,rows} of savedPageGroups()){
    const items=new Map();
    for(const row of rows)for(const x of byLocation.get(row.page)||[]){
      if(items.has(x.id))continue;
      const own=pageLocationId(x.id)===x.id||x.id==='ksing';
      const title=own&&row.label?ndEditShown(row):areaLabel(x);
      items.set(x.id,{...x,title,k:[x.k,x.name,label].filter(Boolean).join(' ')});
      placed.add(x.id);
    }
    if(items.size)groups.push({label,items:[...items.values()]});
  }
  const loose=[...pages.values()].filter(x=>!placed.has(x.id));
  if(loose.length)groups.push({label:'Not in a folder',items:loose});
  return groups;
}
function allPages(){
  const m=new Map(),kw=new Map();
  const addKw=(id,text)=>{if(!id||!text)return;kw.set(id,kw.has(id)?kw.get(id)+' '+text:text)};
  const put=item=>{if(item&&item.id&&!m.has(item.id)&&allPageAllowed(item.id))m.set(item.id,{...item})};
  for(const a of areaList())for(const x of areaTiles(a))put(x);
  if(allPageAllowed('daily-quiz'))put({id:'daily-quiz',a:'nav:daily-quiz',name:'Daily Quiz',desc:AREA_SAY['daily-quiz']||'A few new questions every day',ic:'zap'});
  if(allPageAllowed('fog'))put({id:'fog',a:'nav:fog',name:'Fog Mirror',desc:ALL_EXTRA_DESC.fog,ic:'sparkles'});
  for(const [id,name,desc,ic] of SEEN_YOU)put({id,a:'nav:'+id,name,desc,ic});
  for(const x of typeof funAllCatalog==='function'?funAllCatalog():[])put(x);
  if(allPageAllowed('admin'))put({id:'admin',a:'nav:admin',name:'Admin',desc:ALL_EXTRA_DESC.admin,ic:'shield'});
  for(const x of typeof cmdCatalog==='function'?cmdCatalog():[]){
    if(!x||!x.t)continue;
    if(x.t.startsWith('Settings — ')){addKw('settings',x.t+' '+(x.k||''));continue}
    if(x.t.startsWith('Help — ')){addKw('help',x.t+' '+(x.k||''));continue}
    if(x.t.startsWith('Admin — ')){addKw('admin',x.t+' '+(x.k||''));continue}
    if(ALL_META_SKIP.has(x.t)||['start','all','cool','ent','games'].includes(x.v))continue;
    const id=x.v||ALL_CMD_ID[x.t]||('cmd:'+x.t.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''));
    addKw(id,x.t+' '+(x.k||''));
    if(!m.has(id)){
      const isSynth=id.startsWith('cmd:');
      if(isSynth||allPageAllowed(id)){
        const a=ALL_CMD_ACTION[id]||(x.v?'nav:'+x.v:'');
        m.set(id,{id,a,name:x.t,desc:AREA_SAY[id]||ALL_EXTRA_DESC[id]||x.cat||'Page',ic:x.ic||'file',cat:x.cat||'',go:a?null:x.go});
      }
    }
  }
  for(const [id,item] of m){const extra=kw.get(id);if(extra)item.k=item.k?item.k+' '+extra:extra}
  return m;
}
const seenAgo=t=>{
  const m=Math.floor((Date.now()-t)/60000),d=new Date(t),days=Math.round((new Date().setHours(0,0,0,0)-new Date(t).setHours(0,0,0,0))/SEEN_DAY);
  return m<1?'Just now':m<60?m+' min ago':days<1?Math.floor(m/60)+(m<120?' hour ago':' hours ago'):days===1?'Yesterday':days<7?days+' days ago':d.toLocaleDateString('en-GB',{day:'numeric',month:'short'});
};
const AREA_IC={home:'home',note:'note',overview:'overview',timetable:'timetable',tracker:'tracker',noema:'noema','anime-list':'anime-list'};
const areaIcon=x=>AREA_IC[x.id]?`<svg class="svi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ND_NAV_ICON[AREA_IC[x.id]]}</svg>`:ic(x.ic);
const areaLabel=x=>x.title||(x.id==='note'?'Notes':x.name);
const areaRows=l=>`<div class="ar-rows">${l.map(x=>`<button type="button" class="ar-row"${x.a?` data-a="${esc(x.a)}"`:''}${!x.a&&x.go?` data-all-cmd="${esc(x.id)}"`:''} data-find="${esc([areaLabel(x),x.desc,AREA_SAY[x.id]||'',ALL_WORDS[x.id]||'',x.k||''].join(' ').toLowerCase())}"><span class="ar-ic" aria-hidden="true">${areaIcon(x)}</span><span><b>${esc(areaLabel(x))}</b><small>${esc(AREA_SAY[x.id]||x.desc)}</small></span></button>`).join('')}</div>`;
/* other words a student may type */
const ALL_WORDS={overview:'dashboard next deadline',home:'questions practice revise test exam daily','daily-quiz':'daily quiz 5 min streak practice revise',proj:'module subject new import',tracker:'tasks steps',timetable:'calendar schedule class exam date',note:'reminder to do',files:'obsidian pdf markdown slides',noema:'ai chat voice',lang:'japanese korean spanish words',read:'bible news',mrt:'bus train map route','anime-play':'guess',chess:'board',tcg:'pokemon cards battle',puzzles:'sudoku mines blocks tetris',jutsu:'camera filter face fog',fog:'fog mirror steam glass camera',booth:'camera picture photo',ksing:'karaoke song sing rhythm music',rhythm:'beat tapper music rhythm',guitar:'chords tuner',piano:'keyboard song record',learn:'daily fact random general knowledge','anime-list':'anime manga tracker',courts:'badminton activesg sport hall book court',sports:'sport bowling pool billiards table tennis ping pong soccer football',cooking:'cook recipe food video ingredients steps kitchen meal',settings:'theme colour dark ai backup',friends:'chat',help:'guide feedback new',admin:'admin dashboard users permissions feedback','ice-breaker':'group questions party friends class','board-games':'connect 4 tic tac toe noughts crosses 4 players',story:'make comic manga write novel character lm studio book'};
ALL_WORDS['sg-drive']='car drive singapore wallpaper 3d city tour night rain';
function allPage(){
  const pages=allPages(),seen=Object.entries(seenRead()).filter(([p,v])=>pages.has(p)&&!SEEN_SKIP.has(p)&&Array.isArray(v)),now=Date.now(),
    top=[...seen].sort((a,b)=>seenScore(b[1],now)-seenScore(a[1],now)).slice(0,5).map(([p])=>pages.get(p)),
    last=[...seen].sort((a,b)=>b[1][1]-a[1][1]),shown=last.slice(0,SEEN_ALL?20:4);
  const groups=allPageGroups(pages);
  app.innerHTML=`<div class="dashboard-head"><h2>All pages</h2></div>
    <label class="ap-find"><span aria-hidden="true">${ic('search')}</span><input id="ap-q" type="search" placeholder="Search pages" aria-label="Search pages" autocomplete="off" enterkeyhint="go" value="${esc(SEEN_Q)}"></label>
    <div id="ap-you" class="ap-you${top.length>2?'':' one'}">
      ${top.length>2?`<section aria-labelledby="ap-top"><h3 id="ap-top">Most used</h3><div class="ap-top">${top.map(x=>`<button type="button" data-a="${x.a}"><span class="ar-ic" aria-hidden="true">${areaIcon(x)}</span><b>${esc(ALL_SHORT[x.id]||areaLabel(x))}</b></button>`).join('')}</div></section>`:''}
      ${last.length?`<section aria-labelledby="ap-last"><div class="ap-h"><h3 id="ap-last">Recent</h3><button type="button" class="ap-link" id="ap-clear">Clear</button></div>
        <div class="ap-last">${shown.map(([p,v])=>{const x=pages.get(p);return `<button type="button" data-a="${x.a}"><span class="ar-ic" aria-hidden="true">${areaIcon(x)}</span><b>${esc(areaLabel(x))}</b><small>${seenAgo(v[1])}</small></button>`}).join('')}</div>
        ${last.length>4?`<button type="button" class="ap-link" id="ap-more" aria-expanded="${SEEN_ALL}">${SEEN_ALL?'Show less':'Show more'}</button>`:''}</section>`:''}
    </div>
    ${groups.map(({label,items},i)=>`<section class="ar-all" aria-labelledby="ar-all-${i}"><h3 id="ar-all-${i}">${esc(label)}</h3>${areaRows(items)}</section>`).join('')}
    <div id="ap-none" hidden><p></p><button type="button" class="btn alt" id="ap-wide">Search everything</button></div>`;
  const q=document.getElementById('ap-q'),none=document.getElementById('ap-none');
  const filter=()=>{
    SEEN_Q=q.value;const words=q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);let n=0;
    document.getElementById('ap-you').hidden=!!words.length;
    app.querySelectorAll('.ar-all').forEach(s=>{const heading=s.querySelector('h3').textContent.toLowerCase();let k=0;s.querySelectorAll('.ar-row').forEach(r=>{const on=words.every(w=>r.dataset.find.includes(w)||heading.includes(w));r.hidden=!on;k+=on});s.hidden=!k;n+=k});
    none.hidden=!!n;if(!n)none.firstElementChild.textContent=`No page called “${q.value.trim()}”.`;
  };
  q.oninput=filter;if(SEEN_Q)filter();
  q.onkeydown=e=>{if(e.key==='Enter'&&q.value.trim()){e.preventDefault();const r=[...app.querySelectorAll('.ar-row')].find(x=>!x.hidden);if(r){SEEN_Q='';r.click()}}};
  app.querySelectorAll('[data-all-cmd]').forEach(b=>b.addEventListener('click',()=>{pages.get(b.dataset.allCmd)?.go?.();window.scrollTo(0,0)}));
  document.getElementById('ap-wide').onclick=()=>{const t=q.value.trim();cmdOpen();const i=document.getElementById('cmd-in');if(i){i.value=t;i.dispatchEvent(new Event('input'))}};
  const more=document.getElementById('ap-more'),clear=document.getElementById('ap-clear');
  if(more)more.onclick=()=>{SEEN_ALL=!SEEN_ALL;allPage();document.getElementById('ap-more')?.focus()};
  if(clear)clear.onclick=()=>showModal('Clear your page history?','<p>Most used and Recent start again. Your pages and work stay.</p>','Clear',()=>{ls.set(SEEN_KEY,{});SEEN_ALL=false;if(VIEW==='all')allPage()});
}
const ALL_SHORT={'anime-play':'Anime Quiz','daily-quiz':'Daily Quiz',lang:'Languages',mrt:'Map',guitar:'Guitar',learn:'Learn New',tcg:'TCG',leaderboard:'Ranks',rhythm:'Rhythm',blocks:'Blocks'};
