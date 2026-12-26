// Only contact the local engine after the user asks. Results stay in the mounted panel.
window.aiDiagnosticsMount = function mountAI(body) {
  const vox=window.reviVox;
  const labels={engine:'Engine version',voices:'Site access & speakers',speech:'Speech generation',audio:'Browser playback'};
  body.innerHTML=`<section class="card" style="padding:clamp(14px,3vw,24px);display:grid;gap:16px;overflow-wrap:anywhere">
    <div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:12px">
      <div><h3 style="margin:0">VOICEVOX diagnostics</h3><small class="mut">This device · 127.0.0.1:50021</small></div>
      <button class="btn" type="button" data-check>Run checks</button>
    </div>
    <p class="mut" role="status" style="margin:0">Check the connection and generate a short Japanese greeting locally. Press Play sample to hear it.</p>
    <dl style="margin:0">${Object.entries(labels).map(([id,label])=>`<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 14px;border-top:1px solid var(--line);padding:12px 0">
      <dt>${label}</dt><dd class="mut" data-result="${id}" style="margin:0">Not checked</dd></div>`).join('')}</dl>
    <div hidden data-player><p style="margin:0 0 8px" data-voice></p>
      <audio controls preload="metadata" aria-label="Play sample" style="width:100%;display:block"></audio>
    </div>
    <div class="row" style="gap:10px;flex-wrap:wrap">
      <a class="chip" href="http://127.0.0.1:50021/version" target="_blank" rel="noopener noreferrer">Open version</a>
      <a class="chip" href="http://127.0.0.1:50021/setting" target="_blank" rel="noopener noreferrer">Engine settings</a>
    </div>
    <details><summary style="cursor:pointer">Connection help</summary>
      <p>If Open version fails, start VOICEVOX on this device and wait for it to load. If a version appears, allow local network access in your browser.</p>
      <p>In Engine settings, keep localapps, add <code data-origin></code> to Allow Origin, then save and restart the engine.</p>
    </details>
    <div style="border-top:1px solid var(--line);padding-top:16px">
      <h4 style="margin:0">Windows startup</h4>
      <p class="mut">The browser cannot inspect Windows shortcuts. Run this helper to check the shortcut, engine files and process. It asks before starting the engine once.</p>
      <a class="btn alt" download="Diagnose-VoiceVox-v3.cmd" href="./tools/Diagnose-VoiceVox-v3.cmd">Download Windows diagnostic</a>
    </div>
  </section>`;
  const find=q=>body.querySelector(q);
  find('[data-origin]').textContent=location.origin;
  const run=find('[data-check]'), status=find('[role=status]'), player=find('[data-player]'), audio=find('audio');
  const result=(key,value)=>{find('[data-result='+key+']').textContent=value};
  let url, job;
  const clear=()=>{
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    player.hidden=true;
    if(url)URL.revokeObjectURL(url);
    url=null;
  };
  const observer=new MutationObserver(()=>{
    if(body.isConnected && body.contains(run))return;
    observer.disconnect();
    job?.abort();
    clear();
  });
  observer.observe(document.getElementById('app'),{childList:true,subtree:true});
  audio.onplaying=()=>{result('audio','Playing');status.textContent='If you hear nothing, check the tab volume and audio output device.'};
  audio.onended=()=>{result('audio','Playback finished');status.textContent='Sample playback finished. Try Test voice in Revi.'};
  audio.onerror=()=>{if(url){result('audio','Playback failed');status.textContent='The engine returned audio, but the browser could not play it.'}};
  run.onclick=async()=>{
    if(run.disabled)return;
    run.disabled=true;
    run.textContent='Checking…';
    clear();
    job=new AbortController();
    const timeout=ms=>AbortSignal.any([job.signal,AbortSignal.timeout(ms)]);
    for(const key of Object.keys(labels))result(key,'Waiting');
    let step='engine';
    try{
      status.textContent='Connecting to the local engine…';
      result(step,'Checking…');
      const version=await vox.version(timeout(8000));
      result(step,version);
      step='voices';
      result(step,'Checking…');
      const voices=await vox.speakers(timeout(10000));
      result(step,'Allowed · '+new Set(voices.map(v=>v.credit)).size+' speakers');
      let cfg={};
      try{cfg=JSON.parse(localStorage.getItem('rq-noema-settings'))||{}}catch{}
      const saved=cfg['vox_'+(cfg.sessionStyle||'anime')]||cfg.voxDefault;
      const voice=voices.find(v=>v.id===saved?.id)||voices[0];
      const description=voice.speaker+' · '+voice.expression;
      step='speech';
      status.textContent='Generating a greeting with '+description+'…';
      result(step,'Checking…');
      const sample=await vox.render('こんにちは、レヴィです。',voice.id,1,1,timeout(60000));
      job.signal.throwIfAborted();
      result(step,'Sample ready');
      step='audio';
      result(step,'Press play below');
      find('[data-voice]').textContent=description+' · VOICEVOX:'+voice.credit;
      url=URL.createObjectURL(sample);
      audio.src=url;
      player.hidden=false;
      status.textContent=(saved && voice.id!==saved.id?'Saved voice unavailable. Using a test speaker. ':'')+'Press play below to check your sound.';
    }catch(error){
      if(job.signal.aborted)return;
      result(step,error.name==='TimeoutError'?'Timed out':'Failed');
      const keys=Object.keys(labels);
      for(const key of keys.slice(keys.indexOf(step)+1))result(key,'Skipped');
      status.textContent=step==='engine'?'Open version below to distinguish an offline engine from blocked site access.':
        step==='voices'?'The engine responded, but no usable speaker list was returned. Check the engine window and site access.':vox.failure(error);
      if(step==='speech'){
        try{await vox.version(timeout(4000))}
        catch{if(!job.signal.aborted){result('engine','Connection lost');status.textContent='The engine stopped responding during speech generation. Check its window or run the Windows diagnostic.'}}
      }
    }finally{
      run.disabled=false;
      run.textContent='Run again';
    }
  };
};
