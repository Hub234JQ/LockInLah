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
    view: 'go', pickFor: '', pq: '', near: null, nearMsg: '', leave: null, leaveOff: -1, step: 0, showAll: new Set(),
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

  const MC2_CSS = ".mc2{display:grid;gap:12px;--mca:#2dd4bf;--mct:color-mix(in srgb,#14b8a6 72%,var(--ink))}.mc2 .mc-stage{height:max(380px,calc(100dvh - 300px))}@media(min-width:980px){.mc2{grid-template-columns:minmax(0,1fr) 380px;align-items:start}.mc2 .mc-panel{max-height:max(380px,calc(100dvh - 300px));overflow:auto}}@media(max-width:979px){.mc2 .mc-stage{height:max(300px,52dvh)}.mc2.mc-picking .mc-stage{display:none}}.mc-panel{border:1px solid var(--line);border-radius:16px;background:var(--card);padding:14px;display:grid;gap:12px;align-content:start;min-width:0}.mc-ph{display:flex;align-items:center;gap:8px;min-height:40px}.mc-ph h3{margin:0;font-size:19px;flex:1;min-width:0}.mc-ib{display:grid;place-items:center;min-width:40px;min-height:40px;border:0;border-radius:12px;background:none;color:var(--ink);cursor:pointer}.mc-ib:hover{background:var(--zone)}.mc-bd{display:inline-block;padding:2px 6px;border-radius:5px;color:#fff;font-size:11px;font-weight:800;line-height:1.3;flex:none}.mc-bds{display:inline-flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}.mc-lab{display:block;font-size:12.5px;color:var(--mut)}.mc-small{font-size:11.5px;margin:0}.mc-field{display:flex;align-items:center;gap:8px;min-height:48px;width:100%;margin:4px 0 10px;padding:6px 12px;border:1px solid var(--line);border-radius:12px;background:var(--zone);color:var(--ink);font:inherit;text-align:left;cursor:pointer;min-width:0}.mc-field b{flex:1;min-width:0}.mc-pen{margin-left:auto;color:var(--mct);display:grid}.mc-go{display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:6px;align-items:center}.mc-chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}.mc-chips .chip{flex:none;min-height:32px;padding:3px 10px;font-size:12px;display:inline-flex;align-items:center;gap:5px}.mc-chips i{width:9px;height:9px;border-radius:50%}.mc-search{position:absolute;left:12px;top:12px;right:64px;max-width:360px;display:flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--mut);font:inherit;cursor:pointer;box-shadow:0 4px 14px #0003}.mc-gofab{position:absolute;right:12px;bottom:12px;display:flex;align-items:center;gap:8px;min-height:48px;padding:0 18px;border:0;border-radius:16px;background:var(--mca);color:#042f2a;font:inherit;font-weight:800;cursor:pointer;box-shadow:0 6px 18px #0004}.mc-q{display:flex;align-items:center;gap:8px;border-bottom:2px solid var(--mct);padding:4px 2px}.mc-q input{flex:1;min-width:0;border:0;background:none;color:var(--ink);font:inherit;font-size:16px;padding:8px 0;outline:0}.mc-h{margin:14px 0 4px;font-size:17px}.mc-pickwrap{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px}.mc-idx{position:sticky;top:0;align-self:start;display:grid}.mc-idx button{border:0;background:none;color:var(--mct);font-size:11.5px;padding:1px 4px;cursor:pointer}.mc-row{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;min-height:46px;padding:6px 4px;border:0;border-bottom:1px solid var(--line);background:none;color:var(--ink);font:inherit;text-align:left;cursor:pointer}.mc-row u{color:var(--mct);text-decoration:none;font-weight:700}.mc-near{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.mc-near button{display:grid;gap:4px;justify-items:start;padding:10px;border:1px solid var(--line);border-radius:12px;background:var(--zone);color:var(--ink);font:inherit;text-align:left;cursor:pointer;min-width:0}.mc-near b{font-size:13.5px}.mc-near .mut{display:flex;align-items:center;gap:3px;font-size:12.5px;color:var(--mct)}.mc-sumbar{display:grid;grid-template-columns:minmax(0,1fr) 40px;gap:6px;align-items:center}.mc-sumbar .mc-field{margin:0}.mc-ell{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.mc-leave{position:relative;display:flex;align-items:center;gap:4px;color:var(--mct);font-size:13.5px;font-weight:600}.mc-leave select{position:absolute;inset:0;opacity:0;cursor:pointer}.mc-route{border:1px solid var(--line);border-radius:14px;padding:14px;display:grid;gap:10px;background:var(--zone)}.mc-rt{display:flex;justify-content:space-between;align-items:center;gap:10px}.mc-rt .mut{display:block;font-size:12.5px}.mc-big{font-size:22px}.mc-gobtn{min-width:68px;min-height:42px;border:0;border-radius:999px;background:var(--mca);color:#042f2a;font:inherit;font-weight:800;cursor:pointer}.mc-legs{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;font-size:14px}.mc-legs span{border-bottom:3px solid;padding-bottom:2px}.mc-legs em{font-style:normal;opacity:.7}.mc-tl{margin-left:8px;border-left:2px dotted var(--line);display:grid}.mc-tl .s{position:relative;padding:7px 0 7px 18px;font-size:14px}.mc-tl .s i{position:absolute;left:-7px;top:13px;width:12px;height:12px;border-radius:50%;background:var(--lc);box-shadow:0 0 0 3px var(--card)}.mc-tl .s.big b{display:block;font-size:20px}.mc-tl .s.big i{top:auto;bottom:14px}.mc-tl .s.now b{color:var(--lc)}.mc-all{display:inline-flex;align-items:center;gap:5px;justify-self:start;margin:2px 0 2px 14px;padding:4px 10px;border:1px solid var(--line);border-radius:8px;background:none;color:var(--mct);font:inherit;font-size:13px;cursor:pointer}.mc-dir{display:flex;flex-wrap:wrap;align-items:center;gap:5px;font-size:13.5px;padding:10px 0;border-top:1px solid var(--line)}.mc-dir i{width:11px;height:11px;border-radius:50%;background:var(--lc)}.mc-sum{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.mc-sum b{display:block;font-size:16px}.mc-sum .ok{color:var(--mct)}.mc-sum .warn{color:#f59e0b}.mc-sum .bad{color:#ef4444}.mc-next{min-height:48px;border:0;border-radius:999px;background:var(--mca);color:#042f2a;font:inherit;font-weight:800;cursor:pointer}.mc-two{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mc-line{border-left:4px solid var(--lc);padding:8px 0 8px 12px;display:grid;gap:6px}.mc-line .mut{font-size:12.5px}";
  /* stations near me: asks for the location only when pressed (or when already allowed); it stays on this device */
  const metres = (a, b, c, d) => Math.hypot((d - b) * 111320 * Math.cos((a + c) * Math.PI / 360), (c - a) * 110574);
  function nearMe() {
    if (!navigator.geolocation || !window.mrtGeo) { STATE.nearMsg = 'This browser cannot share your location.'; return mrtClassic(); }
    STATE.nearMsg = 'Finding you…'; mrtClassic();
    navigator.geolocation.getCurrentPosition(p => {
      const { latitude: la, longitude: ln } = p.coords;
      STATE.near = [...ST_MAP.values()].map(s => { const g = s.codes.map(window.mrtGeo).find(Boolean); return g ? { id: s.id, m: metres(la, ln, g[0], g[1]) } : null; }).filter(Boolean).sort((x, y) => x.m - y.m).slice(0, 3);
      STATE.nearMsg = ''; if (STATE.view === 'pick') { mrtClassic(); const el = host.querySelector('#mc-q'); if (el && !small()) el.focus(); }
    }, e => { STATE.nearMsg = e.code === 1 ? 'Location is blocked. Allow it for this site in your browser settings.' : 'Could not find you. Check that Location is on, then press again.'; mrtClassic(); }, { timeout: 10000, maximumAge: 120000 });
  }
  function autoNear() { if (STATE.near || STATE.nearMsg) return; navigator.permissions?.query({ name: 'geolocation' }).then(p => { if (p.state === 'granted' && STATE.view === 'pick') nearMe(); }).catch(() => { }); }
  let host = null;
  const small = () => host.clientWidth < 700;
  const centre = (x, y) => { STATE.panX = 700 - x * STATE.zoom; STATE.panY = 450 - y * STATE.zoom; };
  const resetView = () => { STATE.zoom = small() ? 2.4 : 1; centre(700, 450); };
  /* LTA style: the same panel and controls, with the LTA drawing fitted into this 1400 x 900 map */
  const dark = () => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = getComputedStyle(document.body).backgroundColor; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; return d[0] * .3 + d[1] * .59 + d[2] * .11 < 128; };
  function ltaMap() {
    const L = window.mrtLta; if (!L?.on()) return '';
    const [x0, y0, w, h] = L.VB, k = Math.min(1400 / w, 900 / h), tx = (1400 - w * k) / 2 - x0 * k, ty = (900 - h * k) / 2 - y0 * k, m = L.map(dark());
    const ring = (id, col) => { const st = id && ST_MAP.get(id), p = st && L.posOf(st.name); return p ? `<circle cx="${p.x}" cy="${p.y}" r="22" fill="${col}" opacity=".28"/><circle cx="${p.x}" cy="${p.y}" r="13" fill="none" stroke="${col}" stroke-width="4"/>` : ''; };
    return `<rect x="-4000" y="-4000" width="9400" height="8900" fill="${m.land}"/><g transform="translate(${tx} ${ty}) scale(${k})">${m.g}${ring(STATE.selected !== STATE.from && STATE.selected !== STATE.to ? STATE.selected : '', '#2dd4bf')}${ring(STATE.from, '#22c55e')}${ring(STATE.to, '#ef4444')}</g>`;
  }
  const ltaToClassic = id => { const n = (window.mrtLta?.nameOf(id) || '').toLowerCase(); return n ? [...ST_MAP.values()].find(s => s.name.toLowerCase() === n)?.id : null; };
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

    /* ---------- the panel: Go to, pick a station, routes, my journey (like a phone MRT app) ---------- */
    const SV = (d, w = 20) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const IC = { back: SV('<path d="M15 5l-7 7 7 7"/>'), x: SV('<path d="M6 6l12 12M18 6L6 18"/>'), pen: SV('<path d="M4 20h4L19 9l-4-4L4 16z"/>', 18), swap: SV('<path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4"/>'), find: SV('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', 18), walk: SV('<circle cx="13" cy="4" r="2"/><path d="M10 21l2-6 3 3v3M9 12l2-4 3 1 2 3M11 8l-3 5"/>', 15), pin: SV('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', 18), go: SV('<path d="M4 12l16-8-6 16-2-6z"/>', 18), eye: SV('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', 15), down: SV('<path d="M6 9l6 6 6-6"/>', 16) };
    const BADGE = { NS: '#d42e12', EW: '#009645', CG: '#009645', NE: '#9900aa', CC: '#fa9e0d', CE: '#fa9e0d', DT: '#005ec4', TE: '#9d5b25' };
    const badge = c => `<span class="mc-bd" style="background:${BADGE[c.replace(/\d+$/, '')] || '#748477'}">${esc(c)}</span>`;
    const codeOn = (st, line) => st.codes.find(c => c.startsWith(LINES[line].short)) || st.codes[0];
    const stName = id => ST_MAP.get(id)?.name || '';
    const nowMin = sgt.getHours() * 60 + sgt.getMinutes();
    const leave = STATE.leave ?? nowMin;
    const at = m => fmtHM(Math.floor(m / 60), Math.round(m) % 60);
    const towards = leg => { for (const seg of PATHS[leg.line]) { const i = seg.indexOf(leg.stations[0]), j = seg.indexOf(leg.stations[1]); if (i >= 0 && j >= 0) return stName(j > i ? seg.at(-1) : seg[0]); } return ''; };
    const wait = route ? (STATE.leave == null ? lineSchedule(route.legs[0].line, sgt).nextIn || 5 : Math.ceil(lineSchedule(route.legs[0].line, sgt).headway / 2)) : 0;
    const view = STATE.view === 'pick' ? 'pick' : STATE.view === 'station' && selSt ? 'station' : route ? (STATE.view === 'journey' ? 'journey' : 'routes') : 'go';
    const field = (k, label) => { const st = ST_MAP.get(STATE[k]); return `<div class="mc-lab">${label}</div><button type="button" class="mc-field" data-mc="pick" data-v="${k}">${st ? `${badge(st.codes[0])}<b>${esc(st.name)}</b><span class="mc-pen">${IC.pen}</span>` : `${IC.find}<span class="mut">Search for a station…</span>`}</button>`; };
    const allSt = [...ST_MAP.values()].sort((a, b) => a.name.localeCompare(b.name));
    let panel = '';
    if (view === 'pick') {
      const q = STATE.pq.trim().toLowerCase(), list = q ? allSt.filter(s => s.name.toLowerCase().includes(q) || s.codes.some(c => c.toLowerCase() === q)) : allSt;
      const groups = new Map(); for (const s of list) { const L = s.name[0].toUpperCase(); if (!groups.has(L)) groups.set(L, []); groups.get(L).push(s); }
      const mark = n => { const i = q ? n.toLowerCase().indexOf(q) : -1; return i < 0 ? esc(n) : esc(n.slice(0, i)) + `<u>${esc(n.slice(i, i + q.length))}</u>` + esc(n.slice(i + q.length)); };
      const near = !q ? `<h3 class="mc-h">Nearby</h3>${STATE.near ? `<div class="mc-near">${STATE.near.map(n => { const s = ST_MAP.get(n.id); return `<button type="button" data-mc="st" data-v="${s.id}">${badge(s.codes[0])}<b>${esc(s.name)}</b><span class="mut">${IC.walk} ${Math.max(1, Math.round(n.m * 1.3 / 80))} min</span></button>`; }).join('')}</div>` : `<button type="button" class="mc-field" data-mc="near">${IC.pin}<span>${esc(STATE.nearMsg || 'Show stations near me')}</span></button><p class="mut mc-small">Your location stays on this device.</p>`}` : '';
      panel = `<div class="mc-ph">${STATE.pickFor === 'browse' && !STATE.from && !STATE.to ? '' : ''}<button type="button" class="mc-ib" data-mc="back" aria-label="Back">${IC.back}</button><h3>Select station</h3></div>
        <label class="mc-q">${IC.find}<input id="mc-q" type="search" autocomplete="off" enterkeyhint="search" placeholder="Search for a station…" aria-label="Search for a station" value="${esc(STATE.pq)}"></label>
        <div class="mc-pickwrap"><div>${near}${list.length ? [...groups].map(([L, ss]) => `<h3 class="mc-h" id="mc-L-${L}">${L}</h3>${ss.map(s => `<button type="button" class="mc-row" data-mc="st" data-v="${s.id}"><span>${mark(s.name)}</span><span class="mc-bds">${s.codes.map(badge).join('')}</span></button>`).join('')}`).join('') : '<p class="mut">No station has that name.</p>'}</div>
        ${q ? '' : `<nav class="mc-idx" aria-label="Jump to letter">${[...groups.keys()].map(L => `<button type="button" data-mc="jump" data-v="${L}">${L}</button>`).join('')}</nav>`}</div>`;
    } else if (view === 'station') {
      panel = `<div class="mc-ph"><button type="button" class="mc-ib" data-mc="close" aria-label="Close">${IC.back}</button><h3>${esc(selSt.name)}</h3><span class="mc-bds">${selSt.codes.map(badge).join('')}</span></div>
        ${/* one button: pick the start first, then the end (owner asked) */!STATE.from || STATE.from === STATE.selected ? '<button type="button" class="btn" style="width:100%" data-mc="set" data-v="from">Go from here</button>' : '<button type="button" class="btn" style="width:100%" data-mc="set" data-v="to">Go here</button>'}
        ${selSt.lines.map(lk => { const ln = LINES[lk], sch = lineSchedule(lk, sgt); return `<div class="mc-line" style="--lc:${ln.color}"><b>${esc(ln.name)}</b><span class="mut">${esc(ln.ends[0])} ↔ ${esc(ln.ends[1])}</span><div class="mc-sum"><div><span class="mc-lab">Next train</span><b class="${!sch.operating ? 'bad' : sch.nearLast ? 'warn' : 'ok'}">${sch.operating ? `~${sch.nextIn} min` : 'Ended'}</b></div><div><span class="mc-lab">First</span><b>~${sch.firstStr}</b></div><div><span class="mc-lab">Last</span><b class="${sch.nearLast || !sch.operating ? 'bad' : ''}">~${sch.lastStr}</b></div></div></div>`; }).join('')}`;
    } else if (view === 'go') {
      panel = `<div class="mc-ph"><h3>Go to</h3>${STATE.from || STATE.to ? `<button type="button" class="mc-ib" data-mc="clear" aria-label="Clear">${IC.x}</button>` : ''}</div>
        <div class="mc-go"><div>${field('from', 'Travelling from')}${field('to', 'Travelling to')}</div><button type="button" class="mc-ib" data-mc="swap" aria-label="Swap start and destination">${IC.swap}</button></div>
        <div class="mc-chips" role="group" aria-label="Show one line"><button type="button" class="chip${!STATE.filterLine ? ' on' : ''}" data-mc="line" data-v="">All lines</button>${Object.entries(LINES).map(([k, v]) => `<button type="button" class="chip${STATE.filterLine === k ? ' on' : ''}" data-mc="line" data-v="${k}"><i style="background:${v.color}"></i>${k}</button>`).join('')}</div>`;
    } else {
      const head = `<div class="mc-lab">Go to</div><div class="mc-sumbar"><button type="button" class="mc-field" data-mc="edit">${badge(codeOn(ST_MAP.get(STATE.from), route.legs[0].line))}<span class="mc-ell">${esc(stName(STATE.from))}</span><span aria-hidden="true">→</span>${badge(codeOn(ST_MAP.get(STATE.to), route.legs.at(-1).line))}<span class="mc-ell">${esc(stName(STATE.to))}</span><span class="mc-pen">${IC.pen}</span></button><button type="button" class="mc-ib" data-mc="clear" aria-label="Close route">${IC.x}</button></div>`;
      const depart = leave + wait, arrive = depart + route.minutes;
      if (view === 'routes') {
        const opts = [[-1, 'Leave now'], [15, 'In 15 min'], [30, 'In 30 min'], [60, 'In 1 hour'], [120, 'In 2 hours']];
        panel = `${head}<div class="mc-ph"><h3>Routes</h3><label class="mc-leave">Leave at ${at(leave)} ${IC.down}<select id="mc-leave" aria-label="When do you leave?">${opts.map(([v, l]) => `<option value="${v}"${(STATE.leaveOff ?? -1) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
          <div class="mc-route"><div class="mc-rt"><div><b class="mc-big">${at(arrive)}</b><span class="mut">${route.minutes + wait} mins · ${route.transfers} transfer${route.transfers === 1 ? '' : 's'}</span></div><button type="button" class="mc-gobtn" data-mc="journey">GO</button></div>
          <div class="mc-legs">${[route.legs[0].stations[0], ...route.legs.map(l => l.stations.at(-1))].map((id, i, a) => `<span style="border-color:${LINES[(route.legs[i] || route.legs[i - 1]).line].color}">${esc(stName(id))}</span>${i < a.length - 1 ? '<em aria-hidden="true">→</em>' : ''}`).join('')}</div></div>
          <p class="mut mc-small">Times are estimates from LTA's usual train hours and gaps between trains, not live times.</p>`;
      } else {
        const k = Math.min(STATE.step, route.legs.length - 1), leg = route.legs[k], ln = LINES[leg.line];
        let tl = '';
        route.legs.forEach((l, i) => {
          const c = LINES[l.line].color, mid = l.stations.slice(1, -1), open = STATE.showAll.has(i);
          tl += `<div class="s big${i === k ? ' now' : ''}" style="--lc:${c}"><i></i><span class="mc-lab">${i ? 'Transfer to ' : 'Board at '}${esc(LINES[l.line].name)}</span><b>${esc(stName(l.stations[0]))}</b></div>`;
          if (mid.length) tl += open ? mid.map(id => `<div class="s" style="--lc:${c}"><i></i>${esc(stName(id))}</div>`).join('') + `<button type="button" class="mc-all" data-mc="all" data-v="${i}">${IC.down} Hide stations</button>` : `<button type="button" class="mc-all" data-mc="all" data-v="${i}">${IC.down} Show ${mid.length > 1 ? "all " + mid.length + " stations" : "1 station"} ${IC.eye}</button>`;
        });
        tl += `<div class="s big" style="--lc:${LINES[route.legs.at(-1).line].color}"><i></i><span class="mc-lab">Arrive at</span><b>${esc(stName(STATE.to))}</b></div>`;
        const last = k === route.legs.length - 1, legMin = (leg.stations.length - 1) * 2;
        panel = `<div class="mc-ph"><button type="button" class="mc-ib" data-mc="routes" aria-label="Back to routes">${IC.back}</button><h3>My journey</h3></div>
          <div class="mc-tl">${tl}</div>
          <div class="mc-dir" style="--lc:${ln.color}"><span class="mut">Step ${k + 1} of ${route.legs.length}:</span> take the ${esc(ln.name)} towards <b>${esc(towards(leg))}</b><i></i></div>
          <div class="mc-sum"><div><span class="mc-lab">Duration</span><b class="ok">${route.minutes} mins</b></div><div><span class="mc-lab">Transfers</span><b class="ok">${route.transfers}</b></div><div><span class="mc-lab">${last ? 'Arrive at' : 'Arrive at ' + esc(stName(leg.stations.at(-1)))}</span><b class="ok">${at(last ? arrive : depart + route.legs.slice(0, k + 1).reduce((s, l, i) => s + (l.stations.length - 1) * 2 + (i ? 5 : 0), 0))}</b></div></div>
          <button type="button" class="mc-next" data-mc="next">${last ? 'Done' : 'Next'}</button>`;
      }
    }

    root.innerHTML = `<div class="mc mc2${view === 'pick' ? ' mc-picking' : ''}">
        <div id="mrt-stage" class="mc-stage">
          <svg id="mrt-svg" viewBox="0 0 1400 900" style="width:100%;height:100%;display:block;color:var(--ink)">
            <g id="mrt-vp" transform="translate(${STATE.panX} ${STATE.panY}) scale(${STATE.zoom})">
              ${ltaMap() || linesSVG + stationsSVG}
            </g>
          </svg>
          <button type="button" class="mc-search" data-mc="pick" data-v="browse">${IC.find}<span>Search for a station…</span></button>
          <div class="dm-fl t">
            <button type="button" id="mrt-zi" aria-label="Zoom in">＋</button>
            <button type="button" id="mrt-zo" aria-label="Zoom out">－</button>
            <button type="button" id="mrt-zr" aria-label="Show whole map" title="Show whole map">⤢</button>
          </div>
          ${view === 'go' && !STATE.to ? `<button type="button" class="mc-gofab" data-mc="pick" data-v="to">${IC.go}<span>Go to</span></button>` : ''}
        </div>
        <section class="mc-panel" aria-live="polite">${panel}
          <div class="mc-foot"><span>${!bannerSch.operating ? 'Service ended · first train about ' + bannerSch.firstStr : bannerSch.nearLast ? 'Last train in about ' + bannerSch.minsToLast + ' min' : 'Trains running, about every ' + bannerSch.headway + ' min'}</span><button type="button" class="mc-b" data-mc="fmt" aria-label="Switch between 12-hour and 24-hour clock">${use12h ? '12h' : '24h'}</button></div>
        </section>
    </div>`;

    if (!document.getElementById('mc2-css')) { const s = document.createElement('style'); s.id = 'mc2-css'; s.textContent = MC2_CSS; document.head.append(s); }
    const focusQ = () => { const el = root.querySelector('#mc-q'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
    const show = id => { const st = ST_MAP.get(id); if (st) { STATE.zoom = Math.max(STATE.zoom, small() ? 3 : 1.75); centre(st.x, st.y); } };
    const after = () => { STATE.view = STATE.from && STATE.to ? 'routes' : 'go'; STATE.step = 0; STATE.showAll = new Set(); const r = findRoute(STATE.from, STATE.to); if (r) { const ps = r.steps.flatMap(x => [ST_MAP.get(x.from), ST_MAP.get(x.to)]), xs = ps.map(p => p.x), ys = ps.map(p => p.y), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys); STATE.zoom = Math.min(small() ? 5 : 4, Math.max(0.8, Math.min(1400 / (w + 260), 900 / (h + 220)))); centre((Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2); } };
    root.onclick = e => {
      const b = e.target.closest('[data-mc]'); if (!b || !root.contains(b)) return;
      const a = b.dataset.mc, v = b.dataset.v;
      if (a === 'pick') { STATE.view = 'pick'; STATE.pickFor = v; STATE.pq = ''; mrtClassic(); if (!small()) focusQ(); autoNear(); return; }
      if (a === 'st') { if (STATE.pickFor === 'browse') { STATE.selected = v; STATE.view = 'station'; show(v); } else { STATE[STATE.pickFor] = v; if (STATE.from === STATE.to) STATE[STATE.pickFor === 'from' ? 'to' : 'from'] = ''; after(); if (!STATE.from && STATE.pickFor === 'to') { STATE.view = 'pick'; STATE.pickFor = 'from'; STATE.pq = ''; autoNear(); } } }
      else if (a === 'back') STATE.view = STATE.selected ? 'station' : STATE.from && STATE.to ? 'routes' : 'go';
      else if (a === 'close') { STATE.selected = null; STATE.view = 'go'; }
      else if (a === 'set') { STATE[v] = STATE.selected; if (STATE.from === STATE.to) STATE[v === 'from' ? 'to' : 'from'] = ''; STATE.selected = null; after(); }
      else if (a === 'swap') { [STATE.from, STATE.to] = [STATE.to, STATE.from]; after(); }
      else if (a === 'clear') { STATE.from = ''; STATE.to = ''; STATE.view = 'go'; }
      else if (a === 'edit') STATE.view = 'go';
      else if (a === 'line') STATE.filterLine = v;
      else if (a === 'journey') { STATE.view = 'journey'; STATE.step = 0; STATE.showAll = new Set(); if (route) show(route.legs[0].stations[0]); }
      else if (a === 'routes') STATE.view = 'routes';
      else if (a === 'next') { if (route && STATE.step < route.legs.length - 1) { STATE.step++; show(route.legs[STATE.step].stations[0]); } else STATE.view = 'routes'; }
      else if (a === 'all') { const i = +v; STATE.showAll.has(i) ? STATE.showAll.delete(i) : STATE.showAll.add(i); }
      else if (a === 'near') { nearMe(); return; }
      else if (a === 'jump') { root.querySelector('#mc-L-' + v)?.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
      else if (a === 'fmt') { use12h = !use12h; try { localStorage.setItem('amlq-mrt-12h', use12h ? '1' : '0'); } catch {} }
      mrtClassic();
      if (STATE.view !== 'pick' && small() && a !== 'all') root.querySelector('.mc-panel')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    root.oninput = e => { if (e.target.id === 'mc-q') { STATE.pq = e.target.value; mrtClassic(); focusQ(); } };
    root.onchange = e => { if (e.target.id === 'mc-leave') { const v = +e.target.value; STATE.leaveOff = v; STATE.leave = v < 0 ? null : (getSGT().getHours() * 60 + getSGT().getMinutes() + v); mrtClassic(); } };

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
    svg.addEventListener('click', e => { if (moved > 6) return; const g = e.target.closest('.mrt-st,.lta .s'), id = g && (g.classList.contains('mrt-st') ? g.dataset.st : ltaToClassic(g.dataset.st)); if (id) { STATE.selected = id; STATE.pickFor = 'browse'; STATE.view = 'station'; mrtClassic(); if (small()) root.querySelector('.mc-panel')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } });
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
