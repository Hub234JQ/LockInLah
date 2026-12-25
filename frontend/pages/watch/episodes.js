const AW_YT_CH=/^(muse|ani-one|anione|tropics anime|crunchyroll|tms anime|anime! on tms official channel$|it['’]s anime|gundam\.?info|gundam channel intl\b|toei animation|aniplex|pony canyon|kadokawa|bilibili|anime ?time|discotek|retro ?crush|viz)/i;
const awAgoDays=a=>{const m=String(a||'').match(/(\d+)\s*(second|minute|hour|day|week|month|year)/i);if(!m)return 9999;return +m[1]*({second:0,minute:0,hour:1/24,day:1,week:7,month:30,year:365})[m[2].toLowerCase()]};
const awSecs=l=>(l||'').split(':').reduce((t,x)=>t*60+(+x||0),0);
// Official uploads can advertise English subtitles and original Japanese audio together.
const awEnglishDub=title=>/\b(?:english|eng)\s+dub(?:bed)?\b|[\(\[|–-]\s*dub(?:bed)?\s*[\)\]]?|\bdubbed\b/i.test(String(title||''));
const awAudioLabel=title=>awEnglishDub(title)?'Dub':'Sub';
const awAnimeTitle=(name,rawTitle='')=>{
  const base=String(name||'').replace(/\s*\((?:sub|dub)\)\s*$/i,'').replace(/[\s:|｜–-]+$/,'').trim();
  return base?`${base} (${awAudioLabel(rawTitle||name)})`:'';
};
const awIsChineseChannel=channel=>/[\u4e00-\u9fff]|中文|動畫頻道/i.test(String(channel||''));
const awBaseChannel=channel=>String(channel||'').trim().replace(/\s+(?:and|&)\s+(?:\d+\s+more|.+)$/i,'').trim();
const awChannelLabel=channel=>{
  const raw=awBaseChannel(channel);
  if(!raw)return '';
  return awIsChineseChannel(raw)?'Chinese Anime':raw;
};
const awEpisodeChannel=channel=>AW_YT_CH.test(awBaseChannel(channel))&&!/\bindia\b/i.test(channel);
const AW_EPISODE_NUMBER=/(?:\bep(?:isode)?\.?\s*|#|第|\bs\d+\s*e)(\d{1,4})(?:\s*[~～–-]\s*(\d{1,4}))?/i;
const AW_COMPLETE_TITLE=/\b(?:complete series|full series|all episodes|full episodes?|full anime|marathon|binge watch|complete season(?:\s*\d+)?|full season(?:\s*\d+)?|season\s*\d+\s+complete|ep(?:isode)?s?\.?\s*0?\d+\s*[-~～–]\s*\d+)\b|全集/i;
const awSeriesName=t=>{
  const label=String(t||'');
  const retro=label.match(/^(.*?)\s*\|\s*FULL EPISODE\s*\|\s*S(\d+)\s+E\d+\s*\|\s*RetroCrush/i);
  if(retro)return retro[1].split(' | ').at(-1).trim()+' Season '+Number(retro[2]);
  return label.replace(/【[^】]*】|\[[^\]]*\]|\([^)]*(?:sub|S\d+E\d+)[^)]*\)/gi,'').replace(/[《》「」]/g,'').replace(/\s*#\d+.*$/,'').split(/\s+[-–|｜:]\s+(?:ep|episode)\b/i)[0].replace(/\s+(?:ep|episode)\.?\s*\d+.*$/i,'').trim()||t;
};
function awEpisodeIdentity(title){
  const name=awSeriesName(title).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const season=name.match(/\b(?:season|s)\s*(\d+)\b/i);
  return {title:name.replace(/\b(?:season|s)\s*\d+\b/gi,'').replace(/[^a-z0-9]/g,''),season:season?Number(season[1]):null};
}
const AW_APPRAISAL_SERIES='asareincarnatedaristocratillusemyappraisalskilltoriseintheworld';
function awSeasonOffset(series){
  if(series.title!==AW_APPRAISAL_SERIES)return 0;
  if(series.season===2)return 12;
  return series.season===3?24:0;
}
function awSeasonEpisode(w,number){
  const offset=awSeasonOffset(awEpisodeIdentity(w.name));
  return number>offset&&number<=offset+12?number-offset:number;
}
function awRelatedSeasons(w){
  const series=awEpisodeIdentity(w.name);
  const seasons=new Set();
  if(series.title===AW_APPRAISAL_SERIES)[1,2,3].forEach(season=>seasons.add(season));
  for(const video of [...(AW.ltList||[]),...(AW.faList||[])]){
    const candidate=awEpisodeIdentity(video.name);
    if(candidate.title===series.title)seasons.add(candidate.season||1);
  }
  seasons.delete(series.season||1);
  return [...seasons].sort((a,b)=>a-b);
}
function awRelatedSeasonsHTML(w){
  if(w.movie)return '';
  const seasons=awRelatedSeasons(w);
  return seasons.length?`<section class="zone aw-episode-options"><h3>Related seasons</h3><div class="row aw-exact-results">${seasons.map(season=>`<button type="button" class="chip" data-a="aw-related-season" data-v="${season}">Season ${season}</button>`).join('')}</div></section>`:'';
}
function awExactEpisodeMatch(video,series,episode){
  if(!/^[\w-]{11}$/.test(video.id)||!awEpisodeChannel(video.ch)||typeof video.title!=='string'||
     /trailer|\bpv\b|preview|\bclips?\b|recap|highlights?/i.test(video.title))return false;
  const duration=awSecs(video.len);
  if(duration<15*60||duration>45*60)return false;
  const number=video.title.match(AW_EPISODE_NUMBER);
  if(!number||number[2])return false;
  const found=Number(number[1]),offset=awSeasonOffset(series);
  if(found!==episode&&!(offset&&found<=12&&found+offset===episode))return false;
  const candidate=awEpisodeIdentity(video.title);
  return !!series.title&&candidate.title===series.title&&candidate.season===series.season;
}
function awWatchUploads(w){
  const uploads=[...(AW.watchEps||[]),...(w.foundUploads?.values()||[])];
  if(w.ep&&!uploads.some(upload=>upload.id===w.id))uploads.push(w);
  return uploads;
}
function awWatchEpisodeGrid(w){
  const byEpisode=new Map();
  for(const upload of awWatchUploads(w)){
    if(!byEpisode.has(upload.ep)||upload.id===AW.ytId)byEpisode.set(upload.ep,upload);
  }
  return [...byEpisode.values()].sort((a,b)=>a.ep-b.ep);
}
function awWatchEpisodeGridHTML(w,episodes){
  const byNumber=new Map(episodes.map(e=>[e.ep,e]));
  const identity=awEpisodeIdentity(w.name),offset=awSeasonOffset(identity);
  const highest=offset?offset+12:episodes.at(-1)?.ep||0;
  const first=offset?offset+1:identity.season>1?(episodes[0]?.ep||1):1;
  const span=Math.max(0,highest-first+1);
  const numbers=span<=100?Array.from({length:span},(_,i)=>i+first):[...byNumber.keys()];
  return numbers.map(number=>{
    const e=byNumber.get(number);
    return `<button type="button" class="aw-ep${e?.id===AW.ytId?' on':''}${e?'':' aw-ep-unfound'}" data-a="aw-w-choose-ep" data-v="${number}" title="${esc(e?.title||'Find episode '+number+' across channels')}"${e?.id===AW.ytId?' aria-current="true"':''}>${awSeasonEpisode(w,number)}</button>`;
  }).join('');
}
function awWatchNavigationHTML(w,episodes){
  const current=awWatchUploads(w).find(e=>e.id===AW.ytId)?.ep||w.ep;
  if(!current)return '';
  const prev=episodes.findLast(e=>e.ep<current),next=episodes.find(e=>e.ep>current);
  return `${prev?`<button type="button" class="chip" data-a="aw-w-ep" data-v="${esc(prev.id)}">‹ Ep ${awSeasonEpisode(w,prev.ep)}</button>`:''}
    ${w.nextLookup===current+1&&next?.ep!==current+1?`<span class="mut" role="status">Looking for Ep ${awSeasonEpisode(w,current+1)}…</span>`:
    next?`<button type="button" class="btn" data-a="aw-w-ep" data-v="${esc(next.id)}">${next.ep===current+1?'Next':'Next found'}: Ep ${awSeasonEpisode(w,next.ep)} ›</button>`:''}`;
}
function awRefreshWatchEpisodes(w){
  if(AW.watch!==w||VIEW!=='anime-watch'||AW.tab!=='full')return;
  const episodes=awWatchEpisodeGrid(w);
  const grid=document.getElementById('aw-watch-episode-grid');
  if(grid)grid.innerHTML=awWatchEpisodeGridHTML(w,episodes);
  const count=document.getElementById('aw-watch-episode-count');
  if(count)count.textContent=AW.watchEpsBusy?'Finding more…':episodes.length+' found';
  const nav=document.getElementById('aw-watch-episode-nav');
  if(nav)nav.innerHTML=awWatchNavigationHTML(w,episodes);
  const meta=document.getElementById('aw-watch-episode-meta');
  if(meta)meta.innerHTML=awWatchEpisodeMeta(w);
}
function awWatchEpisodeMeta(w){
  const uploads=awWatchUploads(w).filter(upload=>upload.id===AW.ytId);
  const current=uploads[0],channel=uploads.find(upload=>upload.ch)?.ch;
  const released=uploads.find(upload=>upload.ago)?.ago;
  return esc([current?'Episode '+awSeasonEpisode(w,current.ep):w.movie?'Movie':w.full?'Full series':w.ep?'Episode '+awSeasonEpisode(w,w.ep):'',
    awChannelLabel(channel),released?'Uploaded '+released:''].filter(Boolean).join(' · '))+
    (awPosLabel(AW.ytId)?' · last stopped '+esc(awFmt(awPos(AW.ytId).t)):'');
}
function awEpisodeChannelsHTML(w){
  const current=awWatchUploads(w).find(upload=>upload.id===AW.ytId);
  const episode=w.choosingEpisode||current?.ep||w.ep;
  if(!episode)return '';
  const state=w.exact?.episode===episode?w.exact:null;
  const items=[...new Map(awWatchUploads(w).filter(upload=>upload.ep===episode).map(upload=>[upload.id,upload])).values()];
  return `<h4>Channels · Episode ${awSeasonEpisode(w,episode)}</h4>
    <div class="row aw-exact-results" role="group" aria-label="Episode ${awSeasonEpisode(w,episode)} channels">
      ${items.map(upload=>`<button type="button" class="chip${upload.id===AW.ytId?' on':''}" data-a="aw-w-ep" data-v="${esc(upload.id)}" aria-pressed="${upload.id===AW.ytId}" title="${esc(upload.title)}">${esc(awChannelLabel(upload.ch||'Current upload'))} · ${awAudioLabel(upload.title)}</button>`).join('')}
      <button type="button" class="chip" data-a="aw-w-find-channels" data-v="${episode}"${state?.busy?' disabled':''}>Find other channels</button>
    </div>${state?.message?`<p class="mut" role="status">${esc(state.message)}</p>`:''}`;
}
function awRefreshEpisodeChannels(w){
  if(AW.watch!==w||VIEW!=='anime-watch'||AW.tab!=='full')return;
  const output=document.getElementById('aw-exact-results');
  if(output)output.innerHTML=awEpisodeChannelsHTML(w);
}
function awFindMissingNext(w){
  if(AW.watch!==w||w.full||AW.watchEpsBusy||!mgProxy())return;
  const current=awWatchUploads(w).find(e=>e.id===AW.ytId)?.ep||w.ep;
  if(!current)return;
  const target=current+1;
  if(awSeasonOffset(awEpisodeIdentity(w.name))&&awSeasonEpisode(w,target)>12)return;
  w.nextAttempts??=new Set();
  if(w.nextAttempts.has(target)||awWatchUploads(w).some(e=>e.ep===target))return;
  w.nextAttempts.add(target);
  w.nextLookup=target;
  awRefreshWatchEpisodes(w);
  void awFindExactEpisode(w,target,true);
}
async function awFindExactEpisode(w,episode,automatic=false){
  const state={episode,busy:true,message:'Searching official channels…'};
  if(!automatic)w.exact=state;
  const update=()=>{if(w.exact===state)awRefreshEpisodeChannels(w)};
  update();
  const proxy=mgProxy();
  if(!proxy){state.busy=false;state.message='Connect the Manga Worker to search YouTube.';update();return}
  const series=awEpisodeIdentity(w.name);
  const shortName=w.name.length>78?w.name.slice(0,72).replace(/\s+\S*$/,'')+(series.season?' Season '+series.season:''):w.name;
  const local=awSeasonEpisode(w,episode);
  const queries=[shortName+' episode '+episode,shortName+' #'+episode,shortName+' episode '+local+' English sub'];
  const responses=await Promise.allSettled(queries.map(async query=>{
    const response=await fetch(proxy+'/?yt='+encodeURIComponent(query),{signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw new Error();
    return response.json();
  }));
  if(AW.watch!==w||(!automatic&&w.exact!==state))return;
  const items=new Map();
  for(const response of responses){
    if(response.status!=='fulfilled'||!Array.isArray(response.value))continue;
    for(const video of response.value){
      if(awExactEpisodeMatch(video,series,episode))items.set(video.id,{...video,ep:episode});
    }
  }
  state.busy=false;
  if(items.size){
    w.foundUploads??=new Map();
    for(const upload of items.values())w.foundUploads.set(upload.id,upload);
  }
  if(w.nextLookup===episode)w.nextLookup=null;
  if(automatic||items.size)awRefreshWatchEpisodes(w);
  state.message=items.size?`Found ${items.size} official ${items.size===1?'upload':'uploads'} for Episode ${local}.`:
    responses.every(response=>response.status==='rejected')?'YouTube search could not be reached. Try again.':`No matching official upload found for episode ${local}.`;
  update();
}
async function awLoadWatchEps(w){
  const px=mgProxy();if(!px||w.full)return;
  AW.watchEpsBusy=true;
  awRefreshWatchEpisodes(w);
  const series=awEpisodeIdentity(w.name);
  const nearby=w.ep>1?' #'+(w.ep-1):' episode 1';
  const qs=[w.name+' episode',w.name+nearby,w.name+' '+w.ch];
  const res=(await Promise.allSettled(qs.map(q=>fetch(px+'/?yt='+encodeURIComponent(q),{signal:AbortSignal.timeout(12000)}).then(r=>r.ok?r.json():[])))).flatMap(x=>x.status==='fulfilled'&&Array.isArray(x.value)?x.value:[]);
  if(AW.watch!==w)return;
  const byEp=new Map();
  for(const v of [...res,...(AW.ltList||[])]){
    const raw=Number(String(v.title||'').match(AW_EPISODE_NUMBER)?.[1]);
    const ep=raw>0&&raw<=12?raw+awSeasonOffset(series):raw;
    if(!ep||!awExactEpisodeMatch(v,series,ep))continue;
    const dub=awEnglishDub(v.title),had=byEp.get(ep);
    if(!had||(had.dub&&!dub))byEp.set(ep,{ep,id:v.id,title:v.title,ch:v.ch,len:v.len,ago:v.ago,dub});
  }
  if(w.ep&&!byEp.has(w.ep))byEp.set(w.ep,{ep:w.ep,id:w.id,title:w.title,ch:w.ch,len:w.len,ago:w.ago});
  AW.watchEps=[...byEp.values()].sort((a,b)=>a.ep-b.ep);AW.watchEpsBusy=false;
  awRefreshWatchEpisodes(w);
  awFindMissingNext(w);
}
let awAnimeSession,awAnimeBrowseScroll=0;
function awRememberAnimeWatch(){
  if(VIEW!=='anime-watch'||!AW.ytId||!document.getElementById('aw-yt-frame'))return;
  const resume={id:AW.ytId,time:AWC.t,paused:AWC.state!==1&&AWC.state!==3};
  awAnimeSession={owner:SY.user?.uid,ytId:AW.ytId,ytList:AW.ytList,videoInput:AW.videoInput,
    watch:AW.watch,watchEps:AW.watchEps,sel:AW.sel,resume};
}
window.addEventListener('scroll',()=>{
  if(VIEW==='anime-watch'&&AW.tab==='catalog'&&document.getElementById('aw-watch-grid'))awAnimeBrowseScroll=window.scrollY;
  const topBtn=document.getElementById('aw-top-btn');
  if(topBtn)topBtn.classList.toggle('show',window.scrollY>350);
},{passive:true});
function awWatch(x,full){
  if(VIEW==='anime-watch'&&AW.tab==='catalog')awAnimeBrowseScroll=window.scrollY;
  AW.tab='full';
  const name=x.name||awSeriesName(x.title);
  const ep=x.ep>0&&x.ep<=12?x.ep+awSeasonOffset(awEpisodeIdentity(name)):x.ep||0;
  const w={id:x.id,title:x.title,name,ch:x.ch||'',ep,len:x.len||'',ago:x.ago||'',full:!!full||!x.ep,movie:!!x.movie};
  AW.watch=w;AW.watchEps=w.ep?[w]:[];AW.watchEpsBusy=false;AW.sel=null;
  awAddHist({id:'yt:'+w.id,title:w.name,cover:'https://i.ytimg.com/vi/'+w.id+'/mqdefault.jpg'},w.id,w.movie?'Movie':w.ep?'Ep '+w.ep:'Full anime');
  awPlayVideoInput('https://www.youtube.com/watch?v='+w.id);window.scrollTo(0,0);
  void awLoadWatchEps(w);
}
function awListBar(k,sorts,filters){
  const q=AW[k+'Q']||'',so=AW[k+'Sort']||sorts[0][0],f=AW[k+'F']||'';
  return `<div class="aw-fa-bar"><input id="aw-${k}-q" class="aw-list-q" type="search" placeholder="Filter by name" value="${esc(q)}" aria-label="Filter by name">
    <select id="aw-${k}-f" aria-label="Show">${filters.map(([v,l])=>`<option value="${v}"${f===v?' selected':''}>${l}</option>`).join('')}</select>
    <select id="aw-${k}-sort" aria-label="Sort">${sorts.map(([v,l])=>`<option value="${v}"${so===v?' selected':''}>${l}</option>`).join('')}</select></div>`;
}
function awListApply(k,list,get){
  const q=(AW[k+'Q']||'').trim().toLowerCase(),f=AW[k+'F']||'',so=AW[k+'Sort']||'new';
  let out=list.filter(x=>{const g=get(x);if(q&&!g.title.toLowerCase().includes(q))return false;if(f==='prog')return g.pc>0&&g.pc<90;if(f==='new')return !g.pc;if(f==='done')return g.pc>=90;return true});
  const by={new:(a,b)=>get(b).at-get(a).at,old:(a,b)=>get(a).at-get(b).at,az:(a,b)=>get(a).title.localeCompare(get(b).title),most:(a,b)=>get(b).pc-get(a).pc}[so];
  return by?[...out].sort(by):out;
}
function awCardHTML(a,v,img,title,sub,vid,movable=false){
  const p=vid?awPos(vid):{},pc=p.d?Math.min(100,p.t/p.d*100):0;
  return `<button type="button" class="aw-fa-card" data-a="${a}" data-v="${esc(v)}" title="${esc(title)}" ${movable?awLibraryDragAttributes(v):''}><span class="aw-fa-th">${img?`<img src="${esc(img)}" alt="" loading="lazy"${movable?' draggable="false"':''}>`:''}${p.t?`<span class="aw-fa-len">${esc(awFmt(p.t))}${p.d?' / '+esc(awFmt(p.d)):''}</span>`:''}${pc?`<span class="aw-prog"><i style="width:${pc.toFixed(1)}%"></i></span>`:''}</span><b>${esc(title)}</b><span class="mut">${esc(sub)}</span></button>`;
}
const AW_LIST_SORTS=[['new','Recent'],['old','Oldest'],['az','A–Z'],['most','Most watched']],AW_LIST_FILTERS=[['','All'],['prog','In progress'],['new','Not started'],['done','Finished']];
const AW_MORE_CH=['Muse Asia','Ani-One Asia','Tropics Anime Asia','Ani-One',"It's Anime powered by REMOW",'Crunchyroll','GundamInfo','AnimeTime','Bilibili anime','Pony Canyon anime','Aniplex anime','Kadokawa anime'];
const AW_MORE_TAGS=['action','fantasy','isekai','romance','comedy','adventure','sci-fi','mystery','slice of life','school','sports','harem','mecha','horror','music','magic','historical','psychological','drama','2026','2025','2024','2023','2022','season 2','season 3','english dub'];
const AW_FEATURED_CHANNELS=['GundamInfo','Tropics Anime Asia'];
const awChannelKey=channel=>{
  const base=awBaseChannel(channel);
  if(awIsChineseChannel(base))return 'chineseanime';
  const key=base.toLowerCase().replace(/[^a-z0-9]/g,'');
  if(key==='gundamchannelintl')return 'gundaminfo';
  if(key==='animeontmsofficialchannel')return 'tmsanime';
  return key;
};
const awVideoCategory=video=>{
  if(awIsChineseChannel(video?.ch)||(/[\u4e00-\u9fff]/.test(String(video?.title||''))&&!/\b(?:eng(?:lish)?\s*(?:sub|dub)|multi-?sub)\b/i.test(String(video?.title||''))))return 'chinese';
  return awEnglishDub(video?.title)?'dub':'sub';
};
const AW_CAT_LABELS={sub:'Sub',dub:'Dub',chinese:'Chinese'};
const awMatchesChannel=(video,channel)=>{
  if(!channel)return true;
  if(channel==='sub'||channel==='dub'||channel==='chinese')return awVideoCategory(video)===channel;
  return awChannelKey(video.ch)===awChannelKey(channel);
};
const awVideoYear=video=>{
  if(Number.isFinite(video?.days)&&video.days<9999){
    return new Date(Date.now()-video.days*86400000).getFullYear();
  }
  const m=String(video?.title||'').match(/\b(19\d{2}|20[0-3]\d)\b/);
  return m?Number(m[1]):0;
};
const awMatchesYear=(video,year)=>{
  if(!year)return true;
  const y=awVideoYear(video);
  if(year==='older'){const cut=new Date().getFullYear()-5;return y>0&&y<cut}
  return y===Number(year);
};
function awOpenYearPicker(src){
  closeModal();
  const maxYear=new Date().getFullYear(),minYear=1970;
  const loadedYears=new Set();
  for(const v of src||[]){const y=awVideoYear(v);if(y)loadedYears.add(y)}
  const selYear=Number(AW.faYear)||0;
  let pageEnd=selYear&&selYear>=minYear&&selYear<=maxYear?Math.min(maxYear,selYear+Math.min(5,maxYear-selYear)):maxYear;
  if(pageEnd-11<minYear)pageEnd=Math.min(maxYear,minYear+11);
  MODAL=document.createElement('div');
  MODAL.className='modal';
  MODAL.setAttribute('role','dialog');
  MODAL.setAttribute('aria-modal','true');
  MODAL.setAttribute('aria-label','Choose year');
  const draw=()=>{
    const start=Math.max(minYear,pageEnd-11);
    const years=[];
    for(let y=pageEnd;y>=start;y--)years.push(y);
    MODAL.innerHTML=`<div class="aw-yr-pop">
      <div class="aw-yr-hd">
        <b>${start} – ${pageEnd}</b>
        <div class="aw-yr-nav">
          <button type="button" data-yr-nav="prev" aria-label="Earlier years"${start<=minYear?' disabled':''}>${ic('chevl')}</button>
          <button type="button" data-yr-nav="next" aria-label="Later years"${pageEnd>=maxYear?' disabled':''}>${ic('chevr')}</button>
        </div>
      </div>
      <div class="aw-yr-grid">
        ${years.map(y=>`<button type="button" class="aw-yr-cell${selYear===y?' on':''}" data-yr-pick="${y}"><span>${y}</span>${loadedYears.has(y)?'<i class="aw-yr-dot" aria-hidden="true"></i>':''}</button>`).join('')}
      </div>
      <div class="aw-yr-ft">
        <span>${selYear?`Year: ${selYear}`:'All years'}</span>
        <div class="aw-yr-ft-acts">
          <button type="button" class="chip" data-yr-pick="">All years</button>
          <button type="button" class="chip" data-m="no">Close</button>
        </div>
      </div>
    </div>`;
  };
  draw();
  MODAL.addEventListener('click',e=>{
    if(e.target===MODAL||e.target.closest('[data-m="no"]'))return closeModal();
    const nav=e.target.closest('[data-yr-nav]')?.dataset.yrNav;
    if(nav==='prev'){pageEnd=Math.max(minYear+11,pageEnd-12);draw();return}
    if(nav==='next'){pageEnd=Math.min(maxYear,pageEnd+12);draw();return}
    const pick=e.target.closest('[data-yr-pick]');
    if(pick){
      AW.faYear=pick.dataset.yrPick||'';
      AW.faVisible=100;
      closeModal();
      animeWatchPage();
      if(AW.faYear&&!awCatalogState().cursor)void awLoadMore();
    }
  });
  document.body.appendChild(MODAL);
  MODAL.querySelector('.aw-yr-cell.on,.aw-yr-cell')?.focus();
}
const awCatalogKey=()=>[AW.faView||'',AW.faCh||'',AW.faYear||'',(AW.faQ||'').trim()].join('|');
const awCatalogLoads=new Map();
const awCatalogState=()=>{
  const key=awCatalogKey();
  if(!awCatalogLoads.has(key))awCatalogLoads.set(key,{cursor:0,done:false,retry:false});
  return awCatalogLoads.get(key);
};
function awMoreQueries(latest,channel,year=''){
  const yTag=year&&year!=='older'?' '+year:'';
  const terms=latest?['episode 1 English sub','new episode','#1 ENG sub','EP 01 English sub','episode 1','episode 12','episode 5','#1']:
    ['complete series','all episodes','full season','season 1 complete','episode 1-12','marathon','binge watch','full episodes'];
  const chTags=['action','fantasy','isekai','romance','comedy','adventure','sci-fi','mystery','slice of life','school','sports','drama','2026','2025','2024','2023','2022','season 2'];
  if(channel==='dub'){
    const dubTerms=latest?['English dub episode 1','English dub full episode','Eng dub episode','English dub #1','dubbed episode 1']:
      ['English dub complete series','English dub full series','English dub marathon','Eng dub all episodes','English dub season complete'];
    return ['Muse Asia','Ani-One Asia',"It's Anime powered by REMOW",'Crunchyroll','GUNDAM CHANNEL INTL','Tropics Anime Asia'].flatMap(c=>dubTerms.map(t=>c+' '+t+yTag))
      .concat(chTags.map(tag=>(latest?'anime English dub episode 1 ':'anime English dub complete series ')+tag+yTag));
  }
  if(channel==='chinese'){
    const cnBase=latest?['Ani-One中文官方動畫頻道 第1話','Ani-One中文官方動畫頻道 線上看','Muse木棉花 第01話','Muse木棉花 動畫','Ani-One中文官方動畫頻道 #01','Muse木棉花 中文字幕 第1集','Ani-One 中文 第1話','Muse木棉花 新番']:
      ['Ani-One中文官方動畫頻道 全集','Muse木棉花 全集','Muse木棉花 馬拉松','Ani-One中文官方動畫頻道 馬拉松','Muse木棉花 完整版','Ani-One 中文 全集'];
    return cnBase.map(q=>q+yTag).concat(chTags.map(tag=>(latest?'Muse木棉花 第1話 ':'Muse木棉花 全集 ')+tag+yTag));
  }
  if(yTag){
    return AW_MORE_CH.flatMap(c=>terms.slice(0,4).map(t=>c+' '+t+yTag))
      .concat(chTags.map(tag=>(latest?'Muse Asia episode 1 ':'Muse Asia complete series ')+tag+yTag));
  }
  if(channel&&channel!=='sub'){
    const key=awChannelKey(channel);
    const name=key==='gundaminfo'?'GUNDAM CHANNEL INTL':awBaseChannel(channel);
    const extra=chTags.map(tag=>name+(latest?' episode 1 ':' complete series ')+tag);
    return [...terms.map(term=>name+' '+term),...extra];
  }
  const pool=AW_MORE_CH.flatMap(c=>terms.slice(0,4).map(term=>c+' '+term));
  return pool.concat(AW_MORE_TAGS.flatMap(tag=>latest?['Muse Asia episode 1 '+tag,'Ani-One Asia episode 1 '+tag,'Tropics Anime Asia episode 1 '+tag]:
    ['Ani-One complete series '+tag,'Muse Asia full series '+tag,"It's Anime powered by REMOW marathon "+tag]));
}
const AW_MOVIE_QUERIES=[
  'GUNDAM CHANNEL INTL movie','TMS Anime full length movie','RetroCrush full anime movie',
  'Muse Asia full movie anime','Ani-One Asia full movie anime','Muse木棉花 劇場版','Ani-One中文官方動畫頻道 劇場版',
  'TMS Anime English dub full movie','RetroCrush anime film','GundamInfo full movie'
];
const AW_MOVIE_CHANNEL=/^(?:Muse Asia|Muse木棉花|Ani-One Asia|Ani-One中文官方動畫頻道|Anime! on TMS Official Channel|TMS Anime|RetroCrush(?: - (?:Shoujo|Shounen))?|GUNDAM CHANNEL INTL|Gundam\.?info|Crunchyroll|Toei Animation|VIZ Media)$/i;
function awMovieQueries(channel='',year=''){
  const yearTag=year&&year!=='older'?' '+year:'';
  const prefix=channel==='dub'?['TMS Anime English dub full movie','RetroCrush English dub movie']:
    channel==='chinese'?['Muse木棉花 劇場版','Ani-One中文官方動畫頻道 劇場版']:[];
  return [...new Set([...prefix,...AW_MOVIE_QUERIES])].map(query=>query+yearTag);
}
const AW_CATALOG_EPISODES=[{
  id:'K_-AyV6wHX4',title:"Full Episode 21 | Yakitate!! JAPAN | It's Anime［Multi-Subs］",
  name:'Yakitate!! JAPAN',ep:21,ch:"It's Anime powered by REMOW",len:'',days:9999
}];
const awImportedKey=()=>SY.user&&!SY.user.isAnonymous?'rq-aw-imported:'+SY.user.uid:'';
const awImportedVideos=()=>awImportedKey()?ls.get(awImportedKey(),[]):[];
function awCatalogVideos(){
  if(AW.faView==='all')return [...new Map([...(AW.faList||[]),...(AW.ltList||[]).filter(video=>awEpisodeChannel(video.ch)),...(AW.movieList||[]),...awImportedVideos()].map(video=>[video.id,video])).values()];
  if(AW.faView==='imported')return awImportedVideos();
  if(AW.faView==='movies')return AW.movieList||[];
  if(AW.faView!=='latest')return AW.faList||[];
  const episodes=new Map((AW.ltList||[]).filter(video=>awEpisodeChannel(video.ch)).map(video=>[video.id,video]));
  for(const episode of AW_CATALOG_EPISODES){
    const found=episodes.get(episode.id);
    episodes.set(episode.id,found?{...episode,len:found.len||episode.len,ago:found.ago,days:found.days??episode.days}:episode);
  }
  return [...episodes.values()];
}
function awMovieResult(video){
  if(!/^[\w-]{11}$/.test(video?.id||'')||!AW_MOVIE_CHANNEL.test(String(video.ch||'').trim())||
    typeof video.title!=='string'||!/^\d+(?::[0-5]\d){1,2}$/.test(video.len||''))return false;
  const title=video.title,seconds=awSecs(video.len);
  const seriesLabel=title.replace(/\bfull anime (?=movie\b|film\b)/gi,'');
  if(seconds<45*60||seconds>220*60||AW_COMPLETE_TITLE.test(seriesLabel)||AW_EPISODE_NUMBER.test(title)||
    /\b(?:trailer|teaser|preview|reaction|recap|highlights|review|watch party|behind the scenes)\b|劇場版予告|预告|預告/i.test(title))return false;
  return /\b(?:movie|film|motion picture)\b|劇場版|剧场版|電影|电影/i.test(title)||
    (awChannelKey(video.ch)==='gundaminfo'&&/\bchar.s counterattack\b/i.test(title));
}
async function awLoadAnimeMovies(queries){
  const proxy=mgProxy();
  AW.movieLoaded=true;
  if(!proxy){AW.movieErr='Set up the Manga Worker in Manga → More to find movies.';return}
  if(AW.movieBusy)return;
  AW.movieBusy=true;AW.movieErr='';
  if(VIEW==='anime-watch'&&AW.tab==='catalog'&&['movies','all'].includes(AW.faView))animeWatchPage();
  try{
    const results=await Promise.allSettled(queries.map(query=>fetch(proxy+'/?yt='+encodeURIComponent(query),
      {signal:AbortSignal.timeout(12000)}).then(async response=>{
        if(!response.ok)throw new Error('Movie search failed.');
        return response.json();
      })));
    const movies=new Map((AW.movieList||[]).map(video=>[video.id,video]));
    for(const result of results){
      if(result.status!=='fulfilled'||!Array.isArray(result.value))continue;
      for(const video of result.value){
        if(!awMovieResult(video)||movies.has(video.id))continue;
        const name=video.title.split(/\s+\|\s+(?=(?:English (?:Dub|Sub)|Full (?:Anime )?(?:Movie|Film)|RetroCrush)\b)/i)[0].trim()||video.title;
        movies.set(video.id,{id:video.id,title:video.title,name,ch:video.ch,len:video.len,
          ago:video.ago||'',days:awAgoDays(video.ago),movie:true});
      }
    }
    AW.movieList=[...movies.values()];
    if(results.every(result=>result.status==='rejected'))AW.movieErr='Could not load movies. Try again.';
  }finally{
    AW.movieBusy=false;
    if(VIEW==='anime-watch'&&AW.tab==='catalog'&&['movies','all'].includes(AW.faView))animeWatchPage();
  }
}
async function awLoadMore(){
  if(AW.moreBusy||AW.ltBusy||AW.faBusy||AW.movieBusy||AW.epSearchBusy||(AW.faQ||'').trim())return;
  const view=AW.faView,latest=view==='latest',movies=view==='movies',channel=AW.faCh,year=AW.faYear||'',load=awCatalogState();
  const pool=movies?awMovieQueries(channel,year):awMoreQueries(latest,channel,year);
  const queries=pool.slice(load.cursor,load.cursor+(movies?4:10));
  if(!queries.length)return;
  const count=()=>awCatalogVideos().filter(v=>awMatchesChannel(v,channel)&&awMatchesYear(v,year)).length;
  const before=count();
  AW.moreBusy=true;
  try{if(movies)await awLoadAnimeMovies(queries);else if(latest)await awSearchEps(queries);else await awLoadFullAnime(queries)}
  finally{
    load.cursor+=queries.length;
    load.done=load.cursor>=pool.length;
    load.retry=count()===before;
    AW.moreBusy=false;
    if(VIEW==='anime-watch'&&AW.tab==='catalog'&&!AW.sel)animeWatchPage();
  }
}
let awCatalogObserver;
function awBindAnimeCatalog(shown){
  const footer=document.getElementById('aw-scroll-more'),grid=document.getElementById('aw-watch-grid');
  if(!footer||!grid)return;
  const key=awCatalogKey();
  const extend=()=>{
    if(!footer.isConnected||key!==awCatalogKey()||VIEW!=='anime-watch'||AW.tab!=='catalog')return;
    if(grid.children.length<shown.length){
      AW.faVisible=grid.children.length+50;
      grid.insertAdjacentHTML('beforeend',shown.slice(grid.children.length,AW.faVisible).map(awCatalogCard).join(''));
      if(grid.children.length>=shown.length&&!footer.dataset.remote){
        awCatalogObserver?.disconnect();
        footer.remove();
      }else if(awCatalogObserver){
        awCatalogObserver.unobserve(footer);
        awCatalogObserver.observe(footer);
      }
    }else if(footer.dataset.remote)void awLoadMore();
  };
  footer.querySelector('button').onclick=extend;
  if(!('IntersectionObserver' in window)||footer.dataset.manual)return;
  const observer=new IntersectionObserver(entries=>{
    if(observer!==awCatalogObserver||!footer.isConnected||!entries.some(entry=>entry.isIntersecting))return;
    extend();
  },{rootMargin:'0px 0px 220px'});
  awCatalogObserver=observer;
  observer.observe(footer);
}
const awCatalogName=video=>awAnimeTitle(video.name,video.title)+(video.ep?' · Ep '+awSeasonEpisode(video,video.ep):'');
const awCatalogImage=video=>'https://i.ytimg.com/vi/'+encodeURIComponent(video.id)+'/mqdefault.jpg';
function awCatalogCard(video){
  return `<button type="button" class="aw-fa-card${AW.ytId===video.id?' on':''}" data-a="aw-fa-play" data-v="${esc(video.id)}" title="${esc(video.title)}"><span class="aw-fa-th"><img src="${awCatalogImage(video)}" alt="" loading="lazy">${video.len?`<span class="aw-fa-len">${esc(video.len)}</span>`:''}</span><b>${esc(awCatalogName(video))}</b><span class="mut">${esc([awChannelLabel(video.ch),video.ago].filter(Boolean).join(' · '))}</span></button>`;
}
function awCatalogHighlights(shown){
  const first=shown[0];
  if(!first)return '';
  return `<section class="mg-spot aw-catalog-spot"><img class="mg-spot-bg" src="${awCatalogImage(first)}" alt=""><img class="aw-spot-image" src="${awCatalogImage(first)}" alt=""><div class="mg-spot-txt">
    <span class="mg-eyebrow">Featured · ${esc(awChannelLabel(first.ch))}</span><h3>${esc(awCatalogName(first))}</h3>
    <button type="button" class="btn" data-a="aw-fa-play" data-v="${esc(first.id)}">Watch now</button>
  </div></section>${shown.length<2?'':`<div class="mg-sec-h"><h3>Top ${Math.min(10,shown.length)}</h3><span class="mg-top-nav"><button type="button" class="chip" data-top-step="-1" aria-label="Scroll Top anime left">‹</button><button type="button" class="chip" data-top-step="1" aria-label="Scroll Top anime right">›</button></span></div>
  <div class="mg-top10 aw-catalog-top">${shown.slice(0,10).map((video,i)=>`<button type="button" class="mg-top" data-a="aw-fa-play" data-v="${esc(video.id)}" aria-label="${esc((i+1)+'. '+awCatalogName(video))}"><span class="mg-rank" aria-hidden="true">${i+1}</span><span class="mg-top-cov"><img src="${awCatalogImage(video)}" alt="" loading="lazy"></span></button>`).join('')}</div>`}`;
}
async function awSearchEps(q){
  const px=mgProxy();if(!px||!q)return;
  AW.epSearchBusy=true;if(VIEW==='anime-watch')animeWatchPage();
  const qs=Array.isArray(q)?q:[q+' episode',q+' episode english sub',q+' Ani-One',q+' Muse Asia',q+' #1'];
  const res=(await Promise.allSettled(qs.map(x=>fetch(px+'/?yt='+encodeURIComponent(x),{signal:AbortSignal.timeout(12000)}).then(r=>r.ok?r.json():[])))).flatMap(x=>x.status==='fulfilled'&&Array.isArray(x.value)?x.value:[]);
  const have=new Set((AW.ltList||[]).map(x=>x.id)),add=[];
  for(const v of res){
    if(have.has(v.id)||!awEpisodeChannel(v.ch)||/trailer|\bpv\b|preview|clip|podcast|\bshorts?\b/i.test(v.title))continue;
    const sec=awSecs(v.len);if(sec<12*60||sec>95*60)continue;
    const em=v.title.match(AW_EPISODE_NUMBER);if(!em)continue;
    have.add(v.id);add.push({id:v.id,title:v.title,name:awSeriesName(v.title),ep:+em[1],ch:v.ch,len:v.len,ago:v.ago||'',days:awAgoDays(v.ago)});
  }
  AW.ltList=[...(AW.ltList||[]),...add];AW.epSearchBusy=false;
  if(VIEW==='anime-watch'&&AW.tab==='catalog')animeWatchPage();
}
async function awLoadLatest(){
  const px=mgProxy();AW.ltLoaded=true;if(!px)return;
  AW.ltBusy=true;if(VIEW==='anime-watch')animeWatchPage();
  const qs=['Muse Asia Episode English Sub','Ani-One Asia Episode English Sub','Tropics Anime Asia Episode English Sub',"It's Anime powered by REMOW Episode 1",'GUNDAM CHANNEL INTL Episode 1','Muse Asia Episode 01 action','Ani-One Asia #1 fantasy','Ani-One Asia #1 romance','Muse Asia Episode 01 isekai','Crunchyroll free episode','Muse Asia new episode','Ani-One Asia new episode'];
  const res=(await Promise.allSettled(qs.map(q=>fetch(px+'/?sort=date&yt='+encodeURIComponent(q),{signal:AbortSignal.timeout(12000)}).then(r=>r.ok?r.json():[])))).flatMap(x=>x.status==='fulfilled'&&Array.isArray(x.value)?x.value:[]);
  const seen=new Map();
  for(const v of res){
    if(seen.has(v.id)||!awEpisodeChannel(v.ch)||/trailer|\bpv\b|preview|clip|podcast|\bshorts?\b/i.test(v.title))continue;
    const sec=awSecs(v.len);if(sec<12*60||sec>95*60)continue;
    const em=v.title.match(AW_EPISODE_NUMBER);if(!em)continue;
    const name=awSeriesName(v.title);
    seen.set(v.id,{id:v.id,title:v.title,name,ep:+em[1],ch:v.ch,len:v.len,ago:v.ago||'',days:awAgoDays(v.ago)});
  }
  AW.ltList=[...new Map([...(AW.ltList||[]).map(x=>[x.id,x]),...seen]).values()].sort((a,b)=>a.days-b.days);AW.ltBusy=false;
  if(VIEW==='anime-watch'&&AW.tab==='catalog'){
    animeWatchPage();
    if(AW.faView==='latest'&&AW.ltList.length<100&&!(AW.faQ||'').trim()&&!awCatalogState().done)void awLoadMore();
  }
}
async function awLoadFullAnime(extra){
  const px=mgProxy();AW.faLoaded=true;
  if(!px){AW.faErr='Set up the Manga Worker (Manga → More) first.';return}
  AW.faBusy=true;if(VIEW==='anime-watch')animeWatchPage();
  const qs=Array.isArray(extra)?extra:extra?[extra+' complete series',extra+' full series English sub']:['Muse Asia Complete Series','Ani-One Complete Series','Muse Asia complete series English sub','Ani-One full series English',"It's Anime powered by REMOW season complete","It's Anime powered by REMOW full episodes marathon",'Tropics Anime Asia complete series','Ani-One Asia marathon','Muse Asia 全集',...['action','romance','comedy','fantasy','isekai','school','sports','mystery','slice of life','2024','2025','2026'].map(g=>'Muse Asia complete series '+g)];
  const res=(await Promise.allSettled(qs.map(q=>fetch(px+'/?yt='+encodeURIComponent(q),{signal:AbortSignal.timeout(12000)}).then(r=>r.ok?r.json():[])))).flatMap(x=>x.status==='fulfilled'&&Array.isArray(x.value)?x.value:[]);
  const seen=new Map((AW.faList||[]).map(x=>[x.id,x]));
  for(const v of res){
    if(seen.has(v.id)||!AW_YT_CH.test(awBaseChannel(v.ch))||!AW_COMPLETE_TITLE.test(v.title))continue;
    const secs=(v.len||'').split(':').reduce((t,x)=>t*60+(+x||0),0);if(secs<3600)continue;
    const name=v.title.replace(/【[^】]*】|\[[^\]]*\]|\([^)]*sub[^)]*\)/gi,'').replace(AW_COMPLETE_TITLE,'').replace(/\s*[|｜-]\s*$/,'').trim()||v.title;
    seen.set(v.id,{id:v.id,title:v.title,name,ch:v.ch,len:v.len,ago:v.ago||'',days:awAgoDays(v.ago)});
  }
  AW.faList=[...seen.values()];AW.faBusy=false;
  if(!AW.faList.length)AW.faErr='Could not load full anime right now. Try again later.';
  if(VIEW==='anime-watch'&&AW.tab==='catalog'){
    animeWatchPage();
    if(!extra&&!AW.faView&&AW.faList.length<100&&!(AW.faQ||'').trim()&&!awCatalogState().done)void awLoadMore();
  }
}
const awPos=id=>(ls.get('amlq-aw-pos',{})[id])||{t:0,d:0};
