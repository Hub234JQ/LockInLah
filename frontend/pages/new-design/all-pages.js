/* ---------- NEW DESIGN: All pages. A search box, the five pages you use most, the pages you opened last, then every page ----------
   What you open is counted on this device only and never sent anywhere. Restricted pages are not counted. */
const SEEN_KEY='rq-pages',SEEN_DAY=864e5,
  SEEN_AS={quiz:'home',result:'home',review:'home',edit:'home','tracker-locked':'tracker','ov-detail':'timetable',obsidian:'files',chess3d:'chess',chess4d:'chess',guess:'anime-play',webquiz:'anime-play',karaoke:'ksing',rhythm:'ksing'},
  SEEN_YOU=[['analytics','Analytics','Scan videos and songs','search'],['profile','Profile','Your stats and coins','user'],['friends','Friends','Chat, codes and shared files','users'],['leaderboard','Leaderboard','Scores and coins','trophy'],['settings','Settings','Look, features, AI and backups','gear'],['help','Help','Short clips for every page','help']];
let SEEN_LAST='',SEEN_ALL=false,SEEN_Q='';
const seenRead=()=>{const v=ls.get(SEEN_KEY,{});return v&&typeof v==='object'&&!Array.isArray(v)?v:{}};
/* a visit counts half after two weeks, so the top five follows what you do now */
const seenScore=([n,t],now=Date.now())=>n*Math.pow(.5,Math.max(0,now-t)/(14*SEEN_DAY));
function seenPage(key){
  const page=SEEN_AS[key]||key;
  if(!page||page===SEEN_LAST)return;
  SEEN_LAST=page;
  if(!allPages().has(page))return;
  const all=seenRead(),now=Date.now(),old=Array.isArray(all[page])?all[page]:[0,now];
  all[page]=[Math.round((seenScore(old,now)+1)*100)/100,now];ls.set(SEEN_KEY,all);
}
function allPages(){
  const m=new Map();
  for(const a of areaList())for(const x of areaTiles(a))if(x.id!=='watch-folder')m.set(x.id,x);
  for(const [id,name,desc,ic] of SEEN_YOU)if(fabPageAvailable(id)&&window.canAccessView?.(id)!==false)m.set(id,{id,a:'nav:'+id,name,desc,ic});
  return m;
}
const seenAgo=t=>{
  const m=Math.floor((Date.now()-t)/60000),d=new Date(t),days=Math.round((new Date().setHours(0,0,0,0)-new Date(t).setHours(0,0,0,0))/SEEN_DAY);
  return m<1?'Just now':m<60?m+' min ago':days<1?Math.floor(m/60)+(m<120?' hour ago':' hours ago'):days===1?'Yesterday':days<7?days+' days ago':d.toLocaleDateString('en-GB',{day:'numeric',month:'short'});
};
const AREA_IC={home:'home',note:'note',overview:'overview',timetable:'timetable',tracker:'tracker',noema:'noema','anime-list':'anime-list'};
const areaIcon=x=>AREA_IC[x.id]?`<svg class="svi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ND_NAV_ICON[AREA_IC[x.id]]}</svg>`:ic(x.ic);
const areaLabel=x=>x.id==='note'?'Notes':x.name;
const areaRows=l=>`<div class="ar-rows">${l.map(x=>`<button type="button" class="ar-row" data-a="${x.a}" data-find="${esc([areaLabel(x),x.desc,AREA_SAY[x.id]||'',ALL_WORDS[x.id]||''].join(' ').toLowerCase())}"><span class="ar-ic" aria-hidden="true">${areaIcon(x)}</span><span><b>${esc(areaLabel(x))}</b><small>${esc(AREA_SAY[x.id]||x.desc)}</small></span></button>`).join('')}</div>`;
/* other words a student may type */
const ALL_WORDS={overview:'dashboard next deadline',home:'questions practice revise test exam daily',proj:'module subject new import',tracker:'tasks steps',timetable:'calendar schedule class exam date',note:'reminder to do',files:'obsidian pdf markdown slides',noema:'ai chat voice',lang:'japanese korean spanish words',read:'bible news',mrt:'bus train map route','anime-play':'guess',chess:'board',tcg:'pokemon cards battle',puzzles:'sudoku mines blocks tetris',jutsu:'camera filter face fog',booth:'camera picture photo',ksing:'karaoke song sing rhythm music',guitar:'chords tuner',piano:'keyboard song record',learn:'daily fact random general knowledge','anime-list':'anime manga tracker',courts:'badminton activesg sport hall book court',settings:'theme colour dark ai backup',friends:'chat',help:'guide feedback new','ice-breaker':'group questions party friends class',story:'make comic manga write novel character lm studio book'};
function allPage(){
  const pages=allPages(),seen=Object.entries(seenRead()).filter(([p,v])=>pages.has(p)&&Array.isArray(v)),now=Date.now(),
    top=[...seen].sort((a,b)=>seenScore(b[1],now)-seenScore(a[1],now)).slice(0,5).map(([p])=>pages.get(p)),
    last=[...seen].sort((a,b)=>b[1][1]-a[1][1]),shown=last.slice(0,SEEN_ALL?20:4);
  app.innerHTML=`<div class="dashboard-head"><h2>All pages</h2></div>
    <label class="ap-find"><span aria-hidden="true">${ic('search')}</span><input id="ap-q" type="search" placeholder="Search pages" aria-label="Search pages" autocomplete="off" enterkeyhint="go" value="${esc(SEEN_Q)}"></label>
    <div id="ap-you" class="ap-you${top.length>2?'':' one'}">
      ${top.length>2?`<section aria-labelledby="ap-top"><h3 id="ap-top">Most used</h3><div class="ap-top">${top.map(x=>`<button type="button" data-a="${x.a}"><span class="ar-ic" aria-hidden="true">${areaIcon(x)}</span><b>${esc(ALL_SHORT[x.id]||areaLabel(x))}</b></button>`).join('')}</div></section>`:''}
      ${last.length?`<section aria-labelledby="ap-last"><div class="ap-h"><h3 id="ap-last">Recent</h3><button type="button" class="ap-link" id="ap-clear">Clear</button></div>
        <div class="ap-last">${shown.map(([p,v])=>{const x=pages.get(p);return `<button type="button" data-a="${x.a}"><span class="ar-ic" aria-hidden="true">${areaIcon(x)}</span><b>${esc(areaLabel(x))}</b><small>${seenAgo(v[1])}</small></button>`}).join('')}</div>
        ${last.length>4?`<button type="button" class="ap-link" id="ap-more" aria-expanded="${SEEN_ALL}">${SEEN_ALL?'Show less':'Show more'}</button>`:''}</section>`:''}
    </div>
    ${areaList().map(a=>`<section class="ar-all" aria-labelledby="ar-all-${a}"><h3 id="ar-all-${a}">${AREA_NAME[a]}</h3>${areaRows(areaTiles(a))}</section>`).join('')}
    <section class="ar-all" aria-labelledby="ar-all-you"><h3 id="ar-all-you">You and the site</h3>${areaRows(SEEN_YOU.map(([id])=>pages.get(id)).filter(Boolean))}</section>
    <div id="ap-none" hidden><p></p><button type="button" class="btn alt" id="ap-wide">Search everything</button></div>`;
  const q=document.getElementById('ap-q'),none=document.getElementById('ap-none');
  const filter=()=>{
    SEEN_Q=q.value;const words=q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);let n=0;
    document.getElementById('ap-you').hidden=!!words.length;
    app.querySelectorAll('.ar-all').forEach(s=>{let k=0;s.querySelectorAll('.ar-row').forEach(r=>{const on=words.every(w=>r.dataset.find.includes(w));r.hidden=!on;k+=on});s.hidden=!k;n+=k});
    none.hidden=!!n;if(!n)none.firstElementChild.textContent=`No page called “${q.value.trim()}”.`;
  };
  q.oninput=filter;if(SEEN_Q)filter();
  q.onkeydown=e=>{if(e.key==='Enter'&&q.value.trim()){e.preventDefault();const r=[...app.querySelectorAll('.ar-row')].find(x=>!x.hidden);if(r){SEEN_Q='';r.click()}}};
  document.getElementById('ap-wide').onclick=()=>{const t=q.value.trim();cmdOpen();const i=document.getElementById('cmd-in');if(i){i.value=t;i.dispatchEvent(new Event('input'))}};
  const more=document.getElementById('ap-more'),clear=document.getElementById('ap-clear');
  if(more)more.onclick=()=>{SEEN_ALL=!SEEN_ALL;allPage();document.getElementById('ap-more')?.focus()};
  if(clear)clear.onclick=()=>showModal('Clear your page history?','<p>Most used and Recent start again. Your pages and work stay.</p>','Clear',()=>{ls.set(SEEN_KEY,{});SEEN_ALL=false;if(VIEW==='all')allPage()});
}
const ALL_SHORT={'anime-play':'Anime Quiz',lang:'Languages',mrt:'Map',guitar:'Guitar',learn:'Learn New',tcg:'Cards',leaderboard:'Ranks'};
