const coreBase = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd/';
const coreScript = coreBase + 'ffmpeg-core.js';

self.onmessage = async ({ data: clips }) => {
  try {
    importScripts(coreScript);
    const core = await createFFmpegCore({
      mainScriptUrlOrBlob: coreScript + '#' + btoa(JSON.stringify({ wasmURL: coreBase + 'ffmpeg-core.wasm' }))
    });
    const { FS } = core;
    let message = '';
    core.setLogger(({ message: line }) => { message = line; });

    function run(method, args) {
      message = '';
      const result = core[method](...args);
      core.reset();
      const completedProbe = method === 'ffprobe' && result === -1 && !message && FS.analyzePath('/audio.txt').exists;
      if (result !== 0 && !completedProbe) throw new Error(message || 'The video encoder returned an error.');
    }

    FS.mkdir('/sources');
    FS.mount(FS.filesystems.WORKERFS, {
      blobs: clips.map(({ file }, index) => ({name: 'video-' + index, data: file}))
    }, '/sources');
    self.postMessage({ type: 'ready', count: clips.length });
    const segments = [];
    for (const [index, clip] of clips.entries()) {
      self.postMessage({ type: 'progress', index: index + 1, count: clips.length });
      const input = '/sources/video-' + index;
      const segment = '/clip-' + index + '.mp4';
      run('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=index', '-of', 'csv=p=0', '-o', '/audio.txt', input]);
      const hasAudio = FS.readFile('/audio.txt', {encoding: 'utf8'}).trim() !== '';
      FS.unlink('/audio.txt');
      const sources = ['-ss', String(clip.clipStart), '-i', input];
      if (!hasAudio) sources.push('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo');
      run('exec', [
        '-v', 'error', '-y', ...sources, '-t', String(clip.clipLength),
        '-map', '0:v:0', '-map', hasAudio ? '0:a:0' : '1:a:0',
        '-vf', 'scale=960:540:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=960:540:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=24',
        '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '25', '-pix_fmt', 'yuv420p',
        '-af', 'apad', '-c:a', 'aac', '-ac', '2', '-ar', '48000', '-b:a', '128k', segment
      ]);
      segments.push("file '" + segment + "'");
    }
    self.postMessage({ type: 'combine' });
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
