/* LockInLah — Optional 3D VRM Avatar mode for Revi.
   Lazy-loaded on demand when the user picks "3D VRM". Uses MIT-licensed Three.js + @pixiv/three-vrm via jsDelivr.
   Local .vrm files are stored only in this browser's IndexedDB ("lockinlah-revi-vrm") and never uploaded. */
(function (root) {
  'use strict';
  const DB_NAME = 'lockinlah-revi-vrm', DB_STORE = 'avatars', DB_KEY = 'current';
  const CDN = {
    gpu: 'https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.webgpu.js/+esm',
    three: 'https://cdn.jsdelivr.net/npm/three@0.188.0/+esm',
    gltf: 'https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/loaders/GLTFLoader.js/+esm',
    orbit: 'https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/controls/OrbitControls.js/+esm',
    vrm: 'https://cdn.jsdelivr.net/npm/@pixiv/three-vrm@3.7.0/+esm'
  };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- IndexedDB (stays on this device) ---------- */
  let dbPromise = null;
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((ok, no) => {
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(DB_STORE)) req.result.createObjectStore(DB_STORE, { keyPath: 'id' }); };
        req.onsuccess = () => ok(req.result);
        req.onerror = () => { dbPromise = null; no(req.error); };
      } catch (e) { dbPromise = null; no(e); }
    });
    return dbPromise;
  }
  async function idbRun(mode, fn) {
    const db = await openDB();
    return new Promise((ok, no) => {
      const tx = db.transaction(DB_STORE, mode);
      const req = fn(tx.objectStore(DB_STORE));
      tx.oncomplete = () => ok(req?.result);
      tx.onerror = tx.onabort = () => no(tx.error);
    });
  }
  async function saveAvatar(file, buf) {
    const rec = { id: DB_KEY, name: file.name || 'avatar.vrm', size: file.size || buf.byteLength, buffer: buf, updatedAt: Date.now() };
    try { await idbRun('readwrite', s => s.put(rec)); } catch { /* private mode or quota: still works in memory */ }
    return rec;
  }
  async function loadSavedAvatar() {
    try { return await idbRun('readonly', s => s.get(DB_KEY)); } catch { return null; }
  }
  async function clearSavedAvatar() {
    try { await idbRun('readwrite', s => s.delete(DB_KEY)); } catch { /* ignore */ }
  }

  /* ---------- Lazy ESM loader for Three.js + @pixiv/three-vrm ---------- */
  let libsPromise = null;
  function loadLibs() {
    if (libsPromise) return libsPromise;
    libsPromise = Promise.all([
      import(CDN.three),
      import(CDN.gltf),
      import(CDN.orbit),
      import(CDN.vrm)
    ]).then(([THREE, gltfMod, orbitMod, vrmMod]) => ({
      THREE,
      GLTFLoader: gltfMod.GLTFLoader,
      OrbitControls: orbitMod.OrbitControls,
      VRMLoaderPlugin: vrmMod.VRMLoaderPlugin,
      VRMUtils: vrmMod.VRMUtils
    })).catch(err => {
      libsPromise = null;
      throw err;
    });
    return libsPromise;
  }

  // Read only the local GLB metadata and embedded thumbnail. Never fetch image URIs.
  function avatarPreview(buffer) {
    const data = new DataView(buffer), u32 = i => data.getUint32(i, true);
    if (u32(0) !== 0x46546c67 || u32(4) !== 2 || u32(8) !== buffer.byteLength ||
        u32(16) !== 0x4e4f534a || u32(12) > 32 * 1024 * 1024) throw Error('Invalid GLB');
    const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, u32(12))));
    const ext = doc.extensions;
    if (!ext?.VRMC_vrm && !ext?.VRM) throw Error('Missing VRM extension');
    const index = ext.VRMC_vrm?.meta?.thumbnailImage ?? doc.textures?.[ext.VRM?.meta?.texture]?.source;
    const image = doc.images?.[index], view = doc.bufferViews?.[image?.bufferView];
    if (!view || view.buffer !== 0 || !['image/png','image/jpeg','image/webp'].includes(image.mimeType)) return null;
    const bin = 20 + u32(12), offset = view.byteOffset ?? 0, size = view.byteLength;
    if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(size) || size <= 0 ||
        size > 12 * 1024 * 1024 || bin + 8 > buffer.byteLength || u32(bin + 4) !== 0x004e4942 ||
        offset + size > u32(bin) || bin + 8 + offset + size > buffer.byteLength) return null;
    return new Blob([new Uint8Array(buffer, bin + 8 + offset, size)], { type: image.mimeType });
  }
  function clearPreview() {
    if (ST.previewURL) URL.revokeObjectURL(ST.previewURL);
    ST.previewURL = null;
    ST.stage?.querySelector('.noe-vrm-preview')?.remove();
  }
  function fallback(message, portrait = false) {
    clearPreview();
    if (!ST.stage) return;
    if (ST.thumbnail) {
      const img = document.createElement('img');
      img.className = 'noe-vrm-preview';
      img.alt = portrait ? '2D avatar portrait' : 'Still preview of your avatar';
      img.onerror = () => { if (img.isConnected) { ST.thumbnail = null; fallback(message, portrait); } };
      img.src = ST.previewURL = URL.createObjectURL(ST.thumbnail);
      ST.stage.prepend(img);
    }
    if (portrait) {
      if (ST.thumbnail) hideOverlay();
      else showOverlay('No portrait in this file', 'Choose a VRM with a thumbnail or switch to 3D VRM.', false);
      ST.toolbar.hidden = false;
      ST.toolbar.innerHTML = '<button type="button" data-vrm="pick">Change .vrm</button><button type="button" data-vrm="remove">Remove</button>';
      return;
    }
    showOverlay(ST.thumbnail ? 'Still preview' : '3D unavailable', message, false);
    const card = ST.overlay.firstChild;
    card.insertAdjacentHTML('beforeend', '<div class="noe-vrm-actions"><button type="button" data-vrm="retry">Retry 3D</button><button type="button" data-vrm="pick">Change file</button><button type="button" data-vrm="remove">Remove</button></div>');
  }
  const gpuHelp = 'Neither WebGL 2 nor WebGPU could start. Close other 3D tabs and restart the browser. If this continues, try another browser.';
  // The VRM loader supplies GLSL toon shaders. On WebGPU keep the original
  // textures and skinning, using an unlit material instead of custom GLSL.
  function usePortableMaterials(scene, THREE) {
    const converted = new Map();
    function convert(m) {
      if (!m?.isShaderMaterial && !m?.isMToonMaterial) return m;
      if (!converted.has(m)) {
        const next = new THREE.MeshBasicMaterial({
          map: m.map || null, color: m.color || 0xffffff, side: m.side, transparent: m.transparent,
          opacity: m.opacity, alphaTest: m.alphaTest, depthWrite: m.depthWrite, vertexColors: m.vertexColors
        });
        next.visible = !m.isOutline && m.visible;
        converted.set(m, next);
      }
      return converted.get(m);
    }
    scene.traverse(obj => {
      if (obj.isMesh) obj.material = Array.isArray(obj.material) ? obj.material.map(convert) : convert(obj.material);
    });
  }
  let requestId = 0;
  function makeContext(canvas) {
    for (const antialias of [true, false]) {
      try {
        const gl = canvas.getContext('webgl2', { alpha: true, antialias, failIfMajorPerformanceCaveat: false });
        if (gl && !gl.isContextLost()) return gl;
      } catch { /* retry without multisampling */ }
    }
    return null;
  }

  function extractVowels(text) {
    const out = [];
    for (const ch of String(text || '').toLowerCase()) {
      if (/[aàáâãäåあかさたなはまやらわがざだばぱアカサタナハマヤラワガザダバパ]/.test(ch)) out.push('aa');
      else if (/[ieèéêëìíîïいきしちにひみりぎじぢびぴえけせてねへめれげぜでべぺイキシチニヒミリギジヂビピエケセテネヘメレゲゼデベペ]/.test(ch)) out.push('ih');
      else if (/[ouòóôõöùúûüうくすつぬふむゆるぐずづぶぷおこそとのほもよろをごぞどぼぽウクスツヌフムユルグズヅブプオコソトノホモヨロヲゴゾドボポ]/.test(ch)) out.push('ou');
      else if (/[.,!?;:。、！？\n]/.test(ch)) out.push('rest');
    }
    return out.length ? out : ['aa', 'ih', 'ou'];
  }

  /* ---------- Runtime state ---------- */
  const ST = {
    host: null, stage: null, canvas: null, overlay: null, toolbar: null, fileInput: null,
    renderer: null, scene: null, camera: null, controls: null,
    vrm: null, libs: null, avatarName: '',
    raf: 0, clockLast: 0, t: 0,
    mode: 'idle', lookX: 0, lookY: 0,
    blinkTimer: 2.8, blinkPhase: 0,
    speech: null, wordBump: 0, audioLevel: 0,
    mouth: { aa: 0, ih: 0, ou: 0 },
    defaultCam: { pos: [0, 1.38, 1.35], target: [0, 1.28, 0] },
    armSign: -1,
    active: false, onNotice: null, ro: null
  };

  function ensureCSS() {
    if (document.getElementById('revi-vrm-css')) return;
    const s = document.createElement('style');
    s.id = 'revi-vrm-css';
    s.textContent = `
#noe.vrm :is(.noe-bg,.noe-fg,.noe-spot){display:none!important}
#noe.vrm{background:#181c2e;grid-template-rows:auto minmax(210px,1fr) minmax(0,auto) auto}
#noe.vrm .noe-words{max-height:30dvh;min-height:0;padding-top:10px;position:relative;z-index:2}
#noe.vrm .noe-foot{position:relative;z-index:2}
#noe.vrm:has(.noe-picture:not([hidden])) .noe-vrm-stage{visibility:hidden}
#noe .noe-vrm-stage{position:relative;grid-row:2;grid-column:1;width:100%;height:100%;min-height:210px;overflow:hidden;touch-action:none;user-select:none;background:#181c2e;border-bottom:1px solid #ffffff1c}
#noe [aria-label="2D VRM portrait"] .noe-vrm-preview{align-self:center;justify-self:center;width:auto;height:auto;max-height:94%;max-width:94%;aspect-ratio:1;border-radius:50%;box-shadow:0 0 0 3px #d9a3ff50}
#noe[data-phase="speak"] [aria-label="2D VRM portrait"] .noe-vrm-preview{box-shadow:0 0 0 4px #5cebc4,0 0 36px #5cebc45c}
#noe .noe-vrm-stage.drop{outline:2px dashed #5cebc4;outline-offset:-6px}
#noe .noe-vrm-stage canvas{position:absolute!important;inset:0;width:100%!important;height:100%!important;z-index:0!important;pointer-events:auto!important;display:block}
#noe .noe-vrm-over{position:absolute;inset:0;z-index:2;display:grid;place-items:center;padding:16px;text-align:center;pointer-events:none}
#noe .noe-vrm-preview{width:100%;height:100%;min-height:0;object-fit:contain;display:block}
#noe .noe-vrm-stage:has(.noe-vrm-preview){display:grid;grid-template-rows:minmax(0,1fr) auto}
#noe .noe-vrm-preview~.noe-vrm-over{position:relative;padding:6px}
#noe .noe-vrm-preview~.noe-vrm-over[hidden]{display:none}
#noe .noe-vrm-preview~.noe-vrm-over .noe-vrm-card{max-width:580px;gap:4px;padding:8px 12px}
#noe .noe-vrm-preview~.noe-vrm-over .noe-vrm-card b{font-size:13px}
#noe .noe-vrm-actions{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
#noe .noe-vrm-actions button{padding:0 9px;min-height:34px;font-size:13px}
#noe .noe-vrm-actions button:not(:first-child){background:transparent;color:inherit;border-color:#ffffff55}
#noe .noe-vrm-over[hidden]{display:none}
#noe .noe-vrm-card{pointer-events:auto;max-width:380px;display:grid;gap:10px;justify-items:center;padding:18px 20px;border:1px solid #ffffff2b;border-radius:14px;background:#111527f0;color:#f4f0ff;font-size:15px;line-height:1.45}
#noe .noe-vrm-card b{font-size:16px}
#noe .noe-vrm-card p{margin:0;color:#c7c1de;font-size:14px}
#noe .noe-vrm-card button{min-height:40px;padding:0 16px;border:1px solid #5cebc4;border-radius:10px;background:#5cebc4;color:#0e1222;font-weight:600;font-size:14.5px;cursor:pointer}
#noe .noe-vrm-card button:hover{filter:brightness(1.08)}
#noe .noe-vrm-tools{position:absolute;left:12px;bottom:10px;z-index:2;display:flex;align-items:center;gap:6px;flex-wrap:wrap;max-width:calc(100% - 24px)}
#noe .noe-vrm-tools[hidden]{display:none}
#noe .noe-vrm-tools span{padding:4px 9px;border:1px solid #ffffff24;border-radius:8px;background:#111527d9;color:#d6d1eb;font-size:12.5px;max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#noe .noe-vrm-tools button{min-height:30px;padding:3px 10px;border:1px solid #ffffff2e;border-radius:8px;background:#111527d9;color:#f4f0ff;font-size:12.5px;font-weight:600;cursor:pointer}
#noe .noe-vrm-tools button:hover{background:#232946;border-color:#ffffff66}
`;
    document.head.append(s);
  }

  function avatarLabel() {
    const name = ST.record?.name || ST.avatarName;
    if (!name) return 'Choose a .vrm file';
    if (ST.portrait) return name + (ST.previewURL ? ' · 2D portrait' : ' · No portrait');
    if (ST.previewURL) return name + ' · Still preview';
    return ST.vrm && ST.avatarName === name ? name + ' · 3D' : name;
  }
  function syncAvatarLabel() {
    ST.host?.querySelectorAll('[data-vrm-label]').forEach(el => { el.textContent = avatarLabel(); });
  }
  function showOverlay(title, text, showPick = true) {
    syncAvatarLabel();
    if (!ST.overlay) return;
    ST.overlay.hidden = false;
    ST.overlay.innerHTML = `<div class="noe-vrm-card"><b>${esc(title)}</b><p>${esc(text)}</p>${showPick ? '<button type="button" data-vrm="pick">Choose .vrm file</button>' : ''}</div>`;
  }
  function hideOverlay() {
    syncAvatarLabel();
    if (ST.overlay) ST.overlay.hidden = true;
  }
  function updateToolbar() {
    if (!ST.toolbar) return;
    ST.toolbar.hidden = !ST.vrm;
    if (!ST.vrm) return;
    ST.toolbar.innerHTML = `<span title="${esc(ST.avatarName)}">${esc(ST.avatarName)}</span><button type="button" data-vrm="pick">Change .vrm</button><button type="button" data-vrm="reset">Reset view</button><button type="button" data-vrm="remove">Remove</button>`;
  }

  function disposeVRM() {
    if (!ST.vrm) return;
    try {
      ST.scene?.remove(ST.vrm.scene);
      ST.libs?.VRMUtils?.deepDispose?.(ST.vrm.scene);
    } catch { /* ignore */ }
    ST.vrm = null;
    ST.avatarName = '';
    updateToolbar();
  }

  function poseRelaxed(vrm) {
    const h = vrm?.humanoid;
    if (!h?.getNormalizedBoneNode) return;
    const lUp = h.getNormalizedBoneNode('leftUpperArm');
    const rUp = h.getNormalizedBoneNode('rightUpperArm');
    const lLo = h.getNormalizedBoneNode('leftLowerArm');
    const rLo = h.getNormalizedBoneNode('rightLowerArm');
    const lHand = h.getNormalizedBoneNode('leftHand');
    const rHand = h.getNormalizedBoneNode('rightHand');
    // Detect arm axis sign directly so both VRM 0.x and VRM 1.0 lower arms cleanly.
    let sign = vrm.meta?.metaVersion === '0' ? 1 : -1;
    if (lUp && lLo) {
      const lx = lLo.position?.x || 0;
      if (Math.abs(lx) > 0.001) sign = lx > 0 ? -1 : 1;
    }
    ST.armSign = sign;
    if (lUp) { lUp.rotation.z = sign * 1.18; lUp.rotation.x = 0.06; }
    if (rUp) { rUp.rotation.z = -sign * 1.18; rUp.rotation.x = 0.06; }
    if (lLo) { lLo.rotation.z = sign * 0.14; lLo.rotation.y = -sign * 0.12; }
    if (rLo) { rLo.rotation.z = -sign * 0.14; rLo.rotation.y = sign * 0.12; }
    if (lHand) lHand.rotation.z = sign * 0.05;
    if (rHand) rHand.rotation.z = -sign * 0.05;
  }

  function frameAvatar(vrm, THREE) {
    vrm.update(0);
    const box = new THREE.Box3().setFromObject(vrm.scene);
    const size = new THREE.Vector3(), center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    // Ground feet at y = 0
    if (Number.isFinite(box.min.y)) vrm.scene.position.y -= box.min.y;
    vrm.update(0);
    const head = vrm.humanoid?.getNormalizedBoneNode?.('head') || vrm.humanoid?.getRawBoneNode?.('head');
    const headPos = new THREE.Vector3();
    let focusY = Math.max(0.8, size.y * 0.78);
    if (head) {
      head.getWorldPosition(headPos);
      if (Number.isFinite(headPos.y) && headPos.y > 0.2) focusY = headPos.y - 0.07;
    }
    const headroom = (size.y - focusY + 0.04) / (0.9 * Math.tan(Math.PI / 12));
    const dist = Math.max(0.95, Math.min(2.8, Math.max((size.y || 1.6) * 0.82, headroom)));
    ST.defaultCam = { pos: [0, focusY + 0.05, dist], target: [0, focusY - 0.04, 0] };
    resetCamera();
  }

  function resetCamera() {
    if (!ST.camera || !ST.controls) return;
    ST.camera.position.set(...ST.defaultCam.pos);
    ST.controls.target.set(...ST.defaultCam.target);
    ST.controls.update();
  }

  function resizeRenderer() {
    if (!ST.stage || !ST.renderer || !ST.camera) return;
    const r = ST.stage.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    ST.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    ST.renderer.setSize(w, h, false);
    ST.camera.aspect = w / h;
    ST.camera.updateProjectionMatrix();
  }

  async function ensureScene(ticket) {
    if (ST.renderer) return true;
    const canvas = ST.canvas = document.createElement('canvas');
    const context = ST.context = makeContext(canvas);
    if (!context && !navigator.gpu) { fallback(gpuHelp); return false; }
    ST.stage.prepend(canvas);
    canvas.addEventListener('webglcontextlost', e => {
      if (ST.canvas !== canvas || !ST.active) return;
      e.preventDefault();
      requestId++;
      releaseScene();
      fallback('The graphics connection stopped. Retry 3D to reload your avatar.');
    });
    if (!ST.libs) {
      showOverlay('Loading 3D engine…', 'Opening the viewer…', false);
      try {
        ST.libs = await loadLibs();
      } catch {
        if (ticket === requestId) {
          releaseScene();
          fallback('The viewer could not download. Check your connection and retry.');
        }
        return false;
      }
    }
    if (ticket !== requestId || !ST.active || ST.canvas !== canvas) return false;
    let { THREE, OrbitControls } = ST.libs;
    let renderer;
    if (context) {
      try { renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true }); }
      catch {
        // A canvas that acquired WebGL cannot be reused for WebGPU.
        ST.canvas = document.createElement('canvas');
        canvas.replaceWith(ST.canvas);
        ST.context = null;
        context.getExtension('WEBGL_lose_context')?.loseContext();
      }
    }
    if (!renderer) {
      if (!navigator.gpu) { releaseScene(); fallback(gpuHelp); return false; }
      showOverlay('Starting 3D…', 'Trying WebGPU on this device…', false);
      const gpuCanvas = ST.canvas;
      THREE = await import(CDN.gpu);
      if (ticket !== requestId || ST.canvas !== gpuCanvas) return false;
      renderer = new THREE.WebGPURenderer({ canvas: gpuCanvas, antialias: false, alpha: true });
      try {
        await renderer.init();
        if (!renderer.backend?.isWebGPUBackend) throw Error('No WebGPU adapter');
      } catch (error) {
        try { renderer.dispose(); } catch {}
        throw error;
      }
      if (ticket !== requestId || ST.canvas !== gpuCanvas) { renderer.dispose(); return false; }
      renderer.onDeviceLost = () => {
        if (ST.renderer !== renderer) return;
        requestId++;
        releaseScene();
        fallback('The graphics connection stopped. Retry 3D to reload your avatar.');
      };
    }
    ST.renderLib = THREE;
    ST.renderer = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = ST.scene = new THREE.Scene();
    const camera = ST.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
    const hemi = new THREE.HemisphereLight(0xf6f7ff, 0x262a44, 1.35);
    const key = new THREE.DirectionalLight(0xfff5ec, 1.25);
    key.position.set(1.4, 2.4, 2.2);
    const rim = new THREE.DirectionalLight(0x9bd7ff, 0.55);
    rim.position.set(-1.6, 1.8, -1.8);
    scene.add(hemi, key, rim);
    const controls = ST.controls = new OrbitControls(camera, ST.canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 0.5;
    controls.maxDistance = 3.8;
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.minPolarAngle = Math.PI * 0.18;
    resetCamera();
    resizeRenderer();
    if (!ST.ro) {
      ST.ro = new ResizeObserver(resizeRenderer);
      ST.ro.observe(ST.stage);
    }
    startLoop();
    return true;
  }

  async function loadBuffer(buffer, name, ticket = ++requestId) {
    if (!ST.active || ticket !== requestId) return;
    let thumbnail;
    try { thumbnail = avatarPreview(buffer); }
    catch {
      clearPreview();
      showOverlay('Could not open this file', 'Choose a complete VRM 0.x or 1.0 avatar.');
      return;
    }
    ST.record = { buffer, name };
    ST.thumbnail = thumbnail;
    clearPreview();
    if (ST.portrait) { fallback('', true); return true; }
    if (ST.canvas && !ST.renderer) releaseScene();
    try {
      if (!await ensureScene(ticket) || ticket !== requestId) return;
    } catch {
      if (ticket === requestId) { releaseScene(); fallback(gpuHelp); }
      return;
    }
    showOverlay('Loading avatar…', `Opening ${name || 'avatar.vrm'} locally…`, false);
    const { THREE, GLTFLoader, VRMLoaderPlugin, VRMUtils } = ST.libs;
    const blob = new Blob([buffer], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    try {
      const loader = new GLTFLoader();
      loader.register(parser => new VRMLoaderPlugin(parser));
      const gltf = await loader.loadAsync(url);
      if (ticket !== requestId) { VRMUtils.deepDispose?.(gltf.scene); return; }
      const vrm = gltf.userData?.vrm;
      if (!vrm) throw Error('This file is not a valid VRM avatar.');
      disposeVRM();
      try { VRMUtils.removeUnnecessaryVertices?.(gltf.scene); } catch {}
      try { VRMUtils.combineSkeletons?.(gltf.scene); } catch {}
      try { VRMUtils.rotateVRM0?.(vrm); } catch {}
      vrm.scene.traverse(obj => { if (obj.isMesh) obj.frustumCulled = false; });
      if (ST.renderer.backend?.isWebGPUBackend) usePortableMaterials(vrm.scene, ST.renderLib);
      ST.scene.add(vrm.scene);
      ST.vrm = vrm;
      ST.avatarName = name || 'avatar.vrm';
      poseRelaxed(vrm);
      frameAvatar(vrm, THREE);
      hideOverlay();
      updateToolbar();
      return true;
    } catch (e) {
      if (ticket !== requestId) return;
      disposeVRM();
      showOverlay('Could not load .vrm file', e?.message || 'Pick another VRM 0.x or VRM 1.0 file.', true);
      ST.onNotice?.('Could not open that .vrm file. Try a standard VRM 0.x or 1.0 model.');
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function loadFile(file) {
    if (!file) return;
    if (!/\.vrm$/i.test(file.name || '')) {
      ST.onNotice?.('Please choose a .vrm avatar file.');
      return;
    }
    const ticket = ++requestId;
    try {
      const buffer = await file.arrayBuffer();
      const loaded = await loadBuffer(buffer, file.name, ticket);
      if (ticket === requestId && (loaded || ST.record?.buffer === buffer && ST.previewURL)) await saveAvatar(file, buffer);
    } catch {
      if (ticket === requestId) showOverlay('Could not read the file', 'Choose a local .vrm file and try again.');
    }
  }

  /* ---------- Animation loop (breathing, sway, blinking, look, lip-sync) ---------- */
  function setExpr(em, name, val) {
    try { em.setValue(name, Math.max(0, Math.min(1, val))); } catch {}
  }

  function stepAnimation(dt) {
    const vrm = ST.vrm;
    if (!vrm) return;
    const quiet = calm();
    const t = ST.t;
    const h = vrm.humanoid;
    const s = ST.armSign;

    // Gentle breathing, idle sway, and mode attitude
    const spine = h?.getNormalizedBoneNode?.('spine');
    const chest = h?.getNormalizedBoneNode?.('chest') || h?.getNormalizedBoneNode?.('upperChest');
    const head = h?.getNormalizedBoneNode?.('head');
    const neck = h?.getNormalizedBoneNode?.('neck');
    const lUp = h?.getNormalizedBoneNode?.('leftUpperArm');
    const rUp = h?.getNormalizedBoneNode?.('rightUpperArm');

    const breath = quiet ? 0 : Math.sin(t * 1.9);
    const sway = quiet ? 0 : Math.sin(t * 0.72);
    const speaking = ST.mode === 'speak' || !!ST.speech;
    const listening = ST.mode === 'listen';
    const thinking = ST.mode === 'think';

    if (spine) {
      spine.rotation.x = breath * 0.018 + (listening ? 0.03 : 0);
      spine.rotation.z = sway * 0.016;
    }
    if (chest) {
      chest.rotation.x = breath * 0.022;
    }
    if (lUp) lUp.rotation.z = s * (1.18 + breath * 0.025);
    if (rUp) rUp.rotation.z = -s * (1.18 + breath * 0.025);

    const targetHeadY = (thinking ? 0.14 : ST.lookX * 0.18) + (speaking && !quiet ? Math.sin(t * 2.6) * 0.04 : sway * 0.03);
    const targetHeadX = (thinking ? -0.08 : listening ? 0.05 : -ST.lookY * 0.11) + (speaking && !quiet ? Math.sin(t * 3.8) * 0.03 : breath * 0.015);
    const targetHeadZ = listening ? 0.07 : thinking ? -0.05 : sway * 0.025;
    if (head) {
      head.rotation.y += (targetHeadY - head.rotation.y) * Math.min(1, dt * 5);
      head.rotation.x += (targetHeadX - head.rotation.x) * Math.min(1, dt * 5);
      head.rotation.z += (targetHeadZ - head.rotation.z) * Math.min(1, dt * 5);
    }
    if (neck) {
      neck.rotation.y += (targetHeadY * 0.35 - neck.rotation.y) * Math.min(1, dt * 4);
    }

    // Natural blinking + real-time lip-sync
    const em = vrm.expressionManager;
    if (em) {
      if (!quiet) {
        ST.blinkTimer -= dt;
        if (ST.blinkTimer <= 0 && ST.blinkPhase === 0) {
          ST.blinkPhase = 0.001;
        }
        let blinkVal = 0;
        if (ST.blinkPhase > 0) {
          ST.blinkPhase += dt / 0.15;
          if (ST.blinkPhase >= 1) {
            ST.blinkPhase = 0;
            ST.blinkTimer = 2.6 + Math.random() * 3.4;
          } else {
            blinkVal = Math.sin(ST.blinkPhase * Math.PI);
          }
        }
        setExpr(em, 'blink', blinkVal);
      } else {
        setExpr(em, 'blink', 0);
      }

      // Lip-sync blendshapes (aa / ih / ou) driven by speech cadence + audio level
      ST.wordBump = Math.max(0, ST.wordBump - dt * 4.5);
      let tAa = 0, tIh = 0, tOu = 0;
      const now = performance.now();
      if (ST.speech) {
        const elapsed = (now - ST.speech.at) / 1000;
        if (ST.speech.duration && elapsed > ST.speech.duration + 0.35) {
          ST.speech = null;
        } else {
          const seq = ST.speech.vowels;
          const cps = Math.max(5, 8.5 * (ST.speech.rate || 1));
          const idx = Math.floor(elapsed * cps) % seq.length;
          const v = seq[idx];
          const env = Math.max(0.18, 0.52 + 0.35 * Math.sin(elapsed * cps * Math.PI) + ST.wordBump * 0.25 + ST.audioLevel * 0.35);
          if (v === 'aa') tAa = Math.min(0.88, env);
          else if (v === 'ih') tIh = Math.min(0.75, env * 0.82);
          else if (v === 'ou') tOu = Math.min(0.78, env * 0.85);
        }
      } else if (ST.audioLevel > 0.08 && ST.mode === 'speak') {
        const wave = 0.5 + 0.5 * Math.sin(t * 14);
        tAa = Math.min(0.8, ST.audioLevel * (0.5 + 0.5 * wave));
        tIh = Math.min(0.5, ST.audioLevel * (1 - wave) * 0.6);
      }
      const k = Math.min(1, dt * 18);
      ST.mouth.aa += (tAa - ST.mouth.aa) * k;
      ST.mouth.ih += (tIh - ST.mouth.ih) * k;
      ST.mouth.ou += (tOu - ST.mouth.ou) * k;
      setExpr(em, 'aa', ST.mouth.aa);
      setExpr(em, 'ih', ST.mouth.ih);
      setExpr(em, 'ou', ST.mouth.ou);
    }

    vrm.update(dt);
  }

  function startLoop() {
    if (ST.raf) return;
    ST.clockLast = performance.now();
    const tick = now => {
      if (!ST.active) { ST.raf = 0; return; }
      ST.raf = requestAnimationFrame(tick);
      if (document.hidden) { ST.clockLast = now; return; }
      const dt = Math.min(0.05, Math.max(0.001, (now - ST.clockLast) / 1000));
      ST.clockLast = now;
      ST.t += dt;
      stepAnimation(dt);
      ST.controls?.update();
      if (ST.vrm && ST.renderer && ST.scene && ST.camera) {
        try { ST.renderer.render(ST.scene, ST.camera); }
        catch {
          requestId++;
          releaseScene();
          fallback('The 3D renderer stopped. Retry 3D to reopen your avatar.');
        }
      }
    };
    ST.raf = requestAnimationFrame(tick);
  }

  /* ---------- Public API (mirrors reviAnime) ---------- */
  async function on(host, opts = {}) {
    if (!host) return;
    ensureCSS();
    if (ST.active && ST.host === host && ST.stage?.isConnected && ST.portrait === !!opts.portrait) return;
    off();
    ST.active = true;
    ST.host = host;
    ST.portrait = !!opts.portrait;
    ST.onNotice = opts.onNotice || null;

    const stage = ST.stage = document.createElement('div');
    stage.className = 'noe-vrm-stage';
    stage.setAttribute('aria-label', ST.portrait ? '2D VRM portrait' : '3D VRM avatar stage');
    const overlay = ST.overlay = document.createElement('div');
    overlay.className = 'noe-vrm-over';
    const toolbar = ST.toolbar = document.createElement('div');
    toolbar.className = 'noe-vrm-tools';
    toolbar.hidden = true;
    const input = ST.fileInput = document.createElement('input');
    input.type = 'file'; input.accept = '.vrm,model/gltf-binary'; input.hidden = true;
    stage.append(overlay, toolbar, input);

    const words = host.querySelector('.noe-words');
    if (words) words.before(stage); else host.append(stage);

    stage.addEventListener('click', e => {
      const b = e.target.closest('[data-vrm]');
      if (!b) return;
      e.stopPropagation();
      const act = b.dataset.vrm;
      if (act === 'pick') input.click();
      else if (act === 'retry' && ST.record) void loadBuffer(ST.record.buffer, ST.record.name);
      else if (act === 'reset') resetCamera();
      else if (act === 'remove') {
        requestId++;
        ST.record = ST.thumbnail = null;
        clearPreview();
        releaseScene();
        toolbar.hidden = true;
        void clearSavedAvatar();
        disposeVRM();
        showOverlay(ST.portrait ? '2D VRM portrait' : '3D VRM Avatar', ST.portrait ? 'Choose a .vrm file to display its built-in portrait.' : 'Drop or pick a .vrm avatar file to load your 3D character locally.', true);
      }
    });
    input.addEventListener('change', () => {
      const f = input.files?.[0];
      input.value = '';
      if (f) void loadFile(f);
    });
    stage.addEventListener('dragover', e => {
      if (e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); stage.classList.add('drop'); }
    });
    stage.addEventListener('dragleave', e => {
      if (!stage.contains(e.relatedTarget)) stage.classList.remove('drop');
    });
    stage.addEventListener('drop', e => {
      stage.classList.remove('drop');
      const f = [...(e.dataTransfer?.files || [])].find(x => /\.vrm$/i.test(x.name || ''));
      if (f) { e.preventDefault(); e.stopPropagation(); void loadFile(f); }
    });

    const ticket = ++requestId;
    const saved = await loadSavedAvatar();
    if (!ST.active || ST.stage !== stage || ticket !== requestId) return;
    if (saved?.buffer) {
      await loadBuffer(saved.buffer, saved.name);
    } else {
      showOverlay(ST.portrait ? '2D VRM portrait' : '3D VRM Avatar', ST.portrait ? 'Choose a .vrm file to display its built-in portrait.' : 'Drop or pick a .vrm avatar file to load your 3D character locally.', true);
    }
  }

  function releaseScene() {
    cancelAnimationFrame(ST.raf); ST.raf = 0;
    ST.ro?.disconnect(); ST.ro = null;
    disposeVRM();
    try { ST.controls?.dispose(); } catch {}
    const renderer = ST.renderer;
    ST.renderer = null;
    try { renderer?.dispose(); } catch {}
    const context = ST.context;
    ST.canvas?.remove();
    ST.controls = ST.renderer = ST.scene = ST.camera = ST.canvas = ST.context = null;
    try { context?.getExtension('WEBGL_lose_context')?.loseContext(); } catch {}
  }

  function off() {
    ST.active = false;
    requestId++;
    ST.record = ST.thumbnail = null;
    clearPreview();
    releaseScene();
    ST.stage?.remove();
    ST.stage = ST.overlay = ST.toolbar = ST.fileInput = ST.host = null;
    ST.speech = null; ST.audioLevel = 0;
  }

  const api = {
    on,
    off,
    loadFile,
    pick: () => ST.fileInput?.click(),
    mode: m => { ST.mode = m || 'idle'; if (ST.mode !== 'speak') ST.speech = null; },
    look: (x, y) => { ST.lookX = Math.max(-1, Math.min(1, x || 0)); ST.lookY = Math.max(-1, Math.min(1, y || 0)); },
    say: (text, rate = 1, duration = 0) => {
      const est = duration || Math.max(0.6, String(text || '').length / (14 * Math.max(0.6, rate)));
      ST.speech = { vowels: extractVowels(text), rate: rate || 1, duration: est, at: performance.now() };
      ST.wordBump = 0.9;
    },
    word: () => { ST.wordBump = 1; },
    level: amp => { ST.audioLevel = Math.max(0, Math.min(1, amp || 0)); },
    hush: () => { ST.speech = null; ST.audioLevel = 0; ST.wordBump = 0; },
    place: (_, opts = {}) => { if (typeof opts.talk === 'number') ST.audioLevel = opts.talk; },
    hasAvatar: () => !!ST.vrm,
    avatarLabel,
    avatarName: () => ST.record?.name || ST.avatarName || ''
  };
  root.reviVrm = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
