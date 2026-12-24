/* K Sing full screen: the video fills the screen with two big lyric lines over it, like a karaoke machine */
const kkFullOn=()=>document.body.classList.contains('kk-full');
let kkFullTimer=0,kkFullIdle=0;
function kkFull(on=!kkFullOn()){
  if(on===kkFullOn())return;
  document.body.classList.toggle('kk-full',on);
  clearInterval(kkFullTimer);clearTimeout(kkFullIdle);document.body.classList.remove('kk-quiet');
  if(on){
    document.activeElement?.blur?.();
    document.documentElement.requestFullscreen?.().then(()=>screen.orientation?.lock?.('landscape').catch(()=>{})).catch(()=>{});
    /* stays on from song to song, and closes by itself when nothing is playing */
    let away=0;
    kkFullTimer=setInterval(()=>{away=KK.run?.video&&app.querySelector('.kk-video-frame')?0:away+1;if(away>8||VIEW!=='arcade')kkFull(false)},1000);
    kkFullWake();
  }else if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
  if(KK.run)KK.run.tvKey='';
}
/* the buttons hide after a while so only the video and the words are left */
function kkFullWake(){
  if(!kkFullOn())return;
  document.body.classList.remove('kk-quiet');clearTimeout(kkFullIdle);
  kkFullIdle=setTimeout(()=>{if(kkFullOn()&&!app.querySelector('.kk-tv-bar:focus-within'))document.body.classList.add('kk-quiet')},3500);
}
for(const type of ['pointermove','pointerdown','keydown'])document.addEventListener(type,kkFullWake,{passive:true});
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&kkFullOn())kkFull(false)});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&kkFullOn()&&!document.querySelector('.ov-mbd,.modal')){event.preventDefault();kkFull(false)}
});
const KK_FULL_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
const kkFullButton=()=>`<button type="button" data-arc="kk-full" aria-label="Full screen" title="Full screen with lyrics">${KK_FULL_ICON}</button>`;
/* sits inside the video frame and only shows in full screen */
function kkTvHTML(run,track){
  const artist=track?.artist||track?.anime||'';
  return `<div class="kk-tv">
    <div class="kk-tv-top"><div class="kk-tv-song"><b>${esc(run.P.title)}</b>${artist?`<span>${esc(artist)}</span>`:''}</div>
      <div class="kk-tv-bar">${kmButton()}<button type="button" data-arc="kk-play-toggle" aria-label="Pause or play" title="Pause or play">${KK_ICON.pause}</button><button type="button" data-arc="kk-next-song" aria-label="Next song" title="Next song">${KK_ICON.next}</button><button type="button" data-arc="kk-full" aria-label="Leave full screen" title="Leave full screen">✕</button></div></div>
    <div class="kk-tv-words" aria-hidden="true"><div class="kk-tv-line"></div><div class="kk-tv-line two"></div></div></div>`;
}
const kkSoundOnly=(run,track)=>`<div class="kk-video-frame kk-sound-only">${kkTvHTML(run,track)}</div>`;
/* Which two lines to show, and how much of the current one has been sung (0 to 1 for each word).
   The two lines take turns: when one is finished, the line after next takes its place. */
function kkTvLines(lines,st){
  const list=lines.filter(line=>line.text);
  let i=-1;while(i+1<list.length&&list[i+1].t<=st)i++;
  const cur=Math.max(0,i),show=[list[cur],list[cur+1]];
  if(cur%2)show.reverse();
  return {index:i,show,current:i<0?null:list[i],next:list[i+1],wait:i<0&&list[0]?list[0].t-st:0};
}
const kkTvWords=text=>/[\u3040-\u30ff\u3400-\u9fff]/.test(text)&&!/\s/.test(text.trim())?[...text.trim()]:text.trim().split(/\s+/).filter(Boolean);
function kkTvSung(line,next,words,st){
  /* the song file has a time for every word */
  if(line.words?.length===words.length&&words.length>1)return words.map((_,k)=>{
    const a=line.words[k].t,b=line.words[k+1]?.t??Math.min(a+1.2,next?.t??a+1.2);return Math.max(0,Math.min(1,(st-a)/Math.max(.08,b-a)));
  });
  /* only the line has a time: move across at a normal singing pace, never past the next line */
  const size=words.map(word=>word.length+1),total=size.reduce((a,b)=>a+b,0);
  const span=Math.max(.6,Math.min((next?.t??line.t+6)-line.t-.1,Math.max(1.6,total*(words.length===total/2?.14:.13))));
  let done=Math.max(0,Math.min(1,(st-line.t)/span))*total;
  return size.map(n=>{const part=Math.max(0,Math.min(1,done/n));done-=n;return part});
}
function kkTvTick(run,now,duration){
  if(!kkFullOn())return;
  const box=app.querySelector('.kk-tv-words');if(!box)return;
  const L=KK.lyr,timed=L&&!L.none&&kkTimed();
  let lines=!L||L.none?[]:timed?kkTimedLines():L.referenceLines?.length?L.referenceLines:null;
  if(!lines){ /* words without times: share them out over the song */
    const plain=(L.plain||[]).filter(Boolean),total=Number.isFinite(duration)&&duration>5?duration:180;
    lines=run.tvPlain?.L===L&&run.tvPlain.total===total?run.tvPlain.lines:plain.map((text,k)=>({text,t:k*total/plain.length}));run.tvPlain={L,total,lines};
  }
  const st=now+.25+(timed||L?.referenceLines?.length?L.base||0:0)+(KK.lyrOff||0),view=kkTvLines(lines,st);
  box.hidden=!!run.hold||!lines.length;if(box.hidden){run.tvKey='';return}
  const key=view.index+'|'+(L.romaji?1:0)+'|'+lines.length,rows=box.querySelectorAll('.kk-tv-line');
  if(run.tvKey!==key){
    run.tvKey=key;
    rows.forEach((row,k)=>{
      const line=view.show[k],text=line?kkDisplayLyric(line.text):'';
      if(row.dataset.text!==text){row.dataset.text=text;const words=kkTvWords(text),gap=/\s/.test(text)?' ':'';row.innerHTML=words.map(word=>`<span data-w="${esc(word)}">${esc(word)}</span>`).join(gap);row.style.setProperty('--long',Math.min(1.9,Math.max(1,text.length/(gap?30:16))).toFixed(2))}
      row.classList.toggle('now',!!line&&line===view.current);
      row.querySelectorAll('span').forEach(span=>span.style.setProperty('--w','0%'));
    });
  }
  if(view.current){
    const row=rows[view.show.indexOf(view.current)],spans=row?.querySelectorAll('span')||[];
    kkTvSung(view.current,view.next,[...spans].map(span=>span.dataset.w),st).forEach((part,k)=>spans[k].style.setProperty('--w',(part*100).toFixed(1)+'%'));
  }
  const dots=view.wait>0&&view.wait<=4?'●'.repeat(Math.ceil(view.wait)):'';
  if(box.dataset.dots!==dots)box.dataset.dots=dots;
}
