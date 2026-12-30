/* LockInLah — Optional 3D VRM Avatar mode for Revi.
   Lazy-loaded on demand when the user picks "3D VRM". Uses MIT-licensed Three.js + @pixiv/three-vrm via jsDelivr.
   Local .vrm files are stored only in this browser's IndexedDB ("lockinlah-revi-vrm") and never uploaded. */
(function (root) {
  'use strict';
  const DB_NAME = 'lockinlah-revi-vrm', DB_STORE = 'avatars', DB_KEY = 'current', ACTIVE_KEY = 'rq-revi-vrm-active', SCENE_KEY = 'rq-revi-vrm-scene', PORTRAIT_VER = 2;
  const SCENES = [
    ['studio', 'Studio'],
    ['classroom', 'Classroom'],
    ['sunset', 'Sunset'],
    ['night', 'Night study']
  ];
  const SCENE_SVG = {
    glow: `<svg viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="rg" cx="50%" cy="55%" r="70%"><stop offset="0" stop-color="#4b3a8a"/><stop offset=".5" stop-color="#24214c"/><stop offset="1" stop-color="#121229"/></radialGradient></defs><rect width="960" height="540" fill="url(#rg)"/></svg>`,
    studio: `<svg viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="960" height="540" fill="#181c2e"/></svg>`,
    classroom: `<svg viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="960" height="540" fill="#d8e3ee"/><rect x="0" y="0" width="960" height="44" fill="#c7d3df"/><rect x="64" y="64" width="320" height="270" rx="6" fill="#eef6ff" stroke="#8da0b4" stroke-width="8"/><line x1="224" y1="64" x2="224" y2="334" stroke="#8da0b4" stroke-width="6"/><line x1="64" y1="200" x2="384" y2="200" stroke="#8da0b4" stroke-width="6"/><circle cx="150" cy="128" r="32" fill="#fff7d6" opacity=".95"/><rect x="442" y="78" width="454" height="226" rx="6" fill="#2c5347" stroke="#9e744e" stroke-width="10"/><rect x="0" y="370" width="960" height="170" fill="#c7a57b"/><rect x="0" y="362" width="960" height="14" fill="#9e744e"/><circle cx="290" cy="150" r="22" fill="#ffffff" opacity=".45"/><circle cx="710" cy="145" r="28" fill="#ffeec2" opacity=".18"/><circle cx="540" cy="240" r="16" fill="#ffffff" opacity=".14"/></svg>`,
    sunset: `<svg viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="960" height="540" fill="#463356"/><rect y="140" width="960" height="140" fill="#8f4c64"/><rect y="250" width="960" height="130" fill="#d47a6a"/><rect y="340" width="960" height="60" fill="#f0ae7e"/><circle cx="480" cy="318" r="76" fill="#ffe1b0" opacity=".92"/><path d="M0 398h92v-48h64v22h78v-68h84v54h90v-32h110v44h76v-76h88v42h84v-28h94v90H0z" fill="#2b213a"/><rect y="396" width="960" height="144" fill="#1e172b"/><circle cx="196" cy="164" r="34" fill="#ffd9b3" opacity=".2"/><circle cx="764" cy="184" r="42" fill="#ffb899" opacity=".18"/><circle cx="660" cy="280" r="20" fill="#fff0d4" opacity=".22"/></svg>`,
    night: `<svg viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="960" height="540" fill="#12182b"/><rect x="74" y="54" width="332" height="276" rx="8" fill="#0b1124" stroke="#2c3556" stroke-width="10"/><line x1="240" y1="54" x2="240" y2="330" stroke="#2c3556" stroke-width="6"/><line x1="74" y1="196" x2="406" y2="196" stroke="#2c3556" stroke-width="6"/><circle cx="164" cy="122" r="24" fill="#f7e7a8"/><circle cx="174" cy="116" r="20" fill="#0b1124"/><circle cx="310" cy="108" r="3" fill="#ffffff" opacity=".85"/><circle cx="352" cy="144" r="2.5" fill="#cfe6ff" opacity=".8"/><circle cx="122" cy="166" r="2.5" fill="#ffffff" opacity=".75"/><circle cx="288" cy="162" r="2" fill="#ffe9b3" opacity=".8"/><rect x="650" y="66" width="236" height="296" rx="6" fill="#1b2139" stroke="#2b3352" stroke-width="4"/><rect x="668" y="106" width="200" height="10" fill="#2c3556"/><rect x="668" y="182" width="200" height="10" fill="#2c3556"/><rect x="668" y="258" width="200" height="10" fill="#2c3556"/><rect x="684" y="76" width="18" height="30" fill="#5b6fa6"/><rect x="706" y="82" width="14" height="24" fill="#9a6b8c"/><rect x="724" y="74" width="20" height="32" fill="#4f8f8b"/><rect x="752" y="150" width="22" height="32" fill="#c98d5b"/><rect x="778" y="156" width="16" height="26" fill="#6b7bb5"/><rect y="376" width="960" height="164" fill="#1a1f36"/><circle cx="770" cy="314" r="64" fill="#ffcf7d" opacity=".16"/><circle cx="184" cy="264" r="24" fill="#89d6ff" opacity=".12"/></svg>`
  };
  function loadSceneCfg() {
    try {
      const o = JSON.parse(localStorage.getItem(SCENE_KEY) || '{}') || {};
      return { bg: Object.hasOwn(SCENE_SVG, o.bg) ? o.bg : 'glow', blur: o.blur !== false };
    } catch { return { bg: 'glow', blur: true }; }
  }
  function saveSceneCfg(cfg) {
    try { localStorage.setItem(SCENE_KEY, JSON.stringify(cfg)); } catch {}
  }
  const SCENE_CFG = loadSceneCfg();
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
  function getActiveId() { try { return localStorage.getItem(ACTIVE_KEY) || ''; } catch { return ''; } }
  function setActiveId(id) { try { if (id) localStorage.setItem(ACTIVE_KEY, id); else localStorage.removeItem(ACTIVE_KEY); } catch {} }
  async function listAvatars() {
    try {
      const all = await idbRun('readonly', s => s.getAll());
      return Array.isArray(all) ? all.filter(x => x && x.buffer).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)) : [];
    } catch { return []; }
  }
  async function saveAvatar(file, buf, portrait2d = null) {
    const existing = await listAvatars();
    const match = existing.find(x => x.name === (file.name || 'avatar.vrm') && x.size === (file.size || buf.byteLength));
    const id = match ? match.id : 'vrm_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    const rec = { id, name: file.name || 'avatar.vrm', size: file.size || buf.byteLength, buffer: buf, portrait2d: portrait2d || (match?.portraitVer === PORTRAIT_VER ? match.portrait2d : null), portraitVer: (portrait2d || match?.portraitVer === PORTRAIT_VER) ? PORTRAIT_VER : 0, updatedAt: Date.now() };
    try { await idbRun('readwrite', s => s.put(rec)); } catch { /* private mode or quota: still works in memory */ }
    setActiveId(id);
    ST.avatars = [rec, ...existing.filter(x => x.id !== id)];
    ST.activeId = id;
    return rec;
  }
  async function updateAvatarPortrait(id, portrait2d) {
    if (!id || !portrait2d) return;
    try {
      const rec = await idbRun('readonly', s => s.get(id));
      if (!rec) return;
      rec.portrait2d = portrait2d;
      rec.portraitVer = PORTRAIT_VER;
      await idbRun('readwrite', s => s.put(rec));
      const hit = ST.avatars?.find(x => x.id === id);
      if (hit) { hit.portrait2d = portrait2d; hit.portraitVer = PORTRAIT_VER; }
    } catch { /* ignore */ }
  }
  /* ---------- Your Waifu on every device: a copy is kept in your own account (users/<you>/vrm), in pieces under 1 MB ---------- */
  const PART = 900000, CLOUD_MAX = 60e6;
  const cloud = () => { const y = root.SY; return y?.db && y.fs?.Bytes && y.user && !y.user.isAnonymous ? y : null; };
  const cRef = (y, ...p) => y.fs.doc(y.db, 'users', y.user.uid, 'vrm', ...p);
  function cloudNote(msg) { ST.cloudMsg = msg || ''; syncAvatarLabel(); }
  async function cloudReady(ms = 4000) { for (let t = 0; t < ms && !cloud(); t += 250) await new Promise(r => setTimeout(r, 250)); return cloud(); }
  function cloudPush(rec, active = true) { ST.cloudQ = (ST.cloudQ || Promise.resolve()).then(() => pushOne(rec, active)); return ST.cloudQ; }
  async function pushOne(rec, active) {
    const y = cloud(); if (!y || !rec?.buffer || rec.size > CLOUD_MAX) return;
    try {
      if (active) await y.fs.setDoc(cRef(y, '_active'), { id: rec.id, at: Date.now() });
      const meta = await y.fs.getDoc(cRef(y, rec.id));
      if (meta.exists() && meta.data().size === rec.size) return;
      ST.cloudBusy = true;
      const u8 = new Uint8Array(rec.buffer), n = Math.ceil(u8.length / PART);
      for (let i = 0; i < n; i++) {
        cloudNote('Saving to your account ' + Math.round(i / n * 100) + '%');
        await y.fs.setDoc(cRef(y, rec.id, 'parts', String(i)), { b: y.fs.Bytes.fromUint8Array(u8.subarray(i * PART, (i + 1) * PART)) });
      }
      await y.fs.setDoc(cRef(y, rec.id), { name: rec.name, size: rec.size, parts: n, at: Date.now() }); // written last: marks the copy complete
      cloudNote('Saved to your account'); void cloudListLoad();
      setTimeout(() => cloudNote(''), 4000);
    } catch { cloudNote(''); } finally { ST.cloudBusy = false; }
  }
  /* on a device without the Waifu picked on another device: download it once and keep it here */
  async function cloudPull(local) {
    if (ST.cloudChecked) return null;
    const y = local.length ? cloud() : await cloudReady(); if (!y) return null; // only wait for sign-in when there is nothing to show yet
    ST.cloudChecked = true;
    try {
      const ptr = await y.fs.getDoc(cRef(y, '_active')), id = ptr.exists() && ptr.data().id;
      if (!id || local.some(x => x.id === id)) return null;
      const m = await y.fs.getDoc(cRef(y, id)); if (!m.exists()) return null;
      const { name, size, parts } = m.data(), out = new Uint8Array(size);
      let at = 0;
      for (let i = 0; i < parts; i++) {
        if (ST.overlay) showOverlay('Getting your Waifu', 'Downloading from your account… ' + Math.round(i / parts * 100) + '%', false);
        const d = await y.fs.getDoc(cRef(y, id, 'parts', String(i))), b = d.data()?.b?.toUint8Array?.();
        if (!b) return null;
        out.set(b, at); at += b.length;
      }
      if (at !== size) return null;
      const rec = { id, name, size, buffer: out.buffer, portrait2d: null, portraitVer: 0, updatedAt: Date.now() };
      try { await idbRun('readwrite', s => s.put(rec)); } catch {}
      setActiveId(id);
      return rec;
    } catch { return null; }
  }
  /* the models kept in your account (name and size only), so another device can swap to them */
  async function cloudListLoad() {
    const y = cloud(); if (!y?.fs.getDocs) return;
    try {
      const snap = await y.fs.getDocs(y.fs.collection(y.db, 'users', y.user.uid, 'vrm'));
      ST.cloudList = snap.docs.filter(d => d.id !== '_active' && d.data()?.parts).map(d => ({ id: d.id, name: d.data().name, size: d.data().size }));
      ST.onChange?.();
    } catch {}
  }
  async function cloudGet(id) {
    const y = await cloudReady(); if (!y) return null;
    try {
      const m = await y.fs.getDoc(cRef(y, id)); if (!m.exists()) return null;
      const { name, size, parts } = m.data(), out = new Uint8Array(size);
      let at = 0;
      for (let i = 0; i < parts; i++) {
        const d = await y.fs.getDoc(cRef(y, id, 'parts', String(i))), b = d.data()?.b?.toUint8Array?.();
        if (!b) return null;
        out.set(b, at); at += b.length;
      }
      if (at !== size) return null;
      const rec = { id, name, size, buffer: out.buffer, portrait2d: null, portraitVer: 0, updatedAt: Date.now() };
      try { await idbRun('readwrite', s => s.put(rec)); } catch {}
      return rec;
    } catch { return null; }
  }
  /* several files or a whole folder: keep them all, show the last one */
  async function addMany(files) {
    const list = [...files].filter(f => /\.vrm$/i.test(f.name || ''));
    if (!list.length) { ST.onNotice?.('No .vrm files there.'); return; }
    for (const f of list.slice(0, -1)) {
      try { const buf = await f.arrayBuffer(); const prev = ST.activeId; const rec = await saveAvatar(f, buf); setActiveId(prev); ST.activeId = prev; void cloudPush(rec, false); } catch {}
    }
    await loadFile(list.at(-1));
  }
  async function cloudDrop(id) {
    const y = cloud(); if (!y || !id) return;
    try {
      const m = await y.fs.getDoc(cRef(y, id)), n = m.exists() ? m.data().parts || 0 : 0;
      await y.fs.deleteDoc(cRef(y, id));
      for (let i = 0; i < n; i++) await y.fs.deleteDoc(cRef(y, id, 'parts', String(i)));
      const ptr = await y.fs.getDoc(cRef(y, '_active'));
      if (ptr.exists() && ptr.data().id === id) await y.fs.deleteDoc(cRef(y, '_active'));
      void cloudListLoad();
    } catch {}
  }
  async function loadSavedAvatar(preferredId) {
    let all = await listAvatars();
    if (!preferredId) { const got = await cloudPull(all); if (got) { all = await listAvatars(); if (!all.some(x => x.id === got.id)) all = [got, ...all]; preferredId = got.id; } }
    ST.avatars = all;
    if (!all.length) { ST.activeId = ''; return null; }
    const want = preferredId || getActiveId();
    const picked = all.find(x => x.id === want) || all[0];
    ST.activeId = picked.id;
    setActiveId(picked.id);
    if (ST.cloudChecked || preferredId) void cloudPush(picked);
    if (!ST.cloudList) void cloudListLoad();
    return picked;
  }
  async function removeSavedAvatar(id) {
    const targetId = id || ST.activeId || DB_KEY;
    try { await idbRun('readwrite', s => s.delete(targetId)); } catch { /* ignore */ }
    void cloudDrop(targetId);
    const rest = await listAvatars();
    ST.avatars = rest;
    if (ST.activeId === targetId) {
      ST.activeId = rest[0]?.id || '';
      setActiveId(ST.activeId);
    }
    return rest;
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
    const imgBlob = portrait ? (ST.portraitBlob || ST.thumbnail) : ST.thumbnail;
    if (imgBlob) {
      const img = document.createElement('img');
      img.className = 'noe-vrm-preview' + (ST.portraitBlob && portrait ? ' noe-vrm-halfbody' : '');
      img.alt = portrait ? '2D Waifu portrait' : 'Still preview of your avatar';
      img.onerror = () => { if (img.isConnected) { if (portrait && ST.portraitBlob) ST.portraitBlob = null; else ST.thumbnail = null; fallback(message, portrait); } };
      img.src = ST.previewURL = URL.createObjectURL(imgBlob);
      ST.stage.prepend(img);
    }
    if (portrait) {
      if (imgBlob) hideOverlay();
      else showOverlay('No portrait in this file', 'Choose a .vrm file or switch to 3D mode.', true);
      updateToolbar();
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
    host: null, stage: null, bgEl: null, canvas: null, overlay: null, toolbar: null, fileInput: null,
    renderer: null, scene: null, camera: null, controls: null,
    vrm: null, libs: null, avatarName: '',
    raf: 0, clockLast: 0, t: 0,
    mode: 'idle', lookX: 0, lookY: 0,
    blinkTimer: 2.8, blinkPhase: 0,
    speech: null, wordBump: 0, audioLevel: 0, levelAt: 0, feel: null, wave: 0, follow: null,
    mouth: { aa: 0, ih: 0, ou: 0 },
    defaultCam: { pos: [0, 1.38, 1.35], target: [0, 1.28, 0] },
    armSign: -1, position: 0,
    active: false, onNotice: null, ro: null
  };

  function ensureCSS() {
    if (document.getElementById('revi-vrm-css')) return;
    const s = document.createElement('style');
    s.id = 'revi-vrm-css';
    s.textContent = (`
#noe.vrm :is(.noe-bg,.noe-fg,.noe-spot){display:none!important}
#noe.vrm{background:#181c2e;grid-template-rows:auto minmax(210px,1fr) minmax(0,auto) auto}
#noe.vrm .noe-words{max-height:30dvh;min-height:0;padding-top:10px;position:relative;z-index:2}
#noe.vrm .noe-foot{position:relative;z-index:2}
#noe.vrm:has(.noe-picture:not([hidden])) .noe-vrm-stage{visibility:hidden}
#noe .noe-vrm-stage{position:relative;grid-row:2;grid-column:1;width:100%;height:100%;min-height:210px;overflow:hidden;touch-action:none;user-select:none;background:#181c2e;border-bottom:1px solid #ffffff1c}
#noe .noe-vrm-bg{position:absolute;inset:-16px;z-index:0;pointer-events:none;transition:filter .25s ease,transform .25s ease}
#noe .noe-vrm-bg svg{display:block;width:100%;height:100%}
#noe .noe-vrm-bg[data-blur="1"]{filter:blur(5px);transform:scale(1.04)}
#noe [aria-label="2D Waifu portrait"] .noe-vrm-preview{align-self:end;justify-self:center;width:auto;height:auto;max-height:100%;max-width:100%;padding-top:4px;box-sizing:border-box;object-fit:contain;object-position:center bottom;background:transparent;transform-origin:bottom center;animation:vrm-2d-idle 5.2s ease-in-out infinite}
#noe[data-phase="speak"] [aria-label="2D Waifu portrait"] .noe-vrm-preview{animation:vrm-2d-speak .9s ease-in-out infinite}
@keyframes vrm-2d-idle{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-3px) scale(1.008)}}
@keyframes vrm-2d-speak{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-4px) scale(1.015)}}
@media(prefers-reduced-motion:reduce){#noe [aria-label="2D Waifu portrait"] .noe-vrm-preview{animation:none!important}}
#noe .noe-vrm-stage.drop{outline:2px dashed #5cebc4;outline-offset:-6px}
#noe .noe-vrm-stage canvas{position:absolute!important;inset:0;width:100%!important;height:100%!important;z-index:1!important;pointer-events:auto!important;display:block}
#noe .noe-vrm-say{position:absolute;z-index:3;transform:translate(-50%,-100%);padding:7px 13px;border-radius:14px 14px 14px 4px;background:#fffffff0;color:#2a1730;font:600 13.5px/1.3 system-ui,-apple-system,'Segoe UI',sans-serif;white-space:nowrap;pointer-events:none;box-shadow:0 6px 20px #0006;animation:noe-vrm-say 2.2s ease forwards}@keyframes noe-vrm-say{0%{opacity:0;transform:translate(-50%,-80%) scale(.9)}10%,80%{opacity:1;transform:translate(-50%,-100%) scale(1)}100%{opacity:0;transform:translate(-50%,-120%)}}@media(prefers-reduced-motion:reduce){#noe .noe-vrm-say{animation:none}}
#noe .noe-vrm-over{position:absolute;inset:0;z-index:2;display:grid;place-items:center;padding:16px;text-align:center;pointer-events:none}
#noe .noe-vrm-preview{position:relative;z-index:1;width:100%;height:100%;min-height:0;object-fit:contain;display:block}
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
#noe .noe-vrm-tools button[aria-pressed="true"]{border-color:#5cebc4;color:#a1f8de;background:#132b36e6}
#noe .noe-vrm-tools select{min-height:30px;height:30px;padding:2px 24px 2px 9px;margin:0;width:auto;max-width:130px;border:1px solid #ffffff2e;border-radius:8px;background-color:#111527d9;color:#f4f0ff;font-size:12.5px;font-weight:600;cursor:pointer;color-scheme:dark}
#noe .noe-vrm-tools select:hover{border-color:#ffffff66}
`).replace(/#noe (?=\.noe-vrm|\[aria-label)/g, ':is(#noe,#rv-side-avatar) ')
+ `#rv-side-avatar .noe-vrm-stage{grid-row:auto;min-height:0;height:100%;border:0;background:transparent}#rv-side-avatar .noe-vrm-bg{display:none}#rv-side-avatar .noe-vrm-tools{display:none!important}#rv-side-avatar .rv-sa-stage:has(.noe-vrm-stage){display:block;padding:0}`;
    document.head.append(s);
  }

  function avatarLabel() {
    const name = ST.record?.name || ST.avatarName;
    if (!name) return 'Choose a .vrm file';
    if (ST.portrait) return name + (ST.previewURL ? ' · 2D portrait' : ' · No portrait');
    if (ST.previewURL) return name + ' · Still preview';
    if (ST.cloudMsg) return name + ' · ' + ST.cloudMsg;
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
  function paintBackdrop() {
    if (!ST.bgEl) return;
    ST.bgEl.innerHTML = SCENE_SVG[SCENE_CFG.bg] || SCENE_SVG.studio;
    ST.bgEl.dataset.scene = SCENE_CFG.bg;
    ST.bgEl.dataset.blur = SCENE_CFG.blur ? '1' : '0';
  }
  function setScene(patch = {}) {
    if (patch.bg && Object.hasOwn(SCENE_SVG, patch.bg)) SCENE_CFG.bg = patch.bg;
    if (typeof patch.blur === 'boolean') SCENE_CFG.blur = patch.blur;
    saveSceneCfg(SCENE_CFG);
    paintBackdrop();
    const sel = ST.toolbar?.querySelector('[data-vrm-bg]');
    if (sel && sel.value !== SCENE_CFG.bg) sel.value = SCENE_CFG.bg;
    const btn = ST.toolbar?.querySelector('[data-vrm="blur"]');
    if (btn) btn.setAttribute('aria-pressed', SCENE_CFG.blur ? 'true' : 'false');
  }
  function updateToolbar() {
    syncAvatarLabel();
    // Keep the main Waifu stage clean and uncluttered (all model controls live in top bar + Settings).
    if (ST.toolbar) { ST.toolbar.hidden = true; ST.toolbar.innerHTML = ''; }
    ST.onChange?.();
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
    if (lUp) { lUp.rotation.z = sign * 1.18; lUp.rotation.x = sign * 0.06; }
    if (rUp) { rUp.rotation.z = -sign * 1.18; rUp.rotation.x = sign * 0.06; }
    // the elbow bends forward with a negative turn on the left and a positive one on the right, for VRM 0.x and 1.0 alike
    // (the arm-lowering sign flips between them, the elbow one does not; using it bent VRM 0.x elbows backwards)
    if (lLo) { lLo.rotation.z = 0; lLo.rotation.y = -0.12; }
    if (rLo) { rLo.rotation.z = 0; rLo.rotation.y = 0.12; }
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
    if (ST.full) {
      // whole body, head to feet, for the see-through Waifu window
      const r = ST.stage?.getBoundingClientRect(), aspect = r && r.height ? r.width / r.height : .6, tan = Math.tan(Math.PI / 12);
      const h = (size.y || 1.6) + .3, w = Math.max(.5, size.x * .75), d = Math.max(h / 2 / tan, w / 2 / (tan * aspect)) * 1.04;
      ST.defaultCam = { pos: [0, h / 2 - .06, d], target: [0, h / 2 - .1, 0] };
    }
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
    if (ST.full && ST.vrm && ST.libs) { const r0 = ST.stage.getBoundingClientRect(), a = Math.round(r0.width / Math.max(1, r0.height) * 100); if (a !== ST.fullAspect) { ST.fullAspect = a; requestAnimationFrame(() => { try { frameAvatar(ST.vrm, ST.libs.THREE); } catch {} }); } }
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
    controls.enabled = !ST.full; // the see-through window is moved by dragging her, so no turning the camera
    resetCamera();
    resizeRenderer();
    if (!ST.ro) {
      ST.ro = new ResizeObserver(resizeRenderer);
      ST.ro.observe(ST.stage);
    }
    startLoop();
    return true;
  }

  async function captureHalfBodyBlob(vrm, THREE) {
    if (!ST.renderer || !ST.scene || !ST.camera || !ST.canvas) return null;
    try {
      vrm.update(0);
      const box = new THREE.Box3().setFromObject(vrm.scene);
      const size = new THREE.Vector3(), center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const height = Math.max(0.5, size.y || 1.6);
      // Generous headroom above ears/hair/hat (box.max.y + 8%) down to mid-thigh (box.min.y + 34%).
      const topY = box.max.y + height * 0.08;
      const bottomY = box.min.y + height * 0.34;
      const centerY = (topY + bottomY) * 0.5;
      const spanY = Math.max(0.4, topY - bottomY);
      const halfFovRad = ((ST.camera.fov || 30) * Math.PI) / 360;
      const dist = (spanY * 0.5) / Math.tan(halfFovRad) + Math.max(0.25, (size.z || 0.4) * 0.55);
      const prevPos = ST.camera.position.clone();
      const prevTarget = ST.controls?.target?.clone();
      const prevAspect = ST.camera.aspect;
      const w = 720, h = 900;
      ST.renderer.setPixelRatio(1);
      ST.renderer.setSize(w, h, false);
      ST.camera.aspect = w / h;
      ST.camera.position.set(center.x, centerY, center.z + dist);
      ST.camera.lookAt(center.x, centerY, center.z);
      ST.camera.updateProjectionMatrix();
      ST.renderer.setClearColor?.(0x000000, 0);
      vrm.update(0);
      ST.renderer.render(ST.scene, ST.camera);
      const blob = await new Promise(res => {
        try { ST.canvas.toBlob(b => res(b || null), 'image/png'); } catch { res(null); }
      });
      ST.camera.position.copy(prevPos);
      if (prevTarget && ST.controls) { ST.controls.target.copy(prevTarget); ST.controls.update(); }
      ST.camera.aspect = prevAspect;
      ST.camera.updateProjectionMatrix();
      resizeRenderer();
      return blob;
    } catch { return null; }
  }

  async function loadBuffer(buffer, name, ticket = ++requestId, savedPortrait = null, recordId = '') {
    if (!ST.active || ticket !== requestId) return;
    let thumbnail;
    try { thumbnail = avatarPreview(buffer); }
    catch {
      clearPreview();
      showOverlay('Could not open this file', 'Choose a complete VRM 0.x or 1.0 avatar.');
      return;
    }
    ST.record = { id: recordId || ST.activeId || '', buffer, name, portrait2d: savedPortrait || null };
    ST.thumbnail = thumbnail;
    ST.portraitBlob = savedPortrait || null;
    clearPreview();
    if (ST.portrait && ST.portraitBlob) { fallback('', true); return true; }
    if (ST.canvas && !ST.renderer) releaseScene();
    try {
      if (!await ensureScene(ticket) || ticket !== requestId) return;
    } catch {
      if (ticket === requestId) { releaseScene(); fallback(ST.portrait ? '' : gpuHelp, ST.portrait); }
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
      if (!ST.portraitBlob) {
        const cap = await captureHalfBodyBlob(vrm, THREE);
        if (cap && ticket === requestId) {
          ST.portraitBlob = cap;
          ST.record.portrait2d = cap;
          if (ST.record.id) void updateAvatarPortrait(ST.record.id, cap);
        }
      }
      if (ST.portrait) {
        releaseScene();
        fallback('', true);
        return true;
      }
      hideOverlay();
      updateToolbar();
      return true;
    } catch (e) {
      if (ticket !== requestId) return;
      disposeVRM();
      if (ST.portrait) { releaseScene(); fallback('', true); return false; }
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
      if (ticket === requestId && (loaded || ST.record?.buffer === buffer && ST.previewURL)) {
        const rec = await saveAvatar(file, buffer, ST.portraitBlob); void cloudPush(rec);
        if (ST.record) ST.record.id = rec.id;
        syncAvatarLabel();
        ST.onChange?.();
      }
    } catch {
      if (ticket === requestId) showOverlay('Could not read the file', 'Choose a local .vrm file and try again.');
    }
  }

  /* ---------- Animation loop (breathing, sway, blinking, look, lip-sync) ---------- */
  function setExpr(em, name, val) {
    try { em.setValue(name, Math.max(0, Math.min(1, val))); } catch {}
  }

  /* ---------- Body life: weight shift, relaxed arms, small idle moves and hand gestures while talking ---------- */
  const IDLE_MOVES = ['look', 'tilt', 'hip', 'stretch', 'look', 'tilt', 'sway']; // 'hair' left out: the forearm got stuck across the chest on models with big sleeves
  const TALK_MOVES = ['explain', 'still', 'open', 'still', 'explain', 'tilt', 'still', 'point']; // 'still' = no hand move (owner saw a companion that waved its arms all the time and found it odd)
  const ramp = (g, now) => { const a = (now - g.at) / 1000; return a < 0 || a > g.dur ? 0 : Math.min(1, a / .45, (g.dur - a) / .55); };
  const smooth = x => x * x * (3 - 2 * x);
  // Shoulder drop, forward rotation, elbow bend and wrist rotation per side.
  const positions = [
    [[1.18,.06,.12,0], [1.18,.06,.12,0]],
    [[1.2,.1,.32,0], [.65,.98,.67,0]],
    [[.9,.65,1.22,-.6], [.9,.65,1.22,-.6]],
    [[-.7,.1,.82,0], [-.7,.1,.82,0]]
  ];
  function setPosition(value) {
    const index = Number(value);
    if (!Number.isInteger(index) || !positions[index]) return;
    ST.position = index;
    ST.wave = 0;
    ST.gest = null;
    ST.nextMove = performance.now() + 2500;
  }
  function applyPosition(h, sign, dt, quiet) {
    const blend = quiet ? 1 : 1 - Math.exp(-7 * dt);
    const mix = (bone, axis, target) => {
      if (bone) bone.rotation[axis] += (target - bone.rotation[axis]) * blend;
    };
    for (const i of [0,1]) {
      const [drop,forward,bend,wrist] = positions[ST.position][i];
      const side = i ? 'right' : 'left', direction = i ? -sign : sign;
      const upper = h?.getNormalizedBoneNode?.(side+'UpperArm');
      const lower = h?.getNormalizedBoneNode?.(side+'LowerArm');
      const hand = h?.getNormalizedBoneNode?.(side+'Hand');
      mix(upper,'z',direction * drop);
      mix(upper,'x',sign * forward);
      mix(lower,'y',(i ? 1 : -1) * bend);
      mix(lower,'z',0);
      mix(hand,'x',wrist);
      mix(hand,'z',direction * .05);
    }
  }
  function bodyLife(dt, h, s, breath, speaking, listening, thinking) {
    const B = n => h?.getNormalizedBoneNode?.(n), now = performance.now(), t = ST.t;
    const hips = B('hips'), spine = B('spine'), lUp = B('leftUpperArm'), rUp = B('rightUpperArm'), lLo = B('leftLowerArm'), rLo = B('rightLowerArm'), lHand = B('leftHand'), rHand = B('rightHand');
    // pick the next move: often while talking, now and then while idle
    // walking: ST.walkDir is -1 (to her right on screen... left), 0 (stand) or 1; ST.walkW fades the walk in and out
    const wDir = ST.walkDir || 0; ST.walkW = (ST.walkW || 0) + ((wDir ? 1 : 0) - (ST.walkW || 0)) * Math.min(1, dt * 5); const W = ST.walkW > .01 ? ST.walkW : 0;
    if (W) { ST.walkPh = (ST.walkPh || 0) + dt * Math.PI * 2 * .95; /* about two steps a second, like an easy stroll */ ST.gest = null; ST.nextMove = now + 2500; }
    const G = ST.gest;
    if (!ST.position && !W && (!G || now - G.at > G.dur * 1000)) {
      ST.nextMove ??= now + 2500;
      if (speaking && (!G || !G.talk)) ST.nextMove = Math.min(ST.nextMove, now + 300);
      if (now >= ST.nextMove && !ST.wave) {
        const talk = speaking && !thinking, list = talk ? TALK_MOVES : IDLE_MOVES;
        let kind = list[Math.floor(Math.random() * list.length)];
        if (kind === ST.lastMove) kind = list[(list.indexOf(kind) + 1) % list.length];
        ST.lastMove = kind;
        ST.gest = { kind, talk, at: now, dur: talk ? 1.6 + Math.random() * 1.2 : 2.4 + Math.random() * 1.6, side: Math.random() < .5 ? 1 : -1 };
        ST.nextMove = now + (talk ? 3200 + Math.random() * 2800 : 5000 + Math.random() * 7000);
      } else if (G && !speaking && G.talk) ST.gest = null;
    }
    const g = ST.gest, e = g ? smooth(ramp(g, now)) : 0, k = g?.kind, lvl = ST.audioLevel || 0;
    // weight shift from foot to foot, a slow rock of the hips
    const shift = Math.sin(t * .55), rock = Math.sin(t * .55 + .8);
    if (hips) { hips.rotation.z = shift * .05 + (k === 'sway' ? Math.sin(t * 1.6) * .05 * e : 0); hips.rotation.y = rock * .04; hips.position.x = (ST.hipX0 ??= hips.position.x) + shift * .016; }
    if (spine) { spine.rotation.z = -shift * .055; spine.rotation.y = -rock * .03 + (k === 'look' ? g.side * .12 * e : 0); spine.rotation.x += (k === 'stretch' ? -.12 * e : 0) + (speaking ? lvl * .03 : 0); }
    // arms: relaxed, a little forward, elbows soft, swinging with the weight shift
    const AZ = ST.armTune ?? 1.4; // arms close to the body, not held out
    let lz = AZ + breath * .02 + shift * .03, rz = AZ + breath * .02 - shift * .03, lx = .14 + rock * .03, rx = .14 - rock * .03, lb = .38, rb = .38, lt = 0, rt = 0;
    if (k === 'hair') { rz -= 1.55 * e; rx += .55 * e; rb += 1.75 * e; rt = .4 * e; }
    if (k === 'hip') { lz -= .35 * e; lx -= .35 * e; lb += 1.25 * e; }
    if (k === 'stretch') { lz -= 1.9 * e; rz -= 1.9 * e; lb += .5 * e; rb += .5 * e; }
    if (k === 'explain') { const m = e * (.5 + lvl * .4); (g.side > 0 ? (rz -= .35 * m, rx += .65 * m, rb += 1.2 * m + Math.sin(t * 5) * .15 * m) : (lz -= .35 * m, lx += .65 * m, lb += 1.2 * m + Math.sin(t * 5) * .15 * m)); }
    if (k === 'open') { const m = e * (.55 + lvl * .3); lz -= .3 * m; rz -= .3 * m; lx += .55 * m; rx += .55 * m; lb += .9 * m; rb += .9 * m; lt = -.6 * m; rt = -.6 * m; }
    if (k === 'point') { rz -= .55 * e; rx += .9 * e; rb += .35 * e; }
    if (k === 'heart') { lx += .55 * e; rx += .55 * e; lb += 1.35 * e; rb += 1.35 * e; lz -= .2 * e; rz -= .2 * e; }
    if (k === 'dance') { const b = Math.sin(t * 7); lz -= (.5 + b * .3) * e; rz -= (.5 - b * .3) * e; lx += (.5 + b * .15) * e; rx += (.5 - b * .15) * e; lb += 1.4 * e; rb += 1.4 * e; if (hips) { hips.rotation.z += b * .12 * e; hips.position.y = (ST.hipY0 ??= hips.position.y) - Math.abs(Math.sin(t * 7)) * .03 * e; } if (spine) spine.rotation.z -= b * .1 * e; }
    if (k === 'bow' && spine) { spine.rotation.x += .55 * e; lx += .3 * e; rx += .3 * e; lb += .6 * e; rb += .6 * e; }
    if (thinking) { rx += .35; rb += 1.05; rz -= .12; } // a hand lifted a little, not across the chest
    // walk cycle: legs step, knees bend, arms swing against the legs, body bobs and faces where she is going
    const lUL = B('leftUpperLeg'), rUL = B('rightUpperLeg'), lLL = B('leftLowerLeg'), rLL = B('rightLowerLeg'), ph = ST.walkPh || 0, sw = Math.sin(ph), T = ST.legTune || 1;
    // thighs swing forward and back; the knee bends while the leg swings through and stays soft when it carries her weight
    if (lUL) lUL.rotation.x = -sw * .36 * W * T; if (rUL) rUL.rotation.x = sw * .36 * W * T;
    const knee = p => (Math.max(0, Math.sin(p)) ** 1.5 * .7 + .08) * W * T;
    if (lLL) lLL.rotation.x = knee(ph + 1.3); if (rLL) rLL.rotation.x = knee(ph + 1.3 + Math.PI);
    // standing: weight on one leg, the other knee relaxed (switches slowly with the hip sway), feet a little apart
    const I = 1 - W, lRel = Math.max(0, -shift) * I, rRel = Math.max(0, shift) * I, LO = (ST.legOut ?? .06) * s * I;
    if (lUL) { lUL.rotation.x -= .14 * lRel + .04 * I; lUL.rotation.z = -LO; } if (rUL) { rUL.rotation.x -= .14 * rRel + .04 * I; rUL.rotation.z = LO; }
    if (lLL) lLL.rotation.x += .34 * lRel + .09 * I; if (rLL) rLL.rotation.x += .34 * rRel + .09 * I; // soft knees, never locked straight (v781)
    const lFt = B('leftFoot'), rFt = B('rightFoot'); if (lFt) { lFt.rotation.x = -(lLL?.rotation.x || 0) * .45; lFt.rotation.z = LO; } if (rFt) { rFt.rotation.x = -(rLL?.rotation.x || 0) * .45; rFt.rotation.z = -LO; }
    // VRM 0.x bones face the other way (armSign 1): turns about x and z come out mirrored, so knees bent forward. Flip them (v777)
    if (ST.armSign === 1) for (const b of [lUL, rUL, lLL, rLL, lFt, rFt]) if (b) { b.rotation.x = -b.rotation.x; b.rotation.z = -b.rotation.z; }
    // arms swing gently against the legs with the elbows a bit bent; hips and chest twist against each other and lean slightly forward
    lx += sw * .26 * W; rx -= sw * .26 * W; lz -= .05 * W; rz -= .05 * W; lb += .2 * W; rb += .2 * W;
    if (W && hips) { hips.rotation.y += sw * .07 * W; hips.rotation.z += Math.cos(ph) * .03 * W; }
    if (W && spine) { spine.rotation.y -= sw * .09 * W; spine.rotation.x += .05 * W; }
    if (hips && W) hips.position.y = (ST.hipY0 ??= hips.position.y) + (Math.abs(Math.cos(ph)) - .6) * .018 * W; else if (hips && ST.hipY0 != null) hips.position.y = ST.hipY0;
    if (ST.vrm?.scene) { const sc = ST.vrm.scene; ST.yaw0 ??= sc.rotation.y; if (ST.spin > 0) { ST.spin = Math.max(0, ST.spin - dt / 1.4); sc.rotation.y = ST.yaw0 + (1 - ST.spin) * Math.PI * 2; } else { const want = ST.yaw0 + (wDir ? wDir * 1.05 : 0); sc.rotation.y += (want - sc.rotation.y) * Math.min(1, dt * 3.5); } }
    if (ST.position && !W) applyPosition(h,s,dt,false);
    else {
      const blend = Math.min(1, dt * 7), mix = (b, ax, v) => { if (b) b.rotation[ax] += (v - b.rotation[ax]) * blend; };
      mix(lUp, 'z', s * lz); mix(rUp, 'z', -s * rz); mix(lUp, 'x', s * lx); mix(rUp, 'x', s * rx);
      // elbows bend forward and arms swing forward (signs follow the model's facing, ST.armSign)
      mix(lLo, 'y', -lb); mix(rLo, 'y', rb); mix(lLo, 'z', 0); mix(rLo, 'z', 0);
      mix(lHand, 'x', lt); mix(rHand, 'x', rt); mix(lHand, 'z', s * (.08 + Math.sin(t * .9) * .04)); mix(rHand, 'z', -s * (.08 + Math.sin(t * .9 + 1) * .04));
    }
    // head: nods with the voice, glances and tilts when idle
    let hx = speaking ? -lvl * .09 : 0, hy = 0, hz = 0;
    if (k === 'look') hy += g.side * .35 * e;
    if (k === 'tilt') { hz += g.side * .14 * e; hx += .04 * e; }
    if (k === 'hair') { hz -= .1 * e; hy -= .08 * e; }
    if (k === 'stretch') hx -= .15 * e;
    if (k === 'point' || k === 'explain') hy += (g.side > 0 ? -.06 : .06) * e;
    if (listening) hx += Math.max(0, Math.sin(t * 2.2)) * .05;
    if (k === 'nod') hx += Math.max(0, Math.sin(t * 9)) * .16 * e;
    if (k === 'shake') hy += Math.sin(t * 10) * .28 * e;
    if (k === 'dance') hz += Math.sin(t * 7) * .1 * e;
    if (k === 'bow') hx += .25 * e;
    // idle: small glances now and then, so she looks alive without moving her arms
    if (!speaking && !k) { if (!ST.glance || now > ST.glance.until) ST.glance = { x: (Math.random() - .5) * .22, y: (Math.random() - .5) * .08, until: now + 1800 + Math.random() * 3500 }; hy += ST.glance.x * .5; hx += ST.glance.y * .5; }
    return { hx, hy, hz };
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
    const life = quiet ? { hx: 0, hy: 0, hz: 0 } : bodyLife(dt, h, s, breath, speaking, listening, thinking);
    if (quiet) applyPosition(h,s,dt,true);

    /* where she looks: the mouse while it moves; back at you (the camera) when it rests or she talks; the chat box while you type */
    const nowMs = performance.now(), rest = nowMs - (ST.movedAt || 0) > 3500, typing = nowMs - (ST.typedAt || 0) < 1500;
    const wantX = typing ? (ST.typeX ?? .6) : rest || speaking ? 0 : ST.lookX, wantY = typing ? .35 : rest || speaking ? 0 : ST.lookY;
    ST.eyeX = (ST.eyeX || 0) + (wantX - (ST.eyeX || 0)) * Math.min(1, dt * 6); ST.eyeY = (ST.eyeY || 0) + (wantY - (ST.eyeY || 0)) * Math.min(1, dt * 6);
    ST.nod = Math.max(0, (ST.nod || 0) - dt * 2.2); ST.tilt = Math.max(0, (ST.tilt || 0) - dt * .45);
    const nod = quiet ? 0 : Math.sin(Math.min(1, ST.nod) * Math.PI) * .09, tilt = quiet ? 0 : Math.sin(Math.min(1, ST.tilt) * Math.PI) * .13;
    const targetHeadY = (thinking ? 0.14 : ST.eyeX * 0.3) + (speaking && !quiet ? Math.sin(t * 2.6) * 0.04 : sway * 0.03) + life.hy;
    const targetHeadX = nod + (thinking ? -0.08 : listening ? 0.05 : -ST.eyeY * 0.14) + (speaking && !quiet ? Math.sin(t * 3.8) * 0.03 : breath * 0.015) + life.hx;
    const targetHeadZ = tilt + (listening ? 0.07 : thinking ? -0.05 : sway * 0.025) + life.hz;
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
          const fed = now - ST.levelAt < 160;
          const v = fed && ST.audioShape ? ST.audioShape : seq[idx];
          const env = fed ? Math.min(1, ST.audioLevel * 1.05) : Math.max(0.18, 0.52 + 0.35 * Math.sin(elapsed * cps * Math.PI) + ST.wordBump * 0.25 + ST.audioLevel * 0.35);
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

      // Feelings: a face that fades in, holds, then fades out (happy, sad, surprised; a wave smiles too)
      const F = ST.feel, face = { happy: 0, sad: 0, surprised: 0, relaxed: 0 };
      if (F) {
        const age = (now - F.at) / 1000, w = age < .3 ? age / .3 : age > F.hold ? 1 - (age - F.hold) / .7 : 1;
        if (w <= 0 && age > F.hold) ST.feel = null; else face[F.face] = Math.max(0, w) * F.amount;
      } else if (!thinking && !listening) face.relaxed = .18; // a soft resting smile
      ST.face ??= { happy: 0, sad: 0, surprised: 0, relaxed: 0 };
      for (const k of Object.keys(face)) { ST.face[k] += (face[k] - ST.face[k]) * Math.min(1, dt * 8); setExpr(em, k, ST.face[k]); }
      if (ST.face.happy > .4) setExpr(em, 'blink', 0); // most models already close the eyes when smiling
    }
    // Wave hello with the right arm
    if (ST.wave > 0 && !quiet) {
      ST.wave = Math.max(0, ST.wave - dt);
      const rLow = h?.getNormalizedBoneNode?.('rightLowerArm'), up = Math.min(1, ST.wave / .3, (1.8 - ST.wave) / .3 + 1);
      if (rUp) rUp.rotation.z = -s * 1.18 + (s * 1.25 - -s * 1.18) * Math.max(0, Math.min(1, up));
      if (rLow) rLow.rotation.z = up > .5 ? s * (.35 + .35 * Math.sin(t * 11)) : 0;
    }
    // Eyes follow the mouse
    try { if (vrm.lookAt) { vrm.lookAt.autoUpdate = false; vrm.lookAt.yaw = (ST.eyeX ?? ST.lookX) * 24; vrm.lookAt.pitch = -(ST.eyeY ?? ST.lookY) * 15; vrm.lookAt.update?.(dt); } } catch {}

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
    ST.full = !!opts.full;
    ST.onNotice = opts.onNotice || null;
    ST.onChange = opts.onChange || null;

    const stage = ST.stage = document.createElement('div');
    stage.className = 'noe-vrm-stage';
    stage.setAttribute('aria-label', ST.portrait ? '2D Waifu portrait' : '3D Waifu avatar stage');
    const bgEl = ST.bgEl = document.createElement('div');
    bgEl.className = 'noe-vrm-bg';
    bgEl.setAttribute('aria-hidden', 'true');
    const overlay = ST.overlay = document.createElement('div');
    overlay.className = 'noe-vrm-over';
    const toolbar = ST.toolbar = document.createElement('div');
    toolbar.className = 'noe-vrm-tools';
    toolbar.hidden = true;
    const input = ST.fileInput = document.createElement('input');
    input.type = 'file'; input.accept = '.vrm,model/gltf-binary'; input.hidden = true; input.multiple = true;
    const folder = ST.folderInput = document.createElement('input');
    folder.type = 'file'; folder.hidden = true; folder.webkitdirectory = true; folder.multiple = true;
    folder.addEventListener('change', () => { void addMany(folder.files); folder.value = ''; });
    stage.append(bgEl, overlay, toolbar, input, folder);
    paintBackdrop();

    const words = host.querySelector('.noe-words');
    if (words) words.before(stage); else host.append(stage);

    /* tap her and she reacts: head pat, cheek, hand, body. A drag still turns the camera */
    stage.addEventListener('pointerdown', e => { if (e.target === ST.canvas) ST.tap = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    stage.addEventListener('pointerup', e => {
      const t = ST.tap; ST.tap = null;
      if (!t || e.target !== ST.canvas || performance.now() - t.t > 450 || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 8) return;
      touch(e.clientX, e.clientY);
    });
    stage.addEventListener('click', e => {
      const b = e.target.closest('[data-vrm]');
      if (!b) return;
      e.stopPropagation();
      const act = b.dataset.vrm;
      if (act === 'pick') input.click();
      else if (act === 'blur') setScene({ blur: !SCENE_CFG.blur });
      else if (act === 'retry' && ST.record) void loadBuffer(ST.record.buffer, ST.record.name);
      else if (act === 'reset') resetCamera();
      else if (act === 'remove') {
        void removeAvatar(ST.activeId);
      }
    });
    stage.addEventListener('change', e => {
      if (e.target.matches('[data-vrm-bg]')) {
        e.stopPropagation();
        setScene({ bg: e.target.value });
      }
    });
    input.addEventListener('change', () => {
      const fs = [...(input.files || [])];
      input.value = '';
      if (fs.length) void addMany(fs);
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

    if (!ST.follow) {
      ST.follow = e => {
        const r = ST.stage?.getBoundingClientRect(); if (!r || !r.width) return;
        ST.lookX = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (innerWidth / 2)));
        ST.lookY = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * .25)) / (innerHeight / 2)));
        ST.movedAt = performance.now();
      };
      addEventListener('pointermove', ST.follow, { passive: true });
      /* typing to Revi: she glances at the chat box */
      addEventListener('keydown', e => { const box = e.target?.closest?.('#askin,.noe-input,textarea,input'); if (!box) return; const r = ST.stage?.getBoundingClientRect(), b = box.getBoundingClientRect(); if (!r?.width) return; ST.typeX = Math.max(-1, Math.min(1, (b.left + b.width / 2 - (r.left + r.width / 2)) / (innerWidth / 2))); ST.typedAt = performance.now(); }, true);
    }
    const ticket = ++requestId;
    const saved = await loadSavedAvatar();
    if (!ST.active || ST.stage !== stage || ticket !== requestId) return;
    if (saved?.buffer) {
      await loadBuffer(saved.buffer, saved.name, ticket, saved.portraitVer === PORTRAIT_VER ? saved.portrait2d : null, saved.id);
    } else {
      showOverlay(ST.portrait ? '2D Waifu portrait' : 'Waifu (.vrm)', 'Drop or pick a .vrm avatar file to load your character locally.', true);
    }
  }

  async function selectAvatar(id) {
    const saved = await loadSavedAvatar(id);
    if (!saved?.buffer) return false;
    if (ST.active) await loadBuffer(saved.buffer, saved.name, ++requestId, saved.portraitVer === PORTRAIT_VER ? saved.portrait2d : null, saved.id);
    ST.onChange?.();
    return true;
  }

  async function cycleAvatar() {
    const all = await listAvatars();
    ST.avatars = all;
    if (all.length < 2) {
      ST.fileInput?.click();
      return { swapped: false, count: all.length };
    }
    const idx = all.findIndex(x => x.id === (ST.activeId || getActiveId()));
    const next = all[(idx + 1) % all.length];
    await selectAvatar(next.id);
    return { swapped: true, id: next.id, name: next.name, count: all.length };
  }

  async function removeAvatar(id) {
    const rest = await removeSavedAvatar(id);
    if (!ST.active) { ST.onChange?.(); return rest; }
    requestId++;
    ST.record = ST.thumbnail = ST.portraitBlob = null;
    clearPreview();
    releaseScene();
    disposeVRM();
    if (rest.length) {
      const next = rest[0];
      await loadBuffer(next.buffer, next.name, ++requestId, next.portrait2d || null, next.id);
    } else {
      showOverlay(ST.portrait ? '2D Waifu portrait' : 'Waifu (.vrm)', 'Drop or pick a .vrm avatar file to load your character locally.', true);
    }
    ST.onChange?.();
    return rest;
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
    ST.stage = ST.bgEl = ST.overlay = ST.toolbar = ST.fileInput = ST.host = null;
    ST.position = 0; ST.speech = null; ST.audioLevel = 0; ST.feel = null; ST.wave = 0;
    if (ST.follow) { removeEventListener('pointermove', ST.follow); ST.follow = null; }
  }

  async function ensurePortrait2d(preferredId) {
    const saved = await loadSavedAvatar(preferredId);
    if (!saved?.buffer) return null;
    if (saved.portrait2d && saved.portraitVer === PORTRAIT_VER) return saved.portrait2d;
    try {
      const libs = ST.libs || (ST.libs = await loadLibs());
      const { THREE, GLTFLoader, VRMLoaderPlugin, VRMUtils } = libs;
      const canvas = document.createElement('canvas');
      const gl = makeContext(canvas);
      if (!gl) return saved.portrait2d || null;
      const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setClearColor(0x000000, 0);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, 720 / 900, 0.1, 30);
      const hemi = new THREE.HemisphereLight(0xf6f7ff, 0x262a44, 1.35);
      const key = new THREE.DirectionalLight(0xfff5ec, 1.25); key.position.set(1.4, 2.4, 2.2);
      const rim = new THREE.DirectionalLight(0x9bd7ff, 0.55); rim.position.set(-1.6, 1.8, -1.8);
      scene.add(hemi, key, rim);
      const url = URL.createObjectURL(new Blob([saved.buffer], { type: 'application/octet-stream' }));
      let blob = null;
      try {
        const loader = new GLTFLoader();
        loader.register(parser => new VRMLoaderPlugin(parser));
        const gltf = await loader.loadAsync(url);
        const vrm = gltf.userData?.vrm;
        if (vrm) {
          try { VRMUtils.rotateVRM0?.(vrm); } catch {}
          vrm.scene.traverse(obj => { if (obj.isMesh) obj.frustumCulled = false; });
          scene.add(vrm.scene);
          poseRelaxed(vrm);
          vrm.update(0);
          const box = new THREE.Box3().setFromObject(vrm.scene);
          if (Number.isFinite(box.min.y)) vrm.scene.position.y -= box.min.y;
          vrm.update(0);
          const b2 = new THREE.Box3().setFromObject(vrm.scene);
          const size = new THREE.Vector3(), center = new THREE.Vector3();
          b2.getSize(size); b2.getCenter(center);
          const height = Math.max(0.5, size.y || 1.6);
          const topY = b2.max.y + height * 0.08, bottomY = b2.min.y + height * 0.34;
          const centerY = (topY + bottomY) * 0.5, spanY = Math.max(0.4, topY - bottomY);
          const dist = (spanY * 0.5) / Math.tan((30 * Math.PI) / 360) + Math.max(0.25, (size.z || 0.4) * 0.55);
          renderer.setPixelRatio(1); renderer.setSize(720, 900, false);
          camera.position.set(center.x, centerY, center.z + dist);
          camera.lookAt(center.x, centerY, center.z);
          camera.updateProjectionMatrix();
          renderer.render(scene, camera);
          blob = await new Promise(res => { try { canvas.toBlob(b => res(b || null), 'image/png'); } catch { res(null); } });
          if (blob) await updateAvatarPortrait(saved.id, blob);
          try { VRMUtils.deepDispose?.(vrm.scene); } catch {}
        }
      } finally {
        URL.revokeObjectURL(url);
        try { renderer.dispose(); } catch {}
        try { gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch {}
      }
      return blob || saved.portrait2d || null;
    } catch { return saved.portrait2d || null; }
  }

  /* is the pointer on her body (not the empty see-through space)? */
  let ray = null;
  function hit(x, y) {
    if (!ST.vrm || !ST.camera || !ST.canvas || !ST.libs) return false;
    const r = ST.canvas.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return false;
    const { THREE } = ST.libs;
    ray = ray || new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1), ST.camera);
    return ray.intersectObject(ST.vrm.scene, true).length > 0;
  }
  /* which part of her was tapped: the nearest bone to the point the tap hit */
  const TOUCH = {
    head: [['happy', 'Ehehe~ head pats!'], ['relaxed', 'Mm… that feels nice.'], ['happy', 'Hehe, thank you~']],
    face: [['surprised', 'Eh? Is something on my face?'], ['happy', 'Hey, that’s my cheek!'], ['surprised', 'Boop!']],
    hand: [['happy', 'Hi there!'], ['happy', 'High five!'], ['happy', 'Hehe, hello~']],
    body: [['surprised', 'Hey! That tickles!'], ['surprised', 'Hm? Need something?'], ['happy', 'Hehe, I’m here.']],
    legs: [['surprised', 'Eep! Up here, please.'], ['surprised', 'Hm? I’m up here~']]
  };
  function touch(x, y) {
    if (!ST.vrm || !ST.camera || !ST.canvas || !ST.libs || ST.portrait) return;
    const r = ST.canvas.getBoundingClientRect(), { THREE } = ST.libs;
    ray = ray || new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1), ST.camera);
    const got = ray.intersectObject(ST.vrm.scene, true)[0]; if (!got) return;
    const h = ST.vrm.humanoid, pos = new THREE.Vector3(), bone = n => { const b = h?.getRawBoneNode?.(n) || h?.getBoneNode?.(n); return b ? b.getWorldPosition(pos.clone()) : null; };
    const parts = { head: ['head'], hand: ['leftHand', 'rightHand', 'leftLowerArm', 'rightLowerArm'], body: ['chest', 'upperChest', 'spine', 'hips'], legs: ['leftUpperLeg', 'rightUpperLeg', 'leftLowerLeg', 'rightLowerLeg'] };
    let part = 'body', best = Infinity;
    for (const [k, names] of Object.entries(parts)) for (const n of names) { const b = bone(n); if (b) { const d = b.distanceTo(got.point); if (d < best) { best = d; part = k; } } }
    const head = bone('head');
    if (part === 'head' && head && got.point.y < head.y + .11) part = 'face'; // the head bone sits at the bottom of the head: low taps are her face, high ones a head pat
    const pick = TOUCH[part], i = (ST.touchN = (ST.touchN || 0) + 1) % pick.length, [face, line] = pick[i];
    ST.feel = { face, amount: .9, hold: 1.8, at: performance.now() };
    if (part === 'head') ST.nod = 1; else ST.tilt = 1;
    if (part === 'hand' && !ST.position) ST.wave = 1.8;
    bubble(line, x - r.left, y - r.top);
    try { window.dispatchEvent(new CustomEvent('revi-touch', { detail: { part, line } })); } catch {}
  }
  function bubble(text, x, y) {
    const stage = ST.stage; if (!stage) return;
    stage.querySelector('.noe-vrm-say')?.remove();
    const b = document.createElement('div'); b.className = 'noe-vrm-say'; b.textContent = text;
    b.style.left = Math.max(70, Math.min(stage.clientWidth - 70, x)) + 'px'; b.style.top = Math.max(40, y - 18) + 'px';
    stage.append(b); setTimeout(() => b.remove(), 2200);
  }
  const api = {
    on,
    hit,
    touch,
    walk: d => { ST.walkDir = d > 0 ? 1 : d < 0 ? -1 : 0; },
    off,
    loadFile,
    pick: () => ST.fileInput?.click(),
    pickFolder: () => ST.folderInput?.click(),
    cloudAvatars: () => (ST.cloudList || []).filter(x => !(ST.avatars || []).some(a => a.id === x.id)),
    useCloud: async id => { const got = await cloudGet(id); if (got) { ST.avatars = await listAvatars(); await api.selectAvatar(got.id); } },
    mode: m => { ST.mode = m || 'idle'; if (ST.mode !== 'speak') ST.speech = null; },
    look: (x, y) => { ST.lookX = Math.max(-1, Math.min(1, x || 0)); ST.lookY = Math.max(-1, Math.min(1, y || 0)); ST.movedAt = performance.now(); },
    say: (text, rate = 1, duration = 0) => {
      const est = duration || Math.max(0.6, String(text || '').length / (14 * Math.max(0.6, rate)));
      ST.speech = { vowels: extractVowels(text), rate: rate || 1, duration: est, at: performance.now() };
      ST.wordBump = 0.9;
      /* each sentence brings its own feeling: a small nod to start, a head tilt for a question, a face for the mood */
      const line = String(text || '').trim(), m = moodOf(line);
      ST.nod = 1; if (/[?？]\s*$/.test(line)) ST.tilt = 1;
      if (m) api.feel(m);
    },
    word: () => { ST.wordBump = 1; },
    level: (amp, shape) => { ST.audioLevel = Math.max(0, Math.min(1, amp || 0)); ST.levelAt = amp ? performance.now() : 0; ST.audioShape = shape || null; },
    /* a feeling from a reply: happy, sad, surprised, or wave (waves and smiles) */
    /* a move asked for in the chat ("wave", "nod", "dance"...). Returns false when this model cannot do it */
    act: name => {
      if (!ST.vrm || ST.position) return false;
      const now = performance.now(), body = { nod: 1.6, shake: 1.6, dance: 4.5, bow: 2.2, stretch: 2.6, heart: 2.6, point: 2.2, look: 2.4, tilt: 2.2 };
      if (name === 'wave') { ST.wave = 1.8; ST.feel = { face: 'happy', amount: .85, hold: 2, at: now }; return true; }
      if (name === 'spin') { ST.spin = 1; return true; }
      if (['happy', 'sad', 'surprised'].includes(name)) { ST.feel = { face: name, amount: name === 'happy' ? .85 : .7, hold: 2.4, at: now }; return true; }
      if (!body[name]) return false;
      ST.gest = { kind: name, talk: false, at: now, dur: body[name], side: 1, asked: 1 }; ST.nextMove = now + body[name] * 1000 + 1500;
      if (name === 'dance') ST.feel = { face: 'happy', amount: .8, hold: 4, at: now };
      return true;
    },
    feel: mood => {
      const face = { happy: 'happy', sad: 'sad', surprised: 'surprised', wave: 'happy' }[mood];
      if (!face) return;
      ST.feel = { face, amount: face === 'happy' ? .85 : .7, hold: mood === 'sad' ? 2.6 : 2, at: performance.now() };
      if (!ST.position && mood === 'wave') ST.wave = 1.8;
    },
    hush: () => { ST.speech = null; ST.audioLevel = 0; ST.wordBump = 0; },
    place: (_, opts = {}) => { if (typeof opts.talk === 'number') ST.audioLevel = opts.talk; },
    hasAvatar: () => !!ST.vrm || (ST.portrait && !!ST.record),
    avatarLabel,
    avatarName: () => ST.record?.name || ST.avatarName || '',
    avatarId: () => ST.activeId || getActiveId(),
    listAvatars: () => (ST.avatars || []).map(x => ({ id: x.id, name: x.name, active: x.id === ST.activeId })),
    refreshAvatars: listAvatars,
    selectAvatar,
    cycleAvatar,
    removeAvatar,
    resetCamera,
    ensurePortrait2d,
    setPosition, getPosition: () => ST.position,
    getScene: () => ({ ...SCENE_CFG }),
    setScene
  };
  /* the feeling of one sentence (null = keep the resting face) */
  function moodOf(t) {
    const s = String(t || '').toLowerCase();
    if (/\b(sorry|unfortunately|sadly|i (can't|cannot|couldn't)|that's (hard|tough)|oh no|miss you)\b|[😢😞😔]|ごめん|すみません|残念|できません|悲し|寂し/.test(s)) return 'sad';
    if (/\b(wow|whoa|no way|really\?|did you know|fun fact|surprisingly|believe it or not)\b|[😮😲]|えっ|わあ|まさか|本当に[？?]|驚/.test(s)) return 'surprised';
    if (/[!！♪]|\b(hi|hello|hey|great|awesome|nice|well done|congrat\w*|yay|haha|lol|love|amazing|perfect|good job|glad|happy|you got (it|this))\b|[😊😄🎉]|すごい|よかった|嬉し|うれし|おめでとう|頑張|がんば|素敵|楽し|こんにちは|おかえり|ありがとう|ふふ/.test(s)) return 'happy';
    return null;
  }
  api.moodOf = moodOf;
  root.reviVrm = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
