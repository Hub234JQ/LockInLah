/* Score one singer against the note that was playing when they sang it. Phone audio arrives late, so each mic
   is compared (and drawn) at now minus its own delay. That keeps both lines on the same part of the song. */
function kkSing(run,p,index,tNow,playing,hasNotes){
  const phone=!!kmInput(index),at=tNow-(phone?kmLag(index):0.06);
  p.analyser.getFloatTimeDomainData(p.buffer);
  let energy=0;
  for(const sample of p.buffer)energy+=sample*sample;
  const level=p.input?Math.sqrt(energy/p.buffer.length):0;
  const hz=level?kkPitch(p.buffer,p.analyser.context.sampleRate,0.15,0.004):0,raw=hz>60&&hz<1200?69+12*Math.log2(hz/440):0;
  p.ph.push(raw);if(p.ph.length>3)p.ph.shift();
  const heard=p.ph.filter(Boolean).sort((a,b)=>a-b),note=raw&&heard.length>=2?heard[heard.length>>1]:raw;
  const target=hasNotes?run.notes.find(n=>at>=n.t&&at<n.t+n.dur):
    playing?(run.liveNotes||[]).findLast(n=>at>=n.t-0.05&&at<n.t+n.dur):null;
  let ok=false,cents=0,coach='';
  if(note){
    const goal=target?target.m+(run.octShift||0):Math.round(note);
    const matched=target?note+12*Math.round((goal-note)/12):note;
    cents=(matched-goal)*100;
    ok=target?Math.abs(cents)<KK_LV.normal.tol:Math.abs(cents)<=25;
    if(playing){
      p.total++;
      if(ok){p.hits++;p.streak++;p.bestStreak=Math.max(p.bestStreak,p.streak);p.score+=10*Math.min(4,1+Math.floor(p.streak/15))}
      else{p.streak=0;if(cents<0)p.flatCnt++;else p.sharpCnt++}
      if(target){p.guideTotal++;if(ok)p.guideHits++}
      else if(!hasNotes){p.intonationTotal++;if(ok)p.intonationHits++}
    }
    coach=ok?(target?'On pitch':'Steady'):cents<0?'Sing higher ↑':'Sing lower ↓';
    p.trail.push({t:at,m:matched,ok});
  }
  while(p.trail.length&&p.trail[0].t<tNow-2.6)p.trail.shift();
  const row=document.getElementById('kk-p'+(index+1));
  if(!row)return;
  row.hidden=false;
  const el=key=>row.querySelector('[data-k='+key+']'),set=(key,text)=>{const node=el(key);if(node.textContent!==text)node.textContent=text};
  const track=p.input?.getAudioTracks()[0],device=phone?'Phone':'Laptop mic';
  set('state',!track||track.readyState==='ended'?(index?'Phone disconnected':'No mic connected'):
    track.muted||!track.enabled?device+' is muted':
    note?coach:level<0.004?device+' · no sound yet':device+' · listening');
  row.title=phone?'Phone Mic':track?.label||'';
  set('note',note?kkName(note):'–');
  el('level').style.width=Math.min(100,level*1000)+'%';
  const dot=el('dot');
  dot.style.left=(note?Math.max(6,Math.min(94,50+cents/60*44)):50)+'%';
  dot.className='kk-tuner-dot'+(note?(ok?' ok':' off'):'');
  const pct=p.total>=8?Math.round(p.hits/p.total*100)+'%':'–',small=p.score?p.score.toLocaleString()+' pts':'accuracy';
  if(p.accShown!==pct+small){p.accShown=pct+small;el('acc').innerHTML=pct+'<small>'+small+'</small>'}
}
function kkVideoVoice(run,elapsed){
  const voice=run.videoVoice;
  if(!voice?.analyser)return;
  const now=performance.now();
  if(now-(voice.lastSample||0)<40)return;
  voice.lastSample=now;
  kkSingerInput(voice.ctx,voice,kmInput(0)||voice.stream);
  const second=kmInput(1);
  if(second&&!voice.p2)voice.p2=kkSinger(voice.ctx);
  if(voice.p2)kkSingerInput(voice.ctx,voice.p2,second);
  const playing=run.element?!run.element.paused&&!run.buffering:run.player?.getPlayerState?.()===1;
  const hasNotes=!!run.notes?.length;
  let target=hasNotes?run.notes.find(note=>elapsed>=note.t&&elapsed<note.t+note.dur):null;
  const tNow=playing?elapsed:(voice.idleT=(voice.idleT||0)+0.04);
  if(Math.abs(tNow-(voice.elapsed??tNow))>0.45){run.liveNotes=[];for(const p of kkSingers(voice))p.trail=[]}
  voice.elapsed=tNow;
  /* Live real-time song melody pitch detection when no pre-decoded guide is present */
  if(!hasNotes&&playing&&voice.songAnalyser){
    voice.songAnalyser.getFloatTimeDomainData(voice.songBuf);
    const sHz=kkPitch(voice.songBuf,voice.ctx.sampleRate,0.14,0.008);
    const sRaw=sHz>90&&sHz<1050?69+12*Math.log2(sHz/440):0;
    voice.songPh.push(sRaw);if(voice.songPh.length>3)voice.songPh.shift();
    const sArr=voice.songPh.filter(Boolean).sort((a,b)=>a-b);
    const sMidi=sRaw&&sArr.length>=2?sArr[sArr.length>>1]:0;
    if(sMidi){
      target={t:tNow-0.05,m:sMidi,dur:0.15};
      run.liveNotes=run.liveNotes||[];
      run.liveNotes.push(target);
      while(run.liveNotes.length&&run.liveNotes[0].t<tNow-3.5)run.liveNotes.shift();
    }
    const label=document.getElementById('kk-target-status');
    const txt=target?'🎯 Song melody · '+kkName(target.m):'🎯 Matching live song melody';
    if(label&&label.textContent!==txt)label.textContent=txt;
  }else if(hasNotes){
    const text=target?'Target · '+kkName(target.m):KK.track?.kind==='chart'?'Chart melody':'Estimated song melody';
    const label=document.getElementById('kk-target-status');
    if(label&&label.textContent!==text)label.textContent=text;
  }
  kkSingers(voice).forEach((p,i)=>kkSing(run,p,i,tNow,playing,hasNotes));
  const add=document.getElementById('kk-add-p2');
  if(add)add.hidden=!!voice.p2;
  kkDraw(tNow,target);
}
async function kkStartFullMatch(track,attemptedRecordings=new Set()){
  KK.starting=true;KK.msg='Looking for a full recording…';kkRefresh();
  let official=[kkKnownOfficialRecording(track),track.officialRecording]
    .find(recording=>recording&&!attemptedRecordings.has(recording.id));
  let id=official?.id||(!attemptedRecordings.has(track.youtube)?track.youtube:null);
  if(!id){
    try{official=await kkSearchOfficialRecording(track,attemptedRecordings);id=official?.id}catch{}
    if(!id&&KK.track===track){
      try{id=await recordingYouTube(track,()=>KK.track===track,attemptedRecordings)}catch{}
      if(attemptedRecordings.has(id))id=null;
    }
  }
  KK.starting=false;
  if(KK.track!==track||VIEW!=='arcade'||ARC.game!=='karaoke')return;
  if(!id)track.fullUnavailable=true;
  if(!id){KK.msg=track.videoFailed||track.audioFailed?kkFullPlaybackMessage():'No playable full recording was found for this song.';kkRefresh();return}
  track.youtube=id;
  if(official)track.officialRecording=official;
  attemptedRecordings.add(id);
  track.fullUnavailable=false;
  const full=kkOfficialPlayback(track,official||{id},{fullCandidate:track,attemptedRecordings});
  KK.track=full;void kkFindLyrics(full);
  return kkStartVideo(full);
}
async function kkStart(){
  kkStopSample();
  if(KK.run||KK.starting)return;
  if(KK.track?.kind==='chart')return kkStartVideo(KK.track,KK.track.src||'');
  if(['youtube','video'].includes(KK.track?.kind))return kkStartVideo(KK.track);
  if(KK.track?.kind==='preview')return kkStartFullMatch(KK.track);
  const AC=window.AudioContext||window.webkitAudioContext;
  if((!KM.remoteStream&&!navigator.mediaDevices?.getUserMedia)||!AC){KK.msg='This browser cannot use the microphone.';return arcPage()}
  if(!KK.track||KK.prep?.state!=='ready'){KK.msg='Pick a song first and wait until it is ready.';return arcPage()}
  KK.starting=true;
  const ctx=new AC();KK.msg=KM.remoteStream?'Starting with Phone Mic…':'Allow the microphone to start…';KK.result=null;arcPage();
  let stream;
  try{stream=KM.remoteStream||await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false}})}
  catch(e){KK.starting=false;try{ctx.close()}catch(x){}KK.msg=e?.name==='NotAllowedError'?'The microphone is blocked. Allow it for this site (the icon next to the address) and press Start again.':'Could not open the microphone.';kkRefresh();return}
  try{if(VIEW==='arcade'&&ARC.game==='karaoke')await ctx.resume()}catch(e){}
  KK.starting=false;
  if(VIEW!=='arcade'||ARC.game!=='karaoke'||KK.run){if(stream!==KM.remoteStream)stream.getTracks().forEach(t=>t.stop());ctx.close();return}
  const an=ctx.createAnalyser();an.fftSize=2048;ctx.createMediaStreamSource(stream).connect(an);
  const master=ctx.createGain();master.gain.value=0.85;master.connect(ctx.destination);
  const {title,artist}=KK.track;
  const P={title:artist?title+' · '+artist:title};
  const notes=kkSongNotes(),spb=.5,end=KK.prep.abuf.duration;
  const lead=4*spb,t0=ctx.currentTime+lead+0.15;
  for(let i=0;i<4;i++)kkTone(ctx,master,i?84:91,t0-lead+i*spb,0.08,'square',0.1);
  const src=ctx.createBufferSource();
  src.buffer=KK.prep.abuf;src.connect(master);src.start(t0);
  const ms=notes.map(n=>n.m);
  KK.run={ctx,stream,an,src,buf:new Float32Array(an.fftSize),P,notes,t0,spb,end,trail:[],ph:[],f:0,last:0,pm:0,lk:'',lo:Math.min(...ms)-4,hi:Math.max(...ms)+4};
  kkAddRecent(KK.track);
  KK.msg='';arcPage();window.scrollTo(0,0);KK.run.raf=requestAnimationFrame(kkLoop);
}
function kkStop(){
  const run=KK.run;if(!run)return;
  KK.run=null;cancelAnimationFrame(run.raf);if(MUSICOPEN)setTimeout(updateMusicControls);
  if(run.manualLyrics)KK.lyrOff=kkSavedOffset(KK.track);
  if(run.video){
    clearTimeout(run.readyTimer);
    kkCloseVideoVoice(run);clearTimeout(run.monoTimer);run.sound?.ctx.close().catch(()=>{});
    run.player?.destroy();
    if(run.element){run.element.pause();run.element.removeAttribute('src');run.element.load()}
    if(run.url)URL.revokeObjectURL(run.url);
    return;
  }
  try{run.src?.stop()}catch{}
  if(run.stream!==KM.remoteStream)run.stream.getTracks().forEach(track=>track.stop());
  run.ctx.close().catch(()=>{});
}
/* score = how much of each note you held on pitch; stopping a long song early scores the notes so far */
function kkFinish(early){
  const R=KK.run,now=R.ctx.currentTime-R.t0,ns=early?R.notes.filter(n=>n.t+n.dur<=now):R.notes;
  const sc=ns.map(n=>Math.min(1,n.hit/(n.dur*0.7))),pct=Math.round(100*sc.reduce((a,b)=>a+b,0)/Math.max(1,sc.length));
  const best=ns.length?arcSaveBest(kkBestKey(),pct,false):false;
  KK.result={pct,best,title:R.P.title,stars:pct>=85?3:pct>=60?2:pct>=30?1:0,notes:ns.length,early:!!early,complete:!early,metric:'Melody pitch accuracy'};kkStop();arcPage();
}
const KK_LAT=0.1; /* the mic hears you a little late: compare with the note from 0.1 s ago */
function kkLoop(){
  const R=KK.run;if(!R)return;
  if(VIEW!=='arcade'||ARC.game!=='karaoke'){kkStop();return}
  const now=R.ctx.currentTime-R.t0,dt=R.last?Math.min(0.1,Math.max(0,now-R.last)):0;R.last=now;
  if(R.f++%2===0){
    R.an.getFloatTimeDomainData(R.buf);const f=kkPitch(R.buf,R.ctx.sampleRate),m=f>60&&f<1200?69+12*Math.log2(f/440):0;
    R.ph.push(m);if(R.ph.length>3)R.ph.shift();
    const v=R.ph.filter(Boolean).sort((a,b)=>a-b);R.pm=m&&v.length>=2?v[v.length>>1]:m; /* steadier: middle of the last 3 readings */
  }
  const tn=now-KK_LAT,m=R.pm,cur=R.notes.find(n=>tn>=n.t&&tn<n.t+n.dur),show=R.notes.find(n=>now>=n.t&&now<n.t+n.dur),next=cur||show||R.notes.find(n=>n.t>now)||R.notes[R.notes.length-1];
  const fm=m&&next?m+12*Math.round((next.m-m)/12):0,cents=m&&next?(fm-next.m)*100:0,ok=!!m&&!!next&&Math.abs(cents)<=KK_LV[KK.lv].tol;
  if(cur){cur.tot+=dt;if(ok)cur.hit+=dt}
  if(now>-0.3)R.trail.push({t:now,m:fm,ok});while(R.trail.length&&R.trail[0].t<now-2)R.trail.shift();
  kkDraw(now,show);kkMeter(m,fm,next,cents,ok,now,!!(cur||show));
  kkLyricReal(now);
  const pr=document.getElementById('kk-prog');if(pr&&R.f%10===0)pr.style.width=Math.max(0,Math.min(100,now/R.end*100))+'%';
  if(now>R.end+0.6)return kkFinish();
  R.raf=requestAnimationFrame(kkLoop);
}
const kkRound=(c,x,y,w,h,r)=>{r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};
/* the note line: bars are the notes to sing (height = pitch), dots are your voice; the white line is "now" */
/* One line per player. Bright and thick on pitch, thin and faint off pitch. Player 2 is drawn thinner on top,
   so both stay visible when they sing the same note. */
function kkDrawSingers(c,R,now,X,Y,H){
  c.lineCap='round';c.lineJoin='round';
  kkSingers(R.videoVoice).forEach((p,i)=>{
    const ink=KK_PLAYER_INK[i],wide=i?3:6;
    let prev=null;
    for(const point of p.trail){
      const x=X(point.t),y=Math.max(6,Math.min(H-6,Y(point.m)));
      if(prev&&point.t-prev.t<0.22){
        c.save();c.strokeStyle=ink;c.globalAlpha=point.ok?1:.45;c.lineWidth=point.ok?wide:2;
        if(point.ok){c.shadowColor=ink;c.shadowBlur=8}
        c.beginPath();c.moveTo(prev.x,prev.y);c.lineTo(x,y);c.stroke();c.restore();
      }
      prev={x,y,t:point.t};
    }
    if(!prev||now-prev.t>0.75)return;
    c.save();c.globalAlpha=now-prev.t>0.6?.5:1;
    c.fillStyle=ink;c.beginPath();c.arc(prev.x,prev.y,i?6:8,0,7);c.fill();
    c.font='700 12px Inter,sans-serif';c.textAlign='left';
    // Side by side labels stay readable when both players sing close notes.
    c.fillText('P'+(i+1),prev.x+12+i*20,prev.y+4);
    c.restore();
  });
}
function kkDraw(now,cur){
  const cv=document.getElementById('kk-cv'),R=KK.run;if(!cv||!R)return;
  const dpr=window.devicePixelRatio||1,W=cv.clientWidth||600,H=cv.clientHeight||240;
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
  const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
  const bgGrad=c.createLinearGradient(0,0,0,H);bgGrad.addColorStop(0,'#101524');bgGrad.addColorStop(1,'#0b0e18');
  c.fillStyle=bgGrad;c.fillRect(0,0,W,H);
  const pps=W<420?W/4:W/6,nx=W*0.25,X=t=>nx+(t-now)*pps,Y=m=>H-18-(m-R.lo)/(R.hi-R.lo)*(H-36);
  c.strokeStyle='rgba(255,255,255,.055)';c.lineWidth=1;c.fillStyle='rgba(255,255,255,.34)';c.font='10px Inter,sans-serif';c.textAlign='left';
  for(let m=Math.ceil(R.lo);m<=R.hi;m++){const y=Y(m);c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();if(m%12===0||m%12===7)c.fillText(kkName(m),6,y-2)}
  /* Target melody note bars with active glow */
  const drawNotes=R.notes.length?R.notes:(R.liveNotes||[]);
  for(const n of drawNotes){
    const x=X(n.t),w=n.dur*pps;if(x>W||x+w<0)continue;
    const y=Y(n.m+(R.octShift||0)),past=n.t+n.dur<now,frac=n.tot?n.hit/n.tot:0,isCur=n===cur;
    c.save();
    // Pitch Match keeps blue and purple for the players, so its melody bars are pale gold.
    if(isCur){c.shadowColor=R.video?'#ffd98a':'#7fa0ff';c.shadowBlur=14}
    c.fillStyle=R.video?(isCur?'#ffe0a0':'rgba(255,224,160,.3)'):isCur?'#93b4ff':past?(frac>=.5?'#4fbf7f':'#8a6a6a'):'rgba(127,160,255,.38)';
    kkRound(c,x,y-8,Math.max(8,w-3),16,8);c.fill();
    c.restore();
  }
  /* Playhead line */
  const phGrad=c.createLinearGradient(0,0,0,H);phGrad.addColorStop(0,'rgba(255,255,255,.15)');phGrad.addColorStop(0.5,'rgba(255,255,255,.75)');phGrad.addColorStop(1,'rgba(255,255,255,.15)');
  c.strokeStyle=phGrad;c.lineWidth=2;c.beginPath();c.moveTo(nx,0);c.lineTo(nx,H);c.stroke();
  if(R.video){kkDrawSingers(c,R,now,X,Y,H);return}
  /* Continuous glowing pitch ribbon */
  let prevP=null,lastActive=null;
  c.lineCap='round';c.lineJoin='round';
  for(const p of R.trail){
    if(!p.m){prevP=null;continue}
    const x=X(p.t),y=Math.max(6,Math.min(H-6,Y(p.m)));
    if(x<0){prevP=null;continue}
    if(prevP&&p.t-prevP.t<0.22){
      c.save();
      c.strokeStyle=p.ok?'#5cf08a':'#f59e0b';
      c.shadowColor=p.ok?'rgba(92,240,138,.65)':'rgba(245,158,11,.5)';
      c.shadowBlur=p.ok?10:6;c.lineWidth=3.6;
      c.beginPath();c.moveTo(prevP.x,prevP.y);c.lineTo(x,y);c.stroke();
      c.restore();
    }
    prevP={x,y,t:p.t,ok:p.ok};lastActive=prevP;
  }
  /* Sparkle particles when singing on pitch */
  if(!R._sparks)R._sparks=[];
  if(lastActive&&Math.abs(lastActive.t-now)<0.18){
    if(lastActive.ok&&Math.random()<0.45){
      R._sparks.push({x:nx,y:lastActive.y,vx:-1.2-Math.random()*2.2,vy:(Math.random()-0.5)*2.4,life:1});
    }
    c.save();
    c.fillStyle=lastActive.ok?'#5cf08a':'#fbbf24';
    c.shadowColor=lastActive.ok?'#5cf08a':'#fbbf24';c.shadowBlur=16;
    c.beginPath();c.arc(nx,lastActive.y,5.5,0,7);c.fill();
    c.fillStyle='#fff';c.beginPath();c.arc(nx,lastActive.y,2.2,0,7);c.fill();
    c.restore();
  }
  for(let i=R._sparks.length-1;i>=0;i--){
    const sp=R._sparks[i];sp.x+=sp.vx;sp.y+=sp.vy;sp.life-=0.045;
    if(sp.life<=0){R._sparks.splice(i,1);continue}
    c.fillStyle=`rgba(134,239,172,${sp.life.toFixed(2)})`;
    c.beginPath();c.arc(sp.x,sp.y,2.4*sp.life,0,7);c.fill();
  }
  if(now<0){c.fillStyle='#fff';c.font='700 44px Inter,sans-serif';c.textAlign='center';c.fillText(String(Math.min(4,Math.ceil(-now/R.spb))),W/2,H/2+15)}
}
function kkMeter(m,fm,next,cents,ok,now,inNote){
  const run=KK.run,el=document.getElementById('kk-meter');
  if(!run||!el)return;
  const stamp=performance.now();
  if(m){run.lastVoice=stamp;run.voice=kkName(fm)}
  const heard=stamp-(run.lastVoice||-1000)<220;
  const state=now<0?'Get ready':!inNote?'Rest':!heard?'Sing':!m?(run.feedback||'Sing'):ok?'On pitch':cents<0?'Aim higher':'Aim lower';
  if(state!==run.pendingFeedback){run.pendingFeedback=state;run.feedbackSince=stamp}
  if(!run.feedback||stamp-run.feedbackSince>=140){
    if(run.feedback!==state){
      run.feedback=state;el.textContent=state;
      el.className='kk-meter'+(state==='On pitch'?' ok':state.startsWith('Aim')?' off':'');
    }
  }
  const y=document.getElementById('kk-you'),t=document.getElementById('kk-target');
  const voice=heard?run.voice:'–',target=next?kkName(next.m):'–';
  if(y&&y.textContent!==voice)y.textContent=voice;
  if(t&&t.textContent!==target)t.textContent=target;
}
/* timed lyrics for a real song: the line being sung now, and the next one */
function kkDisplayLyric(line){
  const romaji=KK.lyr?.romaji;
  return romaji&&Object.hasOwn(romaji,line)&&romaji[line]||line;
}
function kkLyricReal(now,duration){
  const el=document.getElementById('kk-lyric'),transcript=document.getElementById('kk-timed-transcript'),L=KK.lyr,R=KK.run;
  if(!R||!L||L.none||(!el&&!transcript))return;
  const isTimed=kkTimed();
  const refLines=!isTimed&&L.referenceLines?.length?L.referenceLines:null;
  const lines=isTimed?kkTimedLines():refLines?refLines:(L.plain||[]).map(text=>({text}));
  if(!lines?.length)return;
  const hasTimestamps=isTimed||!!refLines;
  const st=now+0.25+(L.base||0)+(KK.lyrOff||0);
  if(R.lk!==''&&R.lastLyricTime===st)return;
  R.lastLyricTime=st;
  let i=-1;
  if(hasTimestamps){
    let lo=0,hi=lines.length;
    while(lo<hi){
      const mid=(lo+hi)>>>1;
      if(lines[mid].t<=st)lo=mid+1;
      else hi=mid;
    }
    i=lo-1;
  }else{
    const dur=Number.isFinite(duration)&&duration>5?duration:(R.end>5?R.end:180);
    const nonEmpty=lines.map((l,idx)=>l.text?idx:-1).filter(idx=>idx>=0);
    if(nonEmpty.length){
      const frac=Math.max(0,Math.min(0.9999,(now+(KK.lyrOff||0))/dur));
      i=nonEmpty[Math.floor(frac*nonEmpty.length)];
    }
  }
  /* Round 5: Live karaoke sweep (word-synced when available, smooth syllable-paced otherwise) + intro countdown */
  if(transcript&&hasTimestamps){
    const badge=document.getElementById('kk-intro-cd');
    if(i<0){
      const firstL=lines.find(l=>l.text);
      const wait=firstL?Math.ceil(firstL.t-st):0;
      if(badge){
        if(wait>1){badge.hidden=false;badge.style.display='';badge.textContent=`♪ Starts in ${wait}s`}
        else{badge.hidden=true;badge.style.display='none'}
      }
    }else if(badge){badge.hidden=true;badge.style.display='none'}
    if(i>=0&&lines[i]?.text){
      const curL=lines[i];
      let nxtIdx=i+1;while(nxtIdx<lines.length&&!lines[nxtIdx].text)nxtIdx++;
      const nxtL=lines[nxtIdx];
      let frac=0;
      if(curL.words?.length>1){
        const w0=curL.words[0].t,wEnd=(nxtL?Math.min(nxtL.t,curL.words[curL.words.length-1].t+0.8):curL.words[curL.words.length-1].t+0.8);
        frac=Math.max(0,Math.min(1,(st-w0)/Math.max(0.4,wEnd-w0)));
      }else{
        const span=Math.max(0.6,Math.min(10,(nxtL?nxtL.t:curL.t+4)-curL.t));
        frac=Math.max(0,Math.min(1,(st-curL.t)/span));
      }
      const actRow=transcript.querySelector('[aria-current="true"]');
      if(actRow)actRow.style.setProperty('--lp',frac.toFixed(3));
    }
  }
  if(R.lk!==String(i)){
    const cur=lines[i];
    let following=i+1;
    while(following<lines.length&&!lines[following].text)following++;
    const next=lines[following];
    if(transcript){
      const rows=transcript.querySelectorAll('[data-kk-line]');
      let active=null;
      for(const row of rows){
        const idx=Number(row.dataset.kkLine);
        const isCur=!!cur?.text&&idx===i;
        if(isCur){row.setAttribute('aria-current','true');active=row}
        else row.removeAttribute('aria-current');
        row.classList.toggle('kk-past',i>=0&&idx<i);
      }
      if(KK.follow!==false){
        if(active){
          const top=transcript.scrollTop+active.getBoundingClientRect().top-transcript.getBoundingClientRect().top-(transcript.clientHeight-active.offsetHeight)/2;
          transcript.scrollTo({top:Math.max(0,top),behavior:'smooth'});
        }else if(i<0)transcript.scrollTop=0;
      }
    }
    R.lk=String(i);R.wordIndex=-1;
    if(el){
      const visible=cur?.text?kkDisplayLyric(cur.text):'';
      const words=visible.split(/\s+/).filter(Boolean);
      const timed=hasTimestamps&&words.length>0&&cur?.words?.length===words.length&&cur.words.every(word=>word.t>=cur.t&&(!next||word.t<next.t));
      if(timed){R.wordTimes=cur.words.map(word=>word.t);R.wordEnds=R.wordTimes.map((t,k)=>R.wordTimes[k+1]??Math.min(t+1.2,next?next.t:t+1.2))}
      else{R.wordTimes=[];R.wordEnds=[]}
      const english=cur?.text?kkTr(cur.text):'';
      const translation=english&&kkSongName(english)!==kkSongName(visible)?english:'';
      el.innerHTML=`${words.length?`<div class="now-line${timed?' kk-word-line':''}" aria-current="true">${timed?words.map(word=>`<span>${esc(word)}</span>`).join(' '):esc(visible)}</div>`:next?`<div class="kk-next">Next · ${esc(kkDisplayLyric(next.text))}</div>`:'<div class="mut">♪</div>'}
        ${translation?`<div class="kk-tr">${esc(translation)}</div>`:''}`;
    }
  }
  if(!el||!hasTimestamps)return;
  let index=-1;
  while(R.wordTimes?.[index+1]<=st)index++;
  const spans=el.querySelectorAll('.kk-word-line span');
  if(index>=0&&spans[index]){const a=R.wordTimes[index],b=R.wordEnds?.[index]??a+0.4;spans[index].style.setProperty('--p',Math.round(Math.max(0,Math.min(1,(st-a)/Math.max(0.05,b-a)))*100)+'%')}
  if(R.wordIndex===index)return;
  R.wordIndex=index;
  spans.forEach((span,k)=>{
    span.classList.toggle('sung',k<index);span.classList.toggle('now',k===index);if(k!==index)span.style.removeProperty('--p');
  });
}
