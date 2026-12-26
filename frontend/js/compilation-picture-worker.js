/* Makes the pictures of a compilation with the device's own video encoder, which is many times faster than the one in
   compilation-export-worker.js. That one then adds the sound. If anything here fails, it does the whole job by itself. */
import { Input, Output, BlobSource, ALL_FORMATS, Mp4OutputFormat, BufferTarget, VideoSampleSink, CanvasSource, canEncodeVideo } from '../libraries/mediabunny/mediabunny.min.mjs';

const FPS = 30, DETAIL = 0.075; // bits for each pixel of each picture

self.onmessage = async ({ data, origin }) => {
  if (origin && origin !== self.location.origin) return;
  try {
    const { clips } = data, opened = new Map();
    let width = 0, height = 0, seconds = 0, bits = 0;
    for (const clip of clips) {
      if (!opened.has(clip.file)) {
        const input = new Input({ source: new BlobSource(clip.file), formats: ALL_FORMATS });
        const track = await input.getPrimaryVideoTrack();
        if (!track || !await track.canDecode()) throw new Error('This video cannot be read by the fast encoder.');
        const length = await input.computeDuration(), rate = length > 0 ? clip.file.size * 8 / length : 0;
        const [w, h] = [track.displayWidth, track.displayHeight], want = w * h * FPS * DETAIL;
        opened.set(clip.file, {
          w, h, sink: new VideoSampleSink(track), first: Math.max(0, await input.getFirstTimestamp()), // below 0 = a lead-in that players hide
          bitrate: rate ? Math.min(want, Math.max(200000, rate * 0.8 - 128000)) : want // never more data than the original
        });
      }
      const video = opened.get(clip.file);
      if (video.w * video.h > width * height) [width, height] = [video.w, video.h];
      seconds += clip.clipLength; bits += video.bitrate * clip.clipLength;
    }
    width = Math.ceil(width / 2) * 2; height = Math.ceil(height / 2) * 2;
    const encoding = { codec: 'avc', bitrate: Math.round(bits / seconds), keyFrameInterval: 4, latencyMode: 'quality' };
    encoding.hardwareAcceleration = await canEncodeVideo('avc', { width, height, bitrate: encoding.bitrate, hardwareAcceleration: 'prefer-hardware' }) ? 'prefer-hardware' : 'no-preference';
    if (!await canEncodeVideo('avc', { width, height, ...encoding })) throw new Error('This device has no fast encoder for this size.');

    const canvas = new OffscreenCanvas(width, height), pen = canvas.getContext('2d', { alpha: false });
    const target = new BufferTarget(), output = new Output({ format: new Mp4OutputFormat(), target }), source = new CanvasSource(canvas, encoding);
    output.addVideoTrack(source, { frameRate: FPS });
    await output.start();
    self.postMessage({ type: 'ready', count: clips.length });

    /* pictures are counted over the whole video, so the sound cannot drift after many clips */
    let before = 0, sent = 0, picture = 0;
    for (let index = 0; index < clips.length; index++) {
      const { file, clipStart, clipLength } = clips[index], { sink, first, w, h } = opened.get(file);
      const last = Math.round((before + clipLength) * FPS), begin = picture, scale = Math.min(width / w, height / h);
      const [dw, dh] = [Math.round(w * scale), Math.round(h * scale)], [dx, dy] = [Math.round((width - dw) / 2), Math.round((height - dh) / 2)];
      const times = Array.from({ length: Math.max(0, last - begin) }, (_, i) => first + clipStart + Math.max(0, (begin + i) / FPS - before));
      self.postMessage({ type: 'progress', index: index + 1, count: clips.length, value: before / seconds });
      pen.fillRect(0, 0, width, height);
      for await (const sample of sink.samplesAtTimestamps(times)) {
        if (sample) { sample.draw(pen, dx, dy, dw, dh); sample.close(); }
        await source.add(picture / FPS, 1 / FPS); picture++;
        if (Date.now() - sent > 300) { sent = Date.now(); self.postMessage({ type: 'fraction', value: Math.min(1, picture / FPS / seconds) }); }
      }
      if (picture !== last) throw new Error('Some pictures are missing.');
      before += clipLength;
    }
    await output.finalize();
    self.postMessage({ type: 'complete', bytes: new Uint8Array(target.buffer), width, height }, [target.buffer]);
  } catch (error) {
    self.postMessage({ type: 'error', message: error?.message || 'The fast encoder stopped.' });
  }
};
