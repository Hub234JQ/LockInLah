/* Draws Revi's anime look inside a locked frame. Copyright 2026 LockInLah. Licence: GNU AGPL-3.0-only (player/LICENSE.md).
   Uses banana-live2d-player 0.18.0, unchanged. It knows nothing about the user: the page around it only sends
   what Revi is doing (idle, listen, think, speak) and the sentence being read aloud, so the mouth can follow.
   Anime Cam uses it too ('copy'): the page sends a pose made of plain numbers and gets back a picture of the head only. */
import { createPlayer } from './player/index.js';
import { scaleTimeline, buildVisemeTimelineSync, findSegmentAt, findSegmentByChar } from './player/lipsync.js';

const CAST = ['sori', 'nukoruku', 'lana'];
const FEEL = { sleep: 'sleepy', idle: 'default', listen: 'focused', think: 'focused', speak: 'default', error: 'shy' };
/* mouth shape for each sound: open, smile, funnel, pucker */
const MOUTH = { REST: [0, .25, 0, 0], A: [.72, .4, .1, 0], I: [.28, .85, 0, 0], U: [.32, -.35, .5, .8], E: [.45, .65, 0, 0], O: [.6, -.2, .65, .35] };
const KEYS = ['ParamMouthOpenY', 'ParamMouthForm', 'ParamMouthFunnel', 'ParamMouthPucker'];
const canvas = document.getElementById('stage');
const st = { mode: 'sleep', feel: '', calm: false, slow: false, off: false, line: null, pos: 0, mouth: [0, .25, 0, 0], look: [0, 0], t: 0, last: 0, busy: 0 };
/* the parts that make up the head, for Anime Cam */
const HEAD = /^(back_hair|ear_|face_|nose|eye_|mouth_|brow_|hair_|twintail_|ahoge|glasses|bow_head|headdress)/;
let copy = 0, spot = null, bent = null;
/* The drawing itself turns about 30 degrees. For more, the finished picture is bent as if it lay on a ball: the far side gets narrower,
   the near side wider, and the outline stays where it is. x and y are from -1 to 1. */
function bend(x, y) {
  if (!bent) {
    const c = document.createElement('canvas'), gl = c.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) { bent = { c: null }; return canvas; }
    const p = gl.createProgram(), add = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); };
    add(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 u;void main(){u=a;gl_Position=vec4(a,0.,1.);}');
    add(gl.FRAGMENT_SHADER, 'precision highp float;varying vec2 u;uniform vec2 k,m,h;uniform sampler2D T;float b(float v,float q){return abs(v)>=1.||abs(q)<.002?v:(1.-sqrt(max(0.,1.-4.*q*(v-q))))/(2.*q);}void main(){vec2 v=(u-m)/h;float r=clamp(1.-v.y*v.y*.35,0.,1.),s=clamp(1.-v.x*v.x*.35,0.,1.);vec2 w=vec2(b(v.x,k.x*r),b(v.y,k.y*s))*h+m;gl_FragColor=texture2D(T,w*.5+.5);}');
    gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); bent = { c, gl, at: n => gl.getUniformLocation(p, n) };
  }
  const { c, gl, at } = bent; if (!c || !spot) return canvas;
  if (c.width !== canvas.width || c.height !== canvas.height) { c.width = canvas.width; c.height = canvas.height; }
  gl.viewport(0, 0, c.width, c.height); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.uniform2f(at('k'), x, -y); gl.uniform2f(at('m'), spot.x * 2 - 1, 1 - (spot.chin - spot.h * .55) * 2); gl.uniform2f(at('h'), spot.w * 1.75, spot.h * 2.1); gl.drawArrays(gl.TRIANGLES, 0, 3); return c;
}
let name0 = '', player = null, box = null, turn = 0;
const tell = (t, more) => parent.postMessage({ from: 'revi-anime', t, ...more }, (location.origin === 'null' ? '*' : location.origin));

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
  // Bound physical magnification of the source textures on high-density displays.
  const zoom = Math.min(4, box.h / (span * sy), 1.4 * box.h / (r.height * sy * Math.min(2,devicePixelRatio||1)));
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
    st.pos += gap;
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
  if(st.mode==='speak'&&st.line){
    const beat=st.pos/1000;
    y-=.13*Math.sin(Math.min(Math.PI,beat*6))+.035*Math.sin(beat*4);
    x+=.045*Math.sin(st.t*2.1);
  } else if(st.mode==='listen')y-=.12*Math.max(0,Math.sin(st.t*2.4))**6;
  y *= s; if (name0 === 'sori') y = Math.min(-.16, y * .6 - .22);
  player.setCursor(x * s, y);
  player.step(dt);
}
const DO = {
  copy: d => { copy = Math.min(1024, Math.max(240, +d.size || 768)); canvas.style.width = canvas.style.height = copy / (devicePixelRatio || 1) + 'px'; show(d.id); },
  pose: async d => { /* one pose in, one picture out */
    let img = null; if (copy && player) try { const p = {}; for (const [k, v] of Object.entries(d.p || {})) if (/^Param[A-Za-z]{2,24}$/.test(k) && Number.isFinite(v)) p[k] = v; player.setParams(p); player.step(Math.min(.1, +d.dt || .03)); const [bx, by] = [d.bend?.[0], d.bend?.[1]].map(v => Math.max(-.32, Math.min(.32, +v || 0))); img = await createImageBitmap(Math.abs(bx) + Math.abs(by) > .01 ? bend(bx, by) : canvas); } catch {}
    parent.postMessage({ from: 'revi-anime', t: 'pic', img }, (location.origin === 'null' ? '*' : location.origin), img ? [img] : []);
  },
  show: d => show(d.id),
  mode: d => { st.mode = FEEL[d.mode] ? d.mode : 'idle'; if (st.mode !== 'speak') st.line = null; feel(); },
  feel: d => feel(['happy', 'shy', 'surprised', 'amused', 'default'].includes(d.id) ? d.id : ''),
  say: d => { st.line = buildVisemeTimelineSync(String(d.text || '').slice(0, 1200), { rate: Math.min(2, Math.max(.5, +d.rate || 1)) });
    if(d.duration>0&&st.line.totalMs)st.line=scaleTimeline(st.line,d.duration*1000/st.line.totalMs);
    st.pos=0;st.last=performance.now();
  },
  word: d => { const seg = st.line && findSegmentByChar(st.line, +d.i || 0); if (seg) st.pos = seg.startMs; },
  hush: () => { st.line = null; },
  look: d => { st.look = [+d.x || 0, +d.y || 0].map(v => Math.min(1, Math.max(-1, v))); },
  set: d => { st.calm = !!d.calm; st.slow = !!d.slow; st.off = !!d.off; }
};
addEventListener('message', e => { if (e.source === parent && parent !== window && typeof e.data?.t === 'string' && Object.hasOwn(DO, e.data.t)) DO[e.data.t](e.data); });
new ResizeObserver(frame).observe(canvas);
requestAnimationFrame(tick);
tell('hello');
