/* LockInLah — Singapore MRT Interactive Map & Route Finder (100% Offline) */
(function(){
  const LINES = {
    NSL: { name: 'North-South Line', color: '#d42e12', short: 'NS' },
    EWL: { name: 'East-West Line', color: '#009645', short: 'EW' },
    NEL: { name: 'North-East Line', color: '#9900aa', short: 'NE' },
    CCL: { name: 'Circle Line', color: '#fa9e0d', short: 'CC' },
    DTL: { name: 'Downtown Line', color: '#005ec4', short: 'DT' },
    TEL: { name: 'Thomson-East Coast', color: '#9d5b25', short: 'TE' }
  };

  /* Schematic coordinates [id, name, x, y, codes] */
  const STATIONS = [
    // Shared / Interchanges & Key Hubs
    ['je','Jurong East',190,415,['NS1','EW24']],
    ['wl','Woodlands',430,115,['NS9','TE2']],
    ['bs','Bishan',545,305,['NS17','CC15']],
    ['nw','Newton',510,435,['NS21','DT11']],
    ['oc','Orchard',485,485,['NS22','TE14']],
    ['dg','Dhoby Ghaut',555,515,['NS24','NE6','CC1']],
    ['ch','City Hall',585,555,['NS25','EW13']],
    ['rp','Raffles Place',585,595,['NS26','EW14']],
    ['mb','Marina Bay',615,645,['NS27','CE2','TE20']],
    ['bv','Buona Vista',335,515,['EW21','CC22']],
    ['op','Outram Park',485,605,['EW16','NE3','TE17']],
    ['bg','Bugis',635,515,['EW12','DT14']],
    ['pl','Paya Lebar',770,455,['EW8','CC9']],
    ['tp','Tampines',945,380,['EW2','DT32']],
    ['tm','Tanah Merah',925,455,['EW4','CG']],
    ['ex','Expo',980,490,['CG1','DT35']],
    ['hf','HarbourFront',430,685,['NE1','CC29']],
    ['ct','Chinatown',535,575,['NE4','DT19']],
    ['li','Little India',565,455,['NE7','DT12']],
    ['sr','Serangoon',675,305,['NE12','CC13']],
    ['pr','Promenade',665,555,['CC4','DT15']],
    ['bf','Bayfront',665,610,['CE1','DT16']],
    ['mp','MacPherson',740,400,['CC10','DT26']],
    ['cd','Caldecott',495,335,['CC17','TE9']],
    ['bgd','Botanic Gardens',430,415,['CC19','DT9']],
    ['st','Stevens',465,435,['DT10','TE11']],

    // NSL
    ['bb','Bukit Batok',215,365,['NS2']],
    ['bgk','Bukit Gombak',235,320,['NS3']],
    ['cck','Choa Chu Kang',255,260,['NS4']],
    ['yt','Yew Tee',275,215,['NS5']],
    ['kr','Kranji',315,160,['NS7']],
    ['ms','Marsiling',370,125,['NS8']],
    ['ad','Admiralty',485,115,['NS10']],
    ['sb','Sembawang',535,125,['NS11']],
    ['cb','Canberra',570,150,['NS12']],
    ['ys','Yishun',590,185,['NS13']],
    ['kh','Khatib',590,225,['NS14']],
    ['yck','Yio Chu Kang',580,260,['NS15']],
    ['amk','Ang Mo Kio',565,282,['NS16']],
    ['bd','Braddell',545,340,['NS18']],
    ['tpy','Toa Payoh',545,375,['NS19']],
    ['nv','Novena',530,408,['NS20']],
    ['sm','Somerset',518,500,['NS23']],
    ['msp','Marina South Pier',640,685,['NS28']],

    // EWL
    ['tl','Tuas Link',55,415,['EW33']],
    ['bl','Boon Lay',95,415,['EW27']],
    ['ls','Lakeside',128,415,['EW26']],
    ['cg','Chinese Garden',158,415,['EW25']],
    ['cl','Clementi',240,455,['EW23']],
    ['dv','Dover',288,485,['EW22']],
    ['cw','Commonwealth',372,538,['EW20']],
    ['qt','Queenstown',405,560,['EW19']],
    ['rh','Redhill',435,580,['EW18']],
    ['tb','Tiong Bahru',460,595,['EW17']],
    ['tpg','Tanjong Pagar',540,620,['EW15']],
    ['lv','Lavender',675,495,['EW11']],
    ['kl','Kallang',705,480,['EW10']],
    ['aj','Aljunied',738,468,['EW9']],
    ['eu','Eunos',810,455,['EW7']],
    ['km','Kembangan',848,455,['EW6']],
    ['bdk','Bedok',886,455,['EW5']],
    ['smi','Simei',945,418,['EW3']],
    ['psr','Pasir Ris',985,335,['EW1']],
    ['ca','Changi Airport',1035,490,['CG2']],

    // NEL
    ['cq','Clarke Quay',545,545,['NE5']],
    ['fp','Farrer Park',590,425,['NE8']],
    ['bk','Boon Keng',615,392,['NE9']],
    ['pp','Potong Pasir',638,362,['NE10']],
    ['wlh','Woodleigh',656,334,['NE11']],
    ['kv','Kovan',715,275,['NE13']],
    ['hg','Hougang',750,245,['NE14']],
    ['bgk2','Buangkok',782,215,['NE15']],
    ['sk','Sengkang',815,185,['NE16']],
    ['pg','Punggol',850,152,['NE17']],
    ['pgc','Punggol Coast',885,120,['NE18']],

    // CCL
    ['bbh','Bras Basah',595,522,['CC2']],
    ['esp','Esplanade',625,542,['CC3']],
    ['nh','Nicoll Highway',700,535,['CC5']],
    ['sd','Stadium',730,520,['CC6']],
    ['mbn','Mountbatten',755,500,['CC7']],
    ['dk','Dakota',770,480,['CC8']],
    ['ts','Tai Seng',720,368,['CC11']],
    ['bt','Bartley',698,336,['CC12']],
    ['lc','Lorong Chuan',612,305,['CC14']],
    ['mm','Marymount',520,318,['CC16']],
    ['fr','Farrer Road',392,450,['CC20']],
    ['hv','Holland Village',362,482,['CC21']],
    ['on','one-north',315,552,['CC23']],
    ['krg','Kent Ridge',315,585,['CC24']],
    ['hpv','Haw Par Villa',328,618,['CC25']],
    ['ppj','Pasir Panjang',352,645,['CC26']],
    ['lp','Labrador Park',378,665,['CC27']],
    ['tbl','Telok Blangah',404,678,['CC28']],

    // DTL
    ['bp','Bukit Panjang',305,270,['DT1']],
    ['cs','Cashew',315,302,['DT2']],
    ['hlv','Hillview',325,332,['DT3']],
    ['bw','Beauty World',345,365,['DT5']],
    ['kap','King Albert Park',368,388,['DT6']],
    ['sa','Sixth Avenue',390,400,['DT7']],
    ['tkk','Tan Kah Kee',410,408,['DT8']],
    ['rc','Rochor',600,488,['DT13']],
    ['dt','Downtown',625,620,['DT17']],
    ['ta','Telok Ayer',575,605,['DT18']],
    ['fc','Fort Canning',515,540,['DT20']],
    ['bc','Bencoolen',595,498,['DT21']],
    ['jb','Jalan Besar',625,470,['DT22']],
    ['bm','Bendemeer',660,445,['DT23']],
    ['gb','Geylang Bahru',690,425,['DT24']],
    ['mt','Mattar',716,412,['DT25']],
    ['ub','Ubi',778,395,['DT27']],
    ['kb','Kaki Bukit',814,390,['DT28']],
    ['bn','Bedok North',848,386,['DT29']],
    ['br','Bedok Reservoir',882,384,['DT30']],
    ['tw','Tampines West',914,382,['DT31']],
    ['te','Tampines East',980,408,['DT33']],
    ['uc','Upper Changi',980,450,['DT34']],

    // TEL
    ['wn','Woodlands North',410,82,['TE1']],
    ['ws','Woodlands South',455,148,['TE3']],
    ['sl','Springleaf',490,185,['TE4']],
    ['lt','Lentor',505,215,['TE5']],
    ['mf','Mayflower',510,248,['TE6']],
    ['bh','Bright Hill',508,278,['TE7']],
    ['ut','Upper Thomson',502,306,['TE8']],
    ['np','Napier',442,462,['TE12']],
    ['ob','Orchard Boulevard',462,476,['TE13']],
    ['gw','Great World',475,528,['TE15']],
    ['hvl','Havelock',478,568,['TE16']],
    ['mx','Maxwell',528,610,['TE18']],
    ['sw','Shenton Way',572,642,['TE19']],
    ['gbb','Gardens by the Bay',675,650,['TE22']],
    ['tr','Tanjong Rhu',735,620,['TE23']],
    ['kp','Katong Park',778,592,['TE24']],
    ['tk','Tanjong Katong',818,568,['TE25']],
    ['mpd','Marine Parade',858,548,['TE26']],
    ['mtr','Marine Terrace',898,530,['TE27']],
    ['sg','Siglap',938,518,['TE28']],
    ['bys','Bayshore',978,522,['TE29']]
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

  const ST_MAP = new Map(STATIONS.map(s => [s[0], { id: s[0], name: s[1], x: s[2], y: s[3], codes: s[4], lines: [] }]));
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
    const startKey = fromId + ':';
    dist.set(startKey, 0);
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
      if (last && last.line === st.line) { last.stations.push(st.to); }
      else { legs.push({ line: st.line, stations: [st.from, st.to] }); }
    }
    return { steps, legs, minutes: bestCost, stops: steps.length, transfers: Math.max(0, legs.length - 1) };
  }

  const STATE = {
    from: 'je', to: 'mb', selected: null, filterLine: '',
    zoom: 1, panX: 0, panY: 0, search: ''
  };

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  window.mrtPage = function mrtPage() {
    if (typeof VIEW !== 'undefined') window.VIEW = 'mrt';
    const root = document.getElementById('app');
    if (!root) return;

    const route = findRoute(STATE.from, STATE.to);
    const routeNodes = new Set();
    const routeEdges = new Set();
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
          const op = route ? (onRoute ? 1 : 0.16) : (dim ? 0.15 : 0.92);
          const sw = onRoute ? 7.5 : 5;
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
      const op = route ? (onRoute ? 1 : 0.22) : (lineMatch ? 1 : 0.18);
      const r = (isFrom || isTo) ? 8.5 : isInt ? 6.5 : 4.5;
      const stroke = isFrom ? '#22c55e' : isTo ? '#ef4444' : isInt ? '#ffffff' : LINES[st.lines[0]].color;
      const fill = (isFrom || isTo) ? stroke : isInt ? '#18181b' : '#ffffff';
      const showLabel = isInt || isFrom || isTo || onRoute || STATE.zoom >= 1.45 || (STATE.filterLine && lineMatch);
      stationsSVG += `<g class="mrt-st" data-st="${st.id}" style="cursor:pointer" opacity="${op}">
        ${(isFrom || isTo) ? `<circle cx="${st.x}" cy="${st.y}" r="14" fill="${stroke}" opacity=".25"/>` : ''}
        <circle cx="${st.x}" cy="${st.y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${isInt || isFrom || isTo ? 2.6 : 2}"/>
        ${showLabel ? `<text x="${st.x + 9}" y="${st.y + 3}" font-size="${isInt || isFrom || isTo ? 10.5 : 9}" font-weight="${isInt || isFrom || isTo ? 700 : 500}" fill="currentColor" style="pointer-events:none;paint-order:stroke;stroke:var(--bg);stroke-width:3px;stroke-linejoin:round">${esc(st.name)}</text>` : ''}
      </g>`;
    }

    const stOpts = [...ST_MAP.values()].sort((a, b) => a.name.localeCompare(b.name))
      .map(s => `<option value="${s.id}">${esc(s.name)} (${s.codes.join('/')})</option>`).join('');

    root.innerHTML = `<div class="gm-page" style="max-width:1120px;margin:0 auto">
      <header class="dashboard-head gm-head">
        <div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap">
          <button type="button" class="backbtn" data-a="games" title="Back to Games" aria-label="Back to Games">${typeof ic === 'function' ? ic('chevl') : '←'}</button>
          <div><h2 style="margin:0">Singapore MRT Map</h2><p class="mut" style="margin:0;font-size:12.5px">Offline interactive map · 6 lines · Shortest route &amp; transfer finder</p></div>
        </div>
      </header>

      <div class="card" style="padding:12px;margin-bottom:12px;display:grid;gap:10px">
        <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
          <label style="flex:1 1 180px;display:grid;gap:3px;font-size:12px"><span class="mut">From station</span>
            <select id="mrt-from" style="min-height:38px;border-radius:10px;padding:6px 10px;background:var(--bg);color:var(--ink);border:1px solid var(--line)">${stOpts}</select>
          </label>
          <button type="button" class="chip" id="mrt-swap" title="Swap stations" style="margin-top:16px;min-height:38px;padding:0 12px">⇄</button>
          <label style="flex:1 1 180px;display:grid;gap:3px;font-size:12px"><span class="mut">To station</span>
            <select id="mrt-to" style="min-height:38px;border-radius:10px;padding:6px 10px;background:var(--bg);color:var(--ink);border:1px solid var(--line)">${stOpts}</select>
          </label>
          <label style="flex:1 1 180px;display:grid;gap:3px;font-size:12px"><span class="mut">Quick search</span>
            <input id="mrt-q" type="search" placeholder="Search name or code (e.g. NS1)…" value="${esc(STATE.search)}" style="min-height:38px;border-radius:10px;padding:6px 10px;background:var(--bg);color:var(--ink);border:1px solid var(--line)">
          </label>
        </div>
        ${matches.length ? `<div class="row" style="gap:6px;flex-wrap:wrap">${matches.map(m => `<button type="button" class="chip" data-mrt-pick="${m[0]}" style="font-size:12px;min-height:30px;padding:3px 10px">${esc(m[1])} <span class="mut">${m[4].join('/')}</span></button>`).join('')}</div>` : ''}
        <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
          <button type="button" class="chip${!STATE.filterLine ? ' on' : ''}" data-mrt-line="" style="min-height:30px;padding:3px 10px;font-size:12px">All lines</button>
          ${Object.entries(LINES).map(([k, v]) => `<button type="button" class="chip${STATE.filterLine === k ? ' on' : ''}" data-mrt-line="${k}" style="min-height:30px;padding:3px 10px;font-size:12px;border-color:${v.color}"><span style="display:inline-block;width:8px;height:8px;border-radius:99px;background:${v.color};margin-right:5px"></span>${k}</button>`).join('')}
          <div class="row" style="margin-left:auto;gap:4px">
            <button type="button" class="chip" id="mrt-zi" title="Zoom in" style="min-height:30px;padding:2px 10px">＋</button>
            <button type="button" class="chip" id="mrt-zo" title="Zoom out" style="min-height:30px;padding:2px 10px">－</button>
            <button type="button" class="chip" id="mrt-zr" title="Reset view" style="min-height:30px;padding:2px 10px">Reset</button>
          </div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
        <div id="mrt-stage" class="card" style="padding:0;overflow:hidden;position:relative;height:min(62dvh,540px);cursor:grab;touch-action:none;user-select:none;background:var(--bg)">
          <svg id="mrt-svg" viewBox="0 0 1100 740" style="width:100%;height:100%;display:block;color:var(--ink)">
            <g id="mrt-vp" transform="translate(${STATE.panX} ${STATE.panY}) scale(${STATE.zoom})">
              ${linesSVG}
              ${stationsSVG}
            </g>
          </svg>
          ${selSt ? `<div style="position:absolute;left:12px;bottom:12px;right:12px;max-width:360px;padding:10px 12px;border-radius:12px;background:color-mix(in srgb,var(--zone) 94%,var(--bg));border:1px solid var(--line);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <div><b>${esc(selSt.name)}</b> <span class="mut" style="font-size:12px">${selSt.codes.join(' · ')}</span></div>
            <div class="row" style="gap:6px">
              <button type="button" class="chip" id="mrt-set-from" style="min-height:28px;padding:2px 9px;font-size:12px">Set From</button>
              <button type="button" class="chip" id="mrt-set-to" style="min-height:28px;padding:2px 9px;font-size:12px">Set To</button>
              <button type="button" class="chip" id="mrt-clr-sel" style="min-height:28px;padding:2px 8px;font-size:12px">✕</button>
            </div>
          </div>` : ''}
        </div>

        ${route ? `<section class="card" style="padding:14px">
          <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px">
            <div><b style="font-size:15px">${esc(ST_MAP.get(STATE.from).name)} → ${esc(ST_MAP.get(STATE.to).name)}</b>
            <div class="mut" style="font-size:12.5px">~${route.minutes} min · ${route.stops} stop${route.stops === 1 ? '' : 's'} · ${route.transfers} transfer${route.transfers === 1 ? '' : 's'}</div></div>
            <button type="button" class="chip" id="mrt-clear-route" style="min-height:30px;padding:3px 10px;font-size:12px">Clear route</button>
          </div>
          <div style="display:grid;gap:8px">
            ${route.legs.map((leg, idx) => {
              const ln = LINES[leg.line];
              const first = ST_MAP.get(leg.stations[0]), last = ST_MAP.get(leg.stations[leg.stations.length - 1]);
              return `<div style="padding:10px 12px;border-radius:12px;border:1px solid var(--line);border-left:4px solid ${ln.color};background:var(--bg)">
                <div class="row" style="justify-content:space-between;gap:8px;align-items:center">
                  <b><span style="color:${ln.color}">${leg.line}</span> · ${esc(first.name)} → ${esc(last.name)}</b>
                  <span class="mut" style="font-size:12px">${leg.stations.length - 1} stop${leg.stations.length - 1 === 1 ? '' : 's'}</span>
                </div>
                <div class="mut" style="font-size:12px;margin-top:4px">${leg.stations.map(id => esc(ST_MAP.get(id).name)).join(' → ')}</div>
                ${idx < route.legs.length - 1 ? `<div style="font-size:12px;margin-top:5px;color:var(--co)">↻ Transfer at <b>${esc(last.name)}</b> to ${route.legs[idx + 1].line}</div>` : ''}
              </div>`;
            }).join('')}
          </div>
        </section>` : ''}
      </div>
    </div>`;

    const fromSel = root.querySelector('#mrt-from');
    const toSel = root.querySelector('#mrt-to');
    if (fromSel) { fromSel.value = STATE.from || ''; fromSel.onchange = () => { STATE.from = fromSel.value; mrtPage(); }; }
    if (toSel) { toSel.value = STATE.to || ''; toSel.onchange = () => { STATE.to = toSel.value; mrtPage(); }; }
    root.querySelector('#mrt-swap')?.addEventListener('click', () => { [STATE.from, STATE.to] = [STATE.to, STATE.from]; mrtPage(); });
    root.querySelector('#mrt-clear-route')?.addEventListener('click', () => { STATE.from = ''; STATE.to = ''; mrtPage(); });

    const qIn = root.querySelector('#mrt-q');
    qIn?.addEventListener('input', () => { STATE.search = qIn.value; mrtPage(); const el = document.getElementById('mrt-q'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });

    root.querySelectorAll('[data-mrt-pick]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.mrtPick; STATE.selected = id; STATE.search = '';
      const st = ST_MAP.get(id);
      if (st) { STATE.zoom = 1.65; STATE.panX = 550 - st.x * STATE.zoom; STATE.panY = 370 - st.y * STATE.zoom; }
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
    root.querySelector('#mrt-zi')?.addEventListener('click', () => { STATE.zoom = Math.min(3, STATE.zoom * 1.25); mrtPage(); });
    root.querySelector('#mrt-zo')?.addEventListener('click', () => { STATE.zoom = Math.max(0.7, STATE.zoom / 1.25); mrtPage(); });
    root.querySelector('#mrt-zr')?.addEventListener('click', () => { STATE.zoom = 1; STATE.panX = 0; STATE.panY = 0; mrtPage(); });

    const stage = root.querySelector('#mrt-stage');
    if (stage) {
      let drag = null;
      stage.addEventListener('pointerdown', e => {
        if (e.target.closest('button,.mrt-st')) return;
        drag = { x: e.clientX, y: e.clientY, px: STATE.panX, py: STATE.panY };
        stage.style.cursor = 'grabbing';
        try { stage.setPointerCapture(e.pointerId); } catch {}
      });
      stage.addEventListener('pointermove', e => {
        if (!drag) return;
        const rect = stage.getBoundingClientRect();
        const scaleX = 1100 / Math.max(1, rect.width);
        const scaleY = 740 / Math.max(1, rect.height);
        STATE.panX = drag.px + (e.clientX - drag.x) * scaleX;
        STATE.panY = drag.py + (e.clientY - drag.y) * scaleY;
        applyTransform();
      });
      const endDrag = () => { drag = null; stage.style.cursor = 'grab'; };
      stage.addEventListener('pointerup', endDrag);
      stage.addEventListener('pointercancel', endDrag);
      stage.addEventListener('wheel', e => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.14 : 0.88;
        STATE.zoom = Math.min(3.2, Math.max(0.65, STATE.zoom * factor));
        applyTransform();
      }, { passive: false });
    }
  };
})();
