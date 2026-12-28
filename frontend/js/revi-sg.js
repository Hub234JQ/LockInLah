/* LockInLah — Singapore High-Accuracy Knowledge, Calculators & Disambiguation Engine for Revi
   Prevents local small-model hallucinations on Singapore facts, rates, dates, transit, education, HDB/CPF/NS, Singlish, and kopi orders,
   and disambiguates Singapore Wikipedia/web queries cleanly. */
(function () {
  'use strict';

  const clean = q => String(q || '').toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
  const thisYear = () => Math.min(2027, Math.max(2025, new Date().getFullYear()));
  const money = n => '$' + Number(n).toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // ---------- 1. Official MOM Singapore Public Holidays (2025, 2026, 2027) ----------
  const PUBLIC_HOLIDAYS = {
    2025: [
      ['New Year’s Day', '1 Jan 2025 (Wed)'],
      ['Chinese New Year', '29 & 30 Jan 2025 (Wed, Thu)'],
      ['Hari Raya Puasa', '31 Mar 2025 (Mon)'],
      ['Good Friday', '18 Apr 2025 (Fri)'],
      ['Labour Day', '1 May 2025 (Thu)'],
      ['Vesak Day', '12 May 2025 (Mon)'],
      ['Hari Raya Haji', '7 Jun 2025 (Sat)'],
      ['National Day', '9 Aug 2025 (Sat)'],
      ['Deepavali', '20 Oct 2025 (Mon)'],
      ['Christmas Day', '25 Dec 2025 (Thu)']
    ],
    2026: [
      ['New Year’s Day', '1 Jan 2026 (Thu)'],
      ['Chinese New Year', '17 & 18 Feb 2026 (Tue, Wed)'],
      ['Hari Raya Puasa', '21 Mar 2026 (Sat)'],
      ['Good Friday', '3 Apr 2026 (Fri)'],
      ['Labour Day', '1 May 2026 (Fri)'],
      ['Hari Raya Haji', '27 May 2026 (Wed)'],
      ['Vesak Day', '31 May 2026 (Sun; Mon 1 Jun observed)'],
      ['National Day', '9 Aug 2026 (Sun; Mon 10 Aug observed)'],
      ['Deepavali', '8 Nov 2026 (Sun; Mon 9 Nov observed)'],
      ['Christmas Day', '25 Dec 2026 (Fri)']
    ],
    2027: [
      ['New Year’s Day', '1 Jan 2027 (Fri)'],
      ['Chinese New Year', '6 & 7 Feb 2027 (Sat, Sun; Mon 8 Feb observed)'],
      ['Hari Raya Puasa', '10 Mar 2027 (Wed)'],
      ['Good Friday', '26 Mar 2027 (Fri)'],
      ['Labour Day', '1 May 2027 (Sat)'],
      ['Hari Raya Haji', '17 May 2027 (Mon)'],
      ['Vesak Day', '20 May 2027 (Thu)'],
      ['National Day', '9 Aug 2027 (Mon)'],
      ['Deepavali', '28 Oct 2027 (Thu)'],
      ['Christmas Day', '25 Dec 2027 (Sat)']
    ]
  };

  // ---------- 2. Singapore Postal Sectors (01–82) → Official Districts (D01–D28) ----------
  const DISTRICTS = [
    [1, ['01', '02', '03', '04', '05', '06'], 'Raffles Place, Cecil, Marina, People’s Park'],
    [2, ['07', '08'], 'Anson, Tanjong Pagar'],
    [3, ['14', '15', '16'], 'Queenstown, Tiong Bahru, Alexandra'],
    [4, ['09', '10'], 'Telok Blangah, HarbourFront, Sentosa'],
    [5, ['11', '12', '13'], 'Pasir Panjang, Hong Leong Garden, Clementi New Town, Buona Vista'],
    [6, ['17'], 'High Street, Beach Road, City Hall'],
    [7, ['18', '19'], 'Middle Road, Golden Mile, Bugis, Rochor'],
    [8, ['20', '21'], 'Little India, Farrer Park, Serangoon Road'],
    [9, ['22', '23'], 'Orchard, Cairnhill, River Valley'],
    [10, ['24', '25', '26', '27'], 'Ardmore, Bukit Timah, Holland Road, Tanglin'],
    [11, ['28', '29', '30'], 'Watten Estate, Novena, Thomson'],
    [12, ['31', '32', '33'], 'Balestier, Toa Payoh, Serangoon'],
    [13, ['34', '35', '36', '37'], 'MacPherson, Braddell, Potong Pasir'],
    [14, ['38', '39', '40', '41'], 'Geylang, Eunos, Paya Lebar, Kembangan'],
    [15, ['42', '43', '44', '45'], 'Katong, Joo Chiat, Amber Road, Marine Parade, Siglap'],
    [16, ['46', '47', '48'], 'Bedok, Upper East Coast, Eastwood, Kew Drive'],
    [17, ['49', '50', '81'], 'Loyang, Changi'],
    [18, ['51', '52'], 'Tampines, Pasir Ris'],
    [19, ['53', '54', '55', '82'], 'Serangoon Garden, Hougang, Punggol, Sengkang'],
    [20, ['56', '57'], 'Bishan, Ang Mo Kio'],
    [21, ['58', '59'], 'Upper Bukit Timah, Clementi Park, Ulu Pandan'],
    [22, ['60', '61', '62', '63', '64'], 'Jurong, Boon Lay, Tuas'],
    [23, ['65', '66', '67', '68'], 'Hillview, Dairy Farm, Bukit Panjang, Choa Chu Kang, Bukit Batok'],
    [24, ['69', '70', '71'], 'Lim Chu Kang, Tengah'],
    [25, ['72', '73'], 'Kranji, Woodgrove, Woodlands'],
    [26, ['77', '78'], 'Upper Thomson, Springleaf'],
    [27, ['75', '76'], 'Yishun, Sembawang'],
    [28, ['79', '80'], 'Seletar, Yio Chu Kang']
  ];
  const SECTOR_MAP = {};
  for (const [d, sectors, area] of DISTRICTS) {
    for (const s of sectors) SECTOR_MAP[s] = { district: d, area };
  }

  // ---------- 3. MRT Lines & Key Interchanges ----------
  const MRT_LINES = {
    nsl: 'North-South Line (NSL · Red · code NS): Jurong East ↔ Marina South Pier via Woodlands, Yishun, Bishan, Orchard, Raffles Place.',
    ewl: 'East-West Line (EWL · Green · code EW/CG): Pasir Ris ↔ Tuas Link via Tampines, Paya Lebar, Bugis, City Hall, Raffles Place, Jurong East; Changi Airport branch (CG1 Expo, CG2 Changi Airport) from Tanah Merah (EW4).',
    nel: 'North East Line (NEL · Purple · code NE): HarbourFront ↔ Punggol Coast via Outram Park, Chinatown, Dhoby Ghaut, Little India, Serangoon, Sengkang, Punggol.',
    ccl: 'Circle Line (CCL · Yellow/Orange · code CC/CE): Dhoby Ghaut / Marina Bay ↔ HarbourFront loop via Paya Lebar, Serangoon, Bishan, Botanic Gardens, Buona Vista.',
    dtl: 'Downtown Line (DTL · Blue · code DT): Bukit Panjang ↔ Expo via Botanic Gardens, Newton, Little India, Bugis, Promenade, Bayfront, Tampines.',
    tel: 'Thomson-East Coast Line (TEL · Brown · code TE): Woodlands North ↔ Bayshore (Stages 1–4 open) via Woodlands, Caldecott, Orchard, Outram Park, Marina Bay, Marine Parade.',
    jrl: 'Jurong Region Line (JRL · Teal · code JS/JE/JW): Elevated line serving western Singapore (Choa Chu Kang, Tengah, Jurong East, Boon Lay, NTU, Pandan Reservoir), opening in stages.',
    crl: 'Cross Island Line (CRL · Light Green · code CR): Underground line spanning Changi / Pasir Ris / Punggol across Hougang, Ang Mo Kio, Bright Hill, Clementi, and Jurong Lake District (under construction).'
  };

  const INTERCHANGES = {
    'dhoby ghaut': 'Dhoby Ghaut connects 3 lines: **NSL (NS24)**, **NEL (NE6)**, and **CCL (CC1)**.',
    'outram park': 'Outram Park connects 3 lines: **EWL (EW16)**, **NEL (NE3)**, and **TEL (TE17)**.',
    'marina bay': 'Marina Bay connects 3 lines: **NSL (NS27)**, **CCL (CE2)**, and **TEL (TE20)**.',
    'raffles place': 'Raffles Place connects **NSL (NS26)** and **EWL (EW14)**.',
    'city hall': 'City Hall connects **NSL (NS25)** and **EWL (EW13)**.',
    'jurong east': 'Jurong East connects **NSL (NS1)** and **EWL (EW24)** (plus future JRL).',
    'bishan': 'Bishan connects **NSL (NS17)** and **CCL (CC15)**.',
    'serangoon': 'Serangoon connects **NEL (NE12)** and **CCL (CC13)**.',
    'paya lebar': 'Paya Lebar connects **EWL (EW8)** and **CCL (CC9)**.',
    'bugis': 'Bugis connects **EWL (EW12)** and **DTL (DT14)**.',
    'tampines': 'Tampines connects **EWL (EW2)** and **DTL (DT32)** (out-of-station transfer within the time limit).',
    'woodlands': 'Woodlands connects **NSL (NS9)** and **TEL (TE2)**.',
    'orchard': 'Orchard connects **NSL (NS22)** and **TEL (TE14)**.',
    'chinatown': 'Chinatown connects **NEL (NE4)** and **DTL (DT19)**.',
    'little india': 'Little India connects **NEL (NE7)** and **DTL (DT12)**.',
    'harbourfront': 'HarbourFront connects **NEL (NE1)** and **CCL (CC29)** (and Sentosa Express at VivoCity).',
    'buona vista': 'Buona Vista connects **EWL (EW21)** and **CCL (CC22)**.',
    'botanic gardens': 'Botanic Gardens connects **CCL (CC19)** and **DTL (DT9)**.',
    'newton': 'Newton connects **NSL (NS21)** and **DTL (DT11)**.',
    'caldecott': 'Caldecott connects **CCL (CC17)** and **TEL (TE9)**.',
    'stevens': 'Stevens connects **DTL (DT10)** and **TEL (TE11)**.',
    'bayfront': 'Bayfront connects **CCL (CE1)** and **DTL (DT16)**.',
    'promenade': 'Promenade connects **CCL (CC4)** and **DTL (DT15)**.',
    'macpherson': 'MacPherson connects **CCL (CC10)** and **DTL (DT26)**.',
    'expo': 'Expo connects **EWL Changi branch (CG1)** and **DTL (DT35)**.',
    'tanah merah': 'Tanah Merah (**EW4**) is the transfer station on the East-West Line for the **Changi Airport branch (CG1 Expo, CG2 Changi Airport)**.',
    'changi airport': 'Changi Airport MRT (**CG2**) is on the East-West Line branch — transfer at **Tanah Merah (EW4)** (or from DTL via **Expo CG1/DT35**).'
  };

  // ---------- 4. Singlish & Local Terms Glossary ----------
  const SINGLISH = {
    chope: '**Chope** means to reserve a seat or spot (most famously by placing a packet of tissue paper on a hawker centre table).',
    paiseh: '**Paiseh** (from Hokkien) means embarrassed, shy, apologetic, or feeling awkward about troubling someone.',
    kiasu: '**Kiasu** (from Hokkien, literally "afraid to lose") describes a competitive fear of missing out — like queuing early or grabbing freebies.',
    kiasi: '**Kiasi** (from Hokkien, literally "afraid to die") means overly cautious or risk-averse.',
    sian: '**Sian** (from Hokkien) means bored, tired, fed up, or drained of energy.',
    shiok: '**Shiok** means awesome, deeply satisfying, or delicious (often used for great food or a cool breeze on a hot day).',
    dabao: '**Dabao / Tabao** (from Cantonese/Mandarin) means takeaway food — packing food to eat elsewhere instead of dining in ("having here or dabao?").',
    tabao: '**Tabao / Dabao** means takeaway food — packing food to go instead of eating in.',
    makan: '**Makan** (from Malay) means to eat, or a meal/food (e.g., "go makan" = go eat).',
    lepak: '**Lepak** (from Malay) means to hang out, relax, or chill with nothing urgent to do.',
    bojio: '**Bojio** (from Hokkien "bo jio" = didn’t invite) is a playful way to tease friends for going somewhere without inviting you.',
    sabo: '**Sabo** (short for sabotage) means to prank, set someone up, or get them into trouble/extra work.',
    saboh: '**Sabo / Saboh** (short for sabotage) means to prank or get someone into trouble/extra work.',
    alamak: '**Alamak** is an exclamation of surprise, shock, or mild dismay — similar to "oh no!" or "oh dear!".',
    walao: '**Walao / Wah lau** is an exclamation of disbelief, exasperation, or amazement (like "oh man!" or "seriously?!").',
    jialat: '**Jialat** (from Hokkien) means serious, troublesome, exhausting, or in a bad situation ("jialat lah, forgot my assignment").',
    swee: '**Swee** (from Hokkien) means nice, well done, pretty, or spot-on ("swee lah!").',
    steady: '**Steady** means reliable, cool, composed, or game for a plan ("steady pom pi pi").',
    atas: '**Atas** (from Malay "up/high") means upscale, posh, high-end, or fancy.',
    lobang: '**Lobang** (from Malay "hole") means a good deal, tip-off, opportunity, or inside connection.',
    'agak-agak': '**Agak-agak** (from Malay) means to estimate roughly or eyeball it ("just agak-agak the salt").',
    agak: '**Agak-agak** (from Malay) means to estimate roughly or eyeball it.',
    kaypoh: '**Kaypoh / Kepo** (from Hokkien) means nosy or overly curious about other people’s business.',
    kepo: '**Kepo / Kaypoh** means nosy or overly curious about other people’s business.',
    blur: '**Blur** in Singlish means confused, clueless, or slow to catch on ("blur like sotong").',
    'void deck': 'A **void deck** is the sheltered open ground-floor space underneath HDB blocks in Singapore, used for community gatherings, weddings, funerals, and seating.',
    kopitiam: 'A **kopitiam** (Hokkien *kopi* + *tiam*) is a traditional neighbourhood coffee shop in Singapore with a drinks stall and several food stalls.',
    'hawker centre': 'A **hawker centre** is an open-air food complex in Singapore housing affordable local food stalls; Singapore’s hawker culture is inscribed on UNESCO’s Intangible Cultural Heritage list (2020). Returning trays and crockery after eating is mandatory.',
    'ang moh': '**Ang moh** (from Hokkien, literally "red hair") is a colloquial Singaporean term for a Westerner / Caucasian person.',
    can: 'In Singlish, **"can"** means "yes / sure / possible" ("can lah" = definitely okay; "can or not?" = is it doable?).',
    lah: '**Lah** is a Singlish sentence-final particle that softens or emphasizes tone depending on delivery — reassuring ("okay lah"), urging ("come lah"), or matter-of-fact ("of course lah").',
    leh: '**Leh** is a Singlish particle used to soften a suggestion, express uncertainty, or coax someone ("this one nice leh").',
    lor: '**Lor** is a Singlish particle conveying resignation or obviousness ("no choice lor").',
    sia: '**Sia / Siah** is a Singlish intensifier at the end of a sentence expressing emphasis or amazement ("so hot sia").'
  };

  // ---------- 5. Deterministic Kopi / Teh Order Decoder ----------
  function decodeKopi(q) {
    const t = clean(q);
    // Must be asking what a kopi/teh/yuan yang order means
    const askMean = /\b(?:what(?:s|'s| is)|mean|means|meaning|explain|decode|difference|how to order|order)\b/.test(t) || /^(?:kopi|teh|yuan yang|cham)\b/.test(t);
    if (!askMean) return null;
    const m = t.match(/\b(kopi|teh|yuan\s*yang|cham)\b((?:[\s-]+(?:o|c|si|kosong|siew\s*dai|siu\s*dai|gah\s*dai|ga\s*dai|gao|gau|po|poh|peng|bing|di\s*lo|dilo|tarik|halia|cino)){0,5})\b/i);
    if (!m) return null;
    // Avoid hijacking "where to buy best kopi" unless it's actually about the order/modifiers
    if (!m[2]?.trim() && !/\b(?:what(?:s|'s| is)|mean|means|meaning|explain|decode|difference)\b/.test(t)) return null;

    const baseRaw = m[1].replace(/\s+/g, ' ').toLowerCase();
    const modsRaw = (m[2] || '').toLowerCase();
    const baseName = baseRaw === 'kopi' ? 'Traditional local coffee' : baseRaw === 'teh' ? 'Traditional local tea' : 'Coffee mixed with tea (Yuan Yang / Cham)';

    const hasO = /(?:^|[\s-])o(?=$|[\s-])/.test(modsRaw);
    const hasC = /(?:^|[\s-])(?:c|si)(?=$|[\s-])/.test(modsRaw);
    const hasKosong = /kosong/.test(modsRaw);
    const hasSiew = /si(?:ew|u)\s*dai/.test(modsRaw);
    const hasGah = /ga(?:h)?\s*dai/.test(modsRaw);
    const hasGao = /\bga[ou]\b/.test(modsRaw);
    const hasPo = /\bpoh?\b/.test(modsRaw);
    const hasPeng = /\b(?:peng|bing)\b/.test(modsRaw);
    const hasDiLo = /di\s*lo/.test(modsRaw);
    const hasTarik = /tarik/.test(modsRaw);
    const hasHalia = /halia/.test(modsRaw);

    const temp = hasPeng ? 'Iced' : 'Hot';
    const milk = hasO ? 'no milk (black)' : hasC ? 'evaporated milk' : 'sweetened condensed milk';
    const sugar = hasKosong ? 'no sugar' : hasSiew ? 'less sugar' : hasGah ? 'extra sugar/sweetness' : (hasO || hasC ? 'with sugar' : 'regular sweetness (from condensed milk)');
    const extras = [];
    if (hasGao) extras.push('thicker / stronger brew (Gao)');
    if (hasPo) extras.push('thinner / lighter brew (Po)');
    if (hasDiLo) extras.push('undiluted brew with no added hot water (Di Lo)');
    if (hasTarik) extras.push('pulled / frothy (Tarik)');
    if (hasHalia) extras.push('with ginger (Halia)');

    const title = (m[1] + (m[2] || '')).replace(/\s+/g, ' ').trim().replace(/\b\w/g, c => c.toUpperCase());
    return `**${title}** = **${temp} ${baseName.toLowerCase()}** with **${milk}** and **${sugar}**${extras.length ? ', plus ' + extras.join(', ') : ''}.`;
  }

  // ---------- 6. Deterministic GST + 10% Service Charge Calculator ----------
  function calcGST(q) {
    const t = clean(q);
    if (!/(?:\bgst\b|\bservice charge\b|\+\+)/.test(t)) return null;

    // Asking what Singapore's GST rate is
    if (/\b(?:what(?:'s| is|s)?|current|how much is)\b.*\bgst\b/.test(t) && !/\$?\d+(?:\.\d+)?/.test(t.replace(/202[0-9]|9%|8%|7%/g, ''))) {
      return 'Singapore’s GST rate is **9%** (effective since **1 January 2024**; it was 8% in 2023 and 7% previously). At restaurants charging **++** (10% service charge + 9% GST), GST applies on top of the service charge, so the total multiplier is **× 1.199 (+19.9%)**, not +19%.';
    }

    // Remove / reverse 9% GST from a GST-inclusive price
    let m;
    if (m = t.match(/(?:remove|exclude|without|before|extract|reverse|pre[- ]?gst)\b[^0-9]*\$?([\d,]+(?:\.\d+)?)/) || t.match(/\$?([\d,]+(?:\.\d+)?)\s*(?:inclusive of gst|incl\.?\s*gst|before gst)/)) {
      const gross = parseFloat(m[1].replace(/,/g, ''));
      if (!Number.isFinite(gross) || gross <= 0) return null;
      const before = gross / 1.09;
      const gst = gross - before;
      return `For a GST-inclusive price of **${money(gross)}** (at 9% GST):\n- Price before GST: **${money(before)}** (${money(gross)} ÷ 1.09)\n- 9% GST component: **${money(gst)}**`;
    }

    // Restaurant ++ (10% service charge + 9% GST)
    if (/\+\+|service charge/.test(t)) {
      const numMatch = t.match(/\$\s*([\d,]+(?:\.\d+)?)|([\d,]+(?:\.\d+)?)\s*\+\+|(?:for|of|on|bill|price|is)\s+\$?([\d,]+(?:\.\d+)?)/);
      const raw = numMatch && (numMatch[1] || numMatch[2] || numMatch[3]);
      const base = raw ? parseFloat(raw.replace(/,/g, '')) : NaN;
      if (Number.isFinite(base) && base > 0) {
        const svc = base * 0.10;
        const sub = base + svc;
        const gst = sub * 0.09;
        const total = sub + gst;
        return `For **${money(base)}++** in Singapore (10% service charge + 9% GST on top):\n- 10% Service Charge: **${money(svc)}** (subtotal ${money(sub)})\n- 9% GST (on ${money(sub)}): **${money(gst)}**\n- **Total payable: ${money(total)}** (+19.9%, not +19%)`;
      }
      return 'In Singapore, **++** means **10% service charge** followed by **9% GST** applied on the subtotal (including the service charge). Multiply the menu price by **1.199** (+19.9%) to get the final bill.';
    }

    // Add 9% GST to an amount
    if (m = t.match(/(?:gst\s+(?:on|for|of)|add\s+(?:9%?\s*)?gst\s+(?:to|on)|with\s+(?:9%?\s*)?gst)\s+\$?([\d,]+(?:\.\d+)?)/) || t.match(/\$?([\d,]+(?:\.\d+)?)\s*(?:\+|plus|with)\s*(?:9%?\s*)?gst/)) {
      const base = parseFloat(m[1].replace(/,/g, ''));
      if (!Number.isFinite(base) || base <= 0) return null;
      const gst = base * 0.09;
      const total = base + gst;
      return `At Singapore’s **9% GST** on **${money(base)}**:\n- 9% GST: **${money(gst)}**\n- **Total with GST: ${money(total)}**`;
    }
    return null;
  }

  // ---------- 7. Deterministic Polytechnic 4.0 GPA Calculator ----------
  const POLY_GRADE = { ad: 4.0, dist: 4.0, a: 4.0, 'b+': 3.5, b: 3.0, 'c+': 2.5, c: 2.0, 'd+': 1.5, d: 1.0, f: 0.0 };
  function calcPolyGPA(q) {
    const t = clean(q);
    if (!/\b(?:poly(?:technic)?|gpa)\b/.test(t)) return null;
    if (/\b(?:scale|grading|grade points?|how (?:is|does) poly(?:technic)? gpa)\b/.test(t)) {
      return 'Singapore polytechnics use a **4.0 GPA scale**: **A / DIST = 4.0**, **B+ = 3.5**, **B = 3.0**, **C+ = 2.5**, **C = 2.0**, **D+ = 1.5**, **D = 1.0**, **F = 0.0**. Cumulative GPA = Σ(Grade Point × Credit Units) ÷ Σ(Credit Units).';
    }
    // Single grade lookup: "what is B+ in poly GPA?"
    let m;
    if (m = t.match(/\b(?:what(?:'s| is)?|how much is)\s+(ad|dist|[abcdf]\+?)\s+(?:in|for)\s+(?:poly(?:technic)?\s*)?gpa\b/)) {
      const g = m[1].toLowerCase();
      if (Object.hasOwn(POLY_GRADE, g)) return `In Singapore polytechnics, **${g.toUpperCase()}** is **${POLY_GRADE[g].toFixed(1)}** grade points (out of 4.0).`;
    }
    // Calculate unweighted GPA from grade list: "calculate poly gpa for A, B+, B, A"
    if (m = t.match(/(?:calculate|compute|what(?:'s| is)?|find)\s+(?:my\s+)?(?:poly(?:technic)?\s+)?gpa\s+(?:for|of|with)\s+([a-df+,\s]+)$/i)) {
      const tokens = m[1].toLowerCase().match(/(?<![a-z])(?:ad|dist|[abcdf]\+?)(?![a-z+])/g) || [];
      if (tokens.length >= 2 && tokens.every(g => Object.hasOwn(POLY_GRADE, g))) {
        const sum = tokens.reduce((s, g) => s + POLY_GRADE[g], 0);
        const avg = sum / tokens.length;
        return `Assuming equal credit units across ${tokens.length} modules (${tokens.map(g => g.toUpperCase()).join(', ')}):\n- Grade points: ${tokens.map(g => POLY_GRADE[g].toFixed(1)).join(' + ')} = ${sum.toFixed(1)}\n- **GPA: ${avg.toFixed(2)} / 4.00** (note: if modules have different Credit Units, weight each grade by its CUs).`;
      }
    }
    return null;
  }

  // ---------- 8. Live / Volatile Singapore Data Guard (NEVER GUESS!) ----------
  function liveGuard(q) {
    const t = clean(q);
    if ((/\b(?:current|latest|today(?:'s|s)?|now|this month(?:'s|s)?)\b.*\bcoe\b|\bcoe\s+(?:price|prices|quota|premium|bidding|result|results)\b/.test(t)) && !/\b(?:what is (?:a )?coe|explain|mean|categories|category|how long|valid)\b/.test(t)) {
      return 'Live **COE bidding prices** change twice a month and cannot be verified offline/from model memory. Check the latest official tender results on **LTA OneMotoring (onemotoring.lta.gov.sg)**.';
    }
    if (/\b(?:bus arrival|next bus|bus timing|when is bus|bus \d{1,3}[a-z]? arriving)\b/.test(t)) {
      return 'I cannot read live bus timings directly in chat, but LockInLah has live LTA bus arrivals built in — open **Direction Map** (or say “open direction map”) to check real-time bus timings.';
    }
    if (/\b(?:weather|raining|forecast|psi|pm2\.5|air quality|uv index|dengue clusters?)\b/.test(t) && /\b(?:singapore|sg|today|now|tonight|currently|live|right now)\b/.test(t)) {
      return 'Live Singapore weather, rain radar, PSI air quality, and dengue cluster counts change continuously and cannot be verified from model memory. Check **NEA / Meteorological Service Singapore (nea.gov.sg / weather.gov.sg)** or the **myENV** app.';
    }
    if (/\b(?:mrt|lrt)\b.*\b(?:breakdown|disruption|delay|delayed|down right now|service alert)\b/.test(t)) {
      return 'Live MRT/LRT service alerts change in real time. Check **LTA’s MyTransport.SG app**, **SMRT**, or **SBS Transit** official X/social channels for current disruption updates.';
    }
    if (/\b(?:causeway|woodlands checkpoint|tuas checkpoint|second link)\b.*\b(?:jam|traffic|queue|wait time|camera)\b/.test(t)) {
      return 'Live Woodlands and Tuas Checkpoint traffic changes minute by minute. Check **OneMotoring traffic cameras (onemotoring.lta.gov.sg)** or **Checkpoint.sg** for live wait times.';
    }
    if (/\b(?:sgd|singapore dollar)\b.*\b(?:exchange rate|to usd|to myr|to jpy|to eur|to gbp|rate today|rate now)\b/.test(t)) {
      return 'Live **SGD exchange rates** fluctuate throughout the day and are not hardcoded here. Check **MAS (mas.gov.sg)** or your bank/money changer for the exact current rate.';
    }
    return null;
  }

  // ---------- 9. Deterministic Verified Singapore Fact Lookup ----------
  function answer(q) {
    const raw = String(q || '').trim();
    const t = clean(raw);
    if (!t || t.length > 260) return null;

    // Exact calculators & live guards first
    const live = liveGuard(t); if (live) return { text: live, tag: 'Singapore · Verified live-data notice' };
    const gst = calcGST(t); if (gst) return { text: gst, tag: 'Singapore · Verified IRAS/GST math' };
    const gpa = calcPolyGPA(t); if (gpa) return { text: gpa, tag: 'Singapore · Verified Poly GPA' };
    const kopi = decodeKopi(t); if (kopi) return { text: kopi, tag: 'Singapore · Kopi/Teh decoder' };

    // Postal code → District lookup (6-digit Singapore postal code)
    const pc = t.match(/\b(?:postal(?:\s+code)?|district|area|where is)\b[^0-9]*(\d{6})\b/) || t.match(/^(\d{6})\s+(?:district|postal|singapore|sg)\b/);
    if (pc) {
      const code = pc[1], sec = code.slice(0, 2), info = SECTOR_MAP[sec];
      if (info) return { text: `Singapore postal code **${code}** (sector **${sec}**) is in **District ${String(info.district).padStart(2, '0')}** — **${info.area}**.`, tag: 'Singapore · Verified postal district' };
      return { text: `Sector **${sec}** (${code}) is not a standard Singapore postal sector (valid sectors are 01–82, excluding 74).`, tag: 'Singapore · Postal check' };
    }
    // District number lookup ("what area is district 15 in singapore?")
    const dm = t.match(/\b(?:singapore\s+)?district\s*(?:d)?0?([1-9]|1\d|2[0-8])\b/);
    if (dm && /\b(?:singapore|sg|where|area|postal|sector|is|which)\b/.test(t)) {
      const row = DISTRICTS.find(r => r[0] === Number(dm[1]));
      if (row) return { text: `**District ${String(row[0]).padStart(2, '0')}** (postal sectors ${row[1].join(', ')}) covers **${row[2]}**.`, tag: 'Singapore · Verified postal district' };
    }

    // Emergency & essential SG hotlines
    if (/\b(?:emergency|police|ambulance|fire|scdf|scamshield|sos|suicide|mental health)\b/.test(t) && /\b(?:number|hotline|call|phone|dial|singapore|sg|999|995|1777|1799|1767)\b/.test(t)) {
      if (/\b(?:non[- ]?emergency)\b.*\bambulance\b/.test(t)) return { text: 'For a **non-emergency ambulance** in Singapore, call **1777**. For life-threatening emergencies or fire, call **995** (SCDF).', tag: 'Singapore · Verified hotlines' };
      if (/\bscamshield\b|\bscam\s+helpline\b/.test(t)) return { text: 'The **ScamShield Helpline** in Singapore is **1799** (24/7, free for local calls).', tag: 'Singapore · Verified hotlines' };
      if (/\b(?:sos|samaritans|suicide|mental health|imh)\b/.test(t)) return { text: 'Singapore 24-hour mental health & crisis helplines:\n- **SOS (Samaritans of Singapore):** **1767** (WhatsApp CareText: 9151 1767)\n- **IMH Mental Health Helpline:** **6389 2222**\n- **Emergency (life-threatening):** **995** (SCDF) or **999** (Police)', tag: 'Singapore · Verified hotlines' };
      return { text: 'Singapore emergency numbers (not 911):\n- **999** — Police (emergency)\n- **995** — SCDF Ambulance & Fire (life-threatening emergencies)\n- **1777** — Non-emergency ambulance\n- **1799** — ScamShield Helpline\n- **1800-255-0000** — Police Hotline (non-emergency)', tag: 'Singapore · Verified hotlines' };
    }

    // Public holidays (2025, 2026, 2027)
    if (/\bpublic holidays?\b/.test(t) && /\b(?:singapore|sg|2025|2026|2027|this year|next year|list)\b/.test(t)) {
      const yrMatch = t.match(/\b(2025|2026|2027)\b/);
      const yr = yrMatch ? Number(yrMatch[1]) : thisYear() + (/\bnext year\b/.test(t) ? 1 : 0);
      const list = PUBLIC_HOLIDAYS[yr];
      if (list) {
        return {
          text: `**Singapore Public Holidays (${yr}, MOM gazetted):**\n` + list.map(([name, dt]) => `- **${name}:** ${dt}`).join('\n') + '\n\nIf a public holiday falls on a Sunday, the following Monday is a public holiday.',
          tag: `Singapore · Verified MOM ${yr} PH`
        };
      }
    }
    // Specific holiday date lookup for 2026/2027
    if (/\b(?:when is|date of|what date is)\b/.test(t) && /\b(chinese new year|cny|hari raya puasa|hari raya haji|good friday|vesak day|deepavali|labour day|national day)\b/.test(t)) {
      const yrMatch = t.match(/\b(2025|2026|2027)\b/);
      let yr = yrMatch ? Number(yrMatch[1]) : thisYear() + (/\bnext year\b/.test(t) ? 1 : 0);
      const hol = t.match(/\b(chinese new year|cny|hari raya puasa|hari raya haji|good friday|vesak day|deepavali|labour day|national day)\b/)[1];
      const key = hol === 'cny' ? 'chinese new year' : hol;
      const find = y => (PUBLIC_HOLIDAYS[y] || []).find(([n]) => n.toLowerCase() === key);
      // No year given and this year's date has passed: give the next one
      if (!yrMatch && !/\b(?:this|next) year\b/.test(t)) { const h = find(yr), d = h && new Date(h[1].replace(/^(\d+)(?: & \d+)? (\w{3}) (\d{4}).*/, '$1 $2 $3')); if (d && !isNaN(d) && d < new Date(new Date().toDateString()) && find(yr + 1)) yr += 1; }
      const hit = find(yr);
      if (hit) return { text: `In Singapore, **${hit[0]} (${yr})** is on **${hit[1]}** (MOM gazetted).`, tag: `Singapore · Verified MOM ${yr} PH` };
    }

    // Civic & Leadership Facts (prevents outdated LLM hallucinations!)
    if (/\b(?:founding|first|1st)\b.*\b(?:prime minister|pm)\b.*\b(?:singapore|sg)\b|\bsingapore(?:'s|s)? (?:founding|first|1st) (?:prime minister|pm)\b/.test(t)) {
      return { text: 'Singapore’s founding (1st) Prime Minister was **Lee Kuan Yew**, who served from **1959 to 1990** (followed by Goh Chok Tong, Lee Hsien Loong, and current PM Lawrence Wong).', tag: 'Singapore · Verified civic fact' };
    }
    if (/\b(?:who(?:'s|s| is)|current)\b.*\b(?:prime minister|pm)\b.*\b(?:singapore|sg)\b|\b(?:singapore|sg)(?:'s|s)? (?:current )?(?:prime minister|pm)\b/.test(t)) {
      return { text: 'Singapore’s Prime Minister is **Lawrence Wong** (4th Prime Minister, sworn in on **15 May 2024**, succeeding Lee Hsien Loong).', tag: 'Singapore · Verified civic fact' };
    }
    if (/\b(?:who(?:'s|s| is)|current)\b.*\bpresident\b.*\b(?:singapore|sg)\b|\b(?:singapore|sg)(?:'s|s)? (?:current )?president\b/.test(t)) {
      return { text: 'Singapore’s President is **Tharman Shanmugaratnam** (9th President, sworn in on **14 September 2023**, succeeding Halimah Yacob).', tag: 'Singapore · Verified civic fact' };
    }
    if (/\b(?:when did singapore|singapore(?:'s|s)? independence|national day date|when is national day)\b/.test(t)) {
      return { text: 'Singapore became an independent republic on **9 August 1965** (celebrated annually as **National Day** on 9 August).', tag: 'Singapore · Verified civic fact' };
    }
    if (/\b(?:official languages?|national language)\b.*\b(?:singapore|sg)\b|\bsingapore(?:'s|s)? (?:official|national) languages?\b/.test(t)) {
      return { text: 'Singapore has **4 official languages**: **English**, **Malay**, **Mandarin**, and **Tamil**. **Malay** is the **National Language** (used in the National Anthem and SAF parade commands), while English is the main working language.', tag: 'Singapore · Verified civic fact' };
    }
    if (/\b(?:national anthem)\b.*\b(?:singapore|sg)\b|\bsingapore(?:'s|s)? national anthem\b/.test(t)) {
      return { text: 'Singapore’s National Anthem is **“Majulah Singapura”** (composed by **Zubir Said** in 1958, sung in Malay).', tag: 'Singapore · Verified civic fact' };
    }
    if (/\b(?:national flower)\b.*\b(?:singapore|sg)\b|\bsingapore(?:'s|s)? national flower\b/.test(t)) {
      return { text: 'Singapore’s national flower is **Papilionanthe Miss Joaquim** (commonly known as **Vanda Miss Joaquim**), an orchid hybrid chosen in 1981.', tag: 'Singapore · Verified civic fact' };
    }
    if (/\b(?:time ?zone|utc offset|daylight saving)\b.*\b(?:singapore|sg)\b|\bsingapore(?:'s|s)? time ?zone\b/.test(t)) {
      return { text: 'Singapore Standard Time (**SGT**) is **UTC+8** all year round — Singapore does **not** observe daylight saving time.', tag: 'Singapore · Verified civic fact' };
    }
    if (/\b(?:(?:country\s+)?(?:dial(?:l)?ing|calling|country|phone)\s+code)\b.*\b(?:singapore|sg)\b|\bsingapore(?:'s|s)? (?:country\s+)?(?:dial(?:l)?ing|calling|country|phone)\s+code\b/.test(t)) {
      return { text: 'Singapore’s international dialling code is **+65**. Local numbers have **8 digits** (landlines generally start with **6**; mobile numbers start with **8** or **9**).', tag: 'Singapore · Verified civic fact' };
    }
    if (/\b(?:which side|what side)\b.*\b(?:drive|driving|road)\b.*\b(?:singapore|sg)\b/.test(t)) {
      return { text: 'In Singapore, vehicles drive on the **left** side of the road (right-hand drive cars).', tag: 'Singapore · Verified road rule' };
    }

    // Education: 5 Polytechnics, 6 Autonomous Universities, ITE, PSLE, O-Level, PFP, A-Level 70 RP
    if (/\b(?:how many|list|what are the|all)\b.*\bpolytechnics?\b.*\b(?:singapore|sg)\b|\b(?:5|five) polytechnics?\b/.test(t)) {
      return { text: 'Singapore has **5 polytechnics**:\n- **SP** — Singapore Polytechnic (Dover MRT)\n- **NP** — Ngee Ann Polytechnic (Clementi / Beauty World)\n- **TP** — Temasek Polytechnic (Tampines West)\n- **NYP** — Nanyang Polytechnic (Yio Chu Kang MRT)\n- **RP** — Republic Polytechnic (Woodlands North / Woodlands)', tag: 'Singapore · Verified MOE education' };
    }
    if (/\b(?:how many|list|what are the|all)\b.*\b(?:autonomous universities|public universities|local universities)\b|\b(?:6|six) (?:autonomous )?universities\b/.test(t)) {
      return { text: 'Singapore has **6 Autonomous Universities (AUs)**:\n- **NUS** (National University of Singapore)\n- **NTU** (Nanyang Technological University)\n- **SMU** (Singapore Management University)\n- **SUTD** (Singapore University of Technology and Design)\n- **SIT** (Singapore Institute of Technology)\n- **SUSS** (Singapore University of Social Sciences)', tag: 'Singapore · Verified MOE education' };
    }
    if (/\b(?:ite colleges?|how many ite)\b/.test(t)) {
      return { text: 'Singapore’s **Institute of Technical Education (ITE)** has **3 colleges**: **ITE College Central** (Ang Mo Kio), **ITE College East** (Simei), and **ITE College West** (Choa Chu Kang).', tag: 'Singapore · Verified MOE education' };
    }
    if (/\b(?:psle)\b.*\b(?:score|scoring|al|achievement level|max|best|worst|range)\b/.test(t)) {
      return { text: 'Under Singapore’s **PSLE Achievement Level (AL)** system, each of the 4 subjects is scored from **AL1** (90+, best) to **AL8** (<20). The total PSLE Score ranges from **4** (best) to **32**.', tag: 'Singapore · Verified MOE education' };
    }
    if (/\b(?:elr2b2|l1r5)\b/.test(t) && /\b(?:what is|mean|difference|poly|jc|o[- ]?level)\b/.test(t)) {
      return { text: 'For Singapore O-Levels (lower score is better):\n- **ELR2B2** (English + 2 Relevant + 2 Best subjects, max 26 for poly eligibility): used for **Polytechnic** admission (JAE).\n- **L1R5** (First Language + 5 Relevant subjects): used for **Junior College (JC)** admission (typically ≤ 20 gross; check MOE for latest criteria).', tag: 'Singapore · Verified MOE education' };
    }
    if (/\b(?:pfp)\b.*\b(?:singapore|poly|elmab3|what is|criteria|eligible)\b/.test(t)) {
      return { text: 'The **Polytechnic Foundation Programme (PFP)** lets top Sec 4 Normal (Academic) students enter a 1-year foundation year at a polytechnic instead of Sec 5 O-Levels, progressing directly to Year 1 of their diploma. General eligibility requires raw **ELMAB3 ≤ 12** (plus subject grade requirements by course group; verify exact latest MOE criteria).', tag: 'Singapore · Verified MOE education' };
    }
    if (/\b(?:a[- ]?level)\b.*\b(?:rank points?|70\s*rp|90\s*rp)\b/.test(t)) {
      return { text: 'From the **2026 university admissions cycle onwards**, Singapore’s A-Level University Admission Score uses a **70 Rank Points (70 RP)** system based on **3 H2 subjects + General Paper (GP)** (Project Work became Pass/Fail; a 4th content subject or MTL is only included if it improves your score).', tag: 'Singapore · Verified MOE education' };
    }

    // Transport: specific MRT interchanges first, then individual MRT lines, then full list & Changi Airport
    for (const [stn, desc] of Object.entries(INTERCHANGES)) {
      if (t.includes(stn) && /\b(?:mrt|interchange|lines?|transfer|connect|which line|what line)\b/.test(t)) {
        return { text: desc, tag: 'Singapore · Verified LTA transit' };
      }
    }
    for (const [code, desc] of Object.entries(MRT_LINES)) {
      if (new RegExp(`\\b(?:${code}|${desc.split(' (')[0].toLowerCase()})\\b`).test(t) && /\b(?:mrt|line|colour|color|route|where|stations?|what is)\b/.test(t)) {
        return { text: desc, tag: 'Singapore · Verified LTA transit' };
      }
    }
    if (/\b(?:mrt lines?|list.*mrt|all mrt|colours? of.*mrt|colors? of.*mrt)\b/.test(t)) {
      return { text: '**Singapore MRT Lines:**\n' + Object.values(MRT_LINES).map(l => '- ' + l).join('\n'), tag: 'Singapore · Verified LTA transit' };
    }
    if (t.includes('changi airport') && /\bterminals?\b/.test(t)) {
      return { text: 'Changi Airport currently operates **4 passenger terminals (T1, T2, T3, and T4)** plus **Jewel Changi Airport** (connected to T1/T2/T3). **Terminal 5 (T5)** is under construction.', tag: 'Singapore · Verified Changi fact' };
    }

    // HDB, CPF, NS, COE basics
    if ((/\b(?:standard|plus|prime)\b/.test(t) && /\b(?:bto|hdb|mop|flat|flats|singles?)\b/.test(t)) || (/\bhdb\b/.test(t) && /\b(?:mop|minimum occupation period)\b/.test(t))) {
      return { text: 'Under HDB’s **Standard, Plus, and Prime** framework (from Oct 2024):\n- **Standard flats:** **5-year MOP**, standard subsidies, no subsidy clawback.\n- **Plus & Prime flats** (choicer / central locations): **10-year MOP**, extra subsidies with **subsidy recovery (clawback)** upon resale, resale buyer income ceiling, and no whole-flat rental even after MOP.\n- Eligible singles aged **35+** can apply for 2-room Flexi BTO flats across Standard, Plus, and Prime projects.', tag: 'Singapore · Verified HDB policy' };
    }
    if (/\bcpf\b.*\b(?:accounts?|oa|sa|ma|ra|what is|special account|55)\b/.test(t) && !/\b(?:exact|my)\b.*\b(?:rate|payout)\b/.test(t)) {
      return { text: 'Singapore’s **CPF (Central Provident Fund)** has these main accounts:\n- **OA (Ordinary Account):** housing, education, approved investments.\n- **SA (Special Account):** retirement savings (from **Jan 2025**, SA is closed for members aged **55 and above**, with balances transferred to RA up to the Full Retirement Sum and excess to OA).\n- **MA (MediSave Account):** healthcare, hospitalisation, MediShield Life.\n- **RA (Retirement Account):** created at age 55 for monthly **CPF LIFE** payouts. Check **cpf.gov.sg** for your exact age-tier contribution rates.', tag: 'Singapore · Verified CPF policy' };
    }
    if (/\b(?:how long|duration)\b.*\b(?:ns|national service)\b|\bns\b.*\b(?:22 months|24 months|ippt)\b/.test(t)) {
      return { text: 'Full-time **National Service (NSF)** in Singapore is **24 months** (reduced to **22 months** for PES A/B1 enlistees who pass their pre-enlistee **IPPT**), served in the SAF, SPF, or SCDF, followed by Operationally Ready NS (**NSmen**, typically a 10-year ORNS cycle).', tag: 'Singapore · Verified MINDEF/NS fact' };
    }
    if (/\bcoe\b.*\b(?:categories|category|cat a|cat b|how long|valid|what is)\b/.test(t)) {
      return { text: 'A Singapore **COE (Certificate of Entitlement)** grants the right to register and use a vehicle for **10 years**:\n- **Cat A:** Cars ≤ 1,600cc & ≤ 130 bhp (or EVs ≤ 110 kW)\n- **Cat B:** Cars > 1,600cc or > 130 bhp (or EVs > 110 kW)\n- **Cat C:** Goods vehicles & buses\n- **Cat D:** Motorcycles\n- **Cat E:** Open category (any vehicle except motorcycles)\nCheck **OneMotoring** for the latest bidding prices.', tag: 'Singapore · Verified LTA policy' };
    }
    if (/\b(?:tray return|return tray)\b.*\b(?:singapore|hawker|fine|mandatory|law)\b/.test(t)) {
      return { text: 'Returning trays and used crockery at **hawker centres, coffeeshops, and food courts** in Singapore is **mandatory** (enforced by NEA/SFA; first-time offenders receive a written warning, repeat offenders face fines).', tag: 'Singapore · Verified NEA rule' };
    }
    if (/\bcdc vouchers?\b/.test(t) && /\b(?:what|how|use|supermarket|hawker|claim)\b/.test(t)) {
      return { text: '**CDC Vouchers** are digital vouchers issued to every Singaporean household via **Singpass** (redeemable at **go.gov.sg/cdcv**), split between participating **heartland merchants / hawkers** and participating **supermarkets**.', tag: 'Singapore · Verified gov.sg info' };
    }
    if (/\bpaynow\b/.test(t) && /\b(?:what|how|nric|uen|mobile|singapore)\b/.test(t)) {
      return { text: '**PayNow** is Singapore’s instant, free inter-bank funds transfer service (operated under ABS/MAS) that lets you send and receive SGD 24/7 using a **mobile number**, **NRIC/FIN**, **UEN** (for businesses), or **SGQR** code.', tag: 'Singapore · Verified MAS/ABS info' };
    }
    if (/\bsingpass\b/.test(t) && /\b(?:what|how|use|singapore|digital id)\b/.test(t)) {
      return { text: '**Singpass** is Singapore’s national digital identity (managed by GovTech) used by residents to log in to government and private-sector services, sign documents digitally, and view official cards like Digital IC and Driving Licence.', tag: 'Singapore · Verified GovTech info' };
    }
    if (/\bsimplygo\b/.test(t) && /\b(?:what|how|use|mrt|bus|card|ez[- ]?link)\b/.test(t)) {
      return { text: '**SimplyGo** is LTA’s account-based transit ticketing system for Singapore buses and MRT/LRT — you can tap contactless bank cards, Apple Pay/Google Pay, or SimplyGo EZ-Link/NETS Prepaid cards, and view fare history in the SimplyGo app.', tag: 'Singapore · Verified LTA info' };
    }

    // Singlish glossary lookup
    if (/\b(?:what(?:s|'s| is| does)|mean|means|meaning|singlish|explain)\b/.test(t)) {
      for (const [term, def] of Object.entries(SINGLISH)) {
        if (new RegExp(`(?:^|\\W)${term.replace('-', '[- ]?')}(?:$|\\W)`, 'i').test(t)) {
          // Guard common English words like "can" or "blur" unless "singlish" or "mean" is explicitly asked
          if ((term === 'can' || term === 'blur') && !/\b(?:singlish|lah|sotong|mean|meaning)\b/.test(t)) continue;
          return { text: def, tag: 'Singapore · Singlish glossary' };
        }
      }
    }

    return null;
  }

  // ---------- 10. Singapore Detection, Wiki Disambiguation & Grounding Hint ----------
  const SG_TRIGGERS = /\b(?:singapore|singaporean|sg\b|singlish|hdb|bto|sbf|cpf|coe|erp|mrt|lrt|lta|moe|mom|iras|mas|nea|nparks|saf|scdf|spf|ica|pub|singpass|paynow|nets|simplygo|ez[- ]?link|cdc vouchers?|psle|elr2b2|l1r5|pfp|ite|nus|ntu|smu|sutd|sit|suss|nyp|np\b|sp\b|tp\b|rp\b|changi|sentosa|orchard road|marina bay|jurong|tampines|woodlands|punggol|sengkang|yishun|bishan|toa payoh|bedok|clementi|pasir ris|sembawang|ang mo kio|hougang|serangoon|bukit timah|bukit batok|bukit panjang|choa chu kang|pulau ubin|tuas|kallang|geylang|katong|tiong bahru|bugis|chinatown|little india|kampong glam|haw par villa|merlion|esplanade|gardens by the bay|hawker|kopitiam|void deck|kopi|teh|laksa|chicken rice|chilli crab|char kway teow|bak kut teh|roti prata|nasi lemak|satay|kaya toast|ice kachang|cendol)\b/i;

  const isSingaporeQuery = q => SG_TRIGGERS.test(String(q || ''));

  // Disambiguate Singapore terms before sending them to Wikipedia search
  function disambiguateWikiQuery(q) {
    const raw = String(q || '').trim();
    if (!raw || /\bsingapore\b/i.test(raw)) return raw;
    if (/\b(?:erp)\b/i.test(raw) && !/\b(?:enterprise|sap|oracle|software)\b/i.test(raw)) return raw + ' Electronic Road Pricing Singapore';
    if (/\b(?:bto)\b/i.test(raw)) return raw + ' Build-To-Order HDB Singapore';
    if (/\b(?:cpf)\b/i.test(raw)) return raw + ' Central Provident Fund Singapore';
    if (/\b(?:coe)\b/i.test(raw)) return raw + ' Certificate of Entitlement Singapore';
    if (/\b(?:psle)\b/i.test(raw)) return raw + ' Primary School Leaving Examination Singapore';
    if (/\b(?:national day)\b/i.test(raw)) return raw + ' Singapore';
    if (isSingaporeQuery(raw)) return raw + ' Singapore';
    return raw;
  }

  // Compact verified grounding note injected ONLY when a Singapore query goes to the LLM
  function groundingPrompt(q) {
    if (!isSingaporeQuery(q)) return '';
    return '\n\n[Singapore Verified Context — always follow these current facts instead of outdated training data]\n'
      + '- Prime Minister: Lawrence Wong (4th PM, since 15 May 2024). President: Tharman Shanmugaratnam (since 14 Sep 2023).\n'
      + '- GST is 9% (since 1 Jan 2024). Restaurant "++" = 10% service charge + 9% GST on top = ×1.199 (+19.9%).\n'
      + '- Emergency numbers: 999 (Police), 995 (SCDF Ambulance/Fire), 1777 (non-emergency ambulance), 1799 (ScamShield).\n'
      + '- Time zone: SGT (UTC+8, no DST). Currency: SGD (S$). Drive on the left. 4 official languages (Malay is National Language).\n'
      + '- Education: 5 Polytechnics (SP, NP, TP, NYP, RP), 3 ITE Colleges, 6 AUs (NUS, NTU, SMU, SUTD, SIT, SUSS), PSLE AL1–AL8 (4–32), A-Level 70 RP from 2026.\n'
      + '- Housing: HDB Standard (5-yr MOP) vs Plus/Prime (10-yr MOP, subsidy recovery). CPF SA closed for age 55+ from Jan 2025.\n'
      + '- Never guess live prices (COE, weather/PSI, bus timings, exchange rates, current GRC MPs if not retrieved); state clearly when a live gov.sg check is needed.';
  }

  // Practical, human Singapore life & study coaching guidance (only injects relevant short context when needed)
  function lifeAdvicePrompt(q) {
    const t = clean(q);
    if (!t) return '';
    const bits = [];
    if (/\b(?:study|studying|revise|revision|exam|test|ica|fyp|assignment|procrastinat\w*|can(?:'t|not) focus|focus|distract\w*|tiktok|scroll\w*|cram|mugging|memoriz\w*|memoris\w*|lazy|motivat\w*)\b/.test(t)) {
      bits.push('Study coaching: skip generic fluff. Give 2–3 concrete actions: active recall (close notes and test yourself) over passive rereading, breaking FYP/ICA into one specific 15-minute task, putting the phone out of reach, and triaging high-weight/weak topics first.');
    }
    if (/\b(?:burnt?\s*out|burnout|tired|exhausted|stressed|stress|overwhelmed|anxious|anxiety|sad|lonely|alone|vent|rant|sian|jialat|giving up|give up|cooked|failing|failed|crying|lost in life|depress\w*|pressure|comparing|comparison)\b/.test(t)) {
      bits.push('Friend support: acknowledge their feeling in ONE short, genuine sentence (NEVER use clichés like "Don’t beat yourself up", "Hey there!", or "Great question!"), then give 2–3 calm, realistic, doable steps. Keep it normal and friendly — do NOT bring up hotlines for ordinary stress, tiredness, or loneliness.');
    }
    if (/\b(?:suicid\w*|self[- ]?harm|kill myself|end my life|don(?:'t| not) want to live|hopeless|no point living)\b/.test(t)) {
      bits.push('Crisis care: respond with genuine warmth and care, and gently share Singapore 24/7 support: SOS (1767, WhatsApp CareText 9151 1767), IMH Mental Health Helpline (6389 2222), or mindline.sg.');
    }
    if (/\b(?:gpa|poly|uni|university|intern|internship|resume|portfolio|interview|job|career|part[- ]?time|work[- ]?study|cooked|drop out|defer|ns|army|bmt)\b/.test(t)) {
      bits.push('Singapore poly/uni/NS reality: a polytechnic student is doing a 3-year diploma (not in university yet). One rough semester does NOT ruin uni chances — explain cumulative GPA recovery across remaining semesters + real SG pathways: SIT, SUSS, NUS/NTU Aptitude-Based Admissions (ABA), Work-Study Degrees, internships, and strong project portfolios.');
    }
    if (/\b(?:budget|money|allowance|saving|save money|broke|afford|spend|spending|food|eat|hawker|cai fan|gym|activesg|ippt|sleep|habit|routine|friend|friends|friendship|family|parents|girlfriend|boyfriend|crush|relationship|argument|ghosted|drifting)\b/.test(t)) {
      bits.push('Everyday Singapore life: use real local context (hawker centres/cai fan/school canteen vs cafes, SimplyGo student concession pass break-even, simple bank app/spreadsheet tracking — never invent budgeting app names or American clichés — avoiding BNPL traps, low-pressure WhatsApp/book-out catchups for NS friends, ActiveSG/sleep habits).');
    }
    if (!bits.length) return '';
    return '\n\n[Real-Life Friend & Study Coaching Guidance — warm, real, direct; 1 short sentence of empathy max, zero clichés, then 2–3 concrete SG-relevant steps]\n- ' + bits.join('\n- ');
  }

  // Revi's exact-answer step (aiFacts.sum, used by the Revi page and the small chat) tries these after its own sums.
  // Live notices (weather, buses) are left out: the app answers those with real data now.
  const hook = () => { const F = window.aiFacts; if (!F?.sum || F.sum.sg) return !!F?.sum; const first = F.sum; F.sum = Object.assign((q, now) => first(q, now) || sgExact(q), { sg: true }); return true; };
  function sgExact(q) { const t = clean(q); if (!t || liveGuard(t)) return null; const r = answer(q); return r?.text || null; }
  if (typeof document !== 'undefined' && !hook()) document.addEventListener('DOMContentLoaded', hook, { once: true });

  window.reviSG = {
    answer,
    decodeKopi,
    calcGST,
    calcPolyGPA,
    liveGuard,
    isSingaporeQuery,
    disambiguateWikiQuery,
    groundingPrompt,
    lifeAdvicePrompt,
    sgExact,
    PUBLIC_HOLIDAYS,
    DISTRICTS,
    MRT_LINES,
    INTERCHANGES,
    SINGLISH
  };
})();
