/* ----- choosing a song: type an anime (short names like AOT work), a song or a singer.
   Anime: AniList finds the show, AnimeThemes lists its openings and endings, then Apple Music gives a 30-second preview. ----- */
const KK_ALIAS={aot:'Attack on Titan',snk:'Attack on Titan',jjk:'Jujutsu Kaisen',mha:'My Hero Academia',bnha:'My Hero Academia',kny:'Demon Slayer',ds:'Demon Slayer',opm:'One Punch Man',fmab:'Fullmetal Alchemist Brotherhood',fma:'Fullmetal Alchemist',csm:'Chainsaw Man',hxh:'Hunter x Hunter',sao:'Sword Art Online',sxf:'Spy x Family',op:'One Piece',tg:'Tokyo Ghoul',dbs:'Dragon Ball Super',dbz:'Dragon Ball Z',nge:'Neon Genesis Evangelion',eva:'Neon Genesis Evangelion',kaguya:'Kaguya-sama: Love is War',rezero:'Re:Zero',konosuba:'KonoSuba',bsd:'Bungo Stray Dogs',tpn:'The Promised Neverland',oshi:'Oshi no Ko',bocchi:'Bocchi the Rock',mob:'Mob Psycho 100',haikyu:'Haikyuu',tr:'Tokyo Revengers',vinland:'Vinland Saga',solo:'Solo Leveling'};
const KK_QUICK=['Your Name','Attack on Titan','Demon Slayer','Jujutsu Kaisen','Oshi no Ko','Chainsaw Man','Frieren','One Piece','Naruto','Spy x Family','Tokyo Ghoul','Bleach'];
const KK_FAVS_KEY='amlq-kk-favs',KK_REC_KEY='amlq-kk-recent';
const kkLoadList=k=>{const a=ls.get(k,[]);return Array.isArray(a)?a.filter(x=>x&&x.key&&x.title):[]};
const kkSlimTrack=t=>({key:t.key,title:t.title,artist:t.artist||'',kind:t.kind,src:t.src||'',dur:t.dur||0,art:t.art||'',note:t.note||'',anime:!!t.anime,tvClip:t.tvClip||'',tvAudio:t.tvAudio||'',native:t.native||'',youtube:t.youtube||'',id:t.id||''});
function kkAddRecent(t){
  if(!t||!t.key||t.file)return;
  const rec=[kkSlimTrack(t),...kkLoadList(KK_REC_KEY).filter(x=>x.key!==t.key)].slice(0,8);
  ls.set(KK_REC_KEY,rec);
}
function kkOpenSavedTrack(t){
  if(!t)return;
  if(t.kind==='theme'||t.kind==='youtube')return kkChooseVideo(Object.assign({},t));
  return kkPickTrack(Object.assign({},t));
}
const KK_PLAYLIST_KEY='amlq-kk-playlist';
const kkSessionFiles=new Map();
const kkPlaylist=()=>kkLoadList(KK_PLAYLIST_KEY).filter(t=>!t.sessionOnly||kkSessionFiles.has(t.key));
function kkNextTrack(list=kkPlaylist()){
  return list[list.findIndex(t=>t.key===KK.track?.key)+1];
}
async function kkPlayQueued(track){
  if(!track||KK.starting)return;
  kkStop();
  const local=kkSessionFiles.get(track.key);
  if(local)kkChooseVideo({...local});
  else await kkOpenSavedTrack(track);
  if(VIEW!=='arcade'||ARC.game!=='karaoke'||KK.track?.key!==track.key||KK.run)return;
  if(KK.track.kind==='theme')return kkPlayTheme(KK.track);
  return kkStart();
}
/* Playlist tab: the queue, then saved songs. */
function kkListPage(dis){
  const list=kkPlaylist(),keys=new Set(list.map(song=>song.key)),saved=kkLoadList(KK_FAVS_KEY).filter(song=>!keys.has(song.key));
  const rows=(songs,kind)=>`<ol class="kk-list">${songs.map((song,i)=>`<li><button type="button" class="kk-list-play" data-arc="kk-list-play" data-v="${esc(song.key)}" aria-label="Sing ${esc(song.title)}"${dis}>${kkArt(song)}<span class="kk-rt"><b>${esc(song.title)}</b><small>${esc(song.artist||song.note||'')}</small></span></button>${kind==='saved'?`<button type="button" class="chip" data-arc="kk-card-add" data-v="${esc(song.key)}"${dis}>Add to playlist</button><button type="button" class="kk-x" data-arc="kk-fav-remove" data-v="${esc(song.key)}" aria-label="Remove ${esc(song.title)} from saved songs" title="Remove"${dis}>${ic('trash')}</button>`:`<button type="button" class="kk-x" data-arc="kk-queue-remove" data-v="${i}" aria-label="Remove ${esc(song.title)} from playlist" title="Remove"${dis}>${ic('trash')}</button>`}</li>`).join('')}</ol>`;
  return `<section class="kk-card kk-listpage"><div class="kk-shelf-head"><h3>My playlist</h3>${list.length?`<button type="button" class="btn" data-arc="kk-list-play" data-v="${esc(list[0].key)}"${dis}>${ic('play')}Play</button>`:''}</div>
    ${KK.msg?`<p class="mut" role="status">${esc(KK.msg)}</p>`:''}
    ${list.length?rows(list,'list'):'<p class="mut">Nothing here yet. Press + on a song picture to add it.</p>'}
    ${saved.length?`<div class="kk-shelf-head"><h3>Saved songs</h3></div>${rows(saved,'saved')}`:''}</section>`;
}
