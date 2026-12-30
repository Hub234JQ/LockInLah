/* LockInLah - SG Drive. An interactive 3D live wallpaper where a car cruises through different areas of Singapore.
   Real Singapore street loops, aerial satellite ground (Esri World Imagery), textured 3D buildings & streets from OpenFreeMap,
   PBR wet asphalt reflections, emissive city lights, volumetric headlight beams, ambient traffic and wallpaper fullscreen mode. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const THREE_URL = 'https://esm.sh/three@0.170.0';
  const SAT_URL = (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
  const OFM_PLANET = 'https://tiles.openfreemap.org/planet';
  const OFM_FALLBACK = 'https://tiles.openfreemap.org/planet/20261227_080001_pt/{z}/{x}/{y}.pbf';
  const PHONE = matchMedia('(max-width:700px)').matches || matchMedia('(pointer:coarse)').matches;
  const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const STORE_KEY = 'rq-sg-drive';

  /* 1 km = 100 world units (0.1 unit = 1 metre) for crisp street-level depth precision & shadows */
  const KM = 100, VX = 0.14;
  const MAIN_SG = [[103.605, 1.300], [103.610, 1.320], [103.625, 1.335], [103.645, 1.345], [103.662, 1.356], [103.678, 1.380], [103.688, 1.408], [103.696, 1.434], [103.706, 1.444], [103.726, 1.449], [103.742, 1.444], [103.760, 1.446], [103.778, 1.458], [103.796, 1.454], [103.812, 1.469], [103.828, 1.471], [103.842, 1.464], [103.850, 1.447], [103.856, 1.433], [103.872, 1.428], [103.892, 1.422], [103.912, 1.422], [103.924, 1.412], [103.930, 1.396], [103.946, 1.384], [103.968, 1.384], [103.991, 1.390], [104.012, 1.385], [104.038, 1.364], [104.042, 1.345], [104.018, 1.324], [103.988, 1.314], [103.952, 1.306], [103.918, 1.300], [103.884, 1.292], [103.871, 1.280], [103.864, 1.268], [103.846, 1.265], [103.830, 1.260], [103.810, 1.262], [103.790, 1.268], [103.774, 1.276], [103.758, 1.288], [103.736, 1.296], [103.716, 1.304], [103.688, 1.302], [103.660, 1.290], [103.628, 1.260], [103.612, 1.275]];
  const SENTOSA = [[103.808, 1.252], [103.825, 1.244], [103.845, 1.247], [103.848, 1.256], [103.826, 1.259]];

  const AREAS = [
    {
      id: 'marina', name: 'Marina Bay', sub: 'Downtown · CBD Skyline', center: [103.8565, 1.2848], sea: true,
      pts: [[103.8536, 1.2798], [103.8566, 1.2814], [103.8594, 1.2838], [103.8606, 1.2866], [103.8602, 1.2896], [103.8564, 1.2893], [103.8542, 1.2868], [103.8532, 1.2842], [103.8528, 1.2816]]
    },
    {
      id: 'orchard', name: 'Orchard Road', sub: 'Shopping Belt · Central', center: [103.8348, 1.3016], sea: false,
      pts: [[103.8282, 1.3054], [103.8322, 1.3041], [103.8364, 1.3021], [103.8406, 1.3002], [103.8438, 1.2988], [103.8405, 1.2974], [103.8355, 1.2994], [103.8308, 1.3016], [103.8266, 1.3036]]
    },
    {
      id: 'chinatown', name: 'Chinatown', sub: 'Singapore River · Heritage', center: [103.8448, 1.2846], sea: false,
      pts: [[103.8414, 1.2818], [103.8434, 1.2846], [103.8456, 1.2874], [103.8476, 1.2890], [103.8482, 1.2866], [103.8466, 1.2838], [103.8446, 1.2812], [103.8424, 1.2802]]
    },
    {
      id: 'bugis', name: 'Bugis', sub: 'Kampong Glam · Beach Rd', center: [103.8586, 1.3004], sea: false,
      pts: [[103.8548, 1.2986], [103.8572, 1.3012], [103.8602, 1.3038], [103.8626, 1.3018], [103.8602, 1.2988], [103.8572, 1.2966]]
    },
    {
      id: 'sentosa', name: 'Sentosa', sub: 'HarbourFront · Island Cove', center: [103.8235, 1.2572], sea: true,
      pts: [[103.8206, 1.2646], [103.8214, 1.2602], [103.8220, 1.2564], [103.8256, 1.2544], [103.8296, 1.2538], [103.8286, 1.2508], [103.8234, 1.2512], [103.8186, 1.2538], [103.8188, 1.2598]]
    },
    {
      id: 'eastcoast', name: 'East Coast', sub: 'Marine Parade · Parkway', center: [103.9245, 1.3052], sea: true,
      pts: [[103.9080, 1.2988], [103.9180, 1.3022], [103.9290, 1.3056], [103.9395, 1.3088], [103.9410, 1.3112], [103.9300, 1.3082], [103.9190, 1.3048], [103.9095, 1.3016]]
    },
    {
      id: 'jurong', name: 'Jurong Lake', sub: 'West · Lake Gardens', center: [103.7330, 1.3350], sea: false,
      pts: [[103.7418, 1.3340], [103.7365, 1.3368], [103.7295, 1.3396], [103.7248, 1.3375], [103.7258, 1.3324], [103.7320, 1.3304], [103.7392, 1.3316]]
    },
    {
      id: 'punggol', name: 'Punggol', sub: 'North-East · Waterway', center: [103.9050, 1.4042], sea: true,
      pts: [[103.8998, 1.4032], [103.9032, 1.4064], [103.9078, 1.4078], [103.9102, 1.4048], [103.9072, 1.4012], [103.9022, 1.4004]]
    },
    {
      id: 'tampines', name: 'Tampines', sub: 'East Regional Centre', center: [103.9448, 1.3518], sea: false,
      pts: [[103.9408, 1.3516], [103.9446, 1.3548], [103.9492, 1.3538], [103.9488, 1.3502], [103.9444, 1.3488], [103.9404, 1.3498]]
    },
    {
      id: 'woodlands', name: 'Woodlands', sub: 'North · Waterfront', center: [103.7880, 1.4354], sea: true,
      pts: [[103.7842, 1.4356], [103.7878, 1.4388], [103.7924, 1.4372], [103.7918, 1.4328], [103.7868, 1.4316], [103.7836, 1.4334]]
    }
  ];

  const ATMOS = [
    ['live', 'Live Weather'],
    ['rain', 'Rainy Night'],
    ['neon', 'Neon Night'],
    ['dusk', 'Golden Dusk'],
    ['day', 'Tropical Day']
  ];
  const CAMS = [
    ['orbit', 'Cinematic'],
    ['chase', 'Chase'],
    ['bumper', 'Low Wheel'],
    ['hood', 'Hood View'],
    ['drone', 'Drone']
  ];
  const CARS = [
    ['coupe', 'GT Coupe'],
    ['taxi', 'SG Taxi'],
    ['jdm', 'JDM Turbo'],
    ['hatch', 'City Hatch']
  ];
  const PAINTS = [
    ['#1d55b8', 'Marina Blue'],
    ['#c92534', 'Crimson'],
    ['#e8edf2', 'Pearl White'],
    ['#147a55', 'Emerald'],
    ['#7b8699', 'Cyber Silver'],
    ['#d98718', 'Sunset Gold']
  ];
  const SPEEDS = [
    ['slow', 'Chill', 0.65],
    ['norm', 'Cruise', 1.0],
    ['fast', 'Fast', 1.55]
  ];

  const loadPrefs = () => {
    try {
      const v = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      const atmoRaw = v.atmo === 'auto' ? 'live' : v.atmo;
      return {
        area: AREAS.some(a => a.id === v.area) ? v.area : 'marina',
        atmo: ATMOS.some(a => a[0] === atmoRaw) ? atmoRaw : 'live',
        cam: CAMS.some(c => c[0] === v.cam) ? v.cam : 'orbit',
        car: CARS.some(c => c[0] === v.car) ? v.car : 'coupe',
        paint: PAINTS.some(p => p[0] === v.paint) ? v.paint : PAINTS[0][0],
        speed: SPEEDS.some(s => s[0] === v.speed) ? v.speed : 'norm',
        tour: v.tour !== false,
        autohide: v.autohide !== false,
        rain: v.rain !== false,
        sound: !!v.sound
      };
    } catch {
      return { area: 'marina', atmo: 'live', cam: 'orbit', car: 'coupe', paint: PAINTS[0][0], speed: 'norm', tour: true, autohide: true, rain: true, sound: false };
    }
  };
  const savePrefs = () => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ area: S.area, atmo: S.atmo, cam: S.cam, car: S.car, paint: S.paint, speed: S.speed, tour: S.tour, autohide: S.autohide, rain: S.rain, sound: S.sound })); } catch { }
  };

  let S = { ...loadPrefs(), paused: false, drawer: false, wall: false, quiet: false, tourLeft: 36 };
  let G = null, idleTimer = 0, clockTimer = 0, weatherBridge = null, activeCtl = null;

  const sgHour = () => { const d = new Date(Date.now() + 8 * 3600e3); return d.getUTCHours() + d.getUTCMinutes() / 60; };
  const sgClockStr = () => new Date().toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Singapore' });
  const nearestAreaId = (lon, lat) => {
    let best = AREAS[0], d = 1e9;
    for (const a of AREAS) {
      const e = Math.hypot(a.center[0] - lon, a.center[1] - lat);
      if (e < d) { d = e; best = a; }
    }
    return best.id;
  };
  const liveState = () => {
    const a = areaObj();
    const wx = weatherBridge?.getWeatherAt?.(a.center[0], a.center[1]) || null;
    if (S.atmo !== 'live') {
      return {
        palKey: S.atmo,
        raining: S.atmo === 'rain' && S.rain,
        wet: S.atmo === 'rain' ? 1 : S.atmo === 'neon' ? 0.72 : S.atmo === 'dusk' ? 0.25 : 0,
        storm: false,
        wx
      };
    }
    const h = sgHour();
    const ph = wx?.phase || (h >= 6.5 && h < 11 ? 'morning' : h >= 11 && h < 18.2 ? 'afternoon' : h >= 18.2 && h < 19.5 ? 'evening' : 'night');
    const raining = !!(wx?.raining) && S.rain;
    const wet = wx ? (wx.rainIntensity || (wx.raining ? 0.85 : 0)) : 0;
    const palKey = ph === 'night'
      ? (raining || wet > 0.35 ? 'rain' : 'neon')
      : ph === 'evening' ? 'dusk'
      : ph === 'morning' ? (raining ? 'overcast' : 'morn')
      : (raining ? 'overcast' : 'day');
    return { palKey, raining, wet, storm: !!(wx?.storm) && S.rain, wx };
  };
  const areaObj = () => AREAS.find(a => a.id === S.area) || AREAS[0];

  /* ---------- ambient procedural rain & soft engine sound (no audio files) ---------- */
  let AC = null, audioNode = null;
  function syncAudio() {
    if (!S.sound || S.paused || !$('sg-drive')) {
      if (audioNode) { audioNode.gain.gain.setTargetAtTime(0, AC.currentTime, 0.15); }
      return;
    }
    try {
      AC ||= new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
      if (!audioNode) {
        const sr = AC.sampleRate, len = sr * 2, buf = AC.createBuffer(1, len, sr), d = buf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + w * 0.029;
          b1 = 0.985 * b1 + w * 0.032;
          b2 = 0.950 * b2 + w * 0.048;
          d[i] = (b0 + b1 + b2) * 0.25;
        }
        const rainSrc = AC.createBufferSource(); rainSrc.buffer = buf; rainSrc.loop = true;
        const rainFilt = AC.createBiquadFilter(); rainFilt.type = 'bandpass'; rainFilt.frequency.value = 1100; rainFilt.Q.value = 0.55;
        const engOsc = AC.createOscillator(); engOsc.type = 'triangle'; engOsc.frequency.value = 58;
        const engFilt = AC.createBiquadFilter(); engFilt.type = 'lowpass'; engFilt.frequency.value = 150;
        const engGain = AC.createGain(); engGain.gain.value = 0.16;
        const rainGain = AC.createGain(); rainGain.gain.value = 0.22;
        const master = AC.createGain(); master.gain.value = 0;
        rainSrc.connect(rainFilt).connect(rainGain).connect(master);
        engOsc.connect(engFilt).connect(engGain).connect(master);
        master.connect(AC.destination);
        rainSrc.start(); engOsc.start();
        audioNode = { gain: master, rainGain, engOsc };
      }
      const isRain = liveState().raining;
      audioNode.rainGain.gain.setTargetAtTime(isRain ? 0.28 : 0.05, AC.currentTime, 0.25);
      const spdMult = (SPEEDS.find(x => x[0] === S.speed)?.[2] || 1);
      audioNode.engOsc.frequency.setTargetAtTime(52 + spdMult * 18, AC.currentTime, 0.3);
      audioNode.gain.gain.setTargetAtTime(0.32, AC.currentTime, 0.25);
    } catch { }
  }
  function stopAudio() {
    try { if (audioNode && AC) audioNode.gain.gain.setTargetAtTime(0, AC.currentTime, 0.08); } catch { }
  }

  /* ---------- styles ---------- */
  function css() {
    if ($('sgd-css')) return;
    const s = document.createElement('style'); s.id = 'sgd-css';
    s.textContent = `
.sgd-page{max-width:none!important}
.sgd-stage{position:relative;height:min(78dvh,760px);min-height:420px;border-radius:18px;overflow:hidden;background:#070d1b;touch-action:none;user-select:none;box-shadow:0 18px 48px rgba(0,0,0,.35)}
.sgd-stage canvas{display:block;width:100%;height:100%;cursor:grab}.sgd-stage canvas:active{cursor:grabbing}
.sgd-stage.sgd-wall{position:fixed!important;inset:0!important;z-index:12000!important;width:100vw!important;height:100dvh!important;min-height:0!important;max-height:none!important;border-radius:0!important;margin:0!important}
body:has(.sgd-wall) :is(#app-nav,#menufab,#chatfab,#lil-global-top){display:none!important}
.sgd-veil{position:absolute;inset:0;background:#050914;opacity:0;pointer-events:none;transition:opacity .38s ease;z-index:5}
.sgd-veil.on{opacity:.92}
.sgd-top,.sgd-bot,.sgd-drawer,.sgd-mark{transition:opacity .36s ease,transform .36s ease}
.sgd-stage.sgd-quiet .sgd-top{opacity:0;pointer-events:none;transform:translateY(-10px)}
.sgd-stage.sgd-quiet .sgd-bot{opacity:0;pointer-events:none;transform:translateY(12px)}
.sgd-stage.sgd-quiet .sgd-drawer{opacity:0;pointer-events:none;transform:translateY(-8px)}
.sgd-stage.sgd-quiet canvas{cursor:none}
.sgd-top{position:absolute;top:12px;left:12px;right:12px;display:flex;align-items:flex-start;justify-content:space-between;gap:10px;pointer-events:none;z-index:3}
.sgd-top>*{pointer-events:auto}
.sgd-loc{display:flex;align-items:center;gap:10px;padding:8px 14px;border-radius:999px;background:rgba(10,15,28,.64);border:1px solid rgba(255,255,255,.14);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#fff;max-width:min(62vw,380px)}
.sgd-dot{width:8px;height:8px;border-radius:50%;background:#38bdf8;box-shadow:0 0 10px #38bdf8;flex:none}
.sgd-loc-t{min-width:0;display:grid;line-height:1.2}
.sgd-loc-t b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sgd-loc-t small{font-size:11.5px;color:rgba(255,255,255,.72);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sgd-acts{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px}
.sgd-btn{display:inline-flex;align-items:center;gap:6px;min-height:38px;padding:0 12px;border-radius:999px;border:1px solid rgba(255,255,255,.15);background:rgba(10,15,28,.64);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#fff;font:500 12.5px/1 inherit;cursor:pointer;white-space:nowrap;transition:background .16s,border-color .16s,transform .12s}
.sgd-btn:hover{background:rgba(24,34,58,.82);border-color:rgba(255,255,255,.3)}
.sgd-btn:active{transform:scale(.97)}
.sgd-btn.on{background:rgba(37,99,235,.85);border-color:rgba(147,197,253,.55)}
.sgd-btn.ico{width:38px;padding:0;justify-content:center}
.sgd-btn svg{width:16px;height:16px;flex:none}
.sgd-mark{position:absolute;left:16px;bottom:68px;z-index:2;pointer-events:none;color:rgba(255,255,255,.72);font-size:12.5px;line-height:1.25;text-shadow:0 1px 8px rgba(0,0,0,.75);opacity:0;transition:opacity .12s ease}
.sgd-stage.sgd-quiet .sgd-mark{bottom:16px;opacity:.78;transition:opacity .36s ease .15s}
.sgd-mark b{display:block;font-size:14px;color:#fff}
.sgd-bot{position:absolute;left:12px;right:12px;bottom:12px;z-index:3;display:flex;align-items:center;gap:8px;pointer-events:none}
.sgd-bot>*{pointer-events:auto}
.sgd-areas{flex:1;min-width:0;display:flex;gap:6px;overflow-x:auto;padding:4px;border-radius:999px;background:rgba(10,15,28,.62);border:1px solid rgba(255,255,255,.14);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);scrollbar-width:none}
.sgd-areas::-webkit-scrollbar{display:none}
.sgd-area{flex:none;min-height:34px;padding:0 13px;border-radius:999px;border:0;background:transparent;color:rgba(255,255,255,.78);font:500 12.5px/1 inherit;cursor:pointer;white-space:nowrap;transition:background .16s,color .16s}
.sgd-area:hover{color:#fff;background:rgba(255,255,255,.1)}
.sgd-area.on{background:#fff;color:#0b1220;font-weight:600}
.sgd-drawer{position:absolute;top:58px;right:12px;z-index:4;width:min(320px,calc(100vw - 24px));max-height:calc(100% - 130px);overflow-y:auto;padding:14px;border-radius:16px;background:rgba(12,17,32,.86);border:1px solid rgba(255,255,255,.16);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);color:#fff;display:grid;gap:12px;box-shadow:0 18px 46px rgba(0,0,0,.5)}
.sgd-drawer[hidden]{display:none}
.sgd-grp{display:grid;gap:6px}
.sgd-grp>span{font-size:11.5px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:rgba(255,255,255,.6)}
.sgd-pills{display:flex;flex-wrap:wrap;gap:6px}
.sgd-pill{min-height:30px;padding:0 10px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:rgba(255,255,255,.86);font:500 12px/1 inherit;cursor:pointer}
.sgd-pill:hover{background:rgba(255,255,255,.14)}
.sgd-pill.on{background:#2563eb;border-color:#60a5fa;color:#fff}
.sgd-swatches{display:flex;gap:8px;flex-wrap:wrap}
.sgd-sw{width:28px;height:28px;border-radius:50%;border:2px solid rgba(255,255,255,.25);cursor:pointer;padding:0;transition:transform .14s,border-color .14s}
.sgd-sw.on{border-color:#fff;transform:scale(1.14);box-shadow:0 0 0 2px rgba(37,99,235,.9)}
.sgd-msg{position:absolute;inset:0;display:grid;place-items:center;color:#fff;padding:20px;text-align:center;z-index:2;pointer-events:none;font-size:14px}
.sgd-msg:empty{display:none}
.sgd-toast{position:absolute;left:50%;top:62px;transform:translateX(-50%);padding:6px 14px;border-radius:999px;background:rgba(10,15,28,.75);color:#fff;font-size:12.5px;pointer-events:none;z-index:4;opacity:0;transition:opacity .25s}
.sgd-toast.on{opacity:1}
@media(max-width:700px){
  .sgd-stage{height:calc(100dvh - 180px);min-height:360px;border-radius:14px}
  .sgd-btn span.lbl{display:none}
  .sgd-btn{padding:0 10px}
  .sgd-loc{max-width:52vw;padding:6px 11px}
}`;
    document.head.append(s);
  }

  const ICO = {
    tour: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>',
    tune: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
    full: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>',
    exit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5v14l12-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>'
  };

  function drawerHTML() {
    const paintDisabled = S.car === 'taxi';
    return `
      <div class="sgd-grp"><span>Atmosphere</span><div class="sgd-pills">${ATMOS.map(([k, l]) => `<button type="button" class="sgd-pill${S.atmo === k ? ' on' : ''}" data-sgd="atmo" data-v="${k}">${l}</button>`).join('')}</div></div>
      <div class="sgd-grp"><span>Camera</span><div class="sgd-pills">${CAMS.map(([k, l]) => `<button type="button" class="sgd-pill${S.cam === k ? ' on' : ''}" data-sgd="cam" data-v="${k}">${l}</button>`).join('')}</div></div>
      <div class="sgd-grp"><span>Car</span><div class="sgd-pills">${CARS.map(([k, l]) => `<button type="button" class="sgd-pill${S.car === k ? ' on' : ''}" data-sgd="car" data-v="${k}">${l}</button>`).join('')}</div></div>
      <div class="sgd-grp"${paintDisabled ? ' style="opacity:.45"' : ''}><span>Paint${paintDisabled ? ' (Taxi uses Comfort Blue)' : ''}</span><div class="sgd-swatches">${PAINTS.map(([c, l]) => `<button type="button" class="sgd-sw${S.paint === c ? ' on' : ''}" data-sgd="paint" data-v="${c}" style="background:${c}" title="${l}" aria-label="${l}"${paintDisabled ? ' disabled' : ''}></button>`).join('')}</div></div>
      <div class="sgd-grp"><span>Speed</span><div class="sgd-pills">${SPEEDS.map(([k, l]) => `<button type="button" class="sgd-pill${S.speed === k ? ' on' : ''}" data-sgd="speed" data-v="${k}">${l}</button>`).join('')}</div></div>
      <div class="sgd-grp"><span>Wallpaper</span><div class="sgd-pills">
        <button type="button" class="sgd-pill${S.autohide ? ' on' : ''}" data-sgd="autohide">Auto-hide UI</button>
        <button type="button" class="sgd-pill${S.rain ? ' on' : ''}" data-sgd="rain">Rain &amp; Mist</button>
        <button type="button" class="sgd-pill${S.sound ? ' on' : ''}" data-sgd="sound">Ambient Sound</button>
      </div></div>`;
  }

  function updateUI() {
    const a = areaObj(), st = $('sgd-stage'); if (!st) return;
    const { wx } = liveState();
    const wxInfo = wx?.area ? ` · ${wx.icon} ${wx.area.text}${wx.temp != null ? ` ${wx.temp.toFixed(0)}°C` : ''}` : '';
    const loc = $('sgd-loc-text'), mark = $('sgd-mark');
    if (loc) loc.innerHTML = `<b>${esc(a.name)}</b><small>${esc(a.sub)}${esc(wxInfo)} · ${sgClockStr()}</small>`;
    if (mark) mark.innerHTML = `<b>${esc(a.name)}</b>${esc(a.sub)}${esc(wxInfo)} · ${sgClockStr()}`;
    const tb = $('sgd-tour-btn'); if (tb) { tb.classList.toggle('on', S.tour); tb.setAttribute('aria-pressed', S.tour); }
    const pb = $('sgd-play-btn'); if (pb) { pb.innerHTML = S.paused ? ICO.play : ICO.pause; pb.setAttribute('aria-label', S.paused ? 'Drive' : 'Pause'); pb.title = S.paused ? 'Drive' : 'Pause'; }
    const wb = $('sgd-wall-btn'); if (wb) { wb.classList.toggle('on', S.wall); wb.innerHTML = (S.wall ? ICO.exit : ICO.full) + `<span class="lbl">${S.wall ? 'Exit' : 'Wallpaper'}</span>`; }
    st.classList.toggle('sgd-wall', S.wall);
    st.classList.toggle('sgd-quiet', S.quiet);
    for (const b of st.querySelectorAll('.sgd-area')) b.classList.toggle('on', b.dataset.v === S.area);
    const dr = $('sgd-drawer');
    if (dr) { dr.hidden = !S.drawer; if (S.drawer) dr.innerHTML = drawerHTML(); }
    const activeEl = st.querySelector(`.sgd-area[data-v="${S.area}"]`);
    activeEl?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }

  let toastT = 0;
  function showToast(msg) {
    const el = $('sgd-toast'); if (!el) return;
    el.textContent = msg; el.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2400);
  }

  function wakeUI() {
    if (S.quiet) { S.quiet = false; $('sgd-stage')?.classList.remove('sgd-quiet'); }
    clearTimeout(idleTimer);
    if ((S.wall || S.autohide) && !S.drawer) {
      idleTimer = setTimeout(() => {
        if (!$('sg-drive') || S.drawer) return;
        if (S.wall || S.autohide) { S.quiet = true; $('sgd-stage')?.classList.add('sgd-quiet'); }
      }, S.wall ? 3200 : 5200);
    }
  }

  async function toggleWall(force) {
    const want = force !== undefined ? !!force : !S.wall;
    S.wall = want;
    const st = $('sgd-stage');
    if (want) {
      try { if (st && !document.fullscreenElement && st.requestFullscreen) await st.requestFullscreen(); } catch { }
      S.drawer = false;
    } else {
      try { if (document.fullscreenElement) await document.exitFullscreen(); } catch { }
      S.quiet = false;
    }
    updateUI(); wakeUI();
  }

  let cleanupListeners = null;

  function page(host) {
    css();
    const target = host || document.getElementById('app');
    const standalone = target.id === 'app';
    target.innerHTML = `<div class="${standalone ? 'gm-page sgd-page' : 'sgd-wrap'}" id="sg-drive">
      ${standalone ? '<header class="dashboard-head gm-head"><h2>SG Drive</h2></header>' : ''}
      <div class="sgd-stage" id="sgd-stage">
        <canvas id="sgd-cv" aria-label="3D live wallpaper of a car driving through areas of Singapore"></canvas>
        <div class="sgd-veil" id="sgd-veil"></div>
        <div class="sgd-top">
          <div class="sgd-loc"><span class="sgd-dot" aria-hidden="true"></span><span class="sgd-loc-t" id="sgd-loc-text"></span></div>
          <div class="sgd-acts">
            <button type="button" class="sgd-btn${S.tour ? ' on' : ''}" id="sgd-tour-btn" data-sgd="tour" aria-pressed="${S.tour}" title="Automatically move to the next Singapore area every 36 seconds">${ICO.tour}<span class="lbl">Auto tour</span></button>
            <button type="button" class="sgd-btn" data-sgd="cam-cycle" title="Switch camera angle">${ICO.cam}<span class="lbl">Camera</span></button>
            <button type="button" class="sgd-btn" data-sgd="drawer" title="Car, atmosphere &amp; wallpaper options">${ICO.tune}<span class="lbl">Options</span></button>
            <button type="button" class="sgd-btn ico" data-sgd="peek" title="Hide controls (clean wallpaper)" aria-label="Hide controls">${ICO.eye}</button>
            <button type="button" class="sgd-btn" id="sgd-wall-btn" data-sgd="wall" title="Full-screen live wallpaper">${ICO.full}<span class="lbl">Wallpaper</span></button>
          </div>
        </div>
        <div class="sgd-drawer" id="sgd-drawer" hidden></div>
        <div class="sgd-toast" id="sgd-toast" role="status"></div>
        <div class="sgd-mark" id="sgd-mark"></div>
        <div class="sgd-bot">
          <button type="button" class="sgd-btn ico" id="sgd-play-btn" data-sgd="play" title="Pause" aria-label="Pause">${ICO.pause}</button>
          <div class="sgd-areas" role="tablist" aria-label="Singapore areas">${AREAS.map(a => `<button type="button" role="tab" class="sgd-area${a.id === S.area ? ' on' : ''}" data-sgd="area" data-v="${a.id}">${esc(a.name)}</button>`).join('')}</div>
          <button type="button" class="sgd-btn ico" data-sgd="next" title="Next area" aria-label="Next area">${ICO.next}</button>
        </div>
        <div class="sgd-msg" id="sgd-msg">Starting 3D Singapore Drive…</div>
      </div>
    </div>`;

    const st = $('sgd-stage');
    st.addEventListener('click', tap);
    for (const ev of ['pointermove', 'pointerdown', 'touchstart', 'wheel']) {
      st.addEventListener(ev, () => wakeUI(), { passive: true });
    }
    const onFs = () => {
      if (!document.fullscreenElement && S.wall && $('sgd-stage')) {
        S.wall = false; S.quiet = false; updateUI();
      }
    };
    const onKey = e => {
      if (!$('sg-drive')) { cleanupListeners?.(); return; }
      if (e.key === 'Escape' && S.wall && !document.fullscreenElement) { toggleWall(false); return; }
      if (e.key === ' ' && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); S.paused = !S.paused; updateUI(); syncAudio(); }
      wakeUI();
    };
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('keydown', onKey);
    cleanupListeners = () => {
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('keydown', onKey);
      cleanupListeners = null;
    };

    clearInterval(clockTimer);
    clockTimer = setInterval(() => {
      if (!$('sg-drive')) { clearInterval(clockTimer); return; }
      updateUI();
      if (S.atmo === 'live') G?.applyAtmo();
    }, 30000);

    updateUI();
    wakeUI();
  }

  function switchArea(id, fromAuto = false) {
    if (!AREAS.some(a => a.id === id)) return;
    if (id === S.area && !fromAuto) return;
    S.area = id; S.tourLeft = 36; savePrefs();
    const veil = $('sgd-veil');
    if (veil) veil.classList.add('on');
    setTimeout(() => {
      if (!$('sg-drive')) return;
      G?.loadArea(id);
      updateUI();
      setTimeout(() => veil?.classList.remove('on'), 120);
    }, 320);
  }

  function nextArea(fromAuto = false) {
    const idx = AREAS.findIndex(a => a.id === S.area);
    switchArea(AREAS[(idx + 1) % AREAS.length].id, fromAuto);
  }

  function tap(e) {
    const b = e.target.closest('[data-sgd]');
    if (!b) {
      if (S.quiet) { wakeUI(); return; }
      if (S.drawer) { S.drawer = false; updateUI(); }
      return;
    }
    const a = b.dataset.sgd, v = b.dataset.v;
    if (a === 'area') { S.drawer = false; switchArea(v); }
    else if (a === 'next') { S.drawer = false; nextArea(false); }
    else if (a === 'tour') { S.tour = !S.tour; S.tourLeft = 36; savePrefs(); updateUI(); showToast(S.tour ? 'Auto tour on — cruising all of Singapore' : 'Auto tour off — staying in ' + areaObj().name); }
    else if (a === 'play') { S.paused = !S.paused; updateUI(); syncAudio(); }
    else if (a === 'drawer') { S.drawer = !S.drawer; updateUI(); }
    else if (a === 'peek') { S.drawer = false; S.quiet = true; clearTimeout(idleTimer); updateUI(); }
    else if (a === 'wall') { toggleWall(); }
    else if (a === 'cam-cycle') {
      const idx = CAMS.findIndex(c => c[0] === S.cam);
      S.cam = CAMS[(idx + 1) % CAMS.length][0];
      savePrefs(); G?.setCamMode(S.cam); updateUI();
      showToast('Camera: ' + CAMS.find(c => c[0] === S.cam)[1]);
    }
    else if (a === 'atmo') { S.atmo = v; savePrefs(); G?.applyAtmo(); syncAudio(); updateUI(); }
    else if (a === 'cam') { S.cam = v; savePrefs(); G?.setCamMode(v); updateUI(); }
    else if (a === 'car') { S.car = v; savePrefs(); G?.rebuildCar(); updateUI(); }
    else if (a === 'paint') { S.paint = v; savePrefs(); G?.rebuildCar(); updateUI(); }
    else if (a === 'speed') { S.speed = v; savePrefs(); syncAudio(); updateUI(); }
    else if (a === 'autohide') { S.autohide = !S.autohide; savePrefs(); updateUI(); wakeUI(); }
    else if (a === 'rain') { S.rain = !S.rain; savePrefs(); G?.applyAtmo(); syncAudio(); updateUI(); }
    else if (a === 'sound') { S.sound = !S.sound; savePrefs(); syncAudio(); updateUI(); }
  }

  /* ---------- procedural PBR textures (wet asphalt, facades, roof, water normal, reflection streak, tree leaf) ---------- */
  function makeTextures(T) {
    const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
    const texOf = (c, repeat = true, srgb = true) => {
      const t = new T.CanvasTexture(c);
      if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
      if (srgb) t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = PHONE ? 2 : 4;
      return t;
    };
    const hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

    function facadePair(style) {
      const SZ = 512, rows = 8, cols = 8, rh = SZ / rows, cw = SZ / cols; // smaller windows, more of them
      /* lit windows differ: warm lamp, white office light, blue TV glow, each at its own brightness */
      const winCol = (r, c, s) => { const h = hash(r * 31 + c * 17, s), a = (0.3 + hash(r + c * 5, s + 9) * 0.55).toFixed(2); return h > 0.82 ? `rgba(160,200,255,${a})` : h > 0.5 ? `rgba(255,238,205,${a})` : `rgba(255,192,112,${a})`; };
      const emit = mk(SZ, SZ, g => { g.fillStyle = '#000'; g.fillRect(0, 0, SZ, SZ); });
      const ex = emit.getContext('2d');
      const colC = mk(SZ, SZ, g => {
        if (style === 1) { // CBD glass curtain wall
          g.fillStyle = '#4f6880'; g.fillRect(0, 0, SZ, SZ);
          for (let r = 0; r < rows; r++) {
            const y = r * rh;
            const gr = g.createLinearGradient(0, y, 0, y + rh);
            gr.addColorStop(0, '#89acc9'); gr.addColorStop(0.55, '#4b6c8c'); gr.addColorStop(1, '#324c66');
            g.fillStyle = gr; g.fillRect(0, y + 5, SZ, rh - 9);
            g.fillStyle = '#24303c'; g.fillRect(0, y, SZ, 5);
            for (let c = 0; c < cols; c++) {
              const x = c * cw;
              g.fillStyle = 'rgba(200,228,255,0.18)';
              if (hash(r * 7 + c, 11) > 0.35) g.fillRect(x + 4, y + 8, cw - 8, rh * 0.32);
              g.fillStyle = '#202b36'; g.fillRect(x, y, 4, rh);
              if (hash(r * 13 + c, 5) > 0.62) { ex.fillStyle = winCol(r, c, 1); ex.fillRect(x + 6, y + 9, cw - 12, rh - 16); }
            }
          }
        } else if (style === 2) { // Shophouse / low-rise
          g.fillStyle = '#dcd3c4'; g.fillRect(0, 0, SZ, SZ);
          for (let r = 0; r < rows; r++) {
            const y = r * rh;
            g.fillStyle = 'rgba(90,78,66,0.18)'; g.fillRect(0, y, SZ, 4);
            for (let c = 0; c < cols; c++) {
              const x = c * cw;
              g.fillStyle = '#7a6856'; g.fillRect(x + 14, y + 16, cw - 28, rh - 26);
              g.fillStyle = '#2f4354'; g.fillRect(x + 17, y + 19, cw - 34, rh - 32);
              if (hash(r * 19 + c, 3) > 0.66) { ex.fillStyle = winCol(r, c, 2); ex.fillRect(x + 17, y + 19, cw - 34, rh - 32); }
            }
          }
        } else if (style === 3) { // Industrial / commercial
          g.fillStyle = '#adb6bf'; g.fillRect(0, 0, SZ, SZ);
          for (let r = 0; r < rows; r++) {
            const y = r * rh;
            g.fillStyle = '#8b949e'; g.fillRect(0, y, SZ, 6);
            g.fillStyle = '#314150'; g.fillRect(10, y + 16, SZ - 20, 11);
            if (r % 2 === 0) { ex.fillStyle = 'rgba(140,185,215,0.55)'; ex.fillRect(14, y + 17, SZ - 28, 9); }
          }
        } else { // HDB / Condo
          g.fillStyle = '#dbd6cb'; g.fillRect(0, 0, SZ, SZ);
          for (let r = 0; r < rows; r++) {
            const y = r * rh;
            g.fillStyle = '#c4bdb0'; g.fillRect(0, y, SZ, 7);
            for (let c = 0; c < cols; c++) {
              const x = c * cw;
              g.fillStyle = '#344757'; g.fillRect(x + 12, y + 17, cw - 24, rh - 32);
              g.fillStyle = '#b4ada0'; g.fillRect(x + 11, y + rh - 13, cw - 22, 4);
              if (hash(r * 11 + c, 7) > 0.68) { ex.fillStyle = winCol(r, c, 3); ex.fillRect(x + 13, y + 18, cw - 26, rh - 34); }
            }
          }
        }
      });
      return { map: texOf(colC, true, true), emap: texOf(emit, true, true) };
    }

    const roofC = mk(256, 256, (g, SZ) => {
      g.fillStyle = '#c8c3ba'; g.fillRect(0, 0, SZ, SZ);
      for (let i = 0; i < 1400; i++) {
        g.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
        g.fillRect(hash(i, 3) * SZ, hash(i, 5) * SZ, 3, 3);
      }
    });

    /* Hero boulevard asphalt + retroreflective lane line emissive map */
    const heroRoadEmitC = mk(256, 256, (g, SZ) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, SZ, SZ);
      g.fillStyle = '#2d3748'; g.fillRect(18, 0, 4, SZ); g.fillRect(SZ - 22, 0, 4, SZ);
      g.fillStyle = '#4a5568';
      for (let y = 12; y < SZ; y += 64) g.fillRect(SZ / 2 - 3, y, 6, 32);
    });
    const heroRoadC = mk(256, 256, (g, SZ) => {
      g.fillStyle = '#9aa0a8'; g.fillRect(0, 0, SZ, SZ); // concrete curbs
      g.fillStyle = '#363c46'; g.fillRect(14, 0, SZ - 28, SZ); // rich wet charcoal asphalt
      for (let i = 0; i < 2400; i++) {
        g.fillStyle = i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.08)';
        g.fillRect(14 + hash(i, 1) * (SZ - 28), hash(i, 2) * SZ, 2, 2);
      }
      // Subtle darker worn tire tracks in both lanes
      g.fillStyle = 'rgba(14,17,22,0.28)';
      g.fillRect(46, 0, 22, SZ); g.fillRect(92, 0, 22, SZ);
      g.fillRect(142, 0, 22, SZ); g.fillRect(188, 0, 22, SZ);
      // Edge lines
      g.fillStyle = 'rgba(240,244,250,0.85)';
      g.fillRect(18, 0, 4, SZ); g.fillRect(SZ - 22, 0, 4, SZ);
      // Dashed centerline
      g.fillStyle = 'rgba(250,252,255,0.95)';
      for (let y = 12; y < SZ; y += 64) g.fillRect(SZ / 2 - 3, y, 6, 32);
    });

    /* Wet puddle roughness map (darker = smoother/wetter mirror reflection, brighter = drier rough asphalt) */
    const roadRoughC = mk(256, 256, (g, SZ) => {
      g.fillStyle = '#787878'; g.fillRect(0, 0, SZ, SZ);
      // Tire tracks stay slicker
      g.fillStyle = '#303030';
      g.fillRect(44, 0, 26, SZ); g.fillRect(90, 0, 26, SZ);
      g.fillRect(140, 0, 26, SZ); g.fillRect(186, 0, 26, SZ);
      // Organic puddle patches
      for (let i = 0; i < 42; i++) {
        const px = 24 + hash(i, 11) * (SZ - 48), py = hash(i, 17) * SZ, r = 10 + hash(i, 23) * 26;
        const gr = g.createRadialGradient(px, py, 2, px, py, r);
        gr.addColorStop(0, 'rgba(18,18,18,0.85)');
        gr.addColorStop(1, 'rgba(18,18,18,0)');
        g.fillStyle = gr; g.beginPath(); g.ellipse(px, py, r * 0.7, r * 1.4, 0, 0, Math.PI * 2); g.fill();
      }
    });

    const roadSideC = mk(128, 128, (g, SZ) => {
      g.fillStyle = '#858b94'; g.fillRect(0, 0, SZ, SZ);
      g.fillStyle = '#323740'; g.fillRect(10, 0, SZ - 20, SZ);
      g.fillStyle = 'rgba(220,225,232,0.45)'; g.fillRect(12, 0, 2, SZ); g.fillRect(SZ - 14, 0, 2, SZ);
    });

    /* Seamless sea normal map */
    const waterNormC = mk(256, 256, (g, SZ) => {
      const img = g.createImageData(SZ, SZ), d = img.data, tau = Math.PI * 2;
      const waves = [[3, 5, 0.14], [7, -4, 0.12], [-5, 9, 0.11], [11, 8, 0.09]];
      for (let y = 0; y < SZ; y++) for (let x = 0; x < SZ; x++) {
        const u = x / SZ * tau, v = y / SZ * tau;
        let dx = 0, dz = 0;
        for (let w = 0; w < waves.length; w++) {
          const [fx, fy, amp] = waves[w], ph = u * fx + v * fy + w * 1.3;
          dx += Math.cos(ph) * amp * (fx / 12); dz += Math.sin(ph) * amp * (fy / 12);
        }
        const i = (y * SZ + x) * 4;
        d[i] = Math.max(0, Math.min(255, (-dx * 0.55 + 0.5) * 255));
        d[i + 1] = Math.max(0, Math.min(255, (-dz * 0.55 + 0.5) * 255));
        d[i + 2] = 244; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });

    /* Soft elongated glow sprite for wet-road light reflections & headlight pools */
    const glowC = mk(128, 128, (g, SZ) => {
      const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62);
      gr.addColorStop(0, 'rgba(255,255,255,0.95)');
      gr.addColorStop(0.28, 'rgba(255,255,255,0.45)');
      gr.addColorStop(0.65, 'rgba(255,255,255,0.12)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, SZ, SZ);
    });

    /* Volumetric light cone gradient texture (bright near source, fades out cleanly) */
    const beamC = mk(64, 128, (g, W, H) => {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, 'rgba(230,244,255,0.42)');
      gr.addColorStop(0.4, 'rgba(210,235,255,0.14)');
      gr.addColorStop(1, 'rgba(200,230,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    });

    const leafC = mk(64, 64, (g, SZ) => {
      const gr = g.createRadialGradient(26, 22, 4, 32, 32, 30);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.65, '#c8d6bf'); gr.addColorStop(1, '#7c8f76');
      g.fillStyle = gr; g.fillRect(0, 0, SZ, SZ);
    });

    return {
      facades: [0, 1, 2, 3].map(facadePair),
      roof: texOf(roofC, true, true),
      heroRoad: texOf(heroRoadC, true, true),
      heroRoadEmit: texOf(heroRoadEmitC, true, true),
      roadRough: texOf(roadRoughC, true, false),
      roadSide: texOf(roadSideC, true, true),
      waterNorm: texOf(waterNormC, true, false),
      glow: texOf(glowC, false, true),
      beam: texOf(beamC, false, true),
      leaf: texOf(leafC, false, true)
    };
  }

  /* ---------- 3D Engine ---------- */
  async function start3d() {
    let T, Orbit, merge;
    try {
      T = await import(THREE_URL);
      [{ OrbitControls: Orbit }, { mergeGeometries: merge }] = await Promise.all([
        import(THREE_URL + '/examples/jsm/controls/OrbitControls.js'),
        import(THREE_URL + '/examples/jsm/utils/BufferGeometryUtils.js')
      ]);
    } catch {
      const m = $('sgd-msg'); if (m) m.textContent = 'The 3D scene could not load. Check your internet connection.';
      return;
    }

    const stage = $('sgd-stage'), cv = $('sgd-cv'); if (!stage || !cv) return;
    let R;
    try { R = new T.WebGLRenderer({ canvas: cv, antialias: !PHONE, powerPreference: 'high-performance' }); if (!R.getContext()) throw 0; }
    catch { const m = $('sgd-msg'); if (m) m.textContent = '3D graphics are turned off or not supported on this device.'; return; }
    const msgEl = $('sgd-msg'); if (msgEl) msgEl.textContent = '';

    const Q = { max: Math.min(devicePixelRatio || 1, PHONE ? 1.5 : 1.75), sum: 0, n: 0, f: 0 }; Q.pr = Math.min(Q.max, 1.25);
    R.setPixelRatio(Q.pr);
    let comp = null; // glow on bright lights (laptops only; dropped first if frames are slow)
    R.shadowMap.enabled = !PHONE; R.shadowMap.type = T.PCFSoftShadowMap;
    R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.08;

    const scene = new T.Scene();
    scene.fog = new T.FogExp2('#0d1629', 0.0042);
    const cam = new T.PerspectiveCamera(46, 1, 0.08, 2200);
    cam.position.set(0, 2.2, 5.2);

    const ctl = new Orbit(cam, cv);
    ctl.enableDamping = true; ctl.dampingFactor = 0.07;
    ctl.minDistance = 1.4; ctl.maxDistance = 42;
    ctl.maxPolarAngle = 1.48; ctl.minPolarAngle = 0.12;
    let userOrbitAt = -999;
    ctl.addEventListener('start', () => { userOrbitAt = performance.now(); });

    const texLib = makeTextures(T);
    const hemi = new T.HemisphereLight('#8cb8eb', '#263244', 0.95); scene.add(hemi);
    const sun = new T.DirectionalLight('#fff2df', 1.4);
    sun.castShadow = !PHONE;
    sun.shadow.mapSize.set(PHONE ? 1024 : 2048, PHONE ? 1024 : 2048);
    sun.shadow.bias = -0.0005;
    Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 0.5, far: 160 });
    scene.add(sun, sun.target);

    /* Procedural PBR environment map so clearcoat paint, glass, rims & wet asphalt reflect city lights */
    const pmrem = new T.PMREMGenerator(R);
    let envRT = null;
    function updateEnvMap(skyHex, horHex, accentHex, power = 1.0) {
      const es = new T.Scene();
      es.background = new T.Color(horHex);
      const dome = new T.Mesh(new T.SphereGeometry(40, 16, 12), new T.MeshBasicMaterial({ color: skyHex, side: T.BackSide }));
      es.add(dome);
      const stripM = new T.MeshBasicMaterial({ color: accentHex });
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        const p = new T.Mesh(new T.PlaneGeometry(8, 3.2), stripM);
        p.position.set(Math.cos(a) * 18, 2.2 + (i % 2) * 3.5, Math.sin(a) * 18);
        p.lookAt(0, 2, 0);
        es.add(p);
      }
      const nextRT = pmrem.fromScene(es, 0.04);
      es.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
      if (envRT) envRT.dispose();
      envRT = nextRT;
      scene.environment = envRT.texture;
      scene.environmentIntensity = power;
    }

    /* Warm streetlamp & car follow-fill lights for vivid night wet-road & clearcoat highlights */
    const lampGlowLight = new T.PointLight('#ffba5a', 2.4, 14, 1.5);
    scene.add(lampGlowLight);
    const carFillLight = new T.PointLight('#9ec8ff', 1.6, 8.5, 1.4);
    scene.add(carFillLight);

    /* Atmospheric Sky Dome + Moon/Sun + Stars */
    const skyGeo = new T.SphereGeometry(1100, 32, 20);
    const skyPos = skyGeo.attributes.position, skyCols = new Float32Array(skyPos.count * 3);
    skyGeo.setAttribute('color', new T.BufferAttribute(skyCols, 3));
    const skyDome = new T.Mesh(skyGeo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }));
    scene.add(skyDome);
    const celest = new T.Mesh(new T.SphereGeometry(16, 16, 12), new T.MeshBasicMaterial({ color: '#e6efff', fog: false, transparent: true, opacity: 0.85 }));
    scene.add(celest);
    const starG = new T.BufferGeometry(), sp = new Float32Array(700 * 3);
    for (let i = 0; i < 700; i++) {
      const a = Math.random() * 6.283, e = Math.random() * 1.15 + 0.12, r = 920;
      sp.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3);
    }
    starG.setAttribute('position', new T.BufferAttribute(sp, 3));
    const stars = new T.Points(starG, new T.PointsMaterial({ color: '#ffffff', size: 2.2, transparent: true, opacity: 0.7, fog: false }));
    scene.add(stars);

    /* Coordinate helpers relative to active area origin */
    let originLon = AREAS[0].center[0], originLat = AREAS[0].center[1];
    const P = (lon, lat) => [(lon - originLon) * 111.32 * KM, -(lat - originLat) * 110.574 * KM];
    const TOP = 0;
    const lon2tx = (lon, z) => ((lon + 180) / 360) * (1 << z);
    const lat2ty = (lat, z) => { const r = lat * Math.PI / 180; return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * (1 << z); };
    const tx2lon = (tx, z) => tx / (1 << z) * 360 - 180;
    const ty2lat = (ty, z) => Math.atan(Math.sinh(Math.PI * (1 - 2 * ty / (1 << z)))) * 180 / Math.PI;
    const inPoly = (poly, x, z) => {
      let c = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, zi] = poly[i], [xj, zj] = poly[j];
        if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
      }
      return c;
    };

    /* Base Singapore island + Sentosa land mesh (rebuilt relative to active area origin) & sea plane */
    const groundMat = new T.MeshStandardMaterial({ color: '#2b3440', roughness: 0.9, metalness: 0.05 });
    const groundGroup = new T.Group(); scene.add(groundGroup);

    texLib.waterNorm.repeat.set(28, 28);
    const seaMat = new T.MeshStandardMaterial({ color: '#0d263e', roughness: 0.2, metalness: 0.35, normalMap: texLib.waterNorm, normalScale: new T.Vector2(0.14, 0.14) });
    const sea = new T.Mesh(new T.PlaneGeometry(1600, 1600), seaMat);
    sea.rotation.x = -Math.PI / 2; sea.position.y = -0.25;
    scene.add(sea);

    /* ---------- Hero Car Builder (sculpted PBR body + glass + spinning/steering wheels + volumetric headlights) ---------- */
    const carRoot = new T.Group(); scene.add(carRoot);
    let carRig = null;

    function buildCarMesh(kind, paintHex, isHero) {
      const root = new T.Group(), g = new T.Group();
      root.add(g);
      const bodyHex = kind === 'taxi' ? '#0055b8' : paintHex;
      const bodyMat = isHero
        ? new T.MeshPhysicalMaterial({ color: bodyHex, metalness: 0.62, roughness: 0.20, clearcoat: 1.0, clearcoatRoughness: 0.06 })
        : new T.MeshStandardMaterial({ color: bodyHex, metalness: 0.45, roughness: 0.32 });
      const glassMat = new T.MeshPhysicalMaterial({ color: '#09101a', metalness: 0.25, roughness: 0.06, clearcoat: 1.0, clearcoatRoughness: 0.04 });
      const trimMat = new T.MeshStandardMaterial({ color: '#14171c', roughness: 0.55, metalness: 0.3 });
      const rimMat = new T.MeshStandardMaterial({ color: kind === 'jdm' ? '#c8a45c' : '#d2d9e3', metalness: 0.85, roughness: 0.2 });
      const tireMat = new T.MeshStandardMaterial({ color: '#16181c', roughness: 0.88 });
      const headMat = new T.MeshStandardMaterial({ color: '#ffffff', emissive: '#dff2ff', emissiveIntensity: isHero ? 3.2 : 2.2 });
      const tailMat = new T.MeshStandardMaterial({ color: '#ff3344', emissive: '#ff1224', emissiveIntensity: isHero ? 2.6 : 1.8 });

      const len = kind === 'hatch' ? 0.44 : 0.52, wid = 0.22;
      const pts = kind === 'hatch'
        ? [[-0.22, 0.04], [0.21, 0.04], [0.22, 0.09], [0.15, 0.11], [0.06, 0.17], [-0.14, 0.17], [-0.21, 0.11], [-0.22, 0.07]]
        : kind === 'jdm'
          ? [[-0.26, 0.035], [0.25, 0.035], [0.26, 0.085], [0.12, 0.10], [0.04, 0.155], [-0.11, 0.155], [-0.19, 0.105], [-0.26, 0.10]]
          : [[-0.26, 0.032], [0.26, 0.032], [0.26, 0.082], [0.13, 0.098], [0.03, 0.152], [-0.11, 0.152], [-0.21, 0.105], [-0.26, 0.095]];

      const sh = new T.Shape();
      pts.forEach(([z, y], idx) => idx ? sh.lineTo(z, y) : sh.moveTo(z, y));
      const bGeo = new T.ExtrudeGeometry(sh, { depth: wid - 0.02, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 2 });
      bGeo.rotateY(-Math.PI / 2);
      bGeo.translate((wid - 0.02) * 0.5, 0, 0);
      const body = new T.Mesh(bGeo, bodyMat);
      body.castShadow = !PHONE; body.receiveShadow = !PHONE;
      g.add(body);

      // Cabin greenhouse glass
      const cab = new T.Mesh(new T.BoxGeometry(wid - 0.035, 0.052, len * 0.44), glassMat);
      cab.position.set(0, 0.126, -0.02);
      g.add(cab);

      // Front splitter & rear diffuser
      const split = new T.Mesh(new T.BoxGeometry(wid + 0.01, 0.014, 0.05), trimMat);
      split.position.set(0, 0.032, len * 0.47);
      const diff = new T.Mesh(new T.BoxGeometry(wid, 0.02, 0.04), trimMat);
      diff.position.set(0, 0.036, -len * 0.48);
      g.add(split, diff);

      // Rear GT wing (for Coupe & JDM)
      if (kind === 'coupe' || kind === 'jdm') {
        const wing = new T.Mesh(new T.BoxGeometry(wid + 0.015, 0.008, 0.038), trimMat);
        wing.position.set(0, 0.132, -len * 0.45);
        const sL = new T.Mesh(new T.BoxGeometry(0.008, 0.032, 0.02), trimMat); sL.position.set(-0.06, 0.114, -len * 0.45);
        const sR = sL.clone(); sR.position.x = 0.06;
        g.add(wing, sL, sR);
      }

      // SG Comfort Taxi roof sign & yellow side stripe
      if (kind === 'taxi') {
        const sign = new T.Mesh(new T.BoxGeometry(0.072, 0.026, 0.032), new T.MeshStandardMaterial({ color: '#ffd43b', emissive: '#ffbf00', emissiveIntensity: 2.2 }));
        sign.position.set(0, 0.172, -0.01);
        g.add(sign);
      }

      // Headlights (+Z is forward)
      const hlL = new T.Mesh(new T.BoxGeometry(0.044, 0.016, 0.016), headMat); hlL.position.set(-0.072, 0.068, len * 0.49);
      const hlR = hlL.clone(); hlR.position.x = 0.072;
      g.add(hlL, hlR);

      // Rear full-width LED taillight bar (-Z is rear)
      const tail = new T.Mesh(new T.BoxGeometry(wid - 0.024, 0.016, 0.014), tailMat);
      tail.position.set(0, 0.084, -len * 0.495);
      g.add(tail);

      // 4 wheels with steering pivots on front
      const wGeo = new T.CylinderGeometry(0.042, 0.042, 0.028, 16); wGeo.rotateZ(Math.PI / 2);
      const rGeo = new T.CylinderGeometry(0.026, 0.026, 0.030, 12); rGeo.rotateZ(Math.PI / 2);
      const wheels = [], frontPivots = [];
      const wPos = [[-0.106, 0.042, len * 0.31, true], [0.106, 0.042, len * 0.31, true], [-0.106, 0.042, -len * 0.31, false], [0.106, 0.042, -len * 0.31, false]];
      for (const [wx, wy, wz, isF] of wPos) {
        const piv = new T.Group(); piv.position.set(wx, wy, wz);
        const spin = new T.Group();
        const tire = new T.Mesh(wGeo, tireMat); tire.castShadow = !PHONE;
        const rim = new T.Mesh(rGeo, rimMat);
        spin.add(tire, rim); piv.add(spin); g.add(piv);
        wheels.push(spin); if (isF) frontPivots.push(piv);
      }

      if (!isHero) return { group: root, wheels, tailMat, headMat };

      // Soft volumetric headlight mist cones + ground pools + wet-asphalt reflection streaks
      const coneGeo = new T.CylinderGeometry(0.022, 0.13, 1.8, 16, 1, true);
      coneGeo.translate(0, -0.9, 0); coneGeo.rotateX(-Math.PI / 2 + 0.015);
      const coneMat = new T.MeshBasicMaterial({ map: texLib.beam, color: '#d8f0ff', transparent: true, opacity: 0.12, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
      const coneL = new T.Mesh(coneGeo, coneMat); coneL.position.set(-0.072, 0.082, len * 0.49);
      const coneR = new T.Mesh(coneGeo, coneMat); coneR.position.set(0.072, 0.082, len * 0.49);
      g.add(coneL, coneR);

      const spot = new T.SpotLight('#e6f4ff', 14, 20, 0.58, 0.85, 1.2);
      spot.position.set(0, 0.42, len * 0.40);
      spot.target.position.set(0, 0, 3.8);
      root.add(spot, spot.target);

      const tailLight = new T.PointLight('#ff1828', 1.4, 3.8);
      tailLight.position.set(0, 0.10, -len * 0.55);
      root.add(tailLight);

      // Wet-road headlight & taillight reflection streaks right on the asphalt (flat in root, unaffected by body roll)
      const refHeadMat = new T.MeshBasicMaterial({ map: texLib.glow, color: '#cfeaff', transparent: true, opacity: 0.42, blending: T.AdditiveBlending, depthWrite: false });
      const refHead = new T.Mesh(new T.PlaneGeometry(1.1, 4.2), refHeadMat);
      refHead.rotation.x = -Math.PI / 2; refHead.position.set(0, 0.008, 2.3);
      const refTailMat = new T.MeshBasicMaterial({ map: texLib.glow, color: '#ff2438', transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false });
      const refTail = new T.Mesh(new T.PlaneGeometry(0.62, 1.9), refTailMat);
      refTail.rotation.x = -Math.PI / 2; refTail.position.set(0, 0.008, -1.15);
      root.add(refHead, refTail);

      return { group: root, body: g, wheels, frontPivots, tailMat, headMat, coneMat, spot, tailLight, refHeadMat, refTailMat };
    }

    function rebuildCar() {
      if (carRig) carRoot.remove(carRig.group);
      carRig = buildCarMesh(S.car, S.paint, true);
      carRoot.add(carRig.group);
      applyAtmoVisuals();
    }

    /* ---------- Dynamic Area Groups (Road Ribbon, Lamps, Trees, Landmarks, Traffic, OSM Tiles, Sat Tiles) ---------- */
    const areaGroup = new T.Group(), satGroup = new T.Group(), realEnv = new T.Group(), realBld = new T.Group(), trafficGroup = new T.Group();
    scene.add(satGroup, areaGroup, realEnv, realBld, trafficGroup);

    const wallMats = texLib.facades.map((f, idx) => new T.MeshStandardMaterial({
      map: f.map, emissiveMap: f.emap, vertexColors: true,
      roughness: idx === 1 ? 0.24 : 0.62, metalness: idx === 1 ? 0.46 : 0.08,
      emissive: '#ffd58c', emissiveIntensity: 1.0
    }));
    const roofMat = new T.MeshStandardMaterial({ map: texLib.roof, vertexColors: true, roughness: 0.86, metalness: 0.05 });
    const heroRoadMat = new T.MeshStandardMaterial({
      map: texLib.heroRoad, roughnessMap: texLib.roadRough, emissiveMap: texLib.heroRoadEmit,
      emissive: '#a8b8d0', emissiveIntensity: 0.6, roughness: 0.18, metalness: 0.34,
      polygonOffset: true, polygonOffsetFactor: -4
    });
    const envMats = {
      park: new T.MeshStandardMaterial({ color: '#2b6132', roughness: 0.94, transparent: true, opacity: 0.38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }),
      water: new T.MeshStandardMaterial({ color: '#13496b', roughness: 0.16, metalness: 0.34, normalMap: texLib.waterNorm, normalScale: new T.Vector2(0.08, 0.08), polygonOffset: true, polygonOffsetFactor: -3 }),
      roadMain: new T.MeshStandardMaterial({ map: texLib.roadSide, roughnessMap: texLib.roadRough, roughness: 0.26, metalness: 0.24, polygonOffset: true, polygonOffsetFactor: -3 }),
      roadSide: new T.MeshStandardMaterial({ map: texLib.roadSide, roughness: 0.45, metalness: 0.12, polygonOffset: true, polygonOffsetFactor: -2 }),
      bridge: new T.MeshStandardMaterial({ color: '#9ca4ae', roughness: 0.84 }),
      lampPole: new T.MeshStandardMaterial({ color: '#2f3640', roughness: 0.6, metalness: 0.55 }),
      lampHead: new T.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffbe55', emissiveIntensity: 2.2, roughness: 0.2 }),
      lampRefl: new T.MeshBasicMaterial({ map: texLib.glow, color: '#ffbd59', transparent: true, opacity: 0.42, blending: T.AdditiveBlending, depthWrite: false })
    };

    const nonIdx = g => g.index ? g.toNonIndexed() : g;
    const realTrunkG = (() => {
      const t0 = new T.CylinderGeometry(0.06, 0.12, 0.65, 5); t0.translate(0, 0.32, 0);
      return nonIdx(t0);
    })();
    const realCrownG = (() => {
      const puffs = [[0, 0.85, 0, 0.44, 0.72], [-0.25, 0.72, 0.14, 0.33, 0.68], [0.26, 0.74, -0.11, 0.32, 0.68]];
      const parts = puffs.map(([px, py, pz, r, sy]) => {
        const g = nonIdx(new T.IcosahedronGeometry(r, 1));
        g.scale(1.15, sy, 1.15); g.translate(px, py, pz);
        return g;
      });
      return merge(parts, false);
    })();
    const realTrunkMat = new T.MeshStandardMaterial({ color: '#5b4331', roughness: 0.94 });
    const realCrownMat = new T.MeshStandardMaterial({ map: texLib.leaf, color: '#2d6338', roughness: 0.88 });

    const lampPoleG = (() => {
      const post = nonIdx(new T.CylinderGeometry(0.02, 0.03, 0.62, 6)); post.translate(0, 0.31, 0);
      const arm = nonIdx(new T.CylinderGeometry(0.014, 0.016, 0.24, 5)); arm.rotateZ(Math.PI / 2); arm.translate(0.11, 0.61, 0);
      return merge([post, arm], false);
    })();
    const lampHeadG = new T.SphereGeometry(0.042, 8, 6); lampHeadG.translate(0.22, 0.60, 0);
    const lampReflG = new T.PlaneGeometry(0.75, 1.45); lampReflG.rotateX(-Math.PI / 2); lampReflG.translate(0.22, 0.007, 0);

    /* ---------- Tile & Satellite Caches (kept in memory for fast switching) ---------- */
    const satImgCache = new Map(), mvtCache = new Map();
    const fetchSatImg = (z, tx, ty) => {
      const k = `${z}/${tx}/${ty}`;
      if (satImgCache.has(k)) return satImgCache.get(k);
      const p = new Promise(res => {
        const img = new Image(); img.crossOrigin = 'anonymous';
        img.onload = () => res(img); img.onerror = () => res(null);
        img.src = SAT_URL(z, tx, ty);
      });
      satImgCache.set(k, p); return p;
    };
    let ofmTpl = '';
    const getOfmTpl = () => ofmTpl ? Promise.resolve(ofmTpl) : fetch(OFM_PLANET, { signal: AbortSignal.timeout(5000) }).then(r => r.json()).then(j => (ofmTpl = j?.tiles?.[0] || OFM_FALLBACK)).catch(() => (ofmTpl = OFM_FALLBACK));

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
                else if (vf === 4 && vwt === 0) v = varint(lp);
                else if (vf === 6 && vwt === 0) v = zig(varint(lp));
                else if (vf === 7 && vwt === 0) v = !!varint(lp);
                else skip(lp, vwt);
              }
              vals.push(v);
            } else if (lf === 5 && lwt === 0) extent = varint(lp);
            else if (lf === 2 && lwt === 2) {
              const l = varint(lp), fe = lp.i + l; let type = 0, tags = [], geom = [];
              while (lp.i < fe) {
                const ft = varint(lp), fwt = ft & 7, ff = ft >>> 3;
                if (ff === 2 && fwt === 2) { const gl = varint(lp), ge = lp.i + gl; while (lp.i < ge) tags.push(varint(lp)); }
                else if (ff === 3 && fwt === 0) type = varint(lp);
                else if (ff === 4 && fwt === 2) { const gl = varint(lp), ge = lp.i + gl; while (lp.i < ge) geom.push(varint(lp)); }
                else skip(lp, fwt);
              }
              rawFeats.push({ type, tags, geom });
            } else skip(lp, lwt);
          }
          layers[name] = { extent, feats: rawFeats.map(f => { const props = {}; for (let i = 0; i < f.tags.length; i += 2) props[keys[f.tags[i]]] = vals[f.tags[i + 1]]; return { type: f.type, props, geom: f.geom }; }) };
          p.i = end;
        } else skip(p, wt);
      }
      return layers;
    }

    function decodeMvtCoords(geom, tx, ty, extent) {
      let i = 0, mx = 0, my = 0; const groups = []; let cur = null;
      const zig = n => (n & 1) ? -((n >>> 1) + 1) : (n >>> 1);
      while (i < geom.length) {
        const cmdInt = geom[i++], cmd = cmdInt & 7, count = cmdInt >>> 3;
        if (cmd === 1) for (let k = 0; k < count; k++) { mx += zig(geom[i++]); my += zig(geom[i++]); cur = [[mx, my]]; groups.push(cur); }
        else if (cmd === 2) for (let k = 0; k < count; k++) { mx += zig(geom[i++]); my += zig(geom[i++]); cur?.push([mx, my]); }
      }
      return groups.map(ring => ring.map(([x, y]) => P(tx2lon(tx + x / extent, 14), ty2lat(ty + y / extent, 14))));
    }

    function splitPolys(rings) {
      const out = []; let cur = null;
      for (const r of rings) {
        if (r.length < 3) continue;
        let area = 0;
        for (let i = 0, j = r.length - 1; i < r.length; j = i++) area += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]);
        if (area >= 0 || !cur) { cur = { outer: r, holes: [] }; out.push(cur); } else cur.holes.push(r);
      }
      return out;
    }

    function buildRibbon(pts, halfW, yOff, vScale = 0.65) {
      if (pts.length < 2) return null;
      const clean = [pts[0]];
      for (let i = 1; i < pts.length; i++) if (Math.hypot(pts[i][0] - clean[clean.length - 1][0], pts[i][1] - clean[clean.length - 1][1]) > 0.02) clean.push(pts[i]);
      if (clean.length < 2) return null;
      const n = clean.length, left = [], right = [], dist = [0];
      for (let i = 1; i < n; i++) dist.push(dist[i - 1] + Math.hypot(clean[i][0] - clean[i - 1][0], clean[i][1] - clean[i - 1][1]));
      for (let i = 0; i < n; i++) {
        let nx = 0, nz = 0;
        if (i === 0) { const dx = clean[1][0] - clean[0][0], dz = clean[1][1] - clean[0][1], l = Math.hypot(dx, dz) || 1; nx = -dz / l; nz = dx / l; }
        else if (i === n - 1) { const dx = clean[n - 1][0] - clean[n - 2][0], dz = clean[n - 1][1] - clean[n - 2][1], l = Math.hypot(dx, dz) || 1; nx = -dz / l; nz = dx / l; }
        else {
          const dx1 = clean[i][0] - clean[i - 1][0], dz1 = clean[i][1] - clean[i - 1][1], l1 = Math.hypot(dx1, dz1) || 1;
          const dx2 = clean[i + 1][0] - clean[i][0], dz2 = clean[i + 1][1] - clean[i][1], l2 = Math.hypot(dx2, dz2) || 1;
          const n1x = -dz1 / l1, n1z = dx1 / l1, n2x = -dz2 / l2, n2z = dx2 / l2;
          let mx = n1x + n2x, mz = n1z + n2z, ml = Math.hypot(mx, mz);
          if (ml < 1e-4) { mx = n1x; mz = n1z; } else { mx /= ml; mz /= ml; }
          const scM = Math.min(1.45, 1 / Math.max(0.45, mx * n1x + mz * n1z));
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
      return g;
    }

    function buildFlatPoly(pts, yOff, uvScale = 0.2, holes = []) {
      if (pts.length < 3) return null;
      try {
        const sh = new T.Shape(); pts.forEach(([x, z], n) => n ? sh.lineTo(x, -z) : sh.moveTo(x, -z));
        for (const hr of holes) { if (hr.length < 3) continue; const hp = new T.Path(); hr.forEach(([x, z], n) => n ? hp.lineTo(x, -z) : hp.moveTo(x, -z)); sh.holes.push(hp); }
        const sg = new T.ShapeGeometry(sh, 1); sg.rotateX(-Math.PI / 2);
        const g = sg.index ? sg.toNonIndexed() : sg; if (sg !== g) sg.dispose();
        const pos = g.attributes.position, nrm = g.attributes.normal, uv = g.attributes.uv;
        if (!pos.count) { g.dispose(); return null; }
        for (let i = 0; i < pos.count; i++) { pos.setY(i, yOff); nrm.setXYZ(i, 0, 1, 0); uv.setXY(i, pos.getX(i) * uvScale, pos.getZ(i) * uvScale); }
        return g;
      } catch { return null; }
    }

    /* ---------- Active Area State & Route Builder ---------- */
    let activeJob = 0, curve = null, curveLen = 100, routeSamples = [], lampPts = [], traffic = [], camSnap = true;
    const m4 = new T.Matrix4(), q = new T.Quaternion(), eu = new T.Euler(), v3 = new T.Vector3(), sc = new T.Vector3(), col = new T.Color();

    function clearGroup(grp) {
      while (grp.children.length) {
        const o = grp.children.pop();
        o.traverse(c => {
          c.geometry?.dispose?.();
          if (c.material && !Object.values(envMats).includes(c.material) && !wallMats.includes(c.material) && c.material !== roofMat && c.material !== heroRoadMat && c.material !== realTrunkMat && c.material !== realCrownMat) {
            if (Array.isArray(c.material)) c.material.forEach(m => m.dispose?.());
            else c.material.dispose?.();
          }
        });
      }
    }

    function nearRoute(x, z, maxD) {
      for (const p of routeSamples) if (Math.hypot(p[0] - x, p[1] - z) < maxD) return true;
      return false;
    }
    function bldHitsRoute(pts, cx, cz) {
      if (nearRoute(cx, cz, 2.0)) return true;
      let minX = 1e9, minZ = 1e9, maxX = -1e9, maxZ = -1e9;
      for (const [x, z] of pts) {
        if (x < minX) minX = x; if (x > maxX) maxX = x; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
        if (nearRoute(x, z, 1.45)) return true;
      }
      const pad = 1.45;
      for (let k = 0; k < routeSamples.length; k += 2) {
        const [rx, rz] = routeSamples[k];
        if (rx < minX - pad || rx > maxX + pad || rz < minZ - pad || rz > maxZ + pad) continue;
        if (inPoly(pts, rx, rz)) return true;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const ax = pts[j][0], az = pts[j][1], bx = pts[i][0], bz = pts[i][1];
          const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
          const u = l2 ? Math.max(0, Math.min(1, ((rx - ax) * dx + (rz - az) * dz) / l2)) : 0;
          if (Math.hypot(rx - (ax + dx * u), rz - (az + dz * u)) < pad) return true;
        }
      }
      return false;
    }

    function addLandmarks(job) {
      if (job !== activeJob) return;
      const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.42, metalness: 0.25, ...o });
      const addIfNear = (lon, lat, buildFn) => {
        const [x, z] = P(lon, lat);
        if (Math.hypot(x, z) > 280) return;
        const g = buildFn(); g.position.set(x, 0, z);
        g.traverse(o => { if (o.isMesh) o.castShadow = !PHONE; });
        areaGroup.add(g);
      };
      // Marina Bay Sands + SkyPark pool + ArtScience lotus
      addIfNear(103.8607, 1.2834, () => {
        const g = new T.Group(), mbsMat = mat('#b9cde0', { map: texLib.facades[1].map, emissiveMap: texLib.facades[1].emap, emissive: '#ffd996', emissiveIntensity: 1.0, metalness: 0.5 });
        for (let i = 0; i < 3; i++) { const t = new T.Mesh(new T.BoxGeometry(5.5, 28, 8.5), mbsMat); t.position.set((i - 1) * 9.5, 14, 0); g.add(t); }
        const sp = new T.Mesh(new T.BoxGeometry(34, 1.4, 8), mat('#dce4ec', { metalness: 0.4 })); sp.position.set(2, 28.5, 0); g.add(sp);
        const pool = new T.Mesh(new T.BoxGeometry(20, 0.3, 3), mat('#24b4d8', { emissive: '#1cc5f0', emissiveIntensity: 0.9 })); pool.position.set(1, 29.3, 0.6); g.add(pool);
        const lotus = new T.Mesh(new T.CylinderGeometry(5.2, 2.2, 5.5, 10), mat('#eff3f7')); lotus.position.set(-18, 2.75, 6); g.add(lotus);
        g.rotation.y = 0.35; return g;
      });
      // Singapore Flyer
      addIfNear(103.8634, 1.2893, () => {
        const g = new T.Group();
        const ring = new T.Mesh(new T.TorusGeometry(12, 0.6, 8, 42), mat('#e5ebf2', { emissive: '#78b8ff', emissiveIntensity: 0.45 }));
        ring.position.y = 16; g.add(ring);
        const leg = new T.Mesh(new T.BoxGeometry(1.1, 16, 4.5), mat('#9aa4b0')); leg.position.y = 8; g.add(leg);
        g.rotation.y = 0.8; return g;
      });
      // Gardens by the Bay Supertrees
      for (let i = 0; i < 5; i++) {
        addIfNear(103.8638 + (i % 3) * 0.0014, 1.2812 + (i / 3 | 0) * 0.0012, () => {
          const g = new T.Group();
          const c = new T.Mesh(new T.CylinderGeometry(2.6, 0.55, 11, 8), mat('#9c47b8', { emissive: '#ff52c8', emissiveIntensity: 1.0 }));
          c.position.y = 5.5; g.add(c); return g;
        });
      }
    }

    function buildAreaRoad(area) {
      const pts3 = area.pts.map(([lo, la]) => { const [x, z] = P(lo, la); return new T.Vector3(x, 0, z); });
      curve = new T.CatmullRomCurve3(pts3, true, 'catmullrom', 0.5);
      curveLen = curve.getLength();
      const segs = 280;
      const pts2 = [], lamps = [], trees = [];
      routeSamples = [];
      lampPts = [];
      for (let i = 0; i <= segs; i++) {
        const p = curve.getPointAt(i / segs);
        pts2.push([p.x, p.z]);
        routeSamples.push([p.x, p.z]);
      }
      const roadGeo = buildRibbon(pts2, 0.72, 0.005, 0.58);
      if (roadGeo) {
        const m = new T.Mesh(roadGeo, heroRoadMat);
        m.receiveShadow = true; areaGroup.add(m);
      }

      // Roadside streetlamps & tropical boulevard trees
      const lampStep = Math.max(18, Math.floor(curveLen / 3.8));
      for (let i = 0; i < lampStep; i++) {
        const u = i / lampStep;
        const p = curve.getPointAt(u), tg = curve.getTangentAt(u);
        const nx = -tg.z, nz = tg.x, ang = Math.atan2(tg.x, tg.z);
        const side = i % 2 ? 1 : -1;
        const lx = p.x + nx * side * 0.78, lz = p.z + nz * side * 0.78;
        lamps.push([lx, lz, ang + (side > 0 ? Math.PI : 0)]);
        lampPts.push([lx, lz]);
        if (i % 2 === 0) trees.push([p.x - nx * side * 1.15, p.z - nz * side * 1.15, 0.75 + (i % 3) * 0.16]);
      }
      if (lamps.length) {
        const poles = new T.InstancedMesh(lampPoleG, envMats.lampPole, lamps.length);
        const heads = new T.InstancedMesh(lampHeadG, envMats.lampHead, lamps.length);
        const refls = new T.InstancedMesh(lampReflG, envMats.lampRefl, lamps.length);
        lamps.forEach(([lx, lz, a], idx) => {
          eu.set(0, a, 0); q.setFromEuler(eu);
          m4.compose(v3.set(lx, 0, lz), q, sc.set(1, 1, 1));
          poles.setMatrixAt(idx, m4); heads.setMatrixAt(idx, m4); refls.setMatrixAt(idx, m4);
        });
        poles.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true; refls.instanceMatrix.needsUpdate = true;
        areaGroup.add(poles, heads, refls);
      }
      if (trees.length) {
        const trunks = new T.InstancedMesh(realTrunkG, realTrunkMat, trees.length);
        const crowns = new T.InstancedMesh(realCrownG, realCrownMat, trees.length);
        crowns.castShadow = !PHONE;
        trees.forEach(([tx, tz, s], idx) => {
          eu.set(0, idx * 1.7, 0); q.setFromEuler(eu);
          m4.compose(v3.set(tx, 0, tz), q, sc.set(s, s, s));
          trunks.setMatrixAt(idx, m4); crowns.setMatrixAt(idx, m4);
        });
        trunks.instanceMatrix.needsUpdate = true; crowns.instanceMatrix.needsUpdate = true;
        areaGroup.add(trunks, crowns);
      }

      // Ambient traffic cars cruising in both lanes
      traffic = [];
      const tCount = PHONE ? 8 : 14;
      for (let i = 0; i < tCount; i++) {
        const dir = i % 2 ? 1 : -1;
        const kind = i % 5 === 0 ? 'taxi' : i % 3 === 0 ? 'hatch' : 'coupe';
        const paint = PAINTS[i % PAINTS.length][0];
        const rig = buildCarMesh(kind, paint, false);
        trafficGroup.add(rig.group);
        traffic.push({
          rig, u: (i / tCount + 0.08) % 1, dir,
          spd: (0.042 + (i % 4) * 0.008) * (dir > 0 ? 0.85 : 1.0),
          lane: dir > 0 ? -0.26 : 0.26
        });
      }
    }

    const a3 = new T.Vector3(), b3 = new T.Vector3(), c3 = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3(), fn = new T.Vector3();
    function buildBuildingParts(b) {
      const sh = new T.Shape(); b.pts.forEach(([x, z], n) => n ? sh.lineTo(x, -z) : sh.moveTo(x, -z));
      if (b.holes?.length) for (const hr of b.holes) { if (hr.length < 3) continue; const hp = new T.Path(); hr.forEach(([x, z], n) => n ? hp.lineTo(x, -z) : hp.moveTo(x, -z)); sh.holes.push(hp); }
      const baseH = (b.minM || 0) * VX, h = Math.max(0.4, (b.m - (b.minM || 0)) * VX);
      const g0 = new T.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 1 });
      g0.rotateX(-Math.PI / 2); if (baseH > 0) g0.translate(0, baseH, 0);
      const g = g0.index ? g0.toNonIndexed() : g0; if (g0 !== g) g0.dispose();
      const pos = g.attributes.position, nrm = g.attributes.normal;
      const wPos = [], wNrm = [], wUv = [], wCol = [], rPos = [], rNrm = [], rUv = [], rCol = [];
      const baseWall = new T.Color(b.color), baseRoof = new T.Color(b.roofCol);
      const floorStep = 3.3 * 4 * VX * 0.72, horizStep = 14 * VX * 0.72;
      for (let i = 0; i < pos.count; i += 3) {
        a3.fromBufferAttribute(pos, i); b3.fromBufferAttribute(pos, i + 1); c3.fromBufferAttribute(pos, i + 2);
        e1.subVectors(b3, a3); e2.subVectors(c3, a3); fn.crossVectors(e1, e2).normalize();
        if (fn.y < -0.7) continue;
        if (fn.y > 0.7) {
          for (let k = 0; k < 3; k++) {
            const idx = i + k, vx = pos.getX(idx), vy = pos.getY(idx), vz = pos.getZ(idx);
            rPos.push(vx, vy, vz); rNrm.push(nrm.getX(idx), nrm.getY(idx), nrm.getZ(idx)); rUv.push(vx * 0.25, vz * 0.25); rCol.push(baseRoof.r, baseRoof.g, baseRoof.b);
          }
        } else {
          const uAxisX = Math.abs(fn.z) >= Math.abs(fn.x);
          for (let k = 0; k < 3; k++) {
            const idx = i + k, vx = pos.getX(idx), vy = pos.getY(idx), vz = pos.getZ(idx);
            const ao = 0.76 + 0.24 * Math.min(1, (vy - baseH) / Math.max(0.8, h * 0.35));
            wPos.push(vx, vy, vz); wNrm.push(nrm.getX(idx), nrm.getY(idx), nrm.getZ(idx));
            wUv.push((uAxisX ? vx : vz) / horizStep, (vy - baseH) / floorStep);
            wCol.push(baseWall.r * ao, baseWall.g * ao, baseWall.b * ao);
          }
        }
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

    async function loadAreaTiles(area, job) {
      const [lon, lat] = area.center;
      // Satellite ground tiles (z=15 and z=16 around the route)
      for (const z of (PHONE ? [15] : [15, 16])) {
        const cx = Math.floor(lon2tx(lon, z)), cy = Math.floor(lat2ty(lat, z)), rad = z === 15 ? 1 : 1;
        for (let dj = -rad; dj <= rad; dj++) for (let di = -rad; di <= rad; di++) {
          const tx = cx + di, ty = cy + dj;
          const [x0, z0] = P(tx2lon(tx, z), ty2lat(ty, z)), [x1, z1] = P(tx2lon(tx + 1, z), ty2lat(ty + 1, z));
          fetchSatImg(z, tx, ty).then(img => {
            if (!img || job !== activeJob || !$('sg-drive')) return;
            const tex = new T.Texture(img); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = PHONE ? 2 : 4; tex.needsUpdate = true;
            const m = new T.Mesh(
              new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2),
              new T.MeshStandardMaterial({ map: tex, roughness: 0.90, metalness: 0.04, polygonOffset: true, polygonOffsetFactor: z === 16 ? -2 : -1 })
            );
            m.position.set((x0 + x1) * 0.5, z === 16 ? 0.002 : 0.001, (z0 + z1) * 0.5);
            m.receiveShadow = true; satGroup.add(m);
          });
        }
      }

      // OpenFreeMap 3D buildings, streets, parks & water around the area
      const tpl = await getOfmTpl();
      const ci = Math.floor(lon2tx(lon, 14)), cj = Math.floor(lat2ty(lat, 14));
      const offsets = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
      for (const [di, dj] of offsets) {
        const i = ci + di, j = cj + dj, mkKey = `14/${i}/${j}`;
        (async () => {
          let layers = mvtCache.get(mkKey);
          if (!layers) {
            try {
              const res = await fetch(tpl.replace('{z}', 14).replace('{x}', i).replace('{y}', j), { signal: AbortSignal.timeout(7000) });
              if (!res.ok) return;
              layers = decodeMVT(await res.arrayBuffer());
              mvtCache.set(mkKey, layers);
            } catch { return; }
          }
          if (job !== activeJob || !$('sg-drive')) return;

          const byStyle = [[], [], [], []], roofs = [], parks = [], waters = [], roadsM = [], roadsS = [];
          const trees = [];

          if (layers.landcover) {
            const ext = layers.landcover.extent || 4096;
            for (const f of layers.landcover.feats) {
              if (f.type !== 3 || (f.props.class !== 'wood' && f.props.class !== 'grass')) continue;
              for (const po of splitPolys(decodeMvtCoords(f.geom, i, j, ext))) {
                const pg = buildFlatPoly(po.outer, 0.003, 0.2, po.holes); if (pg) parks.push(pg);
              }
            }
          }
          if (layers.water) {
            const ext = layers.water.extent || 4096;
            for (const f of layers.water.feats) {
              if (f.type !== 3 || f.props.class === 'ocean' || f.props.class === 'sea') continue;
              for (const po of splitPolys(decodeMvtCoords(f.geom, i, j, ext))) {
                const wg = buildFlatPoly(po.outer, 0.004, 0.12, po.holes); if (wg) waters.push(wg);
              }
            }
          }
          if (layers.transportation) {
            const ext = layers.transportation.extent || 4096;
            for (const f of layers.transportation.feats) {
              if (f.type !== 2 || f.props.brunnel === 'tunnel') continue;
              const cls = f.props.class, isMain = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'].includes(cls);
              const hw = cls === 'motorway' ? 0.56 : isMain ? 0.44 : cls === 'minor' ? 0.28 : 0;
              if (!hw) continue;
              for (const pts of decodeMvtCoords(f.geom, i, j, ext)) {
                const r = buildRibbon(pts, hw, f.props.brunnel === 'bridge' ? 0.45 : 0.0042, 0.5);
                if (r) (isMain ? roadsM : roadsS).push(r);
              }
            }
          }
          if (layers.building) {
            const ext = layers.building.extent || 4096;
            for (const f of layers.building.feats) {
              if (f.type !== 3 || (f.props.hide_3d && !(Number(f.props.render_height) > 0))) continue;
              const rh = Number(f.props.render_height) || 0, minM = Math.max(0, Number(f.props.render_min_height) || 0);
              for (const po of splitPolys(decodeMvtCoords(f.geom, i, j, ext))) {
                const pts = po.outer;
                let cx = 0, cz = 0; for (const [x, z] of pts) { cx += x; cz += z; } cx /= pts.length; cz /= pts.length;
                if (Math.hypot(cx, cz) > 195) continue;
                // Keep our active driving boulevard clear so no building edge or polygon overlaps the road
                if (bldHitsRoute(pts, cx, cz)) continue;
                const hSeed = Math.abs(Math.sin(cx * 1.9 + cz * 3.1));
                let m = rh > 6 ? rh : (area.id === 'marina' || area.id === 'orchard' ? 32 + hSeed * 68 : 22 + hSeed * 28);
                m = Math.max(4, Math.min(310, m));
                const style = m > 68 ? 1 : m >= 16 ? 0 : 2;
                const rawCol = typeof f.props.colour === 'string' && /^#[0-9a-f]{6}$/i.test(f.props.colour) ? f.props.colour : null;
                const color = rawCol || (style === 1 ? '#b2cae0' : style === 0 ? '#ebe7de' : '#e6d8c7');
                const roofCol = style === 2 && m < 15 ? '#9e5d48' : style === 1 ? '#5e6d7d' : '#9c9a94';
                const parts = buildBuildingParts({ pts, holes: po.holes, m, minM, color, roofCol });
                if (parts.wall) byStyle[style].push(parts.wall);
                if (parts.roof) roofs.push(parts.roof);
                if (trees.length < (PHONE ? 40 : 90) && hSeed > 0.72) {
                  const tx = cx + (hSeed - 0.5) * 4.5, tz = cz + (hSeed - 0.3) * 4.5;
                  if (!nearRoute(tx, tz, 1.25)) trees.push([tx, tz, 0.8 + hSeed * 0.6]);
                }
              }
            }
          }

          const addMerged = (geos, matObj, cast = false) => {
            if (!geos.length) return;
            const mg = merge(geos, false); geos.forEach(x => x.dispose()); if (!mg) return;
            mg.computeBoundingSphere();
            const m = new T.Mesh(mg, matObj); m.receiveShadow = !PHONE; m.castShadow = cast && !PHONE;
            (cast ? realBld : realEnv).add(m);
          };
          addMerged(parks, envMats.park);
          addMerged(waters, envMats.water);
          addMerged(roadsS, envMats.roadSide);
          addMerged(roadsM, envMats.roadMain);
          for (let s = 0; s < 4; s++) addMerged(byStyle[s], wallMats[s], true);
          addMerged(roofs, roofMat, true);
          if (trees.length) {
            const trunks = new T.InstancedMesh(realTrunkG, realTrunkMat, trees.length);
            const crowns = new T.InstancedMesh(realCrownG, realCrownMat, trees.length);
            trees.forEach(([tx, tz, s], idx) => {
              eu.set(0, idx, 0); q.setFromEuler(eu);
              m4.compose(v3.set(tx, 0, tz), q, sc.set(s, s, s));
              trunks.setMatrixAt(idx, m4); crowns.setMatrixAt(idx, m4);
            });
            trunks.instanceMatrix.needsUpdate = true; crowns.instanceMatrix.needsUpdate = true;
            realEnv.add(trunks, crowns);
          }
        })();
      }
    }

    function loadArea(id) {
      const a = AREAS.find(x => x.id === id) || AREAS[0];
      activeJob++;
      const job = activeJob;
      originLon = a.center[0]; originLat = a.center[1];
      clearGroup(groundGroup); clearGroup(areaGroup); clearGroup(satGroup); clearGroup(realEnv); clearGroup(realBld); clearGroup(trafficGroup);
      // Rebuild island land polygons around the active origin so sea water stays outside Singapore's coast
      const landShapes = [MAIN_SG, SENTOSA].map(poly => {
        const sh = new T.Shape();
        poly.forEach(([lo, la], idx) => { const [x, z] = P(lo, la); idx ? sh.lineTo(x, -z) : sh.moveTo(x, -z); });
        return sh;
      });
      const landGeo = new T.ExtrudeGeometry(landShapes, { depth: 0.24, bevelEnabled: false, curveSegments: 1 });
      landGeo.rotateX(-Math.PI / 2);
      const landMesh = new T.Mesh(landGeo, groundMat);
      landMesh.position.y = -0.25; landMesh.receiveShadow = true;
      groundGroup.add(landMesh);
      sea.visible = !!a.sea;
      buildAreaRoad(a);
      addLandmarks(job);
      void loadAreaTiles(a, job);
      carU = 0;
      camSnap = true;
      applyAtmoVisuals();
    }

    /* ---------- 3D Diagonal Rain Streaks ---------- */
    const RAIN_N = PHONE ? 600 : 1400;
    const rainGeo = new T.BufferGeometry(), rainPos = new Float32Array(RAIN_N * 6);
    rainGeo.setAttribute('position', new T.BufferAttribute(rainPos, 3));
    const rainMat = new T.LineBasicMaterial({ color: '#b8d4ff', transparent: true, opacity: 0.36 });
    const rainLines = new T.LineSegments(rainGeo, rainMat);
    scene.add(rainLines);
    const drops = Array.from({ length: RAIN_N }, () => ({
      x: (Math.random() - 0.5) * 26, y: Math.random() * 14, z: (Math.random() - 0.5) * 26, v: 13 + Math.random() * 5
    }));

    /* ---------- Atmosphere & Color Grading ---------- */
    const ATMO_PAL = {
      rain:     { sky: '#0c162b', hor: '#203454', fog: '#182842', fogD: 0.0072, hemi: 0.92, sun: 0.55, sunC: '#8eb6eb', emit: 0.90, lamp: 2.8, refl: 0.62, rough: 0.14, exp: 1.15, star: 0.15, envA: '#ffcf7d', envP: 1.15, fill: 1.85, dark: true },
      neon:     { sky: '#080c20', hor: '#201948', fog: '#141233', fogD: 0.0046, hemi: 0.80, sun: 0.42, sunC: '#a89cff', emit: 1.12, lamp: 3.0, refl: 0.52, rough: 0.28, exp: 1.20, star: 0.90, envA: '#9ed4ff', envP: 1.20, fill: 1.75, dark: true },
      dusk:     { sky: '#574f82', hor: '#e3875b', fog: '#b0786c', fogD: 0.0042, hemi: 1.05, sun: 1.75, sunC: '#ffae6e', emit: 0.35, lamp: 1.4, refl: 0.22, rough: 0.38, exp: 1.08, star: 0.10, envA: '#ffc08a', envP: 0.95, fill: 0.70, dark: true },
      morn:     { sky: '#7ab7f2', hor: '#f5cfa8', fog: '#d7cabd', fogD: 0.0026, hemi: 1.15, sun: 1.75, sunC: '#ffd1a3', emit: 0.06, lamp: 0.35, refl: 0.05, rough: 0.54, exp: 1.04, star: 0.00, envA: '#ffd9b0', envP: 0.90, fill: 0.40, dark: false },
      overcast: { sky: '#495b70', hor: '#7f93a8', fog: '#738599', fogD: 0.0056, hemi: 0.98, sun: 0.72, sunC: '#c8d6e6', emit: 0.28, lamp: 1.3, refl: 0.46, rough: 0.18, exp: 0.98, star: 0.00, envA: '#c8dcf2', envP: 0.90, fill: 0.85, dark: true },
      day:      { sky: '#5aa8eb', hor: '#c4e3fc', fog: '#b7daf7', fogD: 0.0022, hemi: 1.25, sun: 2.00, sunC: '#fff6e4', emit: 0.00, lamp: 0.0, refl: 0.02, rough: 0.62, exp: 1.02, star: 0.00, envA: '#ffffff', envP: 0.85, fill: 0.30, dark: false }
    };
    let curBaseHemi = 0.92, curBaseBg = new T.Color('#203454'), lightningFlash = 0, nextBoltAt = 5;

    function applyAtmoVisuals() {
      const st = liveState(), k = st.palKey, p = ATMO_PAL[k] || ATMO_PAL.rain;
      const wet = Math.max(0, Math.min(1, st.wet));
      updateEnvMap(p.sky, p.hor, p.envA, p.envP);
      lampGlowLight.intensity = p.lamp * 1.15;
      carFillLight.intensity = p.fill;
      const sc1 = new T.Color(p.sky), hc = new T.Color(p.hor);
      curBaseBg.copy(hc);
      scene.background = curBaseBg.clone();
      scene.fog.color.set(p.fog);
      scene.fog.density = st.raining ? Math.max(p.fogD, 0.0058) : p.fogD * (0.65 + wet * 0.45);
      const tmp = new T.Color();
      for (let i = 0; i < skyPos.count; i++) {
        const t = Math.max(0, Math.min(1, skyPos.getY(i) / 900 + 0.1));
        tmp.copy(hc).lerp(sc1, Math.pow(t, 0.65));
        skyCols[i * 3] = tmp.r; skyCols[i * 3 + 1] = tmp.g; skyCols[i * 3 + 2] = tmp.b;
      }
      skyGeo.attributes.color.needsUpdate = true;
      stars.material.opacity = p.star;
      celest.material.color.set(k === 'day' || k === 'morn' ? '#fff8df' : k === 'dusk' ? '#ffc080' : '#dce8ff');
      celest.position.set(k === 'dusk' || k === 'morn' ? -420 : 280, k === 'dusk' || k === 'morn' ? 110 : 380, -520);
      celest.visible = k !== 'overcast';
      curBaseHemi = p.hemi;
      hemi.intensity = p.hemi; hemi.color.set(p.hor);
      sun.intensity = p.sun; sun.color.set(p.sunC);
      sun.position.copy(celest.position).normalize().multiplyScalar(80);
      for (const wm of wallMats) wm.emissiveIntensity = p.emit * 0.8;
      envMats.lampHead.emissiveIntensity = p.lamp;
      envMats.lampRefl.opacity = Math.max(p.refl, wet * 0.56);
      heroRoadMat.roughness = Math.min(p.rough, 0.62 - wet * 0.48);
      heroRoadMat.metalness = Math.max(k === 'rain' ? 0.36 : k === 'neon' ? 0.28 : 0.12, wet * 0.36);
      heroRoadMat.emissiveIntensity = k === 'day' && wet < 0.2 ? 0.05 : k === 'dusk' ? 0.25 : 0.65;
      envMats.roadMain.roughness = Math.min(0.7, heroRoadMat.roughness + 0.1);
      groundMat.color.set(k === 'day' || k === 'morn' ? '#495a46' : k === 'dusk' || k === 'overcast' ? '#2c303a' : '#181e29');
      seaMat.color.set(k === 'day' || k === 'morn' ? '#1b6496' : k === 'dusk' ? '#244263' : '#091b30');
      R.toneMappingExposure = p.exp;
      rainLines.visible = st.raining;
      rainMat.opacity = 0.24 + wet * 0.22;
      if (carRig) {
        const lightsOn = p.dark || st.raining;
        carRig.coneMat.opacity = lightsOn ? (st.raining ? 0.12 : 0.07) : 0;
        carRig.spot.intensity = lightsOn ? 14 : 0;
        carRig.tailLight.intensity = lightsOn ? 1.5 : 0.3;
        carRig.refHeadMat.opacity = lightsOn ? Math.max(p.refl, wet * 0.55) * 0.85 : 0;
        carRig.refTailMat.opacity = lightsOn ? Math.max(p.refl, wet * 0.6) * 0.45 : 0.05; // softer red smear on the road
      }
    }

    /* ---------- Camera Rig & Smooth Loop ---------- */
    let camMode = S.cam, carU = 0, camPosSmooth = new T.Vector3(0, 2, 5), camTgtSmooth = new T.Vector3();
    function setCamMode(m) { camMode = m; userOrbitAt = -999; camSnap = true; }
    const wrap01 = u => { const r = u % 1; return r < 0 ? r + 1 : r; };

    rebuildCar();
    loadArea(S.area);

    const fit = () => {
      const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
      R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); comp?.setSize(w, h);
    };
    const ro = new ResizeObserver(fit); ro.observe(stage); fit();

    let last = performance.now(), raf = 0, disposed = false;
    const pNow = new T.Vector3(), pAhead = new T.Vector3(), tgNow = new T.Vector3(), tgNext = new T.Vector3(), rightV = new T.Vector3();

    function dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect(); clearInterval(clockTimer); clearTimeout(idleTimer); clearTimeout(toastT);
      cleanupListeners?.(); stopAudio();
      if (envRT) envRT.dispose(); pmrem.dispose(); R.dispose();
      G = null;
    }

    function loop(now) {
      if (disposed || !$('sg-drive') || $('sgd-cv') !== cv) {
        dispose(); return;
      }
      raf = requestAnimationFrame(loop);
      if (document.hidden) { last = now; return; }
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)), t = now / 1000; last = now;

      // Occasional distant sky lightning when live Singapore weather reports thunder/lightning
      if (liveState().storm && !S.paused && !CALM) {
        nextBoltAt -= dt;
        if (nextBoltAt <= 0) { lightningFlash = 1; nextBoltAt = 6 + Math.random() * 9; }
      }
      if (lightningFlash > 0) {
        lightningFlash = Math.max(0, lightningFlash - dt * 4.5);
        hemi.intensity = curBaseHemi + lightningFlash * 2.4;
        scene.background.copy(curBaseBg).lerp(col.set('#dbeaff'), lightningFlash * 0.55);
      } else {
        hemi.intensity = curBaseHemi;
        scene.background.copy(curBaseBg);
      }

      // Auto-tour countdown
      if (S.tour && !S.paused && !CALM) {
        S.tourLeft -= dt;
        if (S.tourLeft <= 0) { S.tourLeft = 36; nextArea(true); }
      }

      // Advance hero car smoothly along the Singapore boulevard
      const spdMult = (SPEEDS.find(x => x[0] === S.speed)?.[2] || 1);
      if (curve && !S.paused && !CALM) {
        const du = (1.65 * spdMult * dt) / Math.max(20, curveLen);
        carU = wrap01(carU + du);
      }

      if (curve && carRig) {
        const uSafe = wrap01(carU), uAhead = wrap01(uSafe + 0.015);
        curve.getPointAt(uSafe, pNow);
        curve.getTangentAt(uSafe, tgNow).normalize();
        curve.getTangentAt(uAhead, tgNext).normalize();
        rightV.set(-tgNow.z, 0, tgNow.x); // right side relative to forward

        // Cruise in the left-hand lane (Singapore drives on the left!)
        pNow.addScaledVector(rightV, -0.24);
        carRoot.position.copy(pNow);
        const yaw = Math.atan2(tgNow.x, tgNow.z);
        carRoot.rotation.y = yaw;

        // Curve steering angle + subtle body roll + brake flare
        const turnDelta = Math.atan2(tgNext.x * tgNow.z - tgNext.z * tgNow.x, tgNext.x * tgNow.x + tgNext.z * tgNow.z);
        const steer = Math.max(-0.45, Math.min(0.45, turnDelta * 3.8));
        for (const piv of carRig.frontPivots) piv.rotation.y += (steer - piv.rotation.y) * Math.min(1, dt * 10);
        carRig.body.rotation.z += (-steer * 0.14 - carRig.body.rotation.z) * Math.min(1, dt * 8);

        if (!S.paused && !CALM) {
          const wheelSpin = 1.65 * spdMult * dt / 0.042;
          for (const w of carRig.wheels) w.rotation.x += wheelSpin;
          const braking = Math.abs(turnDelta) > 0.06;
          carRig.tailMat.emissiveIntensity = braking ? 4.4 : 2.5;
        }

        // Ambient traffic cars
        for (const tr of traffic) {
          if (!S.paused && !CALM) {
            tr.u = wrap01(tr.u + tr.dir * tr.spd * dt);
          }
          const tu = wrap01(tr.u);
          curve.getPointAt(tu, pAhead);
          curve.getTangentAt(tu, tgNext).normalize();
          const rx = -tgNext.z, rz = tgNext.x;
          tr.rig.group.position.set(pAhead.x + rx * tr.lane, 0, pAhead.z + rz * tr.lane);
          tr.rig.group.rotation.y = Math.atan2(tgNext.x * tr.dir, tgNext.z * tr.dir);
          if (!S.paused && !CALM) for (const w of tr.rig.wheels) w.rotation.x += tr.spd * dt * 120;
        }

        // Leapfrog warm streetlamp light to closest lamp + soft car fill light
        carFillLight.position.set(pNow.x - tgNow.x * 1.1 + rightV.x * 0.6, 1.45, pNow.z - tgNow.z * 1.1 + rightV.z * 0.6);
        if (lampPts.length) {
          let bx = lampPts[0][0], bz = lampPts[0][1], bd = 1e9;
          for (const [lx, lz] of lampPts) {
            const d = (lx - pNow.x) ** 2 + (lz - pNow.z) ** 2;
            if (d < bd) { bd = d; bx = lx; bz = lz; }
          }
          lampGlowLight.position.set(bx, 0.72, bz);
        }

        // Follow camera (unless user recently orbited manually)
        const manual = (now - userOrbitAt) < 5500;
        if (!manual) {
          let goalPos, goalTgt;
          if (camMode === 'chase') {
            goalPos = pNow.clone().addScaledVector(tgNow, -1.75).addScaledVector(rightV, 0.12);
            goalPos.y = 0.68;
            goalTgt = pNow.clone().addScaledVector(tgNow, 2.2); goalTgt.y = 0.16;
          } else if (camMode === 'bumper') {
            goalPos = pNow.clone().addScaledVector(tgNow, -1.05).addScaledVector(rightV, -0.45);
            goalPos.y = 0.24;
            goalTgt = pNow.clone().addScaledVector(tgNow, 1.4); goalTgt.y = 0.12;
          } else if (camMode === 'hood') {
            goalPos = pNow.clone().addScaledVector(tgNow, 0.08);
            goalPos.y = 0.24;
            goalTgt = pNow.clone().addScaledVector(tgNow, 4.5); goalTgt.y = 0.22;
          } else if (camMode === 'drone') {
            goalPos = pNow.clone().addScaledVector(tgNow, -4.5).addScaledVector(rightV, 2.8);
            goalPos.y = 5.4;
            goalTgt = pNow.clone().addScaledVector(tgNow, 1.5); goalTgt.y = 0.2;
          } else { // cinematic orbit
            const orbA = yaw + Math.PI + Math.sin(t * 0.22) * 0.85;
            const dist = 2.15 + Math.sin(t * 0.15) * 0.30;
            goalPos = new T.Vector3(pNow.x + Math.sin(orbA) * dist, 0.72 + Math.cos(t * 0.18) * 0.18, pNow.z + Math.cos(orbA) * dist);
            goalTgt = pNow.clone().addScaledVector(tgNow, 0.8); goalTgt.y = 0.16;
          }
          if (camSnap) {
            camSnap = false;
            camPosSmooth.copy(goalPos);
            camTgtSmooth.copy(goalTgt);
          } else {
            const kCam = Math.min(1, dt * 4.2);
            camPosSmooth.lerp(goalPos, kCam);
            camTgtSmooth.lerp(goalTgt, Math.min(1, dt * 6.5));
          }
          cam.position.copy(camPosSmooth);
          ctl.target.copy(camTgtSmooth);
        } else {
          camPosSmooth.copy(cam.position);
          camTgtSmooth.copy(ctl.target);
        }
        sun.target.position.copy(pNow);
        sun.position.set(pNow.x + 25, 36, pNow.z - 22);
      }

      // Rain & water waves
      if (!CALM) {
        texLib.waterNorm.offset.x = (t * 0.015) % 1;
        texLib.waterNorm.offset.y = (t * 0.010) % 1;
        if (rainLines.visible) {
          const cx = ctl.target.x, cz = ctl.target.z;
          for (let i = 0; i < RAIN_N; i++) {
            const d = drops[i];
            d.y -= d.v * dt;
            d.x -= 1.2 * dt;
            if (d.y < 0) { d.y = 11 + Math.random() * 4; d.x = (Math.random() - 0.5) * 26; d.z = (Math.random() - 0.5) * 26; }
            const wx = cx + d.x, wz = cz + d.z;
            rainPos[i * 6] = wx; rainPos[i * 6 + 1] = d.y; rainPos[i * 6 + 2] = wz;
            rainPos[i * 6 + 3] = wx - 0.04; rainPos[i * 6 + 4] = d.y + 0.34; rainPos[i * 6 + 5] = wz - 0.02;
          }
          rainGeo.attributes.position.needsUpdate = true;
        }
      }

      ctl.update();
      if (comp) comp.render(); else R.render(scene, cam);
      /* smooth first: when frames are slow, draw fewer pixels and redraw shadows less often; give detail back when there is room */
      Q.sum += dt; Q.n++; Q.f++;
      if (!R.shadowMap.autoUpdate && Q.f % 30 === 0) R.shadowMap.needsUpdate = true;
      if (Q.n >= 90) {
        const ms = Q.sum / Q.n * 1000, el = R.domElement; Q.sum = 0; Q.n = 0;
        if (ms > 24 && comp) { comp.dispose?.(); comp = null; }
        else if (ms > 24 && Q.pr > 0.75) { Q.pr = Math.max(0.75, Q.pr - 0.25); R.setPixelRatio(Q.pr); R.setSize(el.clientWidth, el.clientHeight, false); comp?.setPixelRatio(Q.pr); comp?.setSize(el.clientWidth, el.clientHeight); }
        else if (ms > 24 && R.shadowMap.autoUpdate) { R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true; }
        else if (ms < 14 && Q.pr < Q.max) { Q.pr = Math.min(Q.max, Q.pr + 0.25); R.setPixelRatio(Q.pr); R.setSize(el.clientWidth, el.clientHeight, false); }
      }
    }

    if (!PHONE && !CALM) {
      Promise.all(['postprocessing/EffectComposer', 'postprocessing/RenderPass', 'postprocessing/UnrealBloomPass', 'postprocessing/OutputPass'].map(m => import(THREE_URL + '/examples/jsm/' + m + '.js')))
        .then(([{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }]) => {
          if (disposed) return;
          const w = stage.clientWidth || 800, h = stage.clientHeight || 450;
          const c = new EffectComposer(R); c.setPixelRatio(Q.pr); c.setSize(w, h);
          c.addPass(new RenderPass(scene, cam));
          c.addPass(new UnrealBloomPass(new T.Vector2(w / 2, h / 2), 0.5, 0.55, 0.86));
          c.addPass(new OutputPass());
          comp = c;
        }, () => {});
    }
    raf = requestAnimationFrame(loop);
    G = { loadArea, rebuildCar, applyAtmo: applyAtmoVisuals, setCamMode, dispose };
  }

  window.sgDriveMount = (host, opts = {}) => {
    activeCtl?.unmount?.();
    weatherBridge = opts.bridge || null;
    S = { ...loadPrefs(), paused: false, drawer: false, wall: false, quiet: false, tourLeft: 36 };
    if (opts.area && AREAS.some(a => a.id === opts.area)) { S.area = opts.area; savePrefs(); }
    else if (opts.lon != null && opts.lat != null) { S.area = nearestAreaId(opts.lon, opts.lat); savePrefs(); }
    const target = host || document.getElementById('app');
    page(target);
    void start3d();
    syncAudio();
    const ctlObj = {
      unmount() {
        if (S.wall && document.fullscreenElement) { try { document.exitFullscreen(); } catch { } }
        G?.dispose();
        cleanupListeners?.();
        clearInterval(clockTimer); clearTimeout(idleTimer); clearTimeout(toastT);
        stopAudio();
        if (target && target.contains($('sg-drive'))) target.innerHTML = '';
        if (activeCtl === ctlObj) activeCtl = null;
      },
      syncWeather() { updateUI(); G?.applyAtmo(); syncAudio(); },
      setArea(id) { switchArea(id); },
      driveNear(lon, lat) { switchArea(nearestAreaId(lon, lat)); }
    };
    activeCtl = ctlObj;
    return ctlObj;
  };
})();
