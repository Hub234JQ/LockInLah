/* LockInLah - Classic MRT map: the default drawing in Direction Map > MRT Map. frontend/js/sg-mrt.js draws the page around it. */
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
    zoom: 0, panX: 0, panY: 0, search: '', showAllLabels: true,
  };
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

  let host = null;
  const small = () => host.clientWidth < 700;
  const centre = (x, y) => { STATE.panX = 700 - x * STATE.zoom; STATE.panY = 450 - y * STATE.zoom; };
  const resetView = () => { STATE.zoom = small() ? 2.4 : 1; centre(700, 450); };
  window.mrtClassic = function mrtClassic(box) {
    if (box) host = box;
    const root = host;
    if (!root?.isConnected) return;
    if (!STATE.zoom) resetView();
    const line = root.querySelector('.mc-lines')?.scrollLeft || 0;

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
      stationsSVG += `<g class="mrt-st" data-st="${st.id}" style="cursor:pointer" opacity="${op}"><circle cx="${st.x}" cy="${st.y}" r="15" fill="transparent"/>
        ${(isFrom || isTo) ? `<circle cx="${st.x}" cy="${st.y}" r="18" fill="${stroke}" opacity=".26"/>` : ''}
        <circle cx="${st.x}" cy="${st.y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${isInt || isFrom || isTo ? 3 : 2.2}"/>
        ${showLabel ? `<text x="${st.x + lc.dx}" y="${st.y + lc.dy}" text-anchor="${lc.anc}" font-size="${fSize}" font-weight="${isInt || isFrom || isTo ? 700 : 500}" fill="currentColor" style="pointer-events:none;paint-order:stroke;stroke:var(--bg);stroke-width:4.5px;stroke-linejoin:round">${esc(st.name)}</text>` : ''}
      </g>`;
    }

    const sgt = getSGT();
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

    root.innerHTML = `<div class="mc">
      <div class="mc-pick">
        <select id="mrt-from" aria-label="From station">${stOpts.replace('Choose station…', 'From station')}</select>
        <button type="button" class="mc-b" id="mrt-swap" aria-label="Swap stations">⇄</button>
        <select id="mrt-to" aria-label="To station">${stOpts.replace('Choose station…', 'To station')}</select>
        <input id="mrt-q" type="search" aria-label="Find a station" placeholder="Find a station" value="${esc(STATE.search)}">
      </div>
        ${matches.length ? `<div class="row" style="gap:6px;flex-wrap:wrap">${matches.map(m => `<button type="button" class="chip" data-mrt-pick="${m[0]}" style="font-size:12px;min-height:30px;padding:3px 10px">${esc(m[1])} <span class="mut">${m[4].join('/')}</span></button>`).join('')}</div>` : ''}
        <div class="mc-lines">
          <button type="button" class="chip${!STATE.filterLine ? ' on' : ''}" data-mrt-line="" style="min-height:30px;padding:3px 10px;font-size:12px">All Lines</button>
          ${Object.entries(LINES).map(([k, v]) => `<button type="button" class="chip${STATE.filterLine === k ? ' on' : ''}" data-mrt-line="${k}" style="min-height:30px;padding:3px 9px;font-size:12px;border-color:${v.color}"><span style="display:inline-block;width:8px;height:8px;border-radius:99px;background:${v.color};margin-right:4px"></span>${k}</button>`).join('')}
        </div>
      <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
        <div id="mrt-stage" class="mc-stage">
          <svg id="mrt-svg" viewBox="0 0 1400 900" style="width:100%;height:100%;display:block;color:var(--ink)">
            <g id="mrt-vp" transform="translate(${STATE.panX} ${STATE.panY}) scale(${STATE.zoom})">
              ${linesSVG}
              ${stationsSVG}
            </g>
          </svg>
          <div class="dm-fl t">
            <button type="button" id="mrt-zi" aria-label="Zoom in">＋</button>
            <button type="button" id="mrt-zo" aria-label="Zoom out">－</button>
            <button type="button" id="mrt-zr" aria-label="Show whole map" title="Show whole map">⤢</button>
          </div>
        </div>

        ${selSt ? `<section class="card mc-st" style="padding:14px">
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
        <div class="mc-foot"><span>${!bannerSch.operating ? 'Service ended · first train about ' + bannerSch.firstStr : bannerSch.nearLast ? 'Last train in about ' + bannerSch.minsToLast + ' min' : 'Trains running, about every ' + (bannerSch.isPeak ? 3 : bannerSch.headway) + ' min'}</span><button type="button" class="mc-b" id="mrt-fmt-toggle" aria-label="Switch between 12-hour and 24-hour clock">${use12h ? '12h' : '24h'}</button></div>
      </div>
    </div>`;
    root.querySelector('.mc-lines').scrollLeft = line;

    const fromSel = root.querySelector('#mrt-from');
    const toSel = root.querySelector('#mrt-to');
    if (fromSel) { fromSel.value = STATE.from || ''; fromSel.onchange = () => { STATE.from = fromSel.value; mrtClassic(); }; }
    if (toSel) { toSel.value = STATE.to || ''; toSel.onchange = () => { STATE.to = toSel.value; mrtClassic(); }; }
    root.querySelector('#mrt-fmt-toggle')?.addEventListener('click', () => {
      use12h = !use12h;
      try { localStorage.setItem('amlq-mrt-12h', use12h ? '1' : '0'); } catch {}
      mrtClassic();
    });
    root.querySelector('#mrt-swap')?.addEventListener('click', () => { [STATE.from, STATE.to] = [STATE.to, STATE.from]; mrtClassic(); });
    root.querySelector('#mrt-clear-route')?.addEventListener('click', () => { STATE.from = ''; STATE.to = ''; mrtClassic(); });

    const qIn = root.querySelector('#mrt-q');
    qIn?.addEventListener('input', () => { STATE.search = qIn.value; mrtClassic(); const el = document.getElementById('mrt-q'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });

    root.querySelectorAll('[data-mrt-pick]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.mrtPick; STATE.selected = id; STATE.search = '';
      const st = ST_MAP.get(id);
      if (st) { STATE.zoom = Math.max(STATE.zoom, small() ? 3 : 1.75); centre(st.x, st.y); }
      mrtClassic();
    }));

    root.querySelectorAll('[data-mrt-line]').forEach(b => b.addEventListener('click', () => {
      STATE.filterLine = b.dataset.mrtLine; mrtClassic();
    }));


    root.querySelector('#mrt-set-from')?.addEventListener('click', () => { STATE.from = STATE.selected; STATE.selected = null; mrtClassic(); });
    root.querySelector('#mrt-set-to')?.addEventListener('click', () => { STATE.to = STATE.selected; STATE.selected = null; mrtClassic(); });
    root.querySelector('#mrt-clr-sel')?.addEventListener('click', () => { STATE.selected = null; mrtClassic(); });

    const vp = root.querySelector('#mrt-vp'), svg = root.querySelector('#mrt-svg');
    const unit = () => Math.max(1400 / svg.clientWidth, 900 / svg.clientHeight);
    /* zoom around a point on the screen, or the middle of the map */
    const zoomBy = (f, px, py) => {
      const r = svg.getBoundingClientRect(), k = unit(), x = px == null ? 700 : 700 + (px - r.left - r.width / 2) * k, y = py == null ? 450 : 450 + (py - r.top - r.height / 2) * k;
      const z = Math.min(8, Math.max(0.8, STATE.zoom * f));
      STATE.panX = x - (x - STATE.panX) * z / STATE.zoom; STATE.panY = y - (y - STATE.panY) * z / STATE.zoom; STATE.zoom = z;
    };
    const applyTransform = () => { if (vp) vp.setAttribute('transform', `translate(${STATE.panX} ${STATE.panY}) scale(${STATE.zoom})`); };
    root.querySelector('#mrt-zi')?.addEventListener('click', () => { zoomBy(1.3); applyTransform(); });
    root.querySelector('#mrt-zo')?.addEventListener('click', () => { zoomBy(1 / 1.3); applyTransform(); });
    root.querySelector('#mrt-zr')?.addEventListener('click', () => { STATE.zoom = 1; centre(700, 450); applyTransform(); });

    const pts = new Map(); let moved = 0, last = null;
    const mid = () => { const a = [...pts.values()]; return { x: a.reduce((s, p) => s + p.x, 0) / a.length, y: a.reduce((s, p) => s + p.y, 0) / a.length, d: a.length > 1 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0 }; };
    svg.addEventListener('pointerdown', e => { if (!pts.size) moved = 0; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); last = mid(); });
    svg.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const m = mid(), k = unit();
      moved += Math.abs(m.x - last.x) + Math.abs(m.y - last.y);
      if (moved > 6 && !svg.hasPointerCapture(e.pointerId)) { try { svg.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } }
      STATE.panX += (m.x - last.x) * k; STATE.panY += (m.y - last.y) * k;
      if (m.d && last.d) { moved += 9; zoomBy(m.d / last.d, m.x, m.y); }
      last = m; applyTransform();
    });
    const up = e => { pts.delete(e.pointerId); last = pts.size ? mid() : null; };
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    svg.addEventListener('pointerleave', e => { if (!svg.hasPointerCapture(e.pointerId)) up(e); });
    svg.addEventListener('wheel', e => { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); applyTransform(); }, { passive: false });
    svg.addEventListener('click', e => { if (moved > 6) return; const g = e.target.closest('.mrt-st'); if (g) { STATE.selected = g.dataset.st; mrtClassic(); if (small()) root.querySelector('.mc-st')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } });
  };
  /* the whole map as a picture, in the colours on screen */
  window.mrtClassicSVG = () => {
    const css = getComputedStyle(document.body), ink = css.color, svg = host.querySelector('#mrt-svg').cloneNode(true);
    const probe = document.createElement('i'); probe.style.color = 'var(--bg)'; host.append(probe); const bg = getComputedStyle(probe).color; probe.remove();
    svg.querySelector('#mrt-vp').removeAttribute('transform');
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); svg.setAttribute('width', 2800); svg.setAttribute('height', 1800); svg.setAttribute('font-family', 'Inter,Arial,sans-serif'); svg.removeAttribute('style');
    return svg.outerHTML.replace(/(<svg[^>]*>)/, `$1<rect width="1400" height="900" fill="${bg}"/>`).replaceAll('var(--bg)', bg).replaceAll('currentColor', ink);
  };
})();
