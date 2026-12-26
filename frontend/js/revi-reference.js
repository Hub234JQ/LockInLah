// Only the two playback multipliers are kept. The media stays on this device.
window.reviReference = (() => {
  const hz = 16000, step = 640;
  function analyse(samples) {
    const frames = [];
    for (let i = 0; i + step <= samples.length; i += step) {
      let energy = 0;
      for (let j = 0; j < step; j += 2) energy += samples[i+j] ** 2;
      if (energy < .004) { frames.push(0); continue; }
      let best = .63, pitch = 0;
      for (let lag = 40; lag <= 200; lag++) {
        let xy = 0, xx = 0, yy = 0;
        for (let j = 0; j < step-lag; j += 2) {
          const x = samples[i+j], y = samples[i+j+lag];
          xy += x*y; xx += x*x; yy += y*y;
        }
        const score = 2*xy/(xx+yy);
        if (score > best + .025) { best = score; pitch = hz/lag; }
      }
      frames.push(pitch);
    }
    // Choose the ten-second window with the most periodic speech.
    const width = Math.min(250,frames.length);
    let start = 0, count = 0, max = 0;
    frames.forEach((f,i) => {
      count += Number(!!f) - Number(!!frames[i-width]);
      if (i >= width-1 && count > max) { max = count; start = i-width+1; }
    });
    if (max < Math.max(20,width*.12)) throw Error('No clear voice found. Choose a recording with less background noise.');
    const voiced = frames.slice(start,start+width).filter(Boolean).sort((a,b)=>a-b);
    const median = voiced[Math.floor(voiced.length/2)];
    // SpeechSynthesis multipliers are relative to the device's own speaker.
    return {pitch:Math.max(.76,Math.min(1.16,Math.sqrt(median/210))),
      rate:Math.max(.78,Math.min(1.03,.75+.32*max/width)), start:start*step, length:width*step};
  }
  function wav(samples) {
    const buffer = new ArrayBuffer(44+samples.length*2), d = new DataView(buffer);
    const label = (i,s) => [...s].forEach((c,j)=>d.setUint8(i+j,c.charCodeAt(0)));
    label(0,'RIFF'); d.setUint32(4,buffer.byteLength-8,true); label(8,'WAVEfmt ');
    d.setUint32(16,16,true); d.setUint16(20,1,true); d.setUint16(22,1,true);
    d.setUint32(24,hz,true); d.setUint32(28,2*hz,true); d.setUint16(32,2,true);
    d.setUint16(34,16,true); label(36,'data'); d.setUint32(40,samples.length*2,true);
    samples.forEach((v,i)=>d.setInt16(44+i*2,32767*Math.max(-1,Math.min(1,v)),true));
    return new Blob([buffer],{type:'audio/wav'});
  }
  async function extract(file,signal,progress) {
    // Decode in real time so even long videos have a bounded memory footprint.
    const ctx = new AudioContext({sampleRate:hz}), audio = new Audio();
    const url = URL.createObjectURL(file), samples = new Float32Array(25*hz);
    let node, timer, used=0;
    try {
      audio.src = url;
      node = ctx.createScriptProcessor(2048,1,1);
      ctx.createMediaElementSource(audio).connect(node);
      node.connect(ctx.destination); // output buffers remain silent
      await new Promise((resolve,reject)=>{
        timer=setTimeout(()=>reject(Error('The audio took too long to load.')),40000);
        audio.onended=resolve;
        audio.onerror=()=>reject(Error('This browser could not decode the file.'));
        signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
        node.onaudioprocess=e=>{
          if (audio.paused || audio.readyState<2) return;
          const data=e.inputBuffer.getChannelData(0).subarray(0,samples.length-used);
          samples.set(data,used); used+=data.length;
          progress(Math.floor(used/hz));
          if (used===samples.length) resolve();
        };
        Promise.all([ctx.resume(),audio.play()]).catch(reject);
      });
      const {pitch,rate,start,length}=analyse(samples.subarray(0,used));
      return {pitch,rate,clip:wav(samples.subarray(start,start+length))};
    } finally {
      clearTimeout(timer); audio.pause(); audio.removeAttribute('src'); audio.load();
      node?.disconnect(); URL.revokeObjectURL(url); void ctx.close();
    }
  }
  return {extract,analyse};
})();
