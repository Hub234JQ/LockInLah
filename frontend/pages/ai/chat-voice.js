/* ---------- talk to Revi inside the small chat ----------
   Tap the microphone and speak. Your words appear, are sent when you stop, and the answer is read out. Tap again to stop at any time.
   Revi's own page has its own listening and voice (frontend/js/noema.js); both share the voice you picked there. */
const CHV={rec:null,turn:0,timer:0};
const chvPick=()=>{const c=lsr('rq-noema-settings',{});return c&&typeof c==='object'?c:{}};
/* the line above the typing box: mode is listen, wait, speak, note or nothing */
function chvShow(mode='',text=''){
  const pan=document.getElementById('chatpanel'),mic=document.getElementById('chvoice');if(!pan)return;
  let bar=document.getElementById('chv');
  if(!bar){bar=document.createElement('div');bar.id='chv';bar.className='chv';bar.setAttribute('role','status');bar.innerHTML='<i aria-hidden="true"><b></b><b></b><b></b></i><span></span><button type="button" class="chip">Stop</button>';bar.querySelector('button').onclick=()=>chatVoiceStop();pan.querySelector('.chf').before(bar)}
  clearTimeout(CHV.timer);bar.hidden=!mode;bar.dataset.mode=mode;bar.querySelector('span').textContent=text;bar.querySelector('button').textContent=mode==='note'?'OK':'Stop';
  const on=mode==='listen';if(mic){mic.classList.toggle('on',on);mic.setAttribute('aria-pressed',on);mic.title=on?'Stop listening':NEW_DESIGN?'Speak your question':'Talk to Revi';mic.setAttribute('aria-label',mic.title)}
  updateChatJump?.();
}
function chatVoiceStop(){
  CHV.turn++;const r=CHV.rec;CHV.rec=null;try{r?.abort()}catch{}
  if(CHV.talking){CHV.talking=false;try{speechSynthesis.cancel()}catch{}}
  if(!document.getElementById('chv')?.hidden)chvShow();
}
function chatVoice(){
  if(CHV.rec){try{CHV.rec.stop()}catch{chatVoiceStop()}return} // a second tap: send what was heard so far
  if(CHV.talking){chatVoiceStop();return}
  if(ASKING){chvShow('note','Wait for the answer to finish first.');return}
  const SR=vcRecognition();if(!SR){chvShow('note','This browser cannot listen. Open the site in Chrome or Edge, or type your question.');return}
  chatVoiceStop();const turn=CHV.turn,rec=new SR(),box=document.getElementById('askin'),before=box?.value||'';let heard='',bad='';
  CHV.rec=rec;rec.lang=navigator.language||'en-US';rec.interimResults=true;
  const mine=()=>CHV.rec===rec&&CHV.turn===turn;
  rec.onresult=e=>{if(!mine())return;heard=Array.from(e.results).map(r=>r[0].transcript).join(' ').replace(/\s+/g,' ').trim();if(box){box.value=heard;box.dispatchEvent(new Event('input',{bubbles:true}))}};
  rec.onerror=e=>{bad=e.error==='no-speech'||e.error==='aborted'?'':e.error==='not-allowed'||e.error==='service-not-allowed'?'The microphone is blocked. Allow it in the browser’s site settings, then try again.':e.error==='audio-capture'?'No microphone was found.':e.error==='network'?reviMic.net():'Listening stopped. Try again, or type your question.'};
  rec.onend=()=>{
    if(!mine())return;CHV.rec=null;
    if(box){box.value=heard?'':before;box.dispatchEvent(new Event('input',{bubbles:true}))}
    if(heard){void chvAsk(heard,turn);return}
    if(bad){chvShow('note',bad);return}
    chvShow('wait','I did not hear anything. Checking your microphone…');reviMic.why().then(t=>{if(CHV.turn===turn&&!CHV.rec)chvShow('note',t)});
  };
  chvShow('listen','Listening… tap the microphone when you are done');
  try{rec.start()}catch{CHV.rec=null;chvShow('note','Listening could not start. Try again.')}
}
async function chvAsk(text,turn){
  chvShow('wait','Thinking…');const n=CHAT.m.at(-1)?.time;
  const answer=await ask(text);if(CHV.turn!==turn)return;
  const last=CHAT.m.at(-1),said=typeof answer==='string'?answer:last&&last.role==='assistant'&&last.time!==n&&!last.err&&!last.pending?last.content:'';
  if(!said){
    if(VIEW==='noema'||!CHATOPEN){chvShow();return}
    if(last&&last.time===n&&!SAMPLE){const box=document.getElementById('askin');if(box)box.value=text;chvShow('note','Connect an AI in Settings first. Your question is in the box.')}else chvShow();
    return;
  }
  await chvSpeak(said,turn);if(CHV.turn===turn)chvShow();
}
/* read one sentence at a time: some browsers cut a long text off in the middle */
async function chvSpeak(text,turn){
  const set=chvPick(),synth=window.speechSynthesis;if(!synth||set.voice===false)return;
  const plain=String(text).replace(/```[\s\S]*?```/g,' The code is on the screen. ').replace(/https?:\/\/\S+/g,'').replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/^\s*[-*•]\s+/gm,'').replace(/[*_#>~`|]/g,' ').replace(/([^.!?:])\n+/g,'$1. ').replace(/\s+/g,' ').trim();
  const parts=(plain.match(/[^.!?。！？]+[.!?。！？]*\s*/g)||[]).reduce((a,s)=>{const l=a.length-1;if(l>=0&&(a[l]+s).length<170)a[l]+=s;else a.push(s);return a},[]);if(!parts.length)return;
  const all=synth.getVoices().filter(v=>/^en/i.test(v.lang)),voice=all.find(v=>v.name===set.voiceName)||all.find(v=>/natural/i.test(v.name))||all.find(v=>/UK English Female|Samantha|Zira/i.test(v.name))||all[0];
  CHV.talking=true;chvShow('speak','Reading the answer');
  for(const part of parts){
    if(CHV.turn!==turn||!CHV.talking)break;
    const bad=await new Promise(done=>{const u=new SpeechSynthesisUtterance(part);CHV.u=u;const t=setTimeout(()=>{synth.cancel();done(true)},8000+part.length*160);u.onend=()=>{clearTimeout(t);done(false)};u.onerror=()=>{clearTimeout(t);done(true)};if(voice)u.voice=voice;u.lang=voice?.lang||'en-US';u.rate=Number(set.rate)||1;if(synth.paused)synth.resume();synth.speak(u)});
    if(bad)break;
  }
  if(CHV.turn===turn)CHV.talking=false;
}
addEventListener('pagehide',()=>chatVoiceStop());
