/* Music Analytics for K Sing and Rhythm */
(function () {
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

  function loadExtra() {
    try { const a = JSON.parse(localStorage.getItem(EXTRA_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
  }
  let EXTRA_SONGS = loadExtra();
  let activeScans = 0;
  window.ksProbeSong = song => probeSong(song);
  window.musicAnalyticsBusy = () => activeScans > 0;

  function allSongs() {
    return [...TOP_100, ...EXTRA_SONGS];
  }
  const reportKey = item => JSON.stringify([norm(item.title), norm(item.artist)]);
  const catalogKey = s => norm(s.title) + '|' + norm(s.artist.split(/[&,]|\bfeat\.?\s/i)[0]);
  function addToCatalog(songs) {
    const existing = new Set(allSongs().map(catalogKey));
    const added = [];
    for (const song of songs) {
      const key = catalogKey(song);
      if (existing.has(key)) continue;
      existing.add(key);
      added.push(song);
    }
    if (added.length) {
      EXTRA_SONGS = [...added, ...EXTRA_SONGS];
      try { localStorage.setItem(EXTRA_KEY, JSON.stringify(EXTRA_SONGS)); } catch {}
    }
    return added;
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function norm(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]+/g, '');
  }
  /* The lyrics service allows about one request a second. Songs scanned together take turns, and everyone waits when it says stop. */
  let lrcNext = 0;
  const lrcTurn = async () => {
    for (;;) {
      const now = Date.now();
      if (now >= lrcNext) { lrcNext = now + 900; return; }
      await new Promise(r => setTimeout(r, lrcNext - now + Math.random() * 60));
    }
  };
  /* songs that need no more work: ready, or there are no lyrics to find */
  const settled = r => r?.status === 'ready' || r?.status === 'nolyrics';
  function parseLen(lenStr) {
    const parts = String(lenStr || '').split(':').map(Number);
    if (parts.some(Number.isNaN)) return 0;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return 0;
  }

  // Build the user-facing "Timing drift" Partial label with a DIRECTIONAL auto-offset
  // hint. The scanner already knows how far the synced lyrics drift; this turns that
  // into an actionable nudge so the user (or an AI fixer) knows which way to move the
  // lyrics, not just that something is off.
  //   signed  = YT duration − LRC duration (positive => video is the longer one)
  //   absDiff = the absolute drift already shown elsewhere (fallback label)
  // A longer video almost always means a long intro/outro in the MV, so the synced
  // lines should start LATER than the lyric track's own timestamps assume.
  function offsetHint(signed, absDiff) {
    const n = Number(signed);
    if (!Number.isFinite(n) || n === 0) {
      // Direction unknown (one duration missing): keep the original wording.
      return `Timing drift (${absDiff ?? 0}s diff — tap line to snap)`;
    }
    const secs = Math.abs(Math.round(n));
    // Video longer than the lyric track -> lyrics appear early -> nudge them later (+).
    // Video shorter -> lyrics appear late -> nudge them earlier (−).
    const dir = n > 0 ? `later (+${secs}s)` : `earlier (−${secs}s)`;
    return `Timing drift (${secs}s — nudge lyrics ${dir}, or tap a line to snap)`;
  }

  /* Live 3-stage accuracy probe: (1) Worker YouTube search, (2) YouTube oEmbed embeddability check, (3) LRCLIB exact/search synced lyrics + duration delta */
  async function probeSong(song) {
    const proxy = typeof mgProxy === 'function' ? mgProxy() : 'https://lockinlah-manga.qiqi-kjqkjq.workers.dev';
    const cleanTitle = song.title.replace(/\s*[\(\[][^)\]]*[\)\]]/g, '').trim() || song.title;
    const credit = song.artist.replace(/\s*(?:feat\.?|ft\.?|&|,|×|\bx\b).*$/i, '').trim() || song.artist;

    const primaryAr = norm(credit)==='zeguoclassmate' ? '泽国同学' : credit;

    /* The song's real length (Apple's catalogue). It tells a full recording from a trailer, a remix or another artist's song. */
    const loose = (a, b) => !!a && !!b && (a.includes(b) || b.includes(a));
    let songDur = Number(song.dur) || 0;
    if (!songDur) {
      try {
        const r = await fetch('https://itunes.apple.com/search?' + new URLSearchParams({ term: `${cleanTitle} ${primaryAr}`, media: 'music', limit: 5, country: song.cat === 'Anime/J-Pop' ? 'jp' : 'sg' }), { signal: AbortSignal.timeout(5000), credentials: 'omit' });
        const hit = r.ok ? ((await r.json()).results || []).find(x => loose(norm(x.trackName), norm(cleanTitle)) && loose(norm(x.artistName), norm(primaryAr))) : null;
        songDur = Math.round((hit?.trackTimeMillis || 0) / 1000);
      } catch { /* length unknown: the older checks still run */ }
    }

    let ytId = '', ytDur = 0, ytTitle = '', ytList = [], ytEmbedOk = false, ytErr = '', ytEmbedBlocked = false;
    const isBadYtTitle = t => /\b(?:reaction|tutorial|lesson|1\s*hour|10\s*hours?|24\s*hours?|shorts?|teaser|preview|trailer|podcast|extended|slowed|reverb|nightcore|loop|sped\s*up)\b|トレーラー|ティザー|予告/i.test(t || '')
      || [/\bcover(?:ed)?\b|歌ってみた/i, /\bkaraoke\b|\binstrumental\b|カラオケ/i, /\blive\b/i, /\bremix\b/i].some(re => re.test(t || '') && !re.test(song.title));
    const pickYtFrom = (arr, targetDur = 0) => {
      if (!Array.isArray(arr) || !arr.length) return null;
      const exp = norm(cleanTitle);
      const artist = norm(primaryAr);
      const rank = v => {
        if (!/^[\w-]{11}$/.test(v?.id) || isBadYtTitle(v.title)) return null;
        const name=norm(v.title), duration=parseLen(v.len);
        const credited=artist && norm(v.title+' '+(v.ch||'')).includes(artist);
        const titleMatch=exp && name.includes(exp);
        const difference=duration && targetDur ? Math.abs(duration-targetDur) : Infinity;
        if (!titleMatch || (duration && (duration<45 || duration>900) && difference>15)) return null;
        if (!credited && artist && difference>4) return null;
        return {v,score:(credited?10:0)+(difference<=15?30:0)-Math.min(20,difference/3)};
      };
      return arr.map(rank).filter(Boolean).sort((a,b)=>b.score-a.score)[0]?.v || null;
    };
    try {
      const q1 = `${primaryAr} ${cleanTitle} official audio`;
      const r = await fetch(`${proxy}/?yt=${encodeURIComponent(q1)}`, { signal: AbortSignal.timeout(7000) });
      let list = r.ok ? await r.json() : [];
      if (!Array.isArray(list)) list = [];
      let hit = pickYtFrom(list, songDur);
      // Fallback YouTube query without "official audio" if first query missed or returned only Shorts/loops
      if (!hit || (parseLen(hit.len) > 0 && (parseLen(hit.len) < 75 || parseLen(hit.len) > 660)) || (songDur && Math.abs(parseLen(hit.len) - songDur) > 15)) {
        try {
          const r2 = await fetch(`${proxy}/?yt=${encodeURIComponent(`${primaryAr} ${cleanTitle}`.trim())}`, { signal: AbortSignal.timeout(6500) });
          const list2 = r2.ok ? await r2.json() : [];
          if (Array.isArray(list2) && list2.length) {
            list = [...list, ...list2];
            const hit2 = pickYtFrom(list, songDur);
            if (hit2) hit = hit2;
          }
        } catch {}
      }
      if(!hit && primaryAr){
        // Search by native title when a transliterated artist hides the result.
        try{
          const response=await fetch(proxy+'/?yt='+encodeURIComponent(cleanTitle),{signal:AbortSignal.timeout(6500)});
          const rows=response.ok?await response.json():[];
          if(Array.isArray(rows)){ list.push(...rows); hit=pickYtFrom(list,songDur); }
        }catch{}
      }
      ytList = list;
      if (hit) { ytId = hit.id; ytDur = parseLen(hit.len); ytTitle = hit.title || ''; }
      if (ytId) {
        const checked=new Set();
        for(let attempt=0;hit && attempt<3;attempt++){
          checked.add(hit.id);
          try {
            const oe=await fetch('https://noembed.com/embed?url='+encodeURIComponent('https://www.youtube.com/watch?v='+hit.id),{signal:AbortSignal.timeout(5500)});
            const oj=oe.ok?await oe.json():null;
            if(oj?.title && !oj.error){
              ytId=hit.id; ytTitle=hit.title; ytDur=parseLen(hit.len);
              ytEmbedOk=true; ytEmbedBlocked=false; ytErr='';
              break;
            }
            if(oj?.error && /embed|restrict|forbidden|401|403/i.test(oj.error))ytEmbedBlocked=true;
          }catch{}
          if(attempt===0 && !pickYtFrom(list.filter(v=>!checked.has(v?.id)),songDur)){
            try{
              const more=await fetch(proxy+'/?yt='+encodeURIComponent(primaryAr+' '+cleanTitle+' official video'),{signal:AbortSignal.timeout(6500)});
              const rows=more.ok?await more.json():[];
              if(Array.isArray(rows))list.push(...rows);
            }catch{}
          }
          hit=pickYtFrom(list.filter(v=>!checked.has(v?.id)),songDur);
        }
        if(!ytEmbedOk)ytErr=ytEmbedBlocked?'YouTube embed restricted':'Could not verify YouTube embed';
      } else {
        ytErr = 'No YouTube video found';
      }
    } catch {
      ytErr = 'YouTube check timed out';
    }

    let lrcType = 'none', lrcDur = 0, delta = null, lrcErr = '', lrcSource = '', lrcDown = false, noLyrics = false;
    // Signed drift (YT duration − LRC duration). delta stays the absolute value used
    // everywhere else; signedDelta only records DIRECTION so the Partial timing-drift
    // hint can say which way to nudge. Positive = video longer than the lyric track
    // (usually an MV intro before the vocals, so the lyrics should start later).
    let signedDelta = null;
    try {
      const fetchLrc = async (url, ms) => {
        for (let attempt = 0; attempt < 4; attempt++) {
          await lrcTurn();
          try {
            const r = await fetch(url, { signal: AbortSignal.timeout(ms), credentials: 'omit' });
            if (r.status !== 429 && r.status < 500) return r.ok ? await r.json() : null;
            lrcNext = Math.max(lrcNext, Date.now() + Math.min(15000, Number(r.headers.get('retry-after')) * 1000 || 2500 * (attempt + 1)));
          } catch { /* too slow: one more try */ }
        }
        lrcDown = true;
        return null;
      };
      let best = null, sawInstrumental = /\binstrumental\b/i.test(song.title || '');
      if (ytDur > 10) {
        const j = await fetchLrc('https://lrclib.net/api/get?' + new URLSearchParams({ track_name: cleanTitle, artist_name: primaryAr, duration: Math.round(ytDur) }), 5500);
        if (j?.instrumental) sawInstrumental = true;
        if (j && j.syncedLyrics && !j.instrumental) best = j;
      }
      // Next: LyricsPlus (Apple Music / QQ Music / Deezer / Musixmatch). It has no request limit, so it goes before the LRCLIB searches.
      if (!best || !best.syncedLyrics) {
        const lpTitles = [cleanTitle];
        if (ytTitle) {
          for (const m of ytTitle.matchAll(/[「『]([^」』]{2,50})[」』]/g)) {
            const qt = m[1].trim().split(/\s*[-–—/|]\s*/)[0].trim();
            if (qt && !lpTitles.includes(qt)) lpTitles.push(qt);
          }
        }
        for (const lpt of lpTitles) {
          try {
            const lpParams = new URLSearchParams({ title: lpt, artist: primaryAr });
            if (ytDur > 20) lpParams.set('duration', String(Math.round(ytDur)));
            const lpRes = await fetch('https://lyricsplus.binimum.org/v2/lyrics/get?' + lpParams, { signal: AbortSignal.timeout(5500), credentials: 'omit' });
            if (lpRes.ok) {
              const lpJson = await lpRes.json();
              const lines = Array.isArray(lpJson?.lyrics) ? lpJson.lyrics.filter(x => x && String(x.text || '').trim()) : [];
              if (lines.length >= 4) {
                const last = lines[lines.length - 1];
                const lpDur = Math.round(((Number(last.time) || 0) + (Number(last.duration) || 0)) / 1000);
                // lpDur is where the last line ends, not the song's length: an outro after it is normal.
                const ref = songDur || ytDur, outro = ref - lpDur;
                best = { syncedLyrics: '[00:00.00] ok', duration: ref && outro >= -5 && outro <= Math.max(60, ref * 0.3) ? ref : lpDur || ref };
                lrcSource = lpJson?.metadata?.source || 'LyricsPlus';
                break;
              }
            }
          } catch {}
        }
      }
      if (!best) {
        const arNorm = norm(primaryAr);
        const arMatch = x => arNorm && norm(x.artistName) && (norm(x.artistName).includes(arNorm) || arNorm.includes(norm(x.artistName)));
        // Pick the best valid (non-instrumental, has lyrics) row from an LRCLIB search response.
        const pickFromArr = arr => {
          if (!Array.isArray(arr)) return null;
          if (arr.some(x => x.instrumental)) sawInstrumental = true;
          // Another artist's song with the same name is not this song, unless the length says it is (artist written in another script).
          const ref = songDur || ytDur;
          const valid = arr.filter(x => !x.instrumental && (x.syncedLyrics || x.plainLyrics) &&
            ((arMatch(x) && loose(norm(x.trackName),norm(cleanTitle))) || (ref && Math.abs((x.duration || 0) - ref) <= 4 && (loose(norm(x.trackName), norm(cleanTitle)) || loose(norm(x.trackName), norm(ytTitle))))));
          valid.sort((a, b) =>
            (Number(arMatch(b)) - Number(arMatch(a))) ||
            (Number(!!b.syncedLyrics) - Number(!!a.syncedLyrics)) ||
            (ytDur ? Math.abs((a.duration || 0) - ytDur) - Math.abs((b.duration || 0) - ytDur) : 0)
          );
          return valid[0] || null;
        };

        // First attempt: title+artist, then title-only (existing behaviour, unchanged).
        let arr = await fetchLrc('https://lrclib.net/api/search?' + new URLSearchParams({ q: `${cleanTitle} ${primaryAr}`.trim() }), 7000);
        best = pickFromArr(arr);
        if (!best?.syncedLyrics) {
          const byTitle=await fetchLrc('https://lrclib.net/api/search?' + new URLSearchParams({ q: cleanTitle }),7000);
          const alternative=pickFromArr(byTitle);
          if(alternative?.syncedLyrics || !best)best=alternative;
        }

        // Lyric fallback (additive): only runs AFTER the above miss. Many J-Pop/K-Pop
        // tracks are stored on LRCLIB under native-script titles or alternate artist
        // spellings, so a romaji/English query misses. Try cleaned/alternate title
        // variants and an artist+title swap; stop at the first hit. A song that already
        // found lyrics above never reaches this block.
        if (!best?.syncedLyrics) {
          // Strip trailing qualifiers after - / : / ( to get a barer title.
          // Split on ASCII and full-width qualifier punctuation (- : ( （ 【 ~ ～).
          const barerTitle = cleanTitle.split(/\s*[-:(（【~～]/)[0].trim();
          // Strip featured-artist noise from the TITLE too (the existing code only
          // cleans the artist). Many tracks are listed as "Song (feat. X)" / "Song ft X",
          // and LRCLIB indexes the bare song title without the guest credit.
          const titleNoFeat = cleanTitle.replace(/\s*(?:feat\.?|ft\.?|with|&|,|×|\bx\b)\s.*$/i, '').trim();
          // The ORIGINAL title before cleanTitle stripped bracketed parts, collapsed to
          // single spaces. Some official uploads are indexed with their full title.
          const rawTitle = String(song.title || '').replace(/\s+/g, ' ').trim();
          const variants = credit!==primaryAr ? [cleanTitle+' '+credit] : [];
          if (barerTitle && barerTitle !== cleanTitle) {
            variants.push(`${barerTitle} ${primaryAr}`.trim());
            variants.push(barerTitle);
          }
          if (titleNoFeat && titleNoFeat !== cleanTitle && titleNoFeat !== barerTitle) {
            variants.push(`${titleNoFeat} ${primaryAr}`.trim());
            variants.push(titleNoFeat);
          }
          if (rawTitle && rawTitle !== cleanTitle) {
            variants.push(`${rawTitle} ${primaryAr}`.trim());
          }
          // Extract native Japanese/Korean/Chinese title from the YouTube video title (e.g. YOASOBI「夜に駆ける」 -> 夜に駆ける)
          if (ytTitle) {
            const quoted = [...ytTitle.matchAll(/[「『]([^」』]{2,50})[」』]/g)].map(m => m[1].trim());
            for (const qt of quoted) {
              const bareQt = qt.split(/\s*[-–—/|]\s*/)[0].trim();
              if (qt) { variants.push(`${qt} ${primaryAr}`.trim()); variants.push(qt); }
              if (bareQt && bareQt !== qt) { variants.push(`${bareQt} ${primaryAr}`.trim()); variants.push(bareQt); }
            }
          }
          // De-duplicate against the two queries already tried.
          const tried = new Set([`${cleanTitle} ${primaryAr}`.trim(), cleanTitle]);
          for (const q of variants) {
            if (!q || tried.has(q)) continue;
            if (tried.size > 4) break;
            tried.add(q);
            const vArr = await fetchLrc('https://lrclib.net/api/search?' + new URLSearchParams({ q }), 7000);
            const variant=pickFromArr(vArr);
            if(variant?.syncedLyrics || !best)best=variant;
            if(best?.syncedLyrics)break;
          }
        }
      }
      if (best && !lrcSource) lrcSource = 'LRCLIB';
      if (best) {
        lrcType = best.syncedLyrics ? 'synced' : 'plain';
        lrcDur = Math.round(Number(best.duration) || 0);
        if (ytDur && lrcDur) { delta = Math.abs(ytDur - lrcDur); signedDelta = ytDur - lrcDur; }
        // If current YT video drifts > 22s from synced lyrics, check if ytList has a closer-duration video
        if(lrcType==='synced' && lrcDur>60 && delta>22){
          try{
            const more=await fetch(proxy+'/?yt='+encodeURIComponent(primaryAr+' '+song.title+' topic'),{signal:AbortSignal.timeout(6500)});
            const rows=more.ok?await more.json():[];
            if(Array.isArray(rows))ytList.push(...rows);
          }catch{}
        }
        if (lrcType==='synced' && lrcDur > 60 && (delta == null || delta > 22) && ytList.length > 1) {
          const betterYt = pickYtFrom(ytList.filter(v=>parseLen(v?.len)>0 &&
            Math.abs(parseLen(v.len)-lrcDur)<(delta??Infinity)),lrcDur);
          if (betterYt && betterYt.id !== ytId) {
            try {
              const oe2 = await fetch(`https://noembed.com/embed?url=${encodeURIComponent('https://www.youtube.com/watch?v=' + betterYt.id)}`, { signal: AbortSignal.timeout(4500) });
              const oj2 = oe2.ok ? await oe2.json() : null;
              if (oj2 && !oj2.error && oj2.title) {
                ytId = betterYt.id;
                ytDur = parseLen(betterYt.len);
                ytEmbedOk = true;
                ytEmbedBlocked = false;
                ytErr = '';
                delta = ytDur ? Math.abs(ytDur - lrcDur) : delta;
                signedDelta = ytDur ? (ytDur - lrcDur) : signedDelta;
              }
            } catch {}
          }
        }
      } else {
        noLyrics = sawInstrumental || !lrcDown;
        lrcErr = sawInstrumental ? 'Instrumental, no words to sing' : lrcDown ? 'Lyrics service did not answer, scan again' : 'No lyrics published yet';
      }
    } catch {
      lrcErr = 'LRCLIB timed out';
    }

    let status = 'fail', reason = '';
    if (ytEmbedOk && lrcType === 'synced' && (delta == null || delta <= 22)) {
      status = 'ready';
      const via = lrcSource && lrcSource !== 'LRCLIB' ? ` · ${lrcSource}` : '';
      reason = (delta != null && delta <= 4 ? `Exact sync (${delta}s diff)` : `Full video + synced (${delta ?? 0}s diff)`) + via;
    } else if (ytEmbedOk && (lrcType === 'synced' || lrcType === 'plain')) {
      status = 'warn';
      if (lrcType === 'plain') {
        reason = 'Plain lyrics only (no timestamps)';
      } else {
        // Timing-drift Partial: the video and the lyric track differ in length, so the
        // synced lines land off the vocals. Give a directional auto-offset HINT so the
        // user knows which way to nudge instead of only how far off it is.
        // signedDelta > 0 => video is LONGER than the lyric track (usually a long MV
        // intro before the vocals) => the lyrics should start LATER (nudge later).
        // signedDelta < 0 => video SHORTER => lyrics should start earlier.
        reason = offsetHint(signedDelta, delta);
      }
    } else if (ytEmbedBlocked && !ytEmbedOk && (lrcType === 'synced' || lrcType === 'plain')) {
      // Embed grace (additive): the video exists and lyrics were found, but embedding
      // is restricted. Treat as Partial (playable by opening on YouTube) instead of an
      // Issue. Only reached when ytEmbedOk is false, so no Ready song is downgraded.
      status = 'warn';
      reason = 'Embed restricted — playable via Open on YouTube';
    } else if (noLyrics && ytEmbedOk) {
      /* Nothing is broken: this music has no words, or nobody has published them. */
      status = 'nolyrics';
      reason = lrcErr;
    } else {
      status = 'fail';
      reason = [ytErr, lrcErr].filter(Boolean).join(' · ') || 'Missing video or lyrics';
    }

    return { status, reason, ytId, ytDur, ytEmbedOk, lrcType, lrcDur, delta, signedDelta, at: Date.now() };
  }

  function createMusicScanner(rhythm) {
    const slug = rhythm ? 'rhythm' : 'ksing';
    const STORE_KEY = rhythm ? 'amlq-rhythm-audit-v1' : 'amlq-ksing-audit-v2';
    const SCANS_KEY = rhythm ? 'amlq-rhythm-scans-v1' : 'amlq-ksing-scans-v1';
    function loadCache() {
      try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch { return {}; }
    }
    function loadScans() {
      try { const a = JSON.parse(localStorage.getItem(SCANS_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
    }
    function saveCache() {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(CACHE)); } catch {}
    }
    function saveScans() {
      try { localStorage.setItem(SCANS_KEY, JSON.stringify(SCANS.slice(0, 30))); } catch {}
    }
    const CACHE = loadCache();
    let SCANS = loadScans();
    const issueReports = () => window.analyticsIssueReports(SCANS, allSongs(), CACHE, reportKey);
    const checkSong = rhythm ? async song => ({
      track: null, ...await window.rhythmAnalytics.checkSong(song), at: Date.now()
    }) : probeSong;

    const STATE = {
      view: 'scanner',
      openScans: new Set(), // scanner | history
      cat: 'All',
      yearFrom: '',
      yearTo: '',
      limit: 25, // any positive integer or 0 (All)
      listShown: 5, // show 5 rows by default, expandable
      statusFlt: 'pending',
      recentScan: new Set(),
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
      if (MOUNT_EL && document.body.contains(MOUNT_EL)) mount(MOUNT_EL);
    }

    async function scanList(songs, label) {
      if (STATE.scanning || STATE.verifyingId || !songs.length) return;
      STATE.scanning = true;
      STATE.newMsg='';
      STATE.recentScan.clear();
      activeScans++;
      STATE.abort = false;
      STATE.doneCount = 0;
      STATE.totalCount = songs.length;
      rerender();
      const runItems = [];
      let idx = 0;
      let paused=false;
      const workers = Array.from({ length: rhythm ? 1 : 2 }, async () => {
        while (idx < songs.length && !STATE.abort) {
          const s = songs[idx++];
          const res = await checkSong(s);
          if(res.transient){ paused=true; break; }
          CACHE[s.id] = res;
          STATE.recentScan.add(s.id);
          runItems.push({ id: s.id, title: s.title, artist: s.artist, year: s.year, cat: s.cat, ...res });
          STATE.doneCount++;
          saveCache();
          rerender();
          await new Promise(r => setTimeout(r, 180));
        }
      });
      try { await Promise.all(workers); } finally { STATE.scanning = false; activeScans--; }
      if (runItems.length) {
        const ready = runItems.filter(x => x.status === 'ready').length;
        const warn = runItems.filter(x => x.status === 'warn').length;
        const fail = runItems.filter(x => x.status === 'fail').length;
        SCANS.unshift({
          id: 'scan-' + Date.now(),
          at: new Date().toISOString(),
          label: label || `Scan (${runItems.length} songs)`,
          total: runItems.length,
          ready, warn, fail,
          items: runItems
        });
        saveScans();
        STATE.newMsg = warn || fail ? `Scan complete: ${warn} Partial · ${fail} Issues in Saved Scans.` : 'Scan complete. No partial songs or issues.';
      }
      if(paused) STATE.newMsg='Search unavailable. Progress saved. Scan Pending again later.';
      rerender();
    }

    // Recheck unresolved rows without overwriting previous results during outages.
    async function verifyScanFixes(scanId) {
      const sc = SCANS.find(x => x.id === scanId);
      if (!sc || STATE.verifyingId || STATE.scanning) return;
      const targets = issueReports().find(report => report.id === scanId)?.targets || [];
      if (!targets.length) return;
      STATE.verifyingId = scanId;
      STATE.newMsg='';
      STATE.verifyDone = 0;
      STATE.verifyTotal = targets.length;
      activeScans++;
      rerender();
      let idx = 0;
      const all = allSongs();
      const workers = Array.from({ length: Math.min(rhythm ? 1 : 2, targets.length) }, async () => {
        while (idx < targets.length) {
          const { item, i } = targets[idx++];
          const match = all.find(song => item.id ? song.id === item.id : reportKey(song) === reportKey(item)) || item;
          const res = await checkSong(match);
          if(res.transient){ STATE.newMsg='Verification paused. Retry Verify Fixes later.'; break; }
          sc.items[i] = { ...item, ...res, id: match.id || item.id };
          if (match.id) CACHE[match.id] = res;
          STATE.verifyDone++;
          rerender();
        }
      });
      try {
        await Promise.all(workers);
      } finally {
        STATE.verifyingId = '';
        activeScans--;
      }
      saveCache();
      saveScans();
      rerender();
    }

    function downloadFile(name, content, mime) {
      const blob = new Blob([content], { type: mime });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    }

    function diagnoseForAI(x) {
      if (x.status === 'ready') return { code: 'OK', file: '', fix: 'No action needed' };
      if (x.status === 'nolyrics') return { code: 'NO_LYRICS', file: '', fix: 'Nothing to fix: no words in this music, or no lyrics published yet' };
      const r = String(x.reason || '');
      const dur = Number(x.ytDur) || 0;
      const lrcD = Number(x.lrcDur) || 0;
      if (/Instrumental/i.test(r)) {
        return {
          code: 'INSTRUMENTAL',
          file: 'LockInLah/frontend/js/ksing-analyzer.js (probeSong)',
          fix: 'Confirm if song is truly instrumental. If it has vocals, ensure pickFromArr() prefers vocal entries over instrumental=true on LRCLIB.'
        };
      }
      if (!x.ytId && x.lrcType === 'none') {
        return {
          code: 'NO_YT_AND_NO_LYRICS',
          file: 'LockInLah/frontend/js/ksing-analyzer.js (probeSong) + LockInLah/index.html (kkSearch)',
          fix: `Both YouTube search and LRCLIB missed "${x.title}" by "${x.artist}". Clean special symbols/subtitles in query and test fallback query without "official audio".`
        };
      }
      if (!x.ytId) {
        return {
          code: 'NO_YT_VIDEO',
          file: 'LockInLah/frontend/js/ksing-analyzer.js (probeSong) + Cloudflare Worker /?yt=',
          fix: `YouTube Worker returned no matching video for "${x.title}" by "${x.artist}". Relax title/artist normalization or retry query without "official audio".`
        };
      }
      if (/Embed restricted/i.test(r)) {
        return {
          code: 'YT_EMBED_BLOCKED',
          file: 'LockInLah/frontend/js/ksing-analyzer.js (probeSong) + LockInLah/index.html (kkPickTrack)',
          fix: `YouTube ID ${x.ytId} blocks iframe embedding. Search alternate embeddable upload (Topic/Lyrics video) or rely on Open-on-YouTube fallback.`
        };
      }
      if (x.lrcType === 'none') {
        return {
          code: 'NO_LYRICS_LRCLIB',
          file: 'LockInLah/frontend/js/ksing-analyzer.js (probeSong) + LockInLah/index.html (kkFetchLyrics)',
          fix: `LRCLIB returned no lyrics for "${x.title}" (${x.artist}). If romaji/English alias, map or extract native script title from YT video ${x.ytId}; if brand-new/indie track, add secondary lyrics fallback.`
        };
      }
      if (x.lrcType === 'plain') {
        return {
          code: 'PLAIN_LYRICS_ONLY',
          file: 'LockInLah/index.html (kkFetchLyrics)',
          fix: `Only unsynced plain lyrics exist on LRCLIB for "${x.title}". Auto-distribute timestamps across YT duration (${dur}s) or query alternate synced entry.`
        };
      }
      if (dur > 0 && (dur < 75 || dur > 660)) {
        return {
          code: 'YT_DURATION_OUTLIER',
          file: 'LockInLah/frontend/js/ksing-analyzer.js (pickYtFrom)',
          fix: `Wrong YouTube video picked (${x.ytId} is ${dur}s vs LRC ${lrcD}s — likely Short/teaser or loop). Filter out <75s / >660s videos and match duration ~${lrcD}s.`
        };
      }
      if (x.delta != null && Number(x.delta) > 22) {
        // Directional nudge for the AI/owner: a signed offset says WHICH way to move the
        // lyrics, not just how far. Positive signedDelta => video longer than the lyric
        // track (long MV intro) => lyrics should start later (+Ns).
        const sd = Number(x.signedDelta);
        const nudge = Number.isFinite(sd) && sd !== 0
          ? ` Auto-offset hint: nudge lyrics ${sd > 0 ? '+' : '−'}${Math.abs(Math.round(sd))}s (video is ${sd > 0 ? 'longer' : 'shorter'} than the lyric track).`
          : '';
        return {
          code: 'TIMING_DRIFT',
          file: 'LockInLah/frontend/js/ksing-analyzer.js (pickYtFrom) + LockInLah/index.html (kkFetchLyrics)',
          fix: `YT video ${x.ytId} (${dur}s) differs from LRC (${lrcD}s) by ${x.delta}s (likely MV intro/outro). Prefer official audio/Topic video matching ~${lrcD}s.${nudge}`
        };
      }
      return {
        code: 'OTHER_ISSUE',
        file: 'LockInLah/frontend/js/ksing-analyzer.js (probeSong)',
        fix: `Inspect probeSong() result for "${x.title}" (${r}).`
      };
    }

    function scanToCSV(items) {
      const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
      const order = { fail: 0, warn: 1, ready: 2, nolyrics: 3 };
      const sorted = [...items].sort((a, b) => (order[a.status] ?? 4) - (order[b.status] ?? 4));
      if (rhythm) {
        const fields = ['Status', 'Title', 'Artist', 'Year', 'Category', 'Reason', 'Audio URL'];
        return [fields.join(','), ...sorted.map(x =>
          [x.status, x.title, x.artist, x.year || '', x.cat, x.reason, x.track?.src || ''].map(q).join(',')
        )].join('\r\n');
      }
      const head = ['Status', 'Issue Code', 'Title', 'Artist', 'Year', 'Category', 'Reason', 'Target File', 'AI Fix Instruction', 'YouTube ID', 'YT Duration (s)', 'LRC Type', 'LRC Duration (s)', 'Delta (s)'];
      const fCnt = items.filter(x => x.status === 'fail').length;
      const wCnt = items.filter(x => x.status === 'warn').length;
      const rCnt = items.filter(x => x.status === 'ready').length;
      const summaryRow = [
        'SUMMARY',
        'AI_INSTRUCTIONS',
        `LockInLah K-Sing Scan (${items.length} songs)`,
        `${fCnt} fail · ${wCnt} warn${rCnt ? ` · ${rCnt} ready` : ''}`,
        new Date().toISOString().slice(0, 10),
        'All',
        'Zero-context AI handoff report',
        'LockInLah/frontend/js/ksing-analyzer.js + LockInLah/index.html + LockInLah/sw.js',
        'TASK FOR AI: Fix the fail and warn rows below using each row Target File and AI Fix Instruction. Do not break ready songs. After editing, run node --check on changed JS files, bump sw.js cache version, pull --rebase before pushing to main.',
        '', '', '', '', ''
      ].map(q).join(',');
      const rows = sorted.map(x => {
        const diag = diagnoseForAI(x);
        return [x.status, diag.code, x.title, x.artist, x.year, x.cat, x.reason, diag.file, diag.fix, x.ytId || '', x.ytDur || 0, x.lrcType || 'none', x.lrcDur || 0, x.delta ?? ''].map(q).join(',');
      });
      return [head.join(','), summaryRow, ...rows].join('\r\n');
    }

    const CHART_REGIONS = [
      { code: 'us', cat: 'English', label: 'US' },
      { code: 'jp', cat: 'Anime/J-Pop', label: 'Japan' },
      { code: 'kr', cat: 'K-Pop', label: 'Korea' },
      { code: 'sg', cat: 'English', label: 'SG' }
    ];
    let chartIdx = 0, searchIdx = Math.floor(Math.random() * 40);
    /* when the charts run out, more songs come from iTunes search with these words, so a big scan gets enough new songs */
    const SEARCH_TERMS = {
      English: ['love', 'night', 'heart', 'summer', 'dance', 'forever', 'dream', 'fire', 'home', 'stars', 'rain', 'blue', 'crazy', 'tonight', 'remember', 'girl', 'baby', 'world', 'light', 'time'],
      'K-Pop': ['kpop', 'BTS', 'BLACKPINK', 'IU', 'TWICE', 'SEVENTEEN', 'NewJeans', 'aespa', 'Stray Kids', 'IVE', 'LE SSERAFIM', 'BIGBANG', 'Red Velvet', 'EXO', 'ITZY', 'NCT', 'TXT', 'MAMAMOO', 'ENHYPEN', 'Taeyeon'],
      'Anime/J-Pop': ['anime opening', 'YOASOBI', 'LiSA', 'Aimer', 'King Gnu', 'Kenshi Yonezu', 'Official HIGE DANdism', 'Ado', 'RADWIMPS', 'Eve', 'Vaundy', 'Mrs. GREEN APPLE', 'Yorushika', 'ZUTOMAYO', 'Fujii Kaze', 'Hoshino Gen', 'back number', 'Spitz', 'Uverworld', 'Kana-Boon']
    };
    const SEARCH_CC = { English: 'us', 'K-Pop': 'us', 'Anime/J-Pop': 'jp' }; // the Korean store gives no search results, so K-Pop is searched in the US store

    function songCategory(title, artist) {
      if (/[\uac00-\ud7af]/.test(title + artist)) return 'K-Pop';
      if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(title + artist)) return 'Anime/J-Pop';
      return 'English';
    }

    async function loadNewSongs(targetAdd = 30) {
      if (STATE.loadingNew) return 0;
      STATE.loadingNew = true;
      const want = Math.max(10, Math.min(200, Number(targetAdd) || 30));
      STATE.newMsg = `Fetching up to ${want} fresh chart songs (deduplicating)…`;
      rerender();
      const existing = new Set(allSongs().map(catalogKey));
      const yf = Number(STATE.yearFrom) || 0, yt = Number(STATE.yearTo) || 0, mn = yf && yt ? Math.min(yf, yt) : yf, mx = yf && yt ? Math.max(yf, yt) : yt;
      const fits = (cat, yr) => (STATE.cat === 'All' || !STATE.cat || cat === STATE.cat) && (!mn || yr >= mn) && (!mx || yr <= mx); // only songs the current filters will show
      let added = [];
      for (let tries = 0; tries < CHART_REGIONS.length && added.length < want; tries++) {
        const reg = CHART_REGIONS[chartIdx % CHART_REGIONS.length];
        chartIdx++;
        if (!fits(reg.cat, mn || mx || 2025) && STATE.cat !== 'All') continue;
        try {
          const r = await fetch(`https://itunes.apple.com/${reg.code}/rss/topsongs/limit=100/json`, { signal: AbortSignal.timeout(8000) });
          const j = r.ok ? await r.json() : null;
          const entries = [].concat(j?.feed?.entry || []), idOf = e => e?.id?.attributes?.['im:id'];
          const durs = new Map();
          try {
            const lr = await fetch('https://itunes.apple.com/lookup?' + new URLSearchParams({ id: entries.map(idOf).filter(Boolean).join(','), country: reg.code }), { signal: AbortSignal.timeout(8000), credentials: 'omit' });
            for (const x of lr.ok ? (await lr.json()).results || [] : []) durs.set(String(x.trackId), Math.round((x.trackTimeMillis || 0) / 1000));
          } catch { /* the scan looks the length up itself */ }
          for (const e of entries) {
            const title = String(e?.['im:name']?.label || '').trim();
            const artist = String(e?.['im:artist']?.label || '').trim();
            if (!title || !artist || /instrumental|karaoke|orgel|music box|オルゴール|カラオケ/i.test(title)) continue;
            const key = catalogKey({title, artist});
            if (existing.has(key)) continue;
            existing.add(key);
            const yr = Number(String(e?.['im:releaseDate']?.label || '').slice(0, 4)) || 2025;
            if (!fits(reg.cat, yr)) continue;
            added.push({ id: slug + '-ext-' + Date.now() + '-' + added.length, title, artist, year: yr, cat: reg.cat, store:reg.code, dur: durs.get(String(idOf(e))) || 0 });
            if (added.length >= want) break;
          }
        } catch {}
      }
      const cats = STATE.cat && STATE.cat !== 'All' && SEARCH_TERMS[STATE.cat] ? [STATE.cat] : Object.keys(SEARCH_TERMS);
      for (let tries = 0; tries < 24 && added.length < want; tries++) {
        const cat = cats[searchIdx % cats.length], list = SEARCH_TERMS[cat], term = list[Math.floor(searchIdx / cats.length) % list.length]; searchIdx++;
        STATE.newMsg = `Charts done. Searching more ${cat} songs (${added.length}/${want})…`; rerender();
        try {
          const r = await fetch('https://itunes.apple.com/search?' + new URLSearchParams({ term, entity: 'song', limit: '80', country: SEARCH_CC[cat] }), { signal: AbortSignal.timeout(9000), credentials: 'omit' });
          for (const x of r.ok ? (await r.json()).results || [] : []) {
            const title = String(x.trackName || '').trim(), artist = String(x.artistName || '').trim(), yr = Number(String(x.releaseDate || '').slice(0, 4)) || 0;
            if (!title || !artist || /instrumental|karaoke|orgel|music box|remix|sped up|slowed|inst\.|オルゴール|カラオケ/i.test(title) || !fits(cat, yr || 2025)) continue;
            const key = catalogKey({ title, artist }); if (existing.has(key)) continue; existing.add(key);
            added.push({ id: slug + '-ext-' + Date.now() + '-' + added.length, title, artist, year: yr || 2025, cat, store: SEARCH_CC[cat], dur: Math.round((x.trackTimeMillis || 0) / 1000) });
            if (added.length >= want) break;
          }
        } catch {}
      }
      added = addToCatalog(added);
      if (added.length) {
        STATE.newMsg = `Added ${added.length} brand-new songs (0 duplicates).`;
      } else {
        STATE.newMsg = 'No new unique chart songs available right now.';
      }
      STATE.loadingNew = false;
      rerender();
      return added.length;
    }

    async function searchTopicSongs(query) {
      const term = String(query || '').trim();
      if (!term || STATE.loadingNew) return 0;
      STATE.loadingNew = true;
      STATE.newMsg = `Searching ${rhythm ? 'Apple Music & AnimeThemes' : 'iTunes & YouTube'} for "${term}"…`;
      rerender();
      const existing = new Set(allSongs().map(catalogKey));
      let added = [];
      if (rhythm) {
        try {
          const tracks = await window.rhythmAnalytics.findTracks(term);
          added = tracks.slice(0, 20).map((track, i) => ({
            id: slug + '-srch-' + Date.now() + '-' + i, title: track.title, artist: track.artist,
            year: track.year || 0, cat: track.full ? 'Anime/J-Pop' : songCategory(track.title, track.artist),
            tag: term, rhythmQuery: track.full ? term : ''
          }));
        } catch (error) {
          STATE.newMsg = error.message;
          STATE.loadingNew = false;
          rerender();
          return 0;
        }
      } else {
        const proxy = typeof mgProxy === 'function' ? mgProxy() : 'https://lockinlah-manga.qiqi-kjqkjq.workers.dev';
        const [itRes, ytRes] = await Promise.allSettled([
          fetch(`https://itunes.apple.com/search?media=music&limit=20&term=${encodeURIComponent(term)}`, { signal: AbortSignal.timeout(7500) }).then(r => r.ok ? r.json() : null),
          fetch(`${proxy}/?yt=${encodeURIComponent(term + ' song OST')}`, { signal: AbortSignal.timeout(8000) }).then(r => r.ok ? r.json() : null)
        ]);
        const ytArr = ytRes.status === 'fulfilled' && Array.isArray(ytRes.value) ? ytRes.value : [];
        for (const v of ytArr) {
          if (!/^[\w-]{11}$/.test(v?.id) || !v.title) continue;
          if (/\b(?:1\s*hour|10\s*hours?|24\s*hours?|reaction|tutorial|lesson|shorts?|podcast|loop|all\s+exploration|full\s+ost|gameplay)\b/i.test(v.title)) continue;
          const d = parseLen(v.len);
          if (d && (d < 55 || d > 660)) continue;
          const title = String(v.title).trim();
          const artist = String(v.ch || term).replace(/\s*-\s*Topic$/i, '').trim() || term;
          const key = catalogKey({title, artist});
          if (existing.has(key)) continue;
          existing.add(key);
          added.push({ id: slug + '-srch-' + Date.now() + '-' + added.length, title, artist, year: new Date().getFullYear(), cat: songCategory(title, artist), tag: term });
          if (added.length >= 12) break;
        }
        const itArr = itRes.status === 'fulfilled' && Array.isArray(itRes.value?.results) ? itRes.value.results : [];
        const qNorm = norm(term);
        for (const e of itArr) {
          const title = String(e.trackName || '').trim();
          const artist = String(e.artistName || '').trim();
          if (!title || !artist) continue;
          if (!norm(title + ' ' + artist + ' ' + (e.collectionName || '')).includes(qNorm)) continue;
          const key = catalogKey({title, artist});
          if (existing.has(key)) continue;
          existing.add(key);
          const yr = Number(String(e.releaseDate || '').slice(0, 4)) || new Date().getFullYear();
          added.push({ id: slug + '-srch-' + Date.now() + '-' + added.length, title, artist, year: yr, cat: songCategory(title, artist), tag: term, dur: Math.round((e.trackTimeMillis || 0) / 1000) });
          if (added.length >= 20) break;
        }
      }
      added = addToCatalog(added);
      if (added.length) {
        STATE.q = term;
        STATE.cat = 'All';
        STATE.statusFlt = 'pending';
        STATE.listShown = Math.min(20, added.length);
        STATE.newMsg = `Added ${added.length} song${added.length === 1 ? '' : 's'} for "${term}" — click ▶ Scan to test!`;
      } else {
        STATE.q = term;
        STATE.newMsg = `No new songs found for "${term}" (showing any existing matches).`;
      }
      STATE.loadingNew = false;
      rerender();
      return added.length;
    }

    function mount(el) {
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

      const years = Array.from(new Set(list.map(s => s.year).filter(Boolean))).sort((a, b) => b - a);
      const yFrom = Number(STATE.yearFrom) || 0;
      const yTo = Number(STATE.yearTo) || 0;
      const yMin = yFrom && yTo ? Math.min(yFrom, yTo) : yFrom;
      const yMax = yFrom && yTo ? Math.max(yFrom, yTo) : yTo;
      const isAllYears = !yFrom && !yTo;
      const exactYear = yFrom && yTo && yFrom === yTo ? yFrom : 0;
      const yearLabel = isAllYears ? 'All Years' : (exactYear ? String(exactYear) : (yMin && yMax ? `${yMin}–${yMax}` : yMin ? `${yMin}+` : `≤${yMax}`));

      const filteredAll = list.filter(s => {
        if (STATE.cat !== 'All' && s.cat !== STATE.cat) return false;
        if (yMin && s.year < yMin) return false;
        if (yMax && s.year > yMax) return false;
        const r = CACHE[s.id];
        if (STATE.statusFlt === 'pending' && settled(r) && !STATE.recentScan.has(s.id)) return false;
        if (STATE.statusFlt === 'ready' && r?.status !== 'ready') return false;
        if (STATE.statusFlt === 'warn' && r?.status !== 'warn') return false;
        if (STATE.statusFlt === 'fail' && r?.status !== 'fail') return false;
        if (STATE.statusFlt === 'nolyrics' && r?.status !== 'nolyrics') return false;
        if (STATE.statusFlt === 'unchecked' && r) return false;
        if (STATE.q) {
          const q = STATE.q.toLowerCase();
          if (!s.title.toLowerCase().includes(q) && !s.artist.toLowerCase().includes(q) && !String(s.tag || '').toLowerCase().includes(q)) return false;
        }
        return true;
      });
      const isPending = s => !settled(CACHE[s.id]);
      const pendingAll = filteredAll.filter(isPending);
      const skippedReady = filteredAll.length - pendingAll.length;
      const displayOrder = STATE.statusFlt === 'pending' && STATE.recentScan.size ?
        [...filteredAll].sort((a, b) => Number(STATE.recentScan.has(b.id)) - Number(STATE.recentScan.has(a.id))) : filteredAll;
      const filtered = STATE.limit > 0 ? displayOrder.slice(0, STATE.limit) : displayOrder;
      const scanTarget = STATE.limit > 0 ? STATE.limit : pendingAll.length;
      const needMore = Math.max(0, scanTarget - pendingAll.length);
      const visible = filtered.slice(0, Math.max(5, STATE.listShown));
      const remaining = Math.max(0, filtered.length - visible.length);

      const badge = r => !r
        ? '<span class="tag" style="font-size:11px;color:var(--mut)">Not checked</span>'
        : r.status === 'ready'
          ? '<span class="tag" style="font-size:11px;background:var(--okz);color:var(--ok)">✓ Ready</span>'
          : r.status === 'warn'
            ? '<span class="tag" style="font-size:11px;border-color:#fbbf24;color:#fbbf24">⚠ Partial</span>'
            : r.status === 'nolyrics'
            ? '<span class="tag" style="font-size:11px;color:var(--mut)">No lyrics</span>'
            : '<span class="tag" style="font-size:11px;border-color:#ef4444;color:#f87171">✕ Issue</span>';

      const reports = issueReports();
      const subTabs = `<div class="ka-toolbar">
        <div class="project-strip analytics-nav" role="tablist" aria-label="Music scanner views">
          <button type="button" class="chip${STATE.view === 'scanner' ? ' on' : ''}" role="tab" aria-selected="${STATE.view === 'scanner'}" data-ka-view="scanner">Live <span class="project-count">${list.length}</span></button>
          <button type="button" class="chip${STATE.view === 'history' ? ' on' : ''}" role="tab" aria-selected="${STATE.view === 'history'}" data-ka-view="history">Saved Scans <span class="project-count">${reports.length}</span></button>
        </div>
        ${STATE.view === 'scanner' ? `<div class="ka-scan-actions">
          <label class="ka-scan-count">
            Songs to scan
            <input id="ka-custom-limit" type="number" min="1" max="500" inputmode="numeric" value="${STATE.limit > 0 ? STATE.limit : ''}" placeholder="All">
          </label>
          ${STATE.scanning
            ? `<button type="button" class="btn alt ka-control" id="ka-stop">⏹ Stop (${STATE.doneCount}/${STATE.totalCount})</button>`
            : `<button type="button" class="btn ka-control" id="ka-scan-flt"${scanTarget > 0 ? '' : ' disabled'}>▶ Scan (${scanTarget})</button>
               <details class="xio"><summary class="chip ka-control ka-menu-trigger" title="Scan actions" aria-label="Scan actions">⋯</summary><div class="pf-menu" role="menu">
                 <button role="menuitem" id="ka-load-more"${STATE.loadingNew ? ' disabled' : ''}>${STATE.loadingNew ? 'Loading…' : '+ Load New Songs'}</button>
                 <button role="menuitem" id="ka-scan-force"${filtered.length ? '' : ' disabled'}>Re-scan All (${filtered.length})</button>
                 <button role="menuitem" id="ka-dl-csv"${checked ? '' : ' disabled'}>Export All as CSV</button>
               </div></details>`}
        </div>` : ''}
      </div>`;

      if (STATE.view === 'history') {
        el.innerHTML = `<div style="display:grid;gap:14px">
          ${subTabs}
          <div class="card" style="padding:14px;display:grid;gap:10px">
            <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <div>
                <h3 style="margin:0 0 2px">Saved Scan Reports (${reports.length})</h3>
                <p class="mut" style="margin:0;font-size:12.5px">Each unresolved song appears once, using its latest check.</p>
              </div>
              ${reports.length ? `<button type="button" class="btn alt" id="ka-clear-scans" style="min-height:32px;padding:4px 10px;font-size:12px">Clear All</button>` : ''}
            </div>
            ${reports.length ? reports.map(sc => {
              const dt = new Date(sc.at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
              return `<div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--bg);display:grid;gap:8px">
                <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                  <div>
                    <b style="font-size:14px">${esc(sc.label)}</b>
                    <div class="mut" style="font-size:12px;margin-top:2px">${esc(dt)} · <span class="ka-tone-warn" style="color:#fbbf24">⚠ ${sc.warn} Partial</span> · <span class="ka-tone-bad" style="color:#f87171">✕ ${sc.fail} Issues</span></div>
                  </div>
                  <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
                    ${(sc.fail + sc.warn) > 0
                      ? `<button type="button" class="btn alt" data-ka-sc-verify="${sc.id}" style="min-height:30px;padding:3px 10px;font-size:12px"${STATE.verifyingId || STATE.scanning ? ' disabled' : ''}>${STATE.verifyingId === sc.id ? `⚡ Checking ${STATE.verifyDone}/${STATE.verifyTotal}…` : `⚡ Verify Fixes (${sc.fail + sc.warn})`}</button>`
                      : `<span class="tag" style="font-size:11px;background:var(--okz);color:var(--ok)">✓ All Fixed</span>`}
                    <button type="button" class="btn" data-ka-sc-csv="${sc.id}" style="min-height:30px;padding:3px 10px;font-size:12px">Export CSV</button>
                    <button type="button" class="chip" data-ka-sc-del="${sc.id}" style="min-height:30px;padding:3px 9px;font-size:12px" title="Delete scan">✕</button>
                  </div>
                </div>
                ${sc.fail || sc.warn ? `<details data-ka-sc-det="${sc.id}"${STATE.openScans.has(sc.id) ? ' open' : ''}><summary class="mut" style="font-size:12px;cursor:pointer">View ${sc.fail + sc.warn} issue / partial song${sc.fail + sc.warn === 1 ? '' : 's'}</summary>
                  <div style="display:grid;gap:4px;margin-top:6px;max-height:220px;overflow-y:auto">
                    ${sc.items.map(x => `<div style="font-size:12px;padding:5px 8px;border-radius:8px;background:var(--card);border:1px solid var(--line)"><b>${esc(x.title)}</b> <span class="mut">(${esc(x.artist)}, ${x.year || 'year unknown'})</span> — <span style="color:${x.status === 'fail' ? '#f87171' : '#fbbf24'}">${esc(x.reason)}</span></div>`).join('')}
                  </div>
                </details>` : ''}
              </div>`;
            }).join('') : '<p class="mut" style="margin:6px 0">No partial songs or issues to review.</p>'}
          </div>
        </div>`;

        el.querySelectorAll('[data-ka-view]').forEach(b => b.addEventListener('click', () => { STATE.view = b.dataset.kaView; rerender(); }));
        el.querySelector('#ka-clear-scans')?.addEventListener('click', () => { window.showModal('Clear all scan reports?', 'The saved reports are deleted. Your songs stay.', 'Clear', () => { SCANS = []; saveScans(); rerender(); }, true); });
        el.querySelectorAll('[data-ka-sc-verify]').forEach(b => b.addEventListener('click', () => verifyScanFixes(b.dataset.kaScVerify)));
        el.querySelectorAll('[data-ka-sc-csv]').forEach(b => b.addEventListener('click', () => {
          const sc = issueReports().find(x => x.id === b.dataset.kaScCsv);
          if (sc) downloadFile(`${slug}-${sc.id}.csv`, scanToCSV(sc.items), 'text/csv;charset=utf-8');
        }));
        el.querySelectorAll('[data-ka-sc-det]').forEach(d => d.addEventListener('toggle', () => {
          if (d.open) STATE.openScans.add(d.dataset.kaScDet);
          else STATE.openScans.delete(d.dataset.kaScDet);
        }));
        el.querySelectorAll('[data-ka-sc-del]').forEach(b => b.addEventListener('click', () => {
          SCANS = SCANS.filter(x => x.id !== b.dataset.kaScDel); saveScans(); rerender();
        }));
        return;
      }

      el.innerHTML = `<div style="display:grid;gap:12px">
        ${subTabs}
        ${STATE.newMsg ? `<p class="mut" style="margin:0;font-size:12.5px;color:var(--co)">${esc(STATE.newMsg)}</p>` : ''}

        <div class="ka-nums" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:8px">
          <div class="card" style="padding:9px 11px"><div class="mut" style="font-size:11px">Checked</div><b style="font-size:17px">${checked}/${list.length}</b></div>
          <div class="card" style="padding:9px 11px;border-color:color-mix(in srgb,#22c55e 40%,var(--line))"><div class="mut" style="font-size:11px">✓ Ready</div><b class="ka-tone-ok" style="font-size:17px;color:#4ade80">${counts.ready}</b></div>
          <div class="card" style="padding:9px 11px;border-color:color-mix(in srgb,#fbbf24 40%,var(--line))"><div class="mut" style="font-size:11px">⚠ Partial</div><b class="ka-tone-warn" style="font-size:17px;color:#fbbf24">${counts.warn}</b></div>
          <div class="card" style="padding:9px 11px;border-color:color-mix(in srgb,#ef4444 40%,var(--line))"><div class="mut" style="font-size:11px">✕ Issues</div><b class="ka-tone-bad" style="font-size:17px;color:#f87171">${counts.fail}</b></div>
          <div class="card" style="padding:9px 11px"><div class="mut" style="font-size:11px">Playable</div><b style="font-size:17px">${checked ? passRate + '%' : '—'}</b></div>
        </div>

        <div class="card ka-filters">
          <form id="ka-topic-form" class="ka-search-row">
            <input id="ka-q" class="ka-control" name="topic" type="search" value="${esc(STATE.q)}" aria-label="Filter songs or search online" placeholder="Filter songs or search online…">
            <button type="submit" class="btn alt ka-control"${STATE.loadingNew ? ' disabled' : ''}>${STATE.loadingNew ? 'Searching…' : 'Find online'}</button>
          </form>
          <div class="ka-toolbar">
            <div class="ka-filter-options" role="group" aria-label="Scan status">${[['pending', 'Pending'], ['all', 'All'], ['ready', '✓ Ready'], ['warn', '⚠ Partial'], ['fail', '✕ Issues'], ...(rhythm ? [] : [['nolyrics', 'No lyrics']]), ['unchecked', 'Unchecked']].map(([k, l]) => `<button type="button" class="chip ka-control${STATE.statusFlt === k ? ' on' : ''}" aria-pressed="${STATE.statusFlt === k}" data-ka-st="${k}">${l}</button>`).join('')}</div>
            <div class="ka-filter-options">
              <select id="ka-cat-sel" class="ka-control" aria-label="Genre">${['All', 'Anime/J-Pop', 'English', 'K-Pop'].map(c => `<option value="${c}"${STATE.cat === c ? ' selected' : ''}>${c === 'All' ? 'All genres' : c}</option>`).join('')}</select>
              <button type="button" class="chip ka-control${STATE.moreOpen || !isAllYears ? ' on' : ''}" id="ka-more-toggle" aria-expanded="${STATE.moreOpen}">${!isAllYears ? esc(yearLabel) : 'More filters'} ${STATE.moreOpen ? '▴' : '▾'}</button>
            </div>
          </div>
          ${STATE.moreOpen ? `<div style="display:grid;gap:10px;padding-top:10px;border-top:1px solid var(--line)">
            <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
                <span class="mut" style="font-size:12px;font-weight:600;white-space:nowrap">Year</span>
                <input id="ka-yfrom" type="number" min="1960" max="2026" inputmode="numeric" value="${esc(STATE.yearFrom)}" placeholder="From" aria-label="Start year" style="width:82px;min-height:32px;padding:4px 8px;border-radius:9px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font-size:12.5px">
                <span class="mut" style="font-size:12px">–</span>
                <input id="ka-yto" type="number" min="1960" max="2026" inputmode="numeric" value="${esc(STATE.yearTo)}" placeholder="To" aria-label="End year" style="width:82px;min-height:32px;padding:4px 8px;border-radius:9px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font-size:12.5px">
                ${!isAllYears ? `<button type="button" class="chip" id="ka-year-clear" style="min-height:26px;padding:1px 8px;font-size:11.5px">Reset</button>` : ''}
              </div>
              <span class="mut" id="ka-cnt-hint" style="font-size:11.5px">${needMore > 0 ? `${pendingAll.length} pending · +${needMore} auto-fetched${skippedReady ? ` · ${skippedReady} ready skipped` : ''}` : `${Math.min(scanTarget, pendingAll.length)} to check${skippedReady ? ` · ${skippedReady} ready skipped` : ''}`}</span>
            </div>
            <form id="ka-custom-form" class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
              <span class="mut" style="font-size:12px;font-weight:600;white-space:nowrap">Test song</span>
              <input name="title" placeholder="Song title…" required style="flex:1 1 150px;min-height:32px;padding:4px 10px;border-radius:9px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font-size:12.5px">
              <input name="artist" placeholder="Artist (optional)…" style="flex:1 1 130px;min-height:32px;padding:4px 10px;border-radius:9px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font-size:12.5px">
              <button type="submit" class="btn alt" style="min-height:32px;padding:4px 12px;font-size:12px"${STATE.customBusy ? ' disabled' : ''}>${STATE.customBusy ? 'Testing…' : 'Test'}</button>
            </form>
            ${STATE.customRes ? `<div style="padding:9px 11px;border-radius:10px;background:var(--bg);border:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
              <div><b>${esc(STATE.customRes.title)}</b> <span class="mut">${esc(STATE.customRes.artist)}</span><div class="mut" style="font-size:12px;margin-top:2px">${esc(STATE.customRes.res.reason)}</div></div>
              <div class="row" style="gap:6px;align-items:center">${badge(STATE.customRes.res)}${!rhythm || STATE.customRes.res.track ? `<button type="button" class="btn ka-control" id="ka-play-custom">${rhythm ? 'Play Rhythm' : 'Sing'}</button>` : ''}</div>
            </div>` : ''}
          </div>` : ''}
        </div>

        <div style="display:grid;gap:7px">
          ${visible.map(s => {
            const r = CACHE[s.id];
            return `<div class="card" style="padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
              <div style="min-width:0;flex:1 1 200px">
                <div style="font-size:13.5px;font-weight:700">${esc(s.title)} <span class="mut" style="font-weight:400;font-size:12px">· ${esc(s.artist)}${s.year ? ` (${s.year})` : ''}</span></div>
                <div class="mut" style="font-size:11.5px;margin-top:2px">${esc(s.cat)}${r ? ' · ' + esc(r.reason) : ''}</div>
              </div>
              <div class="row" style="gap:6px;align-items:center;flex-wrap:nowrap">
                ${badge(r)}
                ${rhythm && r?.track ? `<button type="button" class="chip ka-control" data-ka-play="${esc(s.id)}">Play Rhythm</button>` : ''}
              </div>
            </div>`;
          }).join('') || '<p class="mut" style="text-align:center;padding:16px">No songs match this filter.</p>'}
          ${filtered.length > 5 ? `<div class="row" style="justify-content:center;gap:8px;margin-top:4px;flex-wrap:wrap">
            ${remaining > 0 ? `<button type="button" class="chip" id="ka-show-more" style="min-height:32px;padding:4px 14px;font-size:12.5px">Show more (${remaining} hidden)</button>
            <button type="button" class="chip" id="ka-show-all" style="min-height:32px;padding:4px 14px;font-size:12.5px">Show all (${filtered.length})</button>` : ''}
            ${STATE.listShown > 5 ? `<button type="button" class="chip" id="ka-show-less" style="min-height:32px;padding:4px 14px;font-size:12.5px">Show less</button>` : ''}
          </div>` : ''}
        </div>
      </div>`;

      el.querySelectorAll('[data-ka-view]').forEach(b => b.addEventListener('click', () => { STATE.view = b.dataset.kaView; rerender(); }));
      const getFilteredAll = () => {
        const yf = Number(STATE.yearFrom) || 0, yt = Number(STATE.yearTo) || 0;
        const mn = yf && yt ? Math.min(yf, yt) : yf, mx = yf && yt ? Math.max(yf, yt) : yt;
        return allSongs().filter(s => {
          if (STATE.cat !== 'All' && s.cat !== STATE.cat) return false;
          if (mn && s.year < mn) return false;
          if (mx && s.year > mx) return false;
          const r = CACHE[s.id];
          if (STATE.statusFlt === 'pending' && settled(r) && !STATE.recentScan.has(s.id)) return false;
          if (STATE.statusFlt === 'ready' && r?.status !== 'ready') return false;
          if (STATE.statusFlt === 'warn' && r?.status !== 'warn') return false;
          if (STATE.statusFlt === 'fail' && r?.status !== 'fail') return false;
          if (STATE.statusFlt === 'nolyrics' && r?.status !== 'nolyrics') return false;
        if (STATE.statusFlt === 'unchecked' && r) return false;
          if (STATE.q) {
            const q = STATE.q.toLowerCase();
            if (!s.title.toLowerCase().includes(q) && !s.artist.toLowerCase().includes(q) && !String(s.tag || '').toLowerCase().includes(q)) return false;
          }
          return true;
        });
      };
      // Smart scan order: still-unfixed (fail/warn) first, then unchecked; skip already-Ready songs.
      const getSmartPool = curAll => {
        const unfixed = curAll.filter(s => CACHE[s.id] && !settled(CACHE[s.id]));
        const unch = curAll.filter(s => !CACHE[s.id]);
        // A limited retry must not keep scanning the same unavailable entries.
        return rhythm ? [...unch,...unfixed.sort((a,b)=>(CACHE[a.id].at||0)-(CACHE[b.id].at||0))] : [...unfixed,...unch];
      };
      const updateScanBadge = () => {
        const curAll = getFilteredAll();
        const pend = getSmartPool(curAll);
        const skipped = curAll.length - pend.length;
        const tgt = STATE.limit > 0 ? STATE.limit : pend.length;
        const btn = el.querySelector('#ka-scan-flt');
        if (btn) {
          btn.textContent = `▶ Scan (${tgt})`;
          btn.disabled = tgt <= 0;
        }
        const hint = el.querySelector('#ka-cnt-hint');
        if (hint) {
          const need = Math.max(0, tgt - pend.length);
          const skipTxt = skipped ? ` · ${skipped} ready skipped` : '';
          hint.textContent = need > 0 ? `${pend.length} pending · +${need} auto-fetched${skipTxt}` : `${Math.min(tgt, pend.length)} to check${skipTxt}`;
        }
      };
      el.querySelector('#ka-scan-flt')?.addEventListener('click', async () => {
        let curAll = getFilteredAll();
        let pend = getSmartPool(curAll);
        const need = STATE.limit > 0 ? Math.max(0, STATE.limit - pend.length) : 0;
        if (need > 0) {
          await loadNewSongs(need);
          curAll = getFilteredAll();
          pend = getSmartPool(curAll);
        }
        const pool = STATE.limit > 0 ? pend.slice(0, STATE.limit) : pend;
        if (!pool.length) {
          STATE.notice = 'All matching songs are already ✓ Ready! Use ⋯ → Re-scan All to force re-check.';
          rerender();
          return;
        }
        const yf = Number(STATE.yearFrom) || 0, yt = Number(STATE.yearTo) || 0;
        const mn = yf && yt ? Math.min(yf, yt) : yf, mx = yf && yt ? Math.max(yf, yt) : yt;
        const yLbl = !yf && !yt ? 'All Years' : (yf && yt && yf === yt ? String(yf) : (mn && mx ? `${mn}–${mx}` : mn ? `${mn}+` : `≤${mx}`));
        scanList(pool, `${STATE.cat} · ${yLbl} (${pool.length})`);
      });
      el.querySelector('#ka-scan-force')?.addEventListener('click', () => {
        const curAll = getFilteredAll();
        const pool = STATE.limit > 0 ? curAll.slice(0, STATE.limit) : curAll;
        if (!pool.length) return;
        const yf = Number(STATE.yearFrom) || 0, yt = Number(STATE.yearTo) || 0;
        const mn = yf && yt ? Math.min(yf, yt) : yf, mx = yf && yt ? Math.max(yf, yt) : yt;
        const yLbl = !yf && !yt ? 'All Years' : (yf && yt && yf === yt ? String(yf) : (mn && mx ? `${mn}–${mx}` : mn ? `${mn}+` : `≤${mx}`));
        scanList(pool, `Force Re-scan · ${STATE.cat} · ${yLbl} (${pool.length})`);
      });
      el.querySelector('#ka-load-more')?.addEventListener('click', () => loadNewSongs(30));
      el.querySelector('#ka-dl-csv')?.addEventListener('click', () => {
        const items = list.filter(s => CACHE[s.id]).map(s => ({ ...s, ...CACHE[s.id] }));
        downloadFile(`${slug}-all-${new Date().toISOString().slice(0, 10)}.csv`, scanToCSV(items), 'text/csv;charset=utf-8');
      });
      el.querySelector('#ka-stop')?.addEventListener('click', () => { STATE.abort = true; });
      el.querySelector('#ka-year-clear')?.addEventListener('click', () => { STATE.yearFrom = ''; STATE.yearTo = ''; STATE.listShown = 5; rerender(); });
      const applyYearInput = (id, key) => {
        const inp = el.querySelector('#' + id);
        if (!inp) return;
        inp.addEventListener('input', () => {
          const raw = inp.value.trim();
          STATE[key] = raw.length === 4 ? String(Math.max(1960, Math.min(2026, Number(raw) || 2020))) : (raw ? raw : '');
          updateScanBadge();
        });
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { STATE.listShown = 5; rerender(); } });
      };
      applyYearInput('ka-yfrom', 'yearFrom');
      applyYearInput('ka-yto', 'yearTo');
      el.querySelector('#ka-custom-limit')?.addEventListener('input', e => {
        const raw = e.target.value.trim();
        const n = Math.floor(Number(raw));
        STATE.limit = raw && n > 0 ? Math.min(500, n) : 0;
        updateScanBadge();
      });
      el.querySelector('#ka-custom-limit')?.addEventListener('keydown', e => { if (e.key === 'Enter') { STATE.listShown = 5; rerender(); } });
      el.querySelector('#ka-cat-sel')?.addEventListener('change', e => { STATE.cat = e.target.value; STATE.listShown = 5; rerender(); });
      el.querySelector('#ka-more-toggle')?.addEventListener('click', () => {
        STATE.moreOpen = !STATE.moreOpen; rerender();
        el.querySelector('#ka-more-toggle')?.focus({preventScroll: true});
      });
      el.querySelectorAll('[data-ka-st]').forEach(b => b.addEventListener('click', () => {
        STATE.statusFlt = b.dataset.kaSt; STATE.listShown = 5; rerender();
        el.querySelector('[data-ka-st][aria-pressed="true"]')?.focus({preventScroll: true});
      }));
      el.querySelector('#ka-show-more')?.addEventListener('click', () => { STATE.listShown += 10; rerender(); });
      el.querySelector('#ka-show-all')?.addEventListener('click', () => { STATE.listShown = filtered.length; rerender(); });
      el.querySelector('#ka-show-less')?.addEventListener('click', () => { STATE.listShown = 5; rerender(); });
      el.querySelector('#ka-q')?.addEventListener('input', e => {
        const {value, selectionStart, selectionEnd} = e.target;
        STATE.q = value; rerender();
        const input = el.querySelector('#ka-q');
        input?.focus({preventScroll: true});
        input?.setSelectionRange(selectionStart, selectionEnd);
      });

      el.querySelector('#ka-topic-form')?.addEventListener('submit', e => {
        e.preventDefault();
        const val = (el.querySelector('#ka-q')?.value || '').trim();
        if (val) void searchTopicSongs(val);
      });
      el.querySelector('#ka-custom-form')?.addEventListener('submit', async e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const title = String(fd.get('title') || '').trim(), artist = String(fd.get('artist') || '').trim();
        if (!title) return;
        STATE.customBusy = true; rerender();
        const res = await checkSong({ id: 'custom', title, artist, year: 2026, cat: 'Custom' });
        STATE.customRes = { title, artist, res };
        STATE.customBusy = false; rerender();
      });

      const launchSong = (title, artist, res) => {
        if (rhythm) {
          if (res?.track) void window.rhythmAnalytics.play(res.track);
          return;
        }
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

      el.querySelector('#ka-play-custom')?.addEventListener('click', () => {
        if (STATE.customRes) launchSong(STATE.customRes.title, STATE.customRes.artist, STATE.customRes.res);
      });
      el.querySelectorAll('[data-ka-probe]').forEach(b => b.addEventListener('click', async () => {
        const s = list.find(x => x.id === b.dataset.kaProbe);
        if (!s) return;
        b.disabled = true; b.textContent = '…';
        const result=await checkSong(s);
        if(result.transient)STATE.newMsg=result.reason;
        else CACHE[s.id]=result;
        saveCache(); rerender();
      }));
      el.querySelectorAll('[data-ka-play]').forEach(b => b.addEventListener('click', () => {
        const s = list.find(x => x.id === b.dataset.kaPlay);
        if (s) launchSong(s.title, s.artist, CACHE[s.id]);
      }));
    }
    return mount;
  }

  window.ksingAnalyzerMount = createMusicScanner(false);
  const mountRhythm = createMusicScanner(true);
  /* Analytics: grouped tabs, each with its own small list. The line under the title says what the open part is for. */
  let ANA_TAB = 'ksing';
  const ANA = [
    ['Music & videos', [['ksing', 'K Sing', 'Finds songs that do not play or have no lyrics.'], ['rhythm', 'Rhythm', 'Finds rhythm songs that do not play.'], ['video', 'Videos', 'Finds anime and videos that do not play.'], ['sites', 'Anime sites', 'Finds anime sites that work and keeps the good ones.'], ['ggg', 'GGG', 'Finds and saves sites, then checks if they work.']]],
    ['AI', [['ai', 'AI', '']]],
    ['Ideas & safety', [['ideas', 'Ideas & safety', '']]],
    ['Storage & health', [['storage', 'Storage', 'Shows what takes up space and helps you clear it.'], ['health', 'Site health', 'Shows errors on the site and how to fix them.']]]
  ];
  const ANA_OWNER = ['health', 'ideas'], anaLast = {};
  window.analyticsPage = function analyticsPage() {
    if (typeof setAppView === 'function') setAppView('analytics'); else if (typeof window.VIEW !== 'undefined') window.VIEW = 'analytics';
    const root = document.getElementById('app');
    if (!root) return;
    const media = window.initMediaAnalytics?.();
    media?.watch(() => analyticsPage());
    const showMedia = media?.allowed(), canFind = !!window.initMediaAnalytics?.(true)?.allowed();
    const isSuper = typeof accountRole === 'function' && accountRole() === 'superadmin';
    if (ANA_TAB === 'ggg' && !showMedia || ANA_TAB === 'sites' && !canFind || ANA_OWNER.includes(ANA_TAB) && !isSuper) ANA_TAB = 'ksing';
    const groups = ANA.map(([name, list]) => [name, list.filter(([id]) => id === 'ggg' ? showMedia : id === 'sites' ? canFind : isSuper || !ANA_OWNER.includes(id))]).filter(g => g[1].length), group = groups.find(g => g[1].some(i => i[0] === ANA_TAB)), now = group[1].find(i => i[0] === ANA_TAB);
    anaLast[group[0]] = ANA_TAB;
    media?.closePanel();
    window.animeSiteAnalytics?.closePanel();
    const errCnt = typeof window.siteDebugErrorCount === 'function' ? window.siteDebugErrorCount() : 0;
    root.innerHTML = `<div class="gm-page" style="max-width:1020px;margin:0 auto;display:grid;gap:14px">
      <header class="dashboard-head gm-head" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap;min-width:0">
          <button type="button" class="backbtn" data-a="fun-overview" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <div style="min-width:0">
            <h2 style="margin:0">Analytics</h2>
          </div>
        </div>
      </header>
      <div class="set-tabs ana-tabs" role="tablist" aria-label="Analytics">${groups.map(([name, list]) => { const on = name === group[0]; return `<button type="button" class="chip${on ? ' on' : ''}" role="tab" aria-selected="${on}" data-ana-group="${esc(name)}">${esc(list.length > 1 ? name : list[0][1])}${list.some(i => i[0] === 'health') ? ` <span class="tab-badge" id="ana-health-badge"${errCnt ? '' : ' style="display:none"'}>${errCnt}</span>` : ''}</button>`; }).join('')}</div>
      <div class="ana-pick">${group[1].length > 1 ? `<div class="ana-sub" role="group" aria-label="${esc(group[0])}">${group[1].map(([id, name]) => `<button type="button" class="chip${ANA_TAB === id ? ' on' : ''}" aria-pressed="${ANA_TAB === id}" data-ana-tab="${id}">${name}</button>`).join('')}</div>` : ''}${now[2] ? `<p class="mut">${now[2]}</p>` : ''}</div>
      <div id="ana-body"></div>
    </div>`;

    const open = (tab, focus) => {
      if (tab === 'ggg' && !media?.allowed()) return;
      if (ANA_OWNER.includes(tab) && !(typeof accountRole === 'function' && accountRole() === 'superadmin')) return;
      ANA_TAB = tab;
      analyticsPage();
      root.querySelector(focus)?.focus({ preventScroll: true });
    };
    root.querySelectorAll('[data-ana-tab]').forEach(b => b.addEventListener('click', () => open(b.dataset.anaTab, `[data-ana-tab="${b.dataset.anaTab}"]`)));
    root.querySelectorAll('[data-ana-group]').forEach(b => b.addEventListener('click', () => { const g = groups.find(x => x[0] === b.dataset.anaGroup); open(g[1].some(i => i[0] === anaLast[g[0]]) ? anaLast[g[0]] : g[1][0][0], '[data-ana-group][aria-selected="true"]'); }));

    const body = document.getElementById('ana-body');
    if (ANA_TAB === 'ksing' || ANA_TAB === 'rhythm') {
      body.innerHTML = '<div id="music-scanner"></div>';
      (ANA_TAB === 'rhythm' ? mountRhythm : window.ksingAnalyzerMount)(body.firstChild);
    } else if (ANA_TAB === 'ai') {
      if (window.aiDiagnosticsMount) window.aiDiagnosticsMount(body);
      else body.textContent = 'AI diagnostics could not load. Refresh the page to try again.';
    } else if (ANA_TAB === 'video') {
      if (typeof window.videoAnalyzerMount === 'function') window.videoAnalyzerMount(body);
      else body.innerHTML = `<section class="card" style="padding:20px;text-align:center"><p class="mut" style="margin:0">Loading Video Scanner…</p></section>`;
    } else if (ANA_TAB === 'sites') {
      window.initMediaAnalytics(true).mount(body);
    } else if (ANA_TAB === 'storage') {
      if (typeof window.storageAnalyzerMount === 'function') window.storageAnalyzerMount(body);
      else body.innerHTML = `<section class="card" style="padding:20px;text-align:center"><p class="mut" style="margin:0">Loading Storage Checker…</p></section>`;
    } else if (ANA_TAB === 'ggg') {
      media.mount(body);
    } else if (ANA_TAB === 'ideas') {
      const own = ANA_TAB, mountName = 'ideasMount', name = 'Ideas & safety';
      // Loaded only when this tab opens, so nobody else downloads it.
      const show = () => { if (ANA_TAB === own && body.isConnected) window[mountName](body); };
      const need = ['hacker-checks.js?v=3', 'ideas.js?v=8'];
      if (typeof window[mountName] === 'function') show();
      else {
        body.innerHTML = '<p class="mut">Loading…</p>';
        const next = () => { const f = need.shift(); if (!f) return show(); const s = document.createElement('script');
        s.src = './frontend/js/' + f;
        s.onload = next;
        s.onerror = () => { s.remove(); if (body.isConnected) body.innerHTML = `<p class="mut">${name} could not load. Check your internet and open the tab again.</p>`; };
        document.head.append(s); };
        next();
      }
    } else if (ANA_TAB === 'health') {
      if (typeof window.siteDebugMount === 'function') window.siteDebugMount(body);
      else body.innerHTML = `<section class="card" style="padding:20px;text-align:center"><p class="mut" style="margin:0">Loading Site Health diagnostics…</p></section>`;
    }
  };
})();
