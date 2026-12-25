import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadJutsu() {
  const code = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'js', 'anime-jutsu.js'), 'utf8');
  const CAM = { wide: 960, high: 720, hands: [], on: true, def: null };
  const toPx = p => ({ x: p.x * CAM.wide, y: p.y * CAM.high });
  const noopCtx = new Proxy({}, { get: (_, k) => k === 'measureText' ? () => ({ width: 100 }) : () => ({ addColorStop: () => {} }) });
  const ctx = {
    window: {},
    localStorage: { getItem: () => null, setItem: () => {} },
    performance: { now: () => 1000 },
    addEventListener: () => {},
    clearInterval: () => {},
    setInterval: () => 0,
    document: { createElement: () => ({ getContext: () => noopCtx }), getElementById: () => null, head: { append: () => {} } },
    camKit: {
      CAM, toPx, esc: s => String(s),
      ICON: { quiet: 'Q', sound: 'S' },
      AI: { loading: 0 },
      fx: { ready: () => false },
      hint: () => {}, update: () => {}, render: d => { CAM.def = d; }, last: () => '', open: () => {},
      drawVideo: () => {}, person: () => null, dark: () => false, start: () => Promise.resolve()
    }
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.runInNewContext(code, ctx, { filename: 'anime-jutsu.js' });
  ctx.jutsuPage('jutsu');
  return { api: ctx._jutsuInternals, CAM, noopCtx };
}

/* Build a realistic 21-landmark MediaPipe hand at normalized (cx, cy), scale s, rotation rad, with per-finger extension */
function makeHand({ cx = 0.5, cy = 0.55, s = 0.14, rot = 0, fingers = [1, 1, 1, 1], crossed = false, thumb = 1, id = 1 } = {}) {
  const pts = Array.from({ length: 21 }, () => ({ x: 0, y: 0 }));
  const rotPt = (lx, ly) => {
    const c = Math.cos(rot), sn = Math.sin(rot);
    return { x: cx + (lx * c - ly * sn) * s, y: cy + (lx * sn + ly * c) * s };
  };
  pts[0] = rotPt(0, 0.55); // wrist
  // thumb 1..4
  pts[1] = rotPt(-0.28, 0.35);
  pts[2] = rotPt(-0.46, 0.18);
  pts[3] = rotPt(thumb ? -0.64 : -0.35, thumb ? 0.02 : 0.08);
  pts[4] = rotPt(thumb ? -0.82 : -0.18, thumb ? -0.12 : 0.05);
  const xs = [-0.34, -0.11, 0.12, 0.34];
  const lens = [0.95, 1.05, 0.96, 0.8];
  const bases = [5, 9, 13, 17];
  for (let i = 0; i < 4; i++) {
    const b = bases[i], bx = xs[i], L = lens[i], ext = fingers[i];
    pts[b] = rotPt(bx, -0.12); // MCP
    if (ext) {
      const tipX = crossed && i === 0 ? xs[1] * 0.65 : crossed && i === 1 ? xs[0] * 0.45 : bx * 1.15;
      pts[b + 1] = rotPt(bx * 1.06, -0.12 - L * 0.42); // PIP
      pts[b + 2] = rotPt((bx + tipX) * 0.5, -0.12 - L * 0.72); // DIP
      pts[b + 3] = rotPt(tipX, -0.12 - L * 1.0); // TIP
    } else {
      /* genuinely curled into the palm */
      pts[b + 1] = rotPt(bx * 0.95, -0.26); // PIP knuckles
      pts[b + 2] = rotPt(bx * 0.75, -0.05); // DIP curled back
      pts[b + 3] = rotPt(bx * 0.65, 0.14);  // TIP tucked in palm
    }
  }
  pts.id = id;
  pts.conf = 1;
  return pts;
}

test('Hand-sign classifier accurately recognizes all 7 anime signs across distances and rotations', () => {
  const { api } = loadJutsu();

  // 1. Rasengan — open palm (normal, small far away, rotated 40 deg)
  for (const cfg of [{ s: 0.16, rot: 0 }, { s: 0.07, rot: 0.6 }, { s: 0.22, rot: -0.5 }]) {
    api.reset();
    const res = api.readSign(1000, [makeHand({ ...cfg, fingers: [1, 1, 1, 1] })]);
    assert.equal(res.id, 'rasengan', `expected rasengan for ${JSON.stringify(cfg)}`);
  }

  // 2. Chidori — clenched fist outside chest (side or raised, also rotated)
  for (const cfg of [{ cx: 0.22, cy: 0.55, rot: 0 }, { cx: 0.80, cy: 0.55, rot: 0.55 }, { cx: 0.50, cy: 0.28, rot: -0.5 }]) {
    api.reset();
    const res = api.readSign(1000, [makeHand({ ...cfg, fingers: [0, 0, 0, 0], thumb: 0 })]);
    assert.equal(res.id, 'chidori', `expected chidori for ${JSON.stringify(cfg)}`);
  }

  // 3. Raiden Electro Sword — clenched fist over center chest
  api.reset();
  assert.equal(api.readSign(1000, [makeHand({ cx: 0.50, cy: 0.62, fingers: [0, 0, 0, 0], thumb: 0 })]).id, 'musou');

  // 4. Fireball Jutsu — rock sign (index + pinky up, middle + ring curled)
  api.reset();
  assert.equal(api.readSign(1000, [makeHand({ fingers: [1, 0, 0, 1] })]).id, 'fireball');

  // 5. Unlimited Void — both V peace sign AND Gojo's iconic crossed fingers
  api.reset();
  assert.equal(api.readSign(1000, [makeHand({ fingers: [1, 1, 0, 0], crossed: false })]).id, 'void');
  api.reset();
  const crossedHand = makeHand({ fingers: [1, 1, 0, 0], crossed: true });
  assert.equal(api.readHand(crossedHand).crossed, true);
  assert.equal(api.readSign(1000, [crossedHand]).id, 'void');

  // 6. Hollow Purple — two open palms (apart = Blue + Red, closer = merge, always left-to-right ordered)
  api.reset();
  const left = makeHand({ cx: 0.25, cy: 0.5, id: 1 });
  const right = makeHand({ cx: 0.75, cy: 0.5, id: 2 });
  const purpleApart = api.readSign(1000, [right, left]); // pass swapped order to test L->R sorting
  assert.equal(purpleApart.id, 'purple');
  assert.ok(purpleApart.at[0].x < purpleApart.at[1].x, 'Blue (left) should always be ordered before Red (right)');
  assert.ok(purpleApart.gap > 1.85, 'hands apart should stay in Blue + Red stage');

  // 7. Malevolent Shrine — two hands clasped in front of user
  api.reset();
  const c1 = makeHand({ cx: 0.48, cy: 0.52, s: 0.14, id: 1 });
  const c2 = makeHand({ cx: 0.52, cy: 0.52, s: 0.14, id: 2 });
  assert.equal(api.readSign(1000, [c1, c2]).id, 'shrine');
});

test('Raiden Electro Sword: fist on chest -> pull out -> swing left/right -> open hand discharges with cooldown', () => {
  const { api, CAM, noopCtx } = loadJutsu();
  api.reset();
  const step = (now, handCfg) => {
    CAM.hands = handCfg ? [makeHand(handCfg)] : [];
    CAM.def.frame(noopCtx, { cw: 960, ch: 720, dpr: 1, now, t: now / 1000, live: true, fresh: true, vid: {} });
  };

  // Step 1: Hold fist on center chest -> ignites chest seal
  step(1000, { cx: 0.50, cy: 0.62, fingers: [0, 0, 0, 0], thumb: 0 });
  step(1050, { cx: 0.50, cy: 0.62, fingers: [0, 0, 0, 0], thumb: 0 });
  step(1120, { cx: 0.50, cy: 0.62, fingers: [0, 0, 0, 0], thumb: 0 });
  assert.equal(api.STATE.active, 'musou');
  assert.equal(api.sword.stage, 'seal');

  // Step 2: Pull fist outward away from chest -> draws the Electro Sword!
  step(1160, { cx: 0.72, cy: 0.55, fingers: [0, 0, 0, 0], thumb: 0 });
  assert.equal(api.sword.stage, 'drawn');
  assert.equal(api.STATE.active, 'musou');

  // Step 3: Swing left and right while gripping fist -> stays locked to 'musou' (never switches to Chidori!)
  step(1200, { cx: 0.25, cy: 0.52, fingers: [0, 0, 0, 0], thumb: 0 });
  assert.equal(api.sword.stage, 'drawn');
  assert.equal(api.STATE.active, 'musou');
  step(1240, { cx: 0.78, cy: 0.50, fingers: [0, 0, 0, 0], thumb: 0 });
  assert.equal(api.sword.stage, 'drawn');
  assert.equal(api.STATE.active, 'musou');

  // Step 4: Brief 1-frame open flicker must NOT drop the sword
  step(1280, { cx: 0.78, cy: 0.50, fingers: [1, 1, 1, 1] });
  assert.equal(api.sword.stage, 'drawn');

  // Step 5: Deliberately open hand (>= 115ms) -> discharges Musou no Hitotachi and sets waitSign + cooldown!
  step(1420, { cx: 0.78, cy: 0.50, fingers: [1, 1, 1, 1] });
  assert.equal(api.sword.stage, '');
  assert.equal(api.STATE.active, '');
  assert.ok(api.STATE.cooldownUntil > 1420, 'cooldown should prevent open hand from immediately starting Rasengan');

  // Even 2 seconds later, keeping that leftover open hand does NOT auto-trigger Rasengan until hand resets!
  step(2600, { cx: 0.78, cy: 0.50, fingers: [1, 1, 1, 1] });
  step(2660, { cx: 0.78, cy: 0.50, fingers: [1, 1, 1, 1] });
  step(2750, { cx: 0.78, cy: 0.50, fingers: [1, 1, 1, 1] });
  assert.equal(api.STATE.active, '');

  // Once hand drops cleanly and user intentionally raises a new sign, it works normally again
  step(2820, null);
  step(2880, { cx: 0.50, cy: 0.50, fingers: [1, 0, 0, 1] });
  step(2940, { cx: 0.50, cy: 0.50, fingers: [1, 0, 0, 1] });
  step(3020, { cx: 0.50, cy: 0.50, fingers: [1, 0, 0, 1] });
  assert.equal(api.STATE.active, 'fireball');
});

test('Deliberate let-go discharge works clearly for Chidori, Fireball, and Rasengan', () => {
  const { api } = loadJutsu();
  api.reset();
  const openSign = api.readSign(1000, [makeHand({ fingers: [1, 1, 1, 1] })]);
  const fistSign = api.readSign(1000, [makeHand({ cx: 0.2, cy: 0.5, fingers: [0, 0, 0, 0], thumb: 0 })]);

  // Opening hand discharges Chidori, Fireball, and Electro Sword
  assert.equal(api.isLetGoRelease('chidori', openSign), true);
  assert.equal(api.isLetGoRelease('fireball', openSign), true);
  assert.equal(api.isLetGoRelease('musou', openSign), true);
  // Closing palm into fist discharges Rasengan
  assert.equal(api.isLetGoRelease('rasengan', fistSign), true);
  assert.equal(api.isLetGoRelease('rasengan', openSign), false);
});

test('Ambiguous/relaxed hands and bottom-edge exits do not false-trigger signs', () => {
  const { api } = loadJutsu();

  // Only index finger up (pointing) should NOT trigger Rasengan, Chidori, Fireball or Void
  api.reset();
  assert.equal(api.readSign(1000, [makeHand({ fingers: [1, 0, 0, 0] })]).id, '');

  // Three fingers up should NOT trigger Rasengan or Void
  api.reset();
  assert.equal(api.readSign(1000, [makeHand({ fingers: [1, 1, 1, 0] })]).id, '');

  // Hands clasped right at the very bottom edge (exiting camera) must NOT false-trigger Malevolent Shrine
  api.reset();
  const exitL = makeHand({ cx: 0.48, cy: 0.92, id: 1 });
  const exitR = makeHand({ cx: 0.52, cy: 0.92, id: 2 });
  assert.notEqual(api.readSign(1000, [exitL, exitR]).id, 'shrine');
});

test('Hand anchor lock never drifts off-hand and throws require intentional flick or push', () => {
  const { api } = loadJutsu();

  // 1. followLocked strictly leashes effect center within 0.28 * handSize of real landmark
  const o = { x: 100, y: 100, ok: true };
  api.followLocked(o, { x: 400, y: 260 }, 80);
  const err = Math.hypot(400 - o.x, 260 - o.y);
  assert.ok(err <= 80 * 0.28 + 0.01, `expected leash <= ${80 * 0.28}, got ${err}`);

  // 2. Single 1-frame jitter spike (inconsistent velocity history) must NOT trigger a throw
  const jitterHand = { vx: 1200, vy: 0, size: 80, at: 1000, pushFrames: 0, vHist: [{ vx: -800, vy: 0 }, { vx: 1200, vy: 0 }] };
  assert.equal(api.isIntentionalThrow(jitterHand, { x: 300, y: 300 }, 1020).yes, false);

  // 3. Consistent 2-frame fast flick DOES trigger an intentional throw
  const flickHand = { vx: 900, vy: -200, size: 80, at: 1000, pushFrames: 0, vHist: [{ vx: 820, vy: -150 }, { vx: 950, vy: -210 }] };
  assert.equal(api.isIntentionalThrow(flickHand, { x: 300, y: 300 }, 1020).yes, true);

  // 4. Sustained forward push toward camera (2+ pushFrames) DOES trigger throw
  const pushHand = { vx: 40, vy: 0, size: 80, at: 1000, pushFrames: 2, vHist: [{ vx: 30, vy: 0 }, { vx: 40, vy: 0 }] };
  assert.equal(api.isIntentionalThrow(pushHand, { x: 300, y: 300 }, 1020).yes, true);
});

test('Temporal vote filter settles cleanly and ignores single-frame misreads', () => {
  const { api } = loadJutsu();
  api.reset();
  assert.equal(api.settle('rasengan', 1000, true), '');
  assert.equal(api.settle('rasengan', 1050, true), '');
  assert.equal(api.settle('rasengan', 1110, true), 'rasengan');
  // 1-frame glitch to 'chidori' must NOT flip steady away from 'rasengan'
  assert.equal(api.settle('chidori', 1140, true), 'rasengan');
  assert.equal(api.settle('rasengan', 1170, true), 'rasengan');
});
