/* Scores a run of frames with Netflix's VMAF (frontend/libraries/vmaf). Gets brightness planes only: 100 = looks the same. */
let ready;
const load = module => ready ||= (async () => {
  const quiet = new Proxy({}, { get: (_, name) => name === 'proc_exit' ? () => { throw Error('VMAF stopped'); } : () => name === 'clock_time_get' ? 0 : 8 });
  const instance = await WebAssembly.instantiate(module, { wasi_snapshot_preview1: quiet });
  instance.exports._initialize?.(); return instance.exports;
})();
self.onmessage = async ({ data: { module, width, height, pairs } }) => {
  try {
    const v = await load(module), size = width * height;
    if (v.begin(width, height)) throw Error('VMAF could not start');
    for (const [before, after] of pairs) {
      new Uint8Array(v.memory.buffer, v.buffer(0), size).set(before); new Uint8Array(v.memory.buffer, v.buffer(1), size).set(after);
      if (v.frame()) throw Error('VMAF could not read a frame');
    }
    v.finish(); const score = v.mean(); v.end();
    if (!(score >= 0)) throw Error('VMAF gave no score');
    self.postMessage({ score });
  } catch (e) { ready = null; self.postMessage({ error: String(e?.message || e) }); }
};
