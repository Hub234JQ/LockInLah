// src/engine/pinyinLoader.ts
let pinyinLoader = null;
function loadPinyin() {
	if (!pinyinLoader) pinyinLoader = import("pinyin-pro").then((mod) => typeof mod.pinyin === "function" ? mod.pinyin : null).catch(() => null);
	return pinyinLoader;
}
// src/engine/viseme.ts
/**
* Text → AIUEO viseme timeline
*
* The built-in browser TTS (Web Speech API) exposes no audio stream, so loudness analysis is
* impossible; visemes are derived from the text instead: Chinese via pinyin (pinyin-pro loaded
* on demand), Japanese via kana rows, English by splitting syllables on vowel groups, and digits
* falling back to their Chinese reading.
*
* Cloud TTS returns real audio; the timeline is then scaled to the actual duration and the
* loudness envelope is layered on top.
*/
const CJK_RE = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;
const KANA_RE = /[\u3041-\u309f\u30a0-\u30ff]/;
const HANGUL_SYLLABLE_RE = /[\uac00-\ud7a3]/;
const HANGUL_NFD_RE = /[\u1100-\u11ff]/;
const HANGUL_JAMO_RE = /[\u3131-\u3163]/;
const LATIN_RE = /[A-Za-z]/;
const DIGIT_RE = /[0-9]/;
const PAUSE_LONG = "。！？.!?;；:：…—";
const PAUSE_SHORT = "，、,";
const PINYIN_INITIALS = [
	"zh",
	"ch",
	"sh",
	"b",
	"p",
	"m",
	"f",
	"d",
	"t",
	"n",
	"l",
	"g",
	"k",
	"h",
	"j",
	"q",
	"x",
	"r",
	"z",
	"c",
	"s"
];
const KANA_ROWS = [
	"あいうえお",
	"かきくけこ",
	"がぎぐげご",
	"さしすせそ",
	"ざじずぜぞ",
	"たちつてと",
	"だぢづでど",
	"なにぬねの",
	"はひふへほ",
	"ばびぶべぼ",
	"ぱぴぷぺぽ",
	"まみむめも",
	"や ゆ よ",
	"らりるれろ",
	"わゐ ゑを",
	"ぁぃぅぇぉ",
	"ヷヸゔヹヺ",
	"ゎ  ゖ ",
	"ゕ    "
];
const SMALL_GLIDE = [
	["I", "A"],
	["I", "U"],
	["I", "O"]
];
const HANGUL_BASE = 44032;
const HANGUL_JONGSEONG_COUNT = 28;
const HANGUL_NFD_L_START = 4352;
const HANGUL_NFD_L_END = 4370;
const HANGUL_NFD_V_START = 4449;
const HANGUL_NFD_V_END = 4469;
const HANGUL_COMPAT_VOWEL_START = 12623;
const HANGUL_COMPAT_VOWEL_END = 12643;
const HANGUL_BILABIAL_INITIALS = /* @__PURE__ */ new Set([
	6,
	7,
	8,
	17
]);
const HANGUL_CLOSED_FINALS = /* @__PURE__ */ new Set([
	4,
	16,
	17,
	18,
	21,
	26
]);
const HANGUL_MEDIAL_SHAPES = [
	{ visemes: ["A"] },
	{ visemes: ["E"] },
	{
		visemes: ["I", "A"],
		weights: [.32, .68]
	},
	{
		visemes: ["I", "E"],
		weights: [.32, .68]
	},
	{ visemes: ["O"] },
	{ visemes: ["E"] },
	{
		visemes: ["I", "O"],
		weights: [.32, .68]
	},
	{
		visemes: ["I", "E"],
		weights: [.32, .68]
	},
	{ visemes: ["O"] },
	{
		visemes: ["O", "A"],
		weights: [.34, .66]
	},
	{
		visemes: ["O", "E"],
		weights: [.34, .66]
	},
	{
		visemes: ["O", "E"],
		weights: [.38, .62]
	},
	{
		visemes: ["I", "O"],
		weights: [.32, .68]
	},
	{ visemes: ["U"] },
	{
		visemes: ["U", "O"],
		weights: [.34, .66]
	},
	{
		visemes: ["U", "E"],
		weights: [.34, .66]
	},
	{
		visemes: ["U", "I"],
		weights: [.38, .62]
	},
	{
		visemes: ["I", "U"],
		weights: [.32, .68]
	},
	{ visemes: ["U"] },
	{
		visemes: ["U", "I"],
		weights: [.38, .62]
	},
	{ visemes: ["I"] }
];
const DIGIT_VISEMES = {
	"0": ["I"],
	"1": ["I"],
	"2": ["E"],
	"3": ["A"],
	"4": ["I"],
	"5": ["U"],
	"6": ["I", "U"],
	"7": ["I"],
	"8": ["A"],
	"9": [
		"I",
		"O",
		"U"
	]
};
const LATIN_DIGRAPHS = {
	ee: ["I"],
	ea: ["I"],
	oo: ["U"],
	ou: ["O", "U"],
	ai: ["A", "I"],
	ay: ["A", "I"],
	oa: ["O", "A"],
	ie: ["I", "E"],
	ei: ["E", "I"],
	au: ["O"],
	aw: ["O"],
	ue: ["U", "E"],
	ui: ["U", "I"],
	oi: ["O", "I"],
	oy: ["O", "I"],
	eu: ["E", "U"],
	ew: ["U"]
};
var TimelineBuilder = class {
	segments = [];
	t = 0;
	push(viseme, durMs, charIndex) {
		if (!Number.isFinite(durMs) || durMs <= 0) return;
		const last = this.segments[this.segments.length - 1];
		if (last && last.viseme === viseme && Math.abs(last.startMs + last.durMs - this.t) < .5) last.durMs += durMs;
		else this.segments.push({
			viseme,
			startMs: this.t,
			durMs,
			charIndex
		});
		this.t += durMs;
	}
	extendLast(durMs) {
		const last = this.segments[this.segments.length - 1];
		if (!last || last.viseme === "REST" || !Number.isFinite(durMs) || durMs <= 0) return;
		last.durMs += durMs;
		this.t += durMs;
	}
};
function emitSyllable(b, s, charIndex, totalMs, closureMs) {
	const n = Math.max(1, s.visemes.length);
	let leadRest = 0;
	if (s.bilabial === "full") leadRest = closureMs;
	else if (s.bilabial === "light") leadRest = closureMs * .55;
	else if (s.bilabial === void 0) leadRest = closureMs * .45;
	const body = Math.max(45, totalMs - leadRest);
	if (leadRest > 2) b.push("REST", leadRest, charIndex);
	const weights = s.weights && s.weights.length === n ? s.weights : null;
	const wSum = weights ? weights.reduce((a, c) => a + c, 0) : n;
	for (let i = 0; i < n; i++) {
		const share = weights ? weights[i] / Math.max(.01, wSum) : 1 / n;
		b.push(s.visemes[i], body * share, charIndex);
	}
}
const APICAL_INITIALS = /* @__PURE__ */ new Set([
	"zh",
	"ch",
	"sh",
	"r",
	"z",
	"c",
	"s"
]);
function pinyinToVisemes(syllable) {
	let s = syllable.toLowerCase().replace(/ü/g, "v").replace(/[^a-z]/g, "");
	let initial = "";
	let bilabial = "none";
	if (s.startsWith("yu")) {
		const rest = s.slice(2);
		if (rest === "" || rest === "n") return {
			visemes: ["U"],
			bilabial: "none",
			closed: rest === "n"
		};
		if (rest === "e") return {
			visemes: ["U", "E"],
			weights: [.32, .68],
			bilabial: "none",
			closed: false
		};
		if (rest.startsWith("an")) return {
			visemes: ["U", "A"],
			weights: [.34, .66],
			bilabial: "none",
			closed: true
		};
	}
	if (s.startsWith("y") || s.startsWith("w")) initial = s[0];
	else for (const ini of PINYIN_INITIALS) if (s.startsWith(ini)) {
		initial = ini;
		s = s.slice(ini.length);
		break;
	}
	if (initial === "b" || initial === "p" || initial === "m") bilabial = "full";
	else if (initial === "f") bilabial = "light";
	if (APICAL_INITIALS.has(initial) && s === "i") return {
		visemes: ["E"],
		bilabial,
		closed: false
	};
	if (initial === "y") {
		s = s.slice(1);
		if (s === "i" || s === "in" || s === "ing") return {
			visemes: ["I"],
			bilabial,
			closed: s.length > 1
		};
		s = "i" + s;
	} else if (initial === "w") {
		s = s.slice(1);
		if (s === "u") return {
			visemes: ["U"],
			bilabial,
			closed: false
		};
		s = "u" + s;
	}
	const closed = /[ngr]$/.test(s);
	const core = s.replace(/[ngr]+$/, "");
	switch (core) {
		case "a": return {
			visemes: ["A"],
			bilabial,
			closed
		};
		case "o": return {
			visemes: ["O"],
			bilabial,
			closed
		};
		case "e": return {
			visemes: ["E"],
			bilabial,
			closed
		};
		case "i": return {
			visemes: ["I"],
			bilabial,
			closed
		};
		case "u":
		case "v": return {
			visemes: ["U"],
			bilabial,
			closed
		};
		case "ai": return {
			visemes: ["A", "I"],
			weights: [.68, .32],
			bilabial,
			closed
		};
		case "ei": return {
			visemes: ["E", "I"],
			weights: [.68, .32],
			bilabial,
			closed
		};
		case "ao": return {
			visemes: ["A", "O"],
			weights: [.62, .38],
			bilabial,
			closed
		};
		case "ou": return {
			visemes: ["O", "U"],
			weights: [.64, .36],
			bilabial,
			closed
		};
		case "ia": return {
			visemes: ["I", "A"],
			weights: [.3, .7],
			bilabial,
			closed
		};
		case "ie": return {
			visemes: ["I", "E"],
			weights: [.3, .7],
			bilabial,
			closed
		};
		case "iao": return {
			visemes: ["A", "O"],
			weights: [.58, .42],
			bilabial,
			closed
		};
		case "iu":
		case "iou": return {
			visemes: ["I", "U"],
			weights: [.32, .68],
			bilabial,
			closed
		};
		case "io": return {
			visemes: ["O", "U"],
			weights: [.72, .28],
			bilabial,
			closed
		};
		case "ua": return {
			visemes: ["U", "A"],
			weights: [.32, .68],
			bilabial,
			closed
		};
		case "uo": return {
			visemes: ["U", "O"],
			weights: [.3, .7],
			bilabial,
			closed
		};
		case "ui":
		case "uei": return {
			visemes: ["U", "I"],
			weights: [.34, .66],
			bilabial,
			closed
		};
		case "uai": return {
			visemes: ["U", "A"],
			weights: [.34, .66],
			bilabial,
			closed
		};
		case "ue":
		case "ve": return {
			visemes: ["U", "E"],
			weights: [.32, .68],
			bilabial,
			closed
		};
		default: {
			const out = [];
			for (const c of core) if (c === "a") out.push("A");
			else if (c === "o") out.push("O");
			else if (c === "e") out.push("E");
			else if (c === "i") out.push("I");
			else if (c === "u" || c === "v") out.push("U");
			const deduped = out.filter((v, i) => i === 0 || v !== out[i - 1]).slice(0, 2);
			return {
				visemes: deduped.length > 0 ? deduped : ["E"],
				bilabial,
				closed
			};
		}
	}
}
function fallbackVisemes(ch) {
	return {
		visemes: [[
			"A",
			"I",
			"U",
			"E",
			"O"
		][(ch.codePointAt(0) ?? 0) % 5]],
		closed: false
	};
}
function safePinyin(fn, ch) {
	try {
		const r = fn(ch, {
			toneType: "none",
			type: "array"
		});
		const s = Array.isArray(r) && r.length > 0 ? r[0] : null;
		return typeof s === "string" && /[a-z]/i.test(s) ? s : null;
	} catch {
		return null;
	}
}
function toHiragana(ch) {
	const code = ch.charCodeAt(0);
	if (code >= 12449 && code <= 12534) return String.fromCharCode(code - 96);
	return ch;
}
function emitKana(b, ch, charIndex, rate) {
	const hira = toHiragana(ch);
	if (hira === "ー") {
		b.extendLast(120 / rate);
		return;
	}
	if (hira === "ん" || hira === "っ") {
		b.push("REST", 90 / rate, charIndex);
		return;
	}
	const glide = "ゃゅょ".indexOf(hira);
	if (glide >= 0) {
		emitSyllable(b, {
			visemes: SMALL_GLIDE[glide],
			closed: false
		}, charIndex, 150 / rate, 20 / rate);
		return;
	}
	if (hira !== " ") for (const row of KANA_ROWS) {
		const i = row.indexOf(hira);
		if (i >= 0) {
			const vowel = "AIUEO"[i % 5];
			emitSyllable(b, {
				visemes: [vowel],
				closed: false
			}, charIndex, 170 / rate, 30 / rate);
			return;
		}
	}
	b.push("REST", 60 / rate, charIndex);
}
function hangulSyllableToVisemes(ch) {
	const sIndex = ch.charCodeAt(0) - HANGUL_BASE;
	const initial = Math.floor(sIndex / 588);
	const medial = Math.floor(sIndex % 588 / HANGUL_JONGSEONG_COUNT);
	const final = sIndex % HANGUL_JONGSEONG_COUNT;
	const vowel = HANGUL_MEDIAL_SHAPES[medial] ?? { visemes: ["E"] };
	return {
		visemes: vowel.visemes,
		weights: vowel.weights,
		bilabial: HANGUL_BILABIAL_INITIALS.has(initial) ? "full" : "none",
		closed: HANGUL_CLOSED_FINALS.has(final)
	};
}
function emitHangulSyllable(b, ch, charIndex, rate) {
	emitSyllable(b, hangulSyllableToVisemes(ch), charIndex, 185 / rate, 36 / rate);
}
function emitHangulJamo(b, ch, charIndex, rate) {
	const code = ch.charCodeAt(0);
	if (code >= HANGUL_COMPAT_VOWEL_START && code <= HANGUL_COMPAT_VOWEL_END) {
		const vowel = HANGUL_MEDIAL_SHAPES[code - HANGUL_COMPAT_VOWEL_START] ?? { visemes: ["E"] };
		emitSyllable(b, {
			visemes: vowel.visemes,
			weights: vowel.weights,
			bilabial: "none",
			closed: false
		}, charIndex, 160 / rate, 20 / rate);
		return;
	}
	emitSyllable(b, {
		visemes: ["E"],
		bilabial: "none",
		closed: false
	}, charIndex, 95 / rate, 15 / rate);
}
function isVowelLetter(c, indexInWord) {
	if (c === "a" || c === "e" || c === "i" || c === "o" || c === "u") return true;
	return c === "y" && indexInWord > 0;
}
function vowelGroupToVisemes(group) {
	const g = group.toLowerCase();
	const digraph = LATIN_DIGRAPHS[g];
	if (digraph) return digraph;
	const out = [];
	for (const c of g) {
		const v = c === "a" ? "A" : c === "e" ? "E" : c === "i" || c === "y" ? "I" : c === "o" ? "O" : c === "u" ? "U" : null;
		if (v && out[out.length - 1] !== v) out.push(v);
	}
	return out.length > 0 ? out : ["E"];
}
function emitLatinWord(b, word, startIndex, rate) {
	const w = word.toLowerCase();
	const units = [];
	let i = 0;
	while (i < w.length) {
		let cons = "";
		while (i < w.length && !isVowelLetter(w[i], i)) {
			cons += w[i];
			i++;
		}
		let vowel = "";
		while (i < w.length && isVowelLetter(w[i], i)) {
			vowel += w[i];
			i++;
		}
		if (!cons && !vowel) break;
		units.push({
			cons,
			vowel
		});
	}
	if (units.length === 0) return;
	const stride = Math.max(1, Math.floor(w.length / units.length));
	units.forEach((u, k) => {
		const idx = startIndex + Math.min(w.length - 1, k * stride);
		const visemes = u.vowel ? vowelGroupToVisemes(u.vowel) : ["E"];
		const total = ((u.cons ? 55 : 0) + (u.vowel ? 110 * Math.max(1, visemes.length) : 60)) / rate;
		emitSyllable(b, {
			visemes,
			closed: false
		}, idx, total, u.cons ? 50 / rate : 10 / rate);
	});
	b.push("REST", 30 / rate, startIndex + w.length - 1);
}
/**
* Pure, synchronous text-to-viseme timeline builder with zero `pinyin-pro` reference.
* Pass `options.pinyin` (for example via `loadPinyin()` from `banana-live2d-player/lipsync/pinyin`)
* for accurate Chinese pinyin-to-viseme conversion; without it, CJK falls back deterministically
* while Latin, Japanese kana, and digits are handled natively.
*/
function buildVisemeTimelineSync(text, rateOrOptions = 1) {
	const rate = typeof rateOrOptions === "number" ? rateOrOptions : rateOrOptions.rate ?? 1;
	const safeRate = Number.isFinite(rate) ? Math.min(2.5, Math.max(.5, rate)) : 1;
	const isJapanese = KANA_RE.test(text);
	const pinyin = isJapanese || typeof rateOrOptions === "number" ? null : rateOrOptions.pinyin ?? null;
	const b = new TimelineBuilder();
	let utf16 = 0;
	let latinBuf = "";
	let latinStart = 0;
	let nfdInitial = -1;
	let nfdStartIdx = 0;
	const flushLatin = () => {
		if (!latinBuf) return;
		emitLatinWord(b, latinBuf, latinStart, safeRate);
		latinBuf = "";
	};
	for (const ch of Array.from(text)) {
		const idx = utf16;
		utf16 += ch.length;
		if (HANGUL_NFD_RE.test(ch)) {
			flushLatin();
			const code = ch.charCodeAt(0);
			if (code >= HANGUL_NFD_L_START && code <= HANGUL_NFD_L_END) {
				nfdInitial = code - HANGUL_NFD_L_START;
				nfdStartIdx = idx;
			} else if (code >= HANGUL_NFD_V_START && code <= HANGUL_NFD_V_END) {
				const vowel = HANGUL_MEDIAL_SHAPES[code - HANGUL_NFD_V_START] ?? { visemes: ["E"] };
				const bilabial = nfdInitial >= 0 && HANGUL_BILABIAL_INITIALS.has(nfdInitial) ? "full" : "none";
				const startIdx = nfdInitial >= 0 ? nfdStartIdx : idx;
				nfdInitial = -1;
				emitSyllable(b, {
					visemes: vowel.visemes,
					weights: vowel.weights,
					bilabial,
					closed: false
				}, startIdx, 185 / safeRate, 36 / safeRate);
			} else nfdInitial = -1;
			continue;
		}
		nfdInitial = -1;
		if (LATIN_RE.test(ch)) {
			if (!latinBuf) latinStart = idx;
			latinBuf += ch;
			continue;
		}
		flushLatin();
		if (CJK_RE.test(ch)) {
			const syllable = pinyin ? safePinyin(pinyin, ch) : null;
			emitSyllable(b, syllable ? pinyinToVisemes(syllable) : fallbackVisemes(ch), idx, (isJapanese ? 170 : 200) / safeRate, (isJapanese ? 30 : 40) / safeRate);
		} else if (KANA_RE.test(ch)) emitKana(b, ch, idx, safeRate);
		else if (HANGUL_SYLLABLE_RE.test(ch)) emitHangulSyllable(b, ch, idx, safeRate);
		else if (HANGUL_JAMO_RE.test(ch)) emitHangulJamo(b, ch, idx, safeRate);
		else if (DIGIT_RE.test(ch)) emitSyllable(b, {
			visemes: DIGIT_VISEMES[ch] ?? ["E"],
			closed: false
		}, idx, 200 / safeRate, 40 / safeRate);
		else if (ch === "\n") b.push("REST", 320 / safeRate, idx);
		else if (PAUSE_LONG.includes(ch)) b.push("REST", 300 / safeRate, idx);
		else if (PAUSE_SHORT.includes(ch)) b.push("REST", 140 / safeRate, idx);
	}
	flushLatin();
	return {
		segments: b.segments,
		totalMs: b.t
	};
}
/**
* Derives a viseme timeline from a piece of text.
* Accepts either a numeric `rate` (1 = normal) or `{ rate?, pinyin? }`.
* When `pinyin` is omitted and the text contains non-Japanese CJK characters, `pinyin-pro` is loaded lazily.
*/
async function buildVisemeTimeline(text, rateOrOptions = 1) {
	const rate = typeof rateOrOptions === "number" ? rateOrOptions : rateOrOptions.rate ?? 1;
	const explicitPinyin = typeof rateOrOptions === "number" ? void 0 : rateOrOptions.pinyin;
	if (explicitPinyin !== void 0) return buildVisemeTimelineSync(text, {
		rate,
		pinyin: explicitPinyin
	});
	return buildVisemeTimelineSync(text, {
		rate,
		pinyin: !KANA_RE.test(text) && CJK_RE.test(text) ? await loadPinyin() : null
	});
}
function scaleTimeline(tl, factor) {
	if (!Number.isFinite(factor) || factor <= 0 || Math.abs(factor - 1) < .01) return tl;
	return {
		totalMs: tl.totalMs * factor,
		segments: tl.segments.map((s) => ({
			...s,
			startMs: s.startMs * factor,
			durMs: s.durMs * factor
		}))
	};
}
function concatTimelines(list) {
	const segments = [];
	let offset = 0;
	for (const tl of list) {
		for (const s of tl.segments) segments.push({
			...s,
			startMs: s.startMs + offset
		});
		offset += tl.totalMs;
	}
	return {
		segments,
		totalMs: offset
	};
}
/** Returns the viseme segment active at the given playback position (ms). */
function findSegmentAt(tl, ms) {
	const segs = tl.segments;
	if (segs.length === 0) return null;
	let lo = 0;
	let hi = segs.length - 1;
	let ans = -1;
	while (lo <= hi) {
		const mid = lo + hi >> 1;
		if (segs[mid].startMs <= ms) {
			ans = mid;
			lo = mid + 1;
		} else hi = mid - 1;
	}
	return ans >= 0 ? segs[ans] : segs[0];
}
/** For boundary events: first segment whose charIndex is >= the given value (used to realign the timeline). */
function findSegmentByChar(tl, charIndex) {
	for (const s of tl.segments) if (s.charIndex >= charIndex) return s;
	return tl.segments.length > 0 ? tl.segments[tl.segments.length - 1] : null;
}
export { findSegmentByChar as a, findSegmentAt as i, buildVisemeTimelineSync as n, scaleTimeline as o, concatTimelines as r, loadPinyin as s, buildVisemeTimeline as t };

//# sourceMappingURL=viseme-MnO5XZAu.js.map