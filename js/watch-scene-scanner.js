const SIZE = 224;
const BATCH_SIZE = 4;
const MAX_SAMPLES = 180;
const MIN_MARGIN = 0.025;
export const SCENE_SCAN_VERSION = 1;

export function createSceneScanner(signal) {
  const worker = new Worker(new URL('./watch-scene-worker.js?v=1', import.meta.url), { type: 'module' });
  let pending;
  const failed = () => new Error('Could not load or run scene matching. Keep the tab open and try again on a stable connection.');

  function stop() {
    worker.terminate();
    pending?.reject(signal.reason ?? failed());
    pending = null;
    signal.removeEventListener('abort', stop);
  }

  worker.onmessage = ({ data }) => {
    if (Number.isFinite(data.percent)) {
      pending?.progress?.(data.percent);
      return;
    }
    if (data.error) pending?.reject(failed());
    else pending?.resolve(data.result);
    pending = null;
  };
  worker.onerror = stop;
  signal.addEventListener('abort', stop, { once: true });

  function call(data, timeout, transfer = [], progress) {
    signal.throwIfAborted();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(stop, timeout);
      pending = {
        progress,
        resolve(value) { clearTimeout(timer); resolve(value); },
        reject(error) { clearTimeout(timer); reject(error); },
      };
      try {
        worker.postMessage(data, transfer);
      } catch (error) {
        pending.reject(error);
        pending = null;
      }
    });
  }

  return {
    prepare: (target, progress) => call({ target }, 5 * 60_000, [], progress),
    score: frames => call({ frames, size: SIZE }, 60_000, frames),
    stop,
  };
}

function videoEvent(video, name, signal, change) {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(fail, 8000);
    const events = new AbortController();
    const options = { once: true, signal: events.signal };
    function finish(error) {
      clearTimeout(timer);
      events.abort();
      if (error) reject(error);
      else resolve();
    }
    function fail() { finish(new DOMException('Could not read this video.', 'NotReadableError')); }
    signal.addEventListener('abort', () => finish(signal.reason), options);
    video.addEventListener('error', fail, options);
    video.addEventListener(name, () => finish(), options);
    try { change(); }
    catch { fail(); }
  });
}

export function pickSceneMoments(samples) {
  const qualified = [];
  for (let index = 1; index < samples.length; index++) {
    const before = samples[index - 1];
    const current = samples[index];
    const score = Math.min(before.score, current.score);
    if (score >= MIN_MARGIN) qualified.push({ time: (before.time + current.time) / 2, score });
  }
  const selected = [];
  for (const moment of qualified.sort((a, b) => b.score - a.score)) {
    if (selected.every(time => Math.abs(moment.time - time) >= 20))
      selected.push(Math.round(moment.time * 1000) / 1000);
    if (selected.length === 24) break;
  }
  return selected;
}

export async function scanWatchVideo(file, scanner, signal, progress) {
  const video = document.createElement('video');
  video.muted = true;
  video.preload = 'auto';
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const url = URL.createObjectURL(file);
  try {
    await videoEvent(video, 'loadedmetadata', signal, () => { video.src = url; });
    const { duration, videoWidth, videoHeight } = video;
    if (!videoWidth || !videoHeight || !Number.isFinite(duration) || duration <= 0)
      throw new DOMException('Could not read this video.', 'NotReadableError');
    const step = Math.max(Math.min(5, duration / 3), duration / MAX_SAMPLES);
    const count = Math.min(MAX_SAMPLES, Math.floor(duration / step));
    const scale = SIZE / Math.max(videoWidth, videoHeight);
    const width = videoWidth * scale;
    const height = videoHeight * scale;
    const samples = [];
    for (let index = 0; index < count; index += BATCH_SIZE) {
      const frames = [];
      const times = [];
      for (let position = index; position < Math.min(count, index + BATCH_SIZE); position++) {
        const time = (position + 0.5) * step;
        await videoEvent(video, 'seeked', signal, () => { video.currentTime = time; });
        context.fillStyle = 'black';
        context.fillRect(0, 0, SIZE, SIZE);
        context.drawImage(video, (SIZE - width) / 2, (SIZE - height) / 2, width, height);
        frames.push(context.getImageData(0, 0, SIZE, SIZE).data.buffer);
        times.push(time);
      }
      const scores = await scanner.score(frames);
      signal.throwIfAborted();
      scores.forEach((score, index) => samples.push({ time: times[index], score }));
      progress(samples.length / count);
    }
    return pickSceneMoments(samples);
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
    canvas.width = canvas.height = 0;
  }
}
