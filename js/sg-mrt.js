/* LockInLah — Singapore MRT Interactive Map & Route Finder (LTA-style Octilinear, 100% Offline) */
(function(){
  const LINES = {
    NSL: { name: 'North-South Line', color: '#d42e12', short: 'NS', ends: ['Jurong East', 'Marina South Pier'], firstWk: [5, 28], firstSun: [5, 55], lastWk: [23, 52], lastFri: [0, 12] },
    EWL: { name: 'East-West Line', color: '#009645', short: 'EW', ends: ['Tuas Link', 'Pasir Ris / Changi'], firstWk: [5, 28], firstSun: [5, 54], lastWk: [23, 50], lastFri: [0, 10] },
    NEL: { name: 'North-East Line', color: '#9900aa', short: 'NE', ends: ['HarbourFront', 'Punggol Coast'], firstWk: [5, 42], firstSun: [6, 2], lastWk: [23, 55], lastFri: [0, 15] },
    CCL: { name: 'Circle Line', color: '#fa9e0d', short: 'CC', ends: ['Dhoby Ghaut / Marina Bay', 'HarbourFront'], firstWk: [5, 37], firstSun: [6, 0], lastWk: [23, 45], lastFri: [0, 5] },
    DTL: { name: 'Downtown Line', color: '#005ec4', short: 'DT', ends: ['Bukit Panjang', 'Expo'], firstWk: [5, 32], firstSun: [5, 52], lastWk: [23, 48], lastFri: [0, 8] },
    TEL: { name: 'Thomson-East Coast', color: '#9d5b25', short: 'TE', ends: ['Woodlands North', 'Bayshore'], firstWk: [5, 40], firstSun: [6, 0], lastWk: [23, 45], lastFri: [0, 5] }
  };

  function getSGT() {
    const now = new Date();
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    return new Date(utc + 8 * 3600000);
  }
  const pad2 = n => String(n).padStart(2, '0');
  let use12h = false;
  try { use12h = localStorage.getItem('amlq-mrt-12h') === '1'; } catch {}
  function fmtHM(h, m) {
    const hh = ((h % 24) + 24) % 24;
    const mm = pad2(m % 60);
    if (use12h) {
      const ap = hh >= 12 ? 'PM' : 'AM';
      const h12 = hh % 12 || 12;
      return `${h12}:${mm} ${ap}`;
    }
    return `${pad2(hh)}:${mm}`;
  }
  function lineSchedule(lineKey, sgt) {
    const ln = LINES[lineKey];
    const day = sgt.getDay(); // 0=Sun, 5=Fri, 6=Sat
    const isSun = day === 0;
    const isFriSat = day === 5 || day === 6;
    const first = isSun ? ln.firstSun : ln.firstWk;
    const last = isFriSat ? ln.lastFri : ln.lastWk;
    const nowMin = sgt.getHours() * 60 + sgt.getMinutes();
    const firstMin = first[0] * 60 + first[1];
    const lastMin = (last[0] < 4 ? last[0] + 24 : last[0]) * 60 + last[1];
    const curAdj = nowMin < 240 ? nowMin + 1440 : nowMin;
    const operating = curAdj >= firstMin && curAdj <= lastMin;
    const minsToLast = lastMin - curAdj;
    const isPeak = !isSun && day !== 6 && ((nowMin >= 420 && nowMin <= 570) || (nowMin >= 1050 && nowMin <= 1230));
    const headway = isPeak ? 3 : (nowMin >= 360 && nowMin <= 1350) ? 5 : 7;
    const nextIn = operating ? Math.max(1, headway - (sgt.getMinutes() % headway)) : null;
    const next2In = operating ? nextIn + headway : null;
    return {
      firstStr: fmtHM(first[0], first[1]),
      lastStr: fmtHM(last[0], last[1]),
      operating,
      isPeak,
      headway,
      nextIn,
      next2In,
      nearLast: operating && minsToLast <= 35 && minsToLast >= 0,
      minsToLast,
      dayLabel: isSun ? 'Sun/PH' : isFriSat ? 'Fri/Sat' : 'Weekday'
    };
  }

  /* [id, name, x, y, codes, labelPos ('r'|'l'|'t'|'b'|'tr'|'tl'|'br'|'bl')] — 1400x900 octilinear LTA-style layout */
  const STATIONS = [
    // Major Interchanges (generously spaced in central & regional hubs)
    ['je','Jurong East',230,450,['NS1','EW24'],'bl'],
    ['wl','Woodlands',500,105,['NS9','TE2'],'t'],
    ['bs','Bishan',650,295,['NS17','CC15'],'br'],
    ['nw','Newton',615,435,['NS21','DT11'],'r'],
    ['oc','Orchard',565,500,['NS22','TE14'],'bl'],
    ['dg','Dhoby Ghaut',650,550,['NS24','NE6','CC1'],'tr'],
    ['ch','City Hall',725,610,['NS25','EW13'],'r'],
    ['rp','Raffles Place',725,695,['NS26','EW14'],'r'],
    ['mb','Marina Bay',765,780,['NS27','CE2','TE20'],'b'],
    ['bv','Buona Vista',360,550,['EW21','CC22'],'bl'],
    ['op','Outram Park',555,695,['EW16','NE3','TE17'],'bl'],
    ['bg','Bugis',815,550,['EW12','DT14'],'tr'],
    ['pl','Paya Lebar',985,485,['EW8','CC9'],'br'],
    ['tp','Tampines',1210,395,['EW2','DT32'],'tr'],
    ['tm','Tanah Merah',1175,485,['EW4','CG'],'b'],
    ['ex','Expo',1255,540,['CG1','DT35'],'b'],
    ['hf','HarbourFront',470,810,['NE1','CC29'],'b'],
    ['ct','Chinatown',620,645,['NE4','DT19'],'tl'],
    ['li','Little India',710,465,['NE7','DT12'],'tl'],
    ['sr','Serangoon',845,295,['NE12','CC13'],'tr'],
    ['pr','Promenade',865,610,['CC4','DT15'],'r'],
    ['bf','Bayfront',865,725,['CE1','DT16'],'r'],
    ['mp','MacPherson',940,415,['CC10','DT26'],'tl'],
    ['cd','Caldecott',565,335,['CC17','TE9'],'tl'],
    ['bgd','Botanic Gardens',460,435,['CC19','DT9'],'tr'],
    ['st','Stevens',535,435,['DT10','TE11'],'t'],

    // NSL (Red — clean west arc up to Woodlands, then straight down through Bishan to Marina)
    ['bb','Bukit Batok',230,385,['NS2'],'l'],
    ['bgk','Bukit Gombak',230,325,['NS3'],'l'],
    ['cck','Choa Chu Kang',230,260,['NS4'],'l'],
    ['yt','Yew Tee',230,200,['NS5'],'l'],
    ['kr','Kranji',300,130,['NS7'],'tl'],
    ['ms','Marsiling',395,105,['NS8'],'t'],
    ['ad','Admiralty',585,105,['NS10'],'t'],
    ['sb','Sembawang',660,105,['NS11'],'t'],
    ['cb','Canberra',715,145,['NS12'],'tr'],
    ['ys','Yishun',715,190,['NS13'],'r'],
    ['kh','Khatib',715,235,['NS14'],'r'],
    ['yck','Yio Chu Kang',690,268,['NS15'],'r'],
    ['amk','Ang Mo Kio',650,250,['NS16'],'r'],
    ['bd','Braddell',650,340,['NS18'],'r'],
    ['tpy','Toa Payoh',650,385,['NS19'],'r'],
    ['nv','Novena',632,412,['NS20'],'r'],
    ['sm','Somerset',608,525,['NS23'],'bl'],
    ['msp','Marina South Pier',795,845,['NS28'],'r'],

    // EWL (Green — straight horizontal west & east, clean 45° slopes)
    ['tl','Tuas Link',50,450,['EW33'],'t'],
    ['bl','Boon Lay',95,450,['EW27'],'b'],
    ['ls','Lakeside',140,450,['EW26'],'t'],
    ['cg','Chinese Garden',185,450,['EW25'],'b'],
    ['cl','Clementi',275,490,['EW23'],'bl'],
    ['dv','Dover',318,520,['EW22'],'bl'],
    ['cw','Commonwealth',405,585,['EW20'],'bl'],
    ['qt','Queenstown',442,612,['EW19'],'bl'],
    ['rh','Redhill',480,640,['EW18'],'bl'],
    ['tb','Tiong Bahru',518,668,['EW17'],'bl'],
    ['tpg','Tanjong Pagar',645,730,['EW15'],'b'],
    ['lv','Lavender',860,528,['EW11'],'tl'],
    ['kl','Kallang',902,512,['EW10'],'tl'],
    ['aj','Aljunied',944,498,['EW9'],'tl'],
    ['eu','Eunos',1035,485,['EW7'],'b'],
    ['km','Kembangan',1082,485,['EW6'],'t'],
    ['bdk','Bedok',1128,485,['EW5'],'b'],
    ['smi','Simei',1210,440,['EW3'],'r'],
    ['psr','Pasir Ris',1260,345,['EW1'],'tr'],
    ['ca','Changi Airport',1340,540,['CG2'],'t'],

    // NEL (Purple — straight NE diagonal)
    ['cq','Clarke Quay',635,595,['NE5'],'l'],
    ['fp','Farrer Park',742,425,['NE8'],'r'],
    ['bk','Boon Keng',768,392,['NE9'],'r'],
    ['pp','Potong Pasir',794,358,['NE10'],'r'],
    ['wlh','Woodleigh',820,326,['NE11'],'r'],
    ['kv','Kovan',895,255,['NE13'],'r'],
    ['hg','Hougang',940,218,['NE14'],'r'],
    ['bgk2','Buangkok',985,180,['NE15'],'r'],
    ['sk','Sengkang',1030,142,['NE16'],'r'],
    ['pg','Punggol',1075,105,['NE17'],'r'],
    ['pgc','Punggol Coast',1120,70,['NE18'],'r'],

    // CCL (Orange — clean ring around central)
    ['bbh','Bras Basah',725,555,['CC2'],'t'],
    ['esp','Esplanade',790,582,['CC3'],'b'],
    ['nh','Nicoll Highway',912,585,['CC5'],'r'],
    ['sd','Stadium',945,560,['CC6'],'r'],
    ['mbn','Mountbatten',970,535,['CC7'],'r'],
    ['dk','Dakota',985,512,['CC8'],'r'],
    ['ts','Tai Seng',910,375,['CC11'],'r'],
    ['bt','Bartley',878,335,['CC12'],'r'],
    ['lc','Lorong Chuan',750,295,['CC14'],'b'],
    ['mm','Marymount',608,312,['CC16'],'b'],
    ['fr','Farrer Road',426,475,['CC20'],'tl'],
    ['hv','Holland Village',392,512,['CC21'],'tl'],
    ['on','one-north',360,605,['CC23'],'l'],
    ['krg','Kent Ridge',360,655,['CC24'],'l'],
    ['hpv','Haw Par Villa',360,705,['CC25'],'l'],
    ['ppj','Pasir Panjang',385,750,['CC26'],'bl'],
    ['lp','Labrador Park',415,782,['CC27'],'bl'],
    ['tbl','Telok Blangah',442,802,['CC28'],'bl'],

    // DTL (Blue — NW branch, downtown loop, east straight)
    ['bp','Bukit Panjang',340,245,['DT1'],'l'],
    ['cs','Cashew',355,285,['DT2'],'l'],
    ['hlv','Hillview',372,325,['DT3'],'l'],
    ['bw','Beauty World',390,365,['DT5'],'l'],
    ['kap','King Albert Park',408,395,['DT6'],'l'],
    ['sa','Sixth Avenue',426,412,['DT7'],'bl'],
    ['tkk','Tan Kah Kee',444,424,['DT8'],'bl'],
    ['rc','Rochor',762,508,['DT13'],'tr'],
    ['dt','Downtown',795,740,['DT17'],'b'],
    ['ta','Telok Ayer',680,680,['DT18'],'tl'],
    ['fc','Fort Canning',595,595,['DT20'],'l'],
    ['bc','Bencoolen',725,522,['DT21'],'t'],
    ['jb','Jalan Besar',775,485,['DT22'],'r'],
    ['bm','Bendemeer',820,462,['DT23'],'r'],
    ['gb','Geylang Bahru',862,442,['DT24'],'r'],
    ['mt','Mattar',902,428,['DT25'],'r'],
    ['ub','Ubi',995,410,['DT27'],'t'],
    ['kb','Kaki Bukit',1040,406,['DT28'],'b'],
    ['bn','Bedok North',1085,402,['DT29'],'t'],
    ['br','Bedok Reservoir',1130,398,['DT30'],'b'],
    ['tw','Tampines West',1170,396,['DT31'],'t'],
    ['te','Tampines East',1255,435,['DT33'],'r'],
    ['uc','Upper Changi',1255,488,['DT34'],'r'],

    // TEL (Brown — north-south spine + East Coast line)
    ['wn','Woodlands North',475,60,['TE1'],'l'],
    ['ws','Woodlands South',525,148,['TE3'],'r'],
    ['sl','Springleaf',550,185,['TE4'],'r'],
    ['lt','Lentor',565,218,['TE5'],'r'],
    ['mf','Mayflower',565,248,['TE6'],'r'],
    ['bh','Bright Hill',565,278,['TE7'],'r'],
    ['ut','Upper Thomson',565,306,['TE8'],'r'],
    ['np','Napier',512,468,['TE12'],'l'],
    ['ob','Orchard Boulevard',538,485,['TE13'],'l'],
    ['gw','Great World',555,565,['TE15'],'l'],
    ['hvl','Havelock',555,630,['TE16'],'l'],
    ['mx','Maxwell',615,745,['TE18'],'b'],
    ['sw','Shenton Way',695,780,['TE19'],'b'],
    ['gbb','Gardens by the Bay',865,795,['TE22'],'b'],
    ['tr','Tanjong Rhu',945,760,['TE23'],'b'],
    ['kp','Katong Park',1000,725,['TE24'],'b'],
    ['tk','Tanjong Katong',1055,692,['TE25'],'b'],
    ['mpd','Marine Parade',1110,662,['TE26'],'b'],
    ['mtr','Marine Terrace',1165,636,['TE27'],'b'],
    ['sg','Siglap',1220,614,['TE28'],'b'],
    ['bys','Bayshore',1275,602,['TE29'],'r']
  ];

  const PATHS = {
    NSL: [['je','bb','bgk','cck','yt','kr','ms','wl','ad','sb','cb','ys','kh','yck','amk','bs','bd','tpy','nv','nw','oc','sm','dg','ch','rp','mb','msp']],
    EWL: [
      ['tl','bl','ls','cg','je','cl','dv','bv','cw','qt','rh','tb','op','tpg','rp','ch','bg','lv','kl','aj','pl','eu','km','bdk','tm','smi','tp','psr'],
      ['tm','ex','ca']
    ],
    NEL: [['hf','op','ct','cq','dg','li','fp','bk','pp','wlh','sr','kv','hg','bgk2','sk','pg','pgc']],
    CCL: [
      ['dg','bbh','esp','pr','nh','sd','mbn','dk','pl','mp','ts','bt','sr','lc','bs','mm','cd','bgd','fr','hv','bv','on','krg','hpv','ppj','lp','tbl','hf'],
      ['pr','bf','mb']
    ],
    DTL: [['bp','cs','hlv','bw','kap','sa','tkk','bgd','st','nw','li','rc','bg','pr','bf','dt','ta','ct','fc','bc','jb','bm','gb','mt','mp','ub','kb','bn','br','tw','tp','te','uc','ex']],
    TEL: [['wn','wl','ws','sl','lt','mf','bh','ut','cd','st','np','ob','oc','gw','hvl','op','mx','sw','mb','gbb','tr','kp','tk','mpd','mtr','sg','bys']]
  };

  const ST_MAP = new Map(STATIONS.map(s => [s[0], { id: s[0], name: s[1], x: s[2], y: s[3], codes: s[4], lp: s[5] || 'r', lines: [] }]));
  const ADJ = new Map();
  STATIONS.forEach(s => ADJ.set(s[0], []));

  for (const [line, segs] of Object.entries(PATHS)) {
    for (const seg of segs) {
      for (let i = 0; i < seg.length; i++) {
        const st = ST_MAP.get(seg[i]);
        if (st && !st.lines.includes(line)) st.lines.push(line);
        if (i + 1 < seg.length) {
          ADJ.get(seg[i]).push({ to: seg[i + 1], line });
          ADJ.get(seg[i + 1]).push({ to: seg[i], line });
        }
      }
    }
  }

  function findRoute(fromId, toId) {
    if (!fromId || !toId || fromId === toId) return null;
    const dist = new Map(), prev = new Map(), pq = [];
    dist.set(fromId + ':', 0);
    pq.push({ node: fromId, line: '', cost: 0 });
    let bestEnd = null, bestCost = Infinity;

    while (pq.length) {
      pq.sort((a, b) => a.cost - b.cost);
      const cur = pq.shift();
      const k = cur.node + ':' + cur.line;
      if (cur.cost > (dist.get(k) ?? Infinity)) continue;
      if (cur.node === toId) {
        if (cur.cost < bestCost) { bestCost = cur.cost; bestEnd = k; }
        continue;
      }
      for (const edge of (ADJ.get(cur.node) || [])) {
        const transfer = cur.line && cur.line !== edge.line ? 5 : 0;
        const nCost = cur.cost + 2 + transfer;
        const nk = edge.to + ':' + edge.line;
        if (nCost < (dist.get(nk) ?? Infinity)) {
          dist.set(nk, nCost);
          prev.set(nk, { from: cur.node, fromLine: cur.line, line: edge.line, transfer: !!transfer });
          pq.push({ node: edge.to, line: edge.line, cost: nCost });
        }
      }
    }
    if (!bestEnd) return null;
    const steps = [];
    let curKey = bestEnd;
    while (prev.has(curKey)) {
      const p = prev.get(curKey);
      const to = curKey.split(':')[0];
      steps.unshift({ from: p.from, to, line: p.line, transfer: p.transfer });
      curKey = p.from + ':' + p.fromLine;
    }
    const legs = [];
    for (const st of steps) {
      const last = legs[legs.length - 1];
      if (last && last.line === st.line) last.stations.push(st.to);
      else legs.push({ line: st.line, stations: [st.from, st.to] });
    }
    return { steps, legs, minutes: bestCost, stops: steps.length, transfers: Math.max(0, legs.length - 1) };
  }

  const STATE = {
    from: '', to: '', selected: null, filterLine: '',
    zoom: 1, panX: 0, panY: 0, search: '', showAllLabels: true,
    tab: 'mrt', busStop: '', busData: null, busBusy: false, busErr: '', busNear: null, allStops: null
  };
  // Live bus arrivals: the Cloudflare worker that proxies LTA DataMall (key stays server-side).
  const BUS_WORKER = 'https://lockinlah-bus.qiqi-kjqkjq.workers.dev';
  const BUS_FAVS_KEY = 'amlq-bus-favs';
  const busFavs = () => { try { return JSON.parse(localStorage.getItem(BUS_FAVS_KEY) || '[]'); } catch { return []; } };
  const busFavsSave = a => { try { localStorage.setItem(BUS_FAVS_KEY, JSON.stringify(a.slice(0, 20))); } catch {} };
  // Full SG stop list (code,name,road,lat,lng) — loaded once from the worker, cached in memory + localStorage for a day.
  const STOPS_KEY = 'amlq-bus-stops-v1';
  async function loadStops() {
    if (STATE.allStops) return STATE.allStops;
    try {
      const cached = JSON.parse(localStorage.getItem(STOPS_KEY) || 'null');
      if (cached && cached.at && Date.now() - cached.at < 86400000 && cached.stops?.length) { STATE.allStops = cached.stops; return cached.stops; }
    } catch {}
    const r = await fetch(BUS_WORKER + '/stops', { signal: AbortSignal.timeout(20000) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || 'Could not load stops');
    STATE.allStops = j.stops || [];
    try { localStorage.setItem(STOPS_KEY, JSON.stringify({ stops: STATE.allStops, at: Date.now() })); } catch {}
    return STATE.allStops;
  }
  const kmBetween = (la1, lo1, la2, lo2) => {
    const R = 6371, d2r = Math.PI / 180;
    const dLa = (la2 - la1) * d2r, dLo = (lo2 - lo1) * d2r;
    const a = Math.sin(dLa / 2) ** 2 + Math.cos(la1 * d2r) * Math.cos(la2 * d2r) * Math.sin(dLo / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };
  async function busNearMe() {
    STATE.busBusy = true; STATE.busErr = ''; STATE.busData = null; STATE.busNear = null; window.mrtPage();
    try {
      const stops = await loadStops();
      const pos = await new Promise((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { timeout: 12000, enableHighAccuracy: true }));
      const { latitude: la, longitude: lo } = pos.coords;
      STATE.busNear = stops
        .map(s => ({ code: s[0], name: s[1], road: s[2], km: kmBetween(la, lo, s[3], s[4]) }))
        .sort((a, b) => a.km - b.km).slice(0, 8);
    } catch (e) {
      STATE.busErr = e.code === 1 ? 'Location permission denied. Allow location, or search by name.' : (e.message || 'Could not get your location.');
    } finally { STATE.busBusy = false; window.mrtPage(); }
  }
  async function busSearch(term) {
    const q = term.trim().toLowerCase();
    if (q.length < 2) { STATE.busNear = null; window.mrtPage(); return; }
    try {
      const stops = await loadStops();
      STATE.busNear = stops.filter(s => s[1].toLowerCase().includes(q) || s[2].toLowerCase().includes(q) || s[0].includes(q))
        .slice(0, 12).map(s => ({ code: s[0], name: s[1], road: s[2] }));
      window.mrtPage();
    } catch (e) { STATE.busErr = e.message || 'Search failed.'; window.mrtPage(); }
  }
  async function busFetch(stop) {
    STATE.busBusy = true; STATE.busErr = ''; STATE.busData = null; STATE.busNear = null; window.mrtPage();
    try {
      const r = await fetch(BUS_WORKER + '/arrivals?stop=' + encodeURIComponent(stop), { signal: AbortSignal.timeout(12000) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || ('Error ' + r.status));
      STATE.busData = j;
    } catch (e) {
      STATE.busErr = e.name === 'TimeoutError' ? 'Timed out. Try again.' : (e.message || 'Could not load arrivals.');
    } finally {
      STATE.busBusy = false; window.mrtPage();
    }
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function labelCoords(st, r) {
    const gap = r + 6;
    const map = {
      r:  { dx: gap,  dy: 4,   anc: 'start' },
      l:  { dx: -gap, dy: 4,   anc: 'end' },
      t:  { dx: 0,    dy: -gap, anc: 'middle' },
      b:  { dx: 0,    dy: gap + 9, anc: 'middle' },
      tr: { dx: gap - 1, dy: -gap + 2, anc: 'start' },
      tl: { dx: -gap + 1, dy: -gap + 2, anc: 'end' },
      br: { dx: gap - 1, dy: gap + 7, anc: 'start' },
      bl: { dx: -gap + 1, dy: gap + 7, anc: 'end' }
    };
    return map[st.lp] || map.r;
  }

  window.mrtPage = function mrtPage() {
    if (typeof setAppView === 'function') setAppView('mrt'); else if (typeof VIEW !== 'undefined') VIEW = 'mrt';
    const root = document.getElementById('app');
    if (!root) return;

    const route = findRoute(STATE.from, STATE.to);
    const routeNodes = new Set(), routeEdges = new Set();
    if (route) {
      route.steps.forEach(s => {
        routeNodes.add(s.from); routeNodes.add(s.to);
        routeEdges.add(s.from + '-' + s.to + ':' + s.line);
        routeEdges.add(s.to + '-' + s.from + ':' + s.line);
      });
    }

    const q = STATE.search.trim().toLowerCase();
    const matches = q ? STATIONS.filter(s => s[1].toLowerCase().includes(q) || s[4].some(c => c.toLowerCase().includes(q))).slice(0, 8) : [];
    const selSt = STATE.selected ? ST_MAP.get(STATE.selected) : null;

    let linesSVG = '';
    for (const [line, segs] of Object.entries(PATHS)) {
      const col = LINES[line].color;
      const dim = (STATE.filterLine && STATE.filterLine !== line) || (route && !route.legs.some(l => l.line === line));
      for (const seg of segs) {
        for (let i = 0; i < seg.length - 1; i++) {
          const a = ST_MAP.get(seg[i]), b = ST_MAP.get(seg[i + 1]);
          const onRoute = routeEdges.has(a.id + '-' + b.id + ':' + line);
          const op = route ? (onRoute ? 1 : 0.14) : (dim ? 0.14 : 0.94);
          const sw = onRoute ? 9 : 6;
          linesSVG += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="var(--bg)" stroke-width="${sw + 3}" stroke-linecap="round" opacity="${op * 0.7}"/>`;
          linesSVG += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" opacity="${op}"/>`;
        }
      }
    }

    let stationsSVG = '';
    for (const st of ST_MAP.values()) {
      const isInt = st.lines.length > 1;
      const isFrom = st.id === STATE.from, isTo = st.id === STATE.to;
      const onRoute = routeNodes.has(st.id);
      const lineMatch = !STATE.filterLine || st.lines.includes(STATE.filterLine);
      const op = route ? (onRoute ? 1 : 0.2) : (lineMatch ? 1 : 0.16);
      const r = (isFrom || isTo) ? 10 : isInt ? 8 : 5;
      const stroke = isFrom ? '#22c55e' : isTo ? '#ef4444' : isInt ? '#ffffff' : LINES[st.lines[0]].color;
      const fill = (isFrom || isTo) ? stroke : isInt ? '#18181b' : '#ffffff';
      const showLabel = STATE.showAllLabels || isInt || isFrom || isTo || onRoute || STATE.zoom >= 1.5 || (STATE.filterLine && lineMatch);
      const lc = labelCoords(st, r);
      const fSize = (isFrom || isTo) ? 13 : isInt ? 12 : 10.5;
      stationsSVG += `<g class="mrt-st" data-st="${st.id}" style="cursor:pointer" opacity="${op}">
        ${(isFrom || isTo) ? `<circle cx="${st.x}" cy="${st.y}" r="18" fill="${stroke}" opacity=".26"/>` : ''}
        <circle cx="${st.x}" cy="${st.y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${isInt || isFrom || isTo ? 3 : 2.2}"/>
        ${showLabel ? `<text x="${st.x + lc.dx}" y="${st.y + lc.dy}" text-anchor="${lc.anc}" font-size="${fSize}" font-weight="${isInt || isFrom || isTo ? 700 : 500}" fill="currentColor" style="pointer-events:none;paint-order:stroke;stroke:var(--bg);stroke-width:4.5px;stroke-linejoin:round">${esc(st.name)}</text>` : ''}
      </g>`;
    }

    const sgt = getSGT();
    const sgtStr = `${fmtHM(sgt.getHours(), sgt.getMinutes())} SGT`;
    const activeLineForBanner = route?.legs?.[0]?.line || STATE.filterLine || 'NSL';
    const bannerSch = lineSchedule(activeLineForBanner, sgt);

    const stOpts = '<option value="">Choose station…</option>' + [...ST_MAP.values()].sort((a, b) => a.name.localeCompare(b.name))
      .map(s => `<option value="${s.id}">${esc(s.name)} (${s.codes.join('/')})</option>`).join('');

    const stationTimingsHTML = st => {
      if (!st) return '';
      return `<div style="display:grid;gap:8px;width:100%;margin-top:10px">
        ${st.lines.map(lk => {
          const ln = LINES[lk], sch = lineSchedule(lk, sgt);
          return `<div style="padding:10px 12px;border-radius:12px;border:1px solid var(--line);border-left:4px solid ${ln.color};background:var(--bg);display:grid;gap:8px">
            <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <div style="font-size:13.5px"><b><span style="color:${ln.color}">${lk}</span></b> · <span class="mut">${ln.ends[0]} ↔ ${ln.ends[1]}</span></div>
              <span class="mut" style="font-size:11.5px">${sch.dayLabel} schedule</span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px">
              <div style="padding:7px 9px;border-radius:9px;background:color-mix(in srgb,${!sch.operating ? '#ef4444' : sch.nearLast ? '#fbbf24' : '#22c55e'} 12%,var(--card));border:1px solid var(--line)">
                <div class="mut" style="font-size:10.5px;text-transform:uppercase;letter-spacing:.04em">Next Train</div>
                <div style="font-size:13.5px;font-weight:800;color:${!sch.operating ? '#ef4444' : sch.nearLast ? '#fbbf24' : '#22c55e'}">${sch.operating ? `In ~${sch.nextIn} min` : 'Service ended'}</div>
                ${sch.operating ? `<div class="mut" style="font-size:11px">Following: ~${sch.next2In} min</div>` : ''}
              </div>
              <div style="padding:7px 9px;border-radius:9px;background:var(--card);border:1px solid var(--line)">
                <div class="mut" style="font-size:10.5px;text-transform:uppercase;letter-spacing:.04em">First Train</div>
                <div style="font-size:13.5px;font-weight:800">~${sch.firstStr}</div>
              </div>
              <div style="padding:7px 9px;border-radius:9px;background:var(--card);border:1px solid var(--line)">
                <div class="mut" style="font-size:10.5px;text-transform:uppercase;letter-spacing:.04em">Last Train</div>
                <div style="font-size:13.5px;font-weight:800;color:${sch.nearLast || !sch.operating ? '#f87171' : 'var(--ink)'}">~${sch.lastStr}</div>
              </div>
            </div>
          </div>`;
        }).join('')}
      </div>`;
    };

    // ---- BUS TAB: live arrivals from LTA via the worker ----
    if (STATE.tab === 'bus') {
      const favs = busFavs();
      const d = STATE.busData;
      const loadCol = l => /Seats/.test(l) ? '#22c55e' : /Standing available/.test(l) ? '#fbbf24' : /Limited/.test(l) ? '#ef4444' : 'var(--mut)';
      let result = '';
      if (STATE.busBusy) result = `<p class="mut" style="text-align:center;padding:20px">Loading live arrivals…</p>`;
      else if (STATE.busErr) result = `<div class="card" style="padding:14px;border-color:#ef4444"><b style="color:#ef4444">Couldn't load</b><p class="mut" style="margin:4px 0 0;font-size:13px">${esc(STATE.busErr)}</p></div>`;
      else if (d && d.services) {
        const star = favs.includes(d.stop);
        result = `<div class="row" style="justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
            <b style="font-size:15px">Stop ${esc(d.stop)}</b>
            <div class="row" style="gap:6px">
              <button type="button" class="chip" data-bus-fav="${esc(d.stop)}" style="min-height:32px;padding:3px 10px">${star ? '★ Saved' : '☆ Save stop'}</button>
              <button type="button" class="chip" data-bus-refresh style="min-height:32px;padding:3px 10px">↻ Refresh</button>
            </div></div>`;
        if (!d.services.length) result += `<p class="mut" style="text-align:center;padding:16px">No buses arriving right now (services may have ended for the night).</p>`;
        else result += `<div style="display:grid;gap:8px">${d.services.map(s => `
          <div class="card" style="padding:10px 12px;display:flex;align-items:center;gap:12px">
            <span style="font:800 18px/1 'Space Grotesk',Inter,sans-serif;min-width:52px">${esc(s.no)}</span>
            <div style="display:flex;gap:10px;flex-wrap:wrap;flex:1">
              ${s.next.length ? s.next.map((b, i) => `<span style="display:inline-flex;flex-direction:column;align-items:center;min-width:56px;padding:5px 8px;border-radius:9px;background:${i === 0 ? 'color-mix(in srgb,var(--co) 14%,var(--bg))' : 'var(--bg)'};border:1px solid var(--line)"><b style="font-size:16px">${b.mins === 0 ? 'Arr' : b.mins}</b><small class="mut" style="font-size:9.5px">${b.mins === 0 ? 'now' : 'min'}</small><small style="font-size:9px;color:${loadCol(b.load)}">●</small></span>`).join('') : '<span class="mut" style="font-size:13px">No ETA</span>'}
            </div>
          </div>`).join('')}</div>`;
      } else {
        result = `<p class="mut" style="text-align:center;padding:16px;font-size:13px">Enter a 5-digit bus stop code above to see live arrivals.<br>The code is on the bus stop sign (e.g. 83139, 01012).</p>`;
      }
      root.innerHTML = `<div class="gm-page" style="max-width:720px;margin:0 auto">
        <header class="dashboard-head gm-head" style="gap:8px;flex-wrap:wrap">
          <div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap">
            <button type="button" class="backbtn" data-a="fun-overview" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
            <div><h2 style="margin:0">SG Transport</h2><p class="mut" style="margin:0;font-size:12px">MRT map &amp; route · live bus arrivals</p></div>
          </div>
        </header>
        <div class="set-tabs" role="tablist" style="display:inline-flex;gap:4px;padding:4px;border:1px solid var(--line);border-radius:12px;background:var(--bg);margin-bottom:12px">
          <button type="button" class="chip" data-sgt-tab="mrt" style="min-height:36px">🚇 MRT</button>
          <button type="button" class="chip on" data-sgt-tab="bus" style="min-height:36px">🚌 Bus</button>
        </div>
        <div class="card" style="padding:12px;margin-bottom:12px;display:grid;gap:10px">
          <button type="button" class="btn" id="bus-near" style="min-height:42px;display:flex;align-items:center;justify-content:center;gap:7px">📍 Find stops near me</button>
          <label style="display:grid;gap:3px;font-size:12px"><span class="mut">Search by name or road</span>
            <input id="bus-search-in" type="search" placeholder="e.g. Orchard, Tampines Int, Victoria St…" style="min-height:40px;border-radius:10px;padding:6px 10px;background:var(--bg);color:var(--ink);border:1px solid var(--line);font-size:15px">
          </label>
          <details style="font-size:12px"><summary class="mut" style="cursor:pointer">Or enter a 5-digit stop code</summary>
            <div class="row" style="gap:8px;align-items:flex-end;flex-wrap:wrap;margin-top:8px">
              <label style="flex:1 1 180px;display:grid;gap:3px"><span class="mut">Bus stop code</span>
                <input id="bus-stop-in" type="text" inputmode="numeric" maxlength="5" placeholder="e.g. 83139" value="${esc(STATE.busStop)}" style="min-height:40px;border-radius:10px;padding:6px 10px;background:var(--bg);color:var(--ink);border:1px solid var(--line);font-size:16px;letter-spacing:.1em">
              </label>
              <button type="button" class="btn" id="bus-go" style="min-height:40px">Get arrivals</button>
            </div>
          </details>
          ${favs.length ? `<div class="row" style="gap:6px;flex-wrap:wrap"><span class="mut" style="font-size:12px;align-self:center">★ Saved:</span>${favs.map(f => `<button type="button" class="chip" data-bus-pick="${esc(f)}" style="font-size:12px;min-height:30px;padding:3px 10px">${esc(f)}</button>`).join('')}</div>` : ''}
        </div>
        ${STATE.busNear ? `<div class="card" style="padding:8px;margin-bottom:12px"><div style="display:grid;gap:4px">${STATE.busNear.length ? STATE.busNear.map(s => `<button type="button" class="chip" data-bus-pick="${esc(s.code)}" style="justify-content:space-between;min-height:46px;padding:8px 12px;text-align:left"><span style="display:grid;gap:1px"><b style="font-size:13.5px">${esc(s.name)}</b><small class="mut" style="font-size:11px">${esc(s.road)} · ${esc(s.code)}</small></span>${s.km != null ? `<span class="mut" style="font-size:12px;white-space:nowrap">${s.km < 1 ? Math.round(s.km * 1000) + ' m' : s.km.toFixed(1) + ' km'}</span>` : ''}</button>`).join('') : '<p class="mut" style="text-align:center;padding:12px;font-size:13px">No stops found.</p>'}</div></div>` : ''}
        <div id="bus-result">${result}</div>
        <p class="mut" style="font-size:11px;text-align:center;margin-top:10px">Live data from LTA DataMall. Times are estimates and update when you refresh.</p>
      </div>`;
      root.querySelectorAll('[data-sgt-tab]').forEach(b => b.addEventListener('click', () => { STATE.tab = b.dataset.sgtTab; window.mrtPage(); }));
      const go = () => { const v = (document.getElementById('bus-stop-in').value || '').trim(); if (!/^\d{5}$/.test(v)) { STATE.busErr = 'Enter a 5-digit stop code.'; window.mrtPage(); return; } STATE.busStop = v; busFetch(v); };
      root.querySelector('#bus-go')?.addEventListener('click', go);
      root.querySelector('#bus-stop-in')?.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
      root.querySelector('#bus-near')?.addEventListener('click', busNearMe);
      const si = root.querySelector('#bus-search-in');
      if (si) { let t; si.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => busSearch(si.value), 280); }); si.focus(); }
      root.querySelectorAll('[data-bus-pick]').forEach(b => b.addEventListener('click', () => { STATE.busStop = b.dataset.busPick; busFetch(b.dataset.busPick); }));
      root.querySelector('[data-bus-refresh]')?.addEventListener('click', () => busFetch(STATE.busStop));
      root.querySelector('[data-bus-fav]')?.addEventListener('click', e => { const s = e.currentTarget.dataset.busFav; const f = busFavs(); const i = f.indexOf(s); if (i >= 0) f.splice(i, 1); else f.unshift(s); busFavsSave(f); window.mrtPage(); });
      return;
    }

    root.innerHTML = `<div class="gm-page" style="max-width:1180px;margin:0 auto">
      <header class="dashboard-head gm-head" style="gap:8px;flex-wrap:wrap">
        <div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap">
          <button type="button" class="backbtn" data-a="fun-overview" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <div><h2 style="margin:0">SG Transport</h2><p class="mut" style="margin:0;font-size:12px">MRT map &amp; route · live bus arrivals</p></div>
        </div>
        <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
          <button type="button" class="chip" id="mrt-fmt-toggle" title="Switch between 12-hour and 24-hour clock" style="min-height:30px;padding:3px 10px;font-size:12px">🕒 ${sgtStr} · <b>${use12h ? '12h' : '24h'}</b></button>
          <span class="chip" style="min-height:30px;padding:3px 10px;font-size:12px;cursor:default;border-color:${!bannerSch.operating ? '#ef4444' : bannerSch.nearLast ? '#fbbf24' : '#22c55e'}">${!bannerSch.operating ? '🌙 Service ended · First ~' + bannerSch.firstStr : bannerSch.nearLast ? '⚠️ Last train in ~' + bannerSch.minsToLast + ' min' : (bannerSch.isPeak ? '🚆 Peak · every ~3 min' : '🚆 Running · every ~' + bannerSch.headway + ' min')}</span>
        </div>
      </header>
      <div class="set-tabs" role="tablist" style="display:inline-flex;gap:4px;padding:4px;border:1px solid var(--line);border-radius:12px;background:var(--bg);margin-bottom:12px">
        <button type="button" class="chip${STATE.tab !== 'bus' ? ' on' : ''}" data-sgt-tab="mrt" style="min-height:36px">🚇 MRT</button>
        <button type="button" class="chip${STATE.tab === 'bus' ? ' on' : ''}" data-sgt-tab="bus" style="min-height:36px">🚌 Bus</button>
      </div>

      <div class="card" style="padding:12px;margin-bottom:12px;display:grid;gap:10px">
        <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
          <label style="flex:1 1 155px;display:grid;gap:3px;font-size:12px"><span class="mut">From station</span>
            <select id="mrt-from" style="min-height:38px;border-radius:10px;padding:6px 10px;background:var(--bg);color:var(--ink);border:1px solid var(--line)">${stOpts}</select>
          </label>
          <button type="button" class="chip" id="mrt-swap" title="Swap stations" style="margin-top:16px;min-height:38px;padding:0 12px">⇄</button>
          <label style="flex:1 1 155px;display:grid;gap:3px;font-size:12px"><span class="mut">To station</span>
            <select id="mrt-to" style="min-height:38px;border-radius:10px;padding:6px 10px;background:var(--bg);color:var(--ink);border:1px solid var(--line)">${stOpts}</select>
          </label>
          <label style="flex:1 1 165px;display:grid;gap:3px;font-size:12px"><span class="mut">Quick search</span>
            <input id="mrt-q" type="search" placeholder="Name or code (NS1, TE14)…" value="${esc(STATE.search)}" style="min-height:38px;border-radius:10px;padding:6px 10px;background:var(--bg);color:var(--ink);border:1px solid var(--line)">
          </label>
        </div>
        ${matches.length ? `<div class="row" style="gap:6px;flex-wrap:wrap">${matches.map(m => `<button type="button" class="chip" data-mrt-pick="${m[0]}" style="font-size:12px;min-height:30px;padding:3px 10px">${esc(m[1])} <span class="mut">${m[4].join('/')}</span></button>`).join('')}</div>` : ''}
        <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
          <button type="button" class="chip${!STATE.filterLine ? ' on' : ''}" data-mrt-line="" style="min-height:30px;padding:3px 10px;font-size:12px">All Lines</button>
          ${Object.entries(LINES).map(([k, v]) => `<button type="button" class="chip${STATE.filterLine === k ? ' on' : ''}" data-mrt-line="${k}" style="min-height:30px;padding:3px 9px;font-size:12px;border-color:${v.color}"><span style="display:inline-block;width:8px;height:8px;border-radius:99px;background:${v.color};margin-right:4px"></span>${k}</button>`).join('')}
        </div>
      </div>

      <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
        <div id="mrt-stage" class="card" style="padding:0;overflow:hidden;position:relative;height:min(58dvh,560px);cursor:grab;touch-action:none;user-select:none;background:var(--bg)">
          <svg id="mrt-svg" viewBox="0 0 1400 900" style="width:100%;height:100%;display:block;color:var(--ink)">
            <g id="mrt-vp" transform="translate(${STATE.panX} ${STATE.panY}) scale(${STATE.zoom})">
              ${linesSVG}
              ${stationsSVG}
            </g>
          </svg>
          <div style="position:absolute;top:10px;right:10px;display:flex;gap:5px;padding:4px;border-radius:12px;background:color-mix(in srgb,var(--zone) 88%,var(--bg));border:1px solid var(--line);backdrop-filter:blur(8px)">
            <button type="button" class="chip" id="mrt-zi" title="Zoom in" style="min-height:30px;padding:2px 10px">＋</button>
            <button type="button" class="chip" id="mrt-zo" title="Zoom out" style="min-height:30px;padding:2px 10px">－</button>
            <button type="button" class="chip" id="mrt-zr" title="Reset view" style="min-height:30px;padding:2px 10px;font-size:12px">Reset</button>
          </div>
          ${!selSt ? `<div style="position:absolute;left:10px;bottom:10px;padding:5px 10px;border-radius:999px;background:color-mix(in srgb,var(--zone) 86%,var(--bg));border:1px solid var(--line);font-size:11.5px;color:var(--mut);pointer-events:none">Tap any station for train timings · Drag or pinch to zoom</div>` : ''}
        </div>

        ${selSt ? `<section class="card" style="padding:14px">
          <div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <h3 style="margin:0;font-size:17px">${esc(selSt.name)}</h3>
              <span class="chip" style="min-height:24px;padding:2px 8px;font-size:11.5px;pointer-events:none">${selSt.codes.join(' · ')}</span>
            </div>
            <div class="row" style="gap:6px;flex-wrap:wrap">
              <button type="button" class="btn alt" id="mrt-set-from" style="min-height:32px;padding:4px 12px;font-size:12.5px">Set as Start</button>
              <button type="button" class="btn" id="mrt-set-to" style="min-height:32px;padding:4px 12px;font-size:12.5px">Set as Destination</button>
              <button type="button" class="btn alt" id="mrt-clr-sel" style="min-height:32px;padding:4px 10px;font-size:12.5px" title="Close">✕</button>
            </div>
          </div>
          ${stationTimingsHTML(selSt)}
        </section>` : ''}

        ${route ? `<section class="card" style="padding:14px">
          <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px">
            <div><b style="font-size:15px">${esc(ST_MAP.get(STATE.from).name)} → ${esc(ST_MAP.get(STATE.to).name)}</b>
            <div class="mut" style="font-size:12.5px">~${route.minutes} min · ${route.stops} stop${route.stops === 1 ? '' : 's'} · ${route.transfers} transfer${route.transfers === 1 ? '' : 's'}</div></div>
            <button type="button" class="chip" id="mrt-clear-route" style="min-height:30px;padding:3px 10px;font-size:12px">Clear route</button>
          </div>
          <div style="display:grid;gap:8px">
            ${route.legs.map((leg, idx) => {
              const ln = LINES[leg.line], sch = lineSchedule(leg.line, sgt);
              const first = ST_MAP.get(leg.stations[0]), last = ST_MAP.get(leg.stations[leg.stations.length - 1]);
              return `<div style="padding:10px 12px;border-radius:12px;border:1px solid var(--line);border-left:4px solid ${ln.color};background:var(--bg)">
                <div class="row" style="justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap">
                  <b><span style="color:${ln.color}">${leg.line}</span> · ${esc(first.name)} → ${esc(last.name)}</b>
                  <span style="font-size:12px;font-weight:700;color:${!sch.operating ? '#ef4444' : sch.nearLast ? '#fbbf24' : '#22c55e'}">${sch.operating ? `Next train ~${sch.nextIn} min` : 'Service ended'}</span>
                </div>
                <div class="mut" style="font-size:11.5px;margin-top:3px">First: <b>~${sch.firstStr}</b> · Last: <b style="color:${sch.nearLast || !sch.operating ? '#f87171' : 'var(--ink)'}">~${sch.lastStr}</b> (${sch.dayLabel}) · ${leg.stations.length - 1} stop${leg.stations.length - 1 === 1 ? '' : 's'}</div>
                <div class="mut" style="font-size:12px;margin-top:4px">${leg.stations.map(id => esc(ST_MAP.get(id).name)).join(' → ')}</div>
                ${idx < route.legs.length - 1 ? `<div style="font-size:12px;margin-top:5px;color:var(--co)">↻ Transfer at <b>${esc(last.name)}</b> to ${route.legs[idx + 1].line}</div>` : ''}
              </div>`;
            }).join('')}
          </div>
          <p class="mut" style="font-size:11px;margin:10px 0 0">Timings are offline estimates based on standard LTA operating hours &amp; headways (actual first/last train may vary ±5 min by station direction).</p>
        </section>` : ''}
      </div>
    </div>`;

    const fromSel = root.querySelector('#mrt-from');
    const toSel = root.querySelector('#mrt-to');
    root.querySelectorAll('[data-sgt-tab]').forEach(b => b.addEventListener('click', () => { STATE.tab = b.dataset.sgtTab; mrtPage(); }));
    if (fromSel) { fromSel.value = STATE.from || ''; fromSel.onchange = () => { STATE.from = fromSel.value; mrtPage(); }; }
    if (toSel) { toSel.value = STATE.to || ''; toSel.onchange = () => { STATE.to = toSel.value; mrtPage(); }; }
    root.querySelector('#mrt-fmt-toggle')?.addEventListener('click', () => {
      use12h = !use12h;
      try { localStorage.setItem('amlq-mrt-12h', use12h ? '1' : '0'); } catch {}
      mrtPage();
    });
    root.querySelector('#mrt-swap')?.addEventListener('click', () => { [STATE.from, STATE.to] = [STATE.to, STATE.from]; mrtPage(); });
    root.querySelector('#mrt-clear-route')?.addEventListener('click', () => { STATE.from = ''; STATE.to = ''; mrtPage(); });
    root.querySelector('#mrt-lbls')?.addEventListener('click', () => { STATE.showAllLabels = !STATE.showAllLabels; mrtPage(); });

    const qIn = root.querySelector('#mrt-q');
    qIn?.addEventListener('input', () => { STATE.search = qIn.value; mrtPage(); const el = document.getElementById('mrt-q'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });

    root.querySelectorAll('[data-mrt-pick]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.mrtPick; STATE.selected = id; STATE.search = '';
      const st = ST_MAP.get(id);
      if (st) { STATE.zoom = 1.75; STATE.panX = 700 - st.x * STATE.zoom; STATE.panY = 450 - st.y * STATE.zoom; }
      mrtPage();
    }));

    root.querySelectorAll('[data-mrt-line]').forEach(b => b.addEventListener('click', () => {
      STATE.filterLine = b.dataset.mrtLine; mrtPage();
    }));

    root.querySelectorAll('.mrt-st').forEach(g => g.addEventListener('click', e => {
      e.stopPropagation(); STATE.selected = g.dataset.st; mrtPage();
    }));

    root.querySelector('#mrt-set-from')?.addEventListener('click', () => { STATE.from = STATE.selected; STATE.selected = null; mrtPage(); });
    root.querySelector('#mrt-set-to')?.addEventListener('click', () => { STATE.to = STATE.selected; STATE.selected = null; mrtPage(); });
    root.querySelector('#mrt-clr-sel')?.addEventListener('click', () => { STATE.selected = null; mrtPage(); });

    const vp = root.querySelector('#mrt-vp');
    const applyTransform = () => { if (vp) vp.setAttribute('transform', `translate(${STATE.panX} ${STATE.panY}) scale(${STATE.zoom})`); };
    root.querySelector('#mrt-zi')?.addEventListener('click', () => { STATE.zoom = Math.min(3.5, STATE.zoom * 1.25); mrtPage(); });
    root.querySelector('#mrt-zo')?.addEventListener('click', () => { STATE.zoom = Math.max(0.65, STATE.zoom / 1.25); mrtPage(); });
    root.querySelector('#mrt-zr')?.addEventListener('click', () => { STATE.zoom = 1; STATE.panX = 0; STATE.panY = 0; mrtPage(); });

    const stage = root.querySelector('#mrt-stage');
    if (stage) {
      let drag = null, pinch = null;
      const pts = new Map();
      stage.addEventListener('pointerdown', e => {
        if (e.target.closest('button,.mrt-st')) return;
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pts.size === 1) {
          drag = { x: e.clientX, y: e.clientY, px: STATE.panX, py: STATE.panY };
          stage.style.cursor = 'grabbing';
        } else if (pts.size === 2) {
          drag = null;
          const [a, b] = [...pts.values()];
          pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: STATE.zoom };
        }
        try { stage.setPointerCapture(e.pointerId); } catch {}
      });
      stage.addEventListener('pointermove', e => {
        if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch && pts.size === 2) {
          const [a, b] = [...pts.values()];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          STATE.zoom = Math.min(3.5, Math.max(0.65, pinch.zoom * (d / Math.max(10, pinch.dist))));
          applyTransform();
          return;
        }
        if (!drag) return;
        const rect = stage.getBoundingClientRect();
        const scaleX = 1400 / Math.max(1, rect.width);
        const scaleY = 900 / Math.max(1, rect.height);
        STATE.panX = drag.px + (e.clientX - drag.x) * scaleX;
        STATE.panY = drag.py + (e.clientY - drag.y) * scaleY;
        applyTransform();
      });
      const endDrag = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (pts.size === 0) { drag = null; stage.style.cursor = 'grab'; } };
      stage.addEventListener('pointerup', endDrag);
      stage.addEventListener('pointercancel', endDrag);
      stage.addEventListener('wheel', e => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.15 : 0.87;
        STATE.zoom = Math.min(3.5, Math.max(0.65, STATE.zoom * factor));
        applyTransform();
      }, { passive: false });
    }
  };
})();
