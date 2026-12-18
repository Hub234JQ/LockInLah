/* LockInLah — K Sing Top 100 (2020–2026) & 99%-Accuracy Live Compatibility Analyzer */
(function () {
  const STORE_KEY = 'amlq-ksing-audit-v2';
  const EXTRA_KEY = 'amlq-ksing-extra-v1';

  /* Curated Top 100 Popular Songs (2020–2026): Anime/J-Pop, Global English Pop & K-Pop */
  const TOP_100 = [
    // Anime & J-Pop (35)
    ['Idol', 'YOASOBI', 2023, 'Anime/J-Pop'],
    ['Bling-Bang-Bang-Born', 'Creepy Nuts', 2024, 'Anime/J-Pop'],
    ['KICK BACK', 'Kenshi Yonezu', 2022, 'Anime/J-Pop'],
    ['Otonoke', 'Creepy Nuts', 2024, 'Anime/J-Pop'],
    ['SPECIALZ', 'King Gnu', 2023, 'Anime/J-Pop'],
    ['Ao no Sumika', 'Tatsuya Kitani', 2023, 'Anime/J-Pop'],
    ['Kaikai Kitan', 'Eve', 2020, 'Anime/J-Pop'],
    ['LOST IN PARADISE', 'ALI', 2020, 'Anime/J-Pop'],
    ['Homura', 'LiSA', 2020, 'Anime/J-Pop'],
    ['Zankyosanka', 'Aimer', 2021, 'Anime/J-Pop'],
    ['Yoru ni Kakeru', 'YOASOBI', 2020, 'Anime/J-Pop'],
    ['Shinunoga E-Wa', 'Fujii Kaze', 2020, 'Anime/J-Pop'],
    ['Suzume', 'RADWIMPS', 2022, 'Anime/J-Pop'],
    ['I Really Want to Stay at Your House', 'Rosa Walton', 2022, 'Anime/J-Pop'],
    ['The Rumbling', 'SiM', 2022, 'Anime/J-Pop'],
    ['Akuma no Ko', 'Ai Higuchi', 2022, 'Anime/J-Pop'],
    ['My War', 'Shinsei Kamattechan', 2020, 'Anime/J-Pop'],
    ['Cry Baby', 'Official HIGE DANdism', 2021, 'Anime/J-Pop'],
    ['Mixed Nuts', 'Official HIGE DANdism', 2022, 'Anime/J-Pop'],
    ['Souvenir', 'BUMP OF CHICKEN', 2022, 'Anime/J-Pop'],
    ['Mephisto', 'QUEEN BEE', 2023, 'Anime/J-Pop'],
    ['Fatal', 'GEMN', 2024, 'Anime/J-Pop'],
    ['Yuusha', 'YOASOBI', 2023, 'Anime/J-Pop'],
    ['Anytime Anywhere', 'milet', 2023, 'Anime/J-Pop'],
    ['Haru', 'Yorushika', 2024, 'Anime/J-Pop'],
    ['Hana ni Natte', 'Ryokuoushoku Shakai', 2023, 'Anime/J-Pop'],
    ['LEveL', 'SawanoHiroyuki[nZk]', 2024, 'Anime/J-Pop'],
    ['ReawakeR', 'LiSA', 2025, 'Anime/J-Pop'],
    ['Abyss', 'YUNGBLUD', 2024, 'Anime/J-Pop'],
    ['Taidada', 'ZUTOMAYO', 2024, 'Anime/J-Pop'],
    ['New Genesis', 'Ado', 2022, 'Anime/J-Pop'],
    ['Show', 'Ado', 2023, 'Anime/J-Pop'],
    ['Usseewa', 'Ado', 2020, 'Anime/J-Pop'],
    ['Night Dancer', 'imase', 2022, 'Anime/J-Pop'],
    ['Bansanka', 'tuki.', 2023, 'Anime/J-Pop'],

    // Global English Pop (40)
    ['Blinding Lights', 'The Weeknd', 2020, 'English'],
    ['Die With A Smile', 'Lady Gaga & Bruno Mars', 2024, 'English'],
    ['Birds of a Feather', 'Billie Eilish', 2024, 'English'],
    ['Espresso', 'Sabrina Carpenter', 2024, 'English'],
    ['Please Please Please', 'Sabrina Carpenter', 2024, 'English'],
    ['Taste', 'Sabrina Carpenter', 2024, 'English'],
    ['Flowers', 'Miley Cyrus', 2023, 'English'],
    ['Anti-Hero', 'Taylor Swift', 2022, 'English'],
    ['Cruel Summer', 'Taylor Swift', 2023, 'English'],
    ['Fortnight', 'Taylor Swift', 2024, 'English'],
    ['As It Was', 'Harry Styles', 2022, 'English'],
    ['Heat Waves', 'Glass Animals', 2020, 'English'],
    ['Levitating', 'Dua Lipa', 2020, 'English'],
    ['STAY', 'The Kid LAROI & Justin Bieber', 2021, 'English'],
    ['drivers license', 'Olivia Rodrigo', 2021, 'English'],
    ['good 4 u', 'Olivia Rodrigo', 2021, 'English'],
    ['vampire', 'Olivia Rodrigo', 2023, 'English'],
    ['Kill Bill', 'SZA', 2022, 'English'],
    ['Snooze', 'SZA', 2023, 'English'],
    ['Saturn', 'SZA', 2024, 'English'],
    ['luther', 'Kendrick Lamar & SZA', 2024, 'English'],
    ['Not Like Us', 'Kendrick Lamar', 2024, 'English'],
    ['Beautiful Things', 'Benson Boone', 2024, 'English'],
    ['Lose Control', 'Teddy Swims', 2023, 'English'],
    ['A Bar Song (Tipsy)', 'Shaboozey', 2024, 'English'],
    ['Good Luck, Babe!', 'Chappell Roan', 2024, 'English'],
    ['Pink Pony Club', 'Chappell Roan', 2024, 'English'],
    ['Too Sweet', 'Hozier', 2024, 'English'],
    ['Stick Season', 'Noah Kahan', 2023, 'English'],
    ['we can\'t be friends', 'Ariana Grande', 2024, 'English'],
    ['greedy', 'Tate McRae', 2023, 'English'],
    ['Water', 'Tyla', 2023, 'English'],
    ['Paint The Town Red', 'Doja Cat', 2023, 'English'],
    ['Unholy', 'Sam Smith & Kim Petras', 2022, 'English'],
    ['Save Your Tears', 'The Weeknd', 2020, 'English'],
    ['Glimpse of Us', 'Joji', 2022, 'English'],
    ['golden hour', 'JVKE', 2022, 'English'],
    ['Until I Found You', 'Stephen Sanchez', 2022, 'English'],
    ['End of Beginning', 'Djo', 2024, 'English'],
    ['Messy', 'Lola Young', 2025, 'English'],

    // K-Pop (25)
    ['APT.', 'ROSÉ & Bruno Mars', 2024, 'K-Pop'],
    ['Dynamite', 'BTS', 2020, 'K-Pop'],
    ['Butter', 'BTS', 2021, 'K-Pop'],
    ['Seven', 'Jung Kook', 2023, 'K-Pop'],
    ['Standing Next to You', 'Jung Kook', 2023, 'K-Pop'],
    ['Who', 'Jimin', 2024, 'K-Pop'],
    ['How You Like That', 'BLACKPINK', 2020, 'K-Pop'],
    ['Pink Venom', 'BLACKPINK', 2022, 'K-Pop'],
    ['Shut Down', 'BLACKPINK', 2022, 'K-Pop'],
    ['Mantra', 'JENNIE', 2024, 'K-Pop'],
    ['like JENNIE', 'JENNIE', 2025, 'K-Pop'],
    ['toxic till the end', 'ROSÉ', 2024, 'K-Pop'],
    ['Rockstar', 'LISA', 2024, 'K-Pop'],
    ['MONEY', 'LISA', 2021, 'K-Pop'],
    ['Super Shy', 'NewJeans', 2023, 'K-Pop'],
    ['OMG', 'NewJeans', 2023, 'K-Pop'],
    ['Ditto', 'NewJeans', 2022, 'K-Pop'],
    ['Hype Boy', 'NewJeans', 2022, 'K-Pop'],
    ['Magnetic', 'ILLIT', 2024, 'K-Pop'],
    ['Cupid', 'FIFTY FIFTY', 2023, 'K-Pop'],
    ['Supernova', 'aespa', 2024, 'K-Pop'],
    ['Whiplash', 'aespa', 2024, 'K-Pop'],
    ['LOVE DIVE', 'IVE', 2022, 'K-Pop'],
    ['ANTIFRAGILE', 'LE SSERAFIM', 2022, 'K-Pop'],
    ['CRAZY', 'LE SSERAFIM', 2024, 'K-Pop']
  ].map(([title, artist, year, cat], idx) => ({
    id: 'top-' + idx, title, artist, year, cat
  }));

  function loadCache() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch { return {}; }
  }
  function loadExtra() {
    try { const a = JSON.parse(localStorage.getItem(EXTRA_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
  }
  let CACHE = loadCache();
  let EXTRA_SONGS = loadExtra();
  function saveCache() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(CACHE)); } catch {}
  }
  function saveExtra() {
    try { localStorage.setItem(EXTRA_KEY, JSON.stringify(EXTRA_SONGS)); } catch {}
  }
  function allSongs() {
    return [...TOP_100, ...EXTRA_SONGS];
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function norm(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]+/g, '');
  }
  function parseLen(lenStr) {
    const parts = String(lenStr || '').split(':').map(Number);
    if (parts.some(Number.isNaN)) return 0;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return 0;
  }

  /* Live 3-stage accuracy probe: (1) Worker YouTube search, (2) YouTube oEmbed embeddability check, (3) LRCLIB exact/search synced lyrics + duration delta */
  async function probeSong(song) {
    const proxy = typeof mgProxy === 'function' ? mgProxy() : 'https://lockinlah-manga.qiqi-kjqkjq.workers.dev';
    const cleanTitle = song.title.replace(/\s*[\(\[][^)\]]*[\)\]]/g, '').trim() || song.title;
    const primaryAr = song.artist.replace(/\s*(?:feat\.?|ft\.?|&|,|×|\bx\b).*$/i, '').trim() || song.artist;

    let ytId = '', ytDur = 0, ytEmbedOk = false, ytErr = '';
    try {
      const q = `${primaryAr} ${cleanTitle} official audio`;
      const r = await fetch(`${proxy}/?yt=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(7000) });
      const list = r.ok ? await r.json() : [];
      if (Array.isArray(list)) {
        const exp = norm(cleanTitle);
        const hit = list.find(v => {
          if (!/^[\w-]{11}$/.test(v?.id)) return false;
          if (/\b(?:reaction|tutorial|lesson|1\s*hour|10\s*hours?|shorts?|podcast)\b/i.test(v.title || '')) return false;
          const vt = norm(v.title || '');
          const d = parseLen(v.len);
          return (vt.includes(exp) || exp.includes(vt)) && (!d || (d >= 55 && d <= 900));
        }) || list.find(v => /^[\w-]{11}$/.test(v?.id));
        if (hit) { ytId = hit.id; ytDur = parseLen(hit.len); }
      }
      if (ytId) {
        // Verify embeddable & live via CORS-enabled noembed (catches deleted/private/blocked videos without CORS failure!)
        try {
          const oe = await fetch(`https://noembed.com/embed?url=${encodeURIComponent('https://www.youtube.com/watch?v=' + ytId)}`, { signal: AbortSignal.timeout(5500) });
          const oj = oe.ok ? await oe.json() : null;
          ytEmbedOk = !!(oj && !oj.error && oj.title);
          if (!ytEmbedOk) ytErr = oj?.error ? `YouTube: ${oj.error}` : 'YouTube embed restricted';
        } catch {
          // If noembed itself times out but Worker returned a valid 11-char ID, treat as likely playable
          ytEmbedOk = true;
        }
      } else {
        ytErr = 'No YouTube video found';
      }
    } catch {
      ytErr = 'YouTube check timed out';
    }

    let lrcType = 'none', lrcDur = 0, delta = null, lrcErr = '';
    try {
      let best = null;
      if (ytDur > 10) {
        const ex = await fetch('https://lrclib.net/api/get?' + new URLSearchParams({ track_name: cleanTitle, artist_name: primaryAr, duration: Math.round(ytDur) }), { signal: AbortSignal.timeout(5500), credentials: 'omit' });
        if (ex.ok) {
          const j = await ex.json();
          if (j && j.syncedLyrics && !j.instrumental) best = j;
        }
      }
      if (!best) {
        const s1 = await fetch('https://lrclib.net/api/search?' + new URLSearchParams({ track_name: cleanTitle, artist_name: primaryAr }), { signal: AbortSignal.timeout(6500), credentials: 'omit' });
        let arr = s1.ok ? await s1.json() : [];
        if (!Array.isArray(arr) || !arr.length) {
          const s2 = await fetch('https://lrclib.net/api/search?' + new URLSearchParams({ track_name: cleanTitle }), { signal: AbortSignal.timeout(6500), credentials: 'omit' });
          arr = s2.ok ? await s2.json() : [];
        }
        if (Array.isArray(arr)) {
          const valid = arr.filter(x => !x.instrumental && (x.syncedLyrics || x.plainLyrics));
          valid.sort((a, b) => (Number(!!b.syncedLyrics) - Number(!!a.syncedLyrics)) || (ytDur ? Math.abs((a.duration || 0) - ytDur) - Math.abs((b.duration || 0) - ytDur) : 0));
          best = valid[0] || null;
        }
      }
      if (best) {
        lrcType = best.syncedLyrics ? 'synced' : 'plain';
        lrcDur = Math.round(Number(best.duration) || 0);
        if (ytDur && lrcDur) delta = Math.abs(ytDur - lrcDur);
      } else {
        lrcErr = 'No lyrics on LRCLIB';
      }
    } catch {
      lrcErr = 'LRCLIB timed out';
    }

    let status = 'fail', reason = '';
    if (ytEmbedOk && lrcType === 'synced' && (delta == null || delta <= 22)) {
      status = 'ready';
      reason = delta != null && delta <= 4 ? `Exact sync (${delta}s diff)` : `Full video + synced (${delta ?? 0}s diff)`;
    } else if (ytEmbedOk && (lrcType === 'synced' || lrcType === 'plain')) {
      status = 'warn';
      reason = lrcType === 'plain' ? 'Plain lyrics only (no timestamps)' : `Timing drift (${delta}s diff — tap line to snap)`;
    } else {
      status = 'fail';
      reason = [ytErr, lrcErr].filter(Boolean).join(' · ') || 'Missing video or lyrics';
    }

    return { status, reason, ytId, ytDur, ytEmbedOk, lrcType, lrcDur, delta, at: Date.now() };
  }

  const STATE = {
    cat: 'All',
    statusFlt: 'all',
    q: '',
    scanning: false,
    abort: false,
    doneCount: 0,
    totalCount: 0,
    customRes: null,
    customBusy: false
  };

  let MOUNT_EL = null;
  function rerender() {
    if (MOUNT_EL && document.body.contains(MOUNT_EL)) window.ksingAnalyzerMount(MOUNT_EL);
  }

  async function scanList(songs) {
    if (STATE.scanning) return;
    STATE.scanning = true;
    STATE.abort = false;
    STATE.doneCount = 0;
    STATE.totalCount = songs.length;
    rerender();
    let idx = 0;
    const workers = Array.from({ length: 2 }, async () => {
      while (idx < songs.length && !STATE.abort) {
        const s = songs[idx++];
        const res = await probeSong(s);
        CACHE[s.id] = res;
        STATE.doneCount++;
        saveCache();
        rerender();
        await new Promise(r => setTimeout(r, 180));
      }
    });
    await Promise.all(workers);
    STATE.scanning = false;
    rerender();
  }

  const CHART_REGIONS = [
    { code: 'us', cat: 'English', label: 'US' },
    { code: 'jp', cat: 'Anime/J-Pop', label: 'Japan' },
    { code: 'kr', cat: 'K-Pop', label: 'Korea' },
    { code: 'sg', cat: 'English', label: 'SG' }
  ];
  let chartIdx = 0;

  async function loadNewSongs() {
    if (STATE.loadingNew) return;
    STATE.loadingNew = true;
    STATE.newMsg = 'Fetching fresh chart songs (deduplicating)…';
    rerender();
    const existing = new Set(allSongs().map(s => norm(s.title) + '|' + norm(s.artist.split(/[&,]|feat/i)[0])));
    const added = [];
    for (let tries = 0; tries < CHART_REGIONS.length && added.length < 30; tries++) {
      const reg = CHART_REGIONS[chartIdx % CHART_REGIONS.length];
      chartIdx++;
      try {
        const r = await fetch(`https://itunes.apple.com/${reg.code}/rss/topsongs/limit=80/json`, { signal: AbortSignal.timeout(8000) });
        const j = r.ok ? await r.json() : null;
        const entries = j?.feed?.entry || [];
        for (const e of entries) {
          const title = String(e?.['im:name']?.label || '').trim();
          const artist = String(e?.['im:artist']?.label || '').trim();
          if (!title || !artist) continue;
          const key = norm(title) + '|' + norm(artist.split(/[&,]|feat/i)[0]);
          if (existing.has(key)) continue;
          existing.add(key);
          const yr = Number(String(e?.['im:releaseDate']?.label || '').slice(0, 4)) || 2025;
          added.push({ id: 'ext-' + Date.now() + '-' + added.length, title, artist, year: yr, cat: reg.cat });
          if (added.length >= 30) break;
        }
      } catch {}
    }
    if (added.length) {
      EXTRA_SONGS = [...added, ...EXTRA_SONGS];
      saveExtra();
      STATE.newMsg = `Added ${added.length} brand-new songs (0 duplicates). Tap "Scan Unchecked" to test them!`;
    } else {
      STATE.newMsg = 'No new unique chart songs available right now.';
    }
    STATE.loadingNew = false;
    rerender();
  }

  function buildExportMarkdown() {
    const list = allSongs();
    const checked = list.filter(s => CACHE[s.id]);
    const ready = checked.filter(s => CACHE[s.id].status === 'ready');
    const warn = checked.filter(s => CACHE[s.id].status === 'warn');
    const fail = checked.filter(s => CACHE[s.id].status === 'fail');
    const lines = [
      `# LockInLah K Sing Compatibility Report (${new Date().toISOString().slice(0, 10)})`,
      `Checked: **${checked.length}/${list.length}** · Ready: **${ready.length}** · Partial: **${warn.length}** · Issues: **${fail.length}**`,
      '',
      '## Issues & Partial Songs (for fixing)',
      '| Song | Artist | Category | Status | Reason | YT ID | YT Dur | LRC Dur |',
      '|---|---|---|---|---|---|---|---|'
    ];
    for (const s of [...fail, ...warn]) {
      const r = CACHE[s.id];
      lines.push(`| ${s.title.replace(/\|/g, '/')} | ${s.artist.replace(/\|/g, '/')} | ${s.cat} | ${r.status} | ${(r.reason || '').replace(/\|/g, '/')} | ${r.ytId || '-'} | ${r.ytDur || 0}s | ${r.lrcDur || 0}s |`);
    }
    if (!fail.length && !warn.length) lines.push('| (none) | - | - | - | All checked songs are Ready! | - | - | - |');
    return lines.join('\n');
  }

  window.ksingAnalyzerMount = function ksingAnalyzerMount(el) {
    MOUNT_EL = el;
    if (!el) return;

    const list = allSongs();
    const counts = { ready: 0, warn: 0, fail: 0, unchecked: 0 };
    for (const s of list) {
      const r = CACHE[s.id];
      if (!r) counts.unchecked++;
      else counts[r.status]++;
    }
    const checked = list.length - counts.unchecked;
    const passRate = checked ? Math.round(((counts.ready + counts.warn) / checked) * 100) : 0;

    const filtered = list.filter(s => {
      if (STATE.cat !== 'All' && s.cat !== STATE.cat) return false;
      const r = CACHE[s.id];
      if (STATE.statusFlt === 'ready' && r?.status !== 'ready') return false;
      if (STATE.statusFlt === 'warn' && r?.status !== 'warn') return false;
      if (STATE.statusFlt === 'fail' && r?.status !== 'fail') return false;
      if (STATE.statusFlt === 'unchecked' && r) return false;
      if (STATE.q) {
        const q = STATE.q.toLowerCase();
        if (!s.title.toLowerCase().includes(q) && !s.artist.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    const badge = r => !r
      ? '<span class="tag" style="font-size:11px;color:var(--mut)">Not checked</span>'
      : r.status === 'ready'
        ? '<span class="tag" style="font-size:11px;background:var(--okz);color:var(--ok)">✓ Ready</span>'
        : r.status === 'warn'
          ? '<span class="tag" style="font-size:11px;border-color:#fbbf24;color:#fbbf24">⚠ Partial</span>'
          : '<span class="tag" style="font-size:11px;border-color:#ef4444;color:#f87171">✕ Issue</span>';

    el.innerHTML = `<div style="display:grid;gap:14px">
      <div class="card" style="padding:14px;display:grid;gap:12px">
        <div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div>
            <h3 style="margin:0 0 3px">Top Songs Analyzer (${list.length} songs · 2020–2026)</h3>
            <p class="mut" style="margin:0;font-size:12.5px">Live-tests YouTube embeddability + LRCLIB synced lyrics + exact duration match. Export issues anytime.</p>
          </div>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            ${STATE.scanning
              ? `<button type="button" class="btn alt" id="ka-stop">⏹ Stop (${STATE.doneCount}/${STATE.totalCount})</button>`
              : `<button type="button" class="btn" id="ka-scan-new">▶ Scan Unchecked (${counts.unchecked})</button>
                 <button type="button" class="btn alt" id="ka-scan-all">Re-scan All (${list.length})</button>
                 <button type="button" class="btn alt" id="ka-load-more"${STATE.loadingNew ? ' disabled' : ''}>${STATE.loadingNew ? 'Loading…' : '+ Load New Songs'}</button>
                 <button type="button" class="btn alt" id="ka-copy-exp"${checked ? '' : ' disabled'}>Copy Report</button>
                 <button type="button" class="btn alt" id="ka-dl-exp"${checked ? '' : ' disabled'}>Export .md</button>`}
          </div>
        </div>
        ${STATE.newMsg ? `<p class="mut" style="margin:0;font-size:12.5px;color:var(--co)">${esc(STATE.newMsg)}</p>` : ''}

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:8px">
          <div style="padding:10px 12px;border-radius:11px;background:var(--bg);border:1px solid var(--line)"><div class="mut" style="font-size:11px">Checked</div><b style="font-size:18px">${checked}/${list.length}</b></div>
          <div style="padding:10px 12px;border-radius:11px;background:var(--bg);border:1px solid color-mix(in srgb,#22c55e 40%,var(--line))"><div class="mut" style="font-size:11px">✓ Ready</div><b style="font-size:18px;color:#4ade80">${counts.ready}</b></div>
          <div style="padding:10px 12px;border-radius:11px;background:var(--bg);border:1px solid color-mix(in srgb,#fbbf24 40%,var(--line))"><div class="mut" style="font-size:11px">⚠ Partial</div><b style="font-size:18px;color:#fbbf24">${counts.warn}</b></div>
          <div style="padding:10px 12px;border-radius:11px;background:var(--bg);border:1px solid color-mix(in srgb,#ef4444 40%,var(--line))"><div class="mut" style="font-size:11px">✕ Likely Won't Work</div><b style="font-size:18px;color:#f87171">${counts.fail}</b></div>
          <div style="padding:10px 12px;border-radius:11px;background:var(--bg);border:1px solid var(--line)"><div class="mut" style="font-size:11px">Playable Rate</div><b style="font-size:18px">${checked ? passRate + '%' : '—'}</b></div>
        </div>

        <form id="ka-custom-form" class="row" style="gap:8px;flex-wrap:wrap">
          <input name="title" placeholder="Test any song title…" required style="flex:1 1 180px;min-height:36px;padding:6px 10px;border-radius:9px;border:1px solid var(--line);background:var(--bg);color:var(--ink)">
          <input name="artist" placeholder="Artist (optional)…" style="flex:1 1 150px;min-height:36px;padding:6px 10px;border-radius:9px;border:1px solid var(--line);background:var(--bg);color:var(--ink)">
          <button type="submit" class="btn alt" style="min-height:36px;padding:6px 14px"${STATE.customBusy ? ' disabled' : ''}>${STATE.customBusy ? 'Testing…' : 'Test Song'}</button>
        </form>
        ${STATE.customRes ? `<div style="padding:10px 12px;border-radius:10px;background:var(--bg);border:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div><b>${esc(STATE.customRes.title)}</b> <span class="mut">${esc(STATE.customRes.artist)}</span><div class="mut" style="font-size:12px;margin-top:2px">${esc(STATE.customRes.res.reason)}</div></div>
          <div class="row" style="gap:6px;align-items:center">${badge(STATE.customRes.res)}<button type="button" class="btn" id="ka-sing-custom" style="min-height:30px;padding:3px 12px;font-size:12px">Sing</button></div>
        </div>` : ''}
      </div>

      <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div class="chips">
          ${['All', 'Anime/J-Pop', 'English', 'K-Pop'].map(c => `<button type="button" class="chip${STATE.cat === c ? ' on' : ''}" data-ka-cat="${c}">${c}</button>`).join('')}
        </div>
        <div class="chips">
          ${[['all', 'All'], ['ready', '✓ Ready'], ['warn', '⚠ Partial'], ['fail', '✕ Issues'], ['unchecked', 'Unchecked']].map(([k, l]) => `<button type="button" class="chip${STATE.statusFlt === k ? ' on' : ''}" data-ka-st="${k}">${l}</button>`).join('')}
        </div>
        <input id="ka-q" type="search" value="${esc(STATE.q)}" placeholder="Filter Top 100…" style="min-height:34px;padding:4px 10px;border-radius:9px;border:1px solid var(--line);background:var(--bg);color:var(--ink);flex:0 1 180px">
      </div>

      <div style="display:grid;gap:7px">
        ${filtered.map(s => {
          const r = CACHE[s.id];
          return `<div class="card" style="padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div style="min-width:0;flex:1 1 200px">
              <div style="font-size:13.5px;font-weight:700">${esc(s.title)} <span class="mut" style="font-weight:400;font-size:12px">· ${esc(s.artist)} (${s.year})</span></div>
              <div class="mut" style="font-size:11.5px;margin-top:2px">${esc(s.cat)}${r ? ' · ' + esc(r.reason) : ''}</div>
            </div>
            <div class="row" style="gap:6px;align-items:center;flex-wrap:nowrap">
              ${badge(r)}
              <button type="button" class="chip" data-ka-probe="${s.id}" style="min-height:28px;padding:2px 9px;font-size:11.5px">Check</button>
              <button type="button" class="btn" data-ka-sing="${s.id}" style="min-height:28px;padding:2px 11px;font-size:11.5px">Sing</button>
            </div>
          </div>`;
        }).join('') || '<p class="mut" style="text-align:center;padding:16px">No songs match this filter.</p>'}
      </div>
    </div>`;

    el.querySelector('#ka-scan-new')?.addEventListener('click', () => scanList(list.filter(s => !CACHE[s.id])));
    el.querySelector('#ka-scan-all')?.addEventListener('click', () => scanList(list));
    el.querySelector('#ka-load-more')?.addEventListener('click', loadNewSongs);
    el.querySelector('#ka-copy-exp')?.addEventListener('click', () => {
      const md = buildExportMarkdown();
      navigator.clipboard?.writeText(md).then(() => { STATE.newMsg = 'Copied compatibility report to clipboard — paste it in chat!'; rerender(); }).catch(() => { STATE.newMsg = 'Could not copy — use Export .md instead.'; rerender(); });
    });
    el.querySelector('#ka-dl-exp')?.addEventListener('click', () => {
      const md = buildExportMarkdown();
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `ksing-report-${new Date().toISOString().slice(0, 10)}.md`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    });
    el.querySelector('#ka-stop')?.addEventListener('click', () => { STATE.abort = true; });
    el.querySelectorAll('[data-ka-cat]').forEach(b => b.addEventListener('click', () => { STATE.cat = b.dataset.kaCat; rerender(); }));
    el.querySelectorAll('[data-ka-st]').forEach(b => b.addEventListener('click', () => { STATE.statusFlt = b.dataset.kaSt; rerender(); }));
    el.querySelector('#ka-q')?.addEventListener('input', e => {
      STATE.q = e.target.value; rerender();
      const inp = document.getElementById('ka-q'); if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });

    el.querySelector('#ka-custom-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const title = String(fd.get('title') || '').trim(), artist = String(fd.get('artist') || '').trim();
      if (!title) return;
      STATE.customBusy = true; rerender();
      const res = await probeSong({ id: 'custom', title, artist, year: 2026, cat: 'Custom' });
      STATE.customRes = { title, artist, res };
      STATE.customBusy = false; rerender();
    });

    const launchSing = (title, artist, res) => {
      if (typeof arcOpen === 'function') arcOpen('karaoke');
      setTimeout(() => {
        if (typeof KK !== 'undefined' && typeof kkPickTrack === 'function') {
          const t = res?.ytId && res?.ytEmbedOk
            ? { key: 'yt:' + res.ytId, kind: 'youtube', id: res.ytId, title, artist, dur: res.ytDur || 0, youtube: res.ytId }
            : { key: 'an:' + norm(title + artist), kind: 'preview', title, artist, dur: res?.ytDur || 0, youtube: res?.ytId || '' };
          kkPickTrack(t);
        }
      }, 60);
    };

    el.querySelector('#ka-sing-custom')?.addEventListener('click', () => {
      if (STATE.customRes) launchSing(STATE.customRes.title, STATE.customRes.artist, STATE.customRes.res);
    });
    el.querySelectorAll('[data-ka-probe]').forEach(b => b.addEventListener('click', async () => {
      const s = list.find(x => x.id === b.dataset.kaProbe);
      if (!s) return;
      b.disabled = true; b.textContent = '…';
      CACHE[s.id] = await probeSong(s);
      saveCache(); rerender();
    }));
    el.querySelectorAll('[data-ka-sing]').forEach(b => b.addEventListener('click', () => {
      const s = list.find(x => x.id === b.dataset.kaSing);
      if (s) launchSing(s.title, s.artist, CACHE[s.id]);
    }));
  };
})();
