/* Makes a video that is always smaller, fast, with the device's own encoder. Used by "Make smaller" and by the compilation download.
   clips = [{ file, clipStart, clipLength }] (one whole file: length left out). rule says how big the result may be:
   { kind:'share', share } part of the original size · { kind:'under', bytes } a limit · { kind:'detail' } keeps the resolution
   · { kind:'size', width, height, bitrate } a fixed screen size. The result goes to a private temporary file, not to memory. */
import { Input, Output, BlobSource, ALL_FORMATS, Mp4OutputFormat, StreamTarget, VideoSampleSink, AudioSampleSink, AudioSample, CanvasSource, AudioSampleSource, canEncodeVideo, canEncodeAudio } from '../libraries/mediabunny/mediabunny.min.mjs';

const NAMES = { avc: 'H.264', hevc: 'HEVC', av1: 'AV1', vp9: 'VP9', vp8: 'VP8' };
const NEEDS = { avc: 0.045, hevc: 0.03, av1: 0.025 }; // bits for each pixel; with less than this a smaller picture looks better
const STEPS = [2160, 1440, 1080, 720, 540, 480, 360, 240], DETAIL = 0.075;
let stopped = false, gate = null, name = '', disk = null;
const tell = (type, more) => self.postMessage({ type, ...more });
const wait = async () => { while (gate && !stopped) await gate.promise; if (stopped) throw new DOMException('Stopped', 'AbortError'); };
const RATES = [23.976, 24, 25, 29.97, 30, 48, 50, 59.94, 60], round = f => RATES.reduce((a, r) => Math.abs(r - f) < Math.abs(a - f) ? r : a);
const speed = f => { const r = round(f); return Math.abs(r - f) < f * 0.025 ? r : f; }; // measured rates are a little off
const even = n => Math.max(2, Math.round(n / 2) * 2);

/* ---------- sound: any channels and rate in, stereo at one rate out, cut to the exact place ---------- */
const TAPS = 8, PHASES = 512, tables = new Map();
function table(cut) {
  if (tables.has(cut)) return tables.get(cut);
  const t = new Float32Array((PHASES + 1) * TAPS * 2);
  for (let p = 0; p <= PHASES; p++) {
    let sum = 0; const at = p * TAPS * 2;
    for (let k = 0; k < TAPS * 2; k++) { const d = k - TAPS + 1 - p / PHASES, x = Math.PI * d * cut; sum += t[at + k] = (x ? Math.sin(x) / x : 1) * (0.5 + 0.5 * Math.cos(Math.PI * d / TAPS)); }
    for (let k = 0; k < TAPS * 2; k++) t[at + k] /= sum;
  }
  tables.set(cut, t); return t;
}
function stereo(sample) {
  const n = sample.numberOfFrames, c = sample.numberOfChannels, plane = i => { const a = new Float32Array(n); sample.copyTo(a, { planeIndex: i, format: 'f32-planar' }); return a; };
  const l = plane(0), r = c > 1 ? plane(1) : l; if (c < 3) return [l, r];
  const mid = plane(2), bl = c > 5 ? plane(4) : c > 3 ? plane(3) : null, br = c > 5 ? plane(5) : c > 4 ? plane(4) : bl, a = new Float32Array(n), b = new Float32Array(n);
  for (let i = 0; i < n; i++) { a[i] = 0.55 * (l[i] + 0.7 * mid[i] + (bl ? 0.7 * bl[i] : 0)); b[i] = 0.55 * (r[i] + 0.7 * mid[i] + (br ? 0.7 * br[i] : 0)); }
  return [a, b];
}
async function* soundOf(sink, from, first, count, rate) {
  const step = Math.round(rate / 2); let L = new Float32Array(0), R = L, start = 0, sr = 0, t0 = 0, ended = !sink;
  const more = sink?.samples(Math.max(0, from - 0.05), from + count / rate + 0.05)[Symbol.asyncIterator]();
  const join = (a, b, gap) => { const n = new Float32Array(a.length + gap + b.length); n.set(a); n.set(b, a.length + gap); return n; };
  for (let out = 0; out < count; out += step) {
    const n = Math.min(step, count - out), data = new Float32Array(n * 2), until = from + (out + n) / rate;
    while (!ended && (!sr || t0 + (start + L.length) / sr < until + 20 / sr)) {
      const { value: s, done } = await more.next(); if (done) { ended = true; break; }
      if (!sr) { sr = s.sampleRate; t0 = s.timestamp; }
      const [a, b] = stereo(s), gap = Math.round((s.timestamp - t0) * sr) - start - L.length, hole = gap > sr * 0.02 ? Math.min(gap, sr * 60) : 0; s.close();
      R = join(R, b, hole); L = join(L, a, hole);
    }
    if (sr) {
      const ratio = sr / rate, zero = (from - t0) * sr - start, cut = Math.min(1, rate / sr), t = ratio === 1 ? null : table(cut);
      for (let i = 0; i < n; i++) {
        const pos = zero + (out + i) * ratio;
        if (!t) { const p = Math.round(pos); data[i] = L[p] || 0; data[n + i] = R[p] || 0; continue; }
        const p = Math.floor(pos), at = Math.round((pos - p) * PHASES) * TAPS * 2; let a = 0, b = 0;
        for (let k = 0; k < TAPS * 2; k++) { const q = p + k - TAPS + 1, w = t[at + k]; a += (L[q] || 0) * w; b += (R[q] || 0) * w; }
        data[i] = a; data[n + i] = b;
      }
      const drop = Math.min(L.length, Math.max(0, Math.floor(zero + (out + n) * ratio) - TAPS * 2)); L = L.slice(drop); R = R.slice(drop); start += drop;
    }
    yield new AudioSample({ data, format: 'f32-planar', numberOfChannels: 2, sampleRate: rate, timestamp: (first + out) / rate });
  }
}

async function look(clips) {
  const seen = new Map();
  for (const clip of clips) {
    if (!seen.has(clip.file)) {
      const input = new Input({ source: new BlobSource(clip.file), formats: ALL_FORMATS });
      let track; try { track = await input.getPrimaryVideoTrack(); } catch { throw new Error('This file could not be opened. It may be broken or not fully downloaded.'); }
      if (!track) throw new Error('There is no picture in this file.');
      if (!await track.canDecode()) throw new Error('This browser cannot open this kind of video.');
      const sound = await input.getPrimaryAudioTrack();
      if (sound && !await sound.canDecode()) throw new Error('This browser cannot open the sound of this video.');
      const first = Math.max(0, await input.getFirstTimestamp()), length = await input.computeDuration() - first; // below 0 = a lead-in that players hide
      seen.set(clip.file, { w: track.displayWidth, h: track.displayHeight, codec: track.codec, first, length, rate: clip.file.size * 8 / Math.max(0.1, length),
        fps: speed((await track.computePacketStats(150)).averagePacketRate), sink: new VideoSampleSink(track), sound: sound && new AudioSampleSink(sound), hz: sound?.sampleRate || 0 });
    }
    clip.clipStart ||= 0; clip.clipLength ||= Math.max(0.1, seen.get(clip.file).length - clip.clipStart);
  }
  return seen;
}

/* how big, how sharp and how many bits */
function plan(clips, seen, rule, codec, loud) {
  const all = [...seen.values()], seconds = clips.reduce((n, c) => n + c.clipLength, 0), before = clips.reduce((n, c) => n + seen.get(c.file).rate / 8 * c.clipLength, 0);
  const big = all.reduce((a, v) => v.w * v.h > a.w * a.h ? v : a);
  let { w: width, h: height } = big, fps = all.every(v => Math.abs(v.fps - big.fps) < 0.05) && big.fps > 5 ? Math.min(60, Math.round(big.fps * 1000) / 1000) : all.every(v => v.fps > 45) ? 60 : 30, bitrate, goal = 0, sound = loud ? 128000 : 0;
  if (rule.kind === 'size') { // fits inside the chosen size, standing videos too, and never bigger than the original
    const [w, h] = height > width ? [rule.height, rule.width] : [rule.width, rule.height], s = Math.min(1, w / width, h / height);
    width *= s; height *= s; bitrate = Math.min(Math.max(300000, rule.bitrate * width * height / (w * h)), Math.max(200000, before * 8 / seconds * 0.95 - sound));
  }
  else if (rule.kind === 'detail') bitrate = clips.reduce((n, c) => { const v = seen.get(c.file); return n + Math.min(v.w * v.h * fps * DETAIL * (rule.rich ? 1.6 : 1), Math.max(200000, v.rate * (rule.rich ? 1 : 0.8) - sound)) * c.clipLength; }, 0) / seconds;
  else {
    goal = rule.kind === 'share' ? before * rule.share : Math.min(rule.bytes, before * 0.9);
    const each = goal * 8 * 0.97 / seconds; if (loud && each < 900000) sound = each < 350000 ? 64000 : 96000;
    bitrate = Math.max(80000, each - sound - 4000);
    if (fps > 31 && bitrate < width * height * fps * NEEDS[codec]) fps /= 2;
    const scale = Math.sqrt(bitrate / (width * height * fps * NEEDS[codec])), short = Math.min(width, height);
    if (scale < 0.98) { const s = STEPS.find(n => n <= short * scale * 1.1) || STEPS.at(-1); if (s < short) { width *= s / short; height *= s / short; } }
  }
  return { width: even(width), height: even(height), fps, bitrate, sound, goal, before, seconds, from: NAMES[big.codec] || big.codec, was: [big.w, big.h] };
}

async function make(clips, seen, p, codec, rate, audioCodec, pass) {
  const { width, height, fps, seconds } = p, size = { width, height, bitrate: Math.round(p.bitrate) };
  let encoding = null;
  for (const [c, hardwareAcceleration] of [[codec, 'prefer-hardware'], ['avc', 'prefer-hardware'], [codec, 'no-preference'], ['avc', 'no-preference']])
    if (!encoding && await canEncodeVideo(c, { ...size, hardwareAcceleration })) encoding = { codec: c, bitrate: size.bitrate, keyFrameInterval: 4, latencyMode: 'quality', hardwareAcceleration };
  if (!encoding) throw new Error('This device cannot make a video of this size.');
  const handle = await (await navigator.storage.getDirectory()).getFileHandle(name, { create: true });
  disk = await handle.createSyncAccessHandle(); disk.truncate(0);
  const canvas = new OffscreenCanvas(width, height), pen = canvas.getContext('2d', { alpha: false }); pen.imageSmoothingQuality = 'high';
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'reserve' }), target: new StreamTarget(new WritableStream({ write({ data, position }) { let at = 0; while (at < data.byteLength) { const n = disk.write(data.subarray(at), { at: position + at }); if (!n) throw new Error('There is not enough free space on this device.'); at += n; } } }), { chunked: true }) });
  const picture = new CanvasSource(canvas, encoding), voice = p.sound ? new AudioSampleSource({ codec: audioCodec, bitrate: p.sound }) : null;
  output.addVideoTrack(picture, { frameRate: fps, maximumPacketCount: Math.ceil(seconds * fps) + 10 });
  if (voice) output.addAudioTrack(voice, { maximumPacketCount: Math.ceil(seconds * rate / 900) + 50 });
  await output.start();
  const began = performance.now(); let before = 0, sent = 0, count = 0, rested = 0;
  for (let index = 0; index < clips.length; index++) {
    const { file, clipStart, clipLength } = clips[index], { sink, sound, first, w, h } = seen.get(file), begin = count, last = Math.max(begin + (clips.length === 1 ? 1 : 0), Math.round((before + clipLength) * fps));
    const scale = Math.min(width / w, height / h), dw = Math.abs(w * scale - width) < 3 ? width : Math.round(w * scale), dh = Math.abs(h * scale - height) < 3 ? height : Math.round(h * scale), dx = Math.round((width - dw) / 2), dy = Math.round((height - dh) / 2);
    /* pictures and sound are counted over the whole video, so they cannot drift apart after many clips.
       0.2 = a little later, so rounding never shows the picture before */
    const times = (function* () { for (let i = begin; i < last; i++) yield first + clipStart + Math.max(0, (i + 0.2) / fps - before); })();
    const from = Math.round(before * rate), until = Math.round((before + clipLength) * rate), noise = voice && soundOf(sound, first + clipStart, from, until - from, rate); let heard = from;
    const listen = async time => { while (noise && heard < until && heard / rate < time) { const { value, done } = await noise.next(); if (done) { heard = until; break; } heard += value.numberOfFrames; await voice.add(value); value.close(); } };
    pen.fillRect(0, 0, width, height);
    for await (const sample of sink.samplesAtTimestamps(times)) {
      if (gate) { const t = performance.now(); await wait(); rested += performance.now() - t; } else if (stopped) await wait();
      if (sample) { sample.draw(pen, dx, dy, dw, dh); sample.close(); }
      await picture.add(count / fps, 1 / fps); count++;
      if (heard / rate < count / fps) await listen(count / fps);
      if (performance.now() - sent > 300) {
        sent = performance.now(); const part = Math.min(1, count / fps / seconds), gone = (sent - began - rested) / 1000;
        tell('step', { text: pass ? 'Fitting it to the size' : clips.length > 1 ? `Making clip ${index + 1} of ${clips.length}` : 'Making it smaller', part, left: gone > 1.5 ? gone / part * (1 - part) : null });
      }
    }
    await listen(Infinity);
    if (count !== last) throw new Error('Some pictures are missing.');
    before += clipLength;
  }
  await output.finalize(); disk.flush(); disk.close(); disk = null;
  return { file: await handle.getFile(), codec: encoding.codec };
}

async function run({ clips, rule, want = 'avc' }) {
  tell('step', { text: 'Reading the video', part: 0 });
  const seen = await look(clips), rates = new Set([...seen.values()].map(v => v.hz).filter(Boolean)), loud = rates.size > 0;
  const rate = rates.size === 1 && [44100, 48000].includes([...rates][0]) ? [...rates][0] : 48000;
  let audioCodec = ''; for (const c of loud ? ['aac', 'opus'] : []) if (!audioCodec && await canEncodeAudio(c, { numberOfChannels: 2, sampleRate: c === 'opus' ? 48000 : rate, bitrate: 128000 })) audioCodec = c;
  if (loud && !audioCodec) throw new Error('This browser cannot write the sound.');
  const p = plan(clips, seen, rule, want, loud), top = p.goal || p.before; tell('ready');
  let done, pass = 0;
  for (; ; pass++) {
    done = await make(clips, seen, p, want, audioCodec === 'opus' ? 48000 : rate, audioCodec, pass);
    const over = done.file.size / (rule.kind === 'share' ? top * 1.06 : top);
    if (over <= 1 || pass === 2 || p.bitrate <= 60000) break;
    p.bitrate = Math.max(60000, p.bitrate * Math.min(0.9, 0.96 / over)); // the encoder used more than asked: again with less
  }
  const after = done.file.size, small = after < p.before, fits = rule.kind !== 'under' || after <= rule.bytes;
  tell('result', { result: { made: done.file, before: Math.round(p.before), after, width: p.width, height: p.height, type: 'mp4', from: p.from, to: NAMES[done.codec], quick: true, warnings: [],
    status: small && fits ? 'done' : 'review', reason: !small ? 'This video is already as small as it can be without looking bad.' : !fits ? 'This is as small as it gets. The video is too long for that limit.' : '',
    shrunk: p.height !== even(p.was[1]) ? `${p.was[0]} × ${p.was[1]}` : '' } });
}

self.onmessage = async ({ data, origin }) => {
  if (origin && origin !== self.location.origin) return;
  if (data.cmd === 'pause') { if (!gate) { gate = {}; gate.promise = new Promise(go => { gate.go = go; }); } return; }
  if (data.cmd === 'resume' || data.cmd === 'cancel') { stopped ||= data.cmd === 'cancel'; const g = gate; gate = null; g?.go(); return; }
  if (data.cmd === 'guess') { // only the numbers, for the line under the choice
    try { const seen = await look(data.clips), p = plan(data.clips, seen, data.rule, 'avc', [...seen.values()].some(v => v.hz)); tell('guess', { before: p.before, after: Math.min(p.before, p.goal || (p.bitrate + p.sound) / 8 * p.seconds), width: p.width, height: p.height }); }
    catch { tell('guess', {}); }
    return;
  }
  if (data.cmd !== 'fit') return;
  name = data.name;
  try { await run(data); }
  catch (e) {
    try { disk?.close(); await (await navigator.storage.getDirectory()).removeEntry(name); } catch {}
    if (stopped || e?.name === 'AbortError') tell('cancelled'); else tell('failed', { message: e?.name === 'QuotaExceededError' ? 'There is not enough free space on this device.' : e?.message || 'Something went wrong.' });
  }
};
