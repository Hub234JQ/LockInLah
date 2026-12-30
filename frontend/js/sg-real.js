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
.sgr-chip.on{background:#dc2626;border-color:#dc2626;color:#fff}.sgr-chip.place.on{background:#2563eb;border-color:#2563eb}
.sgr-msg{position:absolute;inset:0;display:grid;place-items:center;color:#dbe6f5;font:600 14px/1.4 inherit;text-align:center;padding:20px;pointer-events:none}
.sgr-hint{position:absolute;left:50%;top:12px;transform:translateX(-50%);background:rgba(8,12,24,.72);color:#fff;padding:8px 14px;border-radius:999px;font:600 13px/1.2 inherit;pointer-events:none;max-width:90%;text-align:center}
.sgr-hint:empty{display:none}
.sgr-credit{position:absolute;right:8px;bottom:6px;color:#fff;font:11px/1.3 inherit;text-shadow:0 1px 2px #000;max-width:70%;text-align:right;pointer-events:none;opacity:.9}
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
      <div class="sgr-bar" role="group" aria-label="Places"><b>Go to</b>${PLACES.map(([n], i) => `<button type="button" class="sgr-chip place${i === 0 ? ' on' : ''}" data-sgr="place" data-i="${i}" aria-pressed="${i === 0}">${esc(n)}</button>`).join('')}</div>
      <div class="sgr-bar" role="group" aria-label="Pretend disasters"><b>Disasters</b>${DISASTERS.map(([k, n]) => `<button type="button" class="sgr-chip" data-sgr="dis" data-k="${k}" aria-pressed="false">${n}</button>`).join('')}<button type="button" class="sgr-chip" data-sgr="clear">Clear</button></div>
      <div class="sgr-stage" id="sgr-stage"><canvas id="sgr-cv" aria-label="3D view of Singapore"></canvas><div class="sgr-msg" id="sgr-msg">Loading real Singapore…</div><div class="sgr-hint" id="sgr-hint">Pick a disaster, then tap the city. Drag to turn, scroll or pinch to zoom.</div><div class="sgr-mode" id="sgr-mode"></div><div class="sgr-credit" id="sgr-credit"></div></div>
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

    let T, R, scene, cam, ctl, tiles = null, osm = null, ground = null, ray, clock;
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
        R.setPixelRatio(Math.min(devicePixelRatio || 1, PHONE ? 1.25 : 1.5));
        R.toneMapping = T.ACESFilmicToneMapping; R.outputColorSpace = T.SRGBColorSpace;
        scene = new T.Scene();
        cam = new T.PerspectiveCamera(55, 1, 1, 40000);
        cam.position.set(-700, 520, 900);
        ctl = new OrbitControls(cam, cv); ctl.enableDamping = true; ctl.maxPolarAngle = Math.PI * 0.48; ctl.minDistance = 60; ctl.maxDistance = 6000; ctl.target.set(0, 0, 0);
        ray = new T.Raycaster(); clock = new T.Clock();
        scene.add(new T.HemisphereLight('#dfefff', '#4a5a48', 1.4));
        const sun = new T.DirectionalLight('#fff3df', 2.2); sun.position.set(-600, 900, 400); scene.add(sun);
        flashLight = new T.PointLight('#ffd7a0', 0, 3000, 1.2); scene.add(flashLight);
        const skyC = document.createElement('canvas'); skyC.width = 4; skyC.height = 256;
        const sg = skyC.getContext('2d'), gr = sg.createLinearGradient(0, 0, 0, 256);
        gr.addColorStop(0, '#3d7fd0'); gr.addColorStop(0.6, '#9cc6ec'); gr.addColorStop(1, '#e8f1f8'); sg.fillStyle = gr; sg.fillRect(0, 0, 4, 256);
        const skyT = new T.CanvasTexture(skyC); skyT.colorSpace = T.SRGBColorSpace; scene.background = skyT;
        scene.fog = new T.Fog('#cfe2f2', 2500, 14000);
        const sea = new T.Mesh(new T.PlaneGeometry(60000, 60000), new T.MeshStandardMaterial({ color: '#2a6f9a', roughness: 0.25, metalness: 0.2 }));
        sea.rotation.x = -Math.PI / 2; sea.position.y = -2; scene.add(sea);

        const fit = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
        const ro = new ResizeObserver(fit); ro.observe(stage); fit();
        cleanup.push(() => ro.disconnect());

        Object.assign(api, { T, mergeGeometries });
        await load(0);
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
      t.errorTarget = PHONE ? 14 : 8;
      t.setCamera(cam); t.setResolutionFromRenderer(cam, R);
      let failed = false;
      t.addEventListener('load-error', () => { if (!failed && !t.root) { failed = true; msg(''); fallbackToMap('The photo-real city did not load. Check the key and that Google Photorealistic 3D Tiles is in your Cesium ion assets. Showing map buildings.'); } });
      t.addEventListener('load-tile-set', () => msg(''));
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
      osm = new T.Mesh(merged, new T.MeshStandardMaterial({ map: ftex, vertexColors: true, roughness: 0.6, metalness: 0.1 }));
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
    }
    function credit() {
      const c = $('sgr-credit'); if (!c) return;
      c.textContent = tiles ? 'Google · Cesium ion' + (tiles.getAttributions ? ' · ' + tiles.getAttributions().map(a => a.value).filter(v => typeof v === 'string').join(' ').replace(/<[^>]+>/g, '').slice(0, 120) : '')
        : '© OpenStreetMap contributors · Imagery © Esri';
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
        const halo = add(new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: '#ff9a3c', blending: T.AdditiveBlending, depthWrite: false, transparent: true })));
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
              boom = add(new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: '#ffd08a', blending: T.AdditiveBlending, depthWrite: false, transparent: true })));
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

    function pick(ev) {
      const r = cv.getBoundingClientRect();
      const v = new T.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(v, cam);
      const targets = [tiles?.group, osm, ground].filter(Boolean);
      const hit = ray.intersectObjects(targets, true)[0];
      if (hit) return hit.point;
      const pl = new T.Plane(new T.Vector3(0, 1, 0), 0), out = new T.Vector3();
      return ray.ray.intersectPlane(pl, out) ? out : null;
    }
    let down = null;
    cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    cv.addEventListener('pointerup', e => {
      if (!down || !T || !armed) return;
      if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; // a drag turns the view
      const p = pick(e); if (!p) return;
      fx.push(SPAWN[armed](p));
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
      } else if (a === 'clear') { clearFx(); hint('Cleared. Pick a disaster, then tap the city.'); }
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
      ctl.update();
      if (shake > 0 && !CALM) { cam.position.x += (Math.random() - 0.5) * shake * 6; cam.position.y += (Math.random() - 0.5) * shake * 4; }
      shake = Math.max(0, shake - dt * 0.8);
      flash = Math.max(0, flash - dt * 1.6); flashLight.intensity = flash * 4e5;
      if (tiles) { cam.updateMatrixWorld(); tiles.update(); if (++frames % 120 === 0) credit(); }
      R.render(scene, cam);
      /* stay smooth: drop sharpness when frames are slow */
      slow = slow * 0.95 + (dt > 0.034 ? 1 : 0) * 0.05;
      if (slow > 0.6 && R.getPixelRatio() > 0.75) { R.setPixelRatio(R.getPixelRatio() - 0.25); R.setSize(stage.clientWidth, stage.clientHeight, false); slow = 0; if (tiles) tiles.errorTarget += 4; }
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
