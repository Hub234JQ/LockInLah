const kkThemeKey=(anime,theme)=>'theme:'+anime.name+':'+theme.label+':'+theme.title;
/* Selecting an anime theme fills in the song details for finding a full video. */
function kkThemeTrack(ai,ti){
  const anime=KK.anime?.[ai],song=anime?.themes[ti];
  return song&&{kind:'theme',key:kkThemeKey(anime,song),title:song.title,artist:song.artist,
    note:anime.name+' '+song.label,anime:true,tvClip:song.clip,tvAudio:song.audio,art:anime.art,native:song.native,youtube:song.youtube,checkedGuide:kkReadyGuides.get(kkThemeKey(anime,song))};
}
function kkThemePick(ai,ti){const track=kkThemeTrack(ai,ti);if(track)kkChooseVideo(track)}
/* The song behind a picture: a shelf song, a search result or an anime opening/ending. */
function kkCardSong(act,v){
  if(act==='kk-shelf')return kkShelfSong(v);
  if(act==='kk-pick')return KK.results?.[+v];
  return kkThemeTrack(...String(v).split(':').map(Number));
}
/* Random song: choose any mix of categories (none = everything). Anime picks a real opening/ending; the rest pick a song by a known artist. */
const KK_RND={
  anime:{label:'Anime',list:[...KK_QUICK,'My Hero Academia','Haikyu!!','Hunter x Hunter','Fullmetal Alchemist Brotherhood','Sword Art Online','Death Note','Fairy Tail','Black Clover','Blue Lock','Dandadan','Mob Psycho 100','Kaguya-sama Love is War','Your Lie in April','Noragami','Bocchi the Rock!','Dr. Stone','Vinland Saga','Code Geass','Steins;Gate','Toradora!','Solo Leveling','The Apothecary Diaries','Horimiya','Angel Beats!']},
  jpop:{label:'J-Pop',list:['YOASOBI','Aimyon','Kenshi Yonezu','Official HIGE DANdism','Ado','Yorushika','Aimer','RADWIMPS','Vaundy','King Gnu','Fujii Kaze','Mrs. GREEN APPLE','Hikaru Utada']},
  kpop:{label:'K-Pop',list:['BTS','BLACKPINK','TWICE','NewJeans','IVE','LE SSERAFIM','aespa','Stray Kids','IU','Red Velvet','EXO','BIGBANG','ITZY','i-dle','ENHYPEN','TAEYEON','DAY6']},
  english:{label:'English',list:['Taylor Swift','Ed Sheeran','Adele','Bruno Mars','Coldplay','Billie Eilish','Olivia Rodrigo','Maroon 5','Imagine Dragons','OneRepublic','Shawn Mendes','Dua Lipa','Queen','ABBA','Lady Gaga','Katy Perry','Charlie Puth','Sam Smith','One Direction','Lewis Capaldi']},
  mandarin:{label:'Mandarin',list:['Jay Chou','JJ Lin','Eric Chou','G.E.M.','Teresa Teng','aMEI','David Tao','Wang Leehom','Hebe Tien','Faye Wong','WeiBird','Joker Xue']}
};
const KK_RND_KEY='amlq-kk-random-cats',kkRndSeen=new Set(),kkRndCache=new Map();
const kkRndCats=()=>{const saved=ls.get(KK_RND_KEY,[]);return Array.isArray(saved)?saved.filter(k=>Object.hasOwn(KK_RND,k)):[]};
const kkRndOne=list=>list[Math.floor(Math.random()*list.length)];
function kkRandomView(dis){
  const on=kkRndCats(),type=on.length===1?on[0]:'';
  return `<div class="kk-bar"><button class="btn alt" data-arc="kk-random"${dis||(KK.rolling||KK.searching?' disabled':'')}>${ic('shuffle')}${KK.rolling?'Finding…':'Random song'}</button>
      <select id="kk-rnd-type" aria-label="Type of random song"${dis||(KK.rolling?' disabled':'')}><option value="">Any type</option>${Object.entries(KK_RND).map(([k,c])=>`<option value="${k}"${k===type?' selected':''}>${c.label}</option>`).join('')}</select>
      ${kmButton()}
      ${KK.readyOnly?`<button class="chip on" data-arc="kk-ready-only" aria-pressed="true" title="Show all songs"${dis}>Verified only ✕</button>`:''}
      <details class="xio kk-menu"><summary class="chip">More ▾</summary><div class="pf-menu">
        <button type="button" data-arc="kk-video-file"${dis}>Upload audio or video</button>
        ${KK.track&&!kkNeedsDetails(KK.track)?`<button type="button" data-arc="kk-details"${dis}>Fix lyrics of last song</button>`:''}
        ${KK.readyOnly?'':`<button type="button" data-arc="kk-ready-only" aria-pressed="false"${dis}>Verified songs only</button>`}</div></details>
      ${KK.rollMsg?`<span class="mut" role="status">${esc(KK.rollMsg)}</span>`:''}</div>`;
}

async function kkRandomFind(cat){
  const name=kkRndOne(KK_RND[cat].list),cacheKey=cat+':'+name;
  let found=kkRndCache.get(cacheKey);
  if(!found){
    if(cat==='anime')found=await kkAnimeSearch(name);
    else{
      const want=normT(name);
      found=(await kkItunesSearch(name,50)).filter(x=>String(x.artistName||'').split(/\s*[,&]\s*|\s+(?:feat\.?|x)\s+/i).some(part=>normT(part)===want)&&!KK_JUNK.test(x.trackName+' '+x.artistName)&&!/\b(live|remaster|interlude|intro|outro|skit|commentary|voice memo|mix)\b/i.test(x.trackName)).map(kkItunes).filter(x=>x.dur>=90&&x.dur<=420);
    }
    if(found.length)kkRndCache.set(cacheKey,found);
  }
  const all=cat==='anime'?found.flatMap((a,ai)=>(a.themes||[]).map((th,ti)=>({key:kkThemeKey(a,th),ai,ti}))):found.map(track=>({key:track.key,track}));
  const fresh=all.filter(x=>!kkRndSeen.has(x.key)&&x.key!==KK.track?.key);
  return fresh.length?{...kkRndOne(fresh),anime:cat==='anime'?found:null}:null;
}
async function kkRandom(){
  if(KK.rolling||KK.searching||KK.run||KK.starting)return;
  const on=kkRndCats(),cats=on.length?on:Object.keys(KK_RND),track=KK.track,anime=KK.anime;
  const changed=()=>KK.searching||KK.track!==track||KK.anime!==anime||KK.run||KK.starting||VIEW!=='arcade'||ARC.game!=='karaoke';
  KK.rolling=true;KK.rollMsg='';kkRefresh();
  let hit=null,failed=false;
  for(let i=0;i<4&&!hit&&!changed();i++){try{hit=await kkRandomFind(kkRndOne(cats))}catch{failed=true}}
  KK.rolling=false;
  if(changed()){if(VIEW==='arcade'&&ARC.game==='karaoke'&&!KK.run&&!KK.starting)kkRefresh();return}
  if(!hit){KK.rollMsg=failed?'Could not reach the song search. Try again.':'No new song found. Try again.';return kkRefresh()}
  kkRndSeen.add(hit.key);
  if(kkRndSeen.size>200)kkRndSeen.delete(kkRndSeen.values().next().value);
  kkStopReadyScan();KK.readyOnly=false;KK.q='';KK.results=null;KK.anime=hit.anime;KK.season=hit.ai||0;
  if(hit.anime){kkThemePick(hit.ai,hit.ti);KK.anime=null;kkRefresh()}else void kkPickTrack(hit.track);
  app.querySelector('[data-arc="kk-random"]')?.focus({preventScroll:true});
  app.querySelector('.kk-track')?.scrollIntoView({block:'nearest'});
}
/* load the song, read its melody, and look for lyrics at the same time */
async function kkPickTrack(t){
  kkStopSample();
  KK.track=t;KK.prep=t.kind==='preview'?null:{state:'loading',pct:0};KK.lyr=null;KK.tr=null;KK.lyrOff=Number(ls.get(kkOffKey(t),0))||0;KK.result=null;KK.msg='';KK.ttl=t.lyrTitle||kkClean(t.title);KK.art=t.lyrArtist||t.artist;kkRefresh();
  kkFindLyrics(t);
  if(t.kind==='preview'){if(!t.youtube&&!t.tvVideo&&!t.tvAudio)void kkFindYouTube(t);return}
  try{
    let ab;
    if(t.file){if(t.file.size>40e6)throw new Error('big');ab=await t.file.arrayBuffer()}
    else{const r=await fetch(t.src,{credentials:'omit',signal:AbortSignal.timeout(40000)});if(!r.ok)throw new Error('http');ab=await r.arrayBuffer();if(ab.byteLength>40e6)throw new Error('big')}
    if(KK.track!==t)return;
    const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext,abuf=await new OAC(2,1,44100).decodeAudioData(ab);
    if(abuf.duration>600)throw new Error('long');
    if(abuf.duration<5)throw new Error('short');
    if(!t.dur||t.kind!=='preview')t.dur=t.kind==='preview'?t.dur:abuf.duration;
    KK.prep={state:'analysing',pct:0};kkRefresh();
    const notes=await kkMelody(abuf,p=>{if(KK.track===t&&KK.prep){KK.prep.pct=p;const el=document.getElementById('kk-prep');if(el)el.textContent='Reading the melody… '+p+'%'}});
    if(KK.track!==t)return;
    KK.prep={state:'ready',abuf,notes};
  }catch(e){
    if(KK.track!==t)return;
    const m=e?.message;
    KK.prep={state:'error',msg:m==='big'?'This file is too big (over 40 MB).':m==='long'?'This song is over 10 minutes long.':m==='short'?'This audio is too short.':t.file?'Could not read this audio file. Try an MP3, M4A or WAV file.':t.kind==='link'?'Could not load this link. The website may not allow it. Download the song and use Upload instead.':'Could not load this song. Try another one.'};
  }
  kkAlign();kkRefresh();
}
/* melody of the song, read before playing. For each 20 ms step the sound's spectrum is taken, and every possible sung note
   (C3 to C6, in thirds of a semitone) gets a score from the strength of its overtones. The strongest clear note is the melody.
   Notes are then smoothed and joined. This follows a singer inside a full band much better than a plain pitch detector. */
function kkFFT(re,im){
  const n=re.length;
  for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a);
    for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let k=0;k<len/2;k++){const p=i+k,q=p+len/2,tr=re[q]*cr-im[q]*ci,ti=re[q]*ci+im[q]*cr;re[q]=re[p]-tr;im[q]=im[p]-ti;re[p]+=tr;im[p]+=ti;const nr=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=nr}}}
}
async function kkMelody(abuf,onProg,signal){
  const sr=11025,OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext,oc=new OAC(1,Math.ceil(abuf.duration*sr),sr),s=oc.createBufferSource();s.buffer=abuf;
  const hp=oc.createBiquadFilter();hp.type='highpass';hp.frequency.value=120;s.connect(hp).connect(oc.destination);s.start();
  const x=(await oc.startRendering()).getChannelData(0);
  const N=2048,hop=Math.round(sr*0.02),nF=Math.max(0,Math.floor((x.length-N)/hop)),win=new Float32Array(N);for(let i=0;i<N;i++)win[i]=0.5-0.5*Math.cos(2*Math.PI*i/(N-1));
  const lo=48,hi=84,step=1/3,nC=Math.round((hi-lo)/step)+1,bin=f=>f*N/sr,H=8;
  const re=new Float32Array(N),im=new Float32Array(N),mag=new Float32Array(N/2),mid=new Float32Array(nF),str=new Float32Array(nF);
  for(let f=0;f<nF;f++){
    if(f%(signal?60:200)===0){signal?.throwIfAborted();onProg(Math.round(f/Math.max(1,nF)*100));await new Promise(r=>setTimeout(r,0))}
    const o=f*hop;let e=0;for(let i=0;i<N;i++){const v=x[o+i]*win[i];re[i]=v;im[i]=0;e+=v*v}
    if(e<1e-6)continue;
    kkFFT(re,im);for(let k=0;k<N/2;k++)mag[k]=Math.log1p(40*Math.sqrt(re[k]*re[k]+im[k]*im[k]));
    let best=0,bm=0,sum=0;
    for(let c=0;c<nC;c++){const m=lo+c*step,f0=440*2**((m-69)/12);let sc=0;
      for(let h=1;h<=H;h++){const b=bin(f0*h);if(b>=N/2-1)break;const k=Math.round(b);sc+=Math.pow(0.84,h-1)*Math.max(mag[k],mag[k-1]*0.8,mag[k+1]*0.8)}
      /* a note an octave lower would also collect these overtones: take some off when its half-way overtones are weak */
      const kb=Math.round(bin(f0*0.5));if(kb>1)sc-=0.3*mag[kb];
      sum+=sc;if(sc>best){best=sc;bm=m}}
    mid[f]=bm;str[f]=best/(sum/nC||1);
  }
  /* keep only clear frames: the top part by strength */
  const ss=Array.from(str).filter(v=>v>0).sort((a,b)=>a-b),gate=ss.length?ss[Math.floor(ss.length*0.35)]:Infinity;
  for(let f=0;f<nF;f++)if(str[f]<gate)mid[f]=0;
  onProg(100);
  return kkNotesFrom(mid,0.02);
}
function kkNotesFrom(mid,hop){
  const n=mid.length,med=new Float32Array(n);
  for(let i=0;i<n;i++){if(!mid[i])continue;const w=[];for(let k=i-3;k<=i+3;k++)if(k>=0&&k<n&&mid[k])w.push(mid[k]);if(w.length<4)continue;w.sort((a,b)=>a-b);med[i]=w[w.length>>1]}
  const all=Array.from(med).filter(Boolean).sort((a,b)=>a-b),c=all.length?all[all.length>>1]:62;
  const fold=m=>m+12*Math.round((c-m)/12);
  /* join frames that stay within about half a semitone into one note */
  const notes=[];let cur=null;
  for(let i=0;i<=n;i++){
    const m=i<n&&med[i]?fold(med[i]):0;
    if(cur&&m&&Math.abs(m-cur.sum/cur.k)<=0.6){cur.sum+=m;cur.k++;cur.b=i+1;continue}
    if(cur&&!m&&i-cur.b<2)continue; /* a tiny gap inside a note */
    if(cur){if((cur.b-cur.a)*hop>=0.12)notes.push({t:cur.a*hop,dur:(cur.b-cur.a)*hop,m:Math.round(cur.sum/cur.k),s:''});cur=null}
    if(m)cur={a:i,b:i+1,sum:m,k:1};
  }
  /* join neighbours with the same note and almost no gap */
  const out=[];for(const nt of notes){const p=out[out.length-1];if(p&&p.m===nt.m&&nt.t-(p.t+p.dur)<0.08)p.dur=nt.t+nt.dur-p.t;else out.push(nt)}
  return out;
}
/* lyrics from LRCLIB (free, timed lyrics), or pasted by you; [mm:ss] times are understood */
let kkLyricLookup=0;
const kkCatalogReady=new Set(),kkCatalogChecked=new Set(),kkCatalogLyrics=new Map();
const kkReadyKey=key=>'rq-kk-ready-v2:'+pageHash(key);
const kkRomajiReady=key=>kkCatalogReady.has(key)||Number(ls.get(kkReadyKey(key),0))>Date.now();
function kkRecordReady(key){
  kkCatalogReady.add(key);ls.set(kkReadyKey(key),Date.now()+604800000);
}
const kkReadyGuides=new Map();
function kkStopReadyScan(){
  KK.readyScan?.abort();KK.readyScan=null;
}
async function kkCheckReadyTracks(){
  kkStopReadyScan();
  const season=KK.anime?.[KK.season];
  if(!KK.readyOnly||!season)return;
  const tracks=season.themes.filter(song=>song.clip&&!kkReadyGuides.has(kkThemeKey(season,song)));
  if(!tracks.length)return;
  const request=KK.readyScan=new AbortController(),signal=request.signal;
  const deadline=setTimeout(()=>request.abort(),30000);
  kkRefresh();
  const check=async()=>{
    while(tracks.length&&!signal.aborted){
      const song=tracks.shift(),key=kkThemeKey(season,song);
      try{
        const track={key,kind:'theme',title:song.title,native:song.native,artist:song.artist,anime:true};
        if(!track.artist)continue;
        let lyrics=kkCatalogLyrics.get(key)||await kkRequestLyrics(track,undefined,undefined,6000,signal);
        const guide=await kkAnalyzeGuide(track,[song.clip],signal);
        if(!guide||guide.duration<120||guide.notes.length<8)continue;
        if(!lyrics.synced||!lyrics.dur||Math.abs(lyrics.dur-guide.duration)>8){
          lyrics=await kkRequestLyrics({...track,dur:guide.duration},undefined,undefined,6500,signal);
        }
        if(!lyrics.synced||!lyrics.dur||Math.abs(lyrics.dur-guide.duration)>8||
            lyrics.lines.filter(line=>line.text&&line.t<=guide.duration).length<3)continue;
        const lines=kkRomajiLines(lyrics,track);
        if(lines.length){
          let map=ls.get(kkRomajiKey(lines),null);
          if(!map||lines.some(line=>!Object.hasOwn(map,line))){
            const readings=await kkRomanize(lines);
            map=Object.fromEntries(readings||[]);
          }
          if(lines.some(line=>!Object.hasOwn(map,line)))continue;
          ls.set(kkRomajiKey(lines),map);kkRecordReady(key);
        }
        signal.throwIfAborted();
        kkReadyGuides.set(key,guide);
        if(KK.track?.key===key&&KK.track.tvClip===song.clip)KK.track.checkedGuide=guide;
        kkCatalogLyrics.set(key,lyrics);
        if(KK.readyScan===request)kkUpdateReadyResults();
      }catch{}
    }
  };
  try{await Promise.all([check(),check()])}
  finally{
    clearTimeout(deadline);
    if(KK.readyScan===request){
      KK.readyScan=null;
      kkUpdateReadyResults();
    }
  }
}
const kkVerifiedThemes=season=>season?.themes.filter(th=>kkReadyGuides.has(kkThemeKey(season,th)))||[];
function kkVisibleThemes(season){
  const rows=season.themes.map((th,ti)=>({th,ti,ready:kkRomajiReady(kkThemeKey(season,th))}))
    .sort((a,b)=>Number(kkReadyGuides.has(kkThemeKey(season,b.th)))-Number(kkReadyGuides.has(kkThemeKey(season,a.th)))||Number(!!b.th.clip)-Number(!!a.th.clip)||Number(b.ready)-Number(a.ready));
  const verified=KK.readyOnly?rows.filter(({th})=>kkReadyGuides.has(kkThemeKey(season,th))):[];
  return KK.readyOnly?verified:rows;
}
function kkReadyStatus(season){
  if(KK.searching)return 'Searching…';
  if(!season)return 'Checks timed lyrics and pitch guides for anime clips.';
  const count=kkVerifiedThemes(season).length;
  if(count)return `${count} karaoke-ready ${count===1?'clip':'clips'}${KK.readyScan?' · Checking more…':''}`;
  return KK.readyScan?'Checking clips, timed lyrics and pitch guides…':'No songs verified for this search.';
}
function kkUpdateReadyResults(){
  if(VIEW!=='arcade'||ARC.game!=='karaoke'||KK.run)return;
  const season=KK.anime?.[KK.season],status=document.getElementById('kk-ready-status'),list=app.querySelector('.kk-anime .kk-tiles');
  if(status)status.textContent=kkReadyStatus(season);
  if(!season||!list||kkAllSeasons())return;
  const focused=list.contains(document.activeElement)?document.activeElement.dataset.v:null;
  list.innerHTML=kkThemeRows(season,KK.starting?' disabled':'');
  if(focused){
    const original=[...list.querySelectorAll('button')].find(button=>button.dataset.v===focused);
    (original||app.querySelector('[data-arc="kk-ready-only"]'))?.focus();
  }
}
function kkVisibleResults(){
  const seen=new Set();
  return (KK.results||[]).map((track,index)=>({track,index,ready:kkRomajiReady(track.key)}))
    .sort((a,b)=>Number(b.ready)-Number(a.ready)).filter(({track})=>{
      const recording=kkKnownOfficialRecording(track);
      if(!recording&&!track.src&&!track.youtube)return false;
      const key=recording?.id||track.key;
      if(seen.has(key))return false;
      seen.add(key);
      return true;
    }).slice(0,12);
}
async function kkCheckRomajiResults(){
  const season=KK.anime?.[KK.season],results=KK.results;
  const tracks=season?kkVisibleThemes(season).slice(0,4).map(({th})=>({
    key:kkThemeKey(season,th),kind:'theme',anime:true,title:th.title,native:th.native,artist:th.artist
  })):kkVisibleResults().slice(0,4).map(({track})=>track);
  const pending=tracks.filter(track=>track.artist&&!kkCatalogChecked.has(track.key)&&!kkRomajiReady(track.key));
  for(const track of pending)kkCatalogChecked.add(track.key);
  const timed=(await Promise.all(pending.map(async track=>{
    try{
      const lyrics=await kkRequestLyrics(track,undefined,undefined,6000);
      if(!lyrics.synced)return null;
      const lines=kkRomajiLines(lyrics,track);
      if(!lines.length)return null;
      if(!kkReadyGuides.has(track.key))kkCatalogLyrics.set(track.key,lyrics);
      return {track,lines};
    }catch{return null}
  }))).filter(Boolean);
  if(!timed.length)return;
  const lines=[...new Set(timed.flatMap(item=>item.lines))];
  const readings=new Map(await kkRomanize(lines).catch(()=>null)||[]);
  for(const item of timed){
    const options=Object.entries(ls.get(kkRomajiKey(item.lines),{})||{});
    const map=new Map([...options,...item.lines.filter(line=>readings.has(line)).map(line=>[line,readings.get(line)])]);
    if(item.lines.some(line=>!map.has(line)))continue;
    ls.set(kkRomajiKey(item.lines),Object.fromEntries(map));
    kkRecordReady(item.track.key);
  }
  if(KK.lyr?.romajiFailed&&kkRomajiReady(KK.track?.key||'')&&!KK.lyr.romajiPending){
    const lines=kkRomajiLines(KK.lyr),cached=ls.get(kkRomajiKey(lines),null);
    if(cached){kkSaveRomaji(KK.lyr,lines,Object.entries(cached));KK.lyr.romajiError='';kkLyricsUpdated()}
  }
  if(results!==KK.results||season!==KK.anime?.[KK.season]||KK.track||VIEW!=='arcade'||ARC.game!=='karaoke')return;
  const select=season?'.kk-themes':'.kk-results',list=app.querySelector(select);
  if(!list||list.contains(document.activeElement))return;
  const rows=new Map([...list.children].map(row=>[row.firstElementChild.dataset.v,row]));
  const sorted=season?kkVisibleThemes(season).map(({th,ti})=>({id:KK.season+':'+ti,key:kkThemeKey(season,th)})):
    kkVisibleResults().map(({track,index})=>({id:String(index),key:track.key}));
  for(const entry of sorted){
    const row=rows.get(entry.id);
    if(!row)continue;
    if(kkRomajiReady(entry.key)&&!row.querySelector('.kk-ready')){
      const label=document.createElement('small');
      label.className='kk-ready';label.textContent='Timed romaji';row.querySelector('.kk-rt').append(label);
    }
    list.append(row);
  }
}
/* Lyrics of the last 40 songs are kept on this device (rq- keys do not sync) for 30 days, so singing a song again shows its words at once. */
const KK_LYR_KEY='rq-kk-lyrics2';try{localStorage.removeItem('rq-kk-lyrics')}catch{} // v2: drops lyrics kept before the stricter match
const kkLyrId=(t,title,artist)=>[t.key,Math.round(t.dur||0),title??'',artist??''].join('|');
function kkLyrKept(t,title,artist){try{const hit=(ls.get(KK_LYR_KEY,null)||{})[kkLyrId(t,title,artist)];return hit&&Date.now()-hit.at<30*864e5?structuredClone(hit.lyr):null}catch{return null}}
function kkLyrKeep(t,title,artist,lyr){
  if(!t?.key||!lyr||lyr.none||lyr.err||!(lyr.lines?.length||lyr.plain?.length))return;
  try{const m=ls.get(KK_LYR_KEY,null)||{};m[kkLyrId(t,title,artist)]={at:Date.now(),lyr:structuredClone(lyr)};
    const ids=Object.keys(m).sort((a,b)=>m[b].at-m[a].at);ids.slice(40).forEach(id=>delete m[id]);ls.set(KK_LYR_KEY,m)}catch{}
}
async function kkFindLyrics(t,title,artist){
  const lookup=++kkLyricLookup, active=()=>KK.track===t&&lookup===kkLyricLookup;
  KK.lyr?.romajiJob?.stop('cancelled');
  KK.lyrBusy=true;KK.lyr=null;KK.tr=null;KK.trBusy=false;
  kkLyricsUpdated();
  try{
    const cached=title==null?kkCatalogLyrics.get(t.key):null;
    const useCached=cached&&(!t.dur||Math.abs((cached.dur||0)-t.dur)<=4);
    const duration=t.dur;
    const kept=useCached?null:kkLyrKept(t,title,artist);
    let lyrics=useCached?structuredClone(cached):kept||await kkRequestLyrics(t,title,artist);
    if(active()&&t.dur!==duration)lyrics=await kkRequestLyrics(t,title,artist);
    if(!useCached&&lyrics!==kept)kkLyrKeep(t,title,artist,lyrics);
    if(active())KK.lyr=lyrics;
  }catch{if(active())KK.lyr={none:true,err:true}}
  if(!active())return;
  KK.lyrBusy=false;kkAlign();kkReadRomaji(KK.lyr);kkTranslate();kkLyricsUpdated();
}
async function kkRequestLyrics(t,title,artist,timeout=18000,signal){
  const deadline=requestSignal(AbortSignal.timeout(timeout),signal);
  const get=async qs=>{
    try{
      const response=await fetch('https://lrclib.net/api/search?'+new URLSearchParams(qs),{signal:requestSignal(AbortSignal.timeout(7000),deadline),credentials:'omit'});
      if(!response.ok)return [];
      const list=await response.json();
      return Array.isArray(list)?list:[];
    }catch{signal?.throwIfAborted();return []}
  };
  const getExact=async qs=>{
    try{
      const response=await fetch('https://lrclib.net/api/get?'+new URLSearchParams(qs),{signal:requestSignal(AbortSignal.timeout(5000),deadline),credentials:'omit'});
      if(!response.ok)return null;
      const item=await response.json();
      return item&&item.id?item:null;
    }catch{return null}
  };
  const tt=(title??t.lyrTitle??kkClean(t.title)).trim(),ar=(artist??t.lyrArtist??t.artist).trim();
  const primaryAr=ar.replace(/\s*(?:feat\.?|ft\.?|featuring|&|,|×|\bx\b).*$/i,'').trim()||ar;
  const expectedTitles=[tt,title==null?t.native:''].map(kkSongName).filter(Boolean);
  const titleMatch=cand=>expectedTitles.some(exp=>cand===exp||(cand.length>=3&&exp.length>=3&&(cand.includes(exp)||exp.includes(cand))));
  const englishVersion=name=>/\benglish\s*(?:ver(?:sion)?\b|edit\b|\))/i.test(name||'');
  const languageName=title??(t.native||t.title);
  const requiresJapanese=!englishVersion(title??t.title)&&KK_JAPANESE.test(languageName)&&!/[가-힣]/.test(languageName);
  const hasJapanese=x=>/[ぁ-ゖァ-ヶ]/.test(x.syncedLyrics||x.plainLyrics||'');
  const languageMatch=x=>englishVersion(title??t.title)===englishVersion(x.trackName)&&
    (!requiresJapanese||hasJapanese(x));

  const full=t.dur||0;
  /* a different singer is only trusted when the song name is exactly the same (a cover), never just similar:
     "Money Money" by one singer must not get "Money, Money, Money" by another */
  const sameName=x=>expectedTitles.includes(kkSongName(kkClean(x.trackName)));
  const otherKindOk=x=>sameName(x)||kkVideoArtistMatches(ar,x.artistName)||full>0&&Math.abs(Number(x.duration)-full)<=3;
  const compatible=x=>languageMatch(x)&&!x.instrumental&&(x.syncedLyrics||x.plainLyrics)&&
    (title!=null||!ar||(!['youtube','theme','preview'].includes(t.kind)?otherKindOk(x):titleMatch(kkSongName(kkClean(x.trackName)))&&kkVideoArtistMatches(ar,x.artistName)));
  /* Round 2: Try LRCLIB indexed GET /api/get with exact integer duration first (±2s match) */
  if(tt&&primaryAr&&full>10&&t.kind!=='preview'){
    const exact=await getExact({track_name:tt,artist_name:primaryAr,duration:Math.round(full)});
    if(exact&&exact.syncedLyrics&&compatible(exact)){
      return kkParseLyrics(exact.syncedLyrics,'LRCLIB',exact.duration);
    }
  }
  let list=(await get(primaryAr?{q:tt+' '+primaryAr}:{q:tt})).filter(compatible);
  const hasMatchingTiming=list.some(item=>item.syncedLyrics&&(!full||Math.abs(Number(item.duration)-full)<=4));
  if(!hasMatchingTiming&&ar&&title==null&&t.native&&kkSongName(t.native)!==kkSongName(tt)){
    try{list.push(...(await get({track_name:t.native,artist_name:primaryAr})).filter(compatible))}
    catch(error){if(!list.length)throw error}
  }
  const titleOnlyOk=x=>languageMatch(x)&&!x.instrumental&&(x.syncedLyrics||x.plainLyrics)&&titleMatch(kkSongName(kkClean(x.trackName)))&&
    (sameName(x)||!!ar&&kkVideoArtistMatches(ar,x.artistName));
  if(!list.length&&primaryAr)list=(await get({q:tt+' '+primaryAr})).filter(compatible);
  if(!list.length&&title==null&&tt!==t.title)list=(await get({q:t.title})).filter(compatible);
  if(!list.length&&primaryAr)list=(await get({q:tt+' '+primaryAr})).filter(titleOnlyOk);
  /* Title-only fallback for covers, studio versions, soundtrack credits & Netflix/label uploads */
  if(!list.length&&tt)list=(await get({track_name:tt})).filter(titleOnlyOk);
  if(!list.length&&tt)list=(await get({q:tt})).filter(titleOnlyOk);
  if((t.kind==='theme'||t.tvVideo||t.tvAudio||full<=135)&&full>0&&full<=135&&!list.some(item=>item.syncedLyrics&&Math.abs(Number(item.duration)-full)<=5)){
    const kitadani=KK_KITADANI_NAMES.includes(kkArtistKey(ar));
    const tvQueries=kitadani&&expectedTitles.some(name=>name==='weare'||name==='ウィーアー')
      ?[{track_name:'We Are!',artist_name:'Kitadani Hiroshi'}]
      :[
        {track_name:tt+' (TV Size)',artist_name:primaryAr},
        {q:[t.native||tt,primaryAr,'TV size'].filter(Boolean).join(' ')},
        {q:[tt,'TV size'].filter(Boolean).join(' ')}
      ];
    for(const search of tvQueries){
      try{
        const extra=(await get(search)).filter(compatible);
        if(extra.length){
          list.push(...extra);
          if(extra.some(item=>item.syncedLyrics&&Math.abs(Number(item.duration)-full)<=5))break;
        }
      }catch{signal?.throwIfAborted()}
    }
  }
  const distance=item=>full?Math.abs((item.duration||0)-full):0;
  // Some uploads carry copied LRC data even when the provider lists a different video length.
  const timelines=new Map();
  if(t.kind==='youtube'&&full>0){
    for(const item of list){
      const timestamps=item.syncedLyrics?.match(/^\[\d{1,2}:\d{1,2}(?:[.:]\d{1,3})?\](?=\s*[^\s[])/gm);
      if(!timestamps||timestamps.length<4||!(item.duration>0))continue;
      const key=timestamps.join('');
      const group=timelines.get(key)||[];
      group.push(item);
      timelines.set(key,group);
    }
  }
  const reused=new Set();
  for(const group of timelines.values()){
    const shortest=Math.min(...group.map(item=>Number(item.duration)));
    for(const item of group)if(item.duration-shortest>=Math.max(10,full*.04))reused.add(item);
  }
  const maxTol=t.kind==='youtube'||t.youtube?22:14;
  const durTier=item=>{
    if(!item.syncedLyrics||reused.has(item))return 0;
    if(!full||t.kind==='preview')return 3;
    const d=distance(item);
    return d<=2.5?4:d<=6?3:d<=maxTol?2:0;
  };
  const preferJapanese=t.anime&&!englishVersion(title??t.title);
  list.sort((a,b)=>durTier(b)-durTier(a)||
    (preferJapanese?Number(hasJapanese(b))-Number(hasJapanese(a)):0)||distance(a)-distance(b));
  const x=list[0];
  if(!x||!x.syncedLyrics){
    try{
      const lpP=new URLSearchParams({title:tt,artist:primaryAr});
      if(full>20)lpP.set('duration',String(Math.round(full)));
      const lpR=await fetch('https://lyricsplus.binimum.org/v2/lyrics/get?'+lpP,{signal:requestSignal(AbortSignal.timeout(5500),deadline),credentials:'omit'});
      if(lpR.ok){
        const lpJ=await lpR.json();
        const lpLines=Array.isArray(lpJ?.lyrics)?lpJ.lyrics.filter(it=>it&&String(it.text||'').trim()):[];
        if(lpLines.length>=4){
          const fmtT=ms=>{const sec=Math.max(0,Number(ms)||0)/1000,m=Math.floor(sec/60),s2=(sec%60).toFixed(2).padStart(5,'0');return `[${String(m).padStart(2,'0')}:${s2}]`};
          const lrcStr=lpLines.map(it=>`${fmtT(it.time)} ${String(it.text).trim()}`).join('\n');
          const last=lpLines[lpLines.length-1];
          const lpDur=Math.round(((Number(last.time)||0)+(Number(last.duration)||0))/1000);
          return kkParseLyrics(lrcStr,lpJ?.metadata?.source||'LyricsPlus',lpDur||full||0);
        }
      }
    }catch{signal?.throwIfAborted()}
  }
  if(!x)return {none:true};
  const lyrics=kkParseLyrics(x.syncedLyrics||x.plainLyrics,'LRCLIB',x.duration);
  if(full&&t.kind!=='preview'&&(reused.has(x)||!lyrics.dur||Math.abs(lyrics.dur-full)>maxTol)){
    /* Round 3: Trim extra unplayed verses when a shorter clip uses a full-length LRC */
    const trimmed=full<=150&&lyrics.lines?.length?lyrics.lines.filter(l=>l.t<=full+6):lyrics.lines;
    return {...lyrics,synced:false,lines:[],referenceLines:trimmed?.length>=3?trimmed:lyrics.lines,timingMismatch:true};
  }
  return lyrics;
}
