import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadAnimeFace({ width = 1280, height = 800 } = {}) {
  const code = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'js', 'anime-face.js'), 'utf8');
  const CAM = { wide: width, high: height, mirror: true, hands: [], faces: [], on: true, def: null };
  const toPx = p => ({ x: p.x * CAM.wide, y: p.y * CAM.high });
  const ctx = {
    window: {},
    innerWidth: width,
    innerHeight: height,
    devicePixelRatio: 2,
    localStorage: { getItem: () => null, setItem: () => {} },
    addEventListener: () => {},
    setTimeout: () => 0,
    document: { createElement: () => ({ style: {}, setAttribute: () => {} }), body: { append: () => {} }, getElementById: () => null },
    camKit: {
      CAM, toPx,
      AI: { loading: 0 },
      fx: { ok: () => true, ready: () => true, paint: v => v, soft: v => v, heat: v => v },
      hint: () => {}, update: () => {}, render: d => { CAM.def = d; }, drawVideo: () => {}
    }
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.runInNewContext(code, ctx, { filename: 'anime-face.js' });
  ctx.animeFacePage();
  return { api: ctx._animeFaceInternals, CAM };
}

function makeFace({ yaw = 0, pitch = 0, smile = 0.6, blink = 0, gap = 0.04, tone = [210, 175, 160] } = {}) {
  const lm = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }));
  lm[10] = { x: 0.5, y: 0.30 };
  lm[152] = { x: 0.5, y: 0.66 };
  lm[234] = { x: 0.38, y: 0.48 };
  lm[454] = { x: 0.62, y: 0.48 };
  lm[33] = { x: 0.42, y: 0.45 };
  lm[133] = { x: 0.47, y: 0.45 };
  lm[159] = { x: 0.445, y: 0.442 };
  lm[145] = { x: 0.445, y: 0.458 };
  lm[468] = { x: 0.445, y: 0.45 };
  lm[263] = { x: 0.58, y: 0.45 };
  lm[362] = { x: 0.53, y: 0.45 };
  lm[386] = { x: 0.555, y: 0.442 };
  lm[374] = { x: 0.555, y: 0.458 };
  lm[473] = { x: 0.555, y: 0.45 };
  lm[105] = { x: 0.445, y: 0.41 };
  lm[334] = { x: 0.555, y: 0.41 };
  lm[13] = { x: 0.5, y: 0.56 - gap * 0.18 };
  lm[14] = { x: 0.5, y: 0.56 + gap * 0.18 };
  lm[78] = { x: 0.46, y: 0.56 };
  lm[308] = { x: 0.54, y: 0.56 };
  return { lm, bs: { yaw, pitch, mouthSmileLeft: smile, mouthSmileRight: smile, eyeBlinkLeft: blink, eyeBlinkRight: blink }, tone };
}

test('Anime Character requests high-resolution Live2D heads on both phones and desktops', () => {
  const phone = loadAnimeFace({ width: 390, height: 844 });
  assert.equal(phone.api.puppetSize(), 768, 'phone head render should be 768px (up from blurry 420px)');

  const desktop = loadAnimeFace({ width: 1280, height: 800 });
  assert.equal(desktop.api.puppetSize(), 960, 'desktop head render should be 960px (up from blurry 560px)');
  assert.deepEqual([...desktop.api.BG_MODES].map(m => m[0]), ['anime', 'original', 'soft']);
});

test('Anime Character face reader extracts accurate pose, expressions, and ambient scene brightness', () => {
  const { api } = loadAnimeFace();
  const brightFace = api.readFace(makeFace({ yaw: 0.25, smile: 0.75, blink: 0, tone: [220, 195, 180] }));
  const darkFace = api.readFace(makeFace({ yaw: -0.2, smile: 0.1, blink: 0.85, tone: [70, 62, 58] }));

  assert.ok(brightFace.U > 100, 'valid face size computed');
  assert.ok(brightFace.lum > darkFace.lum + 0.3, 'ambient brightness reflects scene lighting');
  assert.ok(brightFace.ol > 0.7 && brightFace.or > 0.7, 'open eyes detected');
  assert.equal(darkFace.ol, 0, 'closed eyes detected on blink');
  assert.equal(darkFace.or, 0, 'closed eyes detected on blink');
  assert.ok(brightFace.smile > 0.7, 'smile strength preserved');
});
