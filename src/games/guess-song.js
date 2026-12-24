/* ---------- Guess the opening: 30-second song previews from the iTunes Search API (Apple Music) ---------- */
const ANIME_SONGS=[
  ['Demon Slayer','Gurenge','LiSA'],['Attack on Titan','Guren no Yumiya','Linked Horizon'],['Attack on Titan','Shinzou wo Sasageyo','Linked Horizon'],['Attack on Titan','My War','Shinsei Kamattechan'],['Attack on Titan','The Rumbling','SiM'],
  ['Jujutsu Kaisen','Kaikai Kitan','Eve'],['Jujutsu Kaisen','SPECIALZ','King Gnu'],['Jujutsu Kaisen','Ao no Sumika','Tatsuya Kitani'],['Naruto Shippuden','Blue Bird','Ikimonogakari'],['Naruto Shippuden','Silhouette','KANA-BOON'],['Naruto Shippuden','Sign','FLOW'],
  ['Tokyo Ghoul','unravel','TK from Ling tosite sigure'],['My Hero Academia','THE DAY','Porno Graffitti'],['My Hero Academia','Peace Sign','Kenshi Yonezu'],['Fullmetal Alchemist: Brotherhood','again','YUI'],['Death Note','the WORLD','Nightmare'],
  ['Sword Art Online','crossing field','LiSA'],['Your Lie in April','Hikaru Nara','Goose house'],['Chainsaw Man','KICK BACK','Kenshi Yonezu'],['Spy x Family','Mixed Nuts','Official HIGE DANdism'],['Oshi no Ko','Idol','YOASOBI'],
  ['Frieren','Yuusha','YOASOBI'],['Haikyu!!','Imagination','SPYAIR'],['One Punch Man','THE HERO','JAM Project'],['Bleach','Asterisk','ORANGE RANGE'],['Neon Genesis Evangelion',"A Cruel Angel's Thesis",'Yoko Takahashi'],
  ['Cowboy Bebop','Tank!','Seatbelts'],['Code Geass','COLORS','FLOW'],['Steins;Gate','Hacking to the Gate','Kanako Ito'],['Fairy Tail','Snow Fairy','FUNKIST'],['Tokyo Revengers','Cry Baby','Official HIGE DANdism'],
  ['Blue Lock','Chaos ga Kiwamaru','UNISON SQUARE GARDEN'],['Bocchi the Rock!','Seishun Complex','Kessoku Band'],['Dr. Stone','Good Morning World','BURNOUT SYNDROMES'],['Black Clover','Haruka Mirai','Kankaku Piero'],
  ['Erased','Re:Re:','ASIAN KUNG-FU GENERATION'],['Kill la Kill','Sirius','Eir Aoi'],['Re:Zero','Redo','Konomi Suzuki'],['The Promised Neverland','Touch off','UVERworld'],['Dandadan','Otonoke','Creepy Nuts'],
  ['Mashle','Bling-Bang-Bang-Born','Creepy Nuts'],['Your Name','Zenzenzense','RADWIMPS'],['Dragon Ball Z','Cha-La Head-Cha-La','Hironobu Kageyama'],['Fire Force','Inferno','Mrs. GREEN APPLE'],['Hell\'s Paradise','W●RK','Ringo Sheena']
];
const SONG_PTS=[100,80,60,40],SONG_CATALOG_VERSION=2;
const normT=t=>String(t||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim();
async function songPreview([anime,song,artist]){
  const r=await fetch('https://itunes.apple.com/search?'+new URLSearchParams({term:song+' '+artist,media:'music',entity:'song',limit:'8'}),{signal:AbortSignal.timeout(10000),credentials:'omit'});
  const list=((await r.json())?.results||[]).filter(x=>/^https:\/\/[a-z0-9-]+\.itunes\.apple\.com\//.test(x.previewUrl||''));
  const expectedArtist=normT(artist),expectedSong=normT(song);
  const hit=list.find(x=>normT(x.artistName)===expectedArtist&&normT(x.trackName)===expectedSong);
  return hit?{anime,song,artist,audio:hit.previewUrl,link:/^https:\/\/music\.apple\.com\//.test(hit.trackViewUrl||'')?hit.trackViewUrl:''}:null;
}
/* n random songs with working previews; each comes with 3 other anime as wrong choices */
async function songPick(n){
  const animes=[...new Set(ANIME_SONGS.map(x=>x[0]))],seen=new Set(),cand=[];
  for(const s of shuffle(ANIME_SONGS.slice())){if(cand.length>=n+4)break;if(!seen.has(s[0])){seen.add(s[0]);cand.push(s)}}
  const got=await Promise.all(cand.map(s=>songPreview(s).catch(()=>null)));
  return got.filter(Boolean).slice(0,n).map(p=>({...p,opts:shuffle([p.anime,...shuffle(animes.filter(a=>a!==p.anime)).slice(0,3)])}));
}
function songAudio(){return document.getElementById('song-audio')}
let songPreviewTick=null,songMediaWait=null;
function stopSongPreview(){
  songMediaWait?.abort();songMediaWait=null;
  songAudio()?.pause();clearInterval(songPreviewTick);songPreviewTick=null;
}
function songPlay(){
  const a=songAudio(),r=guess.round;
  if(!a||r?.kind!=='song')return;
  stopSongPreview();
  const g=guess,requested=r.picked!=null?30:songClip(g,r.zoom);
  const playback=new AbortController();songMediaWait=playback;
  const play=()=>{
    if(VIEW!=='guess'||guess!==g||g.round!==r||songAudio()!==a)return;
    const duration=Number.isFinite(a.duration)&&a.duration>0?a.duration:requested;
    const limit=Math.min(requested,duration);
    const room=Math.max(0,duration-songClip(g,2)),margin=Math.min(3,room/2);
    const offset=margin+(r.clipSeed??(r.clipSeed=Math.random()))*(room-margin);
    const start=Math.min(offset,duration-limit);
    const label=document.getElementById('song-time');
    const update=()=>{
      const elapsed=Math.max(0,a.currentTime-start);
      if(label)label.textContent=Math.min(Math.ceil(limit),Math.floor(elapsed))+' / '+Math.ceil(limit)+' s';
      if(elapsed>=limit||a.ended)stopSongPreview();
    };
    a.currentTime=start;update();
    a.play().catch(()=>{if(!playback.signal.aborted&&songAudio()===a)stopSongPreview()});
    songPreviewTick=setInterval(()=>{
      if(songAudio()!==a){a.pause();clearInterval(songPreviewTick);songPreviewTick=null;return}
      update();
    },125);
  };
  if(a.readyState>=1)play();
  else a.addEventListener('loadedmetadata',play,{once:true,signal:playback.signal});
}
