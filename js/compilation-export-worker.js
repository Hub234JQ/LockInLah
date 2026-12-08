const coreBase = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd/';
const coreScript = coreBase + 'ffmpeg-core.js';

/* Output size for each quality choice. "copy" keeps the original video without re-encoding. */
const SIZES = { fast: [640, 360, 28], standard: [960, 540, 25], high: [1280, 720, 23] };

self.onmessage = async ({ data }) => {
  const clips = Array.isArray(data) ? data : data.clips;
  let quality = (Array.isArray(data) ? 'standard' : data.quality) || 'standard';
  try {
    importScripts(coreScript);
    const core = await createFFmpegCore({
      mainScriptUrlOrBlob: coreScript + '#' + btoa(JSON.stringify({ wasmURL: coreBase + 'ffmpeg-core.wasm' }))
    });
    const { FS } = core;
    let message = '';
    core.setLogger(({ message: line }) => { message = line; });

    /* progress inside the clip being encoded, so the page can show time left */
    let current = 0, currentLength = 1, lastSent = 0;
    if (core.setProgress) core.setProgress(({ time }) => {
      const now = Date.now();
      if (now - lastSent < 400) return;
      lastSent = now;
      const seconds = Math.max(0, Number(time) || 0) / 1e6;
      const part = Math.min(1, seconds / currentLength);
      self.postMessage({ type: 'fraction', value: (current + part) / clips.length });
    });

    function run(method, args) {
      message = '';
      const result = core[method](...args);
      core.reset();
      const completedProbe = method === 'ffprobe' && result === -1 && !message && FS.analyzePath('/probe.txt').exists;
      if (result !== 0 && !completedProbe) throw new Error(message || 'The video encoder returned an error.');
    }
    function probe(input, stream, entries) {
      run('ffprobe', ['-v', 'error', '-select_streams', stream, '-show_entries', 'stream=' + entries, '-of', 'csv=p=0', '-o', '/probe.txt', input]);
      const text = FS.readFile('/probe.txt', { encoding: 'utf8' }).trim();
      FS.unlink('/probe.txt');
      return text;
    }

    FS.mkdir('/sources');
    FS.mount(FS.filesystems.WORKERFS, {
      blobs: clips.map(({ file }, index) => ({ name: 'video-' + index, data: file }))
    }, '/sources');
    self.postMessage({ type: 'ready', count: clips.length });

    /* Fastest mode only works when every video has the same format; otherwise fall back to Fast. */
    if (quality === 'copy') {
      const formats = new Set();
      for (let index = 0; index < clips.length; index++) {
        const input = '/sources/video-' + index;
        const video = probe(input, 'v:0', 'codec_name,width,height,pix_fmt');
        const audio = probe(input, 'a:0', 'codec_name,sample_rate,channels');
        const okVideo = /^(h264|hevc),/.test(video);
        const okAudio = !audio || /^(aac|mp3),/.test(audio);
        formats.add(okVideo && okAudio ? video + '|' + audio : 'mixed-' + index);
      }
      if (formats.size !== 1) {
        quality = 'fast';
        self.postMessage({ type: 'fallback', quality });
      }
    }

    const segments = [];
    for (const [index, clip] of clips.entries()) {
      current = index; currentLength = Math.max(1, clip.clipLength);
      self.postMessage({ type: 'progress', index: index + 1, count: clips.length, value: index / clips.length });
      const input = '/sources/video-' + index;
      const segment = '/clip-' + index + '.mp4';
      if (quality === 'copy') {
        run('exec', [
          '-v', 'error', '-y', '-ss', String(clip.clipStart), '-i', input, '-t', String(clip.clipLength),
          '-map', '0:v:0', '-map', '0:a:0?', '-c', 'copy', '-avoid_negative_ts', 'make_zero', segment
        ]);
      } else {
        const [width, height, crf] = SIZES[quality] || SIZES.standard;
        const hasAudio = probe(input, 'a:0', 'index') !== '';
        const sources = ['-ss', String(clip.clipStart), '-i', input];
        if (!hasAudio) sources.push('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo');
        run('exec', [
          '-v', 'error', '-y', ...sources, '-t', String(clip.clipLength),
          '-map', '0:v:0', '-map', hasAudio ? '0:a:0' : '1:a:0',
          '-vf', `scale=${width}:${height}:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=24`,
          '-c:v', 'libx264', '-preset', 'ultrafast', '-tune', 'fastdecode', '-crf', String(crf), '-pix_fmt', 'yuv420p',
          '-af', 'apad', '-c:a', 'aac', '-ac', '2', '-ar', '48000', '-b:a', '128k', segment
        ]);
      }
      segments.push("file '" + segment + "'");
    }
    self.postMessage({ type: 'combine', value: 1 });
    FS.writeFile('/segments.txt', segments.join('\n') + '\n');
    run('exec', [
      '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', '/segments.txt',
      '-c', 'copy', '-movflags', '+faststart', '/compilation.mp4'
    ]);
    const bytes = FS.readFile('/compilation.mp4');
    self.postMessage({ type: 'complete', bytes }, [bytes.buffer]);
  } catch (error) {
    self.postMessage({ type: 'error', message: error?.message || 'Could not encode the compilation.' });
  }
};
