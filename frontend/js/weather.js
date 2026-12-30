/* LockInLah - Weather. A 3D map of Singapore with the live 2-hour forecast (NEA, data.gov.sg) shown over each area,
   real aerial satellite ground (Esri World Imagery), textured 3D buildings from OpenStreetMap, time-of-day sky & water,
   and pretend disasters to play with. Three.js is loaded from esm.sh only when this page opens. Nothing is saved. */
(function () {
  const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const API = 'https://api-open.data.gov.sg/v2/real-time/api/', THREE_URL = 'https://esm.sh/three@0.170.0';
  const DRIVE_JS = './frontend/js/sg-drive.js?v=4';
  const REAL_JS = './frontend/js/sg-real.js?v=3';
  const SAT_URL = (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
  const PHONE = matchMedia('(max-width:700px)').matches || matchMedia('(pointer:coarse)').matches;
  const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* lon/lat to km on the map: x east, z south */
  const P = (lon, lat) => [(lon - 103.82) * 111, -(lat - 1.355) * 111];
  const MAIN = [[103.605, 1.300], [103.610, 1.320], [103.625, 1.335], [103.645, 1.345], [103.662, 1.356], [103.678, 1.380], [103.688, 1.408], [103.696, 1.434], [103.706, 1.444], [103.726, 1.449], [103.742, 1.444], [103.760, 1.446], [103.778, 1.458], [103.796, 1.454], [103.812, 1.469], [103.828, 1.471], [103.842, 1.464], [103.850, 1.447], [103.856, 1.433], [103.872, 1.428], [103.892, 1.422], [103.912, 1.422], [103.924, 1.412], [103.930, 1.396], [103.946, 1.384], [103.968, 1.384], [103.991, 1.390], [104.012, 1.385], [104.038, 1.364], [104.042, 1.345], [104.018, 1.324], [103.988, 1.314], [103.952, 1.306], [103.918, 1.300], [103.884, 1.292], [103.871, 1.280], [103.864, 1.268], [103.846, 1.265], [103.830, 1.260], [103.810, 1.262], [103.790, 1.268], [103.774, 1.276], [103.758, 1.288], [103.736, 1.296], [103.716, 1.304], [103.688, 1.302], [103.660, 1.290], [103.628, 1.260], [103.612, 1.275]];
  const ISLES = [
    [[103.665, 1.262], [103.690, 1.250], [103.725, 1.262], [103.728, 1.282], [103.700, 1.292], [103.672, 1.282]], // Jurong Island
    [[103.808, 1.252], [103.825, 1.244], [103.845, 1.247], [103.848, 1.256], [103.826, 1.259]], // Sentosa
    [[103.940, 1.405], [103.965, 1.400], [103.998, 1.408], [104.000, 1.420], [103.968, 1.422], [103.945, 1.417]], // Pulau Ubin
    [[104.015, 1.398], [104.045, 1.392], [104.082, 1.404], [104.085, 1.428], [104.055, 1.440], [104.022, 1.422]] // Pulau Tekong
  ];
  const REGIONS = { north: 'North', east: 'East', central: 'Central', west: 'West', south: 'South' };
  const PHASES = { morning: ['Morning', 8.5], afternoon: ['Afternoon', 14], evening: ['Evening', 18.6], night: ['Night', 22] };
  const SKY = { morning: ['#f4c095', '#8fc6f8', 0.98], afternoon: ['#63acef', '#c7e3fb', 1.24], evening: ['#e89062', '#6f659c', 0.96], night: ['#060d24', '#131d42', 0.26] };
  const TOOLS = [['meteor', 'Meteor', 'Tap the map where it should land'], ['tornado', 'Tornado', 'Tap the map to start the tornado'], ['storm', 'Lightning', 'Tap the map to start the storm'], ['wave', 'Giant wave', '', 'A giant wave is coming in from the sea'], ['quake', 'Earthquake', '', 'Earthquake! Press Rebuild to fix the city'], ['volcano', 'Volcano', 'Tap the map to raise a volcano']];

  let S = { mode: 'map', rain: [], strikes: [], wind: null, me: null, watch: 0, clouds: true, phase: 'live', areas: [], temps: [], at: '', err: '', armed: '', sel: '', down: 0, sound: true };
  window._wxWet = v => { S.wetTest = v == null ? undefined : +v; driveCtl?.syncWeather?.(); }; /* test the rain look: _wxWet(1), back to real weather: _wxWet() */
  let G = null, loadTimer = 0, driveCtl = null, driveLoadP = null;
  const REGION_DRIVE = { central: 'marina', east: 'eastcoast', west: 'jurong', north: 'woodlands', south: 'sentosa' };

  const sgHour = () => { const d = new Date(Date.now() + 8 * 3600e3); return d.getUTCHours() + d.getUTCMinutes() / 60; };
  const livePhase = h => h >= 6.5 && h < 11 ? 'morning' : h >= 11 && h < 18.2 ? 'afternoon' : h >= 18.2 && h < 19.5 ? 'evening' : 'night';
  const phaseNow = () => S.phase === 'live' ? livePhase(sgHour()) : S.phase;
  const kind = f => /thunder/i.test(f) ? 'storm' : /rain|shower|drizzle/i.test(f) ? 'rain' : /partly/i.test(f) ? 'part' : /cloud|overcast/i.test(f) ? 'cloud' : /haz|mist|fog/i.test(f) ? 'haze' : /wind/i.test(f) ? 'wind' : 'fair';
  const ICON = { storm: '⛈️', rain: '🌧️', part: '⛅', cloud: '☁️', haze: '🌫️', wind: '💨', fair: '☀️' };
  const icon = k => phaseNow() === 'night' && (k === 'fair' || k === 'part') ? (k === 'fair' ? '🌙' : '☁️') : ICON[k];
  const regionOf = (lon, lat) => { const dx = lon - 103.835, dy = lat - 1.345; if (Math.hypot(dx, dy * 1.4) < 0.045) return 'central'; return Math.abs(dx) > Math.abs(dy) * 1.6 ? (dx > 0 ? 'east' : 'west') : dy > 0 ? 'north' : 'south'; };
  const nearTemp = (lon, lat) => { let best = null, d = 1e9; for (const t of S.temps) { const e = Math.hypot(t.lon - lon, t.lat - lat); if (e < d) { d = e; best = t; } } return best ? best.v : null; };

  async function load() {
    try {
      const j = u => fetch(u).then(r => r.json()).catch(() => null);
      const [fc, tp, rf, lt, wd, ws] = await Promise.all([fetch(API + 'two-hr-forecast').then(r => r.json()), j(API + 'air-temperature'), j(API + 'rainfall'), j(API + 'weather?api=lightning'), j(API + 'wind-direction'), j(API + 'wind-speed')]);
      const stn = x => { const m = new Map((x?.data?.stations || []).map(s => [s.id, s])); return (x?.data?.readings?.[0]?.data || []).map(r => ({ s: m.get(r.stationId), v: r.value })).filter(r => r.s); };
      S.rain = stn(rf).map(r => ({ lon: r.s.location.longitude, lat: r.s.location.latitude, name: /^S\d+$/.test(r.s.name || '') ? '' : r.s.name, v: r.v }));
      S.strikes = (lt?.data?.records?.[0]?.item?.readings || []).map(r => { const l = r.location || r; return { lon: +(l.longitude ?? l.lon), lat: +(l.latitude ?? l.lat), type: r.type || '' }; }).filter(r => r.lon && r.lat);
      const dirs = stn(wd).map(r => r.v), spd = stn(ws).map(r => r.v);
      if (dirs.length) { let sx = 0, sy = 0; for (const d of dirs) { sx += Math.sin(d * Math.PI / 180); sy += Math.cos(d * Math.PI / 180); } const deg = (Math.atan2(sx, sy) * 180 / Math.PI + 360) % 360; S.wind = { deg, kn: spd.length ? spd.reduce((a, b) => a + b, 0) / spd.length : 0 }; }
      const d = fc.data, item = d.items[0], meta = new Map(d.area_metadata.map(a => [a.name, a.label_location]));
      S.temps = [];
      if (tp?.data) { const st = new Map(tp.data.stations.map(s => [s.id, s.location])); for (const r of tp.data.readings?.[0]?.data || []) { const l = st.get(r.stationId); if (l) S.temps.push({ lon: l.longitude, lat: l.latitude, v: r.value }); } }
      S.areas = item.forecasts.map(f => { const l = meta.get(f.area) || {}; const k = kind(f.forecast); return { name: f.area, text: f.forecast, k, lon: l.longitude, lat: l.latitude, reg: regionOf(l.longitude, l.latitude), t: null }; }).filter(a => a.lon);
      for (const a of S.areas) a.t = nearTemp(a.lon, a.lat);
      S.at = Date.now(); S.err = '';
    } catch { S.err = 'Could not get the forecast. Check your internet; the map still works.'; }
    if (!$('weather')) return;
    drawPanels(); drawNow(); G?.setWeather(); driveCtl?.syncWeather?.();
  }

  /* ---------- page ---------- */
  function css() {
    if ($('wx-css')) return;
    const s = document.createElement('style'); s.id = 'wx-css';
    s.textContent = `.wx-page{max-width:1180px}.wx-page.wx-drive-on{max-width:1360px}.wx-top{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin:2px 0 12px}
.wx-top-l{display:flex;flex-wrap:wrap;gap:8px;align-items:baseline}.wx-modes{display:inline-flex;gap:4px;padding:4px;border-radius:999px;border:1px solid var(--line,#8883);background:var(--card,rgba(127,127,127,.08))}
.wx-mode-btn{min-height:34px;padding:0 14px;border-radius:999px;border:0;background:transparent;color:inherit;font:600 13px/1 inherit;cursor:pointer;opacity:.75;transition:background .16s,color .16s,opacity .16s}
.wx-mode-btn:hover{opacity:1}.wx-mode-btn.on{background:#2563eb;color:#fff;opacity:1}
.wx-drive-host{margin:0 0 12px}.wx-drive-host[hidden],#wx-map-wrap[hidden]{display:none}
.wx-drive-loading{height:min(74vh,720px);min-height:380px;border-radius:18px;background:#070d1b;color:#fff;display:grid;place-items:center;font-size:14px;padding:20px;text-align:center}
.wx-stage{position:relative;height:min(68vh,640px);min-height:340px;border-radius:16px;overflow:hidden;background:#0b1530;touch-action:none;user-select:none}
.wx-stage canvas{display:block;width:100%;height:100%;cursor:grab}.wx-stage.armed canvas{cursor:crosshair}
.wx-labels{position:absolute;inset:0;pointer-events:none}.wx-lab{position:absolute;left:0;top:0;transform:translate(-50%,-100%);padding:5px 9px;border-radius:10px;background:rgba(10,14,30,.62);color:#fff;font-size:12.5px;line-height:1.25;white-space:nowrap;backdrop-filter:blur(6px);text-align:center}
.wx-lab b{display:block;font-size:13px}.wx-hint{position:absolute;left:50%;top:12px;transform:translateX(-50%);padding:7px 14px;border-radius:999px;background:rgba(10,14,30,.75);color:#fff;font-size:13px;pointer-events:none;max-width:90%;text-align:center}.wx-hint:empty{display:none}
.wx-stats{position:absolute;left:12px;bottom:12px;padding:8px 12px;border-radius:12px;background:rgba(10,14,30,.68);color:#fff;font-size:12.5px;pointer-events:none}.wx-stats:empty{display:none}
.wx-card{position:absolute;right:12px;top:12px;width:min(260px,calc(100% - 24px));padding:12px 14px;border-radius:14px;background:rgba(10,14,30,.8);color:#fff;backdrop-filter:blur(8px)}
.wx-card h3{margin:0 0 4px;font-size:16px;padding-right:24px}.wx-card p{margin:0;font-size:13px;opacity:.9}.wx-card .wx-big{font-size:30px;line-height:1.1;margin:4px 0}.wx-card .wx-close{position:absolute;right:8px;top:6px;background:none;border:0;color:#fff;font-size:18px;cursor:pointer;min-width:32px;min-height:32px}
.wx-card-drive{margin-top:9px;display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 12px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:#2563eb;color:#fff;font:600 12.5px/1 inherit;cursor:pointer}
.wx-card-drive:hover{background:#1d4ed8}
.wx-tools{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.wx-tools .chip{min-height:42px}.wx-tools .chip.on{outline:2px solid #f59e0b}.wx-tl{width:100%;font-size:13px;opacity:.75;font-weight:600}.wx-opts .chip.on{outline:0;background:#2563eb;border-color:#2563eb;color:#fff}
.wx-regions{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px;margin-top:6px}
.wx-reg{display:grid;gap:2px;padding:12px;border-radius:14px;border:1px solid var(--line,#8883);background:var(--card,transparent);text-align:left;cursor:pointer;font:inherit;color:inherit}
.wx-reg b{font-size:15px}.wx-reg .wx-ic{font-size:26px}.wx-reg small{opacity:.75}.wx-src{font-size:12.5px;margin:12px 0 0}
.wx-time{font-size:15px}.wx-now{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}.wx-now span{padding:6px 11px;border-radius:999px;border:1px solid var(--line,#8883);font-size:13px}
.wx-ctl{position:absolute;left:12px;top:12px;display:grid;gap:6px;z-index:2}.wx-ctl button{width:40px;height:40px;border-radius:12px;border:0;background:rgba(10,14,30,.72);color:#fff;font-size:20px;line-height:1;cursor:pointer;display:grid;place-items:center;backdrop-filter:blur(6px)}.wx-ctl button[aria-pressed="true"]{background:#2563eb}.wx-ctl svg{width:20px;height:20px}
.wx-osm{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);padding:6px 12px;border-radius:999px;background:rgba(10,14,30,.68);color:#fff;font-size:12px;pointer-events:none;white-space:nowrap}.wx-osm:empty{display:none}
.wx-msg{position:absolute;inset:0;display:grid;place-items:center;color:#fff;padding:20px;text-align:center}
@media(max-width:700px){.wx-osm{bottom:auto;top:12px;left:auto;right:12px;transform:none}.wx-stats{bottom:64px}.wx-stage{height:55vh;border-radius:12px}.wx-card{top:auto;bottom:12px;right:12px}.wx-lab{font-size:11px;padding:4px 7px}}`;
    document.head.append(s);
  }

  function page() {
    css();
    const isDrive = S.mode !== 'map', isReal = S.mode === 'real';
    document.getElementById('app').innerHTML = `<div class="gm-page wx-page${isDrive ? ' wx-drive-on' : ''}" id="weather"><header class="dashboard-head gm-head"><h2>Weather</h2></header>
      <div class="wx-top"><div class="wx-top-l"><b id="wx-time" class="wx-time"></b><span class="mut" id="wx-upd" style="font-size:13px"></span></div>
        <div class="wx-modes" role="tablist" aria-label="Weather view">
          <button type="button" role="tab" class="wx-mode-btn${S.mode !== 'drive' ? ' on' : ''}" data-wx="mode" data-v="real" aria-selected="${S.mode !== 'drive'}">3D Map</button>
          <button type="button" role="tab" class="wx-mode-btn${S.mode === 'drive' ? ' on' : ''}" data-wx="mode" data-v="drive" aria-selected="${S.mode === 'drive'}">SG Drive</button>
        </div></div>
      <div class="wx-now" id="wx-now"></div>
      <div id="wx-map-wrap"${isDrive ? ' hidden' : ''}>
        <div class="wx-tools" role="group" aria-label="Pretend disasters"><b class="wx-tl">Pretend disasters</b>${TOOLS.map(([k, l]) => `<button type="button" class="chip" data-wx="tool" data-v="${k}" aria-pressed="false">${l}</button>`).join('')}
          <button type="button" class="chip" data-wx="rebuild">Rebuild</button><button type="button" class="chip" data-wx="mode" data-v="real">Zoom into the real city</button></div>
        <div class="wx-stage" id="wx-stage"><canvas id="wx-cv" aria-label="3D map of Singapore with the weather in each area"></canvas><div class="wx-labels" id="wx-labels"></div>
          <div class="wx-ctl" role="group" aria-label="Map controls"><button type="button" data-wx="me" title="Where am I" aria-label="Where am I" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg></button><button type="button" data-wx="zin" title="Zoom in" aria-label="Zoom in">+</button><button type="button" data-wx="zout" title="Zoom out" aria-label="Zoom out">−</button><button type="button" data-wx="home" title="Whole island" aria-label="Show the whole island">⌂</button></div><div class="wx-osm" id="wx-osm"></div><div class="wx-hint" id="wx-hint"></div><div class="wx-stats" id="wx-stats"></div><div class="wx-card" id="wx-card" hidden></div><div class="wx-msg" id="wx-msg">Loading the 3D map…</div></div>
        <div class="wx-tools wx-opts" role="group" aria-label="Map options"><b class="wx-tl">Map options</b><button type="button" class="chip${S.clouds ? ' on' : ''}" data-wx="clouds" aria-pressed="${S.clouds}">Show clouds</button><button type="button" class="chip${S.sound ? ' on' : ''}" data-wx="sound" aria-pressed="${S.sound}">Sound effects</button></div>
      </div>
      <div class="wx-drive-host" id="wx-drive-host"${isDrive ? '' : ' hidden'}></div>
      <div class="wx-regions" id="wx-regions"></div>
      <p class="mut wx-src">Weather from NEA (data.gov.sg): 2-hour forecast, rain gauges, lightning and wind, updated every 5 minutes. Sky &amp; SG Drive follow the live weather and time in Singapore. Satellite ground © Esri, Maxar, Earthstar Geographics; real 3D buildings &amp; streets from OpenStreetMap (© OpenStreetMap contributors). Your location stays on this device. The disasters are pretend.</p></div>`;
    $('weather').addEventListener('click', tap);
    drawPanels(); drawNow(); clock();
  }

  function drawPanels() {
    const box = $('wx-regions'); if (!box) return;
    if (S.err) { box.innerHTML = `<p class="mut">${esc(S.err)}</p>`; return; }
    if (!S.areas.length) { box.innerHTML = '<p class="mut">Getting the forecast…</p>'; return; }
    box.innerHTML = Object.entries(REGIONS).map(([r, name]) => {
      const list = S.areas.filter(a => a.reg === r); if (!list.length) return '';
      const count = {}; for (const a of list) count[a.k] = (count[a.k] || 0) + 1;
      const k = Object.entries(count).sort((a, b) => b[1] - a[1])[0][0], ts = list.map(a => a.t).filter(t => t != null);
      const t = ts.length ? (ts.reduce((a, b) => a + b, 0) / ts.length).toFixed(1) : '';
      const text = list.find(a => a.k === k).text;
      return `<button type="button" class="wx-reg" data-wx="region" data-v="${r}"><span class="wx-ic" aria-hidden="true">${icon(k)}</span><b>${name}</b><span>${esc(text)}${t ? ` · ${t}°C` : ''}</span><small>${list.length} areas</small></button>`;
    }).join('');
    const u = $('wx-upd'); if (u && S.at) u.textContent = 'Updated ' + new Date(S.at).toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Singapore' });
  }

  function clock() {
    const el = $('wx-time'); if (!el) return;
    const p = phaseNow(); el.textContent = new Date().toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Singapore' }) + ' · ' + PHASES[p][0] + ' in Singapore';
  }
  const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  function drawNow() {
    const el = $('wx-now'); if (!el) return;
    const wet = S.rain.filter(r => r.v > 0).sort((a, b) => b.v - a.v), out = [];
    if (S.rain.length) out.push(wet.length ? `🌧️ Raining now at ${wet.length} of ${S.rain.length} rain gauges · heaviest ${wet[0].name ? esc(wet[0].name) + ' ' : ''}(${wet[0].v} mm in 5 min)` : '☀️ No rain at any rain gauge right now');
    out.push(S.strikes.length ? `⚡ ${S.strikes.length} lightning strike${S.strikes.length > 1 ? 's' : ''} in the last 5 minutes` : '⚡ No lightning right now');
    if (S.wind) out.push(`💨 Wind ${Math.round(S.wind.kn * 1.852)} km/h from the ${COMPASS[Math.round(S.wind.deg / 45) % 8]}`);
    const ts = S.temps.map(t => t.v); if (ts.length) out.push(`🌡️ ${Math.min(...ts).toFixed(0)}–${Math.max(...ts).toFixed(0)}°C`);
    el.innerHTML = out.map(t => `<span>${t}</span>`).join('');
  }
  const nearest = (list, lon, lat) => { let b = null, d = 1e9; for (const x of list) { const e = Math.hypot(x.lon - lon, x.lat - lat); if (e < d) { d = e; b = x; } } return b ? { ...b, km: d * 111 } : null; };
  const areaNear = (lon, lat) => nearest(S.areas, lon, lat);
  function showCard(a) {
    const c = $('wx-card'); if (!c) return;
    if (!a) { c.hidden = true; S.sel = ''; return; }
    S.sel = a.name; c.hidden = false;
    c.innerHTML = `<button type="button" class="wx-close" data-wx="close" aria-label="Close">×</button><h3>${esc(a.name)}</h3><div class="wx-big" aria-hidden="true">${icon(a.k)}</div><p>${esc(a.text)}${a.t != null ? ` · ${a.t.toFixed(1)}°C` : ''}</p>${a.extra ? `<p style="margin-top:6px">${a.extra}</p>` : ''}<p style="opacity:.7;margin-top:4px">${REGIONS[a.reg]} · forecast for the next 2 hours</p><button type="button" class="wx-card-drive" data-wx="drive-here" data-lon="${a.lon}" data-lat="${a.lat}">🚗 Drive nearby</button>`;
  }

  const loadDriveScript = () => window.sgDriveMount
    ? Promise.resolve()
    : (driveLoadP ||= new Promise((ok, no) => {
        const s = document.createElement('script');
        s.src = DRIVE_JS;
        s.onload = () => ok();
        s.onerror = () => { s.remove(); driveLoadP = null; no(Error('Could not load SG Drive')); };
        document.head.append(s);
      }));

  const driveBridge = {
    getWeatherAt(lon, lat) {
      const a = areaNear(lon, lat);
      const g = nearest(S.rain, lon, lat);
      const nearLightning = S.strikes.some(x => Math.hypot(x.lon - lon, x.lat - lat) * 111 < 12);
      const gauges = S.rain.filter(r => r.v > 0).length;
      const rainAreas = S.areas.filter(x => x.k === 'rain' || x.k === 'storm').length;
      const islandWet = S.rain.length
        ? Math.min(1, gauges / Math.max(3, S.rain.length * 0.2))
        : S.areas.length ? Math.min(1, rainAreas / Math.max(3, S.areas.length * 0.25)) : 0;
      const localRaining = !!((g && g.v > 0 && g.km < 6) || (a && (a.k === 'rain' || a.k === 'storm')) || S.wetTest > 0.3);
      const storm = !!(nearLightning || (a && a.k === 'storm'));
      return {
        phase: phaseNow(),
        area: a,
        icon: a ? icon(a.k) : '',
        temp: a?.t ?? null,
        gauge: g,
        rainIntensity: S.wetTest != null ? S.wetTest : (g && g.v > 0 && g.km < 6 ? Math.min(1, 0.45 + g.v / 3) : localRaining ? 0.65 : islandWet * 0.4),
        raining: localRaining,
        storm,
        wind: S.wind
      };
    }
  };

  async function setMode(mode, opts = {}) {
    if (mode !== 'map' && mode !== 'drive' && mode !== 'real') return;
    if (mode === S.mode && !opts.force) {
      if (mode === 'drive' && opts.lon != null && opts.lat != null) driveCtl?.driveNear?.(opts.lon, opts.lat);
      return;
    }
    S.mode = mode;
    const pageEl = $('weather'), mapWrap = $('wx-map-wrap'), host = $('wx-drive-host');
    if (!pageEl || !mapWrap || !host) return;
    pageEl.classList.toggle('wx-drive-on', mode !== 'map');
    for (const b of pageEl.querySelectorAll('[data-wx="mode"]')) {
      if (!b.classList.contains('wx-mode-btn')) continue;
      const on = b.dataset.v === (mode === 'map' ? 'real' : mode);
      b.classList.toggle('on', on); b.setAttribute('aria-selected', on);
    }
    if (mode === 'real') {
      S.armed = ''; armUI();
      G?.dispose?.(); driveCtl?.unmount?.(); driveCtl = null;
      mapWrap.hidden = true; host.hidden = false;
      host.innerHTML = '<div class="wx-drive-loading">Starting Real 3D…</div>';
      try {
        if (!window.sgRealMount) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = REAL_JS; sc.onload = ok; sc.onerror = () => { sc.remove(); no(Error('load')); }; document.head.append(sc); });
        if (!$('weather') || S.mode !== 'real') return;
        driveCtl = window.sgRealMount(host, { bridge: driveBridge, onIsland: () => void setMode('map') });
      } catch {
        if ($('wx-drive-host') && S.mode === 'real') host.innerHTML = '<div class="wx-drive-loading">Real 3D could not load. Check your internet connection.</div>';
      }
      return;
    }
    if (mode === 'drive') {
      driveCtl?.unmount?.(); driveCtl = null;
      S.armed = ''; armUI();
      G?.dispose?.();
      mapWrap.hidden = true;
      host.hidden = false;
      host.innerHTML = '<div class="wx-drive-loading">Starting SG Drive…</div>';
      try {
        await loadDriveScript();
        if (!$('weather') || S.mode !== 'drive') return;
        driveCtl = window.sgDriveMount(host, { bridge: driveBridge, ...opts });
      } catch {
        if ($('wx-drive-host') && S.mode === 'drive') host.innerHTML = '<div class="wx-drive-loading">SG Drive could not load. Check your internet connection.</div>';
      }
      return;
    }
    driveCtl?.unmount?.(); driveCtl = null;
    host.hidden = true; host.innerHTML = '';
    mapWrap.hidden = false;
    const stage = $('wx-stage');
    if (stage) {
      const oldCv = $('wx-cv');
      if (oldCv) {
        const freshCv = document.createElement('canvas');
        freshCv.id = 'wx-cv';
        freshCv.setAttribute('aria-label', '3D map of Singapore with the weather in each area');
        oldCv.replaceWith(freshCv);
      }
      if (!$('wx-msg')) {
        const msg = document.createElement('div');
        msg.className = 'wx-msg'; msg.id = 'wx-msg'; msg.textContent = 'Loading the 3D map…';
        stage.append(msg);
      }
    }
    void start3d();
  }

  function hint(t) { const h = $('wx-hint'); if (h) h.textContent = t || ''; }

  function tap(e) {
    const b = e.target.closest('[data-wx]'); if (!b) return;
    const a = b.dataset.wx, v = b.dataset.v;
    if (a === 'mode') { void setMode(v); }
    else if (a === 'drive-here') { void setMode('drive', { lon: +b.dataset.lon, lat: +b.dataset.lat }); }
    else if (a === 'phase') { S.phase = v; for (const c of document.querySelectorAll('[data-wx="phase"]')) { c.classList.toggle('on', c.dataset.v === v); c.setAttribute('aria-selected', c.dataset.v === v); } drawPanels(); G?.setWeather(); driveCtl?.syncWeather?.(); if (S.sel) showCard(S.areas.find(x => x.name === S.sel)); }
    else if (a === 'tool') {
      audio();
      const t = TOOLS.find(x => x[0] === v);
      if (!t[2]) { S.armed = ''; armUI(); G?.fire(v); flashTool(b); return flash(t[3]); }
      const off = S.armed === v; S.armed = off ? '' : v; armUI(); if (off) flash(t[1] + ' cancelled');
    }
    else if (a === 'rebuild') { G?.rebuild(); S.armed = ''; armUI(); flashTool(b); flash('The city is rebuilt'); }
    else if (a === 'clouds') { S.clouds = !S.clouds; b.setAttribute('aria-pressed', S.clouds); b.classList.toggle('on', S.clouds); }
    else if (a === 'sound') { S.sound = !S.sound; b.setAttribute('aria-pressed', S.sound); b.classList.toggle('on', S.sound); }
    else if (a === 'region') {
      if (S.mode === 'real') return;
      if (S.mode === 'drive') {
        driveCtl?.setArea?.(REGION_DRIVE[v] || 'marina');
        $('wx-drive-host')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        return;
      }
      const list = S.areas.filter(x => x.reg === v); if (!list.length) return;
      const lon = list.reduce((s, x) => s + x.lon, 0) / list.length, lat = list.reduce((s, x) => s + x.lat, 0) / list.length;
      G?.fly(P(lon, lat), 24); $('wx-stage')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    else if (a === 'close') showCard(null);
    else if (a === 'zin' || a === 'zout') G?.zoom(a === 'zin' ? 0.55 : 1.8);
    else if (a === 'home') G?.fly([0, 0], PHONE ? 76 : 62, true);
    else if (a === 'me') locate(b);
  }
  let flashT = 0;
  function flash(t) { hint(t); clearTimeout(flashT); flashT = setTimeout(() => { if (!S.armed) hint(''); }, 3500); }
  function flashTool(b) { b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 700); }
  function armUI() {
    for (const c of document.querySelectorAll('[data-wx="tool"]')) { c.classList.toggle('on', c.dataset.v === S.armed); c.setAttribute('aria-pressed', c.dataset.v === S.armed); }
    $('wx-stage')?.classList.toggle('armed', !!S.armed);
    hint(S.armed ? TOOLS.find(x => x[0] === S.armed)[2] : '');
  }

  /* ---------- where am I (stays on this device) ---------- */
  function locate(b) {
    if (S.watch) { navigator.geolocation.clearWatch(S.watch); S.watch = 0; S.me = null; b.setAttribute('aria-pressed', 'false'); G?.me(null); showCard(null); hint(''); return; }
    if (!navigator.geolocation) return hint('This browser cannot share your location.');
    if (navigator.permissions) navigator.permissions.query({ name: 'geolocation' }).then(p => { if (p.state === 'denied' && S.watch) { navigator.geolocation.clearWatch(S.watch); S.watch = 0; b.setAttribute('aria-pressed', 'false'); hint('Location is blocked. Allow it for this site in your browser settings, then try again.'); } }).catch(() => { });
    b.setAttribute('aria-pressed', 'true'); hint('Finding you…'); let first = true;
    S.watch = navigator.geolocation.watchPosition(pos => {
      const { longitude: lon, latitude: lat, accuracy } = pos.coords;
      if (lon < 103.58 || lon > 104.1 || lat < 1.16 || lat > 1.48) { hint('You are outside Singapore, so you are not on this map.'); return; }
      S.me = { lon, lat, acc: accuracy }; G?.me(S.me, first);
      if (first) { first = false; hint(''); meCard(); }
    }, err => { S.watch = 0; b.setAttribute('aria-pressed', 'false'); hint(err.code === 1 ? 'Location is blocked. Allow it for this site in your browser settings, then try again.' : err.code === 2 ? 'Your location is off. Turn on Location in your device settings, then try again.' : 'Could not find you in time. Check that Location is on, then try again near a window.'); }, { enableHighAccuracy: true, maximumAge: 15000, timeout: 10000 });
  }
  function meCard() {
    if (!S.me) return; const { lon, lat } = S.me, a = areaNear(lon, lat); if (!a) return;
    const g = nearest(S.rain, lon, lat), st = S.strikes.filter(x => Math.hypot(x.lon - lon, x.lat - lat) * 111 < 8).length;
    const bits = [g ? (g.v > 0 ? `Raining now at the nearest rain gauge (${g.name ? esc(g.name) + ', ' : ''}${g.km.toFixed(1)} km away): ${g.v} mm in 5 min.` : `Dry at the nearest rain gauge (${g.name ? esc(g.name) + ', ' : ''}${g.km.toFixed(1)} km away).`) : '', st ? `⚡ ${st} lightning strike${st > 1 ? 's' : ''} within 8 km. Stay indoors.` : ''].filter(Boolean);
    showCard({ ...a, name: 'You are here · ' + a.name, extra: bits.join('<br>') });
  }

  /* ---------- sound (made on the device, no files) ---------- */
  let AC = null;
  function audio() { try { AC ||= new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { } }
  function boom(power = 1, crack = false) {
    if (!S.sound || !AC) return;
    const len = AC.sampleRate * (crack ? 1.2 : 1.8), buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, crack ? 4 : 2.2);
    const src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    src.buffer = buf; f.type = 'lowpass'; f.frequency.value = crack ? 2400 : 320 + 300 * power; g.gain.value = Math.min(0.9, 0.35 * power);
    src.connect(f).connect(g).connect(AC.destination); src.start();
  }

  /* ---------- procedural architectural & natural textures (no external texture assets needed) ---------- */
  function makeTextures(T) {
    const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
    const texOf = (c, repeat = true, srgb = true) => {
      const t = new T.CanvasTexture(c);
      if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; }
      if (srgb) t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = PHONE ? 2 : 4;
      return t;
    };
    const hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

    /* 4 tileable architectural facades + matching night emissive maps (each 4 storeys tall x 4 bays wide) */
    function facadePair(style) {
      const S = 256, rows = 4, cols = 4, rh = S / rows, cw = S / cols;
      const emit = mk(S, S, () => {});
      const ex = emit.getContext('2d');
      ex.fillStyle = '#000'; ex.fillRect(0, 0, S, S);
      const colC = mk(S, S, (g) => {
        if (style === 1) { // CBD glass curtain wall
          g.fillStyle = '#97b4ce'; g.fillRect(0, 0, S, S);
          for (let r = 0; r < rows; r++) {
            const y = r * rh;
            const gr = g.createLinearGradient(0, y, 0, y + rh);
            gr.addColorStop(0, '#d2e8fa'); gr.addColorStop(0.55, '#89b0d1'); gr.addColorStop(1, '#688fb3');
            g.fillStyle = gr; g.fillRect(0, y + 6, S, rh - 10);
            g.fillStyle = '#4e6275'; g.fillRect(0, y, S, 6);
            for (let c = 0; c < cols; c++) {
              const x = c * cw;
              g.fillStyle = 'rgba(240,250,255,0.34)';
              if (hash(r * 7 + c, 11) > 0.35) g.fillRect(x + 4, y + 9, cw - 8, rh * 0.32);
              g.fillStyle = '#485b6d'; g.fillRect(x, y, 3, rh);
              if (hash(r * 13 + c, 5) > 0.3) { ex.fillStyle = hash(r, c) > 0.5 ? '#ffe7aa' : '#cbe5ff'; ex.fillRect(x + 5, y + 8, cw - 10, rh - 14); }
            }
          }
        } else if (style === 2) { // Landed house / shophouse / school
          g.fillStyle = '#f7f2e9'; g.fillRect(0, 0, S, S);
          for (let r = 0; r < rows; r++) {
            const y = r * rh;
            g.fillStyle = 'rgba(130,115,96,0.12)'; g.fillRect(0, y, S, 4);
            for (let c = 0; c < cols; c++) {
              const x = c * cw;
              g.fillStyle = '#a8927c'; g.fillRect(x + 13, y + 16, cw - 26, rh - 26);
              g.fillStyle = '#556e82'; g.fillRect(x + 16, y + 19, cw - 32, rh - 32);
              g.fillStyle = 'rgba(215,238,255,0.4)'; g.fillRect(x + 17, y + 20, (cw - 34) * 0.48, rh - 34);
              if (hash(r * 19 + c, 3) > 0.42) { ex.fillStyle = '#ffd285'; ex.fillRect(x + 16, y + 19, cw - 32, rh - 32); }
            }
          }
        } else if (style === 3) { // Industrial / warehouse / carpark
          g.fillStyle = '#dfe3e7'; g.fillRect(0, 0, S, S);
          for (let x = 0; x < S; x += 8) { g.fillStyle = x % 16 === 0 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.07)'; g.fillRect(x, 0, 3, S); }
          for (let r = 0; r < rows; r++) {
            const y = r * rh;
            g.fillStyle = '#b4bcc4'; g.fillRect(0, y, S, 6);
            g.fillStyle = '#5a6e80'; g.fillRect(10, y + 16, S - 20, 11);
            if (r % 2 === 0) { ex.fillStyle = '#b7d4e8'; ex.fillRect(12, y + 17, S - 24, 9); }
          }
        } else { // HDB / Condo residential (sunlit concrete + clean slate-blue windows)
          g.fillStyle = '#f8f5ef'; g.fillRect(0, 0, S, S);
          for (let i = 0; i < 650; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,0.02)' : 'rgba(255,255,255,0.05)'; g.fillRect(hash(i, 1) * S, hash(i, 2) * S, 3, 2); }
          for (let r = 0; r < rows; r++) {
            const y = r * rh;
            g.fillStyle = '#e8e2d7'; g.fillRect(0, y, S, 7);
            g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, y + 7, S, 3);
            for (let c = 0; c < cols; c++) {
              const x = c * cw;
              // Crisp architectural window + subtle glass reflection + balcony ledge
              g.fillStyle = '#607b92'; g.fillRect(x + 11, y + 17, cw - 22, rh - 32);
              const wg = g.createLinearGradient(0, y + 17, 0, y + rh - 15);
              wg.addColorStop(0, 'rgba(182,218,244,0.52)'); wg.addColorStop(1, 'rgba(85,112,136,0.18)');
              g.fillStyle = wg; g.fillRect(x + 13, y + 19, cw - 26, rh - 36);
              g.fillStyle = '#eee9df'; g.fillRect(x + cw * 0.49, y + 17, 2, rh - 32);
              g.fillStyle = '#dad4c8'; g.fillRect(x + 10, y + rh - 13, cw - 20, 4);
              if (hash(r * 11 + c, 7) > 0.48) { ex.fillStyle = hash(r, c * 3) > 0.4 ? '#ffda8f' : '#ffe9bc'; ex.fillRect(x + 12, y + 18, cw - 24, rh - 34); }
            }
          }
        }
      });
      return { map: texOf(colC, true, true), emap: texOf(emit, true, true) };
    }

    const roofC = mk(256, 256, (g, S) => {
      g.fillStyle = '#d4cfc6'; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 1800; i++) {
        const v = hash(i, 9);
        g.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
        g.fillRect(hash(i, 3) * S, hash(i, 5) * S, 2 + v * 3, 2 + v * 3);
      }
      g.strokeStyle = 'rgba(0,0,0,0.07)'; g.lineWidth = 1;
      for (let k = 0; k < S; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, S); g.moveTo(0, k); g.lineTo(S, k); g.stroke(); }
    });

    /* tileable road surface textures (main roads with lane markings + side streets) */
    const roadTexOf = (dashed) => texOf(mk(128, 128, (g, S) => {
      g.fillStyle = '#8f949c'; g.fillRect(0, 0, S, S); // sidewalks/curbs on edges
      g.fillStyle = '#3b414a'; g.fillRect(10, 0, S - 20, S); // asphalt
      for (let i = 0; i < 700; i++) {
        g.fillStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
        g.fillRect(10 + hash(i, 1) * (S - 20), hash(i, 2) * S, 2, 2);
      }
      g.fillStyle = 'rgba(215,220,226,0.35)'; g.fillRect(12, 0, 2, S); g.fillRect(S - 14, 0, 2, S);
      if (dashed) {
        g.fillStyle = 'rgba(242,244,248,0.78)';
        for (let y = 8; y < S; y += 32) g.fillRect(S / 2 - 2, y, 4, 16);
      }
    }), true, true);

    /* seamless multi-harmonic sea normal map (non-grid diagonal wave frequencies) */
    const waterNormC = mk(512, 512, (g, S) => {
      const img = g.createImageData(S, S), d = img.data, tau = Math.PI * 2;
      const waves = [[3, 5, 0.14], [7, -4, 0.12], [-5, 9, 0.11], [11, 8, 0.09], [14, -13, 0.08], [-17, 15, 0.06], [23, -19, 0.05]];
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x / S * tau, v = y / S * tau;
        let dx = 0, dz = 0;
        for (let w = 0; w < waves.length; w++) {
          const [fx, fy, amp] = waves[w], ph = u * fx + v * fy + w * 1.3;
          dx += Math.cos(ph) * amp * (fx / 12);
          dz += Math.sin(ph) * amp * (fy / 12);
        }
        const nx = -dx * 0.55 + 0.5, ny = -dz * 0.55 + 0.5, nz = 0.96;
        const i = (y * S + x) * 4;
        d[i] = Math.max(0, Math.min(255, nx * 255)); d[i + 1] = Math.max(0, Math.min(255, ny * 255)); d[i + 2] = Math.max(0, Math.min(255, nz * 255)); d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });

    /* soft billowy wispy cloud sprite texture */
    const cloudC = mk(256, 128, (g, W, H) => {
      g.clearRect(0, 0, W, H);
      const puffs = [[128, 72, 68, 0.36], [78, 74, 48, 0.32], [178, 76, 46, 0.30], [108, 52, 46, 0.34], [150, 56, 42, 0.30], [46, 80, 32, 0.22], [208, 82, 30, 0.20]];
      for (const [cx, cy, r, a] of puffs) {
        const gr = g.createRadialGradient(cx, cy - r * 0.12, r * 0.08, cx, cy, r);
        gr.addColorStop(0, `rgba(255,255,255,${a})`);
        gr.addColorStop(0.55, `rgba(244,248,255,${a * 0.5})`);
        gr.addColorStop(1, 'rgba(240,246,255,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
      }
    });

    /* soft tropical tree canopy alpha/shade texture */
    const leafC = mk(64, 64, (g, S) => {
      const gr = g.createRadialGradient(26, 22, 4, 32, 32, 30);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.65, '#c8d6bf'); gr.addColorStop(1, '#7c8f76');
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 160; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)'; g.beginPath(); g.arc(hash(i, 4) * S, hash(i, 6) * S, 2 + hash(i, 8) * 3, 0, Math.PI * 2); g.fill(); }
    });

    return {
      facades: [0, 1, 2, 3].map(facadePair),
      roof: texOf(roofC, true, true),
      roadMain: roadTexOf(true),
      roadSide: roadTexOf(false),
      waterNorm: texOf(waterNormC, true, false),
      cloud: texOf(cloudC, false, true),
      leaf: texOf(leafC, false, true)
    };
  }

  /* ---------- 3D ---------- */
  async function start3d() {
    let T, Orbit, merge;
    try {
      T = await import(THREE_URL);
      [{ OrbitControls: Orbit }, { mergeGeometries: merge }] = await Promise.all([
        import(THREE_URL + '/examples/jsm/controls/OrbitControls.js'),
        import(THREE_URL + '/examples/jsm/utils/BufferGeometryUtils.js')
      ]);
    }
    catch { const m = $('wx-msg'); if (m) m.textContent = 'The 3D map could not load. Check your internet. The forecast cards below still work.'; return; }
    const stage = $('wx-stage'), cv = $('wx-cv'); if (!stage || !cv) return;
    let R;
    try { R = new T.WebGLRenderer({ canvas: cv, antialias: !PHONE, powerPreference: 'high-performance' }); if (!R.getContext()) throw 0; }
    catch { const m = $('wx-msg'); if (m) m.textContent = "The 3D map can't load on this device (3D graphics are turned off or not supported). The forecast cards below still work."; return; }
    $('wx-msg')?.remove();
    const Q = { max: Math.min(devicePixelRatio || 1, PHONE ? 1.5 : 1.75), sum: 0, n: 0 }; Q.pr = Math.min(Q.max, 1.25);
    R.setPixelRatio(Q.pr);
    R.shadowMap.enabled = !PHONE; R.shadowMap.type = T.PCFSoftShadowMap;
    R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.06;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, 0.03, 520);
    scene.fog = new T.FogExp2('#a8d4f8', 0.0044);
    cam.position.set(0, PHONE ? 54 : 38, PHONE ? 70 : 48);
    const ctl = new Orbit(cam, cv); ctl.enableDamping = true; ctl.dampingFactor = 0.08; ctl.minDistance = 0.45; ctl.maxDistance = 120; ctl.maxPolarAngle = 1.38; ctl.target.set(0, 0, 0);

    const texLib = makeTextures(T);
    const hemi = new T.HemisphereLight('#cfe9ff', '#3a4a3a', 0.9); scene.add(hemi);
    const sun = new T.DirectionalLight('#fff4e0', 1.7); sun.castShadow = !PHONE; sun.shadow.mapSize.set(PHONE ? 1024 : 2048, PHONE ? 1024 : 2048);
    sun.shadow.bias = -0.0004;
    Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 28, bottom: -28, near: 1, far: 180 }); scene.add(sun, sun.target);
    const LAND = 0.56, SEA = 0.22;

    /* atmospheric sky dome */
    const skyGeo = new T.SphereGeometry(280, 32, 20);
    const skyPos = skyGeo.attributes.position, skyCols = new Float32Array(skyPos.count * 3);
    skyGeo.setAttribute('color', new T.BufferAttribute(skyCols, 3));
    const skyDome = new T.Mesh(skyGeo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }));
    scene.add(skyDome);
    const sunDisc = new T.Mesh(new T.SphereGeometry(4.2, 16, 12), new T.MeshBasicMaterial({ color: '#fff3d1', fog: false, transparent: true, opacity: 0.92 }));
    scene.add(sunDisc);

    /* Web Mercator helpers for free aerial satellite imagery */
    const lon2tx = (lon, z) => ((lon + 180) / 360) * (1 << z);
    const lat2ty = (lat, z) => { const r = lat * Math.PI / 180; return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * (1 << z); };
    const tx2lon = (tx, z) => tx / (1 << z) * 360 - 180;
    const ty2lat = (ty, z) => Math.atan(Math.sinh(Math.PI * (1 - 2 * ty / (1 << z)))) * 180 / Math.PI;

    /* island + immediate procedural fallback ground + progressive z=12 satellite imagery */
    const shapeOf = pts => { const s = new T.Shape(); pts.forEach(([lo, la], i) => { const [x, z] = P(lo, la); i ? s.lineTo(x, -z) : s.moveTo(x, -z); }); return s; };
    const polys = [MAIN, ...ISLES].map(p => p.map(([lo, la]) => P(lo, la)));
    const inside = (x, z) => polys.some(poly => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; });
    const BASE_LON0 = 103.59, BASE_LON1 = 104.10, BASE_LATN = 1.48, BASE_LATS = 1.22;
    const [BX0, BZ0] = P(BASE_LON0, BASE_LATN), [BX1, BZ1] = P(BASE_LON1, BASE_LATS);
    const baseCv = document.createElement('canvas'); baseCv.width = PHONE ? 1024 : 1536; baseCv.height = PHONE ? 682 : 1024;
    const baseCtx = baseCv.getContext('2d');
    baseCtx.fillStyle = '#53734d'; baseCtx.fillRect(0, 0, baseCv.width, baseCv.height);
    for (let i = 0; i < 6000; i++) {
      const rx = ((i * 7919) % 997) / 997 * baseCv.width, ry = ((i * 6271) % 991) / 991 * baseCv.height;
      baseCtx.fillStyle = i % 3 === 0 ? 'rgba(130,145,120,0.22)' : i % 3 === 1 ? 'rgba(45,75,42,0.24)' : 'rgba(170,165,145,0.16)';
      baseCtx.fillRect(rx, ry, 8 + (i % 14), 6 + (i % 12));
    }
    const baseTex = new T.CanvasTexture(baseCv); baseTex.colorSpace = T.SRGBColorSpace; baseTex.anisotropy = PHONE ? 2 : 4;
    const landTop = new T.MeshStandardMaterial({ map: baseTex, color: '#ffffff', roughness: 0.92, metalness: 0.02 });
    const cliff = new T.MeshStandardMaterial({ color: '#6b7066', roughness: 0.96 });
    const geo = new T.ExtrudeGeometry([MAIN, ...ISLES].map(shapeOf), { depth: LAND, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.08, bevelSegments: 1, curveSegments: 1 });
    geo.rotateX(-Math.PI / 2);
    const gPos = geo.attributes.position, gNorm = geo.attributes.normal, gUv = geo.attributes.uv;
    for (let i = 0; i < gPos.count; i++) {
      if (gNorm.getY(i) > 0.5) {
        const vx = gPos.getX(i), vz = gPos.getZ(i);
        gUv.setXY(i, (vx - BX0) / (BX1 - BX0), 1 - (vz - BZ0) / (BZ1 - BZ0));
      } else gUv.setXY(i, 0, 0);
    }
    gUv.needsUpdate = true;
    const island = new T.Mesh(geo, [landTop, cliff]); island.receiveShadow = true; scene.add(island);
    const TOP = LAND + 0.04;

    /* shallow coastal water shelf around the island for natural shoreline transition */
    const shelfGeo = new T.ExtrudeGeometry([MAIN, ...ISLES].map(shapeOf), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.38, bevelSegments: 1, curveSegments: 1 });
    shelfGeo.rotateX(-Math.PI / 2);
    const shelfMat = new T.MeshStandardMaterial({ color: '#2b95ab', roughness: 0.35, transparent: true, opacity: 0.34 });
    const shelf = new T.Mesh(shelfGeo, shelfMat); shelf.position.y = SEA + 0.01; scene.add(shelf);

    /* paint z=13 Esri World Imagery onto the base island canvas for crisp island-wide aerial view */
    const satImgs = new Map();
    const fetchSatImg = (z, tx, ty) => {
      const k = `${z}/${tx}/${ty}`;
      if (satImgs.has(k)) return satImgs.get(k);
      const p = new Promise(res => {
        const img = new Image(); img.crossOrigin = 'anonymous';
        img.onload = () => res(img);
        img.onerror = () => res(null);
        img.src = SAT_URL(z, tx, ty);
      });
      satImgs.set(k, p); return p;
    };
    {
      const z = PHONE ? 12 : 13, tx0 = Math.floor(lon2tx(BASE_LON0, z)), tx1 = Math.floor(lon2tx(BASE_LON1, z));
      const ty0 = Math.floor(lat2ty(BASE_LATN, z)), ty1 = Math.floor(lat2ty(BASE_LATS, z));
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
        fetchSatImg(z, tx, ty).then(img => {
          if (!img || !$('weather')) return;
          const [px0, pz0] = P(tx2lon(tx, z), ty2lat(ty, z)), [px1, pz1] = P(tx2lon(tx + 1, z), ty2lat(ty + 1, z));
          const dx = (px0 - BX0) / (BX1 - BX0) * baseCv.width, dw = (px1 - px0) / (BX1 - BX0) * baseCv.width;
          const dy = (pz0 - BZ0) / (BZ1 - BZ0) * baseCv.height, dh = (pz1 - pz0) / (BZ1 - BZ0) * baseCv.height;
          baseCtx.drawImage(img, dx - 0.5, dy - 0.5, dw + 1, dh + 1);
          baseTex.needsUpdate = true;
        });
      }
    }

    /* sea with scrolling wave normal map */
    const seaGeo = new T.PlaneGeometry(260, 260, PHONE ? 70 : 110, PHONE ? 70 : 110); seaGeo.rotateX(-Math.PI / 2);
    texLib.waterNorm.repeat.set(10, 10);
    const seaMat = new T.MeshStandardMaterial({ color: '#1b6496', roughness: 0.25, metalness: 0.22, normalMap: texLib.waterNorm, normalScale: new T.Vector2(0.09, 0.09) });
    const sea = new T.Mesh(seaGeo, seaMat); sea.position.y = SEA; sea.receiveShadow = true; scene.add(sea);
    const seaPos = seaGeo.attributes.position, seaX = new Float32Array(seaPos.count), seaZ = new Float32Array(seaPos.count);
    for (let i = 0; i < seaPos.count; i++) { seaX[i] = seaPos.getX(i); seaZ[i] = seaPos.getZ(i); }

    /* land use, placed from a map of Singapore (simplified) for overview */
    const km = pts => pts.map(([lo, la]) => P(lo, la));
    const inPoly = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
    const CBD = P(103.851, 1.284);
    const TOWNS = [[103.945, 1.353], [103.928, 1.325], [103.950, 1.373], [103.905, 1.405], [103.895, 1.392], [103.888, 1.371], [103.845, 1.370], [103.848, 1.351], [103.850, 1.334], [103.836, 1.429], [103.786, 1.437], [103.820, 1.449], [103.745, 1.385], [103.770, 1.378], [103.750, 1.350], [103.705, 1.340], [103.765, 1.315], [103.805, 1.294], [103.822, 1.282], [103.885, 1.318], [103.870, 1.352], [103.905, 1.335], [103.690, 1.350]].map(([lo, la]) => P(lo, la));
    const RES = [[103.822, 1.343, 0.9, 0.5], [103.808, 1.372, 0.9, 0.45], [103.803, 1.400, 1.3, 0.55], [103.835, 1.412, 0.9, 0.4], [103.735, 1.428, 1.5, 0.55], [103.930, 1.341, 0.5, 0.35], [103.738, 1.315, 0.5, 0.9], [103.856, 1.2845, 0.42, 0.32]].map(([lo, la, rx, rz]) => [...P(lo, la), rx, rz]);
    const FOREST = km([[103.773, 1.366], [103.787, 1.393], [103.806, 1.412], [103.832, 1.408], [103.842, 1.380], [103.836, 1.346], [103.815, 1.333], [103.790, 1.343], [103.772, 1.352]]);
    const AIRPORT = km([[103.973, 1.330], [103.995, 1.322], [104.022, 1.355], [104.000, 1.388], [103.978, 1.372]]);
    const CHEM = km(ISLES[0]);
    const INDUSTRY = [[103.635, 1.315, 3.2], [103.700, 1.318, 2.2], [103.800, 1.458, 1.1], [103.972, 1.374, 1.1], [103.735, 1.300, 1.2]].map(([lo, la, r]) => [...P(lo, la), r]);
    const isWater = (x, z) => RES.some(([cx, cz, rx, rz]) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1);
    const zone = (x, z) => {
      if (!inside(x, z)) return ''; if (isWater(x, z)) return 'water'; if (inPoly(FOREST, x, z)) return 'forest'; if (inPoly(AIRPORT, x, z)) return 'airport'; if (inPoly(CHEM, x, z)) return 'chem';
      if (Math.hypot(x - CBD[0], z - CBD[1]) < 2.4) return 'cbd'; if (INDUSTRY.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) return 'industry';
      return TOWNS.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 1.35) ? 'hdb' : 'low';
    };
    const K = PHONE ? 0.55 : 1, list = [], rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
    const GLASS = ['#9fc3e0', '#7fa7c9', '#c9d6e3', '#5e86ad', '#e2e8ee', '#a9b9c9'], HDB = ['#f3efe6', '#efe4cf', '#e6ecef', '#f1dccb', '#dfe8d8', '#e9e2f0'], IND = ['#a7adb4', '#8e98a3', '#b9b2a6', '#7f9cb3', '#c4c9cf'], LOW = ['#d9b8a0', '#e8e2da', '#c78f73', '#ece6d8'];
    for (let n = 0, g = 0; n < 230 * K && g < 6000; g++) { const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * 2.4, x = CBD[0] + Math.cos(a) * d, z = CBD[1] + Math.sin(a) * d; if (zone(x, z) !== 'cbd') continue; const w = rnd(0.22, 0.42); list.push([x, z, w, w * rnd(0.8, 1.3), rnd(1.2, 2) + 4.6 * Math.max(0, 1 - d / 2.4) * Math.random(), Math.round(rnd(-1, 1)) * 0.2, pick(GLASS)]); n++; }
    for (const [cx, cz] of TOWNS) { const rot = Math.random() * 3.14, c = Math.cos(rot), s = Math.sin(rot); for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { if (Math.random() < (PHONE ? 0.6 : 0.3)) continue; const u = i * 0.42 + rnd(-0.06, 0.06), v = j * 0.36, x = cx + u * c - v * s, z = cz + u * s + v * c; if (!['hdb', 'low'].includes(zone(x, z))) continue; list.push([x, z, rnd(0.42, 0.6), 0.15, rnd(1.0, 1.7), -rot + (Math.random() < 0.25 ? 1.57 : 0), pick(HDB)]); } }
    for (let n = 0, g = 0; n < 170 * K && g < 6000; g++) { const [cx, cz, r] = pick(INDUSTRY), a = Math.random() * 6.28, d = Math.random() * r, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (zone(x, z) !== 'industry') continue; list.push([x, z, rnd(0.45, 0.9), rnd(0.35, 0.7), rnd(0.18, 0.42), Math.round(Math.random()) * 1.57, pick(IND)]); n++; }
    for (let n = 0, g = 0; n < 280 * K && g < 8000; g++) { const x = rnd(-24, 26), z = rnd(-14, 12); if (zone(x, z) !== 'low') continue; list.push([x, z, rnd(0.14, 0.22), rnd(0.14, 0.22), rnd(0.1, 0.24), 0, pick(LOW)]); n++; }
    const NB = list.length, N = NB;
    const B = { x: new Float32Array(N), z: new Float32Array(N), w: new Float32Array(N), d: new Float32Array(N), h: new Float32Array(N), ry: new Float32Array(N), y: new Float32Array(N), vx: new Float32Array(N), vy: new Float32Array(N), vz: new Float32Array(N), rx: new Float32Array(N), rz: new Float32Array(N), sx: new Float32Array(N), sz: new Float32Array(N), st: new Uint8Array(N), hid: new Uint8Array(N), burn: new Float32Array(N), base: [] };
    list.forEach(([x, z, w, d, h, ry], i) => { B.x[i] = x; B.z[i] = z; B.w[i] = w; B.d[i] = d; B.h[i] = h; B.ry[i] = ry; B.y[i] = TOP; });
    const boxG = new T.BoxGeometry(1, 1, 1); boxG.translate(0, 0.5, 0);
    const bMat = new T.MeshStandardMaterial({ map: texLib.facades[0].map, emissiveMap: texLib.facades[0].emap, roughness: 0.48, metalness: 0.22, emissive: '#ffd285', emissiveIntensity: 0 });
    const bld = new T.InstancedMesh(boxG, bMat, NB); bld.castShadow = !PHONE; bld.receiveShadow = !PHONE; scene.add(bld);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), eu = new T.Euler(), v3 = new T.Vector3(), sc = new T.Vector3(), col = new T.Color();
    list.forEach((b, i) => { B.base[i] = new T.Color(b[6]); bld.setColorAt(i, B.base[i]); });
    const setB = i => {
      const flat = B.st[i] === 2;
      eu.set(B.rx[i], B.ry[i], B.rz[i]); q.setFromEuler(eu); v3.set(B.x[i], B.y[i], B.z[i]); if (B.hid[i]) sc.set(1e-4, 1e-4, 1e-4); else sc.set(B.w[i], flat ? Math.min(B.h[i], 0.12) : B.h[i], B.d[i]);
      m4.compose(v3, q, sc); bld.setMatrixAt(i, m4);
    };
    for (let i = 0; i < NB; i++) setB(i);
    bld.instanceMatrix.needsUpdate = true;
    const moving = new Set();

    /* subtle overview expressways (hidden once real satellite/buildings take over on close zoom) */
    const roadMat = new T.MeshStandardMaterial({ color: '#454a52', roughness: 0.9, transparent: true, opacity: 0.65, emissive: '#ffb347', emissiveIntensity: 0 });
    const ROADS = [[[103.66, 1.335], [103.73, 1.335], [103.765, 1.330], [103.80, 1.326], [103.84, 1.325], [103.87, 1.330], [103.91, 1.336], [103.95, 1.346], [103.985, 1.360]],
      [[103.845, 1.282], [103.845, 1.310], [103.850, 1.340], [103.851, 1.370], [103.852, 1.392], [103.870, 1.410]],
      [[103.862, 1.288], [103.89, 1.297], [103.93, 1.306], [103.97, 1.320], [103.99, 1.342]],
      [[103.64, 1.318], [103.70, 1.312], [103.75, 1.302], [103.79, 1.290], [103.83, 1.276], [103.855, 1.276]],
      [[103.772, 1.338], [103.772, 1.380], [103.770, 1.430], [103.768, 1.445]],
      [[103.745, 1.395], [103.80, 1.412], [103.86, 1.402], [103.90, 1.386], [103.96, 1.372]],
      [[103.742, 1.340], [103.738, 1.385]], [[103.89, 1.300], [103.892, 1.350], [103.905, 1.400]]];
    const roadsArr = [];
    for (const r of ROADS) { const c = new T.CatmullRomCurve3(r.map(([lo, la]) => { const [x, z] = P(lo, la); return new T.Vector3(x, TOP + 0.02, z); })); const g = new T.TubeGeometry(c, r.length * 8, 0.055, 3, false); g.scale(1, 0.2, 1); const m = new T.Mesh(g, roadMat); m.position.y = TOP * 0.8 + 0.01; scene.add(m); roadsArr.push(m); }

    /* overview tropical forest canopy (rounded rain-tree crowns instead of pointy cones) */
    const treeG = new T.IcosahedronGeometry(0.18, 1); treeG.scale(1.15, 0.82, 1.15); treeG.translate(0, 0.14, 0);
    const TN = PHONE ? 550 : 1200, trees = new T.InstancedMesh(treeG, new T.MeshStandardMaterial({ map: texLib.leaf, color: '#ffffff', roughness: 0.92 }), TN), TX = [];
    for (let n = 0, g = 0; n < TN && g < 30000; g++) { const x = rnd(-24, 26), z = rnd(-14, 13), zz = zone(x, z); const ok = zz === 'forest' || (zz === 'low' && Math.random() < 0.06) || (inside(x, z) && (inPoly(km(ISLES[1]), x, z) || inPoly(km(ISLES[2]), x, z))); if (!ok) continue; const s = rnd(0.55, 1.15); m4.compose(v3.set(x, TOP, z), q.identity(), sc.set(s, s, s)); trees.setMatrixAt(n, m4); trees.setColorAt(n, col.setHSL(0.28 + rnd(-0.04, 0.04), 0.42, rnd(0.22, 0.36))); TX.push([x, z, s]); n++; }
    trees.count = TX.length; trees.castShadow = !PHONE; scene.add(trees);
    const flattenTrees = (x, z, r) => { let any = false; TX.forEach((t, i) => { if (t[2] && Math.hypot(t[0] - x, t[1] - z) < r) { t[2] = 0; m4.compose(v3.set(t[0], -5, t[1]), q.identity(), sc.set(0.01, 0.01, 0.01)); trees.setMatrixAt(i, m4); any = true; } }); if (any) trees.instanceMatrix.needsUpdate = true; };
    const regrowTrees = () => { TX.forEach((t, i) => { if (!t[2]) { t[2] = 1; m4.compose(v3.set(t[0], TOP, t[1]), q.identity(), sc.set(1, 1, 1)); trees.setMatrixAt(i, m4); } }); trees.instanceMatrix.needsUpdate = true; };

    /* landmarks and ships: they can be knocked over too */
    const L = [], mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.48, metalness: 0.22, ...o });
    const addL = (g, lon, lat, name, ship) => { const [x, z] = P(lon, lat); g.position.set(x, ship ? SEA : TOP, z); g.traverse(o => { if (o.isMesh) { o.castShadow = !PHONE; } }); scene.add(g); L.push({ g, name, x, z, y: g.position.y, ry: g.rotation.y, home: [x, g.position.y, z, g.rotation.y], st: 0, vx: 0, vy: 0, vz: 0, sx: 0, sz: 0, ship: !!ship, drift: ship ? rnd(0.15, 0.4) * (Math.random() < 0.5 ? 1 : -1) : 0, h: 1 }); return g; };
    { // Marina Bay Sands + SkyPark infinity pool + ArtScience Museum lotus
      const g = new T.Group(), mbsMat = mat('#d6e1ec', { map: texLib.facades[1].map, emissiveMap: texLib.facades[1].emap, emissive: '#ffd996', emissiveIntensity: 0, metalness: 0.5, roughness: 0.25 });
      for (let i = 0; i < 3; i++) { const t = new T.Mesh(new T.BoxGeometry(0.26, 2.55, 0.48), mbsMat); t.position.set((i - 1) * 0.42, 1.28, 0); g.add(t); }
      const sp = new T.Mesh(new T.BoxGeometry(1.82, 0.1, 0.44), mat('#dbe2ea', { metalness: 0.4 })); sp.position.set(0.14, 2.6, 0); g.add(sp);
      const pool = new T.Mesh(new T.BoxGeometry(1.05, 0.03, 0.16), mat('#39b7d6', { emissive: '#1e88a8', emissiveIntensity: 0.35, roughness: 0.15 })); pool.position.set(0.08, 2.66, 0.04); g.add(pool);
      const lotus = new T.Mesh(new T.CylinderGeometry(0.28, 0.12, 0.32, 10), mat('#f2f4f7', { roughness: 0.3 })); lotus.position.set(-0.95, 0.16, 0.32); g.add(lotus);
      g.rotation.y = 0.35; addL(g, 103.8607, 1.2834, 'Marina Bay Sands');
    }
    { const g = new T.Group(), ring = new T.Mesh(new T.TorusGeometry(0.75, 0.038, 6, 40), mat('#e9edf2')); ring.position.y = 1; g.add(ring); for (let i = 0; i < 16; i++) { const p = new T.Mesh(new T.BoxGeometry(0.06, 0.06, 0.12), mat('#9fd0ff')); const a = i / 16 * 6.28; p.position.set(Math.cos(a) * 0.75, 1 + Math.sin(a) * 0.75, 0); g.add(p); } const leg = new T.Mesh(new T.BoxGeometry(0.06, 1, 0.3), mat('#bfc7cf')); leg.position.y = 0.4; g.add(leg); g.rotation.y = 0.8; addL(g, 103.8634, 1.2893, 'Singapore Flyer'); }
    for (let i = 0; i < 6; i++) { const g = new T.Group(), c = new T.Mesh(new T.CylinderGeometry(0.16, 0.03, 0.75, 8), mat(['#b04ac4', '#d8579b', '#7a4fd1'][i % 3], { emissive: '#ff5fd2', emissiveIntensity: 0 })); c.position.y = 0.38; g.add(c); g.userData.glow = c; addL(g, 103.8636 + (i % 3) * 0.0016, 1.2810 + (i / 3 | 0) * 0.0013, 'Gardens by the Bay'); }
    { const g = new T.Group(), d1 = new T.Mesh(new T.SphereGeometry(0.45, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mat('#b7d8eb', { metalness: 0.45, roughness: 0.2 })), d2 = new T.Mesh(new T.SphereGeometry(0.36, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mat('#b7d8eb', { metalness: 0.45, roughness: 0.2 })); d1.scale.set(1.3, 0.65, 0.85); d2.scale.set(1.1, 0.8, 0.85); d2.position.set(0.75, 0, 0.2); g.add(d1, d2); addL(g, 103.8648, 1.2845, 'Gardens by the Bay Domes'); }
    { const g = new T.Group(), s = new T.Mesh(new T.CylinderGeometry(0.07, 0.1, 1.5, 8), mat('#e5e8ec')), top = new T.Mesh(new T.CylinderGeometry(0.22, 0.12, 0.2, 10), mat('#3d5a73', { metalness: 0.6 })); s.position.y = 0.75; top.position.y = 1.55; g.add(s, top); addL(g, 103.9893, 1.3521, 'Changi control tower'); }
    { const g = new T.Group(), hill = new T.Mesh(new T.ConeGeometry(1.6, 0.85, 20), mat('#396d34', { roughness: 1 })); hill.position.y = 0.42; g.add(hill); addL(g, 103.7764, 1.3541, 'Bukit Timah Hill'); L[L.length - 1].fixed = true; }
    for (let i = 0; i < (PHONE ? 14 : 26); i++) { const lo = rnd(103.675, 103.722), la = rnd(1.258, 1.284); if (!inPoly(CHEM, ...P(lo, la))) { i--; continue; } const g = new T.Group(), r = rnd(0.12, 0.22), t = new T.Mesh(new T.CylinderGeometry(r, r, rnd(0.2, 0.35), 14), mat(Math.random() < 0.7 ? '#e7e9ec' : '#c9cfd6')); t.position.y = 0.15; g.add(t); if (Math.random() < 0.2) { const ch = new T.Mesh(new T.CylinderGeometry(0.03, 0.04, 1.1, 6), mat('#c5534a')); ch.position.set(r + 0.05, 0.55, 0); g.add(ch); } addL(g, lo, la, 'Jurong Island'); }
    for (let i = 0; i < (PHONE ? 10 : 22); i++) { const g = new T.Group(), hull = new T.Mesh(new T.BoxGeometry(0.9, 0.16, 0.24), mat(pick(['#7a2b25', '#1f2c3a', '#2f4f6b', '#3a3a3a']))); hull.position.y = 0.04; const deck = new T.Mesh(new T.BoxGeometry(0.2, 0.18, 0.2), mat('#f2f2f2')); deck.position.set(-0.3, 0.2, 0); g.add(hull, deck); if (Math.random() < 0.6) { const box = new T.Mesh(new T.BoxGeometry(0.5, 0.1, 0.2), mat(pick(['#d9822b', '#3a7ab8', '#c23b3b', '#3b9b5a']))); box.position.set(0.1, 0.16, 0); g.add(box); } const south = Math.random() < 0.75; addL(g, south ? rnd(103.62, 104.05) : rnd(104.05, 104.12), south ? rnd(1.205, 1.245) : rnd(1.27, 1.38), 'Ship', true); }
    const NL = L.length;

    /* ---------- close-up satellite imagery tiles (z=15, z=16, z=17) + realistic 3D tropical trees ---------- */
    const satGroup = new T.Group(); scene.add(satGroup);
    const satTiles = new Map(), MAX_SAT = PHONE ? 56 : 110;
    const nonIdx = g => g.index ? g.toNonIndexed() : g;
    const realTrunkG = (() => {
      const t0 = new T.CylinderGeometry(0.0013, 0.0026, 0.014, 5); t0.translate(0, 0.007, 0);
      const b1 = new T.CylinderGeometry(0.0007, 0.0011, 0.006, 4); b1.rotateZ(0.55); b1.translate(-0.0018, 0.0128, 0);
      const b2 = new T.CylinderGeometry(0.0007, 0.0011, 0.006, 4); b2.rotateZ(-0.52); b2.rotateY(1.9); b2.translate(0.0016, 0.0128, 0.0010);
      return merge([nonIdx(t0), nonIdx(b1), nonIdx(b2)], false);
    })();
    const realCrownG = (() => {
      const puffs = [[0, 0.0188, 0, 0.0095, 0.72], [-0.0056, 0.0160, 0.0030, 0.0072, 0.68], [0.0058, 0.0164, -0.0024, 0.0070, 0.68], [0.0008, 0.0155, -0.0056, 0.0065, 0.66]];
      const parts = puffs.map(([px, py, pz, r, sy]) => {
        const g = nonIdx(new T.IcosahedronGeometry(r, 1));
        g.scale(1.12, sy, 1.12); g.translate(px, py, pz);
        const pos = g.attributes.position, cols = new Float32Array(pos.count * 3);
        for (let i = 0; i < pos.count; i++) {
          const yk = Math.max(0.68, Math.min(1.10, (pos.getY(i) - 0.009) / 0.015));
          cols[i * 3] = yk; cols[i * 3 + 1] = yk * 1.04; cols[i * 3 + 2] = yk * 0.90;
        }
        g.setAttribute('color', new T.BufferAttribute(cols, 3));
        return g;
      });
      return merge(parts, false);
    })();
    const realTrunkMat = new T.MeshStandardMaterial({ color: '#6e513b', roughness: 0.94, metalness: 0 });
    const realCrownMat = new T.MeshStandardMaterial({ map: texLib.leaf, vertexColors: true, roughness: 0.88, metalness: 0.02 });
    const satScratch = document.createElement('canvas'); satScratch.width = satScratch.height = 64;
    const satScratchCtx = satScratch.getContext('2d', { willReadFrequently: true });

    function makeTileMask(x0, z0, x1, z1) {
      if (inside(x0, z0) && inside(x1, z0) && inside(x0, z1) && inside(x1, z1)) return null;
      const mc = document.createElement('canvas'); mc.width = mc.height = 48;
      const mx = mc.getContext('2d'), img = mx.createImageData(48, 48), d = img.data;
      for (let py = 0; py < 48; py++) for (let px = 0; px < 48; px++) {
        const wx = x0 + (px + 0.5) / 48 * (x1 - x0), wz = z0 + (py + 0.5) / 48 * (z1 - z0);
        const on = inside(wx, wz) ? 255 : 0;
        const i = (py * 48 + px) * 4; d[i] = d[i + 1] = d[i + 2] = on; d[i + 3] = 255;
      }
      mx.putImageData(img, 0, 0);
      const t = new T.CanvasTexture(mc); t.minFilter = T.LinearFilter; return t;
    }

    function buildTreeInstanced(pts, parent) {
      if (!pts.length) return null;
      const trunks = new T.InstancedMesh(realTrunkG, realTrunkMat, pts.length);
      const crowns = new T.InstancedMesh(realCrownG, realCrownMat, pts.length);
      trunks.castShadow = !PHONE; crowns.castShadow = !PHONE; crowns.receiveShadow = !PHONE;
      pts.forEach((p, idx) => {
        const [wx, wz, s, tint] = p, ry = ((wx * 131 + wz * 257) % 6.28);
        const sy = s * (0.88 + ((idx * 37) % 10) * 0.045);
        const sx = s * (0.85 + ((idx * 53) % 10) * 0.042);
        eu.set(0, ry, 0); q.setFromEuler(eu);
        m4.compose(v3.set(wx, TOP, wz), q, sc.set(sx, sy, sx));
        trunks.setMatrixAt(idx, m4); crowns.setMatrixAt(idx, m4);
        crowns.setColorAt(idx, col.setHSL(0.27 + (((idx * 17) % 9) - 4) * 0.01, 0.54, 0.40 + Math.min(0.14, (tint || 0.2) * 0.24)));
      });
      trunks.instanceMatrix.needsUpdate = true;
      crowns.instanceMatrix.needsUpdate = true;
      if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
      parent.add(trunks, crowns);
      return { trunks, crowns, pts };
    }

    function clearSatTrees(entry) {
      if (!entry.trees) return;
      satGroup.remove(entry.trees.trunks, entry.trees.crowns);
      entry.trees.trunks.dispose(); entry.trees.crowns.dispose();
      entry.trees = null;
    }

    function pointBlockedByOsm(wx, wz) {
      for (const t of tiles.values()) {
        if (!t.box || wx < t.box[0] || wx > t.box[2] || wz < t.box[1] || wz > t.box[3]) continue;
        if (t.hasEnv) return true; // OSM tile handles its own accurate trees
      }
      return !!realAt(wx, wz);
    }

    function spawnSatTrees(entry, img) {
      if (!img || !$('weather')) return;
      clearSatTrees(entry);
      try { satScratchCtx.drawImage(img, 0, 0, 64, 64); } catch { return; }
      const px = satScratchCtx.getImageData(0, 0, 64, 64).data;
      const [x0, z0, x1, z1] = entry.box, pts = [];
      for (let py = 2; py < 62; py += 3) for (let pxI = 2; pxI < 62; pxI += 3) {
        const i = (py * 64 + pxI) * 4, r = px[i], g = px[i + 1], b = px[i + 2];
        if (g > r * 1.15 && g > b * 1.28 && (g - b) > 14 && r > 18 && g > 42 && g < 158) {
          const wx = x0 + ((pxI + (Math.random() - 0.5) * 2) / 64) * (x1 - x0);
          const wz = z0 + ((py + (Math.random() - 0.5) * 2) / 64) * (z1 - z0);
          if (!inside(wx, wz) || pointBlockedByOsm(wx, wz)) continue;
          pts.push([wx, wz, 0.72 + Math.random() * 0.75, (g - r) / 100, true]);
        }
      }
      const cap = PHONE ? 45 : 85;
      if (pts.length > cap) { pts.sort(() => Math.random() - 0.5); pts.length = cap; }
      entry.trees = buildTreeInstanced(pts, satGroup);
      entry.img = img;
    }

    function wantSat(camD) {
      if (camD > 24) return;
      const levels = camD < 5.2 ? [15, 16, 17] : camD < 12 ? [15, 16] : [15];
      const lon = ctl.target.x / 111 + 103.82, lat = -ctl.target.z / 111 + 1.355;
      for (const z of levels) {
        const cx = Math.floor(lon2tx(lon, z)), cy = Math.floor(lat2ty(lat, z));
        const rad = z === 15 ? 2 : 1;
        for (let dj = -rad; dj <= rad; dj++) for (let di = -rad; di <= rad; di++) {
          const tx = cx + di, ty = cy + dj, k = `${z}/${tx}/${ty}`;
          if (satTiles.has(k)) { satTiles.get(k).used = performance.now(); continue; }
          const [x0, z0] = P(tx2lon(tx, z), ty2lat(ty, z)), [x1, z1] = P(tx2lon(tx + 1, z), ty2lat(ty + 1, z));
          if (![[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]].some(([x, zz]) => inside(x, zz))) {
            satTiles.set(k, { empty: true, used: performance.now() }); continue;
          }
          const entry = { box: [x0, z0, x1, z1], used: performance.now(), mesh: null, trees: null, img: null, z };
          satTiles.set(k, entry);
          fetchSatImg(z, tx, ty).then(img => {
            if (!img || !$('weather') || !satTiles.has(k)) return;
            const tex = new T.Texture(img); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = PHONE ? 2 : 4; tex.needsUpdate = true;
            const mask = makeTileMask(x0, z0, x1, z1);
            const matT = new T.MeshStandardMaterial({
              map: tex, alphaMap: mask, transparent: !!mask, alphaTest: mask ? 0.15 : 0,
              roughness: 0.92, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: z === 17 ? -3 : z === 16 ? -2 : -1, polygonOffsetUnits: -1
            });
            const g = new T.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2);
            const m = new T.Mesh(g, matT); m.position.set((x0 + x1) / 2, TOP + (z === 17 ? 0.0009 : z === 16 ? 0.0006 : 0.0003), (z0 + z1) / 2); m.receiveShadow = true;
            satGroup.add(m); entry.mesh = m;
            if (z === 15) spawnSatTrees(entry, img);
          });
        }
      }
      if (satTiles.size > MAX_SAT) {
        const old = [...satTiles.entries()].filter(([, v]) => !v.empty).sort((a, b) => a[1].used - b[1].used);
        while (satTiles.size > MAX_SAT && old.length) {
          const [ek, ev] = old.shift();
          if (ev.mesh) { satGroup.remove(ev.mesh); ev.mesh.geometry.dispose(); ev.mesh.material.map?.dispose(); ev.mesh.material.alphaMap?.dispose(); ev.mesh.material.dispose(); }
          clearSatTrees(ev);
          satTiles.delete(ek);
        }
      }
    }

    /* ---------- real textured 3D buildings & environment (roads, waterways, parks, trees) from OpenFreeMap vector tiles ---------- */
    const OFM_PLANET = 'https://tiles.openfreemap.org/planet';
    const OFM_FALLBACK = 'https://tiles.openfreemap.org/planet/20261227_080001_pt/{z}/{x}/{y}.pbf';
    const VX = 2 / 1000, MAX_OSM_TILES = PHONE ? 9 : 16, tiles = new Map(), real = new T.Group(), realEnv = new T.Group();
    scene.add(realEnv, real);
    const wallMats = texLib.facades.map((f, idx) => new T.MeshStandardMaterial({
      map: f.map, emissiveMap: f.emap, vertexColors: true,
      roughness: idx === 1 ? 0.24 : 0.60, metalness: idx === 1 ? 0.46 : 0.08,
      emissive: '#ffd58c', emissiveIntensity: 0
    }));
    const roofMat = new T.MeshStandardMaterial({ map: texLib.roof, vertexColors: true, roughness: 0.86, metalness: 0.05 });
    const envMats = {
      park: new T.MeshStandardMaterial({ color: '#3b7d39', roughness: 0.95, transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }),
      pitch: new T.MeshStandardMaterial({ color: '#2f8245', roughness: 0.90, polygonOffset: true, polygonOffsetFactor: -2 }),
      sand: new T.MeshStandardMaterial({ color: '#e2d0a2', roughness: 0.94, polygonOffset: true, polygonOffsetFactor: -1 }),
      canalBank: new T.MeshStandardMaterial({ color: '#9aa2ab', roughness: 0.90, polygonOffset: true, polygonOffsetFactor: -2 }),
      water: new T.MeshStandardMaterial({ color: '#1b719d', roughness: 0.14, metalness: 0.32, normalMap: texLib.waterNorm, normalScale: new T.Vector2(0.08, 0.08), polygonOffset: true, polygonOffsetFactor: -3 }),
      pool: new T.MeshStandardMaterial({ color: '#32add8', roughness: 0.12, metalness: 0.25, normalMap: texLib.waterNorm, normalScale: new T.Vector2(0.05, 0.05), polygonOffset: true, polygonOffsetFactor: -3 }),
      roadMain: new T.MeshStandardMaterial({ map: texLib.roadMain, roughness: 0.84, metalness: 0.04, polygonOffset: true, polygonOffsetFactor: -4 }),
      roadSide: new T.MeshStandardMaterial({ map: texLib.roadSide, roughness: 0.88, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -4 }),
      rail: new T.MeshStandardMaterial({ color: '#5c616a', roughness: 0.72, metalness: 0.28, polygonOffset: true, polygonOffsetFactor: -5 }),
      bridge: new T.MeshStandardMaterial({ color: '#b7bec6', roughness: 0.86 }),
      lampPole: new T.MeshStandardMaterial({ color: '#394048', roughness: 0.7, metalness: 0.4 }),
      lampHead: new T.MeshStandardMaterial({ color: '#e8edf2', emissive: '#ffcf70', emissiveIntensity: 0, roughness: 0.3 })
    };
    const lampPoleG = new T.CylinderGeometry(0.0005, 0.0008, 0.011, 5); lampPoleG.translate(0, 0.0055, 0);
    const lampHeadG = new T.SphereGeometry(0.0012, 6, 5); lampHeadG.translate(0, 0.0115, 0);
    let osmBusy = 0, osmFail = 0, ofmTemplate = '';
    const getOfmTpl = () => ofmTemplate ? Promise.resolve(ofmTemplate) : fetch(OFM_PLANET, { signal: AbortSignal.timeout(5000) }).then(r => r.json()).then(j => (ofmTemplate = j?.tiles?.[0] || OFM_FALLBACK)).catch(() => (ofmTemplate = OFM_FALLBACK));
    const HW_W = { motorway: 0.0085, trunk: 0.0075, primary: 0.0062, secondary: 0.0052, tertiary: 0.0044, minor: 0.0034, service: 0.0024, path: 0.0016, track: 0.0022 };
    const ORDER = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];

    function disposeTile(t) {
      if (t.meshes) { for (const m of t.meshes) { real.remove(m); m.geometry.dispose(); } t.meshes = null; }
      if (t.envMeshes) { for (const m of t.envMeshes) { realEnv.remove(m); m.geometry.dispose(); } t.envMeshes = null; }
      if (t.trees) { realEnv.remove(t.trees.trunks, t.trees.crowns); t.trees.trunks.dispose(); t.trees.crowns.dispose(); t.trees = null; }
      if (t.lamps) { realEnv.remove(t.lamps.poles, t.lamps.heads); t.lamps.poles.dispose(); t.lamps.heads.dispose(); t.lamps = null; }
    }

    function wantTiles(camD) {
      const o = $('wx-osm'); if (!o) return;
      if (camD > 18) { o.textContent = camD < 40 ? 'Zoom in more to see real 3D buildings & streets' : ''; return; }
      const lon = ctl.target.x / 111 + 103.82, lat = -ctl.target.z / 111 + 1.355;
      const ci = Math.floor(lon2tx(lon, 14)), cj = Math.floor(lat2ty(lat, 14));
      if (osmFail > 6) { o.textContent = 'Real buildings are not loading now. Try later.'; return; }
      const nowMs = performance.now();
      for (const [di, dj] of ORDER) {
        const i = ci + di, j = cj + dj, k = i + ',' + j;
        if (tiles.has(k)) { tiles.get(k).used = nowMs; continue; }
        const [x0, z0] = P(tx2lon(i, 14), ty2lat(j, 14)), [x1, z1] = P(tx2lon(i + 1, 14), ty2lat(j + 1, 14));
        if (![[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]].some(([x, z]) => inside(x, z) || inPoly(CHEM, x, z))) { tiles.set(k, { list: [], used: nowMs }); continue; }
        if (osmBusy >= 4) { o.textContent = 'Loading real 3D city & environment…'; break; }
        void loadTile(i, j, k, [x0, z0, x1, z1]);
      }
      if (tiles.size > MAX_OSM_TILES) {
        const evict = [...tiles.entries()].filter(([, v]) => !v.loading && v.box).sort((a, b) => (a[1].used || 0) - (b[1].used || 0));
        while (tiles.size > MAX_OSM_TILES && evict.length) {
          const [ek, ev] = evict.shift();
          disposeTile(ev);
          const [x0, z0, x1, z1] = ev.box;
          let restored = false;
          for (let n = 0; n < NB; n++) if (B.hid[n] && B.x[n] >= x0 && B.x[n] <= x1 && B.z[n] >= z0 && B.z[n] <= z1) { B.hid[n] = 0; setB(n); restored = true; }
          if (restored) bld.instanceMatrix.needsUpdate = true;
          for (const l of L) if (l.hid && l.x >= x0 && l.x <= x1 && l.z >= z0 && l.z <= z1) { l.hid = false; }
          tiles.delete(ek);
        }
      }
      o.textContent = osmBusy ? 'Loading real 3D city & environment…' : '';
    }

    function decodeMVT(buf) {
      const u8 = new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), td = new TextDecoder();
      const varint = p => { let r = 0, s = 0; while (p.i < p.end) { const b = u8[p.i++]; r |= (b & 127) * (2 ** s); s += 7; if (b < 128) break; } return r; };
      const skip = (p, wt) => { if (wt === 0) varint(p); else if (wt === 1) p.i += 8; else if (wt === 2) p.i += varint(p); else if (wt === 5) p.i += 4; };
      const zig = n => (n & 1) ? -((n >>> 1) + 1) : (n >>> 1);
      const layers = {}, p = { i: 0, end: u8.length };
      while (p.i < p.end) {
        const tag = varint(p), wt = tag & 7, fn = tag >>> 3;
        if (fn === 3 && wt === 2) {
          const len = varint(p), end = p.i + len, lp = { i: p.i, end };
          let name = '', extent = 4096; const keys = [], vals = [], rawFeats = [];
          while (lp.i < end) {
            const lt = varint(lp), lwt = lt & 7, lf = lt >>> 3;
            if (lf === 1 && lwt === 2) { const l = varint(lp); name = td.decode(u8.subarray(lp.i, lp.i + l)); lp.i += l; }
            else if (lf === 3 && lwt === 2) { const l = varint(lp); keys.push(td.decode(u8.subarray(lp.i, lp.i + l))); lp.i += l; }
            else if (lf === 4 && lwt === 2) {
              const l = varint(lp), ve = lp.i + l; let v = null;
              while (lp.i < ve) {
                const vt = varint(lp), vwt = vt & 7, vf = vt >>> 3;
                if (vf === 1 && vwt === 2) { const sl = varint(lp); v = td.decode(u8.subarray(lp.i, lp.i + sl)); lp.i += sl; }
                else if (vf === 2 && vwt === 5) { v = dv.getFloat32(lp.i, true); lp.i += 4; }
                else if (vf === 3 && vwt === 1) { v = dv.getFloat64(lp.i, true); lp.i += 8; }
                else if ((vf === 4 || vf === 5) && vwt === 0) v = varint(lp);
                else if (vf === 6 && vwt === 0) v = zig(varint(lp));
                else if (vf === 7 && vwt === 0) v = !!varint(lp);
                else skip(lp, vwt);
              }
              vals.push(v);
            } else if (lf === 5 && lwt === 0) extent = varint(lp);
            else if (lf === 2 && lwt === 2) {
              const l = varint(lp), fe = lp.i + l, tags = []; let type = 0, geom = [];
              while (lp.i < fe) {
                const ft = varint(lp), fwt = ft & 7, ff = ft >>> 3;
                if (ff === 2 && fwt === 2) { const tl = varint(lp), te = lp.i + tl; while (lp.i < te) tags.push(varint(lp)); }
                else if (ff === 3 && fwt === 0) type = varint(lp);
                else if (ff === 4 && fwt === 2) { const gl = varint(lp), ge = lp.i + gl; while (lp.i < ge) geom.push(varint(lp)); }
                else skip(lp, fwt);
              }
              rawFeats.push({ type, tags, geom });
            } else skip(lp, lwt);
          }
          const feats = rawFeats.map(f => {
            const props = {};
            for (let i = 0; i < f.tags.length; i += 2) props[keys[f.tags[i]]] = vals[f.tags[i + 1]];
            return { type: f.type, props, geom: f.geom };
          });
          layers[name] = { extent, feats }; p.i = end;
        } else skip(p, wt);
      }
      return layers;
    }

    function decodeMvtCoords(geom, tx, ty, extent) {
      let i = 0, mx = 0, my = 0; const groups = []; let cur = null;
      const zig = n => (n & 1) ? -((n >>> 1) + 1) : (n >>> 1);
      while (i < geom.length) {
        const cmdInt = geom[i++], cmd = cmdInt & 7, count = cmdInt >>> 3;
        if (cmd === 1) {
          for (let k = 0; k < count; k++) { mx += zig(geom[i++]); my += zig(geom[i++]); cur = [[mx, my]]; groups.push(cur); }
        } else if (cmd === 2) {
          for (let k = 0; k < count; k++) { mx += zig(geom[i++]); my += zig(geom[i++]); cur?.push([mx, my]); }
        }
      }
      return groups.map(ring => ring.map(([x, y]) => P(tx2lon(tx + x / extent, 14), ty2lat(ty + y / extent, 14))));
    }

    function splitPolysWithHoles(rings) {
      const polysOut = []; let cur = null;
      for (const r of rings) {
        if (r.length < 3) continue;
        // In world XZ (where x east, z south), clockwise in MVT becomes positive signed area in (x, z)
        let area = 0;
        for (let i = 0, j = r.length - 1; i < r.length; j = i++) area += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]);
        if (area >= 0 || !cur) { cur = { outer: r, holes: [] }; polysOut.push(cur); }
        else cur.holes.push(r);
      }
      return polysOut;
    }

    function buildRibbon(pts, halfW, yOff, vScale = 45, bridge = false) {
      if (pts.length < 2) return null;
      const clean = [pts[0]];
      for (let i = 1; i < pts.length; i++) if (Math.hypot(pts[i][0] - clean[clean.length - 1][0], pts[i][1] - clean[clean.length - 1][1]) > 1e-5) clean.push(pts[i]);
      if (clean.length < 2) return null;
      const n = clean.length, left = [], right = [], dist = [0];
      for (let i = 1; i < n; i++) dist.push(dist[i - 1] + Math.hypot(clean[i][0] - clean[i - 1][0], clean[i][1] - clean[i - 1][1]));
      for (let i = 0; i < n; i++) {
        let nx = 0, nz = 0;
        if (i === 0) {
          const dx = clean[1][0] - clean[0][0], dz = clean[1][1] - clean[0][1], l = Math.hypot(dx, dz) || 1;
          nx = -dz / l; nz = dx / l;
        } else if (i === n - 1) {
          const dx = clean[n - 1][0] - clean[n - 2][0], dz = clean[n - 1][1] - clean[n - 2][1], l = Math.hypot(dx, dz) || 1;
          nx = -dz / l; nz = dx / l;
        } else {
          const dx1 = clean[i][0] - clean[i - 1][0], dz1 = clean[i][1] - clean[i - 1][1], l1 = Math.hypot(dx1, dz1) || 1;
          const dx2 = clean[i + 1][0] - clean[i][0], dz2 = clean[i + 1][1] - clean[i][1], l2 = Math.hypot(dx2, dz2) || 1;
          const n1x = -dz1 / l1, n1z = dx1 / l1, n2x = -dz2 / l2, n2z = dx2 / l2;
          let mx = n1x + n2x, mz = n1z + n2z, ml = Math.hypot(mx, mz);
          if (ml < 1e-4) { mx = n1x; mz = n1z; ml = 1; } else { mx /= ml; mz /= ml; }
          const scM = Math.min(1.5, 1 / Math.max(0.45, mx * n1x + mz * n1z));
          nx = mx * scM; nz = mz * scM;
        }
        left.push([clean[i][0] + nx * halfW, clean[i][1] + nz * halfW]);
        right.push([clean[i][0] - nx * halfW, clean[i][1] - nz * halfW]);
      }
      const pos = [], nrm = [], uv = [];
      for (let i = 0; i < n - 1; i++) {
        const l0 = left[i], r0 = right[i], l1 = left[i + 1], r1 = right[i + 1], v0 = dist[i] * vScale, v1 = dist[i + 1] * vScale;
        pos.push(l0[0], yOff, l0[1], r0[0], yOff, r0[1], l1[0], yOff, l1[1]);
        uv.push(0, v0, 1, v0, 0, v1);
        pos.push(l1[0], yOff, l1[1], r0[0], yOff, r0[1], r1[0], yOff, r1[1]);
        uv.push(0, v1, 1, v0, 1, v1);
        for (let k = 0; k < 6; k++) nrm.push(0, 1, 0);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      if (!bridge) return g;
      // Add subtle bridge deck underside + support piers
      const extra = [g];
      for (let i = 1; i < n - 1; i += 2) {
        const p = nonIdx(new T.CylinderGeometry(0.0014, 0.0018, yOff, 5));
        p.translate(clean[i][0], yOff * 0.5, clean[i][1]);
        extra.push(p);
      }
      return extra;
    }

    function buildFlatPoly(pts, yOff, uvScale = 20, holes = []) {
      if (pts.length < 3) return null;
      try {
        const sh = new T.Shape();
        pts.forEach(([x, z], n) => n ? sh.lineTo(x, -z) : sh.moveTo(x, -z));
        for (const hr of holes) {
          if (hr.length < 3) continue;
          const hp = new T.Path(); hr.forEach(([x, z], n) => n ? hp.lineTo(x, -z) : hp.moveTo(x, -z)); sh.holes.push(hp);
        }
        const sg = new T.ShapeGeometry(sh, 1);
        sg.rotateX(-Math.PI / 2);
        const g = sg.index ? sg.toNonIndexed() : sg;
        if (sg !== g) sg.dispose();
        const pos = g.attributes.position, nrm = g.attributes.normal, uv = g.attributes.uv;
        if (!pos.count) { g.dispose(); return null; }
        for (let i = 0; i < pos.count; i++) {
          const vx = pos.getX(i), vz = pos.getZ(i);
          pos.setY(i, yOff);
          nrm.setXYZ(i, 0, 1, 0);
          uv.setXY(i, vx * uvScale, vz * uvScale);
        }
        return g;
      } catch { return null; }
    }

    async function loadTile(i, j, k, box) {
      osmBusy++; tiles.set(k, { list: [], box, loading: true, used: performance.now() });
      try {
        const tpl = await getOfmTpl();
        const url = tpl.replace('{z}', 14).replace('{x}', i).replace('{y}', j);
        const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
        if (!res.ok) throw new Error('ofm ' + res.status);
        const layers = decodeMVT(await res.arrayBuffer());
        const list = [], env = { parks: [], pitches: [], sands: [], waters: [], pools: [], canalBanks: [], roadsMain: [], roadsSide: [], rails: [], bridges: [], lamps: [], trees: [] };
        const bldBounds = [], waterBounds = [], roadSegs = [], greenAreas = [], pois = [];
        const bboxOf = pts => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } return [x0, z0, x1, z1]; };

        if (layers.poi) {
          const ext = layers.poi.extent || 4096;
          for (const f of layers.poi.feats) {
            const nm = f.props['name:en'] || f.props.name_int || f.props.name;
            if (!nm) continue;
            const grp = decodeMvtCoords(f.geom, i, j, ext);
            if (grp[0]?.[0]) pois.push({ x: grp[0][0][0], z: grp[0][0][1], name: nm, cls: f.props.subclass || f.props.class || '' });
          }
        }

        if (layers.landcover) {
          const ext = layers.landcover.extent || 4096;
          for (const f of layers.landcover.feats) {
            if (f.type !== 3) continue;
            const cls = f.props.class, sub = f.props.subclass;
            for (const po of splitPolysWithHoles(decodeMvtCoords(f.geom, i, j, ext))) {
              if (cls === 'sand') {
                const sg = buildFlatPoly(po.outer, 0.0013, 25, po.holes); if (sg) env.sands.push(sg);
              } else if (cls === 'wood' || cls === 'grass') {
                const pg = buildFlatPoly(po.outer, 0.0011, 20, po.holes); if (pg) env.parks.push(pg);
                greenAreas.push({ box: bboxOf(po.outer), pts: po.outer, dense: cls === 'wood' || sub === 'forest' });
              }
            }
          }
        }

        if (layers.landuse) {
          const ext = layers.landuse.extent || 4096;
          for (const f of layers.landuse.feats) {
            if (f.type !== 3) continue;
            const cls = f.props.class;
            if (cls !== 'pitch' && cls !== 'stadium' && cls !== 'playground' && cls !== 'park' && cls !== 'cemetery') continue;
            for (const po of splitPolysWithHoles(decodeMvtCoords(f.geom, i, j, ext))) {
              if (cls === 'pitch' || cls === 'stadium' || cls === 'playground') {
                const pg = buildFlatPoly(po.outer, 0.0015, 25, po.holes); if (pg) env.pitches.push(pg);
                waterBounds.push([...bboxOf(po.outer), po.outer]);
              } else {
                const pg = buildFlatPoly(po.outer, 0.0011, 20, po.holes); if (pg) env.parks.push(pg);
                greenAreas.push({ box: bboxOf(po.outer), pts: po.outer, dense: false });
              }
            }
          }
        }

        if (layers.water) {
          const ext = layers.water.extent || 4096;
          for (const f of layers.water.feats) {
            if (f.type !== 3) continue;
            const cls = f.props.class;
            if (cls === 'ocean' || cls === 'sea') continue;
            for (const po of splitPolysWithHoles(decodeMvtCoords(f.geom, i, j, ext))) {
              const b = bboxOf(po.outer), cx = (b[0] + b[2]) * 0.5, cz = (b[1] + b[3]) * 0.5;
              if (!inside(cx, cz)) continue;
              const isPool = cls === 'swimming_pool';
              const wg = buildFlatPoly(po.outer, isPool ? 0.0024 : 0.0020, 12, po.holes);
              if (wg) (isPool ? env.pools : env.waters).push(wg);
              waterBounds.push([...b, po.outer]);
            }
          }
        }

        if (layers.waterway) {
          const ext = layers.waterway.extent || 4096;
          for (const f of layers.waterway.feats) {
            if (f.type !== 2 || f.props.brunnel === 'tunnel') continue;
            const cls = f.props.class, ww = cls === 'river' ? 0.0085 : cls === 'canal' ? 0.0050 : 0.0026;
            for (const pts of decodeMvtCoords(f.geom, i, j, ext)) {
              const wr = buildRibbon(pts, ww, 0.0020, 20, false); if (wr) env.waters.push(wr);
              if (cls === 'canal' || cls === 'drain') { const bk = buildRibbon(pts, ww + 0.0012, 0.0016, 20, false); if (bk) env.canalBanks.push(bk); }
              for (let s = 0; s < pts.length - 1; s++) roadSegs.push([pts[s][0], pts[s][1], pts[s + 1][0], pts[s + 1][1], ww + 0.0022]);
            }
          }
        }

        if (layers.transportation) {
          const ext = layers.transportation.extent || 4096;
          for (const f of layers.transportation.feats) {
            if (f.type !== 2 || f.props.brunnel === 'tunnel') continue;
            const cls = f.props.class, isBridge = f.props.brunnel === 'bridge';
            if (cls === 'rail' || cls === 'transit') {
              for (const pts of decodeMvtCoords(f.geom, i, j, ext)) {
                const rib = buildRibbon(pts, 0.0025, isBridge ? 0.013 : 0.0027, 40, isBridge);
                if (rib) { if (Array.isArray(rib)) { env.rails.push(rib[0]); env.bridges.push(...rib.slice(1)); } else env.rails.push(rib); }
                for (let s = 0; s < pts.length - 1; s++) roadSegs.push([pts[s][0], pts[s][1], pts[s + 1][0], pts[s + 1][1], 0.0036]);
              }
              continue;
            }
            const hw = HW_W[cls]; if (!hw) continue;
            const isMain = cls === 'motorway' || cls === 'trunk' || cls === 'primary' || cls === 'secondary' || cls === 'tertiary';
            const yOff = isBridge ? 0.011 : (isMain ? 0.0028 : 0.0024);
            for (const pts of decodeMvtCoords(f.geom, i, j, ext)) {
              const rib = buildRibbon(pts, hw, yOff, 48, isBridge);
              if (rib) {
                if (Array.isArray(rib)) { env.roadsMain.push(rib[0]); env.bridges.push(...rib.slice(1)); }
                else (isMain ? env.roadsMain : env.roadsSide).push(rib);
              }
              for (let s = 0; s < pts.length - 1; s++) roadSegs.push([pts[s][0], pts[s][1], pts[s + 1][0], pts[s + 1][1], hw + 0.0022]);
              if (isMain && !isBridge) {
                let acc = 0;
                for (let s = 0; s < pts.length - 1; s++) {
                  const dx = pts[s + 1][0] - pts[s][0], dz = pts[s + 1][1] - pts[s][1], l = Math.hypot(dx, dz);
                  if (l < 1e-5) continue;
                  const nx = -dz / l, nz = dx / l;
                  for (let d = 0.02 - acc; d < l; d += 0.045) {
                    const u = d / l, lx = pts[s][0] + dx * u, lz = pts[s][1] + dz * u;
                    const side = env.lamps.length % 2 ? 1 : -1;
                    if (env.lamps.length < (PHONE ? 65 : 130)) env.lamps.push([lx + nx * (hw + 0.0008) * side, lz + nz * (hw + 0.0008) * side]);
                    if (env.trees.length < (PHONE ? 220 : 480) && Math.random() < 0.72) env.trees.push([lx + nx * (hw + 0.0034) * -side, lz + nz * (hw + 0.0034) * -side, 0.72 + Math.random() * 0.45, 0.24, true]);
                  }
                  acc = (acc + l) % 0.045;
                }
              }
            }
          }
        }

        if (layers.building) {
          const ext = layers.building.extent || 4096;
          for (const f of layers.building.feats) {
            if (f.type !== 3) continue;
            const p = f.props, rh = Number(p.render_height) || 0, minM = Math.max(0, Number(p.render_min_height) || 0);
            if (p.hide_3d && rh <= 0) continue;
            const rawCol = typeof p.colour === 'string' && /^#[0-9a-f]{6}$/i.test(p.colour) ? p.colour : null;
            for (const po of splitPolysWithHoles(decodeMvtCoords(f.geom, i, j, ext))) {
              const pts = po.outer;
              let cx = 0, cz = 0; for (const [x, z] of pts) { cx += x; cz += z; } cx /= pts.length; cz /= pts.length;
              const r = Math.max(...pts.map(([x, z]) => Math.hypot(x - cx, z - cz)));
              const zKind = zone(cx, cz);
              if (!zKind && !inPoly(CHEM, cx, cz)) continue; // skip footprints outside SG island/isles
              // Enrich OpenMapTiles default low heights (<=6m) on large urban/HDB/CBD footprints
              const hSeed = Math.abs(Math.sin(cx * 91.7 + cz * 173.3));
              let m = rh;
              if (m <= 6) {
                if (zKind === 'cbd' && r > 0.012) m = 38 + hSeed * 56;
                else if (zKind === 'hdb' && r > 0.013) m = 28 + hSeed * 24;
                else if (zKind === 'industry' && r > 0.015) m = 11 + hSeed * 9;
                else if (r > 0.022) m = 18 + hSeed * 18;
                else m = m || 8;
              }
              m = Math.max(3, Math.min(320, m));
              const style = m > 70 ? 1 : (zKind === 'industry' && m < 28) ? 3 : m >= 16 ? 0 : 2;
              const color = rawCol || (style === 1 ? '#bed3e6' : style === 0 ? '#f3efe6' : style === 3 ? '#d4d9df' : '#ecdfd0');
              const roofCol = style === 2 && m < 15 ? '#a8634d' : style === 1 ? '#687787' : '#a8a6a0';
              const label = m > 70 ? 'Tower' : style === 0 ? 'Flats / Block' : style === 3 ? 'Industrial' : 'Building';
              let name = '';
              for (const q of pois) if (Math.hypot(q.x - cx, q.z - cz) < Math.max(0.018, r) && inPoly(pts, q.x, q.z)) { name = q.name; break; }
              list.push({ pts, holes: po.holes, x: cx, z: cz, m, minM, style, roofCol, name, label, color, alive: true, r });
              bldBounds.push([...bboxOf(pts), pts]);
            }
          }
        }

        // Populate rich tropical trees inside parks & forests
        const maxTileTrees = PHONE ? 260 : 560;
        for (const ga of greenAreas) {
          if (env.trees.length >= maxTileTrees) break;
          const [gx0, gz0, gx1, gz1] = ga.box, area = Math.min(1.6, (gx1 - gx0) * (gz1 - gz0));
          const step = ga.dense ? 0.018 : 0.030;
          const tries = Math.min(ga.dense ? 160 : 75, Math.max(5, Math.floor(area / (step * step))));
          for (let n = 0; n < tries && env.trees.length < maxTileTrees; n++) {
            const wx = gx0 + Math.random() * (gx1 - gx0), wz = gz0 + Math.random() * (gz1 - gz0);
            if (inside(wx, wz) && inPoly(ga.pts, wx, wz)) env.trees.push([wx, wz, (ga.dense ? 0.85 : 0.72) + Math.random() * 0.72, ga.dense ? 0.18 : 0.26, true]);
          }
        }

        // Filter out any tree inside a building, water body, or road/canal corridor
        const isClear = (wx, wz) => {
          for (const [bx0, bz0, bx1, bz1, pts] of bldBounds) if (wx >= bx0 - 0.002 && wx <= bx1 + 0.002 && wz >= bz0 - 0.002 && wz <= bz1 + 0.002 && inPoly(pts, wx, wz)) return false;
          for (const [wx0, wz0, wx1, wz1, pts] of waterBounds) if (wx >= wx0 && wx <= wx1 && wz >= wz0 && wz <= wz1 && inPoly(pts, wx, wz)) return false;
          for (const [ax, az, bx, bz, cr] of roadSegs) {
            if (wx < Math.min(ax, bx) - cr || wx > Math.max(ax, bx) + cr || wz < Math.min(az, bz) - cr || wz > Math.max(az, bz) + cr) continue;
            const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
            const t = l2 ? Math.max(0, Math.min(1, ((wx - ax) * dx + (wz - az) * dz) / l2)) : 0;
            if (Math.hypot(wx - (ax + dx * t), wz - (az + dz * t)) < cr) return false;
          }
          return true;
        };
        env.trees = env.trees.filter(([wx, wz]) => isClear(wx, wz)).slice(0, maxTileTrees);

        const t = tiles.get(k); t.list = list; t.env = env; t.hasEnv = true; t.loading = false;
        const [x0, z0, x1, z1] = box;
        if (list.length || env.roadsMain.length || env.trees.length) {
          for (let n = 0; n < NB; n++) if (B.x[n] >= x0 && B.x[n] <= x1 && B.z[n] >= z0 && B.z[n] <= z1) { B.hid[n] = 1; setB(n); }
          bld.instanceMatrix.needsUpdate = true;
          for (const l of L) if (!l.ship && !l.fixed && l.x >= x0 && l.x <= x1 && l.z >= z0 && l.z <= z1) { l.hid = true; l.g.visible = false; }
          flattenTrees((x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) * 0.52);
          for (const st of satTiles.values()) if (st.img && st.box[0] <= x1 && st.box[2] >= x0 && st.box[1] <= z1 && st.box[3] >= z0) spawnSatTrees(st, st.img);
        }
        drawTileEnv(t);
        drawTile(t); osmFail = 0;
      } catch { tiles.delete(k); osmFail++; }
      osmBusy--;
    }

    function drawTileEnv(t) {
      if (t.envMeshes) { for (const m of t.envMeshes) { realEnv.remove(m); m.geometry.dispose(); } t.envMeshes = null; }
      if (t.trees) { realEnv.remove(t.trees.trunks, t.trees.crowns); t.trees.trunks.dispose(); t.trees.crowns.dispose(); t.trees = null; }
      if (t.lamps) { realEnv.remove(t.lamps.poles, t.lamps.heads); t.lamps.poles.dispose(); t.lamps.heads.dispose(); t.lamps = null; }
      const env = t.env; if (!env) return;
      t.envMeshes = [];
      const addLayer = (geos, matObj, yExtra = 0, cast = false) => {
        if (!geos.length) return;
        const g = merge(geos, false);
        for (const x of geos) x.dispose();
        if (!g) return;
        g.computeBoundingSphere();
        const m = new T.Mesh(g, matObj); m.position.y = TOP + yExtra; m.receiveShadow = !PHONE; m.castShadow = cast && !PHONE;
        realEnv.add(m); t.envMeshes.push(m);
      };
      addLayer(env.parks, envMats.park);
      addLayer(env.sands, envMats.sand);
      addLayer(env.pitches, envMats.pitch);
      addLayer(env.canalBanks, envMats.canalBank);
      addLayer(env.waters, envMats.water);
      addLayer(env.pools, envMats.pool);
      addLayer(env.roadsSide, envMats.roadSide);
      addLayer(env.roadsMain, envMats.roadMain);
      addLayer(env.rails, envMats.rail);
      addLayer(env.bridges, envMats.bridge, 0, true);
      if (env.lamps.length) {
        const poles = new T.InstancedMesh(lampPoleG, envMats.lampPole, env.lamps.length);
        const heads = new T.InstancedMesh(lampHeadG, envMats.lampHead, env.lamps.length);
        env.lamps.forEach(([lx, lz], idx) => {
          m4.compose(v3.set(lx, TOP, lz), q.identity(), sc.set(1, 1, 1));
          poles.setMatrixAt(idx, m4); heads.setMatrixAt(idx, m4);
        });
        poles.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true;
        realEnv.add(poles, heads);
        t.lamps = { poles, heads };
      }
      if (env.trees.length) t.trees = buildTreeInstanced(env.trees, realEnv);
      env.parks = env.sands = env.pitches = env.canalBanks = env.waters = env.pools = env.roadsSide = env.roadsMain = env.rails = env.bridges = [];
    }

    const cTmp = new T.Color(), a3 = new T.Vector3(), b3 = new T.Vector3(), c3 = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3(), fn = new T.Vector3();
    function buildBuildingParts(b) {
      const sh = new T.Shape(); b.pts.forEach(([x, z], n) => n ? sh.lineTo(x, -z) : sh.moveTo(x, -z));
      if (b.holes?.length) for (const hr of b.holes) {
        if (hr.length < 3) continue;
        const hp = new T.Path(); hr.forEach(([x, z], n) => n ? hp.lineTo(x, -z) : hp.moveTo(x, -z)); sh.holes.push(hp);
      }
      const baseH = (b.minM || 0) * VX, h = Math.max(0.005, (b.m - (b.minM || 0)) * VX);
      const g0 = new T.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 1 });
      g0.rotateX(-Math.PI / 2);
      if (baseH > 0) g0.translate(0, baseH, 0);
      const g = g0.index ? g0.toNonIndexed() : g0;
      if (g0 !== g) g0.dispose();
      const pos = g.attributes.position, nrm = g.attributes.normal, count = pos.count;
      const wPos = [], wNrm = [], wUv = [], wCol = [], rPos = [], rNrm = [], rUv = [], rCol = [];
      const shadeShift = (Math.random() - 0.5) * 0.06;
      const baseWall = new T.Color(b.color).offsetHSL(0, 0, shadeShift);
      const baseRoof = new T.Color(b.roofCol).offsetHSL(0, 0, shadeShift * 0.8);
      const floorStep = 3.3 * 4 * VX, horizStep = 14 * VX;
      for (let i = 0; i < count; i += 3) {
        a3.fromBufferAttribute(pos, i); b3.fromBufferAttribute(pos, i + 1); c3.fromBufferAttribute(pos, i + 2);
        e1.subVectors(b3, a3); e2.subVectors(c3, a3); fn.crossVectors(e1, e2).normalize();
        const isRoof = fn.y > 0.7;
        const isBot = fn.y < -0.7;
        if (isBot) continue;
        if (isRoof) {
          for (let k = 0; k < 3; k++) {
            const idx = i + k, vx = pos.getX(idx), vy = pos.getY(idx), vz = pos.getZ(idx);
            rPos.push(vx, vy, vz);
            rNrm.push(nrm.getX(idx), nrm.getY(idx), nrm.getZ(idx));
            rUv.push(vx * 24, vz * 24);
            rCol.push(baseRoof.r, baseRoof.g, baseRoof.b);
          }
        } else {
          // Subtle directional shading + gentle ground-contact AO
          const dirShade = 0.94 + 0.06 * (fn.x * 0.5 + fn.z * 0.3);
          const uAxisX = Math.abs(fn.z) >= Math.abs(fn.x);
          for (let k = 0; k < 3; k++) {
            const idx = i + k, vx = pos.getX(idx), vy = pos.getY(idx), vz = pos.getZ(idx);
            const ao = 0.84 + 0.16 * Math.min(1, (vy - baseH) / Math.max(0.012, h * 0.35));
            const horiz = uAxisX ? vx : vz;
            wPos.push(vx, vy, vz);
            wNrm.push(nrm.getX(idx), nrm.getY(idx), nrm.getZ(idx));
            wUv.push(horiz / horizStep, (vy - baseH) / floorStep);
            wCol.push(baseWall.r * ao * dirShade, baseWall.g * ao * dirShade, baseWall.b * ao * dirShade);
          }
        }
      }
      // Subtle rooftop penthouse/water-tank only when centroid lies inside the footprint
      if (b.m >= 22 && b.r > 0.016 && b.style !== 2 && inPoly(b.pts, b.x, b.z)) {
        const bw = Math.min(0.012, b.r * 0.25), bh = Math.min(0.005, h * 0.08), bd = Math.min(0.010, b.r * 0.22);
        const boxG = new T.BoxGeometry(bw, bh, bd); boxG.translate(b.x, baseH + h + bh * 0.5, b.z);
        const bg = nonIdx(boxG); if (bg !== boxG) boxG.dispose();
        const bp = bg.attributes.position, bn = bg.attributes.normal;
        for (let i = 0; i < bp.count; i++) {
          rPos.push(bp.getX(i), bp.getY(i), bp.getZ(i));
          rNrm.push(bn.getX(i), bn.getY(i), bn.getZ(i));
          rUv.push(bp.getX(i) * 28, bp.getZ(i) * 28);
          rCol.push(baseRoof.r * 0.94, baseRoof.g * 0.94, baseRoof.b * 0.94);
        }
        bg.dispose();
      }
      g.dispose();
      const mkG = (p, n, u, c) => {
        if (!p.length) return null;
        const out = new T.BufferGeometry();
        out.setAttribute('position', new T.Float32BufferAttribute(p, 3));
        out.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
        out.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
        out.setAttribute('color', new T.Float32BufferAttribute(c, 3));
        return out;
      };
      return { wall: mkG(wPos, wNrm, wUv, wCol), roof: mkG(rPos, rNrm, rUv, rCol) };
    }

    function drawTile(t) {
      if (t.meshes) { for (const m of t.meshes) { real.remove(m); m.geometry.dispose(); } t.meshes = null; }
      const byStyle = [[], [], [], []], roofs = [];
      for (const b of t.list) {
        if (!b.alive) continue;
        if (!b.parts) b.parts = buildBuildingParts(b);
        if (b.parts.wall) byStyle[b.style].push(b.parts.wall);
        if (b.parts.roof) roofs.push(b.parts.roof);
      }
      if (!merge) return;
      t.meshes = [];
      for (let s = 0; s < 4; s++) {
        if (!byStyle[s].length) continue;
        const g = merge(byStyle[s], false); if (!g) continue; g.computeBoundingSphere();
        const m = new T.Mesh(g, wallMats[s]); m.position.y = TOP; m.castShadow = m.receiveShadow = !PHONE;
        m.userData.isBld = true; real.add(m); t.meshes.push(m);
      }
      if (roofs.length) {
        const rg = merge(roofs, false);
        if (rg) {
          rg.computeBoundingSphere();
          const rm = new T.Mesh(rg, roofMat); rm.position.y = TOP; rm.castShadow = rm.receiveShadow = !PHONE;
          rm.userData.isBld = true; real.add(rm); t.meshes.push(rm);
        }
      }
    }

    function hitCloseTrees(x, z, r) {
      const kill = grp => {
        if (!grp) return;
        let any = false;
        grp.pts.forEach((p, idx) => {
          if (p[4] && Math.hypot(p[0] - x, p[1] - z) < r) {
            p[4] = false;
            m4.compose(v3.set(p[0], -5, p[1]), q.identity(), sc.set(0.001, 0.001, 0.001));
            grp.trunks.setMatrixAt(idx, m4); grp.crowns.setMatrixAt(idx, m4);
            any = true;
          }
        });
        if (any) { grp.trunks.instanceMatrix.needsUpdate = true; grp.crowns.instanceMatrix.needsUpdate = true; }
      };
      for (const t of tiles.values()) kill(t.trees);
      for (const st of satTiles.values()) kill(st.trees);
    }

    function regrowCloseTrees() {
      const restore = grp => {
        if (!grp) return;
        let any = false;
        grp.pts.forEach((p, idx) => {
          if (!p[4]) {
            p[4] = true;
            const [wx, wz, s] = p, ry = ((wx * 131 + wz * 257) % 6.28);
            const sy = s * (0.88 + ((idx * 37) % 10) * 0.045), sx = s * (0.85 + ((idx * 53) % 10) * 0.042);
            eu.set(0, ry, 0); q.setFromEuler(eu);
            m4.compose(v3.set(wx, TOP, wz), q, sc.set(sx, sy, sx));
            grp.trunks.setMatrixAt(idx, m4); grp.crowns.setMatrixAt(idx, m4);
            any = true;
          }
        });
        if (any) { grp.trunks.instanceMatrix.needsUpdate = true; grp.crowns.instanceMatrix.needsUpdate = true; }
      };
      for (const t of tiles.values()) restore(t.trees);
      for (const st of satTiles.values()) restore(st.trees);
    }

    function realHit(x, z, r) {
      hitCloseTrees(x, z, r * 0.85);
      for (const t of tiles.values()) {
        if (!t.list.length) continue; let hit = 0;
        for (const b of t.list) if (b.alive && Math.hypot(b.x - x, b.z - z) < r + b.r * 0.5) {
          b.alive = false; hit++; S.down++;
          spark(b.x, TOP + b.m * VX * 0.7, b.z, 12, 2.2, Math.random() < 0.5 ? 1 : 0);
          spawnDebris(b.x, TOP + Math.min(0.06, b.m * VX * 0.5), b.z, 3);
        }
        if (hit) drawTile(t);
      }
    }
    function realReset() {
      regrowCloseTrees();
      for (const t of tiles.values()) { let any = false; for (const b of t.list) if (!b.alive) { b.alive = true; any = true; } if (any) drawTile(t); }
    }
    function realAt(x, z) {
      let best = null, d = 1e9;
      for (const t of tiles.values()) {
        if (!t.list.length || (t.box && (x < t.box[0] - 0.15 || x > t.box[2] + 0.15 || z < t.box[1] - 0.15 || z > t.box[3] + 0.15))) continue;
        for (const b of t.list) { if (!b.alive) continue; const e = Math.hypot(b.x - x, b.z - z); if (e > b.r + 0.04) continue; if (inPoly(b.pts, x, z)) return b; if (e < d) { d = e; best = b; } }
      }
      return best;
    }

    /* you-are-here marker (clean translucent beacon pin that scales gently with zoom) */
    const meG = new T.Group(); meG.visible = false; scene.add(meG);
    const meDot = new T.Mesh(new T.SphereGeometry(0.026, 16, 12), new T.MeshBasicMaterial({ color: '#3b82f6' })); meDot.position.y = 0.028;
    const meBeam = new T.Mesh(new T.CylinderGeometry(0.001, 0.005, 0.26, 8), new T.MeshBasicMaterial({ color: '#60a5fa', transparent: true, opacity: 0.42 })); meBeam.position.y = 0.15;
    const flat = (r0, r1, c, o) => { const m = new T.Mesh(new T.RingGeometry(r0, r1, 40), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.015; return m; };
    const meRing = flat(0.04, 0.055, '#60a5fa', 0.75), meAcc = flat(0, 1, '#3b82f6', 0.14);
    meG.add(meDot, meBeam, meRing, meAcc);

    const X = i => i < NB ? B.x[i] : L[i - NB].x, Z = i => i < NB ? B.z[i] : L[i - NB].z, HH = i => i < NB ? B.h[i] : L[i - NB].h;

    /* stars, soft atmospheric clouds, rain, sprites */
    const starG = new T.BufferGeometry(), sp = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) { const a = Math.random() * Math.PI * 2, e = Math.random() * 1.2 + 0.15, r = 220; sp.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3); }
    starG.setAttribute('position', new T.BufferAttribute(sp, 3));
    const stars = new T.Points(starG, new T.PointsMaterial({ color: '#fff', size: 1.1, transparent: true, opacity: 0, fog: false })); scene.add(stars);

    const puffG = new T.PlaneGeometry(1, 1);
    const puffMat = new T.MeshBasicMaterial({ map: texLib.cloud, color: '#ffffff', transparent: true, opacity: 0.52, depthWrite: false });
    const MAXP = 420, puffs = new T.InstancedMesh(puffG, puffMat, MAXP); puffs.count = 0; scene.add(puffs);
    let cloudList = [];
    const RMAX = PHONE ? 2600 : 5200, rainG = new T.BufferGeometry(), rainP = new Float32Array(RMAX * 3);
    rainG.setAttribute('position', new T.BufferAttribute(rainP, 3)); rainG.setDrawRange(0, 0);
    const rain = new T.Points(rainG, new T.PointsMaterial({ color: '#bcd7ff', size: 0.08, transparent: true, opacity: 0.78 })); scene.add(rain);
    let drops = [];
    const sprites = new T.Group(); scene.add(sprites);
    const texCache = {};
    const tex = em => texCache[em] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = '96px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(em, 64, 70); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
    const storms = [];

    function setWeather() {
      sprites.clear(); cloudList = []; drops = []; storms.length = 0;
      for (const a of S.areas) {
        const [x, z] = P(a.lon, a.lat);
        const s = new T.Sprite(new T.SpriteMaterial({ map: tex(icon(a.k)), depthWrite: false, fog: false, transparent: true })); s.position.set(x, 7.6, z); s.scale.setScalar(PHONE ? 1.4 : 1.1); s.userData = { a, bob: Math.random() * 6 }; sprites.add(s);
        const puffN = a.k === 'cloud' || a.k === 'storm' ? 3 : a.k === 'rain' ? 2 : a.k === 'part' || a.k === 'haze' ? 1 : 0;
        for (let i = 0; i < puffN && cloudList.length < MAXP; i++) cloudList.push({ cx: x, cz: z, ox: (Math.random() - 0.5) * 3.0, oz: (Math.random() - 0.5) * 2.4, y: 6.4 + Math.random() * 1.1, r: 1.5 + Math.random() * 1.4, ph: Math.random() * 6, dark: a.k === 'storm' ? 0.52 : a.k === 'rain' ? 0.74 : a.k === 'haze' ? 0.86 : 0.98 });
        if ((a.k === 'rain' || a.k === 'storm') && !S.rain.length) { const n = a.k === 'storm' ? 140 : 100; for (let i = 0; i < n && drops.length < RMAX; i++) drops.push({ cx: x, cz: z, x: x + (Math.random() - 0.5) * 3.4, z: z + (Math.random() - 0.5) * 2.6, y: TOP + Math.random() * 5.2, v: 9 + Math.random() * 4, wide: 1 }); }
        if (a.k === 'storm' && !S.strikes.length) storms.push({ x, z, next: 3 + Math.random() * 8 });
      }
      /* rain falling right now at NEA rain gauges, and real lightning */
      for (const g of S.rain) {
        if (!(g.v > 0)) continue; const [x, z] = P(g.lon, g.lat), heavy = Math.min(1, g.v / 2);
        for (let i = 0; i < 1 + heavy * 2 && cloudList.length < MAXP; i++) cloudList.push({ cx: x, cz: z, ox: (Math.random() - 0.5) * 1.8, oz: (Math.random() - 0.5) * 1.6, y: 5.4 + Math.random() * 0.8, r: 1.3 + Math.random() * 1.1, ph: Math.random() * 6, dark: 0.58 - heavy * 0.18 });
        for (let i = 0; i < 40 + heavy * 120 && drops.length < RMAX; i++) drops.push({ cx: x, cz: z, x: x + (Math.random() - 0.5) * 2, z: z + (Math.random() - 0.5) * 2, y: TOP + Math.random() * 4.4, v: 9 + Math.random() * 4 });
      }
      for (const st of S.strikes) { const [x, z] = P(st.lon, st.lat); storms.push({ x, z, next: Math.random() * 4, real: true }); }
      puffs.count = cloudList.length;
      cloudList.forEach((c, i) => puffs.setColorAt(i, col.setScalar(c.dark)));
      if (puffs.instanceColor) puffs.instanceColor.needsUpdate = true;
      rainG.setDrawRange(0, drops.length);
      env.target = phaseNow();
      labels();
    }

    /* region labels on the map */
    let labEls = [];
    function labels() {
      const box = $('wx-labels'); if (!box) return; box.innerHTML = ''; labEls = [];
      for (const [r, name] of Object.entries(REGIONS)) {
        const list = S.areas.filter(a => a.reg === r); if (!list.length) continue;
        const lon = list.reduce((s, a) => s + a.lon, 0) / list.length, lat = list.reduce((s, a) => s + a.lat, 0) / list.length, [x, z] = P(lon, lat);
        const ts = list.map(a => a.t).filter(t => t != null), t = ts.length ? (ts.reduce((a, b) => a + b, 0) / ts.length).toFixed(0) + '°' : '';
        const el = document.createElement('div'); el.className = 'wx-lab'; el.innerHTML = `<b>${name}</b>${t}`; box.append(el); labEls.push({ el, p: new T.Vector3(x, 10, z) });
      }
    }

    /* sky and light follow the time of day */
    const env = { target: phaseNow(), sky: new T.Color(SKY[phaseNow()][0]), hor: new T.Color(SKY[phaseNow()][1]), light: SKY[phaseNow()][2], dark: 0 };
    const skyCol = new T.Color(), horCol = new T.Color(), tmp = new T.Color();
    let lastSpan = 36;
    function stepEnv(dt, camD = 50) {
      const [a, b, l] = SKY[env.target], k = Math.min(1, dt * 1.6);
      env.sky.lerp(tmp.set(a), k); env.hor.lerp(tmp.set(b), k); env.light += (l - env.light) * k;
      const darkK = Math.max(0, 1 - env.dark * 0.75);
      skyCol.copy(env.sky).multiplyScalar(darkK); horCol.copy(env.hor).multiplyScalar(darkK);
      scene.background = horCol;
      scene.fog.color.copy(horCol).lerp(skyCol, 0.35);
      for (let i = 0; i < skyPos.count; i++) {
        const t = Math.max(0, Math.min(1, skyPos.getY(i) / 220 + 0.12));
        tmp.copy(horCol).lerp(skyCol, Math.pow(t, 0.65));
        skyCols[i * 3] = tmp.r; skyCols[i * 3 + 1] = tmp.g; skyCols[i * 3 + 2] = tmp.b;
      }
      skyGeo.attributes.color.needsUpdate = true;
      const h = S.phase === 'live' ? sgHour() : PHASES[env.target][1], ang = (h - 6.7) / 12.6 * Math.PI, up = Math.sin(ang);
      const sx = Math.cos(ang) * 60, sy = Math.max(10, up * 60) + 6, sz = -22;
      sun.target.position.set(camD < 26 ? ctl.target.x : 0, 0, camD < 26 ? ctl.target.z : 0);
      sun.position.set(sun.target.position.x + sx, sy, sun.target.position.z + sz);
      const span = Math.max(3.2, Math.min(36, camD * 0.85));
      if (Math.abs(span - lastSpan) > 0.8) {
        lastSpan = span;
        Object.assign(sun.shadow.camera, { left: -span, right: span, top: span * 0.85, bottom: -span * 0.85 });
        sun.shadow.camera.updateProjectionMatrix();
      }
      sunDisc.position.set(sx, sy, sz).normalize().multiplyScalar(235);
      sunDisc.material.color.set(env.target === 'night' ? '#dfe9ff' : env.target === 'evening' || env.target === 'morning' ? '#ffb774' : '#fff7dc');
      sunDisc.material.opacity = env.target === 'night' ? 0.65 : 0.92;
      sun.intensity = Math.max(0.18, env.light * (up > 0 ? 1.55 : 0.42)) * darkK;
      sun.color.set(env.target === 'evening' || env.target === 'morning' ? '#ffc896' : env.target === 'night' ? '#a5baff' : '#fff5e4');
      hemi.intensity = (0.42 + env.light * 0.64) * darkK; hemi.color.copy(env.hor);
      const night = env.target === 'night' ? 1 : env.target === 'evening' ? 0.14 : 0;
      bMat.emissiveIntensity += (night * 0.95 - bMat.emissiveIntensity) * k;
      for (const wm of wallMats) wm.emissiveIntensity += (night * 1.15 - wm.emissiveIntensity) * k;
      envMats.lampHead.emissiveIntensity = night * 1.5;
      envMats.water.color.set(env.target === 'night' ? '#0d2e4a' : env.target === 'evening' ? '#245275' : '#1b719d');
      roadMat.emissiveIntensity = night * 0.9;
      for (const l of L) if (l.g.userData.glow) l.g.userData.glow.material.emissiveIntensity = night * 1.2;
      stars.material.opacity += ((env.target === 'night' ? 1 : 0) - stars.material.opacity) * k;
      seaMat.color.set(env.target === 'night' ? '#0b223d' : env.target === 'evening' ? '#24476e' : '#1b6496');
      shelfMat.color.set(env.target === 'night' ? '#134052' : '#2b95ab');
      /* wet streets: when it is raining (rain gauges, else the forecast), roads darken and turn shiny, lights glow on them,
         and the air fills with mist; the whole picture gets a cooler, softer colour look */
      const gauges = S.rain.filter(r => r.v > 0).length, rainAreas = S.areas.filter(a => a.k === 'rain' || a.k === 'storm').length;
      const wetNow = S.wetTest ?? (S.rain.length ? Math.min(1, gauges / Math.max(3, S.rain.length * 0.2)) : S.areas.length ? Math.min(1, rainAreas / Math.max(3, S.areas.length * 0.25)) : 0);
      env.wet = (env.wet || 0) + (wetNow - (env.wet || 0)) * k * 0.5; const wet = env.wet;
      for (const [m, r0] of [[envMats.roadMain, 0.84], [envMats.roadSide, 0.88], [roadMat, 0.9], [envMats.canalBank, 0.9], [envMats.bridge, 0.86]]) {
        m.roughness = r0 - wet * 0.62; m.metalness = wet * 0.18;
        if (!m.userData.c0) m.userData.c0 = m.color.clone(); m.color.copy(m.userData.c0).multiplyScalar(1 - wet * 0.38);
      }
      for (const m of [envMats.roadMain, envMats.roadSide]) { m.emissive.set('#ffb563'); m.emissiveIntensity = night * wet * 0.22; }
      roadMat.emissiveIntensity = night * (0.9 + wet * 0.7);
      wallMats.forEach((m, i) => { m.roughness = (i === 1 ? 0.24 : 0.60) - wet * (i === 1 ? 0.08 : 0.3); });
      roofMat.roughness = 0.86 - wet * 0.5;
      scene.fog.density = 0.0044 + wet * (env.target === 'night' ? 0.0075 : 0.0105);
      scene.fog.color.lerp(tmp.set(env.target === 'night' ? '#1c2438' : '#9aa6b4'), wet * 0.55);
      R.toneMappingExposure = (env.target === 'night' ? 1.12 : env.target === 'evening' ? 1.1 : 1.06) - wet * 0.1;
    }

    /* effects */
    const fx = [];
    const fireG = new T.BufferGeometry(), FMAX = 700, fireP = new Float32Array(FMAX * 3), fireC = new Float32Array(FMAX * 3), fireL = new Float32Array(FMAX), fireV = new Float32Array(FMAX * 3);
    fireG.setAttribute('position', new T.BufferAttribute(fireP, 3)); fireG.setAttribute('color', new T.BufferAttribute(fireC, 3));
    const fire = new T.Points(fireG, new T.PointsMaterial({ size: 0.45, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); scene.add(fire);
    let fireI = 0;
    for (let i = 0; i < FMAX; i++) fireP[i * 3 + 1] = -99;
    const spark = (x, y, z, n, spd = 4, hot = 1) => { for (let k = 0; k < n; k++) { const i = fireI = (fireI + 1) % FMAX; fireP.set([x, y, z], i * 3); const a = Math.random() * 6.28, s = Math.random() * spd; fireV.set([Math.cos(a) * s, Math.random() * spd * 1.2, Math.sin(a) * s], i * 3); fireL[i] = 0.6 + Math.random() * 0.9; fireC.set(hot ? [1, 0.45 + Math.random() * 0.4, 0.1] : [0.5, 0.5, 0.55], i * 3); } };
    const DMAX = 140, debG = new T.BoxGeometry(0.014, 0.010, 0.014), debMat = new T.MeshStandardMaterial({ color: '#9c978f', roughness: 0.92 }), debMesh = new T.InstancedMesh(debG, debMat, DMAX);
    const debP = new Float32Array(DMAX * 3), debV = new Float32Array(DMAX * 3), debL = new Float32Array(DMAX);
    for (let i = 0; i < DMAX; i++) { m4.compose(v3.set(0, -10, 0), q.identity(), sc.set(0.001, 0.001, 0.001)); debMesh.setMatrixAt(i, m4); }
    debMesh.instanceMatrix.needsUpdate = true; scene.add(debMesh);
    let debI = 0;
    function spawnDebris(x, y, z, n = 3) {
      for (let k = 0; k < n; k++) {
        const i = debI = (debI + 1) % DMAX, a = Math.random() * 6.28, s = 0.3 + Math.random() * 1.1;
        debP.set([x + (Math.random() - 0.5) * 0.03, y, z + (Math.random() - 0.5) * 0.03], i * 3);
        debV.set([Math.cos(a) * s, 0.4 + Math.random() * 1.2, Math.sin(a) * s], i * 3);
        debL[i] = 2.6;
      }
    }
    const ringMat = new T.MeshBasicMaterial({ color: '#ffd59a', transparent: true, side: T.DoubleSide, depthWrite: false });
    const craters = new T.Group(); scene.add(craters);
    let shake = 0, flash = 0;
    const flashLight = new T.PointLight('#ffd7a0', 0, 60); scene.add(flashLight);

    const fling = (i, vx, vy, vz) => { if (i >= NB) { const l = L[i - NB]; if (l.st === 2 || l.fixed) return; if (l.st === 0) S.down++; l.st = 1; l.vx = vx; l.vy = vy; l.vz = vz; l.sx = (Math.random() - 0.5) * 6; l.sz = (Math.random() - 0.5) * 6; moving.add(i); return; } if (B.st[i] === 2) return; if (B.st[i] === 0) { S.down++; bld.setColorAt(i, col.copy(B.base[i]).multiplyScalar(0.45)); bld.instanceColor.needsUpdate = true; } B.st[i] = 1; B.vx[i] = vx; B.vy[i] = vy; B.vz[i] = vz; B.sx[i] = (Math.random() - 0.5) * 8; B.sz[i] = (Math.random() - 0.5) * 8; moving.add(i); };
    const near = (x, z, r, f, bOnly) => { for (let i = 0; i < NB; i++) { if (B.st[i] === 2 || B.hid[i]) continue; const d = Math.hypot(B.x[i] - x, B.z[i] - z); if (d < r) f(i, d); } if (!bOnly && r <= 6) realHit(x, z, r); if (!bOnly) for (let k = 0; k < NL; k++) { const l = L[k]; if (l.st === 2 || l.fixed || l.hid) continue; const d = Math.hypot(l.x - x, l.z - z); if (d < r) f(NB + k, d); } };
    const groundAt = (x, z) => inside(x, z) ? TOP : SEA;

    function blast(x, z, r, power) {
      near(x, z, r, (i, d) => { const k = (1 - d / r) * power, a = Math.atan2(Z(i) - z, X(i) - x); if (Math.random() < 0.25 + k) fling(i, Math.cos(a) * k * 9, 3 + k * 10, Math.sin(a) * k * 9); });
      const ring = new T.Mesh(new T.RingGeometry(0.6, 1, 48), ringMat.clone()); ring.rotation.x = -Math.PI / 2; ring.position.set(x, groundAt(x, z) + 0.05, z); scene.add(ring);
      fx.push({ t: 0, life: 1.1, step: (e, t) => { const s = 1 + t * r * 1.6; ring.scale.setScalar(s); ring.material.opacity = 1 - t; if (t >= 1) { scene.remove(ring); ring.geometry.dispose(); } } });
      flattenTrees(x, z, r * 0.7); spark(x, groundAt(x, z) + 0.3, z, 160, 6); flash = 1; flashLight.position.set(x, 4, z); shake = Math.min(1.4, shake + power * 0.8); boom(power);
    }

    const TOOLS3 = {
      meteor(x, z) {
        const m = new T.Mesh(new T.SphereGeometry(0.7, 16, 12), new T.MeshBasicMaterial({ color: '#ffb36b' })); scene.add(m);
        const from = new T.Vector3(x + 26, 46, z - 18), to = new T.Vector3(x, groundAt(x, z), z);
        fx.push({ t: 0, life: 1.5, step: (e, t) => { m.position.lerpVectors(from, to, t * t); spark(m.position.x, m.position.y, m.position.z, 4, 1.2); if (t >= 1) { scene.remove(m); blast(x, z, 4.2, 1.2); const c = new T.Mesh(new T.CircleGeometry(2.2, 32), new T.MeshStandardMaterial({ color: '#2a1f18', roughness: 1 })); c.rotation.x = -Math.PI / 2; c.position.set(x, groundAt(x, z) + 0.02, z); craters.add(c); } } });
      },
      tornado(x, z) {
        const n = 420, g = new T.BufferGeometry(), p = new Float32Array(n * 3), seed = Array.from({ length: n }, () => [Math.random(), Math.random() * 6.28]);
        g.setAttribute('position', new T.BufferAttribute(p, 3));
        const tw = new T.Points(g, new T.PointsMaterial({ color: '#9aa1ad', size: 0.22, transparent: true, opacity: 0.85, depthWrite: false })); scene.add(tw);
        let px = x, pz = z, dir = Math.random() * 6.28;
        fx.push({ t: 0, life: 10, step: (e, t, dt) => {
          dir += (Math.random() - 0.5) * dt * 2.5; px += Math.cos(dir) * dt * 2.6; pz += Math.sin(dir) * dt * 2.6;
          if (!inside(px, pz)) dir += Math.PI * dt * 3;
          const base = groundAt(px, pz);
          for (let i = 0; i < n; i++) { const [h, a0] = seed[i], hh = h * 9, r = 0.25 + h * h * 2.6, a = a0 + e * (7 - h * 4); p[i * 3] = px + Math.cos(a) * r; p[i * 3 + 1] = base + hh; p[i * 3 + 2] = pz + Math.sin(a) * r; }
          g.attributes.position.needsUpdate = true; tw.material.opacity = Math.min(1, (1 - t) * 4) * 0.85;
          near(px, pz, 1.4, (i, d) => { const a = Math.atan2(Z(i) - pz, X(i) - px) + 1.4; fling(i, Math.cos(a) * 7, 8 + Math.random() * 6, Math.sin(a) * 7); });
          if (Math.random() < dt * 6) spark(px, base, pz, 3, 2, 0);
          if (t >= 1) { scene.remove(tw); g.dispose(); }
        } });
        boom(0.5);
      },
      storm(x, z) {
        env.dark = 1;
        fx.push({ t: 0, life: 7, next: 0, step(e, t) {
          if (e > this.next) {
            this.next = e + 0.18 + Math.random() * 0.45;
            const spread = cam.position.distanceTo(ctl.target) < 10 ? 2.4 : 12;
            const bx = x + (Math.random() - 0.5) * spread, bz = z + (Math.random() - 0.5) * spread * 0.8; let hit = -1, best = 3;
            near(bx, bz, 3, (i, d) => { if (B.st[i] === 0 && d < best) { best = d; hit = i; } }, true);
            const rb = realAt(bx, bz);
            const tx = hit >= 0 ? B.x[hit] : rb ? rb.x : bx, tz = hit >= 0 ? B.z[hit] : rb ? rb.z : bz, ty = hit >= 0 ? B.y[hit] + B.h[hit] : rb ? TOP + rb.m * VX : groundAt(bx, bz);
            bolt(tx, ty, tz);
            if (rb) realHit(tx, tz, 0.08);
            if (hit >= 0) { B.burn[hit] = 0.9; bld.setColorAt(hit, col.set('#ff7a2a')); bld.instanceColor.needsUpdate = true; moving.add(hit); spark(tx, ty, tz, 30, 2.5); }
          }
          if (t >= 1) env.dark = 0;
        } });
      },
      wave() {
        let front = 80;
        fx.push({ t: 0, life: 9, step: (e, t, dt) => {
          front = 80 - t * 170; sea.userData.wave = { front, amp: 3.2 };
          near(front, 0, 99, (i) => { const dx = Math.abs(X(i) - front); if (dx < 1.1) { const amp = 3.2 * Math.exp(-Math.max(0, 26 - X(i)) / 30); if (amp > 0.7 + Math.random() * HH(i) * 0.4) fling(i, -9 - Math.random() * 6, 1.5 + Math.random() * 3, (Math.random() - 0.5) * 3); } });
          realHit(front, ctl.target.z, 1.2);
          if (t >= 1) sea.userData.wave = null;
        } });
        boom(0.9); shake = 0.5;
      },
      quake() {
        boom(1.3);
        fx.push({ t: 0, life: 4.5, nextReal: 0.25, step(e, t, dt) {
          shake = Math.max(shake, 0.9 * (1 - t)); island.position.set((Math.random() - 0.5) * 0.12 * (1 - t), 0, (Math.random() - 0.5) * 0.12 * (1 - t));
          for (let n = 0; n < 3; n++) if (Math.random() < dt * 40 * (1 - t)) { const i = Math.random() * (NB + NL) | 0; if (i >= NB ? !L[i - NB].ship : B.st[i] === 0 && Math.random() < B.h[i] / 4 + 0.2) fling(i, (Math.random() - 0.5) * 2, 0.5 + Math.random(), (Math.random() - 0.5) * 2); }
          if (e > this.nextReal) { this.nextReal = e + 0.45; realHit(ctl.target.x + (Math.random() - 0.5) * 1.6, ctl.target.z + (Math.random() - 0.5) * 1.6, 0.26); }
          if (t >= 1) island.position.set(0, 0, 0);
        } });
      },
      volcano(x, z) {
        const base = groundAt(x, z), cone = new T.Mesh(new T.ConeGeometry(2.6, 3.4, 28, 1, true), new T.MeshStandardMaterial({ color: '#4a3a30', roughness: 1, side: T.DoubleSide })); cone.position.set(x, base - 3.4, z); scene.add(cone); craters.add(cone);
        const glow = new T.PointLight('#ff5a1a', 0, 18); glow.position.set(x, base + 4, z); scene.add(glow);
        fx.push({ t: 0, life: 9, step: (e, t, dt) => {
          cone.position.y = base - 3.4 + Math.min(1, t * 4) * 5.1;
          if (t > 0.25) { glow.intensity = 30 * (1 - t); spark(x, base + 3.5, z, 6, 5); if (Math.random() < dt * 4) { const a = Math.random() * 6.28, d = 2 + Math.random() * 6; blastSmall(x + Math.cos(a) * d, z + Math.sin(a) * d); } }
          near(x, z, 2.8, (i) => fling(i, (X(i) - x) * 3, 6, (Z(i) - z) * 3));
          if (t >= 1) scene.remove(glow);
        } });
        boom(1); shake = 0.6;
      }
    };
    function blastSmall(x, z) { near(x, z, 1, (i) => fling(i, (Math.random() - 0.5) * 3, 3, (Math.random() - 0.5) * 3)); spark(x, groundAt(x, z) + 0.2, z, 20, 2); if (Math.random() < 0.3) boom(0.3); }
    function bolt(x, y, z) {
      const pts = []; let px = x + (Math.random() - 0.5) * 3, pz = z + (Math.random() - 0.5) * 3;
      for (let h = 18; h > y; h -= 1.2) { pts.push(new T.Vector3(px, h, pz)); px += (x - px) * 0.25 + (Math.random() - 0.5) * 0.9; pz += (z - pz) * 0.25 + (Math.random() - 0.5) * 0.9; }
      pts.push(new T.Vector3(x, y, z));
      const l = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: '#eef3ff', transparent: true })); scene.add(l);
      flash = 1.2; flashLight.color.set('#cfdcff'); flashLight.position.set(x, y + 4, z);
      fx.push({ t: 0, life: 0.25, step: (e, t) => { l.material.opacity = 1 - t; if (t >= 1) { scene.remove(l); l.geometry.dispose(); flashLight.color.set('#ffd7a0'); } } });
      boom(0.6, true);
    }

    function rebuild() {
      for (let i = 0; i < NB; i++) { B.st[i] = 0; B.y[i] = TOP; B.rx[i] = B.rz[i] = 0; B.burn[i] = 0; bld.setColorAt(i, B.base[i]); setB(i); }
      bld.instanceMatrix.needsUpdate = true; bld.instanceColor.needsUpdate = true; moving.clear();
      for (let i = 0; i < DMAX; i++) { debL[i] = 0; m4.compose(v3.set(0, -10, 0), q.identity(), sc.set(0.001, 0.001, 0.001)); debMesh.setMatrixAt(i, m4); }
      debMesh.instanceMatrix.needsUpdate = true;
      for (const c of [...craters.children]) { scene.remove(c); craters.remove(c); c.geometry.dispose(); }
      for (const l of L) { l.st = 0; [l.x, l.y, l.z] = l.home; l.g.position.set(l.x, l.y, l.z); l.g.rotation.set(0, l.home[3], 0); }
      realReset(); regrowTrees(); S.down = 0; env.dark = 0; stats();
    }
    function stats() { const s = $('wx-stats'); if (s) s.innerHTML = S.down ? `Buildings down <b>${S.down}</b> of ${NB + NL} · pretend damage S$${(S.down * 0.42).toFixed(1)} billion` : ''; }

    /* camera fly-to */
    let flyTo = null;
    function fly([x, z], dist = 24) { flyTo = { t: new T.Vector3(x, TOP, z), d: dist }; }

    /* picking */
    const ray = new T.Raycaster(), ndc = new T.Vector2(), plane = new T.Plane(new T.Vector3(0, 1, 0), -TOP);
    let downAt = null;
    cv.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY, performance.now()]; });
    cv.addEventListener('pointerup', e => {
      if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8 || performance.now() - downAt[2] > 600) return;
      const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, cam);
      const hit = ray.intersectObject(island, false)[0]?.point || ray.ray.intersectPlane(plane, new T.Vector3());
      if (!hit) return;
      if (S.armed) { audio(); TOOLS3[S.armed](hit.x, hit.z); return; }
      const rb = ray.intersectObjects(real.children.filter(c => c.userData.isBld), false)[0]; if (rb) { const b = realAt(rb.point.x, rb.point.z); if (b) { const lon = b.x / 111 + 103.82, lat = -b.z / 111 + 1.355, a = areaNear(lon, lat); if (a) return showCard({ ...a, name: b.name || b.label, extra: `${b.name ? b.label + ' · ' : ''}about ${Math.round(b.m)} m tall${b.lv ? ` · ${b.lv} floors` : ''}` }); } }
      const lm = ray.intersectObjects(L.filter(l => !l.ship).map(l => l.g), true)[0]; if (lm) { let o = lm.object; while (o.parent && !L.some(l => l.g === o)) o = o.parent; const l = L.find(x => x.g === o); if (l) { const near1 = S.areas.reduce((b, a) => { const [ax, az] = P(a.lon, a.lat), d = Math.hypot(ax - l.x, az - l.z); return d < b[0] ? [d, a] : b; }, [1e9, null])[1]; if (near1) return showCard({ ...near1, name: l.name + ' · ' + near1.name }); } }
      const sh = ray.intersectObjects(sprites.children, false)[0]?.object?.userData?.a;
      let a = sh, d = 3.2; if (!a) for (const x of S.areas) { const [ax, az] = P(x.lon, x.lat), e2 = Math.hypot(ax - hit.x, az - hit.z); if (e2 < d) { d = e2; a = x; } }
      showCard(a || null);
    });

    function fireAt(kind) { const t = ctl.target; TOOLS3[kind](t.x, t.z); }

    /* resize */
    const fit = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    const ro = new ResizeObserver(fit); ro.observe(stage); fit();

    /* loop */
    let last = performance.now(), frame = 0, raf = 0, tileAt = 0, satAt = 0, wasFar = true, disposed = false;
    function dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      if (S.watch && (!$('weather') || S.mode !== 'drive')) { navigator.geolocation.clearWatch(S.watch); S.watch = 0; S.me = null; }
      ro.disconnect(); R.dispose(); G = null;
    }
    function loop(now) {
      if (disposed || !$('weather') || $('wx-cv') !== cv) {
        dispose(); return;
      }
      raf = requestAnimationFrame(loop);
      if (document.hidden) { last = now; return; }
      const dt = Math.min(0.05, (now - last) / 1000), t = now / 1000; last = now; frame++;
      const camD = cam.position.distanceTo(ctl.target);
      stepEnv(dt, camD);
      /* sea waves, normal-map drift and giant wave */
      if (!CALM) { texLib.waterNorm.offset.x = (t * 0.012) % 1; texLib.waterNorm.offset.y = (t * 0.008) % 1; }
      const wv = sea.userData.wave;
      for (let i = 0; i < seaPos.count; i++) { const x = seaX[i], z = seaZ[i]; let y = CALM ? 0 : Math.sin(x * 0.35 + t * 1.3) * 0.045 + Math.cos(z * 0.4 + t * 1.1) * 0.045; if (wv) { const d = x - wv.front; y += wv.amp * Math.exp(-d * d / 6) * (d > 0 ? 1 : 0.6) + (d > 0 ? 0 : 0.35 * Math.exp(d / 20)); } seaPos.setY(i, y); }
      seaPos.needsUpdate = true; if (wv && frame % 3 === 0) seaGeo.computeVertexNormals();
      /* buildings in motion */
      for (const i of moving) {
        if (i >= NB) { const l = L[i - NB]; l.vy -= 14 * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.z += l.vz * dt; l.g.rotation.x += l.sx * dt; l.g.rotation.z += l.sz * dt; const g = groundAt(l.x, l.z); if (l.y <= g && l.vy < 0) { l.y = g - (g === SEA ? 0.4 : 0); l.st = 2; l.g.rotation.x = Math.sign(l.g.rotation.x || 1) * 1.45; moving.delete(i); spark(l.x, g + 0.2, l.z, 12, 1.8, 0); } l.g.position.set(l.x, l.y, l.z); continue; }
        if (B.burn[i] > 0) { B.burn[i] -= dt; if (Math.random() < dt * 20) spark(B.x[i], B.y[i] + B.h[i], B.z[i], 2, 1.2); if (B.burn[i] <= 0) { B.burn[i] = 0; fling(i, (Math.random() - 0.5) * 2, 1, (Math.random() - 0.5) * 2); } continue; }
        B.vy[i] -= 14 * dt; B.x[i] += B.vx[i] * dt; B.y[i] += B.vy[i] * dt; B.z[i] += B.vz[i] * dt; B.rx[i] += B.sx[i] * dt; B.rz[i] += B.sz[i] * dt;
        const g = groundAt(B.x[i], B.z[i]);
        if (B.y[i] <= g && B.vy[i] < 0) { B.y[i] = g - (g === SEA ? 0.3 : 0); B.st[i] = 2; B.rx[i] = (Math.random() - 0.5) * 0.4; B.rz[i] = (Math.random() - 0.5) * 0.4; moving.delete(i); if (Math.random() < 0.3) spark(B.x[i], g + 0.2, B.z[i], 6, 1.5, 0); }
        setB(i);
      }
      if (moving.size || frame % 30 === 0) { bld.instanceMatrix.needsUpdate = true; }
      for (const l of L) if (l.ship && l.st === 0) { l.x += (CALM ? 0 : l.drift) * dt; if (l.x > 40) l.x = -40; if (l.x < -40) l.x = 40; l.g.position.set(l.x, SEA + (sea.userData.wave ? Math.max(0, 3.2 * Math.exp(-((l.x - sea.userData.wave.front) ** 2) / 6)) : CALM ? 0 : Math.sin(t + l.x) * 0.03), l.z); l.g.rotation.y = l.drift > 0 ? 0 : Math.PI; }
      /* effects */
      for (let k = fx.length - 1; k >= 0; k--) { const f = fx[k]; f.t += dt; const tt = Math.min(1, f.t / f.life); f.step(f.t, tt, dt); if (tt >= 1) fx.splice(k, 1); }
      for (let i = 0; i < FMAX; i++) { if (fireL[i] <= 0) continue; fireL[i] -= dt; fireV[i * 3 + 1] -= 3 * dt; fireP[i * 3] += fireV[i * 3] * dt; fireP[i * 3 + 1] += fireV[i * 3 + 1] * dt; fireP[i * 3 + 2] += fireV[i * 3 + 2] * dt; const f = Math.max(0, fireL[i]); fireC[i * 3] *= 0.985; fireC[i * 3 + 1] *= 0.97; fireC[i * 3 + 2] *= 0.97; if (f <= 0) fireP[i * 3 + 1] = -99; }
      fireG.attributes.position.needsUpdate = true; fireG.attributes.color.needsUpdate = true;
      let debMoved = false;
      for (let i = 0; i < DMAX; i++) {
        if (debL[i] <= 0) continue;
        debL[i] -= dt; debV[i * 3 + 1] -= 4.2 * dt;
        debP[i * 3] += debV[i * 3] * dt; debP[i * 3 + 1] += debV[i * 3 + 1] * dt; debP[i * 3 + 2] += debV[i * 3 + 2] * dt;
        if (debP[i * 3 + 1] <= TOP + 0.005 && debV[i * 3 + 1] < 0) { debP[i * 3 + 1] = TOP + 0.005; debV[i * 3] *= 0.35; debV[i * 3 + 1] = 0; debV[i * 3 + 2] *= 0.35; }
        const s = Math.min(1, debL[i] * 2);
        eu.set(debL[i] * 4 + i, debL[i] * 3, i); q.setFromEuler(eu);
        m4.compose(v3.set(debP[i * 3], debL[i] > 0 ? debP[i * 3 + 1] : -10, debP[i * 3 + 2]), q, sc.setScalar(s));
        debMesh.setMatrixAt(i, m4); debMoved = true;
      }
      if (debMoved) debMesh.instanceMatrix.needsUpdate = true;
      flash = Math.max(0, flash - dt * 4); flashLight.intensity = flash * 80;
      /* billboard clouds (fade smoothly when zooming in), rain, lightning */
      cloudList.forEach((c, i) => {
        const dx = CALM ? 0 : Math.sin(t * 0.1 + c.ph) * 0.7;
        v3.set(c.cx + c.ox + dx, c.y + (CALM ? 0 : Math.sin(t * 0.45 + c.ph) * 0.08), c.cz + c.oz);
        sc.set(c.r * 1.9, c.r * 0.85, 1);
        m4.compose(v3, cam.quaternion, sc);
        puffs.setMatrixAt(i, m4);
      });
      puffMat.opacity = S.clouds ? Math.max(0, Math.min(0.55, (camD - 18) / 28)) : 0;
      rain.visible = camD > 3;
      const tLon = ctl.target.x / 111 + 103.82, tLat = -ctl.target.z / 111 + 1.355;
      const centerTile = tiles.get(Math.floor(lon2tx(tLon, 14)) + ',' + Math.floor(lat2ty(tLat, 14)));
      const far = camD > 16 || !centerTile || centerTile.loading;
      const showFake = camD > 10 && far;
      if (showFake !== wasFar) { wasFar = showFake; bld.visible = showFake; for (const m of roadsArr) m.visible = showFake; }
      trees.visible = camD > 11 && far;
      for (const l of L) l.g.visible = !!(camD > 14 || l.ship || l.fixed) && !l.hid;
      satGroup.visible = camD < 26;
      puffs.visible = puffMat.opacity > 0.02; puffs.instanceMatrix.needsUpdate = true; puffMat.color.set(env.target === 'night' ? '#4f5a74' : env.target === 'evening' ? '#ffc9ad' : '#ffffff');
      const spOp = Math.max(0.08, Math.min(1, (camD - 10) / 14));
      sprites.visible = spOp > 0.12;
      const wx = S.wind ? Math.sin((S.wind.deg + 180) * Math.PI / 180) * S.wind.kn * 0.08 : 0, wz = S.wind ? -Math.cos((S.wind.deg + 180) * Math.PI / 180) * S.wind.kn * 0.08 : 0;
      drops.forEach((d, i) => { d.y -= d.v * dt; d.x += wx * dt; d.z += wz * dt; if (d.y < TOP) { const sp = d.wide ? 1 : 0.6; d.y = TOP + 4.4 + Math.random(); d.x = d.cx + (Math.random() - 0.5) * 3.4 * sp; d.z = d.cz + (Math.random() - 0.5) * 2.6 * sp; } rainP[i * 3] = d.x; rainP[i * 3 + 1] = d.y; rainP[i * 3 + 2] = d.z; });
      if (drops.length) rainG.attributes.position.needsUpdate = true;
      for (const s of storms) { s.next -= dt; if (s.next <= 0) { s.next = s.real ? 6 + Math.random() * 6 : 6 + Math.random() * 10; if (!CALM) bolt(s.x + (Math.random() - 0.5) * 2, TOP, s.z + (Math.random() - 0.5) * 2); } }
      sprites.children.forEach(s => { s.position.y = 7.6 + (CALM ? 0 : Math.sin(t * 1.4 + s.userData.bob) * 0.15); s.material.opacity = spOp; });
      /* camera */
      if (flyTo) { ctl.target.lerp(flyTo.t, Math.min(1, dt * 3)); const want = v3.copy(cam.position).sub(ctl.target).setLength(flyTo.d); cam.position.lerp(want.add(ctl.target), Math.min(1, dt * 3)); if (ctl.target.distanceTo(flyTo.t) < 0.02 && Math.abs(cam.position.distanceTo(ctl.target) - flyTo.d) < 0.05) flyTo = null; }
      ctl.target.x = Math.max(-35, Math.min(35, ctl.target.x)); ctl.target.z = Math.max(-25, Math.min(25, ctl.target.z));
      ctl.update();
      if (shake > 0 && !CALM) { cam.position.x += (Math.random() - 0.5) * shake * 0.5; cam.position.y += (Math.random() - 0.5) * shake * 0.5; }
      shake = Math.max(0, shake - dt * 1.2);
      R.render(scene, cam);
      /* smooth first: when frames are slow, draw fewer pixels (then drop soft shadows); give detail back when there is room */
      Q.sum += dt; Q.n++;
      if (Q.n >= 90) {
        const ms = Q.sum / Q.n * 1000; Q.sum = 0; Q.n = 0;
        if (ms > 24 && Q.pr > 0.75) { Q.pr = Math.max(0.75, Q.pr - 0.25); R.setPixelRatio(Q.pr); R.setSize(stage.clientWidth, stage.clientHeight, false); }
        else if (ms > 24 && R.shadowMap.autoUpdate) { R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true; } /* shadows redrawn every 4 s, not every frame */
        else if (ms < 14 && Q.pr < Q.max) { Q.pr = Math.min(Q.max, Q.pr + 0.25); R.setPixelRatio(Q.pr); R.setSize(stage.clientWidth, stage.clientHeight, false); }
      }
      if (!R.shadowMap.autoUpdate && frame % 240 === 0) R.shadowMap.needsUpdate = true;
      if (frame % 2 === 0) {
        const w = stage.clientWidth, h = stage.clientHeight, placed = [];
        for (const l of labEls) {
          v3.copy(l.p).project(cam);
          const vis = v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1 && camD > 16;
          l.el.style.display = vis ? '' : 'none';
          if (vis) {
            let lx = Math.max(82, Math.min(w - 34, (v3.x + 1) / 2 * w)), ly = Math.max(46, Math.min(h - 14, (1 - v3.y) / 2 * h));
            for (const [px, py] of placed) {
              if (Math.abs(lx - px) < 68 && Math.abs(ly - py) < 38) ly = ly >= py ? Math.min(h - 14, py + 40) : Math.max(46, py - 40);
            }
            placed.push([lx, ly]);
            l.el.style.transform = `translate(${lx}px,${ly}px) translate(-50%,-100%)`;
          }
        }
      }
      if (frame % 15 === 0) stats();
      if (frame % 600 === 0) { clock(); const p = livePhase(sgHour()); if (p !== env.target) { drawPanels(); setWeather(); driveCtl?.syncWeather?.(); } }
      if (now - tileAt > 400) { tileAt = now; wantTiles(camD); }
      if (now - satAt > 350) { satAt = now; wantSat(camD); }
      if (meG.visible) { const ms = Math.max(0.45, Math.min(1.6, camD / 4.2)); meG.scale.setScalar(ms); const k = 1 + (t * 0.8 % 1) * 2.5; meRing.scale.set(k, k, 1); meRing.material.opacity = 0.7 * (1 - (t * 0.8 % 1)); }
    }
    raf = requestAnimationFrame(loop);
    function zoom(f) { const cur = flyTo ? flyTo.d : cam.position.distanceTo(ctl.target); const d = Math.max(ctl.minDistance, Math.min(ctl.maxDistance, cur * f)); flyTo = { t: (flyTo ? flyTo.t : ctl.target).clone(), d }; }
    function meSet(m, go) {
      if (!m) { meG.visible = false; return; }
      const [x, z] = P(m.lon, m.lat); meG.position.set(x, TOP, z); meG.visible = true;
      const a = Math.max(0.03, Math.min(0.6, (m.acc || 30) / 1000)); meAcc.scale.set(a, a, 1);
      if (go) fly([x, z], 2.6);
    }
    G = { setWeather, fire: fireAt, rebuild, fly, zoom, me: meSet, dispose };
    if (S.areas.length) setWeather();
    if (S.me) meSet(S.me, true);
  }

  function refresh() {
    clearTimeout(loadTimer);
    loadTimer = setTimeout(function again() { if (!$('weather')) return; if (!document.hidden) load(); loadTimer = setTimeout(again, 5 * 60e3); }, 5 * 60e3);
  }

  window.weatherMount = () => {
    driveCtl?.unmount?.(); driveCtl = null;
    G?.dispose?.();
    if (S.watch) { navigator.geolocation.clearWatch(S.watch); S.watch = 0; }
    S.me = null;
    S.armed = ''; S.down = 0; S.sel = '';
    const wantDrive = window.__wxWantMode === 'drive';
    window.__wxWantMode = '';
    S.mode = wantDrive ? 'drive' : 'real'; // the 3D Map tab opens on the real city; Whole island shows the island map
    page();
    void load();
    void setMode(S.mode, { force: true });
    refresh();
  };
})();
