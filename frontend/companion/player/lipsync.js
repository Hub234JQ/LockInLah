import { a as findSegmentByChar, i as findSegmentAt, n as buildVisemeTimelineSync, o as scaleTimeline, r as concatTimelines, t as buildVisemeTimeline } from "./viseme-MnO5XZAu.js";
// src/engine/audioLipSync.ts
function clamp(v, lo, hi) {
	if (!Number.isFinite(v)) return lo <= 0 && hi >= 0 ? 0 : lo;
	return Math.max(lo, Math.min(hi, v));
}
function percentile(values, p) {
	if (values.length === 0) return 0;
	const sorted = Float32Array.from(values).sort();
	return sorted[clamp(Math.floor(p * (sorted.length - 1)), 0, sorted.length - 1)];
}
/**
* Scans the whole decoded audio once before playback (usually <2ms): 10ms loudness envelope,
* sibilant features and real voiced spans.
*/
function analyzeAudioBuffer(buffer, hopMs = 10) {
	const safeHopMs = Number.isFinite(hopMs) && hopMs > 0 ? hopMs : 10;
	const sr = buffer.sampleRate;
	const len = buffer.length;
	const chCount = buffer.numberOfChannels;
	if (!Number.isFinite(sr) || sr <= 0 || len <= 0 || chCount <= 0) return {
		durationMs: 0,
		hopMs: safeHopMs,
		energy: /* @__PURE__ */ new Float32Array(0),
		sibilant: /* @__PURE__ */ new Float32Array(0),
		voiced: /* @__PURE__ */ new Uint8Array(0),
		islands: []
	};
	const durationMs = len / sr * 1e3;
	const mono = new Float32Array(len);
	for (let c = 0; c < chCount; c++) {
		const ch = buffer.getChannelData(c);
		const gain = 1 / chCount;
		for (let i = 0; i < len; i++) {
			const sample = ch[i];
			if (Number.isFinite(sample)) mono[i] += sample * gain;
		}
	}
	const hopSamples = Math.max(1, Math.round(sr * safeHopMs / 1e3));
	const winSamples = Math.max(hopSamples, Math.round(sr * 25 / 1e3));
	const frameCount = Math.max(1, Math.ceil(len / hopSamples));
	const rawRms = new Float32Array(frameCount);
	const rawZcr = new Float32Array(frameCount);
	for (let f = 0; f < frameCount; f++) {
		const center = f * hopSamples;
		const start = Math.max(0, center - (winSamples >> 1));
		const end = Math.min(len, start + winSamples);
		const count = Math.max(1, end - start);
		let sumSq = 0;
		let crossings = 0;
		let prev = mono[start];
		for (let i = start; i < end; i++) {
			const s = mono[i];
			sumSq += s * s;
			if (s >= 0 && prev < 0 || s < 0 && prev >= 0) crossings++;
			prev = s;
		}
		rawRms[f] = Math.sqrt(sumSq / count);
		rawZcr[f] = crossings / count * (sr * .5);
	}
	const ABS_NOISE_FLOOR = .004;
	const MAX_AMBIENT_NOISE_RMS = .025;
	const p05 = percentile(rawRms, .05);
	const p94 = percentile(rawRms, .94);
	let noiseFloor = ABS_NOISE_FLOOR;
	if (p94 <= MAX_AMBIENT_NOISE_RMS) noiseFloor = Math.max(ABS_NOISE_FLOOR, p05 * 1.45);
	else if (p05 <= MAX_AMBIENT_NOISE_RMS && p05 <= p94 * .25) noiseFloor = Math.max(ABS_NOISE_FLOOR, p05 * 1.45);
	const peakCeil = Math.max(noiseFloor + .04, p94);
	const dynSpan = Math.max(.03, peakCeil - noiseFloor);
	const energy = new Float32Array(frameCount);
	const sibilant = new Float32Array(frameCount);
	for (let f = 0; f < frameCount; f++) {
		const norm = clamp((rawRms[f] - noiseFloor) / dynSpan, 0, 1);
		energy[f] = norm > .015 ? Math.pow(norm, .76) : 0;
		const sibScore = clamp((rawZcr[f] - 2600) / 3200, 0, 1);
		sibilant[f] = energy[f] > .04 ? sibScore : 0;
	}
	const smoothEnergy = new Float32Array(frameCount);
	for (let f = 0; f < frameCount; f++) {
		const prev = f > 0 ? energy[f - 1] : energy[f];
		const next = f + 1 < frameCount ? energy[f + 1] : energy[f];
		smoothEnergy[f] = prev * .22 + energy[f] * .56 + next * .22;
	}
	const voiced = new Uint8Array(frameCount);
	let active = false;
	for (let f = 0; f < frameCount; f++) {
		const e = smoothEnergy[f];
		if (!active && e >= .11) active = true;
		else if (active && e < .05) active = false;
		voiced[f] = active ? 1 : 0;
	}
	const maxBridgeFrames = Math.round(95 / safeHopMs);
	let gapStart = -1;
	for (let f = 0; f < frameCount; f++) if (voiced[f] === 0) {
		if (gapStart < 0) gapStart = f;
	} else {
		if (gapStart > 0 && f - gapStart <= maxBridgeFrames) for (let k = gapStart; k < f; k++) voiced[k] = 1;
		gapStart = -1;
	}
	const minIslandFrames = Math.max(2, Math.round(40 / safeHopMs));
	const islands = [];
	let runStart = -1;
	for (let f = 0; f <= frameCount; f++) {
		const v = f < frameCount ? voiced[f] : 0;
		if (v === 1 && runStart < 0) runStart = f;
		else if (v === 0 && runStart >= 0) {
			if (f - runStart >= minIslandFrames) {
				let peak = 0;
				for (let k = runStart; k < f; k++) if (smoothEnergy[k] > peak) peak = smoothEnergy[k];
				islands.push({
					startMs: runStart * safeHopMs,
					endMs: Math.min(durationMs, f * safeHopMs),
					peak
				});
			} else for (let k = runStart; k < f; k++) voiced[k] = 0;
			runStart = -1;
		}
	}
	return {
		durationMs,
		hopMs: safeHopMs,
		energy: smoothEnergy,
		sibilant,
		voiced,
		islands
	};
}
/**
* Returns true when pre-scanned audio contains sustained audible energy (excluding silence or a stray click).
* Used to decide whether a zero-island analysis should fall back to a scaled viseme timeline
* rather than locking the mouth closed.
*/
function hasAudibleEnergy(analysis, minEnergy = .045) {
	const n = analysis.energy.length;
	if (n === 0) return false;
	let activeFrames = 0;
	let run = 0;
	let maxRun = 0;
	for (let i = 0; i < n; i++) if (analysis.energy[i] >= minEnergy) {
		activeFrames++;
		run++;
		if (run > maxRun) maxRun = run;
	} else run = 0;
	const hopMs = Number.isFinite(analysis.hopMs) && analysis.hopMs > 0 ? analysis.hopMs : 10;
	const minFrames = Math.min(n, Math.max(1, Math.round(40 / hopMs)));
	return maxRun >= minFrames && activeFrames / n >= .05;
}
/** Linearly samples the pre-analysed envelope at a given millisecond (supports lookahead). */
function sampleAudioFrame(analysis, ms) {
	const n = analysis.energy.length;
	if (n === 0 || !Number.isFinite(ms) || !Number.isFinite(analysis.durationMs) || !Number.isFinite(analysis.hopMs) || analysis.hopMs <= 0 || ms < 0 || ms > analysis.durationMs) return {
		energy: 0,
		sibilant: 0,
		voiced: false
	};
	const f = ms / analysis.hopMs;
	const i0 = clamp(Math.floor(f), 0, n - 1);
	const i1 = clamp(i0 + 1, 0, n - 1);
	const frac = f - i0;
	return {
		energy: analysis.energy[i0] * (1 - frac) + analysis.energy[i1] * frac,
		sibilant: analysis.sibilant[i0] * (1 - frac) + analysis.sibilant[i1] * frac,
		voiced: analysis.voiced[i0] === 1 || analysis.voiced[i1] === 1
	};
}
/**
* Aligns the text-derived viseme timeline to the real speech islands (VAD):
* - Leading silence, mid-sentence breaths and trailing silence are strictly REST (never open the mouth without sound)
* - When the clause count matches the island count, map them one-to-one onto the real start/end times
* - Otherwise map proportionally by total voiced time and skip every real pause
*/
function alignTimelineToAudio(base, analysis) {
	const totalMs = analysis.durationMs;
	const islands = analysis.islands;
	if (base.segments.length === 0 || islands.length === 0 || totalMs <= 0) return base;
	const clauses = [];
	let cur = [];
	for (const seg of base.segments) if (seg.viseme === "REST" && seg.durMs >= 110) {
		if (cur.length > 0) {
			clauses.push(cur);
			cur = [];
		}
	} else cur.push(seg);
	if (cur.length > 0) clauses.push(cur);
	const trimmedClauses = clauses.map((cl) => {
		let s = 0;
		let e = cl.length;
		while (s < e && cl[s].viseme === "REST") s++;
		while (e > s && cl[e - 1].viseme === "REST") e--;
		return cl.slice(s, e);
	}).filter((cl) => cl.length > 0);
	if (trimmedClauses.length === 0) return base;
	const out = [];
	let cursorMs = 0;
	const pushSeg = (viseme, startMs, durMs, charIndex) => {
		if (durMs <= .5) return;
		const prev = out[out.length - 1];
		if (prev && prev.viseme === viseme && Math.abs(prev.startMs + prev.durMs - startMs) < 1) prev.durMs += durMs;
		else out.push({
			viseme,
			startMs,
			durMs,
			charIndex
		});
	};
	if (trimmedClauses.length === islands.length) for (let k = 0; k < islands.length; k++) {
		const isl = islands[k];
		const cl = trimmedClauses[k];
		if (isl.startMs > cursorMs + 1) pushSeg("REST", cursorMs, isl.startMs - cursorMs, cl[0].charIndex);
		const clDur = cl.reduce((acc, s) => acc + s.durMs, 0);
		const islDur = Math.max(10, isl.endMs - isl.startMs);
		const scale = clDur > 0 ? islDur / clDur : 1;
		let t = isl.startMs;
		for (const s of cl) {
			const d = s.durMs * scale;
			pushSeg(s.viseme, t, d, s.charIndex);
			t += d;
		}
		cursorMs = isl.endMs;
	}
	else {
		const flatSpeech = [];
		for (const cl of trimmedClauses) for (const s of cl) flatSpeech.push(s);
		const speechTotal = flatSpeech.reduce((acc, s) => acc + s.durMs, 0);
		const voicedTotal = islands.reduce((acc, isl) => acc + (isl.endMs - isl.startMs), 0);
		if (speechTotal <= 0 || voicedTotal <= 0) return base;
		const scale = voicedTotal / speechTotal;
		let islIdx = 0;
		let islOffset = 0;
		if (islands[0].startMs > 1) {
			pushSeg("REST", 0, islands[0].startMs, flatSpeech[0].charIndex);
			cursorMs = islands[0].startMs;
		}
		for (const seg of flatSpeech) {
			let rem = seg.durMs * scale;
			while (rem > .5 && islIdx < islands.length) {
				const isl = islands[islIdx];
				const avail = isl.endMs - isl.startMs - islOffset;
				if (avail <= .5) {
					const prevEnd = isl.endMs;
					islIdx++;
					islOffset = 0;
					if (islIdx < islands.length) {
						const nextStart = islands[islIdx].startMs;
						if (nextStart > prevEnd + 1) pushSeg("REST", prevEnd, nextStart - prevEnd, seg.charIndex);
						cursorMs = nextStart;
					}
					continue;
				}
				const take = Math.min(rem, avail);
				const startAt = isl.startMs + islOffset;
				pushSeg(seg.viseme, startAt, take, seg.charIndex);
				islOffset += take;
				cursorMs = startAt + take;
				rem -= take;
			}
		}
	}
	if (totalMs > cursorMs + 1) {
		const lastChar = out.length > 0 ? out[out.length - 1].charIndex : 0;
		pushSeg("REST", cursorMs, totalMs - cursorMs, lastChar);
	}
	return {
		segments: out,
		totalMs
	};
}
/**
* Time constant (s) that reproduces an AnalyserNode `smoothingTimeConstant` read once per 60 Hz frame.
* The node applies that factor on every read, so its smoothing speeds up at higher frame rates.
*/
function analyserSmoothingTauSec(smoothingTimeConstant) {
	return -.016666666666666666 / Math.log(Number.isFinite(smoothingTimeConstant) ? Math.max(1e-6, Math.min(1 - 1e-6, smoothingTimeConstant)) : .65);
}
const DB_TO_MAGNITUDE = Math.LN10 / 20;
/** Number of leading bins (of `binCount`) that cover 0..`hz`. */
function spectrumBinsThroughHz(hz, binCount, sampleRate) {
	if (!Number.isFinite(hz) || !Number.isFinite(binCount) || !Number.isFinite(sampleRate) || binCount <= 0 || sampleRate <= 0) return 0;
	return Math.max(0, Math.min(binCount, Math.ceil(hz / (sampleRate * .5 / binCount)) + 1));
}
/**
* AnalyserNode-style smoothing of linear bin magnitudes with a time constant instead of a per-read
* factor. Read `freqDb` with `smoothingTimeConstant = 0`; the first `magState.length` bins are
* overwritten with the smoothed dB spectrum (size `magState` to the bins the consumer reads).
* `dtMicros` is the frame time in whole microseconds: an integer argument does not box a
* HeapNumber per call the way a computed double does.
*/
function smoothSpectrumDbInPlace(freqDb, magState, dtMicros, tauSec) {
	const alpha = 1 - Math.exp(-(dtMicros * 1e-6) / tauSec);
	const n = Math.min(freqDb.length, magState.length);
	for (let i = 0; i < n; i++) {
		const db = freqDb[i];
		const mag = db > -1e3 ? Math.exp(db * DB_TO_MAGNITUDE) : 0;
		const s = magState[i] + (mag - magState[i]) * alpha;
		magState[i] = s;
		freqDb[i] = s > 0 ? Math.log(s) / DB_TO_MAGNITUDE : -Infinity;
	}
}
/** Allocates a zeroed cue record for `extractLiveFormantCuesInto` scratch use. */
function createLiveFormantCues() {
	return {
		sibilance: 0,
		formBias: 0,
		roundBias: 0,
		confidence: 0
	};
}
const SPREAD_PRIOR_DB = -12;
const ROUND_PRIOR_DB = 20;
const FORMANT_PRIOR_SEC = .5;
const FORMANT_MEAN_TAU_SEC = 4;
const SPREAD_SCALE_DB = 8;
const ROUND_SCALE_DB = 8;
const FLATNESS_NOISE_DB = -3.5;
const F2_PRESENCE_FLOOR_DB = -50;
const F2_PRESENCE_RAMP_DB = 6;
const SILENT_LEVEL_DB = -100;
/** Allocates a tracker at the priors; keep one per audio source. */
function createLiveFormantTracker() {
	return {
		spreadMeanDb: SPREAD_PRIOR_DB,
		roundMeanDb: ROUND_PRIOR_DB,
		voicedSec: 0
	};
}
const VOCAL_BAND_HZ = [
	200,
	450,
	1e3,
	1700,
	3200
];
const SIBILANT_BAND_HZ = [4200, 8200];
/** Highest frequency `extractLiveFormantCuesInto` reads; bins above it can stay unsmoothed. */
const LIVE_FORMANT_MAX_HZ = SIBILANT_BAND_HZ[1];
const bandPowerScratch = /* @__PURE__ */ new Float64Array(4);
const DB_TO_POWER = Math.LN10 / 10;
function writeSilentCues(out) {
	out.sibilance = 0;
	out.formBias = 0;
	out.roundBias = 0;
	out.confidence = 0;
	return out;
}
function edgeBin(hz, hzPerBin, binCount) {
	return clamp(Math.round(hz / hzPerBin), 1, binCount);
}
/**
* Real-time vowel and fricative cues for any fftSize. Compares log band levels, so a cue does not
* depend on loudness; subtracts the voice's running mean of each level difference, so it does not
* depend on the speaker's spectral tilt; and gates on spectral flatness, so noise gives no vowel.
* `dtMicros` (whole microseconds since the last frame) advances the running means. Writes into
* `out` and returns it; allocates nothing.
*/
function extractLiveFormantCuesInto(out, freqDb, sampleRate, tracker, dtMicros) {
	const binCount = freqDb.length;
	if (binCount === 0 || sampleRate <= 0) return writeSilentCues(out);
	const hzPerBin = sampleRate * .5 / binCount;
	let dbSum = 0;
	let vocalBins = 0;
	let vocalPowerSum = 0;
	let lo = edgeBin(VOCAL_BAND_HZ[0], hzPerBin, binCount);
	for (let band = 0; band < 4; band++) {
		const hi = edgeBin(VOCAL_BAND_HZ[band + 1], hzPerBin, binCount);
		let sum = 0;
		for (let i = lo; i < hi; i++) {
			const rawDb = freqDb[i];
			const db = Number.isFinite(rawDb) ? Math.max(-200, Math.min(100, rawDb)) : rawDb === Infinity ? 100 : -200;
			dbSum += db;
			sum += Math.exp(db * DB_TO_POWER);
		}
		vocalBins += hi - lo;
		vocalPowerSum += sum;
		bandPowerScratch[band] = hi > lo ? sum / (hi - lo) : 0;
		lo = hi;
	}
	const sibLo = edgeBin(SIBILANT_BAND_HZ[0], hzPerBin, binCount);
	const sibHi = edgeBin(SIBILANT_BAND_HZ[1], hzPerBin, binCount);
	let sibSum = 0;
	for (let i = sibLo; i < sibHi; i++) {
		const rawDb = freqDb[i];
		if (rawDb > -200) sibSum += Math.exp((rawDb < 100 ? rawDb : 100) * DB_TO_POWER);
	}
	const pSib = sibHi > sibLo ? sibSum / (sibHi - sibLo) : 0;
	const pF1Low = bandPowerScratch[0];
	const pF1High = bandPowerScratch[1];
	const pF2Back = bandPowerScratch[2];
	const pF2Front = bandPowerScratch[3];
	const total = pF1Low + pF1High + pF2Back + pF2Front + 1e-10 + pSib;
	const totalDb = 10 * Math.log10(total + 1e-30);
	if (totalDb < SILENT_LEVEL_DB || vocalBins === 0) return writeSilentCues(out);
	const level = clamp((totalDb + 64) / 26, 0, 1);
	const l1Low = 10 * Math.log10(pF1Low + 1e-30);
	const l1High = 10 * Math.log10(pF1High + 1e-30);
	const l2Back = 10 * Math.log10(pF2Back + 1e-30);
	const l2Front = 10 * Math.log10(pF2Front + 1e-30);
	const f1Db = Math.max(l1Low, l1High);
	const spreadDb = l2Front - .5 * (l1High + l2Back);
	const roundDb = f1Db - l2Back;
	const flatnessDb = dbSum / vocalBins - 10 * Math.log10(vocalPowerSum / vocalBins + 1e-30);
	const f2Presence = clamp((Math.max(l2Back, l2Front) - f1Db - F2_PRESENCE_FLOOR_DB) / F2_PRESENCE_RAMP_DB, 0, 1);
	const voicing = clamp((FLATNESS_NOISE_DB - flatnessDb) / 2.5, 0, 1) * f2Presence;
	const sibShare = pSib / total;
	if (voicing >= .9 && sibShare < .2 && dtMicros > 0 && Number.isFinite(spreadDb) && Number.isFinite(roundDb)) {
		if (!Number.isFinite(tracker.spreadMeanDb)) tracker.spreadMeanDb = SPREAD_PRIOR_DB;
		if (!Number.isFinite(tracker.roundMeanDb)) tracker.roundMeanDb = ROUND_PRIOR_DB;
		if (!Number.isFinite(tracker.voicedSec)) tracker.voicedSec = 0;
		const dtSec = dtMicros * 1e-6;
		const tau = Math.min(FORMANT_MEAN_TAU_SEC, FORMANT_PRIOR_SEC + tracker.voicedSec);
		const a = 1 - Math.exp(-dtSec / tau);
		if (spreadDb < tracker.spreadMeanDb) tracker.roundMeanDb += (roundDb - tracker.roundMeanDb) * a;
		tracker.spreadMeanDb += (spreadDb - tracker.spreadMeanDb) * a;
		tracker.voicedSec = Math.min(FORMANT_MEAN_TAU_SEC, tracker.voicedSec + dtSec);
	}
	const spread = (spreadDb - tracker.spreadMeanDb) / SPREAD_SCALE_DB;
	const round = clamp(-spread, 0, 1) * clamp(1 + (roundDb - tracker.roundMeanDb) / ROUND_SCALE_DB, 0, 1);
	out.sibilance = clamp(sibShare * 2.4, 0, 1) * voicing;
	out.formBias = (clamp(spread, 0, 1) - round) * voicing;
	out.roundBias = round * voicing;
	out.confidence = level * voicing;
	return out;
}
/** Convenience wrapper returning a freshly allocated LiveFormantCues snapshot. */
function extractLiveFormantCues(freqDb, sampleRate, tracker) {
	return extractLiveFormantCuesInto(createLiveFormantCues(), freqDb, sampleRate, tracker ?? createLiveFormantTracker(), 16667);
}
function isAudioContextRunning(ctx) {
	return ctx.state === "running";
}
function safeResumeAudioContext(ctx) {
	if (ctx.state === "closed" || ctx.state === "running") return Promise.resolve();
	try {
		return Promise.resolve(ctx.resume()).catch(() => void 0);
	} catch {
		return Promise.resolve();
	}
}
function safeCloseAudioContext(ctx) {
	if (ctx.state === "closed") return;
	try {
		Promise.resolve(ctx.close()).catch(() => void 0);
	} catch {}
}
const AUDIO_LIPSYNC_RESUME_TIMEOUT_MS = 1500;
const AUDIO_LIPSYNC_RESUME_RETRY_COOLDOWN_MS = 1e3;
function createAudioLipSyncFrame() {
	return {
		open: 0,
		form: 0,
		funnel: 0,
		pucker: 0,
		activity: 0
	};
}
function writeAudioLipSyncFrame(out, open, form, funnel, pucker, activity) {
	out.open = open;
	out.form = form;
	out.funnel = funnel;
	out.pucker = pucker;
	out.activity = activity;
	return out;
}
/**
* Blends a microphone lip-sync frame onto `working` mouth params: open takes the max, vowel form
* merges in proportion to voice activity, and funnel/pucker take the max.
*/
function applyAudioLipSyncToParams(working, lip) {
	if (lip.open > .001) working.ParamMouthOpenY = Math.max(working.ParamMouthOpenY, lip.open);
	if (lip.activity > .01) {
		const blend = lip.activity * .82;
		working.ParamMouthForm = Math.max(-1, Math.min(1, working.ParamMouthForm + (lip.form - working.ParamMouthForm * .32) * blend));
		working.ParamMouthFunnel = Math.max(working.ParamMouthFunnel, lip.funnel);
		working.ParamMouthPucker = Math.max(working.ParamMouthPucker, lip.pucker);
	}
}
const MIC_SPECTRUM_TAU_SEC = analyserSmoothingTauSec(.65);
const NOISE_FLOOR_START = .018;
const NOISE_MIN_WINDOW_SEC = 3;
var AudioLipSyncAnalyzer = class {
	ctx = null;
	sourceNode = null;
	analyser = null;
	stream = null;
	data = null;
	freqDb = null;
	freqMag = null;
	formantScratch = createLiveFormantCues();
	formantTracker = createLiveFormantTracker();
	frameScratch = createAudioLipSyncFrame();
	envVol = 0;
	smoothVol = 0;
	smoothForm = 0;
	smoothFunnel = 0;
	smoothPucker = 0;
	holdTimer = 0;
	noiseFloor = NOISE_FLOOR_START;
	noiseWindowSec = 0;
	noiseWindowMin = Infinity;
	prevNoiseWindowMin = 0;
	sessionSeq = 0;
	resumeToken = 0;
	resumeInFlight = false;
	lastResumeAttemptMs = -Infinity;
	cancelResumeWait = null;
	removeGestureUnlock = null;
	audioContextCtor;
	getUserMediaImpl;
	audioResumeTimeoutMs;
	resumeRetryCooldownMs;
	constructor(options) {
		this.audioContextCtor = options?.audioContextCtor;
		this.getUserMediaImpl = options?.getUserMedia;
		this.audioResumeTimeoutMs = options?.audioResumeTimeoutMs !== void 0 && Number.isFinite(options.audioResumeTimeoutMs) && options.audioResumeTimeoutMs >= 0 ? options.audioResumeTimeoutMs : AUDIO_LIPSYNC_RESUME_TIMEOUT_MS;
		this.resumeRetryCooldownMs = options?.resumeRetryCooldownMs !== void 0 && Number.isFinite(options.resumeRetryCooldownMs) && options.resumeRetryCooldownMs >= 0 ? options.resumeRetryCooldownMs : AUDIO_LIPSYNC_RESUME_RETRY_COOLDOWN_MS;
	}
	resolveAudioContextCtor() {
		if (this.audioContextCtor) return this.audioContextCtor;
		const host = typeof window !== "undefined" ? window : globalThis;
		return host.AudioContext ?? host.webkitAudioContext ?? null;
	}
	triggerContextResume(ctx) {
		const token = ++this.resumeToken;
		this.resumeInFlight = true;
		this.lastResumeAttemptMs = performance.now();
		return safeResumeAudioContext(ctx).finally(() => {
			if (this.ctx === ctx && this.resumeToken === token) this.resumeInFlight = false;
			if (this.ctx === ctx && isAudioContextRunning(ctx)) this.detachGestureUnlock();
		});
	}
	detachGestureUnlock() {
		if (this.removeGestureUnlock) {
			this.removeGestureUnlock();
			this.removeGestureUnlock = null;
		}
	}
	attachGestureUnlock(ctx, seq) {
		if (this.removeGestureUnlock || seq !== this.sessionSeq || this.ctx !== ctx) return;
		if (ctx.state === "closed" || isAudioContextRunning(ctx)) return;
		const host = typeof window !== "undefined" ? window : null;
		if (!host || typeof host.addEventListener !== "function" || typeof host.removeEventListener !== "function") return;
		const events = [
			"pointerdown",
			"touchend",
			"keydown"
		];
		const onGesture = (event) => {
			if (event?.type === "keydown" && event.repeat) return;
			if (seq !== this.sessionSeq || this.ctx !== ctx || ctx.state === "closed" || isAudioContextRunning(ctx)) {
				this.detachGestureUnlock();
				return;
			}
			this.triggerContextResume(ctx);
		};
		for (const event of events) host.addEventListener(event, onGesture, {
			capture: true,
			passive: true
		});
		this.removeGestureUnlock = () => {
			for (const event of events) host.removeEventListener(event, onGesture, { capture: true });
		};
	}
	waitForResume(promise, seq) {
		if (seq !== this.sessionSeq) return Promise.resolve();
		return new Promise((resolve) => {
			let settled = false;
			const finish = () => {
				if (settled) return;
				settled = true;
				globalThis.clearTimeout(timer);
				if (this.cancelResumeWait === finish) this.cancelResumeWait = null;
				resolve();
			};
			const timer = globalThis.setTimeout(finish, this.audioResumeTimeoutMs);
			this.cancelResumeWait = finish;
			promise.finally(finish);
		});
	}
	async start(onEnded) {
		this.stop();
		const seq = ++this.sessionSeq;
		const requestUserMedia = this.getUserMediaImpl ?? (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia ? (constraints) => navigator.mediaDevices.getUserMedia(constraints) : null);
		if (!requestUserMedia) throw new Error("Microphone access is unavailable.");
		const Ctor = this.resolveAudioContextCtor();
		if (!Ctor) throw new Error("AudioContext is unavailable.");
		const ctx = new Ctor();
		this.ctx = ctx;
		let initialResumeSettled = false;
		let initialResumePromise = null;
		if (ctx.state !== "running") initialResumePromise = this.triggerContextResume(ctx).finally(() => {
			initialResumeSettled = true;
		});
		try {
			const stream = await requestUserMedia({
				audio: true,
				video: false
			});
			if (seq !== this.sessionSeq) {
				stream.getTracks().forEach((t) => t.stop());
				return;
			}
			this.stream = stream;
			const audioTracks = stream.getAudioTracks();
			for (const track of audioTracks) track.addEventListener("ended", () => {
				if (seq !== this.sessionSeq) return;
				this.stop();
				onEnded?.();
			}, { once: true });
			if (audioTracks.some((track) => track.readyState === "ended")) {
				this.stop();
				onEnded?.();
				return;
			}
			const src = ctx.createMediaStreamSource(this.stream);
			this.sourceNode = src;
			this.analyser = ctx.createAnalyser();
			this.analyser.fftSize = 1024;
			if ("smoothingTimeConstant" in this.analyser) this.analyser.smoothingTimeConstant = 0;
			src.connect(this.analyser);
			const sampleCount = this.analyser.fftSize || this.analyser.frequencyBinCount || 1024;
			this.data = new Uint8Array(new ArrayBuffer(sampleCount));
			const binCount = this.analyser.frequencyBinCount || Math.floor(sampleCount / 2);
			this.freqDb = typeof this.analyser.getFloatFrequencyData === "function" && binCount > 0 ? new Float32Array(/* @__PURE__ */ new ArrayBuffer(binCount * 4)) : null;
			this.freqMag = this.freqDb ? new Float32Array(/* @__PURE__ */ new ArrayBuffer(spectrumBinsThroughHz(LIVE_FORMANT_MAX_HZ, binCount, ctx.sampleRate || 48e3) * 4)) : null;
			if (ctx.state !== "closed" && !isAudioContextRunning(ctx)) {
				const postGumResume = this.triggerContextResume(ctx);
				const resumeReady = initialResumePromise && !initialResumeSettled ? new Promise((resolve) => {
					initialResumePromise.finally(() => {
						if (isAudioContextRunning(ctx)) resolve();
					});
					postGumResume.finally(resolve);
				}) : postGumResume;
				await this.waitForResume(resumeReady, seq);
				if (seq !== this.sessionSeq) return;
				if (!isAudioContextRunning(ctx)) this.attachGestureUnlock(ctx, seq);
			}
		} catch (err) {
			if (seq === this.sessionSeq) this.stop();
			throw err;
		}
	}
	isRunning() {
		return this.stream !== null && this.analyser !== null;
	}
	stop() {
		this.sessionSeq++;
		this.resumeToken++;
		this.detachGestureUnlock();
		if (this.cancelResumeWait) {
			this.cancelResumeWait();
			this.cancelResumeWait = null;
		}
		this.resumeInFlight = false;
		this.lastResumeAttemptMs = -Infinity;
		if (this.sourceNode) {
			try {
				this.sourceNode.disconnect();
			} catch {}
			this.sourceNode = null;
		}
		if (this.analyser) {
			try {
				this.analyser.disconnect();
			} catch {}
			this.analyser = null;
		}
		if (this.stream) {
			this.stream.getTracks().forEach((t) => t.stop());
			this.stream = null;
		}
		if (this.ctx) {
			const ctx = this.ctx;
			this.ctx = null;
			safeCloseAudioContext(ctx);
		}
		this.data = null;
		this.freqDb = null;
		this.freqMag = null;
		this.formantTracker = createLiveFormantTracker();
		this.envVol = 0;
		this.smoothVol = 0;
		this.smoothForm = 0;
		this.smoothFunnel = 0;
		this.smoothPucker = 0;
		this.holdTimer = 0;
		this.noiseFloor = NOISE_FLOOR_START;
		this.noiseWindowSec = 0;
		this.noiseWindowMin = Infinity;
		this.prevNoiseWindowMin = 0;
	}
	getMouthOpen(options) {
		return this.getMouthStateInto(this.frameScratch, options).open;
	}
	/** Samples the current mouth state into `out` and returns it; allocates nothing per call. */
	getMouthStateInto(out, options) {
		if (!this.analyser || !this.data) return writeAudioLipSyncFrame(out, 0, 0, 0, 0, 0);
		if (!Number.isFinite(this.envVol)) this.envVol = 0;
		if (!Number.isFinite(this.smoothVol)) this.smoothVol = 0;
		if (!Number.isFinite(this.smoothForm)) this.smoothForm = 0;
		if (!Number.isFinite(this.smoothFunnel)) this.smoothFunnel = 0;
		if (!Number.isFinite(this.smoothPucker)) this.smoothPucker = 0;
		if (!Number.isFinite(this.holdTimer)) this.holdTimer = 0;
		if (!Number.isFinite(this.noiseFloor)) this.noiseFloor = NOISE_FLOOR_START;
		const dt = options != null && options.dtSec !== void 0 && Number.isFinite(options.dtSec) && options.dtSec > 0 ? clamp(options.dtSec, 1 / 300, .1) : 1 / 30;
		if (this.ctx && this.ctx.state !== "running") {
			if (this.ctx.state !== "closed") {
				this.attachGestureUnlock(this.ctx, this.sessionSeq);
				const now = performance.now();
				if (!this.resumeInFlight && now - this.lastResumeAttemptMs >= this.resumeRetryCooldownMs) this.triggerContextResume(this.ctx);
			} else this.detachGestureUnlock();
			const decay = Math.exp(-dt / .06);
			this.envVol *= decay;
			this.smoothVol *= decay;
			this.smoothForm *= decay;
			this.smoothFunnel *= decay;
			this.smoothPucker *= decay;
			this.holdTimer = 0;
			if (this.smoothVol < .001) {
				this.envVol = 0;
				this.smoothVol = 0;
				this.smoothForm = 0;
				this.smoothFunnel = 0;
				this.smoothPucker = 0;
				return writeAudioLipSyncFrame(out, 0, 0, 0, 0, 0);
			}
			const act = clamp((this.smoothVol - .06) / .24, 0, 1);
			return writeAudioLipSyncFrame(out, this.smoothVol, this.smoothForm * act, this.smoothFunnel * act, this.smoothPucker * act, act);
		}
		if (this.ctx && isAudioContextRunning(this.ctx)) this.resumeInFlight = false;
		if (this.removeGestureUnlock) this.detachGestureUnlock();
		this.analyser.getByteTimeDomainData(this.data);
		const len = this.data.length;
		if (len === 0) return writeAudioLipSyncFrame(out, this.smoothVol, 0, 0, 0, 0);
		let mean = 0;
		for (let i = 0; i < len; i++) mean += (this.data[i] - 128) / 128;
		mean /= len;
		let sumSq = 0;
		for (let i = 0; i < len; i++) {
			const centered = (this.data[i] - 128) / 128 - mean;
			sumSq += centered * centered;
		}
		const rms = Math.sqrt(sumSq / len);
		this.noiseWindowMin = Math.min(this.noiseWindowMin, rms);
		const recentMin = Math.min(this.noiseWindowMin, this.prevNoiseWindowMin);
		if (rms < this.noiseFloor) this.noiseFloor += (rms - this.noiseFloor) * (1 - Math.exp(-dt / .25));
		else if (recentMin > this.noiseFloor && recentMin < this.noiseFloor + .025) this.noiseFloor = Math.min(.06, this.noiseFloor + (recentMin - this.noiseFloor) * (1 - Math.exp(-dt / 2.5)));
		this.noiseWindowSec += dt;
		if (this.noiseWindowSec >= NOISE_MIN_WINDOW_SEC) {
			this.prevNoiseWindowMin = this.noiseWindowMin;
			this.noiseWindowMin = Infinity;
			this.noiseWindowSec = 0;
		}
		let sibDamp = 1;
		let targetForm = 0;
		let targetFunnel = 0;
		let targetPucker = 0;
		if (this.freqDb && this.freqMag && typeof this.analyser.getFloatFrequencyData === "function") {
			const dtMicros = Math.round(dt * 1e6);
			this.analyser.getFloatFrequencyData(this.freqDb);
			smoothSpectrumDbInPlace(this.freqDb, this.freqMag, dtMicros, MIC_SPECTRUM_TAU_SEC);
			const sampleRate = this.ctx && Number.isFinite(this.ctx.sampleRate) && this.ctx.sampleRate > 0 ? this.ctx.sampleRate : 48e3;
			const formant = extractLiveFormantCuesInto(this.formantScratch, this.freqDb, sampleRate, this.formantTracker, dtMicros);
			if (formant.confidence > .12) {
				const conf = formant.confidence;
				sibDamp = 1 - formant.sibilance * conf * .36;
				targetForm = clamp(formant.formBias * .62 * conf, -.55, .65);
				targetFunnel = clamp(formant.roundBias * .72 * conf, 0, .75);
				targetPucker = clamp(formant.roundBias * .34 * conf, 0, .38);
			}
		}
		const smoothing = clamp(options != null && options.smoothing != null && Number.isFinite(options.smoothing) ? options.smoothing : .35, .05, .85);
		const sensitivity = clamp(options != null && options.sensitivity != null && Number.isFinite(options.sensitivity) ? options.sensitivity : 1, .35, 2);
		const lipSpeed = clamp(options != null && options.lipSpeed != null && Number.isFinite(options.lipSpeed) ? options.lipSpeed : 1, .25, 1.6);
		const gateLow = Math.max(.022, this.noiseFloor * 1.45 + .008);
		const gateSpan = .18 / sensitivity;
		const x = clamp((rms - gateLow) / gateSpan, 0, 1);
		const u = Math.min(1, x / .2);
		const knee = u * u * (3 - 2 * u);
		const target = x > 0 ? clamp(Math.pow(x, .72) * (.25 + .75 * knee) * sibDamp, 0, 1) : 0;
		const smScale = (.55 + smoothing / .35 * .45) * (1 + Math.max(0, smoothing - .35) * .85);
		const invSpeed = 1 / lipSpeed;
		const speedPow85 = Math.pow(invSpeed, .85);
		const tauAttack = .036 * smScale * speedPow85;
		const tauRelease = .105 * smScale * Math.pow(invSpeed, .9);
		const tauMuscle = .032 * smScale * speedPow85;
		const tauShape = .105 * smScale * speedPow85;
		const holdDur = .036 * smScale * Math.pow(invSpeed, .7);
		const maxOpenDelta = 10.5 * lipSpeed / smScale * dt;
		const maxCloseDelta = 5.2 * lipSpeed / smScale * dt;
		if (target >= this.envVol) {
			this.envVol += (target - this.envVol) * (1 - Math.exp(-dt / tauAttack));
			if (this.envVol > .08) this.holdTimer = holdDur;
		} else if (this.holdTimer > 0) {
			this.holdTimer = Math.max(0, this.holdTimer - dt);
			this.envVol += (target - this.envVol) * (1 - Math.exp(-dt / (tauRelease * 2.2)));
		} else this.envVol += (target - this.envVol) * (1 - Math.exp(-dt / tauRelease));
		const nextSmooth = this.smoothVol + (this.envVol - this.smoothVol) * (1 - Math.exp(-dt / tauMuscle));
		const deltaSmooth = nextSmooth - this.smoothVol;
		if (deltaSmooth > maxOpenDelta) this.smoothVol += maxOpenDelta;
		else if (deltaSmooth < -maxCloseDelta) this.smoothVol -= maxCloseDelta;
		else this.smoothVol = nextSmooth;
		const aShape = 1 - Math.exp(-dt / tauShape);
		this.smoothForm += (targetForm - this.smoothForm) * aShape;
		this.smoothFunnel += (targetFunnel - this.smoothFunnel) * aShape;
		this.smoothPucker += (targetPucker - this.smoothPucker) * aShape;
		if (this.smoothVol < .002 && target === 0) this.smoothVol = 0;
		const actT = clamp((this.smoothVol - .06) / .24, 0, 1);
		const activity = actT * actT * (3 - 2 * actT);
		return writeAudioLipSyncFrame(out, this.smoothVol, this.smoothForm * activity, this.smoothFunnel * activity, this.smoothPucker * activity, activity);
	}
};
export { AUDIO_LIPSYNC_RESUME_RETRY_COOLDOWN_MS, AUDIO_LIPSYNC_RESUME_TIMEOUT_MS, AudioLipSyncAnalyzer, LIVE_FORMANT_MAX_HZ, alignTimelineToAudio, analyserSmoothingTauSec, analyzeAudioBuffer, applyAudioLipSyncToParams, buildVisemeTimeline, buildVisemeTimelineSync, concatTimelines, createAudioLipSyncFrame, createLiveFormantCues, createLiveFormantTracker, extractLiveFormantCues, extractLiveFormantCuesInto, findSegmentAt, findSegmentByChar, hasAudibleEnergy, sampleAudioFrame, scaleTimeline, smoothSpectrumDbInPlace, spectrumBinsThroughHz };

//# sourceMappingURL=lipsync.js.map