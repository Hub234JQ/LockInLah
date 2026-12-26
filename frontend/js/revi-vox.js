// VOICEVOX Engine's local HTTP interface. Never follow redirects or cache speech.
window.reviVox = (() => {
  const base = 'http://127.0.0.1:50021';
  async function request(path, options, signal) {
    const response = await fetch(base + path, {
      ...options, signal, credentials:'omit', redirect:'error', cache:'no-store', referrerPolicy:'no-referrer'
    });
    if (!response.ok) throw Error('VOICEVOX returned HTTP ' + response.status);
    return response;
  }
  async function speakers(signal) {
    const list = await (await request('/speakers', {}, signal)).json();
    const voices = list.flatMap(person => person.styles.filter(s =>
      (!s.type || s.type === 'talk' || s.type === 'streaming_talk') && Number.isSafeInteger(s.id) && s.id >= 0
    ).map(s => ({id:s.id, credit:person.name, name:person.name + ' · ' + s.name, localService:true})));
    if (!voices.length) throw Error('No speaking voices installed');
    return voices;
  }
  async function render(text, id, rate, pitch, signal) {
    if (!Number.isSafeInteger(id) || id < 0) throw Error('Select a speaker.');
    const query = await (await request('/audio_query?speaker='+id+'&text='+encodeURIComponent(text), {method:'POST'},signal)).json();
    query.speedScale = Math.max(.5, Math.min(2, rate));
    query.pitchScale = Math.max(-.15, Math.min(.15, Math.log2(pitch)*.45));
    const response = await request('/synthesis?speaker='+id, {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(query)
    },signal);
    const wav = await response.blob();
    if (wav.size < 44 || !wav.type.startsWith('audio/')) throw Error('Invalid audio');
    return wav;
  }
  async function play(text, voice, rate, pitch, signal, onStart) {
    const wav = await render(text,voice.id,rate,pitch,signal);
    signal.throwIfAborted();
    const url = URL.createObjectURL(wav), audio = new Audio(url);
    let abort;
    try {
      await new Promise((resolve,reject)=>{
        abort=()=>reject(signal.reason);
        signal.addEventListener('abort',abort,{once:true});
        audio.onplaying=onStart;
        audio.onended=resolve;
        audio.onerror=()=>reject(Error('Audio playback failed'));
        audio.play().catch(reject);
      });
    } finally {
      signal.removeEventListener('abort',abort);
      audio.pause(); audio.removeAttribute('src'); URL.revokeObjectURL(url);
    }
  }
  return {speakers,render,play};
})();
