/* What Revi can answer without guessing, and how it should talk. Used by the Ask page, the voice page and the small chat.
   aiFacts.sum(q)        exact answers worked out here (this file adds roots, equations, units, times in other cities, dice…)
   reviLive.find(q, …)   weather, money, prices, word meanings and facts about people and places, from free public services
   reviLive.kind(q, …)   chat · make · think · follow · know, so a joke is told and not looked up
   reviLive.style(kind)  how to write that kind of answer */
(() => {
  'use strict';
  const num = (n, d = 6) => Math.abs(n) >= 1e15 || n && Math.abs(n) < 1e-6 ? n.toExponential(4).replace('e+', ' × 10^').replace('e-', ' × 10^-') : (+n.toPrecision(12)).toLocaleString('en-US', { maximumFractionDigits: d });
  const val = s => +String(s).replace(/,/g, '');
  const tidy = q => {
    const base = String(q).trim().toLowerCase().replace(/[’]/g, "'").replace(/\s+/g, ' ').replace(/[?!.\s]+$/, '');
    const easy = (window.aiFacts?.casual?.(q) ?? base).replace(/[?!.\s]+$/, '');
    const stripped = easy.replace(/^(?:hey |hi |ok |eh |oi |yo )?(?:revi(?:,? |\s*$))?(?:please |pls |can (?:you|u) |could you |help me )*(?:tell me |calculate |work out |find )?/, '').replace(/ (?:ah|please|pls|lah|leh|sia|bro)$/, '');
    return stripped || base;
  };
  const what = "(?:what(?:'s| is|s|s the| are)? )?(?:the )?";
  const cap = s => s.replace(/(^|[\s-])\p{L}/gu, c => c.toUpperCase());

  /* ---------- 1. exact answers ---------- */
  const LEN = { mm: .001, cm: .01, m: 1, km: 1000, inch: .0254, foot: .3048, yard: .9144, mile: 1609.344, 'nautical mile': 1852 }, MASS = { mg: 1e-6, g: .001, kg: 1, tonne: 1000, oz: .028349523125, lb: .45359237, stone: 6.35029318 },
    VOL = { ml: .001, l: 1, cup: .25, tbsp: .015, tsp: .005, gallon: 3.785411784, pint: .473176473 }, TIME = { second: 1, minute: 60, hour: 3600, day: 86400, week: 604800, year: 31557600 }, SPEED = { 'km/h': 1 / 3.6, 'm/s': 1, mph: .44704, knot: .514444 },
    DATA = { bit: .125, byte: 1, kb: 1e3, mb: 1e6, gb: 1e9, tb: 1e12, kib: 1024, mib: 1048576, gib: 1073741824 }, AREA = { sqm: 1, sqft: .09290304, hectare: 1e4, acre: 4046.8564224, 'km²': 1e6 }, SETS = [LEN, MASS, VOL, TIME, SPEED, DATA, AREA];
  const SAME = { millimetre: 'mm', millimeter: 'mm', centimetre: 'cm', centimeter: 'cm', metre: 'm', meter: 'm', kilometre: 'km', kilometer: 'km', in: 'inch', inches: 'inch', feet: 'foot', ft: 'foot', yd: 'yard', mi: 'mile', milligram: 'mg', gram: 'g', kilogram: 'kg', kilo: 'kg', ton: 'tonne', ounce: 'oz', pound: 'lb', lbs: 'lb', millilitre: 'ml', milliliter: 'ml', litre: 'l', liter: 'l', tablespoon: 'tbsp', teaspoon: 'tsp', sec: 'second', s: 'second', min: 'minute', hr: 'hour', h: 'hour', kmh: 'km/h', kph: 'km/h', 'km per hour': 'km/h', 'miles per hour': 'mph', 'metres per second': 'm/s', kilobyte: 'kb', megabyte: 'mb', gigabyte: 'gb', terabyte: 'tb', 'square metre': 'sqm', 'square meter': 'sqm', m2: 'sqm', 'm²': 'sqm', 'square feet': 'sqft', 'square foot': 'sqft', 'sq ft': 'sqft', 'sq m': 'sqm', km2: 'km²' };
  const unit = s => { s = s.trim(); const one = s.replace(/s$/, ''); return SAME[s] || SAME[one] || (SETS.some(k => k[s]) ? s : SETS.some(k => k[one]) ? one : ''); };
  const heat = s => /^(?:°? ?c|celsius|degrees? c(?:elsius)?)$/.test(s) ? 'C' : /^(?:°? ?f|fahrenheit|degrees? f(?:ahrenheit)?)$/.test(s) ? 'F' : /^(?:k|kelvin)$/.test(s) ? 'K' : '';
  function convert(n, a, b) {
    const x = heat(a), y = heat(b);
    if (x && y && x !== y) { const c = x === 'C' ? n : x === 'F' ? (n - 32) * 5 / 9 : n - 273.15, r = y === 'C' ? c : y === 'F' ? c * 9 / 5 + 32 : c + 273.15; return `${num(n)}°${x} is ${num(r, 1)}°${y}.`.replace(/°K/g, ' K'); }
    const from = unit(a), to = unit(b), set = SETS.find(k => k[from] && k[to]); if (!set || from === to) return null; const r = n * set[from] / set[to];
    return `${num(n)} ${name(from, n)} is ${num(r, r < 1 ? 5 : 2)} ${name(to, r)}.`;
  }
  const name = (u, n) => ({ sqm: 'square metres', sqft: 'square feet', kb: 'KB', mb: 'MB', gb: 'GB', tb: 'TB', kib: 'KiB', mib: 'MiB', gib: 'GiB' })[u] || (u === 'foot' ? n === 1 ? 'foot' : 'feet' : u === 'inch' ? n === 1 ? 'inch' : 'inches' : u.length > 3 && !/[/²]/.test(u) && u !== 'tbsp' ? u + (n === 1 ? '' : 's') : u);
  /* a·x² + b·x + c, from one side of an equation */
  function side(s, v) {
    let t = s.replace(/\s+/g, '').replace(/−/g, '-').replace(/²/g, '^2').replace(/\*/g, '');
    const parseCoef = c => {
      if (!c) return 1;
      if (c.includes('/')) { const [a, b] = c.split('/'); const d = +b; return d ? (+a) / d : NaN; }
      return +c;
    };
    let guard = 0;
    while (t.includes('(') && guard++ < 8) {
      const next = t.replace(/([+-]?)(\d*\.?\d*(?:\/\d*\.?\d*)?)\(([^()]+)\)/, (_, sg, k, inner) => {
        const mul = (sg === '-' ? -1 : 1) * parseCoef(k);
        if (!Number.isFinite(mul)) return '!';
        const inn = side(inner, v); if (!inn) return '!';
        const [a, b, c] = inn.map(n => n * mul);
        const fmt = (n, suf) => !n ? '' : (n < 0 ? '-' : '+') + Math.abs(n) + suf;
        return (fmt(a, v + '^2') + fmt(b, v) + fmt(c, '')) || '+0';
      });
      if (next === t || next.includes('!')) return null;
      t = next;
    }
    if (t.includes('(') || t.includes(')')) return null;
    const r = [0, 0, 0], re = new RegExp(`([+-]?)(\\d*\\.?\\d*(?:\\/\\d*\\.?\\d*)?)(${v}(?:\\^2)?)?`, 'gy'); let m, at = 0;
    while (at < t.length) {
      re.lastIndex = at; m = re.exec(t);
      if (!m || !m[0] || !m[2] && !m[3] || at && !m[1]) return null;
      const k = parseCoef(m[2]); if (!Number.isFinite(k)) return null;
      r[m[3] ? m[3].length > 1 ? 0 : 1 : 2] += (m[1] === '-' ? -1 : 1) * k;
      at = re.lastIndex;
    }
    return at ? r : null;
  }
  const term = (n, v) => (n < 0 ? ' − ' : ' + ') + (Math.abs(n) === 1 && v ? '' : num(Math.abs(n))) + v;
  function equation(t) {
    /* "x/2" and "3x/4" are fractions of x: read them as 1/2x and 3/4x */
    t = t.replace(/(\d*\.?\d*)([a-z])\s*\/\s*(\d+\.?\d*)/g, (_, k, x, d) => `${k || 1}/${d}${x}`);
    /* "solve x + 2 = 5": the x belongs to the equation unless a word or colon says it is the unknown */
    const m = t.match(/^(?:solve (?:for ([a-z])[:,]? (?:in |if |where )?|([a-z])(?:[:,] | (?:in|if|where) ))?(?:the equation )?)?([-+.\d a-z*^²−()/]+)=([-+.\d a-z*^²−()/]+)$/); if (!m) return null; m.splice(1, 2, m[1] || m[2]); const v = m[1] || (m[2] + m[3]).match(/[a-z]/)?.[0]; if (!v || /[a-z]{2}/.test(m[2] + m[3])) return null;
    const l = side(m[2], v), r = side(m[3], v); if (!l || !r) return null; const [a, b, c] = l.map((n, i) => n - r[i]);
    if (!a && !b) return null;
    if (!a) return `**${v} = ${num(-c / b)}**\n\nWorking:\n- Put the ${v} terms on one side: ${b === 1 ? '' : b === -1 ? '−' : num(b)}${v} = ${num(-c)}${b === 1 ? '' : `\n- Divide both sides by ${num(b)}: ${v} = ${num(-c / b)}`}`;
    const d = b * b - 4 * a * c, head = `${a === 1 ? '' : a === -1 ? '−' : num(a)}${v}²${b ? term(b, v) : ''}${c ? term(c, '') : ''} = 0`, form = `- Write it as ${head}\n- b² − 4ac = ${num(d)}`;
    if (d < 0) return `There is no real answer.\n\nWorking:\n${form}, which is below 0, so the curve never touches zero.`;
    const s = Math.sqrt(d), p = [(-b + s) / (2 * a), (-b - s) / (2 * a)].sort((x, y) => x - y);
    return `**${v} = ${d ? num(p[0], 4) + ' or ' + v + ' = ' + num(p[1], 4) : num(p[0], 4)}**\n\nWorking:\n${form}\n- ${v} = (−b ± √${num(d)}) ÷ 2a`;
  }
  const PLACE = { japan: 'Asia/Tokyo', korea: 'Asia/Seoul', 'south korea': 'Asia/Seoul', china: 'Asia/Shanghai', beijing: 'Asia/Shanghai', shenzhen: 'Asia/Shanghai', taiwan: 'Asia/Taipei', malaysia: 'Asia/Kuala_Lumpur', kl: 'Asia/Kuala_Lumpur', johor: 'Asia/Kuala_Lumpur', jb: 'Asia/Kuala_Lumpur', penang: 'Asia/Kuala_Lumpur', india: 'Asia/Kolkata', delhi: 'Asia/Kolkata', 'new delhi': 'Asia/Kolkata', mumbai: 'Asia/Kolkata', bangalore: 'Asia/Kolkata', kolkata: 'Asia/Kolkata', thailand: 'Asia/Bangkok', phuket: 'Asia/Bangkok', vietnam: 'Asia/Ho_Chi_Minh', hanoi: 'Asia/Ho_Chi_Minh', saigon: 'Asia/Ho_Chi_Minh', 'ho chi minh': 'Asia/Ho_Chi_Minh', philippines: 'Asia/Manila', bali: 'Asia/Makassar', uae: 'Asia/Dubai', 'saudi arabia': 'Asia/Riyadh', uk: 'Europe/London', england: 'Europe/London', britain: 'Europe/London', scotland: 'Europe/London', france: 'Europe/Paris', germany: 'Europe/Berlin', italy: 'Europe/Rome', spain: 'Europe/Madrid', netherlands: 'Europe/Amsterdam', switzerland: 'Europe/Zurich', sweden: 'Europe/Stockholm', norway: 'Europe/Oslo', finland: 'Europe/Helsinki', osaka: 'Asia/Tokyo', kyoto: 'Asia/Tokyo', turkey: 'Europe/Istanbul', egypt: 'Africa/Cairo', nyc: 'America/New_York', 'new york city': 'America/New_York', boston: 'America/New_York', washington: 'America/New_York', miami: 'America/New_York', la: 'America/Los_Angeles', 'san francisco': 'America/Los_Angeles', seattle: 'America/Los_Angeles', california: 'America/Los_Angeles', 'las vegas': 'America/Los_Angeles', texas: 'America/Chicago', houston: 'America/Chicago', hawaii: 'Pacific/Honolulu', 'new zealand': 'Pacific/Auckland', brazil: 'America/Sao_Paulo', singapore: 'Asia/Singapore', sg: 'Asia/Singapore', 'hong kong': 'Asia/Hong_Kong', hk: 'Asia/Hong_Kong', utc: 'UTC', gmt: 'UTC' };
  const WIDE = { usa: ['New York', 'Chicago', 'Los Angeles'], us: ['New York', 'Chicago', 'Los Angeles'], america: ['New York', 'Chicago', 'Los Angeles'], 'united states': ['New York', 'Chicago', 'Los Angeles'], australia: ['Perth', 'Sydney'], canada: ['Toronto', 'Vancouver'], indonesia: ['Jakarta', 'Bali'], russia: ['Moscow', 'Vladivostok'] };
  let zones; const zone = p => { p = p.trim().replace(/^the /, ''); if (Object.hasOwn(PLACE, p)) return PLACE[p]; zones ||= Object.fromEntries((Intl.supportedValuesOf?.('timeZone') || []).map(z => [z.split('/').pop().replace(/_/g, ' ').toLowerCase(), z])); return Object.hasOwn(zones, p) ? zones[p] : ''; };
  const there = (z, now) => now.toLocaleTimeString('en-SG', { timeZone: z, hour: 'numeric', minute: '2-digit' }), dayIn = (z, now) => now.toLocaleDateString('en-SG', { timeZone: z, weekday: 'long' });
  const zoneFormats = new Map();
  const off = (z, now) => {
    if (!zoneFormats.has(z)) {
      if (zoneFormats.size >= 32) zoneFormats.delete(zoneFormats.keys().next().value);
      zoneFormats.set(z, new Intl.DateTimeFormat('en-US', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }));
    }
    const p = Object.fromEntries(zoneFormats.get(z).formatToParts(now).map(x => [x.type, +x.value])); return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(now / 6e4) * 6e4) / 6e4); };
  const span = m => `${Math.floor(m / 60) ? `${Math.floor(m / 60)} hour${Math.floor(m / 60) === 1 ? '' : 's'}` : ''}${m % 60 ? `${m >= 60 ? ' ' : ''}${m % 60} minutes` : ''}`;
  function clock(place, now) {
    if (Object.hasOwn(WIDE, place)) return `It depends where: ${WIDE[place].map(c => { const z = zone(c.toLowerCase()); return `**${c}** ${there(z, now)} (${dayIn(z, now)})`; }).join(', ')}.`;
    const z = zone(place); if (!z) return null; const d = off(z, now) - off('Asia/Singapore', now), n = place.length < 4 ? place.toUpperCase() : cap(place);
    return z === 'Asia/Singapore' ? `It is ${there(z, now)} in Singapore.` : `It is **${there(z, now)}** in ${n}, on ${dayIn(z, now)}. That is ${d ? `${span(Math.abs(d))} ${d > 0 ? 'ahead of' : 'behind'}` : 'the same time as'} Singapore.`;
  }
  const pick = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
  const hcf = (a, b) => b ? hcf(b, a % b) : a;
  function roundedAdjustment(price,rate){
    if(/\.\d{3}/.test(price)||/\.\d{5}/.test(rate))return null;
    const cents=Math.round(val(price)*100), factor=Math.round(val(rate)*10000);
    if(cents>1e11||factor>1e8||!Number.isSafeInteger(cents*factor+500000))return null;
    return {cents,change:Math.floor((cents*factor+500000)/1000000)};
  }
  function datedTime(s) {
    const m = s.match(/^(?:convert |what is |what's )?(\d{1,2})(?::(\d{2}))?\s*(am|pm)? (?:in )?([a-z .'-]{1,48}?) (?:to|in) ([a-z .'-]{1,48}?) on (\d{4}-\d{2}-\d{2})[?.!]?$/i);
    if (!m) return null;
    const [, hour, minute = '00', period, from, to, date] = m;
    const midnight = Date.parse(date + 'T00:00:00Z');
    if (!Number.isFinite(midnight) || new Date(midnight).toISOString().slice(0, 10) !== date ||
        +minute > 59 || (period ? +hour < 1 || +hour > 12 : +hour > 23))
      return 'Please check the clock time and calendar date.';
    const resolve = name => /^kolkata$/i.test(name) ? 'Asia/Kolkata' : /^utc$/i.test(name) ? 'UTC' : zone(name.toLowerCase());
    const src = resolve(from), dst = resolve(to);
    if (!src || !dst) return 'Which city should I use for ' + (!src ? from : to) + '?';
    const h = period ? +hour % 12 + (/pm/i.test(period) ? 12 : 0) : +hour;
    const wall = midnight + (60 * h + +minute) * 60000;
    // Try offsets on both sides of a transition and retain only real local times.
    const offsets = new Set([-1, 0, 1].map(day => off(src, wall + day * 86400000)));
    const times = [...offsets].map(o => wall - o * 60000)
      .filter(t => t + off(src, t) * 60000 === wall).sort((a, b) => a - b);
    if (!times.length) return `That time does not exist in ${from} on ${date} because the clocks move forward.`;
    const results = times.map(t => {
      const offset = off(dst, t);
      const local = new Date(t + offset * 60000).toISOString().slice(0, 16).replace('T', ' ');
      const delta = new Date(Math.abs(offset) * 60000).toISOString().slice(11, 16);
      return `${local} (UTC${offset < 0 ? '-' : '+'}${delta})`;
    });
    return (times.length > 1 ? `That time occurs twice in ${from}. ` : '') + to + ': ' + results.join(' or ');
  }

  function exact(q, now = new Date()) {
    const s = String(q ?? '').trim(); if (!s) return null;
    const converted = datedTime(s); if (converted) return converted;
    const t = tidy(s), T = "([\\d,]*\\.?\\d+)"; let m;
    if (/\b\d+!\s*\??$/.test(s) && (m = s.match(/(\d{1,3})!\s*\??$/)) && new RegExp(`^${what}\\d+$`).test(t) || (m = t.match(new RegExp(`^${what}(?:factorial of )?(\\d{1,3})(?: factorial)$`)) || t.match(new RegExp(`^${what}factorial of (\\d{1,3})$`)))) {
      const n = +m[1]; if (n > 170) return null; let r = 1n; for (let i = 2n; i <= n; i++) r *= i; const s = String(r).replace(/\B(?=(\d{3})+$)/g, ','); return `${n}! = ${s}${n > 1 && n < 9 ? `\n\nWorking: ${Array.from({ length: n }, (_, i) => n - i).join(' × ')}` : ''}`;
    }
    if (m = t.match(new RegExp(`^${what}(?:(square|cube) root (?:of )?|(sqrt|√) ?(?:of )?\\(?)(-?[\\d,]*\\.?\\d+)\\)?$`))) { const n = val(m[3]); if (m[1] !== 'cube' && n < 0) return null; const r = m[1] === 'cube' ? Math.cbrt(n) : Math.sqrt(n), whole = Number.isInteger(+r.toPrecision(12)); return `The ${m[1] === 'cube' ? 'cube' : 'square'} root of ${num(n)} is ${whole ? num(r) : 'about ' + num(r, 4)}.`; }
    if (m = t.match(new RegExp(`^${what}${T} (squared|cubed|(?:raised )?to the (?:power (?:of )?)?(\\d+)(?:th|st|nd|rd)?(?: power)?)$`))) { const p = m[2] === 'squared' ? 2 : m[2] === 'cubed' ? 3 : +m[3]; return `${num(val(m[1]))}^${p} = ${num(val(m[1]) ** p)}`; }
    if (m = t.match(new RegExp(`^(?:which|what)(?: one| number)? is (?:the )?(bigger|larger|greater|higher|more|smaller|less|lower)[,:]? ${T} (?:or|and|vs|versus) ${T}$`)) || t.match(new RegExp(`^is ${T} (bigger|larger|greater|higher|more|smaller|less|lower) than ${T}$`))) {
      const is = /^is/.test(t), word = is ? m[2] : m[1], A = is ? m[1] : m[2], B_ = m[3], a = val(A), b = val(B_), up = !/small|less|low/.test(word), win = a === b ? '' : (a > b) === up ? A : B_, dp = Math.max(...[A, B_].map(s => (s.split('.')[1] || '').length));
      return a === b ? 'They are equal.' : `${is ? win === A ? 'Yes. ' : 'No. ' : ''}**${win}** is ${word}.${dp ? ` With the same number of decimals it is ${a.toFixed(dp)} against ${b.toFixed(dp)}.` : ''}`;
    }
    if (m = t.match(/^how many (?:times (?:does|is) )?(?:the )?(?:letter )?["']?([a-z])["']?(?:'?s)? (?:letters? )?(?:are |is )?(?:there )?(?:in|appears? in) (?:the word )?["']?([a-z]{2,40})["']?$/)) { const n = m[2].split(m[1]).length - 1; return `${n ? `There ${n === 1 ? 'is' : 'are'} **${n}**` : 'None'}: ${[...m[2]].map(c => c === m[1] ? `**${c.toUpperCase()}**` : c).join('-')}`; }
    if (m = t.match(/^how many (letters|vowels|syllables|characters) (?:are |is )?(?:there )?in (?:the word )?["']?([a-z]{2,40})["']?$/)) { if (m[1] === 'syllables') return null; const n = m[1] === 'vowels' ? m[2].match(/[aeiou]/g)?.length || 0 : m[2].length; return `“${m[2]}” has ${n} ${m[1]}.`; }
    if (m = t.match(/^(?:how (?:do (?:you|i) )?(?:to )?)?spell (?:the word )?["']?([a-z]{3,30})["']? backwards$|^(?:reverse|spell backwards) (?:the word )?["']?([a-z]{3,30})["']?$/)) return `“${m[1] || m[2]}” backwards is “${[...(m[1] || m[2])].reverse().join('')}”.`;
    if (m = t.match(new RegExp(`^${what}(average|mean|median|sum|total|range) (?:of |for )?(?:these numbers:? ?|:)?((?:-?[\\d.]+(?:,? and |, ?| ))+-?[\\d.]+)$`))) {
      const l = m[2].match(/-?\d*\.?\d+/g).map(Number), s = l.reduce((a, b) => a + b, 0), o = [...l].sort((a, b) => a - b), k = o.length >> 1; const r = /sum|total/.test(m[1]) ? s : m[1] === 'median' ? o.length % 2 ? o[k] : (o[k - 1] + o[k]) / 2 : m[1] === 'range' ? o.at(-1) - o[0] : s / l.length;
      return `The ${m[1]} is ${num(r, 4)}.\n\nWorking: ${m[1] === 'median' ? `in order, ${o.join(', ')}` : m[1] === 'range' ? `${o.at(-1)} − ${o[0]}` : /sum|total/.test(m[1]) ? l.join(' + ') : `(${l.join(' + ')}) ÷ ${l.length} = ${num(s)} ÷ ${l.length}`}`;
    }
    const amount=String.raw`((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|\.\d+)`;
    if (/^(?:split|divide) /.test(t) && (m=t.match(new RegExp(String.raw`^(?:split|divide) (?:the bill of )?\$${amount} (?:between|among|by) (\d{1,4})(?: people| friends| persons)?(?: (?:with|plus) (?:a |an )?${amount} ?(?:%|percent) tip)?$`)))) {
      const count=Number(m[2]), rate=m[3]||'0';
      if(!count)return 'How many people are sharing the bill?';
      const bill=roundedAdjustment(m[1],rate);
      if(!bill)return null;
      const {cents,change:tip}=bill, total=cents+tip;
      const base=Math.floor(total/count), extra=total%count;
      const money=value=>'$'+(value/100).toFixed(2);
      const share=(n,value)=>n+(n===1?' person pays ':' people pay ')+money(value)+(n===1?'':' each');
      const shares=extra?[share(extra,base+1),share(count-extra,base)]:[share(count,base)];
      return shares.join(' and ')+'.\nTotal: '+money(total)+(m[3]?' (tip: '+money(tip)+')':'')+'.';
    }
    if (m = t.match(new RegExp(`^${what}${amount} ?(?:%|percent) (off|discount (?:on|off|for)|tip (?:on|for)) (?:of )?(\\$?)${amount}$`))) {
      const rate=val(m[1]), tip=m[2].startsWith('tip'), price=val(m[4]);
      if(!Number.isFinite(rate)||!Number.isFinite(price))return null;
      if(!tip&&rate>100)return 'A discount cannot exceed 100%.';
      // Round the adjustment once so both amounts reconcile, even at half a cent.
      const bill=roundedAdjustment(m[4],m[1]);
      if(!bill)return null;
      const {cents,change}=bill;
      const money=n=>m[3]&&n%100 ? '$'+(n/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}) : m[3]+num(n/100,2);
      return tip ? `Tip: ${money(change)}. Total: ${money(cents+change)}.`
        : `${money(cents-change)}. You save ${money(change)}.`;
    }
    if (m = t.match(new RegExp(`^${what}(?:percentage|percent|%) change from \\$?${amount} to \\$?${amount}$`))) {
      const start=val(m[1]),end=val(m[2]);
      if(!start)return 'Percentage change is undefined when the starting value is zero.';
      const change=(end-start)/start*100;
      if(!Number.isFinite(change))return null;
      return `Percentage change: ${num(change,2)}%.`;
    }
    if (m = t.match(new RegExp(`^${what}(?:percent(?:age)?|%) (?:of ${T} is ${T}|is ${T} (?:out )?of ${T})$`)) || t.match(new RegExp(`^()()${T} (?:is what (?:percent(?:age)?|%) of|(?:out of|over) ) ?${T}(?: (?:in|as (?:a )?) ?(?:percent(?:age)?|%))?$`))) { const n = val(m[2] || m[3]), of = val(m[1] || m[4]); if (of) return `${num(n)} out of ${num(of)} is ${num(n / of * 100, 2)}%.`; }
    if (m = t.match(new RegExp(`^(?:increase|decrease|add|reduce) ${T} (?:by )${T} ?%$`))) { const up = /^(?:inc|add)/.test(t), a = val(m[1]), p = val(m[2]); return `${num(a)} ${up ? 'plus' : 'minus'} ${num(p)}% is ${num(a * (1 + (up ? p : -p) / 100), 4)}.`; }
    if (m = t.match(/^(?:convert |change |turn )?(-?[\d,]*\.?\d+) ?([a-z°/² ]{1,20}?) (?:to|in|into|as|equals? how many) ([a-z°/²0-9 ]{1,20})$/) || (m = t.match(/^how many ([a-z²/ ]{1,20}?) (?:are |is )?(?:there )?(?:in|is|are|equals?) (?:an? |one )?(-?[\d,]*\.?\d*) ?([a-z²/ ]{1,20})$/)) && [0, m[2] || '1', m[3], m[1]]) {
      const base = { binary: 2, hex: 16, hexadecimal: 16, octal: 8 }[m[3]]; if (base && !m[2].trim() && Number.isInteger(+m[1])) return `${m[1]} in ${m[3]} is ${(+m[1]).toString(base).toUpperCase()}.`;
      const r = convert(val(m[1]), m[2].trim(), m[3].trim()); if (r) return r;
    }
    if (m = t.match(/^(?:convert )?(?:what(?:'s| is|s) )?(\d+) (?:to|in|into) (binary|hex(?:adecimal)?|octal)$/)) return `${m[1]} in ${m[2]} is ${(+m[1]).toString({ b: 2, h: 16, o: 8 }[m[2][0]]).toUpperCase()}.`;
    if (m = t.match(/^(?:convert )?(?:what(?:'s| is|s) )?(?:binary )?([01]{2,40})(?: (?:from )?binary)? (?:to|in|into) decimal$/)) return `${m[1]} in decimal is ${num(parseInt(m[1], 2))}.\n\nWorking: ${[...m[1]].map((b, i) => b === '1' ? 2 ** (m[1].length - 1 - i) : 0).filter(Boolean).join(' + ')}`;
    if (m = t.match(/^is (\d{1,12}) (?:a )?prime(?: number)?$/)) { const n = +m[1]; let f = n < 2 ? 1 : 0; for (let i = 2; i * i <= n && !f; i++) if (n % i === 0) f = i; return f ? n < 2 ? `No. Prime numbers start from 2.` : `No. ${num(n)} = ${num(f)} × ${num(n / f)}.` : `Yes, ${num(n)} is prime. Only 1 and ${num(n)} divide it.`; }
    if (m = t.match(new RegExp(`^${what}(?:list )?(?:all )?(?:the )?factors of (\\d{1,7})$`))) { const n = +m[1], l = []; for (let i = 1; i <= n; i++) if (n % i === 0) l.push(i); return `The factors of ${num(n)} are ${l.join(', ')}.`; }
    if (m = t.match(new RegExp(`^${what}(hcf|gcd|gcf|lcm|highest common factor|greatest common (?:divisor|factor)|lowest common multiple|least common multiple) (?:of |for )?(\\d+)(?: and |, ?| )(\\d+)$`))) { const a = +m[2], b = +m[3], h = hcf(a, b), low = /^l/.test(m[1]); return `The ${low ? 'lowest common multiple' : 'highest common factor'} of ${a} and ${b} is ${num(low ? a * b / h : h)}.`; }
    if (/^(?:flip|toss)(?: a)? coin$|^heads or tails$/.test(t)) return pick(2) ? 'Heads.' : 'Tails.';
    if (m = t.match(/^(?:roll|throw) (?:a |an |one |(two|2) )?(?:die|dice)$/)) { const a = 1 + pick(6), b = 1 + pick(6); return m[1] ? `${a} and ${b}, so ${a + b}.` : `You rolled a ${a}.`; }
    if (m = t.match(/^(?:give me |pick |choose |generate |say )?(?:a |any )?(?:random )?number (?:between|from) (\d+) (?:and|to|-) (\d+)$/)) { const a = Math.min(m[1], m[2]), b = Math.max(m[1], m[2]); return `${num(a + pick(b - a + 1))}`; }
    if (m = t.match(/^what(?:'s| is|s) the time (?:now )?in (.+?)(?: (?:right )?now)?$/) || t.match(/^what time is it (?:now )?in (.+?)(?: (?:right )?now)?$/) || t.match(/^(?:current |the )?(?:time|local time) (?:now )?in (.+?)(?: (?:right )?now)?$/)) return clock(m[1], now);
    if (m = t.match(new RegExp(`^${what}time difference (?:between|from|of) (.+?) (?:and|to|vs) (.+)$`))) { const a = zone(m[1]), b = zone(m[2]); if (!a || !b) return null; const d = off(b, now) - off(a, now), [x, y] = [m[1], m[2]].map(p => p.length < 4 ? p.toUpperCase() : cap(p)); return d ? `${y} is ${span(Math.abs(d))} ${d > 0 ? 'ahead of' : 'behind'} ${x}. It is ${there(a, now)} in ${x} and ${there(b, now)} in ${y} now.` : `${x} and ${y} have the same time.`; }
    return equation(t);
  }
  function imageDimensions(q) {
    if (typeof q !== 'string' || !/aspect ratio|how (?:wide|tall)/i.test(q)) return null;
    const s = q.trim().replace(/[?.!]+$/, '');
    const ratio = s.match(/^(?:what(?:'s| is) (?:the )?)?aspect ratio (?:of|for) (\d{1,6})\s*(?:x|×|by)\s*(\d{1,6})(?:\s*(?:px|pixels?))?$/i);
    const size = ratio || s.match(/^how (wide|tall) is (\d{1,6})\s*(?:x|×|by)\s*(\d{1,6}) at (\d{1,6})\s*(?:px|pixels?)? (wide|tall)$/i);
    if (!size) return null;
    const [w, h] = (ratio ? ratio.slice(1) : size.slice(2, 4)).map(Number);
    if (!w || !h || (!ratio && !Number(size[4]))) return 'Use positive pixel dimensions.';
    if (ratio) {
      let a = w, b = h;
      while (b) [a, b] = [b, a % b];
      return `${w / a}:${h / a} (width to height).`;
    }
    if (size[1].toLowerCase() === size[5].toLowerCase()) return null;
    const n = Number(size[4]);
    const [width, height] = /^wide$/i.test(size[5]) ? [n, Math.round(n * h / w)] : [Math.round(n * w / h), n];
    if (!width || !height) return 'Choose a larger size so both dimensions reach at least one pixel.';
    return `${width} × ${height} px (width × height, rounded to the nearest pixel).`;
  }

  const F = window.aiFacts, first = F.sum; F.sum = (q, now) => imageDimensions(q) || first(q, now) || exact(q, now);

  /* ---------- 2. live answers ---------- */
  const url = (u, p) => u + '?' + new URLSearchParams(p), kept = new Map();
  async function get(u, signal, mins = 10) {
    const k = kept.get(u); if (k && Date.now() - k.at < mins * 6e4) return k.v; const cut = AbortSignal.timeout(7000);
    const r = await fetch(u, { signal: signal && AbortSignal.any ? AbortSignal.any([signal, cut]) : cut }); if (!r.ok) throw Error(String(r.status)); const v = await r.json(); kept.set(u, { v, at: Date.now() }); return v;
  }
  const SKY = [[0, 'clear sky'], [1, 'mostly clear'], [2, 'partly cloudy'], [3, 'cloudy'], [45, 'fog'], [51, 'light drizzle'], [55, 'drizzle'], [61, 'light rain'], [63, 'rain'], [65, 'heavy rain'], [71, 'snow'], [77, 'snow'], [80, 'light showers'], [81, 'showers'], [82, 'heavy showers'], [85, 'snow showers'], [95, 'thunderstorms']], sky = c => SKY.findLast(x => x[0] <= c)?.[1] || 'mixed weather';
  const HOT = '(?:rain(?:ing|y)?|hot|cold|warm|cool|humid|sunny|cloudy|windy|storm(?:ing|y)?|thunderstorms?|haz[ey])', WHEN = '(?:today|tomorrow|tonight|now|right now|later|outside|(?:this|next) (?:week|weekend|morning|afternoon|evening)|on (?:mon|tues|wednes|thurs|fri|satur|sun)day)';
  const WET = RegExp(`^(?:the )?(?:weather|forecast|temperature|psi|haze)$|\\b(?:weather|forecast|temperature) (?:in|at|for|like|here|${WHEN})\\b|\\b(?:how(?:'s| is|s)|what(?:'s| is|s)) the (?:weather|temperature|forecast)\\b|\\b(?:will|is|does|gonna|going to) (?:it )?(?:it |still |be |going to |gonna |to )*${HOT}\\b(?! (?:for|to|the|than|water|good|bad))|\\bhow (?:hot|cold|warm|humid) (?:is|will) it\\b|\\b(?:need|bring|take|carry) (?:an |my |the )?umbrella\\b|^(?:any )?(?:rain|haze|thunderstorms?)\\b.* ?${WHEN}$|\\b${HOT} ${WHEN}$`, 'i');
  async function weather(q, signal) {
    const t = tidy(q); if (!WET.test(t) || t.split(' ').length > 14 || /\b(?:why|how (?:does|do|is|are)|explain|causes?|climate|model|dataset|python|code|predict(?:ion|ing)?|boil\w*|melt\w*|body|cpu|laptop|phone|oven|sales|meaning|define|gradient|food|soup|coffee|tea|water|write|story|poem|girl|guy)\b/.test(t)) return null;
    let place = (t.match(/\b(?:in|at|for) ((?!the (?:morning|afternoon|evening)|today|tomorrow|celsius)[a-z][a-z .'-]{1,30}?)(?= (?:today|tomorrow|now|right now|this|next|tonight|on)\b|$)/)?.[1] || '').replace(/^the /, '').replace(/ (?:like)$/, '');
    let at = { name: 'Singapore', latitude: 1.3521, longitude: 103.8198 };
    if (place && !/^(?:sg|singapore)$/.test(place)) { const r = (await get(url('https://geocoding-api.open-meteo.com/v1/search', { name: place, count: 1, language: 'en' }), signal, 9999)).results?.[0]; if (!r) return null; at = r; }
    const w = await get(url('https://api.open-meteo.com/v1/forecast', { latitude: at.latitude, longitude: at.longitude, timezone: 'auto', forecast_days: 7, current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code', daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max', hourly: 'precipitation_probability' }), signal), D = w.daily, C = w.current;
    const day = i => new Date(D.time[i] + 'T12:00').toLocaleDateString('en-SG', { weekday: 'long' }), line = i => `${sky(D.weather_code[i])}, ${Math.round(D.temperature_2m_min[i])} to ${Math.round(D.temperature_2m_max[i])}°C, ${D.precipitation_probability_max[i]}% chance of rain`;
    const wet = i => { const a = w.hourly.precipitation_probability.slice(i * 24, i * 24 + 24).map((p, h) => [p, h]).filter(([, h]) => i || h >= +C.time.slice(11, 13)), top = a.reduce((x, y) => y[0] > x[0] ? y : x, [0, 0]); return top[0] >= 40 ? ` Rain is most likely around ${top[1] % 12 || 12} ${top[1] < 12 ? 'am' : 'pm'}.` : ''; };
    const ask = /\b(?:rain|umbrella)/.test(t), tell = i => ask ? (D.precipitation_probability_max[i] >= 60 ? 'Yes, most likely. ' : D.precipitation_probability_max[i] >= 30 ? 'Maybe. ' : 'Not likely. ') : '', help = i => D.precipitation_probability_max[i] >= 50 ? ' Take an umbrella.' : '', where = at.name + (at.country && at.country !== at.name ? ', ' + at.country : '');
    let a; const named = D.time.findIndex((_, i) => i && t.includes(day(i).toLowerCase()));
    if (/\b(?:week|7 days?|next few days|weekend)\b/.test(t)) { const l = D.time.map((_, i) => i).filter(i => !/weekend/.test(t) || /^S/.test(day(i))); a = `Here is ${where}${/weekend/.test(t) ? ' this weekend' : ' for the next 7 days'}:\n${l.map(i => `- **${i ? day(i) : 'Today'}:** ${line(i)}`).join('\n')}`; }
    else if (/\btomorrow\b/.test(t) || named > 0) { const i = named > 0 ? named : 1; a = `${tell(i)}${named > 0 ? day(i) : 'Tomorrow'} in ${where}: ${line(i)}.${wet(i)}${help(i)}`; }
    else a = `${tell(0)}It is ${Math.round(C.temperature_2m)}°C in ${where} now with ${sky(C.weather_code)}${Math.abs(C.apparent_temperature - C.temperature_2m) >= 2 ? `, and it feels like ${Math.round(C.apparent_temperature)}°C` : ''}. Today: ${line(0)}.${wet(0)}${help(0)}`;
    return { a, by: 'Open-Meteo', src: [{ t: 'Weather forecast for ' + where, u: 'https://open-meteo.com/', s: 'open-meteo.com', k: 'web', x: a }], next: ['Will it rain tomorrow?', 'What about this week?'].map(x => place ? x.replace('?', ` in ${at.name}?`) : x), kind: 'weather' };
  }
  const MONEY = { dollar: 'SGD', 'singapore dollar': 'SGD', sing: 'SGD', 'us dollar': 'USD', 'american dollar': 'USD', euro: 'EUR', yen: 'JPY', 'japanese yen': 'JPY', ringgit: 'MYR', rm: 'MYR', 'malaysian ringgit': 'MYR', pound: 'GBP', 'british pound': 'GBP', won: 'KRW', 'korean won': 'KRW', yuan: 'CNY', rmb: 'CNY', 'chinese yuan': 'CNY', renminbi: 'CNY', baht: 'THB', 'thai baht': 'THB', rupee: 'INR', 'indian rupee': 'INR', rupiah: 'IDR', peso: 'PHP', 'philippine peso': 'PHP', dong: 'VND', 'taiwan dollar': 'TWD', ntd: 'TWD', 'hong kong dollar': 'HKD', 'hk dollar': 'HKD', 'australian dollar': 'AUD', 'aussie dollar': 'AUD', 'canadian dollar': 'CAD', 'swiss franc': 'CHF', franc: 'CHF', dirham: 'AED' };
  const coin = s => { s = s.trim().replace(/^the /, ''); const one = s.replace(/s$/, ''); return MONEY[s] || MONEY[one] || (/^[a-z]{3}$/.test(s) ? s.toUpperCase() : ''); };
  async function money(q, signal) {
    const t = tidy(q).replace(/\$(\d)/g, '$1').replace(/^(?:exchange rate |rate )(?:of |for |from )?/, '').replace(/ (?:exchange )?rate(?: (?:now|today))?$| (?:now|today)$/, ''); let m = t.match(/^(?:convert |change |how much is |what(?:'s| is|s) )?([\d,]*\.?\d+)? ?([a-z ]{2,18}?) (?:to|in|into|against|vs) ([a-z ]{2,18})$/); if (!m) return null;
    const a = coin(m[2]), b = coin(m[3]); if (!a || !b || a === b) return null; const r = await get('https://open.er-api.com/v6/latest/' + a, signal, 120), rate = r.rates?.[b]; if (!rate) return null; const n = m[1] ? val(m[1]) : 1, out = n * rate, f = x => num(x, x < 1 ? 4 : 2);
    return { a: `${f(n)} ${a} is about **${f(out)} ${b}**.\n\n1 ${a} = ${num(rate, 4)} ${b}, updated ${new Date(r.time_last_update_unix * 1000).toLocaleDateString('en-SG', { day: 'numeric', month: 'long' })}. Banks and money changers give a slightly different rate.`, by: 'ExchangeRate-API', src: [{ t: `${a} exchange rates`, u: 'https://www.exchangerate-api.com', s: 'exchangerate-api.com', k: 'web', x: `1 ${a} = ${rate} ${b}` }], next: [`How much is 1 ${b} in ${a}?`], kind: 'money' };
  }
  const COINS = { bitcoin: 'bitcoin', btc: 'bitcoin', ethereum: 'ethereum', eth: 'ethereum', solana: 'solana', sol: 'solana', dogecoin: 'dogecoin', doge: 'dogecoin', xrp: 'ripple', ripple: 'ripple', cardano: 'cardano', bnb: 'binancecoin' };
  async function crypto_(q, signal) {
    const t = tidy(q), m = t.match(/^(?:what(?:'s| is|s) (?:the )?|how much is (?:one |1 |a )?|current )?(?:price of )?(bitcoin|btc|ethereum|eth|solana|sol|dogecoin|doge|xrp|ripple|cardano|bnb)(?: (?:price|worth|cost|value))?(?: (?:now|today|right now|in (?:sgd|usd)))*$/); if (!m || !/price|worth|how much|cost|value|now|today/.test(t)) return null;
    const id = COINS[m[1]], r = (await get(url('https://api.coingecko.com/api/v3/simple/price', { ids: id, vs_currencies: 'sgd,usd', include_24hr_change: 'true' }), signal, 2))[id]; if (!r) return null; const c = r.sgd_24h_change || 0;
    return { a: `One ${cap(id === 'binancecoin' ? 'BNB' : id === 'ripple' ? 'XRP' : id)} is about **S$${num(r.sgd, r.sgd < 1 ? 4 : 0)}** (US$${num(r.usd, r.usd < 1 ? 4 : 0)}) now, ${Math.abs(c) < .05 ? 'about the same as' : `${c > 0 ? 'up' : 'down'} ${num(Math.abs(c), 1)}% from`} a day ago.`, by: 'CoinGecko', src: [{ t: cap(id) + ' price', u: 'https://www.coingecko.com/en/coins/' + id, s: 'coingecko.com', k: 'web', x: `S$${r.sgd}` }], next: ['Why does its price change so much?'], kind: 'price' };
  }
  async function meaning(q, signal) {
    const t = tidy(q), m = t.match(/^(?:define|definition of|(?:what(?:'s| is|s) the )?(?:meaning|definition) of|what does) (?:the word )?["']?([a-z-]{3,24})["']?(?: means?)?$/) || t.match(/^(?:what(?:'s| is|s| are) (?:a |some |the )?)?(synonym|antonym|opposite|another word)s? (?:of|for|to) ["']?([a-z-]{3,24})["']?$/); if (!m || /^(?:it|this|that|life|love)$/.test(m[2] || m[1])) return null;
    if (m[2]) { // other words and opposites
      const up = /syn|another/.test(m[1]), l = (await get(url('https://api.datamuse.com/words', { [up ? 'rel_syn' : 'rel_ant']: m[2], max: 30, md: 'f' }), signal, 999)).sort((a, b) => +(b.tags?.at(-1)?.slice(2) || 0) - +(a.tags?.at(-1)?.slice(2) || 0)).slice(0, 7).map(x => x.word); if (!l.length) return null;
      return { a: `${up ? 'Other words for' : 'The opposite of'} **${m[2]}**: ${l.join(', ')}.`, by: 'Datamuse', src: [{ t: `Words for “${m[2]}”`, u: 'https://www.datamuse.com/api/', s: 'datamuse.com', k: 'web', x: l.join(', ') }], next: [`Use ${l[0]} in a sentence`, `What does ${l[0]} mean?`], kind: 'word' };
    }
    let r; try { r = await get('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(m[1]), signal, 999); } catch { return null; } const e = r?.[0]; if (!e) return null; const w = e.word, src = [{ t: `“${w}” in Wiktionary`, u: 'https://en.wiktionary.org/wiki/' + encodeURIComponent(w), s: 'en.wiktionary.org', k: 'web', x: e.meanings[0]?.definitions[0]?.definition || '' }];
    const l = e.meanings.slice(0, 3).map(x => { const d = x.definitions.find(y => y.example) || x.definitions[0], one = x.definitions[0]; return `- *${x.partOfSpeech}:* ${one.definition}${d === one && one.example ? ` For example: “${one.example}”` : ''}`; }), near = [...new Set(e.meanings.flatMap(x => x.synonyms || []))].slice(0, 5), say = e.phonetic || e.phonetics?.find(p => p.text)?.text;
    return { a: `**${w}**${say ? ` ${say}` : ''}\n${l.join('\n')}${near.length ? `\n\nSimilar words: ${near.join(', ')}.` : ''}`, by: 'Wiktionary', src, next: [`Use ${w} in a sentence`, `What is the opposite of ${w}?`], kind: 'word' };
  }
  /* facts that change or that a small AI gets wrong: from Wikidata */
  const WD = 'https://www.wikidata.org/w/api.php', wd = p => url(WD, { format: 'json', origin: '*', ...p });
  const label = e => e?.labels?.en?.value || e?.labels?.mul?.value || e?.sitelinks?.enwiki?.title || ''; // names of people are often kept once for all languages
  const best = l => { l = (l || []).filter(c => c.mainsnak?.datavalue && c.rank !== 'deprecated'); const top = l.filter(c => c.rank === 'preferred'); return top.length ? top : l.filter(c => !c.qualifiers?.P582).length ? l.filter(c => !c.qualifiers?.P582) : l; };
  const when = v => { const m = /^([+-])0*(\d+)-(\d\d)-(\d\d)/.exec(v?.time || ''); return m && m[1] === '+' && v.precision >= 9 ? { y: +m[2], m: v.precision >= 10 ? +m[3] : 0, d: v.precision >= 11 ? +m[4] : 0 } : null; }, sayDate = x => x.d ? new Date(x.y, x.m - 1, x.d).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' }) : x.m ? new Date(x.y, x.m - 1, 1).toLocaleDateString('en-SG', { month: 'long', year: 'numeric' }) : String(x.y);
  const agent = (n, now) => now.getFullYear() - n.y - (n.m && (now.getMonth() + 1 < n.m || now.getMonth() + 1 === n.m && n.d && now.getDate() < n.d) ? 1 : 0);
  async function thing(text, signal, need) {
    const s = (await get(wd({ action: 'wbsearchentities', search: text, language: 'en', limit: need[0] === 'P569' ? 7 : 4 }), signal, 999)).search || []; if (!s.length) return null; const e = (await get(wd({ action: 'wbgetentities', ids: s.map(x => x.id).join('|'), props: 'claims|labels|descriptions|sitelinks', languages: 'en|mul', sitefilter: 'enwiki' }), signal, 60)).entities; return s.map(x => e[x.id]).find(x => x?.sitelinks?.enwiki && need.some(p => best(x.claims?.[p]).length)) || null;
  }
  async function facts(q, signal, now = new Date()) {
    const t = tidy(q).replace(/^who(?:'s|s) /, 'who is ').replace(/^what(?:'s|s) /, 'what is '); let m, need, out;
    if (m = t.match(/^(?:who is )?(?:the )?(?:current |new )?(president|prime minister|pm|head of state|king|queen|monarch|chancellor|head of government|ceo|chief executive(?: officer)?|boss|mayor|founders?|principal|leader) (?:of |for )(?:the )?([a-z0-9 .&'-]{2,40}?)(?: now| today| right now| currently)?$/) || (m = t.match(/^who is ([a-z0-9 .&-]{2,30}?)'s? (?:current )?(president|prime minister|pm|king|queen|ceo|boss|leader|founder)$/)) && [0, m[2], m[1]] || (m = t.match(/^who (founded|started|created|owns|runs|leads) ([a-z0-9 .&'-]{2,40})$/)) && [0, /found|start|creat/.test(m[1]) ? 'founder' : m[1] === 'owns' ? 'owner' : 'leader', m[2]]) {
      const job = m[1]; need = /president|state|king|queen|monarch/.test(job) ? ['P35', 'P169'] : /minister|pm|chancellor|government|mayor|leader/.test(job) ? ['P6', 'P169'] : /ceo|chief|boss/.test(job) ? ['P169'] : /found/.test(job) ? ['P112'] : /own/.test(job) ? ['P749', 'P127'] : ['P1037', 'P488'];
      const e = await thing(m[2], signal, need); if (!e) return null; const p = need.find(x => best(e.claims[x]).length), ids = best(e.claims[p]).slice(/P112|P127|P749/.test(p) ? 0 : -1).slice(0, 6), v = (await get(wd({ action: 'wbgetentities', ids: ids.map(c => c.mainsnak.datavalue.value.id).join('|'), props: 'labels', languages: 'en|mul' }), signal, 60)).entities, who = ids.map(c => label(v[c.mainsnak.datavalue.value.id])).filter(Boolean); if (!who.length) return null;
      const boss = p === 'P169' && (e.claims.P112 || []).some(c => c.mainsnak.datavalue?.value.id === ids.at(-1).mainsnak.datavalue.value.id), since = !boss && when(ids.at(-1).qualifiers?.P580?.[0]?.datavalue?.value), word = { pm: 'prime minister', ceo: 'CEO', boss: 'CEO', leader: p === 'P169' ? 'CEO' : p === 'P6' ? 'head of government' : 'leader', founder: 'founder', founders: 'founder' }[job] || job, real = p === 'P169' && /president|minister/.test(word) ? 'chief executive' : word;
      out = [e, /P112/.test(p) ? `${label(e)} was founded by **${who.join(', ').replace(/, ([^,]*)$/, ' and $1')}**.` : /P127|P749/.test(p) ? `${label(e)} is owned by **${who.join(', ')}**.` : `**${who[0]}** ${since ? 'has been' : 'is'} the ${real} of ${/^(?:United |Netherlands|Philippines|Maldives|Bahamas|Czech R|European U)/.test(label(e)) ? 'the ' : ''}${label(e)}${since ? ` since ${sayDate(since)}` : ''}.`, /P127|P749/.test(p) ? [`What does ${who[0]} do?`] : [`Tell me more about ${who[0]}`, `How old is ${who[0]}?`]];
    } else if (m = t.match(/^how old is ([a-z][a-z .'-]{3,40})$|^what is ([a-z][a-z .'-]{3,40}?)'s? age$|^when (?:was|is) ([a-z][a-z .'-]{3,40}?)(?:'s)? (?:born|birthday)$/)) {
      const n = m[1] || m[2] || m[3]; if (/^(?:my|your|the|this|that|he|she|it|they)\b/.test(n)) return null; const e = await thing(n, signal, ['P569']); if (!e) return null; const b = when(best(e.claims.P569)[0]?.mainsnak.datavalue.value), d = when(best(e.claims.P570)[0]?.mainsnak.datavalue.value); if (!b) return null; const L = label(e);
      out = [e, d ? `**${L}** was born on ${sayDate(b)} and died on ${sayDate(d)}, aged ${d.y - b.y - (d.m && b.m && (d.m < b.m || d.m === b.m && d.d < b.d) ? 1 : 0)}.` : m[3] ? `**${L}** was born on ${sayDate(b)}, so is ${agent(b, now)} now.` : `**${L}** is **${agent(b, now)}**, born on ${sayDate(b)}.`, [`Who is ${L}?`]];
    } else if (m = t.match(/^(?:what is )?(?:the )?(?:current |total )?(population|capital(?: city)?|currency|area|size) (?:of|in) (?:the )?([a-z .'-]{2,40})$|^how many people (?:are |live )?(?:there )?(?:live )?in (?:the )?([a-z .'-]{2,40})$/)) {
      const k = m[3] ? 'population' : m[1], p = /pop/.test(k) ? 'P1082' : /cap/.test(k) ? 'P36' : /cur/.test(k) ? 'P38' : 'P2046', e = await thing(m[3] || m[2], signal, [p]); if (!e) return null; const c = best(e.claims[p]), L = label(e);
      if (p === 'P1082') { const x = c.sort((a, b) => (b.qualifiers?.P585?.[0]?.datavalue?.value.time || '').localeCompare(a.qualifiers?.P585?.[0]?.datavalue?.value.time || ''))[0], y = when(x.qualifiers?.P585?.[0]?.datavalue?.value), n = +x.mainsnak.datavalue.value.amount; out = [e, `${L} has about **${n >= 1e6 ? num(n / 1e6, 2) + ' million' : num(n)}** people${y ? ` (${y.y} figure)` : ''}.`, [`What is the capital of ${L}?`]]; }
      else if (p === 'P2046') { const x = c[0].mainsnak.datavalue.value; if (!/Q712226$/.test(x.unit)) return null; out = [e, `${L} covers about **${num(+x.amount, 1)} km²**.`, [`What is the population of ${L}?`]]; }
      else { const v = (await get(wd({ action: 'wbgetentities', ids: c.slice(0, 3).map(x => x.mainsnak.datavalue.value.id).join('|'), props: 'labels', languages: 'en|mul' }), signal, 60)).entities, l = Object.values(v).map(label).filter(Boolean); if (!l.length) return null; out = [e, `The ${p === 'P36' ? 'capital' : 'currency'} of ${L} is **${l.join(' and ')}**.`, [`What is the population of ${L}?`]]; }
    } else return null;
    const [e, a, next] = out, title = e.sitelinks.enwiki.title; return { a, by: 'Wikidata', src: [{ t: title, u: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(title.replace(/ /g, '_')), s: 'en.wikipedia.org', k: 'web', x: e.descriptions?.en?.value || a.replace(/\*/g, '') }], next, kind: 'fact' };
  }
  /* "and tomorrow?" or "what about Osaka?" after a live answer or a sum is about the same thing */
  function whole(q, last) {
    const m = tidy(q).match(/^(?:and |so |then )*(?:what about |how about |and )?(?:in |on |for )?(.{2,30})$/), was = last && tidy(last); if (!m || !was || !/^(?:and|so|then|what about|how about|in|for)\b/i.test(String(q).trim())) return q; const x = m[1];
    if (WET.test(was) && was.split(' ').length < 15) return /^(?:tomorrow|today|tonight|this week|the week|(?:this |the )?weekend|next week|(?:mon|tues|wednes|thurs|fri|satur|sun)day)$/.test(x) ? `weather ${x.replace(/^the /, 'this ')}${was.match(/ in (?!the )[a-z .'-]+?(?= (?:today|tomorrow|now|this|next)|$)/)?.[0] || ''}` : `weather in ${x}${was.match(/ (?:today|tomorrow|this week|this weekend)$/)?.[0] || ''}`;
    const t = was.match(/^(.*\btime\b.* in |(?:who is )?(?:the )?[a-z ]+ of |how old is )(.+)$/); if (t && x.split(' ').length < 5) return t[1] + x;
    const c = was.match(/^(.*?)([\d,.]+)? ?([a-z]+) (?:to|in|into) ([a-z]+)$/); if (c && coin(x) && coin(c[4])) return `${c[2] || 1} ${c[3]} to ${x}`; return q;
  }
  /* ---------- questions about Revi itself, this chat, and small fun things: the app knows these, an AI would make them up ---------- */
  const JOKES = ['Why don’t programmers like nature? Too many bugs.', 'I told my laptop I needed a break. Now it won’t stop showing me holiday adverts.', 'Why did the student eat his homework? The teacher said it was a piece of cake.', 'There are 10 kinds of people: those who understand binary and those who don’t.', 'My password got rejected for being too weak. So did I, at the gym.', 'Why was the maths book sad? It had too many problems.', 'I would tell you a UDP joke, but you might not get it.', 'Parallel lines have so much in common. It’s a shame they’ll never meet.', 'I asked the librarian for books about paranoia. They whispered, “They’re right behind you.”', 'What’s a computer’s favourite snack? Microchips.', 'I have a joke about overfitting, but it only works on people who have heard it before.', 'Why did the neural network go to therapy? It had too many hidden layers.', 'I’m reading a book about anti-gravity. I can’t put it down.', 'What do you call a fish with no eyes? A fsh.', 'My group project has great teamwork. I do the work and they’re the team.', 'Why do bees have sticky hair? They use honeycombs.', 'I bought shoes from a dealer. I don’t know what he laced them with, but I’ve been tripping all day.', 'Two threads walk into a bar. The barman looks up and says, “Hey, I want don’t conditions race!”', 'What did the ocean say to the beach? Nothing, it just waved.', 'I asked my phone for the quickest way to the exam hall. It said, “Revise.”', 'Why can’t your nose be 12 inches long? Then it would be a foot.', 'I used to hate facial hair, but then it grew on me.', 'A SQL query walks into a bar, goes up to two tables and asks, “May I join you?”', 'What’s orange and sounds like a parrot? A carrot.'];
  const RIDDLES = [['I have cities but no houses, rivers but no water. What am I?', 'A map.'], ['What gets wetter the more it dries?', 'A towel.'], ['The more you take, the more you leave behind. What are they?', 'Footsteps.'], ['What has keys but opens no locks?', 'A piano.'], ['I speak without a mouth and hear without ears. What am I?', 'An echo.'], ['What can travel around the world while staying in a corner?', 'A stamp.'], ['What has a neck but no head?', 'A bottle.'], ['Forward I am heavy, but backward I am not. What am I?', 'A ton.'], ['What word is spelled wrong in every dictionary?', '“Wrong”.'], ['What goes up but never comes down?', 'Your age.'], ['What can you catch but not throw?', 'A cold.'], ['What has many teeth but can’t bite?', 'A comb.']];
  const FUN = ['Octopuses have three hearts, and two of them stop when they swim. That’s one reason they prefer to crawl.', 'Honey doesn’t really spoil. Pots of it found in ancient Egyptian tombs were still edible.', 'A day on Venus is longer than its year. It takes 243 Earth days to spin once and 225 to go round the Sun.', 'Bananas are berries, but strawberries aren’t.', 'Wombat droppings are cube-shaped, which stops them rolling away.', 'The first computer “bug” that got written down as one was a real moth, taped into a logbook in 1947.', 'Sharks are older than trees. They’ve been around for about 400 million years.', 'Hot water can sometimes freeze faster than cold water. It’s called the Mpemba effect, after a Tanzanian student who noticed it while making ice cream.', 'Sea otters hold hands while they sleep so they don’t drift apart.', 'Singapore is one of only three city-states in the world, with Monaco and Vatican City.', 'Your brain uses about 20 watts, less than most light bulbs.', 'There are more ways to shuffle a pack of cards than there are atoms on Earth.'];
  /* a new one each time: goes through the whole list before repeating */
  function deal(name, list) {
    const k = 'rq-revi-' + name; let used = []; try { used = JSON.parse(localStorage.getItem(k)) || []; } catch {} if (!Array.isArray(used)) used = [];
    let free = list.map((_, i) => i).filter(i => !used.includes(i)); if (!free.length) { used = used.slice(-1); free = list.map((_, i) => i).filter(i => !used.includes(i)); }
    const i = free[pick(free.length)]; try { localStorage.setItem(k, JSON.stringify([...used, i])); } catch {} return list[i];
  }
  const own = (a, next = [], ja) => ({ a, ...(ja ? {ja} : {}), by: '', src: [], next, kind: 'chat' }), some = (...l) => l[pick(l.length)];
  // One numeric feature. No model calls or uploads.
  function analyse(mode,raw,query){
    const numeric=v=>/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v)&&Number.isFinite(Number(v));
    const lines=String(raw).split(/\r\n?|\n/).filter(s=>s.trim()||s.includes('\t'));
    if(lines.length>10001)throw Error('Use at most 10,000 rows.');
    const classify=mode==='classification',trend=mode==='prediction';
    if(!classify&&!trend&&mode!=='regression')throw Error('Choose an analysis method.');
    const rows=lines.map(s=>s.split(/[,\t]/).map(v=>v.trim()));
    if(trend&&rows[0]?.length===1&&/^(?:y|value|target)$/i.test(rows[0][0]))rows.shift();
    else if(!trend&&/^(?:x|time|feature)$/i.test(rows[0]?.[0])&&rows[0].length===2&&/^(?:y|value|label|class|target)$/i.test(rows[0][1]))rows.shift();
    if(rows.length<3||rows.length>10000)throw Error('Use 3 to 10,000 observations.');
    if(trend&&rows.some(r=>r.length!==1))throw Error('Use one value per line, or choose regression for pairs.');
    const data=rows.map((r,i)=>{
      if(trend&&r.length===1)r=[String(i+1),r[0]];
      if(r.length!==2||!numeric(r[0])||!r[1]||(!classify&&!numeric(r[1])))throw Error('Check observation '+(i+1)+'. Use '+(classify?'a number and a class label.':'numeric values without missing cells.'));
      return [Number(r[0]),classify?r[1]:Number(r[1])];
    });
    const xs=data.map(r=>r[0]),lo=Math.min(...xs),hi=Math.max(...xs);
    if(!numeric(String(query).trim())&&!(trend&&String(query).trim()===''))throw Error('Enter a numeric target x.');
    const x=trend&&String(query).trim()===''?hi+(hi-xs.at(-2)):Number(query);
    const fmt=n=>{if(!Number.isFinite(n))throw Error('Rescale the values and try again.');return String(Number(n.toPrecision(7)))};
    const n=data.length;
    const out=['# '+(classify?'Classification':trend?'Linear trend prediction':'Linear regression'),'',
      n+' observations · x = '+x+' · observed range '+lo+' to '+hi,''];
    if(classify){
      if(new Set(data.map(r=>r[1])).size<2)throw Error('Provide at least two classes.');
      const distances=data.map(([v,label])=>[Math.abs(v-x),label]).sort((a,b)=>a[0]-b[0]);
      const cutoff=distances[2][0];fmt(distances.at(-1)[0]);
      // Decimal distances can round to opposite sides of the same cutoff.
      const limit=cutoff+4*Number.EPSILON*cutoff;
      const votes=new Map();
      for(const [d,label] of distances)if(d<=limit)votes.set(label,(votes.get(label)||0)+1);
      const ranked=[...votes].sort((a,b)=>b[1]-a[1]);
      const clean=s=>s.replace(/[\\`*_<>[\]]/g,'\\$&');
      out.push('**Predicted class** — '+(ranked[0][1]===ranked[1]?.[1]?'Undecided (tie)':clean(ranked[0][0])),
        '','Three nearest neighbours, including all ties at the cutoff. Votes are not probabilities.','',...ranked.map(([k,v])=>'- '+clean(k)+' · '+v+' votes'));
    }else{
      if(lo===hi)throw Error('Use at least two distinct x values.');
      const sum=f=>data.reduce((s,[a,b])=>s+f(a,b),0);
      // Fit nearby timestamps as offsets so rounding the mean cannot erase small intervals.
      const origin=hi-lo<Math.abs(lo)?lo:0;
      const mx=sum(a=>a-origin)/n,my=sum((a,b)=>b)/n;
      const centered=a=>(a-origin)-mx;
      const xx=sum(a=>centered(a)**2);fmt(xx);
      const slope=sum((a,b)=>centered(a)*(b-my))/xx;
      const predict=a=>my+slope*centered(a);
      const intercept=predict(0);
      const residual=sum((a,b)=>(b-predict(a))**2),total=sum((a,b)=>(b-my)**2);
      fmt(total);
      out.push('**Predicted y** — '+fmt(predict(x)),'','- Least squares slope '+fmt(slope),'- Intercept '+fmt(intercept),
        '- Training R² '+(total?fmt(1-residual/total):'undefined for a constant target'),'- Training RMSE '+fmt(Math.sqrt(residual/n)),
        '','Fit measured on the input rows. Future accuracy has not been tested.');
    }
    if(x<lo||x>hi)out.push('','**Caution** — the target is outside the observed range.');
    return out.join('\n')+'\n';
  }
  function commandText(q){
    return q.trim().replace(/^(?:(?:(?:hey |hi |yo )?revi,?|please|pls|plz|(?:can|could|would) (?:you|u)|help me)\s+)+/i,'').replace(/^gimme\s+/i,'give me ');
  }
  function analysisRequest(q){
    if(typeof q!=='string')return null;
    const request=commandText(q.replace(/\s+/g,' ')).toLowerCase()
      .replace(/[?.!]+$/,'').replace(/(?: please| pls| plz)$/,'').replace(/ for me$/,'')
      .replace(/^i (?:want|need|would like) to /,'')
      .replace(/^(?:do|run|perform|show me|open|start|launch) /,'')
      .replace(/^(?:a|an|the) /,'').replace(/ (?:analysis|tool|panel)$/,'');
    let analysis;
    if(/^(?:linear )?regression$/.test(request))analysis='regression';
    else if(/^(?:classification|classify)$/.test(request))analysis='classification';
    else if(/^(?:(?:linear )?trend |linear )?(?:prediction|predict)$/.test(request))analysis='prediction';
    return analysis?{analysis,name:'analysis.md'}:null;
  }
  function analysisForm(panel,field,mode,download,remember){
    const form=document.createElement('form');
    form.innerHTML='<select aria-label="Method"><option value="prediction">Predict a trend</option><option value="regression">Linear regression</option><option value="classification">Classify by neighbours</option></select><p></p><textarea aria-label="Data rows" required></textarea><input aria-label="Target x" placeholder="Target x" type="text"><button type="submit">Calculate</button><p role="status"></p>';
    panel.querySelector('p').replaceWith(form);
    const select=form.querySelector('select'),data=form.querySelector('textarea'),target=form.querySelector('input'),status=form.querySelector('[role=status]');
    select.value=mode;
    function reset(){
      field.hidden=download.hidden=true;field.value='';remember();status.textContent='';
      const trend=select.value==='prediction',classes=select.value==='classification';
      form.querySelector('p').textContent=trend?'One value per line, equally spaced. An optional first row can say “value”. Leave x blank for the next step.':'Paste one pair per line, separated by commas or tabs. '+(classes?'Use x and a class label.':'Use numeric x and y.');
      data.placeholder=classes?'1,A\n2,A\n5,B\n6,B':trend?'10\n12\n14':'1,10\n2,12\n3,14';
    }
    form.oninput=reset;reset();
    form.onsubmit=e=>{
      e.preventDefault();reset();
      try{field.value=analyse(select.value,data.value,target.value);field.hidden=download.hidden=false;remember();status.textContent='Calculated locally. Review the report below.';field.scrollIntoView({block:'nearest'});}
      catch(err){status.textContent=err.message}
    };
  }
  const formats={
    pptx:'slide|slides|slide deck|presentation|power ?point|pptx?',docx:'(?:microsoft |ms )?word(?: document| doc)?|docx?|document',
    xlsx:'(?:microsoft |ms )?excel(?: sheet| spreadsheet| workbook)?|spreadsheet|xlsx?',csv:'csv|comma[- ]separated(?: values)?',pdf:'(?:printable )?pdf(?: document| copy| version| format)?',txt:'text|plain text|txt',
    py:'python|py',js:'javascript|js',ts:'typescript|ts',html:'html',css:'css',json:'json',sql:'sql',java:'java',cpp:'cpp|c\\+\\+',code:'code|source code'
  };
  // Keep edits tied to the actual chat message. Never serialize them into chat history.
  const previews=new WeakMap();
  const codeTypes=['py','js','ts','html','css','json','sql','java','cpp'];
  const downloadFollow=/^(?!no (?:pptx?|power ?point|download)\b)(?:(?:no|wrong)[, ]+)?(?:i mean(?:t)? |i (?:want|need) |(?:give|show|send|let) me |can i |where(?:'s| is) )?(?:an? |the |my )?(?:(?:actual|real) )?(pptx?|power ?point|download(?: option| link| button| it(?: again)?| again)?|file)(?: file)?(?: please| pls)?[.!?]*$/i;
  function slideTitle(raw){
    const text=raw.replace(/^(?:(?:hey |hi )?revi[, ]+|please |pls |can you |could you |(?:wrong|no)[, ]+|i mean )+/i,'')
      .replace(/\s+/g,' ').replace(/(?: and download it| for (?:me to )?download| please| pls)?[.!?]*$/i,'');
    const named=text.match(/^(?:create|generate|make|give|build|prepare|design) (?:me )?(?:a |an |one )?(?:single )?(?:pptx? slides?|power ?point slides?|power ?point presentation|slides?|presentation|slide deck|pptx?|power ?point)(?: for me)?[.,: ]+(?:with (?:the )?)?(?:title(?:d| is)?|called|named)(?:\s*[:=-]\s*|\s+)(.+)$/i);
    const cover = text.match(/^(?:create|generate|make|give|build|prepare|design) (?:me )?(?:a |one )?title slide (?:for|called|titled) (.+)$/i);
    const match=named||cover
      ||text.match(/^(?:the )?(.{1,120}?)[,. ]+(?:generate|create|make) (?:me )?(?:a )?(?:pptx?|power ?point)(?: slides?)?$/i);
    if(!match)return '';
    // A phrase before “make a PPTX” can be a question or refusal, not a title.
    if(!named&&!cover&&/\b(?:never|not|don['’]?t|can['’]?t|stop|cancel|avoid|instead of|how (?:to|do|can|would|should)|why (?:do|would|should)|should i|can i|could i|would you|is it possible to|without|no need to)\b/i.test(match[1]))return '';
    const title=match[1].replace(/^["“]|["”]$/g,'').trim();
    return title===title.toLowerCase()?title.replace(/\b[a-z]/g,c=>c.toUpperCase()):title;
  }
  function titledSlide(title,reply=''){
    const name=title.replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,80)||'slides';
    const lines=reply.split('\n');
    const heading=lines.find(l=>/^\s*(?:slide )?title\s*:/i.test(l));
    const points=heading?.split(':').slice(1).join(':').trim().toLowerCase()===title.toLowerCase()
      ?lines.filter(l=>/^\s*[-*•] /.test(l)).map(l=>l.replace(/^\s*[-*•] /,'- ')):[];
    return {ext:'pptx',name:name+'.pptx',text:['# '+title,...points,''].join('\n')};
  }
  function presentationRequest(raw,history){
    const title=slideTitle(raw);
    const follow=raw.match(downloadFollow);
    if(!title&&(!follow||/^file[.!?]*$/i.test(raw)))return null;
    const explicit=follow&&/^(pptx?|power ?point)$/i.test(follow[1]);
    for(let i=history.length-1;i>=0;i--){
      const m=history[i];
      if(m.role!=='user')continue;
      const prev=commandText(String(m.content||''));
      const priorTitle=slideTitle(prev);
      if(priorTitle&&(!title||title.toLowerCase()===priorTitle.toLowerCase())){
        const next=history[i+1];
        return titledSlide(priorTitle,next?.role==='assistant'?String(next.content||''):'');
      }
      if(!downloadFollow.test(prev)){
        if(!title&&!explicit){
          const earlier=exportRequest(prev,m.newTopic?[]:history.slice(0,i));
          if(earlier)return earlier;
          if(/\b(?:markdown|md)\b/i.test(prev))return markdownRequest(prev,history.slice(0,i));
        }
        break;
      }
      if(m.newTopic)break;
    }
    if(title)return titledSlide(title);
    if(explicit)return exportRequest('download pptx',history);
    return {message:'Which file do you want? Try “Download PowerPoint”, “Download Word” or “Download CSV”.'};
  }
  function exportRequest(raw,history){
    const match=raw.match(/^(?:create|make|write|export|download|save|give|convert)(?: me)?(?: (?:this|that|it|the (?:last )?(?:answer|response|code)))?(?: as| to| into)? (?:an? )?(?:(blank|new|downloadable) )?\.?([a-z+ ]+?)(?: code)?(?: file)?(?: for me)?(?: to download| that i can download)?(?: please| pls)?[.!?]*(?:[:\n]\s*([\s\S]+))?$/i);
    if(!match)return null;
    const type=Object.keys(formats).find(k=>new RegExp('^(?:'+formats[k]+')$','i').test(match[2]));
    if(!type)return null;
    const prior=history.findLast(m=>m.role==='assistant'&&!m.err&&!m.pending&&typeof m.content==='string'&&!m.content.startsWith('Preview ready.'));
    const source=match[3]??(/^(blank|new)$/i.test(match[1])?'':prior?.content||'');
    const fences=[...source.matchAll(/^```([^\s`]*)[^\n]*\n([\s\S]*?)^```\s*$/gm)];
    const language=f=>Object.keys(formats).find(k=>new RegExp('^(?:'+formats[k]+')$','i').test(f[1]));
    const matching=fences.find(f=>language(f)===type);
    if(codeTypes.includes(type)&&!matching&&fences.some(f=>f[1])){
      return {message:'I couldn’t find a .'+type+' code block in that reply. Which block should I use?'};
    }
    const block=matching||fences.find(f=>!f[1])||fences[0];
    let ext=type;
    if(type==='code')ext=block&&language(block)||'txt';
    if(ext==='code'||['pptx','xlsx','docx','pdf'].includes(ext)&&type==='code')ext='txt';
    const grid=ext==='xlsx'||ext==='csv';
    const text=/^(pptx|pdf|docx|txt)$/.test(type)?source:block?.[2]??source;
    const template=grid?'Column A,Column B\n':ext==='pptx'?'# Presentation\n\n## First slide\n- Main point\n':'';
    return {name:(type==='code'?'code':grid?'table':ext==='pptx'?'slides':'document')+'.'+ext,ext,text:text||template};
  }
  // Skip acknowledgements only. A substantive turn ends the pending export.
  function recentPreview(history){
    for(let i=history.length-1;i>=0;i-=2){
      const reply=history[i];
      if(reply?.role!=='assistant')break;
      const preview=previews.get(reply);
      if(preview)return preview;
      const asked=history[i-1];
      if(asked?.role!=='user'||asked.newTopic||!/^(?:ok(?:ay)?|thanks?(?: a lot)?|thank you|cheers|got it)[.! ]*$/i.test(String(asked.content).trim()))break;
    }
  }
  const formatFollow=new RegExp(
    '^(?:(?:no|wrong|actually),? )?(?:give me|send me|send(?= (?:this|that|it|the file) as )|turn(?= (?:this|that|it|the file) into )|can i (?:get|have)|make|convert|save|export|download|change|switch|i (?:mean|meant|want|need)|actually,?) '+
    '(?:(?:this|that|it|the file) )?(?:(?:as|in|to|into) )?(?:(?:a|an|the) )?(?:actual |real |downloadable )?\\.?('+
    Object.values(formats).join('|')+'|md|markdown)(?: file| version| format| copy)?(?: instead)?(?: please| pls)?[?!.]*$','i');
  function markdownRequest(q,history=[],tasks=()=>window.aiBridge?.openTodos?.()){
    if(typeof q!=='string')return null;
    // Resolve explicit references before looking up a preview or the last reply.
    const raw=commandText(q)
      .replace(/^(?:please |can you |could you )?(?:save|export|download|convert|give me|make|turn|put) (?:this|that|it|the above|(?:your|the|this|that) (?:(?:last|previous) )?(?:answer|response|reply|table|data|code|code block)) (?:as|into|to|in) (?:a |an )?(?:downloadable )?\.?([a-z+ -]+?)(?: file)?(?: please| pls)?[.!?]*$/i,
        (request,format)=>{
          const ext=['docx','xlsx','csv','pdf',...codeTypes].find(key=>new RegExp('^(?:'+formats[key]+')$','i').test(format));
          return ext?'save this as '+ext:request;
        })
      .replace(/^(?:please )?download (?:the |my |these )?slides?(?: please)?[.!?]*$/i,'pptx');
    const boundary=history.findLastIndex(m=>m.newTopic);
    if(boundary>0)history=history.slice(boundary);
    history=recentTopic(history);
    const previous=recentPreview(history);
    if(previous){
      const change=raw.match(formatFollow);
      if(change){
        const target=change[1];
        if(/^(md|markdown)$/i.test(target))return {name:'notes.md',text:previous.text};
        const converted=exportRequest('save as '+target,[]);
        if(converted&&codeTypes.includes(converted.ext)){
          if(codeTypes.includes(previous.ext)&&converted.ext!==previous.ext)return {message:'The preview is a .'+previous.ext+' file. Ask for a rewrite in '+target+' before downloading.'};
          return exportRequest('save as '+target,[{role:'assistant',content:previous.text}]);
        }
        if(converted)return {...converted,text:previous.text};
      }
      const follow=raw.match(downloadFollow);
      if(follow&&!/^file[.!?]*$/i.test(raw)&&(!/^(pptx?|power ?point)$/i.test(follow[1])||previous.ext==='pptx'))return {...previous};
      if(/^(?:save|convert|export|download)\b/i.test(raw))history=[{role:'assistant',content:previous.text}];
    }
    const file=presentationRequest(raw,history)||exportRequest(raw,history);
    if(file)return file;
    const [command,...body]=raw.split(/:\s*|\n/);
    const format=/(?:\bmarkdown\b|\bmd\b)/i.test(command);
    const todo=/\b(?:my (?:checklist|(?:pending|unfinished|remaining|open) items)|to[- ]?do(?: list|s)?|task(?:s| list)?)(?:\s|$|[?.!])/i.test(command);
    const side=/\b(?:beside|side(?:bar)?|side[- ]by[- ]side|next to|panel|split[- ]view)\b/i.test(command);
    if(!/^(?:log|save|write|export|download|create|make|give|show|display|open|put|turn|convert|record)\b/i.test(command)||(!format&&!(todo&&side)))return null;
    const newFile=/^(?:create|make|write|give|download|open)(?: me)? (?:an? )?(?:new |blank |downloadable )?(?:markdown|\.?md)(?: file| document)?(?: for me)?(?: to download| that i can download)?(?: please| pls)?[.!?]*$/i.test(command);
    if(newFile&&!body.length&&/\b(?:blank|new)\b/i.test(command))return {name:'notes.md',text:''};
    if(!newFile&&!todo&&!body.length&&!/\b(?:this|that|it|last|previous|answer|response|reply|log|file|give me|as|into)\b/i.test(command))return null;
    if(/\b(?:tutorial|syntax|guide|example|about|explain)\b/i.test(command)&&!body.length)return null;
    if(/^(?:give|show|display)\b.*\b(?:how to|tips?|definition|reasons?)\b/i.test(command)&&!body.length)return null;
    const inline=body.length?raw.slice(command.length+1).trim():'';
    if(todo&&!inline){
      let rows;
      try{rows=tasks()}catch{return {message:'Your to-do list is unavailable. Try again from Notes.'}}
      if(!Array.isArray(rows))return {message:'I couldn’t read your to-do list. Open Notes and try again.'};
      const entries=rows.filter(n=>n&&!n.done&&typeof n.text==='string'&&n.text.trim()).map(n=>{
        const due=[n.day,n.time].filter(Boolean).join(' ');
        const text=n.text.trim().replace(/[\r\n]+/g,' ').replace(/[\\`*_<>[\]]/g,'\\$&');
        return '- [ ] '+text+(due?' — '+due:'');
      });
      return {name:'to-do.md',text:'# To-do list\n\n'+(entries.join('\n')||'No open tasks.')+'\n',tasks:true};
    }
    if(!format)return null;
    const text=inline||history.findLast(m=>m.role==='assistant'&&!m.content?.startsWith?.('Preview ready. Choose Download .md')&&!m.err&&!m.pending&&typeof m.content==='string'&&m.content.trim())?.content;
    if(!text&&newFile)return {name:'notes.md',text:'# Notes\n\n'};
    if(!text)return {message:'What should I put in the file? Try “Save as Markdown: Meeting notes” or “Export my tasks as Markdown”.'};
    return {name:'notes.md',text:text.trimEnd()+'\n'};
  }
  function markdownPanel(doc,host,reply){
    if(doc.message)return doc.message;
    const panel=document.createElement('dialog');
    panel.className='rv-markdown';
    panel.setAttribute('aria-label','Markdown preview');
    panel.innerHTML='<header><strong></strong><button type="button">Close</button></header><p>Edits here only change the downloaded copy.</p><textarea aria-label="Markdown text" spellcheck="false"></textarea><footer><button type="button">Download .md</button></footer>';
    panel.querySelector('strong').textContent=doc.name;
    const field=panel.querySelector('textarea');
    const download=panel.querySelector('footer button');
    const ext=doc.ext||'md',label='Download .'+ext;
    download.textContent=label;
    if(doc.ext){
      panel.setAttribute('aria-label','File preview');
      field.setAttribute('aria-label','File contents');
      panel.querySelector('p').textContent=ext==='pptx'?'Start each slide with a heading such as ## Overview.':
        /^(csv|xlsx)$/.test(ext)?'Use comma-separated rows or paste a Markdown table.':
        /^(docx|pdf)$/.test(ext)?'Edit the text or Markdown before downloading.':'Review the file before downloading. Code is never run here.';
    }
    field.value=doc.text||'';
    const remember=()=>{
      if(!reply)return;
      if(doc.analysis&&field.hidden){previews.delete(reply);return}
      const source=doc.analysis?{name:doc.name}:doc;
      previews.set(reply,{...source,text:field.value});
    };
    remember();
    field.addEventListener('input',remember);
    if(doc.tasks){
      const list=document.createElement('div');
      list.className='rv-export-tasks';
      const toggle=document.createElement('button');
      toggle.type='button';
      field.before(list,toggle);
      function view(checklist){
        field.hidden=checklist;
        list.hidden=!checklist;
        toggle.textContent=checklist?'Edit Markdown':'Show checklist';
        list.replaceChildren();
        if(!checklist)return;
        const lines=field.value.split('\n');
        lines.forEach((line,i)=>{
          if(!line)return;
          const label=document.createElement('label');
          const match=line.match(/^- \[([ xX])\] (.*)$/);
          if(match){
            const check=document.createElement('input');
            check.type='checkbox';
            check.checked=match[1]!==' ';
            check.onchange=()=>{
              lines[i]=(check.checked?'- [x] ':'- [ ] ')+match[2];
              field.value=lines.join('\n');remember();
            };
            label.append(check,match[2].replace(/\\([\\`*_<>[\]])/g,'$1'));
          }else label.textContent=line.replace(/^# /,'');
          list.append(label);
        });
      }
      toggle.onclick=()=>view(!field.hidden);
      view(true);
    }
    if(doc.analysis){
      panel.setAttribute('aria-label','Data analysis');
      analysisForm(panel,field,doc.analysis,download,remember);
    }
    panel.querySelector('header button').onclick=()=>panel.close();
    const error=document.createElement('p');
    error.setAttribute('role','alert');error.hidden=true;panel.append(error);
    download.onclick=async()=>{
      download.disabled=true;download.textContent='Preparing…';error.hidden=true;
      try{
        const text=field.value;
        remember();
        let blob;
        if(/^(pptx|docx|xlsx|csv|pdf)$/.test(ext)){
          if(!window.reviFiles?.exportBlob)await window.reviExtras?.();
          if(!window.reviFiles?.exportBlob)throw Error('File tools unavailable. Refresh and try again.');
          blob=await window.reviFiles.exportBlob(ext,text);
        }else blob=new Blob([text],{type:ext==='md'?'text/markdown;charset=utf-8':'text/plain;charset=utf-8'});
        if(!panel.open)return;
        const link=document.createElement('a'),url=URL.createObjectURL(blob);
        link.href=url;link.download=doc.name;panel.append(link);link.click();link.remove();
        setTimeout(()=>URL.revokeObjectURL(url),30000);
      }catch(e){error.textContent=e.message||'Could not create the file.';error.hidden=false}
      finally{download.disabled=false;download.textContent=label}
    };
    panel.onclose=()=>panel.remove();
    (host||document.body).append(panel);
    panel.showModal();
    if(doc.analysis)return 'Paste your data and choose Calculate. The report stays on this device.';
    return 'Preview ready. Choose '+label+' to keep '+doc.name+'.';
  }
  function capabilities(q) {
    if(typeof q!=='string'||q.length>180)return null;
    const t=q.toLowerCase().trim().replace(/\s+/g,' ').replace(/[?!.]+$/,'')
      .replace(/^(?:(?:hey |hi |yo )?revi,? )?(?:please |pls )?/,'').replace(/ (?:please|pls|lah)$/,'')
      .replace(/^(what can|how can|can|could) (?:u|revi) /,'$1 you ');
    const site='What can you do on this site?', files='Can you read my files?', device='Can you control my computer?', sensors='Can you see my screen?';
    if(/^(?:what can (?:you|i) do (?:here|(?:on|in|with) (?:this |the )?(?:site|website|app|lockinlah))|how can you help me here)$/.test(t))
      return own('I can help you find pages, review quiz mistakes and plan around your timetable. Try “What classes do I have today?” or “Quiz me on my notes”. With edit access, you can also ask me to add a note or task. Guest access is read-only.',[files,device]);
    if(/^(?:what can you do (?:on|with|to) my (?:system|pc|computer|laptop|device|phone)|(?:can|could|do) you (?:have access to|access|control|use|manage|run commands on|install (?:apps|software) on) my (?:system|pc|computer|laptop|device|phone))$/.test(t))
      return own('I don’t have remote control of your device. I can explain settings and troubleshoot an error you share. I can’t install apps or run system commands for you. Tell me your operating system and what went wrong.',[files,sensors]);
    if(/^(?:what files can you (?:read|see|access)|(?:can|could|do) you (?:have access to|read|see|access|edit|browse|open|change|delete) (?:all )?my (?:local )?(?:files?|folders?|hard drive|downloads))$/.test(t))
      return own('I can use saved study materials, files you attach and supported files in a linked folder. I can’t browse your whole drive. Folder edits need write permission. Relevant text may go to your selected AI provider, so share only what you need.',[device,site]);
    if(/^(?:can|could|do) you (?:(?:see|view|record|hear|use|access|watch) my (?:screen|desktop|camera|webcam|mic|microphone)|(?:see|hear) me)(?: without permission)?$/.test(t))
      return own('I can’t see your screen by default. Attach a screenshot for help with a specific window. Voice and camera features need browser permission. Check the site settings in your browser to review or revoke access.',[device,files]);
    if(/^(?:what (?:can|do) you do(?: for me)?|what are your (?:capabilities|features)|how can you help(?: me)?|what (?:can|could) you help (?:me )?(?:with|do))$/.test(t))
      return own('**Study** — explain a topic or review your mistakes.\n**Plan** — check your timetable or organise tasks.\n**Create** — draft a report, translate text or work through code.\n**Look up** — check weather, news or word meanings.\n**Analyse** — type “Prediction”, “Regression” or “Classification”.\nTry “Export my tasks as Markdown” or “Save the last answer as .md”.',[site,files,device]);
    return null;
  }
  const asksNickname = q => /^(?:what(?:['’]s| is| was) my nickname|what (?:should you|did i ask you to|do you) call me|(?:do you )?remember my nickname)[?!. ]*$/i.test(q.trim());
  function nickname(turns) {
    for (const turn of turns.slice(-40).reverse()) {
      const text = turn?.trim();
      if (!text || text.length > 100) continue;
      if (/^(?:please )?(?:forget my nickname|stop calling me|don['’]t call me|do not call me)\b/i.test(text)) return null;
      const match = text.match(/^(?:(?:actually|please|just|no)[, ]+)*(?:call me|my nickname is|i go by|you can call me) ([\p{L}\p{M}'’-]+(?: [\p{L}\p{M}'’-]+){0,2}?)(?: instead| from now on)?[.!]?$/iu);
      if (match && !/^(?:tomorrow|today|tonight|later|back|now|at|on|when|after|in|a|an|by|the|next|this|maybe|please)\b/i.test(match[1])) return {text,name:match[1]};
    }
    return null;
  }

  function self(q, before = [], now = new Date()) {
    if (asksNickname(String(q))) {
      const nick = nickname(before.map(turn => turn?.q).filter(q => typeof q === 'string'));
      return own(nick ? 'You asked me to call you ' + nick.name + '.' : 'What would you like me to call you?');
    }
    const help=capabilities(q);
    if(help)return help;
    const t = tidy(q), last = before.at?.(-1), said = last?.a || ''; let m;
    if (/^(?:a |an |some |one |me a )?(?:(?:good |funny |random |another |new |more )*jokes?|make me laugh|another one|one more|again)$/.test(t) && (/joke|laugh/.test(t) || JOKES.includes(said))) return own(deal('jokes', JOKES), ['Another one']);
    if (/^(?:a |an |some |one |me a |give me a )?(?:(?:good |random |another |new |easy |hard )*riddles?)$/.test(t) || /^(?:another one|one more|again)$/.test(t) && RIDDLES.some(r => said.includes(r[1]) || said.includes(r[0]))) return own(deal('riddles', RIDDLES)[0], ['I give up', 'Another riddle']);
    if (m = RIDDLES.find(r => said === r[0])) { const key = m[1].toLowerCase().replace(/[^a-z ]/g, '').replace(/^(?:an?|your) /, ''), hit = t.replace(/[^a-z ]/g, '').includes(key.replace(/s$/, '')); if (hit) return own(some('Yes, got it! ', 'Correct! ', 'Yep! ') + m[1], ['Another riddle']); if (/give up|answer|tell me|don'?t know|dunno|idk|no idea/.test(t)) return own(m[1], ['Another riddle']); if (t.split(' ').length < 6 && !/^(?:what|who|how|why|when|where|can|is)\b/.test(t)) return own(some('Not that one. Try again, or say “I give up”.', 'Good guess, but no. Want another try?'), ['I give up']); }
    if (/^(?:a |an |some |one |me a |give me a )?(?:(?:random |another |interesting |cool )*(?:fun |random )facts?)$|^something (?:interesting|cool|random)$/.test(t) || /^(?:another one|one more|again)$/.test(t) && FUN.includes(said)) return own(deal('facts', FUN), ['Another fun fact']);
    if (/^(?:what(?:'s| is|s) my name|who am i|(?:do )?(?:you|u) know my name|(?:do )?(?:you|u) know who i am)$/.test(t)) { const n = window.aiBridge?.person?.() || ''; return own(n ? `You’re ${n}.` : 'You haven’t told me yet. Say “remember that my name is …” and I’ll keep it.'); }
    if (/^(?:what(?:'s| is|s) your name|who (?:are|r) (?:you|u)|introduce yourself|who is revi|what are you)$/.test(t)) return own('I’m Revi, the AI study buddy on LockInLah. I explain things, make sums and code less painful, look up news and weather, and I’m happy to just chat too.', ['What can you do?', 'Tell me a joke'], 'こんにちは。私はレヴィです。ロックインラの学習アシスタントです。勉強やプログラミングのお手伝いをしたり、ニュースや天気を調べたりできます。気軽に話しかけてくださいね。');
    if (/^what (?:can|do) (?:you|u) do$|^what (?:can|could) (?:you|u) help (?:me )?(?:with|do)?$|^how can (?:you|u) help(?: me)?$/.test(t)) return own('Quite a lot:\n- **Study:** explain a topic, use your own notes, quiz you, or go through your wrong answers\n- **Work it out:** maths, units, dates, code and error messages\n- **Look it up:** the web with sources, news, weather, exchange rates and word meanings\n- **Write:** emails, reports, translations, ideas and plans\n- **Remember:** say “remember that …” and I’ll keep it\n- **Just talk:** bad day, good day, or a joke', ['Quiz me on my notes', 'Will it rain today?', 'Tell me a joke'], '勉強や計算、調べもの、文章づくりをお手伝いできます。雑談も大歓迎です。');
    if (/^who (?:made|created|built|developed|programmed|trained) (?:you|u|revi)$|^(?:which|what) (?:ai |language )?(?:model|ai|llm) (?:are (?:you|u)|is this|do you use|you using)(?: using| on| running)?$|^are (?:you|u) (?:chatgpt|gpt|claude|gemini|gemma|siri|copilot|deepseek)$/.test(t)) { const n = window.aiBridge?.name?.() || ''; return own(`I’m Revi. I was built for LockInLah${n ? `, and the AI doing the thinking right now is ${n}` : ''}. You can pick a different AI in Settings.`); }
    const recall=t.replace(/ before (?:that|this)$/,'');
    const mine=/^(?:what did i (?:just |last )?(?:ask|say|type|tell you)(?: you)?(?: just now| earlier| before)?|(?:what was|repeat) my (?:last|previous) (?:question|message))$/.test(recall);
    const yours=/^(?:what did you (?:just |last )?(?:say|reply|answer)(?: just now| earlier| before)?|(?:what was|repeat) your (?:last|previous) (?:answer|response|reply|message))$/.test(recall);
    if(mine||yours){
      const turn=recall===t?last:before.at(-2);
      const message=mine?turn?.q:turn?.a;
      if(!message)return own('I have no earlier exchange available in this topic.');
      return own((mine?'You wrote':'I replied')+' “'+short(message,500)+'”');
    }
    if (/^(?:hi+|hello+|hey+|yo+|hi there|hello there|sup|wassup|what(?:'s| is|s) up|good (?:morning|afternoon|evening)|gm)(?: revi| there| bro)?$/.test(t)) {
      const h = now.getHours(), n = window.aiBridge?.person?.();
      // Pair canned greetings locally so speech never waits for a model translation.
      const [en, ja] = last ? some(
        ['Hey again. What’s next?', 'おかえりなさい。次は？'],
        ['Still here. What do you need?', 'おかえりなさい。ご用は？']
      ) : h < 5 ? some(
        ['Up late? What are we working on?', '夜更かしですね。何をしましょうか？'],
        ['It’s past midnight, so let’s make this quick. What do you need?', '夜更かしですね。手早く済ませましょう。何をしますか？']
      ) : h < 12 ? some(
        ['Morning. What are we tackling today?', 'おはようございます。今日は何に取り組みますか？'],
        ['What’s first today?', 'おはようございます。今日は何から始めますか？']
      ) : h < 18 ? some(
        ['What’s on your mind?', 'こんにちは。何か気になることはありますか？'],
        ['How’s today going?', 'こんにちは。今日はどうですか？']
      ) : some(
        ['How was your day?', 'こんばんは。今日はどうでしたか？'],
        ['What are we doing tonight?', 'こんばんは。今夜は何をしましょうか？']
      );
      return own(last ? en : `Hey${n ? ' ' + n : ''}! ` + en, [], ja);
    }
    if (last && /^(?:thanks?|thank (?:you|u)|thx|ty|tysm|thanks? (?:a lot|so much|very much|bro|man|revi)|thank (?:you|u) (?:so much|very much|revi))$/.test(t)) return own(some('Anytime.', 'No problem!', 'Glad that helped.', 'You’re welcome. Go get it done.'));
    if (/^(?:bye|bye ?bye|goodbye|see (?:you|ya|u)(?: later)?|gn|good ?night|nights?|ttyl)(?: revi)?$/.test(t)) return own(/n(?:igh|$)/.test(t) ? some('Good night. Sleep beats one more chapter.', 'Night! Your notes will still be there tomorrow.') : some('See you! Good luck with whatever’s next.', 'Bye! Come back when you’re stuck, or bored.'));
    const task = t.match(/^(translate|rewrite|rephrase|paraphrase|proofread|summari[sz]e|shorten|check|fix|improve|debug)(?: (?:this|it|that|my|the|these|following|below|code|error|text|essay|sentence|paragraph|email|article|grammar|notes?|to \w+|into \w+|for me|in \w+))*$/);
    if (task && !last) return own(/code|error|debug/.test(t) ? 'Paste the code here, with the error message if there is one, and I’ll find the problem.' : `Paste the text here and I’ll ${task[1]} it.`);
    if (!/```/.test(said) && t.split(' ').length < 14 && !/[`{};=()]|\n/.test(q) && /\b(?:my|this|the) (?:\w+ )?(?:code|program|script) (?:\w+ ){0,3}?(?:not work\w*|n(?:o|')t work\w*|cannot|can'?t|won'?t|doesn'?t|keeps?|has|got|is|gives?|give|crash\w*|error)\b/.test(t) && !/\b(?:error|exception):? \w/.test(t)) return own('Paste the code here, with the error message if there is one, and tell me what it should do. I’ll find what’s wrong.');
    return null;
  }
  const short = (s, n) => { s = String(s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  /* before = this chat so far, as [{q, a}] */
  /* getting around Singapore: worked out by the site's own Direction Map */
  const END = /(?:\s+(?:by (?:the )?(?:mrt|bus|train|public transport)|please|pls|now|today|tonight|in singapore|using (?:the )?(?:mrt|bus)|with (?:the )?(?:mrt|bus)|right now|from here))+$/;
  const NOT_TRIP = /\btrain(?:ing)? (?:a|an|the|my|your|our|this|that|test|model|it|on|with|from scratch)\b|\b(?:route|routing) (?:traffic|requests?|packets?|calls?|messages?)\b|\b(?:neural|network|model|dataset|nginx|node(?:\.?js)?|server|api|endpoint|epochs?|gpu|pytorch|tensorflow|django|flask|express|react|docker|kubernetes|router|url|http)\b/;
  function tripOf(q, before = []) {
    if (NOT_TRIP.test(String(q).toLowerCase())) return null;
    const t = String(q).toLowerCase().replace(/[?!.]+$/, '').trim(), last = before.at(-1), c = s => s.replace(END, '').replace(/^(?:the|my|to)\s+/, '').trim();
    const back = /^(?:i'?m |i am )?(?:at|from|in|starting (?:at|from)) (.{3,40})$/.exec(t), open = back && last && tripOf(last.q); if (open && !open.from) return { from: c(back[1]), to: open.to };
    if (!/\b(?:how|way|route|directions?|get|go|going|travel|bus(?:es)?|mrt|train|take me|bring me)\b/.test(t) || t.length > 110 || /km\/h|\b(?:flights?|fly|speed|drive|driving|grab|taxi|level\s*\d+|lvl\s*\d+|xp|exp|rank|elo|mmr|bronze|silver|gold|platinum|plat|diamond|master|grandmaster|challenger|radiant|immortal|ascendant|iron|beginner|novice|noob|intermediate|advanced|pro|expert|elden ring|valorant|league of legends|chess|ranked|grind\w*)\b/.test(t)) return null;
    let m = /\bfrom (.{2,45}?) to (.{2,45})$/.exec(t); if (m) return { from: c(m[1]), to: c(m[2]) };
    m = /\b(?:get|go|going|travel|reach|directions?|way|route|bus|mrt|train)(?: to)? (.{2,45}?) from (.{2,45})$/.exec(t); if (m) return { from: c(m[2]), to: c(m[1].replace(/^(?:go|get|travel|going)(?: to)? /, '')) };
    m = /^(?:how (?:do|can|to|should) (?:i |we )?(?:get|go|travel) to|(?:give me )?directions? to|(?:the )?(?:fastest|cheapest|quickest|best|easiest) way to (?:get|go|travel)(?: to)?|(?:take|bring) me to|(?:which|what) (?:bus|mrt|train) (?:goes |do i take |to take )?to) (.{3,45})$/.exec(t); return m ? { from: '', to: c(m[1]) } : null;
  }
  async function travel(q, signal, before) {
    const p = tripOf(q, before); if (!p || !p.to || !window.sgRoute || [p.from, p.to].some(x => x === 'singapore' || PLACE[x])) return null;
    if (!p.from) return /\b(?:mrt|station|airport|mall|poly(?:technic)?|school|hospital|library|plaza|point|park|beach|zoo|hub)\b/.test(p.to) || await window.sgRoute(p.to, p.to === 'bishan' ? 'orchard' : 'bishan') ? { a: `Where are you starting from? Type it like “from Ang Mo Kio” and I’ll work out the way to ${p.to.replace(/\b[a-z]/g, x => x.toUpperCase())}.`, by: '', src: [], next: ['from Ang Mo Kio', 'from Nanyang Polytechnic'], kind: 'know' } : null;
    const how = /\bbus(?:es)?\b/i.test(q) && !/\b(?:mrt|train)\b/i.test(q) ? 'bus' : /\b(?:mrt|train)\b/i.test(q) && !/\bbus\b/i.test(q) ? 'rail' : '', r = await window.sgRoute(p.from, p.to, how); if (!r) return null;
    const cheap = /\b(?:cheap\w*|cost|fare|how much)\b/i.test(q) ? '\n\nMRT and normal buses charge by distance, so this is about as cheap as it gets. Express buses cost more.' : '';
    return { a: `${r.from} to ${r.to} takes about **${r.min}** ${r.changes ? `with ${r.changes} change${r.changes > 1 ? 's' : ''}` : 'with no changes'}. Leave now and you get there around ${r.arrive}.\n\n${r.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}${cheap}${r.late ? '\n\nMost trains and buses stop around midnight and start again after 5:30 am, so check before you go.' : ''}`, by: 'Direction Map', src: [], next: [`How do I get from ${r.to} to ${r.from}?`, r.bus ? `How do I go from ${r.from} to ${r.to} by MRT?` : `Which bus goes from ${r.from} to ${r.to}?`], kind: 'know' };
  }
  async function find(q, before, signal) {
    before = before || []; const mine = self(q, before); if (mine) return { ...mine, q }; if (String(q).length > 140) return null;
    const last = before.at(-1), ask = whole(q, last?.find || last?.q), sum = ask !== q && F.sum(ask); if (sum) return { a: sum, by: 'Worked out by LockInLah', src: [], next: [], kind: 'sum', q: ask }; if (F.online?.() === false || /^(?:make|care|chat)$/.test(kind(ask, before))) return null;
    for (const f of [travel, weather, crypto_, money, meaning, facts]) try { const r = await f(f === travel ? q : ask, signal, before); if (r) return { ...r, q: ask }; } catch (e) { signal?.throwIfAborted(); }
    return null;
  }

  /* ---------- 3. what kind of message is it? ---------- */
  const HURT = /\b(?:kill(?:ing)? my ?self|end(?:ing|ed)? (?:my (?:own )?life|it all)|tak(?:e|ing) my (?:own )?life|suicid\w*|want to die|wanna die|hurt(?:ing)? my ?self(?! (?:playing|while|during|at|in|on|when|doing|by accident|accidentally))|self[- ]harm|cut(?:ting)? my ?self(?! (?:a |an |some |another )?(?:slice|piece|bit|portion|share|hair|fringe|bangs|slack|break|loose|short|off|free|out|shaving|by accident|accidentally|on|while|with (?:a |the |my )?(?:knife|paper|scissors)))|no reason to live|better off (?:dead|without me)|don'?t want to (?:live|be here|exist))\b/i;
  const FEEL = /\b(?:i(?:'m| am|m)?|im|feel(?:ing)?|my (?:friends?|gf|bf|girlfriend|boyfriend|mum|mom|dad|parents?|brother|sister|teammates?|crush|ex)) (?:\w+ ){0,5}?(?:stress\w*|sad|tired|exhausted|drained|done with|fed up|frustrated|annoyed|ugh|jialat|shag|got (?:an? )?[a-f][+-]?\b|aced|scored|won|got in|got the (?:job|internship|offer)|bored|lonely|anxious|scared|nervous|worried|depressed|upset|angry|mad|happy|excited|proud|lost|sian|burn(?:t|ed) out|giv(?:e|ing) up|cr(?:y|ying)|fail(?:ed|ing)?|passed|broke up|ignor\w+|hates?|miss(?:ing)?|love|hate|sick|unmotivated|demotivated|overwhelmed|procrastinat\w*|cannot|can'?t (?:focus|sleep|study|cope))\b/i;
  const TALK = /^(?:hi|hii+|hello|hey|yo|sup|wassup|thanks?|thank (?:you|u)|thx|ty|ok(?:ay)?|k|good (?:morning|afternoon|evening|night|job)|gn|gm|bye|see (?:you|ya)|lol|lmao|haha\w*|hehe\w*|nice|cool|wow|wah|sian|aiyo|walao|yes|no|yeah|yup|nope|nah|really|same|true|sorry|wait|great|awesome|good|not bad|hmm+)\b[\s\w'!.,?]{0,28}$/i;
  const CHATTY = /\b(?:tell me (?:a|an|another|some|one) (?:\w+ )?(?:jokes?|story|fun fact|secret|riddle|puns?)|(?:another|one more) (?:joke|riddle|story|one)|make me (?:laugh|smile)|cheer me up|motivate me|roast me|compliment me|entertain me|let'?s (?:chat|talk|play)|(?:pretend|act|roleplay|role-play) (?:you(?:'re| are)|as|to be)|^\w+ or \w+(?=\W*$)|talk to me|would you rather|truth or dare|play (?:a )?game|knock knock|pick up line|i(?:'m| am|m)? (?:love|like|hate|miss) (?:you|u)|do (?:you|u) (?:love|like|hate|miss|remember|know me|think|feel|have|want|sleep|eat|dream|get)|are (?:you|u) (?:\w+ )?(?:real|human|person|alive|robot|ai|a bot|sure|okay|ok|there|smart|single|sentient|conscious|better|chatgpt|claude|gemini)|who (?:are|made|created|built|is) (?:you|u|revi)|what(?:'s| is|s) your|what (?:are|can) (?:you|u)\b|can (?:you|u) (?:see|hear|feel|think|remember|help me)$|can (?:you|u) (?:see|hear) (?:me|my)|how(?:'s| is) (?:it going|your day|life)|how (?:are|r) (?:you|u)|what(?:'s| is|s) up|your (?:favou?rite|opinion|name)|(?:which|what) (?:do|would) (?:you|u) (?:prefer|choose|pick|recommend|like)|what do (?:you|u) think|meaning of life|what(?:'s| is|s) my name|who am i|what did i (?:just )?(?:ask|say)|i(?:'m| am|m)? (?:so |very |really |super )?(?:bored|tired|sian|sad|happy|stressed|hungry|sleepy))\b/i;
  const ADVICE = /\b(?:should i|what should i do|what to do|how (?:do|can|to) i? ?(?:stop|deal|cope|focus|make friends|confess|apologi[sz]e|tell (?:my|him|her|them))|is it (?:ok|okay|normal|weird|bad)|any advice|give me advice|advise me)\b/i;
  const ACTION = /^(?:(?:hey|hi|ok|please|pls|can (?:you|u)|could you|help me(?: to)?)\s+)*(?:(?:add|create|make|save|new)\s+(?:a\s+|an\s+|new\s+)?(?:note|reminder|to-?do|task|event|class|lesson|test|exam|deadline|topic)\b|(?:mark|set|tick|check)\s+.+\b(?:as\s+)?(?:done|complete(?:d)?|undone|not done|read)\b|(?:delete|remove|clear|cancel)\s+(?:all\s+)?(?:my\s+|the\s+|this\s+|that\s+)?(?:first\s+|second\s+|third\s+|\d+(?:st|nd|rd|th)?\s+)?(?:[\w-]+\s+){0,4}?(?:notes?|reminders?|to-?dos?|tasks?|events?|class(?:es)?|lessons?|tests?|exams?|deadlines?|topics?)\b|(?:change|update|move|reschedule|edit|rename)\s+(?:my\s+|the\s+)?(?:[\w-]+\s+){0,4}?(?:notes?|reminders?|to-?dos?|tasks?|events?|class(?:es)?|lessons?|tests?|exams?|deadlines?|projects?|topics?)\b)/i;
  const MAKE = /^(?:please |pls |can (?:you|u) |could you |help me (?:to )?|i need (?:you to |a |an )?|give me |create |make me |make |generate |come up with |suggest |write (?:me )?|draft |compose )*(?:rewrite|rephrase|paraphrase|translate|proofread|shorten|simplify|summari[sz]e (?:this|the following|my)|fix (?:my|this|the)|debug|improve (?:this|my)|(?:(?:a |an |some |the |my |\d+ )?(?:[\w-]+\s+){0,4})?(?:poem|haiku|song|rap|lyrics|story|fanfic|scene|dialogue|monologue|essay|e-?mail|message|msg|text|caption|letter|speech|script|function|program|code|query|regex|recipe|meal plan|workout|plan|schedule|checklist|outline|quiz questions?|ideas?|names?|slogan|title|bio|resume|cover letter|introduction|excuse))\b/i;
  const CODE = /```|\b(?:my|this|the) (?:\w+ )?(?:code|program|script|function|loop|query|error)\b|\b(?:traceback|syntaxerror|typeerror|nameerror|indexerror|valueerror|keyerror|null ?pointer|undefined is not|stack ?trace)\b|\bin (?:python|java|javascript|c\+\+|sql|html|css)\b/i;
  const CODE_ERR = /```|\b(?:my|this|the) (?:\w+ )?(?:code|program|script|function|loop|query|error)\b|\b(?:traceback|syntaxerror|typeerror|nameerror|indexerror|valueerror|keyerror|null ?pointer|undefined is not|stack ?trace)\b/i;
  const EXPLAIN = /^(?:please |pls |can (?:you|u) |could you )*(?:explain|what(?:'s| is| are)|how (?:does|do|is|are)|why (?:does|do|is|are)|difference between|compare|define|describe)\b/i;
  const THINK = /\b(?:solve|integrate|differentiate|derivative|integral|prove|simplify|factori[sz]e|expand|evaluate|probability (?:of|that)|how (?:many|much|long|far|fast|old) .*\b(?:left|altogether|total|each|remain\w*|will|would|does it take)|if (?:i|you|a|an|there|\w+) (?:have|has|had|is|are|buys?|takes?|travels?|sells?)|(?:if |given )?(?:all|some|no|every|none of the)\b.{3,80}\b(?:do|does|are|is|can|must|are there) (?:all|some|any|every|no|it|we)\b.*|riddle|puzzle|logic|brain ?teaser|next number|sequence)\b|\d\s*[x×*+/^=]\s*\d|\bx\^?\d?\s*[+=-]/i;
  const FRESH = /\b(?:latest|newest|today|yesterday|tonight|now|current(?:ly)?|this (?:week|month|year)|recent(?:ly)?|202[4-9]|price|release date|news|score|who won|near me|opening hours?|still (?:alive|open))\b/i;
  const SHORT = /^(?:(?:and |but |so |ok |then |wait )*(?:why(?: not| is that| so)?|how(?: so| come)?|what do you mean|huh|really|explain(?: (?:it|that|this|more|again|further|simply|in detail))*|more(?: detail\w*)?|elaborate|go on|continue|keep going|(?:make it |explain (?:it )?)?(?:shorter|longer|simpler|clearer|easier|more simply|in simple (?:words|terms))|(?:give me |show me )?(?:an? |another |more |some |one more )?(?:real[- ]life |simple |different )?examples?(?: please)?|example|like what|such as|are you sure|is (?:that|it) (?:right|true|correct)|summari[sz]e (?:it|that|this)|tl;?dr|say (?:it|that) (?:again|in \w+)|(?:translate (?:it|that|this)|in|to) (?:english|chinese|malay|tamil|japanese|korean|table form|a table|point form|points)|as if i'?m \w+|like i'?m (?:five|5)|eli5|(?:make it |be )?(?:more )?(?:casual|formal|friendly|polite|fun)(?: pls| please)?|(?:shorter|simpler|longer)(?: pls| please| lah)?|i (?:still )?(?:don'?t|dun|do not) (?:get it|understand)|don'?t get it))[\s?!.]*$/i;
  const PICK = /^(?:(?:please |can (?:you|u) |any |give me |what(?:'s| is| are) )*(?:recommend(?:ation)?s?|suggest(?:ion)?s?|(?:a |an |some |the )?(?:good|best|nice|fun))\b.*\b(?:anime|manga|movies?|films?|shows?|series|k-?dramas?|dramas?|books?|novels?|songs?|music|playlists?|games?|hobb(?:y|ies)|gifts?|presents?|desserts?|dishes|names?)\b|what (?:anime|manga|movie|film|show|book|game|song|drama)s? should i\b)/i;
  const COUNT = /(?:\d[\d,.]*\s?(?:km|cm|mm|m|kg|g|l|ml|litres?|hours?|hrs?|h|minutes?|mins?|seconds?|s|days?|weeks?|years?|km\/h|m\/s|people|workers|apples|%|dollars|cents)\b|\$\s?\d)/gi;
  const THING = /\b(?:laptop|computer|pc|phone|iphone|android|wi-?fi|internet|battery|screen|keyboard|printer|browser|chrome|windows|fever|cough|rash|bleeding|burn|sprain\w*|headache|stomach\w*|vomit\w*|passport|wallet|nric)\b/i; // a broken, lost or sore thing needs real steps, not a chat
  /* everyday venting, short follow-ups and "write a poem" in Chinese, which the big patterns above miss */
  const FEEL2 = /\b(?:(?:had|having|what) (?:a |such a )?(?:bad|rough|long|terrible|horrible|awful|crappy|good|great) (?:day|week|night)|left me on (?:read|seen|delivered)|ghost(?:ed|ing) me|never (?:does|do|did) (?:any|their|his|her) (?:work|part)|(?:groupmates?|teammates?|classmates?|lecturer|tutor|boss|crush|bestie|roommate)\b.*\b(?:never|ignor\w*|annoy\w*|hates? me|ghost\w*|left me|blam\w*|not replying|doesn'?t reply))|^(?:\w+ ){0,3}(?:sian|siao|stressed|tired|bored|sad|lonely)(?: \w+){0,2}$/i;
  const SHORT2 = /^(?:wdym|what do u mean|huh|meaning|bullet(?:s| points?)|in (?:bullet )?points|as a table|table form|tl;?dr|another (?:one|example))(?: pls| please| lah)?\W*$/i;
  const CHAT_ZH = /(?:讲|講|说|說|来|來)个?(?:笑话|笑話)|陪我聊|聊聊天|^(?:你好|嗨|哈喽|谢谢|謝謝|早安|晚安|再见|再見)/;
  /* Singlish openers and endings around ordinary chat: "eh bro sian lah so tired", "eh coffee or tea better ah" */
  const bare = t => t.replace(/^(?:(?:eh|ehh|oi|yo|bro|sis|walao|wah|aiyo|alamak|hey|hi|hello|revi)[,!.]?\s+)+/i, '').replace(/\s+(?:ah|lah|leh|lor|sia|hor|meh|anot|or not)\W*$/i, '').trim();
  const MAKE_ZH = /^(?:请|請|帮我|幫我)?(?:写|寫|画|畫|作|编|編)(?:一|个|個|篇|首|封|段)/;
  function listeningRequest(text){
    const t=text.toLowerCase().replace(/’/g,"'").replace(/\s+/g,' ');
    const listening = /\b(?:just listen|hear me out(?=[.!? ]*$)|(?:can|could|may) i (?:vent|rant)|let me (?:vent|rant)|i (?:just )?(?:need|want) (?:a listening ear|to (?:vent|rant|be heard))|(?:don't|dont|do not) give me (?:any )?(?:advice|solutions|tips)|listen without (?:judging|giving advice)|no (?:advice|solutions) please)\b/;
    return listening.test(t) && !/\b(?:translate|define|summari[sz]e|lyrics|meaning of|write a|what does|how to)\b/.test(t);
  }
  function wantsCompany(text){
    const t=text.toLowerCase().replace(/’/g,"'").replace(/\s+/g,' ');
    if(/^(?:explain|translate|define|write|what does|how do|recommend|search|play)\b/.test(t))return false;
    if (listeningRequest(t)) return true;
    return /\b(?:(?:i(?:'m| am|m| feel| feel so)|im|feeling) (?:really |so |very |a bit )?(?:lonely|alone|left out|isolated)|i (?:don't|dont|do not) (?:want to|wanna) be alone|i (?:need|want) (?:some |a little )?(?:company|comfort|someone to talk to|a hug)|keep me company|comfort me|just listen|sit with me|can i vent|can you stay with me|no advice please)\b/.test(t);
  }
  function continuingSupport(text,before){
    const continues=t=>/^(?:and |but |then |because |it (?:still )?(?:hurts|happened|feels|was)\b|that (?:hurt|was|made)|i (?:just |still )?(?:miss|cried|feel|was|felt|tried|wish|keep thinking about it|don['’]?t know why)\b|they |my (?:friends?|family|parents?) |nobody |he |she )/i.test(t)
      && !/\b(?:advice|should i|how (?:can|do) i|new topic|help me|explain|write|search|recommend|calculate|translate|generate|create|make (?:me )?a|switch topics)\b/i.test(t);
    if(!continues(text)||!Array.isArray(before))return false;
    for(const m of before.slice(-10).reverse()){
      if(m?.newTopic || m?.extra)break;
      if(m?.role==='user'){
        const prior=String(m.content||'').trim();
        if(wantsCompany(prior))return prior;
        if(!continues(prior))return false;
      }

    }
    return false;
  }
  function everydayTurn(text,hasHistory){
    const phrase=text.toLowerCase().replace(/’/g,"'").replace(/\s+/g,' ').replace(/[?!.]+$/,'')
      .replace(/^(?:please|pls) /,'')
      .replace(/ (?:please|pls)$/,'');
    if(/^(?:i'm|im|i am) (?:really )?not (?:doing )?(?:ok|okay|well)(?: today| right now)?$/.test(phrase))return 'comfort';
    if(/^(?:(?:can|could|may) i ask (?:you |u )?(?:something|a question)|how (?:was|is) your day(?: going)?|how's your day(?: going)?|how have you been|(?:can|could) we (?:talk|chat)(?: for a (?:bit|while|minute))?|are you there|(?:i )?(?:just )?(?:wanna|want to) (?:talk|chat)|what are you up to)$/.test(phrase))return 'chat';
    if(hasHistory){
      if(/^(?:i (?:mean|meant)|i was asking about) (?:the )?(?:first|second|third|last|other|previous)(?: one| part| example| option| point| answer)?$/.test(phrase))return 'follow';
      const request=phrase.replace(/^(?:can|could|would) (?:you|u) /,'');
      if(SHORT.test(request)||SHORT2.test(request)||/^(?:tell me more|expand on (?:that|it)|break (?:it|that) down|in plain english|simpler|rephrase (?:it|that)|explain (?:it|that) more simply)$/.test(request))return 'follow';
    }
    if(/^(?:how (?:are you|r u)|what's up|talk to me)$/.test(phrase))return 'chat';
  }
  // Keep quiz data out of ordinary corrections and unrelated requests.
  function wantsResults(text) {
    const q = typeof text === 'string' ? text.trim().replace(/’/g,"'").replace(/\s+/g,' ') : '';
    // A new exercise can include an answer key without using saved attempts.
    if (/\b(?:(?:do not|don't|dont|never) (?:use|show|include|read|check|mention|access|share|review|pull|bring up|look at|want)|without|ignore|exclude|skip)\b.{0,55}\b(?:quiz results?|quiz scores?|results|scores|mistakes|wrong answers?|quiz history|saved attempts?)\b/i.test(q)) return false;
    const review = /\b(?:based on|using|from|review|analyse|analyze|check)\b.{0,35}\b(?:my|our|previous|last|saved)\b/i.test(q);
    if (!review && /\b(?:make|create|generate|write|draft|build|give me|design)\b.{0,50}\b(?:quiz|quizzes|mock exam|practice test)\b/i.test(q)) return false;
    if (/\b(?:questions?|answers?) (?:did i|have i|i) (?:miss(?:ed)?|get wrong|got wrong)\b.{0,45}\b(?:quiz|quizzes|mock exam|test)\b/i.test(q)) return true;
    if (!/\b(?:quiz|quizzes|mock exam|revision|test scores?)\b/i.test(q) &&
        /\b(?:essay|presentation|email|interview|relationship|argument|conversation|code|script|resume|report|slides?|speech|meeting|message|friend|partner|family|job|work)\b/i.test(q)) return false;
    return /\b(?:my|our|the)\s+(?:quiz\s+)?(?:mistakes?|wrong answers?|incorrect answers?|weak (?:areas?|topics?))\b|\bwhat (?:did i|have i) (?:get|got|done|do) wrong\b|\b(?:my|our) (?:revision progress|quiz scores?|quiz results?|test scores?)\b|\b(?:quiz|quizzes|revision|mock exam)\b.{0,45}\b(?:wrong|missed|correct|mistakes?|results?|scores?|weak\w*|progress|answers?)\b|\b(?:wrong|missed|mistakes?|results?|scores?|progress|answers?)\b.{0,30}\b(?:quiz|quizzes|mock exam)\b|^(?:show |review |check )?(?:me )?(?:my )?(?:results|scores?|progress|mistakes|wrong answers)[?!. ]*$/i.test(q);
  }

  function recentTopic(messages) {
    const start = messages.findLastIndex(m => m.role === 'user' &&
      /^(?:hey revi[, ]+)?(?:(?:please|pls|let['’]s|can we)[, ]+){0,2}(?:new topic|change (?:the )?subject|switch topics|unrelated question|start (?:over|fresh)|forget (?:that|the previous topic))(?=$|[.,!?:\s])/i.test((m.content || "").trim()));
    return start < 0 ? messages : messages.slice(start);
  }

  // Compare explicit project labels as a whole so Atlas and Atlas 2 stay separate.
  function projectLabel(text) {
    const label = text.toLowerCase().match(/\bproject\s+([\p{L}\d_-]+(?:\s+[\p{L}\d_-]+){0,4}?)(?=(?:['’]s)?\s+(?:deadline|budget|title|file ?name|due|is|was|has|costs)\b|[?:!.,]|$)/u)?.[1];
    if (!label || /^(?:deadline|budget|title|file|filename|due|is|was|has|costs|name|topic|for|about|called|did|i|we)\b/.test(label)) return '';
    return label.replace(/\s+/g,' ');
  }

  // Resolve only consecutive, amount-only edits to a single stated budget.
  function correctedBudget(content, later) {
    const amounts = content.match(/\$\d+(?:,\d{3})*(?:\.\d{1,2})?(?![\w]|[.,]\d)/g);
    if (amounts?.length !== 1 || !/\bbudget\b/i.test(content) || /\d\s*%/.test(content)) return content;
    let amount = amounts[0];
    for (const turn of later) {
      if (turn.role === 'assistant' && !/[?]/.test(turn.content)) continue;
      if (turn.role !== 'user' || turn.extra || !turn.content || turn.content.length > 90) break;
      const edit = turn.content.trim().match(/^(?:(?:actually|no|sorry)[, ]+)?(?:make it |change (?:it|that) to |i meant |use )?(\$\d+(?:,\d{3})*(?:\.\d{1,2})?)(?: instead)?[.!]?$/i);
      if (!edit || /^\$/.test(turn.content.trim()) && !/ instead/i.test(turn.content)) break;
      amount = edit[1];
    }
    return content.replace(amounts[0], () => amount);
  }

  // Apply explicit edits to one filename in the retrieved copy only.
  function correctedFilename(content, later) {
    const files = content.match(/[\p{L}\d_-][\p{L}\d_.-]*\.(?:pptx|docx|md|csv|json|xlsx|pdf|txt)\b/giu);
    if (files?.length !== 1) return content;
    const original = content.match(/(?:\b(?:file ?name (?:is )?|as |to |call it |use ))["“]?([\p{L}\d_-][\p{L}\d_. -]*\.\w+)["”]?[.!]?$/iu)?.[1];
    if (!original || !original.endsWith(files[0])) return content;
    let name = original;
    for (const turn of later) {
      if (turn.role === 'assistant' && !/\?/.test(turn.content)) continue;
      if (turn.role !== 'user' || turn.extra || !turn.content || turn.content.length > 160) break;
      const text = turn.content.trim().replace(/^(?:actually|please)[, ]+/i,'');
      const rename = text.match(/^(?:rename it to|call it|save it as|use) ["“]?([\p{L}\d_-][\p{L}\d_. -]*\.(?:pptx|docx|md|csv|json|xlsx|pdf|txt))["”]?(?: instead)?[.!]?$/iu);
      const format = text.match(/^(?:make it|change the format to) (?:a )?\.?(pptx|docx|md|csv|json|xlsx|pdf|txt)(?: instead)?[.!]?$/i);
      if (rename) name = rename[1];
      else if (format) name = name.replace(/\.\w+$/, '.' + format[1].toLowerCase());
      else break;
    }
    return content.replace(original, () => name);
  }

  // Preserve the user's wording for relative dates. Never infer a calendar date.
  function deadlineDate(value) {
    if (/^(?:today|tomorrow|(?:(?:this|next) )?(?:mon|tues|wednes|thurs|fri|satur|sun)day)$/i.test(value)) return true;
    const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (iso) return Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
    const named = value.match(/^([a-z]+) (\d{1,2})(?:,? (\d{4}))?$/i);
    if (!named) return false;
    const month = 'january february march april may june july august september october november december'.split(' ').indexOf(named[1].toLowerCase());
    return month >= 0 && +named[2] > 0 && +named[2] <= new Date(Date.UTC(+(named[3] || 2000),month+1,0)).getUTCDate();
  }

  function correctedDeadline(content, later) {
    const initial = content.match(/\b(?:deadline(?: is|:)?|due) (?:on )?([^.!?]+)([.!]?)$/i);
    if (!initial || !deadlineDate(initial[1])) return content;
    let date = initial[1];
    for (const turn of later) {
      if (turn.role === 'assistant' && !turn.content?.includes('?')) continue;
      if (turn.role !== 'user' || turn.extra || !turn.content || turn.content.length > 100) break;
      const edit = turn.content.trim().match(/^(?:(?:actually|please|no|sorry)[, ]+)?(?:(?:move|change|push) (?:it|that) to|reschedule it for|make it|i meant) (.+?)(?: instead)?[.!]?$/i);
      if (!edit || !deadlineDate(edit[1])) break;
      date = edit[1];
    }
    return content.slice(0,content.length-initial[1].length-initial[2].length) + date + initial[2];
  }

  // Match the speaker and the whole preference category, including multiword names.
  function preferenceTopic(text) {
    const match = text.toLowerCase().match(/\bmy\s+(?:favou?rite|fav|fave)\s+([a-z-]+(?:\s+[a-z-]+){0,3}?)(?=\s+(?:is|was|again|please|now)\b|[?.!,:]|$)/);
    return match?.[1].replace(/\s+/g,' ').replace(/\bcolour\b/g,'color').replace(/\bmovie\b/g,'film');
  }

  function recallPreference(messages, topic) {
    for (const m of messages.slice(-41,-1).reverse()) {
      if (m.role !== 'user' || m.extra || !m.content || m.content.length > 400 || /\?/.test(m.content)) continue;
      if (preferenceTopic(m.content.trim()) !== topic) continue;
      if (/^\s*(?:forget|ignore|disregard)\b/i.test(m.content)) return [];
      if (/^\s*(?:(?:actually|now|btw|remember|no|well)[, ]+)*my (?:favou?rite|fav|fave) .+? (?:is|was) .+/i.test(m.content) ||
          /^(?!\s*(?:what|which|do|can|guess|tell|remember)\b).+? (?:is|was) my (?:favou?rite|fav|fave) /i.test(m.content)) {
        return [{role:'user',content:m.content}];
      }
    }
    return [];
  }

  // Only retrieve an older turn when asked to recall it. Never revive attached context.
  function recall(messages) {
    const question = messages.at(-1)?.content || '';
    if (asksNickname(question)) {
      const nick = nickname(messages.slice(-41,-1).filter(m => m.role === 'user' && !m.extra).map(m => m.content));
      return nick ? [{role:'user',content:nick.text}] : [];
    }
    const preference = preferenceTopic(question.trim());
    if (preference && /\b(?:what(?:['’]s| is| was)|remember|remind me)\b/i.test(question)) return recallPreference(messages, preference);
    if (!/\b(?:remember|remind me|earlier|previously|when (?:is|was)|what (?:did i|was|were|is my|is the)|(?:what|which) .+ did i)\b/i.test(question)) return [];
    const project = projectLabel(question.trim());
    const keys = question.toLowerCase().replace(/\bdue\b/g,'deadline').replace(/\bname (?:the|my|that) file\b/g,'filename').match(/\b(?:filename|file name|title|deadline|budget|project|topic|appointment|hobby|pet)\b/g);
    if (!keys) return [];
    const terms = new Set(keys.map(k => k.replace('file name','filename')));
    // A project deadline does not answer a question about a project budget.
    if (terms.size > 1) terms.delete('project');
    const prior = messages.slice(-41,-1);
    for (let i = prior.length - 1; i >= 0; i--) {
      const m = prior[i];
      if (m.role !== 'user' || m.extra || !m.content || m.content.length > 400 || /^\s*(?:(?:can|could) you (?:explain|recall|remember|tell me)|what|when|how|why|remind me|do you remember)\b/i.test(m.content) || /\?\s*$/.test(m.content)) continue;
      if (project && projectLabel(m.content.trim()) !== project) continue;
      const words = m.content.toLowerCase().replace(/\bdue\b/g,'deadline').replace(/file name/g,'filename').split(/\W+/);
      if (words.some(w => terms.has(w)) || (terms.has('filename') && /\.(?:pptx|docx|md|csv|json|xlsx|pdf|txt)\b/i.test(m.content))) {
        let content = m.content;
        if (terms.has('budget')) content = correctedBudget(content, prior.slice(i+1));
        else if (terms.has('deadline')) content = correctedDeadline(content, prior.slice(i+1));
        else if (terms.has('filename')) content = correctedFilename(content, prior.slice(i+1));
        return [{role:'user',content}];
      }
    }
    return [];
  }

  function kind(q, before = []) {
    const t = String(q).trim(), n = t.split(/\s+/).length; if (HURT.test(t)) return 'care';
    if(wantsCompany(t)||continuingSupport(t,before))return 'comfort';
    // Only normalize conversational lead-ins for routing. Keep the full message for the reply.
    const b = bare(t).replace(/^(?:(?:ok(?:ay)?|alright|thanks?|thank you|thx|sorry|wait|actually|no)[,.!]?\s+)+(?=(?:what|why|when|where|which|who|how|can|could|would|are|is|do|does|tell|explain|define|give|say|show|make|talk|just|i|in|simpler|please)\b)/i,'');
    if (b !== t && /\s/.test(b)) return /^\w+ or \w+(?: (?:better|nicer|best))?\W*$/i.test(b) ? 'chat' : kind(b, before); const last = before.at?.(-1);
    const everyday=everydayTurn(t,!!before?.length);
    if(everyday)return everyday;
    if (last && n <= 3 && /^(?:yes|yeah|yup|sure|ok|okay|please|no|nope|nah|both|the (?:first|second|last)(?: one)?|[a-d1-4])\b/i.test(t)) return 'follow';
    if (last && n < 10 && /\b(?:it|that|they|them|those|these)\b/i.test(t) && !FRESH.test(t) && !CODE.test(t) && !/\b(?:who|when|where|how (?:much|many|old|long)|cost|buy)\b/i.test(t) && !WET.test(t)) return 'follow'; // "how do i fix it"
    if (TALK.test(t)) return 'chat'; if (ACTION.test(t)) return 'action'; if (MAKE.test(t) || MAKE_ZH.test(t) || n > 120 || CODE_ERR.test(t) || (CODE.test(t) && !EXPLAIN.test(t))) return 'make'; if (CHATTY.test(t)) return 'chat';
    if (PICK.test(t) && !/\b(?:near|this (?:week|month|season|year)|latest|new(?:est)?|202\d)\b/i.test(t)) return 'pick'; if ((t.match(COUNT) || []).length > 1 && /\b(?:what|how|find|when|who)\b/i.test(t) && n > 6 && !/\b(?:price|cost of living|latest|202\d)\b/i.test(t)) return 'think';
    if (ADVICE.test(t) && THING.test(t)) return 'know';
    if ((FEEL.test(t) || FEEL2.test(t)) && !/^(?:what|when|where|who|which|define)\b/i.test(t)) return 'chat'; if (THINK.test(t) && !FRESH.test(t)) return 'think'; if (ADVICE.test(t) && !FRESH.test(t) && n < 40) return 'chat';
    if (/^(?:which|what)(?:'s| is| are)? (?:is )?better\b.{0,60}$/i.test(t) && !/\b(?:phone|laptop|model|algorithm|language|framework|accuracy|plan)\b/i.test(t)) return 'chat';
    if (CHAT_ZH.test(t)) return 'chat';
    return 'know';
  }
  const WHO = 'You are Revi, the AI buddy on LockInLah, a revision website for polytechnic students in Singapore. You help with studies and you also answer any other question, like a smart, warm friend would. Never say “As an AI” or “as a language model”. ';
  const ABOUT = 'About you: you are an AI. You have no body, age, childhood, school days, weekends, friends or food, so never claim them. ';
  const VOICE = 'Sound like a smart, warm friend texting: contractions, everyday words, direct. Never open with Okay, Sure, Ugh, Haha, Wow, Great question or by repeating what they said. Never end with “let me know” or “I hope this helps”. You understand typos and Singlish, but write normal English without ah, lah, ya or eh, unless they write in another language. ';
  const STYLE = {
    chat: WHO + ABOUT + VOICE + `Reply in 1 to 4 short sentences, no headings, no bullet points, no bold. React to exactly what they said, then add one thing that is useful, funny or kind. Asked for your opinion, pick a side and give a reason. Asked to roast them, tease them with a real, funny, harmless joke about student life. Asked for a story or a joke, just tell it. Ask a question back only when the answer would change what you say. If you do not know something, say so.

These are other people's chats, only to show the tone. Never mention or reuse them:
Them: sian
You: Long day? Do ten minutes of the easiest thing on your list, then you're allowed to stop. Usually you won't.
Them: are you human
You: Nope, I'm an AI. No body and no weekends, but I am listening.
Them: i got a B!!
You: Let's go! You earned that. Which part went better than you expected?
Them: my teammate never does any work
You: That's unfair, especially when everyone gets the same grade. Give them one small job with a date, like "slides 4 to 6 by Thursday". If nothing comes back, you have something to show your lecturer.
Them: coffee or tea
You: Tea. It forgives you for leaving it on the desk for an hour.
Them: i think im stupid
You: You're not. Stupid people don't worry about whether they understood something. What set this off?`,
    comfort: WHO + ABOUT + 'Respond warmly in one to three short sentences. Acknowledge their specific feeling without assuming a cause. When they ask to vent, rant, be heard or skip advice, reflect one specific detail and leave space for them to continue. Listen without advice, questions or lists until they ask for help. Otherwise offer one gentle choice, like talking about their day or chatting about a favourite anime. Follow their lead and respect silence. Keep any character voice gentle. Never imply physical presence, exclusivity or permanent availability. Encourage trusted human support when appropriate. ',
    care: WHO + ABOUT + 'They may be in danger. Be gentle, take it seriously, do not lecture and do not joke. In 4 or 5 short sentences: say you are glad they told you and that you are sorry it hurts this much. Ask if they are safe right now. Tell them they can call SOS on 1767 at any hour or WhatsApp 9151 1767, and to call 995 if they are in danger this minute. Ask them to be with one person they trust tonight. No bullet points, no headings.',
    make: WHO + 'Do the task and give only the finished result, ready to copy, with no introduction and nothing after it unless a short note is really needed. Writing must sound like a real person: natural, specific, short, not stiff. Use [brackets] for details you do not have. Messages to a lecturer are polite and under 90 words. For a translation give the one best version in bold, how to say it when it is not in Latin letters, and one more only if polite and casual really differ. For code, give complete working code in one code block, then 1 to 3 short lines on how it works. For broken code, say what is wrong in one line, then give the fixed code. For recipes, plans and lists use short clear steps.',
    pick: WHO + VOICE + 'They want a recommendation. Start with your one top pick in bold and say in a sentence or two what it is and why it is worth it. Then give two very different ones in one short sentence each. Only name real, well-known things you are sure exist, with the right title. No headings, no sources. End by asking which one sounds closest to what they like.',
    think: WHO + 'Work it out before you decide. Show short numbered steps with the actual numbers, one thing per step. Check the result another way, such as putting it back into the question, and fix it if the check fails. Watch for trick questions and for details that do not matter. Write maths in plain text such as x^2, not LaTeX. No introduction. The last line is: **Answer: …**',
    follow: WHO + VOICE + 'They are following up on your last answer. For a correction, use the revised meaning. If the reference is ambiguous, ask one short question instead of guessing. Do exactly what they ask about that same topic: a new example, simpler words, shorter, another language, the reason, or a check. Start straight with it. Do not repeat what you already wrote. If they ask whether you are sure, work it out again from the start: say yes and why, or correct yourself. Use 1 to 6 short sentences, or a short list when that is clearer.',
    action: WHO + 'Confirm the requested app action clearly in one short sentence.',
    know: WHO + 'Explain in everyday words, like a smart friend who knows the topic well: direct, clear, no filler, no “Great question”, no “I hope this helps”. ',
  };
  /* small AIs open with "Okay, let's break down…" and close with "Let me know if…". People do not */
  const TOKENS = /<\/?(?:start_of_image|end_of_image|image_soft_token|start_of_turn|end_of_turn|eos|bos|pad|unk)\s*>/gi;
  const OPEN = /^(?:(?:okay|ok|alright|sure(?: thing)?|certainly|absolutely|of course|(?:(?:that['’]s|what|such) an? )?(?:really )?(?:great|good|fantastic|excellent|thoughtful|interesting|awesome) question|no problem|ugh|haha+|as an ai(?: language model| assistant)?|i['’]?d be (?:happy|glad|delighted) to help(?: (?:you )?with (?:that|this))?|happy to help)\b[\s,!.:–—-]*)+/i, LEAD = /^(?:so,? )?(?:(?:let['’]s|let us) (?:break|look|dive|talk|explore|unpack|figure|tackle|troubleshoot|get (?:this|that|it|your)|go (?:over|through)|work|start|see|take|walk|try|clear|think|dig|explain|solve|simplify|calculate|find|discuss|cover|translate|write|create|make|fix|debug|do (?:this|it))\b|here(?:['’]s| is| are)|i['’]ll|we['’]ll|i can help|i understand you)\b[^.!?\n:–—]{0,110}(?:[.!:–—]+|\n)\s*/i, BYE = /\s*(?:\n|(?<=[.!?…)])\s)\s*(?:let me know (?:if|what|how)|i hope (?:this|that) helps|hope (?:this|that) helps|feel free to|hope (?:this|that) (?:clarifies|clears)|(?:please )?don['’]?t hesitate|(?:i['’]m )?(?:always )?happy to help|if you have any (?:other |more )?questions|do you want me to|would you like me to)\b[^.!?\n]*[.!?]*(?:\s*\p{Extended_Pictographic}\uFE0F?)*\s*$/iu;
  function neat(raw, done) {
    const s = String(raw || '').replace(TOKENS, ''); let t = s.replace(/^\s+/, ''); const had = OPEN.test(t); if (had) t = t.replace(OPEN, ''); const head = t; if (had || /^(?:let['’]s|here['’]s)/i.test(t)) t = t.replace(LEAD, '');
    if (!done && (had || /^(?:o|ok|oka|okay|sure|let['’]?s?|here['’]?s?)\b/i.test(s.trim())) && t === head && t.length < 120 && !/[.!?\n]/.test(t)) return ''; // wait for the end of that first sentence before showing anything
    if (done) t = t.replace(BYE, ''); t = t.trim() ? t : s.trim(); return t === s ? s : t.replace(/^(\W*)(\p{Ll})/u, (_, a, b) => a + b.toUpperCase());
  }
  const IMG_ASK = /^(?:(?:hey|hi|ok|please|pls|can (?:you|u)|could you|revi)\s+)*(?:(?:show me|find|get|search(?: for)?|give me|look up)\s+)?(?:an?\s+|the\s+|some\s+)?(?:picture|photo|image|pic)s?\s+of\s+(?:an?\s+|the\s+)?(.{2,80})$/i;
  const IMG_LOOK = /^what\s+(?:does|do)\s+(?:an?\s+|the\s+)?(.{2,60}?)\s+look like$/i;
  const IMG_FROM = /^(?:(?:(?:no,?\s*)?i mean|meant|actually(?:,?\s*i mean)?)\s+)?from\s+(?:(?:the\s+)?(?:anime|show|series|manga|game|movie)\s+(?:called\s+|named\s+)?)?(.{2,60})$/i;
  const IMG_FOLLOW = /^(?:(?:no,?\s*)?i mean|meant|actually(?:,?\s*i mean)?|not that,?\s*(?:i mean)?|try|show me)\s+(.{2,80})$/i;
  function imageQuery(q, before = []) {
    const s = String(q || '').trim().replace(/[?!.]+$/, '').trim();
    if (!s || s.length > 140) return null;
    if (/^(?:generate|create|make|render|draw|paint)\b/i.test(s)) return null;
    let m = IMG_ASK.exec(s) || IMG_LOOK.exec(s);
    if (m) return m[1].trim();
    const prev = Array.isArray(before) ? before.slice(-4) : [];
    let prevSubject = '';
    for (let i = prev.length - 1; i >= 0; i--) {
      const x = prev[i];
      if (!x) continue;
      if (x.imgQuery) { prevSubject = x.imgQuery; break; }
      const raw = String(x.content || x.q || '').trim().replace(/[?!.]+$/, '');
      const pm = IMG_ASK.exec(raw) || IMG_LOOK.exec(raw);
      if (pm) { prevSubject = pm[1].trim(); break; }
    }
    if (!prevSubject) return null;
    if ((m = IMG_FROM.exec(s))) return `${prevSubject} ${m[1].trim()}`;
    if ((m = IMG_FOLLOW.exec(s))) return m[1].trim();
    return null;
  }
  /* ---------- 4. site guide & all-projects saved work grounding ---------- */
  const SITE_STOP = new Set('a an the is are was were be been do does did what whats who whos where when which why how can could should would will i my me we our you your to of in on at for from by with and or not it its this that these those there here about tell give show explain help please pls ah lah leh lor'.split(' '));
  const siteStem = w => w.length > 4 ? w.replace(/(?:ies|ing|ed|es|s)$/, '') : w;
  const siteWords = t => [...new Set((String(t || '').toLowerCase().match(/[a-z0-9][a-z0-9+#-]*/g) || []).filter(w => w.length > 1 && !SITE_STOP.has(w)).map(siteStem))];
  const stripTags = s => { let out = String(s || ''), prev; do { prev = out; out = out.replace(/<[^>]*>/g, ''); } while (out !== prev); return out.replace(/[<>]/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); };
  const ADMIN_ONLY = /\b(?:owner[- ]only|super\s*admin|admin\s*(?:page|tab|panel|only|dashboard|users|admins|features|feedback|bonus|online)|admin\s*—|admin\s*:|smart\s*watch\s*folder|bonus\s*videos?|agents\.md|handoff\.md|tracker-notes\.md)\b/i;
  const PRIVATE_DOC = /\b(?:agents\.md|handoff\.md|tracker-notes\.md)\b/i;
  const SITE_ASK = /\b(?:lockinlah|this (?:site|website|app)|on (?:the |this )?(?:site|website|app)|in (?:the |this )?(?:site|website|app)|help guide|what(?:'s| is) new|changelog|recent (?:changes|updates?)|latest update|does (?:lockinlah|this (?:site|app|website)) have|shortcut|ctrl\s*k|sidebar|classic design|new design|glass (?:look|theme)|lm studio|obsidian|vault|smart watch|daily read|court finder|ice breaker|photo booth|anime cam|fog mirror|anime jutsu|pocket tcg|block drop|k[- ]?sing|custom folders?|git sync|github sync|anime rhythm|direction map|learn something new|ai story|my list|anilist|kitsu|mihon|listenbrainz|phone mic|leaderboard|nudge)\b/i;
  const SITE_APP_WORD = /\b(?:settings?|profile|friends?|timetable|tracker|quiz(?:zes)?|notes?|files?|games?|chess|sudoku|mines|piano|guitar|dance|karaoke|languages?|analytics|news|help|projects?|overview|revi|theme|dark mode|light mode|backup|restore|sync|feedback)\b/i;
  const SITE_INTENT = /\b(?:open|go to|where (?:is|do|can)|find (?:the|my)|what(?:'s| is) new|update|feature|page|tab|button|menu|setting|switch|turn (?:on|off)|enable|disable|import|export|backup|restore|sync|link|not working|mic(?:rophone)?|how do i (?:use|open|enable|disable|turn on|turn off|switch|link|sync|backup|restore|find|access)|how to (?:open|use|enable|disable|turn on|turn off|switch|sync|backup|restore|find|access))\b/i;
  const SITE_NON_UI = /\b(?:castle|checkmate|opening|gambit|elo|sing(?:ing)?|high notes?|vocal|strain\w*|breath\w*|chords?|strum\w*|scales?|premiere pro|photoshop|blender|after effects|python|javascript|java|c\+\+|elden ring|valorant|attack on titan|homework|essay)\b/i;
  function isSiteQuestion(q) {
    const s = String(q || '').trim();
    if (!s || s.length > 320 || ACTION.test(s)) return false;
    return SITE_ASK.test(s) || (SITE_APP_WORD.test(s) && SITE_INTENT.test(s) && !SITE_NON_UI.test(s) && !/\b(?:my|our)\s+(?:notes?|files?|slides?|pdf|timetable|classes?|schedule|deadlines?|tests?|exams?|tracker|tasks?|to-?do|results?|scores?|mistakes?|wrong|progress|projects?)\b/i.test(s));
  }
  function scoreText(text, w) {
    if (!w.length) return 0;
    const bag = new Set(siteWords(text));
    let n = 0;
    for (const k of w) if (bag.has(k)) n++;
    return n;
  }
  function siteContext(q, data = {}, opts = {}) {
    const isAdmin = !!data.isAdmin, maxChars = opts.maxChars || 4200, w = siteWords(q);
    const allowed = line => !PRIVATE_DOC.test(line) && (isAdmin || !ADMIN_ONLY.test(line));
    const catalog = (Array.isArray(data.catalog) ? data.catalog : [])
      .filter(x => x && x.t && (isAdmin || (x.cat !== 'Admin' && allowed(x.t + ' ' + (x.k || '')))));
    const allowedNames = new Set(catalog.map(x => x.t));
    const guideRows = (Array.isArray(data.guide) ? data.guide : []).map(row => {
      const title = stripTags(row?.[1] || ''), steps = (Array.isArray(row?.[2]) ? row[2] : []).map(stripTags).filter(allowed);
      return { title, text: steps.join(' '), s: scoreText(title + ' ' + steps.join(' '), w) + (w.some(k => title.toLowerCase().includes(k)) ? 1.5 : 0) };
    }).filter(r => r.title && r.text && allowed(r.title + ' ' + r.text));
    const newKind = data.newKind || { new: 'New', better: 'Improved', fixed: 'Fixed' };
    const whatsNewRows = [];
    for (const u of (Array.isArray(data.whatsNew) ? data.whatsNew : [])) {
      for (const x of (Array.isArray(u?.items) ? u.items : [])) {
        if (!Array.isArray(x)) continue;
        if (!isAdmin && x[5] && allowedNames.size && !allowedNames.has(x[5])) continue;
        const line = `${newKind[x[0]] || 'Update'}: ${stripTags(x[2])} — ${stripTags(x[3])}${x[4] ? ` (${stripTags(x[4])})` : ''} [update ${u.n}, ${u.d}]`;
        if (!allowed(line)) continue;
        whatsNewRows.push({ line, n: u.n || 0, s: scoreText(line, w) });
      }
    }
    const changeRows = [];
    for (const rel of (Array.isArray(data.changes) ? data.changes : [])) {
      for (const it of (Array.isArray(rel?.items) ? rel.items : [])) {
        const raw = Array.isArray(it) ? it[0] : it;
        const line = `${stripTags(raw)} [v${rel.v || ''}]`;
        if (!line || !allowed(line)) continue;
        changeRows.push({ line, s: scoreText(line, w) });
      }
    }
    const askNew = /\b(?:new|update|updates|changed|changes|changelog|recent|latest|version|added)\b/i.test(q);
    const topGuide = [...guideRows].sort((a, b) => b.s - a.s).filter((r, i) => r.s > 0 || i < 4).slice(0, 6);
    const topPages = [...catalog].map(x => ({ ...x, s: scoreText(x.t + ' ' + (x.k || '') + ' ' + (x.cat || ''), w) })).sort((a, b) => b.s - a.s);
    const matchedPages = topPages.filter(x => x.s > 0).slice(0, 12);
    const pageSummary = (matchedPages.length ? matchedPages : catalog.slice(0, 24)).map(x => `${x.t}${x.cat ? ` (${x.cat})` : ''}`).join(', ');
    const topNew = [...whatsNewRows].sort((a, b) => (askNew ? b.s * 2 + (b.n / 1000) : b.s) - (askNew ? a.s * 2 + (a.n / 1000) : a.s))
      .filter((x, i) => x.s > 0 || (askNew && i < 6) || i < 3).slice(0, askNew ? 8 : 4);
    const topChanges = [...changeRows].sort((a, b) => b.s - a.s).filter(x => x.s > 0).slice(0, 5);
    const parts = [
      'LOCKINLAH SITE GUIDE (answer questions about the LockInLah website ONLY from these facts. Never mention internal docs or admin-only areas. If a feature or setting is not listed here, say honestly you could not find it in LockInLah’s guide and suggest Help → Feedback):',
      data.view ? `Current page: ${data.view}${data.project ? ` · Active project: ${data.project}` : ''}.` : '',
      pageSummary ? `Available pages (${matchedPages.length ? 'closest matches' : 'overview'}): ${pageSummary}.` : '',
      topGuide.length ? 'Help guide:\n' + topGuide.map(r => `- ${r.title}: ${r.text}`).join('\n') : '',
      topNew.length ? 'Recent updates (What’s new):\n' + topNew.map(x => '- ' + x.line).join('\n') : '',
      topChanges.length ? 'Earlier release notes:\n' + topChanges.map(x => '- ' + x.line).join('\n') : '',
      data.trackerGuide && /\btracker\b/i.test(q) ? 'Tracker guide:\n' + stripTags(data.trackerGuide).slice(0, 900) : ''
    ].filter(Boolean);
    return '\n\n' + parts.join('\n').slice(0, maxChars);
  }

  const WORK_ASK = /\b(?:my|our)\s+(?:\w+\s+){0,2}?(?:projects?|modules?|subjects?|courses?|notes?|reminders?|to-?dos?|tasks?|files?|slides?|pdfs?|lectures?|vault|timetable|schedule|classes?|lessons?|deadlines?|tests?|exams?|assessments?|tracker|steps?|quiz(?:zes)?|results?|scores?|mistakes?|wrong(?:\s+answers?)?|weak(?:est|ness\w*)?|progress|saved\s+work|homework|hw|assignments?)\b|\b(?:all\s+(?:my|saved)\s+(?:projects?|notes?|files?|tasks?|deadlines?|quizzes?)|what(?:'s| is)\s+(?:due|coming up|next|on\s+today|left\s+to\s+do)|what\s+should\s+i\s+(?:revise|study|do\s+next)|am\s+i\s+free|across\s+(?:all\s+)?(?:my\s+)?projects?|saved\s+work|(?:wat|what)\s+time\s+(?:is\s+)?(?:my\s+|our\s+)?(?:next\s+)?(?:class|lesson|lecture|tutorial|lab)|(?:next|upcoming|coming)\s+(?:class|lesson|lecture|tutorial|lab|test|exam|quiz|deadline|assignment)s?|\boverdue\b|\b(?:any|got)\s+(?:\w+\s+)?(?:tests?|exams?|quiz(?:zes)?|deadlines?|assignments?|homework|projects?)\s+(?:coming\s+up|soon|this\s+week|next\s+week)|anything\s+(?:due|overdue|left|coming\s+up)|(?:any|got)\s+(?:\w+\s+)?(?:class|lesson|test|exam|quiz)(?:es)?\s+(?:tmr|tmrw|tomorrow|today|tdy|later|this\s+week)|(?:got|have)\s+(?:any\s+)?(?:homework|hw|assignments?|deadlines?|tests?|exams?|quizzes?|tasks?|classes?|lessons?)(?:\s+(?:due|coming\s+up|today|tomorrow|this\s+week|next\s+week))?)\b/i;
  const WORK_ASK_ZH = /(?:我的|我)(?:考试|测验|作业|功课|课|课程|项目|笔记|时间表|截止)|(?:考试|作业|功课)(?:什么时候|几时)|(?:明天|今天|下周)(?:有)?(?:什么)?(?:课|考试)|ujian saya|kerja rumah saya|kelas saya|jadual saya|私の(?:テスト|試験|宿題|授業)/;
  function isUserWorkQuestion(q, projectNames = []) {
    const s = String(q || '').trim();
    if (!s) return false;
    const c = window.aiFacts?.casual?.(s) || s;
    if (WORK_ASK.test(s) || WORK_ASK_ZH.test(s) || WORK_ASK.test(c) || /\bwhat (?:class(?:es)?|lessons?|tests?|exams?)\b.*\b(?:i|we) (?:got|have)\b/.test(c)) return true;
    if (!Array.isArray(projectNames) || !projectNames.length) return false;
    const low = ' ' + s.toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' ';
    for (const raw of projectNames) {
      const name = String(raw || '').trim();
      if (!name) continue;
      const full = name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (full.length >= 3 && low.includes(' ' + full + ' ')) return true;
      const code = name.split(/[\s·:(\-]+/)[0];
      if (code && /^[A-Za-z][A-Za-z0-9]{1,5}$/.test(code) && !SITE_STOP.has(code.toLowerCase()) && low.includes(' ' + code.toLowerCase() + ' ')) return true;
    }
    return false;
  }
  function bestPassage(text, w, limit = 600) {
    const clean = String(text || '').replace(/\r/g, '').trim();
    if (!clean) return '';
    if (clean.length <= limit) return clean;
    const chunks = clean.split(/\n\s*\n|\n(?=#)/).map(x => x.trim()).filter(Boolean);
    let best = chunks[0] || clean.slice(0, limit), top = -1;
    for (const c of chunks) {
      const sc = scoreText(c, w);
      if (sc > top) { top = sc; best = c; }
    }
    return best.slice(0, limit);
  }
  function userWorkContext(q, snap = {}, opts = {}) {
    const maxChars = opts.maxChars || 5500, w = siteWords(q), lowQ = String(q || '').toLowerCase();
    const projects = Array.isArray(snap.projects) ? snap.projects.filter(x => x && typeof x === 'object') : [];
    const notes = Array.isArray(snap.notes) ? snap.notes.filter(x => x && typeof x === 'object') : [];
    const timetable = Array.isArray(snap.timetable) ? snap.timetable.filter(x => x && typeof x === 'object') : [];
    const classes = Array.isArray(snap.classes) ? snap.classes.filter(x => x && typeof x === 'object') : [];
    const trackers = Array.isArray(snap.trackers) ? snap.trackers.filter(x => x && typeof x === 'object') : [];
    const studyFiles = Array.isArray(snap.studyFiles) ? snap.studyFiles.filter(x => x && typeof x === 'object') : [];
    const matchedProjs = new Set();
    for (const p of projects) {
      const pn = String(p.name || '').toLowerCase(), code = pn.split(/[\s·:(\-]+/)[0];
      if ((pn && lowQ.includes(pn)) || (code && code.length >= 2 && new RegExp('\\b' + code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(lowQ))) matchedProjs.add(p.id);
    }
    const wantAll = /\b(?:all|every|across|overview|summary|summari[sz]e|brief|saved work|what do i have|list)\b/i.test(q);
    const wantNotes = wantAll || /\b(?:notes?|remind\w*|to-?do|tasks?|due|today|tomorrow|late)\b/i.test(q);
    const wantTT = wantAll || matchedProjs.size > 0 || /\b(?:timetable|schedule|class(?:es)?|lessons?|deadlines?|tests?|exams?|assessments?|due|coming up|next|week|today|tomorrow|busy|free)\b/i.test(q);
    const wantTrk = wantAll || matchedProjs.size > 0 || /\b(?:tracker|tasks?|to-?do|steps?|progress|milestones?|project)\b/i.test(q);
    const wantQuiz = wantAll || matchedProjs.size > 0 || /\b(?:quiz(?:zes)?|results?|scores?|mistakes?|wrong|weak\w*|progress|revise|study|topics?|labs?)\b/i.test(q);
    const wantFiles = wantAll || /\b(?:notes?|files?|slides?|pdfs?|lectures?|topics?|study|material|explain|summari[sz]e|what does|say about)\b/i.test(q) || matchedProjs.size > 0;
    const lines = [];
    let hits = 0;

    if (projects.length) {
      const pList = projects.map(p => {
        const qStat = p.quizTotal ? `quiz ${p.quizTried || 0}/${p.quizTotal} tried (${p.quizRight || 0} right, ${p.quizWrong || 0} wrong)` : 'no quiz yet';
        const extras = [
          p.active ? 'currently open' : '',
          qStat,
          p.fileCount ? `${p.fileCount} study file${p.fileCount === 1 ? '' : 's'}` : '',
          p.upcomingCount ? `${p.upcomingCount} upcoming deadline${p.upcomingCount === 1 ? '' : 's'}` : '',
          p.openTasks ? `${p.openTasks} open tracker task${p.openTasks === 1 ? '' : 's'}` : ''
        ].filter(Boolean).join(', ');
        return `- ${p.name}: ${extras}`;
      });
      lines.push('Saved projects (all projects, not only the currently open one):\n' + pList.join('\n'));
      if (wantAll || matchedProjs.size) hits++;
    }

    if (wantFiles && studyFiles.length) {
      const ranked = studyFiles.map(f => {
        const inProj = matchedProjs.has(f.projId);
        const titleSc = scoreText((f.projName || '') + ' ' + (f.title || ''), w) * 2;
        const bodySc = scoreText(f.text || '', w);
        return { f, s: titleSc + bodySc + (inProj ? 3 : 0), hit: titleSc > 0 || bodySc > 0 || inProj };
      }).filter(x => x.hit || (wantAll && studyFiles.length <= 6)).sort((a, b) => b.s - a.s).slice(0, 4);
      if (ranked.length) {
        hits += ranked.length;
        lines.push('From your saved study files:\n' + ranked.map(({ f }) => `- [${f.projName} · ${f.title}]: ${bestPassage(f.text, w, 650)}`).join('\n'));
      }
    }

    if (wantNotes && notes.length) {
      const scored = notes.map(n => ({ n, s: scoreText((n.text || '') + ' ' + (n.desc || ''), w) + (n.done ? 0 : 0.4) }))
        .sort((a, b) => b.s - a.s);
      const picked = (scored.some(x => x.s >= 1) ? scored.filter(x => x.s >= 1) : scored.filter(x => !x.n.done)).slice(0, 12);
      if (picked.length) {
        hits += picked.length;
        lines.push('From your saved Notes (My Notes):\n' + picked.map(({ n }) => `- [${n.done ? 'Done' : 'Pending'}] ${short(n.text, 140)}${n.day ? ` (${n.day}${n.time ? ' ' + n.time : ''})` : ''}${n.desc ? ' — ' + short(n.desc, 160) : ''}`).join('\n'));
      }
    }

    if (wantTT && (timetable.length || classes.length)) {
      const ttFiltered = timetable.filter(e => !matchedProjs.size || matchedProjs.has(e.projId) || scoreText((e.title || '') + ' ' + (e.projName || ''), w) > 0);
      const ttList = (ttFiltered.length ? ttFiltered : timetable).slice(0, 12);
      if (classes.length || ttList.length) {
        hits += ttList.length + classes.length;
        const cTxt = classes.length ? 'Today’s classes: ' + classes.map(c => `${c.name} (${c.time}${c.room ? ', ' + c.room : ''})`).join('; ') : '';
        const eTxt = ttList.map(e => `- [${e.projName || 'General'}] ${e.title}: ${e.date}${e.days != null ? ` (${e.days === 0 ? 'today' : e.days === 1 ? 'tomorrow' : e.days > 1 ? `in ${e.days} days` : `${-e.days} days ago`})` : ''}${e.done ? ' [Done]' : ''}`).join('\n');
        lines.push('From your Timetable & Deadlines:\n' + [cTxt, eTxt].filter(Boolean).join('\n'));
      }
    }

    if (wantTrk && trackers.length) {
      const scored = trackers.map(t => {
        const txt = [t.projName, t.name, t.role, ...(t.todos || []).map(x => x.text + ' ' + (x.note || '')), ...(t.steps || []).map(x => x.title + ' ' + (x.result || ''))].join(' ');
        return { t, s: scoreText(txt, w) + (matchedProjs.has(t.projId) ? 3 : 0) };
      }).sort((a, b) => b.s - a.s);
      const picked = (scored.some(x => x.s > 0) ? scored.filter(x => x.s > 0) : scored).slice(0, 5);
      if (picked.length) {
        hits += picked.length;
        lines.push('From your Tracker tasks & steps:\n' + picked.map(({ t }) => {
          const open = (t.todos || []).filter(x => !x.done).slice(0, 6).map(x => `  • [Todo] ${short(x.text, 120)}${x.section ? ` (${x.section})` : ''}`);
          const doneN = (t.todos || []).filter(x => x.done).length;
          const steps = (t.steps || []).slice(-4).map(x => `  • [Step${x.date ? ' ' + x.date : ''}] ${short(x.title, 100)}${x.result ? ': ' + short(x.result, 100) : ''}`);
          return `- [${t.projName || 'Unassigned'} · ${t.name}] (${open.length} open shown, ${doneN} done)\n` + [...open, ...steps].join('\n');
        }).join('\n'));
      }
    }

    if (wantQuiz && projects.some(p => p.quizTried || (p.wrong || []).length)) {
      const qProjs = projects.filter(p => p.quizTried || (p.wrong || []).length)
        .filter(p => !matchedProjs.size || matchedProjs.has(p.id));
      const useProjs = qProjs.length ? qProjs : projects.filter(p => p.quizTried || (p.wrong || []).length);
      if (useProjs.length) {
        hits += useProjs.length;
        const blocks = useProjs.slice(0, 6).map(p => {
          const weak = (p.topics || []).filter(t => t.tried > 0).sort((a, b) => (a.right / a.tried) - (b.right / b.tried)).slice(0, 4)
            .map(t => `${t.name}: ${t.right}/${t.tried} right`).join('; ');
          const wrongs = (p.wrong || []).slice(0, matchedProjs.size ? 8 : 3).map(x => `  • [${x.topic || 'Quiz'}] ${short(x.q, 140)}${x.mine ? ` (your answer: ${short(x.mine, 60)}; right: ${short(x.right, 60)})` : ''}`);
          return `- [${p.name}] ${p.quizRight || 0}/${p.quizTried || 0} right (${p.quizWrong || 0} wrong of ${p.quizTotal || 0})${weak ? '. Topics: ' + weak : ''}${wrongs.length ? '\n' + wrongs.join('\n') : ''}`;
        });
        lines.push('From your Quiz results (across projects):\n' + blocks.join('\n'));
      }
    }

    const head = 'SAVED USER WORK (from this student’s LockInLah account/device across all saved projects). Clearly distinguish what comes from their saved work (naming the project/section) vs general knowledge. If something they asked about is NOT listed below, say honestly that you could not find it in their saved work instead of guessing.';
    if (!hits) {
      const pNames = projects.map(p => p.name).join(', ') || 'none saved yet';
      return `\n\n${head}\nChecked all saved projects (${pNames}), notes, study files, timetable, tracker, and quiz results. No matching saved item was found for this question — tell the student honestly.`;
    }
    return '\n\n' + (head + '\n' + lines.join('\n\n')).slice(0, maxChars);
  }

  /* ---------- 5. Custom Anime AI character / persona store & clean spoken filter ---------- */
  const PERSONA_KEY = 'amlq-revi-persona';
  const PERSONA_PRESETS = [
    { id: 'study-buddy', label: 'Study Buddy', prompt: 'Warm, perceptive study buddy who explains clearly with plain words and everyday examples.' },
    { id: 'cheerful', label: 'Cheerful Friend', prompt: 'Upbeat, encouraging friend who keeps study sessions light, energetic, and practical without being cheesy.' },
    { id: 'calm-mentor', label: 'Calm Mentor', prompt: 'Composed, patient mentor who breaks tricky ideas into calm, structured steps and checks understanding.' },
    { id: 'playful', label: 'Playful', prompt: 'Quick-witted, friendly companion with light humour who still gives crisp, accurate answers.' },
    { id: 'custom', label: 'Custom', prompt: '' }
  ];
  const DEFAULT_PERSONA = {
    id: 'revi',
    name: 'Revi',
    preset: 'study-buddy',
    prompt: PERSONA_PRESETS[0].prompt,
    voice: '',
    pitch: 1.04,
    rate: 1.0,
    noStageWords: true,
    avatarMode: '',
    animeCast: 'sori'
  };
  const clampNum = (v, lo, hi, fallback) => { const n = Number(v); return Number.isFinite(n) ? Math.round(Math.min(hi, Math.max(lo, n)) * 100) / 100 : fallback; };
  function normalizeProfile(raw, fallbackId) {
    const id = String(raw?.id || fallbackId || 'p-' + Date.now().toString(36)).replace(/[^a-z0-9_-]/gi, '').slice(0, 24) || 'revi';
    const isDef = id === 'revi';
    const preset = PERSONA_PRESETS.some(p => p.id === raw?.preset) ? raw.preset : 'study-buddy';
    const presetPrompt = PERSONA_PRESETS.find(p => p.id === preset)?.prompt || DEFAULT_PERSONA.prompt;
    const name = String(raw?.name ?? (isDef ? 'Revi' : 'Companion')).replace(/\s+/g, ' ').trim().slice(0, 28) || (isDef ? 'Revi' : 'Companion');
    const prompt = String(raw?.prompt ?? presetPrompt).trim().slice(0, 600);
    const avatarMode = ['anime', 'vrm', 'vrm2d', 'cinematic', 'classic', ''].includes(raw?.avatarMode) ? raw.avatarMode : '';
    const animeCast = ['sori', 'nukoruku', 'lana'].includes(raw?.animeCast) ? raw.animeCast : 'sori';
    return {
      id, name, preset, prompt,
      voice: String(raw?.voice || '').slice(0, 140),
      pitch: clampNum(raw?.pitch, 0.7, 1.4, 1.04),
      rate: clampNum(raw?.rate, 0.8, 1.3, 1.0),
      noStageWords: raw?.noStageWords !== false,
      avatarMode, animeCast
    };
  }
  function loadPersona() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(PERSONA_KEY) || 'null'); } catch {}
    const list = Array.isArray(raw?.profiles) ? raw.profiles.map((p, i) => normalizeProfile(p, i ? 'c' + i : 'revi')) : [];
    const seen = new Set();
    const profiles = [];
    const reviRow = list.find(p => p.id === 'revi') || { ...DEFAULT_PERSONA };
    profiles.push(normalizeProfile(reviRow, 'revi'));
    seen.add('revi');
    for (const p of list) {
      if (seen.has(p.id) || profiles.length >= 12) continue;
      seen.add(p.id);
      profiles.push(p);
    }
    const activeId = seen.has(raw?.activeId) ? raw.activeId : 'revi';
    return { activeId, profiles };
  }
  function savePersona(state) {
    const clean = {
      activeId: state?.profiles?.some(p => p.id === state.activeId) ? state.activeId : 'revi',
      profiles: (state?.profiles || [DEFAULT_PERSONA]).slice(0, 12).map((p, i) => normalizeProfile(p, i ? p.id : 'revi'))
    };
    if (!clean.profiles.some(p => p.id === 'revi')) clean.profiles.unshift({ ...DEFAULT_PERSONA });
    try { localStorage.setItem(PERSONA_KEY, JSON.stringify(clean)); } catch {}
    return clean;
  }
  function activePersona(state) {
    const st = state || loadPersona();
    return st.profiles.find(p => p.id === st.activeId) || st.profiles[0] || { ...DEFAULT_PERSONA };
  }
  function selectPersona(id) {
    const st = loadPersona();
    if (st.profiles.some(p => p.id === id)) st.activeId = id;
    return savePersona(st);
  }
  function createPersona(name = '') {
    const st = loadPersona();
    const num = st.profiles.length;
    const id = 'p' + Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 4);
    const next = normalizeProfile({
      id,
      name: String(name || `Character ${num}`).trim().slice(0, 28),
      preset: 'cheerful',
      prompt: PERSONA_PRESETS[1].prompt,
      pitch: 1.08,
      rate: 1.0,
      noStageWords: true,
      avatarMode: 'anime',
      animeCast: 'sori'
    }, id);
    st.profiles.push(next);
    st.activeId = next.id;
    return savePersona(st);
  }
  function updatePersona(patch = {}, id) {
    const st = loadPersona();
    const targetId = id || st.activeId;
    st.profiles = st.profiles.map(p => p.id === targetId ? normalizeProfile({ ...p, ...patch, id: p.id }, p.id) : p);
    return savePersona(st);
  }
  function removePersona(id) {
    if (!id || id === 'revi') return loadPersona();
    const st = loadPersona();
    st.profiles = st.profiles.filter(p => p.id !== id);
    if (st.activeId === id) st.activeId = 'revi';
    return savePersona(st);
  }
  function resetPersona(id) {
    const st = loadPersona();
    const targetId = id || st.activeId;
    if (targetId === 'revi') {
      st.profiles = st.profiles.map(p => p.id === 'revi' ? { ...DEFAULT_PERSONA } : p);
    } else {
      st.profiles = st.profiles.map(p => p.id === targetId ? normalizeProfile({ ...DEFAULT_PERSONA, id: p.id, name: p.name }, p.id) : p);
    }
    return savePersona(st);
  }
  function promptBlock(profile, opts = {}) {
    const p = profile || activePersona();
    if (!p) return '';
    const isDefault = p.id === 'revi' && p.name === 'Revi' && p.preset === 'study-buddy' && p.prompt === DEFAULT_PERSONA.prompt && p.noStageWords !== false;
    if (isDefault) return '';
    const desc = p.prompt || PERSONA_PRESETS.find(x => x.id === p.preset)?.prompt || DEFAULT_PERSONA.prompt;
    return `\n\nCUSTOM CHARACTER PERSONA: You are speaking as "${p.name}". Personality and style: ${desc} Stay helpful, accurate, and concise. Never break LockInLah safety rules, never fabricate facts or saved-work data, and never claim you performed app actions.${p.noStageWords !== false ? (opts.voice ? ' Write plain spoken sentences only — no *stage actions*, asterisks, markdown formatting, or emojis.' : ' No *stage actions* and no emojis. Use markdown only where it helps, such as code blocks and lists.') : ''}`;
  }
  function cleanSpoken(text, noStageWords = true) {
    let s = String(text || '');
    s = s.replace(/```[\s\S]*?```/g, ' The code is on the screen. ');
    s = s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
    s = s.replace(/https?:\/\/\S+/g, '');
    s = s.replace(/`([^`]+)`/g, '$1');
    if (noStageWords !== false) {
      // Strip *stage actions* / _stage actions_ (1-6 short words in single *...* or _..._) before stripping markdown markers
      s = s.replace(/(?<!\*)\*(?!\*)([a-z][a-z\s,'’-]{1,42})\*(?!\*)/gi, (m, inner) => /\b(?:smiles?|grins?|laughs?|giggles?|chuckles?|nods?|waves?|blush\w*|sighs?|winks?|tilts?\s+head|leans?|thinks?|pauses?|shrugs?|cheers?|claps?|hums?|beams?|gasps?|stares?|glances?|whispers?|excited\w*|softly|quietly|happily|gently|playfully|nervously|warmly)\b/i.test(inner) ? ' ' : inner);
      s = s.replace(/(^|[\s(])_([a-z][a-z\s,'’-]{1,42})_(?=$|[\s).,!?])/gi, (m, pre, inner) => pre + (/\b(?:smiles?|grins?|laughs?|giggles?|chuckles?|nods?|waves?|blush\w*|sighs?|winks?|tilts?\s+head|leans?|thinks?|pauses?|shrugs?|cheers?|claps?|hums?|beams?|gasps?|stares?|glances?|whispers?)\b/i.test(inner) ? ' ' : inner));
      // Strip emojis, variation selectors, ZWJ sequences, keycaps, and regional indicator flags
      s = s.replace(/[\u{1F1E6}-\u{1F1FF}]{2}|[0-9#*]\uFE0F?\u20E3|[\p{Extended_Pictographic}\u2600-\u27BF\uFE0E\uFE0F\u200D]+/gu, ' ');
    }
    s = s.replace(/^\s*[-*•]\s+/gm, '');
    s = s.replace(/[*_#>~`|]/g, ' ');
    s = s.replace(/([^.!?:])\n+/g, '$1. ');
    return s.replace(/\s+/g, ' ').replace(/\s+([.!?,;:])/g, '$1').trim();
  }
  function rankVoices(list = []) {
    const seen = new Set(), out = [];
    const score = v => {
      const n = String(v?.name || '');
      let s = 0;
      if (/natural|neural/i.test(n)) s += 50;
      if (/online/i.test(n)) s += 30;
      if (/aria|jenny|sonia|libby|emma|luna|ava|samantha|nanami|mayu|google/i.test(n)) s += 15;
      if (/^en\b/i.test(v?.lang || '')) s += 10;
      return s;
    };
    for (const v of [...list].sort((a, b) => score(b) - score(a) || String(a?.name || '').localeCompare(String(b?.name || '')))) {
      if (!v?.name || seen.has(v.name)) continue;
      seen.add(v.name);
      out.push(v);
    }
    return out;
  }
  const persona = {
    KEY: PERSONA_KEY, PRESETS: PERSONA_PRESETS, DEFAULT: DEFAULT_PERSONA,
    load: loadPersona, save: savePersona, active: activePersona,
    select: selectPersona, create: createPersona, update: updatePersona,
    remove: removePersona, reset: resetPersona, promptBlock, cleanSpoken, rankVoices
  };

  const HEAT = { chat: .7, care: .4, make: .6, think: .1, pick: .7, follow: .5, know: .25 };
  function style(k, text, before) {
    const base = STYLE[k] || STYLE.know;
    if (k !== 'comfort' || !text) return base;
    const prior = continuingSupport(text, before);
    return listeningRequest(text) || (prior && listeningRequest(prior))
      ? base + 'They asked you to listen. Respond to their latest detail without a question or suggestion. '
      : base;
  }
  window.reviLive = { wantsResults, recentTopic, recall, analyse, analysisRequest, markdownRequest, markdownPanel, capabilities, find, tripOf, self, neat, imageQuery, kind, style, heat: k => HEAT[k] ?? .25, exact, whole, isSiteQuestion, siteContext, isUserWorkQuestion, userWorkContext, persona };
})();
