/* ----- Song pictures and shelves. Press a picture to sing; + adds the song to the playlist. ----- */
const kkBigArt=url=>String(url||'').replace(/\/\d+x\d+bb\./,'/300x300bb.');
const kkArt=song=>`<span class="kk-art">${song.art?`<img src="${esc(kkBigArt(song.art))}" alt="" loading="lazy">`:ic('music')}<span class="kk-playmark" aria-hidden="true">${ic('play')}</span></span>`;
const KK_TICK='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>';
const kkAddIcon=on=>on?KK_TICK:ic('plus');
const kkChevron=way=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${way<0?'m15 5-7 7 7 7':'m9 5 7 7-7 7'}"/></svg>`;
function kkCard({song,act,v,sub,tag='',on=false},dis){
  const queued=kkPlaylist().some(item=>item.key===song.key);
  return `<li class="kk-tile${on?' on':''}"><button type="button" class="kk-tile-play" data-arc="kk-card-play" data-act="${act}" data-v="${esc(String(v))}" aria-label="Sing ${esc(song.title)}"${dis}>${kkArt(song)}</button>
    ${song.key?`<button type="button" class="kk-tile-add" data-arc="kk-card-add" data-act="${act}" data-ref="${esc(String(v))}" data-v="${esc(song.key)}" aria-pressed="${queued}" aria-label="${queued?'In playlist':`Add ${esc(song.title)} to playlist`}" title="${queued?'In playlist':'Add to playlist'}"${dis}>${kkAddIcon(queued)}</button>`:''}
    <button type="button" class="kk-tile-text" data-arc="kk-card-play" data-act="${act}" data-v="${esc(String(v))}" title="Sing"${dis}><b>${esc(song.title)}</b><small>${tag?`<span class="kk-tag">${esc(tag)}</span> `:''}${esc(sub??song.artist)}</small>${kkReadyGuides.has(song.key)?'<small class="kk-ready">Lyrics and pitch guide</small>':kkRomajiReady(song.key)?'<small class="kk-ready">Timed romaji</small>':''}</button></li>`;
}
/* Top songs come from Apple's public charts: [store, genre id]. They are read once a day on each device. */
const KK_CHARTS={anime:['Top anime songs','jp',29],kpop:['Top K-Pop','us',51],jpop:['Top J-Pop','jp',27],english:['Top English pop','us',14],mandarin:['Top Mandarin','tw',1253]};
const KK_SHELF_KEY='amlq-kk-shelves',KK_SHELF={state:'',day:'',data:null,stale:null,retried:false};
/* Songs already checked for a full recording, kept on this device only (rq- keys do not sync), so the daily lists need far fewer lookups.
   A found recording is trusted for 7 days, "no full recording" for 3 days. */
const KK_FULL_KEY='rq-kk-full',KK_FULL_MAX=700;
const kkFullMemo=()=>{const m=ls.get(KK_FULL_KEY,null);return m&&typeof m==='object'?m:{}};
function kkFullGet(key){const hit=kkFullMemo()[key];if(!Array.isArray(hit))return undefined;const [id,dur,t]=hit;
  if(Date.now()-t>(id?7:3)*864e5)return undefined;return id?{id,duration:dur}:null}
function kkFullPut(key,video){const m=kkFullMemo();m[key]=[video?.id||'',video?.duration||0,Date.now()];
  const keys=Object.keys(m);if(keys.length>KK_FULL_MAX)keys.sort((a,b)=>m[a][2]-m[b][2]).slice(0,keys.length-KK_FULL_MAX).forEach(k=>delete m[k]);
  try{ls.set(KK_FULL_KEY,m)}catch{}}
const kkToday=()=>{const now=new Date();return [now.getFullYear(),now.getMonth()+1,now.getDate()].join('-')};
async function kkChart(store,genre){
  const get=async url=>{const response=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(12000)});if(!response.ok)throw new Error('chart');return response.json()};
  const feed=await get(`https://itunes.apple.com/${store}/rss/topsongs/limit=50/genre=${genre}/json`);
  const ids=[].concat(feed.feed?.entry||[]).map(entry=>entry.id?.attributes?.['im:id']).filter(id=>/^\d+$/.test(id||''));
  if(!ids.length)return [];
  const found=await get('https://itunes.apple.com/lookup?'+new URLSearchParams({id:ids.join(','),country:store,lang:'en_us'}));
  const rank=new Map(ids.map((id,i)=>[id,i])),seen=new Set();
  return (found.results||[]).filter(x=>rank.has(String(x.trackId))&&/^https:\/\/audio-ssl\.itunes\.apple\.com\//.test(x.previewUrl||'')&&x.trackExplicitness!=='explicit'&&!KK_JUNK.test(x.trackName+' '+x.artistName))
    .sort((a,b)=>rank.get(String(a.trackId))-rank.get(String(b.trackId)))
    .map(x=>({...kkItunes(x),released:Date.parse(x.releaseDate)||0})).filter(song=>{const name=kkSongName(song.title)+kkSongName(song.artist);return song.dur>=60&&song.dur<=480&&!seen.has(name)&&seen.add(name)});
}
/* Ten new songs a day: recent chart releases that are not already in a top ten, shuffled by today's date. */
function kkDailyPick(songs,day,top){
  const pool=[...new Map(songs.filter(song=>!top.has(song.key)).map(song=>[song.key,song])).values()];
  let seed=[...day].reduce((sum,char)=>(sum*31+char.charCodeAt(0))>>>0,7);
  const next=()=>{seed=(seed+0x6d2b79f5)>>>0;let t=seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296};
  const shuffled=list=>{for(let i=list.length-1;i>0;i--){const j=Math.floor(next()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list};
  const fresh=pool.filter(song=>Date.now()-song.released<90*864e5),older=pool.filter(song=>!fresh.includes(song)).sort((a,b)=>b.released-a.released).slice(0,30);
  return [...shuffled(fresh),...shuffled(older)];
}
/* The first ten songs that really have a full recording. If the search service is down, songs are kept unchecked. */
async function kkFullSongs(songs,search){
  const found=[];
  for(let i=0;i<songs.length&&found.length<10;i+=5){
    const checked=await Promise.all(songs.slice(i,i+5).map(async song=>{
      if(search.failed>3)return song;
      try{const known=search.known||=new Map();
        if(!known.has(song.key)){const kept=kkFullGet(song.key);known.set(song.key,kept!==undefined?Promise.resolve(kept):kkFindRecording(song).then(v=>{kkFullPut(song.key,v);return v}))} // each song is looked up once
        const video=await known.get(song.key);return video&&{...song,youtube:video.id,dur:video.duration}}
      catch{search.failed++;return song}
    }));
    found.push(...checked.filter(Boolean));
  }
  return found.slice(0,10);
}
async function kkLoadShelves(){
  const day=kkToday();
  if(KK_SHELF.state==='loading'||KK_SHELF.day===day&&KK_SHELF.data)return;
  const saved=ls.get(KK_SHELF_KEY,null),ok=saved?.v===5&&saved.data?.daily?.length;
  /* today's lists are ready: show them. A list saved with a few failed checks is shown too, and checked again once in the background. */
  if(ok&&saved.day===day&&(!saved.partial||KK_SHELF.retried)){Object.assign(KK_SHELF,{state:'',day,data:saved.data,stale:null});return kkPaintShelves()}
  /* older or partly checked lists show straight away instead of grey boxes, while today's songs load */
  if(ok&&!KK_SHELF.stale)KK_SHELF.stale=saved.data;
  if(saved?.day===day)KK_SHELF.retried=true;
  KK_SHELF.state='loading';
  const names=Object.keys(KK_CHARTS),results=await Promise.allSettled(names.map(name=>kkChart(KK_CHARTS[name][1],KK_CHARTS[name][2])));
  const charts=Object.fromEntries(names.map((name,i)=>[name,results[i].value||[]]).filter(([,list])=>list.length));
  if(!Object.keys(charts).length){KK_SHELF.state='failed';return kkPaintShelves()}
  const data={},search={failed:0},quiet=!!KK_SHELF.stale;
  if(!quiet)Object.assign(KK_SHELF,{day,data}); // with saved lists on screen, the new ones swap in when complete
  /* today's ten first: five new songs from each chart are enough for them. Sorted, so the mix is the same on every visit. */
  const daily=Promise.all(Object.keys(charts).map(async name=>[name,await kkFullSongs(kkDailyPick(charts[name],day,new Set(charts[name].slice(0,15).map(song=>song.key))).slice(0,5),search)])).then(list=>{
    data.daily=kkDailyPick(list.sort(([a],[b])=>a<b?-1:1).flatMap(([,songs])=>songs),day,new Set()).slice(0,10).map(kkSlimTrack);if(!quiet)kkPaintShelves();
  });
  await Promise.all(Object.keys(charts).map(async name=>{
    const top=await kkFullSongs(charts[name],search);
    data[name]=top.map(kkSlimTrack);if(!quiet)kkPaintShelves();
    const fresh=await kkFullSongs(kkDailyPick(charts[name],day,new Set(top.map(song=>song.key))),search);
    data['new-'+name]=fresh.map(kkSlimTrack);if(!quiet)kkPaintShelves();
  }));
  await daily;
  Object.assign(KK_SHELF,{state:'',day,data,stale:null});
  const partial=!!search.failed||!results.every(result=>result.value?.length);
  if(data.daily?.length)ls.set(KK_SHELF_KEY,{v:5,day,data,...partial?{partial:true}:{}});
  kkPaintShelves();
}
function kkPaintShelves(){const box=document.getElementById('kk-shelves');if(box&&!KK.run)box.innerHTML=kkShelvesInner(KK.starting?' disabled':'')}
function kkShelf(id,title,cards,grid=false){
  if(grid)return `<section class="kk-shelf" aria-labelledby="kk-sh-${id}"><div class="kk-shelf-head"><h3 id="kk-sh-${id}">${title}</h3></div><ul class="kk-tiles kk-wrap">${cards}</ul></section>`;
  return `<section class="kk-shelf" aria-labelledby="kk-sh-${id}"><div class="kk-shelf-head"><h3 id="kk-sh-${id}">${title}</h3><span class="kk-arrows"><button type="button" data-arc="kk-shelf-move" data-v="-1" aria-label="Scroll ${title} left">${kkChevron(-1)}</button><button type="button" data-arc="kk-shelf-move" data-v="1" aria-label="Scroll ${title} right">${kkChevron(1)}</button></span></div><ul class="kk-tiles">${cards}</ul></section>`;
}
const kkRecentSongs=()=>kkLoadList(KK_REC_KEY);
function kkShelvesInner(dis){
  const data=KK_SHELF.day===kkToday()&&KK_SHELF.data||KK_SHELF.stale||null,recent=kkRecentSongs();
  const cards=(id,songs)=>songs.map((song,i)=>kkCard({song,act:'kk-shelf',v:id+':'+i,on:KK.track?.key===song.key},dis)).join('');
  const again=recent.length?kkShelf('recent','Sing again',cards('recent',recent)):'';
  const waiting=(id,title)=>KK_SHELF.state==='loading'?kkShelf(id,title,'<li class="kk-tile kk-wait"><span class="kk-art"></span></li>'.repeat(6)):'';
  if(!data)return KK_SHELF.state==='failed'?again+'<p class="mut">Could not load today\'s songs. <button type="button" class="chip" data-arc="kk-shelf-retry">Try again</button></p>':
    kkShelf('daily','New songs today','<li class="kk-tile kk-wait"><span class="kk-art"></span></li>'.repeat(6))+again;
  /* A type picked in the filter shows only that type's songs. */
  const cats=kkRndCats(),type=cats.length===1?cats[0]:'';
  if(type){
    const label=KK_RND[type].label,fresh=data['new-'+type]||[],top=data[type]||[];
    return (top.length?kkShelf(type,KK_CHARTS[type][0],cards(type,top),true):waiting(type,KK_CHARTS[type][0]))+(fresh.length?kkShelf('new-'+type,`New ${label} songs today`,cards('new-'+type,fresh),true):waiting('new-'+type,`New ${label} songs today`))||
      `<p class="mut">Could not load ${label} songs today. Try Random song or search instead.</p>`;
  }
  return (data.daily?.length?kkShelf('daily','New songs today',cards('daily',data.daily)):waiting('daily','New songs today'))+again+
    Object.entries(KK_CHARTS).map(([id,[title]])=>data[id]?.length?kkShelf(id,title,cards(id,data[id])):waiting(id,title)).join('');
}
function kkShelvesView(dis){
  if(KK.searching||KK.anime?.length||KK.results?.length||KK.readyOnly)return '';
  if(KK_SHELF.day!==kkToday()&&KK_SHELF.state!=='failed')queueMicrotask(()=>void kkLoadShelves());
  return `<div id="kk-shelves">${kkShelvesInner(dis)}</div>`;
}
function kkShelfSong(v){
  const [id,i]=String(v).split(':');
  return (id==='recent'?kkRecentSongs():KK_SHELF.data?.[id])?.[Number(i)];
}
const kkSongByKey=key=>[kkPlaylist(),kkLoadList(KK_FAVS_KEY),kkRecentSongs(),...Object.values(KK_SHELF.data||{})].flat().find(song=>song.key===key);
/* Start a song from a picture. When no full recording exists, show the song's details so a link or file can be added. */
async function kkSingNow(track){
  if(!track||KK.starting)return;
  KK.result=null;KK.msg='';
  await kkPlayQueued(track);
  if(!KK.run&&VIEW==='arcade'&&ARC.game==='karaoke'&&KK.track?.fullUnavailable){KK.tab='';kkRefresh();app.querySelector('.kk-track')?.scrollIntoView({block:'nearest'})}
}
const KK_JUNK=/karaoke|orgel|music box|instrumental|backing ?track|originally performed|8.?bit|lullaby|piano ver|cover|remix|nightcore|acapella|a cappella/i;
function kkItunes(x){return {key:'it'+x.trackId,title:String(x.trackName||'Song').slice(0,120),artist:String(x.artistName||'').slice(0,80),kind:'preview',src:x.previewUrl,dur:(x.trackTimeMillis||0)/1000,art:/^https:\/\/is\d*-ssl\.mzstatic\.com\//.test(x.artworkUrl100||'')?x.artworkUrl100:''}}
async function kkItunesSearch(term,limit=25,country=''){
  const params=new URLSearchParams({term,media:'music',entity:'song',limit:String(limit)});
  if(country)params.set('country',country);
  const response=await fetch('https://itunes.apple.com/search?'+params,{signal:AbortSignal.timeout(12000),credentials:'omit'});
  if(!response.ok)throw Object.assign(new Error('Apple Music search unavailable'),{retryAfter:response.headers.get('Retry-After')});
  const j=await response.json();
  return (j.results||[]).filter(x=>x.previewUrl&&/^https:\/\/audio-ssl\.itunes\.apple\.com\//.test(x.previewUrl)&&x.trackExplicitness!=='explicit');
}
/* "aot op 2" -> anime "Attack on Titan", only OP2 */
function kkParseQ(q){
  let m=q.match(/\b(op|opening|ed|ending)s?\s*(\d+)?$/i),type=null,num=0;
  if(m&&q.trim().split(/\s+/).length>1){type=/^o/i.test(m[1])?'OP':'ED';num=+m[2]||0;q=q.replace(m[0],' ')}
  q=q.replace(/\b(songs?|theme|anime)\b/gi,' ').replace(/\s+/g,' ').trim();
  const al=KK_ALIAS[q.toLowerCase().replace(/[^a-z0-9]/g,'')];
  return {q:al||q,type,num};
}
async function kkAnimeSearch(raw){
  const {q,type,num}=kkParseQ(raw);if(q.length<2)return [];
  const query=q.replace(/\s+season\s+1$/i,'');
  const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},credentials:'omit',signal:AbortSignal.timeout(10000),
    body:JSON.stringify({query:'query($s:String){Page(perPage:8){media(search:$s,type:ANIME,isAdult:false,sort:[SEARCH_MATCH]){id popularity title{romaji english} coverImage{medium large}}}}',variables:{s:query}})});
  if(!r.ok)throw new Error("Anime search unavailable");
  const exact=m=>[m.title?.english,m.title?.romaji].some(name=>name&&normT(name)===normT(query));
  const list=((await r.json())?.data?.Page?.media||[]).filter(m=>m.popularity>3000).sort((a,b)=>Number(exact(b))-Number(exact(a))).slice(0,5);
  if(!list.length)return [];
  const gq='{'+list.map((c,i)=>'a'+i+':findAnimeByExternalSite(site:ANILIST,id:'+Number(c.id)+'){animethemes{type sequence song{title{romaji native} resources{nodes{link}} performances{artist{... on Artist{name{main}}}}} animethemeentries{nsfw spoiler resources{nodes{link}} videos{nodes{link basename audio{link}}}}}}').join(' ')+'}';
  const themesResponse=await fetch('https://graphql.animethemes.moe/',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},credentials:'omit',signal:AbortSignal.timeout(12000),body:JSON.stringify({query:gq})});
  if(!themesResponse.ok)throw new Error('Theme search unavailable');
  const data=(await themesResponse.json()).data;
  if(!data)throw new Error('No theme search response');
  return list.map((c,i)=>{
    const themes=(data['a'+i]?.[0]?.animethemes||[]).filter(t=>(t.type==='OP'||t.type==='ED')&&t.song?.title?.romaji&&(!type||t.type===type)&&(!num||(t.sequence||1)===num))
      .sort((a,b)=>(a.type>b.type?-1:a.type<b.type?1:0)||(a.sequence||1)-(b.sequence||1) )
      .map(t=>{
        const entries=(t.animethemeentries||[]).filter(e=>e.nsfw===false&&e.spoiler===false);
        const videos=entries.flatMap(e=>e.videos?.nodes||[]).filter(v=>/^https:\/\/v\.animethemes\.moe\/[\w.-]+\.webm$/.test(v.link||''));
        const audioAvailable=video=>/^https:\/\/a\.animethemes\.moe\/[\w.-]+\.ogg$/.test(video.audio?.link||'');
        const clip=videos.find(v=>/-NC/.test(v.basename||'')&&audioAvailable(v))||
          videos.find(audioAvailable)||videos.find(v=>/-NC/.test(v.basename||''))||videos[0];
        const sources=[...(t.song.resources?.nodes||[]),...entries.flatMap(e=>e.resources?.nodes||[])];
        const youtube=sources.map(resource=>youtubeId(resource.link||'')).find(Boolean);
        const audio=clip?.audio?.link;
        return {label:t.type+(t.sequence||1),title:String(t.song.title.romaji).slice(0,120),native:t.song.title.native||'',
          clip:clip?.link,audio:/^https:\/\/a\.animethemes\.moe\/[\w.-]+\.ogg$/.test(audio||'')?audio:'',youtube,
          artist:(t.song.performances||[]).map(p=>p.artist?.name?.main).filter(Boolean).slice(0,3).join(', ').slice(0,80)};
      });
    const title=String(c.title.english||c.title.romaji||'').slice(0,100);
    const first=list.some(other=>[other.title?.english,other.title?.romaji].some(name=>name&&normT(name).startsWith(normT(title)+' season ')));
    const art=c.coverImage?.large||c.coverImage?.medium||'';
    const unique=new Map();
    for(const song of themes){
      const key=song.label+':'+kkSongName(song.title);
      const saved=unique.get(key);
      if(saved){
        for(const field of ['artist','clip','audio','youtube','native'])if(!saved[field]&&song[field])saved[field]=song[field];
      }else unique.set(key,song);
    }
    return {name:first?title+' · Season 1':title,art:/^https:\/\/s\d+\.anilist\.co\//.test(art)?art:'',themes:[...unique.values()].slice(0,12)};
  }).filter(a=>a.themes.length);
}
