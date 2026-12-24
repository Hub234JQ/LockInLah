// Song packages and individual license files from the official UltraStar Deluxe catalog.
const KK_ULTRASTAR='https://raw.githubusercontent.com/UltraStar-Deluxe/songs/c9246c799050acec96a03183df4b85493d283d51/Creative%20Commons/';
const KK_CHART_SONGS=[
  ['Code Monkey','Jonathan Coulton','Jonathan Coulton - Code Monkey','audio.mp3'],
  ['Better','Jonathan Coulton','Jonathan Coulton - Better','audio.mp3'],
  ['Big Bad World One','Jonathan Coulton','Jonathan Coulton - Big Bad World One','audio.mp3'],
  ['I 18','Dead Smiling Pirates','Dead Smiling Pirates - I','audio.ogg']
].map(([title,artist,folder,file])=>{
  const base=KK_ULTRASTAR+encodeURIComponent(folder)+'/';
  return {title,artist,kind:'chart',key:'ultrastar:'+folder,src:base+file,art:base+'cover.jpg',
    chartURL:base+'song.txt',license:base+'license.txt'};
});
function kkParseChart(text){
  const rows=text.replace(/^\uFEFF/,'').split(/\r?\n/),headers=new Map();
  for(const row of rows){
    const header=row.match(/^#([^:]+):\s*(.*)$/);
    if(header)headers.set(header[1].toUpperCase(),header[2].trim());
  }
  const bpm=Number((headers.get('BPM')||'').replace(',','.')),gap=Number((headers.get('GAP')||'0').replace(',','.'))/1000;
  if(!Number.isFinite(bpm)||bpm<=0||!Number.isFinite(gap)||
    /^yes$/i.test(headers.get('RELATIVE')||'')||rows.some(row=>/^(?:B\s|P[123](?:\s|$))/.test(row))){
    throw new Error('Choose a single-singer UltraStar chart with a fixed tempo.');
  }
  const tick=15/bpm,notes=[],lines=[];
  let line=[];
  const appendLine=()=>{
    if(!line.length)return;
    const words=[];
    for(const syllable of line){
      const last=words.at(-1),text=syllable.text.replace(/~/g,'').trim();
      if(!text)continue;
      if(last&&!/^\s/.test(syllable.text))last.text+=text;
      else words.push({t:syllable.t,text});
    }
    if(words.length)lines.push({t:words[0].t,text:words.map(word=>word.text).join(' '),words});
    line=[];
  };
  for(const row of rows){
    if(/^(?:-\s|E\s*$)/.test(row)){appendLine();continue}
    const match=row.match(/^([:*FRG])\s+(-?\d+)\s+(\d+)\s+(-?\d+)[ \t](.*)$/);
    if(!match)continue;
    const t=gap+Number(match[2])*tick,dur=Number(match[3])*tick,m=60+Number(match[4]);
    if(!Number.isFinite(t)||!Number.isFinite(dur)||dur<=0||m<0||m>127)continue;
    if(match[1]===':'||match[1]==='*')notes.push({t,dur,m});
    line.push({t,text:match[5]});
  }
  appendLine();
  if(!headers.get('TITLE')||!lines.length||!notes.length)throw new Error('This chart needs a title, lyrics and pitch notes.');
  return {title:headers.get('TITLE'),artist:headers.get('ARTIST')||'',notes:notes.sort((a,b)=>a.t-b.t),
    lyrics:{source:'UltraStar',synced:true,base:0,lines:lines.sort((a,b)=>a.t-b.t),plain:lines.map(line=>line.text)}};
}
async function kkLoadChart(track,file){
  const previous=KK.track,request=KK.chartLoad={key:track.key};
  const notice=file?fileNotice('K Sing chart import'):null;
  notice?.update('Reading chart…');
  KK.chartMessage='';kkRefresh();
  try{
    let text;
    if(file){
      if(file.size>1e6)throw new Error('Choose an UltraStar chart under 1 MB.');
      text=await file.text();
    }else{
      const response=await fetch(track.chartURL,{credentials:'omit',signal:AbortSignal.timeout(8000)});
      if(!response.ok)throw new Error('Could not load this UltraStar song. Try again.');
      text=await response.text();
    }
    if(KK.chartLoad!==request||KK.track!==previous||VIEW!=='arcade'||ARC.game!=='karaoke'){notice?.element.remove();return}
    const chart=kkParseChart(text);
    if(file){track.title=chart.title;track.artist=chart.artist}
    kkStopSample();
    KK.lyr?.romajiJob?.stop('cancelled');
    kkLyricLookup++;
    KK.track={...track,checkedGuide:{source:track.src,notes:chart.notes}};
    KK.lyr=chart.lyrics;KK.prep={state:'ready',notes:chart.notes};KK.lyrBusy=false;KK.tr=null;KK.trBusy=false;KK.lyrOff=0;KK.result=null;KK.msg='';
    KK.ttl=track.title;KK.art=track.artist;
    notice?.finish('Chart imported. Ready to sing.');
    kkReadRomaji(KK.lyr);kkTranslate();
  }catch(error){
    notice?.finish(error.message||'Could not open the UltraStar chart.');
    if(KK.chartLoad===request)KK.chartMessage=error?.name==='TimeoutError'?'The UltraStar chart took too long to load. Try again.':error.message||'Could not open the UltraStar chart.';
  }finally{
    if(KK.chartLoad===request){
      KK.chartLoad=null;kkRefresh();
      if(KK.track?.key===track.key)app.querySelector('.kk-track [data-arc="kk-start"]')?.focus();
    }
  }
}
function kkImportChart(files){
  const charts=files.filter(file=>/\.txt$/i.test(file.name));
  const mediaFiles=files.filter(file=>/\.(mp3|ogg|opus|wav|m4a|aac|mp4|webm)$/i.test(file.name));
  const chart=charts.length===1?charts[0]:charts.find(file=>/^song\.txt$/i.test(file.name));
  const media=mediaFiles.length===1?mediaFiles[0]:null;
  if(!chart||!media){KK.chartMessage='Select the UltraStar .txt chart and its matching audio or video together.';return kkRefresh()}
  return kkLoadChart({key:'local-chart:'+chart.name+':'+media.name,kind:'chart',file:media,isVideo:/\.(mp4|webm)$/i.test(media.name)},chart);
}
function kkChartLibrary(dis){
  return `<section class="kk-card kk-chart-library"><div class="top"><h3>UltraStar songs</h3><button class="btn alt" data-arc="kk-chart-import"${dis}>Import chart</button></div>
    <input id="kk-chart-files" type="file" accept=".txt,.mp3,.ogg,.opus,.wav,.m4a,.aac,.mp4,.webm" hidden multiple>
    <ul class="kk-results">${KK_CHART_SONGS.map((song,index)=>`<li><button data-arc="kk-chart-song" data-v="${index}" ${KK.track?.key===song.key?'aria-current="true"':''}${dis}>
      <img src="${esc(song.art)}" alt="" width="44" height="44" loading="lazy"><span class="kk-rt"><b>${esc(song.title)}</b><small>${esc(song.artist)}</small></span></button></li>`).join('')}</ul>
    ${KK.chartLoad||KK.chartMessage?`<p class="mut kk-note" role="status">${KK.chartLoad?'Loading karaoke chart…':esc(KK.chartMessage)}</p>`:''}
    <div class="row mut kk-chart-links"><a href="https://github.com/UltraStar-Deluxe/songs" target="_blank" rel="noopener noreferrer">UltraStar open catalog</a>
    <a href="https://usdb.animux.de/" target="_blank" rel="noopener noreferrer">UltraStar Song Database</a></div></section>`;
}
async function kkSearch(){
  kkStopSample();kkStopReadyScan();
  const q=KK.q.trim();if(!q){document.getElementById('kk-q')?.focus();return}
  KK.searching=true;KK.results=null;KK.anime=null;KK.season=0;KK.allSeasons=false;KK.msg='';arcPage();
  const {q:plain}=kkParseQ(q);
  const ytSearch=async term=>{
    const px=typeof mgProxy==='function'?mgProxy():'';
    if(!px)return [];
    try{
      const r=await fetch(px+'/?yt='+encodeURIComponent(term+' song OST'),{signal:AbortSignal.timeout(6500)});
      const arr=r.ok?await r.json():[];
      if(!Array.isArray(arr))return [];
      return arr.filter(v=>{
        if(!/^[\w-]{11}$/.test(v?.id)||!v.title)return false;
        if(/\b(?:1\s*hour|10\s*hours?|24\s*hours?|reaction|tutorial|lesson|shorts?|podcast|loop|all\s+exploration|full\s+ost|soundtrack\s+playlist|gameplay)\b/i.test(v.title))return false;
        const d=awSecs(v.len);
        return !d||(d>=55&&d<=660);
      }).slice(0,8).map(v=>({
        kind:'preview',key:'yt:'+v.id,id:v.id,youtube:v.id,
        title:String(v.title||'').trim(),artist:String(v.ch||plain).replace(/\s*-\s*Topic$/i,'').trim(),
        dur:awSecs(v.len)||0,art:`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,note:'YouTube'
      }));
    }catch{return []}
  };
  const [it,an,yt]=await Promise.allSettled([kkItunesSearch(plain,25),kkAnimeSearch(q),ytSearch(plain)]);
  KK.anime=an.status==='fulfilled'?an.value:[];
  let raw=it.status==='fulfilled'?it.value.slice():[];
  const ytHits=yt.status==='fulfilled'?yt.value:[];
  const topA=KK.anime[0];
  const topArtists=new Set((topA?.themes||[]).map(t=>String(t.artist||'').toLowerCase()).filter(Boolean));
  if(topA){
    const topArtist=topA.themes?.[0]?.artist||'';
    const extraTerms=[];
    const normQ=plain.toLowerCase();
    const aName=String(topA.name||'').replace(/[^\p{L}\p{N}\s]/gu,' ').trim();
    if(aName&&!normQ.includes(aName.toLowerCase()))extraTerms.push(aName+(topArtist?' '+topArtist:''));
    if(topArtist&&!normQ.includes(topArtist.toLowerCase()))extraTerms.push(topArtist);
    if(extraTerms.length){
      const ex=await Promise.allSettled(extraTerms.slice(0,2).map(t=>kkItunesSearch(t,25)));
      for(const r of ex)if(r.status==='fulfilled')raw.push(...r.value);
    }
  }
  const seen=new Set();
  raw=raw.filter(x=>{
    const tk=(kkClean(x.trackName)+'|'+String(x.artistName||'').toLowerCase()).replace(/\s+/g,' ');
    if(seen.has(tk))return false;
    seen.add(tk);return true;
  });
  const rankTrack=x=>{
    const nm=String(x.trackName||''),ar=String(x.artistName||'').toLowerCase();
    const isOrig=topArtists.size&&[...topArtists].some(a=>ar.includes(a)||a.includes(ar));
    const junk=KK_JUNK.test(nm+' '+ar);
    return (junk?2:0)-(isOrig?1:0);
  };
  const itMapped=raw.sort((a,b)=>rankTrack(a)-rankTrack(b)).slice(0,14).map(kkItunes);
  const haveT=new Set(itMapped.map(x=>kkSongName(kkClean(x.title))));
  const ytExtra=ytHits.filter(v=>!haveT.has(kkSongName(kkClean(v.title))));
  // Put YouTube OST/studio hits right alongside iTunes results (prioritize YouTube hits when iTunes doesn't match the query closely!)
  const qNorm=kkSongName(plain);
  const itMatchesQ=itMapped.some(x=>kkSongName(x.title+' '+x.artist).includes(qNorm));
  KK.results=itMatchesQ?[...itMapped,...ytExtra].slice(0,18):[...ytExtra,...itMapped].slice(0,18);

  if(!KK.anime.length&&!KK.results.length)KK.msg=it.status==='rejected'&&an.status==='rejected'?'Could not search. Check your internet and try again.':'Nothing found. Try the anime name, the song name or the singer.';
  KK.searching=false;kkRefresh();
  if(KK.readyOnly)kkCheckReadyTracks();else kkCheckRomajiResults();
}
