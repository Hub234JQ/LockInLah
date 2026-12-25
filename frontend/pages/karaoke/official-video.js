async function kkPlayTheme(track,previewSeconds=0){
  if(track?.kind!=='theme'||track.previewPending)return;
  kkStopSample();
  const official=kkKnownOfficialRecording(track);
  if(official&&!previewSeconds&&!track.videoFallbackTried){
    track.videoFallbackTried=true;
    const full=kkOfficialPlayback(track,official,{themeFallback:track});
    KK.track=full;void kkFindLyrics(full);
    return kkStartVideo(full);
  }
  if(track.tvClip&&!track.videoFailed&&document.createElement('video').canPlayType('video/webm'))return kkStartVideo(track,track.tvClip,true,previewSeconds);
  if(track.tvAudio&&!track.audioFailed)return kkStartVideo(track,track.tvAudio,false,previewSeconds);
  if(track.youtube&&!track.videoFallbackTried){
    track.videoFallbackTried=true;
    const full={...track,kind:'youtube',id:track.youtube,dur:0,themeFallback:track};
    KK.track=full;void kkFindLyrics(full);
    return kkStartVideo(full,'',false,previewSeconds);
  }
  if(!track.videoFallbackTried)return kkStartFullMatch(track);
  track.fullUnavailable=true;KK.msg=kkFullPlaybackMessage();
  kkRefresh();
}
function kkMountSample(){
  const status=document.getElementById('kk-preview-status'),button=app.querySelector('[data-arc="kk-preview"]'),sample=KK.sample;
  if(button)button.textContent=sample?.phase==='ready'?'Play preview':
    sample?.phase==='loading'?'Cancel preview':sample?.phase==='playing'?'Stop preview':`Preview ${KK_PREVIEW_SECONDS}s`;
  if(status){status.textContent=sample?.message||'';status.hidden=!sample?.message}
}
function kkStopSample(){
  const sample=KK.sample;
  if(!sample)return;
  KK.sample=null;
  clearTimeout(sample.timeout);cancelAnimationFrame(sample.frame);
  if(sample.audio){
    sample.audio.pause();sample.audio.removeAttribute('src');sample.audio.load();
  }
  if(sample.url)URL.revokeObjectURL(sample.url);
  kkMountSample();
}
async function kkSample(track){
  if(KK.sample?.phase==='ready')return KK.sample.play();
  if(KK.sample&&KK.sample.phase!=='error')return kkStopSample();
  kkStopSample();
  const sample=KK.sample={phase:'loading'};
  const active=()=>KK.sample===sample&&KK.track===track;
  const sources=[track.tvAudio,['preview','chart'].includes(track.kind)?track.src:'',track.preview,track.tvClip].filter(Boolean);
  if(track.file){sample.url=URL.createObjectURL(track.file);sources.unshift(sample.url)}
  kkMountSample();
  const audio=sample.audio=new Audio();
  audio.preload='auto';
  sample.play=async()=>{
    const source=audio.src;
    sample.phase='loading';kkMountSample();
    try{await audio.play()}
    catch(error){
      if(active()&&audio.src===source&&error.name==='NotAllowedError'){
        clearTimeout(sample.timeout);sample.phase='ready';kkMountSample();
      }
    }
  };
  let checkedApple=track.kind!=='theme'||!!track.preview,lookingUp=false;
  const next=async()=>{
    clearTimeout(sample.timeout);
    if(!active()||lookingUp)return;
    if(!sources.length&&!checkedApple){
      checkedApple=true;lookingUp=true;
      try{
        const url=await kkFindApplePreview(track);
        if(url){track.preview=url;sources.push(url)}
      }catch{}
      finally{lookingUp=false}
      if(!active())return;
    }
    const source=sources.shift();
    if(!source){
      audio.removeAttribute('src');sample.audio=null;sample.phase='error';
      sample.message='No playable audio preview was available for this recording.';kkMountSample();return;
    }
    audio.src=source;
    sample.timeout=setTimeout(next,6500);
    await sample.play();
  };
  const finish=()=>{if(active())kkStopSample()};
  const watch=()=>{
    if(!active()||audio.paused)return;
    if(audio.currentTime>=KK_PREVIEW_SECONDS)finish();
    else sample.frame=requestAnimationFrame(watch);
  };
  audio.addEventListener('error',next);
  audio.addEventListener('playing',()=>{
    clearTimeout(sample.timeout);
    if(!active())return;
    sample.phase='playing';kkMountSample();
    cancelAnimationFrame(sample.frame);sample.frame=requestAnimationFrame(watch);
  });
  audio.addEventListener('timeupdate',()=>{if(audio.currentTime>=KK_PREVIEW_SECONDS)finish()});
  audio.addEventListener('ended',finish);
  await next();
}
async function kkFindYouTube(track){
  if(!track||track.youtubePending||track.youtube)return;
  track.youtubePending=true;track.youtubeMessage='';kkRefresh();
  try{
    let ytId='',ytDur=0;
    const known=kkKnownOfficialRecording(track);
    if(known?.id){ytId=known.id;ytDur=known.duration||0}
    if(!ytId){
      const found=await kkSearchOfficialRecording(track).catch(()=>null);
      if(found?.id){ytId=found.id;ytDur=found.duration||0}
    }
    if(!ytId){
      ytId=await recordingYouTube(track,()=>KK.track===track).catch(()=>'')||'';
    }
    if(ytId){
      track.youtube=ytId;
      if(ytDur>50&&(!track.dur||Math.abs(track.dur-ytDur)>6)){
        track.dur=ytDur;
        if(KK.track===track&&!KK.lyrBusy)void kkFindLyrics(track);
      }
    }
  }catch{track.youtubeMessage='Could not find a full YouTube video right now. Try again.'}
  finally{
    if(!track.youtube&&!track.youtubeMessage)track.youtubeMessage='No full YouTube video found for this song.';
    track.youtubePending=false;
    if(KK.track===track)kkRefresh();
  }
}
async function recordingYouTube(track,isCurrent,excluded=new Set()){
  if(!track.artist)return;
  const escapeQuery=value=>value.replace(/["\\]/g,' ');
  const credits=track.artist.split(/\s*(?:&|,|\band\s+|\bfeat\.?\s+|\bfeaturing\s+)\s*/i).filter(Boolean);
  const creditKeys=credits.map(kkArtistKey);
  if(kkSongName(kkClean(track.title))==='apt'&&creditKeys.length===2&&creditKeys.includes('rose')&&creditKeys.includes('brunomars')){
    return 'ekr2nIex040'; // Official ROSÉ video, from the song's published music video link.
  }
  const official=kkKnownOfficialRecording(track);
  if(official&&!excluded.has(official.id))return official.id;
  if(kkSongName(kkClean(track.title))==='riskitall'&&creditKeys.length===1&&creditKeys[0]==='brunomars')return 'lY5V4hSLWY8'; // Artist's official video.
  const artist=credits[0].replace(/([a-z])([0-9])/ig,'$1 $2');
  const key=value=>kkSongName(String(value||'').normalize('NFD').replace(/([a-z])\p{M}+/giu,'$1'));
  const titles=[track.title,track.native].filter(Boolean);
  if(key(track.artist)==='linkedhorizon'&&titles.some(title=>['jiyuunotsubasa','jiyunotsubasa','自由の翼'].includes(key(title)))){
    titles.push('Jiyū no Tsubasa','Wings of Freedom','自由の翼');
  }
  const keys=new Set(titles.map(key));
  const query='('+[...new Set(titles)].map(title=>'recording:"'+escapeQuery(title)+'"').join(' OR ')+') AND artist:"'+escapeQuery(artist)+'"';
  const get=async path=>{
    const response=await fetch('https://musicbrainz.org/ws/2/'+path,{credentials:'omit',signal:AbortSignal.timeout(6000)});
    if(!response.ok)throw new Error('MusicBrainz unavailable');
    return response.json();
  };
  const result=await get('recording?'+new URLSearchParams({query,fmt:'json',limit:'12'}));
  const matches=(result.recordings||[]).filter(item=>keys.has(key(item.title))&&
    credits.every(artist=>item['artist-credit']?.some(credit=>kkVideoArtistMatches(artist,credit.name)))&&/^[a-f0-9-]{36}$/i.test(item.id));
  for(const recording of matches.slice(0,2)){
    await new Promise(resolve=>setTimeout(resolve,1050));
    if(!isCurrent())return '';
    const details=await get('recording/'+recording.id+'?inc=url-rels&fmt=json');
    const id=(details.relations||[]).map(link=>youtubeId(link.url?.resource||'')).find(id=>id&&!excluded.has(id));
    if(id)return id;
  }
  return '';
}
function kkSearchRecordingMatch(track,video){
  if(!/^[\w-]{11}$/.test(video?.id)||typeof video.ch!=='string'||typeof video.title!=='string')return null;
  const channel=video.ch.replace(/\s*(?:[-–]\s*topic|official(?:\s+youtube)?(?:\s+channel)?)$/i,'').trim();
  if(!kkVideoArtistMatches(track.artist,channel))return null;
  if(/\b(?:cover|reaction|karaoke|instrumental|sped up|slowed|remix|live|teaser|preview|shorts?)\b/i.test(video.title))return null;
  const version=value=>value.match(/\b(english|movie|original|tv|acoustic)\s*(?:ver(?:sion)?\b|size\b|edit\b)/i)?.[1].toLowerCase()||'';
  if(version(track.title)!==version(video.title))return null;
  const titled=(video.title.match(/[「『]([^」』]+)[」』]/)?.[1]||
    kkYouTubeSong({title:video.title,author:channel}).title);
  const expected=[track.title,track.native].filter(Boolean).map(title=>kkSongName(kkClean(title)));
  if(!expected.includes(kkSongName(kkClean(titled))))return null;
  const duration=awSecs(video.len);
  if(duration<60||duration>900||track.dur>60&&Math.abs(track.dur-duration)>Math.max(15,track.dur*.08))return null;
  return {id:video.id,duration};
}
const kkCredits=artist=>String(artist||'').replace(/[(（][^)）]*[)）]/g,' ').split(/\s*(?:[&＆,，、《》\/／×]|\bfeat\.?\s|\band\s|\bwith\s)\s*/i).map(kkArtistKey).filter(name=>name.length>1);
const kkShortTitle=title=>String(title||'').replace(/[(（\[【『〜~].*$/,'').replace(/\s*[-–]\s.*$/,'').trim()||String(title||'');
const KK_NOT_SONG=/\b(?:cover(?:ed)?|reaction|karaoke|instrumental|sped up|slowed|nightcore|remix|live|teaser|trailer|preview|tutorial|lesson|piano|guitar|dance practice|behind|making|1\s*hour|10\s*hours?|loop|shorts?|review|8d|mashup|fancam|stage)\b|カラオケ|歌ってみた|弾いてみた|翻唱|伴奏|試聴|ティザー|現場|现场|초단|직캠/i;
/* Traditional and simplified Chinese titles differ in some characters, so compare how many they share. */
const kkHanAlike=(a,b)=>/\p{Script=Han}/u.test(a)&&[...a].filter(char=>b.includes(char)).length>=[...a].length*.5;
/* Choose the full recording of a song from search results by its title, singer and length. */
function kkPickRecording(track,videos,excluded){
  const full=[track.title,track.native].filter(Boolean),names=[...new Set(full.flatMap(title=>[kkSongName(kkClean(title)),kkSongName(kkShortTitle(title))]))].filter(Boolean),credits=kkCredits(track.artist);
  let best=null;
  videos.forEach((video,order)=>{
    const id=video?.id,text=String(video?.title||''),channel=String(video?.ch||''),length=awSecs(video?.len);
    if(!/^[\w-]{11}$/.test(id||'')||excluded?.has(id)||length<55||length>900)return;
    const odd=text.match(KK_NOT_SONG)?.[0];
    if(odd&&!full.some(title=>title.toLowerCase().includes(odd.toLowerCase())))return;
    const name=kkSongName(text),by=kkArtistKey(channel)+' '+kkArtistKey(text),off=Math.abs(length-track.dur);
    const exact=names.includes(kkSongName(kkClean(kkYouTubeSong({title:text,author:channel}).title)))||names.includes(kkSongName(kkClean(text)));
    const titled=exact||names.some(title=>(title.length>3||title.length>1&&/[^\x00-\x7f]/.test(title))&&name.includes(title));
    const sung=credits.some(credit=>by.includes(credit)),fits=length>track.dur*.75&&length<track.dur*1.7+20;
    if(!(titled&&sung&&fits||titled&&off<=3||sung&&off<=2&&names.some(title=>kkHanAlike(title,name))))return;
    const score=(titled?4:0)+(exact?2:0)+(sung?4:0)+(off<=3?4:off<=12?2:0)+(/topic$/i.test(channel)?1:0)-order*.05;
    if(!best||score>best.score)best={id,duration:length,score};
  });
  return best;
}
async function kkSearchVideos(query){
  const response=await fetch(mgProxy()+'/?yt='+encodeURIComponent(query),{credentials:'omit',signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw new Error('search');
  const videos=await response.json();
  return Array.isArray(videos)?videos:[];
}
/* Some videos may only be watched on YouTube itself; those cannot play here. */
async function kkCanEmbed(id){
  try{return ![400,401,403,404].includes((await fetch('https://www.youtube.com/oembed?'+new URLSearchParams({format:'json',url:'https://www.youtube.com/watch?v='+id}),{credentials:'omit',signal:AbortSignal.timeout(5000)})).status)}catch{return true}
}
/* Full recording of a song whose length is known. Tries simpler searches when the first finds nothing. */
async function kkFindRecording(track,excluded){
  const skip=new Set(excluded),artist=String(track.artist||'').replace(/[(（][^)）]*[)）]/g,' ').split(/\s*[&＆,，、《]\s*/)[0].trim(),short=kkShortTitle(kkClean(track.title));
  for(const query of new Set([[track.artist,kkClean(track.title)].filter(Boolean).join(' ')+' official audio',artist+' '+short,short+' '+artist+' topic',short])){
    const videos=await kkSearchVideos(query);
    for(let i=0;i<3;i++){
      const found=kkPickRecording(track,videos,skip);
      if(!found)break;
      if(await kkCanEmbed(found.id))return found;
      skip.add(found.id);
    }
  }
  return null;
}
async function kkSearchOfficialRecording(track,excluded){
  const proxy=mgProxy();
  if(!proxy||!(track.title||track.native))return null;
  if(track.dur>50&&track.artist)return kkFindRecording(track,excluded);
  const qBase=[track.artist||'',kkClean(track.native||track.title)].filter(Boolean).join(' ');
  const query=qBase+' official audio';
  const response=await fetch(proxy+'/?yt='+encodeURIComponent(query),{signal:AbortSignal.timeout(6500)});
  if(!response.ok)return null;
  const videos=await response.json();
  if(!Array.isArray(videos))return null;
  const strict=videos.map(video=>kkSearchRecordingMatch(track,video)).find(match=>match&&!excluded?.has(match.id));
  if(strict)return strict;
  /* Relaxed match for label channels (Netflix, VEVO, Lakeshore Records, Topic, etc.) */
  const expTitle=kkSongName(kkClean(track.native||track.title));
  for(const video of videos){
    if(!/^[\w-]{11}$/.test(video?.id)||excluded?.has(video.id))continue;
    if(/\b(?:reaction|tutorial|lesson|piano|guitar|1\s*hour|10\s*hours?|shorts?|podcast|review)\b/i.test(video.title||''))continue;
    const vTitle=kkSongName(kkClean(video.title||''));
    if(!vTitle||!(vTitle.includes(expTitle)||expTitle.includes(vTitle)))continue;
    const duration=awSecs(video.len);
    if(duration&&((duration<55)||duration>900))continue;
    return {id:video.id,duration:duration||0};
  }
  return null;
}
function kkYouTubeSong(data){
  const title=data.title.trim();
  const owner=(data.author||'').replace(/\s*(?:[-–]\s*topic|official(?:\s+channel)?)$/i,'').trim();
  const quoted=title.match(/['"“‘]([^'"”’]+)['"”’]\s*(?:\(?(?:official|music|video|m\/?v|mv|lyrics?|audio|performance).*)?$/i);
  const parts=title.split(/\s+[-–—]\s+/,2);
  if(quoted){
    const credit=title.slice(0,quoted.index).replace(/[-–—\s]+$/,'').trim();
    return {title:quoted[1],artist:credit||owner};
  }
  if(parts.length===2)return {title:kkClean(parts[1]),artist:kkClean(parts[0])};
  return {title:kkClean(title),artist:owner};
}
function kkYouTubeStatus(run,message){
  const status=document.getElementById('kk-player-status');
  if(KK.run===run&&status&&status.textContent!==message)status.textContent=message;
}
const kkSongName=text=>String(text||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const kkArtistKey=text=>kkSongName(String(text||'').normalize('NFD').replace(/([a-z])\p{M}+/giu,'$1'));
const KK_KITADANI_NAMES=['hiroshikitadani','kitadanihiroshi','きただにひろし','キタダニヒロシ'];
function kkVideoArtistMatches(expected,actual){
  const artist=kkArtistKey(actual);
  return !!artist&&expected.split(/[()[\]／/]/).some(name=>{
    const credit=kkArtistKey(name);
    return credit.length>1&&(artist===credit||artist.split('feat')[0]===credit||KK_KITADANI_NAMES.includes(credit)&&KK_KITADANI_NAMES.includes(artist));
  });
}
const KK_PREVIEW_SECONDS=5;
function kkFullPlaybackMessage(){
  return navigator.onLine?'The full recording could not play. Try again or choose another recording.':'You’re offline. Reconnect and try the full recording again.';
}
async function kkStartVideo(track,clip='',tvPreview=false,previewSeconds=0,enableVoice=false){
  kkStopSample();
  if(!previewSeconds)kkAddRecent(track);
  const run={video:true,clip:!!clip,tvPreview,previewSeconds,guideClip:!!(clip&&(track.checkedGuide?.source===clip||clip===track.tvAudio||track.kind==='preview')),P:{title:track.title||'Full song'},lk:'',lyricsRendered:null,speed:1,loopA:null,loopB:null,octShift:0};
  KK.lyrOff=kkSavedOffset(track);
  KK.run=run;KK.msg='';arcPage();window.scrollTo(0,0);
  const fail=()=>{
    if(KK.run!==run)return;
    kkStop();
    if(track.sung){KK.track=track.sung;KK.msg='The karaoke version could not play here, so this is the normal one.';void kkFindLyrics(KK.track);kkRefresh();return}
    if(tvPreview||clip&&clip===track.tvAudio){
      if(tvPreview)track.videoFailed=true;
      else track.audioFailed=true;
      return kkPlayTheme(track,previewSeconds);
    }
    if(track.themeFallback){
      KK.track=track.themeFallback;
      return kkPlayTheme(KK.track,previewSeconds);
    }
    if(track.fullCandidate){
      const candidate=track.fullCandidate;
      if(track.attemptedRecordings){
        if(candidate.youtube===track.id)delete candidate.youtube;
        if(candidate.officialRecording?.id===track.id)delete candidate.officialRecording;
        if(track.attemptedRecordings.size<3){
          KK.track=candidate;
          return kkStartFullMatch(candidate,track.attemptedRecordings);
        }
      }
      candidate.fullUnavailable=true;
      KK.track=track.fullCandidate;KK.track.fullUnavailable=true;void kkFindLyrics(KK.track);
      KK.msg='No playable full recording was found for this song.';kkRefresh();return;
    }
    if(clip)track.preview='';
    KK.msg=track.kind==='chart'?'Could not play the audio or video for this chart.':clip?'Could not play the preview. Try the full video or upload a file.':track.kind==='youtube'?'This video could not play here. Try a YouTube video with embedding enabled or choose a video file.':'Your browser could not play this file. Try MP3 or WAV for audio, or MP4 or WebM for video.';
    kkRefresh();
  };
  const finish=()=>{
    if(KK.run!==run)return;
    const voice=run.videoVoice;
    if(!previewSeconds){
      const guided=voice?.guideTotal>=12;
      const samples=guided?voice.guideTotal:voice?.intonationTotal||0;
      const hits=guided?voice.guideHits:voice?.intonationHits;
      KK.result={complete:true,title:run.P.title,pct:samples>=12?Math.round((hits||0)*100/samples):null,
        metric:guided?'Melody pitch accuracy':'Pitch stability',
        players:voice?.p2?kkSingers(voice).map(kkSingerScore):null,
        retry:()=>kkStartVideo(track,clip,tvPreview,0,!!voice)};
    }
    kkStop();kkRefresh();
    app.querySelector(previewSeconds?'[data-arc="kk-preview"]':'[data-arc="kk-retry"]')?.focus();
  };
  if(clip||track.kind==='video'||track.kind==='chart'){
    const media=app.querySelector(track.kind==='chart'?(track.isVideo?'#kk-local-video':'#kk-clip'):track.isAudio||clip&&!tvPreview?'#kk-clip':'#kk-local-video');
    run.element=media;
    if(!clip)run.url=URL.createObjectURL(track.file);
    media.preload='auto';
    const status=document.getElementById('kk-media-loading');
    const showStatus=message=>{
      if(status){status.hidden=!message;status.textContent=message}
    };
    const waitForMedia=message=>{
      if(KK.run!==run||run.readyTimer)return;
      showStatus(message);
      run.readyTimer=setTimeout(fail,10000);
    };
    const clearMediaWait=()=>{
      clearTimeout(run.readyTimer);run.readyTimer=null;
    };
    media.addEventListener('play',()=>{kkPlayIcon(true);waitForMedia('Loading recording…')});
    media.addEventListener('waiting',()=>{run.buffering=true;waitForMedia('Buffering recording…')});
    media.addEventListener('playing',()=>{run.buffering=false;clearMediaWait();showStatus('')});
    media.addEventListener('pause',()=>{kkPlayIcon(false);clearMediaWait()});
    media.addEventListener('timeupdate',()=>{
      if(media.currentTime>0&&media.readyState>=HTMLMediaElement.HAVE_FUTURE_DATA){
        clearMediaWait();showStatus('');
      }
    });
    waitForMedia('Loading recording…');
    media.addEventListener('ended',finish,{once:true});
    if(!previewSeconds)media.addEventListener('loadedmetadata',()=>{
      if(KK.run!==run)return;
      if(!Number.isFinite(media.duration)||media.duration<=0)return;
      track.dur=media.duration;
      if(!KK.lyrBusy&&(!KK.lyr||KK.lyr.none||(KK.lyr?.source==='LRCLIB'&&Math.abs((KK.lyr.dur||0)-media.duration)>4)))void kkFindLyrics(track);
    },{once:true});
    if(previewSeconds)media.addEventListener('timeupdate',()=>{
      if(media.currentTime>=previewSeconds)finish();
    });
    media.crossOrigin='anonymous';
    media.addEventListener('error',()=>{
      if(media.crossOrigin){media.removeAttribute('crossorigin');media.src=safeMediaUrl(clip||run.url);return}
      fail();
    });
    media.src=safeMediaUrl(clip||run.url);
    run.playMedia=()=>media.play().catch(error=>{
      if(KK.run!==run||error.name==='AbortError')return;
      if(error.name==='NotAllowedError'){
        clearMediaWait();showStatus('Press Pause / play to start playback.');
      }else fail();
    });
    void run.playMedia();
  }else{
    const waitForYouTube=()=>{
      clearTimeout(run.readyTimer);
      run.readyTimer=setTimeout(()=>{
        if(KK.run!==run)return;
        // An ad before the song reports "buffering" while its time moves. Let it finish instead of giving up on the song.
        const state=run.player?.getPlayerState?.(),at=run.player?.getCurrentTime?.()||0;
        if(at!==(run.waitAt||0)){run.waitAt=at;kkYouTubeStatus(run,'Ad playing. Your song starts after it.');waitForYouTube();return}
        // Phones can block a video from starting by itself; a tap on the video starts it.
        if([-1,2,5].includes(state)){kkPlayIcon(false);kkYouTubeStatus(run,'Tap the video to start.');return}
        if(track.fullCandidate||track.themeFallback)fail();
        else kkYouTubeStatus(run,'The video is taking longer to load. Try Pause / play or open it on YouTube.');
      },12000);
    };
    run.waitForYouTube=waitForYouTube;
    // Until the song itself plays, taps go to the video (Play, Skip ad) and the lyrics wait.
    const hold=on=>{
      run.hold=on;clearTimeout(run.openTimer);
      const frame=app.querySelector('.kk-video-frame');
      if(!on)frame?.classList.remove('kk-open');
      else run.openTimer=setTimeout(()=>{if(KK.run===run&&run.hold)frame?.classList.add('kk-open')},run.started?1500:0);
    };
    hold(true);
    const setVideoSong=target=>{
      if(track.title){
        const duration=target.getDuration?.()||0;
        if(duration&&duration!==track.dur&&(!track.officialDuration||Math.abs(duration-track.officialDuration)<=4)){
          track.dur=duration;
          if(KK.lyr?.source==='LRCLIB'&&Math.abs(KK.lyr.dur-duration)>2)kkFindLyrics(track);
        }
        return;
      }
      const data=target.getVideoData?.();
      if(!data?.title)return;
      const song=kkYouTubeSong(data);
      track.title=song.title;track.artist=song.artist;track.dur=target.getDuration?.()||0;
      KK.ttl=song.title;KK.art=song.artist;
      app.querySelector('.kk-live-head b').textContent=track.title;
      kkFindLyrics(track);
    };
    try{
      await loadYouTube();
      if(KK.run!==run)return;
      const iframe=youtubeFrame(track.id,previewSeconds,true);
      iframe.tabIndex=-1;
      app.querySelector('#kk-youtube-video').replaceChildren(iframe);
      waitForYouTube();
      run.player=new YT.Player(iframe,{events:{
        onReady:({target})=>{
          if(KK.run!==run)return;
          if(!track.officialDuration&&(track.fullCandidate||track.themeFallback)&&target.getDuration?.()>0&&
              (target.getDuration()<60||track.fullCandidate?.dur>0&&target.getDuration()<track.fullCandidate.dur*.9)){fail();return}
          setVideoSong(target);
          kkYouTubeStatus(run,'Starting video…');
          waitForYouTube();
          target.playVideo();
        },
        onStateChange:({target,data})=>{
          if(KK.run!==run||run.youtubeError)return;
          if(data>=0&&data<3)kkPlayIcon(data===1);
          if(data===1)run.started=true;
          if(data===3)hold(true);else if(data===1||data===2&&run.started)hold(false);
          if(data===1){
            clearTimeout(run.readyTimer);
            setVideoSong(target);
            kkYouTubeStatus(run,'');
          }else if(data===2){
            clearTimeout(run.readyTimer);
            kkYouTubeStatus(run,'');
          }else if(data===3){
            kkYouTubeStatus(run,'Buffering video…');
          }else if(data===0){
            clearTimeout(run.readyTimer);
            const duration=target.getDuration?.()||0,position=target.getCurrentTime?.()||run.position||0;
            if(!previewSeconds||position>=previewSeconds-0.25||(duration&&position>=duration-2)){finish();return}
            kkYouTubeStatus(run,duration&&position>=duration-2?'Video ended. Press play to replay it.':'Playback stopped. Press play or open the video on YouTube.');
          }
        },
        onAutoplayBlocked:()=>{
          clearTimeout(run.readyTimer);
          kkPlayIcon(false);kkYouTubeStatus(run,'Tap the video to start.');
        },
        onError:({target,data})=>{
          if(KK.run!==run)return;
          if(track.fullCandidate||track.themeFallback){fail();return}
          run.youtubeError=data||true;
          clearTimeout(run.readyTimer);
          const watch=document.getElementById('kk-watch-youtube');
          const position=target?.getCurrentTime?.()||run.position||0;
          if(watch&&position>0)watch.href='https://www.youtube.com/watch?v='+encodeURIComponent(track.id)+'&t='+Math.floor(position)+'s';
          const message=data===101||data===150?'YouTube only allows this video to play on its own site.':
            data===100?'YouTube says this video is unavailable or private.':
            data===153?'YouTube could not identify this embedded player.':
            'YouTube stopped playback in the embedded player.';
          kkYouTubeStatus(run,message);
        }
      }});
    }catch{
      if(track.fullCandidate||track.themeFallback){fail();return}
      kkYouTubeStatus(run,'YouTube could not load here. Use Open on YouTube to continue.');
    }
  }
  const tick=()=>{
    if(KK.run!==run)return;
    if(VIEW!=='arcade'||ARC.game!=='karaoke'){kkStop();return}
    const elapsed=run.hold?run.position||0:run.element?.currentTime??run.player?.getCurrentTime?.()??0;
    if(previewSeconds&&elapsed>=previewSeconds){finish();return}
    if(elapsed>0&&!run.youtubeError)run.position=elapsed;
    if(!previewSeconds&&run.loopA!=null&&run.loopB!=null&&elapsed>=run.loopB){
      if(run.element)run.element.currentTime=run.loopA;
      else run.player?.seekTo?.(run.loopA,true);
      run.trail=[];run.lk='';
    }
    const videoDuration=run.player?.getDuration?.()||0;
    const matchingVideo=!track.officialDuration||!videoDuration||Math.abs(videoDuration-track.officialDuration)<=4;
    if(!previewSeconds&&matchingVideo){
      if(run.lyricsRendered!==KK.lyr){
        const reference=KK.lyr?.referenceLines;
        const key=reference?.length?'amlq-kk-reference-sync:'+pageHash(JSON.stringify([kkOffKey(track),run.tvPreview,reference.map(line=>[line.t,line.text])])):'';
        if(run.referenceSyncKey!==key){
          if(run.manualLyrics)KK.lyrOff=kkSavedOffset(track);
          const saved=key?ls.get(key,null):null;
          run.referenceSyncKey=key;
          run.manualLyrics=Number.isFinite(saved);
          if(run.manualLyrics)KK.lyrOff=saved;
        }
        const slot=app.querySelector('#kk-video-lyrics'),tools=document.getElementById('kk-live-timing');
        if(slot)slot.innerHTML=kkLyricsView();
        if(tools){
          tools.hidden=!kkCanSync();
          const sync=document.getElementById('kk-sync-panel');
          sync.hidden=tools.hidden;
          if(!tools.hidden&&KK.lyr?.timingMismatch&&run.timingLyrics!==KK.lyr)sync.open=true;
          if(run.timingLyrics!==KK.lyr||run.timingRomaji!==KK.lyr?.romaji||run.timingManual!==run.manualLyrics){
            const selected=run.timingLyrics===KK.lyr?tools.querySelector('#kk-sync-line')?.value:null;
            tools.innerHTML=kkTimingControl('');
            const line=tools.querySelector('#kk-sync-line');
            if(line&&selected!=null)line.value=selected;
            run.timingLyrics=KK.lyr;run.timingRomaji=KK.lyr?.romaji;run.timingManual=run.manualLyrics;
          }
        }
        run.lyricsRendered=KK.lyr;run.lk='';
      }
      const duration=run.element?.duration??run.player?.getDuration?.()??0;
      if(!run.hold)kkSkipIntro(run,elapsed,duration);
      kkVideoProgress(run,elapsed,duration);
      kkLyricReal(elapsed,duration);
      kkTvTick(run,elapsed,duration);
      kkVideoVoice(run,elapsed);
    }
    run.raf=requestAnimationFrame(tick);
  };
  run.raf=requestAnimationFrame(tick);
  if(!previewSeconds&&(enableVoice||KK.keepVoice||kmInputs().length)){
    const voice=app.querySelector('[data-arc="kk-voice"]');
    if(voice)void kkToggleVideoVoice(voice);
  }
}
