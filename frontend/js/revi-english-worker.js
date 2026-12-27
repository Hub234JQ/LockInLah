// English speech runs in this worker. Fetch only the runtime, model and voice files.
let model;
async function load() {
  const {KokoroTTS}=await import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js');
  // A laptop graphics card (WebGPU) speaks many times faster; it needs the full-size model (about 310 MB, once).
  let gpu=false;
  try { gpu=!!(await navigator.gpu?.requestAdapter()) && !self.navigator.userAgent.match(/Android|iPhone|iPad/i) && !self.navigator.connection?.saveData; } catch {}
  const load1=opt=>KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{...opt, progress_callback:p=>{
      if (p.status==='progress' && p.file?.endsWith('.onnx')) {
        const percent=Math.floor(p.progress);
        if (Number.isFinite(percent) && percent!==load.last) {
          load.last=percent;
          postMessage({percent});
        }
      }
    }
  });
  if (gpu) { try { return await load1({device:'webgpu',dtype:'fp32'}); } catch {} }
  return load1({device:'wasm',dtype:'q8'});
}
let queue=Promise.resolve();
self.onmessage=({data:{id,text,voice,speed}})=>{
  queue=queue.then(async()=>{
    try {
      model ??= await load();
      const audio=await model.generate(text,{voice,speed});
      postMessage({id,wav:audio.toBlob()});
    } catch {
      postMessage({id,error:true});
    }
  });
};
