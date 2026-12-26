import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadFog() {
  const code = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'js', 'fog-mirror.js'), 'utf8');
  const CAM = { wide: 960, high: 720, hands: [], faces: [], on: true, def: null };
  const toPx = p => ({ x: p.x * CAM.wide, y: p.y * CAM.high });
  const noopCtx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  const ctx = {
    window: {},
    localStorage: { getItem: () => null, setItem: () => {} },
    document: { createElement: () => ({ getContext: () => noopCtx }) },
    camKit: {
      CAM, toPx, ICON: { spark: '', undo: '', mic: '' },
      fx: { ready: () => false },
      hint: () => {}, update: () => {}, render: d => { CAM.def = d; }, drawVideo: () => {}
    }
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.runInNewContext(code, ctx, { filename: 'fog-mirror.js' });
  return { api: ctx._fogInternals, CAM };
}

function makeFace({ lipGap = 0.004, mouthW = 0.42, jawOpen = 0.01 } = {}) {
  const lm = Array.from({ length: 468 }, () => ({ x: 0.5, y: 0.5 }));
  const faceH = 0.36, faceW = 0.28;
  lm[10] = { x: 0.5, y: 0.5 - faceH / 2 };
  lm[152] = { x: 0.5, y: 0.5 + faceH / 2 };
  lm[234] = { x: 0.5 - faceW / 2, y: 0.5 };
  lm[454] = { x: 0.5 + faceW / 2, y: 0.5 };
  const my = 0.58;
  lm[13] = { x: 0.5, y: my - (lipGap * faceH) / 2 };
  lm[14] = { x: 0.5, y: my + (lipGap * faceH) / 2 };
  lm[61] = { x: 0.5 - (mouthW * faceW) / 2, y: my };
  lm[291] = { x: 0.5 + (mouthW * faceW) / 2, y: my };
  return { lm, bs: { jawOpen } };
}

function makeBins({ base = 8, low = 8, air = 8, voicePeak = 0 } = {}) {
  const b = new Uint8Array(256);
  b.fill(base);
  for (let i = 1; i < 5; i++) b[i] = low;
  for (let i = 10; i < 72; i++) b[i] = air;
  if (voicePeak) b[4] = voicePeak;
  return b;
}

test('Fog Mirror mouth detection catches wide warm breath, pursed blowing, and jawOpen while ignoring closed lips', () => {
  const { api } = loadFog();
  api.reset();

  // Closed mouth stays false
  assert.equal(api.readMouth(1000, makeFace({ lipGap: 0.004, mouthW: 0.44, jawOpen: 0.01 })).open, false);

  // Gentle warm breath ("haaaah") with small lip opening
  api.readMouth(1100, makeFace({ lipGap: 0.022, mouthW: 0.42, jawOpen: 0.09 }));
  assert.equal(api.readMouth(1200, makeFace({ lipGap: 0.022, mouthW: 0.42, jawOpen: 0.09 })).open, true);

  // Reset and test pursed-lip blowing ("whooo" - tiny gap, narrow puckered mouth width)
  api.reset();
  api.readMouth(2000, makeFace({ lipGap: 0.010, mouthW: 0.28, jawOpen: 0.02 }));
  assert.equal(api.readMouth(2100, makeFace({ lipGap: 0.010, mouthW: 0.28, jawOpen: 0.02 })).open, true);
});

test('Fog Mirror breath acoustics detect gentle breath & direct wind blowing while rejecting steady fan and speech', () => {
  const { api } = loadFog();
  api.reset();

  // Establish quiet steady fan noise floor (mouth closed)
  const fan = makeBins({ base: 14, low: 18, air: 16 });
  for (let i = 0; i < 12; i++) assert.equal(api.scoreSpectrum(fan, false, true), 0);

  // 1. Soft warm "haaaah" breath with mouth open -> clearly detected
  const warmBreath = makeBins({ base: 14, low: 20, air: 32 });
  assert.ok(api.scoreSpectrum(warmBreath, true, true) > 0.35, 'gentle warm breath should fog the glass');

  // 2. Direct pursed blow into phone mic (high low-frequency wind puff + air hiss) -> strongly detected
  const directBlow = makeBins({ base: 14, low: 110, air: 42 });
  assert.ok(api.scoreSpectrum(directBlow, true, true) > 0.65, 'direct wind blow must not be penalized');

  // 3. Close-up blow even when face briefly drops out of frame -> still works
  assert.ok(api.scoreSpectrum(directBlow, false, false) > 0.5, 'close-up blow without face landmarks should still fog');

  // 4. Harmonic talking/speech (sharp tonal voice spike, little breath hiss) -> strongly suppressed
  const speech = makeBins({ base: 12, low: 20, air: 24, voicePeak: 180 });
  assert.ok(api.scoreSpectrum(speech, true, true) < 0.25, 'speech should stay suppressed');
});
