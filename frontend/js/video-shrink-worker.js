/* Makes one video smaller without a visible difference. Everything stays on this device.
   1 look at the file, 2 try quality levels on several scenes and score them with VMAF, 3 write the whole video to a private
   temporary file, 4 open that file again, decode all of it and score other scenes, 5 only then hand it over.
   The original is only ever read. Uses the browser's own video encoder with a quality setting, never a bitrate. */
import { Input, Output, BlobSource, ALL_FORMATS, Mp4OutputFormat, WebMOutputFormat, StreamTarget, VideoSampleSink, EncodedPacketSink, EncodedPacket, EncodedVideoPacketSource, EncodedAudioPacketSource } from '../libraries/mediabunny/mediabunny.min.mjs';

const GOAL = 95, AIM = 95.4; // every checked scene must reach GOAL; AIM leaves a little room for scenes that were not tried
const CODECS = {
  av1: { name: 'AV1', key: 'av1', low: 24, high: 220, first: 112, wide: 4, // AV1 counts to 255
    text: (n) => `av01.0.${String([8, 9, 12, 13][n]).padStart(2, '0')}M.08` },
  hevc: { name: 'HEVC', key: 'hevc', low: 8, high: 42, first: 25, wide: 1, text: (n) => `hvc1.1.6.L${[120, 123, 150, 153][n]}.B0` },
  avc: { name: 'H.264', key: 'avc', low: 8, high: 40, first: 23, wide: 1, text: (n) => `avc1.6400${['28', '2a', '33', '34'][n]}` }
};
const NAMES = { avc: 'H.264', hevc: 'HEVC', av1: 'AV1', vp9: 'VP9', vp8: 'VP8' };
let stopped = false, gate = null, open = null, busy = false;
const tell = (type, more) => self.postMessage({ type, ...more });
const wait = async () => { while (gate && !stopped) await gate.promise; if (stopped) throw new DOMException('Stopped', 'AbortError'); };
class Keep extends Error { constructor(status, message) { super(message); this.status = status; } }

/* ---------- VMAF helpers, a few at a time ---------- */
const pool = [], line = []; let core, helper = new URL('./vmaf-worker.js?v=1', import.meta.url);
function score(job) {
  core ||= fetch(new URL('../libraries/vmaf/vmaf.wasm', import.meta.url)).then(r => { if (!r.ok) throw Error('The quality check could not load.'); return r.arrayBuffer(); }).then(b => WebAssembly.compile(b));
  const answer = core.then(module => new Promise((done, fail) => { line.push({ job: { ...job, module }, done, fail }); next(); }));
  answer.catch(() => {}); return answer; // the caller also waits for it; this only keeps the console quiet when a job is stopped
}
function next() {
  if (!line.length) return;
  let w = pool.find(p => !p.now);
  if (!w) {
    if (pool.length >= Math.max(1, Math.min(4, Math.floor((navigator.hardwareConcurrency || 4) / 2)))) return;
    w = { at: new Worker(helper), now: null }; pool.push(w);
    const end = (error, value) => { const now = w.now; w.now = null; if (now) error ? now.fail(Error(error)) : now.done(value); next(); };
    w.at.onmessage = e => end(e.data.error, e.data.score); w.at.onerror = e => {
      e.preventDefault();
      w.at.terminate();
      pool.splice(pool.indexOf(w), 1);
      end('The quality check could not load.');
    };
  }
  w.now = line.shift(); w.at.postMessage(w.now.job, w.now.job.pairs.flat().map(p => p.buffer)); next();
}
async function brightness(frame, width, height) {
  const size = frame.allocationSize(), all = new Uint8Array(size), [plane] = await frame.copyTo(all), out = new Uint8Array(width * height);
  if (plane.stride === width) out.set(all.subarray(plane.offset, plane.offset + out.length));
  else for (let y = 0; y < height; y++) out.set(all.subarray(plane.offset + y * plane.stride, plane.offset + y * plane.stride + width), y * width);
  return out;
}

/* ---------- 1. look at the file ---------- */
async function look(file) {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  if (!await input.canRead()) throw new Keep('review', 'This file could not be read as a video.');
  const video = await input.getPrimaryVideoTrack(); if (!video) throw new Keep('review', 'There is no picture in this file.');
  const [width, height, showWidth, showHeight, rotation, flip, codec, color, hdr, config] = await Promise.all([video.getSquarePixelWidth(), video.getSquarePixelHeight(), video.getDisplayWidth(), video.getDisplayHeight(), video.getRotation(), video.getFlip(), video.getCodec(), video.getColorSpace(), video.hasHighDynamicRange(), video.getDecoderConfig()]);
  return { input, video, width, height, showWidth, showHeight, rotation, flip, codec, color, hdr, config, format: (await input.getFormat()).name };
}
/* subtitles cannot be carried over, so find out if there are any */
async function hasSubtitles(file, format) {
  try {
    if (/webm|matroska/i.test(format)) return /S_TEXT|D_WEBVTT|S_VOBSUB|S_HDMV/.test(new TextDecoder('latin1').decode(await file.slice(0, 2 ** 20).arrayBuffer()));
    for (let at = 0, n = 0; at + 16 <= file.size && n < 4000; n++) {
      const v = new DataView(await file.slice(at, at + 16).arrayBuffer()), kind = String.fromCharCode(v.getUint8(4), v.getUint8(5), v.getUint8(6), v.getUint8(7));
      let size = v.getUint32(0); if (size === 1) size = Number(v.getBigUint64(8)); else if (size === 0) size = file.size - at; if (size < 8) break;
      if (kind === 'moov') { if (size > 2 ** 28) return false; return /hdlr[\s\S]{8}(sbtl|subt|text|clcp)/.test(new TextDecoder('latin1').decode(await file.slice(at, at + size).arrayBuffer())); }
      at += size;
    }
  } catch {} return false;
}
/* every picture's time and size, without decoding */
async function packets(track) {
  const list = []; for await (const p of new EncodedPacketSink(track).packets(undefined, undefined, { metadataOnly: true })) { list.push([p.timestamp, p.byteLength, p.duration]); if (list.length % 2000 === 0) await wait(); }
  return list;
}
/* where to look closely: spread over the video, plus the scenes that needed the most data */
function scenes(times, count, long, shift, hard) {
  const last = Math.max(0, times.length - long), spots = new Set();
  for (let i = 0; i < count; i++) spots.add(Math.round(last * Math.min(1, (i + shift) / count)));
  const blocks = []; for (let i = 0; i + long <= times.length; i += long) { let bytes = 0; for (let k = i; k < i + long; k++) bytes += times[k][1]; blocks.push([bytes, i]); }
  blocks.sort((a, b) => b[0] - a[0]);
  for (const [, i] of blocks) { if (!hard) break; if ([...spots].every(s => Math.abs(s - i) >= long)) { spots.add(i); hard--; } }
  return [...spots].sort((a, b) => a - b);
}
async function* framesFrom(sink, times, start, count) {
  const from = times[start][0]; let n = 0;
  for await (const sample of sink.samples(from, start + count < times.length ? times[start + count][0] : Infinity)) {
    if (n >= count) { sample.close(); break; }
    if (sample.timestamp < from - 1e-4) { sample.close(); continue; }
    n++; yield sample;
  }
}

/* ---------- 2. the encoder ---------- */
async function pickEncoder(want, info, fps) {
  const n = info.width * info.height > 2228224 ? (fps > 31 ? 3 : 2) : (fps > 31 ? 1 : 0), codec = CODECS[want];
  for (const hardwareAcceleration of ['prefer-hardware', 'no-preference']) {
    const config = { codec: codec.text(n), width: info.width, height: info.height, framerate: Math.max(1, Math.round(fps * 1000) / 1000), bitrateMode: 'quantizer', latencyMode: 'quality', hardwareAcceleration, ...(want === 'av1' ? {} : { [want]: { format: want } }) };
    try { if ((await VideoEncoder.isConfigSupported(config)).supported) return { ...codec, id: want, config }; } catch {}
  }
  throw new Keep('review', `This browser cannot make ${codec.name} videos at this size with a quality setting. Pick another format, or use Chrome or Edge on a laptop.`);
}
async function trial(info, enc, spot, long, q) {
  const { width, height } = info, before = [], after = [], sizes = []; let config, error; const chunks = [];
  const encoder = new VideoEncoder({ output: (c, m) => { if (m?.decoderConfig) config = m.decoderConfig; chunks.push(c); sizes.push(c.byteLength); }, error: e => { error = e; } });
  encoder.configure(enc.config);
  for await (const sample of framesFrom(info.sink, info.times, spot, long)) {
    const frame = sample.toVideoFrame(); sample.close();
    try { before.push(await brightness(frame, width, height)); encoder.encode(frame, { keyFrame: before.length === 1, [enc.key]: { quantizer: q } }); } finally { frame.close(); }
  }
  await encoder.flush().catch(e => { error ||= e; }); if (encoder.state !== 'closed') encoder.close(); if (error) throw error;
  const jobs = [], decoder = new VideoDecoder({ output: f => { jobs.push(brightness(f, width, height).finally(() => f.close())); }, error: e => { error = e; } });
  decoder.configure(config); for (const c of chunks) decoder.decode(c); await decoder.flush().catch(e => { error ||= e; }); if (decoder.state !== 'closed') decoder.close(); if (error) throw error;
  after.push(...await Promise.all(jobs));
  if (after.length !== before.length || !before.length) throw Error('The test scene lost a frame.');
  return { value: score({ width, height, pairs: before.map((b, i) => [b, after[i]]) }), key: sizes[0], rest: sizes.slice(1).reduce((a, b) => a + b, 0) / Math.max(1, sizes.length - 1) };
}
async function attempt(info, enc, spots, long, q, every) {
  const runs = []; for (const s of spots) { await wait(); runs.push(await trial(info, enc, s, long, q)); }
  const values = await Promise.all(runs.map(r => r.value)), mean = k => runs.slice(0, spots.length).reduce((a, r) => a + r[k], 0) / runs.length;
  return { q, worst: Math.min(...values), bytes: Math.round(mean('rest') * info.times.length + (mean('key') - mean('rest')) * Math.ceil(info.times.length / every)) };
}
/* the strongest squeeze whose worst scene still looks the same */
async function findQuality(info, enc, every, room) {
  const long = Math.min(info.width * info.height > 4e6 ? 10 : 16, info.times.length), spots = scenes(info.times, 4, long, .5, 3), tried = [];
  let low = enc.low, high = enc.high, q = enc.first, best = null;
  for (let i = 0; i < 6 && low <= high; i++) {
    tell('step', { text: 'Finding the best quality level', part: i / 6 });
    let r; try { r = await attempt(info, enc, spots, long, q, every); }
    catch (e) { if (!(enc.wide > 1 && high > 63) || stopped) throw e; high = 63; q = 28; enc.low = low = 6; enc.wide = 1; continue; } /* some browsers count AV1 to 63 */ tried.push(r); tell('tried', { q, worst: r.worst, bytes: r.bytes });
    if (r.worst >= AIM) { best = r; low = q + enc.wide; if (r.worst < AIM + .45) break; }
    else { high = q - enc.wide; if (r.bytes >= room) break; } // already too big, and better quality only gets bigger
   
    const a = tried.filter(t => t.worst >= AIM).sort((x, y) => y.q - x.q)[0], b = tried.filter(t => t.worst < AIM).sort((x, y) => x.q - y.q)[0];
    if (a && b) q = Math.floor(a.q + (b.q - a.q) * (a.worst - AIM) / Math.max(.01, a.worst - b.worst)); else q += enc.wide * (a ? Math.max(3, Math.round((a.worst - AIM) * 2.5)) : -Math.max(3, Math.round((AIM - b.worst) * 1.6)));
    q = Math.min(high, Math.max(low, q));
  }
  return { best, tried };
}

/* ---------- 3. write the whole video ---------- */
async function write(info, enc, q, every, name, type) {
  const root = await navigator.storage.getDirectory(), handle = await root.getFileHandle(name, { create: true });
  const disk = open = await handle.createSyncAccessHandle(); disk.truncate(0);
  const target = new StreamTarget(new WritableStream({ write({ data, position }) { let at = 0; while (at < data.byteLength) { const n = disk.write(data.subarray(at), { at: position + at }); if (!n) throw new Keep('review', 'There is not enough free space on this device.'); at += n; } } }), { chunked: true });
  const output = new Output({ format: type === 'webm' ? new WebMOutputFormat() : new Mp4OutputFormat({ fastStart: 'reserve' }), target });
  const picture = new EncodedVideoPacketSource(enc.id), sounds = [];
  output.addVideoTrack(picture, { rotation: info.rotation, ...(info.flip ? { flip: true } : {}), maximumPacketCount: info.times.length, languageCode: await info.video.getLanguageCode(), name: await info.video.getName() || undefined, disposition: await info.video.getDisposition() });
  for (const a of info.audio) { const source = new EncodedAudioPacketSource(a.codec); output.addAudioTrack(source, { maximumPacketCount: a.list.length, languageCode: await a.track.getLanguageCode(), name: await a.track.getName() || undefined, disposition: await a.track.getDisposition() }); sounds.push([a, source]); }
  try { const tags = await info.input.getMetadataTags(); output.setMetadataTags(tags); info.title = tags.title; } catch { info.warnings.push('The title and other tags inside the file could not be copied.'); }
  await output.start();
  let error, saved = Promise.resolve(), done = 0, seen = -Infinity, ended = false; const total = info.times.length, t0 = performance.now(); let paused = 0;
  const encoder = new VideoEncoder({
    error: e => { error = e; },
    output: (chunk, meta) => {
      if (meta?.decoderConfig) {
        const d = meta.decoderConfig = { ...meta.decoderConfig }, c = info.color;
        if (c && Object.values(c).some(v => v != null)) d.colorSpace = c;
        if (info.config?.displayAspectWidth) { d.displayAspectWidth = info.config.displayAspectWidth; d.displayAspectHeight = info.config.displayAspectHeight; }
      }
      const p = EncodedPacket.fromEncodedChunk(chunk), exact = info.exact.get(chunk.timestamp), packet = exact ? p.clone({ timestamp: exact[0], duration: exact[2] || p.duration }) : p;
      saved = saved.then(() => picture.add(packet, meta)).then(() => { seen = packet.timestamp; }).catch(e => { error ||= e; });
    }
  });
  encoder.configure(enc.config);
  const copySound = sounds.map(async ([a, source]) => {
    const meta = { decoderConfig: await a.track.getDecoderConfig() };
    for await (const p of new EncodedPacketSink(a.track).packets()) { while (p.timestamp > seen + 4 && !ended && !error && !stopped) await new Promise(r => setTimeout(r, 15)); if (stopped || error) return; await source.add(p, meta); }
    source.close?.();
  });
  copySound.forEach(p => p.catch(e => { error ||= e; }));
  try {
    for await (const sample of info.sink.samples()) {
      if (gate) { const p = performance.now(); await wait().catch(e => { sample.close(); throw e; }); paused += performance.now() - p; }
      if (stopped || error) { sample.close(); if (stopped) await wait(); throw error; }
      const frame = sample.toVideoFrame(); sample.close();
      try { encoder.encode(frame, { keyFrame: done % every === 0, [enc.key]: { quantizer: q } }); } finally { frame.close(); }
      if (++done % 12 === 0) { const s = (performance.now() - t0 - paused) / 1000; tell('step', { text: 'Making the smaller copy', part: done / total, left: s > 2 ? s / done * (total - done) : null }); }
      while (encoder.encodeQueueSize > 6 && !error) await new Promise(r => { encoder.addEventListener('dequeue', r, { once: true }); setTimeout(r, 200); });
    }
    await encoder.flush(); await saved; ended = true; await Promise.all(copySound); await wait(); if (error) throw error;
    await output.finalize(); disk.flush();
  } finally { ended = true; if (encoder.state !== 'closed') encoder.close(); if (output.state !== 'finalized') await output.cancel().catch(() => {}); disk.close(); open = null; }
  if (done !== total) throw new Keep('review', `Only ${done} of ${total} frames could be read from the original.`);
  return handle.getFile();
}

/* ---------- 4. check the finished file against the original ---------- */
async function check(info, enc, file, fps) {
  const out = await look(file), problems = [], times = (await packets(out.video)).sort((a, b) => a[0] - b[0]);
  if (out.codec !== enc.id) problems.push('The format is not what was asked for.');
  if (out.showWidth !== info.showWidth || out.showHeight !== info.showHeight || out.rotation !== info.rotation) problems.push('The resolution or shape changed.');
  if (times.length !== info.times.length) problems.push(`The number of frames changed (${info.times.length} before, ${times.length} after).`);
  const end = l => l.at(-1)[0] + l.at(-1)[2], gap = Math.abs((end(times) - times[0][0]) - (end(info.times) - info.times[0][0])); if (gap > Math.max(.05, 1.5 / fps)) problems.push('The length changed.');
  const shift = times.length === info.times.length ? Math.max(...times.map((t, i) => Math.abs(t[0] - info.times[i][0]))) : 0; if (shift > .6 / fps) problems.push('The timing of some frames changed.');
  const sound = await out.input.getAudioTracks(); if (sound.length !== info.audio.length) problems.push('A sound track is missing.');
  for (let i = 0; i < sound.length && i < info.audio.length; i++) { const l = await packets(sound[i]), was = info.audio[i].list; if (l.length !== was.length || l.reduce((a, p) => a + p[1], 0) !== was.reduce((a, p) => a + p[1], 0)) problems.push('The sound changed.'); }
  if (info.title && (await out.input.getMetadataTags()).title !== info.title) info.warnings.push('The title inside the file could not be copied.');
  if (problems.length) return { problems, points: [] };
  const sink = new VideoSampleSink(out.video); let count = 0;
  for await (const s of sink.samples()) { if (!count) { const f = s.toVideoFrame(), { width, height } = f.visibleRect; f.close(); if (width !== info.width || height !== info.height) { s.close(); return { problems: ['The resolution changed.'], points: [] }; } } s.close(); if (++count % 30 === 0) { await wait(); tell('step', { text: 'Checking that every frame plays', part: count / times.length * .6 }); } }
  if (count !== times.length) return { problems: [`Only ${count} of ${times.length} frames of the new file play.`], points: [] };
  const long = Math.min(info.width * info.height > 4e6 ? 12 : 24, times.length), spots = scenes(info.times, 7, long, .2, 3), points = []; let n = 0;
  for (const s of spots) {
    await wait(); tell('step', { text: 'Comparing with the original', part: .6 + .4 * n++ / spots.length });
    const a = framesFrom(info.sink, info.times, s, long), b = framesFrom(sink, times, s, long), pairs = [];
    for (;;) { const [x, y] = await Promise.all([a.next(), b.next()]); if (x.done || y.done) { x.value?.close(); y.value?.close(); break; } const f = x.value.toVideoFrame(), g = y.value.toVideoFrame(); x.value.close(); y.value.close(); try { pairs.push(await Promise.all([brightness(f, info.width, info.height), brightness(g, info.width, info.height)])); } finally { f.close(); g.close(); } }
    await a.return?.(); await b.return?.();
    points.push({ at: info.times[s][0], value: score({ width: info.width, height: info.height, pairs }) });
  }
  for (const p of points) p.value = await p.value;
  out.input.dispose?.(); return { problems, points };
}

/* ---------- the whole job ---------- */
async function shrink({ file, name }) {
  tell('step', { text: 'Reading the video', part: 0 });
  const info = await look(file); info.warnings = [];
  const facts = { width: info.showWidth, height: info.showHeight, from: NAMES[info.codec] || info.codec || 'Unknown', before: file.size };
  try {
    if (!info.codec || !await info.video.canDecode()) throw new Keep('review', 'This browser cannot open this kind of video.');
    if (info.hdr) throw new Keep('review', 'This video has HDR colour. The browser can only save normal colour, which would change how it looks.');
    info.sink = new VideoSampleSink(info.video);
    const first = await info.sink.getSample(await info.video.getFirstTimestamp()), kind = first?.format, seen = first?.toVideoFrame(); if (seen) { info.width = seen.visibleRect.width; info.height = seen.visibleRect.height; seen.close(); } first?.close();
    if (!/^(I420|NV12)$/.test(kind || '')) throw new Keep('review', 'This video uses 10-bit or unusual colour. The browser can only save 8-bit, which could change how it looks.');
    info.times = (await packets(info.video)).sort((a, b) => a[0] - b[0]); if (info.times.length < 2) throw new Keep('review', 'This video is too short to check.');
    info.exact = new Map(info.times.map(t => [Math.round(t[0] * 1e6), t]));
    const span = info.times.at(-1)[0] + info.times.at(-1)[2] - info.times[0][0], fps = info.times.length / span; Object.assign(facts, { fps, seconds: span }); tell('facts', facts);
    info.audio = []; for (const track of await info.input.getAudioTracks()) info.audio.push({ track, codec: await track.getCodec(), list: await packets(track) });
    const soundBytes = info.audio.reduce((n, a) => n + a.list.reduce((s, p) => s + p[1], 0), 0);
    if (await hasSubtitles(file, info.format)) info.warnings.push('This file has subtitles or chapters inside. They are not in the smaller copy, so keep the original if you need them.');
    const room = await navigator.storage.estimate(); if (room.quota - room.usage < file.size) throw new Keep('review', 'There is not enough free space on this device.');
    const every = Math.max(24, Math.round(fps * 5)), candidates = [];
    const type = /webm/i.test(info.format) ? 'webm' : 'mp4';
    const allowed = (type === 'webm' ? new WebMOutputFormat() : new Mp4OutputFormat()).getSupportedAudioCodecs();
    if (info.audio.some(a => !allowed.includes(a.codec))) throw new Keep('review', 'Audio cannot be copied without changing it.');
    let tested = false;
    for (const key of type === 'webm' || info.width % 2 || info.height % 2 ? ['av1'] : ['av1','hevc','avc']) {
      await wait();
      try {
        const enc = await pickEncoder(key, info, fps);
        const { best } = await findQuality(info, enc, every, file.size - soundBytes);
        tested = true;
        if (best && best.bytes + soundBytes < file.size * .995) candidates.push({enc,best});
      } catch (e) { if (stopped || e.name === 'AbortError') throw e; }
    }
    const larger = 'No smaller copy passed the visual quality target. Your original was kept.';
    if (!tested) throw new Keep('review', 'This browser could not complete a quality check. Your original was kept.');
    if (!candidates.length) throw new Keep('larger', larger);
    const {enc,best} = candidates.sort((a,b)=>a.best.bytes-b.best.bytes)[0];
    let q = best.q, made, result;
    for (let round = 0; round < 2; round++) {
      made = await write(info, enc, q, every, name, type);
      if (made.size >= file.size) throw new Keep('larger', larger);
      result = await check(info, enc, made, fps); if (result.problems.length) throw new Keep('review', result.problems.join(' ') + ' The smaller copy was thrown away.');
      if (Math.min(...result.points.map(p => p.value)) >= GOAL) break;
      if (round || q - 3 * enc.wide < enc.low) throw new Keep('review', `One scene scored ${Math.min(...result.points.map(p => p.value)).toFixed(1)}, below ${GOAL}. The smaller copy was thrown away.`);
      q -= 3 * enc.wide; tell('step', { text: 'One scene was not good enough, trying again with higher quality', part: 0 });
    }
    const values = result.points.map(p => p.value);
    return { ...facts, status: info.warnings.length ? 'review' : 'done', made, type, to: enc.name, after: made.size, points: result.points, worst: Math.min(...values), mean: values.reduce((a, b) => a + b, 0) / values.length, warnings: info.warnings, frames: info.times.length };
  } catch (e) { if (e instanceof Keep) return { ...facts, status: e.status, reason: e.message, warnings: info.warnings }; throw e; }
  finally { info.input.dispose?.(); }
}
const sweep = async name => { try { open?.close(); } catch {} open = null; try { await (await navigator.storage.getDirectory()).removeEntry(name); } catch {} };

/* ---------- 5. save into the folder the user picked, never over another file ---------- */
async function save({ name, folder, sub, base, type }) {
  const root = await navigator.storage.getDirectory(), file = await (await root.getFileHandle(name)).getFile();
  const at = await put(folder, sub, base, '.' + type, file); await sweep(name); return at;
}
async function put(folder, sub, base, ext, file) {
  const dir = sub ? await folder.getDirectoryHandle(sub, { create: true }) : folder;
  for (let n = 1; n < 200; n++) {
    const label = base + (n > 1 ? ` (${n})` : '') + ext;
    try { await dir.getFileHandle(label); continue; } catch (e) { if (e.name !== 'NotFoundError') { if (e.name === 'TypeMismatchError') continue; throw e; } }
    const handle = await dir.getFileHandle(label, { create: true });
    try { const w = await handle.createWritable(); await file.stream().pipeTo(w); if ((await handle.getFile()).size !== file.size) throw Error('The saved file is not complete.'); return (sub ? sub + '/' : '') + label; }
    catch (e) { await dir.removeEntry(label).catch(() => {}); throw e; }
  }
  throw Error('Too many files with this name.');
}
self.onmessage = async ({ data }) => {
  if (data.cmd === 'pause') { if (!gate) { gate = {}; gate.promise = new Promise(r => { gate.go = r; }); } return; }
  if (data.cmd === 'resume') { const g = gate; gate = null; g?.go(); return; }
  if (data.cmd === 'cancel') { stopped = true; const g = gate; gate = null; g?.go(); if (!busy) { await sweep(data.name); tell('cancelled'); } return; }
  busy = true; if (data.helper) helper = data.helper;
  try {
    if (data.cmd === 'look') { const i = await look(data.file); tell('looked', { width: i.showWidth, height: i.showHeight, codec: NAMES[i.codec] || i.codec, seconds: await i.video.getDurationFromMetadata().catch(() => null) }); i.input.dispose?.(); }
    else if (data.cmd === 'shrink') { const r = await shrink(data); if (!r.made) await sweep(data.name); tell('result', { result: r }); }
    else if (data.cmd === 'save') tell('saved', { path: await save(data) });
    else if (data.cmd === 'copy') tell('saved', { path: await put(data.folder, data.sub, data.base, data.ext, data.file) });
  } catch (e) {
    if (data.cmd === 'shrink' || stopped) await sweep(data.name);
    if (stopped || e?.name === 'AbortError') tell('cancelled'); else tell('failed', { message: e instanceof Keep ? e.message : e?.name === 'QuotaExceededError' ? 'There is not enough free space on this device.' : e?.message || 'Something went wrong.' });
  } finally { busy = false; }
};
