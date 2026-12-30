/* Real 3D (Weather page, third tab): Singapore built from real data, with disasters you place by tapping.
   - Photo-real city: Google Photorealistic 3D Tiles streamed through the user's own free Cesium ion key
     (kept on this device only, key rq-cesium-key). Drawn by 3d-tiles-renderer (MIT).
   - Without a key: real building outlines and heights from OpenStreetMap (Overpass API) on Esri satellite ground.
   - Disasters: pick one, tap the city. Meteor, Tornado, Flood, Lightning, Earthquake, Tsunami. All pretend, all on screen only.
   window.sgRealMount(host, { bridge }) -> { unmount } */
(() => {
  'use strict';
  const THREE_URL = 'https://esm.sh/three@0.170.0';
  const TILES_URL = 'https://esm.sh/3d-tiles-renderer@0.5.5';
  const DEPS = '?deps=three@0.170.0';
  const KEY = 'rq-cesium-key';
  const PHONE = innerWidth < 700 || matchMedia('(pointer:coarse)').matches;
  const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const PLACES = [
    ['Marina Bay', 1.2834, 103.8607], ['Gardens by the Bay', 1.2816, 103.8636], ['Orchard Road', 1.3040, 103.8318],
    ['Chinatown', 1.2833, 103.8443], ['Sentosa', 1.2494, 103.8303], ['Jewel Changi', 1.3602, 103.9898],
    ['Jurong Lake', 1.3372, 103.7270], ['Punggol', 1.4043, 103.9024]
  ];
  const DISASTERS = [['meteor', 'Meteor'], ['tornado', 'Tornado'], ['flood', 'Flood'], ['lightning', 'Lightning'], ['quake', 'Earthquake'], ['tsunami', 'Tsunami']];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const getKey = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };

  function css() {
    if (document.getElementById('sgr-css')) return;
    const s = document.createElement('style'); s.id = 'sgr-css';
    s.textContent = `.sgr{position:relative}.sgr-stage{position:relative;height:min(72vh,760px);border-radius:18px;overflow:hidden;background:#0b1220;touch-action:none}
.sgr-stage canvas{display:block;width:100%;height:100%}
.sgr-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px}.sgr-bar b{font-size:13px;opacity:.8;margin-right:2px}
.sgr-chip{min-height:38px;padding:0 14px;border-radius:999px;border:1px solid var(--line,#8884);background:var(--card,rgba(127,127,127,.08));color:inherit;font:600 13px/1 inherit;cursor:pointer}
.sgr-chip.go.on{background:#16a34a;border-color:#16a34a;color:#fff}
.sgr-pad{position:absolute;right:12px;bottom:44px;display:none;grid-template-columns:repeat(3,56px);grid-template-rows:repeat(2,56px);gap:6px;user-select:none;-webkit-user-select:none}
.sgr-pad.on{display:grid}.sgr-pad button{border:0;border-radius:14px;background:rgba(8,12,24,.62);color:#fff;font:700 22px/1 inherit;touch-action:none;cursor:pointer}
.sgr-pad button.dn{background:rgba(37,99,235,.85)}.sgr-pad .u{grid-column:2}.sgr-pad .l{grid-column:1;grid-row:2}.sgr-pad .d{grid-column:2;grid-row:2}.sgr-pad .r{grid-column:3;grid-row:2}
.sgr-speed{position:absolute;left:12px;bottom:44px;background:rgba(8,12,24,.72);color:#fff;padding:6px 12px;border-radius:12px;font:700 15px/1.2 inherit}.sgr-speed:empty{display:none}
.sgr-chip.on{background:#dc2626;border-color:#dc2626;color:#fff}.sgr-chip.place.on{background:#2563eb;border-color:#2563eb}
.sgr-msg{position:absolute;inset:0;display:grid;place-items:center;color:#dbe6f5;font:600 14px/1.4 inherit;text-align:center;padding:20px;pointer-events:none}
.sgr-hint{position:absolute;left:50%;top:12px;transform:translateX(-50%);background:rgba(8,12,24,.72);color:#fff;padding:8px 14px;border-radius:999px;font:600 13px/1.2 inherit;pointer-events:none;max-width:90%;text-align:center}
.sgr-hint:empty{display:none}
.sgr-credit{position:absolute;right:8px;bottom:6px;color:#fff;font:11px/1.3 inherit;text-shadow:0 1px 2px #000;max-width:70%;text-align:right;pointer-events:none;opacity:.9}
.sgr-wx{position:absolute;left:10px;top:10px;background:rgba(8,12,24,.72);color:#fff;padding:7px 12px;border-radius:12px;font:600 13px/1.3 inherit;max-width:46%}.sgr-wx:empty{display:none}
.sgr-hint:empty{display:none}.drv .sgr-mode{display:none}
@media(max-width:700px){.sgr-stage{height:62svh}.sgr-credit{max-width:44%;font-size:10px;line-height:1.25}.sgr-wx{top:10px;left:10px;font-size:12px;padding:6px 10px;max-width:58%}.sgr-hint{top:auto;bottom:150px;font-size:12px;max-width:86%;white-space:normal;text-align:center}
.sgr-pad{left:10px;right:auto;bottom:12px;grid-template-columns:repeat(3,52px);grid-template-rows:repeat(2,52px)}.sgr-speed{left:auto;right:10px;top:10px;bottom:auto}}
.sgr-mode{position:absolute;left:10px;bottom:8px;background:rgba(8,12,24,.72);color:#fff;padding:6px 10px;border-radius:10px;font:600 12px/1.2 inherit}
.sgr-key{margin:12px 0 0;padding:14px;border-radius:16px;border:1px solid var(--line,#8884);background:var(--card,rgba(127,127,127,.06))}
.sgr-key h3{margin:0 0 6px;font-size:15px}.sgr-key p{margin:0 0 8px;font-size:13px;line-height:1.5}.sgr-key ol{margin:0 0 10px 18px;padding:0;font-size:13px;line-height:1.6}
.sgr-key form{display:flex;gap:8px;flex-wrap:wrap}.sgr-key input{flex:1 1 220px;min-height:40px;padding:0 12px;border-radius:10px;border:1px solid var(--line,#8886);background:transparent;color:inherit;font:inherit}
@media(max-width:700px){.sgr-stage{height:60vh;border-radius:12px}}`;
    document.head.append(s);
  }

  window.sgRealMount = (host, opts = {}) => {
    css();
    let disposed = false, raf = 0, armed = '', place = 0;
    host.innerHTML = `<div class="sgr">
      <div class="sgr-bar" role="group" aria-label="Places"><b>Go to</b>${opts.onIsland ? '<button type="button" class="sgr-chip place" data-sgr="island">Whole island</button>' : ''}${PLACES.map(([n], i) => `<button type="button" class="sgr-chip place${i === 0 ? ' on' : ''}" data-sgr="place" data-i="${i}" aria-pressed="${i === 0}">${esc(n)}</button>`).join('')}</div>
      <div class="sgr-bar" role="group" aria-label="Play"><b>Play</b><button type="button" class="sgr-chip go" data-sgr="drive" aria-pressed="false">Drive a car</button><button type="button" class="sgr-chip go" data-sgr="me" aria-pressed="false">Where am I</button></div>
      <div class="sgr-bar" role="group" aria-label="Pretend disasters"><b>Disasters</b>${DISASTERS.map(([k, n]) => `<button type="button" class="sgr-chip" data-sgr="dis" data-k="${k}" aria-pressed="false">${n}</button>`).join('')}<button type="button" class="sgr-chip" data-sgr="clear">Clear</button></div>
      <div class="sgr-stage" id="sgr-stage"><canvas id="sgr-cv" aria-label="3D view of Singapore"></canvas><div class="sgr-msg" id="sgr-msg">Loading real Singapore…</div><div class="sgr-hint" id="sgr-hint">Pick a disaster, then tap the city. Drag to turn, scroll or pinch to zoom.</div><div class="sgr-mode" id="sgr-mode"></div><div class="sgr-speed" id="sgr-speed"></div><div class="sgr-pad" id="sgr-pad" aria-label="Car controls"><button type="button" class="u" data-k="up" aria-label="Forward">▲</button><button type="button" class="l" data-k="left" aria-label="Left">◀</button><button type="button" class="d" data-k="down" aria-label="Brake or reverse">▼</button><button type="button" class="r" data-k="right" aria-label="Right">▶</button></div><div class="sgr-wx" id="sgr-wx" aria-live="polite"></div><div class="sgr-credit" id="sgr-credit"></div></div>
      <div class="sgr-key" id="sgr-key"></div></div>`;
    const $ = id => host.querySelector('#' + id);
    const stage = $('sgr-stage'), cv = $('sgr-cv');
    const hint = t => { const h = $('sgr-hint'); if (h) h.textContent = t; };
    const msg = t => { const m = $('sgr-msg'); if (m) { m.textContent = t || ''; m.hidden = !t; } };

    function keyBox() {
      const k = getKey(), box = $('sgr-key'); if (!box) return;
      box.innerHTML = k
        ? `<h3>Photo-real city is on</h3><p>Using your Cesium ion key, saved on this device only.</p><form data-sgr="keyform"><button type="button" class="sgr-chip" data-sgr="keyoff">Remove key (use map buildings)</button></form>`
        : `<h3>Want it to look like the real photos?</h3><p>Right now you see real building shapes from OpenStreetMap. For the photo-real city (like Google Earth), add a free Cesium ion key. No card needed. The key stays on this device.</p>
          <ol><li>Make a free account at <a href="https://ion.cesium.com/signup" target="_blank" rel="noopener">ion.cesium.com</a>.</li><li>Open <b>Asset Depot</b>, find <b>Google Photorealistic 3D Tiles</b> and press <b>Add to my assets</b>.</li><li>Open <b>Access Tokens</b>, copy the <b>Default</b> token and paste it here.</li></ol>
          <form data-sgr="keyform"><input id="sgr-key-in" type="password" autocomplete="off" placeholder="Paste your Cesium ion token" aria-label="Cesium ion token"><button type="submit" class="sgr-chip">Use key</button></form>`;
    }
    keyBox();

    let T, R, scene, cam, ctl, tiles = null, osm = null, ground = null, ray, clock, hemi, sun, skyT;
    let wx = null, dim = 1, rain = null, clouds = null, nextBolt = 8;
    const fx = []; let shake = 0, flash = 0, flashLight = null;

    (async () => {
      try {
        T = await import(THREE_URL);
        const [{ OrbitControls }, { mergeGeometries }] = await Promise.all([
          import(THREE_URL + '/examples/jsm/controls/OrbitControls.js'),
          import(THREE_URL + '/examples/jsm/utils/BufferGeometryUtils.js')
        ]);
        if (disposed) return;
        R = new T.WebGLRenderer({ canvas: cv, antialias: !PHONE, powerPreference: 'high-performance', logarithmicDepthBuffer: true });
        R.setPixelRatio(Math.min(devicePixelRatio || 1, PHONE ? 1.5 : 2));
        R.toneMapping = T.ACESFilmicToneMapping; R.outputColorSpace = T.SRGBColorSpace;
        scene = new T.Scene();
        cam = new T.PerspectiveCamera(55, 1, 1, 40000);
        cam.position.set(-700, 520, 900);
        ctl = new OrbitControls(cam, cv); ctl.enableDamping = true; ctl.maxPolarAngle = Math.PI * 0.48; ctl.minDistance = 60; ctl.maxDistance = 6000; ctl.target.set(0, 0, 0);
        ray = new T.Raycaster(); clock = new T.Clock();
        hemi = new T.HemisphereLight('#dfefff', '#4a5a48', 1.4); scene.add(hemi);
        sun = new T.DirectionalLight('#fff3df', 2.2); sun.position.set(-600, 900, 400); scene.add(sun);
        flashLight = new T.PointLight('#ffd7a0', 0, 3000, 1.2); scene.add(flashLight);
        const skyC = document.createElement('canvas'); skyC.width = 4; skyC.height = 256;
        const sg = skyC.getContext('2d'), gr = sg.createLinearGradient(0, 0, 0, 256);
        gr.addColorStop(0, '#3d7fd0'); gr.addColorStop(0.6, '#9cc6ec'); gr.addColorStop(1, '#e8f1f8'); sg.fillStyle = gr; sg.fillRect(0, 0, 4, 256);
        skyT = new T.CanvasTexture(skyC); skyT.colorSpace = T.SRGBColorSpace; scene.background = skyT; api.skyC = skyC;
        scene.fog = new T.Fog('#cfe2f2', 2500, 14000);
        const sea = new T.Mesh(new T.PlaneGeometry(60000, 60000), new T.MeshStandardMaterial({ color: '#2a6f9a', roughness: 0.25, metalness: 0.2 }));
        sea.rotation.x = -Math.PI / 2; sea.position.y = -2; scene.add(sea);

        const fit = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
        const ro = new ResizeObserver(fit); ro.observe(stage); fit();
        cleanup.push(() => ro.disconnect());

        Object.assign(api, { T, mergeGeometries });
        await load(0);
        weatherTick(); const wt = setInterval(weatherTick, 4000); cleanup.push(() => clearInterval(wt));
        loop();
      } catch (e) {
        msg('Real 3D could not start. Check your internet connection, then open this tab again.');
      }
    })();

    const api = {};
    const cleanup = [];

    /* ---------- photo-real tiles (Cesium ion key) ---------- */
    async function loadTiles(lat, lon) {
      const [{ TilesRenderer }, P, { DRACOLoader }] = await Promise.all([
        import(TILES_URL + DEPS), import(TILES_URL + '/plugins' + DEPS), import(THREE_URL + '/examples/jsm/loaders/DRACOLoader.js')
      ]);
      const draco = new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
      const t = new TilesRenderer();
      t.registerPlugin(new P.CesiumIonAuthPlugin({ apiToken: getKey(), assetId: '2275207', autoRefreshToken: true }));
      t.registerPlugin(new P.GLTFExtensionsPlugin({ dracoLoader: draco }));
      t.registerPlugin(new P.TileCompressionPlugin());
      t.registerPlugin(new P.TilesFadePlugin());
      t.registerPlugin(new P.ReorientationPlugin({ lat: lat * Math.PI / 180, lon: lon * Math.PI / 180, height: 0, recenter: true }));
      t.errorTarget = PHONE ? 6 : 2; t.maxDepth = Infinity; if ('lruCache' in t) { t.lruCache.minSize = 900; t.lruCache.maxSize = 2400; }
      t.setCamera(cam); t.setResolutionFromRenderer(cam, R);
      let failed = false;
      t.addEventListener('load-error', () => { if (!failed && !t.root) { failed = true; msg(''); fallbackToMap('The photo-real city did not load. Check the key and that Google Photorealistic 3D Tiles is in your Cesium ion assets. Showing map buildings.'); } });
      t.addEventListener('load-tile-set', () => msg(''));
      setTimeout(() => { if (tiles === t) msg(''); }, 9000);
      t.addEventListener('load-model', ({ scene: m }) => (msg(''), m).traverse(o => { if (o.material?.color) o.material.color.setScalar(dim); }));
      scene.add(t.group);
      return t;
    }
    async function fallbackToMap(note) {
      if (disposed) return;
      if (tiles) { scene.remove(tiles.group); tiles.dispose(); tiles = null; }
      hint(note);
      const m = $('sgr-mode'); if (m) m.textContent = 'Map buildings';
      await loadOsm(PLACES[place][1], PLACES[place][2]);
      credit();
    }

    /* ---------- OpenStreetMap buildings + satellite ground ---------- */
    const M_LAT = 110574, mLon = lat => 111320 * Math.cos(lat * Math.PI / 180);
    async function loadOsm(lat, lon) {
      const { T, mergeGeometries } = api;
      const R0 = 1100, dLat = R0 / M_LAT, dLon = R0 / mLon(lat);
      const toXZ = (la, lo) => [(lo - lon) * mLon(lat), -(la - lat) * M_LAT];
      /* ground: Esri World Imagery at zoom 16, stitched into one picture */
      const z = 16, n = 2 ** z, tx = lo => (lo + 180) / 360 * n, ty = la => { const r = la * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n; };
      const x0 = Math.floor(tx(lon - dLon)), x1 = Math.floor(tx(lon + dLon)), y0 = Math.floor(ty(lat + dLat)), y1 = Math.floor(ty(lat - dLat));
      const gc = document.createElement('canvas'); gc.width = (x1 - x0 + 1) * 256; gc.height = (y1 - y0 + 1) * 256;
      const gx = gc.getContext('2d'); gx.fillStyle = '#56654e'; gx.fillRect(0, 0, gc.width, gc.height);
      const jobs = [];
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) jobs.push(new Promise(ok => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { gx.drawImage(im, (x - x0) * 256, (y - y0) * 256); ok(); }; im.onerror = ok; im.src = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`; }));
      const q = `[out:json][timeout:25];(way["building"](${lat - dLat},${lon - dLon},${lat + dLat},${lon + dLon}););out geom;`;
      const osmP = fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(q) }).then(r => r.ok ? r.json() : null).catch(() => null);
      await Promise.all(jobs);
      if (disposed) return;
      const lon2px = lo => (tx(lo) - x0) * 256, lat2px = la => (ty(la) - y0) * 256;
      const gw = mLon(lat) * (dLon * 2), gh = M_LAT * (dLat * 2);
      const gtex = new T.CanvasTexture(gc); gtex.colorSpace = T.SRGBColorSpace; gtex.anisotropy = 8;
      /* crop the stitched tiles to the exact area */
      const u0 = lon2px(lon - dLon) / gc.width, u1 = lon2px(lon + dLon) / gc.width, v0 = 1 - lat2px(lat - dLat) / gc.height, v1 = 1 - lat2px(lat + dLat) / gc.height;
      gtex.offset.set(u0, v0); gtex.repeat.set(u1 - u0, v1 - v0);
      ground = new T.Mesh(new T.PlaneGeometry(gw, gh), new T.MeshStandardMaterial({ map: gtex, roughness: 0.95 }));
      ground.rotation.x = -Math.PI / 2; ground.position.y = 0; scene.add(ground);
      const data = await osmP;
      if (disposed) return;
      if (!data?.elements?.length) { hint('Building data is busy right now. Showing the ground only; try again in a minute.'); msg(''); return; }
      /* facade picture: rows of windows, a few lit */
      const fc = document.createElement('canvas'); fc.width = fc.height = 256; const f = fc.getContext('2d');
      f.fillStyle = '#e6e2da'; f.fillRect(0, 0, 256, 256);
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { f.fillStyle = (r * 7 + c * 3) % 5 ? '#4d6478' : '#7f9bb3'; f.fillRect(c * 32 + 5, r * 32 + 7, 22, 18); }
      /* lit windows for evening and night: warm, white or blue, at different brightness */
      const ec = document.createElement('canvas'); ec.width = ec.height = 256; const e2 = ec.getContext('2d');
      e2.fillStyle = '#000'; e2.fillRect(0, 0, 256, 256);
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const h = Math.sin(r * 91.7 + c * 37.3) * 43758.5 % 1; if (Math.abs(h) < 0.42) { const a = 0.35 + Math.abs(h); e2.fillStyle = Math.abs(h) < 0.08 ? `rgba(150,195,255,${a})` : Math.abs(h) < 0.25 ? `rgba(255,236,200,${a})` : `rgba(255,190,110,${a})`; e2.fillRect(c * 32 + 5, r * 32 + 7, 22, 18); } }
      const etex = new T.CanvasTexture(ec); etex.colorSpace = T.SRGBColorSpace; etex.wrapS = etex.wrapT = T.RepeatWrapping; etex.repeat.set(1 / 28, 1 / 28);
      const ftex = new T.CanvasTexture(fc); ftex.colorSpace = T.SRGBColorSpace; ftex.wrapS = ftex.wrapT = T.RepeatWrapping; ftex.repeat.set(1 / 28, 1 / 28);
      const geos = [], cols = [], tint = new T.Color();
      const PAL = ['#f1ede4', '#d9dde2', '#e8dccb', '#c9d3dc', '#f4f1ea', '#bfc8cf', '#dcd2c2'];
      for (const el of data.elements) {
        const g = el.geometry; if (!g || g.length < 4) continue;
        const tg = el.tags || {};
        let h = parseFloat(tg.height) || (parseFloat(tg['building:levels']) * 3.4) || (tg.building === 'house' ? 8 : 14);
        h = Math.max(4, Math.min(h, 320));
        const minH = parseFloat(tg.min_height) || 0;
        const shape = new T.Shape();
        g.forEach((p, i) => { const [x, zz] = toXZ(p.lat, p.lon); i ? shape.lineTo(x, -zz) : shape.moveTo(x, -zz); });
        let geo;
        try { geo = new T.ExtrudeGeometry(shape, { depth: h - minH, bevelEnabled: false }); } catch { continue; }
        geo.rotateX(-Math.PI / 2); geo.translate(0, minH, 0);
        tint.set(PAL[(el.id >>> 0) % PAL.length]);
        const cnt = geo.attributes.position.count, ca = new Float32Array(cnt * 3);
        for (let i = 0; i < cnt; i++) { ca[i * 3] = tint.r; ca[i * 3 + 1] = tint.g; ca[i * 3 + 2] = tint.b; }
        geo.setAttribute('color', new T.BufferAttribute(ca, 3));
        geos.push(geo);
      }
      if (!geos.length) { msg(''); return; }
      const merged = mergeGeometries(geos.map(g => g.index ? g.toNonIndexed() : g), false);
      geos.forEach(g => g.dispose());
      merged.computeVertexNormals();
      osm = new T.Mesh(merged, new T.MeshStandardMaterial({ map: ftex, emissiveMap: etex, emissive: '#ffffff', emissiveIntensity: 0, vertexColors: true, roughness: 0.6, metalness: 0.1 }));
      wx = null; weatherTick();
      scene.add(osm);
      msg('');
    }

    async function load(i) {
      place = i;
      const [name, lat, lon] = PLACES[i];
      for (const o of [osm, ground]) if (o) { scene.remove(o); o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }
      osm = ground = null;
      if (tiles) { scene.remove(tiles.group); tiles.dispose(); tiles = null; }
      clearFx();
      cam.position.set(-700, 520, 900); ctl.target.set(0, 0, 0);
      if (me) me.visible = i === 8;
      if (drv.on) { drv.x = drv.z = 0; drv.y = 2; drv.v = 0; drv.find = true; }
      msg(`Loading ${name}…`);
      const mode = $('sgr-mode');
      if (getKey()) {
        if (mode) mode.textContent = 'Photo-real city';
        try { tiles = await loadTiles(lat, lon); } catch { await fallbackToMap('The photo-real city could not start. Showing map buildings.'); }
      } else {
        if (mode) mode.textContent = 'Map buildings';
        await loadOsm(lat, lon);
      }
      credit();
      wx = null; weatherTick();
    }
    function credit() {
      const c = $('sgr-credit'); if (!c) return;
      c.textContent = tiles ? 'Google · Cesium ion' + (tiles.getAttributions ? ' · ' + tiles.getAttributions().map(a => a.value).filter(v => typeof v === 'string').join(' ').replace(/<[^>]+>/g, '').slice(0, 120) : '')
        : '© OpenStreetMap contributors · Imagery © Esri';
    }

    /* ---------- live weather in the real city (from the Weather page's NEA data) ---------- */
    const SKY = {
      morning: ['#5b8fc6', '#a9c8e3', '#f4cfa4', '#e9d6c0', 1.25, 1.9, 1],
      afternoon: ['#2e72be', '#7db2e2', '#d3e7f6', '#cfe2f2', 1.4, 2.2, 1],
      evening: ['#252b66', '#9a4f7d', '#f2985a', '#b98a86', 1.0, 1.3, 0.8],
      night: ['#060a22', '#16224a', '#33406e', '#1a2440', 0.7, 0.25, 0.58]
    };
    const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
    function weatherTick() {
      if (!T || disposed) return;
      const [, lat, lon] = PLACES[place];
      const w = opts.bridge?.getWeatherAt?.(lon, lat); if (!w) return;
      const ph = SKY[w.phase] ? w.phase : 'afternoon', P = SKY[ph], wet = w.raining ? Math.max(0.4, w.rainIntensity || 0.6) : 0;
      const cloudy = !!(w.area && /cloud|part|rain|storm|haze/.test(w.area.k || ''));
      const el = $('sgr-wx');
      if (el) el.textContent = `${PLACES[place][0]} · ${w.icon || ''} ${w.area?.text || ''}${w.temp != null ? ' · ' + Math.round(w.temp) + '°C' : ''}`;
      if (wx && wx.ph === ph && wx.wet === wet && wx.cloudy === cloudy) { wx.storm = w.storm; return; }
      wx = { ph, wet, cloudy, storm: w.storm };
      const c = api.skyC.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 256), grey = wet ? 0.45 : 0;
      g.addColorStop(0, mix(P[0], '#5d6670', grey)); g.addColorStop(0.6, mix(P[1], '#7b848c', grey)); g.addColorStop(1, mix(P[2], '#9aa2a8', grey));
      c.fillStyle = g; c.fillRect(0, 0, 4, 256); skyT.needsUpdate = true;
      scene.fog.color.set(mix(P[3], '#8c949b', grey)); scene.fog.near = wet ? 900 : 2500; scene.fog.far = wet ? 6000 : 14000;
      hemi.intensity = P[4] * (wet ? 0.8 : 1); sun.intensity = P[5] * (wet || cloudy ? 0.55 : 1);
      dim = P[6] * (wet ? 0.85 : 1);
      tiles?.group.traverse(o => { if (o.material?.color) o.material.color.setScalar(dim); });
      if (ground) ground.material.color.setScalar(dim);
      if (osm) { osm.material.color.setScalar(dim); osm.material.emissiveIntensity = ph === 'night' ? 1.1 : ph === 'evening' ? 0.5 : 0; }
      if (!rain) {
        const N = PHONE ? 2500 : 6000, pos = new Float32Array(N * 6);
        for (let i = 0; i < N; i++) { const x = (Math.random() - 0.5) * 900, y = Math.random() * 500, z = (Math.random() - 0.5) * 900; pos.set([x, y, z, x + 0.6, y + 9, z], i * 6); }
        const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(pos, 3));
        rain = new T.LineSegments(rg, new T.LineBasicMaterial({ color: '#cfdcea', transparent: true, opacity: 0.35, depthWrite: false })); rain.frustumCulled = false; scene.add(rain);
      }
      rain.visible = !!wet && !CALM; rain.material.opacity = 0.18 + wet * 0.25;
      if (!clouds) {
        clouds = new T.Group(); scene.add(clouds);
        for (let i = 0; i < 14; i++) {
          const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }));
          sp.position.set((Math.random() - 0.5) * 5000, 650 + Math.random() * 250, (Math.random() - 0.5) * 5000); sp.scale.set(900 + Math.random() * 700, 360, 1); clouds.add(sp);
        }
      }
      clouds.visible = cloudy || !!wet;
      clouds.children.forEach(sp => { sp.material.color.set(wet ? '#7d858c' : ph === 'night' ? '#39415a' : '#f4f6f8'); sp.material.opacity = wet ? 0.75 : 0.5; });
    }
    function weatherStep(dt) {
      if (rain?.visible) {
        const a = rain.geometry.attributes.position, arr = a.array;
        for (let i = 1; i < arr.length; i += 6) { arr[i] -= dt * 420; arr[i + 3] -= dt * 420; if (arr[i] < 0) { arr[i] += 500; arr[i + 3] += 500; } }
        a.needsUpdate = true; rain.position.set(cam.position.x, Math.max(0, cam.position.y - 300), cam.position.z);
      }
      if (clouds?.visible) clouds.children.forEach(sp => { sp.position.x += dt * 8; if (sp.position.x > 2500) sp.position.x = -2500; });
      if (wx?.storm && !CALM) { nextBolt -= dt; if (nextBolt <= 0) { nextBolt = 6 + Math.random() * 10; fx.push(SPAWN.lightning(new T.Vector3(ctl.target.x + (Math.random() - 0.5) * 1600, 0, ctl.target.z + (Math.random() - 0.5) * 1600))); } }
    }

    /* ---------- disasters ---------- */
    function clearFx() { while (fx.length) fx.pop().end(); shake = 0; }
    const glowTex = () => {
      if (api.glow) return api.glow;
      const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,220,160,.6)'); r.addColorStop(1, 'rgba(255,140,40,0)');
      g.fillStyle = r; g.fillRect(0, 0, 64, 64); return (api.glow = new T.CanvasTexture(c));
    };
    const add = (o) => { scene.add(o); return o; };
    const drop = (...os) => os.forEach(o => { scene.remove(o); o.geometry?.dispose(); o.material?.dispose(); });

    const SPAWN = {
      meteor(p) {
        const start = p.clone().add(new T.Vector3(-900, 1400, -500));
        const rock = add(new T.Mesh(new T.IcosahedronGeometry(16, 1), new T.MeshBasicMaterial({ color: '#ffb35c' })));
        const halo = add(new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: '#ff9a3c', blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true })));
        halo.scale.set(140, 140, 1);
        const trailG = new T.BufferGeometry().setFromPoints([start, start]);
        const trail = add(new T.Line(trailG, new T.LineBasicMaterial({ color: '#ffcf8a', transparent: true, opacity: 0.9 })));
        let t = 0, boom = null, ring = null, scorch = null;
        return {
          step(dt) {
            t += dt;
            if (t < 1.8) {
              const k = t / 1.8, pos = start.clone().lerp(p, k * k);
              rock.position.copy(pos); halo.position.copy(pos);
              trailG.setFromPoints([start.clone().lerp(p, Math.max(0, k * k - 0.25)), pos]);
              return true;
            }
            if (!boom) {
              drop(rock, trail); scene.remove(halo);
              boom = add(new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: '#ffd08a', blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true })));
              boom.position.copy(p).add(new T.Vector3(0, 40, 0));
              ring = add(new T.Mesh(new T.RingGeometry(0.8, 1, 64), new T.MeshBasicMaterial({ color: '#fff1d6', transparent: true, side: T.DoubleSide, depthWrite: false })));
              ring.rotation.x = -Math.PI / 2; ring.position.copy(p).add(new T.Vector3(0, 3, 0));
              scorch = add(new T.Mesh(new T.CircleGeometry(90, 40), new T.MeshBasicMaterial({ color: '#140c08', transparent: true, opacity: 0.75, depthWrite: false })));
              scorch.rotation.x = -Math.PI / 2; scorch.position.copy(p).add(new T.Vector3(0, 1.5, 0));
              shake = Math.max(shake, 1.4); flash = 1; flashLight.position.copy(p).add(new T.Vector3(0, 120, 0));
            }
            const b = t - 1.8;
            boom.scale.setScalar(80 + b * 520); boom.material.opacity = Math.max(0, 1 - b / 1.6);
            ring.scale.setScalar(20 + b * 700); ring.material.opacity = Math.max(0, 0.9 - b / 1.8);
            if (b > 20) scorch.material.opacity = Math.max(0, 0.75 - (b - 20) / 6);
            return b < 26;
          },
          end() { drop(rock, trail, ring, scorch); if (halo) scene.remove(halo); if (boom) scene.remove(boom); }
        };
      },
      tornado(p) {
        const N = PHONE ? 1400 : 3200, pos = new Float32Array(N * 3), seed = Array.from({ length: N }, () => [Math.random(), Math.random() * Math.PI * 2, 0.6 + Math.random() * 0.8]);
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
        const pts = add(new T.Points(g, new T.PointsMaterial({ color: '#8d8a83', size: PHONE ? 5 : 4, transparent: true, opacity: 0.75, depthWrite: false })));
        const c = p.clone(); let t = 0, ang = Math.random() * 6.28;
        return {
          step(dt) {
            t += dt; ang += (Math.random() - 0.5) * dt * 1.5;
            c.x += Math.cos(ang) * dt * 28; c.z += Math.sin(ang) * dt * 28;
            const grow = Math.min(1, t / 2) * Math.min(1, (22 - t) / 2);
            for (let i = 0; i < N; i++) {
              const [h, a0, sp] = seed[i], y = h * 520, r = (10 + Math.pow(h, 1.6) * 150) * grow, a = a0 + t * sp * (5 - h * 3);
              pos[i * 3] = c.x + Math.cos(a) * r; pos[i * 3 + 1] = y * grow; pos[i * 3 + 2] = c.z + Math.sin(a) * r;
            }
            g.attributes.position.needsUpdate = true; shake = Math.max(shake, 0.15 * grow);
            return t < 22;
          },
          end() { drop(pts); }
        };
      },
      flood(p) {
        const w = add(new T.Mesh(new T.PlaneGeometry(8000, 8000, 1, 1), new T.MeshStandardMaterial({ color: '#2b5f7a', transparent: true, opacity: 0.78, roughness: 0.15, metalness: 0.3 })));
        w.rotation.x = -Math.PI / 2; let t = 0;
        return {
          step(dt) { t += dt; const k = t < 7 ? t / 7 : t < 15 ? 1 : Math.max(0, 1 - (t - 15) / 7); w.position.y = k * 34 - 1; return t < 22; },
          end() { drop(w); }
        };
      },
      lightning(p) {
        let t = 0, n = 0, bolt = null;
        const strike = () => {
          if (bolt) drop(bolt);
          const pts = [], top = p.clone().add(new T.Vector3((Math.random() - 0.5) * 300, 1800, (Math.random() - 0.5) * 300));
          for (let i = 0; i <= 14; i++) { const q = top.clone().lerp(p, i / 14); if (i && i < 14) q.add(new T.Vector3((Math.random() - 0.5) * 120, 0, (Math.random() - 0.5) * 120)); pts.push(q); }
          bolt = add(new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: '#eef4ff', transparent: true })));
          flash = 0.9; flashLight.color.set('#cfe0ff'); flashLight.position.copy(p).add(new T.Vector3(0, 300, 0)); shake = Math.max(shake, 0.3);
        };
        return {
          step(dt) { t += dt; if (t > n * 0.9 && n < 4) { strike(); n++; } if (bolt) bolt.material.opacity = Math.max(0, 1 - (t - (n - 1) * 0.9) / 0.35); return t < 4; },
          end() { if (bolt) drop(bolt); flashLight.color.set('#ffd7a0'); }
        };
      },
      quake() {
        let t = 0; const base = osm?.position.clone();
        return {
          step(dt) { t += dt; const k = Math.sin(Math.min(1, t / 7) * Math.PI); shake = Math.max(shake, 1.2 * k); if (osm) { osm.position.x = (Math.random() - 0.5) * 3 * k; osm.position.z = (Math.random() - 0.5) * 3 * k; } return t < 7; },
          end() { if (osm && base) osm.position.copy(base); }
        };
      },
      tsunami(p) {
        const dir = new T.Vector3(1, 0, 0.35).normalize(), start = p.clone().sub(dir.clone().multiplyScalar(2600));
        const wall = add(new T.Mesh(new T.BoxGeometry(60, 1, 3600), new T.MeshStandardMaterial({ color: '#2f6f8f', transparent: true, opacity: 0.85, roughness: 0.2 })));
        const foam = add(new T.Mesh(new T.BoxGeometry(70, 6, 3600), new T.MeshBasicMaterial({ color: '#f2fbff', transparent: true, opacity: 0.85 })));
        wall.rotation.y = foam.rotation.y = -Math.atan2(dir.z, dir.x);
        let t = 0, flood = null;
        return {
          step(dt) {
            t += dt; const k = Math.min(1, t / 9), pos = start.clone().add(dir.clone().multiplyScalar(k * 3200)), h = 90 * Math.min(1, t / 2);
            wall.position.set(pos.x, h / 2, pos.z); wall.scale.y = h; foam.position.set(pos.x + dir.x * 20, h, pos.z + dir.z * 20);
            if (t > 7 && !flood) { flood = SPAWN.flood(p); fx.push(flood); shake = Math.max(shake, 0.6); }
            if (t > 9) { wall.material.opacity = foam.material.opacity = Math.max(0, 0.85 - (t - 9) / 2); }
            return t < 11.5;
          },
          end() { drop(wall, foam); }
        };
      }
    };

    /* ---------- drive a car on the real city ---------- */
    const drv = { on: false, car: null, x: 0, y: 2, z: 0, h: 0, v: 0, find: true, n: 0 }, K = {};
    let me = null;
    function makeCar() {
      const g = new T.Group(), M = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.3, ...o });
      const paint = M('#e11d48', { metalness: 0.6, roughness: 0.3 }), glass = M('#1b2735', { roughness: 0.1, metalness: 0.8 });
      const box = (w, h, d, m, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
      box(1.9, 0.62, 4.4, paint, 0, 0.62, 0); box(1.7, 0.58, 2.2, glass, 0, 1.2, -0.25); box(1.72, 0.08, 2.0, paint, 0, 1.52, -0.25);
      const wg = new T.CylinderGeometry(0.36, 0.36, 0.28, 14), wm = M('#111', { roughness: 0.9, metalness: 0 });
      for (const [x, z] of [[-0.95, 1.4], [0.95, 1.4], [-0.95, -1.4], [0.95, -1.4]]) { const w = new T.Mesh(wg, wm); w.rotation.z = Math.PI / 2; w.position.set(x, 0.36, z); g.add(w); }
      for (const x of [-0.62, 0.62]) { box(0.42, 0.16, 0.06, M('#fff', { emissive: '#fff6d8', emissiveIntensity: 2.2 }), x, 0.72, 2.21); box(0.42, 0.14, 0.06, M('#600', { emissive: '#ff2020', emissiveIntensity: 1.6 }), x, 0.74, -2.21); }
      const lamp = new T.SpotLight('#fff3d0', 0, 70, 0.5, 0.6, 1.2); lamp.position.set(0, 0.8, 2.3); lamp.target.position.set(0, 0, 14); g.add(lamp, lamp.target); g.userData.lamp = lamp;
      return g;
    }
    const hitTargets = () => [tiles?.group, osm, ground].filter(Boolean);
    function startDrive(on) {
      drv.on = on; ctl.enabled = !on;
      const b = host.querySelector('[data-sgr="drive"]'); b?.classList.toggle('on', on); b?.setAttribute('aria-pressed', on);
      $('sgr-pad')?.classList.toggle('on', on); stage.classList.toggle('drv', on);
      if (on) stage.scrollIntoView({ block: 'center', behavior: 'smooth' });
      if (on && PHONE) setTimeout(() => { if (drv.on) hint(''); }, 4000);
      if (on) {
        if (!drv.car) { drv.car = makeCar(); scene.add(drv.car); }
        drv.car.visible = true; drv.x = ctl.target.x; drv.z = ctl.target.z; drv.y = 2; drv.v = 0; drv.find = true;
        drv.h = Math.atan2(ctl.target.x - cam.position.x, ctl.target.z - cam.position.z);
        hint(PHONE ? 'Use the arrows to drive. Tap a disaster, then the city, to crash into one.' : 'Drive with the arrow keys or W A S D. Hold Shift to go faster. Press Esc to stop.');
      } else {
        if (drv.car) drv.car.visible = false; const sp = $('sgr-speed'); if (sp) sp.textContent = '';
        ctl.target.set(drv.x, drv.y, drv.z); hint('Pick a disaster, then tap the city. Drag to turn, scroll or pinch to zoom.');
      }
    }
    const castFirst = tg => { try { return ray.intersectObjects(tg, true)[0]; } catch { return null; } };
    function driveStep(dt) {
      const V = T.Vector3, acc = (K.up ? 1 : 0) - (K.down ? 1 : 0), steer = (K.left ? 1 : 0) - (K.right ? 1 : 0), max = K.boost ? 50 : 28;
      if (acc) drv.v += acc * (acc * drv.v < 0 ? 26 : 11) * dt; else drv.v -= Math.sign(drv.v) * Math.min(Math.abs(drv.v), 7 * dt);
      drv.v = Math.max(-9, Math.min(max, drv.v));
      drv.h += steer * dt * 1.7 * Math.min(1, Math.abs(drv.v) / 5) * (drv.v < 0 ? -1 : 1);
      const fx = Math.sin(drv.h), fz = Math.cos(drv.h), tg = hitTargets(), step = drv.v * dt;
      ray.firstHitOnly = true;
      if (drv.find && tg.length) { /* find open street near the view: sample the area, skip roofs (high) and the sea (lowest) */
        const pts = [];
        for (let r = 0; r <= 240; r += 30) for (let a = 0; a < (r ? 12 : 1); a++) {
          const x = drv.x + Math.cos(a / 12 * Math.PI * 2) * r, z = drv.z + Math.sin(a / 12 * Math.PI * 2) * r;
          ray.set(new V(x, 900, z), new V(0, -1, 0)); ray.far = 1200;
          const h = castFirst(tg); if (h) pts.push({ x, z, y: h.point.y, r });
        }
        if (pts.length > 8) {
          const low = Math.min(...pts.map(q => q.y));
          const land = pts.filter(q => q.y > low + 1.2 && q.y < low + 9);
          const best = land.length ? land.sort((a, b) => a.r - b.r)[0] : pts.sort((a, b) => a.y - b.y)[0];
          drv.x = best.x; drv.z = best.z; drv.y = best.y; drv.find = false;
        }
      }
      if (step) { /* bump into walls */
        const sg = Math.sign(step); ray.set(new V(drv.x, drv.y + 1.8, drv.z), new V(fx * sg, 0, fz * sg)); ray.far = Math.abs(step) + 2.4;
        let h = tg.length ? castFirst(tg) : null;
        /* the photo city's ground is bumpy: only a steep surface counts as a wall, slopes are climbed */
        if (h?.face) { const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (Math.abs(n.y) > 0.45) h = null; }
        if (h) { drv.v *= -0.25; shake = Math.max(shake, Math.min(0.5, Math.abs(step) * 0.6)); }
        else { drv.x += fx * step; drv.z += fz * step; }
      }
      if (tg.length && (++drv.n & 1)) { /* follow the road up and down */
        ray.set(new V(drv.x, drv.y + 6, drv.z), new V(0, -1, 0)); ray.far = 400;
        const h = castFirst(tg);
        if (h) { const d = h.point.y - drv.y; drv.y += d > 0 ? Math.min(d, 2.5) : d * Math.min(1, dt * 6); }
      }
      ray.far = Infinity; ray.firstHitOnly = false;
      const car = drv.car; car.position.set(drv.x, drv.y, drv.z); car.rotation.y = drv.h; car.scale.setScalar(tiles ? 1.6 : 1);
      car.userData.lamp.intensity = dim < 0.7 ? 60 : 0;
      const back = tiles ? 26 : 13, up = tiles ? 11 : 5.5; /* the photo city is made for viewing from a little higher */
      const want = new V(drv.x - fx * back, drv.y + up, drv.z - fz * back);
      cam.position.lerp(want, 1 - Math.pow(0.004, dt)); cam.lookAt(drv.x + fx * 6, drv.y + 1.5, drv.z + fz * 6);
      ctl.target.set(drv.x, drv.y, drv.z);
      const sp = $('sgr-speed'); if (sp) sp.textContent = Math.round(Math.abs(drv.v) * 3.6) + ' km/h';
    }
    const keyMap = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ShiftLeft: 'boost', ShiftRight: 'boost' };
    const onKey = e => {
      if (!drv.on || e.target.closest?.('input,textarea,select,[contenteditable]')) return;
      if (e.code === 'Escape' && e.type === 'keydown') return startDrive(false);
      const k = keyMap[e.code]; if (!k) return;
      K[k] = e.type === 'keydown'; if (k !== 'boost') e.preventDefault();
    };
    addEventListener('keydown', onKey); addEventListener('keyup', onKey);
    cleanup.push(() => { removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); });
    const pad = $('sgr-pad');
    const padSet = (e, v) => { const b = e.target.closest('[data-k]'); if (!b) return; e.preventDefault(); K[b.dataset.k] = v; b.classList.toggle('dn', v); };
    pad.addEventListener('pointerdown', e => { padSet(e, true); e.target.releasePointerCapture?.(e.pointerId); });
    for (const t of ['pointerup', 'pointerleave', 'pointercancel']) pad.addEventListener(t, e => padSet(e, false));
    pad.addEventListener('contextmenu', e => e.preventDefault());

    /* ---------- where am I: the exact spot stays on this device; only a rounded area (about 500 m) is loaded ---------- */
    function locate(b) {
      if (!navigator.geolocation) return hint('This browser cannot share your location.');
      hint('Finding you…'); b.setAttribute('aria-pressed', 'true'); b.classList.add('on');
      navigator.geolocation.getCurrentPosition(async pos => {
        const { latitude: lat, longitude: lon } = pos.coords;
        if (disposed) return;
        if (lon < 103.58 || lon > 104.1 || lat < 1.16 || lat > 1.48) { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); return hint('You are outside Singapore, so the real city cannot show where you are.'); }
        const rl = Math.round(lat / 0.005) * 0.005, ro = Math.round(lon / 0.005) * 0.005;
        PLACES[8] = ['Near you', rl, ro];
        host.querySelectorAll('[data-sgr="place"]').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
        if (!me) {
          me = new T.Group();
          const dot = new T.Mesh(new T.SphereGeometry(6, 20, 14), new T.MeshBasicMaterial({ color: '#2563eb', depthTest: false, transparent: true }));
          const pin = new T.Mesh(new T.CylinderGeometry(1.2, 1.2, 60, 8), new T.MeshBasicMaterial({ color: '#60a5fa', transparent: true, opacity: 0.7, depthTest: false }));
          dot.position.y = 70; pin.position.y = 38; dot.renderOrder = pin.renderOrder = 9; me.add(dot, pin); scene.add(me);
        }
        const mx = (lon - ro) * 111320 * Math.cos(rl * Math.PI / 180), mz = -(lat - rl) * 110574;
        await load(8);
        me.position.set(mx, 0, mz); me.visible = true;
        ray.set(new T.Vector3(mx, 900, mz), new T.Vector3(0, -1, 0));
        setTimeout(() => { if (disposed || !me) return; const h = ray.intersectObjects(hitTargets(), true)[0]; if (h) me.position.y = h.point.y; }, 2500);
        ctl.target.set(mx, 0, mz); cam.position.set(mx - 380, 300, mz + 480);
        if (drv.on) { drv.x = mx; drv.z = mz; drv.find = true; }
        b.classList.remove('on'); b.setAttribute('aria-pressed', 'false');
        hint('The blue pin is you. Press Drive a car to drive from here.');
      }, err => {
        b.classList.remove('on'); b.setAttribute('aria-pressed', 'false');
        hint(err.code === 1 ? 'Location is blocked. Allow it for this site in your browser settings, then try again.' : err.code === 2 ? 'Your location is off. Turn on Location in your device settings, then try again.' : 'Could not find you in time. Try again.');
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
    }

    function pick(ev) {
      const r = cv.getBoundingClientRect();
      const v = new T.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(v, cam);
      let hit = null;
      try { hit = ray.intersectObjects(hitTargets(), true)[0]; } catch (e) { console.warn('[sg-real] pick', e); }
      if (hit) return hit.point.clone();
      const pl = new T.Plane(new T.Vector3(0, 1, 0), 0), out = new T.Vector3();
      return ray.ray.intersectPlane(pl, out) ? out : null;
    }
    let down = null;
    cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    cv.addEventListener('pointerup', e => {
      if (!down || !T || !armed) return;
      if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; // a drag turns the view
      const p = pick(e); if (!p) return hint('Tap on the ground or a building.');
      try { fx.push(SPAWN[armed](p)); } catch (err) { console.warn('[sg-real] disaster', err); return hint('That did not work here. Try another spot.'); }
      if (fx.length > 8) fx.shift().end();
    });

    host.addEventListener('click', e => {
      const b = e.target.closest('[data-sgr]'); if (!b) return;
      const a = b.dataset.sgr;
      if (a === 'place') {
        const i = +b.dataset.i; host.querySelectorAll('[data-sgr="place"]').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
        if (T) load(i);
      } else if (a === 'dis') {
        armed = armed === b.dataset.k ? '' : b.dataset.k;
        host.querySelectorAll('[data-sgr="dis"]').forEach(x => { const on = x.dataset.k === armed; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
        hint(armed ? (armed === 'quake' ? 'Tap anywhere to start the earthquake.' : `Tap the city to drop the ${b.textContent.toLowerCase()}.`) : 'Pick a disaster, then tap the city.');
      } else if (a === 'island') { opts.onIsland?.(); }
      else if (a === 'drive') { if (T && ctl) startDrive(!drv.on); }
      else if (a === 'me') { if (T) locate(b); }
      else if (a === 'clear') { clearFx(); hint('Cleared. Pick a disaster, then tap the city.'); }
      else if (a === 'keyoff') { try { localStorage.removeItem(KEY); } catch {} keyBox(); if (T) load(place); }
    });
    host.addEventListener('submit', e => {
      if (!e.target.matches('[data-sgr="keyform"]')) return;
      e.preventDefault();
      const v = (host.querySelector('#sgr-key-in')?.value || '').trim(); if (!v) return;
      try { localStorage.setItem(KEY, v); } catch {}
      keyBox(); if (T) load(place);
    });

    let slow = 0, frames = 0;
    function loop() {
      if (disposed || !host.isConnected) { unmount(); return; }
      raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      const dt = Math.min(0.05, clock.getDelta());
      for (let i = fx.length - 1; i >= 0; i--) if (!fx[i].step(dt)) fx.splice(i, 1)[0].end();
      weatherStep(dt);
      if (drv.on) driveStep(dt); else ctl.update();
      if (shake > 0 && !CALM) { cam.position.x += (Math.random() - 0.5) * shake * 6; cam.position.y += (Math.random() - 0.5) * shake * 4; }
      shake = Math.max(0, shake - dt * 0.8);
      flash = Math.max(0, flash - dt * 1.6); flashLight.intensity = flash * 4e5;
      if (tiles) { cam.updateMatrixWorld(); tiles.update(); if (++frames % 120 === 0) credit(); }
      R.render(scene, cam);
      /* stay smooth: drop sharpness when frames are slow */
      slow = slow * 0.95 + (dt > 0.034 ? 1 : 0) * 0.05;
      if (slow > 0.6 && R.getPixelRatio() > 1) { R.setPixelRatio(R.getPixelRatio() - 0.25); R.setSize(stage.clientWidth, stage.clientHeight, false); slow = 0; if (tiles) tiles.errorTarget = Math.min(PHONE ? 12 : 8, tiles.errorTarget + 1.5); }
    }

    function unmount() {
      if (disposed) return; disposed = true;
      cancelAnimationFrame(raf); clearFx();
      cleanup.forEach(f => f());
      tiles?.dispose(); ctl?.dispose(); R?.dispose();
    }
    return { unmount };
  };
})();
