/* LockInLah - Weather. A 3D map of Singapore with the live 2-hour forecast (NEA, data.gov.sg) shown over each area,
   the sky following Singapore time (morning, afternoon, evening, night), and pretend disasters to play with.
   The island outline is simplified. Three.js is loaded from esm.sh only when this page opens. Nothing is saved. */
(function () {
  const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const API = 'https://api-open.data.gov.sg/v2/real-time/api/', THREE_URL = 'https://esm.sh/three@0.170.0';
  const PHONE = matchMedia('(max-width:700px)').matches || matchMedia('(pointer:coarse)').matches;
  const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* lon/lat to km on the map: x east, z south */
  const P = (lon, lat) => [(lon - 103.82) * 111, -(lat - 1.355) * 111];
  const MAIN = [[103.605, 1.300], [103.625, 1.330], [103.660, 1.352], [103.680, 1.380], [103.690, 1.410], [103.700, 1.440], [103.735, 1.448], [103.765, 1.447], [103.790, 1.452], [103.810, 1.468], [103.830, 1.468], [103.850, 1.452], [103.870, 1.432], [103.895, 1.425], [103.915, 1.418], [103.940, 1.398], [103.960, 1.385], [103.985, 1.390], [104.010, 1.385], [104.035, 1.362], [104.040, 1.345], [104.010, 1.322], [103.975, 1.312], [103.940, 1.300], [103.905, 1.297], [103.880, 1.285], [103.865, 1.270], [103.845, 1.268], [103.828, 1.264], [103.800, 1.268], [103.780, 1.272], [103.760, 1.285], [103.740, 1.292], [103.720, 1.302], [103.700, 1.300], [103.670, 1.292], [103.640, 1.288]];
  const ISLES = [
    [[103.665, 1.262], [103.690, 1.250], [103.725, 1.262], [103.728, 1.282], [103.700, 1.292], [103.672, 1.282]], // Jurong Island
    [[103.808, 1.252], [103.825, 1.244], [103.845, 1.247], [103.848, 1.256], [103.826, 1.259]], // Sentosa
    [[103.940, 1.405], [103.965, 1.400], [103.998, 1.408], [104.000, 1.420], [103.968, 1.422], [103.945, 1.417]] // Pulau Ubin
  ];
  const REGIONS = { north: 'North', east: 'East', central: 'Central', west: 'West', south: 'South' };
  const PHASES = { morning: ['Morning', 8.5], afternoon: ['Afternoon', 14], evening: ['Evening', 18.6], night: ['Night', 22] };
  const SKY = { morning: ['#f6c99a', '#a9d6ff', 0.9], afternoon: ['#8cc8ff', '#cfe9ff', 1.15], evening: ['#ff9466', '#4a3d78', 0.75], night: ['#07102a', '#141f45', 0.22] };
  const TOOLS = [['meteor', 'Meteor', 'Tap the map where it should land'], ['tornado', 'Tornado', 'Tap the map to start the tornado'], ['storm', 'Lightning', 'Tap the map to start the storm'], ['wave', 'Giant wave', '', 'A giant wave is coming in from the sea'], ['quake', 'Earthquake', '', 'Earthquake! Press Rebuild to fix the city'], ['volcano', 'Volcano', 'Tap the map to raise a volcano']];

  let S = { rain: [], strikes: [], wind: null, me: null, watch: 0, clouds: true, phase: 'live', areas: [], temps: [], at: '', err: '', armed: '', sel: '', down: 0, sound: true };
  let G = null, loadTimer = 0;

  const sgHour = () => { const d = new Date(Date.now() + 8 * 3600e3); return d.getUTCHours() + d.getUTCMinutes() / 60; };
  const livePhase = h => h >= 6 && h < 11 ? 'morning' : h >= 11 && h < 17 ? 'afternoon' : h >= 17 && h < 19.3 ? 'evening' : 'night';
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
    drawPanels(); drawNow(); G?.setWeather();
  }

  /* ---------- page ---------- */
  function css() {
    if ($('wx-css')) return;
    const s = document.createElement('style'); s.id = 'wx-css';
    s.textContent = `.wx-page{max-width:1180px}.wx-top{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin:2px 0 12px}
.wx-stage{position:relative;height:min(68vh,640px);min-height:340px;border-radius:16px;overflow:hidden;background:#0b1530;touch-action:none;user-select:none}
.wx-stage canvas{display:block;width:100%;height:100%;cursor:grab}.wx-stage.armed canvas{cursor:crosshair}
.wx-labels{position:absolute;inset:0;pointer-events:none}.wx-lab{position:absolute;left:0;top:0;transform:translate(-50%,-100%);padding:5px 9px;border-radius:10px;background:rgba(10,14,30,.62);color:#fff;font-size:12.5px;line-height:1.25;white-space:nowrap;backdrop-filter:blur(6px);text-align:center}
.wx-lab b{display:block;font-size:13px}.wx-hint{position:absolute;left:50%;top:12px;transform:translateX(-50%);padding:7px 14px;border-radius:999px;background:rgba(10,14,30,.75);color:#fff;font-size:13px;pointer-events:none;max-width:90%;text-align:center}.wx-hint:empty{display:none}
.wx-stats{position:absolute;left:12px;bottom:12px;padding:8px 12px;border-radius:12px;background:rgba(10,14,30,.68);color:#fff;font-size:12.5px;pointer-events:none}.wx-stats:empty{display:none}
.wx-card{position:absolute;right:12px;top:12px;width:min(260px,calc(100% - 24px));padding:12px 14px;border-radius:14px;background:rgba(10,14,30,.8);color:#fff;backdrop-filter:blur(8px)}
.wx-card h3{margin:0 0 4px;font-size:16px}.wx-card p{margin:0;font-size:13px;opacity:.9}.wx-card .wx-big{font-size:30px;line-height:1.1;margin:4px 0}.wx-card button{position:absolute;right:8px;top:6px;background:none;border:0;color:#fff;font-size:18px;cursor:pointer;min-width:32px;min-height:32px}
.wx-tools{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.wx-tools .chip{min-height:42px}.wx-tools .chip.on{outline:2px solid var(--co,#f59e0b)}.wx-tl{width:100%;font-size:13px;opacity:.75;font-weight:600}.wx-opts .chip.on{outline:0;background:var(--co,#2563eb);color:#fff}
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
    document.getElementById('app').innerHTML = `<div class="gm-page wx-page" id="weather"><header class="dashboard-head gm-head"><h2>Weather</h2></header>
      <div class="wx-top"><b id="wx-time" class="wx-time"></b><span class="mut" id="wx-upd" style="font-size:13px"></span></div>
      <div class="wx-now" id="wx-now"></div>
      <div class="wx-tools" role="group" aria-label="Pretend disasters"><b class="wx-tl">Pretend disasters</b>${TOOLS.map(([k, l]) => `<button type="button" class="chip" data-wx="tool" data-v="${k}" aria-pressed="false">${l}</button>`).join('')}
        <button type="button" class="chip" data-wx="rebuild">Rebuild</button></div>
      <div class="wx-stage" id="wx-stage"><canvas id="wx-cv" aria-label="3D map of Singapore with the weather in each area"></canvas><div class="wx-labels" id="wx-labels"></div>
        <div class="wx-ctl" role="group" aria-label="Map controls"><button type="button" data-wx="me" title="Where am I" aria-label="Where am I" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg></button><button type="button" data-wx="zin" title="Zoom in" aria-label="Zoom in">+</button><button type="button" data-wx="zout" title="Zoom out" aria-label="Zoom out">−</button><button type="button" data-wx="home" title="Whole island" aria-label="Show the whole island">⌂</button></div><div class="wx-osm" id="wx-osm"></div><div class="wx-hint" id="wx-hint"></div><div class="wx-stats" id="wx-stats"></div><div class="wx-card" id="wx-card" hidden></div><div class="wx-msg" id="wx-msg">Loading the 3D map…</div></div>
      <div class="wx-tools wx-opts" role="group" aria-label="Map options"><b class="wx-tl">Map options</b><button type="button" class="chip${S.clouds ? ' on' : ''}" data-wx="clouds" aria-pressed="${S.clouds}">Show clouds</button><button type="button" class="chip${S.sound ? ' on' : ''}" data-wx="sound" aria-pressed="${S.sound}">Sound effects</button></div>
      <div class="wx-regions" id="wx-regions"></div>
      <p class="mut wx-src">Weather from NEA (data.gov.sg): 2-hour forecast, rain gauges, lightning and wind, updated every 5 minutes. The sky follows the time in Singapore. Zoom in to see real buildings from OpenStreetMap (© OpenStreetMap contributors). Your location stays on this device. The disasters are pretend.</p></div>`;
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
    c.innerHTML = `<button type="button" data-wx="close" aria-label="Close">×</button><h3>${esc(a.name)}</h3><div class="wx-big" aria-hidden="true">${icon(a.k)}</div><p>${esc(a.text)}${a.t != null ? ` · ${a.t.toFixed(1)}°C` : ''}</p>${a.extra ? `<p style="margin-top:6px">${a.extra}</p>` : ''}<p style="opacity:.7;margin-top:4px">${REGIONS[a.reg]} · forecast for the next 2 hours</p>`;
  }

  function hint(t) { const h = $('wx-hint'); if (h) h.textContent = t || ''; }

  function tap(e) {
    const b = e.target.closest('[data-wx]'); if (!b) return;
    const a = b.dataset.wx, v = b.dataset.v;
    if (a === 'phase') { S.phase = v; for (const c of document.querySelectorAll('[data-wx="phase"]')) { c.classList.toggle('on', c.dataset.v === v); c.setAttribute('aria-selected', c.dataset.v === v); } drawPanels(); G?.setWeather(); if (S.sel) showCard(S.areas.find(x => x.name === S.sel)); }
    else if (a === 'tool') {
      audio();
      const t = TOOLS.find(x => x[0] === v);
      if (!t[2]) { S.armed = ''; armUI(); G?.fire(v); flashTool(b); return flash(t[3]); }
      const off = S.armed === v; S.armed = off ? '' : v; armUI(); if (off) flash(t[1] + ' cancelled');
    }
    else if (a === 'rebuild') { G?.rebuild(); S.armed = ''; armUI(); flashTool(b); flash('The city is rebuilt'); }
    else if (a === 'clouds') { S.clouds = !S.clouds; b.setAttribute('aria-pressed', S.clouds); b.classList.toggle('on', S.clouds); }
    else if (a === 'sound') { S.sound = !S.sound; b.setAttribute('aria-pressed', S.sound); b.classList.toggle('on', S.sound); }
    else if (a === 'region') { const list = S.areas.filter(x => x.reg === v); if (!list.length) return; const lon = list.reduce((s, x) => s + x.lon, 0) / list.length, lat = list.reduce((s, x) => s + x.lat, 0) / list.length; G?.fly(P(lon, lat), 30); $('wx-stage')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    else if (a === 'close') showCard(null);
    else if (a === 'zin' || a === 'zout') G?.zoom(a === 'zin' ? 0.55 : 1.8);
    else if (a === 'home') G?.fly([0, 0], 62, true);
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
    if (S.watch) { navigator.geolocation.clearWatch(S.watch); S.watch = 0; S.me = null; b.setAttribute('aria-pressed', 'false'); G?.me(null); hint(''); return; }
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

  /* ---------- 3D ---------- */
  async function start3d() {
    let T, Orbit;
    try { T = await import(THREE_URL); ({ OrbitControls: Orbit } = await import(THREE_URL + '/examples/jsm/controls/OrbitControls.js')); }
    catch { const m = $('wx-msg'); if (m) m.textContent = 'The 3D map could not load. Check your internet. The forecast cards below still work.'; return; }
    const stage = $('wx-stage'), cv = $('wx-cv'); if (!stage || !cv) return;
    let R;
    try { R = new T.WebGLRenderer({ canvas: cv, antialias: !PHONE, powerPreference: 'high-performance' }); if (!R.getContext()) throw 0; }
    catch { const m = $('wx-msg'); if (m) m.textContent = "The 3D map can't load on this device (3D graphics are turned off or not supported). The forecast cards below still work."; return; }
    $('wx-msg')?.remove();
    R.setPixelRatio(Math.min(devicePixelRatio || 1, PHONE ? 1.5 : 1.75));
    R.shadowMap.enabled = !PHONE; R.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, 0.1, 600);
    scene.fog = new T.Fog('#8cc8ff', 90, 230);
    cam.position.set(0, 42, 52);
    const ctl = new Orbit(cam, cv); ctl.enableDamping = true; ctl.dampingFactor = 0.08; ctl.minDistance = 1.6; ctl.maxDistance = 120; ctl.maxPolarAngle = 1.36; ctl.target.set(0, 0, 0);
    const hemi = new T.HemisphereLight('#cfe9ff', '#3a5a3a', 0.9); scene.add(hemi);
    const sun = new T.DirectionalLight('#fff4e0', 1.6); sun.castShadow = !PHONE; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 30, bottom: -30, near: 1, far: 200 }); scene.add(sun, sun.target);
    const LAND = 0.6, SEA = 0.22;

    /* island */
    const shapeOf = pts => { const s = new T.Shape(); pts.forEach(([lo, la], i) => { const [x, z] = P(lo, la); i ? s.lineTo(x, -z) : s.moveTo(x, -z); }); return s; };
    const polys = [MAIN, ...ISLES].map(p => p.map(([lo, la]) => P(lo, la)));
    const inside = (x, z) => polys.some(poly => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; });
    const landTop = new T.MeshStandardMaterial({ color: '#6fae5c', roughness: 0.95 }), cliff = new T.MeshStandardMaterial({ color: '#c9b48a', roughness: 1 });
    const geo = new T.ExtrudeGeometry([MAIN, ...ISLES].map(shapeOf), { depth: LAND, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.25, bevelSegments: 2, curveSegments: 1 });
    geo.rotateX(-Math.PI / 2);
    const island = new T.Mesh(geo, [landTop, cliff]); island.receiveShadow = true; scene.add(island);
    const TOP = LAND + 0.08;

    /* sea */
    const seaGeo = new T.PlaneGeometry(260, 260, PHONE ? 70 : 110, PHONE ? 70 : 110); seaGeo.rotateX(-Math.PI / 2);
    const seaMat = new T.MeshStandardMaterial({ color: '#1f6fa8', roughness: 0.32, metalness: 0.15 });
    const sea = new T.Mesh(seaGeo, seaMat); sea.position.y = SEA; sea.receiveShadow = true; scene.add(sea);
    const seaPos = seaGeo.attributes.position, seaX = new Float32Array(seaPos.count), seaZ = new Float32Array(seaPos.count);
    for (let i = 0; i < seaPos.count; i++) { seaX[i] = seaPos.getX(i); seaZ[i] = seaPos.getZ(i); }

    /* land use, placed from a map of Singapore (simplified) */
    const km = pts => pts.map(([lo, la]) => P(lo, la));
    const inPoly = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
    const CBD = P(103.851, 1.284);
    const TOWNS = [[103.945, 1.353], [103.928, 1.325], [103.950, 1.373], [103.905, 1.405], [103.895, 1.392], [103.888, 1.371], [103.845, 1.370], [103.848, 1.351], [103.850, 1.334], [103.836, 1.429], [103.786, 1.437], [103.820, 1.449], [103.745, 1.385], [103.770, 1.378], [103.750, 1.350], [103.705, 1.340], [103.765, 1.315], [103.805, 1.294], [103.822, 1.282], [103.885, 1.318], [103.870, 1.352], [103.905, 1.335], [103.690, 1.350]].map(([lo, la]) => P(lo, la));
    const RES = [[103.822, 1.343, 0.9, 0.5], [103.808, 1.372, 0.9, 0.45], [103.803, 1.400, 1.3, 0.55], [103.835, 1.412, 0.9, 0.4], [103.735, 1.428, 1.5, 0.55], [103.930, 1.341, 0.5, 0.35], [103.738, 1.315, 0.5, 0.9], [103.857, 1.283, 0.75, 0.45]].map(([lo, la, rx, rz]) => [...P(lo, la), rx, rz]);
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
    const bMat = new T.MeshStandardMaterial({ roughness: 0.55, metalness: 0.2, emissive: '#ffcf7a', emissiveIntensity: 0 });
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

    /* ground details: forest, reservoirs, airport, expressways */
    const flatShape = (poly, color, y) => { const s = new T.Shape(); poly.forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z)); const g = new T.ShapeGeometry(s); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color, roughness: 1 })); m.position.y = y; m.receiveShadow = true; scene.add(m); return m; };
    const forestMesh = flatShape(FOREST, '#3f7a3a', TOP + 0.01); flatShape(AIRPORT, '#9aa39a', TOP + 0.01);
    const resMat = new T.MeshStandardMaterial({ color: '#2a7fb8', roughness: 0.25, metalness: 0.1 });
    for (const [cx, cz, rx, rz] of RES) { const m = new T.Mesh(new T.CircleGeometry(1, 28), resMat); m.rotation.x = -Math.PI / 2; m.scale.set(rx, rz, 1); m.position.set(cx, TOP + 0.02, cz); scene.add(m); }
    const strip = (a, b, w, color, y) => { const [x1, z1] = P(...a), [x2, z2] = P(...b), len = Math.hypot(x2 - x1, z2 - z1), m = new T.Mesh(new T.BoxGeometry(len, 0.02, w), new T.MeshStandardMaterial({ color, roughness: 0.9 })); m.position.set((x1 + x2) / 2, y, (z1 + z2) / 2); m.rotation.y = -Math.atan2(z2 - z1, x2 - x1); scene.add(m); return m; };
    strip([103.984, 1.334], [104.001, 1.373], 0.22, '#3b3f45', TOP + 0.025); strip([103.996, 1.330], [104.013, 1.369], 0.22, '#3b3f45', TOP + 0.025);
    const roadMat = new T.MeshStandardMaterial({ color: '#5b6068', roughness: 0.9, emissive: '#ffb347', emissiveIntensity: 0 });
    const ROADS = [[[103.66, 1.335], [103.73, 1.335], [103.765, 1.330], [103.80, 1.326], [103.84, 1.325], [103.87, 1.330], [103.91, 1.336], [103.95, 1.346], [103.985, 1.360]],
      [[103.845, 1.282], [103.845, 1.310], [103.850, 1.340], [103.851, 1.370], [103.852, 1.392], [103.870, 1.410]],
      [[103.862, 1.288], [103.89, 1.297], [103.93, 1.306], [103.97, 1.320], [103.99, 1.342]],
      [[103.64, 1.318], [103.70, 1.312], [103.75, 1.302], [103.79, 1.290], [103.83, 1.276], [103.855, 1.276]],
      [[103.772, 1.338], [103.772, 1.380], [103.770, 1.430], [103.768, 1.445]],
      [[103.745, 1.395], [103.80, 1.412], [103.86, 1.402], [103.90, 1.386], [103.96, 1.372]],
      [[103.742, 1.340], [103.738, 1.385]], [[103.89, 1.300], [103.892, 1.350], [103.905, 1.400]]];
    const roadsArr = [];
    for (const r of ROADS) { const c = new T.CatmullRomCurve3(r.map(([lo, la]) => { const [x, z] = P(lo, la); return new T.Vector3(x, TOP + 0.03, z); })); const g = new T.TubeGeometry(c, r.length * 8, 0.07, 3, false); g.scale(1, 0.25, 1); const m = new T.Mesh(g, roadMat); m.position.y = TOP * 0.75 + 0.02; scene.add(m); roadsArr.push(m); }

    /* trees in the forest, Sentosa and Pulau Ubin */
    const treeG = new T.ConeGeometry(0.16, 0.5, 6); treeG.translate(0, 0.25, 0);
    const TN = PHONE ? 500 : 1100, trees = new T.InstancedMesh(treeG, new T.MeshStandardMaterial({ color: '#2f6b2e', roughness: 1 }), TN), TX = [];
    for (let n = 0, g = 0; n < TN && g < 30000; g++) { const x = rnd(-24, 26), z = rnd(-14, 13), zz = zone(x, z); const ok = zz === 'forest' || (zz === 'low' && Math.random() < 0.05) || (inside(x, z) && (inPoly(km(ISLES[1]), x, z) || inPoly(km(ISLES[2]), x, z))); if (!ok) continue; const s = rnd(0.7, 1.4); m4.compose(v3.set(x, TOP, z), q.identity(), sc.set(s, s, s)); trees.setMatrixAt(n, m4); trees.setColorAt(n, col.setHSL(0.3 + rnd(-0.03, 0.03), 0.45, rnd(0.2, 0.32))); TX.push([x, z, s]); n++; }
    trees.count = TX.length; trees.castShadow = !PHONE; scene.add(trees);
    const flattenTrees = (x, z, r) => { let any = false; TX.forEach((t, i) => { if (t[2] && Math.hypot(t[0] - x, t[1] - z) < r) { t[2] = 0; m4.compose(v3.set(t[0], -5, t[1]), q.identity(), sc.set(0.01, 0.01, 0.01)); trees.setMatrixAt(i, m4); any = true; } }); if (any) trees.instanceMatrix.needsUpdate = true; };
    const regrowTrees = () => { TX.forEach((t, i) => { if (!t[2]) { t[2] = 1; m4.compose(v3.set(t[0], TOP, t[1]), q.identity(), sc.set(1, 1, 1)); trees.setMatrixAt(i, m4); } }); trees.instanceMatrix.needsUpdate = true; };

    /* landmarks and ships: they can be knocked over too */
    const L = [], mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.2, ...o });
    const addL = (g, lon, lat, name, ship) => { const [x, z] = P(lon, lat); g.position.set(x, ship ? SEA : TOP, z); g.traverse(o => { if (o.isMesh) { o.castShadow = !PHONE; } }); scene.add(g); L.push({ g, name, x, z, y: g.position.y, ry: g.rotation.y, home: [x, g.position.y, z, g.rotation.y], st: 0, vx: 0, vy: 0, vz: 0, sx: 0, sz: 0, ship: !!ship, drift: ship ? rnd(0.15, 0.4) * (Math.random() < 0.5 ? 1 : -1) : 0, h: 1 }); return g; };
    { const g = new T.Group(); for (let i = 0; i < 3; i++) { const t = new T.Mesh(new T.BoxGeometry(0.28, 2.6, 0.5), mat('#dfe6ee', { metalness: 0.5, roughness: 0.25 })); t.position.set((i - 1) * 0.42, 1.3, 0); g.add(t); } const sp = new T.Mesh(new T.BoxGeometry(1.75, 0.1, 0.42), mat('#cfd8e2')); sp.position.set(0.12, 2.65, 0); g.add(sp); g.rotation.y = 0.35; addL(g, 103.8607, 1.2834, 'Marina Bay Sands'); }
    { const g = new T.Group(), ring = new T.Mesh(new T.TorusGeometry(0.75, 0.04, 6, 40), mat('#e9edf2')); ring.position.y = 1; g.add(ring); for (let i = 0; i < 16; i++) { const p = new T.Mesh(new T.BoxGeometry(0.06, 0.06, 0.12), mat('#9fd0ff')); const a = i / 16 * 6.28; p.position.set(Math.cos(a) * 0.75, 1 + Math.sin(a) * 0.75, 0); g.add(p); } const leg = new T.Mesh(new T.BoxGeometry(0.06, 1, 0.3), mat('#bfc7cf')); leg.position.y = 0.4; g.add(leg); g.rotation.y = 0.8; addL(g, 103.8634, 1.2893, 'Singapore Flyer'); }
    for (let i = 0; i < 6; i++) { const g = new T.Group(), c = new T.Mesh(new T.CylinderGeometry(0.16, 0.03, 0.75, 8), mat(['#b04ac4', '#d8579b', '#7a4fd1'][i % 3], { emissive: '#ff5fd2', emissiveIntensity: 0 })); c.position.y = 0.38; g.add(c); g.userData.glow = c; addL(g, 103.8636 + (i % 3) * 0.0016, 1.2810 + (i / 3 | 0) * 0.0013, 'Gardens by the Bay'); }
    { const g = new T.Group(), s = new T.Mesh(new T.CylinderGeometry(0.07, 0.1, 1.5, 8), mat('#e5e8ec')), top = new T.Mesh(new T.CylinderGeometry(0.22, 0.12, 0.2, 10), mat('#3d5a73', { metalness: 0.6 })); s.position.y = 0.75; top.position.y = 1.55; g.add(s, top); addL(g, 103.9893, 1.3521, 'Changi control tower'); }
    { const g = new T.Group(), hill = new T.Mesh(new T.ConeGeometry(1.6, 0.9, 20), mat('#3a7333', { roughness: 1 })); hill.position.y = 0.45; g.add(hill); addL(g, 103.7764, 1.3541, 'Bukit Timah Hill'); L[L.length - 1].fixed = true; }
    for (let i = 0; i < (PHONE ? 14 : 26); i++) { const lo = rnd(103.675, 103.722), la = rnd(1.258, 1.284); if (!inPoly(CHEM, ...P(lo, la))) { i--; continue; } const g = new T.Group(), r = rnd(0.12, 0.22), t = new T.Mesh(new T.CylinderGeometry(r, r, rnd(0.2, 0.35), 14), mat(Math.random() < 0.7 ? '#e7e9ec' : '#c9cfd6')); t.position.y = 0.15; g.add(t); if (Math.random() < 0.2) { const ch = new T.Mesh(new T.CylinderGeometry(0.03, 0.04, 1.1, 6), mat('#c5534a')); ch.position.set(r + 0.05, 0.55, 0); g.add(ch); } addL(g, lo, la, 'Jurong Island'); }
    for (let i = 0; i < (PHONE ? 10 : 22); i++) { const g = new T.Group(), hull = new T.Mesh(new T.BoxGeometry(0.9, 0.16, 0.24), mat(pick(['#7a2b25', '#1f2c3a', '#2f4f6b', '#3a3a3a']))); hull.position.y = 0.04; const deck = new T.Mesh(new T.BoxGeometry(0.2, 0.18, 0.2), mat('#f2f2f2')); deck.position.set(-0.3, 0.2, 0); g.add(hull, deck); if (Math.random() < 0.6) { const box = new T.Mesh(new T.BoxGeometry(0.5, 0.1, 0.2), mat(pick(['#d9822b', '#3a7ab8', '#c23b3b', '#3b9b5a']))); box.position.set(0.1, 0.16, 0); g.add(box); } const south = Math.random() < 0.75; addL(g, south ? rnd(103.62, 104.05) : rnd(104.05, 104.12), south ? rnd(1.205, 1.245) : rnd(1.27, 1.38), 'Ship', true); }
    const NL = L.length;
    /* real buildings from OpenStreetMap, loaded for the area on screen when zoomed in */
    const OSM = ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
    const TILE = 0.008, VX = 2 / 1000, tiles = new Map(), real = new T.Group(); scene.add(real);
    const realMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.12, emissive: '#ffcf7a', emissiveIntensity: 0 });
    let osmBusy = 0, osmFail = 0, merge = null, osmTurn = 0;
    const TYPE = { apartments: ['Flats', '#f1ece2'], residential: ['Flats', '#f1ece2'], house: ['House', '#e3c6aa'], detached: ['House', '#e3c6aa'], terrace: ['Terrace houses', '#e3c6aa'], commercial: ['Offices', '#cfd8e2'], office: ['Offices', '#cfd8e2'], retail: ['Shops', '#e6d6c8'], industrial: ['Factory', '#b9bdc2'], warehouse: ['Warehouse', '#b9bdc2'], school: ['School', '#efd9a7'], university: ['University', '#efd9a7'], hospital: ['Hospital', '#f2f2f2'], hotel: ['Hotel', '#d7cbe8'], church: ['Church', '#efe3cf'], mosque: ['Mosque', '#efe3cf'], temple: ['Temple', '#e8c9a0'], train_station: ['Station', '#cfd3d8'], parking: ['Car park', '#c7c9cc'], garage: ['Car park', '#c7c9cc'] };
    const ORDER = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
    function wantTiles(camD) {
      const o = $('wx-osm'); if (!o) return;
      if (camD > 16) { o.textContent = camD < 40 ? 'Zoom in more to see real buildings' : ''; return; }
      const lon = ctl.target.x / 111 + 103.82, lat = -ctl.target.z / 111 + 1.355, ci = Math.floor(lon / TILE), cj = Math.floor(lat / TILE);
      if (osmFail > 3) { o.textContent = 'Real buildings are not loading now. Try later.'; return; }
      for (const [di, dj] of ORDER) {
        const i = ci + di, j = cj + dj, k = i + ',' + j; if (tiles.has(k)) continue;
        const [x0, z0] = P(i * TILE, (j + 1) * TILE), [x1, z1] = P((i + 1) * TILE, j * TILE);
        if (![[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]].some(([x, z]) => inside(x, z) || inPoly(CHEM, x, z))) { tiles.set(k, { list: [] }); continue; }
        if (osmBusy >= 2) { o.textContent = 'Loading real buildings…'; return; }
        void loadTile(i, j, k, [x0, z0, x1, z1]); o.textContent = 'Loading real buildings…'; if (osmBusy >= 2) return;
      }
      o.textContent = osmBusy ? 'Loading real buildings…' : '';
    }
    async function loadTile(i, j, k, box) {
      osmBusy++; const first = osmTurn++ % OSM.length; tiles.set(k, { list: [], box, loading: true });
      try {
        merge ||= (await import(THREE_URL + '/examples/jsm/utils/BufferGeometryUtils.js')).mergeGeometries;
        const s0 = j * TILE, w0 = i * TILE, q = `[out:json][timeout:25];way["building"](${s0.toFixed(4)},${w0.toFixed(4)},${(s0 + TILE).toFixed(4)},${(w0 + TILE).toFixed(4)});out geom tags 4000;`;
        let data = null;
        for (const u of [OSM[first], ...OSM.filter((_, n) => n !== first)]) { try { const res = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }); if (res.ok) { data = await res.json(); break; } } catch { } }
        if (!data) throw new Error('osm');
        const list = [];
        for (const e of data.elements || []) {
          const g = e.geometry, tg = e.tags || {}; if (!g || g.length < 4) continue;
          const pts = g.map(p => P(p.lon, p.lat)); let cx = 0, cz = 0; for (const [x, z] of pts) { cx += x; cz += z; } cx /= pts.length; cz /= pts.length;
          const lv = parseInt(tg['building:levels']) || 0, ty = TYPE[tg.building] || null;
          let m = parseFloat(tg.height) || (lv ? lv * 3.3 : 0) || (tg.building === 'house' || tg.building === 'detached' || tg.building === 'terrace' ? 8 : tg.building === 'apartments' || tg.building === 'residential' ? 36 : 10);
          m = Math.max(3, Math.min(m, 320));
          const label = ty ? ty[0] : m > 60 ? 'Tower' : 'Building', color = m > 90 && !ty ? '#a9c4dc' : m > 90 && ty?.[0] === 'Offices' ? '#a9c4dc' : ty ? ty[1] : '#e4e0d8';
          list.push({ pts, x: cx, z: cz, m, lv, name: tg.name || tg['addr:housename'] || '', label, color, alive: true, r: Math.max(...pts.map(([x, z]) => Math.hypot(x - cx, z - cz))) });
        }
        const t = tiles.get(k); t.list = list; t.loading = false;
        const [x0, z0, x1, z1] = box;
        if (list.length) {
          for (let n = 0; n < NB; n++) if (B.x[n] >= x0 && B.x[n] <= x1 && B.z[n] >= z0 && B.z[n] <= z1) { B.hid[n] = 1; setB(n); }
          bld.instanceMatrix.needsUpdate = true;
          for (const l of L) if (!l.ship && !l.fixed && l.x >= x0 && l.x <= x1 && l.z >= z0 && l.z <= z1) { l.hid = true; l.g.visible = false; }
          flattenTrees((x0 + x1) / 2, (z0 + z1) / 2, 0);
        }
        drawTile(t); osmFail = 0;
      } catch { tiles.delete(k); osmFail++; }
      osmBusy--;
    }
    const cTmp = new T.Color();
    function drawTile(t) {
      if (t.mesh) { real.remove(t.mesh); t.mesh.geometry.dispose(); t.mesh = null; }
      const geos = [];
      for (const b of t.list) {
        if (!b.alive) continue;
        if (!b.geo) {
          const sh = new T.Shape(); b.pts.forEach(([x, z], n) => n ? sh.lineTo(x, -z) : sh.moveTo(x, -z));
          const g = new T.ExtrudeGeometry(sh, { depth: b.m * VX, bevelEnabled: false, curveSegments: 1 }); g.deleteAttribute('uv');
          const c = new Float32Array(g.attributes.position.count * 3); cTmp.set(b.color).offsetHSL(0, 0, (Math.random() - 0.5) * 0.06);
          for (let n = 0; n < c.length; n += 3) { c[n] = cTmp.r; c[n + 1] = cTmp.g; c[n + 2] = cTmp.b; }
          g.setAttribute('color', new T.BufferAttribute(c, 3)); b.geo = g.index ? g.toNonIndexed() : g;
        }
        geos.push(b.geo);
      }
      if (!geos.length || !merge) return;
      const g = merge(geos, false); if (!g) return; g.rotateX(-Math.PI / 2); g.computeBoundingSphere();
      const m = new T.Mesh(g, realMat); m.position.y = TOP; m.castShadow = m.receiveShadow = !PHONE; real.add(m); t.mesh = m;
    }
    function realHit(x, z, r) {
      for (const t of tiles.values()) {
        if (!t.list.length) continue; let hit = 0;
        for (const b of t.list) if (b.alive && Math.hypot(b.x - x, b.z - z) < r + b.r * 0.5) { b.alive = false; hit++; S.down++; spark(b.x, TOP + b.m * VX, b.z, 10, 2.2, Math.random() < 0.5 ? 1 : 0); }
        if (hit) drawTile(t);
      }
    }
    function realReset() { for (const t of tiles.values()) { let any = false; for (const b of t.list) if (!b.alive) { b.alive = true; any = true; } if (any) drawTile(t); } }
    function realAt(x, z) {
      let best = null, d = 1e9;
      for (const t of tiles.values()) for (const b of t.list) { if (!b.alive) continue; const e = Math.hypot(b.x - x, b.z - z); if (e > b.r + 0.05) continue; if (inPoly(b.pts, x, z)) return b; if (e < d) { d = e; best = b; } }
      return best;
    }

    /* you-are-here marker */
    const meG = new T.Group(); meG.visible = false; scene.add(meG);
    const meDot = new T.Mesh(new T.SphereGeometry(0.06, 16, 12), new T.MeshBasicMaterial({ color: '#2563eb' })); meDot.position.y = 0.06;
    const meBeam = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 3, 6), new T.MeshBasicMaterial({ color: '#60a5fa', transparent: true, opacity: 0.55 })); meBeam.position.y = 1.5;
    const flat = (r0, r1, c, o) => { const m = new T.Mesh(new T.RingGeometry(r0, r1, 40), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.02; return m; };
    const meRing = flat(0.07, 0.09, '#60a5fa', 0.7), meAcc = flat(0, 1, '#3b82f6', 0.15);
    meG.add(meDot, meBeam, meRing, meAcc);

    const X = i => i < NB ? B.x[i] : L[i - NB].x, Z = i => i < NB ? B.z[i] : L[i - NB].z, HH = i => i < NB ? B.h[i] : L[i - NB].h;

    /* stars, clouds, rain, sprites */
    const starG = new T.BufferGeometry(), sp = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) { const a = Math.random() * Math.PI * 2, e = Math.random() * 1.2 + 0.15, r = 220; sp.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3); }
    starG.setAttribute('position', new T.BufferAttribute(sp, 3));
    const stars = new T.Points(starG, new T.PointsMaterial({ color: '#fff', size: 1.1, transparent: true, opacity: 0, fog: false })); scene.add(stars);

    const puffG = new T.SphereGeometry(1, PHONE ? 8 : 12, PHONE ? 6 : 10), puffMat = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.72, depthWrite: false });
    const MAXP = 520, puffs = new T.InstancedMesh(puffG, puffMat, MAXP); puffs.count = 0; scene.add(puffs);
    let cloudList = [];
    const RMAX = PHONE ? 2600 : 5200, rainG = new T.BufferGeometry(), rainP = new Float32Array(RMAX * 3);
    rainG.setAttribute('position', new T.BufferAttribute(rainP, 3)); rainG.setDrawRange(0, 0);
    const rain = new T.Points(rainG, new T.PointsMaterial({ color: '#bcd7ff', size: 0.09, transparent: true, opacity: 0.8 })); scene.add(rain);
    let drops = [];
    const sprites = new T.Group(); scene.add(sprites);
    const texCache = {};
    const tex = em => texCache[em] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = '96px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(em, 64, 70); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
    const storms = [];

    function setWeather() {
      sprites.clear(); cloudList = []; drops = []; storms.length = 0;
      for (const a of S.areas) {
        const [x, z] = P(a.lon, a.lat);
        const s = new T.Sprite(new T.SpriteMaterial({ map: tex(icon(a.k)), depthWrite: false, fog: false })); s.position.set(x, 7.6, z); s.scale.setScalar(PHONE ? 1.5 : 1.15); s.userData = { a, bob: Math.random() * 6 }; sprites.add(s);
        const puffN = a.k === 'cloud' || a.k === 'storm' ? 4 : a.k === 'rain' ? 3 : a.k === 'part' ? 2 : a.k === 'haze' ? 2 : 0;
        for (let i = 0; i < puffN && cloudList.length < MAXP; i++) cloudList.push({ cx: x, cz: z, ox: (Math.random() - 0.5) * 3.2, oz: (Math.random() - 0.5) * 2.4, y: 5.6 + Math.random() * 0.7, r: 0.45 + Math.random() * 0.5, ph: Math.random() * 6, dark: a.k === 'storm' ? 0.45 : a.k === 'rain' ? 0.7 : a.k === 'haze' ? 0.85 : 1 });
        if ((a.k === 'rain' || a.k === 'storm') && !S.rain.length) { const n = a.k === 'storm' ? 140 : 100; for (let i = 0; i < n && drops.length < RMAX; i++) drops.push({ cx: x, cz: z, x: x + (Math.random() - 0.5) * 3.4, z: z + (Math.random() - 0.5) * 2.6, y: TOP + Math.random() * 5.2, v: 9 + Math.random() * 4, wide: 1 }); }
        if (a.k === 'storm' && !S.strikes.length) storms.push({ x, z, next: 3 + Math.random() * 8 });
      }
      /* rain falling right now at NEA rain gauges, and real lightning */
      for (const g of S.rain) {
        if (!(g.v > 0)) continue; const [x, z] = P(g.lon, g.lat), heavy = Math.min(1, g.v / 2);
        for (let i = 0; i < 2 + heavy * 3 && cloudList.length < MAXP; i++) cloudList.push({ cx: x, cz: z, ox: (Math.random() - 0.5) * 1.8, oz: (Math.random() - 0.5) * 1.6, y: 4.6 + Math.random() * 0.6, r: 0.5 + Math.random() * 0.4, ph: Math.random() * 6, dark: 0.55 - heavy * 0.2 });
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
    const skyCol = new T.Color(), tmp = new T.Color();
    function stepEnv(dt) {
      const [a, b, l] = SKY[env.target], k = Math.min(1, dt * 1.6);
      env.sky.lerp(tmp.set(a), k); env.hor.lerp(tmp.set(b), k); env.light += (l - env.light) * k;
      const darkK = Math.max(0, 1 - env.dark * 0.75);
      skyCol.copy(env.sky).multiplyScalar(darkK); scene.background = skyCol; scene.fog.color.copy(env.hor).lerp(skyCol, 0.5).multiplyScalar(darkK);
      const h = S.phase === 'live' ? sgHour() : PHASES[env.target][1], ang = (h - 6) / 12 * Math.PI, up = Math.sin(ang);
      sun.position.set(Math.cos(ang) * 60, Math.max(8, up * 60) + 6, -22); sun.intensity = Math.max(0.12, env.light * (up > 0 ? 1.4 : 0.35)) * darkK;
      sun.color.set(env.target === 'evening' || env.target === 'morning' ? '#ffc08a' : env.target === 'night' ? '#9fb4ff' : '#fff4e0');
      hemi.intensity = (0.35 + env.light * 0.6) * darkK; hemi.color.copy(env.hor);
      const night = env.target === 'night' ? 1 : env.target === 'evening' ? 0.35 : 0;
      bMat.emissiveIntensity += (night * 0.11 - bMat.emissiveIntensity) * k; roadMat.emissiveIntensity = night * 0.9; realMat.emissiveIntensity = night * 0.16; for (const l of L) if (l.g.userData.glow) l.g.userData.glow.material.emissiveIntensity = night * 1.2; stars.material.opacity += (night - stars.material.opacity) * k;
      seaMat.color.set(env.target === 'night' ? '#0d2a4a' : env.target === 'evening' ? '#2b4f7a' : '#1f6fa8');
      landTop.color.set(env.target === 'night' ? '#33453a' : '#8fae80'); forestMesh.material.color.set(env.target === 'night' ? '#1f3a22' : '#3f7a3a');
    }

    /* effects */
    const fx = [];
    const fireG = new T.BufferGeometry(), FMAX = 700, fireP = new Float32Array(FMAX * 3), fireC = new Float32Array(FMAX * 3), fireL = new Float32Array(FMAX), fireV = new Float32Array(FMAX * 3);
    fireG.setAttribute('position', new T.BufferAttribute(fireP, 3)); fireG.setAttribute('color', new T.BufferAttribute(fireC, 3));
    const fire = new T.Points(fireG, new T.PointsMaterial({ size: 0.45, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); scene.add(fire);
    let fireI = 0;
    for (let i = 0; i < FMAX; i++) fireP[i * 3 + 1] = -99;
    const spark = (x, y, z, n, spd = 4, hot = 1) => { for (let k = 0; k < n; k++) { const i = fireI = (fireI + 1) % FMAX; fireP.set([x, y, z], i * 3); const a = Math.random() * 6.28, s = Math.random() * spd; fireV.set([Math.cos(a) * s, Math.random() * spd * 1.2, Math.sin(a) * s], i * 3); fireL[i] = 0.6 + Math.random() * 0.9; fireC.set(hot ? [1, 0.45 + Math.random() * 0.4, 0.1] : [0.5, 0.5, 0.55], i * 3); } };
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
            const bx = x + (Math.random() - 0.5) * 12, bz = z + (Math.random() - 0.5) * 9; let hit = -1, best = 3;
            near(bx, bz, 3, (i, d) => { if (B.st[i] === 0 && d < best) { best = d; hit = i; } }, true);
            const tx = hit >= 0 ? B.x[hit] : bx, tz = hit >= 0 ? B.z[hit] : bz, ty = hit >= 0 ? B.y[hit] + B.h[hit] : groundAt(bx, bz);
            bolt(tx, ty, tz);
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
          if (t >= 1) sea.userData.wave = null;
        } });
        boom(0.9); shake = 0.5;
      },
      quake() {
        boom(1.3);
        fx.push({ t: 0, life: 4.5, step: (e, t, dt) => { shake = Math.max(shake, 0.9 * (1 - t)); island.position.set((Math.random() - 0.5) * 0.12 * (1 - t), 0, (Math.random() - 0.5) * 0.12 * (1 - t)); for (let n = 0; n < 3; n++) if (Math.random() < dt * 40 * (1 - t)) { const i = Math.random() * (NB + NL) | 0; if (i >= NB ? !L[i - NB].ship : B.st[i] === 0 && Math.random() < B.h[i] / 4 + 0.2) fling(i, (Math.random() - 0.5) * 2, 0.5 + Math.random(), (Math.random() - 0.5) * 2); } if (t >= 1) island.position.set(0, 0, 0); } });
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
      for (const c of [...craters.children]) { scene.remove(c); craters.remove(c); c.geometry.dispose(); }
      for (const l of L) { l.st = 0; [l.x, l.y, l.z] = l.home; l.g.position.set(l.x, l.y, l.z); l.g.rotation.set(0, l.home[3], 0); }
      realReset(); regrowTrees(); S.down = 0; env.dark = 0; stats();
    }
    function stats() { const s = $('wx-stats'); if (s) s.innerHTML = S.down ? `Buildings down <b>${S.down}</b> of ${NB + NL} · pretend damage S$${(S.down * 0.42).toFixed(1)} billion` : ''; }

    /* camera fly-to */
    let flyTo = null;
    function fly([x, z], dist = 30) { flyTo = { t: new T.Vector3(x, TOP, z), d: dist }; }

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
      const rb = ray.intersectObjects(real.children, false)[0]; if (rb) { const b = realAt(rb.point.x, rb.point.z); if (b) { const lon = b.x / 111 + 103.82, lat = -b.z / 111 + 1.355, a = areaNear(lon, lat); if (a) return showCard({ ...a, name: b.name || b.label, extra: `${b.name ? b.label + ' · ' : ''}about ${Math.round(b.m)} m tall${b.lv ? ` · ${b.lv} floors` : ''}` }); } }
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
    let last = performance.now(), frame = 0, raf = 0, tileAt = 0, wasFar = true;
    function loop(now) {
      if (!$('weather') || $('wx-cv') !== cv) { ro.disconnect(); R.dispose(); G = null; return; }
      raf = requestAnimationFrame(loop);
      if (document.hidden) { last = now; return; }
      const dt = Math.min(0.05, (now - last) / 1000), t = now / 1000; last = now; frame++;
      stepEnv(dt);
      /* sea waves and the giant wave */
      const wv = sea.userData.wave;
      for (let i = 0; i < seaPos.count; i++) { const x = seaX[i], z = seaZ[i]; let y = CALM ? 0 : Math.sin(x * 0.35 + t * 1.3) * 0.05 + Math.cos(z * 0.4 + t * 1.1) * 0.05; if (wv) { const d = x - wv.front; y += wv.amp * Math.exp(-d * d / 6) * (d > 0 ? 1 : 0.6) + (d > 0 ? 0 : 0.35 * Math.exp(d / 20)); } seaPos.setY(i, y); }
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
      for (const l of L) if (l.ship && l.st === 0) { l.x += l.drift * dt; if (l.x > 40) l.x = -40; if (l.x < -40) l.x = 40; l.g.position.set(l.x, SEA + (sea.userData.wave ? Math.max(0, 3.2 * Math.exp(-((l.x - sea.userData.wave.front) ** 2) / 6)) : Math.sin(t + l.x) * 0.03), l.z); l.g.rotation.y = l.drift > 0 ? 0 : Math.PI; }
      /* effects */
      for (let k = fx.length - 1; k >= 0; k--) { const f = fx[k]; f.t += dt; const tt = Math.min(1, f.t / f.life); f.step(f.t, tt, dt); if (tt >= 1) fx.splice(k, 1); }
      for (let i = 0; i < FMAX; i++) { if (fireL[i] <= 0) continue; fireL[i] -= dt; fireV[i * 3 + 1] -= 3 * dt; fireP[i * 3] += fireV[i * 3] * dt; fireP[i * 3 + 1] += fireV[i * 3 + 1] * dt; fireP[i * 3 + 2] += fireV[i * 3 + 2] * dt; const f = Math.max(0, fireL[i]); fireC[i * 3] *= 0.985; fireC[i * 3 + 1] *= 0.97; fireC[i * 3 + 2] *= 0.97; if (f <= 0) fireP[i * 3 + 1] = -99; }
      fireG.attributes.position.needsUpdate = true; fireG.attributes.color.needsUpdate = true;
      flash = Math.max(0, flash - dt * 4); flashLight.intensity = flash * 80;
      /* clouds, rain, lightning in thundery areas */
      cloudList.forEach((c, i) => { const dx = Math.sin(t * 0.12 + c.ph) * 0.8; v3.set(c.cx + c.ox + dx, c.y + Math.sin(t * 0.5 + c.ph) * 0.08, c.cz + c.oz); sc.set(c.r * 1.5, c.r * 0.8, c.r); m4.compose(v3, q.identity(), sc); puffs.setMatrixAt(i, m4); });
      const camD = cam.position.distanceTo(ctl.target); puffMat.opacity = S.clouds ? Math.max(0, Math.min(0.7, (camD - 12) / 30)) : 0; rain.visible = camD > 3; const far = camD > 14 || !real.children.length; if (far !== wasFar) { wasFar = far; bld.visible = far; trees.visible = far; for (const m of roadsArr) m.visible = far; for (const l of L) l.g.visible = far && !l.hid; } puffs.visible = puffMat.opacity > 0.02; puffs.instanceMatrix.needsUpdate = true; puffMat.color.set(env.target === 'night' ? '#6b7590' : env.target === 'evening' ? '#ffd2b8' : '#ffffff');
      const wx = S.wind ? Math.sin((S.wind.deg + 180) * Math.PI / 180) * S.wind.kn * 0.08 : 0, wz = S.wind ? -Math.cos((S.wind.deg + 180) * Math.PI / 180) * S.wind.kn * 0.08 : 0;
      drops.forEach((d, i) => { d.y -= d.v * dt; d.x += wx * dt; d.z += wz * dt; if (d.y < TOP) { const sp = d.wide ? 1 : 0.6; d.y = TOP + 4.4 + Math.random(); d.x = d.cx + (Math.random() - 0.5) * 3.4 * sp; d.z = d.cz + (Math.random() - 0.5) * 2.6 * sp; } rainP[i * 3] = d.x; rainP[i * 3 + 1] = d.y; rainP[i * 3 + 2] = d.z; });
      if (drops.length) rainG.attributes.position.needsUpdate = true;
      for (const s of storms) { s.next -= dt; if (s.next <= 0) { s.next = s.real ? 6 + Math.random() * 6 : 6 + Math.random() * 10; if (!CALM) bolt(s.x + (Math.random() - 0.5) * 2, TOP, s.z + (Math.random() - 0.5) * 2); } }
      sprites.children.forEach(s => { s.position.y = 7.6 + Math.sin(t * 1.4 + s.userData.bob) * 0.15; });
      /* camera */
      if (flyTo) { ctl.target.lerp(flyTo.t, Math.min(1, dt * 3)); const want = v3.copy(cam.position).sub(ctl.target).setLength(flyTo.d); cam.position.lerp(want.add(ctl.target), Math.min(1, dt * 3)); if (ctl.target.distanceTo(flyTo.t) < 0.02 && Math.abs(cam.position.distanceTo(ctl.target) - flyTo.d) < 0.05) flyTo = null; }
      ctl.target.x = Math.max(-35, Math.min(35, ctl.target.x)); ctl.target.z = Math.max(-25, Math.min(25, ctl.target.z));
      ctl.update();
      if (shake > 0 && !CALM) { cam.position.x += (Math.random() - 0.5) * shake * 0.5; cam.position.y += (Math.random() - 0.5) * shake * 0.5; }
      shake = Math.max(0, shake - dt * 1.2);
      R.render(scene, cam);
      if (frame % 2 === 0) { const w = stage.clientWidth, h = stage.clientHeight; for (const l of labEls) { v3.copy(l.p).project(cam); const vis = v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1; l.el.style.display = vis ? '' : 'none'; if (vis) l.el.style.transform = `translate(${(v3.x + 1) / 2 * w}px,${(1 - v3.y) / 2 * h}px) translate(-50%,-100%)`; } }
      if (frame % 15 === 0) stats();
      if (frame % 600 === 0) { clock(); const p = livePhase(sgHour()); if (p !== env.target) { drawPanels(); setWeather(); } }
      if (now - tileAt > 400) { tileAt = now; wantTiles(camD); }
      if (meG.visible) { const k = 1 + (t * 0.8 % 1) * 2.5; meRing.scale.set(k, k, 1); meRing.material.opacity = 0.7 * (1 - (t * 0.8 % 1)); }
    }
    raf = requestAnimationFrame(loop);
    function zoom(f) { const d = Math.max(ctl.minDistance, Math.min(ctl.maxDistance, cam.position.distanceTo(ctl.target) * f)); flyTo = { t: ctl.target.clone(), d }; }
    function meSet(m, go) {
      if (!m) { meG.visible = false; return; }
      const [x, z] = P(m.lon, m.lat); meG.position.set(x, TOP, z); meG.visible = true;
      const a = Math.max(0.03, Math.min(0.6, (m.acc || 30) / 1000)); meAcc.scale.set(a, a, 1);
      if (go) fly([x, z], 2.6);
    }
    G = { setWeather, fire: fireAt, rebuild, fly, zoom, me: meSet };
    if (S.areas.length) setWeather();
  }

  function refresh() {
    clearTimeout(loadTimer);
    loadTimer = setTimeout(function again() { if (!$('weather')) return; if (!document.hidden) load(); loadTimer = setTimeout(again, 5 * 60e3); }, 5 * 60e3);
  }

  window.weatherMount = () => {
    S.armed = ''; S.down = 0; S.sel = '';
    page();
    void load();
    void start3d();
    refresh();
  };
})();
