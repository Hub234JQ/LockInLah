/* LockInLah - Singapore news for the Daily Read page and for Revi.
   Reads the free public feeds of CNA and The Straits Times straight from this browser. Nothing about the student is sent.
   window.sgNews: get(force) -> list, saved() -> list kept on this device, bad(list), today(list), answer(question) -> text or null */
(function () {
  const CNA = 'https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml&category=10416';
  const ST = 'https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent('https://www.straitstimes.com/news/singapore/rss.xml');
  const KEY = 'rq-sg-news', FRESH = 30 * 60000, KEEP = 7 * 86400000;
  /* what makes a headline "bad news", in the order they are tried */
  const KINDS = [
    ['Scam', /\b(?:scam\w*|cheat\w*|fraud\w*|phishing|money mules?|launder\w*|impersonat\w*)\b/i],
    ['Fire', /\b(?:fires?|blaze|explo\w+|burn(?:s|t|ed))\b/i],
    ['Accident', /\b(?:accidents?|crash\w*|collision|collid\w+|hit by|knocked down|fell from|falls from|injur\w+|taken to hospital|hospitalised|drown\w*)\b/i],
    ['Death', /\b(?:dies|died|dead|deaths?|killed|fatal\w*|body found)\b/i],
    ['Crime', /\b(?:police|arrest\w*|charged|jail\w*|court|murder\w*|assault\w*|stab\w*|knife|robb\w*|theft|thie\w+|stole\w*|molest\w*|rap(?:e|ed|ist)|drugs?|fined|sentenced|illegal\w*|smuggl\w*|vandal\w*|shot|shooting|weapons?|abus\w+|harass\w*|vap(?:e|es|ing)|kpods?)\b/i],
    ['Health', /\b(?:dengue|covid\S*|virus|outbreak|food poisoning|recall\w*|infect\w*|measles|tuberculosis|contaminat\w*)\b/i],
    ['Weather', /\b(?:flood\w*|haze|heavy rain|storms?|heatwave|lightning)\b/i],
    ['Transport', /\b(?:break ?downs?|delay\w*|disrupt\w*|train fault|signal\w* fault|congestion|stranded)\b/i],
    ['Money', /\b(?:layoffs?|retrench\w*|job cuts|inflation|price hikes?|prices? (?:rise|up|to go up)|fare hikes?|closures?|shutting|to shut|bankrupt\w*|losses)\b/i],
    ['Warning', /\b(?:warn\w*|alert|hazard\w*|unsafe|data (?:breach|leak)|hack\w*|cyber\w*|ban(?:s|ned)?|missing)\b/i]
  ];
  const kind = t => KINDS.find(k => k[1].test(t))?.[0] || '';
  const plain = html => { const d = new DOMParser().parseFromString(String(html || ''), 'text/html'), once = d.body.textContent || ''; return (/&\w+;|<\w/.test(once) ? new DOMParser().parseFromString(once, 'text/html').body.textContent : once).replace(/\s+/g, ' ').trim(); };
  const safe = u => { try { const x = new URL(u); return x.protocol === 'https:' && /(?:^|\.)(?:channelnewsasia|straitstimes)\.com$/.test(x.hostname) ? x.href : ''; } catch { return ''; } };
  const photo = u => {
    if (!u) return '';
    try {
      const x = new URL(u);
      if (x.protocol !== 'https:' || x.username || x.password || x.port) return '';
      const stImage = x.hostname === 'cassette.sphdigital.com.sg' && x.pathname.startsWith('/image/straitstimes/');
      return stImage || x.hostname === 'dam.mediacorp.sg' || safe(u) ? x.href : '';
    } catch { return ''; }
  };
  // The ST feed omits photos. Read only the public metadata near the start
  // of the page, without sending cookies or loading resources from its HTML.
  const pendingPhotos = new Map();
  async function articlePhoto(url) {
    const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', signal: AbortSignal.timeout(8000) });
    if (!r.ok || !r.body) return '';
    const reader = r.body.getReader(), decoder = new TextDecoder();
    let head = '';
    try {
      while (head.length < 65536) {
        const { done, value } = await reader.read();
        if (done) break;
        head += decoder.decode(value, { stream: true }).slice(0, 65536 - head.length);
        for (const [tag] of head.matchAll(/<meta\s+[^>]*>/gi)) {
          if (!/\b(?:property|name)\s*=\s*["'](?:og:image|twitter:image)["']/i.test(tag)) continue;
          const image = photo(tag.match(/\bcontent\s*=\s*(["'])(.*?)\1/i)?.[2]?.replace(/&amp;/gi, '&'));
          if (image) return image;
        }
        if (/<\/head>/i.test(head)) break;
      }
      return '';
    } finally { reader.cancel().catch(() => {}); }
  }
  // ST does not let other sites read its pages, so fall back to the free Jina
  // Reader, which returns the page's public metadata and text.
  const pages = new Map();
  function viaReader(url) {
    if (!safe(url)) return Promise.resolve(null);
    if (!pages.has(url)) pages.set(url, fetch('https://r.jina.ai/' + url, { headers: { Accept: 'application/json', 'X-Retain-Images': 'none' }, credentials: 'omit', signal: AbortSignal.timeout(20000) })
      .then(r => r.ok ? r.json() : null).then(j => {
        const d = j?.data; if (!d) return null; const m = d.metadata || {};
        return { image: photo(m['og:image'] || m['twitter:image']), title: plain(d.title), text: String(d.content || '') };
      }).catch(() => { pages.delete(url); return null; }));
    return pages.get(url);
  }
  // Paragraphs of the story as plain text (no links, pictures or page menus).
  async function read(url) {
    const p = await viaReader(url); if (!p) return null;
    const paras = p.text.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').split(/\n\s*\n/)
      .map(x => x.replace(/^#+\s*|[*_`>]+/g, '').replace(/\s+/g, ' ').trim())
      .filter(x => x.length > 60 && !/^(?:advertisement|sign up|subscribe|read more|related|follow us|share this)/i.test(x) && !/cookies|newsletter|download the app/i.test(x));
    return { image: p.image, paras: [...new Set(paras)].slice(0, 60) };
  }
  function resolvePhoto(url) {
    if (!/^https:\/\/www\.straitstimes\.com\/singapore\//.test(safe(url))) return Promise.resolve('');
    if (!pendingPhotos.has(url)) {
      const task = articlePhoto(url).catch(() => '').then(image => image || viaReader(url).then(p => p?.image || '')).then(image => {
        if (image) {
          const data = store(), row = data.l.find(x => x.u === url);
          if (row) {
            row.image = image;
            try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {}
          }
        }
        return image;
      }).catch(() => '').finally(() => pendingPhotos.delete(url));
      pendingPhotos.set(url, task);
    }
    return pendingPhotos.get(url);
  }
  const item = (title, url, about, when, from, image) => { const t = plain(title).slice(0, 220), at = +new Date(when); return t && safe(url) && at ? { t, u: safe(url), s: plain(about).slice(0, 260), at: Math.min(at, Date.now()), from, image: photo(image), k: kind(t) } : null; };

  async function cna() {
    const r = await fetch(CNA, { credentials: 'omit', signal: AbortSignal.timeout(12000) }); if (!r.ok) throw Error('CNA ' + r.status);
    const x = new DOMParser().parseFromString(await r.text(), 'text/xml'), get = (n, k) => n.getElementsByTagName(k)[0]?.textContent || '';
    return [...x.getElementsByTagName('item')].map(n => item(get(n, 'title'), get(n, 'link').trim(), get(n, 'description'), get(n, 'pubDate'), 'CNA',
      ['media:thumbnail', 'media:content', 'enclosure'].map(tag => n.getElementsByTagName(tag)[0]?.getAttribute('url')).find(photo)));
  }
  async function st() {
    const r = await fetch(ST, { credentials: 'omit', signal: AbortSignal.timeout(12000) }), j = await r.json(); if (j.status !== 'ok') throw Error('ST');
    return (j.items || []).map(n => item(n.title, n.link, n.description, String(n.pubDate).replace(' ', 'T') + 'Z', 'The Straits Times', [n.thumbnail, n.enclosure?.link].find(photo)));
  }
  function store() { try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && Array.isArray(o.l)) return o; } catch {} return { at: 0, l: [] }; }
  const saved = () => store().l.filter(x => x && x.t && safe(x.u)).map(x => ({ ...x, image: photo(x.image), k: kind(x.t) }));
  let busy = null;
  function get(force) {
    const o = store(); if (!force && o.version === 2 && o.l.length && Date.now() - o.at < FRESH) return Promise.resolve(saved());
    return busy ||= (async () => {
      const got = (await Promise.allSettled([cna(), st()])).flatMap(r => r.status === 'fulfilled' ? r.value.filter(Boolean) : []);
      if (!got.length) { if (o.l.length) return saved(); throw Error('No news'); }
      /* keep the last week, so yesterday's news is still there */
      const previous = saved(), images = new Map(previous.map(x => [x.u, x.image]));
      for (const x of got) x.image ||= images.get(x.u) || '';
      const seen = new Set(), l = [...got, ...previous].filter(x => { const k = x.t.toLowerCase().slice(0, 60); if (seen.has(k) || seen.has(x.u) || Date.now() - x.at > KEEP) return false; seen.add(k); seen.add(x.u); return true; }).sort((a, b) => b.at - a.at).slice(0, 160);
      try { localStorage.setItem(KEY, JSON.stringify({ version: 2, at: Date.now(), l })); } catch {}
      return l;
    })().finally(() => { busy = null; });
  }
  const calendar = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Singapore' });
  const day = at => calendar.format(at);
  const bad = l => l.filter(x => x.k), today = l => l.filter(x => day(x.at) === day(Date.now()));
  /* "any bad news today", "what happened in Singapore" */
  const asks = q => { const t = ' ' + String(q).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim() + ' '; return t.length < 90 && !/ (?:fake news|news article|write|essay|classif\w*|dataset|headline model) /.test(t) && (/ (?:singapore|sg|local|todays|latest|bad) news /.test(t) || / news (?:today|now|in singapore|in sg) /.test(t) || /^ (?:any |the |show |show me |tell me |read |read me |whats |what is |give me |open )*(?:the )?news(?: please)? $/.test(t) || / (?:what|anything) (?:bad )?(?:happened|happen|is happening|happening)(?: bad)?(?: today)? in (?:singapore|sg)(?: today)? /.test(t)); };
  /* both papers write about the same thing, so keep one of each story */
  const words = t => new Set(t.toLowerCase().replace(/[^a-z0-9.]+/g, ' ').split(' ').filter(w => w.length > 2 && !/^(?:the|and|for|with|from|after|over|that|this|says?|singapore|people|about|into|was|were|are|has|have|not|but)$/.test(w)));
  const once = l => { const kept = []; return l.filter(x => { const w = words(x.t); if (kept.some(k => { let n = 0; w.forEach(y => k.has(y) && n++); return n >= 3 && n / Math.min(w.size, k.size) >= .4; })) return false; kept.push(w); return true; }); };
  const pick = l => { const b = once(bad(l)), t = today(b); return t.length >= 3 ? [t, 'today'] : [b.slice(0, 8), 'lately']; };
  async function answer(q) {
    if (!asks(q)) return null;
    let l; try { l = await get(); } catch { return { text: 'I could not reach the news just now. Check your internet and ask again.', list: [] }; }
    const [b, when] = pick(l); if (!b.length) return { text: 'Good news: I found nothing bad in the Singapore headlines.', list: [] };
    return { text: `Bad news in Singapore ${when}:\n` + b.slice(0, 5).map(x => `- **${x.k}:** ${x.t} (${x.from})`).join('\n'), list: b.slice(0, 5) };
  }
  window.sgNews = { resolvePhoto, read, get, saved, bad, today, day, asks, pick, answer, at: () => store().at, kinds: KINDS.map(k => k[0]) };
  /* once a day, quietly, so Revi has it ready in the morning */
  setTimeout(() => { if (navigator.onLine && !navigator.connection?.saveData && window.SY?.user && !window.SY.user.isAnonymous && Date.now() - store().at > 6 * 3600000) get().catch(() => {}); }, 15000);
})();
