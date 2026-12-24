/* LockInLah - camera kit shared by the three tabs of the Anime Cam page (Anime Jutsu, Fog Mirror, Anime Face).
   Part 1: the page around the camera (tabs, buttons, start/stop, photo).  Part 2: hand, face and person finding.
   Part 3: picture effects drawn by the graphics chip. Everything runs on the device; the video is never sent anywhere. */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const svg = d => `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    cam: svg('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.4"/>'),
    full: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    flip: svg('<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8M20 4v4h-4M20 12a8 8 0 0 1-13.7 5.6L4 16M4 20v-4h4"/>'),
    sound: svg('<path d="M5 9h3l4-4v14l-4-4H5zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>'),
    quiet: svg('<path d="M5 9h3l4-4v14l-4-4H5zM16 10l5 5M21 10l-5 5"/>'),
    mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
    undo: svg('<path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>'),
    spark: svg('<path d="M12 3c.8 5.2 3 7.600 9 9-6 1.400-8.200 3.800-9 9-.8-5.200-3-7.600-9-9 6-1.400 8.200-3.800 9-9z"/>')
  };

  /* ---------- 1. Page and camera ---------- */
  const CAM = { on: false, starting: false, facing: 'user', mirror: true, fps: 0, err: '', hands: [], faces: [], face0: null, def: null };
  const FIT = { dw: 1, dh: 1, ox: 0, oy: 0 };
  let stream = null, rafId = 0, lastVid = -1, frames = 0, stamp = 0, tick = 0, wantPhoto = false;

  const canOpen = v => window.canAccessView?.(v) !== false;
  const TABS = [['jutsu', 'Anime Jutsu', 'jutsu'], ['fog', 'Fog Mirror', 'fog'], ['face', 'Anime Face', 'jutsu']];
  const openTab = id => id === 'fog' ? window.fogMirrorPage() : id === 'face' ? window.animeFacePage() : window.jutsuPage('jutsu');
  /* the card on the Fun page goes back to the tab used last */
  function lastTab() { const id = localStorage.getItem('amlq-cam-tab'), t = TABS.find(x => x[0] === id); return t && id !== 'jutsu' && canOpen(t[2]) ? id : ''; }

  /* def: {tab, view, hint, start:{title,text}, dock(), under(), needs(), frame(ctx,info), bind(root), stop()} */
  function render(def) {
    if (typeof setAppView === 'function') setAppView(def.view); else if (typeof VIEW !== 'undefined') VIEW = def.view;
    const root = $('app'); if (!root) return;
    const before = CAM.def; if (before && before !== def) before.stop?.();
    CAM.def = def; try { localStorage.setItem('amlq-cam-tab', def.tab); } catch {}
    if (!$('cam-stage')) {
      root.innerHTML = `<div class="gm-page cam-game-page" id="cam-page">
        <header class="dashboard-head gm-head cam-head">
          <button type="button" class="backbtn" id="cam-back" data-a="games" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <h2>Anime Cam</h2>
          <div class="project-strip cam-tabs" role="tablist" aria-label="Camera page" id="cam-tabs"></div>
        </header>
        <div id="cam-stage" class="cam-stage">
          <video id="cam-video" playsinline muted hidden></video>
          <canvas id="cam-canvas"></canvas>
          <div id="cam-hud" class="cam-hud-pill" role="status" hidden></div>
          <div class="cam-corner">
            <button type="button" class="cam-round" id="cam-photo" title="Take a photo" aria-label="Take a photo">${ICON.cam}</button>
            <button type="button" class="cam-round" id="cam-full" title="Full screen" aria-label="Full screen">${ICON.full}</button>
          </div>
          <div id="cam-start" class="cam-start"></div>
          <div id="cam-hint" class="cam-hint" hidden></div>
          <div class="cam-dock" id="cam-dock"></div>
        </div>
        <p class="cam-err" id="cam-err" role="alert" hidden></p>
        <div id="cam-under"></div>
      </div>`;
      $('cam-back').addEventListener('click', stop);
      $('cam-photo').addEventListener('click', () => { wantPhoto = true; });
      $('cam-full').addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
        else $('cam-stage').requestFullscreen?.().catch(() => {});
      });
      if (CAM.on && stream) { $('cam-video').srcObject = stream; $('cam-video').play().catch(() => {}); }
    }
    $('cam-tabs').innerHTML = TABS.filter(t => canOpen(t[2])).map(([id, name]) => `<button type="button" class="chip${def.tab === id ? ' on' : ''}" role="tab" aria-selected="${def.tab === id}" data-cam-tab="${id}">${name}</button>`).join('');
    $('cam-tabs').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { const id = b.dataset.camTab; if (id === CAM.def?.tab) return; openTab(id); $('cam-tabs')?.querySelector(`[data-cam-tab="${id}"]`)?.focus({ preventScroll: true }); }));
    update(); loop0(); if (CAM.on) void need(def.needs());
  }

  function update() {
    const def = CAM.def; if (!def || !$('cam-stage')) return;
    const had = document.activeElement?.id;
    $('cam-stage').dataset.tab = def.tab;
    $('cam-start').hidden = CAM.on || !!def.demo?.();
    $('cam-start').innerHTML = `<div><b>${esc(def.start.title)}</b><p>${esc(def.start.text)}</p><button type="button" class="btn" id="cam-go">${CAM.starting ? 'Starting…' : 'Start camera'}</button></div>`;
    $('cam-go').addEventListener('click', start);
    $('cam-dock').innerHTML = `${def.dock()}<button type="button" class="chip cam-ico" id="cam-flip" title="Switch camera" aria-label="Switch camera">${ICON.flip}</button>${CAM.on ? '<button type="button" class="chip" id="cam-stop">Stop</button>' : ''}`;
    $('cam-flip').addEventListener('click', () => { CAM.facing = CAM.facing === 'user' ? 'environment' : 'user'; CAM.mirror = CAM.facing === 'user'; if (CAM.on) void start(); });
    $('cam-stop')?.addEventListener('click', () => { stop(); update(); loop0(); });
    $('cam-under').innerHTML = def.under?.() || '';
    $('cam-err').textContent = CAM.err; $('cam-err').hidden = !CAM.err;
    def.bind?.($('cam-page')); if (had && document.activeElement?.id !== had) $(had)?.focus({ preventScroll: true });
    hud();
  }

  function hud() {
    const h = $('cam-hud'), def = CAM.def; if (!h || !def) return;
    h.hidden = !CAM.on;
    const load = AI.loading ? 'getting ready…' : AI.err ? 'hand finding off' : '';
    h.textContent = [def.status?.() || '', load, CAM.fps + ' FPS'].filter(Boolean).join('  ');
  }
  function hint(text) { const h = $('cam-hint'); if (h && h.textContent !== text) h.textContent = text; if (h) h.hidden = !text; }

  function stop() {
    cancelAnimationFrame(rafId); rafId = 0;
    if (stream) { try { stream.getTracks().forEach(t => t.stop()); } catch {} stream = null; }
    CAM.on = false; CAM.starting = false; CAM.fps = 0; CAM.hands = []; CAM.faces = []; lastVid = -1; personReady = false;
    CAM.def?.stop?.();
  }

  let ask = 0;
  async function start() {
    const mine = ++ask; CAM.err = ''; CAM.starting = true; update();
    try {
      const got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: CAM.facing, width: { ideal: 960 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }, audio: false });
      if (mine !== ask || !$('cam-stage')) { got.getTracks().forEach(t => t.stop()); return; } // the page was left while the camera was starting
      if (stream) stream.getTracks().forEach(t => t.stop());
      stream = got; CAM.on = true; CAM.starting = false;
      const v = $('cam-video'); v.srcObject = stream; await v.play().catch(() => {});
      if (!$('cam-stage')) { stop(); return; }
      update(); loop0(); CAM.def.started?.(); void need(CAM.def.needs());
    } catch (e) {
      if (mine !== ask || !$('cam-stage')) return;
      CAM.on = false; CAM.starting = false;
      CAM.err = /denied|NotAllowed/i.test(e?.name + e?.message) ? 'The camera is blocked. Allow it in the address bar, then press Start camera again.' : 'No camera could be started. ' + (CAM.def.noCam || 'Check that no other app is using it.');
      update();
    }
  }

  /* a point from the hand or face finder (0 to 1) to a place on the canvas */
  const toPx = p => ({ x: (CAM.mirror ? 1 - p.x : p.x) * FIT.dw + FIT.ox, y: p.y * FIT.dh + FIT.oy });

  function loop0() { cancelAnimationFrame(rafId); stamp = performance.now(); frames = 0; rafId = requestAnimationFrame(loop); }
  function loop() {
    const cv = $('cam-canvas'), def = CAM.def;
    if (!cv || !def) { stop(); return; }
    rafId = requestAnimationFrame(loop);
    const vid = $('cam-video'), now = performance.now(), dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const cw = Math.round((cv.clientWidth || 720) * dpr), ch = Math.round((cv.clientHeight || 450) * dpr);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    if (++frames && now - stamp > 500) { CAM.fps = Math.round(frames * 1000 / (now - stamp)); frames = 0; stamp = now; hud(); }
    const live = CAM.on && vid.readyState >= 2 && vid.videoWidth > 0, vw = live ? vid.videoWidth : cw, vh = live ? vid.videoHeight : ch;
    const s = Math.max(cw / vw, ch / vh); FIT.dw = vw * s; FIT.dh = vh * s; FIT.ox = (cw - FIT.dw) / 2; FIT.oy = (ch - FIT.dh) / 2;
    const fresh = live && vid.currentTime !== lastVid;
    if (fresh) { lastVid = vid.currentTime; tick++; track(vid, now, def.needs()); }
    const ctx = cv.getContext('2d'), photo = wantPhoto; wantPhoto = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    try { def.frame(ctx, { cw, ch, dpr, now, t: now / 1000, vid, live, fresh, photo }); }
    catch (e) { if (!loop.said) { loop.said = 1; console.error('Anime Cam', e); } }
    if (photo) { const a = document.createElement('a'); a.download = `anime-cam-${def.tab}-${Date.now()}.png`; a.href = cv.toDataURL('image/png'); a.click(); }
  }
  /* the plain camera picture, or any picture in camera shape, placed the way the screen shows it */
  function drawVideo(ctx, cw, src) {
    ctx.save(); if (CAM.mirror) { ctx.translate(cw, 0); ctx.scale(-1, 1); }
    ctx.drawImage(src, FIT.ox, FIT.oy, FIT.dw, FIT.dh); ctx.restore();
  }

  /* ---------- 2. Finding hands, faces and the person ---------- */
  const AI = { hands: null, faces: null, person: null, loading: 0, err: '' };
  const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const STORE = 'https://storage.googleapis.com/mediapipe-models/';
  let vision = null, fileset = null; const asked = {};
  function need(list) { return Promise.all(list.map(k => asked[k] ||= load(k))); }
  async function load(kind) {
    AI.loading++; hud();
    try {
      vision ||= import(MP + '/+esm'); const V = await vision;
      fileset ||= V.FilesetResolver.forVisionTasks(MP + '/wasm'); const F = await fileset;
      const make = d => kind === 'hands'
        ? V.HandLandmarker.createFromOptions(F, { baseOptions: { modelAssetPath: STORE + 'hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate: d }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: .5, minHandPresenceConfidence: .5, minTrackingConfidence: .5 })
        : kind === 'faces'
        ? V.FaceLandmarker.createFromOptions(F, { baseOptions: { modelAssetPath: STORE + 'face_landmarker/face_landmarker/float16/1/face_landmarker.task', delegate: d }, runningMode: 'VIDEO', numFaces: 4, outputFaceBlendshapes: true })
        : V.ImageSegmenter.createFromOptions(F, { baseOptions: { modelAssetPath: STORE + 'image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite', delegate: d }, runningMode: 'VIDEO', outputConfidenceMasks: true, outputCategoryMask: false });
      AI[kind] = await make('GPU').catch(() => make('CPU')); AI.err = '';
    } catch (e) { asked[kind] = null; AI.err = String(e?.message || e); }
    AI.loading--; hud();
  }

  function track(vid, now, needs) {
    const slow = CAM.fps > 0 && CAM.fps < 24;
    if (needs.includes('hands') && AI.hands) { if (!slow || tick % 2) try { CAM.hands = AI.hands.detectForVideo(vid, now).landmarks || []; } catch {} } else CAM.hands = [];
    if (needs.includes('faces') && AI.faces) { if (!slow || !(tick % 2)) try { CAM.faces = steady(AI.faces.detectForVideo(vid, now)); } catch {} } else CAM.faces = [];
    if (needs.includes('person') && AI.person) try { AI.person.segmentForVideo(vid, now, r => { cutout(r.confidenceMasks?.[0]); }); } catch {} else personReady = false;
  }

  /* keep each face the same between pictures, and take the shake out without making it lag */
  let known = [];
  function steady(res) {
    const next = (res.faceLandmarks || []).map((lm, i) => {
      const c = lm[1], w = Math.hypot(lm[234].x - lm[454].x, lm[234].y - lm[454].y) || .1, bs = {};
      for (const k of res.faceBlendshapes?.[i]?.categories || []) bs[k.categoryName] = k.score;
      const old = known.filter(k => !k.used).sort((a, b) => Math.hypot(a.lm[1].x - c.x, a.lm[1].y - c.y) - Math.hypot(b.lm[1].x - c.x, b.lm[1].y - c.y))[0];
      if (!old || Math.hypot(old.lm[1].x - c.x, old.lm[1].y - c.y) > w) return { lm: lm.map(p => ({ x: p.x, y: p.y })), bs, tone: null };
      old.used = true;
      const f = { lm: lm.map((p, j) => { const o = old.lm[j], a = Math.min(1, .38 + Math.hypot(p.x - o.x, p.y - o.y) / w * 22); return { x: o.x + (p.x - o.x) * a, y: o.y + (p.y - o.y) * a }; }), bs: {}, tone: old.tone };
      for (const k in bs) f.bs[k] = (old.bs[k] ?? bs[k]) + (bs[k] - (old.bs[k] ?? bs[k])) * .6;
      return f;
    });
    known = next; return next;
  }

  /* the person cut out of the background, so effects can go behind them */
  let maskCv = null, maskImg = null, cutCv = null, personReady = false;
  function cutout(m) {
    if (!m) return;
    const w = m.width, h = m.height, a = m.getAsFloat32Array();
    if (!maskCv || maskCv.width !== w || maskCv.height !== h) { maskCv = document.createElement('canvas'); maskCv.width = w; maskCv.height = h; maskImg = maskCv.getContext('2d').createImageData(w, h); }
    const d = maskImg.data;
    for (let i = 0, j = 3; i < a.length; i++, j += 4) { const v = Math.max(0, Math.min(1, (a[i] - .35) / .4)) * 255; d[j] += (v - d[j]) * .7; }
    maskCv.getContext('2d').putImageData(maskImg, 0, 0); m.close?.(); personReady = true;
  }
  function person(vid, tint) {
    if (!personReady || !maskCv) return null;
    const w = Math.min(960, vid.videoWidth), h = Math.round(w * vid.videoHeight / vid.videoWidth);
    cutCv ||= document.createElement('canvas'); if (cutCv.width !== w || cutCv.height !== h) { cutCv.width = w; cutCv.height = h; }
    const x = cutCv.getContext('2d'); x.globalCompositeOperation = 'copy'; x.imageSmoothingQuality = 'high'; x.drawImage(maskCv, 0, 0, w, h);
    x.globalCompositeOperation = 'source-in'; x.drawImage(vid, 0, 0, w, h); if (tint) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = tint; x.fillRect(0, 0, w, h); } x.globalCompositeOperation = 'source-over'; return cutCv;
  }

  /* ---------- 3. Effects on the graphics chip ---------- */
  const VERT = 'attribute vec2 a;uniform float flip;varying vec2 u;void main(){u=a*.5+.5;if(flip>.5)u.y=1.-u.y;gl_Position=vec4(a,0.,1.);}';
  const TOP = 'precision highp float;varying vec2 u;uniform vec2 px;uniform float t;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}\n';
  const NOISE = 'float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+1.),f.x),f.y);}float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}\n';
  const FS = {
    copy: 'uniform sampler2D A;void main(){gl_FragColor=vec4(texture2D(A,u).rgb,1.);}',
    /* paint: every spot takes the colour of its calmest neighbour area, which gives flat brush-like shapes with sharp edges */
    paint: 'uniform sampler2D A;void main(){vec3 best=vec3(0.);float low=9.;for(int q=0;q<4;q++){vec2 d=vec2(q==0||q==2?-1.:1.,q<2?-1.:1.);vec3 m=vec3(0.),s=vec3(0.);for(int i=0;i<5;i++)for(int j=0;j<5;j++){vec3 c=texture2D(A,u+vec2(float(i),float(j))*d*px).rgb;m+=c;s+=c*c;}m/=25.;s=abs(s/25.-m*m);float v=s.r+s.g+s.b;if(v<low){low=v;best=m;}}gl_FragColor=vec4(best,1.);}',
    blur: 'uniform sampler2D A;uniform vec2 dir;void main(){vec3 c=texture2D(A,u).rgb*.1964;c+=(texture2D(A,u+dir*1.411).rgb+texture2D(A,u-dir*1.411).rgb)*.2969;c+=(texture2D(A,u+dir*3.294).rgb+texture2D(A,u-dir*3.294).rgb)*.0945;c+=(texture2D(A,u+dir*5.176).rgb+texture2D(A,u-dir*5.176).rgb)*.0104;gl_FragColor=vec4(c,1.);}',
    /* anime colours: flat steps, two-tone skin in the person's own skin colour, dark ink lines. M: red = face, green = features to paint over, blue = where skin can be */
    anime: `uniform sampler2D K,B,M,S;uniform float skinOn;vec2 C(vec3 c){float y=L(c);return vec2(c.r-y,c.b-y);}
      void main(){vec3 k=texture2D(K,u).rgb;float y=L(k);
      float a=L(texture2D(K,u+px*vec2(-1.,-1.)).rgb),b=L(texture2D(K,u+px*vec2(0.,-1.)).rgb),c=L(texture2D(K,u+px*vec2(1.,-1.)).rgb),d=L(texture2D(K,u+px*vec2(-1.,0.)).rgb),e=L(texture2D(K,u+px*vec2(1.,0.)).rgb),f=L(texture2D(K,u+px*vec2(-1.,1.)).rgb),g=L(texture2D(K,u+px*vec2(0.,1.)).rgb),h=L(texture2D(K,u+px).rgb);
      float ink=smoothstep(.16,.5,length(vec2(a+2.*d+f-c-2.*e-h,a+2.*b+c-f-2.*g-h)));
      vec4 m=texture2D(M,u);vec3 bl=texture2D(B,u).rgb,sk=texture2D(S,u).rgb;
      float n=y*6.,q=(floor(n)+smoothstep(.3,.7,fract(n)))/6.;vec3 o=k*(q+.05)/(y+.05);
      o=mix(vec3(L(o)),o,1.5);o=pow(clamp(o,0.,1.),vec3(.82));o=mix(o*vec3(.75,.8,1.25)+vec3(.01,.012,.04),o,smoothstep(.05,.34,y));
      float sy=max(L(sk),.05),near=1.-smoothstep(.05,.11,distance(C(k)/max(y,.12),C(sk)/sy)*sy);
      float s=skinOn*clamp(max(m.g,near*smoothstep(sy*.34,sy*.56,y)*max(m.r,m.b)),0.,1.);
      float lit=smoothstep(.86,.95,mix(y,L(bl),max(m.g,.55))/sy);
      vec3 hi=mix(vec3(sy),sk,1.12)*(1.+.34*(1.-sy))+.035,sh=hi*vec3(.87,.69,.67);
      o=mix(o,mix(sh,min(hi,1.),lit),s);
      o=mix(o,vec3(.10,.06,.09),ink*.82*(1.-m.g));gl_FragColor=vec4(o,1.);}`,
    heat: 'uniform sampler2D K,B;void main(){vec3 k=texture2D(K,u).rgb;float v=mix(L(k),L(texture2D(B,u).rgb),.15)+(k.r-k.b)*.55;v=smoothstep(.02,.98,v)*.88+.06;gl_FragColor=vec4(clamp(vec3(min(4.*v-1.5,-4.*v+4.5),min(4.*v-.5,-4.*v+3.5),min(4.*v+.5,-4.*v+2.5)),0.,1.),1.);}',
    /* fog: a very soft picture under a milky layer; M is where the fog still is */
    fog: NOISE + `uniform sampler2D A,B,M;uniform vec4 fit;uniform float mir;void main(){vec2 v=(u-fit.xy)/fit.zw;if(mir>.5)v.x=1.-v.x;vec3 c=texture2D(A,v).rgb,b=texture2D(B,v).rgb;
      float m=smoothstep(.06,.94,texture2D(M,u).a),y=L(b);b=mix(vec3(y),b,.82);vec3 fog=mix(pow(b,vec3(.8)),vec3(.90,.895,.95),.46+.05*(fb(u*3.5)-.5));
      float up=texture2D(M,u-vec2(0.,px.y*3.)).a,dn=texture2D(M,u+vec2(0.,px.y*3.)).a;vec3 o=mix(c,fog,m);o+=(dn-up)*.11*(1.-abs(m*2.-1.)*.4);gl_FragColor=vec4(o,1.);}`,
    /* balls of energy, on a clear background */
    orb: NOISE + `uniform float kind,power;uniform vec3 c1,c2;void main(){vec2 p=(u-.5)*2.;float r=length(p),a=atan(p.y,p.x);vec3 o=vec3(0.);float al=0.;
      if(kind<.5){float R=.5,z=sqrt(max(0.,1.-r*r/(R*R)));float in1=smoothstep(R,R-.03,r);
        float s1=pow(ns(vec2(a*1.9+t*9.+r*9.,r*7.-t*2.)),2.),s2=pow(abs(sin(a*2.+t*13.-r*15.)),7.),s3=pow(abs(sin(a*3.-t*10.+r*20.)),12.);
        o=mix(c2*.75,c1,z)*in1*.8+vec3(1.)*(s1*.5+s2*.55*z+s3*.5)*in1+vec3(1.)*exp(-r*r*46.)*1.4;o+=c1*exp(-abs(r-R)*34.)*1.3;
        float w=pow(max(0.,sin(a*2.-t*11.+r*9.)),18.)*smoothstep(.98,.55,r)*smoothstep(R,R+.05,r);o+=vec3(.85,.96,1.)*w*(.4+power*.6);o+=c2*exp(-(r-R)*7.)*step(R,r)*.42*smoothstep(1.,.6,r);}
      else if(kind<1.5){vec2 q=p;q.y+=.12;float f=fb(vec2(q.x*2.6,q.y*2.1+t*2.8))+.5*fb(q*5.+vec2(t*.7,t*5.));float up=max(0.,-q.y);float d=length(q*vec2(1.12+up*.75,q.y<0.?.72:1.25));float v=1.18-d*1.75-(f-.62)*(.75+up*1.1);v*=smoothstep(1.,.72,r);
        v=clamp(v,0.,1.);o=vec3(1.7,.62,.12)*pow(v,.9)+vec3(1.2,.95,.35)*pow(v,2.4)+vec3(.8,.9,1.)*pow(v,7.);o=mix(vec3(.8,.08,.02)*v*2.,o,smoothstep(.05,.4,v));}
      else{float f=fb(vec2(a*1.27+t*1.2,r*5.-t*3.))*.6+fb(p*4.+t)*.6;float R=.42+.03*sin(t*9.);float body=smoothstep(R+.1*f,R-.16,r);o=mix(c2,c1,f)*body*1.15+vec3(1.)*exp(-r*r*(26.-8.*power))*1.2;o+=c1*exp(-abs(r-R)*20.)*(.5+f);o+=c2*exp(-(r-R)*5.5)*step(R,r)*.5*smoothstep(1.,.55,r);
        float arc=smoothstep(.045,0.,abs(fb(vec2(a*2.5-t*3.,t*2.))-.5))*smoothstep(1.,.5,r)*smoothstep(R-.1,R+.08,r);o+=vec3(1.,.9,1.)*arc*.55;}
      al=clamp(max(o.r,max(o.g,o.b)),0.,1.);gl_FragColor=vec4(min(o,1.),al*.9);}`,
    /* a black hole in deep space */
    void: NOISE + `uniform float asp,open;void main(){vec2 p=(u-vec2(.5,.42))*vec2(asp,1.);float r=length(p),a=atan(p.y,p.x);vec2 w=p*(1.-.09/(r+.12));
      float n=fb(w*2.6+vec2(t*.05,-t*.03)),n2=fb(w*5.-n*2.+t*.06);vec3 o=vec3(.012,.012,.05)+vec3(.10,.16,.62)*pow(n,2.4)*1.6+vec3(.55,.10,.70)*pow(n2,3.)*1.5+vec3(.05,.5,.7)*pow(max(0.,n-n2+.15),2.)*1.4;
      for(int i=0;i<3;i++){float k=26.+float(i)*22.;float id=floor((a+3.1416)/6.2832*k);float h=hs(vec2(id,float(i)*7.));float f=fract((a+3.1416)/6.2832*k)-.5;float z=fract(h*9.+t*(.22+h*.4));float len=smoothstep(.0,.2,z)*(.05+z*.22);float at=.17+z*1.15;float s=smoothstep(.5,.0,abs(f)*(5.-z*2.2)*(.35+r*1.6))*smoothstep(len,0.,abs(r-at))*step(.45,h);o+=mix(vec3(.6,.85,1.),vec3(1.,.8,1.),h)*s*(.35+z);}
      vec2 g=floor(w*90.);float st=step(.992,hs(g))*smoothstep(.5,.1,length(fract(w*90.)-.5));o+=st*(.5+.5*sin(t*3.+hs(g+3.)*20.));
      float R=.165;o*=smoothstep(R*.96,R*1.25,r);o+=vec3(.85,.93,1.)*exp(-abs(r-R*1.04)*95.)*1.5+vec3(.45,.55,1.)*exp(-abs(r-R*1.1)*17.)*.75;
      vec2 d=vec2(p.x,p.y*4.6+p.x*.55);float dr=length(d);float disk=exp(-abs(dr-R*1.75)*13.)*(.55+.7*fb(vec2(atan(d.y,d.x)*3.-t*2.5,dr*20.)));float front=step(0.,p.y+p.x*.12);disk*=mix(smoothstep(R,R*1.1,r),1.,front);o+=vec3(1.,.86,.96)*disk*1.05;
      float e=length((u-.5)*vec2(asp,1.)),E=open*1.25;float al=smoothstep(E,E-.03,e);o+=vec3(.8,.9,1.)*exp(-abs(e-E)*26.)*(1.-smoothstep(.85,1.,open));gl_FragColor=vec4(min(o,1.),1.)*max(al,exp(-abs(e-E)*26.)*step(open,.98)*.8);}`,
    /* blood-red sky, moon and still water */
    shrine: NOISE + `uniform float asp,open;vec3 sky(vec2 p){float n=fb(p*vec2(1.7,3.)+vec2(t*.05,0.)),n2=fb(p*vec2(3.5,7.)-vec2(t*.09,n));vec3 o=mix(vec3(.05,.004,.012),vec3(.52,.03,.035),smoothstep(-.1,.62,p.y+n*.35));o+=vec3(.55,.09,.03)*pow(n2,3.)*1.3;float m=length(p-vec2(0.,.27));o=mix(o,vec3(1.,.36,.22)*(.72+.42*fb(p*9.)),smoothstep(.172,.166,m)*.96);o+=vec3(1.,.16,.07)*exp(-max(0.,m-.17)*6.5)*.5;return o*(1.-.55*smoothstep(.45,.75,n)*smoothstep(.0,.3,p.y));}
      void main(){vec2 p=(u-.5)*vec2(asp,1.);float H=.17;vec3 o;if(p.y<H)o=sky(vec2(p.x,p.y));else{float d=p.y-H;float w=(ns(vec2(p.x*7./(d*2.+.2),d*60.-t*2.))-.5)*.05*(1.+d*3.);o=sky(vec2(p.x+w,H-d*1.35+w))*vec3(.72,.42,.42)+vec3(.7,.06,.04)*pow(ns(vec2(p.x*5.,d*95.-t*3.)),6.)*.5;}
      o+=vec3(1.,.35,.12)*step(.9975,hs(floor(vec2(p.x*70.+sin(t+p.y*9.),p.y*70.+t*7.))))*.8;float e=length(p),E=open*1.25;gl_FragColor=vec4(min(o,1.),1.)*smoothstep(E,E-.05,e);}`
  };

  let gl = null, glCv = null, noGL = false, progs = {}, texs = {}, targets = {};
  function boot() {
    if (gl || noGL) return !!gl;
    glCv = document.createElement('canvas');
    gl = glCv.getContext('webgl', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
    if (!gl) { noGL = true; return false; }
    glCv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; progs = {}; texs = {}; targets = {}; });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    return true;
  }
  function program(name) {
    if (progs[name]) return progs[name];
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, TOP + FS[name]]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error('Anime Cam effect ' + name, gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return progs[name] = { p, at: {} };
  }
  function blank() {
    const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return x;
  }
  function upload(name, src) {
    const x = texs[name] ||= blank(); gl.bindTexture(gl.TEXTURE_2D, x);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); return x;
  }
  function target(name, w, h) {
    let o = targets[name];
    if (!o || o.w !== w || o.h !== h) {
      if (o) { gl.deleteTexture(o.x); gl.deleteFramebuffer(o.f); }
      o = targets[name] = { w, h, x: blank(), f: gl.createFramebuffer() };
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.x, 0);
    }
    return o;
  }
  /* run one effect. out: a target, or [w,h] for the result canvas */
  function run(name, out, tex, val = {}) {
    const P = program(name), toCanvas = Array.isArray(out), w = toCanvas ? out[0] : out.w, h = toCanvas ? out[1] : out.h;
    if (toCanvas && (glCv.width !== w || glCv.height !== h)) { glCv.width = w; glCv.height = h; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, toCanvas ? null : out.f); gl.viewport(0, 0, w, h); gl.useProgram(P.p);
    const at = k => k in P.at ? P.at[k] : (P.at[k] = gl.getUniformLocation(P.p, k));
    gl.uniform1f(at('flip'), toCanvas ? 1 : 0); gl.uniform2f(at('px'), 1 / w, 1 / h); gl.uniform1f(at('t'), performance.now() / 1000 % 600);
    let i = 0; for (const k in tex) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[k]); gl.uniform1i(at(k), i++); }
    gl.activeTexture(gl.TEXTURE0);
    for (const k in val) { const v = val[k]; Array.isArray(v) ? gl['uniform' + v.length + 'fv'](at(k), v) : gl.uniform1f(at(k), v); }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return toCanvas ? glCv : out;
  }
  const even = n => Math.max(2, Math.round(n / 2) * 2);
  function sizes(vid, most) { const k = Math.min(1, most / Math.max(vid.videoWidth, vid.videoHeight)); return [even(vid.videoWidth * k), even(vid.videoHeight * k)]; }
  function soften(from, w, h, times, tag) {
    let a = run('copy', target(tag + 'a', w, h), { A: from }); const b = target(tag + 'b', w, h);
    for (let i = 0; i < times; i++) { run('blur', b, { A: a.x }, { dir: [1 / w, 0] }); run('blur', a, { A: b.x }, { dir: [0, 1 / h] }); }
    return a;
  }
  const small = () => Math.min(window.innerWidth, window.innerHeight) < 700 || (CAM.fps > 0 && CAM.fps < 18);
  let paintSize = 0;
  function painted(vid) {
    paintSize ||= small() ? 520 : 720; const [w, h] = sizes(vid, paintSize), v = upload('vid', vid);
    const c = run('copy', target('p0', w, h), { A: v }), k1 = run('paint', target('p1', w, h), { A: c.x });
    return { w, h, k: run('paint', target('p2', w, h), { A: k1.x }), soft: soften(c.x, even(w / 6), even(h / 6), 2, 's') };
  }
  const fx = {
    ok: boot,
    /* mask and skin: small canvases in camera shape drawn by the Anime Face tab */
    anime(vid, mask, skin) { const p = painted(vid); return run('anime', [p.w, p.h], { K: p.k.x, B: p.soft.x, M: upload('mask', mask), S: upload('skin', skin || mask) }, { skinOn: skin ? 1 : 0 }); },
    heat(vid) { const p = painted(vid); return run('heat', [p.w, p.h], { K: p.k.x, B: p.soft.x }); },
    fog(vid, mask, cw, ch) {
      const v = upload('vid', vid), [w, h] = sizes(vid, 960), half = run('copy', target('f0', even(w / 2), even(h / 2)), { A: v }), q = soften(half.x, even(w / 4), even(h / 4), 2, 'f'), b = soften(q.x, even(w / 8), even(h / 8), 4, 'g');
      return run('fog', [cw, ch], { A: v, B: b.x, M: upload('fogm', mask) }, { fit: [FIT.ox / cw, FIT.oy / ch, FIT.dw / cw, FIT.dh / ch], mir: CAM.mirror ? 1 : 0 });
    },
    orb(kind, size, power, c1 = [.5, .85, 1], c2 = [.05, .4, 1]) { const s = Math.min(420, even(size)); return run('orb', [s, s], {}, { kind, power, c1, c2 }); },
    place(name, cw, ch, open) { const k = Math.min(1, 900 / Math.max(cw, ch)), w = even(cw * k), h = even(ch * k); return run(name, [w, h], {}, { asp: w / h, open }); }
  };

  window.camKit = { CAM, FIT, AI, ICON, fx, need, render, update, hud, hint, start, stop, toPx, drawVideo, person, esc, open: openTab, last: lastTab };
})();
