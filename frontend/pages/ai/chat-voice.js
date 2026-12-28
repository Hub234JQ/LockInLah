/* ---------- talk to Revi inside the small chat ----------
   Tap the microphone and speak. Your words appear, are sent when you stop, and the answer is read out. Tap again to stop at any time.
   Revi's own page has its own listening and voice (frontend/js/noema.js); both share the voice you picked there. */
const CHV={rec:null,turn:0,timer:0};
const chvAuto=()=>ls.get('revi-quick-read',false);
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
  if(CHV.talking){CHV.talking=false;window.reviSpeech?.stop()}
  if(!document.getElementById('chv')?.hidden)chvShow();
}
function chatVoice(cont){cont=cont===true;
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
    if(cont&&!bad){chvShow();return} // a quiet pause ends the conversation
    if(bad){chvShow('note',bad);return}
    chvShow('wait','I did not hear anything. Checking your microphone…');reviMic.why().then(t=>{if(CHV.turn===turn&&!CHV.rec)chvShow('note',t)});
  };
  chvShow('listen',cont?'Your turn… speak, or tap Stop to end':'Listening… tap the microphone when you are done');
  try{rec.start()}catch{CHV.rec=null;chvShow('note','Listening could not start. Try again.')}
}
async function chvAsk(text,turn){
  chvShow('wait','Thinking…');const n=CHAT.m.at(-1)?.time;
  CHV.voiceAsk=true;let answer;try{answer=await ask(text)}finally{setTimeout(()=>{CHV.voiceAsk=false},800)}if(CHV.turn!==turn)return;
  const last=CHAT.m.at(-1),said=typeof answer==='string'?answer:last&&last.role==='assistant'&&last.time!==n&&!last.err&&!last.pending?last.content:'';
  if(!said){
    if(VIEW==='noema'||!CHATOPEN){chvShow();return}
    if(last&&last.time===n&&!SAMPLE){const box=document.getElementById('askin');if(box)box.value=text;chvShow('note','Connect an AI in Settings first. Your question is in the box.')}else chvShow();
    return;
  }
  await chvSpeak(said,turn);
}
async function chvSpeak(text,turn,manual=false,typed=false){
  if(!CHATOPEN||turn!==CHV.turn)return;
  const reader=window.reviSpeech;
  if(!reader){chvShow('note','Voice is still loading. Try Listen again.');return}
  /* already being read sentence by sentence as it was written: wait for that instead of starting again */
  const st=!manual&&CH_STREAM?.done&&CH_STREAM.text===text?CH_STREAM:null;
  if(st){CH_STREAM=null;st.claimed=true;CHV.talking=true;chvShow();const message=await st.done.catch(()=>'');if(turn!==CHV.turn)return;CHV.talking=false;if(message)chvShow('note',message);else if(typed)chvShow();else chvAgain(turn);return}
  if(!manual&&!reader.enabled()){if(!typed)chvAgain(turn);return}
  CHV.talking=true;chvShow(); // no 'Reading the answer' bar: tap the mic to stop her
  let message;
  try{message=await reader.read(text)}
  catch{message='Could not read this answer. Check your voice in Revi settings.'}
  if(turn!==CHV.turn)return;
  CHV.talking=false;
  if(message)chvShow('note',message);else if(manual||typed)chvShow();else chvAgain(turn); // only a spoken question opens the mic again
}
/* keep the conversation going: listen again after Revi answers, until a quiet pause or Stop */
function chvAgain(turn){
  if(!CHATOPEN||turn!==CHV.turn){chvShow();return}
  chvShow('wait','…');setTimeout(()=>{if(turn===CHV.turn&&!CHV.rec&&!CHV.talking&&!ASKING&&CHATOPEN)chatVoice(true);else if(turn===CHV.turn)chvShow()},350);
}
addEventListener('pagehide',()=>chatVoiceStop());
