// English speech runs in this worker. Fetch only the runtime, model and voice files.
let model;
async function load() {
  const {KokoroTTS}=await import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js');
  return KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{
    device:'wasm', dtype:'q8', progress_callback:p=>{
      if (p.status==='progress' && p.file?.endsWith('.onnx')) {
        const percent=Math.floor(p.progress);
        if (Number.isFinite(percent) && percent!==load.last) {
          load.last=percent;
          postMessage({percent});
        }
      }
    }
  });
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
