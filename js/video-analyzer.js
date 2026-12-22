/* LockInLah Video & Anime Source Compatibility Analyzer
 * Live-tests official YouTube anime channels, full-episode embeddability,
 * and anime streaming sites/APIs with Saved Scans & CSV export. */
(() => {
  'use strict';

  const CACHE_KEY = 'lil-video-analyzer-cache-v1';
  const EXTRA_KEY = 'lil-video-analyzer-extra-v1';
  const SCANS_KEY = 'lil-video-analyzer-scans-v1';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const norm = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

  // Curated catalog: Official Anime Channels, Popular Playable Anime (2020-2026), and Anime Sites/APIs
  const BASE_CATALOG = [
    // Official Free-to-Watch Anime Channels
    { id: 'ch-muse-asia', title: 'Muse Asia (Official YT)', source: 'Muse Asia', type: 'Channel', year: 2026, query: 'Muse Asia episode 1 full' },
    { id: 'ch-anione-asia', title: 'Ani-One Asia (Official YT)', source: 'Ani-One Asia', type: 'Channel', year: 2026, query: 'Ani-One Asia episode 1 full' },
    { id: 'ch-tropics', title: 'Tropics Anime Asia (Official YT)', source: 'Tropics Anime', type: 'Channel', year: 2025, query: 'Tropics Anime Asia episode 1' },
    { id: 'ch-remow', title: "It's Anime powered by REMOW", source: 'REMOW', type: 'Channel', year: 2025, query: "It's Anime powered by REMOW episode 1" },
    { id: 'ch-gundam', title: 'GundamInfo / GUNDAM CHANNEL', source: 'GundamInfo', type: 'Channel', year: 2025, query: 'GundamInfo episode 1 full' },
    { id: 'ch-tms', title: 'TMS Anime Official Channel', source: 'TMS / Retro', type: 'Channel', year: 2024, query: 'TMS Anime full episode' },
    { id: 'ch-retrocrush', title: 'RetroCrush Official YT', source: 'TMS / Retro', type: 'Channel', year: 2024, query: 'RetroCrush full anime episode' },
    { id: 'ch-crunchyroll', title: 'Crunchyroll Official YT', source: 'Crunchyroll', type: 'Channel', year: 2025, query: 'Crunchyroll full episode anime' },
    { id: 'ch-muse-cn', title: 'Muse木棉花 (Chinese Sub YT)', source: 'Muse Asia', type: 'Channel', year: 2026, query: 'Muse木棉花 第01話' },
    { id: 'ch-anione-cn', title: 'Ani-One中文官方動畫頻道', source: 'Ani-One Asia', type: 'Channel', year: 2026, query: 'Ani-One中文官方動畫頻道 第1話' },
    { id: 'ch-aniplex', title: 'Aniplex Official YT', source: 'Other Channels', type: 'Channel', year: 2025, query: 'Aniplex anime official episode' },
    { id: 'ch-kadokawa', title: 'KADOKAWAanime Official YT', source: 'Other Channels', type: 'Channel', year: 2025, query: 'KADOKAWAanime episode 1' },
    { id: 'ch-ponycanyon', title: 'Pony Canyon Anime YT', source: 'Other Channels', type: 'Channel', year: 2024, query: 'Pony Canyon anime episode 1' },
    { id: 'ch-pokemon', title: 'Pokémon Asia ENG Official', source: 'Other Channels', type: 'Channel', year: 2025, query: 'Pokemon Asia ENG full episode' },

    // Popular Anime Titles (2020-2026) on Official Channels
    { id: 'an-frieren', title: 'Frieren: Beyond Journey\'s End', source: 'Muse Asia', type: 'Anime', year: 2023, query: 'Frieren Muse Asia episode 1' },
    { id: 'an-dandadan', title: 'DAN DA DAN', source: 'Muse Asia', type: 'Anime', year: 2024, query: 'DAN DA DAN Muse Asia episode 1' },
    { id: 'an-spyxfamily', title: 'SPY x FAMILY', source: 'Muse Asia', type: 'Anime', year: 2022, query: 'SPY x FAMILY Muse Asia episode 1' },
    { id: 'an-slime', title: 'That Time I Got Reincarnated as a Slime', source: 'Muse Asia', type: 'Anime', year: 2024, query: 'That Time I Got Reincarnated as a Slime Muse Asia episode 1' },
    { id: 'an-jjk', title: 'Jujutsu Kaisen', source: 'Ani-One Asia', type: 'Anime', year: 2023, query: 'Jujutsu Kaisen Ani-One Asia episode 1' },
    { id: 'an-oshinoko', title: 'Oshi no Ko', source: 'Ani-One Asia', type: 'Anime', year: 2023, query: 'Oshi no Ko Ani-One Asia episode 1' },
    { id: 'an-sololeveling', title: 'Solo Leveling', source: 'Ani-One Asia', type: 'Anime', year: 2024, query: 'Solo Leveling Ani-One Asia episode 1' },
    { id: 'an-kaiju8', title: 'Kaiju No. 8', source: 'Ani-One Asia', type: 'Anime', year: 2024, query: 'Kaiju No. 8 Ani-One Asia episode 1' },
    { id: 'an-bluelock', title: 'BLUE LOCK', source: 'Ani-One Asia', type: 'Anime', year: 2022, query: 'BLUE LOCK Ani-One Asia episode 1' },
    { id: 'an-bocchi', title: 'Bocchi the Rock!', source: 'Ani-One Asia', type: 'Anime', year: 2022, query: 'Bocchi the Rock Ani-One Asia episode 1' },
    { id: 'an-mashle', title: 'MASHLE: Magic and Muscles', source: 'Ani-One Asia', type: 'Anime', year: 2023, query: 'MASHLE Ani-One Asia episode 1' },
    { id: 'an-shangrila', title: 'Shangri-La Frontier', source: 'Muse Asia', type: 'Anime', year: 2023, query: 'Shangri-La Frontier Muse Asia episode 1' },
    { id: 'an-mushoku', title: 'Mushoku Tensei: Jobless Reincarnation', source: 'Muse Asia', type: 'Anime', year: 2021, query: 'Mushoku Tensei Muse Asia episode 1' },
    { id: 'an-tokyo-rev', title: 'Tokyo Revengers', source: 'Muse Asia', type: 'Anime', year: 2021, query: 'Tokyo Revengers Muse Asia episode 1' },
    { id: 'an-cote', title: 'Classroom of the Elite', source: 'Muse Asia', type: 'Anime', year: 2022, query: 'Classroom of the Elite Muse Asia episode 1' },
    { id: 'an-eminence', title: 'The Eminence in Shadow', source: 'Muse Asia', type: 'Anime', year: 2022, query: 'The Eminence in Shadow Muse Asia episode 1' },
    { id: 'an-apothecary', title: 'The Apothecary Diaries', source: 'Ani-One Asia', type: 'Anime', year: 2023, query: 'The Apothecary Diaries Ani-One Asia episode 1' },
    { id: 'an-sakamoto', title: 'SAKAMOTO DAYS', source: 'Muse Asia', type: 'Anime', year: 2025, query: 'Sakamoto Days anime episode 1' },
    { id: 'an-drstone', title: 'Dr. STONE', source: 'Ani-One Asia', type: 'Anime', year: 2025, query: 'Dr STONE Ani-One Asia episode 1' },
    { id: 'an-chainsaw', title: 'Chainsaw Man', source: 'Ani-One Asia', type: 'Anime', year: 2022, query: 'Chainsaw Man Ani-One Asia episode 1' },
    { id: 'an-demon-slayer', title: 'Demon Slayer: Kimetsu no Yaiba', source: 'Muse Asia', type: 'Anime', year: 2023, query: 'Demon Slayer Muse Asia episode 1' },
    { id: 'an-gundam-wfm', title: 'Mobile Suit Gundam: The Witch from Mercury', source: 'GundamInfo', type: 'Anime', year: 2022, query: 'Witch from Mercury GundamInfo episode 1' },
    { id: 'an-windbreaker', title: 'WIND BREAKER', source: 'Muse Asia', type: 'Anime', year: 2024, query: 'WIND BREAKER Muse Asia episode 1' },
    { id: 'an-rezero', title: 'Re:ZERO -Starting Life in Another World-', source: 'Muse Asia', type: 'Anime', year: 2024, query: 'Re:ZERO Muse Asia episode 1' },
    { id: 'an-dangers', title: 'The Dangers in My Heart', source: 'Muse Asia', type: 'Anime', year: 2023, query: 'The Dangers in My Heart Muse Asia episode 1' },
    { id: 'an-alya', title: 'Alya Sometimes Hides Her Feelings in Russian', source: 'Ani-One Asia', type: 'Anime', year: 2024, query: 'Alya Sometimes Hides Her Feelings in Russian Ani-One Asia episode 1' },
    { id: 'an-makeine', title: 'Too Many Losing Heroines!', source: 'Ani-One Asia', type: 'Anime', year: 2024, query: 'Too Many Losing Heroines Ani-One Asia episode 1' },
    { id: 'an-bluebox', title: 'Blue Box', source: 'Ani-One Asia', type: 'Anime', year: 2024, query: 'Blue Box anime episode 1' },
    { id: 'an-medalist', title: 'Medalist', source: 'Ani-One Asia', type: 'Anime', year: 2025, query: 'Medalist anime episode 1' },
    { id: 'an-gachiakuta', title: 'Gachiakuta', source: 'Ani-One Asia', type: 'Anime', year: 2025, query: 'Gachiakuta anime episode 1' },
    { id: 'an-gundam-seed', title: 'Mobile Suit Gundam SEED', source: 'GundamInfo', type: 'Anime', year: 2020, query: 'Gundam SEED GundamInfo episode 1' },
    { id: 'an-horimiya', title: 'Horimiya', source: 'Ani-One Asia', type: 'Anime', year: 2021, query: 'Horimiya Ani-One Asia episode 1' },
    { id: 'an-rentagf', title: 'Rent-a-Girlfriend', source: 'Muse Asia', type: 'Anime', year: 2020, query: 'Rent-a-Girlfriend Muse Asia episode 1' },
    { id: 'an-godhighschool', title: 'The God of High School', source: 'Muse Asia', type: 'Anime', year: 2020, query: 'God of High School Muse Asia episode 1' },
    { id: 'an-lycoris', title: 'Lycoris Recoil', source: 'Ani-One Asia', type: 'Anime', year: 2022, query: 'Lycoris Recoil Ani-One Asia episode 1' },
    { id: 'an-myhero', title: 'My Hero Academia', source: 'Ani-One Asia', type: 'Anime', year: 2024, query: 'My Hero Academia Ani-One Asia episode 1' },

    // Anime Streaming Sites & Public APIs / Sources
    { id: 'site-anilist', title: 'AniList GraphQL API', source: 'Anime Sites', type: 'Site', year: 2026, url: 'https://graphql.anilist.co', mode: 'api-post' },
    { id: 'site-jikan', title: 'Jikan (MyAnimeList API)', source: 'Anime Sites', type: 'Site', year: 2026, url: 'https://api.jikan.moe/v4/seasons/now?limit=1', mode: 'api-get' },
    { id: 'site-animethemes', title: 'AnimeThemes (OP/ED Video)', source: 'Anime Sites', type: 'Site', year: 2026, url: 'https://api.animethemes.moe/anime?page[size]=1', mode: 'api-get' },
    { id: 'site-hianime', title: 'HiAnime (hianime.to)', source: 'Anime Sites', type: 'Site', year: 2026, url: 'https://hianime.to', mode: 'site' },
    { id: 'site-miruro', title: 'Miruro (miruro.tv)', source: 'Anime Sites', type: 'Site', year: 2026, url: 'https://www.miruro.tv', mode: 'site' },
    { id: 'site-animekai', title: 'AnimeKai (animekai.to)', source: 'Anime Sites', type: 'Site', year: 2026, url: 'https://animekai.to', mode: 'site' },
    { id: 'site-aniwatch', title: 'AniWatch (aniwatchtv.to)', source: 'Anime Sites', type: 'Site', year: 2025, url: 'https://aniwatchtv.to', mode: 'site' },
    { id: 'site-kaido', title: 'Kaido (kaido.to)', source: 'Anime Sites', type: 'Site', year: 2025, url: 'https://kaido.to', mode: 'site' },
    { id: 'site-bilibili', title: 'Bilibili.tv (Official SEA)', source: 'Anime Sites', type: 'Site', year: 2026, url: 'https://www.bilibili.tv/en/anime', mode: 'site' },
    { id: 'site-crunchy', title: 'Crunchyroll Web', source: 'Anime Sites', type: 'Site', year: 2026, url: 'https://www.crunchyroll.com', mode: 'site' }
  ];

  function loadJson(k, fb) { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? fb; } catch { return fb; } }
  function saveJson(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }

  let CACHE = loadJson(CACHE_KEY, {});
  let EXTRA = loadJson(EXTRA_KEY, []);
  let SCANS = loadJson(SCANS_KEY, []);
  const allItems = () => [...EXTRA, ...BASE_CATALOG];

  function getProxy() {
    if (typeof mgProxy === 'function') return mgProxy().replace(/\/+$/, '');
    return 'https://lockinlah-manga.qiqi-kjqkjq.workers.dev';
  }
  function parseLen(lenStr) {
    if (typeof lenStr === 'number') return Math.round(lenStr);
    const parts = String(lenStr || '').split(':').map(Number);
    if (parts.some(Number.isNaN)) return 0;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return 0;
  }

  function extractYtId(input) {
    const s = String(input || '').trim();
    const m = s.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if (m) return m[1];
    if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
    return '';
  }

  window.videoAnalyzerEmbedMetadata = async (id, signal) => {
    if (!/^[\w-]{11}$/.test(id)) return null;
    const url = 'https://www.youtube.com/watch?v=' + id;
    const response = await fetch('https://noembed.com/embed?url=' + encodeURIComponent(url),
      {credentials: 'omit', referrerPolicy: 'no-referrer', signal});
    if (!response.ok) throw new Error('Embed check failed');
    const data = await response.json();
    return data && !data.error && data.title ? data : null;
  };

  async function probeSite(item) {
    const t0 = performance.now();
    try {
      if (item.mode === 'api-post') {
        const r = await fetch(item.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: '{ Page(perPage:1){ media(type:ANIME){ id } } }' }),
          signal: AbortSignal.timeout(7000)
        });
        const ms = Math.round(performance.now() - t0);
        if (r.ok) return { status: 'ready', reason: `API online & CORS OK (${ms}ms)`, url: item.url, dur: 0, embedOk: true, at: Date.now() };
        return { status: 'fail', reason: `HTTP ${r.status} (${ms}ms)`, url: item.url, dur: 0, embedOk: false, at: Date.now() };
      }
      if (item.mode === 'api-get') {
        const r = await fetch(item.url, { signal: AbortSignal.timeout(7000) });
        const ms = Math.round(performance.now() - t0);
        if (r.ok) return { status: 'ready', reason: `API online & CORS OK (${ms}ms)`, url: item.url, dur: 0, embedOk: true, at: Date.now() };
        return { status: 'fail', reason: `HTTP ${r.status} (${ms}ms)`, url: item.url, dur: 0, embedOk: false, at: Date.now() };
      }
      // For external anime websites, check reachability via no-cors probe + worker fallback if available
      let ok = false;
      try {
        await fetch(item.url, { mode: 'no-cors', signal: AbortSignal.timeout(6500) });
        ok = true;
      } catch {}
      const ms = Math.round(performance.now() - t0);
      if (ok) {
        return { status: 'warn', reason: `Site reachable (${ms}ms) · External tab (CORS/iframe restricted)`, url: item.url, dur: 0, embedOk: false, at: Date.now() };
      }
      return { status: 'fail', reason: `Unreachable or blocked in region (${ms}ms)`, url: item.url, dur: 0, embedOk: false, at: Date.now() };
    } catch {
      return { status: 'fail', reason: 'Timed out / network blocked', url: item.url, dur: 0, embedOk: false, at: Date.now() };
    }
  }

  async function probeVideo(item) {
    if (item.type === 'Site' || (item.url && !extractYtId(item.url))) {
      return probeSite(item);
    }

    const proxy = getProxy();
    let ytId = extractYtId(item.url || '');
    let ytDur = 0;
    let ytTitle = '';
    let ytChannel = '';
    let ytErr = '';

    if (!ytId) {
      try {
        const q = item.query || `${item.title} ${item.source !== 'Other' ? item.source : ''} episode 1`.trim();
        const r = await fetch(`${proxy}/?yt=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(9000) });
        if (r.ok) {
          const vids = await r.json();
          if (Array.isArray(vids) && vids.length) {
            const valid = vids.filter(v => v && /^[\w-]{11}$/.test(v.id)).map(v => ({
              ...v,
              _dur: parseLen(v.len || v.dur),
              _ch: String(v.ch || v.channel || v.artist || '')
            }));
            // Prefer full episodes (>= 600s / 10 min) over short clips/trailers
            const fullEps = valid.filter(v => v._dur >= 600);
            const pool = fullEps.length ? fullEps : valid;
            // Prefer matching official channel name if known
            const srcLow = (item.source || '').toLowerCase();
            const pick = pool.find(v => srcLow && v._ch.toLowerCase().includes(srcLow.split(' ')[0])) || pool[0];
            if (pick) {
              ytId = pick.id;
              ytDur = pick._dur;
              ytTitle = pick.title || '';
              ytChannel = pick._ch;
            }
          } else {
            ytErr = 'No YouTube videos found';
          }
        } else {
          ytErr = `Worker HTTP ${r.status}`;
        }
      } catch {
        ytErr = 'YouTube search timed out';
      }
    }

    let embedOk = false;
    if (ytId) {
      try {
        const j = await window.videoAnalyzerEmbedMetadata(ytId, AbortSignal.timeout(5500));
        if (j) {
          embedOk = true;
          if (!ytTitle) ytTitle = j.title;
          if (!ytChannel && j.author_name) ytChannel = j.author_name;
        } else {
          ytErr = 'Embed disabled by uploader';
        }
      } catch (error) {
        ytErr = error.name === 'TimeoutError' ? 'Embed check timed out' : 'Embed check failed';
      }
    }

    const fmtDur = s => s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m` : s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : s > 0 ? `${s}s` : '';
    let status = 'fail', reason = '';
    if (embedOk && (ytDur >= 600 || extractYtId(item.url || ''))) {
      status = 'ready';
      reason = `Embeddable full video${ytDur ? ' (' + fmtDur(ytDur) + ')' : ''}${ytChannel ? ' · ' + ytChannel : ''}`;
    } else if (embedOk) {
      status = 'warn';
      reason = `Embeddable clip/trailer only${ytDur ? ' (' + fmtDur(ytDur) + ')' : ''}${ytChannel ? ' · ' + ytChannel : ''}`;
    } else {
      status = 'fail';
      reason = ytErr || 'Not embeddable or region-locked';
    }

    return {
      status,
      reason,
      url: ytId ? `https://youtu.be/${ytId}` : (item.url || ''),
      ytId,
      dur: ytDur,
      embedOk,
      channel: ytChannel,
      at: Date.now()
    };
  }

  const STATE = {
    view: 'scanner',
    openScans: new Set(), // scanner | history
    typeFlt: 'All', // All | Anime | Channel | Site
    srcFlt: 'All',
    yearFrom: '',
    yearTo: '',
    limit: 25,
    listShown: 5,
    statusFlt: 'all',
    q: '',
    scanning: false,
    abort: false,
    doneCount: 0,
    totalCount: 0,
    customRes: null,
    customBusy: false,
    loadingNew: false,
    newMsg: ''
  };

  let MOUNT_EL = null;
  function rerender() {
    if (MOUNT_EL && document.body.contains(MOUNT_EL)) window.videoAnalyzerMount(MOUNT_EL);
  }

  async function scanList(items, label) {
    if (STATE.scanning || !items.length) return;
    STATE.scanning = true;
    window.__analyticsScanning = true;
    STATE.abort = false;
    STATE.doneCount = 0;
    STATE.totalCount = items.length;
    rerender();
    const runItems = [];
    let idx = 0;
    const workers = Array.from({ length: 2 }, async () => {
      while (idx < items.length && !STATE.abort) {
        const it = items[idx++];
        const res = await probeVideo(it);
        CACHE[it.id] = res;
        runItems.push({ title: it.title, source: it.source, type: it.type, year: it.year, ...res });
        STATE.doneCount++;
        saveJson(CACHE_KEY, CACHE);
        rerender();
        await new Promise(r => setTimeout(r, 160));
      }
    });
    try { await Promise.all(workers); } finally { STATE.scanning = false; window.__analyticsScanning = false; }
    if (runItems.length) {
      const ready = runItems.filter(x => x.status === 'ready').length;
      const warn = runItems.filter(x => x.status === 'warn').length;
      const fail = runItems.filter(x => x.status === 'fail').length;
      SCANS.unshift({
        id: 'vscan-' + Date.now(),
        at: new Date().toISOString(),
        label: label || `Video Scan (${runItems.length})`,
        total: runItems.length,
        ready, warn, fail,
        items: runItems
      });
      if (SCANS.length > 25) SCANS = SCANS.slice(0, 25);
      saveJson(SCANS_KEY, SCANS);
      STATE.newMsg = `Saved scan (${runItems.length} items: ${ready} Playable, ${warn} Partial, ${fail} Issues) to Saved Scans!`;
    }
    rerender();
  }

  // Fast parallel verifier (6 workers) for ONLY unfixed items in a saved video scan
  async function verifyVideoFixes(scanId) {
    const sc = SCANS.find(x => x.id === scanId);
    if (!sc || STATE.verifyingId || STATE.scanning) return;
    const targets = sc.items.map((item, i) => ({ item, i })).filter(t => t.item.status !== 'ready');
    if (!targets.length) return;
    const beforeBad = targets.length;
    STATE.verifyingId = scanId;
    STATE.verifyDone = 0;
    STATE.verifyTotal = targets.length;
    window.__analyticsScanning = true;
    rerender();
    let idx = 0;
    const all = allItems();
    const workers = Array.from({ length: Math.min(6, targets.length) }, async () => {
      while (idx < targets.length) {
        const { item, i } = targets[idx++];
        const match = all.find(v => v.title === item.title && v.source === item.source) || item;
        const res = await probeItem(match);
        sc.items[i] = { ...item, ...res };
        if (match.id) CACHE[match.id] = res;
        STATE.verifyDone++;
        rerender();
      }
    });
    try {
      await Promise.all(workers);
    } finally {
      STATE.verifyingId = '';
      window.__analyticsScanning = false;
    }
    sc.ready = sc.items.filter(x => x.status === 'ready').length;
    sc.warn = sc.items.filter(x => x.status === 'warn').length;
    sc.fail = sc.items.filter(x => x.status === 'fail').length;
    const nowBad = sc.warn + sc.fail;
    const fixedCnt = Math.max(0, beforeBad - nowBad);
    sc.verifyNote = nowBad === 0
      ? `✓ All ${beforeBad} issue${beforeBad === 1 ? '' : 's'} fixed! 100% Playable.`
      : `Verified: ${fixedCnt} fixed · ${nowBad} still remaining.`;
    saveJson(CACHE_KEY, CACHE);
    saveJson(SCANS_KEY, SCANS);
    rerender();
  }

  function diagnoseVideoForAI(x) {
    if (x.status === 'ready') return { code: 'OK', file: '', fix: 'No action needed' };
    const r = String(x.reason || '');
    if (/No video|not found/i.test(r)) {
      return {
        code: 'NO_VIDEO_FOUND',
        file: 'LockInLah/js/video-analyzer.js (probeItem) + Cloudflare Worker /?yt=',
        fix: `YouTube search returned no full episode for "${x.title}" (${x.source}). Broaden query keywords or verify the channel still hosts this title.`
      };
    }
    if (/Embed|restricted/i.test(r) || !x.embedOk) {
      return {
        code: 'EMBED_RESTRICTED',
        file: 'LockInLah/js/video-analyzer.js (probeItem) + LockInLah/index.html (watchPlayer)',
        fix: `Video/URL (${x.url || x.title}) blocks iframe embedding or region-locks playback. Pick an alternate official channel upload or open externally.`
      };
    }
    if (/Timeout|Unreachable|HTTP|CORS/i.test(r)) {
      return {
        code: 'SITE_OR_API_UNREACHABLE',
        file: 'LockInLah/js/video-analyzer.js (probeItem) + Cloudflare Worker',
        fix: `Source "${x.source}" (${x.url || ''}) failed reachability check (${r}). Verify domain status or route through Cloudflare Worker proxy.`
      };
    }
    return {
      code: 'VIDEO_PARTIAL_OR_ISSUE',
      file: 'LockInLah/js/video-analyzer.js (probeItem)',
      fix: `Inspect "${x.title}" (${x.source}): ${r}. Check duration parsing (parseLen) and embeddability.`
    };
  }

  function downloadCSV(name, items) {
    const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const order = { fail: 0, warn: 1, ready: 2 };
    const sorted = [...items].sort((a, b) => (order[a.status] ?? 3) - (order[b.status] ?? 3));
    const head = ['Status', 'Issue Code', 'Title', 'Source/Channel', 'Type', 'Year', 'Reason', 'Target File', 'AI Fix Instruction', 'Video/URL', 'Duration (s)', 'Embeddable'];
    const fCnt = items.filter(x => x.status === 'fail').length;
    const wCnt = items.filter(x => x.status === 'warn').length;
    const rCnt = items.filter(x => x.status === 'ready').length;
    const summaryRow = [
      'SUMMARY',
      'AI_INSTRUCTIONS',
      `LockInLah Video Scan (${items.length} items)`,
      `${fCnt} fail · ${wCnt} warn · ${rCnt} ready`,
      'All',
      new Date().toISOString().slice(0, 10),
      'Zero-context AI handoff report',
      'LockInLah/js/video-analyzer.js + LockInLah/index.html + LockInLah/sw.js',
      'TASK FOR AI: Fix the fail and warn rows below using each row Target File and AI Fix Instruction. Do not break playable/ready items. After editing, run node --check on changed JS files, bump sw.js cache version, pull --rebase before pushing to main.',
      '', '', ''
    ].map(q).join(',');
    const rows = sorted.map(x => {
      const diag = diagnoseVideoForAI(x);
      return [x.status, diag.code, x.title, x.source, x.type, x.year, x.reason, diag.file, diag.fix, x.url || '', x.dur || 0, x.embedOk ? 'Yes' : 'No'].map(q).join(',');
    });
    const blob = new Blob([[head.join(','), summaryRow, ...rows].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  let discoverPage = 1;
  async function discoverNewAnime(targetAdd = 25) {
    if (STATE.loadingNew) return 0;
    STATE.loadingNew = true;
    const want = Math.max(10, Math.min(150, Number(targetAdd) || 25));
    STATE.newMsg = `Fetching up to ${want} fresh airing & popular anime from MAL/Jikan…`;
    rerender();
    const existing = new Set(allItems().map(x => norm(x.title)));
    const added = [];
    for (let rounds = 0; rounds < 3 && added.length < want; rounds++) {
      const endpoints = [
        `https://api.jikan.moe/v4/seasons/now?limit=25&page=${discoverPage}`,
        `https://api.jikan.moe/v4/top/anime?filter=bypopularity&limit=25&page=${discoverPage}`
      ];
      discoverPage++;
      for (const url of endpoints) {
        if (added.length >= want) break;
        try {
          const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
          const j = r.ok ? await r.json() : null;
          for (const a of (j?.data || [])) {
            const title = String(a?.title_english || a?.title || '').trim();
            if (!title) continue;
            const k = norm(title);
            if (existing.has(k)) continue;
            existing.add(k);
            const yr = Number(a?.year || String(a?.aired?.from || '').slice(0, 4)) || 2025;
            added.push({
              id: 'van-' + Date.now() + '-' + added.length,
              title,
              source: 'Muse Asia',
              type: 'Anime',
              year: yr,
              query: `${title} episode 1 anime`
            });
            if (added.length >= want) break;
          }
        } catch {}
      }
    }
    if (added.length) {
      EXTRA = [...added, ...EXTRA];
      saveJson(EXTRA_KEY, EXTRA);
      STATE.newMsg = `Added ${added.length} new anime titles (0 duplicates).`;
    } else {
      STATE.newMsg = 'No new unique anime found right now.';
    }
    STATE.loadingNew = false;
    rerender();
    return added.length;
  }

  window.videoAnalyzerMount = function videoAnalyzerMount(el) {
    MOUNT_EL = el;
    if (!el) return;

    const list = allItems();
    const counts = { ready: 0, warn: 0, fail: 0, unchecked: 0 };
    for (const it of list) {
      const r = CACHE[it.id];
      if (!r) counts.unchecked++;
      else counts[r.status]++;
    }
    const checked = list.length - counts.unchecked;
    const passRate = checked ? Math.round(((counts.ready + counts.warn) / checked) * 100) : 0;

    const years = Array.from(new Set(list.map(x => x.year).filter(Boolean))).sort((a, b) => b - a);
    const sources = ['All', ...Array.from(new Set(list.map(x => x.source).filter(Boolean)))];
    const yFrom = Number(STATE.yearFrom) || 0;
    const yTo = Number(STATE.yearTo) || 0;
    const yMin = yFrom && yTo ? Math.min(yFrom, yTo) : yFrom;
    const yMax = yFrom && yTo ? Math.max(yFrom, yTo) : yTo;
    const isAllYears = !yFrom && !yTo;
    const exactYear = yFrom && yTo && yFrom === yTo ? yFrom : 0;
    const yearLabel = isAllYears ? 'All Years' : (exactYear ? String(exactYear) : (yMin && yMax ? `${yMin}–${yMax}` : yMin ? `${yMin}+` : `≤${yMax}`));

    const filteredAll = list.filter(it => {
      if (STATE.typeFlt !== 'All' && it.type !== STATE.typeFlt) return false;
      if (STATE.srcFlt !== 'All' && it.source !== STATE.srcFlt) return false;
      if (yMin && it.year < yMin) return false;
      if (yMax && it.year > yMax) return false;
      const r = CACHE[it.id];
      if (STATE.statusFlt === 'ready' && r?.status !== 'ready') return false;
      if (STATE.statusFlt === 'warn' && r?.status !== 'warn') return false;
      if (STATE.statusFlt === 'fail' && r?.status !== 'fail') return false;
      if (STATE.statusFlt === 'unchecked' && r) return false;
      if (STATE.q) {
        const q = STATE.q.toLowerCase();
        if (!it.title.toLowerCase().includes(q) && !it.source.toLowerCase().includes(q)) return false;
      }
      return true;
    });
    const filtered = STATE.limit > 0 ? filteredAll.slice(0, STATE.limit) : filteredAll;
    const isPending = x => !CACHE[x.id] || CACHE[x.id].status !== 'ready';
    const pendingAll = filteredAll.filter(isPending);
    const skippedReady = filteredAll.length - pendingAll.length;
    const scanTarget = STATE.limit > 0 ? STATE.limit : pendingAll.length;
    const needMore = STATE.limit > 0 ? Math.max(0, scanTarget - pendingAll.length) : 0;
    const visible = filtered.slice(0, Math.max(5, STATE.listShown));
    const remaining = Math.max(0, filtered.length - visible.length);

    const badge = r => !r
      ? '<span class="tag" style="font-size:11px;color:var(--mut)">Not checked</span>'
      : r.status === 'ready'
        ? '<span class="tag" style="font-size:11px;background:var(--okz);color:var(--ok)">✓ Playable</span>'
        : r.status === 'warn'
          ? '<span class="tag" style="font-size:11px;border-color:#fbbf24;color:#fbbf24">⚠ Partial</span>'
          : '<span class="tag" style="font-size:11px;border-color:#ef4444;color:#f87171">✕ Issue</span>';

    const subTabs = `<div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <div class="project-strip" role="tablist" aria-label="Video scanner views" style="width:fit-content">
        <button type="button" class="chip${STATE.view === 'scanner' ? ' on' : ''}" role="tab" aria-selected="${STATE.view === 'scanner'}" data-va-view="scanner">Live <span class="project-count">${list.length}</span></button>
        <button type="button" class="chip${STATE.view === 'history' ? ' on' : ''}" role="tab" aria-selected="${STATE.view === 'history'}" data-va-view="history">Saved Scans <span class="project-count">${SCANS.length}</span></button>
      </div>
      ${STATE.view === 'scanner' ? `<div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
        ${STATE.scanning
          ? `<button type="button" class="btn alt" id="va-stop" style="min-height:34px;padding:4px 12px;font-size:12.5px">⏹ Stop (${STATE.doneCount}/${STATE.totalCount})</button>`
          : `<button type="button" class="btn" id="va-scan-flt" style="min-height:34px;padding:4px 14px;font-size:12.5px">▶ Scan (${scanTarget})</button>
             <details class="xio"><summary class="chip ov-ic" title="More actions" aria-label="More actions" style="min-height:34px">⋯</summary><div class="pf-menu" role="menu">
               <button role="menuitem" id="va-load-more"${STATE.loadingNew ? ' disabled' : ''}>${STATE.loadingNew ? 'Loading…' : '+ Load New Anime'}</button>
               <button role="menuitem" id="va-scan-force">Re-scan All (${filtered.length})</button>
               <button role="menuitem" id="va-dl-csv"${checked ? '' : ' disabled'}>Export All as CSV</button>
             </div></details>`}
      </div>` : ''}
    </div>`;

    if (STATE.view === 'history') {
      el.innerHTML = `<div style="display:grid;gap:14px">
        ${subTabs}
        <div class="card" style="padding:14px;display:grid;gap:10px">
          <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div>
              <h3 style="margin:0 0 2px">Saved Video Scans (${SCANS.length})</h3>
              <p class="mut" style="margin:0;font-size:12.5px">Every video &amp; channel scan saves here automatically. Export any run to CSV.</p>
            </div>
            ${SCANS.length ? `<button type="button" class="btn alt" id="va-clear-scans" style="min-height:32px;padding:4px 10px;font-size:12px">Clear All</button>` : ''}
          </div>
          ${SCANS.length ? SCANS.map(sc => {
            const pct = sc.total ? Math.round(((sc.ready + sc.warn) / sc.total) * 100) : 0;
            const dt = new Date(sc.at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
            return `<div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--bg);display:grid;gap:8px">
              <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <div>
                  <b style="font-size:14px">${esc(sc.label)}</b>
                  <div class="mut" style="font-size:12px;margin-top:2px">${esc(dt)} · <span style="color:#4ade80">✓ ${sc.ready} Playable</span> · <span style="color:#fbbf24">⚠ ${sc.warn} Partial</span> · <span style="color:#f87171">✕ ${sc.fail} Issues</span> · <b>${pct}% working</b></div>
                </div>
                <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
                  ${(sc.fail + sc.warn) > 0
                    ? `<button type="button" class="btn alt" data-va-sc-verify="${sc.id}" style="min-height:30px;padding:3px 10px;font-size:12px"${STATE.verifyingId || STATE.scanning ? ' disabled' : ''}>${STATE.verifyingId === sc.id ? `⚡ Checking ${STATE.verifyDone}/${STATE.verifyTotal}…` : `⚡ Verify Fixes (${sc.fail + sc.warn})`}</button>`
                    : `<span class="tag" style="font-size:11px;background:var(--okz);color:var(--ok)">✓ All Fixed</span>`}
                  <button type="button" class="btn" data-va-sc-csv="${sc.id}" style="min-height:30px;padding:3px 10px;font-size:12px">Export CSV</button>
                  <button type="button" class="chip" data-va-sc-del="${sc.id}" style="min-height:30px;padding:3px 9px;font-size:12px" title="Delete scan">✕</button>
                </div>
              </div>
              ${sc.verifyNote ? `<div style="font-size:12px;color:${(sc.fail + sc.warn) === 0 ? 'var(--ok)' : 'var(--ac)'}">${esc(sc.verifyNote)}</div>` : ''}
              ${sc.fail || sc.warn ? `<details data-va-sc-det="${sc.id}"${STATE.openScans.has(sc.id) ? ' open' : ''}><summary class="mut" style="font-size:12px;cursor:pointer">View ${sc.fail + sc.warn} issue / partial item${sc.fail + sc.warn === 1 ? '' : 's'}</summary>
                <div style="display:grid;gap:4px;margin-top:6px;max-height:220px;overflow-y:auto">
                  ${sc.items.filter(x => x.status !== 'ready').map(x => `<div style="font-size:12px;padding:5px 8px;border-radius:8px;background:var(--card);border:1px solid var(--line)"><b>${esc(x.title)}</b> <span class="mut">(${esc(x.source)}, ${x.year})</span> — <span style="color:${x.status === 'fail' ? '#f87171' : '#fbbf24'}">${esc(x.reason)}</span></div>`).join('')}
                </div>
              </details>` : ''}
            </div>`;
          }).join('') : '<p class="mut" style="margin:6px 0">No saved scans yet. Run a scan and it will appear here automatically.</p>'}
        </div>
      </div>`;

      el.querySelectorAll('[data-va-view]').forEach(b => b.addEventListener('click', () => { STATE.view = b.dataset.vaView; rerender(); }));
      el.querySelector('#va-clear-scans')?.addEventListener('click', () => { if (confirm('Clear all saved video scans?')) { SCANS = []; saveJson(SCANS_KEY, SCANS); rerender(); } });
      el.querySelectorAll('[data-va-sc-verify]').forEach(b => b.addEventListener('click', () => verifyVideoFixes(b.dataset.vaScVerify)));
      el.querySelectorAll('[data-va-sc-csv]').forEach(b => b.addEventListener('click', () => {
        const sc = SCANS.find(x => x.id === b.dataset.vaScCsv);
        if (sc) downloadCSV(`video-${sc.id}.csv`, sc.items);
      }));
      el.querySelectorAll('[data-va-sc-det]').forEach(d => d.addEventListener('toggle', () => {
        if (d.open) STATE.openScans.add(d.dataset.vaScDet);
        else STATE.openScans.delete(d.dataset.vaScDet);
      }));
      el.querySelectorAll('[data-va-sc-del]').forEach(b => b.addEventListener('click', () => {
        SCANS = SCANS.filter(x => x.id !== b.dataset.vaScDel); saveJson(SCANS_KEY, SCANS); rerender();
      }));
      return;
    }

    el.innerHTML = `<div style="display:grid;gap:12px">
      ${subTabs}
      ${STATE.newMsg ? `<p class="mut" style="margin:0;font-size:12.5px;color:var(--co)">${esc(STATE.newMsg)}</p>` : ''}

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:8px">
        <div class="card" style="padding:9px 11px"><div class="mut" style="font-size:11px">Checked</div><b style="font-size:17px">${checked}/${list.length}</b></div>
        <div class="card" style="padding:9px 11px;border-color:color-mix(in srgb,#22c55e 40%,var(--line))"><div class="mut" style="font-size:11px">✓ Playable</div><b style="font-size:17px;color:#4ade80">${counts.ready}</b></div>
        <div class="card" style="padding:9px 11px;border-color:color-mix(in srgb,#fbbf24 40%,var(--line))"><div class="mut" style="font-size:11px">⚠ Partial</div><b style="font-size:17px;color:#fbbf24">${counts.warn}</b></div>
        <div class="card" style="padding:9px 11px;border-color:color-mix(in srgb,#ef4444 40%,var(--line))"><div class="mut" style="font-size:11px">✕ Issues</div><b style="font-size:17px;color:#f87171">${counts.fail}</b></div>
        <div class="card" style="padding:9px 11px"><div class="mut" style="font-size:11px">Playable</div><b style="font-size:17px">${checked ? passRate + '%' : '—'}</b></div>
      </div>

      <div class="card" style="padding:12px;display:grid;gap:9px">
        <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
          <span class="mut" style="font-size:11.5px;min-width:48px">Type</span>
          <div class="chips" style="gap:5px">${['All', 'Anime', 'Channel', 'Site'].map(t => `<button type="button" class="chip analytics-compact-chip${STATE.typeFlt === t ? ' on' : ''}" data-va-type="${t}">${t === 'All' ? 'All' : t + 's'}</button>`).join('')}</div>
        </div>
        <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
          <span class="mut" style="font-size:11.5px;min-width:48px">Source</span>
          <div class="chips" style="gap:5px">${sources.map(s => `<button type="button" class="chip${STATE.srcFlt === s ? ' on' : ''}" data-va-src="${esc(s)}" style="min-height:28px;padding:2px 10px;font-size:12px">${esc(s)}</button>`).join('')}</div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;padding:10px 12px;border-radius:11px;background:var(--bg);border:1px solid var(--line)">
          <div style="display:grid;gap:5px">
            <div class="row" style="justify-content:space-between;align-items:center">
              <span class="mut" style="font-size:11.5px;font-weight:600">Year / Range</span>
              ${!isAllYears ? `<button type="button" class="chip" id="va-year-clear" style="min-height:22px;padding:0 8px;font-size:11px">Reset</button>` : `<span class="mut" style="font-size:11px">All years</span>`}
            </div>
            <div class="row" style="gap:6px;align-items:center;flex-wrap:nowrap">
              <input id="va-yfrom" type="number" min="1980" max="2026" inputmode="numeric" value="${esc(STATE.yearFrom)}" placeholder="From (2020)" aria-label="Start year" style="flex:1;min-width:0;min-height:34px;padding:5px 10px;border-radius:9px;border:1px solid var(--line);background:var(--zone);color:var(--ink);font-size:13px">
              <span class="mut" style="font-size:13px">–</span>
              <input id="va-yto" type="number" min="1980" max="2026" inputmode="numeric" value="${esc(STATE.yearTo)}" placeholder="To (2026)" aria-label="End year" style="flex:1;min-width:0;min-height:34px;padding:5px 10px;border-radius:9px;border:1px solid var(--line);background:var(--zone);color:var(--ink);font-size:13px">
            </div>
          </div>
          <div style="display:grid;gap:5px">
            <div class="row" style="justify-content:space-between;align-items:center">
              <span class="mut" style="font-size:11.5px;font-weight:600">Videos to scan</span>
              <span class="mut" id="va-cnt-hint" style="font-size:11px">${needMore > 0 ? `${pendingAll.length} to check · +${needMore} new` : `${Math.min(scanTarget, pendingAll.length)} to check`}${skippedReady > 0 ? ` · ${skippedReady} ready skipped` : ''}</span>
            </div>
            <div class="row" style="gap:6px;align-items:center;flex-wrap:nowrap">
              <input id="va-custom-limit" type="number" min="1" max="500" inputmode="numeric" value="${STATE.limit > 0 ? STATE.limit : ''}" placeholder="Leave blank for All (${filteredAll.length})" aria-label="Number of videos to scan" style="flex:1;min-width:0;min-height:34px;padding:5px 10px;border-radius:9px;border:1px solid var(--line);background:var(--zone);color:var(--ink);font-size:13px">
            </div>
          </div>
        </div>
        <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap;justify-content:space-between">
          <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
            <span class="mut" style="font-size:11.5px;min-width:48px">Status</span>
            <div class="chips" style="gap:5px">${[['all', 'All'], ['ready', '✓ Playable'], ['warn', '⚠ Partial'], ['fail', '✕ Issues'], ['unchecked', 'Unchecked']].map(([k, l]) => `<button type="button" class="chip${STATE.statusFlt === k ? ' on' : ''}" data-va-st="${k}" style="min-height:28px;padding:2px 10px;font-size:12px">${l}</button>`).join('')}</div>
          </div>
          <input id="va-q" type="search" value="${esc(STATE.q)}" placeholder="Filter list…" style="min-height:30px;padding:3px 10px;border-radius:9px;border:1px solid var(--line);background:var(--bg);color:var(--ink);flex:1 1 140px;max-width:210px;font-size:12.5px">
        </div>
        <details style="margin-top:2px">
          <summary class="mut" style="font-size:12px;cursor:pointer">Test a custom anime, channel, or URL</summary>
          <form id="va-custom-form" class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px">
            <input name="title" placeholder="Anime title, channel name, or URL…" required style="flex:1 1 200px;min-height:34px;padding:4px 10px;border-radius:9px;border:1px solid var(--line);background:var(--bg);color:var(--ink)">
            <button type="submit" class="btn alt" style="min-height:34px;padding:4px 14px;font-size:12.5px"${STATE.customBusy ? ' disabled' : ''}>${STATE.customBusy ? 'Testing…' : 'Test'}</button>
          </form>
          ${STATE.customRes ? `<div style="margin-top:8px;padding:9px 11px;border-radius:10px;background:var(--bg);border:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div><b>${esc(STATE.customRes.title)}</b><div class="mut" style="font-size:12px;margin-top:2px">${esc(STATE.customRes.res.reason)}</div></div>
            <div>${badge(STATE.customRes.res)}</div>
          </div>` : ''}
        </details>
      </div>

      <div style="display:grid;gap:7px">
        ${visible.map(it => {
          const r = CACHE[it.id];
          return `<div class="card" style="padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div style="min-width:0;flex:1 1 200px">
              <div style="font-size:13.5px;font-weight:700">${esc(it.title)} <span class="mut" style="font-weight:400;font-size:12px">· ${esc(it.source)} (${it.year})</span></div>
              <div class="mut" style="font-size:11.5px;margin-top:2px">${esc(it.type)}${r ? ' · ' + esc(r.reason) : ''}</div>
            </div>
            <div class="row" style="gap:6px;align-items:center;flex-wrap:nowrap">
              ${badge(r)}
            </div>
          </div>`;
        }).join('') || '<p class="mut" style="text-align:center;padding:16px">No video sources match this filter.</p>'}
        ${filtered.length > 5 ? `<div class="row" style="justify-content:center;gap:8px;margin-top:4px;flex-wrap:wrap">
          ${remaining > 0 ? `<button type="button" class="chip" id="va-show-more" style="min-height:32px;padding:4px 14px;font-size:12.5px">Show more (${remaining} hidden)</button>
          <button type="button" class="chip" id="va-show-all" style="min-height:32px;padding:4px 14px;font-size:12.5px">Show all (${filtered.length})</button>` : ''}
          ${STATE.listShown > 5 ? `<button type="button" class="chip" id="va-show-less" style="min-height:32px;padding:4px 14px;font-size:12.5px">Show less</button>` : ''}
        </div>` : ''}
      </div>
    </div>`;

    el.querySelectorAll('[data-va-view]').forEach(b => b.addEventListener('click', () => { STATE.view = b.dataset.vaView; rerender(); }));
    const getFilteredAll = () => {
      const yf = Number(STATE.yearFrom) || 0, yt = Number(STATE.yearTo) || 0;
      const mn = yf && yt ? Math.min(yf, yt) : yf, mx = yf && yt ? Math.max(yf, yt) : yt;
      return allItems().filter(it => {
        if (STATE.typeFlt !== 'All' && it.type !== STATE.typeFlt) return false;
        if (STATE.srcFlt !== 'All' && it.source !== STATE.srcFlt) return false;
        if (mn && it.year < mn) return false;
        if (mx && it.year > mx) return false;
        const r = CACHE[it.id];
        if (STATE.statusFlt === 'ready' && r?.status !== 'ready') return false;
        if (STATE.statusFlt === 'warn' && r?.status !== 'warn') return false;
        if (STATE.statusFlt === 'fail' && r?.status !== 'fail') return false;
        if (STATE.statusFlt === 'unchecked' && r) return false;
        if (STATE.q) {
          const q = STATE.q.toLowerCase();
          if (!it.title.toLowerCase().includes(q) && !it.source.toLowerCase().includes(q)) return false;
        }
        return true;
      });
    };
    const getSmartPool = curAll => {
      const unfixed = curAll.filter(x => CACHE[x.id] && CACHE[x.id].status !== 'ready');
      const unch = curAll.filter(x => !CACHE[x.id]);
      return [...unfixed, ...unch];
    };
    const updateScanBadge = () => {
      const curAll = getFilteredAll();
      const pend = getSmartPool(curAll);
      const skip = curAll.length - pend.length;
      const tgt = STATE.limit > 0 ? STATE.limit : pend.length;
      const btn = el.querySelector('#va-scan-flt');
      if (btn) btn.textContent = `▶ Scan (${tgt})`;
      const hint = el.querySelector('#va-cnt-hint');
      if (hint) {
        const need = STATE.limit > 0 ? Math.max(0, tgt - pend.length) : 0;
        hint.textContent = (need > 0 ? `${pend.length} to check · +${need} new` : `${Math.min(tgt, pend.length)} to check`) + (skip > 0 ? ` · ${skip} ready skipped` : '');
      }
    };
    el.querySelector('#va-scan-flt')?.addEventListener('click', async () => {
      let curAll = getFilteredAll();
      let pend = getSmartPool(curAll);
      const tgt = STATE.limit > 0 ? STATE.limit : pend.length;
      const need = STATE.limit > 0 ? Math.max(0, tgt - pend.length) : 0;
      if (need > 0) {
        await discoverNewAnime(need);
        curAll = getFilteredAll();
        pend = getSmartPool(curAll);
      }
      const pool = STATE.limit > 0 ? pend.slice(0, STATE.limit) : pend;
      if (!pool.length) { STATE.newMsg = 'All matching items are already Playable! Use ⋯ → Re-scan All to force recheck.'; rerender(); return; }
      const yf = Number(STATE.yearFrom) || 0, yt = Number(STATE.yearTo) || 0;
      const mn = yf && yt ? Math.min(yf, yt) : yf, mx = yf && yt ? Math.max(yf, yt) : yt;
      const yLbl = !yf && !yt ? 'All Years' : (yf && yt && yf === yt ? String(yf) : (mn && mx ? `${mn}–${mx}` : mn ? `${mn}+` : `≤${mx}`));
      scanList(pool, `${STATE.typeFlt} · ${yLbl} (${pool.length})`);
    });
    el.querySelector('#va-scan-force')?.addEventListener('click', () => {
      const curAll = getFilteredAll();
      const pool = STATE.limit > 0 ? curAll.slice(0, STATE.limit) : curAll;
      scanList(pool, `Force Re-scan (${pool.length})`);
    });
    el.querySelector('#va-load-more')?.addEventListener('click', () => discoverNewAnime(25));
    el.querySelector('#va-dl-csv')?.addEventListener('click', () => {
      const items = list.filter(x => CACHE[x.id]).map(x => ({ ...x, ...CACHE[x.id] }));
      downloadCSV(`video-all-${new Date().toISOString().slice(0, 10)}.csv`, items);
    });
    el.querySelector('#va-stop')?.addEventListener('click', () => { STATE.abort = true; });
    el.querySelectorAll('[data-va-type]').forEach(b => b.addEventListener('click', () => { STATE.typeFlt = b.dataset.vaType; STATE.listShown = 5; rerender(); }));
    el.querySelectorAll('[data-va-src]').forEach(b => b.addEventListener('click', () => { STATE.srcFlt = b.dataset.vaSrc; STATE.listShown = 5; rerender(); }));
    el.querySelector('#va-year-clear')?.addEventListener('click', () => { STATE.yearFrom = ''; STATE.yearTo = ''; STATE.listShown = 5; rerender(); });
    const applyYear = (id, key) => {
      const inp = el.querySelector('#' + id);
      if (!inp) return;
      inp.addEventListener('input', () => {
        const raw = inp.value.trim();
        STATE[key] = raw.length === 4 ? String(Math.max(1980, Math.min(2026, Number(raw) || 2020))) : (raw ? raw : '');
        updateScanBadge();
      });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { STATE.listShown = 5; rerender(); } });
    };
    applyYear('va-yfrom', 'yearFrom');
    applyYear('va-yto', 'yearTo');
    el.querySelector('#va-custom-limit')?.addEventListener('input', e => {
      const raw = e.target.value.trim();
      const n = Math.floor(Number(raw));
      STATE.limit = raw && n > 0 ? Math.min(500, n) : 0;
      updateScanBadge();
    });
    el.querySelector('#va-custom-limit')?.addEventListener('keydown', e => { if (e.key === 'Enter') { STATE.listShown = 5; rerender(); } });
    el.querySelectorAll('[data-va-st]').forEach(b => b.addEventListener('click', () => { STATE.statusFlt = b.dataset.vaSt; STATE.listShown = 5; rerender(); }));
    el.querySelector('#va-q')?.addEventListener('input', e => {
      STATE.q = e.target.value; STATE.listShown = 5; rerender();
      const inp = document.getElementById('va-q'); if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
    el.querySelector('#va-show-more')?.addEventListener('click', () => { STATE.listShown += 10; rerender(); });
    el.querySelector('#va-show-all')?.addEventListener('click', () => { STATE.listShown = filtered.length; rerender(); });
    el.querySelector('#va-show-less')?.addEventListener('click', () => { STATE.listShown = 5; rerender(); });

    el.querySelector('#va-custom-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      const raw = String(new FormData(e.target).get('title') || '').trim();
      if (!raw) return;
      STATE.customBusy = true; rerender();
      const isUrl = /^https?:\/\//i.test(raw);
      const isYt = !!extractYtId(raw);
      const item = isUrl && !isYt
        ? { id: 'custom-v', title: raw, source: 'Custom URL', type: 'Site', year: 2026, url: raw, mode: 'site' }
        : { id: 'custom-v', title: raw, source: 'Custom', type: 'Anime', year: 2026, url: isYt ? raw : '', query: isYt ? '' : `${raw} episode 1` };
      const res = await probeVideo(item);
      STATE.customRes = { title: raw, res };
      STATE.customBusy = false; rerender();
    });
  };
})();
