/* Draws Revi's anime look inside a locked frame. Copyright 2026 LockInLah. Licence: GNU AGPL-3.0-only (player/LICENSE.md).
   Uses banana-live2d-player 0.18.0, unchanged. It knows nothing about the user: the page around it only sends
   what Revi is doing (idle, listen, think, speak) and the sentence being read aloud, so the mouth can follow.
   Anime Cam uses it too ('copy'): the page sends a pose made of plain numbers and gets back a picture of the head only. */
import { createPlayer } from './player/index.js';
import { buildVisemeTimelineSync, findSegmentAt, findSegmentByChar } from './player/lipsync.js';

const CAST = ['sori', 'nukoruku', 'lana'];
const FEEL = { sleep: 'sleepy', idle: 'default', listen: 'focused', think: 'focused', speak: 'default', error: 'shy' };
/* mouth shape for each sound: open, smile, funnel, pucker */
const MOUTH = { REST: [0, .25, 0, 0], A: [.72, .4, .1, 0], I: [.28, .85, 0, 0], U: [.32, -.35, .5, .8], E: [.45, .65, 0, 0], O: [.6, -.2, .65, .35] };
const KEYS = ['ParamMouthOpenY', 'ParamMouthForm', 'ParamMouthFunnel', 'ParamMouthPucker'];
const canvas = document.getElementById('stage');
const st = { mode: 'sleep', feel: '', calm: false, slow: false, off: false, line: null, pos: 0, mouth: [0, .25, 0, 0], look: [0, 0], t: 0, last: 0, busy: 0 };
/* the parts that make up the head, for Anime Cam */
const HEAD = /^(back_hair|ear_|face_|nose|eye_|mouth_|brow_|hair_|twintail_|ahoge|glasses|bow_head|headdress)/;
let copy = 0, spot = null;
let name0 = '', player = null, box = null, turn = 0;
const tell = (t, more) => parent.postMessage({ from: 'revi-anime', t, ...more }, '*');

/* head and shoulders fill the frame, whatever its shape */
function frame() {
  if (!player || !box) return;
  const r = canvas.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
  if (copy) { /* a square around the head: the face is always about a third of it */
    const f = box.face, want = Math.max(1.5, Math.min(4, box.h / (f.w * 3.3))), mx = f.x + f.w / 2, chin = f.y + f.h, sx = box.w / box.h;
    const cy = chin - box.h / want * .14, ny = cy / box.h * 2 - 1, zoom = Math.min(want, 1.98 / Math.max(.01, Math.abs(ny)));
    player.setView({ zoom, panX: -(mx / box.w * 2 - 1) * sx * zoom, panY: ny * zoom });
    spot = { x: .5, chin: .5 + (chin - cy) / box.h * zoom, w: f.w / box.h * zoom, h: f.h / box.h * zoom }; return;
  }
  const view = r.width / r.height, model = box.w / box.h, sx = view > model ? model / view : 1, sy = view > model ? 1 : view / model;
  const tall = Math.min(1.35, Math.max(1, r.height / 420)), top = box.top - box.head * .09, span = Math.min(box.h - top, box.head * 2.05 * tall);
  const zoom = Math.min(4, box.h / (span * sy));
  player.setView({ zoom, panX: -(box.x / box.w * 2 - 1) * sx * zoom, panY: 1 + (top / box.h * 2 - 1) * sy * zoom });
}
async function show(id) {
  const mine = ++turn, name = CAST.includes(id) ? id : CAST[0], at = new URL('./', location.href);
  try {
    const rig = await (await fetch(new URL(`characters/${name}/rig.json`, at))).json();
    if (mine !== turn) return;
    const old = player; player = null; old?.destroy();
    const next = await createPlayer(canvas, { manifest: rig, autoPlay: false, cursorFollow: false, autoBlink: !copy, autoBreath: !copy, renderOptions: { backgroundStyle: 'transparent' }, resolveAssetUrl: src => new URL(src, at).href, onError: () => {} });
    if (mine !== turn) { next.destroy(); return; }
    const top = Math.max(0, Math.min(...rig.parts.map(p => p.bounds.y)));
    box = { w: rig.canvasWidth, h: rig.canvasHeight, x: rig.headPivot[0], top, head: rig.headPivot[1] - top, face: rig.parts.find(p => p.id === 'face_base').bounds };
    if (copy) for (const p of rig.parts) if (!HEAD.test(p.id)) next.setPartState(p.id, { visible: false });
    player = next; name0 = name; st.feel = ''; frame(); feel(); player.step(1 / 60); tell('ready', { id: name, spot });
  } catch (e) { if (mine === turn) tell('fail', { why: String(e?.message || e).slice(0, 160) }); }
}
function feel(once) {
  const want = once || FEEL[st.mode] || 'default';
  if (player && want !== st.feel) { st.feel = want; player.setExpression(want); }
}
function tick(now) {
  requestAnimationFrame(tick);
  const gap = now - st.last;
  if (copy || !player || st.off || document.hidden || gap < (st.slow ? 62 : st.calm ? 45 : 21)) return; /* about 40 pictures a second is plenty, 15 while the laptop's AI is writing */
  const dt = Math.min(.1, gap / 1000); st.last = now; st.t += dt;
  let to = MOUTH.REST;
  if (st.line) {
    st.pos += dt * 1000;
    const seg = findSegmentAt(st.line, st.pos); if (seg) to = MOUTH[seg.viseme] || MOUTH.REST;
  }
  const k = 1 - Math.pow(.0000004, dt), put = {};
  st.mouth = st.mouth.map((v, i) => v + (to[i] - v) * k);
  if (st.line || st.mouth[0] > .02) KEYS.forEach((id, i) => { put[id] = st.mouth[i]; st.busy = 1; });
  else if (st.busy) { st.busy = 0; player.clearParamOverrides(); }
  if (Object.keys(put).length) player.setParams(put);
  /* small, slow head and eye movement; none for people who turned motion off */
  const s = st.calm ? 0 : 1, a = Math.sin(st.t * .7) * .1, b = Math.sin(st.t * .43) * .08;
  let x = st.look[0] * .55 + a, y = -st.look[1] * .4 + b;
  if (st.mode === 'think') { x = .45 + a; y = .5 + b * .5; }
  else if (st.mode === 'listen') { x = -.12 + a * .5; y = .05; }
  else if (st.mode === 'sleep') { x = a * .5; y = -.35 + b; }
  /* Sori's neck is drawn to end under the chin: with her head up, a gap would show */
  y *= s; if (name0 === 'sori') y = Math.min(-.16, y * .6 - .22);
  player.setCursor(x * s, y);
  player.step(dt);
}
const DO = {
  copy: d => { copy = Math.min(720, Math.max(200, +d.size || 480)); canvas.style.width = canvas.style.height = copy / (devicePixelRatio || 1) + 'px'; show(d.id); },
  pose: async d => { /* one pose in, one picture out */
    let img = null; if (copy && player) try { const p = {}; for (const [k, v] of Object.entries(d.p || {})) if (/^Param[A-Za-z]{2,24}$/.test(k) && Number.isFinite(v)) p[k] = v; player.setParams(p); player.step(Math.min(.1, +d.dt || .03)); img = await createImageBitmap(canvas); } catch {}
    parent.postMessage({ from: 'revi-anime', t: 'pic', img }, '*', img ? [img] : []);
  },
  show: d => show(d.id),
  mode: d => { st.mode = FEEL[d.mode] ? d.mode : 'idle'; if (st.mode !== 'speak') st.line = null; feel(); },
  feel: d => feel(['happy', 'shy', 'surprised', 'amused', 'default'].includes(d.id) ? d.id : ''),
  say: d => { st.line = buildVisemeTimelineSync(String(d.text || '').slice(0, 1200), { rate: Math.min(2, Math.max(.5, +d.rate || 1)) }); st.pos = 0; },
  word: d => { const seg = st.line && findSegmentByChar(st.line, +d.i || 0); if (seg) st.pos = seg.startMs; },
  hush: () => { st.line = null; },
  look: d => { st.look = [+d.x || 0, +d.y || 0].map(v => Math.min(1, Math.max(-1, v))); },
  set: d => { st.calm = !!d.calm; st.slow = !!d.slow; st.off = !!d.off; }
};
addEventListener('message', e => { if (e.source === parent && parent !== window && typeof e.data?.t === 'string' && Object.hasOwn(DO, e.data.t)) DO[e.data.t](e.data); });
new ResizeObserver(frame).observe(canvas);
requestAnimationFrame(tick);
tell('hello');
