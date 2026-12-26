const coreBase = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd/';
const coreScript = coreBase + 'ffmpeg-core.js';

/* Output size for fixed quality choices. "compress" keeps source resolution. */
const SIZES = { fast: [640, 360, 28], standard: [960, 540, 25], high: [1280, 720, 23], fullhd: [1920, 1080, 20] };

self.onmessage = async (event) => {
  if (event.origin && event.origin !== self.location.origin) return;
  const { data } = event;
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
    function probe(input, stream, entries, format = 'csv=p=0') {
      run('ffprobe', ['-v', 'error', '-select_streams', stream, '-show_entries', 'stream=' + entries, '-of', format, '-o', '/probe.txt', input]);
      const text = FS.readFile('/probe.txt', { encoding: 'utf8' }).trim();
      FS.unlink('/probe.txt');
      return text;
    }

    FS.mkdir('/sources');
    FS.mount(FS.filesystems.WORKERFS, {
      blobs: [...clips.map(({ file }, index) => ({ name: 'video-' + index, data: file })), ...(data.picture ? [{ name: 'picture', data: new Blob([data.picture.bytes]) }] : [])]
    }, '/sources');
    self.postMessage({ type: 'ready', count: clips.length });

    let output = SIZES[quality] || SIZES.standard;
    let matchAudio = false;
    let sourceAudio, copySize;
    const limits = [];
    let sourceBytes = 0;
    if (quality === 'compress') {
      let largest = [0, 0];
      for (let index = 0; index < clips.length; index++) {
        const input = '/sources/video-' + index;
        const video = JSON.parse(probe(input, 'v:0', 'width,height:stream_side_data=rotation', 'json')).streams?.[0];
        if (!video?.width || !video.height) throw new Error('Could not determine a source video’s resolution.');
        const rotation = video.side_data_list?.find(data => data.rotation != null)?.rotation || 0;
        const rotated = Math.abs(rotation) % 180 === 90;
        const [width, height] = rotated ? [video.height, video.width] : [video.width, video.height];
        if (width * height > largest[0] * largest[1]) largest = [width, height];
        /* the new video may never use more data than the original did, or "smaller" would make a small video bigger */
        run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', '-o', '/probe.txt', input]);
        const seconds = Number(FS.readFile('/probe.txt', { encoding: 'utf8' }).trim());
        FS.unlink('/probe.txt');
        const rate = seconds > 0 ? clips[index].file.size * 8 / seconds : 0;
        limits.push(rate ? Math.max(200000, Math.round(rate * 0.8 - 128000)) : 0);
        sourceBytes += rate / 8 * clips[index].clipLength;
      }
      output = [Math.ceil(largest[0] / 2) * 2, Math.ceil(largest[1] / 2) * 2, 24];
    }
    if (quality === 'copy') {
      const videoFormats = new Set(), audioFormats = new Set();
      let compatibleVideo = true, compatibleAudio = true, largest = [0, 0];
      sourceAudio = [];
      for (let index = 0; index < clips.length; index++) {
        const input = '/sources/video-' + index;
        const fields = 'codec_name,profile,width,height,pix_fmt,sample_aspect_ratio:stream_side_data=rotation';
        const video = JSON.parse(probe(input, 'v:0', fields, 'json')).streams?.[0];
        if (!video?.width || !video.height) throw new Error('Could not determine a source video’s resolution.');
        const rotation = video.side_data_list?.find(data => data.rotation != null)?.rotation || 0;
        const rotated = Math.abs(rotation) % 180 === 90;
        const [width, height] = rotated ? [video.height, video.width] : [video.width, video.height];
        if (width * height > largest[0] * largest[1]) largest = [width, height];
        videoFormats.add(JSON.stringify([video.codec_name, video.profile, video.width, video.height, video.pix_fmt, video.sample_aspect_ratio, rotation]));
        compatibleVideo &&= /^(h264|hevc)$/.test(video.codec_name);
        const audio = probe(input, 'a:0', 'codec_name,sample_rate,channels');
        sourceAudio.push(audio !== '');
        audioFormats.add(audio);
        compatibleAudio &&= !audio || /^(aac|mp3),/.test(audio);
      }
      copySize = largest;
      if (!compatibleVideo || videoFormats.size !== 1) {
        quality = 'source';
        // H.264 needs even dimensions. Preserve the largest source's display orientation.
        const [width, height] = largest.map(value => Math.ceil(value / 2) * 2);
        output = [width, height, 22];
        self.postMessage({ type: 'fallback', quality, width, height });
      } else if (!compatibleAudio || audioFormats.size !== 1) {
        matchAudio = true;
        self.postMessage({ type: 'audio' });
      }
    }

    /* the pictures are already made (compilation-picture-worker.js): cut the sound to exact lengths and put it with them */
    if (data.picture) {
      const sounds = [];
      for (let index = 0; index < clips.length; index++) {
        const { clipStart, clipLength } = clips[index], input = '/sources/video-' + index, sound = '/sound-' + index + '.wav';
        current = index; currentLength = Math.max(1, clipLength);
        self.postMessage({ type: 'sound', index: index + 1, count: clips.length });
        const from = probe(input, 'a:0', 'index') !== '' ? ['-ss', String(clipStart), '-i', input, '-map', '0:a:0'] : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo'];
        run('exec', ['-v', 'error', '-y', ...from, '-t', String(clipLength), '-vn', '-af', 'apad', '-c:a', 'pcm_s16le', '-ac', '2', '-ar', '48000', sound]);
        sounds.push("file '" + sound + "'");
      }
      self.postMessage({ type: 'combine', value: 1 });
      FS.writeFile('/sounds.txt', sounds.join('\n') + '\n');
      run('exec', ['-v', 'error', '-y', '-i', '/sources/picture', '-f', 'concat', '-safe', '0', '-i', '/sounds.txt',
        '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', '/compilation.mp4']);
      const bytes = FS.readFile('/compilation.mp4');
      self.postMessage({ type: 'complete', bytes, width: data.picture.width, height: data.picture.height, sourceBytes: Math.round(sourceBytes) }, [bytes.buffer]);
      return;
    }

    const segments = [];
    for (let index = 0; index < clips.length; index++) {
      const clip = clips[index];
      current = index; currentLength = Math.max(1, clip.clipLength);
      self.postMessage({ type: 'progress', index: index + 1, count: clips.length, value: index / clips.length });
      const input = '/sources/video-' + index;
      const segment = '/clip-' + index + '.mp4';
      if (quality === 'copy' && !matchAudio) {
        run('exec', [
          '-v', 'error', '-y', '-ss', String(clip.clipStart), '-i', input, '-t', String(clip.clipLength),
          '-map', '0:v:0', '-map', '0:a:0?', '-c', 'copy', '-avoid_negative_ts', 'make_zero', segment
        ]);
      } else {
        const [width, height, crf] = output;
        const hasAudio = sourceAudio?.[index] ?? (probe(input, 'a:0', 'index') !== '');
        const sources = ['-ss', String(clip.clipStart), '-i', input];
        if (!hasAudio) sources.push('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo');
        const fullHD = quality === 'fullhd';
        const sourceResolution = quality === 'compress';
        const videoOptions = matchAudio ? ['-c:v', 'copy', '-avoid_negative_ts', 'make_zero'] : [
          '-vf', `scale=${width}:${height}:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=${fullHD || sourceResolution ? 30 : 24}`,
          '-c:v', 'libx264', '-preset', sourceResolution ? 'veryfast' : (fullHD ? 'superfast' : 'ultrafast'),
          ...(sourceResolution ? [] : ['-tune', 'fastdecode']), '-crf', String(crf), '-pix_fmt', 'yuv420p',
          ...(sourceResolution && limits[index] ? ['-maxrate', String(limits[index]), '-bufsize', String(limits[index] * 2)] : [])
        ];
        run('exec', [
          '-v', 'error', '-y', ...sources, '-t', String(clip.clipLength),
          '-map', '0:v:0', '-map', hasAudio ? '0:a:0' : '1:a:0', ...videoOptions,
          '-af', 'apad', '-c:a', 'aac', '-ac', '2', '-ar', '48000', '-b:a', fullHD ? '192k' : '128k', segment
        ]);
      }
      if (quality === 'copy') {
        run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', '-o', '/probe.txt', segment]);
        const duration = Number(FS.readFile('/probe.txt', { encoding: 'utf8' }).trim());
        FS.unlink('/probe.txt');
        if (!Number.isFinite(duration) || Math.abs(duration - clip.clipLength) > 0.12) {
          // Copying can include earlier keyframes even when the formats match.
          for (let previous = 0; previous <= index; previous++) FS.unlink('/clip-' + previous + '.mp4');
          segments.length = 0;
          quality = 'source';
          matchAudio = false;
          const [width, height] = copySize.map(value => Math.ceil(value / 2) * 2);
          output = [width, height, 22];
          self.postMessage({ type: 'fallback', quality, width, height, reason: 'trim' });
          index = -1;
          continue;
        }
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
    const [width, height] = quality === 'copy' ? copySize : output;
    self.postMessage({ type: 'complete', bytes, width, height, sourceBytes: Math.round(sourceBytes) }, [bytes.buffer]);
  } catch (error) {
    self.postMessage({ type: 'error', message: error?.message || 'Could not encode the compilation.' });
  }
};
