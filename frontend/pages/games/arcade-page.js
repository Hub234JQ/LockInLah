/* arcade clicks, right-click / long-press flags, and keys */
let arcHold=null,arcLong=false;
app.addEventListener('click',e=>{
  if(VIEW!=='arcade')return;const b=e.target.closest('[data-arc]');if(!b||!app.contains(b))return;e.preventDefault();
  const a=b.dataset.arc,v=b.dataset.v;
  if(a==='open')return arcOpen(v);
  if(a==='su-new'){
    const go=()=>{suNew(SU_LV[v]?v:'easy');arcPage()},put=SU&&!SU.won?SU.cells.filter((x,i)=>x&&!SU.given[i]).length:0;
    return put>2?showModal('Start a new puzzle?','This one is not finished yet.','New puzzle',go,false,null,'Keep playing'):go();
  }
  if(a==='su-cell'){SU.sel=+v;arcPage();app.querySelector(`[data-arc="su-cell"][data-v="${+v}"]`)?.focus();return}
  if(a==='su-num'){suPut(+v);return arcPage()}
  if(a==='su-erase'){suPut(0);return arcPage()}
  if(a==='su-notes'){SU.notesOn=!SU.notesOn;return arcPage()}
  if(a==='su-hint'){const s=SU;if(s.won)return;let i=s.sel>=0&&!s.given[s.sel]&&s.cells[s.sel]!==s.sol[s.sel]?s.sel:-1;if(i<0){const open=[...Array(81).keys()].filter(k=>s.cells[k]!==s.sol[k]);i=open[Math.floor(Math.random()*open.length)]}
    if(i==null)return;s.sel=i;const keep=s.notesOn;s.notesOn=false;suPut(s.sol[i]);s.notesOn=keep;s.given[i]=true;return arcPage()}
  if(a==='mi-new'){miNew(MI_LV[v]?v:'easy');return arcPage()}
  if(a==='mi-flagmode'){MI.flagMode=!MI.flagMode;return arcPage()}
  if(a==='mi-cell'){if(arcLong){arcLong=false;return}(MI.flagMode&&!MI.open[+v]?miFlag:miOpen)(+v);return arcPage()}
  if(a==='kk-start')return kkStart();
  if(a==='kk-romaji-cancel')return KK.lyr?.romajiJob?.stop('cancelled');
  if(a==='kk-voice')return kkToggleVideoVoice(b);
  if(a==='kk-music-only')return kkMusicOnly(b);
  if(a==='kk-speed'&&KK.run?.video){
    const sp=Number(v)||1;KK.run.speed=sp;
    if(KK.run.element)KK.run.element.playbackRate=sp;
    else KK.run.player?.setPlaybackRate?.(sp);
    app.querySelectorAll('[data-arc="kk-speed"]').forEach(x=>x.classList.toggle('on',Number(x.dataset.v)===sp));
    return;
  }
  if(a==='kk-loop'&&KK.run?.video){
    const R=KK.run,cur=R.element?.currentTime??R.player?.getCurrentTime?.()??R.position??0;
    if(R.loopA==null)R.loopA=Math.max(0,cur);
    else if(R.loopB==null){if(cur>R.loopA+1){R.loopB=cur}else{R.loopA=null}}
    else{R.loopA=null;R.loopB=null}
    const lb=document.getElementById('kk-loop-btn');
    if(lb){lb.classList.toggle('on',R.loopA!=null);lb.textContent=R.loopA==null?'Set Loop A':R.loopB==null?`Set Loop B (${kkClock(R.loopA)})`:`Loop ${kkClock(R.loopA)}–${kkClock(R.loopB)} ✕`}
    return;
  }
  if(a==='kk-oct'&&KK.run?.video){
    const R=KK.run;R.octShift=R.octShift===0?-12:R.octShift===-12?12:0;
    const ob=document.getElementById('kk-oct-btn');
    if(ob){ob.classList.toggle('on',!!R.octShift);ob.textContent='Range: '+(R.octShift>0?'+1 oct':R.octShift<0?'-1 oct':'Normal')}
    return;
  }
  if(a==='kk-retry'&&KK.result?.complete){
    const retry=KK.result.retry;
    KK.result=null;
    return retry?retry():kkStart();
  }
  if(a==='kk-next')return kkPlayQueued(kkNextTrack());
  if(a==='kk-next-song')return kkNextSong();
  if(a==='kk-season'&&!KK.run&&!KK.starting){
    KK.allSeasons=v==='all';
    if(v!=='all')KK.season=Number(v);
    if(KK.readyOnly){KK.lyr?.romajiJob?.stop('cancelled');KK.track=null;KK.lyr=null;KK.prep=null;kkStopSample()}
    kkRefresh();
    if(KK.readyOnly)kkCheckReadyTracks();else if(v!=='all')kkCheckRomajiResults();
    app.querySelector(`[data-arc="kk-season"][data-v="${v}"]`)?.focus({preventScroll:true});return;
  }
  if(a==='kk-tab'){arcOpen('karaoke');KK.tab='list';KK.msg='';return arcPage()}
  if(a==='kk-list-play'){ls.set(KK_NEXT_KEY,'mine');return kkSingNow(kkSongByKey(v))}
  if(a==='kk-shelf-retry'){KK_SHELF.state='';kkPaintShelves();return kkLoadShelves()}
  if(a==='kk-shelf-move'){const list=b.closest('.kk-shelf').querySelector('.kk-tiles');list.scrollBy({left:Number(v)*list.clientWidth*.85,behavior:'smooth'});return}
  if(a==='kk-card-add'){
    const song=b.dataset.act?kkCardSong(b.dataset.act,b.dataset.ref):kkSongByKey(v),list=kkPlaylist();if(!song)return;
    ls.set(KK_PLAYLIST_KEY,list.some(item=>item.key===song.key)?list.filter(item=>item.key!==song.key):[...list,kkSlimTrack(song)]);
    if(KK.tab==='list')return kkRefresh();
    const on=!list.some(item=>item.key===song.key);
    for(const button of app.querySelectorAll('.kk-tile-add'))if(button.dataset.v===v){button.innerHTML=kkAddIcon(on);button.setAttribute('aria-pressed',on);button.title=on?'In playlist':'Add to playlist';button.setAttribute('aria-label',on?'In playlist':'Add to playlist')}
    return;
  }
  if(a==='kk-card-play'&&!KK.run&&!KK.starting){
    return kkSingNow(kkCardSong(b.dataset.act,v));
  }
  if(a==='kk-seek'&&KK.run?.video)return kkSeek(KK.run,(KK.run.element?.currentTime??KK.run.player?.getCurrentTime?.()??0)+Number(v));
  if(a==='kk-songs'||(a==='kk-stop'&&KK.result?.complete)){
    KK.result=null;arcPage();window.scrollTo(0,0);return;
  }
  if(a==='kk-queue-add'&&KK.track?.key&&!KK.run&&!KK.starting){
    const track=KK.track,list=kkPlaylist();
    if(list.some(item=>item.key===track.key))return;
    if(track.file)kkSessionFiles.set(track.key,track);
    ls.set(KK_PLAYLIST_KEY,[...list,{...kkSlimTrack(track),sessionOnly:!!track.file}]);
    return kkRefresh();
  }
  if((a==='kk-queue-play'||a==='kk-queue-remove')&&!KK.run&&!KK.starting){
    const list=kkPlaylist(),track=list[Number(v)];
    if(!track)return;
    if(a==='kk-queue-play')return kkPlayQueued(track);
    kkSessionFiles.delete(track.key);
    ls.set(KK_PLAYLIST_KEY,list.filter(item=>item.key!==track.key));
    return kkRefresh();
  }
  if(a==='kk-stop'){
    KK.keepVoice=false;
    const R=KK.run;
    if(R&&!R.video&&R.notes.some(n=>n.t+n.dur<=R.ctx.currentTime-R.t0))return kkFinish(true);
    if(R?.video&&R.videoVoice?.total>=12){
      const vv=R.videoVoice,pct=Math.round(vv.hits/vv.total*100);
      const stars=pct>=80?3:pct>=60?2:pct>=35?1:0;
      const tip=pct>=80?'Great pitch stability! Try speeding up or drilling the highest chorus note next.'
        :vv.flatCnt>vv.sharpCnt*1.35?'You tended slightly flat (low) — try deeper breath support and lifting your tone on held notes.'
        :vv.sharpCnt>vv.flatCnt*1.35?'You tended slightly sharp (high) — relax your jaw and throat, and try slowing playback to 0.85×.'
        :'Nice practice run! Use Set Loop A/B at 0.85× speed to drill tricky lines until the tuner stays green.';
      KK.result={coaching:true,title:R.P.title,pct,stars,notes:vv.total,tip,players:vv.p2?kkSingers(vv).map(kkSingerScore):null};
    }
    kkStop();KK.msg='';arcPage();window.scrollTo(0,0);return;
  }
  if(a==='kk-full')return kkFull();
  if(a==='kk-hide-video'&&KK.run?.video){
    const frame=app.querySelector('.kk-video-frame');
    if(frame){frame.hidden=!frame.hidden;b.textContent=frame.hidden?'Show video':'Hide video';b.setAttribute('aria-pressed',String(frame.hidden))}
    return;
  }
  if(a==='kk-play-toggle'&&KK.run?.video){
    const run=KK.run;
    if(run.element){if(run.element.paused)void run.playMedia();else run.element.pause()}
    else if(run.player?.getPlayerState?.()===1)run.player.pauseVideo?.();
    else if(run.player){run.waitForYouTube?.();run.player.playVideo?.()}
    return;
  }
  if(a==='kk-restart'&&KK.run?.video){
    const run=KK.run;
    run.lk='';run.lastLyricTime=null;run.trail=[];run._sparks=[];
    for(const p of kkSingers(run.videoVoice))Object.assign(p,KK_ZERO,{trail:[]});
    if(run.element){try{run.element.currentTime=0}catch{}void run.playMedia()}
    else if(run.player){run.waitForYouTube?.();run.player.seekTo?.(0,true);run.player.playVideo?.()}
    const tr=document.getElementById('kk-timed-transcript');if(tr)tr.scrollTo({top:0,behavior:'smooth'});
    return;
  }
  if(a==='kk-skip-intro'&&KK.run?.video){
    const enabled=!ls.get(KK_SKIP_INTRO_KEY,false);
    ls.set(KK_SKIP_INTRO_KEY,enabled);
    b.classList.toggle('on',enabled);
    b.setAttribute('aria-pressed',String(enabled));
    return;
  }
  if(a==='kk-off'){
    const run=KK.run;
    if(v==='reset'&&run?.manualLyrics){
      if(run.referenceSyncKey)ls.del(run.referenceSyncKey);
      run.manualLyrics=false;
      run.lyricsRendered=null;
      KK.lyrOff=kkSavedOffset(KK.track);
      return;
    }
    kkSetOffset(v==='reset'?0:KK.lyrOff+(+v||0));
    return;
  }
  if(a==='kk-follow'){
    KK.follow=KK.follow===false;
    const btn=document.querySelector('[data-arc="kk-follow"]');
    if(btn){btn.classList.toggle('on',KK.follow!==false);btn.setAttribute('aria-pressed',String(KK.follow!==false));btn.textContent=KK.follow!==false?'Follow: On':'Follow: Off'}
    if(KK.follow!==false&&KK.run){KK.run.lk='';KK.run.lastLyricTime=null}
    return;
  }
  if(a==='kk-tap-line'&&KK.run&&KK.lyr&&!KK.lyr.none){
    const idx=Number(v);
    const L=KK.lyr,R=KK.run;
    const cur=R.element?.currentTime??R.player?.getCurrentTime?.()??R.position??(R.ctx&&R.t0!=null?R.ctx.currentTime-R.t0:0);
    const ref=L.referenceLines?.length?L.referenceLines:(kkTimed()?kkTimedLines():null);
    KK.follow=true;
    const btn=document.querySelector('[data-arc="kk-follow"]');
    if(btn){btn.classList.add('on');btn.setAttribute('aria-pressed','true');btn.textContent='Follow: On'}
    if(ref&&ref[idx]?.text){
      if(L.referenceLines&&!R.manualLyrics){R.manualLyrics=true;R.lyricsRendered=null}
      kkSetOffset(ref[idx].t-cur-(L.base||0));
    }else if(L.plain?.length){
      const dur=R.element?.duration||R.player?.getDuration?.()||R.end||180;
      const nonEmpty=L.plain.map((t,k)=>t?k:-1).filter(k=>k>=0);
      const pos=nonEmpty.indexOf(idx);
      if(pos>=0){
        const targetTime=(pos/nonEmpty.length)*dur+0.05;
        kkSetOffset(targetTime-cur);
      }
    }
    return;
  }
  if(a==='kk-sync-now'&&KK.run?.video&&kkCanSync()){
    const selected=document.getElementById('kk-sync-line')?.value;
    const line=selected==null?null:(KK.lyr.referenceLines||kkTimedLines())[Number(selected)];
    const cur=KK.run.element?.currentTime??KK.run.player?.getCurrentTime?.()??KK.run.position??0;
    if(line?.text){
      if(KK.lyr.referenceLines&&!KK.run.manualLyrics){
        KK.run.manualLyrics=true;
        KK.run.lyricsRendered=null;
      }
      kkSetOffset(line.t-cur-(KK.lyr.base||0));
    }
    return;
  }
  if(a==='kk-fsize'){
    KK.fsize=Math.max(0.75,Math.min(1.5,Math.round(((KK.fsize||1)+(+v||0))*20)/20));
    ls.set('amlq-kk-fsize',KK.fsize);
    const ly=document.getElementById('kk-lyric');if(ly)ly.style.setProperty('--kk-fs',KK.fsize);
    return;
  }
  if(a==='kk-warmup')return kkStartWarmup();
  if((KK.run||KK.starting)&&a.startsWith('kk-')&&!(a==='kk-tr'&&KK.run?.video))return;
  if(a==='kk-ready-only'){
    KK.readyOnly=!KK.readyOnly;
    if(KK.readyOnly){KK.lyr?.romajiJob?.stop('cancelled');KK.track=null;KK.lyr=null;KK.prep=null;kkStopSample();kkCheckReadyTracks()}
    else kkStopReadyScan();
    kkRefresh();app.querySelector(KK.readyOnly?'[data-arc="kk-ready-only"]':'.kk-menu summary')?.focus();
    return;
  }
  if(a==='kk-fav-remove'){ls.set(KK_FAVS_KEY,kkLoadList(KK_FAVS_KEY).filter(song=>song.key!==v));return kkRefresh()}
  if(a==='kk-details'&&KK.track){KK.details=KK.track.key;kkRefresh();const card=app.querySelector('.kk-track'),more=card?.querySelector('details.kk-more');if(more)more.open=true;card?.scrollIntoView({block:'nearest'});return}
  if(a==='kk-open-fav'){const fav=kkLoadList(KK_FAVS_KEY)[+v];if(fav)return kkOpenSavedTrack(fav);return}
  if(a==='kk-open-rec'){const favs=kkLoadList(KK_FAVS_KEY);const rec=kkLoadList(KK_REC_KEY).filter(x=>!favs.some(f=>f.key===x.key))[+v];if(rec)return kkOpenSavedTrack(rec);return}
  if(a==='kk-random')return kkSingRandom();
  if(a==='kk-quick'){KK.q=v||'';return kkSearch()}
  if(a==='kk-tr'){
    KK.trOn=!KK.trOn;ls.set('amlq-kk-tr',KK.trOn);
    b.setAttribute('aria-pressed',String(KK.trOn));b.classList.toggle('on',KK.trOn);
    b.textContent=KK.trOn?'Translation on':'Show translation';
    if(KK.trOn)kkTranslate();
    return kkLyricsUpdated();
  }
  if(a==='kk-romaji-retry')return kkReadRomaji(KK.lyr,true);
  if(a==='kk-romaji-ai'&&KK.lyr?.romajiFailed&&SAMPLE){
    const lyrics=KK.lyr,model=SAMPLE;
    return showModal('Use AI for romaji?',`Send the Japanese lines with missing romaji to ${esc(AINAME)} through your configured AI connection.`,
      'Use AI',()=>kkRomajiWithAI(lyrics,model));
  }
  if(a==='kk-theme-play'&&KK.track?.kind==='theme'&&!KK.run&&!KK.starting){
    delete KK.track.videoFailed;
    delete KK.track.audioFailed;
    delete KK.track.videoFallbackTried;
    return kkPlayTheme(KK.track);
  }
  if(a==='kk-find-youtube')return kkFindYouTube(KK.track);
  if(a==='kk-chart-import'){document.getElementById('kk-chart-files')?.click();return}
  if(a==='kk-chart-song'){
    const song=KK_CHART_SONGS[Number(v)];
    if(song)return kkLoadChart(song);
    return;
  }
  if(a==='kk-preview'&&KK.track){
    const track=KK.track;
    return track.kind==='youtube'?kkStartVideo(track,'',false,KK_PREVIEW_SECONDS):kkSample(track);
  }
  if(a==='kk-video-file'){
    const input=document.getElementById('kk-video-file'),menu=b.closest('details');if(menu)menu.open=false;
    if(input){input.dataset.useSelected=String(v==='selected');input.click()}
    return;
  }
  if(a==='kk-search')return kkSubmit();
  if(a==='kk-lyrsearch'){const t=KK.track;if(!t)return;return kkFindLyrics(t,KK.ttl,KK.art)}
  if(a==='kk-lyrics-file'){document.getElementById('kk-lyrics-file')?.click();return}
  if(a==='kk-pasteuse'&&KK.track&&KK.paste.trim())return kkUseLyrics(KK.paste);
  if(a==='kk-lv'){KK.lv=KK_LV[v]?v:'normal';KK.result=null;return arcPage()}
  if(a==='bd-start'){if(!BD||BD.started||BD.over)bdNew();BD.started=true;arcPage();return}
  if(a==='bd-key'){bdAct(v);if(v==='pause'&&BD)bdDraw();return}
  if(a==='rh-search')return rhSearch();
  if(a==='rh-quick'){RH.q=v||'';return rhSearch()}
  if(a==='rh-diff'){RH.diff=RH_DIFF[v]?v:'normal';RH.result=null;return arcPage()}
  if(a==='rh-mode'){RH.mode=v==='circles'?'circles':'lanes';ls.set('amlq-rh-mode',RH.mode);RH.result=null;return arcPage()}
  if(a==='rh-sfx'){RH.sfx=!RH.sfx;ls.set('amlq-rh-sfx',RH.sfx);return arcPage()}
  if(a==='rh-off'){RH._userOffset=v!=='reset';RH.offset=v==='reset'?0:Math.max(-150,Math.min(150,RH.offset+Number(v)));ls.set('amlq-rh-off',RH.offset);ls.set('amlq-rh-offset-manual',RH._userOffset);return arcPage()}
  if(a==='rh-calibrate')return rhCalibrate();
  if(a==='rh-check')return rhDeviceCheck();
  if(a==='rh-pick'){const t=RH.results?.[+v];if(t)return rhStart(t);return}
  if(a==='rh-demo')return rhStart({key:'rh-demo',title:'Practice beat',demo:true});
  if(a==='rh-pause')return rhPause(!RH.run?.paused);
  if(a==='rh-replay'&&RH.track)return rhStart(RH.track,RH.result?.diff||RH.diff);
  if(a==='rh-stop'){rhStop();RH.result=null;return arcPage()}
});
app.addEventListener('contextmenu',e=>{if(VIEW!=='arcade')return;const b=e.target.closest('[data-arc="mi-cell"]');if(!b)return;e.preventDefault();if(arcLong)return;/* a long press on a phone already placed it */miFlag(+b.dataset.v);arcPage()});
app.addEventListener('pointerdown',e=>{
  if(VIEW!=='arcade')return;
  arcLong=false;
  const m=e.target.closest('[data-arc="mi-cell"]');
  if(m&&e.pointerType!=='mouse'){clearTimeout(arcHold);arcHold=setTimeout(()=>{arcLong=true;miFlag(+m.dataset.v);arcPage();navigator.vibrate?.(15)},400);return}
  if(ARC.game==='rhythm'&&RH.run?.mode==='circles'&&e.button===0&&e.target.closest('#rh-cv')){e.preventDefault();rhTapCircle(e.timeStamp);return}
  const rh=e.target.closest('[data-rh-lane]');
  if(rh&&ARC.game==='rhythm'&&RH.run&&e.button===0){e.preventDefault();RH_PTR.set(e.pointerId,Number(rh.dataset.rhLane));rhTap(Number(rh.dataset.rhLane),e.timeStamp);return}
  const k=e.target.closest('[data-arc="bd-key"]');
  if(k&&['left','right','down'].includes(k.dataset.v)){clearInterval(arcHold);const v=k.dataset.v;arcHold=setTimeout(()=>{arcHold=setInterval(()=>bdAct(v),70)},230)}
});
for(const ev of ['pointerup','pointercancel','pointerleave'])app.addEventListener(ev,()=>{clearTimeout(arcHold);clearInterval(arcHold);arcHold=null},true);
document.addEventListener('keyup',e=>{if(VIEW==='arcade'&&ARC.game==='rhythm'&&RH.run){const lm={d:0,D:0,f:1,F:1,j:2,J:2,k:3,K:3};if(Object.hasOwn(lm,e.key))rhRelease(lm[e.key],e.timeStamp)}});
const RH_PTR=new Map();
for(const ev of ['pointerup','pointercancel'])document.addEventListener(ev,e=>{const l=RH_PTR.get(e.pointerId);if(l!=null){RH_PTR.delete(e.pointerId);rhRelease(l,e.timeStamp)}});
document.addEventListener('keydown',e=>{
  if(VIEW!=='arcade'||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
  if(ARC.game==='rhythm'&&RH.run){
    const lm={d:0,D:0,f:1,F:1,j:2,J:2,k:3,K:3};
    if(Object.hasOwn(lm,e.key)){e.preventDefault();if(!e.repeat){if(RH.run.mode==='circles')rhTapCircle(e.timeStamp);else rhTap(lm[e.key],e.timeStamp)}return}
    if(e.key==='Escape'){e.preventDefault();if(!e.repeat)void rhPause(!RH.run.paused);return}
  }
  if(ARC.game==='blocks'&&BD?.started&&!BD.over){const map={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'rot',x:'rot',X:'rot',z:'rotl',Z:'rotl',c:'hold',C:'hold',Shift:'hold',' ':'drop',p:'pause',P:'pause',Escape:'pause'};const a=map[e.key];if(a){e.preventDefault();bdAct(a);if(a==='pause')bdDraw()}return}
  if(ARC.game==='sudoku'&&SU){const s=SU;let i=s.sel<0?0:s.sel;
    if(/^[1-9]$/.test(e.key)){e.preventDefault();if(s.sel<0)return;suPut(+e.key)}
    else if(['Backspace','Delete','0'].includes(e.key)){e.preventDefault();suPut(0)}
    else if(e.key==='n'||e.key==='N'){s.notesOn=!s.notesOn}
    else if(e.key.startsWith('Arrow')){e.preventDefault();const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-9,ArrowDown:9}[e.key];i=(i+d+81)%81;s.sel=i}
    else return;
    arcPage();if(s.sel>=0)app.querySelector(`[data-arc="su-cell"][data-v="${s.sel}"]`)?.focus()}
});
