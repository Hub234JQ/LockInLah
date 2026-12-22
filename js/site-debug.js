/* ============================================================================
   LockInLah — Site Health & Debug Diagnostics (Analytics → Site Health tab)
   Captures live JS runtime errors, unhandled rejections, console.error calls,
   and runs one-click audits for modules, DOM/a11y, mobile overflow, storage
   quota, Service Worker, and Worker/API reachability.
   ============================================================================ */
(() => {
  'use strict';

  const LOG_KEY = 'amlq-debug-log-v1';
  const VER_KEY = 'amlq-debug-log-ver';
  const MAX_LOGS = 60;

  // The app version these logs belong to. Errors from an older deployed version are
  // stale (the code that threw them has since been replaced), so we drop them on load.
  const appVer = () => (typeof APP_VER !== 'undefined' ? APP_VER : (window.APP_VER || ''));

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function loadLogs() {
    try { return JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); } catch { return []; }
  }
  // Clear stale errors left over from a previous app version, so a new deploy starts clean.
  const STALE_MS = 3 * 60 * 60 * 1000;  // errors older than 3 hours are stale (the code that threw them is likely replaced)
  function pruneStaleVersion() {
    try {
      const v = appVer();
      const stored = v ? localStorage.getItem(VER_KEY) : null;
      if (v && stored !== v) {
        localStorage.removeItem(LOG_KEY);               // a new version shipped — old errors are stale
        localStorage.setItem(VER_KEY, v);
        return;
      }
      // Also drop errors older than a few hours so a stale log from a previous session clears itself.
      const logs = JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
      const now = Date.now();
      const fresh = logs.filter(e => e && e.ts && now - e.ts < STALE_MS);
      if (fresh.length !== logs.length) localStorage.setItem(LOG_KEY, JSON.stringify(fresh));
    } catch {}
  }
  // APP_VER lives in index.html and may load just after this script; re-check on DOM ready too.
  pruneStaleVersion();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { pruneStaleVersion(); LOGS = loadLogs(); updateBadge(); }, { once: true });
  }
  let LOGS = loadLogs();
  function saveLogs() {
    try {
      localStorage.setItem(LOG_KEY, JSON.stringify(LOGS.slice(0, MAX_LOGS)));
      const v = appVer(); if (v) localStorage.setItem(VER_KEY, v);   // keep the version stamp current
    } catch {}
  }
  // Pictures, songs and map tiles from other sites can fail for a moment. They are listed, but only faults in this site count as errors.
  const isOutside = l => { if (l.type !== 'resource' && l.type !== 'outside') return false; try { return new URL(l.src || l.msg.split(': ').pop()).host !== location.host; } catch { return false; } };
  const errors = () => LOGS.filter(l => !isOutside(l));
  const outside = () => LOGS.filter(isOutside);
  function retryOutside(el, url) {
    const again = el.tagName === 'IMG' || el.id === 'song-audio';
    if (!again || el.dataset.sdRetry === url || !navigator.onLine) return false;
    el.dataset.sdRetry = url;
    setTimeout(() => {
      if (!el.isConnected || el.src !== url) return; // the page already moved on to a backup
      if (el.tagName === 'IMG') el.src = url; else el.load();
    }, 1500);
    return true;
  }
  function updateBadge() {
    const badge = document.getElementById('ana-health-badge');
    if (badge) {
      badge.textContent = String(errors().length);
      badge.style.display = errors().length ? 'inline-flex' : 'none';
    }
  }
  function pushLog(type, msg, src = '', stack = '') {
    const text = String(msg || '').slice(0, 320);
    if (!text) return;
    // Deduplicate rapid identical errors within 3 seconds
    const now = Date.now();
    if (LOGS[0] && LOGS[0].msg === text && now - LOGS[0].ts < 3000) {
      LOGS[0].count = (LOGS[0].count || 1) + 1;
      LOGS[0].ts = now;
    } else {
      LOGS.unshift({
        id: now + '-' + Math.random().toString(36).slice(2, 6),
        ts: now,
        type,
        msg: text,
        src: String(src || '').slice(0, 140),
        stack: String(stack || '').slice(0, 500),
        view: typeof VIEW !== 'undefined' ? VIEW : '',
        count: 1
      });
      if (LOGS.length > MAX_LOGS) LOGS.length = MAX_LOGS;
    }
    saveLogs();
    updateBadge();
  }

  // Hook runtime errors immediately on script load so errors on ANY page are caught
  window.addEventListener('error', e => {
    if (e.target && e.target !== window) {
      if (e.target.matches?.('audio[data-rhythm-probe]')) return;
      const tag = e.target.tagName || 'RESOURCE';
      const url = e.target.src || e.target.href || '';
      let other = false; try { other = !!url && new URL(url).host !== location.host; } catch {}
      if (other && retryOutside(e.target, url)) return; // logged only if the second try fails too
      if (other) {
        const old = LOGS.findIndex(l => l.msg.endsWith(': ' + url));
        const count = old < 0 ? 1 : (LOGS.splice(old, 1)[0].count || 1) + 1;
        pushLog('outside', `Did not load <${tag.toLowerCase()}>: ${url}`, url);
        LOGS[0].count = count; saveLogs();
        return;
      }
      if (url) pushLog('resource', `Failed to load <${tag.toLowerCase()}>: ${url}`, url);
      return;
    }
    pushLog('error', e.message || 'Uncaught error', `${e.filename || ''}:${e.lineno || 0}`, e.error?.stack || '');
  }, true);

  window.addEventListener('unhandledrejection', e => {
    const r = e.reason;
    const msg = r instanceof Error ? r.message : (typeof r === 'string' ? r : JSON.stringify(r || 'Unhandled rejection'));
    pushLog('rejection', msg, '', r?.stack || '');
  });

  const origConsoleError = console.error;
  console.error = function (...args) {
    try {
      const text = args.map(a => a instanceof Error ? a.message : (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ');
      if (text && !text.includes('amlq-debug-ignore')) pushLog('console', text);
    } catch {}
    return origConsoleError.apply(this, args);
  };

  window.siteDebugErrorCount = () => errors().length;

  const STATE = {
    running: false,
    lastRun: 0,
    checks: [],
    storage: null,
    env: null,
    subTab: 'checks', // 'checks' | 'errors' | 'storage'
    notice: ''
  };

  function measureStorage() {
    let totalBytes = 0;
    const keys = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        const v = localStorage.getItem(k) || '';
        const bytes = (k.length + v.length) * 2;
        totalBytes += bytes;
        keys.push({ key: k, bytes });
      }
    } catch {}
    keys.sort((a, b) => b.bytes - a.bytes);
    return {
      count: keys.length,
      totalKB: +(totalBytes / 1024).toFixed(1),
      pct: Math.min(100, Math.round((totalBytes / (5 * 1024 * 1024)) * 100)),
      top: keys.slice(0, 10)
    };
  }

  async function pingUrl(url, timeoutMs = 4500) {
    const ctrl = new AbortController();
    const t0 = performance.now();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const r = await fetch(url, { method: 'GET', signal: ctrl.signal, cache: 'no-store' });
      clearTimeout(timer);
      return { ok: r.ok, status: r.status, ms: Math.round(performance.now() - t0) };
    } catch (err) {
      clearTimeout(timer);
      return { ok: false, status: 0, ms: Math.round(performance.now() - t0), err: err.name === 'AbortError' ? 'Timeout' : (err.message || 'Network error') };
    }
  }

  async function runAudit(onUpdate) {
    if (STATE.running) return;
    STATE.running = true;
    STATE.notice = '';
    if (onUpdate) onUpdate();

    const checks = [];
    const add = (group, name, status, detail, fix = '') => {
      checks.push({ group, name, status, detail, fix });
    };

    // 1. Runtime Error Log
    const ERR = errors(), OUT = outside();
    if (ERR.length === 0) {
      add('Runtime', 'JavaScript Runtime Errors', 'ok', '0 uncaught errors or promise rejections captured.');
    } else {
      add('Runtime', 'Runtime and Resource Errors', 'fail', `${ERR.length} error(s) captured. Latest: ${ERR[0].msg.slice(0, 90)}`, 'Open the Runtime Errors tab below to inspect or export.');
    }
    if (OUT.length) {
      const hosts = {}; OUT.forEach(l => { try { const h = new URL(l.src || l.msg.split(': ').pop()).host; hosts[h] = (hosts[h] || 0) + 1; } catch {} });
      const [host, n] = Object.entries(hosts).sort((a, b) => b[1] - a[1])[0] || ['', 0];
      add('Network', 'Other sites', n >= 10 ? 'warn' : 'ok', `${OUT.length} picture, sound or map file(s) from other sites did not load for a moment. Most from ${host} (${n}).`, n >= 10 ? 'Open one of these files. If it opens, the other site was only busy.' : '');
    }

    // 2. Core Modules & Scripts Loaded
    const expectedGlobals = [
      ['analyticsPage', 'js/ksing-analyzer.js'],
      ['ksingAnalyzerMount', 'js/ksing-analyzer.js'],
      ['videoAnalyzerMount', 'js/video-analyzer.js'],
      ['tcgPage', 'js/poke-tcg.js'],
      ['chess4dPage', 'js/chess-4d.js'],
      ['dailyQuizPage', 'js/daily-quiz.js'],
      ['langPage', 'js/lang-learn.js'],
      ['guitarPage', 'js/guitar-chords.js'],
      ['mrtPage', 'js/sg-mrt.js']
    ];
    const missingMod = expectedGlobals.filter(([fn]) => typeof window[fn] !== 'function');
    if (missingMod.length === 0) {
      add('Modules', 'App Feature Modules', 'ok', `All ${expectedGlobals.length} core feature modules loaded cleanly.`);
    } else {
      add('Modules', 'App Feature Modules', 'fail', `Missing ${missingMod.length}: ${missingMod.map(m => m[0]).join(', ')}`, 'Check browser network tab or SW cache version.');
    }

    // 3. DOM & Mobile Layout Health
    const idMap = new Map();
    const dupIds = [];
    document.querySelectorAll('[id]').forEach(node => {
      const id = node.id;
      if (idMap.has(id)) dupIds.push(id);
      else idMap.set(id, true);
    });
    if (dupIds.length === 0) {
      add('DOM & UI', 'Duplicate Element IDs', 'ok', `Checked ${idMap.size} DOM IDs — no duplicates.`);
    } else {
      add('DOM & UI', 'Duplicate Element IDs', 'warn', `${dupIds.length} duplicate ID(s): ${[...new Set(dupIds)].slice(0, 4).join(', ')}`, 'Duplicate IDs can break click handlers and form labels.');
    }

    const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
    if (overflowPx <= 2) {
      add('DOM & UI', 'Viewport Horizontal Overflow', 'ok', `Fits cleanly within ${window.innerWidth}px viewport (0px overflow).`);
    } else {
      add('DOM & UI', 'Viewport Horizontal Overflow', 'warn', `Page overflows viewport by ${overflowPx}px on ${window.innerWidth}px width.`, 'Check wide tables, buttons, or flex rows without flex-wrap.');
    }

    const imgs = [...document.querySelectorAll('img')];
    const brokenImgs = imgs.filter(img => img.complete && img.naturalWidth === 0 && img.src);
    if (brokenImgs.length === 0) {
      add('DOM & UI', 'Image Integrity', 'ok', imgs.length ? `All ${imgs.length} visible images loaded.` : 'No broken images on current view.');
    } else {
      add('DOM & UI', 'Image Integrity', 'fail', `${brokenImgs.length} broken image(s): ${brokenImgs.slice(0, 2).map(i => i.src.slice(-36)).join(', ')}`, 'Replace dead image URLs or add onerror fallbacks.');
    }

    const domCount = document.querySelectorAll('*').length;
    add('DOM & UI', 'DOM Complexity', domCount < 1800 ? 'ok' : (domCount < 3500 ? 'warn' : 'fail'), `${domCount.toLocaleString()} DOM nodes on current screen.`);

    // 4. Storage & Backups
    const st = measureStorage();
    STATE.storage = st;
    if (st.pct < 70) {
      add('Storage', 'localStorage Quota', 'ok', `${st.totalKB} KB used across ${st.count} keys (~${st.pct}% of 5 MB limit).`);
    } else if (st.pct < 90) {
      add('Storage', 'localStorage Quota', 'warn', `${st.totalKB} KB used (${st.pct}%). Largest: ${st.top[0]?.key || '—'}.`, 'Clear old scan caches if space gets tight.');
    } else {
      add('Storage', 'localStorage Quota', 'fail', `${st.totalKB} KB used (${st.pct}% — near quota!).`, 'Delete large cached entries in Storage tab.');
    }

    // 5. Service Worker & Cache
    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        const cacheNames = 'caches' in window ? await caches.keys() : [];
        if (reg && reg.active) {
          const latestCache = cacheNames[cacheNames.length - 1] || 'none';
          add('PWA & Cache', 'Service Worker', 'ok', `Active · Cache: ${latestCache} (${cacheNames.length} cache bucket${cacheNames.length === 1 ? '' : 's'}).`);
        } else {
          add('PWA & Cache', 'Service Worker', 'warn', 'Registered but not yet controlling this tab (reload once to activate).');
        }
      } catch (err) {
        add('PWA & Cache', 'Service Worker', 'warn', `Could not inspect SW: ${err.message || err}`);
      }
    } else {
      add('PWA & Cache', 'Service Worker', 'warn', 'Service Workers not supported in this browser.');
    }

    // 6. Firebase & Auth State
    const fbLoaded = typeof firebase !== 'undefined' || typeof window.FIREBASE_READY !== 'undefined';
    const online = navigator.onLine;
    add('Network', 'Connectivity & Auth', online ? 'ok' : 'warn', `${online ? 'Online' : 'Offline'} · ${fbLoaded ? 'Firebase SDK loaded' : 'Local / Guest mode'}.`);

    // 7. External Worker & API Reachability (parallel)
    if (online) {
      const [wk, lrc] = await Promise.all([
        pingUrl('https://lockinlah-manga.qiqi-kjqkjq.workers.dev/?ping=1'),
        pingUrl('https://lrclib.net/api/search?q=idol+yoasobi')
      ]);
      add('Network', 'Cloudflare Media Worker', wk.ok || wk.status === 400 ? 'ok' : 'fail',
        wk.ok || wk.status === 400 ? `Reachable (${wk.ms} ms, HTTP ${wk.status}).` : `Unreachable (${wk.err || 'HTTP ' + wk.status}).`,
        wk.ok || wk.status === 400 ? '' : 'Check Cloudflare Worker quota or CORS headers.');
      add('Network', 'LRCLIB Lyrics API', lrc.ok ? 'ok' : 'warn',
        lrc.ok ? `Reachable (${lrc.ms} ms).` : `Unavailable (${lrc.err || 'HTTP ' + lrc.status}).`,
        lrc.ok ? '' : 'K-Sing synced lyrics may fall back to alternate sources.');
    }

    // Environment snapshot
    const mem = performance && performance.memory
      ? `${(performance.memory.usedJSHeapSize / 1048576).toFixed(1)} MB / ${(performance.memory.jsHeapSizeLimit / 1048576).toFixed(0)} MB`
      : 'N/A';
    const navTiming = performance.getEntriesByType?.('navigation')?.[0];
    const loadMs = navTiming && navTiming.loadEventEnd > 0 ? `${Math.round(navTiming.loadEventEnd)} ms` : '—';
    STATE.env = {
      viewport: `${window.innerWidth} × ${window.innerHeight} (${window.innerWidth < 768 ? 'Mobile' : 'Desktop'})`,
      dpr: `${window.devicePixelRatio || 1}x`,
      domNodes: domCount,
      heap: mem,
      loadMs,
      ua: navigator.userAgent.includes('Mobile') ? 'Mobile Browser' : 'Desktop Browser'
    };

    STATE.checks = checks;
    STATE.lastRun = Date.now();
    STATE.running = false;
    if (onUpdate) onUpdate();
  }

  function exportReport() {
    const problems = STATE.checks.filter(c => c.status !== 'ok');
    const lines = [
      `# LockInLah Site Health & Debug Report`,
      `> **TASK FOR AI:** Inspect the FAIL/WARN checks and Runtime Errors below in the \`LockInLah\` repo, fix the root cause in code, verify with \`node --check\`, bump \`sw.js\` cache version, and \`git pull --rebase\` before pushing to \`main\`.`,
      ``,
      `- **Generated:** ${new Date().toISOString()}`,
      `- **URL:** ${location.href}`,
      `- **Viewport:** ${STATE.env?.viewport || `${window.innerWidth}x${window.innerHeight}`}`,
      `- **Summary:** ${problems.length} issue(s)/warning(s) · ${errors().length} runtime error(s) · ${outside().length} file(s) from other sites did not load · ${STATE.storage?.totalKB || 0} KB storage used`,
      ``,
      `## Needs Attention (${problems.length})`,
      ...(problems.length
        ? problems.map(c => `- [${c.status.toUpperCase()}] (${c.group}) **${c.name}**: ${c.detail}${c.fix ? ` — Tip: ${c.fix}` : ''}`)
        : ['- None — all audit checks passed.']),
      ``,
      `## Runtime Errors (${errors().length})`,
      ...(errors().length ? errors().map(l => `- [${new Date(l.ts).toISOString()}] (${l.type} ×${l.count || 1}) \`${l.msg}\`${l.src ? ` @ ${l.src}` : ''}${l.view ? ` (view: ${l.view})` : ''}`) : ['- None']),
      ``,
      `## Other Sites (${outside().length}) - usually no code fix needed`,
      ...(outside().length ? outside().map(l => `- [${new Date(l.ts).toISOString()}] (×${l.count || 1}) ${l.msg}`) : ['- None']),
      ``,
      `## All Checks (${STATE.checks.length})`,
      ...STATE.checks.map(c => `- [${c.status.toUpperCase()}] (${c.group}) ${c.name}: ${c.detail}`),
      ``,
      `## Top localStorage Keys (${STATE.storage?.totalKB || 0} KB total)`,
      ...(STATE.storage?.top || []).map(k => `- \`${k.key}\`: ${(k.bytes / 1024).toFixed(1)} KB`)
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `lockinlah-debug-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
  }

  window.siteDebugMount = function siteDebugMount(el) {
    if (!el) return;
    const render = () => {
      const okList = STATE.checks.filter(c => c.status === 'ok');
      const issueList = STATE.checks.filter(c => c.status !== 'ok');
      const okCnt = okList.length;
      const warnCnt = STATE.checks.filter(c => c.status === 'warn').length;
      const failCnt = STATE.checks.filter(c => c.status === 'fail').length;
      const score = STATE.checks.length ? Math.round(((okCnt + warnCnt * 0.5) / STATE.checks.length) * 100) : 100;
      const healthLabel = failCnt > 0 ? `${failCnt} issue${failCnt === 1 ? '' : 's'} to fix` : (warnCnt > 0 ? `${warnCnt} warning${warnCnt === 1 ? '' : 's'}` : 'All systems healthy');
      const healthColor = failCnt > 0 ? '#f87171' : (warnCnt > 0 ? '#fbbf24' : 'var(--ok)');

      const statusBadge = st => st === 'ok'
        ? '<span class="tag" style="font-size:11px;background:var(--okz);color:var(--ok)">✓ Pass</span>'
        : st === 'warn'
          ? '<span class="tag" style="font-size:11px;border-color:#fbbf24;color:#fbbf24">⚠ Warn</span>'
          : '<span class="tag" style="font-size:11px;border-color:#ef4444;color:#f87171">✕ Issue</span>';

      el.innerHTML = `<div style="display:grid;gap:12px">
        <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div class="project-strip" role="tablist" aria-label="Debug views" style="width:fit-content">
            <button type="button" class="chip${STATE.subTab === 'checks' ? ' on' : ''}" role="tab" aria-selected="${STATE.subTab === 'checks'}" data-sd-tab="checks">Overview</button>
            <button type="button" class="chip${STATE.subTab === 'errors' ? ' on' : ''}" role="tab" aria-selected="${STATE.subTab === 'errors'}" data-sd-tab="errors">Errors <span class="project-count">${LOGS.length}</span></button>
            <button type="button" class="chip${STATE.subTab === 'storage' ? ' on' : ''}" role="tab" aria-selected="${STATE.subTab === 'storage'}" data-sd-tab="storage">Storage</button>
          </div>
          <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
            <button type="button" class="btn" id="sd-run" style="min-height:34px;padding:4px 14px;font-size:12.5px"${STATE.running ? ' disabled' : ''}>${STATE.running ? 'Checking…' : '▶ Check Site'}</button>
            <button type="button" class="btn alt" id="sd-export" style="min-height:34px;padding:4px 12px;font-size:12.5px">Export for AI</button>
            ${LOGS.length ? `<button type="button" class="chip" id="sd-clear-logs" style="min-height:34px;padding:4px 10px;font-size:12px">Clear Errors</button>` : ''}
          </div>
        </div>

        ${STATE.notice ? `<div class="mut" style="font-size:12.5px;color:var(--ac)">${esc(STATE.notice)}</div>` : ''}

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px">
          <div class="card" style="padding:11px 13px;border-color:${healthColor}">
            <div class="mut" style="font-size:11px">Site Health</div>
            <div style="font-size:19px;font-weight:800;color:${healthColor}">${score}%</div>
            <div class="mut" style="font-size:11px">${healthLabel}</div>
          </div>
          <div class="card" style="padding:11px 13px">
            <div class="mut" style="font-size:11px">Runtime Errors</div>
            <div style="font-size:19px;font-weight:800;color:${errors().length ? '#f87171' : 'var(--ok)'}">${errors().length}</div>
            <div class="mut" style="font-size:11px">${errors().length ? 'Export for AI to fix' : outside().length ? outside().length + ' from other sites, not counted' : '0 errors captured'}</div>
          </div>
          <div class="card" style="padding:11px 13px">
            <div class="mut" style="font-size:11px">Storage Used</div>
            <div style="font-size:19px;font-weight:800">${STATE.storage ? STATE.storage.totalKB + ' KB' : '—'}</div>
            <div class="mut" style="font-size:11px">${STATE.storage ? STATE.storage.pct + '% of 5 MB' : 'Calculating…'}</div>
          </div>
        </div>

        ${STATE.subTab === 'checks' ? `
          ${issueList.length ? `<div style="display:grid;gap:7px">
            <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <span style="font-size:12.5px;font-weight:700;color:#f87171">Needs Attention (${issueList.length})</span>
              <span class="mut" style="font-size:11.5px">Click <b>Export for AI</b> above and drop the file to any AI to fix</span>
            </div>
            ${issueList.map(c => `<div class="card" style="padding:10px 12px;border-color:${c.status === 'fail' ? 'rgba(239,68,68,.45)' : 'rgba(251,191,36,.45)'};display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
              <div style="min-width:0;flex:1 1 220px">
                <div style="font-size:13.5px;font-weight:700">${esc(c.name)} <span class="mut" style="font-weight:400;font-size:11.5px">· ${esc(c.group)}</span></div>
                <div class="mut" style="font-size:12px;margin-top:2px">${esc(c.detail)}</div>
                ${c.fix ? `<div style="font-size:11.5px;color:var(--ac);margin-top:3px">${esc(c.fix)}</div>` : ''}
              </div>
              <div>${statusBadge(c.status)}</div>
            </div>`).join('')}
          </div>` : `<div class="card" style="padding:14px 16px;border-color:rgba(34,197,94,.4);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div><b style="color:var(--ok)">✓ Everything looks healthy</b><div class="mut" style="font-size:12px;margin-top:2px">All ${okCnt} site checks passed with 0 runtime errors. Nothing to export right now.</div></div>
          </div>`}

          ${okCnt ? `<details class="card" style="padding:10px 13px">
            <summary style="cursor:pointer;font-size:13px;font-weight:600;color:var(--mut)">✓ ${okCnt} Passing Checks (click to view)</summary>
            <div style="display:grid;gap:6px;margin-top:10px">
              ${okList.map(c => `<div style="padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--bg);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                <div style="min-width:0;flex:1 1 200px">
                  <div style="font-size:13px;font-weight:600">${esc(c.name)} <span class="mut" style="font-weight:400;font-size:11.5px">· ${esc(c.group)}</span></div>
                  <div class="mut" style="font-size:11.5px">${esc(c.detail)}</div>
                </div>
                ${statusBadge(c.status)}
              </div>`).join('')}
            </div>
          </details>` : ''}

          <div class="card" style="padding:10px 13px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div class="mut" style="font-size:12px"><b>CodeRabbit PR Review:</b> comment <code>@coderabbitai review</code> on any PR</div>
            <div class="row" style="gap:6px;flex-wrap:wrap">
              <button type="button" class="chip" id="sd-copy-cr" style="min-height:28px;padding:2px 10px;font-size:11.5px">Copy command</button>
              <a href="https://github.com/Hub234JQ/LockInLah/actions" target="_blank" rel="noopener noreferrer" class="chip" style="min-height:28px;padding:2px 10px;font-size:11.5px;text-decoration:none">GitHub Actions ↗</a>
            </div>
          </div>
        ` : STATE.subTab === 'errors' ? `
          <div style="display:grid;gap:7px">
            ${LOGS.length ? LOGS.map(l => `<div class="card" style="padding:10px 12px;display:grid;gap:4px">
              <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <span class="tag" style="font-size:11px;${isOutside(l) ? '' : 'border-color:#ef4444;color:#f87171'}">${isOutside(l) ? 'Other site' : esc(l.type.toUpperCase())}${l.count > 1 ? ` ×${l.count}` : ''}</span>
                <span class="mut" style="font-size:11px">${new Date(l.ts).toLocaleString()}${l.view ? ` · view: ${esc(l.view)}` : ''}</span>
              </div>
              <div style="font-size:13px;font-weight:600;word-break:break-word">${esc(l.msg)}</div>
              ${l.src ? `<div class="mut" style="font-size:11.5px;word-break:break-all">${esc(l.src)}</div>` : ''}
            </div>`).join('') : '<div class="card" style="padding:20px;text-align:center"><p class="mut" style="margin:0">No runtime errors captured. Everything is running cleanly!</p></div>'}
          </div>
        ` : `
          <div class="card" style="padding:12px 14px;display:grid;gap:8px">
            <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <div style="font-size:13px;font-weight:700">Environment Snapshot</div>
              <span class="mut" style="font-size:11.5px">${esc(STATE.env?.viewport || '')} · DPR ${esc(STATE.env?.dpr || '1x')}</span>
            </div>
            <div class="row" style="gap:12px;flex-wrap:wrap;font-size:12px">
              <span class="mut">DOM Nodes: <b style="color:var(--ink)">${STATE.env?.domNodes ?? '—'}</b></span>
              <span class="mut">Load Time: <b style="color:var(--ink)">${esc(STATE.env?.loadMs || '—')}</b></span>
              <span class="mut">JS Heap: <b style="color:var(--ink)">${esc(STATE.env?.heap || 'N/A')}</b></span>
            </div>
          </div>
          <div class="card" style="padding:12px 14px;display:grid;gap:7px">
            <div style="font-size:13px;font-weight:700">Largest localStorage Keys (${STATE.storage?.totalKB || 0} KB total)</div>
            ${(STATE.storage?.top || []).map(k => `<div class="row" style="justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--line);font-size:12.5px">
              <code style="word-break:break-all">${esc(k.key)}</code>
              <span class="mut" style="white-space:nowrap">${(k.bytes / 1024).toFixed(1)} KB</span>
            </div>`).join('') || '<span class="mut" style="font-size:12px">No keys stored.</span>'}
          </div>
        `}
      </div>`;

      el.querySelectorAll('[data-sd-tab]').forEach(b => b.addEventListener('click', () => {
        STATE.subTab = b.dataset.sdTab;
        render();
      }));
      el.querySelector('#sd-run')?.addEventListener('click', () => runAudit(render));
      el.querySelector('#sd-export')?.addEventListener('click', exportReport);
      el.querySelector('#sd-clear-logs')?.addEventListener('click', () => {
        LOGS = [];
        saveLogs();
        const badge = document.getElementById('ana-health-badge');
        if (badge) { badge.textContent = '0'; badge.style.display = 'none'; }
        STATE.notice = 'Cleared runtime error log.';
        runAudit(render);
      });
      el.querySelector('#sd-copy-cr')?.addEventListener('click', () => {
        navigator.clipboard?.writeText('@coderabbitai review').catch(() => {});
        STATE.notice = 'Copied "@coderabbitai review" — paste it on any GitHub PR to trigger CodeRabbit.';
        render();
      });
    };

    if (!STATE.lastRun) runAudit(render);
    else render();
  };
})();
