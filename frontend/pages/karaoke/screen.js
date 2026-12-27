function kkLyricsView(){
  const L=KK.lyr;
  if(!L||L.none)return KK.lyrBusy?'<p class="mut">Finding lyrics…</p>':L?.err?'<p class="mut">Lyrics lookup is unavailable. Stop playback to retry or import lyrics from the song card.</p>':
    L?.none?'<p class="mut">No matching lyrics. You can edit or paste lyrics from the song card.</p>':'';
  const timed=kkTimed();
  const refLines=!timed&&L.referenceLines?.length?L.referenceLines:null;
  const lines=timed?kkTimedLines():refLines?refLines:L.plain.map(text=>({text}));
  const following=KK.follow!==false;
  const isApprox=!!(L.timingMismatch&&!timed&&!KK.run?.autoAligned&&!(KK.lyrOff&&Math.abs(KK.lyrOff)>0.05));
  const badgeTxt=isApprox?'⚠ Approx. timing':'✓ Auto-synced';
  const badgeStyle=isApprox?'border-color:color-mix(in srgb,#fbbf24 55%,var(--line));color:#fbbf24':'border-color:color-mix(in srgb,#22c55e 55%,var(--line));color:#4ade80';
  const badgeTitle=isApprox?'Lyrics are from a different-length version so timing may drift — tap any line you hear to snap it in place':'Lyrics are automatically synced to this recording';
  const syncMini=kkCanSync()?`<div class="row" style="gap:4px;align-items:center;flex-wrap:wrap">
      <button type="button" class="chip" data-arc="kk-off" data-v="-0.5" title="Show lyrics 0.5s later" style="min-height:26px;padding:1px 8px;font-size:11.5px">−0.5s</button>
      <button type="button" class="chip" data-arc="kk-off-reset" title="Reset lyric timing offset" style="min-height:26px;padding:1px 8px;font-size:11.5px"><span id="kk-offv">${KK.lyrOff>0?'+':''}${(KK.lyrOff||0).toFixed(1)}s</span></button>
      <button type="button" class="chip" data-arc="kk-off" data-v="0.5" title="Show lyrics 0.5s earlier" style="min-height:26px;padding:1px 8px;font-size:11.5px">+0.5s</button>
      <button type="button" class="chip" data-arc="kk-fs" data-v="-0.15" title="Smaller lyrics" style="min-height:26px;padding:1px 7px;font-size:11.5px">A−</button>
      <button type="button" class="chip" data-arc="kk-fs" data-v="0.15" title="Larger lyrics" style="min-height:26px;padding:1px 7px;font-size:11.5px">A+</button>
    </div>`:`<span class="mut" style="font-size:12px">${isApprox?'Tap any line to sync':'Auto-following playback'}</span>`;
  const head=`<div class="kk-lyr-head" style="flex-wrap:wrap;gap:6px">
    <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
      <button type="button" class="chip${following?' on':''}" data-arc="kk-follow" aria-pressed="${following}" style="min-height:28px;padding:2px 10px;font-size:12px">${following?'Follow: On':'Follow: Off'}</button>
      <span class="tag" id="kk-sync-badge" title="${badgeTitle}" style="font-size:11.5px;${badgeStyle}">${badgeTxt}</span>
      <span class="tag" id="kk-intro-cd" hidden style="display:none;font-size:11.5px;border-color:color-mix(in srgb,var(--co) 55%,var(--line));color:var(--co)"></span>
    </div>
    ${syncMini}
  </div>`;
  const transcript=`<div class="kk-lyrbox" id="kk-timed-transcript" tabindex="0" style="font-size:calc(16px * ${KK.fsize||1})" aria-label="Lyrics">${lines.map(({text},i)=>text?`<div data-kk-line="${i}" data-arc="kk-tap-line" data-v="${i}"><span class="kk-main-txt">${esc(kkDisplayLyric(text))}</span>${kkTr(text)?`<div class="kk-tr">${esc(kkTr(text))}</div>`:''}</div>`:'').join('')}</div>`;
  const body=(timed?`<div class="kk-lyric" id="kk-lyric" hidden style="--kk-fs:${KK.fsize||1}"></div>`:'')+head+transcript;
  const warning=L.timingMismatch&&!timed?`<p class="mut" style="margin:6px 0 0;font-size:13px">Timing may differ for this recording — tap the line you hear to sync.</p>`:'';
  return warning+body;
}
function kkTrackPills(){
  const {track:t,prep:P,lyr:L}=KK,full=['youtube','video'].includes(t?.kind);
  const pill=(cls,txt)=>`<span class="kk-pill ${cls}">${txt}</span>`;
  const mel=t?.kind==='chart'?pill('ok','Pitch chart'):full?pill('ok',t.isAudio?'Local audio':'Full video'):!P?'':P.state==='loading'?pill('wait','⏳ Loading song'):P.state==='analysing'?pill('wait',`⏳ <span id="kk-prep">Reading the melody… ${P.pct||0}%</span>`):P.state==='ready'?pill('ok',`🎵 ${P.notes.length} notes`):pill('bad','⚠ '+esc(P.msg));
  const ly=KK.lyrBusy?pill('wait','⏳ Finding lyrics'):!L?'':L.none?pill('bad',L.err?'⚠ Lyrics site offline':'No lyrics found'):kkTimed()?pill('ok','📝 Timed lyrics'):pill('ok',L.timingMismatch?'Lyrics · timing differs for this recording':'📝 Lyrics (not timed)');
  const tr=!L||L.none||!KK.trOn?'':KK.trBusy?pill('wait','⏳ Translating'):KK.tr?.err?pill('bad','🌐 Could not translate'):'';
  const romaji=L?.romajiJob?'':L?.romajiPending?pill('wait','Reading romaji…'):
    L?.romajiFailed?pill('bad',Object.keys(L.romaji||{}).length?'Partial romaji':'Romaji unavailable'):L?.romaji?pill('ok','Romaji'):'';
  return `${mel}${ly}${romaji}${tr}`;
}
const kkClock=s=>Math.floor(Math.max(0,s)/60)+':'+String(Math.floor(Math.max(0,s)%60)).padStart(2,'0'); // 83 seconds is 1:23
function kkTimingControl(dis){
  const lines=KK.run?.video?(KK.lyr?.referenceLines||kkTimedLines()||[]):[];
  const syncLine=lines.some(line=>line.text)?`<div class="kk-off-actions">
    <label>Line to sync <select id="kk-sync-line" style="max-width:min(100%,20rem)"${dis}>${lines.map((line,i)=>line.text?`<option value="${i}">${kkClock(line.t)} · ${esc(kkDisplayLyric(line.text))}</option>`:'').join('')}</select></label>
    <button type="button" class="chip" data-arc="kk-sync-now"${dis}>Sync line to playback</button>
  </div>`:'';

  return `<div class="kk-off" role="group" aria-label="Lyrics timing">
    <div class="kk-off-head"><span class="mut">Lyrics offset</span><b id="kk-offv">${KK.lyrOff>0?'+':''}${KK.lyrOff.toFixed(1)}s</b></div>
    <div class="kk-off-steps">
      <button type="button" class="chip" data-arc="kk-off" data-v="-2" aria-label="Show lyrics 2 seconds later"${dis}>−2s</button>
      <button type="button" class="chip" data-arc="kk-off" data-v="-0.5" aria-label="Show lyrics half a second later"${dis}>Later</button>
      <button type="button" class="chip" data-arc="kk-off" data-v="0.5" aria-label="Show lyrics half a second sooner"${dis}>Earlier</button>
      <button type="button" class="chip" data-arc="kk-off" data-v="2" aria-label="Show lyrics 2 seconds sooner"${dis}>+2s</button>
    </div>
    <div class="kk-off-actions">
      <button type="button" class="chip" data-arc="kk-off" data-v="reset" title="Remove your adjustment and restore the original lyric timing"${dis}>Clear timing adjustment</button>
      <button type="button" class="chip" data-arc="kk-fsize" data-v="-0.15" title="Smaller lyrics"${dis}>A−</button>
      <button type="button" class="chip" data-arc="kk-fsize" data-v="0.15" title="Bigger lyrics"${dis}>A+</button>
    </div>
    ${syncLine}
  </div>`;
}
function kkUseLyrics(text){
  const lyrics=kkParseLyrics(text,'you',0);
  if(!lyrics.plain.length){KK.msg='No lyric lines found. Choose an LRC or text file, or paste the lyrics.';return kkRefresh()}
  KK.lyr?.romajiJob?.stop('cancelled');
  kkLyricLookup++;KK.lyrBusy=false;KK.trBusy=false;KK.lyr=lyrics;KK.tr=null;KK.lyrOff=0;KK.msg='';
  kkAlign();kkReadRomaji(lyrics);kkTranslate();kkRefresh();
}
function kkTrackTools(dis){
  const L=KK.lyr;
  return `${L&&!L.none?`<button class="chip${KK.trOn?' on':''}" aria-pressed="${KK.trOn}" data-arc="kk-tr"${dis}>${KK.trOn?'Translation on':'Show translation'}</button>`:''}`;
}
function kkRomajiPanel(dis='',live=false){
  const L=KK.lyr,job=L?.romajiJob;
  if(job)return `<div class="kk-romaji-progress"><div><strong>Generating romaji</strong><span class="mut" id="kk-romaji-clock">${kkRomajiClock(job)}</span></div>
    <progress id="kk-romaji-progress" aria-label="Romaji lines generated" max="${job.total}" value="${job.converted}"></progress>
    <div><span id="kk-romaji-count" class="mut" role="status">${job.converted} of ${job.total} lines ready</span>
      <button class="chip" data-arc="kk-romaji-cancel">Cancel</button></div></div>`;
  if(live||!L?.romajiFailed)return '';
  return `<div class="kk-romaji-actions"><button class="chip" data-arc="kk-romaji-retry"${dis||(L.romajiPending?' disabled':'')}>Retry romaji</button>${SAMPLE?`<button class="chip" data-arc="kk-romaji-ai"${dis||(L.romajiPending?' disabled':'')}>Use AI for romaji</button>`:'<small class="mut">Connect an AI provider in Settings to use AI for romaji.</small>'}</div>
    ${L.romajiError?`<p class="mut kk-romaji-error" role="status">${esc(L.romajiError)}</p>`:''}`;
}
function kkUpdateRomajiPanel(){
  const panel=document.getElementById('kk-romaji-panel');
  if(!panel)return;
  const job=KK.lyr?.romajiJob,bar=panel.querySelector('progress');
  if(job&&bar){
    if(bar.value!==job.converted){
      bar.value=job.converted;
      panel.querySelector('#kk-romaji-count').textContent=`${job.converted} of ${job.total} lines ready`;
    }
    return;
  }
  const content=kkRomajiPanel(KK.starting?' disabled':'',!!KK.run);
  if(panel.innerHTML!==content)panel.innerHTML=content;
}
/* Seasons in reading order: Season 1, 2, 3, then the final one, then films and extras as found. */
function kkSeasonOrder(){
  const rank=name=>{const n=/season\s*(\d+)|(\d+)(?:st|nd|rd|th)\s+season/i.exec(name);return /final/i.test(name)?50+(+(/part\s*(\d+)/i.exec(name)?.[1]||0)):n?+(n[1]||n[2]):99};
  return KK.anime.map((a,i)=>i).sort((a,b)=>rank(KK.anime[a].name)-rank(KK.anime[b].name)||a-b);
}
const kkAllSeasons=()=>!!KK.allSeasons&&!KK.readyOnly&&KK.anime?.length>1;
function kkSeasonButtons(dis){
  const base=KK.anime.find(a=>/ · Season 1$/.test(a.name))?.name.replace(/ · Season 1$/,'')||'',all=kkAllSeasons();
  const label=name=>base&&name.toLowerCase().startsWith(base.toLowerCase())?name.slice(base.length).replace(/^[\s·:–-]+/,'')||name:name;
  const chip=(v,text,on)=>`<button type="button" class="chip${on?' on':''}" data-arc="kk-season" data-v="${v}" aria-pressed="${on}"${dis}>${esc(text)}</button>`;
  return `<div class="kk-seasons" role="group" aria-label="Season or title">${KK.readyOnly?'':chip('all','All',all)}${kkSeasonOrder().map(i=>chip(i,label(KK.anime[i].name),!all&&i===KK.season)).join('')}</div>`;
}
function kkThemeRows(season,dis,seasonIndex=KK.season){
  return kkVisibleThemes(season).map(({th,ti})=>{const key=kkThemeKey(season,th);
    return kkCard({song:{key,title:th.title,artist:th.artist,art:season.art},act:'kk-theme',v:seasonIndex+':'+ti,tag:th.label,on:KK.track?.key===key},dis)}).join('');
}
function kkDuoResult(r){
  const [a,b]=r.players,show=(p,i)=>`<strong class="kk-p${i+1}">Player ${i+1}: ${p==null?'no score':p+'%'}</strong>`;
  return show(a,0)+' · '+show(b,1)+(a==null||b==null?'':a===b?' · Tie!':` · Player ${a>b?1:2} wins!`);
}
/* Song details only show when they are needed: an own file or pasted link, no full recording, or a lyrics fix from the More menu. */
const kkNeedsDetails=t=>!!t&&(!!t.file||!['theme','preview','youtube'].includes(t.kind)||String(t.key).startsWith('yt:')||!!t.fullUnavailable||KK.details===t.key);
function kkHTML(){
  const R=KK.run,busy=!!(R||KK.starting),dis=busy?' disabled':'',r=KK.result,t=KK.track,L=KK.lyr,full=['youtube','video'].includes(t?.kind);
  const playlist=kkPlaylist(),next=kkNextTrack(playlist);
  const skip=next?`<button class="chip" data-arc="kk-next">Skip next · ${esc(next.title)}</button>`:'';
  if(r?.complete&&!R&&!KK.starting)return `<section class="kk-card kk-complete" aria-labelledby="kk-complete-title">
    <p class="mut">Song complete</p><h3 id="kk-complete-title">${esc(r.title)}</h3>
    <p role="status">${r.players?.some(p=>p!=null)?kkDuoResult(r):r.pct==null?'No pitch score. Turn on Pitch Match and sing into your mic when you retry.':`<strong>${r.pct}%</strong> · ${r.metric}${r.best&&r.pct?' · New best':''}`}</p>
    <div class="kk-video-actions"><button class="btn" data-arc="kk-retry">Retry song</button>${kkNextControl()}<button class="chip" data-arc="kk-songs">Back to songs</button></div>
  </section>`;
  if(KK.tab==='list'&&!R)return kkListPage(dis);
  const chips=(act,cur,items,label)=>`<div class="aq-levels" role="group"${label?` aria-label="${label}"`:''}>${items.map(([k,l])=>`<button class="chip${String(k)===String(cur)?' on':''}" aria-pressed="${String(k)===String(cur)}" data-arc="${act}" data-v="${k}"${dis}>${l}</button>`).join('')}</div>`;
  const row=(x,attrs,sel)=>`<li><button ${attrs} class="${sel?'on':''}"${dis}>${x.art?`<img src="${esc(x.art)}" alt="" width="44" height="44" loading="lazy">`:'<span class="kk-noart">🎵</span>'}<span class="kk-rt"><b>${esc(x.title)}</b><small>${esc(x.artist)}</small>${kkRomajiReady(x.key)?'<small class="kk-ready">Timed romaji</small>':''}</span>${sel?'<span class="kk-sel">✓</span>':''}</button></li>`;
  const season=KK.anime?.[KK.season];
  const an=season?`<div class="kk-anime">
      ${KK.anime.length>1?`${kkSeasonButtons(dis)}`:`<div class="kk-ahead"><b>${esc(season.name)}</b></div>`}
      ${kkAllSeasons()?kkSeasonOrder().map(i=>{const rows=kkThemeRows(KK.anime[i],dis,i);return rows?`<h3 class="kk-season-name">${esc(KK.anime[i].name)}</h3><ul class="kk-tiles kk-wrap">${rows}</ul>`:''}).join(''):`<ul class="kk-tiles kk-wrap">${kkThemeRows(season,dis)}</ul>`}</div>`:'';
  let pick=`<section class="kk-card kk-find">
      <div class="kk-searchrow"><input id="kk-q" type="search" maxlength="2048" placeholder="${innerWidth<=600?'Song name or link':'Search song or YouTube URL'}" value="${esc(KK.q)}" aria-label="Search for an anime or song, or paste a YouTube link"${dis}><button class="btn" data-arc="kk-search"${dis||(KK.searching?' disabled':'')}>${KK.searching?'…':kkSearchVideoId(KK.q.trim())?'Use video':'Search'}</button></div>
      ${kkRandomView(dis)}
      ${KK.readyOnly?`<p class="mut kk-note" id="kk-ready-status" role="status">${kkReadyStatus(season)}</p>`:''}
      ${KK.searching?'<p class="mut kk-note">⏳ Searching…</p>':''}
      ${an}
      ${(!KK.readyOnly||!season)&&KK.results?.length?`<details class="kk-more" ${season?.themes?.length?'':'open'}><summary>${season?`More songs (${kkVisibleResults().length})`:`Songs (${kkVisibleResults().length})`}</summary><ul class="kk-tiles kk-wrap">${kkVisibleResults().map(({track,index})=>kkCard({song:track,act:'kk-pick',v:index,on:t?.key===track.key},dis)).join('')}</ul></details>`:''}
      ${!t&&!KK.searching&&KK.results&&KK.q.trim()&&!kkSearchVideoId(KK.q.trim())?`<p class="mut kk-note">Not here? <a href="https://www.youtube.com/results?search_query=${encodeURIComponent(KK.q.trim())}" target="_blank" rel="noopener noreferrer">Find it on YouTube ↗</a> and paste the link above.</p>`:''}</section>
      <input id="kk-video-file" type="file" accept=".mp3,.m4a,.aac,.wav,.ogg,.opus,.flac,.mp4,.webm,audio/*,video/mp4,video/webm" hidden${dis}>`;
  if(t&&!kkNeedsDetails(t)&&(KK.starting||t.previewPending))pick+=`<p class="kk-finding" role="status">Finding ${esc(t.title)}…</p>`;
  if(kkNeedsDetails(t)){
    const theme=t.kind==='theme';
    const mediaDisabled=dis||(t.previewPending?' disabled':'');
    const videoActions=`<div class="kk-video-actions">
      ${t.key?`<button class="chip" data-arc="kk-queue-add"${playlist.some(track=>track.key===t.key)?' disabled':dis}>${playlist.some(track=>track.key===t.key)?'In playlist':'Add to playlist'}</button>`:''}
      ${theme?`<button class="btn" data-arc="kk-theme-play"${mediaDisabled}>${t.previewPending?'Finding song…':`${ic('play')}Start`}</button>`:full||t.kind==='chart'?`<button class="btn" data-arc="kk-start"${dis}>${ic('play')}Start</button>`:''}
      ${t.kind==='preview'?`<button class="btn" data-arc="kk-start"${dis}>${ic('play')}Start</button>`:''}</div>
      <p id="kk-preview-status" class="mut kk-media-note" role="status" hidden></p>
      ${t.youtubeMessage?`<p class="mut kk-media-note" role="status">${esc(t.youtubeMessage)} <a href="https://www.youtube.com/results?search_query=${encodeURIComponent([t.title,t.artist].filter(Boolean).join(' '))}" target="_blank" rel="noopener noreferrer">Search YouTube ↗</a></p>`:''}
      ${t.fullUnavailable?`<section class="kk-source-recovery">
        <b>Choose a full recording</b>
        <p class="mut">Use the official video link, or select a full audio or video file you have.</p>
        <form id="kk-source-link"><input type="text" inputmode="url" autocomplete="url" required aria-label="YouTube video link" placeholder="Paste a YouTube video link"><button class="chip" type="submit">Play video</button></form>
        <div class="row"><a class="chip" href="https://www.youtube.com/results?search_query=${encodeURIComponent([t.title,t.artist,'official video'].filter(Boolean).join(' '))}" target="_blank" rel="noopener noreferrer">Find official video ↗</a><button class="chip" type="button" data-arc="kk-video-file" data-v="selected">Choose file</button></div>
      </section>`:''}
      ${t.previewMessage?`<p class="mut kk-media-note" role="status">${esc(t.previewMessage)}</p>`:''}`;
    pick+=`<section class="kk-card kk-track"><div class="kk-thead">${t.art?`<img src="${esc(t.art)}" alt="" width="72" height="72">`:'<span class="kk-noart" aria-hidden="true">🎵</span>'}<div class="kk-tmeta"><b>${esc(t.title||'YouTube video')}</b><small>${esc([t.artist,t.note].filter(Boolean).join(' · '))}</small></div></div><div class="kk-track-controls">${videoActions}<div class="kk-tools">${kkTrackTools(dis)}</div></div><div class="kk-pills" role="status">${kkTrackPills()}</div><div id="kk-romaji-panel" class="kk-romaji-panel">${kkRomajiPanel(dis)}</div>
      <details class="kk-more"${L?.none&&!R?' open':''}><summary>Lyrics and timing</summary>
        <div class="kk-lyrfix"><label class="field">Song name<input id="kk-ttl" type="text" maxlength="120" value="${esc(KK.ttl)}"${dis}></label><label class="field">Singer<input id="kk-art" type="text" maxlength="80" value="${esc(KK.art)}"${dis}></label><button class="btn alt" data-arc="kk-lyrsearch"${dis}>Find lyrics</button></div>
        <label class="field" style="margin-top:10px">Or paste the lyrics<textarea id="kk-paste" maxlength="20000" placeholder="One line per row. Timed lines like [00:12.50] also work."${dis}>${esc(KK.paste)}</textarea></label><button class="btn alt" data-arc="kk-pasteuse"${dis} style="margin-top:8px">Use these lyrics</button>
        <button type="button" class="btn alt" data-arc="kk-lyrics-file"${dis}>Import LRC or TXT</button><input type="file" id="kk-lyrics-file" accept=".lrc,.txt,text/plain" hidden${dis}>
      </details></section>`;
  }
  if(R?.video)return `<section class="kk-stage kk-live kk-video-stage" aria-label="Singing"><div class="kk-live-head"><b>${esc(R.P.title)}</b></div>${t.kind==='chart'?(t.isVideo?'<div class="kk-video-frame"><video id="kk-local-video" playsinline></video>'+kkTvHTML(R,t)+'</div>':'<audio id="kk-clip" class="kk-clip" aria-label="UltraStar song"></audio>'+kkSoundOnly(R,t)):R.tvPreview?'<div class="kk-video-frame"><video id="kk-local-video" playsinline></video>'+kkTvHTML(R,t)+'</div><p class="mut kk-media-note">Opening or ending clip from <a href="https://animethemes.moe/" target="_blank" rel="noopener noreferrer">AnimeThemes</a></p>':t.isAudio?'<audio id="kk-clip" class="kk-clip" aria-label="Local song"></audio>'+kkSoundOnly(R,t):R.clip?`<p class="mut kk-media-note">${t.kind==='preview'?'Song preview':'Audio recording'}</p><audio id="kk-clip" class="kk-clip" aria-label="Song preview"></audio>${kkSoundOnly(R,t)}`:`<div class="kk-video-frame">${t.kind==='youtube'?'<div id="kk-youtube-video"></div><button type="button" class="kk-shield" data-arc="kk-play-toggle" aria-label="Pause or play"></button>':'<video id="kk-local-video" playsinline></video>'}${kkTvHTML(R,t)}</div>`}${t.kind!=='youtube'&&!R.previewSeconds?'<p class="mut kk-media-note" id="kk-media-loading" role="status">Loading recording…</p>':''}${t.kind==='youtube'?`<div class="kk-player-note"><span class="mut" id="kk-player-status" role="status">Loading YouTube…</span></div>`:''}${R.previewSeconds?`<p class="mut kk-media-note">${R.previewSeconds}-second preview</p>`:`<div class="kk-video-time"><input type="range" id="kk-video-progress" min="0" max="1" step="1" value="0" aria-label="Song position"><span class="mut" id="kk-video-elapsed">0:00</span></div>
    <div class="kk-video-tools">
      <div class="kk-transport">
        <button type="button" data-arc="kk-seek" data-v="-10" aria-label="Back 10 seconds" title="Back 10 seconds">${KK_ICON.back}</button>
        <button type="button" class="kk-main" id="kk-play-btn" data-arc="kk-play-toggle" aria-label="Pause" title="Pause">${KK_ICON.pause}</button>
        <button type="button" data-arc="kk-seek" data-v="10" aria-label="Forward 10 seconds" title="Forward 10 seconds">${KK_ICON.forward}</button>
        <button type="button" data-arc="kk-next-song" aria-label="Next song" title="Next song">${KK_ICON.next}</button>
        ${R.previewSeconds?'':kkFullButton()}
      </div>
      <button type="button" class="chip" data-arc="kk-voice" aria-pressed="false">Pitch Match</button>
      <button type="button" class="chip${t.sung?' on':''}" data-arc="kk-music-only" aria-pressed="${!!t.sung}" title="${t.sung?'Go back to the version with the singer':'Take the singer out and sing it yourself'}">Music only</button>
      ${kmButton()}
      <span class="mut" id="kk-voice-status" role="status"></span>
    </div>
    <div id="kk-video-lyrics">${kkLyricsView()}</div>
    <details class="kk-sing-options"><summary>Options</summary>
      <div class="kk-practice-bar">
        <div class="kk-practice-set">${kkNextFrom()}<button type="button" class="chip" data-arc="kk-restart">Restart song</button></div>
        <div class="kk-practice-set">
          ${R.previewSeconds?'':`<button class="chip${ls.get(KK_SKIP_INTRO_KEY,false)?' on':''}" data-arc="kk-skip-intro" aria-pressed="${!!ls.get(KK_SKIP_INTRO_KEY,false)}" title="Start two seconds before the first timed lyric">Skip intros</button>`}
          <button type="button" class="chip${KK.trOn?' on':''}" data-arc="kk-tr" aria-pressed="${KK.trOn}">${KK.trOn?'Translation: On':'Translation: Off'}</button>
          ${t.isAudio||R.clip&&!R.tvPreview?'':`<button class="chip" data-arc="kk-hide-video" aria-pressed="false">Hide video</button>`}
        </div>
        <div class="kk-practice-set"><span class="mut">Speed</span>${[0.75,0.85,1].map(sp=>`<button type="button" class="chip${(R.speed||1)===sp?' on':''}" data-arc="kk-speed" data-v="${sp}">${sp}×</button>`).join('')}</div>
        <div class="kk-practice-set">
          <button type="button" class="chip${R.loopA!=null?' on':''}" id="kk-loop-btn" data-arc="kk-loop">${R.loopA==null?'Set Loop A':R.loopB==null?`Set Loop B (${kkClock(R.loopA)})`:`Loop ${kkClock(R.loopA)}–${kkClock(R.loopB)} ✕`}</button>
          <button type="button" class="chip${R.octShift?' on':''}" id="kk-oct-btn" data-arc="kk-oct" title="Shift pitch guide octave for lower or higher voice">Range: ${R.octShift>0?'+1 oct':R.octShift<0?'-1 oct':'Normal'}</button>
        </div>
      </div>
    </details>
    <div id="kk-voice-panel" hidden>
      <div class="kk-match-head"><b>Pitch Match</b><span class="mut" id="kk-target-status" role="status"></span><button type="button" class="chip" id="kk-add-p2" data-a="km-pair-2">+ Add Player 2</button></div>
      ${[1,2].map(n=>`<div class="kk-singer kk-p${n}" id="kk-p${n}" role="group" aria-label="Player ${n}"${n===2?' hidden':''}>
        <div class="kk-singer-id"><b>Player ${n}</b><small data-k="state">Listening</small><span class="kk-level" aria-hidden="true"><i data-k="level"></i></span></div>
        <div class="kk-singer-note" data-k="note">–</div>
        <div class="kk-tuner"><div class="kk-tuner-lbl"><span>Too low</span><span>On pitch</span><span>Too high</span></div><div class="kk-tuner-track"><div class="kk-tuner-zone"></div><div class="kk-tuner-dot" data-k="dot"></div></div></div>
        <div class="kk-hud-acc" data-k="acc">–<small>accuracy</small></div>
      </div>`).join('')}
      <canvas id="kk-cv" class="kk-cv" role="img" aria-label="Song melody with each player's pitch line"></canvas>
    </div>`}${R.previewSeconds?'':`<div id="kk-romaji-panel" class="kk-romaji-panel">${kkRomajiPanel('',true)}</div>`}</section>`;
  if(R)return `<section class="kk-stage kk-live" aria-label="Singing">
    <div class="kk-live-head"><b>${esc(R.P.title)}</b>${skip}</div>
    <div id="kk-preview-lyrics">${kkLyricsView()}</div>
    <div id="kk-romaji-panel" class="kk-romaji-panel">${kkRomajiPanel('',true)}</div>
    <canvas id="kk-cv" class="kk-cv" role="img" aria-label="Pitch guide"></canvas>
    <div class="kk-progress" aria-hidden="true"><i id="kk-prog"></i></div>
    <div class="kk-row"><span id="kk-meter" class="kk-meter">Get ready</span>
      <span class="kk-stat"><small>You</small><b id="kk-you">–</b></span>
      <span class="kk-stat"><small>Target</small><b id="kk-target">–</b></span></div>
  </section>`;
  return `${pick}
    ${r?(r.coaching?`<div class="kk-report" role="status"><div class="kk-report-top"><span class="kk-report-stars" aria-label="${r.stars} of 3 stars">${'★'.repeat(r.stars)}${'☆'.repeat(3-r.stars)}</span><b>${r.pct}% on pitch · ${esc(r.title)}</b></div>${r.players?.some(p=>p!=null)?`<p>${kkDuoResult(r)}</p>`:''}<p class="kk-report-tip">${esc(r.tip)}</p></div>`:`<div class="kk-result" role="status"><b aria-label="${r.stars} of 3 stars">${'★'.repeat(r.stars)}${'☆'.repeat(3-r.stars)}</b> ${r.pct}% on pitch · ${esc(r.title)}${r.early?` (${r.notes} notes)`:''}${r.best&&r.pct?' · New best 🎉':''}</div>`):''}
    ${KK.msg?`<p class="mut" role="status">${esc(KK.msg)}</p>`:''}
    ${kkShelvesView(dis)}
    <details class="kk-help"${KK.chartLoad||KK.chartMessage?' open':''}><summary>How it works</summary><p class="mut">Turn on Pitch Match before singing to get a score at the end. Player 1 is the blue line and Player 2 is the purple line. Songs with a melody guide compare your voice with the target notes. Other songs measure how closely your voice holds a note. Microphone audio stays on this device.</p>${kkChartLibrary(dis)}</details>`;
}
app.addEventListener('input',e=>{
  if(VIEW!=='arcade'||ARC.game!=='karaoke')return;
  const id=e.target.id,key={'kk-q':'q','kk-ttl':'ttl','kk-art':'art','kk-paste':'paste'}[id];
  if(key)KK[key]=e.target.value;
  if(id==='kk-video-progress'){if(KK.run)KK.run.scrub=true;return}
  if(id==='kk-q'&&!KK.searching){
    if(!KK.q.trim()&&(KK.results||KK.anime)){KK.results=null;KK.anime=null;KK.season=0;KK.msg='';kkStopReadyScan();kkRefresh();document.getElementById('kk-q')?.focus();return}
    const button=app.querySelector('[data-arc="kk-search"]');
    if(button)button.textContent=kkSearchVideoId(KK.q.trim())?'Use video':'Search';
  }
});
app.addEventListener('keydown',e=>{
  if(VIEW==='arcade'&&ARC.game==='karaoke'&&e.key==='Enter'&&e.target.id==='kk-q'){e.preventDefault();kkSubmit()}
});
app.addEventListener('change',event=>{
  if(VIEW!=='arcade'||ARC.game!=='karaoke')return;
  if(event.target.id==='kk-next-mode'){ls.set(KK_NEXT_KEY,event.target.value);return}
  if(event.target.id==='kk-video-progress'){if(KK.run?.video){KK.run.scrub=false;kkSeek(KK.run,Number(event.target.value))}return}
  if(KK.run||KK.starting)return;
  if(event.target.id==='kk-rnd-type'){ls.set(KK_RND_KEY,event.target.value?[event.target.value]:[]);KK.rollMsg='';
    // Leave any search behind and show the chosen type's songs.
    kkStopReadyScan();Object.assign(KK,{readyOnly:false,q:'',results:null,anime:null,season:0,allSeasons:false,msg:''});
    kkRefresh();document.getElementById('kk-rnd-type')?.focus({preventScroll:true});return}
  if(event.target.id==='kk-chart-files'){
    const files=[...(event.target.files||[])];event.target.value='';
    if(files.length)kkImportChart(files);
    return;
  }
  if(event.target.id==='kk-lyrics-file'){
    const file=event.target.files?.[0],track=KK.track;
    event.target.value='';
    if(!file||!track)return;
    if(file.size>200000){KK.msg='Choose an LRC or TXT file under 200 KB.';return kkRefresh()}
    file.text().then(text=>{if(KK.track===track)kkUseLyrics(text)}).catch(()=>{
      if(KK.track===track){KK.msg='Could not open the lyrics file.';kkRefresh()}
    });
    return;
  }
  if(event.target.id!=='kk-video-file')return;
  const file=event.target.files?.[0];
  if(!file)return;
  const video=/\.(mp4|webm)$/i.test(file.name)||/^video\/(mp4|webm)$/.test(file.type);
  const audio=/\.(mp3|m4a|aac|wav|ogg|opus|flac)$/i.test(file.name)||file.type.startsWith('audio/');
  if(!audio&&!video){KK.msg='Choose a supported audio file or an MP4 or WebM video.';return kkRefresh()}
  const selected=event.target.dataset.useSelected==='true'?KK.track:null;
  kkChooseVideo({kind:'video',isAudio:audio&&!video,file,key:'local:'+file.name,
    title:selected?.title||file.name.replace(/\.[^.]+$/,''),artist:selected?.artist||'',anime:selected?.anime});

});
app.addEventListener('submit',event=>{
  if(event.target.id!=='kk-source-link')return;
  event.preventDefault();
  const track=KK.track,input=event.target.querySelector('input'),id=kkSearchVideoId(input.value.trim());
  if(!track||KK.run||KK.starting)return;
  if(!id){input.setCustomValidity('Paste a YouTube video link.');input.reportValidity();input.oninput=()=>input.setCustomValidity('');return}
  const full={...track,kind:'youtube',id,dur:0,fullUnavailable:false,fullCandidate:track};
  KK.track=full;void kkFindLyrics(full);void kkStartVideo(full);
});
